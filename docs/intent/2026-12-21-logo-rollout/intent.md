# Intent: new EcoAid logo across the app
Author: Kent (Haru). Status: built and merged to `main`, December 21, 2026. December 21, 2026.

## Problem

- The app still shows the old 3-arrow logo. The panel asked us to improve it (item 13 in `docs/compliance-matrix.md`).
- The old logo files are large: each SVG under `frontend/public/ecoaid-logo/` is about 790 KB because it is a raster image inside an SVG. The wordmark files are images too, so the text cannot follow the theme.
- The logo is used in many places (logins, onboarding, resident home, both sidebars, the "Designed for Mobile" screen), each with its own file or markup.

## Proposed outcome

- The new logo (4-arrow ring with a bottle and a box, inside a dark green rounded container) replaces the old one everywhere it shows inside the app. The final artwork is the "EcoAid logo FINAL (mint white)" board in Figma (file key `TKcKl82IeZHs2hIQHAKBlu`).
- **One logo for both themes.** The container is part of the logo. It is the dark green container with the mint white emblem in light mode and in dark mode. Only the wordmark color changes with the theme.
- **The wordmark is live text** (Baloo 2, lowercase "ecoaid", SemiBold), not an image. One shared component draws icon plus text, so every place gets the same logo and the text follows light and dark mode on its own.
- **Always-dark screens** (the resident login splash and the "Designed for Mobile" card shown on large screens) use the same icon with a white wordmark.
- The old logo files are removed once nothing uses them.

## Affected users and systems

- Everyone: residents, staff and the Super Admin see the logo.
- Frontend only: the three branding components, the pages and navigation that use them, `DesktopGuard`, and the image assets in `frontend/public/`.
- Figma: one SVG export of the final icon.
- No backend, database or migration. The backend only stores each barangay's own uploaded logo, which is a different feature (`docs/intent/2026-12-09-barangay-logo/`). EcoAid text in SMS is plain text and stays.

## Constraints

- Light mode and dark mode already exist (a `dark` class on `<html>`, set before the page paints). The logo must not flash or jump when the theme changes.
- The app is live in production, and the change must not break any screen that shows a logo.
- Smallest change that does the job. Kent writes and reviews the code, so the plan names every file and each step stays small.
- The wordmark is lowercase only as a logo. The name "EcoAid" in titles, copy and metadata stays as is.

## Not in scope

- **The favicon and every installed-app icon.** Kent makes them himself in the favicon generator, using the `app-icon/maskable-dark` frame (3:14) as the source, and replaces the files under the same names: `app/favicon.ico`, `app/icon0.svg`, `app/icon1.png`, `app/apple-icon.png`, `public/web-app-manifest-192x192.png` and `public/web-app-manifest-512x512.png`. Same names means the three manifest files need no edit.
- A light-container logo or a container-less emblem. We looked at both in Figma and chose one consistent dark container.
- The arrow-"c" wordmark from the earlier AI-made artwork.
- The manifest screenshots in `public/screenshots/`. They show the old UI and are only used by the install prompt. Logged as debt, to be retaken in a separate task.
- The barangay's own uploaded logo, and the Privacy Policy and Terms text.

## Decided

1. **One logo for both themes:** dark container with the mint emblem in light and dark mode. Decided by Kent on December 21 after comparing it with a light-container version and a flipped version in Figma (boards 6:2 and 7:2).
2. **Large-screen card:** the "Designed for Mobile" card on `DesktopGuard` uses the icon with the white wordmark. Same for the resident login splash.
3. **Wordmark:** Baloo 2 SemiBold (600). The app already loads 600, 700 and 800, so today's `font-medium` renders as 600 anyway. No font change.
4. **Favicon and app icons:** Kent does them with the favicon generator (see "Not in scope").
5. **Retire the old logo files** after the swap (changed Dec 21: Kent kept them, unused, to delete later): the nine in `public/ecoaid-logo/`, `public/logo-labeled.svg`, `public/logo-solo.svg` and `public/onboarding/Ecoprofit logo.svg`. Nothing is deleted without Kent's go-ahead.

Items 3 and 5 were recommended by Claude and accepted when Kent moved on. Say so if one should change.

## Open questions

1. `LogoCircle` (the green circle on the signup, OTP, login and password pages): Claude recommends replacing the circle with the container icon, since the container is part of the logo. Kent to confirm in the spec.
2. The exported SVG must be pure vector (no embedded image, container and emblem included). Checked when we export; if it is not, Kent exports it from Figma by hand.
