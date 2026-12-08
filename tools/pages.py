#!/usr/bin/env python3
"""Tile pages, in the style of the Herdr page: each tile README -> <out>/modules/<tile>/index.html (hero, tile preview,
the three ways to install, the README as the manual), plus the tile index with the published SHA-256 checksums.
Usage: tools/pages.py <dist> <out>   (e.g. dist ../ps-forge-site/site/herdr)"""
import html, os, re, sys
import markdown

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST, OUT = sys.argv[1], sys.argv[2]
B = "https://sdlc-forge.com/herdr"
GH = "https://github.com/kerbart/herdr-fg/tree/main/"
LAYOUT = f"curl -fsSL {B}/install.sh | sh"

# One accent per tile. h1: the promise; cmd: the first command; src: where the code lives.
MODS = {
 "fg-autodiscovery": dict(name="Projects detected", accent="#2EC4B6", readme="mods/fg-autodiscovery/README.md", src=GH + "mods/fg-autodiscovery",
   h1="Your projects, found on their own.", cmd=LAYOUT, alone="discover.sh",
   chips=["Only folder paths leave the machine", "Any agent, or none", "Works without Herdr"],
   mock="""<div class="t-h">PROJECTS DETECTED <span>via opencode · 3</span></div>
<div class="t-row"><b>acme-refonte</b><small>3 repos · transcripts/</small><em>open</em><s>×</s></div>
<div class="t-row"><b>banque-onboarding</b><small>git · 2 days ago</small><em>open</em><s>×</s></div>
<div class="t-row"><b>retail-pim</b><small>notes/ · this week</small><em>open</em><s>×</s></div>
<div class="t-f">↻ scanned 4 levels · 41 folders · 12 s</div>"""),
 "fg-burn": dict(name="Burn", accent="#FFA62B", readme="mods/fg-burn/README.md", src=GH + "mods/fg-burn",
   h1="See what your agents burn.", cmd=LAYOUT, alone="burn.mjs",
   chips=["Nothing leaves the machine", "Energy · water · CO₂e", "Claude Code · Codex · OpenCode"],
   mock="""<div class="t-h">🔥 BURN <span>7 d · estimate</span></div>
<div class="t-kpis"><div><small>⚡ energy</small><b>4.2 kWh</b></div><div><small>🌍 CO₂e</small><b>1.5 kg</b></div><div><small>💧 water</small><b>7.6 L</b></div></div>
<div class="t-row">📱 <span>like 280 phone charges</span><small class="t-dots"><b></b><i></i><i></i></small></div>
<div class="t-split"><i style="--w:74%;background:var(--a)"></i><i style="--w:19%;background:#7FB4FF"></i><i style="--w:7%;background:#7BD88F"></i></div>
<div class="t-leg"><span style="--c:var(--a)">Claude Code 3.1</span><span style="--c:#7FB4FF">Codex 0.8</span><span style="--c:#7BD88F">OpenCode 0.3 kWh</span></div>"""),
 "fg-transcripts": dict(name="Transcripts", accent="#A48BFF", readme="mods/fg-transcripts/README.md", src=GH + "mods/fg-transcripts",
   h1="From the meeting to the minutes.", cmd=LAYOUT, alone="transcripts.mjs",
   chips=["Filing stays on the machine", "Teams .vtt → markdown", "Minutes by your agent"],
   mock="""<div class="t-h">TRANSCRIPTS <span>2 waiting</span></div>
<div class="t-file"><b>Weekly sync.vtt</b><small>08/12 10:02 · 45 min</small></div>
<div class="t-file"><b>Kick-off client.vtt</b><small>05/12 14:30 · 1 h 12</small></div>
<div class="t-btns"><em>File</em><em>Minutes</em><em>Actions</em></div>
<div class="t-f">✓ filed in acme-refonte/transcripts/2026-12-08-weekly-sync.md</div>"""),
 "fg-ctxq": dict(name="ctxq", accent="#3DDC6E", readme="mods/fg-ctxq/README.md", src="https://github.com/kerbart/ctxq",
   h1="Ask the index, get the line.", cmd="curl -fsSL https://ctxq.dev/install.sh | sh", alone="ctxq",
   chips=["Local first", "MCP for every agent", "SHA-256-verified installer"],
   mock="""<div class="t-h">CTXQ <span>v3.0.7</span></div>
<div class="t-big">acme-refonte <small>project</small></div>
<div class="t-ok">● Up to date · 2 min ago <span>214 files</span></div>
<div class="t-q">› where is hosting decided?</div>
<div class="t-res"><b>[1] 0.82</b> Steering committee, 15/12<small>→ transcripts/2026-12-04-cadrage.md:41-48</small></div>"""),
 "fg-lmstfy": dict(name="lmstfy", accent="#5B8CFF", readme="docs/fg-lmstfy.README.md", src="https://github.com/kerbart/lmstfy",
   h1="Day one on a project, without the setup day.", cmd=f"curl -fsSL {B}/lmstfy.sh | sh", alone="lmstfy",
   chips=["Read-only detection", "59 tools · 9 families", "Asks before touching anything"],
   mock="""<div class="t-h">LMSTFY <span>acme-refonte</span></div>
<div class="t-tool"><i class="ok"></i>GitHub<small>MCP</small></div>
<div class="t-tool"><i class="ok"></i>Jira<small>ACME-142…</small></div>
<div class="t-tool"><i class="ok"></i>Confluence<small>MCP</small></div>
<div class="t-tool"><i class="todo"></i>Sentry<small>to plug in</small></div>
<div class="t-btns"><em>Prepare</em><em>Plug in</em></div>"""),
 "fg-brand": dict(name="SDLC Forge header", accent="#F25C1F", readme="mods/fg-brand/README.md", src=GH + "mods/fg-brand",
   h1="Your layout, your colours.", cmd=LAYOUT, alone=None,
   chips=["Light and dark", "Orange #F25C1F", "No command, no network"],
   mock="""<div class="t-logo"><img src="/herdr/modules/fg-brand/logo-dark.png" alt="SDLC Forge" width="200"></div>
<div class="t-sw"><i style="background:#F25C1F"></i><i style="background:#1C1C1E"></i><i style="background:#F6F6F6"></i></div>
<div class="t-f">fg-dark · fg-light</div>"""),
}
version = open(os.path.join(DIST, "version")).read().strip()
sums = [l.split("  ", 1) for l in open(os.path.join(DIST, "SHA256SUMS")).read().splitlines() if l]

CSS = """@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-SemiBold.ttf) format("truetype");font-weight:600;font-display:swap}
@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-Bold.ttf) format("truetype");font-weight:700;font-display:swap}
@font-face{font-family:"Roboto";src:url(/assets/fonts/Roboto-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Roboto";src:url(/assets/fonts/Roboto-Medium.ttf) format("truetype");font-weight:500;font-display:swap}
@font-face{font-family:"Roboto Mono";src:url(/assets/fonts/RobotoMono-Medium.ttf) format("truetype");font-weight:500;font-display:swap}
@font-face{font-family:"Roboto Mono";src:url(/assets/fonts/RobotoMono-Bold.ttf) format("truetype");font-weight:700;font-display:swap}
:root{--sans:"Roboto",Helvetica,Arial,sans-serif;--head:"Lexend Deca",Helvetica,Arial,sans-serif;--mono:"Roboto Mono","Courier New",monospace;
--pad:7vw;--ink:#1C1C1E;--ink-soft:#4A4A4C;--bg:#F6F6F6;--card:#fff;--border:#E3E3E6;--dark:#1C1C1E;--dark-soft:#B9B9C0;--dark-border:#3A3A3C;--term:#0E0E10;--fg:#F25C1F}
*{box-sizing:border-box;margin:0}html{scroll-behavior:smooth;overflow-x:clip}
body{font-family:var(--sans);color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;overflow-x:clip}
.topline{height:6px;background:var(--a);position:fixed;top:0;left:0;right:0;z-index:50}
header.site{position:absolute;top:6px;left:0;right:0;z-index:20;padding:22px var(--pad)}
.inner{max-width:1280px;margin:0 auto}header.site .inner{display:flex;align-items:center;gap:20px}
.brand{display:flex;align-items:center;gap:16px;text-decoration:none;color:#F6F6F6}.brand i{width:1px;height:26px;background:var(--dark-border)}
.brand b{font-family:var(--head);font-weight:600;font-size:17px}
.wm{font-family:var(--head);font-weight:400!important;font-size:15px!important;line-height:.92;color:#F6F6F6;display:inline-block}.wm em{font-style:normal;color:var(--fg);display:block}
nav.links{margin-left:auto;display:flex;gap:22px;font-family:var(--mono);font-size:13px;flex-wrap:wrap;justify-content:flex-end}
nav.links a{text-decoration:none;color:var(--dark-soft)}nav.links a:hover,nav.links a.on{color:#fff}nav.links a.on{border-bottom:2px solid var(--a)}
.band{padding:12vh var(--pad);position:relative}.dark{background:var(--dark);color:#F6F6F6}.light{background:var(--bg)}
.hero{color:#F6F6F6;padding-top:20vh;padding-bottom:10vh;background:radial-gradient(1200px 500px at 85% 30%,color-mix(in srgb,var(--a) 14%,transparent),transparent 70%),var(--dark)}
.grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);gap:6vw;align-items:center}
.eyebrow{font-family:var(--mono);font-size:clamp(12px,1.1vw,15px);letter-spacing:.18em;text-transform:uppercase;color:var(--a);margin-bottom:2.2vh}
h1{font-family:var(--head);font-weight:700;font-size:clamp(40px,5.4vw,84px);line-height:1.04;letter-spacing:-.01em;max-width:16ch}
h2{font-family:var(--head);font-weight:700;font-size:clamp(28px,3vw,46px);line-height:1.1;max-width:24ch}
.lead{font-size:clamp(17px,1.5vw,22px);line-height:1.5;color:var(--dark-soft);max-width:58ch;margin-top:2.6vh}
.cmd{display:flex;align-items:center;gap:12px;max-width:720px;margin-top:4.5vh;background:var(--term);border:1px solid var(--dark-border);border-radius:14px;padding:6px 6px 6px 20px}
.cmd code{flex:1;font:500 clamp(13px,1.05vw,15px) var(--mono);color:#E6E6EA;overflow-x:auto;white-space:nowrap;scrollbar-width:none;padding:13px 0}
.cmd code::before{content:"$ ";color:#6E6E78}
.copy{flex:none;border:0;background:var(--a);color:#111;font:700 14px var(--head);padding:13px 20px;border-radius:10px;cursor:pointer}.copy:hover{filter:brightness(1.12)}
.alt{margin-top:2vh;font:500 13px var(--mono);color:#8A8A92}.alt a{color:var(--a)}
.chips{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:3.5vh;font:500 13px var(--mono);color:#9A9AA2}
.chips span::before{content:"·";color:var(--a);margin-right:8px;font-weight:700}
.tile{background:var(--term);border:1px solid var(--dark-border);border-radius:16px;padding:20px 20px 18px;font:500 13px var(--mono);color:#E6E6EA;
 box-shadow:0 40px 90px -30px color-mix(in srgb,var(--a) 45%,transparent);transform:perspective(1400px) rotateY(-9deg) rotateX(3deg)}
.tile>div+div{margin-top:12px}.t-h{font-weight:700;font-size:11px;letter-spacing:.14em;color:var(--a)}.t-h span{color:#77777F;letter-spacing:0;font-weight:500;margin-left:8px}
.t-row,.t-tool,.t-file,.t-bar,.t-ok{display:flex;align-items:center;gap:10px}.t-row b,.t-file b{color:#fff}.t-row small,.t-file small,.t-tool small{color:#77777F;margin-left:auto}
.t-row em{font-style:normal;color:var(--a);margin-left:8px}.t-row s{text-decoration:none;color:#55555C}.t-row small{margin-left:auto}
.t-f{color:#77777F;font-size:12px;border-top:1px solid #26262A;padding-top:10px}
.t-big{font:700 30px var(--head);color:#fff}.t-big small{font:500 13px var(--mono);color:#9A9AA2;margin-left:8px}
.t-bar span{width:96px;color:#C9C9D0}.t-bar i{flex:1;height:8px;border-radius:4px;background:#26262A;position:relative;overflow:hidden}
.t-bar i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:var(--a);border-radius:4px}.t-bar em{font-style:normal;color:#9A9AA2;width:28px;text-align:right}
.t-dots{display:flex;gap:6px}.t-dots *{width:22px;height:4px;border-radius:2px;background:#33333A}.t-dots b{background:var(--a)}
.t-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.t-kpis div{background:#1A1A1E;border-radius:8px;padding:8px 10px;min-width:0}.t-kpis small{display:block;color:#77777F;font-size:11px;white-space:nowrap}.t-kpis b{display:block;font:700 19px var(--head);color:#fff;white-space:nowrap}
.t-split{display:flex;height:8px;border-radius:4px;overflow:hidden;background:#26262A}.t-split i{display:block;width:var(--w)}
.t-leg{display:flex;flex-wrap:wrap;gap:4px 14px;color:#C9C9D0;font-size:11.5px}.t-leg span::before{content:"●";color:var(--c);margin-right:5px}
.t-row .t-dots *{width:14px}
.t-btns{display:flex;gap:8px}.t-btns em{font-style:normal;border:1px solid #3A3A3C;border-radius:7px;padding:6px 10px;color:#E6E6EA}.t-btns em:first-child{background:var(--a);color:#111;border-color:transparent}
.t-tool i{width:8px;height:8px;border-radius:50%}.t-tool i.ok{background:#7BD88F}.t-tool i.todo{background:#F2C55C}
.t-ok{color:#7BD88F}.t-ok span{color:#77777F;margin-left:auto}.t-q{color:#fff;background:#1A1A1E;border-radius:6px;padding:7px 9px}
.t-res b{color:var(--a);margin-right:8px}.t-res small{display:block;color:#77777F;margin-top:3px}
.t-logo{padding:18px 0}.t-sw{display:flex;gap:8px}.t-sw i{width:34px;height:34px;border-radius:8px;border:1px solid #3A3A3C}
.ways{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:5vh}
.way{display:block;background:var(--card);border:1px solid var(--border);border-radius:16px;padding:26px;text-decoration:none;color:var(--ink);border-top:4px solid var(--a)}
.way:hover{box-shadow:0 18px 40px -20px rgba(0,0,0,.25)}.way small{font:700 12px var(--mono);letter-spacing:.14em;color:var(--ink-soft)}
.way h3{font:700 22px var(--head);margin:10px 0 8px}.way p{color:var(--ink-soft);line-height:1.5}
.doc{max-width:880px;margin:0 auto;line-height:1.65;font-size:16.5px}.doc>*+*{margin-top:16px}
.doc h2{font-size:clamp(24px,2.3vw,32px);margin-top:7vh;padding-top:3vh;border-top:1px solid var(--border);max-width:none;scroll-margin-top:30px}
.doc h2:first-child{margin-top:0;border:0;padding-top:0}.doc a{color:var(--ink);text-decoration-color:var(--a);text-decoration-thickness:2px;text-underline-offset:3px}
.doc code{font:500 .86em var(--mono);background:#EBEBEE;border-radius:5px;padding:2px 6px}
.doc pre{background:var(--term);color:#E6E6EA;border-radius:14px;padding:18px 20px;overflow-x:auto;font-size:13.5px;line-height:1.6;border-left:4px solid var(--a)}
.doc pre code{background:none;padding:0;font-size:inherit;color:inherit}.doc blockquote{padding:12px 18px;background:var(--card);border-left:4px solid var(--a);border-radius:0 10px 10px 0}
.doc details{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:14px 18px}.doc summary{cursor:pointer;font:600 15px var(--head)}.doc details>*+*{margin-top:12px}
.doc ul{padding-left:22px}.doc li+li{margin-top:6px}
.sum{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;margin-top:4vh;font:500 13px var(--mono);color:#9A9AA2}.sum code{color:#E6E6EA;word-break:break-all}.sum a{color:var(--a)}
.fam{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:5vh}
.fam a{display:block;background:#222225;border:1px solid var(--dark-border);border-radius:16px;padding:22px;text-decoration:none;color:#F6F6F6}.fam a:hover{border-color:var(--fg)}
.fam img{width:40px;height:40px;border-radius:10px;display:block;margin-bottom:14px}.fam b{font:700 18px var(--head)}.fam p{color:var(--dark-soft);font-size:14px;line-height:1.5;margin-top:6px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:5vh}
.card{display:block;background:var(--term);border:1px solid var(--dark-border);border-radius:16px;padding:24px;text-decoration:none;color:#F6F6F6;border-top:4px solid var(--c)}
.card:hover{box-shadow:0 30px 60px -30px var(--c)}.card small{font:700 11px var(--mono);letter-spacing:.14em;color:var(--c)}.card b{display:block;font:700 22px var(--head);margin:10px 0 6px}.card p{color:var(--dark-soft);line-height:1.5;font-size:15px}
table{border-collapse:collapse;width:100%;font-size:13px;margin-top:3vh}th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--dark-border)}th{font:700 12px var(--mono);color:#9A9AA2}td{font-family:var(--mono)}td a{color:#E6E6EA}td code{color:#9A9AA2;word-break:break-all}
footer{background:var(--dark);color:#949494;font:13px var(--mono);padding:4vh var(--pad);border-top:1px solid #2A2A2E}footer .inner{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}footer a{color:var(--dark-soft);text-decoration:none}footer a:hover{color:#fff}
@media (max-width:900px){.grid,.ways,.fam,.cards{grid-template-columns:minmax(0,1fr)}.tile{transform:none}nav.links{display:none}.hero{padding-top:120px}
 :root{--pad:20px}.band{padding-top:9vh;padding-bottom:9vh}.grid>*,.cmd,.tile,.doc,.doc pre,table{min-width:0;max-width:100%}
 .cmd{flex-wrap:wrap;padding:6px 6px 6px 14px}.cmd code{flex:1 1 100%;white-space:pre-wrap;word-break:break-all;padding:10px 0}.copy{flex:1 1 100%}
 .tile{padding:16px;font-size:12px}.t-row small,.t-file small{display:none}.t-ok span{display:none}.t-bar span{width:84px}
 .doc pre{font-size:12.5px}.doc code{word-break:break-word}table{display:block;overflow-x:auto}td code{font-size:11px}
 .sum{flex-direction:column;align-items:flex-start}.sum code{font-size:11px}footer .inner{flex-direction:column}}"""

JS = """<script>document.querySelectorAll(".copy").forEach(function(b){b.addEventListener("click",function(){var t=b.getAttribute("data-copy"),o=b.textContent;
(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent="Copied";setTimeout(function(){b.textContent=o},1600)}).catch(function(){})})})</script>"""

FAMILY = [("ctxq", "https://github.com/kerbart/ctxq", "/assets/ctxq-192.png", "Docs, inventories and code, indexed for agents. Sourced passages over MCP."),
          ("lmstfy", "/herdr/modules/fg-lmstfy/", "/assets/lmstfy-192.png", "Detects a repo's tools and wires them to your agent."),
          ("Burn", "/herdr/modules/fg-burn/", "/assets/burn-192.png", "Estimated energy, water and CO₂e of your agents."),
          ("herdr-fg", "https://github.com/kerbart/herdr-fg", "/assets/favicon.png", "The Herdr layout that brings them together.")]

def page(title, accent, active, body, desc):
    nav = "".join(f'<a href="/herdr/modules/{m}/"{" class=on" if m == active else ""}>{html.escape(d["name"])}</a>' for m, d in MODS.items())
    fam = "".join(f'<a href="{u}"><img src="{i}" alt=""><b>{n}</b><p>{p}</p></a>' for n, u, i, p in FAMILY)
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · Herdr SDLC Forge</title><meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1C1C1E"><link rel="icon" href="/assets/favicon.png">
<style>{CSS}</style></head>
<body style="--a:{accent}"><div class="topline"></div>
<header class="site"><div class="inner"><a class="brand" href="/herdr/modules/"><b class="wm">sdlc<em>forge</em></b><i></i><b>Herdr tiles</b></a>
<nav class="links">{nav}</nav></div></header>
{body}
<section class="band dark"><div class="inner"><p class="eyebrow" style="color:var(--fg)">Part of SDLC Forge</p>
<h2>Small, local-first tools that give your agent the context it lacks.</h2><div class="fam">{fam}</div></div></section>
<footer><div class="inner"><span>SDLC Forge · open-source tools (MIT) · herdr-fg {html.escape(version)}</span>
<span><a href="https://sdlc-forge.com">sdlc-forge.com</a> · <a href="/herdr/SHA256SUMS">SHA256SUMS</a> · <a href="https://github.com/kerbart/herdr-fg">GitHub</a></span></div></footer>
{JS}</body></html>
"""

def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")

for m, d in MODS.items():
    raw = open(os.path.join(HERE, d["readme"])).read()
    raw = raw.split("\n## Part of SDLC Forge", 1)[0]
    lines = raw.split("\n")
    tag = re.sub(r"\*\*(.*?)\*\*.*", r"\1", lines[2]).strip()
    body_md = "\n".join(lines[4:])
    doc = markdown.markdown(body_md, extensions=["fenced_code", "tables"])
    doc = re.sub(r"<h2>(.*?)</h2>", lambda x: f'<h2 id="{slug(re.sub("<.*?>", "", x[1]))}">{x[1]}</h2>', doc)
    doc_rest = doc
    s = next((x for x in sums if x[1] == f"mods/{m}.tar.gz"), None)
    alt = f'or <a href="#without-herdr">without Herdr</a> with <code>{d["alone"]}</code> · <a href="#in-herdr-the-tile-alone">the tile alone</a>' if d["alone"] else '<a href="#in-herdr-the-tile-alone">the tile alone</a>'
    if m in ("fg-ctxq", "fg-lmstfy"): alt = f'the standalone {d["name"]} · <a href="#in-herdr-with-the-sdlc-forge-layout">or the whole layout</a>'
    chips = "".join(f"<span>{html.escape(c)}</span>" for c in d["chips"] + [x for x in ["SHA-256 verified", "MIT"] if not any("SHA-256" in c and x.startswith("SHA") for c in d["chips"])])
    hero = f"""<section class="band hero"><div class="inner grid"><div>
<p class="eyebrow">Herdr tile · {m}</p><h1>{html.escape(d["h1"])}</h1>
<p class="lead">{html.escape(tag)}</p>
<div class="cmd"><code>{html.escape(d["cmd"])}</code><button class="copy" type="button" data-copy="{html.escape(d["cmd"])}">Copy</button></div>
<p class="alt">{alt}</p><div class="chips">{chips}</div></div>
<div class="tile" role="img" aria-label="Preview of the {html.escape(d["name"])} tile">{d["mock"]}</div></div></section>"""
    ways = f"""<section class="band light"><div class="inner"><p class="eyebrow">Three ways in</p><h2>With the layout, on its own, or without Herdr.</h2>
<div class="ways"><a class="way" href="#in-herdr-with-the-sdlc-forge-layout"><small>01 · LAYOUT</small><h3>With the whole layout</h3><p>One command, one question: your agent. The tile is already in place.</p></a>
<a class="way" href="#in-herdr-the-tile-alone"><small>02 · HERDR</small><h3>The tile alone</h3><p>Download, check the SHA-256, drop it in your own Herdr layout.</p></a>
<a class="way" href="#without-herdr"><small>03 · ANY AGENT</small><h3>Without Herdr</h3><p>{"Next to Claude Code, OpenCode, Codex, agy or Gemini CLI." if d["alone"] else "Not applicable: a visual element of Herdr."}</p></a></div></div></section>"""
    doc_rest = re.sub(r'<h2 id="without-herdr-[^"]*">', '<h2 id="without-herdr">', doc_rest)
    manual = f"""<section class="band light" style="padding-top:2vh"><div class="inner"><div class="doc">{doc_rest}</div></div></section>"""
    pin = f'<div class="sum"><span>{m}.tar.gz</span><code>{s[0]}</code><a href="/herdr/mods/{m}.tar.gz">download</a><a href="/herdr/SHA256SUMS">SHA256SUMS</a><a href="https://github.com/kerbart/herdr-fg/releases">GitHub releases</a><a href="{d["src"]}">source</a></div>' if s else ""
    check = f"""<section class="band dark" style="padding:8vh var(--pad)"><div class="inner"><p class="eyebrow">Checksum · version {html.escape(version)}</p>
<h2>Same SHA-256 on the site and on GitHub.</h2>{pin}</div></section>"""
    os.makedirs(os.path.join(OUT, "modules", m), exist_ok=True)
    open(os.path.join(OUT, "modules", m, "index.html"), "w").write(page(d["name"], d["accent"], m, hero + ways + manual + check, tag))

# Logos of the header tile, for its preview.
import shutil
for f in ("logo-dark.png", "logo-light.png"):
    shutil.copy(os.path.join(HERE, "mods/fg-brand", f), os.path.join(OUT, "modules", "fg-brand", f))

cards = "".join(f'<a class="card" style="--c:{d["accent"]}" href="/herdr/modules/{m}/"><small>{m}</small><b>{html.escape(d["name"])}</b><p>{html.escape(d["h1"])}</p></a>' for m, d in MODS.items())
rows = "".join(f'<tr><td><a href="/herdr/{html.escape(f)}">{html.escape(f)}</a></td><td><code>{h}</code></td></tr>' for h, f in sums)
idx = f"""<section class="band hero"><div class="inner"><p class="eyebrow">Herdr · SDLC Forge layout</p><h1>Six tiles. Your agent. Nothing imposed.</h1>
<p class="lead">Each tile installs with the full layout, alone in a Herdr layout of yours, or without Herdr next to Claude Code, OpenCode, Codex, agy or Gemini CLI. Every archive is SHA-256 verified.</p>
<div class="cmd"><code>{LAYOUT}</code><button class="copy" type="button" data-copy="{LAYOUT}">Copy</button></div>
<p class="alt">then <code>herdr-fg-verify</code> checks every installed file · <a href="https://github.com/kerbart/herdr-fg">source on GitHub</a></p>
<div class="cards">{cards}</div></div></section>
<section class="band dark" style="padding-top:6vh"><div class="inner"><p class="eyebrow">Checksums · version {html.escape(version)}</p><h2>Two sources to compare: this site and the GitHub release.</h2>
<p class="lead">The installer checks the package before unpacking; <code>HERDR_FG_SHA256=&lt;sha256&gt;</code> pins the one from <a style="color:var(--a)" href="https://github.com/kerbart/herdr-fg/releases">GitHub</a>.</p>
<table><tr><th>FILE</th><th>SHA-256</th></tr>{rows}</table></div></section>"""
open(os.path.join(OUT, "modules", "index.html"), "w").write(page("Tiles", "#F25C1F", "index", idx, "The tiles of the Herdr SDLC Forge layout"))
print(f"{len(MODS)} pages + index → {OUT}/modules")
