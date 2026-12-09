#!/usr/bin/env node
// fg-transcripts sans Herdr : classe les transcriptions Teams (.vtt) dans un dossier projet, et donne à
// n'importe quel harness la consigne du compte rendu ou de la liste d'actions. Tout reste local.
//   node transcripts.mjs list [dossier]                 .vtt en attente (défaut : ~/Downloads)
//   node transcripts.mjs import <fichier.vtt> <projet>  → projet/transcripts/AAAA-MM-JJ-nom.vtt + .md, projet/notes/
//   node transcripts.mjs prompt resume|actions <nom>    la consigne, à lancer depuis le dossier projet
//   node transcripts.mjs --version · node transcripts.mjs update
// Même conversion et mêmes consignes que la tuile.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, renameSync, copyFileSync, unlinkSync, existsSync } from "node:fs";
import { join, basename, resolve } from "node:path";
import { homedir } from "node:os";
// Shared helpers (copied next to this script by build.sh; ../../lib in the source tree).
const sf = await import(new URL("./ui.mjs", import.meta.url)).catch(() => import(new URL("../../lib/ui.mjs", import.meta.url)));
const VERSION = sf.packageVersion(new URL("./", import.meta.url));

const two = (n) => String(n).padStart(2, "0");
const day = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
function slug(name) {
  let s = name.replace(/\.vtt$/i, "").replace(/\s*\(\d+\)$/, "");
  try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch { /* tel quel */ }
  return s.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "reunion";
}
// WebVTT -> markdown : un paragraphe par prise de parole, les répliques consécutives d'une même personne réunies.
function vttToMarkdown(vtt, title, date) {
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
  const body = turns.map((t) => `**${t.who ?? "Intervenant inconnu"}** (${t.start}) : ${t.text}`).join("\n\n");
  return { turns: turns.length, text: `# ${title}\n\nTranscription Teams du ${date}.\n\n${body}\n` };
}
const RULES = "N'écris que ce que la transcription dit : ce qui manque (une échéance, un responsable) est marqué « non précisé ». " +
  "Garde les noms tels qu'ils apparaissent. Ne modifie aucun autre fichier.";
const TASKS = {
  resume: (n) => `Lis transcripts/${n}.md, la transcription d'une réunion Teams. Écris notes/${n}.md avec : un résumé en cinq lignes au plus, les décisions prises, les actions (qui, quoi, pour quand), les questions restées ouvertes. ${RULES}`,
  actions: (n) => `Lis transcripts/${n}.md, la transcription d'une réunion Teams. Écris notes/${n}-actions.md : la liste des actions décidées, une ligne par action (qui, quoi, pour quand), avec l'horodatage du passage qui la fonde. ${RULES}`,
};
const die = (m) => { console.error(m); process.exit(1); };
const [cmd, a, b] = process.argv.slice(2);
if (cmd === "update") sf.selfUpdate("transcripts", process.argv.slice(3));
if (cmd === "--version" || cmd === "-v") { console.log(`fg-transcripts ${VERSION}`); process.exit(0); }
if (cmd && cmd !== "-h" && cmd !== "--help") sf.updateNotice("transcripts", VERSION, "fg-transcripts");

if (cmd === "list") {
  const dir = resolve(a ?? join(homedir(), "Downloads"));
  let fs = []; try { fs = readdirSync(dir).filter((f) => /\.vtt$/i.test(f)); } catch { die(`Dossier illisible : ${dir}`); }
  for (const f of fs) { const p = join(dir, f); console.log(`${day(statSync(p).mtimeMs)}\t${p}`); }
  if (!fs.length) console.error(`Aucune transcription .vtt dans ${dir}`);
} else if (cmd === "import" && a && b) {
  const src = resolve(a), proj = resolve(b);
  const vtt = readFileSync(src, "utf8"), date = day(statSync(src).mtimeMs);
  const md = vttToMarkdown(vtt, basename(src).replace(/\.vtt$/i, ""), date);
  if (!md.turns) die("Aucune réplique trouvée : est-ce bien une transcription ?");
  mkdirSync(join(proj, "transcripts"), { recursive: true }); mkdirSync(join(proj, "notes"), { recursive: true });
  let name = `${date}-${slug(basename(src))}`, n = 1;
  const free = (x) => !existsSync(join(proj, "transcripts", `${x}.vtt`)) && !existsSync(join(proj, "transcripts", `${x}.md`));
  while (!free(n === 1 ? name : `${name}-${n}`)) n++;
  if (n > 1) name = `${name}-${n}`;
  const dst = join(proj, "transcripts", `${name}.vtt`);
  try { renameSync(src, dst); } catch { copyFileSync(src, dst); unlinkSync(src); }   // autre disque
  writeFileSync(join(proj, "transcripts", `${name}.md`), md.text);
  console.log(name);
  console.error(`Classé : ${proj}/transcripts/${name}.md (${md.turns} prises de parole)`);
} else if (cmd === "prompt" && TASKS[a] && b) {
  console.log(TASKS[a](b));
} else {
  console.log("fg-transcripts list [folder]                     .vtt files waiting (default ~/Downloads)\nfg-transcripts import <file.vtt> <project>      → project/transcripts/YYYY-MM-DD-name.vtt + .md\nfg-transcripts prompt resume|actions <name>     the instruction for your agent (run it in the project)\nfg-transcripts --version · fg-transcripts update");
  process.exit(cmd === "-h" || cmd === "--help" ? 0 : 1);
}
