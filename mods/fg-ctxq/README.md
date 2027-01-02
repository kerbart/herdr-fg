# fg-ctxq: your project, indexed for your agent

**Shows the ctxq index of the project you are in, and keeps it up to date.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-ctxq/) · [ctxq on sdlc-forge.com](https://sdlc-forge.com/ctxq/)

[ctxq](https://sdlc-forge.com/ctxq/) indexes docs, Office files, PDFs, transcripts and code, and answers your agent over MCP with
the passage, its file and its line. The tile shows whether the active project is indexed, and how fresh the index is.
`ctxq status` on every folder change, `ctxq sync` when it changes (at most once a minute). On click: install ctxq,
index, `ctxq setup` (writes `.mcp.json` and `AGENTS.md` into the folder).

**What leaves the machine**: nothing from your project by default: keyword search and the index run locally. Once a day the tile reads its latest version number from sdlc-forge.com (`SDLC_FORGE_QUIET=1` turns it off). Switching to Ollama opens a tab to set it up.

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

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
