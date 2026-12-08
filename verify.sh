#!/bin/sh
# Vérifie une installation herdr-fg par ses sommes SHA-256.
#   herdr-fg-verify            le paquet, puis ce qui est posé chez Herdr (thèmes, tuiles, layout) et lmstfy
#   herdr-fg-verify --online   en plus : le MANIFEST local est-il celui publié pour cette version ?
# Code de sortie 0 : tout est conforme ; 1 : au moins un fichier modifié ou absent.
set -eu
SRC=$(cd "$(dirname "$0")" && pwd)
DST=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
BASE=${HERDR_FG_BASE:-https://sdlc-forge.com/herdr}
ONLINE=""; [ "${1:-}" = "--online" ] && ONLINE=1
sha() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
M="$SRC/MANIFEST.sha256"; [ -f "$M" ] || { echo "MANIFEST.sha256 absent : paquet antérieur aux sommes, réinstaller." >&2; exit 1; }
bad=0
# check <libellé> <racine> <préfixe à retirer> : chaque ligne du MANIFEST sous ce préfixe, recalculée sous la racine.
check() {
  n=0; ko=0
  while IFS= read -r line; do
    h=${line%%  *}; p=${line#*  }
    case "$p" in "$3"*) ;; *) continue ;; esac
    f="$2/${p#"$3"}"; n=$((n + 1))
    if [ ! -f "$f" ]; then echo "  absent   $f"; ko=$((ko + 1))
    elif [ "$(sha "$f")" != "$h" ]; then echo "  modifié  $f"; ko=$((ko + 1)); fi
  done < "$M"
  [ "$n" -eq 0 ] && return 0
  if [ "$ko" -eq 0 ]; then echo "✓ $1 ($n fichiers)"; else echo "✗ $1 : $ko / $n fichiers différents"; bad=1; fi
}
echo "herdr-fg $(cat "$SRC/VERSION" 2>/dev/null || echo '?') · MANIFEST $(sha "$M")"
check "paquet $SRC" "$SRC" ""
for m in "$SRC"/mods/*/; do m=$(basename "$m"); [ -d "$DST/mods/$m" ] && check "tuile $m" "$DST/mods/$m" "mods/$m/"; done
[ -d "$DST/themes" ] && check "thèmes" "$DST/themes" "themes/"
[ -d "$DST/layouts" ] && check "layout (Herdr le réécrit si tu le modifies dans l'app)" "$DST/layouts" "layouts/"
[ -d "$HOME/.local/share/lmstfy" ] && check "lmstfy ~/.local/share/lmstfy" "$HOME/.local/share/lmstfy" "vendor/lmstfy/"
if [ -n "$ONLINE" ]; then
  v=$(curl -fsSL "$BASE/version" 2>/dev/null || true)
  if [ "$v" != "$(cat "$SRC/VERSION" 2>/dev/null)" ]; then echo "• version publiée : ${v:-injoignable} (installée : $(cat "$SRC/VERSION" 2>/dev/null)) — comparaison en ligne impossible"
  elif [ "$(curl -fsSL "$BASE/MANIFEST.sha256" | (if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi) | cut -d' ' -f1)" = "$(sha "$M")" ]; then echo "✓ MANIFEST identique à celui publié ($BASE)"
  else echo "✗ MANIFEST différent de celui publié ($BASE)"; bad=1; fi
fi
[ "$bad" -eq 0 ] && echo "Installation conforme." || echo "Écarts trouvés : « install.sh --force » repose les fichiers d'origine."
exit "$bad"
