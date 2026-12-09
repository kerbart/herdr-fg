# shellcheck shell=sh
# sdlc forge — the tools, where they live, how to read their installed version. Shared by the installers and the
# sdlc-forge command (inlined by build.sh). POSIX sh.

SF_TOOLS="herdr ctxq lmstfy autodiscovery burn transcripts"
SF_BIN="$HOME/.local/bin"
SF_LIB="$HOME/.local/share/herdr-fg-tiles"                 # standalone tiles (fg-discover, fg-burn, fg-transcripts)
SF_HERDR=${HERDR_APP_HOME:-$HOME/.config/herdr-app}         # Herdr's config: mods/, layouts/, themes/
SF_FG=${HERDR_FG_DIR:-$HOME/.local/share/herdr-fg}          # the herdr-fg package (layout)
SF_CONF="${XDG_CONFIG_HOME:-$HOME/.config}/sdlc-forge"      # installed/<tool> = options of the install

# sf_cmd <tool> — the command a tool puts in ~/.local/bin ("" for herdr and brand).
sf_cmd() { case "$1" in
  ctxq) echo ctxq ;; lmstfy) echo lmstfy ;; autodiscovery) echo fg-discover ;; burn) echo fg-burn ;; transcripts) echo fg-transcripts ;;
  *) echo "" ;; esac; }
# sf_mod <tool> — its Herdr tile.
sf_mod() { case "$1" in
  autodiscovery) echo fg-autodiscovery ;; burn) echo fg-burn ;; transcripts) echo fg-transcripts ;;
  ctxq) echo fg-ctxq ;; lmstfy) echo fg-lmstfy ;; brand) echo fg-brand ;; *) echo "" ;; esac; }

# sf_local_version <tool> — installed version; "" = not installed, "?" = installed, version unknown (older build).
sf_local_version() {
  case "$1" in
    herdr) [ -d "$SF_FG" ] || return 0; cat "$SF_FG/VERSION" 2>/dev/null || echo "?" ;;
    ctxq|lmstfy)
      _b=$(command -v "$1" 2>/dev/null || true); [ -n "$_b" ] || { [ -x "$SF_BIN/$1" ] && _b="$SF_BIN/$1"; }
      [ -n "$_b" ] || return 0
      _v=$("$_b" --version 2>/dev/null | head -n 1 | awk '{ for (i = 1; i <= NF; i++) if ($i ~ /^v?[0-9]+\.[0-9]/) { sub(/^v/, "", $i); print $i; exit } }')
      echo "${_v:-?}" ;;
    brand) _m="$SF_HERDR/mods/fg-brand"; [ -d "$_m" ] || return 0; cat "$_m/VERSION" 2>/dev/null || echo "?" ;;
    *) _m=$(sf_mod "$1"); [ -n "$_m" ] || return 0
      if [ -d "$SF_LIB/$_m" ]; then cat "$SF_LIB/$_m/VERSION" 2>/dev/null || echo "?"
      elif [ -f "$SF_CONF/installed/$1" ] && [ -d "$SF_HERDR/mods/$_m" ]; then cat "$SF_HERDR/mods/$_m/VERSION" 2>/dev/null || echo "?"; fi ;;
  esac
  return 0
}

# sf_latest_version <tool> — the latest published version (sdlc-forge.com/<tool>/version), "" if unreachable.
sf_latest_version() {
  _v=$(curl -fsS --max-time 5 "$SDLC_FORGE_BASE/$1/version" 2>/dev/null | head -n 1 | tr -d ' \r') || true
  case "$_v" in ""|*[!0-9A-Za-z.+-]*) echo "" ;; *) echo "$_v" ;; esac
  return 0
}
