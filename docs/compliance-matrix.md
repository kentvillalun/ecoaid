# Compliance Matrix Tracker

Post-defense panel revisions. This file is the single place to see what is done and what is next, so a new chat can pick up from here without the old conversations.

> Last updated: 2026-12-21. Goal: 100% of the panel's recommendations, ideally before the December Christmas break, because the finished system is needed for the internship paperwork. No exact deadline has been given. Ask the adviser for the revision deadline and what "100%" means for the paperwork.

**Working style:** the maintainer writes the code. The AI assistant acts as a senior developer (review, risks, explanations, plans) and writes code only for repetitive work when the maintainer asks. Nothing is committed unless asked. One item at a time, planned only as deep as needed right before building it.

Legend: `[x]` done, `[~]` built but not fully checked, `[ ]` not started, `[?]` waiting on a decision or an outside party.

**How to read this file:** section 1 is the whole picture (what needs attention, what is done). Everything after it is reference: decisions, build notes, leftovers and history.

---

## 1. Dashboard

**Panel items: 12 done, 3 built but unchecked (7, 12, 13).** Nothing else from the panel is open.

### 1.1 Needs attention

**A. Panel items still open**

| # | Item | State | What is needed |
|---|------|-------|----------------|
| 13 | Enhance the app logo | `[~]` built Dec 21, merged and pushed | In-app logo done. Kent still makes the favicon and installed-app icons in the favicon generator (same file names, no manifest edit). Check the live site and a phone. Details: `docs/intent/2026-12-21-logo-rollout/` |
| 12 | Per-user light and dark theme | `[~]` built, pushed | Check on the live site and a phone. Known gap: in light mode the small buttons inside the green card (staff dashboard, resident home) are hard to read. Details: `docs/intent/2026-12-09-dark-mode/` |
| 7 | SMS for points and announcements (panel: optional) | `[~]` built Dec 13, not deployed | Apply migration `20261213145532_add_sms_broadcast` to production, then check the live site and a phone. `docs/intent/2026-12-13-sms-notifications/` |

**B. Built, but not checked on the live site or a phone**

| Work | Still to check |
|------|----------------|
| Dark mode (item 12) | Live site, phone, other color presets |
| Search and pagination | Light mode, color presets, a real phone, ticked collection requests across pages. On standings a resident's own rank can sit behind "Show more" |
| New EcoAid logo (item 13) | Live site, a real phone, switching theme live. Playwright passed 78 of 78 on `ecoaid_demo` (light and dark) |
| Barangay logo | One real upload, light mode, live site |
| Input cleaning, Terms and Privacy Policy | Signup with a real OTP, both legal pages in light mode, a phone, live site. Not tested: leaderboard, pickup notes, program funds, redemption programs, reward items, Super Admin |
| Resident history beneficiary | Phone, live site |
| Resident bottom nav, dark mode | Phone colors, live site |
| States alignment fixes (Dec 9) | Live site, phone. Left as is, to fix only if production reports it: see `docs/PROGRESS.md` |
| Item 14 sidebar groups | The mobile drawer, and the Collector, SK and Treasurer roles |
| Older, never confirmed in this file | The push test of `3e2893e` (checklist in section 5), and the browser click-through of item 1 |

**C. Other open work (not panel items)**

- Rate limits on login and OTP (proposed, not decided; the resend cooldown is frontend only).
- Legal text (Terms and Privacy Policy): have a barangay official or the adviser read it before the final implementation.
- Ask the adviser for the revision deadline and what "100%" means for the paperwork.
- Known limits and technical debt are listed in section 7. They are accepted unless production reports a problem.

### 1.2 Done

| # | Item | Done | Details |
|---|------|------|---------|
| 1 | Uniform text inputs, asterisks on required fields | Nov 17 | Browser click-through still unchecked (1.1 B) |
| 2 | Remove sitio from resident registration | Nov 15 | Staff assign it in Edit Resident |
| 3 | Real-time form validation | Nov 21 | `mode: "onTouched"` on the scoped forms; the rest validate on submit (sections 2, 3) |
| 4 | OTP message masks the number | Nov 2026 | Part of the push test |
| 5 | Activate and ban resident accounts | Nov 22 | Ban and lift, photo-mismatch flag, "Needs review" card (section 2) |
| 6 | Parents as primary users, children as beneficiaries | Nov 25 | Household account, beneficiary on one-time programs, delete release (section 2). Production migration run |
| 8 | Prices always 2 decimals, right-aligned | Nov 21 | `formatCurrency`, `formatQty`; report Excel numbers stored as numbers (Dec 7) |
| 9 | Reward for the monthly leaderboard winner | Dec 9 | Deployed and tested on production (business rules 27) |
| 10 | Expand "MRF" to "Material Recycling Facility" | Nov 21 | Sidebar says "Inventory", page title spelled out |
| 11 | System-wide warning before critical actions | Dec 7 | Confirm summaries, voids, no negative fund balance (section 3; business rules 22 to 25) |
| 14 | Group the sidebar items into categories | Nov 21 | Groups Materials, Finance, Community |
| 15 | Reports as sidebar subitems | Nov 21, reworked Dec 7 | Seven one-table pages (`docs/reports-spec.md`) |

Items 14 and 15 were raised verbally by the panel (panelist not recorded) and are not in the written sheet. They are treated as required, because the panel can raise them again at the next check.

### 1.3 Where each panel recommendation went

| Panel # | Recommendation | Location | By | Tracker item |
|---|---|---|---|---|
| 1 | Standardize text input design, asterisks | Admin | Chair, M1 | 1 |
| 2 | Remove Sitio from address; Barangay is the primary indicator | Admin | M1 | 2 |
| 3 | Real-time validation; OTP message with masked number | Admin | Chair | 3, 4 |
| 4 | Deactivation and banning of accounts | Client | Chair | 5 |
| 5 | Parents primary users, children beneficiaries | Client | All | 6 |
| 6 | Optional: SMS for points and announcements | Admin | Chair | 7 |
| 7 | Pricing two decimals (e.g. Php. 10.00) | All that applies | All | 8 |
| 8 | Reward system for active participation | Leaderboard | All | 9 |
| 9 | Expand MRF to "Materials Recycling Facility" | Admin | Chair | 10 |
| 10 | System-wide warning before critical actions | Admin | All | 11 |
| 11 | Dynamic light/dark themes | Admin | Chair | 12 |
| 12 | Enhance the logo | All that applies | Chair | 13 |
| verbal | Sidebar categories; Reports subitems | Sidebar | not recorded | 14, 15 |

---

## 2. Decisions

### Made

**Item 5, account ban (decided 2026-11-19).**

*Phase A: deactivate and lift (built 2026-11-22)*
- Captain, Secretary and Collector can deactivate a resident through `PATCH /resident/deactivate/:id` and lift it through `/reactivate/:id`. The collector gets the option from the ban prompt at Finalize or Reject (see Phase B), because the Residents page is Captain and Secretary only. There is no reason field.
- No expiry. Staff can lift it at any time (for example after an appeal).
- A deactivated resident is signed out on their next request: the auth middleware answers 401 with the code `ACCOUNT_DEACTIVATED` (it has to be 401, because the frontend hooks only sign out on 401). The login page, the forgot-password reply and the capture page show one fixed generic message (the same for every ban reason, including a resident who does not belong to the barangay): "Your account has been deactivated for violating barangay program rules. Contact your barangay staff to appeal." Staff accounts get their own message, "Contact the system administrator". Forgot-password sends no SMS for a deactivated account.
- Store who, their role and when on the user record (`deactivatedById`, `deactivatedByName`, `deactivatedByRole`, `deactivatedAt`) plus `reactivatedAt`. There is no audit table, so a second ban overwrites the first. Lifting clears the ban fields and sets `reactivatedAt`.
- Residents list: status "Banned" (deactivated and verified) or "Blocked" (deactivated and never verified, usually someone who does not belong to the barangay), a "Deactivated" summary card, and no Verify button for deactivated residents. The Edit Resident modal has a separate section with its own request (not part of Save Changes): a read-only block (who, role, when, previous reactivation) with "Lift ban", or "Deactivate account" on an active resident. Both ask for confirmation. They are disabled while the form has unsaved changes.
- A deactivated resident's open requests (requested, approved, in progress) are hidden from the collector list; collected and rejected history stays.

*Phase B: photo mismatch flags a resident (built 2026-11-22)*
- A "Photo does not match" switch in the Finalize modal, off by default, saved with Finalize. A collector who finds nothing to collect uses the new Reject button in the same modal (required reason plus the same switch). One request saves everything. There is no extra confirmation and no undo snackbar: the switch is a draft until Confirm.
- `PickupRequests.photoMismatch` is the only stored value. The count is computed (`getMismatchStats` in `utils/photoMismatch.js`): collected and rejected pickups with the flag, closed after the resident's `reactivatedAt`. Mismatches are never reset by good pickups.
- Limit 3, and 1 after a ban was lifted (probation). Both are constants in `utils/photoMismatch.js`. Old flags are never deleted.
- When a mismatch brings the resident to the limit, the Finalize or Reject response says so and the collector sees a "Mismatch limit reached" prompt: "Deactivate account" or "Not now". Staff decide; there is no automatic ban. If the prompt is dismissed, the resident stays on the "Needs review" card at the top of the Residents page (Captain and Secretary). Deactivated residents are never flagged.
- Staff can correct a flag later: a "Photo does not match" switch on the detail page of a collected or rejected request (`PATCH /pickup-requests/collection-requests/:id/mismatch`). There is no record of who changed it.

**Item 6, parents as primary users, children as beneficiaries (decided 2026-11-24, built 2026-11-25)**
- The resident account is a household. The account holder earns the points and the redemption transactions stay on the account. Only the reward release can name who in the household received the reward.
- `Program.allowDuplicates` (screen label "Continuous redemption", default on). Continuous: no beneficiary is asked for and nothing is blocked. One-time: the release form asks for the beneficiary's first, middle and last name (all required; "NA" when there is no middle name) and one beneficiary can receive a reward only once in that program.
- The guard is a names-only `Beneficiary` table, unique on program plus cleaned first, middle and last name, linked from `RewardRelease.beneficiaryId` (nullable). It is not a person record and has no link to the `User` table. The names go through `cleanName` / `cleanMiddleName` in `utils/cleanInput.js` (trim, collapse spaces, capitalize each word) so "juan", "JUAN" and " Juan " are the same person. `releaseReward` reads the flag from the database, never from the client, and answers "This beneficiary has already received a reward".
- Once a program has a release, its Continuous / One-time type cannot be changed (`updateProgram` returns 400). A non-boolean `allowDuplicates` is rejected at create.
- `DELETE /rewards/release/:id` (CAPTAIN, SECRETARY, TREASURER, SK, same as the page) removes one release row, scoped to the caller's barangay. Stock and points are computed, so both come back by themselves. The confirm window lists what comes back (item, quantity to stock, points to the resident). A one-time beneficiary can receive again only after all of their release rows in that program are deleted (one visit can create several rows, one per item).
- Program cards and the detail page show the Redemption Type and the Created date. The release history shows the beneficiary (not shown for continuous releases or releases made before this item).

**Decided 2026-11-19 (closing the open questions)**
- **Item 5 storage:** one `photoMismatch` flag on each pickup request plus one nullable `reactivatedAt` on the user. The count is computed, never stored (project rule).
- **Item 8:** keep the `₱10.00` format. All numbers (prices, kg and other floats) show 2 decimals. Anything that shows currency or money is right-aligned, not only table columns (cards, summaries and modals too). Number columns in tables are right-aligned as well.
- **Item 14:** a mixed sidebar like the earlier version. Important modules stand alone (dashboard, collections, residents, settings, and redemption, which should stay one tap away on mobile). Other modules sit under group headings such as Communication or Management. Not every module belongs to a group.
- **Item 15:** Reports is either standalone or inside a group (flexible). When opened it shows its four sections as subitems. Each page shows one section and keeps its own export button (export per section). Decision changed on Nov 21: each page has Export (this section only) and Export all (all four sheets, using the filters last set on each page).

- **Item 3 scope:** real-time validation is not needed on every field or form. Use it where a typo costs something: registration, barangay onboarding, login, staff. Elsewhere, simple validation on submit is enough. This is a design principle, not a shortcut: for each form ask "does it actually need real-time feedback?" The panel asked for real-time validation, so the scoped forms must really have it, and this reasoning is the answer if the panel asks why the rest don't.

**Validation display rules (decided 2026-11-20)**
- `useState` forms stay as they are (no migration to `react-hook-form`). They get inline errors on submit: each invalid field shows its own message under it, replacing vague toasts such as "all fields are required". A field's message clears when the user edits that field. This is not real-time validation.
- Real-time validation (on leaving a field) applies only to the four high-stakes forms in item 3.
- Toasts stay for outcomes and server failures.
- First case: the Edit Resident modal (found in the push test). Add the same to the other `useState` modals as they are touched.

**Other**
- Middle name is required in the frontend forms (signup, resident profile, Edit Resident). The backend keeps it optional for older residents.
- `useUpdate` stays for the pickup request lifecycle; `useMutation` everywhere else.
- `searchResident` uses `$queryRaw` on purpose (staff are included in the search).
- The pickup-request status guard (a COLLECTED request could be rejected through a direct API call) is accepted risk for now.

### Still open

- **Item 5:** nothing open. Staff can correct a flag from the request detail page. Known limits are in section 7.
- **Item 6:** nothing open. Known limits are in section 7. Bugs the production QA finds are tracked as separate fixes.

---

## 3. Build notes per item

What was planned and built for each item, in item order. Keep these short. Go deeper right before building anything new.

**3. Real-time validation**
- Scoped to signup, barangay onboarding, login and staff forms: add `mode: "onTouched"` (gentler) or `"onChange"` to those `react-hook-form` forms and check each field shows its error as the user leaves it.
- All other forms and `useState` modals keep simple submit validation. No new machinery.

**5. Activate and ban accounts**
- Done Nov 22 (Phase A and B). What was built is in section 2.

**6. Parents and children**
- Done Nov 25. What was built is in section 2.

**7. SMS**
- Built Dec 13: staff press a button to text residents about a reward (those with enough points) or an announcement; nothing is automatic. A confirm window shows the text, recipients and estimated credits, and every send is kept in SMS history. Rules: business-rules section 31.
- Not built: texting from the Create Program "announce" toggle, opt-out, editing the text, delivery receipts.

**8. Decimal formatting**
- Find the 15 files that bypass `formatCurrency` (search for `toFixed`, `toLocaleString`, `₱`). Add a plain-number helper (kg and other floats, 2 decimals). Right-align everything that shows money, not only table columns. Where a card or summary makes right-alignment look wrong, decide when building.

**9. Leaderboard reward**
- Built Dec 9: staff-set awards with a prize, chosen materials, dates and a confirmed winner. Intent, spec and plan: `docs/intent/2026-12-08-leaderboard-reward/`; rules: business-rules section 27.

**10. MRF rename**
- Done Nov 21. Visible text only. The sidebar label is "Inventory" and the page title is "Material Recycling Facility Inventory" (singular, as the maintainer chose). The Reports section, the delete modal text, routes and DB names are unchanged apart from that. The Excel sheet name was changed to "Material Inventory Report" on Dec 7.

**11. Warnings**
- Brainstorm: which actions are critical, exact triggers (negative fund balance, large unsold stock), warn or block, where the message shows. Example: negative program fund balance, so tell staff to sell stock before collecting more.
- Done (Dec 7): confirm summaries before the big actions (finalize a collection, record a redemption, create and announce a program, record a manual intake or stock out, record a sale, add an expense). Voiding for sales and expenses. The fund balance can never go negative (server blocks an expense above the balance and a void that would take the balance below zero).
- Parked idea, not built: warn staff to stop accepting materials when too much unsold stock piles up and to sell or stock out first. Deferred because stock is one shared pool (sales and stock outs are not tied to programs, only redemption stock-in is), so a per-program unsold figure would be guesswork, and a fair threshold needs a decision we don't have yet (the MRF's storage capacity, or a per-material rule based on how fast each material sells). If picked up later: an MRF capacity setting with a banner at about 80%, plus the materials that have gone unsold longest, shown as advice (not a block) in the confirm modals.
- Community slice done (Dec 7): Release Reward summary, reward item edit and delete (rules in business-rules section 24), announcement preview before posting, delete announcement guard. Later idea, not built: editing a posted announcement.
- Settings slice done (Dec 7): material unit edit removed, materials are retired or deleted (section 25), Add Material and Add Junkshop confirms, Edit Junkshop changes summary.
- **Item 11 is complete (Dec 7).** Every slice (Dashboard, Residents, Collection Requests, Redemption, Reports, Materials, Finance, Community, Settings) was built and QA'd on the demo database.

**12. Dark mode**
- Built Dec 9: Light, Dark or System for every user, saved on the device per account (no migration), separate from the barangay color preset. Rules: `docs/business-rules.md` section 28.

**13. Logo**
- Built Dec 21. One logo for both themes: dark green container with the mint emblem (`public/brand/ecoaid-icon.svg`); the wordmark is live Baloo 2 SemiBold text, white on the two always-dark screens. The green circle on the auth pages stays and holds the emblem (`ecoaid-emblem.svg`). Old logo files in `public/ecoaid-logo/` and three loose files are kept, unused. Not done here: favicon and installed-app icons (Kent), the old manifest screenshots in `public/screenshots/`. Docs: `docs/intent/2026-12-21-logo-rollout/`.

**14. Sidebar categories**
- Done Nov 21. Standalone: Dashboard, Residents, Collection Requests, Redemption, Reports. Collapsible groups (closed by default, the group with the active page opens automatically): Materials (Manual Intake, Inventory), Finance, Community. Groups with no visible items for a role are hidden. Reports is a heading-style parent with four subitems (seven since Dec 7). Not yet tested: the mobile drawer for Reports, and the Collector, SK and Treasurer roles.

**15. Reports as subitems**
- Done Nov 21. Pages: `/reports/material-inventory`, `/reports/collection-intake`, `/reports/redemption-rewards`, `/reports/program-funds`; `/reports` redirects to the first. Each page has **Export** (its own section) and **Export all**. Filters live in a shared context in `reports/layout.jsx`, so they persist when switching report pages (a page refresh resets them). The Material Inventory page also got a material filter (`GET /reports/materials`). Known gap: the backend groups days in UTC, so records between 00:00 and 08:00 Manila time count on the previous day (fixed Dec 7).
- **Reworked Dec 7** after an audit found wrong numbers (a resident's releases repeated on every redemption row, releases without a redemption in range dropped, UTC day cut, active-only program filter, text amounts in Excel) and missing info from the later work (beneficiary, released by, collector, sitio, balances, budgets). Now seven pages, one table each: Material Inventory (stock card), Collection & Intake, Redemptions, Rewards Released, Reward Stock, Program Funds, Program Budgets. Decisions: one table per page, voided records stay out, stock card without a source column, no separate beneficiary page (Rewards Released filtered by a one-time program is that list). Spec, limitations and QA results: `docs/reports-spec.md`; rules: business-rules section 26. Two fixes found during QA: an edited redemption transaction now keeps its stock rows on the original date, and `useFetch` ignores the answer of a request whose url already changed.

---

## 4. Polish backlog (after the required items)

Not from the panel. Do these only after items 1 to 15, and build once on the Residents list first.

- [x] Search bar and pagination (built Dec 9): numbered pages on larger screens, "Show more" on mobile, search on the long staff and admin lists, all in the browser. Reports are left out. Spec and open checks: `docs/intent/2026-12-09-pagination/`.
- Rate limits, starting with login and OTP.
- [x] Input cleaning and updated Terms & Conditions with a new Privacy Policy (built Dec 9): backend cleaning of typed text, two legal documents on signup and resident Settings. Not yet checked: signup with a real OTP, light mode, a phone, the live site. `docs/intent/2026-12-09-input-cleaning/`
- [~] Barangay logo (built Dec 9): upload on Settings, shown in the staff sidebar and the resident Barangay Contact card. Pushed to `main`; a real upload and the live site are not yet confirmed. `docs/intent/2026-12-09-barangay-logo/`

---

## 5. Order of work

Remaining order: check the built items on the live site and a phone (1.1 B), then make the favicon and app icons (item 13, Kent) and check the new logo on a phone.

Push-test checklist for `3e2893e` (on `ecoaid_demo`; `DATABASE_URL` was checked on 2026-11-19 and points to local `ecoaid_demo`; never Neon; for phone testing, run both servers locally and expose only the frontend through a tunnel; use the blank-SMS-key guard when testing signup): middle name on every screen, Edit Resident (no change, sitio only, no middle name, no sitio), resident profile edit, decline modal, approve and schedule, name search, OTP screen.

---

## 6. History (2026-11-15 to 2026-11-17)

All of it is committed and on `origin/main` (checked 2026-11-18).

| Commit | What |
|---|---|
| `0abe381` | Remove sitio from registration, polish the OTP screens |
| `b7b8e5e` | Hide sitio fields when residents have no sitio |
| `8e06058` | Middle name field in the Edit Resident modal |
| `81e8de2` | Required-field asterisks on the remaining forms |
| `9d40215` | Tighter admin and barangay login cards |
| `8b31155` | Asterisks on the barangay form |
| `cc3614c` | Middle name column (migration `20261115043552_add_middle_name_in_user_table`), staff form field, Deactivate/Reactivate for staff (`PATCH /admin/barangays/:id/staff/:staffId`) |
| `3e2893e` | 31 files, the batch below. Its message only mentions the rejection fix, the asterisks and this tracker |

**Batch `3e2893e` in detail**
- **Middle name shown everywhere** as "First Middle Last": `formatFullName` helpers in `frontend/src/lib/` and `backend/src/utils/`. Backend queries that build a name also select `middleName`. About 11 frontend screens use the helper. The home greeting stays first-name-only. Name searches also match the middle name.
- **Resident profile page:** middle name field added. Asterisks only in edit mode. Save blocks blank required fields. The backend returns and saves `middleName`, rejects blank first name, last name or phone number, and trims.
- **Edit Resident modal:** fixed the sitio comparison bug (it compared a name to an id, so "no changes" was never detected and Save showed "Edit failed"). Values are trimmed. `editResident` scopes the sitio lookup to the caller's barangay.
- **Decline modal:** asterisk on the reason, blocks an empty reason, controlled textarea cleared on close, shows the server's error, typo fixes.
- **`useUpdate` hook:** returns `false` on failure, resets `isLoading`, exposes `errorMessageRef`.

---

## 7. Known leftovers

- Old records keep first-and-last-name text in stored `performedBy` and `collectorName` columns.
- A `react-hooks/set-state-in-effect` lint error on the resident personal information page (existed before).
- No build, browser click-through or end-to-end test has been confirmed on `3e2893e` in this file (the push test, section 5, covers it).
- **Production:** before the deployed backend runs this code (it now selects `middleName`), check that the production database has the middle name migration applied (`prisma migrate deploy`).
- **Item 5 limits:** (1) nobody is recorded when a mismatch flag is corrected from the detail page. (2) The reject endpoint has no status guard, so a direct API call can reject a collected request (the pickup-request status guard is already an accepted risk above). (3) The forgot-password reply now tells anyone who types a phone number that the account is banned, which the old generic reply avoided on purpose. (4) Banned residents' open requests are hidden from the staff request list and, since Dec 9, left out of the dashboard Pending requests count; reports only read collected requests, so their history stays. (5) The Reject link in the request list rows (the plain-link version) was checked in the browser on Dec 9: it opens the same modal as the detail page and the empty-reason check works.
- **Line endings:** working files are CRLF but the repo stores LF, so `git status` lists about 31 files as modified while `git diff --ignore-space-at-eol` shows nothing. Settle `.gitattributes` or `core.autocrlf` before the next commit.
- **Item 6 limits (not bugs):** (1) There is no cap on how many beneficiaries one household can register in a one-time program; points are the only limit. (2) Two releases for the same brand-new beneficiary at the same instant can both pass the check (marked `shortcut:` in `releaseReward`; move the check into the transaction if it ever happens). (3) ~~The resident's own history does not show the beneficiary~~ Fixed Dec 9: a claimed card shows a Beneficiary row (see `docs/intent/2026-12-09-resident-history/`). (4) Releases made before item 6, and continuous releases, have no beneficiary. (5) Deleting a release returns points at the reward item's current `pointCost`, not a snapshot. (6) Names are cleaned but free text, so a misspelling is a different beneficiary. (7) `cleanInput.js` now has a check script (`node src/utils/cleanInput.check.js`, Dec 9). (8) Production migration `20261124105401_add_beneficiary_and_allow_duplicates` was run before deploy (Shipped log).
- **Technical debt, input cleaning (found 2026-11-24; fixed Dec 9 on `feat/input-cleaning`, backend only; old rows are not cleaned, by decision; see section 4 and `docs/intent/2026-12-09-input-cleaning/`).** Original note: there is no shared rule for typed text, and nothing changes letter case anywhere. The backend trims only in a few places (resident profile edit, junkshop add). Saved as typed, with no trim: signup names (`auth.controller.js`), staff names and the barangay name (`barangay-accounts.controller.js`), the household name in manual intake (it is trimmed only to check it is not blank), the reward item name, announcements and program expenses (these are trimmed only in the frontend form). So "juan", "JUAN" and "Juan " are stored as three different values, which hurts search, duplicate checks and reports. Fix later: decide one rule (trim, collapse extra spaces, a case rule for personal names), apply it on the backend, and decide whether old rows get cleaned. Build it before any duplicate check that compares typed names (item 6 beneficiary).
- **Technical debt, Terms and Conditions and policy update (noted 2026-11-24; mostly done Dec 9: new date, repeated line removed, a separate Privacy Policy; the household clause was added to Terms section 4 on Dec 9).** Original note: `termsContent.js` was last updated on September 5, 2026 and says nothing about household accounts. Item 6 is built as a household account with an optional beneficiary name, so the Terms need a clause saying the account holder answers for the contributions and rewards recorded under the account. Do this as one review of the Terms and the policy text: add that clause, remove the line repeated in section 4 ("Any activity performed using your account is your responsibility."), and change the last-updated date. The signup page gets no household note, because how the account is used depends on each barangay's program.
- **Duplicate pickup requests (noted 2026-11-25, fixed; checked in the code 2026-12-09):** the capture page disables Submit while sending and sends a `clientRequestId`, and `PickupRequests` is unique on `userId` plus `clientRequestId`, so a double press or retry saves one request. The other submit buttons (manual intake, redemption, release) have not been checked for the same weakness.

---

## 8. SMS provider email (draft)

Answered: Semaphore replied that SMS may be used in any part of the app. The draft is kept for reference.

**To:** Semaphore support
**Subject:** Using our approved sender name for non-OTP notifications (EcoAid)

Hello Semaphore team,

We use Semaphore for one-time passwords in EcoAid, a waste management and recycling system for barangays in the Philippines. Our sender name is currently approved and working for OTP messages through the OTP endpoint.

We would like to start sending informational messages to our residents, for example:
1. A short update on their recycling points balance.
2. A notice when their barangay posts an announcement.

Could you please advise on the following:
1. Can our existing approved sender name be used for these messages through the regular messages endpoint, or do we need to register a separate sender name? If so, what are the requirements and how long does approval usually take?
2. Are there content rules or template approvals for informational or notification messages?
3. How are these messages priced compared with OTP messages, and how are credits counted for messages longer than one SMS?
4. Do you require opt-out or consent handling for messages like these?
5. Are there rate limits or sending-time restrictions we should plan for? We expect a few hundred recipients per barangay during our pilot.

Thank you for your help.

Best regards,
[Your name]
[Account email registered with Semaphore]
[Current sender name]