#!/usr/bin/env bash
# Start the Chrome DevTools MCP server with a browser that exists on this machine.
#
# Like the Playwright MCP, it defaults to the stable Google Chrome channel
# (/opt/google/chrome/chrome), which is not installed here.
# scripts/chrome-path.sh picks an installed Chromium instead.
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

args=(chrome-devtools-mcp@latest)
if chrome=$(bash "${script_dir}/chrome-path.sh" 2>/dev/null); then
  args+=(--executablePath "${chrome}" --isolated)
fi

exec npx -y "${args[@]}" "$@"
