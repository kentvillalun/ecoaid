# Intent: pagination and search
Author: Kent (Haru). Status: approved December 9, 2026.

## Problem

- Long lists are hard to scroll, even on desktop screens, and it takes effort to reach a row further down.
- The tables have no search. A search box exists in the code but is commented out and not connected.

## Proposed outcome

- On medium screens and up, long lists are split into numbered pages, so a page can be reached quickly.
- On mobile, a "Show more" button reveals more rows.
- Staff and the Super Admin can search each long table from its card.
- Reports stay as they are: what is filtered there is what goes into the Excel export.

## Affected users and systems

- Barangay staff, the Super Admin, and residents (long lists only, no search).
- Frontend only. No database, API or migration change.

## Constraints

- This is about easier browsing, not faster loading.
- It is polish from the backlog, not one of the panel's 15 items.
- Features freeze the night of December 9, 2026; the final implementation is December 10.
- The app is live in production.

## Open questions

None.
