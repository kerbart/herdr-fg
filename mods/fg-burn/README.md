# fg-burn — Burn

**Estimated energy, water and CO₂e of your coding agents, from local logs.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-burn/)

Energy, water and CO₂e **estimated** for the agents on this machine, over 24 h or 7 days. Four views rotate every 8 s:
energy per agent, water, CO₂e with its car-kilometre equivalent, and the split by token type. Click: measure again.

**How**: `probe.mjs` (Node, read-only) reads local usage logs every 10 minutes: `~/.claude/projects/*/*.jsonl`
(Claude Code), `~/.codex/sessions` (Codex), `opencode stats` (OpenCode). agy and Gemini CLI keep no local usage log:
they are listed, not counted.

**What leaves the machine**: nothing. No token or credential is read.

**Coefficients** (block props, or the `FG_BURN` variable outside Herdr), per thousand tokens:

```json
{ "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }
```

These are orders of magnitude, not a measurement: providers do not publish actual consumption.

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
herdr-fg-verify          # SHA-256 of the package and of every installed file
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own. Linux: `sha256sum`; macOS: `shasum -a 256`.

```sh
mkdir -p ~/fg && cd ~/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-burn.tar.gz -o mods/fg-burn.tar.gz
grep ' mods/fg-burn.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-burn.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-burn && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-burn
```

Then add this block to the right column of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-burn", "type": "block", "size": { "px": 180 }, "content": { "mod": "fg-burn" } }
```

## Without Herdr (Claude Code, OpenCode, Codex…)

`burn.mjs` does the same maths and prints it in the terminal. Needs Node.js ≥ 20.

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-burn.tar.gz -o mods/fg-burn.tar.gz
grep ' mods/fg-burn.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
tar -xzf mods/fg-burn.tar.gz && (cd fg-burn && sha256sum -c MANIFEST.sha256)

node fg-burn/burn.mjs            # today
node fg-burn/burn.mjs --week     # 7 days
node fg-burn/burn.mjs --json     # for a script or a dashboard
FG_BURN='{"g_per_kwh":60}' node fg-burn/burn.mjs   # a low-carbon grid
```

Output (labels are in French for now):

```
Burn — aujourd'hui (estimation)
  Énergie  0,95 kWh
    Claude Code  ███████████████████· 0,92 kWh
    Codex        █··················· 0,03 kWh
  Eau      1,7 L   (1.8 L / kWh : refroidissement + production d'électricité)
  CO₂e     0,33 kg (350 g / kWh) ≈ 1,7 km en voiture essence
```

A `/burn` command in Claude Code: create `~/.claude/commands/burn.md` containing
`` !`node ~/.local/share/fg/fg-burn/burn.mjs` `` followed by “Comment on this in two lines.”

## Verify

- **Before installing**: the checksum of `fg-burn.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-burn && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-burn` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-burn`.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Each one works on its own; together they
make the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) · [ctxq.dev](https://ctxq.dev) | Indexes docs, live inventories and code; agents ask over MCP and get short, sourced passages |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Detects the tools a repository uses (tickets, CI, docs, errors, designs) and wires them to the agent |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
