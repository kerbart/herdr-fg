#!/usr/bin/env node
// Burn — relevé local des tokens consommés par les agents, sur 1 et 7 jours. Lecture seule, rien ne part
// sur le réseau, aucun jeton lu. Sortie JSON : { at, agents: [{ id, name, d1: {in, cache, out}, d7: {…} }], notes }
//   claude    ~/.claude/projects/*/*.jsonl      (usage de chaque réponse, dédoublonné par message)
//   codex     ~/.codex/sessions/AAAA/MM/JJ/*.jsonl (last_token_usage de chaque tour)
//   opencode  `opencode stats --days N` (tableau texte)
// agy et gemini ne laissent pas de relevé exploitable : ils sont signalés, pas comptés.
import { readdirSync, statSync, createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const HOME = process.env.HOME;
const now = Date.now();
const D1 = now - 86400e3, D7 = now - 7 * 86400e3;
const zero = () => ({ in: 0, cache: 0, out: 0 });

function files(dir, depth, ext = ".jsonl") {
  const out = [];
  const walk = (d, n) => {
    let es; try { es = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const p = join(d, e.name);
      if (e.isDirectory() && n > 0) walk(p, n - 1);
      else if (e.isFile() && e.name.endsWith(ext)) { try { if (statSync(p).mtimeMs >= D7) out.push(p); } catch {} }
    }
  };
  walk(dir, depth);
  return out;
}

async function lines(file, fn) {
  const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  for await (const l of rl) { if (l) try { fn(JSON.parse(l)); } catch {} }
}

function add(a, ts, inp, cache, out) {
  if (!(ts >= D7)) return;
  for (const k of ts >= D1 ? ["d1", "d7"] : ["d7"]) { a[k].in += inp; a[k].cache += cache; a[k].out += out; }
}

async function claude() {
  const a = { id: "claude", name: "Claude Code", d1: zero(), d7: zero() };
  const seen = new Set();
  for (const f of files(join(HOME, ".claude/projects"), 2)) {
    await lines(f, (j) => {
      const u = j?.message?.usage; if (!u) return;
      const id = j.message.id ?? j.uuid; if (seen.has(id)) return; seen.add(id);
      add(a, Date.parse(j.timestamp), (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), u.cache_read_input_tokens ?? 0, u.output_tokens ?? 0);
    });
  }
  return seen.size ? a : null;
}

async function codex() {
  const a = { id: "codex", name: "Codex", d1: zero(), d7: zero() };
  let n = 0;
  for (const f of files(join(HOME, ".codex/sessions"), 3)) {
    await lines(f, (j) => {
      const u = j?.payload?.type === "token_count" && j.payload.info?.last_token_usage; if (!u) return;
      n++;
      const cached = u.cached_input_tokens ?? 0;
      add(a, Date.parse(j.timestamp), Math.max(0, (u.input_tokens ?? 0) - cached), cached, u.output_tokens ?? 0);
    });
  }
  return n ? a : null;
}

function opencode() {
  const a = { id: "opencode", name: "OpenCode", d1: zero(), d7: zero() };
  let any = false;
  for (const [k, days] of [["d1", 1], ["d7", 7]]) {
    try {
      // OpenCode 2 : `opencode stats --json` (tokens.input, output, reasoning, cache.read/write).
      const j = JSON.parse(execFileSync("opencode", ["stats", "--days", String(days), "--json"], { timeout: 25000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, NO_COLOR: "1" } }));
      const tk = j?.tokens;
      if (tk) {
        a[k] = { in: (tk.input ?? 0) + (tk.cache?.write ?? 0), cache: tk.cache?.read ?? 0, out: (tk.output ?? 0) + (tk.reasoning ?? 0) };
        any ||= a[k].in + a[k].out > 0;
        continue;
      }
    } catch {}
    try {
      // OpenCode 1 (1.19) : pas de sortie JSON, on lit le tableau « COST & TOKENS » (805.2K, 14.4M…).
      const txt = execFileSync("opencode", ["stats", "--days", String(days)], { timeout: 25000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, NO_COLOR: "1" } });
      const num = (label) => {
        const m = new RegExp(`${label}\\s+([\\d.]+)\\s*([KMB]?)\\s*│`).exec(txt);
        return m ? parseFloat(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]] ?? 1) : 0;
      };
      a[k] = { in: num("Input") + num("Cache Write"), cache: num("Cache Read"), out: num("Output") };
      any ||= a[k].in + a[k].out > 0;
    } catch {}
  }
  return any ? a : null;
}

const has = (c) => { try { execFileSync("sh", ["-c", `command -v ${c}`], { stdio: "ignore" }); return true; } catch { return false; } };

const agents = (await Promise.all([claude(), codex(), Promise.resolve(opencode())])).filter(Boolean);
const notes = ["agy", "gemini"].filter(has).map((c) => `${c} : pas de relevé local, non compté`);
if (!agents.length && !existsSync(join(HOME, ".claude")) && !existsSync(join(HOME, ".codex"))) notes.push("aucun agent avec relevé local");
process.stdout.write(JSON.stringify({ at: new Date().toISOString(), agents, notes }) + "\n");
