# Business Rules

## 1. Immediate Sorting

All materials are sorted immediately during collection or intake. No delayed sorting.

This is by design: finalizing a collection, a manual intake or a redemption transaction puts the materials into the MRF inventory right away, so no one has to sort and re-enter them later. A barangay that already sorts by hand after its Sunday collection and only tracks who contributed can keep using pickups and Manual Intake as they are. A barangay that wants points per resident uses a Continuous redemption program (a value per material, in each material's unit) and records redemption transactions instead; points are calculated for the resident and the stock goes in at the same moment.

---

## 2. Contribution / Intake as the Core Entity

All recyclable material intake is recorded as a **Contribution / Intake Transaction**, through one of two channels:

- **Pickup request** (resident asks for a pickup; recorded when the request is COLLECTED, ledger source `COLLECTION_REQUEST`)
- **Manual intake** (staff record Sunday EcoAid, events, barangay hall exchange or any direct submission, ledger source `MANUAL_INTAKE`)

The real-world occasions (Sunday EcoAid, event collection, barangay exchange) are not stored as separate fields; they are all manual intake.

---

## 3. Collection Requests Scope

Collection Requests handles pickup workflow only (override / on-demand). Sunday EcoAid, events, and barangay exchange do NOT create requests. Collection requests are optional per barangay (`hasCollectionRequests`); not every barangay practices them.

---

## 4. Pickup Request Lifecycle

REQUESTED → APPROVED → IN_PROGRESS → COLLECTED, or REQUESTED → REJECTED.

A resident can CANCEL a request only while it is REQUESTED. A REQUESTED request older than 2 days is EXPIRED automatically (checked whenever the list is fetched; there is no scheduled job).

COLLECTED means materials are already picked up, sorted, and recorded as intake.

---

## 5. ASSORTED Material Type

A pickup request may be marked assorted. The resident's choice is only an estimate: when finalizing, the collector can switch Single/Assorted, and the saved `isAssorted` follows what was actually collected. The collector also finalizes the actual breakdown by material (units prefill from the material).

---

## 6. Sunday EcoAid and Other Direct Intake

Entries with no prior request are recorded in the Manual Collection Intake module by searching the person and entering their contribution. The search finds residents **and barangay staff** (staff bring recyclables as their attendance, and that must be recorded against their own account). If the person has no account, a free-text household name can be entered instead ("Registered" / "Not registered" toggle). A submission needs exactly one of the two, and a registered contributor must be an active user of the caller's barangay.

---

## 7. Leaderboard Inclusivity

All contributions linked to an account count toward the leaderboard: pickup collections, manual intake and redemption transactions, for residents and for staff. Effort is recognized regardless of app usage, with one limit: an entry recorded under a free-text household name (no account) cannot be ranked.

---

## 8. Pickup Requests Are Not Rewarded

Pickup request contributions are community participation obligations. There is no reward equivalent for completing a pickup request.

---

## 9. Redemption Program Structure

Redemption is a separate incentive program run by the barangay (for example the SK's school-supplies program, or a monthly rice program). It is independent from the community-engagement flow: contributions through collection requests and manual intake are recorded in kg/pieces and ranked on the leaderboard, while redemption transactions earn points (or cash) inside one program.

- Staff (CAPTAIN, SECRETARY, SK, TREASURER) create programs with a name, description, allotted budget, and a mode: **points** or **cash**.
- Per-material values (`pointValue` or `cashValue`) are stored per program, so values are never overwritten across programs. There is no maximum-points cap.
- A program can be deactivated; an inactive program accepts no new transactions.
- The mode cannot be changed once the program has transactions (records are valued in the old mode); create a new program instead.
- A material that already appears in a transaction cannot be removed from the program.
- Every material in a program must belong to the barangay creating it.
- When a program is created, it can announce itself to residents automatically (roles that can post announcements: CAPTAIN, SECRETARY, SK). The announcement is a snapshot and is not updated if the program is edited later.

---

## 10. Frozen Redemption Transactions

Each redemption line item stores the value in force at the time (`currentValue`). Past transactions are unaffected by future point value changes. Each transaction also keeps the collector's name and the resident's name as written at the time.

---

## 11. Redemption Beneficiary and Points

- The beneficiary of a redemption transaction is a **registered resident** (`residentId`), the account holder (the household). A resident without an account cannot take part.
- A program is either **continuous** (`allowDuplicates` true, the default) or **one-time**. The type is fixed once the program has a reward release.
- Recording a redemption transaction marks the resident as verified, like a completed pickup or manual intake, so they can see programs and points in the resident app. Staff who witness a real registration can also verify a resident with one tap from the Residents list, without waiting for a transaction.
- Points belong to one resident **in one program**. Nothing stores the number: the balance is computed as *points earned in that program* minus *points spent on rewards in that program*, so it can never disagree with the records.
- Points earned in one program cannot be spent on another program's rewards.
- In a one-time program a reward release also names the household member who received it. That name is kept in a names-only `Beneficiary` table (unique per program and cleaned name) and is not a person record. One beneficiary can receive a reward once per program. The resident sees the beneficiary on their own Redemption History card for that release (nothing is shown for continuous releases or releases made before this feature).

---

## 12. Reward Releasing

Releasing of rewards happens in the Reward Inventory module, not in Redemption Programs. A release is allowed only when:

- every reward item belongs to the chosen program and barangay,
- enough stock remains (stock is the added quantity minus prior releases), and
- the resident's balance in that program covers the total point cost.

The same item listed twice in one release is treated as one line.

- In a one-time program the release must carry the beneficiary's first, middle and last name, and it is rejected if that beneficiary already received a reward in the program. A continuous program asks for no beneficiary and never blocks.
- A release recorded by mistake can be deleted (`DELETE /rewards/release/:id`, scoped to the barangay). Stock and points are computed from the rows, so both come back. A one-time beneficiary can receive again only after every release row of theirs in that program is deleted.

---

## 13. MRF Inventory

MRF Inventory is derived from the stock ledger (`StockTransactionLog`); staff do not type balances in. Intake, pickup collections and redemption transactions add stock; junkshop sales and manual stock-out adjustments remove it. The only manual action is a stock-out adjustment (for example materials used for beautification), validated against the current balance.

---

## 14. Program Funds

Program Funds tracks expenses, income/proceeds, and profits. Plant distribution expenses are recorded here. No resident linking is required for plant distribution.

---

## 15. Junkshop Sales

The barangay sells recyclables to junkshops. Receipts from these sales are recorded as income in Program Funds. Junkshops, including their price lists, can be edited in Settings.

A material is counted either by weight or by piece (its unit), and a sale uses the unit on the junkshop's price list. Set each material's unit, and its price on each junkshop list, to how the barangay actually counts and sells it.

---

## 16. Junkshop Price Comparison

The Junkshop Sales module tracks price offers per material type from multiple junkshops. This allows the barangay to compare buyers and sell to whoever offers the highest price.

---

## 17. Core Materials

Every barangay is created with the same core material list (`backend/src/utils/coreMaterials.js`), and the AI photo classification only recognizes materials in that list. Staff (CAPTAIN, SECRETARY) can add more materials in Settings; those work for intake, programs and sales, but the AI will not detect them. A material's name and unit are never edited; a wrong material is retired or, if nothing was recorded against it, deleted (section 25). The AI classification follows the barangay's unit for each core material, and an assorted result is always in kg. A material can hold stock in two units (from before units were locked), so MRF stock-out is checked against the balance of the chosen unit only.

---

## 18. Barangay Isolation

Every barangay sees only its own data. Any lookup or change must be scoped to the caller's own `barangayId`; an id alone is never enough.

---

## 19. Roles and Modules

Staff roles are CAPTAIN, SECRETARY, TREASURER, SK and COLLECTOR. Which routes each role may open is defined once in `frontend/src/lib/roles.js` (`ROLE_MATRIX`) and mirrored by `requireRoles(...)` on each backend route. Separately, a barangay can switch whole modules on or off (`hasCollectionRequests`, `hasRedemptionManagement`, `hasRewardInventory`, `hasLeaderboard`).

---

## 20. Correcting Redemption Transactions

Staff (CAPTAIN, SECRETARY, SK, TREASURER) can fix a mistaken redemption transaction from its detail page, or from the Edit link on the Redemption page's table and cards.

- **Edit** changes the materials and amounts only. The resident and the program stay as recorded. A line whose material was already in the transaction keeps its old rate (`currentValue`); only a newly added material takes the program's current rate, so fixing a quantity never re-prices the transaction (rule 10).
- **Delete** is for a transaction given to the wrong resident. It removes the transaction, its items and its stock ledger rows. Re-enter it for the right resident.
- Both actions rewrite the transaction's own `StockTransactionLog` rows, so MRF Inventory and the resident's points correct themselves. No history of the old version is kept.
- An edited transaction keeps its original date, and so do its new stock rows, so reports stay on the right day (fixed Dec 7, 2026; rows from earlier edits carry the edit date until the transaction is saved again).
- Both are **blocked** when the change would take stock below zero for any material (for example the materials were already sold to a junkshop), or would take the resident's balance in that program below zero (a reward was already released). Staff must deal with the sale or the release first.

## 21. Resident Names and Sitio

- A person's name has a first, middle and last name and is shown everywhere as "First Middle Last". The frontend forms (signup, resident profile, Edit Resident, staff creation) require the middle name; the backend keeps it optional because residents from before the field existed have none.
- Name searches (manual intake, redemption, reward inventory) match the middle name too.
- Residents do not pick a sitio when they sign up. CAPTAIN and SECRETARY assign it later in Edit Resident, and it must belong to their own barangay.
- Screens hide the sitio when nobody has one yet, so a barangay that does not use sitios never sees an empty column.

## 22. Correcting Manual Intakes and Stock Outs

Staff (CAPTAIN, SECRETARY, SK, COLLECTOR) can fix a mistaken manual intake with Edit or Delete on the Manual Pickup table and cards. Recording an intake first shows a summary to confirm.

- **Edit** changes the materials, amounts and units. A registered resident can't be changed. The name of a household (no account) can be corrected and can't be blank. The intake keeps its original date, so reports stay on the right day.
- **Delete** is for an intake recorded for the wrong resident. It removes the intake, its items and its stock ledger rows. Record it again for the right resident. A resident that the intake had verified stays verified.
- Both rewrite only the intake's own `StockTransactionLog` rows, so MRF Inventory corrects itself. No history of the old version is kept. A manual intake earns no points.
- Both are **blocked** when the change would take stock below zero for any material (for example it was already sold or taken out). Staff must deal with the sale or stock out first.

Staff (CAPTAIN, SECRETARY, SK, COLLECTOR) can also Edit or Delete a **manual stock out** on the MRF Inventory page. Recording one first shows a summary of the stock before and after.

- **Edit** changes the amount only. To change the material, delete the stock out and record it again. The new amount can't be more than the current stock plus the stock out's own amount.
- **Delete** adds the stock back, so nothing blocks it.
- Only manual stock outs (source Manual Adjustment) have these buttons. Every other movement is fixed in its own module.

## 23. Voiding Junkshop Sales and Program Expenses

Sales and expenses are money records, so they are never edited or deleted. A mistake is fixed by voiding the record and entering the correct one again.

- **Who:** the same roles that can record them (sales: Captain, Secretary, Treasurer; expenses: Captain, Secretary, Treasurer, SK).
- **Reason required.** The record keeps who voided it, when, and why.
- **The record stays in history**, dimmed, with the amount struck through and the void reason shown. It cannot be un-voided or edited. If the void was a mistake, record the sale or expense again.
- **Voided sale:** its stock out rows are removed, so the materials go back to the inventory. This can never be blocked by a low balance. It no longer counts as income anywhere (Dashboard, Program Funds, Reports).
- **Voided expense:** it no longer counts against the program's budget or the fund balance, so the money goes back to the program funds.
- **Record Sale** and **Add Expense** show a summary before saving. Add Expense warns when the amount is more than what is left in the program budget, but does not block it.
- Reports leave voided records out entirely. The history screens still show them.
- **The fund balance (sales income minus expenses) can never go below zero.** The server refuses an expense bigger than the fund balance, and refuses to void a sale when part of its money was already spent (the fund would go negative). Voiding an expense is never blocked.
- The Program Funds history has a **Voided** tab. Voided records show only under All and Voided, so the Income and Expenses tabs match the summary cards.

## 24. Reward Items and Announcements (confirmations and corrections)

- **Release Reward** shows a summary before releasing: the items and quantities, the points deducted, the resident's balance before and after, and (for one-time programs) who is registered as the beneficiary. Go Back keeps the form.
- **Delete Release** was already guarded. Its modal is just narrower now.
- **Edit reward item** (Captain, Secretary, Treasurer, SK): the program can't be changed. Name and category can. The quantity can't go below what was already released. The point cost is locked once any release exists, because a resident's earned and spent points are computed from the item's current cost.
- **Delete reward item:** only when nothing was ever released. The Delete button is hidden otherwise and the server refuses it too.
- **Post Announcement** shows a preview of the card exactly as residents see it, and says it reaches every verified resident right away. Posting only happens on Publish.
- **Delete Announcement** asks for confirmation first, naming the announcement. A deleted announcement can't be brought back.
- Announcements still can't be edited after posting. Editing is a later idea, not built.

## 25. Settings: Materials and Junkshops

- **A material's name and unit are never edited.** Saved records (intakes, stock, programs, sales) depend on the unit, and nothing is converted if it changes. To fix a wrong material, retire it and add the right one.
- **Add Material** shows a summary first (name, category, unit) and says it can't be edited later.
- **Retire** (Captain, Secretary): the material disappears from every picker (record materials, programs, resident capture, junkshop price lists) and all its history stays. It is renamed to "Name (retired)" (with a number if that is taken) so the same name can be added again with the correct unit. It can't be undone. A material that still has stock can't be retired, sell it or stock it out first. Programs and junkshop price lists that already include it keep it until updated, and the confirm says how many.
- **Delete:** only a material nothing was ever recorded against (no requests, intakes, stock, programs or sales). Its junkshop price list rows are removed with it. The Delete button only shows when this is true, and the server refuses it otherwise.
- The Materials list has a **Show retired materials** toggle. Retired materials appear dimmed with no actions. There is no un-retire.
- **Add Junkshop** shows a summary (name, location, price list) before saving.
- **Edit Junkshop** saves directly when only name, description or location changed. If availability or any price changed, a summary lists each change (old to new) first. Past sales keep the price they were sold at. An unavailable junkshop is not offered when recording a sale.
- Appearance (theme) has no confirmation, it is a preview and easy to change back.

## 26. Reports

Full spec and QA results: `docs/reports-spec.md`.

- **One table per page.** Reports has seven pages: Material Inventory, Collection & Intake, Redemptions, Rewards Released, Reward Stock, Program Funds, Program Budgets. Every staff role can open them (Captain, Secretary, Treasurer, SK, Collector).
- **Dates are Manila days.** A range from Dec 1 to Dec 7 covers Dec 1 00:00 to Dec 8 00:00 Manila time, and every row is dated by its Manila day.
- **Voided sales and expenses are left out of every report.** They change neither stock nor money. The history screens still show them.
- **Material Inventory is a stock card:** opening, in, out and closing per material per day with movement. A day opens with the previous day's closing for that material. Kg and pieces of one material are kept apart.
- **Earning and spending are separate.** Redemptions lists what residents earned (points, or pesos in a cash-mode program). Rewards Released lists what they spent, one row per release, with the beneficiary for one-time programs and who released it. "Unspent points" is all-time, as of today.
- **Reward Stock** is a snapshot of right now (added, released, available). It has no date range.
- **Program Funds** shows the opening balance (all income minus expenses before the range), the period's income and expenses, and the closing balance. **Program Budgets** shows each program's budget, spending in the period, spending to date and what remains; spent to date and remaining count every expense up to today.
- **Collector** is shown for manual intakes. App pickup requests show "—", because the system does not record who collected them.
- **Exports** follow the same rules: one sheet per page (Export) or all seven (Export all), numbers stored as numbers, and a total row on every sheet except Material Inventory.

## 27. Leaderboard Awards

Full spec: `docs/intent/2026-12-08-leaderboard-reward/spec.md`.

- **An award** has a title, a typed prize, one or more materials, and a start and end date (Manila days). Captain and Secretary manage awards; SK and Treasurer can view; residents see them on Standings. Several can run at once, and none is tied to a redemption program.
- **Points** are optional, and required when the materials mix kg and pieces. Either every material has points or none.
- **Only active residents are ranked.** Staff and deactivated residents never appear. The ranking is computed from the stock ledger, never stored. Equal scores share a rank.
- **Once there are contributions,** materials, points and the start date are locked and the end date can only move later. While a winner is confirmed, only the title can change.
- **Staff confirm the winner** after the end date. A reason is required to pick someone not ranked first, and to change or undo a winner. Every action is kept in a history, with the name, score and prize at that time.
- **An award that ever had a winner can't be deleted.** A material used by an award can't be deleted either.
- **"Top Contributor"** is shown on the all-material rankings when no award is running.

## 28. Appearance

- Every user chooses Light, Dark or System. No choice means System, which follows the device.
- The choice is kept per account on that device only. It does not change other accounts or other devices.
- Screens before login follow the device.
- The barangay color is set by the Super Admin and is not part of a user's choice.

## 29. Barangay Logo

- The Captain or Secretary uploads, replaces or removes the logo on Settings (PNG, JPG or WebP, up to 2 MB).
- Staff see it in the sidebar; residents see it in the Barangay Contact card on the Community page.
- Without a logo, or if the image fails to load, both look as before.
- Only a Cloudinary link is saved, and only for the staff member's own barangay.

## 30. Typed Text and the Legal Documents

- Text that users or staff type is cleaned by the backend before it is saved: extra spaces, tabs and line breaks are removed, names are written as "Juan Dela Cruz" (also after a hyphen or apostrophe), and phone numbers are saved as plain 11 digits, "09xxxxxxxxx" (spaces and dashes are removed, "+63" becomes "0"); the backend rejects any other format, including the barangay contact number. Multi-line text (announcement content, descriptions, reasons, notes) keeps its line breaks, with at most one blank line in a row.
- Passwords, usernames, codes, links, ids, numbers and dates are never changed.
- Text saved before this change is not rewritten.
- The Terms & Conditions and the Privacy Policy are two separate documents. Both are shown on signup and on the resident Settings page; their wording is in `docs/intent/2026-12-09-input-cleaning/legal-text.md`. Keep the "last updated" date in step when either changes.

---

## 31. SMS Notices

- Nothing is texted automatically. Captain, Secretary and SK press "Text residents" on a reward item or "Send as SMS" on an announcement, and confirm the text, the number of residents and the estimated credits.
- Only residents of the barangay who are active, verified and have a valid `09xxxxxxxxx` number receive a text. For a reward, their points in that program must also cover its cost, the item must be in stock and the program active.
- The server writes the text; staff cannot edit it. A reward text carries the resident's first name and points and the item's cost. An announcement is shortened to 306 characters.
- Every send is recorded (SMS history). "Residents" and "Failed" count what Semaphore accepted or refused, not what reached the phone. A send still unfinished after 30 minutes shows as Interrupted.
- With `SMS_DRY_RUN=true` or no API key, texts are logged and not sent. Production must not set it.
