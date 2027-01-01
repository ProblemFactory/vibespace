#!/usr/bin/env node
// test-draft-goes-on.mjs — WHAT A PERSON HAD TYPED GOES ON WITH ITS CONVERSATION (row B-cf46, 主开发 r17167, lane bl-paired-term). A chat's box is kept under its RUN's id, and
// a Resume begins a new run: words typed and not sent, and words the end of a program had put back, stood under a run nobody shows any more. The new box was empty.
// THE RIG: the REAL create, the REAL end of a program (src/server/session-stdout.js over a stand-in pty) and a person's REAL Terminate, the REAL drafts store on a file, the REAL
// kept records, and pages: the REAL StateSync over the REAL socket manager (src/lib/utils.js, src/lib/ws.js, cut verbatim) behind the REAL door (src/ws-handler.js). Nothing is spawned.
//   ① the scene: typed, the program ends, Resume (and the starts nobody pressed) · ② moved once · ③ a run that lives, a fork, a terminal, another machine
//   ④ the hub restarted in between · ⑤ the drafts cannot be read · ⑥ what a page still writes under the ended run, all it saved while away too (r17202) · ⑦ the page's box at an
//   end, and the sentence · ⑧ what is left behind in the store holds no run
// Run: node scripts/test-draft-goes-on.mjs
import { scratchDir, scratchHome, landingWriter, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
process.env.HOME = scratchHome('draft-goes-on-home');   // the person's own ~/.claude is never read
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => path.join(REPO, f), J = JSON.stringify;
const say = console.log.bind(console), { ok, report } = checker({ log: say, err: console.error.bind(console) });   // bound here: the rig keeps the hub's journal out of a suite's lines
const { registry, creator, CWD } = runWorld('goes-on');
const read = (f) => fs.readFileSync(at(f), 'utf8'), M = mutantCopies('goes-on', REPO);
const BR = require(at('src/server/boot-restore.js')), OPS = require(at('src/server/conversation-ops.js'));

// ── a page's own store of drafts, cut verbatim ──────────────────────────────────────────────────────────────────────────────────────────
const UTILS = read('src/lib/utils.js'), c0 = UTILS.indexOf('class StateSync {'), c1 = UTILS.indexOf('\nlet _stateSync = null;');
if (!(c0 > 0 && c1 > c0)) throw new Error('src/lib/utils.js: StateSync is not where this suite cuts it');
const syncClass = (stores) => new Function('fetch', 'arrivalVerdict', UTILS.slice(c0, c1) + '\nreturn StateSync;')(async (url) => { const a = stores[String(url).split('/').pop()].snapshotAnswer(); return { ok: a.status === 200, json: async () => JSON.parse(J(a.body)) }; }, require(at('src/sync-arrival.js')).arrivalVerdict);

// …and its socket manager: what is saved while the socket is down waits in order, and goes out at once when it is back, behind the store's own «what did I miss»
const WIRE = read('src/lib/ws.js'), w0 = WIRE.indexOf('const ATTACH_CAPS'), w1 = WIRE.indexOf('\nexport {');
if (!(w0 > 0 && w1 > w0)) throw new Error('src/lib/ws.js: WsManager is not where this suite cuts it');
const managerOver = (src, WebSocket, later) => new (new Function('WebSocket', 'location', 'fetch', 'setTimeout', 'metric', 'window', src.slice(src.indexOf('const ATTACH_CAPS'), src.indexOf('\nexport {')) + '\nreturn WsManager;')(WebSocket, { protocol: 'http:', host: 'hub' }, async () => ({ status: 200 }), later, () => { }, {}))();

// ── one hub's time over an instance's folders ───────────────────────────────────────────────────────────────────────────────────────────
let instances = 0;
const folders = () => { const root = path.join(scratchDir('goes-on-hub'), String(++instances)), F = { root, meta: path.join(root, 'meta'), buf: path.join(root, 'buf'), sock: path.join(root, 'sock'), drafts: path.join(root, 'drafts.json') }; for (const d of [F.meta, F.buf, F.sock]) fs.mkdirSync(d, { recursive: true }); return F; };
// the read of a hub's drafts REFUSED BY PLACEMENT (EIO) while its file is in REFUSE — never a real storage made to fail
const REFUSE = new Set(), eio = (p) => Object.assign(new Error(`EIO: i/o error, read '${path.basename(String(p))}'`), { code: 'EIO' }), realReadSync = fs.readFileSync, realRead = fs.promises.readFile;
fs.readFileSync = function (p, ...a) { if (REFUSE.has(String(p))) throw eio(p); return realReadSync.call(this, p, ...a); };
fs.promises.readFile = function (p, ...a) { if (REFUSE.has(String(p))) return Promise.reject(eio(p)); return realRead.call(this, p, ...a); };
const PARTS = { create: 'src/ws-create.js', door: 'src/ws-handler.js', stdout: 'src/server/session-stdout.js', store: 'src/sync-store.js', ops: 'src/server/conversation-ops.js', writer: 'src/server/queue-putback.js', rule: 'src/queue-putback.js' };
/** a RED copy: one named edit of one part; `red.writer` is loaded through a create that reads it */
const RED = (k, from, to, tag) => ({ [k]: M.load(PARTS[k], anchored(read(PARTS[k]), from, to, tag), tag) });
const RED_WRITER = (from, to, tag) => { const f = M.write(PARTS.writer, anchored(read(PARTS.writer), from, to, tag), tag); return RED('create', "require('./server/queue-putback.js').create({ getSyncStore, activeSessions }).goesOn(", `require(${J(f)}).create({ getSyncStore, activeSessions }).goesOn(`, tag + '-read'); };
const RED_RULE = (from, to, tag) => { const f = M.write(PARTS.rule, anchored(read(PARTS.rule), from, to, tag), tag + '-rule'); return RED_WRITER("require('../queue-putback.js');", `require(${J(f)});`, tag); };
const EACH = RED('store', 'w.saves++;\n    return true;', 'w.saves++; w.land();\n    return true;', 'each save is laid at once');
function hubOn(F, { mods = {} } = {}) {
  const part = (k) => mods[k] || require(at(PARTS[k]));
  const active = new Map(), pages = new Set(), on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  const store = new (part('store').SyncStore)('drafts', F.drafts, wss, { saveDelay: 0, writer: landingWriter() }), stores = { drafts: store }, getSyncStore = (n) => stores[n] || null;
  const told = (s, id, m) => { for (const P of pages) P.hear(m); };
  const eng = part('stdout').create({ rootDir: F.root, BUFFERS_DIR: F.buf, META_DIR: F.meta, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: active, engine: {}, checkClaudeGoalStatus() { },
    broadcastToSession: told, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null,
    getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null, getSyncStore });
  const metaDoor = { readSessionMeta: eng.readSessionMeta, writeSessionMeta: eng.writeSessionMeta, deleteSessionMeta: eng.deleteSessionMeta };
  const api = BR.create({ rootDir: F.root, PORT: 0, BUFFERS_DIR: F.buf, META_DIR: F.meta, SOCKETS_DIR: F.sock, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach() { }, setupSessionPty() { }, ...metaDoor,
    broadcastToSession: told, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note() { } });
  part('ops').provide({ keepEnded: api.keepEnded, endFactsBefore: api.endFactsBefore });   // what server.js hands it, this hub's
  const ptys = [], spawn = () => { const p = { pid: noProcessPid(4243), data: [], exit: [], onData(f) { p.data.push(f); return { dispose() { } }; }, onExit(f) { p.exit.push(f); return { dispose() { } }; }, write(t) { p.wrote.push(String(t)); }, resize() { }, kill() { }, wrote: [] }; ptys.push(p); return p; };
  const H = creator(active, part('create'), { getSyncStore, pty: { spawn }, setupSessionPty: eng.setupSessionPty, SOCKETS_DIR: F.sock, BUFFERS_DIR: F.buf, ...metaDoor });
  const ctx = new Proxy({ activeSessions: active, WS_OPEN: 1, adapterRegistry: registry, BUFFERS_DIR: F.buf, SOCKETS_DIR: F.sock, DTACH_CMD: '/stub/dtach', NODE_CMD: '/n/node', fs, path, os, telemetry: { record() { } }, getSyncStore, serverNotice: () => 1, activeSessionsPayload: () => [],
    broadcastActiveSessions() { }, refreshWebuiPids() { }, broadcastToSession: told, readLayouts: () => ({}), writeLayouts() { }, ...metaDoor }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  part('door').registerWsHandler(wss, ctx);
  const hub = { F, active, store, api, H, wss, ptys };
  /** a page of the person: its socket manager over a socket of the door's, its own store of drafts, and what it heard; `type` = the box's autosave; `box` = what a window opened on that run
   *  shows; `away` / `back` = its link goes and comes; `deaf` = the hub's answers are lost on their way */
  hub.page = async () => {
    const P = { heard: [], hear: (m) => { P.heard.push(m); }, deaf: false }, later = [];
    class Wire {
      constructor() { this.readyState = 0; P.wire = this; }
      open() {
        const hears = this.hears = {}, end = this.end = { readyState: 1, bufferedAmount: 0, on: (ev, fn) => { hears[ev] = fn; }, ping() { }, terminate() { }, close() { },
          send: (t) => { if (this.readyState === 1 && !P.deaf) { P.heard.push(JSON.parse(t)); this.onmessage({ data: t }); } } };
        wss.clients.add(end); on.connection(end); this.readyState = 1; this.onopen();
      }
      send(t) { this.hears.message(t); }
      drop() { this.readyState = this.end.readyState = 3; wss.clients.delete(this.end); this.hears.close(); this.onclose({ code: 1006 }); }
    }
    const manager = managerOver(mods.wire || WIRE, Wire, (fn) => { later.push(fn); return 0; });
    P.sync = new (syncClass(stores))(manager); P.wire.open(); pages.add(P);
    P.read = await P.sync.init('drafts');
    P.type = (run, words) => P.sync.set('drafts', 'chat:' + run, words);
    P.box = (run) => P.sync.get('drafts', 'chat:' + run) || '';
    P.press = (m) => P.wire.hears.message(J(m));
    P.away = () => P.wire.drop();
    P.back = () => { P.deaf = false; for (const fn of later.splice(0)) fn(); P.wire.open(); };
    return P;
  };
  return hub;
}
let seq = 0;
const CID = () => `d4af7000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const start = async (hub, cid, o = {}) => { const x = await hub.H.create({ type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, resume: true, resumeId: cid, reqId: 'r' + (++seq), accountId: 'sub-a1', sessionName: 'Made up', ...o }); if (!x.session) throw new Error('the scene does not form: ' + (x.errs.join(' | ') || 'nothing started')); return { ...x, cid, pty: hub.ptys.at(-1) }; };
/** the program ends by itself: its wrapper's last lines (`says`), its record, then the terminal's own end */
const ends = async (hub, x, says = []) => {
  fs.writeFileSync(path.join(hub.F.buf, x.id + '.json'), J({ mode: 'chat', goal: null, pid: noProcessPid(7), childExitCode: 0 }));
  await quiet(() => { for (const r of says) for (const f of [...x.pty.data]) f(J(r) + '\n'); for (const f of [...x.pty.exit]) f({ exitCode: 0 }); });
  if (!(await until(() => !hub.active.has(x.id)))) throw new Error('the scene does not form: the run did not end');
};
const back = (dropId, ...texts) => ({ type: 'queue_dropped', dropId, by: 'exit', turnId: null, omitted: 0, items: texts.map((text, i) => ({ id: `${dropId}-${i}`, msgId: `m-${dropId}-${i}`, ts: 1, text, cut: false, attachments: [] })) });

const WORDS = 'words not sent', BOTH = 'waited behind the turn\n\n' + WORDS;
/** typed and not sent, a message put back at the end, and the program ends → what stood in that run's box */
const typedAndEnded = async (hub, cid, page) => {
  const one = await start(hub, cid); page.type(one.id, WORDS); await ends(hub, one, [back('e' + (++seq), 'waited behind the turn')]);
  if (hub.store.get('chat:' + one.id) !== BOTH) throw new Error('the scene does not form: the end put nothing back in front of what was typed: ' + J(hub.store.get('chat:' + one.id)));
  return one;
};
const box = (hub, x) => hub.store.get('chat:' + x.id) ?? null;
/** a late save waits until its page has been quiet for a moment (r17229); a stop's flush lays it at once: these scenes wait for no clock */
const laid = (hub, x) => { hub.store.flush(); return box(hub, x); };

say('— ① typed and not sent, the program ends, Resume —');
{
  const scene = async (mods, o = () => ({})) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), B = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), two = await start(hub, cid, o(one));
    if (two.id === one.id) throw new Error('the scene does not form: the Resume began no run of its own');
    return { a: A.box(two.id), b: B.box(two.id), old: box(hub, one), wrote: two.pty.wrote.join('').includes(WORDS) };
  };
  const NONE = RED('create', '          if (goesOnHere()) {', '          if (false) {', 'the release: nothing goes on'), same = (x) => x.a === BOTH && x.b === BOTH && !x.wrote;
  for (const [what, o] of [['the resumed conversation\'s box holds what stood in the ended run\'s, on every page of the person; nothing is sent', undefined], ['…so does a restart on another account, which no press of Resume began', (one) => ({ restartOf: one.id, accountId: 'sub-b2' })]]) {
    const now = await scene({}, o), was = await scene(NONE, o);
    ok(same(now), what, now);
    ok(was.a === '' && was.b === '' && was.old === BOTH, `RED (the release): the box is empty, the words stand under a run nobody shows — ${J(was)}`);
  }
}

say('— ② moved, once —');
{
  const scene = async (mods) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), two = await start(hub, cid), old = box(hub, one);
    A.type(two.id, 'the second run\'s own'); await ends(hub, two); const three = await start(hub, cid);
    return { old, page: A.box(one.id), third: box(hub, three) };
  };
  const now = await scene({}), was = await scene(RED_WRITER('put(key, r.text, r.prefix); store.delete(was); log(', 'put(key, r.text, r.prefix); log(', 'copied, not moved'));
  ok(now.old === null && now.page === '' && now.third === 'the second run\'s own', 'the ended run holds nothing any more, at the hub and on the page; the run after next takes the last one\'s words alone', now);
  ok(was.old === BOTH, `RED (copied): the words stand in two places — ${J(was)}`);
}

say('— ③ who keeps or takes nothing —');
{
  // a run that lives: its end was asked and could not be proven, so it is noted and still listed
  const lives = async (W) => {
    const hub = hubOn(folders()), A = await hub.page(), cid = CID(), one = await start(hub, cid), lines = []; A.type(one.id, WORDS); OPS.noteRun(hub.active, one.id, one.session);
    const noted = OPS.lastChatOf(hub.active, 'claude', null, cid) === one.id, go = (listed) => W.create({ getSyncStore: (n) => (n === 'drafts' ? hub.store : null), activeSessions: listed, log: (l) => lines.push(l) }).goesOn('another-run', one.id);
    go(hub.active); const kept = box(hub, one), taken = hub.store.get('chat:another-run') ?? null; go(new Map());
    return { noted, kept, taken, after: hub.store.get('chat:another-run') ?? null, lines };
  };
  const W = require(at(PARTS.writer)), now = await lives(W), was = await lives(M.load(PARTS.writer, anchored(read(PARTS.writer), 'if (activeSessions.has(from) || store', 'if (store', 'a run that lives is not asked'), 'living'));
  ok(now.noted && now.kept === WORDS && now.taken === null && now.after === WORDS, 'a run that is still listed keeps its own words; once it is gone they go on', now);
  ok(was.kept === null && was.taken === WORDS, `RED (not asked): the words leave a run that lives — ${J(was)}`);
  ok(now.lines.length === 1 && !now.lines[0].includes(WORDS) && now.lines[0].includes(`${WORDS.length} chars`), 'the journal says how much went on, never what', now.lines);
  // two Resumes begun from one ended run: the words go with the first, and so does what a page still writes under the ended one
  const both = async (W) => {
    const hub = hubOn(folders()), P = await hub.page(), w = W.create({ getSyncStore: () => hub.store, activeSessions: new Map([['r-2', {}], ['r-3', {}]]), log() { } }), at2 = (id) => hub.store.get('chat:' + id) ?? null;
    P.type('r-1', WORDS); w.goesOn('r-2', 'r-1'); w.goesOn('r-3', 'r-1'); const once = [at2('r-2'), at2('r-3')]; P.type('r-1', WORDS + ', and more'); hub.store.flush(); return { once, late: [at2('r-2'), at2('r-3')] };
  };
  const b1 = await both(W), b2 = await both(M.load(PARTS.writer, anchored(read(PARTS.writer), 'if (activeSessions.has(from) || store.goneTo(was)) return;', 'if (activeSessions.has(from)) return;', 'the first is not asked for'), 'the-second-too'));
  ok(J(b1) === J({ once: [WORDS, null], late: [WORDS + ', and more', null] }), 'two Resumes begun from one ended run: its words, and what is written there late, stand with the first', b1);
  ok(b2.late[0] === WORDS && b2.late[1] !== null, `RED (the first not asked for): the late words stand with the second — ${J(b2.late)}`);
  // a page's flush is one act: one line with a count; and where the ended run is listed again before it is laid, the words are its own
  const burst = async (mods, again) => {
    const hub = hubOn(folders(), { mods }), P = await hub.page(), listed = new Map([['r-2', {}]]), lines = [], at2 = (id) => hub.store.get('chat:' + id) ?? null;
    P.type('r-1', WORDS); W.create({ getSyncStore: () => hub.store, activeSessions: listed, log: (l) => lines.push(l) }).goesOn('r-2', 'r-1'); lines.length = 0;
    for (const more of [', a', ', and mroe', ', and more']) P.type('r-1', WORDS + more);
    if (again) listed.set('r-1', {}); hub.store.flush(); return { lines, own: at2('r-1'), next: at2('r-2') };
  };
  const j1 = await burst({}), j2 = await burst(EACH), j3 = await burst({}, true), j4 = await burst(RED('store', 'if (!n.lives()) n.take(', 'if (true) n.take(', 'not asked again as it is laid'), true);
  ok(j1.lines.length === 1 && j1.lines[0].includes('(3 saves)') && !j1.lines[0].includes(WORDS) && j1.next === WORDS + ', and more', 'three saves of one page in one flush: one line in the journal, with their count and never a word of them', j1);
  ok(j2.lines.length === 3, `RED (each laid at once): a line for each save — ${j2.lines.length}`);
  ok(j3.own === WORDS + ', and more' && j3.next === WORDS, 'the ended run is listed again before the flush is laid: the text is its own', j3);
  ok(j4.own === null && j4.next === WORDS + ', and more', `RED (not asked again): it lands with the other run — ${J([j4.own, j4.next])}`);
  // a fork, then the conversation itself
  const fork = async (mods) => { const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), f = await start(hub, cid, { fork: true }), own = { fork: box(hub, f), old: box(hub, one) }; await ends(hub, f); const two = await start(hub, cid); return { ...own, next: box(hub, two) }; };   // (while the fork waits for its first message the conversation itself is refused by name)
  const f1 = await fork({}), f2 = await fork(RED('create', "!!data.resume && !!data.resumeId && !data.fork;", "!!data.resume && !!data.resumeId;", 'a fork takes them along'));
  ok(f1.fork === null && f1.old === BOTH && f1.next === BOTH, 'a fork takes nothing along, and ended before its first message it is no «last run»: the conversation\'s own Resume after it finds its words', f1);
  ok(f2.fork === BOTH && f2.next === null, `RED (a fork as well): the fork has them, the conversation has not — ${J(f2)}`);
  // a terminal in between has no box
  const term = async (mods) => { const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), t = await start(hub, cid, { mode: 'terminal' }), own = { terminal: box(hub, t), old: box(hub, one) }; await ends(hub, t); const two = await start(hub, cid); return { ...own, next: box(hub, two) }; };
  const t1 = await term({}), t2 = await term(RED('create', "(data.mode === 'chat' || third) && !!data.resume", '!!data.resume', 'a terminal takes them along'));
  ok(t1.terminal === null && t1.old === BOTH && t1.next === BOTH, 'a terminal takes nothing and is no «last run»: the next chat finds the words', t1);
  ok(t2.terminal === BOTH && t2.next === null, `RED (a terminal as well): the words stand where no box is — ${J(t2)}`);
  // the same conversation's copy on another machine, and a run whose shown id is its source's
  const notes = (O) => { const live = new Map(), id = CID(), S = (o) => ({ mode: 'chat', backend: 'claude', claudeSessionId: id, ...o }), note = (k, x) => { live.set(k, x); O.noteRun(live, k, x); live.delete(k); };
    note('there', S({ host: 'm-1' })); const here = O.lastChatOf(live, 'claude', null, id), there = O.lastChatOf(live, 'claude', 'm-1', id); note('codex', S({ backend: 'codex' })); note('waits', S({ _forkRequested: true, _forkSourceId: id, claudeSessionId: id })); note('term', S({ mode: 'terminal' }));
    O.noteRun(live, 'stale', S({})); const after = O.lastChatOf(live, 'claude', null, id); note('third', S({ mode: 'terminal', form: 'interactive' })); return { here, there, after, third: O.lastChatOf(live, 'claude', null, id) }; };
  const n1 = notes(OPS), n2 = notes(M.load(PARTS.ops, anchored(read(PARTS.ops), "?.chats.get(host || '')", '?.chats.values().next().value', 'the machine is not asked'), 'any-machine'));
  ok(n1.here === null && n1.there === 'there' && n1.after === null, 'a run is found by its own machine\'s conversation: never by a copy\'s elsewhere, another harness\'s, a terminal, or a run that is no longer the listed one', n1);
  // …one of the third mode, Chat (interactive), has a box (row B-1c52): it takes the words along, and the next run of either kind finds them
  const form = async (mods) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(); await typedAndEnded(hub, cid, A); const before = new Set(hub.active.keys()), errs = []; process.env.VIBESPACE_CHAT_INTERACTIVE = '1';
    try { await quiet(() => hub.H.handle({ readyState: 1, _personPage: true, send: (t) => { const m = JSON.parse(t); if (m.type === 'error') errs.push(m.code || m.message); } }, { type: 'create', reqId: 'r' + (++seq), backend: 'claude', cwd: CWD, mode: 'terminal', form: 'interactive', resume: true, resumeId: cid, accountId: 'sub-a1', sessionName: 'Made up' })); } finally { delete process.env.VIBESPACE_CHAT_INTERACTIVE; }
    const id = [...hub.active.keys()].find((k) => !before.has(k)); if (!id || hub.active.get(id).form !== 'interactive') throw new Error('the scene does not form: ' + (errs.join(' | ') || 'no such run'));
    const own = hub.store.get('chat:' + id) ?? null; await ends(hub, { id, pty: hub.ptys.at(-1) }); const two = await start(hub, cid); return { own, next: box(hub, two) };
  };
  const i1 = await form({}), i2 = await form(RED('create', "(data.mode === 'chat' || third)", "data.mode === 'chat'", 'the third mode has no box')), n3 = notes(M.load(PARTS.ops, anchored(read(PARTS.ops), "(session.mode === 'chat' || session.form === 'interactive')", "session.mode === 'chat'", 'its end is no last run'), 'third-no-last-run'));
  ok(n1.third === 'third' && i1.own === BOTH && i1.next === BOTH, 'one of the third mode has a box: the words go on into it, and from it into the next chat', { i1, third: n1.third });
  ok(i2.own === null && i2.next === null && n3.third === null, `RED (as a terminal): it does not have them, and the next chat finds an empty box; its end is no «last run» — ${J([i2, n3.third])}`);
  ok(n2.here === 'there', `RED (the machine not asked): the copy's run is taken for this one's — ${J(n2)}`);
  // a chat that ended while its next conversation, begun by a clear, was not taken as its own yet (主开发 r18599): a Resume of that one finds the box; a terminal's hook is no such word
  const next = (O) => { const live = new Map(), [was, named] = [CID(), CID()], end = (mode) => { const x = { mode, backend: 'claude', claudeSessionId: null, backendSessionId: null, _nobody: { was, named, left: true, why: 'left-out' } }; live.set(mode, x); O.noteRun(live, mode, x); live.delete(mode); return [O.lastChatOf(live, 'claude', null, named), (O.endedPlaceOf(live, `claude:${named}`) || {}).at > 0]; }; return [end('terminal'), end('chat')]; };
  const x1 = next(OPS), x2 = next(M.load(PARTS.ops, anchored(read(PARTS.ops), " || require('../window-standing.js').endsIn(session) : null;", ' : null;', 'nobody ends in no conversation'), 'nobody-ends'));
  ok(J(x1) === J([[null, false], ['chat', true]]) && J(x2) === J([[null, false], [null, false]]), 'a chat that is nobody for the moment ends in the conversation its clear began, a terminal does not (RED, the id it holds alone: no Resume finds what it left)', { x1, x2 });
}

say('— ④ the hub restarted in between —');
{
  const saved = (F, id) => { try { return JSON.parse(realReadSync(F.drafts, 'utf8')).data['chat:' + id] ?? null; } catch { return undefined; } };
  const between = async (mods, { press = false, other = false } = {}) => {
    const F = folders(), hub = hubOn(F), A = await hub.page(), cid = CID(), one = await start(hub, cid); A.type(one.id, WORDS);
    if (press) { fs.writeFileSync(path.join(F.buf, one.id + '.json'), J({ mode: 'chat', goal: null })); await quiet(() => A.press({ type: 'kill', sessionId: one.id })); } else await ends(hub, one);
    const kept = path.join(F.meta, one.session.sockName + '.json.stopped');
    if (!(await until(() => !hub.active.has(one.id) && fs.existsSync(kept) && saved(F, one.id) === WORDS))) throw new Error('the scene does not form: no kept record of the end, or its words are not on disk');
    if (other) { const rec = JSON.parse(realReadSync(kept, 'utf8')); rec.host = 'm-1'; fs.writeFileSync(kept, J(rec)); }
    const next = hubOn(F, { mods }), P = await next.page(), two = await start(next, cid);
    return { box: P.box(two.id), old: box(next, one) };
  };
  const NOT_KEPT = RED('create', "const keptChat = goesOnHere() && !OPS.lastChatOf(activeSessions, backend, data.hostId, data.resumeId) ? await OPS.keptChatOf(backend, String(data.resumeId)) : null;", 'const keptChat = null;', 'the kept record is not asked');
  for (const [what, o] of [['its program ended by itself', {}], ['a person ended it', { press: true }]]) {
    const now = await between({}, o), was = await between(NOT_KEPT, o);
    ok(now.box === WORDS && now.old === null, `${what}, the hub restarted, Resume: the box holds the words`, now);
    ok(was.box === '' && was.old === WORDS, `RED (memory alone): the box is empty — ${J(was)}`);
  }
  const m1 = await between({}, { other: true }), m2 = await between(RED('create', "keptChat && keptChat.host === (session.host || '') ?", 'keptChat ?', 'the record\'s machine is not asked'), { other: true });
  ok(m1.box === '' && m1.old === WORDS, 'the kept record of a copy on another machine gives nothing to this one', m1);
  ok(m2.box === WORDS, `RED (its machine not asked): the copy's words land here — ${J(m2)}`);
}

{
  // the kept record is read only where this hub's memory knows nothing
  const real = OPS.keptChatOf, asks = async (mods) => { const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(); await typedAndEnded(hub, cid, A); let n = 0; OPS.keptChatOf = (...a) => { n++; return real(...a); }; try { await start(hub, cid); const known = n; await start(hubOn(folders(), { mods }), cid); return [known, n - known]; } finally { OPS.keptChatOf = real; } };
  const now = await asks({}), was = await asks(RED('create', 'goesOnHere() && !OPS.lastChatOf(activeSessions, backend, data.hostId, data.resumeId) ? await', 'goesOnHere() ? await', 'the kept record is asked each time'));   // stale-pins: kept — the red copy's own text
  ok(J(now) === '[0,1]', 'the kept record is asked only where this hub\'s memory knows nothing: not after an end it saw, once where it saw none', now);
  ok(J(was) === '[1,1]', `RED (asked each time): ${J(was)}`);
}

say('— ⑤ the drafts cannot be read —');
{
  const held = async (mods) => {
    const F = folders(), hub = hubOn(F), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A);
    const kept = path.join(F.meta, one.session.sockName + '.json.stopped'), onDisk = () => { try { return realReadSync(F.drafts, 'utf8'); } catch { return ''; } };
    if (!(await until(() => fs.existsSync(kept) && onDisk().includes(WORDS)))) throw new Error('the scene does not form: no kept record of the end, or its words are not on disk');
    const bytes = onDisk(); REFUSE.add(F.drafts);
    const next = hubOn(F, { mods }), P = await next.page(), two = await start(next, cid), out = { held: next.store.held(), during: box(next, two), file: onDisk() === bytes };
    REFUSE.delete(F.drafts); await quiet(() => next.store._hold.again()); await until(() => P.box(two.id) !== '', 400);
    Object.assign(out, { after: box(next, two), old: box(next, one), page: P.box(two.id) });
    // a page's write that was on its way when the words landed (its box had not shown them) keeps them in front
    P.press({ type: 'state-set', store: 'drafts', key: 'chat:' + two.id, value: 'typed there', basedOn: 0 }); out.belt = box(next, two);
    next.store._hold.stop(); hub.store._hold?.stop(); return out;
  };
  const now = await held({}), was = await held(RED('store', 'if (!this.held()) { fn(false); return; }', 'fn(false); return;', 'nobody waits for the read'));
  ok(now.held && now.during === null && now.file, 'while they cannot be read nothing moves and nothing is emptied: the file is as it was', now);
  ok(now.after === BOTH + '\n\n' && now.page === now.after && now.old === null, '…once they read, the words stand in the new run\'s box, on the page too, and nowhere else', now);
  ok(now.belt === BOTH + '\n\ntyped there', '…and in front of what a page had typed there before it heard', now.belt);
  ok(was.after === null && was.old === BOTH, `RED (nobody waits): after the lift the box is empty — ${J(was)}`);
}

say('— ⑥ what a page still writes under the ended run —');
{
  const late = async (mods) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), B = await hub.page(), cid = CID(), one = await start(hub, cid), out = {}; A.type(one.id, WORDS); await ends(hub, one); const two = await start(hub, cid);
    const now = () => ({ box: laid(hub, two), old: box(hub, one) });
    A.type(one.id, WORDS); out.same = now();
    A.type(one.id, WORDS + ', and more'); out.grown = { ...now(), b: B.box(two.id) };
    B.type(two.id, ''); B.type(two.id, 'the next message'); A.type(one.id, WORDS + ', and more\nand this'); out.sent = now();
    B.type(two.id, ''); await ends(hub, two); const three = await start(hub, cid); A.type(one.id, 'from a page that was away'); out.chain = { two: laid(hub, two), three: box(hub, three) };
    return out;
  };
  const now = await late({}), was = await late(RED('store', '    if (senderWs && this.late(key, value, basedOn, senderWs)) { this._ack(key, senderWs); return; }', '    ', 'the ended run takes it as before')), unchained = await late(RED_WRITER('for (let next; !activeSessions.has(to.slice(5)) && (next = store.goneTo(to));) to = next;', '', 'the next run is not asked'));
  ok(now.same.box === WORDS && now.same.old === null, 'the same words again: nothing is laid twice, and the ended run holds nothing', now.same);
  ok(now.grown.box === WORDS + ', and more' && now.grown.b === now.grown.box && now.grown.old === null, 'typed on to the last moment: the longer form stands in the new box, on every page', now.grown);
  ok(now.sent.box === 'and this\n\nthe next message' && now.sent.old === null, 'the words were sent since: only what is new in the write goes in front', now.sent);
  ok(now.chain.two === null && now.chain.three === 'from a page that was away\n\n', 'the run they went to has ended as well: the write goes on to the one after it', now.chain);
  ok(was.grown.box === WORDS && was.grown.old === WORDS + ', and more', `RED (taken as before): the last words stand under the ended run — ${J(was.grown)}`);
  ok(unchained.chain.two !== null && unchained.chain.three === null, `RED (one step alone): they stand under the second ended run — ${J(unchained.chain)}`);

  // A PAGE THAT WAS AWAY (主开发 r17202): its box stays open while its link is down, and all it saved goes out at once when it is back. Each save is its WHOLE box
  const NEWS = RED_RULE('  if (a >= 0) {', '  if (false) {', 'each save is a piece of news'), D2 = '\n\n';
  /** the page `A` types `before`, its link goes, the run ends and is resumed (`meanwhile` = what is done in the new box), it saves each of `saves`, and its link is back */
  const away = async (mods, { before = null, saves = [], meanwhile = () => { }, lost = false, clock = 0 }) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), D = await hub.page(), cid = CID(), one = await start(hub, cid);
    if (lost) A.deaf = true; if (before !== null) A.type(one.id, before); A.away(); await ends(hub, one); const two = await start(hub, cid); meanwhile(D, two.id);
    for (const words of saves) A.type(one.id, words); const queued = box(hub, two); A.back(); const waits = box(hub, two); if (clock) { await until(() => box(hub, two) !== null, clock); return { waits, box: box(hub, two) }; }
    return { box: laid(hub, two), waits, page: D.box(two.id), old: box(hub, one), queued, hub, D, A, two, one };
  };
  const seen = ({ box: b, page, old }) => J({ box: b, page, old }), is = (x, words) => (x.box ?? '').trim() === words && x.page.trim() === words && x.old === null;
  const FIX = ['please chekc the tests', 'please check the tests', 'please check the tests and push'];
  const c0 = await away(EACH, { saves: FIX }), c1 = await away({}, { saves: FIX }), c2 = await away({ ...NEWS, ...EACH }, { saves: FIX });
  ok(is(c0, FIX[2]), 'the rule alone, save by save (a flush that comes in two bursts): each takes the place of the one before', seen(c0));
  ok(is(c1, FIX[2]) && c1.queued === null, 'three autosaves of a page that was away, a correction in the second: the new box holds its last text, once', seen(c1));
  ok(c2.box.includes(FIX[0]) && c2.box.includes(FIX[2]), `RED (each save a piece of news): one more copy for the correction — ${J(c2.box)}`);
  // …toward a box that has the cursor in it: only what is laid in FRONT lands there, so the flush is laid as one
  const { landDraft } = require(at(PARTS.rule)), under = (x) => x.D.heard.filter((m) => m.type === 'state-sync' && m.key === 'chat:' + x.two.id).reduce((cur, m) => { const v = landDraft({ focused: true, dirty: false, current: cur, incoming: m.value || '', prepended: m.prepended, selStart: cur.length, selEnd: cur.length }); return v.act === 'replace' ? v.value : cur; }, '');
  ok(c1.waits === null && under(c1).trim() === FIX[2], 'the new box has the cursor in it: the flush waits for its end and lands there whole', { waits: c1.waits, box: under(c1) });
  ok(under(c0).trim() === FIX[0], `RED (each laid at once): the box under the cursor holds the first form alone, and its next key saves that over the rest — ${J(under(c0))}`);
  const k1 = await away({}, { saves: FIX, clock: 6000 }), k2 = await away(RED('store', 'w.timer = setTimeout(w.land, LATE_QUIET_MS);', 'w.timer = setTimeout(() => { }, LATE_QUIET_MS);', 'nobody lays it'), { saves: FIX, clock: 400 }), k3 = await away(RED('store', '    for (const w of [...this._lateWaits]) w.land();\n', '', 'a stop lays nothing'), { saves: FIX });
  ok(k1.waits === null && (k1.box || '').trim() === FIX[2], 'nothing more comes from that page: it is laid by itself; and a stop of the hub lays what still waits (the scenes above)', k1);
  ok(k2.box === null && k3.box === null, 'RED (nobody lays it; a stop lays nothing): the words are nowhere', [k2.box, k3.box]);
  const NO_CLEAR = RED('store', "    if (senderWs && this.late(key, '', basedOn, senderWs)) { this._ack(key, senderWs); return; }", '    ', 'an emptied box is not asked');
  const e1 = await away({}, { saves: ['wrong idea', ''] }), e2 = await away(NO_CLEAR, { saves: ['wrong idea', ''] }), e3 = await away({}, { before: WORDS, saves: [''] });
  ok(e1.box === null && e1.page === '' && e3.box === null && e3.page === '' && e3.old === null, 'a save and then an emptied box: the new box is empty; so it is where the words had gone on before the page took them out', { saved: seen(e1), synced: seen(e3) });
  ok((e2.box || '').trim() === 'wrong idea', `RED (an emptied box not asked): the words the person took out come back — ${J(e2.box)}`);
  const PARA = 'para one\n\npara two', m1 = await away({}, { before: PARA, saves: ['para 1\n\npara two'] }), m2 = await away(NEWS, { before: PARA, saves: ['para 1\n\npara two'] }), m3 = await away({}, { before: PARA, saves: ['para one'] });
  ok(is(m1, 'para 1\n\npara two') && is(m3, 'para one'), 'a word changed in the middle of a synced draft of two paragraphs, or the second taken out: the page\'s box stands there as it is', { changed: seen(m1), shorter: seen(m3) });
  ok(m2.box.includes('para one') && m2.box.includes('para 1'), `RED (a piece of news): both stand there — ${J(m2.box)}`);
  // the page is the same one over all its sockets: a save whose answer was lost with the link is its own
  const NAMELESS = { wire: anchored(WIRE, "    if (d && d.type === 'state-set' && d.store === 'drafts' && !d.writer) d = { ...d, writer: this.layoutWriter };", '    ', 'a save says no page') };
  const l1 = await away({}, { before: FIX[0], lost: true, saves: [FIX[1]] }), l2 = await away(NAMELESS, { before: FIX[0], lost: true, saves: [FIX[1]] });
  ok(is(l1, FIX[1]), 'the answer to its last save was lost with the link: what it corrects then still takes that save\'s place', seen(l1));
  ok(l2.box.includes(FIX[0]) && l2.box.includes(FIX[1]), `RED (a save says no page): both stand there — ${J(l2.box)}`);
  // …but what it had not seen as it wrote is not its own: a message put back while its save was on its way, and the link gone before it heard of either
  const crossed = async (mods) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await start(hub, cid); A.type(one.id, WORDS); A.deaf = true;
    await quiet(() => { for (const f of [...one.pty.data]) f(J(back('s' + (++seq), 'waited behind the turn')) + '\n'); }); A.type(one.id, WORDS + ', mroe'); const stood = box(hub, one); A.away();
    await ends(hub, one); const two = await start(hub, cid); A.type(one.id, WORDS + ', more'); A.back(); return { stood, box: laid(hub, two), page: A.box(two.id), old: box(hub, one) };
  };
  const x1 = await crossed({}), x2 = await crossed(RED('store', "saw: op.op === 'set' && Number.isSafeInteger(op.basedOn) ? op.basedOn : op.version };", 'saw: op.version };', 'its last save is all its own'));
  ok(x1.stood === BOTH + ', mroe' && is(x1, BOTH + ', more'), 'a message put back that crossed its last save stays in front of what it corrects then', x1);
  ok(x2.box === WORDS + ', more', `RED (its last save taken for all its own): the message put back is gone — ${J(x2.box)}`);
  // a page that had NOT seen the words: its own go in front, once
  const other = async (mods) => {
    const hub = hubOn(folders(), { mods }), A = await hub.page(), D = await hub.page(), cid = CID(), one = await start(hub, cid);
    D.away(); A.type(one.id, 'from the phone'); D.type(one.id, 'from teh desk'); D.type(one.id, 'from the desk'); await ends(hub, one); const two = await start(hub, cid); D.back(); return { box: laid(hub, two), a: A.box(two.id), d: D.box(two.id) };
  };
  const o1 = await other({}), o2 = await other(RED_RULE('(p.at <= basedOn || ', '(true || ', 'every page has seen them'));
  ok(o1.box === 'from the desk\n\nfrom the phone' && o1.a === o1.box && o1.d === o1.box, 'a page that had not seen what went on puts its own words in front, once, and takes nothing away', o1);
  ok(!o2.box.includes('from the phone'), `RED (taken for a page that had seen them): the other page's words are gone — ${J(o2.box)}`);
  // sent since, or changed by a person in the new box
  const THEN = [WORDS, WORDS + '\n\nand a new thuoght', WORDS + '\n\nand a new thought'], sent = { before: WORDS, saves: THEN, meanwhile: (D, id) => D.type(id, '') };
  const s1 = await away({}, sent), s2 = await away(RED_RULE('const n = newParts(v, [left, stood, box]);', "const n = { text: v, old: '' };", 'the whole box again'), { ...sent, saves: THEN.slice(0, 2) });
  const s0 = await away(EACH, sent);
  ok(is(s1, 'and a new thought') && is(s0, 'and a new thought'), 'the words were sent from the new box meanwhile: only the part that is new as a whole goes in, and its correction takes its place (in one flush, and save by save)', [seen(s1), seen(s0)]);
  ok(s2.box.includes(WORDS), `RED (the whole box again): what was sent stands there again — ${J(s2.box)}`);
  const beside = { before: WORDS, saves: ['words to send'], meanwhile: (D, id) => D.type(id, WORDS + '\n\ntyped at the desk') }, grown = { ...beside, meanwhile: (D, id) => D.type(id, WORDS + ' typed on at the desk') };
  const g1 = await away({}, beside), g2 = await away({}, grown), g3 = await away(RED_RULE('if (free(box, i - 1, -1, -1) && free(box, i + t.length, 1, box.length)) return', 'if (true) return', 'a piece of a text counts'), grown);
  ok(is(g1, 'words to send\n\ntyped at the desk') && is(g2, 'words to send\n\n' + WORDS + ' typed on at the desk'), 'a person typed behind them in the new box: they still stand, and are replaced alone; typed on in the same line they stand no more, and the page\'s text goes in front', { behind: seen(g1), on: seen(g2) });
  ok(g3.box.trim() === 'words to send typed on at the desk', `RED (a piece of a text counts): two people's halves in one line — ${J(g3.box)}`);
  // the belt of the new run knows what stands there now; a restore goes the same road
  const belted = async (mods) => { const x = await away(mods, { before: WORDS, saves: ['words to send'] }); x.D.press({ type: 'state-set', store: 'drafts', key: 'chat:' + x.two.id, value: 'typed there', basedOn: 0 }); return box(x.hub, x.two); };
  const t1 = await belted({}), t2 = await belted(RED_WRITER(' noteOf(to, (belt) => beltSwap(belt, l.old, l.fresh));', '', 'the belt keeps the old words'));
  ok(t1 === 'words to send\n\ntyped there', 'a save of the new box that was on its way keeps the corrected words in front of it, once', t1);
  ok(t2 === WORDS + '\n\ntyped there', `RED (the belt keeps the old words): ${J(t2)}`);
  const restored = async (mods) => { const x = await away(mods, { before: WORDS }); x.A.press({ type: 'state-set', store: 'drafts', key: 'chat:' + x.one.id, value: WORDS + ', the last seconds', basedOn: x.hub.store.version, restore: true }); return { box: laid(x.hub, x.two), old: box(x.hub, x.one), refused: x.A.heard.some((m) => m.type === 'state-restore-refused') }; };
  const r1 = await restored({}), r2 = await restored(RED('store', "    if (senderWs && value != null && value !== '' && this.late(key, value, basedOn, senderWs)) { this._ack(key, senderWs); return 'applied'; }", '    ', 'a restore is refused'));
  ok(r1.box === WORDS + ', the last seconds' && r1.old === null && !r1.refused, 'a page that gives back what a hub lost at a hard end: it goes where the words stand now', r1);
  ok(r2.box === WORDS && r2.refused, `RED (refused, the key written in this life): the last seconds are gone — ${J(r2)}`);
  // the rule alone
  const R = require(at(PARTS.rule)), L = (rule, o) => { const l = rule.lateDraft(o); return l && l.text; }, put = 'put back\n\n', moved = put + 'typed', WR = { laid: [{ at: 10, prefix: put }], at: 9, by: 'p' };
  const on = (o) => ({ pieces: R.frontOf(moved, WR), gone: 12, was: moved, now: moved, basedOn: 9, by: 'p', ...o }), one = (rule, value, o) => L(rule, on({ value, ...o }));
  ok(J([one(R, 'typed on'), one(R, 'tpyed'), one(R, ''), one(R, 'put bak\n\ntyped', { basedOn: 10 })]) === J([put + 'typed on', put + 'tpyed', 'put back', 'put bak\n\ntyped']), 'what the end put in front stays in front of a page that had not seen it, whatever that page writes; one that had seen it writes both', [one(R, 'typed on'), one(R, ''), one(R, 'put bak\n\ntyped', { basedOn: 10 })]);
  const nobody = { pieces: R.frontOf(moved, { at: 20 }), basedOn: 9, by: 'q' }, WHOLE = M.load(PARTS.rule, anchored(read(PARTS.rule), 'cut = next < 0 ? -1 : next + PUTBACK_SEP.length;', 'cut = -1;', 'all of it or nothing'), 'no-tail');
  ok(one(R, 'typed on', nobody) === put + 'typed on' && one(R, 'typed', nobody) === null, 'the hub restarted, nobody knows who wrote them: a text that goes on from their end stands in its place, the same text again changes nothing', one(R, 'typed on', nobody));
  ok(one(WHOLE, 'typed on', nobody) === 'typed on\n\n' + moved, `RED (all of it or nothing): typed twice — ${J(one(WHOLE, 'typed on', nobody))}`);
  const PIECE = M.load(PARTS.rule, anchored(read(PARTS.rule), 'let from = have.has(p) ? p.length : 0;', 'let from = known.some((k) => k && k.includes(p)) ? p.length : 0;', 'a piece of a word counts'), 'a-piece'), look = { ...nobody, was: '', now: 'look at it' };
  ok(one(R, 'ok', look) === 'ok\n\nlook at it' && one(R, 'look at it', look) === null, 'whole parts are compared: «ok» is new beside «look at it»', one(R, 'ok', look));
  ok(one(PIECE, 'ok', look) === null, 'RED (a piece of a word counts): «ok» is dropped without a word');
  // a text that begins with the old one goes on from it, in every script; one short word of a script that sets its words apart may only look so
  const RULE = (from, to, tag) => M.load(PARTS.rule, anchored(read(PARTS.rule), from, to, tag), tag), ASKS = '!(shortWord.test(f.trim()) && letterFirst.test(v.slice(f.length, f.length + 2)))';
  const goes = (rule, old, value) => L(rule, { pieces: rule.frontOf(old, { at: 20 }), gone: 12, was: old, now: old, basedOn: 12, by: 'q', value }), LETTERS = RULE(ASKS, '!/^[\\p{L}\\p{N}_]/u.test(v.slice(f.length))', 'every letter is inside a word'), NONE_ASKED = RULE(ASKS, 'true', 'a short word is not asked');
  const ON = [['看一下日志', '看一下日志和测试'], ['ログを見て', 'ログを見てください'], ['please chec', 'please check the tests'], ['ok', 'ok看一下日志']];
  ok(ON.every(([old, value]) => goes(R, old, value) === value), 'typed on in Chinese or Japanese, or from a word cut in half: the longer text stands in the place of the old one', ON.map(([old, value]) => goes(R, old, value)));
  ok(ON.every(([old, value]) => goes(LETTERS, old, value) === value + '\n\n' + old), `RED (every letter counts as inside a word): both stand there — ${J(ON.map(([old, value]) => goes(LETTERS, old, value)))}`);
  ok(goes(R, 'ok', 'okay, do it') === 'okay, do it\n\nok' && goes(R, 'ok', 'ok, do it') === 'ok, do it', '«ok» and then «okay, do it» are two texts; «ok, do it» goes on from it', [goes(R, 'ok', 'okay, do it'), goes(R, 'ok', 'ok, do it')]);
  ok(goes(NONE_ASKED, 'ok', 'okay, do it') === 'okay, do it', 'RED (a short word not asked): «ok» is gone');
  // each piece by itself: a put-back that page had seen, and behind it what another page typed after it was gone
  const two = put + 'typed elsewhere', apart = { pieces: R.frontOf(two, { laid: [{ at: 10, prefix: put }], at: 12, by: 'x' }), gone: 14, was: two, now: two, basedOn: 11, by: 'q', value: 'put bak' }, ALL = RULE('b < pieces.length && saw(pieces[b]);', 'b < pieces.length && !pieces[b].late;', 'the first seen speaks for the rest');
  ok(L(R, apart) === 'put bak\n\ntyped elsewhere', 'a page takes the place of the put-back it had seen; what another page typed behind it since stays', L(R, apart));
  ok(L(ALL, apart) === 'put bak', `RED (the first seen speaks for the rest): the other page's words are gone — ${J(L(ALL, apart))}`);
  // the blanks a text begins with are its own: they do not grow, in the box and in the belt; the blank line that sets it apart stays
  const five = (rule) => { let s = { pieces: rule.frontOf('', {}), text: '' }, belt = []; for (let i = 1; i <= 5; i++) { s = rule.lateDraft({ pieces: s.pieces, gone: 9, was: '', now: s.text, value: '    foo' + i, basedOn: 3, by: 'q' }); belt = s.put ? [{ version: 1, prefix: s.put }] : rule.beltSwap(belt, s.old, s.fresh); } return [s.text, belt[0].prefix]; };
  const KEEPS = 'if (free(before, before.length - 1, -1, -1)) head = less;', GROWS = RULE(KEEPS, '', 'the old blanks stay'), GLUED = RULE(KEEPS, 'head = less;', 'the blank line goes with them'), shared = { pieces: [{ text: '\n\nfoo', by: 'q', late: true, old: '' }], now: 'A\n\nfoo', value: 'foo two', basedOn: 3, by: 'q' };
  ok(J(five(R)) === J(['    foo5\n\n', '    foo5\n\n']) && L(R, shared) === 'A\n\nfoo two', 'an indented line saved five times stands with its own four blanks, at the hub and in the belt; a text behind another keeps its blank line', [five(R), L(R, shared)]);
  ok(five(GROWS)[0].startsWith(' '.repeat(20)) && five(GROWS)[1].startsWith(' '.repeat(20)) && L(GLUED, shared) === 'Afoo two', `RED (the old blanks stay; the blank line goes with them): ${J([five(GROWS), L(GLUED, shared)])}`);
  const heard = { basedOn: 12, by: 'p' };   // the page heard that they went on: the move itself may have emptied its box
  ok(one(R, '', heard) === null && one(R, 'another thought', heard) === 'another thought\n\n' + moved && one(R, ' \n', nobody) === null && R.draftGoesOn('  \n', 'x') === null, 'a page that has heard of the move takes nothing away by an empty box or by other words; blanks change nothing', [one(R, '', heard), one(R, 'another thought', heard)]);
  const DEAF = RULE(' && basedOn < gone) {', ') {', 'heard of the move or not');
  ok(one(DEAF, '', heard) === '', `RED (heard of the move or not): the box the move emptied takes the words away — ${J(one(DEAF, '', heard))}`);
}

say('— ⑦ the page at an end —');
{
  const INPUT = read('src/lib/chat-input.js'), i0 = INPUT.indexOf('  setReadOnly() {'), i1 = INPUT.indexOf('\n  }\n', i0) + 4, body = INPUT.slice(i0, i1);
  const press = (text) => { const kept = [], me = { _sessionId: 'run-1', _draftTimer: 7, _textarea: { value: WORDS }, _element: { style: {} } }, cleared = []; new Function('saveDraft', 't', 'clearTimeout', `return { ${text.trim()} };`)((...a) => kept.push(a), (x) => x, (x) => cleared.push(x)).setReadOnly.call(me); return { kept, timer: me._draftTimer, cleared, hidden: me._element.style.display, off: me._textarea.disabled }; };
  if (!(i0 > 0 && i1 > i0)) ok(false, 'NOT FORMED: setReadOnly is not where this suite cuts it');
  else {
    const now = press(body), was = press(anchored(body, "saveDraft('chat', this._sessionId, this._textarea.value);", '', 'the release: the last keys wait for a timer'));
    ok(J(now.kept) === J([['chat', 'run-1', WORDS]]) && now.timer === null && now.off === true && now.hidden === 'none', 'the box closes at an end: what its autosave still owes is saved at once', now);
    ok(was.kept.length === 0, `RED (left to the timer): nothing is saved when the box closes — ${J(was)}`);
  }
  const KEY = 'The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', VIEW = read('src/lib/chat-view.js'), exit = VIEW.slice(VIEW.indexOf('  _sayEndPutBack(op) {')).slice(0, 900);
  ok(exit.includes(`t('${KEY}'`) && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(J(KEY) + ': "')), 'the sentence at an end says where the words are, in three languages');
}

say('— ⑧ what is left behind in the store —');
{
  // the note of a unit that went on lives as long as the hub; a run's loaded history goes with the run
  v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'), tick = () => new Promise((r) => setTimeout(r, 5));
  const ended = async (W) => {
    const hub = hubOn(folders()), P = await hub.page(), listed = new Map(), go = W.create({ getSyncStore: () => hub.store, activeSessions: listed, log() { } }).goesOn;
    P.type('e-1', WORDS); const make = () => { const s = { history: ['its loaded history'] }; listed.set('e-2', s); go('e-2', 'e-1'); return new WeakRef(s); }, beltOf = (r) => { const s = r.deref(); return s ? s._putbackBelt.length : null; };   // SYNC helpers: an async function's locals live in its suspended frame
    const run = make(); await tick(); gc(); const belt = beltOf(run); await tick();
    listed.delete('e-2'); await tick(); gc(); await tick(); gc(); await tick(); const gone = beltOf(run) === null;
    P.type('e-1', WORDS + ', and more'); hub.store.flush(); return { belt, gone, box: hub.store.get('chat:e-2') };
  };
  const W = require(at(PARTS.writer)), now = await ended(W), was = await ended(M.load(PARTS.writer, anchored(read(PARTS.writer), 'const noteOf = (to, change) => { const run = activeSessions.get(to.slice(5));', 'const held = activeSessions.get(id), noteOf = (to, change) => { const run = held;', 'the note holds the run'), 'holds-the-run'));
  ok(now.belt === 1 && now.gone && now.box === WORDS + ', and more', 'a resumed run that has ended is let go: the note left in the store holds ids, text and numbers, and still says where a late save goes', now);
  ok(was.belt === 1 && !was.gone, `RED (the note holds the run): it stays in memory with its history — ${J(was)}`);
  const CALLS = [[PARTS.create, '.goesOn(id, last);'], ['src/server/boot-restore.js', '.goesOn(id, orphanIdOf(f, meta));', 'putback.goesOn(sid, id, { shown: true }); return;']];   // (the boot's second one: a second run of one conversation that is retired there, row B-b79a: test-boot-probes-pairs)
  ok(CALLS.every(([f, call, ...more]) => read(f).split('create({ getSyncStore, activeSessions })' + call).length === 2 && more.every((m) => read(f).split(m).length === 2) && read(f).replaceAll('HM.goesOn(', '').split('.goesOn(').length === 2 + more.length), 'the create and the boot hand over two ids and the live map, nothing made inside them', CALLS.map(([f]) => f));
}
report();
