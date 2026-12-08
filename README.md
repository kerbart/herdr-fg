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

    curl -fsSL https://herdr.sdlc-forge.com/install.sh | sh     # (à publier)
    ./install.sh                  # depuis le paquet ; ne remplace aucun fichier déjà présent
    ./install.sh --force          # met à jour, et repose la question de l'agent
    ./install.sh --agent=agy      # sans question : opencode, agy, claude, codex, gemini
    ./install.sh --no-agents      # layout seul
    ./install.sh --no-shell       # sans toucher au style du terminal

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

    ./build.sh      # dist/herdr-fg.tar.gz (lmstfy de ../lmstfy embarqué) + dist/install.sh + dist/version
