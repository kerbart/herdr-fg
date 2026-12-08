# fg-autodiscovery — Projets détectés

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

Sous la liste des spaces, la tuile propose les dossiers du poste qui ressemblent à un projet et n'ont pas encore
de space. Un clic ouvre le space, « × » retire la proposition.

**Comment** : un balayage du dossier personnel (4 niveaux ; Documents, Bureau, Téléchargements, Library et dossiers
cachés laissés de côté) relève les dépôts git et les dossiers qui ont `transcripts/` ou `notes/`. L'agent choisi à
l'installation les regroupe en projets (au plus 12), sans outil et dans un dossier vide. À défaut d'agent, un
regroupement simple par dossier.

**Ce qui part sur le réseau** : uniquement des chemins de dossiers (relatifs au dossier personnel), vers le
fournisseur de l'agent. Aucun contenu de fichier.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-autodiscovery.tar.gz -o mods/fg-autodiscovery.tar.gz
grep ' mods/fg-autodiscovery.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-autodiscovery.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-autodiscovery && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-autodiscovery
```

Ajoute ensuite ce bloc dans la colonne de gauche (sous la liste des spaces) de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-autodiscovery", "type": "block", "size": { "px": 220 }, "content": { "mod": "fg-autodiscovery" } }
```

## Sans Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

`discover.sh` fait le même balayage et pose la même question, puis affiche le JSON des projets.
Prérequis : `sh`, `find`, et un agent connecté (sinon, regroupement simple).

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-autodiscovery.tar.gz -o mods/fg-autodiscovery.tar.gz
grep ' mods/fg-autodiscovery.tar.gz$' SHA256SUMS | sha256sum -c -
tar -xzf mods/fg-autodiscovery.tar.gz && (cd fg-autodiscovery && sha256sum -c MANIFEST.sha256)

sh fg-autodiscovery/discover.sh                 # [{"folder":"…","name":"…","why":"…"}, …]
sh fg-autodiscovery/discover.sh --agent=opencode # opencode, agy, claude, codex, gemini
sh fg-autodiscovery/discover.sh --raw            # la liste brute, sans agent : rien ne part
```

Pour que ton harness s'en serve, ajoute à son fichier d'instructions (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) :

> Pour savoir sur quels projets je travaille, lance `sh ~/.local/share/fg/fg-autodiscovery/discover.sh --raw` et
> regroupe toi-même les dossiers ; ne lis pas leur contenu sans me le demander.

Agent par défaut : celui de `~/.config/herdr-fg/agent` s'il existe, sinon le premier présent.

## Vérifier

- **Avant d'installer** : la somme de `fg-autodiscovery.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-autodiscovery && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-autodiscovery` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-autodiscovery`. Le cache est dans `~/.cache/fg-autodiscovery`.
