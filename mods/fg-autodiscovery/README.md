# fg-autodiscovery: find the projects on your machine

**Finds the projects on your machine and opens them as Herdr spaces.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-autodiscovery/) · [autodiscovery on sdlc-forge.com](https://sdlc-forge.com/autodiscovery/)

Under the list of spaces, the tile lists the folders that look like a project and have no space yet. One click opens the space; “×” dismisses the suggestion.

**How**: a scan of your home folder (4 levels deep; Documents, Desktop, Downloads, Library and hidden folders are
skipped) lists git repositories and folders that have `transcripts/` or `notes/`. The agent chosen at install time
groups them into 12 projects at most. It runs in an empty folder and is told to use no tool. If you chose no agent, the
first one installed is used; if none is installed or it does not answer, folders are grouped by their parent. The tile
scans the first time it shows, then when you click its header.

**What leaves the machine**: a list of up to 150 folders, sent to the agent's provider: path relative to your home,
kind (git or notes), days since the last change. No file content. Once a day the tile reads its latest version number from sdlc-forge.com (`SDLC_FORGE_QUIET=1` turns it off).

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/autodiscovery/install.sh | sh -s -- --herdr
```

It downloads the tile and puts it in
`~/.config/herdr-app/mods/fg-autodiscovery`. Then add this block to the left column (under the spaces) of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-autodiscovery", "type": "block", "size": { "px": 220 }, "content": { "mod": "fg-autodiscovery" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

```sh
curl -fsSL https://sdlc-forge.com/autodiscovery/install.sh | sh        # installs the fg-discover command
fg-discover                                          # your projects, as a table
```

```
fg-discover · projects on this machine

  ✓ Scanned ~ · 42 candidate folders
  ✓ Grouped by opencode in 48s

  12 projects · most recent first

  NAME          FOLDER              WHY
  Acme          ~/acme              client, 3 repos grouped
  Retail PIM    ~/retail-pim        notes, 1 repo included
  …
```

While it runs you see each step (scan, then the agent grouping with a timer). `fg-discover ~/clients` scans
another folder. `--json` prints JSON for scripts (also when the output is piped). `--agent=opencode` (or agy,
claude, codex, gemini) picks the agent; `--raw` prints the folder list without asking any agent: no folder path
leaves the machine.

To let your agent use it, add one line to its instructions (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`):

> To find out which projects I work on, run `fg-discover --raw`.

## Uninstall

`curl -fsSL https://sdlc-forge.com/autodiscovery/install.sh | sh -s -- --uninstall`, then remove the `fg-autodiscovery` block from your layout. The cache lives in `~/.cache/fg-autodiscovery`.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
