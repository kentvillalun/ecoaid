# Leaderboard Reward Implementation Plan

**Goal:** Barangay staff set awards (title, prize, materials, optional points, dates), residents see them, staff confirm winners.

**Architecture:** Three new tables. The ranking is computed from `StockTransactionLog` on every read; only awards, their materials and the winner history are saved. Pure rules live in one file with an assert-based check; the controller does the queries.

**Tech stack:** Express 5, Prisma 7, PostgreSQL, Next.js, react-hook-form + yup. No new libraries.

**Spec:** `spec.md` in this folder (approved Dec 9). `intent.md` is the source of truth for the why.

## How we run it

- One task at a time, in this session, on `feat/leaderboard-reward`. No worktrees or subagents.
- A task that introduces something new starts with a short concept note and ends with one question for Kent.
- No commits unless Kent asks. No Claude or Co-Authored-By trailers.
- Kent runs `npm run lint` and reviews each diff. Tick a task only when its check passes.

## Global constraints

- JavaScript only. Prisma for all database access. Keep each file's line endings.
- Every query is scoped by `req.user.barangayId`.
- Never write to Neon. Check `DATABASE_URL` in `backend/.env` is local before a migration or test.
- Dates are Manila days (`utils/reportHelpers.js`: `isValidReportDate`, `getManilaRange`, `toManilaDay`).
- Do not change `utils/leaderboard.js`, Reports, the sidebar or `roles.js`.
- 400 invalid input, 404 not found or other barangay, 422 blocked by a rule.

## Review focus

1. Decimal sums (0.1 + 0.2 against 0.3) must tie. Test in task 2.
2. 23:59 on the end day counts, 00:01 the next day doesn't (Manila). Check in task 3.
3. An award holding a retired material still shows, and its title can still be edited. Test in task 2.
4. Pressing Create or Confirm twice on a slow connection must not save twice: disable the button while loading. Tasks 8, 9.
5. "1 month" from Jan 31 ends Feb 28, not in March. Check in task 8.

---

### [x] Task 1: Schema and migration

**Files:** `backend/prisma/schema.prisma`, new `backend/prisma/migrations/*_add_leaderboard_awards/`

- Models `LeaderboardAward`, `LeaderboardAwardMaterial`, `LeaderboardAwardWinner` exactly as spec section 3, with the reverse relations on `Barangay`, `Material`, `User`. `onDelete: Cascade` from award to both child tables. `startDate`, `endDate` are `DateTime @db.Date`.
- **Tell Kent before writing the schema.** Then `npx prisma migrate dev --name add_leaderboard_awards` on the local database.

**Check:** `npx prisma validate`; the migration SQL only creates tables, indexes and foreign keys (no `ALTER` of existing columns, no `DROP`).

### [x] Task 2: Award rules (pure functions)

**Files:** create `backend/src/utils/awardRules.js`, `backend/src/utils/awardRules.check.js`

**Produces:**
- `ledgerUnit(defaultUnit)` → `"PIECE"` or `"KG"`
- `rankAward(rows, materials)`; rows `{ userId, materialId, unit, quantity }`, materials `{ materialId, unit, pointValue }` → `[{ userId, rank, score, kg, pieces }]`, best first. Skips rows in another unit. Score rounded to 2 decimals; ties share a rank (1, 1, 3).
- `getAwardState({ startDate, endDate, today, hasRanked, hasWinner })` → `"UPCOMING" | "RUNNING" | "WAITING" | "NO_WINNER" | "CONFIRMED"`
- `checkAwardInput(input, materials, keptIds = [])` → error string or `null`. `input` = `{ title, prize, startDate, endDate, materials: [{ materialId, pointValue }] }`; `materials` = the barangay's `{ id, defaultUnit, isActive }`. A retired material is accepted only if its id is in `keptIds`.
- `findLockedChange(existing, next, { hasRecords, winnerState })` → error string or `null`; `winnerState` = `"NONE" | "CONFIRMED" | "UNDONE"`. Implements the table in spec section 2.

**Check:** `node src/utils/awardRules.check.js` passes. It asserts at least: the tie case 0.1 + 0.2 against 0.3; 1, 1, 3 ranking; mixed units with no points rejected; points on only some materials rejected; point value 0 rejected; duplicate material rejected; end before start rejected; retired material kept vs newly added; materials locked once there are records; end date moved earlier rejected.

### [x] Task 3: Read endpoints

**Files:** create `backend/src/controllers/award.controller.js`; modify `backend/src/routes/leaderboard.route.js`

**Consumes:** task 2, `formatFullName`, the date helpers.

**Produces:** `GET /leaderboard/awards` and `/awards/residents` → `{ message, awards, currentUserId? }`, each award:

```
{ id, title, prize, startDate, endDate, usesPoints, state, hasRecords, winnerState,
  materials: [{ materialId, name, unit, pointValue }],
  ranking:   [{ userId, name, rank, score, kg, pieces }],
  winner:    { userId, name, score, reason, confirmedBy, confirmedByRole, confirmedAt } | null,
  bannedLeaders: [{ userId, name, score }] }
```

- One `groupBy(["userId", "materialId", "unit"])` per award, residents only. Deactivated residents are removed before ranking; those scoring at least the top eligible score go to `bannedLeaders`.
- Resident response omits `bannedLeaders`, `reason`, `confirmedBy`, `confirmedByRole`. Confirmed awards send an empty `ranking`.

**Check:** `node --check`; call both endpoints on the local server with a hand-inserted award, compare one resident's score with their ledger rows, including an end-day boundary row.

### [x] Task 4: Create, edit, delete

**Files:** `award.controller.js`, `leaderboard.route.js`

**Produces:** `POST /awards`, `PATCH /awards/:id`, `DELETE /awards/:id` (Captain, Secretary). Body = `input` from task 2 plus `announce`. PATCH takes the whole object and replaces the material rows only when they are allowed to change. Create with `announce` writes the award and an `EVENT` announcement in one `$transaction`.

**Check:** `node --check`; API calls: create, edit with and without records, direct locked change → 422, delete, delete with winner history → 422, other barangay's id → 404.

### [x] Task 5: Winner confirm, change, undo

**Files:** `award.controller.js`, `leaderboard.route.js`

**Produces:** `PUT /awards/:id/winner` `{ residentId, reason, announce }`, `DELETE /awards/:id/winner` `{ reason }`. Both only add a `LeaderboardAwardWinner` row. Confirm requires the end day passed and the resident in the current ranking; reason required unless a first confirm of a rank 1.

**Check:** `node --check`; API calls: confirm early → 422, rank 3 without reason → 400, tie confirm, change, undo; each leaves one more history row.

### [x] Task 6: Material delete guard

**Files:** `backend/src/controllers/settings.controller.js` (`deleteMaterial`)

- Add the award materials relation to the `_count` select, so a material used by an award can't be deleted.

**Check:** `node --check`; deleting such a material → 422.

### [x] Task 7: Awards list on both pages, "Top Contributor"

**Files:** create `frontend/src/components/leaderboard/AwardsSection.jsx`, `AwardCard.jsx`; modify `app/(barangay)/leaderboard/page.jsx`, `app/(resident)/standings/page.jsx`

**Produces:** `<AwardsSection url canManage />` with Active and Ended tabs (waiting first), Spinner / Error / Empty; `AwardCard` shows prize, dates, materials, state, top 3 with "show all", or the winner. "You" marked for residents. The label shows beside rank 1 on the existing boards when no award is `RUNNING`.

**Check:** `npm run build`; both pages in the browser, desktop and 390 px.

### [x] Task 8: Award form (create, edit, extend, run again)

**Files:** create `components/leaderboard/AwardFormModal.jsx`; modify `AwardsSection.jsx`, `AwardCard.jsx`

- react-hook-form + yup. Presets 1 week, 1 month, 3 months, Custom. Materials from `/api/material/barangay`. Points toggle, forced on for mixed units.
- Locked fields are disabled from `hasRecords` and `winnerState`. Extend opens the same form.
- Summary step before saving: past-start warning (spec copy: contributions made before residents knew will count and may be unfair), and what locks once there are records.
- Run again pre-fills without dates or retired materials. Optional "Announce to residents".

**Check:** `npm run build`; create each preset (Jan 31 + 1 month = Feb 28), mixed units, past start, edit locked award, extend, run again.

### [x] Task 9: Winner, delete, banned list, waiting modal

**Files:** create `components/leaderboard/WinnerModal.jsx`; modify `AwardsSection.jsx`, `AwardCard.jsx`

- Confirm / Change (pick from the ranking, reason when required, summary before saving, optional announce), Undo with reason (`components/ui/VoidModal.jsx` if it fits), Delete with `ConfirmModal`.
- "Banned residents" button when `bannedLeaders` is not empty, view only.
- Captain and Secretary see one modal on page open listing `WAITING` awards and their leaders.

**Check:** `npm run build`; confirm a tie, change, undo, delete; SK sees no action buttons.

### [ ] Task 10: Docs and QA

**Files:** `docs/business-rules.md` (new section 27), `docs/module-boundaries.md` (Leaderboard), `docs/compliance-matrix.md` (item 9), `CLAUDE.md` (models line), `spec.md` (QA results)

**Check:** Kent runs the Ponytail review first; then run spec section 9 on the local demo database and record results. Production: `npx prisma migrate deploy` before deploying the backend.
