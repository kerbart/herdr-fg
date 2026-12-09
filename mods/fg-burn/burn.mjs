#!/usr/bin/env node
// fg-burn sans Herdr : énergie, eau et CO₂e estimés des agents du poste, en texte (ou JSON avec --json).
//   node burn.mjs              aujourd'hui (24 h)
//   node burn.mjs --week       7 jours
//   node burn.mjs --json       chiffres bruts de probe.mjs + estimations
//   node burn.mjs --version · node burn.mjs update
// Coefficients (par millier de tokens, gCO₂e et litres par kWh) surchargeables par l'environnement :
//   FG_BURN='{"wh_out":1.0,"wh_in":0.1,"wh_cache":0.005,"g_per_kwh":350,"l_per_kwh":1.8}'
// Mêmes calculs que la tuile ; lecture seule, rien ne part sur le réseau.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
// Shared helpers (copied next to this script by build.sh; ../../lib in the source tree).
const sf = await import(new URL("./ui.mjs", import.meta.url)).catch(() => import(new URL("../../lib/ui.mjs", import.meta.url)));
const VERSION = sf.packageVersion(new URL("./", import.meta.url));

const k = { wh_out: 1.0, wh_in: 0.1, wh_cache: 0.005, g_per_kwh: 350, l_per_kwh: 1.8, ...JSON.parse(process.env.FG_BURN || "{}") };
if (process.argv[2] === "update") sf.selfUpdate("burn", process.argv.slice(3));
if (process.argv[2] === "--version" || process.argv[2] === "-v") { console.log(`fg-burn ${VERSION}`); process.exit(0); }
if (process.argv.some((a) => a === "-h" || a === "--help")) { console.log("fg-burn [--week] [--json]  — estimated energy, water and CO₂e of your agents (today, or 7 days)\n  FG_BURN='{\"g_per_kwh\":60}' overrides the coefficients\nfg-burn --version · fg-burn update"); process.exit(0); }
sf.updateNotice("burn", VERSION, "fg-burn");
const week = process.argv.includes("--week"), json = process.argv.includes("--json");
const data = JSON.parse(execFileSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "probe.mjs")], { encoding: "utf8", timeout: 90000 }));
const key = week ? "d7" : "d1";
const wh = (u) => (u.out * k.wh_out + u.in * k.wh_in + u.cache * k.wh_cache) / 1000;
const rows = data.agents.map((a) => ({ name: a.name, ...a[key], wh: wh(a[key]) })).filter((x) => x.wh > 0).sort((x, y) => y.wh - x.wh);
const total = rows.reduce((s, x) => s + x.wh, 0);
const est = { kwh: total / 1000, liters: total / 1000 * k.l_per_kwh, co2_g: total * k.g_per_kwh / 1000 };
if (json) { process.stdout.write(JSON.stringify({ period: key, coefficients: k, ...est, agents: rows, notes: data.notes }) + "\n"); process.exit(0); }

const n = (x, d = 1) => x.toLocaleString("fr-FR", { maximumFractionDigits: d });
const bar = (s) => "█".repeat(Math.round(s * 20)).padEnd(20, "·");
console.log(`Burn — ${week ? "7 jours" : "aujourd'hui"} (estimation)`);
if (!rows.length) console.log(week ? "Aucune activité d'agent relevée sur 7 jours." : "Aucune activité d'agent aujourd'hui.");
else {
  console.log(`  Énergie  ${n(est.kwh, 2)} kWh`);
  for (const x of rows) console.log(`    ${x.name.padEnd(12)} ${bar(x.wh / total)} ${n(x.wh / 1000, 2)} kWh`);
  console.log(`  Eau      ${n(est.liters)} L   (${k.l_per_kwh} L / kWh : refroidissement + production d'électricité)`);
  console.log(`  CO₂e     ${n(est.co2_g / 1000, 2)} kg (${k.g_per_kwh} g / kWh) ≈ ${n(est.co2_g / 190)} km en voiture essence`);
  const sum = (f) => rows.reduce((s, x) => s + x[f], 0);
  console.log(`  Tokens   ${n(sum("out") / 1e3, 0)} k générés · ${n(sum("in") / 1e3, 0)} k lus · ${n(sum("cache") / 1e3, 0)} k en cache`);
}
for (const t of data.notes ?? []) console.log(`  (${t})`);
