#!/usr/bin/env bash
# Print the path of a Chromium/Chrome executable this machine can actually run.
# Exit 1 when nothing is found.
#
# Order: $PLAYWRIGHT_CHROMIUM, then a system Chrome/Chromium on PATH, then the
# newest Chromium downloaded by `npx playwright install chromium`
# (~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome).
set -euo pipefail

if [[ -n "${PLAYWRIGHT_CHROMIUM:-}" && -x "${PLAYWRIGHT_CHROMIUM}" ]]; then
  printf '%s\n' "${PLAYWRIGHT_CHROMIUM}"
  exit 0
fi

for candidate in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "${candidate}" >/dev/null 2>&1; then
    command -v "${candidate}"
    exit 0
  fi
done

newest=$(find "${HOME}/.cache/ms-playwright" -maxdepth 1 -type d -name 'chromium-[0-9]*' 2>/dev/null \
  | sort -V | tail -n 1 || true)
if [[ -n "${newest}" ]]; then
  for exe in "${newest}/chrome-linux64/chrome" "${newest}/chrome-linux/chrome" \
    "${newest}/chrome-mac/Chromium.app/Contents/MacOS/Chromium"; do
    if [[ -x "${exe}" ]]; then
      printf '%s\n' "${exe}"
      exit 0
    fi
  done
fi

exit 1
