#!/bin/sh
# Builds dist/:
#   herdr-fg.tar.gz (layout package + lmstfy embedded), mods/<tile>.tar.gz (each tile alone), lmstfy.tar.gz,
#   install.sh (= www/herdr/install.sh), tile.sh + lmstfy.sh (relays for the older addresses), MANIFEST.sha256, SHA256SUMS
#   www/<tool>/install.sh + version — one installer per tool (herdr ctxq lmstfy autodiscovery burn transcripts brand),
#   all generated from tools/install.in.sh, with lib/ui.sh, lib/tools.sh and the sdlc-forge command inlined.
#   www/lmstfy/ — lmstfy.tar.gz + its own SHA256SUMS (assets of the kerbart/lmstfy release).
# Shared helpers lib/ui.sh, lib/ui.mjs and lib/update-chip.js are copied into each package that uses them (no network
# dependency). Tiles get their own version (tools/tile-versions, see below); the layout and www/herdr/version get the date.
#   ./build.sh            then ./publish.sh
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); LMSTFY=${LMSTFY_SRC:-$HERE/../lmstfy}
V=$(date +%Y.%m.%d-%H%M)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/herdr-fg"
( cd "$HERE" && tar -cf - --exclude=./dist --exclude=./vendor --exclude=./assets --exclude=./build.sh --exclude=./bootstrap.sh --exclude=./publish.sh --exclude=./tile.sh --exclude=./tests --exclude=./tools --exclude=./lib --exclude=./CONVENTIONS.md --exclude=gpui-kit.d.ts --exclude=./.git . ) | tar -xf - -C "$tmp/herdr-fg"
mkdir -p "$tmp/herdr-fg/vendor/lmstfy"
( cd "$LMSTFY" && tar -cf - --exclude=.git --exclude=node_modules --exclude=.lmstfy --exclude=gpui-kit.d.ts . ) | tar -xf - -C "$tmp/herdr-fg/vendor/lmstfy"
# The lmstfy tile, as fg-lmstfy (title kept: « lmstfy »).
cp -R "$tmp/herdr-fg/vendor/lmstfy/mod/lmstfy" "$tmp/herdr-fg/mods/fg-lmstfy"
cp "$HERE/docs/fg-lmstfy.README.md" "$tmp/herdr-fg/mods/fg-lmstfy/README.md"; rm -rf "$tmp/herdr-fg/docs"
printf '%s\n' "$V" > "$tmp/herdr-fg/VERSION"
# Shared helpers + version, into each package. lmstfy keeps a committed copy of ui.mjs: refreshed here, flagged if stale.
cmp -s "$HERE/lib/ui.mjs" "$LMSTFY/lib/ui.mjs" || echo "! $LMSTFY/lib/ui.mjs differs from lib/ui.mjs: the package gets lib/ui.mjs; commit the copy in lmstfy" >&2
cp "$HERE/lib/ui.mjs" "$tmp/herdr-fg/vendor/lmstfy/lib/ui.mjs"
cmp -s "$HERE/lib/update-chip.js" "$LMSTFY/mod/lmstfy/update-chip.js" || echo "! $LMSTFY/mod/lmstfy/update-chip.js differs from lib/update-chip.js: commit the copy in lmstfy" >&2
cp "$HERE/lib/update-chip.js" "$tmp/herdr-fg/vendor/lmstfy/mod/lmstfy/update-chip.js"
cp "$HERE/lib/ui.sh" "$tmp/herdr-fg/mods/fg-autodiscovery/ui.sh"
for m in fg-burn fg-transcripts; do cp "$HERE/lib/ui.mjs" "$tmp/herdr-fg/mods/$m/ui.mjs"; done
# fg-dock et fg-agents n'existent qu'avec le layout : pas de pastille de mise à jour à elles.
for m in "$tmp/herdr-fg/mods"/*/; do case "$(basename "$m")" in fg-dock|fg-agents) ;; *) cp "$HERE/lib/update-chip.js" "$m/update-chip.js" ;; esac; done
LV=$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' "$LMSTFY/package.json" | head -n 1)
find "$tmp/herdr-fg" \( -name .DS_Store -o -name __pycache__ -o -name .git \) -prune -exec rm -rf {} +
sums() { find . -type f ! -name MANIFEST.sha256 | LC_ALL=C sort | sed 's|^\./||' | while IFS= read -r f; do printf '%s  %s\n' "$(sha "$f")" "$f"; done; }
sha() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
# Each tile has its own version, which changes only when the tile's files change (shared helpers included), so a
# release does not flag every tile as updatable. tools/tile-versions (committed) keeps « tile version content-hash »:
# same content as recorded → same version; different → this build's date. The layout itself keeps $V.
TV="$HERE/tools/tile-versions"
tilehash() { ( cd "$1" && find . -type f ! -name VERSION ! -name MANIFEST.sha256 ! -name gpui-kit.d.ts | LC_ALL=C sort |
  while IFS= read -r f; do printf '%s  %s\n' "$(sha "$f")" "$f"; done ) > "$tmp/tilehash"; sha "$tmp/tilehash"; }
printf '# tile  version  content-sha256 — written by build.sh (per-tile versions), commit it with the tiles\n' > "$tmp/tile-versions"
for m in "$tmp/herdr-fg/mods"/*/; do
  n=$(basename "$m"); h=$(tilehash "$m")
  tv=$(awk -v n="$n" -v h="$h" '$1 == n && $3 == h { print $2; exit }' "$TV" 2>/dev/null || true)
  printf '%s  %s  %s\n' "$n" "${tv:-$V}" "$h" >> "$tmp/tile-versions"
  printf '%s\n' "${tv:-$V}" > "$m/VERSION"
done
cmp -s "$tmp/tile-versions" "$TV" || cp "$tmp/tile-versions" "$TV"
tile_version() { awk -v n="$1" '$1 == n { print $2; exit }' "$TV"; }
sf_mod() { case "$1" in autodiscovery) echo fg-autodiscovery ;; *) echo "fg-$1" ;; esac; }   # burn → fg-burn, brand → fg-brand
# SHA-256 sums: one per tile (mods/<tile>/MANIFEST.sha256, checkable once installed), one for the whole package.
for m in "$tmp/herdr-fg/mods"/*/; do ( cd "$m" && sums > MANIFEST.sha256 ); done
( cd "$tmp/herdr-fg" && sums > MANIFEST.sha256 )
rm -rf "$HERE/dist"; mkdir -p "$HERE/dist/mods"
tar -C "$tmp" -czf "$HERE/dist/herdr-fg.tar.gz" herdr-fg
# Each tile alone (Herdr without the layout, or a standalone command), with its MANIFEST.sha256.
for m in "$tmp/herdr-fg/mods"/*/; do m=$(basename "$m"); tar -C "$tmp/herdr-fg/mods" -czf "$HERE/dist/mods/$m.tar.gz" "$m"; done
tar -C "$tmp/herdr-fg/vendor" -czf "$HERE/dist/lmstfy.tar.gz" lmstfy     # lmstfy alone (release of kerbart/lmstfy)

# ── Installers: one template, one script per tool ─────────────────────────────────────────────────────────────
# inline <file>: replaces the lines @@UI@@ / @@TOOLS@@ / @@SDLC_FORGE_CMD@@ by the files, @@VERSION@@ / @@TOOL@@ by values.
inline() {
  awk -v ui="$HERE/lib/ui.sh" -v tools="$HERE/lib/tools.sh" -v cmd="${SFCMD:-/dev/null}" '
    function cat(f,   l) { while ((getline l < f) > 0) print l; close(f) }
    $0 == "@@UI@@" { cat(ui); next } $0 == "@@TOOLS@@" { cat(tools); next } $0 == "@@SDLC_FORGE_CMD@@" { cat(cmd); next } { print }' "$1" |
    sed "s/@@VERSION@@/$V/g; s/@@TOOL@@/${2:-}/g"
}
SFCMD="" inline "$HERE/tools/sdlc-forge.in.sh" > "$tmp/sdlc-forge"
grep -q '^__SDLC_FORGE_CMD__$' "$tmp/sdlc-forge" && { echo "sdlc-forge.in.sh must not contain the heredoc marker" >&2; exit 1; }
for t in herdr ctxq lmstfy autodiscovery burn transcripts brand; do
  mkdir -p "$HERE/dist/www/$t"
  SFCMD="$tmp/sdlc-forge" inline "$HERE/tools/install.in.sh" "$t" > "$HERE/dist/www/$t/install.sh"
  sh -n "$HERE/dist/www/$t/install.sh"
  case "$t" in                                    # ctxq: written by publish.sh from its own release
    ctxq) ;; lmstfy) printf '%s\n' "$LV" > "$HERE/dist/www/$t/version" ;; herdr) printf '%s\n' "$V" > "$HERE/dist/www/$t/version" ;;
    *) tile_version "$(sf_mod "$t")" > "$HERE/dist/www/$t/version" ;;   # a tile: its own version
  esac
done
cp "$tmp/sdlc-forge" "$HERE/dist/www/sdlc-forge.sh"                           # for reading; installed by every installer
cp "$HERE/dist/lmstfy.tar.gz" "$HERE/dist/www/lmstfy/lmstfy.tar.gz"
( cd "$HERE/dist/www/lmstfy" && printf '%s  %s\n' "$(sha lmstfy.tar.gz)" lmstfy.tar.gz > SHA256SUMS )
cp "$HERE/dist/www/herdr/install.sh" "$HERE/dist/install.sh"; printf '%s\n' "$V" > "$HERE/dist/version"
cp "$HERE/tile.sh" "$HERE/dist/tile.sh"                                        # relay → /<tile>/install.sh
cp "$HERE/tools/lmstfy-relay.sh" "$HERE/dist/lmstfy.sh"                        # relay → /lmstfy/install.sh
cp "$tmp/herdr-fg/MANIFEST.sha256" "$HERE/dist/MANIFEST.sha256"
( cd "$HERE/dist" && for f in install.sh tile.sh herdr-fg.tar.gz lmstfy.sh lmstfy.tar.gz MANIFEST.sha256 mods/*.tar.gz; do printf '%s  %s\n' "$(sha "$f")" "$f"; done > SHA256SUMS )
echo "herdr-fg $V ($(du -h "$HERE/dist/herdr-fg.tar.gz" | cut -f1)) · lmstfy $LV · installers: $(ls "$HERE/dist/www" | grep -v '\.sh$' | tr '\n' ' ')"
