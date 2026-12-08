#!/bin/sh
# Herdr — layout SDLC Forge : installation en une commande.
#   curl -fsSL https://herdr.sdlc-forge.com/install.sh | sh
#   curl -fsSL https://herdr.sdlc-forge.com/install.sh | sh -s -- --force       # mise à jour
#   … | sh -s -- --agent=opencode | --no-agents | --no-shell                                          # options d'install.sh
# Télécharge le paquet dans ~/.local/share/herdr-fg puis lance son install.sh.
set -eu
BASE=${HERDR_FG_BASE:-https://herdr.sdlc-forge.com}
DIR=${HERDR_FG_DIR:-$HOME/.local/share/herdr-fg}
command -v curl >/dev/null 2>&1 || { echo "curl est requis." >&2; exit 1; }
command -v tar  >/dev/null 2>&1 || { echo "tar est requis." >&2; exit 1; }

tmp=$(mktemp -d); trap 'rm -rf "${tmp:?}"' EXIT INT TERM
curl -fsSL "$BASE/herdr-fg.tar.gz" -o "$tmp/herdr-fg.tar.gz" || { echo "Téléchargement impossible : vérifie le réseau / VPN." >&2; exit 1; }
mkdir -p "$tmp/x"; tar -xzf "$tmp/herdr-fg.tar.gz" -C "$tmp/x"
[ -f "$tmp/x/herdr-fg/install.sh" ] || { echo "Paquet invalide." >&2; exit 1; }
# L'ancien paquet n'est retiré qu'une fois le nouveau en place.
mkdir -p "$(dirname "$DIR")"
[ -e "$DIR" ] && mv "$DIR" "$tmp/old"
mv "$tmp/x/herdr-fg" "$DIR"
rm -rf "${tmp:?}"; trap - EXIT INT TERM   # exec ne repasse pas par le trap

# Lancé via un pipe : on redonne le clavier au terminal pour le choix de l'agent.
if [ -t 1 ] && (: </dev/tty) 2>/dev/null; then exec sh "$DIR/install.sh" "$@" </dev/tty; fi
exec sh "$DIR/install.sh" "$@"
