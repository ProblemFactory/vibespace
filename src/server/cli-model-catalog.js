'use strict';
/**
 * THE INSTALLED CLAUDE CODE STATES ITS OWN MODELS (lane cli-update-needs-nothing, 2.369.390). The owner's founding
 * requirement (2026-03-22, item 7): use the native Claude Code, so that a Claude Code update needs no update of this
 * project unless Claude Code itself broke something. A new model used to need a release (a price row, a picker row, a
 * family word); the binary on the box already states every one of those facts. This module:
 *   · is told, by the tick that already reads `claude --version` (src/server/oat-file-sync.js: 20 s after boot, then every
 *     15 min — ONE call there through `global.__vsCliBinary`, which cli-env's create sets; no timer of its own), which binary the sessions spawn; keyed by its version + the file's stat
 *     identity (dev:ino:size:mtime) — cli-self-measure's sha256 replaces that key at the train (a seam, named in the report);
 *   · reads a binary it has not seen ONCE, without running it: a streamed scan for the catalog's anchor (8 MiB chunks, the
 *     loop free between reads; ~60 ms on a 340 MB build, measured), the window parsed + validated by the PURE
 *     src/claude-model-catalog.js (strict literal grammar, the provider record's own validators — never evaluated);
 *   · keeps every read in data/cli-model-catalog.json (atomic; ≤ 20 binaries; the one in use never dropped);
 *   · hands the readers what they read FIRST: the price layer (usage-history setCatalogPricing — the union of every binary
 *     read, the newest build per id), the family words (model-family setCatalogFamilies), the picker's view (onView
 *     subscribers: src/server/cli-env.js) — the shipped tables stay the seed and the fallback;
 *   · tells the maintainers first, through the local telemetry road (global.__vsEvent): `cli-model-catalog-read` per new
 *     binary, `cli-unknown-model` per id 2.1.321's catalog did not name, `cli-unknown-model-price` per price disagreement
 *     (ruling R3), `cli-unknown-model-catalog` when a catalog cannot be read, `cli-unknown-model-alias` when an alias breaks
 *     the word rule the lock and the chip hold. The `cli-unknown-` ones are Diagnostics' «Harness drift» rows. Each is said
 *     ONCE per hub (kept in the ledger); no identifier beyond the version, the model ids and the rates.
 * A binary whose catalog cannot be read keeps today's shipped rows (+ one quiet line) — never an empty or broken menu.
 */
const fs = require('fs');
const path = require('path');
const CMC = require('../claude-model-catalog.js');
const CPC = require('../claude-plan-catalog.js');
const SR = require('../store-read.js');
const SRH = require('../store-read-hold.js');   // r3333 unit 3: the ledger HELD when it cannot be read
const LEVEL_REPORTED = require('./cli-level-reported.js');   // B-24e2: what the paired machines read of their own binaries (in memory)

const LEDGER = 'cli-model-catalog.json';
const KEEP = 20;
const CHUNK = 8 << 20, OVERLAP = 4096;
const READ_TIMEOUT_MS = 60e3;   // law D: one read never blocks the next tick's for longer than this
// THE PLAN VALUES RIDE THE SAME READ (lane oat-add-door): the scan goes on past the catalog until the CLI's subscription map is
// found, at most PLAN_SCAN_MAX bytes past the point the catalog's parts were found (2.1.321: the map sits 3.2 MB past the catalog
// anchor; every tier string before it) — never the catalog's verdict: a map not found is `plans.anchor: false` (way ② of the
// guided door is then not offered), the models stay read
const PLAN_SCAN_MAX = 64 << 20;
// THE BACKGROUND LEVEL SIGNAL RIDES THE SAME READ (lane level-signal-2b, majordomo piece 2b): does the build's record union DECLARE
// it (CMC.levelSignalAt)? Looked for in the very chunks the catalog reads — on 2.1.322 (342 MB) the declaration sits at 285.8 MB,
// 2.3 MB past the catalog anchor and before the plan map, so it costs no byte more; the scan goes on past the catalog for at most
// LEVEL_SCAN_MAX after the catalog's parts, as the plan values do. Found ⇒ `level {declared: true, at}`; the window read whole and
// not found ⇒ `declared: false` (a verdict about the bytes); a read cut short (the bound) says nothing — the entry is tried again.
const LEVEL_SCAN_MAX = 64 << 20;
// law E: what a read's refusal MEANS. A content verdict (the bytes are what they are) is stored for good; anything else is
// an I/O moment (EACCES before a chmod, a swapped file, a timeout) and is tried again at a later tick — the key does not change.
// NO SOURCE TEXT (主开发 r15168): the file read WHOLE, no catalog, no declaration, no plan map and no identity constants, and the build says who
// it is by its two version lines (CMC.createVersionLines) — a verdict about the bytes; what every reader says of it is «cannot be read
// from this build». An entry reader 3 wrote of such a build says `no-anchor` with no version string: read the same way until it is read again.
const NO_TEXT = 'no-source-text', TEXT_READER = 4, LEVEL_READER = 3;   // the reader that named the kind / the first that read the level signal
const noTextOf = (e) => !!e && e.state === 'unreadable' && !!e.reason && (e.reason.code === NO_TEXT || (e.reader < TEXT_READER && e.reason.code === 'no-anchor' && !(e.evidence && e.evidence.versionString)));
const CONTENT_CODES = new Set([NO_TEXT, 'no-anchor', 'no-literal', 'not-a-literal', 'forbidden-key', 'too-deep', 'string-long', 'array-long', 'literal-long',
  'expected-colon', 'expected-comma', 'bad-key', 'bad-number', 'bad-escape', 'unterminated-string', 'newline-in-string', 'parse-budget', 'no-valid-model']);

const st = { dataDir: null, ledger: null, key: null, reading: null, subs: [], event: null, log: null, saveSaid: false, pricesBy: new Map(), hold: null, answers: [] };
const fresh = () => ({ schema: 1, reader: CMC.READER_VERSION, current: null, binaries: {}, said: [] });
const SAID_NAMES = ['cli-model-catalog-read', 'cli-unknown-model-price', 'cli-unknown-model-catalog', 'cli-unknown-model-alias', 'cli-unknown-model'];
/** what of the «said» set is still TRUE: a binary still kept, a model a kept binary still names, a price disagreement the
 *  last recomputation still reported (unknown until one ran: kept), an alias line the current view still states */
function prune() {
  const l = st.ledger; if (!l) return;
  const keys = Object.keys(l.binaries), ids = new Set();
  for (const e of Object.values(l.binaries)) for (const m of [...(e.models || []), ...(e.named || [])]) ids.add(m.id);
  const cur = l.current ? viewOf(l.binaries[l.current]) : null;
  const aliasLines = new Set(cur ? CMC.aliasGuard(cur).map((g) => aliasLine(g, cur)) : []);
  l.said = l.said.filter((k) => {
    const bar = k.indexOf('|'), name = k.slice(0, bar), tag = k.slice(bar + 1);
    if (name === 'cli-model-catalog-read') return keys.includes(tag);
    if (name === 'cli-unknown-model') return ids.has(tag);
    if (name === 'cli-unknown-model-catalog') return keys.some((b) => tag === b || tag.startsWith(b + '|'));
    if (name === 'cli-unknown-model-alias') return aliasLines.has(tag);
    // no price table has reported yet (a tick that reads a new binary at boot, before usage-history exists): every price line
    // is KEPT — unknown is not «ended». A collected table's set stays in pricesBy for the life of the process, so a line it
    // alone reported is kept until a restart (a disagreement that ended there and returns waits for a restart to be said).
    if (name === 'cli-unknown-model-price') return !st.pricesBy.size || [...st.pricesBy.values()].some((set) => set.has(tag));
    return false;
  });
}
// small r2 (3): the load accepts ONLY what readBinary could have produced — a model row of the validator's shape, aliases and
// latest-per-family as plain string → model-id maps (no object with a hostile toString), a refusal list of plain rows
const isStr = (x, max = 200) => typeof x === 'string' && x.length <= max;
const isIntOrNull = (x) => x === null || (Number.isInteger(x) && x >= 1 && x <= 10000000);
const isRate = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= CMC.RATE_MAX;
const RATE_KEYS = ['input', 'output', 'cacheWrite5m', 'cacheWrite1h', 'cacheRead'];
const isPrice = (p) => p === null || (!!p && typeof p === 'object' && !Array.isArray(p) && RATE_KEYS.every((k) => isRate(p[k]))
  && (p.long === undefined || p.long === null || (!!p.long && typeof p.long === 'object' && Number.isInteger(p.long.above) && RATE_KEYS.every((k) => isRate(p.long[k])))));
const isModelRow = (m) => !!m && typeof m === 'object' && !Array.isArray(m) && isStr(m.id, 128) && /^claude-[a-z0-9][a-z0-9.-]*$/.test(m.id)
  && isStr(m.family, 24) && isStr(m.label, 60) && (m.firstParty === null || isStr(m.firstParty, 128)) && isIntOrNull(m.window)
  && (m.oneM === null || m.oneM === 'native' || m.oneM === 'beta') && isIntOrNull(m.maxOutput) && (m.tier === null || isStr(m.tier, 64)) && isPrice(m.price);
const isIdMap = (o, ids) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every((k) => k !== '__proto__' && isStr(o[k], 128) && ids.has(o[k]));
// the plan values as planCatalogOf produces them — re-derived from their own lists, so a hand-edited ledger cannot add a value
const isPlans = (p) => !!p && typeof p === 'object' && !Array.isArray(p) && Array.isArray(p.types) && Array.isArray(p.tiers) && Array.isArray(p.withheld)
  && p.types.every((x) => isStr(x, 40) && /^[a-z0-9_]{1,40}$/.test(x)) && [...p.tiers, ...p.withheld].every((x) => isStr(x, 60) && /^default_claude_[a-z0-9_]{1,40}$/.test(x))
  && !!p.orgTypes && typeof p.orgTypes === 'object' && !Array.isArray(p.orgTypes) && Object.keys(p.orgTypes).every((k) => p.types.includes(k) && isStr(p.orgTypes[k], 60))
  && p.anchor === (p.types.length > 0) && p.tiers.every((x) => !CPC.WITHHELD_TIERS.includes(x)) && p.withheld.every((x) => CPC.WITHHELD_TIERS.includes(x));
const isLevel = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && typeof v.declared === 'boolean' && (v.at === null || (Number.isInteger(v.at) && v.at >= 0)) && (v.whole === undefined || typeof v.whole === 'boolean');
// what a build with no source text names (step two): re-derived from the id, so a hand-edited ledger cannot put words in the menu
const isNamed = (r) => { const v = r && typeof r === 'object' && !Array.isArray(r) ? CMC.numberOf(r.id) : null; return !!v && r.family === v.family && r.label === v.name && Number.isInteger(r.ids) && r.ids >= CMC.NAMED_MIN; };
const isEntry = (e) => {
  if (!e || typeof e !== 'object' || Array.isArray(e) || (e.state !== 'read' && e.state !== 'unreadable') || !Array.isArray(e.models) || !Array.isArray(e.refused || [])) return false;
  if (!e.models.every(isModelRow)) return false;
  const ids = new Set(e.models.map((m) => m.id));
  if (e.state === 'read' && (!e.models.length || !isIdMap(e.aliases || {}, ids) || !isIdMap(e.latestPerFamily || {}, ids))) return false;
  if (e.plans !== undefined && e.plans !== null && !isPlans(e.plans)) return false;
  if (e.level !== undefined && e.level !== null && !isLevel(e.level)) return false;
  if (e.named !== undefined && e.named !== null && !(Array.isArray(e.named) && e.named.length <= CMC.NAMED_MAX && e.named.every(isNamed))) return false;
  return (e.refused || []).every((r) => !!r && typeof r === 'object' && !Array.isArray(r) && typeof r.code === 'string');
};

// r3333 unit 3 (lane lg-group-parents, the store-read family): THE LEDGER IS HELD when it cannot be read — the release read any failure
// as «no ledger» and the next save wrote over it: the rows of builds no longer installed were lost. HELD: this run's reads are kept in
// memory (the binary in use is read and in force as before), nothing is written over the file, it is read again off the loop; at its
// read the file's rows come back and this run's reads go over them, written once, and the readers (the price layer, the view) are
// handed the merged ledger (r3770). Torn bytes (or a file that is no ledger of this schema — one a NEWER build wrote too): kept aside
// ONCE, then it starts empty and a file of this build's shape is written, as at the release (now with a copy).
const ledgerValid = (l) => !!l && typeof l === 'object' && !Array.isArray(l) && l.schema === 1 && !!l.binaries && typeof l.binaries === 'object' && !Array.isArray(l.binaries);
const LEDGER_WORDS = `the model catalog's ledger (${LEDGER}) could not be read — what this run reads is kept in memory and nothing is written over it; it is read again by itself`;
/** law E: what the load ACCEPTS is exactly what the save can write — a non-entry is dropped here, never carried */
// 主开发 r5919 (e) — THE CATALOG IS WRITTEN ONLY WHEN ITS CONTENT CHANGED, compared by its content (its keys' order aside: the load
// builds the ledger anew) — a start that notes a binary already known writes nothing; a new binary's entry, or a line said once for the
// first time, is a real change. r6005: the WRITER owns «equal to the disk» (keyOf / landedRead): told what the read gave (a missing
// file: the empty ledger; a held read: nothing), the content's key made with the bytes; the producer keeps no memory
const canonOf = (v) => (Array.isArray(v) ? v.map(canonOf) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonOf(v[k])])) : v);
const contentOf = (v) => { try { return JSON.stringify(canonOf(v)); } catch { return null; } };
function loadLedger(dataDir) {
  if (st.ledger && st.dataDir === dataDir) return st.ledger;
  st.dataDir = dataDir || null;
  if (st.hold) { st.hold.stop(); st.hold = null; }
  let l = null;
  if (dataDir) {
    const file = path.join(dataDir, LEDGER);
    let read; try { read = { text: fs.readFileSync(file, 'utf8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: ledgerValid });
    st.hold = SRH.create({ file, valid: ledgerValid, aside: (mark) => `${file}.corrupt-${mark}`, words: () => LEDGER_WORDS, code: 'cli_model_catalog_unread',
      log: (m) => toLogOrEvent('log', `[cli-model-catalog] ${m}`), onLift: (v) => liftLedger(dataDir, v) });
    if (st.hold.start(a) === 'data') l = a.value;
    try { const w = writer(); if (typeof w.landedRead === 'function') w.landedRead(path.join(dataDir, LEDGER), st.hold.held() ? null : a.state === 'data' ? contentOf(ledgerOf(a.value)) : a.state === 'missing' ? contentOf(ledgerOf(null)) : null); } catch { }   // r5919 (e)
  }
  return (st.ledger = ledgerOf(l));
}
/** the held ledger read again: the file's rows, then this run's reads over them (newer), written once */
function liftLedger(dataDir, v) {
  if (st.dataDir !== dataDir || !st.ledger) return;
  const was = st.ledger, out = ledgerOf(v);
  for (const [k, e] of Object.entries(was.binaries)) out.binaries[k] = e;
  out.current = was.current || out.current;
  out.said = [...new Set([...out.said, ...was.said])];
  st.ledger = out;
  try { const w = writer(); if (typeof w.landedRead === 'function') w.landedRead(path.join(dataDir, LEDGER), contentOf(ledgerOf(v))); } catch { }   // r6005: a ledger read again takes its fact from that read
  if (!was.current) st.key = out.current;   // nothing read this run: the file's view is in force (law A)
  try { apply({ save: false }); } catch { }   // r3770: ALWAYS the merged ledger to the readers — the price layer takes the old builds' rows back
  saveLedger();
}
function ledgerOf(l) {
  const out = fresh();
  if (ledgerValid(l)) {
    for (const [k, e] of Object.entries(l.binaries)) if (k !== '__proto__' && isEntry(e)) out.binaries[k] = { ...e, refused: Array.isArray(e.refused) ? e.refused : [] };
    out.current = typeof l.current === 'string' && out.binaries[l.current] ? l.current : null;
    // THE «SAID» SET (tidy, acceptance r3): nothing is dropped by age — a line still current is never forgotten (a slice of
    // the newest would say an old, still-true line again); what leaves is what is no longer true (prune(), at every save),
    // and a name this module never says is not a line at all
    out.said = Array.isArray(l.said) ? l.said.filter((x) => typeof x === 'string' && SAID_NAMES.some((n) => x.startsWith(n + '|'))) : [];
  }
  return out;
}
const writer = () => st.writer || require('../store-writer.js').storeWriter();   // st.writer: a suite's stand-in
function saveLedger() {
  if (!st.dataDir || !st.ledger) return;
  if (st.hold && !st.hold.writable('the model catalog\'s ledger')) return;   // r3333 unit 3: never over a held ledger (said once)
  try {
    const b = st.ledger.binaries;
    const keys = Object.keys(b).sort((x, y) => String((b[y] && b[y].readAt) || '').localeCompare(String((b[x] && b[x].readAt) || '')));
    const stands = keptKey(st.ledger);   // the list the menu stands on while the build in use cannot be read never leaves either (主开发 r15168)
    for (const k of keys.slice(KEEP)) if (k !== st.ledger.current && k !== stands) delete b[k];
    // (no sweep of temps here: the store writer's thread removes the ones another process left — `<file>.tmp-<pid>[-w]`, an older
    // build's too — at its first write of the file, and never its own write in flight; 主开发 r4764: a sweep here could unlink it)
    prune();
    // B-574d (lane lg-text-legs-3): THE STORE WRITER writes it — off the hub's loop, every byte or nothing, synced (src/store-writer.js); the ledger
    // in memory stays the truth, the latest state is written (a burst of saves is one write); a failed write is said once, as before
    const f = path.join(st.dataDir, LEDGER), led = st.ledger;
    writer().dirty(f, { name: 'cli-model-catalog.write', makeDir: true, produce: () => JSON.stringify(led), keyOf: () => contentOf(led),   // r5919 (e) / r6005: unchanged ⇒ nothing written (the writer's fact)
      onWritten: (ok, e) => { if (ok) { st.saveSaid = false; return; } if (e && e.code === 'EDROPPED') return; if (!st.saveSaid) { st.saveSaid = true; toLogOrEvent('log', `[cli-model-catalog] the ledger could not be written (${(e && (e.code || e.name)) || 'an error'}) — what was read stays in force until the next start`); } } });
  } catch (e) {
    if (!st.saveSaid) { st.saveSaid = true; toLogOrEvent('log', `[cli-model-catalog] the ledger could not be written (${(e && (e.code || e.name)) || 'an error'}) — what was read stays in force until the next start`); }
  }
}
function toLogOrEvent(kind, a, b) {
  if (kind === 'log') { try { (st.log || console.log)(a); } catch { } return; }
  try { (st.event || ((n, d) => global.__vsEvent?.(n, d)))(a, b); } catch { }
}
/** an event said ONCE per hub (the `said` set lives in the ledger, so a restart does not say it again) */
function once(name, detail, tag) {
  const k = `${name}|${tag || detail}`;
  if (st.ledger.said.includes(k)) return false;
  st.ledger.said.push(k);
  toLogOrEvent('event', name, String(detail).slice(0, 200));
  return true;
}

/** WHAT A BUILD WITH NO SOURCE TEXT NAMES (主开发 r15168, step two; the rule = CMC.newerIds): one more pass over the same open file counts its
 *  model ids; only when one stands above every list (`lists` = the ids read so far) a second looks for the names those spell. Each start
 *  is judged once (a chunk's last ID_LOOK bytes wait for the next one); the loop is free between reads. → [{id, family, label, ids}] */
const ID_LOOKS = 20000;   // starts judged per chunk (2.1.354 holds a few hundred in all)
async function namedIn(fh, size, lists, gone) {
  const eachStart = async (needles, fn) => {   // a stream: each chunk used as it comes, no length asked (test-positional-read-census KEPT)
    const buf = Buffer.alloc(CHUNK + CMC.ID_LOOK);
    let pos = 0, carry = 0;
    while (pos < size && !gone()) {
      const { bytesRead } = await fh.read(buf, carry, CHUNK, pos);
      if (!bytesRead) break;
      const view = buf.subarray(0, carry + bytesRead), upTo = pos + bytesRead >= size ? view.length : view.length - CMC.ID_LOOK;
      for (const s of needles) for (let j = view.indexOf(s, 0, 'latin1'), n = 0; j >= 0 && j < upTo && n < ID_LOOKS; j = view.indexOf(s, j + 1, 'latin1'), n++) fn(s, view.subarray(j, j + CMC.ID_LOOK).toString('latin1'));
      carry = view.length - Math.max(0, upTo); view.copy(buf, 0, view.length - carry); pos += bytesRead;
    }
  };
  const counts = Object.create(null);
  await eachStart([CMC.ID_NEEDLE], (s, text) => { const id = CMC.idAt(text); if (id) counts[id] = (counts[id] || 0) + 1; });
  const rows = CMC.newerIds(counts, lists), names = new Set();
  if (rows.length) await eachStart(rows.map((r) => r.label), (s, text) => { if (!/^\.?\d/.test(text.slice(s.length))) names.add(s); });
  return rows.filter((r) => names.has(r.label));
}

const lateReads = new Set();   // the files whose last read is still out past its bound (readBinary)
/** THE READ: the bytes of one binary → a ledger entry. Never runs it. Bounded (law D): opened O_NONBLOCK (a FIFO swapped in
 *  between the stat and the open answers at once), the open file must be the one the stat saw (dev + ino) and a regular
 *  file, and the whole read races READ_TIMEOUT_MS — past it the entry says `timeout` and a later tick tries again. */
async function readBinary(file, { version = null, expect = null, timeoutMs = READ_TIMEOUT_MS, open = null, lists = null } = {}) {
  const t0 = Date.now();
  const entry = { cli: version || null, builtAt: null, size: null, readAt: new Date().toISOString(), reader: CMC.READER_VERSION, state: 'unreadable', models: [], aliases: {}, latestPerFamily: {}, best: null, refused: [], plans: null, evidence: { road: 'strings' } };
  // ONE READ OUT A FILE (主开发 r18912): the bound below ends the wait, never the read. A disk that has not answered the last one is asked no second time at the next tick: one more of
  // the hub's file threads each quarter of an hour, until none is left. «Not read, try again», and the tick after its answer reads it
  if (lateReads.has(file)) { entry.reason = { code: 'timeout', at: 0 }; entry.retry = true; entry.evidence.ms = 0; return entry; }
  let timer = null, fh = null, abandoned = false;
  // the file was read whole and is a build with no source text: only the names' pass was still out (round 422). `named: null` with
  // `evidence.namesCut` = why (the bound, or the read's own code) — a verdict about the bytes stays one, said without the names
  const kindStands = () => !!entry.reason && entry.reason.code === NO_TEXT;
  const work = (async () => {
    try {
      fh = await (open || ((f) => fs.promises.open(f, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK || 0))))(file);
      if (abandoned) return entry;
      const fst = await fh.stat();
      if (!fst.isFile()) { entry.reason = { code: 'not-a-file', at: 0 }; return entry; }
      if (expect && (fst.dev !== expect.dev || fst.ino !== expect.ino)) { entry.reason = { code: 'changed', at: 0 }; return entry; }
      const size = fst.size; entry.size = size;
      const buf = Buffer.alloc(CHUNK + OVERLAP);
      let pos = 0, carry = 0, anchorAt = -1, ident = null, partsAt = -1, levelAt = -1;
      const plans = CPC.createPlanScanner(), lines = CMC.createVersionLines();
      const planOpen = () => !plans.found() && (partsAt < 0 || pos - partsAt < PLAN_SCAN_MAX);
      const levelOpen = () => levelAt < 0 && (partsAt < 0 || pos - partsAt < LEVEL_SCAN_MAX);
      while (pos < size && (anchorAt < 0 || !ident || planOpen() || levelOpen()) && !abandoned) {
        const { bytesRead } = await fh.read(buf, carry, CHUNK, pos);
        if (!bytesRead) break;
        const view = buf.subarray(0, carry + bytesRead), base = pos - carry;
        plans.feed(buf.subarray(carry, carry + bytesRead).toString('latin1'));
        if (anchorAt < 0) { const i = view.indexOf(CMC.ANCHOR, 0, 'latin1'); if (i >= 0) anchorAt = base + i; }
        if (levelAt < 0) {   // each occurrence of the literal: a 200-byte look decoded (no whole-chunk string)
          for (let j = view.indexOf(CMC.LEVEL_NEEDLE, 0, 'latin1'); j >= 0 && levelAt < 0; j = view.indexOf(CMC.LEVEL_NEEDLE, j + 1, 'latin1')) {
            const from = Math.max(0, j - 200), k = CMC.levelSignalAt(view.subarray(from, j + CMC.LEVEL_NEEDLE.length).toString('latin1'));
            if (k >= 0) levelAt = base + from + k;
          }
        }
        if (!ident) {
          const b = view.indexOf('BUILD_TIME:"', 0, 'latin1');
          if (b >= 0) ident = CMC.identityIn(view.subarray(Math.max(0, b - 800), b + 48).toString('latin1'));
          if (!ident) lines.feed(view);
        }
        carry = Math.min(OVERLAP, view.length); view.copy(buf, 0, view.length - carry); pos += bytesRead;
        if (partsAt < 0 && anchorAt >= 0 && ident) partsAt = pos;
      }
      entry.plans = plans.result();
      // `whole`: the scan reached the file's end. Not found in bytes that were not all read (the window's bound) is NOT «does not declare»
      if (!abandoned) entry.level = { declared: levelAt >= 0, at: levelAt >= 0 ? levelAt : null, whole: pos >= size };
      if (ident) { entry.builtAt = ident.builtAt; entry.evidence.versionString = ident.version; entry.evidence.versionAgrees = !version || ident.version === version; if (!entry.cli) entry.cli = ident.version; }
      const line = ident || abandoned ? null : lines.result();   // no constants: who the build says it is
      if (line) { entry.builtAt = line.builtAt; entry.evidence.versionString = line.version; entry.evidence.versionAgrees = !version || line.version === version; if (!entry.cli) entry.cli = line.version; }
      if (line && anchorAt < 0 && levelAt < 0 && !plans.found() && pos >= size) {   // no verdict on the signal
        entry.level = null; entry.reason = { code: NO_TEXT, at: 0 };   // THE KIND STANDS from here: a names' pass that does not end is no doubt about it
        if (!Array.isArray(lists)) return entry;
        entry.named = null; entry.evidence.namesCut = 'timeout';   // the names not read, until they are (what the bound below answers)
        const named = await namedIn(fh, size, lists, () => abandoned);
        if (!abandoned) { entry.named = named; delete entry.evidence.namesCut; }
        return entry;
      }
      if (anchorAt < 0) { entry.reason = { code: 'no-anchor', at: 0 }; return entry; }
      const from = Math.max(0, anchorAt - 4096);
      const win = Buffer.alloc(Math.min(CMC.LITERAL_MAX + 8192, size - from));
      const { bytesRead } = await fh.read(win, 0, win.length, from);
      const text = win.subarray(0, bytesRead).toString('utf8');
      const rel = text.indexOf(CMC.ANCHOR);
      const lit = rel >= 0 ? CMC.catalogIn(text, rel) : { ok: false, code: 'no-anchor', at: 0 };
      entry.evidence.parse = { starts: lit.parsed || 0, of: lit.candidates || 0, chars: lit.spent || 0 }; // the work census (law D)
      if (!lit.ok) { entry.reason = { code: lit.code, at: lit.at }; return entry; }
      const v = CMC.validateCatalog(lit.raw);
      Object.assign(entry, { models: v.models, aliases: v.aliases, latestPerFamily: v.latestPerFamily, best: v.best, refused: v.refused });
      entry.evidence = { ...entry.evidence, anchor: CMC.ANCHOR, at: anchorAt, bytes: lit.bytes };
      if (!v.ok) { entry.reason = { code: 'no-valid-model', at: 0 }; return entry; }
      entry.state = 'read';
      return entry;
    } catch (e) {
      const code = (e && e.code) || 'read-failed';
      if (kindStands()) entry.evidence.namesCut = code; else entry.reason = { code, at: 0 };
      return entry;
    } finally {
      if (fh) { const h = fh; fh = null; try { await h.close(); } catch { } }
    }
  })();
  const bound = new Promise((resolve) => { timer = setTimeout(() => { abandoned = true; lateReads.add(file); work.finally(() => lateReads.delete(file)); resolve({ ...entry, evidence: { ...entry.evidence }, state: 'unreadable', reason: kindStands() ? entry.reason : { code: 'timeout', at: 0 } }); }, timeoutMs); }); // cleared after the race (never unref'd: an awaiting caller needs it)
  const out = await Promise.race([work, bound]);
  clearTimeout(timer);
  out.evidence = { ...out.evidence, ms: Date.now() - t0 };
  if (out.state !== 'read' && !(out.reason && CONTENT_CODES.has(out.reason.code))) out.retry = true; // an I/O moment, not a verdict
  return out;
}

function viewOf(e) {
  return e && e.state === 'read' ? { cli: e.cli, builtAt: e.builtAt, models: e.models, aliases: e.aliases, latestPerFamily: e.latestPerFamily, best: e.best } : null;
}
/** THE LIST THE MENU STANDS ON (主开发 r15168): the build in use's own; when it cannot be read, the newest list a build this hub read DID
 *  state (by its build time), marked `kept` — never the shipped rows while a newer statement is held. The JUDGES (view(): the lock's 1M
 *  verdict) never take the kept one: what an earlier build gives a model says nothing of the build in use. */
function keptKey(l) {
  const cur = l && l.current ? l.binaries[l.current] : null;
  if (!cur || cur.state === 'read') return null;
  let best = null;
  for (const [k, e] of Object.entries(l.binaries)) if (e.state === 'read' && (best === null || String(e.builtAt || '').localeCompare(String(l.binaries[best].builtAt || '')) > 0)) best = k;
  return best;
}
/** what a build names beyond every list — judged again against the lists of NOW (a build read since may state it, or a newer one) */
const namedOf = (l, e) => (e && Array.isArray(e.named) ? CMC.newerIds(Object.fromEntries(e.named.map((r) => [r.id, r.ids])), listedIds(l)) : []);
function menuViewOf(l) {
  const own = l && l.current ? viewOf(l.binaries[l.current]) : null;
  if (own) return own;
  const k = keptKey(l), cur = l && l.current ? l.binaries[l.current] : null;
  const named = namedOf(l, cur);
  const stated = statedOf(l), list = k ? viewOf(l.binaries[k]) : { models: [], aliases: {}, latestPerFamily: {} };
  // AN UPDATE TAKES NO WORD AWAY: what an earlier build's program stated, or its file named, stays, named by the newest build that said it — until the
  // build in use says it itself (a word the list builds a row of its own for is that row: listRows)
  const nowSaid = new Set([...(stated ? stated.rows.map((r) => r.value) : []), ...named.map((m) => m.id)]);
  const more = [...named, ...earlierWords(l, cur).filter((r) => !nowSaid.has(r.id))];
  if (!k && !more.length && !stated) return null;
  return { ...list, kept: true, ...(more.length ? { named: more, namedBy: cur.cli || null } : {}), ...(stated ? { stated: { cli: cur.cli || null, listed: k ? l.binaries[k].cli || null : null, rows: stated.rows } } : {}) };
}
// WHAT THE PROGRAMS ANSWERED OF THEIR MODELS (主开发 r15579, r15580): the one keeper is src/server/cli-self-measure.js (its ledger, by version and
// bytes); it hands every answer that is a list over (noteAnswers) and this module holds them in memory for the menu alone. An answer stands for
// the build in use only when it is of the very file this hub read (its stat identity). NO JUDGE READS ONE: view() — the
// lock's 1M verdict — the prices, the families and the listed rows never see it
const sameFile = (file, stat) => typeof file === 'string' && !!stat && (file === stat || file.startsWith(stat + ':'));   // the self check's identity carries the ctime beside the stat's four
function statedOf(l) {
  const k = l && l.current, e = k ? l.binaries[k] : null, stat = k ? k.slice(k.indexOf('|') + 1) : null;
  return e && !e.retry && noTextOf(e) ? st.answers.find((a) => (sameFile(a.file, stat) || sameFile(a.was, stat)) && a.rows.some((r) => r.value !== 'default')) || null : null;   // an answer of «default» alone names no model: no list
}
/** every word a build NOT NEWER than `cur` stated of itself (its program's answer) or named beyond every list (its file), each once, by the newest
 *  build that said it → [{id, label, by, asked?}] (a hub back on an older build is never told a newer one's words). `asked` = no file named it, only
 *  the answers this hub got: nothing another machine's conversation was ever offered (src/lib/value-words.js rowsElsewhere) */
function earlierWords(l, cur) {
  if (!cur || !cur.cli) return [];
  const v = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true }), out = new Map();
  const said = [...st.answers.map((a) => ({ cli: a.cli, at: a.at || 0, asked: true, rows: a.rows.filter((r) => r.value !== 'default').map((r) => ({ id: r.value, label: r.value })) })),
    ...Object.values(l.binaries).filter((e) => e !== cur && e.cli && Array.isArray(e.named)).map((e) => ({ cli: e.cli, at: 0, rows: namedOf(l, e) }))];
  for (const s of said.filter((x) => v(x.cli, cur.cli) <= 0).sort((a, b) => v(b.cli, a.cli) || b.at - a.at)) for (const r of s.rows) {
    const o = out.get(r.id);
    if (!o) out.set(r.id, { id: r.id, label: r.label, by: s.cli, ...(s.asked ? { asked: true } : {}) }); else if (!s.asked) delete o.asked;
  }
  return [...out.values()];
}
/** `list` = [{cli, file, was?, at, rows}] — the whole of what is kept, each time (`was` = the file the same bytes stood in before they were laid anew:
 *  either is the build in use until this hub read the new one); the menus are told only when what a menu shows changed */
function noteAnswers(list) {
  const shown = () => JSON.stringify(st.ledger && st.ledger.current ? menuViewOf(st.ledger) : null);
  const was = shown();
  st.answers = (Array.isArray(list) ? list : []).map((a) => ({ cli: a && isStr(a.cli, 40) ? a.cli : null, file: a && isStr(a.file, 200) ? a.file : null, was: a && isStr(a.was, 200) ? a.was : null, at: Number(a && a.at) || null, rows: CMC.answeredRows(a && a.rows) })).filter((a) => a.cli && a.at && a.rows);
  if (shown() === was) return false;
  const menu = menuViewOf(st.ledger);
  for (const fn of st.subs) { try { fn(menu); } catch { } }
  return true;
}
/** every id a list read so far names: the lists in the ledger, and the one this release read (KNOWN_CATALOG_IDS) */
const listedIds = (l) => [...CMC.KNOWN_CATALOG_IDS, ...Object.values((l && l.binaries) || {}).filter((e) => e.state === 'read').flatMap((e) => e.models.map((m) => m.id))];
/** the line under a menu whose build in use cannot be read → {source: 'kept', by, listed, installed} (`listed` null: no build ever stated
 *  one here, the shipped rows stand; `answered` = when, once its program was asked and stated them: a page of an older hub reads the rest) | null (its own list, or no build read yet). A menu for
 *  another machine (`host`): this hub asks that one's program nothing, and the line says so (主开发 r15579 (4)). The clients word it
 *  (src/lib/cli-models-words.js) */
function keptList(host = null) {
  if (host) return { source: 'shipped', by: 'Claude Code', host: String(host), asked: false };
  const l = st.ledger, cur = l && l.current ? l.binaries[l.current] : null;
  if (!cur || cur.state === 'read') return null;
  const k = keptKey(l), a = statedOf(l);
  return { source: 'kept', by: 'Claude Code', listed: k ? l.binaries[k].cli || null : null, installed: cur.cli || null, ...(a ? { answered: a.at } : {}) };
}
/** what the whole list's answer says beside its rows (GET /api/available-models with no query, server.js): per harness whose program states its own
 *  list, the line of its rows here (`kept`), or that the list is the installed program's own (`listed`: no line) */
const keptReports = () => ({ claude: keptList() || { source: 'listed', by: 'Claude Code' } });
const usd = (r) => (r ? `$${r.input}/$${r.output}, cache hit $${r.cacheRead}` : '?');
/** B2 (acceptance r2): a price disagreement is said ONCE when it comes to exist — at the read, at boot (an instance built
 *  after it), at the person's save: usage-history hands every recomputation's list here (onPriceDisagreements). */
const priceTag = (d) => `${d.id}|${JSON.stringify(d.catalog)}|${JSON.stringify(d.ours)}|${d.used}`;
const aliasLine = (g, view) => `${g.alias} → ${g.to} (Claude Code ${view.cli}): the alias names a model outside its word — the lock and the chip compare by the word`;
function sayPrices(dis, { save = true, by = null } = {}) {
  if (!Array.isArray(dis)) return;
  if (by != null) st.pricesBy.set(by, new Set(dis.map(priceTag))); // what is TRUE now, per price table (prune keeps the union)
  if (!st.ledger) return;
  let said = false;
  for (const d of dis) {
    const ours = d.used === 'you' ? `your «${d.fellOn}» row ${usd(d.ours)} is the one in force` : `VibeSpace's ${d.fellOn === '_default' ? 'default' : '«' + d.fellOn + '»'} row ${usd(d.ours)}`;
    said = once('cli-unknown-model-price', `${d.id}: Claude Code ${d.cli || '?'} (built ${String(d.builtAt || '?').slice(0, 10)}) prices it ${usd(d.catalog)}; ${ours} — using ${d.used === 'catalog' ? 'Claude Code\'s' : d.used === 'you' ? 'yours' : 'VibeSpace\'s'}`, priceTag(d)) || said;
  }
  if (said && save) saveLedger();
}
function listen() { try { require('../usage-history.js').onPriceDisagreements((list, by) => sayPrices(list, { by })); } catch { } }

/** hand every reader what the ledger says now; → the price disagreements (said once each) */
function apply({ save = true } = {}) {
  const l = st.ledger;
  const cur = l && l.current ? l.binaries[l.current] : null;
  const view = viewOf(cur), menu = menuViewOf(l);
  try { require('../model-family.js').setCatalogFamilies(CMC.familiesOf(menu)); } catch { }   // a family stays with its id, whichever build stated it
  let dis = [];
  try { dis = require('../usage-history.js').setCatalogPricing(CMC.priceLayerOf(Object.values((l && l.binaries) || {}))) || []; } catch (e) { toLogOrEvent('log', `[cli-model-catalog] price layer failed: ${(e && e.message) || e}`); }
  for (const fn of st.subs) { try { fn(menu); } catch { } }
  if (l) {
    // the price lines are said by the usage-history listener (each table's recomputation, above) — not again here
    if (view) for (const g of CMC.aliasGuard(view)) once('cli-unknown-model-alias', aliasLine(g, view));
    if (save) saveLedger();
  }
  return { view, disagreements: dis };
}

const lookAt = require('./browser-env-line.js').looks();   // the looks at where the program really is (noteBinary)
/** THE TRIGGER (oat-file-sync's --version tick). Never throws; resolves when the binary is read (or known). */
function noteBinary({ cmd, version = null, dataDir = null, which = null, event = null, log = null, timeoutMs = READ_TIMEOUT_MS, open = null, fsx = {} } = {}) {
  if (event) st.event = event;
  if (log) st.log = log;
  listen();
  const run = async () => {
    let file = null;
    try { file = typeof which === 'function' ? which(cmd) : (cmd && path.isAbsolute(cmd) ? cmd : null); } catch { file = null; }
    if (!file) return null;
    let real, s;
    // small r2 (2): realpath and stat are inside the bound too (a mount that never answers leaves no later tick pending); one look out a file, as the read has (主开发 r18912)
    try {
      const meta = await lookAt(file, async () => { const r = await (fsx.realpath ? fsx.realpath(file) : fs.promises.realpath(file)); return { r, st: await (fsx.stat ? fsx.stat(r) : fs.promises.stat(r)) }; }, { ms: timeoutMs });   // the reads stay direct calls (the §86 census sees them); fsx = a test's stand-in
      real = meta.r; s = meta.st;
    } catch { return null; }
    if (!s.isFile()) return null;
    const key = `${version || '?'}|${s.dev}:${s.ino}:${s.size}:${Math.round(s.mtimeMs)}`;
    let l = loadLedger(dataDir);
    // the binary in use, already read BY THIS READER: nothing to do. An entry an older reader wrote is read once more — also right
    // after a boot (law A loads the ledger and sets the key; before lane level-signal-2b this early return skipped that re-read, so a
    // reader's new fact — the plan values at 2, the level signal at 3 — never reached the binary in use until the CLI updated)
    if (st.key === key && l.current === key && l.binaries[key] && l.binaries[key].reader === CMC.READER_VERSION && !l.binaries[key].retry) return l.binaries[key];
    let e = l.binaries[key], kept = false;
    const known = !!(e && e.reader === CMC.READER_VERSION && !e.retry); // an I/O failure is tried again (law E); a verdict stays
    if (!known) {
      e = await readBinary(real, { version, expect: { dev: s.dev, ino: s.ino }, timeoutMs, open, lists: listedIds(l) });
      if (st.ledger && st.ledger !== l && st.dataDir === dataDir) l = st.ledger;   // r3770: a held ledger's lift replaced it during the read — the read lands in the ledger in force
      const had = l.binaries[key];
      if (e && e.retry && had && had.reader === CMC.READER_VERSION && !had.retry) { e = had; kept = true; }   // r3947: a read that failed (an I/O moment) never replaces this build's good entry the lift brought back — its own prices stay in the price layer
      else l.binaries[key] = e;
    }
    l.current = key; st.key = key;
    if (!known && !kept) {
      if (e.state === 'read') {
        const unseen = e.models.filter((m) => !CMC.KNOWN_CATALOG_IDS.includes(m.id));
        once('cli-model-catalog-read', `claude ${e.cli} · built ${String(e.builtAt || '?').slice(0, 10)} · ${e.models.length} models${unseen.length ? ' · new: ' + unseen.map((m) => m.id).join(', ') : ''}${e.refused.length ? ` · ${e.refused.length} refused` : ''}`, key);
        for (const m of unseen) once('cli-unknown-model', `${m.id} · ${m.family} · Claude Code ${e.cli}`, m.id);
        for (const r of e.refused.slice(0, 20)) once('cli-unknown-model-catalog', `Claude Code ${e.cli}: ${r.id || '(catalog)'} ${r.field} refused (${r.code})`, `${key}|${r.id}|${r.field}`);
        toLogOrEvent('log', `[cli-model-catalog] claude ${e.cli}: read its own model list (${e.models.length} models, ${e.evidence.bytes} B in ${e.evidence.ms} ms)${unseen.length ? ' — new: ' + unseen.map((m) => m.id).join(', ') : ''}`);
      } else {
        const kept = keptList(), cut = e.evidence && e.evidence.namesCut;
        const stands = `${kept && kept.listed ? `the list of ${kept.listed} stands` : 'VibeSpace uses its built-in list'}${cut ? `; what new models it names was not read (${cut})` : ''}`;
        once('cli-unknown-model-catalog', e.reason && e.reason.code === NO_TEXT
          ? `Claude Code ${e.cli || version || '?'} carries no source text: its models, prices, plans and background signal cannot be read from this build — ${stands}`
          : `Claude Code ${e.cli || version || '?'}: its own model list could not be read here (${e.reason && e.reason.code}${e.reason && e.reason.at ? ' at +' + e.reason.at : ''}) — ${stands}`, key);
        toLogOrEvent('log', `[cli-model-catalog] claude ${e.cli || version || '?'}: its own model list could not be read (${e.reason && e.reason.code}) — ${stands}`);
        for (const r of e.named || []) once('cli-unknown-model', `${r.id} · ${r.family} · named by Claude Code ${e.cli}, in no list read`, r.id);
      }
    }
    apply();
    return e;
  };
  const p = (st.reading || Promise.resolve()).then(run, run).catch(() => null);
  st.reading = p;
  return p;
}

/** LAW A (acceptance r1): what the hub read is in force from the FIRST answer after a restart — the server's boot loads the
 *  ledger and hands every reader its view BEFORE any tick (no re-read; a tick whose --version gives no answer, or no claude
 *  at all, keeps it). → the current entry's view, or null (nothing read yet: the shipped tables). */
function boot({ dataDir, event = null, log = null } = {}) {
  if (event) st.event = event;
  if (log) st.log = log;
  const l = loadLedger(dataDir);
  st.key = l.current;
  listen();
  apply({ save: false });
  return view();
}

/** a reader of THE MENU's view (the picker: menuViewOf — the build in use's list, else the kept one); called at once with what is known,
 *  then on every change */
function onView(fn) {
  if (typeof fn !== 'function') return () => { };
  st.subs.push(fn);
  const l = st.ledger;
  if (l && l.current) { try { fn(menuViewOf(l)); } catch { } }
  return () => { st.subs = st.subs.filter((f) => f !== fn); };
}
/** the build IN USE's own list, for the readers that judge by it — null when it cannot be read (never the kept one) */
function view() { const l = st.ledger; return l && l.current ? viewOf(l.binaries[l.current]) : null; }
/** the build IN USE, when this hub read it as one that carries NO SOURCE TEXT → {cli, stat} (`stat`: the file it read, dev:ino:size:mtime) | null —
 *  the one build whose program is asked for its models (主开发 r15178: src/server/cli-self-measure.js askDue) */
function noTextBuild() {
  const l = st.ledger, k = l && l.current, e = k ? l.binaries[k] : null;
  return e && !e.retry && noTextOf(e) ? { cli: e.cli || null, stat: k.slice(k.indexOf('|') + 1) } : null;
}
/** majordomo piece 2b: does the build `version` DECLARE the background level signal, as this reader found in its binary? →
 *  true | false (the whole file read, not found) | 'partial' (not found in the bytes read — the window's bound came first: «could
 *  not look», never «does not declare») | 'no-text' (a build with no source text: it cannot be read from it) | null (no binary of that
 *  build read by this reader yet). IN MEMORY: the ledger the boot
 *  loaded and the ticks keep — no file is read here (src/server/conversation-facts.js asks it per row). */
function levelSignalOf(version) {
  const l = st.ledger;
  if (typeof version !== 'string' || !version) return null;
  let out = null;
  for (const e of Object.values((l && l.binaries) || {})) {   // B-24e2: no ledger of our own still reads what a machine reported
    if (!e || !(e.reader >= LEVEL_READER && e.reader <= CMC.READER_VERSION) || e.retry) continue;   // what reader 3 read of the signal still stands: a conversation outlives the build it was started on
    if (((e.evidence && e.evidence.versionString) || e.cli) !== version) continue;
    if (noTextOf(e)) { if (out === null) out = 'no-text'; continue; }
    if (!isLevel(e.level)) continue;
    if (e.level.declared) return true;
    if (e.level.whole === true) out = false; else if (out === null || out === 'no-text') out = 'partial';
  }
  if (out === false) return out;
  const r = LEVEL_REPORTED.levelOf(version);   // B-24e2: a PAIRED machine's read of its own binary, by version (after ours)
  return r ? r.declared : out;
}
/** THE CLI'S OWN SUBSCRIPTION VALUES (lane oat-add-door): the binary in use's plan values as its bytes state them →
 *  {cli, types, orgTypes, tiers, withheld, anchor} or null (no binary read yet, or one read before the reader knew them) */
function plans() {
  const l = st.ledger, e = l && l.current ? l.binaries[l.current] : null;
  return e && e.plans && typeof e.plans === 'object' ? { cli: e.cli || null, ...e.plans } : null;
}
function status() {
  const l = st.ledger, cur = l && l.current ? l.binaries[l.current] : null;
  return cur ? { cli: cur.cli, builtAt: cur.builtAt, state: cur.state, models: cur.models.length, refused: cur.refused.length, reason: cur.reason || null, ms: cur.evidence && cur.evidence.ms } : null;
}
/** tests only: forget the in-process state (the ledger file stays — a «restart»; the subscribers are wiring and stay) */
function _reset() { if (st.dataDir) { try { writer().flushSync([path.join(st.dataDir, LEDGER)]); } catch { } }   // a suite's RESTART: its pending save lands first, as a real stop's exit flush writes it
  if (st.hold) { st.hold.stop(); st.hold = null; } st.writer = null; st.dataDir = null; st.ledger = null; st.key = null; st.reading = null; st.event = null; st.log = null; st.saveSaid = false; st.pricesBy = new Map(); st.answers = []; } // the subscribers stay (module wiring)

/** tests only: the ledger loaded with no reader fed (no apply, no listener) / a save now (prune + write) */
function _load(dataDir) { return loadLedger(dataDir); }
/** SUITE-ONLY seams (no route relies on them: a stop's exit flush carries a pending save) */
function _saveNow() { saveLedger(); return _landed(); }
/** (suites) the ledger's last save ON DISK: the writer's own answer, never a fixed wait */
function _writer(w) { st.writer = w || null; }   // (suites) a stand-in writer: it records the file, the bytes, the name
function _landed() { return st.dataDir ? Promise.resolve(writer().durable(path.join(st.dataDir, LEDGER))) : Promise.resolve(true); }
module.exports = { boot, noteBinary, readBinary, onView, view, noTextBuild, noteAnswers, keptLists: { claude: keptList }, keptReports, plans, levelSignalOf, status, apply, LEDGER, READ_TIMEOUT_MS, PLAN_SCAN_MAX, LEVEL_SCAN_MAX, _reset, _load, _saveNow, _landed, _writer };
