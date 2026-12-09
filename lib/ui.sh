# shellcheck shell=sh
# sdlc forge — shared terminal UI for POSIX sh: installers, fg-discover, the sdlc-forge command.
# Source it (or let build.sh inline it). No dependencies; works with dash, bash 3.2 (macOS), zsh, busybox ash.
# Rules (see CONVENTIONS.md): everything for humans goes to stderr, stdout stays clean for data (table, --json);
# colours only on a terminal and never with NO_COLOR; every function returns 0 so `set -e` callers stay alive.
# Canonical copy: herdr-fg/lib/ui.sh. build.sh copies it into each package — do not edit the copies.

SDLC_FORGE_BASE=${SDLC_FORGE_BASE:-https://sdlc-forge.com}

# ui_init [always] — "always": print the steps even when stderr is not a terminal (installers, CI logs).
# Without it (CLIs), progress is shown only to a human on a terminal.
ui_init() {
  UI_TTY=""; [ -t 2 ] && UI_TTY=1
  UI_ON=$UI_TTY; [ "${1:-}" = always ] && UI_ON=1
  if [ -n "$UI_TTY" ] && [ -z "${NO_COLOR:-}" ] && [ "${TERM:-}" != dumb ]; then
    UI_B=$(printf '\033[1m'); UI_D=$(printf '\033[2m'); UI_G=$(printf '\033[32m'); UI_R=$(printf '\033[31m')
    UI_Y=$(printf '\033[33m'); UI_O=$(printf '\033[38;5;202m'); UI_N=$(printf '\033[0m')
  else UI_B=""; UI_D=""; UI_G=""; UI_R=""; UI_Y=""; UI_O=""; UI_N=""; fi
  UI_EL=""; [ -n "$UI_TTY" ] && UI_EL=$(printf '\r\033[2K')   # line erase: terminals only, colours or not
  UI_LOG=${UI_LOG:-${XDG_STATE_HOME:-$HOME/.local/state}/sdlc-forge/sdlc-forge.log}
  return 0
}

ui_say()    { if [ -n "${UI_ON:-}" ]; then printf '%s\n' "$*" >&2; fi; return 0; }
ui_header() { ui_say ""; ui_say "  ${UI_O}▍${UI_N} ${UI_B}sdlc forge${UI_N} ${UI_D}·${UI_N} $*"; ui_say ""; }
ui_ok()     { ui_say "${UI_EL}  ${UI_G}✓${UI_N} $*"; }
ui_skip()   { ui_say "${UI_EL}  ${UI_D}· $*${UI_N}"; }
ui_warn()   { ui_say "${UI_EL}  ${UI_Y}!${UI_N} $*"; }
ui_note()   { ui_say "    ${UI_D}$*${UI_N}"; }
ui_next()   { ui_say ""; ui_say "  ${UI_D}Next:${UI_N} $*"; }
ui_try()    { ui_say ""; ui_say "  Try: ${UI_B}$*${UI_N}"; }
# Errors are always printed, terminal or not.
ui_fail()   { printf '%s\n' "${UI_EL:-}  ${UI_R:-}✗${UI_N:-} $*" >&2; return 0; }
# ui_die "message" ["command to try"] [exit code, default 1]
ui_die()    { ui_fail "$1"; if [ -n "${2:-}" ]; then printf '    Try: %s\n' "$2" >&2; fi; exit "${3:-1}"; }

ui_log() { mkdir -p "${UI_LOG%/*}" 2>/dev/null && printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >>"$UI_LOG" 2>/dev/null; return 0; }

# ui_wait "label" pid — spinner with seconds while pid runs (terminal only); returns the exit code of pid.
ui_wait() {
  _l=$1; _p=$2
  if [ -n "${UI_TTY:-}" ] && [ -n "${UI_ON:-}" ]; then
    _i=0; _t0=$(date +%s)
    while kill -0 "$_p" 2>/dev/null; do
      case $((_i % 10)) in 0) _c=⠋;; 1) _c=⠙;; 2) _c=⠹;; 3) _c=⠸;; 4) _c=⠼;; 5) _c=⠴;; 6) _c=⠦;; 7) _c=⠧;; 8) _c=⠇;; *) _c=⠏;; esac
      printf '%s  %s%s%s %s %s%ss%s' "$UI_EL" "$UI_O" "$_c" "$UI_N" "$_l" "$UI_D" "$(( $(date +%s) - _t0 ))" "$UI_N" >&2
      _i=$((_i + 1)); sleep 0.1 2>/dev/null || sleep 1
    done
    printf '%s' "$UI_EL" >&2
  fi
  _rc=0; wait "$_p" || _rc=$?
  return "$_rc"
}

# ui_run "label" command… — runs the command (output to the log), spinner meanwhile, then ✓ label or ✗ label
# with the last log lines. Returns the command's exit code.
ui_run() {
  _label=$1; shift; ui_log "$_label :: $*"
  mkdir -p "${UI_LOG%/*}" 2>/dev/null || true
  "$@" >>"$UI_LOG" 2>&1 </dev/null &
  _rc=0; ui_wait "$_label" $! || _rc=$?
  if [ "$_rc" -eq 0 ]; then ui_ok "$_label"; return 0; fi
  ui_fail "$_label"
  tail -n 5 "$UI_LOG" 2>/dev/null | sed "s/^/    /" >&2
  printf '    full log: %s\n' "$UI_LOG" >&2
  return "$_rc"
}

# ui_table — tab-separated rows on stdin, first row = column names; aligned table on stdout.
ui_table() {
  awk -F'\t' -v B="${UI_B:-}" -v D="${UI_D:-}" -v N="${UI_N:-}" '
    { for (i = 1; i <= NF; i++) { c[NR, i] = $i; if (length($i) > w[i]) w[i] = length($i) } if (NF > nf) nf = NF }
    END {
      for (r = 1; r <= NR; r++) {
        line = "  "
        for (i = 1; i <= nf; i++) {
          v = (r == 1 ? toupper(c[r, i]) : c[r, i]); pad = (i < nf ? sprintf("%-" w[i] "s   ", v) : v)
          line = line (r == 1 ? D pad N : (i == 1 ? B pad N : pad))
        }
        print line
      }
    }'
}

# ui_want_json "$@" — sets UI_JSON=1 if --json is among the arguments or stdout is not a terminal.
ui_want_json() { UI_JSON=""; [ -t 1 ] || UI_JSON=1; for _a in "$@"; do [ "$_a" = --json ] && UI_JSON=1; done; return 0; }
# ui_json_str "text" — the text as a JSON string (quotes included).
ui_json_str() { printf '"%s"' "$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr -d '\n\r')"; }

# ui_vercmp a b — prints 1 if a > b, 0 if equal, -1 if a < b. Numeric fields left to right (3.0.10 > 3.0.9,
# 2026.12.09-1848 < 2026.12.10-0900); a leading "v" is ignored.
ui_vercmp() {
  awk -v a="${1#v}" -v b="${2#v}" 'BEGIN {
    na = split(a, x, /[^0-9]+/); nb = split(b, y, /[^0-9]+/); n = (na > nb ? na : nb)
    for (i = 1; i <= n; i++) { p = x[i] + 0; q = y[i] + 0; if (p > q) { print 1; exit } if (p < q) { print -1; exit } }
    print 0 }'
}

# ui_update_notice <tool> <current version> [command] — passive check, at most once a day, never blocking:
# reads ~/.cache/sdlc-forge/<tool>.update-check (line 1 = time of last check, line 2 = latest version seen);
# when it is older than a day, refreshes it in the background (sdlc-forge.com/<tool>/version, 3 s max, silent).
# Prints « <command> X is available (you have Y) — run: <command> update » from the cache, on a terminal only.
# Off with SDLC_FORGE_QUIET=1, in CI, or when stdout/stderr is not a terminal.
ui_update_notice() {
  _t=$1; _cur=$2; _cmd=${3:-$1}
  [ -t 1 ] && [ -t 2 ] || return 0
  [ -z "${SDLC_FORGE_QUIET:-}" ] && [ -z "${CI:-}" ] || return 0
  case "$_cur" in ""|dev|"?") return 0 ;; esac
  _c="${XDG_CACHE_HOME:-$HOME/.cache}/sdlc-forge/$_t.update-check"
  _now=$(date +%s); _ts=0; _lv=""
  if [ -f "$_c" ]; then { read -r _ts || true; read -r _lv || true; } <"$_c"; fi
  case "$_ts" in ""|*[!0-9]*) _ts=0 ;; esac
  if [ $((_now - _ts)) -ge 86400 ] && command -v curl >/dev/null 2>&1; then
    ( _v=$(curl -fsS --max-time 3 "$SDLC_FORGE_BASE/$_t/version" 2>/dev/null | head -n 1 | tr -d ' \r')
      case "$_v" in ""|*[!0-9A-Za-z.+-]*) _v=$_lv ;; esac
      mkdir -p "${_c%/*}" && printf '%s\n%s\n' "$_now" "$_v" >"$_c.$$" && mv "$_c.$$" "$_c" ) >/dev/null 2>&1 </dev/null &
  fi
  if [ -n "$_lv" ] && [ "$(ui_vercmp "$_lv" "$_cur")" = 1 ]; then
    printf '%s\n' "${UI_D:-}$_cmd $_lv is available (you have $_cur) — run: ${UI_N:-}${UI_B:-}$_cmd update${UI_N:-}" >&2
  fi
  return 0
}

# ui_mark_checked <tool> <version> — after an install/update: the cache says « checked now, latest = this ».
ui_mark_checked() {
  _c="${XDG_CACHE_HOME:-$HOME/.cache}/sdlc-forge/$1.update-check"
  { mkdir -p "${_c%/*}" && printf '%s\n%s\n' "$(date +%s)" "$2" >"$_c"; } 2>/dev/null || true
  return 0
}

# ui_self_update <tool> [options…] — `<command> update`: runs the tool's installer from the latest release with
# --update (same options as the first install, kept by the installer). Exit code of the installer.
ui_self_update() {
  _t=$1; shift
  command -v curl >/dev/null 2>&1 || ui_die "curl is required to update" "install curl, then run the update again"
  _f=$(mktemp 2>/dev/null || mktemp -t sdlc-forge)
  if ! curl -fsSL --max-time 30 "$SDLC_FORGE_BASE/$_t/install.sh" -o "$_f"; then
    rm -f "$_f"; ui_die "cannot reach $SDLC_FORGE_BASE/$_t/install.sh" "check your network or proxy, then retry"
  fi
  _rc=0; sh "$_f" --update "$@" || _rc=$?
  rm -f "$_f"; return "$_rc"
}
