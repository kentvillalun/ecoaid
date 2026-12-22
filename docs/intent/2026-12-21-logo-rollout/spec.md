# New EcoAid logo: spec (2026-12-21)

Status: built and merged to `main`, December 21, 2026.

## The logo

- **Icon:** the `app-icon/dark` frame in Figma (node 3:3): the 4-arrow ring, bottle and box inside the dark green rounded container. One file, `frontend/public/brand/ecoaid-icon.svg`, used in light and dark mode alike.
- **Emblem:** the same artwork without the container (node 3:26), `frontend/public/brand/ecoaid-emblem.svg`. Used only inside the green circle on the auth pages.
- **Wordmark:** the text "ecoaid" in Baloo 2, SemiBold (`font-baloo font-semibold`), lowercase, `leading-none`. It is text in the page, never an image.
- **Wordmark color:** `text-dark` on screens that follow the theme (dark green in light mode, light gray `#e3e6e4` in dark mode, already handled by the theme). `text-white` on the two always-dark screens.
- The name "EcoAid" in titles, copy and metadata is unchanged.

## Components (`frontend/src/components/branding/`)

| Component | After the change |
|---|---|
| `Logo` | The icon only. Same wrapper and props as today, new file. Used by both sidebars. |
| `LogoWithName` | Icon plus the wordmark text. Props stay (`nameSize`, `logoSize`, `className`); one new prop, `onDark` (default false), makes the text white. Text is `font-semibold`. |
| `LogoCircle` | Keeps the green circle (same size and position, `-top-6 left-6`, 64 px). Only the image inside changes, to the emblem. The six pages that import it need no edit. |

## Where it appears

| Place | After the change |
|---|---|
| Resident login splash (`(auth)/login`, shown while the page loads, `bg-dark`) | `LogoWithName` with `onDark`, large, centered. Replaces `white-logo-wordmark.svg`. |
| "Designed for Mobile" card (`components/ui/DesktopGuard`, `bg-dark`) | `LogoWithName` with `onDark`, centered. Replaces `white-logo-wordmark.svg`. |
| Resident login, signup, OTP, forgot and reset password | `LogoCircle`, as above. |
| Barangay login, admin login, onboarding, resident home header | `LogoWithName` (follows the theme). Sizes stay as they are today. |
| Staff sidebar and Super Admin sidebar | `Logo` plus the existing "ecoaid" text, which stays live text. Its `font-medium` becomes `font-semibold` so the weight no longer depends on a fallback. |

- Every theme-following screen sits on `bg-bg` or `bg-surface`, so no screen needs a second logo.
- The staff sidebar still shows the barangay's own uploaded logo below the EcoAid header. That is unchanged.
- Nothing else in the app shows the EcoAid logo. The backend and SMS only use the text "EcoAid".

## The SVG export

- Claude exports nodes 3:3 and 3:26 from Figma as SVG and saves them to `frontend/public/brand/ecoaid-icon.svg` and `ecoaid-emblem.svg`. Nothing is downloaded to Kent's computer.
- The file must be pure vector: no `<image>`, no `<text>` and no font references. It should be a few KB. If it is not pure vector, Kent exports it from Figma by hand instead.
- It keeps the 2 px white outline at 14% that the Figma icon has.
- The icon is loaded through `next/image` as today. Next does not resize SVG files, so no `next.config.mjs` change is needed.

## Clean-up

- After the swap, `grep` finds no reference to `/ecoaid-logo/`, `logo-labeled.svg`, `logo-solo.svg` or `Ecoprofit logo.svg` under `frontend/src` and `frontend/public/*.json`.
- Then, with Kent's go-ahead, delete: the nine files in `frontend/public/ecoaid-logo/`, `frontend/public/logo-labeled.svg`, `frontend/public/logo-solo.svg` and `frontend/public/onboarding/Ecoprofit logo.svg`.
- Delete the commented-out wordmark block in `components/ui/Empty.jsx` and its unused `Image` import.

## Out of scope

The favicon and all installed-app icons (Kent, with the favicon generator, same file names), the manifest screenshots, and the barangay's uploaded logo. See [intent.md](intent.md).

## Checks

There are no automated tests for these screens, so the checks are by eye plus the build.

1. `npm run build` succeeds and the touched files add no lint errors.
2. Look at every place in the "Where it appears" table in **light mode and dark mode**: the icon is the same, the wordmark is readable, nothing is cut off or stretched, and nothing jumps when the theme is switched.
3. Hard reload in dark mode: no flash of a wrong-colored wordmark.
4. Check at phone width (375 px) and at a wide desktop for the sidebar and `DesktopGuard`.
5. The network tab shows the icon as one small file, and no old logo file is requested.

Not checked: how it looks on a real phone, and the installed-app icon (Kent's part).

## Known limits

- The icon is one file, so a different look in the dark theme (for example a light container) would need a second file and a CSS swap. We chose against it.
- The 14% outline is barely visible on a dark page, which is why the container still reads on `#101311` (checked in Figma, board 7:2).
