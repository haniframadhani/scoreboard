#!/usr/bin/env node
/**
 * Minimal MCP stdio server exposing the antislop contrast checker as a tool.
 *
 * All logging goes to stderr; stdout is reserved for JSON-RPC responses.
 */

import { createInterface } from "node:readline";

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_NAME = "antislop-contrast";
const SERVER_VERSION = "4.1.0";
const HEX_COLOR = /^[0-9A-Fa-f]{6}$/;

const TOOLS = [
  {
    name: "check_contrast",
    description:
      "Compute the WCAG contrast ratio between two hex colors and the pass or fail verdict for normal and large text. Use this instead of guessing whether a color pairing meets AA.",
    inputSchema: {
      type: "object",
      properties: {
        foreground: { type: "string", description: "Hex color of the text, for example #777777" },
        background: { type: "string", description: "Hex color of the background, for example #FFFFFF" },
      },
      required: ["foreground", "background"],
    },
  },
];

function channel(c) {
  const value = c / 255.0;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hexColor) {
  let h = hexColor.trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((ch) => ch + ch).join("");
  // Slicing reads any length, so #00000080 would pass as opaque black. Same check as contrast-check.mjs.
  if (!HEX_COLOR.test(h)) {
    throw new Error(`expected a hex color like #FFFFFF, got ${JSON.stringify(hexColor)}`);
  }
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The unrounded WCAG ratio. Callers decide what to print, never what to compare. */
function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function checkContrast(fg, bg) {
  // The threshold is read from the raw ratio: 4.498:1 fails 4.5:1 even though it
  // displays as 4.50 once rounded, and a rounded verdict would report the opposite.
  const ratio = contrastRatio(fg, bg);
  return {
    foreground: fg,
    background: bg,
    ratio: Number(ratio.toFixed(2)),
    normal_text: { threshold: 4.5, pass: ratio >= 4.5 },
    large_text: { threshold: 3.0, pass: ratio >= 3.0 },
  };
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

const text = (content) => ({ content: [{ type: "text", text: content }], isError: false });
const error = (message) => ({ content: [{ type: "text", text: message }], isError: true });
const reply = (id, result) => send({ jsonrpc: "2.0", id, result });

function handleLine(raw) {
  const line = raw.trim();
  if (!line) return;

  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }

  const id = message.id;
  const method = message.method;

  if (method === "initialize") {
    reply(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
    });
  } else if (method === "notifications/initialized") {
    // no response for notifications
  } else if (method === "ping") {
    reply(id, {});
  } else if (method === "tools/list") {
    reply(id, { tools: TOOLS });
  } else if (method === "tools/call") {
    const params = message.params ?? {};
    const name = params.name;
    const args = params.arguments ?? {};
    if (name === "check_contrast") {
      try {
        reply(id, text(JSON.stringify(checkContrast(args.foreground, args.background))));
      } catch (err) {
        reply(id, error(`check_contrast failed: ${err.message}`));
      }
    } else {
      reply(id, error(`Unknown tool: ${name}`));
    }
  } else if (id !== undefined && id !== null) {
    reply(id, {});
  }
}

const rl = createInterface({ input: process.stdin, terminal: false });
rl.on("line", handleLine);
