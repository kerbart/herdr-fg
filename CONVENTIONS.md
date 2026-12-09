# SDLC Forge — CLI and installer conventions

Every SDLC Forge tool (herdr-fg, ctxq, lmstfy, fg-discover, fg-burn, fg-transcripts) should feel like the same
product. Reference implementation: `mods/fg-autodiscovery/discover.sh`. Shared helpers: `lib/ui.sh` (POSIX sh),
`lib/ui.mjs` (Node ≥ 22, no dependencies) and `lib/update-chip.js` (Herdr tiles), copied into each package by `build.sh` — never fetched at run time.

## Command-line tools

- **English** everywhere: help, progress, errors.
- **`-h` / `--help`**: what it does · how to use it · what leaves the machine (and to whom) · examples.
- **`--version`** prints `<command> <version>` on stdout (e.g. `fg-burn 2026.12.09-2000`, `lmstfy 0.2.0`).
- **`update [--force]`** updates the tool from its latest release (see *Updates*).
- **stdout is for data, stderr is for humans.** Progress, notices and the « Next: » line go to stderr, and only
  when stderr is a terminal. Errors always go to stderr.
- **Progress**: one line per step, `✓` done, `✗` failed, `!` warning, `·` skipped; a spinner with elapsed seconds
  (`⠋ Asking claude to group them 12s`) for anything that can take more than a second.
- **Readable by default**: a table with a dim upper-case header and the first column in bold (`ui_table`, `table()`).
- **`--json`** for scripts — and automatically when stdout is not a terminal. JSON goes to stdout, nothing else.
- **Colours** only on a terminal; never with `NO_COLOR` set or `TERM=dumb`.
- **« Next: »** line at the end of a human run: the most likely next command.
- **Errors**: one short line saying what went wrong, then `Try: <command>` when there is something to try.
- **Exit codes**: `0` success · `1` failure · `2` usage error (unknown option, missing argument).

## Installers

One address per tool, all generated from one template (`tools/install.in.sh`) by `build.sh`:

```
curl -fsSL https://sdlc-forge.com/<tool>/install.sh | sh
curl -fsSL https://sdlc-forge.com/<tool>/install.sh | sh -s -- --herdr      # also the Herdr tile
curl -fsSL https://sdlc-forge.com/<tool>/install.sh | sh -s -- --uninstall
```

Tools: `herdr` (the layout), `ctxq`, `lmstfy`, `autodiscovery`, `burn`, `transcripts` (and `brand`, Herdr only).

- Output: header `sdlc forge · installing <tool>`, one `✓` line per step, `Try: <command> --help` at the end.
- **Source**: the GitHub release (`github.com/kerbart/<repo>/releases/latest/download/…`), then the
  sdlc-forge.com mirror if GitHub is unreachable (corporate proxies). Archive and `SHA256SUMS` always come from
  the same source.
- **Integrity check is silent**: no line about checksums on screen. A mismatch stops the installation with a
  clear message, changes nothing, and never falls back to another source.
- **Idempotent**: running it again updates; `--update` does nothing when already up to date; `--force` reinstalls
  (or goes back to the latest release from a newer build).
- **No sudo, never as root**: everything goes into `~/.local/bin`, `~/.local/share`, `~/.config/herdr-app`.
  `~/.local/bin` is added to the PATH (`# sdlc-forge: PATH` in `~/.profile` and the shell's rc file) if needed.
- Options of the first install are kept in `~/.config/sdlc-forge/installed/<tool>`; updates reuse them.
- Every installer also (re)writes the **`sdlc-forge`** command.
- Older addresses stay as relays: `/herdr/tile.sh -- <tile>` and `/herdr/lmstfy.sh` call the new installers;
  `ctxq.dev/install.sh` keeps working on its own.

## Updates

- `<command> update [--force]` downloads the tool's installer and runs it with `--update`:
  `fg-burn 2026.12.09-1959 → 2026.12.10-0900`, or `fg-burn 2026.12.10-0900 is already up to date`.
- **Passive check**, at most once a day, never blocking: `~/.cache/sdlc-forge/<tool>.update-check` (line 1 = time
  of the last check, line 2 = latest version seen) is refreshed in the background from
  `https://sdlc-forge.com/<tool>/version` (3 s max, failures are silent). The notice comes from that cache, on
  stderr, only when stdout and stderr are terminals:
  `lmstfy 0.3.0 is available (you have 0.2.0) — run: lmstfy update`.
  Off with `SDLC_FORGE_QUIET=1`, in CI (`CI` set), or when the output is not a terminal.
- `sdlc-forge status`: installed vs latest for every tool (table, or `--json`).
  `sdlc-forge update [tool…] [--force]`: updates everything installed (or the tools named).
- Version comparison: numeric fields left to right (`3.0.10 > 3.0.9`, `2026.12.09-1848 < 2026.12.10-0900`).
  The layout (`herdr`) takes the date of the build. Each tile has its **own** date-based version, which changes only
  when the tile's files change (shared helpers included): `build.sh` keeps `tools/tile-versions` (tile, version,
  content hash — commit it), so a release does not flag unchanged tiles. lmstfy and ctxq have their own (semver).
- **In Herdr**: every tile shows a small orange « update » chip in its header when its version is behind
  (`lib/update-chip.js`, same cache, same daily check); fg-brand shows the layout's. Click: a tab runs the update
  (the tile's own command if installed on its own with `--herdr`, else `sdlc-forge update herdr`), and the chip goes
  once the new version is in. fg-ctxq and fg-lmstfy compare the tool (`ctxq --version`, `lmstfy --version`).

## Helpers

| `lib/ui.sh` | `lib/ui.mjs` | |
|---|---|---|
| `ui_init [always]` | `ui.always()` | steps on stderr (terminal only, unless `always`); colours |
| `ui_header`, `ui_ok`, `ui_warn`, `ui_skip`, `ui_note`, `ui_next`, `ui_try` | `ui.header`, `ui.ok`, … | one line per step |
| `ui_fail`, `ui_die msg [try] [code]` | `ui.fail`, `ui.die(msg, try, code)` | errors, always shown |
| `ui_run label cmd…`, `ui_wait label pid` | `spinner(label).stop(ok, msg)` | spinner with seconds |
| `ui_table` (TSV on stdin) | `table(rows, cols)` | readable table on stdout |
| `ui_want_json "$@"`, `ui_json_str` | `wantJson()`, `printJson()` | `--json`, or stdout not a terminal |
| `ui_vercmp a b` | `cmpVersion(a, b)` | 1 / 0 / -1 |
| `ui_update_notice tool version cmd` | `updateNotice(tool, version, cmd)` | passive daily check |
| `ui_self_update tool args…` | `selfUpdate(tool, args)` | `<command> update` |

`lib/update-chip.js` (Herdr tiles, copied into each tile by `build.sh`): `updateChip({ tool, installed, command })`
→ `up.poll(cx)` in `init`, `.children(up.render(t))` in the header; `tileVersion(mod)`, `commandVersion(cmd)`,
`layoutVersion()`, `tileCommand(tool, standaloneCommand)`.

## Releasing

`./publish.sh [-m "message"]`: build, commit, push, GitHub release of herdr-fg (and of lmstfy when its
`package.json` version is new), then the sdlc-forge.com mirror (`/herdr/`, `/<tool>/install.sh` and `version`,
`/lmstfy/`, `/ctxq/`). Commit messages in English.
