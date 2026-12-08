# fg-lmstfy — lmstfy

**The tools your repository uses, and what is left to wire for the agent.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-lmstfy/)

The tools the active repository uses (tickets, CI, docs, errors, designs…) and what is left to wire for the agent.
This is the tile from [lmstfy](https://github.com/kerbart/lmstfy), added to the package at build time.

**How**: `lmstfy detect` reads the repository (git remotes, CI, links in the docs, `ABC-123` keys, dependencies) and
the machine (CLIs signed in, MCP servers already declared). Read-only, about 1 s, no token read.

**What leaves the machine**: nothing for detection. `lmstfy recipe` hands the detection to your agent.

The tile alone needs the `lmstfy` CLI: see “Without Herdr” below (with `--no-mod`, the tile being the one installed here).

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-lmstfy.tar.gz -o mods/fg-lmstfy.tar.gz
grep ' mods/fg-lmstfy.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-lmstfy.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-lmstfy && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-lmstfy
```

Then add this block to the right column of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-lmstfy", "type": "block", "size": { "px": 260 }, "content": { "mod": "fg-lmstfy" } }
```

## Without Herdr (Claude Code, OpenCode, Codex…)

lmstfy is first a CLI and an MCP server. Its installer checks the SHA-256 of the archive against `SHA256SUMS`:

```sh
curl -fsSL https://sdlc-forge.com/herdr/lmstfy.sh | sh -s -- --no-mod   # CLI in ~/.local/bin + MCP in the agents found

cd ~/projects/acme
lmstfy                                   # what the repository uses and what is wired
lmstfy recipe --agent claude             # the agent refines it → .lmstfy/recipe.{json,md}
lmstfy apply                             # wires it, step by step
```

Without MCP: `--no-mcp`, then paste `lmstfy prompt` into any agent. Full docs: [kerbart/lmstfy](https://github.com/kerbart/lmstfy).

## Verify

- **Before installing**: the checksum of `fg-lmstfy.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-lmstfy && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-lmstfy` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-lmstfy`. For lmstfy itself: `rm ~/.local/bin/lmstfy` and remove the `lmstfy` MCP server from your agents.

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
