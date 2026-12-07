---
name: scoreboard-verify
description: Verify the quiz scoreboard works end to end. Use after any change to the store, operator page or audience page, and before ticking a task in TASKS.md.
---

# Scoreboard verify

Verify the quiz scoreboard end to end and report pass or fail per step.

Use the Playwright MCP, which runs on JavaScript/Node. Do not use Python Playwright. The MCP is started by `scripts/playwright-mcp.sh`, which points it at the Chromium installed by `npx playwright install chromium`. If the MCP browser cannot start, run the same checks with the JavaScript Playwright API (`npx playwright`, a `.mjs` script or `npx playwright screenshot`) before trying anything heavier, and only then fall back to a distrobox container that has Playwright installed. Say which route you used in the report.

1. Run the build and the lint script from `package.json` (`npm run build`, `npm run lint`). Both must pass.
2. Start the dev server. Using the Playwright MCP, open `#/operator` and `#/display` as two pages in the SAME browser context.
3. On the operator page: add a team, change its score up and down, rename it, remove it, reset scores, clear all teams. After each action, confirm the audience page updates without a reload.
4. Add teams until 4 exist and confirm a 5th cannot be added.
5. Reload both pages and confirm the data persists.
6. Give two teams the same score and confirm they share a rank, and confirm no leader is marked when all scores are tied.
7. Check that the audience grid looks right with 1, 2, 3 and 4 teams at 1920x1080 and 3840x2160, with no scrolling.
8. Check the console on both pages for errors (use the Chrome DevTools MCP if needed).
9. Report pass or fail per step. Do not tick `TASKS.md` items that failed.
