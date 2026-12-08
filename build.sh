#!/bin/sh
# Construit dist/herdr-forge.tar.gz (paquet + lmstfy embarqué) et dist/install.sh (installation en une commande).
#   ./build.sh                     puis servir dist/ (ex. herdr.sdlc-forge.com)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); LMSTFY=${LMSTFY_SRC:-$HERE/../lmstfy}
V=$(date +%Y.%m.%d-%H%M)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/herdr-forge" "$HERE/dist"
( cd "$HERE" && tar -cf - --exclude=./dist --exclude=./vendor --exclude=./build.sh --exclude=./bootstrap.sh . ) | tar -xf - -C "$tmp/herdr-forge"
mkdir -p "$tmp/herdr-forge/vendor/lmstfy"
( cd "$LMSTFY" && tar -cf - --exclude=.git --exclude=node_modules --exclude=.lmstfy . ) | tar -xf - -C "$tmp/herdr-forge/vendor/lmstfy"
printf '%s\n' "$V" > "$tmp/herdr-forge/VERSION"
find "$tmp/herdr-forge" \( -name .DS_Store -o -name __pycache__ -o -name .git \) -prune -exec rm -rf {} +
tar -C "$tmp" -czf "$HERE/dist/herdr-forge.tar.gz" herdr-forge
cp "$HERE/bootstrap.sh" "$HERE/dist/install.sh"; printf '%s\n' "$V" > "$HERE/dist/version"
echo "herdr-forge.tar.gz $V ($(du -h "$HERE/dist/herdr-forge.tar.gz" | cut -f1))"
