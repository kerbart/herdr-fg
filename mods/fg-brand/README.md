# fg-brand — SDLC Forge header

**The layout's header: the SDLC Forge logo, light or dark.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-brand/)

The layout's header: the SDLC Forge logo, in its light or dark version depending on the theme. No command, nothing on
the network. The `fg-dark` and `fg-light` themes (orange `#F25C1F`) come with the full layout.

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
herdr-fg-verify          # SHA-256 of the package and of every installed file
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- brand --herdr
```

It downloads the tile, checks its SHA-256 and every file against its manifest, and puts it in
`~/.config/herdr-app/mods/fg-brand`. Then add this block to the right column, first of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-brand", "type": "block", "size": { "px": 64 }, "content": { "mod": "fg-brand" } }
```

## Without Herdr

Not applicable: it is a Herdr visual element. The logos (`logo-dark.png`, `logo-light.png`) are in the archive.

## Verify

`tile.sh` and the full installer check the SHA-256 for you and stop on any mismatch. The checksums are published
twice — in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS) on this site and on every
[GitHub release](https://github.com/kerbart/herdr-fg/releases) — so you can compare the two.

<details><summary>Check by hand</summary>

```sh
curl -fsSLO https://sdlc-forge.com/herdr/mods/fg-brand.tar.gz
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS | grep ' mods/fg-brand.tar.gz$' | sed 's| mods/| |' | sha256sum -c -   # macOS: shasum -a 256 -c -
```

<p>Once installed, each tile also carries a <code>MANIFEST.sha256</code>: <code>herdr-fg-verify</code> checks them all.</p>
</details>

## Uninstall

`curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- brand --uninstall`, then remove the `fg-brand` block from your layout.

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
