#!/bin/sh
# One SDLC Forge tile, on its own — downloaded, SHA-256 checked, installed.
#   curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn            # without Herdr: the fg-burn command
#   curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn --herdr    # in Herdr: the tile, for your layout
#   curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn --uninstall
# Tiles: autodiscovery (fg-discover), burn (fg-burn), transcripts (fg-transcripts), ctxq, lmstfy, brand (Herdr only).
set -eu
BASE=${HERDR_FG_BASE:-https://sdlc-forge.com/herdr}
LIB="$HOME/.local/share/herdr-fg-tiles"; BIN="$HOME/.local/bin"; HERDR=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
T=""; MODE=cli
for a in "$@"; do case "$a" in --herdr) MODE=herdr ;; --uninstall) MODE=rm ;; -*) echo "Unknown option: $a" >&2; exit 2 ;; *) T=${a#fg-} ;; esac; done
case "$T" in
  autodiscovery|discover) M=fg-autodiscovery; CMD=fg-discover; RUN='exec sh "$D/discover.sh" "$@"' ;;
  burn) M=fg-burn; CMD=fg-burn; RUN='exec node "$D/burn.mjs" "$@"'; NODE=1 ;;
  transcripts) M=fg-transcripts; CMD=fg-transcripts; RUN='exec node "$D/transcripts.mjs" "$@"'; NODE=1 ;;
  ctxq) M=fg-ctxq; CMD="" ;; lmstfy) M=fg-lmstfy; CMD="" ;; brand) M=fg-brand; CMD="" ;;
  *) echo "Which tile? autodiscovery, burn, transcripts, ctxq, lmstfy, brand" >&2; exit 2 ;;
esac
ok() { printf '  \033[32m✓\033[0m %s\n' "$1"; }
die() { printf '  \033[31m✗\033[0m %s\n' "$1" >&2; exit 1; }
sha() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }

if [ "$MODE" = rm ]; then
  rm -rf "${LIB:?}/$M" "$HERDR/mods/$M"; [ -n "$CMD" ] && rm -f "$BIN/$CMD"
  ok "$M removed (remember to drop its block from your Herdr layout)"; exit 0
fi

# ctxq and lmstfy have their own installers (which verify their own checksums).
if [ "$MODE" = cli ]; then case "$M" in
  fg-ctxq) curl -fsSL https://ctxq.dev/install.sh | sh; exit 0 ;;
  fg-lmstfy) curl -fsSL "$BASE/lmstfy.sh" | sh -s -- --no-mod; exit 0 ;;
  fg-brand) die "brand is a Herdr header only: add --herdr" ;;
esac; fi
[ "$MODE" = herdr ] && [ "$M" = fg-lmstfy ] && ! command -v lmstfy >/dev/null 2>&1 && { curl -fsSL "$BASE/lmstfy.sh" | sh -s -- --no-mod; }

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
curl -fsSL "$BASE/SHA256SUMS" -o "$tmp/SHA256SUMS" || die "cannot reach $BASE"
curl -fsSL "$BASE/mods/$M.tar.gz" -o "$tmp/$M.tar.gz" || die "cannot download $M.tar.gz"
want=$(sed -n "s|^\([0-9a-f]\{64\}\)  mods/$M\.tar\.gz\$|\1|p" "$tmp/SHA256SUMS"); got=$(sha "$tmp/$M.tar.gz")
[ -n "$want" ] && [ "$got" = "$want" ] || die "SHA-256 mismatch for $M.tar.gz (expected ${want:-?}, got $got)"
ok "$M.tar.gz SHA-256 $got"
tar -xzf "$tmp/$M.tar.gz" -C "$tmp"
( cd "$tmp/$M" && while IFS= read -r l; do [ "$(sha "${l#*  }")" = "${l%%  *}" ] || exit 1; done < MANIFEST.sha256 ) || die "a file of $M does not match its MANIFEST.sha256"
ok "$(wc -l < "$tmp/$M/MANIFEST.sha256" | tr -d ' ') files match MANIFEST.sha256"

if [ "$MODE" = herdr ]; then
  mkdir -p "$HERDR/mods"; rm -rf "${HERDR:?}/mods/$M"; mv "$tmp/$M" "$HERDR/mods/$M"
  ok "tile → $HERDR/mods/$M"
  command -v herdr-app >/dev/null 2>&1 && { herdr-app check "$HERDR/mods/$M" >/dev/null 2>&1 && ok "herdr-app check" || echo "  ! herdr-app check reported a problem"; }
  echo "  Add it to a layout ($HERDR/layouts/<layout>.json), then ctrl-shift-L:"
  echo "    { \"id\": \"$M\", \"type\": \"block\", \"content\": { \"mod\": \"$M\" } }"
  exit 0
fi
[ -n "${NODE:-}" ] && ! command -v node >/dev/null 2>&1 && echo "  ! $CMD needs Node.js ≥ 20 (https://nodejs.org)"
mkdir -p "$LIB" "$BIN"; rm -rf "${LIB:?}/$M"; mv "$tmp/$M" "$LIB/$M"
printf '#!/bin/sh\nD="%s"\n%s\n' "$LIB/$M" "$RUN" > "$BIN/$CMD"; chmod +x "$BIN/$CMD"
ok "$CMD → $BIN/$CMD"
case ":$PATH:" in *":$BIN:"*) ;; *) echo "  ! add ~/.local/bin to your PATH: export PATH=\"\$HOME/.local/bin:\$PATH\"" ;; esac
echo "  Try: $CMD --help"
