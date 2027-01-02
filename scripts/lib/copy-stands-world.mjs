// scripts/lib/copy-stands-world.mjs — A PAIRED MACHINE, ITS HUB AND THAT HUB'S PAGES, for the suites of row B-1309: scripts/test-copy-stands.mjs
// (what a copy that stands still is drawn as, and what is asked under its line),
// scripts/test-copy-stands-windows.mjs (the windows that are open) and scripts/test-copy-landing-windows.mjs (another file lands over the copy).
// ON IMPORT, for the whole process: HOME is a folder of the run's own, the product is copied into it, and the journal of a refused look is not printed.
import { scratch, anchored } from '../scratch.mjs';
import './gone-when-killed.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const Module = require('node:module');
export const CHECKOUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const made = scratch(path.basename(process.argv[1] || 'copy-stands-world', '.mjs').replace(/^test-/, ''));
fs.mkdirSync(made, { recursive: true });
export const HOME = fs.realpathSync(made);
process.env.HOME = HOME;   // BEFORE the product loads: its stores' folders are this run's own
fs.mkdirSync(path.join(HOME, 't'), { mode: 0o700 }); process.env.TMPDIR = path.join(HOME, 't');   // …and the folder its unpacked copies of compressed records lie in
// the product is read from a copy of src/ in this run's own folder: the copies of a paired machine's files lie in the data folder beside the running src/
export const REPO = path.join(HOME, 'tree'), SRC = path.join(REPO, 'src') + path.sep, COPIES = path.join(REPO, 'data', 'remote-jsonl');
fs.cpSync(path.join(CHECKOUT, 'src'), path.join(REPO, 'src'), { recursive: true });
fs.mkdirSync(path.join(REPO, 'data')); fs.symlinkSync(path.join(CHECKOUT, 'data', 'bin'), path.join(REPO, 'data', 'bin')); fs.symlinkSync(path.join(CHECKOUT, 'node_modules'), path.join(REPO, 'node_modules')); fs.copyFileSync(path.join(CHECKOUT, 'package.json'), path.join(REPO, 'package.json'));
export const buffersDir = path.join(HOME, 'buffers'); fs.mkdirSync(buffersDir);
export const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const say = console.error; console.warn = () => { }; console.error = (l, ...a) => { if (/^\s*✗/.test(String(l))) say(l, ...a); };   // what a refused look writes to the journal is not this run's news

/** the hub, started: every module of it read anew (what it remembered is gone; the copies' folder stays) */
export function start() {
  for (const k of Object.keys(require.cache)) if (k.startsWith(SRC)) delete require.cache[k];
  const at = (f) => require(path.join(SRC, f));
  return { HostManager: at('hosts.js').HostManager, WSH: at('ws-handler.js'), TS: at('transcript-service.js'), SS: at('session-store.js'), CX: at('codex-session-store.js'), STANDS: at('copy-stands.js'), NORM: at('normalizers.js'), HR: at('server/history-release.js') };
}
/** a copy of a product file with ONE anchored edit (or a list of them), compiled where the file lives (its relative requires are the hub's that runs) */
export function copyOf(file, anchor, to, name) {
  const full = path.join(REPO, file), m = new Module(full, null);
  m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full));
  m._compile((Array.isArray(anchor) ? anchor : [[anchor, to]]).reduce((text, [a, b]) => anchored(text, a, b, name), read(file)), full);
  return m.exports;
}
export const HOSTS = 'src/hosts.js', STORE = 'src/session-store.js', CODEX = 'src/codex-session-store.js', SERVICE = 'src/transcript-service.js', SOCKET = 'src/ws-handler.js', RELEASE = 'src/server/history-release.js';

// ── THE MACHINE: a folder ──
export const CWD = '/srv/stand-in', FAR = path.join(HOME, 'far'), farClaude = path.join(FAR, '.claude', 'projects', '-srv-stand-in'), farCodex = path.join(FAR, '.codex', 'sessions', '2026', '12', '22');
export const NONE = path.join(HOME, 'none');   // the home of a machine that holds no conversation
for (const d of [path.join(NONE, '.claude', 'projects'), path.join(NONE, '.codex', 'sessions'), farClaude, path.join(HOME, '.claude', 'projects'), path.join(HOME, '.codex', 'sessions', '2026', '12', '22')]) fs.mkdirSync(d, { recursive: true });
/** a file put there, over the one that stands under that name as a program does it: written beside it and renamed over, so its number is another one */
export const put = (dir, name, text) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name + '.new'), text); fs.renameSync(path.join(dir, name + '.new'), path.join(dir, name)); return Buffer.byteLength(text); };
let ids = 0, hosts = 0, tick = Date.UTC(2026, 11, 22, 9);
export const newId = () => `7a7a7a7a-0000-4000-8000-${String(++ids).padStart(12, '0')}`;
export const turns = (id, a, b, pad = '') => Array.from({ length: b - a + 1 }, (_, k) => a + k).flatMap((i) => {
  const rec = (type, message) => JSON.stringify({ type, uuid: newId(), timestamp: new Date(tick += 1000).toISOString(), cwd: CWD, sessionId: id, message }) + '\n';
  return [rec('user', { role: 'user', content: `VS-U${i} go on` }), rec('assistant', { id: `msg_${id.slice(-4)}_${i}`, role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `VS-A${i} done ${pad}` }] })];
}).join('');
export const claude = (id, text) => put(farClaude, id + '.jsonl', text);
export const refused = () => Object.assign(new Error('ssh: connect to host stand-in port 22: Connection refused'), { code: 255 });
/** a hub's way to it: its agent answers the looks (`looks`: the searches for a file) and, where it is asked, the questions about a
 *  transcript (`ops`); `cap`: the fetch's bound; `cut`: a whole read is lost on the way; `away`: it does not answer; `gate`: its answers wait for that; `gone`: no file of that
 *  name is there; `also`: another machine beside it, which holds none; `bare`: it names its files by no number and no birth; `says`: …by these; `deaf`: its
 *  agent fails at every question about a transcript (or at the one named); `old`: …is one that tells no lines by their place ('parts': …that tells them by the rule before this one's; 'places': …that tells them by this one's, and counts a record its file holds twice at both places; 'none': …that reads no transcript at all); `node`: the Node it runs on; `ssh`: …and ssh reaches it, its agent there or not; `tells`: what it answers to a question, in place of the answers below; `lost`: its link counts as up still, and nothing asked over it comes back; `stuck`: a stat asked of it is answered by nothing (`stats`: those asked); `holds`: its Hub automation list holds back each look nobody pressed */
export function machine(hub, HM = hub.HostManager, id = `tb${process.pid}n${++hosts}`) {
  const hm = new HM({ dataDir: path.join(HOME, 'hub', id + '-' + (++hosts)) }), m = { id, hm, cap: null, cut: false, away: false, gone: false, gate: null, bare: false, says: null, also: null, deaf: false, old: false, node: null, ssh: false, tells: null, lost: false, stuck: false, holds: false, looks: 0, stats: 0, ops: [] };
  hm.dataDir = path.join(REPO, 'data');
  hm._state.hosts.push({ id, name: 'P', transport: 'dial' });
  hm._ssh = async (h, cmd) => { if (!m.ssh) throw refused(); return execFileSync('sh', ['-c', cmd], { env: { PATH: process.env.PATH, HOME: FAR }, cwd: FAR, stdio: ['ignore', 'pipe', 'ignore'] }); };
  hm.deviceBounded = async (h) => {
    if (m.away || (h !== id && h !== m.also)) throw new Error('no route to that machine');
    const there = m.gone || h === m.also ? NONE : FAR;
    const dm = {
      runCmd: async (c, args, { by } = {}) => { if (m.holds && !/^human:/.test(String(by))) throw Object.assign(new Error('held back'), { code: 'hub_act_denied' }); const cmd = args.at(-1); if (/^find /.test(cmd)) m.looks++; return { stdout: execFileSync('sh', ['-c', cmd], { env: { PATH: process.env.PATH, HOME: there }, cwd: there }).toString(), stderr: '', code: 0 }; },
      fsStat: async (p) => { m.stats++; if (m.stuck) return new Promise(() => { }); const s = fs.statSync(p); return { stat: { size: s.size, mtimeMs: s.mtimeMs, ...(m.bare ? {} : { ino: String(s.ino), born: s.birthtimeMs }), ...m.says } }; },
      fsReadRange: async (p, off, len) => { const all = fs.readFileSync(p); if (m.cut && off === 0 && len === all.length) throw new Error('the read was cut'); return { data: all.subarray(off, off + len), counted: true }; },
      connect: async () => ({ info: { capabilities: [...(m.old === 'none' ? [] : ['transcript-op']), ...(m.old === true ? [] : ['gap-snap']), ...(m.old && m.old !== 'places' ? [] : ['gap-parts']), ...(m.old ? [] : ['read-once'])], nodeVersion: m.node } }),
      transcriptOp: async (op) => { m.ops.push(op); if (m.deaf === true || m.deaf === op) throw new Error('that agent failed'); const told = m.tells ? m.tells(op) : null; return told || (op === 'gapInfo' ? { hasFile: true, gap: { tailStartLine: 1, totalLines: 2 } } : { messages: [{ role: 'user', content: [{ type: 'text', text: 'VS-U999 the agent\'s' }] }], total: 1, turns: [{}], matches: [{}, {}] }); },
    };
    if (m.gate) for (const k of ['runCmd', 'fsStat', 'fsReadRange']) { const f = dm[k]; dm[k] = async (...a) => { await m.gate; return f(...a); }; }
    if (m.lost) for (const k of ['runCmd', 'fsStat', 'fsReadRange', 'transcriptOp']) dm[k] = async () => { throw new Error('that link gave no answer'); };
    return dm;
  };
  const real = hm.fetchTranscript.bind(hm);
  hm.fetchTranscript = (h, b, s, o = {}) => real(h, b, s, { ...o, ...(m.cap ? { maxBytes: m.cap } : {}) });
  m.look = (conv, backend = 'claude') => hm.fetchTranscript(m.id, backend, conv).then(() => null, (e) => e.code || e.message);
  m.record = (conv) => JSON.parse(fs.readFileSync(path.join(COPIES, m.id, conv + '.jsonl.meta'), 'utf8'));
  return m;
}
/** that hub is stopped at its next look at `conv`, between the mark of a landing and its bytes → was it a landing? */
export async function cutLanding(m, conv) {
  const { _landCacheMeta: mark } = m.hm; let stopped = false;
  m.hm._landCacheWhole = async () => { stopped = true; throw Object.assign(new Error('the hub was stopped'), { code: 'ECACHEWRITE' }); };
  m.hm._landCacheMeta = async function (...a) { if (stopped) throw new Error('the hub was stopped'); return mark.apply(this, a); };
  await m.look(conv); delete m.hm._landCacheWhole; delete m.hm._landCacheMeta; m.hm._hostDownUntil?.clear();
  return stopped;
}
export const readersOf = ({ SS, CX }) => (shape, id, o) => (shape.backend === 'codex' ? new CX.CodexSessionMessages(shape, id || 'api', { buffersDir, ...o }) : new SS.SessionMessages(shape, id || 'api', { buffersDir, permissionModes: [], ...o }));
/** the hub's socket side over that machine: the real handler. `reads`: the readers it built; `during`: done once, while the next answer is being
 *  made (its history is read and converted); `gates`: set, each history window's read waits for its own; `live`: a conversation of that machine that runs;
 *  `held`: the next reader hands its records out when that is done, once (they are read by then);
 *  `runs`: …says something, which is in no file yet; `madeBy`: …whose window that page made with it (it is no attach's); `made`: that window says what the page's answer it was drawn from bore */
export function server(hub, m) {
  const readers = readersOf(hub), on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }, srv = { reads: 0, during: null, gates: null, held: null };
  const has = { activeSessions: new Map(), WS_OPEN: 1, BUFFERS_DIR: buffersDir, SOCKETS_DIR: buffersDir, fs, path, os, hosts: m.hm, serverSetting: () => undefined, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
    broadcastActiveSessions() { }, broadcastToSession: (s, id, frame) => { for (const ws of s.clients.keys()) ws.send(JSON.stringify(frame)); }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { },
    createSessionMessages: (s, id, o) => { srv.reads++; const r = readers(s, id, o), status = r.chatStatus.bind(r); r.chatStatus = () => { const then = srv.during; srv.during = null; if (then) then(); return status(); }; if (srv.gates) r.prepare = () => new Promise((go) => srv.gates.push(go)); if (srv.held) { const wait = srv.held, records = r.rawAsync.bind(r); srv.held = null; r.rawAsync = async (...a) => { r.rawAsync = records; const all = await records(...a); await wait(); return all; }; } return r; } };
  hub.WSH.registerWsHandler(wss, new Proxy(has, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) }));
  srv.sessions = has.activeSessions;
  srv.live = (sid, conv, host = m.id, backend = 'claude') => { has.activeSessions.set(sid, { backend, mode: 'chat', host, name: sid, claudeSessionId: conv, backendSessionId: conv, cwd: CWD, buffer: '', clients: new Map(), _normalizer: hub.NORM.createMessageManager(backend, sid), _historyLoaded: false, _normEpoch: 1 }); };
  srv.runs = (sid, n) => has.activeSessions.get(sid)._normalizer.processLive({ type: 'assistant', uuid: newId(), message: { id: `msg_live_${n}`, role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `VS-A${n} said while it runs` }] } });
  srv.madeBy = (sid, page) => { has.activeSessions.get(sid).clients.set(page.sock, {}); return has.activeSessions; };
  srv.page = () => {
    const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    wss.clients.add(sock); on.connection(sock);
    const of = (sid, conv, { host = m.id, backend = 'claude' } = {}) => ({ sessionId: sid, viewOnly: true, backend, backendSessionId: conv, claudeSessionId: conv, cwd: CWD, host });
    const answer = async (frame, types) => {
      const n = frames.length; await h.message(JSON.stringify(frame));
      const found = () => frames.slice(n).find((f) => types.includes(f.type) && f.sessionId === frame.sessionId);
      for (let k = 0; k < 4000 && !found(); k++) await new Promise((r) => setTimeout(r, 2));   // the harness's own bound: the handler's answer
      return found() || null;
    };
    let attaches = 0; const say = (frame) => h.message(JSON.stringify(frame)), order = (sid) => frames.filter((f) => f.sessionId === sid && ['attached', 'history-copy-moved', 'history-let-go'].includes(f.type)).map((f) => f.type.replace('history-', '')).join(' ');
    return { frames, sock, order, say, view: (sid, conv, o) => say({ type: 'attach', ...of(sid, conv, o) }), here: (sid, conv, copyStands, o) => say({ type: 'history-ask', here: true, ...of(sid, conv, o), copyStands, ...(o && o.mark ? { residentMark: o.mark } : {}) }), made: (sid, copyStands) => say({ type: 'history-ask', sessionId: sid, here: true, copyStands }), live: (sid, o) => answer({ type: 'attach', sessionId: sid, attachId: ++attaches, caps: ['op-seq', 'history-on-show', 'history-let-go'], ...o }, ['attached', 'error']), open: (sid, conv, o) => answer({ type: 'attach', ...of(sid, conv, o) }, ['attached', 'error']), ask: (sid, conv, copyStands, o) => answer({ type: 'history-ask', ...of(sid, conv, o), ...(copyStands === undefined ? {} : { copyStands, byItself: true }) }, ['history-ready', 'history-not-loaded']),
      close: (sid) => h.message(JSON.stringify({ type: 'view-close', sessionId: sid })), moved: () => frames.filter((f) => f.type === 'history-copy-moved').map((f) => f.sessionId + (f.host === m.id ? '' : f.host === m.also ? '@the other' : `@${f.host}`)).sort().join(' ') };
  };
  return srv;
}
/** that hub's own two routes over the machine, in a router of their own; `Service`: the transcript service they are given (none: the hub's); `Route`: a red copy's own [text, what it becomes]. Each answer's number stands in `.status` */
export function routes(hub, activeSessions, hosts, Service, Route) {
  const at = path.join(SRC, 'transcript-service.js'), own = require(at), mod = require.cache[at]; mod.exports = Service || own;
  const R = copyOf('src/routes/sessions.js', [['const router = express.Router();', 'const router = express.Router({});'], ...(Route ? [Route] : [])], null, 'a router of its own');
  try { R.setup({ activeSessions, hosts, createSessionMessages: readersOf(hub), BUFFERS_DIR: buffersDir, PERMISSION_MODES: [], serverSetting: () => undefined, webuiPids: new Set(), refreshWebuiPids() { } }); } finally { mod.exports = own; }
  const ask = (which, query) => new Promise((done, fail) => {
    const res = { statusCode: 200, on() { }, set: () => res, status: (n) => { res.statusCode = n; return res; }, json: (body) => { ask.status = res.statusCode; done(body); }, end: () => done(null) };
    Promise.resolve(R.router.stack.find((l) => l.route && l.route.path === `/api/session-${which}`).route.stack[0].handle({ query, socket: {}, headers: {} }, res)).catch(fail);
  });
  return ask;
}
// what is drawn: a person's turns as numbers, an answer's in brackets, the line as |large or |waits (…-part: of one file of several)
export const numberOf = (text) => { const n = /VS-([UA])(\d+)/.exec(text); return n && (n[1] === 'U' ? n[2] : `(${n[2]})`); };
export const drawn = (ms) => (ms || []).map((x) => { const b = (x.content || [])[0] || {}; return b.say === 'copy-stands' ? `|${b.params.large ? 'large' : 'waits'}${b.params.part ? '-part' : ''}` : numberOf(String(b.text || '').slice(0, 400)); }).filter(Boolean).join(' ');
export const run = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => `${a + k} (${a + k})`).join(' ');
