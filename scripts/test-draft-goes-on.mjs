#!/usr/bin/env node
// test-draft-goes-on.mjs — WHAT A PERSON HAD TYPED GOES ON WITH ITS CONVERSATION (row B-cf46, 主开发 r17167, lane bl-paired-term). A chat's box is kept under its RUN's id, and
// a Resume begins a new run: words typed and not sent, and words the end of a program had put back, stood under a run nobody shows any more. The new box was empty.
// THE RIG: the REAL create, the REAL end of a program (src/server/session-stdout.js over a stand-in pty) and a person's REAL Terminate, the REAL drafts store on a file, the REAL
// kept records, and pages: the REAL StateSync (src/lib/utils.js, cut verbatim) behind the REAL door (src/ws-handler.js). Nothing is spawned.
//   ① the scene: typed, the program ends, Resume (and the starts nobody pressed) · ② moved once · ③ a run that lives, a fork, a terminal, another machine
//   ④ the hub restarted in between · ⑤ the drafts cannot be read · ⑥ what a page still writes under the ended run · ⑦ the page's box at an end, and the sentence
// Run: node scripts/test-draft-goes-on.mjs
import { scratchDir, scratchHome, landingWriter, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
const RED_WRITER = (from, to, tag) => { const f = M.write(PARTS.writer, anchored(read(PARTS.writer), from, to, tag), tag); return RED('create', "require('./server/queue-putback.js').create({ getSyncStore }).goesOn(", `require(${J(f)}).create({ getSyncStore }).goesOn(`, tag + '-read'); };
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
  /** a page of the person: its socket, its own store of drafts, and what it heard; `type` = the box's autosave; `box` = what a window opened on that run shows */
  hub.page = async () => {
    const globals = [], states = [], hears = {}, P = { heard: [], hear: (m) => { P.heard.push(m); }, up: true };
    const sock = { readyState: 1, bufferedAmount: 0, send: (t) => { if (P.up) { const m = JSON.parse(t); P.heard.push(m); for (const g of [...globals]) g(m); } }, on: (ev, fn) => { hears[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    wss.clients.add(sock); on.connection(sock); pages.add(P);
    P.sync = new (syncClass(stores))({ onGlobal: (h) => globals.push(h), onStateChange: (h) => states.push(h), send: (d) => { hears.message(J(d)); } });
    P.read = await P.sync.init('drafts');
    P.type = (run, words) => P.sync.set('drafts', 'chat:' + run, words);
    P.box = (run) => P.sync.get('drafts', 'chat:' + run) || '';
    P.press = (m) => hears.message(J(m));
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
  const now = await scene({}), was = await scene(RED_WRITER('lay(r); store.delete(was); log(', 'lay(r); log(', 'copied, not moved'));
  ok(now.old === null && now.page === '' && now.third === 'the second run\'s own', 'the ended run holds nothing any more, at the hub and on the page; the run after next takes the last one\'s words alone', now);
  ok(was.old === BOTH, `RED (copied): the words stand in two places — ${J(was)}`);
}

say('— ③ who keeps or takes nothing —');
{
  // a run that lives: its end was asked and could not be proven, so it is noted and still listed
  const lives = async (W) => {
    const hub = hubOn(folders()), A = await hub.page(), cid = CID(), one = await start(hub, cid), lines = []; A.type(one.id, WORDS); OPS.noteRun(hub.active, one.id, one.session);
    const noted = OPS.lastChatOf(hub.active, 'claude', null, cid) === one.id, go = (alive) => W.create({ getSyncStore: (n) => (n === 'drafts' ? hub.store : null), log: (l) => lines.push(l) }).goesOn({}, 'another-run', one.id, alive);
    go(() => hub.active.has(one.id)); const kept = box(hub, one), taken = hub.store.get('chat:another-run') ?? null; go(() => false);
    return { noted, kept, taken, after: hub.store.get('chat:another-run') ?? null, lines };
  };
  const W = require(at(PARTS.writer)), now = await lives(W), was = await lives(M.load(PARTS.writer, anchored(read(PARTS.writer), 'if (lives() || store', 'if (store', 'a run that lives is not asked'), 'living'));
  ok(now.noted && now.kept === WORDS && now.taken === null && now.after === WORDS, 'a run that is still listed keeps its own words; once it is gone they go on', now);
  ok(was.kept === null && was.taken === WORDS, `RED (not asked): the words leave a run that lives — ${J(was)}`);
  ok(now.lines.length === 1 && !now.lines[0].includes(WORDS) && now.lines[0].includes(`${WORDS.length} chars`), 'the journal says how much went on, never what', now.lines);
  // a fork, then the conversation itself
  const fork = async (mods) => { const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), f = await start(hub, cid, { fork: true }), own = { fork: box(hub, f), old: box(hub, one) }; await ends(hub, f); const two = await start(hub, cid); return { ...own, next: box(hub, two) }; };   // (while the fork waits for its first message the conversation itself is refused by name)
  const f1 = await fork({}), f2 = await fork(RED('create', "!!data.resume && !!data.resumeId && !data.fork;", "!!data.resume && !!data.resumeId;", 'a fork takes them along'));
  ok(f1.fork === null && f1.old === BOTH && f1.next === BOTH, 'a fork takes nothing along, and ended before its first message it is no «last run»: the conversation\'s own Resume after it finds its words', f1);
  ok(f2.fork === BOTH && f2.next === null, `RED (a fork as well): the fork has them, the conversation has not — ${J(f2)}`);
  // a terminal in between has no box
  const term = async (mods) => { const hub = hubOn(folders(), { mods }), A = await hub.page(), cid = CID(), one = await typedAndEnded(hub, cid, A), t = await start(hub, cid, { mode: 'terminal' }), own = { terminal: box(hub, t), old: box(hub, one) }; await ends(hub, t); const two = await start(hub, cid); return { ...own, next: box(hub, two) }; };
  const t1 = await term({}), t2 = await term(RED('create', "data.mode === 'chat' && !!data.resume", '!!data.resume', 'a terminal takes them along'));
  ok(t1.terminal === null && t1.old === BOTH && t1.next === BOTH, 'a terminal takes nothing and is no «last run»: the next chat finds the words', t1);
  ok(t2.terminal === BOTH && t2.next === null, `RED (a terminal as well): the words stand where no box is — ${J(t2)}`);
  // the same conversation's copy on another machine, and a run whose shown id is its source's
  const notes = (O) => { const live = new Map(), id = CID(), S = (o) => ({ mode: 'chat', backend: 'claude', claudeSessionId: id, ...o }), note = (k, x) => { live.set(k, x); O.noteRun(live, k, x); live.delete(k); };
    note('there', S({ host: 'm-1' })); const here = O.lastChatOf(live, 'claude', null, id), there = O.lastChatOf(live, 'claude', 'm-1', id); note('codex', S({ backend: 'codex' })); note('waits', S({ _forkRequested: true, _forkSourceId: id, claudeSessionId: id })); note('term', S({ mode: 'terminal' }));
    O.noteRun(live, 'stale', S({})); return { here, there, after: O.lastChatOf(live, 'claude', null, id) }; };
  const n1 = notes(OPS), n2 = notes(M.load(PARTS.ops, anchored(read(PARTS.ops), "[backend || 'claude', host || '', String(id)]", "[backend || 'claude', '', String(id)]", 'the machine is not asked'), 'any-machine'));
  ok(n1.here === null && n1.there === 'there' && n1.after === null, 'a run is found by its own machine\'s conversation: never by a copy\'s elsewhere, another harness\'s, a terminal, or a run that is no longer the listed one', n1);
  ok(n2.here === 'there', `RED (the machine not asked): the copy's run is taken for this one's — ${J(n2)}`);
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
  const NOT_KEPT = RED('create', "const keptChat = goesOnHere() ? await OPS.keptChatOf(backend, String(data.resumeId)) : null;", 'const keptChat = null;', 'the kept record is not asked');
  for (const [what, o] of [['its program ended by itself', {}], ['a person ended it', { press: true }]]) {
    const now = await between({}, o), was = await between(NOT_KEPT, o);
    ok(now.box === WORDS && now.old === null, `${what}, the hub restarted, Resume: the box holds the words`, now);
    ok(was.box === '' && was.old === WORDS, `RED (memory alone): the box is empty — ${J(was)}`);
  }
  const m1 = await between({}, { other: true }), m2 = await between(RED('create', "keptChat && keptChat.host === (session.host || '') ?", 'keptChat ?', 'the record\'s machine is not asked'), { other: true });
  ok(m1.box === '' && m1.old === WORDS, 'the kept record of a copy on another machine gives nothing to this one', m1);
  ok(m2.box === WORDS, `RED (its machine not asked): the copy's words land here — ${J(m2)}`);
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
    const now = () => ({ box: box(hub, two), old: box(hub, one) });
    A.type(one.id, WORDS); out.same = now();
    A.type(one.id, WORDS + ', and more'); out.grown = { ...now(), b: B.box(two.id) };
    B.type(two.id, ''); B.type(two.id, 'the next message'); A.type(one.id, WORDS + ', and more\nand this'); out.sent = now();
    B.type(two.id, ''); await ends(hub, two); const three = await start(hub, cid); A.type(one.id, 'from a page that was away'); out.chain = { two: box(hub, two), three: box(hub, three) };
    return out;
  };
  const now = await late({}), was = await late(RED('store', '    if (senderWs && this.late(key, value)) { this._ack(key, senderWs); return; }', '    ', 'the ended run takes it as before')), unchained = await late(RED_WRITER('        if (store.late(key, value)) return true;', '        ', 'the next run is not asked'));
  ok(now.same.box === WORDS && now.same.old === null, 'the same words again: nothing is laid twice, and the ended run holds nothing', now.same);
  ok(now.grown.box === WORDS + ', and more' && now.grown.b === now.grown.box && now.grown.old === null, 'typed on to the last moment: the longer form stands in the new box, on every page', now.grown);
  ok(now.sent.box === 'and this\n\nthe next message' && now.sent.old === null, 'the words were sent since: only what is new in the write goes in front', now.sent);
  ok(now.chain.two === null && now.chain.three === 'from a page that was away\n\n', 'the run they went to has ended as well: the write goes on to the one after it', now.chain);
  ok(was.grown.box === WORDS && was.grown.old === WORDS + ', and more', `RED (taken as before): the last words stand under the ended run — ${J(was.grown)}`);
  ok(unchained.chain.two !== null && unchained.chain.three === null, `RED (one step alone): they stand under the second ended run — ${J(unchained.chain)}`);
  // the rule alone
  const R = require(at(PARTS.rule)), RR = M.load(PARTS.rule, anchored(read(PARTS.rule), 'at = next < 0 ? -1 : next + PUTBACK_SEP.length;', 'at = -1;', 'the whole of it or nothing'), 'no-tail'), put = 'put back\n\n';
  const L = (rule, o) => { const l = rule.lateDraft(o); return l && l.text; }, unseen = { moved: put + 'typed', prefix: put + 'typed', now: put + 'typed', value: 'typed on' };
  ok(L(R, unseen) === put + 'typed on' && L(R, { ...unseen, moved: put, prefix: put, now: put, value: 'new' }) === put + 'new', 'a page that had not seen what the end put in front: its write goes on behind those words', { unseen: L(R, unseen) });
  ok(L(RR, unseen) !== put + 'typed on', `RED (the whole or nothing): the words stand twice — ${J(L(RR, unseen))}`);
  ok(L(R, { moved: 'a', prefix: 'a', now: 'a', value: ' \n' }) === null && L(R, { moved: 'abc', prefix: 'abc', now: '', value: 'ab' }) === null && L(R, { value: 'x' }) === 'x\n\n' && R.draftGoesOn('  \n', 'x') === null, 'blanks, and less than what went on, change nothing; where nothing had gone on the write itself goes in');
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
  const KEY = 'The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', VIEW = read('src/lib/chat-view.js'), exit = VIEW.slice(VIEW.indexOf("op.subtype === 'queue-putback' && op.by === 'exit'")).slice(0, 400);
  ok(exit.includes(`t('${KEY}'`) && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(J(KEY) + ': "')), 'the sentence at an end says where the words are, in three languages');
}
report();
