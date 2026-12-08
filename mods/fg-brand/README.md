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

To add it to a Herdr layout of your own. Linux: `sha256sum`; macOS: `shasum -a 256`.

```sh
mkdir -p ~/fg && cd ~/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-brand.tar.gz -o mods/fg-brand.tar.gz
grep ' mods/fg-brand.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-brand.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-brand && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-brand
```

Then add this block to the right column, first of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-brand", "type": "block", "size": { "px": 64 }, "content": { "mod": "fg-brand" } }
```

## Without Herdr

Not applicable: it is a Herdr visual element. The logos (`logo-dark.png`, `logo-light.png`) are in the archive.

## Verify

- **Before installing**: the checksum of `fg-brand.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-brand && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-brand` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-brand`.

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
