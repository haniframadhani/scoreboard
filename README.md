# Quiz Show Scoreboard

A scoreboard for a live quiz show that runs on one laptop with no server. The host changes scores on an operator page, the audience watches a read-only grid on a projector or screen share, and both windows stay in sync inside the same browser.

> **Status: Phases 1, 2 and 3 done, plus the end-show winner reveal.** Store, sync, operator page and audience page work, the Phase 2 styling from [`DESIGN.md`](DESIGN.md) is in, the Phase 3 extras (rank sorting, undo, leader celebration, JSON export/import, operator shortcuts) are done, and the host can now end the show on a full-screen winner screen with repeated confetti explosions and sound. The one open item is the rehearsal on the real projector or monitor setup, which needs the show hardware.

## Contents

- [What the app does](#what-the-app-does)
- [Requirements](#requirements)
- [Install and run](#install-and-run)
- [Running a show](#running-a-show)
- [Routes](#routes)
- [How the sync works](#how-the-sync-works)
- [Sync limits](#sync-limits)
- [Scripts](#scripts)
- [Project layout](#project-layout)
- [Documentation map](#documentation-map)
- [Commit rules and git hooks](#commit-rules-and-git-hooks)
- [Styling](#styling)
- [Offline and local only](#offline-and-local-only)
- [Agent tooling (MCP and skills)](#agent-tooling-mcp-and-skills)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

## What the app does

Two pages, one state.

| Page | Route | What it does |
|---|---|---|
| Operator | `#/operator` | Edit the show title, add and rename up to 4 teams or people, change scores, undo a score change, sort the audience grid by rank, export or import JSON, remove a team, reset scores, clear everything, and end the show on the winner screen. Opens the audience window. |
| Audience | `#/display` | Big read-only grid of score cards with ranks and a leader marker, confetti and a chime when the lead changes, and a full-screen winner takeover with repeated confetti explosions and sound at the end. No buttons, inputs or links. |

**Operator page**

- Show title input.
- "Sort audience grid by rank" checkbox, off by default; the audience cards animate to their new slots when it is on.
- Add a team by name, Enter submits, empty names ignored.
- At 4 teams the add form is disabled and shows "Maximum of 4 teams reached".
- Per team: editable name, score, buttons for -10, -5, -1, +1, +5, +10, a custom amount with Add and Subtract, and Remove.
- Footer actions: Undo last score change, Reset scores, Clear all teams.
- Remove, reset, clear and import ask for confirmation.
- Export the scoreboard as a JSON file and import it back; malformed files are rejected without touching the current scores.
- Keyboard shortcuts: `Ctrl`/`Cmd`+`Z` undo, `Alt`+`N` focus the add-team field.
- "End show" asks for confirmation and reveals the winner on the audience page. It is disabled until one team has the highest score (a tie at the top blocks it). The button turns into "Back to scoreboard", which returns the audience window to the grid without changing any scores.
- "Open audience page" opens the audience window with `window.open` and a fixed window name, so clicking it again reuses that window instead of opening another.
- Empty state tells the host to add the first team.

**Audience page**

- Title plus a grid of score cards, one per team, maximum 4.
- Grid shape by team count: 1 team gets one large centered card, 2 get two columns, 3 get three columns, 4 get a 2x2 grid. A narrow portrait screen stacks them in one column.
- Cards keep their creation order and their accent colour for the whole show, so a team never moves unless the host turns on rank sorting.
- Rank badge on each card; tied scores share a rank (1, 1, 3).
- The highest score is marked as leader: accent border, crown or "1" badge, larger score. If every score is tied, including all zeros, no card is marked.
- Score going up gives a brief green pop, score going down gives a short shake, so the room notices the change.
- When the leader changes, a confetti burst and a short bundled chime celebrate it. The burst is skipped under `prefers-reduced-motion`.
- "End show" replaces the grid with a full-screen winner screen: the title, a yellow WINNER pill with a trophy, the winner's name and final score, and five `canvas-confetti` explosions half a second apart. The bundled `confetti.mp3` restarts on each burst. The explosions are skipped under `prefers-reduced-motion`; the sound is not motion and still plays.
- The winner screen is a frozen snapshot. Score edits on the operator page stay backstage until the host presses Back to scoreboard, so nothing changes on stage by accident.
- `F` or a double click toggles fullscreen. There is no visible fullscreen button.
- The mouse cursor hides after about 2 seconds without movement.
- Screen Wake Lock keeps the display awake where the browser supports it, and fails silently where it does not.
- Empty state: "Waiting for the teams...".
- Long names wrap instead of overflowing, and the grid fits one screen on 16:9, 16:10 and 4:3.

## Requirements

| Requirement | Notes |
|---|---|
| Node.js 20.19+ or 22.12+ | The range Vite 8 declares. Developed on 24.14.1. |
| npm 11+ or bun 1.4+ | The lockfile is `bun.lock`, so `bun install` matches it exactly. |
| A Chromium-based browser | Chrome, Chromium or Edge. The sync depends on same-origin windows of one browser profile. |
| Git 2.36+ | The Husky hooks run on recent Git; testing them by hand with `git hook run` needs 2.36. |
| Python 3.10+ | Optional. Only for the `antislop-pixel` scripts in `.venv/`. |

## Install and run

```bash
# dependencies and git hooks
npm install          # or: bun install

# development server with Vite DevTools
npm run dev          # http://localhost:5173/

# production build, served locally
npm run build        # type check, then bundle into dist/
npm run preview      # http://localhost:4173/
```

Open `http://localhost:5173/#/operator` and `http://localhost:5173/#/display`, or the same paths on port 4173 when using `preview`.

Both ports are pinned in `vite.config.ts` with `strictPort: true` (dev 5173, preview 4173). If a port is taken, the server exits with an error instead of silently picking another port, because a different port is a different origin and the sync would stop. Free the port (or change it in `vite.config.ts`) and start again; always use the URLs below.

| Mode | Exact URLs |
|---|---|
| `npm run dev` | `http://localhost:5173/#/operator` and `http://localhost:5173/#/display` |
| `npm run preview` | `http://localhost:4173/#/operator` and `http://localhost:4173/#/display` |

## Running a show

1. Build and serve: `npm run build`, then `npm run preview`.
2. Open `http://localhost:4173/#/operator` in the browser on the show laptop.
3. Press **Open audience page**. Use that button instead of typing the address, so both windows share one origin.
4. Move the audience window to the second monitor or projector, or share that window from Zoom, Meet or OBS.
5. Press `F` or double click the audience page for fullscreen. Leave the operator window on the laptop screen.
6. Press `F` once after the audience window is focused: that first keypress is also what lets the browser play the leader-change chime and the end-show confetti sound.
7. At the end, press **End show** and confirm. The audience screen switches to the winner with repeated confetti explosions and sound. **Back to scoreboard** returns it to the grid, for example if a score needs a correction.
8. Optional safety net: press **Export JSON** before the show starts and keep the file. **Import JSON** restores it if the scores ever get cleared.

## Routes

Hash routing, written by hand, no router dependency.

| Route | Page |
|---|---|
| `#/` | Home page with links to the other two |
| `#/operator` | Operator page |
| `#/display` | Audience page |

## How the sync works

There is no backend. Both pages share the state through browser APIs:

- The whole state is one JSON object in `localStorage` under the key `quiz-scoreboard:v1`.
- Every action writes the new state to `localStorage` and posts the same message on a `BroadcastChannel` with the same name.
- Both pages listen to the `storage` event and to the channel, re-read the state and re-render.
- On load a page reads the saved state, so a refresh keeps the scores.
- Data read from `localStorage` is untrusted JSON, so it goes through a type guard and falls back to the default state when it is missing or malformed.

The state shape:

```ts
export type Team = { id: string; name: string; score: number } // integer, may be negative
export type State = {
  title: string                  // defaults to "Quiz Show"
  teams: Team[]                  // stored in creation order
  sortByRank: boolean            // audience grid sorted high score first; defaults to false
}
```

Shared state lives in one module, `src/store.ts`. Pages read it through `useScoreboard()` and change it through exported actions: `setTitle`, `setSortByRank`, `addTeam`, `removeTeam`, `renameTeam`, `addScore`, `resetScores`, `undoLastScore`, `clearAll`, `importState`. Pages never touch `localStorage` or `BroadcastChannel` directly. `MAX_TEAMS = 4` is defined once in that module and used everywhere.

Data from an imported JSON file goes through the same type guard as saved state, so a malformed file changes nothing. State saved before rank sorting existed has no `sortByRank` and still loads, with the flag treated as `false`.

## Sync limits

These are by design for the intended setup, not bugs.

- **Same browser profile, same computer.** Two windows of one profile sync. A normal window plus a private window, or two different browsers, will not sync.
- **Same origin, exactly.** `http://localhost:4173` and `http://127.0.0.1:4173` are different origins, so they do not see each other's storage. Always open the audience page from the operator page's button.
- **One operator tab.** Two operator tabs work as last write wins, and can lose a change. Use one.
- **No cross-device sync.** The audience watches the projector or the screen share, not their own devices.
- **Clearing site data erases the scores.**
- **Persisted state is per browser profile.** A different profile or browser starts from the default state.
- **Undo is per tab and in memory.** The undo button and `Ctrl`/`Cmd`+`Z` only cover score changes made in that tab since it loaded. A change from another tab, removing a team, clearing all teams or importing a file clears the history.

## Scripts

| Script | Command | What it does |
|---|---|---|
| `npm run dev` | `vite` | Dev server with Vite DevTools (development only) |
| `npm run build` | `tsc -b && vite build` | Type check, then build to `dist/` |
| `npm run lint` | `oxlint` | Lint the whole project, including `scripts/*.mjs` |
| `npm run preview` | `vite preview` | Serve the built `dist/` locally |
| `node scripts/store-check.mjs` | — | Assert-based self-check for the store (persistence, type guard, actions, sync, undo, import, end show) |
| `node scripts/make-chime.mjs` | — | Regenerate `public/sounds/leader-change.wav` (only needed if the chime changes) |
| `npm run prepare` | `husky` | Install the git hooks; runs automatically after `npm install` / `bun install` |

## Project layout

```
.
├── index.html              # Vite entry, mounts src/main.tsx
├── src/
│   ├── main.tsx            # React root, imports bundled fonts + styles.css
│   ├── store.ts            # state, actions, sync, undo, useScoreboard()
│   ├── App.tsx             # hash routing (#/, #/operator, #/display)
│   ├── styles.css          # Tailwind entry: @theme tokens (palette + fonts)
│   └── pages/
│       ├── Operator.tsx    # operator page
│       └── Display.tsx     # audience page
├── public/                 # favicon.svg
│   └── sounds/             # leader-change.wav and confetti.mp3, both bundled
├── scripts/
│   ├── store-check.mjs        # assert-based self-check for src/store.ts
│   ├── make-chime.mjs         # generates public/sounds/leader-change.wav
│   ├── chrome-path.sh         # finds a usable Chromium/Chrome
│   ├── playwright-mcp.sh      # starts the Playwright MCP with that browser
│   ├── chrome-devtools-mcp.sh  # starts the Chrome DevTools MCP
│   └── commit-msg.mjs         # Conventional Commits validator
├── .husky/
│   ├── pre-commit          # lint + build gate
│   └── commit-msg          # message gate
├── .opencode/skills/       # installed agent skills (10)
├── opencode.json           # MCP servers and instruction files
├── vite.config.ts          # React, React Compiler, DevTools, pinned ports
├── tsconfig*.json          # strict TypeScript
├── .oxlintrc.json          # Oxlint plugins and rules
├── PLANNING.md             # goal, stack, sync approach, decisions log
├── TASKS.md                # phase checklist
├── DESIGN.md               # palette, type, layouts, motion
├── AGENTS.md               # rules for AI coding agents
└── CLAUDE.md               # imports AGENTS.md
```

The store lives in `src/store.ts`, as described in [`PLANNING.md`](PLANNING.md). Run `node scripts/store-check.mjs` to verify it after any change.

## Documentation map

| File | Read it for |
|---|---|
| [`PLANNING.md`](PLANNING.md) | Goal, constraints, stack, sync approach, store interface, page requirements, decisions log |
| [`TASKS.md`](TASKS.md) | The checklist, phase by phase, with a manual verification list |
| [`DESIGN.md`](DESIGN.md) | Colour tokens, typography, audience and operator layouts, motion, accessibility floor |
| [`AGENTS.md`](AGENTS.md) | Working rules for AI agents: scope, file responsibilities, TypeScript and React Compiler rules, commit rules |
| [`CLAUDE.md`](CLAUDE.md) | One line, imports `AGENTS.md` for Claude Code |

`AGENTS.md` and `PLANNING.md` are the source of truth for rules. When the docs are unclear or conflict, `AGENTS.md` says to choose the simplest option that meets the acceptance criteria and record the decision in the log at the bottom of `PLANNING.md`.

## Commit rules and git hooks

Commits follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```
<type>[(scope)][!]: <description>

[optional body]

[optional footer(s)]
```

| Rule | Example |
|---|---|
| Type, colon, one space, description | `feat: add reset scores action` |
| Optional scope in parentheses | `fix(store): guard corrupt JSON` |
| `!` marks a breaking change | `feat(ui)!: drop legacy grid` |
| One blank line before the body, one before the footers | |
| Breaking change footer in uppercase | `BREAKING CHANGE: the storage key changed` |

Types in practice: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Git's own `Merge ...` and `Revert "..."` messages pass unchanged.

Two hooks run on every commit:

| Hook | File | Runs |
|---|---|---|
| `pre-commit` | `.husky/pre-commit` | `set -e`, then `npm run lint`, then `npm run build` |
| `commit-msg` | `.husky/commit-msg` | `node scripts/commit-msg.mjs <message file>` |

Both block the commit when they fail. Fix the cause rather than reaching for `--no-verify`. The message validator is a small Node script with no dependencies, so there is no `commitlint` install to keep updated. It checks the header shape, the single space after the colon, a non-empty description and scope, the blank line before the body, and the uppercase `BREAKING CHANGE:` token. An uppercase type or a header over 100 characters gets a warning, not a block.

To check a message by hand, write it to a file and run the validator:

```bash
printf 'feat: try a message\n' > /tmp/msg.txt
node scripts/commit-msg.mjs /tmp/msg.txt   # exit 0 when valid
```

## Styling

Styling is Tailwind CSS utility classes, with no plain CSS, no CSS modules and no UI kit. UI component libraries (shadcn/ui, Material UI, React Bits, etc.) are allowed on top of Tailwind when a component is genuinely needed. Tokens live in the `@theme` block in `src/styles.css` and come from [`DESIGN.md`](DESIGN.md). Tailwind CSS 4.3.5 is installed with `@tailwindcss/vite`:

- Primary orange `#f47920` and primary blue `#1268b3`, with equal weight.
- Orange text uses the darker `#b8560f` because orange on white is only 2.76:1. Orange fills carry ink text, not white.
- White background `#ffffff`, ink `#1b2430`, border `#e6e9ee`.
- Accents in small doses: yellow `#ffcc00`, pink `#e6007e`, green `#00b894`, purple `#8e44ad`, coral `#ff5e5b`, cyan `#00c2e0`.
- Four teams get four accent colours, one each, fixed by creation order.
- Text contrast is checked against WCAG AA. White on blue, purple and pink passes; white on orange, green, yellow and cyan does not, so those fills use ink.
- Fonts ship inside the repo as `@fontsource/baloo-2` and `@fontsource/nunito`, loaded from `node_modules` and bundled into `dist/assets` by Vite at build time. The CSS stacks end with a system font fallback. Nothing is fetched from a font CDN.

Runtime dependencies are `react`, `react-dom`, `@fontsource/baloo-2`, `@fontsource/nunito`, `@animateicons/react` and `canvas-confetti`. Everything else, including `tailwindcss` and `@tailwindcss/vite`, is dev tooling.

## Offline and local only

The app is never hosted or deployed. These rules apply to it:

- No CDN scripts, no Google Fonts links, no analytics, no remote images, no API calls.
- Fonts, images and the two sounds (`leader-change.wav`, `confetti.mp3`) are bundled in the repo.
- The built app makes no network requests at runtime. The sounds and the export/import files are all local.

The agent tooling (MCP servers and skills) does use the network, but that is development time only and has nothing to do with the app at runtime.

## Agent tooling (MCP and skills)

`opencode.json` configures four MCP servers:

| Server | Type | Start command |
|---|---|---|
| `playwright` | local | `bash scripts/playwright-mcp.sh` |
| `chrome-devtools` | local | `bash scripts/chrome-devtools-mcp.sh` |
| `context7` | remote | `https://mcp.context7.com/mcp` |
| `mdn` | remote | `https://mcp.mdn.mozilla.net/` |

Browser automation is JavaScript Playwright only (the MCP, or `npx playwright` scripts). The Playwright and Chrome DevTools MCPs both default to the stable Google Chrome channel, which is not installed on every machine, so the two wrapper scripts start them with an executable this machine can run:

- `scripts/chrome-path.sh` prints the first usable executable: `$PLAYWRIGHT_CHROMIUM`, then `google-chrome` / `chromium` on `PATH`, then the newest Chromium downloaded by Playwright.
- `scripts/playwright-mcp.sh` and `scripts/chrome-devtools-mcp.sh` pass that path to the MCP.

If no browser starts:

```bash
npx playwright install chromium
# or point at an existing one
export PLAYWRIGHT_CHROMIUM=/path/to/chrome
```

Skills live in `.opencode/skills/`:

| Skill | Use |
|---|---|
| `scoreboard-verify` | End-to-end check of the store and both pages |
| `frontend-design` | Visual direction, Phase 2 only |
| `webapp-testing` | Playwright testing of a local app |
| `antislop` and its six companions (`-ui`, `-code`, `-copywriting`, `-human`, `-layoutmobile`, `-pixel`) | UI, copy and code-comment review |

`antislop-human` runs on Node.js (`contrast-check.mjs`). `antislop-pixel` is the only Python in the repo; its dependencies live in a gitignored venv at `.venv/`:

```bash
python3 -m venv .venv
.venv/bin/pip install -r .opencode/skills/antislop-pixel/requirements.txt
.venv/bin/python .opencode/skills/antislop-pixel/scripts/doctor.py   # expect 7/7 tools
```

Never install Python packages globally. Run the pixel scripts with `.venv/bin/python`, not a system `python3`. Playwright artifacts go to `.playwright-mcp/`, which is gitignored.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| The audience page does not update | The windows are on different origins. Check one is not `127.0.0.1` while the other is `localhost`. Reload both from the URL Vite prints. |
| Changes appear on one window only | A private window, a second browser, or two operator tabs. Use two normal windows of one profile, with a single operator tab. |
| Vite exits with "Port 5173/4173 is already in use" | The port is pinned with `strictPort` so the origin never changes. Free the port or change it in `vite.config.ts`. |
| Scores are gone | Site data was cleared for that origin, or a different browser profile is open. |
| The sounds are silent on the audience page | Browsers block audio until that window has had a click or keypress. Press `F` once on the audience page to arm both the leader-change chime and the end-show confetti sound. The confetti and the scores still work. |
| Undo is greyed out | Undo only covers score changes in this tab. It clears after a change from another tab, removing a team, clearing all teams or an import. |
| A commit is blocked by `pre-commit` | Run `npm run lint` and `npm run build` yourself, fix the reported error, then commit again. |
| A commit is rejected by `commit-msg` | The message does not match `<type>[(scope)][!]: <description>`. The hook prints the exact reason and a link to the spec. |
| The MCP browser fails to start | Run `npx playwright install chromium`, or set `PLAYWRIGHT_CHROMIUM` to an existing Chrome or Chromium binary. |
| `.venv/bin/python: no such file` | The venv is missing or was not rebuilt after a fresh clone. Run the two commands in [Agent tooling](#agent-tooling-mcp-and-skills). |
| A page shows a blank screen after editing | Check the browser console. The pre-commit build catches type errors; a runtime error needs the console. |

## Roadmap

Work runs in the order set by [`TASKS.md`](TASKS.md):

1. **Phase 1:** project setup, store and sync, operator page, audience page, manual verification. Done.
2. **Phase 2:** styling and show feel from [`DESIGN.md`](DESIGN.md), including the score animations, fullscreen, cursor hiding, wake lock and display checks at 1080p and 4K. Done except the rehearsal on the real projector or monitor.
3. **Phase 3:** optional extras: rank sorting, undo, confetti and chime on a leader change, JSON export and import, operator keyboard shortcuts. Done.
4. **End show:** full-screen winner reveal with repeated confetti explosions and sound, blocked on a tie, reversible with Back to scoreboard. Done.

## License

This is a private project with no license file. Do not redistribute it.
