# Intent: barangay logo
Author: Kent (Haru). Status: approved December 9, 2026.

## Problem

- Every barangay looks the same in the app apart from its color preset; there is no way to show its own logo.
- The database already has a place for it (`Barangay.logoUrl`), but nothing reads or writes it.

## Proposed outcome

- The Captain or Secretary can upload the barangay logo on the Settings page, and replace or remove it.
- Staff see it in the sidebar.
- Residents see it in the Barangay Contact card on the Community page.
- A barangay without a logo looks as it does today.

## Affected users and systems

- Barangay staff and residents.
- Frontend, two existing API responses, one new endpoint and the existing Cloudinary image hosting. No database migration.

## Constraints

- This is polish from the backlog. It is not panel item 13, which is about the EcoAid app logo and stays open.
- Features freeze the night of December 9, 2026; the final implementation is December 10.
- The app is live in production.

## Open questions

None.
