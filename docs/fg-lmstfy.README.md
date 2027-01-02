# fg-lmstfy: connect your agent to the tools of the repository

**Shows the tools the repository uses, and connects your agent to them.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-lmstfy/) · [lmstfy on sdlc-forge.com](https://sdlc-forge.com/lmstfy/)

One line per tool (tickets, CI, docs, chat, errors, designs…): green when the agent is connected, yellow when a step is
left. Click a yellow line to connect that tool.
This is the tile from [lmstfy](https://github.com/kerbart/lmstfy), added to the package at build time.

**How**: `lmstfy detect` reads the repository (git remotes, CI, links in the docs, `ABC-123` keys, dependencies) and
the machine (CLIs signed in, MCP servers already declared). Read-only, about 1 s, no token read.

**Microsoft Teams**: `lmstfy apply --tool teams` connects the agent to your chats, channels and meeting transcripts through
[Rusty Teams](https://github.com/danieldaeschle/rusty-teams), an open-source client not made by Microsoft
([details](https://github.com/kerbart/lmstfy#microsoft-teams-chats-channels-and-meeting-transcripts)).

**What leaves the machine**: nothing of the repository for detection (each CLI may ask its own service whether you are
signed in). `lmstfy recipe` hands the detection to your agent. Once a day the tile reads its latest version number from sdlc-forge.com (`SDLC_FORGE_QUIET=1` turns it off).

The tile alone needs the `lmstfy` CLI: see “Without Herdr” below (with `--no-mod`, the tile being the one installed here).

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

lmstfy and its tile, for a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/lmstfy/install.sh | sh -s -- --herdr
```

The tile goes to `~/.config/herdr-app/mods/fg-lmstfy`. Add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-lmstfy", "type": "block", "size": { "px": 260 }, "content": { "mod": "fg-lmstfy" } }
```

**Prepare** opens a tab where an agent writes the recipe (nothing is installed); **Wire** runs `lmstfy apply` in a tab:
each step says what will happen and what you will have to do, asks first, then checks it worked. An orange « update »
chip appears in the header when a newer lmstfy is out.

## Without Herdr (Claude Code, OpenCode, Codex…)

lmstfy is first a CLI and an MCP server:

```sh
curl -fsSL https://sdlc-forge.com/lmstfy/install.sh | sh   # CLI + MCP in the agents found

cd ~/projects/acme
lmstfy                                   # what the repository uses and what is wired
lmstfy recipe --agent claude             # the agent refines it → .lmstfy/recipe.{json,md}
lmstfy apply                             # wires it, step by step
```

Without MCP: `--no-mcp`, then paste `lmstfy prompt` into any agent. Full docs: [kerbart/lmstfy](https://github.com/kerbart/lmstfy).

## Update, uninstall

`lmstfy update` (or `sdlc-forge update`). To remove lmstfy, its tile and its MCP entries in your agents:
`curl -fsSL https://sdlc-forge.com/lmstfy/install.sh | sh -s -- --uninstall`, then drop the `fg-lmstfy` block from your layout.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
