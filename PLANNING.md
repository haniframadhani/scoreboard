# PLANNING.md

## Goal
Let a quiz host manage teams and scores on one page while the audience watches a lively, live-updating scoreboard on another page (for example on a projector).

## Usage context (local only)
- The app is never hosted or deployed. It runs on one computer and needs no internet during the show.
- The operator uses one browser window on that computer.
- The audience page is opened in a second window of the same browser and either (a) moved to a second monitor or projector facing the stage, or (b) screen-shared (Zoom, Meet, OBS) from that computer.
- Run it for the show with a production build served locally (`npm run build`, then `npm run preview`), or the dev server. Pin the port in the Vite config with `strictPort` so the URL never changes. Document the exact URL in the README.
- Fonts and all assets are bundled in the repo (for example font files or `@fontsource` packages, with a system-font fallback stack). No requests to external hosts.

## Constraints
- Frontend only. React.
- Maximum 4 teams/people per show. Define `MAX_TEAMS = 4` once in the store module and use it everywhere.
- Stack is fixed (scaffolded with `create-vite`): React + TypeScript with React Compiler, Oxlint, Vite DevTools. See "Stack" below.
- Real-time sync between the operator page and the audience page with no server.
- Primary colors `#f47920` and `#1268b3` are equal. Background `#fff`. Colorful party accents. See `design.md`.

## Stack
- Vite + React, TypeScript variant, React Compiler enabled.
- Oxlint for linting.
- Vite DevTools for debugging in development only.
- Source files use `.ts` and `.tsx`.
- Tailwind CSS is the base styling method, installed via the official Vite plugin. No plain CSS rules, no CSS modules, no styled-components. All styling is utility classes. The design tokens from `DESIGN.md` live in one `@theme` block in `src/styles.css`, so utilities like `bg-orange` map to the hex values; nothing hard-codes hex inside components. A `style={}` attribute is allowed only for runtime-computed values Tailwind cannot express (for example a measured pixel size).
- UI component libraries are allowed on top of Tailwind when a component is genuinely needed: shadcn/ui, Material UI, React Bits and similar. Add one only when it saves real work; do not pull a library in for a button that a few utilities already cover. Record the addition in the decisions log. During the show the app must stay fully offline, so a library's fonts, icons or assets have to ship in the bundle.
- Suggested structure: `src/store.ts`, `src/App.tsx` (hash routing), `src/pages/Operator.tsx`, `src/pages/Display.tsx`, `src/styles.css` (Tailwind entry: `@import "tailwindcss"` plus `@theme`).

## Sync approach
Store the whole state as JSON in `localStorage` under one key (for example `quiz-scoreboard:v1`).
- Every state change writes to `localStorage` and also posts a message on a `BroadcastChannel` with the same name.
- Every page listens to the `storage` event and to the channel message, then re-reads the state and re-renders.
- On load, each page reads the saved state, so a refresh keeps the scores.

Known limits (state these in the README):
- Works between windows of the same browser profile on the same computer. That is exactly the intended setup, so this is not a problem for this project.
- Both windows must use the exact same origin. `http://localhost:4173` and `http://127.0.0.1:4173` are different origins and will NOT sync. Always open the audience page from the operator page's "Open audience page" button, which keeps the origin identical.
- Use normal windows of one browser profile. Avoid mixing a normal window with a private/incognito window, or two different browsers.
- Does not work across different devices. Not needed: other people watch through the projector or screen share, not their own devices.
- Two operator tabs editing at once: last write wins. Use one operator tab.
- Clearing browser site data erases the scores.

Non-goals: hosting, accounts, a backend, and syncing across devices.

## Routes
Use hash routing, implemented by hand (no router library):
- `#/` : simple home page with two links (operator, audience)
- `#/operator` : operator page
- `#/display` : audience page

## Data model
```ts
export type Team = { id: string; name: string; score: number } // score is an integer, may be negative
export type State = {
  title: string                  // default: "Quiz Show"
  teams: Team[]                  // stored in creation order
  sortByRank: boolean            // audience grid sorted high score first; default false
}
```
New teams start at score 0 and are appended to the end of `teams`. The stored `teams` order is never changed by ranking. Rank is computed from a sorted copy and shown as a badge on each card. `sortByRank` only changes the order the audience grid draws; each card keeps its creation-order colour.

## Store interface (single module)
Actions: `setTitle(title)`, `setSortByRank(enabled)`, `addTeam(name)` (ignore empty/whitespace names and ignore the call when `MAX_TEAMS` is already reached), `removeTeam(id)`, `renameTeam(id, name)`, `addScore(id, delta)`, `resetScores()`, `undoLastScore()`, `clearAll()`, `importState(value)` (validates through the same type guard and returns false when the shape is wrong).
Hooks: `useScoreboard()` returns the current state and re-renders on any change, local or from another tab. `useCanUndo()` reports whether a score change can be undone. Both use `useSyncExternalStore`.
Undo history lives in memory for the tab that made the change: it covers `addScore` and `resetScores`, is capped at 50 steps, and is cleared by a change from another tab, `removeTeam`, `clearAll` and `importState`.
Handle corrupted, missing or wrongly shaped saved JSON by falling back to the default state (use a type guard, since `JSON.parse` returns untyped data). Missing `sortByRank` (state saved before Phase 3) means `false`, so old state still loads.
`useSyncExternalStore` snapshots must be stable: return the same object reference until the state actually changes, otherwise React re-renders in a loop.
Use `crypto.randomUUID()` for team ids.

## Operator page requirements
- Edit show title.
- Toggle "Sort audience grid by rank" (default off; synced to the audience page).
- Add a team/person by name (Enter key submits). When 4 teams exist, disable the form and show "Maximum of 4 teams reached".
- Per team: editable name, current score, quick buttons -10, -5, -1, +1, +5, +10, a custom amount input with Add and Subtract, and Remove.
- Footer: Undo last score change (disabled when there is nothing to undo), Reset scores, Clear all teams.
- Export the scoreboard as JSON and import it back; import asks for confirmation and rejects malformed files without changing anything.
- Keyboard shortcuts: `Ctrl`/`Cmd`+`Z` undo, `Alt`+`N` focus the add-team field.
- Button to open the audience page in a separate window using `window.open` with a fixed window name, so clicking it again reuses the same window instead of opening more.
- Empty state telling the host to add the first team.
- Usable on a laptop and on a phone.

## Audience page requirements
- Show the title and a grid of score cards, one card per team (max 4). Not a list.
- Card positions stay fixed (creation order) so teams keep the same spot and color during the show. Rank is shown as a badge on each card. When the host turns on rank sorting, cards animate to their new slots but keep their creation-order colour.
- Grid by team count: 1 team = one large centered card, 2 = two columns, 3 = three columns, 4 = 2x2. On a narrow portrait screen, stack in one column.
- The card(s) with the highest score are marked as leader (accent border, crown or "1" badge, larger score). If all scores are tied, including all 0, mark none as leader.
- Teams with equal scores share the same rank number (1, 1, 3).
- Large type, high contrast, no controls. The whole grid fits one screen without scrolling.
- Brief highlight when a team's score goes up and a different one when it goes down, so the audience notices changes.
- Confetti burst and a short chime when the leader changes. Silent and still when nothing about the leader changes. No burst under `prefers-reduced-motion`.
- Empty state: "Waiting for the teams..."
- Handles long names (wrap, do not overflow).
- Fullscreen: pressing `F` (or double-clicking the page) toggles fullscreen. No visible fullscreen button.
- Hide the mouse cursor after about 2 seconds without movement.
- Keep the screen awake while the page is open (Screen Wake Lock API where supported, ignore silently where not).
- Designed for 16:9 first; must still fit without scrolling on 16:10 and 4:3.

## Milestones
1. Project setup, store, sync, routing.
2. Operator page fully working.
3. Audience page fully working (card grid).
4. Styling and show feel per `design.md`.
5. Optional extras from `tasks.md`.

## Decisions log
(Agents: add entries here, newest last.)

- 2026-12-07: The docs keep their uppercase names (`PLANNING.md`, `TASKS.md`, `DESIGN.md`), so `opencode.json` lists them that way in `instructions` and `AGENTS.md` links to them in uppercase. An earlier entry here said they were renamed to lowercase; that was reverted, and the names above are the current ones.
- 2026-12-07: Tooling uses JavaScript Playwright only (the Playwright MCP, plus `npx playwright` for scripts). Python Playwright is not installed and is not needed. The Playwright MCP is started through `scripts/playwright-mcp.sh`, which points it at the Chromium build from `npx playwright install chromium`, because the MCP defaults to the Google Chrome channel and stable Chrome is not installed on this machine. A distrobox container with Playwright is the fallback if a browser cannot start.
- 2026-12-07: All seven `antislop` skills are installed project-level under `.opencode/skills/`. `antislop-human` was ported from Python to Node.js (`contrast-check.mjs`, `contrast-mcp.mjs`), verified byte-identical to the original on sample pairs and on `--selftest`. `antislop-pixel` cannot be ported easily (3,500 lines using Pillow, numpy, scipy and Playwright), so it keeps Python and its dependencies live in a repo venv at `.venv/` (gitignored), run as `.venv/bin/python`. No Python package is installed globally. The venv exists only for that skill; the app and its tests stay JavaScript.
- 2026-12-07: Added Husky 9 as a dev dependency (requested) to gate commits on the existing definition of done. The repo had no `.git` directory, so it was initialized with `git init -b main`; no commit was made. `.husky/pre-commit` runs `npm run lint` then `npm run build` under `set -e`, so a failure blocks the commit. `prepare: husky` keeps the hook installed after `npm install` / `bun install`. Runtime dependencies are unchanged.
- 2026-12-07: Commit messages follow Conventional Commits 1.0.0 (requested). Enforced by a second Husky hook, `.husky/commit-msg`, so it runs after `pre-commit` and blocks the commit before it is written. Validation is a zero-dependency Node script (`scripts/commit-msg.mjs`) instead of `commitlint` + `@commitlint/config-conventional`, to keep the dependency list minimal. It checks the header shape `<type>[(scope)][!]: <description>`, exactly one space after the colon, a non-empty description and scope, the blank line before the body, and an uppercase `BREAKING CHANGE:` / `BREAKING-CHANGE:` footer token; it warns (does not block) on an uppercase type and on a header over 100 characters. Git's generated `Merge ...` and `Revert "..."` messages pass unchanged. Verified with 10 valid and 11 invalid fixtures, and with a real `git commit` whose message was rejected: the commit was not created.
- 2026-12-07: Setup phase done. Fonts are bundled as `@fontsource/baloo-2` and `@fontsource/nunito` (latin subsets: Nunito 400/700, Baloo 2 700/800), imported from `src/main.tsx` and emitted into `dist/assets` by Vite, so no font CDN is involved. This adds two runtime dependencies beyond react; rule 2 in `AGENTS.md` requires recording it, and `@fontsource` is the cheapest way to meet the "fonts in the repo, offline" rule. Ports are pinned at 5173 (dev) and 4173 (preview) with `strictPort: true`, so a busy port fails the start instead of silently changing the origin and breaking sync. Routing is `useSyncExternalStore` over `hashchange` in `src/App.tsx`, with placeholder page components in `src/pages/` until the store and pages land.
- 2026-12-07: Tailwind CSS is now the required styling method (requested change of mind). It replaces the earlier plan of "plain CSS, Tailwind later in Phase 3". It was installed the same day: `tailwindcss@4.3.5` + `@tailwindcss/vite@4.3.5` as dev dependencies, registered in `vite.config.ts`, `src/styles.css` reduced to `@import "tailwindcss"` plus one `@theme` block with the `DESIGN.md` tokens, and all placeholder markup rewritten as utility classes. Rules: utility classes only, no plain CSS rules, no CSS modules, no styled-components; tokens from `DESIGN.md` go in the single `@theme` block; `style={}` only for runtime-computed values. Tailwind builds into the same bundled CSS file, so the offline rule is unaffected.
- 2026-12-07: Store and sync done in `src/store.ts`. One module-level state object, `useSyncExternalStore` for reads, `localStorage` under `quiz-scoreboard:v1` plus a `BroadcastChannel` with the same name for the wake-up signal, and a `storage` listener for the same-origin path. Snapshots are stable: a refresh that produces the same JSON keeps the old object reference, so React does not loop. Data read back is validated by a type guard (`isState` / `isTeam`), and a malformed payload is ignored on refresh instead of resetting a live show to the default state. Non-trivial logic has one runnable check: `scripts/store-check.mjs` (Node's own assert, no framework), which covers corrupt JSON, the guard, snapshot stability, `MAX_TEAMS`, integer scores, blank-name rejection and the storage-event path; the BroadcastChannel path was checked by hand with two browser tabs. Scores accept any finite number and truncate to an integer. `clearAll()` keeps the show title and empties the teams; the task wording is "Clear all teams", so that is the reading used.
- 2026-12-07: UI component libraries are allowed (clarified by the same request). shadcn/ui, Material UI, React Bits and similar may be used on top of Tailwind when a component is genuinely needed; the "no plain CSS" rule still stands for hand-written styles. They are not installed now and nothing is added speculatively: a few Tailwind utilities beat a library for a button or a grid, and each addition has to be recorded here. Anything a library pulls from a remote host must be bundled instead, because the app must run with no network during the show.
- 2026-12-07: Phase 2 styling done. Design read: a TV game show scoreboard for a live audience, dial ENERGY 3 / RHYTHM 2 / MOTION 2. Palette and fonts stay in the one `@theme` block in `src/styles.css`; Phase 2 added `--orange-deep` (`#b8560f`) because orange `#f47920` on white is only 2.76:1, below the 3:1 large-text floor, and DESIGN.md wants the leader score in orange. White on orange, green, yellow and cyan fails AA too, so those fills use ink text; white text is only used on blue, purple and pink, which pass. Team badges use yellow, pink, purple and cyan in creation order, with the text colour chosen per badge by the same check. Score feedback is a `score-up` pop (green tint, 0.9 s) and a `score-down` shake (coral, 0.5 s) declared as `--animate-*` entries in `@theme`, each card carries `motion-reduce:animate-none`, and the animations read `prefers-reduced-motion` correctly (checked with Playwright `emulateMedia`). Change detection for the flash uses the React "adjust state during render from the previous snapshot" pattern instead of a `setState` inside `useEffect`, because Oxlint flags that as `react(set-state-in-effect)`; no `useMemo`/`useCallback`/`memo` was added. Fullscreen (`F` or double click), the 2 s idle cursor hide and the Wake Lock are plain `useEffect` listeners; the wake lock is feature-detected and fails silently. The audience grid fits 16:9, 16:10, 4:3, 1080p and 4K with `document.scrollHeight === innerHeight`, and the operator page has no horizontal overflow at 390 px wide with 44 px buttons and a visible 2 px blue focus outline on every control.
- 2026-12-08: Phase 3, rank sorting. `sortByRank` is part of the shared `State`, so the operator toggle reaches the audience window through the same `localStorage` + `BroadcastChannel` path and survives a reload; it defaults to `false` and is optional when reading saved JSON, so state saved before this change still loads. The stored `teams` order never changes, so accent colours and ranks stay tied to creation order. Reordering is a FLIP animation (measure, `element.animate` from the old position, 520 ms) on a wrapper around each card; the wrapper exists so the score-flash remount of the inner article does not cancel a move. The animation is skipped when `prefers-reduced-motion: reduce` matches. No new dependencies.
- 2026-12-08: Phase 3, undo and operator shortcuts. `addScore` and `resetScores` push the previous scores onto a module-level stack in `src/store.ts` (max 50 steps), and `undoLastScore()` restores them. The history is per tab and in memory only: a remote change, `removeTeam`, `clearAll` and `importState` clear it, because restoring a removed team or another tab's scores is not possible. `useCanUndo()` uses the same `useSyncExternalStore` subscription as `useScoreboard()` so the button's disabled state follows the stack. Shortcuts are `Ctrl`/`Cmd`+`Z` (ignored while a text field has focus so the browser's native undo still works there) and `Alt`+`N` to focus the add-team field; both are listed in a hint line and exposed with `aria-keyshortcuts`. No `useMemo`/`useCallback`/`memo`.
- 2026-12-08: Phase 3, leader celebration. A leader change (the set of leading team ids changes and the new set is non-empty, after at least one score change) triggers a 48-piece confetti burst and a short chime. The burst is fixed-position, uses the accent tokens, and is hidden under `prefers-reduced-motion`; the chime still plays because sound is not motion. The sound is a bundled `public/sounds/leader-change.wav` (1.25 s, mono 22.05 kHz, 55 KB) generated by `scripts/make-chime.mjs`; the page builds the `Audio` object lazily from `import.meta.env.BASE_URL`, preloads it, unlocks it on the first pointer or key gesture and catches play failures. Browsers may keep it silent until the audience window itself has had a gesture, so pressing `F` once on the display is the reliable way to arm the sound. No remote asset and no new dependency.
- 2026-12-08: Phase 3, export and import. Export builds a `Blob` from the current state and downloads `quiz-scoreboard-YYYY-MM-DD.json`; there is no network request. Import reads the chosen file with `File.text()`, uses `importState()` so the file goes through the same type guard as `localStorage` (valid ids, names, integer scores, at most `MAX_TEAMS`, `sortByRank` optional), asks for confirmation first, and reports success or "That file is not a valid scoreboard. Nothing was changed." The page never touches `localStorage` or `BroadcastChannel` directly. The store check now also covers the sort flag, undo, history clearing and accepted and rejected imports; all five Phase 3 items were verified in Playwright with two tabs of the dev server.
- 2026-12-09: Visual redesign to the two mockups in `public/design_audience_page.png` and `public/design_operator_page.png` (requested). The pages were measured from the PNGs (colors, boxes, type sizes) and rebuilt in Tailwind utilities; no dependency changed and no asset left the repo. New tokens `--orange-tint` (`#ffede5`), `--blue-tint` (`#eaf1ff`), `--surface` (`#f6f8fa`) and `--muted` (`#475569`) live in the single `@theme` block and are documented in `DESIGN.md`; team badge text keeps ink on yellow and cyan, white on pink and purple, per the contrast rules. Audience page: eight rounded confetti bars, blue title, 2×2 cards with a 1vmin accent top edge, colored rank circle (or a yellow trophy "1st · LEADER" pill for the leader), orange-tinted leader card and scores scaled with `vmin` (12.5vmin for four teams). Operator page: orange/blue split bar, "Operator" plus a "N / 4 teams active" pill, header Undo and Open buttons, a 384px sidebar (title + sort toggle, add team, show data) and compact two-column team cards (rank circle, name, score chip, six presets, custom amount). Behaviour is unchanged: the store API, live sync, undo, rank sorting, export/import, confirmations, shortcuts, fullscreen, cursor hide, wake lock, confetti/chime and reduced-motion handling all still run through the same code paths. Verified in Playwright with an operator and a display tab: rename (typed + Enter), remove, reset, clear all, 5th-team block, tie ranks (`1, 1, 3, 3`) with no leader when all scores match, reload persistence, rank sorting with four FLIP animations of 520 ms, export JSON, valid and invalid import, `Alt+N` and `Ctrl+Z`; no console errors; no scrolling on the audience page at 1920×1080, 3840×2160, 1680×1050, 1366×768 and 1024×768, and no horizontal overflow on the operator page at 390, 768, 1280 and 1920 wide with 44px buttons.
- 2026-12-09: Hand-written SVG icons replaced with AnimateIcons (requested): `@animateicons/react@0.13.1` is a new runtime dependency, added by the user. It bundles its `motion` runtime inside its own chunks, so no second package was added, and icons are imported per file (`@animateicons/react/lucide/undo-icon`, `monitor-icon`, `trash-2-icon`, `trophy-icon`) so only the four used icons ship. `useIconHover` is attached to the operator buttons so the undo, open-audience and remove icons animate while the button is hovered and stop when the pointer leaves; the remove icon therefore never animates on its own. The leader trophy has no hover trigger: AnimateIcons only exposes one-shot `startAnimation()` (no repeat option), so `LeaderTrophy` re-triggers the 0.8s animation every 800ms while the card is rendered, which reads as a continuous loop. The library checks `useReducedMotion` itself, so the loop and every hover animation stay still under `prefers-reduced-motion` (verified with Playwright `emulateMedia`). The trophy is now the stroke-based Lucide shape instead of the previous filled glyph, and the leader pill measures 144x32 instead of 155x36 at 1080p; `DESIGN.md`'s motion section notes the loop. No remote asset, no network at runtime.
