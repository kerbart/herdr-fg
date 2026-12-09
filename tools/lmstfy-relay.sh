#!/bin/sh
# Moved: lmstfy now installs from https://sdlc-forge.com/lmstfy/install.sh (see --help there).
# This relay keeps the older one-liner working, with its options:
#   curl -fsSL https://sdlc-forge.com/herdr/lmstfy.sh | sh [-s -- --no-mod --no-mcp]
# As before, the Herdr tile comes along when Herdr is installed, unless --no-mod.
set -eu
BASE=${SDLC_FORGE_BASE:-https://sdlc-forge.com}
A=""; MOD=1
for a in "$@"; do case "$a" in --no-mod) MOD="" ;; *) A="$A $a" ;; esac; done
[ -n "$MOD" ] && [ -d "${HERDR_APP_HOME:-$HOME/.config/herdr-app}" ] && A="$A --herdr"
f=$(mktemp); trap 'rm -f "$f"' EXIT
curl -fsSL "$BASE/lmstfy/install.sh" -o "$f" || { echo "Cannot reach $BASE/lmstfy/install.sh: check your network or proxy." >&2; exit 1; }
# shellcheck disable=SC2086
sh "$f" $A
