# EcoAid landing page: spec (2026-12-22)

Status: written, not yet approved. Not built. Intent: [intent.md](intent.md).

Design: Figma frame `17:2` "B2. White hero, app screens, gradient" (file `TKcKl82IeZHs2hIQHAKBlu`). This spec gives the behaviour and copy. Where they differ, this spec wins. Final polish follows the `landing-page-design` skill.

## Routing

| Visitor on `/` | Result |
|---|---|
| Not signed in | Landing page |
| Signed in resident | Redirect to `/home` |
| Staff or Super Admin | Landing page |

- `lib/residentRoutes.js`: **remove `"/"` from `RESIDENT_ROUTES`.** Today it makes `/` a protected resident page, so visitors would be sent to `/login`.
- `proxy.js`: if the path is `/` and the resident token is valid, redirect to `/home`. `"/"` is already in the matcher.
- `app/page.js`: render the landing page instead of `redirect("/login")`.
- The 404 page links to `/`, so it now leads to the landing page.

## Look

- **Light only.** The app follows the device theme before sign in, but this page was designed light. The page wrapper gets the class `light-only`, and in `app/globals.css` the selector `.dark {` becomes `.dark:not(:has(.light-only)) {`.
- **Fonts:** `font-baloo` for the headline, section headings, tagline, screenshot captions, step titles and FAQ questions. Geist for everything else.
- **Colors:** from `globals.css`: `accent` `#14532d`, `accent-hover` `#1f7a42`, `accent-dark` `#092517`, `accent-light`.
- **Primary buttons:** `gradient-button`, `rounded-[14px]`, white text. The button on the closing card is white with dark text. Secondary buttons are outlined.
- **Green surfaces** (screenshot images, closing card, footer): `gradient-card`.
- **Optional:** a soft white to light green background behind the hero, like the tarpaulin.
- **Logo:** `components/branding/LogoWithName`, with `onDark` on the footer.
- **Layout:** works from 390 px up to 1440 px, no horizontal page scroll. On phones, rows stack with text first, and the nav shows the logo and Sign in only. No `DesktopGuard`.

## Links

| Control | Goes to |
|---|---|
| Sign in | `/login` |
| Create your account (hero, closing card) | `/signup` |
| See how it works, How it works | `#how-it-works` |
| For residents, For the barangay | `#for-residents`, `#for-barangay`: the two tabs section, with that tab selected |
| FAQ | `#faq` |
| Staff sign in | `/barangay/login` |
| Terms, Privacy Policy | `TermsModal` with `TERMS` or `PRIVACY`, as on signup |

The nav is sticky. Anchor jumps leave room for it (`scroll-margin-top`) and scroll smoothly unless reduced motion is on.

## Sections and copy

1. **Hero.** `Basura mo,` / `May halaga` (second line in accent). "EcoAid is a barangay recycling system. Request a pickup from your phone, track every kilo you contribute, and trade your recyclables for rewards in barangay programs." Buttons: Create your account, See how it works. One phone.
2. **Inside the app.** Six images in a horizontal row that the visitor can swipe or scroll, bleeding off both sides:

   | Caption | Line | Screen |
   |---|---|---|
   | Your points, at a glance | Every program in one place | Resident home |
   | Snap to identify | Take a photo of your recyclable | Camera with result |
   | Request a pickup | Follow it until it is collected | Request status |
   | Redeem rewards | Use your points in programs | Programs |
   | See the standings | Where you rank in the barangay | Standings |
   | Barangay updates | News and announcements | Updates |

3. **Tagline.** "Your plastic, paper and metal / still have value. / Dalhin mo sa barangay." Words go from faded to full color as they scroll into view. Full color at once with reduced motion.
4. **How it works.** Four rows, text and phone alternating sides:
   1. **Sign up:** Create your account and register with your mobile number.
   2. **Request a pickup:** Snap a photo and our collectors will pick it up.
   3. **Join a program:** Bring recyclables to a barangay program to earn points.
   4. **Claim rewards:** Trade your program points for rice, supplies or cash.
5. **One system, two sides.** Two tabs, For residents selected first.

   | Tab | Heading | Bullets | Visual |
   |---|---|---|---|
   | For residents | Your recycling, on your phone | See your points for each program. Request a pickup and follow its status. Check which materials are accepted. Read barangay announcements | Phone |
   | For the barangay | The barangay sees every kilo | Collection records and material inventory. Redemption and reward stock. Junkshop sales and program funds. Reports that export to Excel | Laptop |

6. **Image recognition.** `Point, shoot,` / `know your material`. "Image recognition suggests what you are holding. You confirm it before sending." One phone.
7. **FAQ.**

   | Question | Answer |
   |---|---|
   | How do I create an account? | Tap Create your account, fill in your details, then enter the code sent to your phone by SMS. |
   | Do I need to download an app? | No. EcoAid opens in your browser. You can also add it to your home screen. |
   | What can I bring? | Metals: aluminum cans, tin cans, steel and iron scraps, lata and scrap metal. Paper: newspaper and cardboard. Plastics: PET bottles, plastic bags and hard plastics. Glass: gin, round, ketchup and long neck liquor bottles. Each barangay program accepts specific materials, so check the program first. |
   | When is collection day? | Your barangay sets the redemption days for its programs. For pickups, send a pickup request in the app and your barangay will pick it up. |
   | How do I check my points? | Sign in. Your points are on your home screen. |
   | What can I get for my points? | It depends on your barangay's programs. Rewards fall under categories such as goods, school supplies, medicine and services. Some programs pay cash. |
   | Can I use it on a computer? | The resident pages are made for phones and tablets. |

8. **Closing card.** App icon, "Your next bottle counts", Create your account.
9. **Footer.** Logo, Terms, Privacy Policy, Staff sign in, and "Built by Kent Villalun and team for a capstone project". No barangay name or contact.

## Placeholders

- Phones and the laptop are drawn with CSS and show the screen's name.
- Each takes an optional image path from `lib/landingContent.js`. Adding Kent's Canva file to `public/landing/` and setting the path replaces the placeholder. No component changes.
- Screenshot row images are 1290 × 2796.
- **No `{{…}}` text reaches the live page.**

## Files

| File | Change |
|---|---|
| `lib/residentRoutes.js`, `proxy.js`, `app/page.js` | Routing, as above |
| `app/globals.css` | The one selector change |
| `lib/landingContent.js` (new) | All lists: screenshots, steps, tabs, FAQ, image paths |
| `components/landing/` (new) | One component per section, plus the phone placeholder |

Animation uses `motion`, already installed. No new dependency, backend, database or migration change.

## Page info

Title "EcoAid: Basura mo, May halaga". Description: the hero subtext. The page may be indexed.

## Done when

- A visitor on `/` sees the page; a signed in resident lands on `/home`.
- Signed out visits to resident pages still redirect to `/login`.
- Every link and button in the table works, and both legal modals open and close.
- No horizontal page scroll at 390, 768 and 1440 px. It looks the same with the device in dark mode, and other pages still go dark.
- `npm run build` passes and lint shows no new errors.

## Choices made here (change if wrong)

- Signed in residents skip the landing page.
- Terms and Privacy open in a modal, since their pages need sign in.
- Light only.
- On a laptop, Create your account and Sign in still lead to "Designed for Mobile". No QR code on the page.
- The "For residents" heading and the FAQ answer about checking points are new copy.
