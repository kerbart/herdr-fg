#!/bin/sh
# Moved: each tile now has its own address, https://sdlc-forge.com/<tile>/install.sh (see --help there).
# This relay keeps the older one-liner working:
#   curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- <tile> [--herdr | --uninstall]
# Tiles: autodiscovery (fg-discover), burn (fg-burn), transcripts (fg-transcripts), ctxq, lmstfy, brand (Herdr only).
set -eu
BASE=${SDLC_FORGE_BASE:-https://sdlc-forge.com}
T=""; A=""
for a in "$@"; do case "$a" in -*) A="$A $a" ;; *) T=${a#fg-} ;; esac; done
case "$T" in
  discover) T=autodiscovery ;;
  autodiscovery|burn|transcripts|ctxq|lmstfy|brand) ;;
  *) echo "Which tile? autodiscovery, burn, transcripts, ctxq, lmstfy, brand" >&2; exit 2 ;;
esac
f=$(mktemp); trap 'rm -f "$f"' EXIT
curl -fsSL "$BASE/$T/install.sh" -o "$f" || { echo "Cannot reach $BASE/$T/install.sh: check your network or proxy." >&2; exit 1; }
# shellcheck disable=SC2086
sh "$f" $A
