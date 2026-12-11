// Tuile « ctxq » : l'index ctxq du dossier projet (ou, à défaut, du dépôt) où se trouve le terminal actif.
// Dit si ctxq est installé, si le dépôt est indexé, et propose d'installer / indexer / synchroniser.
// Installer et indexer tournent en arrière-plan : la tuile montre l'avancement, aucun onglet ne s'ouvre.
// Seul le passage à la recherche par le sens (Ollama) ouvre un onglet : il est long et peut poser des questions.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, window, checking, run, focused, spaces, home, watchFolder } from "herdr";
import { updateChip, commandVersion } from "./update-chip.js";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const HEAD = "Lexend Deca";
const MONO = "Roboto Mono";
const INSTALL = "curl -fsSL https://ctxq.dev/install.sh | sh";
const PROJECT = 'd="$1"; while [ -n "$d" ] && [ "$d" != "/" ] && [ "$d" != "$HOME" ]; do if [ -d "$d/transcripts" ] || [ -d "$d/notes" ]; then printf "%s\\n" "$d"; exit 0; fi; d=$(dirname "$d"); done; exit 1';
const PAUSE = '; echo; echo "Terminé. Entrée pour fermer cet onglet."; read _';

const num = (n) => String(n ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const stamp = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(iso ?? ""); return m ? `${m[3]}/${m[2]} ${m[4]}:${m[5]}` : "jamais"; };
// « 2026-12-05T13:47:02 » (heure locale) -> « il y a 2 min »
function ago(iso) {
  const at = Date.parse(iso ?? "");
  if (Number.isNaN(at)) return null;
  const s = Math.max(0, (Date.now() - at) / 1000);
  return s < 90 ? "à l'instant" : s < 3600 ? `il y a ${Math.round(s / 60)} min` : s < 172800 ? `il y a ${Math.round(s / 3600)} h` : `il y a ${Math.round(s / 86400)} j`;
}
const AUTO = 60000; // délai minimal entre deux synchronisations automatiques
const base = (p) => (p ?? "").replace(/\/+$/, "").split("/").pop() || "/";

export default class FgCtxq extends View {
  init(_props, cx) {
    this.s = null;       // { installed, version, bin, root, isHome, index, note }
    this.key = null;
    this.busy = null;    // texte de l'opération en cours
    this.more = false;   // détails dépliés
    this.failed = null;  // dernière erreur d'une action lancée depuis la tuile
    this.dirty = false;  // des fichiers ont changé depuis la dernière synchronisation
    this.synced = 0;
    this.watched = null;
    // ctxq follows its own releases (semver): the chip compares the ctxq command, not this tile.
    this.up = updateChip({ tool: "ctxq", installed: () => commandVersion("ctxq"), command: "sdlc-forge update ctxq" });
    if (checking()) return;
    this.up.poll(cx);
    let ticks = 0;
    cx.timer.every(4000, (cx) => {
      if (window()?.visible === false) return;
      ticks += 1;
      if (this.dirty && !this.busy && this.s?.index && Date.now() - this.synced > AUTO) this.sync(cx);
      else if (this.targetKey() !== this.key || ticks % 15 === 0) this.refresh(cx);
    });
    this.refresh(cx);
  }

  target() {
    const sp = spaces().find((s) => s.active);
    return { cwd: focused()?.cwd ?? sp?.folder ?? null, machine: sp?.machine ?? null };
  }
  targetKey() { const t = this.target(); return `${t.machine ?? ""}|${t.cwd ?? ""}`; }

  refresh(cx) {
    if (this.busy) return;
    this.busy = "relevé";
    const { cwd, machine } = this.target();
    this.key = this.targetKey();
    cx.notify();
    cx.spawn(async (cx) => {
      const on = machine ?? undefined;
      const s = { installed: false, machine };
      // ctxq s'installe dans ~/.local/bin ; un ctxq déjà là peut venir de Homebrew ou de cargo, hors du PATH de Herdr.
      const extra = [`${home()}/.local/bin/ctxq`, "/opt/homebrew/bin/ctxq", "/usr/local/bin/ctxq", `${home()}/.cargo/bin/ctxq`];
      for (const bin of ["ctxq", ...(machine ? [] : extra)]) {
        try {
          const v = await exec(bin, ["--version"], { on, timeout: 8000 });
          if (v.code === 0) { s.installed = true; s.bin = bin; s.version = (v.stdout.split("\n")[0] || "").replace(/^ctxq\s*v?/, "").split(" ")[0]; break; }
        } catch (_e) { /* essai suivant */ }
      }
      if (s.installed && cwd) {
        // Dossier projet (il porte transcripts/ ou notes/) d'abord : un seul index pour le code et le corpus.
        try {
          const pr = await exec("sh", ["-c", PROJECT, "sh", cwd], { on, timeout: 8000 });
          if (pr.code === 0 && pr.stdout.trim()) { s.root = pr.stdout.trim(); s.project = true; }
        } catch (_e) { /* pas de dossier projet */ }
        if (!s.root) {
          try {
            const g = await exec("git", ["rev-parse", "--show-toplevel"], { cwd, on, timeout: 8000 });
            s.root = g.code === 0 && g.stdout.trim() ? g.stdout.trim() : cwd;
            s.repo = g.code === 0;
          } catch (_e) { s.root = cwd; s.repo = false; }
        }
        s.isHome = !machine && s.root === home();
        if (!s.isHome) {
          try {
            const r = await exec(s.bin, ["-p", s.root, "status"], { on, timeout: 20000 });
            const out = r.stdout.trim();
            if (out.startsWith("{")) s.index = JSON.parse(out);
            else s.note = /no index/.test(out + r.stderr) ? null : (out || r.stderr).trim().split("\n").pop().slice(0, 140);
          } catch (e) { s.note = String(e?.message ?? e).slice(0, 140); }
        }
      }
      this.s = s;
      this.busy = null;
      this.follow(cx, s.index && !machine ? s.root : null);
      cx.notify();
    });
  }

  // Index présent : on suit le dossier, et une modification déclenche une synchronisation (au plus une par minute).
  // La synchronisation n'écrit que dans le cache de ctxq, jamais dans le dossier suivi.
  follow(cx, root) {
    if (root === this.watched) return;
    this.watch?.cancel();
    this.watched = root;
    this.dirty = false;
    if (!root) return;
    cx.spawn(async (_cx) => {
      while (this.watched === root) {
        let paths;
        try { this.watch = watchFolder(root); paths = await this.watch; } catch (_e) { return; } // arbre trop grand : bouton manuel
        if (!paths.length) return;
        this.dirty = true;
      }
    });
  }

  sync(cx) {
    const s = this.s;
    if (this.busy || !s?.root) return;
    this.busy = "synchronisation";
    this.dirty = false;
    this.synced = Date.now();
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec(s.bin, ["-p", s.root, "sync"], { on: s.machine ?? undefined, timeout: 600000 });
        if (r.code !== 0) s.note = (r.stderr || r.stdout).trim().split("\n").pop().slice(0, 140);
      } catch (e) { s.note = String(e?.message ?? e).slice(0, 140); }
      this.busy = null;
      this.refresh(cx);
    });
  }

  // Lance une commande sans onglet : la tuile montre « en cours », puis le résultat ou la dernière ligne d'erreur.
  quiet(cx, label, cmd, args, cwd) {
    if (this.busy) return;
    this.busy = label;
    cx.notify();
    cx.spawn(async (cx) => {
      let note = null;
      try {
        const r = await exec(cmd, args, { cwd, on: this.s?.machine ?? undefined, timeout: 600000 });
        if (r.code !== 0) note = (r.stderr || r.stdout).trim().split("\n").pop().slice(0, 140);
      } catch (e) { note = String(e?.message ?? e).slice(0, 140); }
      this.busy = null;
      this.failed = note;
      this.refresh(cx);
    });
  }

  button(t, id, label, primary, action) {
    return div().id(id).px(12).h(28).flex().items_center().justify_center().rounded(6).text_size(12).font_family(HEAD).font_semibold()
      .when(primary, (el) => el.bg(t.solid).text_color(t.solid_foreground).hover((s) => s.opacity(0.88)))
      .when(!primary, (el) => el.border(1).border_color(t.border).text_color(t.foreground).hover((s) => s.border_color(t.accent)))
      .on_click(action).child(label);
  }

  body(t) {
    const s = this.s;
    const text = (c, v) => div().text_size(11.5).text_color(c).child(v);
    if (!s) return [text(t.dim, "Relevé en cours…")];
    if (!s.installed) {
      return [
        text(t.muted, "ctxq n'est pas installé. Il indexe le projet pour que les agents retrouvent le bon passage sans tout relire."),
        h_flex().gap(8).child(this.button(t, "ctxq-install", "Installer ctxq", false, (_e, cx) => this.quiet(cx, "installation", "sh", ["-c", INSTALL]))),
        ...(this.failed ? [text(t.ansi1, this.failed)] : []),
      ];
    }
    if (!s.root) return [text(t.muted, "Ouvre un terminal dans un projet ou un dépôt pour voir son index.")];
    const where = h_flex().gap(6).items_center()
      .child(div().text_size(13.5).font_family(HEAD).font_semibold().truncate().child(base(s.root)))
      .child(div().flex_none().text_size(10).font_family(MONO).text_color(t.dim).child(s.project ? "projet" : s.repo ? "dépôt" : "hors git"));
    if (s.isHome) return [where, text(t.muted, "C'est ton dossier personnel : ctxq refuse de l'indexer. Place-toi dans un projet ou un dépôt.")];
    const setup = (_e, cx) => this.quiet(cx, "indexation", s.bin, ["setup"], s.root);
    if (!s.index) {
      return [
        where,
        h_flex().gap(8).items_center()
          .child(div().flex_1().min_w(0).text_size(12).text_color(t.muted).child("Pas encore indexé."))
          .child(this.button(t, "ctxq-setup", "Indexer", false, setup)),
        ...(this.failed || s.note ? [text(t.ansi1, this.failed || s.note)] : []),
      ];
    }
    const i = s.index;
    const bad = (i.coverage?.unusable ?? 0) + (i.coverage?.quarantined?.length ?? 0);
    const state = h_flex().gap(7).items_center()
      .child(div().size(7).rounded(4).flex_none().bg(this.dirty ? t.ansi3 : t.ansi2))
      .child(div().flex_1().min_w(0).text_size(12).text_color(t.muted).truncate()
        .child(this.dirty ? "Modifications en attente de synchronisation" : `À jour · ${ago(i.last_sync) ?? "date inconnue"}`))
      .child(div().id("ctxq-more").flex_none().px(8).h(22).flex().items_center().rounded(6).text_size(12).text_color(t.muted)
        .tooltip("Détails et actions").hover((st) => st.bg(t.surface))
        .on_click((_e, cx) => { this.more = !this.more; cx.notify(); }).child("…"));
    const out = [where, state];
    if (i.upgrade?.neural) {
      out.push(v_flex().gap(6).px(10).py(8).rounded(6).bg(t.surface).border(1).border_color(t.border)
        .child(text(t.muted, "Recherche par mots-clés seulement."))
        .child(h_flex().child(this.button(t, "ctxq-neural", "Activer la recherche par le sens", false,
          () => run("tab.new", { name: "ctxq embed", folder: s.root, argv: ["sh", "-c", `"${s.bin}" setup --embed ollama` + PAUSE] })))));
    } else if (i.upgrade) out.push(text(t.ansi3, "ctxq propose une mise à niveau de l'index : lance « ctxq status » pour le détail."));
    if (this.more) {
      out.push(div().text_size(10.5).font_family(MONO).text_color(t.dim)
        .child([`${num(i.files)} fichiers`, `${num(i.chunks)} passages`, bad ? `${bad} écartés` : null].filter(Boolean).join(" · ")));
      out.push(div().text_size(10.5).font_family(MONO).text_color(t.dim).truncate().child(`embedder ${i.embedder ?? "?"} · sync ${stamp(i.last_sync)}`));
      out.push(h_flex().gap(8)
        .child(this.button(t, "ctxq-sync", "Synchroniser", false, (_e, cx) => this.sync(cx)))
        .child(this.button(t, "ctxq-setup", "Rebrancher les agents", false, setup)));
    }
    if (this.failed || s.note) out.push(text(t.ansi1, this.failed || s.note));
    return out;
  }

  render() {
    const t = theme();
    const s = this.s;
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("fg-ctxq-head").h(38).px(14).gap(8).flex_none().items_center()
        .on_click((_e, cx) => this.refresh(cx))
        .child(div().text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent).child("CTXQ"))
        .when(Boolean(s?.version), (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(`v${s.version}`)))
        .children(this.up.render(t))
        .child(div().flex_1())
        .when(Boolean(this.busy), (el) => el.child(h_flex().gap(6).text_size(10.5).font_family(MONO).text_color(t.dim).child(this.busy).child(div().frames(SPIN, 90)))))
      .child(v_flex().id("fg-ctxq-body").flex_1().min_h(0).px(14).pb(12).gap(9).overflow_y_scrollbar().children(this.body(t)));
  }
}
