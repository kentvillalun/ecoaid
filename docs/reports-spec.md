# Reports Module Spec (Dec 2026 rework)

This is the plan and the acceptance basis for the Reports rework. Build against it, then QA against section 7. Keep it updated if a decision changes during review.

## 1. Why

The Reports module was built before the redemption, reward, beneficiary, void and material-retire work. An audit (Dec 7) found:

- **Wrong numbers.** The Redemption & Rewards report attached every release of a resident to every one of their redemption rows (no program or transaction match), so "Spent" was repeated and inflated. Releases with no redemption in the range were dropped. Dates were cut at 08:00 Manila time because `YYYY-MM-DD` was parsed as UTC midnight, and MRF grouped days by the UTC date. The program filter listed active programs only and used `/api/redemption/programs`, which COLLECTOR can't call. The export wrote fund amounts as text ("+500"), so Excel couldn't sum them.
- **Missing info.** Beneficiary, released by, program and collector on redemption/reward rows; cash paid out; collector, sitio and registered flag on collections; opening/closing balances for stock and funds; per-program budget; materials sold in the funds export; totals.

## 2. Decisions (settled with Kent)

1. **One table per page.** Every report is its own page under Reports in the sidebar. Earning (redemptions) and spending (reward releases) are separate pages.
2. **Voided sales and expenses stay out** of every report. They don't change stock or money, so they add nothing. The Junkshop Sales and Program Funds pages already show them.
3. **MRF Inventory is a stock card:** Opening, In, Out, Closing per material per day. No Source column. Where stock came from is already in Collection & Intake, Redemptions and the Junkshop Sales page.
4. **All phases in one pass.** Phase 1 fixes the numbers, Phase 2 adds the missing columns and totals, Phase 3 adds the Reward Stock page.
5. **No separate beneficiary page.** The Rewards Released page has a Beneficiary column and a program filter. Filtering it by a one-time program *is* that program's beneficiary list, so a second page would show the same rows.
6. **Totals:** on screen they are small summary cards above the table; in Excel they are a bold "Total" row under the table. MRF has no totals (different materials and units can't be added; the Closing column is the answer).

## 3. Limitations (accepted, not bugs)

- **Collector of an app pickup request is not recorded** anywhere (the collect endpoint saves no collector, and the stock log's `userId` is the resident). The Collector column shows "—" for app requests and the collector's name for manual intakes. Recording it needs a schema change; left for later.
- **Points spent** use the reward item's live `pointCost`. That's safe because the cost is locked once an item has a release (business rule 24).
- **Unspent points** (Rewards Released page) are all-time as of today, not limited to the date range: points earned in points-mode programs minus points spent on releases, for the chosen program or all programs.
- **Spent to date / Remaining** (Program Budgets) count every non-voided expense up to today, not up to the end of the range. "Spent this period" follows the range. Same rule as the Program Funds page.
- **Reward Stock** is a snapshot of right now. It has no date range.
- **MRF rows only exist for days with movement.** A material that had stock but didn't move in the range has no row.
- **Opening/closing fund balance** is junkshop income minus program expenses, the same formula as `utils/fundBalance.js`. Cash-mode redemption payouts are not expenses unless staff record them as one.
- Releases from before beneficiaries existed, and releases in continuous programs, show "—" as beneficiary (the resident is the recipient).
- Retired materials appear under their renamed "Name (retired)".
- **Fixed Dec 7: editing a redemption transaction used to move its stock in time.** `updateTransaction` recreated the stock rows with the edit's timestamp. It now keeps `createdAt: transaction.createdAt`, like the manual-intake edit. Rows from edits made before the fix keep their wrong date (e.g. Aluminum Cans opens Nov 20 at -4.5 kg on the demo); saving such a transaction again, unchanged, moves its rows back.
- **Fixed Dec 7: `useFetch` let an older, slower answer overwrite a newer one.** The hook now ignores the answer of a request whose url has already changed, and reports "not loading" when the url is empty. The report pages also skip the request while a date box is empty.

## 4. Pages (sidebar order)

All under `/reports/...`, roles from `ROLE_MATRIX` `/reports` (CAPTAIN, SECRETARY, TREASURER, SK, COLLECTOR). Each page keeps **Export** (this page's sheet) and **Export all** (every sheet with each page's last filters).

| # | Sidebar label | Route | Filters | Summary cards | Table columns |
|---|---|---|---|---|---|
| 1 | Material Inventory | `material-inventory` | date range, material | none | Date, Material, Opening, In, Out, Closing |
| 2 | Collection & Intake | `collection-intake` | date range | Records, Total weight (kg), Total pieces | Resident (sitio or "Not registered" under the name), Date, Channel, Collector, Materials, Quantity |
| 3 | Redemptions | `redemptions` | date range, program | Transactions, Points earned, Cash paid out | Date, Resident, Program, Materials, Quantity, Earned, Collector |
| 4 | Rewards Released | `reward-releases` | date range, program | Releases, Items released, Points spent, Unspent points | Date, Resident, Beneficiary, Program, Reward, Qty, Points Spent, Released By |
| 5 | Reward Stock | `reward-stock` | program | Reward items, Added, Released, Available | Reward, Program, Category, Point Cost, Added, Released, Available |
| 6 | Program Funds | `program-funds` | date range | Opening balance, Income, Expenses, Closing balance | Type, Name, Description, Program, Amount, Performed By, Date |
| 7 | Program Budgets | `program-budgets` | date range | Total budget, Spent this period, Spent to date, Remaining | Program, Status, Budget, Spent This Period, Spent To Date, Remaining |

`/reports` keeps redirecting to Material Inventory. The old `/reports/redemption-rewards` page is removed (only the sidebar linked to it).

Program filter: every program of the barangay, active or not (inactive ones are labelled "(inactive)"), from a new `GET /api/reports/programs` that every report role can call.

## 5. Backend

### Dates (Phase 1 fix)
- Dates arrive as local `YYYY-MM-DD`. Reject anything else with 400 "Invalid date".
- The window is Manila time: `gte = new Date(`${startDate}T00:00:00+08:00`)`, `lt` = the same for `endDate` plus one day.
- Every date the reports send out is a Manila day string `YYYY-MM-DD` (`toManilaDay`), used for both the table and the Excel file, so the browser's or server's timezone never shifts a row.

### `GET /api/reports?type=...`
Every type answers `{ message, rows, totals }` (MRF: `totals` is null).

| type | helper | needs dates | extra params |
|---|---|---|---|
| `mrf-inventory` | `getMrfInventoryReport` | yes | `materialId` |
| `collection-intake` | `getCollectionIntakeReport` | yes | |
| `redemption` | `getRedemptionReport` | yes | `programId` |
| `reward-releases` | `getRewardReleaseReport` | yes | `programId` |
| `reward-stock` | `getRewardStockReport` | no | `programId` |
| `program-funds` | `getProgramFundsReport` | yes | |
| `program-budgets` | `getProgramBudgetReport` | yes | |

Helper rules:
- **MRF:** opening balance per material+unit = IN minus OUT of all logs before the start (groupBy). Rows = logs in range grouped by material+unit+Manila day, sorted by material name, unit, date. Each row's opening is the previous row's closing for that material+unit (the first uses the opening balance); closing = opening + in − out.
- **Collection & Intake:** collected pickup requests (`collectedAt` in range) plus manual intakes (`createdAt` in range), sorted by date. `isRegistered` = the row has a user account; `sitio` = the user's sitio name or null; `collector` = `collectorName` for manual intake, null for app requests. Totals: record count, weight in kg (grams and lbs converted with `convertToKg`), pieces.
- **Redemptions:** one row per redemption transaction. `earned` = sum of amount × currentValue; `isCashMode` from its program. Totals: transactions, points earned (points-mode only), cash paid out (cash-mode only).
- **Rewards Released:** one row per release. Beneficiary = the `Beneficiary` name (First Middle Last) or null. Points spent = quantity × pointCost. Released by = `performedBy` (+ role). Totals: releases, items released, points spent, unspent points (see section 3).
- **Reward Stock:** every reward item (program filter optional), sorted by program then item name. Released = sum of its releases; available = quantity − released. Totals: item count, added, released, available.
- **Program Funds:** unchanged ledger (non-voided sales and expenses), sorted by date, plus `openingBalance` (all non-voided income minus expenses before the start) and `closingBalance` (= opening + net).
- **Program Budgets:** every program sorted by name: budget, spent this period (non-voided expenses in range), spent to date (all non-voided), remaining = budget − spent to date, active flag. Totals: sums.

### `GET /api/reports/programs`
`{ programs: [{ id, name, isActive }] }`, sorted by name. Same roles as the other report routes.

### `POST /api/reports/export`
Body keys (each optional, at least one): `mrfInventory`, `collectionIntake`, `redemption`, `rewardReleases`, `rewardStock`, `programFunds`, `programBudgets`. Each has `startDate`/`endDate` (not `rewardStock`) and its own filter id. Only requested sheets are built.

Sheet rules:
- Row 1 title: "<Report name> (<start> to <end>)", Reward Stock: "Reward Stock Report (as of <today>)". Row 3 headers, bordered and bold. Data rows bordered. A bold "Total" row at the end (not MRF).
- Numbers stay numbers. Formats: kg `#,##0.00`, pieces `#,##0`, money `"₱"#,##0.00`, points `#,##0.00 "pts"`. Units in their own column ("kg", "pcs", "g", "lbs").
- Program Funds: summary rows (Opening balance, Income, Expenses, Net, Closing balance) above the ledger; Amount is signed (expenses negative) with a money format; a Materials column lists what was sold ("PET Bottles 12.00 kg @ ₱10.00").
- Fix the `botttom` border typo.

## 6. Frontend

Follow the existing report sections: `"use client"`, `useFetch` with a `refetchCount`, `SectionHeader` + filters, a desktop `Card` table and mobile cards, each with Spinner / Error / Empty states. `formatQty`, `formatCurrency`, `MaterialTag textOnly`, `Badge`.

- `ReportFiltersContext`: one date range per dated page, a program id per program-filtered page (`redemptionProgramId`, `releasesProgramId`, `stockProgramId`), plus the existing material id.
- `ReportPageShell`: Export all sends every section.
- New small components: `ProgramFilter` (wraps `FilterDropdown` with `/api/reports/programs`), `ReportStats` (the summary cards grid; shows "—" while loading or on error).
- `formatReportDate` formats a `YYYY-MM-DD` day as that calendar day in any browser timezone.
- Sidebar subitems in the order of section 4.
- Remove `RedemptionRewardsSection.jsx` and the `redemption-rewards` page.
- No new libraries, no schema change, no migration.

## 7. QA checklist (expected outcome)

Run on the demo DB as Captain. Compare screen numbers with the source pages (Inventory, Redemption, Rewards, Junkshop Sales, Program Funds).

1. Sidebar Reports shows the 7 items in order; each opens its page with one table; `/reports` lands on Material Inventory.
2. **Material Inventory:** per material, each row's Opening equals the previous row's Closing; the last Closing equals that material's balance on the Inventory page when the range ends today. Material filter works.
3. **Collection & Intake:** manual intakes show the collector; app requests show "—". A resident with a sitio shows it under the name; a household-name intake shows "Not registered". Cards add up to the rows.
4. **Redemptions:** one row per transaction, program name shown, cash-mode rows in ₱ and points rows in pts; the program filter lists inactive programs too; cards add up.
5. **Rewards Released:** one row per release; a one-time program release shows its beneficiary; a resident with 3 redemptions and 2 releases shows exactly 2 release rows (no repeats); points spent = qty × cost; unspent points match the residents' balances on the Redemption page for that program.
6. **Reward Stock:** Added/Released/Available match the Rewards page.
7. **Program Funds:** voided records absent; Closing − Opening = Income − Expenses; Closing with a range ending today equals the fund balance on the Program Funds page.
8. **Program Budgets:** Budget, Spent to date and Remaining match the Program Funds page breakdown.
9. **Dates:** a record made between 00:00 and 08:00 Manila counts on its own Manila day (check by API with a one-day range, or reason from a known timestamp).
10. **Export** on each page downloads one sheet with the right title, numeric cells and a total row; **Export all** downloads 7 sheets.
11. Mobile width: every page shows cards, no horizontal overflow of the page.
12. As COLLECTOR, the program filter loads (no 403).
13. `node --check` on backend files; JSX parses; no console errors on any report page.

## 8. QA results (Dec 7, demo DB, Captain)

| # | Result |
|---|---|
| 1 | Pass. 7 subitems in order; `/reports` redirects to Material Inventory. |
| 2 | Pass. 179 rows from the start, 9 from Nov 20: every Opening equals the previous Closing, and every last Closing equals the Inventory page balance. |
| 3 | Pass. Manual intake shows the collector (e.g. Jun Reyes), app requests "—", sitio under the name. Cards: 60 records, 319.41 kg, 1,096 pcs (Sep 1 to Dec 7). |
| 4 | Pass. One row per transaction with program; program filter lists every program. |
| 5 | Pass. 37 releases, no repeats; one-time releases show the beneficiary, continuous ones "—". All-time earned 3,657 − spent 1,575 = unspent 2,082. |
| 6 | Pass. Reward Stock matches `/rewards` for all 12 items. |
| 7 | Pass. Closing ₱2,159.30 = fund balance on the Program Funds page; opening from Nov 20 = the same, net 0. |
| 8 | Pass. Spent to date and remaining match the Program Funds breakdown for every program. |
| 9 | Pass. Logs at 00:46 and 01:51 Manila on Nov 21 count on Nov 21 (they counted on Nov 20 before). |
| 10 | Pass. Export all: 7 sheets with titles and totals; single Export: 1 sheet; amounts are numbers with ₱ / pts formats. |
| 11 | Pass. 390px width: no horizontal overflow, cards render (checked in an iframe; the window could not be resized). |
| 12 | Not run as COLLECTOR. `/reports/programs` uses the same roles as the other report routes. |
| 13 | Pass. `node --check` and the JSX parse pass; no console errors. ESLint timed out in the VM, so it was not run. |

### Re-run after the two fixes (Dec 7)
- Redemption edit: saving the Dec 6 QA-Continuous transaction unchanged recreated its stock row with the transaction's own timestamp; Newspaper stays on Dec 6, nothing on Dec 7.
- `useFetch` (54 pages use it): Dashboard, Residents, Redemption, Rewards, Inventory, Junkshop Sales, Program Funds, Collection Requests and Settings load; toggling Show retired three times fast ends on the last state; typing a custom date on Redemptions ends on the right data (65 transactions from Sep 1) with no error state; no console errors.
- Reports reconciliation unchanged: stock chain and balances match, closing ₱2,159.30 = fund balance, unspent 2,082 = earned − spent.
