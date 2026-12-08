# fg-ctxq — ctxq

**The ctxq index of the project you are in, kept in sync.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-ctxq/)

The [ctxq](https://ctxq.dev) index of the project the active terminal is in: installed or not, indexed or not, how fresh.
`ctxq status` on every folder change, `ctxq sync` when it changes (at most once a minute). On click: install ctxq,
index, `ctxq setup` (writes `.mcp.json` and `AGENTS.md` into the folder).

**What leaves the machine**: nothing by default (local embeddings). Switching to Ollama opens a tab to set it up.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-ctxq.tar.gz -o mods/fg-ctxq.tar.gz
grep ' mods/fg-ctxq.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-ctxq.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-ctxq && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-ctxq
```

Then add this block to the right column of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-ctxq", "type": "block", "size": { "px": 200 }, "content": { "mod": "fg-ctxq" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, Copilot, Gemini CLI…)

The tile is only a dashboard: without Herdr, use ctxq directly. Its installer verifies the SHA-256 of the archive
itself (GitHub Releases of [kerbart/ctxq](https://github.com/kerbart/ctxq)).

```sh
curl -fsSL https://ctxq.dev/install.sh | sh     # → ~/.local/bin/ctxq, no root
cd ~/projects/acme
ctxq index                                      # first indexing
ctxq setup                                      # MCP for the agents found + AGENTS.md
ctxq setup --client opencode                    # or one agent (claude, codex, copilot, cursor, vscode…)
ctxq sync                                       # after changes (or let the agent call it)
ctxq search "where is payment handled?"
```

The agent then asks ctxq over MCP instead of walking the files. Remove: `ctxq setup --uninstall`.

## Verify

- **Before installing**: the checksum of `fg-ctxq.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-ctxq && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-ctxq` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-ctxq`.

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
