'use strict';
// CODEX MODEL LISTS, BY HOME — the codex descriptor's models() (moved from server.js, lane dc-ws-create; server.js keeps only the generic
// refreshHarnessModels over every descriptor). B-0444 (主开发 r11531 / r11539, lane lg-providers): THE MODEL LIST OF A CODEX CONVERSATION
// IS THE LIST ITS OWN CLI WROTE — the models cache of the home that conversation's CLI runs under (a named account's own CODEX_HOME, a
// pool's held member's, the default home with no account). The release read ONE file, the default home's, which the CLI writes only when
// it runs with no account: a new model or level the CLI listed under an account never reached the menus. The homes are the accounts
// module's to name (accounts.cliHomes); this file reads only `<home>/models_cache.json`, by that exact name, and of it only the names
// below — never a sign-in file, never the cache's identity mark or etag, never a home's path in a journal line or an answer.
//   · OFF THE LOOP (H5): every read is fs.promises — a stat, and a re-read only when the file's mtime or size moved; the FIRST ask of a
//     home never read awaits that home's read (bounded, READ_BOUND_MS); after it the last good answer at once, and a fresher one by the
//     push (`notify` → the page's available-models-dirty). A home whose cache is absent or does not parse falls to the JOIN, said once
//     by the account's id (not read is never empty: the menu still lists).
//   · THE SEEN GUARD, PER HOME (H4): every model ever seen in a home stays in that home's list (a still-running OLD codex CLI re-fetches
//     its cache and writes it back WITHOUT newer models — observed live twice in the release's own notes), persisted in
//     <data>/codex-models-seen.json, written through the store writer (never a synchronous write on the loop).
//   · THE JOIN (H3): a menu that belongs to no conversation and no account: every home's seen rows by model id; where two homes list one
//     model the row of the list the NEWEST CLI wrote decides (its `client_version`, compared as numbers by part), then the newer
//     `fetched_at`. Nothing about a model is typed here.
const fs = require('fs');
const path = require('path');

const CACHE_NAME = 'models_cache.json';   // THE ONE FILE read in a home (H6)
const CACHE_MAX = 16 * 1024 * 1024;       // a cache past this is not read (said once)
const READ_BOUND_MS = 3000;               // the first ask of a home awaits its read at most this long (H5, word (2))
const SEEN_MAX = 4 * 1024 * 1024;         // the seen file past this is not read (said once)

const HOMES = new Map();   // key ('machine' | an account id) → { key, dir, mtime, size, version, fetchedAt, rows, state, said, reading }
const SEEN = new Map();    // key → Map(model id → row): every model ever seen IN THAT HOME (guard 1, persisted)
const LEGACY = new Map();  // r11553 M1: the RELEASE's seen list (its array — the default home's union, which every menu showed): a row of it stays in
                           // EVERY home's list and the join, the lowest — any row a home really read decides over it — until the owner's word on
                           // hidden and retired rows (nothing leaves a menu in this unit)
let seenLate = false, seenAdded = false;   // r11553 M2: the seen list landed after its bound (its rows then join — and the push)
let seenFile = null, seenRead = null, seenSaid = false;
let seenGate = null;       // r11618 F3: ONE bound for the seen read, shared by every ask — paid once
let seenLanded = false, seenWanted = false;   // r11616: the seen file is NEVER written before its own read has landed — a write asked earlier waits for the landing
let homesOf = null;        // () → [{ key, dir }] — the accounts module's homes (attach)
let notify = null;         // () → void — the push: an open menu re-asks
let writerOf = null;       // () → the hub's store writer (attach) — never required here: the device agent's bundle reaches this module (src/transcript-service.js → src/normalizers.js → the harness registry → codex.js), and nothing of the hub's may ride with it
let boundMs = READ_BOUND_MS;   // the bound of a first read (a suite may hand a shorter one)
// B-0444's SECOND UNIT (主开发 r12253 item 7, lane lg-providers): A PAIRED MACHINE'S CODEX CONVERSATION READS THAT MACHINE'S OWN LIST — its
// `~/.codex/models_cache.json`, by the hub's ONE remote read (the RemoteFs `attach` hands: a paired device's fs-op read-range, an ssh
// host's own shell), off the loop, ONE answer kept per machine: the first ask of a machine awaits its read (bounded, as a home's); within
// HOST_FRESH_MS the kept answer and nothing asked; past it the kept answer at once and ONE re-read behind it (a changed list → the push).
// Nothing is written for a machine (no seen list: its own CLI's file is its truth, re-read by time). A machine whose file is absent, does
// not parse or cannot be read answers null — the menu then shows this hub's list as today (bare ids), said once by the machine's id.
// NAMED, NOT COVERED: a CODEX_HOME that machine's login shell sets elsewhere, a pool member's home on that machine (one home a machine).
const HOSTS = new Map();   // machine id → { rows, version, fetchedAt, at, reading, state, said, waitedOut }
const HOST_FRESH_MS = 5 * 60e3;
// a paired device's reader expands «~» itself; an ssh host's shell starts in its home and never expands a quoted «~» (src/remote-fs.js
// quotes the path): the second name reaches the same file there
const HOST_PATHS = ['~/.codex/' + CACHE_NAME, '.codex/' + CACHE_NAME];
let hostFreshMs = HOST_FRESH_MS;   // a suite may hand a shorter span (attach's hostFresh)
let remoteFsOf = null;     // () → the hub's RemoteFs (attach) — never required here (the device agent's bundle reaches this module)
let logLine = (m) => console.warn(m);

/** A version text compared as numbers by part («0.149.2» < «0.150.0»); a part that is not a number reads 0. */
function cmpVersion(a, b) {
  const pa = String(a || '').split('.').map((x) => parseInt(x, 10) || 0), pb = String(b || '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}

/** ONE model row of the cache, built from its named fields only (slug, display_name, context_window, max_context_window,
 *  supported_reasoning_levels — each entry's effort and description —, multi_agent_reasoning_effort). A row's `visibility` is not read
 *  in this unit: nothing leaves a menu (H4 — whether our menu follows the CLI's own picker is the owner's question). */
const shortSize = (n) => (n >= 1000000 ? Math.round(n / 1000000) + 'M' : Math.round(n / 1000) + 'k');   // a window in the menu's short form («272k», «1M»)
function rowOf(m) {
  if (!m || typeof m !== 'object') return null;
  const ctx = m.context_window ? shortSize(m.context_window) : '';
  // Per-model reasoning levels ride along: GPT-5.6 made efforts model-specific — clients derive dropdowns from this instead of a stale
  // hardcoded list. Plus multiAgentEffort (2.369.62) = the level a DELEGATING effort really reasons at ('ultra' is a mode, not a level);
  // '' = the catalog names none ⇒ the label stays a bare "ultra", never a hardcoded one (kb agent-meta.js). B-0444 H7: each level's own
  // description rides as its hint (shown where our table has no words for that level).
  const hints = {};
  for (const l of Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []) if (l && typeof l.effort === 'string' && l.effort && typeof l.description === 'string' && l.description.trim()) hints[l.effort] = l.description.trim().slice(0, 200);
  const row = { id: typeof m.slug === 'string' ? m.slug : '', label: (m.display_name || m.slug) + (ctx ? ` (${ctx})` : ''), efforts: (m.supported_reasoning_levels || []).map(l => l && l.effort).filter(Boolean), multiAgentEffort: m.multi_agent_reasoning_effort || '' };
  if (Object.keys(hints).length) row.effortHints = hints;
  // B-e670 (主开发 r11927): where the list states a max LARGER than the default, the row carries both sizes — the default (context_window,
  // the window the CLI starts with) and the max (the vendor list's cap for the CLI's own model_context_window setting); the label stays
  const max = Number(m.max_context_window) > Number(m.context_window) ? shortSize(Number(m.max_context_window)) : '';
  if (ctx && max && max !== ctx) row.window = { size: ctx, max };
  return row.id ? row : null;
}

/** The cache's text → { version, fetchedAt, rows } read through its named top-level fields (client_version, fetched_at, models), or null
 *  when it does not parse or names no models. Nothing else of the file is read. */
function parseCache(text) {
  let j;
  try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || !Array.isArray(j.models)) return null;
  const rows = j.models.map(rowOf).filter(Boolean);
  if (!rows.length) return null;
  return { version: typeof j.client_version === 'string' ? j.client_version : '', fetchedAt: typeof j.fetched_at === 'string' ? (Date.parse(j.fetched_at) || 0) : 0, rows };
}

const homeOf = (key) => HOMES.get(String(key)) || null;
/** The homes as the accounts module names them now (attach), each with its state kept across asks. */
function knownHomes() {
  let list = [];
  try { list = typeof homesOf === 'function' ? (homesOf() || []) : []; } catch { list = []; }
  const out = [];
  for (const h of list) {
    if (!h || !h.key || !h.dir) continue;
    const key = String(h.key);
    let st = HOMES.get(key);
    if (!st) { st = { key, dir: String(h.dir), mtime: 0, size: -1, version: '', fetchedAt: 0, rows: null, state: null, said: '', reading: null }; HOMES.set(key, st); }
    else if (st.dir !== String(h.dir)) { st.dir = String(h.dir); st.mtime = 0; st.size = -1; }
    out.push(st);
  }
  return out;
}

/** Said ONCE a state, by the account's id (a home's path never reaches a journal line). */
function sayOnce(st, what) {
  if (st.said === what) return;
  st.said = what;
  const who = st.key === 'machine' ? 'the default home' : `account ${st.key}`;
  try { logLine(`[codex models] ${who}: its models list ${what}`); } catch { }
}
const JOIN_WORDS = ' — its menus list the join of every home\'s lists', KEPT_WORDS = ' — its last good list stands';   // r11553 S3: each case its own words

/** The seen file, read ONCE off the loop: the release's shape (an array of rows — the default home's union) is the release's list, in
 *  every home's list (M1); the new shape is { v: 2, legacy: [rows], homes: { <key>: [rows] } }. Its LANDING — the file's bytes known:
 *  read (parsed or not) or absent — lets the file be written: a write asked before it is made then, of the merged state (what the file
 *  held, and what the homes added). A read that FAILED (the file there, its bytes not had) or a file past its bound is no landing. */
function loadSeen(dataDir) {
  if (seenRead) return seenRead;
  if (!seenFile && dataDir) seenFile = path.join(dataDir, 'codex-models-seen.json');
  if (!seenFile) return Promise.resolve();   // no data folder known yet: nothing read — and nothing written (r11616), the read starts once one is
  seenRead = (async () => {
    let known = true;   // r11616: the file's bytes known (read, or absent) — only then may it be written over
    try {
      const st = await fs.promises.stat(seenFile);
      if (st.size > SEEN_MAX) { if (!seenSaid) { seenSaid = true; logLine('[codex models] the seen list is past its bound — not read, and not written over (the lists start from the homes)'); } return false; }
      const j = JSON.parse(await fs.promises.readFile(seenFile, 'utf-8'));
      const put = (key, rows) => { if (!Array.isArray(rows)) return; const m = SEEN.get(key) || new Map(); for (const r of rows) if (r && typeof r.id === 'string' && r.id && !m.has(r.id)) { m.set(r.id, r); seenAdded = true; } SEEN.set(key, m); };
      const putLegacy = (rows) => { if (!Array.isArray(rows)) return; for (const r of rows) if (r && typeof r.id === 'string' && r.id && !LEGACY.has(r.id)) { LEGACY.set(r.id, r); seenAdded = true; } };
      if (Array.isArray(j)) putLegacy(j);   // the release's shape: the list every menu showed — in every home's list, the lowest (M1)
      else if (j && j.v === 2 && j.homes && typeof j.homes === 'object') { putLegacy(j.legacy); for (const [k, rows] of Object.entries(j.homes)) put(String(k), rows); }
    } catch (e) { if (e && e.code && e.code !== 'ENOENT') known = false; }   // absent, or bytes that do not parse: known; a failed read: not
    return known;
  })().then((known) => {
    seenLanded = known;
    if (seenWanted) { seenWanted = false; persistSeen(); }   // r11616: the write asked while the read was in flight, now — the file's rows merged with the homes'
    if (seenLate && seenAdded && typeof notify === 'function') { try { notify(); } catch { } }   // landed after its bound: its rows join now, and the open menus re-read
  });
  return seenRead;
}

/** The seen file's write, through the store writer — NEVER before the file's own read has landed (主开发 r11616: a write before it
 *  replaced on disk what the slow read had not delivered); a read that never lands, or failed, leaves the file as it is, the lists kept
 *  in memory. */
function persistSeen() {
  if (!seenFile) { seenWanted = true; return; }   // no data folder known yet: the write waits for the file's read like any other (r11616)
  if (!seenLanded) { seenWanted = true; loadSeen(); return; }   // r11616 THE LAW: the write waits for the read's landing (asked again there)
  const homes = {};
  for (const [k, m] of SEEN) homes[k] = [...m.values()];
  if (typeof writerOf !== 'function') return;   // no writer handed (a process that never attached): the seen list stays in memory
  try { writerOf().dirty(seenFile, { name: 'codex-models-seen.write', debounceMs: 1000, produce: () => JSON.stringify({ v: 2, legacy: [...LEGACY.values()], homes }) }); } catch { }
}

/** ONE home's read, off the loop: a stat; a re-read only when the mtime or the size moved; the last good rows kept through a cache that
 *  fails to parse. → true when the home's rows changed. */
async function readHome(st) {
  const fp = path.join(st.dir, CACHE_NAME);
  let s;
  try { s = await fs.promises.stat(fp); } catch { if (st.rows) { st.state = 'ok'; sayOnce(st, 'is absent' + KEPT_WORDS); } else if (st.state !== 'absent') { st.state = 'absent'; sayOnce(st, 'is absent' + JOIN_WORDS); } return false; }
  if (!s.isFile() || s.size > CACHE_MAX) { st.state = st.rows ? 'ok' : 'unreadable'; sayOnce(st, 'cannot be read' + (st.rows ? KEPT_WORDS : JOIN_WORDS)); return false; }
  if (s.mtimeMs === st.mtime && s.size === st.size && st.state !== null) return false;   // r11553 S5: an unchanged file is never read again (a good one, or one that did not parse)
  let text;
  try { text = await fs.promises.readFile(fp, 'utf-8'); } catch { st.state = st.rows ? 'ok' : 'unreadable'; sayOnce(st, 'cannot be read' + (st.rows ? KEPT_WORDS : JOIN_WORDS)); return false; }
  const got = parseCache(text);
  st.mtime = s.mtimeMs; st.size = s.size;
  if (!got) { if (!st.rows) st.state = 'unreadable'; sayOnce(st, 'does not parse' + (st.rows ? KEPT_WORDS : JOIN_WORDS)); return false; }
  st.version = got.version; st.fetchedAt = got.fetchedAt; st.rows = got.rows; st.state = 'ok'; st.said = '';
  const seen = SEEN.get(st.key) || new Map();
  let changed = false;
  for (const r of got.rows) { const prev = seen.get(r.id); if (!prev || JSON.stringify(prev) !== JSON.stringify(r)) { seen.set(r.id, r); changed = true; } }
  SEEN.set(st.key, seen);
  if (changed) persistSeen();
  return changed;
}

/** The read of a home now, or the one in flight (one at a time a home). */
function refresh(st) {
  if (st.reading) return st.reading;
  st.reading = readHome(st).catch(() => false).finally(() => { st.reading = null; });
  return st.reading;
}
const bounded = (p) => { let t = null; const cap = new Promise((z) => { t = setTimeout(() => z(false), boundMs); if (t.unref) t.unref(); }); return Promise.race([p, cap]).finally(() => clearTimeout(t)); };   // its timer cleared once the race settles (r11618)

/** The homes asked — `key` one home, or none: every home — read once at least (the first ask awaits it, bounded); a home read before is
 *  answered at once and looked at again behind the answer (a fresher list → the push). */
async function ready(key, { dataDir, inner = false } = {}) {
  // r11553 M2 + r11618 F3: the seen list is an AID, never a gate — ONE bound for its read, shared by every ask and PAID ONCE: an ask while
  // it is in flight waits what is left of it; once it has timed out no ask awaits it again (its rows join at its landing, then the push);
  // the inner ask (the fall to the join below) never pays it
  const sr = loadSeen(dataDir);
  if (!seenGate && seenRead) seenGate = bounded(sr.then(() => true)).then((landed) => { if (!landed) seenLate = true; return landed; });
  if (seenGate && !seenLate && !inner) await seenGate;
  const homes = knownHomes().filter((st) => key === undefined || key === null || st.key === String(key));
  const first = homes.filter((st) => st.state === null);
  const later = homes.filter((st) => st.state !== null);
  if (first.length) await bounded(Promise.all(first.map(refresh)));
  for (const st of later) refresh(st).then((changed) => { if (changed && typeof notify === 'function') { try { notify(); } catch { } } });
  // a home asked that holds no list it read FALLS TO THE JOIN — whole: every other home read once at least (bounded)
  if (key !== undefined && key !== null && !homes.some((st) => st.state === 'ok')) await ready(null, { dataDir, inner: true });
}

const listOf = (rows) => (rows.length ? [{ id: '', label: 'Default' }, ...rows] : null);
/** ONE home's list (its seen rows, each as its newest read states it; then the release's rows it does not hold — M1), or null when that
 *  home holds no list it read (→ the JOIN). */
function listFor(key) {
  const st = homeOf(key);
  if (!st || st.state !== 'ok') return null;
  const seen = SEEN.get(st.key);
  if (!seen || !seen.size) return null;
  return listOf([...seen.values(), ...[...LEGACY.values()].filter((r) => !seen.has(r.id))]);
}

/** THE JOIN of every home's seen rows by model id — the row of the newest CLI's list decides, then the newer fetch (H3). */
function join() {
  const best = new Map();   // id → { row, version, fetchedAt }
  for (const [key, seen] of SEEN) {
    const st = HOMES.get(key);
    const current = st && st.rows ? new Set(st.rows.map((r) => r.id)) : new Set();
    for (const r of seen.values()) {
      const v = current.has(r.id) ? st.version : '', f = current.has(r.id) ? st.fetchedAt : 0;
      const b = best.get(r.id);
      if (!b || cmpVersion(v, b.version) > 0 || (cmpVersion(v, b.version) === 0 && f > b.fetchedAt)) best.set(r.id, { row: r, version: v, fetchedAt: f });
    }
  }
  for (const r of LEGACY.values()) if (!best.has(r.id)) best.set(r.id, { row: r, version: '', fetchedAt: 0 });   // M1: the release's rows, the lowest
  return listOf([...best.values()].map((b) => b.row));
}

/** The descriptor's models() — the hub's whole answer (server.js refreshHarnessModels): THE JOIN, from what was read (no file touched
 *  here); every home is looked at again behind it. → the dropdown list `[{id:'', label:'Default'}, ...rows]`, or null while nothing was
 *  ever read (the caller keeps its own default row). */
function models({ dataDir } = {}) {
  if (dataDir && !seenFile) seenFile = path.join(dataDir, 'codex-models-seen.json');
  ready(null, { dataDir }).catch(() => { });
  return join();
}

/** B-0444's second unit — ONE read of a machine's list (one in flight a machine): each name in HOST_PATHS until one parses. → its state.
 *  `by`: the person whose open menu asks (row B-1bcc) — theirs never waits behind a read that nobody pressed: it reads for itself. */
function hostRead(host, by = null) {
  let st = HOSTS.get(host);
  if (!st) { st = { rows: null, version: '', fetchedAt: 0, at: 0, reading: null, state: null, said: false, waitedOut: false, readBy: null }; HOSTS.set(host, st); }
  if (st.reading && (st.readBy || !by)) return st.reading;
  const own = remoteFsOf ? (() => { try { return remoteFsOf(); } catch { return null; } })() : null, fsr = own && by && typeof own.as === 'function' ? own.as(by) : own;
  st.readBy = by;
  if (!fsr || typeof fsr.readText !== 'function') { st.state = 'no-reader'; st.at = Date.now(); return Promise.resolve(st); }
  const mine = st.reading = (async () => {
    let got = null, why = 'unreadable';
    for (const p of HOST_PATHS) {
      try { const r = await fsr.readText(host, p, CACHE_MAX); got = parseCache(r && typeof r.content === 'string' ? r.content : ''); if (got) break; why = 'did-not-parse'; }
      catch (e) { why = e && e.code === 'file_not_there' ? 'no-cache' : e && e.size ? 'too-large' : 'unreadable'; }
    }
    if (!got && st.reading !== mine) return st;   // a person's own read began meanwhile: its answer is the one that says
    st.at = Date.now();
    const had = st.rows ? JSON.stringify(st.rows) : null;
    if (got) { st.rows = got.rows; st.version = got.version; st.fetchedAt = got.fetchedAt; st.state = 'ok'; }
    else {
      st.state = why;   // a machine that answered once keeps its last good list (a read that failed is no empty list)
      if (!st.said) { st.said = true; try { logLine(`[codex-models] machine ${host}: its Codex models list was not read (${why}) — its menu shows this hub's list`); } catch { } }
    }
    // the push: a list that changed after an ask was answered without it (the first read past its bound, or a re-read behind an answer)
    if (got && JSON.stringify(got.rows) !== had && (had !== null || st.waitedOut) && typeof notify === 'function') { try { notify(); } catch { } }
    return st;
  })().catch(() => st).finally(() => { if (st.reading === mine) st.reading = null; });
  return st.reading;
}
/** B-0444's second unit — a machine's list ready for an ask: fresh, nothing asked; known but stale, answered at once and re-read behind it;
 *  never read, its first read awaited (bounded — past the bound the answer is today's and the push follows the landing). A person's ask
 *  (`by`) is held back neither by a read nobody pressed nor by what such a read could not get. */
async function hostReady(host, by = null) {
  const key = String(host || '');
  if (!key) return;
  const st = HOSTS.get(key);
  const theirs = !st || !!st.readBy || !by;
  if (st && st.state !== null && Date.now() - st.at < hostFreshMs && (theirs || st.state === 'ok')) return;
  if (st && st.reading && st.waitedOut && theirs) return;   // r12387 (1): a first read ALREADY waited out (a machine that does not answer) — this hub's list at once, never the bound again; the push follows its landing
  const p = hostRead(key, by);
  if (st && st.rows) return;   // the last good answer now; the re-read pushes when it lands
  const landed = await bounded(p.then(() => true));
  if (!landed) { const s2 = HOSTS.get(key); if (s2) s2.waitedOut = true; }
}
/** A machine's list — `[{Default}, ...rows]` its own CLI wrote — or null (never read, not read: the caller's fallback). */
function hostListFor(host) {
  const st = HOSTS.get(String(host || ''));
  return st && st.rows && st.rows.length ? listOf(st.rows) : null;
}

/** The wiring (src/server/account-usage-routes.js, the catalog read): the accounts module's homes and the push. */
function attach({ dataDir, homes, notify: push, log, writer, bound, remoteFs, hostFresh } = {}) {
  if (dataDir && !seenFile) seenFile = path.join(dataDir, 'codex-models-seen.json');
  if (typeof remoteFs === 'function') remoteFsOf = remoteFs;
  if (Number.isFinite(hostFresh) && hostFresh > 0) hostFreshMs = hostFresh;
  if (typeof homes === 'function') homesOf = homes;
  if (typeof push === 'function') notify = push;
  if (typeof log === 'function') logLine = log;
  if (typeof writer === 'function') writerOf = writer;
  if (Number.isFinite(bound) && bound > 0) boundMs = bound;
}

module.exports = { models, attach, ready, listFor, join, cmpVersion, parseCache, CACHE_NAME, hostReady, hostListFor, HOST_PATHS, HOST_FRESH_MS, _reset: () => { HOMES.clear(); SEEN.clear(); LEGACY.clear(); HOSTS.clear(); remoteFsOf = null; hostFreshMs = HOST_FRESH_MS; seenLate = false; seenAdded = false; seenLanded = false; seenWanted = false; seenGate = null; boundMs = READ_BOUND_MS; seenFile = null; seenRead = null; seenSaid = false; homesOf = null; notify = null; writerOf = null; logLine = (m) => console.warn(m); } };
