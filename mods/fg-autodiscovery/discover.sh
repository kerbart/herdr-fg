#!/bin/sh
# fg-autodiscovery sans Herdr : propose les dossiers du poste qui ressemblent à un projet.
#   sh discover.sh                  JSON [{folder,name,why}] regroupé par l'agent choisi
#   sh discover.sh --agent=claude   opencode, agy, claude, codex, gemini
#   sh discover.sh --raw            liste brute « jours<TAB>genre<TAB>chemin », sans agent (rien ne part)
# Même balayage et même question que la tuile : seuls des chemins de dossiers partent, vers le fournisseur de l'agent.
set -eu
MAX=12; AGENT=""; RAW=""
for a in "$@"; do case "$a" in -h|--help) echo "fg-discover [--agent=opencode|agy|claude|codex|gemini] [--raw]  — projects on this machine, as JSON (--raw: folder list, no agent)"; exit 0 ;; --agent=*) AGENT=${a#--agent=} ;; --raw) RAW=1 ;; *) echo "Option inconnue : $a" >&2; exit 2 ;; esac; done
[ -n "$AGENT" ] || AGENT=$(cat "${XDG_CONFIG_HOME:-$HOME/.config}/herdr-fg/agent" 2>/dev/null || true)

scan() {
  cd "$HOME" || exit 1; now=$(date +%s)
  find . -maxdepth 4 \( -name Library -o -name node_modules -o -name Applications -o -name Music -o -name Pictures -o -name Movies -o -name Public -o -name Documents -o -name Desktop -o -name Downloads -o -path './.*' \) -prune -o -type d \( -name .git -o -name transcripts -o -name notes \) -print 2>/dev/null | while read -r m; do
    d=${m%/*}; d=${d#./}; [ -n "$d" ] && [ "$d" != "." ] || continue
    case "${m##*/}" in .git) k=git ;; *) k=notes ;; esac
    t=$(stat -c %Y "$HOME/$d" 2>/dev/null || stat -f %m "$HOME/$d"); printf '%s\t%s\t%s\n' $(( (now - t) / 86400 )) "$k" "$d"
  done | sort -u -t "$(printf '\t')" -k3,3 | sort -n | head -150
}
rows=$(scan)
[ -n "$RAW" ] && { printf '%s\n' "$rows"; exit 0; }
[ -n "$rows" ] || { echo "[]"; exit 0; }

ask="Tu aides à ranger un poste de travail. Voici des dossiers trouvés sous le dossier personnel (jours depuis la dernière modification, genre : « git » = dépôt de code, « notes » = dossier avec transcripts/ ou notes/, chemin relatif).
Regroupe-les en projets. Règle : un projet = un seul dossier racine. Plusieurs dépôts sous un même parent (par exemple un dossier client) forment UN projet dont le dossier est ce parent. Un dossier de rangement (projets, Developer, repos, Documents…) n'est jamais un projet : chacun de ses sous-dossiers en est un. Écarte les copies, tests, téléchargements et outils sans suite. Garde au plus $MAX projets, les plus récents d'abord.
N'utilise aucun outil, ne lis aucun fichier. Réponds uniquement par un tableau JSON, sans texte autour : [{\"folder\":\"chemin relatif\",\"name\":\"nom court\",\"why\":\"raison en 6 mots au plus\"}]
$rows"

# Chaque agent en « une question, une réponse », sans outil, dans un dossier vide, sans navigateur.
PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"; export PATH BROWSER=true
mkdir -p "$HOME/.cache/fg-autodiscovery"; cd "$HOME/.cache/fg-autodiscovery"
for a in $AGENT opencode agy claude codex gemini; do
  command -v "$a" >/dev/null 2>&1 || continue
  case "$a" in
    opencode) out=$(opencode run "$ask" </dev/null 2>/dev/null) ;;
    agy) out=$(agy -p --mode plan "$ask" </dev/null 2>/dev/null) ;;
    claude) out=$(claude -p --tools "" "$ask" </dev/null 2>/dev/null) ;;
    codex) out=$(codex exec --skip-git-repo-check --sandbox read-only "$ask" </dev/null 2>/dev/null) ;;
    gemini) out=$(gemini -p "$ask" </dev/null 2>/dev/null) ;;
    *) continue ;;
  esac || continue
  json=$(printf '%s' "$out" | tr '\n' ' ' | sed -n 's/.*\(\[ *{.*} *\]\).*/\1/p; s/.*\(\[ *\]\).*/\1/p' | head -1)
  [ -n "$json" ] && { printf '%s\n' "$json"; echo "(regroupé par $a)" >&2; exit 0; }
done
# Pas d'agent utilisable : regroupement simple, un projet par dossier trouvé.
printf '%s\n' "$rows" | head -$MAX | awk -F'\t' 'BEGIN{printf "["} {n=split($3,p,"/"); printf "%s{\"folder\":\"%s\",\"name\":\"%s\",\"why\":\"%s\"}", (NR>1?",":""), $3, p[n], $2} END{print "]"}'
echo "(regroupement simple : aucun agent n'a répondu)" >&2
