# DESIGN.md

## Personality
A cheerful TV game show: bright, friendly, energetic, but clean. The white background keeps it light; orange and blue carry the brand; party colors add fun in small doses.

## Color tokens
| Token | Hex | Use |
|---|---|---|
| `--orange` | `#f47920` | Primary A |
| `--orange-deep` | `#b8560f` | Primary A as text (4.80:1 on white) |
| `--orange-tint` | `#ffede5` | Leader card wash |
| `--blue` | `#1268b3` | Primary B |
| `--blue-tint` | `#eaf1ff` | Team-count pill, score chip |
| `--bg` | `#ffffff` | Page and card background |
| `--surface` | `#f6f8fa` | Operator page and field background |
| `--muted` | `#475569` | Secondary copy, icons |
| `--ink` | `#1b2430` | Body text |
| `--line` | `#e6e9ee` | Borders |
| `--yellow` | `#ffcc00` | Accent |
| `--pink` | `#e6007e` | Accent |
| `--green` | `#00b894` | Accent, "score up" |
| `--purple` | `#8e44ad` | Accent |
| `--coral` | `#ff5e5b` | Accent, "score down", danger |
| `--cyan` | `#00c2e0` | Accent |

Rules:
- Orange and blue have equal weight. Alternate them (card edges, headings, buttons) rather than letting one dominate.
- Orange on white is 2.76:1, so orange text uses `--orange-deep` (4.80:1). Orange stays for borders, top bars and fills, where it carries no text on white.
- Accents are tertiary: rank badges, a confetti strip, feedback flashes, small decorations. Never large surfaces.
- Keep text contrast readable. White text on orange or green fails AA at any size; those fills use ink text. White is only used on blue, purple and pink fills, which pass.
- Each team keeps the same accent color for its badge (based on creation order), even when its rank changes. Four teams means four accent colors, one each.

Implementation note: styling is Tailwind CSS (see [`PLANNING.md`](PLANNING.md)); no plain CSS. The tokens above live in one `@theme` block in `src/styles.css`, so utilities like `bg-orange` and `font-display` map to these exact values. This file stays the single source of truth: change a hex here and in the `@theme` block, never inline in a component. A UI library (shadcn/ui, Material UI, etc.) may be used on top, but its theming must point back at these tokens.

## Typography
- Display (title, scores, ranks): a rounded, bold display face such as Baloo 2.
- Body (names, controls): a friendly sans such as Nunito.
- Audience page scale: title `clamp(2rem, 5.4vmin, 6rem)`, names `clamp(1.5rem, 3.9vmin, 4.5rem)`, scores `clamp(2.75rem, 12.5vmin, 14rem)` for four teams up to `clamp(5rem, 30vmin, 20rem)` for one. Scores stay much larger than names. Use `clamp()` and viewport units so it scales from laptop to projector.

## Audience page layout
Grid of big score cards (max 4), not a list. Fixed positions in creation order; the leader is marked, not moved.
```
[ confetti strip: 8 bars, alternating orange and blue ]
                 SHOW TITLE (blue, centered)

 4 teams (2x2)                     3 teams
 +-------------+ +-------------+   +-------+ +-------+ +-------+
 | (1)  LEADER | | (2)         |   | (1)   | | (3)   | | (2)   |
 | Team Name   | | Team Name   |   | Name  | | Name  | | Name  |
 |     120     | |      95     |   |  120  | |  80   | |  95   |
 +-------------+ +-------------+   +-------+ +-------+ +-------+
 +-------------+ +-------------+   2 teams: two columns
 | (3)         | | (4)         |   1 team: one large centered card
 | Team Name   | | Team Name   |
 |      80     | |      60     |
 +-------------+ +-------------+
```
- Each card: a thick accent top edge, rank badge (colored circle) top-left, team name centered, huge score centered below.
- Each card keeps its own accent color (top edge and badge), based on creation order: yellow, pink, purple, cyan.
- Leader card: orange border, light orange tint, a yellow "1st · LEADER" pill with a trophy in place of the rank badge, score in `--orange-deep`. Other cards: blue score, thin neutral border. The leader must stay clearly different from the rest.
- Cards stretch to fill the screen height under the title; the grid never scrolls. Spacing and type scale use `vmin`, so 16:9, 16:10 and 4:3 all fit.
- Optional rank sorting (host toggle) slides cards to their new slots, keeping their own accent color. No controls of any kind.

## End-show winner screen
When the host ends the show, the audience page becomes a full-screen result instead of the grid. It is a snapshot of the winner at that moment, not a live card.

```
[ confetti strip: 8 bars, alternating orange and blue ]
                    SHOW TITLE (blue, centered)

                    [ trophy  WINNER ]   (yellow pill)
                        TEAM NAME          (huge, ink, wraps)
                        FINAL SCORE
                            120            (orange-deep, huge)
              That’s the show! Thanks for playing. (muted)
```
- Same eight-bar orange-and-blue confetti strip and title as the scoreboard, then the result centered in the space below.
- The yellow WINNER pill uses ink text (10.35:1); the name is ink on white; the score is `--orange-deep` (4.80:1). The trophy loops like the leader trophy.
- Type uses `vmin` clamps, so 16:9, 16:10 and 4:3 fit without scrolling. A long name wraps inside the 4% safe margin instead of overflowing.
- Five `canvas-confetti` explosions, 150 pieces each, half a second apart and launched from random points on screen. They are skipped under `prefers-reduced-motion`.
- No controls. The host returns with **Back to scoreboard** on the operator page; score edits made while the result is up stay backstage until then.

## Operator page layout
```
[ top bar: orange | blue split ]
Operator  [4 / 4 teams active]          [Undo last change] [Open audience page]
+--------------------------+  +----------------------+ +----------------------+
| Show title [__________]  |  | (1) Name      120    | | (2) Name       95   |
| [ ] Sort by rank         |  | [-10][-5][-1][+1]... | | [-10][-5][-1][+1]... |
+--------------------------+  | [amount] [Add][Sub]  | | [amount] [Add][Sub]  |
+--------------------------+  +----------------------+ +----------------------+
| Add team [______] [Add]  |
+--------------------------+  +----------------------+ +----------------------+
| Show data: Export/Import |  | (3) Name       80    | | (4) Name       60   |
| Reset scores / Clear all |  | ...                  | | ...                  |
+--------------------------+  +----------------------+ +----------------------+
```
- Left sidebar (384px on desktop): show title and sort toggle, add-team form, then show data (export, import, reset, clear).
- Team cards fill the rest in a two-column grid: rank circle in the team color, name input, score chip, a six-button preset row, and a custom amount with Add and Subtract.
- One card per team, left edge alternating orange and blue.
- Plus buttons green, minus buttons coral, Remove and footer actions neutral.
- Buttons large enough for quick tapping (at least 44px high).

## Stage display (projector, big monitor or screen share)
- Viewed from far away, often washed out by room light: use strong contrast, bold weights, and saturated colors. Avoid pale tints and light grey text on the audience page; the leader tint must still be visible on a projector.
- Minimum text size on the audience page is about 2rem at 1080p, except the confetti strip.
- Leave a safe margin of about 4% around the edges, since projectors and TVs may crop.
- Screen sharing compresses video: avoid thin lines, fine gradients and tiny text.
- Fonts are bundled locally; the app works offline.

## Motion
- Score up: the card pops slightly with a green tint (about 0.9s).
- Score down: the card shakes briefly (about 0.5s).
- Leader change: a short confetti burst (about 1.2s) and a soft chime. The burst is skipped under `prefers-reduced-motion`; the chime is not motion and stays.
- End show: five full-screen `canvas-confetti` explosions (150 pieces each, 500 ms apart) and `confetti.mp3` restarted on each burst. The explosions are skipped under `prefers-reduced-motion`; the sound stays.
- The winner pill's trophy loops like the leader trophy. The winner panel pops in over 0.5s and stays still under `prefers-reduced-motion`.
- Rank sorting: cards slide to their new slots (about 0.5s), skipped under `prefers-reduced-motion`.
- The leader's trophy loops gently for as long as that card is leading. AnimateIcons plays a one-shot 0.8s animation, so the page re-triggers it every 0.8s; it stays still under `prefers-reduced-motion`.
- Operator icons animate on hover only (undo, open audience, remove); nothing moves when the pointer is elsewhere.
- No other autonomous motion. Disable all of it under `prefers-reduced-motion`.

## Accessibility floor
- Visible focus outline on all interactive elements.
- Labels or `aria-label` on all inputs.
- Do not rely on color alone for up/down; the number change is the primary signal.