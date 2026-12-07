#!/usr/bin/env node
/**
 * Conventional Commits 1.0.0 validator for the commit-msg hook.
 * https://www.conventionalcommits.org/en/v1.0.0/
 *
 * Usage (from .husky/commit-msg):
 *   node scripts/commit-msg.mjs "$1"
 *
 * Enforces the specification's structure:
 *   <type>[(scope)][!]: <description>
 *
 *   [body]
 *
 *   [footer(s)]
 *
 * Exits 1 with a readable message when the commit does not conform.
 */

import { readFileSync } from "node:fs";

const HEADER = /^(?<type>[A-Za-z][A-Za-z0-9-]*)(?:\((?<scope>[^()\r\n]*)\))?(?<bang>!)?: (?<description>.*)$/;
const TYPE_ONLY = /^[A-Za-z][A-Za-z0-9-]*(?:\([^()\r\n]*\))?!?:$/;
const BREAKING_FOOTER = /^(breaking[ -]change)\s*:/i;
const MAX_HEADER = 100;
const WARNINGS = [];

const file = process.argv[2];
if (!file) {
  console.error("commit-msg: missing commit message file argument");
  process.exit(1);
}

function fail(lines) {
  console.error("\ncommit-msg: the message does not follow Conventional Commits 1.0.0");
  for (const line of lines) console.error(`  ${line}`);
  console.error("\n  Format: <type>[(scope)][!]: <description>");
  console.error("  Example: feat(store): add reset scores action");
  console.error("  Example: fix!: drop the legacy storage key");
  console.error("\n  https://www.conventionalcommits.org/en/v1.0.0/\n");
  process.exit(1);
}

const raw = readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

// Match git's own cleanup: drop comments and everything after the scissors line.
const scissors = raw.split("\n").findIndex((line) => line.startsWith("# ------------------------ >8"));
const source = (scissors === -1 ? raw : raw.split("\n").slice(0, scissors).join("\n"))
  .split("\n")
  .filter((line) => !line.startsWith("#"))
  .join("\n");

const lines = source.split("\n");
while (lines.length > 0 && lines.at(-1).trim() === "") lines.pop();

if (lines.length === 0) fail(["the message is empty"]);

const [header, ...rest] = lines;

// git's own generated messages for merges and reverts never look conventional.
if (header.startsWith("Merge ") || header.startsWith('Revert "')) {
  console.error(`commit-msg: allowing git's generated "${header.split(" ")[0]}" commit unchanged`);
  process.exit(0);
}

const match = HEADER.exec(header);
if (!match) {
  const hints = [];
  if (TYPE_ONLY.test(header)) {
    hints.push('add a description after the colon, e.g. "feat: add X"');
  } else if (/^[A-Za-z0-9-]+\s*:/.test(header) && !/^[A-Za-z0-9-]+: /.test(header)) {
    hints.push('a type must be followed by a colon and a single space, e.g. "feat: add X"');
  }
  if (!/^[A-Za-z][A-Za-z0-9-]*/.test(header)) {
    hints.push("start with a type such as feat, fix, docs, chore, refactor, test, build, ci, perf, style or revert");
  }
  fail([`"${header}" is not a valid header`, ...hints]);
}

const { type, scope, description } = match.groups;

if (description.trim() === "") {
  fail(['the description after ": " must not be empty', 'write a short summary, e.g. "feat: add X"']);
}
if (description !== description.trimStart()) {
  fail(['the description must start right after the single space, without extra spaces']);
}
if (scope !== undefined && scope.trim() === "") fail(["the scope in parentheses must not be empty"]);
if (header.length > MAX_HEADER) {
  WARNINGS.push(`header is ${header.length} characters; keep it at ${MAX_HEADER} or fewer`);
}

// Spec rule 6: the body must begin one blank line after the description.
if (rest.length > 0 && rest[0].trim() !== "") {
  fail(["the second line must be blank", "separate the body from the description with one empty line"]);
}

// Spec rules 12 and 16: BREAKING CHANGE must be uppercase when used as a footer token.
for (const line of rest) {
  const footer = BREAKING_FOOTER.exec(line);
  if (footer && footer[1] !== "BREAKING CHANGE" && footer[1] !== "BREAKING-CHANGE") {
    fail([
      `footer token "${footer[1]}" must be uppercase, i.e. "BREAKING CHANGE:" or "BREAKING-CHANGE:"`,
    ]);
  }
}

// Spec rule 15: units are not case-sensitive, but a consistent lowercase type reads best.
if (type !== type.toLowerCase()) {
  WARNINGS.push(`type "${type}" is not lowercase; use "${type.toLowerCase()}" for consistency`);
}
for (const warning of WARNINGS) console.error(`commit-msg: warning: ${warning}`);
