# AGENTS.md

Instructions for AI coding agents building this project. Read this file first, then `PLANNING.md`, `TASKS.md` and `DESIGN.md`.

## Project
A frontend-only scoreboard for a quiz show. Two pages:
- Operator page: the host adds teams or people and changes scores.
- Audience page: a big, read-only ranked scoreboard that updates live.

Stack (already scaffolded with `create-vite`, do not change it):
- Vite + React, TypeScript variant with React Compiler
- Oxlint for linting
- Vite DevTools enabled (development only)
- No backend, no other runtime dependencies
- Tailwind CSS is the base styling method. No plain CSS, no CSS modules, no styled-components. UI component libraries (shadcn/ui, Material UI, React Bits, etc.) are allowed on top of Tailwind when a component is genuinely needed; do not add one speculatively.

## Working rules
1. Working first, styling second. Finish and verify all of Phase 1 in `TASKS.md` before doing Phase 2 styling.
2. Keep dependencies minimal: only what the scaffold already installed plus Tailwind CSS. Do not add a router or state library without updating `PLANNING.md` first and explaining why. UI component libraries (shadcn/ui, Material UI, React Bits, etc.) are allowed on top of Tailwind when a component is genuinely needed; do not add one speculatively.
3. All shared state lives in one module (`src/store.ts`). Pages read state through a hook and change it through exported actions. Pages never touch `localStorage` or `BroadcastChannel` directly.
4. Styling is Tailwind CSS utility classes. No plain CSS rules, no CSS modules, no styled-components. A `style={}` attribute is allowed only for values Tailwind cannot express (runtime-computed sizes or colors). Colors and fonts come from one `@theme` block built from the tokens in `DESIGN.md`, never hard-coded hex values inside components.
5. Maximum 4 teams/people. The audience page is a grid of cards, not a list. It has no buttons, inputs or links. It must be readable from the back of a room.
6. Destructive actions on the operator page (remove team, reset scores, clear all) require confirmation.
7. Tick the checkboxes in `TASKS.md` as work is finished. Do not tick a task that has not been verified.
8. If something in these docs is unclear or conflicts, choose the simplest option that satisfies the acceptance criteria and note the decision at the bottom of `PLANNING.md` under "Decisions log".
9. Local only. The app is never hosted or deployed and must work with no internet at runtime. No CDN scripts, no Google Fonts links, no analytics, no remote images or API calls. Bundle fonts and assets inside the repo.
10. Never commit. Do not run `git commit`, `git add`, `git tag`, `git push` or `--no-verify`. When a task or a group of changes is ready to commit, print a ready-to-run Conventional Commits message in the reply and let the user commit it.

## Tools
- Dev and preview servers are long-running processes. Before starting one, check whether it is already up (`curl -s http://localhost:5173/` for dev, `http://localhost:4173/` for preview). If it responds, reuse it; never kill a running server to start your own. Ports are pinned with `strictPort`, so a second server on the same port fails anyway.
- Use the `context7` MCP for Vite, React, React Compiler and Oxlint docs, and the `mdn` MCP for `BroadcastChannel`, the `storage` event and CSS grid.
- Use the `scoreboard-verify` skill after every store or page change.
- Use `frontend-design` only in Phase 2 (styling), and follow `DESIGN.md`.
- Use `webapp-testing` only if the Playwright MCP is unavailable.
- Browser automation is JavaScript Playwright only (the Playwright MCP, or `npx playwright` scripts). Do not install or use Python Playwright. The MCP is launched by `scripts/playwright-mcp.sh`, which selects an installed Chromium; if no browser can start, run Playwright inside a distrobox container.
- The `antislop` skills (core, ui, code, copywriting, human, layoutmobile, pixel) are installed in `.opencode/skills/` for UI, copy and code-comment work. `antislop-human` runs on Node.js. `antislop-pixel` is the only Python code in the repo: run it as `.venv/bin/python` from the repo root. Never install Python packages globally; the venv is at `.venv/` and is gitignored.

## TypeScript and React Compiler rules
- Strict TypeScript. No `any`, no `@ts-ignore`. Share the `Team` and `State` types from the store module.
- Validate data read from `localStorage` (it is untyped JSON) with a small type guard before using it.
- React Compiler is on: do not add `useMemo`, `useCallback` or `React.memo` by default. Write plain components and only optimize if a measured problem appears.
- Follow the Rules of React (no side effects in render, no mutating state or props), otherwise the compiler skips the component.
- Oxlint must pass with no warnings you introduced. Fix the cause rather than disabling a rule; if a disable is unavoidable, add a one-line comment explaining why.

## Commands
Check `package.json` for the exact script names the scaffold generated and use those. Typically:
- `npm install`
- `npm run dev` (starts Vite with DevTools)
- `npm run build` (type-checks and builds)
- `npm run lint` (Oxlint)

Git hooks: Husky runs `npm run lint` and then `npm run build` before every commit (`.husky/pre-commit`), and validates the commit message (`.husky/commit-msg`). A failing check blocks the commit. Do not bypass it with `--no-verify` unless the user asks; fix the cause instead. `npm install` / `bun install` reinstalls the hook through the `prepare` script.

## Commit messages
Follow Conventional Commits 1.0.0 (https://www.conventionalcommits.org/en/v1.0.0/). Husky enforces it through `.husky/commit-msg`, which runs `scripts/commit-msg.mjs` and aborts the commit on any violation.

Agents never create commits. Do not stage, commit, tag or push. When the work is ready to commit, put the message in a fenced block in the reply so the user can run `git commit` themselves, and name the files the message covers.

```
<type>[(scope)][!]: <description>

[optional body]

[optional footer(s)]
```

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Lowercase, one of these in practice; the hook accepts any lowercase word but warns on uppercase.
- Colon and exactly one space after the type or scope: `feat: add X` (not `feat:add X`).
- Scope is optional and in parentheses: `fix(store): guard corrupt JSON`.
- `!` before the colon marks a breaking change: `feat(ui)!: drop legacy grid`.
- Leave one blank line between the description and the body, and between the body and the footers.
- Breaking changes use the footer token in uppercase: `BREAKING CHANGE: the storage key changed` (or `BREAKING-CHANGE:`). The hook rejects `breaking change:`.
- Reference issues in a footer: `Refs: #12`.
- Keep the description short; the hook warns above 100 characters for the whole header.
- Git's own `Merge ...` and `Revert "..."` messages are allowed unchanged.

Examples: `feat(store): add reset scores action`, `fix: stop the audience grid from scrolling`, `docs: document the sync limits`, `test(store): cover the corrupt JSON fallback`.

## Definition of done for any change
- `npm run build` passes with no type errors.
- The lint script passes (Oxlint).
- The manual sync test in `TASKS.md` passes (two tabs, same browser).
- No console errors on either page.