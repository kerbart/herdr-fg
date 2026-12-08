# fg-transcripts — Transcripts

**Files Teams transcripts into your projects; your agent writes the minutes.** A tile of the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg) · [all tiles](https://sdlc-forge.com/herdr/modules/) · [web page](https://sdlc-forge.com/herdr/modules/fg-transcripts/)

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
herdr-fg-verify          # SHA-256 of the package and of every installed file
```

## In Herdr, the tile alone

To add it to a Herdr layout of your own. Linux: `sha256sum`; macOS: `shasum -a 256`.

```sh
mkdir -p ~/fg && cd ~/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-transcripts.tar.gz -o mods/fg-transcripts.tar.gz
grep ' mods/fg-transcripts.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
mkdir -p ~/.config/herdr-app/mods
tar -xzf mods/fg-transcripts.tar.gz -C ~/.config/herdr-app/mods
(cd ~/.config/herdr-app/mods/fg-transcripts && sha256sum -c MANIFEST.sha256)
herdr-app check ~/.config/herdr-app/mods/fg-transcripts
```

Then add this block to the right column of your layout (`~/.config/herdr-app/layouts/<layout>.json`) and reload the layout
(ctrl-shift-L):

```json
{ "id": "fg-transcripts", "type": "block", "size": { "px": 240 }, "content": { "mod": "fg-transcripts" } }
```

## Without Herdr (Claude Code, OpenCode, Codex, agy, Gemini CLI)

`transcripts.mjs` files the transcript and prints the instruction for the agent. Needs Node.js ≥ 20.

```sh
mkdir -p ~/.local/share/fg && cd ~/.local/share/fg
curl -fsSL https://sdlc-forge.com/herdr/SHA256SUMS -o SHA256SUMS
curl -fsSL --create-dirs https://sdlc-forge.com/herdr/mods/fg-transcripts.tar.gz -o mods/fg-transcripts.tar.gz
grep ' mods/fg-transcripts.tar.gz$' SHA256SUMS | sha256sum -c -        # must print “OK”
tar -xzf mods/fg-transcripts.tar.gz && (cd fg-transcripts && sha256sum -c MANIFEST.sha256)
alias fgt='node ~/.local/share/fg/fg-transcripts/transcripts.mjs'

fgt list                                                  # .vtt files waiting in ~/Downloads
fgt import ~/Downloads/Weekly\ sync.vtt ~/projects/acme   # → 2026-12-08-weekly-sync (transcripts/ + notes/)
cd ~/projects/acme
```

Then the minutes, with your agent, from the project folder:

```sh
claude   "$(fgt prompt resume 2026-12-08-weekly-sync)"
codex    "$(fgt prompt resume 2026-12-08-weekly-sync)"
opencode --prompt "$(fgt prompt resume 2026-12-08-weekly-sync)"
gemini   -i "$(fgt prompt resume 2026-12-08-weekly-sync)"
```

`resume` → `notes/<name>.md`; `actions` → `notes/<name>-actions.md`. With agy, paste the output of
`fgt prompt resume <name>` into the session. The instructions are in French; the agent answers in that language.

## Verify

- **Before installing**: the checksum of `fg-transcripts.tar.gz` is in [`SHA256SUMS`](https://sdlc-forge.com/herdr/SHA256SUMS), published on the site
  and attached to every [GitHub release](https://github.com/kerbart/herdr-fg/releases). Both must match.
- **Once installed**: each tile ships its `MANIFEST.sha256` (one line per file). `herdr-fg-verify` checks them all;
  for this tile only: `cd ~/.config/herdr-app/mods/fg-transcripts && sha256sum -c MANIFEST.sha256`.

## Uninstall

Remove the `fg-transcripts` block from the layout, then `rm -rf ~/.config/herdr-app/mods/fg-transcripts`.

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
