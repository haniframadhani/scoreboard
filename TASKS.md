# TASKS.md

Work top to bottom. Do not start Phase 2 until Phase 1 is verified.

## Phase 1: Make it work (priority)
### Setup
- [x] Confirm the scaffold runs (`npm install`, dev server starts, Vite DevTools opens) and the lint script runs
- [x] Remove the template demo content (default counter, logos, demo CSS)
- [x] Write `README.md` (how to run, how to lint, sync limits from `planning.md`)
- [x] Hash routing for `#/`, `#/operator`, `#/display`
- [x] Pin the dev and preview ports in the Vite config (`strictPort`) and write the exact URLs in the README
- [x] Bundle fonts locally (no external font or CDN requests); confirm the app works with the network disabled
- [x] Install Tailwind CSS (the only styling method from here on): `tailwindcss` + the Vite plugin, `src/styles.css` becomes the Tailwind entry with `@import "tailwindcss"` and the `@theme` tokens. Until this is done the placeholder styles in `src/styles.css` are plain CSS and must not be extended.
  - Tailwind CSS 4.3.5 installed as a dev dependency with `@tailwindcss/vite`, registered in `vite.config.ts`, tokens in the `@theme` block, placeholder plain-CSS rules replaced by utility classes. Verified in the production build: correct fonts, zero external requests, no console errors.

### Store and sync
- [x] `src/store.ts` with the typed state, actions and `useScoreboard()` hook from `planning.md`
- [x] Persist to `localStorage`; load on start; type guard with safe fallback on bad JSON
- [x] Sync through `storage` event and `BroadcastChannel`
  - Covered by `scripts/store-check.mjs` (`node scripts/store-check.mjs`): corrupt JSON, type guard, snapshot stability, `MAX_TEAMS`, integer scores, and a `storage`-event update. The `BroadcastChannel` path was checked in the browser with two tabs of the dev server.

### Operator page
- [x] Show title input
- [x] Add team form (Enter to submit, ignore empty names)
- [x] Enforce `MAX_TEAMS = 4` in the store and disable the form with a message at 4 teams
- [x] Team row: editable name, score, preset buttons (-10, -5, -1, +1, +5, +10)
- [x] Custom amount with Add and Subtract
- [x] Remove team with confirmation
- [x] Reset scores and Clear all teams with confirmation
- [x] Button to open the audience page in a named separate window (`window.open`, reused on repeat clicks)
- [x] Empty state

### Audience page
- [x] Title and a grid of cards (1 to 4 teams), fixed positions in creation order
- [x] Grid columns by team count (1, 2, 3 columns; 2x2 for 4)
- [x] Rank badge on each card; tied scores share a rank
- [x] Leader marker on the highest score (none when all tied)
- [x] Empty state
- [x] Plain, readable layout (styling comes later)

### Verification (manual)
- [x] Open `#/operator` and `#/display` in two tabs of the same browser
- [x] Add a team: appears on the audience tab without refresh
- [x] Change score up and down: audience ranking updates
- [x] Rename, remove, reset, clear: audience updates each time
- [x] Refresh both tabs: data is still there
- [x] Two teams with the same score show the same rank
- [x] Adding a 5th team is blocked on the operator page
- [x] Grid looks right with 1, 2, 3 and 4 teams
- [x] `npm run build` passes (no type errors), lint passes, no console errors
- [x] No manual `useMemo`/`useCallback`/`React.memo` added without a reason (React Compiler handles it)
  - Verified in Playwright with two tabs (operator + display) on the dev server: add, ±score, rename, remove, reset, clear all propagated without refresh; both tabs kept state after reload; tie showed `1, 1` with no leader; the 5th-name input was disabled with "Maximum of 4 teams reached"; grid gave 1/2/3 columns and 2×2 for four with no scrolling; build and Oxlint clean, no console errors on either page. The two HMR-stale console errors seen mid-run (`ranks is not defined`, `rankMap is not defined`) came from an earlier edit and were gone after a reload.

## Phase 2: Styling and show feel
Follow `design.md`.
- [x] CSS variables for palette and fonts
- [x] Operator page styling (orange and blue balanced)
- [x] Audience page: large score cards, leader emphasis, colorful rank badges
- [x] Score up/down highlight animation; respect `prefers-reduced-motion`
- [x] Accent confetti strip or similar party detail
- [x] Audience page: `F` key / double-click toggles fullscreen
- [x] Audience page: hide cursor after about 2 seconds idle
- [x] Audience page: keep screen awake (Wake Lock, fail silently)
- [x] Check 16:9, 16:10 and 4:3 with no scrolling
- [ ] Rehearsal on the real setup: audience window on the second monitor or projector, and once through a screen share
  - Not run: needs the show laptop and its projector or monitor. Do it before the first real show.
- [x] Responsive check: phone for operator, 1080p and 4K for audience (grid fits without scrolling)
- [x] Visible keyboard focus on all operator controls
- [x] Contrast check for text on orange, blue and accent colors
  - Done in Playwright: palette and fonts live in `@theme`; operator styled; audience cards, leader and badges styled; `score-up`/`score-down` fire and turn off under `prefers-reduced-motion: reduce`; confetti strip present; `F` and double click toggle fullscreen; cursor hides after 2.4 s idle; `navigator.wakeLock` exists and is feature-detected. No scrolling at 1920×1080, 1680×1050, 1024×768, 1366×768 and 3840×2160; operator has no horizontal overflow at 390×844 with 44 px buttons. Every operator control shows a 2 px solid blue focus outline. Contrast checked with `antislop-human/contrast-check.mjs`: ink on orange 5.67, ink on green 6.17, ink on coral 5.22, white on blue 5.74, white on purple 5.87, white on pink 4.50, ink on yellow 10.35, ink on cyan 7.30, `orange-deep` on white 4.80.

## Phase 3: Optional extras
- [ ] Option to sort the grid by rank, with animated card movement
- [ ] Undo last score change
- [ ] Confetti burst or sound when the leader changes
- [ ] Export and import scores as JSON
- [ ] Keyboard shortcuts for the operator