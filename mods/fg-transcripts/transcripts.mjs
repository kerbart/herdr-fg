#!/usr/bin/env node
// fg-transcripts sans Herdr : classe les transcriptions Teams (.vtt) dans un dossier projet, et donne à
// n'importe quel harness la consigne du compte rendu ou de la liste d'actions. Tout reste local.
//   node transcripts.mjs list [dossier]                 .vtt en attente (défaut : ~/Downloads)
//   node transcripts.mjs import <fichier.vtt> <projet>  → projet/transcripts/AAAA-MM-JJ-nom.vtt + .md, projet/notes/
//   node transcripts.mjs prompt resume|actions <nom>    la consigne, à lancer depuis le dossier projet
//   node transcripts.mjs --version · node transcripts.mjs update
// Même conversion et mêmes consignes que la tuile.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, renameSync, copyFileSync, unlinkSync, existsSync, realpathSync } from "node:fs";
import { join, basename, dirname, resolve } from "node:path";
import { homedir } from "node:os";
// Shared helpers (copied next to this script by build.sh; ../../lib in the source tree).
const sf = await import(new URL("./ui.mjs", import.meta.url)).catch(() => import(new URL("../../lib/ui.mjs", import.meta.url)));
const VERSION = sf.packageVersion(new URL("./", import.meta.url));

const two = (n) => String(n).padStart(2, "0");
const day = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
function slug(name) {
  let s = name.replace(/\.vtt$/i, "").replace(/\s*\(\d+\)$/, "");
  try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch { /* tel quel */ }
  return s.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "meeting";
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
  const body = turns.map((t) => `**${t.who ?? "Unknown speaker"}** (${t.start}): ${t.text}`).join("\n\n");
  return { turns: turns.length, text: `# ${title}\n\nTeams transcript, ${date}.\n\n${body}\n` };
}
const RULES = "Write in the language of the meeting. Only write what the transcript says: mark what is missing (a due date, an owner) as “not stated”, in that language. " +
  "Keep the names as they appear. Change no other file.";
const TASKS = {
  resume: (n) => `Read transcripts/${n}.md, the transcript of a Teams meeting. Write notes/${n}.md with: a summary of five lines at most, the decisions made, the actions (who, what, by when), the questions left open. ${RULES}`,
  actions: (n) => `Read transcripts/${n}.md, the transcript of a Teams meeting. Write notes/${n}-actions.md: the list of actions decided, one line each (who, what, by when), with the timestamp of the passage it comes from. ${RULES}`,
};
TASKS.minutes = TASKS.resume;   // « resume » : l'ancien nom, toujours accepté
const die = (m) => { console.error(m); process.exit(1); };
const args = process.argv.slice(2), ALLOW = args.includes("--allow-git");
const [cmd, a, b] = args.filter((x) => x !== "--allow-git");
// Comme la tuile : pas de transcription dans un dépôt git (elle partirait avec un commit). Liens suivis.
function inGit(dir) {
  for (let d = realpathSync(dir); ; d = dirname(d)) { if (existsSync(join(d, ".git"))) return true; if (d === dirname(d)) return false; }
}
if (cmd === "update") sf.selfUpdate("transcripts", process.argv.slice(3));
if (cmd === "--version" || cmd === "-v") { console.log(`fg-transcripts ${VERSION}`); process.exit(0); }
if (cmd && cmd !== "-h" && cmd !== "--help") sf.updateNotice("transcripts", VERSION, "fg-transcripts");

if (cmd === "list") {
  const dir = resolve(a ?? join(homedir(), "Downloads"));
  let fs = []; try { fs = readdirSync(dir).filter((f) => /\.vtt$/i.test(f)); } catch { die(`Cannot read this folder: ${dir}`); }
  for (const f of fs) { const p = join(dir, f); console.log(`${day(statSync(p).mtimeMs)}\t${p}`); }
  if (!fs.length) console.error(`No .vtt transcript in ${dir}`);
} else if (cmd === "import" && a && b) {
  const src = resolve(a), proj = resolve(b);
  let near = proj; while (!existsSync(near)) near = dirname(near);   // projet pas encore créé
  if (!ALLOW && [near, join(proj, "transcripts"), join(proj, "notes")].some((d) => existsSync(d) && inGit(d)))
    die(`${proj} is inside a git repository: a transcript could leave with a commit. Choose another folder, or add --allow-git.`);
  const vtt = readFileSync(src, "utf8"), date = day(statSync(src).mtimeMs);
  const md = vttToMarkdown(vtt, basename(src).replace(/\.vtt$/i, ""), date);
  if (!md.turns) die("No speech found: is this a transcript?");
  mkdirSync(join(proj, "transcripts"), { recursive: true }); mkdirSync(join(proj, "notes"), { recursive: true });
  // Création exclusive du .md : le nom est réservé, deux imports simultanés ne peuvent pas prendre le même.
  const stem = `${date}-${slug(basename(src))}`, at = (x, ext) => join(proj, "transcripts", `${x}.${ext}`);
  let name = stem;
  for (let n = 2; ; n++) {
    if (!existsSync(at(name, "vtt"))) {
      try { writeFileSync(at(name, "md"), md.text, { flag: "wx" }); break; } catch (e) { if (e.code !== "EEXIST") throw e; }
    }
    name = `${stem}-${n}`;
  }
  const dst = at(name, "vtt");
  try {
    try { renameSync(src, dst); } catch (e) { if (e.code !== "EXDEV") throw e; copyFileSync(src, dst); unlinkSync(src); }   // autre disque
  } catch (e) { unlinkSync(at(name, "md")); throw e; }
  console.log(name);
  console.error(`Filed: ${proj}/transcripts/${name}.md (${md.turns} speaker turns)`);
} else if (cmd === "prompt" && TASKS[a] && b) {
  console.log(TASKS[a](b));
} else {
  console.log("fg-transcripts list [folder]                     .vtt files waiting (default ~/Downloads)\nfg-transcripts import <file.vtt> <project>      → project/transcripts/YYYY-MM-DD-name.vtt + .md\n                                                (refused inside a git repository, unless --allow-git)\nfg-transcripts prompt minutes|actions <name>    the instruction for your agent (run it in the project)\nfg-transcripts --version · fg-transcripts update");
  process.exit(cmd === "-h" || cmd === "--help" ? 0 : 1);
}
