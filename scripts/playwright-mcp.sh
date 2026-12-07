#!/usr/bin/env bash
# Start the Playwright MCP server with a browser that exists on this machine.
#
# The MCP defaults to the stable Google Chrome channel (/opt/google/chrome/chrome),
# which is not installed here. scripts/chrome-path.sh picks an installed Chromium
# instead. Extra arguments are forwarded to the MCP.
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

args=(@playwright/mcp@latest)
if chrome=$(bash "${script_dir}/chrome-path.sh" 2>/dev/null); then
  args+=(--executable-path "${chrome}")
fi

exec npx -y "${args[@]}" "$@"
