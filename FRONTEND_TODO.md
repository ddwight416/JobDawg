# Functional UI — Frontend Checklist (40 pts)

App lives in `jobdawg/`. Run with `cd jobdawg && npm install && npm run dev` → http://localhost:3000

## Client routes

| Route | Page | Owner | Status |
|---|---|---|---|
| `/` | Splash page | Aiden | Done |
| `/login` | Log in | Aiden | Done (simulated) |
| `/signup` | Sign up | Aiden | Done (simulated) |
| `/opportunities` | List of item components | _teammate_ | TODO |
| `/tracker/add` | Add item form | _teammate_ | TODO |
| `/tracker` | Authenticated view | _teammate_ | TODO |

The navbar already links to `/opportunities`, `/tracker`, and `/tracker/add`. They 404 until those pages are created.

---

## Done (splash_page branch)

### Overall checks
- [x] App Router file-based routes (`src/app/.../page.js`) (3 pts)
- [x] `Link` + `useRouter()` for navigation (2 pts)
- [x] `Image` component for images (logo, background) (2 pts)
- [x] Tailwind styling, brand colors in `globals.css` (`bg-dawg`, `text-dawg`, `bg-cream`) (3 pts)
- [x] Navbar on every page with logo + name, shows **Log in / Sign up** or **Sign Out** (3 pts)

### Splash page — `/` (5 pts)
- [x] Background image (UGA Arch), logo, app name, description, Get Started button
- [x] Responsive (hamburger menu on phones)

### Login / Signup — `/login`, `/signup`
- [x] Forms with state, `onChange`, `onSubmit` + `preventDefault`, inputs cleared
- [x] Submitting sets `isLoggedIn = true` (`src/components/AuthContext.js`)

---

## TODO — remaining frontend requirements

### List of item components — `/opportunities` (5 pts)
- [ ] Create `src/app/opportunities/page.js`
- [ ] Dummy array or JSON file with **at least 3** opportunities (e.g. `src/data/opportunities.json`)
- [ ] `ItemCard` component in `src/components/` with an **image** and **title/text** (use `<Image>`)
- [ ] Render cards with `.map()` (remember the `key` prop)

### Add item form — `/tracker/add` (7 pts)
- [ ] Create `src/app/tracker/add/page.js` (client component: `"use client"`)
- [ ] `useState` for the new item
- [ ] `onChange` on every input updates state from `e.target.value`
- [ ] `onSubmit` calls `e.preventDefault()` and `console.log`s the item
- [ ] Clear the inputs after submit
- [ ] Follow the mockup in `images/form-view.png`

### Authenticated view — `/tracker` (3 pts)
- [ ] Create `src/app/tracker/page.js`
- [ ] Use `const { isLoggedIn } = useAuth();` from `@/components/AuthContext`
- [ ] Logged in: show the user's items + an **Add opportunity** button linking to `/tracker/add`
- [ ] Logged out: show a message with a link to `/login`
- [ ] Follow the mockup in `images/Desktop - Signed In.png`

### Styling & responsiveness (8 pts)
- [ ] All new pages use Tailwind + brand colors so they match the splash
- [ ] Check every page at phone, tablet, and desktop widths
- [ ] Use `<Image>` for every image (no plain `<img>`)

---

## Submission (5 pts) — ONE per group
- [ ] Zip of `jobdawg/src` only (**no** `node_modules`)
- [ ] PDF with: app title (JobDawg), class section (AM), group name (NBA Predictors), members, list of client routes (table above)
- [ ] Video showing: each client route by URL, submitting the add item form (console log), navbar switching Log in ↔ Sign Out, resizing to different device widths
