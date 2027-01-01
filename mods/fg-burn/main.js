// Tuile « Burn » : l'énergie et le CO₂ estimés des agents de ce poste, sur 24 h ou 7 jours.
// Les tokens viennent de probe.mjs (lecture seule des relevés locaux de Claude Code, Codex, OpenCode, Copilot, Grok, agy).
// Estimation, pas une mesure : coefficients par millier de tokens, surchargeables dans les props du bloc :
//   { "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }
// Et { "transparent": true } : pas de fond, l'image ou la couleur du layout se voit derrière la tuile.
// D'un coup d'œil : énergie, CO₂e et eau toujours affichés ; un équivalent concret (téléphone, voiture, ampoule)
// qui change toutes les 8 s (clic : le suivant) ; la part de chaque agent sur une barre partagée.
// Ordres de grandeur publics (Epoch AI, EcoLogits) : la génération coûte ~10× la lecture, le cache ~20× moins encore.
import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, theme, checking, agents, props } from "herdr";
import { updateChip, tileVersion, tileCommand } from "./update-chip.js";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const HEAD = "Lexend Deca";
const MONO = "Roboto Mono";
const PHONE_WH = 15;     // une charge complète de smartphone
const CAR_G_KM = 190;    // voiture thermique moyenne, gCO₂e par km
const LED_W = 10;        // ampoule LED
const RUN = 'PATH="$HOME/.local/bin:$HOME/.local/share/node/bin:$HOME/.opencode/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$1"';

const kilo = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : String(Math.round(n));
const fr = (n, d = 1) => n.toFixed(d).replace(".", ",").replace(/,0+$/, "");
// Petites valeurs lisibles : jamais « 0 g » ni « 0.0 km » quand il s'est passé quelque chose.
const wh = (n) => n >= 1000 ? `${fr(n / 1000, n >= 10000 ? 0 : 1)} kWh` : n >= 10 ? `${Math.round(n)} Wh` : `${fr(n)} Wh`;
const grams = (n) => n >= 1000 ? `${fr(n / 1000)} kg` : n >= 10 ? `${Math.round(n)} g` : n >= 0.1 ? `${fr(n)} g` : `${Math.max(1, Math.round(n * 1000))} mg`;
const liters_fmt = (l) => l >= 10 ? `${Math.round(l)} L` : l >= 1 ? `${fr(l)} L` : l >= 0.01 ? `${Math.round(l * 100)} cl` : `${Math.max(1, Math.round(l * 1000))} ml`;
const dist = (km) => km >= 10 ? `${Math.round(km)} km` : km >= 1 ? `${fr(km)} km` : `${Math.max(1, Math.round(km * 1000))} m`;
const duration = (h) => h >= 10 ? `${Math.round(h)} h` : h >= 1 ? `${fr(h)} h` : h * 60 >= 1 ? `${Math.round(h * 60)} min` : `${Math.max(1, Math.round(h * 3600))} s`;
const charge = (n) => n >= 2 ? `${Math.round(n)} charges de téléphone` : n >= 1 ? `${fr(n)} charge de téléphone` : `${Math.max(1, Math.round(n * 100))} % d'une charge de téléphone`;

export default class FgBurn extends View {
  init(_props, cx) {
    this.k = { wh_out: 1.0, wh_in: 0.1, wh_cache: 0.005, g_per_kwh: 350, l_per_kwh: 1.8, ...(props() ?? {}) };
    this.view = 0;
    this.data = null;
    this.week = true;
    this.busy = false;
    this.error = null;
    this.up = updateChip({ tool: "burn", installed: () => tileVersion("fg-burn"), command: () => tileCommand("burn", "fg-burn update") });
    if (checking()) return;
    this.up.poll(cx);
    this.refresh(cx);
    cx.timer.every(600000, (cx) => this.refresh(cx));
    this.was = new Map();   // adresse d'agent → dernier statut vu
    cx.timer.every(8000, (cx) => { this.view++; this.watch(cx); cx.notify(); });
  }

  // Un agent qui finit de travailler (working → idle/done/blocked) vient d'écrire ses relevés : on relit tout de suite,
  // sans attendre le rafraîchissement des 10 minutes (sinon la première session n'apparaît qu'au bout de 10 min).
  watch(cx) {
    let ended = false;
    const now = new Map();
    for (const a of agents()) {
      now.set(a.address, a.status);
      if (this.was.get(a.address) === "working" && a.status !== "working") ended = true;
    }
    this.was = now;
    if (ended) this.refresh(cx);
  }

  refresh(cx) {
    if (this.busy) return;
    this.busy = true; cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", RUN, "sh", `${appHome()}/mods/fg-burn/probe.mjs`], { timeout: 90000 });
        this.data = JSON.parse(r.stdout); this.error = null;
      } catch (e) { this.error = r_msg(e); }
      this.busy = false; cx.notify();
    });
  }

  energy(u) { return (u.out * this.k.wh_out + u.in * this.k.wh_in + u.cache * this.k.wh_cache) / 1000; }

  body(t) {
    const text = (c, v) => div().text_size(11.5).text_color(c).child(v);
    if (this.error) return [text(t.ansi1, this.error)];
    if (!this.data) return [text(t.dim, "Relevé en cours…")];
    const key = this.week ? "d7" : "d1";
    const rows = this.data.agents.map((a) => ({ a, u: a[key], e: this.energy(a[key]) })).filter((x) => x.e > 0).sort((x, y) => y.e - x.e);
    const total = rows.reduce((s, x) => s + x.e, 0);
    const out = [];
    if (!rows.length) out.push(text(t.muted, this.week ? "Aucune activité d'agent relevée sur 7 jours." : "Aucune activité d'agent aujourd'hui."));
    else out.push(this.kpis(t, rows, total), this.alike(t, total), this.split(t, rows, total));
    for (const n of this.data.notes ?? []) out.push(div().text_size(10.5).text_color(t.dim).child(n));
    return out;
  }

  // Les trois chiffres qu'on vient chercher, toujours à l'écran.
  kpis(t, rows, total) {
    const co2 = total * this.k.g_per_kwh / 1000;
    const liters = total / 1000 * this.k.l_per_kwh;
    const sum = (f) => rows.reduce((s, x) => s + x.u[f], 0);
    const tokens = `${kilo(sum("out"))} tokens générés · ${kilo(sum("in"))} lus · ${kilo(sum("cache"))} en cache`;
    const kpi = (id, icon, value, label, tip) => v_flex().id(id).flex_1().min_w(0).gap(2).px(8).py(6).rounded(8).bg(t.surface).tooltip(tip)
      .child(h_flex().gap(4).items_center().text_size(10).font_family(MONO).text_color(t.dim).child(icon).child(label))
      .child(div().text_size(17).font_family(HEAD).font_semibold().truncate().child(value));
    return h_flex().gap(6).w_full()
      .child(kpi("burn-kpi-wh", "⚡", wh(total), "énergie", `${tokens}\n${this.k.wh_out} Wh / 1 000 générés, ${this.k.wh_in} lus, ${this.k.wh_cache} en cache`))
      .child(kpi("burn-kpi-co2", "🌍", grams(co2), "CO₂e", `${this.k.g_per_kwh} g CO₂e par kWh (réglable : g_per_kwh)`))
      .child(kpi("burn-kpi-l", "💧", liters_fmt(liters), "eau", `${this.k.l_per_kwh} L par kWh : refroidissement et production d'électricité`));
  }

  // « C'est comme… » : un seul équivalent à la fois, qui change doucement ; clic pour le suivant.
  alike(t, total) {
    const co2 = total * this.k.g_per_kwh / 1000;
    const list = [
      ["📱", charge(total / PHONE_WH)],
      ["🚗", `${dist(co2 / CAR_G_KM)} en voiture essence`],
      ["💡", `${duration(total / LED_W)} d'ampoule LED ${LED_W} W`],
    ];
    const i = this.view % list.length;
    const [icon, label] = list[i];
    return h_flex().id("burn-alike").gap(6).items_center().px(2).text_size(11.5).text_color(t.muted)
      .tooltip("Équivalent suivant").hover((s) => s.text_color(t.foreground))
      .on_click((_e, cx) => { this.view++; cx.notify(); })
      .child(div().flex_none().child(icon))
      .child(div().flex_1().min_w(0).truncate().child(`c'est comme ${label}`))
      .child(h_flex().flex_none().gap(3).children(list.map((_, k) => div().size(4).rounded(2).bg(k === i ? t.accent : t.border))));
  }

  // Qui consomme : une barre partagée entre agents, et sa légende.
  split(t, rows, total) {
    const colors = [t.accent, t.ansi4, t.ansi2, t.ansi3, t.ansi5, t.ansi6];
    const c = (k) => colors[k % colors.length];
    return v_flex().gap(5).w_full()
      .child(h_flex().h(6).w_full().rounded(3).overflow_hidden().bg(t.surface)
        .children(rows.map((x, k) => div().h_full().bg(c(k)).w(`${Math.max(2, x.e / total * 100)}%`))))
      .child(h_flex().flex_wrap().gap_x(10).gap_y(2).text_size(10.5).font_family(MONO).text_color(t.muted)
        .children(rows.map((x, k) => h_flex().id(`burn-a-${x.a.id}`).gap(4).items_center()
          .tooltip(`${kilo(x.u.out)} générés · ${kilo(x.u.in)} lus · ${kilo(x.u.cache)} en cache`)
          .child(div().size(6).rounded(3).bg(c(k))).child(`${x.a.name} ${wh(x.e)}`))));
  }

  render() {
    const t = theme();
    const seg = (id, label, on, cx_) => div().id(id).px(7).h(20).flex().items_center().rounded(5).text_size(10.5).font_family(MONO)
      .text_color(on ? t.foreground : t.dim).when(on, (el) => el.bg(t.surface)).hover((s) => s.text_color(t.foreground))
      .on_click((_e, cx) => { if (this.week !== cx_) { this.week = cx_; cx.notify(); } }).child(label);
    return v_flex().size_full().when(this.k.transparent !== true, (el) => el.bg(t.chrome)).text_color(t.foreground)
      .child(h_flex().id("fg-burn-head").h(38).px(14).gap(8).flex_none().items_center()
        .child(image("mods/fg-burn/icon.png").w(16).h(16).flex_none())
        .child(div().id("burn-title").text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent)
          .tooltip("Énergie, CO₂e et eau estimés de tes agents (pas une mesure). Clic : relever maintenant.")
          .on_click((_e, cx) => this.refresh(cx)).child("BURN"))
        .children(this.up.render(t))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(div().frames(SPIN, 90))))
        .child(h_flex().gap(2).child(seg("burn-24h", "24 h", !this.week, false)).child(seg("burn-7j", "7 j", this.week, true))))
      .child(v_flex().id("fg-burn-body").flex_1().min_h(0).px(14).pb(12).gap(9).overflow_y_scrollbar().children(this.body(t)));
  }
}

function r_msg(e) { return String(e?.message ?? e).slice(0, 120); }
