#!/bin/sh
# Publishes everything in one go:
#   1. build (./build.sh)
#   2. commit (if the tree is dirty: -m "message" required) + push of herdr-fg
#   3. GitHub release of herdr-fg (v<date>): layout package, each tile, relays, MANIFEST.sha256, SHA256SUMS
#   4. GitHub release of lmstfy (v<package.json version>) when that version is not released yet
#   5. sdlc-forge.com mirror: /herdr/ (= the release), /<tool>/install.sh + version, /lmstfy/ and /ctxq/ (release assets)
# The installers read GitHub first, the mirror second: the release goes out before the mirror announces the version.
#   ./publish.sh [-m "commit message"]
#   ./publish.sh --site-only       mirror only, no commit or release (emergency: GitHub and the site then differ)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE"
SITE_ROOT=${SDLC_FORGE_SITE:-$HERE/../ps-forge-site/site}
LMSTFY=${LMSTFY_SRC:-$HERE/../lmstfy}
MSG=""; SITE_ONLY=""
while [ $# -gt 0 ]; do case "$1" in
  -m) MSG=${2:?-m needs a message}; shift 2 ;;
  --site-only) SITE_ONLY=1; shift ;;
  *) echo "Unknown option: $1 (usage: ./publish.sh [-m \"message\"] [--site-only])" >&2; exit 2 ;;
esac; done

./build.sh
V=$(cat dist/version); LV=$(cat dist/www/lmstfy/version)

if [ -z "$SITE_ONLY" ]; then
  # 2. herdr-fg: commit + push.
  if [ -n "$(git status --porcelain)" ]; then
    [ -n "$MSG" ] || { echo "Uncommitted changes: pass -m \"message\" (or commit first)." >&2; exit 1; }
    git add -A && git commit -q -m "$MSG

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  fi
  git push -q origin HEAD:main
  [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "HEAD ≠ origin/main after push." >&2; exit 1; }
  # 3. herdr-fg release (flat asset names: mods/fg-burn.tar.gz → fg-burn.tar.gz; SHA256SUMS matches either form).
  gh release create "v$V" --target main --title "herdr-fg $V" --notes "Install the Herdr layout: \`curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh\`
One tool on its own: \`curl -fsSL https://sdlc-forge.com/<tool>/install.sh | sh\` — autodiscovery, burn, transcripts (add \`-s -- --herdr\` for the tile).
Update everything installed: \`sdlc-forge update\`." \
    dist/install.sh dist/tile.sh dist/herdr-fg.tar.gz dist/lmstfy.sh dist/lmstfy.tar.gz dist/MANIFEST.sha256 dist/SHA256SUMS dist/mods/*.tar.gz
  echo "release: https://github.com/kerbart/herdr-fg/releases/tag/v$V"
  # 4. lmstfy release, once per version. Its repo must be committed and pushed.
  if gh release view "v$LV" -R kerbart/lmstfy >/dev/null 2>&1; then
    git -C "$LMSTFY" fetch -q --tags origin
    [ "$(git -C "$LMSTFY" rev-parse HEAD)" = "$(git -C "$LMSTFY" rev-parse "v$LV^{commit}" 2>/dev/null)" ] || \
      echo "! lmstfy changed since v$LV: bump its package.json version to release it (the layout embeds it anyway)." >&2
    LM_NEW=""
  else
    [ -z "$(git -C "$LMSTFY" status --porcelain)" ] || { echo "lmstfy has uncommitted changes: commit them, then ./publish.sh again." >&2; exit 1; }
    git -C "$LMSTFY" push -q origin HEAD:main
    gh release create "v$LV" -R kerbart/lmstfy --target main --title "lmstfy $LV" --notes "Install: \`curl -fsSL https://sdlc-forge.com/lmstfy/install.sh | sh\` (\`-s -- --herdr\` for the Herdr tile). Update: \`lmstfy update\`." \
      dist/www/lmstfy/lmstfy.tar.gz dist/www/lmstfy/SHA256SUMS
    echo "release: https://github.com/kerbart/lmstfy/releases/tag/v$LV"; LM_NEW=1
  fi
fi

# 5. Mirror on sdlc-forge.com (Caddy serves the folder as is).
mkdir -p "$SITE_ROOT/herdr"
rsync -a --delete --exclude=/modules/ --exclude=/www/ dist/ "$SITE_ROOT/herdr/"
for t in herdr autodiscovery burn transcripts brand; do
  mkdir -p "$SITE_ROOT/$t"; cp dist/www/$t/install.sh "$SITE_ROOT/$t/install.sh.new" && mv "$SITE_ROOT/$t/install.sh.new" "$SITE_ROOT/$t/install.sh"
  [ "$t" = herdr ] || cp dist/www/$t/version "$SITE_ROOT/$t/version"
done
# lmstfy: the files of its release (new: the ones just uploaded; otherwise those already mirrored, or downloaded).
mkdir -p "$SITE_ROOT/lmstfy"
if [ -n "${LM_NEW:-}" ] || { [ -n "$SITE_ONLY" ] && ! gh release view "v$LV" -R kerbart/lmstfy >/dev/null 2>&1; }; then
  cp dist/www/lmstfy/lmstfy.tar.gz dist/www/lmstfy/SHA256SUMS "$SITE_ROOT/lmstfy/"
elif [ "$(cat "$SITE_ROOT/lmstfy/version" 2>/dev/null)" != "$LV" ] || [ ! -f "$SITE_ROOT/lmstfy/lmstfy.tar.gz" ]; then
  gh release download "v$LV" -R kerbart/lmstfy -D "$SITE_ROOT/lmstfy" --clobber -p lmstfy.tar.gz -p SHA256SUMS
fi
cp dist/www/lmstfy/install.sh dist/www/lmstfy/version "$SITE_ROOT/lmstfy/"
# ctxq: the latest kerbart/ctxq release, mirrored when it changes.
CV=$(gh release view -R kerbart/ctxq --json tagName -q .tagName 2>/dev/null | sed 's/^v//')
mkdir -p "$SITE_ROOT/ctxq"
if [ -n "$CV" ] && [ "$(cat "$SITE_ROOT/ctxq/version" 2>/dev/null)" != "$CV" ]; then
  gh release download "v$CV" -R kerbart/ctxq -D "$SITE_ROOT/ctxq" --clobber -p 'ctxq-*.tar.gz' -p SHA256SUMS
  printf '%s\n' "$CV" > "$SITE_ROOT/ctxq/version"
fi
cp dist/www/ctxq/install.sh "$SITE_ROOT/ctxq/install.sh"
# Pages: after the version files above, which they show.
python3 tools/pages.py dist "$SITE_ROOT/herdr"
# robots.txt, sitemap.xml, llms.txt of the site, from the pages just written (generator kept with the site).
if [ -f "$SITE_ROOT/../seo.py" ]; then python3 "$SITE_ROOT/../seo.py"; fi
echo "online: https://sdlc-forge.com/{herdr,ctxq,lmstfy,autodiscovery,burn,transcripts}/install.sh · herdr-fg $V · lmstfy $LV · ctxq ${CV:-?}"
