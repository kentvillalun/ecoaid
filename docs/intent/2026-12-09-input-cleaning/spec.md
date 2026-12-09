# Spec: input cleaning, terms and privacy policy
Intent: [intent.md](intent.md). Status: approved December 9, 2026. The final wording of both legal documents is in [legal-text.md](legal-text.md); that file is the source for sections 3 and 4.

## 1. Cleaning rules (backend)

Helpers live in `backend/src/utils/cleanInput.js` (existing file; no new file).

| Helper | Rule | Used for |
|---|---|---|
| `cleanText` | Trim, turn any run of spaces, tabs or line breaks into one space. | Single-line text: titles, names of things, categories, locations, household name, prizes |
| `cleanParagraph` (new) | Trim each line, collapse spaces inside a line, allow at most one blank line in a row, trim the ends. | Multi-line text: announcement content, descriptions, reasons |
| `cleanName` | `cleanText`, then capital letter at the start of each word and after a hyphen or apostrophe, rest lowercase. | Person names: first, last |
| `cleanMiddleName` | `cleanName`, with "na", "none", "n/a" saved as "NA" (unchanged). | Middle name |
| `cleanPhone` (new) | Remove spaces and dashes, turn a leading "+63" (or "63" with 12 digits) into "0"; `isPhone` then requires 11 digits starting with "09" (the backend check added Dec 9 after review; before it only the forms checked). | Phone numbers typed by users or staff |

- **No regular expressions in the cleaning code.** Only plain JavaScript string and array methods: `trim`, `split`, `filter`, `map`, `join`, `toUpperCase`, `toLowerCase`. Tabs and line breaks become spaces by checking each character with `trim()`; phone cleaning keeps only characters that are not a space or a dash. (The existing `PHONE_REGEX` check stays as it is; it is validation, not cleaning.)
- A cleaned value that is empty counts as missing, so the existing "required" checks reject it.
- Never cleaned: passwords, tokens, OTP codes, usernames, links, ids, numbers and dates.
- Existing saved data is not rewritten.

## 2. Where it is applied

Every place the controller reads user text from `req.body`:

- Announcements: title, category (text); content (paragraph).
- Resident and staff profile edits, signup: first, middle and last name; phone.
- Junkshops: name, location (text); description (paragraph); material names in price lists where typed.
- Manual intake: household name.
- Leaderboard awards: title, prize; winner and removal reasons.
- Junkshop sale voids, program fund expenses and voids, pickup rejection reasons: reasons and descriptions.
- Reward inventory: name and category (`cleanText`); the resident name search keeps `cleanName`.
- Pickup requests: notes (paragraph).
- Redemption programs: name (text), description (paragraph).
- Settings: material name; Super Admin: barangay name, municipality, province, sitio names, staff names.
- Search boxes (`req.query.search`): `cleanText`.

Each controller cleans once, right after reading the body and before validating or saving. No new endpoints, no schema change.

## 3. Terms & Conditions

Same file (`frontend/src/lib/termsContent.js`), same pages. Changes:

- Date updated to December 9, 2026.
- Section 4: remove the repeated bullet.
- Section 5 (privacy): shortened to a few lines that point to the Privacy Policy.
- Add: staff accounts can be deactivated and reactivated; barangay staff act for their own barangay only; photos must show the recyclables being contributed.
- Acceptance line mentions both documents.

## 4. Privacy Policy (new)

A separate file `frontend/src/lib/privacyContent.js`, same shape as the terms, and a page `profile/settings/privacy`. Sections:

1. Who runs EcoAid and who to ask (barangay administrators and the EcoAid system administrators).
2. What we collect: name, phone number, address and purok/sitio, account role and activity, collection and redemption records, photos of recyclables, notifications, announcements read time; a password is stored only as a hash.
3. Why: running the system, record keeping, reports, rewards, and academic research.
4. Who sees it: staff of the resident's own barangay by role; Super Admin for account setup; other residents see only leaderboard names and ranks.
5. Services that handle data for us: image hosting (Cloudinary), photo classification (Claude API, Anthropic), SMS codes (Semaphore), hosting and database providers.
6. What is kept on your device: login cookies, appearance choice, small settings. No advertising or tracking.
7. How long we keep it and how to correct or delete it: through the barangay, as the Data Privacy Act of 2012 (RA 10173) gives the right to access, correct and object.
8. Security in plain words.
9. Changes and last-updated date.

Signup: "Terms & conditions" and "Privacy policy" open their own documents (the modal gets a tab or two links). The resident Terms & Privacy page links both.

## 5. To confirm before the privacy text is final

- Contact line: which email or office do we name?
- How long are records and photos kept? (Proposed: while the account exists; deleted or anonymized on request through the barangay.)
- Is it accurate that photos are sent to the Claude API only to classify the material and are not used by us for anything else?

## 6. QA checklist

- `node` self-check for each helper: extra spaces, tabs, line breaks, mixed case, hyphen and apostrophe names, empty after cleaning, NA middle name, phone with spaces and dashes.
- Save one value with messy spacing in each place in section 2 on `ecoaid_demo` and see the clean value on screen.
- Passwords with spaces still log in.
- Signup shows both documents; terms and privacy pages render, light and dark, at 390px.
- Build and lint pass.
