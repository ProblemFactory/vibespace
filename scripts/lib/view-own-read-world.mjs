// THE HUB A VIEW HISTORY IS OPENED ON, OVER MADE-UP TRANSCRIPTS (E8 cut (ii), unit 11; 主开发 r16307, r16682; lane lg-vault-file): the world of scripts/test-view-own-read.mjs (the window's own list)
// and scripts/test-view-own-read-asks.mjs (who asks it, and when). THE ROADS ARE THE HUB'S: the real attach (src/ws-handler.js), the real routes, service, store and worker. A file is read under
// a low bound where a scene says so (the last 4 MiB of one past 6): by a second worker over a copy of the adapter with that number. REDS (`red`): a closed world of copies of the six modules with one cure taken out by a string-exact edit, asked over the same scene.
import { anchored, sceneHome } from '../scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './check.mjs';
import { mutantCopies } from '../mutant-copy.mjs';

const require = createRequire(import.meta.url), HOME = sceneHome();   // before anything of the tree is loaded: a home that is not a scratch one is refused
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const mod = (rel) => require(path.join(REPO, rel));
const J = (x) => JSON.stringify(x);
const CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), HANDED = mod('src/handed-records.js'), BS = mod('src/browser-sessions.js'), MM = mod('src/message-manager.js').MessageManager, CLAUDE = mod('src/harnesses/claude.js'), CXS = mod('src/codex-session-store.js');
const RELS = ['src/view-list.js', 'src/session-store.js', 'src/normalizers.js', 'src/transcript-service.js', 'src/ws-handler.js', 'src/routes/sessions.js'];
const KEYS = ['VL', 'SS', 'N', 'TS', 'WSH', 'RT'];
const REAL = Object.fromEntries(RELS.map((rel, i) => [KEYS[i], mod(rel)]));
const warmBy = (S) => { CLAUDE.store.warmTranscript = (id, cwd, opts) => S.warmSessionJsonlAsync(id, cwd, { ...(opts || {}), steps: 'behind' }); CLAUDE.store.warmTaskState = S.warmSessionJsonlAsync; CLAUDE.store.letTailGo = S.letTailGo; };   // the harness warms the store the hub under test reads, as src/harnesses/claude.js has it: a window waits for no look for the steps
const CWD = path.join(HOME, 'work', 'lighthouse'), BUF = path.join(HOME, 'buffers');

/** what a scene sets, and what it reads back: `asked` = the ops sent to the worker; `standIn` = (op, payload) → an answer in its place; `small` = the bound of a file's end; the cards of the browser in hand
 *  (`told`), its record still being read (`owedNow`), a helper's files (`helped`) */
const X = { asked: [], standIn: null, small: false, told: [], owedNow: null, helped: null, broadcast: null };   // `broadcast` = what the hub sends a list's pages by (none: nothing goes out)
// ── the bound: `small` = the last 4 MiB of a file past 6. A second worker answers there, over copies of the adapter and of the worker's script: the adapter's own pool, one number and the script's place changed ──
const MUT = mutantCopies('view-own-read', REPO);
const LOW = { cx: MUT.pathFor('low-codex'), worker: MUT.pathFor('low-worker') };
MUT.write('src/transcript-worker.js', anchored(read('src/transcript-worker.js'), "function _codex() { return require('./adapters/codex'); }", `function _codex() { return require(${J(LOW.cx)}); }`, 'the low bound: its worker'), 'low', { esm: false, name: 'low-worker' });
MUT.write('src/adapters/codex.js', anchored(anchored(read('src/adapters/codex.js'), 'const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', 'const JSONL_TAIL_BYTES = 4 * 1024 * 1024;', 'the low bound: its number'),
  "workerPath: path.join(__dirname, '..', 'transcript-worker.js'), name: 'transcript',", `workerPath: ${J(LOW.worker)}, name: 'transcript-low',`, 'the low bound: where its worker stands'), 'low', { esm: false, name: 'low-codex' });
const low = require(LOW.cx).transcriptPool();
const pool = CX.transcriptPool(), realCall = pool.call.bind(pool);
pool.call = (op, payload, opts) => { X.asked.push({ op, payload }); const s = X.standIn ? X.standIn(op, payload) : undefined; return s !== undefined ? s : X.small ? low.call(op, payload, opts) : realCall(op, payload, opts); };
ok(!pool.inPlace && !low.inPlace, 'premise: the real transcript worker answers, off this loop, and so does the one of the low bound');

// ── made-up records: one second each ──
const T0 = Date.UTC(2026, 11, 23, 6);
let uN = 100, nS = 0;
const at = (k) => new Date(T0 + k * 1000).toISOString();
const uid = () => `b11e0000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const sess = () => `b11e0000-0000-4000-9000-${String(++nS).padStart(12, '0')}`;
const typed = (text, k) => ({ type: 'user', uuid: uid(), timestamp: at(k), message: { role: 'user', content: text } });
const said = (mid, text, k) => ({ type: 'assistant', uuid: uid(), timestamp: at(k), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } });
const wrote = (mid, id, file, k) => ({ type: 'assistant', uuid: uid(), timestamp: at(k), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id, name: 'Write', input: { file_path: file, content: 'words' } }] } });
const answered = (id, k) => ({ type: 'user', uuid: uid(), timestamp: at(k), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'done' }] } });
const PAD = 'a line of the log the tool printed while it worked. '.repeat(800);
const talk = (n, w, k0, pad = '') => Array.from({ length: n }, (_, i) => [typed(`${w} question ${i}`, k0 + 2 * i), said(`msg_${w}_${i}`, `${w} answer ${i}. ${pad}`, k0 + 2 * i + 1)]).flat();

// ── one conversation: its file, its window ──
const sizeOf = (r) => Buffer.byteLength(J(r)) + 1;
const world = (recs) => {
  const conv = sess(), w = { conv, vid: `view-${conv}`, fp: SS.transcriptPathOf(conv, CWD), recs: recs.slice() };
  for (const d of [path.dirname(w.fp), path.join(BUF, HANDED.DIRNAME)]) fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(w.fp, recs.map(J).join('\n') + '\n');
  return w;
};
const grow = (w, recs) => { fs.appendFileSync(w.fp, recs.map(J).join('\n') + '\n'); w.recs.push(...recs); };
const lineAt = (w, byte) => { let n = 0; for (let k = 0; k <= w.recs.length; k++) { if (n === byte) return k; if (k < w.recs.length) n += sizeOf(w.recs[k]); } return -1; };
const face = (m) => [String(m.id), m.role, m.turnIndex, m.ts, m.noticeKind || ''].join(' ');
const faces = (ms) => (ms || []).map(face);
const bare = (l) => l.map((x) => x.replace(/^[^: ]*:/, ''));   // a card's id without the name of the reader that made it
const same = (a, b) => J(a) === J(b);
/** the list a reader of these very records makes, from the record `k` on, with these cards in hand: the law every page is held to */
const listOf = async (w, k, { cards = [], recs = w.recs } = {}) => {
  const mm = REAL.N.createMessageManager('claude', w.vid, { threadId: w.conv });
  await REAL.N.convertWithCards(mm, recs.slice(k), cards, { artifacts: REAL.N.artifactDeriveOpts({ backend: 'claude', cwd: CWD }) });
  mm.endLateAllows(false);
  return mm;
};
const of = (mm) => faces(mm.messages);

// ── the hub over a set of modules: its attach and its two routes, one map of live conversations ──
const LIVE = new Map();
const hub = (M = REAL) => {
  const made = [], seen = [], createSessionMessages = (s, id, o = {}) => { made.push(id || null); const r = s.backend === 'codex' ? new CXS.CodexSessionMessages(s, id, { buffersDir: BUF }) : new M.SS.SessionMessages(s, id, { buffersDir: BUF, permissionModes: ['default'], ...o }); seen.push(new WeakRef(r)); return r; };   // `seen`: is a reader of this hub still held by anybody
  const ctx = new Proxy({ activeSessions: LIVE, WS_OPEN: 1, BUFFERS_DIR: BUF, SOCKETS_DIR: BUF, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { }, serverSetting: () => undefined,
    broadcastActiveSessions() { }, broadcastToSession: (...a) => (X.broadcast ? X.broadcast(...a) : undefined), refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  M.WSH.registerWsHandler(wss, ctx);
  M.RT.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages, BUFFERS_DIR: BUF, PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  warmBy(M.SS);
  const door = (p) => M.RT.router.stack.filter((x) => x.route && x.route.path === p && x.route.methods.get).pop().route.stack[0].handle;
  const doors = { m: door('/api/session-messages'), g: door('/api/session-history-gap') };
  const get = async (which, w, query) => {
    let status = 200, body = null;
    const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
    await doors[which]({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, ...(which === 'g' ? { mark: '1' } : {}), ...Object.fromEntries(Object.entries(query).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => [k, String(v)])) }, headers: {}, on() { } }, res);
    return { status, ...(body || {}) };
  };
  const H = { M, get, made, seen,
    /** a window opened: its answer, and the socket's frames from then on (`page`: a second window of the page that opened this one, on its socket) */
    attach: async (w, x = {}, page = null) => {
      const h = page ? page.h : {}, frames = page ? page.frames : [], n0 = frames.length, sock = page ? page.sock : { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
      if (!page) { wss.clients.add(sock); on.connection(sock); }
      const first = () => frames.slice(n0).find((f) => f.type === 'attached' || f.type === 'error');
      await h.message(J({ type: 'attach', sessionId: w.vid, viewOnly: true, backend: 'claude', backendSessionId: w.conv, claudeSessionId: w.conv, cwd: CWD, ...x }));
      for (const t = performance.now(); !first() && performance.now() - t < 20000;) await new Promise((r) => setTimeout(r, 2));
      return Object.assign(first() || {}, { frames, h, sock, shut: () => { sock.readyState = 3; if (h.close) h.close(); wss.clients.delete(sock); } });
    },
    page: (w, rs, offset, limit, x = {}) => get('m', w, { offset, limit, rs, ...(rs ? { sid: w.vid } : {}), ...x }),
    all: async (w, rs) => { const r = await get('m', w, { offset: 0, limit: 100000, rs, sid: rs ? w.vid : null }); return r.refused || r.notLoaded || r.error || faces(r.messages); },
    map: (w, rs) => get('m', w, { turnmap: 1, rs, ...(rs ? { sid: w.vid } : {}) }),
    search: async (w, q, rs, x = {}) => { const r = await get('g', w, { search: q, page: 1, asker: 'aaaaaaaa', sid: w.vid, rs, ...x }); return { hits: (r.hits || []).map((h) => ({ line: h.line, index: h.index ?? null, hubOnly: !!h.hubOnly })), why: (r.notSearched || []).map((s) => s.why), raw: r }; },
    /** the store's entry read again: the file whole, or its last 4 MiB */
    bound: (w, on) => { X.small = on; M.SS.jsonlCacheClear(); },
  };
  return H;
};
// A CLOSED WORLD OF COPIES: every one of the six requires the others by their copies' paths
const REQ = /require\('(?:\.{1,2}\/)+(?:hub-pool'\)\.hubOnly\('(view-list)\.js|(view-list|session-store|normalizers|transcript-service|ws-handler)(?:\.js)?)'\)/g;   // …the list's file by the hub's own door too (src/hub-pool.js hubOnly)
const closed = (rel) => [...read(rel).matchAll(REQ)].length;   // the first of them requires none
const world6 = (tag, edits) => {
  const stem = (rel) => `${tag}-${path.basename(rel, '.js')}`, pathOf = Object.fromEntries(RELS.map((rel) => [path.basename(rel, '.js'), MUT.pathFor(stem(rel))]));
  const texts = RELS.map((rel) => [rel, (edits[rel] || []).reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel))]);
  for (const [rel, s] of texts) MUT.write(rel, closed(rel) ? anchored(s, REQ, (_, only, name) => `require(${J(pathOf[only || name])})`, `${tag}: ${rel}`, { count: 'any' }) : s, tag, { esm: false, name: stem(rel) });
  return Object.fromEntries(RELS.map((rel, i) => [KEYS[i], require(pathOf[path.basename(rel, '.js')])]));
};
ok(RELS.slice(1).every((rel) => closed(rel) > 0), 'premise of the reds: each of the five others requires one of the six', RELS.map((rel) => [rel, closed(rel)]));
/** the scene over a copy; whatever it throws is its answer */
const red = async (tag, edits, scene) => { const was = X.small; try { return await scene(hub(world6(tag, edits))); } catch (e) { return { threw: String((e && e.stack) || e).slice(0, 400) }; } finally { X.small = was; warmBy(SS); } };
const HUB = hub();

const BIG = talk(190, 'first', 0, PAD), MORE = talk(60, 'later', 1000, PAD);
ok(BIG.reduce((n, r) => n + sizeOf(r), 0) > 6.5 * 1048576, 'premise: the first file is past the small bound\'s whole rule (6 MiB)');

// ── the hub's own cards: a browser session's, a helper's deliverables ──
const sources = (N) => { N.setBrowserCardSource(() => X.told.slice(), { home: () => null, whole: () => X.owedNow }); N.setArtifactHelperSource((who, rec, state, got) => (got && rec && rec.type === 'user' && got[rec.uuid]) || [], async () => X.helped); };
sources(REAL.N);
const card = (n, k, x = {}) => BS.cardBlock({ phase: 'start', session: `bs-0000000${n}`, at: T0 + k * 1000 + 500, browserKey: 'bk-0000000a', profileId: 'bp-00000001', label: 'work', ...x });
const SHORT = [...talk(20, 'short', 0), wrote('msg_w1', 'w-1', path.join(CWD, 'plan.html'), 40), answered('w-1', 41), ...talk(10, 'more', 42)];

export { ok, report, read, mod, J, CX, CXS, SS, HANDED, MM, REAL, HOME, CWD, BUF, X, pool, realCall, T0, at, uid, sess, typed, said, wrote, answered, talk, sizeOf, world, grow, lineAt, faces, bare, same, listOf, of, LIVE, MUT, red, HUB, BIG, MORE, sources, card, SHORT };
