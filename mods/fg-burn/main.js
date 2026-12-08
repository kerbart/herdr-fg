// Tuile « Burn » : l'énergie et le CO₂ estimés des agents de ce poste, sur 24 h ou 7 jours.
// Les tokens viennent de probe.mjs (lecture seule des relevés locaux de Claude Code, Codex, OpenCode).
// Estimation, pas une mesure : coefficients par millier de tokens, surchargeables dans les props du bloc :
//   { "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350, "l_per_kwh": 1.8 }
// Quatre vues qui défilent seules (toutes les 8 s ; clic sur le nom de la vue pour passer à la suivante) :
// énergie par agent, eau par agent, CO₂e et équivalents, répartition par type de token.
// Ordres de grandeur publics (Epoch AI, EcoLogits) : la génération coûte ~10× la lecture, le cache ~20× moins encore.
import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, theme, checking, agents } from "herdr";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const HEAD = "Lexend Deca";
const MONO = "Roboto Mono";
const PHONE_WH = 15;     // une charge complète de smartphone
const CAR_G_KM = 190;    // voiture thermique moyenne, gCO₂e par km
const LED_W = 10;        // ampoule LED
const VIEWS = ["énergie", "eau", "CO₂e", "répartition"];
const RUN = 'PATH="$HOME/.local/bin:$HOME/.local/share/node/bin:$HOME/.opencode/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$1"';

const kilo = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : String(Math.round(n));
const wh = (n) => n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} kWh` : `${Math.round(n)} Wh`;
const grams = (n) => n >= 1000 ? `${(n / 1000).toFixed(1)} kg` : `${Math.round(n)} g`;

export default class FgBurn extends View {
  init(props, cx) {
    this.k = { wh_out: 1.0, wh_in: 0.1, wh_cache: 0.005, g_per_kwh: 350, l_per_kwh: 1.8, ...(props ?? {}) };
    this.view = 0;
    this.data = null;
    this.week = true;
    this.busy = false;
    this.error = null;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(600000, (cx) => this.refresh(cx));
    this.was = new Map();   // adresse d'agent → dernier statut vu
    cx.timer.every(8000, (cx) => { this.view = (this.view + 1) % VIEWS.length; this.watch(cx); cx.notify(); });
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
    const co2 = total * this.k.g_per_kwh / 1000;
    const out = [];
    if (!rows.length) out.push(text(t.muted, this.week ? "Aucune activité d'agent relevée sur 7 jours." : "Aucune activité d'agent aujourd'hui."));
    else out.push(...this.screen(t, rows, total, co2));
    for (const n of this.data.notes ?? []) out.push(div().text_size(10.5).text_color(t.dim).child(n));
    return out;
  }

  // Une ligne « nom + valeur » et sa barre.
  line(t, id, name, value, share, tip) {
    return v_flex().gap(3).id(id).when(Boolean(tip), (el) => el.tooltip(tip))
      .child(h_flex().gap(6).text_size(11.5)
        .child(div().flex_1().min_w(0).truncate().child(name))
        .child(div().flex_none().font_family(MONO).text_color(t.muted).child(value)))
      .child(div().h(3).w_full().rounded(2).bg(t.surface)
        .child(div().h_full().rounded(2).bg(t.accent).w(`${Math.max(2, share * 100)}%`)));
  }

  big(t, value, unit, side) {
    return h_flex().gap(10).items_end()
      .child(div().text_size(20).font_family(HEAD).font_semibold().child(value))
      .child(div().pb(3).text_size(12).text_color(t.muted).child(unit))
      .child(div().flex_1())
      .child(div().pb(3).text_size(10.5).font_family(MONO).text_color(t.dim).child(side));
  }

  screen(t, rows, total, co2) {
    const liters = total / 1000 * this.k.l_per_kwh;
    const dim = (v) => div().text_size(10.5).font_family(MONO).text_color(t.dim).child(v);
    switch (this.view) {
      case 1: return [this.big(t, liters >= 10 ? `${Math.round(liters)} L` : `${liters.toFixed(1)} L`, "d'eau", `≈ ${Math.max(1, Math.round(liters / 0.5))} × 50 cl`),
        ...rows.map((x) => this.line(t, `burn-w-${x.a.id}`, x.a.name, `${(x.e / 1000 * this.k.l_per_kwh).toFixed(1)} L`, total ? x.e / total : 0)),
        dim(`${this.k.l_per_kwh} L / kWh : refroidissement + production d'électricité`)];
      case 2: return [this.big(t, grams(co2), "CO₂e", ""),
        dim(`🚗 ≈ ${(co2 / CAR_G_KM).toFixed(1)} km en voiture essence`),
        dim(`📱 ≈ ${Math.max(1, Math.round(total / PHONE_WH))} charges de téléphone`),
        dim(`💡 ≈ ${Math.round(total / LED_W)} h d'ampoule LED ${LED_W} W`),
        dim(`${this.k.g_per_kwh} g CO₂e / kWh, réglable`)];
      case 3: {
        const sum = (f) => rows.reduce((s, x) => s + x.u[f], 0);
        const parts = [["Générés", sum("out"), this.k.wh_out], ["Lus", sum("in"), this.k.wh_in], ["En cache", sum("cache"), this.k.wh_cache]]
          .map(([n, tok, k]) => ({ n, tok, e: tok * k / 1000 }));
        return [this.big(t, wh(total), "par type de token", ""),
          ...parts.map((p, i) => this.line(t, `burn-p-${i}`, `${p.n} · ${kilo(p.tok)} tok`, wh(p.e), total ? p.e / total : 0))];
      }
      default: return [this.big(t, wh(total), `${grams(co2)} CO₂e`, `≈ ${Math.max(1, Math.round(total / PHONE_WH))} 📱`),
        ...rows.map((x) => this.line(t, `burn-${x.a.id}`, x.a.name, wh(x.e), total ? x.e / total : 0,
          `${kilo(x.u.out)} générés · ${kilo(x.u.in)} lus · ${kilo(x.u.cache)} en cache`))];
    }
  }

  render() {
    const t = theme();
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("fg-burn-head").h(38).px(14).gap(8).flex_none().items_center()
        .child(image("mods/fg-burn/icon.png").w(16).h(16).flex_none())
        .child(div().id("burn-title").text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent)
          .tooltip(`Estimation : ${this.k.wh_out} Wh / 1 000 tokens générés, ${this.k.wh_in} lus, ${this.k.wh_cache} en cache ; ${this.k.g_per_kwh} gCO₂e / kWh. Clic : relever.`)
          .on_click((_e, cx) => this.refresh(cx)).child("BURN"))
        .child(div().id("burn-view").text_size(10.5).font_family(MONO).text_color(t.dim)
          .tooltip("Vue suivante").on_click((_e, cx) => { this.view = (this.view + 1) % VIEWS.length; cx.notify(); })
          .child(`· ${VIEWS[this.view]}`))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(div().frames(SPIN, 90))))
        .child(div().id("burn-period").px(8).h(22).flex().items_center().rounded(6).text_size(10.5).font_family(MONO).text_color(t.muted)
          .hover((s) => s.bg(t.surface)).on_click((_e, cx) => { this.week = !this.week; cx.notify(); })
          .child(this.week ? "7 j" : "24 h")))
      .child(v_flex().id("fg-burn-body").flex_1().min_h(0).px(14).pb(12).gap(8).overflow_y_scrollbar().children(this.body(t)));
  }
}

function r_msg(e) { return String(e?.message ?? e).slice(0, 120); }
