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
- [x] Option to sort the grid by rank, with animated card movement
  - "Sort audience grid by rank" checkbox on the operator page, off by default and stored as `sortByRank` in the shared state. Cards keep their creation-order accent color and animate to their new slots with a FLIP animation (Web Animations API, skipped under `prefers-reduced-motion`). Verified with Playwright: order changed to score order, both moved cards reported running animations, setting survived a reload.
- [x] Undo last score change
  - Undo button on the operator page plus `Ctrl`/`Cmd`+`Z`. Covers `addScore` and `resetScores`; history is per tab and in memory, and is cleared by a remote change, a removed team, clear all and import. Ctrl+Z is left to the browser while typing in a text field. Verified with Playwright: +10 then Ctrl+Z returned 0, the button enabled and disabled with history, and undoing Reset restored the old scores.
- [x] Confetti burst or sound when the leader changes
  - 48-piece confetti burst plus a bundled chime (`public/sounds/leader-change.wav`, generated by `scripts/make-chime.mjs`). Fires only when the leading team set changes; no burst for a trailing score change or when the leader keeps the lead. The burst is hidden under `prefers-reduced-motion` (verified: `display: none`, 0 running animations). The chime may stay silent until the audience window has had a click or keypress, because browsers block autoplay.
- [x] Export and import scores as JSON
  - Export downloads `quiz-scoreboard-YYYY-MM-DD.json`. Import asks for confirmation, runs the file through the same type guard as `localStorage`, and reports success or "That file is not a valid scoreboard. Nothing was changed." Verified both paths in Playwright, including a bad file that left the state untouched.
- [x] Keyboard shortcuts for the operator
  - `Ctrl`/`Cmd`+`Z` undo, `Alt`+`N` focus the add-team field; both shown in a hint line and on `aria-keyshortcuts`. Verified `Alt`+`N` focuses the name input.

## Phase 4: End the show
- [x] "End show" button on the operator page, with a confirmation, that reveals the winner on the audience page
  - Header button between Undo and Open audience. Disabled with the hint "A single leader is needed to end the show" while the top score is tied, so a tie can never reach the screen. A solo team counts as a clear winner. While the winner is up the button reads "Back to scoreboard" and the page shows a banner explaining that score edits stay backstage.
- [x] Full-screen winner takeover on the audience page
  - Keeps the confetti strip and show title, then centers a yellow WINNER pill with the looping trophy, the winner's name and the final score in `--orange-deep`. The winning result is a frozen snapshot: score edits behind it do not change the stage until Back to scoreboard.
- [x] Confetti explosions and `public/sounds/confetti.mp3` when the winner is revealed
  - Five `canvas-confetti` bursts, 500 ms apart, 150 particles with `spread: 360` from a random origin, plus a 0.5s panel pop. The bundled mp3 restarts on each burst at volume 0.6 and stops on Back to scoreboard. Under `prefers-reduced-motion` no canvas is created and the pop is disabled, but one sound still plays.
  - Verified in Playwright with the operator and display tabs: burst screenshots show the explosions, five unmuted mp3 plays after the gesture unlock, 0 canvases under reduced motion, Back removes the canvas and restores the four-card grid, confirmation text, tie blocking, winner survives a reload, frozen score while a backstage edit happens, long-name wrapping with no overflow, no scrolling at 1920×1080, 1366×768, 1024×768 and 3840×2160, no horizontal overflow on the operator page at 390px with 44px buttons, and no console errors. `npm run build`, `npm run lint` and `node scripts/store-check.mjs` pass.
