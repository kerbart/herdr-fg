<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="mods/fg-brand/logo-dark.png">
  <img src="mods/fg-brand/logo-light.png" width="250" alt="SDLC Forge">
</picture></p>

# herdr-fg — the Herdr layout for SDLC Forge

**One command, one question: which agent do you want?** herdr-fg sets up [Herdr](https://herdr.dev) as a workspace
for the coding agent of your choice — OpenCode, Antigravity (agy), Claude Code, Codex or Gemini CLI — with tiles
that give it the context it lacks. No company login, no imposed agent, nothing that needs `sudo`.

**Website: [sdlc-forge.com](https://sdlc-forge.com)** · [the layout and its tiles](https://sdlc-forge.com/herdr/modules/) · tools: [ctxq](https://sdlc-forge.com/ctxq/) · [lmstfy](https://sdlc-forge.com/lmstfy/) · [Autodiscovery](https://sdlc-forge.com/autodiscovery/) · [Burn](https://sdlc-forge.com/burn/) · [Transcripts](https://sdlc-forge.com/transcripts/)

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

- **Left**, under the spaces: **Projects detected** suggests the folders on your machine that look like a project
  and have no space yet. One click opens the space.
- **Right**:
  - **Agents** — the coding agents installed on this machine, one chip each; yours comes first. One click opens it
    in a new tab.
  - **lmstfy** — the tools the active repository uses (tickets, CI, docs…) and what is left to wire for the agent.
  - **Transcripts** — downloaded Teams `.vtt` files wait here; file them into a project, then let your agent write
    the minutes or the action list.
  - **Burn** — estimated energy, CO₂e and water of your agents over 24 h or 7 days, at a glance, with one concrete
    equivalent at a time (phone charges, car kilometres, LED hours) and each agent's share.
  - **ctxq** — the [ctxq](https://ctxq.dev) index of the active project, kept in sync.
  - Under the header, **one chip per tile** shows or hides it; the choice survives a restart. Transcripts is hidden
    by default.

Every tile also works **without Herdr**, next to any agent: see [the tiles](#the-tiles).

## Install

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh                      # first install
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --force        # update, asks the agent again
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --agent=agy    # no question: opencode, agy, claude, codex, gemini
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-agents    # layout only
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-shell     # leave the terminal style alone
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-herdr     # don't install or open the Herdr app
```

The agents already on the machine are offered first (the first one is the default); otherwise **OpenCode** (open
source, any provider), then **agy**. The choice is kept in `~/.config/herdr-fg/agent`. Then, without further questions:

1. **Node.js** if missing (≥ 22, pinned, checksum-verified, in `~/.local`).
2. **The agent** if missing (its official installer), **ctxq** and **lmstfy**, both wired to the agent over MCP. A
   ctxq already installed is kept as is, binary and index; one older than 3.0 is upgraded.
3. **Terminal style** (oh-my-zsh + powerlevel10k), only if the terminal is not customised already.
4. **The layout**: themes, tiles, the agent in Herdr's “+” menu.
5. **Herdr** if missing ([its official installer](https://herdr.dev/download/): `~/Applications`, no `sudo`), then it
   opens on the layout, when there is a screen to open it on (not over SSH without a desktop session, not in CI).
   On a first launch, your agent opens in a space, in the folder you ran the install from (your home folder: a space
   named “Accueil”).

You sign in to the agent the first time you open it, with its provider. Nothing is replaced without `--force`.
Log: `~/Library/Logs/herdr-fg/install.log` (macOS), `~/.local/state/herdr-fg/install.log` (Linux).

## Verify (SHA-256)

Every release publishes `SHA256SUMS` — the checksum of the package, of each tile and of lmstfy — both on
[sdlc-forge.com/herdr/SHA256SUMS](https://sdlc-forge.com/herdr/SHA256SUMS) and on the
[GitHub release](https://github.com/kerbart/herdr-fg/releases). Two independent sources to compare.

- **Download**: the installer checks the package against `SHA256SUMS` before unpacking, and stops on mismatch. To trust
  GitHub rather than the site, pin the checksum from the release:
  `HERDR_FG_SHA256=<sha256 of herdr-fg.tar.gz> curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh`
- **The installer itself**: `curl -fsSLO https://sdlc-forge.com/herdr/install.sh && sha256sum install.sh`
  (macOS: `shasum -a 256`), then compare with `SHA256SUMS` before running it.
- **What is installed**: the package ships `MANIFEST.sha256` (one line per file), and each tile its own.
  `herdr-fg-verify` recomputes everything — package, tiles, themes, layout, lmstfy — and exits 1 on any difference.
  `herdr-fg-verify --online` also checks that the local manifest is the one published for this version.
  The installer runs it at the end.

## The tiles

Each tile has its own page: what it does, what leaves the machine, and exact steps to install it **in Herdr** (with
this layout, or alone in a layout of yours) or **without Herdr**, next to Claude Code, OpenCode, Codex, agy or Gemini.

| Tile | Without Herdr | Page |
|---|---|---|
| Agents | — | [mods/fg-agents](mods/fg-agents/README.md) |
| Projects detected | `discover.sh` | [mods/fg-autodiscovery](mods/fg-autodiscovery/README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-autodiscovery/) |
| Burn | `burn.mjs` | [mods/fg-burn](mods/fg-burn/README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-burn/) |
| Transcripts | `transcripts.mjs` | [mods/fg-transcripts](mods/fg-transcripts/README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-transcripts/) |
| ctxq | [ctxq](https://github.com/kerbart/ctxq) | [mods/fg-ctxq](mods/fg-ctxq/README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-ctxq/) |
| lmstfy | [lmstfy](https://github.com/kerbart/lmstfy) | [docs/fg-lmstfy.README.md](docs/fg-lmstfy.README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-lmstfy/) |
| SDLC Forge header | — | [mods/fg-brand](mods/fg-brand/README.md) · [web](https://sdlc-forge.com/herdr/modules/fg-brand/) |

What runs on your machine, in short:

- `fg-autodiscovery` scans your home folder (4 levels; Documents, Desktop, Downloads and hidden folders skipped) for git
  repositories and folders with `transcripts/` or `notes/`, then asks the chosen agent — no tools — to group them into
  projects. Only folder paths leave the machine.
- `fg-burn` runs `probe.mjs` (read-only) every 10 minutes over `~/.claude/projects`, `~/.codex/sessions` and
  `opencode stats`. Nothing leaves the machine.
- `fg-transcripts` reads `.vtt` files from `~/Downloads` and moves the one you pick. Nothing leaves the machine until you
  ask your agent for minutes.
- `fg-ctxq` runs `ctxq status`, and `ctxq sync` when the folder changes (at most once a minute).
- `fg-lmstfy` is the tile from [lmstfy](https://github.com/kerbart/lmstfy), added to the package at build time.

## Build and publish

```sh
./build.sh      # dist/: herdr-fg.tar.gz, mods/*.tar.gz, lmstfy.tar.gz, install.sh, version, MANIFEST.sha256, SHA256SUMS
./publish.sh    # dist/ → sdlc-forge.com/herdr/ (+ tile pages), then a GitHub release with the same files
```

`build.sh` embeds lmstfy from `../lmstfy` (`LMSTFY_SRC=` to point elsewhere).

`tests/run-e2e.sh` installs everything on a fresh Ubuntu 24.04 container (OpenCode signed in through OpenRouter) and
runs 26 checks: install, checksums, every tile with and without Herdr, minutes written by the agent, tampering.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Each one works on its own; together they
make the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://sdlc-forge.com/ctxq/) · [GitHub](https://github.com/kerbart/ctxq) · [ctxq.dev](https://ctxq.dev) | Indexes docs, live inventories and code; agents ask over MCP and get short, sourced passages |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://sdlc-forge.com/lmstfy/) · [GitHub](https://github.com/kerbart/lmstfy) | Detects the tools a repository uses (tickets, CI, docs, errors, designs) and wires them to the agent |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://sdlc-forge.com/burn/) · [source](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://sdlc-forge.com/herdr/modules/) · [GitHub](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
