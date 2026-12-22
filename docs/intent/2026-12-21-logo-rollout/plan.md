# New EcoAid logo: plan (2026-12-21)

Status: built and merged to `main`, December 21, 2026. Builds on [intent.md](intent.md) and [spec.md](spec.md).

Mentor mode: Kent writes the code (steps 2 to 7). Claude does the Figma export (step 1), the checks (step 8) and the docs (step 10), and reviews the diff.

All paths are under `frontend/` unless noted. Nothing is committed or pushed unless Kent asks, and no branch is created without asking him first.

## Step 0: branch

- [ ] Ask Kent whether to make a branch (suggested name `feat/new-logo`) or work on `main`.

## Step 1: export the icon (Claude)

- [ ] In Figma file `TKcKl82IeZHs2hIQHAKBlu`, export node `3:3` (`app-icon/dark`) as an SVG string with `exportAsync`, and write it to `public/brand/ecoaid-icon.svg` (new folder `public/brand/`).
- [ ] Check the file: no `<image`, no `<text`, no `font-family`, and a few KB in size (`ls -l`). Open it in the browser to see it renders on its own.
- [ ] If it is not pure vector, stop and ask Kent to export it by hand from Figma.

## Step 2: `components/branding/Logo.jsx`

- [ ] Change `src` from `/ecoaid-logo/logo-gradient-dark.svg` to `/brand/ecoaid-icon.svg`. Nothing else changes.

## Step 3: `components/branding/LogoWithName.jsx`

- [ ] Same new `src` for the icon.
- [ ] Add a prop `onDark = false`. The text class becomes `text-white` when `onDark`, otherwise `text-dark`.
- [ ] Change `font-medium` to `font-semibold`.

## Step 4: `components/branding/LogoCircle.jsx`

- [ ] Keep the circle (`gradient-card`, `rounded-full`, `w-16 h-16`) and the inner `w-8.5` wrapper. Only change the image `src` to `/brand/ecoaid-emblem.svg` (the container-less emblem, exported from node 3:26 the same way as the icon).
- [ ] Keep the component name so the six auth pages are untouched.

## Step 5: sidebars

- [ ] `components/navigation/Sidebar.jsx` and `components/navigation/AdminSidebar.jsx`: on the `<p className="font-baloo text-xl text-dark font-medium leading-none">ecoaid</p>` next to `<Logo />`, change `font-medium` to `font-semibold`. Nothing else.

## Step 6: the two always-dark screens

- [ ] `app/(auth)/login/page.jsx` (the `!isReady` splash, around line 124): replace the `max-w-55 ... aspect-square` block that holds `white-logo-wordmark.svg` with `<LogoWithName onDark logoSize="max-w-20" nameSize="text-6xl" className="justify-center" />`. Add the import. Remove the `Image` import only if nothing else in the file uses it.
- [ ] `components/ui/DesktopGuard.jsx`: replace the `max-w-40 ... aspect-3/1` block with `<LogoWithName onDark logoSize="max-w-16" nameSize="text-5xl" className="justify-center" />`. Remove the unused `Image` import.
- [ ] The sizes above are a starting point. Tune them by eye so the logo looks about as big as before.

## Step 7: `components/ui/Empty.jsx`

- [ ] Delete the commented-out wordmark block and the `import Image from "next/image"` it was the only user of.

## Step 8: checks (Claude, with Kent's eyes on the result)

- [ ] `grep -rn "ecoaid-logo\|logo-labeled\|logo-solo\|Ecoprofit logo" src public/*.json` finds nothing.
- [ ] `npm run build` succeeds. `npm run lint` shows no new problem in the touched files (the existing baseline has other errors).
- [ ] Start the demo servers (`backend-demo` and `frontend` from `.claude/launch.json`) and look at each place in the spec's "Where it appears" table, in **light mode and dark mode**: resident login splash, login (circle replacement), signup, OTP, forgot and reset password, barangay login, admin login, onboarding, resident home header, staff sidebar, Super Admin sidebar, and "Designed for Mobile" on a wide window.
- [ ] Hard reload in dark mode: no flash of a wrong-colored wordmark.
- [ ] Phone width (375 px) for the auth pages and home; wide window for the sidebars and `DesktopGuard`.
- [ ] Network tab: one small icon file, no old logo file requested.
- [ ] Stop the servers started for the check.

## Step 9: delete the old files (skipped: Kent chose to keep them, Dec 21)

- [ ] Ask Kent, then delete the nine files in `public/ecoaid-logo/`, `public/logo-labeled.svg`, `public/logo-solo.svg` and `public/onboarding/Ecoprofit logo.svg`.
- [ ] Re-run the grep and the build.

## Step 10: docs, once Kent has seen it working

- [ ] `docs/compliance-matrix.md`: item 13 to built, with what Kent still does (favicon and app icons).
- [ ] `PROGRESS.md` and `docs/current-progress.md`: a short entry; add the manifest screenshots to the debt list.
- [ ] Mark the three intent files "approved" and note the date.

## Kent's own part (not in this plan)

- Make the favicon set in the generator from the `app-icon/maskable-dark` frame (3:14) and replace `app/favicon.ico`, `app/icon0.svg`, `app/icon1.png`, `app/apple-icon.png`, `public/web-app-manifest-192x192.png` and `public/web-app-manifest-512x512.png`, keeping the names.

## Risks

- The exported SVG may not be pure vector. Step 1 catches it before any code uses it.
- A mismatched splash and `DesktopGuard` size is the most likely visual miss. Tune by eye.
- No real phone or installed-app check. That depends on Kent's icon files.
