# DESIGN.md

## Personality
A cheerful TV game show: bright, friendly, energetic, but clean. The white background keeps it light; orange and blue carry the brand; party colors add fun in small doses.

## Color tokens
| Token | Hex | Use |
|---|---|---|
| `--orange` | `#f47920` | Primary A |
| `--orange-deep` | `#b8560f` | Primary A as text (4.80:1 on white) |
| `--blue` | `#1268b3` | Primary B |
| `--bg` | `#ffffff` | Page background |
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
- Audience page scale: title about 4.5rem max, names about 2.5rem, scores very large (about 8rem or more on a projector), larger than names. Use `clamp()` and viewport units so it scales from laptop to projector.

## Audience page layout
Grid of big score cards (max 4), not a list. Fixed positions in creation order; the leader is marked, not moved.
```
[ confetti strip: accent colors across the top ]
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
- Each card: rank badge (colored circle) top-left, team name centered, huge score centered below.
- Each card keeps its own accent color (badge and a thick top edge), based on creation order.
- Leader card: orange border, light orange tint, crown or star next to the rank, larger score in orange. Other cards: blue score, thin neutral border. The leader must stay clearly different from the rest.
- Cards stretch to fill the screen height under the title; the grid never scrolls.
- Optional rank sorting (host toggle) slides cards to their new slots, keeping their own accent color. No controls of any kind.

## Operator page layout
```
[ top bar: orange | blue split ]
Operator                         [Open audience page]
Show title  [______________]
[ Team or person name ____ ] [Add team]

| Team Name         120 |
| [-10][-5][-1][+1][+5][+10] [custom] [Add][Subtract] [Remove] |

[Reset scores] [Clear all teams]
```
- One card per team, left edge alternating orange and blue.
- Plus buttons green, minus buttons coral, Remove and footer actions neutral.
- Buttons large enough for quick tapping (at least 40px high).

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
- Rank sorting: cards slide to their new slots (about 0.5s), skipped under `prefers-reduced-motion`.
- No other autonomous motion. Disable all of it under `prefers-reduced-motion`.

## Accessibility floor
- Visible focus outline on all interactive elements.
- Labels or `aria-label` on all inputs.
- Do not rely on color alone for up/down; the number change is the primary signal.