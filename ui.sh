# shellcheck shell=sh
# Affichage commun aux scripts d'installation (sourcé, POSIX sh).
# Une ligne par étape ; le détail des commandes va dans le journal, jamais à l'écran.
LOG=${HERDR_FORGE_LOG:-$HOME/Library/Logs/herdr-forge/install.log}
case "$(uname -s)" in Darwin) ;; *) LOG=${HERDR_FORGE_LOG:-$HOME/.local/state/herdr-forge/install.log} ;; esac
mkdir -p "$(dirname "$LOG")"; (umask 077; : >>"$LOG")

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  R=$(printf '\033[38;2;16;185;129m'); G=$(printf '\033[38;2;123;216;143m'); D=$(printf '\033[2m'); B=$(printf '\033[1m'); N=$(printf '\033[0m'); EL=$(printf '\033[2K\r')
else R=""; G=""; D=""; B=""; N=""; EL=""; fi

banner() {
  printf '\n  %s▍%s %sHerdr%s %s· layout Forge%s\n' "$R" "$N" "$B" "$N" "$D" "$N"
  printf '  %s%s%s\n\n' "$D" "$*" "$N"
}
title() { printf '\n  %s%s%s\n' "$B" "$*" "$N"; }
ok()    { printf '%s  %s✓%s %s\n' "$EL" "$G" "$N" "$*"; }
skip()  { printf '%s  %s·%s %s%s%s\n' "$EL" "$D" "$N" "$D" "$*" "$N"; }
warn()  { printf '%s  %s!%s %s\n' "$EL" "$R" "$N" "$*"; }
note()  { printf '    %s%s%s\n' "$D" "$*" "$N"; }
log()   { printf '\n[%s] %s\n' "$(date '+%H:%M:%S')" "$*" >>"$LOG"; }

# run "libellé" commande… : spinner pendant l'exécution, ✓ ou ✗ ensuite. Sortie → journal.
run() {
  label=$1; shift; log "$label :: $*"
  if [ -z "$EL" ]; then "$@" >>"$LOG" 2>&1 && { ok "$label"; return 0; }; warn "$label — échec (journal : $LOG)"; return 1; fi
  "$@" >>"$LOG" 2>&1 &
  pid=$!; i=0; t0=$(date +%s)
  while kill -0 "$pid" 2>/dev/null; do
    i=$(( (i + 1) % 10 )); s=$(( $(date +%s) - t0 ))
    f=$(printf '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏' | cut -c$((i * 3 + 1))-$((i * 3 + 3)))
    printf '%s  %s%s%s %s %s%ss%s' "$EL" "$R" "$f" "$N" "$label" "$D" "$s" "$N"
    sleep 0.15 2>/dev/null || sleep 1
  done
  if wait "$pid"; then ok "$label"; return 0; fi
  printf '%s  %s✗%s %s\n' "$EL" "$R" "$N" "$label"
  tail -n 5 "$LOG" | sed "s/^/    $D/; s/\$/$N/"
  note "journal complet : $LOG"
  return 1
}
