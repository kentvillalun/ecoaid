# Input cleaning, terms and privacy policy: implementation plan

Spec: [spec.md](spec.md). Wording: [legal-text.md](legal-text.md). Status: approved, built and merged to `main` December 9, 2026 (`28c5f2d`, review fixes `f456e1a`). Checked: helper script, build, lint, four controllers on `ecoaid_demo`, both documents in the browser. Not checked: signup/OTP flows, light mode, a phone.

**Goal:** text saved by users is cleaned the same way everywhere, and the app shows updated Terms & Conditions and a separate Privacy Policy.

**How:** extend the existing `backend/src/utils/cleanInput.js` and call it in each controller right after the body is read. The two legal documents are plain content files shown by one shared page component and the existing modal.

**Rules:** branch `feat/input-cleaning`. No commits unless Kent asks, no Claude trailers. Keep each file's line endings. No migration, no new package. **No regular expressions in the cleaning code.** Never clean passwords, tokens, OTP codes, usernames, links, ids, numbers or dates. Do not rewrite saved data. Do not touch Reports or the sidebar.

**Watch for:**
- A cleaned value that becomes empty slipping past a "required" check (clean first, then validate).
- A password with spaces no longer logging in (login and signup must not clean it).
- `cleanName` breaking "Dela Cruz", "Mary-Ann", "O'Brien" or the "NA" middle name.
- Pickup notes or announcement content losing their line breaks.
- The terms modal on signup showing the wrong document.

## Task 1: helpers

- [ ] `backend/src/utils/cleanInput.js`, no regex:
  - `cleanText(text)`: turn every whitespace character (checked with `trim()` on each character) into a space, then the existing `split(" ")`, `filter(Boolean)`, `join(" ")`. Same signature as today.
  - `cleanParagraph(text)`: split on `"\n"`, `cleanText` each line, drop a blank line that follows another blank line, trim blank lines from both ends, join with `"\n"`.
  - `cleanName(name)`: `cleanText`, lowercase, then capitalise the first letter of each word and of each part after `-` or `'` (use `split` and `map`).
  - `cleanMiddleName`: unchanged.
  - `cleanPhone(phone)`: keep only characters that are not a space or `-`.
- [ ] `backend/src/utils/cleanInput.check.js`, in the style of `logoUrl.check.js` (`node:assert/strict`). Assert: `cleanText("  a   b\tc\nd ")` is `"a b c d"`; `cleanText(undefined)` is `""`; `cleanName("juan DELA  cruz")` is `"Juan Dela Cruz"`; `"mary-ann"` gives `"Mary-Ann"`; `"o'brien"` gives `"O'Brien"`; `cleanMiddleName("n/a")` is `"NA"`; `cleanParagraph("a  b\n\n\n\nc \n")` is `"a b\n\nc"`; `cleanPhone("0917 123-4567")` is `"09171234567"`. Run from `backend/`: `node src/utils/cleanInput.check.js`.

## Task 2: use them in the controllers

Under `backend/src/controllers/`. In each, clean straight after the `req.body` read and before validation or saving. Only the fields named:

- [ ] `announcement.controller.js`: `title`, `category` text; `content` paragraph.
- [ ] `auth.controller.js`: `register` and `verifyOtp`: `firstName`, `lastName`, `middleName` names; `phoneNumber` `cleanPhone`. Also `phoneNumber` in the OTP, resend and reset flows. Never `password`, `username`, `code`, `token`. The user search (`req.query.search`, line 28): `cleanText`.
- [ ] `resident.controller.js`: both profile updates: names, `phoneNumber`; `address` text. `req.query.name` search: `cleanText`.
- [ ] `barangay-accounts.controller.js`: barangay `name`, `municipality`, `province` text; `contactNumber` `cleanPhone`; staff `firstName`, `lastName`, `middleName` names, `phoneNumber` `cleanPhone`; sitio `name` text.
- [ ] `junkshop-sales.controller.js`: junkshop `name`, `location` text, `description` paragraph; void `reason` paragraph.
- [ ] `manual-intake.controller.js`: `householdName` text (both places).
- [ ] `leaderboard.controller.js`: `title`, `prize` text; both `reason` fields paragraph.
- [ ] `program-funds.controller.js`: `name` text, `description` and `reason` paragraph.
- [ ] `pickup-request.controller.js`: `notes` paragraph; `rejectionReason` paragraph.
- [ ] `redemption.controller.js`: program `name` text, `description` paragraph (create and update); `req.query.name` search text.
- [ ] `reward-inventory.controller.js`: `name`, `category` text (create and update); the existing `cleanName` calls for resident names stay; `req.query.name` text.
- [ ] `settings.controller.js`: material `name` text.
- [ ] Read each file's body once more for a free-text field this list missed, and clean it too.

## Task 3: legal documents

Under `frontend/src/`. Text is exactly `legal-text.md`.

- [ ] `lib/termsContent.js`: replace the content with the final Terms; keep the exported names (`TERMS_TITLE`, `TERMS_SUBTITLE`, `TERMS_LAST_UPDATED`, `TERMS_INTRO`, `TERMS_SECTIONS`) and the block shape (`p` and `ul`).
- [ ] `lib/privacyContent.js` (new): same shape, `PRIVACY_TITLE`, `PRIVACY_SUBTITLE` ("Please review before continuing"), `PRIVACY_LAST_UPDATED`, `PRIVACY_INTRO`, `PRIVACY_SECTIONS`.
- [ ] `components/auth/TermsModal.jsx`: take a `content` prop `{ title, subtitle, intro, sections }` instead of importing the terms; the markup stays.
- [ ] `components/settings/LegalDocumentPage.jsx` (new): the page markup now in `terms/page.jsx`, driven by props `headerTitle`, `title`, `lastUpdated`, `intro`, `sections`.
- [ ] `app/(resident)/profile/settings/terms/page.jsx`: becomes a thin page using `LegalDocumentPage` with the terms (header "Terms & Conditions").
- [ ] `app/(resident)/profile/settings/privacy/page.jsx` (new): the same with the privacy policy (header "Privacy Policy"). No change to `proxy.js`; `/profile` already covers it.
- [ ] `app/(resident)/profile/settings/page.jsx`: two rows, "Terms & Conditions" and "Privacy Policy", in place of "Terms & Privacy".
- [ ] `app/(auth)/signup/page.jsx`: the two spans each open their own document in `TermsModal` (keep one `isTermsOpen` state plus the chosen content). The checkbox sentence stays.

## Task 4: test and record

- [ ] `node src/utils/cleanInput.check.js`, `npm run build`, lint on changed files.
- [ ] On `ecoaid_demo` (check `DATABASE_URL` first; do not run `demo-seed`): save messy text (double spaces, tabs, a lowercase name) in one field per controller above and see the clean value; a phone with spaces and dashes saves; a password with spaces still logs in; an all-spaces required field is rejected.
- [ ] Signup (use the blank-SMS-key guard from the memory notes): both links open the right document. Resident settings: both pages render; light and dark; 390px.
- [ ] Docs: `docs/business-rules.md` (a section on input cleaning, privacy page note), `docs/compliance-matrix.md` section 4, `docs/current-progress.md`, `docs/PROGRESS.md`, `docs/module-boundaries.md` if needed; vault notes after Kent's yes.

**Deploy note:** push deploys both sides; no database step. Saved data is not changed, so old records keep their old spacing.
