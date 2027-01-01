# fg-transcripts — Transcripts

**Files Teams transcripts into your projects; your agent writes the minutes.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-transcripts/) · [transcripts on sdlc-forge.com](https://sdlc-forge.com/transcripts/)

Downloaded Teams transcripts (`.vtt`) wait in the tile (`~/Downloads` by default, or dropped on it). “Classer” files
the transcript into the project's `transcripts/`, with a markdown version (one speaker turn per paragraph) that ctxq
indexes. “Résumer” and “Actions” open your agent in the project: it writes the minutes (`notes/<name>.md`) or the
action list (`notes/<name>-actions.md`), without making anything up.

**What leaves the machine**: nothing while filing. Minutes and actions send the transcript to the agent's provider,
like any session.

**Props**: `{ "inbox": "~/Downloads", "projects": "~/projets" }` (both optional).

## In Herdr, with the SDLC Forge layout

The full install sets the tile up, already placed, with the other tiles and the agent of your choice:

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own:

```sh
curl -fsSL https://sdlc-forge.com/transcripts/install.sh | sh -s -- --herdr
```

It downloads the tile and puts it in
`~/.config/herdr-app/mods/fg-transcripts`. Then add this block to the right column of your layout
(`~/.config/herdr-app/layouts/<layout>.json`) and reload it with ctrl-shift-L:

```json
{ "id": "fg-transcripts", "type": "block", "size": { "px": 240 }, "content": { "mod": "fg-transcripts" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

```sh
curl -fsSL https://sdlc-forge.com/transcripts/install.sh | sh      # installs fg-transcripts (Node.js ≥ 20)
fg-transcripts import ~/Downloads/Weekly\ sync.vtt ~/projects/acme   # → 2026-12-08-weekly-sync
cd ~/projects/acme && opencode run "$(fg-transcripts prompt resume 2026-12-08-weekly-sync)"
```

`import` refuses a project inside a git repository, where a transcript could leave with a commit; `--allow-git` overrides it.

The last line asks your agent for the minutes, written to `notes/<name>.md` (`actions` instead of `resume` for the
action list). Same with `claude -p`, `codex exec` or `gemini -p`; with agy, paste the prompt into the session.
`fg-transcripts list` shows the `.vtt` files waiting in `~/Downloads`. The instructions are in French.

## Uninstall

`curl -fsSL https://sdlc-forge.com/transcripts/install.sh | sh -s -- --uninstall`, then remove the `fg-transcripts` block from your layout.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Each one works on its own; together they
make the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://github.com/kerbart/ctxq) | Indexes docs, live inventories and code; agents ask over MCP and get short, sourced passages |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://github.com/kerbart/lmstfy) | Detects the tools a repository uses (tickets, CI, docs, errors, designs) and wires them to the agent |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
