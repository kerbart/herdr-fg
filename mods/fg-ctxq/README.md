# fg-ctxq — ctxq

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

L'index [ctxq](https://ctxq.dev/) du projet où se trouve le terminal actif : installé ou non, indexé ou non, fraîcheur.
`ctxq status` à chaque changement de dossier, `ctxq sync` quand il change (au plus une fois par minute). Sur clic :
installer ctxq, indexer, `ctxq setup` (écrit `.mcp.json` et `AGENTS.md` dans le dossier).

**Ce qui part sur le réseau** : rien par défaut (embeddings locaux). L'option Ollama ouvre un onglet pour la choisir.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-ctxq.tar.gz -o mods/fg-ctxq.tar.gz
grep ' mods/fg-ctxq.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-ctxq.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-ctxq && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-ctxq
```

Ajoute ensuite ce bloc dans la colonne de droite de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-ctxq", "type": "block", "size": { "px": 200 }, "content": { "mod": "fg-ctxq" } }
```

## Sans Herdr (Claude Code, OpenCode, Codex, Copilot, Gemini CLI…)

La tuile n'est qu'un tableau de bord : sans Herdr, on utilise ctxq directement. Son installeur vérifie lui-même la
somme SHA-256 de l'archive (GitHub Releases, [github.com/kerbart/ctxq](https://github.com/kerbart/ctxq)).

```sh
curl -fsSL https://ctxq.dev/install.sh | sh     # → ~/.local/bin/ctxq, sans root
cd ~/projets/acme
ctxq index                                      # première indexation
ctxq setup                                      # MCP pour les agents présents + AGENTS.md
ctxq setup --client opencode                    # ou un agent précis (claude, codex, copilot, cursor, vscode…)
ctxq sync                                       # après des changements (ou laisse l'agent l'appeler)
ctxq search "où est géré le paiement ?"
```

L'agent appelle ensuite ctxq par MCP au lieu de parcourir les fichiers. Retirer : `ctxq setup --uninstall`.

## Vérifier

- **Avant d'installer** : la somme de `fg-ctxq.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-ctxq && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-ctxq` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-ctxq`.
