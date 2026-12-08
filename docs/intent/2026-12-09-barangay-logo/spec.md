# Barangay logo: spec (2026-12-09)

Status: approved December 9, 2026.

## Upload (Settings page)

- A "Barangay logo" section for the Captain and Secretary (the roles that can already open Settings).
- Shows the current logo, or a placeholder when there is none.
- Choose an image (PNG, JPG or WebP, up to 2 MB). It uploads to Cloudinary the same way resident photos do, then the link is saved.
- "Remove logo" clears it, after a confirmation.
- A failed upload or save shows a message and keeps the old logo.
- The sidebar shows the change right away.

## Where it appears

| Place | With a logo | Without a logo |
|---|---|---|
| Staff sidebar (and mobile drawer), beside the user's name | logo and barangay name | as today |
| Resident Community page, Barangay Contact card | logo in place of the building icon | building icon, as today |

- The logo sits in a circle and is shrunk to fit, never cropped.
- It has a white background there, so dark logos stay visible in dark mode.
- If the image fails to load, treat it as no logo.
- The app asks Cloudinary for a small copy (at most 320px wide), not the original upload.
- Not shown on login pages, resident headers, Excel reports or the Super Admin portal.

## Rules

- Save only for the staff member's own barangay.
- The server accepts only an `https://res.cloudinary.com/` link, or empty to remove.
- Only Captain and Secretary may save; every staff role and resident of the barangay may see it.
- The EcoAid logo does not change.

## Known limits

- The size and file type are checked in the browser only, because the file goes straight to Cloudinary.
- A replaced or removed image stays in Cloudinary.

## Related

[intent.md](intent.md) for why. The plan follows after approval.
