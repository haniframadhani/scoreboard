#!/usr/bin/env node
/**
 * WCAG 2.x contrast checker, home of the antislop-human contrast checker.
 *
 * Usage:
 *     node contrast-check.mjs "#FFFFFF" "#777777"
 *     node contrast-check.mjs FFFFFF 777777
 *     node contrast-check.mjs --selftest
 *
 * Prints the contrast ratio and a PASS/FAIL verdict for normal text (4.5:1)
 * and large text (3:1, 18px+ per antislop R-25). Exit code 0 only when both
 * verdicts pass, so scripts can chain on it.
 *
 * --selftest parses the reference table out of the SKILL.md next to this script
 * (the skill doc is the source of truth, not a list copied into this script) and
 * recomputes every row with the formula, checking the ratio and both verdicts.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REFERENCE_HEADER =
  "| Pairing (text on background) | Ratio | Normal text (4.5) | Large text (3.0) |";
const NAMED_COLORS = { black: [0, 0, 0], white: [255, 255, 255] };
const HEX_COLOR = /^[0-9A-Fa-f]{6}$/;

function parseHex(value) {
  let hex = value.trim().replace(/^#/, "");
  if (hex.length === 3) hex = [...hex].map((ch) => ch + ch).join("");
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`expected a hex color like #FFFFFF, got ${JSON.stringify(value.trim().replace(/^#/, ""))}`);
  }
  return [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}

/** Turn 'White on #333333' or '#555555 on black' into two RGB tuples. */
function parsePairing(pairing) {
  const colors = [];
  for (const raw of pairing.split(/\s+on\s+/)) {
    const token = raw.trim();
    const match = token.match(/#[0-9A-Fa-f]{3,6}/);
    if (match) {
      colors.push(parseHex(match[0]));
    } else if (token.toLowerCase() in NAMED_COLORS) {
      colors.push(NAMED_COLORS[token.toLowerCase()]);
    } else {
      throw new Error(`cannot parse ${JSON.stringify(token)} from pairing ${JSON.stringify(pairing)}`);
    }
  }
  if (colors.length !== 2) {
    throw new Error(`expected two colors in pairing ${JSON.stringify(pairing)}`);
  }
  return colors;
}

function linearize(channel) {
  const c = channel / 255.0;
  if (c <= 0.03928) return c / 12.92;
  return ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  const [r, g, b] = rgb.map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(colorA, colorB) {
  const lumA = luminance(colorA);
  const lumB = luminance(colorB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function referenceDocPath() {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidate = join(here, "SKILL.md");
  return existsSync(candidate) ? candidate : null;
}

/**
 * Reference table rows from SKILL.md, with the ratio already a number.
 * A row that does not split into four cells is dropped silently, not raised.
 */
function parseReferenceRows(path) {
  const rows = [];
  let inTable = false;
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.replace(/\n$/, "");
    if (line.startsWith(REFERENCE_HEADER)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (!line.startsWith("|")) break;
    if (line.startsWith("|---")) continue;
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
    if (cells.length !== 4) continue;
    const [pairing, ratio, normal, large] = cells;
    rows.push({ pairing, ratio: Number.parseFloat(ratio), normal, large });
  }
  return rows;
}

function selftest() {
  const doc = referenceDocPath();
  if (doc === null) {
    console.log("selftest: SKILL.md not found next to the script; cannot check the table");
    return 2;
  }
  let rows;
  try {
    rows = parseReferenceRows(doc);
  } catch (error) {
    console.log(`selftest: could not read the table from SKILL.md: ${error.message}`);
    return 1;
  }
  if (rows.length === 0) {
    console.log("selftest: no reference rows found in SKILL.md");
    return 1;
  }

  let failures = 0;
  for (const row of rows) {
    const [colorA, colorB] = parsePairing(row.pairing);
    // The verdicts read the unrounded ratio, exactly as run() does. Rounding first
    // turns a 4.498:1 pairing into a displayed 4.50 that would pass 4.5:1 on paper.
    const raw = contrastRatio(colorA, colorB);
    const computed = raw.toFixed(2);
    const expectedNormal = raw >= 4.5 ? "Pass" : "Fail";
    const expectedLarge = raw >= 3.0 ? "Pass" : "Fail";
    if (computed !== row.ratio.toFixed(2)) {
      failures += 1;
      console.log(`selftest: ${row.pairing}: table says ${row.ratio}, the formula says ${computed}`);
    }
    if (row.normal !== expectedNormal) {
      failures += 1;
      console.log(`selftest: ${row.pairing}: normal text marked ${row.normal}, should be ${expectedNormal}`);
    }
    if (row.large !== expectedLarge) {
      failures += 1;
      console.log(`selftest: ${row.pairing}: large text marked ${row.large}, should be ${expectedLarge}`);
    }
  }

  if (failures) return 1;
  console.log(`selftest: ${rows.length} reference pairs OK`);
  return 0;
}

function run(argv) {
  if (argv.length === 1 && argv[0] === "--selftest") return selftest();
  if (argv.length !== 2) {
    console.log("usage: node contrast-check.mjs <hex1> <hex2> | --selftest");
    return 2;
  }

  const ratio = contrastRatio(parseHex(argv[0]), parseHex(argv[1]));
  const normal = ratio >= 4.5;
  const large = ratio >= 3.0;
  console.log(`ratio: ${ratio.toFixed(2)}:1`);
  console.log(`normal text (4.5:1): ${normal ? "PASS" : "FAIL"}`);
  console.log(`large text  (3.0:1): ${large ? "PASS" : "FAIL"}`);
  return normal && large ? 0 : 1;
}

try {
  process.exit(run(process.argv.slice(2)));
} catch (error) {
  console.log(`error: ${error.message}`);
  process.exit(2);
}
