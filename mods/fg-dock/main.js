// Bandeau sous l'en-tête de la colonne de droite : une pastille par tuile, clic = afficher / masquer la tuile.
// L'état vit dans le layout (clics enregistrés par Herdr) : il survit au redémarrage.
// Props : `blocks` = [{ id, label, tip? }], les blocs du layout que ce pied pilote.
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, layout, run, props as liveProps } from "herdr";

const MONO = "Roboto Mono";

// Cherche un nœud du layout par id.
const find = (node, id) => {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) { const hit = find(child, id); if (hit) return hit; }
  return null;
};

export default class FgDock extends View {
  chip(t, tree, b) {
    const node = find(tree, b.id);
    const shown = Boolean(node) && node.hidden !== true;
    return h_flex().id(`fg-dock-${b.id}`).flex_none().px(6).h(20).gap(4).items_center().rounded(10)
      .border(1).border_color(shown ? t.accent : t.border)
      .text_size(9.5).font_family(MONO).text_color(shown ? t.foreground : t.dim)
      .hover((s) => s.bg(t.surface))
      .tooltip(`${shown ? "Masquer" : "Afficher"} ${b.tip ?? b.label}`)
      .on_click((_e, cx) => { run("layout.toggle", { id: b.id }); cx.notify(); })
      .child(div().size(5).rounded(3).flex_none().bg(shown ? t.accent : t.border))
      .child(b.label);
  }

  render() {
    const t = theme();
    const tree = layout();
    // Les props sont lues ici : un changement de la liste dans le layout se voit sans relancer le mod.
    const blocks = liveProps()?.blocks ?? [];
    return h_flex().id("fg-dock").size_full().px(10).gap(4).items_center().bg(t.chrome).overflow_x_hidden()
      .children(blocks.map((b) => this.chip(t, tree, b)));
  }
}
