# Intent: show the beneficiary in the resident's redemption history
Author: Kent (Haru). Status: approved December 9, 2026.

## Problem

- A resident can claim a reward for a household member (the beneficiary). Staff see who it was for on the reward and report screens.
- The resident's own Redemption History (`programs/history`) does not show it. A claim made for a child looks the same as one made for the resident. This is known limit 3 of item 6 in `docs/compliance-matrix.md`.

## Proposed outcome

- A "Claimed" card shows the beneficiary when there is one, as a footer row, in the same style as the materials list on a "Brought" card.
- A card with no beneficiary looks exactly as it does today.

## Affected users and systems

- Residents who claim rewards for household members; the history endpoint `getMyHistory` and the history page. No schema change, no migration.

## Constraints

- Features freeze the night of December 9, 2026; final implementation is December 10. Smallest change that satisfies the matrix item.
- Claims from continuous programs and from before item 6 have no beneficiary; they must not show an empty row.

## Not in scope

- Showing the beneficiary on "Brought" cards (a transaction has no beneficiary).
- Backfilling old releases; changing Reports or the barangay screens.

## Open questions

- None. Layout chosen by Kent: footer row labelled "Beneficiary" (option A).
