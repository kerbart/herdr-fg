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

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- lmstfy --herdr
```

It downloads the tile, checks its SHA-256 and every file against its manifest, and puts it in
`~/.config/herdr-app/mods/fg-lmstfy`. Then add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-lmstfy", "type": "block", "size": { "px": 260 }, "content": { "mod": "fg-lmstfy" } }
```

## Without Herdr (Claude Code, OpenCode, Codex…)

lmstfy is first a CLI and an MCP server:

```sh
curl -fsSL https://sdlc-forge.com/herdr/lmstfy.sh | sh -s -- --no-mod   # CLI + MCP in the agents found; SHA-256 checked

cd ~/projects/acme
lmstfy                                   # what the repository uses and what is wired
lmstfy recipe --agent claude             # the agent refines it → .lmstfy/recipe.{json,md}
lmstfy apply                             # wires it, step by step
```

Without MCP: `--no-mcp`, then paste `lmstfy prompt` into any agent. Full docs: [kerbart/lmstfy](https://github.com/kerbart/lmstfy).

## Verify

`tile.sh` and the full installer check the SHA-256 for you and stop on any mismatch. The checksums are published
twice — in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS) on this site and on every
[GitHub release](https://github.com/kerbart/herdr-fg/releases) — so you can compare the two.

<details><summary>Check by hand</summary>

```sh
curl -fsSLO https://sdlc-forge.com/herdr/mods/fg-lmstfy.tar.gz
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS | grep ' mods/fg-lmstfy.tar.gz$' | sed 's| mods/| |' | sha256sum -c -   # macOS: shasum -a 256 -c -
```

<p>Once installed, each tile also carries a <code>MANIFEST.sha256</code>: <code>herdr-fg-verify</code> checks them all.</p>
</details>

## Uninstall

`curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- lmstfy --uninstall`, then remove the `fg-lmstfy` block from your layout. For lmstfy itself: `rm ~/.local/bin/lmstfy` and remove the `lmstfy` MCP server from your agents.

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
