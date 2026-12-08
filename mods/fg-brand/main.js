// En-tête de marque : le logo SDLC Forge (variante claire ou sombre selon le thème affiché).
import { View, div, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme } from "herdr";

// Fond sombre ? (luminance du « chrome » du thème affiché)
const dark = (hex) => { const n = parseInt(String(hex ?? "").slice(1, 7), 16); return Number.isNaN(n) ? true : (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 128; };

export default class FgBrand extends View {
  render() {
    const t = theme();
    const logo = dark(t.chrome) ? "mods/fg-brand/logo-dark.png" : "mods/fg-brand/logo-light.png";
    return h_flex().size_full().px(14).items_center().bg(t.chrome)
      .child(image(logo).w(119).h(20).flex_none())
      .child(div().flex_1())
      .child(div().text_size(9.5).font_family("Roboto Mono").text_color(t.dim).child("THE SDLC TOOLBOX"));
  }
}
