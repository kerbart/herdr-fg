# fg-ctxq — ctxq

**The ctxq index of the project you are in, kept in sync.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-ctxq/) · [ctxq on sdlc-forge.com](https://sdlc-forge.com/ctxq/)

The [ctxq](https://ctxq.dev) index of the project the active terminal is in: installed or not, indexed or not, how fresh.
`ctxq status` on every folder change, `ctxq sync` when it changes (at most once a minute). On click: install ctxq,
index, `ctxq setup` (writes `.mcp.json` and `AGENTS.md` into the folder).

**What leaves the machine**: nothing by default (local embeddings). Switching to Ollama opens a tab to set it up.

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/ctxq/install.sh | sh -s -- --herdr
```

It downloads the tile and puts it in
`~/.config/herdr-app/mods/fg-ctxq`. Then add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-ctxq", "type": "block", "size": { "px": 200 }, "content": { "mod": "fg-ctxq" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, Copilot, Gemini CLI…)

The tile is only a dashboard: without Herdr, use ctxq directly. It installs from the GitHub Releases of
[kerbart/ctxq](https://github.com/kerbart/ctxq).

```sh
curl -fsSL https://sdlc-forge.com/ctxq/install.sh | sh   # → ~/.local/bin/ctxq, no root
cd ~/projects/acme
ctxq index                                      # first indexing
ctxq setup                                      # MCP for the agents found + AGENTS.md
ctxq setup --client opencode                    # or one agent (claude, codex, copilot, cursor, vscode…)
ctxq sync                                       # after changes (or let the agent call it)
ctxq search "where is payment handled?"
```

The agent then asks ctxq over MCP instead of walking the files. Remove: `ctxq setup --uninstall`.

## Uninstall

`curl -fsSL https://sdlc-forge.com/ctxq/install.sh | sh -s -- --uninstall` removes ctxq and the tile it installed (your indexes are kept), then remove the `fg-ctxq` block from your layout.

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
