#!/usr/bin/env python3
"""Tile pages: each tile README -> <out>/modules/<tile>/index.html, plus the tile index with the published
SHA-256 checksums. Usage: tools/pages.py <dist> <out>   (e.g. dist ../ps-forge-site/site/herdr)"""
import html, os, re, sys
import markdown

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST, OUT = sys.argv[1], sys.argv[2]
MODS = [("fg-autodiscovery", "Projects detected", "mods/fg-autodiscovery/README.md"),
        ("fg-burn", "Burn", "mods/fg-burn/README.md"),
        ("fg-transcripts", "Transcripts", "mods/fg-transcripts/README.md"),
        ("fg-ctxq", "ctxq", "mods/fg-ctxq/README.md"),
        ("fg-lmstfy", "lmstfy", "docs/fg-lmstfy.README.md"),
        ("fg-brand", "SDLC Forge header", "mods/fg-brand/README.md")]
FAMILY = open(os.path.join(HERE, "README.md")).read().split("## Part of SDLC Forge", 1)[1]
FAMILY = "## Part of SDLC Forge" + FAMILY
version = open(os.path.join(DIST, "version")).read().strip()
sums = [l.split("  ", 1) for l in open(os.path.join(DIST, "SHA256SUMS")).read().splitlines() if l]

CSS = """@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-SemiBold.ttf) format("truetype");font-weight:600;font-display:swap}
@font-face{font-family:"Roboto";src:url(/assets/fonts/Roboto-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Roboto Mono";src:url(/assets/fonts/RobotoMono-Medium.ttf) format("truetype");font-weight:500;font-display:swap}
:root{--o:#F25C1F;--ink:#1C1C1E;--soft:#4A4A4C;--bg:#F6F6F6;--card:#fff;--line:#E3E3E6;--code:#1C1C1E;--codet:#F2F2F2}
@media (prefers-color-scheme:dark){:root{--ink:#F2F2F2;--soft:#B5B5BA;--bg:#141416;--card:#1C1C1E;--line:#2E2E32;--code:#0B0B0C}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Roboto,system-ui,sans-serif}
main{max-width:860px;margin:0 auto;padding:32px 20px 80px}
nav{font:600 14px "Lexend Deca",sans-serif;margin-bottom:28px;display:flex;gap:16px;flex-wrap:wrap}
nav a{color:var(--soft);text-decoration:none}nav a:hover,nav a.on{color:var(--o)}
h1,h2,h3{font-family:"Lexend Deca",sans-serif;font-weight:600;line-height:1.25}h1{font-size:32px;margin:0 0 12px}
h1 span{color:var(--o)}h2{font-size:21px;margin-top:40px;padding-top:16px;border-top:1px solid var(--line)}
a{color:var(--o)}code{font:500 .88em "Roboto Mono",monospace;background:var(--card);border:1px solid var(--line);border-radius:5px;padding:1px 5px}
pre{background:var(--code);color:var(--codet);border-radius:10px;padding:16px 18px;overflow-x:auto;font-size:13.5px;line-height:1.55}
pre code{background:none;border:0;padding:0;color:inherit;font-size:inherit}
blockquote{margin:16px 0;padding:10px 16px;border-left:3px solid var(--o);background:var(--card);border-radius:0 8px 8px 0}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
td code{word-break:break-all}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:20px 0}
.card{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;text-decoration:none;color:var(--ink)}
.card:hover{border-color:var(--o)}.card b{font-family:"Lexend Deca",sans-serif;font-weight:600}.card small{display:block;color:var(--soft);margin-top:4px}
.v{color:var(--soft);font-size:14px}"""

def page(title, active, body):
    links = '<a href="/">SDLC Forge</a><a href="/herdr/modules/"%s>All tiles</a>' % (' class="on"' if active == "index" else "")
    links += "".join(f'<a href="/herdr/modules/{m}/"{" class=on" if m == active else ""}>{html.escape(t)}</a>' for m, t, _ in MODS)
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · Herdr SDLC Forge</title><meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/assets/favicon.png"><style>{CSS}</style></head>
<body><main><nav>{links}</nav>
{body}
<p class="v">herdr-fg {html.escape(version)} · <a href="/herdr/SHA256SUMS">SHA256SUMS</a> · <a href="https://github.com/kerbart/herdr-fg">github.com/kerbart/herdr-fg</a></p>
</main></body></html>
"""

def md(text):
    text = text.replace("](../../README.md)", "](/herdr/modules/)")
    return markdown.markdown(text, extensions=["fenced_code", "tables"])

for m, t, src in MODS:
    raw = open(os.path.join(HERE, src)).read()
    raw = re.sub(r" A tile of the \[Herdr.*$", "", raw, count=1, flags=re.M)     # the nav bar does this
    first, rest = raw.split("\n", 1)
    h = re.sub(r"^# (\S+) — (.*)$", lambda x: f"<h1>{html.escape(x[2])} <span>{x[1]}</span></h1>", first)
    s = next((x for x in sums if x[1] == f"mods/{m}.tar.gz"), None)
    pin = f'<p class="v">Archive <a href="/herdr/mods/{m}.tar.gz">{m}.tar.gz</a> · SHA-256 <code>{s[0]}</code></p>' if s else ""
    os.makedirs(os.path.join(OUT, "modules", m), exist_ok=True)
    open(os.path.join(OUT, "modules", m, "index.html"), "w").write(page(t, m, h + pin + md(rest)))

cards = "".join(f'<a class="card" href="/herdr/modules/{m}/"><b>{html.escape(t)}</b><small>{m}</small></a>' for m, t, _ in MODS)
rows = "".join(f"<tr><td><a href=\"/herdr/{html.escape(f)}\">{html.escape(f)}</a></td><td><code>{h}</code></td></tr>" for h, f in sums)
idx = f"""<h1>The tiles of the <span>Herdr SDLC Forge</span> layout</h1>
<p>Each tile installs with the full layout, alone in a Herdr layout of yours, or without Herdr next to your agent
(Claude Code, OpenCode, Codex, agy, Gemini CLI). Each page gives the exact steps. Source:
<a href="https://github.com/kerbart/herdr-fg">github.com/kerbart/herdr-fg</a>.</p>
<pre><code>curl -fsSL https://sdlc-forge.com/herdr/install.sh | sh     # everything: one question, the agent
herdr-fg-verify                                           # checks the SHA-256 of what is installed</code></pre>
<div class="cards">{cards}</div>
<h2>SHA-256 checksums, version {html.escape(version)}</h2>
<p>The same files and checksums are attached to the <a href="https://github.com/kerbart/herdr-fg/releases">GitHub release</a>:
two sources to compare. The installer checks the package; <code>HERDR_FG_SHA256=&lt;sha256&gt;</code> pins the one from GitHub.</p>
<table><tr><th>File</th><th>SHA-256</th></tr>{rows}</table>"""
open(os.path.join(OUT, "modules", "index.html"), "w").write(page("Tiles", "index", idx + md(FAMILY)))
print(f"{len(MODS)} pages + index → {OUT}/modules")
