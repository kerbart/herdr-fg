// En-tête de marque : le logo SDLC Forge (variante claire ou sombre selon le thème affiché).
// Une pastille « update » y signale une nouvelle version du layout (sdlc-forge.com/herdr/version) — ou de cette tuile
// quand elle a été installée seule (sdlc-forge.com/brand/install.sh).
import { View, div, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, checking } from "herdr";
import { updateChip, tileVersion, tileCommand, layoutVersion } from "./update-chip.js";

// Fond sombre ? (luminance du « chrome » du thème affiché)
const dark = (hex) => { const n = parseInt(String(hex ?? "").slice(1, 7), 16); return Number.isNaN(n) ? true : (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 128; };

export default class FgBrand extends View {
  init(_props, cx) {
    this.layout = updateChip({ tool: "herdr", label: "SDLC Forge layout", installed: layoutVersion, command: "sdlc-forge update herdr" });
    this.tile = updateChip({ tool: "brand", installed: () => tileVersion("fg-brand"), command: () => tileCommand("brand", "sdlc-forge update brand") });
    if (checking()) return;
    this.layout.poll(cx);
    this.tile.poll(cx);
  }

  render() {
    const t = theme();
    const logo = dark(t.chrome) ? "mods/fg-brand/logo-dark.png" : "mods/fg-brand/logo-light.png";
    // The layout's chip covers this tile when it came with the layout; its own chip only when installed on its own.
    const chips = this.layout.visible ? this.layout.render(t) : this.tile.command === "sdlc-forge update brand" ? this.tile.render(t) : [];
    return h_flex().size_full().px(14).gap(8).items_center().bg(t.chrome)
      .child(image(logo).w(119).h(20).flex_none())
      .children(chips)
      .child(div().flex_1())
      .child(div().text_size(9.5).font_family("Roboto Mono").text_color(t.dim).child("THE SDLC TOOLBOX"));
  }
}
