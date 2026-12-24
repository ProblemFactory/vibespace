#!/usr/bin/env node
// A TURN's END READS NOTHING OF THE RECORD (主开发 r11382 / r11389, row B-574d family (3), lane hub-loop-stalls). At every turn's end
// of every conversation the request stamp (usage-pool-engine persistRequestStamp) and the kept cost (claude-stream-json keepCost)
// were written as `{ ...readSessionMeta(sock), field }` — one synchronous read of data/session-meta/<sock>.json on the hub's loop per
// turn. Now the stamp is compared in memory with the one on the record (`_stampOnRecord`) and both are written by session-stdout's
// patchSessionMeta (its read off the loop, bounded, the change owed when the read does not answer); the exit keeps its synchronous road.
// Driven through the REAL session-stdout store over scratch folders, the REAL engine's persistRequestStamp and the REAL claude consumer.
//   L1 a turn's end (a claude result fed to the consumer; a codex turn's persistRequestStamp) makes NO synchronous read of the record,
//      and the stamp and the kept cost land. RED the release's two lines (one read counted).
//   L2 an unchanged stamp writes nothing. RED the in-memory comparison taken out (a patch at every turn end).
//   L3 a second turn end and a person's rename while the first patch's read is held: the newest stamp lands and the rename stands.
//      RED a whole write from a snapshot taken before the hold (the rename lost).
//   L4 a kill while a patch's read is held: the record does not come back. RED both of the patch road's guards taken out (the re-read on
//      a moved write count, and the write door's tombstone — each holds alone).
//   L5 a read that never answers: the turn's end returns at once; at the link's bound (handed short) the line is said once and the next
//      turn's stamp lands. RED the link's bound taken out (the next stamp waits behind the hung read).
//   L6 the stop with a patch owed: the stamp is on disk after the stop's flush. RED flushRequestStamps on the turn's road.
//   ⑦ THE CENSUS: every synchronous read of the record (readSessionMeta) in server.js and src/ — a count per file with its class; a new
//      one is red until the table names its rate. The turn's end (class A) at nought: keepCost reads nothing; persistRequestStamp's one
//      read is on the exit's road only. RED a read planted on the turn's road.
// Run: node scripts/test-turn-end-record.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean'); if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : '')); } return c; };
const DIR = scratch('turn-end-record');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quietly = async (fn) => { const l0 = console.log, w0 = console.warn, lines = []; console.log = console.warn = (...a) => lines.push(a.join(' ')); try { return { v: await fn(), lines }; } finally { console.log = l0; console.warn = w0; } };
function editAnchor(text, from, to, file) {
  const t = String(text), n = t.split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return t.replace(from, to);
}
const M = mutantCopies('turn-end-record', REPO);
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const copyOf = (rel, edits, tag) => M.load(rel, edits.reduce((t, [a, b]) => editAnchor(t, a, b, rel), SRC(rel)), tag);
const SSP = 'src/server/session-stdout.js', ENGP = 'src/server/usage-pool-engine.js', CSP = 'src/server/stdout/claude-stream-json.js';
const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();

// ── a store: the REAL session-stdout over its own scratch folders ──
let nStore = 0;
const storeOf = (SSmod = require(path.join(REPO, SSP)), clock = null) => {
  const d = path.join(DIR, 'store-' + (++nStore)), META = path.join(d, 'meta'), BUF = path.join(d, 'buf');
  fs.mkdirSync(META, { recursive: true }); fs.mkdirSync(BUF, { recursive: true });
  const SS = SSmod.create({ rootDir: d, BUFFERS_DIR: BUF, META_DIR: META, activeSessions: new Map(), engine: {}, getHosts: () => null, ...(clock ? { patchClock: clock } : {}) });
  let patches = 0;
  const view = { readSessionMeta: (k) => SS.readSessionMeta(k), writeSessionMeta: (...a) => SS.writeSessionMeta(...a), patchSessionMeta: (...a) => { patches++; return SS.patchSessionMeta(...a); } };
  return { SS, view, META, d, patches: () => patches };
};
const fileOf = (st, sock) => path.join(st.META, sock + '.json');
const onDisk = (st, sock) => { try { SW.flushSync([fileOf(st, sock)], { budgetMs: 2000 }); } catch { } try { return JSON.parse(fs.readFileSync(fileOf(st, sock), 'utf8')); } catch { return null; } };
// a record as the LAST hub left it: on the disk, and this hub has not read it yet — the one record a patch still reads (since 主开发 r15710 the
// door keeps the text of each record it wrote or read in memory: a scene that seeded through it would have no read to hold)
const seed = async (st, sock, id, extra = {}) => { fs.writeFileSync(fileOf(st, sock), JSON.stringify({ webuiSessionId: id, name: 'seed', backend: 'claude', mode: 'chat', cwd: st.d, createdAt: 1, bufferOwner: 'server', ...extra })); return onDisk(st, sock); };
// the record once `pred` holds of it, else NULL (the bound ran out: a timed-out mark, never the last read as an answer)
const landed = async (st, sock, pred, ms = 2000) => { for (let t = 0; t < ms; t += 20) { const m = onDisk(st, sock); if (m && pred(m)) return m; await sleep(20); } return null; };
// every synchronous read of a record under the store's folder while `fn` runs (the turn's end runs synchronously)
const readsDuring = (st, fn) => { const r0 = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (String(p).startsWith(st.META)) n++; return r0.call(this, p, ...a); }; try { fn(); } finally { fs.readFileSync = r0; } return n; };
// a record's FIRST off-loop read held: answered and then held (`answered`), or never answered (`never`); later reads pass
const holdRead = (fp, { never = false } = {}) => {
  const r0 = fs.promises.readFile; let release = () => { }, n = 0; const gate = new Promise((r) => { release = r; });
  fs.promises.readFile = function (p, ...a) {
    if (String(p) !== fp) return r0.call(this, p, ...a);
    n++; if (n > 1) return r0.call(this, p, ...a);
    if (never) return new Promise(() => { });
    const read = r0.call(this, p, ...a); read.catch(() => { }); return gate.then(() => read);
  };
  return { release: () => release(), reads: () => n, restore: () => { fs.promises.readFile = r0; } };
};

// ── an engine: the REAL usage-pool-engine (or a copy) over a store this suite switches ──
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
let nEng = 0;
const engineOf = (Emod) => {
  const root = path.join(DIR, 'eng-' + (++nEng)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const am = new AccountManager({ dataDir }), active = new Map(); let store = null;
  const eng = Emod.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: active,
    wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
    getQuotaProbe: () => null, getSessionMetaStore: () => store,
  });
  return { eng, active, use: (st) => { store = st.view; } };
};
// ── the claude consumer (REAL, or a copy): its noteTurnEnd hands the turn to the engine's persistRequestStamp ──
const consumerFeed = (Cmod, E, st, session, id) => {
  const engine = new Proxy({ noteTurnEnd: (s) => E.eng.persistRequestStamp(s), _vsuPending: new Map(), usageEstimator: { noteLive() { } }, resolveUsageKey: () => '__global__', modelsMatch: () => false },
    { get: (t, k) => (k in t ? t[k] : () => undefined) });
  const C = Cmod.create({ activeSessions: new Map(), engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '',
    checkClaudeGoalStatus() { }, noteModelSeen() { }, sbSeenFirst: () => false, hosts: null, usageHistory: null, pagesRef: {}, brainRef: null });
  const pty = { onData(fn) { this.fn = fn; }, onExit() { }, write() { } };
  C.attach(session, id, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: st.view.readSessionMeta, writeSessionMeta: st.view.writeSessionMeta,
    patchSessionMeta: st.view.patchSessionMeta, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { } });
  return (rec) => pty.fn(JSON.stringify(rec) + '\n');
};
const COST = { v: 1, segs: [{ total: 0.42 }] };
// a conversation in mid-life: its CLI's id adopted and its first id seen (a first result would run the start's own adopt, class C)
const claudeSession = (sock, id, at) => ({ backend: 'claude', mode: 'chat', buffer: '', clients: new Map(), name: 'turn', sockName: sock, _webuiId: id, claudeSessionId: 'c-' + id, backendSessionId: 'c-' + id, _sawFirstId: true,
  _normalizer: { costState: () => COST, onOp() { }, processLive() { }, status: () => ({}) }, _lastRequestAt: at, _lastRequestMember: null });
const RESULT = (id) => ({ type: 'result', subtype: 'success', is_error: false, session_id: 'c-' + id, result: 'done', total_cost_usd: 0.42, usage: { input_tokens: 1, output_tokens: 1 } });

// the controls' copies (each its ONE edit, named)
const TURN_ROAD = '    if (!atStop) {\n      const kept = session._stampOnRecord;\n';
const COMPARE = "      if (kept && typeof kept === 'object' && stampOf(kept) === stampOf(next)) return false;   // nothing new\n";
const PATCH_LINE = "      Promise.resolve(sessionMetaStore.patchSessionMeta(session.sockName, next, { owner: session._webuiId || null })).catch(() => { });\n";
const KEEP_PATCH = "      try { if (typeof patchSessionMeta === 'function') Promise.resolve(patchSessionMeta(s.sockName, { costKept: st }, { owner: id })).catch(() => { }); } catch { }\n";
const FLUSH_ROAD = 'if (persistRequestStamp(s, { atStop: true })) n++;';

try {
  const Ereal = require(path.join(REPO, ENGP)), Creal = require(path.join(REPO, CSP));
  const E = engineOf(Ereal);

  console.log('L1 A TURN\'s END READS NOTHING OF THE RECORD (claude: a result fed to the consumer; codex: its turn\'s persistRequestStamp)');
  {
    const st = storeOf(); E.use(st);
    const T1 = Date.now() - 5000, s1 = claudeSession('cw-te1', 'te1', T1); await seed(st, 'cw-te1', 'te1');
    const feed = consumerFeed(Creal, E, st, s1, 'te1');
    const owedBefore = st.SS.owedMeta('cw-te1');
    const n1 = readsDuring(st, () => feed(RESULT('te1')));
    const m1 = await landed(st, 'cw-te1', (m) => m.lastRequestAt === T1 && !!m.costKept);
    ok(owedBefore === undefined && n1 === 0 && !!m1 && m1.lastRequestAt === T1 && JSON.stringify(m1.costKept) === JSON.stringify(COST) && m1.name === 'seed',
      `a claude turn's end (its result through the real consumer) reads the record ${n1} times on the loop; its stamp and kept cost land by the patch, the record's other keys kept`, { n1, owedBefore, m1 });
    const T2 = Date.now() - 4000, s2 = { backend: 'codex', mode: 'chat', sockName: 'cw-te2', _webuiId: 'te2', _lastRequestAt: T2 }; await seed(st, 'cw-te2', 'te2', { backend: 'codex' });
    let wrote = null; const n2 = readsDuring(st, () => { wrote = E.eng.persistRequestStamp(s2); });
    const m2 = await landed(st, 'cw-te2', (m) => m.lastRequestAt === T2);
    ok(wrote === true && n2 === 0 && !!m2 && m2.lastRequestAt === T2, `a codex turn's end (the same persistRequestStamp, through its noteTurnEnd) reads the record ${n2} times; its stamp lands`, { wrote, n2, m2 });
    // RED: the release's two lines — the turn's road is the exit's synchronous one, and keepCost reads the record to spread it
    const Er = engineOf(copyOf(ENGP, [[TURN_ROAD, '    if (false) {\n      const kept = session._stampOnRecord;\n']], 'release-turn-road'));
    const Cr = copyOf(CSP, [[KEEP_PATCH, "      try { writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), costKept: st }); } catch { }\n"]], 'release-keep-cost');
    const stR = storeOf(); Er.use(stR);
    const sR = claudeSession('cw-te1r', 'te1r', T1); await seed(stR, 'cw-te1r', 'te1r');
    const nR = readsDuring(stR, () => consumerFeed(Cr, Er, stR, sR, 'te1r')(RESULT('te1r')));
    ok(nR >= 1, `RED (the release's two lines): the same turn's end reads the record on the loop (${nR})`, { nR });
  }

  console.log('L2 AN UNCHANGED STAMP WRITES NOTHING (compared in memory)');
  {
    const st = storeOf(); E.use(st);
    const T = Date.now() - 3000, s = { backend: 'codex', mode: 'chat', sockName: 'cw-te3', _webuiId: 'te3', _lastRequestAt: T }; await seed(st, 'cw-te3', 'te3');
    const a = E.eng.persistRequestStamp(s), p1 = st.patches(), b = E.eng.persistRequestStamp(s), p2 = st.patches();
    ok(a === true && b === false && p1 === 1 && p2 === 1, `the first turn end hands one patch (${p1}); the same stamp at the next writes nothing (${p2 - p1} more)`, { a, b, p1, p2 });
    const Er = engineOf(copyOf(ENGP, [[COMPARE, '']], 'no-memory-compare')); const stR = storeOf(); Er.use(stR);
    const sR = { ...s, sockName: 'cw-te3r', _webuiId: 'te3r' }; delete sR._stampOnRecord; await seed(stR, 'cw-te3r', 'te3r');
    const ra = Er.eng.persistRequestStamp(sR), rb = Er.eng.persistRequestStamp(sR);
    ok(ra === true && rb === true && stR.patches() === 2, `RED (the comparison taken out): a patch at every turn end (${stR.patches()})`, { ra, rb });
  }

  console.log('L3 A SECOND TURN END AND A PERSON\'s RENAME WHILE THE FIRST PATCH\'s READ IS HELD');
  {
    const st = storeOf(); E.use(st);
    const s = { backend: 'codex', mode: 'chat', sockName: 'cw-te4', _webuiId: 'te4' }; await seed(st, 'cw-te4', 'te4', { name: 'first' });
    const A = Date.now() - 9000, B = Date.now() - 8000;
    const h = holdRead(fileOf(st, 'cw-te4'));
    try {
      s._lastRequestAt = A; E.eng.persistRequestStamp(s);
      await sleep(10);
      st.SS.writeSessionMeta('cw-te4', { ...st.SS.readSessionMeta('cw-te4'), name: 'renamed' });   // a person's rename meanwhile (its own road)
      s._lastRequestAt = B; E.eng.persistRequestStamp(s);
      h.release();
    } finally { h.restore(); }
    const m = await landed(st, 'cw-te4', (x) => x.lastRequestAt === B && x.name === 'renamed');
    ok(!!m && m.lastRequestAt === B && m.name === 'renamed' && h.reads() >= 1, `the newest stamp lands (${m && m.lastRequestAt === B}) and the rename stands («${m && m.name}»)`, m);
    // RED: a whole write from a snapshot taken before the hold (the record as the turn first saw it, spread with the stamp)
    const Er = engineOf(copyOf(ENGP, [[PATCH_LINE, '      sessionMetaStore.writeSessionMeta(session.sockName, { ...(session._recordAtStart || {}), ...next });\n']], 'whole-write-snapshot'));
    const stR = storeOf(); Er.use(stR);
    const sR = { backend: 'codex', mode: 'chat', sockName: 'cw-te4r', _webuiId: 'te4r' }; sR._recordAtStart = await seed(stR, 'cw-te4r', 'te4r', { name: 'first' });
    sR._lastRequestAt = A; Er.eng.persistRequestStamp(sR);
    stR.SS.writeSessionMeta('cw-te4r', { ...stR.SS.readSessionMeta('cw-te4r'), name: 'renamed' });
    sR._lastRequestAt = B; Er.eng.persistRequestStamp(sR);
    const mR = await landed(stR, 'cw-te4r', (x) => x.lastRequestAt === B, 600);
    ok(!!mR && mR.lastRequestAt === B && mR.name === 'first', `RED (a whole write from a snapshot taken before the hold): the rename is lost («${mR && mR.name}»)`, mR);
  }

  console.log('L4 A KILL WHILE A PATCH\'s READ IS HELD: THE RECORD DOES NOT COME BACK');
  {
    const killScene = async (st, Eng, sock, id) => {
      Eng.use(st); const s = { backend: 'codex', mode: 'chat', sockName: sock, _webuiId: id, _lastRequestAt: Date.now() - 2000 }; await seed(st, sock, id);
      const h = holdRead(fileOf(st, sock));
      try { Eng.eng.persistRequestStamp(s); await sleep(10); await st.SS.deleteSessionMeta(sock); h.release(); await sleep(150); } finally { h.restore(); }
      try { SW.flushSync([fileOf(st, sock)], { budgetMs: 2000 }); } catch { }
      return { back: fs.existsSync(fileOf(st, sock)), reads: h.reads() };
    };
    const k = await killScene(storeOf(), E, 'cw-te5', 'te5');
    ok(k.back === false && k.reads >= 1, 'the teardown\'s delete while the turn\'s patch read the record: no record comes back', k);
    const SSr = copyOf(SSP, [['    if ((metaSeq.get(fp) || 0) !== seq0) return tries > 0 ? patchMetaOnce(sockName, fp, patch, tries - 1, owner, tok) : false;\n', ''], ['  if (_metaTombstones.has(sockName)) return Promise.resolve(true);\n', '']], 'no-patch-guards');
    const kR = await killScene(storeOf(SSr), E, 'cw-te5r', 'te5r');
    ok(kR.back === true, 'RED (the re-read on a moved write count and the tombstone both taken out): the killed conversation\'s record comes back', kR);
  }

  console.log('L5 A READ THAT NEVER ANSWERS: THE TURN\'s END RETURNS AT ONCE; AT THE LINK\'s BOUND THE NEXT STAMP LANDS');
  {
    const hungScene = async (SSmod, sock, id) => {
      const st = storeOf(SSmod, { linkMs: 150, againMs: [60, 120, 240, 480, 960] }); E.use(st);
      const s = { backend: 'codex', mode: 'chat', sockName: sock, _webuiId: id }; await seed(st, sock, id);
      const h = holdRead(fileOf(st, sock), { never: true }), A = Date.now() - 7000, B = Date.now() - 6000;
      try {
        const q = await quietly(async () => {
          s._lastRequestAt = A; const r1 = E.eng.persistRequestStamp(s);   // a boolean, not a promise: the turn's end did not wait for the read
          s._lastRequestAt = B; E.eng.persistRequestStamp(s);
          const m = await landed(st, sock, (x) => x.lastRequestAt === B, 1500);
          return { r1, landedB: !!m && m.lastRequestAt === B };
        });
        return { ...q.v, said: q.lines.filter((l) => /a meta patch's read gave no answer/.test(l)).length };
      } finally { h.restore(); }
    };
    const c = await hungScene(require(path.join(REPO, SSP)), 'cw-te6', 'te6');
    ok(c.r1 === true && c.landedB && c.said === 1, `the turn's end returned its answer (${c.r1}) with its read hung — it waits for no read; at the bound the line is said once (${c.said}) and the next turn's stamp lands (${c.landedB})`, c);
    const SSr = copyOf(SSP, [['return Promise.race([patchMetaOnce(sockName, fp, full, 3, owner, tok), new Promise((r) => {', 'return Promise.race([patchMetaOnce(sockName, fp, full, 3, owner, tok), new Promise((r) => { if (true) return;']], 'no-link-bound');
    const cR = await hungScene(SSr, 'cw-te6r', 'te6r');
    ok(cR.landedB === false, 'RED (the link\'s bound taken out): the next turn\'s stamp waits behind the hung read and does not land', cR);
  }

  console.log('L6 THE STOP WITH A PATCH OWED: THE STAMP IS ON DISK AFTER THE STOP\'s FLUSH');
  {
    const stopScene = async (Eng, sock, id) => {
      const st = storeOf(); Eng.use(st); Eng.active.clear();
      const s = { backend: 'codex', mode: 'chat', sockName: sock, _webuiId: id }; await seed(st, sock, id); Eng.active.set(id, s);
      const h = holdRead(fileOf(st, sock), { never: true }), A = Date.now() - 5000;
      try { s._lastRequestAt = A; Eng.eng.persistRequestStamp(s); const n = Eng.eng.flushRequestStamps(); return { n, onDisk: (onDisk(st, sock) || {}).lastRequestAt === A }; } finally { h.restore(); Eng.active.clear(); }
    };
    const c = await stopScene(E, 'cw-te7', 'te7');
    ok(c.n === 1 && c.onDisk === true, `the stop's flush writes the owed stamp on its synchronous road (${c.n}); it is on disk after the writer's flush`, c);
    const Er = engineOf(copyOf(ENGP, [[FLUSH_ROAD, 'if (persistRequestStamp(s)) n++;']], 'flush-turn-road'));
    const cR = await stopScene(Er, 'cw-te7r', 'te7r');
    ok(cR.n === 0 && cR.onDisk === false, 'RED (flushRequestStamps on the turn\'s road): the stamp handed to the hung patch is never written at the exit', cR);
  }

  console.log('⑦ THE CENSUS: every synchronous read of the record on a serving road, a count per file with its class (主开发 r11389)');
  {
    // the classes: A a turn's end (none: the rate that matters) · B a debounced burst inside a turn · C a fact's change (once a start,
    // or on a model, mode, lock, title, fallback, pin or ask change) · D a person's press · E a start, an end, the write door's own
    // owner check · F the boot before the listen and its re-probe ladder, and the exit · N not a call (a comment)
    const TABLE = {
      'server.js': [7, 'C: the helper and main asks (3), a plugin door\'s read when asked, the mounts wiring\'s patch and rebind (2); D: message reach'],
      'src/agent-routes.js': [1, 'B: an injection whose seen marks changed'],
      'src/pool-pin-record.js': [1, 'C: a pin written back'],
      'src/routes/editor.js': [2, 'D: the editor\'s pending edit and its clear'],
      'src/server/artifact-registry.js': [1, 'B: the deliverable rows, 1.5 s after a change'],
      'src/server/boot-restore.js': [9, 'F: the boot\'s restore, probe and late arms, and the re-probe ladder (at most five passes a start)'],
      'src/server/channel-touches.js': [1, 'B: a channel touch, on its own timer'],
      'src/server/channels-wiring.js': [1, 'C: a group card'],
      'src/server/conversation-ops.js': [1, 'D: a person\'s rename of the conversation'],
      'src/server/model-ask.js': [1, 'C: a served model that changed, a refusal, an echo'],
      'src/server/session-brain.js': [1, 'C: the VCS fact, the CLI title, PR links'],
      'src/server/session-meta-verdict.js': [1, 'N: a comment naming the writers\' shape'],
      'src/server/session-stdout.js': [3, 'E: a conversation\'s exit (its may-run record), the write door\'s owner check with no prev; F: readSessionMetaOff\'s fallback (the boot)'],
      'src/server/stdout/acp-events.js': [3, 'C: a mode, the one its program names beside it, a late route\'s adopt'],
      'src/server/stdout/claude-stream-json.js': [10, 'C: the init\'s facts, a fork\'s adopt, the lock and mode changes, its agent\'s own step into a plan and out; B: the task records, 1.5 s after a change — keepCost reads NOTHING (A)'],
      'src/server/stdout/codex-events.js': [1, 'C: a thread\'s adopt'],
      'src/server/usage-pool-engine.js': [10, 'C: the fallback, held, dwell and pin stamps (8), the served model\'s note hands model-ask its reader; F: the exit\'s stamp flush (persistRequestStamp atStop) — the turn\'s road reads NOTHING (A)'],
      'src/ws-create.js': [3, 'E: a conversation\'s create (its first record)'],
      'src/ws-handler.js': [9, 'D: the model, effort, lock, output style and goal presses, the editor\'s clear; C: the conversation that a start began, once a start'],
    };
    const RE = /\breadSessionMeta\??\.?\(/g, DEF = /function readSessionMeta\(/g;
    const countOf = (text) => (String(text).match(RE) || []).length - (String(text).match(DEF) || []).length;
    const files = ['server.js']; const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (e.name.endsWith('.js')) files.push(r); } }; walk('src');
    const found = Object.fromEntries(files.map((f) => [f, countOf(fs.readFileSync(path.join(REPO, f), 'utf8'))]).filter(([, n]) => n > 0));
    const unnamed = Object.keys(found).filter((f) => !TABLE[f]), moved = Object.keys(TABLE).filter((f) => (found[f] || 0) !== TABLE[f][0]).map((f) => `${f}: ${found[f] || 0} (table ${TABLE[f][0]})`);
    ok(!unnamed.length && !moved.length && Object.values(TABLE).every(([, why]) => /^[A-FN]: /.test(why) && why.length > 12), `every synchronous read of the record is counted and classed by rate (${Object.keys(found).length} files, ${Object.values(found).reduce((a, b) => a + b, 0)} reads)`, { unnamed, moved });
    // A at nought: keepCost's body reads nothing; persistRequestStamp's one read sits on the exit's road only
    const fnText = (src, head) => { const i = src.indexOf(head); if (i < 0) return ''; const j = src.indexOf('\n}\n', i); const k = src.indexOf('\n    }\n', i); return src.slice(i, head.startsWith('function persist') ? j : k); };
    const turnRoad = (eng) => { const f = fnText(eng, 'function persistRequestStamp(session, { atStop = false } = {}) {'); const from = f.indexOf('    if (!atStop) {'), upTo = from < 0 ? -1 : f.indexOf('\n    }\n', from); return from < 0 || upTo < 0 ? null : f.slice(0, upTo); };
    const ENG = SRC(ENGP), CS = SRC(CSP);
    const keep = fnText(CS, '    function keepCost(s) {'), road = turnRoad(ENG);
    ok(!!keep && countOf(keep) === 0 && /patchSessionMeta\(s\.sockName, \{ costKept: st \}/.test(keep) && road !== null && countOf(road) === 0 && /sessionMetaStore\.patchSessionMeta\(session\.sockName, next/.test(road),
      'A AT NOUGHT: keepCost reads nothing of the record (its patch); persistRequestStamp\'s turn road reads nothing (its patch) — its one read is the exit\'s', { keep: keep.slice(0, 200), road: road && road.slice(-200) });
    const planted = ENG.replace(TURN_ROAD, TURN_ROAD + '      const peek = sessionMetaStore.readSessionMeta?.(session.sockName);\n');
    ok(countOf(planted) === TABLE['src/server/usage-pool-engine.js'][0] + 1 && countOf(turnRoad(planted) || '') === 1, 'RED (a read planted on the turn\'s road): the census counts it and A is no longer at nought');
  }
} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
