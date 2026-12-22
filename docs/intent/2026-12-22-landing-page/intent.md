# Intent: public landing page for EcoAid
Author: Kent (Haru). Status: design direction approved, not built. December 22, 2026.

## Problem

- EcoAid has no public page. `/` (`frontend/src/app/page.js`) only redirects to `/login`.
- Residents of Barangay Beddeng Laud need to learn what the app is before they create an account. The rollout is planned for December 23, 2026.
- Kent also needs one page to present the app with.

## Proposed outcome

A landing page at `/`, for residents first, that also works as the presentation page. Its main action is **Create your account**.

Approved design: frame **"B2. White hero, app screens, gradient"** (node `17:2`, page "Landing options", Figma file key `TKcKl82IeZHs2hIQHAKBlu`). Frames A, B and C on the same page are rejected options.

Sections, in order:

1. **Sticky nav:** logo, How it works, For residents, For the barangay, FAQ, Sign in.
2. **Hero (white):** "Basura mo, / May halaga" (the second line in the accent green), then "EcoAid is a barangay recycling system. Request a pickup from your phone, track every kilo you contribute, and trade your recyclables for rewards in barangay programs.", Create your account, See how it works, one phone.
3. **Inside the app:** a row of App Store style screenshot images with no phone frames, running off both sides.
4. **Tagline:** large text, revealed word by word on scroll.
5. **How it works:** four steps from Kent's tarpaulin, alternating text and phone: Sign up (create your account with your mobile number), Request a pickup (snap a photo, collectors pick it up), Join a program (bring recyclables to earn points), Claim rewards (trade points for rice, supplies or cash).
6. **For residents / For the barangay:** tabs that swap the content.
7. **Image recognition:** text and one phone.
8. **FAQ**
9. **Closing card:** app icon, one line, Create your account.
10. **Footer:** Terms, Privacy Policy, Staff sign in, "Built by Kent Villalun and team for a capstone project". No barangay name.

## Affected users and systems

- Residents who are not signed in, and anyone Kent presents to.
- Frontend only: `app/page.js`, new landing components, and possibly `proxy.js`.
- No backend, database or migration. No live numbers from the database.

## Constraints

- **Branding comes from the codebase, not from the Figma values.** Logo: `components/branding/LogoWithName` and `public/brand/`. Colors: `app/globals.css`. Fonts: **Baloo 2** for the wordmark, headline, section headings and card titles; the app's Geist for body text, nav and buttons (Figma uses Manrope as a stand-in for Geist).
- **Optional hero gradient:** Kent's tarpaulin fades from white into a soft light green behind the hero. The `landing-page-design` pass may use a similar background or keep the hero plain white.
- **Buttons** use the app's `gradient-button` class. **Green cards and green areas** (screenshot images, closing card, footer) use `gradient-card`. Exception as drawn: the button on the dark closing card is white so it stays visible. Secondary buttons stay outlined.
- The nav stays on screen while scrolling.
- **Mockups are placeholders.** Kent makes the real ones in Canva later, at 1290 × 2796 for the screenshot row. The page must be easy to update by replacing image files.
- The page must work on phones and on a laptop (no `DesktopGuard`). Figma shows only the 1440 wide layout, so the builder designs the phone layout.
- Final polish (spacing, type, motion, states) follows the `landing-page-design` skill. Where Kent's choices above differ from it (gradient backgrounds), Kent's choices win.
- No invented facts: no user counts, testimonials or rewards that are not real.
- The app is live. Sign in, signup and the signed-in redirect must keep working.

## Not in scope

- The real mockup images (Kent, in Canva).
- Changes to the auth pages or any signed-in page.
- A language switcher.

## Decided

1. Option B's structure with option A's hero, in white.
2. Screenshot row like Tarsi's, without phone mockups. Other sections keep phone placeholders.
3. Sticky nav; app gradient buttons and gradient cards.
4. The page copy is generic and does not name one barangay. The headline matches Kent's tarpaulin.

## Open questions

1. **Content:** answered on December 22; the final copy is in [spec.md](spec.md).
2. **If the mockups are not ready at rollout:** show plain placeholders, use current screenshots, or hide those images? Recommended: current screenshots from the demo database.
3. **A signed in resident who opens `/`:** recommended to send them to `/home`, as `/login` does today.
4. **Terms and Privacy Policy** pages sit behind resident sign in (`/profile/settings/…`). Recommended: show them in a modal, reusing `components/auth/TermsModal` if it covers both.
5. **On a laptop,** Create your account and Sign in lead to the "Designed for Mobile" screen. Is that fine while presenting, or should the page show a QR code there?
