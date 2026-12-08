// Tuile « Projets détectés », sous la liste des spaces : les dossiers de ce poste
// qui ressemblent à un projet et n'ont pas encore de space. Un clic ouvre le space ; « × » retire la proposition.
// Détection : un balayage local (dépôts git, dossiers avec transcripts/ ou notes/), puis l'agent choisi à
// l'installation (~/.config/herdr-forge/agent ; à défaut, le premier agent présent) regroupe ces dossiers en
// projets, sans outil ni lecture de fichier : seuls des chemins de dossiers partent, vers le fournisseur de
// cet agent. Sans agent connecté, un regroupement simple par dossier parent.
// Résultat et propositions retirées : forge-autodiscovery.json dans le dossier de Herdr.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, home, theme, checking, run, spaces, readTextFile, writeTextFile } from "herdr";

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
const PICK = `cat "\${XDG_CONFIG_HOME:-$HOME/.config}/herdr-forge/agent" 2>/dev/null; true`;
// « jours<TAB>genre<TAB>chemin relatif au dossier personnel », les plus récents d'abord.
// Documents, Bureau et Téléchargements sont laissés de côté : macOS y demande une autorisation, et le balayage reste bloqué.
const SCAN = `cd "$HOME" || exit 1; now=$(date +%s)
find . -maxdepth 4 \\( -name Library -o -name node_modules -o -name Applications -o -name Music -o -name Pictures -o -name Movies -o -name Public -o -name Documents -o -name Desktop -o -name Downloads -o -path './.*' \\) -prune -o -type d \\( -name .git -o -name transcripts -o -name notes \\) -print 2>/dev/null | while read -r m; do
  d=\${m%/*}; d=\${d#./}; [ -n "$d" ] && [ "$d" != "." ] || continue
  case "\${m##*/}" in .git) k=git ;; *) k=notes ;; esac
  t=$(stat -f %m "$HOME/$d" 2>/dev/null || stat -c %Y "$HOME/$d"); printf '%s\\t%s\\t%s\\n' $(( (now - t) / 86400 )) "$k" "$d"
done | sort -u -t "$(printf '\\t')" -k3,3 | sort -n | head -150`;
const ASK = `Tu aides à ranger un poste de travail. Voici des dossiers trouvés sous le dossier personnel (jours depuis la dernière modification, genre : « git » = dépôt de code, « notes » = dossier avec transcripts/ ou notes/, chemin relatif).
Regroupe-les en projets. Règle : un projet = un seul dossier racine. Plusieurs dépôts sous un même parent (par exemple un dossier client) forment UN projet dont le dossier est ce parent. Un dossier de rangement (projets, Developer, repos, Documents…) n'est jamais un projet : chacun de ses sous-dossiers en est un. Écarte les copies, tests, téléchargements et outils sans suite. Garde au plus ${MAX} projets, les plus récents d'abord.
N'utilise aucun outil, ne lis aucun fichier. Réponds uniquement par un tableau JSON, sans texte autour : [{"folder":"chemin relatif","name":"nom court","why":"raison en 6 mots au plus"}]
`;
// L'agent tourne dans un dossier vide, sans navigateur : pas de session = échec, pas de fenêtre de connexion.
const RUN = 'mkdir -p "$HOME/.cache/forge-autodiscovery" && cd "$HOME/.cache/forge-autodiscovery" && PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH" BROWSER=true exec "$@" </dev/null';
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
    out.push({ folder, name: folder.split("/").pop(), why: r.kind === "git" ? "dépôt de code" : "notes de projet" });
  }
  return out.slice(0, MAX);
}

export default class ForgeAutodiscovery extends View {
  init(_props, cx) {
    this.file = `${appHome()}/forge-autodiscovery.json`;
    this.found = null;   // [{ folder, name, why }], chemins relatifs au dossier personnel
    this.ignored = [];
    this.by = null;      // nom de l'agent, ou "simple"
    this.busy = false;
    this.error = null;
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const j = JSON.parse(await readTextFile(this.file));
        this.found = Array.isArray(j.found) ? j.found : null;
        this.ignored = Array.isArray(j.ignored) ? j.ignored : [];
        this.by = j.by ?? null;
      } catch (_e) { /* première fois */ }
      cx.notify();
      if (!this.found) this.detect(cx);
    });
    cx.timer.every(5000, (cx) => cx.notify()); // un space ouvert ou fermé ailleurs change la liste
  }

  save() { return writeTextFile(this.file, JSON.stringify({ found: this.found, ignored: this.ignored, by: this.by }, null, 2) + "\n", null).catch(() => {}); }

  async ask(prompt) {
    const chosen = ((await sh(PICK, []).catch(() => null))?.stdout ?? "").trim();
    const order = [chosen, ...Object.keys(AGENTS)].filter((a, i, l) => AGENTS[a] && l.indexOf(a) === i);
    for (const tool of order) {
      try {
        const r = await sh(RUN, AGENTS[tool](prompt), 120000);
        const m = /\[\s*\{[\s\S]*\}\s*\]|\[\s*\]/.exec(r.stdout ?? "");
        if (r.code === 0 && m) return { tool, list: JSON.parse(m[0]) };
      } catch (_e) { /* outil absent, non connecté ou réponse illisible : suivant */ }
    }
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
        this.found = list; this.by = by;
        await this.save();
      } catch (e) {
        this.error = String(e?.message ?? e).slice(0, 120);
      }
      this.busy = false;
      cx.notify();
    });
  }

  hide(cx, o) { this.ignored = [...this.ignored.filter((f) => f !== o.folder), o.folder]; this.save(); cx.notify(); }
  restore(cx) { this.ignored = []; this.save(); cx.notify(); }

  row(t, o) {
    const path = `${home()}/${o.folder}`;
    return h_flex().id(`forge-disc-${o.folder}`).h(30).mx(8).px(8).gap(8).flex_none().items_center().rounded(7)
      .hover((s) => s.bg(t.hover))
      .child(h_flex().id(`forge-disc-open-${o.folder}`).flex_1().min_w(0).h_full().gap(8).items_center()
        .tooltip(`~/${o.folder}${o.why ? " · " + o.why : ""} · clic : ouvrir un space dessus`)
        .on_click((_e, cx) => { run("space.new", { name: o.name, folder: path }); cx.notify(); })
        .child(div().text_size(12).text_color(t.accent).flex_none().child("+"))
        .child(div().text_size(12.5).font_medium().whitespace_nowrap().overflow_hidden().child(o.name))
        .child(div().flex_1().min_w(0).text_size(10.5).text_color(t.dim).whitespace_nowrap().overflow_hidden().child(o.why)))
      .child(div().id(`forge-disc-hide-${o.folder}`).px(4).flex_none().text_size(13).text_color(t.dim)
        .hover((s) => s.text_color(t.foreground))
        .tooltip("Ne plus proposer ce dossier")
        .on_click((_e, cx) => this.hide(cx, o))
        .child("×"));
  }

  render() {
    const t = theme();
    const open = new Set(spaces().map((s) => clean(String(s.folder ?? "")).replace(home() + "/", "")));
    const shown = (this.found ?? []).filter((o) => !open.has(o.folder) && !this.ignored.includes(o.folder));
    const hidden = (this.found ?? []).filter((o) => this.ignored.includes(o.folder)).length;
    const src = this.by === "simple" ? "sans agent" : this.by ? `par ${this.by}` : "";
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("forge-disc-head").h(34).px(16).gap(8).flex_none().items_center()
        .tooltip("Clic : relancer la détection (seuls des noms de dossiers partent, vers le fournisseur de ton agent)")
        .on_click((_e, cx) => this.detect(cx))
        .child(div().text_size(12).text_color(t.muted).child("Projets détectés"))
        .when(Boolean(this.found), (el) => el.child(div().text_size(11).text_color(t.dim).child(String(shown.length))))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(11).text_color(t.dim).frames(SPIN, 90)))
        .when(!this.busy, (el) => el.child(div().text_size(12).text_color(t.dim).child("↻"))))
      .when(Boolean(this.error), (el) => el.child(div().mx(16).text_size(11).text_color(t.ansi1).child(this.error)))
      .when(this.busy && !this.found, (el) => el.child(div().px(16).text_size(11.5).text_color(t.dim).child("Recherche des projets de ce poste…")))
      .when(Boolean(this.found) && shown.length === 0 && !this.busy, (el) => el.child(div().px(16).text_size(11.5).text_color(t.dim).child("Rien à proposer.")))
      .child(v_flex().id("forge-disc-list").flex_1().min_h(0).overflow_y_scrollbar().children(shown.map((o) => this.row(t, o))))
      .when(Boolean(this.found), (el) => el.child(h_flex().flex_none().h(22).px(16).gap(6).items_center().text_size(10).font_family(MONO).text_color(t.dim)
        .child(div().child(src))
        .child(div().flex_1())
        .when(hidden > 0, (el2) => el2.child(div().id("forge-disc-restore").hover((s) => s.text_color(t.foreground))
          .tooltip("Proposer à nouveau les dossiers retirés").on_click((_e, cx) => this.restore(cx)).child(`${hidden} retiré${hidden > 1 ? "s" : ""} · rétablir`)))));
  }
}
