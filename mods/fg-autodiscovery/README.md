# fg-autodiscovery — Projects detected

**Finds the projects on your machine and opens them as Herdr spaces.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-autodiscovery/)

Under the list of spaces, the tile suggests the folders on your machine that look like a project and have no space
yet. One click opens the space; “×” dismisses the suggestion.

**How**: a scan of your home folder (4 levels deep; Documents, Desktop, Downloads, Library and hidden folders are
skipped) lists git repositories and folders that have `transcripts/` or `notes/`. The agent chosen at install time
groups them into projects (12 at most) — no tools, in an empty folder. Without an agent, a simple grouping by folder.

**What leaves the machine**: folder paths only (relative to your home), sent to the agent's provider. No file content.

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
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-autodiscovery.tar.gz -o mods/fg-autodiscovery.tar.gz
grep ' mods/fg-autodiscovery.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-autodiscovery.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-autodiscovery && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-autodiscovery
```

Then add this block to the left column (under the spaces) of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-autodiscovery", "type": "block", "size": { "px": 220 }, "content": { "mod": "fg-autodiscovery" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

`discover.sh` runs the same scan and asks the same question, then prints the projects as JSON.
Needs `sh`, `find`, and a signed-in agent (otherwise: simple grouping).

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-autodiscovery.tar.gz -o mods/fg-autodiscovery.tar.gz
grep ' mods/fg-autodiscovery.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
tar -xzf mods/fg-autodiscovery.tar.gz && (cd fg-autodiscovery && sha256sum -c MANIFEST.sha256)

sh fg-autodiscovery/discover.sh                  # [{"folder":"…","name":"…","why":"…"}, …]
sh fg-autodiscovery/discover.sh --agent=opencode # opencode, agy, claude, codex, gemini
sh fg-autodiscovery/discover.sh --raw            # the raw list, no agent: nothing leaves the machine
```

To let your agent use it, add to its instructions file (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`):

> To find out which projects I work on, run `sh ~/.local/share/fg/fg-autodiscovery/discover.sh --raw` and group the
> folders yourself; do not read their content unless I ask.

Default agent: the one in `~/.config/herdr-fg/agent` if present, otherwise the first one installed.

## Verify

- **Before installing**: the checksum of `fg-autodiscovery.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-autodiscovery && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-autodiscovery` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-autodiscovery`. The cache lives in `~/.cache/fg-autodiscovery`.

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
