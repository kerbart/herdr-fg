# fg-burn — Burn

**Estimated energy, water and CO₂e of your coding agents, from local logs.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-burn/)

Energy, water and CO₂e **estimated** for the agents on this machine, over 24 h or 7 days, read at a glance:

- **Three figures, always on screen**: ⚡ energy, 🌍 CO₂e, 💧 water. Small amounts stay readable (mg, ml, Wh with a
  decimal) instead of showing 0.
- **One concrete equivalent at a time**: a phone charge, a distance by petrol car, hours of a 10 W LED bulb. It changes
  every 8 s; click it for the next one.
- **Who burns what**: one bar shared by your harnesses, with a legend. Hover a figure or an agent for the token split
  (generated, read, cached) and the coefficients.
- **24 h · 7 d** switch in the header. Click **BURN** to measure again.

**How**: `probe.mjs` (Node, read-only) reads local usage logs every 10 minutes, and as soon as an agent finishes a response: `~/.claude/projects/*/*.jsonl`
(Claude Code), `~/.codex/sessions` (Codex), `opencode stats --json` (OpenCode 2; the text table of OpenCode 1). agy and Gemini CLI keep no local usage log:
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

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn --herdr
```

It downloads the tile, checks its SHA-256 and every file against its manifest, and puts it in
`~/.config/herdr-app/mods/fg-burn`. Then add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-burn", "type": "block", "size": { "px": 180 }, "content": { "mod": "fg-burn" } }
```

## Without Herdr (Claude Code, OpenCode, Codex…)

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn     # installs the fg-burn command (needs Node.js ≥ 20)
fg-burn                                    # today · --week for 7 days · --json for a script
```

The same maths as the tile. `FG_BURN='{"g_per_kwh":60}' fg-burn` for a low-carbon grid.

Output (labels are in French for now):

```
Burn — aujourd'hui (estimation)
  Énergie  0,95 kWh
    Claude Code  ███████████████████· 0,92 kWh
    Codex        █··················· 0,03 kWh
  Eau      1,7 L   (1.8 L / kWh : refroidissement + production d'électricité)
  CO₂e     0,33 kg (350 g / kWh) ≈ 1,7 km en voiture essence
```

In Claude Code, a `/burn` command: `~/.claude/commands/burn.md` containing `` !`fg-burn` `` and “Comment on this in two lines.”

## Verify

`tile.sh` and the full installer check the SHA-256 for you and stop on any mismatch. The checksums are published
twice — in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS) on this site and on every
[GitHub release](https://github.com/kerbart/herdr-fg/releases) — so you can compare the two.

<details><summary>Check by hand</summary>

```sh
curl -fsSLO https://sdlc-forge.com/herdr/mods/fg-burn.tar.gz
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS | grep ' mods/fg-burn.tar.gz$' | sed 's| mods/| |' | sha256sum -c -   # macOS: shasum -a 256 -c -
```

<p>Once installed, each tile also carries a <code>MANIFEST.sha256</code>: <code>herdr-fg-verify</code> checks them all.</p>
</details>

## Uninstall

`curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- burn --uninstall`, then remove the `fg-burn` block from your layout.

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
