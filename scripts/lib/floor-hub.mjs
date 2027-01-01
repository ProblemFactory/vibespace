// A HUB'S LIST THAT BEGINS AT A FLOOR (E8 cut (ii); lane lg-vault-file, 主开发 r16307 / r16897), for the suites of its two halves: test-history-floor (the hub's) and
// test-chat-floor (the page's). Made-up claude transcripts, the product's own load and live feed (src/normalizers.js), its own placing of lines
// (src/server/card-lines.js), its own two routes of a history (src/routes/sessions.js) over the REAL transcript service and its pool's workers, and THE STEP that sets
// a floor (src/server/history-floor.js), called as the trim calls it (src/server/history-trim.js; that one's own suite is test-history-trim). A suite imports ../scratch.mjs before this file (§113).
import { anchored, sceneHome } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { laneOut } from './lane-out.mjs';

export const HOME = sceneHome();   // before anything of the tree is loaded: a home that is not a scratch one is refused
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const mod = (rel) => require(path.join(REPO, rel));
export const J = (x) => JSON.stringify(x);
export const CWD = path.join(HOME, 'work', 'harbour');
export const CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js'), GC = mod('src/group-card.js'), NR = mod('src/notice-ring.js'), AF = mod('src/artifacts.js');
export const FL = mod('src/server/history-floor.js'), LINES = mod('src/server/card-lines.js'), HP = mod('src/history-pass.js'), HAT = mod('src/history-at.js');
export const pool = CX.transcriptPool();

// ── THE ROUTE as the hub mounts it, over the live set `LIVE` ──
export const LIVE = new Map();
// the door: the product's own but for the bound of one look, two seconds, which one look of many can pass on a loaded machine
export const MUT = mutantCopies('history-floor', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
export const changed = (rel, edits, tag) => edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel));
export const patient = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,']], 'patient'), 'patient', { esm: false });
/** the hub's two routes of a history: by file line (`gap`) and by position (`list`); `service`, `door` = the red copies' edits of the transcript service, and of the routes' own file */
export const routes = (tag, service = null, door = []) => {
  const over = service ? [["const { createTranscriptService } = require('../transcript-service');", `const { createTranscriptService } = require(${J(MUT.write('src/transcript-service.js', changed('src/transcript-service.js', service, tag), tag, { esm: false }))});`]] : [];
  const R = MUT.load('src/routes/sessions.js', changed('src/routes/sessions.js', [["const HELD = require('../server/card-lines.js');", `const HELD = require(${J(patient)});`], ...over, ...door], tag), tag);
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  const of = (url) => R.router.stack.filter((x) => x.route && x.route.path === url && x.route.methods.get).pop().route.stack[0].handle;
  return { gap: of('/api/session-history-gap'), list: of('/api/session-messages') };
};
export const HUB = routes('patient');
/** `on` = false: THE HUB's OWN PAGE (E1's slab), as where the walk's lane has none for it */
export const through = async (handle, query, on = true) => {
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
  const go = () => handle({ query: { backend: 'claude', cwd: CWD, ...query }, headers: {}, on() { } }, res);
  await (on ? go() : laneOut(CX, go));
  return { status, ...(body || {}) };
};
export const ask = (w, query, on = true, hub = HUB) => through(hub.gap, { backendSessionId: w.conv, sid: w.sid, mark: '1', ...query }, on);
export const ROADS = [true, false];   // the range's cards, the hub's own page
export const older = (w, from, to, on) => ask(w, { endLine: String(to), count: String(to - from) }, on);
/** the older pages above line `end`, read upward as a person scrolls, `count` lines each */
export const upward = async (w, end, count, on) => { const pages = []; for (let i = 0; end > 0 && i < 60; i++) { const r = await older(w, Math.max(0, end - count), end, on); pages.unshift(r); if (!Number.isFinite(r.fromLine) || r.fromLine >= end) break; end = r.fromLine; } return pages; };

// ── made-up records: line i is said at minute i ──
export let uN = 100, nS = 0;   // a uuid that ends in eleven noughts and a one is the stdout's stand-in (PH below): the first record's must not
export const MIN = 60000, T0 = Date.UTC(2026, 11, 22, 6), when = (i) => T0 + i * MIN;
export const PH = '00000000-0000-4000-8000-000000000001';   // the stdout's stand-in: no record's uuid
export const uid = () => `f1000000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
export const sess = () => `f1000000-0000-4000-9000-${String(++nS).padStart(12, '0')}`;
export const stampOf = (t) => ({ timestamp: new Date(t).toISOString() });
export const typed = (t, text) => ({ type: 'user', uuid: uid(), ...stampOf(t), message: { role: 'user', content: text } });
export const agent = (t, mid, content) => ({ type: 'assistant', uuid: uid(), ...stampOf(t), message: { id: mid, role: 'assistant', model: 'claude-x', content } });
export const said = (t, mid, text) => agent(t, mid, [{ type: 'text', text }]);
export const call = (t, mid, id) => agent(t, mid, [{ type: 'tool_use', id, name: 'Bash', input: { command: `count ${id}` } }]);
export const result = (t, id) => ({ type: 'user', uuid: uid(), ...stampOf(t), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'four' }] } });
/** `n` records in tens: a question, an answer, a call and its result, an answer; a question, then ONE message on two lines (words, a call), its result, an answer.
 *  `odd`: line → another record in its place */
export const chat = (n, odd = {}) => Array.from({ length: n }, (_, i) => {
  const t = when(i), d = Math.floor(i / 10), id = `toolu_${nS}_${d}`;
  if (odd[i]) return odd[i](t, d);
  switch (i % 10) {
    case 0: case 5: return typed(t, `question ${i}`);
    case 2: return call(t, `msg_c${d}`, `${id}a`);
    case 3: return result(t, `${id}a`);
    case 6: return said(t, `msg_two${d}`, `words ${i}`);
    case 7: return call(t, `msg_two${d}`, `${id}b`);
    case 8: return result(t, `${id}b`);
    default: return said(t, `msg_s${i}`, `answer ${i}`);
  }
});
export const LONG = 200;   // eight cards in ten lines

// ── THE STORES, each put as its own module keeps it (`fill`), and told to a running conversation through its own door (`tell`) ──
export const BROWSER = new Map(), PROPOSALS = new Map(), LOST = new Map();
export const listOf = (map) => ({ session }) => map.get(session) || [];
N.setBrowserCardSource(listOf(BROWSER)); N.setProposalCardSource(listOf(PROPOSALS)); N.setWritesLostSource(listOf(LOST));
export const put = (map, s, c) => { map.set(s, [...(map.get(s) || []).filter((x) => x.id !== c.id || !c.id), c]); return c; };
export const hex = (...of) => { let h = 5381; for (const ch of J(of)) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16).padStart(8, '0'); };
export const proposal = (state, at) => ({ type: 'browser_proposal', id: `bl-${hex(at)}`, at, browserKey: 'bk-0000000a', host: 'example.com', url: 'https://example.com/', why: 'sign-in-refused', evidence: 'the page said no', tier: 2, site: '', plan: { kind: 'none', why: null, profileLabel: null }, state, decided: null, progress: null, outcome: null, told: false, digest: '' });
export const groupOf = (at, word) => ({ id: `g-${hex(at, word)}`, name: 'the harbour', at, from: 'Ada' });
export const lookOf = (at, word) => ({ id: `bs:${word}:start`, phase: 'start', at, session: `bs-${hex(at, word)}`, browserKey: 'bk-0000000a', profileId: null, label: word });
export const lostOf = (at) => ({ type: 'writes_lost', at, record: { type: 'system', subtype: 'session_writes_lost', uuid: uid(), error_code: 'ENOSPC', lost: ['transcript'] } });
export const madeOf = (s, at, word) => { s._artifacts = AF.apply(s._artifacts || {}, { op: 'write', path: `/tmp/harbour/${word.replace(/\W+/g, '-')}.html`, host: '', at }).rows; return s._artifacts; };
export const KINDS = {
  'a group\'s message': { fill: (s, at, word) => { const group = groupOf(at, word); GC.ringAdd(s._groupCards || (s._groupCards = []), { k: GC.cardKey(group), at, card: { fromName: 'Ada', text: word, group, shownAt: at } }); },
    tell: (s, at, word) => N.feedGroupCard(s, { fromName: 'Ada', text: word, group: groupOf(at, word), shownAt: at }) },
  'a notice of VibeSpace\'s own': { fill: (s, at, word) => { s._noticeCards = NR.addNotice(s._noticeCards, { card: { fromName: 'VibeSpace', text: word, kind: 'notification' }, at, msg: null }).ring; },
    tell: (s, at, word) => N.feedPeerCard(s, { fromName: 'VibeSpace', text: word, kind: 'notification', at }) },
  'a browser session\'s start': { fill: (s, at, word) => put(BROWSER, s, lookOf(at, word)), tell: (s, at, word) => N.feedBrowserCard(s, put(BROWSER, s, lookOf(at, word))) },
  'a settled proposal': { fill: (s, at) => put(PROPOSALS, s, proposal('rejected', at)), tell: (s, at) => N.feedProposalCard(s, put(PROPOSALS, s, proposal('rejected', at))) },
  'a warning of lost writes': { fill: (s, at) => put(LOST, s, lostOf(at)), tell: (s, at) => { const c = put(LOST, s, lostOf(at)); s._normalizer.replay(c.record, { at }); } },
  'a deliverable': { fill: (s, at, word) => { madeOf(s, at, word); }, tell: (s, at, word) => { const had = new Set(Object.keys(s._artifacts || {})), rows = madeOf(s, at, word); for (const [k, r] of Object.entries(rows)) if (!had.has(k)) N.placeArtifactCard(s._normalizer, AF.cardBlock(r), { emit: true }); } },
};
export const NAMES = Object.keys(KINDS), COUNTED = 'the counted line';
/** WHAT THE STREAM ALONE TELLS (src/card-homes.js, the rows that stay): neither the file nor a store gives such a card back, so a cut lays it beside the list as it is. kind → (w, i) tells one, twenty seconds behind record i */
const LINES_ONCE = (n, word) => Array.from({ length: n }, (_, k) => `${word}-${k}-of-the-harbour`), FRAME = { tools: LINES_ONCE(60, 'tool'), slash_commands: LINES_ONCE(90, 'command'), skills: LINES_ONCE(40, 'skill'), agents: LINES_ONCE(12, 'agent') };
const streams = (make) => (w, i) => { const t = when(i) + 20000; for (const r of [].concat(make(i, t, { uuid: uid(), ...stampOf(t) }))) w.mm().processLive(r); };
const INIT = { type: 'system', subtype: 'init', model: 'claude-x', permissionMode: 'default', cwd: CWD, ...FRAME };
/** …and what tells and leaves nothing: that record said again as it was (主开发 r18270) */
export const SAID_AGAIN = (w) => w.mm().processLive({ ...INIT, uuid: uid() });
export const KEPT_BY_NONE = {
  'the program\'s first record, a tool more each turn': streams((i, t, more) => ({ ...INIT, tools: [...FRAME.tools, `tool-of-${i}`], ...more })),
  'a hook that said something': streams((i, t, more) => ({ type: 'system', subtype: 'hook_response', hook_name: 'UserPromptSubmit', hook_event: 'UserPromptSubmit', outcome: 'success', exit_code: 0, output: `the tide of ${i}, `.repeat(20), ...more })),
  'a turn that ended in an error': streams((i, t, more) => ({ type: 'result', subtype: 'error_max_turns', is_error: true, result: `the lamp of ${i} went out`, ...more })),
  'an ask that was answered by itself': streams((i, t, more) => ({ type: 'system', subtype: 'vs_auto_allow', request_id: `ask-${i}`, tool: 'Bash', head: 'ls shed', reason_type: 'other', reason: 'a script', ...more })),
  'a message taken back before it was read': streams((i, t) => [{ type: 'user', message: { role: 'user', content: `never mind the lamp of ${i}` }, msgId: `w-own-${i}`, ...stampOf(t), _fromWebui: true }, { type: 'queue_op_result', op: 'remove', ok: true, msg_id: `w-own-${i}`, ...stampOf(t + 1000) }]),
  'a record no table knows': streams((i, t, more) => ({ type: `zz_beacon_${i}`, oil: `seen on the stream alone, ${i}`, ...more })),
};
export const counted = (s, at) => { const r = s._noticeCards || (s._noticeCards = { list: [], dropped: 0, bytes: 0, droppedAt: 0, droppedSeq: 0, seq: 0 }); r.dropped = 3; r.droppedAt = at; r.droppedSeq = 0; };
/** which of them a card is, or null: a card of a record */
export const kindOf = (m) => (m.peerGroup ? NAMES[0] : m.ownNotice ? NAMES[1] : m.noticeKind === 'notices-dropped' ? COUNTED : m.noticeKind === 'browser-session' ? NAMES[2] : m.noticeKind === 'browser-proposal' ? NAMES[3]
  : m.noticeKind === 'artifact' ? NAMES[5] : m.noticeKind === 'harness-informational' && m.content[0].say === 'writes-lost' ? NAMES[4] : null);
/** each kind at each of these minutes, ten seconds and more after the record of that minute */
export const momentsOf = (minutes, each) => { for (const m of minutes) NAMES.forEach((k, i) => each(k, m, when(m) + 10000 + i * 5000, `${k} of minute ${m}`)); };

// ── one conversation: its file, its stores, its list ──
export const bytesTo = (recs, k) => recs.slice(0, k).reduce((n, r) => n + Buffer.byteLength(J(r)) + 1, 0);
export const file = (recs) => { const w = { sid: sess(), conv: sess(), recs }; w.fp = SS.transcriptPathOf(w.conv, CWD); fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.map((r) => J(r)).join('\n') + '\n'); w.st = fs.statSync(w.fp); return w; };
export const lineAll = async (w) => { for (let i = 0; i < 4; i++) { const r = await LINES.place(w.session); if (r.said === 'nothing-to-place') break; } };
export const sessionOf = (w, by, more = {}) => ({ backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), _normalizer: by.createMessageManager('claude', w.sid, { threadId: w.conv }), ...more });
export const listening = (w) => { w.ops = []; w.mm = () => w.session._normalizer; w.list = () => w.mm().messages; w.mm().onOp((op) => w.ops.push(op)); return w; };
/** LOADED: from line `from` on (0 = the whole file). */
export const loaded = async (recs, { from = 0, stores = () => { }, session = {}, live = true, lines = true, records = (r) => r, stamp = {}, by = N } = {}) => {
  const w = file(recs); w.from = from; w.session = sessionOf(w, by, session);
  stores(w.session);
  const all = records(recs.slice(from).map((r) => JSON.parse(J(r))));
  await by.rebuildHistory(w.session, w.sid, SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: { ino: w.st.ino, dev: w.st.dev, byte: bytesTo(recs, from), skipped: 0, runCut: null, held: false, ...stamp }, _all: all }), { fromStart: from === 0 });
  if (live) LIVE.set(w.sid, w.session);
  listening(w);
  if (lines) await lineAll(w);
  return w;
};
/** BORN HERE: every record as the live stream says it, a typed message through the page's send and the wrapper's stamp; `at(i, w)`: what is told after record i; `runs`: its last turn has not ended;
 *  `from`: its program went on with a saved conversation by a flag of its own (`--continue`), and what stands before that line was said by nobody here: the list says no start, and no card gets a line;
 *  `lines: false`: no card is asked for its line */
export const born = async (recs, { at = () => { }, live = true, by = N, runs = false, from = 0, lines = !from } = {}) => {
  const w = file(recs); w.from = from; w.session = sessionOf(w, by, { _bornHere: !from, _historyLoaded: true, _normEpoch: 1000 });
  w.session._normalizer.recordsFromStart = true;
  listening(w);
  recs.forEach((r, i) => { if (i < from) return; say(w, r); at(i, w); });
  if (!runs) w.mm().processLive(ended(w));
  if (live) LIVE.set(w.sid, w.session);
  if (lines) await lineAll(w);
  return w;
};
export const TURN_END = { type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'ok' };
/** a turn's result: it carries whole the message of another agent that opened the turn (`w.peer`), of which the stream says nothing before */
export const ended = (w) => { const origin = w.peer || null; w.peer = null; return { ...TURN_END, uuid: uid(), ...(origin ? { origin } : {}) }; };
export function say(w, r) {
  if (r.fileOnly) return;   // the file's own row: no word of it on the stream
  const mm = w.session._normalizer, words = r.type === 'user' && typeof r.message.content === 'string' ? r.message.content : null;
  if (r.origin) { mm.processLive(ended(w)); w.peer = r.origin; return; }
  if (words === null) { mm.processLive({ ...r, ...(r.type === 'assistant' ? { uuid: PH } : {}) }); return; }
  if (w.sent) mm.processLive(ended(w));   // the turn before it is over: the message opens its own
  const msgId = `w-${w.sid.slice(-4)}-${w.sent = (w.sent || 0) + 1}`;
  mm.processLive({ type: 'user', message: { role: 'user', content: words }, msgId, timestamp: r.timestamp, _fromWebui: true });
  mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: r.uuid });
}
/** the line of a card's record: by its uuid, else (a live card wears the stand-in) by its call's id, else by its message's id */
export const lineOf = (w, m) => {
  const by = w.recs.findIndex((r) => r.uuid === m.uuid), block = (r) => (r.message && Array.isArray(r.message.content) ? r.message.content[0] : {});
  if (by >= 0) return by;
  if (m.toolCallId) return w.recs.findIndex((r) => block(r).type === 'tool_use' && block(r).id === m.toolCallId);
  const mid = /:m:(msg_\w+)$/.exec(String(m.id));
  return mid ? w.recs.findIndex((r) => r.message && r.message.id === mid[1] && block(r).type === 'text') : -1;
};
/** what a card is, compared across two conversations: a record's by its line, a store's by its moment and words */
export const sig = (w, m) => { const k = kindOf(m), l = k ? -1 : lineOf(w, m); return J(k ? [k, m.ts, m.content, m.rewound || null] : [l < 0 ? m.noticeKind || m.role : l, m.rewound || null]); };
export const sigs = (w, cards) => (cards || []).map((m) => sig(w, m));

/** a conversation's whole state, as text: every field of the session and of its list, maps and sets in their order, an object met before by its number */
export const photo = (session) => {
  const ids = new Map();
  const walk = (v) => {
    if (typeof v === 'function') return 'a function';
    if (!v || typeof v !== 'object') return v === undefined ? 'undefined' : v;
    if (ids.has(v)) return `#${ids.get(v)}`;
    ids.set(v, ids.size);
    if (v instanceof Map) return ['a map', ...[...v].map(([k, x]) => [walk(k), walk(x)])];
    if (v instanceof Set) return ['a set', ...[...v].map(walk)];
    return Array.isArray(v) ? v.map(walk) : Object.fromEntries(Object.keys(v).map((k) => [k, walk(v[k])]));
  };
  return J(walk(session));
};
/** the fields of two photos that differ, for a failing leg's words */
export const differ = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b), of = (p) => Object.fromEntries([...Object.entries(p), ...Object.entries((p && p._normalizer) || {}).map(([k, v]) => [`list.${k}`, v])]); const p = of(x), q = of(y); return Object.keys({ ...p, ...q }).filter((k) => k !== '_normalizer' && J(p[k]) !== J(q[k])).slice(0, 6); };

// ── THE STEP, as the trim calls it: the card at a line, that line, its byte, the file it was read from ──
export const cardAt = (w, line) => w.list().find((m) => !kindOf(m) && m.srcLine === line) || null;
export const askFor = (w, line) => { const c = cardAt(w, line); return { id: c ? c.id : 'none', line, byte: bytesTo(w.recs, line), ino: w.st.ino, dev: w.st.dev }; };
export const cut = (w, line, F = FL) => F.cutHead(w.session, askFor(w, line));
