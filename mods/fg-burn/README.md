# fg-burn — Burn

Tuile du [layout Herdr SDLC Forge](../../README.md) · [toutes les tuiles](https://sdlc-forge.com/herdr/modules/)

Énergie, eau et CO₂e **estimés** des agents du poste, sur 24 h ou 7 jours. Quatre vues défilent toutes les 8 s :
énergie par agent, eau, CO₂e et équivalent en km de voiture, répartition par type de token. Clic : nouveau relevé.

**Comment** : `probe.mjs` (Node, lecture seule) lit les relevés locaux toutes les 10 min :
`~/.claude/projects/*/*.jsonl` (Claude Code), `~/.codex/sessions` (Codex), `opencode stats` (OpenCode).
agy et Gemini CLI ne laissent pas de relevé local : signalés, non comptés.

**Ce qui part sur le réseau** : rien. Aucun jeton n'est lu.

**Coefficients** (props du bloc, ou variable `FG_BURN` hors Herdr), par millier de tokens :

```json
{ "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }
```

Ce sont des ordres de grandeur, pas une mesure : le fournisseur ne publie pas la consommation réelle.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-burn.tar.gz -o mods/fg-burn.tar.gz
grep ' mods/fg-burn.tar.gz$' SHA256SUMS | sha256sum -c -        # doit afficher « OK »
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-burn.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-burn && sha256sum -c MANIFEST.sha256 && echo conforme)
herdr-app check ~/.config/herdr-app/mods/fg-burn
```

Ajoute ensuite ce bloc dans la colonne de droite de ton layout (`~/.config/herdr-app/layouts/<layout>.json`), puis recharge le
layout (ctrl-shift-L) :

```json
{ "id": "fg-burn", "type": "block", "size": { "px": 180 }, "content": { "mod": "fg-burn" } }
```

## Sans Herdr (Claude Code, OpenCode, Codex…)

`burn.mjs` fait les mêmes calculs et les affiche dans le terminal. Prérequis : Node.js ≥ 20.

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-burn.tar.gz -o mods/fg-burn.tar.gz
grep ' mods/fg-burn.tar.gz$' SHA256SUMS | sha256sum -c -
tar -xzf mods/fg-burn.tar.gz && (cd fg-burn && sha256sum -c MANIFEST.sha256)

node fg-burn/burn.mjs            # aujourd'hui
node fg-burn/burn.mjs --week     # 7 jours
node fg-burn/burn.mjs --json     # pour un script ou un tableau de bord
FG_BURN='{"g_per_kwh":60}' node fg-burn/burn.mjs   # mix électrique français
```

Exemple :

```
Burn — aujourd'hui (estimation)
  Énergie  0,95 kWh
    Claude Code  ███████████████████· 0,92 kWh
    Codex        █··················· 0,03 kWh
  Eau      1,7 L   (1.8 L / kWh : refroidissement + production d'électricité)
  CO₂e     0,33 kg (350 g / kWh) ≈ 1,7 km en voiture essence
```

Dans Claude Code, une commande `/burn` : crée `~/.claude/commands/burn.md` contenant
`` !`node ~/.local/share/fg/fg-burn/burn.mjs` `` puis « Commente ce bilan en deux lignes ».

## Vérifier

- **Avant d'installer** : la somme de `fg-burn.tar.gz` est dans [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), publiée sur le site et
  jointe à chaque [release GitHub](https://github.com/kerbart/herdr-fg/releases). Les deux doivent être identiques.
- **Une fois posée** : chaque tuile contient son `MANIFEST.sha256` (une ligne par fichier).
  `herdr-fg-verify` les contrôle toutes ; pour cette tuile seule :
  `cd ~/.config/herdr-app/mods/fg-burn && sha256sum -c MANIFEST.sha256`.

## Désinstaller

Retire le bloc `fg-burn` du layout, puis `rm -rf ~/.config/herdr-app/mods/fg-burn`.
