#!/bin/sh
# Vérifie une installation herdr-fg par ses sommes SHA-256.
#   herdr-fg-verify            le paquet, puis ce qui est posé chez Herdr (thèmes, tuiles, layout) et lmstfy
#   herdr-fg-verify --online   en plus : le MANIFEST local est-il celui publié pour cette version ?
# Code de sortie 0 : tout est conforme ; 1 : un fichier modifié ou absent, ou comparaison en ligne impossible.
set -eu
SRC=$(cd "$(dirname "$0")" && pwd)
DST=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
BASE=${HERDR_FG_BASE:-https://sdlc-forge.com/herdr}
ONLINE=""; [ "${1:-}" = "--online" ] && ONLINE=1
sha() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
M="$SRC/MANIFEST.sha256"; [ -f "$M" ] || { echo "MANIFEST.sha256 is missing: this package is older than the checksums, install again." >&2; exit 1; }
bad=0; unchecked=""
# check <libellé> <racine> <préfixe à retirer> : chaque ligne du MANIFEST sous ce préfixe, recalculée sous la racine.
check() {
  n=0; ko=0
  while IFS= read -r line; do
    h=${line%%  *}; p=${line#*  }
    case "$p" in "$3"*) ;; *) continue ;; esac
    f="$2/${p#"$3"}"; n=$((n + 1))
    if [ ! -f "$f" ]; then echo "  missing   $f"; ko=$((ko + 1))
    elif [ "$(sha "$f")" != "$h" ]; then echo "  changed   $f"; ko=$((ko + 1)); fi
  done < "$M"
  [ "$n" -eq 0 ] && return 0
  if [ "$ko" -eq 0 ]; then echo "✓ $1 ($n files)"; else echo "✗ $1: $ko of $n files differ"; bad=1; fi
}
echo "herdr-fg $(cat "$SRC/VERSION" 2>/dev/null || echo '?') · MANIFEST $(sha "$M")"
check "package $SRC" "$SRC" ""
for m in "$SRC"/mods/*/; do m=$(basename "$m"); if [ -d "$DST/mods/$m" ]; then check "tile $m" "$DST/mods/$m" "mods/$m/"; else echo "· tile $m: not installed in $DST"; fi; done
[ -d "$DST/themes" ] && check "themes" "$DST/themes" "themes/"
[ -d "$DST/layouts" ] && check "layout (Herdr rewrites it when you change it in the app)" "$DST/layouts" "layouts/"
[ -d "$HOME/.local/share/lmstfy" ] && check "lmstfy ~/.local/share/lmstfy" "$HOME/.local/share/lmstfy" "vendor/lmstfy/"
if [ -n "$ONLINE" ]; then
  v=$(curl -fsSL "$BASE/version" 2>/dev/null || true)
  if [ "$v" != "$(cat "$SRC/VERSION" 2>/dev/null)" ]; then echo "! not compared online: published version ${v:-unreachable}, installed $(cat "$SRC/VERSION" 2>/dev/null)"; unchecked=1
  elif [ "$(curl -fsSL "$BASE/MANIFEST.sha256" | (if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi) | cut -d' ' -f1)" = "$(sha "$M")" ]; then echo "✓ MANIFEST is the published one ($BASE)"
  else echo "✗ MANIFEST differs from the published one ($BASE)"; bad=1; fi
fi
if [ "$bad" -ne 0 ]; then echo "Differences found: install again with --force to restore the original files."; exit 1; fi
[ -z "$unchecked" ] || { echo "Local files match, but the online check could not be done."; exit 1; }
echo "Everything matches."
