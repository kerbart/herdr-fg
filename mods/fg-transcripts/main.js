// Tuile « Transcriptions » : les .vtt Teams téléchargés attendent ici.
// Un clic classe la transcription dans le dossier projet (transcripts/ : le .vtt d'origine
// et sa version markdown, que ctxq sait indexer) puis, au choix, ouvre un agent qui en tire
// le compte rendu dans notes/. Rien ne part sur le réseau ; tout est local à ce poste.
// Props : { inbox: "~/Downloads", projects: "~/projets" } (les deux facultatives).
import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, theme, window, checking, run, focused, spaces, home, props, knownAgents, pickFolder, readTextFile, writeTextFile, watchFolder } from "herdr";
import { updateChip, tileVersion, tileCommand, localTab } from "./update-chip.js";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const HEAD = "Lexend Deca";
const MONO = "Roboto Mono";
const MAX = 12;

// Fichiers .vtt du dossier d'arrivée, plus ceux déposés sur la tuile : « mtime taille chemin ».
const LIST = 'dir="$1"; shift; for f in "$dir"/*.vtt "$dir"/*.VTT "$@"; do [ -f "$f" ] || continue; m=$(stat -c %Y "$f" 2>/dev/null || stat -f %m "$f"); e=$(grep -e "-->" "$f" | tail -1 | sed "s/.*--> *//" | cut -c1-8); printf "%s\\t%s\\t%s\\n" "$m" "${e:-0}" "$f"; done';
const DIRS = 'for d in "$1"/*/; do [ -d "$d" ] && printf "%s\\n" "${d%/}"; done; true';
// Dossier projet = premier parent qui porte transcripts/ ou notes/ (on s'arrête avant le dossier personnel).
const DETECT = 'd="$1"; while [ -n "$d" ] && [ "$d" != "/" ] && [ "$d" != "$HOME" ]; do if [ -d "$d/transcripts" ] || [ -d "$d/notes" ]; then printf "%s\\n" "$d"; exit 0; fi; d=$(dirname "$d"); done; exit 1';
// Range sans jamais écraser : un nom déjà pris reçoit un suffixe. Affiche le nom final, sans extension.
// Nouveau projet : son dossier, avec transcripts/ et notes/. Affiche le chemin.
const MKPROJ = 'set -e; p="$1/$2"; mkdir -p "$p/transcripts" "$p/notes"; printf "%s\\n" "$p"';
// Le nom est réservé en créant le .md (création exclusive) : deux fenêtres ne peuvent pas prendre le même.
const RESERVE = 'mkdir -p "$1/transcripts" "$1/notes" || exit 1; [ -w "$1/transcripts" ] || { echo "folder not writable: $1/transcripts" >&2; exit 1; }; t="$1/transcripts/$2"; n=1; until [ ! -e "$t.vtt" ] && (set -C; : > "$t.md") 2>/dev/null; do n=$((n+1)); [ $n -le 999 ] || exit 1; t="$1/transcripts/$2-$n"; done; basename "$t"';
const MOVE = 'mv "$1" "$2.vtt" || { rm -f "$2.md"; exit 1; }';

// Dans un dépôt git ? On remonte jusqu'à un .git, sans lancer git : sur un Mac sans outils de développement,
// /usr/bin/git ouvre la fenêtre d'installation des Command Line Tools.
// Dossiers réels (liens suivis), transcripts/ et notes/ compris. 0 : dans un dépôt ; 1 : non ; autre : impossible à dire.
const INGIT = '[ -d "$1" ] || exit 2; for p in "$1" "$1/transcripts" "$1/notes"; do [ -d "$p" ] || continue; d=$(cd -P -- "$p" && pwd -P) || exit 2; while [ -n "$d" ] && [ "$d" != "/" ]; do [ -e "$d/.git" ] && exit 0; d=$(dirname "$d"); done; done; exit 1';
// true, false, ou null quand la vérification a échoué : dans le doute, on ne classe pas.
const inGit = async (dir) => { try { return { 0: true, 1: false }[(await sh(INGIT, [dir], 8000)).code] ?? null; } catch (_e) { return null; } };
const WAITING = Symbol("waiting for macOS permission");
const PICK = `cat "\${XDG_CONFIG_HOME:-$HOME/.config}/herdr-fg/agent" 2>/dev/null; true`;
const sh = (script, args, timeout = 15000) => exec("sh", ["-c", script, "sh", ...args], { timeout });
const tilde = (p) => (p && p.startsWith("~") ? home() + p.slice(1) : p);
const base = (p) => (p ?? "").replace(/\/+$/, "").split("/").pop() || "/";
const two = (n) => String(n).padStart(2, "0");
const day = (unix) => { const d = new Date(unix * 1000); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const when = (unix) => { const d = new Date(unix * 1000); return `${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
// Fin de la dernière réplique (« 00:45:12 ») -> « 45 min ».
function length(stamp) {
  const p = String(stamp).split(":").map((x) => parseInt(x, 10));
  if (p.length < 2 || p.some((x) => Number.isNaN(x))) return null;
  const min = Math.round((p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]) / 60);
  return min >= 60 ? `${Math.floor(min / 60)} h ${two(min % 60)}` : `${Math.max(1, min)} min`;
}

function slug(name) {
  let s = name.replace(/\.vtt$/i, "").replace(/\s*\(\d+\)$/, "");
  try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (_e) { /* tel quel */ }
  return s.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "meeting";
}

// WebVTT -> markdown : un paragraphe par prise de parole, les répliques consécutives d'une même personne réunies.
export function vttToMarkdown(vtt, title, date) {
  const turns = [];
  for (const block of vtt.replace(/\r/g, "").split(/\n{2,}/)) {
    const lines = block.split("\n").filter((l) => l.trim());
    const at = lines.findIndex((l) => l.includes("-->"));
    if (at < 0) continue;
    const start = lines[at].split("-->")[0].trim().replace(/\.\d+$/, "");
    const raw = lines.slice(at + 1).join(" ");
    const who = /<v(?:\.[^\s>]*)?\s+([^>]+)>/.exec(raw)?.[1]?.trim() ?? null;
    const text = raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const last = turns[turns.length - 1];
    if (last && last.who === who) last.text += " " + text;
    else turns.push({ who, start, text });
  }
  const body = turns.map((t) => `**${t.who ?? "Unknown speaker"}** (${t.start}): ${t.text}`).join("\n\n");
  return { turns: turns.length, text: `# ${title}\n\nTeams transcript, ${date}.\n\n${body}\n` };
}

const RULES = "Write in the language of the meeting. Only write what the transcript says: mark what is missing (a due date, an owner) as “not stated”, in that language. " +
  "Keep the names as they appear. Change no other file.";
const TASKS = {
  resume: { tab: "minutes", out: (n) => `notes/${n}.md`,
    ask: (n) => `Read transcripts/${n}.md, the transcript of a Teams meeting. Write notes/${n}.md with: a summary of five lines at most, the decisions made, the actions (who, what, by when), the questions left open. ${RULES}` },
  actions: { tab: "actions", out: (n) => `notes/${n}-actions.md`,
    ask: (n) => `Read transcripts/${n}.md, the transcript of a Teams meeting. Write notes/${n}-actions.md: the list of actions decided, one line each (who, what, by when), with the timestamp of the passage it comes from. ${RULES}` },
};

export default class FgTranscripts extends View {
  init(_props, cx) {
    this.files = [];        // { path, name, mtime, size }
    this.dropped = [];      // chemins déposés sur la tuile
    this.projects = [];     // dossiers sous la racine des projets
    this.detected = null;   // projet du space actif
    this.picked = null;     // choix fait dans la tuile, jusqu'au prochain changement de projet actif
    this.inGit = null;      // dest() dans un dépôt git ? null : pas encore vérifié
    this.choosing = false;
    this.naming = false;    // saisie du nom d'un nouveau projet
    this.name = "";
    this.busy = null;
    this.note = null;       // { ok, text }
    this.agent = null;
    this.cwd = null;
    this.up = updateChip({ tool: "transcripts", installed: () => tileVersion("fg-transcripts"), command: () => tileCommand("transcripts", "fg-transcripts update") });
    if (checking()) return;
    this.up.poll(cx);
    this.inbox = tilde(props()?.inbox) ?? `${home()}/Downloads`;
    this.root = tilde(props()?.projects) ?? `${home()}/projets`;
    try { this.last = localStorage.getItem("dest") || null; } catch (_e) { this.last = null; }
    let ticks = 0;
    cx.timer.every(4000, (cx) => {
      ticks += 1;
      if (window()?.visible === false) return;
      if (this.waiting || this.where() !== this.cwd) this.refresh(cx);
      else if (this.unwatched && ticks % 8 === 0) { this.watch(cx); this.refresh(cx); }
    });
    this.watch(cx);
    this.refresh(cx);
  }

  // Suit le dossier d'arrivée. Absent ou refusé : nouvel essai toutes les 32 s (minuterie de init).
  watch(cx) {
    this.unwatched = false;
    cx.spawn(async (cx) => {
      for (;;) {
        let paths;
        try { paths = await watchFolder(this.inbox); } catch (_e) { paths = []; }
        if (!paths.length) { this.unwatched = true; return; }
        this.refresh(cx);
      }
    });
  }

  findAgent(cx) {
    cx.spawn(async (cx) => {
      try {
        const list = (await knownAgents()).filter((a) => a.installed);
        // L'agent choisi à l'installation (~/.config/herdr-fg/agent) d'abord, puis les harness courants.
        let chosen = "";
        try { chosen = (await sh(PICK, [])).stdout.trim(); } catch (_e) { /* pas de choix enregistré */ }
        this.agent = [chosen, "claude", "codex", "copilot", "opencode", "agy", "gemini"].filter(Boolean).map((k) => list.find((a) => a.key === k)).find(Boolean) ?? list[0] ?? null;
      } catch (_e) { /* on garde l'agent déjà trouvé */ }
      cx.notify();
    });
  }

  // Dossier du terminal actif, sur ce poste seulement : les transcriptions sont rangées ici.
  where() {
    const sp = spaces().find((s) => s.active);
    return sp?.machine ? null : focused()?.cwd ?? sp?.folder ?? null;
  }
  spaceFolder() {
    const sp = spaces().find((s) => s.active);
    return sp && !sp.machine ? (sp.folder ?? null) : null;
  }
  dest() { return this.picked ?? this.detected ?? this.last; }

  refresh(cx) {
    if (this.busy) { this.again = true; return; }   // un .vtt arrivé pendant une opération : relevé juste après
    this.again = false;
    if (!this.agent) this.findAgent(cx);   // un agent installé depuis
    this.busy = "checking";
    this.cwd = this.where();
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        // Première lecture de ~/Downloads : macOS la bloque tant que la personne n'a pas répondu à sa fenêtre
        // d'autorisation. On l'explique et on réessaie (minuterie de 4 s) au lieu d'afficher le délai dépassé.
        let r;
        try { r = await sh(LIST, [this.inbox, ...this.dropped]); }
        catch (e) {
          if (!/longer than/.test(String(e?.message ?? e))) throw e;
          this.waiting = true;
          this.note = { ok: false, text: "macOS asks for access to Downloads: answer its window and the list will follow." };
          throw WAITING;
        }
        if (this.waiting) { this.waiting = false; this.note = null; }
        const seen = new Set();
        this.files = r.stdout.split("\n").filter(Boolean).map((l) => {
          const [m, s, ...p] = l.split("\t");
          const path = p.join("\t");
          return { path, name: base(path), mtime: Number(m), length: length(s) };
        }).filter((f) => !seen.has(f.path) && seen.add(f.path)).sort((a, b) => b.mtime - a.mtime);
        this.projects = (await sh(DIRS, [this.root])).stdout.split("\n").filter(Boolean);
        const before = this.detected;
        const d = this.cwd ? await sh(DETECT, [this.cwd]) : null;
        this.detected = d && d.code === 0 ? d.stdout.trim() : null;
        // Pas de dossier projet au-dessus du terminal : le dossier du space actif lui-même, sauf le dossier personnel.
        const here = this.spaceFolder();
        // Un space ouvert sur un dépôt de code n'est pas un projet : on garde alors le dernier projet choisi.
        if (!this.detected && here && here !== home()) {
          if ((await inGit(here)) === false) this.detected = here;
        }
        if (this.detected !== before) this.picked = null;
        await this.checkDest();
      } catch (e) { if (e !== WAITING) this.note = { ok: false, text: String(e?.message ?? e).slice(0, 160) }; }
      this.busy = null;
      if (this.again) this.refresh(cx);
      cx.notify();
    });
  }

  // Jamais dans un dépôt git : une transcription ne doit pas pouvoir être commitée chez un client.
  async checkDest() {
    const d = this.dest();
    this.inGit = null;
    if (!d) return;
    const r = await inGit(d);
    if (this.dest() === d) { this.inGit = r; this.unsure = r === null; }
  }

  choose(cx, folder) {
    this.choosing = false;
    cx.spawn(async (cx) => {
      const d = folder ?? await pickFolder({ prompt: "Project folder" });
      if (d) {
        this.picked = d.replace(/\/+$/, "");
        this.inGit = null; this.unsure = false;
        this.last = this.picked;
        try { localStorage.setItem("dest", this.picked); } catch (_e) { /* non mémorisé */ }
        await this.checkDest();
      }
      cx.notify();
    });
    cx.notify();
  }

  take(cx, f, mode) {
    const dest = this.dest();
    if (this.busy || !dest || this.inGit !== false) return;
    this.busy = "filing";
    this.note = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const vtt = await readTextFile(f.path);
        if (!vtt) throw new Error("unreadable or empty file");
        const date = day(f.mtime);
        const md = vttToMarkdown(vtt, f.name.replace(/\.vtt$/i, ""), date);
        if (!md.turns) throw new Error("no speech found: is this a transcript?");
        // Revérifié juste avant d'écrire : le dossier a pu changer depuis l'affichage.
        const git = await inGit(dest);
        if (git !== false) { this.inGit = git; throw new Error(git ? "this folder is inside a git repository" : "could not check whether this folder is inside a git repository"); }
        const r = await sh(RESERVE, [dest, `${date}-${slug(f.name)}`]);
        const name = r.stdout.trim();
        if (r.code !== 0 || !name) throw new Error((r.stderr || "could not file it").trim().split("\n").pop());
        // Le markdown d'abord, l'original ensuite : si l'un des deux échoue, le .vtt est toujours dans le dossier d'arrivée.
        const to = `${dest}/transcripts/${name}`;
        try { await writeTextFile(`${to}.md`, md.text, ""); } catch (e) { await sh('rm -f "$1"', [`${to}.md`]).catch(() => {}); throw e; }
        const mv = await sh(MOVE, [f.path, to], 60000);
        if (mv.code !== 0) throw new Error((mv.stderr || "could not move the file").trim().split("\n").pop());
        this.dropped = this.dropped.filter((p) => p !== f.path);
        this.files = this.files.filter((x) => x.path !== f.path);
        const task = this.agent ? TASKS[mode] : null;
        if (task) localTab({ name: task.tab, folder: dest, argv: this.agent.run, task: task.ask(name) });
        this.note = { ok: true, text: `Filed in ${base(dest)}/transcripts/${name}.md` + (task ? ` · ${this.agent.name} is writing ${task.out(name)}` : "") };
      } catch (e) { this.note = { ok: false, text: String(e?.message ?? e).slice(0, 160) }; }
      this.busy = null;
      if (this.again) this.refresh(cx);
      cx.notify();
    });
  }

  button(t, id, label, primary, enabled, action) {
    return div().id(id).px(10).h(26).flex().flex_none().items_center().justify_center().rounded(6).text_size(11.5).font_family(HEAD).font_semibold()
      .when(!enabled, (el) => el.border(1).border_color(t.border).text_color(t.dim))
      .when(enabled && primary, (el) => el.bg(t.solid).text_color(t.solid_foreground).hover((s) => s.opacity(0.88)).on_click(action))
      .when(enabled && !primary, (el) => el.border(1).border_color(t.border).text_color(t.foreground).hover((s) => s.border_color(t.accent)).on_click(action))
      .child(label);
  }

  startNaming(cx) {
    this.choosing = false;
    this.naming = true;
    this.name = "";
    this.input = InputState.new({ value: "" });
    this.input.on("change", (_e, cx) => { this.name = this.input.value(); cx.notify(); });
    this.input.on("submit", (_e, cx) => this.create(cx));
    this.input.focus();
    cx.notify();
  }

  // Un projet = un dossier sous ~/projets + un space Herdr ouvert dessus.
  create(cx) {
    const name = this.name.trim();
    if (!name || this.busy) return;
    this.busy = "creating";
    this.note = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await sh(MKPROJ, [this.root, slug(name)]);
        const path = r.stdout.trim();
        if (r.code !== 0 || !path) throw new Error((r.stderr || "could not create it").trim().split("\n").pop());
        run("space.new", { name, folder: path, machine: "" });
        this.picked = path;
        this.last = path;
        try { localStorage.setItem("dest", path); } catch (_e) { /* non mémorisé */ }
        this.naming = false;
        this.note = { ok: true, text: `Project created: ${path.replace(home(), "~")}, open in a new space.` };
      } catch (e) { this.note = { ok: false, text: String(e?.message ?? e).slice(0, 160) }; }
      this.busy = null;
      this.refresh(cx);
    });
  }

  destination(t) {
    const d = this.dest();
    if (this.naming) {
      return [v_flex().gap(6)
        .child(div().text_size(10).font_family(MONO).text_color(t.dim).child("NEW PROJECT"))
        .child(Input.new(this.input).h(30).px(10).rounded(6).border(1).border_color(t.accent).bg(t.background).text_size(12.5).text_color(t.foreground))
        .child(div().text_size(10.5).text_color(t.dim).truncate().child(this.name.trim() ? `${(this.root ?? "").replace(home(), "~")}/${slug(this.name)}` : "Name of the project, then Enter."))
        .child(h_flex().gap(6)
          .child(this.button(t, "fg-tr-create", "Create", true, Boolean(this.name.trim()) && !this.busy, (_e, cx) => this.create(cx)))
          .child(this.button(t, "fg-tr-cancel", "Cancel", false, true, (_e, cx) => { this.naming = false; cx.notify(); })))];
    }
    const row = h_flex().id("fg-tr-dest").gap(6).items_center().px(10).h(30).rounded(6).border(1).border_color(this.choosing ? t.accent : t.border)
      .hover((s) => s.border_color(t.accent))
      .on_click((_e, cx) => { this.choosing = !this.choosing; cx.notify(); })
      .child(div().flex_none().text_size(10).font_family(MONO).text_color(t.dim).child("TO"))
      .child(div().flex_1().min_w(0).text_size(12.5).font_family(HEAD).font_semibold().truncate().text_color(d ? t.foreground : t.muted).child(d ? base(d) : "no project"))
      .when(Boolean(d) && d === this.detected && !this.picked, (el) => el.child(div().flex_none().text_size(10).font_family(MONO).text_color(t.dim).child("active space")))
      .child(div().flex_none().text_size(10).text_color(t.dim).child(this.choosing ? "▴" : "▾"));
    if (!this.choosing) return [row];
    const item = (id, label, action, strong) => div().id(id).px(10).h(26).flex().items_center().rounded(6).text_size(12).truncate()
      .text_color(strong ? t.accent : t.foreground).hover((s) => s.bg(t.surface)).on_click(action).child(label);
    return [row, v_flex().gap(1)
      .children(this.projects.map((p, i) => item(`fg-tr-p${i}`, base(p), (_e, cx) => this.choose(cx, p), false)))
      .child(item("fg-tr-new", "New project…", (_e, cx) => this.startNaming(cx), true))
      .child(item("fg-tr-other", "Other folder…", (_e, cx) => this.choose(cx, null), false))];
  }

  file(t, f, i, ready) {
    return v_flex().id(`fg-tr-f${i}`).px(10).py(8).gap(6).rounded(6).border(1).border_color(t.border).bg(t.surface)
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().min_w(0).text_size(12.5).font_family(HEAD).font_semibold().truncate().child(f.name.replace(/\.vtt$/i, "")))
        .child(div().flex_none().text_size(10).font_family(MONO).text_color(t.dim).child([f.length, when(f.mtime).slice(0, 5)].filter(Boolean).join(" · "))))
      .child(h_flex().gap(6).items_center()
        .child(this.button(t, `fg-tr-k${i}`, "File", false, ready, (_e, cx) => this.take(cx, f, null)))
        .when(Boolean(this.agent), (el) => el
          .child(this.button(t, `fg-tr-a${i}`, "Actions", false, ready, (_e, cx) => this.take(cx, f, "actions")))
          .child(this.button(t, `fg-tr-s${i}`, "Minutes", i === 0, ready, (_e, cx) => this.take(cx, f, "resume")))));
  }

  render() {
    const t = theme();
    const text = (c, v) => div().text_size(11.5).text_color(c).child(v);
    const ready = Boolean(this.dest()) && this.inGit === false && !this.busy;
    const shown = this.files.slice(0, MAX);
    return v_flex().id("fg-tr-root").size_full().bg(t.chrome).text_color(t.foreground)
      .on_drop((e, cx) => {
        const add = (e.paths ?? []).filter((p) => /\.vtt$/i.test(p) && !this.dropped.includes(p));
        if (!add.length) { this.note = { ok: false, text: "Only .vtt files can be dropped here." }; cx.notify(); return; }
        this.dropped.push(...add);
        this.refresh(cx);
      })
      .child(h_flex().id("fg-tr-head").h(38).px(14).gap(8).flex_none().items_center()
        .on_click((_e, cx) => { this.findAgent(cx); this.refresh(cx); })
        .child(div().text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent).child("TRANSCRIPTS"))
        .when(this.files.length > 0, (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(`${this.files.length} waiting`)))
        .children(this.up.render(t))
        .child(div().flex_1())
        .when(Boolean(this.busy), (el) => el.child(h_flex().gap(6).text_size(10.5).font_family(MONO).text_color(t.dim).child(this.busy).child(div().frames(SPIN, 90)))))
      .child(v_flex().id("fg-tr-body").flex_1().min_h(0).px(14).pb(12).gap(8).overflow_y_scrollbar()
        .children(this.destination(t))
        .when(this.inGit, (el) => el.child(text(t.ansi1, "This folder is a git repository: transcripts are never filed there. Choose a project in the list, or create one with “New project…”.")))
        .when(Boolean(this.unsure), (el) => el.child(text(t.ansi1, "Could not check whether this folder is inside a git repository, so nothing is filed there. Click the header to try again.")))
        .when(Boolean(this.note), (el) => el.child(text(this.note?.ok ? t.muted : t.ansi1, this.note?.text ?? "")))
        .when(!this.files.length && !this.busy, (el) => el.child(text(t.dim, `No .vtt in ${base(this.inbox ?? "")}. In Teams: meeting Recap, Transcript, Download (.vtt). Or drop a file here.`)))
        .children(shown.map((f, i) => this.file(t, f, i, ready)))
        .when(this.files.length > MAX, (el) => el.child(text(t.dim, `… and ${this.files.length - MAX} older.`)))
        .when(this.files.length > 0, (el) => el.child(text(t.dim, "Client meeting? Check that you may take its transcript out of Teams."))));
  }
}
