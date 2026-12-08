#!/bin/sh
# Herdr — layout Forge : installation en une commande.
#   curl -fsSL https://herdr.sdlc-forge.com/install.sh | sh
#   curl -fsSL https://herdr.sdlc-forge.com/install.sh | sh -s -- --force       # mise à jour
#   … | sh -s -- --agent=opencode | --no-agents | --no-shell                                          # options d'install.sh
# Télécharge le paquet dans ~/.local/share/herdr-forge puis lance son install.sh.
set -eu
BASE=${HERDR_FORGE_BASE:-https://herdr.sdlc-forge.com}
DIR=${HERDR_FORGE_DIR:-$HOME/.local/share/herdr-forge}
command -v curl >/dev/null 2>&1 || { echo "curl est requis." >&2; exit 1; }
command -v tar  >/dev/null 2>&1 || { echo "tar est requis." >&2; exit 1; }

tmp=$(mktemp -d); trap 'rm -rf "${tmp:?}"' EXIT INT TERM
curl -fsSL "$BASE/herdr-forge.tar.gz" -o "$tmp/herdr-forge.tar.gz" || { echo "Téléchargement impossible : vérifie le réseau / VPN." >&2; exit 1; }
mkdir -p "$tmp/x"; tar -xzf "$tmp/herdr-forge.tar.gz" -C "$tmp/x"
[ -f "$tmp/x/herdr-forge/install.sh" ] || { echo "Paquet invalide." >&2; exit 1; }
# L'ancien paquet n'est retiré qu'une fois le nouveau en place.
mkdir -p "$(dirname "$DIR")"
[ -e "$DIR" ] && mv "$DIR" "$tmp/old"
mv "$tmp/x/herdr-forge" "$DIR"
rm -rf "${tmp:?}"; trap - EXIT INT TERM   # exec ne repasse pas par le trap

# Lancé via un pipe : on redonne le clavier au terminal pour le choix de l'agent.
if [ -t 1 ] && (: </dev/tty) 2>/dev/null; then exec sh "$DIR/install.sh" "$@" </dev/tty; fi
exec sh "$DIR/install.sh" "$@"
