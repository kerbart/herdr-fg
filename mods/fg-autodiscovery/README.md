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

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- autodiscovery --herdr
```

It downloads the tile, checks its SHA-256 and every file against its manifest, and puts it in
`~/.config/herdr-app/mods/fg-autodiscovery`. Then add this block to the left column (under the spaces) of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-autodiscovery", "type": "block", "size": { "px": 220 }, "content": { "mod": "fg-autodiscovery" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

```sh
curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- autodiscovery     # installs the fg-discover command
fg-discover                                          # your projects, as a table
```

```
fg-discover · projects on this machine

  ✓ Scanned ~ · 42 candidate folders
  ✓ Grouped by opencode in 48s

  12 projects · most recent first

  NAME          FOLDER              WHY
  Engie         ~/engie             client, ai-foundry repos grouped
  Mediatransport ~/mediatransport   notes, bootstrap repo included
  …
```

While it runs you see each step (scan, then the agent grouping with a timer). `fg-discover ~/clients` scans
another folder. `--json` prints JSON for scripts (also when the output is piped). `--agent=opencode` (or agy,
claude, codex, gemini) picks the agent; `--raw` prints the folder list without asking any agent — then nothing
leaves the machine.

To let your agent use it, add one line to its instructions (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`):

> To find out which projects I work on, run `fg-discover --raw`.

## Verify

`tile.sh` and the full installer check the SHA-256 for you and stop on any mismatch. The checksums are published
twice — in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS) on this site and on every
[GitHub release](https://github.com/kerbart/herdr-fg/releases) — so you can compare the two.

<details><summary>Check by hand</summary>

```sh
curl -fsSLO https://sdlc-forge.com/herdr/mods/fg-autodiscovery.tar.gz
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS | grep ' mods/fg-autodiscovery.tar.gz$' | sed 's| mods/| |' | sha256sum -c -   # macOS: shasum -a 256 -c -
```

<p>Once installed, each tile also carries a <code>MANIFEST.sha256</code>: <code>herdr-fg-verify</code> checks them all.</p>
</details>

## Uninstall

`curl -fsSL https://sdlc-forge.com/herdr/tile.sh | sh -s -- autodiscovery --uninstall`, then remove the `fg-autodiscovery` block from your layout. The cache lives in `~/.cache/fg-autodiscovery`.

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
