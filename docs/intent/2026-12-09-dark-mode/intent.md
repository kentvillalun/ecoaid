# Intent: dark mode and color presets
Author: Kent (Haru). Status: approved December 9, 2026.

## Problem

- The panel asked for dynamic light and dark themes (compliance item 12). The app only has a light look.
- The panel did not like the color presets in barangay settings: some parts are hard to read, and names such as "Sunrise Orange" do not feel relatable to Filipino users.

## Proposed outcome

- A choice of Light, Dark or System. System follows the phone or computer's own setting, and is what people see if they never choose.
- The choice belongs to one account on one device. Changing it does not affect other devices or other accounts.
- The choice is one "Appearance" row that shows the current choice and opens into Light, Dark and System. Staff and the Super Admin find it in their sidebar above Logout (every role), residents on their Profile page.
- Its icons come from Heroicons, like the rest of the app.
- The screens before login (logins, signup and onboarding) have no choice of their own and follow the device.
- The seven color presets get Filipino names: Dahon (Forest Green), Dagat (Ocean Teal), Takipsilim (Sunrise Orange), Ube (Royal Purple), Rosas (Deep Maroon), Kape (Earth Brown), Palay (Sunflower Gold).
- White text on every preset's buttons is readable (contrast 4.5 or higher).

## Affected users and systems

- Barangay staff, residents and the Super Admin.
- Frontend only: the staff, resident and Super Admin screens, the color presets, and the appearance settings.
- No database change and no migration. The barangay's color preset keeps working as it does now and is separate from light and dark.

## Constraints

- Forest Green, the brand color, keeps its current values.
- No custom color picker and no new presets.
- Features freeze the night of December 9, 2026; the final implementation is December 10.
- The app is live in production.
- The login and signup pages change only in their colors.

## Open questions

None.
