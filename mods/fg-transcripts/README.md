# fg-transcripts — Transcriptions

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

Les transcriptions Teams (`.vtt`) téléchargées attendent dans la tuile (par défaut `~/Downloads`, ou déposées
dessus). « Classer » range le fichier dans `transcripts/` du projet, avec une version markdown (une prise de parole
par paragraphe) que ctxq indexe. « Résumer » et « Actions » ouvrent ton agent dans le projet : il écrit le compte
rendu (`notes/<nom>.md`) ou la liste d'actions (`notes/<nom>-actions.md`), sans rien inventer.

**Ce qui part sur le réseau** : rien pour le classement. Résumer et Actions envoient la transcription au fournisseur
de l'agent, comme toute session.

**Props** : `{ "inbox": "~/Downloads", "projects": "~/projets" }` (facultatives).

## Dans Herdr, avec le layout SDLC Forge

La tuile est posée par l'installation complète, avec les autres tuiles et l'agent de ton choix :

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
herdr-fg-verify          # sommes SHA-256 du paquet et des fichiers posés
```

La tuile y est déjà placée ; rien d'autre à faire.

## Dans Herdr, la tuile seule (sans le layout SDLC Forge)

Pour l'ajouter à un layout Herdr existant. Linux : `sha256sum` ; macOS : `shasum -a 256`.

```sh
mkdir -p ~/fg && cd ~/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-transcripts.tar.gz -o mods/fg-transcripts.tar.gz
grep ' mods/fg-transcripts.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-transcripts.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-transcripts && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-transcripts
```

Ajoute ensuite ce bloc dans la colonne de droite de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-transcripts", "type": "block", "size": { "px": 240 }, "content": { "mod": "fg-transcripts" } }
```

## Sans Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

`transcripts.mjs` fait le classement et donne la consigne. Prérequis : Node.js ≥ 20.

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-transcripts.tar.gz -o mods/fg-transcripts.tar.gz
grep ' mods/fg-transcripts.tar.gz$' SHA256SUMS | sha256sum -c -
tar -xzf mods/fg-transcripts.tar.gz && (cd fg-transcripts && sha256sum -c MANIFEST.sha256)
alias fgt='node ~/.local/share/fg/fg-transcripts/transcripts.mjs'

fgt list                                            # .vtt en attente dans ~/Downloads
fgt import ~/Downloads/Point\ projet.vtt ~/projets/acme   # → 2026-12-08-point-projet (transcripts/ + notes/)
cd ~/projets/acme
```

Puis le compte rendu, avec ton agent (dans le dossier projet) :

```sh
claude   "$(fgt prompt resume 2026-12-08-point-projet)"
codex    "$(fgt prompt resume 2026-12-08-point-projet)"
opencode --prompt "$(fgt prompt resume 2026-12-08-point-projet)"
gemini   -i "$(fgt prompt resume 2026-12-08-point-projet)"
```

`resume` → `notes/<nom>.md` ; `actions` → `notes/<nom>-actions.md`. Pour agy, colle la sortie de
`fgt prompt resume <nom>` dans la session.

## Vérifier

- **Avant d'installer** : la somme de `fg-transcripts.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-transcripts && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-transcripts` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-transcripts`.
