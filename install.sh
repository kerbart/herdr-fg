#!/bin/sh
# Installe l'espace de travail Herdr « SDLC Forge ».
#   ./install.sh                  première installation ; ne remplace aucun fichier déjà présent
#   ./install.sh --force          met à jour une installation existante
#   ./install.sh --agent=<nom>    sans question : opencode, agy, claude, codex, gemini
#   ./install.sh --no-agents      layout seul : ni agent, ni ctxq, ni lmstfy
#   ./install.sh --no-shell       sans toucher au style du terminal
#   ./install.sh --no-herdr       sans installer ni ouvrir l'app Herdr (le layout est quand même posé)
#   ./install.sh --keep-layout    ne change pas de layout dans Herdr (mise à jour : tu peux en utiliser un autre)
#   ./install.sh --verify         vérifie les sommes SHA-256 du paquet et des fichiers posés (= herdr-fg-verify)
# Une seule question : quel agent utiliser. Un agent déjà présent est proposé en premier ; sinon OpenCode.
# Relançable : ne refait que ce qui manque.
set -eu
START=$PWD                      # dossier d'où l'installation est lancée : l'agent s'y ouvre à la fin
SRC=$(cd "$(dirname "$0")" && pwd)
. "$SRC/ui.sh"
DST=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
CONF="${XDG_CONFIG_HOME:-$HOME/.config}/herdr-fg"
BIN="$HOME/.local/bin"
NODE_VERSION=v24.23.0           # épinglé : vérifié par sa somme SHA-256
CTXQ_MIN=3.0.0                  # sortie JSON de « ctxq status » lue par la tuile ctxq
FORCE=""; KEEP=""; AGENTS=1; SHELLSTYLE=1; HERDR=1; FAILED=""; AGENT=""
for a in "$@"; do case "$a" in
  --verify) exec sh "$SRC/verify.sh" ;; --verify-online) exec sh "$SRC/verify.sh" --online ;;
  --force) FORCE=1 ;; --keep-layout) KEEP=1 ;; --no-agents) AGENTS="" ;; --no-shell) SHELLSTYLE="" ;; --no-herdr) HERDR="" ;; --agent=*) AGENT=${a#--agent=} ;;
  *) echo "Option inconnue : $a" >&2; exit 2 ;; esac; done
mkdir -p "$BIN"; PATH="$BIN:$HOME/.opencode/bin:$PATH"; export PATH
fail() { FAILED="${FAILED:+$FAILED, }$1"; }
trap 'printf "%s" "$N"' EXIT

# Agents connus : nom de commande · libellé · installation (sans sudo, dans ~/.local quand c'est possible).
agent_label() { case "$1" in
  opencode) echo "OpenCode — open source, tous fournisseurs (Anthropic, OpenAI, Google, modèles locaux…)" ;;
  agy) echo "Antigravity (agy) — l'agent de Google, compte Google" ;;
  claude) echo "Claude Code — Anthropic" ;; codex) echo "Codex — OpenAI" ;; gemini) echo "Gemini CLI — Google" ;;
  *) return 1 ;; esac; }
agent_name() { agent_label "$1" | sed 's/ —.*//'; }
agent_install() { case "$1" in
  opencode) curl -fsSL https://opencode.ai/v2/install | bash ;;  # OpenCode 2 → ~/.opencode/bin (opencode.ai/install = OpenCode 1)
  agy) curl -fsSL https://antigravity.google/cli/install.sh | bash ;;
  claude) curl -fsSL https://claude.ai/install.sh | bash ;;
  codex) npm i -g --prefix "$HOME/.local" @openai/codex ;;
  gemini) npm i -g --prefix "$HOME/.local" @google/gemini-cli ;;
  esac; }
KNOWN="opencode agy claude codex gemini"

banner "$( [ -n "$AGENTS" ] && echo "Une seule question : quel agent utiliser. Le reste se fait seul." || echo "Layout seul, sans agents." )"
log "herdr-fg $(cat "$SRC/VERSION" 2>/dev/null || echo dev) · $(uname -sm) · args: $*"

# Proxy d'entreprise (Zscaler…) : curl prend déjà le trousseau macOS ; Node doit faire pareil.
export NODE_USE_SYSTEM_CA=1 NO_PROXY="${NO_PROXY:+$NO_PROXY,}127.0.0.1,localhost"

# ~/.local/bin (et ~/.opencode/bin) dans le PATH de tous les terminaux (zsh, bash ; login ou non), une seule fois.
for rc in "$HOME/.zprofile" "$HOME/.zshrc" "$HOME/.bash_profile"; do
  [ "$rc" = "$HOME/.bash_profile" ] && [ ! -f "$rc" ] && [ "$(basename "${SHELL:-sh}")" != bash ] && continue
  grep -q '# herdr-fg: PATH$' "$rc" 2>/dev/null || printf '\nexport PATH="$HOME/.local/bin:$PATH"  # herdr-fg: PATH\n' >>"$rc"
  # opencode s'installe dans ~/.opencode/bin, mais son installeur n'écrit pas le PATH s'il y est déjà (on l'y met plus haut) : on le pose ici.
  grep -q '# herdr-fg: PATH opencode' "$rc" 2>/dev/null || printf '[ -d "$HOME/.opencode/bin" ] && export PATH="$HOME/.opencode/bin:$PATH"  # herdr-fg: PATH opencode\n' >>"$rc"
done

if [ -n "$AGENTS" ]; then
  # ── 1. L'agent : la seule question ─────────────────────────────────────────────────────────────
  title "1 · Ton agent"
  present=""; for a in $KNOWN; do command -v "$a" >/dev/null 2>&1 && present="$present $a"; done
  present=${present# }
  [ -z "$AGENT" ] && [ -s "$CONF/agent" ] && [ -z "$FORCE" ] && AGENT=$(cat "$CONF/agent")
  if [ -z "$AGENT" ]; then
    # Proposés : ceux déjà là d'abord (le premier est le choix par défaut), puis OpenCode et agy s'ils manquent.
    menu="$present"; for a in opencode agy; do case " $menu " in *" $a "*) ;; *) menu="${menu:+$menu }$a" ;; esac; done
    def=${menu%% *}
    if [ -t 0 ] || [ -r /dev/tty ]; then
      [ -n "$present" ] && note "Déjà sur ce poste : $present" || note "Aucun agent sur ce poste : OpenCode est proposé par défaut."
      i=0; for a in $menu; do i=$((i + 1)); printf '    %s%d%s  %s%s\n' "$B" "$i" "$N" "$(agent_label "$a")" "$( case " $present " in (*" $a "*) echo " ${D}(déjà là)${N}" ;; esac )"; done
      printf '  Lequel ? [1] '; read -r ans </dev/tty || ans=""
      i=0; for a in $menu; do i=$((i + 1)); [ "$ans" = "$i" ] || [ "$ans" = "$a" ] && AGENT=$a; done
      [ -n "$AGENT" ] || AGENT=$def
    else AGENT=$def; note "Pas de terminal interactif : $def retenu (choisir avec --agent=…)."; fi
  fi
  agent_label "$AGENT" >/dev/null || { warn "Agent inconnu : $AGENT (au choix : $KNOWN)"; exit 2; }
  mkdir -p "$CONF"; printf '%s\n' "$AGENT" > "$CONF/agent"
  ok "agent retenu : $(agent_name "$AGENT")"

  # ── 2. Node.js : pour les agents distribués par npm, lmstfy et la tuile Burn ────────────────────
  title "2 · Node.js"
  node_ok() { command -v node >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 22 ]; }
  install_node() {
    case "$(uname -s)" in Darwin) os=darwin ;; Linux) os=linux ;; *) echo "système non pris en charge"; return 1 ;; esac
    arch=$(uname -m)
    # Terminal lancé sous Rosetta sur un Mac Apple Silicon : uname ment, on veut quand même le binaire arm64.
    [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || echo 0)" = 1 ] && arch=arm64
    case "$arch" in arm64|aarch64) arch=arm64 ;; x86_64) arch=x64 ;; *) echo "architecture $arch non prise en charge"; return 1 ;; esac
    base="https://nodejs.org/dist/$NODE_VERSION"; file="node-$NODE_VERSION-$os-$arch.tar.gz"
    want=$(curl -fsSL "$base/SHASUMS256.txt" | grep " $file\$" | cut -d' ' -f1)
    t=$(mktemp -d); curl -fsSL "$base/$file" -o "$t/node.tgz"
    got=$( (shasum -a 256 "$t/node.tgz" 2>/dev/null || sha256sum "$t/node.tgz") | cut -d' ' -f1)
    [ -n "$want" ] && [ "$got" = "$want" ] || { echo "somme de contrôle incorrecte"; rm -rf "${t:?}"; return 1; }
    nd="$HOME/.local/share/node"; rm -rf "${nd:?}"; mkdir -p "$nd"
    tar -xzf "$t/node.tgz" -C "$nd" --strip-components 1; rm -rf "${t:?}"
    for b in node npm npx; do ln -sf "$nd/bin/$b" "$BIN/$b"; done
    "$BIN/npm" config set prefix "$HOME/.local"    # les « npm i -g » posent leurs commandes dans ~/.local/bin
  }
  if node_ok; then skip "Node.js $(node --version) déjà là"
  else run "Node.js $NODE_VERSION (dans ~/.local, sans sudo)" install_node || { warn "Sans Node, rien ne peut suivre : arrêt."; exit 1; }; hash -r 2>/dev/null || true; fi

  # ── 3. Outils : l'agent, ctxq, lmstfy ────────────────────────────────────────────────────────────
  title "3 · Agent et outils"
  # OpenCode 1 ne publie pas son état (OSC 7501) : absent du panneau Agents de Herdr. Il est remplacé par OpenCode 2
  # (même dossier ~/.opencode/bin, mêmes sessions ; la config MCP v1 n'est pas lue par la v2, elle est reposée plus bas).
  major() { "$1" --version 2>/dev/null | sed -n 's/^[^0-9]*\([0-9][0-9]*\)\..*/\1/p' | head -n 1; }
  if [ "$AGENT" = opencode ] && command -v opencode >/dev/null 2>&1 && [ "$(major opencode)" = 1 ]; then
    run "OpenCode 2 (remplace OpenCode 1)" agent_install opencode || fail "OpenCode 2"; hash -r 2>/dev/null || true
  elif command -v "$AGENT" >/dev/null 2>&1; then skip "$AGENT déjà là"
  else run "$AGENT" agent_install "$AGENT" || fail "$AGENT"; hash -r 2>/dev/null || true; fi
  # Un ctxq déjà là est gardé (même binaire, index intact) ; trop ancien pour les tuiles, il est mis à niveau.
  ctxq_ver() { ctxq --version 2>/dev/null | sed -n 's/^ctxq v*\([0-9][0-9.]*\).*/\1/p' | head -n 1; }
  ctxq_old() { v=$(ctxq_ver); [ -z "$v" ] && return 0; [ "$(printf '%s\n%s\n' "$CTXQ_MIN" "$v" | sort -t. -k1,1n -k2,2n -k3,3n | head -n 1)" != "$CTXQ_MIN" ]; }
  if command -v ctxq >/dev/null 2>&1 && ! ctxq_old; then skip "ctxq $(ctxq_ver) déjà là"
  elif command -v ctxq >/dev/null 2>&1; then
    run "ctxq mis à niveau ($(ctxq_ver) → la dernière ; ton index est gardé)" sh -c 'curl -fsSL https://ctxq.dev/install.sh | sh' || fail "ctxq"; hash -r 2>/dev/null || true
  else run "ctxq (index du projet pour l'agent)" sh -c 'curl -fsSL https://ctxq.dev/install.sh | sh' || fail "ctxq"; hash -r 2>/dev/null || true; fi
  # lmstfy est livré dans le paquet (vendor/lmstfy) : copié dans ~/.local/share/lmstfy, il pose son CLI ; sa tuile
  # Herdr est posée avec le layout (mods/fg-lmstfy). Après l'agent, pour que celui-ci soit branché en MCP.
  mkdir -p "$DST"
  # Le MCP n'est branché qu'à l'agent choisi : l'installeur de lmstfy vise aussi d'autres agents, qui peuvent attendre une connexion.
  install_lmstfy() { L="$HOME/.local/share/lmstfy"; rm -rf "${L:?}" && mkdir -p "$L" && cp -R "$SRC/vendor/lmstfy/." "$L/" && sh "$L/install.sh" --no-mcp --no-mod </dev/null; }
  # mcp_add <nom> <commande> <argument> : branche un serveur MCP (lancé dans le dossier de l'agent) sur l'agent choisi.
  mcp_add() {
    lb=$(command -v lmstfy); c=$(command -v "$2")
    case "$AGENT" in
      # OpenCode 2 garde sa config dans un service en arrière-plan : reload pour qu'il voie le MCP tout de suite.
      opencode) "$lb" opencode-mcp "$1" -- "$c" "$3" && { opencode reload || true; } ;;
      claude) claude mcp get "$1" || claude mcp add --scope user "$1" -- "$c" "$3" ;;
      codex) codex mcp get "$1" || codex mcp add "$1" -- "$c" "$3" ;;
      gemini) gemini mcp add -s user "$1" "$c" "$3" ;;
      agy) agy mcp add "$1" "$c" "$3" ;;
    esac </dev/null >/dev/null 2>&1
  }
  if command -v lmstfy >/dev/null 2>&1 && [ -z "$FORCE" ]; then skip "lmstfy déjà là"
  elif [ -f "$SRC/vendor/lmstfy/install.sh" ]; then run "lmstfy (outillage du dépôt)" install_lmstfy || fail "lmstfy"; hash -r 2>/dev/null || true
  else warn "lmstfy absent du paquet (lancer build.sh) : étape sautée"; fi
  # Relancé à chaque fois (sans effet si déjà fait) : changer d'agent avec --force le branche aussi.
  # « ctxq setup » ne connaît pas OpenCode, et ne branche que les agents déjà installés quand ctxq l'a été : on le fait ici.
  if command -v lmstfy >/dev/null 2>&1 && command -v "$AGENT" >/dev/null 2>&1; then
    run "MCP lmstfy → $AGENT" mcp_add lmstfy lmstfy mcp || fail "MCP lmstfy"
    if command -v ctxq >/dev/null 2>&1; then run "MCP ctxq → $AGENT" mcp_add ctxq ctxq mcp || fail "MCP ctxq"; fi
  fi
fi

# ── 4. Style du terminal ─────────────────────────────────────────────────────────────────────────
if [ -n "$SHELLSTYLE" ]; then title "4 · Style du terminal"; sh "$SRC/shell.sh" || fail "style du terminal"; fi

# ── 5. Layout ────────────────────────────────────────────────────────────────────────────────────
title "5 · Layout SDLC Forge"
mkdir -p "$DST"; n=0; kept=0
# newer <a> <b> : version a strictement plus récente que b (champs numériques).
newer() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | tr '-' '.' | sort -t. -k1,1n -k2,2n -k3,3n -k4,4n | tail -n 1)" = "$(echo "$1" | tr '-' '.')" ]; }
put() { # put <chemin relatif>
  if [ -e "$DST/$1" ] && [ -z "$FORCE" ]; then kept=$((kept + 1)); log "déjà là, laissé : $1"; return; fi
  # Mise à jour : une tuile plus récente que celle du paquet est gardée (--force seul la remplace).
  if [ -n "$KEEP" ] && [ -f "$DST/$1/VERSION" ] && [ -f "$SRC/$1/VERSION" ] && newer "$(cat "$DST/$1/VERSION")" "$(cat "$SRC/$1/VERSION")"; then kept=$((kept + 1)); log "plus récent, laissé : $1"; return; fi
  mkdir -p "$(dirname "$DST/$1")"; rm -rf "${DST:?}/${1:?}"; cp -R "$SRC/$1" "$DST/$1"; n=$((n + 1)); log "installé : $1"
}
for f in themes/fg-dark.json themes/fg-light.json mods/fg-brand mods/fg-autodiscovery mods/fg-agents mods/fg-ctxq mods/fg-burn mods/fg-transcripts mods/fg-lmstfy mods/fg-dock layouts/fg.json; do [ -e "$SRC/$f" ] && put "$f"; done
# Version du layout posé dans ce dossier de Herdr (le paquet, lui, est partagé entre plusieurs dossiers).
if [ -n "$FORCE" ] || [ "$kept" -eq 0 ]; then cp "$SRC/VERSION" "$DST/fg-layout-version" 2>/dev/null || true; fi
# Herdr jamais lancé : on lui indique le layout à afficher et que l'accueil (machines distantes…) est déjà vu.
[ -e "$DST/shared.json" ] || printf '%s\n' '{"layout":"fg","workspace.panels":["files","changes"],"frame.welcomed":"finished"}' > "$DST/shared.json"
ok "thèmes clair et sombre, tuiles, layout ($n posés$( [ "$kept" -gt 0 ] && echo ", $kept déjà là : --force pour remplacer"))"
printf '#!/bin/sh\nexec sh "%s/verify.sh" "$@"\n' "$SRC" > "$BIN/herdr-fg-verify"; chmod +x "$BIN/herdr-fg-verify"
# Vérification silencieuse : rien à l'écran si tout est conforme.
if sh "$SRC/verify.sh" >>"$LOG" 2>&1; then :
else warn "fichiers différents du paquet (détail : herdr-fg-verify ; --force pour les remplacer)"; fi
[ -d "$DST/mods/fg-lmstfy" ] || note "Tuile lmstfy absente du paquet (lancer build.sh) : la colonne de droite affichera un bloc vide."
# L'agent dans le menu « + » de Herdr, par chemin absolu : une app ouverte depuis le Dock n'a pas ~/.local/bin.
if [ -n "$AGENTS" ] && command -v node >/dev/null 2>&1 && command -v "$AGENT" >/dev/null 2>&1; then
  if node - "$DST/programs.json" "$AGENT" "$(command -v "$AGENT")" "$(agent_name "$AGENT")" >>"$LOG" 2>&1 <<'NODE'
const fs = require("fs");
const [p, id, bin, name] = process.argv.slice(2);
let j = {};
try { j = JSON.parse(fs.readFileSync(p, "utf8")); } catch { if (fs.existsSync(p)) { console.log("programs.json illisible : laissé tel quel."); process.exit(1); } }
j.programs ||= {};
j.programs[id] = { ...(j.programs[id] ?? {}), name, run: [bin] };
fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
NODE
  then ok "$AGENT déclaré à Herdr"; else fail "programs.json"; fi
fi

# ── 6. Herdr : installé s'il manque (installeur officiel, sans sudo), puis ouvert sur le layout ───
title "6 · Herdr"
find_app() { APP=""; for a in "$HOME/Applications/Herdr.app" "/Applications/Herdr.app"; do [ -d "$a" ] && { APP=$a; return 0; }; done; return 1; }
find_app || true
if [ -z "$HERDR" ]; then
  skip "Herdr laissé de côté (--no-herdr) : https://herdr.dev"
elif [ -n "$APP" ] || command -v herdr-app >/dev/null 2>&1; then
  skip "Herdr déjà là"
else
  # ~/Applications/Herdr.app (macOS) ou ~/.local/share/herdr-app (Linux), herdr-app et herdr-core dans ~/.local/bin.
  run "Herdr (installeur officiel de herdr.dev, sans sudo)" sh -c 'curl -fsSL https://releases.herdr.dev/app/install.sh | sh' || fail "Herdr"
  hash -r 2>/dev/null || true; find_app || true
fi
# Ouvert seulement s'il y a un écran : pas en SSH sans session graphique, pas en CI.
GUI=""
case "$(uname -s)" in
  Darwin) launchctl print "gui/$(id -u)" >/dev/null 2>&1 && GUI=1 ;;
  *) { [ -n "${DISPLAY:-}" ] || [ -n "${WAYLAND_DISPLAY:-}" ]; } && GUI=1 ;;
esac
if [ -n "$HERDR" ] && command -v herdr-app >/dev/null 2>&1; then
  if ! herdr-app status >/dev/null 2>&1 && [ -n "$GUI" ]; then
    if [ -n "$APP" ]; then open "$APP"; else nohup herdr-app >/dev/null 2>&1 & fi
    t=0; until herdr-app status >/dev/null 2>&1 || [ $t -ge 30 ]; do sleep 1; t=$((t + 1)); done
  fi
  if herdr-app status >/dev/null 2>&1; then
    for m in fg-brand fg-autodiscovery fg-agents fg-ctxq fg-burn fg-transcripts fg-lmstfy fg-dock; do herdr-app check "$DST/mods/$m" >>"$LOG" 2>&1 || warn "à vérifier : mods/$m"; done
    herdr-app do overlay.close --id frame-welcome >/dev/null 2>&1 || true
    if [ -n "$KEEP" ]; then ok "tuiles à jour dans Herdr (layout affiché inchangé)"
    else
      herdr-app do layout.switch '{"name":"fg"}' >/dev/null 2>&1 || true
      ok "Herdr ouvert sur le layout « SDLC Forge » (ctrl-shift-L pour en changer)"
    fi
    # Premier lancement (aucun space) : l'agent choisi s'ouvre, dans le dossier d'où l'installation a été lancée.
    a=$( [ -n "$AGENTS" ] && command -v "$AGENT" 2>/dev/null || true )
    if [ -n "$a" ] && herdr-app ls 2>/dev/null | tr -d ' \n' | grep -q '"spaces":\[\]'; then
      dir=$START; case "$dir" in "$HOME"|/|"") dir=$HOME; name=Accueil ;; *) name=$(basename "$dir") ;; esac
      j=$(node -e 'console.log(JSON.stringify({name:process.argv[1],folder:process.argv[2],argv:[process.argv[3]],focus:true}))' "$name" "$dir" "$a")
      if herdr-app do space.new "$j" >/dev/null 2>&1; then ok "$AGENT ouvert dans le space « $name » ($dir)"; fi
    fi
  elif [ -z "$GUI" ]; then
    note "Pas de session graphique : ouvre Herdr depuis tes apps (ou herdr-app), il démarre sur ce layout."
  else
    warn "Herdr ne répond pas : ouvre-le depuis tes apps (ou herdr-app), il démarre sur ce layout."
  fi
fi

printf '\n'
if [ -n "$FAILED" ]; then
  warn "Terminé, sauf : $FAILED. Relance la même commande une fois corrigé (journal : $LOG)."
  exit 1
fi
printf '  %s▍%s %sPrêt.%s %s\n' "$R" "$N" "$B" "$N" "$( [ -n "$AGENTS" ] && echo "Dans Herdr, $AGENT est ouvert (sinon : tuile AGENTS à droite, ou menu « + ») : à sa première ouverture, il te demande de te connecter." || echo "Ouvre Herdr." )"
if [ -n "$AGENTS" ]; then printf '  %sNouveaux terminaux : %s, ctxq et lmstfy sont dans le PATH. Changer d'"'"'agent : ./install.sh --force%s\n\n' "$D" "$AGENT" "$N"; fi
