# Barangay logo: implementation plan

Spec: [spec.md](spec.md). Status: built and pushed to `main` December 9, 2026. A real upload and the live site are not yet confirmed.

**Goal:** a barangay can upload its logo and see it in the staff sidebar and the resident Barangay Contact card.

**How:** the browser uploads to Cloudinary (as the capture page does) and the backend saves the link in `Barangay.logoUrl`. The link travels with two responses the app already fetches.

**Rules:** branch `feat/barangay-logo`. No commits unless Kent asks, no Claude trailers. Keep each file's line endings. No migration, no new package, no new environment variable. Do not change the capture page.

**Watch for:**
- A look-alike address such as `https://res.cloudinary.com.example.com/x` being accepted.
- A save changing another barangay: the id comes only from `req.user.barangayId`.
- The sidebar or its menu items flickering or vanishing when the logo is saved.
- A broken image leaving an empty circle or a name with no logo.
- Choosing the same file again doing nothing after a failed upload (clear the input).

## Task 1: backend

- [x] `backend/src/utils/logoUrl.js`: `isValidLogoUrl(value)` is true for `null`, or a string up to 500 characters that starts with `https://res.cloudinary.com/`.
- [x] `backend/src/utils/logoUrl.check.js`: assert `null` and a Cloudinary link pass; `undefined`, `""`, `http://`, the look-alike address and a number fail. Run from `backend/`: `node src/utils/logoUrl.check.js`.
- [x] `controllers/settings.controller.js`:
  - `getTheme` also selects `name` and `logoUrl` and answers `barangay: { name, logoUrl }`.
  - `updateLogo`: reads `logoUrl` from the body, 400 "Invalid logo link" if not valid, else updates `where: { id: req.user.barangayId }`.
- [x] `routes/settings.route.js`: `PATCH /logo` with `authenticateBarangay`, `requireRoles(["CAPTAIN", "SECRETARY"])`.
- [x] `controllers/resident.controller.js` `getBarangayInfo`: select `logoUrl`.

All paths below are under `frontend/src/`.

## Task 2: show the logo

- [x] `hooks/useLogo.js`: `useLogo(url)` returns `{ src, onError }`. `src` is `null` when there is no link or that link failed to load.
- [x] `app/(barangay)/BarangayLayoutClient.jsx`: give the theme fetch a `refetchCount`; add `barangay` and `refreshBarangay` to `DrawerContext`.
- [x] `components/navigation/Sidebar.jsx`: with a logo, a 40px white circle (`object-contain`) beside the barangay name, user name and role. Without one, the block stays as it is.
- [x] `app/(resident)/community/page.jsx`: in Barangay Contact, a 48px white circle in place of the building icon when there is a logo.
- [x] Use a plain `<img>`, with the barangay name in `alt`.

## Task 3: upload on Settings

- [x] `components/settings/LogoSection.jsx`, rendered above Appearance in `settings/page.jsx`:
  - `SectionHeader` and `Card`: preview or placeholder, "Upload logo" / "Replace logo", "Remove logo".
  - Reject a file that is not PNG, JPG or WebP, or is over 2 MB, with a message.
  - Upload to Cloudinary, then `PATCH /api/settings/logo` with `useMutation`; on success call `refreshBarangay`.
  - Remove asks with `ConfirmModal` (`tone="danger"`).
  - Buttons are disabled while uploading or saving.

## Task 4: test and record

- [x] The check script, `npm run build`, lint on changed files.
- [ ] On `ecoaid_demo` (light mode not checked): save and remove as Captain; a bad link gets 400; a Treasurer gets 403; logo shows in sidebar, drawer and resident card; broken link falls back; dark and light; 390px.
- [ ] Display tests use a public Cloudinary sample link, so nothing is uploaded. **Kent does the one real upload.**
- [x] Update `docs/compliance-matrix.md` section 4, `docs/current-progress.md`, `docs/PROGRESS.md` and the route notes in `docs/business-rules.md` if needed.

**Deploy note:** push deploys both sides; no database step.
