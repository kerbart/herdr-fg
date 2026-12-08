#!/bin/sh
# Publie herdr-fg : build, puis dist/ et les pages des tuiles sur sdlc-forge.com/herdr/, puis une release GitHub
# (kerbart/herdr-fg) avec les mêmes fichiers et le même SHA256SUMS : deux sources à comparer.
#   ./publish.sh              tout
#   ./publish.sh --no-release site seulement
# Le dépôt doit être poussé (la release pointe sur le commit de origin/main).
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE"
SITE=${HERDR_FG_SITE:-$HERE/../ps-forge-site/site/herdr}
./build.sh
V=$(cat dist/version)
mkdir -p "$SITE"
rsync -a --delete --exclude=/modules/ dist/ "$SITE/"
python3 tools/pages.py dist "$SITE"
echo "site : https://sdlc-forge.com/herdr/ ($V)"
[ "${1:-}" = "--no-release" ] && exit 0
[ -z "$(git status --porcelain)" ] || { echo "Dépôt non commité : release sautée." >&2; exit 1; }
git fetch -q origin && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "HEAD ≠ origin/main : pousse d'abord." >&2; exit 1; }
gh release create "v$V" --target main --title "herdr-fg $V" --notes "Sommes SHA-256 : SHA256SUMS (identique à https://sdlc-forge.com/herdr/SHA256SUMS). Vérifier une installation : herdr-fg-verify --online. Pages des tuiles : https://sdlc-forge.com/herdr/modules/" \
  dist/install.sh dist/herdr-fg.tar.gz dist/lmstfy.sh dist/lmstfy.tar.gz dist/MANIFEST.sha256 dist/SHA256SUMS dist/mods/*.tar.gz
