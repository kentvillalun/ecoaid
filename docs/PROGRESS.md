# EcoProfit — Progress Log

This file tracks completed work, known technical debt, and open items across sessions. Newest entry on top.

> Note: this file didn't exist before 2026-09-06. The docs that `CLAUDE.md` references (`docs/project-overview.md`, `docs/business-rules.md`, `docs/module-boundaries.md`, `docs/current-progress.md`, `AGENTS.md`) do exist and were brought up to date on 2026-10-20, again on 2026-11-11 and again on 2026-11-18.

---

## 2026-12-21

### Completed

- **Item 13, new logo** (branch `feat/new-logo`, merged to `main`): `Logo`, `LogoWithName` and `LogoCircle` use two small vector files in `public/brand/` (`ecoaid-icon.svg`, `ecoaid-emblem.svg`) instead of the ~790 KB raster-in-SVG files. The wordmark is live text (new `onDark` prop for the login splash and "Designed for Mobile"). Playwright on `ecoaid_demo`: 78 of 78 checks in light and dark mode.

### Open items

- Favicon and installed-app icons: Kent, in the favicon generator, same file names.
- Old logo files kept on purpose (`public/ecoaid-logo/`, `logo-labeled.svg`, `logo-solo.svg`, `onboarding/Ecoprofit logo.svg`); unused, safe to delete later.
- Debt: manifest screenshots in `public/screenshots/` show the old UI; the three "ecoaid" wordmark copies (two sidebars, `LogoWithName`) can drift; not checked on a real phone or a live theme switch.

---

## 2026-12-13

### Completed

- **Item 7, SMS notices** (branch `feat/sms-notices`): staff text residents about rewards and announcements, with a confirm window and SMS history; Privacy Policy updated. One migration (`20261213145532_add_sms_broadcast`). Tested end to end on `ecoaid_demo`, including real texts to one test number; the credit estimate matched. Not deployed.

### Open items

- Production: `npx prisma migrate deploy` before the new backend runs; do not set `SMS_DRY_RUN`.

---

## 2026-12-09

### Context

Last feature day before the final implementation (2026-12-10).

### Completed

- **Item 9** — leaderboard awards, deployed and tested on production.
- **Item 12** — light, dark and system appearance, plus renamed color presets. Tested on `ecoaid_demo`, reviewed, pushed to `main`.
- **Search and pagination** (polish backlog) — all long lists; build passes, checked on `ecoaid_demo` at desktop and 390px.
- **Resident history beneficiary** (merged to `main`: `1f90e85`, `3606ff0`) — claimed cards in the resident's Redemption History show a Beneficiary row; `getMyHistory` selects the beneficiary; both history and the reward page use `formatFullName`, which now skips an "NA" middle name. Lint clean, checked in the browser on `ecoaid_demo` (dark, 390px). Not checked: `npm run build`, light mode, a long name, a phone. Docs: `docs/intent/2026-12-09-resident-history/`.
- **Resident bottom nav, dark mode** (`953a71c`) — deeper brand green for the active tab, a quieter grey for inactive tabs and a green-tinted top border. Not checked on a phone or the live site.
- **UI polish** — Active/Inactive tabs for redemption programs; stock movement filters beside the search on desktop.
- **Barangay logo** — upload on Settings; shown in the staff sidebar and Barangay Contact card. Tested on `ecoaid_demo` with a sample link.
- **Input cleaning, Terms & Conditions and a new Privacy Policy** — merged to `main` (`28c5f2d`, review fixes `f456e1a`). Backend only; verified on `ecoaid_demo` for announcements, resident edits, junkshops and materials, and both documents on signup and resident Settings (dark mode, 390px). Review fixes: phone numbers are saved only as plain `09xxxxxxxxx` (`+63` becomes `0`) and the backend rejects other formats on every route that saves one; blank names are refused on edit; a junkshop needs a name; `formatFullName` (backend and frontend) skips the "NA" middle name.
- **Merged and pushed to `main`** — search and pagination, the logo, three review fixes and a leaderboard error-message alignment fix.
- **States audit and fixes** (`6780387`, typo follow-up `cef9eca`, import cleanup `caf3f86`, branch `fix/states-alignments`, merged and pushed to production) — checked loading, error and empty states on the barangay, resident and Super Admin pages at 390px and 768px, report first, then fixed. Fixed: off-center error blocks (Award Rankings, resident Community, Super Admin barangay detail and Sitios section); resident Award Rankings spun forever when `/api/resident/me` failed (it now shows the error block with Reload); "coudn't" typos (all of them, with `cef9eca`); a failed barangay-info load on resident Community now shows a message and a retry. Frontend only, no migration. Not checked on the live site or a phone.

### Decisions

- Appearance is saved on the device per account: no migration.
- SMS (item 7) is deferred until after the final implementation, as an additional feature only if the stakeholders want it.
- No page-level `loading.jsx` spinner screens.

### Open items

- Check item 12 on the live site and a phone.
- Light mode: small buttons inside the green dashboard/home card are hard to read.
- Portal pages are now rendered on the server, so taps may lag on a weak signal.
- No backend rate limit on login or OTP (the resend cooldown is frontend only).
- Pagination still to check: light mode, color presets, a real phone, ticked collection requests across pages. On standings, a resident's own rank can sit behind "Show more".
- Barangay logo: confirm one real upload, light mode and the live site.
- **States audit, left as is** (fix only if production reports it or it is reproduced): spinner and skeletons together on staff Redemption at 390px; spinner 8px off-center on staff Leaderboard and resident Standings loading at 768px; empty blocks narrower than their container on resident Community, Updates and Notifications at 768px; some Reports error/empty text clipping at 768px (not confirmed); `/capture` and the Super Admin register page have no state blocks. Not tested: 1024px, Collector/Treasurer/SK roles, light mode, auth pages, a real phone.
- **Pattern to remember:** a page that shows `<Spinner />` while `!data` spins forever when the request fails. Read `isError` from `useFetch` and show the shared `Error` block. Other resident pages gated on `/api/resident/me` may still have it.
- **Leftover imports:** the stray `div` import in resident `standings/awards/page.jsx` was removed (`caf3f86`). `(barangay)/layout.jsx` still has an unused `title` import from `motion/react-client` (an editor auto-import). Harmless, remove next time that file is touched.
- Server-side pagination only if stakeholders report that lists are slow.
- Input cleaning: forms still show what was typed until it is saved; saved data from before is not cleaned; the barangay contact number now follows the same 09xxxxxxxxx rule as every phone number; not tested: signup/OTP flows (real SMS key), leaderboard, pickup notes, program funds, redemption programs, reward items, Super Admin forms.
- Legal text: have a barangay official or the adviser read both documents before the final implementation.
- Next: item 13 (the EcoAid app logo).

---

## 2026-12-07

### Context

Post-defense item 11 (warnings before critical actions) finished, and the Reports module reworked after an audit. The item 11 slices were committed one by one; the Reports rework and two fixes found during its QA are in the latest commits. Details in `docs/current-progress.md` (Dec 7 section) and `docs/reports-spec.md`.

### Completed

- **Item 11** — confirm summaries before every critical action; edit/delete for manual intakes and stock outs; void for junkshop sales and program expenses; reward item edit/delete; announcement preview and delete guard; material retire/delete (no more unit edits); junkshop confirms. Rules in `docs/business-rules.md` sections 22 to 25.
- **Reports** — seven one-table pages (Material Inventory, Collection & Intake, Redemptions, Rewards Released, Reward Stock, Program Funds, Program Budgets), Manila-day dates, opening/closing balances, beneficiary and collector columns, totals, numeric Excel cells. Rules in section 26.
- **Fixes** — redemption edits keep the original stock date; `useFetch` ignores stale answers.
- **QA** — every report reconciled against its source page on `ecoaid_demo` (stock balances, fund balance, budgets, reward stock, points); exports checked by opening the workbook; 390px layout; a sweep of the main pages after the `useFetch` change.

### Decisions

- Reports: one table per page; voided records are left out; Material Inventory is a stock card with no source column; no separate beneficiary page.
- A material's name and unit are never edited (retire or delete instead).
- Money records are voided, never edited or deleted.

### Open items

- Collector of an app pickup request is not recorded (schema change, later).
- Demo data: Aluminum Cans still opens Nov 20 at -4.5 kg because of a redemption edit made before the fix; saving that transaction again fixes it.
- Not tested as the COLLECTOR role; ESLint is run by the maintainer.
- Next: compliance items 9 (leaderboard reward, needs decisions), 12 (theme), 13 (logo), 7 (SMS, waiting on Semaphore); Terms and Conditions rewrite at the end.

---

## 2026-11-18

### Context

Docs-sync after the final defense passed. The panel's revisions are tracked in `docs/compliance-matrix.md` (13 items). This entry covers the commits from `da79c1f` (2026-11-13) to `3e2893e` (2026-11-17), compared against the code. The redemption edit/delete from the 2026-11-11 entry landed on `main` as `24a8572`. `main` matches `origin/main`.

### Completed

- **Sidebar in workflow order** (`da79c1f`): one flat list in the order the system is used (collect, store, reward, sell, account for, report) instead of three collapsible groups; "Manual Pickup" is now "Manual Intake" and "Reward" is "Rewards". `docs/defense-demo-script.md` follows the same order.
- **Middle name** (migration `20261115043552_add_middle_name_in_user_table`): `User.middleName`, nullable. Asked at signup, in the staff form, in Edit Resident and on the resident profile. The frontend forms require it; the backend keeps it optional because older residents have none. `formatFullName` (`frontend/src/lib/`, `backend/src/utils/`) gives "First Middle Last" on about 11 screens, and every backend query that returns a name also selects `middleName`. Name searches (`searchResident`, redemption, reward inventory) match the middle name too.
- **Sitio removed from resident signup** (`0abe381`, `b7b8e5e`): `register` and `verifyOtp` no longer take or check a sitio. Staff assign it in Edit Resident, and `editResident` now scopes the sitio lookup to the caller's barangay. Sitio columns hide when none of the listed rows has one; the Residents filter and the Edit Resident dropdown hide when the barangay has no sitios; the resident profile hides the sitio when the resident has none.
- **Staff accounts can be deactivated and reactivated** (`cc3614c`): `PATCH /admin/barangays/:id/staff/:staffId` (`updateStaffStatus`) sets `isActive` for staff of that barangay only. `StaffTable` has a Deactivate/Reactivate action with a confirm modal and an Active/Inactive pill, and a deactivated account no longer fills its role. Login and `authMiddleware.js` already rejected inactive users.
- **Required-field asterisks** (`8b31155`, `81e8de2`, `3e2893e`) based on each form's own validation, not a shared input component. The OTP screen masks the phone number.
- **Validation and error handling** (`3e2893e`): profile update and `editResident` trim values and reject a blank first name, last name or phone number; the Edit Resident "no changes" check no longer compares a sitio name to an id (Save with no changes used to show "Edit failed"); declining a pickup request needs a non-blank reason (trimmed on the server, blocked in the modal, server message shown); `useUpdate` returns `false` on failure, resets `isLoading` and exposes `errorMessageRef` like `useMutation`.
- **Docs second pass (same day):** the FR doc still said image recognition was "not implemented" (FR7) and that no dedicated verify action existed (FR27), and its Manual Intake, MRF Inventory and resident-list role notes predated the Nov 10 changes; all were revised from the code. Older entries in `docs/current-progress.md` that describe the sitio signup are marked as superseded, and the demo script is marked as written for the defense.

### Decisions

- Middle name is required in the frontend forms and optional in the backend.
- `useUpdate` stays for the pickup request lifecycle; `useMutation` is used everywhere else.
- `searchResident` keeps `$queryRaw` on purpose (it searches residents and staff together by joined name). It is the one exception to the "no raw SQL" rule.
- The missing status-transition guard on pickup requests is accepted risk for now.

### Open items

- No build, browser click-through or end-to-end test has been run on `3e2893e`.
- Production: apply `20261115043552_add_middle_name_in_user_table` with `prisma migrate deploy` before the deployed backend runs this code.
- Line endings: working files are CRLF, the repo stores LF, so `git status` shows about 31 files as modified with no real change. Settle `.gitattributes` or `core.autocrlf`.
- Old records keep first-and-last-name text in the stored `performedBy` and `collectorName` columns.
- A `react-hooks/set-state-in-effect` lint error on the resident personal information page (it predates this work).
- Remaining panel items are in `docs/compliance-matrix.md`.
- `fr-process-documentation.md`: FR1, FR4, FR5, FR7, FR9, FR10, FR11, FR14, FR20, FR26, FR27 and FR30 were revised from the code, not re-verified in the running app.

---

## 2026-11-11

### Context

Docs-sync after the pilot-test fixes (merged 2026-11-10) plus one new feature: correcting redemption transactions. The docs had last been updated on 2026-10-21, so everything from `fb3cace` (2026-10-24) onward is covered here and in `docs/current-progress.md`.

### Completed

- **Redemption edit and delete** (uncommitted on branch `feat/redemption-edit-delete` when this was written): `PATCH` and `DELETE /redemption/transactions/:id`, Edit/Delete in the transaction detail header, an Edit link on the Redemption page table and cards. Both rewrite or remove the transaction's own stock ledger rows and are blocked when the stock was already sold or the resident's points already spent. Verified through the API on the local `ecoaid_demo` database. Rules are in `docs/business-rules.md` section 20.
- **Pilot-test fixes** (one-tap resident verify and sitio filters, manual intake Registered/Not registered toggle, Single/Assorted override when finalizing, editable material units and junkshops, classifier follows the barangay's unit, MRF Inventory with two units) and the resident app polish (install prompt, how-it-works card and help video, redesigned program cards). Details in `docs/current-progress.md`.
- **Docs touched:** `docs/business-rules.md` (rules 5, 6, 11, 15, 17 and new rule 20), `docs/module-boundaries.md`, `docs/project-overview.md`, `docs/current-progress.md`, and the local `CLAUDE.md`/`AGENTS.md`, whose "append-only ledger" wording now notes the redemption exception.

### Open items

- Redemption edit/delete: the buttons were not clicked through in the browser, and the API test records are still in `ecoaid_demo` (reseed with `prisma/demo-seed.js` to clean, which wipes everything else).
- The outcome of the Nov 8 field evaluation is not recorded in the docs.
- `fr-process-documentation.md` does not cover redemption edit/delete and was not re-verified.
- No history is kept of an edited or deleted redemption transaction.

---

## 2026-10-20

### Context

Docs-sync plus the end of the redemption overhaul. Every doc was compared against the code and the commit history since 2026-09-12; `CLAUDE.md` and `AGENTS.md` had not been touched since April, `README.md` since June. This entry records what changed in the code and what the audit found.

### Completed

- **The resident is now the beneficiary** (migration `20261020095552_resident_as_beneficiary`): `Beneficiary` table, `EducationalLevel` and the stored `points` total are gone; `residentId` on `RedemptionTransaction` and `RewardRelease`; `residentName` snapshots; balances computed per resident per program. Details are in `docs/current-progress.md` (Oct 2026 update).
- **Program editing** now removes deselected materials (unless used), supports cash programs, and locks the points/cash mode once a program has transactions; materials must belong to the caller's barangay.
- **Reward release / reports / program filters** converted to the new model; `useMutation` surfaces the server's 4xx message.
- **Manual intake can record staff** (attendance contributions) and staff appear on the leaderboard.
- **Core materials changed** to match the pilot barangay (glass bottle types, `Cans (Lata)`, `Scrap Metal (Landok)`, `Tin Cans` by kg).

### Audit findings (all fixed unless listed under open items)

- A resident who only took part in redemption stayed unverified and was locked out of the resident Programs page. Recording a redemption transaction now marks the resident verified.
- `createProgram`/`updateProgram` accepted material ids from other barangays. Now rejected.
- A reward release listing the same item twice was checked row by row against stock. Rows are merged first.
- `updateProgram` returned 400 for unexpected errors; it now returns 500 so internal messages are not shown to users.

### Added later the same day

- Resident home screen points tile (with a program picker saved on the device), points on each Programs page card, a resident redemption history page (`/programs/history`), and `/programs` added to the `proxy.js` matcher (it had been missing, so the server-side login redirect never ran for it).

### Open items

- Resident redemption history has no pagination (latest 100 transactions and 100 releases).
- Production rollout of the migration: snapshot, `prisma migrate deploy`, deploy in one window, `seedCoreMaterials()` for the new materials.
- No "who has not submitted" view; non-submitters are found by comparing lists. Unregistered households are not traceable.
- Reports repeat a resident's releases on each of their transaction rows.
- Lint: 18 errors exist in older frontend files outside the redemption work (e.g. hooks called conditionally, setState in effects); not fixed.
- `junkshop-sales /prices` still allows `SK` on the backend while `ROLE_MATRIX` blocks `/junkshop-sales` for `SK`.
- `fr-process-documentation.md` was updated from code, not re-verified in the running app.

---

## 2026-09-12

### Context

This entry is a docs-sync audit, not a coding session: `docs/current-progress.md` and `docs/project-overview.md` hadn't been updated since an "Aug 27, 2026" entry, and a large stretch of real commits (2026-09-05 through 2026-09-12) had landed with no corresponding doc update. Both files have now been brought current — see them for full detail. This entry reconciles this file's own "Still open" / "known technical debt" lists against what actually shipped in that window.

### Completed since the last entry (superseding items below)

- **Super Admin Dashboard is no longer a placeholder.** `GET /admin/onboarding-status` (`admin-dashboard.controller.js`) now returns every barangay with a computed `isIncomplete` flag (missing CAPTAIN/SECRETARY/TREASURER staff, or zero sitios); `/admin-dashboard` shows onboarded-vs-needs-attention counts plus an `IncompleteSetupTable`/`IncompleteSetupCard`. The "Coming soon" placeholder mentioned in the 2026-09-06 entry below is gone.
- **Claude-powered recyclable image classification shipped** on the resident capture flow — this resolves the "Image recognition approach" item parked below. Landed as a general-purpose vision LLM call (`claude-sonnet-5` via `@anthropic-ai/sdk`), not Teachable Machine: `POST /pickup-requests/classify` (`image-recognition.controller.js`), constrained to a fixed material catalog (`backend/src/utils/coreMaterials.js`'s `CORE_MATERIALS`), rate-limited (5 req/min, `express-rate-limit`). Frontend compresses the photo client-side (`browser-image-compression`) before sending it, then auto-fills the capture form from the response, with a manual-entry fallback. No formal accuracy evaluation against the 5 target material classes was recorded anywhere in the commits — if the adviser wants that number, it still doesn't exist.
- **A real cross-tenant IDOR was found and fixed** (not in the 2026-09-06 list, found later): `updateStatus`/`getRequest` (pickup requests) and `updateProgram` (redemption) resolved records by `id` alone, so a barangay admin could view/mutate another barangay's rows by id. Fixed by scoping every `where` to the caller's own `barangayId`.
- **Deployment moved off the stale-Neon-schema path**: backend now runs on Render (`ecoaid-ydrs.onrender.com`), not the Railway URL referenced in older docs; `@prisma/adapter-pg` moved to real `dependencies` since it's required at runtime there. The Hostinger VPS/PM2/Nginx plan mentioned under "Parked" below does not appear to have been used — Render was the path actually taken.

### Re-checked: items below, current status

- **`BarangayTable.jsx` row-click TODO — still not fixed.** The commented-out `onClick` is still there; the row itself is still not clickable. (The "View details" button in the same row does work, so it's a UX gap, not a broken feature.)
- **Stray `console.log`s — partially cleaned up.** The one in `barangay-accounts/[id]/page.jsx` (`staffData`) is gone. The ones in resident `home/page.jsx` (`requestData`) and `program-funds/page.jsx` (`modules`) are both still present.
- **Duplicate `paga.jsx` file — deleted.** Only `page.jsx` exists under `admin-dashboard/` now.
- **Schema debt (`Barangay.redemptionMode` dead field, `hasCollectionRequests` default-`true`) — both still present, unchanged.**
- **Super Admin's own Settings page — still doesn't exist.** Still open.

### New gap found during this audit (not previously flagged anywhere)

- **Barangay `has___` feature flags are enforced client-side only, not at the `proxy.js` middleware level.** Role-based access (`ROLE_MATRIX`) *is* enforced server-side in `proxy.js` — a role without access to a route is redirected to `/403` even on direct URL access. But `proxy.js` never fetches a barangay's `has___` flags at all; that check only happens in `Sidebar.jsx` (hides the nav link) and in the handful of pages that call `getBarangayModules` themselves (`program-funds`, resident `home`/`standings`). A staff member whose *role* is allowed into a route but whose *barangay* has that module disabled can still reach the page directly by URL. Tracked as the top item in `docs/current-progress.md`'s Next Steps.

---

## 2026-09-06

### Completed this session

**Barangay Accounts module** — list page (`BarangayTable`/`BarangayCard`), register form, detail page, edit page. Backend controllers (`getBarangays`, `registerBarangay`, `editBarangay`, `getBarangayDetails`) all have uniqueness checks on zip code and contact number, correctly scoped to exclude self on edit (`id: { not: id }`). Verified: all routes registered under `authenticateSuperAdmin` at `/admin`, all frontend pages/components exist and are actually rendered (not just present in isolation).

**Staff Accounts feature** — `registerStaffAccount` and `getStaffAccountsByBarangay` controllers, nested under the barangay detail page (`StaffTable` + `AddStaffModal`, both confirmed rendered there). Includes a fix for a real duplicate-role bug: a barangay had two Treasurer accounts, and the table was silently hiding the second one via `.find()`. Resolved by rendering every account as its own row, with missing-role placeholders detected separately via a `Set` lookup against `STAFF_ROLES` rather than one row per fixed role slot.

**Sitio Management** — `createSitio`, `getSitios`, `editSitios` controllers, uniqueness scoped to `barangayId + name` matching the schema's `@@unique` constraint. Frontend uses a tag-input pattern (not a table, not a batch form): a single shared input toggles between "Add" and "Save" mode depending on whether a pill is selected, with inline error handling and a discard (X) affordance. The Add/Save button is a text link on mobile and a `gradient-button-admin` pill (with icon) on `md:`+, matching the rest of the page's action buttons.

- Bug found and fixed during this work: `createSitio`'s duplicate check used an invalid `findUnique` shape (`{ name, barangayId }` instead of the compound key) *and* inverted logic — it rejected brand-new names as duplicates and let real duplicates through. Fixed to `findUnique({ where: { barangayId_name: { barangayId: id, name } } })` with correct polarity (`if (existingSitio) → 400`).

**Module-flag gating** — extended the existing `getTheme` controller (shared between the barangay-staff and resident theme endpoints, `/settings/theme/staff` and `/settings/theme/resident`) to also return a `modules` object alongside `theme`, without breaking the existing response shape. Wired into:
- Barangay sidebar filtering (`MODULE_FLAG_MAP` + `passesModuleCheck` in `Sidebar.jsx`, layered on top of the existing `ROLE_MATRIX` role filtering, fed from `DrawerContext` in `(barangay)/layout.jsx`).
- Program Funds page — the Program Budgets section and the Add Expense button are both hidden unless `hasRedemptionManagement && hasRewardInventory` are true.

**Resident-side leaderboard gating** — Home page's "Rank #1" pill / "View standings" link (and the click-through to `/standings`) hidden when `hasLeaderboard` is false. Standings page redirects to `/home` if accessed directly without the flag enabled.

**Resident Settings page cleanup** — removed the non-functional Language/Dark Mode toggles, replaced with a single "Terms & Privacy" row linking to a new dedicated page (`/profile/settings/terms`), which pulls its content from the same `@/lib/termsContent` module that `TermsModal` already used — genuine reuse, not a duplicated copy.

All of the above was independently re-verified against the actual code (routes, controllers, and rendered JSX — not just component files existing in isolation) before writing this entry.

### Known schema-level technical debt (not yet addressed)

- `Barangay.redemptionMode` confirmed fully dead via codebase audit — zero references in any controller, route, or frontend file (only shows up in `schema.prisma` and one old migration). Superseded by per-Program redemption fields (`isCashMode`/`pointValue`/`cashValue`). Safe to remove in a future schema cleanup pass, not urgent.
- `hasCollectionRequests` schema default of `true` reconsidered as incorrect — not every barangay runs collection requests on a fixed schedule; should probably default to `false` like the other three module flags. Not yet changed.

### Still open for Super Admin

- Dashboard page — still a placeholder (`AdminHeaderCard title="Admin Dashboard" subtitle="Coming soon"`), content/design not yet decided.
- Settings page (Super Admin's own, distinct from the resident-side Settings just cleaned up) — doesn't exist yet, not yet designed.

### Parked, cross-cutting concerns

- **Image recognition approach**: adviser confirmed (per direct conversation) the constraint is "check what is suitable, as long as accurate and reliable" — not a strict ban on LLM-based approaches specifically. A general-purpose vision-capable LLM API (e.g. Claude) is being considered as a viable alternative to Teachable Machine, based on prior positive experience using it for a receipt-scanning feature in an unrelated project. Still needs an actual accuracy evaluation against the 5 target material classes (Aluminum Cans, Plastic Bottles/PET, Cardboard, Alak Bottles, Beer Bottles) before finalizing — not yet started.
- **Deployment**: Neon PostgreSQL schema still stale relative to local development (`prisma migrate deploy` not yet run against production). Hostinger VPS/PM2/Nginx setup not yet started.

### Found during this session's audit — not yet fixed, flagging so it isn't lost

- **`BarangayTable.jsx` (desktop table) rows are not actually clickable.** Each row has `hover:cursor-pointer` styling but the navigation handler is commented out behind a stale `// TODO: onClick={() => router.push(...)} once wired`. The mobile `BarangayCard` equivalent already has this wired for real (`handleClick={() => router.push(\`/barangay-accounts/${b.id}\`)}`), and the destination page (`[id]/page.jsx`) is fully built — so this is a straightforward one-line fix, not blocked on anything.
- Stray debug `console.log(...)` left in: `barangay-accounts/[id]/page.jsx` (`staffData`), resident `home/page.jsx` (`requestData`), `program-funds/page.jsx` (`modules`). Harmless but should be cleaned up before shipping.
- Duplicate/typo file `frontend/src/app/(admin)/admin-dashboard/paga.jsx` — not matched by Next.js routing (real file is `page.jsx`), holds an old "This is a temporary admin page" placeholder. Dead, safe to delete.
