#!/bin/sh
# Construit dist/herdr-fg.tar.gz (paquet + lmstfy embarqué) et dist/install.sh (installation en une commande).
#   ./build.sh                     puis servir dist/ (ex. herdr.sdlc-forge.com)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); LMSTFY=${LMSTFY_SRC:-$HERE/../lmstfy}
V=$(date +%Y.%m.%d-%H%M)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/herdr-fg" "$HERE/dist"
( cd "$HERE" && tar -cf - --exclude=./dist --exclude=./vendor --exclude=./assets --exclude=./build.sh --exclude=./bootstrap.sh . ) | tar -xf - -C "$tmp/herdr-fg"
mkdir -p "$tmp/herdr-fg/vendor/lmstfy"
( cd "$LMSTFY" && tar -cf - --exclude=.git --exclude=node_modules --exclude=.lmstfy . ) | tar -xf - -C "$tmp/herdr-fg/vendor/lmstfy"
# La tuile lmstfy, sous le nom fg-lmstfy (titre gardé : « lmstfy »).
cp -R "$tmp/herdr-fg/vendor/lmstfy/mod/lmstfy" "$tmp/herdr-fg/mods/fg-lmstfy"
printf '%s\n' "$V" > "$tmp/herdr-fg/VERSION"
find "$tmp/herdr-fg" \( -name .DS_Store -o -name __pycache__ -o -name .git \) -prune -exec rm -rf {} +
tar -C "$tmp" -czf "$HERE/dist/herdr-fg.tar.gz" herdr-fg
cp "$HERE/bootstrap.sh" "$HERE/dist/install.sh"; printf '%s\n' "$V" > "$HERE/dist/version"
echo "herdr-fg.tar.gz $V ($(du -h "$HERE/dist/herdr-fg.tar.gz" | cut -f1))"
