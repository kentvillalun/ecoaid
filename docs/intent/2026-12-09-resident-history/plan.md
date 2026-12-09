# Resident history beneficiary: implementation plan

Spec: [spec.md](spec.md). Status: approved and built December 9, 2026, not committed.

**Goal:** a claimed reward shows its beneficiary in the resident's Redemption History.

**Rules:** branch `feat/resident-history`, created from the current state before any code. No commits unless Kent asks, no Claude trailers. Keep each file's line endings. No migration, no new package. Do not touch Reports, the sidebar or unrelated modules. Test only on `ecoaid_demo`.

**Watch for:**
- A null beneficiary rendering an empty footer.
- The "NA" middle name showing on the card.
- The barangay reward page breaking after `formatBeneficiary` moves.

## Task 1: backend
- [ ] `getMyHistory`: add the `beneficiary` select to the release query; add `beneficiary: r.beneficiary` to each claimed entry.

## Task 2: frontend
- [ ] Move `formatBeneficiary` into `lib/formatFullName.js` (export); import it in `reward-inventory/page.jsx` and delete the local copy.
- [ ] `programs/history/page.jsx`: add the footer row for a CLAIMED entry with a beneficiary, as in the spec.

## Task 3: check and docs
- [ ] Lint, build, then the browser check from the spec on `ecoaid_demo`.
- [ ] Compliance matrix: close limit 3 of item 6; update `docs/business-rules.md` line about where the beneficiary is shown, `docs/current-progress.md`, `docs/PROGRESS.md`.

**Not checked / risks:** only the demo database; releases without a beneficiary are expected to look unchanged.
