#!/bin/sh
# Construit dist/ : herdr-fg.tar.gz (paquet + lmstfy embarqué), mods/<tuile>.tar.gz (chaque tuile seule),
# install.sh (installation en une commande), MANIFEST.sha256 (somme de chaque fichier) et SHA256SUMS (des archives).
#   ./build.sh                     puis servir dist/ (ex. herdr.sdlc-forge.com)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); LMSTFY=${LMSTFY_SRC:-$HERE/../lmstfy}
V=$(date +%Y.%m.%d-%H%M)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/herdr-fg"
( cd "$HERE" && tar -cf - --exclude=./dist --exclude=./vendor --exclude=./assets --exclude=./build.sh --exclude=./bootstrap.sh --exclude=./publish.sh --exclude=./tile.sh --exclude=./tests --exclude=./tools --exclude=./.git . ) | tar -xf - -C "$tmp/herdr-fg"
mkdir -p "$tmp/herdr-fg/vendor/lmstfy"
( cd "$LMSTFY" && tar -cf - --exclude=.git --exclude=node_modules --exclude=.lmstfy . ) | tar -xf - -C "$tmp/herdr-fg/vendor/lmstfy"
# La tuile lmstfy, sous le nom fg-lmstfy (titre gardé : « lmstfy »).
cp -R "$tmp/herdr-fg/vendor/lmstfy/mod/lmstfy" "$tmp/herdr-fg/mods/fg-lmstfy"
cp "$HERE/docs/fg-lmstfy.README.md" "$tmp/herdr-fg/mods/fg-lmstfy/README.md"; rm -rf "$tmp/herdr-fg/docs"
printf '%s\n' "$V" > "$tmp/herdr-fg/VERSION"
find "$tmp/herdr-fg" \( -name .DS_Store -o -name __pycache__ -o -name .git \) -prune -exec rm -rf {} +
# Sommes SHA-256 : une par tuile (mods/<tuile>/MANIFEST.sha256, vérifiable une fois posée), une pour tout le paquet.
sums() { find . -type f ! -name MANIFEST.sha256 | LC_ALL=C sort | sed 's|^\./||' | while IFS= read -r f; do printf '%s  %s\n' "$(sha "$f")" "$f"; done; }
sha() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
for m in "$tmp/herdr-fg/mods"/*/; do ( cd "$m" && sums > MANIFEST.sha256 ); done
( cd "$tmp/herdr-fg" && sums > MANIFEST.sha256 )
rm -rf "$HERE/dist"; mkdir -p "$HERE/dist/mods"
tar -C "$tmp" -czf "$HERE/dist/herdr-fg.tar.gz" herdr-fg
# Chaque tuile seule (Herdr sans le layout, ou harness autonome), avec son MANIFEST.sha256.
for m in "$tmp/herdr-fg/mods"/*/; do m=$(basename "$m"); tar -C "$tmp/herdr-fg/mods" -czf "$HERE/dist/mods/$m.tar.gz" "$m"; done
tar -C "$tmp/herdr-fg/vendor" -czf "$HERE/dist/lmstfy.tar.gz" lmstfy     # lmstfy seul, pour un harness sans Herdr
cp "$tmp/herdr-fg/vendor/lmstfy/install.sh" "$HERE/dist/lmstfy.sh"          # curl -fsSL …/herdr/lmstfy.sh | sh
cp "$HERE/tile.sh" "$HERE/dist/tile.sh"                                     # one tile on its own
cp "$HERE/bootstrap.sh" "$HERE/dist/install.sh"; printf '%s\n' "$V" > "$HERE/dist/version"
cp "$tmp/herdr-fg/MANIFEST.sha256" "$HERE/dist/MANIFEST.sha256"
( cd "$HERE/dist" && for f in install.sh tile.sh herdr-fg.tar.gz lmstfy.sh lmstfy.tar.gz MANIFEST.sha256 mods/*.tar.gz; do printf '%s  %s\n' "$(sha "$f")" "$f"; done > SHA256SUMS )
cat "$HERE/dist/SHA256SUMS"
echo "herdr-fg.tar.gz $V ($(du -h "$HERE/dist/herdr-fg.tar.gz" | cut -f1))"
