// Tuile « Agents » : les agents CLI que Herdr trouve sur cette machine, en pastilles (icône et nom).
// Un clic lance l'agent : dans un nouvel onglet du space actif, ou dans un space neuf s'il n'y en a aucun.
// L'agent choisi à l'installation (~/.config/herdr-fg/agent) vient en premier, souligné.
// Clic sur l'en-tête : nouveau relevé (sinon toutes les 5 min, et Herdr le garde une minute en cache).
import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, window, checking, run, home, spaces, knownAgents, readTextFile } from "herdr";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const MONO = "Roboto Mono";
const ORDER = ["claude", "codex", "opencode", "copilot", "agy", "gemini"];

export default class FgAgents extends View {
  init(_props, cx) {
    this.list = null;
    this.chosen = null;
    this.error = null;
    this.busy = false;
    if (checking()) return;
    cx.timer.every(300000, (cx) => { if (window()?.visible !== false) this.refresh(cx); });
    cx.timer.every(2000, (cx) => { if (this.machine() !== this.on) this.refresh(cx); });   // autre machine, autres agents
    this.refresh(cx);
  }

  // Machine du space actif (null : ce poste) : c'est là que l'agent s'ouvrira.
  machine() { return (spaces() ?? []).find((s) => s.active)?.machine ?? null; }

  refresh(cx) {
    if (this.busy) return;
    this.busy = true;
    const on = this.machine();
    if (on !== this.on) this.list = null;
    this.on = on;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        this.chosen = ((await readTextFile(`${home()}/.config/herdr-fg/agent`)) ?? "").trim() || null;
      } catch (_e) { this.chosen = null; }
      try {
        this.list = await knownAgents({ on });
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e).slice(0, 160);
      }
      this.busy = false;
      if (this.machine() !== on) { this.refresh(cx); return; }
      cx.notify();
    });
  }

  // Sans space ouvert, un onglet n'a nulle part où aller : on ouvre un space dans le dossier personnel.
  start(a) {
    if (this.machine() !== this.on) return;   // liste d'une autre machine, relevé en cours
    if ((spaces() ?? []).length) run("tab.new", { name: a.name, argv: a.run, focus: true });
    else run("space.new", { name: a.name, folder: home(), machine: "", argv: a.run, focus: true });
  }

  tile(t, a) {
    const mine = a.key === this.chosen;
    const own = a.color && !/^#f{6}$/i.test(a.color) ? a.color : t.foreground;
    const icon = !a.icon ? div().size(14) : (a.tint ? svg(a.icon).text_color(own) : image(a.icon)).size(14).flex_none();
    return h_flex().id(`fg-agent-${a.key}`).h(28).px(8).gap(6).flex_none().items_center().rounded(7).bg(t.surface)
      .border(1).border_color(mine ? t.accent : t.border)
      .hover((s) => s.border_color(t.accent))
      .tooltip(`${a.name}${mine ? " (ton agent)" : ""} · clic : ouvrir dans un onglet`)
      .on_click((_e, cx) => { this.start(a); cx.notify(); })
      .child(icon)
      .child(div().text_size(11.5).font_medium().whitespace_nowrap().child(a.name));
  }

  render() {
    const t = theme();
    const rank = (a) => (a.key === this.chosen ? -1 : ORDER.includes(a.key) ? ORDER.indexOf(a.key) : ORDER.length);
    const ready = (this.list ?? []).filter((a) => a.installed).sort((a, b) => rank(a) - rank(b));
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("fg-agents-head").h(34).px(14).gap(8).flex_none().items_center()
        .tooltip("Clic : relever les agents installés")
        .on_click((_e, cx) => this.refresh(cx))
        .child(div().text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent).child("AGENTS"))
        .when(Boolean(this.list), (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(`${ready.length} sur ${this.on ?? "ce poste"}`)))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(11).text_color(t.dim).frames(SPIN, 90)))
        .when(!this.busy, (el) => el.child(div().text_size(12).text_color(t.dim).child("↻"))))
      .when(Boolean(this.error), (el) => el.child(div().mx(14).mb(6).text_size(11).text_color(t.ansi1).child(this.error)))
      .when(!this.list && !this.error, (el) => el.child(div().px(14).text_size(11.5).text_color(t.dim).child("Recherche des agents…")))
      .when(Boolean(this.list) && ready.length === 0, (el) => el.child(div().px(14).text_size(11.5).text_color(t.muted)
        .child("Aucun agent trouvé. Relance l'installation (./install.sh --force), puis clique l'en-tête.")))
      .child(h_flex().id("fg-agents-row").flex_1().min_h(0).px(14).pb(10).gap(6).flex_wrap().items_start().content_start().overflow_y_scrollbar()
        .children(ready.map((a) => this.tile(t, a))));
  }
}
