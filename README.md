# Herdr — layout SDLC Forge

Un layout Herdr aux couleurs SDLC Forge (logo en tête, orange `#F25C1F`, clair et sombre) pour travailler avec **l'agent de son choix**.
Sans marque : pas de connexion d'entreprise, pas d'agent imposé.

- À gauche, sous la liste des spaces, **Projets détectés** propose les dossiers du poste qui ressemblent à un
  projet et n'ont pas encore de space : un clic ouvre le space, « × » retire la proposition.
- À droite :
  - **lmstfy** : les outils du dépôt actif (tickets, CI, doc…) et ce qu'il reste à brancher pour l'agent.
  - **Transcriptions** : les `.vtt` Teams téléchargés (`~/Downloads`) attendent ici. « Classer » les range dans
    `transcripts/` du projet (avec une version markdown que ctxq indexe) ; « Résumer » et « Actions » ouvrent ton
    harness, qui écrit le compte rendu ou la liste d'actions dans `notes/`.
  - **Burn** : énergie, eau et CO₂e estimés des agents du poste, sur 24 h ou 7 jours ; quatre vues qui défilent
    (énergie, eau, CO₂e et équivalents, répartition par type de token).
  - **ctxq** : l'index [ctxq](https://ctxq.dev/) du projet du terminal actif, synchronisé tout seul.

## Installer

    curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
    ./install.sh                  # depuis le paquet ; ne remplace aucun fichier déjà présent
    ./install.sh --force          # met à jour, et repose la question de l'agent
    ./install.sh --agent=agy      # sans question : opencode, agy, claude, codex, gemini
    ./install.sh --no-agents      # layout seul
    ./install.sh --no-shell       # sans toucher au style du terminal
    herdr-fg-verify               # vérifie les sommes SHA-256 (= ./install.sh --verify ; --online : compare au site)

**Une seule question : quel agent utiliser.** Les agents déjà présents sur le poste sont proposés en premier
(le premier est le choix par défaut) ; sinon **OpenCode** (open source, tous fournisseurs), puis **agy**
(Antigravity, Google). Le choix est gardé dans `~/.config/herdr-fg/agent`.

1. **Agent** : la question.
2. **Node.js** s'il manque (≥ 22, épinglé, somme vérifiée, dans `~/.local`, sans sudo).
3. **Agent et outils** : l'agent choisi s'il manque (installeur officiel : opencode.ai, antigravity.google,
   claude.ai ; npm pour Codex et Gemini CLI), **ctxq**, **lmstfy** (embarqué dans le paquet, MCP branché à
   l'agent choisi).
4. **Style du terminal** (`shell.sh`) : oh-my-zsh + powerlevel10k, seulement si le terminal n'est pas déjà
   personnalisé.
5. **Layout** : thèmes, tuiles, l'agent dans le menu « + » de Herdr, puis Herdr s'ouvre.

La connexion à l'agent se fait à sa première ouverture, chez son fournisseur.
Journal : `~/Library/Logs/herdr-fg/install.log` (macOS), `~/.local/state/herdr-fg/install.log` (Linux).

## Vérifier l'installation (SHA-256)

- **Le paquet téléchargé** : `install.sh` compare la somme de `herdr-fg.tar.gz` à celle de `SHA256SUMS` et s'arrête
  si elles diffèrent. Pour ne pas dépendre du seul site, impose la somme relevée sur la
  [release GitHub](https://github.com/kerbart/herdr-fg/releases) :
  `HERDR_FG_SHA256=<somme> curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh`.
- **Le script d'installation lui-même** : sa somme est aussi dans `SHA256SUMS`. Pour le contrôler avant de le lancer :
  `curl -fsSLO https://sdlc-forge.com/herdr/install.sh && sha256sum install.sh` (macOS : `shasum -a 256`).
- **Ce qui est posé** : le paquet contient `MANIFEST.sha256` (une ligne par fichier) et chaque tuile le sien.
  `herdr-fg-verify` recalcule tout : paquet, tuiles et thèmes chez Herdr, layout, lmstfy. Code de sortie 1 au
  moindre écart ; `--online` vérifie en plus que le MANIFEST local est celui publié pour cette version.
  L'installation lance cette vérification à la fin.

## Les tuiles, une par une

Chaque tuile a sa page : ce qu'elle fait, ce qui part sur le réseau, l'installation **dans Herdr** (avec le layout,
ou seule dans un layout existant) et **sans Herdr** (Claude Code, OpenCode, Codex, agy…), la vérification.
Chaque archive `mods/<tuile>.tar.gz` est publiée à part, avec sa somme dans `SHA256SUMS`.

| Tuile | Page | Sans Herdr |
|---|---|---|
| Projets détectés | [mods/fg-autodiscovery](mods/fg-autodiscovery/README.md) | `discover.sh` |
| Burn | [mods/fg-burn](mods/fg-burn/README.md) | `burn.mjs` |
| Transcriptions | [mods/fg-transcripts](mods/fg-transcripts/README.md) | `transcripts.mjs` |
| ctxq | [mods/fg-ctxq](mods/fg-ctxq/README.md) | `ctxq` ([github.com/kerbart/ctxq](https://github.com/kerbart/ctxq)) |
| lmstfy | [docs/fg-lmstfy.README.md](docs/fg-lmstfy.README.md) | `lmstfy` ([github.com/kerbart/lmstfy](https://github.com/kerbart/lmstfy)) |
| En-tête SDLC Forge | [mods/fg-brand](mods/fg-brand/README.md) | — |

En ligne : [sdlc-forge.com/herdr/modules](https://sdlc-forge.com/herdr/modules/).

## Ce que font les tuiles sur la machine

- `fg-autodiscovery` cherche sous le dossier personnel (4 niveaux, hors Documents, Bureau, Téléchargements et
  dossiers cachés) les dépôts git et les dossiers avec `transcripts/` ou `notes/`, puis demande à l'agent choisi
  (à défaut, le premier présent) de les regrouper en projets, sans outil. Seuls des chemins de dossiers partent,
  vers le fournisseur de cet agent. Sans agent, regroupement simple par dossier parent.
- `fg-burn` lance `probe.mjs` (Node, lecture seule) toutes les 10 min : tokens de `~/.claude/projects`,
  `~/.codex/sessions` et `opencode stats`. agy et Gemini CLI ne laissent pas de relevé local : signalés, non
  comptés. **Estimation**, coefficients par millier de tokens surchargeables dans les props du bloc :
  `{ "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }`.
- `fg-transcripts` lit les `.vtt` de `~/Downloads`, liste `~/projets`, déplace le fichier choisi et écrit sa version
  markdown. Rien ne part sur le réseau ; « Résumer » / « Actions » lancent l'agent choisi à l'installation.
- `fg-ctxq` lance `ctxq status`, et `ctxq sync` quand le dossier change (au plus une fois par minute).
  Sur clic : `ctxq setup` (écrit `.mcp.json` et `AGENTS.md` dans le dossier).
- `fg-lmstfy` (tuile de lmstfy, ajoutée au build) : voir son README (`vendor/lmstfy` dans le paquet).

## Publier

    ./build.sh          # dist/ : herdr-fg.tar.gz, mods/*.tar.gz, lmstfy.tar.gz, install.sh, version, MANIFEST.sha256, SHA256SUMS
    ./publish.sh        # dist/ → sdlc-forge.com/herdr/ (+ pages des tuiles), puis release GitHub avec les mêmes fichiers
