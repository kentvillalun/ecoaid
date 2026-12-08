# Dark mode and color presets: implementation plan

Spec: [spec.md](spec.md). Status: approved December 9, 2026.

**Goal:** Light, Dark and System per account per device, plus readable presets with Filipino names.

**How:** new values for the same color names under `.dark` in `globals.css`. One small client library saves and applies the choice. Frontend only.

**Rules:** branch `feat/dark-mode`, one folder, no worktrees or subagents. No commits unless Kent asks, no Claude trailers. Keep each file's line endings. Do not touch Reports or the sidebar's existing menu. Light mode must look as before.

**Watch for:**
- A dark user seeing a white flash on reload.
- One account's choice leaking to another after logout.
- White text turning unreadable (never redefine white or the 500 and 600 shades).
- A color set by `applyTheme` overriding the dark value.
- Windows drawn with `createPortal` staying light.

All paths are under `frontend/src/`.

## Task 1: presets (small, ships on its own)

- [ ] `lib/themes.js`: new `name` values and the `accentHover` / `accent` pairs from spec section 4. Forest Green's colors unchanged.
- [ ] Check: a script prints white-text contrast for all 14 shades; all are 4.5 or higher.

## Task 2: dark colors

- [ ] `app/globals.css`:
  - `@custom-variant dark (&:where(.dark, .dark *));`
  - `.dark { color-scheme: dark; ... }` with the app's color names, reversed grays, and tints 50 to 200 and text 700 and 800 for red, green, yellow, amber, blue, purple, orange.
  - Barangay color as text and tint: `@theme inline` keys `--text-color-accent`, `--stroke-accent`, `--fill-accent`, `--background-color-accent-light` (and the `admin-accent` pairs) pointing at variables that `.dark` mixes lighter or deeper. This avoids fighting the inline styles `applyTheme` sets.
  - Toasts and loading skeletons under `.dark`.
- [ ] Check: build, then confirm in the browser that `text-accent` follows the new variable, and light mode computes the same colors as before.

## Task 3: save and apply the choice

- [ ] `lib/appearance.js`: `isDark(choice, deviceIsDark)`, `readChoice(accountId)`, `saveChoice(accountId, choice)`, `applyChoice(choice)`, `appearanceScript(accountId)` (the text of the before-paint script). Key: `appearance:<accountId>`. Missing or unknown value means `"system"`.
- [ ] `lib/appearance.check.js`: assert `isDark` for light, dark, system with device light and dark, and an unknown value. Run: `node lib/appearance.check.js`.
- [ ] `components/ui/AppearanceSync.jsx` (client): applies the account's choice, follows device changes while on System, goes back to the device setting when the portal closes. Provides `accountId` to the row.
- [ ] `app/layout.js`: before-paint script that follows the device; `suppressHydrationWarning` on `<html>`.
- [ ] Portal layouts read the account id from their cookie on the server (`cookies()` and `decodeJwt` from `jose`), then render the script and `AppearanceSync`:
  - `app/(barangay)/layout.js` (`barangay_token`).
  - `app/(resident)/layout.jsx` moves to `ResidentLayoutClient.jsx`; new server `layout.jsx` (`resident_token`).
  - `app/(admin)/layout.jsx` moves to `AdminLayoutClient.jsx`; new server `layout.jsx` (`admin_token`). Update the `AdminDrawerContext` import in `AdminSidebar.jsx` and `AdminTopBar.jsx`.
- [ ] Check: with `.dark` chosen, a reload shows no white flash; logout returns to the device setting; login pages follow the device.

## Task 4: the Appearance row

- [ ] `components/ui/AppearanceRow.jsx`: row with the current choice, opens into Light, Dark, System with a check. Heroicons `SunIcon`, `MoonIcon`, `ComputerDesktopIcon`, `CheckIcon`. A real button with `aria-expanded`.
- [ ] Add it in `components/navigation/Sidebar.jsx` and `AdminSidebar.jsx` above Logout, and in `app/(resident)/profile/page.jsx`.
- [ ] Check: all five staff roles see it; the choice changes at once; two accounts keep their own.

## Task 5: fix what the swap cannot reach

- [ ] Plain `bg-white` surfaces become `bg-surface` (26 files; list them with `grep -rnE "bg-white([^/a-z-]|$)" app components`). Switch knobs and white parts on colored backgrounds stay.
- [ ] Typed-in hex colors (25 files): fix the ones that break in dark. `RankMedal`, `global-error`, icons and the manifest stay.
- [ ] `components/branding/` and pages using the dark wordmark: show `white-logo-wordmark.svg` (or the matching light-on-dark file) in dark.
- [ ] Login, signup and onboarding: color classes only.

## Task 6: test and record

- [ ] Run the spec's QA checklist (section 7) on the demo database, page by page in dark at desktop width and 375px.
- [ ] `npm run lint` on the changed files and `npm run build`.
- [ ] Kent's Ponytail review in a separate window.
- [ ] Docs: `docs/compliance-matrix.md` item 12, `docs/business-rules.md` (one short section), spec QA results.
