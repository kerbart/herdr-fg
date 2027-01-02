<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="mods/fg-brand/logo-dark.png">
  <img src="mods/fg-brand/logo-light.png" width="250" alt="SDLC Forge">
</picture></p>

# herdr-fg: a Herdr workspace for your coding agent

**One command turns [Herdr](https://herdr.dev) into a workspace for Claude Code, Codex, OpenCode, Antigravity (agy) or
Gemini CLI**, with tiles that give the agent your project's context: its docs and code, its tools, its meetings.

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh
```

It asks one question: which agent do you want? macOS and Linux, no `sudo`, MIT.

[Website](https://sdlc-forge.com) · [All tiles](https://sdlc-forge.com/herdr/modules/) · [Install options](#install) · [What leaves your machine](#what-leaves-your-machine)

## What you get

| Tile | What it does | Without Herdr |
|---|---|---|
| [**ctxq**](mods/fg-ctxq/README.md) | Indexes the project (docs, Office files, PDFs, transcripts, code). The agent gets the passage, with its file and line. | [`ctxq`](https://sdlc-forge.com/ctxq/) |
| [**lmstfy**](docs/fg-lmstfy.README.md) | Finds the tools the repository uses and connects the agent to them: Jira, GitLab, Confluence, [Microsoft Teams](#microsoft-teams), Sentry… | [`lmstfy`](https://sdlc-forge.com/lmstfy/) |
| [**Transcripts**](mods/fg-transcripts/README.md) | Files downloaded Teams transcripts (`.vtt`) into the right project; the agent writes the minutes or the actions. | [`fg-transcripts`](https://sdlc-forge.com/transcripts/) |
| [**Projects detected**](mods/fg-autodiscovery/README.md) | Finds the projects on your machine. One click opens one as a Herdr space. | [`fg-discover`](https://sdlc-forge.com/autodiscovery/) |
| [**Burn**](mods/fg-burn/README.md) | Estimates the energy, water and CO₂e of your agents, from local logs. | [`fg-burn`](https://sdlc-forge.com/burn/) |
| [**Agents**](mods/fg-agents/README.md) | The agents installed on this machine, one click away. | Herdr only |
| [**Tiles bar**](mods/fg-dock/README.md), [**header**](mods/fg-brand/README.md) | Shows or hides each tile (Transcripts is hidden at first); the SDLC Forge logo. | Herdr only |

## Microsoft Teams

`lmstfy apply --tool teams` lets your agent read the Teams chats and channels you allow, and your meeting transcripts.
It goes through [Rusty Teams](https://github.com/danieldaeschle/rusty-teams), an open-source Teams client with a local
MCP server: lmstfy installs it after you say yes, you sign in and choose what agents may read. The author of herdr-fg
contributes to that MCP server. Rusty Teams is not made by Microsoft; check that your company allows it.
[How it works](https://github.com/kerbart/lmstfy#microsoft-teams-chats-channels-and-meeting-transcripts)

## Install

```sh
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh                      # first install
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --force        # update, asks the agent again
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --agent=agy    # no question: opencode, agy, claude, codex, gemini
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-agents    # layout only
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-shell     # leave the terminal style alone
curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh -s -- --no-herdr     # don't install or open the Herdr app
```

The agents already on your machine are offered first (the first one is the default); otherwise **OpenCode** (open
source, any provider), then **agy**. The choice is kept in `~/.config/herdr-fg/agent`. Then, without further questions:

1. **Node.js** if missing (≥ 22, pinned, checksum-verified, in `~/.local`).
2. **The agent** if missing (its official installer), **ctxq** and **lmstfy**, both wired to the agent over MCP. A
   ctxq already installed is kept as is, binary and index; one older than 3.0 is upgraded.
3. **Terminal style** (oh-my-zsh + powerlevel10k), only if the terminal is not customised already.
4. **The layout**: themes, tiles, the agent in Herdr's “+” menu.
5. **Herdr** if missing ([its official installer](https://herdr.dev/download/): `~/Applications`, no `sudo`), then it
   opens on the layout, when there is a screen to open it on (not over SSH without a desktop session, not in CI).
   On a first launch, your agent opens in a space, in the folder you ran the install from (your home folder: a space
   named “Home”).

You sign in to the agent the first time you open it, with its provider.
Log: `~/Library/Logs/herdr-fg/install.log` (macOS), `~/.local/state/herdr-fg/install.log` (Linux).

**What it changes on your machine.** Tiles, themes and layouts already there are kept unless you add `--force`. These
change even without it:

- two lines added to your shell files (`~/.zprofile`, `~/.zshrc`, and `~/.bash_profile` if you use bash), for the PATH;
- `~/.zshrc`, if your terminal is not customised yet (a copy is kept; `--no-shell` skips this);
- OpenCode 1 replaced by OpenCode 2, if OpenCode is the agent you choose;
- a Node.js older than 22 in `~/.local/share/node` replaced by a current one;
- your agent added to Herdr's `programs.json`, and ctxq and lmstfy to the agent's MCP servers.

## Verify (SHA-256)

Every release publishes `SHA256SUMS`, the checksums of the package, of each tile and of lmstfy. The same list is on
[sdlc-forge.com](https://sdlc-forge.com/herdr/SHA256SUMS) and on the
[GitHub release](https://github.com/kerbart/herdr-fg/releases), so you can compare them.

- **Download**: the installer checks the package against `SHA256SUMS` before unpacking, and stops on mismatch. To trust
  GitHub rather than the site, pin the checksum from the release:
  `curl -fsSL https://sdlc-forge.com/herdr/install.sh | HERDR_FG_SHA256=<sha256 of herdr-fg.tar.gz> sh`
- **The installer itself**: `curl -fsSLO https://sdlc-forge.com/herdr/install.sh && sha256sum install.sh`
  (macOS: `shasum -a 256`), then compare with `SHA256SUMS` before running it.
- **What is installed**: the package ships `MANIFEST.sha256` (one line per file), and each tile its own.
  `herdr-fg-verify` recomputes everything (package, tiles, themes, layout, lmstfy), exits 1 on any difference and
  names the tiles that are not installed. `herdr-fg-verify --online` also compares the local manifest with the
  published one, and exits 1 when it cannot.
  The installer runs it at the end.

## What leaves your machine

Your files stay on your machine. Three things go out:

- **What your agent reads or is asked goes to its model provider**, as in any session: the passages ctxq finds, the
  transcript you ask minutes for, the detection `lmstfy recipe` refines.
- **Projects detected** sends your agent a list of up to 150 folders: path relative to your home folder, kind (git or
  notes), days since the last change. Never file content. It runs the first time the tile shows, with the agent you
  chose, or the first one installed if you chose none. To send nothing, remove the `fg-autodiscovery` block from the
  layout and use `fg-discover --raw`.
- **Once a day, each tool reads its latest version number** from sdlc-forge.com. `SDLC_FORGE_QUIET=1` turns it off.

ctxq searches by keywords or with local embeddings by default; if you point it at a remote embedding server, the text to
index goes there.

## Build and publish

```sh
./build.sh      # dist/: herdr-fg.tar.gz, mods/*.tar.gz, lmstfy.tar.gz, install.sh, version, MANIFEST.sha256, SHA256SUMS
./publish.sh    # dist/ → sdlc-forge.com/herdr/ (+ tile pages), then a GitHub release with the same files
```

`build.sh` embeds lmstfy from `../lmstfy` (`LMSTFY_SRC=` to point elsewhere).

`tests/run-e2e.sh` installs everything on a fresh Ubuntu 24.04 container (OpenCode signed in through OpenRouter) and
runs 26 checks: install, checksums, every tile with and without Herdr, minutes written by the agent, tampering.

## Part of SDLC Forge

Small, local-first tools that give a coding agent the context it is missing. Use one alone, or all of them with the [Herdr SDLC Forge layout](https://github.com/kerbart/herdr-fg).

| | Tool | What it does |
|---|---|---|
| <img src="https://sdlc-forge.com/assets/ctxq-192.png" width="28" alt=""> | [**ctxq**](https://sdlc-forge.com/ctxq/) · [GitHub](https://github.com/kerbart/ctxq) | Indexes docs, Office files, PDFs and code; the agent gets the passage, with its file and line |
| <img src="https://sdlc-forge.com/assets/lmstfy-192.png" width="28" alt=""> | [**lmstfy**](https://sdlc-forge.com/lmstfy/) · [GitHub](https://github.com/kerbart/lmstfy) | Connects your agent to the tools a repository uses: Jira, GitLab, Confluence, Microsoft Teams, Sentry… |
| <img src="https://sdlc-forge.com/assets/burn-192.png" width="28" alt=""> | [**Burn**](https://sdlc-forge.com/burn/) · [source](https://github.com/kerbart/herdr-fg/tree/main/mods/fg-burn) | Estimated energy, water and CO₂e of your agents, read from local logs |
| <img src="https://sdlc-forge.com/assets/favicon.png" width="28" alt=""> | [**herdr-fg**](https://sdlc-forge.com/herdr/modules/) · [GitHub](https://github.com/kerbart/herdr-fg) | The [Herdr](https://herdr.dev) layout that brings them together, with the agent you choose |

[sdlc-forge.com](https://sdlc-forge.com) · [all tiles](https://sdlc-forge.com/herdr/modules/) · MIT licensed
