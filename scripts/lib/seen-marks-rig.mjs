// THE RIG of test-seen-marks and test-seen-marks-late (主开发 r18381: one suite until then, at ten seconds): the real setupAgentRoutes over a real TaskGroupManager in a temp dir, a Map as the
// session-meta store, and boot-restore's REAL sessionFromMeta as the restart; the folders and groups in the production store's shape; a copy of a product file with a cut (`loadPatched`).
// Each suite keeps its own count of what held (`ok`), and both begin with ./scratch.mjs, so the temp home stands before this file is loaded.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SEEN = require('../../src/seen-marks.js');
const { TaskGroupManager } = require('../../src/task-groups.js');
const ROUTES = require('../../src/agent-routes.js');
// lane lg-store-writes (B-0248 U2): the outstanding table goes through THE STORE WRITER — a read of its FILE here first lands
// what the process's writer still owes for it (the hub's own exit does the same for every store)
const SW = require('../../src/store-writer.js');
const landed = (f) => { try { SW.storeWriter().flushSync([f]); } catch { } return f; };
const VERSION = require('../../package.json').version;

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

const work = path.join(tmp, 'work');
// the backlog's parkers / claimants: 13 peers (the session under test holds none — its per-turn cleanup nudge is not the subject)
const PEERS = Array.from({ length: 13 }, (_, i) => `claude:P${i}`);
fs.mkdirSync(work, { recursive: true });

let patchN = 0;
const loadPatched = (rel, cuts) => {
  let out = fs.readFileSync(path.join(REPO, rel), 'utf8');
  for (const [a, b] of cuts) { if (!out.includes(a)) throw new Error(`patch anchor missing in ${rel}: ${a.slice(0, 60)}`); out = out.split(a).join(b); }
  out = out.replace(/require\('(\.\.?\/[^']+)'\)/g, (_, m) => `require(${JSON.stringify(path.join(REPO, path.dirname(rel), m))})`);
  out = out.replace(/require\('([a-z@][^'.][^']*)'\)/g, (_, m) => `require(${JSON.stringify(require.resolve(m, { paths: [path.join(REPO, path.dirname(rel))] }))})`);
  const f = path.join(tmp, `patched-${patchN++}-${path.basename(rel)}`);
  fs.writeFileSync(f, out); loadPatched.last = f;   // (for a leg whose copy of one file loads the copy of another)
  return require(f);
};

export { KEY_DOC, SEEN, TaskGroupManager, ROUTES, SW, landed, VERSION, B, tmp, quiet, routeLog, hush, brSrc, sfmSrc, sessionFromMetaAt, sessionFromMeta, mkMeta, mkRig, mkSession, seedMeta, restart, WORDS, textOf, T0, SHAPES, warmMembership, mkStore, work, PEERS, loadPatched };
