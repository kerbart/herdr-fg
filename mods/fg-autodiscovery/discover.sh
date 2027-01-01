#!/bin/sh
# fg-discover — the fg-autodiscovery tile, without Herdr: which folders on this machine look like projects.
#   fg-discover [folder]           table of projects, grouped by your agent (folder: default ~)
#   fg-discover --json             JSON [{folder,name,why}] on stdout (also when stdout is not a terminal)
#   fg-discover --agent=claude     opencode, agy, claude, codex, gemini
#   fg-discover --raw              raw « days<TAB>kind<TAB>path » list, no agent (nothing leaves the machine)
#   fg-discover --version · fg-discover update
# Same scan and same question as the tile: only folder paths are sent, to your agent's provider.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
# Shared helpers (copied next to this script by build.sh; ../../lib in the source tree).
if [ -f "$HERE/ui.sh" ]; then . "$HERE/ui.sh"; else . "$HERE/../../lib/ui.sh"; fi
VERSION=$(cat "$HERE/VERSION" 2>/dev/null || echo dev)
MAX=12; AGENT=""; RAW=""; JSON=""; ROOT="$HOME"
usage() {
  cat <<'H'
fg-discover — find the projects on this machine

  Scans a folder (default: your home) for git repos and notes/ or transcripts/
  folders, then asks your coding agent to group them into projects (one agent
  only: the one you chose, else the first one installed; without an answer,
  one project per folder).
  Only folder paths are sent to the agent's provider, never file contents.

Usage
  fg-discover [folder]            readable table
  fg-discover --json              JSON for scripts
  fg-discover --raw               the scan only, no agent
  fg-discover --agent=<name>      opencode, agy, claude, codex or gemini
  fg-discover --version           installed version
  fg-discover update              update to the latest release

In Herdr, the Autodiscovery tile shows the same list: one click opens a space.
H
}
case "${1:-}" in
  update) shift; ui_init always; ui_self_update autodiscovery "$@"; exit $? ;;
  -v|--version) echo "fg-discover $VERSION"; exit 0 ;;
esac
for a in "$@"; do case "$a" in
  -h|--help) usage; exit 0 ;;
  --agent=*) AGENT=${a#--agent=} ;;
  --raw) RAW=1 ;;
  --json) JSON=1 ;;
  -*) echo "Unknown option: $a (try fg-discover --help)" >&2; exit 2 ;;
  *) ROOT=$(cd "$a" 2>/dev/null && pwd) || { echo "No such folder: $a" >&2; exit 2; } ;;
esac; done
[ -t 1 ] || JSON=1
[ -n "$AGENT" ] || AGENT=$(cat "${XDG_CONFIG_HOME:-$HOME/.config}/herdr-fg/agent" 2>/dev/null || true)

# Colours and progress only for a human on a terminal.
if [ -z "$JSON" ] && [ -z "$RAW" ] && [ -t 2 ]; then UI=1; B=$(printf '\033[1m'); D=$(printf '\033[2m'); O=$(printf '\033[38;5;202m'); G=$(printf '\033[32m'); R=$(printf '\033[0m'); else UI=""; B=""; D=""; O=""; G=""; R=""; fi
say() { [ -n "$UI" ] && printf '%s\n' "$*" >&2 || true; }
case "$ROOT" in "$HOME") SHOWN="~" ;; "$HOME"/*) SHOWN="~/${ROOT#"$HOME"/}" ;; *) SHOWN=$ROOT ;; esac

ui_init; ui_update_notice autodiscovery "$VERSION" fg-discover
say ""; say "${O}${B}fg-discover${R} ${D}· projects on this machine${R}"; say ""
say "  ${D}…${R} Scanning ${B}$SHOWN${R} for git repos, notes/ and transcripts/"
scan() {
  cd "$ROOT" || exit 1; now=$(date +%s)
  find . -maxdepth 4 \( -name Library -o -name node_modules -o -name Applications -o -name Music -o -name Pictures -o -name Movies -o -name Public -o -name Documents -o -name Desktop -o -name Downloads -o -path './.*' \) -prune -o -type d \( -name .git -o -name transcripts -o -name notes \) -print 2>/dev/null | while read -r m; do
    d=${m%/*}; d=${d#./}; [ -n "$d" ] && [ "$d" != "." ] || continue
    case "${m##*/}" in .git) k=git ;; *) k=notes ;; esac
    t=$(stat -c %Y "$ROOT/$d" 2>/dev/null || stat -f %m "$ROOT/$d"); printf '%s\t%s\t%s\n' $(( (now - t) / 86400 )) "$k" "$d"
  done | sort -u -t "$(printf '\t')" -k3,3 | sort -n | head -150
}
rows=$(scan)
[ -n "$RAW" ] && { printf '%s\n' "$rows"; exit 0; }
n=$(printf '%s' "$rows" | grep -c . || true)
[ -n "$UI" ] && printf '\033[1A\033[2K' >&2
say "  ${G}✓${R} Scanned ${B}$SHOWN${R} ${D}· $n candidate folders${R}"
[ "$n" -gt 0 ] || { [ -n "$JSON" ] && echo "[]"; say ""; say "  Nothing that looks like a project under $SHOWN."; say ""; exit 0; }

ask="You help tidy up a developer's machine. Here are folders found under $SHOWN (days since last change, kind: \"git\" = code repository, \"notes\" = folder with transcripts/ or notes/, relative path).
Group them into projects. Rule: one project = one root folder. Several repositories under the same parent (for example a client folder) form ONE project whose folder is that parent. A storage folder (projects, Developer, repos, Documents…) is never a project: each of its subfolders is one. Leave out copies, tests, downloads and dead-end tools. Keep at most $MAX projects, most recent first.
Use no tool, read no file. Answer only with a JSON array, no text around it, in English: [{\"folder\":\"relative path\",\"name\":\"short name\",\"why\":\"reason in 6 words max\"}]
$rows"

# Each agent as « one question, one answer », no tools, in an empty folder, no browser.
PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"; export PATH BROWSER=true
mkdir -p "$HOME/.cache/fg-autodiscovery"; cd "$HOME/.cache/fg-autodiscovery"
tmp=$(mktemp); pid=""; dog=""
# Agents run in the background, where sh makes them ignore Ctrl-C: stop them ourselves, then leave.
# An agent may be a wrapper (node…) or ignore TERM: take its children too, then KILL what is left.
tree() { echo "$1"; for c in $(pgrep -P "$1" 2>/dev/null); do tree "$c"; done; }
end() { l=$(tree "$1" | tr '\n' ' '); kill $l 2>/dev/null || true; sleep "$2"; kill -9 $l 2>/dev/null || true; }
stop() { [ -z "$dog" ] || kill "$dog" 2>/dev/null || true; [ -z "$pid" ] || end "$pid" 1; }
trap 'stop; rm -f "$tmp"' EXIT; trap 'exit 130' INT; trap 'exit 143' TERM
json=""; by=""; asked=""; t0=$(date +%s)
# One agent only, the chosen one (else the first one present): the paths never go to another provider.
if [ -z "$AGENT" ]; then for a in opencode agy claude codex gemini; do command -v "$a" >/dev/null 2>&1 && { AGENT=$a; break; }; done; fi
for a in $AGENT; do
  command -v "$a" >/dev/null 2>&1 || continue
  case "$a" in
    opencode) set -- opencode run "$ask" ;;
    agy) set -- agy -p --mode plan "$ask" ;;
    claude) set -- claude -p --tools "" "$ask" ;;
    codex) set -- codex exec --skip-git-repo-check --sandbox read-only "$ask" ;;
    gemini) set -- gemini -p "$ask" ;;
    *) continue ;;
  esac
  asked=$a; "$@" </dev/null >"$tmp" 2>/dev/null & pid=$!
  ( s=0; while [ $s -lt 120 ]; do sleep 1; s=$((s + 1)); done; end "$pid" 5 ) >/dev/null 2>&1 & dog=$!    # same 2 min limit as the tile
  if [ -n "$UI" ]; then
    i=0; s0=$(date +%s)
    while kill -0 "$pid" 2>/dev/null; do
      case $((i % 10)) in 0) c=⠋;; 1) c=⠙;; 2) c=⠹;; 3) c=⠸;; 4) c=⠼;; 5) c=⠴;; 6) c=⠦;; 7) c=⠧;; 8) c=⠇;; *) c=⠏;; esac
      printf '\r\033[2K  %s%s%s Asking %s%s%s to group them into projects %s%ss%s' "$O" "$c" "$R" "$B" "$a" "$R" "$D" "$(( $(date +%s) - s0 ))" "$R" >&2
      i=$((i + 1)); sleep 0.1
    done
    printf '\r\033[2K' >&2
  fi
  rc=0; { wait "$pid"; } 2>/dev/null || rc=$?; pid=""; kill "$dog" 2>/dev/null || true; { wait "$dog"; } 2>/dev/null || true; dog=""
  [ "$rc" -eq 0 ] || { say "  ${D}✗ $a did not answer${R}"; continue; }
  json=$(tr '\n' ' ' <"$tmp" | sed -n 's/.*\(\[ *{.*} *\]\).*/\1/p; s/.*\(\[ *\]\).*/\1/p' | head -1)
  [ -n "$json" ] && { by=$a; break; }
  say "  ${D}✗ $a gave no usable answer${R}"
done
if [ -n "$json" ]; then
  say "  ${G}✓${R} Grouped by ${B}$by${R} ${D}in $(( $(date +%s) - t0 ))s${R}"
else
  # No usable agent: simple grouping, one project per folder found.
  json=$(printf '%s\n' "$rows" | head -$MAX | awk -F'\t' 'BEGIN{printf "["} {gsub(/["\\]/, "\\\\&", $3); n=split($3,p,"/"); printf "%s{\"folder\":\"%s\",\"name\":\"%s\",\"why\":\"%s\"}", (NR>1?",":""), $3, p[n], ($2=="git"?"code repository":"project notes")} END{print "]"}')
  say "  ${D}!${R} No grouping by an agent: one project per folder found"
fi

[ -n "$JSON" ] && { printf '%s\n' "$json"; exit 0; }

# Readable table: one object per line, then name / folder / why.
printf '%s' "$json" | sed 's/},[[:space:]]*{/}\n{/g' | awk -v root="$SHOWN" -v B="$B" -v D="$D" -v O="$O" -v R="$R" '
  function f(k,   s) { s = $0; if (!match(s, "\"" k "\"[[:space:]]*:[[:space:]]*\"([^\"\\\\]|\\\\.)*\"")) return ""; s = substr(s, RSTART, RLENGTH); sub(/^"[^"]*"[[:space:]]*:[[:space:]]*"/, "", s); sub(/"$/, "", s)
    gsub(/\\\\/, "\001", s); gsub(/\\"/, "\"", s); gsub(/\001/, "\\", s); return s }
  { nm[NR] = f("name"); fo[NR] = (root == "~" ? "~/" : root "/") f("folder"); wh[NR] = f("why")
    if (length(nm[NR]) > wn) wn = length(nm[NR]); if (length(fo[NR]) > wf) wf = length(fo[NR]) }
  END {
    if (NR == 0 || (NR == 1 && nm[1] == "")) { print "\n  No project found.\n"; exit }
    if (wn < 4) wn = 4; if (wf < 6) wf = 6
    printf "\n  %s%d project%s%s %s· most recent first%s\n\n", B, NR, (NR > 1 ? "s" : ""), R, D, R
    printf "  %s%-" wn "s   %-" wf "s   %s%s\n", D, "NAME", "FOLDER", "WHY", R
    for (i = 1; i <= NR; i++) printf "  %s%-" wn "s%s   %-" wf "s   %s%s%s\n", B, nm[i], R, fo[i], D, wh[i], R
  }'
say ""
say "  ${D}Next:${R} open one in Herdr from the ${B}Autodiscovery${R} tile, or ${B}cd${R} into it and run ${B}lmstfy${R}."
if [ -n "$asked" ]; then to="$asked's provider"; else to="no agent"; fi
say "  ${D}Only folder paths were sent to $to, never file contents. JSON: fg-discover --json${R}"
say ""
