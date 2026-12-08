# Spec: dark mode and color presets

Intent: [intent.md](intent.md). Status: approved December 9, 2026.

## 1. Approach

| Option | What it means | Verdict |
|---|---|---|
| A. Swap the values | Dark mode gives the same color names new values in `globals.css` | **Chosen.** Smallest diff to review |
| B. `dark:` classes | A second class on every colored element | About 900 edits in 95+ files |
| C. Rename every raw gray first, then swap | Cleanest end state | Same size as B. Can be done later |

Light mode must look the same as today, apart from the preset colors in section 4.

## 2. Colors

- Dark mode is a `dark` class on `<html>`. It also sets `color-scheme: dark`, so date pickers and scrollbars follow.
- Redefined under `.dark`:
  - The app's own names: `bg`, `surface`, `text-primary`, `text-secondary`, `border`, `icon-bg`.
  - The grays, reversed (a dark gray becomes a light one).
  - The pale status tints (50 to 200) and the text colors used on them (700 and 800). The 500 and 600 shades stay, because solid buttons put white text on them.
- White is never redefined, because button text is white. `bg-white` becomes `bg-surface` (the same white in light mode), except small white parts such as a switch knob.
- Typed-in hex colors are checked one by one.
- The barangay color stays the same on buttons. Where it is used as text or an icon on a dark background, it is mixed lighter so it can be read. Its pale tint becomes a deep tint. This covers all seven presets and the Super Admin green.
- Logos with dark lettering, toasts and loading skeletons get a dark version.

## 3. The choice

- Values: Light, Dark, System. No saved value means System.
- Saved in the browser as `appearance:<account id>`. No API or database change: each portal's layout reads the account id from its own login cookie.
- System follows the device and changes with it while the app is open.
- The saved choice is applied before the page is drawn, so a dark user does not see a white flash.
- Screens before login always follow the device.
- Control: one "Appearance" row showing the current choice. It opens into the three choices, with a check on the current one. Icons are Heroicons (sun, moon, computer).
  - Staff: sidebar, above Logout (below Settings where that shows).
  - Super Admin: its sidebar, above Logout.
  - Residents: Profile page.

## 4. Color presets

Only the shown name and two shades change. The saved database values stay the same.

| Saved value | New name | Button top | Button bottom |
|---|---|---|---|
| `FOREST_GREEN` | Dahon | unchanged | unchanged |
| `OCEAN_TEAL` | Dagat | `#0F766E` | `#115E59` |
| `SUNRISE_ORANGE` | Takipsilim | `#C2410C` | `#9A3412` |
| `ROYAL_PURPLE` | Ube | `#9333EA` | `#7E22CE` |
| `DEEP_MAROON` | Rosas | `#DC2626` | `#B91C1C` |
| `EARTH_BROWN` | Kape | `#B45309` | `#92400E` |
| `SUNFLOWER_GOLD` | Palay | `#A16207` | `#854D0E` |

White text is 4.5:1 or higher on every shade above.

## 5. Accepted limitations

- The choice does not follow a person to another device, and clearing browser data resets it to System.
- Under `.dark`, a name like `gray-600` means a light gray.
- The phone's own status bar color and the splash screen stay as they are.
- Photos and uploaded pictures are not changed.

## 6. Out of scope

A custom color picker, new presets, saving the choice on the account, renaming raw grays across the code, and the logo redesign (item 13).

## 7. QA checklist

1. Light mode: staff, resident and admin pages look as before.
2. Choose Dark, reload: it stays, with no white flash.
3. Choose System and change the device setting: the app follows without a reload.
4. Two accounts on one browser keep their own choices.
5. A new account with no choice follows the device.
6. Logged out: login, signup, OTP, forgot password and onboarding follow the device.
7. In dark, every staff page and its windows: no white boxes, no unreadable text.
8. In dark, every resident page at 375px, same check.
9. In dark, the Super Admin pages, same check.
10. In dark, status badges, warnings, toasts, empty states, loading and error states can be read.
11. Each of the seven presets in light and dark: buttons, links, active menu item and chips can be read.
12. The new names show in Settings, the admin's barangay form and barangay page.
13. A Collector, Treasurer and SK can reach the Appearance row.

## 8. QA results (December 9, demo database, in the desktop app's browser)

| # | Result |
|---|---|
| 1 | Pass on the pages spot-checked (dashboard, resident home, admin barangay page). |
| 2 | Pass: the choice stays after a reload and the script runs before the page is drawn. Not tried on a real phone. |
| 3 | Pass. |
| 4 | Pass: the Captain's choice did not affect the resident. After code review, also passed for two staff accounts (Captain logs out, Secretary logs in without a refresh; dev server). |
| 5 | Pass. |
| 6 | Pass for login, signup, forgot password, onboarding and both portal logins. OTP not viewed. |
| 7 | Pass on the main staff pages and the Record Intake and Create Program windows, the request and program detail pages, three more report pages and the date picker. Transaction detail and other windows not viewed. |
| 8 | Pass on the resident pages at 375px. |
| 9 | Pass after fixing the module, role and sitio chips, including the edit barangay page. |
| 10 | Status badges, empty states, error states and the login error pass. Toasts not triggered. |
| 11 | Pass by measured contrast (lowest 5.3:1) for text, chips and buttons. |
| 12 | Pass in Settings and the admin barangay page. |
| 13 | Checked in code only: the row is not limited by role. |

Found and fixed during QA: a white box around the sidebar logo, and bright chips in the Super Admin portal.

Found, not changed (it was there before): on the staff dashboard and resident home, the small buttons inside the green card cannot be read in light mode.
