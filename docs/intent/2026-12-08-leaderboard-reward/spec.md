# Leaderboard Reward Spec

Compliance item 9. This is the plan and the acceptance basis: build against it, then QA against section 9. The why is in `intent.md` (approved).

**Status: approved (Dec 9).** Items marked **(proposed)** are the assistant's choices beyond the intent; they stand unless Kent changes them.

## 1. Approaches

How the ranking and winner are kept:

| | Approach | Trade-off |
|---|---|---|
| A | **Compute the ranking from the stock ledger; save only the award, its materials and the winner history** | No copy of the numbers to keep in sync; edits and deletes of intakes correct the ranking by themselves. Each view runs a query |
| B | Keep a running score table, updated by intake, pickup and redemption | Faster reads, but three other modules must be changed and can drift |
| C | Scheduled job that closes awards and saves results | The app has no scheduler, and staff confirm winners anyway |

**A** is used. It follows how points and stock already work (computed, never stored). The existing kg and pieces leaderboard and `getRankedLeaderboard` behave as before.

## 2. Rules

### Award
- Title and prize are required text.
- One or more materials of the barangay, active (not retired) when picked, no material twice.
- Start and end are Manila days; end is on or after start. A start in the past is allowed after a warning.
- Presets fill the end date: 1 week = start + 6 days; 1 month and 3 months = same day that many months later, minus one day. Custom lets staff type both.
- Points are all or nothing: either every material has a value above 0, or none has. Required when the materials mix kg and pieces.
- Several awards can run at once. Awards are not linked to redemption programs.

### Ranking
Counted rows of `StockTransactionLog`:
- the barangay's, type `IN`, a material of the award, created within the start and end days
- in that material's own unit (`PIECE`, otherwise `KG`; grams and lbs are already saved as kg). This ignores old rows in a second unit **(proposed)**
- belonging to a user with role `RESIDENT` who is not deactivated

Score = sum of quantity × point value, or the plain quantity when the award has no points. Scores are compared after rounding to 2 decimals, so equal totals tie **(proposed)**. Tied residents share a rank and the next rank is skipped (1, 1, 3). Each ranked resident also shows their total kg and total pieces **(proposed)**.

### State (computed, never stored)

| State | When |
|---|---|
| Upcoming | today is before the start day |
| Running | today is within the dates |
| Waiting for confirmation | the end day has passed, someone is ranked, no winner |
| No winner | the end day has passed, nobody is ranked |
| Winner confirmed | the latest winner history row names a resident |

Tabs: **Active** = upcoming and running. **Ended** = the other three, waiting ones first **(proposed)**.

### What can be changed

"Has records" means at least one resident contribution of the award's materials within its dates, including deactivated residents **(proposed)**.

| | Title | Prize | Materials, points, start | End date | Delete |
|---|---|---|---|---|---|
| No records | yes | yes | yes | any valid date | yes |
| Has records, no winner | yes | yes | no | later only (Extend) | yes |
| Winner confirmed | yes | no | no | no | no |
| Winner undone | yes | yes | no | later only | **no** |

The prize locks once a winner is confirmed, because the winner's record keeps the prize (code review, Dec 9).

- Extending counts everything up to the new date, for everyone.
- Undoing a winner reopens Extend, but an award that ever had a winner can't be deleted, so its history is never lost **(proposed)**.
- Run again (ended awards) opens the create form pre-filled with title, materials, points and prize. Dates start empty. Retired materials are left out. Saving creates a new award.

### Winner
- Can be confirmed only after the end day, by Captain or Secretary.
- Must be a resident in the ranking. A reason is required when they are not ranked first, and when changing or undoing a winner. Picking one of several tied first places needs no reason.
- Every confirm, change and undo adds a history row: the resident, their name and score as they were then, the reason, who did it and when. Rows are never edited. The current winner is the latest row; an undo row has no resident.
- The saved winner stays even if records are edited later.
- A confirmed award's card shows the winner and the saved score. Its full ranking page also lists the ranking from the current records, with a note that the saved score does not change (changed Dec 9 for the full ranking page).

## 3. Data model

```
Barangay 1 ─── * LeaderboardAward 1 ─── * LeaderboardAwardMaterial * ─── 1 Material
                          1
                          └─── * LeaderboardAwardWinner * ─── 0..1 User (resident)
```

**LeaderboardAward**

| Field | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | |
| barangayId | uuid → Barangay | no | every query is scoped by it; indexed |
| title | String | no | |
| prize | String | no | |
| startDate, endDate | Date | no | Manila days |
| createdAt | DateTime | no | |

**LeaderboardAwardMaterial**

| Field | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | |
| awardId | uuid → LeaderboardAward | no | deleted with its award |
| materialId | uuid → Material | no | |
| pointValue | Float | yes | empty when the award has no points |

Unique `(awardId, materialId)`: a material listed twice would count its quantity twice.

**LeaderboardAwardWinner** (history, rows only added; the database refuses to delete an award that has any)

| Field | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | |
| awardId | uuid → LeaderboardAward | no | indexed |
| residentId | uuid → User | yes | empty on an undo row |
| residentName | String | yes | name at that time; empty on undo |
| score | Float | yes | score at that time; empty on undo |
| prize | String | yes | prize at that time; empty on undo (added at plan approval) |
| reason | String | yes | required unless confirming a first place |
| performedBy, performedByRole | String | no | |
| createdAt | DateTime | no | the latest row is the current state |

Two migrations (three new tables, then the winner history's link set to restrict deletes), no change to existing columns. Production is migrated by hand with `prisma migrate deploy` before the backend is deployed.

## 4. Data model decisions

1. **Winner history: a history table** (Kent, Dec 9). The system must remember earlier winners. The current winner is read from the latest row, not copied onto the award, so the two can't disagree **(proposed)**.
2. **Points switch:** an empty `pointValue` means no points. No `usesPoints` column.
3. **Saved name and score:** kept on the history row, so a later edit can't rewrite what was awarded.

## 5. Backend

Handlers are in `leaderboard.controller.js` and routes in `leaderboard.route.js`, with the rest of the module (Kent, Dec 9). `getBarangayAwards` in `utils/leaderboard.js` reads awards with their rankings; the rules with no database access are in `utils/awardRules.js`.

| Method and path (under `/leaderboard`) | Who | Does |
|---|---|---|
| `GET /awards` | Captain, Secretary, SK, Treasurer | every award with materials, state, ranking, `hasRecords`, winner, and banned residents who would have ranked first |
| `GET /awards/residents` | Resident | the same without reasons, confirmer or banned residents; includes `currentUserId` |
| `POST /awards` | Captain, Secretary | create; optional `announce` |
| `PATCH /awards/:id` | Captain, Secretary | edit within the table in section 2 |
| `DELETE /awards/:id` | Captain, Secretary | delete unless the award has winner history |
| `PUT /awards/:id/winner` | Captain, Secretary | confirm or change: `residentId`, `reason`, optional `announce` |
| `DELETE /awards/:id/winner` | Captain, Secretary | undo, `reason` required |

- Every rule in section 2 is checked on the server; the client's state is never trusted. Every lookup is by id **and** `barangayId`.
- Invalid input answers 400, a missing or other barangay's record 404, a rule that blocks the change 422.
- Announcements are written in the same transaction as the award or winner row, category `EVENT`, like program announcements.
- **Materials:** a material used by an award can't be deleted (add awards to `deleteMaterial`'s check). It can still be retired, and the award keeps counting it **(proposed)**.

## 6. Frontend

**Barangay Leaderboard page** (existing boards unchanged):
- A Rankings / Awards switch, like the inventory page's, on both leaderboard screens. It opens on Awards when at least one award is active (upcoming or running), otherwise on Rankings. The Awards button shows how many are active, and a line under the switch explains the open view (Kent, Dec 9). "Show them" in the waiting-for-winner reminder switches to Awards.
- "Awards" view: an Active / Ended filter, one card per award (title, prize, dates, materials and points, state, top 3 or the winner) with a "View full ranking" button.
- Full ranking page (`/leaderboard/awards`): one tab per award, then every ranked resident.
- The award form picks materials as cards grouped by category and uses switches, like Create Program (Kent, Dec 9). No checkboxes.
- Captain and Secretary also get: Create, Edit, Extend, Delete, Confirm / Change / Undo winner, Run again.
- Create and confirm-winner show a summary window first. The create window warns about a past start date and says what locks once there are records. Extend, delete and undo also confirm.
- On opening the page, Captain and Secretary see a modal listing awards waiting for confirmation, with the leader of each **(proposed: only the two roles who can act)**.
- "Banned residents" button on an award, shown only when a deactivated resident would have ranked first. View only.
- "Top Contributor" label beside first place of the existing boards when no award is running.

**Resident Standings page:** the same Awards section, read only, with the resident's own rank marked, and its own full ranking page (`/standings/awards`). Hidden for unverified residents, like the rest of the page. Gets the "Top Contributor" label too.

Both: Spinner / Error / Empty states, mobile cards, `formatQty`, `useFetch`, `useMutation`, `react-hook-form` + `yup` for the form. New components under `components/leaderboard/`. No new libraries, no `roles.js` change, hidden when `hasLeaderboard` is off.

## 7. Limitations (accepted, not bugs)

- Staff can create an award with a past start after seeing who leads. They are only warned.
- A contribution is dated when it is saved. Late-typed items count only if the end date is extended, which also counts everyone's newer items.
- Staff can't win, but a staff member could record intake under a relative's account. The intake keeps the collector's name.
- Winner history is saved but has no screen yet; the page shows the current winner only **(proposed)**.
- The prize is text: no stock, and no record of the handover.
- The ranking of an unconfirmed award can change when an intake or redemption is edited or deleted.
- No SMS or bell notification. An announcement is a snapshot and is not updated.

## 8. Out of scope

- Any change to the existing kg and pieces leaderboard besides the label, or points on it
- SMS (compliance item 7) and bell notifications
- Staff awards, more than one winner per award, several prize places
- Linking awards to redemption programs or the Rewards inventory
- Scheduled jobs, automatic winners, a rules builder
- Reports, the sidebar, dark mode

## 9. QA checklist (expected outcome)

Run on the demo database (never Neon).

1. Captain creates a one-material award without points: it ranks residents by that material's own unit.
2. A mixed kg and pieces award can't be saved without points; with points, score = quantity × value, decimals included.
3. Staff and deactivated residents never appear in an award ranking; the existing boards still include staff.
4. Pickup, manual intake and redemption contributions all count; one made on the end day before midnight Manila counts, the next morning doesn't.
5. Past start date shows the warning; a future start shows Upcoming.
6. With no records everything is editable; with records materials, points and start are refused (also by direct API call), and the end date only moves later.
7. A tie shows two rank 1; either can be confirmed without a reason; third place needs one.
8. Winner can't be confirmed before the end day has passed.
9. Editing the winner's intake after confirming leaves the winner and saved score unchanged.
10. Change and undo require a reason and each adds a history row; a confirmed award can't be extended or deleted, and an undone one can't be deleted.
11. Run again pre-fills the form and creates a second award; the first keeps its winner.
12. SK and Treasurer see awards but no action buttons, and the API answers 403.
13. A resident sees active and ended awards with winners, and no reasons or banned list; an unverified resident sees the page locked.
14. Another barangay's award id answers 404.
15. A material used by an award can't be deleted.
16. "Top Contributor" shows only when no award is running.
17. Mobile width: no horizontal overflow. `node --check` passes; no console errors.

### QA results (Dec 9, local demo database)

After the Dec 9 rework (merged controller, new form and full ranking pages) the API and edge checks and the build were run again and passed. The browser check covered the cards, the filter, the form's material cards and switches, the winner window, and both full ranking pages. Creating, editing and saving a winner through the restyled windows was not clicked through again.

Checked by API calls, direct controller calls, `awardRules.check.js`, a production build and a browser click-through (Captain on desktop, resident at 375 px).

- **Passed:** 1 to 10, 14 to 16.

**Final run (Dec 9, after both code reviews):** create, announce, confirm, change, undo, run again, edit and delete were done through the screens; the migrations were applied to an empty database with no schema drift.

- **11, 13, 17:** passed (run again saved; unverified resident locked out on screen; form and winner windows fit at 375 px).
- **12:** SK sees no action buttons. The Treasurer view was not checked on screen.
