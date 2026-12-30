#!/usr/bin/env node
// test-pool-pass-reads — B-403e (lane bl-accounts; 主开发 2026-11-18 from the production hub's witness: about forty percent of
// five hours' main-loop holds were the pool pass asking the SAME files on the data mount again and again in one synchronous
// run). THE LAW: within one synchronous run — one pool pass, one stdout record, one session-list broadcast — each file under
// the watched folders is asked of the mount AT MOST ONCE between two writes of this process (src/run-reads.js), a read after
// a write of this process in the same run sees the write, whoever wrote, and a look-again read asks the mount itself.
//   ① THE COUNTING LEG — a stand-in pool (its sizes are PARAMETERS, its members invented): every path-named fs ask counted
//      per file AND kind in one forced pass, a second (steady) pass, one record and one broadcast (the record and the
//      broadcast are MODELS: the key resolver + the reading facts a stdout usage record asks; the member lookup a session-list
//      broadcast makes per conversation). The FLOOR: every member's reading and sign-in file and every conversation's link is
//      asked at least once (the pass ran). TODAY'S ASKS are its RED control: each routed site asking the mount directly (a
//      pass-through copy of the helper — the new routing, so AT LEAST the release's count).
//   ② THE MEMO NEVER OUTLIVES ITS RUN — two asks with an await between them are two asks of the mount.
//   ③ AN ERROR IS AN ANSWER FOR THE RUN — a missing file asked three times in a run is one ask; every asker sees it.
//   ④ BY CONSTRUCTION — a write by a writer nobody listed, a link re-point and a sign-in file written are each seen by the
//      next read in the SAME run; RED: a copy whose drop does nothing, watching the same folders, serves the stale answers.
//   ⑤ THE RATCHET — every Sync function of the RUNNING runtime is a read, a descriptor call, a descriptor write or a path write.
//   ⑥ every path write and every descriptor write between two asks in one run makes the second a new ask (table-driven).
//   ⑦ ONE WRAPPER PER PROCESS — two copies, one write, both memos gone.   ⑧ a tick and a queued continuation share the run.
//   ⑨ no module holds an fs write function from before the wrap (a census by search, its planted control).
//   ⑩ the loop witness installed after keeps the wrapper inside.
//   ⑪ WHAT IS SAID MEMOIZED IS WHAT IS WATCHED — every path the routed readers ask is under a watched folder; RED: an engine
//      that does not watch its readings.
//   ⑫ A SIGN-IN FILE WHOSE STAT ANSWERS KEEPS ITS SIGNATURE (memberLoginState across runs); RED: the signature from the read.
//   ⑬ NOTHING AT LOAD (a child process: require + the harness descriptor leave fs untouched, the first watch wraps) and the
//      helper's own mutants, each in a child (the wrappers are process-wide): every one is caught.
//   ⑭ A LOOK-AGAIN READ ASKS THE MOUNT ITSELF — another process changes a sign-in folder or a link mid-run; every check before
//      a write sees it, while the run's memo still answers the old state (the control in kind).
//   ⑮ dropRun() drops every copy's memo (the hand-off for a write no wrapper sees).
//   ⑯ EVERY SITE THAT ASSIGNS A FUNCTION OF fs, found by parse, is rowed with what its undo does (a new site is red, a planted
//      control counts); after each row's install and undo, run in a fresh process, a watched write still drops the memo.
//   ⑰–㉔ READ AHEAD (B-54e3, 主开发 r15710 / r15997): a round that begins of itself has its files read OFF the loop right before it
//      decides (run-reads lane()): ⑰ a later round asks nothing on the loop and places every conversation as the synchronous pass
//      does · ⑱ the pool's own 30-second pass, an owed kick and the ledger's warm end; a kick every gate holds reads nothing and
//      reaches the gates · ⑲ the same answers and errors as the synchronous asks · ⑳ a write of this process during the read ·
//      ㉑ a disk that does not answer: the round is left out · ㉒ a file no round asked before, a round that throws, the age of what
//      a first round reads · ㉓ a kicked round left out: what a kick owes beside the pools is done, the next ask decides · ㉔ an owed
//      ask made while a kicked round reads. Each number has its red copy; no leg holds the bound of what is remembered (ASKED_MOST)
//      nor that a round left out keeps no text (nothing outside the helper sees either).
//   ㉕ WHAT A PAGE SHOWS (B-54e3 U1b): an account's reading from the folder's kept reply — nothing asked on the loop, the hub's own write at once, an unread
//      account looked at anew off it; what decides asks the file.   ㉖ the two window files of an account: read once, then held.
//   ㉗ THE LIST ASKS NO LINK (B-54e3 U1c): whom a conversation bills is shown from memory, the same answer as its link's after every
//      writer and at a start (before and after its sweep); a link moved by another hand is shown right once a decision has read it;
//      red copies: a writer that keeps nothing, no sweep, a harness without links, a decision that corrects nothing.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (extra !== undefined ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const cleanup = [];
process.on('exit', () => { for (const d of cleanup) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
const tmpdir = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), p)); cleanup.push(d); return d; };
const quiet = (fn) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = o; console.warn = w; } };
const turn = () => new Promise((r) => setImmediate(r));

const RRpath = path.join(REPO, 'src/run-reads.js');
const ENGpath = path.join(REPO, 'src/server/usage-pool-engine.js');
const RR = require(RRpath);
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const engMod = require(ENGpath);
const MU = mutantCopies('pool-pass-reads', REPO);
const RR_SRC = fs.readFileSync(RRpath, 'utf8');
const ENG_SRC = fs.readFileSync(ENGpath, 'utf8');
const ASK_FNS = ['readText', 'readlink', 'entryExists', 'readdir', 'facts', 'stat', 'signature'];
/** a copy of a product file with ONE named edit — null when its needle does not hit exactly once (said as a red by the caller) */
const copyOf = (rel, src, from, to, tag) => (src.split(from).length === 2 ? MU.write(rel, editAnchor(src, from, to, "the text handed to copyOf()"), tag) : (() => { throw new Error(`ANCHOR GONE OR NOT UNIQUE (${src.split(from).length - 1} times): ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); })());
/** swap a copy's asks onto the module every routed site reads through (`RR.readText(…)` is looked up at each call) */
async function withAsks(copy, fn) { const saved = {}; for (const k of ASK_FNS) { saved[k] = RR[k]; RR[k] = copy[k]; } try { return await fn(); } finally { Object.assign(RR, saved); } }
const tok = (k) => ['tok', k, 'x'.repeat(8)].join('-');
const loginBody = (k, live = true) => JSON.stringify({ claudeAiOauth: { accessToken: live ? tok('a' + k) : '', refreshToken: live ? tok('r' + k) : '', expiresAt: live ? Date.now() + 36e5 : 0, refreshTokenExpiresAt: live ? Date.now() + 29 * 86400e3 : 0, subscriptionType: 'max' } });

// ── THE COUNTER: every path-named ask of the mount under a world's root, per resolved path AND kind, and an EPOCH that every
//    write of this process under the root starts (the law holds between two writes: a write drops the memo by construction) ──
const ASKS = ['readFileSync', 'readlinkSync', 'lstatSync', 'statSync', 'readdirSync', 'openSync', 'existsSync', 'accessSync', 'realpathSync'];
let counting = null;   // { root, epoch, by: Map «epoch\0path» → Map kind → n, writes: [] }
const inRoot = (r) => !!counting && (r === counting.root || r.startsWith(counting.root + path.sep));
const writesOpen = (f) => (f == null ? false : typeof f === 'number' ? (f & (fs.constants.O_WRONLY | fs.constants.O_RDWR | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_APPEND)) !== 0 : /[wa+]/.test(String(f)));
for (const name of new Set([...ASKS, ...Object.keys(RR.WRITES)])) {
  const orig = fs[name];
  if (typeof orig !== 'function') continue;
  const isWrite = Object.prototype.hasOwnProperty.call(RR.WRITES, name);
  fs[name] = function (...a) {
    if (counting) {
      if (isWrite && (name !== 'openSync' || writesOpen(a[1]))) {
        const hit = RR.WRITES[name].map((i) => a[i]).find((p) => typeof p === 'string' && inRoot(path.resolve(p)) && RR.watched(p));   // a write the law names: under a WATCHED folder
        if (hit) { counting.writes.push(`${name.replace('Sync', '')} ${path.relative(counting.root, path.resolve(hit))}`); counting.epoch++; }
      } else if (ASKS.includes(name) && typeof a[0] === 'string') {
        const r = path.resolve(a[0]);
        if (inRoot(r)) { const k = counting.epoch + '\0' + r; const m = counting.by.get(k) || new Map(); m.set(name, (m.get(name) || 0) + 1); counting.by.set(k, m); }
      }
    }
    return orig.apply(this, a);
  };
  for (const k of Reflect.ownKeys(orig)) if (!Object.prototype.hasOwnProperty.call(fs[name], k)) { try { Object.defineProperty(fs[name], k, Object.getOwnPropertyDescriptor(orig, k)); } catch { } }   // realpathSync.native kept
}
/** count the asks of ONE synchronous run */
function countRun(root, fn) {
  counting = { root, epoch: 0, by: new Map(), writes: [] };
  try { quiet(fn); } finally { /* the run's asks are what it asked */ }
  const c = counting; counting = null;
  const rows = [...c.by].map(([k, m]) => ({ epoch: Number(k.slice(0, k.indexOf('\0'))), p: k.slice(k.indexOf('\0') + 1), m, n: [...m.values()].reduce((x, y) => x + y, 0) }));
  const asks = rows.reduce((x, r) => x + r.n, 0);
  const files = new Set(rows.map((r) => r.p)).size;
  const max = Math.max(0, ...rows.map((r) => r.n));   // per file BETWEEN TWO WRITES — the law
  const kindTotals = {};
  for (const r of rows) for (const [k, v] of r.m) kindTotals[k.replace('Sync', '')] = (kindTotals[k.replace('Sync', '')] || 0) + v;
  const worst = rows.sort((x, y) => y.n - x.n).slice(0, 4).map((r) => `${path.relative(root, r.p)} ×${r.n} (${[...r.m].map(([k, v]) => k.replace('Sync', '') + (v > 1 ? '×' + v : '')).join('+')}${c.epoch ? ', after write ' + r.epoch : ''})`);
  const kinds = (rel, kind) => rows.filter((r) => r.p === path.join(root, rel)).reduce((x, r) => x + (r.m.get(kind) || 0), 0);
  return { asks, files, max, worst, writes: c.writes, kinds, kindTotals, rows };
}
const kindsSaid = (r) => Object.entries(r.kindTotals).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none';

// ── THE STAND-IN POOL: S conversations with their own links over M members (invented names, fake tokens built here) ──
function world({ S, M, mods = { AccountManager, engMod }, ledger = null, todos = null, triesHeld = false, answer = null }) {   // answer: usage-attribution, wired as the hub wires it (server.js memberAnswerFor)
  const root = tmpdir('vs-pool-reads-');
  const dataDir = path.join(root, 'data');
  const am = new mods.AccountManager({ dataDir });
  if (!am.poolSupported()) return null;
  const ids = [];
  for (let i = 0; i < M; i++) {
    const id = am.createSubscription({ name: `Member ${String.fromCharCode(65 + (i % 26))}${i}` }).id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), loginBody(i), { mode: 0o600 });
    ids.push(id);
  }
  const P = am.createPool({ name: 'stand-in' }).id;
  am.setPoolTarget(P, ids[0]);
  am.updatePool(P, { auto: true, hot: true });
  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const nowS = Math.floor(Date.now() / 1000);
  ids.forEach((id, i) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1 + 0.05 * (i % 5), resetsAt: nowS + 3600 }, sevenDay: { utilization: 0.2, resetsAt: nowS + 3 * 86400 } })));
  const sessions = new Map();
  if (triesHeld) fs.mkdirSync(path.join(dataDir, 'reset-credit-tries.json'));   // a folder in the attempts file's place: held at the start, read again at each round
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  // NO ROUND BEGINS BY ITSELF: what the engine arms for later as it is made (its 30-second pass, its sweeps) runs nothing here; a leg asks for the pass (`E._poolPass()`). This suite makes a hundred of these
  // engines, and the first pass of one reads ahead whatever this whole process has asked, the files of another leg's world too: where half a minute had gone by it came into the middle of a leg that counts
  // reads, and one look was eighteen of them
  const armers = { setInterval: globalThis.setInterval, setTimeout: globalThis.setTimeout }; let eng;
  for (const [k, arm] of Object.entries(armers)) globalThis[k] = (fn, ms, ...a) => arm(ms >= 1000 ? () => { } : fn, ms, ...a);
  try { eng = mods.engMod.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
    serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => ledger,
    recordUsageAttribution() { }, adapterRegistry: { get() { return null; } },
    getAutoResume: () => null, getQuotaProbe: () => null, getUserTodos: todos || (() => null),
    memberAnswerFor: answer ? answer.create({ activeSessions: sessions, accounts: am, usageHistory: { recordAttribution() { } } }).memberAnswerFor : null,
  }); } finally { Object.assign(globalThis, armers); }
  for (let k = 0; k < S; k++) {
    const sid = 'conv-' + k;
    sessions.set(sid, { backend: 'claude', mode: 'chat', _webuiId: sid, claudeSessionId: 'cid-' + k, _accountId: P, _servedModel: 'claude-fable-5', _servedModelAt: Date.now(), _isStreaming: false, _turnState: 'idle', pty: { write() { } }, name: sid });
    am.ensureSessionPoolLink(P, sid, ids[k % M]);
  }
  return { root, dataDir, am, eng, P, ids, sessions, cacheDir };
}
/** the runs the law names — each its OWN synchronous run (a macrotask between: a record or a broadcast never rides a pass's
 *  answers); the second pass is the STEADY one (nothing changed since the first) */
async function runs(w) {
  const first = [...w.sessions.values()][0];
  await turn();
  const pass = countRun(w.root, () => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  await turn();
  const steady = countRun(w.root, () => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  await turn();
  const record = countRun(w.root, () => { w.eng.resolveUsageKey(first); w.eng.cacheFactsOf(first); });   // a MODEL of one stdout usage record
  await turn();
  const broadcast = countRun(w.root, () => { for (const [sid, s] of w.sessions) { try { w.am.poolMemberOfSession(w.P, s, sid); } catch { } } });   // a MODEL of one broadcast
  return { pass, steady, record, broadcast };
}

console.log('① THE COUNTING LEG — one pass, a steady pass, one record, one broadcast over a stand-in pool (sizes are parameters)');
const TODAY = (() => { const f = copyOf('src/run-reads.js', RR_SRC, 'function ask(kind, p, fn) {\n', 'function ask(kind, p, fn) {\n  return fn();\n', 'today'); return f ? require(f) : null; })();
ok(!!TODAY, 'RED CONTROL: the pass-through copy of the helper (today\'s asks) is built — its needle hits once');
const SIZES = [{ S: 3, M: 2 }, { S: 12, M: 6 }];
const said = [];
for (const { S, M } of SIZES) {
  const w = world({ S, M });
  if (!w) { ok(true, 'pools unsupported on ' + process.platform + ' — SKIPPED (said as a skip, never a pass)'); continue; }
  if (!TODAY) continue;
  const wt = world({ S, M });
  const memo = await runs(w);
  const today = await withAsks(TODAY, () => runs(wt));
  // THE FIRST PASS ON A FRESH DATA DIR runs the estimator's two ONCE-PER-PROCESS reads of data/usage-anchors/rates.json: the
  // seed of the last learned rates (_seedRates, once) and the rates write path's base (a read before the file is REPLACED —
  // direct by design, never the run's answer), and its first write creates the anchors folder (mkdir). Named here, and pinned
  // as once per process: the steady pass asks rates.json NOT AT ALL and writes nothing.
  const ONCE = (r) => r.p.endsWith(path.join('data', 'usage-anchors', 'rates.json'));
  // B-403e follow-up (3): the two kinds IN ORDER — a sign-in file is asked twice only as its signature (a stat, memberLoginState)
  // BEFORE its content (the next reader's open); a signature asked AFTER the content RIDES it (src/run-reads.js signature(): the
  // run's read answers, no ask) — a stat after the open is named, never a «two kinds» pass (r.m keeps the first-ask order)
  const keysOf = (r) => [...r.m.keys()];
  const twoKinds = (r) => r.m.size === 2 && keysOf(r).join() === 'statSync,openSync' && r.p.endsWith('.credentials.json');
  const ridesNot = (r) => r.p.endsWith('.credentials.json') && r.m.has('openSync') && r.m.has('statSync') && keysOf(r).indexOf('statSync') > keysOf(r).indexOf('openSync');
  for (const k of ['pass', 'steady', 'record', 'broadcast']) {
    console.log(`    S=${S} M=${M} ${k}: today at least ${today[k].asks} asks over ${today[k].files} files (max ${today[k].max} per file: ${today[k].worst.join(', ')}) · with the memo ${memo[k].asks} asks over ${memo[k].files} files (max ${memo[k].max}; ${kindsSaid(memo[k])}) · writes in it: ${memo[k].writes.length ? memo[k].writes.join(', ') : 'none'}`);
    // THE LAW, per file AND question: a file is asked each question (its content, its link, its listing, its signature) at
    // most once between two writes — and asked twice only as a sign-in file whose SIGNATURE (memberLoginState, a stat as at
    // the release) came before its content (the next reader's open); a signature asked after the content rides it (no ask)
    const over = memo[k].rows.filter((r) => ([...r.m.values()].some((v) => v > 1) || (r.m.size > 1 && !twoKinds(r))) && !(k === 'pass' && ONCE(r))).map((r) => `${path.relative(w.root, r.p)} ×${r.n} (${[...r.m].map(([q, v]) => q.replace('Sync', '') + '×' + v).join('+')})`);
    ok(!over.length, `S=${S} M=${M}: in ONE ${k} every file is asked each question at most once between two writes (${memo[k].asks} asks over ${memo[k].files} files, ${memo[k].writes.length} write(s); ${memo[k].rows.filter(twoKinds).length} sign-in file(s) asked for a signature before their content${k === 'pass' ? '; the estimator\'s once-per-process rates.json reads named' : ''})`, over);
    ok(!memo[k].rows.some(ridesNot), `S=${S} M=${M}: in ONE ${k} THE SIGNATURE RIDES THE CONTENT ASK — no sign-in file is asked for its signature (a stat) AFTER its content (an open)`, memo[k].rows.filter(ridesNot).map((r) => path.relative(w.root, r.p)));
  }
  // RED CONTROL (follow-up 3): the classifier itself — a sign-in file stat'ed AFTER its open is named «the signature did not ride»
  // and is no «two kinds»; stat-then-open is the one pair allowed; another file's pair is neither
  const planted = (p, ks) => ({ p, m: new Map(ks.map((x) => [x, 1])) }), CR = '/w/subs/m1/.credentials.json';
  ok(gateOf(ridesNot(planted(CR, ['openSync', 'statSync']))) && !twoKinds(planted(CR, ['openSync', 'statSync'])) && gateOf(twoKinds(planted(CR, ['statSync', 'openSync']))) && !ridesNot(planted(CR, ['statSync', 'openSync'])) && !twoKinds(planted('/w/usage-cache/m1.json', ['statSync', 'openSync'])), 'RED CONTROL: a sign-in file asked open-then-stat is NAMED (the signature did not ride the content ask), never counted as the two kinds; stat-then-open is the one allowed pair, and only for a sign-in file');
  const steadyRates = memo.steady.rows.filter(ONCE).reduce((x, r) => x + r.n, 0);
  const sTwo = memo.steady.rows.filter((r) => r.m.size > 1).length;
  const STEADY = { '3x2': 11, '12x6': 32 };   // every file once, no sign-in file twice (measured on the test machine: 13 / 38 at b3de847b3; one a member less since the hub keeps the past readings it wrote, row B-f8f8)
  ok(memo.steady.max <= 2 && memo.steady.asks === memo.steady.files + sTwo && steadyRates === 0 && memo.steady.asks === STEADY[`${S}x${M}`] && memo.steady.files === STEADY[`${S}x${M}`] && sTwo === 0, `S=${S} M=${M} THE STEADY PASS (production's): ${memo.steady.asks} asks over ${memo.steady.files} files — every file once per question (${sTwo} sign-in file(s) a signature and a content) — and rates.json not at all (once per process)`, { asks: memo.steady.asks, files: memo.steady.files, sTwo, steadyRates });
  // THE PER-RECORD AND PER-BROADCAST NUMBERS, stated: one stdout usage record (the model) asks its link, its member's sign-in
  // file, that member's .claude.json and its reading — once each; one broadcast asks each conversation's link once
  const rk = memo.record.kindTotals;
  ok(memo.record.files === 4 && rk.readlink === 1 && rk.open === 1 && rk.readFile === 2 && !rk.stat && memo.record.asks === 4 && today.record.asks >= 9, `S=${S} M=${M} ONE RECORD: at least ${today.record.asks} asks today → ${memo.record.asks} with the memo (the link a readlink, the sign-in file an open${rk.stat ? ' and its signature a stat' : ''}, its .claude.json and the reading a read each)`, { memo: rk, today: today.record.asks });
  ok(memo.broadcast.asks === S && memo.broadcast.files === S && memo.broadcast.kindTotals.readlink === S, `S=${S} M=${M} ONE BROADCAST: ${S} asks — each conversation's link once (a readlink)`, memo.broadcast.kindTotals);
  // THE FLOOR: the pass ran — every member's reading and sign-in file and every conversation's link was asked, by its kind
  const rel = (p) => path.relative(w.root, p);
  const missed = [];
  for (const k of ['pass']) {
    for (const id of w.ids) {
      if (memo[k].kinds(rel(path.join(w.cacheDir, id + '.json')), 'readFileSync') < 1) missed.push(`${k}: reading ${id}`);
      if (memo[k].kinds(rel(w.am.subCredsPath(id)), 'openSync') < 1) missed.push(`${k}: sign-in file ${id}`);
    }
    for (const sid of w.sessions.keys()) if (memo[k].kinds(rel(w.am.sessionPoolLinkPath(w.P, sid)), 'readlinkSync') < 1) missed.push(`${k}: link ${sid}`);
  }
  ok(!missed.length, `S=${S} M=${M} THE FLOOR: in the pass every member's reading (a read) and sign-in file (an open) and every conversation's link (a readlink) is asked at least once — the pass ran`, missed.slice(0, 6));
  ok(memo.steady.writes.length === 0, `S=${S} M=${M}: the steady pass writes nothing under the watched folders (a pass that wrote every run would drop its own memo every run)`, memo.steady.writes);
  ok(today.pass.max > 1 && today.pass.asks > memo.pass.asks && today.steady.asks > memo.steady.asks, `S=${S} M=${M} RED CONTROL: today's pass asks the same files again and again — at least ${today.pass.asks} asks (max ${today.pass.max} per file) against ${memo.pass.asks}; steady ${today.steady.asks} against ${memo.steady.asks}`, today.pass.worst);
  said.push(`S=${S} M=${M}: one pass at least ${today.pass.asks} asks today → ${memo.pass.asks} with the memo (${memo.pass.files} files, ${memo.pass.writes.length} write(s) in it); the steady pass ${today.steady.asks} → ${memo.steady.asks}; one record ${today.record.asks} → ${memo.record.asks} (${kindsSaid(memo.record)}); one broadcast ${today.broadcast.asks} → ${memo.broadcast.asks}`);
}
console.log('    THE NUMBERS: ' + said.join(' · '));

console.log('② THE MEMO NEVER OUTLIVES ITS SYNCHRONOUS RUN');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  await turn();
  const one = countRun(w.root, () => { RR.readText(p); RR.readText(p); RR.readText(p); });
  await turn();   // the second half is its OWN run
  counting = { root: w.root, epoch: 0, by: new Map(), writes: [] };
  RR.readText(p);
  await null;   // the run ends at its microtask checkpoint
  RR.readText(p);
  const two = (counting.by.get('0\0' + path.resolve(p)) || new Map()).get('readFileSync') || 0; counting = null;
  ok(one.asks === 1 && two === 2, `three asks in one run are ONE ask of the mount; two asks with an await between them are TWO (${one.asks}, ${two})`);
}

console.log('②b THE CACHE MODULE\'S READ KEEPS THE MEMO (lane lg-store-writes U6.2): the pool reads its readings through src/usage-cache-write.js with run-reads as its «via»');
{
  const UW = require(path.join(REPO, 'src/usage-cache-write.js'));
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  await turn();
  const viaMemo = countRun(w.root, () => { for (let i = 0; i < 3; i++) { UW.readCacheJson(p, { via: RR }); UW.listCacheDir(w.cacheDir, { via: RR }); } });
  await turn();
  const raw = countRun(w.root, () => { for (let i = 0; i < 3; i++) { UW.readCacheJson(p); UW.listCacheDir(w.cacheDir); } });
  ok(viaMemo.asks === 2 && viaMemo.kinds(path.relative(w.root, p), 'readFileSync') === 1 && raw.asks === 6,
    `through the cache module with the memo, three reads of one reading and three listings of the folder in one run are ONE read and ONE listing (${viaMemo.asks} asks); CONTROL: the same door without the memo asks every time (${raw.asks})`, { viaMemo: kindsSaid(viaMemo), raw: kindsSaid(raw) });
}

console.log('③ AN ERROR IS AN ANSWER FOR THE RUN');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, 'never-written.json');
  const codes = [];
  await turn();
  const r = countRun(w.root, () => { for (let i = 0; i < 3; i++) { try { RR.readText(p); codes.push('read'); } catch (e) { codes.push(e.code); } } });
  ok(r.asks === 1 && verdictOf(codes.every((c) => c === 'ENOENT')), `a missing file asked three times in one run is ONE ask, and every asker sees «no such file» (${r.asks}; ${codes.join(',')})`);
}

console.log('④ A READ AFTER A WRITE OF THIS PROCESS IN THE SAME RUN SEES THE WRITE — BY CONSTRUCTION');
const MAT = require(path.join(REPO, 'src/account-material.js'));
const afterWrites = (rr) => {
  const w = world({ S: 2, M: 2 });
  // a copy watches exactly what the owners watch — an empty watch list memoizes nothing and could prove nothing
  for (const d of [w.cacheDir, path.join(w.dataDir, 'pool-links'), path.join(w.dataDir, 'subs')]) rr.watch(d);
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  const creds = w.am.subCredsPath(w.ids[1]);
  let r = null;
  quiet(() => {
    const before = rr.readText(p);
    fs.writeFileSync(p, JSON.stringify({ fetchedAt: 1, marker: 'written-in-the-run' }));   // a writer nobody listed
    const after = rr.readText(p);
    const linkBefore = w.am.poolCurrentFor(w.P, 'conv-0');
    w.am.ensureSessionPoolLink(w.P, 'conv-0', w.ids[1], { why: 'per-session-switch' });   // the link writer re-points
    const linkAfter = w.am.poolCurrentFor(w.P, 'conv-0');
    const tokBefore = JSON.parse(rr.facts(creds).text).claudeAiOauth.accessToken;
    MAT.writePrivateFile(creds, loginBody('again'));   // a sign-in file written (the one 0600 writer: a temp open, its descriptor writes, a rename)
    const tokAfter = JSON.parse(rr.facts(creds).text).claudeAiOauth.accessToken;
    r = { sawWrite: /written-in-the-run/.test(after || '') && before !== after, linkMoved: linkBefore === w.ids[0] && linkAfter === w.ids[1], sawLogin: tokBefore !== tokAfter && tokAfter === tok('aagain') };
  });
  return r;
};
{
  const r = afterWrites(RR);
  ok(verdictOf(r.sawWrite), 'a bare fs.writeFileSync under a watched folder (a writer nobody listed) is seen by the next read in the SAME run', r);
  ok(verdictOf(r.linkMoved), 'a link the link writer re-points is seen by the next read of it in the SAME run', r);
  ok(verdictOf(r.sawLogin), 'a sign-in file written between two asks in the SAME run is seen by the second', r);
  const f = copyOf('src/run-reads.js', RR_SRC, 'clear: () => { if (run) run.clear(); if (by && by.wrote) by.wrote(); } };', 'clear: () => { } };', 'blind');
  ok(!!f, 'RED CONTROL: the drop\'s needle hits once in a copy of the helper');
  if (f) {
    const blind = require(f);
    const rb = await withAsks(blind, () => afterWrites(blind));
    ok(!rb.sawWrite && !rb.linkMoved && !rb.sawLogin, 'RED CONTROL: a copy whose drop does nothing, watching the same folders, serves the STALE answer after its own write — the reading, the link and the sign-in file all three', rb);
  }
}

console.log('⑤ THE RATCHET — every Sync function of the RUNNING runtime is classed exactly once');
const READS = new Set(['accessSync', 'existsSync', 'globSync', 'lstatSync', 'opendirSync', 'readdirSync', 'readFileSync', 'readlinkSync', 'realpathSync', 'statSync', 'statfsSync']);
const FD_READS = new Set(['closeSync', 'fdatasyncSync', 'fstatSync', 'fsyncSync', 'readSync', 'readvSync']);   // a descriptor call that changes nothing a read sees
const SYNCS = Object.keys(fs).filter((k) => /^[a-z][A-Za-z]*Sync$/.test(k) && typeof fs[k] === 'function');
const unclassed = SYNCS.filter((k) => [READS.has(k), FD_READS.has(k), RR.FD_WRITES.includes(k), Object.prototype.hasOwnProperty.call(RR.WRITES, k)].filter(Boolean).length !== 1);
ok(SYNCS.length > 30 && !unclassed.length, `every Sync function of node ${process.version} (${SYNCS.length}) is a read, a descriptor call, a descriptor write (run-reads FD_WRITES) or a path write (run-reads WRITES) — an unclassed one (a new runtime's) is RED until classed`, unclassed);

console.log('⑥ EVERY PATH WRITE AND EVERY DESCRIPTOR WRITE between two asks in one run is seen by the second (table-driven)');
{
  const w = world({ S: 1, M: 1 });
  const uid = typeof process.getuid === 'function' ? process.getuid() : 0, gid = typeof process.getgid === 'function' ? process.getgid() : 0;
  const t = new Date();
  const ARGS = {
    writeFileSync: (d) => [path.join(d, 'f'), 'x'], appendFileSync: (d) => [path.join(d, 'f'), 'x'], renameSync: (d) => [path.join(d, 'f'), path.join(d, 'g')],
    copyFileSync: (d) => [path.join(d, 'f'), path.join(d, 'c')], cpSync: (d) => [path.join(d, 'f'), path.join(d, 'c2')], symlinkSync: (d) => ['f', path.join(d, 's')],
    linkSync: (d) => [path.join(d, 'f'), path.join(d, 'h')], unlinkSync: (d) => [path.join(d, 'f')], rmSync: (d) => [path.join(d, 'f')], rmdirSync: (d) => [path.join(d, 'sub')],
    mkdirSync: (d) => [path.join(d, 'n')], mkdtempSync: (d) => [path.join(d, 't-')], mkdtempDisposableSync: (d) => [path.join(d, 'u-')], truncateSync: (d) => [path.join(d, 'f'), 0],
    utimesSync: (d) => [path.join(d, 'f'), t, t], lutimesSync: (d) => [path.join(d, 'f'), t, t], chmodSync: (d) => [path.join(d, 'f'), 0o600],
    chownSync: (d) => [path.join(d, 'f'), uid, gid], lchownSync: (d) => [path.join(d, 'f'), uid, gid], openSync: (d) => [path.join(d, 'o'), 'w'],
  };
  const unseen = [], noArgs = [];
  await turn();
  for (const name of Object.keys(RR.WRITES)) {
    if (typeof fs[name] !== 'function') continue;   // not in this runtime
    if (!ARGS[name]) { noArgs.push(name); continue; }
    const d = path.join(w.cacheDir, 'w-' + name); fs.mkdirSync(path.join(d, 'sub'), { recursive: true }); fs.writeFileSync(path.join(d, 'f'), 'y');
    await turn();
    const r = countRun(w.root, () => {
      RR.readdir(d);
      const out = fs[name](...ARGS[name](d));
      if (name === 'openSync' && typeof out === 'number') fs.closeSync(out);
      RR.readdir(d);
    });
    if (r.kinds(path.relative(w.root, d), 'readdirSync') !== 2) unseen.push(name);   // the folder's own asks: the second is a new one
  }
  // CONTROL (precision): a path write under the world but OUTSIDE the watched folders keeps the memo
  const dk = path.join(w.cacheDir, 'w-precision'); fs.mkdirSync(dk, { recursive: true });
  await turn();
  const keptPath = countRun(w.root, () => { RR.readdir(dk); fs.writeFileSync(path.join(w.dataDir, 'not-watched.json'), 'x'); RR.readdir(dk); });
  ok(!unseen.length && !noArgs.length && keptPath.kinds(path.relative(w.root, dk), 'readdirSync') === 1, `every path write of this runtime (${Object.keys(RR.WRITES).filter((n) => typeof fs[n] === 'function').length}) between two asks of a watched folder in ONE run makes the second a new ask; a write outside the watched folders keeps the memo`, { unseen, noArgs, kept: keptPath.asks });
  // THE DESCRIPTOR WRITES: a write-flagged open under the folder made in an EARLIER run — its descriptor is kept across runs
  const FDARGS = { writeSync: (fd) => [fd, 'x'], writevSync: (fd) => [fd, [Buffer.from('x')]], ftruncateSync: (fd) => [fd, 0], futimesSync: (fd) => [fd, t, t], fchmodSync: (fd) => [fd, 0o600], fchownSync: (fd) => [fd, uid, gid], 'writeFileSync(fd)': (fd) => [fd, 'x'], 'appendFileSync(fd)': (fd) => [fd, 'x'] };
  const d2 = path.join(w.cacheDir, 'fd'); fs.mkdirSync(d2, { recursive: true });
  const fd = fs.openSync(path.join(d2, 'f'), 'w');
  const fdUnseen = [];
  for (const [label, args] of Object.entries(FDARGS)) {
    const fn = fs[label.replace('(fd)', '')];
    if (typeof fn !== 'function') continue;
    await turn();
    const r = countRun(w.root, () => { RR.readdir(d2); fn(...args(fd)); RR.readdir(d2); });
    if (r.kinds(path.relative(w.root, d2), 'readdirSync') !== 2) fdUnseen.push(label);
  }
  fs.closeSync(fd);
  // CONTROL (precision): a descriptor opened for writing OUTSIDE the watched folders drops nothing
  const outside = tmpdir('vs-pool-reads-out-'); const fdo = fs.openSync(path.join(outside, 'f'), 'w');
  await turn();
  const kept = countRun(w.root, () => { RR.readdir(d2); fs.writeSync(fdo, 'x'); RR.readdir(d2); });
  fs.closeSync(fdo);
  ok(!fdUnseen.length && gateOf(RR.FD_WRITES.every((n) => FDARGS[n])) && kept.kinds(path.relative(w.root, d2), 'readdirSync') === 1, `every descriptor write (${RR.FD_WRITES.join(', ')}, and writeFileSync / appendFileSync handed a descriptor) through a descriptor opened for writing under a watched folder makes the next ask new; one opened elsewhere keeps the memo`, { fdUnseen, kept: kept.asks });
}

console.log('⑦ ONE WRAPPER PER PROCESS — a second copy of the module, one write, both memos gone');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  const B = require(MU.write('src/run-reads.js', RR_SRC, 'second', { same: true }));
  B.watch(w.cacheDir);
  const G = globalThis[Symbol.for('vibespace.run-reads.writes')];
  await turn();
  const r = countRun(w.root, () => {
    RR.readText(p); B.readText(p); RR.readText(p); B.readText(p);   // each copy's own memo: two asks
    fs.writeFileSync(p, JSON.stringify({ fetchedAt: 2 }));           // ONE write …
    RR.readText(p); B.readText(p);                                   // … drops BOTH: two more asks
  });
  ok(r.asks === 4 && gateOf(G) && G.copies.size >= 2 && gateOf(G.installed.get('writeFileSync')) && fs.writeFileSync === G.installed.get('writeFileSync'), `two copies in one process: one wrapper (found by the process-wide key, not a mark on a function), and one write drops every copy's memo (${r.asks} asks; ${G ? G.copies.size : 0} copies)`, { asks: r.asks });
}

console.log('⑧ A TICK CALLBACK AND AN ALREADY-QUEUED CONTINUATION SHARE THE RUN\'S ANSWERS (nothing outside the process can have been heard)');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  const seenBy = [];
  // a run begun in a MACROTASK — where the pool pass (a timer), a record (an I/O callback) and a broadcast run
  await new Promise((done) => setImmediate(() => {
    counting = { root: w.root, epoch: 0, by: new Map(), writes: [] };
    Promise.resolve().then(() => { RR.readText(p); seenBy.push('continuation'); });   // queued BEFORE the run's first ask
    RR.readText(p);                                                                     // the run's first ask: its drop queued after
    process.nextTick(() => { RR.readText(p); seenBy.push('tick'); });
    setImmediate(done);
  }));
  const n = (counting.by.get('0\0' + path.resolve(p)) || new Map()).get('readFileSync') || 0; counting = null;
  ok(n === 1 && seenBy.length === 2, `a nextTick callback of the run and a promise continuation queued before it began read from the run's answers — ONE ask (${n}; ${seenBy.join(', ')})`);
}

console.log('⑨ NO MODULE HOLDS AN fs WRITE FUNCTION FROM BEFORE THE WRAP — a census derived by search over src and server.js');
{
  const files = execFileSync('git', ['-C', REPO, 'ls-files', '-z', '--', 'src', 'server.js'], { encoding: 'utf8' }).split('\0').filter((f) => /\.(c|m)?js$/.test(f));
  const W = [...Object.keys(RR.WRITES), ...RR.FD_WRITES, 'closeSync'].join('|');
  const DESTR = /\{([^{}]*)\}\s*=\s*(?:require\(\s*['"](?:node:)?fs['"]\s*\)|fs\b)/g;
  const ALIAS = new RegExp(`=\\s*(?:require\\(\\s*['"](?:node:)?fs['"]\\s*\\)|fs)\\.(?:${W})\\b(?!\\s*\\()`, 'g');
  const scan = (text) => [...[...text.matchAll(DESTR)].filter((m) => new RegExp(`\\b(?:${W})\\b`).test(m[1])).map((m) => `{ ${m[1].trim().slice(0, 60)} }`), ...[...text.matchAll(ALIAS)].map((m) => m[0].slice(0, 60))];
  // the three modules that wrap fs's functions by design hold the function they wrap inside their wrapper: the helper, the
  // loop witness (never undone) and the boot trace (its window's end restores only while outermost, else a pass-through —
  // the original stays inside the helper's chain for the hub's life); ⑯ rows each with its undo
  const BY_DESIGN = new Set(['src/run-reads.js', 'src/server/loop-blame.js', 'src/server/boot-trace.js']);
  const hits = [];
  for (const f of files) {
    if (BY_DESIGN.has(f)) continue;
    let text = ''; try { text = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { continue; }
    for (const h of scan(text)) hits.push(`${f}: ${h}`);
  }
  ok(files.length > 300 && !hits.length, `no module destructures or aliases an fs write function (${files.length} files searched; by design: ${[...BY_DESIGN].join(', ')})`, hits);
  const planted = scan('const { writeFileSync } = require(\'fs\');\nconst w2 = fs.renameSync;\nconst { writeSync: ws } = fs;\n');
  ok(planted.length === 3, `CONTROL: a planted destructured write (from require and from fs), and a planted alias are all found by the census (${planted.length})`, planted);
}

console.log('⑩ THE LOOP WITNESS INSTALLED AFTER THIS MODULE KEEPS ITS WRAPPER INSIDE');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  const LB = require(path.join(REPO, 'src/server/loop-blame.js'));
  LB.install({ fsMod: fs });
  await turn();
  const r = countRun(w.root, () => { RR.readText(p); fs.writeFileSync(p, JSON.stringify({ fetchedAt: 3 })); RR.readText(p); });
  ok(gateOf(LB.isWrapped(fs.writeFileSync)) && r.asks === 2, `with the witness wrapped around it, a write still drops the memo (${r.asks} asks)`);
}

console.log('⑪ WHAT IS SAID MEMOIZED IS WHAT IS WATCHED — every path the routed readers ask in a pass, a record and a broadcast is under a watched folder');
async function routedPaths(mods) {
  const w = world({ S: 3, M: 2, mods });
  const seen = new Set();
  const rec = {};
  for (const k of ASK_FNS) { const f = RR[k]; rec[k] = (p, ...r) => { if (typeof p === 'string') seen.add(path.resolve(p)); return f(p, ...r); }; }
  await withAsks(rec, () => runs(w));
  const mine = [...seen].filter((p) => p.startsWith(w.root + path.sep));
  const folders = [...new Set(mine.map((p) => path.relative(w.root, p).split(path.sep).slice(0, 2).join('/')))].sort();
  return { n: mine.length, folders, unwatched: mine.filter((p) => !RR.watched(p)).map((p) => path.relative(w.root, p)) };
}
{
  const real = await routedPaths({ AccountManager, engMod });
  ok(real.n > 10 && gateOf(['data/pool-links', 'data/subs', 'data/usage-cache'].every((f) => real.folders.includes(f))) && !real.unwatched.length, `the routed readers asked ${real.n} paths in ${real.folders.join(', ')} — every one under a folder its owner watches`, real.unwatched.slice(0, 6));
  const f = copyOf('src/server/usage-pool-engine.js', ENG_SRC, '  RR.watch(USAGE_CACHE_DIR, { flat: true });', '  void USAGE_CACHE_DIR;', 'unwatched');
  ok(!!f, 'RED CONTROL: the engine\'s watch line hits once in a copy of it');
  if (f) {
    const red = await routedPaths({ AccountManager, engMod: require(f) });
    ok(verdictOf(red.unwatched.some((p) => p.startsWith('data/usage-cache' + path.sep))), `RED CONTROL: an engine that does not watch its readings (a5bab1744) routes ${red.unwatched.length} reading path(s) nobody watches — red by name`, red.unwatched.slice(0, 3));
  }
}

console.log('⑫ A SIGN-IN FILE WHOSE STAT ANSWERS KEEPS ITS SIGNATURE — memberLoginState across runs, exactly as at the release');
/** the mount's moment: an open of `fp` for reading fails (EIO) while its stat still answers */
const failOpen = (fp, fn) => {
  const o = fs.openSync;
  fs.openSync = function (p, f, ...r) { if (typeof p === 'string' && path.resolve(p) === path.resolve(fp) && !writesOpen(f)) throw Object.assign(new Error(`EIO: i/o error, open '${p}'`), { code: 'EIO', errno: -5, syscall: 'open', path: p }); return o.call(this, p, f, ...r); };
  try { return fn(); } finally { fs.openSync = o; }
};
async function loginScenes(mod) {
  const mods = { AccountManager, engMod: mod };
  // SCENE ONE: a live member; then its open fails for a moment while the stat answers (unchanged)
  const w1 = world({ S: 1, M: 1, mods });
  const id1 = w1.ids[0], fp1 = w1.am.subCredsPath(id1);
  await turn(); const a = quiet(() => w1.eng.memberLoginState(id1));
  await turn(); const b = failOpen(fp1, () => quiet(() => w1.eng.memberLoginState(id1)));
  // SCENE TWO: a missing sign-in file; then it is written and cannot be read
  const w2 = world({ S: 1, M: 1, mods });
  const id2 = w2.ids[0], fp2 = w2.am.subCredsPath(id2);
  const body = fs.readFileSync(fp2, 'utf8'); fs.unlinkSync(fp2);
  await turn(); const c = quiet(() => w2.eng.memberLoginState(id2));
  fs.writeFileSync(fp2, body);
  await turn(); const d = failOpen(fp2, () => quiet(() => w2.eng.memberLoginState(id2)));
  return { one: [a && a.state, b && b.state], two: [c && c.state, d && d.state] };
}
{
  const r = await loginScenes(engMod);
  ok(r.one[0] === 'live' && r.one[1] === 'live', `scene one: a live member whose open fails for a moment while its stat answers stays «live» (the release's answer: the signature did not move) — ${r.one.join(' → ')}`);
  ok(r.two[0] === 'missing' && r.two[1] === 'unreadable', `scene two: a missing sign-in file that appears and cannot be read is «unreadable», never the remembered «missing» — ${r.two.join(' → ')}`);
  const f = copyOf('src/server/usage-pool-engine.js', ENG_SRC, 'try { const st = RR.signature(fp); sig = `${st.mtimeMs}:${st.size}`; } catch (e) { if (e && Number.isFinite(e.mtimeMs)) sig = `${e.mtimeMs}:${e.size}`; }', 'try { const st = RR.facts(fp); sig = `${st.mtimeMs}:${st.size}`; } catch { }', 'sig-from-read');
  ok(!!f, 'RED CONTROL: the signature line hits once in a copy of the engine');
  if (f) {
    const red = await loginScenes(require(f));
    ok(red.one[1] !== 'live' && red.two[1] === 'missing', `RED CONTROL: with the signature taken from the read (a5bab1744) the healthy member reads ${red.one[1]} for that run and the unreadable file stays «${red.two[1]}»`, red);
  }
}

console.log('⑬ NOTHING AT LOAD, AND THE HELPER\'S OWN MUTANTS — each in a child process (the wrappers are process-wide)');
{
  const dir = tmpdir('vs-pool-reads-child-');
  const probeFile = path.join(dir, 'probe.cjs');
  fs.writeFileSync(probeFile, `'use strict';
const fs = require('fs'); const path = require('path');
const [rrPath, probe, dir, extra] = process.argv.slice(2);
const out = (o) => process.stdout.write(JSON.stringify(o));
const names = Object.keys(fs).filter((k) => typeof fs[k] === 'function');
const before = new Map(names.map((k) => [k, fs[k]]));
const same = () => names.every((k) => fs[k] === before.get(k));
const RR = require(rrPath);
if (probe === 'load') {
  const untouched = same() && !globalThis[Symbol.for('vibespace.run-reads.writes')];
  if (extra) require(extra);
  const descriptor = same();
  RR.watch(dir);
  out({ pass: untouched && descriptor && ['writeFileSync', 'renameSync', 'openSync', 'writeSync', 'closeSync'].every((k) => fs[k] !== before.get(k)), untouched, descriptor });
  return;
}
if (probe === 'tracer') {   // a wrapper installed BEFORE the first watch and taken off AFTER it (the boot trace's window)
  const unwrap = require(extra).wrapSync({ ops: [], now: () => 0 });
  RR.watch(dir);
  const G = globalThis[Symbol.for('vibespace.run-reads.writes')];
  unwrap();
  const kept = ['writeFileSync', 'appendFileSync', 'renameSync', 'openSync'].filter((k) => fs[k] === G.installed.get(k));
  const g = path.join(dir, 'g'); fs.writeFileSync(g, 'one');
  const a = RR.readText(g); fs.writeFileSync(g, 'two'); const b = RR.readText(g);
  out({ pass: kept.length === 4 && a === 'one' && b === 'two', kept, a, b });
  return;
}
RR.watch(dir);
const f = path.join(dir, 'f'); fs.writeFileSync(f, 'one');
let n = 0; const r0 = fs.readFileSync; fs.readFileSync = function (...a) { if (typeof a[0] === 'string') n++; return r0.apply(this, a); };
if (probe === 'open-write') { const a = RR.readText(f); const fd = fs.openSync(f, 'w'); fs.writeSync(fd, 'two'); fs.closeSync(fd); const b = RR.readText(f); out({ pass: a === 'one' && b === 'two', a, b }); }
else if (probe === 'sibling') { const s = dir + '-sib'; fs.mkdirSync(s, { recursive: true }); const g = path.join(s, 'g'); fs.writeFileSync(g, 'x'); n = 0; RR.readText(g); RR.readText(g); fs.rmSync(s, { recursive: true, force: true }); out({ pass: n === 2, n }); }
else if (probe === 'stat-on-error') { const o = fs.openSync; fs.openSync = function (p, fl, ...r) { if (p === f) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return o.call(this, p, fl, ...r); }; let e = null; try { RR.facts(f); } catch (x) { e = x; } fs.openSync = o; out({ pass: !!e && e.code === 'EIO' && Number.isFinite(e.mtimeMs) && e.size === 3 }); }
else if (probe === 'not-a-link') { out({ pass: RR.entryExists(f) === true && RR.entryExists(path.join(dir, 'nope')) === false }); }
else if (probe === 'listing-copy') { const a = RR.readdir(dir); a.push('planted'); const b = RR.readdir(dir); out({ pass: !b.includes('planted') }); }
else out({ pass: false, err: 'unknown probe ' + probe });
`);
  const child = (rr, probe, extra = path.join(REPO, 'src/harnesses/claude.js')) => { try { return JSON.parse(execFileSync(process.execPath, [probeFile, rr, probe, fs.mkdtempSync(path.join(dir, 'p-')), extra], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch (e) { return { pass: false, err: String(e.stderr || e.message).slice(0, 200) }; } };
  const MUTANTS = [
    ['load', 'module.exports = {', 'arm();\nmodule.exports = {', 'a require wraps fs (the wrap at load, a5bab1744)'],
    ['open-write', 'lchownSync: [0], openSync: [0],', 'lchownSync: [0],', 'the write-flagged open\'s row removed'],
    ['sibling', 'r.startsWith(root + path.sep)', 'r.startsWith(root)', 'the folder test without its separator (a sibling folder with the same prefix)'],
    ['stat-on-error', 'try { const st = fs.statSync(p); e.mtimeMs = st.mtimeMs; e.size = st.size; } catch { }', 'try { } catch { }', 'the stat dropped from an ask\'s error'],
    ['not-a-link', 'catch (e) { return !!(e && e.code === \'EINVAL\'); }', 'catch (e) { return false; }', '«not a link» read as «no entry»'],
    ['listing-copy', 'fs.readdirSync(p)).slice();', 'fs.readdirSync(p));', 'the folder listing returned without its copy'],
  ];
  const real = {}, caught = [], missed = [];
  for (const [probe, from, to, what] of MUTANTS) {
    real[probe] = child(RRpath, probe);
    const f = copyOf('src/run-reads.js', RR_SRC, from, to, 'mut-' + probe);
    if (!f) { missed.push(`${probe}: needle moved`); continue; }
    const m = child(f, probe);
    (m.pass ? missed : caught).push(`${what}${m.pass ? '' : ''}`);
  }
  ok(gateOf(real.load) && verdictOf(real.load.pass), 'NOTHING AT LOAD: in a fresh process, requiring the helper — and the claude harness descriptor the device agent\'s bundle loads — leaves every fs function the runtime\'s own; the first watch() wraps the writes', real.load);
  ok(verdictOf(MUTANTS.every(([p]) => real[p] && real[p].pass)), 'the real helper passes every probe (an open for writing, a sibling folder, a failed open\'s stat, a non-link entry, a listing\'s copy)', real);
  ok(!missed.length && caught.length === MUTANTS.length, `RED CONTROLS: every mutant of the helper is caught by its probe — ${caught.join(' · ')}`, missed);
  // THE BOOT TRACE'S WINDOW (VIBESPACE_BOOT_TRACE=1): it wraps fs's writes BEFORE the first watch and takes its wrappers off
  // ~90 s later — its undo must leave the helper's wrappers (installed around it) in place
  const BT = path.join(REPO, 'src/server/boot-trace.js'), BT_SRC = fs.readFileSync(BT, 'utf8');
  const tr = child(RRpath, 'tracer', BT);
  ok(verdictOf(tr.pass), 'a tracer installed before the first watch and taken off after it leaves the helper\'s four wrappers outermost — a write still drops the memo', tr);
  const btf = copyOf('src/server/boot-trace.js', BT_SRC, 'undo.push(() => { if (obj[name] === w) obj[name] = orig; });', 'undo.push(() => { obj[name] = orig; });', 'bt-restore');
  const trRed = btf ? child(RRpath, 'tracer', btf) : null;
  ok(!!trRed && !trRed.pass, 'RED CONTROL: the release\'s undo (the original put back whatever wraps it) strips the helper\'s wrappers — the write goes unseen', trRed);
}

console.log('⑭ A LOOK-AGAIN READ ASKS THE MOUNT ITSELF — another process changes a sign-in folder or a link in the middle of a run');
{
  const otherProcess = (code) => execFileSync(process.execPath, ['-e', code], { stdio: ['ignore', 'pipe', 'pipe'] });
  const writes = (p, text) => otherProcess(`const fs = require('fs'); fs.mkdirSync(require('path').dirname(${JSON.stringify(p)}), { recursive: true }); fs.writeFileSync(${JSON.stringify(p)}, ${JSON.stringify(text)})`);
  const refused = (fn) => { try { fn(); return 'written'; } catch (e) { return /not logged in/.test(e.message) ? 'refused' : 'threw: ' + e.message; } };
  const SITES = [
    ['ensureSessionPoolLink — a billing link written to a member another process just signed out', (w) => {
      const m = w.ids[1];
      return { prime: () => w.am.readSubCreds(m).loggedIn, change: () => writes(w.am.subCredsPath(m), loginBody('gone', false)), act: () => refused(() => w.am.ensureSessionPoolLink(w.P, 'conv-0', m, { why: 'leg' })), want: 'refused' };
    }],
    ['setPoolTarget — the pool default written to a member another process just signed out', (w) => {
      const m = w.ids[1];
      return { prime: () => w.am.readSubCreds(m).loggedIn, change: () => writes(w.am.subCredsPath(m), loginBody('gone', false)), act: () => refused(() => w.am.setPoolTarget(w.P, m)), want: 'refused' };
    }],
    ['discardPendingSignin — a row removed that another process just signed in', (w) => {
      const id = w.am.createSubscription({ signinPending: true }).id;
      return { prime: () => w.am.readSubCreds(id).loggedIn, change: () => writes(w.am.subCredsPath(id), loginBody('late')), act: () => (w.am.discardPendingSignin(id) ? 'removed' : 'kept'), want: 'kept' };
    }],
    ['pendingSignin — a row handed to a new sign-in that another process just signed in', (w) => {
      const id = w.am.pendingSignin().id;
      return { prime: () => w.am.readSubCreds(id).loggedIn, change: () => writes(w.am.subCredsPath(id), loginBody('late')), act: () => (w.am.pendingSignin().id === id ? 'handed out again' : 'a new row'), want: 'a new row' };
    }],
    ['reloginResolve — a login another process just completed', (w) => {
      const id = w.am.createSubscription({ signinPending: true }).id;
      return { prime: () => w.am.readSubCreds(id).loggedIn, change: () => writes(w.am.subCredsPath(id), loginBody('late')), act: () => w.am.reloginResolve(id).outcome, want: 'same' };
    }],
    ['the ledger\'s «from» before a link re-point — a link another process just re-pointed', (w) => {
      const link = w.am.sessionPoolLinkPath(w.P, 'conv-0'), to = w.am.subDir(w.ids[1]);
      return {
        prime: () => w.am.poolCurrentFor(w.P, 'conv-0'),
        change: () => otherProcess(`const fs = require('fs'); const t = ${JSON.stringify(link + '.other')}; try { fs.unlinkSync(t); } catch { } fs.symlinkSync(${JSON.stringify(to)}, t); fs.renameSync(t, ${JSON.stringify(link)});`),
        act: () => { w.am.ensureSessionPoolLink(w.P, 'conv-0', w.ids[0], { why: 'leg' }); const rows = w.am.slotTransitions.all(); return rows.length ? rows[rows.length - 1].from : null; },
        want: w.ids[1],
      };
    }],
  ];
  const siteRun = async (mods, make) => {
    const w = world({ S: 1, M: 2, mods });
    const s = make(w);
    await turn();
    let r = null;
    quiet(() => { const before = s.prime(); s.change(); const memo = s.prime(); const got = s.act(); r = { before, memo, got, want: s.want }; });   // ONE synchronous run
    return r;
  };
  for (const [label, make] of SITES) {
    const r = await siteRun({ AccountManager, engMod }, make);
    ok(r.got === r.want && r.memo === r.before, `${label}: the check looks again (${JSON.stringify(r.got)}) while the run's memo still answers the old state (${JSON.stringify(r.memo)} — the control in kind)`, r);
  }
  // RED CONTROL: the look-again WITHOUT its forget (both doors: _lookAgain and the slot writers' table) — every site acts on
  // the run's stale answer
  const ACC_SRC = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const N1 = '  _lookAgain(id) { RR.forget(this.subDir(id)); return this.readSubCreds(id); }', N2 = '} if (d) RR.forget(d); }';
  const hits = ACC_SRC.split(N1).length === 2 && ACC_SRC.split(N2).length === 2;
  ok(verdictOf(hits), 'RED CONTROL: both forget needles hit once in a copy of src/accounts.js');
  if (hits) {
    const blindAM = require(MU.write('src/accounts.js', editAnchor(editAnchor(ACC_SRC, N1, '  _lookAgain(id) { return this.readSubCreds(id); }', "src/accounts.js"), N2, '} void d; }', "src/accounts.js"), 'no-forget')).AccountManager;
    const stale = [];
    for (const [label, make] of SITES) { const r = await siteRun({ AccountManager: blindAM, engMod }, make); if (r.got !== r.want) stale.push(label.split(' — ')[0] + ': ' + JSON.stringify(r.got)); }
    ok(stale.length === SITES.length, `RED CONTROL: with the look-again's forget removed, EVERY site (${stale.length} of ${SITES.length}) acts on the run's stale answer — ${stale.join(' · ')}`);
  }
  // B-403e FOLLOW-UP (1): a folder the look-again cannot NAME drops the whole run's memo. The hotfix named every folder in ONE
  // try: one throw skipped EVERY forget, the run was never dropped, and the writer acted on the run's stale answer. Planted: the
  // member's folder cannot be named once (the look-again's own call — the writer's later calls answer) while another process
  // signs the member out; the writer must still refuse it
  const throwOnce = (o, k) => { const f = o[k]; let n = 0; o[k] = function (...a) { if (n++ === 0) throw new Error('this folder cannot be named (planted)'); return f.apply(this, a); }; };
  const UNNAMED = (w) => { const m = w.ids[1]; return { prime: () => w.am.readSubCreds(m).loggedIn, change: () => writes(w.am.subCredsPath(m), loginBody('gone', false)), act: () => { throwOnce(w.am, 'subDir'); return refused(() => w.am.ensureSessionPoolLink(w.P, 'conv-0', m, { why: 'leg' })); }, want: 'refused' }; };
  const UNNAMED_T = (w) => { const m = w.ids[1]; return { prime: () => w.am.readSubCreds(m).loggedIn, change: () => writes(w.am.subCredsPath(m), loginBody('gone', false)), act: () => { throwOnce(w.am, '_acctDir'); return refused(() => w.am.setPoolTarget(w.P, m)); }, want: 'refused' }; };
  const unT = await siteRun({ AccountManager, engMod }, UNNAMED_T);
  ok(unT.got === 'refused' && unT.memo === unT.before, `…and setPoolTarget's: its member's folder cannot be named once — the pool default is NOT re-pointed to the member another process signed out (${JSON.stringify(unT.got)}; the run's memo answered ${JSON.stringify(unT.memo)})`, unT);
  const un = await siteRun({ AccountManager, engMod }, UNNAMED);
  ok(un.got === 'refused' && un.memo === un.before, `a folder the look-again cannot NAME drops the run's memo: the member another process signed out is refused (${JSON.stringify(un.got)}) while the run's memo still answered the old state (${JSON.stringify(un.memo)})`, un);
  // RED CONTROL: the hotfix's ONE try (every folder named together, no drop) — the anchor fails BY NAME when it moves
  const ONE_TRY_FROM = 'for (const nameOf of namers) { let d = null; try { d = nameOf.apply(this, args); } catch { RR.dropRun(); continue; } if (d) RR.forget(d); }';
  const ONE_TRY_TO = 'let dirs = []; try { dirs = namers.map((f) => f.apply(this, args)); } catch { } for (const d of dirs) { try { if (d) RR.forget(d); } catch { } }';
  ok(ACC_SRC.split(ONE_TRY_FROM).length === 2, 'the anchor of the RED CONTROL (the look-again\'s per-folder tries) is in the source (src/accounts.js)');
  if (ACC_SRC.split(ONE_TRY_FROM).length === 2) {
    const oneTryAM = require(MU.write('src/accounts.js', editAnchor(ACC_SRC, ONE_TRY_FROM, ONE_TRY_TO, "src/accounts.js"), 'one-try')).AccountManager;
    const r1 = await siteRun({ AccountManager: oneTryAM, engMod }, UNNAMED);
    const r1T = await siteRun({ AccountManager: oneTryAM, engMod }, UNNAMED_T);
    ok(r1T.got === 'written', `RED CONTROL: …and setPoolTarget under the hotfix's one try re-points the pool default to that member (${JSON.stringify(r1T.got)})`, r1T);
    ok(r1.got === 'written', `RED CONTROL: the hotfix's one try — a folder that cannot be named skips every forget, the run is never dropped, and the billing link is WRITTEN to the member another process signed out (${JSON.stringify(r1.got)})`, r1);
  }
}

console.log('⑮ dropRun() — the hand-off for a write no wrapper sees — drops every copy\'s memo');
{
  const w = world({ S: 1, M: 1 });
  const p = path.join(w.cacheDir, w.ids[0] + '.json');
  const B = require(MU.write('src/run-reads.js', RR_SRC, 'drop-second', { same: true }));
  B.watch(w.cacheDir);
  await turn();
  const r = countRun(w.root, () => { RR.readText(p); B.readText(p); RR.dropRun(); RR.readText(p); B.readText(p); });
  await turn();
  const c = countRun(w.root, () => { RR.readText(p); B.readText(p); RR.readText(p); B.readText(p); });
  ok(r.asks === 4 && c.asks === 2, `two copies, two asks each with dropRun() between: 4 asks of the mount (without it: ${c.asks})`, { r: r.asks, c: c.asks });
}

console.log('⑯ EVERY SITE THAT PUTS A FUNCTION ON fs IS ROWED WITH ITS UNDO — a census by parse; after each undo a watched write still drops the memo');
{
  const acorn = createRequire(path.join(REPO, 'package.json'))('acorn');
  const { walk } = await import('./sync-fs-census.mjs');
  const parse = (src) => { const code = src.replace(/^#!.*/, ''); const o = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true }; try { return acorn.parse(code, { ...o, sourceType: 'script' }); } catch { return acorn.parse(code, { ...o, sourceType: 'module', allowReturnOutsideFunction: false }); } };
  const isFsModule = (n) => !!n && ((n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments[0] && n.arguments[0].type === 'Literal' && /^(?:node:)?fs$/.test(String(n.arguments[0].value))));
  const rootOf = (n) => { while (n && n.type === 'MemberExpression') n = n.object; return n; };
  const isFn = (n) => /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  /** the sites of ONE source: assignments whose target object is fs or fs-derived — a binding of require('fs') / an fs import,
   *  a member chain of one (fs.Dir.prototype), a parameter defaulted to one, or a parameter some call in the file hands one */
  function fsSites(src) {
    let ast; try { ast = parse(src); } catch { return null; }
    const fsNames = new Set();
    walk(ast, (n) => {
      if (n.type === 'ImportDeclaration' && /^(?:node:)?fs$/.test(String(n.source.value))) for (const s of n.specifiers) if (s.type !== 'ImportSpecifier') fsNames.add(s.local.name);
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isFsModule(n.init)) fsNames.add(n.id.name);
      if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier' && isFsModule(n.right)) fsNames.add(n.left.name);   // follow-up (2): `let f; f = require('fs')`
    });
    const isFsValue = (v) => !!v && (isFsModule(v) || (v.type === 'Identifier' && fsNames.has(v.name)));
    const fnName = new Map();   // function node → its name (a declaration, or the const it is assigned to)
    walk(ast, (n) => { if (n.type === 'FunctionDeclaration' && n.id) fnName.set(n, n.id.name); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && isFn(n.init)) fnName.set(n.init, n.id.name); });
    const handed = new Set();   // «name#i»: some call in the file hands an fs binding at argument i
    walk(ast, (n) => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier') n.arguments.forEach((a, i) => { if (a.type === 'Identifier' && fsNames.has(a.name)) handed.add(n.callee.name + '#' + i); }); });
    const fsParams = new Map();   // function node → its fs-derived names (parameters; then member chains of them, below)
    walk(ast, (n) => {
      if (!isFn(n)) return;
      const names = new Set();
      n.params.forEach((p, i) => {
        if (p.type === 'Identifier' && handed.has((fnName.get(n) || '?') + '#' + i)) names.add(p.name);
        if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier' && isFsValue(p.right)) names.add(p.left.name);
        const obj = p.type === 'AssignmentPattern' ? p.left : p;
        if (obj.type === 'ObjectPattern') for (const pr of obj.properties) {
          if (pr.type !== 'Property') continue;
          const v = pr.value;
          if (v.type === 'AssignmentPattern' && v.left.type === 'Identifier' && isFsValue(v.right)) names.add(v.left.name);
        }
      });
      if (names.size) fsParams.set(n, names);
    });
    const derivedAt = (name, parents) => fsNames.has(name) || parents.some((f) => fsParams.has(f) && fsParams.get(f).has(name));
    // member chains of an fs-derived name (fs.Dir.prototype, fsMod.realpathSync): a fixed point over declarators, in scope
    for (let changed = true; changed;) {
      changed = false;
      walk(ast, (n, parents) => {
        // follow-up (2): a declarator OR a later assignment to a bare name; its value a member chain of an fs-derived name, an
        // ALIAS of one (`const f2 = fs`), or a chain rooted at require('fs') itself
        let id = null, val = null;
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) { id = n.id.name; val = n.init; }
        else if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier') { id = n.left.name; val = n.right; }
        if (!id) return;
        const init = val.type === 'LogicalExpression' ? val.left : val;
        if (init.type !== 'MemberExpression' && init.type !== 'Identifier') return;
        const r = init.type === 'Identifier' ? init : rootOf(init);
        if (!r || !((r.type === 'Identifier' && derivedAt(r.name, parents)) || isFsModule(r))) return;
        const f = [...parents].reverse().find(isFn);
        if (!f) { if (!fsNames.has(id)) { fsNames.add(id); changed = true; } return; }
        const set = fsParams.get(f) || new Set();
        if (!set.has(id)) { set.add(id); fsParams.set(f, set); changed = true; }
      });
    }
    const out = [];
    const said = (a, b) => src.slice(a.start, a.end) + ' = ' + src.slice(b.start, Math.min(b.end, b.start + 30)).replace(/\s+/g, ' ');
    walk(ast, (n, parents) => {
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression') {
        const r = rootOf(n.left);
        if (r && ((r.type === 'Identifier' && derivedAt(r.name, parents)) || isFsModule(r))) out.push(said(n.left, n.right));   // follow-up (2): require('fs').x = …
      }
      // Object.defineProperty / Object.assign onto an fs-derived object changes it as an assignment does
      // follow-up (2): Reflect.set / Reflect.defineProperty too
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.property.type === 'Identifier' && ((n.callee.object.name === 'Object' && /^(?:defineProperty|defineProperties|assign)$/.test(n.callee.property.name)) || (n.callee.object.name === 'Reflect' && /^(?:set|defineProperty)$/.test(n.callee.property.name)))) {
        const t = n.arguments[0], r = t && rootOf(t);
        if (r && ((r.type === 'Identifier' && derivedAt(r.name, parents)) || isFsModule(r))) out.push(src.slice(n.start, Math.min(n.end, n.start + 60)).replace(/\s+/g, ' '));
      }
    });
    return out;
  }
  // THE ROWS: each site's file, its count, and what its UNDO does (the leg below runs each undo)
  const ROWS = {
    'src/run-reads.js': [1, 'the helper itself: its wrappers are installed once per process at the first watch() and never taken off'],
    'src/server/loop-blame.js': [3, 'the loop witness: wraps every Sync function, realpathSync.native and Dir.readSync (reads) once and NEVER takes a wrapper off'],
    'src/server/drive-gate.js': [2, 'the gate in front of a drive (row B-e5ba): installed once, before the first call beside the loop, and never taken off; no synchronous call goes through it'],
    'src/own-thread-fs.js': [1, 'a helper thread\'s own fs.promises (row B-e5ba): installed in that thread, never on the main one (it refuses there), and never taken off; it assigns no synchronous function'],
    'src/server/boot-trace.js': [2, 'the boot trace (VIBESPACE_BOOT_TRACE=1): its window\'s end restores the original ONLY while its wrapper is the outermost — otherwise it turns into a pass-through'],
  };
  const files = execFileSync('git', ['-C', REPO, 'ls-files', '-z', '--', 'src', 'server.js'], { encoding: 'utf8' }).split('\0').filter((f) => /\.(c|m)?js$/.test(f));
  const FS_TEXT = /require\(\s*['"](?:node:)?fs['"]\s*\)|from\s+['"](?:node:)?fs['"]/;
  const found = {}, unparsed = [];
  for (const f of files) {
    let text = ''; try { text = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { continue; }
    if (!FS_TEXT.test(text)) continue;   // a file that never binds fs holds no fs-derived name
    const s = fsSites(text);
    if (s === null) { unparsed.push(f); continue; }
    if (s.length) found[f] = s;
  }
  const wrong = [...new Set([...Object.keys(found), ...Object.keys(ROWS)])].filter((f) => (found[f] || []).length !== (ROWS[f] ? ROWS[f][0] : 0)).map((f) => `${f}: ${(found[f] || []).length} site(s) (row ${ROWS[f] ? ROWS[f][0] : 'none'}) ${JSON.stringify(found[f] || [])}`);
  ok(!wrong.length && !unparsed.length, `the sites that assign a function of fs, found by parse over every file that binds fs: ${Object.entries(found).map(([f, s]) => `${f} ×${s.length}`).join(', ')} — each rowed with its undo (a new site, or one more, is red)`, { wrong, unparsed });
  const planted = fsSites([
    "const fs = require('fs'); const P = fs.Dir.prototype;",
    'fs.writeFileSync = function () {};',                        // the binding
    'P.readSync = function () {};',                              // a member chain of it
    'function arm(m, k) { const o = m[k]; m[k] = (...a) => o(...a); } arm(fs, "renameSync");',   // a parameter handed fs
    'function install({ fsMod = fs } = {}) { fsMod.openSync = null; const rp = fsMod.realpathSync; Object.defineProperty(rp, "native", { value: 1 }); }',   // a parameter defaulted to fs, a member chain of it
    'const fsAlias = fs; fsAlias.mkdirSync = null;',             // follow-up (2): an ALIAS of the binding
    'require("fs").rmSync = null;',                              // follow-up (2): a require call as the root
    'Reflect.set(fs, "statSync", null);',                        // follow-up (2): the reflect form
    'let later; later = require("fs"); later.readdirSync = null;',   // follow-up (2): an assignment after a bare declaration
    'const console2 = {}; console2.log = () => {}; function other(m) { m.x = 1; } other({});',   // not fs: no site
  ].join('\n'));
  // follow-up (2), a reader's should: each planted form ALONE is its own count (a rule that double-counts one and misses another
  // cannot hide in the total) — the parameter-defaulted install line holds two sites, the negative line none
  const PL = ["const fs = require('fs'); const P = fs.Dir.prototype;",
    'fs.writeFileSync = function () {};',                        // the binding
    'P.readSync = function () {};',                              // a member chain of it
    'function arm(m, k) { const o = m[k]; m[k] = (...a) => o(...a); } arm(fs, "renameSync");',   // a parameter handed fs
    'function install({ fsMod = fs } = {}) { fsMod.openSync = null; const rp = fsMod.realpathSync; Object.defineProperty(rp, "native", { value: 1 }); }',   // a parameter defaulted to fs, a member chain of it
    'const fsAlias = fs; fsAlias.mkdirSync = null;',             // follow-up (2): an ALIAS of the binding
    'require("fs").rmSync = null;',                              // follow-up (2): a require call as the root
    'Reflect.set(fs, "statSync", null);',                        // follow-up (2): the reflect form
    'let later; later = require("fs"); later.readdirSync = null;',   // follow-up (2): an assignment after a bare declaration
    'const console2 = {}; console2.log = () => {}; function other(m) { m.x = 1; } other({});',   // not fs: no site
  ];
  const PER = [null, 1, 1, 1, 2, 1, 1, 1, 1, 0];
  const each = PL.map((l, i) => (i === 0 ? null : (fsSites(PL[0] + '\n' + l) || []).length));
  ok(PL.length === PER.length && verdictOf(each.every((n, i) => n === PER[i])), `CONTROL: each planted form alone — ${each.slice(1).join(', ')} (want ${PER.slice(1).join(', ')})`, each);
  ok(gateOf(Array.isArray(planted)) && planted.length === 9, `CONTROL: a planted assignment to the binding, to a member chain of it, through a parameter handed fs, through one defaulted to fs, a defineProperty on a member of it — and (B-403e follow-up 2) through an alias, onto require('fs') itself, by Reflect.set, and through a bare declaration assigned later — are all found, and none elsewhere (${planted && planted.length})`, planted);
  // EACH ROW'S UNDO, run in a fresh process: after it, a write under a watched folder still drops the memo
  const LB = path.join(REPO, 'src/server/loop-blame.js');
  const undoProbe = path.join(tmpdir('vs-pool-reads-undo-'), 'undo.cjs');
  fs.writeFileSync(undoProbe, `'use strict';
const fs = require('fs'); const path = require('path');
const [rrPath, which, dir, lbPath, btPath, dgPath] = process.argv.slice(2);
const RR = require(rrPath);
if (which === 'loop-blame-first') require(lbPath).install({ fsMod: fs });     // the witness installed BEFORE the first watch
if (which === 'own-thread') require(require('path').join(require('path').dirname(rrPath), 'own-thread-fs.js')).install();   // refuses on the main thread
if (which === 'drive-gate') require(dgPath).create({ fs, readTable: () => '' }).install();   // never undone, and no synchronous call goes through it
let unwrap = null; if (which === 'boot-trace') unwrap = require(btPath).wrapSync({ ops: [], now: () => 0 });
RR.watch(dir);
if (which === 'loop-blame-after') require(lbPath).install({ fsMod: fs });     // …and AFTER it
if (unwrap) unwrap();                                                         // the row's undo
const f = path.join(dir, 'f'); fs.writeFileSync(f, 'one');
const a = RR.readText(f); fs.writeFileSync(f, 'two'); const b = RR.readText(f);
const fd = fs.openSync(path.join(dir, 'g'), 'w'); const c = RR.readText(f); fs.writeSync(fd, 'x'); fs.closeSync(fd);
fs.renameSync(path.join(dir, 'g'), f); const d = RR.readText(f);
process.stdout.write(JSON.stringify({ pass: a === 'one' && b === 'two' && c === 'two' && d === 'x', a, b, c, d }));
`);
  const undoRun = (which) => { try { return JSON.parse(execFileSync(process.execPath, [undoProbe, RRpath, which, fs.mkdtempSync(path.join(path.dirname(undoProbe), 'w-')), LB, path.join(REPO, 'src/server/boot-trace.js'), path.join(REPO, 'src/server/drive-gate.js')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch (e) { return { pass: false, err: String(e.stderr || e.message).slice(0, 200) }; } };
  const UNDOS = [['loop-blame-first', 'src/server/loop-blame.js'], ['loop-blame-after', 'src/server/loop-blame.js'], ['boot-trace', 'src/server/boot-trace.js'], ['drive-gate', 'src/server/drive-gate.js'], ['own-thread', 'src/own-thread-fs.js']];
  const undone = UNDOS.map(([w, f]) => [w, f, undoRun(w)]);
  ok(gateOf(undone.every(([, , r]) => r.pass)) && verdictOf(Object.keys(ROWS).filter((f) => f !== 'src/run-reads.js').every((f) => UNDOS.some(([, uf]) => uf === f))), `after each rowed site's install and undo (the loop witness before and after the first watch, the boot trace's window, the gate in front of a drive), a path write, a descriptor write and a rename under a watched folder still drop the memo`, undone.map(([w, , r]) => `${w}: ${JSON.stringify(r)}`));
}

// ── READ AHEAD (B-54e3, 主开发 r15710): a round that begins of itself asks its files OFF the loop, right before it decides ──
let copyNo = 0;
/** a copy of the helper (its own memo, its own list of what was asked) over a small world of its own: a flat folder of readings and two
 *  others a link leads between; `from`/`to` = the one named edit of a red copy */
const aheadWorld = (from = null, to = null, tag = 'plain') => {
  const f = from === null ? MU.write('src/run-reads.js', RR_SRC, 'ahead-' + tag + '-' + (++copyNo), { same: true }) : copyOf('src/run-reads.js', RR_SRC, from, to, 'ahead-' + tag + '-' + (++copyNo));
  const rr = require(f), root = tmpdir('vs-read-ahead-');
  const flat = path.join(root, 'usage-cache'), links = path.join(root, 'pool-links'), subs = path.join(root, 'subs');
  for (const d of [flat, links, subs, path.join(subs, 'one'), path.join(subs, 'two')]) fs.mkdirSync(d);
  const a = path.join(flat, 'a.json'), b = path.join(flat, 'b.json'), cred = path.join(subs, 'one', '.credentials.json'), link = path.join(links, 'conv');
  fs.writeFileSync(a, 'a-one'); fs.writeFileSync(b, 'b-one'); fs.writeFileSync(cred, 'sign-in one'); fs.writeFileSync(path.join(subs, 'two', '.credentials.json'), 'sign-in two');
  fs.symlinkSync(path.join(subs, 'one'), link);
  rr.watch(flat, { flat: true }); rr.watch(links); rr.watch(subs);
  const look = () => ({ a: rr.readText(a), b: rr.readText(b), link: path.basename(rr.readlink(link)), through: rr.facts(path.join(link, '.credentials.json')).text });
  return { rr, root, flat, links, subs, a, b, cred, link, look };
};
/** fs.promises with every call noted, the most out at once, and a hook that stands between an answer and the reader waiting for it */
const offLoop = (hook = null) => {
  const calls = [], o = { calls, most: 0, fsp: {} }; let out = 0;
  for (const name of ['readFile', 'readlink', 'stat', 'readdir', 'open']) o.fsp[name] = async (p, ...r) => {
    calls.push(`${name} ${p}`); out++; o.most = Math.max(o.most, out);
    let v, err = null;
    try { try { v = await fs.promises[name](p, ...r); } catch (e) { err = e; } if (hook) await hook(name, p); } finally { out--; }
    if (err) throw err; return v;
  };
  return o;
};
const asksOf = (off, p) => off.calls.filter((c) => c.endsWith(' ' + p)).length;

console.log('⑰ A ROUND\'S FILES ARE READ OFF THE LOOP — the second round of a lane asks the mount nothing on it, and decides as the synchronous pass does');
{
  const spent = (w) => { const f = path.join(w.cacheDir, w.ids[0] + '.json'), r = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ ...r, fetchedAt: Date.now() - 30e3, fiveHour: { ...r.fiveHour, utilization: 1 } })); };
  const placed = (w) => [...w.sessions.keys()].map((sid) => w.ids.indexOf(w.am.poolCurrentFor(w.P, sid)));
  const decide = (w) => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true });
  const rounds = async (rr, w) => {
    for (const d of ['pool-links', 'subs', 'usage-anchors']) rr.watch(path.join(w.dataDir, d));
    rr.watch(w.cacheDir, { flat: true });
    const lane = rr.lane('the leg\'s round', { log() { } }), out = [];
    const go = async () => { for (let i = 0; i < 3; i++) { await turn(); let c = null; const r = await lane.ahead(() => { c = countRun(w.root, () => decide(w)); }); out.push(r.ran ? c : null); } };
    if (rr === RR) await go(); else await withAsks(rr, go);
    return out;
  };
  const w = world({ S: 12, M: 6 });
  const got = await rounds(RR, w);
  ok(got.length === 3 && gateOf(got.every(Boolean)) && got[2].asks === 0 && got[2].writes.length === 0, `S=12 M=6: once a lane's round has asked its files, a later round of it asks the mount NOTHING on the loop (${got.map((c) => (c ? c.asks : 'left out')).join(' → ')} asks)`, got[2] ? got[2].worst : null);
  const seen = await (async () => { const lane = RR.lane('the leg\'s watcher', { log() { } }); await lane.ahead(() => quiet(() => decide(w))); return lane.asks(); })();
  ok(seen.some((k) => k.startsWith('text\0' + w.cacheDir + path.sep)) && seen.some((k) => k.startsWith('facts\0' + path.join(w.dataDir, 'subs'))) && seen.some((k) => k.startsWith('link\0' + path.join(w.dataDir, 'pool-links'))), `what is read ahead holds the readings, the sign-in files and the conversations' links (${seen.length} questions)`, seen.length);
  const blind = copyOf('src/run-reads.js', RR_SRC, '      for (const [k, a] of got) if (anew || !m.has(k)) { if (anew) forThis.add(a); m.set(k, a); }\n', '', 'ahead-not-laid');
  const red = await rounds(require(blind), world({ S: 12, M: 6 }));
  ok(!!red[2] && red[2].asks > 0, `RED CONTROL: a copy that reads ahead and lays nothing asks its files on the loop in every round (${red.map((c) => (c ? c.asks : 'left out')).join(' → ')})`);
  // THE SAME DECISIONS: a member with no room left; the round and the synchronous pass over two like worlds place every conversation alike
  const byRound = world({ S: 12, M: 6 }), bySync = world({ S: 12, M: 6 });
  spent(byRound); spent(bySync);
  const before = placed(bySync);
  await turn(); quiet(() => decide(bySync));
  await turn(); const r = await RR.lane('the leg\'s move', { log() { } }).ahead(() => quiet(() => decide(byRound)));
  ok(r.ran === true && JSON.stringify(placed(byRound)) === JSON.stringify(placed(bySync)) && JSON.stringify(placed(bySync)) !== JSON.stringify(before), 'a member at its limit: the round moves the same conversations to the same members as the synchronous pass does', { before, sync: placed(bySync), round: placed(byRound) });
  // …and a Codex account's sign-in goes the same road (row B-f8f8): its parser opened the file itself, so each round of its pool asked it on the loop
  const CXf = 'src/harnesses/codex.js', CX_SRC = fs.readFileSync(path.join(REPO, CXf), 'utf8'), cxRoot = tmpdir('vs-codex-ahead-'), cxDir = path.join(cxRoot, 'codex-subs', 'one'), auth = (t) => fs.writeFileSync(path.join(cxDir, 'auth.json'), JSON.stringify(t));
  fs.mkdirSync(cxDir, { recursive: true }); auth({ auth_mode: 'chatgpt', tokens: { access_token: 'made-up' } }); RR.watch(path.join(cxRoot, 'codex-subs'));
  const cxRounds = async (parse) => { const lane = RR.lane('the leg\'s codex round', { log() { } }), out = []; for (let i = 0; i < 3; i++) { await turn(); if (i === 2) auth({}); let c = null, a = null; const x = await lane.ahead(() => { c = countRun(cxRoot, () => { a = parse(cxDir); parse(cxDir); }); }); out.push(x.ran ? `${c.asks} ${a.loggedIn}` : 'left out'); } auth({ auth_mode: 'chatgpt', tokens: { access_token: 'made-up' } }); return out; };
  const cxNow = await cxRounds(require(path.join(REPO, CXf)).creds.parseAuth), cxWas = await cxRounds(require(copyOf(CXf, CX_SRC, "JSON.parse(rd.readText(file));   // a landing's", "JSON.parse(fs.readFileSync(file, 'utf-8'));   // a landing's", 'codex-opens-itself')).creds.parseAuth);
  ok(cxNow.join() === '1 true,0 true,0 false', `a Codex account's sign-in: asked once by the first round that meets it, on the loop never again, and a round sees what the file says then (${cxNow.join(' → ')})`, cxNow);
  ok(cxWas.join() === '2 true,2 true,2 false', `RED CONTROL: a copy whose parser opens the file itself asks it on the loop at every look of every round (${cxWas.join(' → ')})`, cxWas);
}

console.log('⑱ THE POOL\'S OWN ROUNDS: the 30-second pass, an owed kick and the ledger\'s warm end ask nothing on the loop once a round has run; a kick every gate holds reads no file at all and reaches the gates');
/** a copy of the engine with the named edits, one after another */
const engCopy = (edits, tag) => { const F = 'src/server/usage-pool-engine.js', most = edits.slice(0, -1).reduce((s, [a, b]) => editAnchor(s, a, b, F), ENG_SRC); return { AccountManager, engMod: require(copyOf(F, most, ...edits[edits.length - 1], tag)) }; };
/** the asks on the loop and the asks off it, over the whole of `fn` (turns of the loop in it) */
const overLoop = async (root, fn) => {
  const real = {}, offs = []; let off = 0;
  for (const k of ['readFile', 'readlink', 'stat', 'readdir', 'open']) { real[k] = fs.promises[k]; fs.promises[k] = function (p, ...r) { if (typeof p === 'string' && path.resolve(p).startsWith(root + path.sep)) { off++; offs.push(`${k} ${path.relative(root, p)}`); } return real[k].call(this, p, ...r); }; }
  counting = { root, epoch: 0, by: new Map(), writes: [] };
  const o = console.log, wa = console.warn; console.log = console.warn = () => { };
  try { await fn(); } finally { console.log = o; console.warn = wa; Object.assign(fs.promises, real); }
  const c = counting; counting = null;
  const rows = [...c.by].map(([k, m]) => [path.relative(root, k.slice(k.indexOf('\0') + 1)), [...m].map(([q, n]) => q + '×' + n).join('+')]);
  return { on: rows.length, off, offs: offs.slice(0, 8), rows: rows.slice(0, 8), under: (re) => rows.filter((r) => re.test(r[0])) };
};
const over = (w, fn) => overLoop(w.root, fn);
const fresh = (E) => { E._poolAutoLast.clear(); E._poolEvalAt.clear(); };
/** a kick of the pools and its round, to the end */
const kicked = async (E, o) => { quiet(() => E.kickPoolEval(o)); await turn(); await turn(); await E._poolRoundsSettled(); await turn(); };
const ownRounds = async (mods) => {
  let loading = null, warm = null; const whenWarm = new Promise((res) => { warm = res; });
  const w = world({ S: 6, M: 3, ledger: { ledgerLoading: () => loading, whenWarm: () => whenWarm }, ...(mods ? { mods } : {}) }), E = w.eng, decided = () => E._poolEvalAt.get(w.P) > 0;
  const passes = []; for (let i = 0; i < 3; i++) { fresh(E); passes.push(await over(w, () => E._poolPass())); }
  const passed = decided();
  fresh(E); const owed = { ...await over(w, () => kicked(E, { kick: false })), decided: decided() };
  const g0 = E._poolGateHeld.get(w.P) || 0, held = await over(w, () => kicked(E));   // that evaluation shut the kicks' gate
  const gates = { held: (E._poolGateHeld.get(w.P) || 0) - g0, again: E._poolKickTrail.has(w.P) };
  for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear();
  fresh(E); loading = { bytesLeft: 1 }; quiet(() => E.maybePoolAutoSwitchForPool(w.P)); const early = decided();   // the ledger still loads: skipped, decided at the warm's end
  const end = { ...await over(w, async () => { loading = null; warm(); for (let i = 0; i < 3; i++) await turn(); await E._poolRoundsSettled(); }), early, decided: decided() };
  return { passes, passed, owed, held, gates, end };
};
{
  const r = await ownRounds(), last = r.passes[2];
  ok(last.on === 0 && last.off > 0 && r.passed === true, `the 30-second pass: ${r.passes.map((p) => `${p.on} asks on the loop / ${p.off} off it`).join(' → ')}, and it decided the pool`, last.rows);
  ok(r.owed.on === 0 && r.owed.off > 0 && r.owed.decided === true, `an owed kick after those passes: ${r.owed.on} asks on the loop, ${r.owed.off} off it, and it decided the pool`, r.owed.rows);
  ok(r.held.on === 0 && r.held.off === 0 && r.gates.held === 1 && r.gates.again === true, `a kick that every pool's gate holds asks for no file, on the loop or off it (${r.held.on} / ${r.held.off}), and the gates had it: counted once, its one re-run armed`, { ...r.gates, rows: r.held.rows });
  ok(r.end.early === false && r.end.on === 0 && r.end.off > 0 && r.end.decided === true, `the ledger's warm end, after a decision its loading skipped: ${r.end.on} asks on the loop, ${r.end.off} off it, and it decided the pool`, r.end);
  const d = await ownRounds(engCopy([['const p = poolReads.ahead(inIt).catch(', 'const p = Promise.resolve().then(() => ({ ran: true, value: inIt() })).catch(']], 'rounds-direct'));
  ok(d.passes[2].on > 0 && d.owed.on > 0 && d.end.on > 0 && d.passed === true && d.owed.decided === true, `RED CONTROL: an engine whose rounds decide with nothing read ahead asks on the loop in its pass, its owed kick and at the warm's end (${d.passes[2].on} / ${d.owed.on} / ${d.end.on})`, { pass: d.passes[2], owed: d.owed, end: d.end });
  const e = await ownRounds(engCopy([['  onWhole: (asks, all) => {\n    poolRound(() => {\n', '  onWhole: (asks, all) => {\n    ((f) => f())(() => {\n']], 'warm-end-direct'));
  ok(e.end.on > 0 && e.end.decided === true && e.owed.on === 0, `RED CONTROL: an engine that decides at the ledger's warm end by itself asks its files on the loop (${e.end.on} asks)`, e.end);
}

// B-9a2a: THE HUB'S OWN NEW ROWS ARE ON THEIR WAY INTO ITS LEDGER (some ms): a decision that meets them is made when they are in, AS IT WAS ASKED FOR; an automatic continue waits for them
{
  const met = async (mods, act) => {
    let coming = { underWay: true, bytesLeft: null }, land = null, waited = 0; const landing = new Promise((r) => { land = r; });
    const w = world({ S: 6, M: 3, ledger: { ledgerLoading: () => null, rowsUnderWay: () => coming, rowsRead: () => { waited++; return landing; }, whenWarm: () => landing }, ...(mods ? { mods } : {}) }), E = w.eng, o = {}, decided = () => E._poolEvalAt.get(w.P) > 0;
    fresh(E); await act(w, E, o); if (o.fire) o.fire.then(() => { o.said = true; }); for (let i = 0, end = performance.now() + 5000; i < 50 || (o.fire && !o.said && !waited && performance.now() < end); i++) await turn(); o.early = decided(); o.stands = o.said ? 'answered' : 'waits'; o.waited = waited;
    await quietly(async () => { coming = null; land(); for (let i = 0; i < 3; i++) await turn(); await E._poolRoundsSettled(); if (o.fire) await o.fire; }); o.decided = decided(); delete o.fire; return o;
  };
  const quietly = async (fn) => { const l = console.log, wa = console.warn; console.log = console.warn = () => { }; try { await fn(); } finally { console.log = l; console.warn = wa; } };
  // the default was switched a moment ago, so an ask that is not forced would be turned away
  const forced = (w, E) => { E._poolAutoLast.set(w.P, Date.now()); quiet(() => E.maybePoolAutoSwitchForPool(w.P, { force: true })); }, kick = (w, E) => { E._poolAutoLast.set(w.P, Date.now()); quiet(() => E.maybePoolAutoSwitchForPool(w.P, { kick: true })); };
  const f = await met(null, forced), k = await met(null, kick), rf = await met(engCopy([['_wholeLedger.holds(poolId, { force, kick, only })', '_wholeLedger.holds(poolId)']], 'force-forgotten'), forced);
  ok(!f.early && f.decided && !k.early && !k.decided, 'a forced decision that met the rows is made, forced, once they are in; a kick is still a kick, turned away by the gate it would have met at once', { f, k });
  ok(!rf.early && !rf.decided, 'RED CONTROL: an engine that forgets how it was asked drops the forced one there', rf);
  // a stop: its own conversation leaves a spent member, and no other one is decided for it
  const spent = (w, E, o) => { const s = [...w.sessions.values()][0], nowS = Math.floor(Date.now() / 1000), at = (sid) => w.am.poolCurrentFor(w.P, sid); fs.writeFileSync(path.join(w.cacheDir, w.ids[0] + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowS + 3600 }, sevenDay: { utilization: 0.2, resetsAt: nowS + 3 * 86400 } }));
    o.on = () => ['conv-0', 'conv-3'].map((sid) => w.ids.indexOf(at(sid))); o.was = o.on(); quiet(() => E.maybePoolAutoSwitch(s, { stop: true })); o.met = o.on(); };
  const s = await met(null, spent), on = s.on(); ok(JSON.stringify(s.was) === '[0,0]' && JSON.stringify(s.met) === '[0,0]' && on[0] !== 0 && on[1] === 0, `a stop that met them: its conversation leaves the spent member once they are in (member ${on[0]}), and the other one there is not decided for it`, { was: s.was, met: s.met, on });
  // an automatic continue: the pool is decided before it is let through, never skipped
  const go = (w, E, o) => { const one = [...w.sessions.values()][0]; quiet(() => { o.fire = E.beforeAutoResumeFire('conv-0', one); }); };
  const g = await met(null, go), rg = await met(engCopy([["rows = a && a.type === 'pooled' && a.auto ? _wholeLedger.rowsIn() : null;", 'rows = null;']], 'gate-goes-on'), go);
  ok(!g.early && g.stands === 'waits' && g.decided, 'an automatic continue that meets them waits, and the pool is decided in its own call', g);
  ok(rg.stands === 'answered' && !rg.early, 'RED CONTROL: a gate that goes on lets it through with the pool\'s decision skipped', rg);
  // …only where a pool is decided there: a conversation on an account of its own, or of a pool whose record still says «by hand» (the switch is retired: no save writes it any more), waits for nothing
  const alone = (w, E, o) => { [...w.sessions.values()][0]._accountId = w.ids[1]; go(w, E, o); }, byHand = (w, E, o) => { w.am.get(w.P).auto = false; go(w, E, o); };
  const n1 = await met(null, alone), n2 = await met(null, byHand), rn = await met(engCopy([["rows = a && a.type === 'pooled' && a.auto ? _wholeLedger.rowsIn() : null;", 'rows = _wholeLedger.rowsIn();']], 'gate-waits-for-all'), alone);
  ok(n1.stands === 'answered' && n1.waited === 0 && n2.stands === 'answered' && n2.waited === 0, 'a continue of a conversation on its own account, or of a pool that is not automatic, does not wait for them', { n1, n2 });
  ok(rn.stands === 'waits' && rn.waited > 0, 'RED CONTROL: a gate that waits for every conversation holds that one too', rn);
}

console.log('⑲ THE SAME ANSWERS AND THE SAME ERRORS as the synchronous ask, kind by kind');
const kindsOf = async (A) => {
  const { rr } = A, none = path.join(A.flat, 'none.json'), shut = path.join(A.flat, 'shut.json');
  fs.writeFileSync(shut, 'shut'); fs.chmodSync(shut, 0);
  const root = typeof process.getuid === 'function' && process.getuid() === 0;   // root reads a shut file: both roads then answer its text
  const QS = [['readText', A.a], ['readText', none], ['readText', A.subs], ['readText', shut], ['readlink', A.link], ['readlink', A.a], ['readlink', none], ['stat', A.b], ['stat', none], ['readdir', A.flat], ['readdir', none], ['readdir', A.a], ['facts', A.cred], ['facts', none], ['facts', A.subs], ['facts', shut]];
  const said = (q, p) => { try { const v = rr[q](p); return JSON.stringify(q === 'stat' ? [v.mtimeMs, v.size, v.isFile()] : v); } catch (e) { return `${e.code} ${e.mtimeMs === undefined ? '-' : e.mtimeMs} ${e.size === undefined ? '-' : e.size}`; } };
  await turn(); const sync = QS.map((x) => said(...x));
  await turn(); let ahead = null, c = null;
  const r = await rr.lane('kinds', { log() { } }).ahead(() => { c = countRun(A.root, () => { ahead = QS.map((x) => said(...x)); }); });
  const differ = QS.map((x, i) => `${x[0]} ${path.relative(A.root, x[1])}: ${sync[i]} | ${ahead && ahead[i]}`).filter((_, i) => !ahead || sync[i] !== ahead[i]);
  fs.chmodSync(shut, 0o600);
  return { ran: r.ran, asks: c && c.asks, differ, sync, n: QS.length, errs: sync.filter((s) => /^E[A-Z]+ /.test(s)).length, due: root ? 9 : 11 };
};
{
  const r = await kindsOf(aheadWorld());
  ok(r.ran === true && r.asks === 0 && !r.differ.length && r.errs === r.due, `${r.n} questions (a file, one not there, a folder read as a file, a shut file, a link and what is none): each answer read ahead equals the synchronous one, code and signature with it, and none is asked again on the loop`, r);
  const x = await kindsOf(aheadWorld('} catch (e) { e.mtimeMs = st.mtimeMs; e.size = st.size; throw e; }\n    } finally { try { await fh.close(); }', '} catch (e) { throw e; }\n    } finally { try { await fh.close(); }', 'bare-error'));
  ok(x.ran === true && x.differ.length === 1 && x.differ[0].startsWith('facts subs: EISDIR'), 'RED CONTROL: a copy whose failed read carries no stat answers a folder read as a sign-in file otherwise than the synchronous ask', x.differ);
}

console.log('⑳ A WRITE OF THIS PROCESS DURING THE READ makes what it can touch be read again — never an old answer for a new one');
/** two rounds of a lane; in the second, `write` happens after every answer was read from the disk and before any reached the reader */
const tornRound = async (A, write, { always = null } = {}) => {
  let armed = false, wrote = false, waiting = 0, free = null; const all = new Promise((res) => { free = res; });
  const off = offLoop(async (name, p) => {
    if (always) { if (armed) always(p); return; }
    if (!armed || wrote) return;
    if (++waiting === 4) { wrote = true; write(); free(); }   // the lane's four calls are out: each has read, none has answered
    await all;
  });
  const lane = A.rr.lane('torn', { log() { }, fsp: off.fsp });
  await turn(); await lane.ahead(() => A.look());
  off.calls.length = 0; armed = true;
  await turn(); let c = null, v = null;
  const r = await lane.ahead(() => { c = countRun(A.root, () => { v = A.look(); }); });
  return { ran: r.ran, v, on: c ? c.asks : -1, a: asksOf(off, A.a), b: asksOf(off, A.b), link: asksOf(off, A.link), through: asksOf(off, path.join(A.link, '.credentials.json')) };
};
const pointAt = (A, to) => { const t = A.link + '.new'; fs.symlinkSync(path.join(A.subs, to), t); fs.renameSync(t, A.link); };
{
  const A = aheadWorld(), r = await tornRound(A, () => fs.writeFileSync(A.a, 'a-two'));
  ok(r.ran === true && r.v.a === 'a-two' && r.a === 2 && r.b === 1 && r.link === 1 && r.through === 1 && r.on === 0, `a reading written in the middle: that file is read again, off the loop, and no other (${r.a} / ${r.b} / ${r.link} / ${r.through} reads)`, r);
  const B = aheadWorld(), s = await tornRound(B, () => pointAt(B, 'two'));
  ok(s.ran === true && s.v.link === 'two' && s.v.through === 'sign-in two' && s.link === 2 && s.through === 2 && s.a === 1 && s.b === 1 && s.on === 0, 'a conversation\'s link re-pointed in the middle: the link and the sign-in file read THROUGH it are read again, the readings are not', s);
  const D = aheadWorld(), fd = fs.openSync(D.a, 'r+'), d = await tornRound(D, () => fs.writeSync(fd, 'a-new'));
  ok(d.ran === true && d.v.a === 'a-new' && d.a === 2 && d.b === 1, 'a write through a descriptor opened before the read began: its file is read again', d); fs.closeSync(fd);
  const F = aheadWorld(); let n = 0; const e = await tornRound(F, null, { always: (p) => { if (p === F.a) fs.writeFileSync(F.a, 'a-' + (++n)); } });
  ok(e.ran === true && e.a === 3 && e.on === 1 && e.v.a === 'a-' + n, `a file written at every read of it: read ${e.a} times, then asked once in the round itself — the newest bytes`, e);
  const G = aheadWorld('function wroteUnderRead(paths) {\n', 'function wroteUnderRead(paths) {\n  return;\n', 'deaf'), g = await tornRound(G, () => fs.writeFileSync(G.a, 'a-two'));
  ok(g.ran === true && g.v.a === 'a-one', 'RED CONTROL: a copy that hears no write during its read decides on the OLD reading', g);
  const H = aheadWorld('{ if (w === a) return true; continue; }', '{ continue; }', 'by-path-alone'), h = await tornRound(H, () => pointAt(H, 'two'));
  ok(h.ran === true && h.v.through === 'sign-in one', 'RED CONTROL: a copy that judges a write outside the readings by its path alone serves the sign-in file of the member the conversation LEFT', h);
}

console.log('㉑ A DISK THAT DOES NOT ANSWER: the round is left out inside its bound, nothing is decided, a few calls at most stand out; said once, and once when it answers');
const stuckRounds = async (A) => {
  for (let i = 0; i < 12; i++) fs.writeFileSync(path.join(A.flat, `m${i}.json`), String(i));
  let stuck = false, free = null; const answers = new Promise((res) => { free = res; });
  const off = offLoop(async () => { if (stuck) await answers; }), said = [], ran = [];
  const look = () => { ran.push(1); for (let i = 0; i < 12; i++) A.rr.readText(path.join(A.flat, `m${i}.json`)); };
  const lane = A.rr.lane('the leg', { waitMs: 60, log: (m) => said.push(m), fsp: off.fsp }), other = A.rr.lane('another', { waitMs: 60, log: () => { }, fsp: off.fsp });
  A.look(); look(); ran.length = 0;   // what the process has asked: the first round reads it ahead
  await turn(); stuck = true; off.calls.length = 0; off.most = 0;
  const c0 = { asks: 0 }, see = (fn) => () => { c0.asks += countRun(A.root, fn).asks; };
  const alive = setInterval(() => { }, 1000);   // the lane's own bound never holds a process open
  const three = [await lane.ahead(see(look)), await lane.ahead(see(look)), await other.ahead(see(look))];
  const during = { ran: ran.length, out: off.calls.length, most: off.most, said: said.length, on: c0.asks, three: three.map((r) => r.ran) };
  stuck = false; free();
  let back = { ran: false }, left = 2; for (let i = 0; i < 200 && !back.ran; i++) { back = await lane.ahead(look); if (!back.ran) left++; }
  clearInterval(alive);
  return { during, back: back.ran, ranAfter: ran.length, said, left };
};
{
  const r = await stuckRounds(aheadWorld());
  ok(gateOf(r.during.three.every((x) => x === false)) && r.during.ran === 0 && r.during.on === 0 && r.during.out <= 4 && r.during.most <= 4 && r.during.said === 1, `three rounds of two lanes over a disk that does not answer: all left out, nothing run, nothing asked on the loop, ${r.during.out} calls out in all, said once`, r.during);
  ok(r.back === true && r.ranAfter === 1 && r.said.length === 2 && r.said[1].includes(`rounds left out: ${r.left}`) && !/\//.test(r.said.join('')), 'the files answer again: the next round runs and says how many were left out — a count and the round\'s name, no path', r.said);
  const m = await stuckRounds(aheadWorld('const AT_ONCE = 4;', 'const AT_ONCE = 64;', 'all-at-once'));
  ok(m.during.most > 4, `RED CONTROL: a copy without the bound of calls has ${m.during.most} out on a disk that does not answer`, m.during);
  const n = await stuckRounds(aheadWorld('if (rd) rd.got.clear(); resolve(null); }, waitMs);', 'resolve({ value: land(new Map()) }); }, waitMs);', 'runs-anyway'));
  ok(n.during.on > 0, `RED CONTROL: a copy that runs its round at the bound asks its files on the loop (${n.during.on} asks)`, n.during);
}

console.log('㉒ WHAT IS READ AHEAD: a file no round asked before is asked once on the loop and read ahead from then on; what fails in a round is thrown to its asker and the next round runs');
const learns = async (A) => {
  const off = offLoop(), lane = A.rr.lane('learns', { log() { }, fsp: off.fsp }), late = path.join(A.flat, 'late.json');
  const go = async () => { let c = null; await turn(); await lane.ahead(() => { c = countRun(A.root, () => { A.rr.readText(A.a); A.rr.readText(late); }); }); return c.asks; };
  fs.writeFileSync(late, 'late');
  const n = [await go(), await go()];
  let threw = null; try { await lane.ahead(() => { throw new Error('the round failed'); }); } catch (e) { threw = e.message; }
  n.push(await go());
  return { n, threw };
};
/** a file asked eleven minutes ago and one asked now: which of them a new lane's first round reads → the times each was read off the loop */
const firstList = async (A) => {
  const off = offLoop(), realNow = Date.now;
  A.rr.readText(A.a); await turn();
  Date.now = () => realNow() + 11 * 60e3;
  try { A.rr.readText(A.b); await turn(); await A.rr.lane('begins late', { log() { }, fsp: off.fsp }).ahead(() => { }); } finally { Date.now = realNow; }
  return [asksOf(off, A.a), asksOf(off, A.b)];
};
{
  const r = await learns(aheadWorld());
  ok(r.n.join() === '2,0,0' && r.threw === 'the round failed', `a lane that never ran, over files nobody asked: ${r.n.join(' → ')} asks on the loop; a round's own error reaches its asker and the lane goes on`, r);
  const x = await learns(aheadWorld('  if (recorder) recorder.set(k, t);\n', '', 'learns-nothing'));
  ok(x.n[1] === 2 && x.threw === 'the round failed', `RED CONTROL: a copy that keeps no list of what its round asked asks on the loop every time (${x.n.join(' → ')})`, x);
  const f = await firstList(aheadWorld()), g = await firstList(aheadWorld('.filter(([, at]) => at >= kept)', '', 'first-list-whole'));
  ok(f.join() === '0,1' && g.join() === '1,1', `a lane's first round reads what this process asked in the last ten minutes and no older question (${f.join(' / ')} reads; RED CONTROL: the whole list reads both, ${g.join(' / ')})`, { f, g });
}

/** the readings asked off the loop and not answered until free(): a disk that hangs; how many are asked, and how often `file` was read */
const holdReadings = (w, file = null) => {
  const real = fs.promises.readFile, h = { out: 0, file: 0 }; let held = true, free = null; const answers = new Promise((res) => { free = res; });
  fs.promises.readFile = async function (p, ...r) {
    const at = typeof p === 'string' ? path.resolve(p) : '';
    if (file && at === file) h.file++;
    if (held && at.startsWith(w.cacheDir + path.sep)) { h.out++; await answers; }
    return real.call(this, p, ...r);
  };
  const alive = setInterval(() => { }, 1000);   // the lane's own bound never holds a process open
  h.free = () => { held = false; free(); };
  h.undo = () => { h.free(); clearInterval(alive); fs.promises.readFile = real; };
  return h;
};
/** how many whole evaluations of the stand-in pool ran since (each stamps the kicks' gate once) */
const evaluations = (w) => { const m = w.eng._poolEvalAt, n = { of: 0 }, set = m.set; m.set = function (k, v) { if (k === w.P) n.of++; return set.call(this, k, v); }; return n; };

console.log('㉓ A KICKED ROUND WHOSE FILES DO NOT ANSWER: left out, nothing decided; what a kick owes beside the pools is done all the same, and the next ask decides');
const leftOutKick = async (edits, tag) => {
  const shortF = copyOf('src/run-reads.js', RR_SRC, 'const ROUND_WAIT_MS = 10e3;', 'const ROUND_WAIT_MS = 200;', 'short-' + tag), short = require(shortF);
  const mods = engCopy([["const RR = require('../run-reads.js');", `const RR = require(${JSON.stringify(shortF)});`], ...edits], 'left-out-' + tag);
  return withAsks(short, async () => {
    let swept = 0;
    const w = world({ S: 4, M: 3, mods, triesHeld: true, todos: () => { if (/sweepResetCreditAsks/.test(new Error().stack)) swept++; return null; } }), E = w.eng;
    for (const d of ['pool-links', 'subs', 'usage-anchors']) short.watch(path.join(w.dataDir, d));
    const said = [], o = console.log, wa = console.warn; console.log = () => { }; console.warn = (m) => said.push(String(m));
    let h = null;
    try {
      await kicked(E, { kick: false });   // its lane learns the files
      h = holdReadings(w, path.join(w.dataDir, 'reset-credit-tries.json'));
      const n = evaluations(w), s0 = swept, l0 = said.length;
      await kicked(E, { kick: false });
      const during = { decided: n.of, out: h.out, swept: swept - s0, tries: h.file, said: said.slice(l0).filter((m) => /this round is left out/.test(m)).length };
      h.free();
      let asks = 0; while (asks < 100 && !n.of) { asks++; await kicked(E, { kick: false }); }
      return { during, after: n.of, asks };
    } finally { if (h) h.undo(); console.log = o; console.warn = wa; }
  });
};
{
  const r = await leftOutKick([], 'plain');
  ok(r.during.decided === 0 && r.during.out > 0 && r.during.out <= 4 && r.during.said === 1, `an owed kick over files that do not answer: nothing decided, ${r.during.out} reads out, said once`, r);
  ok(r.during.swept === 1 && r.during.tries === 1, 'the round left out, and yet the asks whose carrier is gone are swept and the held attempts file is read again, once each', r.during);
  ok(r.after === 1, `the files answer: a later ask decides, once (after ${r.asks} asks)`, r);
  const p = await leftOutKick([['if (_poolEvalPending === pass) _poolEvalPending = null; if (!ran) afterKick(); });', 'if (!ran) afterKick(); });']], 'mark-stays');
  ok(p.during.decided === 0 && p.during.swept === 1 && p.after === 0 && p.asks === 100, 'RED CONTROL: an engine that keeps the mark of the kick it left out never decides again: every later ask rides a round that is not there', p);
  const q = await leftOutKick([[' if (!ran) afterKick(); });', ' });']], 'owes-nothing');
  ok(q.during.swept === 0 && q.during.tries === 0 && q.after === 1, 'RED CONTROL: an engine whose left-out round drops them too sweeps nothing and reads no attempts', q);
}

console.log('㉔ AN OWED ASK MADE WHILE A KICKED ROUND READS ITS FILES rides that round: one evaluation, and no kick any more');
const owedMeanwhile = async (mods) => {
  const w = world({ S: 4, M: 3, ...(mods ? { mods } : {}) }), E = w.eng, o = console.log, wa = console.warn; let h = null; console.log = console.warn = () => { };
  try {
    await kicked(E, { kick: false }); fresh(E);
    h = holdReadings(w);
    quiet(() => E.kickPoolEval());
    for (let i = 0; i < 4000 && !h.out; i++) await new Promise((res) => setTimeout(res, 5));   // until the round reads: two seconds were too few for a crowded machine (row B-802b)
    const reads = h.out;
    Map.prototype.set.call(E._poolEvalAt, w.P, Date.now());   // the kicks' gate shuts meanwhile: a kick would be held now, an owed ask is not
    const n = evaluations(w), g0 = E._poolGateHeld.get(w.P) || 0;
    quiet(() => E.kickPoolEval({ kick: false }));
    h.free(); await turn(); await E._poolRoundsSettled(); await turn(); await turn(); await E._poolRoundsSettled();
    return { reads, evaluated: n.of, held: (E._poolGateHeld.get(w.P) || 0) - g0 };
  } finally { if (h) h.undo(); console.log = o; console.warn = wa; for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear(); }
};
{
  const r = await owedMeanwhile();
  ok(r.reads > 0 && r.evaluated === 1 && r.held === 0, `a compaction's end while a usage record's round reads: ${r.evaluated} evaluation, held by no gate`, r);
  const x = await owedMeanwhile(engCopy([['{ if (!kick) _poolEvalPending.kick = false; return; }', '{ return; }']], 'owed-unheard'));
  ok(x.reads > 0 && x.evaluated === 0 && x.held === 1, 'RED CONTROL: an engine that does not hear it runs the round as a kick, and the gate holds it', x);
}

console.log('㉕ WHAT A PAGE SHOWS OF AN ACCOUNT\'S READING COMES FROM THE FOLDER\'S KEPT REPLY — nothing asked on the loop; what decides asks the file');
{
  const UW = require(path.join(REPO, 'src/usage-cache-write.js')), UF = require(path.join(REPO, 'src/usage-cache-folder.js'));
  const quietly = async (fn) => { const o = console.log, wa = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = o; console.warn = wa; } };
  const w = world({ S: 4, M: 3 }), E = w.eng, folder = UF.forDir(w.cacheDir), [A, B] = w.ids, fileOf = (id) => path.join(w.cacheDir, id + '.json');
  const at = (id) => { const r = E.shownUsageCache(id); return r && r.fetchedAt; }, shut = (id) => { fs.rmSync(fileOf(id), { recursive: true, force: true }); fs.mkdirSync(fileOf(id)); }, put = (id, t) => { fs.rmSync(fileOf(id), { recursive: true, force: true }); fs.writeFileSync(fileOf(id), JSON.stringify({ fetchedAt: t, source: 'on-demand', fiveHour: { utilization: 0.5, resetsAt: Math.floor(Date.now() / 1000) + 3600 } })); };
  await folder.fresh(); await turn();
  const show = (X, W0) => { for (const id of W0.ids) X.shownUsageCache(id); for (const s of W0.sessions.values()) X.shownCacheFactsOf(s); };
  const READINGS = /^data\/usage-cache(\/|$)/, shown = await overLoop(w.root, async () => show(E, w)), files = shown.under(READINGS);
  ok(files.length === 0 && w.ids.every((id) => typeof at(id) === 'number'), `every member's reading and every conversation's cache facts, as a list shows them: ${files.length} asks of the readings on the loop`, files);
  const judged = await overLoop(w.root, async () => { E.cacheFactsOf([...w.sessions.values()][0]); });
  ok(judged.under(READINGS).length === 1, `the same facts for the pool's own hold ask the account's file (${judged.under(READINGS).length})`, judged.rows);
  { // a TTL the conversation's own record stated decides alone: its account's file is not read for it
    const s = { ...[...w.sessions.values()][0], _lastRequestAt: Date.now() - 1000, _cacheFact: { ttlSec: 3600 } };
    await turn(); let f = null; const n = await overLoop(w.root, async () => { f = E.cacheFactsOf(s); });
    ok(f.ttlSource === 'record' && f.cacheTtlSec === 3600 && n.under(READINGS).length === 0, 'a conversation whose last record stated its cache\'s time: no reading is asked for it', { f, rows: n.rows });
  }
  const t1 = Date.now() - 5000;
  quiet(() => UW.writeCacheObject({ cacheDir: w.cacheDir, key: A, obj: { fetchedAt: t1, source: 'on-demand', fiveHour: { utilization: 0.4, resetsAt: Math.floor(Date.now() / 1000) + 3600 } }, source: 'on-demand' }));
  ok(at(A) === t1, 'a reading the hub writes is shown in the same turn');
  const t2 = Date.now() - 4000, was = at(B); put(B, t2);
  const before = at(B); await folder.fresh();
  ok(before === was && at(B) === t2, 'a reading another process writes is shown from the folder\'s next refresh on, never before');
  // AN ACCOUNT THAT DOES NOT READ: null, never an old reading; its file asked anew off the loop, once a reply, and what that read finds stands
  // (torn bytes are no such file any more, B-574d U2a: the hub holds the text and puts it in their place — test-usage-held-text ⑤)
  shut(B); await quietly(() => folder.fresh());
  const five = await overLoop(w.root, async () => { for (let i = 0; i < 5; i++) at(B); await E._shownReadsSettled(); });
  ok(at(B) === null && five.under(READINGS).length === 0 && five.off === 1 && !!UW.readingUnread(B), `a file that cannot be read: shown as no reading, looked at once off the loop however often it is shown (${five.under(READINGS).length} on / ${five.off} off), and the account is marked unread`, five.rows);
  ok(E.shownUsageCache(B, { orUnread: true }) === UW.UNREAD_READING && E.shownUsageCache('sub-nobody', { orUnread: true }) === null, '…and a caller that must tell «not read now» from «none» is told (`orUnread`)');
  // the file reads again. UNSHOWN UNTIL IT WAS LOOKED AT ANEW, and either look counts: the folder's own refresh where it began after the mark (its `endMarks`), else the account's own
  put(B, t2); const nobody = at(B), marked = UW.readingUnread(B).at;
  while (Date.now() <= marked) await turn();   // the refresh begins after the mark, whatever the machine's pace: in one and the same millisecond it ends none
  await quietly(() => folder.fresh());
  ok(nobody === null && !UW.readingUnread(B) && at(B) === t2, 'the file reads again: a marked account stays unshown until its file was looked at anew; the folder\'s next refresh reads it whole, its mark is lifted and it is shown at once', { nobody, unread: UW.readingUnread(B), at: at(B) });
  shut(B); await quietly(() => folder.fresh());
  const real = Date.now; Date.now = () => real() + 60e3; try { at(B); await quietly(() => E._shownReadsSettled()); } finally { Date.now = real; }   // marked AFTER the next refresh began
  put(B, t2); await quietly(() => folder.fresh());
  let held; const own = await overLoop(w.root, async () => { held = at(B); await E._shownReadsSettled(); });
  ok(held === null && own.off === 1 && !UW.readingUnread(B) && at(B) === t2, '…a mark younger than the refresh is not ended by it: the account stays unshown until its own look, off the loop, and is shown after it', { held, off: own.off, offs: own.offs, unread: UW.readingUnread(B), at: at(B) });
  { // round 553 (b): a file the folder's reply could not read, readable again: the look that reads it hands the folder what it read — shown at once, no refresh waited for
    const back = async (v, { answered = true } = {}) => {
      const id = v.ids[2], f = path.join(v.cacheDir, id + '.json'), fw = UF.forDir(v.cacheDir), t3 = Date.now() - 3000, now = () => { const r = v.eng.shownUsageCache(id); return r && r.fetchedAt; };
      fs.rmSync(f); fs.mkdirSync(f); await quietly(() => fw.fresh()); fs.rmdirSync(f); fs.writeFileSync(f, JSON.stringify({ fetchedAt: t3, source: 'on-demand' }));
      const reply = fw.reply(), asks = fw.reply; if (!answered) fw.reply = () => null;   // as a folder that never answered: only the hub's own writes are kept then
      try { const first = now(); await quietly(() => v.eng._shownReadsSettled()); return { first, then: now() === t3, sameReply: asks() === reply }; } finally { fw.reply = asks; }
    };
    const early = world({ S: 1, M: 3, mods: { AccountManager, engMod: require(copyOf('src/server/usage-pool-engine.js', ENG_SRC, ' && usageFolder.reply() && usageFolder.kept(name).unread)', ' && usageFolder.kept(name).unread)', 'look-before-the-folder')) } }); await turn();
    const b3 = await back(w, { answered: false }), b4 = await back(early, { answered: false });
    ok(b3.first === null && b3.then === false && b4.then === true, 'while the folder has never answered, a look hands on nothing (what is kept then is the hub\'s own writes alone); RED CONTROL: a copy without that condition lays the file\'s text among them', { b3, b4 });
    const b1 = await back(w), keepsIt = world({ S: 1, M: 3, mods: { AccountManager, engMod: require(copyOf('src/server/usage-pool-engine.js', ENG_SRC, ' && usageFolder.kept(name).unread) usageFolder.found(name, RR.readText(file));', ') { }', 'look-kept-to-itself')) } }); await turn();
    const b2 = await back(keepsIt);
    ok(b1.first === null && b1.then === true && b1.sameReply && b2.first === null && b2.then === false && b2.sameReply, 'a file that could not be read and reads again is shown as soon as it was looked at anew; RED CONTROL: a copy whose look keeps what it read to itself shows nothing until the next refresh', { b1, b2 });
  }
  { // the folder's own four answers
    const d = path.join(tmpdir('vs-kept-'), 'usage-cache'); fs.mkdirSync(path.join(d, 'dir.json'), { recursive: true }); fs.writeFileSync(path.join(d, 'a.json'), '{"fetchedAt":1}');
    const r = quiet(() => UF.create(d, { log() { } })), none = quiet(() => UF.create(path.join(d, 'a.json'), { log() { } }));   // `none`: a folder that never listed
    ok(r.kept('a.json').text === '{"fetchedAt":1}' && r.kept('b.json').none === true && r.kept('dir.json').unread === 'EISDIR' && none.kept('a.json').unread === 'ENOTDIR', 'the folder\'s reply on one file: its text · not there · could not be read · the folder never answered', [r.kept('b.json'), r.kept('dir.json'), none.kept('a.json')]);
    { // round 553 (h): a folder that has never answered — the hub's own write is shown all the same (the file holds it), until the first reply says what is there
      const early = async (F) => {
        const d2 = path.join(tmpdir('vs-kept-'), 'usage-cache'); fs.mkdirSync(d2); fs.writeFileSync(path.join(d2, 'e.json'), '{"fetchedAt":3}');
        let shut = true; const fsp = { readdir: async (p) => { if (shut) throw Object.assign(new Error('the storage does not answer'), { code: 'EIO' }); return fs.promises.readdir(p); }, readFile: (...a) => fs.promises.readFile(...a) };
        const x = F.create(d2, { fsp, fillSync: false, log() { } }), at0 = x.kept('e.json'); x.noteWritten('e.json', '{"fetchedAt":2}'); const mine = x.kept('e.json'); await x.refresh(); const still = x.kept('e.json'); shut = false; await x.refresh();
        return [at0.unread, mine.text, still.text, x.kept('e.json').text, x.kept('f.json').none];
      };
      const e1 = await early(UF), UFS = fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), e2 = await early(require(copyOf('src/usage-cache-folder.js', UFS, ' else early.set(n, text);', '', 'no-early-writes')));
      ok(e1.join('|') === 'not-replying|{"fetchedAt":2}|{"fetchedAt":2}|{"fetchedAt":3}|true' && e2[1] === undefined, 'a folder that has not answered yet: the hub\'s own write is shown, through a refresh that fails, until the first reply; RED CONTROL: a copy that drops it shows nothing (a wall\'s word would call its window unknown)', { e1, e2 });
    }
    const U = UW.UNREAD_READING;
    ok(UW.shownReading(r.kept('b.json'), 'leg-b') === null && UW.shownReading(r.kept('dir.json'), 'leg-dir') === U && UW.shownReading(none.kept('a.json'), 'leg-a') === U && !UW.readingUnread('leg-dir'), '…told apart: no reading is null, a file or a folder that does not answer is UNREAD, and nobody is marked by showing');
  }
  { // AN ACCOUNT WHOSE READINGS WAIT to be written is not read now, whatever the reply holds — and whatever became of its mark (the marks are bounded: another 256 accounts' push the oldest out)
    const WSRC = fs.readFileSync(path.join(REPO, 'src/usage-cache-write.js'), 'utf8'), waits = (M) => quiet(() => {
      const d = path.join(tmpdir('vs-owed-'), 'usage-cache'), k = 'sub-waits1', f = path.join(d, k + '.json'); fs.mkdirSync(f, { recursive: true });
      const r = M.writeCacheObject({ cacheDir: d, key: k, obj: { fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.4, resetsAt: Math.floor(Date.now() / 1000) + 3600 } }, source: 'on-demand' }), marked = !!M.readingUnread(k);
      for (let i = 0; i < 257; i++) M.readReading(f, 'sub-other' + i);
      return { refused: r.unread === true, marked, mark: !!M.readingUnread(k), shown: M.shownReading({ text: '{"fetchedAt":1}' }, k) === M.UNREAD_READING };
    });
    const o1 = waits(require(MU.write('src/usage-cache-write.js', WSRC, 'waits', { same: true }))), o2 = waits(require(copyOf('src/usage-cache-write.js', WSRC, 'if (k != null && (_unread.has(k) || _owed.has(k))) return UNREAD_READING;', 'if (k != null && _unread.has(k)) return UNREAD_READING;', 'waits-unsaid')));
    ok(o1.refused && o1.marked && !o1.mark && o1.shown === true && o2.mark === false && o2.shown === false, 'an account whose reading waits is not shown as read, its mark there or not; RED CONTROL: a copy that asks the mark alone shows the older one', { o1, o2 });
  }
  { // …AND ITS FILE, TORN OR GONE BY THE TIME IT IS READ, is started again with them: the read that finds it so writes them (nothing else would: the usage answer passes that account over)
    const WSRC = fs.readFileSync(path.join(REPO, 'src/usage-cache-write.js'), 'utf8'), left = (M) => quiet(() => ['torn', 'gone', 'shut'].map((how) => {
      const d = path.join(tmpdir('vs-owed-'), 'usage-cache'), k = 'sub-left-' + how, f = path.join(d, k + '.json'), t = Date.now(); fs.mkdirSync(f, { recursive: true });
      M.writeCacheObject({ cacheDir: d, key: k, obj: { fetchedAt: t, source: 'on-demand', fiveHour: { utilization: 0.4, resetsAt: Math.floor(t / 1000) + 3600 } }, source: 'on-demand' });
      if (how !== 'shut') fs.rmdirSync(f); if (how === 'torn') fs.writeFileSync(f, '{torn');
      const r = M.readReading(f, k), said = r === M.UNREAD_READING ? 'not read' : r === null ? 'none' : r.fetchedAt === t ? 'written' : 'other';
      return `${how}: ${said}, ${M.readingsWait(k)} waiting${M.readingUnread(k) ? ', marked' : ''}`;
    }).join(' · '));
    const l1 = left(require(MU.write('src/usage-cache-write.js', WSRC, 'left', { same: true }))), l2 = left(require(copyOf('src/usage-cache-write.js', WSRC, "!(e instanceof SyntaxError || (e && e.code === 'ENOENT'))) return failed(e);", 'true) return failed(e);', 'left-waiting')));
    ok(l1 === 'torn: written, 0 waiting · gone: written, 0 waiting · shut: not read, 1 waiting, marked', `a reading waits and its file is torn, or gone: the next read writes it and answers it; one that still cannot be read keeps it waiting (${l1})`, l1);
    ok(l2 === 'torn: not read, 1 waiting, marked · gone: none, 1 waiting, marked · shut: not read, 1 waiting, marked', `RED CONTROL: a copy that goes back at every failed read leaves both waiting, and says of the second that there is no reading (${l2})`, l2);
  }
  { // THE USAGE ANSWER AND THE CLAIM over an account not read now (round 553 (d) and (e)), through the REAL routes
    const RT = 'src/usage-routes.js', RTS = fs.readFileSync(path.join(REPO, RT), 'utf8');
    const answers = async (routesMod) => {
      const x = world({ S: 1, M: 2 }), X = x.eng, fx = UF.forDir(x.cacheDir), routes = {}, SI = globalThis.setInterval, now0 = Date.now, fileIn = (k) => path.join(x.cacheDir, k + '.json'), T = Date.now(), live = new Map();
      const five = (u, t) => ({ fetchedAt: t, source: 'on-demand', fiveHour: { utilization: u, resetsAt: Math.floor(T / 1000) + 3600 } }), write = (k, u, t, backend) => quiet(() => UW.writeCacheObject({ cacheDir: x.cacheDir, key: k, obj: five(u, t), source: 'on-demand', backend }));
      const app = { get: (p, ...h) => { routes['GET ' + p] = h[h.length - 1]; }, post: (p, ...h) => { routes['POST ' + p] = h[h.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
      const own = { codexGlobalStatus: () => ({ loggedIn: false, email: null }), subscriptionStatus: () => ({ loggedIn: false, email: null }), machineLogin: () => ({ loggedIn: false, email: null }), machineLoginNow: async () => null, codexLoginNow: async () => null, subCredsPath: () => path.join(x.root, 'none', '.credentials.json'), usageToken: () => null };   // never the machine's own logins
      const accounts = new Proxy(x.am, { get: (t, k) => (k in own ? own[k] : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) });
      globalThis.setInterval = () => ({ unref() { }, ref() { } });   // no pass of its own: each is asked here
      // a Codex account whose file another hand writes right after its reading was shown: newer than what was shown, and than the live conversation's own
      const cxOld = 'cxs-' + '00112233aabb', inode = () => fs.statSync(fileIn(cxOld), { bigint: true }).ino, overtaken = () => { fs.writeFileSync(fileIn(cxOld), newer); return inode(); }; let moved = null, newer = null;   // (past this process: its own writes say so to the kept reply)
      try { await quietly(() => routesMod.setupUsage({ app, accounts, hosts: { list: () => [] }, usageHistory: null, activeSessions: live, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), shownUsageCache: (k, o) => { const r = X.shownUsageCache(k, o); if (k === cxOld && !moved) moved = overtaken(); return r; }, USAGE_CACHE_FILE: path.join(x.dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: x.cacheDir, CODEX_SESSIONS_DIR: path.join(x.root, 'codex'), META_DIR: path.join(x.dataDir, 'session-meta'), AVAILABLE_MODELS: { claude: [] }, BUFFERS_DIR: path.join(x.dataDir, 'buffers'), probeUsageForAccountKey: null, CLAUDE_CMD: '/bin/false' })); } finally { globalThis.setInterval = SI; }
      const call = (name, req = {}) => quietly(() => new Promise((res) => { const a = { code: 200 }, r = { status(c) { a.code = c; return r; }, set() { return r; }, setHeader() { }, json(b) { a.body = b; res(a); return r; } }; routes[name]({ headers: {}, params: {}, query: {}, body: {}, ...req }, r); }));
      const claim = async (id) => { const a = await call('POST /api/accounts/:id/reset-claim', { params: { id }, body: { lanes: 'all' } }); return a.body.ok ? 'marked' : `${a.code} ${a.body.code}`; };
      // a Codex account whose file does not parse and has nothing waiting, its live conversation's side file holding a reading
      const cxTorn = 'cxs-' + 'ba9876543210', side = path.join(x.dataDir, 'buffers', 'leg-codex.json'); fs.mkdirSync(path.dirname(side), { recursive: true });
      fs.writeFileSync(side, JSON.stringify({ rateLimits: { limitId: 'codex', primary: { usedPercent: 30, windowDurationMins: 300, resetsAt: Math.floor(T / 1000) + 3600 } }, rateLimitsFetchedAt: T })); fs.writeFileSync(fileIn(cxTorn), '{torn');
      live.set('leg-codex', { backend: 'codex', mode: 'chat', _accountId: cxTorn, createdAt: T - 1000 }); await require(path.join(REPO, 'src/server/side-facts.js')).loadSideFile(side);
      const side3 = path.join(x.dataDir, 'buffers', 'leg-codex-3.json'); const cxAt = 'cxs-' + '00112233aabc'; write(cxAt, 0.9, T + 5000, 'codex'); newer = fs.readFileSync(fileIn(cxAt), 'utf8'); fs.rmSync(fileIn(cxAt)); write(cxOld, 0.1, T - 9000, 'codex');
      fs.writeFileSync(side3, JSON.stringify({ rateLimits: { limitId: 'codex', primary: { usedPercent: 20, windowDurationMins: 300, resetsAt: Math.floor(T / 1000) + 3600 } }, rateLimitsFetchedAt: T - 1000 }));
      live.set('leg-codex-3', { backend: 'codex', mode: 'chat', _accountId: cxOld, createdAt: T - 1000 }); await require(path.join(REPO, 'src/server/side-facts.js')).loadSideFile(side3);
      const [none, torn, waits] = ['none', 'torn', 'waits'].map((n) => x.am.createSubscription({ name: 'Late ' + n }).id);
      fs.writeFileSync(fileIn(torn), '{torn'); await quietly(() => fx.fresh());
      write(waits, 0.5, T); fs.rmSync(fileIn(waits)); fs.mkdirSync(fileIn(waits)); write(waits, 0.6, T + 1);   // a reading the reply holds, and a newer one that waits
      const claims = [await claim(none), await claim(torn), await claim(waits)];
      // the write-through: an account whose file cannot be read, one reading of it waiting — three answers, half a minute apart (one that reads and cannot be
      // written waits for nobody any more, B-574d U2a: the hub holds the reading, test-usage-held-text ③)
      const cx = 'cxs-' + '0123456789ab'; write(cx, 0.4, T, 'codex'); const text = fs.readFileSync(fileIn(cx), 'utf8'); fs.rmSync(fileIn(cx)); fs.mkdirSync(fileIn(cx)); write(cx, 0.6, T + 2, 'codex');
      // …and its live conversation holds one newer than the file's: the look that passes over a file as new already (B-54e3 H2, `seededAt`) does not answer here, the waiting one does
      const side2 = path.join(x.dataDir, 'buffers', 'leg-codex-2.json'); fs.writeFileSync(side2, JSON.stringify({ rateLimits: { limitId: 'codex', primary: { usedPercent: 50, windowDurationMins: 300, resetsAt: Math.floor(T / 1000) + 3600 } }, rateLimitsFetchedAt: T + 1 }));
      live.set('leg-codex-2', { backend: 'codex', mode: 'chat', _accountId: cx, createdAt: T - 1000 }); await require(path.join(REPO, 'src/server/side-facts.js')).loadSideFile(side2);
      const owed = [], count = () => (UW.readingUnread(cx) || { owed: 0 }).owed; owed.push(count());
      try { for (let i = 1; i <= 3; i++) { Date.now = () => now0() + i * 31000; await call('GET /api/usage'); await quietly(() => X._shownReadsSettled()); owed.push(count()); } } finally { Date.now = now0; }
      fs.rmdirSync(fileIn(cx)); fs.writeFileSync(fileIn(cx), text);
      await quietly(() => fx.fresh()); X.shownUsageCache(cx); await quietly(() => X._shownReadsSettled()); const end = X.shownUsageCache(cx);
      const mended = (() => { try { return JSON.parse(fs.readFileSync(fileIn(cxTorn), 'utf8')).fetchedAt === T; } catch { return false; } })();
      const stood = (() => { const j = JSON.parse(fs.readFileSync(fileIn(cxOld), 'utf8')); return !!moved && j.fetchedAt === T + 5000 && j.fiveHour.utilization === 0.9 && inode() === moved; })();
      return { claims, owed, landed: count() === 0 && !!end && end.fetchedAt === T + 2, mended, moved: !!moved, stood };
    };
    const red = (from, to, tag) => answers(require(copyOf(RT, RTS, from, to, tag)));
    const a1 = await answers(require(path.join(REPO, RT)));
    ok(a1.claims.join() === '409 no-reading,409 reading-not-read,marked', 'a claim on an account with no reading, on one not read just now, and on one whose newer reading waits: told apart by name, and the third is judged by the reading its file held', a1.claims);
    ok(a1.owed.join() === '1,1,1,1' && a1.landed, `an account whose file cannot be read, one reading of it waiting: three usage answers later ${a1.owed[3]} waits (nothing is laid behind it), and it is written once the file reads`, a1);
    const OWED = '    if (usageWrite.readingsWait(key)) continue;', r4 = await red(OWED, '    if (cur === usageWrite.UNREAD_READING) continue;', 'torn-stays');
    ok(a1.mended && !r4.mended && r4.owed.join() === '1,1,1,1', 'a Codex reading file that does not parse, nothing waiting for it: the usage answer writes the live conversation\'s reading, which starts the file again; RED CONTROL: a copy that passes over every account not read leaves it torn', { mended: a1.mended, red: r4 });
    const r5 = await red(", backend: 'codex', onlyNewer: true,", ", backend: 'codex',", 'shown-decides');
    ok(a1.moved && a1.stood && r5.moved && !r5.stood, 'a Codex reading written by another hand right after the kept one was shown: the live conversation\'s older reading writes nothing over it; RED CONTROL: a copy that goes by what was shown writes the file again', { real: [a1.moved, a1.stood], red: [r5.moved, r5.stood] });
    const r1 = await red(OWED, '', 'writes-through'), r2 = await red('  if (raw === usageWrite.UNREAD_READING) raw = usageWrite.shownReading(usageFolder.kept(usageWrite.cacheFileName(key)), null);', '', 'claim-waits'), r3 = await red("  if (raw === usageWrite.UNREAD_READING) return res.status(409)", "  if (raw === 'never') return res.status(409)", 'claim-unsaid');
    ok(r1.owed.join() === '1,2,3,4', `RED CONTROL: a copy that writes through all the same lays the conversation's reading behind the waiting one at each answer (${r1.owed.join(' → ')}; at eight the oldest goes)`, r1.owed);
    ok(r2.claims[2] === '409 reading-not-read' && r3.claims[1] === '409 no-reading', 'RED CONTROL: a copy that does not look at what the reply holds refuses the third; one without the refusal by name tells the second it has no reading yet', { r2: r2.claims, r3: r3.claims });
  }
  const eager = copyOf('src/server/usage-pool-engine.js', ENG_SRC, '  const r = usageWrite.shownReading(usageFolder.kept(name), id);\n', '  const r = readRawReading(id);\n', 'shows-the-file');
  const wr = world({ S: 4, M: 3, mods: { AccountManager, engMod: require(eager) } }); await turn();
  const red = await overLoop(wr.root, async () => show(wr.eng, wr));
  ok(red.under(READINGS).length > 0, `RED CONTROL: a copy that shows the file asks it on the loop (${red.under(READINGS).length} asks)`);
  const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), AR = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  const SRVC = SRV.split('\n').map((l) => l.replace(/\s\/\/\s.*$/, '')).join('\n');   // (the literal's line ends in a comment that says the name too)
  ok(gateOf(/\n  engine: \{[^\n]*\bshownUsageCache\b/.test(SRVC)) && !/\n  engine: \{[^\n]*\bshownUsageCache\b/.test(SRVC.replace(/(\n  engine: \{[^\n]*)\bshownUsageCache, /, '$1')) && AR.includes("const shownOf = typeof engine.shownUsageCache === 'function' ? (key, o) => engine.shownUsageCache(key, o) : null;"), 'the engine\'s own entry of the shown reading is in the literal the account routes read it from: without that name both after-the-fact usage reads fall back to the disk on the loop, and nothing else says so');
  ok(gateOf(/setupSessions\(\{[^\n]*cacheFactsOf: shownCacheFactsOf,/.test(SRV)) && gateOf(/setupUsage\(\{[^\n]*\bshownUsageCache\b/.test(SRV)) && gateOf(/readCacheFor: \(k\) => shownUsageCache\(k\)/.test(SRV)) && AR.split('return null; } }, shownOf,').length === 3,
    'the hub hands these readers to the session list, the usage answer, the bulk resume\'s cost and the two after-the-fact usage reads');
  // WHO ASKS IT: it is for showing. A switch, a spend, a hold and the base of a write ask the file — so a new asker is named here with what it shows
  const ASKERS = [
    ['src/server/usage-pool-engine.js', /\bshownUsageCache\((?!id, \{ orUnread = false)/, 3, 'a wall\'s word (is the window unknown), its room line, the on-demand Codex answer'],
    ['src/server/usage-pool-engine.js', /read: shownUsageCache\b/, 1, 'the session list\'s cache facts'],
    ['src/usage-routes.js', /\bshownOf\(/, 5, 'is this reading newer, the claim\'s fallback answer, the on-demand rows, since when the figure on the page stands (a press that got an old answer), another machine\'s own Codex login beside its row (r19564)'],
    ['src/server/stream-wall.js', /\bshown\(/, 2, 'has a read been made since this wall, its room line'],
    ['src/server/after-turn-read.js', /\bshown\(/, 1, 'when an account with no door record was last read: the floor\'s base'],
    ['server.js', /\bshownUsageCache\(/, 1, 'the bulk resume\'s cost, as its dialog shows it']];
  // …AND NO FILE BUT THESE NAMES IT AT ALL: the tree is walked (src and server.js, comments aside), every mention counted
  // (the door, what it is made of — `shownReading` over the folder's `kept` — and, in the files it is handed to, the name it has there)
  // account-usage-routes 7: + the «sign in again» press takes WHOSE ACCOUNT the row's reading names (.468, account-identity completedBefore), never a figure: a look half a minute old says the same of it, and one not known asks the person
  const NAMED = { 'server.js': 6, 'src/server/usage-pool-engine.js': 11, 'src/server/account-usage-routes.js': 7, 'src/usage-routes.js': 11, 'src/usage-cache-write.js': 2, 'src/server/stream-wall.js': 3, 'src/server/after-turn-read.js': 3 };
  const HANDED = new Set(['src/server/account-usage-routes.js', 'src/usage-routes.js', 'src/server/stream-wall.js', 'src/server/after-turn-read.js']);   // `shownOf` here; other files use that word for other things
  const mentions = (t, f) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\s\/\/\s.*$/, '')).join('\n').match(HANDED.has(f) ? /\b(?:shownUsageCache|shownCacheFactsOf|shownReading|shownOf)\b|\busageFolder\.kept\(/g : /\b(?:shownUsageCache|shownCacheFactsOf|shownReading)\b|\busageFolder\.kept\(/g) || [];
  const jsUnder = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? jsUnder(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  const tree = {}; for (const f of [path.join(REPO, 'server.js'), ...jsUnder(path.join(REPO, 'src'))]) { const r = path.relative(REPO, f), n = mentions(fs.readFileSync(f, 'utf8'), r).length; if (n) tree[r] = n; }   // walked once
  const naming = (more = {}) => Object.entries({ ...tree, ...Object.fromEntries(Object.entries(more).map(([r, t]) => [r, mentions(fs.readFileSync(path.join(REPO, r), 'utf8') + t, r).length])) }).sort().join(' ');
  const want = Object.entries(NAMED).sort().join(' '), seen = naming(), more = [['src/server/spend-guard.js', 'engine.shownUsageCache(key)'], ['src/server/spend-guard.js', 'usageWrite.shownReading(folder.kept(n), key)'], ['src/server/usage-pool-engine.js', 'usageFolder.kept(n).text'], ['src/server/account-usage-routes.js', '{ shownOf }']].map(([f, t]) => naming({ [f]: `\nconst r = ${t};\n` }));
  ok(seen === want && more.every((m) => m !== want), 'no other file of the tree names a shown reading, and none of these names it once more than is written here; RED CONTROLS: the spend guard asking the door or making a reading of the reply itself, the engine asking the reply past its door, the hub handing it to a third road are each seen', { seen, want });
  const askers = ASKERS.map(([f, re, n]) => [f, n, fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && re.test(l)).length]);
  ok(askers.every(([, n, got]) => n === got), `every asker of a shown reading is named with what it shows (${ASKERS.length} rows): a switch, a spend, a hold and a write\'s base ask the file`, askers.filter(([, n, got]) => n !== got));
}

console.log('㉖ AN ACCOUNT\'S TWO WINDOW FILES ARE READ ONCE AND THEN HELD — this process is their one writer; a judgement of the file reads the file');
{
  const UWp = path.join(REPO, 'src/usage-cache-write.js'), UW = require(UWp), RL = require(path.join(REPO, 'src/reading-lag.js')), WS = require(path.join(REPO, 'src/window-stamp.js'));
  const w = world({ S: 2, M: 5 }), E = w.eng, [A, B] = w.ids, wk = Math.floor(Date.now() / 1000) + 3 * 86400, stampOf = (r) => JSON.stringify({ sevenDay: r, fiveHour: null, scoped: {}, at: Date.now(), source: 'api' });
  for (const id of w.ids) { fs.writeFileSync(path.join(w.cacheDir, RL.windowSidecarName(id)), stampOf(wk)); fs.writeFileSync(path.join(w.cacheDir, RL.apiWindowSidecarName(id)), JSON.stringify({ sevenDay: wk, scoped: {}, at: Date.now(), ring: [] })); }
  const SIDE = /\/\.(window|apiwin)-/, realNow = Date.now; let ahead = 0; Date.now = () => realNow() + ahead;   // the guard's own five-second memo runs out between two asks
  try {
    const ask = async () => { ahead += 6000; await turn(); return (await overLoop(w.root, async () => { E.establishedWindows(); for (const id of w.ids) E.apiDerivedWindow(id); })).under(SIDE); };
    const n = [await ask(), await ask(), await ask()];
    const both = w.ids.flatMap((id) => [RL.windowSidecarName(id), RL.apiWindowSidecarName(id)]), first = n[0].map(([f]) => path.basename(f));
    ok(both.every((f) => first.includes(f)) && n[0].every(([, how]) => how === 'readFileSync×1') && n[1].length === 0 && n[2].length === 0 && w.ids.every((id) => E.establishedWindows()[id].sevenDay === wk && E.apiDerivedWindow(id).sevenDay === wk), `every account's window and its witness, asked every few seconds: ${n.map((x) => x.length).join(' → ')} asks on the loop for ${w.ids.length} accounts and their pool, each file once`, n);
    quiet(() => { WS.writeWindowStamp(w.cacheDir, A, { sevenDay: wk + 86400, fiveHour: null, scoped: {}, at: Date.now(), source: 'api' }, null); UW.writeSidecar(w.cacheDir, RL.apiWindowSidecarName(A), { sevenDay: wk + 86400, scoped: {}, at: Date.now(), ring: [] }); });
    const own = await ask();
    ok(own.length === 0 && E.establishedWindows()[A].sevenDay === wk + 86400 && E.apiDerivedWindow(A).sevenDay === wk + 86400, 'a window the hub writes is what the next ask answers, with no read');
    fs.writeFileSync(path.join(w.cacheDir, RL.windowSidecarName(B)), stampOf(wk + 2 * 86400));   // by hand, behind the hub's back
    const held = WS.readWindowStamp(w.cacheDir, B).sevenDay, onDisk = WS.readWindowStamp(w.cacheDir, B, { fresh: true }).sevenDay, after = WS.readWindowStamp(w.cacheDir, B).sevenDay;
    ok(held === wk && onDisk === wk + 2 * 86400 && after === onDisk, 'a judgement of the file (`fresh`) reads the disk, and what it found is what every later ask answers');
    { // round 553 (c): the machine login's own reading, there and not readable at the last refresh — the guard still knows its window (a name outside the roster has no other door to it)
      const UF = require(path.join(REPO, 'src/usage-cache-folder.js')), hush = async (fn) => { const o = console.log, wa = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = o; console.warn = wa; } };
      const known = async (mods) => { const v = world({ S: 1, M: 2, ...(mods ? { mods } : {}) }), fv = UF.forDir(v.cacheDir), g = path.join(v.cacheDir, '__global__.json'), has = () => { ahead += 6000; return !!v.eng.establishedWindows().__global__; };
        fs.writeFileSync(g, '{"fetchedAt":1}'); fs.writeFileSync(path.join(v.cacheDir, RL.windowSidecarName('__global__')), stampOf(wk)); await hush(() => fv.fresh()); const out = [has()];
        fs.rmSync(g); fs.mkdirSync(g); await hush(() => fv.fresh()); out.push(has()); fs.rmdirSync(g); await hush(() => fv.fresh()); await hush(() => fv.fresh()); out.push(has()); return out.join(); };   // (gone: at the second pass without it, B-574d U2a)
      const k1 = await known(), k2 = await known({ AccountManager, engMod: require(copyOf('src/server/usage-pool-engine.js', ENG_SRC, 'usageFolder.names() :', 'usageFolder.via.readdir(USAGE_CACHE_DIR) :', 'names-only-read')) });
      ok(k1 === 'true,true,false' && k2 === 'true,false,false', 'a reading the folder could not read keeps its name, and its account its window; a file that is gone does not; RED CONTROL: a copy that takes the names from what was read loses the window meanwhile', { k1, k2 });
    }
  } finally { Date.now = realNow; }
  { // THE IDENTITY REPAIR JUDGES THE FILE AND SAYS WHAT IT WROTE: the witness held in memory is right, the file (changed behind the hub's back) is not
    const RPF = 'src/reading-repair.js', RPS = fs.readFileSync(path.join(REPO, RPF), 'utf8'), H = 3600e3;
    const repaired = (M) => {
      const dataDir = path.join(tmpdir('vs-side-rep-'), 'data'), cache = path.join(dataDir, 'usage-cache'), k = 'sub-sideleg1', t = Date.now(), mine = Math.floor(t / 1000) + 3 * 86400, other = Math.floor(t / 1000) + 6 * 86400 + 16 * 3600, g = path.join(cache, RL.apiWindowSidecarName(k));
      for (const q of ['usage-cache', 'usage-anchors', 'archive']) fs.mkdirSync(path.join(dataDir, q), { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'usage-anchors', 'anchors-org_side.ndjson'), [40, 36, 30, 24, 18].map((h, i) => JSON.stringify({ ts: t - h * H, fetchedAt: t - h * H, source: i ? 'rate-limit-event' : 'on-demand', accountId: k, identityKey: 'org_side', buckets: { fiveHour: { u: 0.3, resetsAt: Math.floor((t - h * H) / 1000) + 7200 }, sevenDay: { u: 0.1 + 0.02 * i, resetsAt: mine }, scopedWeekly: [] }, prevFetchedAt: null, elapsedSec: null, costSince: null })).join('\n') + '\n');
      fs.writeFileSync(path.join(cache, k + '.json'), JSON.stringify({ fetchedAt: t - H, source: 'on-demand', sevenDay: { utilization: 0.18, resetsAt: mine }, scopedWeekly: [] }));
      const lay = (v) => fs.writeFileSync(g, JSON.stringify({ sevenDay: v, scoped: {}, at: t, ring: [] })); lay(mine); UW.readSidecar(g); lay(other);
      const rep = quiet(() => M.repairSidecarsByApiPhase({ dataDir, accounts: [{ id: k, name: 'Side', type: 'subscription', backend: 'claude' }], id: 'leg' })), row = rep.identities.find((x) => x.key === k) || {};
      return [row.apiwin, JSON.parse(fs.readFileSync(g, 'utf8')).sevenDay === mine, UW.readSidecar(g).sevenDay === mine].join();
    };
    const p1 = repaired(require(path.join(REPO, RPF))), p2 = repaired(require(copyOf(RPF, RPS, ' _usageWrite.noteWritten(apiwinPath, witness);', '', 'repair-unsaid'))), p3 = repaired(require(copyOf(RPF, RPS, '_usageWrite.readSidecar(f, { fresh: true })', '_usageWrite.readSidecar(f)', 'repair-from-memory')));
    ok(p1 === 'restamped,true,true', 'the identity repair reads the witness of the disk, writes the right one, and what the hub holds is that one', p1);
    ok(p2 === 'restamped,true,false' && p3 === 'kept,false,true', 'RED CONTROL: a repair that does not say its write leaves the hub on the witness from before it; one that judges what is held leaves the wrong file as it is', { p2, p3 });
  }
  const legs = (M) => {
    const d = tmpdir('vs-side-'), f = path.join(d, '.window-x'), g = path.join(d, '.apiwin-y'), s = path.join(d, '.slot-z'), J = (v) => JSON.stringify(v), out = {};
    const code = (p) => { try { return M.readSidecar(p); } catch (e) { return e.code || e.name; } }, val = (p) => { const x = code(p); return x && typeof x === 'object' ? x.v : x; };
    out.none = code(f); fs.writeFileSync(f, J({ v: 1 })); out.noneKept = code(f);   // «not there» is an answer that stands until this process writes
    M.writeSidecar(d, '.window-x', { v: 2 }); out.written = val(f);
    { const mine = code(f); if (typeof mine === 'object') mine.v = 99; out.apart = val(f); }   // what one asker does to its answer reaches no other
    fs.mkdirSync(g); out.failed = code(g); fs.rmdirSync(g); fs.writeFileSync(g, '{torn'); out.torn = code(g); fs.writeFileSync(g, J({ v: 3 })); out.read = val(g);   // neither a failed read nor torn bytes are held
    fs.writeFileSync(s, J({ v: 4 })); out.slot = [val(s)]; fs.writeFileSync(s, J({ v: 5 })); out.slot.push(val(s));
    return out;
  };
  const r = legs(UW);
  ok(r.none === 'ENOENT' && r.noneKept === 'ENOENT' && r.written === 2 && r.apart === 2 && r.failed === 'EISDIR' && r.torn === 'SyntaxError' && r.read === 3 && r.slot.join() === '4,5', 'what is held: a text that parsed, or «not there»; never a failed read, never torn bytes, never another side file; each ask its own copy', r);
  const WSRC = fs.readFileSync(UWp, 'utf8'), KEEP = '  if (KEPT_SIDE_RE.test(path.basename(String(file)))) keepSide(path.resolve(String(file)), String(text));';
  const deaf = legs(require(copyOf('src/usage-cache-write.js', WSRC, KEEP, '', 'side-deaf')));
  ok(deaf.written === 'ENOENT', 'RED CONTROL: a copy that does not hear its own write goes on answering what it read before it', deaf);
  const forgets = copyOf('src/usage-cache-write.js', WSRC, '  if (!fresh && _keptSide.has(f)) {', '  if (false) {', 'side-forgets'), F = require(forgets), saved = UW.readSidecar;
  const wf = world({ S: 2, M: 5 }); for (const id of wf.ids) fs.writeFileSync(path.join(wf.cacheDir, RL.windowSidecarName(id)), stampOf(wk));
  UW.readSidecar = F.readSidecar;
  try { for (const id of wf.ids) WS.readWindowStamp(wf.cacheDir, id); const n = countRun(wf.root, () => { for (const id of wf.ids) WS.readWindowStamp(wf.cacheDir, id); }); ok(n.asks === wf.ids.length, `RED CONTROL: a copy that holds nothing reads every account's file at every ask (${n.asks})`); }
  finally { UW.readSidecar = saved; }
}

console.log('㉗ THE LIST OF CONVERSATIONS ASKS NO LINK OF THE DISK — whom a conversation bills is shown from memory, the same answer as its link\'s after every writer');
{
  // one list: what each conversation's row asks (server.js sessionAuth, the payload's fallback fact, the poll's cache facts)
  const list = (w, shown, eng = w.eng) => { for (const [sid, s] of w.sessions) { w.am.poolMemberOfSession(w.P, s, sid, { shown }); eng.hasOwnPoolLink(w.P, sid, { shown }); w.am.poolCurrent(w.P, { shown }); eng.fallbackFactOf(sid, Date.now(), { shown }); (shown ? eng.shownCacheFactsOf : eng.cacheFactsOf)(s); } };
  const w = world({ S: 12, M: 4 }); await w.am.displaySettled(); await turn();
  quiet(() => list(w, true)); await w.eng._shownReadsSettled(); await turn();   // an account not looked at yet is looked at off the loop (㉕)
  const mem = countRun(w.root, () => list(w, true)); await turn();
  const disk = countRun(w.root, () => list(w, false));
  ok(mem.asks === 0 && disk.asks >= 12, `a list over 12 conversations asks the disk nothing on the loop (${mem.asks}); the same rows by their links ask it ${disk.asks} times, a link a conversation at least`, mem.worst);

  // THE SAME ANSWER: the member, the hold and its origin, the own link, the default — by the links on the disk, and as a list shows them
  const ownOf = (am, P, sid) => { try { fs.lstatSync(am.sessionPoolLinkPath(P, sid)); return true; } catch { return !!am.unplacedOf(P, sid); } };
  // (every row as a list shows it FIRST: a reader of the link itself corrects what the lists show)
  const rowsOf = (am, P, ss) => { const [m, d] = [true, false].map((shown) => ss.map((s) => { const r = am.poolMemberOfSession(P, s, null, { shown }); return JSON.stringify([r.id, r.held, r.origin, shown ? am.linkShown(P, s._webuiId).own : ownOf(am, P, s._webuiId), am.poolCurrent(P, { shown })]); })); return ss.map((s, i) => ({ sid: s._webuiId, d: d[i], m: m[i], same: d[i] === m[i] })); };
  const S = (P, sid, more = {}) => ({ backend: 'claude', mode: 'chat', _webuiId: sid, _accountId: P, createdAt: Date.now(), ...more });
  const AMf = path.join(REPO, 'src/accounts.js'), AM_SRC = fs.readFileSync(AMf, 'utf8'), MAT = require(path.join(REPO, 'src/account-material.js'));
  const OTHER = { id: 'pv-link-other', kind: 'openai-chat', label: 'Other', models: [{ id: 'o-1' }], modelsSource: 'manual' };
  /** the links' beat over this store, by hand (src/server/pool-links-beat.js; its legs are test-pool-links-kept's): the runtime's own calls off the loop */
  const beatFor = (am, P, ss = [], { readlink = (p) => fs.promises.readlink(p) } = {}) => require(path.join(REPO, 'src/server/pool-links-beat.js')).create({ accounts: am, door: { readlink, names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => ss.map((s) => ({ poolId: P, sessKey: s._webuiId })), log() { }, warn() { }, set: () => null, clear() { } });
  /** every writer of a link in turn → { step: the rows that part } (a step whose rows all agree is no entry) */
  const writers = async (AMC, { beats = true } = {}) => {
    const v = world({ S: 0, M: 3, mods: { AccountManager: AMC, engMod } }), am = v.am, P = v.P, [A, B, C] = v.ids, out = {}, said = {};
    const ss = ['own', 'moved', 'follows', 'device', 'gone', 'last'].map((k) => S(P, 'sess-' + k));
    const step = async (name, fn) => { await turn(); await quiet(fn); const r = rowsOf(am, P, ss); said[name] = r.map((x) => x.d); const bad = r.filter((x) => !x.same); if (bad.length) out[name] = bad; };
    beatFor(am, P);   // the read a device's word asks for
    await step('a start', () => { am.ensureSessionPoolLink(P, 'sess-own', A); am.ensureSessionPoolLink(P, 'sess-moved', A); am.ensureSessionPoolLink(P, 'sess-device', A); });
    await step('a switch', () => { am.ensureSessionPoolLink(P, 'sess-moved', B, { why: 'auto-switch' }); });
    await step('the default moves', () => { am.setPoolTarget(P, B); });
    await step('the default and every link', () => { am.setPoolTarget(P, A, { sweepSessionLinks: true, skipSessKeys: new Set(['sess-own']) }); });
    await step('a device moved a link and says so', async () => { const lp = am.sessionPoolLinkPath(P, 'sess-device'); MAT.repointPoolSymlink(lp, am.subDir(C), null); am.noteDeviceRepoint({ link: lp, poolId: P, from: am.subDir(A), to: C, at: Date.now() }); await am.linkSettled(P, 'sess-device'); });
    await step('a device\'s older word comes late', async () => { am.noteDeviceRepoint({ link: am.sessionPoolLinkPath(P, 'sess-own'), poolId: P, from: am.subDir(A), to: C, at: Date.now() - 3600e3 }); await am.linkSettled(P, 'sess-own'); });
    await step('the slot record cannot be written', () => { const st = am.slotTransitions, f = st.file, d = path.join(v.dataDir, 'not-a-file'); fs.mkdirSync(d); st.file = d; try { am.ensureSessionPoolLink(P, 'sess-moved', C, { why: 'auto-switch' }); } finally { st.file = f; } });
    await step('a conversation ends', () => { am.ensureSessionPoolLink(P, 'sess-gone', B); am.dropSessionPoolLink(P, 'sess-gone', fs.unlinkSync); });
    await step('its member is removed and nobody of its provider is left', () => { am.setProviderLookup((x) => (x && x.id === B ? OTHER : null)); am.ensureSessionPoolLink(P, 'sess-last', B); am.remove(B); });
    const mark = JSON.parse(JSON.stringify(am.get(P).unplaced || null));
    await step('it is placed again', () => { am.ensureSessionPoolLink(P, 'sess-last', A, { why: 'pin' }); });
    // A START: a new store over the same folders. Before its first beat the record answers; the beat then reads the links themselves
    await am.persisted();
    // …and before anybody asked whether that conversation is placed again: its mark, taken down by whoever asks, stands in the accounts file
    { const kept = JSON.parse(fs.readFileSync(am._file, 'utf8')); kept.accounts.find((x) => x.id === P).unplaced = mark; fs.writeFileSync(am._file, JSON.stringify(kept)); said.mark = !!(mark && mark.links && mark.links['sess-last']); }
    const lp = am.sessionPoolLinkPath(P, 'sess-own'), am2 = quiet(() => new AMC({ dataDir: v.dataDir }));
    await am2.displaySettled(); await turn();
    // (not asked: the one whose row could not be written, and the one that ENDED: its link went with it and the record keeps its last row, but no list holds it)
    { const r = rowsOf(am2, P, ss.filter((s) => !['sess-moved', 'sess-gone'].includes(s._webuiId))).filter((x) => !x.same); if (r.length) out['a start, before the first beat'] = r; }
    MAT.repointPoolSymlink(lp, am2.subDir(C), null);   // a device moved it while the hub was down, and has not said so yet
    quiet(() => am2.slotTransitions.record({ sessionId: 'sess-follows', poolId: P, from: A, to: C, why: 'auto-switch' }));   // …and the record has a row of a link that is gone
    let told = 0; am2._onSessionLinks = () => { told++; };
    quiet(() => am2.sweepSessionPoolLinks(new Set(ss.map((s) => s._webuiId)))); if (beats) await beatFor(am2, P, ss).beat(); await turn();
    { const r = rowsOf(am2, P, ss).filter((x) => !x.same); if (r.length) out['a start, after the first beat'] = r; }
    // a link that could not be read at the first beat: the record goes on answering for the conversation not read
    const am3 = quiet(() => new AMC({ dataDir: v.dataDir })); await am3.displaySettled(); await turn();
    await beatFor(am3, P, ss, { readlink: async (p) => { if (path.resolve(p) === path.resolve(lp)) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return fs.promises.readlink(p); } }).beat();
    said.unread = am3.linkShown(P, 'sess-own'); said.told = told; said.C = C; said.A = A;
    return { out, said };
  };
  const g = await writers(AccountManager);
  ok(Object.keys(g.out).length === 0, 'after every writer — a start, a switch, the default\'s move with and without the links, a device\'s word and its late one, a record that cannot be written, an end, a removal that leaves nobody, a new placement, a hub\'s start before and after its first beat — a list shows what the links say', g.out);
  ok(new Set(Object.values(g.said).filter(Array.isArray).map((x) => x.join())).size === 7, 'CONTROL: the steps are real — the links\' own answers move from step to step', g.said);
  ok(g.said.mark, 'CONTROL: the start read the mark of the conversation that was placed again');
  ok(g.said.told >= 1 && g.said.unread.own === true && g.said.unread.id === g.said.C, 'the first beat tells the pages what it found changed; a link it could not read is still answered by the record, never as a follower of the default', { told: g.said.told, unread: g.said.unread });
  const deaf = require(MU.write('src/accounts.js', editAnchor(AM_SRC, '    if (poolId) this._links.wrote(poolId, this._linkName(sessionId), to);\n', '', 'src/accounts.js'), 'link-deaf')).AccountManager;
  const r1 = await writers(deaf);
  ok(!!r1.out['the slot record cannot be written'], 'RED CONTROL: a copy whose writers keep nothing shows the member before, where the record could not be written', Object.keys(r1.out));
  const markFirst = require(MU.write('src/accounts.js', editAnchor(AM_SRC, "row(sessKey, mark ? Number(mark.at) || 0 : 0) : null;", "(mark ? null : row(sessKey)) : null;", 'src/accounts.js'), 'link-mark-first')).AccountManager;
  const r3 = await writers(markFirst);
  ok((r3.out['a start, before the first beat'] || []).map((x) => x.sid).join() === 'sess-last', 'RED CONTROL: a copy that believes the mark over the record\'s later row shows a conversation placed again as one nobody holds, until the first beat', r3.out);
  const r2 = await writers(AccountManager, { beats: false });
  ok(!!r2.out['a start, after the first beat'], 'RED CONTROL: a hub that reads no link at the start shows a conversation whose link is gone on the member the record last named', Object.keys(r2.out));

  const LANDS = /\n    this\._landLink\(poolId, sessKey, err \? [^\n]*RR\.begunAt\('link', at\)\);\n/;   // _readLink's own landing
  // ANOTHER HAND ON THE FOLDER: a link moved, a link taken away and the default moved, with no word to this process. The lists show what was kept until
  // something that decides reads the link itself (the pools' round, a turn's end); from then on they show the link, and the pages are told once
  const byHand = async (AMC) => {
    const v = world({ S: 0, M: 3, mods: { AccountManager: AMC, engMod } }), am = v.am, P = v.P, [A, B, C] = v.ids, moved = S(P, 'sess-hand'), away = S(P, 'sess-away'), f = S(P, 'sess-f');
    quiet(() => { am.ensureSessionPoolLink(P, 'sess-hand', A); am.ensureSessionPoolLink(P, 'sess-away', B); am.setPoolTarget(P, A); am.sweepSessionPoolLinks(new Set(['sess-hand', 'sess-away'])); }); await turn(); await turn();
    let told = 0; am._onSessionLinks = () => { told++; };
    const shown = () => [am.linkShown(P, 'sess-hand').id, am.linkShown(P, 'sess-away').id, am.linkShown(P, 'sess-away').own, am.poolCurrent(P, { shown: true })].join();
    MAT.repointPoolSymlink(am.sessionPoolLinkPath(P, 'sess-hand'), am.subDir(C), null); fs.unlinkSync(am.sessionPoolLinkPath(P, 'sess-away')); MAT.repointPoolSymlink(am._poolLinkDir(am.get(P)), am.subDir(B), null); await turn();
    const before = shown(), toldBefore = told, r = rowsOf(am, P, [moved, away, f]); await turn(); await turn();
    const again = rowsOf(am, P, [moved, away, f]).filter((x) => !x.same).map((x) => x.sid); await turn(); await turn();
    return { before, kept: [A, B, true, A].join(), after: shown(), links: [C, B, false, B].join(), parted: r.filter((x) => !x.same).length, again, told: told - toldBefore };
  };
  const h = await byHand(AccountManager);
  ok(h.before === h.kept && h.parted === 3 && h.after === h.links && h.again.length === 0 && h.told === 1, 'a link moved, one taken away and the default moved by another hand: shown as kept until a decision reads the links, then as they are, the pages told once', h);
  const never = require(MU.write('src/accounts.js', editAnchor(AM_SRC, LANDS, '\n', 'src/accounts.js'), 'link-never-corrected')).AccountManager;
  const hn = await byHand(never);
  ok(hn.after === hn.kept && hn.again.length === 3 && hn.told === 0, 'RED CONTROL: a copy whose decisions correct nothing goes on showing what was kept', hn);

  // THE KEEPER'S ROADS (主开发 r16514, r16525), each with a copy that takes it wrong. clock: the hub's clock steps back an hour — a switch made then
  // and what a decision reads of a link then hold, and a device's late word replaces neither. away: a link taken away while the hub was
  // down, before any beat has read it — found gone, it is shown as gone. default: a pool's own link taken away, or naming no account.
  // nobody: a conversation's own link that names no account: nobody is named, and nobody is shown. over: a link the start's sweep took away itself, read by
  // somebody before it: its conversation follows the default. removed: a removed pool leaves nothing kept. once: the start's sweep asks no link of the disk
  // ended: an ended conversation's link is removed OFF the loop (r15881, r16656). Until that has landed the lists go on showing it, whoever reads it
  // meanwhile; from the landing on it is shown gone, the pages told, also where another hand took the file first
  // (absent) — and one whose removal failed, or was refused with a throw, stays as it is
  const roads = async (AMC) => {
    const v = world({ S: 0, M: 3, mods: { AccountManager: AMC, engMod } }), am = v.am, P = v.P, [A, B, C] = v.ids, all = ['sess-clock', 'sess-seen', 'sess-away', 'sess-nobody'], out = {};
    quiet(() => { for (const k of [...all, 'sess-over']) am.ensureSessionPoolLink(P, k, B); am.setPoolTarget(P, A); });
    { const real = Date.now; Date.now = () => real() - 3600e3;
      try { quiet(() => am.ensureSessionPoolLink(P, 'sess-clock', C)); MAT.repointPoolSymlink(am.sessionPoolLinkPath(P, 'sess-seen'), am.subDir(C), null); quiet(() => am.poolCurrentFor(P, 'sess-seen')); } finally { Date.now = real; }
      quiet(() => am.noteDeviceRepoint({ link: am.sessionPoolLinkPath(P, 'sess-clock'), poolId: P, from: am.subDir(B), to: A, at: real() - 1800e3 }));
      out.clock = [am.linkShown(P, 'sess-clock').id, am.linkShown(P, 'sess-seen').id].join() === [C, C].join(); }
    await turn(); await am.persisted();
    fs.unlinkSync(am.sessionPoolLinkPath(P, 'sess-away'));
    const am2 = quiet(() => new AMC({ dataDir: v.dataDir })); await am2.displaySettled(); await turn(); await turn();
    let told = 0; am2._onSessionLinks = () => { told++; };
    const see = (k) => { const x = am2.linkShown(P, k); return [x.id, x.own].join(); };
    const before = see('sess-away'); quiet(() => { am2.poolCurrentFor(P, 'sess-away'); am2.poolCurrentFor(P, 'sess-away'); }); await turn(); await turn();
    out.away = before === [B, true].join() && see('sess-away') === [A, false].join() && told === 1;
    quiet(() => am2.poolCurrentFor(P, 'sess-over')); const over = see('sess-over');   // its conversation has ended: the sweep takes its link
    const start = countRun(v.root, () => am2.sweepSessionPoolLinks(new Set(all))); await turn(); await turn();
    const perLink = {}; for (const r of start.rows) if (r.p.includes(`${path.sep}pool-links${path.sep}`) && r.m.get('readlinkSync')) perLink[path.basename(r.p)] = (perLink[path.basename(r.p)] || 0) + r.m.get('readlinkSync');
    out.once = Object.keys(perLink).length === 0;
    out.over = !fs.existsSync(am2.sessionPoolLinkPath(P, 'sess-over')) && over === [B, true].join() && see('sess-over') === [A, false].join();
    MAT.repointPoolSymlink(am2.sessionPoolLinkPath(P, 'sess-nobody'), am2.subDir('sub-of-nobody'), null); told = 0;
    const nob = [see('sess-nobody')]; quiet(() => { nob.push(am2.poolCurrentFor(P, 'sess-nobody'), am2.poolCurrentFor(P, 'sess-nobody')); }); await turn(); await turn(); nob.push(see('sess-nobody'));
    out.nobody = nob.join('|') === [[B, true].join(), '', '', [null, true].join()].join('|') && told === 1;
    const lp = am2._poolLinkDir(am2.get(P)), dflt = () => am2.poolCurrent(P, { shown: true }), seen = []; told = 0;
    const by = async (fn) => { fn(); seen.push(dflt()); quiet(() => { am2.poolCurrent(P); am2.poolCurrent(P); }); await turn(); await turn(); seen.push(dflt()); };
    await by(() => fs.unlinkSync(lp)); await by(() => MAT.repointPoolSymlink(lp, am2.subDir(B), null)); await by(() => MAT.repointPoolSymlink(lp, am2.subDir('sub-of-nobody'), null));
    out.default = seen.map(String).join() === [A, null, null, B, B, null].map(String).join() && told === 3;
    const keptOf = () => (am2._links.facts(P) || { links: 0 }).links, had = keptOf(); quiet(() => am2.remove(P));
    out.removed = had >= 3 && keptOf() === 0;
    const went = [];
    { const w = world({ S: 0, M: 2, mods: { AccountManager: AMC, engMod } }), [A2, B2] = w.ids, ks = ['sess-ends', 'sess-stays', 'sess-absent', 'sess-throws'], lands = {};
      quiet(() => { w.am.setPoolTarget(w.P, A2); for (const k of ks) w.am.ensureSessionPoolLink(w.P, k, B2); w.am.sweepSessionPoolLinks(new Set(ks)); }); await turn(); await turn();
      let told2 = 0; w.am._onSessionLinks = () => { told2++; };
      const all = () => ks.map((k) => { const x = w.am.linkShown(w.P, k); return [x.id === B2 ? 'B' : x.id === A2 ? 'A' : x.id, x.own].join(); }).join(' ');
      for (const k of ks) w.am.dropSessionPoolLink(w.P, k, (f) => { const p = new Promise((res, rej) => { lands[k] = () => { if (k === 'sess-stays') return res({ removed: false, why: 'EACCES' }); if (k === 'sess-throws') return rej(new Error('made up')); fs.unlinkSync(f); if (k === 'sess-absent') return res({ removed: false, why: 'absent' }); res({ removed: true, why: null }); }; }); p.catch(() => {}); return p; });   // (a copy that hears no landing leaves no rejection here)
      went.push(all(), ks.map((k) => w.am.linkKnown(w.P, k).unknown || 'known').join()); const start = w.am.linkReadBegins(); quiet(() => ks.forEach((k) => w.am.poolCurrentFor(w.P, k))); await turn(); await turn(); went.push(all()); const toldAt = told2;
      ks.forEach((k) => lands[k]()); await turn(); await turn(); went.push(all());
      w.am.linkLanded(w.P, 'sess-ends', { to: B2 }, start, { why: 'beat-check' }); went.push(all(), told2 - toldAt); }   // a read that began while the removal was out, and lands behind it
    out.ended = went.join('; ') === 'B,true B,true B,true B,true; writing,writing,writing,writing; B,true B,true B,true B,true; A,false B,true A,false B,true; A,false B,true A,false B,true; 1';
    return { bad: Object.keys(out).filter((k) => !out[k]).join(), before, over, nob, seen, told, perLink, had, went };
  };
  const rd = await roads(AccountManager);
  ok(rd.bad === '', 'the hub\'s clock stepped back, a link gone before anything read it, one the sweep took, a conversation\'s own link that names no account, a pool\'s own link gone or naming no account, a pool removed, an ended conversation\'s link removed off the loop: the lists show what the links say, told once each; the start\'s sweep asks no link', rd);
  for (const [road, from, to, words, tag = road] of [
    ['clock', 'this._links.word(poolId, this._linkName(sessionId), to)) this._askLink', '(this._links.wrote(poolId, this._linkName(sessionId), to), false)) this._askLink', 'believes a device\'s late word shows a member the link has left'],
    ['away', 'this._links.shown(poolId, name) === raw) return', '(this._links.shown(poolId, name) || null) === raw) return', 'takes «never told» for «not there» tells nobody that the member it showed is gone'],
    ['default', 'sub = path.basename(this._readLink(id, null, lp));', 'sub = path.basename(RR.readlink(lp));', 'keeps nothing of a default it read goes on showing its member'],
    ['nobody,default', '    if (!start || !this._poolOfLinks(poolId)) return false;\n', '    if (!start || !this._poolOfLinks(poolId) || (ans.to && !this.get(ans.to))) return false;\n', 'keeps nothing where a link names no account goes on showing the member before'],
    ['over', 'if (away) { this._links.wrote(poolId, this._linkName(sessKey), null);', 'if (away) {', 'says nothing of a link it took away goes on showing it'],
    ['removed', '      this._links.drop(id); for (', '      for (', 'forgets nothing keeps a removed pool\'s links'],
    ['ended', '      const before = this.linkShown(poolId, sessKey); landed(why ? { code: why } : null);\n', '      const before = this.linkShown(poolId, sessKey); if (why) landed({ code: why });\n', 'says nothing at the landing goes on showing a link that is gone'],
    ['ended', '? this._links.writing(poolId, name) : null;', '? (e) => (e ? this._links.unsure(poolId, name, e.code) : this._links.wrote(poolId, name, null)) : null;', 'says a link is known while its removal is on its way', 'ended-known'],
    ['ended', "r.removed !== false || r.why === 'absent' ? null", 'r.removed !== false ? null', 'hears only its own removal goes on showing a link that another hand took first', 'ended-absent'],
  ]) { const r = await roads(require(MU.write('src/accounts.js', editAnchor(AM_SRC, from, to, 'src/accounts.js'), 'link-road-' + tag.replace(/\W/g, '-'))).AccountManager); ok(r.bad === road, `RED CONTROL (${road}): a copy that ${words}`, r); }

  // a throw where the landing is told: no rejection of the hub's that nobody holds
  const thrown = async (AMC) => {
    const w = world({ S: 0, M: 2, mods: { AccountManager: AMC, engMod } }), o = { heard: 0, loose: 0 }, loose = () => { o.loose++; };
    quiet(() => { w.am.ensureSessionPoolLink(w.P, 'sess-ends', w.ids[1]); w.am.sweepSessionPoolLinks(new Set(['sess-ends'])); }); await turn(); await turn();
    w.am._tellShown = () => { o.heard++; throw new Error('made up'); };
    process.on('unhandledRejection', loose);
    try { w.am.dropSessionPoolLink(w.P, 'sess-ends', () => Promise.resolve({ removed: true, why: null })); for (let i = 0; i < 4; i++) await turn(); } finally { process.off('unhandledRejection', loose); }
    return o;
  };
  const th = await thrown(AccountManager), thr = await thrown(require(MU.write('src/accounts.js', editAnchor(AM_SRC, 'asked.then(said, threw).catch(() => {});', 'asked.then(said, threw);', 'src/accounts.js'), 'link-landing-loose')).AccountManager);
  ok(th.heard === 1 && th.loose === 0, 'a throw where the landing of the removal is told is held there', th);
  ok(thr.heard === 1 && thr.loose === 1, 'RED CONTROL: a copy with no catch behind it leaves a rejection nobody holds', thr);

  // WHERE THE NEXT REQUEST GOES, IN A POOL THE RECORD HAS NO ROW OF (older than the record): the cost writer's one answer falls to the link —
  // a list's cache facts take it from memory, the same facts as a decision's
  const UAf = 'src/server/usage-attribution.js', UA_SRC = fs.readFileSync(path.join(REPO, UAf), 'utf8');
  const noRow = async (UA) => {
    const x = world({ S: 3, M: 2, answer: UA }); x.am.slotTransitions.latestAt = () => null; await x.am.displaySettled(); await turn();
    for (const s of x.sessions.values()) { s._lastRequestAt = Date.now(); s._lastRequestMember = x.ids[1]; }
    const facts = (f) => [...x.sessions.values()].map((s) => f(s).lost).join();
    quiet(() => facts(x.eng.shownCacheFactsOf)); await x.eng._shownReadsSettled(); await turn();
    let shown, asked; const mem = countRun(x.root, () => { shown = facts(x.eng.shownCacheFactsOf); }).asks; await turn();
    const disk = countRun(x.root, () => { asked = facts(x.eng.cacheFactsOf); }).asks;
    return { shown, asked, mem, disk };
  };
  const nr = await noRow(require(path.join(REPO, UAf)));
  ok(nr.shown === 'true,false,true' && nr.asked === nr.shown && nr.mem === 0 && nr.disk >= 3, `in a pool with no row in the record a list says which prompt caches are lost without asking the disk (${nr.mem}); a decision asks the links (${nr.disk}) and says the same`, nr);
  const nl = await noRow(require(MU.write(UAf, editAnchor(UA_SRC, "    if (shown) { const d = accounts.linkShown(pool, sessKey).id;", "    if (false) { const d = null;", UAf), 'one-answer-by-link')));
  ok(nl.mem >= 3 && nl.shown === nr.shown, `RED CONTROL: a copy whose one answer knows no list asks the links at every list (${nl.mem})`, nl);

  // A HARNESS WITHOUT LINKS OF ITS OWN (codex): its conversations' rows in the record name what a process HOLDS, never a link
  { const am = v2(), P = am.P; const s = S(P, 'sess-cx', { backend: 'codex', _heldPoolMember: am.A, _heldPoolOrigin: 'stamp' }), f = S(P, 'sess-cx2', { backend: 'codex', _heldPoolOrigin: 'no-start' });
    quiet(() => { am.am.noteHeldStart(P, 'sess-cx', am.A); }); await turn(); quiet(() => am.am.setPoolTarget(P, am.B)); await turn();
    const r = rowsOf(am.am, P, [s, f]);
    ok(r.every((x) => x.same) && am.am.poolMemberOfSession(P, s, null, { shown: true }).id === am.A && am.am.linkShown(P, 'sess-cx').own === false && am.am.linkShown(P, 'sess-cx').id === am.B, 'a Codex conversation: shown on the member its process holds, with no link of its own, the pool\'s default beside it', r);
    const any = require(MU.write('src/accounts.js', editAnchor(AM_SRC, "    if (sessKey && capsOf(this._acctBackend(a)).planC) {   // a harness", "    if (sessKey) {   // a harness", 'src/accounts.js'), 'link-any-harness')).AccountManager;
    const q = v2(any); quiet(() => { q.am.noteHeldStart(q.P, 'sess-cx', q.A); });
    ok(q.am.linkShown(q.P, 'sess-cx').own === true, 'RED CONTROL: a copy that asks the record whatever the harness calls the held row a link of its own'); }
  function v2(AMC = AccountManager) {
    process.env.CODEX_HOME = path.join(tmpdir('vs-link-cxh-'), 'shared-codex');   // a Codex row's folder is seeded from the shared home: this suite's own, never the machine's
    const am = new AMC({ dataDir: path.join(tmpdir('vs-link-cx-'), 'data') }), mk = (k) => { const id = am.createCodexSubscription({ name: 'Codex ' + k }).id; fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: tok('c' + k) } })); return id; };
    const [A, B] = ['a', 'b'].map(mk), P = am.createPool({ name: 'stand-in codex', backend: 'codex', members: [A, B] }).id; quiet(() => am.setPoolTarget(P, A));
    return { am, A, B, P };
  }
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
