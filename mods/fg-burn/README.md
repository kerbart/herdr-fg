# fg-burn: energy, water and CO₂e of your coding agents

**Estimated energy, water and CO₂e of your coding agents, from local logs.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-burn/) · [burn on sdlc-forge.com](https://sdlc-forge.com/burn/)

Energy, water and CO₂e **estimated** for the agents on this machine, over 24 h or 7 days, read at a glance:

- **Three figures, always on screen**: ⚡ energy, 🌍 CO₂e, 💧 water. Small amounts stay readable (mg, ml, Wh with a
  decimal) instead of showing 0.
- **One concrete equivalent at a time**: a phone charge, a distance by petrol car, hours of a 10 W LED bulb. It changes
  every 8 s; click it for the next one.
- **Who burns what**: one bar shared by your harnesses, with a legend. Hover a figure or an agent for the token split
  (generated, read, cached) and the coefficients.
- **24 h · 7 d** switch in the header. Click **BURN** to measure again.

**How**: `probe.mjs` (Node, read-only) reads local usage logs every 10 minutes, and as soon as an agent finishes a response: `~/.claude/projects/**/*.jsonl`
(Claude Code, subagents included), `~/.codex/sessions` (Codex), `opencode stats --json` (OpenCode 2; the text table of OpenCode 1),
`~/.copilot/session-state/*/events.jsonl` (GitHub Copilot CLI), `~/.grok/sessions/*/*/usage.json` (Grok CLI) and
`~/.gemini/antigravity-cli/conversations/*.db` (agy, the Antigravity CLI; read with `node:sqlite`, or `sqlite3` on older Node).

**What leaves the machine**: nothing from your logs, and no token or credential is read. Once a day the tile reads its latest version number from sdlc-forge.com (`SDLC_FORGE_QUIET=1` turns it off).

**Coefficients** (block props, or the `FG_BURN` variable outside Herdr), per thousand tokens:

```json
{ "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }
```

These are orders of magnitude, not a measurement: providers do not publish actual consumption.

**Background** (block prop): `"transparent": true` leaves the tile without a background, so the layout's image or color
shows through. Off by default.

```json
{ "id": "fg-burn", "type": "block", "size": { "px": 180 }, "content": { "mod": "fg-burn", "props": { "transparent": true } } }
```

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/burn/install.sh | sh -s -- --herdr
```

It downloads the tile and puts it in
`~/.config/herdr-app/mods/fg-burn`. Then add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-burn", "type": "block", "size": { "px": 180 }, "content": { "mod": "fg-burn" } }
```

## Without Herdr (Claude Code, OpenCode, Codex…)

```sh
curl -fsSL https://sdlc-forge.com/burn/install.sh | sh        # installs the fg-burn command (needs Node.js ≥ 20)
fg-burn                                    # last 24 hours · --week for 7 days · --json for a script
```

The same maths as the tile. `FG_BURN='{"g_per_kwh":60}' fg-burn` for a low-carbon grid.

```
Burn · last 24 hours (estimate)
  Energy   0.95 kWh
    Claude Code  ███████████████████· 0.92 kWh
    Codex        █··················· 0.03 kWh
  Water    1.7 L   (1.8 L / kWh: cooling + power generation)
  CO₂e     0.33 kg (350 g / kWh) ≈ 1.7 km by petrol car
```

In Claude Code, a `/burn` command: `~/.claude/commands/burn.md` containing `` !`fg-burn` `` and “Comment on this in two lines.”

## Uninstall

`curl -fsSL https://sdlc-forge.com/burn/install.sh | sh -s -- --uninstall`, then remove the `fg-burn` block from your layout.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
