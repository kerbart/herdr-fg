#!/usr/bin/env node
// Burn — relevé local des tokens consommés par les agents, sur 1 et 7 jours. Lecture seule, rien ne part
// sur le réseau, aucun jeton lu. Sortie JSON : { at, agents: [{ id, name, d1: {in, cache, out}, d7: {…} }], notes }
//   claude    ~/.claude/projects/**/*.jsonl     (usage de chaque réponse, dédoublonné par message ; sous-agents compris)
//   codex     ~/.codex/sessions/AAAA/MM/JJ/*.jsonl (last_token_usage de chaque tour)
//   opencode  `opencode stats --days N` (JSON en v2, tableau texte en v1)
//   copilot   ~/.copilot/session-state/*/events.jsonl (événements session.usage_record)
//   grok      ~/.grok/sessions/<dossier>/<session>/usage.json (usage de chaque tour)
//   agy       ~/.gemini/antigravity-cli/conversations/*.db (SQLite ; usage protobuf dans steps.metadata)
import { readdirSync, statSync, createReadStream, existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const HOME = process.env.HOME;
const now = Date.now();
const D1 = now - 86400e3, D7 = now - 7 * 86400e3;
const zero = () => ({ in: 0, cache: 0, out: 0 });

function files(dir, depth, ext = ".jsonl", recent = (p) => statSync(p).mtimeMs >= D7) {
  const out = [];
  const walk = (d, n) => {
    let es; try { es = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const p = join(d, e.name);
      if (e.isDirectory() && n > 0) walk(p, n - 1);
      else if (e.isFile() && e.name.endsWith(ext)) { try { if (recent(p)) out.push(p); } catch {} }
    }
  };
  walk(dir, depth);
  return out;
}

let unread = 0;
async function lines(file, fn, needle) {
  // Un relevé illisible ou effacé entre-temps ne doit pas faire perdre les autres.
  try {
    const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
    for await (const l of rl) { if (l && (!needle || l.includes(needle))) try { fn(JSON.parse(l)); } catch {} }
  } catch (e) { if (e?.code !== "ENOENT") unread++; }
}

function add(a, ts, inp, cache, out) {
  if (!(ts >= D7)) return;
  for (const k of ts >= D1 ? ["d1", "d7"] : ["d7"]) { a[k].in += inp; a[k].cache += cache; a[k].out += out; }
}

async function claude() {
  const a = { id: "claude", name: "Claude Code", d1: zero(), d7: zero() };
  const seen = new Set();
  for (const f of files(join(HOME, ".claude/projects"), 6)) {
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
    let last = null;
    await lines(f, (j) => {
      const u = j?.payload?.type === "token_count" && j.payload.info?.last_token_usage; if (!u) return;
      // Codex répète l'événement quand seules les limites changent : même total = rien de nouveau.
      const total = j.payload.info.total_token_usage ? JSON.stringify(j.payload.info.total_token_usage) : null;
      if (total && total === last) return;
      last = total; n++;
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

// Copilot CLI : un session.usage_record par appel modèle ; inputTokens inclut cache lu et écrit.
async function copilot() {
  const a = { id: "copilot", name: "Copilot", d1: zero(), d7: zero() };
  const seen = new Set();
  for (const f of files(join(HOME, ".copilot/session-state"), 1)) {
    await lines(f, (j) => {
      const u = j?.type === "session.usage_record" && j.data?.usage; if (!u) return;
      const id = u.accounting?.usageId ?? j.id; if (seen.has(id)) return; seen.add(id);
      const read = u.cacheReadTokens ?? 0;
      add(a, Date.parse(j.timestamp), Math.max(0, (u.inputTokens ?? 0) - read), read, u.outputTokens ?? 0);
    }, "usage_record");
  }
  return seen.size ? a : null;
}

// Grok CLI : usage.json par session, un total par tour (inputTokens inclut le cache lu).
function grok() {
  const a = { id: "grok", name: "Grok", d1: zero(), d7: zero() };
  let n = 0;
  for (const f of files(join(HOME, ".grok/sessions"), 2, "usage.json")) {
    let j; try { j = JSON.parse(readFileSync(f, "utf8")); } catch { continue; }
    for (const t of j.turns ?? []) {
      n++;
      const read = t.cachedReadTokens ?? 0;
      add(a, Date.parse(t.endedAt ?? j.updatedAt), Math.max(0, (t.inputTokens ?? 0) - read), read, t.outputTokens ?? 0);
    }
  }
  return n ? a : null;
}

// agy (Antigravity CLI) : une base SQLite par conversation. Chaque réponse du modèle porte, dans steps.metadata
// (protobuf), le champ 1 = horodatage { 1: secondes } et le champ 9 = usage { 2: entrée, 3: sortie, 5: cache lu }.
function pbFields(buf) {
  const out = []; let i = 0;
  const varint = () => { let v = 0, m = 1, b; do { b = buf[i++]; v += (b & 0x7f) * m; m *= 128; } while (b & 0x80 && i < buf.length); return v; };
  while (i < buf.length) {
    const tag = varint(), f = Math.floor(tag / 8), w = tag & 7;
    if (w === 0) out.push([f, varint()]);
    else if (w === 2) { const n = varint(); out.push([f, buf.subarray(i, i + n)]); i += n; }
    else if (w === 1) i += 8; else if (w === 5) i += 4; else break;
  }
  return out;
}
const pbGet = (buf, f) => { try { return pbFields(buf).filter(([k]) => k === f).map(([, v]) => v); } catch { return []; } };

async function sqliteRows(db, sql) {
  try {
    process.removeAllListeners("warning");   // « SQLite is an experimental feature » : bruit sur stderr
    const { DatabaseSync } = await import("node:sqlite");
    const d = new DatabaseSync(db, { readOnly: true });
    try { return d.prepare(sql).all().map((r) => Buffer.from(Object.values(r)[0] ?? [])); } finally { d.close(); }
  } catch {}
  const txt = execFileSync("sqlite3", ["-readonly", db, sql.replace(/select (\w+)/i, "select hex($1)")], { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256e6 });
  return txt.split("\n").filter(Boolean).map((h) => Buffer.from(h, "hex"));
}

let agyUnread = false;
async function agy() {
  const a = { id: "agy", name: "agy", d1: zero(), d7: zero() };
  const dir = join(HOME, ".gemini/antigravity-cli/conversations");
  const recent = (p) => [p, `${p}-wal`].some((x) => { try { return statSync(x).mtimeMs >= D7; } catch { return false; } });
  let n = 0;
  for (const db of files(dir, 0, ".db", recent)) {
    let rows; try { rows = await sqliteRows(db, "select metadata from steps where metadata is not null"); } catch { agyUnread = true; continue; }
    for (const m of rows) {
      const [u] = pbGet(m, 9); if (!(u instanceof Uint8Array)) continue;
      const num = (f) => { const v = pbGet(u, f)[0]; return typeof v === "number" ? v : 0; };
      if (!num(2) && !num(3)) continue;
      const [ts] = pbGet(m, 1), sec = ts instanceof Uint8Array ? pbGet(ts, 1)[0] : undefined;
      n++;
      add(a, sec * 1000, num(2), num(5), num(3));
    }
  }
  return n ? a : null;
}

const has = (c) => { try { execFileSync("sh", ["-c", `command -v ${c}`], { stdio: "ignore" }); return true; } catch { return false; } };

const agents = (await Promise.all([claude(), codex(), Promise.resolve(opencode()), copilot(), Promise.resolve(grok()), agy()])).filter(Boolean);
const notes = agyUnread && has("agy") ? ["agy : base SQLite illisible (Node ≥ 22.13 ou sqlite3 requis), non compté"] : [];
if (unread) notes.push(`${unread} relevé(s) illisible(s), non compté(s)`);
if (!agents.length && !existsSync(join(HOME, ".claude")) && !existsSync(join(HOME, ".codex"))) notes.push("aucun agent avec relevé local");
process.stdout.write(JSON.stringify({ at: new Date().toISOString(), agents, notes }) + "\n");
