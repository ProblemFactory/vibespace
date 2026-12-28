#!/usr/bin/env node
// THE HOOK INJECTION'S SEEN MARKS SURVIVE A RESTART + THE CONTEXT-FOLDER INDEX IS BUDGETED (B-86d3 ① ②, lane
// hook-seen-marks). In-process: the real setupAgentRoutes over a real TaskGroupManager in a temp dir, a Map as the
// session-meta store, and boot-restore's REAL sessionFromMeta (its source extracted and evaluated — the module itself
// pulls node-pty) as the restart.
//   §1 the PURE marks (src/seen-marks.js): round trip, a new build, no / foreign marks, bounds, the folder digest
//   §2 the restart legs on the real routes: marks written when an injection is SENT (once per change), a restart ⇒
//      only what changed is re-sent (the unchanged groups named in ONE line), a changed group as its DIFF (the lite
//      snapshot), a touched folder / a session holding too many items re-sent whole, no marks ⇒ today's full send, a new
//      build ⇒ the intros once, the preamble by its hash, the jobs cursor
//   §3 RED control: a copy of agent-routes without the persist call re-sends everything after a restart (the base)
//   §4 the budget table: the newest rows that fit + ONE pointer line, budget 0 / a small folder unchanged, the 100-file
//      cap, the rules part untouched, the setting, the 9600 B cap, `show --full` lists every file (belted)
//   §5 the measurement: 13 sessions × 3 groups in the real shape — bytes on the first turn after a restart, base vs
//      now, and each group's index bytes before / after the budget (printed; the report quotes it)
//   §6 lane task-group-fanout (the owner's constraint: what the model is told must not change): the Context read OFF the
//      main thread (a real SafeFs pool) vs the old synchronous walk — the same folder edits + turns, byte-identical
//      deliveries; the stale path (a read past its bound tells nothing new and moves no mark; the next turn tells all)
//   §6b 主开发 r18255: a start that goes without its groups (a compaction, a fork, one group late, the hub started again) or
//      whose answer never came through — the first prompt tells them whole; the one line to the agent; what is taught once
//   §6c 主开发 r18286: a folder that is late twice in a row — its group is told without it, and its list follows as a change
//      主开发 r18319: several groups late at once in one text, a folder that hangs asked last (a real pool of four), what is owed kept by its path
//   §6d 主开发 r18315: a Codex conversation that compacted — a chat by its records, a terminal by its start hook — is told its groups again, once a compaction; an OpenCode chat by its own (row B-c19d)
// Run: node scripts/test-seen-marks.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this suite runs on a temp home of its own before any of its code
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SEEN = require('../src/seen-marks.js');
const { TaskGroupManager } = require('../src/task-groups.js');
const ROUTES = require('../src/agent-routes.js');
// lane lg-store-writes (B-0248 U2): the outstanding table goes through THE STORE WRITER — a read of its FILE here first lands
// what the process's writer still owes for it (the hub's own exit does the same for every store)
const SW = require('../src/store-writer.js');
const landed = (f) => { try { SW.storeWriter().flushSync([f]); } catch { } return f; };
const VERSION = require('../package.json').version;

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 700) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const B = (t) => Buffer.byteLength(String(t || ''), 'utf-8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-seenmarks-'));
const KEY_DOC = 'README.md';   // a made-up folder's key file; beside a path.join the whole name reads as the repository's own (scripts/test-ci-gate-push.mjs, the derivation)
const quiet = console.log;   // the routes' own [inject] journal lines are not the suite's output
const routeLog = [];
const hush = (fn) => { const l = console.log, w = console.warn; console.log = (...a) => routeLog.push(a.join(' ')); console.warn = (...a) => routeLog.push(a.join(' ')); try { return fn(); } finally { console.log = l; console.warn = w; } };

// ── boot-restore's REAL meta→session spelling (the one all three restore paths call) ──
const brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf-8');
const sfmSrc = (brSrc.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/) || [''])[0];
const FORK_SOURCE = (() => { try { return require(path.join(REPO, 'src/claude-lock-capture.js')).restoredForkSource || (() => null); } catch { return () => null; } })();   // B-5a4d root (r3282): the restore's fork source rule (src/claude-lock-capture.js), handed as its fellow names are
const sessionFromMetaAt = (ver) => new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${sfmSrc}\nreturn sessionFromMeta;`)(os, () => null, SEEN.restoreMarks, ver, FORK_SOURCE);
const sessionFromMeta = sessionFromMetaAt(VERSION);

// ── the rig: the real routes, fakes for the rest, a Map as the session-meta store ──
const mkMeta = () => {
  const m = new Map(); let writes = 0;
  return { m, writes: () => writes, readSessionMeta: (k) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : null), writeSessionMeta: (k, v) => { writes++; m.set(k, JSON.parse(JSON.stringify(v))); } };
};
function mkRig({ tasks, meta, settings = {}, userState = {}, jobs = null, routesMod = ROUTES, ssm = null, SSM = null, carryDir = null, statusKey = null }) {
  const routes = {};
  const app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; }, put: () => {}, patch: () => {}, delete: () => {}, use: () => {} };
  const activeSessions = new Map();
  routesMod.setupAgentRoutes({
    app, activeSessions, tasks,
    sessionStatus: ssm || { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], dropNotices: () => {}, rekey: () => {}, clear: () => null, setByUser: () => null, setByAgent: () => null, history: () => [] },
    SessionStatusManager: SSM || { renderNotice: () => '', renderNotices: () => '' },   // lane report-mark-on-ack r2: §7b drives the REAL manager
    userTodos: { rekey: () => {}, forSession: () => [], resolveByAgent: () => null, add: () => ({}) },
    sessionStatusKey: statusKey || ((s, id) => `claude:${id}`),   // lane report-mark-on-ack r3: a key that changes with the id
    serverSetting: (k) => settings[k],
    scheduleCtxSync: () => {},
    remoteCtxBaseFor: () => null,
    readUserState: () => userState,
    getJobs: () => jobs,
    getSessionMetaStore: () => meta,
    carryDir,   // lane report-mark-on-ack r3: the outstanding deliveries by conversation (a restart is said from it)
  });
  const call = (route, id, query = {}) => {
    let out = null;
    const s = activeSessions.get(id);
    const req = { headers: { authorization: 'Bearer ' + s.agentToken }, query, body: {} };
    const res = { json: (o) => { out = o; }, status: () => res };
    hush(() => routes[`GET ${route}`](req, res));
    return out || {};
  };
  return { routes, activeSessions, call, prompt: (id) => call('/api/agent/prompt-context', id).context || '', start: (id) => call('/api/agent/task-context', id).context || '' };
}
// a live session as ws-create would hold it, and its meta file as the store holds it
const mkSession = (id, cwd) => ({ agentToken: `vsst_${id}`, backend: 'claude', cwd, name: id, sockName: `sock-${id}`, clients: new Map() });
const seedMeta = (meta, s) => meta.writeSessionMeta(s.sockName, { cwd: s.cwd, agentToken: s.agentToken, name: s.name });
// THE RESTART: a fresh routes closure (a new process) and the session rebuilt from its meta by sessionFromMeta
const restart = (rig0, meta, ids, opts = {}) => {
  const rig = mkRig({ ...opts, meta });
  for (const id of ids) {
    const m = meta.readSessionMeta(`sock-${id}`) || {};
    const s = (opts.from || sessionFromMeta)(m, { sockName: `sock-${id}`, backend: 'claude' });
    rig.activeSessions.set(id, s);
  }
  return rig;
};

// ════════ §1 the PURE marks ════════
console.log('§1 src/seen-marks.js (PURE)');
{
  const s = { _groupSeenAt: { 'T-a': 1000, 'T-b': 2000 }, _ctxSig: { 'T-a': 'x.md:10:1|y.md:20:2', 'T-b': '' }, _preambleSeen: 'abc123def456', _toolsIntroSeen: true, _mgrIntroSeen: true, _jobsEventsSeenTs: 77 };
  const m = SEEN.marksOf(s, '9.9.1');
  const r = SEEN.restoreMarks(JSON.parse(JSON.stringify(m)), '9.9.1');
  ok(JSON.stringify(r._groupSeenAt) === JSON.stringify(s._groupSeenAt) && r._preambleSeen === s._preambleSeen && r._toolsIntroSeen === true && r._mgrIntroSeen === true && r._jobsEventsSeenTs === 77 && r._marksRestored === true,
    'round trip under the same build: the groups\' instants, the preamble hash, both intros, the jobs cursor — and _marksRestored', r);
  ok(gateOf(SEEN.isSigDigest(m.ctxSig['T-a'])) && m.ctxSig['T-b'] === '' && !JSON.stringify(m).includes('x.md'), 'the folder signature is persisted as a DIGEST (no file names in the meta); an empty one stays empty', m.ctxSig);
  ok(SEEN.liveSig(r._ctxSig['T-a'], s._ctxSig['T-a']) === s._ctxSig['T-a'] && SEEN.liveSig(r._ctxSig['T-a'], 'x.md:10:1|y.md:21:3') === r._ctxSig['T-a'],
    'liveSig: a held digest becomes the live signature when the folder is unchanged, stays a digest (≠ any signature) when it changed');
  const r2 = SEEN.restoreMarks(m, '9.9.2');
  ok(r2._toolsIntroSeen === false && r2._mgrIntroSeen === false && r2._preambleSeen === 'abc123def456' && r2._groupSeenAt['T-b'] === 2000, 'a NEW build: the intros restore unseen (taught once again), the groups and the preamble hash keep', r2);
  ok(JSON.stringify(SEEN.restoreMarks(undefined, '9.9.1')) === '{}' && JSON.stringify(SEEN.restoreMarks({ v: 99, groupSeenAt: { a: 1 } }, '9.9.1')) === '{}' && JSON.stringify(SEEN.restoreMarks('junk', '9.9.1')) === '{}',
    'no marks / a foreign version / junk restore NOTHING (that session behaves as before: everything once)');
  const big = { _groupSeenAt: {}, _ctxSig: {} };
  for (let i = 0; i < 100; i++) { big._groupSeenAt['T-' + i] = i; big._ctxSig['T-' + i] = 'f' + i; }
  big._groupSeenAt['bad'] = 'nope';
  const mb = SEEN.marksOf(big, 'v');
  ok(Object.keys(mb.groupSeenAt).length === SEEN.MAX_GROUPS && mb.groupSeenAt['T-99'] === 99 && !('T-0' in mb.groupSeenAt) && !('bad' in mb.groupSeenAt) && Object.keys(mb.ctxSig).length === SEEN.MAX_GROUPS,
    `bounded: ≤ ${SEEN.MAX_GROUPS} groups, the newest by seen instant; a non-number instant dropped`);
  const rb = SEEN.restoreMarks({ v: 1, groupSeenAt: { 'T-x': 5, 'T-y': 'x' }, ctxSig: { 'T-x': 'raw|sig', 'T-z': '#00000000000000' }, preamble: 'p'.repeat(65), toolsIntro: 'v', mgrIntro: null, jobsTs: 'x' }, 'v');
  ok(rb._groupSeenAt['T-x'] === 5 && !('T-y' in rb._groupSeenAt) && !('T-x' in rb._ctxSig) && !('T-z' in rb._ctxSig) && rb._preambleSeen === undefined && rb._toolsIntroSeen === true && rb._jobsEventsSeenTs === undefined,
    'restore keeps only well-formed marks (a raw signature or a stray group is not a mark; an over-long hash is no hash)', rb);
  ok(JSON.stringify(SEEN.marksOf(s, '9.9.1')) === JSON.stringify(m), 'marksOf is deterministic for the same state (the route writes only on a difference)');
  // the LITE diff snapshot: only the items THIS session parked or claimed (the only ones the diff speaks of)
  const snap = { title: 'g', objHash: 'h'.repeat(12), contextDir: '/c', lastProgressAt: 9, backlog: [
    { id: 'B-1', text: 'mine parked', status: 'open', addedBy: 'claude:A', claimedBy: [] },
    { id: 'B-2', text: 'mine claimed', status: 'open', addedBy: 'claude:P', claimedBy: ['claude:A'] },
    { id: 'B-3', text: 'a peer\'s', status: 'open', addedBy: 'claude:P', claimedBy: ['claude:Q'] }] };
  const lite = SEEN.liteSnap(snap, 'claude:A');
  ok(gateOf(lite) && lite.backlog.map((b) => b.id).join() === 'B-1,B-2' && lite.of === 'claude:A' && lite.objHash === snap.objHash && lite.lastProgressAt === 9, 'liteSnap keeps the session\'s own items (parked or claimed) and the scalar fields', lite);
  const many = { ...snap, backlog: Array.from({ length: SEEN.SNAP_MAX_ITEMS + 1 }, (_, i) => ({ id: 'B-' + i, text: 'x', status: 'open', addedBy: 'claude:A', claimedBy: [] })) };
  ok(SEEN.liteSnap(many, 'claude:A') === null && SEEN.liteSnap(snap, null) === null && SEEN.liteSnap(null, 'claude:A') === null && SEEN.liteSnap({ ...snap, backlog: [{ id: 'B-9', text: 'x'.repeat(9000), addedBy: 'claude:A' }] }, 'claude:A') === null,
    `no lite snapshot past ${SEEN.SNAP_MAX_ITEMS} own items or ${SEEN.SNAP_MAX_BYTES} B, without a key or a snapshot (that group is re-sent whole once)`);
  const ms = SEEN.marksOf({ ...s, _groupSnap: { 'T-a': snap, 'T-b': many } }, '9.9.1', 'claude:A');
  const rs = SEEN.restoreMarks(JSON.parse(JSON.stringify(ms)), '9.9.1');
  ok(JSON.stringify(rs._groupSnap['T-a']) === JSON.stringify(lite) && !('T-b' in rs._groupSnap) && JSON.stringify(SEEN.marksOf({ ...s, ...rs }, '9.9.1', 'claude:A').snap) === JSON.stringify(ms.snap),
    'the lite snapshot rides the marks and comes back as _groupSnap (a restored one re-persists unchanged)');
  ok(!('T-a' in SEEN.restoreMarks({ ...ms, snap: { 'T-a': { ...lite, backlog: 'x' } } }, '9.9.1')._groupSnap), 'a malformed snapshot is not restored');
  // the wiring pins: ONE spelling in sessionFromMeta, called by all three restore paths
  ok(gateOf(sfmSrc) && gateOf(/\n    \.\.\.restoreMarks\(meta\.seenMarks, BUILD_VERSION\), /.test(sfmSrc)) && (brSrc.match(/= sessionFromMeta\(meta, \{/g) || []).length === 3
    && verdictOf(/const BUILD_VERSION = \(\(\) => \{ try \{ return require\('\.\.\/\.\.\/package\.json'\)\.version; \}/.test(brSrc)),
    'WIRING PIN: boot-restore\'s sessionFromMeta spreads restoreMarks(meta.seenMarks, BUILD_VERSION) — the one meta→session spelling all three restore paths call');
}

// ── fixtures: groups in the REAL SHAPE (lengths and counts of the production store, 2026-10-14 — no contents) ──
const WORDS = 'lane verify census harness restart marks budget index folder shared context hook inject session group report gate suite fixture control'.split(' ');
const textOf = (n, seed) => { let out = '', i = seed; while (B(out) < n) out += (out ? ' ' : '') + WORDS[(i = (i * 7 + 3) % WORDS.length)]; return out.slice(0, n); };
const DAY = 86400000, T0 = Date.UTC(2026, 9, 14);
function mkFolder(dir, nFiles, nameLen, seed) {
  fs.mkdirSync(dir, { recursive: true });
  const sizes = [480, 1900, 3500, 6200, 9800, 14000, 21000, 44000, 88000, 355000];
  for (let i = 0; i < nFiles; i++) {
    const sub = i % 9 === 4 ? 'vibespace-designs/' : '';
    const stem = textOf(Math.max(8, nameLen - sub.length - 7 - (i % 5) * 2), seed + i).replace(/ /g, '-');
    const p = path.join(dir, `${sub}${stem}-${String(i).padStart(3, '0')}.md`);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, '');
    fs.truncateSync(p, sizes[(i * 7 + seed) % sizes.length]);   // sparse: the size shows, the tmpfs holds nothing
    const t = new Date(T0 - ((i * 37 + seed * 11) % 60) * DAY - i * 1000);
    fs.utimesSync(p, t, t);
  }
}
// three groups: the lanes group, the personal project, the school group (their shapes)
const SHAPES = [
  { title: 'VibeSpace 车道', obj: 375, open: 12, item: 294, progress: 500, note: 194, files: 78, nameLen: 33 },
  { title: '个人项目', obj: 155, open: 51, item: 274, progress: 500, note: 121, files: 78, nameLen: 33 },
  { title: '学校', obj: 135, open: 0, item: 0, progress: 76, note: 172, files: 158, nameLen: 55 },
];
// B-55dc: the hook routes decide membership on a READ answer — the deciding door awaits a cwd's first realpath and a
// discover row's first stat, off the loop, then re-enters. This rig calls the routes SYNCHRONOUSLY, so a store is warmed
// (those first reads landed) before its first prompt, as a live hub's hook answers after them.
async function warmMembership(tasks, cwds) {
  for (const cwd of cwds) await tasks.groupsForSessionDecided({ cwd });
  for (let k = 0; k < 12; k++) { await tasks._mfacts.settled(); await new Promise((r) => setImmediate(() => setImmediate(r))); if (!tasks._mfacts.busy()) break; }
}
function mkStore(tag, { shapes = SHAPES, cwd, sessionKeys = [], settings = {} } = {}) {
  const dataDir = path.join(tmp, tag);
  fs.mkdirSync(dataDir, { recursive: true });
  const t1 = new TaskGroupManager({ dataDir, onChange: () => {}, getSetting: (k) => settings[k] });
  const ids = [];
  shapes.forEach((sh, gi) => {
    const ctx = path.join(dataDir, `ctx-${gi}-` + 'c'.repeat(8));
    mkFolder(ctx, sh.files, sh.nameLen, gi * 13 + 1);
    ids.push(t1.create({ title: sh.title, objective: textOf(sh.obj, gi), folders: [cwd], contextDir: ctx }).id);
  });
  // the long backlog + activity log go in through the store file (500 addProgress calls would rewrite TASK.md 500 times)
  const file = landed(path.join(dataDir, 'task-groups.json'));   // lane lg-store-writes U5: the creates' write lands first (the fixture is written over the landed file, never under a queued one)
  const doc = JSON.parse(fs.readFileSync(file, 'utf-8'));
  shapes.forEach((sh, gi) => {
    const t = doc.tasks[ids[gi]];
    t.backlog = Array.from({ length: sh.open }, (_, i) => ({ id: `B-${gi}${String(i).padStart(3, '0')}`, text: textOf(sh.item, i + gi), status: 'open', addedAt: T0 - i * DAY, addedBy: sessionKeys[i % Math.max(1, sessionKeys.length)] || 'claude:x', claimedBy: sessionKeys.length ? [sessionKeys[(i * 3) % sessionKeys.length]] : [] }));
    t.progress = Array.from({ length: sh.progress }, (_, i) => ({ id: `P-${gi}${String(i).padStart(4, '0')}`, at: T0 - (sh.progress - i) * 600000, note: textOf(sh.note, i * 3 + gi), session: sessionKeys[i % Math.max(1, sessionKeys.length)] || 'claude:x' }));
    t.contentUpdatedAt = t.updatedAt = T0;
  });
  fs.writeFileSync(file, JSON.stringify(doc));
  return { tasks: new TaskGroupManager({ dataDir, onChange: () => {}, getSetting: (k) => settings[k] }), ids, dataDir };
}

// ════════ §2 the restart legs on the real routes ════════
console.log('§2 the restart on the real routes');
const work = path.join(tmp, 'work');
// the backlog's parkers / claimants: 13 peers (the session under test holds none — its per-turn cleanup nudge is not the subject)
const PEERS = Array.from({ length: 13 }, (_, i) => `claude:P${i}`);
fs.mkdirSync(work, { recursive: true });
{
  const { tasks, ids } = mkStore('r2', { cwd: work, sessionKeys: PEERS });
  await warmMembership(tasks, [work]);
  const meta = mkMeta();
  const rig = mkRig({ tasks, meta });
  const A = mkSession('A', work);
  rig.activeSessions.set('A', A); seedMeta(meta, A);
  const w0 = meta.writes();
  const c1 = rig.prompt('A');
  const sm = (meta.readSessionMeta('sock-A') || {}).seenMarks;
  ok(gateOf(c1.includes('<vibespace-task-context>')) && verdictOf(ids.every((g) => c1.includes(g))), 'first prompt: the FULL multi-context of the three groups (as before)', c1.slice(0, 200));
  ok(meta.writes() === w0 + 1 && gateOf(sm) && gateOf(ids.every((g) => typeof sm.groupSeenAt[g] === 'number' && SEEN.isSigDigest(sm.ctxSig[g]))) && (meta.readSessionMeta('sock-A') || {}).agentToken === A.agentToken,
    'the marks are written to the session meta WITH that answer (one write; the meta\'s other fields kept)', sm);
  const c2 = rig.prompt('A');
  ok(!c2.includes('<vibespace-task-context>') && meta.writes() === w0 + 1, 'a quiet turn: nothing re-sent and NO meta write (the marks did not move)', { writes: meta.writes() - w0 });

  // a restart: the routes' memory is gone, the session comes back through sessionFromMeta
  const rigR = restart(rig, meta, ['A'], { tasks });
  const AR = rigR.activeSessions.get('A');
  ok(AR._marksRestored === true && verdictOf(ids.every((g) => AR._groupSeenAt[g] === sm.groupSeenAt[g])), 'sessionFromMeta restores the marks (and _marksRestored)');
  const r1 = rigR.prompt('A');
  ok(!r1.includes('<vibespace-task-context>') && !r1.includes('was UPDATED') && gateOf(/<vibespace-task-unchanged>VibeSpace restarted; unchanged since you last saw them, so not repeated: /.test(r1)) && gateOf(ids.every((g) => r1.includes(`(${g})`))) && B(r1) < 700,
    `restart, nothing changed: no group re-sent — ONE line names the three (${B(r1)} B vs ${B(c1)} B before)`, r1);
  const r2 = rigR.prompt('A');
  ok(!r2.includes('vibespace-task-unchanged') && !r2.includes('<vibespace-task-context>'), 'the pointer rides the FIRST prompt after the restart only', r2.slice(0, 200));

  // a group changed while the server was down → only that group is re-sent (whole: the diff snapshot is not persisted)
  const rigX = restart(rig, meta, ['A'], { tasks });
  tasks.addProgress(ids[0], { note: 'landed the seen marks', session: 'claude:B' });
  const x1 = rigX.prompt('A');
  ok(gateOf(x1.includes('<vibespace-task-update>')) && gateOf(x1.includes(`(${ids[0]}) changed since your last update`)) && gateOf(x1.includes('landed the seen marks')) && !x1.includes('<vibespace-task-context>') && B(x1) < 1500
    && verdictOf(new RegExp(`so not repeated: "[^"]+" \\(${ids[1]}\\), "[^"]+" \\(${ids[2]}\\)`).test(x1)),
    `restart with ONE group changed: that group arrives as its DIFF (the lite snapshot), the other two named as not repeated (${B(x1)} B)`, x1.slice(0, 300) + ' …… ' + x1.slice(-400));
  const x2 = rigX.prompt('A');
  ok(!x2.includes('<vibespace-task-context>') && !x2.includes('vibespace-task-unchanged'), 'and the next turn is quiet again');
  // a context-folder file touched (outside the store — no content instant moves) → that group re-sent
  const rigF = restart(rig, meta, ['A'], { tasks });
  const g2dir = tasks.contextDirOf(ids[1]);   // lane task-group-context: the 记笔记 row's folder
  fs.writeFileSync(path.join(g2dir, 'new-notes-from-a-peer.md'), 'x'.repeat(321));
  tasks._sigCache && tasks._sigCache.clear();
  const f1 = rigF.prompt('A');
  ok(gateOf(f1.includes('was UPDATED')) && gateOf(f1.includes(`(${ids[1]})`)) && gateOf(f1.includes(`- ${g2dir}/ — `)) && verdictOf(new RegExp(`so not repeated: "[^"]+" \\(${ids[0]}\\), "[^"]+" \\(${ids[2]}\\)`).test(f1)),
    'restart with a context-folder file added: the digest no longer matches ⇒ that group re-sent whole (its Context row told again), the others named', f1.slice(0, 300));
  // a session holding more than SNAP_MAX_ITEMS items has no lite snapshot: a moved group is re-sent whole once
  {
    const { tasks: t2, ids: i2 } = mkStore('r2h', { cwd: work, sessionKeys: ['claude:H'], shapes: [SHAPES[1]] });   // H parked / holds all 51
    await warmMembership(t2, [work]);
    const metaH = mkMeta(), rigH = mkRig({ tasks: t2, meta: metaH });
    const H = mkSession('H', work); rigH.activeSessions.set('H', H); seedMeta(metaH, H);
    rigH.prompt('H');
    const smH = metaH.readSessionMeta('sock-H').seenMarks;
    t2.addProgress(i2[0], { note: 'a peer moved it', session: 'claude:P1' });
    const h1 = restart(rigH, metaH, ['H'], { tasks: t2 }).prompt('H');
    ok(!(i2[0] in smH.snap) && gateOf(h1.includes('was UPDATED')) && verdictOf(h1.includes('<vibespace-task-context>')), 'a session holding 51 items: no lite snapshot is kept — its moved group is re-sent whole once (the old no-snapshot path)', Object.keys(smH.snap));
  }
  // ACCEPTED EDGE: an item the session claimed AFTER its last delivery is not in its lite snapshot — the diff names it as parked
  {
    const { tasks: t3, ids: i3 } = mkStore('r2e', { cwd: work, sessionKeys: PEERS, shapes: [SHAPES[0]] });
    await warmMembership(t3, [work]);
    const metaE = mkMeta(), rigE = mkRig({ tasks: t3, meta: metaE });
    const E = mkSession('E', work); rigE.activeSessions.set('E', E); seedMeta(metaE, E);
    rigE.prompt('E');
    const g = t3.get(i3[0]);
    t3.update(i3[0], { backlog: g.backlog.map((b, i) => (i === 0 ? { ...b, claimedBy: [...b.claimedBy, 'claude:E'] } : b)) });
    const e1 = restart(rigE, metaE, ['E'], { tasks: t3 }).prompt('E');
    ok(gateOf(e1.includes('<vibespace-task-update>')) && verdictOf(e1.includes(`[${g.backlog[0].id}]`)), `an item claimed after the last delivery still surfaces in the diff (as "Backlog PARKED" — the lite snapshot never held it; the report names the edge)`, e1.slice(0, 400));
  }
  // an OLDER meta (no seenMarks): today's behaviour — everything once
  const metaOld = mkMeta();
  const O = mkSession('O', work); seedMeta(metaOld, O);
  const rigO = restart(null, metaOld, ['O'], { tasks });
  const o1 = rigO.prompt('O');
  ok(gateOf(o1.includes('<vibespace-task-context>')) && gateOf(ids.every((g) => o1.includes(g))) && !o1.includes('vibespace-task-unchanged') && rigO.activeSessions.get('O')._marksRestored === undefined,
    'a meta with NO marks (written before this lane): the full context once, as today', o1.slice(0, 160));
  // SessionStart after a restart (a CLI resume / compact) carries everything — the next prompt names nothing
  const rigS = restart(rig, meta, ['A'], { tasks });
  const s1 = rigS.start('A'), s2 = rigS.prompt('A');
  ok(gateOf(s1.includes('<vibespace-task-context>')) && !s2.includes('vibespace-task-unchanged') && rigS.activeSessions.get('A')._marksRestored === false,
    'a SessionStart after the restart sends the full context (its source is not known — a compact needs it) and clears the pointer');
}
{
  // the intros: a no-group session (tools intro) that is also a designated manager (manager intro); the preamble; jobs
  const lone = path.join(tmp, 'lone');
  fs.mkdirSync(lone, { recursive: true });
  const tasks = new TaskGroupManager({ dataDir: path.join(tmp, 'r2b'), onChange: () => {} });
  const settings = { 'agents.allowGroupManagement': true, 'agents.injectPreamble': 'standing instructions for the fleet' };
  const userState = { sessionConfigs: { 'claude:L': { groupManager: true } } };
  const since = [];
  const jobs = { ready: true, updatesFor: (caller, ts) => { since.push(ts); return { text: '', lastTs: 4242 }; }, digestFor: () => '', peekNotifs: () => [] };
  const meta = mkMeta();
  const rig = mkRig({ tasks, meta, settings, userState, jobs });
  const L = mkSession('L', lone);
  rig.activeSessions.set('L', L); seedMeta(meta, L);
  const c1 = rig.prompt('L');
  const sm = meta.readSessionMeta('sock-L').seenMarks;
  ok(gateOf(c1.includes('<vibespace-session-tools>')) && gateOf(c1.includes('</vibespace-group-manager>')) && gateOf(c1.includes('standing instructions for the fleet')) && sm.toolsIntro === VERSION && sm.mgrIntro === VERSION && typeof sm.preamble === 'string' && sm.jobsTs === 4242,
    'first prompt: tools intro + manager intro + preamble; the marks name the build (intros), the hash (preamble), the jobs cursor', sm);
  const rigR = restart(rig, meta, ['L'], { tasks, settings, userState, jobs });
  const r1 = rigR.prompt('L');
  ok(!r1.includes('<vibespace-session-tools>') && !r1.includes('vibespace-group-manager>') && !r1.includes('standing instructions for the fleet') && since[since.length - 1] === 4242,
    'restart under the SAME build: no intro, no preamble repeated, the jobs update reads from the persisted cursor (4242, not 0)', { r1: r1.slice(0, 200), since });
  const rigN = restart(rig, meta, ['L'], { tasks, settings, userState, jobs, from: sessionFromMetaAt('0.0.1-next') });
  const n1 = rigN.prompt('L'), n2 = rigN.prompt('L');
  ok(gateOf(n1.includes('<vibespace-session-tools>')) && gateOf(n1.includes('</vibespace-group-manager>')) && !n1.includes('standing instructions for the fleet') && !n2.includes('<vibespace-session-tools>'),
    'a NEW build: the tools intro and the manager intro taught ONCE again; the preamble (the user\'s text, unchanged) is not', n1.slice(0, 200));
  settings['agents.injectPreamble'] = 'new standing instructions';
  const rigP = restart(rig, meta, ['L'], { tasks, settings, userState, jobs });
  ok(verdictOf(rigP.prompt('L').includes('new standing instructions')), 'a CHANGED preamble after the restart: re-sent (its hash differs)');
}

// ════════ §3 RED control: no persist call ⇒ the base (everything again) ════════
console.log('§3 RED control');
let patchN = 0;
const loadPatched = (rel, cuts) => {
  let out = fs.readFileSync(path.join(REPO, rel), 'utf8');
  for (const [a, b] of cuts) { if (!out.includes(a)) throw new Error(`patch anchor missing in ${rel}: ${a.slice(0, 60)}`); out = out.split(a).join(b); }
  out = out.replace(/require\('(\.\.?\/[^']+)'\)/g, (_, m) => `require(${JSON.stringify(path.join(REPO, path.dirname(rel), m))})`);
  out = out.replace(/require\('([a-z@][^'.][^']*)'\)/g, (_, m) => `require(${JSON.stringify(require.resolve(m, { paths: [path.join(REPO, path.dirname(rel))] }))})`);
  const f = path.join(tmp, `patched-${patchN++}-${path.basename(rel)}`);
  fs.writeFileSync(f, out);
  return require(f);
};
{
  const noPersist = loadPatched('src/agent-routes.js', [['carry.close(ctx, () => persistSeenMarks(s, key));', 'carry.close(ctx, () => {});']]);   // lane report-mark-on-ack: the persist rides the carry's close
  const { tasks, ids } = mkStore('r3', { cwd: work, sessionKeys: PEERS });
  await warmMembership(tasks, [work]);
  const run = (routesMod) => {
    const meta = mkMeta();
    const rig = mkRig({ tasks, meta, routesMod });
    const A = mkSession('A', work); rig.activeSessions.set('A', A); seedMeta(meta, A);
    rig.prompt('A');
    const rigR = mkRig({ tasks, meta, routesMod });
    rigR.activeSessions.set('A', sessionFromMeta(meta.readSessionMeta('sock-A'), { sockName: 'sock-A', backend: 'claude' }));
    return rigR.prompt('A');
  };
  const base = run(noPersist), now = run(ROUTES);
  ok(gateOf(base.includes('<vibespace-task-context>')) && gateOf(ids.every((g) => base.includes(g))) && B(base) > 5000, `CONTROL: without the persist call a restart re-sends the full context (${B(base)} B — the base behaviour)`);
  ok(!now.includes('<vibespace-task-context>') && B(now) < 700, `…and with it, ${B(now)} B`);
  const src = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  ok((src.match(/\n    const delivery = carry\.close\(ctx, \(\) => persistSeenMarks\(s, key\)\);[^\n]*\n    res\.json\(\{ success: true, context: ctx, \.\.\.\(delivery \? \{ delivery \} : \{\}\) \}\);/g) || []).length === 2,
    'WIRING PIN: both hook routes persist the marks once they MOVED — the carry\'s close (at the confirm; at once for a caller that does not confirm), on the line before their answer (task-context and prompt-context)');
}

// ════════ §4 the budget table ════════
// lane task-group-context: the old budgeted folder index (newest files that fit + a pointer) is gone — the folder is a ROW
// of the Context table, told at its depth within the table's budget, stepping down and SAYING so when it does not fit
// (scripts/test-task-groups-context.mjs has the levels and the words). What this section keeps: the rules part is untouched by
// the budget, the school group's SessionStart is whole under the cap, show --full lists every file through the belt.
console.log('§4 the Context table budget (the old folder index)');
{
  const { tasks, ids } = mkStore('r4', { cwd: work, shapes: [SHAPES[2]] });
  await warmMembership(tasks, [work]);
  const id = ids[0], dir = tasks.contextDirOf(id);
  const set = (v) => { tasks._getSetting = (k) => (k === 'tasks.contextIndexBytes' ? v : undefined); };
  set(undefined);
  ok(tasks.contextIndexBytes() === 10240, 'the table\'s budget defaults to 10 KB (the key B-86d3 gave the folder index, kept)', tasks.contextIndexBytes());
  // the rules part rides above it untouched; the whole context
  // lane teach-clock-scrub: both renders at ONE clock — the head holds the zone sentence's date, so a midnight between them is a red
  const D = Date.now, T = D(); Date.now = () => T;
  let ctxOff, ctxOn; try { set(0); ctxOff = tasks.renderContext(id, {}); set(undefined); ctxOn = tasks.renderContext(id, {}); } finally { Date.now = D; }
  const head = (c) => c.slice(0, c.indexOf('## Context'));
  ok(head(ctxOff) === head(ctxOn) && gateOf(ctxOn.includes('### Reporting back')) && gateOf(ctxOn.includes('### Using the shared context folder')) && verdictOf(ctxOn.includes('## Activity log')),
    'the rules / tools part is byte-identical whatever the table\'s budget; the folder teaching and the activity log follow the table', { off: B(ctxOff), on: B(ctxOn) });
  ok(verdictOf(new RegExp(`- ${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/ — \\(no note yet\\) \\(agents keep the group's shared notes here\\) \\[over the injection budget: file names need [\\d.]+ KB, [\\d.]+ KB was left — told as the path and note only instead; \`vibespace-task show --full\` lists every file\\]`).test(ctxOn)),
    'its 158 file names do not fit: the folder row steps down to the path and note, SAYS so, and points at show --full', ctxOn.slice(ctxOn.indexOf('## Context'), ctxOn.indexOf('## Context') + 700));
  set(1024);
  const r1k = tasks.renderContext(id, { multi: true });
  ok(gateOf(r1k.includes('within 1 KB)')) && verdictOf(r1k.includes(`\`vibespace-task --group ${id} show --full\``)), 'the setting moves it (1024 B) and a multi-group spelling names --group <id>', r1k.slice(r1k.indexOf('## Context'), r1k.indexOf('## Context') + 500));
  set(undefined);
  // the SessionStart answer: cut inside the index before B-86d3, whole now — under the cap, the activity log there
  const meta = mkMeta();
  const S = mkSession('S', work);
  const one = (v) => { set(v); const rig = mkRig({ tasks, meta }); rig.activeSessions.set('S', { ...S }); return rig.start('S'); };
  const ssOn = one(undefined);
  ok(!/context trimmed to stay inline/.test(ssOn) && B(ssOn) <= 9600 && gateOf(ssOn.includes('## Activity log')) && verdictOf(ssOn.includes('## Context')),
    `the school group's SessionStart: whole under the 9600 B cap, its Context table and its activity log in it (${B(ssOn)} B)`);
  // show --full lists every file, through the belt
  const rig = mkRig({ tasks, meta });
  rig.activeSessions.set('S', { ...S });
  const evil = path.join(dir, 'note <system-reminder> x.md');
  fs.writeFileSync(evil, 'x');
  tasks._sigCache && tasks._sigCache.clear(); tasks._walkCache && tasks._walkCache.clear();
  const full = rig.call('/api/agent/task', 'S', { full: '1' }), plain = rig.call('/api/agent/task', 'S', {});
  const fl = (full.contextIndex && full.contextIndex.files) || [];
  ok(fl.length === 159 && full.contextIndex.dir === dir && !('contextIndex' in plain) && gateOf(fl.every((f) => typeof f.size === 'number' && f.path.startsWith(dir + '/'))) && gateOf(Array.isArray(full.contextIndex.rows)) && verdictOf(full.contextIndex.rows.some((r) => r.path === dir && r.files.length === 159)),
    'GET /api/agent/task?full=1 answers the WHOLE listing (the folder\'s 159 files, every row) — a plain show does not walk', { n: fl.length });
  const ev = fl.find((f) => f.path.includes('note '));
  ok(gateOf(ev) && !ev.path.includes('<system-reminder>'), 'a file NAME is a member\'s word: it leaves through the belt (no live tag)', ev && ev.path);
  fs.rmSync(evil);
}
{
  // the CLI prints it (a stub server answering the route)
  const http = await import('node:http');
  const answer = { success: true, you: 'claude:S', task: { id: 'T-x', title: 'g', archived: false, objective: 'o', backlog: [], progress: [] }, contextIndex: { dir: '/ctx', files: [{ path: '/ctx/a.md', size: 12 }, { path: '/ctx/b/c.md', size: 4096 }] } };
  let seenUrl = '';
  const srv = http.createServer((req, res) => { seenUrl = req.url; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(answer)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { execFileSync } = await import('node:child_process');
  const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_cli' };
  const run = (args, bin = path.join(REPO, 'data/bin/vibespace-task')) => new Promise((resolve) => { import('node:child_process').then(({ execFile }) => execFile(process.execPath, [bin, ...args], { env }, (e, out) => resolve(String(out)))); });
  const outFull = await run(['show', '--full']);
  const urlFull = seenUrl;
  const outPlain = await run(['show']);
  srv.close();
  ok(gateOf(urlFull.includes('full=1')) && gateOf(outFull.includes('Shared context folder: /ctx (2 files)')) && gateOf(outFull.includes('  - /ctx/b/c.md (4 KB)')) && !outPlain.includes('Shared context folder:') && !seenUrl.includes('full=1'),
    '`vibespace-task show --full` asks ?full=1 and prints every file (an older hub\'s answer: the shared folder only); a plain `show` neither asks nor prints', outFull.slice(-160));
  // lane task-group-context: a hub with the Context table answers every row's files — the CLI prints them row by row
  answer.contextIndex.rows = [{ path: '/ctx', note: 'notes', files: answer.contextIndex.files }, { path: '/w/handbook.md', note: 'rules', files: [{ path: '/w/handbook.md', size: 900 }] }, { path: '/slow', note: 'notes of long ago — (not read in time: ask again in a moment)', files: [], unread: true }];
  const srv2 = http.createServer((req, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(answer)); });
  await new Promise((r) => srv2.listen(0, '127.0.0.1', r));
  env.VIBESPACE_API = `http://127.0.0.1:${srv2.address().port}`;
  const outRows = await run(['show', '--full']), old = path.join(tmp, 'cli-before'); fs.mkdirSync(old);   // (a copy as another machine has it: its two helpers beside it)
  for (const f of ['cli-call.js', 'agent-cli-text.js']) fs.copyFileSync(path.join(REPO, 'src', f), path.join(old, f));
  const cli = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-task'), 'utf8'), cut = "(row.unread ? '' : ' (' + row.files.length"; ok(cli.split(cut).length === 2, 'the words of a row without its files stand in one place');
  fs.writeFileSync(path.join(old, 'vibespace-task'), anchored(cli, cut, "(false ? '' : ' (' + row.files.length", 'each row with its count')); const outOld = await run(['show', '--full'], path.join(old, 'vibespace-task')), slow = '  /slow — notes of long ago — (not read in time: ask again in a moment)';
  srv2.close();
  ok(outRows.includes(`${slow}\n`) && outOld.includes(`${slow} (0 files)\n`), '…and one that was not read in time says so, and counts no files; CONTROL (each row with its count): it says «0 files»', [outRows.slice(-200), outOld.slice(-200)]);
  ok(gateOf(outRows.includes("Context table — every row's files:")) && gateOf(outRows.includes('  /ctx — notes (2 files)')) && gateOf(outRows.includes('    - /ctx/b/c.md (4 KB)')) && gateOf(outRows.includes('  /w/handbook.md — rules (1 file)')) && !outRows.includes('Shared context folder:'),
    '…a hub with the Context table: every row\'s files, row by row', outRows.slice(-260));
  void execFileSync;
}

// ════════ §5 the measurement: 13 sessions × 3 groups in the real shape ════════
console.log('§5 measurement — 13 sessions × 3 groups, the real shape');
{
  const N = 13;
  const keys = Array.from({ length: N }, (_, i) => `claude:S${i}`);
  const { tasks, ids } = mkStore('r5', { cwd: work, sessionKeys: keys });
  await warmMembership(tasks, [work]);
  const firstTurn = (routesMod, { change = false, marks = true } = {}) => {
    const meta = mkMeta();
    const rig = mkRig({ tasks, meta, routesMod });
    for (let i = 0; i < N; i++) { const s = mkSession(`S${i}`, work); rig.activeSessions.set(`S${i}`, s); seedMeta(meta, s); }
    let before = 0;
    for (let i = 0; i < N; i++) before += B(rig.prompt(`S${i}`));
    if (change) tasks.addProgress(ids[0], { note: textOf(194, 99), session: 'claude:peer' });
    const rigR = mkRig({ tasks, meta, routesMod });
    for (let i = 0; i < N; i++) {
      const m = meta.readSessionMeta(`sock-S${i}`) || {};
      if (!marks) delete m.seenMarks;
      rigR.activeSessions.set(`S${i}`, sessionFromMeta(m, { sockName: `sock-S${i}`, backend: 'claude' }));
    }
    let after = 0;
    for (let i = 0; i < N; i++) after += B(rigR.prompt(`S${i}`));
    return { before, after };
  };
  const baseSame = firstTurn(ROUTES, { marks: false });
  const nowSame = firstTurn(ROUTES);
  const baseChg = firstTurn(ROUTES, { marks: false, change: true });
  const nowChg = firstTurn(ROUTES, { change: true });
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  quiet(`    first turn after a restart (13 sessions × 3 groups):`);
  quiet(`      nothing changed        base ${kb(baseSame.after)}  now ${kb(nowSame.after)}`);
  quiet(`      the lanes group moved  base ${kb(baseChg.after)}  now ${kb(nowChg.after)}`);
  ok(baseSame.after > 90 * 1024 && nowSame.after < baseSame.after * 0.08, `nothing changed: ${kb(baseSame.after)} (base) → ${kb(nowSame.after)} — the 13 pointer lines only`);
  ok(nowChg.after < baseChg.after * 0.2 && nowChg.after > nowSame.after, `the lanes group moved: ${kb(baseChg.after)} (base) → ${kb(nowChg.after)} — its diff + the pointer`);
  // each group's Context table in the three-group SessionStart (lane task-group-context: one shared room, rows step down)
  // B-52fa: the budget is measured with the scratch dir written as ONE fixed-length stand-in (a default TMPDIR's 24 chars) —
  // its path rides every Context row, and a verifier's 87-char TMPDIR made this leg red (test-prompt-budget ③b pins the shape)
  const multi = tasks.renderMultiContext(ids, {}), multiFixed = multi.split(tmp).join('/vs-seenmarks-fixture-00');
  ok(B(multiFixed) <= 9600 && verdictOf(ids.every((id) => multi.includes(`### "${tasks.get(id).title}"\n`))), `the three groups' layered context, every Context table in it, under the cap (${kb(B(multiFixed))}, its scratch dir as a 24-char stand-in; ${kb(B(multi))} on the real ${tmp.length}-char path)`);
}

// ════════ §6 THE OWNER'S CONSTRAINT (lane task-group-fanout, 2026-10-24): what the model is told must not change ════════
// The hook path's Context-table signature moved OFF the main thread (a SafeFs read per told row, awaited ≤ the bound). ONE
// store, ONE folder tree, two rigs over the same routes: the CONTROL with no off-thread reader — the old synchronous walk,
// the base's own road — and the NEW road (a real SafeFs pool). The same sequence of folder edits + turns; every delivery
// compared BYTE FOR BYTE. Then the stale path: a read that misses its bound tells nothing new at that turn and moves no
// mark; the next turn tells all of it — exactly the control's delivery of the turn before (never dropped).
console.log('§6 the Context read off the main thread (lane task-group-fanout): byte-identical deliveries, the stale path');
{
  const { SafeFs } = require('../src/safe-fs.js');
  const pool = new SafeFs({ poolSize: 2, name: 'seenmarks-fanout' });
  // WHAT A TURN WAITS FOR (主开发 r18254; the second hosted look of 2.369.462): a turn whose words are compared with the control's is given
  // its read, however long the machine takes over it. The bound was 150 ms for every turn, and the first of them timed the start of the
  // pool's two workers as well: there both the start and the first prompt went without their read (the last control of this block is that
  // look). Now LANDS stands behind the product's own end of a read (10 s), each worker has answered once before the first turn, and an
  // answer's age is counted from its landing (the product counts it from the ask, and holds it fresh for 4 s)
  const LANDS = 60000;
  await Promise.all([0, 1].map(() => pool.call('stat', { path: tmp }, { timeoutMs: LANDS })));
  const ops = { contextRow: 0 };
  const counted = { call: (op, payload, o) => { if (op in ops) ops[op]++; return pool.call(op, payload, o); } };
  let road = null;   // the off-thread reader the store sees — null = the CONTROL (the old synchronous signature)
  const root6 = path.join(tmp, 'f6'), work6 = path.join(root6, 'work'), dirA = path.join(root6, 'notes'), dirC = path.join(root6, 'handbook'), fileB = path.join(root6, 'brief.md');
  let clock = T0;
  const put = (p, text) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); const t = new Date(clock += 60000); fs.utimesSync(p, t, t); };
  fs.mkdirSync(work6, { recursive: true });
  for (let i = 0; i < 6; i++) put(path.join(dirA, `note-${i}.md`), textOf(200 + i * 40, i));
  put(path.join(dirC, 'HANDOFF.md'), textOf(600, 3)); put(path.join(dirC, 'guide', 'part-1.md'), textOf(300, 4)); put(fileB, textOf(900, 7));
  const dataDir6 = path.join(root6, 'data'); fs.mkdirSync(dataDir6, { recursive: true });
  const tasks = new TaskGroupManager({ dataDir: dataDir6, onChange: () => {}, getSetting: () => undefined, mirrorFs: () => road, sigBoundMs: LANDS });
  const g1 = tasks.create({ title: 'Fanout notes', objective: textOf(120, 1), ctx: [{ path: work6, tags: ['discover'], tell: 'note' }, { path: dirA, tell: 'names' }, { path: fileB, tell: 'contents' }] }).id;
  const g2 = tasks.create({ title: 'Fanout handbook', objective: textOf(90, 2), ctx: [{ path: work6, tags: ['discover'], tell: 'note' }, { path: dirC, tell: 'index' }, { ref: g1 }] }).id;
  const rigC = mkRig({ tasks, meta: mkMeta() }), rigN = mkRig({ tasks, meta: mkMeta() });
  for (const rig of [rigC, rigN]) rig.activeSessions.set('A', mkSession('A', work6));
  { const put0 = tasks._sigPut; tasks._sigPut = function (k, v) { return put0.call(this, k, { ...v, at: Date.now() }); }; }   // the age of an answer, from its landing
  await warmMembership(tasks, [work6]);   // B-55dc: membership's first reads landed before the synchronous CONTROL rig asks (road null = fs.promises)
  const fresh = () => { for (const c of [tasks._sigCache, tasks._walkCache, tasks._resCache]) if (c) c.clear(); };   // every turn reads (the 4 s TTL is not the subject)
  // the new road's call, awaited (the route re-enters itself once the read settled); main-thread readdir under the fixture counted
  const callN = (route, id) => new Promise((resolve) => {
    const s = rigN.activeSessions.get(id);
    const req = { headers: { authorization: 'Bearer ' + s.agentToken }, query: {}, body: {} };
    const l = console.log, w = console.warn;
    console.log = (...a) => routeLog.push(a.join(' ')); console.warn = (...a) => routeLog.push(a.join(' '));
    const res = { json: (o) => { console.log = l; console.warn = w; resolve(o || {}); }, status: () => res };
    rigN.routes[`GET ${route}`](req, res);
  });
  let mainWalks = 0;
  const realReaddir = fs.readdirSync;
  fs.readdirSync = function (p, ...a) { if (String(p).startsWith(root6 + '/') && !String(p).startsWith(dataDir6)) mainWalks++; return realReaddir.call(this, p, ...a); };
  // THE LATE READER: it answers only when release() says so, so a turn on it misses its bound on any machine, and 1 ms is bound enough;
  // release() ends when every call it lets go was answered and the reads that were under way have landed
  const held = [];
  const slow = { call: (op, payload, o) => new Promise((resolve, reject) => { held.push(() => pool.call(op, payload, o).then(resolve, reject)); }) };
  const release = async () => { const reads = [...(tasks._sigReads || new Map()).values()]; await Promise.all(held.splice(0).map((go) => go())); await Promise.all(reads); };
  const over = (r) => { road = r; tasks._sigBoundMs = r === slow ? 1 : LANDS; fresh(); };   // the next call's reader, and its bound
  const turn = async (route, id = 'A', reader = counted) => {
    over(null); const w0 = mainWalks;
    const c = (route === 'task-context' ? rigC.start(id) : rigC.prompt(id));
    const cWalks = mainWalks - w0;
    over(reader); const w1 = mainWalks;
    const n = ((await callN(`/api/agent/${route}`, id)).context) || '';
    return { c, n, cWalks, nWalks: mainWalks - w1 };
  };
  const STEPS = [
    ['SessionStart', null, 'task-context'],
    ['the first prompt', null],
    ['nothing changed', null],
    ['a listed note edited (size + mtime)', () => put(path.join(dirA, 'note-2.md'), textOf(500, 9))],
    ['a note added', () => put(path.join(dirA, 'note-9.md'), textOf(250, 11))],
    ['the contents-told brief rewritten', () => put(fileB, textOf(700, 12))],
    ['a key file edited', () => put(path.join(dirC, 'HANDOFF.md'), textOf(650, 13))],
    ['a nested file removed', () => fs.rmSync(path.join(dirC, 'guide', 'part-1.md'))],
    ['an Activity line (no file moved)', () => tasks.addProgress(g1, { note: 'a peer finished the index', session: 'claude:P1' })],
    ['a note removed + an Activity line', () => { fs.rmSync(path.join(dirA, 'note-0.md')); tasks.addProgress(g2, { note: 'the handbook moved', session: 'claude:P2' }); }],
  ];
  const QUIET = new Set(['the first prompt', 'nothing changed']);   // SessionStart told both groups whole; then nothing moved
  const walk = async (steps, id, readerOf = () => counted) => {
    const w = { diffs: [], told: 0, cWalks: 0, nWalks: 0 };
    for (const [name, mutate, route = 'prompt-context'] of steps) {
      if (mutate) mutate();
      const r = await turn(route, id, readerOf(name));
      if (r.c !== r.n) w.diffs.push({ step: name, control: r.c.slice(0, 300), road: r.n.slice(0, 300) });
      const t = /<vibespace-task-(?:context|update)\b/.test(r.c);
      if (t) w.told++;
      if (QUIET.has(name) === t) w.diffs.push({ step: name, why: t ? 'told on a turn where nothing changed' : 'a change was not told' });
      w.cWalks += r.cWalks; w.nWalks += r.nWalks;
      await release();   // what a late reader still holds lands behind its turn
    }
    return w;
  };
  const { diffs, told, cWalks, nWalks } = await walk(STEPS, 'A');
  ok(!diffs.length && told === STEPS.length - QUIET.size, `BYTE-IDENTICAL: ${STEPS.length} turns over ${STEPS.length - 3} folder / store edits — every delivery of the off-thread road equals the old synchronous walk's, byte for byte (${told} told the groups; the ${QUIET.size} quiet turns told nothing)`, diffs);
  ok(cWalks > 0 && nWalks === 0 && ops.contextRow > 0, `the control walked the fixture ON the main thread (${cWalks} readdirSync), the new road never did (${nWalks}) — its facts came from the SafeFs pool (${ops.contextRow} calls, one a row)`, { cWalks, nWalks, ops });
  // ── THE STALE PATH: the late reader ──
  put(path.join(dirA, 'note-5.md'), textOf(333, 21)); tasks.addProgress(g1, { note: 'the stale-path line', session: 'claude:P3' });
  over(null); const cN = rigC.prompt('A');
  const sA = rigN.activeSessions.get('A');
  const marks0 = JSON.stringify([sA._groupSeenAt, sA._ctxSig]);
  over(slow);
  const nN = (await callN('/api/agent/prompt-context', 'A')).context || '';
  ok(gateOf(cN.includes('<vibespace-task-update')) && !nN.includes('<vibespace-task-update') && !nN.includes('the stale-path line') && JSON.stringify([sA._groupSeenAt, sA._ctxSig]) === marks0 && gateOf(sA._sigStale) && g1 in sA._sigStale,
    'turn N, the read missed its bound: NOTHING new told (the control told the update), no seen mark moved, the session holds the group sigStale', { control: cN.slice(0, 160), road: nN.slice(0, 300), stale: sA._sigStale });
  await release();
  const nN1 = (await callN('/api/agent/prompt-context', 'A')).context || '';
  ok(nN1 === cN && !sA._sigStale, 'turn N+1: EVERYTHING told — byte for byte the control\'s turn-N delivery (the read that landed after the mark answers; never dropped) — and the mark is gone', { want: cN.slice(0, 200), got: nN1.slice(0, 200) });
  await release();
  over(null); const cN1 = rigC.prompt('A');
  over(counted); const nN2 = (await callN('/api/agent/prompt-context', 'A')).context || '';
  ok(cN1 === nN2 && !nN2.includes('<vibespace-task-update'), 'turn N+2: nothing told twice (both roads quiet again)', { control: cN1.slice(0, 160), road: nN2.slice(0, 160) });
  // SessionStart on a read that misses its bound: no group is told there, every group waits whole for the first prompt
  rigC.activeSessions.set('B', mkSession('B', work6)); rigN.activeSessions.set('B', mkSession('B', work6));
  over(null); const cS = rigC.start('B'); const cP = rigC.prompt('B');
  over(slow); const nS = (await callN('/api/agent/task-context', 'B')).context || '';
  await release();
  over(counted); const nP = (await callN('/api/agent/prompt-context', 'B')).context || '';
  const nBare = nS.replace(/<vibespace-task-waits>.*?<\/vibespace-task-waits>/, '');   // the one line that names them as waiting (主开发 r18255, §6b)
  ok(gateOf(cS.includes(g1)) && gateOf(cS.includes(g2)) && nBare !== nS && !nBare.includes(g1) && !nBare.includes(g2) && gateOf(nP.includes(g1)) && gateOf(nP.includes(g2)) && !rigN.activeSessions.get('B')._sigStale && !cP.includes(g1),
    'SessionStart on a read that missed its bound tells no group (nothing marked seen; one line names both as waiting) — the first prompt tells both whole', { start: nS.slice(0, 160), first: nP.slice(0, 160) });
  // CONTROL (that hosted look): the first three turns again, the first two on the late reader. The words of its red, step by step
  for (const rig of [rigC, rigN]) rig.activeSessions.set('L', mkSession('L', work6));
  const look = await walk(STEPS.slice(0, 3), 'L', (name) => (name === 'nothing changed' ? counted : slow));
  const groupsIn = (x) => /<vibespace-task-(?:context|update)>/.test(x);
  ok(verdictOf(look.diffs.map((d) => d.step).join() === 'SessionStart,the first prompt') && look.diffs.map((d) => `${groupsIn(d.control)} ${groupsIn(d.road)}`).join() === 'true false,false true',
    'CONTROL (the start and the first prompt both without their read, as in the second hosted look of 2.369.462): the same comparison is red at those two turns — no group at the start, both told at the first prompt, by what had landed behind the start (§6c)', look.diffs);
  fs.readdirSync = realReaddir;
  pool.close();
}

/** the disk calls under a world's folders: a path in its `faults` («readdirSync /a/folder» → a code) fails for the world's reader, and `asked` = every one that is NOT the reader's: the main thread's own */
const WATCHED = new Map(), watchDisk = (name, world) => {
  const TOP = fs.realpathSync(tmp) + path.sep, first = !WATCHED.size && !watchDisk.on; WATCHED.set(name, world); if (!first) return; watchDisk.on = true;
  for (const f of ['statSync', 'lstatSync', 'readdirSync', 'openSync', 'readFileSync', 'realpathSync', 'existsSync', 'accessSync']) {
    const real = fs[f]; fs[f] = Object.assign(function (p, ...a) {
      const at = String(p), w = at.startsWith(TOP) ? WATCHED.get(at.slice(TOP.length).split(path.sep, 1)[0]) : null, code = w && w.answering && w.faults.get(`${f} ${at}`);
      if (code) throw Object.assign(new Error(`${code}: placed`), { code });
      if (w && !w.answering && !at.startsWith(w.data)) w.asked.push(`${f} ${at}`); return real.call(this, p, ...a);
    }, real);
  }
};
// THE WORLD OF §6b AND §6c: a store whose folder and file reads are the suite's own. A path in `late` is held until land() (or fail(): the reader gave up on it), one
// in `refused` is refused at once, any other answers in the very step it is asked: the 1 ms bound is missed by the held ones and by no other, whatever the machine does
// (one pool for all worlds that are open: what a world does not answer by itself is a folder made or a page written, and a worker thread for each of them was a good part of this suite's time)
const worldPool = { pool: null, open: 0 };
const lateWorld = async (name, Manager = TaskGroupManager, worker = null) => {
  const { SafeFs } = require('../src/safe-fs.js');
  const pool = worldPool.pool || (worldPool.pool = new SafeFs({ poolSize: 1, name: 'worlds' })); worldPool.open++; let shut = false;
  const root = path.join(fs.realpathSync(tmp), name), cwd = path.join(root, 'work'), dataDir = path.join(root, 'data');
  for (const d of [cwd, dataDir]) fs.mkdirSync(d, { recursive: true });
  const late = new Set(), refused = new Set(), held = [], lists = [], asked = [], sent = [], faults = new Map(), seen = { data: dataDir, asked, faults, answering: false };
  watchDisk(name, seen);
  const { runOp } = worker || require('../src/safe-fs-worker.js');
  // the reader's answer is the worker's own op, run here and now
  const answer = (op, q) => { seen.answering = true; sent.push(`${op} ${q.path}`); try { return runOp(op, q).result; } finally { seen.answering = false; } };
  const reader = { call: (op, q, o) => (['stat', 'contextFiles', 'contextRow'].includes(op) ? (async () => {
    if (refused.has(q.path)) throw Object.assign(new Error('refused'), { status: 503 });
    if (late.has(q.path)) await new Promise((go, no) => held.push({ op, path: q.path, go, no }));
    return answer(op, q);
  })() : pool.call(op, q, o)) };
  const tasks = new Manager({ dataDir, onChange: () => {}, getSetting: () => undefined, mirrorFs: () => reader, sigBoundMs: 1 });
  { const list = tasks._listContextFiles; tasks._listContextFiles = function (d, cap) { if (!seen.answering) lists.push(d); return list.call(this, d, cap); }; }   // `lists`: the folders the MAIN thread listed on its own
  await warmMembership(tasks, [cwd]);
  const settle = async (how, only) => { const now = held.splice(0); for (const h of now) if (!only.length || only.includes(h.path)) how(h); else held.push(h); await new Promise((r) => setImmediate(r)); };
  const land = async (...only) => { for (const p of only.length ? only : [...late]) late.delete(p); await settle((h) => h.go(), only); };
  const fail = (...only) => settle((h) => h.no(Object.assign(new Error('timed out'), { safeFsTimeout: true, deadline: true })), only);
  const START = 'task-context', PROMPT = 'prompt-context';
  const ask = (rig, route, id, { source = '', confirm = false, keep = false, query = {} } = {}) => new Promise((resolve) => {
    if (!keep) for (const c of [tasks._sigCache, tasks._walkCache, tasks._resCache, tasks._looks]) if (c) c.clear();   // every call reads, but one that is asked with `keep`: within the four seconds of the read before
    const l = console.log, w = console.warn, log = (...a) => { routeLog.push(a.join(' ')); };
    console.log = log; console.warn = log;
    const headers = { authorization: 'Bearer ' + rig.activeSessions.get(id).agentToken, 'x-vibespace-conversation': `conversation-${id}`, ...(source ? { 'x-vibespace-source': source } : {}), ...(confirm ? { 'x-vibespace-confirm': '1', 'x-vibespace-hook-sent': String(Date.now()) } : {}) };
    const res = { json: (o) => { console.log = l; console.warn = w; resolve({ context: (o && o.context) || '', delivery: o && o.delivery, answer: o }); }, status: () => res };
    rig.routes[`GET /api/agent/${route}`]({ headers, query, body: {} }, res);
  });
  const join = (rig, meta, id, at = cwd) => { const s = mkSession(id, at); rig.activeSessions.set(id, s); seedMeta(meta, s); return s; };
  const whole = (x, ...gs) => /<vibespace-task-context>/.test(x) && gs.every((g) => x.includes(g) && x.includes(tasks.get(g).objective));
  const none = (x) => !/<vibespace-task-(?:context|update|unchanged)>/.test(x);
  const waitsLine = (x) => (x.match(/<vibespace-task-waits>.*?<\/vibespace-task-waits>/g) || []);
  return { root, cwd, tasks, late, refused, lists, asked, sent, faults, held, land, fail, ask, join, whole, none, waitsLine, START, PROMPT, close: () => { if (shut) return; shut = true; WATCHED.delete(name); if (--worldPool.open === 0) { pool.close(); worldPool.pool = null; } } };
};

// ════════ §6b WHAT A START GIVES COUNTS AS NOT TOLD UNTIL ITS ANSWER WAS CARRIED (主开发 r18255) ════════
// A compaction takes every injected text out of a conversation, and its start is the one call that gives the groups back whole. Where a
// folder came too late for that start (or its answer never came through), the marks of before the compaction stood, and no later prompt
// said the groups again: for good.
console.log('§6b a start that goes without its groups, or whose answer never came through: the first prompt tells them whole');
{
  const TC = require('../src/turn-carry.js');
  const { root, cwd, tasks, late, held: heldReads, land, ask, join, whole, none, waitsLine, START, PROMPT, close } = await lateWorld('f6b');
  const dirA = path.join(root, 'notes'), dirB = path.join(root, 'handbook');
  for (const d of [dirA, dirB]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(dirA, 'one.md'), textOf(200, 1)); fs.writeFileSync(path.join(dirB, 'two.md'), textOf(300, 2));
  const gA = tasks.create({ title: 'Late notes', objective: 'the first standing rule', ctx: [{ path: cwd, tags: ['discover'], tell: 'note' }, { path: dirA, tell: 'names' }] }).id;
  const gB = tasks.create({ title: 'Late handbook', objective: 'the second standing rule', ctx: [{ path: cwd, tags: ['discover'], tell: 'note' }, { path: dirB, tell: 'names' }] }).id;
  const marked = (s) => Object.keys(s._groupSeenAt || {}).length + Object.keys(s._ctxSig || {}).length + Object.keys(s._groupSnap || {}).length;
  const CAME = 'startCameIn(req, ...hit);', WRITE = 'taught: gone })) persistSeenMarks(s, sessionStatusKey(s, id));', HELD = 'if (SEEN.forget(s, ids.filter((gid) => stood[gid] !== undefined && now[gid] === stood[gid]))) persistSeenMarks(s, key);';
  const NoForget = loadPatched('src/agent-routes.js', [[CAME, ''], [HELD, '']]);
  const NoWrite = loadPatched('src/agent-routes.js', [[WRITE, 'taught: gone })) { }']]);

  // ── a start behind a compaction whose read is late, then a prompt whose read lands; `again` = the hub started again between the two ──
  const compacted = async (routesMod, { again = false } = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod }), s = join(rig, meta, 'C');
    const began = (await ask(rig, START, 'C', { source: 'startup' })).context, quiet0 = (await ask(rig, PROMPT, 'C')).context;
    late.add(dirA).add(dirB);
    const n0 = routeLog.length, back = (await ask(rig, START, 'C', { source: 'compact' })).context, said = routeLog.slice(n0);
    const held = heldReads.length, show = rig.call('/api/agent/task', 'C', { group: gA }), left = marked(s), kept = Object.keys(meta.readSessionMeta('sock-C').seenMarks.groupSeenAt).length;
    const rig2 = again ? restart(rig, meta, ['C'], { tasks, routesMod }) : rig;
    await land();
    const first = (await ask(rig2, PROMPT, 'C')).context, second = (await ask(rig2, PROMPT, 'C')).context;
    return { began, quiet0, back, said, held, show, left, kept, first, second };
  };
  const c = await compacted(ROUTES);
  ok(gateOf(whole(c.began, gA, gB)) && gateOf(none(c.quiet0)) && gateOf(c.held === 2) && none(c.back) && c.left === 0 && c.kept === 0 && whole(c.first, gA, gB) && none(c.second),
    'a compaction whose start read its folders too late: told nothing of the groups, both forgotten (the three marks and their saved copy) — the first prompt tells both whole, the next one nothing', { back: c.back.slice(0, 200), left: c.left, kept: c.kept, first: c.first.slice(0, 200) });
  ok(c.said.filter((l) => l.includes(gA) && l.includes(gB) && l.endsWith('did not land in time — the groups wait for the first prompt')).length === 1, 'the journal says it in one line, and the line is true', c.said);
  const line = waitsLine(c.back);
  ok(line.length === 1 && line[0] === `<vibespace-task-waits>Your Task Groups "Late notes" (${gA}), "Late handbook" (${gB}) are not told here yet: a folder they name could not be read in time. They come with a later message; \`vibespace-task --group <id> show\` prints one now.</vibespace-task-waits>` && !waitsLine(c.first + c.second + c.began + c.quiet0).length,
    'the agent is told so in one line, there and at no other call', line);
  ok(gateOf(c.held === 2) && !!c.show.task && c.show.task.id === gA && c.show.task.objective.includes('the first standing rule'), '…and what the line says is so: `vibespace-task show` answers in the same step while both folders are still being read', c.show);
  const cR = await compacted(NoForget);
  ok(gateOf(none(cR.back)) && cR.left > 0 && none(cR.first) && none(cR.second), 'CONTROL (the marks left as they were): the first prompt after that compaction finds them seen and unchanged, and says nothing — the groups are gone for good', { left: cR.left, first: cR.first.slice(0, 200) });
  const a = await compacted(ROUTES, { again: true }), aR = await compacted(NoForget, { again: true });
  ok(whole(a.first, gA, gB) && !a.first.includes('vibespace-task-unchanged') && none(a.second), 'the hub started again between the start and the prompt: the saved marks are gone too, the prompt tells both whole', a.first.slice(0, 200));
  ok(aR.kept > 0 && !whole(aR.first, gA, gB) && aR.first.includes('<vibespace-task-unchanged>'), 'CONTROL (the marks left as they were): the hub that starts again calls both unchanged and does not repeat them', { kept: aR.kept, first: aR.first.slice(0, 200) });

  // ── the answer that never came through (the hook gave up, a Stop took it): composed whole, never confirmed ──
  const lost = async (routesMod, { carried = false, again = false, source = 'compact' } = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod }); join(rig, meta, 'U');
    await ask(rig, START, 'U', { source: 'startup' });
    const back = await ask(rig, START, 'U', { source, confirm: true });
    if (carried) hush(() => rig.routes[`POST ${TC.CONFIRM_ROUTE}`]({ headers: { authorization: 'Bearer vsst_U' }, query: {}, body: { delivery: back.delivery } }, { json: () => {}, status() { return this; } }));
    const rig2 = again ? restart(rig, meta, ['U'], { tasks, routesMod }) : rig;
    return { back: back.context, first: (await ask(rig2, PROMPT, 'U', { confirm: true })).context };
  };
  const u = await lost(ROUTES), uR = await lost(NoForget), uC = await lost(ROUTES, { carried: true }), uA = await lost(ROUTES, { again: true }), uW = await lost(NoWrite, { again: true });
  ok(gateOf(whole(u.back, gA, gB)) && whole(u.first, gA, gB), 'a compaction\'s start read in time, its answer never carried: the first prompt tells both whole', u.first.slice(0, 200));
  ok(gateOf(whole(uC.back, gA, gB)) && none(uC.first), '…and carried: told once, the first prompt is quiet', uC.first.slice(0, 200));
  ok(gateOf(whole(uR.back, gA, gB)) && none(uR.first), 'CONTROL (the marks left as they were): the answer that was lost is never composed again', uR.first.slice(0, 200));
  const uN = await lost(ROUTES, { source: '' }), uB = await lost(ROUTES, { source: 'resume' }), uE = await lost(ROUTES, { source: 'clear' });
  ok(gateOf(whole(uE.back, gA, gB)) && whole(uE.first, gA, gB), '…and of a clear in a chat, whose window keeps its marks and whose program goes on with an empty conversation: the first prompt tells both whole', uE.first.slice(0, 200));
  ok(gateOf(whole(uN.back, gA, gB)) && whole(uN.first, gA, gB), '…of a start whose hook names no source (a remote helper from before 2.369.459): it may be a compaction\'s, so the groups are told again there too', uN.first.slice(0, 200));
  ok(gateOf(whole(uB.back, gA, gB)) && none(uB.first), '…and of a resume, whose conversation still holds what it was told: quiet', uB.first.slice(0, 200));
  ok(gateOf(whole(uA.back, gA, gB)) && whole(uA.first, gA, gB) && !uA.first.includes('<vibespace-task-unchanged>'), '…and lost with the hub that made it: the next hub finds the saved marks gone, its first prompt tells both whole', uA.first.slice(0, 200));
  ok(gateOf(whole(uW.back, gA, gB)) && !whole(uW.first, gA, gB) && uW.first.includes('<vibespace-task-unchanged>'), 'CONTROL (forgotten in memory alone): that next hub calls both unchanged and does not repeat them', uW.first.slice(0, 200));

  // ── two groups, one late: the start tells the one that was read and names the other as still to come; the first prompt tells that one, late or not (§6c) ──
  const oneLate = async (routesMod, settings = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod, settings }); join(rig, meta, 'T');
    late.add(dirA); const n0 = routeLog.length, turn = async (route, o) => (await ask(rig, route, 'T', o)).context;
    const begin = await turn(START, { source: 'startup' }), first = await turn(PROMPT), said = routeLog.slice(n0), again = await turn(PROMPT);
    await land();
    const second = await turn(PROMPT), n1 = routeLog.length;
    late.add(dirB);   // …and later, told of both: a read that is late once keeps back that group's news alone
    const third = await turn(PROMPT), said3 = routeLog.slice(n1);
    await land();
    return { begin, first, said, again, second, third, said3 };
  };
  const o = await oneLate(ROUTES, { 'agents.injectPreamble': textOf(4000, 5) });
  ok(whole(o.begin, gB) && !o.begin.includes('the first standing rule') && o.begin.includes(`This session belongs to 2 VibeSpace Task Groups (岗位); one of them is told here: "Late handbook" (${gB}).`) && waitsLine(o.begin).length === 1 && waitsLine(o.begin)[0].includes(gA) && !waitsLine(o.begin)[0].includes(gB) && B(o.begin) <= 9600,
    `two groups, one late at the start: the one that was read is told whole, as one of two, and the other named as waiting (${B(o.begin)} B, under the cap)`, o.begin.slice(0, 600));
  ok(whole(o.first, gA) && !o.first.includes('the second standing rule') && !waitsLine(o.first).length && B(o.first) <= 9600, `…at the first prompt, still late: the other is told too (${B(o.first)} B), and nobody is told of it as waiting any more`, o.first.slice(0, 400));
  ok(none(o.again) && !waitsLine(o.again).length && o.again.includes('<vibespace-reminder>'), '…and the prompt after that is quiet, with the short reminder of our tools as any quiet prompt has', o.again.slice(0, 300));
  ok(o.said.filter((l) => l.includes(gA) && !l.includes(gB) && l.endsWith('did not land in time — the group waits for the first prompt')).length === 1 && o.said.filter((l) => l.includes(gA) && !l.includes(gB) && l.endsWith('did not land in time again — told without what is late')).length === 1, '…and the journal says both, one line each', o.said);
  ok(/<vibespace-task-update>/.test(o.second) && o.second.includes('one.md') && !o.second.includes('two.md') && !waitsLine(o.second).length, '…read at last: its list comes with the next prompt', o.second.slice(0, 300));
  ok(none(o.third) && !waitsLine(o.third).length && o.said3.some((l) => l.includes(gB) && l.endsWith('the group waits for the next prompt')), 'a group the agent has, late once at a prompt: the journal\'s line, and no word to the agent (only its news waits)', { third: o.third.slice(0, 200), said: o.said3 });
  // …and a conversation whose first word of it is a prompt's: there the prompt says it, once
  const unstarted = async (routesMod, settings = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod, settings }); join(rig, meta, 'N');
    late.add(dirA); const got = [];
    for (let i = 0; i < 2; i++) got.push((await ask(rig, PROMPT, 'N')).context);
    await land(); got.push((await ask(rig, PROMPT, 'N')).context);
    return got;
  };
  const w = await unstarted(ROUTES);
  ok(whole(w[0], gB) && waitsLine(w[0]).length === 1 && waitsLine(w[0])[0] === `<vibespace-task-waits>Your Task Group "Late notes" (${gA}) is not told here yet: a folder it names could not be read in time. It comes with a later message; \`vibespace-task --group <id> show\` prints it now.</vibespace-task-waits>` && whole(w[1], gA) && !waitsLine(w[1]).length && w[2].includes('one.md'),
    'a prompt that is the first to go without a group says so, once: the next one tells it', w.map((x) => x.slice(0, 200)));
  const Mute = loadPatched('src/agent-routes.js', [["if (waits && fitsHere(waits)) context = context ? context + '\\n\\n' + waits : waits;", ''], ['if (waits && fits(waits)) parts.push(waits);', ''], ['if (waits.length) console.log(', 'if (false) console.log(']]);
  const m = await oneLate(Mute);
  ok(!waitsLine(m.begin + m.first).length && !m.said.some((l) => /did not land in time — /.test(l)), 'CONTROL (neither line): the start goes without a group and nobody says so', { begin: m.begin.slice(0, 200), said: m.said });
  const off = [(await oneLate(ROUTES, { 'agents.toolTask': false })).begin, (await unstarted(ROUTES, { 'agents.toolTask': false }))[0]].map(waitsLine);
  ok(off.every((x) => x.length === 1 && x[0].endsWith(' with a later message.</vibespace-task-waits>')), 'the task tool off: neither line, a start\'s or a prompt\'s, names a command the agent does not have', off);

  // ── whose start it is: another program's, one of a window in doubt, one of a chat whose program throws a start's answer away ──
  const standingMod = require('../src/server/window-standing.js'), stood0 = standingMod.current();
  const whoseCall = async (routesMod, says, { was = null, backend = 'claude', mode = '' } = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod }), s = join(rig, meta, 'X');
    await ask(rig, START, 'X', { source: 'startup' }); const before = marked(s);
    s.backend = backend; if (mode) s.mode = mode; if (was) s._nobody = { was, named: 'conversation-other', since: 1, left: false, why: null };
    standingMod.install({ ...standingMod.NONE, answers: () => says, saysOnce: () => {} });
    try { await ask(rig, START, 'X', { source: 'compact' }); } finally { standingMod.install(stood0); }
    return [before > 0, marked(s)];
  };
  const own = await whoseCall(ROUTES, 'own'), other = await whoseCall(ROUTES, 'other'), doubt = await whoseCall(ROUTES, 'checking', { was: 'conversation-X' }), left = await whoseCall(ROUTES, 'checking', { was: 'conversation-before' }), deaf = await whoseCall(ROUTES, 'own', { backend: 'codex', mode: 'chat' });
  ok(gateOf(own[0]) && other[1] > 0 && left[1] > 0 && deaf[1] > 0, 'a compaction of another program in the window, of a conversation the window did not come from, and of a chat whose wrapper tells of it in its records (§6d): the marks stand', { own, other, left, deaf });
  ok(gateOf(doubt[0]) && doubt[1] === 0, '…and of the very conversation a window in doubt was in: its marks go, though this start tells it nothing yet', doubt);
  const Anyone = loadPatched('src/agent-routes.js', [["const own = who === 'own' || (gone && !!n && n.was === call.id);", 'const own = true;'], ['(gone ? hookOutputHonoured(s) : !src && honoursSessionStart(s)) && own', '(gone || !src) && own']]), Strict = loadPatched('src/agent-routes.js', [[" || (gone && !!n && n.was === call.id);", ';']]);
  const rAll = [await whoseCall(Anyone, 'other'), await whoseCall(Anyone, 'checking', { was: 'conversation-before' }), await whoseCall(Anyone, 'own', { backend: 'codex', mode: 'chat' })], rDoubt = await whoseCall(Strict, 'checking', { was: 'conversation-X' });
  ok(gateOf(rAll.every((x) => x[0])) && rAll.every((x) => x[1] === 0) && rDoubt[1] > 0, 'CONTROLS (nobody asked whose; the window in doubt always another\'s): the first forgets at all three, the second never', { rAll, rDoubt });

  // ── a compaction takes the text of EVERY group, one whose context is switched off meanwhile too; and what a prompt tells while the start still waits stays told ──
  const switched = async (routesMod, how) => {
    const settings = {}, meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod, settings }), s = join(rig, meta, 'O');
    const flip = (on) => { if (how === 'group') for (const g of [gA, gB]) tasks.update(g, { injectContext: on }); else if (how === 'all') settings['agents.contextInjection'] = on; else settings['agents.vibespaceIntegration'] = on; };
    const began = (await ask(rig, START, 'O', { source: 'startup' })).context;
    flip(false); const back = (await ask(rig, START, 'O', { source: 'compact' })).context, left = marked(s);
    flip(true); return { began, back, left, first: (await ask(rig, PROMPT, 'O')).context };
  };
  for (const [how, words] of [['group', 'the groups\' own switches'], ['all', 'the switch of all group context'], ['hub', 'the master switch']]) {
    const x = await switched(ROUTES, how), xR = await switched(NoForget, how);
    ok(gateOf(whole(x.began, gA, gB)) && none(x.back) && x.left === 0 && whole(x.first, gA, gB), `a compaction while ${words} ${how === 'group' ? 'are' : 'is'} off, on again behind it: the next prompt tells both whole`, { back: x.back.slice(0, 160), left: x.left, first: x.first.slice(0, 200) });
    ok(gateOf(none(xR.back)) && !whole(xR.first, gA, gB), 'CONTROL (the marks left as they were): nothing tells them again', xR.first.slice(0, 200));
  }
  const between = async (routesMod, { slow = false } = {}) => {   // the start waits for a claim of the jobs engine (B-574d) while a prompt is answered
    let free; const claim = new Promise((r) => { free = r; }), jobs = { ready: true, asked: 0, claimOwed: () => (jobs.asked++ ? null : claim), digestFor: () => '', updatesFor: () => ({ text: '', lastTs: 0 }) };
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod, jobs }); join(rig, meta, 'W');
    const plain = mkRig({ tasks, meta, routesMod }); plain.activeSessions.set('W', rig.activeSessions.get('W'));   // (the same conversation, and no claim due)
    await ask(plain, START, 'W', { source: 'startup' });
    const start = ask(rig, START, 'W', { source: 'compact', confirm: true });   // …and its answer goes to a hook that has given up
    while (!jobs.asked) await new Promise((r) => setImmediate(r));
    const prompt = (await ask(rig, PROMPT, 'W')).context;
    if (slow) { late.add(dirA).add(dirB); for (const c of [tasks._sigCache, tasks._walkCache, tasks._resCache]) if (c) c.clear(); }
    free({ tell: (go) => go() });
    const back = (await start).context; await land();
    return { prompt, back, second: (await ask(rig, PROMPT, 'W')).context };
  };
  const EachEntry = loadPatched('src/agent-routes.js', [["  if (startBegan.has(req)) return;\n", '']]);   // (the route is entered again behind each of its waits)
  const b1 = await between(ROUTES), b2 = await between(ROUTES, { slow: true }), bR = await between(EachEntry), bN = await between(loadPatched('src/agent-routes.js', [['tasks.renderWaitsNote(ids.filter((gid) => now[gid] === undefined), {', 'tasks.renderWaitsNote(ids, {']]), { slow: true });
  ok(gateOf(whole(b1.prompt, gA, gB)) && gateOf(whole(b1.back, gA, gB)) && !whole(b1.second, gA) && !whole(b1.second, gB), 'a prompt that is answered while the start of a compaction still waits tells both whole, and they stay told, though that start\'s own answer comes to nobody', { back: b1.back.slice(0, 160), second: b1.second.slice(0, 200) });
  ok(gateOf(whole(b2.prompt, gA, gB)) && gateOf(none(b2.back)) && !waitsLine(b2.back).length && !whole(b2.second, gA) && !whole(b2.second, gB), '…also where that start then finds its folders late, and it does not say of them that they are still to come', { back: b2.back.slice(0, 160), second: b2.second.slice(0, 200) });
  ok(gateOf(whole(bN.prompt, gA, gB)) && waitsLine(bN.back).length === 1 && !whole(bN.second, gA), 'CONTROL (the line names every group of the start): it says of both that they come later, and they were told a moment ago', bN.back.slice(0, 300));
  ok(gateOf(whole(bR.prompt, gA, gB)) && whole(bR.second, gA, gB), 'CONTROL (the start forgets at each entry, so behind its wait too): what the prompt told is forgotten with the rest, and told a second time', bR.second.slice(0, 200));

  // ── a fork: a conversation of its own over a copy of the other's past ──
  const forked = async (routesMod) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod }), P = join(rig, meta, 'P');
    await ask(rig, START, 'P', { source: 'startup' });
    const before = JSON.stringify([P._groupSeenAt, P._ctxSig, P._groupSnap, meta.readSessionMeta('sock-P').seenMarks]);
    const F = join(rig, meta, 'F'), G = Object.assign(join(rig, meta, 'G'), SEEN.restoreMarks(SEEN.marksOf(P, VERSION, 'claude:P'), VERSION));   // F: no marks, as a fork is made; G: one that was handed its parent's
    late.add(dirA).add(dirB);
    const starts = [(await ask(rig, START, 'F', { source: 'resume' })).context, (await ask(rig, START, 'G', { source: 'resume' })).context];
    await land();
    const firsts = [(await ask(rig, PROMPT, 'F')).context, (await ask(rig, PROMPT, 'G')).context], parent = (await ask(rig, PROMPT, 'P')).context;
    return { starts, firsts, parent, same: before === JSON.stringify([P._groupSeenAt, P._ctxSig, P._groupSnap, meta.readSessionMeta('sock-P').seenMarks]), marks: [marked(F), marked(G)] };
  };
  const f = await forked(ROUTES), fR = await forked(NoForget);
  ok(gateOf(f.starts.every((x) => none(x) && waitsLine(x).length === 1)) && f.firsts.every((x) => whole(x, gA, gB)) && none(f.parent) && f.same, 'a fork whose start is late, with no marks of its own or with its parent\'s: its first prompt tells both whole, and the parent\'s marks stand', { firsts: f.firsts.map((x) => x.slice(0, 120)), same: f.same });
  ok(whole(fR.firsts[0], gA, gB) && !whole(fR.firsts[1], gA, gB), 'CONTROL (the marks left as they were): the fork that has its parent\'s marks is never told', fR.firsts.map((x) => x.slice(0, 120)));

  // ── what is taught ONCE a conversation goes with a compaction too: the baseline intro, the manager's verbs, the user's standing instructions ──
  const alone = path.join(root, 'alone'); fs.mkdirSync(alone, { recursive: true }); await warmMembership(tasks, [alone]);
  const taught = (x) => [/<vibespace-session-tools>/.test(x), /<\/vibespace-group-manager>/.test(x), /<vibespace-user-instructions>/.test(x)].map(Number).join('');
  const once = async (routesMod, source, { carried = true } = {}) => {
    const meta = mkMeta(), rig = mkRig({ tasks, meta, routesMod, settings: { 'agents.allowGroupManagement': true, 'agents.injectPreamble': 'the user\'s standing words' }, userState: { sessionConfigs: { 'claude:M': { groupManager: true } } } });
    join(rig, meta, 'M', alone);
    const begin = taught((await ask(rig, START, 'M', { source: 'startup' })).context), quiet1 = taught((await ask(rig, PROMPT, 'M')).context);
    const back = taught((await ask(rig, START, 'M', { source, confirm: !carried })).context), next = taught((await ask(rig, PROMPT, 'M')).context);
    return [begin, quiet1, back, next].join(' ');
  };
  const NoTaught = loadPatched('src/agent-routes.js', [['{ taught: gone }', '{ taught: false }']]);
  const t0 = await once(ROUTES, '');
  ok(t0 === '111 000 000 000', 'a start whose hook names no source teaches none of the three once more: it would at every resume', t0);
  const t1 = await once(ROUTES, 'compact'), t2 = await once(ROUTES, 'compact', { carried: false }), t3 = await once(ROUTES, 'resume'), t4 = await once(NoTaught, 'compact'), t5 = await once(ROUTES, 'clear'), t6 = await once(NoTaught, 'clear');
  ok(t1 === '111 000 111 000', 'a conversation in no group, its manager\'s verbs and the user\'s standing instructions: taught at its start, and once more by the start of a compaction', t1);
  ok(t2 === '111 000 111 111', '…where that answer never came through, by the first prompt', t2);
  ok(t3 === '111 000 000 000', '…and not again by a start that brings the whole conversation back (a resume)', t3);
  ok(t5 === '111 000 111 000', '…and by the start behind a clear in a chat, which leaves an empty conversation', t5);
  ok(t4 === '111 000 000 000' && t6 === t4, 'CONTROL (the start does not ask what it is the start of): a compaction and a clear take all three for good', [t4, t6]);
  close();
}

// ════════ §6c A FOLDER THAT IS LATE TWICE IN A ROW KEEPS BACK NOTHING BUT ITS OWN LIST (主开发 r18286) ════════
// One that never answered had kept its whole group from the agent, at every prompt and for good. Now the second turn in a row that a read misses tells the group without
// what is late, says so in that folder's row, and holds the list as owed: read at last, it follows as a change, once.
console.log('§6c a folder that is late twice in a row: its group is told without it, the list follows once it is read');
{
  const LATE = ' could not be read in time: a later message has ', RULE = 'the standing rule of this group';
  /** one world with folders of its own; `group(cwd, …rows)` → a group of the conversations started in `cwd` */
  const worlds = [], world = async (name, cuts = null, workerCuts = null) => {
    const W = await lateWorld(name, cuts ? loadPatched('src/task-groups.js', cuts).TaskGroupManager : TaskGroupManager, workerCuts ? loadPatched('src/safe-fs-worker.js', workerCuts) : null), at = (n) => path.join(W.root, n);
    worlds.push(W);
    const dir = (n, ...files) => { fs.mkdirSync(at(n), { recursive: true }); for (const f of files) fs.writeFileSync(path.join(at(n), f), textOf(200, 3)); return at(n); };
    const place = async (n) => { const c = dir(n); await warmMembership(W.tasks, [c]); return c; };
    const group = (title, cwd, ...rows) => W.tasks.create({ title, objective: `${RULE}, ${title}`, ctx: [{ path: cwd, tags: ['discover'], tell: 'note' }, ...rows.map((r) => (typeof r === 'string' ? { path: r, tell: 'names' } : r))] }).id;
    /** a conversation in `cwd`: start(source), prompt(), again() = the hub started again under it */
    const talk = (cwd, routesMod = ROUTES, settings = {}) => {
      const meta = mkMeta(); let rig = mkRig({ tasks: W.tasks, meta, routesMod, settings }); W.join(rig, meta, 'K', cwd);
      return { start: async (source = 'startup', o) => (await W.ask(rig, W.START, 'K', { source, ...o })).context, prompt: async (o) => (await W.ask(rig, W.PROMPT, 'K', o)).context, show: async (query = {}) => (await W.ask(rig, 'task', 'K', { query })).answer, again: () => { rig = restart(rig, meta, ['K'], { tasks: W.tasks, routesMod, settings }); } };
    };
    return { ...W, at, dir, place, group, talk };
  };
  const row = (x, p) => { const l = x.split('\n').map((y) => y.trim()).filter((y) => y.startsWith(`- ${p}/ — `) || y.startsWith(`- ${p} — `)); return l.length === 1 ? l[0] : `${l.length} rows`; };
  const isUpdate = (x) => /<vibespace-task-update>/.test(x) && !/<vibespace-task-context>/.test(x), HOST = os.hostname(), short = (xs) => xs.map((x) => x.split(HOST).join('<this machine>').replace(/[\s\S]*?(?=<vibespace-task-(?:update|waits)|- \/)/, '').slice(0, 420));
  const W = await world('f6c'), { tasks, late, land, whole, none, waitsLine } = W;

  // ── two slow folders in one group, read one after the other ──
  const at2 = await W.place('two'), C = W.dir('slow', 'c-one.md'), D = W.dir('other', 'd-one.md'), g2 = W.group('Two folders', at2, C, D);
  {
    const k = W.talk(at2), x = []; late.add(C).add(D);
    x.push(await k.start(), await k.prompt(), await k.prompt()); await land(D); x.push(await k.prompt(), await k.prompt()); await land(C); x.push(await k.prompt(), await k.prompt());
    ok(none(x[0]) && waitsLine(x[0]).length === 1 && whole(x[1], g2) && row(x[1], C).endsWith(`it${LATE}it, once read`) && row(x[1], D).endsWith(`it${LATE}it, once read`) && !/c-one|d-one/.test(x[1]) && !waitsLine(x[1]).length && none(x[2]),
      'two slow folders in one group, late at the start and at the first prompt: that prompt tells the group whole but for the two lists, each row says so, and the next prompt is quiet', short(x.slice(0, 3)));
    ok(isUpdate(x[3]) && x[3].includes('d-one.md') && !x[3].includes('c-one.md') && none(x[4]) && isUpdate(x[5]) && x[5].includes('c-one.md') && !x[5].includes('d-one.md') && none(x[6]),
      '…each list follows as a change when its own folder is read, once, and not when the other is', short(x.slice(3)));
  }
  // ── one that never answers: the group, its news and the other folder's files go on ──
  const never = async (routesMod) => {   // (`fail`: the reader gives up on it, as it does after ten seconds; the next turn reads anew)
    const k = W.talk(at2, routesMod), x = []; late.add(C);
    x.push(await k.start(), await k.prompt(), await k.prompt());
    tasks.addProgress(g2, { note: 'a peer went on', session: 'claude:P1' }); x.push(await k.prompt());
    await W.fail(); fs.writeFileSync(path.join(D, 'd-two.md'), textOf(210, 4)); x.push(await k.prompt(), await k.prompt());
    await land(); x.push(await k.prompt(), await k.prompt()); fs.rmSync(path.join(D, 'd-two.md'));
    return x;
  };
  const n = await never(ROUTES);
  ok(none(n[0]) && whole(n[1], g2) && n[1].includes('d-one.md') && !n[1].includes('c-one.md') && row(n[1], C).includes(LATE) && none(n[2]) && isUpdate(n[3]) && n[3].includes('a peer went on') && !/c-one|d-one/.test(n[3]) && isUpdate(n[4]) && n[4].includes('d-two.md') && !n[4].includes('c-one.md') && none(n[5]),
    'one folder that never answers: the group is told at the second turn with the other folder\'s list; the group\'s news and a file added in the other folder come as ever, and nothing twice', short(n));
  ok(isUpdate(n[6]) && n[6].includes('c-one.md') && !/d-one|d-two|a peer went on/.test(n[6]) && none(n[7]), '…and should it answer after all, its list alone, once', short(n.slice(6)));
  const Forever = loadPatched('src/agent-routes.js', [['if (f.stale && mark != null) {', 'if (false) {'], ['s._sigStale = s._sigStale || {}; s._sigStale[g.id] = ', 's._sigStale = s._sigStale || {}; if (mark == null) s._sigStale[g.id] = ']]);
  const nR = await never(Forever);
  ok(nR.slice(0, 6).every((x) => none(x) && !x.includes('a peer went on')) && whole(nR[6], g2), 'CONTROL (every late turn defers, however many there were): the agent has nothing of that group for as long as the folder is slow', short(nR));

  // ── one that lands between the first miss and the second; and a hub started again there ──
  {
    const k = W.talk(at2); late.add(C); const x = [await k.start()]; await land(); x.push(await k.prompt(), await k.prompt());
    ok(none(x[0]) && whole(x[1], g2) && x[1].includes('c-one.md') && x[1].includes('d-one.md') && !x[1].includes(LATE) && none(x[2]), 'late at the start, read by the first prompt: told whole, every list in it', short(x));
    const h = W.talk(at2), y = []; late.add(C); y.push(await h.start()); h.again(); y.push(await h.prompt(), await h.prompt()); await land(); y.push(await h.prompt());
    ok(none(y[1]) && waitsLine(y[1]).length === 1 && whole(y[2], g2) && row(y[2], C).includes(LATE) && isUpdate(y[3]) && y[3].includes('c-one.md'), 'the hub started again between the two: it begins to count at none, says that the group is to come, and tells it with the next', short(y));
  }
  // ── the hub started again behind it: what the saved marks hold of a folder cannot be told folder by folder ──
  const restarted = async (lateFirst, routesMod = ROUTES) => {
    const k = W.talk(at2, routesMod), x = []; if (lateFirst) late.add(C); await k.start(); x.push(await k.prompt()); late.add(C); k.again();
    x.push(await k.prompt(), await k.prompt()); tasks.addProgress(g2, { note: 'said meanwhile', session: 'claude:P1' }); x.push(await k.prompt()); await land(); x.push(await k.prompt(), await k.prompt());
    return x;
  };
  const r1 = await restarted(true), r2 = await restarted(false);
  ok(whole(r1[0], g2) && none(r1[1]) && none(r1[2]) && isUpdate(r1[3]) && r1[3].includes('said meanwhile') && !/c-one|d-one/.test(r1[3]) && whole(r1[4], g2) && r1[4].includes('c-one.md') && !r1[4].includes(LATE) && none(r1[5]),
    'told without a list, the hub started again, the folder as slow: quiet, the news goes on, and the list comes with the group, once', short(r1));
  ok(none(r2[0]) && none(r2[1]) && none(r2[2]) && isUpdate(r2[3]) && r2[3].includes('said meanwhile') && !/c-one|d-one/.test(r2[3]) && none(r2[4]) && none(r2[5]), '…and where it had the list, and nothing moved in it: nothing of the folder at all, only the news', short(r2));

  // ── late, empty and gone are three things ──
  const three = async (V, name) => {
    const cwd = await V.place(name), E = V.dir(`${name}-empty`), S = V.dir(`${name}-slow`, 's-one.md'), G = V.at(`${name}-gone`), H = V.dir(`${name}-going`, 'h-one.md'), g = V.group(`Three things ${name}`, cwd, S, E, G, H);
    const k = V.talk(cwd), x = []; V.late.add(S); x.push(await k.start(), await k.prompt());
    const q = V.talk(cwd); V.late.add(E).add(H); await V.land(S); x.push(await q.start(), await q.prompt()); fs.rmSync(H, { recursive: true }); await V.land(); x.push(await q.prompt(), await q.prompt());
    return { x, E, S, G, H, g };
  };
  const e = await three(W, 'three');
  ok(whole(e.x[1], e.g) && row(e.x[1], e.S).includes(LATE) && row(e.x[1], e.E).includes(' — 0 files below') && row(e.x[1], e.G).includes(' — not there now') && e.x[1].split(LATE).length === 2, 'a folder that is late, one that is empty and one that is gone, side by side: only the late one could not be read', [e.S, e.E, e.G].map((p) => row(e.x[1], p)));
  ok(row(e.x[3], e.E).includes(LATE) && row(e.x[3], e.H).includes(LATE) && isUpdate(e.x[4]) && row(e.x[4], e.E).includes(' — 0 files below') && row(e.x[4], e.H).includes(' — not there now') && !e.x[4].includes(LATE) && none(e.x[5]), 'a late one that turns out to be empty, and one that is gone by then: the row is told again as that, once', short(e.x.slice(3)));
  const V1 = await world('f6c-unowed', [['late.add(j.name); whole.push(owed);', 'late.add(j.name);']]), eR = await three(V1, 'three');
  ok(row(eR.x[3], eR.E).includes(LATE) && none(eR.x[4]) && none(eR.x[5]), 'CONTROL (the list not held as owed): the empty one is never spoken of again, and the agent goes on waiting for its files', short(eR.x.slice(3)));

  // ── several groups at a start, one of them late ──
  const some = async (routesMod) => {
    late.add(C); const k = W.talk(at3, routesMod), x = [await k.start(), await k.prompt(), await k.prompt()]; await land(); x.push(await k.prompt()); return x;
  };
  const at3 = await W.place('several'), a1 = W.group('Several slow', at3, C), a2 = W.group('Several read', at3, D), a3 = W.group('Several plain', at3);
  const s3 = await some(ROUTES), s3R = await some(loadPatched('src/agent-routes.js', [['{ of: injectGroups.length, lateOf', '{ lateOf']]));
  ok(whole(s3[0], a2, a3) && s3[0].includes(`This session belongs to 3 VibeSpace Task Groups (岗位); 2 of them are told here: "Several read" (${a2}), "Several plain" (${a3}).`) && waitsLine(s3[0]).length === 1 && waitsLine(s3[0])[0].includes(a1) && !s3[0].includes(tasks.get(a1).objective),
    'three groups at a start, one late: the two that were read are told, as two of three, and the third is named as still to come', s3[0].slice(0, 700));
  ok(whole(s3[1], a1) && row(s3[1], C).includes(LATE) && !s3[1].includes(tasks.get(a2).objective) && none(s3[2]) && isUpdate(s3[3]) && s3[3].includes('c-one.md'), '…the first prompt tells that one, late as it is, and none of the others again', short(s3.slice(1)));
  ok(/This session belongs to 2 VibeSpace Task Groups/.test(s3R[0]), 'CONTROL (the text not told that they are not all): the agent hears that it is in two groups', s3R[0].slice(0, 400));

  // ── a file told by its contents; a list too long for the room of an update ──
  {
    const cwd = await W.place('longer'), F = path.join(W.dir('brief', 'brief.md'), 'brief.md'), L = W.dir('long', ...Array.from({ length: 50 }, (_, i) => `page-${String(i).padStart(2, '0')}-${'n'.repeat(28)}.md`)), g = W.group('Longer', cwd, { path: F, tell: 'contents' }, L);
    const k = W.talk(cwd), x = []; late.add(F).add(L); x.push(await k.start(), await k.prompt()); await land(F); x.push(await k.prompt()); await land(L); x.push(await k.prompt(), await k.prompt());
    const said = fs.readFileSync(F, 'utf8').slice(0, 60);
    ok(whole(x[1], g) && row(x[1], F).endsWith(` — it${LATE}it, once read`) && !x[1].includes(said) && isUpdate(x[2]) && x[2].includes(said) && !x[2].includes('page-00'), 'a file that is told by its contents: late, its row says so; read, the contents follow', short(x.slice(1, 3)));
    ok(whole(x[3], g) && x[3].includes('was UPDATED since you last saw it') && x[3].includes('page-00-') && x[3].includes('page-49-') && !x[3].includes('[over the injection budget') && none(x[4]), '…and a list that has no room in an update comes with the group told whole, every name of it, once', short(x.slice(3)));
  }
  // ── each folder for itself: one refused at once takes none along, and one that always lands behind the bound is told a turn late ──
  const apart = async (V) => {
    const cwd = await V.place('apart'), S = V.dir('apart-refused', 'r-one.md'), O = V.dir('apart-other', 'o-one.md'), g = V.group('Apart', cwd, S, O), k = V.talk(cwd), x = [];
    V.late.add(S).add(O); x.push(await k.start()); await V.fail(); V.refused.add(S); V.tasks._sigBoundMs = 60000;   // (the second turn waits for what there is to wait for)
    const p = k.prompt(); while (!V.held.length) await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); await V.land(O); x.push(await p);
    V.tasks._sigBoundMs = 1; V.refused.clear();
    const q = V.talk(cwd); V.late.add(S).add(O); x.push(await q.start()); await V.land(O); V.late.add(O); await V.fail(S); x.push(await q.prompt()); await V.land();
    return { x, S, O, g };
  };
  const p1 = await apart(W);
  ok(whole(p1.x[1], p1.g) && row(p1.x[1], p1.S).includes(LATE) && p1.x[1].includes('o-one.md'), 'a folder whose read is refused at once does not take the other along: that one is waited for, and told', short(p1.x.slice(0, 2)));
  ok(whole(p1.x[3], p1.g) && row(p1.x[3], p1.S).includes(LATE) && p1.x[3].includes('o-one.md'), 'a folder that lands behind the bound every time, beside one that never does: what it answered after the turn it missed is told at the next', short(p1.x.slice(2)));
  const V2 = await world('f6c-together', [['got.hung.add(abs); });', 'got.hung.add(abs); end(); });']]), V3 = await world('f6c-thisread', [['(p.read !== got.read && !(after != null && p.gen > after) && !(since != null && p.at > since))', 'p.read !== got.read']]);
  const p2 = await apart(V2), p3 = await apart(V3);
  ok(row(p2.x[1], p2.O).includes(LATE) && p3.x[3].includes(LATE) && row(p3.x[3], p3.O).includes(LATE), 'CONTROLS (the read over with its first refusal; only this turn\'s own answers count): the other folder is late with the one that is', { together: short(p2.x), thisRead: short(p3.x) });

  // ── a late folder is never listed on the main thread ──
  const asked = async (V) => { const cwd = await V.place('main'), S = V.dir('main-slow', 'm-one.md'); V.group('Main thread', cwd, S); await V.talk(cwd).start(); const k = V.talk(cwd); V.late.add(S); V.lists.length = 0; const x = [await k.start(), await k.prompt(), await k.prompt()], seen = V.lists.filter((d) => d === S).length; await V.land(); return { x, S, seen }; };
  const m1 = await asked(W), m2 = await asked(await world('f6c-main', [['if ((ok || (x && x.unread)) && this._isLate(r, x, late)) {', 'if (false) {']]));
  ok(row(m1.x[1], m1.S).includes(LATE) && m1.seen === 0, 'while a folder is late, its list is never asked for on the main thread', m1.seen);
  ok(m2.seen > 0 && m2.x[1].includes('m-one.md'), 'CONTROL (its row told like any other): the main thread lists the very folder that is slow', m2.seen);

  // ── a compaction meanwhile; an answer that was lost; a row that is new while its folder is late ──
  {
    const k = W.talk(at2), x = []; x.push(await k.start(), await k.prompt()); late.add(C); x.push(await k.start('compact'), await k.prompt(), await k.start('compact'), await k.prompt()); await land(); x.push(await k.prompt(), await k.prompt());
    ok(whole(x[0], g2) && none(x[1]) && none(x[2]) && waitsLine(x[2]).length === 1 && whole(x[3], g2) && row(x[3], C).includes(LATE), 'a compaction whose start and first prompt are both late: that prompt gives the group back', short(x.slice(0, 4)));
    ok(whole(x[4], g2) && row(x[4], C).includes(LATE) && none(x[5]) && isUpdate(x[6]) && x[6].includes('c-one.md') && none(x[7]), '…and a second one while the folder is as slow: its start gives it back at once', short(x.slice(4)));
    const l = W.talk(at2), y = []; late.add(C); y.push(await l.start(), await l.prompt({ confirm: true }), await l.prompt({ confirm: true })); await land();
    ok(whole(y[1], g2) && whole(y[2], g2) && y[2].includes('sent again'), 'what the second turn composed and nobody carried is told again by the third', short(y));
    const cwd = await W.place('newrow'), g = W.group('New row', cwd, C), N = W.dir('new-row', 'n-one.md'), h = W.talk(cwd), z = [await h.start()]; late.add(C).add(N);
    tasks.update(g, { ctx: [...tasks.get(g).ctx, { path: N, tell: 'names' }] }); z.push(await h.prompt(), await h.prompt(), await h.prompt()); await land(); z.push(await h.prompt(), await h.prompt());
    ok(whole(z[0], g) && none(z[1]) && isUpdate(z[2]) && row(z[2], N).includes(LATE) && !z[2].includes(`${C}/`) && none(z[3]) && isUpdate(z[4]) && z[4].includes('n-one.md') && !z[4].includes('c-one.md') && none(z[5]),
      'a row that is added while its folder is late, in a group the agent has: told as a change without the list, which follows; the late folder it had the list of is not spoken of', short(z));
  }

  // ── its row edited while the folder is late: told now, its list owed, and no file of it called gone ──
  const NAMES = Array.from({ length: 12 }, (_, i) => `leaf-${String(i).padStart(2, '0')}.md`), allOf = (x, names) => names.every((n) => x.split(n).length === 2);
  const reword = (V, g, p, note) => V.tasks.update(g, { ctx: V.tasks.get(g).ctx.map((r) => (r.path === p ? { ...r, note } : r)) });
  const edited = async (V) => {
    const cwd = await V.place('edited'), S = V.dir('edited-slow', ...NAMES), g = V.group('Edited', cwd, S), k = V.talk(cwd), x = [await k.start(), await k.prompt()];
    V.late.add(S); reword(V, g, S, 'read these first'); x.push(await k.prompt(), await k.prompt(), await k.prompt()); await V.land(); x.push(await k.prompt(), await k.prompt());
    return { x, S, g };
  };
  const d1 = await edited(W), d2 = await edited(await world('f6c-edited', [['[...(held == null || (was && was.get(j.k) !== now.get(j.k)) ? [owed] : []), ...old]', 'held == null || (was && was.get(j.k) !== now.get(j.k)) ? [owed] : old']]));
  ok(whole(d1.x[0], d1.g) && allOf(d1.x[0], NAMES) && none(d1.x[1]) && none(d1.x[2]) && isUpdate(d1.x[3]) && row(d1.x[3], d1.S).includes('read these first') && row(d1.x[3], d1.S).includes(LATE) && !/ — removed |leaf-/.test(d1.x[3]) && none(d1.x[4]) && isUpdate(d1.x[5]) && allOf(d1.x[5], NAMES) && none(d1.x[6]),
    'a row that is edited while its folder is late: the new words come, the row says that its files could not be read, none of them is called removed, and the list follows once', short(d1.x.slice(2)));
  ok(isUpdate(d2.x[3]) && /removed [^\n]*leaf-00\.md/.test(d2.x[3]), 'CONTROL (the files it had let go with the row): the agent hears that they were removed, and nobody had looked', short(d2.x.slice(3, 4)));

  // ── edited, and its folder read by the very next turn: the list once, and no file of it as new ──
  const both = async (V) => {
    const cwd = await V.place('both'), S = V.dir('both-slow', ...NAMES), g = V.group('Both', cwd, S), k = V.talk(cwd); V.late.add(S); const x = [await k.start(), await k.prompt()];
    reword(V, g, S, 'read these first'); await V.land(); x.push(await k.prompt(), await k.prompt());
    return { x, S, g };
  };
  const b1 = await both(W), b2 = await both(await world('f6c-both', [['it.x.abs && !late1.includes(it.x.abs) && (', 'it.x.abs && (']]));
  ok(whole(b1.x[1], b1.g) && row(b1.x[1], b1.S).includes(LATE) && isUpdate(b1.x[2]) && row(b1.x[2], b1.S).includes('read these first') && allOf(b1.x[2], NAMES) && none(b1.x[3]), 'a row that is edited in the turn its folder is read at last: its words and its list, once', short(b1.x.slice(1)));
  ok(isUpdate(b2.x[2]) && b2.x[2].split('leaf-00.md').length === 3, 'CONTROL (the list also compared file by file): the same files come twice, the second time as new', short(b2.x.slice(2, 3)));

  // ── its mount gives no answer before the list was told: nothing was read, so the list is owed as before ──
  const DOORS = require('../src/mount-door.js'), closed = (S) => { DOORS.register({ pathBlocked: (p) => (p === S || p.startsWith(S + '/') ? S : false) }); return () => DOORS.register(null); }, NoDoor = await world('f6c-door', [['const still = owed.filter((p) => {', 'const still = owed.filter((p) => { return false;']]);
  const shut = async (V) => {
    const cwd = await V.place('shut'), S = V.dir('shut-slow', ...NAMES), g = V.group('Shut', cwd, S), k = V.talk(cwd); V.late.add(S); const x = [await k.start(), await k.prompt()], open = closed(S);
    try { await V.land(); x.push(await k.prompt(), await k.prompt()); } finally { open(); }
    x.push(await k.prompt(), await k.prompt());
    return { x, S, g };
  };
  const q1 = await shut(W), q2 = await shut(NoDoor);
  ok(whole(q1.x[1], q1.g) && row(q1.x[1], q1.S).includes(LATE) && none(q1.x[2]) && none(q1.x[3]) && isUpdate(q1.x[4]) && allOf(q1.x[4], NAMES) && none(q1.x[5]), 'a folder that was late and whose mount then gives no answer: quiet meanwhile, and the whole list once it is read', short(q1.x.slice(1)));
  ok(!none(q2.x[2]) && !allOf(q2.x[2], NAMES) && !allOf(q2.x[4], NAMES), 'CONTROL (the debt ended by a mount nobody could ask): the list is never told whole', short(q2.x.slice(2)));

  // ── a list that was owed and did not get into the text that went out is owed still: four in one update, edited rows, groups told whole, a text with no room left ──
  const NoKeep = loadPatched('src/agent-routes.js', [['for (const x of cut) x.mark.as = tasks.owing(x.mark.as, [x.path]);', '']]), pages = (tag, n) => Array.from({ length: n }, (_, j) => `${tag}-${String(j).padStart(2, '0')}-${'n'.repeat(28)}.md`);
  const many = async (name, routesMod, { groups = 4, files = 36, edit = false, words = false } = {}) => {   // (`words`: each a relative row over a folder that nobody read yet, so its list is owed by the words of the table)
    const at4 = await W.place(name), lists = Array.from({ length: groups }, (_, i) => pages(`p${i}`, files)), S = lists.map((l, i) => W.dir(`${name}-${i}${words ? '/notes' : ''}`, ...l)), g = S.map((d, i) => W.group(`Many ${name} ${i}`, at4, ...(words ? [{ path: path.dirname(d), tell: 'note' }, 'notes'] : [d])));
    const k = W.talk(at4, routesMod); for (const d of S) late.add(words ? path.dirname(d) : d); const x = [await k.start(), await k.prompt()];
    if (edit) S.forEach((d, i) => reword(W, g[i], d, `words of ${i}`));
    await land(); for (let i = 0; i < 4; i++) x.push(await k.prompt());
    return { x, g, told: x.map((y) => lists.map((_, i) => i).filter((i) => allOf(y, lists[i]))), some: x.map((y) => lists.map((_, i) => i).filter((i) => y.includes(`p${i}-00-`))) };
  };
  const once = (f, n) => !f.told[0].length && !f.told[1].length && f.told[2].length > 0 && f.told[2].length < n && f.told.flat().sort().join() === [...Array(n).keys()].join() && none(f.x[5]), lostOne = (f, n) => f.told[2].length < n && !f.told.slice(3).flat().length && none(f.x[3]);
  const f1 = await many('four', ROUTES), f2 = await many('four-cut', NoKeep);
  ok(once(f1, 4) && f1.x.slice(2).every((y) => none(y) || isUpdate(y)), 'four groups whose lists land in one turn and have no room together: every list comes whole, once, over the next turns', { told: f1.told, x: short(f1.x.slice(2)) });
  ok(lostOne(f2, 4), 'CONTROL (the mark moved past what the text had no room for): the lists that were cut never come', f2.told);
  const e1 = await many('four-edited', ROUTES, { edit: true }), e2 = await many('four-edited-cut', NoKeep, { edit: true });
  ok(once(e1, 4) && [0, 1, 2, 3].every((i) => e1.x[2].includes(e1.g[i])) && e1.x.slice(2).join('').split('words of ').length >= 5, 'the same with each of those rows edited in that turn: every list whole, once', { told: e1.told, x: short(e1.x.slice(2)) });
  ok(lostOne(e2, 4), 'CONTROL (the same cut): the lists that were cut never come', e2.told);
  const w1 = await many('whole', ROUTES, { groups: 2, files: 50 }), w2 = await many('whole-cut', NoKeep, { groups: 2, files: 50 });
  ok(once(w1, 2) && whole(w1.x[2], w1.g[w1.told[2][0]]) && whole(w1.x[3], w1.g[w1.told[3][0]]), 'two groups whose lists have no room in an update, so that both are told whole, and no room together: the second comes whole with the next turn', { told: w1.told, some: w1.some });
  ok(lostOne(w2, 2), 'CONTROL (the same cut): its list never comes', w2.told);
  const w3 = await many('whole-words', ROUTES, { groups: 2, files: 50, words: true }), w4 = await many('whole-words-cut', loadPatched('src/agent-routes.js', [['[r.x.abs, r.row.path].some((p) => of.owed.includes(p))', 'of.owed.includes(r.x.abs)']]), { groups: 2, files: 50, words: true });
  ok(once(w3, 2), '…and where the two lists are owed by the words of the table, for nobody could place the row yet', { told: w3.told, some: w3.some });
  ok(lostOne(w4, 2), 'CONTROL (looked for by its place alone): its list never comes', w4.told);
  const beside = async (name, routesMod, turns) => {   // new standing instructions, which come once, take the room of the list; `turns` of them, one a turn
    const cwd = await W.place(name), l = pages('p0', 36), S = W.dir(`${name}-slow`, ...l), settings = {}; W.group(`Beside ${name}`, cwd, S);
    const k = W.talk(cwd, routesMod, settings); late.add(S); const x = [await k.start(), await k.prompt()]; await land();
    for (let i = 0; i < turns; i++) { settings['agents.injectPreamble'] = '规'.repeat(2600) + i; x.push(await k.prompt()); }
    x.push(await k.prompt(), await k.prompt()); return { x: x.slice(2), l };
  };
  const o1 = await beside('beside', ROUTES, 1), o2 = await beside('beside-cut', NoKeep, 1), o5 = await beside('beside-long', ROUTES, 5);
  ok(o1.x[0].includes('<vibespace-user-instructions>') && !none(o1.x[0]) && !allOf(o1.x[0], o1.l) && isUpdate(o1.x[1]) && allOf(o1.x[1], o1.l) && none(o1.x[2]), 'one list, and new standing instructions that take its room in that turn: it comes whole with the next', short(o1.x));
  ok(!none(o2.x[0]) && !allOf(o2.x[0], o2.l) && none(o2.x[1]), 'CONTROL (the same cut): it never comes', short(o2.x));
  ok(o5.x.map((y) => (none(y) ? 0 : 1)).join('') === '1110000' && o5.x.slice(0, 3).every((y) => /more lines — `vibespace-task show --full`|\[context trimmed to stay inline — run `vibespace-task show --full`/.test(y)) && !o5.x.some((y) => allOf(y, o5.l)), 'no room for it in three turns in a row: the third ends it, and where the list breaks off each of them names the command that prints it', o5.x.map((y) => (none(y) ? 0 : 1)).join(''));
  const anew = async (name, routesMod) => {   // two such turns, a compaction, and a list that is late behind it
    const cwd = await W.place(name), l = pages('p0', 36), S = W.dir(`${name}-slow`, ...l), settings = {}, big = (i) => { settings['agents.injectPreamble'] = '规'.repeat(2600) + i; }; W.group(`Anew ${name}`, cwd, S);
    const k = W.talk(cwd, routesMod, settings); late.add(S); const x = [await k.start(), await k.prompt()]; await land(); for (const i of [0, 1]) { big(i); x.push(await k.prompt()); }
    delete settings['agents.injectPreamble']; x.push(await k.start('compact'), await k.prompt()); late.add(S); x.push(await k.start('compact'), await k.prompt()); await land(); big(2); x.push(await k.prompt(), await k.prompt(), await k.prompt());
    return { x, l };
  };
  const a5 = await anew('anew', ROUTES), a6 = await anew('anew-kept', loadPatched('src/agent-routes.js', [['if (!lists.length) { s._listCuts = 0; return; }', 'if (!lists.length) return;']]));
  ok([2, 3].every((i) => !none(a5.x[i]) && !allOf(a5.x[i], a5.l)) && allOf(a5.x[4], a5.l) && none(a5.x[5]) && none(a5.x[6]) && !none(a5.x[7]) && !a5.x[7].includes('p0-00-') && !none(a5.x[8]) && !allOf(a5.x[8], a5.l) && isUpdate(a5.x[9]) && allOf(a5.x[9], a5.l) && none(a5.x[10]),
    'two turns without room for a list, a compaction, and a list that is owed behind it: the three turns begin anew, and that list comes whole', short(a5.x.slice(2)));
  ok(!none(a6.x[8]) && !allOf(a6.x[8], a6.l) && none(a6.x[9]), 'CONTROL (the count carried over): the first turn without room for it ends it', short(a6.x.slice(7)));

  // ── a row set to its words alone (只说明): it lists nothing from then on, and nothing of it is gone or owed ──
  const noteOnly = async (V) => {
    const cwd = await V.place('noted'), S = V.dir('noted-known', ...NAMES), O = V.dir('noted-owed', ...NAMES), g = V.group('Noted', cwd, S), h = V.group('Noted and owed', cwd, O), k = V.talk(cwd), only = (id, p) => V.tasks.update(id, { ctx: V.tasks.get(id).ctx.map((r) => (r.path === p ? { ...r, tell: 'note' } : r)) });
    V.late.add(O); const x = [await k.start(), await k.prompt()]; V.late.add(S); only(g, S);
    const open = closed(O); try { only(h, O); x.push(await k.prompt(), await k.prompt()); } finally { open(); }
    await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, g, h, S, O };
  };
  const n1 = await noteOnly(W), n2 = await noteOnly(await world('f6c-noted', [[" && !(retold.has(it.k) && TC.chosenTell(it.row, it.x.kind) === 'note')", '']]));
  ok(allOf(n1.x[0], NAMES) && whole(n1.x[1], n1.h) && isUpdate(n1.x[2]) && [n1.g, n1.h].every((q) => n1.x[2].includes(q)) && n1.x.slice(2).every((y) => !/ — removed |not told in full|leaf-/.test(y)) && n1.x.slice(3).every(none), 'a row that is set to its words alone while its folder is late, and one whose list was owed: each is told so, no file of it is called removed, and no list follows', short(n1.x.slice(1)));
  ok(/ — removed [^\n]*leaf-00\.md/.test(n2.x[2]), 'CONTROL (compared file by file): its files are said to be removed', short(n2.x.slice(2)));

  const noteLands = async (V) => {   // …and it counts as no list that this text told
    const S = V.dir('note-lands-owed', ...NAMES), h = V.group('Note lands', await V.place('note-lands'), S), snap = V.tasks.snapshotForDiff(h); V.tasks.update(h, { ctx: V.tasks.get(h).ctx.map((r) => (r.path === S ? { ...r, tell: 'note' } : r)) });
    const r = V.tasks.diffChanges(h, snap, { oldSig: V.tasks.owing('', [S]), newSig: '' }); return [r.lines.length > 0, !!r.landed].join();
  };
  const nl = [await noteLands(W), await noteLands(await world('f6c-notelands', [[" && TC.chosenTell(r.row, r.x.kind) !== 'note') landed.push(", ') landed.push(']]))];
  ok(nl.join(' ') === 'true,false true,true', 'an owed row that is set to its words alone tells no list, so none is owed again where its line is cut off; CONTROL (counted like the others): one is', nl);

  // ── a row INSIDE a folder whose list is owed (a project and the notes folder in it): the outer row's debt ends or is paid, and the inner row still hears of its own files (主开发 r18348) ──
  const PLAN = 'the plan as it was written down', within = async (V, how) => {
    const cwd = await V.place(`within-${how}`), O = V.dir(`within-${how}-outer`, 'o-one.md'), N = V.dir(`within-${how}-outer/notes`, 'n-one.md', 'n-gone.md'), F = path.join(O, 'plan.md'), g = V.group(`Within ${how}`, cwd, O, how === 'file' ? { path: F, tell: 'contents' } : N), k = V.talk(cwd);
    V.late.add(O); const x = [await k.start(), await k.prompt()], ctx = V.tasks.get(g).ctx;
    if (how === 'file') { fs.writeFileSync(F, `${PLAN}\n`); await V.land(); }
    else if (how === 'deleted') { await V.fail(); fs.rmSync(path.join(N, 'n-gone.md')); }   // (the read that hangs was given up: the next one is a new one)
    else { fs.writeFileSync(path.join(N, 'n-two.md'), textOf(200, 3)); V.tasks.update(g, { ctx: how === 'note' ? ctx.map((r) => (r.path === O ? { ...r, tell: 'note' } : r)) : ctx.filter((r) => r.path !== O) }); }
    x.push(await k.prompt(), await k.prompt()); await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, g, O };
  };
  const Under = await world('f6c-under', [["landed.some(({ path: p }) => (ap === p || ap.startsWith(p + '/')) && p.startsWith(it.x.abs + '/'))", "owed.some((p) => ap === p || ap.startsWith(p + '/'))"]]);
  for (const [how, what] of [['note', 'set to its words alone'], ['removed', 'taken out of the table']]) {
    const w1 = await within(W, how), w2 = await within(Under, how), news = (y) => /new [^\n]*n-two\.md/.test(y);
    ok(whole(w1.x[1], w1.g) && row(w1.x[1], w1.O).includes(LATE) && isUpdate(w1.x[2]) && news(w1.x[2]) && !/ — removed /.test(w1.x[2]) && w1.x.slice(3).every(none), `a folder whose list is owed is ${what} while a file is added in a row inside it: that row tells the file`, short(w1.x.slice(1)));
    ok(isUpdate(w2.x[2]) && !w2.x.some((y) => y.includes('n-two.md')), `CONTROL (whatever lies under a path that was owed is passed over; ${how}): nobody tells it, and the mark says told`, short(w2.x.slice(2)));
  }
  const wf = await within(W, 'file'), wfR = await within(Under, 'file'), named = (y) => y.includes('plan.md');
  ok(whole(wf.x[1], wf.g) && !wf.x[1].includes(PLAN) && whole(wf.x[2], wf.g) && wf.x[2].includes(PLAN) && wf.x[2].includes('o-one.md') && wf.x.slice(3).every(none), 'a file row told by its contents, whose file appears in the turn that reads the folder around it at last: its contents come, and the list', short(wf.x.slice(1)));
  ok(isUpdate(wfR.x[2]) && named(wfR.x[2]) && !wfR.x.some((y) => y.includes(PLAN)), 'CONTROL (the same condition): the list names the file, and its contents never come', short(wfR.x.slice(2)));
  const wd = await within(W, 'deleted'), wdR = await within(await world('f6c-kept', [[" && (seen.has(keyOf(e)) || !inner.some((p) => p.startsWith(at + '/') && (pathOf(e) === p || pathOf(e).startsWith(p + '/'))))", '']]), 'deleted');
  ok(whole(wd.x[1], wd.g) && isUpdate(wd.x[2]) && / — removed [^\n]*n-gone\.md/.test(wd.x[2]) && !wd.x[2].includes('n-one') && none(wd.x[3]) && isUpdate(wd.x[4]) && wd.x[4].includes('o-one.md') && !/ — removed |n-gone/.test(wd.x[4]) && none(wd.x[5]), 'a file deleted in the inner row while the outer folder is late still: told by the read that saw it, and the outer list follows without it', short(wd.x.slice(1)));
  ok(none(wdR.x[2]) && none(wdR.x[3]), 'CONTROL (all that the late folder had is kept): it is not told as long as that folder hangs', short(wdR.x.slice(2)));
  const wdU = await within(await world('f6c-own', [[" && !own.some((o) => o.startsWith(p + '/') && at(pathOf(e), o))", '']]), 'deleted');
  ok(none(wdU.x[2]) && none(wdU.x[3]), 'CONTROL (the outer folder, which nobody ever read, speaks for the row inside it): what that row was told is not held, and the file goes in silence', short(wdU.x.slice(2)));

  // ── a mount that closes between a table's hand-out and its folder's listing (主开发 r18331): nothing is asked of it, its row says so, and the list follows once it is open ──
  const justShut = async (V, routesMod = ROUTES) => {
    const cwd = await V.place('door'), S = V.dir('door-slow', ...NAMES), g = V.group('Door', cwd, S), k = V.talk(cwd, routesMod), n = V.talk(cwd, routesMod), x = [await k.start()];   // (the table and the list are kept for four seconds from here)
    for (const l of [V.asked, V.lists, V.sent]) l.length = 0; const open = closed(S); let seen = []; try { x.push(await n.start('startup', { keep: true }), await n.prompt(), await k.prompt()); seen = [...V.asked, ...V.lists, ...V.sent].filter((y) => y.includes(S)); } finally { open(); }
    x.push(await n.prompt(), await n.prompt(), await k.prompt()); return { x, S, g, seen };
  };
  const AS_IT_WAS = [['!(h.on || []).some((p) => DOOR.blocked(p)) && ', ''], ['out = (a, d = 0) => !!DOOR.blocked(a) || ', 'out = (a, d = 0) => ']], NOT_ANSWERING = ' — its storage is not answering, not read';
  const j1 = await justShut(W), j2 = await justShut(await world('f6c-shut-now', AS_IT_WAS)), NoShut = loadPatched('src/agent-routes.js', [['tasks.oweShut(g, x) : x);', 'x : x);']]), j3 = await justShut(await world('f6c-shut-owes'), NoShut), j4 = await justShut(await world('f6c-shut-known', [["(TC.chosenTell(it.row, it.x.kind) !== 'note' || no.has(it.x.abs))).map((it) => it.x.abs) : [];", 'false).map((it) => it.x.abs) : [];']]));
  ok(allOf(j1.x[0], NAMES) && whole(j1.x[1], j1.g) && row(j1.x[1], j1.S).endsWith(NOT_ANSWERING) && !j1.seen.length && none(j1.x[2]) && isUpdate(j1.x[4]) && allOf(j1.x[4], NAMES) && none(j1.x[5]), 'a mount that closes a moment after its folder was read, and a conversation that starts then: its row says that the storage does not answer, nothing is asked of it by anybody, and the whole list follows once it is open', { seen: j1.seen, x: short(j1.x.slice(1)) });
  ok(none(j1.x[3]) && none(j1.x[6]), '…and the conversation that had the list hears nothing of it, neither as it closes nor as it opens', short([j1.x[3], j1.x[6]]));
  ok(row(j2.x[1], j2.S).includes(' — 0 files below') && !j2.x.slice(2).some((y) => allOf(y, NAMES)), 'CONTROL (the table and the read of a moment ago handed out as they are): the row says that the folder is empty, and its list never comes', short(j2.x.slice(1)));
  ok(isUpdate(j3.x[4]) && !allOf(j3.x[4], NAMES) && none(j3.x[5]), 'CONTROL (no list owed for a mount that was closed): its files come as new ones, the first eight of them by name', short(j3.x.slice(4)));
  ok(!none(j4.x[6]), 'CONTROL (what the conversation holds of a closed mount let go): the same files are told as new when it opens', short(j4.x.slice(6)));

  // ── three groups of a start, two of them late: the first prompt tells those two in ONE text, the tools once and the room shared (主开发 r18319) ──
  const PAIR = [pages('q0', 26), pages('q1', 26)], sections = (x) => x.split('### Reporting back').length - 1;
  const ANEW = " || [...turnFacts.values()].some((f) => f.stale || f.waited))", APART = ['if (together && blocksOver() > 0) {', 'if (false) {'], OnlyAll = loadPatched('src/agent-routes.js', [[ANEW, ')'], APART]), Always = loadPatched('src/agent-routes.js', [['firstGroups.length > 1 && (firstGroups.length === injectGroups.length' + ANEW, 'firstGroups.length > 1']]);
  const pair = async (name, routesMod, started = true) => {
    const cwd = await W.place(name), S = PAIR.map((l, i) => W.dir(`${name}-${i}`, ...l)), g = [...S.map((d, i) => W.group(`Pair ${name} ${i}`, cwd, d)), W.group(`Pair ${name} plain`, cwd)], k = W.talk(cwd, routesMod);
    for (const d of started ? S : S.slice(0, 1)) late.add(d);
    const x = started ? [await k.start()] : [await k.prompt(), await k.prompt()]; await land(); x.push(await k.prompt(), await k.prompt()); return { x, g, S };
  };
  const pr = await pair('pair', ROUTES), prR = await pair('pair-apart', OnlyAll), OF3 = 'This session belongs to 3 VibeSpace Task Groups (岗位); 2 of them are told here: ';
  ok(whole(pr.x[0], pr.g[2]) && waitsLine(pr.x[0]).length === 1 && whole(pr.x[1], pr.g[0], pr.g[1]) && !pr.x[1].includes(tasks.get(pr.g[2]).objective) && pr.x[1].includes(OF3) && sections(pr.x[1]) === 1 && PAIR.every((l) => allOf(pr.x[1], l)) && B(pr.x[1]) <= 9600 && none(pr.x[2]),
    `three groups at a start, two of them late and read by the first prompt: one text tells the two, as two of three, the tools once and both lists whole (${B(pr.x[1])} B)`, { sections: sections(pr.x[1]), lists: PAIR.map((l) => allOf(pr.x[1], l)), x: short(pr.x) });
  ok(sections(prR.x[1]) === 2 && allOf(prR.x[1], PAIR[0]) && !allOf(prR.x[1], PAIR[1]) && none(prR.x[2]), 'CONTROL (one text only where every group is new): each comes with the tools again, the cap cuts the second one\'s list, and it is never told', { sections: sections(prR.x[1]), x: short(prR.x) });
  const pn = await pair('pair-now', ROUTES, false), pnR = await pair('pair-now-apart', OnlyAll, false);
  ok(whole(pn.x[0], pn.g[1], pn.g[2]) && pn.x[0].includes(OF3) && sections(pn.x[0]) === 1 && waitsLine(pn.x[0]).length === 1 && whole(pn.x[1], pn.g[0]) && row(pn.x[1], pn.S[0]).includes(LATE) && allOf(pn.x[2], PAIR[0]) && none(pn.x[3]), 'the same with a prompt as the first word of them, one late: the two that were read come in one text, as two of three', short(pn.x));
  ok(sections(pnR.x[0]) === 2, 'CONTROL (the same condition): with the tools twice', sections(pnR.x[0]));
  const bound = async (name, routesMod) => { const cwd = await W.place(name), g = [W.group(`Bound ${name}`, cwd)], k = W.talk(cwd, routesMod), x = [await k.start()]; g.push(W.group(`Bound ${name} later`, cwd), W.group(`Bound ${name} last`, cwd)); x.push(await k.prompt(), await k.prompt()); return { x, g }; };
  const bd = await bound('bound', ROUTES), bdR = await bound('bound-one', Always);
  ok(whole(bd.x[0], bd.g[0]) && whole(bd.x[1], bd.g[1], bd.g[2]) && sections(bd.x[1]) === 2 && !bd.x[1].includes('are told here') && none(bd.x[2]), 'two groups the conversation is put in later, and nothing late: a text for each, as ever', short(bd.x));
  ok(sections(bdR.x[1]) === 1 && bdR.x[1].includes(OF3), 'CONTROL (one text wherever there are several): what is told there with nothing late has changed', sections(bdR.x[1]));

  const noRoom = async (name, routesMod, again, lists = PAIR) => {   // two groups with much to say that are new in one turn, and nothing late: a hub that started again behind their late start, or two that the conversation is put in later (主开发 r18346)
    const cwd = await W.place(name), S = lists.map((l, i) => W.dir(`${name}-${i}`, ...l)), k = W.talk(cwd, routesMod), g = [W.group(`Room ${name} plain`, cwd)];
    const add = () => { for (const [i, d] of S.entries()) { const id = W.group(`Room ${name} ${i}`, cwd, d); g.push(id); if (lists !== PAIR) for (let n = 10; n < 40; n++) tasks.addProgress(id, { note: `said ${n} of ${i} ${'and more '.repeat(20)}`, session: 'claude:P1' }); } };
    if (again) { add(); for (const d of S) late.add(d); } const x = [await k.start()]; if (again) { k.again(); await land(); } else add(); x.push(await k.prompt(), await k.prompt(), await k.prompt()); return { x, g };
  };
  const Apart = loadPatched('src/agent-routes.js', [APART]), AtOnce = loadPatched('src/agent-routes.js', [['      fitAll();\n      if (together', '      if (together']]);
  for (const [name, again] of [['room-again', true], ['room-bound', false]]) {
    const nr = await noRoom(name, ROUTES, again), nrR = await noRoom(`${name}-apart`, Apart, again);
    ok(whole(nr.x[0], nr.g[0]) && whole(nr.x[1], nr.g[1], nr.g[2]) && nr.x[1].includes(OF3) && sections(nr.x[1]) === 1 && PAIR.every((l) => allOf(nr.x[1], l)) && !nr.x[1].includes('<vibespace-delivery-note>') && B(nr.x[1]) <= 9600 && nr.x.slice(2).every(none),
      `${again ? 'two groups that were late at a start, and a hub that starts again before the first prompt' : 'two groups that a conversation is put in later'}, nothing late, and no room for a text each: one text tells both, each list whole (${B(nr.x[1])} B)`, { sections: sections(nr.x[1]), lists: PAIR.map((l) => allOf(nr.x[1], l)), x: short(nr.x) });
    ok(sections(nrR.x[1]) === 2 && !PAIR.every((l) => allOf(nrR.x[1], l)) && nrR.x.slice(2).every(none), 'CONTROL (a text each all the same): the cap takes the end of a list, and it is never told', { sections: sections(nrR.x[1]), x: short(nrR.x) });
  }
  const FEW = [pages('q0', 2), pages('q1', 2)], ends = (x) => x.split('</vibespace-task-context>').length - 1, fw = await noRoom('room-few', ROUTES, false, FEW), fwR = await noRoom('room-few-one', AtOnce, false, FEW);
  ok(whole(fw.x[1], fw.g[1], fw.g[2]) && sections(fw.x[1]) === 2 && ends(fw.x[1]) === 2 && FEW.every((l) => allOf(fw.x[1], l)) && !/said 10 of [01] /.test(fw.x[1]) && B(fw.x[1]) <= 9600 && none(fw.x[2]), `two whose activity alone is too long: a text each as ever, the oldest lines left out, both whole to their ends (${B(fw.x[1])} B)`, { sections: sections(fw.x[1]), ends: ends(fw.x[1]), lists: FEW.map((l) => allOf(fw.x[1], l)), x: short(fw.x) });
  ok(sections(fwR.x[1]) === 1 && fwR.x[1].includes(OF3), 'CONTROL (the one text before the lines are weighed): what is told there has changed', sections(fwR.x[1]));

  // ── a folder that never answers stands behind all the others: on the hub's own four workers, one thing at a time each ──
  {
    const { SafeFs } = require('../src/safe-fs.js'), envWas = process.env.VIBESPACE_SAFEFS_TEST; process.env.VIBESPACE_SAFEFS_TEST = '1';   // (the worker's `__sleep` is what hangs)
    /** the pool's own end of every listing that hangs, once nothing else is out but what stands behind one; where all four workers were taken, the next turn finds them back */
    const pause = (ms) => new Promise((r) => setTimeout(r, ms)), ended = async (P, all) => {
      for (;;) { await pause(2); const on = P._workers.filter((r) => (r.inflight.values().next().value || {}).op === '__sleep'); if (on.length && P._workers.every((r) => on.includes(r) || !r.inflight.size)) { for (const r of on) P._onTimeout(r, r.inflight.keys().next().value); break; } }
      while (all && P._workers.some((r) => !r.alive)) await pause(10);
    };
    const hung = async (name, cuts = null, n = 1, { turns = 2, refused = false } = {}) => {   // `n` that hang, the first rows of the first group; `refused`: at the second turn the pool has no worker for anyone
      const V = await world(name, cuts), cwd = await V.place('hung'), Fs = Array.from({ length: n }, (_, i) => V.dir(`hung-for-ever-${i}`, 'f-one.md')), F = Fs[0], d = ['a', 'b', 'c', 'd', 'e'].map((n) => V.dir(`hung-${n}`, `${n}-one.md`)), g = [V.group('Hung', cwd, ...Fs, d[0]), V.group('Healthy', cwd, ...d.slice(1))];
      const P = new SafeFs({ poolSize: 4, name }), k = V.talk(cwd); P._scheduleBackoff = (rec) => P._spawnInto(rec, 5);   // (a worker that was given up is back at once: its half second is not what is asked here)
      const turn = async (ask) => { const p = ask(); await ended(P, n > 1); return p; };
      V.tasks._mirrorFs = () => ({ call: (op, q, o) => (op === 'contextRow' && Fs.includes(q.path) ? P.call('__sleep', { ms: 600000 }, { timeoutMs: 600000 }) : P.call(op, q, o)) }); V.tasks._sigBoundMs = 60000;   // (a turn waits until the read is over)
      const x = [await turn(() => k.start())]; if (refused) { P._pick = () => null; x.push(await k.prompt()); delete P._pick; }
      while (x.length < turns) x.push(await turn(() => k.prompt())); P.close(); return { x, told: V.whole(x[1], ...g), F, lates: x[1].split(LATE).length - 1, lists: d.filter((p, i) => x.slice(1).some((y) => y.includes(`${'abcde'[i]}-one.md`))).length };
    };
    const SENT = '(last(abs) ? Promise.resolve().then(() => one(abs, tells)) : one(abs, tells))', OF = 'for (const [abs, tells] of asks) {';
    const h1 = await hung('f6c-hung'), h2 = await hung('f6c-hung-first', [[SENT, 'one(abs, tells)']]);
    const h3 = await hung('f6c-hung-own', [[SENT, 'one(abs, tells)'], [OF, 'for (const [abs, tells] of [...asks].sort(([a], [b]) => Number(last(a)) - Number(last(b)))) {']]);
    const h4 = await hung('f6c-hung-four', null, 4), h5 = await hung('f6c-hung-same', [['last = (abs) => hung.has(abs);', 'last = (abs) => read > 1 && !got.parts.has(abs);']], 4);
    const MARKS = '(last(abs) || ((e.deadline || e.mayHaveRun) && !e.neverStarted))', h6 = await hung('f6c-hung-five', null, 5, { turns: 3 }), h7 = await hung('f6c-hung-ran', [[MARKS, '((e.deadline || e.mayHaveRun) && !e.neverStarted)']], 5, { turns: 3 });
    const h8 = await hung('f6c-hung-refused', null, 4, { turns: 3, refused: true }), h9 = await hung('f6c-hung-any', [[MARKS, '(last(abs) || !e.neverStarted)']], 4, { turns: 3, refused: true });
    if (envWas === undefined) delete process.env.VIBESPACE_SAFEFS_TEST; else process.env.VIBESPACE_SAFEFS_TEST = envWas;
    ok(h1.told && h1.lates === 1 && row(h1.x[1], h1.F).includes(LATE) && h1.lists === 5, 'a folder that never answers, the first of six in two groups, on a real pool of four: at the second turn it alone is late, and the five others have their lists', { lates: h1.lates, lists: h1.lists, x: short(h1.x) });
    ok(h2.lates > 1 && h2.lists < 5, 'CONTROL (asked in the order of the table each time): a healthy folder stood behind it on the same worker, and is late with it', { lates: h2.lates, lists: h2.lists });
    ok(h3.lates > 1 && h3.lists < 5, 'CONTROL (sent last among its own group\'s alone): one of the other group\'s stands behind it', { lates: h3.lates, lists: h3.lists });
    ok(h4.told && h4.lates === 4 && h4.lists === 5, 'as many that hang as there are workers, and all of them first in the table: at the second turn those four are late, and the five others have their lists', { lates: h4.lates, lists: h4.lists, x: short(h4.x) });
    ok(h5.lates === 9 && h5.lists === 0, 'CONTROL (whatever had no answer goes last): that was every one of them, so they are asked in the same order again', { lates: h5.lates, lists: h5.lists });
    ok(h6.told && gateOf(h6.lates > 5) && h6.lists === 5 && isUpdate(h6.x[2]), 'more that hang than there are workers: by the third turn all five stand behind the others, also the one that only waited behind another, and every list is told', { lates: h6.lates, lists: h6.lists, x: short(h6.x) });
    ok(h7.lates === h6.lates && h7.lists === 4, 'CONTROL (last only behind a read in which it ran itself): the one that waited stands first again, and a healthy folder behind it', { lates: h7.lates, lists: h7.lists, x: short(h7.x) });
    ok(h8.told && gateOf(h8.lates === 9) && h8.lists === 5, 'a turn in which the pool has no worker for anyone: that marks nobody, and at the next the four that hung before stand behind the five others', { lates: h8.lates, lists: h8.lists, x: short(h8.x) });
    ok(h9.lates === 9 && h9.lists === 0, 'CONTROL (a refusal counts as hanging): all nine go last, in the order of the table, and the healthy ones are late again', { lates: h9.lates, lists: h9.lists, x: short(h9.x) });
  }

  // ── what an earlier read answered: by group and path, this read's and the one before it, and never over a newer one ──
  const tableBack = async (V) => {   // a row is added and taken away again while another folder hangs: the first table's answer is the older one
    const cwd = await V.place('back'), F = V.dir('back-hung', 'f-one.md'), A = V.dir('back-read', 'a-one.md'), N = V.dir('back-row', 'n-one.md'), g = V.group('Back', cwd, F, A), k = V.talk(cwd), x = [], ctx = V.tasks.get(g).ctx;
    V.late.add(F); x.push(await k.start()); await V.fail(); x.push(await k.prompt()); await V.fail();
    V.tasks.update(g, { ctx: [...ctx, { path: N, tell: 'names' }] }); fs.writeFileSync(path.join(A, 'a-two.md'), textOf(200, 3)); x.push(await k.prompt()); await V.fail();
    V.tasks.update(g, { ctx }); V.late.add(A); x.push(await k.prompt()); await V.fail(); await V.land(); return { x, g };
  };
  const tb = await tableBack(W), tbR = await tableBack(await world('f6c-table', [['this._sigGot.get(t.id)', 'this._sigGot.get(this._sigKey(t))'], ['this._sigGot.has(t.id)', 'this._sigGot.has(this._sigKey(t))'], ['this._sigGot.set(t.id, got)', 'this._sigGot.set(this._sigKey(t), got)']]));
  ok(whole(tb.x[1], tb.g) && tb.x[1].includes('a-one.md') && isUpdate(tb.x[2]) && tb.x[2].includes('a-two.md') && isUpdate(tb.x[3]) && tb.x[3].includes('REMOVED') && !/ — removed |a-two/.test(tb.x[3]), 'a row added and taken away again, and a folder that misses the read after it: what is known of that folder is its newest answer', short(tb.x));
  ok(/ — removed [^\n]*a-two\.md/.test(tbR.x[3]), 'CONTROL (kept by the table): the answer of before counts again, and the agent hears that a new file was removed', short(tbR.x.slice(3)));
  const tableTwice = async (V) => {   // the same, but the first read LANDS a moment too late: its whole signature is kept by its table, and the table comes back
    const cwd = await V.place('twice'), F = V.dir('twice-slow', 'f-one.md'), A = V.dir('twice-read', 'a-one.md'), N = V.dir('twice-row', 'n-one.md'), g = V.group('Twice', cwd, F, A), k = V.talk(cwd), ctx = V.tasks.get(g).ctx, kept = { keep: true };
    V.late.add(F); const x = [await k.start()]; await V.land(); V.late.add(F);
    V.tasks.update(g, { ctx: [...ctx, { path: N, tell: 'names' }] }); fs.writeFileSync(path.join(A, 'a-two.md'), textOf(200, 3)); x.push(await k.prompt(kept)); await V.fail();
    V.tasks.update(g, { ctx }); x.push(await k.prompt(kept)); await V.fail(); x.push(await k.prompt(kept)); await V.land(); return { x, g };
  };
  const tt = await tableTwice(W), ttR = await tableTwice(await world('f6c-twice', [[' && !(got && hit.read < got.read - 1) ? take(hit)', ' ? take(hit)']]));
  ok(none(tt.x[0]) && whole(tt.x[1], tt.g) && tt.x[1].includes('a-two.md') && isUpdate(tt.x[2]) && tt.x[2].includes('REMOVED') && !/ — removed |a-two/.test(tt.x[2]) && none(tt.x[3]), 'a table that is back, and whose read of two reads ago had landed whole: it is no answer any more', short(tt.x));
  ok(/ — removed [^\n]*a-two\.md/.test(ttR.x[2]), 'CONTROL (any that landed behind the mark): the agent hears that a file is gone which is there', short(ttR.x.slice(2)));
  const longAgo = async (V) => {
    const cwd = await V.place('ago'), F = V.dir('ago-hung', 'f-one.md'), O = V.dir('ago-read', 'o-one.md'), g = V.group('Long ago', cwd, F, O), k = V.talk(cwd), x = [];
    V.late.add(F); x.push(await k.start()); await V.fail(); x.push(await k.prompt()); await V.fail(); V.late.add(O); x.push(await k.prompt()); await V.fail(); x.push(await k.start('compact')); await V.fail(); await V.land(O); x.push(await k.prompt()); await V.fail(); await V.land(); return { x, g, O };
  };
  const la = await longAgo(W), laR = await longAgo(await world('f6c-ago', [['for (const [k, h] of got.parts) if (h.read < read - 1) got.parts.delete(k);', '']]));
  ok(whole(la.x[1], la.g) && la.x[1].includes('o-one.md') && none(la.x[2]) && whole(la.x[3], la.g) && row(la.x[3], la.O).includes(LATE) && !la.x[3].includes('o-one.md') && isUpdate(la.x[4]) && la.x[4].includes('o-one.md'), 'a folder that missed two reads in a row, and a compaction: its list of before is not told as if it were read now', short(la.x));
  ok(laR.x[3].includes('o-one.md') && !row(laR.x[3], laR.O).includes(LATE), 'CONTROL (kept for as long as another folder hangs): the old list is told, with no word of its age', short(laR.x.slice(3)));
  const tick = async () => { const t = Date.now(); while (Date.now() <= t) await new Promise((r) => setImmediate(r)); };
  const twoAges = async (V) => {   // one folder under two groups: the one that is told whole has its newest answer, the other's read began a turn before
    const cwd = await V.place('ages'), F = V.dir('ages-hung', 'f-one.md'), A = V.dir('ages-both', 'a-one.md'); V.group('Ages read', cwd, A); V.group('Ages late', cwd, F, A);
    const k = V.talk(cwd, ROUTES, { 'agents.contextUpdateDiffs': false }); V.late.add(F); const x = [await k.start()]; await tick(); fs.writeFileSync(path.join(A, 'a-two.md'), textOf(200, 3)); x.push(await k.prompt()); await V.fail(); await V.land(); return [x[0], x[1].slice(0, x[1].lastIndexOf('<vibespace-task-context>'))];   // (the group that was read comes first)
  };
  const ag = await twoAges(W), agR = await twoAges(await world('f6c-ages', [['if (!h || h.read <= read) this._turn.set(', 'if (true) this._turn.set(']]));
  ok(ag[0].includes('a-one.md') && !ag[0].includes('a-two.md') && ag[1].includes('a-one.md') && ag[1].includes('a-two.md'), 'one folder under two groups, whose reads are a turn apart: the table of the one that was read just now lists what that read saw', short(ag));
  ok(agR[1].includes('a-one.md') && !agR[1].includes('a-two.md'), 'CONTROL (the last one looked at wins): the group that was read is told the older list, and its mark says the newer', short(agR.slice(1)));

  const twoStamps = async (V) => {   // the same of two files: one is told by its words, one by its name and its size
    const cwd = await V.place('stamps'), H = V.dir('stamps-hung', 'f-one.md'), D = V.dir('stamps-both', 'brief.md', 'sheet.md'), F = path.join(D, 'brief.md'), Z = path.join(D, 'sheet.md'), rows = [{ path: F, tell: 'contents' }, { path: Z, tell: 'names' }]; fs.writeFileSync(F, 'the words of before'); V.group('Stamps read', cwd, ...rows); V.group('Stamps late', cwd, H, ...rows);
    const k = V.talk(cwd, ROUTES, { 'agents.contextUpdateDiffs': false }); V.late.add(H); const x = [await k.start()]; await tick(); fs.writeFileSync(F, 'the words of now'); fs.writeFileSync(Z, textOf(3000, 3)); x.push(await k.prompt()); await V.fail(); await V.land(); const y = x[1].slice(0, x[1].lastIndexOf('<vibespace-task-context>'));
    return { sizes: [x[0], y].map((t) => row(t, Z)), words: ['before', 'now'].filter((w) => y.includes(`the words of ${w}`)).join() };
  };
  const stamps = await twoStamps(W), agedS = await twoStamps(await world('f6c-size-age', [['isFile: () => true }, read);', 'isFile: () => true });']])), agedT = await twoStamps(await world('f6c-text-age', [[': abs, text, read);', ': abs, text);']]));
  ok(stamps.sizes[0].startsWith('- ') && stamps.sizes[1].startsWith('- ') && stamps.sizes[1] !== stamps.sizes[0] && stamps.words === 'now', 'two files under two groups, whose reads are a turn apart: the table of the one that was read just now has the size and the words that this read saw', stamps);
  ok(agedS.sizes[1] === agedS.sizes[0] && agedS.words === 'now' && agedT.sizes[1] !== agedT.sizes[0] && agedT.words === 'before', 'CONTROLS (the last one looked at wins, of a size alone; of the words alone): the older size, the older words', { size: agedS, words: agedT });

  const queued = async (V) => {   // a folder's listing waits in the reader; another conversation's of the same folder (told at another depth, so it is a question of its own) is answered first, and a file comes in between
    const c1 = await V.place('queue-one'), c2 = await V.place('queue-two'), A = V.dir('queue-both', 'a-one.md'), g = V.group('Queued', c1, A), k = V.talk(c1); V.group('Asked later', c2, { path: A, tell: 'index' }); const other = V.talk(c2);
    V.late.add(A); const x = [await k.start()]; await tick(); V.late.delete(A); await other.prompt(); await tick(); fs.writeFileSync(path.join(A, 'a-two.md'), textOf(200, 3)); await V.land(); V.late.add(A); x.push(await k.prompt({ keep: true })); await V.fail(); await V.land(); x.push(await k.prompt()); return { x, told: V.whole(x[1], g) };
  };
  const qu = await queued(W), quR = await queued(await world('f6c-queue', [['texts }, at: Date.now(), read, gen: landed(), full:', 'texts }, at, read, gen: landed(), full:'], ["const own = this._ofTurn('list', dir); if (own) return own;", '']]));
  ok(qu.told && qu.x[1].includes('a-two.md') && none(qu.x[2]), 'a listing that waited behind others is as new as its answer: what was listed before it does not stand in its place', short(qu.x));
  ok(quR.told && !quR.x.some((y) => y.includes('a-two.md')), 'CONTROL (as old as its question): the text has the older listing, the mark the newer, and the new file is never told', short(quR.x));
  const overtaken = async (V) => {   // the read of a table that was changed meanwhile ends when the table is as it was again
    const cwd = await V.place('overtaken'), F = V.dir('overtaken-hung', 'f-one.md'), A = V.dir('overtaken-read', 'a-one.md'), N = V.dir('overtaken-row', 'n-one.md'), g = V.group('Overtaken', cwd, F, A), k = V.talk(cwd), ctx = V.tasks.get(g).ctx;
    V.late.add(F); const x = [await k.start(), await k.prompt()]; V.tasks.update(g, { ctx: [...ctx, { path: N, tell: 'names' }] }); fs.writeFileSync(path.join(A, 'a-two.md'), textOf(200, 3)); x.push(await k.prompt());
    V.tasks.update(g, { ctx }); await V.land(); V.late.add(F).add(A); x.push(await k.prompt({ keep: true })); await V.fail(); await V.land(); return { x, g };
  };
  const ov = await overtaken(W), ovR = await overtaken(await world('f6c-overtaken', [['[newer(j.abs), mine.get(j.abs)]', '[mine.get(j.abs)]'], [' && !(got && hit.read < got.read - 1) ? take(hit)', ' ? take(hit)']]));
  ok(whole(ov.x[1], ov.g) && isUpdate(ov.x[2]) && ov.x[2].includes('a-two.md') && isUpdate(ov.x[3]) && ov.x[3].includes('REMOVED') && ov.x[3].includes('f-one.md') && !/ — removed |a-two/.test(ov.x[3]), 'the read of an earlier table ends last: where a later one answered since, its answer counts', short(ov.x));
  ok(/ — removed [^\n]*a-two\.md/.test(ovR.x[3]), 'CONTROL (each read by its own answers): the agent hears that a file is gone which is there', short(ovR.x.slice(3)));

  // ── what is cut off the end comes again, and a line of a changed file does not: the list stands behind it ──
  const behind = async (V) => {
    const cwd = await V.place('behind'), l = pages('p0', 36), S = V.dir('behind-slow', ...l), O = V.dir('behind-other', 'k-one.md'), settings = {}; V.group('Behind', cwd, S, O);
    const k = V.talk(cwd, ROUTES, settings); V.late.add(S); const x = [await k.start(), await k.prompt()]; await V.land(); fs.writeFileSync(path.join(O, 'k-two.md'), textOf(200, 3));
    settings['agents.injectPreamble'] = '规'.repeat(2600); x.push(await k.prompt(), await k.prompt(), await k.prompt()); return { x: x.slice(2), l };
  };
  const bh = await behind(W), bhR = await behind(await world('f6c-ahead', [['read.push(`- Context row', 'ch.push(`- Context row'], ["if (read.length) { lists = { from: ch.length, n: read.length }; ch.push(...read); bits.push('context rows told in full'); }", '']]));
  ok(bh.x[0].includes('k-two.md') && !allOf(bh.x[0], bh.l) && isUpdate(bh.x[1]) && allOf(bh.x[1], bh.l) && bh.x[1].includes('- Context row not told in full before — as read now:') && !/k-two|could not be read in time/.test(bh.x[1]) && none(bh.x[2]), 'a file added beside a list that is owed, in a turn with little room: the file is told, and the list comes whole with the next', short(bh.x));
  ok(!bhR.x.some((y) => y.includes('k-two.md')), 'CONTROL (the list first): the new file is what the cut takes, and it never comes', short(bhR.x));

  const across = async (V, rule = '') => {   // two groups in one update: the one with the list is the smaller, and the room is short by less than the list (`rule`: that group has new standing instructions too, and the room is short by some more than the list)
    const n = rule ? 'across-rule' : 'across', cwd = await V.place(n), l = pages('p2', 20), S = V.dir(`${n}-slow`, ...l), O = Array.from({ length: 12 }, (_, i) => V.dir(`${n}-other-${i}`, 'k-one.md')), settings = {}, g = V.group('Across list', cwd, S); V.group('Across files', cwd, ...O);
    const plain = V.talk(cwd), k = V.talk(cwd, ROUTES, settings); V.late.add(S); for (const c of [plain, k]) { await c.start(); await c.prompt(); } await V.land(); for (const d of O) fs.writeFileSync(path.join(d, 'k-two.md'), textOf(200, 3)); if (rule) V.tasks.update(g, { objective: rule });
    const full = await plain.prompt(), left = 9700 - B(full) + (rule ? B(full.slice(full.indexOf('- Context row not told in full'), full.indexOf('</vibespace-task-update>'))) + 100 : 0); settings['agents.injectPreamble'] = '规'.repeat(Math.max(1, Math.floor(left / 3))); const x = [await k.prompt(), await k.prompt(), await k.prompt()]; return { full, x, l, lines: O.map((d) => `${d}/k-two.md`) };
  };
  const ac = await across(W), acR = await across(await world('f6c-across', [['= changes.lists || { from: 0, n: 0 }', '= { from: 0, n: 0 }']])), every = (y, xs) => xs.every((p) => y.includes(p));
  ok(gateOf(allOf(ac.full, ac.l) && every(ac.full, ac.lines)) && every(ac.x[0], ac.lines) && !allOf(ac.x[0], ac.l) && isUpdate(ac.x[1]) && allOf(ac.x[1], ac.l) && none(ac.x[2]), 'two groups in one update that has no room for all of it, a list that was owed in the one and changed files in the other: every file is told, and the list comes whole with the next', { full: B(ac.full), x: ac.x.map(B), t: short(ac.x) });
  ok(gateOf(allOf(acR.full, acR.l) && every(acR.full, acR.lines)) && !every(acR.x.join('\n'), acR.lines), 'CONTROL (the list in its own group\'s part, the smaller group first): the cut takes lines of changed files, and they never come', { full: B(acR.full), x: acR.x.map(B), t: short(acR.x) });
  const NEWRULE = `from now on every note says who wrote it, ${'and when, '.repeat(12)}and why`, ar = await across(W, NEWRULE), arR = await across(await world('f6c-section', [['= changes.lists || { from: 0, n: 0 }', '= { from: 0, n: 0 }'], ['      .sort((a, b) => a.size - b.size);', '      .sort((a, b) => Number(!!a.changes.landed) - Number(!!b.changes.landed) || a.size - b.size);']]), NEWRULE);
  ok(gateOf(allOf(ar.full, ar.l) && every(ar.full, ar.lines) && ar.full.includes(NEWRULE)) && ar.x[0].includes(NEWRULE) && !allOf(ar.x[0], ar.l) && isUpdate(ar.x[1]) && allOf(ar.x[1], ar.l) && none(ar.x[2]), 'new standing instructions in the group whose list was owed, and room for less than the rest: the instructions are told, and the list alone waits for the next turn', { full: B(ar.full), x: ar.x.map(B), t: short(ar.x) });
  ok(gateOf(arR.full.includes(NEWRULE)) && !arR.x.some((y) => y.includes(NEWRULE)), 'CONTROL (that group\'s whole part behind the others): the cut takes the instructions, and they never come', { full: B(arR.full), x: arR.x.map(B), t: short(arR.x) });

  // ── a mount that closes and opens again within the four seconds that a read and a table are kept ──
  const reopened = async (V, name, { relative = false, closes = false } = {}) => {
    const cwd = await V.place(name), base = V.dir(`${name}-base`), S = V.dir(`${name}-base/notes`, ...NAMES), mount = relative ? base : S; V.group(`Door ${name}`, cwd, ...(relative ? [{ path: base, tell: 'note' }, 'notes'] : [S]));
    const k = V.talk(cwd), other = V.talk(cwd); V.late.add(S); const x = [await k.start(), await k.prompt()]; await V.fail(); V.late.delete(S);
    let open = closed(mount); try { x.push(await k.prompt()); } finally { open(); }
    if (closes) { await other.prompt(); open = closed(mount); try { x.push(await k.prompt({ keep: true })); } finally { open(); } } else x.push(await k.prompt({ keep: true }));
    x.push(await k.prompt(), await k.prompt()); return x;
  };
  const three3 = async (V, tag) => [await reopened(V, `${tag}-table`), await reopened(V, `${tag}-relative`, { relative: true }), await reopened(V, `${tag}-closes`, { closes: true })], keptOwed = (x, i) => { const at = i === 2 ? 4 : 3; return x[1].includes(LATE) && isUpdate(x[at]) && allOf(x[at], NAMES) && x.slice(2).every((y, j) => j + 2 === at || none(y)); }, goneFor = (x) => x[1].includes(LATE) && !x.slice(2).some((y) => allOf(y, NAMES));
  const rp = await three3(W, 'reopen'), rpR = await three3(await world('f6c-reopen', [["return its.length ? its.some((it) => it.x.kind !== 'missing' && TC.chosenTell(it.row, it.x.kind) !== 'note') : lost;", 'return false;']]), 'reopen');
  ok(rp.every(keptOwed), 'a list that is owed, and its mount closes: open again a moment later while the read of a moment ago says otherwise, or a relative row under it, or read in between and closed once more: quiet, and the whole list in the first turn that finds it open', rp.map(short));
  ok(rpR.every(goneFor), 'CONTROLS (a debt ended by a row that gives no answer): the list is never told whole', rpR.map(short));
  const rcR = await reopened(await world('f6c-recloses', [['!(h.on || []).some((p) => DOOR.blocked(p)) && ', ''], ['if (read((its[0] && its[0].x.abs) || p) && !its.some(out)) return false;', 'if (read((its[0] && its[0].x.abs) || p)) return false;']]), 'reclose', { closes: true });
  ok(goneFor(rcR), 'CONTROL (a read of a moment ago is enough, closed or not): the same', short(rcR));

  // ── a relative row whose folder's mount closes; a storage whose answer is out; a row that a parent gives its child ──
  const relative = async (V) => {
    const cwd = await V.place('rel'), base = V.dir('rel-base'), S = V.dir('rel-base/notes', ...NAMES), k = (V.group('Relative', cwd, { path: base, tell: 'note' }, 'notes'), V.talk(cwd)); V.late.add(S); const x = [await k.start(), await k.prompt()], open = closed(base);
    try { await V.land(); x.push(await k.prompt(), await k.prompt()); } finally { open(); } x.push(await k.prompt(), await k.prompt()); return { x, S };
  };
  const re = await relative(W), reR = await relative(await world('f6c-row', [["return k && !(old && k === 'missing') ? k : (dark.add(a), 'reading'); }, none", "return 'blocked'; }, none"], ['const owed = [...lateIn(held)], out', 'const owed = [...lateIn(held)].filter((p) => this._res(this._groupOf(tOrId)).some((y) => y.abs === p)), out']]));
  ok(row(re.x[1], re.S).includes(LATE) && none(re.x[2]) && none(re.x[3]) && isUpdate(re.x[4]) && allOf(re.x[4], NAMES) && none(re.x[5]), 'a relative row whose list is owed, and the mount above it closes: quiet meanwhile, and the whole list once it is read', short(re.x.slice(1)));
  const reA = await relative(await world('f6c-above', [["if (kind === 'add' && landed.some(", 'if (false && landed.some(']]));
  ok(isUpdate(reA.x[4]) && reA.x[4].split('leaf-00.md').length === 3, 'CONTROL (each row by itself): the row above it, told by its words alone, calls the same files new', short(reA.x.slice(4)));
  ok(!reR.x.slice(2).some((y) => allOf(y, NAMES)), 'CONTROL (asked through the table, and the row resolved as if nobody had ever read what it stands over): the debt is gone with the row\'s folder, and the list is never told whole', short(reR.x.slice(2)));
  const SP = require('../src/storage-path.js');
  const factOut = async (V) => {
    const cwd = await V.place('out'), S = V.dir('out-slow', ...NAMES), k = (V.group('Answer out', cwd, S), V.talk(cwd)); V.late.add(S); const x = [await k.start(), await k.prompt()]; await V.fail();
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); x.push(await k.prompt()); await V.land(); x.push(await k.prompt(), await k.prompt()); } finally { SP.setRoots([]); } return { x, S };
  };
  const fo = await factOut(W), foR = await factOut(await world('f6c-out', [["it.x.kind !== 'missing' && TC.chosenTell(it.row, it.x.kind) !== 'note') : lost", "it.x.kind === 'dir') : lost"]]));
  ok(row(fo.x[1], fo.S).includes(LATE) && none(fo.x[2]) && isUpdate(fo.x[3]) && allOf(fo.x[3], NAMES) && none(fo.x[4]), 'a storage whose own answer is still out: nothing was read, so the list stays owed, and comes whole', short(fo.x.slice(1)));
  ok(!none(foR.x[2]) && !foR.x.slice(2).some((y) => allOf(y, NAMES)), 'CONTROL (owed only while the row is a folder): the debt ends with a row that could not be asked', short(foR.x.slice(2)));
  const oldFact = (V) => {   // the main thread's own listing of a storage folder is as old as the fact it is taken from
    const T = V.tasks, S = V.at('old-fact'), facts = T._facts, w = (n) => ({ files: [{ path: n, size: 1, mtime: 1 }], over: false });
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); T._facts = { get: () => ({ ok: true, result: w('old.md').files }), askedAt: () => 5 }; T._walk(S, { fresh: true }); T._adoptWalk(S, w('new.md'), 10); return T._walkCache.get(S).w.files[0].path; } finally { T._facts = facts; SP.setRoots([]); }
  };
  ok(oldFact(W) === 'new.md' && oldFact(await world('f6c-fact', [['this._walkCache.set(dir, { w, read: this._lastReadFrom, at });', 'this._walkCache.set(dir, { w, at });']])) === 'old.md', 'a listing taken just now from an old fact of a storage gives way to what a turn read since; CONTROL (as new as the moment it was taken): it stands before it');
  const family = async (V) => {
    const cwd = await V.place('family'), S = V.dir('family-slow', ...NAMES), g = V.group('Parent', cwd, { path: S, tell: 'names', children: true }), c = V.group('Child', cwd); V.tasks.update(c, { parents: [g] });
    const k = V.talk(cwd); V.late.add(S); const x = [await k.start(), await k.prompt()]; await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, S, g, c };
  };
  const fa = await family(W), faR = await family(await world('f6c-family', [[' && !(it.row.fromParent && own && own.has(it.from.id))', '']]));
  ok(whole(fa.x[1], fa.g, fa.c) && row(fa.x[1], fa.S).includes(LATE) && isUpdate(fa.x[2]) && allOf(fa.x[2], NAMES) && none(fa.x[3]), 'a conversation in a group and in its child, and a late row that the one gives the other: told once at first, and its list once', short(fa.x.slice(1)));
  ok(isUpdate(faR.x[2]) && NAMES.every((n) => faR.x[2].split(n).length === 3), 'CONTROL (owed to each of them): the same list twice in one message', short(faR.x.slice(2, 3)));

  // ── four places of the cure that no leg above would have missed ──
  const undigested = loadPatched('src/agent-routes.js', [['return l.late && SEEN.isSigDigest(held) ? { ...l, sig: held, whole: all(l.whole) } : { ...l, sig: owes(l.sig, l), whole: all(owes(l.whole, l)) };', 'return { ...l, sig: owes(l.sig, l), whole: owes(l.whole, l) };']]), r3 = await restarted(false, undigested);
  ok(none(r3[1]) && !none(r3[2]) && r3[2].includes('d-one.md'), 'CONTROL (a mark that a restart gave back, compared folder by folder): files the conversation has had all along are told as new', short(r3));
  const steps = async (V, name, edit) => {
    const cwd = await V.place(name), l = pages('p0', 50), L = V.dir(`${name}-long`, ...l), g = V.group(`Steps ${name}`, cwd, L), k = V.talk(cwd), x = []; V.late.add(L); x.push(await k.start(), await k.prompt()); if (edit) reword(V, g, L, 'first of all'); await V.land(); x.push(await k.prompt(), await k.prompt());
    return { whole: whole(x[2], g), all: allOf(x[2], l), said: !edit || x[2].includes('first of all'), quiet: none(x[3]) };
  };
  const NoStep = await world('f6c-step', [['if (plan.rows.some((r) => r.level !== r.chosen)) return null;', ''], ['if (plan.rows.some((r) => r.level !== r.chosen && r.x && owed.includes(nameOf(r)))) return null;', '']]);
  const st = [await steps(W, 'step', false), await steps(W, 'step-edited', true)], stR = [await steps(NoStep, 'step', false), await steps(NoStep, 'step-edited', true)];
  ok(st.every((y) => y.whole && y.all && y.said && y.quiet), 'a list that is owed and has no room in an update, its row as it was or edited in that turn: the group whole, and every name of it', st);
  ok(stR.every((y) => !y.whole && !y.all && y.quiet), 'CONTROLS (told in the update all the same): the row steps down, and its list never comes', stR);
  const inOrder = async (V) => {   // the debt stands between two folders in the mark, and behind them where it is kept
    const cwd = await V.place('order'), a = V.dir('order-a', 'a-one.md'), S = V.dir('order-slow', ...NAMES), c = V.dir('order-c', 'c-two.md'), g = V.group('In order', cwd, a, S, c), k = V.talk(cwd, ROUTES, { 'agents.contextUpdateDiffs': false }); V.late.add(S);
    const x = [await k.start(), await k.prompt()], open = closed(S); try { await V.land(); x.push(await k.prompt()); } finally { open(); } x.push(await k.prompt(), await k.prompt()); return { x, told: x.map((y) => V.whole(y, g)) };
  };
  const io = await inOrder(W), ioR = await inOrder(await world('f6c-order', [['b.every((e) => a.has(e)) ? held : sig; };', 'b.every((e) => a.has(e)) ? sig : sig; };']]));
  ok(io.told[1] && none(io.x[2]) && io.told[3] && allOf(io.x[3], NAMES) && none(io.x[4]), 'updates switched off, and a debt that is kept while a mount is closed: the same mark in another order is no change', short(io.x.slice(1)));
  ok(ioR.told[2], 'CONTROL (compared as text): the whole group again, with nothing new in it', short(ioR.x.slice(2, 3)));
  const inside = async (V) => {   // a file told beside the folder it lies in; it changes, and only its own read lands
    const cwd = await V.place('inside'), D = V.dir('inside-folder', 'x-one.md', 'y-one.md'), F = path.join(D, 'x-one.md'), g = V.group('Inside', cwd, { path: F, tell: 'names' }, D), k = V.talk(cwd), x = [await k.start()];
    V.late.add(D); fs.writeFileSync(F, textOf(900, 5)); x.push(await k.prompt(), await k.prompt(), await k.prompt()); await V.land(); x.push(await k.prompt()); return { x, g };
  };
  const ins = await inside(W), insR = await inside(await world('f6c-inside', [['.map((e) => seen.get(keyOf(e)) || e)', '']]));
  ok(whole(ins.x[0], ins.g) && none(ins.x[1]) && isUpdate(ins.x[2]) && /updated [^\n]*x-one\.md/.test(ins.x[2]) && !ins.x[2].includes('y-one') && none(ins.x[3]) && none(ins.x[4]), 'a file told beside its folder, changed while the folder is late: what its own read says of it is so for both rows', short(ins.x.slice(1)));
  ok(none(insR.x[2]), 'CONTROL (each row by its own answer): the folder\'s older word of it hides the change', short(insR.x.slice(2)));

  // ── a table with no room left: a late row says that it is late, and nothing of a budget ──
  {
    const plan = async (X, n, isLate) => { const T = X.tasks, S = X.dir(`${n}-slow`, ...NAMES), g = X.group('Tight', await X.place(n), S); await T.readSignatures([T.get(g)], { boundMs: 1000 }); return T.inTurn(() => { T.signatureFact(T.get(g)); return row(T._ctxPlan(T.get(g), 40, { late: isLate ? new Set([S]) : null }).lines.join('\n'), S); }); };
    const t1 = await plan(W, 'tight', true), t2 = await plan(W, 'tight-read', false), t3 = await plan(await world('f6c-tight', [['late: this._isLate(it.row, it.x, late) };', 'late: false };']]), 'tight', true), OVER = 'over the injection budget';
    ok(t1.includes(LATE) && !t1.includes(OVER) && t2.includes(OVER) && !t2.includes(LATE), 'a table with no room left: the late row says that its files could not be read, not that they had no room', { late: t1, read: t2 });
    ok(t3.includes(LATE) && t3.includes(OVER), 'CONTROL (planned like any other): it says both, and the second is not so', t3);
  }

  // ════════ §6e WHAT A TURN ASKS OF A DISK, AND WHAT THIS MACHINE MAY NOT READ (主开发 r18331) ════════
  // What a row is, a relative row's bases, a file's size and the contents that some rows are told with were read by the main thread, at every prompt: one folder that hangs held the
  // whole server. Now one call a row, beside it, reads them all, and the text is made of what they answered.
  console.log('§6e what a row is and the contents it is told with are read beside the main thread too; a folder that may not be read says so');
  const kinds = async (V) => {
    const cwd = await V.place('kinds'), far = await V.place('kinds-far'), base = V.dir('kinds-base'), R = V.dir('kinds-base/notes', 'r-one.md'), N = V.dir('kinds-names', 'n-one.md'), I = V.dir('kinds-index', KEY_DOC, 'i-two.md'), A = V.dir('kinds-all', 't-one.md', 't-two.md'), X = V.dir('kinds-shared', 'x-one.md'), P = V.dir('kinds-parent', 'p-one.md');
    const F = path.join(V.dir('kinds-files', 'brief.md', 'size.md'), 'brief.md'), shared = V.group('Kinds shared', far, { path: X, tell: 'names', share: 'ro' }), parent = V.group('Kinds parent', far, { path: P, tell: 'names', children: true });
    fs.writeFileSync(path.join(I, KEY_DOC), 'the words of the key file'); fs.writeFileSync(path.join(A, 't-two.md'), 'the words of the second'); fs.writeFileSync(F, 'the words of the brief');
    const g = V.group('Kinds', cwd, { path: base, tell: 'note' }, 'notes', N, { path: I, tell: 'index' }, { path: A, tell: 'contents' }, { path: F, tell: 'contents' }, { path: path.join(path.dirname(F), 'size.md'), tell: 'names' }, V.at('kinds-gone'), { ref: shared }); V.tasks.update(g, { parents: [parent] });
    const k = V.talk(cwd); V.asked.length = 0; const x = [await k.start(), await k.prompt()]; let asks = V.asked.splice(0);
    for (const d of [R, N, X, P]) fs.writeFileSync(path.join(d, 'z-new.md'), textOf(200, 3)); V.asked.length = 0; x.push(await k.prompt()); asks.push(...V.asked);
    fs.writeFileSync(path.join(I, KEY_DOC), 'other words of the key file'); V.asked.length = 0; x.push(await k.prompt(), await k.prompt()); asks.push(...V.asked);
    const y = [await V.talk(cwd).start()], reader = V.tasks._mirrorFs; try { V.tasks._mirrorFs = () => null; y.push(await V.talk(cwd).start()); } finally { V.tasks._mirrorFs = reader; } return { x, y, g, asks: [...new Set(asks.map((l) => l.replace(V.root, '…')))], dirs: [R, N, X, P] };
  };
  const E = await world('f6e'), kd = await kinds(E), SAID = ['the words of the key file', 'the words of the second', 'the words of the brief'], ON_LOOP = [['this._turnIs(this._sigReader() ? new Map() : null, fn)', 'this._turnIs(null, fn)'], ['_beside() { return !!this._sigReader(); }', '_beside() { return false; }']], Off = await world('f6e-off', ON_LOOP);
  ok(E.whole(kd.x[0], kd.g) && ['r-one.md', 'n-one.md', 'i-two.md', 'x-one.md', 'p-one.md', 'size.md', ...SAID].every((w) => kd.x[0].includes(w)) && kd.x[0].includes('kinds-gone — (no note yet) — not there now') && none(kd.x[1]) && isUpdate(kd.x[2]) && kd.dirs.every((d) => kd.x[2].includes(`${d}/z-new.md`)) && E.whole(kd.x[3], kd.g) && kd.x[3].includes('other words of the key file') && none(kd.x[4]),
    'a table with every kind of row (relative, by names, with its key files, whole, one file, one that is gone, a shared one, a parent\'s): told, quiet, its new files as changes, its key file\'s new words', short(kd.x));
  ok(kd.asks.length === 0, '…and in none of those turns does the main thread ask a disk for anything under the folders of the rows', kd.asks);
  ok(kd.y[0].length > 0 && kd.y[0] === kd.y[1], '…and the text is the one that the main thread\'s own reading gives, byte for byte', kd.y.map((y) => B(y)));
  const kO = await kinds(Off); ok(kO.x[0].includes('n-one.md') && ['statSync', 'openSync'].every((f) => kO.asks.some((l) => l.startsWith(f))), 'CONTROL (a hook\'s call that is no turn): the main thread asks what the rows are, and for their words', kO.asks.slice(0, 3));

  const aged = async (V) => {   // a read of three and a half seconds ago, before a turn that may wait a second for another group's
    const T = V.tasks, cwd = await V.place('aged'), g = V.group('Aged', cwd, V.dir('aged-notes', 'a-one.md')); await V.talk(cwd).start(); for (const c of [T._sigCache, T._rowsWere]) for (const h of c.values()) h.at -= 3500;
    const now = T.readSignatures([g], { boundMs: 1 }), waits = T.readSignatures([g], { boundMs: 1000 }); await waits; return [now === null, waits !== null];
  };
  const ad = await aged(E), adR = await aged(await world('f6e-aged', [['Date.now() - h.at < 4000 - margin;', 'true;']]));
  ok(ad.join() === 'true,true', 'a read that will be too old behind the wait of its turn is made anew with the others; one that stays fresh until then is not', ad);
  ok(adR.join() === 'true,false', 'CONTROL (fresh as it is asked): it is not, so the turn would find it too old and go without its group', adR);

  const unknown = async (V, by, routesMod = ROUTES) => {   // nobody ever read the row: `by` = the folder itself, or a relative row whose base it is
    const cwd = await V.place(`unknown-${by}`), base = V.dir(`unknown-${by}-base`), S = V.dir(`unknown-${by}-base/notes`, ...NAMES), O = V.dir(`unknown-${by}-read`, 'o-one.md'), F = by === 'base' ? base : S, g = V.group(`Unknown ${by}`, cwd, ...(by === 'base' ? [{ path: base, tell: 'note' }, { path: 'notes', tell: 'names', note: 'the minutes' }] : [{ path: S, tell: 'names', note: 'the minutes' }]), O), k = V.talk(cwd, routesMod);
    V.late.add(F); V.asked.length = 0; const x = [await k.start(), await k.prompt(), await k.prompt()]; await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, g, asks: V.asked.length, at: by === 'base' ? 'notes' : S };
  };
  for (const by of ['folder', 'base']) {
    const u = await unknown(E, by), uR = await unknown(await world(`f6e-un-${by}`, by === 'base' ? [['late.add(j.name); whole.push(owed);', 'late.add(j.name); if (j.abs) whole.push(owed);'], ['!byWords(it)).map(nameOf);', '!byWords(it) && it.x.abs).map(nameOf);']] : [[' || it.x.no || it.x.unread) jobs.push(', ' || it.x.no) jobs.push(']]), by, by === 'base' ? ROUTES : NoShut);
    ok(none(u.x[0]) && waitsLine(u.x[0]).length === 1 && E.whole(u.x[1], u.g) && u.x[1].includes('o-one.md') && u.x[1].includes(`- ${u.at} — the minutes — it${LATE}it, once read`) && none(u.x[2]) && isUpdate(u.x[3]) && allOf(u.x[3], NAMES) && none(u.x[4]) && !u.asks,
      by === 'base' ? 'a relative row over a folder that nobody read yet: told at the second turn by the words of the table, and its whole list once that folder and its own answered' : 'a folder that nobody read yet, slow from the first: the second turn tells its path, its note and that it is to come, beside the other row\'s list; the whole list follows, and the main thread asks nothing', { asks: u.asks, x: short(u.x) });
    ok(!uR.x.slice(1).some((y) => isUpdate(y) && allOf(y, NAMES)), 'CONTROL (it owes no list): its files are told as new ones, eight of them by name', short(uR.x.slice(1)));
  }

  // ── not allowed ──
  const masked = short, quietOf = (x) => !/ — (?:new|updated|removed) |; (?:new|removed) /.test(x), TURNED = `- Context row that the machine "${HOST}" reads differently now`, AGAIN = `${TURNED} — as read now:`, BY_WORDS = `${TURNED} — as told now:`;
  const refused = async (V, name, call, code = 'EACCES', tell = 'names') => {   // the row as the person wrote it: under ~
    const cwd = await V.place(name), S = V.dir(`${name}-shut`, ...NAMES), g = V.group(`Refused ${name}`, cwd, { path: `~/${name}-shut`, tell }), k = V.talk(cwd), at = `${call} ${S}`; V.tasks._home = V.root;
    V.faults.set(at, code); V.asked.length = 0; const x = [await k.start(), await k.prompt()]; V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); V.faults.set(at, code); x.push(await k.prompt(), await k.prompt()); V.faults.delete(at);
    return { x, g, asks: V.asked.length, no: `- ~/${name}-shut — (no note yet) — the machine "${HOST}" may not read it (permission denied)` };
  };
  for (const [name, call, code] of [['no-list', 'readdirSync', 'EACCES'], ['no-stat', 'statSync', 'EPERM']]) {
    const f = await refused(E, name, call, code), l = (x) => x.split('\n').map((y) => y.trim());
    ok(E.whole(f.x[0], f.g) && l(f.x[0]).includes(f.no) && none(f.x[1]) && isUpdate(f.x[2]) && l(f.x[2]).includes(AGAIN) && allOf(f.x[2], NAMES) && quietOf(f.x[2]) && none(f.x[3]) && isUpdate(f.x[4]) && l(f.x[4]).includes(f.no) && quietOf(f.x[4]) && !f.x[4].includes('leaf-') && none(f.x[5]) && !f.asks,
      `a folder that this machine may not read (${call}, ${code}): its row says so, with the machine's name and the path as the table has it, once; it is told again when that changes, in either way, and no file of it as new or removed`, { asks: f.asks, x: masked(f.x) });
  }
  const NoMark = [['if (fact.no) return { parts: [NO_MARK + at], w: null };', 'if (fact.no) return { parts: [], w: null };']], NoTurn = [['.filter((p) => !no[0].has(p) || !no[1].has(p));', '.filter(() => false);']];
  const n0 = await refused(await world('f6e-no-mark', NoMark), 'no-list', 'readdirSync'), n9 = await refused(await world('f6e-no-turn', NoTurn), 'no-list', 'readdirSync');
  ok(!allOf(n0.x[2], NAMES) && !quietOf(n0.x[2]) && !quietOf(n9.x[2]), 'CONTROLS (nothing held of a refusal; the change of it not looked for): its files come as new ones when it opens, eight of them by name', { mark: masked(n0.x.slice(2)), turn: masked(n9.x.slice(2)) });
  const partly = async (V, name, own = false) => {   // a folder below, or (`own`) one file that lies in it
    const cwd = await V.place(name), S = V.dir(`${name}-top`, ...NAMES), D = V.dir(`${name}-top/sub`, 'deep-one.md', 'deep-two.md'), g = V.group(`Partly ${name}`, cwd, S), k = V.talk(cwd), at = own ? `statSync ${path.join(S, NAMES[0])}` : `readdirSync ${D}`; V.faults.set(at, 'EACCES');
    const x = [await k.start(), await k.prompt()]; fs.writeFileSync(path.join(S, 'plain.md'), textOf(200, 3)); x.push(await k.prompt()); V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); V.faults.set(at, 'EACCES'); x.push(await k.prompt(), await k.prompt()); V.faults.delete(at);
    return { x, g, S, all: [...NAMES, 'deep-one.md', 'deep-two.md', 'plain.md'], shut: own ? [NAMES[0]] : ['deep-one.md', 'deep-two.md'], part: ` — the machine "${HOST}" could not read a part of it (${own ? 'its own files' : 'sub'}) — ` };
  };
  for (const own of [false, true]) {
    const y = await partly(E, own ? 'one-file' : 'below', own), rest = y.all.filter((n) => !y.shut.includes(n)), told0 = rest.filter((n) => n !== 'plain.md');
    ok(E.whole(y.x[0], y.g) && row(y.x[0], y.S).includes(y.part) && allOf(y.x[0], told0) && !y.shut.some((n) => y.x[0].includes(n)) && none(y.x[1]) && isUpdate(y.x[2]) && y.x[2].includes('plain.md') && !y.x[2].includes(y.part) && isUpdate(y.x[3]) && allOf(y.x[3], y.all) && !y.x[3].includes(y.part) && quietOf(y.x[3]) && none(y.x[4]) && isUpdate(y.x[5]) && row(y.x[5], y.S).includes(y.part) && allOf(y.x[5], rest) && quietOf(y.x[5]) && !y.shut.some((n) => y.x[5].includes(n)) && none(y.x[6]),
      own ? 'a folder with one file that may not be looked at: the same' : 'a folder with a part that may not be read: its row says which, the rest is listed, a new file of the rest is news as ever; the part opens and closes again: the row anew, and none of its files as new or removed', masked(y.x));
  }
  const pt = await partly(await world('f6e-part-turn', NoTurn), 'below'), pm = await partly(await world('f6e-part-mark', [[', ...(w.shut || []).map((rel) => `${NO_MARK}${at}/${sigEsc(rel)}`)], w };', '], w };']]), 'below');
  ok([pt, pm].every((y) => / — new [^\n]*deep-one\.md/.test(y.x[3]) && / — removed [^\n]*deep-one\.md/.test(y.x[5])), 'CONTROLS (the change not looked for; nothing held of it): the agent hears of new files as the part opens, and that they were removed as it closes', { turn: masked(pt.x.slice(3)), mark: masked(pm.x.slice(3)) });

  const onlyWords = async (V) => { const f = await refused(V, 'no-words', 'statSync', 'EACCES', 'note'), l = (x) => x.split('\n').map((y) => y.trim()), plain = `- ${V.at('no-words-shut')}/ — (no note yet)`; return { f, ok: l(f.x[0]).includes(f.no) && none(f.x[1]) && isUpdate(f.x[2]) && l(f.x[2]).includes(BY_WORDS) && l(f.x[2]).includes(plain) && none(f.x[3]) && isUpdate(f.x[4]) && l(f.x[4]).includes(f.no) && none(f.x[5]) && f.x.every((x) => !x.includes('leaf-')) && !f.asks }; };
  const ow = await onlyWords(E), owR = await onlyWords(await world('f6e-no-words', [[") === 'note' && !no) continue;", ") === 'note') continue;"]]));
  ok(ow.ok && !owR.ok && owR.f.x.slice(1).every(none), 'a row that is told by its words alone, and may not be looked at: said, and told again as that changes, in either way; CONTROL (no mark holds it): the change is never told', { x: masked(ow.f.x), red: masked(owR.f.x.slice(1)) });
  const unopened = async (V, name, tell) => {   // two files whose words are told, and one of them may not be opened
    const cwd = await V.place(name), S = V.dir(`${name}-top`, KEY_DOC, 'CLAUDE.md'), g = V.group(`Unopened ${name}`, cwd, { path: S, tell }), k = V.talk(cwd), at = `openSync ${path.join(S, 'CLAUDE.md')}`, say = (n, w) => fs.writeFileSync(path.join(S, n), w); say(KEY_DOC, 'the words that may be read'); say('CLAUDE.md', 'the words that may not');
    V.faults.set(at, 'EACCES'); const x = [await k.start(), await k.prompt()]; V.faults.delete(at); x.push(await k.prompt(), await k.prompt());
    for (const f of [at, at.replace('openSync', 'accessSync')]) V.faults.set(f, 'EACCES'); x.push(await k.prompt(), await k.prompt(), await V.talk(cwd).start()); V.faults.clear();   // (the file itself is as it was: a permission moves neither its size nor its time)
    return { x, g, S, part: ` — the machine "${HOST}" could not read a part of it (CLAUDE.md) — ` };
  };
  const NoWord = await world('f6e-unopened', null, [['if (no || FAULTY.has(e && e.code)) {', 'if (false) {']]), NoAsk = await world('f6e-unasked', null, [['try { fs.accessSync(p, fs.constants.R_OK); t = {', 'try { t = {']]);
  for (const tell of ['index', 'contents']) {
    const u = await unopened(E, `unopened-${tell}`, tell), uR = await unopened(NoWord, `unopened-${tell}`, tell), uK = await unopened(NoAsk, `unopened-${tell}`, tell), said = (x) => x.includes('the words that may be read'), shutNow = (x, S) => row(x, S).includes(u.part) && said(x) && !x.includes('the words that may not');
    ok(E.whole(u.x[0], u.g) && row(u.x[0], u.S).includes(u.part) && said(u.x[0]) && /^\s*CLAUDE\.md — may not be read \(permission denied\)$/m.test(u.x[0]) && !u.x[0].includes('[over the injection budget') && none(u.x[1]) && !none(u.x[2]) && said(u.x[2]) && u.x[2].includes('the words that may not') && !u.x[2].includes(u.part) && none(u.x[3]), `a file whose words are told (${tell}) and that may not be opened: its row names it, the other's words stand, and it is told again once it opens`, masked(u.x));
    ok(uR.x[0].includes('[over the injection budget') && !said(uR.x[0]) && none(uR.x[2]), `CONTROL (${tell}; taken for a text that is not there): the row steps down for want of room, and its opening is never told`, masked(uR.x));
    ok(!none(u.x[4]) && shutNow(u.x[4], u.S) && none(u.x[5]) && E.whole(u.x[6], u.g) && shutNow(u.x[6], u.S), `…and once it may not be opened any more it is told so (${tell}), and a conversation that begins then has none of its words`, masked(u.x.slice(4)));
    ok(none(uK.x[4]) && uK.x[6].includes('the words that may not'), `CONTROL (${tell}; as it was by its size and its time): nothing is told, and a new conversation is given its words out of what the hub kept`, masked(uK.x.slice(4)));
  }

  const slowNo = async (V) => {   // refused at the last answer, and slow by now: a conversation that begins there
    const cwd = await V.place('slow-no'), S = V.dir('slow-no-shut', ...NAMES), g = V.group('Slow no', cwd, S), k = V.talk(cwd), n = V.talk(cwd), at = `readdirSync ${S}`; V.faults.set(at, 'EACCES'); await k.start(); V.late.add(S); const x = [await n.start(), await n.prompt()]; await V.land(); x.push(await n.prompt(), await n.prompt()); V.faults.delete(at); return { x, g };
  };
  const sl = await slowNo(E), slR = await slowNo(await world('f6e-slow-no', [['if (j.no) {', 'if (false) {']]));
  ok(none(sl.x[0]) && E.whole(sl.x[1], sl.g) && sl.x[1].includes('may not read it (permission denied)') && !sl.x[1].includes(LATE) && none(sl.x[2]) && none(sl.x[3]), 'a folder that might not be read when it was asked last, and does not answer now: its row says that, once', masked(sl.x));
  ok(!none(slR.x[2]), 'CONTROL (its list held as owed beside that): the same is told twice', masked(slR.x.slice(1)));

  const digest = async (V, routesMod = ROUTES, forever = false) => {   // …and the hub was started again since, so that nothing is known of that folder: told by its words alone, it holds no turn back, and the mark that came back says more than this turn can
    const n = `digest${forever ? '-ever' : ''}`, cwd = await V.place(n), S = V.dir(`${n}-shut`, ...NAMES), O = V.dir(`${n}-read`, 'o-one.md'), g = V.group(`Digest ${n}`, cwd, { path: S, tell: 'note' }, O), k = V.talk(cwd, routesMod), at = `statSync ${S}`; V.faults.set(at, 'EACCES');
    const x = [await k.start(), await k.prompt()]; k.again(); V.tasks._rowsWere = null; V.tasks._sigGot = null; V.late.add(S); if (forever) fs.writeFileSync(path.join(O, 'o-two.md'), textOf(200, 3)); x.push(await k.prompt()); if (forever) await V.fail(); else await V.land(); x.push(await k.prompt(), await k.prompt()); await V.land(); V.faults.delete(at); return { x, g };
  };
  const dg = await digest(E), dgR = await digest(E, loadPatched('src/agent-routes.js', [['const open = !f.stale && mark == null', 'const open = false && mark == null']])), dgE = await digest(E, ROUTES, true);
  ok(dg.x[0].includes('may not read it (permission denied)') && dg.x.slice(1).every(none), 'a hub that started again, and that folder is slow at the first prompt: nothing is told, there and later', masked(dg.x));
  ok(E.whole(dgR.x[2], dgR.g), 'CONTROL (compared without what is not known): the whole group again, for a folder that is as it was', masked(dgR.x.slice(2)));
  ok(none(dgE.x[2]) && dgE.x[3].includes('o-two.md'), '…and one that never answers holds back what is new elsewhere for that one turn', masked(dgE.x.slice(2)));

  // ── how far a row asks: what one told by its words alone, or by its files' names, was answered says nothing of a refusal that lies further in ──
  const crossed = async (V, first) => {   // one folder that may not be listed, by names in one group and by its words in another: the read of `first` waits for another folder while the other's lands
    const n = `crossed-${first}`, one = await V.place(n), two = await V.place(`${n}-else`), S = V.dir(`${n}-shut`, ...NAMES), F = V.dir(`${n}-hung`, 'f-one.md'), g = V.group(`Crossed ${first}`, one, { path: S, tell: first }, F), k = V.talk(one), o = (V.group(`Crossed else ${first}`, two, { path: S, tell: first === 'note' ? 'names' : 'note' }), V.talk(two)), at = `readdirSync ${S}`;
    V.faults.set(at, 'EACCES'); V.late.add(F); const x = [await k.start()]; await tick(); const y = await o.start(); await V.land(); V.late.add(F).add(S); V.asked.length = 0; x.push(await k.prompt({ keep: true })); const asks = V.asked.length; await V.land(); x.push(await k.prompt()); V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); return { x, y, g, S, asks };
  };
  const NO = 'may not read it (permission denied)', cn = await crossed(E, 'names'), cw = await crossed(E, 'note'), cnR = await crossed(await world('f6e-lesser', [["no: stands('no'),", 'no: h.fact.no,']]), 'names'), cwR = await crossed(await world('f6e-deeper', [['no = (a) => refuses(known(a), deep.get(a)) || noStat(a);', 'no = (a) => !!(known(a) || {}).no || noStat(a);']]), 'note');
  ok(none(cn.x[0]) && E.whole(cn.x[1], cn.g) && cn.x[1].includes(NO) && !cn.y.includes(NO) && !cn.asks && none(cn.x[2]) && isUpdate(cn.x[3]) && allOf(cn.x[3], NAMES) && quietOf(cn.x[3]) && none(cn.x[4]), 'a folder that may not be listed, by its files\' names in one group and by its words in another, which asks later and hears of no refusal: the first still says so, asks nothing on the main thread, and has the list once it opens', { asks: cn.asks, x: masked(cn.x), y: masked([cn.y]) });
  ok(!cnR.x[1].includes(NO) && row(cnR.x[1], cnR.S).includes('no listing read yet'), 'CONTROL (the newest answer, whatever it was asked for): it counts as readable, and as one whose list nobody read yet', masked(cnR.x.slice(1, 2)));
  ok(none(cw.x[0]) && E.whole(cw.x[1], cw.g) && !cw.x[1].includes(NO) && cw.y.includes(NO) && cw.x.slice(2).every(none), '…and the other way round: the row told by its words says nothing of a refusal it did not ask for, and hears nothing as the folder opens', { x: masked(cw.x), y: masked([cw.y]) });
  ok(cwR.x[1].includes(NO), 'CONTROL (any refusal of the path): it says one that its mark does not hold', masked(cwR.x.slice(1, 2)));
  const twoDepths = async (V) => {   // the same within one read: a file by its words, and by its name as a relative row, which asks later
    const cwd = await V.place('depths'), base = V.dir('depths-base'), F = path.join(base, 'brief.md'), g = V.group('Two depths', cwd, { path: F, tell: 'contents' }, { path: base, tell: 'note' }, { path: 'brief.md', tell: 'names' }), k = V.talk(cwd), at = `openSync ${F}`; fs.writeFileSync(F, 'the words of that file');
    V.faults.set(at, 'EACCES'); const x = [await k.start(), await k.prompt()]; V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); return { x, g };
  };
  const td = await twoDepths(E), tdR = await twoDepths(await world('f6e-depths', [['no: fact.no || (was.fact.no && was.fact.kind === fact.kind), ', '']]));
  ok(E.whole(td.x[0], td.g) && td.x[0].includes(NO) && none(td.x[1]) && td.x[2].includes('the words of that file') && none(td.x[3]), 'a file that may not be opened, told by its words and, as a relative row, by its name: it says so, and its words come once it opens', masked(td.x));
  ok(none(tdR.x[2]), 'CONTROL (the later answer counts whole): its opening is never told', masked(tdR.x));

  const sharedToo = async (V) => {   // a file by its words here, and by its name in a group that shares it with this one
    const cwd = await V.place('shared-too'), far = await V.place('shared-too-far'), F = path.join(V.dir('shared-too-files', 'brief.md'), 'brief.md'), o = V.group('Shared too', far, { path: F, tell: 'names', share: 'ro' }), g = V.group('Shared to', cwd, { path: F, tell: 'contents' }, { ref: o }), k = V.talk(cwd), at = `openSync ${F}`;
    V.faults.set(at, 'EACCES'); V.tasks._resCache?.clear(); V.asked.length = 0; const x = [await k.start(), await k.prompt()], asks = V.asked.length; V.faults.delete(at); x.push(await k.prompt()); return { x, g, asks };
  };
  const NO_SIZE = 'size not read now', so = await sharedToo(E), soR = await sharedToo(await world('f6e-shared-too', [["if (fact.kind === 'file') this._forTurn('size'", "if (fact.kind === 'file' && !fact.no) this._forTurn('size'"]]));
  ok(E.whole(so.x[0], so.g) && so.x[0].includes(NO) && none(so.x[1]) && !none(so.x[2]) && so.asks === 0 && !so.x[0].includes(NO_SIZE) && soR.x[0].includes(NO_SIZE), 'a file that may not be opened, by its words here and by its name in a group that shares it: the one row says so, the other its size, and the main thread asks nothing; CONTROL (its size not kept): that row has none to tell', { asks: so.asks, x: masked([...so.x, soR.x[0]]) });

  // ── the change of a refusal is told by the row that sees it, and by no other ──
  const nested = async (V, name, rows, at) => {   // `at` opens and closes again
    const cwd = await V.place(name), T = V.dir(`${name}-top`, ...NAMES), D = V.dir(`${name}-top/sub`, 'deep-one.md', 'deep-two.md'), g = V.group(`Nested ${name}`, cwd, ...rows(T, D)), k = V.talk(cwd), f = [at(T, D)].flat(); for (const y of f) V.faults.set(y, 'EACCES');
    const x = [await k.start(), await k.prompt()]; V.faults.clear(); x.push(await k.prompt(), await k.prompt()); for (const y of f.flatMap((y) => [y, y.replace('openSync', 'accessSync')])) V.faults.set(y, 'EACCES'); x.push(await k.prompt(), await k.prompt()); V.faults.clear(); return { x, g, T, D };
  };
  const INNER = [(T, D) => [{ path: T, tell: 'names' }, { path: D, tell: 'names' }], (T, D) => `readdirSync ${D}`], WORDS = [(T, D) => [{ path: T, tell: 'names' }, { path: D, tell: 'note' }], INNER[1]], ONE = [(T) => [{ path: T, tell: 'names' }, { path: path.join(T, NAMES[0]), tell: 'contents' }], (T) => `openSync ${path.join(T, NAMES[0])}`];
  const ni = await nested(E, 'inner', ...INNER), niR = await nested(await world('f6e-inner', [["if (kind !== 'upd' && underTurned(ap, it.x.abs)) continue;", '']]), 'inner', ...INNER), nested1 = (y, at) => at.every((i) => isUpdate(y.x[i]) && quietOf(y.x[i])) && none(y.x[1]) && none(y.x[3]) && none(y.x[5]);
  ok(nested1(ni, [2, 4]) && ni.x[2].includes('deep-one.md') && row(ni.x[4], ni.D).includes(NO) && [2, 4].every((i) => !ni.x[i].includes('leaf-')), 'a folder and one inside it, both by names, and the inner one opens and closes: its own row says it, the outer one is not told again, and hears of no new or removed file', masked(ni.x));
  ok(/ — removed [^\n]*deep-one\.md/.test(niR.x[4]), 'CONTROL (what lies under it compared like any other file): the outer row says that they were removed', masked(niR.x.slice(4)));
  const nw = await nested(E, 'words', ...WORDS), nwR = await nested(await world('f6e-words-no', [['...at.filter((it) => it.x.no || opens || !sees.length)]', '...at]']]), 'words', ...WORDS);
  ok(nested1(nw, [2, 4]) && allOf(nw.x[2], ['deep-one.md', ...NAMES]) && row(nw.x[4], nw.T).includes('could not read a part of it (sub)') && !nw.x[4].includes(BY_WORDS) && nwR.x[4].includes(BY_WORDS), 'the same, and the inner one is told by its words alone: the row that lists it says it, the one that says no more than before is not told as it closes; CONTROL (every row at that path): it is told again, word for word', { x: masked(nw.x), red: masked(nwR.x.slice(4, 5)) });
  const LOOKED = [WORDS[0], (T, D) => [`statSync ${D}`, `readdirSync ${D}`]], nb = await nested(E, 'looked', ...LOOKED), nbR = await nested(await world('f6e-looked', [['it.x.no || opens || !sees.length', 'it.x.no || !sees.length']]), 'looked', ...LOOKED);
  ok(nested1(nb, [2, 4]) && row(nb.x[0], nb.D).includes(NO) && nb.x[2].includes(BY_WORDS) && row(nb.x[2], nb.D).endsWith('(no note yet)') && allOf(nb.x[2], ['deep-one.md', ...NAMES]) && row(nb.x[4], nb.D).includes(NO), '…and where it may not even be looked at, its own line said so too: as it opens that line is told anew beside the list of the folder over it', masked(nb.x));
  ok(!nbR.x[2].includes(BY_WORDS) && allOf(nbR.x[2], ['deep-one.md']), 'CONTROL (left to the folder over it): its line «may not read it» is never taken back', masked(nbR.x.slice(2, 3)));
  const swapped = async (V) => {   // a folder that may not be listed becomes a file of the same name, and a folder again
    const cwd = await V.place('swapped'), S = V.dir('swapped-top', ...NAMES), X = V.dir('swapped-top/turns', 'deep-one.md'), g = V.group('Swapped', cwd, { path: S, tell: 'names' }), k = V.talk(cwd); V.faults.set(`readdirSync ${X}`, 'EACCES'); const x = [await k.start(), await k.prompt()];
    fs.rmSync(X, { recursive: true }); fs.writeFileSync(X, 'a file by now'); x.push(await k.prompt(), await k.prompt()); fs.rmSync(X); V.dir('swapped-top/turns', 'deep-one.md'); x.push(await k.prompt(), await k.prompt()); V.faults.clear(); return { x, g, S };
  };
  const PART = 'could not read a part of it (turns)', sw = await swapped(E), swR = await swapped(await world('f6e-swapped', [['deep = files[side].has(sigEsc(p)) || (at.length && files[1 - side].has(sigEsc(p))) ? 2 : 1', 'deep = files[0].has(sigEsc(p)) || files[1].has(sigEsc(p)) ? 2 : 1']]));
  ok(row(sw.x[0], sw.S).includes(PART) && none(sw.x[1]) && isUpdate(sw.x[2]) && allOf(sw.x[2], [...NAMES, '- turns (']) && !sw.x[2].includes(PART) && none(sw.x[3]) && isUpdate(sw.x[4]) && allOf(sw.x[4], NAMES) && row(sw.x[4], sw.S).includes(PART) && !sw.x[4].includes('- turns (') && none(sw.x[5]), 'a folder that may not be listed becomes a file, and a folder again: the row over it is told anew each time', masked(sw.x));
  ok(![2, 4].some((i) => allOf(swR.x[i], NAMES)), 'CONTROL (a file on either side counts as a refused file): neither is told, and the mark moves', masked(swR.x.slice(2)));
  const no1 = await nested(E, 'one', ...ONE), noR = await nested(await world('f6e-one', [['deep = files[side].has(sigEsc(p)) || (at.length && files[1 - side].has(sigEsc(p))) ? 2 : 1', 'deep = 1'], ['...sees.filter((it) => it.x.abs.length === top)', '...sees']]), 'one', ...ONE);
  ok(!none(no1.x[2]) && !none(no1.x[4]) && [2, 4].every((i) => !no1.x[i].includes(NAMES[1])) && none(no1.x[1]) && none(no1.x[3]) && none(no1.x[5]), 'a file told by its words inside a folder told by names, which opens and closes: the folder\'s list is not told again for it', masked(no1.x));
  ok(noR.x[2].includes(NAMES[1]), 'CONTROL (every row over that path): the whole list again', masked(noR.x.slice(2, 3)));
  const cutOff = async (V) => {   // a row by its words turns in the update that brings a list that was owed, and there is room for one of the two
    const cwd = await V.place('cutoff'), l = pages('c0', 36), S = V.dir('cutoff-slow', ...l), N = V.dir('cutoff-shut', 'n-one.md'), settings = {}, g = V.group('Cut off', cwd, S, { path: N, tell: 'note' }), k = V.talk(cwd, ROUTES, settings), at = `statSync ${N}`; V.faults.set(at, 'EACCES'); V.late.add(S);
    const x = [await k.start(), await k.prompt()]; await V.land(); V.faults.delete(at); settings['agents.injectPreamble'] = '规'.repeat(2600); x.push(await k.prompt(), await k.prompt(), await k.prompt()); return { x, l, g };
  };
  const co = await cutOff(E), coR = await cutOff(await world('f6e-cutoff', [['ch.push(`- Context row${words.size', 'read.push(`- Context row${words.size'], ['read.push(`- Context row${came.size', 'read.unshift(`- Context row${came.size']]));
  ok(co.x[1].includes(NO) && co.x[2].includes(BY_WORDS) && !allOf(co.x[2], co.l) && allOf(co.x[3], co.l) && !co.x[3].includes(BY_WORDS) && none(co.x[4]), 'a row by its words that may be read again, beside a list that is owed, in a turn with little room: the row is told, and the list comes whole with the next', masked(co.x));
  ok(!coR.x.slice(2).some((y) => y.includes(BY_WORDS)), 'CONTROL (told behind the lists): the cut takes it, and it never comes', masked(coR.x.slice(2)));

  // ── what is no text at all, below a row whose files are told by their words: the row steps down as the main thread's reading makes it, and is not late for it ──
  const linked = async (V, fault = null) => {
    const cwd = await V.place('linked'), S = V.dir('linked-top', 'a-one.md', 'b-two.md'), T = V.dir('linked-else', 'far.md'), g = V.group('Linked', cwd, { path: S, tell: 'contents' }), k = V.talk(cwd), reader = V.tasks._mirrorFs; if (fault) V.faults.set(`openSync ${path.join(S, 'a-one.md')}`, fault); else fs.symlinkSync(T, path.join(S, 'a-link'));
    const x = [await k.start(), await k.prompt()]; let y = null; try { V.tasks._mirrorFs = () => null; y = await V.talk(cwd).start(); } finally { V.tasks._mirrorFs = reader; V.faults.clear(); } return { x, y, g, S };
  };
  const lk = await linked(E), lf = await linked(await world('f6e-fault'), 'EIO'), lkR = await linked(await world('f6e-linked', null, [['t = fs.statSync(p).isFile() ? OPS.textHead({ path: p, cap: textCap }).result : none; } catch (e) { t = none;', 't = OPS.textHead({ path: p, cap: textCap }).result; } catch (e) { t = none; if (!NOT_THERE.has(e.code)) throw e;']]));
  ok([lk, lf].every((l) => l.x[0].includes('b-two.md') && !l.x[0].includes(LATE) && none(l.x[1])) && lk.x[0] === lk.y, 'a link to a folder, or a file whose reading fails, below a row that is told with every word: the row steps down in the turn that reads it, and for the link byte for byte as on the main thread', short([lk.x[0], lk.y, lf.x[0]]));
  ok(none(lkR.x[0]) && row(lkR.x[1], lkR.S).includes(LATE), 'CONTROL (one text that cannot be read fails the whole row): it is late, at every read, for good', short(lkR.x));
  const twice = (shutCuts) => { const { runOp } = shutCuts ? loadPatched('src/safe-fs-worker.js', shutCuts) : require('../src/safe-fs-worker.js'), real = fs.statSync, S = E.dir('twice-shut', 'a.md', 'c.md'); E.dir('twice-shut/b', 'x.md'); const rd = fs.readdirSync, no = () => { throw Object.assign(new Error('EACCES: placed'), { code: 'EACCES' }); };
    fs.statSync = function (p, ...a) { return /twice-shut\/[ac]\.md$/.test(String(p)) ? no() : real.call(this, p, ...a); }; fs.readdirSync = function (p, ...a) { return /twice-shut\/b$/.test(String(p)) ? no() : rd.call(this, p, ...a); };
    try { return JSON.stringify(runOp('contextRow', { path: S, tells: [{ tell: 'names', keys: [] }] }).result.shut); } finally { fs.statSync = real; fs.readdirSync = rd; } };
  ok(twice() === '["","b"]' && twice([[' && !shut.includes(rel)) shut.push(rel);', ' && shut[shut.length - 1] !== rel) shut.push(rel);']]) === '["","b",""]', 'a folder whose files and one folder may not be looked at names each once; CONTROL (compared with the last one alone): its own files twice', twice());

  // ── one path, asked in two steps ──
  const TWO = [["(x.kind === 'dir' || x.kind === 'file')))) return;", "(x.kind === 'dir' || x.kind === 'file') && SP.storageRootOf(x.abs)))) return;"], ['.find((x) => x && x.told.has(j.w))', '.find((x) => x)']];
  const twoSteps = async (V) => {   // the same folder by its words alone, and then as a relative row, whose base has to answer first
    const cwd = await V.place('steps'), base = V.dir('steps-base', 'b-one.md'), S = V.dir('steps-base/notes', ...NAMES), g = V.group('Steps', cwd, { path: S, tell: 'note' }, base, 'notes'), k = V.talk(cwd); return { x: [await k.start(), await k.prompt()], g };
  };
  const ts = await twoSteps(E), tsR = await twoSteps(await world('f6e-steps', TWO)), listed = (x) => x.split('\n').some((l) => /^\s*- leaf-00\.md/.test(l));
  ok(E.whole(ts.x[0], ts.g) && listed(ts.x[0]) && !ts.x[0].includes('0 files below') && none(ts.x[1]), 'a folder that stands in the table twice, by its words and as a relative row with its files: the row with its files has them', short(ts.x));
  ok(!listed(tsR.x[0]) && tsR.x[0].includes(' — 0 files below'), 'CONTROL (known once it is asked what stands there): the row says that it is empty', short(tsR.x));
  const lastWord = async (V) => {   // a parent's own row, over which a relative one stands that the child is told: that table asks only what stands there, and its answer comes last
    const cwd = await V.place('word'), far = await V.place('word-far'), base = V.dir('word-base'), S = V.dir('word-base/notes', ...NAMES), P = V.group('Word parent', far, S, { path: path.basename(V.dir('word-base/notes/kept', 'w-one.md')), tell: 'names', children: true }), g = V.group('Word', cwd, { path: base, tell: 'note' }, 'notes'); V.tasks.update(g, { parents: [P] }); const k = V.talk(cwd);
    V.late.add(base).add(S); const x = [await k.start()]; V.late.delete(S); await V.land(base); await tick(); await V.land(S); V.late.add(base).add(S); x.push(await k.prompt({ keep: true })); await V.land(); x.push(await k.prompt()); return { x, g };   // (told by that read: the next one does not answer in time)
  };
  const lw = await lastWord(E), lwR = await lastWord(await world('f6e-word', [['...(was && was.full ? (full ?', '...(was && was.full && full ? (full ?']]));
  ok(none(lw.x[0]) && E.whole(lw.x[1], lw.g) && allOf(lw.x[1], NAMES) && none(lw.x[2]), '…and an answer that says only what stands there takes no list away, however late it comes', short(lw.x));
  ok(!allOf(lwR.x[1], NAMES), 'CONTROL (the last answer counts whole): the list is gone from the text', short(lwR.x));

  // ── a read that is out for long, and what another one saw since ──
  const newerTable = async (V) => {   // a child group's read hangs on another folder; its parent's row (the parent's own: the child tells nothing of it) was not there when that read began
    const cwd = await V.place('older'), X = V.at('older-row'), F = V.dir('older-hung', 'f-one.md'), P = V.group('Older parent', cwd, { path: X, tell: 'names' }, { path: V.dir('older-given', 'g-one.md'), tell: 'names', children: true }), c = V.group('Older child', cwd, F); V.tasks.update(c, { parents: [P] }); const k = V.talk(cwd);
    V.late.add(F); const x = [await k.start()]; await tick(); V.dir('older-row', 'x-new.md'); x.push(await k.prompt()); await V.fail(); await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, P, X };
  };
  const nt = await newerTable(E), ntR = await newerTable(await world('f6e-older', [['were.delete(abs); were.set(abs, {', "if (before.kind === 'missing') return; were.delete(abs); were.set(abs, {"]])), news = (x) => x.some((y) => / — new [^\n]*x-new\.md/.test(y));
  ok(E.whole(nt.x[0], nt.P) && row(nt.x[0], nt.X).endsWith(' — not there now') && news(nt.x), 'a folder that comes while a child group\'s read is still out: the file in it is told as new', short(nt.x));
  ok(!news(ntR.x), 'CONTROL (its first answer kept over a later one): nobody tells it, and the mark says told', short(ntR.x));
  const editedBack = async (V) => {   // a row is taken away while the read is out, that read ends, and the row is back
    const cwd = await V.place('edited'), F = V.dir('edited-slow', 'f-one.md'), A = V.dir('edited-row', 'a-one.md'), g = V.group('Edited', cwd, F, A), k = V.talk(cwd), ctx = V.tasks.get(g).ctx, x = [await k.start()];
    V.late.add(F); x.push(await k.prompt()); V.tasks.update(g, { ctx: ctx.filter((r) => r.path !== A) }); await V.land(); V.tasks.update(g, { ctx }); V.late.add(F); x.push(await k.prompt({ keep: true })); await V.land(); x.push(await k.prompt(), await k.prompt()); return { x, g };
  };
  const eb = await editedBack(E), ebR = await editedBack(await world('f6e-edited', [['if (this._sigKey(t) !== key) return;', '']]));
  ok(E.whole(eb.x[0], eb.g) && eb.x[0].includes('a-one.md') && eb.x.slice(1).every(none), 'a row that is gone from the table as its read ends, and is back at the next turn: nothing of it is told', short(eb.x));
  ok(/ — removed [^\n]*a-one\.md/.test(ebR.x.join('\n')), 'CONTROL (the read kept as the first table\'s answer): the agent hears that its file was removed', short(ebR.x));
  const dropped = async (V) => {   // a storage's answer that lands while a turn waits drops every table that is kept
    const T = V.tasks, cwd = await V.place('dropped'), a = V.group('Dropped read', cwd, V.dir('dropped-one', 'a-one.md')), b = V.group('Dropped asked', cwd, V.dir('dropped-two', 'b-one.md')); await V.talk(cwd).start(); T._sigCache.delete(T._sigKey(T.get(b)));
    const wait = T.readSignatures([a, b], { boundMs: 1 }); for (const c of [T._resCache, T._walkCache, T._sigCache]) c.clear(); await wait; V.asked.length = 0; const laid = T.inTurn(() => { T.keepOwed(a, null, ''); return T._res(T.get(a)).map((y) => y.kind).join(); }); return [V.asked.length, laid];
  };
  const dr = [await dropped(E), await dropped(Off)];
  ok(dr[0].join() === '0,dir,dir' && dr[1][0] > 0, 'a storage\'s answer that lands while a turn waits: the tables are laid over what was read, whatever was dropped, and the main thread asks nothing; CONTROL (no turn): it asks', dr);

  const added = async (V) => {   // a row is added while a turn waits: another group's shared one, which nobody asked of
    const T = V.tasks, cwd = await V.place('added'), far = await V.place('added-far'), a = V.group('Added to', cwd, V.dir('added-one', 'a-one.md')), b = V.group('Added', far, { path: V.dir('added-two', 'b-one.md'), tell: 'names', share: 'ro' });
    const wait = T.readSignatures([a], { boundMs: 1 }); T.update(a, { ctx: [...T.get(a).ctx, { ref: b }] }); T._resCache?.clear(); await wait; V.asked.length = 0; T.inTurn(() => T.keepOwed(a, null, '')); return V.asked.length;
  };
  const adds = [await added(E), await added(Off)];
  ok(adds[0] === 0 && adds[1] > 0, 'a table that is changed while its turn waits is laid from what is known, and the main thread asks nothing; CONTROL (no turn): it asks', adds);
  const joined = async (V) => {   // a conversation is put in a group while its turn waits for another's folder
    const cwd = await V.place('joined'), F = V.dir('joined-slow', 'f-one.md'), k = (V.group('Joined first', cwd, F), V.talk(cwd)); V.late.add(F); const p = k.start(), g = V.group('Joined later', cwd, V.dir('joined-two', 'b-one.md')); V.tasks._resCache.clear(); V.asked.length = 0; const x = [await p], asks = V.asked.length; await V.land(); x.push(await k.prompt()); return { x, g, asks, in: V.whole };
  };
  const jo = await joined(E), joR = await joined(Off);
  ok(jo.asks === 0 && waitsLine(jo.x[0]).length === 1 && waitsLine(jo.x[0])[0].includes(jo.g) && E.whole(jo.x[1], jo.g) && jo.x[1].includes('b-one.md'), 'a group that is given to a conversation while its turn waits: that turn asks nothing of its rows on the main thread and names it as still to come, and the next one tells it', { asks: jo.asks, x: short(jo.x) });
  ok(joR.asks > 0, 'CONTROL (no turn): the main thread asks what its rows are', joR.asks);
  const forOthers = async (V) => {   // a turn that knows nothing of the rows yet writes the store: a start's conversation joins its group there
    const T = V.tasks, cwd = await V.place('others'), S = V.dir('others-notes', 'a-one.md'), g = V.group('Others', cwd, { path: S, tags: ['notes'], tell: 'names' }), queue = T._queueMirror, md = [], page = () => T.list().find((v) => v.id === g).ctxRes.map((y) => y.kind).join(), out = { S, md }; page(); await tick(); out.before = page();   // (its first look has landed)
    T._queueMirror = (id, dir, text) => { if (id === g) md.push(text); }; try { T.inTurn(() => { out.own = T._res(T.get(g)).map((y) => y.kind).join(); out.page = page(); T.update(g, { objective: 'other words of the rule' }); out.still = T._res(T.get(g)).map((y) => y.kind).join(); }); } finally { T._queueMirror = queue; } return out;
  };
  const others = await forOthers(E), othersR = await forOthers(await world('f6e-others', [['    if (this._turn) return this._turnIs(null, () => this._syncTaskMd(t));\n', ''], ['    if (this._turn) return this._turnIs(null, () => this._view(t));\n', '']])), mdHas = (y) => y.md.length === 1 && y.md[0].includes('other words of the rule') && y.md[0].includes(`- ${y.S}/ — `);
  ok(others.own === 'reading,reading' && others.still === others.own && others.before === 'dir,dir' && others.page === others.before && mdHas(others), 'what a turn did not read is not read for that turn alone: a page\'s list and a TASK.md that are made in the middle of it say what stands there', { own: others.own, page: others.page, md: others.md.length });
  ok(othersR.page !== 'dir,dir' && !mdHas(othersR), 'CONTROL (made by what the turn knows): every page, and the file, have a table of rows nobody read', { page: othersR.page, md: othersR.md.length });
  const sameWords = async (V) => {   // a parent gives a relative row with the words of one of the group's own, which leads nowhere: every place it could mean is a row of its own, and is known before the folder it stands behind
    const cwd = await V.place('words-twice'), far = await V.place('words-twice-far'), A = V.dir('words-twice-own', 'o-one.md'), B0 = V.dir('words-twice-given', 'p-one.md'), P = V.group('Words given', far, { path: B0, tell: 'note' }, { path: 'pages', tell: 'names', children: true }), g = V.group('Words twice', cwd, ...[A, cwd, '~'].map((d) => `${d}/pages`), { path: A, tell: 'note' }, 'pages');
    V.dir('words-twice-given/pages', 'g-one.md'); V.tasks.update(g, { parents: [P] }); return { x: [await V.talk(cwd).start()], g };
  };
  const wt = await sameWords(E), wtR = await sameWords(await world('f6e-same-words', [['(g === t || r.children === true || TC.SHARES.includes(r.share))', 'this._toldRows(t, { resOf }).some((it) => (it.from || t) === g && it.row.path === r.path)']]));
  ok(E.whole(wt.x[0], wt.g) && wt.x[0].includes('g-one.md') && !wtR.x[0].includes('g-one.md'), 'a parent gives a row by the same words as one of the group\'s own that leads nowhere: its folder is read and told; CONTROL (asked for once it is told, and it is told once it was read): never', short([...wt.x, ...wtR.x]));

  // ── a mount that is closed: what stands under it, and what a text that takes the place of the earlier ones says of it ──
  const underShut = async (V) => {   // a relative row below a base that is told by its words: one conversation has the list, another begins meanwhile
    const cwd = await V.place('undershut'), base = V.dir('undershut-base'), S = V.dir('undershut-base/notes', ...NAMES), g = V.group('Under shut', cwd, { path: base, tell: 'note' }, 'notes'), k = V.talk(cwd), n = V.talk(cwd), x = [await k.start()], y = [], open = closed(base);
    try { x.push(await k.prompt()); y.push(await n.start(), await n.prompt()); } finally { open(); } x.push(await k.prompt()); y.push(await n.prompt(), await n.prompt()); return { x, y, S, g };
  };
  const us = await underShut(E), usR = await underShut(await world('f6e-stood', [["return k && !(old && k === 'missing') ? k : (dark.add(a), 'reading'); }, none", "return 'blocked'; }, none"]]));
  ok(allOf(us.x[0], NAMES) && us.x.slice(1).every(none) && row(us.y[0], us.S).endsWith(NOT_ANSWERING) && none(us.y[1]) && isUpdate(us.y[2]) && allOf(us.y[2], NAMES) && none(us.y[3]), 'a relative row whose base lies on a mount that closes: the conversation that has its list hears nothing, and one that begins meanwhile hears that the storage does not answer, and has the whole list once it is open', { x: short(us.x), y: short(us.y) });
  ok(usR.y[0].includes('notes — (no note yet) — not there now') && !none(usR.x[2]), 'CONTROL (a base that gives no answer is no base): the row is «not there now», and its files are new to one who had them', { x: short(usR.x), y: short(usR.y) });
  // …and where the hub never read that base since it began, and it gives no answer (主开发 r18413): nobody knows where the row points, so it is neither gone nor another folder of its name
  const darkBase = async (V, how, home) => {   // `how`: its disk's fault, a mount that is closed, a permission, a storage whose kept answer is a fault; `home`: a folder of the row's name lies in the home
    const n = `dark-${how}-${home ? 'home' : 'none'}`, T = V.tasks, facts = T._facts, cwd = await V.place(n), base = V.dir(`${n}-base`), w = `${n}-notes`, at = `statSync ${base}`, x = []; V.dir(`${n}-base/${w}`, ...NAMES); if (home) V.dir(w, 'home-one.md'); T._home = V.root;
    const g = V.group(`Dark ${n}`, cwd, { path: base, tell: 'note' }, w), k = V.talk(cwd); let open = () => V.faults.delete(at), asks = 0, full = '';
    if (how === 'closed') open = closed(base); else if (how === 'storage') { SP.setRoots([{ root: base, kind: 'storage', name: 'placed' }]); T._facts = { ...facts, get: () => ({ ok: false, code: 'EIO' }), askedAt: () => 5 }; open = () => { SP.setRoots([]); T._facts = facts; }; } else V.faults.set(at, how);
    V.sent.length = 0; try { x.push(await k.start(), await k.prompt()); asks = V.sent.filter((y) => y.includes(w)).length; full = ((await k.show({ full: '1' })).contextIndex.rows.find((r) => r.path === w) || {}).note; } finally { open(); } x.push(await k.prompt(), await k.prompt()); return { x, g, base, w, asks, full };
  };
  for (const how of ['ENOTCONN', 'closed', 'EACCES', 'storage']) for (const home of [true, false]) {
    const d = await darkBase(E, how, home);
    ok(E.whole(d.x[0], d.g) && row(d.x[0], d.w).endsWith(NOT_ANSWERING) && row(d.x[0], d.base).includes(how === 'EACCES' ? NO : NOT_ANSWERING) && !d.x[0].includes('home-one.md') && !d.asks && d.full === '(its storage is not answering)' && none(d.x[1]) && isUpdate(d.x[2]) && allOf(d.x[2], NAMES) && none(d.x[3]),
      `a relative row over a folder that the hub never read and that gives no answer (${how}), ${home ? 'and one of its name in the home' : 'and none of its name in the home'}: its group is told at the start, the row by the words of the table as not answering, and so says the list of every file; nothing else is read for it, and its list comes whole once the folder answers`, { asks: d.asks, full: d.full, x: masked(d.x) });
  }
  const NoBase = await world('f6e-dark', [["? k : (dark.add(a), 'reading'); }, none", "? k : 'blocked'; }, none"]]), [dH, dN] = [await darkBase(NoBase, 'ENOTCONN', true), await darkBase(NoBase, 'ENOTCONN', false)];
  ok(dH.x[0].includes('home-one.md') && row(dN.x[0], dN.w).endsWith(' — not there now'), 'CONTROL (a base that gives no answer is no base): the files of the home are told as the group\'s, or the row is «not there now»', short([dH.x[0], dN.x[0]]));
  const dL = await darkBase(await world('f6e-dark-late', [["baseUnknown(x) === 'blocked' ? { abs: null, kind: 'blocked', via: null } : ", '']]), 'ENOTCONN', true), dO = await darkBase(await world('f6e-dark-owes', [["out = rows.filter((it) => it.x.kind === 'blocked' || it.x.kind === 'reading')", "out = rows.filter((it) => it.x.abs && (it.x.kind === 'blocked' || it.x.kind === 'reading'))"]]), 'ENOTCONN', true);
  ok(none(dL.x[0]) && waitsLine(dL.x[0]).length === 1 && row(dO.x[0], dO.w).endsWith(NOT_ANSWERING) && isUpdate(dO.x[2]) && !allOf(dO.x[2], NAMES), 'CONTROLS (it counts as late: the start goes without its group; it owes no list: its files come as new ones, eight of them by name)', { late: short(dL.x.slice(0, 1)), owes: short(dO.x.slice(2)) });
  const goneSince = async (V, code = '') => {   // two groups have one folder: the other's turn finds it gone (or shut) a moment after this one's read of it, and a conversation of this one begins then
    const n = `since-${code || 'away'}`, c1 = await V.place(`${n}-one`), c2 = await V.place(`${n}-two`), S = V.dir(`${n}-both`, ...NAMES), g = V.group(`Since ${n}`, c1, S), at = `readdirSync ${S}`, k = V.talk(c1), b = V.talk(c1), x = []; V.group(`Since other ${n}`, c2, S); const other = V.talk(c2);
    await k.start(); await tick(); if (code) V.faults.set(at, code); else fs.renameSync(S, `${S}-away`); await other.prompt({ keep: true }); x.push(await b.start('startup', { keep: true })); if (code) V.faults.delete(at); else fs.renameSync(`${S}-away`, S); x.push(await b.prompt(), await b.prompt()); return { x, g, S };
  };
  const Kept = await world('f6e-since', [[' && ![...(h.facts || [])].some(([p, x]) => this._goneSince(p, x))', '']]), saysOf = (y, code) => (code ? row(y.x[0], y.S).includes('may not read it (permission denied)') : row(y.x[0], y.S).endsWith(' — not there now'));
  for (const code of ['', 'EACCES']) {
    const y = await goneSince(E, code), yR = await goneSince(Kept, code);
    ok(E.whole(y.x[0], y.g) && saysOf(y, code) && isUpdate(y.x[1]) && (code ? allOf(y.x[1], NAMES) : y.x[1].includes(NAMES[0])) && none(y.x[2]), `a folder that ${code ? 'may not be read' : 'is gone'} by another group's turn, a moment after this group's own read of it: a conversation that begins then hears so, and hears of its files once they are back`, masked(y.x));
    ok(saysOf(yR, code) && none(yR.x[1]) && none(yR.x[2]), 'CONTROL (the read of a moment ago counts all the same): the text says the one and the mark the other, and its files are never told', masked(yR.x));
  }
  const thrown = async (V) => {   // the first step of a group's read throws: the next turn has a read of its own
    const T = V.tasks, cwd = await V.place('thrown'), S = V.dir('thrown-row', 's-one.md'), g = V.group('Thrown', cwd, S), k = V.talk(cwd), reader = T._mirrorFs; let threw = false; T._mirrorFs = () => ({ call: () => { throw new Error('no reader'); } }); try { T.readSignatures([g]); } catch { threw = true; } finally { T._mirrorFs = reader; } return { threw, x: [await k.start(), await k.prompt()], g };
  };
  const th = await thrown(E), thR = await thrown(await world('f6e-thrown', [['    step(); if (!open) { put(); end(); }\n', ''], [' this._sigReads.set(key, r);', ' this._sigReads.set(key, r); step(); if (!open) { put(); end(); }']]));
  ok(th.threw && E.whole(th.x[0], th.g) && th.x[0].includes('s-one.md') && none(th.x[1]), 'a read whose first step throws leaves nothing behind: the next turn reads, and tells its group', short(th.x));
  ok(thR.threw && none(thR.x[0]) && !thR.x[1].includes('s-one.md'), 'CONTROL (set down before its first step): every later turn waits for a read that never ends', short(thR.x));
  const wholeAgain = async (V) => {   // the mount is closed as the group is told whole: that text stands for every earlier one
    const cwd = await V.place('again'), S = V.dir('again-slow', ...NAMES), F = path.join(V.dir('again-file', 'brief.md'), 'brief.md'), g = V.group('Again', cwd, S, { path: F, tell: 'contents' }), k = V.talk(cwd), x = [await k.start()], open = closed(S);
    try { fs.writeFileSync(F, 'other words of the brief'); x.push(await k.prompt(), await k.prompt()); } finally { open(); } x.push(await k.prompt(), await k.prompt()); return { x, S, g, whole: V.whole };
  };
  const wa = await wholeAgain(E), waR = await wholeAgain(await world('f6e-again', [['if (!shut.length) return sig;\n    const under', 'if (!shut.length || sigEntries(sig).length) return sig;\n    const under']]));
  ok(allOf(wa.x[0], NAMES) && E.whole(wa.x[1], wa.g) && wa.x[1].includes('other words of the brief') && row(wa.x[1], wa.S).endsWith(NOT_ANSWERING) && none(wa.x[2]) && isUpdate(wa.x[3]) && allOf(wa.x[3], NAMES) && none(wa.x[4]), 'a group that is told whole again while a mount of it is closed: its list comes again once it is open', short(wa.x));
  ok(waR.whole(waR.x[1], waR.g) && none(waR.x[3]) && none(waR.x[4]), 'CONTROL (held as told before): the newest text says that the storage does not answer, and nothing more ever comes', short(waR.x));
  const twoFaults = async (V) => {   // a folder that may not be read, whose mount then closes
    const cwd = await V.place('both'), S = V.dir('both-shut', ...NAMES), g = V.group('Both', cwd, S), k = V.talk(cwd), at = `readdirSync ${S}`; V.faults.set(at, 'EACCES'); const x = [await k.start()], open = closed(S);
    let y = null; try { y = await V.talk(cwd).start(); x.push(await k.prompt()); } finally { open(); } x.push(await k.prompt()); V.faults.delete(at); return { x, y, S, g };
  };
  const wordsShut = async (V) => {   // the same, of a row that is told by its words alone and may not be looked at
    const cwd = await V.place('both-words'), S = V.dir('both-words-shut', ...NAMES), g = V.group('Both by words', cwd, { path: S, tell: 'note' }, V.dir('both-words-read', 'o-one.md')), k = V.talk(cwd), at = `statSync ${S}`; V.faults.set(at, 'EACCES'); const x = [await k.start()], open = closed(S);
    try { x.push(await k.prompt(), await k.prompt()); } finally { open(); } x.push(await k.prompt(), await k.prompt()); V.faults.delete(at); return { x, g };
  };
  const ws = await wordsShut(E), wsR = await wordsShut(await world('f6e-both-words', [[" !== 'note' || no.has(it.x.abs))).map(", " !== 'note')).map("]]));
  ok(ws.x[0].includes('may not read it (permission denied)') && ws.x.slice(1).every(none) && !none(wsR.x[1]) && !none(wsR.x[3]), 'a row told by its words alone that may not be read, and its mount closes and opens: nothing is told anew; CONTROL (its mark dropped as the mount closes): told as it closes, and once more as it opens', { x: masked(ws.x), red: masked(wsR.x) });
  const wordsWhole = async (V) => {   // …and the group is told whole while the mount is closed: that text does not say it
    const cwd = await V.place('words-whole'), S = V.dir('words-whole-shut', ...NAMES), F = path.join(V.dir('words-whole-file', 'brief.md'), 'brief.md'), g = V.group('Words whole', cwd, { path: S, tell: 'note' }, { path: F, tell: 'contents' }), k = V.talk(cwd), at = `statSync ${S}`; V.faults.set(at, 'EACCES'); const x = [await k.start()], open = closed(S);
    try { fs.writeFileSync(F, 'other words of the brief'); x.push(await k.prompt(), await k.prompt()); } finally { open(); } x.push(await k.prompt(), await k.prompt()); V.faults.delete(at); return { x, S, g, whole: V.whole };
  };
  const wo = await wordsWhole(E), woR = await wordsWhole(await world('f6e-words-whole', [['if (unsaid.size) sig =', 'if (false) sig =']]));
  ok(row(wo.x[0], wo.S).includes(NO) && E.whole(wo.x[1], wo.g) && row(wo.x[1], wo.S).endsWith(NOT_ANSWERING) && none(wo.x[2]) && isUpdate(wo.x[3]) && row(wo.x[3], wo.S).includes(NO) && none(wo.x[4]), 'the same, and the group is told whole while the mount is closed: once it is open and that row still may not be read, the row says so again', masked(wo.x));
  ok(woR.whole(woR.x[1], woR.g) && none(woR.x[3]) && none(woR.x[4]), 'CONTROL (held as said before): the newest text says that the storage does not answer, and nothing more ever comes', masked(woR.x.slice(1)));
  const bo = await twoFaults(E), boR = await twoFaults(await world('f6e-both', [["x.abs && out(x.abs, deep.get(x.abs)) ? { ...x, kind: 'blocked' } : ", '']]));
  ok(bo.x[0].includes('may not read it (permission denied)') && row(bo.y, bo.S).endsWith(NOT_ANSWERING) && bo.x.slice(1).every(none), 'a folder that may not be read, and its mount closes: a conversation that begins then hears that the storage does not answer; the one that was told hears nothing', masked([bo.x[0], bo.y, ...bo.x.slice(1)]));
  ok(!row(boR.y, boR.S).endsWith(NOT_ANSWERING), 'CONTROL (the refusal of before kept): it hears of a permission', masked([boR.y]));

  // ── a storage: its own word for «not allowed», and a folder that is gone while the kept fact still has it ──
  const stored = async (V, fact, name) => {
    const T = V.tasks, cwd = await V.place(name), S = V.dir(`${name}-placed`, ...NAMES), facts = T._facts, k = (V.group(`Stored ${name}`, cwd, S), V.talk(cwd)); if (fact.ok) fs.rmSync(S, { recursive: true }); else V.faults.set(`statSync ${S}`, fact.code);
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); T._facts = { ...facts, get: (op, q) => (op === 'stat' && q.path === S ? fact : { ok: true, result: [{ path: 'last-read.md', size: 1, mtime: 1 }] }), askedAt: () => 5 }; return { x: [await k.start(), await k.prompt()], S }; } finally { SP.setRoots([]); T._facts = facts; V.faults.clear(); }
  };
  const GONE = { ok: true, result: { isDirectory: true, isFile: false, size: 0, mtimeMs: 1 } }, DENIED = { ok: false, code: 'EACCES' }, sn = await stored(E, DENIED, 'stored-no'), sg = await stored(E, GONE, 'stored-gone');
  const snR = await stored(await world('f6e-stored-no', [['!f.ok && FORBIDDEN.has(f.code); }', 'false; }']]), DENIED, 'stored-no'), sgR = await stored(await world('f6e-stored-gone', [["none(f) ? (f.no ? stood(a) : 'missing') :", 'none(f) && f.no ? stood(a) :']]), GONE, 'stored-gone');
  ok(sn.x[0].includes('may not read it (permission denied)') && none(sn.x[1]) && !snR.x[0].includes('permission denied'), 'a storage that this machine may not look at says so; CONTROL (its answer taken as none): it is «not answering»', masked([...sn.x, snR.x[0]]));
  ok(row(sg.x[0], sg.S).endsWith(' — not there now') && none(sg.x[1]) && !row(sgR.x[0], sgR.S).endsWith(' — not there now'), 'a storage folder that is gone, while the answer kept of it still has it: what the turn\'s own read saw counts; CONTROL (the kept answer): it is told as if it stood', short([...sg.x, sgR.x[0]]));

  // ── a table is that of ONE group: how far it asks is a part of it ──
  const samePaths = async (V, order, code = 'EACCES', says = NO) => {   // two groups of one conversation with the same rows, one by the files' names and one by its words, over a folder that may be looked at and not listed
    const n = `same-${order[0]}-${code}`, cwd = await V.place(n), S = V.dir(`${n}-shut`, ...NAMES), g = order.map((tell) => V.group(`Same ${tell} ${n}`, cwd, { path: S, tell })), k = V.talk(cwd), at = `readdirSync ${S}`; V.faults.set(at, code); V.asked.length = 0;
    const x = [await k.start(), await k.prompt()], asks = V.asked.length; V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); return { x, g, asks, no: x[0].split(says).length - 1, plain: x[0].split('\n').filter((l) => l.trim() === `- ${S}/ — (no note yet)`).length };
  };
  const ByPaths = await world('f6e-by-paths', [['[r.path, deepOf(r.tell)]', 'r.path']]);
  for (const order of [['names', 'note'], ['note', 'names']]) {
    const s = await samePaths(E, order), sR = await samePaths(ByPaths, order);
    ok(E.whole(s.x[0], ...s.g) && s.no === 1 && s.plain === 1 && !s.asks && none(s.x[1]) && isUpdate(s.x[2]) && allOf(s.x[2], NAMES) && quietOf(s.x[2]) && none(s.x[3]), `two groups with the same rows at two depths (made ${order.join(' first, then ')}): the one that asks for the names says that they may not be read, the other its words alone, and the list comes once it opens`, { asks: s.asks, no: s.no, plain: s.plain, x: masked(s.x) });
    ok(sR.no !== 1, 'CONTROL (a table kept by its paths alone): the refusal is said by both or by none', { no: sR.no, plain: sR.plain });
    const h = await samePaths(E, order, 'EIO', NOT_ANSWERING);
    ok(E.whole(h.x[0], ...h.g) && h.no === 1 && h.plain === 1 && !h.asks && none(h.x[1]) && isUpdate(h.x[2]) && allOf(h.x[2], NAMES) && quietOf(h.x[2]) && none(h.x[3]), '…and the same where its disk answers the listing with a fault: the one that asks for the names says that its storage does not answer', { asks: h.asks, no: h.no, plain: h.plain, x: short(h.x) });
  }
  const lost1 = await samePaths(await world('f6e-down', [["down: stands('down'),", 'down: !!fact.down,']]), ['names', 'note'], 'EIO', NOT_ANSWERING), both1 = await samePaths(await world('f6e-down-deep', [['out(x.abs, deep.get(x.abs))', 'out(x.abs, 2)']]), ['names', 'note'], 'EIO', NOT_ANSWERING);
  ok(lost1.no === 0 && both1.no === 2, 'CONTROL (the newest answer, whatever it was asked for): nobody says the fault; CONTROL (any fault of the path): both do', [lost1.no, both1.no]);

  // ── a disk that answers at once, with a fault of its own ──
  const faulty = async (V, code, fn = 'statSync') => {
    const n = `faulty-${code}-${fn}`, cwd = await V.place(n), S = V.dir(`${n}-row`, ...NAMES), g = V.group(`Faulty ${code}`, cwd, S, V.dir(`${n}-read`, 'o-one.md')), k = V.talk(cwd), at = `${fn} ${S}`; V.faults.set(at, code); const x = [await k.start(), await k.prompt()];
    V.faults.delete(at); x.push(await k.prompt(), await k.prompt()); V.faults.set(at, code); x.push(await k.prompt()); V.faults.delete(at); x.push(await k.prompt()); return { x, S, g };
  };
  for (const [code, fn] of [['ENOTCONN'], ['ESTALE'], ['EIO'], ['EIO', 'readdirSync']]) {
    const f = await faulty(E, code, fn);
    ok(E.whole(f.x[0], f.g) && f.x[0].includes('o-one.md') && row(f.x[0], f.S).endsWith(NOT_ANSWERING) && none(f.x[1]) && isUpdate(f.x[2]) && allOf(f.x[2], NAMES) && f.x.slice(3).every(none), `a folder whose disk answers at once with a fault (${code}${fn ? ', at its list' : ''}): the start tells its group, and says of that row that its storage does not answer; the list comes once it does, and a fault behind that takes nothing back`, short(f.x));
  }
  const fR = await faulty(await world('f6e-fault-late', null, [['else if (FAULTY.has(e && e.code)) r.down = true; ', '']]), 'EIO');
  ok(none(fR.x[0]) && waitsLine(fR.x[0]).length === 1, 'CONTROL (a read that was not made): the start goes without the whole group', short(fR.x.slice(0, 1)));

  const textFault = async (V) => {   // …and at the words of a file alone: a key file of a folder, and a file with a row of its own
    const cwd = await V.place('faulty-text'), S = V.dir('faulty-text-top', KEY_DOC, 'a-one.md'), F = path.join(V.dir('faulty-text-file', 'brief.md'), 'brief.md'), g = V.group('Faulty text', cwd, { path: S, tell: 'index' }, { path: F, tell: 'contents' }), k = V.talk(cwd), said = ['the words that the key file has', 'the words that the brief has'];
    [path.join(S, KEY_DOC), F].forEach((f, i) => { fs.writeFileSync(f, said[i]); V.faults.set(`openSync ${f}`, 'EIO'); }); const x = [await k.start(), await k.prompt()]; V.faults.clear(); x.push(await k.prompt(), await k.prompt()); return { x, S, F, g, came: said.filter((w) => x[2].includes(w)).length };
  };
  const tf = await textFault(E), tfR = await textFault(await world('f6e-text-fault', null, [['if (no || FAULTY.has(e && e.code)) {', 'if (no) {']]));
  ok(E.whole(tf.x[0], tf.g) && row(tf.x[0], tf.S).includes('could not read a part of it (README.md)') && row(tf.x[0], tf.F).endsWith(NOT_ANSWERING) && none(tf.x[1]) && tf.came === 2 && none(tf.x[3]), 'a file whose words the disk does not give (a fault as it is opened): its folder\'s row names it, a row of its own says that its storage does not answer, and the words come once it does', masked(tf.x));
  ok(tfR.came === 0, 'CONTROL (a file with no words): they never come', masked(tfR.x.slice(2)));
  const embedded = async (V) => {   // where nothing reads beside the main thread a table is kept for four seconds, and its mount closes within them
    const cwd = await V.place('embedded'), S = V.dir('embedded-row', ...NAMES), k = (V.group('Embedded', cwd, S), V.talk(cwd)), n = V.talk(cwd), reader = V.tasks._mirrorFs, x = []; let open = () => { };
    try { V.tasks._mirrorFs = () => null; x.push(await k.start()); open = closed(S); x.push(await n.start('startup', { keep: true })); } finally { open(); V.tasks._mirrorFs = reader; } return { x, S };
  };
  const em = await embedded(E), emR = await embedded(await world('f6e-embedded', [["return hit.res.map((x) => (x.abs && x.kind !== 'remote' && DOOR.blocked(x.abs) ? { ...x, kind: 'blocked', unread: false } : x));", 'return hit.res;']]));
  ok(allOf(em.x[0], NAMES) && row(em.x[1], em.S).endsWith(NOT_ANSWERING) && !row(emR.x[1], emR.S).endsWith(NOT_ANSWERING), 'a store with no reader, and a mount that closes just after its table was laid: the row says that its storage does not answer; CONTROL (the kept table as it was): it is an empty folder', short([em.x[1], emR.x[1]]));

  // ── beside a refusal that turned, what else changed below that row is told ──
  const changedToo = async (V) => {
    const cwd = await V.place('beside'), S = V.dir('beside-top', ...NAMES), D = V.dir('beside-top/sub', 'deep-one.md'), k = (V.group('Beside', cwd, S), V.talk(cwd)); V.faults.set(`readdirSync ${D}`, 'EACCES'); const x = [await k.start(), await k.prompt()];
    fs.writeFileSync(path.join(S, NAMES[1]), 'other words'); fs.writeFileSync(path.join(S, 'plain.md'), 'a new page'); V.faults.clear(); x.push(await k.prompt(), await k.prompt()); return { x, S };
  };
  const bs = await changedToo(E), bsR = await changedToo(await world('f6e-beside', [['it.x.abs && !late1.includes(it.x.abs) && (', 'it.x.abs && !owed.includes(it.x.abs) && (']])), changes = (x) => x.split('\n').filter((l) => /— (?:updated|new|removed) /.test(l)).join('\n');
  ok(isUpdate(bs.x[2]) && changes(bs.x[2]).includes(`updated ${bs.S}/${NAMES[1]}`) && changes(bs.x[2]).includes(`new ${bs.S}/plain.md`) && !changes(bs.x[2]).includes('deep-one.md') && row(bs.x[2], bs.S).includes(' files below') && bs.x[2].includes('- sub/deep-one.md (') && none(bs.x[3]), 'a part of a folder opens while other files of it change: its list comes anew, and the changed and the new file are named beside it, those of the part are not', short(bs.x.slice(2)));
  ok(isUpdate(bsR.x[2]) && !changes(bsR.x[2]), 'CONTROL (the whole row left out): nobody hears that a file was changed', short(bsR.x.slice(2)));

  const innerRows = async (V) => {   // rows of their own INSIDE the part that turns: a folder and a file, both changed in the same moment
    const cwd = await V.place('inner-rows'), S = V.dir('inner-rows-top', ...NAMES), D = V.dir('inner-rows-top/sub', 'deep-one.md'), N = V.dir('inner-rows-top/sub/own', 'n-one.md'), F = path.join(D, 'deep-one.md'), k = (V.group('Inner rows', cwd, S, N, { path: F, tell: 'names' }), V.talk(cwd)), x = [await k.start(), await k.prompt()];
    const change = (n) => { fs.writeFileSync(path.join(N, `n-new-${n}.md`), 'a new page'); fs.writeFileSync(F, 'other words'.repeat(n)); }; V.faults.set(`readdirSync ${D}`, 'EACCES'); change(1); x.push(await k.prompt(), await k.prompt()); V.faults.clear(); change(2); x.push(await k.prompt(), await k.prompt()); return { x, S, heard: [1, 2].map((n) => { const c = changes(x[2 * n]); return [/new [^\n]*n-new-/.test(c) && c.includes(`n-new-${n}.md`), /updated [^\n]*deep-one\.md/.test(c), !/removed/.test(c)].map(Number).join(''); }).join(' ') };
  };
  const ir = await innerRows(E), irR = await innerRows(await world('f6e-inner-rows', [["if (kind !== 'upd' && underTurned(ap, it.x.abs)) continue;", "if (underTurned(ap, '')) continue;"]]));
  ok(ir.heard === '111 111' && row(ir.x[2], ir.S).includes('could not read a part of it (sub)') && none(ir.x[1]) && none(ir.x[3]) && none(ir.x[5]), 'a folder and a file with rows of their own inside the part that closes and opens: what changed in them in that moment is told by their own rows', { heard: ir.heard, x: masked(ir.x.slice(2)) });
  ok(irR.heard === '001 001', 'CONTROL (everything under that part left out, whoever tells it): nobody hears of either', irR.heard);

  // ── who is asked, and how often ──
  const parents = async (V) => {   // one parent's own folder hangs; another's own folder is what the row it gives stands over
    const cwd = await V.place('given'), far = await V.place('given-far'), H = V.dir('given-hung', 'h-one.md'), P = V.group('Given parent', far, H, { path: V.dir('given-row', 'c-one.md'), tell: 'names', children: true }), base = V.dir('given-base', 'b-own.md'), Q = V.group('Given base', far, base, { path: 'notes', tell: 'names', children: true }), g = V.group('Given child', cwd);
    V.dir('given-base/notes', 'r-one.md'); V.tasks.update(g, { parents: [P, Q] }); V.late.add(H); const x = await V.talk(cwd).start(), held = V.held.filter((h) => h.path === H).length; await V.land(); return { x, g, held };
  };
  const pa = await parents(E), paR = await parents(await world('f6e-parents', [['if (last >= 0) rows.forEach((r, i) => { if (i < last || (', 'rows.forEach((r, i) => { if (true || (']]));
  ok(E.whole(pa.x, pa.g) && ['c-one.md', 'r-one.md'].every((f) => pa.x.includes(f)) && !pa.x.includes('b-own.md') && pa.held === 0 && paR.held === 1, 'a folder of a parent\'s own that hangs is not asked for by its child, and one that a given row stands over is; CONTROL (every row of the table): it is, and every turn of the child waits for it', { held: [pa.held, paR.held], x: short([pa.x]) });
  const oneCall = async (V) => { const cwd = await V.place('once'), S = V.dir('once-hung', 's-one.md'); for (const n of ['one', 'two', 'three']) V.group(`Once ${n}`, cwd, S, V.dir(`once-${n}`, 'o-one.md')); V.late.add(S); const k = V.talk(cwd); await k.start(); const n = V.held.filter((h) => h.path === S).length; await V.land(); return [n, (await k.prompt()).split('s-one.md').length - 1]; };
  const on = await oneCall(E), onR = await oneCall(await world('f6e-once', [['let ask = this._rowAsks.get(id);', 'let ask = null;']]));
  ok(on.join() === '1,3' && onR[0] === 3, 'a folder that hangs under three groups takes one call, and each of them has its answer; CONTROL (each group by itself): three', [on, onR]);
  const oddNames = async (V) => { const cwd = await V.place('odd'), S = V.dir('odd-names'), F = ['__proto__', 'constructor', 'toString'], g = V.group('Odd names', cwd, { path: S, tell: 'contents' }), k = V.talk(cwd); for (const f of F) fs.writeFileSync(path.join(S, f), `the words of ${f} here`); V.asked.length = 0; const x = [await k.start(), await k.prompt()]; return { x, g, all: F.every((f) => x[0].includes(`the words of ${f} here`)), asks: V.asked.length }; };
  const od = await oddNames(E), odR = await oddNames(await world('f6e-odd', null, [['if (r.texts.has(rel)) return r.texts.get(rel);', 'if (rel in {}) return ({})[rel];']]));
  ok(E.whole(od.x[0], od.g) && od.all && !od.asks && none(od.x[1]) && !odR.all, 'files named like a word of the language itself are told with their words; CONTROL (looked up in a plain object): they are not', short([od.x[0], odR.x[0]]));
  const room = (cuts) => { const { runOp } = cuts ? loadPatched('src/safe-fs-worker.js', cuts) : require('../src/safe-fs-worker.js'), S = E.dir('room-binary'); for (let i = 0; i < 40; i++) fs.writeFileSync(path.join(S, `b-${i}.bin`), Buffer.alloc(64)); return runOp('contextRow', { path: S, cap: 401, tells: [{ tell: 'contents', keys: [] }], room: 300, textCap: 65536 }).result.texts.size; };
  const rm = [room(), room([['used += f.path.length + 8 + (', 'used += (']])];
  ok(rm[0] > 0 && rm[0] < 40 && rm[1] === 40, 'files that have no words to tell count with their line: a folder of them is not read to its end; CONTROL (they count nothing): all forty are', rm);

  // ── what a turn's text says is what its own mark was read with ──
  const pageSaw = async (V) => {   // the turn of another group lists the folder between the read and a conversation that begins, and there its part could be read
    const cwd = await V.place('page'), S = V.dir('page-top', ...NAMES), D = V.dir('page-top/sub', 'deep-one.md'), g = V.group('Page', cwd, S), other = await V.place('page-other'); V.group('Page other', other, S); V.faults.set(`readdirSync ${D}`, 'EACCES'); await V.talk(cwd).start(); await tick(); V.faults.clear(); const y = await V.talk(other).start('startup', { keep: true }), x = await V.talk(cwd).start('startup', { keep: true }); return { x, y, g, S };
  };
  const ps = await pageSaw(E), psR = await pageSaw(await world('f6e-page', [["const own = this._ofTurn('list', dir); if (own) return own;", '']]));
  ok(E.whole(ps.x, ps.g) && row(ps.x, ps.S).includes('could not read a part of it (sub)') && ps.y.includes('deep-one.md') && !row(psR.x, psR.S).includes('could not read'), 'a conversation that begins just after another group\'s turn listed that folder whole: its row says which part could not be read, as its own read saw it; CONTROL (the newest list, whoever made it): it does not, and the mark says that it did', masked([ps.x, psR.x]));
  const opened = async (V) => { const cwd = await V.place('opened'), S = V.dir('opened-row', ...NAMES), k = (V.group('Opened', cwd, S), V.talk(cwd)), x = [await k.start()], open = closed(S); try { x.push(await k.prompt()); } finally { open(); } x.push(await k.prompt({ keep: true }), await k.prompt()); return x; };   // (its last read met the closed mount, and is still fresh)
  const op = await opened(E), opR = await opened(await world('f6e-opened', [[' && !(h.off || []).some((p) => !this._isOut(p))', '']]));
  ok(allOf(op[0], NAMES) && op.slice(1).every(none), 'a mount that closes and is open again a moment later: the conversation that has its list hears nothing', short(op));
  ok(/ — removed [^\n]*leaf-00\.md/.test(opR[2]), 'CONTROL (the read of a moment ago handed out all the same): it hears that every file was removed', short(opR.slice(2)));

  // ── who looks at the table (主开发 r18368): `vibespace-task show`, and the preview in the group's window ──
  const PAGE = 'src/server/task-context-routes.js', MINUTE = 'this.lateNow(t, { since: now - LOOKED_MS })';
  const pageOf = (T, pageMod = require('../' + PAGE)) => {
    const at = {}; pageMod.mount({ get: (p, h) => { at[p] = h; } }, { tasks: T, serverSetting: () => undefined });
    return (id) => new Promise((go) => { for (const c of [T._sigCache, T._walkCache, T._resCache]) if (c) c.clear(); let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => go({ ...o, code }) }; at['/api/tasks/:id/context']({ params: { id } }, res); });
  };
  /** told by their files: R is read, S may not be looked at, L may not be listed, H was read and hangs now, C on a closed mount, U hangs and was never read, a folder in P may not be listed. Told by their words alone: W is read, N may not be listed, F is a file that was read and hangs now */
  const OLD = ['old-one.md', 'old-two.md', 'old-three.md'];
  const looks = async (V, { routesMod = ROUTES, pageMod } = {}) => {
    const T = V.tasks, cwd = await V.place('looks'), [R, S, L, C, U, W, N] = ['read', 'place', 'list', 'closed', 'new', 'words', 'words-no'].map((n) => V.dir(`looks-${n}`, ...NAMES)), H = V.dir('looks-hung', ...OLD), P = V.dir('looks-part', 'part-top.md'), INNER = V.dir('looks-part/sub', 'part-deep.md'), F = path.join(V.dir('looks-file', 'plain.md'), 'plain.md'), byWords = [W, N, F].map((p) => ({ path: p, tell: 'note' }));
    const g = V.group('Looks', cwd, R, S, L, H, C, P, ...byWords), k = V.talk(cwd, routesMod), preview = pageOf(T, pageMod), all = () => k.show({ full: '1' });
    await all(); T.update(g, { ctx: [...T.get(g).ctx, { path: U, tell: 'names' }] }); V.faults.set(`statSync ${S}`, 'EACCES'); for (const p of [L, N, INNER]) V.faults.set(`readdirSync ${p}`, 'EACCES'); V.late.add(H).add(U).add(F);
    const open = closed(C), out = { g, R, S, L, H, C, U, W, N, F, P, asks: {}, again: {}, bounds: [] }, waits = () => V.held.filter((h) => h.path === H && h.op === 'contextRow').length, counted = async (name, f) => { V.asked.length = 0; V.sent.length = 0; const n = waits(); out[name] = await f(); out.asks[name] = V.asked.length; out.again[name] = [V.sent.filter((s) => s === `contextRow ${L}`).length, waits() - n].join(); };
    try {
      await counted('show', () => k.show()); await counted('full', all); await counted('page', () => preview(g)); out.nobody = await preview('T-nobody');
      const { readLooks } = T; T.readLooks = function (...a) { const p = readLooks.apply(this, a); return p && p.then(() => { for (const c of [T._resCache, T._walkCache, T._sigCache]) c.clear(); }); };   // (what the answer of a storage that lands in that wait does: src/storage-facts.js onLanded)
      try { await counted('dropped', all); } finally { delete T.readLooks; }
    } finally { open(); V.faults.clear(); await V.land(); }
    await counted('later', all);
    T.readSignatures = (_l, o) => { out.bounds.push([o.boundMs, o.waitMs]); return null; };
    try { for (const full of [false, true]) await T.readShown(g, { full, boundMs: 1000 }); } finally { delete T.readSignatures; }
    return out;
  };
  const fileRow = (o, p) => (((o || {}).contextIndex || {}).rows || []).find((r) => r.path === p) || {}, says = (o, p, why) => { const r = fileRow(o, p); return r.unread === true && r.note === `(${why})` && r.files.length === 0; }, REFUSES = `the machine "${HOST}" may not read it (permission denied)`, NOT_IN = 'not read in time: ask again in a moment';
  const lists = (o, p, n = 12) => { const r = fileRow(o, p); return !r.unread && r.note === '' && r.files.length === n; }, saidOf = (o) => masked([JSON.stringify(o.contextIndex.rows.map((r) => [r.path.split('/').pop(), r.note, r.files.length]))]);
  const lo = await looks(E), planOf = (o, p) => ((o.page || {}).rows || []).find((r) => r.path === p) || {}, asksOf = (o) => JSON.stringify(o.asks), held = (o, p) => { const r = fileRow(o, p); return !r.unread && r.files.length === OLD.length && /^\(not read in time: the files are the LAST READ listing, \d+ s ago; ask again in a moment\)$/.test(r.note); };
  ok(lo.show.success && lo.show.task.id === lo.g && lo.full.success && !Object.values(lo.asks).some(Boolean), '`vibespace-task show`, with every file and without, and the preview in the window: the main thread asks nothing of a disk, also not where a storage\'s answer lands in the wait', lo.asks);
  ok([lo.S, lo.L, lo.N].every((p) => says(lo.full, p, REFUSES)) && [lo.U, lo.F].every((p) => says(lo.full, p, NOT_IN)) && says(lo.full, lo.C, 'its storage is not answering') && [lo.R, lo.W].every((p) => lists(lo.full, p)) && JSON.stringify(lo.dropped.contextIndex) === JSON.stringify(lo.full.contextIndex).replace(/\d+ s ago/, (JSON.stringify(lo.dropped.contextIndex).match(/\d+ s ago/) || [''])[0]),
    '…its list of every file says of a row why it has none: refused by its place or by its list, also where it is told by its words alone, not in yet, its mount closed; the others have theirs', saidOf(lo.full));
  ok(held(lo.full, lo.H), '…a folder that was read before and is slow now: its files as they were read last, and how long ago', saidOf(lo.full));
  const PARTLY = `(the machine "${HOST}" could not read a part of it (sub))`;
  ok([lo.R, lo.S, lo.L, lo.C, lo.U, lo.W, lo.N].every((p) => lists(lo.later, p)) && lists(lo.later, lo.H, OLD.length) && lists(lo.later, lo.F, 1) && lists(lo.later, lo.P, 2), '…and a moment later all have their files', saidOf(lo.later));
  ok(fileRow(lo.full, lo.P).note === PARTLY && fileRow(lo.full, lo.P).files.length === 1 && !fileRow(lo.full, lo.P).unread, '…a folder in one that may not be listed: the files that could be read, and which part could not', saidOf(lo.full));
  ok(JSON.stringify(lo.bounds) === '[[1000,1000],[700,1000]]', '…with every file, a folder that hangs has seven tenths of the second: the rest is for the rows that are told by their words alone', lo.bounds);
  ok(lo.again.show === '0,0' && lo.again.full === '1,1', '…it asks each folder once for that list, also one that refused or has not answered; without --full it prints no row, and asks for none', lo.again);
  ok([lo.S, lo.L].every((p) => row(lo.page.text, p).includes(NO) && planOf(lo, p).no === true) && row(lo.page.text, lo.U).includes(LATE) && planOf(lo, lo.U).late === true && row(lo.page.text, lo.C).endsWith(NOT_ANSWERING) && row(lo.page.text, lo.P).includes('could not read a part of it (sub)') && allOf(lo.page.text, [...NAMES, ...OLD]) && [lo.R, lo.H].every((p) => !row(lo.page.text, p).includes(LATE) && !planOf(lo, p).no && !planOf(lo, p).late) && lo.nobody.code === 404,
    '…the preview\'s text says the same as a conversation would hear, its rows are marked for the window; a folder that answered within the last minute has its files there; a group that is not there is still «not found»', masked([lo.page.text]));
  const loR = await looks(await world('f6e-looks', ON_LOOP), { routesMod: loadPatched('src/agent-routes.js', [["typeof tasks.readShown === 'function'", 'false']]), pageMod: loadPatched(PAGE, [['const read = tasks.readShown(req.params.id);', 'const read = null;']]) });
  ok(['show', 'full', 'page'].every((n) => loR.asks[n] > 0), 'CONTROL (their answers made at once, as before): each asks on the main thread', asksOf(loR));
  const loN = await looks(await world('f6e-looks-no', [['[words, ...(w ? partOf(w) : [])]', '[words]'], ['if (x.no || (look && look.no)) row(', 'if (false) row('], ['this._looks.set(abs, { fact, at: Date.now() });', 'this._looks.set(abs, { fact: { ...fact, no: false, files: fact.files || [] }, at: Date.now() });']]));
  ok(!fileRow(loN.full, loN.S).path && !fileRow(loN.full, loN.L).note.includes(REFUSES) && lists(loN.full, loN.N, 0) && lists(loN.full, loN.P, 1), 'CONTROL (a refusal not said): the one row is not in the list, the other says nothing of it, the third has «0 files», and the one with a refused part seems whole', saidOf(loN.full));
  const loH = await looks(await world('f6e-looks-held', [['const h = x.abs && this._lastGood && this._lastGood.get(x.abs);', 'const h = null;'], [MINUTE, 'this.lateNow(t)'], ['const WALK_CAP = 400;', 'const WALK_CAP = 5;'], ['full ? boundMs * LISTS_SHARE : boundMs', 'boundMs']]));
  ok(says(loH.full, loH.H, NOT_IN) && planOf(loH, loH.H).late === true, 'CONTROL (only what this look\'s own read answered counts): the folder has no files in either, at every look for as long as it is slower than the wait', [...saidOf(loH.full), planOf(loH, loH.H)]);
  ok(loH.bounds[1][0] === 1000, '…and with the whole second for the one read nothing is left for the rows that are told by their words alone', loH.bounds);
  ok([loH.R, loH.W].every((p) => fileRow(loH.full, p).note === '(only the first 5 files are listed)' && fileRow(loH.full, p).files.length === 5), 'a folder with more files than a listing holds (five in that copy): the list of every file says that it is not whole', saidOf(loH.full));
  // a storage whose first answer is not in: what stands there is not known, and nobody read it
  const pending = async (V) => {
    const T = V.tasks, cwd = await V.place('looks-pending'), S = V.dir('looks-pending-placed', ...NAMES), facts = T._facts, g = V.group('Pending', cwd, S), k = V.talk(cwd);
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); T._facts = { ...facts, get: () => ({ ok: false, pending: true }), askedAt: () => 5 }; return { S, full: await k.show({ full: '1' }), page: await pageOf(T)(g) }; } finally { SP.setRoots([]); T._facts = facts; }
  };
  const lp = await pending(E), lpR = await pending(await world('f6e-looks-pending', [["else if (x.unread || kind === 'reading' || (", 'else if (x.unread || ('], ["(r.x && (r.x.unread || r.x.kind === 'reading'))", '(r.x && r.x.unread)']]));
  ok(says(lp.full, lp.S, NOT_IN) && planOf(lp, lp.S).late === true, 'a storage whose first answer is still out: the list says that it was not read, and the preview marks the row', [...saidOf(lp.full), planOf(lp, lp.S)]);
  ok(!fileRow(lpR.full, lpR.S).path && !planOf(lpR, lpR.S).late, 'CONTROL (as before): the row is not in the list, and nothing marks it', [...saidOf(lpR.full), planOf(lpR, lpR.S)]);

  // ── who draws the tables without a turn (主开发 r18386): the list of all groups is made for a page that loads and 400 ms behind every write, the copies to other machines each minute. What stands at a row is its last answer
  // there, asked again behind it, two paths at a time; an answer that moves a table sends that group, once ──
  const quiet = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); }, FAN = require('../src/server/task-fanout.js'), WIRING = require('../src/server/task-groups-wiring.js'), MOST = 'most: 2, says: SEEN_SAYS';
  const board = async (V, name = 'board') => {
    const T = V.tasks, cwd = await V.place(name), far = await V.place(`${name}-far`), R = V.dir(`${name}-read`, 'r-one.md'), base = V.dir(`${name}-base`), NOTES = V.dir(`${name}-base/notes`), H = ['one', 'two', 'three'].map((n) => V.dir(`${name}-hung-${n}`, 'h-one.md')), sent = [], md = [], copies = []; let due = null; T._home = V.dir(`${name}-home`);
    const fan = FAN.create({ list: () => T.list(), send: (j) => sent.push(JSON.parse(j)), setTimer: (f) => { due = f; return 1; }, clearTimer: () => { due = null; } }), frame = () => { const f = due; due = null; if (f) f(); return sent.splice(0).map((m) => m.changed.map((c) => `${c.id} ${Object.keys(c.patch).join('+')}`).sort().join()); };
    const { _onSeen } = T; T._queueMirror = (id, dir) => { md.push(`${id} ${dir}`); }; T._onSeen = () => fan.note([]);
    V.asked.length = 0; const before = V.held.length, g = V.group('Board', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }, R), o = V.group('Board other', far, R), kindsOf = (id = g) => { fan.mark(); return T.list().find((x) => x.id === id).ctxRes.map((x) => x.kind).join(); };
    const back = global.setInterval; global.setInterval = () => 0; let api; try { api = WIRING.ctxSync({ tasks: { groupsForSession: () => [T.get(g)], view: (id) => T.view(id), notesNow: (...a) => T.notesNow(...a) }, hosts: () => ({ get: () => ({ id: 'far', name: 'far' }), homeDir: async () => { copies.push(1); return null; } }), activeSessions: new Map(), integrationEnabled: () => true, serverNotice: () => {}, sessionStatusKey: () => 'k' }); } finally { global.setInterval = back; }
    for (let i = 0; i < 3; i++) { await quiet(); kindsOf(); frame(); }   // (a relative row is asked for once its folder answered)
    md.length = 0; for (const p of H) V.late.add(p); T.update(g, { ctx: [...T.get(g).ctx, ...H.map((p) => ({ path: p, tell: 'names' }))] }); await quiet();
    const first = kindsOf(); await quiet(); const mdOf = (id) => md.filter((l) => l.startsWith(`${id} `)), out = { g, o, R, NOTES, mdOf, first, waits: V.held.length - before, mdFirst: mdOf(g).length };
    out.copy = async () => { const n = copies.length; api.scheduleCtxSync({ host: 'far', cwd }, 'K'); await quiet(); return copies.length - n; }; out.copies = await out.copy(); fan.note([g]); frame();   // (the hub tells them of a change of the store by itself)
    await V.land(); await quiet(); out.frames = [frame(), frame()]; out.then = kindsOf(); out.md = mdOf(g); out.asks = [...new Set(V.asked)]; out.sum = V.asked.length;
    return Object.assign(out, { V, T, frame, kindsOf, over: () => { T._onSeen = _onSeen; delete T._queueMirror; } });
  };
  const brd = await board(E), KNOWN = 'dir,dir,dir,dir,'; brd.over();
  ok(brd.first === KNOWN + 'reading,reading,reading' && brd.then === KNOWN + 'dir,dir,dir' && brd.sum === 0, 'the list of all groups beside three folders that hang: made at once, of what was answered, and the main thread asks nothing of a disk; theirs follow', { first: brd.first, then: brd.then, asks: brd.asks });
  ok(brd.waits === 2, '…two paths are asked at a time, so a disk that hangs takes no more of the readers than that', brd.waits);
  ok(brd.frames[0].join() === `${brd.g} ctxRes` && brd.frames[1].length === 0, '…and once they answered the pages are sent that group, once, with where its rows point and no more', brd.frames);
  ok(brd.copies === 1, '…the copy to another machine is begun for a group whose notes folder was looked at just now, whatever else of its table hangs', brd.copies);
  ok(brd.mdFirst === 0 && brd.md.join() === `${brd.g} ${brd.NOTES}`, '…and its TASK.md is written once, when they answered', { first: brd.mdFirst, md: brd.md });
  const brdO = await board(Off); brdO.over(); ok(brdO.sum > 0 && brdO.asks.some((l) => l.startsWith('statSync ')), 'CONTROL (each table asked for as the list is made, as before): the main thread stats every row', brdO.sum);
  const brdM = await board(await world('f6e-board-many', [[MOST, 'says: SEEN_SAYS'], ['n.out.then(() => { if (owed.get(t.id) !== n) return;', 'n.out.then(() => { return;']])); brdM.over();
  ok(brdM.waits === 3 && brdM.md.length === 0, 'CONTROLS (no bound of two; nobody comes back to a TASK.md that waited): all three are out at once, and the file is not written until the next change of the store', { waits: brdM.waits, md: brdM.md });
  const brdK = await board(await world('f6e-board-kept', [['    if (this._resCache) this._resCache.clear();\n    if (this._seenTimer) return;', '    if (this._seenTimer) return;']])); brdK.over();
  ok(brdK.frames[0].length === 0 && brdK.then === brdK.first, 'CONTROL (the table kept for its four seconds when an answer lands): the pages hear nothing', { frames: brdK.frames, then: brdK.then });
  {   // …each ask reads anew in this world, as if four seconds had passed
    const b = await board(await world('f6e-board', [[MOST, MOST + ', ttlMs: 0']])), { V, T } = b, later = () => { T._resCache?.clear(); return b.kindsOf(b.o); };
    await quiet(); b.frame(); fs.rmSync(b.R, { recursive: true }); const x = [later()]; await quiet();   // (first the looks of the board's own last list: one that had its answer lands behind)
    x.push(b.frame().join('|')); x.push(later()); await quiet(); x.push(b.frame().length);
    ok(x[0] === 'dir,dir' && x[1] === [`${b.g} ctxRes`, `${b.o} ctxRes`].sort().join() && x[2] === 'dir,missing' && x[3] === 0, 'a folder that is gone: the list answers what it knew, the look behind it finds out, each group that has the row is sent once, and a look that finds the same sends nothing', x);
    V.dir('board-read'); V.faults.set(`statSync ${b.R}`, 'EIO'); later(); await quiet(); b.frame(); const io = later(); V.faults.clear(); later(); await quiet(); b.frame(); const well = later();
    ok(io === 'dir,blocked' && well === 'dir,dir', '…one whose disk answers with a fault is not answering, until it does', [io, well]);
    const S = V.dir('board-silent', 'one.md'), cwd = await V.place('board-late'); V.late.add(S); const g = V.group('Board late', cwd, { path: V.dir('board-late-notes'), tell: 'names', tags: ['notes'] }, S); await quiet(); const n = b.mdOf(g).length; await V.fail(); await quiet();
    ok(n === 0 && b.mdOf(g).join() === `${g} ${V.at('board-late-notes')}` && T.view(g).ctxRes[2].kind === 'reading', '…and a TASK.md waits for a folder only until that read is given up: written then, once', { n, md: b.mdOf(g) });
    b.over(); await V.land();
  }
  // …where a TASK.md and a copy GO is decided by an answer of that moment: a relative notes folder that somebody moved is not made anew
  const fire = (timer) => { if (!timer) return; const f = timer._onTimeout; clearTimeout(timer); f.call(timer); }, settled = async () => { for (let i = 0; i < 4; i++) await quiet(); };   // (the half minute that something waits for is over)
  const moved = async (V) => {
    const b = await board(V), { T, g, NOTES } = b, of = () => b.mdOf(g).slice(), again = async (n) => { const had = of().length; T._resCache?.clear(); const copy = b.copy(); T.update(g, { objective: `other words ${n}` }); const c = await copy; await quiet(); await quiet(); return `${of().slice(had).map((l) => (l === `${g} ${NOTES}` ? 'there' : 'elsewhere')).join('+') || 'no file'}, ${c}`; };
    const x = [await again(1)]; fs.renameSync(NOTES, `${NOTES}-moved`); x.push(await again(2), await again(3)); fs.renameSync(`${NOTES}-moved`, NOTES); await again(4); x.push(await again(5));
    // …and it stays where it is while its base is refused, or its disk answers with a fault, though the conversations' own folder has one of that name
    const other = V.dir('board/notes'), at = () => { T._resCache?.clear(); const y = T.view(g).ctxRes[2]; return y.abs === NOTES ? 'there' : y.abs === other ? 'elsewhere' : String(y.abs); };
    for (const code of ['EACCES', 'EIO']) { for (const p of [path.dirname(NOTES), NOTES]) V.faults.set(`statSync ${p}`, code); at(); await quiet(); at(); await quiet(); x.push(at()); V.faults.clear(); at(); await quiet(); at(); await quiet(); }
    // …moved while no look at it is answered; and it is back, and is looked at again
    fs.renameSync(NOTES, `${NOTES}-moved`); V.refused.add(NOTES); x.push(await again(6)); V.refused.clear(); fs.renameSync(`${NOTES}-moved`, NOTES);
    const had = of().length, clock = Date.now; try { Date.now = () => clock() + 70000; fire(T._mdLater); await settled(); } finally { Date.now = clock; } x.push(of().slice(had).map((l) => (l === `${g} ${NOTES}` ? 'there' : 'elsewhere')).join('+') || 'no file');
    b.over(); return x;
  };
  const SOON = [MOST, MOST + ', ttlMs: 0'], mv = await moved(await world('f6e-moved', [SOON])), mvR = await moved(await world('f6e-moved-old', [SOON, ['if (fresh(at) && fresh(too)) {', 'if (true) return false; {'], ["return k && !(old && k === 'missing') ? k : (dark.add(a), 'reading'); }, none", "return 'blocked'; }, none"]]));
  ok(mv.slice(0, 4).join(' · ') === 'there, 1 · no file, 0 · no file, 0 · there, 1', 'a notes folder with a relative path that somebody moved: neither the TASK.md nor the copy for another machine makes it anew; once it is back they go there again', mv);
  ok(mvR[1] === 'there, 1', 'CONTROL (they go by the last answer): both go to the place where it stood', mvR);
  const mvF = await moved(await world('f6e-moved-failed', [SOON, ['never.add(l); }\n      return true;', 'never.add(l); }\n      return looks.size > 0;']])), mvL = await moved(await world('f6e-moved-later', [SOON, ['out: null }); this._owedLater(); }', 'out: null }); }']]));
  ok(mv[6] === 'no file, 0' && mv[7] === 'there', '…and one that was moved while no look at it is answered: nothing is written there, and half a minute later it is looked at again', mv.slice(6));
  ok(mvF.slice(0, 4).join() === mv.slice(0, 4).join() && mvF[6] === 'there, 1' && mvL[6] === 'no file, 0' && mvL[7] === 'no file', 'CONTROLS (a look that failed leaves the last answer standing; nobody looks again): both go to the place where it stood; the file is never written', [mvF.slice(6), mvL.slice(6)]);
  ok(mv.slice(4, 6).join() === 'there,there' && mvR.slice(4, 6).join() === 'elsewhere,elsewhere', '…a relative row over a folder that may not be looked at any more, or whose disk answers with a fault, stays where it was; CONTROL (that folder counts as none): it goes on to another folder of that name', [mv.slice(4, 6), mvR.slice(4, 6)]);
  // …a first look that failed: the notes row has no place yet, and its TASK.md comes back with the next answer
  const comesBack = async (V, dt = 1500, n = 'back') => {
    const T = V.tasks, md = []; T._queueMirror = (id, dir) => { md.push(`${id} ${dir}`); };
    const cwd = await V.place(n), base = V.dir(`${n}-base`), NOTES = V.dir(`${n}-base/notes`); V.late.add(base); const g = V.group('Back', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }), of = () => md.filter((l) => l === `${g} ${NOTES}`).length, all = () => md.filter((l) => l.startsWith(`${g} `)).length; await quiet();
    await V.fail(); await quiet(); const x = [all()], late = T.mirrorStateOf(g, Date.now() + 60000), now = T.mirrorStateOf(g), clock = Date.now; V.late.clear(); await V.land();
    try { Date.now = () => clock() + dt; T._resCache?.clear(); T.list(); for (let i = 0; i < 4; i++) await quiet(); } finally { Date.now = clock; }   // (a look that failed is made again a second later, when somebody asks)
    x.push(of(), all()); delete T._queueMirror; return { x: x.join(), says: [late && late.behind, now, T.mirrorStateOf(g)] };
  };
  const cb = await comesBack(E), cbR = await comesBack(await world('f6e-back-lost', [['else if (!w.out) this._syncTaskMd(', 'else if (false) this._syncTaskMd(']]));
  ok(cb.x === '0,1,1' && cb.says[0] === true && cb.says[1] === null && cb.says[2] === null, 'a relative notes row over a folder whose first look failed: no TASK.md yet, and the answer to a progress says so once that lasts; it is written once the folder answers', cb);
  ok(cbR.x === '0,0,0', 'CONTROL (nobody comes back to it): it is not written until the next change of the group', cbR);
  const placedLate = async (V) => {   // the same over a storage whose own first answer is out
    const T = V.tasks, facts = T._facts, md = [], cwd = await V.place('placed'), S = V.dir('placed-base'), NOTES = V.dir('placed-base/notes'); let g = null; T._queueMirror = (id, d) => { if (id === g) md.push(d === NOTES ? 'there' : 'elsewhere'); };
    try {
      SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); T._facts = { ...facts, get: () => ({ ok: false, pending: true }), askedAt: () => 5 }; g = V.group('Placed', cwd, { path: S, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }); for (let i = 0; i < 3; i++) { await quiet(); T._resCache?.clear(); T.list(); }
      await quiet(); const n = md.length; T._facts = facts; T._resCache?.clear(); T.list(); for (let i = 0; i < 4; i++) await quiet(); return `${n} ${md.join('+') || 'no file'}`;
    } finally { SP.setRoots([]); T._facts = facts; delete T._queueMirror; }
  };
  const pl = [await placedLate(E), await placedLate(await world('f6e-placed-lost', [['standsAs(v) !== standsAs(was)) this._seenMoved(); ', 'false) this._seenMoved(); ']]))];
  ok(pl[0] === '0 there' && pl[1] === '0 no file', '…and over a storage whose first answer is still out: written when it lands; CONTROL (only the other readers\' answers count): not', pl);
  const onStorage = async (V) => {   // …a notes folder on a storage goes and comes back: its own facts are asked beside the look, and one of long ago (that it is gone) says nothing beside a look of now
    const T = V.tasks, md = [], cwd = await V.place('kept'), S = V.dir('kept-base'), NOTES = V.dir('kept-base/notes'), rd = T._mirrorFs(), { call } = rd, clock = Date.now, where = (n) => md.slice(n).map((d) => (d === NOTES ? 'there' : 'elsewhere')).join('+') || 'no file'; let go = null, hold = false, g = null;
    T._home = V.dir('kept-home'); T._queueMirror = (id, d) => { if (id === g) md.push(d); }; rd.call = (op, q, o) => (hold && op === 'stat' && q.path === NOTES && !(o && o.noInline) ? new Promise((r) => { go = r; }).then(() => call(op, q, o)) : call(op, q, o));   // (`hold`: the storage's own answer lands last)
    const later = async (n) => { const had = md.length; Date.now = () => clock() + n * 5000; T.update(g, { objective: `kept words ${n}` }); await settled(); if (go) { go(); await settled(); } return where(had); };
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); g = V.group('Kept', cwd, { path: S, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }); await settled(); const x = [await later(1)]; fs.renameSync(NOTES, `${NOTES}-moved`); x.push(await later(2)); fs.renameSync(`${NOTES}-moved`, NOTES); V.dir('kept-home/notes'); hold = true; x.push(await later(3)); return x.join(' · '); }
    finally { Date.now = clock; SP.setRoots([]); rd.call = call; delete T._queueMirror; }
  };
  const sto = [await onStorage(E), await onStorage(await world('f6e-kept', [["too = stored ? this._facts.readAt('stat', q) : at;", 'too = at;'], ["stored && this._facts.reading('stat', q)", 'null']]))];
  ok(sto[0] === 'there · no file · there' && sto[1].startsWith('there · no file · elsewhere'), '…and one on a storage that goes and comes back, while the home has a folder of that name: not made anew, and written there again; CONTROL (its own facts not waited for): that it was gone once sends the file to the home', sto);
  const triedAgain = async (V, gone) => {   // the write itself failed: half a minute later it is tried again
    const n = `tried-${gone ? 'gone' : 'here'}`, T = V.tasks, cwd = await V.place(n), base = V.dir(`${n}-base`), NOTES = V.dir(`${n}-base/notes`), made = []; T._home = V.dir(`${n}-home`); T._mirrorIo = () => ({ mkdir: async (p) => { made.push(p); throw Object.assign(new Error('no room'), { code: 'EIO' }); } });
    try { const g = V.group('Tried', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }), of = () => made.filter((p) => p.startsWith(`${NOTES}/`)).length; await settled(); const had = of(); if (gone) fs.renameSync(NOTES, `${NOTES}-moved`); fire((T._mirror.get(g) || {}).retry); await settled(); return [had, of() - had, !!T.mirrorStateOf(g)].join(); } finally { delete T._mirrorIo; }
  };
  const Soon = await world('f6e-soon', [SOON]), AsFirst = await world('f6e-tried', [SOON, ['if (this._has(id)) this._syncTaskMd(this._state.tasks[id]); else this._mirrorLeave(id); if (m.want', 'this._runMirror(id); if (m.want']]), tr = [await triedAgain(Soon, false), await triedAgain(Soon, true), await triedAgain(AsFirst, true)];
  ok(tr[0] === '1,1,true' && tr[1] === '1,0,false', 'a TASK.md whose write failed is tried again half a minute later; where its folder was moved meanwhile it is not, and nothing is behind any more', tr);
  ok(tr[2] === '1,1,true', 'CONTROL (tried where it was to go at first): the folder is made anew', tr[2]);
  const darkNotes = async (V) => {   // a base that never gave an answer: the folder of that name beside the conversations is not the one meant
    const T = V.tasks, md = [], cwd = await V.place('dark-md'), base = V.dir('dark-md-base'), NOTES = V.dir('dark-md-base/notes'), at = `statSync ${base}`; let g = null; V.dir('dark-md/notes'); T._home = V.dir('dark-md-home'); T._queueMirror = (id, d) => { if (id === g) md.push(d === NOTES ? 'there' : 'elsewhere'); }; V.faults.set(at, 'EIO');
    try { g = V.group('Dark notes', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }); await settled(); const x = md.splice(0).join('+') || 'no file'; V.faults.delete(at); fire(T._mdLater); await settled(); return `${x} · ${md.join('+') || 'no file'}`; } finally { V.faults.delete(at); delete T._queueMirror; }
  };
  const dn = [await darkNotes(Soon), await darkNotes(await world('f6e-dark-md', [SOON, ["? k : (dark.add(a), 'reading'); }, none", "? k : 'blocked'; }, none"]]))];
  ok(dn[0] === 'no file · there' && dn[1].startsWith('elsewhere'), 'a relative notes row over a folder whose disk answers with a fault since the hub began: no TASK.md until it answers, then there; CONTROL (it goes on to the next folder of that name): it is written there', dn);
  const notesOf = async (V, n) => {   // a group with a relative notes folder of its own, and what is written for it, where and with which words
    const T = V.tasks, cwd = await V.place(n), base = V.dir(`${n}-base`), NOTES = V.dir(`${n}-base/notes`), md = []; let words = 0, g = null; T._home = V.dir(`${n}-home`); T._queueMirror = (id, d) => { if (id === g) md.push(d === NOTES ? 'there' : 'elsewhere'); };
    g = V.group(`Notes ${n}`, cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }); await settled();
    return { T, g, cwd, base, NOTES, wrote: () => [...new Set(md.splice(0))].join('+') || 'no file', change: async () => { T.update(g, { objective: `words ${++words} of ${n}` }); await settled(); }, away: () => fs.renameSync(NOTES, `${NOTES}-away`), back: () => fs.renameSync(`${NOTES}-away`, NOTES), over: () => { delete T._queueMirror; } };
  };
  /** a person disconnects the storage that the notes folder lies on: what stands at its place is the bare folder it is connected at (`bare`), or nothing. `door`: it connects again, and until it has answered (seconds, up to
   *  minutes) nobody may ask the path; else it is back at once. The hub hears of each change of its mounts, but for one that nobody tells (`untold`). `later`: ms since the last look; `stored`: the storage's own answers are asked beside */
  const unplugged = async (V, n, { bare = false, door = false, untold = false, stored = false, later = 0 } = {}) => {
    const r = await notesOf(V, `unplugged-${n}`), { T, g, base, NOTES } = r, k = V.talk(r.cwd), x = [r.wrote()], was = T._isPathShadowed, clock = Date.now, behind = () => !!(T.mirrorStateOf(g, Date.now() + 60000) || {}).behind, heard = async () => { T.syncAllContextMd(); await settled(); }; let open = () => { };
    if (door) await k.start(); fs.mkdirSync(path.join(T._home, 'notes')); if (stored) SP.setRoots([{ root: base, kind: 'storage', name: 'placed' }]);
    try {
      Date.now = () => clock() + later; fs.renameSync(base, `${base}-out`); if (bare) fs.mkdirSync(base); T._isPathShadowed = (p) => (p === base || p.startsWith(`${base}/`) ? { id: 'placed' } : null); await r.change(); x.push(r.wrote(), behind());
      if (door) { await k.prompt(); r.wrote(); open = closed(base); await heard(); T._isPathShadowed = was; await heard(); T._resCache?.clear(); x.push(r.wrote(), behind(), T.view(g).ctxRes[2].abs === NOTES ? 'its row there' : 'its row elsewhere'); }
      if (bare) fs.rmdirSync(base); fs.renameSync(`${base}-out`, base); T._isPathShadowed = was; open(); if (untold) { fire(T._mdLater); await settled(); } else await heard(); x.push(r.wrote()); return x.join(' · ');
    } finally { open(); T._isPathShadowed = was; Date.now = clock; if (stored) SP.setRoots([]); r.over(); }
  };
  const ways = { gone: { untold: true }, bare: { bare: true, untold: true }, door: { door: true }, 'door-bare': { bare: true, door: true }, quick: { later: 5000 }, 'quick-stored': { bare: true, stored: true, later: 5000 }, 'door-stored': { bare: true, door: true, stored: true, later: 5000 } };
  const up = {}; for (const n of Object.keys(ways)) up[n] = await unplugged(n.startsWith('quick') || n.endsWith('stored') ? E : Soon, n, ways[n]);   // (E: the real four seconds)
  const AWAY = 'there · no file · true', SHUT = `${AWAY} · no file · true · its row there · there`, KEPT = ["if (!bare && v !== 'refused'", "if (v !== 'refused'"], NOW = "if (fresh(at) && fresh(too)) { const off = this._away(a); if (off || !(this._seen.bare('stat', a) || (stored && this._facts.bare('stat', q)))) return off; }", OFF = 'return !!DOOR.blocked(p) || !!this._shadowOf(p);';
  ok(['gone', 'bare'].every((n) => up[n] === `${AWAY} · there`), 'the storage of a relative notes folder is disconnected, and the home has a folder of that name: nothing is written there, the copy is behind, and it goes to its place once the storage is back', up);
  ok(['door', 'door-bare', 'door-stored'].every((n) => up[n] === SHUT), '…and while it connects again, and nobody may ask the path: nothing either, the table has the row where it was, and the hub writes there when it hears that the storage is back', up);
  ok(['quick', 'quick-stored'].every((n) => up[n] === `${AWAY} · there`), '…also where it is back within the four seconds that an answer counts for: what was read of the bare folder is asked anew', up);
  const upR = await unplugged(await world('f6e-unplugged', [SOON, [OFF, 'return false;']]), 'gone', ways.gone);
  const upD = await unplugged(await world('f6e-unplugged-door', [SOON, KEPT, ["return k && !(old && k === 'missing') ? k :", 'return k ? k :']]), 'door', ways.door), upK = [await unplugged(await world('f6e-unplugged-kept', [SOON, KEPT]), 'door', ways.door), await unplugged(await world('f6e-unplugged-turn', [SOON, ['if (!bare && !((fact.no', 'if (!((fact.no']]), 'door', ways.door)];
  ok(upR.startsWith('there · elsewhere') && upD.startsWith(`${AWAY} · elsewhere`), 'CONTROLS (the bare folder\'s word counts; it is kept as what the path was, and counts while nobody may ask): the TASK.md is written in the home, in the one while the storage is disconnected, in the other while it connects', [upR, upD]);
  ok(upK.every((y) => y.startsWith(`${AWAY} · no file · true · its row elsewhere`)), 'CONTROLS (kept by a look of the list, or by a conversation\'s read): the table goes on to the home\'s folder meanwhile, and only who writes knows better', upK);
  const upQ = await unplugged(await world('f6e-quick', [[NOW, 'if (fresh(at) && fresh(too)) return this._away(a);']]), 'quick', ways.quick);
  ok(upQ === `${AWAY} · elsewhere`, 'CONTROL (only a storage that is disconnected NOW is asked after): back within the four seconds, the bare folder\'s word sends the file to the home', upQ);
  const readerOf = (rel, cuts) => { loadPatched(rel, cuts); return `require('${path.join(tmp, `patched-${patchN - 1}-${path.basename(rel)}`)}')`; }, SEEN_BY = "this._seen = require('./member-facts.js')";   // (the store, with a reader that is another)
  const upA = [await unplugged(await world('f6e-anew-seen', [[SEEN_BY, `this._seen = ${readerOf('src/member-facts.js', [[' || (f.bare && !away(p))', '']])}`]]), 'quick', ways.quick), await unplugged(await world('f6e-anew-stored', [["require('./storage-facts.js')", readerOf('src/storage-facts.js', [[' || (f.bare && !away(payload.path))', '']])]]), 'quick-stored', ways['quick-stored'])];
  ok(upA.every((y) => y === `${AWAY} · no file`), 'CONTROLS (either reader waits its four seconds): what the hub hears then writes nothing', upA);
  /** the looks at a relative notes row are out as its storage goes, or comes: one lands while it is away (`door`: nobody may ask it any more, else it is disconnected), or (`early`) found the bare folder and lands when the storage is back;
   *  `queued`: it was asked for while the storage stood, and had to wait for its turn; `stored`: the storage's own answers are asked beside */
  const landsLate = async (V, n, { door = false, early = false, queued = false, stored = false } = {}) => {
    const r = await notesOf(V, `lands-${n}`), { T, g, base, NOTES } = r, x = [r.wrote()], was = T._isPathShadowed, clock = Date.now, rd = T._mirrorFs(), { call } = rd, gate = [], hung = queued ? ['one', 'two'].map((d) => V.dir(`lands-${n}-${d}`)) : [], mine = (p) => p === base || p.startsWith(`${base}/`); let hold = false, open = () => { };
    rd.call = (op, q, o) => { if (!hold || op !== 'stat' || !mine(q.path)) return call(op, q, o); const found = early ? call(op, q, o).then((v) => ({ v }), (e) => ({ e })) : null; return new Promise((go) => { gate.push(go); }).then(() => (found ? found.then(({ v, e }) => { if (e) throw e; return v; }) : call(op, q, o))); };
    const goes = () => { fs.renameSync(base, `${base}-out`); if (door) open = closed(base); else T._isPathShadowed = (p) => (mine(p) ? { id: 'placed' } : null); }, back = () => { fs.renameSync(`${base}-out`, base); T._isPathShadowed = was; open(); open = () => { }; }, land = async () => { hold = false; for (const go of gate.splice(0)) go(); await settled(); };
    fs.mkdirSync(path.join(T._home, 'notes')); if (stored) { SP.setRoots([{ root: base, kind: 'storage', name: 'placed' }]); await r.change(); x[0] = r.wrote(); }
    try {
      Date.now = () => clock() + 5000; for (const p of hung) { V.late.add(p); T._seen.kind(p); } if (early && !queued) goes(); hold = true; await r.change(); if (queued) { goes(); await V.land(...hung); await settled(); } else if (!early) { goes(); await land(); }
      T._resCache?.clear(); x.push(gate.length ? 'out' : 'in', r.wrote(), T.view(g).ctxRes[2].abs === NOTES ? 'its row there' : 'its row elsewhere'); back(); if (early) await land(); T.syncAllContextMd(); await settled(); x.push(r.wrote()); return x.join(' · ');
    } finally { hold = false; for (const go of gate.splice(0)) go(); open(); T._isPathShadowed = was; Date.now = clock; rd.call = call; V.late.clear(); if (stored) SP.setRoots([]); r.over(); }
  };
  const outs = { shut: { door: true }, gone: {}, early: { early: true }, queued: { early: true, queued: true }, 'gone-stored': { stored: true }, 'early-stored': { early: true, stored: true } }, ll = {}; for (const n of Object.keys(outs)) ll[n] = await landsLate(E, n, outs[n]);
  const LATE_IN = (row) => `there · in · no file · its row ${row} · there`, EARLY_IN = 'there · out · no file · its row there · there';
  ok(ll.shut === LATE_IN('there') && ['gone', 'gone-stored'].every((n) => ll[n] === LATE_IN('elsewhere')), 'a look that was out as the storage of a notes folder went, and found nothing there: no answer for who writes, neither while the storage is away (disconnected, or closed to everybody) nor once it is back; and only of a disconnected one the table shows what its bare folder says', ll);
  ok(['early', 'queued', 'early-stored'].every((n) => ll[n] === EARLY_IN), '…nor one that went out while it was away and lands when it is back, also where it was asked for before that and waited for its turn', ll);
  const cutSeen = async (n, cut) => landsLate(await world(`f6e-lands-${n}`, [[SEEN_BY, `this._seen = ${readerOf('src/member-facts.js', [cut])}`]]), n, outs[n]), cutStored = async (n, cut) => landsLate(await world(`f6e-lands-${n}`, [["require('./storage-facts.js')", readerOf('src/storage-facts.js', [cut])]]), n, outs[n]);
  const llR = [await landsLate(await world('f6e-lands-shut', [[OFF, 'return !!this._shadowOf(p);']]), 'shut', outs.shut), await cutSeen('gone', ['(off || !!away(p)); try', 'off; try']), await cutSeen('early', ['(off || !!away(p)); try', '!!away(p); try']), await cutSeen('queued', ["let off = false;   // (its storage was away as this read went out: it may have waited its turn)\n    f.inflight = turn().then(() => { off = op === 'stat' && !!away(p); return", "const off = op === 'stat' && !!away(p);\n    f.inflight = turn().then(() => { return"]), await cutStored('gone-stored', ['(off || !!away(payload.path));', 'off;']), await cutStored('early-stored', ['(off || !!away(payload.path));', '!!away(payload.path);'])];
  ok(llR.every((y) => y.endsWith(' · elsewhere')), 'CONTROLS (a closed door is no storage that is away; only as the look goes out; only as it lands; as it is asked for and not as it goes out; and the first two of a storage\'s own answers): the TASK.md goes to the home', llR);
  const stranded = async (V) => {   // the storage has no such folder, and the row means the home's; the bare folder has one of its own (what a writer once left there)
    const r = await notesOf(V, 'stranded'), { T, base, NOTES } = r, x = [r.wrote()], was = T._isPathShadowed, clock = Date.now; let dt = 5000; fs.mkdirSync(path.join(T._home, 'notes')); r.away();
    try { Date.now = () => clock() + dt; await r.change(); x.push(r.wrote()); dt = 10000; fs.renameSync(base, `${base}-out`); fs.mkdirSync(NOTES, { recursive: true }); T._isPathShadowed = (p) => (p === base || p.startsWith(`${base}/`) ? { id: 'placed' } : null); await r.change(); T._resCache?.clear(); T.view(r.g); await settled(); x.push(r.wrote()); fs.rmSync(base, { recursive: true }); fs.renameSync(`${base}-out`, base); T._isPathShadowed = was; T.syncAllContextMd(); await settled(); x.push(r.wrote()); return x.join(' · '); } finally { T._isPathShadowed = was; Date.now = clock; r.over(); }
  };
  const sr = [await stranded(E), await stranded(await world('f6e-stranded', [[SEEN_BY, `this._seen = ${readerOf('src/member-facts.js', [["f.bare = op === 'stat' && (off", "f.bare = op === 'stat' && o.v === 'missing' && (off"]])}`]]))];
  ok(sr[0] === 'there · elsewhere · no file · elsewhere' && sr[1] === 'there · elsewhere · no file · there', 'nor does a folder count that stands in the bare one alone: once the storage is back the TASK.md goes where the row means; CONTROL (only «not there» says nothing): that folder is made anew in the storage', sr);
  const turnLands = async (V, early) => {   // the same of a conversation's own read: its answer is no last word of the path either, which counts when nobody may ask it
    const r = await notesOf(V, `turn-lands-${early ? 'early' : 'late'}`), { T, g, base, NOTES } = r, k = V.talk(r.cwd), was = T._isPathShadowed, rd = T._mirrorFs(), { call } = rd, gate = []; await k.start(); await settled(); fs.mkdirSync(path.join(T._home, 'notes'), { recursive: true }); let hold = true, open = () => { };
    rd.call = (op, q, o) => { if (!hold || op !== 'contextRow' || q.path !== base) return call(op, q, o); const found = early ? call(op, q, o) : null; return new Promise((go) => { gate.push(go); }).then(() => found || call(op, q, o)); };
    const goes = () => { fs.renameSync(base, `${base}-out`); T._isPathShadowed = (p) => (p === base || p.startsWith(`${base}/`) ? { id: 'placed' } : null); }, back = () => { fs.renameSync(`${base}-out`, base); T._isPathShadowed = was; }, land = async () => { hold = false; for (const go of gate.splice(0)) go(); await settled(); };
    try { if (early) goes(); await k.prompt(); const n = gate.length; if (early) back(); else goes(); await land(); if (!early) back(); open = closed(base); T._resCache?.clear(); return `${n > 0} ${T.view(g).ctxRes[2].abs === NOTES ? 'there' : 'elsewhere'}`; } finally { hold = false; for (const go of gate.splice(0)) go(); open(); T._isPathShadowed = was; rd.call = call; r.over(); }
  };
  const tl = [await turnLands(E, false), await turnLands(E, true), await turnLands(await world('f6e-turn-late', [['bare: off || this._away(abs)', 'bare: off']]), false), await turnLands(await world('f6e-turn-early', [['bare: off || this._away(abs)', 'bare: this._away(abs)']]), true)];
  ok(tl[0] === 'true there' && tl[1] === 'true there', 'and what a conversation\'s own read finds that was out as the storage went, or went out while it was away, is not kept as what the path was: while nobody may ask it, its row stays there', tl);
  ok(tl[2] === 'true elsewhere' && tl[3] === 'true elsewhere', 'CONTROLS (only as it goes out; only as it lands): the row goes on to the home\'s folder', tl.slice(2));
  const reallyGone = async (V) => {   // the folder over the notes folder is gone while its storage stands, and then nobody may ask that storage
    const r = await notesOf(V, 'really'), { T, g, base } = r, x = [r.wrote()]; fs.mkdirSync(path.join(T._home, 'notes')); fs.renameSync(base, `${base}-out`); await r.change(); x.push(r.wrote()); const open = closed(base);
    try { await r.change(); x.push(r.wrote(), !!(T.mirrorStateOf(g, Date.now() + 60000) || {}).behind); } finally { open(); } T.syncAllContextMd(); await settled(); x.push(r.wrote()); r.over(); return x.join(' · ');
  };
  const rg = [await reallyGone(Soon), await reallyGone(await world('f6e-really', [SOON, ["return k && !(old && k === 'missing') ? k :", 'return k ? k :']]))];
  ok(rg[0] === 'there · elsewhere · no file · true · elsewhere' && rg[1].startsWith('there · elsewhere · elsewhere'), 'a folder that was really not there when it could be asked: the row goes on to the next one of its name, but for as long as nobody may ask nobody writes, for it may be there by now; CONTROL (that last word counts)', rg);
  const cameBack = async (V) => { const r = await notesOf(V, 'came'), { T, g } = r, x = [r.wrote()]; r.away(); await r.change(); x.push(r.wrote(), String(T.mirrorStateOf(g, Date.now() + 60000))); r.back(); T._resCache?.clear(); T.list(); await settled(); x.push(r.wrote()); r.over(); return x.join(' · '); };
  const cm = [await cameBack(Soon), await cameBack(await world('f6e-came', [SOON, ['else if (now.all && !now.dir) owed.set(', 'else if (false) owed.set(']]))];
  ok(cm[0] === 'there · no file · null · there' && cm[1] === 'there · no file · null · no file', 'a change made while the notes folder stands nowhere is written as soon as a look finds it again; CONTROL (forgotten): not before the next change', cm);
  const mvW = await cameBack(await world('f6e-moved-waited', [SOON, ['const asked = (w && w.asked) || Date.now()', 'const asked = w ? 1 : Date.now()']]));
  ok(mvW.startsWith('there · there'), '…CONTROL (after one wait any answer counts, however old): that change goes to the place where the folder stood', mvW);
  const waitedLong = async (V) => {   // a folder that hangs keeps the whole table waiting, and the notes folder is moved meanwhile
    const r = await notesOf(V, 'long'), { T, g } = r, D = V.dir('long-dead', 'x-one.md'), x = [r.wrote()], clock = Date.now; V.late.add(D); T.update(g, { ctx: [...T.get(g).ctx, { path: D, tell: 'names' }] }); await settled(); x.push(r.wrote()); r.away();
    try { Date.now = () => clock() + 5000; await V.fail(); await settled(); x.push(r.wrote()); } finally { Date.now = clock; V.late.clear(); await V.land(); r.over(); } return x.join(' · ');
  };
  const wl = [await waitedLong(E), await waitedLong(await world('f6e-long', [['asked: place.length ? asked : 0,', 'asked,']]))];
  ok(wl[0] === 'there · no file · no file' && wl[1] === 'there · no file · there', '…and one that is moved while another row of its table is waited for: its place is judged behind that wait; CONTROL (by what was known before it): it is made anew', wl);
  const firstLook = async (V) => {   // the hub just began: a relative row is looked at only once its base answered
    const T = V.tasks, cwd = await V.place('thin'), A = V.dir('thin-notes'), S = V.dir('thin-notes/sub', 's-one.md'), texts = []; let g = null; T._home = V.dir('thin-home'); T._queueMirror = (id, d, text) => { if (id === g) texts.push(text.includes(`- ${S}/ — `)); };   // (its mark of a folder: it was read)
    g = V.group('Thin', cwd, { path: A, tell: 'names', tags: ['notes'] }, 'sub'); await settled(); delete T._queueMirror; return texts.join();
  };
  const fl = [await firstLook(E), await firstLook(await world('f6e-thin', [['place.length ? place : now.first || [];', 'place;']]))];
  ok(fl[0] === 'true' && fl[1] === 'false', 'the first TASK.md after a start waits for the first look at a relative row too, and says where it points; CONTROL (only for its own place): the row stands there as one that nobody has read, until the next change', fl);
  const setBack = async (V) => {   // the clock of this machine goes back an hour
    const r = await notesOf(V, 'clock'), x = [r.wrote()], clock = Date.now; r.away(); try { Date.now = () => clock() - 3600000; await r.change(); x.push(r.wrote()); r.back(); Date.now = () => clock() - 3590000; await r.change(); x.push(r.wrote()); } finally { Date.now = clock; r.over(); } return x.join(' · ');
  };
  const sb = [await setBack(E), await setBack(await world('f6e-clock', [['fresh = (at) => at > from && at <= now', 'fresh = (at) => at > from']]))];
  ok(sb[0] === 'there · no file · there' && sb[1].startsWith('there · there'), 'the clock is set back an hour: a folder that was moved is not made anew, and one that is back is written to; CONTROL (an answer from the hour ahead counts): it is made anew', sb);
  const laidAhead = async (V) => {   // …and a table that was laid in the hour ahead is laid anew
    const r = await notesOf(V, 'laid'), { T, g, NOTES } = r, clock = Date.now, at = () => (T.view(g).ctxRes[2].abs === NOTES && T.view(g).ctxRes[2].kind === 'dir' ? 'there' : 'not there'), x = [];
    try { Date.now = () => clock() + 3600000; T._resCache?.clear(); T.view(g); await settled(); x.push(at()); Date.now = clock; r.away(); at(); await settled(); x.push(at()); } finally { Date.now = clock; r.over(); } return x.join(' · ');
  };
  const lAhead = [await laidAhead(E), await laidAhead(await world('f6e-laid', [['Math.abs(Date.now() - h.at) < 4000', 'Date.now() - h.at < 4000']]))];
  ok(lAhead[0] === 'there · not there' && lAhead[1] === 'there · there', '…and the list of the groups lays its tables anew, and sees that a folder went; CONTROL (a table of the hour ahead counts): for an hour it does not', lAhead);
  const cbC = [await comesBack(E, -3600000, 'back-hour'), await comesBack(await world('f6e-back-hour', [[SEEN_BY, `this._seen = ${readerOf('src/member-facts.js', [[' || f.retryAt - t > backoffMaxMs', '']])}`]]), -3600000, 'back-hour')];
  ok(cbC[0].x === '0,1,1' && cbC[1].x === '0,0,0', '…and a look that had failed just before that is made again, though its next one was set for an hour ahead; CONTROL (its hour is waited for): it is not', cbC);
  const manyRows = async (V) => {   // more paths than are kept by number: what each was is kept for as many as are asked for, and the oldest is still known when nobody may ask it
    const r = await notesOf(V, 'many'), { T, g, base, NOTES } = r; T.update(g, { ctx: [...T.get(g).ctx, ...[1, 2, 3, 4].map((n) => ({ path: V.dir(`many-${n}`), tell: 'note' }))] }); await settled(); const open = closed(base);
    try { T._resCache?.clear(); const y = T.view(g).ctxRes[2]; return `${y.abs === NOTES ? 'there' : 'elsewhere'} ${y.kind}`; } finally { open(); r.over(); }
  };
  const KEEP_TWO = ['ROWS_KEPT = 1024', 'ROWS_KEPT = 2'], my = [await manyRows(await world('f6e-many', [KEEP_TWO])), await manyRows(await world('f6e-many-two', [KEEP_TWO, ['Math.max(ROWS_KEPT, this._seen.size())', 'ROWS_KEPT']]))];
  ok(my[0] === 'there blocked' && my[1] !== my[0], 'what a path was is kept for every path that is asked for: with more of them than the number that is kept anyway, a row over a storage that nobody may ask stays where it was; CONTROL (that number alone): its place is not known', my);
  const inATurn = async (cuts) => {   // how many of five hundred looks land in one turn of the loop where the reader answers each at once (counted, no time is measured)
    let n = 0, was = 0, most = 0; const F = loadPatched('src/member-facts.js', cuts).create({ reader: () => ({ call: async () => ({ isDirectory: true }) }), most: 2, onRead: () => { n++; } }); for (let i = 0; i < 500; i++) F.kind(`/at-once/${i}`);
    for (let i = 0; i < 500 && n < 500; i++) { await new Promise((r) => setImmediate(r)); most = Math.max(most, n - was); was = n; } return { n, most };
  };
  const tw = [await inATurn([]), await inATurn([['else if (++gone % 16) go();', 'else if (true) go();']])];
  ok(tw[0].n === 500 && tw[0].most <= 32 && tw[1].n === 500 && tw[1].most === 500, 'the looks of a long list that are answered at once: no more than 32 of 500 land in one turn of the loop, and all of them land; CONTROL (each begins as its place is free): all 500 in one turn', tw);
  const behindLong = async (V) => {   // the disk under the notes folder gives no answer, half a minute after half a minute
    const T = V.tasks, cwd = await V.place('long-behind'), base = V.dir('long-behind-base'), clock = Date.now, t0 = clock(), x = []; let dt = 0; V.late.add(base); const g = V.group('Behind', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }), says = () => !!(T.mirrorStateOf(g) || {}).behind; await settled();
    try { Date.now = () => t0 + dt; await V.fail(); await settled(); x.push(says()); for (const s of [31, 62]) { dt = s * 1000; fire(T._mdLater); await settled(); x.push(V.held.filter((h) => h.path === base).length, says()); await V.fail(); await settled(); x.push(says()); } } finally { Date.now = clock; V.late.clear(); await V.land(); T.update(g, { ctx: [] }); await settled(); }
    return x.join();
  };
  const bLong = [await behindLong(E), await behindLong(await world('f6e-behind', [['was && !was.nowhere ? was.since : (m0', '(m0']]))];
  ok(bLong[0] === 'false,1,true,true,1,true,true' && bLong[1].startsWith('false,1,false'), 'a TASK.md whose place nobody can say for a minute: the answer to a progress says that the copy is behind, also while it is looked at again; CONTROL (each look begins the wait anew): not', bLong);
  const behindAhead = async (V) => {   // …and it began to wait in the hour ahead, before the clock was set back
    const T = V.tasks, cwd = await V.place('ahead-behind'), base = V.dir('ahead-behind-base'), clock = Date.now, says = () => !!(T.mirrorStateOf(g, clock() + 60000) || {}).behind; let g = null; V.late.add(base);
    try { Date.now = () => clock() + 3600000; g = V.group('Ahead', cwd, { path: base, tell: 'note' }, { path: 'notes', tell: 'names', tags: ['notes'] }); await settled(); await V.fail(); await settled(); Date.now = clock; T.update(g, { objective: 'the clock is right again' }); await settled(); return says(); } finally { Date.now = clock; V.late.clear(); await V.land(); T.update(g, { ctx: [] }); await settled(); }
  };
  const bAhead = [await behindAhead(E), await behindAhead(await world('f6e-behind-ahead', [['since = Math.min(asked, was && !was.nowhere ? was.since : (m0 && m0.since) || asked)', 'since = was && !was.nowhere ? was.since : (m0 && m0.since) || asked']]))];
  ok(bAhead[0] === true && bAhead[1] === false, '…also where its wait began in the hour ahead of a clock that was set back; CONTROL (that hour counts): for an hour it is not said', bAhead);
  const shutDoor = async (V) => {   // a write failed, and when it is tried again nobody may ask the mount it goes to
    const T = V.tasks, cwd = await V.place('shut-md'), S = V.dir('shut-md-notes'), tried = []; T._mirrorIo = () => ({ mkdir: async (p) => { tried.push(p); throw Object.assign(new Error('no room'), { code: 'EIO' }); } });
    const g = V.group('Shut', cwd, { path: S, tell: 'names', tags: ['notes'] }), of = () => tried.filter((p) => p.startsWith(`${S}/`)).length, again = async () => { fire((T._mirror.get(g) || {}).retry); await settled(); return of(); }; await settled(); const x = [of()], open = closed(S);
    try { x.push(await again()); } finally { open(); } x.push(await again()); delete T._mirrorIo; return x.join();
  };
  const sd = [await shutDoor(E), await shutDoor(await world('f6e-shut-md', [[' if (m.want && !m.inflight && !m.retry && this._mirror.get(id) === m) this._mirrorAgain(id);', '']]))];
  ok(sd[0] === '1,1,2' && sd[1] === '1,1,1', 'a write that failed, and meets a closed mount when it is tried again: it is not made there, and is tried once more half a minute later; CONTROL: nobody comes back to it', sd);
  const redrawn = async (V) => {   // a group whose notes folder stands nowhere, one whose notes are on another machine, and a storage that gets a file, and then goes
    const T = V.tasks, cwd = await V.place('nowhere'), S = V.dir('nowhere-store', 'n-one.md'), clock = Date.now, { _onSeen } = T; let dt = 0, n = 0; const ids = [V.group('Nowhere', cwd, { path: 'no-such-notes', tell: 'names', tags: ['notes'] }), V.group('Far notes', cwd, { path: 'far::/srv/notes', tell: 'names', tags: ['notes'] })]; await settled();
    const x = [ids.map((id) => T._mdOwed.has(id)).join('+')], ask = async () => { dt += 5000; n = 0; T._facts.get('stat', { path: S }); T._facts.get('contextFiles', { path: S, cap: 10 }); await settled(); return n; }; T._onSeen = () => { n++; };
    try { SP.setRoots([{ root: S, kind: 'storage', name: 'placed' }]); Date.now = () => clock() + dt; await ask(); fs.writeFileSync(path.join(S, 'n-two.md'), 'more'); x.push(await ask()); fs.rmSync(S, { recursive: true }); x.push(await ask()); } finally { SP.setRoots([]); Date.now = clock; T._onSeen = _onSeen; } return x.join();
  };
  const rd = [await redrawn(E), await redrawn(await world('f6e-redrawn', [["op === 'stat' && this._mdOwed && this._mdOwed.size && standsAs(v) !== standsAs(was)", 'this._mdOwed && this._mdOwed.size'], ["if (x.kind === 'remote') return { dir: null };", '']]))];
  ok(rd[0] === 'true+false,0,1' && /^true\+true,[1-9]/.test(rd[1]), 'a file more in a storage does not make the list of all groups anew where a TASK.md waits for its folder, and one that is on another machine waits for none; what stands there no more does; CONTROL (any answer that differs)', rd);
  const mountsOnce = async (V) => { const r = await notesOf(V, 'mounts'), { T, g } = r, was = T._isPathShadowed, steps = []; T._isPathShadowed = (_p, step) => { steps.push(step); return null; }; try { T.notesNow(g); } finally { T._isPathShadowed = was; } await settled(); r.over(); return [steps.length > 1 && steps.every((s) => !!s && typeof s === 'object'), new Set(steps).size].join(); };
  const mo = [await mountsOnce(E), await mountsOnce(await world('f6e-mounts', [['(this._mountsNow ||= (', '(this._mountsNow = (']]))];
  ok(mo[0] === 'true,1' && mo[1].startsWith('true,') && mo[1] !== 'true,1', 'one question of where the notes folder is reads the mounts once, however many paths it asks after; CONTROL: once for each', mo);
  const justBegan = async (V) => { const T = V.tasks, cwd = await V.place('began'), S = V.dir('began-words', ...NAMES), k = (V.group('Began', cwd, { path: S, tell: 'note' }), V.talk(cwd)); await settled(); T._seen.clear(); return { S, o: await k.show({ full: '1' }) }; };
  const jb = await justBegan(E), jbR = await justBegan(await world('f6e-began', [['this.inTurn(() => this._toldRows(t)).filter(', 'this._toldRows(t).filter(']]));
  ok(lists(jb.o, jb.S) && says(jbR.o, jbR.S, NOT_IN), 'the list of every file at a hub that has just begun: a folder that is told by its words alone and answers at once has its files; CONTROL (its table laid over what the list of all groups knows): «not read in time»', [...saidOf(jb.o), ...saidOf(jbR.o)]);
  const inFlight = async (V, newer) => {   // a write hangs, its folder is moved, and it is given up; `newer`: a second change waited behind it
    const r = await notesOf(V, `flight-${newer ? 'two' : 'one'}`), { T, g, NOTES } = r, made = []; let end = () => { }; r.over(); T._mirrorIo = () => ({ mkdir: (p) => new Promise((_go, no) => { if (p.startsWith(`${NOTES}/`)) { made.push(p); end = no; } }) });
    try { await r.change(); if (newer) await r.change(); r.away(); T._resCache?.clear(); T.list(); await settled(); end(Object.assign(new Error('late'), { code: 'MIRROR_TIMEOUT' })); await settled(); const then = made.length; if (!newer) { r.back(); fire((T._mirror.get(g) || {}).retry); await settled(); } return [then, made.length].join(); } finally { delete T._mirrorIo; }
  };
  const Flight = await world('f6e-flight', [SOON]), FlightOld = await world('f6e-flight-old', [SOON, ['if (!t) { this._mirror.delete(id); return; }', 'if (!t || this.contextDirOf(t) !== contextDir) return;'], ['if (m.want) this._mirrorNext(id);', 'if (m.want) this._runMirror(id);']]);
  const fy = [await inFlight(Flight, false), await inFlight(Flight, true), await inFlight(FlightOld, false), await inFlight(FlightOld, true)];
  ok(fy[0] === '1,2' && fy[1] === '1,1', 'a write that hangs and is given up after its folder was moved: it is tried again and lands once the folder is back; and a newer one that waited behind it asks where it goes, and makes nothing anew', fy);
  ok(fy[2] === '1,1' && fy[3] === '2,2', 'CONTROLS (dropped where the table cannot say its place in that moment; the newer one sent to its old place): it is never written; the folder is made anew', fy.slice(2));
  /** the copies to another machine: `round()` = a conversation there begins a turn, `minute()` = the hub's own round of each minute; one entry in `sent` for each copy that is begun */
  const copier = (mod, tasks2) => {
    const sent = [], far = { host: 'far', cwd: '/' }, back = global.setInterval; let minute = null, api; global.setInterval = (f, ms) => { if (ms === 60000) minute = f; return 0; };
    try { api = mod.ctxSync({ tasks: { groupsForSession: () => [{ id: 'g' }], view: () => ({ id: 'g', contextDir: '/x' }), ...tasks2 }, hosts: () => ({ get: () => ({ id: 'far', name: 'far' }), homeDir: async () => { sent.push(1); return null; } }), activeSessions: new Map([['K', far]]), integrationEnabled: () => true, serverNotice: () => { }, sessionStatusKey: () => 'k' }); } finally { global.setInterval = back; }
    const then = (f) => async () => { f(); await quiet(); return sent.length; }; return { sent, minute: then(() => minute()), round: then(() => api.scheduleCtxSync(far, 'K')) };
  };
  const WIRED = 'src/server/task-groups-wiring.js';
  const oneCopy = async (mod) => {   // one copy for each group and machine waits, however many rounds ask for it
    let asks = 0, go = null, done = false; const wait = new Promise((r) => { go = r; }), c = copier(mod, { notesNow: () => { asks++; return done ? { dir: '/x' } : { out: [wait] }; } });
    for (let i = 0; i < 3; i++) await c.round(); const n = asks; done = true; go(); await quiet(); const first = c.sent.length; return [n, first, await c.round()].join();
  };
  const jn = [await oneCopy(WIRING), await oneCopy(loadPatched(WIRED, [['if (_ctxLooks.has(key)) return;', '']]))];
  ok(jn[0] === '1,1,2' && jn[1].startsWith('3,'), 'a copy that waits for the looks at its folder is asked for once, however many minutes pass, and the next one after it goes as ever; CONTROL: each round adds one that waits', jn);

  const minutes = async (mod) => { let dir = null; const c = copier(mod, { notesNow: () => ({ dir }) }), x = [await c.minute()]; dir = '/x'; x.push(await c.minute()); return x.join(); };   // the notes folder was moved, and is back
  const mi = [await minutes(WIRING), await minutes(loadPatched(WIRED, [['          seen.add(k);\n          copyWhereItIs(h, g);', '          seen.add(k);\n          syncRemoteGroupCtx(h, g);']]))];
  ok(mi[0] === '0,1' && mi[1] === '1,2', 'the hub\'s own round of each minute asks where the folder is as well: none while it stands nowhere; CONTROL (by the table, as before): it is made anew over there', mi);
  const wholePath = async (mod, n) => {   // a notes folder named by its whole path, on a storage that a person disconnects
    const T = E.tasks, cwd = await E.place(n), S = E.dir(`${n}-notes`, 'w-one.md'), g = E.group('Whole path', cwd, { path: S, tell: 'names', tags: ['notes'] }), was = T._isPathShadowed, c = copier(mod, { groupsForSession: () => [T.get(g)], view: (id) => T.view(id), notesNow: (...a) => T.notesNow(...a) }); await settled();
    const x = [await c.round()]; await settled(); T._isPathShadowed = (p) => (p === S || p.startsWith(`${S}/`) ? { id: 'placed' } : null); try { await c.round(); await c.minute(); await settled(); x.push(c.sent.length); } finally { T._isPathShadowed = was; } await c.minute(); await settled(); x.push(c.sent.length); return x.join();
  };
  const wp = [await wholePath(WIRING, 'whole-path'), await wholePath(loadPatched(WIRED, [['now.dir && !now.shadow', 'now.dir']]), 'whole-path-old')];
  ok(wp[0] === '1,1,2' && wp[1] === '1,3,4', '…and none is made to or from the bare folder of a storage that is disconnected; CONTROL (its path is enough): each round fills it with what the other machine has', wp);
  const noAnswer = async (mod) => {   // the question itself fails
    const said = [], lost = [], { warn } = console, on = (e) => { lost.push(e && e.code); }, c = copier(mod, { notesNow: () => { throw Object.assign(new Error('no place'), { code: 'ENOPLACE' }); } }); process.on('unhandledRejection', on); console.warn = (...a) => { said.push(a.join(' ')); };
    try { await c.round(); await c.minute(); } finally { console.warn = warn; process.off('unhandledRejection', on); } return [said.filter((l) => l.includes('ENOPLACE')).join(' | '), lost.length, c.sent.length];
  };
  const noA = [await noAnswer(WIRING), await noAnswer(loadPatched(WIRED, [['catch (e) { failSaid(key, h, g, e); } finally { _ctxLooks', 'finally { _ctxLooks']]))];
  ok(noA[0].join() === '[ctx-sync] group g on machine far: ENOPLACE,0,0' && noA[1][0] === '' && noA[1][1] === 2, 'where that question fails the journal has it once, by its cause; CONTROL: nobody takes the failure', noA);

  // ── the hub itself always reads beside its main thread: the synchronous road is a suite's and an embedded store's ──
  const srcAt = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8'), wiring = srcAt('src/server/task-groups-wiring.js'), hub = srcAt('server.js');
  ok(/new TaskGroupManager\(\{[\s\S]*?mirrorFs: \(\) => app\.locals\.safeFs \|\| null,/.test(wiring) && /^    onSeen: \(\) => taskFanout\.note\(\[\]\),/m.test(wiring) && wiring.split('new TaskGroupManager(').length === 2 && !/new TaskGroupManager\(/.test(hub) && /^  app\.locals\.safeFs = new SafeFs\(\{/m.test(hub) && hub.indexOf('app.locals.safeFs = new SafeFs({') < hub.indexOf('createStore({'), 'the hub makes its one store with the reader of its files doors, which it makes first, and sends the pages what that reader\'s answers move');
  for (const V of worlds) V.close();
}

// ════════ §6d A CODEX CONVERSATION THAT COMPACTED (主开发 r18315), AND AN OPENCODE ONE (row B-c19d) ════════
// Codex keeps the person's own messages and a summary; the texts of the groups are a developer's, and go. A chat tells the hub so in its records (the wrapper's
// `context_compacted`, written as the program's own item ends), a terminal by its start hook; neither was heard for this, and the groups counted as told for good.
console.log('§6d a Codex or an OpenCode conversation that compacted: what it was told counts as not told, and the next turn tells it, once');
{
  const TC = require('../src/turn-carry.js'), { itemToRecords } = require('../src/codex-thread-read.js'), { createMessageManager } = require('../src/normalizers.js'), { chatHarnessIds, harnessOf, has: hasHarness } = require('../src/harnesses');
  const READER = 'src/server/stdout/codex-events.js', ROUTE = 'src/agent-routes.js', HEARD = 'SEEN.compacted(session, payload.item_id, msg.timestamp)';
  // boot-restore's REAL reading of a wrapper's buffer into the session it brings back (its two sources evaluated, as sessionFromMeta's above)
  const srcOf = (name) => (brSrc.match(new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n\\}\\n`)) || [''])[0], lastCompactionOf = new Function(`${srcOf('lastCompactionOf')}\nreturn lastCompactionOf;`)(), awrSrc = srcOf('applyWrapperRead'), TAKES = 'if (c && compacted(session, c.id, c.at))', KEEPS = 'patchSessionMeta?.(session.sockName, kept, { owner: id })?.catch?.(() => { });';
  let store = null; const patch = (sock, o) => { store.writeSessionMeta(sock, { ...(store.readSessionMeta(sock) || {}), ...o }); return Promise.resolve(true); };   // the session record of the talk at hand
  const readsAs = (src) => new Function('require', 'BUFFERS_DIR', 'createMessageManager', 'costSeedOf', 'broadcastToSession', 'compacted', 'lastCompactionOf', 'marksOf', 'patchSessionMeta', 'harnessOf', 'hasHarness', `${src}\nreturn applyWrapperRead;`)((m) => require(path.join(REPO, 'src/server', m)), tmp, createMessageManager, () => null, () => { }, SEEN.compacted, lastCompactionOf, SEEN.marksOf, patch, harnessOf, hasHarness);
  const applyRead = readsAs(awrSrc), applyDeaf = readsAs(awrSrc.replace(TAKES, 'if (false)')), applyOnce = readsAs(awrSrc.replace(KEEPS, ''));
  const { root, cwd, tasks, late, held, land, ask, join, whole, none, START, PROMPT, close } = await lateWorld('f6d');
  const gA = tasks.create({ title: 'Codex notes', objective: 'the first rule of a Codex conversation', ctx: [{ path: cwd, tags: ['discover'], tell: 'note' }] }).id;
  const gB = tasks.create({ title: 'Codex handbook', objective: 'the second rule of a Codex conversation', ctx: [{ path: cwd, tags: ['discover'], tell: 'note' }] }).id;
  const counts = (...maps) => maps.reduce((n, m) => n + Object.keys(m || {}).length, 0), AT = '2026-12-27T09:00:00.000Z', LATER = '2026-12-27T10:00:00.000Z';
  /** a Codex conversation and its hub: prompt() = what its wrapper (a chat) or its prompt hook (a terminal) is answered, start(source) = its start hook, says(type, …) = a record of its stream,
   *  compacts(id, at) = the record of a compaction's end, carried(id) = the confirm of a delivery, again() = the hub started again under it, its buffer not readable; again(applyRead) = and read,
   *  unheard(record) = one that its wrapper wrote while no hub ran, cut() = all it wrote so far is out of its file, a ring that the rest of a long turn fills */
  const talk = (mode, { routesMod = ROUTES, reader = require('../' + READER), at = cwd, host = null, backend = 'codex', ...given } = {}) => {
    const meta = mkMeta(), make = () => mkRig({ ...given, tasks, meta, routesMod }), as = { backend, mode, buffer: '', host };
    let rig = make(), feed = null; const wrote = [], hand = { patch: {} };   // hand: what the start's late road holds of the record, and writes over it
    const listen = (s) => reader.create({ engine: {}, deliverRef: null, permissionRulesRef: null }).attach(s, 'D', { onData: (cb) => { feed = cb; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, updateSessionTodos() { }, readSessionMeta: meta.readSessionMeta, writeSessionMeta: (k, v) => meta.writeSessionMeta(k, v), patchSessionMeta: (...a) => { store = meta; return patch(...a); } });
    listen(Object.assign(join(rig, meta, 'D', at), as));
    const k = {
      meta, hand, s: () => rig.activeSessions.get('D'), cut: () => { wrote.length = 0; },
      marked: () => counts(k.s()._groupSeenAt, k.s()._ctxSig, k.s()._groupSnap), kept: () => { const m = meta.readSessionMeta('sock-D').seenMarks || {}; return counts(m.groupSeenAt, m.ctxSig, m.snap); },
      prompt: async (o) => (await ask(rig, PROMPT, 'D', o)).context, asked: (o) => ask(rig, PROMPT, 'D', { confirm: true, ...o }), start: async (source) => (await ask(rig, START, 'D', { source })).context,
      feeds: (r) => { k.unheard(r); hush(() => feed(JSON.stringify(r) + '\n')); }, unheard: (r) => { wrote.push(JSON.stringify(r)); }, says: (type, more = {}, when = AT) => k.feeds({ timestamp: when, type: 'event_msg', payload: { type, ...more } }),
      compacts: (id = 'cmp_1', when = AT) => k.says('context_compacted', { item_id: id, source: 'item' }, when),
      carried: (delivery) => hush(() => rig.routes[`POST ${TC.CONFIRM_ROUTE}`]({ headers: { authorization: 'Bearer vsst_D' }, query: {}, body: { delivery } }, { json: () => { }, status() { return this; } })),
      again: (reads = null) => {
        rig = make(); const was = meta.readSessionMeta('sock-D') || {}, s = Object.assign(sessionFromMeta(was, { sockName: 'sock-D', backend: 'codex' }), as); rig.activeSessions.set('D', s);
        store = meta; if (reads) reads(s, 'D', was, { sessionMode: mode, savedBuffer: wrote.join('\n') + '\n', wrapperObs: null, wrapperHeld: null, restoreBuf: null }, hand); listen(s);
      },
    };
    return k;
  };
  const short = (xs) => xs.map((x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').slice(0, 110) : x)), told = (xs) => xs.map((x) => (whole(x, gA, gB) ? 'whole' : none(x) ? '-' : 'part')).join(' ');
  const Deaf = loadPatched(READER, [["payload.source === 'item' && payload.item_id", 'false && payload.item_id']]);

  // ── a chat: the record of a compaction's end, between two turns or in the middle of one ──
  const chat = async (o, { within = false } = {}) => {
    const k = talk('chat', o), x = [await k.prompt(), await k.prompt()];
    if (within) k.says('task_started', { turn_id: 't-3' });
    k.compacts(); const left = k.marked();
    if (within) k.says('task_complete', { turn_id: 't-3' });
    x.push(await k.prompt(), await k.prompt()); return { t: told(x), left, x };
  };
  const c1 = await chat(), c2 = await chat({}, { within: true }), cR = await chat({ reader: Deaf });
  ok(c1.t === 'whole - whole -' && c1.left === 0, 'a chat whose records tell of a compaction: both groups count as not told, the next turn tells both whole and the one after it nothing', { ...c1, x: short(c1.x) });
  ok(c2.t === 'whole - whole -' && c2.left === 0, '…one that compacts in the middle of a turn: the marks go at once, and the next turn tells both', { ...c2, x: short(c2.x) });
  ok(cR.t === 'whole - - -' && cR.left > 0, 'CONTROL (the record not heard, as before): the hub goes on taking both as told, and nothing tells them again', { ...cR, x: short(cR.x) });

  // ── once a compaction ──
  const once = async (o) => {
    const k = talk('chat', o), x = [await k.prompt()]; k.compacts(); x.push(await k.prompt());
    k.compacts(); x.push(await k.prompt()); k.compacts('cmp_2', LATER); x.push(await k.prompt()); k.compacts('cmp_2', '2026-12-27T11:00:00.000Z'); x.push(await k.prompt(), await k.prompt()); return { t: told(x), x };
  };
  const o1 = await once(), oR = await once({ reader: loadPatched(READER, [[HEARD, '(SEEN.forget(session, null, { taught: true }), true)']]) });
  const twoAgain = async (o) => { const k = talk('chat', o), x = [await k.prompt()]; k.compacts(); x.push(await k.prompt()); k.compacts('cmp_2', LATER); x.push(await k.prompt()); k.again(); k.compacts(); k.compacts('cmp_2', LATER); x.push(await k.prompt(), await k.prompt()); return { t: told(x), same: x[3].includes('<vibespace-task-unchanged>'), x }; };
  const LAST = 'session._compactionHeard !== `${msg.timestamp} ${payload.item_id}` && (SEEN.forget(session, null, { taught: true }), session._compactionHeard = `${msg.timestamp} ${payload.item_id}`)';
  const w1 = await twoAgain(), wR = await twoAgain({ reader: loadPatched(READER, [[HEARD, LAST]]) });
  ok(o1.t === 'whole whole - whole whole -', 'the same record a second time takes back nothing; the next compaction does, and so does one that bears a number used before, written at another moment', { ...o1, x: short(o1.x) });
  ok(oR.t === 'whole whole whole whole whole -', 'CONTROL (every record counts): the groups are told a second time for one compaction', { ...oR, x: short(oR.x) });

  ok(w1.t === 'whole whole whole part -' && w1.same, 'two compactions, each told of since, and a hub that started again reads the records of both once more: neither takes back anything', { ...w1, x: short(w1.x) });
  ok(wR.t === 'whole whole whole whole -', 'CONTROL (compared with the last one alone, by its name): the older of the two counts as new, and then so does the other', { ...wR, x: short(wR.x) });

  // ── the hub started again: behind a compaction nobody was asked about yet, and a record of before that comes once more ──
  const restarted = async (reads, { heardBefore = false, forgets = false, cut = false, reader } = {}) => {
    const k = talk('chat', reader ? { reader } : {}), x = [await k.prompt()]; k.compacts(); if (cut) k.cut(); if (heardBefore) x.push(await k.prompt());
    k.again(reads); if (forgets) delete k.s()._compactionHeard; if (heardBefore) k.compacts();
    x.push(await k.prompt(), await k.prompt()); return { t: told(x), same: x.some((y) => y.includes('<vibespace-task-unchanged>')), x };
  };
  const SAVES = 'Promise.resolve(patchSessionMeta(session.sockName, { seenMarks: SEEN.marksOf(session) }, { owner: id })).catch(() => { });', NoSave = loadPatched(READER, [[SAVES, ';']]);
  const r1 = await restarted(applyRead, { cut: true }), r1R = await restarted(applyRead, { cut: true, reader: NoSave }), r2 = await restarted(applyRead, { heardBefore: true }), r2R = await restarted(null, { heardBefore: true, forgets: true });
  ok(r1.t === 'whole whole -' && !r1.same, 'a compaction that the hub heard, its record pushed out of the wrapper\'s file by the rest of the turn, and the hub started again before the next one: that turn tells both whole', { ...r1, x: short(r1.x) });
  ok(r1R.t === 'whole part -' && r1R.same, 'CONTROL (not saved where it is heard): the hub that starts again calls both unchanged', { ...r1R, x: short(r1R.x) });
  ok(r2.t === 'whole whole part -' && r2.same, 'the hub started again behind a compaction that was told of since: no new one, though its record comes once more', { ...r2, x: short(r2.x) });
  ok(r2R.t === 'whole whole whole -', 'CONTROL (which one it was is not saved): the record that comes once more takes both back', { ...r2R, x: short(r2R.x) });

  // ── one that ends while no hub runs: the hub that starts again finds it in what the wrapper wrote ──
  const record = (payload, at = AT) => ({ timestamp: at, type: 'event_msg', payload });
  const away1 = async (reads) => {
    const k = talk('chat'), x = [await k.prompt()]; k.unheard(record({ type: 'context_compacted', item_id: 'cmp_1', source: 'item' })); k.unheard(record({ type: 'context_compacted', source: 'rpc' }, LATER)); k.unheard(record({ type: 'agent_message', message: 'it says "context_compacted" there' }, LATER));
    k.again(reads); x.push(await k.prompt(), await k.prompt()); k.again(reads); x.push(await k.prompt(), await k.prompt()); return { t: told(x), x };
  };
  const g1 = await away1(applyRead), gR = await away1(applyDeaf);
  ok(g1.t === 'whole whole - part -', 'a compaction that ends while the hub is not running: the hub that starts again finds it in the wrapper\'s own file and tells both whole; the next start finds the same record, and calls both unchanged', { ...g1, x: short(g1.x) });
  ok(gateOf(awrSrc.includes(TAKES)) && gR.t === 'whole part - part -', 'CONTROL (the file not asked): both are called unchanged, and nothing tells them again', { ...gR, x: short(gR.x) });
  const twice = async (reads) => { const k = talk('chat'), x = [await k.prompt()]; k.unheard(record({ type: 'context_compacted', item_id: 'cmp_1', source: 'item' })); k.again(reads); k.cut(); k.again(applyRead); x.push(await k.prompt(), await k.prompt()); return { t: told(x), hand: counts(k.hand.patch.seenMarks && k.hand.patch.seenMarks.groupSeenAt), held: !!k.hand.patch.seenMarks, x }; };
  const g2 = await twice(applyRead), g2R = await twice(applyOnce);
  ok(g2.t === 'whole whole -' && g2.held && g2.hand === 0, '…and is saved as it is found: the hub started once more before a turn, the record out of that file meanwhile, and the next turn tells both whole; the record that the start holds in its hand has it too', { ...g2, x: short(g2.x) });
  ok(gateOf(awrSrc.includes(KEEPS)) && g2R.t === 'whole part -', 'CONTROL (not saved there): the second start calls both unchanged', { ...g2R, x: short(g2R.x) });
  const item = (id, at) => JSON.stringify(record({ type: 'context_compacted', item_id: id, source: 'item' }, at)), noise = [JSON.stringify(record({ type: 'context_compacted', source: 'rpc' }, LATER)), '{"type":"event_msg","payload":{"type":"context_compacted"', '"context_compacted"'];
  const found = [[item('a', AT), item('b', LATER), ...noise].join('\n'), item('a', AT) + '\n', noise.join('\n'), ''].map((t) => lastCompactionOf(t, harnessOf('codex').compactionSaid)).map((c) => (c ? `${c.id} ${c.at}` : '-'));
  ok(JSON.stringify(found) === JSON.stringify([`b ${LATER}`, `a ${AT}`, '-', '-']), 'which one that is: the last that the program itself said, never a line that is cut or one that only asks for it', found);
  const streamsOf = (line) => chatHarnessIds().map((backend) => { const s = { backend, sockName: `sock-${backend}` }; store = mkMeta(); applyRead(s, 'S', {}, { sessionMode: 'chat', savedBuffer: line + '\n', wrapperObs: null, wrapperHeld: null, restoreBuf: null }); return `${backend} ${s._compactionHeard ? 1 : 0}${store.writes()}`; }), streams = streamsOf(item('a', AT));
  ok(gateOf(streams.length > 3) && streams.filter((x) => !x.endsWith(' 00')).join() === 'codex 11', '…and a program is asked for its own words alone: Codex\'s in another one\'s file takes back nothing and writes nothing', streams);

  const goneWith = (reads) => { try { reads({ backend: 'gone-with-its-plugin', sockName: 'sock-gone' }, 'S', {}, { sessionMode: 'chat', savedBuffer: item('a', AT) + '\n', wrapperObs: null, wrapperHeld: null, restoreBuf: null }); return 'back'; } catch (e) { return e.message.split(' — ')[0]; } };
  const ASKS = 'hasHarness(b) ? harnessOf(b).compactionSaid : null', gw = [goneWith(applyRead), goneWith(readsAs(awrSrc.replace(ASKS, 'harnessOf(b).compactionSaid')))];
  ok(gateOf(awrSrc.includes(ASKS)) && gw[0] === 'no message normalizer registered for backend "gone-with-its-plugin"' && gw[1] === "unknown harness 'gone-with-its-plugin'", 'a kept chat whose program nobody registers any more (it came with a plug-in) gets as far as it did before: its messages have no reader, and that is what is said; CONTROL (its program asked without a look whether there is one): it ends at this question', gw);

  // ── what is no compaction of now: a history read again, a conversation resumed, an older wrapper's word as it asks for one ──
  const past = itemToRecords({ type: 'contextCompaction', id: 'cmp_old' }, AT);
  const quiet = async (reader) => {
    const out = {};
    for (const [name, does] of Object.entries({
      'a rebuild': (k) => { for (const r of past) k.feeds(r); }, 'an older wrapper': (k) => k.says('context_compacted', { source: 'rpc', item_id: 'cmp_early' }), 'a record without an item': (k) => k.says('context_compacted', { source: 'item' }),
      'a resume': (k) => k.start('resume'), 'a start': (k) => k.start('startup') })) {
      const k = talk('chat', reader ? { reader } : {}); await k.prompt(); const stands = () => JSON.stringify([k.s()._groupSeenAt, k.s()._ctxSig, k.meta.readSessionMeta('sock-D').seenMarks]), before = stands(); await does(k);
      out[name] = before === stands() && none(await k.prompt());
    }
    return out;
  };
  const q1 = await quiet(null), q2 = await quiet(loadPatched(READER, [["payload.source === 'item' && ", '']]));
  ok(gateOf(past.length === 1) && Object.values(q1).every(Boolean), 'a history that is built again from the program\'s file, a conversation that is resumed or started, an older wrapper that says so as it asks, and a record that names no item: every mark stands, and the next turn tells nothing', q1);
  ok(!q2['a rebuild'] && !q2['an older wrapper'], 'CONTROL (whoever says it): the rebuilt record and the early word take both back', q2);

  // ── a text laid in before the compaction, confirmed behind it ──
  const news = '<vibespace-jobs-update>a job ended</vibespace-jobs-update>';
  const confirmedLate = async (o, { mode = 'chat' } = {}) => {
    const since = [], jobs = { ready: true, claimOwed: () => null, updatesFor: (caller, ts) => { since.push(ts); return ts >= 77 ? { text: '', lastTs: ts } : { text: news, lastTs: 77 }; }, digestFor: () => '', peekNotifs: () => [] };
    const k = talk(mode, { ...o, jobs }), a = await k.asked(); if (mode === 'chat') k.compacts(); else await k.start('compact');
    k.carried(a.delivery); const left = k.marked(), jobsAt = k.s()._jobsEventsSeenTs, b = await k.asked(); k.carried(b.delivery); const c = await k.asked();
    return { t: told([a.context, b.context, c.context]), left, jobsAt, news: [a, b, c].map((y) => (y.context.includes(news) ? 1 : 0)).join(''), x: [a.context, b.context, c.context] };
  };
  const NoUntell = loadPatched(READER, [['untell(session);', ';']]), l1 = await confirmedLate(), lR = await confirmedLate({ reader: NoUntell });
  ok(l1.t === 'whole whole -' && l1.left === 0, 'texts asked for before the compaction and confirmed behind it: that confirm marks no group as told, and the next turn tells both', { ...l1, x: short(l1.x) });
  ok(l1.news === '100' && l1.jobsAt === 77, '…and what was news in that same answer (a job that ended) was read, and is not said again', { news: l1.news, jobsAt: l1.jobsAt });
  ok(lR.t === 'whole - -' && lR.left > 0, 'CONTROL (the confirm marks all it carried): both count as told, and nothing tells them', { ...lR, x: short(lR.x) });

  const changeLate = async (o) => {
    const k = talk('chat', o), a = await k.asked(); k.carried(a.delivery); tasks.addProgress(gA, { note: 'a peer moved it on', session: 'claude:P1' });
    const b = await k.asked(); k.compacts(); k.carried(b.delivery); const left = k.marked(), c = await k.asked(); k.carried(c.delivery); const d = await k.asked();
    return { t: told([a.context, b.context, c.context, d.context]), left, change: b.context.includes('<vibespace-task-update>'), x: [a.context, b.context, c.context, d.context] };
  };
  const u1 = await changeLate(), uR = await changeLate({ reader: loadPatched(READER, [['untell(session);', "for (const p of Object.values(session._carry || {})) p.staged = p.staged.filter((y) => y.kind === 'task-delta');"]]) });
  ok(gateOf(u1.change) && u1.t === 'whole part whole -' && u1.left === 0, 'a group\'s news asked for before the compaction and confirmed behind it: that confirm marks nothing, and the next turn tells both whole', { ...u1, x: short(u1.x) });
  ok(gateOf(uR.change) && uR.left > 0 && uR.t !== 'whole part whole -', 'CONTROL (the news counts as told by that confirm): that group is not told again', { ...uR, x: short(uR.x) });

  // ── a prompt that waits in the hub for a folder's read as the record comes ──
  const slow = path.join(root, 'slow'), files = path.join(root, 'slow-files'); for (const d of [slow, files]) fs.mkdirSync(d, { recursive: true });
  const gW = tasks.create({ title: 'Codex shelf', objective: 'the third rule of a Codex conversation', ctx: [{ path: slow, tags: ['discover'], tell: 'note' }, { path: files, tell: 'names' }] }).id; await warmMembership(tasks, [slow]);
  const waiting = async (reader) => {
    const k = talk('chat', { at: slow, ...(reader ? { reader } : {}) }), x = [await k.prompt()], bound = tasks._sigBoundMs; let there = 0;
    try { late.add(files); tasks._sigBoundMs = 60000; const p = k.prompt(); for (let i = 0; i < 400 && !held.length; i++) await new Promise((r) => setTimeout(r, 5)); there = held.length; k.compacts(); await land(files); x.push(await p); } finally { tasks._sigBoundMs = bound; }
    x.push(await k.prompt()); return { t: x.map((y) => (whole(y, gW) ? 'whole' : none(y) ? '-' : 'part')).join(' '), there, x };
  };
  const p1 = await waiting(), pR = await waiting(Deaf);
  ok(gateOf(p1.there === 1) && p1.t === 'whole whole -', 'a prompt that waits in the hub for a folder as the record comes: it goes by the marks as they are when it is answered, and tells the group whole', { ...p1, x: short(p1.x) });
  ok(gateOf(pR.there === 1) && pR.t === 'whole - -', 'CONTROL (the record not heard): nothing', { ...pR, x: short(pR.x) });

  // ── what is taught once a conversation lay in the same text ──
  const alone = path.join(root, 'alone'); fs.mkdirSync(alone, { recursive: true }); await warmMembership(tasks, [alone]);
  const taught = (x) => [/<vibespace-session-tools>/.test(x), /<\/vibespace-group-manager>/.test(x), /<vibespace-user-instructions>/.test(x)].map(Number).join('');
  const lessons = async (o) => {
    const k = talk('chat', { ...o, at: alone, settings: { 'agents.allowGroupManagement': true, 'agents.injectPreamble': 'the user\'s standing words' }, userState: { sessionConfigs: { 'claude:D': { groupManager: true } } } });
    const x = [await k.asked()]; k.carried(x[0].delivery); x.push(await k.asked()); k.compacts(); x.push(await k.asked()); k.compacts('cmp_2', LATER); k.carried(x[2].delivery); x.push(await k.asked()); k.carried(x[3].delivery); x.push(await k.asked()); return x.map((y) => taught(y.context)).join(' ');
  };
  const t1 = await lessons(), t2 = await lessons({ reader: Deaf }), t3 = await lessons({ reader: NoUntell });
  ok(t1 === '111 000 111 111 000', 'our tools, the manager\'s verbs and the user\'s standing instructions go with a compaction and are taught again, also where the confirm of the last time comes behind the next one', t1);
  ok(t2 === '111 000 000 000 000' && t3 === '111 000 111 000 000', 'CONTROLS (the record not heard; the late confirm marks them): never again, and not behind the second one', [t2, t3]);

  // ── both roads heard for one compaction: the program runs the start hook in a chat too, a turn late ──
  const both = async (o) => { const k = talk('chat', o), x = [await k.prompt()]; k.compacts(); x.push(await k.prompt()); const back = await k.start('compact'); x.push(await k.prompt()); return { t: told(x), back, x }; };
  const HOOKED = '(gone ? hookOutputHonoured(s) : !src && honoursSessionStart(s))', b1 = await both(), bR = await both({ routesMod: loadPatched(ROUTE, [[HOOKED, '(gone || !src)']]) });
  ok(b1.t === 'whole whole -' && b1.back === '', 'a chat that says it in its records and runs the start hook too, behind the turn that told the groups: told once', { ...b1, x: short(b1.x) });
  ok(bR.t === 'whole whole whole', 'CONTROL (the hook counts in a chat too): told twice for one compaction', { ...bR, x: short(bR.x) });

  // ── a terminal: its start hook, whose answer Codex throws away, comes before the prompt hook of the same turn; and a paired machine's, whose hook asks this hub ──
  for (const g of [gA, gB]) tasks.bind(g, 'claude:D');
  const terminal = async (o, { again = false } = {}) => { const k = talk('terminal', o), begin = await k.start('startup'), x = [await k.prompt(), await k.prompt()], back = await k.start('compact'), left = k.marked(), kept = k.kept(); if (again) k.again(); x.push(await k.prompt(), await k.prompt()); return { t: told(x), begin, back, left, kept, x }; };
  const Before = loadPatched(ROUTE, [[HOOKED, '(gone || !src) && honoursSessionStart(s)']]), away = { host: 'machine-of-the-suite', at: '/work/of/another/machine' };
  const m1 = await terminal(), m2 = await terminal({}, { again: true }), m3 = await terminal(away), m4 = await chat(away), mR = await terminal({ routesMod: Before });
  ok(m1.t === 'whole - whole -' && m1.begin === '' && m1.back === '' && m1.left === 0 && m1.kept === 0, 'a terminal: the start behind a compaction is answered with nothing, as Codex reads nothing there, and its prompt tells both whole, once', { ...m1, x: short(m1.x) });
  const m2R = await terminal({ routesMod: loadPatched(ROUTE, [['{ taught: gone })) persistSeenMarks(s, sessionStatusKey(s, id));', '{ taught: gone })) { }']]) }, { again: true });
  ok(m2.t === 'whole - whole -', '…with the hub started again between the two', { ...m2, x: short(m2.x) });
  ok(m2R.t === 'whole - part -', 'CONTROL (not saved at that start): the hub that starts again calls both unchanged', { ...m2R, x: short(m2R.x) });
  ok([m3, m4].every((y) => y.t === 'whole - whole -' && y.left === 0), '…and nothing on either road asks which machine the conversation runs on: a paired machine\'s terminal by its hook, its chat by its records', [m3, m4].map((y) => ({ ...y, x: short(y.x) })));
  ok(mR.t === 'whole - - -' && mR.left > 0, 'CONTROL (the start of a program that throws its answer away says nothing, as before): never told again', { ...mR, x: short(mR.x) });
  const n1 = await confirmedLate({}, { mode: 'terminal' }), nR = await confirmedLate({ routesMod: loadPatched(ROUTE, [['if (gone && own && hookOutputHonoured(s)) TC.untell(s);', '']]) }, { mode: 'terminal' });
  ok(n1.t === 'whole whole -' && n1.left === 0 && n1.news === '100', 'a terminal\'s prompt whose confirm comes behind that start: marks no group as told', { ...n1, x: short(n1.x) });
  ok(nR.t === 'whole - -' && nR.left > 0, 'CONTROL (it marks all it carried): nothing tells them again', { ...nR, x: short(nR.x) });

  // ── …and the `source` in such a record is who says it, never what kind of conversation it is (found beside the row) ──
  const KIND = { sourceKind: 'review', agentKind: 'review', agentRole: 'reviewer', agentNickname: 'Reader', parentThreadId: 'th-parent' }, kindOf = (s) => Object.fromEntries(Object.keys(KIND).map((f) => [f, s[f]]));
  const kinds = async (reader = require('../' + READER)) => {
    const a = talk('chat', { reader }), own = {}; Object.assign(a.s(), KIND);
    a.compacts(); a.says('permission_rules', { ok: true, source: 'config/read' });
    for (const type of ['session_meta', 'wrapper_meta']) { const b = talk('chat', { reader }); b.feeds({ timestamp: AT, type, payload: { source: { subagent: 'review' } } }); own[type] = b.s().agentKind; } return { a: kindOf(a.s()), own };
  };
  const GATE = "threadsOwn && payload.source ?", d1 = await kinds(), dR = await kinds(loadPatched(READER, [[GATE, 'payload.source ?']])), dN = await kinds(loadPatched(READER, [[GATE, "msg.type === 'wrapper_meta' && payload.source ?"]]));
  ok(JSON.stringify(d1.a) === JSON.stringify(KIND) && d1.own.session_meta === 'review' && d1.own.wrapper_meta === 'review', 'a review that compacts, or whose rules are shown, stays a review with its name and its parent; and either of the thread\'s own records still says what it is', d1);
  ok(dN.own.session_meta !== 'review', 'CONTROL (its first record not read for it): a review is not known as one', dN);
  ok(dR.a.agentKind === 'primary' && dR.a.parentThreadId === null, 'CONTROL (any record\'s `source` read as the thread\'s): it becomes a plain conversation without a parent', dR);

  // ── AN AGENT THAT SPEAKS ACP (row B-c19d): OpenCode 2 says so on an update of its own, or, to a client that asks, in the protocol's; its summary leaves out what the agent was instructed ──
  const ACP = 'src/server/stdout/acp-events.js', TOLD_BY = 'compactionSaid && compactionSaid.of(msg)', update = (u, more = {}, when = AT) => ({ ts: when, type: 'acp', kind: 'update', sessionId: 'D', update: u, ...more });
  const marked = (o = {}, meta = {}, ...rest) => update({ sessionUpdate: 'session_info_update', _meta: { 'opencode/compaction': { status: 'completed', messageId: 'msg_1', reason: 'auto', ...o }, ...meta } }, ...rest);
  const asked = (o = {}, ...rest) => update({ sessionUpdate: 'compaction_update', compactionId: 'msg_1', status: 'completed', summary: [{ type: 'text', text: 'what was done' }], ...o }, ...rest);
  const HELPER = { 'opencode/child-session': { id: 'ses_child', parentID: 'D', depth: 1 } }, open = (o = {}) => talk('chat', { backend: 'opencode', reader: require('../' + ACP), ...o });
  const opencode = async (end, o) => { const k = open(o), x = [await k.prompt(), await k.prompt()]; k.feeds(end); const left = k.marked(); x.push(await k.prompt()); k.feeds(end); x.push(await k.prompt()); return { t: told(x), left, x }; };
  const DeafAcp = loadPatched(ACP, [[TOLD_BY, 'null']]), e1 = await opencode(marked()), e2 = await opencode(asked()), eR = await opencode(marked(), { reader: DeafAcp });
  ok([e1, e2].every((y) => y.t === 'whole - whole -' && y.left === 0), 'an OpenCode chat that says its compaction ended, in either of its two spellings: both groups count as not told, the next turn tells both whole, and the same record once more takes back nothing', [e1, e2].map((y) => ({ ...y, x: short(y.x) })));
  ok(eR.t === 'whole - - -' && eR.left > 0, 'CONTROL (the update not heard, as before): nothing tells them again', { ...eR, x: short(eR.x) });
  const NOT_ENDED = { 'it begins': marked({ status: 'started' }), 'it failed': marked({ status: 'failed' }), 'in the protocol\'s words': asked({ status: 'in_progress' }), 'called off': asked({ status: 'cancelled' }), 'without a name': marked({ messageId: '' }),
    'another word on a title': update({ sessionUpdate: 'session_info_update', title: 'a made-up title', _meta: { 'opencode/retry': null } }) };
  const HELPERS = { 'a helper\'s': marked({}, HELPER), 'a helper\'s in the protocol\'s words': update({ ...asked().update, _meta: HELPER }) }, OLD = { 'read back': marked({}, {}, { replay: true }), 'read back in the protocol\'s words': asked({}, { replay: true }) };
  const stays = async (rows, reader) => {
    const out = {};
    for (const [name, r] of Object.entries(rows)) { const k = open(reader ? { reader } : {}); await k.prompt(); const stands = () => JSON.stringify([k.s()._groupSeenAt, k.s()._ctxSig, k.meta.readSessionMeta('sock-D').seenMarks]), before = stands(); k.feeds(r); out[name] = before === stands() && none(await k.prompt()); }
    return out;
  };
  const s1 = await stays({ ...NOT_ENDED, ...HELPERS, ...OLD }), nobody = (o) => Object.values(o).every((y) => y === false);
  const sEnd = await stays({ 'it begins': NOT_ENDED['it begins'], 'called off': NOT_ENDED['called off'] }, loadPatched(ACP, [[TOLD_BY, "compactionSaid.of({ ...msg, update: { ...u, status: 'completed', _meta: { 'opencode/compaction': { ...((u._meta || {})['opencode/compaction'] || {}), status: 'completed' } } } })"]]));
  const sHelp = await stays(HELPERS, loadPatched(ACP, [[TOLD_BY, "compactionSaid.of({ ...msg, update: { ...u, _meta: { ...u._meta, 'opencode/child-session': undefined } } })"]])), sOld = await stays(OLD, loadPatched(ACP, [[TOLD_BY, 'compactionSaid.of({ ...msg, replay: false })']]));
  ok(Object.values(s1).every(Boolean), 'one that begins, fails or is called off, one without a name, a word about something else, a helper\'s that comes under the conversation\'s name, and one read back as the conversation is opened: every mark stands, and the next turn tells nothing', s1);
  ok(nobody(sEnd) && nobody(sHelp) && nobody(sOld), 'CONTROLS (its state, whose it is, or that it was read back is not looked at): each takes both back', { sEnd, sHelp, sOld });
  const lateToo = async (o) => { const k = open(o), a = await k.asked(); k.feeds(marked()); k.carried(a.delivery); const left = k.marked(), b = await k.asked(); k.carried(b.delivery); const c = await k.asked(); return { t: told([a.context, b.context, c.context]), left }; };
  const a1 = await lateToo(), aR = await lateToo({ reader: loadPatched(ACP, [['untell(session);', ';']]) });
  ok(a1.t === 'whole whole -' && a1.left === 0, 'texts asked for before it and confirmed behind it: that confirm marks no group as told', a1);
  ok(aR.t === 'whole - -' && aR.left > 0, 'CONTROL (the confirm marks all it carried): both count as told', aR);
  const awayToo = async (reads) => { const k = open(), x = [await k.prompt()]; for (const r of [marked(), marked({ status: 'started', messageId: 'msg_2' }, {}, {}, LATER), marked({ messageId: 'msg_3' }, HELPER, {}, LATER)]) k.unheard(r); k.again(reads); x.push(await k.prompt(), await k.prompt()); k.again(reads); x.push(await k.prompt(), await k.prompt()); return { t: told(x), x }; };
  const h1 = await awayToo(applyRead), hR = await awayToo(applyDeaf);
  ok(h1.t === 'whole whole - part -', 'one that ends while the hub is not running: the hub that starts again finds it in the wrapper\'s own file, behind it another one that only began and a helper\'s, and tells both whole; the next start calls both unchanged', { ...h1, x: short(h1.x) });
  ok(hR.t === 'whole part - part -', 'CONTROL (the file not asked): both are called unchanged', { ...hR, x: short(hR.x) });
  const lastSaid = [[asked({ compactionId: 'a' }), asked({ compactionId: 'b' }, {}, LATER)], [asked({ compactionId: 'a' }), asked({ compactionId: 'b', status: 'failed' }, {}, LATER)], [marked(), asked({ compactionId: 'b' }, {}, LATER)], [asked({ compactionId: 'a' }), marked({ messageId: 'b' }, {}, {}, LATER)], [asked({ compactionId: 'b' }, {}, LATER), marked()], [marked({}, {}, { replay: true })]].map((rs) => lastCompactionOf(rs.map((r) => JSON.stringify(r)).join('\n') + '\n', harnessOf('opencode').compactionSaid)).map((c) => (c ? `${c.id} ${c.at}` : '-')).join(' | ');
  ok(lastSaid === `b ${LATER} | a ${AT} | b ${LATER} | b ${LATER} | b ${LATER} | -`, '…the last that ended there, in the protocol\'s words too, and with both in one file the later by its moment, whichever stands where; none that was read back', lastSaid);
  const inFiles = [marked(), asked()].map((r) => streamsOf(JSON.stringify(r)).filter((x) => !x.endsWith(' 00')).join());
  ok(inFiles.join(' | ') === 'opencode 11 | opencode 11', '…and OpenCode alone is asked for either of its two spellings: Antigravity\'s wrapper writes records of the same shape, and neither of the two', inFiles);
  const cutToo = async (reader) => { const k = open({ reader }), x = [await k.prompt()]; k.feeds(marked()); k.cut(); k.again(applyRead); x.push(await k.prompt(), await k.prompt()); return { t: told(x), x }; };
  const v1 = await cutToo(require('../' + ACP)), vR = await cutToo(loadPatched(ACP, [[SAVES, ';']]));
  ok(v1.t === 'whole whole -', 'one that was heard, its record out of the wrapper\'s file, and the hub started again: the next turn tells both whole, for it was saved as it was heard', { ...v1, x: short(v1.x) });
  ok(vR.t === 'whole part -', 'CONTROL (not saved there): both are called unchanged', { ...vR, x: short(vR.x) });
  close();
}

// ════════ §7 confirm, then mark (lane report-mark-on-ack) ════════
// 2026-11-09, the owner: «我看它不是回你了吗？» … «没送进你上下文，那不是你的问题吗？自己看一看。» — a reply was stamped «read by» a
// conversation whose turn never carried it: the hook routes moved every mark AS THEY COMPOSED. Now every mark is STAGED
// (src/turn-carry.js) and moves when the caller that handed the answer to the turn returns its delivery id.
console.log('§7 confirm, then mark (lane report-mark-on-ack): the census, the door, the repeat line');
{
  const TC = require('../src/turn-carry.js');
  const ar = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  // ── the census (law 2): every state write in the two hook routes (and the drain / preamble helpers they call) is staged
  // through a RIDERS kind, or is on THIS list with the reason it tells the agent nothing ──
  const NOT_TOLD = [
    [/s\._(groupSeenAt|ctxSig|groupSnap) = s\._\1 \|\| \{\};/g, 'an empty map made before it is read'],
    [/s\._ctxSig\[g\.id\] = SEEN\.liveSig\(/g, 'a restored mark turned into the live signature (B-86d3) — the same mark, read'],
    [/else if \(!hadSig && !fact\.late\) \{[\s\S]{0,260}?s\._ctxSig\[g\.id\] = sig;/g, 'the baseline set WITHOUT injecting — nothing told'],
    [/if \(!u\.text\) s\._jobsEventsSeenTs = u\.lastTs;/g, 'the jobs marker with nothing to say'],
    [/else s\._marksRestored = false;   \/\/ nothing told/g, 'the restart flag when no unchanged line rides'],
    [/for \(const k of \[sessionStatusKey\(s0, id0\), `webui:\$\{id0\}`\]\) sessionStatus\.consumeNotices\(k\);/g, 'integration OFF: consumed AND dropped by design (a stale notice is never injected)'],
    [/if \(stage\) STAGED; else sessionObj\._preambleSeen = hash;/g, 'the helper called with NO stage (a direct caller; both hook routes pass theirs — pinned below)'],
  ];
  const WRITE = /\bs\._\w+(?:\[[^\]\n]*\])? = (?!=)|sessionStatus\.consumeNotices\(|\.drainStash\(|\.takeDroppedAgent\(|\.drainNotifs\(|\.retryTake\(|\.commitReports\(|sessionObj\._preambleSeen = /g;
  const bodyOf = (from, to) => { const i = ar.indexOf(from); return ar.slice(i, ar.indexOf(to, i)); };
  const regions = {
    'task-context': bodyOf("app.get('/api/agent/task-context'", "app.get('/api/agent/prompt-context'"),
    'prompt-context': bodyOf("app.get('/api/agent/prompt-context'", '// THE CONFIRM DOOR'),
    drainStashUnderCap: bodyOf('function drainStashUnderCap(', '\n}\n'),
    drainNotifsUnderCap: bodyOf('function drainNotifsUnderCap(', '\n}\n'),
    dropLineFor: bodyOf('function dropLineFor(', '\n}\n'),   // r10175 (3): the drop at the cap, said
    withPreamble: bodyOf('function withPreamble(', '\n}\n'),
  };
  /** a region with every staged closure blanked: `stage('<kind>', …)` up to its balanced paren */
  const unstaged = (src0, kinds) => {
    let src = src0, out = '', i = 0;
    // a closure written first and handed over by name (`const take = () => {…}; … stage('msg-stash', take)`) is staged too
    for (const m of src.matchAll(/\bstage\('([\w-]+)', (\w+)(?:\)|, \{)/g)) {
      kinds.push(m[1]);
      const k = src.indexOf(`const ${m[2]} = () => {`);
      if (k >= 0) { let depth = 0, j = src.indexOf('{', k); const j0 = j; do { const ch = src[j]; if (ch === '{') depth++; else if (ch === '}') depth--; j++; } while (depth && j < src.length); src = src.slice(0, j0) + '{ STAGED }' + src.slice(j); }
    }
    for (const m of src.matchAll(/\bstage\((?:'([\w-]+)'|\w+ \? '([\w-]+)' : '([\w-]+)'), (?!\w+(?:\)|, \{))/g)) {
      if (m.index < i) continue;
      kinds.push(...[m[1], m[2], m[3]].filter(Boolean));
      let depth = 1, j = m.index + m[0].length - 1;
      while (depth && ++j < src.length) { const c = src[j]; if (c === '(') depth++; else if (c === ')') depth--; }
      out += src.slice(i, m.index) + 'STAGED'; i = j + 1;
    }
    return out + src.slice(i);
  };
  const census = (rg) => {
    const kinds = [], loose = [];
    for (const [name, body] of Object.entries(rg)) {
      let rest = unstaged(body, kinds);
      for (const [re] of NOT_TOLD) rest = rest.replace(re, 'NOT_TOLD');
      for (const m of rest.matchAll(WRITE)) loose.push(`${name}: …${rest.slice(Math.max(0, m.index - 50), m.index + 40).replace(/\s+/g, ' ')}…`);
    }
    return { kinds: [...new Set(kinds)], loose };
  };
  const c = census(regions);
  ok((ar.match(/withPreamble\(s, [^\n]*?, carry\.stage\)/g) || []).length === 2 && (ar.match(/UnderCap\([^\n]*?, console\.log, carry\)/g) || []).length === 4, 'both hook routes hand their stage to the preamble and their CARRY to the four drains (stage + claim; a helper with no carry marks at once — only a direct caller)');
  ok(c.loose.length === 0, `THE CENSUS: every state write in the two hook routes and their drain / preamble helpers is STAGED through a rider kind (${c.kinds.length} kinds staged) or on the not-told list with its reason (${NOT_TOLD.length} rows)`, c.loose);
  const rows = Object.keys(TC.RIDERS);
  ok(gateOf(rows.every((k) => c.kinds.includes(k))) && gateOf(c.kinds.every((k) => rows.includes(k))) && verdictOf(rows.every((k) => TC.RIDERS[k].mark && TC.RIDERS[k].lost)),
    `…every census row (${rows.length}: ${rows.join(', ')}) is staged somewhere and every staged kind has a row — what it marks and what a dropped injection lost`, { rows, staged: c.kinds });
  const unsorted = (R) => Object.keys(R).filter((k) => typeof R[k].stands !== 'boolean'), standing = rows.filter((k) => TC.RIDERS[k].stands);
  ok(unsorted(TC.RIDERS).length === 0 && standing.join(' ') === 'task-full task-delta tools-intro manager-intro preamble', '…and every row says whether what it carries STANDS in a conversation once told, and so goes with its compaction (主开发 r18315: untell), or is news, told once', { standing, unsorted: unsorted(TC.RIDERS) });
  ok(unsorted({ ...TC.RIDERS, 'new-rider': { mark: 'x', lost: 'y' } }).join() === 'new-rider', 'CONTROL a new kind that does not say which: named');
  // CONTROLS: a new rider written the old way, and a staged kind with no row, are both caught
  const planted = { ...regions, 'prompt-context': regions['prompt-context'].replace('const parts = [];', 'const parts = []; s._newRiderSeen = true;') };
  const cp = census(planted);
  ok(cp.loose.length === 1 && verdictOf(/_newRiderSeen/.test(cp.loose[0])), 'CONTROL a rider that marks as it composes (s._newRiderSeen = true): the census names it', cp.loose);
  const said7 = []; let applied = 0;
  const c7 = TC.open({}, { owner: 'k', route: 'UserPromptSubmit', confirm: true, log: (l) => said7.push(l) }); c7.stage('new-rider', () => { applied++; });
  const id7 = c7.close('some text', null);
  ok(gateOf(said7.some((l) => /no census row for the rider "new-rider"/.test(l) && /composed and marked at send/.test(l))) && id7 === null && applied === 1, 'CONTROL a rider kind with no census row breaks the carry BY NAME — the answer falls back to the legacy answer (marked at send, no delivery id), never fails', said7);
  ok(gateOf(rows.every((k) => /^(append-only|by identity): .{12,}/.test(TC.RIDERS[k].store || ''))) && gateOf(/^by identity/.test(TC.RIDERS.notices.store)) && gateOf(/^by identity/.test(TC.RIDERS['msg-stash'].store)) && verdictOf(/^by identity/.test(TC.RIDERS['jobs-stash'].store)),
    'acceptance r1 law A: every census row says whether its store is append-only (and why) or consumed BY IDENTITY — the notices and both stashes by identity', Object.fromEntries(rows.map((k) => [k, (TC.RIDERS[k].store || '').slice(0, 40)])));
  ok(gateOf(TC.LEGACY) && verdictOf(/without X-VibeSpace-Confirm/.test(TC.LEGACY.who)), 'the LEGACY row: a caller without the header keeps mark-on-send, named (an older hook on a remote host until its helper refresh)');

  // ── the REAL routes: staged until the confirm; a turn that never confirmed is composed again under the repeat line ──
  const { tasks, ids } = mkStore('r7', { cwd: work, sessionKeys: PEERS });
  await warmMembership(tasks, [work]);
  const meta = mkMeta();
  const rig = mkRig({ tasks, meta });
  const S = mkSession('S', work); rig.activeSessions.set('S', S); seedMeta(meta, S);
  const O = mkSession('O', work); rig.activeSessions.set('O', O); seedMeta(meta, O);
  const ask = (route, id, { confirm = true } = {}) => { let out = null; const req = { headers: { authorization: 'Bearer ' + rig.activeSessions.get(id).agentToken, ...(confirm ? { 'x-vibespace-confirm': '1', 'x-vibespace-hook-sent': String(Date.now()) } : {}) }, query: {}, body: {} }; hush(() => rig.routes[`GET ${route}`](req, { json: (o) => { out = o; }, status: () => ({ json: (o) => { out = o; } }) })); return out || {}; };
  const carried = (id, delivery) => { let out = null, code = 200; const req = { headers: { authorization: 'Bearer ' + rig.activeSessions.get(id).agentToken }, query: {}, body: { delivery } }; const res = { json: (o) => { out = o; }, status: (c2) => { code = c2; return res; } }; hush(() => rig.routes[`POST ${TC.CONFIRM_ROUTE}`](req, res)); return { ...(out || {}), status: code }; };
  const none = (x) => !x._groupSeenAt || !Object.keys(x._groupSeenAt).length;   // nothing marked seen (an empty map is made before it is read)
  const w0 = meta.writes();
  routeLog.length = 0;
  const a1 = ask('/api/agent/prompt-context', 'S');
  ok(gateOf(a1.context.includes('<vibespace-task-context>')) && gateOf(/^dl_[\w-]{24}$/.test(a1.delivery || '')) && gateOf(none(S)) && meta.writes() === w0 && JSON.stringify(TC.pendingOf(S).kinds) === '["task-full"]',
    'a confirming caller: the full context rides with a delivery id — and NOTHING moved yet (no seen mark, no meta write; one delivery staged: task-full)', { delivery: a1.delivery, pending: TC.pendingOf(S) });
  const a2 = ask('/api/agent/prompt-context', 'S');
  ok(gateOf(a2.context.startsWith(TC.AGAIN_LINE + '\n\n')) && gateOf(a2.context.includes('<vibespace-task-context>')) && gateOf(ids.every((g) => a2.context.includes(g))) && gateOf(a2.delivery) && a2.delivery !== a1.delivery,
    'the next call before any confirm: the SAME content composed again, under ONE «sent again — the previous turn did not confirm it» line (addition a), with a fresh id', a2.context.slice(0, 260));
  ok(gateOf(routeLog.some((l) => /^\[inject\] not carried: claude:S — the person turn's UserPromptSubmit answer \(\d+ B: task-full\) was not confirmed before the next call/.test(l))) && !routeLog.some((l) => /CTX|vibespace-task-context>/.test(l)),
    'the drop is COUNTED in the hub journal — «[inject] not carried» with the turn kind, the reason, the riders and the bytes; never the content (ruling 4)', routeLog.filter((l) => /not carried/.test(l)));
  // THE DOOR (addition b)
  ok(carried('S', a1.delivery).status === 409 && carried('S', a1.delivery).code === 'replaced' && verdictOf(/composed again/.test(carried('S', a1.delivery).error)), 'the door: the replaced id is refused by name (409 replaced) — it moves nothing', carried('S', a1.delivery));
  ok(carried('O', a2.delivery).status === 403 && carried('O', a2.delivery).code === 'not-yours' && gateOf(none(S)) && verdictOf(none(O)), "the door: ANOTHER conversation's bearer with this id is refused by name (403 not-yours) — no mark moves on either", carried('O', a2.delivery));
  ok(carried('S', 'dl_' + 'x'.repeat(24)).status === 404 && carried('S', 'nope').status === 400 && carried('S', undefined).status === 400, 'the door: an unknown id 404, a malformed or missing one 400');
  const ok1 = carried('S', a2.delivery);
  ok(ok1.status === 200 && ok1.success === true && JSON.stringify(ok1.carried) === '["task-full"]' && gateOf(ids.every((g) => typeof S._groupSeenAt[g] === 'number')) && meta.writes() === w0 + 1 && verdictOf((meta.readSessionMeta('sock-S').seenMarks || {}).groupSeenAt),
    'the confirm moves exactly the staged marks of THAT delivery (task-full) and persists them (one meta write)', ok1);
  ok(carried('S', a2.delivery).code === 'already' && verdictOf(/single-use/.test(carried('S', a2.delivery).error)), 'the door: a delivery id is single-use (409 already)');
  const a3 = ask('/api/agent/prompt-context', 'S');
  ok(!a3.context.includes('<vibespace-task-context>') && !a3.context.includes('sent again') && !a3.delivery, 'after the confirm: a quiet turn — nothing repeated, no line, nothing staged (no id)', a3);
  // a caller that does not confirm (LEGACY): marks at once, as before
  const L = mkSession('L', work); rig.activeSessions.set('L', L); seedMeta(meta, L);
  const l1 = ask('/api/agent/prompt-context', 'L', { confirm: false });
  ok(gateOf(l1.context.includes('<vibespace-task-context>')) && !('delivery' in l1) && gateOf(ids.every((g) => typeof L._groupSeenAt[g] === 'number')) && !TC.pendingOf(L), 'a caller without the header (LEGACY): no delivery id, the marks move as the answer is composed — as before');
  // SessionStart rides the same helper (ruling 1)
  const N = mkSession('N', work); rig.activeSessions.set('N', N); seedMeta(meta, N);
  const t1 = ask('/api/agent/task-context', 'N');
  ok(gateOf(t1.context.includes('<vibespace-task-context>')) && gateOf(t1.delivery) && gateOf(none(N)) && JSON.stringify(TC.pendingOf(N, 'SessionStart').kinds) === '["task-full"]', 'SessionStart (ruling 1): its full context staged under a delivery id, nothing marked yet', TC.pendingOf(N, 'SessionStart'));
  const t2 = ask('/api/agent/prompt-context', 'N');
  ok(gateOf(t2.context.includes('<vibespace-task-context>')) && gateOf(t2.context.startsWith(TC.AGAIN_LINE)) && verdictOf(TC.pendingOf(N, 'SessionStart')), "…a SessionStart answer still unconfirmed: the first prompt tells the groups whole again under the repeat line — and the SessionStart delivery stays confirmable (one route never cancels the other's)", t2.context.slice(0, 200));
  // RED CONTROL: the base's law (every caller marks as it composes) — the confirming caller's marks move at compose
  const Base = loadPatched('src/agent-routes.js', [["confirm: TC.confirmable(req)", "confirm: false"]]);
  const rigB = mkRig({ tasks, meta: mkMeta(), routesMod: Base });
  const SB = mkSession('S', work); rigB.activeSessions.set('S', SB);
  let bo = null; hush(() => rigB.routes['GET /api/agent/prompt-context']({ headers: { authorization: 'Bearer ' + SB.agentToken, 'x-vibespace-confirm': '1' }, query: {}, body: {} }, { json: (o) => { bo = o; }, status: () => ({ json: () => {} }) }));
  ok(gateOf(bo) && gateOf(bo.context.includes('<vibespace-task-context>')) && !bo.delivery && verdictOf(ids.every((g) => typeof SB._groupSeenAt[g] === 'number')), 'RED CONTROL mark-on-send (the confirm switch off): the marks move as the answer is composed — a turn that never carries it loses it (the incident)');
}

// ════════ §7b the acceptance's four laws (lane report-mark-on-ack r2, 主开发's verdict 2026-11-10) ════════
console.log('§7b acceptance r1: by identity, a repeat is always said, the told snapshot');
{
  const TC = require('../src/turn-carry.js');
  const clearAfter0 = TC.LIMITS.clearAfterMs; TC.LIMITS.clearAfterMs = 10;   // the durable-row delay, shortened for the suite
  const { SessionStatusManager: SSM } = require('../src/session-status.js');
  const { tasks, ids } = mkStore('r7b', { cwd: work, sessionKeys: PEERS });
  await warmMembership(tasks, [work]);
  const ssDir = fs.mkdtempSync(path.join(tmp, 'ss-'));
  const ssm = new SSM({ dataDir: ssDir });
  const meta = mkMeta();
  const mk = (routesMod = ROUTES) => mkRig({ tasks, meta, routesMod, ssm, SSM });
  const mk2 = (o = {}) => mkRig({ tasks, meta: mkMeta(), ssm, SSM, ...o });
  const rig = mk();
  const add = (r, id, extra = {}) => { const x = Object.assign(mkSession(id, work), extra); r.activeSessions.set(id, x); seedMeta(meta, x); return x; };
  const askOn = (r, route, id, confirm = true) => { let out = null; const req = { headers: { authorization: 'Bearer ' + r.activeSessions.get(id).agentToken, ...(confirm ? { 'x-vibespace-confirm': '1' } : {}) }, query: {}, body: {} }; hush(() => r.routes[`GET ${route}`](req, { json: (o) => { out = o; }, status: () => ({ json: (o) => { out = o; } }) })); return out || {}; };
  const confirmOn = (r, id, delivery) => { let out = null, code = 200; const res = { json: (o) => { out = o; }, status: (c) => { code = c; return res; } }; hush(() => r.routes[`POST ${TC.CONFIRM_ROUTE}`]({ headers: { authorization: 'Bearer ' + r.activeSessions.get(id).agentToken }, query: {}, body: { delivery } }, res)); return { ...(out || {}), status: code }; };
  const P = '/api/agent/prompt-context', T = '/api/agent/task-context';
  const warm = (r, id) => { const a = askOn(r, P, id); confirmOn(r, id, a.delivery); };   // the first full context, told and confirmed
  // ── LAW A: the notices consumed by IDENTITY — the two measured sequences ──
  add(rig, 'NA'); warm(rig, 'NA');
  const keyA = 'claude:NA';
  ssm.pushNotice(keyA, { kind: 'browser-dialog', dialog: { type: 'confirm', message: 'DIALOG-5' } }, { replaceKind: true });
  const a1 = askOn(rig, P, 'NA');
  ssm.pushNotice(keyA, { kind: 'browser-dialog', dialog: { type: 'confirm', message: 'DIALOG-6' } }, { replaceKind: true });   // replaces #5 before the confirm
  confirmOn(rig, 'NA', a1.delivery);
  const a2 = askOn(rig, P, 'NA');
  ok(gateOf((a1.context || '').includes('DIALOG-5')) && !(a1.context || '').includes('DIALOG-6') && ssm.pendingNotices(keyA).length === 1 && verdictOf((a2.context || '').includes('DIALOG-6')),
    'LAW A (replace): dialog #5 told, #6 REPLACES it before the confirm — the confirm removes only what it rendered (#5, gone already), #6 stays queued and the next turn tells it', { told: /DIALOG-\d/.exec(a1.context || '')?.[0], next: /DIALOG-\d/.exec(a2.context || '')?.[0] });
  confirmOn(rig, 'NA', a2.delivery);
  ssm.pushNotice(keyA, { kind: 'browser-proposal', text: 'PROPOSAL-A told' });
  const b1 = askOn(rig, P, 'NA');
  ssm.dropNotices(keyA, (x) => x.kind === 'browser-proposal'); ssm.pushNotice(keyA, { kind: 'browser-proposal', text: 'PROPOSAL-B never told' });   // a withdraw, then a push
  confirmOn(rig, 'NA', b1.delivery);
  const b2 = askOn(rig, P, 'NA');
  ok(gateOf((b1.context || '').includes('PROPOSAL-A told')) && verdictOf((b2.context || '').includes('PROPOSAL-B never told')),
    'LAW A (withdraw + push): A told, A withdrawn and B pushed before the confirm — the confirm consumes nothing it did not render, B rides the next turn', { pending: ssm.pendingNotices(keyA).map((n) => n.text || n.kind) });
  confirmOn(rig, 'NA', b2.delivery);
  {
    const RedCount = loadPatched('src/agent-routes.js', [["if (typeof sessionStatus.dropNotices === 'function') { for (const k of keys) if (byKey.get(k)) sessionStatus.dropNotices(k, (x) => toldNotices.has(x)); }", 'if (false) { }']]);
    const r2 = mk(RedCount); add(r2, 'NR'); warm(r2, 'NR');
    ssm.pushNotice('claude:NR', { kind: 'browser-proposal', text: 'PROPOSAL-A told' });
    const x1 = askOn(r2, P, 'NR');
    ssm.dropNotices('claude:NR', () => true); ssm.pushNotice('claude:NR', { kind: 'browser-proposal', text: 'PROPOSAL-B never told' });
    confirmOn(r2, 'NR', x1.delivery);
    ok(ssm.pendingNotices('claude:NR').length === 0 && !(askOn(r2, P, 'NR').context || '').includes('PROPOSAL-B'), 'RED CONTROL «consume the first n» (r1\'s form): the confirm consumes B, which no turn ever carried — it is never told');
  }
  // ── LAW B (1): one route's delivery never silently cancels the other's ──
  const Q = add(rig, 'NQ');
  const q1 = askOn(rig, P, 'NQ');                 // the prompt's delivery, unconfirmed (a slow inject, a hook in flight)
  const q2 = askOn(rig, T, 'NQ');                 // SessionStart composed meanwhile (a /clear, a compact)
  ok(gateOf(q1.delivery) && gateOf(q2.delivery) && gateOf(TC.pendingOf(Q, 'UserPromptSubmit')) && TC.pendingOf(Q, 'UserPromptSubmit').id === q1.delivery && verdictOf((q2.context || '').startsWith(TC.AGAIN_LINE)),
    'LAW B: SessionStart composed while the prompt\'s delivery is unconfirmed — the prompt\'s delivery STAYS confirmable, and the SessionStart answer (the same groups again) says «sent again»', { q2: (q2.context || '').slice(0, 120) });
  const c1 = confirmOn(rig, 'NQ', q1.delivery), c2 = confirmOn(rig, 'NQ', q2.delivery);
  const q3 = askOn(rig, P, 'NQ');
  ok(c1.status === 200 && c2.status === 200 && !(q3.context || '').includes('<vibespace-task-context>') && !(q3.context || '').includes('sent again'), '…both confirms land (200, either order) and the next turn repeats nothing', { c1: c1.status, c2: c2.status });
  // ── r3 item 2: THE RESTART IS A FACT ABOUT THE CONVERSATION — the outstanding deliveries persisted by conversation ──
  const carryDir = fs.mkdtempSync(path.join(tmp, 'carry-'));
  const away = fs.mkdtempSync(path.join(tmp, 'away-'));   // a cwd in no Task Group: SessionStart has nothing to stage there
  await warmMembership(tasks, [away]);   // B-55dc: its realpath (could it reach a group's folder?) is read before the synchronous rig asks
  const quiet = { cwd: away, _toolsIntroSeen: true, _mgrIntroSeen: true };
  const oldHub = mk2({ carryDir });
  add(oldHub, 'NS', quiet); add(oldHub, 'NC', quiet); add(oldHub, 'NL', quiet);
  for (const id of ['NS', 'NC', 'NL']) ssm.pushNotice('claude:' + id, { kind: 'browser-proposal', text: `OLD-${id}` });
  const o1 = askOn(oldHub, P, 'NS');                         // told, handed out — and the hub dies before its confirm
  confirmOn(oldHub, 'NC', askOn(oldHub, P, 'NC').delivery);  // confirmed before the restart: nothing outstanding
  askOn(oldHub, P, 'NL');                                    // outstanding — the new hub's caller of it is a LEGACY one
  ok(gateOf((o1.context || '').includes('OLD-NS')) && gateOf(o1.delivery) && verdictOf(fs.existsSync(landed(path.join(carryDir, 'turn-carry-outstanding.json')))), 'the old hub: a notice told, its delivery outstanding, written by conversation (data/turn-carry-outstanding.json)');
  await new Promise((r) => setTimeout(r, TC.LIMITS.clearAfterMs + 50));   // NC's row retired once its stores are durable (r4 item 4)
  TC._newProcess();                                          // the hub dies: nothing of the old process stays in memory
  const newHub = mk2({ carryDir });                          // a NEW process on the same data dir
  add(newHub, 'NS', { ...quiet, createdAt: Date.now() });    // a RESUMED record: a new session object, created now, the same conversation
  routeLog.length = 0;
  const ss = askOn(newHub, T, 'NS');                         // its first call: a SessionStart with nothing to stage (a compaction, a /clear)
  const r1 = askOn(newHub, P, 'NS');
  ok(!ss.context && !ss.delivery && gateOf((r1.context || '').startsWith(TC.RESTART_LINE + '\n\n')) && gateOf((r1.context || '').includes('OLD-NS')) && verdictOf(routeLog.some((l) => /^\[inject\] claude:NS: the first UserPromptSubmit answer from this hub process that carries anything \(notices\) — said «the hub restarted»/.test(l))),
    'r3 item 1 + 2: a RESUMED record of a conversation the dead process left outstanding — its empty SessionStart does not spend the line; the first answer that CARRIES something (the notice, again) says «the hub restarted …» and the journal says so', { ss: ss.context, r1: (r1.context || '').slice(0, 140) });
  confirmOn(newHub, 'NS', r1.delivery);
  ssm.pushNotice('claude:NS', { kind: 'browser-proposal', text: 'NEW-NS' });
  const r2b = askOn(newHub, P, 'NS');
  ok(gateOf((r2b.context || '').includes('NEW-NS')) && !(r2b.context || '').includes('hub restarted') && !(r2b.context || '').includes('sent again'), '…said once: the next answer carries new content with no line');
  add(newHub, 'NC', quiet); add(newHub, 'NW', quiet); add(newHub, 'NL', quiet);
  ssm.pushNotice('claude:NC', { kind: 'browser-proposal', text: 'NEW-NC' }); ssm.pushNotice('claude:NW', { kind: 'browser-proposal', text: 'NEW-NW' });
  const c1n = askOn(newHub, P, 'NC'), w1 = askOn(newHub, P, 'NW'), l1 = askOn(newHub, P, 'NL', false);
  ok(!(c1n.context || '').includes('hub restarted') && !(w1.context || '').includes('hub restarted') && gateOf((l1.context || '').includes('OLD-NL')) && !(l1.context || '').includes('hub restarted'),
    'r3 item 2, the other side: a conversation whose delivery was confirmed before the restart, one made in this process, and a LEGACY caller (no confirm header — nothing can repeat for it) get no line', { NC: (c1n.context || '').slice(0, 60), NW: (w1.context || '').slice(0, 60), NL: (l1.context || '').slice(0, 60) });
  // ── r3 item 3a: an unconfirmed SessionStart never poisons later prompts — «sent again» only when its content IS composed again ──
  const X = mk2({});
  add(X, 'NX', { cwd: away });                                // intros NOT seen: SessionStart stages the tools intro
  const sx = askOn(X, T, 'NX');                              // its hook gave up: never confirmed
  const px1 = askOn(X, P, 'NX');                             // the prompt composes the intro AGAIN ⇒ said, the debt retired
  confirmOn(X, 'NX', px1.delivery);
  ssm.pushNotice('claude:NX', { kind: 'browser-proposal', text: 'FRESH-1' });
  const px2 = askOn(X, P, 'NX'); confirmOn(X, 'NX', px2.delivery);
  ssm.pushNotice('claude:NX', { kind: 'browser-proposal', text: 'FRESH-2' });
  const px3 = askOn(X, P, 'NX');
  ok(gateOf(sx.delivery) && gateOf((px1.context || '').startsWith(TC.AGAIN_LINE)) && gateOf((px2.context || '').includes('FRESH-1')) && !(px2.context || '').includes('sent again') && !(px3.context || '').includes('sent again'),
    'r3 item 3a: an unconfirmed SessionStart delivery — the prompt that composes its content again says «sent again» ONCE (the debt retired); later prompts carrying NEW content say nothing', { px1: (px1.context || '').slice(0, 80), px2: (px2.context || '').slice(0, 80) });
  // ── r3 item 3b: a late SessionStart confirm never rolls the preamble back ──
  const settingsY = { 'agents.injectPreamble': 'PRE-ONE' };
  const Y = mk2({ settings: settingsY });
  add(Y, 'NY', quiet);
  const sy = askOn(Y, T, 'NY');                              // the preamble (PRE-ONE) staged, not confirmed yet
  settingsY['agents.injectPreamble'] = 'PRE-TWO';
  const py1 = askOn(Y, P, 'NY'); confirmOn(Y, 'NY', py1.delivery);   // PRE-TWO told and confirmed
  const late = confirmOn(Y, 'NY', sy.delivery);              // the old SessionStart confirm lands late
  const py2 = askOn(Y, P, 'NY');
  ok(gateOf((sy.context || '').includes('PRE-ONE')) && gateOf((py1.context || '').includes('PRE-TWO')) && late.status === 200 && !(py2.context || '').includes('PRE-TWO'), 'r3 item 3b: a late SessionStart confirm lands (200) and never rolls the preamble\'s seen hash back — the standing instructions are not told again', { late: late.status, py2: (py2.context || '').slice(0, 80) });
  {
    const NoGuard = loadPatched('src/agent-routes.js', [["if (!((preambleToldOf.get(sessionObj) || 0) > toldAt)) { sessionObj._preambleSeen = hash; preambleToldOf.set(sessionObj, toldAt); }", 'sessionObj._preambleSeen = hash;']]);
    const settingsZ = { 'agents.injectPreamble': 'PRE-ONE' };
    const Z = mk2({ settings: settingsZ, routesMod: NoGuard }); add(Z, 'NZ', quiet);
    const sz = askOn(Z, T, 'NZ'); settingsZ['agents.injectPreamble'] = 'PRE-TWO';
    const pz1 = askOn(Z, P, 'NZ'); confirmOn(Z, 'NZ', pz1.delivery); confirmOn(Z, 'NZ', sz.delivery);
    ok(verdictOf((askOn(Z, P, 'NZ').context || '').includes('PRE-TWO')), 'RED CONTROL the preamble apply without its forward guard: the late confirm rolls the hash back and the instructions are told again with no line');
  }
  // ── r3 item 3c: the owner is the conversation under either key — a key that changes before the confirm ──
  const K = mk2({ statusKey: (s, id) => (s.claudeSessionId ? `claude:${s.claudeSessionId}` : `webui:${id}`) });
  const KS = add(K, 'NK', quiet);
  ssm.pushNotice('webui:NK', { kind: 'browser-proposal', text: 'BEFORE-THE-ID' });
  const k1 = askOn(K, P, 'NK');
  KS.claudeSessionId = 'cccccccc-0000-4000-8000-00000000000c';   // the conversation id arrives between the stage and the confirm
  const kc = confirmOn(K, 'NK', k1.delivery);
  ok(gateOf((k1.context || '').includes('BEFORE-THE-ID')) && kc.status === 200 && kc.success === true, 'r3 item 3c: the conversation\'s own confirm lands (200) though its status key changed between the stage and the confirm — the owner is the session, never its key', kc);
  // ── the TOLD snapshot (the verifier's M2a / M2c): an edit between the stage and the confirm is told next ──
  const told = (r, id) => {
    add(r, id);
    const e1 = askOn(r, P, id); tasks.addProgress(ids[0], { note: `EDITED-AFTER-TOLD-${id}`, session: 'claude:P1' }); confirmOn(r, id, e1.delivery);
    const e2 = askOn(r, P, id); confirmOn(r, id, e2.delivery);
    tasks.addProgress(ids[0], { note: `DELTA-ONE-${id}`, session: 'claude:P2' });
    const e3 = askOn(r, P, id); tasks.addProgress(ids[0], { note: `DELTA-TWO-${id}`, session: 'claude:P3' }); confirmOn(r, id, e3.delivery);
    const e4 = askOn(r, P, id); confirmOn(r, id, e4.delivery);
    return { full: (e1.context || '').includes('<vibespace-task-context>'), editTold: (e2.context || '').includes(`EDITED-AFTER-TOLD-${id}`), d1: (e3.context || '').includes(`DELTA-ONE-${id}`), d2Told: (e4.context || '').includes(`DELTA-TWO-${id}`) };
  };
  const st = told(rig, 'NT');
  ok(gateOf(st.full) && verdictOf(st.editTold), 'THE TOLD SNAPSHOT (a first full context): a group edited between the stage and the confirm — the confirm marks what was TOLD, so the next turn tells the edit', st);
  ok(gateOf(st.d1) && verdictOf(st.d2Told), 'THE TOLD SNAPSHOT (a delta): a second edit between a delta\'s stage and its confirm is told next turn', st);
  {
    const M2c = loadPatched('src/agent-routes.js', [['              s._groupSeenAt[g.id] = g.at;\n              s._ctxSig[g.id] = g.sig;   // lane task-group-fanout: as read this turn\n              s._groupSnap[g.id] = g.snap;', '              s._groupSeenAt[g.id] = Date.now() + 1e9; s._ctxSig[g.id] = g.sig; s._groupSnap[g.id] = tasks.snapshotForDiff(g.id);']]);
    const M2a = loadPatched('src/agent-routes.js', [['() => { if (Number(s._groupSeenAt[g.id]) > contentAt) return; s._groupSeenAt[g.id] = contentAt; s._ctxSig[g.id] = mark.as; s._groupSnap[g.id] = snap; }', '() => { s._groupSeenAt[g.id] = Date.now() + 1e9; s._ctxSig[g.id] = mark.as; s._groupSnap[g.id] = tasks.snapshotForDiff(g.id); }']]);
    const rc = told(mk(M2c), 'NC'), ra = told(mk(M2a), 'ND');
    ok(!rc.editTold, 'RED CONTROL (M2c) the first context\'s marks taken at the CONFIRM: the edit made after the stage is never told', rc);
    ok(!ra.d2Told, 'RED CONTROL (M2a) a delta\'s marks taken at the CONFIRM: the second edit is never told', ra);
  }
  // ════════ §7c acceptance r3 — THE CARRY MAY FAIL; THE ANSWER MAY NOT (item 2) · THE FILE IS BOUNDED (3) · DURABLE (4) ════════
  console.log('§7c acceptance r3: a throw at every door falls back to the legacy answer; the file takes a table only, bounded; its row retires when durable');
  for (const door of ['open', 'stage', 'close']) {
    const F = mk2({});
    add(F, 'NF' + door, quiet);
    ssm.pushNotice('claude:NF' + door, { kind: 'browser-proposal', text: `FAULT-${door}` });
    routeLog.length = 0;
    TC._fault.at = door;
    let f1; try { f1 = askOn(F, P, 'NF' + door); } finally { TC._fault.at = null; }
    const failLines = routeLog.filter((l) => /carry failed/.test(l));
    ok(gateOf((f1.context || '').includes(`FAULT-${door}`)) && !f1.delivery && ssm.pendingNotices('claude:NF' + door).length === 0 && failLines.length === 1 && verdictOf(failLines[0].includes(`planted at ${door}`)),
      `r4 item 2b: a throw planted at the carry's «${door}» — the answer is WHOLE (the notice rides), composed and marked at send as for a caller that does not confirm (no delivery id, the notice consumed), and ONE journal line names the cause`, { ctx: (f1.context || '').slice(0, 80), lines: failLines });
  }
  {
    const wDir = fs.mkdtempSync(path.join(tmp, 'carry-w-'));
    const F = mk2({ carryDir: wDir });
    add(F, 'NFW', quiet);
    ssm.pushNotice('claude:NFW', { kind: 'browser-proposal', text: 'FAULT-write' });
    routeLog.length = 0;
    TC._fault.at = 'write';
    let w1, w2; try { w1 = askOn(F, P, 'NFW'); confirmOn(F, 'NFW', w1.delivery); ssm.pushNotice('claude:NFW', { kind: 'browser-proposal', text: 'FAULT-write-2' }); w2 = askOn(F, P, 'NFW'); } finally { TC._fault.at = null; }
    hush(() => landed(path.join(wDir, 'turn-carry-outstanding.json')));   // U2: the table's write is the writer's — landed (and failed, once) here, its said line heard as the answers' were
    const said = routeLog.filter((l) => /could not be written/.test(l));
    ok(gateOf((w1.context || '').includes('FAULT-write')) && gateOf(w1.delivery) && gateOf((w2.context || '').includes('FAULT-write-2')) && said.length === 1,
      'r4 items 2b + 3: a throw planted at the FILE\'s write — the answer is whole AND keeps its confirm law (a delivery id): the file only serves the restart line, whose loss is said ONCE (not per answer)', said);
  }
  // B-f276 (lane bl-scratch, slice hub-own-ledgers): a file that holds no table is TORN under the store-read law — HELD while its bytes
  // are kept aside (a copy beside it, byte for byte), then the table starts empty; the answer stays whole with its delivery id meanwhile.
  // The wait is on that fact, bounded, and fails by a named line
  const copyFact = async (dir, what, ms = 10000) => { const end = Date.now() + ms; const name = () => fs.readdirSync(dir).find((n) => n.startsWith('turn-carry-outstanding.json.corrupt-')) || null; while (Date.now() < end) { if (name()) return name(); await new Promise((r) => setTimeout(r, 10)); } ok(false, `HARNESS: «${what}» did not come within ${ms / 1000} s`); return null; };
  for (const [label, bytes, why] of [['a number', '5', 'not the expected shape'], ['a string', '"x"', 'not the expected shape'], ['true', 'true', 'not the expected shape'], ['an array', '[1,2]', 'not the expected shape'], ['broken JSON', '{"a":', 'did not parse']]) {
    const bDir = fs.mkdtempSync(path.join(tmp, 'carry-b-'));
    fs.writeFileSync(path.join(bDir, 'turn-carry-outstanding.json'), bytes);
    routeLog.length = 0;
    const F = hush(() => mk2({ carryDir: bDir }));   // the load speaks as the routes are set up
    add(F, 'NB', quiet); ssm.pushNotice('claude:NB', { kind: 'browser-proposal', text: 'BAD-FILE' });
    const b1 = askOn(F, P, 'NB');
    const lines = routeLog.filter((l) => /outstanding-deliveries file/.test(l));
    const held = lines.filter((l) => l.includes(`turn-carry-outstanding.json did not parse (${why}) — held while its bytes are copied aside; then it starts empty`));
    const copy = await copyFact(bDir, `the copy of the file holding ${label}`);
    ok(held.length === 1 && !!copy && fs.readFileSync(path.join(bDir, copy), 'utf8') === bytes && gateOf((b1.context || '').includes('BAD-FILE')) && verdictOf(b1.delivery),
      `r4 item 2a under the store-read law (B-f276): the file holding ${label} is HELD while its bytes are kept aside (byte for byte), said once — then the table starts empty; the answer is whole with its delivery id`, lines);
    confirmOn(F, 'NB', b1.delivery);
  }
  {
    const nDir = fs.mkdtempSync(path.join(tmp, 'carry-n-'));
    const old = Date.now() - TC.OUTSTANDING_MAX_AGE_MS - 60000, rows = {};
    for (let n = 0; n < 1200; n++) rows[`claude:R${n}`] = { at: n < 200 ? old : Date.now() - n, route: 'UserPromptSubmit', kinds: ['notices'] };
    fs.writeFileSync(path.join(nDir, 'turn-carry-outstanding.json'), JSON.stringify(rows));
    const trimSaid = [];
    const st = TC.createOutstanding(nDir, { log: (l) => trimSaid.push(l) });
    ok(st.size() === TC.OUTSTANDING_MAX_ROWS && !st.fromBefore('claude:R5') && gateOf(st.fromBefore('claude:R200')) && verdictOf(st.fromBefore('claude:R1199')),
      `r4 item 3: the table is BOUNDED — rows older than ${TC.OUTSTANDING_MAX_AGE_MS / 3600000} h leave, then the newest ${TC.OUTSTANDING_MAX_ROWS} stay (1200 written, 200 of them old)`, { size: st.size() });
    ok(trimSaid.length === 1 && verdictOf(/held 1200 row\(s\) — 200 past its bound/.test(trimSaid[0])), 'the tidy after r4 (item 3): rows the load\'s bound drops are SAID, once (a cut is never silent)', trimSaid);
    // the size FIRST: a file beyond its byte bound is refused by name and never parsed (a planted 56 MB file held setup 1.2 s)
    const zDir = fs.mkdtempSync(path.join(tmp, 'carry-z-'));
    fs.writeFileSync(path.join(zDir, 'turn-carry-outstanding.json'), JSON.stringify({ 'claude:NBIG': { at: Date.now(), route: 'UserPromptSubmit', kinds: ['notices'] } }) + ' '.repeat(TC.OUTSTANDING_MAX_BYTES));
    const bigSaid = [];
    const big = TC.createOutstanding(zDir, { log: (l) => bigSaid.push(l) });
    ok(!big.fromBefore('claude:NBIG') && big.size() === 0 && bigSaid.length === 1 && gateOf(new RegExp(`is \\d+ B, beyond its ${TC.OUTSTANDING_MAX_BYTES} B bound .* — not read, and nothing is written over it in this run`).test(bigSaid[0])) && big.held()?.code === 'past its bound',
      `the tidy after r4 (item 3), under the store-read law (B-f276): a file past its ${TC.OUTSTANDING_MAX_BYTES} B bound is REFUSED BY NAME before it is read — never parsed (its valid row is not taken), never written over in the run, said once`, bigSaid);
  }
  {
    // ════ the tidy after acceptance r4 (item 1): EVERY CLAIM HAS ITS BOUND FROM THE INSTANT IT IS STAMPED; a failing claim is SAID ════
    const said = [], bound0 = TC.LIMITS.claimBoundMs;
    TC.LIMITS.claimBoundMs = 40;
    const open = (sObj, owner) => TC.open(sObj, { owner, route: 'UserPromptSubmit', turn: 'person', confirm: true, log: (l) => said.push(l) });
    // (a) an answer that claims and NEVER CLOSES (its route threw on the way): the claim ends at its bound, said
    const r1 = { text: 'NEVER-CLOSED' };
    const c1 = open({}, 'claude:NCL1');
    c1.claim('msg-stash', () => { r1.ho = TC.CLAIM_TAG; return () => { if (r1.ho === TC.CLAIM_TAG) delete r1.ho; }; }, [r1]);
    // (b) a claim call that throws AFTER its stamp (its release never returned): said, the carry breaks to the legacy answer,
    // the record is UNSTAMPED by its own tag at the close — and the take still runs (marked at send)
    const r2 = { text: 'THROWN-AFTER' };
    const c2 = open({}, 'claude:NCL2');
    let took = 0;
    const rel2 = c2.claim('jobs-stash', () => { r2.ho = TC.CLAIM_TAG; throw new Error('planted after the stamp'); }, [r2]);
    c2.stage('jobs-stash', () => { took++; }, { release: rel2 });
    const d2 = c2.close(c2.wrap('THROWN-AFTER'), null);
    // (c) the legacy carry (a caller without the header, or a failed open) books its claims too
    const r3 = { text: 'LEGACY-NEVER-CLOSED' };
    TC.legacyCarry({ owner: 'claude:NCL3', route: 'UserPromptSubmit', log: (l) => said.push(l) }).claim('msg-stash', () => { r3.ho = TC.CLAIM_TAG; return null; }, [r3]);
    const heldAt0 = r1.ho === TC.CLAIM_TAG && r3.ho === TC.CLAIM_TAG;
    await new Promise((r) => setTimeout(r, 120));
    TC.LIMITS.claimBoundMs = bound0;
    const failed = said.filter((l) => /claude:NCL2: the UserPromptSubmit carry failed \(claim: planted after the stamp\)/.test(l));
    ok(gateOf(heldAt0) && !('ho' in r1) && said.filter((l) => /claude:NCL1: an unconfirmed answer's claim on stashed records ended at its \d+-minute bound/.test(l)).length === 1,
      'the tidy after r4 (item 1): a claim\'s BOUND RUNS FROM ITS STAMP — an answer that claimed and never closed (its route threw on the way) releases at the bound, said once', said);
    ok(d2 === null && took === 1 && !('ho' in r2) && failed.length === 1,
      'the tidy after r4 (item 1): a claim call that THROWS after its stamp is SAID (one line) and breaks the carry — the legacy answer takes at send, the record is unstamped by its own tag (its release never came back)', { d2, took, ho: r2.ho, failed });
    ok(!('ho' in r3), 'the tidy after r4 (item 1): the LEGACY carry books its claims too — a claim no close ended is released at its bound', r3);
  }
  {
    const dDir = fs.mkdtempSync(path.join(tmp, 'carry-d-'));
    const F = mk2({ carryDir: dDir });
    add(F, 'ND', quiet); ssm.pushNotice('claude:ND', { kind: 'browser-proposal', text: 'DURABLE' });
    const read = () => { try { return JSON.parse(fs.readFileSync(landed(path.join(dDir, 'turn-carry-outstanding.json')), 'utf8')); } catch { return {}; } };
    const d1 = askOn(F, P, 'ND'); confirmOn(F, 'ND', d1.delivery);
    const rightAfter = 'claude:ND' in read();
    await new Promise((r) => setTimeout(r, TC.LIMITS.clearAfterMs + 40));
    const later = 'claude:ND' in read();
    ok(gateOf(rightAfter) && !later, `r4 item 4: the confirm retires the row only once what it guards is durable — still there at the confirm, gone ${TC.LIMITS.clearAfterMs} ms later (production: 2 s, above the notice store's 500 ms write)`, { rightAfter, later });
  }
  {
    // the unverified drift (verdict r3): a row written under the page key follows the conversation once its id arrives
    const rDir = fs.mkdtempSync(path.join(tmp, 'carry-r-'));
    const keyOf = (x, id) => (x.claudeSessionId ? `claude:${x.claudeSessionId}` : `webui:${id}`);
    const Kr = mk2({ carryDir: rDir, statusKey: keyOf });
    const KR = add(Kr, 'NR2', quiet);
    ssm.pushNotice('webui:NR2', { kind: 'browser-proposal', text: 'DRIFT-1' });
    askOn(Kr, P, 'NR2');                                         // staged under webui:NR2 — never confirmed
    KR.claudeSessionId = 'dddddddd-0000-4000-8000-00000000000d';  // the conversation id arrives
    const cid = 'claude:' + KR.claudeSessionId;
    ssm.pushNotice(cid, { kind: 'browser-proposal', text: 'DRIFT-2' });
    askOn(Kr, T, 'NR2');                                         // the next answer of this conversation (another route): the row follows
    const rows = JSON.parse(fs.readFileSync(landed(path.join(rDir, 'turn-carry-outstanding.json')), 'utf8'));
    ok(cid in rows && !('webui:NR2' in rows), 'the unverified drift: a row written under the PAGE key follows the conversation key at its next answer (rekey) — a later process can match it', Object.keys(rows));
  }
  {
    // lane lg-store-writes (B-0248 U2): THE PROMPT HOOK NEVER WAITS ON THIS FILE — over a writer stand-in that lands nothing
    // until told: a MARK is an act handed to the writer (turn-carry-outstanding.write, rank 0, durable() asked), a clear is
    // PACED, nothing is on disk at the change; the bytes are the rows when the write is due; a table made again while its
    // write is owed lands it first. RED (a mutant copy): the old synchronous save ⇒ the file is there at the mark.
    const standIn = () => {
      const r = { dirties: [], durables: [], flushes: 0, owed: new Map() };
      r.dirty = (file, o) => { r.dirties.push({ file, name: o.name, rank: o.rank }); r.owed.set(file, o.produce); };
      r.durable = (file) => { r.durables.push(file); return Promise.resolve(true); };
      r.pending = (file) => r.owed.has(file);
      r.flushSync = (files) => { r.flushes++; for (const f of files) { const pr = r.owed.get(f); if (pr) { fs.writeFileSync(f, pr()); r.owed.delete(f); } } return { written: files, left: [] }; };
      return r;
    };
    const leg = (Mod, tag) => {
      const uDir = fs.mkdtempSync(path.join(tmp, 'carry-u' + tag + '-')), f = path.join(uDir, 'turn-carry-outstanding.json');
      const rec = standIn(), st = Mod.createOutstanding(uDir, { writer: rec, log: () => { } });
      st.mark('claude:NU', { at: Date.now(), route: 'UserPromptSubmit', kinds: ['notices'] });
      const atMark = fs.existsSync(f);
      st.mark('claude:NV', { at: Date.now(), route: 'UserPromptSubmit', kinds: ['notices'] });
      st.clear('claude:NU');
      return { rec, f, uDir, atMark };
    };
    const u = leg(TC, 'm');
    const [d1, d2, d3] = u.rec.dirties;
    ok(!u.atMark && u.rec.dirties.length === 3 && gateOf(u.rec.dirties.every((d) => d.name === 'turn-carry-outstanding.write')) && d1.rank === 0 && d2.rank === 0 && d3.rank === undefined && u.rec.durables.length === 2,
      'U2 (B-0248): a MARK is an act handed to the store writer (turn-carry-outstanding.write, rank 0, durable() asked), a clear is PACED — nothing is written on the main thread at the change', { atMark: u.atMark, dirties: u.rec.dirties, durables: u.rec.durables.length });
    u.rec.flushSync([u.f]);
    const onDisk = JSON.parse(fs.readFileSync(u.f, 'utf8'));
    ok(Object.keys(onDisk).join() === 'claude:NV', 'U2: the bytes are the rows when the write is due — two marks and a clear are ONE write holding the one row left', onDisk);
    const st2 = TC.createOutstanding(u.uDir, { writer: u.rec, log: () => { } });
    st2.mark('claude:NW', { at: Date.now(), route: 'UserPromptSubmit', kinds: ['notices'] });
    const before = u.rec.flushes;
    const st3 = TC.createOutstanding(u.uDir, { writer: u.rec, log: () => { } });
    ok(u.rec.flushes === before + 1 && gateOf(st3.fromBefore('claude:NW')) && verdictOf(st3.fromBefore('claude:NV')), 'U2: a table made AGAIN in the same process while its write is owed lands it first, then reads it (both rows from before)', { flushes: u.rec.flushes - before });
    const tcSrc = fs.readFileSync(path.join(REPO, 'src/turn-carry.js'), 'utf8');
    const aW = "  const W = () => writer || require('./store-writer.js').storeWriter();\n";
    ok(tcSrc.split(aW).length === 2, 'ANCHOR: the table\'s one writer line');
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const Sync = mutantCopies('seen-marks-u2', REPO).load('src/turn-carry.js', editAnchor(tcSrc, aW, "  const W = () => ({ dirty: (f, o) => fs.writeFileSync(f, o.produce()), durable: async () => true, pending: () => false, flushSync: () => ({ written: [], left: [] }) });\n", "src/turn-carry.js"), 'sync-save');
    const r = leg(Sync, 's');
    ok(gateOf(r.atMark) && r.rec.dirties.length === 0, 'CONTROL (U2): the old synchronous save ⇒ the file is on disk at the mark — the leg\'s first check would be red');
  }
  TC.LIMITS.clearAfterMs = clearAfter0;

}

try { SW.storeWriter().flushSync(); } catch { }   // lane lg-store-writes U2: the writer's owed writes land before the scratch dir goes (no race, no folder left)
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
