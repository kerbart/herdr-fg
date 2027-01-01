#!/bin/sh
# End-to-end test of herdr-fg on a fresh Ubuntu, as a normal user. BASE = where dist/ is served.
set -u
BASE=${HERDR_FG_BASE}; export HERDR_FG_BASE LMSTFY_BASE="$BASE"
PASS=0; FAIL=0
t() { if eval "$2" >/tmp/t.out 2>&1; then PASS=$((PASS+1)); echo "PASS  $1"; else FAIL=$((FAIL+1)); echo "FAIL  $1"; tail -15 /tmp/t.out | sed 's/^/      /'; fi; }
export PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"
cd "$HOME"

# OpenCode 2 reads auth.json when its background service first starts (during the install): sign in before it.
mkdir -p ~/.local/share/opencode ~/.config/opencode
cp /e2e/auth.json ~/.local/share/opencode/auth.json; cp /e2e/opencode.json ~/.config/opencode/opencode.json
echo "== 1. Full install, --agent=opencode (no tty)"
t "install.sh one-liner" "curl -fsSL $BASE/install.sh | sh -s -- --agent=opencode > /tmp/install.log 2>&1; rc=\$?; tail -25 /tmp/install.log; grep -q 'installing herdr' /tmp/install.log && [ \$rc -eq 0 ]"
cat /tmp/t.out | sed 's/^/      /' | tail -25
t "opencode installed" "command -v opencode && opencode --version"
t "node installed (pinned)" "node --version"
t "ctxq installed" "ctxq --version"
t "lmstfy installed" "lmstfy --version"
t "agent recorded" "grep -qx opencode ~/.config/herdr-fg/agent"
t "tiles in Herdr dir" "ls ~/.config/herdr-app/mods | tr '\n' ' ' | grep -q 'fg-agents fg-autodiscovery fg-brand fg-burn fg-ctxq fg-dock fg-lmstfy fg-transcripts'"
t "herdr-fg-verify --online" "herdr-fg-verify --online"
t "lmstfy MCP wired to opencode" "grep -rq lmstfy ~/.config/opencode/ 2>/dev/null"

echo "== 2. OpenCode signed in with OpenRouter"
t "opencode answers" "cd /tmp && timeout 120 opencode run 'Reply with the single word: pong' 2>&1 | tee /tmp/pong | grep -qi pong && grep -q glm /tmp/pong"

echo "== 3. Sample projects"
mkdir -p ~/projets/acme/api ~/projets/acme/web ~/projets/acme/transcripts ~/code/banque-onboarding ~/Downloads
for d in projets/acme/api projets/acme/web code/banque-onboarding; do (cd ~/$d && git init -q && git remote add origin https://github.com/acme/$(basename $d).git && echo "# $(basename $d)" > README.md && git -c user.email=t@t -c user.name=t add . && git -c user.email=t@t -c user.name=t commit -qm "ACME-142 init"); done
printf 'WEBVTT\n\n00:00:01.000 --> 00:00:06.000\n<v Alice Martin>We ship the API on Friday, Bob owns the release.</v>\n\n00:00:07.000 --> 00:00:12.000\n<v Bob Durand>OK. Hosting is still open, we decide at the steering committee on 15/12.</v>\n' > ~/Downloads/'Weekly sync.vtt'

echo "== 4. Tiles via their installed scripts (what the Herdr tiles run)"
M=~/.config/herdr-app/mods
t "autodiscovery --raw" "sh $M/fg-autodiscovery/discover.sh --raw | grep -q 'projets/acme'"
t "autodiscovery with opencode" "timeout 200 sh $M/fg-autodiscovery/discover.sh > /tmp/disc.json; grep -q acme /tmp/disc.json && ! grep -q '\"why\":\"code repository\"' /tmp/disc.json"   # that wording = the fallback without an agent
cat /tmp/disc.json | head -c 400; echo
t "burn probe.mjs (JSON)" "node $M/fg-burn/probe.mjs | grep -q '\"agents\"'"
t "burn counts opencode" "node $M/fg-burn/burn.mjs --json | tee /tmp/burn.json | grep -q OpenCode"
head -c 300 /tmp/burn.json; echo

echo "== 5. Standalone tiles (tile.sh, no Herdr)"
t "tile.sh burn" "curl -fsSL $BASE/tile.sh | sh -s -- burn && fg-burn | grep -q Burn"
t "tile.sh autodiscovery" "curl -fsSL $BASE/tile.sh | sh -s -- autodiscovery && fg-discover --raw | grep -q acme"
t "tile.sh transcripts" "curl -fsSL $BASE/tile.sh | sh -s -- transcripts && fg-transcripts list | grep -q 'Weekly sync'"
t "transcripts import" "fg-transcripts import ~/Downloads/'Weekly sync.vtt' ~/projets/acme | tee /tmp/name && ls ~/projets/acme/transcripts/*.md"
N=$(cat /tmp/name)
t "minutes written by opencode" "cd ~/projets/acme && timeout 300 opencode run \"\$(fg-transcripts prompt resume $N)\" >/tmp/oc.log 2>&1; test -s notes/$N.md && grep -qi -e friday -e vendredi notes/$N.md"
head -20 ~/projets/acme/notes/$N.md 2>/dev/null
t "tile.sh brand --herdr" "rm -rf $M/fg-brand && curl -fsSL $BASE/tile.sh | sh -s -- brand --herdr && test -f $M/fg-brand/logo-dark.png"
t "tile.sh --uninstall" "curl -fsSL $BASE/tile.sh | sh -s -- burn --uninstall && ! command -v fg-burn"
t "tile.sh rejects a bad checksum" "mkdir -p /tmp/bad/mods && curl -fsSL $BASE/SHA256SUMS | sed 's/^[0-9a-f]\{4\}/0000/' > /tmp/bad/SHA256SUMS && curl -fsSL $BASE/mods/fg-burn.tar.gz -o /tmp/bad/mods/fg-burn.tar.gz && curl -fsSL $BASE/tile.sh -o /tmp/bad/tile.sh && ! HERDR_FG_BASE=file:///tmp/bad sh /tmp/bad/tile.sh burn"

echo "== 6. ctxq and lmstfy"
t "ctxq index + search" "cd ~/projets/acme && ctxq index >/dev/null 2>&1 && ctxq search 'steering committee' | grep -q transcripts"
t "lmstfy detects GitHub + Jira key" "cd ~/projets/acme/api && lmstfy --json | tee /tmp/lm.json | grep -q github"
head -c 300 /tmp/lm.json; echo

echo "== 7. Tampering"
echo '// x' >> $M/fg-ctxq/main.js
t "herdr-fg-verify detects a modified tile" "! herdr-fg-verify"
t "install.sh --force repairs it" "sh ~/.local/share/herdr-fg/install.sh --force --agent=opencode --no-shell >/dev/null 2>&1; herdr-fg-verify"

echo; echo "RESULT: $PASS passed, $FAIL failed"
