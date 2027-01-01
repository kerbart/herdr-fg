// « Detected projects » tile (UI in English)
// Tuile « Projets détectés », sous la liste des spaces : les dossiers de ce poste
// qui ressemblent à un projet et n'ont pas encore de space. Un clic ouvre le space ; « × » retire la proposition.
// Détection : un balayage local (dépôts git, dossiers avec transcripts/ ou notes/), puis l'agent choisi à
// l'installation (~/.config/herdr-fg/agent ; à défaut, le premier agent présent) regroupe ces dossiers en
// projets, sans outil ni lecture de fichier : seuls des chemins de dossiers partent, vers le fournisseur de
// cet agent. Sans agent connecté, un regroupement simple par dossier parent.
// Résultat et propositions retirées : fg-autodiscovery.json dans le dossier de Herdr.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, home, theme, checking, run, spaces, readTextFile, writeTextFile } from "herdr";
import { updateChip, tileVersion, tileCommand } from "./update-chip.js";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const MONO = "Roboto Mono";
const MAX = 12;
// Chaque agent en mode « une question, une réponse », sans outil ni écriture.
const AGENTS = {
  opencode: (q) => ["opencode", "run", q],
  agy: (q) => ["agy", "-p", "--mode", "plan", q],
  claude: (q) => ["claude", "-p", "--tools", "", q],
  codex: (q) => ["codex", "exec", "--skip-git-repo-check", "--sandbox", "read-only", q],
  gemini: (q) => ["gemini", "-p", q],
};
const PICK = `cat "\${XDG_CONFIG_HOME:-$HOME/.config}/herdr-fg/agent" 2>/dev/null; true`;
// « jours<TAB>genre<TAB>chemin relatif au dossier personnel », les plus récents d'abord.
// Documents, Bureau et Téléchargements sont laissés de côté : macOS y demande une autorisation, et le balayage reste bloqué.
const SCAN = `cd "$HOME" || exit 1; now=$(date +%s)
find . -maxdepth 4 \\( -name Library -o -name node_modules -o -name Applications -o -name Music -o -name Pictures -o -name Movies -o -name Public -o -name Documents -o -name Desktop -o -name Downloads -o -path './.*' \\) -prune -o -type d \\( -name .git -o -name transcripts -o -name notes \\) -print 2>/dev/null | while read -r m; do
  d=\${m%/*}; d=\${d#./}; [ -n "$d" ] && [ "$d" != "." ] || continue
  case "\${m##*/}" in .git) k=git ;; *) k=notes ;; esac
  t=$(stat -c %Y "$HOME/$d" 2>/dev/null || stat -f %m "$HOME/$d"); printf '%s\\t%s\\t%s\\n' $(( (now - t) / 86400 )) "$k" "$d"
done | sort -u -t "$(printf '\\t')" -k3,3 | sort -n | head -150`;
const ASK = `You help tidy up a developer's machine. Here are folders found under the home folder (days since last change, kind: "git" = code repository, "notes" = folder with transcripts/ or notes/, relative path).
Group them into projects. Rule: one project = one root folder. Several repositories under the same parent (for example a client folder) form ONE project whose folder is that parent. A storage folder (projects, Developer, repos, Documents…) is never a project: each of its subfolders is one. Leave out copies, tests, downloads and dead-end tools. Keep at most ${MAX} projects, most recent first.
Use no tool, read no file. Answer only with a JSON array, no text around it, in English: [{"folder":"relative path","name":"short name","why":"reason in 6 words max"}]
`;
// L'agent tourne dans un dossier vide, sans navigateur : pas de session = échec, pas de fenêtre de connexion.
const RUN = 'mkdir -p "$HOME/.cache/fg-autodiscovery" && cd "$HOME/.cache/fg-autodiscovery" && PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH" BROWSER=true exec "$@" </dev/null';
// Le premier agent présent, quand aucun n'a été choisi à l'installation.
const FIRST = 'PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"; for a in "$@"; do command -v "$a" >/dev/null 2>&1 && { echo "$a"; exit 0; }; done; true';
const EXIST = 'cd "$HOME" && for d in "$@"; do [ -d "$d" ] && printf "%s\\n" "$d"; done; true';
// Dossiers qui ne sont que des rangements : le projet est un cran plus bas.
const SHELVES = new Set(["projets", "projects", "Developer", "repos", "dev", "src", "code", "work", "Documents", "Desktop", "git", "labs"]);
const SKIP = new Set(["Downloads", "test", "tmp"]);

const sh = (script, args, timeout = 15000) => exec("sh", ["-c", script, "sh", ...args], { timeout });
const clean = (p) => String(p ?? "").replace(/^~\//, "").replace(/^\.\//, "").replace(/\/+$/, "");

// Sans agent : le projet est le premier dossier du chemin, ou le deuxième sous un dossier de rangement.
function simple(rows) {
  const out = [];
  for (const r of rows) {
    const p = r.path.split("/");
    if (SKIP.has(p[0])) continue;
    const folder = SHELVES.has(p[0]) ? p.slice(0, 2).join("/") : p[0];
    if (SHELVES.has(folder) || out.some((o) => o.folder === folder)) continue;
    out.push({ folder, name: folder.split("/").pop(), why: r.kind === "git" ? "code repository" : "project notes" });
  }
  return out.slice(0, MAX);
}

export default class FgAutodiscovery extends View {
  init(_props, cx) {
    this.file = `${appHome()}/fg-autodiscovery.json`;
    this.disk = null;    // contenu du fichier à la dernière lecture ou écriture
    this.found = null;   // [{ folder, name, why }], chemins relatifs au dossier personnel
    this.ignored = [];
    this.by = null;      // nom de l'agent, ou "simple"
    this.busy = false;
    this.error = null;
    this.up = updateChip({ tool: "autodiscovery", installed: () => tileVersion("fg-autodiscovery"), command: () => tileCommand("autodiscovery", "fg-discover update") });
    if (checking()) return;
    this.up.poll(cx);
    cx.spawn(async (cx) => {
      try {
        this.disk = await readTextFile(this.file);
        const j = JSON.parse(this.disk);
        this.found = Array.isArray(j.found) ? j.found : null;
        this.ignored = Array.isArray(j.ignored) ? j.ignored : [];
        this.by = j.by ?? null;
      } catch (_e) { /* première fois */ }
      cx.notify();
      if (!this.found) this.detect(cx);
    });
    cx.timer.every(5000, (cx) => cx.notify()); // un space ouvert ou fermé ailleurs change la liste
  }

  // writeTextFile n'écrase un fichier que si on lui donne son contenu actuel (null = création seulement) : on garde le
  // dernier contenu connu, et on le relit s'il a changé entre-temps. Une sauvegarde à la fois.
  // `change` est réappliqué à l'état relu : deux fenêtres qui écartent chacune un projet gardent les deux.
  save(cx, change) {
    change(this);
    this.pending = (this.pending ?? 0) + 1;
    this.saving = (this.saving ?? Promise.resolve()).then(async () => {
      let st = null, failed = null;
      for (let i = 0; i < 5; i++) {
        st = { found: this.found, ignored: this.ignored, by: this.by };
        try {
          const j = JSON.parse(this.disk);
          st = { found: Array.isArray(j.found) ? j.found : null, ignored: Array.isArray(j.ignored) ? j.ignored : [], by: j.by ?? null };
        } catch (_e) { /* pas encore de fichier, ou illisible : l'état affiché fait foi */ }
        change(st);
        const text = JSON.stringify(st, null, 2) + "\n";
        try { await writeTextFile(this.file, text, this.disk ?? null); this.disk = text; failed = null; break; }
        catch (e) { failed = e; this.disk = await readTextFile(this.file).catch(() => null); }
      }
      this.pending--;
      if (failed) this.error = `Not saved: ${String(failed?.message ?? failed).slice(0, 100)}`;
      else if (!this.pending) Object.assign(this, st);
      cx.notify();
    });
    return this.saving;
  }

  async ask(prompt) {
    const chosen = ((await sh(PICK, []).catch(() => null))?.stdout ?? "").trim();
    // Un seul agent : les chemins ne partent jamais chez un autre fournisseur que celui-là.
    const tool = chosen || ((await sh(FIRST, Object.keys(AGENTS)).catch(() => null))?.stdout ?? "").trim();
    if (!AGENTS[tool]) return null;
    try {
      const r = await sh(RUN, AGENTS[tool](prompt), 120000);
      const m = /\[\s*\{[\s\S]*\}\s*\]|\[\s*\]/.exec(r.stdout ?? "");
      if (r.code === 0 && m) return { tool, list: JSON.parse(m[0]) };
    } catch (_e) { /* agent absent, non connecté ou réponse illisible : regroupement simple */ }
    return null;
  }

  detect(cx) {
    if (this.busy) return;
    this.busy = true; this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await sh(SCAN, [], 30000);
        const rows = (r.stdout ?? "").split("\n").filter(Boolean).map((l) => { const [days, kind, path] = l.split("\t"); return { days, kind, path }; }).filter((x) => x.path);
        let list = [], by = "simple";
        if (rows.length) {
          const a = await this.ask(ASK + rows.map((x) => `${x.days}\t${x.kind}\t${x.path}`).join("\n"));
          // On ne garde de la réponse que des dossiers réellement balayés (ou leurs parents), jamais un chemin inventé.
          const known = (f) => f && !f.startsWith("/") && !f.split("/").includes("..") && rows.some((x) => x.path === f || x.path.startsWith(f + "/"));
          const got = (a?.list ?? []).map((o) => ({ folder: clean(o?.folder), name: String(o?.name ?? "").slice(0, 40), why: String(o?.why ?? "").slice(0, 60) })).filter((o) => known(o.folder) && !SHELVES.has(o.folder));
          if (got.length) { list = got; by = a.tool; } else list = simple(rows);
          const ok = new Set(((await sh(EXIST, list.map((o) => o.folder))).stdout ?? "").split("\n"));
          list = list.filter((o, i) => ok.has(o.folder) && list.findIndex((p) => p.folder === o.folder) === i).slice(0, MAX);
          for (const o of list) o.name ||= o.folder.split("/").pop();
        }
        await this.save(cx, (s) => { s.found = list; s.by = by; });
      } catch (e) {
        this.error = String(e?.message ?? e).slice(0, 120);
      }
      this.busy = false;
      cx.notify();
    });
  }

  hide(cx, o) { this.save(cx, (s) => { s.ignored = [...s.ignored.filter((f) => f !== o.folder), o.folder]; }); cx.notify(); }
  restore(cx) { this.save(cx, (s) => { s.ignored = []; }); cx.notify(); }

  row(t, o) {
    const path = `${home()}/${o.folder}`;
    return h_flex().id(`fg-disc-${o.folder}`).h(30).mx(8).px(8).gap(8).flex_none().items_center().rounded(7)
      .hover((s) => s.bg(t.hover))
      .child(h_flex().id(`fg-disc-open-${o.folder}`).flex_1().min_w(0).h_full().gap(8).items_center()
        .tooltip(`~/${o.folder}${o.why ? " · " + o.why : ""} · click: open a space on it`)
        .on_click((_e, cx) => { run("space.new", { name: o.name, folder: path, machine: "" }); cx.notify(); })
        .child(div().text_size(12).text_color(t.accent).flex_none().child("+"))
        .child(div().text_size(12.5).font_medium().whitespace_nowrap().overflow_hidden().child(o.name))
        .child(div().flex_1().min_w(0).text_size(10.5).text_color(t.dim).whitespace_nowrap().overflow_hidden().child(o.why)))
      .child(div().id(`fg-disc-hide-${o.folder}`).px(4).flex_none().text_size(13).text_color(t.dim)
        .hover((s) => s.text_color(t.foreground))
        .tooltip("Stop suggesting this folder")
        .on_click((_e, cx) => this.hide(cx, o))
        .child("×"));
  }

  render() {
    const t = theme();
    const open = new Set(spaces().filter((s) => !s.machine).map((s) => clean(String(s.folder ?? "")).replace(home() + "/", "")));
    const shown = (this.found ?? []).filter((o) => !open.has(o.folder) && !this.ignored.includes(o.folder));
    const hidden = (this.found ?? []).filter((o) => this.ignored.includes(o.folder)).length;
    const src = this.by === "simple" ? "no agent" : this.by ? `grouped by ${this.by}` : "";
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("fg-disc-head").h(34).px(16).gap(8).flex_none().items_center()
        .tooltip("Click: detect again (only folder names are sent, to your agent's provider)")
        .on_click((_e, cx) => this.detect(cx))
        .child(div().text_size(12).text_color(t.muted).child("Detected projects"))
        .when(Boolean(this.found), (el) => el.child(div().text_size(11).text_color(t.dim).child(String(shown.length))))
        .children(this.up.render(t))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(11).text_color(t.dim).frames(SPIN, 90)))
        .when(!this.busy, (el) => el.child(div().text_size(12).text_color(t.dim).child("↻"))))
      .when(Boolean(this.error), (el) => el.child(div().mx(16).text_size(11).text_color(t.ansi1).child(this.error)))
      .when(this.busy && !this.found, (el) => el.child(div().px(16).text_size(11.5).text_color(t.dim).child("Looking for the projects on this machine…")))
      .when(Boolean(this.found) && shown.length === 0 && !this.busy, (el) => el.child(div().px(16).text_size(11.5).text_color(t.dim).child("Nothing to suggest.")))
      .child(v_flex().id("fg-disc-list").flex_1().min_h(0).overflow_y_scrollbar().children(shown.map((o) => this.row(t, o))))
      .when(Boolean(this.found), (el) => el.child(h_flex().flex_none().h(22).px(16).gap(6).items_center().text_size(10).font_family(MONO).text_color(t.dim)
        .child(div().child(src))
        .child(div().flex_1())
        .when(hidden > 0, (el2) => el2.child(div().id("fg-disc-restore").hover((s) => s.text_color(t.foreground))
          .tooltip("Suggest the dismissed folders again").on_click((_e, cx) => this.restore(cx)).child(`${hidden} dismissed · restore`)))));
  }
}
