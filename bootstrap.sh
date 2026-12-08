#!/bin/sh
# Herdr — layout SDLC Forge : installation en une commande.
#   curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
#   curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --force       # mise à jour
#   … | sh -s -- --agent=opencode | --no-agents | --no-shell                                          # options d'install.sh
#   HERDR_FG_SHA256=<somme de herdr-fg.tar.gz relevée sur GitHub> curl … | sh                     # somme imposée
# Télécharge le paquet, vérifie sa somme SHA-256, le pose dans ~/.local/share/herdr-fg puis lance son install.sh.
set -eu
BASE=${HERDR_FG_BASE:-https://sdlc-forge.com/herdr}
DIR=${HERDR_FG_DIR:-$HOME/.local/share/herdr-fg}
command -v curl >/dev/null 2>&1 || { echo "curl est requis." >&2; exit 1; }
command -v tar  >/dev/null 2>&1 || { echo "tar est requis." >&2; exit 1; }

tmp=$(mktemp -d); trap 'rm -rf "${tmp:?}"' EXIT INT TERM
curl -fsSL "$BASE/herdr-fg.tar.gz" -o "$tmp/herdr-fg.tar.gz" || { echo "Téléchargement impossible : vérifie le réseau / VPN." >&2; exit 1; }
# Somme SHA-256 du paquet : celle publiée à côté (SHA256SUMS), ou celle imposée par HERDR_FG_SHA256 (relevée sur GitHub).
want=${HERDR_FG_SHA256:-$(curl -fsSL "$BASE/SHA256SUMS" | sed -n 's/^\([0-9a-f]\{64\}\)  herdr-fg\.tar\.gz$/\1/p')}
got=$( (sha256sum "$tmp/herdr-fg.tar.gz" 2>/dev/null || shasum -a 256 "$tmp/herdr-fg.tar.gz") | cut -d' ' -f1)
[ -n "$want" ] || { echo "SHA256SUMS introuvable : installation arrêtée." >&2; exit 1; }
[ "$got" = "$want" ] || { echo "Somme SHA-256 du paquet incorrecte (attendue $want, obtenue $got) : installation arrêtée." >&2; exit 1; }
echo "Paquet vérifié : SHA-256 $got"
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
