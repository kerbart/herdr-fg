#!/usr/bin/env python3
"""Pages of sdlc-forge.com generated from this repository, all with the same head (canonical, Open Graph, Twitter,
JSON-LD) and the same footer linking every tool:
  - each tile README -> <out>/modules/<tile>/index.html (hero, tile preview, the three ways in, the README as the manual)
  - the tile index <out>/modules/index.html (the page of herdr-fg)
  - one landing page per tool -> <site>/<tool>/index.html (ctxq, lmstfy, autodiscovery, burn, transcripts, brand),
    next to its install.sh and version (<site> = the parent of <out>)
Open Graph images: <site>/assets/og/<tool>.png when present (rendered by ps-forge-site/og/render.mjs), else the site's.
Usage: tools/pages.py <dist> <out>   (e.g. dist ../ps-forge-site/site/herdr)"""
import html, json, os, re, sys
import markdown

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST, OUT = sys.argv[1], sys.argv[2]
B = "https://sdlc-forge.com/herdr"
GH = "https://github.com/kerbart/herdr-fg/tree/main/"
LAYOUT = f"curl -fsSL {B}/install.sh | sh"

# One accent per tile. h1: the promise; cmd: the first command; src: where the code lives.
MODS = {
 "fg-autodiscovery": dict(name="Projects detected", accent="#2EC4B6", readme="mods/fg-autodiscovery/README.md", src=GH + "mods/fg-autodiscovery",
   h1="Projects detected: a Herdr tile that finds your projects.", cmd=LAYOUT, alone="discover.sh",
   chips=["Never sends file content", "Any agent, or none", "Works without Herdr"],
   mock="""<div class="t-h">PROJECTS DETECTED <span>via opencode · 3</span></div>
<div class="t-row"><b>acme-refonte</b><small>3 repos · transcripts/</small><em>open</em><s>×</s></div>
<div class="t-row"><b>banque-onboarding</b><small>git · 2 days ago</small><em>open</em><s>×</s></div>
<div class="t-row"><b>retail-pim</b><small>notes/ · this week</small><em>open</em><s>×</s></div>
<div class="t-f">↻ scanned 4 levels · 41 folders · 12 s</div>"""),
 "fg-burn": dict(name="Burn", accent="#FFA62B", readme="mods/fg-burn/README.md", src=GH + "mods/fg-burn",
   h1="Burn: a Herdr tile for the footprint of your agents.", cmd=LAYOUT, alone="burn.mjs",
   chips=["Your logs stay local", "Energy · water · CO₂e", "Claude Code · Codex · OpenCode"],
   mock="""<div class="t-h">🔥 BURN <span>7 d · estimate</span></div>
<div class="t-kpis"><div><small>⚡ energy</small><b>4.2 kWh</b></div><div><small>🌍 CO₂e</small><b>1.5 kg</b></div><div><small>💧 water</small><b>7.6 L</b></div></div>
<div class="t-row">📱 <span>like 280 phone charges</span><small class="t-dots"><b></b><i></i><i></i></small></div>
<div class="t-split"><i style="--w:74%;background:var(--a)"></i><i style="--w:19%;background:#7FB4FF"></i><i style="--w:7%;background:#7BD88F"></i></div>
<div class="t-leg"><span style="--c:var(--a)">Claude Code 3.1</span><span style="--c:#7FB4FF">Codex 0.8</span><span style="--c:#7BD88F">OpenCode 0.3 kWh</span></div>"""),
 "fg-transcripts": dict(name="Transcripts", accent="#A48BFF", readme="mods/fg-transcripts/README.md", src=GH + "mods/fg-transcripts",
   h1="Transcripts: a Herdr tile that turns meetings into minutes.", cmd=LAYOUT, alone="transcripts.mjs",
   chips=["Filing stays on the machine", "Teams .vtt → markdown", "Minutes by your agent"],
   mock="""<div class="t-h">TRANSCRIPTS <span>2 waiting</span></div>
<div class="t-file"><b>Weekly sync.vtt</b><small>08/12 10:02 · 45 min</small></div>
<div class="t-file"><b>Kick-off client.vtt</b><small>05/12 14:30 · 1 h 12</small></div>
<div class="t-btns"><em>File</em><em>Minutes</em><em>Actions</em></div>
<div class="t-f">✓ filed in acme-refonte/transcripts/2026-12-08-weekly-sync.md</div>"""),
 "fg-ctxq": dict(name="ctxq", accent="#3DDC6E", readme="mods/fg-ctxq/README.md", src="https://github.com/kerbart/ctxq",
   h1="ctxq in Herdr: your project's index, always fresh.", cmd="curl -fsSL https://sdlc-forge.com/ctxq/install.sh | sh", alone="ctxq",
   chips=["Local first", "MCP for every agent", "One binary · Linux and macOS"],
   mock="""<div class="t-h">CTXQ <span>v3.1.3</span></div>
<div class="t-big">acme-refonte <small>project</small></div>
<div class="t-ok">● Up to date · 2 min ago <span>214 files</span></div>
<div class="t-q">› where is hosting decided?</div>
<div class="t-res"><b>[1] 0.82</b> Steering committee, 15/12<small>→ transcripts/2026-12-04-cadrage.md:41-48</small></div>"""),
 "fg-lmstfy": dict(name="lmstfy", accent="#5B8CFF", readme="docs/fg-lmstfy.README.md", src="https://github.com/kerbart/lmstfy",
   h1="lmstfy in Herdr: see what your agent is connected to.", cmd="curl -fsSL https://sdlc-forge.com/lmstfy/install.sh | sh", alone="lmstfy",
   chips=["Read-only detection", "59 tools · 9 families", "Asks before touching anything"],
   mock="""<div class="t-h">LMSTFY <span>acme-refonte</span></div>
<div class="t-tool"><i class="ok"></i>GitHub<small>MCP</small></div>
<div class="t-tool"><i class="ok"></i>Jira<small>ACME-142…</small></div>
<div class="t-tool"><i class="ok"></i>Confluence<small>MCP</small></div>
<div class="t-tool"><i class="ok"></i>Microsoft Teams<small>MCP</small></div>
<div class="t-tool"><i class="todo"></i>Sentry<small>to plug in</small></div>
<div class="t-btns"><em>Prepare</em><em>Wire</em></div>"""),
 "fg-brand": dict(name="SDLC Forge header", accent="#F25C1F", readme="mods/fg-brand/README.md", src=GH + "mods/fg-brand",
   h1="The SDLC Forge header tile for Herdr.", cmd=LAYOUT, alone=None,
   chips=["Light and dark", "Orange #F25C1F", "Herdr only"],
   mock="""<div class="t-logo"><img src="/herdr/modules/fg-brand/logo-dark.png" alt="SDLC Forge" width="200"></div>
<div class="t-sw"><i style="background:#F25C1F"></i><i style="background:#1C1C1E"></i><i style="background:#F6F6F6"></i></div>
<div class="t-f">fg-dark · fg-light</div>"""),
}
SITE = "https://sdlc-forge.com"
ROOT = os.path.dirname(os.path.abspath(OUT))          # the site root: <out> is <root>/herdr
FG = "https://github.com/kerbart/herdr-fg"
version = open(os.path.join(DIST, "version")).read().strip()

# Every SDLC Forge tool: its own page /<slug>/ (except herdr, whose page is the tile index), its install address,
# its tile page, its repository. Used for the tool pages, the shared footer, the family band and the JSON-LD.
TOOLS = {
 "herdr": dict(name="Herdr layout", long="herdr-fg, the Herdr layout for SDLC Forge", accent="#F25C1F", icon="/assets/favicon.png",
   page="/herdr/modules/", mod=None, repo=FG, src=FG, lang="Shell, JavaScript", cmd=None,
   short="The Herdr layout that brings them together, with the agent you choose.",
   desc="One command sets up Herdr as a workspace for your coding agent (Claude Code, Codex, OpenCode, Gemini CLI) with ctxq, lmstfy and the SDLC Forge tiles. macOS and Linux, MIT."),
 "ctxq": dict(name="ctxq", long="ctxq, a local knowledge index for AI agents", accent="#e8b84a", theme="ctxq-demo", icon="/assets/ctxq-192.png",
   page="/ctxq/", mod="fg-ctxq", repo="https://github.com/kerbart/ctxq", src="https://github.com/kerbart/ctxq", lang="Rust", cmd="ctxq",
   short="Docs, inventories and code, indexed for agents. Sourced passages over MCP.",
   h1="Local docs and code search for AI agents.",
   title="ctxq: local docs and code search for AI agents (MCP, Rust)",
   lead="ctxq indexes your docs, Office files, PDFs, meeting transcripts and code on your machine. Your coding agent asks over MCP and gets the passage, with its file and its line, instead of reading whole files.",
   desc="ctxq indexes docs, Office files, PDFs and code for your coding agent and answers with short sourced passages over MCP. One Rust binary, macOS and Linux.",
   points=[("Sourced answers", "Each passage comes with its file and line range: the agent cites instead of guessing."),
           ("Docs, inventories, code", "Markdown, Word, PowerPoint, Excel, PDF, .vtt transcripts, Docker / systemd / ports inventories, and a code graph."),
           ("Every agent", "<code>ctxq setup</code> registers the MCP server with Claude Code, Codex, OpenCode, Copilot, Cursor and more."),
           ("Offline first", "BM25 always on; plug Ollama or any OpenAI-compatible server for hybrid search. One SQLite file next to the project.")],
   usage="cd ~/projects/acme\nctxq index        # first indexing\nctxq setup        # MCP for the agents found + AGENTS.md\nctxq search \"where is payment handled?\"",
   bench=dict(
     h2="Measured against no index, and against the other local search tools.",
     lead="Same French questions, same agents, same metrics. Four real workspaces: two client codebases (anonymised), a personal project and La Suite docs, a public open-source repository. Search tools run with their default settings; ctxq with the Nemotron-3-Embed 1B embedding model on a local Ollama.",
     rows=[("Workspace", "ctxq", "ck", "codesearch"),
           ("Client B2B monorepo, docs-heavy (2,800 files)", "0.48", "0.13", "0.03"),
           ("La Suite docs, public, English code (1,860 files)", "0.82", "0.13", "0.09"),
           ("Personal TypeScript project, French docs (160 files)", "0.96", "0.57", "0.17")],
     caption="Search alone: mean reciprocal rank of the right file (1 = always first), questions asked in French.",
     series=[("ctxq", "#e8b84a"), ("ck", "#9a9aa2"), ("codesearch", "#62626b")],
     duels=[  # small multiples: (title, better, unit, max, [(label, value, display, color)])
       ("Claude Code · right source", "higher is better", "of 22 questions", 22,
        [("without ctxq", 19, "19 / 22", "#62626b"), ("with ctxq", 22, "22 / 22", "#e8b84a")]),
       ("Claude Code · tool calls", "lower is better", "per question", 5,
        [("without ctxq", 4.5, "4.5", "#62626b"), ("with ctxq", 3.0, "3.0", "#e8b84a")]),
       ("Claude Code · cost", "lower is better", "USD per question, API price", 0.2,
        [("without ctxq", 0.165, "$0.165", "#62626b"), ("with ctxq", 0.118, "$0.118", "#e8b84a")]),
       ("Copilot CLI · credits", "lower is better", "AI units per question", 8,
        [("without ctxq", 7.3, "7.3", "#62626b"), ("with ctxq", 4.7, "4.7", "#e8b84a")]),
       ("Indexing 2,800 files", "lower is better", "hours, same workspace", 4,
        [("ck (CPU only)", 3.87, "3 h 52", "#9a9aa2"), ("ctxq (network GPU)", 1.0, "≈ 1 h", "#e8b84a")])],
     model_note="Why the gap: ck and codesearch ship English embedding models only. ctxq plugs any model, which is what makes French questions on English code work.",
     note="Honest reading: a good agent already greps well, and finds the source most of the time without any index. ctxq pays off on cost, on the number of calls, and on the vague or paraphrased questions where grep has nothing to grep for. Method, questions and raw results: <a href=\"https://github.com/kerbart/ctxq\">kerbart/ctxq</a>. Measured on 2026-12-10, next release.")),

 "lmstfy": dict(name="lmstfy", long="lmstfy, let me setup that for you", accent="#5B8CFF", icon="/assets/lmstfy-192.png",
   page="/lmstfy/", mod="fg-lmstfy", repo="https://github.com/kerbart/lmstfy", src="https://github.com/kerbart/lmstfy", lang="JavaScript (Node.js)", cmd="lmstfy",
   short="Connects your agent to the repository's tools: Jira, GitLab, Confluence, Teams…",
   h1="Connect your coding agent to your team's tools.",
   title="lmstfy: connect Claude Code or Codex to Jira, GitLab, Teams… (MCP)",
   lead="lmstfy reads a repository, finds the tools the team uses (Jira, GitLab, Confluence, Microsoft Teams, Sentry, Figma…) and connects your coding agent to them over MCP. It asks before every step.",
   desc="lmstfy finds the tools a repository uses and connects Claude Code, Codex or Gemini CLI to Jira, GitLab, Confluence, Microsoft Teams or Sentry over MCP.",
   points=[("Read-only detection", "<code>lmstfy detect</code> reads the repo and the machine in about a second. No token is read."),
           ("A recipe by your agent", "<code>lmstfy recipe</code> lets your CLI agent settle ambiguities and write <code>.lmstfy/recipe.json</code>."),
           ("Asks before acting", "<code>lmstfy apply</code> runs the recipe step by step: Y run · n skip · q stop."),
           ("59 tools · 9 families", "Tickets, code hosting, CI, docs, chat, errors, quality, designs, deployment."),
           ("Microsoft Teams, via Rusty Teams", "<code>lmstfy apply --tool teams</code>: your agent reads the chats and channels you allow, and your meeting transcripts. It uses <a href=\"https://github.com/danieldaeschle/rusty-teams\">Rusty Teams</a>, an open-source client whose MCP server the author of lmstfy contributes to. Not made by Microsoft.")],
   usage="cd ~/projects/acme\nlmstfy detect     # what the repo uses, what is wired\nlmstfy recipe     # your agent writes the plan\nlmstfy apply      # step by step, asks first\nlmstfy apply --tool teams   # Microsoft Teams: chats, channels, transcripts"),
 "autodiscovery": dict(name="Autodiscovery", long="Autodiscovery, the projects on your machine found on their own", accent="#2EC4B6", icon=None, mono="A",
   page="/autodiscovery/", mod="fg-autodiscovery", repo=FG, src=FG + "/tree/main/mods/fg-autodiscovery", lang="Shell", cmd="fg-discover",
   short="Finds the projects on your machine and opens them as Herdr spaces.",
   h1="Find every project on your machine.",
   title="Autodiscovery: find the code projects on your machine (CLI)",
   lead="fg-discover scans your home folder for git repositories and folders with transcripts or notes, and your agent groups them into projects. In Herdr, one click opens each one as a space.",
   desc="Autodiscovery (fg-discover) finds the projects on your machine (git repos, transcripts, notes) and opens them as Herdr spaces. macOS and Linux, MIT.",
   points=[("Never file content", "Up to 150 folders go to the agent's provider: path, kind, days since the last change. <code>--raw</code> asks no agent and sends none of it."),
           ("Any agent, or none", "The agent chosen at install groups folders into projects; without one, a simple grouping by folder."),
           ("Works without Herdr", "<code>fg-discover</code> prints the projects as a table, or <code>--json</code> for a script.")],
   usage="fg-discover          # the projects found, as a table\nfg-discover --json   # for a script"),
 "burn": dict(name="Burn", long="Burn, the estimated footprint of your coding agents", accent="#FFA62B", icon="/assets/burn-192.png",
   page="/burn/", mod="fg-burn", repo=FG, src=FG + "/tree/main/mods/fg-burn", lang="JavaScript (Node.js)", cmd="fg-burn",
   short="Estimated energy, water and CO₂e of your agents.",
   h1="Estimate the energy and CO₂e of your coding agents.",
   title="Burn: energy, water and CO₂e of Claude Code, Codex, Copilot",
   lead="fg-burn reads the local usage logs of Claude Code, Codex, OpenCode, Copilot, Grok and agy and estimates the energy, water and CO₂e behind your tokens, over 24 hours or 7 days. Your logs stay on your machine.",
   desc="Burn (fg-burn) estimates the energy, water and CO₂e of your coding agents (Claude Code, Codex, Copilot…) from local usage logs. Herdr tile or CLI. MIT.",
   points=[("Your logs stay local", "It reads local logs only, never a token or a credential. It goes online once a day, for its latest version number."),
           ("Energy · water · CO₂e", "Three figures, a concrete equivalent (phone charges, km by car) and who burns what."),
           ("Six agents", "Claude Code, Codex, OpenCode, GitHub Copilot CLI, Grok CLI and agy, each read from its own local log.")],
   usage="fg-burn           # last 24 hours\nfg-burn --week    # 7 days\nfg-burn --json    # for a script"),
 "transcripts": dict(name="Transcripts", long="Transcripts, from the meeting to the minutes", accent="#A48BFF", icon=None, mono="T",
   page="/transcripts/", mod="fg-transcripts", repo=FG, src=FG + "/tree/main/mods/fg-transcripts", lang="JavaScript (Node.js)", cmd="fg-transcripts",
   short="Files Teams transcripts into your projects; your agent writes the minutes.",
   h1="Turn Teams transcripts into meeting minutes.",
   title="Transcripts: Teams .vtt to markdown and meeting minutes",
   lead="fg-transcripts files downloaded Teams transcripts (.vtt) into the right project as markdown that ctxq indexes. Your agent then writes the minutes or the action list, from what the transcript says.",
   desc="Transcripts (fg-transcripts) files Teams .vtt transcripts into your projects as markdown; your coding agent writes the minutes and actions. MIT.",
   points=[("Filing stays local", "Filing a transcript sends nothing anywhere: one speaker turn per paragraph, in <code>transcripts/</code>."),
           ("Teams .vtt → markdown", "Indexed by ctxq: your agent can quote who said what."),
           ("Minutes by your agent", "Minutes in <code>notes/&lt;name&gt;.md</code>, actions in <code>notes/&lt;name&gt;-actions.md</code>."),
           ("No download needed?", "With Rusty Teams, your agent reads meeting transcripts directly: <code>lmstfy apply --tool teams</code>. <a href=\"/lmstfy/\">See lmstfy</a>.")],
   usage="fg-transcripts list                                   # .vtt waiting in ~/Downloads\nfg-transcripts import ~/Downloads/Weekly\\ sync.vtt ~/projects/acme\nfg-transcripts --help"),
 "brand": dict(name="SDLC Forge header", long="the SDLC Forge header tile for Herdr", accent="#F25C1F", icon="/assets/favicon.png",
   page="/brand/", mod="fg-brand", repo=FG, src=FG + "/tree/main/mods/fg-brand", lang="JavaScript", cmd=None,
   short="The layout's header: the SDLC Forge logo, light or dark.",
   h1="The SDLC Forge header for Herdr.",
   lead="The header tile of the SDLC Forge layout for Herdr: the logo in its light or dark version, following the theme.",
   desc="The SDLC Forge header tile for Herdr: the logo in light or dark, with the fg-dark and fg-light themes (orange #F25C1F). MIT.",
   points=[("Light and dark", "The logo follows the Herdr theme."),
           ("fg-dark · fg-light", "Two themes in SDLC Forge orange, #F25C1F, with the full layout."),
           ("Herdr only", "A visual element of Herdr only.")],
   usage=None),
}
MOD2TOOL = {d["mod"]: t for t, d in TOOLS.items() if d["mod"]}

def install(t, *opts):
    return f"curl -fsSL {SITE}/{t}/install.sh | sh" + (" -s -- " + " ".join(opts) if opts else "")

def tool_version(t):
    f = os.path.join(ROOT, t, "version")
    return open(f).read().strip() if t != "herdr" and os.path.exists(f) else version

def og_image(t):
    return f"{SITE}/assets/og/{t}.png?v=1" if os.path.exists(os.path.join(ROOT, "assets", "og", f"{t}.png")) else f"{SITE}/assets/og-image.png?v=5"

def icon(d, size=40):
    if d.get("icon"): return f'<img src="{d["icon"]}" alt="" width="{size}" height="{size}">'
    return f'<span class="mono" style="--c:{d["accent"]}">{d["mono"]}</span>'

ORG = {"@type": "Organization", "@id": f"{SITE}/#org", "name": "SDLC Forge", "url": f"{SITE}/",
       "logo": f"{SITE}/assets/sdlc-forge-mark.png", "sameAs": ["https://github.com/kerbart"]}

def app_ld(t, url):
    d = TOOLS[t]
    app = {"@type": "SoftwareApplication", "@id": url + "#app", "name": d["name"] if t != "herdr" else "herdr-fg",
           "alternateName": d["long"], "description": d["desc"], "url": url, "image": og_image(t),
           "applicationCategory": "DeveloperApplication", "operatingSystem": "macOS, Linux",
           "softwareVersion": tool_version(t), "license": "https://opensource.org/licenses/MIT",
           "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
           "installUrl": f"{SITE}/{t}/install.sh", "downloadUrl": f"{SITE}/{t}/install.sh",
           "sameAs": [d["repo"]] + ([d["home"]] if d.get("home") else []), "publisher": {"@id": f"{SITE}/#org"}}
    code = {"@type": "SoftwareSourceCode", "name": app["name"], "codeRepository": d["src"], "programmingLanguage": d["lang"],
            "license": "https://opensource.org/licenses/MIT", "targetProduct": {"@id": url + "#app"}}
    return [app, code]

def crumbs(*items):
    return {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u}
                                                           for i, (n, u) in enumerate(items)]}

def ld(graph):
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/") + "</script>"

def head(title, desc, path, image, alt, graph):
    e = html.escape; url = SITE + path
    return f"""<title>{e(title)}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}"><meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="SDLC Forge"><meta property="og:locale" content="en_US">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{image}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(title)}"><meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{image}"><meta name="twitter:image:alt" content="{e(alt)}">
{ld(graph)}"""

def footer():
    tools = " · ".join(f'<a href="{d["page"]}">{html.escape(d["name"] if t != "herdr" else "Herdr layout")}</a>' for t, d in TOOLS.items())
    gh = " · ".join(f'<a href="https://github.com/kerbart/{r}">{r}</a>' for r in ("herdr-fg", "ctxq", "lmstfy"))
    return f"""<footer><div class="inner"><span><a href="/">SDLC Forge</a> · open-source tools (MIT), made by devs for devs</span>
<span>Tools: {tools} · <a href="/herdr/modules/">all tiles</a></span>
<span>GitHub: {gh} · <a href="/llms.txt">llms.txt</a></span></div></footer>"""

CSS = """@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-Regular.woff2) format("woff2"),url(/assets/fonts/LexendDeca-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-SemiBold.woff2) format("woff2"),url(/assets/fonts/LexendDeca-SemiBold.ttf) format("truetype");font-weight:600;font-display:swap}
@font-face{font-family:"Lexend Deca";src:url(/assets/fonts/LexendDeca-Bold.woff2) format("woff2"),url(/assets/fonts/LexendDeca-Bold.ttf) format("truetype");font-weight:700;font-display:swap}
@font-face{font-family:"Roboto";src:url(/assets/fonts/Roboto-Regular.woff2) format("woff2"),url(/assets/fonts/Roboto-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Roboto";src:url(/assets/fonts/Roboto-Medium.woff2) format("woff2"),url(/assets/fonts/Roboto-Medium.ttf) format("truetype");font-weight:500;font-display:swap}
@font-face{font-family:"Roboto Mono";src:url(/assets/fonts/RobotoMono-Medium.woff2) format("woff2"),url(/assets/fonts/RobotoMono-Medium.ttf) format("truetype");font-weight:500;font-display:swap}
@font-face{font-family:"Roboto Mono";src:url(/assets/fonts/RobotoMono-Bold.woff2) format("woff2"),url(/assets/fonts/RobotoMono-Bold.ttf) format("truetype");font-weight:700;font-display:swap}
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

CSS += """
.mono{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;font:700 20px var(--head);color:#111;background:var(--c)}
.fam{grid-template-columns:repeat(3,1fr)}.fam img,.fam .mono{margin-bottom:14px}
.brand .sec{font-family:var(--head);font-weight:600;font-size:17px;color:#F6F6F6;text-decoration:none}
.hicon{display:flex;align-items:center;gap:14px;margin-bottom:2.4vh}.hicon img,.hicon .mono{width:64px;height:64px;border-radius:16px}.hicon .mono{font-size:30px}
.pts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-top:5vh}
.pt{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:24px;border-top:4px solid var(--a)}.pt h3{font:700 19px var(--head);margin-bottom:8px}.pt p{color:var(--ink-soft);line-height:1.55}
.pt code,.alt code{font:500 .88em var(--mono);background:#EBEBEE;border-radius:5px;padding:1px 5px}.alt code{background:#26262A;color:#E6E6EA}
.use{background:var(--term);color:#E6E6EA;border-radius:14px;padding:18px 20px;overflow-x:auto;font:500 13.5px/1.7 var(--mono);border-left:4px solid var(--a);margin-top:3vh;max-width:880px}
.vers{font:500 13px var(--mono);color:#8A8A92;margin-top:1.6vh}
footer .inner{flex-direction:column;gap:8px}
@media (max-width:900px){.fam,.pts{grid-template-columns:minmax(0,1fr)}.use{font-size:12px}}"""

BENCH_CSS = """
.bx-legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:4vh;font:500 13px var(--mono);color:var(--dark-soft)}
.bx-legend span{display:inline-flex;align-items:center;gap:8px}.bx-legend i{width:12px;height:12px;border-radius:3px;background:var(--c)}
.bx-chart{margin-top:2.4vh;max-width:880px}
.bx-ws{margin-top:22px}.bx-ws>p{font:500 13.5px var(--sans);color:var(--ink);margin-bottom:8px}
.bx-row{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:center;gap:12px;height:16px;margin-top:2px}
.bx-row>small{font:500 12px var(--mono);color:var(--dark-soft);text-align:right}
.bx-track{position:relative;height:100%;background-image:linear-gradient(to right,var(--dark-border) 1px,transparent 1px);background-size:25% 100%;border-left:1px solid #3a3a3f}
.bx-bar{position:absolute;left:0;top:1px;bottom:1px;width:var(--w);background:var(--c);border-radius:0 4px 4px 0;outline:none;cursor:default;
 transform-origin:left;transform:scaleX(0);transition:transform .9s cubic-bezier(.22,1,.36,1) calc(var(--i) * 70ms),filter .15s}
.bx-bar:hover,.bx-bar:focus-visible{filter:brightness(1.18);box-shadow:0 0 0 2px var(--dark)}
.bx-val{position:absolute;top:50%;left:calc(var(--w) + 8px);transform:translateY(-50%);font:600 12.5px var(--mono);color:var(--ink);white-space:nowrap;
 opacity:0;transition:opacity .4s ease calc(var(--i) * 70ms + .55s)}
.bx-in .bx-bar{transform:scaleX(1)}.bx-in .bx-val{opacity:1}
.bx-axis{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;margin-top:8px}
.bx-chart .bx-track,.bx-axis div{margin-right:48px}
.bx-axis div{display:flex;justify-content:space-between;font:500 11px var(--mono);color:var(--dark-soft);font-variant-numeric:tabular-nums}
.bx-cap{font:500 12.5px var(--mono);color:var(--dark-soft);margin-top:14px;max-width:880px}
.bx-duels{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin-top:5vh}
.bx-duel{border:1px solid var(--dark-border);border-radius:14px;padding:18px 18px 16px;background:rgba(255,255,255,.015)}
.bx-duel h3{font:700 16px var(--head);color:var(--ink)}.bx-duel>small{display:block;font:500 12px var(--mono);color:var(--dark-soft);margin:4px 0 14px}
.bx-duel .bx-row{grid-template-columns:minmax(0,1fr);height:auto;gap:4px;margin-top:10px}
.bx-duel .bx-row>small{text-align:left}
.bx-duel .bx-track{height:16px;background:none;border-left:1px solid #3a3a3f;margin-right:64px}
.bx-tip{position:fixed;z-index:60;pointer-events:none;background:#16161a;border:1px solid var(--dark-border);border-radius:8px;padding:7px 10px;
 font:500 12px var(--mono);color:var(--dark-soft);opacity:0;transition:opacity .12s;max-width:260px}
.bx-tip b{display:block;font:700 14px var(--mono);color:var(--ink)}.bx-tip.on{opacity:1}
details.bx-table{margin-top:3vh;max-width:880px;font:500 13px var(--mono);color:var(--dark-soft)}
details.bx-table summary{cursor:pointer;color:var(--ink)}
@media (prefers-reduced-motion:reduce){.bx-bar,.bx-val{transition:none}}
@media (max-width:600px){.bx-row{grid-template-columns:72px minmax(0,1fr)}.bx-axis{grid-template-columns:72px minmax(0,1fr)}}
"""

BENCH_JS = """<script>(() => {
const tip = document.createElement('div'); tip.className = 'bx-tip'; document.body.appendChild(tip);
const show = (bar, x, y) => { tip.replaceChildren(); const b = document.createElement('b'); b.textContent = bar.dataset.v;
  tip.append(b, document.createTextNode(bar.dataset.s + ' · ' + bar.dataset.k)); tip.classList.add('on');
  const r = tip.getBoundingClientRect(); tip.style.left = Math.min(x + 14, innerWidth - r.width - 8) + 'px'; tip.style.top = (y - r.height - 12) + 'px'; };
document.querySelectorAll('.bx-bar').forEach(bar => {
  bar.addEventListener('pointermove', e => show(bar, e.clientX, e.clientY));
  bar.addEventListener('pointerleave', () => tip.classList.remove('on'));
  bar.addEventListener('focus', () => { const r = bar.getBoundingClientRect(); show(bar, r.right, r.top); });
  bar.addEventListener('blur', () => tip.classList.remove('on'));
});
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('bx-in'); io.unobserve(e.target); } }), { threshold: .35 });
document.querySelectorAll('.bx-anim').forEach(el => io.observe(el));
if (location.search.includes('still')) document.querySelectorAll('.bx-anim').forEach(el => el.classList.add('bx-in'));
})();</script>"""

def bench_section(b):
    """Benchmark band: grouped bars (search alone), small multiples (agents), table view. Bars grow on scroll."""
    e = html.escape
    color = dict(b["series"])
    head_row, *body = b["rows"]
    def bar(i, w, c, label, series, cat):
        return (f'<span class="bx-bar" tabindex="0" style="--w:{w:.1f}%;--c:{c};--i:{i}" data-v="{e(label)}" data-s="{e(series)}" data-k="{e(cat)}" '
                f'aria-label="{e(series)}, {e(cat)}: {e(label)}"></span><span class="bx-val" style="--w:{w:.1f}%;--i:{i}">{e(label)}</span>')
    i, groups = 0, ""
    for r in body:
        rows = ""
        for name, v in zip(head_row[1:], r[1:]):
            rows += f'<div class="bx-row"><small>{e(name)}</small><div class="bx-track">{bar(i, float(v) * 100, color[name], v, name, r[0])}</div></div>'
            i += 1
        groups += f'<div class="bx-ws"><p>{e(r[0])}</p>{rows}</div>'
    axis = '<div class="bx-axis"><span></span><div>' + "".join(f"<span>{t}</span>" for t in ("0", "0.25", "0.5", "0.75", "1")) + "</div></div>"
    legend = '<div class="bx-legend" aria-hidden="true">' + "".join(f'<span style="--c:{c}"><i></i>{e(n)}</span>' for n, c in b["series"]) + "</div>"
    duels = ""
    for title, better, unit, mx, pairs in b["duels"]:
        rows = "".join(f'<div class="bx-row"><small>{e(lab)}</small><div class="bx-track">{bar(j, min(v / mx, 1) * 100, c, disp, lab, title)}</div></div>'
                       for j, (lab, v, disp, c) in enumerate(pairs))
        duels += f'<div class="bx-duel bx-anim"><h3>{e(title)}</h3><small>{e(unit)} · {e(better)}</small>{rows}</div>'
    th = "".join(f"<th>{e(c)}</th>" for c in head_row)
    tr = "".join("<tr>" + "".join(f"<td>{e(c)}</td>" for c in r) + "</tr>" for r in body)
    tr2 = "".join(f"<tr><td>{e(t)}</td><td>{e(p[0][0])}: {e(p[0][2])}</td><td>{e(p[1][0])}: {e(p[1][2])}</td></tr>" for t, _, _, _, p in b["duels"])
    return f"""<style>{BENCH_CSS}</style><section class="band dark" id="bench"><div class="inner"><p class="eyebrow" style="color:var(--fg)">Benchmark</p>
<h2>{e(b["h2"])}</h2><p class="lead" style="color:var(--dark-soft)">{e(b["lead"])}</p>
{legend}<div class="bx-chart bx-anim" role="group" aria-label="{e(b["caption"])}">{groups}{axis}</div>
<p class="bx-cap">{e(b["caption"])}</p>
<div class="bx-duels">{duels}</div>
<p class="alt" style="color:var(--dark-soft);margin-top:3vh">{e(b["model_note"])}</p>
<details class="bx-table"><summary>Table view</summary><table><tr>{th}</tr>{tr}</table><table><tr><th>Measure</th><th>Before</th><th>After</th></tr>{tr2}</table></details>
<p class="alt" style="color:var(--dark-soft)">{b["note"]}</p></div></section>{BENCH_JS}"""

def theme_css(theme):
    """Per-tool look (e.g. ctxq keeps the palette and animated terminal of ctxq.app): tools/<theme>/*.css."""
    if not theme: return ""
    d = os.path.join(HERE, "tools", theme)
    return "".join(open(os.path.join(d, f)).read() for f in ("demo.css", "theme.css") if os.path.exists(os.path.join(d, f)))

def theme_part(theme, name):
    f = os.path.join(HERE, "tools", theme, name)
    return open(f).read() if theme and os.path.exists(f) else ""

def page(title, accent, active, body, desc, path, image, alt, graph, label="Herdr tiles", label_href="/herdr/modules/", theme=""):
    if active in TOOLS or active == "tools":
        nav = "".join(f'<a href="{d["page"]}"{" class=on" if t == active else ""}>{html.escape(d["name"] if t != "herdr" else "Herdr")}</a>' for t, d in TOOLS.items())
    else:
        nav = "".join(f'<a href="/herdr/modules/{m}/"{" class=on" if m == active else ""}>{html.escape(d["name"])}</a>' for m, d in MODS.items())
    fam = "".join(f'<a href="{d["page"]}">{icon(d)}<b>{html.escape(d["name"] if t != "herdr" else "herdr-fg")}</b><p>{html.escape(d["short"])}</p></a>'
                  for t, d in TOOLS.items() if t != "brand")
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
{head(title, desc, path, image, alt, graph)}
<meta name="theme-color" content="#1C1C1E"><link rel="icon" href="/assets/favicon.png" type="image/png"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<style>{CSS}{theme_css(theme)}</style></head>
<body style="--a:{accent}"{f' class="t-{active}"' if theme else ""}><div class="topline"></div>
<header class="site"><div class="inner"><span class="brand"><a href="/" style="text-decoration:none" aria-label="SDLC Forge home"><b class="wm">sdlc<em>forge</em></b></a><i></i><a class="sec" href="{label_href}">{label}</a></span>
<nav class="links" aria-label="SDLC Forge">{nav}</nav></div></header>
<main>
{body}
<section class="band dark"><div class="inner"><p class="eyebrow" style="color:var(--fg)">Part of SDLC Forge</p>
<h2>Small, local-first tools that give your agent the context it lacks.</h2><div class="fam">{fam}</div></div></section>
</main>
{footer()}
{JS}</body></html>
"""

def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")

def cmdbox(c):
    return f'<div class="cmd"><code>{html.escape(c)}</code><button class="copy" type="button" data-copy="{html.escape(c)}">Copy</button></div>'

# ── Tile pages: /herdr/modules/<tile>/ ─────────────────────────────────────────────────────────────────────────────
for m, d in MODS.items():
    t = MOD2TOOL[m]; td = TOOLS[t]
    raw = open(os.path.join(HERE, d["readme"])).read()
    raw = raw.split("\n## Part of SDLC Forge", 1)[0]
    lines = raw.split("\n")
    tag = re.sub(r"\*\*(.*?)\*\*.*", r"\1", lines[2]).strip()
    body_md = "\n".join(lines[4:])
    doc = markdown.markdown(body_md, extensions=["fenced_code", "tables"])
    doc = re.sub(r"<h2>(.*?)</h2>", lambda x: f'<h2 id="{slug(re.sub("<.*?>", "", x[1]))}">{x[1]}</h2>', doc)
    doc_rest = re.sub(r'<h2 id="without-herdr-[^"]*">', '<h2 id="without-herdr">', doc)
    if m in ("fg-ctxq", "fg-lmstfy"):
        alt = f'the standalone {d["name"]} · <a href="#in-herdr-with-the-sdlc-forge-layout">or the whole layout</a> · <a href="{td["page"]}">{d["name"]} page</a>'
    elif d["alone"]:
        alt = f'on its own: <code>{html.escape(install(t))}</code> · <a href="#in-herdr-the-tile-alone">the tile alone</a> · <a href="{td["page"]}">{html.escape(td["name"])} page</a>'
    else:
        alt = f'<a href="#in-herdr-the-tile-alone">the tile alone</a> · <a href="{td["page"]}">its page</a>'
    chips = "".join(f"<span>{html.escape(c)}</span>" for c in d["chips"] + ["MIT"])
    hero = f"""<section class="band hero"><div class="inner grid"><div>
<p class="eyebrow">Herdr tile · {m}</p><h1>{html.escape(d["h1"])}</h1>
<p class="lead">{html.escape(tag)}</p>
{cmdbox(d["cmd"])}
<p class="alt">{alt}</p><div class="chips">{chips}</div></div>
<div class="tile" role="img" aria-label="Preview of the {html.escape(d["name"])} tile">{d["mock"]}</div></div></section>"""
    ways = f"""<section class="band light"><div class="inner"><p class="eyebrow">Three ways in</p><h2>With the layout, on its own, or without Herdr.</h2>
<div class="ways"><a class="way" href="#in-herdr-with-the-sdlc-forge-layout"><small>01 · LAYOUT</small><h3>With the whole layout</h3><p>One command, one question: your agent. The tile is already in place.</p></a>
<a class="way" href="#in-herdr-the-tile-alone"><small>02 · HERDR</small><h3>The tile alone</h3><p>One command with <code>--herdr</code>, then one block in your own Herdr layout.</p></a>
<a class="way" href="#without-herdr"><small>03 · ANY AGENT</small><h3>Without Herdr</h3><p>{"Next to Claude Code, OpenCode, Codex, agy or Gemini CLI." if d["alone"] else "Not applicable: a visual element of Herdr."}</p></a></div></div></section>"""
    manual = f"""<section class="band light" style="padding-top:2vh"><div class="inner"><div class="doc">{doc_rest}</div></div></section>"""
    links = f"""<section class="band dark" style="padding:8vh var(--pad)"><div class="inner"><p class="eyebrow">Links · version {html.escape(version)}</p>
<h2>Source, releases, and the {html.escape(td["name"])} page.</h2><div class="sum"><a href="{td["page"]}">{html.escape(td["name"])} on sdlc-forge.com</a>
<a href="{d["src"]}">source on GitHub</a><a href="https://github.com/kerbart/herdr-fg/releases">GitHub releases</a>
<a href="/herdr/modules/">all tiles</a><a href="/">SDLC Forge home</a></div></div></section>"""
    title = f"{d['name']} tile for Herdr: install and manual"
    desc = f"{tag.rstrip('.')}. How to install the {m} tile in Herdr" + (", or use it without Herdr." if d["alone"] else ".")
    path = f"/herdr/modules/{m}/"
    graph = [ORG, {"@type": "WebPage", "@id": SITE + path, "url": SITE + path, "name": title, "description": desc,
                   "isPartOf": {"@id": f"{SITE}/#website"}, "about": {"@id": f"{SITE}{td['page']}#app"}},
             crumbs(("SDLC Forge", "/"), ("Herdr tiles", "/herdr/modules/"), (d["name"], path))]
    os.makedirs(os.path.join(OUT, "modules", m), exist_ok=True)
    open(os.path.join(OUT, "modules", m, "index.html"), "w").write(
        page(title, d["accent"], m, hero + ways + manual + links, desc, path, og_image(t), f"{d['name']}: {d['h1']}", graph))

# Logos of the header tile, for its preview.
import shutil
for f in ("logo-dark.png", "logo-light.png"):
    shutil.copy(os.path.join(HERE, "mods/fg-brand", f), os.path.join(OUT, "modules", "fg-brand", f))

# ── Tile index /herdr/modules/ = the page of herdr-fg ──────────────────────────────────────────────────────────────
cards = "".join(f'<a class="card" style="--c:{d["accent"]}" href="/herdr/modules/{m}/"><small>{m}</small><b>{html.escape(d["name"])}</b><p>{html.escape(d["h1"])}</p></a>' for m, d in MODS.items())
rows = "".join(f'<tr><td><a href="{d["page"]}">{html.escape(d["name"])}</a></td><td><code>{html.escape(install(t))}</code></td></tr>'
               for t, d in TOOLS.items() if t != "herdr")
idx = f"""<section class="band hero"><div class="inner"><p class="eyebrow">Herdr · SDLC Forge layout</p><h1>A Herdr workspace for your coding agent.</h1>
<p class="lead">One command sets up Herdr for Claude Code, Codex, OpenCode, agy or Gemini CLI, with tiles that give the agent your project: its docs and code, its tools, its meetings. Every tool except the header also works without Herdr.</p>
{cmdbox(install("herdr"))}
<p class="alt">macOS and Linux, no sudo · <a href="https://github.com/kerbart/herdr-fg">source on GitHub</a> · <a href="/">SDLC Forge home</a></p>
<div class="cards">{cards}</div></div></section>
<section class="band dark" style="padding-top:6vh"><div class="inner"><p class="eyebrow">One tool at a time · version {html.escape(version)}</p><h2>Every tool also installs on its own.</h2>
<p class="lead">Add <code>-s -- --herdr</code> for its tile. Running the command again updates; <code>sdlc-forge update</code> updates everything installed.</p>
<table><tr><th>TOOL</th><th>INSTALL</th></tr>{rows}</table></div></section>"""
ti = "herdr-fg: a Herdr workspace for Claude Code, Codex and OpenCode"
de = TOOLS["herdr"]["desc"]
graph = [ORG] + app_ld("herdr", f"{SITE}/herdr/modules/") + [crumbs(("SDLC Forge", "/"), ("Herdr tiles", "/herdr/modules/"))]
open(os.path.join(OUT, "modules", "index.html"), "w").write(
    page(ti, "#F25C1F", "index", idx, de, "/herdr/modules/", og_image("herdr"), "herdr-fg: the Herdr layout for SDLC Forge", graph))

# ── Tool pages: /<tool>/ ───────────────────────────────────────────────────────────────────────────────────────────
for t, d in TOOLS.items():
    if t == "herdr": continue
    v = tool_version(t); path = d["page"]; mod = MODS[d["mod"]]
    hero_cmd = install(t, "--herdr") if t == "brand" else install(t)
    alt = (f'with its Herdr tile: <code>{html.escape(install(t, "--herdr"))}</code>' if t != "brand"
           else f'or the whole layout: <code>{html.escape(install("herdr"))}</code>')
    chips = "".join(f"<span>{html.escape(c)}</span>" for c in mod["chips"] + [x for x in ["macOS · Linux", "no sudo", "MIT"] if not any(x[:5] in c for c in mod["chips"])])
    if d.get("theme"):
        hero = f"""<section class="band hero"><div class="inner">
<div class="hicon">{icon(d, 64)}<p class="eyebrow" style="margin:0">SDLC Forge · {html.escape(d["name"])}</p></div>
{theme_part(d["theme"], "demo.html")}
<h1>{html.escape(d["h1"])}</h1><p class="lead">{html.escape(d["lead"])}</p>
{cmdbox(hero_cmd)}
<p class="alt">{alt}</p><p class="vers">latest: {html.escape(v)} · running the command again updates</p><div class="chips">{chips}</div></div></section>"""
    else:
        hero = f"""<section class="band hero"><div class="inner grid"><div>
<div class="hicon">{icon(d, 64)}<p class="eyebrow" style="margin:0">SDLC Forge · {html.escape(d["name"])}</p></div>
<h1>{html.escape(d["h1"])}</h1><p class="lead">{html.escape(d["lead"])}</p>
{cmdbox(hero_cmd)}
<p class="alt">{alt}</p><p class="vers">latest: {html.escape(v)} · running the command again updates</p><div class="chips">{chips}</div></div>
<div class="tile" role="img" aria-label="Preview of the {html.escape(d["name"])} tile">{mod["mock"]}</div></div></section>"""
    pts = "".join(f'<div class="pt"><h3>{html.escape(a)}</h3><p>{b}</p></div>' for a, b in d["points"])
    use = f'<pre class="use"><code>{html.escape(d["usage"])}</code></pre>' if d["usage"] else ""
    what = f"""<section class="band light"><div class="inner"><p class="eyebrow">What it does</p><h2>{html.escape(d["short"])}</h2>
<div class="pts">{pts}</div>{use}</div></section>"""
    bench = bench_section(d["bench"]) if d.get("bench") else ""
    gh = "the source" if d["repo"] == FG else f"kerbart/{t}"
    ways = [(f"/herdr/modules/{d['mod']}/", "MANUAL", "The full manual", f"The {d['mod']} tile page: with the layout, the tile alone, without Herdr, uninstall."),
            (d["src"], "GITHUB", f"{'Source' if d['repo'] == FG else 'kerbart/' + t} on GitHub", f"Read {gh}, open an issue, follow the releases. MIT licensed."),
            ("/", "SDLC FORGE", "The whole toolbox", "ctxq, lmstfy and the Herdr layout: your project, ready for your agent.")]
    wl = "".join(f'<a class="way" href="{u}"><small>{k}</small><h3>{html.escape(h)}</h3><p>{html.escape(p)}</p></a>' for u, k, h, p in ways)
    if d.get("home"): wl += f'<p class="alt" style="color:var(--ink-soft);grid-column:1/-1">Website: <a href="{d["home"]}" style="color:var(--ink)">ctxq.dev</a> · how it indexes, the MCP tools, configuration.</p>'
    more = f"""<section class="band light" style="padding-top:0"><div class="inner"><p class="eyebrow">Go further</p><h2>Manual, source, and the rest of the forge.</h2>
<div class="ways">{wl}</div></div></section>"""
    title = d["title"] if d.get("title") else "SDLC Forge header tile for Herdr: light and dark logo and themes"
    graph = [ORG] + app_ld(t, SITE + path) + [crumbs(("SDLC Forge", "/"), (d["name"], path))]
    os.makedirs(os.path.join(ROOT, t), exist_ok=True)
    open(os.path.join(ROOT, t, "index.html"), "w").write(
        page(title, d["accent"], t, hero + what + bench + more + theme_part(d.get("theme", ""), "demo.js"), d["desc"], path, og_image(t), f"{d['name']}: {d['h1']}", graph, label="Tools", label_href="/#pieces", theme=d.get("theme", "")))
print(f"{len(MODS)} tile pages + index → {OUT}/modules · {len(TOOLS) - 1} tool pages → {ROOT}/<tool>/")
