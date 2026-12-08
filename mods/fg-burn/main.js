// Tuile « Burn » : l'énergie et le CO₂ estimés des agents de ce poste, sur 24 h ou 7 jours.
// Les tokens viennent de probe.mjs (lecture seule des relevés locaux de Claude Code, Codex, OpenCode).
// Estimation, pas une mesure : coefficients par millier de tokens, surchargeables dans les props du bloc :
//   { "wh_out": 1.0, "wh_in": 0.1, "wh_cache": 0.005, "g_per_kwh": 350 }
// Ordres de grandeur publics (Epoch AI, EcoLogits) : la génération coûte ~10× la lecture, le cache ~20× moins encore.
import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, theme, checking } from "herdr";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const HEAD = "Lexend Deca";
const MONO = "Roboto Mono";
const PHONE_WH = 15;     // une charge complète de smartphone
const CAR_G_KM = 190;    // voiture thermique moyenne, gCO₂e par km
const RUN = 'PATH="$HOME/.local/bin:$HOME/.local/share/node/bin:$HOME/.opencode/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$1"';

const kilo = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : String(Math.round(n));
const wh = (n) => n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} kWh` : `${Math.round(n)} Wh`;
const grams = (n) => n >= 1000 ? `${(n / 1000).toFixed(1)} kg` : `${Math.round(n)} g`;

export default class FgBurn extends View {
  init(props, cx) {
    this.k = { wh_out: 1.0, wh_in: 0.1, wh_cache: 0.005, g_per_kwh: 350, ...(props ?? {}) };
    this.data = null;
    this.week = true;
    this.busy = false;
    this.error = null;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(600000, (cx) => this.refresh(cx));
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
    else {
      out.push(h_flex().gap(10).items_end()
        .child(div().text_size(20).font_family(HEAD).font_semibold().child(wh(total)))
        .child(div().pb(3).text_size(12).text_color(t.muted).child(`${grams(co2)} CO₂e`))
        .child(div().flex_1())
        .child(div().id("burn-eq").pb(3).text_size(10.5).font_family(MONO).text_color(t.dim)
          .tooltip(`≈ ${(co2 / CAR_G_KM).toFixed(1)} km en voiture thermique`)
          .child(`≈ ${Math.max(1, Math.round(total / PHONE_WH))} 📱`)));
      for (const x of rows) {
        const share = total ? x.e / total : 0;
        out.push(v_flex().gap(3).id(`burn-${x.a.id}`)
          .tooltip(`${kilo(x.u.out)} générés · ${kilo(x.u.in)} lus · ${kilo(x.u.cache)} en cache`)
          .child(h_flex().gap(6).text_size(11.5)
            .child(div().flex_1().min_w(0).truncate().child(x.a.name))
            .child(div().flex_none().font_family(MONO).text_color(t.muted).child(wh(x.e))))
          .child(div().h(3).w_full().rounded(2).bg(t.surface)
            .child(div().h_full().rounded(2).bg(t.accent).w(`${Math.max(2, share * 100)}%`))));
      }
    }
    for (const n of this.data.notes ?? []) out.push(div().text_size(10.5).text_color(t.dim).child(n));
    return out;
  }

  render() {
    const t = theme();
    return v_flex().size_full().bg(t.chrome).text_color(t.foreground)
      .child(h_flex().id("fg-burn-head").h(38).px(14).gap(8).flex_none().items_center()
        .child(image("mods/fg-burn/icon.png").w(16).h(16).flex_none())
        .child(div().id("burn-title").text_size(10.5).font_family(MONO).font_semibold().text_color(t.accent)
          .tooltip(`Estimation : ${this.k.wh_out} Wh / 1 000 tokens générés, ${this.k.wh_in} lus, ${this.k.wh_cache} en cache ; ${this.k.g_per_kwh} gCO₂e / kWh. Clic : relever.`)
          .on_click((_e, cx) => this.refresh(cx)).child("BURN"))
        .child(div().flex_1())
        .when(this.busy, (el) => el.child(div().text_size(10.5).font_family(MONO).text_color(t.dim).child(div().frames(SPIN, 90))))
        .child(div().id("burn-period").px(8).h(22).flex().items_center().rounded(6).text_size(10.5).font_family(MONO).text_color(t.muted)
          .hover((s) => s.bg(t.surface)).on_click((_e, cx) => { this.week = !this.week; cx.notify(); })
          .child(this.week ? "7 j" : "24 h")))
      .child(v_flex().id("fg-burn-body").flex_1().min_h(0).px(14).pb(12).gap(8).overflow_y_scrollbar().children(this.body(t)));
  }
}

function r_msg(e) { return String(e?.message ?? e).slice(0, 120); }
