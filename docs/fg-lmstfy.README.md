# fg-lmstfy — lmstfy

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

Les outils du dépôt actif (tickets, CI, doc, erreurs, maquettes…) et ce qu'il reste à brancher pour l'agent.
La tuile est celle de [lmstfy](https://github.com/kerbart/lmstfy), ajoutée au paquet au build.

**Comment** : `lmstfy detect` lit le dépôt (remotes git, CI, liens de la doc, clés `ABC-123`, dépendances) et
l'état du poste (CLI connectés, MCP déjà déclarés). Lecture seule, environ 1 s, aucun jeton lu.

**Ce qui part sur le réseau** : rien pour la détection. `lmstfy recipe` confie la détection à l'agent.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-lmstfy.tar.gz -o mods/fg-lmstfy.tar.gz
grep ' mods/fg-lmstfy.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-lmstfy.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-lmstfy && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-lmstfy
```

Ajoute ensuite ce bloc dans la colonne de droite de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-lmstfy", "type": "block", "size": { "px": 260 }, "content": { "mod": "fg-lmstfy" } }
```

## Sans Herdr (Claude Code, OpenCode, Codex…)

lmstfy est d'abord un CLI et un serveur MCP. Son paquet est publié à côté de herdr-fg :

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSLO https://sdlc-forge.com/herdr/lmstfy.tar.gz
grep ' lmstfy.tar.gz$' SHA256SUMS | sha256sum -c -
tar -xzf lmstfy.tar.gz                   # → lmstfy/
sh lmstfy/install.sh --no-mod            # CLI dans ~/.local/bin + MCP dans les agents présents

cd ~/projets/acme
lmstfy                                   # ce que le dépôt utilise et ce qui est branché
lmstfy recipe --agent claude             # l'agent affine → .lmstfy/recipe.{json,md}
lmstfy apply                             # branche, étape par étape
```

Sans MCP : `--no-mcp`, puis `lmstfy prompt` à coller dans n'importe quel agent.

## Vérifier

- **Avant d'installer** : la somme de `fg-lmstfy.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-lmstfy && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-lmstfy` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-lmstfy`. Pour lmstfy lui-même : `rm ~/.local/bin/lmstfy` et retirer le serveur MCP `lmstfy` de tes agents.
