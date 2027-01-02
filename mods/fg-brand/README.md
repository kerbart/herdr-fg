# fg-brand: the SDLC Forge header for Herdr

**The layout's header: the SDLC Forge logo, light or dark.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-brand/) · [brand on sdlc-forge.com](https://sdlc-forge.com/brand/)

The layout's header: the SDLC Forge logo, in its light or dark version depending on the theme. Once a day it reads
its latest version number from sdlc-forge.com (`SDLC_FORGE_QUIET=1` turns it off). The `fg-dark` and `fg-light` themes (orange `#F25C1F`) come with the full layout.

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/brand/install.sh | sh -s -- --herdr
```

It downloads the tile and puts it in
`~/.config/herdr-app/mods/fg-brand`. Then add this block to the right column, first of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-brand", "type": "block", "size": { "px": 64 }, "content": { "mod": "fg-brand" } }
```

## Without Herdr

Not applicable: it is a Herdr visual element. The logos (`logo-dark.png`, `logo-light.png`) are in the archive.

## Uninstall

`curl -fsSL https://sdlc-forge.com/brand/install.sh | sh -s -- --uninstall`, then remove the `fg-brand` block from your layout.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
