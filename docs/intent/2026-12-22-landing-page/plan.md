# EcoAid Landing Page Implementation Plan

> **For agentic workers:** use superpowers:subagent-driven-development or superpowers:executing-plans to work through this task by task. Steps use checkbox (`- [ ]`) syntax. Load the `landing-page-design` skill before building the sections.

**Goal:** a public landing page at `/`, matching Figma frame `17:2`, with image placeholders Kent can fill later.

**Architecture:** `app/page.js` stays a server component and lists the section components from `components/landing/`. All lists (screenshots, steps, tabs, FAQ) live in `lib/landingContent.js`. Routing changes are in `proxy.js` and `lib/residentRoutes.js`.

**Tech stack:** Next.js 16 (app router), Tailwind 4, `motion/react`, `@heroicons/react`. JavaScript only. No new dependency.

**Spec:** [spec.md](spec.md) (copy, links and layout come from there, word for word). Intent: [intent.md](intent.md).

## Global constraints

- **Ask Kent before creating a branch. Commit only when Kent asks.** No Claude or Co-Authored-By trailers. No deploy.
- Kent runs the dev servers on `:3000` and `:5001`. Do not start a second one or stop his.
- Frontend only. No backend, database or migration change. Do not send SMS or submit the signup form.
- Do not edit the auth pages or signed in pages.
- Page wrapper class: `light-only`. Fonts: `font-baloo` for headings, Geist (`font-[family-name:var(--font-geist-sans)]`) for the rest.
- Primary buttons: `gradient-button bg-accent text-white rounded-[14px]`. Green surfaces: `gradient-card`.
- No `{{…}}` text, invented counts or testimonials. No barangay name.
- Animate only transform and opacity; respect reduced motion.
- Keep components plain: `map`, early returns, no new abstractions beyond those named here.

## Review focus

1. A signed out visitor opens `/` and must not be sent to `/login`.
2. An expired or tampered resident cookie on `/` shows the landing page, not an error or a redirect loop.
3. A phone set to dark mode: the landing page stays light, and `/login` reached from it is still dark.
4. A 390 px phone: no sideways page scroll, even with the screenshot row bleeding off.
5. Scrolling to the bottom quickly or opening `/#faq` directly: tagline and sections are readable, never stuck faded.

## Testing

The frontend has no test runner and this plan adds none. Checks are a one line Node assert, `npm run build`, `npm run lint`, and a Playwright script kept in the session scratchpad (not in the repo).

---

### Task 1: Routing and light only

**Files:**
- Modify: `frontend/src/lib/residentRoutes.js`, `frontend/src/proxy.js`, `frontend/src/app/globals.css`, `frontend/src/app/page.js`

**Produces:** `/` is public; `.light-only` anywhere on a page turns dark variables off.

- [ ] **Step 1:** Run from `frontend/`; it must fail now:

```bash
node -e "import('./src/lib/residentRoutes.js').then(m=>{const a=require('assert');a(!m.isResidentPath('/'));a(m.isResidentPath('/home'));a(m.isResidentPath('/programs/history'));console.log('ok')})"
```

- [ ] **Step 2:** Remove `"/"` from `RESIDENT_ROUTES`. Run again; expect `ok`.
- [ ] **Step 3:** In `proxy.js`, after `residentPayload` is read: if `pathname === "/" && residentPayload`, redirect to `/home`.
- [ ] **Step 4:** In `globals.css`, change the selector `.dark {` to `.dark:not(:has(.light-only)) {`, with a one line comment saying why.
- [ ] **Step 5:** Replace the redirect in `app/page.js` with a `<main className="light-only …">` shell and export `metadata`: title `EcoAid: Basura mo, May halaga`, description = the hero subtext.

### Task 2: Nav, hero, footer

**Files:**
- Create: `frontend/src/lib/landingContent.js`, `frontend/src/components/landing/{PhonePlaceholder,LandingNav,Hero,LandingFooter}.jsx`
- Modify: `frontend/src/app/page.js`

**Produces:**
- `PhonePlaceholder({ label, src = null, className })` and `LaptopPlaceholder({ label, src = null, className })` (same file). CSS frame showing `label`; with `src`, shows the image with `label` as alt text.
- `landingContent.js` exports `IMAGES` (`hero`, `recognition`, `residentSide`, `barangaySide`, all `null`), `NAV_LINKS`, `SCREENSHOTS`, `STEPS`, `SIDES`, `FAQ`. `SCREENSHOTS` and `STEPS` entries have `title`, `text`, `screen`, `image: null`.

- [ ] **Step 1:** Write `landingContent.js` with every string from the spec's tables.
- [ ] **Step 2:** `LandingNav`: sticky, translucent white with blur, `LogoWithName`, links, Sign in to `/login`. Below `lg`, logo and Sign in only.
- [ ] **Step 3:** `Hero`: headline with the second line in `text-accent`, subtext, Create your account to `/signup`, See how it works to `#how-it-works`, one `PhonePlaceholder`. Optional light green background per the spec.
- [ ] **Step 4:** `LandingFooter` (`"use client"`): `gradient-card`, `LogoWithName onDark`, Terms and Privacy Policy buttons opening `TermsModal` with `TERMS` / `PRIVACY`, inside the same fixed backdrop `<section>` that `(auth)/signup/page.jsx` uses; Staff sign in to `/barangay/login`; the credit line from the spec.
- [ ] **Step 5:** Open `http://localhost:3000` signed out. The three parts show, and both modals open and close.

### Task 3: Screenshot row, tagline, how it works

**Files:**
- Create: `frontend/src/components/landing/{AppScreens,Tagline,HowItWorks}.jsx`
- Modify: `frontend/src/app/page.js`

**Consumes:** `SCREENSHOTS`, `STEPS`, `PhonePlaceholder`.

- [ ] **Step 1:** `AppScreens`: a row with its own `overflow-x-auto` and scroll snap; cards keep the ratio 1290 / 2796. With `image: null`, draw a `gradient-card` with title, text and a blank screen area. With an image, the image is the whole card (Kent's export includes its own caption) and `title` is the alt text.
- [ ] **Step 2:** `Tagline` (`"use client"`): each word's opacity follows scroll, from 0.3 to 1 in reading order (`useScroll` and `useTransform`). `useReducedMotion()` gives full opacity. The last word must reach 1 while the section is still on screen.
- [ ] **Step 3:** `HowItWorks`: `id="how-it-works"`, four rows from `STEPS`, phone side alternating at `lg`, text first on phones.
- [ ] **Step 4:** Check in the browser at 390 px and 1440 px.

### Task 4: Two sides, recognition, FAQ, closing

**Files:**
- Create: `frontend/src/components/landing/{Sides,Recognition,Faq,ClosingCard}.jsx`
- Modify: `frontend/src/app/page.js`

**Consumes:** `SIDES`, `FAQ`, `IMAGES`, both placeholders.

- [ ] **Step 1:** `Sides` (`"use client"`): two tab buttons with `role="tab"` and `aria-selected`, residents first. It selects a tab from the URL hash on load and on `hashchange`: `#for-residents` or `#for-barangay`. Both ids exist as anchors so the nav links scroll there.
- [ ] **Step 2:** `Recognition`: heading, text, one phone.
- [ ] **Step 3:** `Faq`: `id="faq"`, the seven questions, all answers visible, as in Figma.
- [ ] **Step 4:** `ClosingCard`: `gradient-card`, `public/brand/ecoaid-icon.svg`, "Your next bottle counts", white Create your account button to `/signup`.
- [ ] **Step 5:** Add `scroll-margin-top` on every anchor target, and smooth scrolling with `motion-safe:` only.
- [ ] **Step 6:** Scroll reveals on the sections (`whileInView`, `once: true`), per the skill. None on the hero.

### Task 5: Check everything

- [ ] **Step 1:** `npm run build` passes. `npm run lint` shows no errors beyond those already on `main`.
- [ ] **Step 2:** Playwright script against `:3000`, each line an assertion:
  - signed out `/` stays on `/`; `/home` goes to `/login`
  - `/` with `resident_token=bad` stays on `/`
  - after signing in as the demo resident, `/` goes to `/home` (log in through the UI with the seeded dev account from `backend/prisma/seed.js`)
  - every nav, button and footer link reaches the target in the spec; `/#for-barangay` shows the barangay tab
  - at 390, 768 and 1440 px, `document.documentElement.scrollWidth <= innerWidth`
  - with `colorScheme: "dark"`, `/` has a light background and `/login` has a dark one
  - with `reducedMotion: "reduce"`, the tagline words have opacity 1
  - the page text contains no `{{` and no `Beddeng`
- [ ] **Step 3:** Screenshot at 390 and 1440 px and compare with Figma `17:2`.
- [ ] **Step 4:** Tell Kent what was not checked: a real phone, the production site.
