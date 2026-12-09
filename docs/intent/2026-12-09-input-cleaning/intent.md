# Intent: input cleaning, terms and privacy policy
Author: Kent (Haru). Status: approved December 9, 2026 (backend only; separate Privacy Policy).

## Problem

- Text typed into the app is cleaned in one place only (reward inventory). Elsewhere it is saved as typed: double spaces, stray spaces, and names as "juan DELA cruz" next to "Juan Dela Cruz".
- The same name or title can look different on different screens and in reports and search.
- The Terms & Conditions are dated September 5, 2026, repeat one bullet, and hold the privacy text as one section. There is no Privacy Policy; signup says "Privacy policy" but opens the terms.

## Proposed outcome

- One cleaning rule per kind of input, applied in the backend wherever staff or residents save text: free text, names, phone numbers.
- Passwords and login fields are never changed.
- The Terms & Conditions are updated and a separate Privacy Policy is written. Signup and the resident Terms & Privacy page show both.
- Existing saved data is not rewritten.

## Affected users and systems

- Everyone who types text; residents who read the terms.
- Backend controllers and the shared `cleanInput.js` helper; the terms content file and the pages that show it. No migration.

## Constraints

- Features freeze the night of December 9, 2026; the final implementation is December 10. Backend only, no change to the forms.
- The app is live in production; the privacy text must match what the app really collects.

## Open questions

- What data we keep and who can see it (for the privacy policy); to settle in the spec.
