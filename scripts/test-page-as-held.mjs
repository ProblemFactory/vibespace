#!/usr/bin/env node
// EVERY PAGE READ BY FILE LINE IS AS THE HUB HOLDS IT (lane lg-vault-file, 主开发 r15902) — in-process, over made-up claude transcripts, the
// REAL claude normalizer fed the live stream's records, the product's own route (src/routes/sessions.js) and the REAL transcript service
// over its pool's workers. THREE ROADS bring a page by line that reaches into the list: the JUMP, the NEWER page and the OLDER page of a jumped
// view (whole=1), each with the range's cards and with the hub's own page (E1's slab), as where the walk's lane has none for it.
//   §1 THE FOREIGN CONVERSATION: an ask whose `sid` names another conversation's session is given nothing of that one — no id, no question
//   §2 AN ASK IN THE CALL'S CARD, on every road: open, a helper's, allowed and running, denied — the card is the list's own card
//   §3 A MESSAGE TAKEN BACK: (a) no row in the file yet, or a row the list never heard of, (b) the row in the file and the range's cards,
//      (c) the old slab over cards the list does not hold — its marks are the range's, shape by shape, window by window, for no more names
//      than the page can meet; (d) a card drawn before the rewind
//   §4 A CONVERSATION BORN HERE: its typed messages under the list's own ids; its cards learn their lines from the first turn's end on, and
//      its pages keep the range's cards, whatever its stamp says: it begins at the file's first line
//   §5 THE WAITING ROW says where its card lies: the line of its call, or the nearest one before it; one op when it learns it
//   §6 A PAGE THAT COULD NOT BE CHECKED (the look failed, was late, or met a line no road can judge) says so by its word, in three languages
//   §7 A MESSAGE THE LOADED PART KEEPS (a call of it waits), over several pages above: its name is told to each of them (主开发 r16099)
//   §8 TWO PLACES OF THE FILE ARE TWO CARDS (主开发 r16180): a stretch written a second time, ids and all, and a record that comes back with other words —
//      both stand, each where its line is, on the two roads up; a search finds both, each hit by the name of the card at its line
//   §9 A DOCUMENT's PAGE PICTURES (主开发 r16782): records of pictures alone, one behind another, are one card; wherever a page or the loaded part
//      begins between two of them, each picture is shown, once
// REDS: each cure taken out of a copy by a string-exact edit and asked over the same route (`copyOf`), beside the legs it holds up.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { laneOut } from './lib/lane-out.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour');
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const RT = require(path.join(REPO, 'src/routes/sessions.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const pool = CX.transcriptPool();

// ── THE ROUTE as the hub mounts it, over the live set `LIVE` ──
const LIVE = new Map();
const reader = (x) => new SS.SessionMessages(x, undefined, {});   // a view's own read of its conversation
const doorOf = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => reader(x), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  return R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
};
const handle = doorOf(RT);
const MUT = mutantCopies('page-as-held', REPO);
const linesAt = (tag, lines) => { let cs = read('src/server/card-lines.js'); for (const [from, to] of lines) cs = anchored(cs, from, to, `${tag}: card-lines`); return MUT.write('src/server/card-lines.js', cs, tag, { esm: false }); };
/** card-lines' copy alone, for a leg that asks the module itself */
const linesOnly = (tag, lines) => require(linesAt(tag, lines));
const PATIENT = ['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'];   // the look's bound out of a leg that does not test it: on a loaded machine one of hundreds of looks is late
/** what the hub said in its journal of pages it did not check, while `run` ran: the word in the brackets */
const unchecked = async (run) => { const w0 = console.warn, said = []; console.warn = (...x) => { const m = /older page was not checked .*?\(([^()]*)\) — said/.exec(String(x[0])); if (m) said.push(m[1]); else w0(...x); }; try { return { r: await run(), said }; } finally { console.warn = w0; } };
/** the reader of the file's folds, each ask of it through `over(q, go)` */
const reading = async (over, run) => { const real = CX.transcriptFoldsAsync; CX.transcriptFoldsAsync = (fp, b, q, ...x) => over(q, () => real(fp, b, q, ...x)); try { return await run(); } finally { CX.transcriptFoldsAsync = real; } };
/** THE SAME DOOR WITH A CURE TAKEN OUT: `route` / `lines` = the edits of the route's copy and of card-lines' copy → { door, lines } */
const copyOf = (tag, { route = [], lines = [] }) => {
  let rs = read('src/routes/sessions.js'), at = null;
  for (const [from, to] of route) rs = anchored(rs, from, to, `${tag}: the route`);
  if (lines.length) {
    at = linesAt(tag, lines);
    rs = anchored(rs, "const HELD = require('../server/card-lines.js');", `const HELD = require(${J(at)});`, `${tag}: the route's module`);
  }
  return { door: doorOf(MUT.load('src/routes/sessions.js', rs, tag)), lines: at ? require(at) : CL };
};
/** an edit of the transcript service, as an edit of the route's copy */
const service = (tag, from, to) => ["require('../transcript-service')", `require(${J(MUT.write('src/transcript-service.js', anchored(read('src/transcript-service.js'), from, to, tag), tag, { esm: false }))})`];
/** WHICH CARDS A PAGE HAS: the range's, or (`on` = false) the hub's own, as where the walk's lane has no page for it (scripts/lib/lane-out.mjs) */
const ask = async (w, query, { on = null, sid = w.sid, door = handle } = {}) => {
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };   // what leaves the hub is its JSON, taken as it is said
  const go = () => door({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, mark: '1', sid, ...query }, headers: {}, on() { } }, res);
  await (on === false ? laneOut(CX, go) : go());
  return { status, ...(body || {}) };
};
/** the six cells of a kind: road → its answer for the lines [from, to) */
const ROADS = {
  'jump, range': (w, from, to, o) => ask(w, { startLine: String(from), count: String(to - from), whole: '1' }, { on: true, ...o }),
  'jump, slab': (w, from, to, o) => ask(w, { startLine: String(from), count: String(to - from), whole: '1' }, { on: false, ...o }),
  'newer, range': (w, from, to, o) => ask(w, { startLine: String(from + 1), count: '2000', whole: '1' }, { on: true, ...o }),
  'newer, slab': (w, from, to, o) => ask(w, { startLine: String(from + 1), count: '2000', whole: '1' }, { on: false, ...o }),
  'older, range': (w, from, to, o) => ask(w, { endLine: String(to), count: String(to - from), whole: '1' }, { on: true, ...o }),
  'older, slab': (w, from, to, o) => ask(w, { endLine: String(to), count: String(to - from), whole: '1' }, { on: false, ...o }),
};

// ── made-up records ──
let uN = 0, nS = 0;
const T0 = Date.UTC(2026, 11, 22, 6);
const uid = () => `9a9e0000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const sess = () => `9a9e0000-0000-4000-9000-${String(++nS).padStart(12, '0')}`;
const at = () => new Date(T0 + uN * 1000).toISOString();
const PH = '00000000-0000-4000-8000-000000000001';   // the stdout's placeholder: no record's uuid
const typed = (text) => ({ type: 'user', uuid: uid(), timestamp: at(), message: { role: 'user', content: text } });
const said = (mid, text) => ({ type: 'assistant', uuid: uid(), timestamp: at(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } });
const call = (mid, id, name, input) => ({ type: 'assistant', uuid: uid(), timestamp: at(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id, name, input }] } });
const result = (id, content, bad = false) => ({ type: 'user', uuid: uid(), timestamp: at(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content, ...(bad ? { is_error: true } : {}) }] } });
const older = (n, w = 'older') => Array.from({ length: n }, (_, i) => [typed(`${w} question ${i}`), said(`msg_${w}_${i}`, `${w} answer ${i}`)]).flat();
const DENIED = "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.";
const turnEnd = { type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'ok' };

// ── one conversation: its file, its live normalizer, its session in the hub's set ──
const bytesTo = (recs, k) => recs.slice(0, k).reduce((n, r) => n + Buffer.byteLength(J(r)) + 1, 0);
const write = (w, recs) => { fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.map((r) => J(r)).join('\n') + '\n'); w.recs = recs; };
/** `from`: the line the resident begins at (its stamp); null = born here, no stamp */
const UNTOLD = require(path.join(REPO, 'src/server/read-once-file.js'))._keptForTest;
const world = (recs, { from = null, session = {}, live = true } = {}) => {
  const w = { sid: sess(), conv: sess() };
  w.fp = SS.transcriptPathOf(w.conv, CWD);
  write(w, recs);
  UNTOLD.set(w.fp, { mark: null, runs: [], at: Infinity, out: true, told: true });   // no look is sent, so each record stands at each place it has (§8)
  const mm = createMessageManager('claude', w.sid, { threadId: w.conv });
  w.mm = mm; w.n = 0;
  const st = fs.statSync(w.fp);
  w.session = { _normalizer: mm, backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), _normEpoch: 1000, _historyLoaded: true,
    ...(from === null ? {} : { _residentStart: { ino: st.ino, dev: st.dev, byte: bytesTo(recs, from), skipped: 0, runCut: null, held: false } }), ...session };
  if (live) LIVE.set(w.sid, w.session);
  return w;
};
/** the live stream of one record: a typed message through the page's send and the wrapper's stamp, every other record as the CLI prints it */
const feed = (w, rec) => {
  const text = rec.type === 'user' && typeof rec.message.content === 'string' ? rec.message.content : null;
  if (text === null) { w.mm.processLive({ ...rec, ...(rec.type === 'assistant' ? { uuid: PH } : {}) }); return; }
  const msgId = `w-${w.sid.slice(-4)}-${++w.n}`;
  w.mm.processLive({ type: 'user', message: { role: 'user', content: text }, msgId, timestamp: rec.timestamp, _fromWebui: true });
  w.mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: rec.uuid });
};
const opens = (w, id, tool, input, x = {}) => w.mm.processLive({ type: 'control_request', request_id: `q-${id}`, request: { subtype: 'can_use_tool', tool_name: tool, input, tool_use_id: id, ...x } });
const answers = (w, id, yes) => w.mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: `q-${id}`, response: yes ? { behavior: 'allow', updatedInput: {} } : { behavior: 'deny', message: 'no' } } });
const callCard = (cards, id) => (cards || []).find((m) => m && m.toolCallId === id) || null;
/** a card without its line and without the hub's word that its list holds it, its keys in one order: what is compared */
const bare = (c) => { if (!c) return null; const { srcLine, inList, ...rest } = JSON.parse(J(c)); return J(Object.fromEntries(Object.keys(rest).sort().map((k) => [k, rest[k]]))); };
const lineOf = (w, uuid) => w.recs.findIndex((r) => r.uuid === uuid);

/** A CONVERSATION WITH FOUR ASKS: six older lines, the resident from line 6 */
const asksWorld = () => {
  const id = (k) => `toolu_${k}_${nS + 1}`;
  const D = id('den'), R = id('run'), H = id('hlp'), O = id('opn'), m1 = `msg_a${nS}`, m2 = `msg_b${nS}`;
  const recs = [...older(3), typed('sweep the deck'), said(m1, 'Sweeping.'), call(m1, D, 'Bash', { command: 'rm lamp' }), result(D, DENIED, true),
    call(m2, R, 'Bash', { command: 'make lantern' }), call(m2, H, 'Agent', { description: 'Polish the brass', prompt: 'polish it', subagent_type: 'general-purpose' }), call(m2, O, 'Bash', { command: 'open the hold' })];
  const w = world(recs, { from: 6 });
  feed(w, recs[6]); feed(w, recs[7]); feed(w, recs[8]);
  opens(w, D, 'Bash', { command: 'rm lamp' }); answers(w, D, false); feed(w, recs[9]);
  feed(w, recs[10]); opens(w, R, 'Bash', { command: 'make lantern' }); answers(w, R, true);
  feed(w, recs[11]);
  w.mm.processLive({ type: 'system', subtype: 'task_started', task_id: `ag${nS}`, tool_use_id: H, description: 'Polish the brass', task_type: 'local_agent' });
  opens(w, `inner_${nS}`, 'WebFetch', { url: 'https://example.com', prompt: 'read' }, { agent_id: `ag${nS}` });
  feed(w, recs[12]); opens(w, O, 'Bash', { command: 'open the hold' });
  return { ...w, w, ids: { D, R, H, O }, typedUuid: recs[6].uuid };
};

try {
  console.log('§1 THE FOREIGN CONVERSATION');
  {
    // a FORK: another conversation whose list was fed the same records (the same typed uuid, the same calls), its own questions open. Its
    // session's id rides an ask of the first conversation
    const A = asksWorld();
    const F = world(A.recs.map((r) => ({ ...r })), { from: 6 });
    for (const r of A.recs.slice(6)) feed(F, r);
    opens(F, A.ids.O, 'Bash', { command: 'open the hold' });
    LIVE.delete(A.sid);   // the first is open in no window of this hub: its page still names a session
    // (a conversation no window holds has no stamp: all six roads are answered with the range's cards)
    const out = {};
    for (const [road, go] of Object.entries(ROADS)) {
      const r = await go(A, 0, 13, { sid: F.sid }), cards = r.messages || [];
      out[road] = { n: cards.length, ids: cards.filter((m) => String(m.id).startsWith(F.sid)).length, asks: cards.filter((m) => m.permission || (m.helperAsks || []).length).length };
    }
    const vals = Object.values(out);
    ok(vals.every((x) => x.n > 0), 'a premise: each road answers the first conversation\'s cards', out);
    ok(F.mm.pendingAsks().length === 1 && vals.every((x) => x.ids === 0 && x.asks === 0),
      `an ask that names ANOTHER conversation's session is given nothing of it on any road: no card under its ids, no question (${vals.map((x) => x.ids + x.asks).join(' ')})`, out);
    // RED: the two belts out — the route takes whatever session the ask's id names, and the module any page's cards whatever their prefix. The
    // fork's open question, and its typed message, stand in the first conversation. Either belt alone keeps them out
    const GUARD = ["const s = seamOf().by === 'live' ? activeSessions.get(req.query.sid) : null;", 'const s = activeSessions.get(req.query.sid);'];
    const BELT = [["rk = id.startsWith(own) ? id.slice(own.length) : '';", "rk = id.slice(id.indexOf(':') + 1);"], ['const same = /^[mut]:/.test(rk) ? mm.messageIndex.get(id) : null;', 'const same = /^[mut]:/.test(rk) ? mm.messageIndex.get(own + rk) : null;']];
    const shown = async (door) => { const r = {}; for (const [road, go] of Object.entries(ROADS)) { const cards = (await go(A, 0, 13, { sid: F.sid, door })).messages || []; r[road] = [cards.length > 0, cards.filter((m) => String(m.id).startsWith(F.sid)).length, cards.filter((m) => m.permission && !m.permission.resolved).length, cards.some((m) => m.uuid === A.typedUuid && String(m.id).startsWith(F.sid))]; } return r; };
    const both = await shown(copyOf('belts-out', { route: [GUARD], lines: BELT }).door), noGuard = await shown(copyOf('guard-out', { route: [GUARD] }).door), noBelt = await shown(copyOf('belt-out', { lines: BELT }).door);
    ok(Object.values(both).every((x) => x[1] > 0 && x[2] === 1 && x[3]), 'RED (the route\'s guard and the prefix belt out): the other conversation\'s open question and its typed message are shown here, on every road', both);
    ok([noGuard, noBelt].every((o) => Object.values(o).every((x) => x[0] && x[1] === 0 && x[2] === 0 && !x[3])), 'either belt alone keeps the other conversation out, on every road', { noGuard, noBelt });
  }

  console.log('§2 AN ASK IN THE CALL\'S CARD, ON EVERY ROAD');
  const A2 = asksWorld();
  {
    const held = (k) => callCard(A2.mm.messages, A2.ids[k]);
    ok(held('O').permission && held('O').permission.resolved === null && held('D').permission.resolved === 'denied' && held('R').permission.resolved === 'allowed' && held('R').status === 'pending' && (held('H').helperAsks || []).length === 1 && A2.mm.pendingAsks().length === 2,
      'a premise: the list holds one open question, a helper\'s, one allowed and still running, one denied', { asks: A2.mm.pendingAsks() });
    const WORDS = { O: 'an open question', H: 'a helper\'s question on its call\'s card', R: 'allowed and still running', D: 'denied' };
    for (const [road, go] of Object.entries(ROADS)) {
      const r = await go(A2, 0, 13), cards = r.messages || [];
      for (const k of ['O', 'H', 'R', 'D']) {
        const got = callCard(cards, A2.ids[k]);
        ok(!!got && bare(got) === bare(held(k)), `${road}: ${WORDS[k]} — the page's card is the list's own`, { road: r.cards, got: got && { id: got.id, status: got.status, permission: got.permission, asks: (got.helperAsks || []).length }, status: r.status, error: r.error || r.refused });
      }
      const t = cards.find((m) => m.uuid === A2.typedUuid), h = A2.mm.messages.find((m) => m.uuid === A2.typedUuid);
      ok(!!t && bare(t) === bare(h) && t.srcLine === 6, `${road}: the typed message is the list's own card, with the line the file gives it (${t && t.srcLine})`, { got: t && t.id, held: h.id });
    }
    // «Rewind to here» on a card drawn by its line goes by the hub's own word (主开发 r16782): each card of the list wears it, no other does; a slab's page above the list wears none
    const wears = {}, WORDLESS = copyOf('no-word', { lines: [['{ ...rest, srcLine: c.srcLine, inList: true } : { ...rest, inList: true }', '{ ...rest, srcLine: c.srcLine } : rest']] });   // stale-pins: kept — the red copy's own text
    for (const [road, go] of Object.entries(ROADS)) { const cards = (await go(A2, 0, 13)).messages || [], has = (m) => A2.mm.messages.some((x) => x.id === m.id); wears[road] = [cards.filter((m) => m.inList === true).length, cards.filter((m) => (m.inList === true) !== has(m)).length, cards.filter((m) => !has(m)).length > 0]; }
    ok(Object.entries(wears).every(([road, [n, off, above]]) => n >= 5 && off === 0 && (above || road.startsWith('newer'))), 'a card says that the hub\'s list holds it where it does, on every road, and a card from above the list never does', wears);
    ok(!A2.mm.messages.some((m) => 'inList' in m) && ((l) => l.length >= 5 && l.every((m) => !m.inList))((await ROADS['jump, range'](A2, 0, 13, { door: WORDLESS.door })).messages || []), 'the word is the page\'s copy\'s alone, never on the list\'s own cards; RED (a copy that does not say it): no card of the page can offer the rewind');
    // THE TWO CARES: what goes out is a copy, and the line beside it is the one this page's converter read — where the list holds another
    const h = A2.mm.messages.find((m) => m.uuid === A2.typedUuid), q = held('O'), was = [h.srcLine, q.srcLine];
    const page = [{ id: `${A2.sid}:u:${A2.typedUuid}`, uuid: A2.typedUuid, role: 'user', srcLine: 6, content: [] }, { id: q.id, toolCallId: A2.ids.O, role: 'tool', content: [] }];
    const cares = (M) => { h.srcLine = 3; q.srcLine = 12; try { const [t, c] = M.asHeld(A2.mm, page); return { copies: t !== h && c !== q, ids: t.id === h.id && c.id === q.id, lines: [t.srcLine ?? null, c.srcLine ?? null], left: [h.srcLine, q.srcLine] }; } finally { for (const [m, l] of [[h, was[0]], [q, was[1]]]) if (l === undefined) delete m.srcLine; else m.srcLine = l; } };
    const g = cares(CL), OWN = copyOf('own-object', { lines: [['out.push(Number.isFinite(c.srcLine) ? { ...rest, srcLine: c.srcLine, inList: true } : { ...rest, inList: true });', 'out.push(h);']] }), o = cares(OWN.lines);
    ok(g.copies && g.ids && J(g.lines) === J([6, null]) && J(g.left) === J([3, 12]), 'what goes out is a copy, its line the one the page was read at (a call\'s card, which the converter gives none, has none); the list\'s own cards are not touched', g);
    ok(!o.copies && J(o.lines) === J([3, 12]), 'RED (the hub\'s own object handed out): the page takes the list\'s own objects and the list\'s own lines', o);
    // RED: THE ID ALONE LAID OVER THE FILE'S CARD, as before — no ask on the page
    const IDS = copyOf('ids-only', { lines: [['const { srcLine, ...rest } = c.rewound && !h.rewound ? { ...h, rewound: c.rewound } : h;', 'const { srcLine, ...rest } = { ...c, id: h.id };']] });
    const lost = {};
    for (const [road, go] of Object.entries(ROADS)) { const cards = (await go(A2, 0, 13, { door: IDS.door })).messages || []; lost[road] = ['O', 'H', 'R', 'D'].filter((k) => bare(callCard(cards, A2.ids[k])) !== bare(held(k))).join(''); }
    ok(Object.values(lost).every((x) => x.includes('O') && x.includes('H')), 'RED (the held id laid over the file\'s card): the open question and the helper\'s are on no page', lost);
  }
  {
    // THE CONVERSATION BEHIND THE WINDOW BECOMES ANOTHER WHILE ITS PAGE IS READ (/clear, a resume in place): the same session, the same prefix, so
    // the second guard alone stands here: the seam judged AGAIN at the reply
    const A3 = asksWorld(), other = sess(), g = {}, r = {}, ONCE = copyOf('judged-once', { route: [["const s = seamOf().by === 'live'", "const s = seam.by === 'live'"]] }).door;
    for (const [road, go] of Object.entries(ROADS)) for (const [o, door] of [[g, handle], [r, ONCE]]) {
      const going = go(A3, 0, 13, { door });
      A3.session.claudeSessionId = A3.session.backendSessionId = other;
      const cards = (await going).messages || [];
      A3.session.claudeSessionId = A3.session.backendSessionId = A3.conv;
      o[road] = [cards.length > 0, cards.filter((m) => m.permission && !m.permission.resolved).length];
    }
    ok(Object.values(g).every((x) => J(x) === J([true, 0])), 'the conversation behind the window became another one between the ask and the reply: the page shows the file\'s cards, no question of the list, on every road', g);
    ok(Object.values(r).every((x) => J(x) === J([true, 1])), 'RED (judged once, as the ask came in): the question of the list that is there now stands on the page of another conversation', r);
  }
  {
    // A LIST THAT BEGINS INSIDE A MESSAGE numbers its blocks from where it begins: the file's first block and the list's first wear one id
    const sid = sess(), key = `${sid}:m:msg_half`, card = (id, text, x = {}) => ({ id, role: 'assistant', content: [{ type: 'text', text }], ...x }), listOf = (l) => ({ sessionId: sid, messages: l, messageIndex: new Map(l.map((m) => [m.id, m])) });
    const h = card(key, 'the second part, still being wri'), first = card(key, 'the first part', { srcLine: 6 }), grown = card(key, 'the second part, still being written', { srcLine: 7 }), other = { ...first, content: [{ type: 'thinking', thinking: '' }] };
    const ANY = linesOnly('any-block', [["(!rk.startsWith('m:') || sameBlock(same, c))", 'true']]), one = (M, c) => M.asHeld(listOf([h]), [c])[0], words = (c) => c.content[0].text;
    ok(one(CL, first) === first && one(CL, other) === other && words(one(CL, grown)) === words(h) && one(CL, grown).srcLine === 7, 'a message\'s card is the list\'s only when its block is the same one: another block under its id stays the file\'s, the block still being written is the list\'s', { first: words(one(CL, first)), grown: words(one(CL, grown)) });
    ok(words(one(ANY, first)) === words(h), 'RED (the block not compared): the message\'s first part is gone from the page, its second stands there twice', words(one(ANY, first)));
    // A BATCH the CLI ran as one record: its earlier members wear the record's id beside their own
    const U = uid(), typedCard = (id, x) => ({ id: `${sid}:${id}`, role: 'user', content: [{ type: 'text', text: id }], ...x }), batch = [typedCard('h:1', { uuid: uid(), batchOf: U }), typedCard('h:2', { uuid: uid(), batchOf: U }), typedCard(`u:${U}`, { uuid: U })];
    const LAST = linesOnly('last-only', [['for (const x of new Set([m.uuid, m.batchOf]))', 'for (const x of new Set([m.uuid]))']]), page = [{ ...batch[2], srcLine: 9 }], of = (M) => M.asHeld(listOf(batch), page).map((m) => m.id.slice(m.id.indexOf(':') + 1, m.id.indexOf(':') + 4));
    ok(J(of(CL)) === J(['h:1', 'h:2', 'u:9']) && J(of(LAST)) === J(['u:9']), 'three messages the CLI ran as one record: the page brings all three of the list, in its order; RED (the earlier members not known): the last one alone', { got: of(CL), red: of(LAST) });
  }
  {
    // TWO SENDS THE CLI FOLDED INTO ONE RECORD: both cards of the list, each once, in its order — and a hub-only card's number is no key
    const recs = [...older(3), typed('raise the anchor')], w = world(recs, { from: 6 });
    for (const [msgId, content] of [['w-g1', 'raise the anchor'], ['w-g2', 'and the jib']]) w.mm.processLive({ type: 'user', message: { role: 'user', content }, msgId, timestamp: recs[6].timestamp, _fromWebui: true });
    for (const msg_id of ['w-g1', 'w-g2']) w.mm.processLive({ type: 'frame_stamp', msg_id, cli_uuid: recs[6].uuid });
    const both = w.mm.messages.filter((m) => m.uuid === recs[6].uuid).map((m) => m.id);
    const page = [{ id: `${w.sid}:u:${recs[6].uuid}`, uuid: recs[6].uuid, role: 'user', srcLine: 6, content: [] }];
    const got = CL.asHeld(w.mm, [...page, ...page]).map((m) => m.id), hub = { ...w.mm.messages[0], id: `${w.sid}:s1` };
    ok(both.length === 2 && J(got) === J(both), 'two sends folded into one record: the page brings both cards of the list, each once, in its order', { both, got });
    const mm = { sessionId: w.sid, messages: [hub], messageIndex: new Map([[hub.id, hub]]) }, mine = { id: hub.id, role: 'system', srcLine: 2, content: [] };
    ok(CL.asHeld(mm, [mine])[0] === mine, 'a card the hub numbered itself (s1) is never taken for the page\'s own s1');
  }

  console.log('§3 A MESSAGE TAKEN BACK');
  /** a page's cards by their record keys, each with its mark; a rewind's own notice by its line (its words say what is on ITS page) */
  const marks = (cards) => (cards || []).map((m) => (m.noticeKind === 'rewound' ? `notice at ${m.srcLine}` : `${String(m.id).slice(String(m.id).indexOf(':') + 1)}${m.rewound ? ' ' + m.rewound : ''}`));
  const cutRow = (o) => ({ type: 'last-prompt', lastPrompt: 'paint the hull', explicit: true, sessionId: 'x', ...o });
  {
    // (a) the CLI answered the press: the list has struck, the file has no row yet
    const recs = [...older(3), typed('paint the hull'), said('msg_r1', 'Painting.'), call('msg_r1', 'toolu_r1', 'Bash', { command: 'paint' }), result('toolu_r1', 'wet'), typed('and the mast'), said('msg_r2', 'The mast too.')];
    const w = world(recs, { from: 6 });
    for (const r of recs.slice(6)) feed(w, r);
    w.mm.processLive({ type: 'rewind_out', request_id: 'vsr-1', at: T0 + 90000 });
    w.mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: 'vsr-1', response: { rewound: true, targetMessageUuid: recs[6].uuid } } });
    const struck = w.mm.messages.filter((m) => m.rewound).length;
    ok(struck === 5, `a premise: the list struck the message and what followed it (${struck} cards)`, w.mm.messages.map((m) => [m.id, m.rewound]));
    for (const [road, go] of Object.entries(ROADS)) {
      const cards = ((await go(w, 0, 12)).messages || []).filter((m) => m.noticeKind !== 'rewound'), mine = cards.slice(-5);
      ok(mine.length === 5 && mine.every((m) => m.rewound === 'rollback'), `${road}: taken back, its row not written yet — the page's cards wear it (${mine.filter((m) => m.rewound).length} of 5)`, marks(cards));
    }
  }
  {
    // THE OTHER WAY ROUND: the rewind was made in a terminal — its row is in the file, and nothing told the list
    const recs = [...older(3), typed('paint the mast'), said('msg_q1', 'Painting.'), call('msg_q1', 'toolu_q1', 'Bash', { command: 'paint' })];
    const w = world([...recs, cutRow({ leafUuid: recs[5].uuid, rewound: true, cutUuid: recs[6].uuid }), ...older(1, 'typed there')], { from: 6 });
    for (const r of recs.slice(6)) feed(w, r);
    const own = w.mm.messages.map((m) => m.id), LOST = copyOf('mark-lost', { lines: [['const { srcLine, ...rest } = c.rewound && !h.rewound ? { ...h, rewound: c.rewound } : h;', 'const { srcLine, ...rest } = h;']] }), g = {}, lost = {};   // stale-pins: kept — the red copy's own text
    for (const [road, go] of Object.entries(ROADS)) for (const [o, door] of [[g, handle], [lost, LOST.door]]) {
      const mine = ((await go(w, 0, 12, { door })).messages || []).filter((m) => own.includes(m.id));
      o[road] = [mine.length, mine.filter((m) => m.rewound === 'rollback').length];
    }
    ok(own.length === 3 && w.mm.messages.every((m) => !m.rewound) && Object.values(g).every((x) => J(x) === J([3, 3])), 'a rewind made outside this hub, its row in the file and the list never told: the list\'s own cards go out with the file\'s mark, on every road', g);
    ok(Object.values(lost).every((x) => J(x) === J([3, 0])), 'RED (the held card laid over the mark): the page shows them as if they stood', lost);
  }
  {
    // (b) and (c): the row is in the file; the resident begins below it, so the list holds none of these cards. THE TWIN: the slab's marks
    // are the range's, window by window, for each shape of a row
    const SHAPES = {
      'the message it names': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid })],
      'written twice (its twin)': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), ...older(1, 'between'), cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid })],
      'healed by the row behind it': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), cutRow({ leafUuid: b[11].uuid })],
      'healed behind a helper\'s record': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), { ...said('msg_side', 'A helper speaks.'), isSidechain: true, parent_tool_use_id: 'toolu_side' }, cutRow({ leafUuid: b[11].uuid })],
      'only the last message kept': (b) => [cutRow({ leafUuid: b[7].uuid, rewound: true })],
      'a kept message that draws no card': (b) => [cutRow({ leafUuid: b[9].uuid, rewound: true })],
      'nothing kept': () => [cutRow({ leafUuid: null, rewound: true })],
      'a plain row that cuts nothing': (b) => [cutRow({ leafUuid: b[11].uuid })],
      'a helper\'s own row': (b) => [{ ...cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), isSidechain: true, parent_tool_use_id: 'toolu_side' }],
      'a message withdrawn': (b) => [{ type: 'tombstone', message: { type: 'assistant', uuid: b[7].uuid, message: { id: 'msg_t1' } } }],
    };
    // before the message and into it · around it · inside it · from its call past the row · from what followed it past the row · the row and what follows · behind the row
    const WINDOWS = [[0, 8], [4, 10], [7, 12], [8, 14], [10, 14], [11, 18], [13, 18]];
    /** THE TWO ROADS COVER THE SAME LINES BUT FOR THEIR EDGES: the slab leaves a message cut by its first or last line to the page beside it, and a
     *  notice whose row is a page's last line is the next page's on one of them. So: the cards both hold, and the notices strictly inside both */
    const differ = (range, slab, a, b) => {
      const X = range.messages || [], Y = slab.messages || [], key = (m) => String(m.id).slice(String(m.id).indexOf(':') + 1), isN = (m) => m.noticeKind === 'rewound';
      const lo = Math.max(a, slab.fromLine), hi = Math.min(b, slab.toLine) - 1, inside = (m) => isN(m) && m.srcLine > lo && m.srcLine < hi;
      const has = (l, m) => l.some((y) => !isN(y) && key(y) === key(m)), of = (l, other) => marks(l.filter((m) => (isN(m) ? inside(m) : has(other, m))));
      const x = of(X, Y), y = of(Y, X);
      return { same: J(x) === J(y), x, y, both: x.filter((s) => !s.startsWith('notice')).length, struck: x.filter((s) => / (rollback|superseded)$/.test(s)).length };
    };
    // RED COPIES of the slab's check, each asked over the same windows: nothing checked; the heal behind a row not read; a row's twin a cut of
    // its own; a row above the page not read; an anchor that draws no card taken for one
    const REDS = {
      'not checked': copyOf('unchecked', { route: [["(page.cards === 'range' || ref.host ? {", '(true ? {']] }),
      'a helper\'s row read': copyOf('helper-row', { lines: [PATIENT, ['const all = ans.rows.filter((r) => !r.side),', 'const all = ans.rows,']] }),
      'the heal not read': copyOf('no-heal', { lines: [PATIENT, ["if (!n || n.kind !== 'last-prompt'", "if (true || n.kind !== 'last-prompt'"]] }),
      'the heal only on the next line': copyOf('near-heal', { lines: [PATIENT, ['n.line - r.line > HEAL_NEAR', 'n.line - r.line > 1']] }),
      'a twin is a cut': copyOf('no-twin', { lines: [PATIENT, ['const taken = (l, by) => spans.some((s) => l >= s.start && l < s.end && (!by || s.cut === by));', 'const taken = () => false;']] }),
      'a row above not read': copyOf('no-above', { lines: [PATIENT, ['(all[i].line >= from || all[i].line > low)', 'all[i].line >= from']] }),
      'every anchor a card': copyOf('no-bare', { lines: [PATIENT, ['if (!mm.messages.some((m) => m.uuid === u)) bare.add(u);', '']] }),
    };
    const door = copyOf('patient', { lines: [PATIENT] }).door, far = {}, wrong = Object.fromEntries(Object.keys(REDS).map((k) => [k, []]));
    for (const [shape, rows] of Object.entries(SHAPES)) {
      const base = [...older(3, 'first'), typed('paint the hull'), said('msg_t1', 'Painting.'), call('msg_t1', `toolu_t${nS}`, 'Bash', { command: 'paint' }), result(`toolu_t${nS}`, 'wet'), typed('and the mast'), said('msg_t2', 'The mast too.')];
      const recs = [...base, ...rows(base), ...older(5, 'later')];
      const w = world(recs, { from: recs.length - 4 });
      const bad = [];
      let n = 0, both = 0;
      for (const [a, b] of WINDOWS) {
        const range = await ROADS['jump, range'](w, a, b), slab = await ROADS['jump, slab'](w, a, b, { door });
        if (range.cards !== 'range') bad.push(`[${a},${b}) the range did not answer: ${range.cards || range.error}`);
        const d = differ(range, slab, a, b);
        n += d.struck; both += d.both;
        if (!d.same || !d.both) bad.push(`[${a},${b}) of ${d.both} cards both hold, the range ${J(d.x.filter((s) => !d.y.includes(s)))}, the slab ${J(d.y.filter((s) => !d.x.includes(s)))}`);
        if (slab.takenBack) bad.push(`[${a},${b}) said not checked: ${slab.takenBack}`);
        for (const [k, R] of Object.entries(REDS)) if (!wrong[k].includes(shape) && !differ(range, await ROADS['jump, slab'](w, a, b, { door: R.door }), a, b).same) wrong[k].push(shape);
      }
      far[shape] = n;
      ok(bad.length === 0, `the old slab wears the marks of the range — ${shape} (${n} of ${both} cards over ${WINDOWS.length} windows)`, bad);
    }
    ok(['the message it names', 'written twice (its twin)', 'only the last message kept', 'nothing kept', 'a message withdrawn'].every((k) => far[k] > 0) && ['healed by the row behind it', 'healed behind a helper\'s record', 'a plain row that cuts nothing', 'a kept message that draws no card', 'a helper\'s own row'].every((k) => far[k] === 0),
      'a premise: the range strikes where a row takes back, and nowhere under a healed row, a plain one, a helper\'s, and one whose kept message draws no card', far);
    ok(J(wrong['a helper\'s row read']) === J(['a helper\'s own row']), 'RED (a helper\'s row taken for the conversation\'s): what stood above it is struck', wrong['a helper\'s row read']);
    ok(['the message it names', 'written twice (its twin)', 'only the last message kept', 'nothing kept', 'a message withdrawn'].every((k) => wrong['not checked'].includes(k)), 'RED (the slab as its own lines give it): the marks are not the range\'s', wrong['not checked']);
    ok(J(wrong['the heal not read']) === J(['healed by the row behind it', 'healed behind a helper\'s record']) && J(wrong['the heal only on the next line']) === J(['healed behind a helper\'s record']) && J(wrong['every anchor a card']) === J(['a kept message that draws no card']), 'REDS (the heal behind a row not read, or only on the very next line; an anchor whose record draws no card taken for one): each strikes its own shapes, and no other', wrong);
    ok(J(wrong['a twin is a cut']) === J(['written twice (its twin)']) && J(wrong['a row above not read']) === J(['written twice (its twin)']), 'REDS (a row\'s twin taken for a cut of its own; the row before it, above the page, not read): what came between the two rows is struck', { twin: wrong['a twin is a cut'], above: wrong['a row above not read'] });
  }
  {
    // A PAGE ASKS THE READER FOR NO MORE NAMES THAN IT CAN MEET: twelve rewinds, one behind another; the page of the last one
    const turn = (i) => { const t = typed(`round ${i}`), a = said(`msg_round_${i}`, `Round ${i}.`); return [t, a, cutRow({ leafUuid: null, rewound: true, cutUuid: t.uuid })]; };
    const recs = [...older(2), ...Array.from({ length: 12 }, (_, i) => turn(i)).flat(), ...older(5, 'after')], w = world(recs, { from: recs.length - 2 });
    const real = CX.transcriptFoldsAsync, asks = async (go) => { const names = []; CX.transcriptFoldsAsync = (fp, b, q, ...x) => { if (q.kind === 'idLines') names.push(q.uuid); return real(fp, b, q, ...x); }; try { return { r: await go(), names }; } finally { CX.transcriptFoldsAsync = real; } };
    const { door } = copyOf('patient-names', { lines: [PATIENT] }), last = await asks(() => ROADS['jump, slab'](w, 37, 44, { door })), whole = await asks(() => ROADS['jump, slab'](w, 0, 44, { door })), n = (x) => (x.r.messages || []).filter((m) => m.rewound).length;
    ok(J(last.names) === J([recs[37].uuid]) && n(last) === 2 && whole.names.length === 12 && n(whole) === 24, 'twelve rewinds one behind another: the page of the last one asks for that one name, the page of them all for twelve, each once', { last: [last.names.length, n(last), last.r.fromLine], whole: [whole.names.length, n(whole)] });
  }
  const LONG = { waitMs: 60000 };
  {
    // THE NOTICE ON A PAGE THAT BEGINS BELOW THE MESSAGE TAKEN BACK says how many it struck here
    const recs = [...older(3), typed('stow the sails'), said('msg_n1', 'Stowed.'), typed('and the ropes'), said('msg_n2', 'Coiled.'), typed('and the deck'), said('msg_n3', 'Swept.')];
    const w = world([...recs, cutRow({ leafUuid: recs[5].uuid, rewound: true, cutUuid: recs[6].uuid }), ...older(5, 'after')], { from: 19 });
    const noticeOf = async (door) => ((await ROADS['jump, slab'](w, 8, 14, { door })).messages || []).find((m) => m.noticeKind === 'rewound');
    const g = await noticeOf(copyOf('patient-notice', { lines: [PATIENT] }).door), r = await noticeOf(copyOf('own-words', { lines: [PATIENT, ['if (said >= 0) list[said] = sayTaken(', 'if (false) list[said] = sayTaken(']] }).door), of = (m) => (m ? [m.srcLine, m.content[0].text, m.content[0].rewindData] : null);
    ok(!!g && g.srcLine === 12 && g.content[0].text === 'Rewound to a message before this view — it and the 4 messages above were taken back (files unchanged)' && g.content[0].rewindData.taken === 4 && g.content[0].rewindData.prompts === 2 && g.content[0].rewindData.before === true,
      'a page that begins below the message a rewind went back to: the notice says the four messages above it were taken back, two of them typed', of(g));
    ok(!!r && r.content[0].text !== g.content[0].text && !r.content[0].rewindData.taken, 'RED (the slab\'s own notice left): four messages are struck and the notice says it is not in this view', of(r));
  }
  {
    // A REWIND TO THE CONVERSATION's VERY START (its row names no message), on a page that begins behind the person's message: the slab took the row for a twin.
    // Each file below, each page from line 1 on, against the whole file's reading: the marks, the notices, what each notice says, no time of the reading
    const talk = [...older(3), typed('strike the tent'), said('msg_v1', 'Struck.')], row = () => cutRow({ leafUuid: null, rewound: true }), four = older(2, 'before'), bareLine = () => ({ type: 'mode', mode: 'normal', sessionId: 'x' });
    const one = world([...talk, row(), ...older(5, 'after')], { from: 16 }), two = world([...talk, row(), row(), ...older(5, 'after')], { from: 16 }), behind = world([...four, cutRow({ leafUuid: four[1].uuid, rewound: true, cutUuid: four[2].uuid }), row(), ...older(5, 'after')], { from: 13 });
    // …and, by the lines that draw no card: one above the first message; one between the row and its twin; a row that names the last message kept, one behind it; two named rewinds in a row
    const headless = world([bareLine(), ...older(1, 'first'), row(), ...older(5, 'after')], { from: 12 }), apart = world([...older(1, 'first'), row(), bareLine(), row(), ...older(5, 'after')], { from: 13 });
    const k = older(3, 'kept'), kept = world([...k.slice(0, 2), bareLine(), ...k.slice(2), cutRow({ leafUuid: k[1].uuid, rewound: true }), bareLine(), cutRow({ leafUuid: k[1].uuid, rewound: true }), ...older(5, 'after')], { from: 18 });
    const t = older(3, 'twice'), named = world([...t, cutRow({ leafUuid: t[3].uuid, rewound: true, cutUuid: t[4].uuid }), cutRow({ leafUuid: t[1].uuid, rewound: true, cutUuid: t[2].uuid }), ...older(5, 'after')], { from: 16 });
    // …and: a command typed in the terminal, between two such rows and as the conversation's first record; a named rewind above the page, one to the very start below it; a row the next one heals
    const slash = () => ({ type: 'system', subtype: 'local_command', content: '<command-name>/status</command-name>', uuid: uid(), timestamp: at() }), c = older(2, 'count'), h = older(1, 'heal');
    const order = world([...older(1, 'first'), row(), slash(), row(), ...older(5, 'after')], { from: 12 }), command = world([slash(), ...older(1, 'first'), row(), ...older(5, 'after')], { from: 11 });
    const counted = world([...c.slice(0, 2), cutRow({ leafUuid: null, rewound: true, cutUuid: c[0].uuid }), ...c.slice(2), row(), ...older(5, 'after')], { from: 13 }), healed = world([...h, row(), cutRow({ leafUuid: h[1].uuid }), ...older(1, 'again'), row(), ...older(5, 'after')], { from: 14 });
    // …and: a cut of two turns, one to the very start right below it; a helper's typed record between two such rows; a link's card, which wears no message's name, at the head of what a second row takes
    const p = older(3, 'pair'), k2 = older(2, 'link'), pair = world([...p, cutRow({ leafUuid: p[1].uuid, rewound: true, cutUuid: p[2].uuid }), row(), ...older(5, 'after')], { from: 15 });
    const helped = world([...older(1, 'first'), row(), { ...typed('a helper is asked'), isSidechain: true, parent_tool_use_id: 'toolu_side' }, row(), ...older(5, 'after')], { from: 12 });
    const link = (n) => ({ type: 'pr-link', prNumber: n, prUrl: `https://example.com/harbour/pull/${n}`, prRepository: 'harbour', timestamp: at(), sessionId: 'x' }), k3 = older(1, 'links'), bow = () => cutRow({ leafUuid: k3[1].uuid, rewound: true }), links = world([...k3, link(609), link(610), typed('and the bow'), bow(), bow(), ...older(5, 'after')], { from: 15 });
    const linked = world([...k2, cutRow({ leafUuid: k2[1].uuid, rewound: true, cutUuid: k2[2].uuid }), link(608), typed('and the pier'), cutRow({ leafUuid: k2[1].uuid, rewound: true }), ...older(5, 'after')], { from: 15 });
    // …and: a row that took nothing back (no card since the message it kept), then links and a message a second row takes; the same where the first row took one
    const k4 = older(1, 'none'), k5 = older(1, 'some'), aft = (u) => cutRow({ leafUuid: u[1].uuid, rewound: true }), empty = world([...k4, bareLine(), aft(k4), link(611), link(612), typed('and the stern'), aft(k4), ...older(5, 'after')], { from: 15 });
    const took = world([...k5, typed('and the keel'), aft(k5), link(613), link(614), typed('and the hull'), aft(k5), ...older(5, 'after')], { from: 15 });
    /** a page's cards by their lines, each with its mark; a notice with the count and the place its words say, «now» where it wears no time of the page's, and «twice» for an
     *  id two cards wear. → { page, bare: the slab's own conversion of these lines, notices: line → id, said } */
    const reads = async (M, w, a, b, mm = createMessageManager('claude', 'gap')) => {
      mm.convertHistory((await CX.readJsonlLineRangeAsync(w.fp, a, b)).filter((x) => !x.isSidechain)); const r = await M.takenBack({ fp: w.fp, from: a, to: b, cards: mm.messages }, LONG);
      return { page: inWords(r.cards), bare: inWords(mm.messages), notices: r.cards.filter((m) => m.noticeKind === 'rewound').map((m) => [m.srcLine, m.id]), said: r.said };
    };
    const inWords = (cards) => {
      const twice = (m) => (cards.filter((c) => c.id === m.id).length > 1 ? ' twice' : '');
      const words = (m) => { const d = m.content[0].rewindData; return `notice ${m.srcLine} of ${d.taken} ${d.placed !== false ? 'here' : d.before ? 'before' : 'not here'}${/^gap:h:/.test(m.id) ? '' : ` ${m.id}`}${cards.some((c) => c.noticeKind !== 'rewound' && c.ts === m.ts) ? '' : ' now'}`; };
      return cards.map((m) => (m.noticeKind === 'rewound' ? words(m) : `${m.srcLine}${m.rewound ? ' gone' : ''}`) + twice(m));
    };
    const says = async (...x) => (await reads(...x)).page;
    const g = await says(CL, one, 7, 11), all = await says(CL, one, 6, 11), edge = await says(CL, one, 8, 11), twin = await says(CL, two, 7, 12), LAY = 'laid = said < 0 && here && !!r.notice;';
    ok(J(g) === J(['7 gone', 'notice 8 of 1 before', '9', '10']) && J(all) === J(['6 gone', '7 gone', 'notice 8 of 2 before', '9', '10']) && J(edge) === J(['notice 8 of 0 not here', '9', '10']) && J(twin) === J(['7 gone', 'notice 8 of 1 before', '10', '11']), 'a rewind to the very start, on a page that begins behind the person\'s message, or at the row: the answer is struck and the notice stands under it, once, though the row is written twice, says that what it took back began above, and wears the time of its place', { g, all, edge, twin });
    /** what a page from line `a` on owes, by the whole file's reading: each notice took the last cards above it that no notice before it took */
    const owes = (whole, a) => {
      const free = whole.filter((x) => / gone$/.test(x)).map((x) => parseInt(x, 10));
      return whole.map((x) => {
        const m = /^notice (\d+) of (\d+) here$/.exec(x), own = m ? free.filter((y) => y < Number(m[1])).slice(-Number(m[2])) : [], on = own.filter((y) => y >= a).length;
        for (const y of own) free.splice(free.indexOf(y), 1);
        return m ? `notice ${m[1]} of ${on} ${!on ? 'not here' : on === own.length ? 'here' : 'before'}` : x;
      }).filter((x) => parseInt(x.replace('notice ', ''), 10) >= a);
    };
    const wrong = [], count = {}, FILES = { one, two, behind, headless, apart, kept, named, order, command, counted, healed, pair, helped, empty };
    for (const [name, w] of Object.entries(FILES)) {
      const W = await reads(CL, w, 0, 12), whole = W.page; count[name] = whole.filter((x) => /^notice \d+ of [1-9]\d* here$/.test(x)).length;
      // the judge is judged: the whole file as its converter reads it, before anything was laid anew
      if (J(whole) !== J(W.bare)) wrong.push([name, 'whole', whole, W.bare]);
      for (let a = 1; a < 11; a++) { const r = await reads(CL, w, a, 12), due = owes(whole, a), ids = W.notices.filter(([l]) => l >= a); if (J(r.page) !== J(due) || r.said || J(r.notices) !== J(ids)) wrong.push([name, a, r, due, ids]); }
    }
    for (const [name, w] of Object.entries({ links, linked, took })) { const W = await reads(CL, w, 0, 12); if (J(W.page) !== J(W.bare)) wrong.push([name, 'whole', W.page, W.bare]); }
    ok(wrong.length === 0 && J(count) === J({ one: 1, two: 1, behind: 2, headless: 1, apart: 1, kept: 1, named: 2, order: 2, command: 1, counted: 2, healed: 1, pair: 2, helped: 1, empty: 1 }), 'each page of the fourteen files, from every line on: the marks and the notices are the whole file\'s, by its converter\'s own reading, under the ids it gives them, no id twice; each notice says how many it took back here and whether that began above, and none wears the time of the reading', { count, wrong: wrong.slice(0, 3) });
    const red = async (tag, from, to, w, a) => says(linesOnly(tag, [[from, to]]), w, a, 11);
    const mute = await red('no-word', LAY, 'laid = false;', one, 7), struckOnly = await red('no-word-at-the-row', LAY, 'laid = said < 0 && here && !!r.notice && n > 0;', one, 8), now = await red('laid-now', 'ts: (r.behind && Date.parse(r.ts)) || by.ts, ', '', one, 7), BEGUN = require(MUT.write('src/message-manager.js', anchored(read('src/message-manager.js'), 'this._stampTs = first ? new Date(first.timestamp).getTime() : 0;', 'this._stampTs = 0;', 'no-begin'), 'no-begin', { esm: false })).MessageManager,
      first = await says(linesOnly('first-now', [['if (out[i].ts > out[first].ts)', 'if (false)']]), named, 6, 11, new BEGUN('gap')), alone = await says(CL, named, 6, 11, new BEGUN('gap'));   // (two hold the time at a page's head: the converter, whose list begins with the first time it holds, and the look at the page, for one that knows no such begin)
    ok(J(mute) === J(['7 gone', '9', '10']), 'RED (as the slab reads its own lines): the answer is struck and nothing says why', mute);
    ok(J(struckOnly) === J(['9', '10']) && J(now) === J(['7 gone', 'notice 8 of 1 before now', '9', '10']) && J(first.slice(0, 2)) === J(['notice 6 of 0 not here now', 'notice 7 of 0 not here now']) && J(alone.slice(0, 2)) === J(['notice 6 of 0 not here', 'notice 7 of 0 not here']), 'REDS (a page that begins at the row; the laid notice\'s time; the time of the notices at a page\'s head): no word, and the time of the reading; of the two that hold the last, the look at the page is enough alone', { struckOnly, now, first, alone });
    const guess = linesOnly('a-line-is-a-turn', [['if (c.ids.length) { r.card = true; r.turn = !c.already; }', 'r.card = r.turn = true;']]), told = async (M, w, a, b = 11) => (await says(M, w, a, b)).filter((x) => x.startsWith('notice')), G = [await told(guess, headless, 1), await told(guess, apart, 4), await told(guess, kept, 3)];
    ok(J(G) === J([['notice 3 of 2 before'], ['notice 4 of 0 not here'], ['notice 7 of 4 before']]), 'RED (any line above the page taken for a turn): two notices send a person above the page for a message that is on it, and a row\'s twin gets a notice of its own', G);
    const SLAB = linesOnly('slab-count', [['if (said >= 0) list[said] = sayTaken(', 'if (said >= 0 && (laid || (at.length && n))) list[said] = sayTaken(']]), again = await told(linesOnly('taken-again', [['if (span(a)) { if (span(a).card) r.card = true; dim = dim || span(a).dim; b = span(a).end; continue; }', '']]), apart, 4), own = [await told(SLAB, counted, 1), await told(SLAB, pair, 4)], asked = await told(linesOnly('helper-asked', [['.filter((x) => !x.isSidechain && !x.parent_tool_use_id));', ');']]), helped, 4), head = [(await says(CL, linked, 5, 12))[0], (await says(linesOnly('no-head', [['if (span(a).card) r.card = true;', '']]), linked, 5, 12))[0], (await says(CL, links, 3, 12))[0], (await says(linesOnly('any-head', [['if (span(a).card) r.card = true;', 'r.card = true;']]), links, 3, 12))[0]], marked = await told(linesOnly('marks-kept', [['m.uuid !== name).map(({ rewound, ...m }) => m)', 'm.uuid !== name)']]), healed, 3);   // stale-pins: kept — the red copy's own text
    ok(J([again, ...own, marked, asked, ...head]) === J([['notice 4 of 0 not here'], ['notice 2 of 1 before', 'notice 5 of 3 here'], ['notice 6 of 2 before', 'notice 7 of 2 here'], ['notice 6 of 2 here'], ['notice 4 of 0 not here'], '5 gone', '5', '3', '3 gone']), 'REDS (what an earlier rewind took asked again; the slab\'s own count left; the marks of the few lines read; a helper\'s record read; what was taken above not told): a twin gets a notice, messages are counted twice, what a healed row did not take is not seen, a link\'s card right behind an earlier cut stands unstruck, and one right behind the last message kept is struck', { again, own, marked, asked, head });
    const far = world([...older(100, 'long'), row(), ...older(5, 'after')], { from: 206 }), real = CX.readJsonlLineRangeAsync, looks = [];
    CX.readJsonlLineRangeAsync = (fp, a, b) => { looks.push([a, b]); return real(fp, a, b); };
    const deep = await told(CL, far, 190, 205).finally(() => { CX.readJsonlLineRangeAsync = real; });
    ok(J(looks) === J([[190, 205], [0, 64]]) && J(deep) === J(['notice 200 of 10 before']), 'a page far below the start asks for the first lines alone: the first message stands there', { looks, deep });
    const ANID = linesOnly('another-notice\'s-id', [['+ r.notice.id.slice(3)', "+ (list.find((m) => m.noticeKind === 'rewound') || r.notice).id.slice(3)"]]), shared = await told(ANID, order, 1);
    ok(shared.length === 2 && shared.every((x) => / twice$/.test(x)), 'RED (a laid notice under another one\'s id): two cards of one page wear it', shared);
    // A ROW ABOVE THE PAGE THAT TOOK NOTHING BACK leaves no card behind: a link right behind the message both rows kept stands, as in the whole file; one that took a card does
    const ABOVE = linesOnly('above-took-one', [['card: !!(r.cutUuid || r.card), dim', 'card: !!(r.cutUuid || r.card || r.line < from), dim']]), NOTASKED = linesOnly('above-not-asked', [['!r.cutUuid && (on || asks) &&', '!r.cutUuid && r.line >= from &&']]);   // stale-pins: kept — the red copies' own text
    const hold = [(await says(CL, empty, 5, 12))[0], (await says(ABOVE, empty, 5, 12))[0], (await says(CL, took, 5, 12))[0], (await says(NOTASKED, took, 5, 12))[0]];
    ok(J(hold) === J(['5', '5 gone', '5 gone', '5']), 'a link behind a rewind that took nothing back stands, behind one that took a message it goes; REDS (every row above the page has taken a card; none is asked): the first is struck, the second stands', hold);
    // THE FIRST MESSAGE BELOW THE FIRST LINES READ: seventy lines that draw no card, then the message, its answer, the row
    const plainLines = (n) => Array.from({ length: n }, bareLine), late = world([...plainLines(70), ...older(1, 'late'), row(), ...older(5, 'after')], { from: 80 }), L = await reads(CL, late, 0, 77), SHORT = linesOnly('one-window', [['TURN_LINES = 1024', 'TURN_LINES = 64']]);
    const lateBad = []; for (const a of [70, 71, 72, 73]) { const r = await reads(CL, late, a, 77), due = owes(L.page, a); if (J(r.page) !== J(due) || r.said) lateBad.push([a, r, due]); }
    const one64 = await reads(SHORT, late, 71, 77);
    ok(J(L.page) === J(L.bare) && L.page.includes('notice 72 of 2 here') && lateBad.length === 0 && J(one64.page.slice(0, 2)) === J(['71 gone', '73']) && one64.said === 'unread', 'a first message in the second window of lines: its pages are the whole file\'s; RED (one window alone): the answer is struck with no notice, and the page says it was not checked', { L, lateBad, one64 });
    // …AND PAST THE LINES THAT ARE READ (1024): the last one read may be the message; one further it is not found, the row is read as a twin, and the page SAYS that it was not checked
    const at1024 = async (n, M = CL) => { const w = world([...plainLines(n), ...older(1, `far${n}`), row(), ...older(5, 'after')], { from: n + 10 }), r = await reads(M, w, n + 1, n + 7); return [r.page.slice(0, 2).map((x) => x.replace(String(n + 1), 'its answer').replace(String(n + 2), 'the row').replace(String(n + 3), 'the next message')), r.said]; };
    const SAID = 'if ((on && out) || (r.line >= from && name && !r.card && (out || dim))) doubt = true;', SILENT = linesOnly('run-out-unsaid', [[SAID, '']]), last = await at1024(1023), past = await at1024(1024), unsaid = await at1024(1024, SILENT);
    ok(J(last) === J([['its answer gone', 'notice the row of 1 before'], null]) && J(past) === J([['its answer gone', 'the next message'], 'unread']) && J(unsaid) === J([['its answer gone', 'the next message'], null]), 'a first message on the last line that is read is found; one line further the answer is struck, no notice says why, and the page says it was not checked; RED (the end of the look not said): nothing says it', { last, past, unsaid });
    // …AND WHERE A ROW ABOVE THE PAGE RAN OUT OF THEM, the page says it only when it leans on it. `leant`: its own row, behind the same kept message, finds no card either, and whether the
    // link stands is not known. `found`: it finds a message. `start`: its row to the very start needs no word of the row above. `both`: the page's own row runs out, with a message on the page
    const k6 = older(1, 'dusk'), long = plainLines(1030), leant = world([...k6, ...long, aft(k6), link(615), typed('and the mast'), aft(k6), ...older(5, 'after')], { from: 1045 }), found = world([...k6, ...long, aft(k6), typed('and the boom'), link(616), said('msg_dusk', 'Lowered.'), aft(k6), ...older(5, 'after')], { from: 1046 });
    const k7 = older(1, 'dawn'), start = world([...long, row(), said('msg_dawn', 'Raised.'), row(), ...k7, typed('and the flag'), aft(k7), ...older(5, 'after')], { from: 1046 }), both = world([...long, ...older(2, 'both'), row(), ...older(5, 'after')], { from: 1044 });
    const head5 = async (M, w, a, b = a + 8) => { const r = await reads(M, w, a, b); return [r.page.slice(0, 5).join(', '), r.said]; }, ALWAYS = linesOnly('run-out-always-said', [[SAID, SAID.replace('(on && out)', 'out')]]), UNLEANT = linesOnly('leant-on-unsaid', [[SAID, SAID.replace('(out || dim)', 'false')]]), NAMELESS = linesOnly('start-leans-too', [[SAID, SAID.replace('name && ', '')]]);
    const BELOW = linesOnly('below-is-on', [['const on = r.line >= from && r.line < to;', 'const on = r.line >= from;']]), ONPAGE = linesOnly('below-leans-unsaid', [[SAID, SAID.replace('r.line >= from && name', 'on && name')]]);
    // …and where the row lies BELOW the page: one to the very start has no word on this page, so its turn is asked by nobody; one that names the message it kept leans on the row above as before
    const under = [await head5(CL, both, 1031, 1033), await head5(CL, leant, 1033, 1035), await head5(BELOW, both, 1031, 1033), await head5(ONPAGE, leant, 1033, 1035)];
    ok(J(under) === J([['1031 gone, 1032 gone', null], ['1033, 1034 gone', 'unread'], ['1031 gone, 1032 gone', 'unread'], ['1033, 1034 gone', null]]), 'a row below the page whose look ran out: one to the very start strikes the page and says nothing of the look, one that leans on a row above says it; REDS (a row below judged as the page\'s own; its leaning unsaid)', under);
    const past5 = [await head5(CL, leant, 1033), await head5(CL, found, 1034), await head5(CL, start, 1031), await head5(CL, both, 1032)], reds5 = [await head5(UNLEANT, leant, 1033), await head5(ALWAYS, found, 1034), await head5(NAMELESS, start, 1031)].map((x) => x[1]);
    ok(J(past5) === J([['1033, 1034 gone, notice 1035 of 1 here, 1036, 1037', 'unread'], ['1034 gone, 1035 gone, notice 1036 of 2 before, 1037, 1038', null], ['1031 gone, 1033, 1034, 1035 gone, notice 1036 of 1 here', null], ['1032 gone, 1033 gone, notice 1034 of 2 here, 1035, 1036', 'unread']]) && J(reds5) === J([null, 'unread', 'unread']), 'a row above the page whose look ran out: said where the page leans on it, not where the page\'s own row finds a card or goes back to the very start; the page\'s own row that ran out says it beside its notice; REDS (leant on and unsaid; said always; the row to the very start leaning too)', { past5, reds5 });
    // A page whose own rows all name the message they took back asks no row above it for its cards: the one line read is that of the message the row above kept
    const k8 = older(2, 'quiet'), quiet = world([...k8, aft(k8), typed('and the oars'), cutRow({ leafUuid: null, rewound: true, cutUuid: k8[0].uuid }), ...older(5, 'after')], { from: 14 }), few = [];
    CX.readJsonlLineRangeAsync = (fp, a, b) => { few.push([a, b]); return real(fp, a, b); };
    const calm = await reads(CL, quiet, 5, 12).finally(() => { CX.readJsonlLineRangeAsync = real; });
    ok(J(few) === J([[5, 12], [1, 2]]) && J(calm.page.slice(0, 2)) === J(['5 gone', 'notice 6 of 1 before']) && !calm.said, 'a page whose rows name the message they took back asks nothing of the lines a row above it took', { few, calm });
  }
  {
    // A NAME ALREADY BEING ASKED IS WAITED FOR. The last message kept (line 3) is named by a rewind and, in the same look, by the plain row behind
    // another one; it lies above the page, so the rewind at line 6 (its own message at 4) can touch the page and must be asked
    const top = [...older(2, 'top'), typed('caulk the seams'), said('msg_c1', 'Caulked.')], mid = older(2, 'mid'), cut = [typed('tar the ropes'), said('msg_c2', 'Tarred.')], X = top[3].uuid;
    const w = world([...top, cutRow({ leafUuid: X, rewound: true, cutUuid: top[4].uuid }), ...mid, ...cut, cutRow({ leafUuid: mid[3].uuid, rewound: true, cutUuid: cut[0].uuid }), cutRow({ leafUuid: X }), ...older(1, 'then'), cutRow({ leafUuid: X, rewound: true }), ...older(4, 'last')], { from: 22 });
    const named = async (M) => { const names = []; await reading((q, go) => { if (q.kind === 'idLines') names.push(w.recs.findIndex((r) => r.uuid === q.uuid)); return go(); }, () => M.takenBack({ fp: w.fp, from: 11, to: 18, cards: [{ id: 'x', role: 'user', uuid: cut[0].uuid, srcLine: 11, content: [] }] }, LONG)); return names; };
    const g = await named(CL), r = await named(linesOnly('name-in-flight', [['    if (!names.has(u)) {', '    if (names.has(u)) { if (!lines.has(u)) lines.set(u, []); return; }\n    {']]));
    ok(J([...g].sort((a, b) => a - b)) === J([3, 4, 11]) && J([...r].sort((a, b) => a - b)) === J([3, 11]), 'a name two rows of one look ask for is asked once and waited for by both; RED (read as a message with no line while its ask is on the way): the rewind above the page that lies behind it is never looked at', { g, r });
  }
  {
    // (d) the page drew the card by line, THEN the rewind is made: the page's own strike (src/lib/chat-view.js _applyRewound, run as it stands)
    const src = read('src/lib/chat-view.js'), a = src.indexOf('  _applyRewound(data) {'), b = src.indexOf('\n  /**', a);
    const el = (id) => ({ dataset: { gapId: id }, _rawMsg: { id }, isConnected: true, struck: null });
    const struck = (text) => {
      const strike = new Function(`return ({ ${text} });`)()._applyRewound, gap = [el('p:t:one'), el('p:t:two')], win = el('p:t:three');
      const view = { _messages: [{ id: 'p:t:three' }], _elements: new Map([['p:t:three', win]]), _markRewoundEl(x, kind) { x.struck = kind; }, _settleLateRewind() { }, _messageList: { querySelectorAll: (sel) => (sel === '.chat-gap-msg[data-gap-id]' ? gap : []) } };
      strike.call(view, { ids: ['p:t:one', 'p:t:three'], kind: 'rollback' });
      return [win.struck, gap[0].struck, gap[0]._rawMsg.rewound ?? null, gap[1].struck];
    };
    const own = src.slice(a, b).trim(), g = struck(own), r = struck(anchored(own, "this._messageList?.querySelectorAll?.('.chat-gap-msg[data-gap-id]') || []", '[]', 'the page\'s strike'));
    ok(J(g) === J(['rollback', 'rollback', 'rollback', null]), 'a card the page drew by line and the rewind made after it: struck where it stands, as the window\'s own card is; its neighbour not', g);
    ok(J(r) === J(['rollback', null, null, null]), 'RED (as released: the window\'s own cards alone): the card on the older page stands as if it had not been taken back', r);
  }

  console.log('§4 A CONVERSATION BORN HERE');
  const settle = async (w) => { await CL.place(w.session, { background: true }); };   // what a turn's end starts (card-lines.turnEnded), awaited
  {
    const recs = [typed('hoist the sail'), said('msg_n1', 'Hoisting.'), call('msg_n1', 'toolu_n1', 'Bash', { command: 'hoist' }), result('toolu_n1', 'up'), said('msg_n2', 'It is up.')];
    const w = world(recs, { session: { _bornHere: true } });
    w.mm.recordsFromStart = true;
    for (const r of recs) feed(w, r);
    const t = () => w.mm.messages.find((m) => m.uuid === recs[0].uuid);
    for (const road of ['jump, range', 'newer, range', 'older, range']) {
      const r = await ROADS[road](w, road.startsWith('newer') ? -1 : 0, 5), got = (r.messages || []).find((m) => m.uuid === recs[0].uuid);
      ok(!!got && got.id === t().id, `${road}: a typed message of a conversation born here comes under the list's own id`, { got: got && got.id, held: t().id, cards: r.cards, error: r.error });
    }
    w.mm.processLive(turnEnd);
    // …on a storage that answers none of the hub's own looks: the reader says which file it read (its own bound stands over a file that hangs)
    const stat0 = fs.promises.stat; let looks = 0; fs.promises.stat = (...x) => { if (x[0] !== w.fp) return stat0(...x); looks++; return new Promise(() => { }); };
    let timer = null;
    const done = await Promise.race([settle(w).then(() => true), new Promise((r) => { timer = setTimeout(() => r(false), 4000); })]).finally(() => { clearTimeout(timer); fs.promises.stat = stat0; });
    const lines = w.mm.messages.filter((m) => m.role !== 'system').map((m) => m.srcLine), st = fs.statSync(w.fp), has = w.session._residentStart || {};
    ok(done && looks === 0 && J(lines) === J([0, 1, 2, 4]), `after its first turn's end its cards know their lines (${J(lines)}), the hub's own process asking the disk for nothing (${looks} looks)`, { done, looks, cards: w.mm.messages.map((m) => [m.id, m.srcLine]) });
    ok(has.ino === st.ino && has.dev === st.dev && has.byte === 0, 'its stamp names the file the reader read, from its first byte', has);
    const r = await ROADS['jump, range'](w, 0, 5);
    ok(r.cards === 'range', `…and its pages are still the range's cards («${r.cards}»)`, { cards: r.cards, stamp: w.session._residentStart || null });
  }
  {
    // a chat that was cleared while it was open: what was said before stands above the line, and no list that is read from the new file has it. So the two are not of one name (src/history-seam.js listName), and an ask by position in the one is never answered from the other
    const SEAM = require('../src/history-seam.js'), before = [typed('the old cargo'), said('msg_o1', 'Stowed.')], recs = [typed('hoist the jib'), said('msg_j1', 'It is up.')];
    const names = async (M, clears) => { const w = world(recs.map((r) => ({ ...r })), { session: { _bornHere: true } }); w.mm.recordsFromStart = true; if (clears) { for (const r of before) feed(w, r); feed(w, { type: 'system', subtype: 'vs_cleared', uuid: `vscleared-${sess()}`, of: sess(), before: { id: sess(), name: 'the cargo' } }); } for (const r of recs) feed(w, r); w.mm.processLive(turnEnd); await M.place(w.session, { background: true }); const stamp = w.session._residentStart || {}, name = SEAM.listName(stamp), read = SEAM.listName({ ino: stamp.ino, byte: 0 }); return { n: w.mm.messages.length, left: w.mm.messages.filter((m) => m.beforeClear === true).length, name, same: SEAM.sameList(read, stamp), again: SEAM.sameList(name, stamp), back: SEAM.listName(SEAM.stampIn(name)) === name }; };
    const c = await names(CL, true), plain = await names(CL, false), red = await names(linesOnly('of-one-name', [[", ...(session._normalizer.messages.some((m) => m.beforeClear === true) ? { cleared: true } : {})", '']]), true);
    ok(c.left === 2 && /^\d+\.0c$/.test(c.name) && !c.same && c.again && c.back, 'a list that goes back to before a clear has a name of its own, which the page brings back as it is', c);
    ok(/^\d+\.0$/.test(plain.name) && plain.same, 'one that began here and was never cleared has the name of its file read from its first line', plain);
    ok(red.left === 2 && red.same, 'RED (the stamp does not say it): both wear one name, though a place in the one is another card in the other', red);
  }
  {
    const recs = [typed('hoist the flag'), said('msg_f1', 'Up it goes.')];
    const not = {};
    for (const [k, session] of Object.entries({ 'a resume, a fork or an adopted session': { _bornHere: false }, 'a paired machine\'s': { _bornHere: true, host: 'm1' } })) {
      const w = world(recs.map((r) => ({ ...r })), { session });
      w.mm.recordsFromStart = k.startsWith('a paired');
      for (const r of recs) feed(w, r);
      await settle(w);
      not[k] = { stamp: w.session._residentStart || null, lines: w.mm.messages.filter((m) => Number.isFinite(m.srcLine)).length };
    }
    {
      // the conversation behind the window is another one by the time the file was read (/clear): no stamp and no line of the old file
      const w = world(recs.map((r) => ({ ...r })), { session: { _bornHere: true } }); w.mm.recordsFromStart = true;
      for (const r of recs) feed(w, r);
      const going = settle(w); w.session.claudeSessionId = w.session.backendSessionId = sess(); await going;
      not['another conversation by then'] = { stamp: w.session._residentStart || null, lines: w.mm.messages.filter((m) => Number.isFinite(m.srcLine)).length };
    }
    const born = async (M, session, mm, during = null) => {
      const w = world(recs.map((r) => ({ ...r })), { session: { _bornHere: true, ...session } });
      w.mm.recordsFromStart = true;
      for (const r of recs) feed(w, r);
      w.mm.processLive(turnEnd);
      Object.assign(w.mm, mm);
      const going = M.place(w.session, { background: true });
      if (during) during(w);
      await going;
      return [!!w.session._residentStart, w.mm.messages.filter((m) => Number.isFinite(m.srcLine)).length];
    };
    {
      // EACH OF THE FIVE FACTS ALONE WRONG (主开发 r16007 (f)), and its check alone taken out: the stamp is given
      const FACTS = { 'not born here': [{ _bornHere: false }, {}, ' && s._bornHere === true'], 'its history not loaded': [{ _historyLoaded: false }, {}, ' && s._historyLoaded === true'],
        'its first records not seen': [{}, { recordsFromStart: false }, ' && s._normalizer.recordsFromStart === true'], 'its head cut': [{}, { _headCut: 3 }, ' && !(s._normalizer._headCut > 0)'], 'a paired machine\'s': [{ host: 'm1' }, {}, null] };
      const all = await born(CL, {}, {}), got = {}, out = {};
      for (const [k, [session, mm, check]] of Object.entries(FACTS)) { got[k] = await born(CL, session, mm); if (check) out[k] = await born(linesOnly(`born-${Object.keys(out).length}`, [[check, '']]), session, mm); }
      ok(J(all) === J([true, 2]) && Object.values(got).every((x) => J(x) === J([false, 0])), 'one fact alone wrong — not born here, not loaded, its first records not seen, its head cut, a paired machine\'s: no stamp, no line; with all five right it has both', { all, got });
      ok(Object.keys(out).length === 4 && Object.values(out).every((x) => J(x) === J([true, 2])), 'REDS (one check taken out): that conversation is stamped as if it held its file from the first byte (a paired machine\'s is refused before it comes to this)', out);
      const moved = (w) => { w.session.claudeSessionId = w.session.backendSessionId = sess(); }, AGAIN = ['  if (!seatHolds(session, seat)) return { placed: 0, rekeyed: 0, said: \'none-held\', read: true };', ''];
      const kept = await born(CL, {}, {}, moved), given = await born(linesOnly('not-asked-again', [AGAIN]), {}, {}, moved);
      ok(J(kept) === J([false, 0]) && J(given) === J([true, 2]), 'another conversation took the window\'s place while the file was read: nothing; RED (not asked again after the read): the new one wears the old file\'s stamp and its lines', { kept, given });
    }
    ok(Object.values(not).every((x) => x.stamp === null && x.lines === 0), 'no stamp of its own is given to a conversation that was not born here, nor to a paired machine\'s, nor to one that took the window\'s place meanwhile', not);
  }

  console.log('§5 THE WAITING ROW SAYS WHERE ITS CARD LIES');
  {
    const recs = [...older(3), typed('open the hold'), said('msg_w1', 'Opening.'), call('msg_w2', 'toolu_w2', 'Bash', { command: 'open' })];
    const w = world(recs, { from: 6 });
    feed(w, recs[6]); feed(w, recs[7]);
    await settle(w);   // the cards of the turn before learn their lines
    feed(w, recs[8]); opens(w, 'toolu_w2', 'Bash', { command: 'open' });
    const row = () => w.mm.pendingAsks()[0] || {}, card = callCard(w.mm.messages, 'toolu_w2');
    ok(row().msgId === card.id && row().line === undefined && row().near === 7, `a waiting row whose card has no line yet names the nearest line before it (${row().near})`, row());
    const pages = [[], []];
    for (const p of pages) w.mm.onOp((op) => { if (op.op === 'meta' && op.subtype === 'pending-asks') p.push(op.data.asks); });
    const typedBefore = w.mm.messages.find((m) => m.uuid === recs[6].uuid).id;
    const got = await CL.place(w.session, { ids: [card.id] });
    ok(J(got.lines) === J({ [card.id]: 8 }) && got.rekeyed === 0 && card.srcLine === 8, `a call that waits for a person is given its line when it is asked by name (${J(got.lines)}), its id as it was`, got);
    ok(row().line === 8 && row().near === undefined && pages.every((p) => p.length === 1 && p[0][0].line === 8), `…its waiting row says it, and every open page is told once (${pages.map((p) => p.length).join(', ')})`, { row: row(), pages });
    ok(w.mm.messages.find((m) => m.uuid === recs[6].uuid).id === typedBefore, 'an ask for the call moves no other card\'s id');
    // a message still on its way (no turn has read it) keeps its id and has no line, as before
    const late = typed('and close it after'), msgId = 'w-late';
    write(w, [...recs, late]);
    w.mm.processLive({ type: 'user', message: { role: 'user', content: 'and close it after' }, msgId, timestamp: late.timestamp, _fromWebui: true, webui_copy: true });
    w.mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: late.uuid });
    const m = w.mm.messages.find((x) => x.uuid === late.uuid), id = m.id, afloat = CL.owedIds(w.mm).has(id);
    await CL.place(w.session, { ids: [id] });
    ok(afloat && m.id === id && !Number.isFinite(m.srcLine), 'a typed message still on its way is left whole: its id as it was, no line, though its record is in the file', { afloat, id: m.id, line: m.srcLine });
  }

  console.log('§6 A PAGE THAT COULD NOT BE CHECKED SAYS SO');
  {
    const base = [...older(3, 'first'), typed('paint the hull'), said('msg_u1', 'Painting.'), typed('and the mast'), said('msg_u2', 'The mast too.')];
    const w = world([...base, cutRow({ leafUuid: base[5].uuid, rewound: true, cutUuid: base[6].uuid }), ...older(4, 'later')], { from: 15 });
    const real = CX.transcriptFoldsAsync, kinds = [];
    /** the reader's answer about the file's cuts replaced for one ask (card-lines asks it by this name at each look) */
    const withReader = async (fake, run) => { CX.transcriptFoldsAsync = (fp, b, q, ...x) => { kinds.push(q.kind); return q.kind === 'cutsIn' ? fake(() => real(fp, b, q, ...x)) : real(fp, b, q, ...x); }; try { return await run(); } finally { CX.transcriptFoldsAsync = real; } };
    const LATE = copyOf('late', { lines: [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 40,']] });
    const slabOf = (door) => ROADS['jump, slab'](w, 4, 10, door ? { door } : {});
    const warn0 = console.warn; let warned = 0; console.warn = (...x) => { if (/older page was not checked/.test(String(x[0]))) warned++; else warn0(...x); };
    let good, failed, late, doubt, below;
    try {
      good = await slabOf();
      failed = await withReader(() => Promise.reject(Object.assign(new Error('the reader was ended'), { code: 'reader-ended' })), () => slabOf());   // a cause of its own: the journal says each once a minute
      late = await withReader(() => new Promise(() => { }), () => slabOf(LATE.door));
      doubt = await withReader(async (go) => ({ ...(await go()), unjudged: { lines: [12] } }), () => slabOf());
      below = await withReader(async (go) => ({ ...(await go()), unjudged: { lines: [2] } }), () => slabOf());
    } finally { console.warn = warn0; }
    const n = (r) => (r.messages || []).filter((m) => m.rewound).length;   // three: the page's last line is the next page's (its answer may go on)
    ok(good.takenBack === undefined && n(good) === 3 && below.takenBack === undefined && n(below) === 3, 'a page that was checked wears its marks and says nothing — a line no road can judge ABOVE the page takes nothing back on it', { good: [good.takenBack, n(good)], below: [below.takenBack, n(below)] });
    ok(failed.takenBack === 'unread' && late.takenBack === 'unread' && failed.messages.length === good.messages.length && late.messages.length === good.messages.length && n(failed) === 0 && warned === 2, 'the look failed, or was late: the page comes all the same, with the word that it was not checked, and one line in the journal each', { failed: [failed.takenBack, n(failed)], late: [late.takenBack, n(late)], warned });
    ok(doubt.takenBack === 'unread' && n(doubt) === 3, 'a line below the page no road can judge may be such a row: the marks known are worn, and the page says the rest is not known', { said: doubt.takenBack, n: n(doubt) });
    {
      const cards = good.messages.map(({ rewound, ...c }) => c), ask = (M, x = {}, o = LONG) => M.takenBack({ fp: w.fp, from: 4, to: 10, cards, ...x }, o), hit = (r) => r.cards.filter((m) => m.rewound).length;
      // THE CAUSE IS SAID IN THE JOURNAL BY ITS CODE, never by its words; and whatever fails, the page comes
      const coded = await unchecked(() => reading((q, go) => (q.kind === 'cutsIn' ? Promise.reject(Object.assign(new Error('words of a path'), { code: 'transcript_reader_restarting' })) : go()), () => ask(CL)));
      const broken = await unchecked(() => ask(CL, { cards: [null] })), OUT = linesOnly('no-catch', [["  } catch (e) { why = (e && e.code) || 'failed'; } finally { clearTimeout(timer); }", '  } finally { clearTimeout(timer); }']]), thrown = await ask(OUT, { cards: [null] }).then(() => 'answered', (e) => e.name);
      ok(coded.r.said === 'unread' && J(coded.said) === J(['transcript_reader_restarting']) && broken.r.said === 'unread' && J(broken.said) === J(['failed']) && broken.r.cards.length === 1, 'a look that failed is said in the journal by its code; a strike that throws ends as «not checked», the cards as they came', { coded: coded.said, broken: broken.said });
      ok(thrown === 'TypeError', 'RED (the strike outside the catch): the check throws, and the page is never answered', thrown);
      // MORE ROWS THAN THE PAGE'S CARDS ALLOW: the strike runs on the hub's loop
      const many = Array.from({ length: 600 }, (_, i) => ({ id: `c${i}`, role: 'assistant', uuid: `c-${i}`, srcLine: i, content: [] })), rows = (n) => (q, go) => (q.kind === 'cutsIn' ? Promise.resolve({ rows: Array.from({ length: n }, (_, i) => ({ kind: 'tombstone', line: 700 + i, uuid: i ? `none-${i}` : 'c-5', messageId: null, side: false })) }) : go());
      const NOCAP = linesOnly('no-cap', [['if (facts && facts.rows.length * cards.length > STRIKE_MAX)', 'if (false)']]), at = (M, n) => unchecked(() => reading(rows(n), () => ask(M, { from: 0, to: 600, cards: many })));
      const few = await at(CL, 1000), past = await at(CL, 2000), uncapped = await at(NOCAP, 2000);
      ok(few.r.said === null && hit(few.r) === 1 && past.r.said === 'unread' && hit(past.r) === 0 && J(past.said) === J(['too-many-rows']) && uncapped.r.said === null, 'a thousand messages withdrawn below a page of six hundred cards are read; two thousand are not, and the page says so; RED (no bound): they are all walked on the hub\'s loop', { few: [few.r.said, hit(few.r)], past: [past.r.said, past.said], uncapped: uncapped.r.said });
      // MORE REWINDS THAN ONE LOOK ASKS: 257 names, and the 256 below the first of them
      const turn = (i) => { const t = typed(`watch ${i}`); return [t, said(`msg_watch_${i}`, `Watch ${i}.`), cutRow({ leafUuid: null, rewound: true, cutUuid: t.uuid })]; };
      const W = world([...older(1), ...Array.from({ length: 257 }, (_, i) => turn(i)).flat()], { from: 700 }), lineAt = new Map(W.recs.map((r, i) => [r.uuid, i]));
      const names = (from) => unchecked(() => reading((q, go) => (q.kind === 'idLines' ? Promise.resolve({ lines: lineAt.has(q.uuid) ? [lineAt.get(q.uuid)] : [] }) : go()), () => ask(CL, { fp: W.fp, from, to: from + 2, cards: [{ id: 'c', role: 'user', uuid: W.recs[from].uuid, srcLine: from, content: [] }] })));
      const more = await names(2), most = await names(5);
      ok(more.r.said === 'unread' && J(more.said) === J(['too-many-rewinds']) && most.r.said === null && hit(most.r) === 1, '256 rewinds from a page on are asked, 257 are not: that page says it was not checked', { more: [more.r.said, more.said], most: [most.r.said, hit(most.r)] });
      // ONE LOOK IN FLIGHT A FILE: five pages of one file, the first look on a storage that does not answer; two of them wait 20 ms, two for long
      const five = async (M) => {
        let now = 0, top = 0, n = 0, open = null; const gate = new Promise((r) => { open = r; });
        return unchecked(() => reading(async (q, go) => { if (q.kind !== 'cutsIn') return go(); n++; top = Math.max(top, ++now); try { await gate; return await go(); } finally { now--; } }, async () => {
          const first = ask(M), short = [ask(M, {}, { waitMs: 20 }), ask(M, {}, { waitMs: 20 })], rest = [ask(M), ask(M)];
          const late = (await Promise.all(short)).map((r) => r.said), before = n;
          open();
          return { late, before, said: (await Promise.all([first, ...rest])).map((r) => [r.said, hit(r)]), n, top };
        }));
      };
      const one = await five(linesOnly('five-alone', [PATIENT])), each = await five(linesOnly('each-its-own', [['  while (LOOKS.has(fp)) {', '  while (false) {']]));
      ok(J(one.r) === J({ late: ['unread', 'unread'], before: 1, said: [[null, 3], [null, 3], [null, 3]], n: 3, top: 1 }) && J(one.said) === J(['late']), 'five pages of one file while its storage does not answer: one look is out, two pages say they were not checked and ask for nothing later (the journal says it once a minute), the two that waited are checked, one after another', one);
      ok(each.r.before === 5 && each.r.top === 5, 'RED (each page its own look): five at once on the storage that does not answer', each.r);
    }
    const range = await withReader(() => Promise.reject(new Error('not asked')), () => ROADS['jump, range'](w, 4, 10));
    ok(range.takenBack === undefined && range.cards === 'range' && n(range) === 4, 'the range\'s own cards need no such look', { said: range.takenBack, n: n(range) });
    const SILENT = copyOf('silent', { route: [['...withOwn(asHeld(back.cards), slab), ...(back.said ? { takenBack: back.said } : {}), fromLine: slab.fromLine', '...withOwn(asHeld(back.cards), slab), fromLine: slab.fromLine']] });
    const silent = await withReader(() => Promise.reject(new Error('the reader was ended')), () => { const e0 = console.warn; console.warn = () => { }; return slabOf(SILENT.door).finally(() => { console.warn = e0; }); });
    ok(silent.takenBack === undefined && n(silent) === 0 && silent.messages.length === good.messages.length, 'RED (the word not said): a page without its marks that says nothing', { said: silent.takenBack, n: n(silent) });
    // THE WORDS a person reads (where they stand on the page: test-chat-press-lands §3), in the three languages
    const lib = (f) => import(pathToFileURL(path.join(REPO, 'src/lib', f)).href);
    const en = (await lib('history-causes.js')).notCheckedWords('unread'), none = (await lib('history-causes.js')).notCheckedWords(undefined);
    const dicts = [await lib('i18n-zh.js'), await lib('i18n-ja.js')].map((m) => m.default || Object.values(m)[0]);
    ok(none === null && /could not be checked/.test(en) && dicts.every((d) => typeof d[en] === 'string' && d[en] && d[en] !== en) && dicts[0][en].includes('收回') && dicts[1][en].includes('取り消'), 'the word is a sentence in English, Chinese and Japanese, and no sentence where the page was checked', { en, zh: dicts[0][en], ja: dicts[1][en] });
  }

  console.log('§7 A MESSAGE THE LOADED PART KEEPS, begun two pages above');
  {
    const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
    // lines 0-3 a talk, 4 a person's words, 5-7 part 1 with its call, 8-10 part 2 with its call, 11-13 part 3, a call that waits, part 4; the loaded part begins at line 11
    const K = `msg_held_${nS}`, C1 = `toolu_k1_${nS}`, C2 = `toolu_k2_${nS}`, C3 = `toolu_k3_${nS}`;
    const recs = [...older(2, 'kept'), typed('lower the boat'), said(K, 'Part 1.'), call(K, C1, 'Bash', { command: 'lower fore' }), result(C1, 'lowered'), said(K, 'Part 2.'), call(K, C2, 'Bash', { command: 'lower aft' }), result(C2, 'lowered'), said(K, 'Part 3.'), call(K, C3, 'Bash', { command: 'cast off' }), said(K, 'Part 4.')];
    const begun = (x = {}) => { const w = world(recs, { from: 11 }); Object.assign(w.session._residentStart, { runCut: `m:${K}`, held: true, ...x }); for (const r of recs.slice(11)) feed(w, r); return w; };
    const w = begun(), list = w.mm.messages, own = new Set(list.map((m) => m.id)), wordsOf = (cards) => cards.filter((m) => m.role === 'assistant').map((m) => m.content[0].text), FOUR = J(['Part 1.', 'Part 2.', 'Part 3.', 'Part 4.']);
    ok(own.has(`${w.sid}:m:${K}`) && own.has(`${w.sid}:m:${K}.1`) && J(wordsOf(list)) === J(['Part 3.', 'Part 4.']), 'a premise: the list numbers the message from the part it begins at', [...own]);
    /** the older pages of three lines, from the loaded part up, each laid as the window lays it: by the old slab, this list's own road, and by the range's cards */
    const climb = async (on, door, w1 = w) => { let cards = w1.mm.messages.slice(), n = 0; for (let end = 11; end > 0 && n < 12; n++) { const r = await ask(w1, { endLine: String(end), count: '3' }, { on, ...(door ? { door } : {}) }); if (!Array.isArray(r.messages)) return { n, refused: r }; cards = [...HC.slabCardsToDraw(r.messages, new Set(cards.map((m) => m.id))), ...cards]; end = r.fromLine < end ? r.fromLine : 0; } return { n, words: wordsOf(cards.filter((m) => m.id.includes(K))), twice: cards.length - new Set(cards.map((m) => m.id)).size }; };
    const slab = await climb(false), range = await climb(true);
    const BYNAME = ['if (c && Number.isFinite(from) && Number.isFinite(c.srcLine) && c.srcLine < from) {', 'if (false) {'];   // …and its place not told by its line either (§8)
    const only = (tag, lines) => copyOf(tag, { route: [['const cutKey = toLine > gap.tailStartLine ? null :', 'const cutKey = toLine !== gap.tailStartLine ? null :']], lines });
    const FIRST = only('first-page-alone', [BYNAME]), slab1 = await climb(false, FIRST.door), range1 = await climb(true, FIRST.door);
    ok([slab, range].every((x) => x.n > 1 && J(x.words) === FOUR && x.twice === 0), 'every page above it draws its parts under names the list does not hold, by the old slab and by the range\'s cards: each part stands once, in order', { slab, range });
    ok([slab1, range1].every((x) => x.n > 1 && x.words && !x.words.includes('Part 1.')), 'RED (its name told to the page right above alone): the next page mints the first part under the name the list\'s third part wears, and it is left out', { slab1, range1 });
    // THE TWO CURES COVER EACH OTHER WHERE THE STAMP SAYS A LINE: a part of another place is named by its line (§8) although its page was not told the message's name. A stamp
    // that says no line (its list holds cards from above it: `ahead`) leaves the older cure alone, and there it has its own red. By the old slab: a list that numbers the message from its own first part is one that was not seeded, and every page of it is that
    const TOLD = only('told-once', []), covered = [await climb(false, TOLD.door), await climb(true, TOLD.door)], bare = begun({ ahead: true }), alone = [await climb(false, undefined, bare)], aloneR = [await climb(false, TOLD.door, bare)];
    ok([...covered, ...alone].every((x) => x.n > 1 && J(x.words) === FOUR && x.twice === 0), 'told to the page right above alone, the parts still stand where the list\'s first line is known: by their lines; and where it is not known they stand by the name told to every page', { covered, alone });
    ok(aloneR.every((x) => x.n > 1 && x.words && !x.words.includes('Part 1.')), 'RED (no line known, the name told to the page right above alone): the first part is left out', aloneR);
  }
  {
    // …BEGUN IN THE FILE BEFORE THIS ONE (a conversation may go on in another file, its lines counted over both; today's harness that does so writes no message as
    // several records, so the store is a stand-in here): the look above a page's first line reads the line in the file it lies in
    const store = require(path.join(REPO, 'src/harnesses')).harnessOf('claude').store, TREL = 'src/transcript-service.js', K = `msg_over_${nS}`, C = `toolu_over_${nS}`, sid = sess(), was = CX.transcriptWorkerCall, had = Object.fromEntries(['earlierFiles', 'wentBack', 'knownFiles'].map((k) => [k, Object.getOwnPropertyDescriptor(store, k)]));
    const before = [typed('haul the net'), said(K, 'Part 1.'), call(K, C, 'Bash', { command: 'haul' }), result(C, 'hauled')], present = [said(K, 'Part 2.'), typed('and the crab pots'), said(`msg_pots_${nS}`, 'The pots too.')];
    const fps = [before, present].map((recs, k) => { const w = { fp: SS.transcriptPathOf(k ? sid : sess(), CWD) }; write(w, recs); return w.fp; });
    const down = async (T) => { const g = await T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => reader(x), hosts: null }).gapSlabAt({ backend: 'claude', sessionId: sid, cwd: CWD }, fps[1], 4, 7, { snapEnd: true, totalLines: 7 }); return [g.fromLine, ...g.messages.map((m) => m.content[0].text)]; };
    let over, overR;
    try {
      Object.assign(store, { earlierFiles: async () => null, wentBack: () => true, knownFiles: () => [] });
      CX.transcriptWorkerCall = async (op, ...x) => (op === 'earlierFiles' ? { files: [{ fp: fps[0] }], before: null } : was(op, ...x));
      over = await down(require(path.join(REPO, TREL)));
      overR = await down(MUT.load(TREL, anchored(read(TREL), 'parts = (await linesOf(ref, fp, from, line)).filter(', 'parts = (await readJsonlLineRangeAsync(fp, from, line)).filter(', 'the look above in this file alone'), 'above-in-one-file'));
    } finally { CX.transcriptWorkerCall = was; for (const [k, d] of Object.entries(had)) if (d) Object.defineProperty(store, k, d); else delete store[k]; }
    ok(J(over) === J([5, 'and the crab pots', 'The pots too.']) && J(overR) === J([4, 'Part 2.', 'and the crab pots', 'The pots too.']), 'a page that begins with the rest of a message begun in the file before leaves that part to the page above; RED (the look reads this file\'s own lines): the part is drawn here as the message\'s first', { over, overR });
  }
  // (which lines of a file are a second place is not told here, as for who has none: a paired machine's file, another harness's, a hub that has not looked yet; the pages where it is told: scripts/test-read-once-pages.mjs)
  console.log('§8 TWO PLACES OF THE FILE ARE TWO CARDS: a stretch written a second time, a record that comes back with other words');
  {
    const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
    // what a program started again on its conversation writes: a stretch of its earlier records once more, record ids, message ids and calls' ids as they were
    const stretch = (w) => { const M = `msg_${w}_${nS}`, C = `toolu_${w}_${nS}`;
      return [typed(`${w}: raise the lamp`), said(`${M}a`, `${w}: raising.`), call(`${M}a`, C, 'Bash', { command: `${w} winch` }), result(C, 'raised'), said(`${M}a`, `${w}: it hangs.`), typed(`${w}: and the bell`), said(`${M}b`, `${w}: ringing.`), call(`${M}b`, `${C}b`, 'Bash', { command: `${w} rope` }), result(`${C}b`, 'rung'), said(`${M}b`, `${w}: it rang.`)]; };
    const again = (recs) => recs.map((x) => JSON.parse(J(x))), near = (w, n) => older(n, `near-${w}${nS}`);
    const S1 = stretch('whole'), S2 = stretch('cut'), S3 = stretch('back');
    // the line each file's second place begins at, and the lines a loaded part may begin at: there, at a turn inside it, behind it
    const FILES = [
      ['a stretch copied whole', [...near('a', 1), ...S1, ...near('b', 1), ...again(S1), ...near('c', 1)], 14, [14, 19, 24]],
      ['a copy that ends inside a message', [...near('d', 1), ...S2, ...near('e', 1), ...again(S2.slice(0, 9)), ...near('f', 1)], 14, [14, 19, 23]],
      ['a record come back under its message with other words', [...near('g', 1), ...S3, ...near('h', 1), typed('back: what was that?'), said(S3[6].message.id, 'back: ringing, said again.'), ...near('i', 1)], 15, [15, 16]],
    ];
    /** what stands in the file at each line that draws a card, in a person's words: a call by its command */
    const wordsAt = (recs) => recs.flatMap((x, line) => { const b = x.message.content; return typeof b === 'string' ? [`${line} ${b}`] : b[0].type === 'text' ? [`${line} ${b[0].text}`] : b[0].type === 'tool_use' ? [`${line} ${b[0].input.command}`] : []; });
    const wordOf = (m) => { const b = m.content[0]; return m.role === 'tool' ? b.input.command : b.text; };
    /** the older pages of `count` lines from the loaded part up, each laid as the window lays it: by the names it holds and the lines it knows (`lined`) */
    const climb = async (w, from, count, on, { door, lined = true } = {}) => {
      let cards = w.mm.messages.map((m) => ({ m })), n = 0; const pages = [];
      for (let end = from; end > 0 && n < 40; n++) {
        const r = await ask(w, { endLine: String(end), count: String(count) }, { on, ...(door ? { door } : {}) });
        if (!Array.isArray(r.messages)) return { n, refused: r };
        const held = new Map(), lines = new Map();
        for (const c of cards) { HC.holdNames(held, c.m); if (c.gap && Number.isFinite(c.m.srcLine)) lines.set(c.m.id, c.m.srcLine); }
        cards = [...HC.slabCardsToDraw(r.messages, held, lined ? { lines } : {}).map((m) => ({ m, gap: true })), ...cards];
        pages.push([r.fromLine, end]);
        end = r.fromLine < end ? r.fromLine : 0;
      }
      return { n, cards, pages };
    };
    const seen = (x) => (x.cards || []).map((c) => (c.gap ? `${c.m.srcLine} ` : '') + wordOf(c.m));
    const wanted = (recs, from) => wordsAt(recs).map((t) => (Number(t.split(' ')[0]) < from ? t : t.slice(t.indexOf(' ') + 1)));
    /** a call is drawn ONCE, at its first place, where one converter reads both: the range's cards above the loaded part (one numbering for the whole file), a page of
     *  the old slab that holds both; its second place shows none there, a limit */
    const once = (recs, words, spans) => {
      const out = new Set();
      for (const [a, b] of spans) { const met = new Set(); recs.slice(a, b).forEach((x, i) => { const c = x.message.content[0]; if (!c || c.type !== 'tool_use') return; if (met.has(c.id)) out.add(`${a + i} ${c.input.command}`); met.add(c.id); }); }
      return words.filter((t) => !out.has(t));
    };
    const NAME = copyOf('by-the-name', { lines: [['if (c && Number.isFinite(from) && Number.isFinite(c.srcLine) && c.srcLine < from) {', 'if (false) {']] });
    const NOLINE = copyOf('a-call-no-line', { lines: [['if (c && Number.isFinite(from) && Number.isFinite(c.srcLine) && c.srcLine < from) {', "if (c && c.role !== 'tool' && Number.isFinite(from) && Number.isFinite(c.srcLine) && c.srcLine < from) {"]] });
    const bad = [], tally = { n: 0, name: 0, noLine: 0, blind: 0 }, worlds = [];
    for (const [what, recs, second, froms] of FILES) for (const from of froms) {
      const w = world(recs, { from }); worlds.push([what, recs, second, from, w]);
      for (const x of recs.slice(from)) feed(w, x);
      const want = wanted(recs, from);
      for (const on of [false, true]) for (const count of [3, 7, 60]) {
        const x = await climb(w, from, count, on), good = once(recs, want, on ? [[0, from]] : x.pages || []), got = seen(x), ids = (x.cards || []).map((c) => c.m.id);
        tally.n++;
        if (J(got) !== J(good) || new Set(ids).size !== ids.length) bad.push([what, from, on ? 'the range\'s cards' : 'old slab', count, x.refused || { not: good.filter((t) => !got.includes(t)), more: got.filter((t) => !good.includes(t)), twice: ids.length - new Set(ids).size }]);
        // RED copies, at one size: the hub that names by the name alone, one that knows no line of a call, and a page that reads the names alone
        if (count !== 7) continue;
        const short = (y) => good.some((t) => !seen(y).includes(t));
        if (short(await climb(w, from, count, on, { door: NAME.door }))) tally.name++;
        if (short(await climb(w, from, count, on, { door: NOLINE.door }))) tally.noLine++;
        if (short(await climb(w, from, count, on, { lined: false }))) tally.blind++;
      }
    }
    ok(bad.length === 0, `three files, the loaded part begun at the second place, inside it and behind it, pages of three sizes, two roads (${tally.n} climbs): every record that draws a card stands once at each place it has, in the file's order, no name twice`, bad.slice(0, 3));
    ok(tally.name >= 6 && tally.noLine >= 4 && tally.blind >= 2, `RED (the hub names by the name alone): the first place is short in ${tally.name} climbs; RED (a call's card with no line): in ${tally.noLine}; RED (the page reads the names alone, both places above the loaded part): in ${tally.blind}`, tally);
    // A SEARCH FINDS BOTH, each hit by the name and the line of the card that stands there, the loaded part's own by its place in the list
    const [, recsA, secondA, fromA, wA] = worlds.find((x) => x[0] === 'a stretch copied whole' && x[3] === 14), hitsOf = async (w, q, door) => { const r = await ask(w, { search: q, page: '1', asker: `a${++nS}`, ...(w.rs ? { rs: w.rs } : {}) }, door ? { door } : {}); return { from: r.windowFrom ?? null, hits: (r.hits || []).map((h) => ({ id: h.id, line: h.line, held: Number.isFinite(h.index) })) }; };
    const up = (await climb(wA, fromA, 7, false)).cards.filter((c) => c.gap), text = 'whole: ringing', at1 = recsA.findIndex((x) => x.message.content[0].text === 'whole: ringing.'), at2 = at1 + secondA - 2;
    const both = await hitsOf(wA, text), cardAt = (line) => up.find((c) => c.m.srcLine === line);
    ok(both.hits.length === 2 && both.hits[0].line === at2 && both.hits[0].held && both.hits[1].line === at1 && !both.hits[1].held && both.hits[1].id === cardAt(at1).m.id && both.hits[0].id !== both.hits[1].id && both.from === null,
      `a search finds the words at both places: the loaded part's by its place in the list, the first one's under the name its card wears on the page (${both.hits.map((h) => h.line).join(', ')})`, { both, card: cardAt(at1) && cardAt(at1).m.id });
    const ONEHIT = copyOf('hits-by-the-name', { route: [['HELD.hitsApart(listOf(), page, { from: listFrom() }); ', '']] }), one = await hitsOf(wA, text, ONEHIT.door);
    ok(one.hits.length === 2 && one.hits[0].id === one.hits[1].id, 'RED (the hits not named by their place): two hits of one name, and a press on the older one lands on the loaded part\'s card', one);
    // A VIEW OF A CONVERSATION: its list is not the hub's to name by, so the answer says the line it begins at, and the page judges its cards by it
    // (the window's own list, read from its own first byte: the mark its bar hands names it, 主开发 r16307)
    const NOFROM = copyOf('a-view-not-asked-its-line', { route: [service('a-view-not-asked-its-line', "const begins = typeof listFrom === 'function' ? listFrom() : gap && gap.ceiling === 'stamp' ? lo : null,", 'const begins = null,')] });
    const vid = `view-${sess()}`, stampA = { ...wA.session._residentStart }, listA = await require(path.join(REPO, 'src/transcript-service.js')).ownListOf({ id: vid, conv: wA.conv, cwd: CWD, stamp: stampA });
    const rs = SS.noteViewStamp(vid, wA.conv, stampA, listA), V = { ...wA, sid: vid, rs }; let view = null, viewR = null; LIVE.delete(wA.sid);
    try { view = await hitsOf(V, text); viewR = await hitsOf(V, text, NOFROM.door); } finally { LIVE.set(wA.sid, wA.session); }
    ok(view.from === fromA && J(view.hits.map((h) => [h.line, h.held])) === J([[at2, true], [at1, false]]), `a view's search says the line its loaded part begins at (${view.from}), and its older hit names no place in the list`, view);
    ok(J(viewR.hits.map((h) => [h.line, h.held])) === J([[at2, true], [at1, true]]), 'RED (the line not asked): the older hit goes out as the loaded part\'s card', viewR);
    // THE LIST HOLDS BOTH PLACES ITSELF (a conversation loaded whole, its cards without a line): it numbers the second one itself, while the search names each hit by its own record
    const hitsIn = async (w, q, door, x = {}) => { const r = await ask(w, { search: q, page: '1', asker: `a${++nS}`, ...x }, door ? { door } : {}); return (r.hits || []).map((h) => [h.line, h.index ?? null, h.id === (w.mm.messages[h.index] || {}).id]); };
    const loaded = (recs) => { const w = world(recs, { from: 2 }); w.mm.convertHistory(recs.slice(2)); return w; }, placesOf = (w, t) => w.mm.messages.flatMap((m, i) => (String(wordOf(m)).includes(t) ? [i] : []));
    const SAME = loaded(recsA), recsC = FILES[2][1], OTHERW = loaded(recsC), back1 = recsC.findIndex((x) => x.message.content[0].text === 'back: ringing.'), back2 = recsC.findIndex((x) => x.message.content[0].text === 'back: ringing, said again.');
    const [s1, s2] = placesOf(SAME, text), [o1, o2] = placesOf(OTHERW, 'back: ringing'), inA = await hitsIn(SAME, text), inC = await hitsIn(OTHERW, 'back: ringing'), inC2 = await hitsIn(OTHERW, 'said again');
    ok(s1 < s2 && o1 < o2 && J(inA) === J([[at2, s2, true], [at1, s1, true]]) && J(inC) === J([[back2, o2, true], [back1, o1, true]]) && J(inC2) === J([[back2, o2, true]]), 'a list that holds both places: each hit goes out as the card of its own place, by its place in the list, whether the words are the same or not, and where only the second has them', { inA, inC, inC2, want: [s1, s2, o1, o2] });
    const JOIN = copyOf('join-by-the-name', { route: [service('join-by-the-name', 'cardsFor(p, hits).forEach((i, x) => {', 'hits.map((h) => at.get(cardKeyOf(h.id))).forEach((i, x) => {')] });
    const nameA = await hitsIn(SAME, text, JOIN.door), nameC = await hitsIn(OTHERW, 'said again', JOIN.door);
    ok(J(nameA).includes(J([at2, s1, true])) && J(nameC).includes(J([back2, o1, true])), 'RED (by the name alone): the second place\'s hit goes out as the first one\'s card, and words of the second alone as a card that does not hold them', { nameA, nameC });
    // …AND ON A FIRST PAGE THAT ENDS BETWEEN THE TWO PLACES: its one hit is the second place's; the first one's card is the list's own word on that page, at no line of the second
    // (made of a whole one: its hits, the lines it covered and what is left to ask, cut at the newest hit's line)
    const cutPage = async (w, q, door, more) => { const real = CX.transcriptSearchAsync; CX.transcriptSearchAsync = async (...x) => { const r = await real(...x), l = r.hits[0].line; return { ...r, hits: r.hits.slice(0, 1), covered: [l, r.covered[1]], more: true, before: l }; }; try { return await hitsIn(w, q, door, more); } finally { CX.transcriptSearchAsync = real; } };
    const FIRSTOF = copyOf('the-first-of-its-record', { route: [service('the-first-of-its-record', 'theirs = first ? held.filter(', 'theirs = false ? held.filter(')] }), part = await cutPage(SAME, text), partR = await cutPage(SAME, text, FIRSTOF.door);
    ok(J(part) === J([[at2, s2, true], [2, s1, true]]) && J(partR) === J([[at2, s2, true], [at2, s1, true]]), 'a first page that ends between the two places: its hit goes out as the second place\'s card; RED (the first card of the record that holds the words): the first place\'s card goes out with the second one\'s line', { part, partR });
    // …AND WHERE THE CARDS KNOW THEIR LINES (a turn's end placed them) a later page that ends between the two is told by them
    const LINED = loaded(recsA); LINED.mm.messages[s1].srcLine = at1; LINED.mm.messages[s2].srcLine = at2;
    const UNLINED = copyOf('the-lines-not-asked', { route: [service('the-lines-not-asked', 'if (once(byLine)) return byLine;', '')] }), NEXT = { before: String(at2 + 1) }, byLine = await cutPage(LINED, text, undefined, NEXT), byLineR = await cutPage(LINED, text, UNLINED.door, NEXT);
    ok(J(byLine) === J([[at2, s2, true]]) && J(byLineR) === J([[at2, s1, true]]), 'a later page that ends between the two places of a list whose cards know their lines: its hit is the card of its line; RED (the lines not asked): the first place\'s card, at the second one\'s line', { byLine, byLineR });
    // …AND A CALL WRITTEN TWICE, WHICH SUCH A LIST DRAWS ONCE, at its first place: both hits are that card's, and a peer's card right behind it stands at its line
    const CALLED = loaded(recsA), held = CALLED.mm.messages, callAt = held.findIndex((m) => m.role === 'tool' && m.content[0].input.command === 'whole winch'), peer = CALLED.mm.injectPeerCard({ fromName: 'a peer', text: 'is it raised?', kind: 'peer' });
    held.splice(held.indexOf(peer), 1); held.splice(callAt + 1, 0, peer);
    const NEWEST = copyOf('the-newest-line', { route: [service('the-newest-line', 'if (k && (begins !== null || !lineOf.has(k)))', 'if (k && !lineOf.has(k))')] }), once1 = await hitsIn(CALLED, 'raised'), once2 = await hitsIn(CALLED, 'raised', NEWEST.door);   // stale-pins: kept — the red copy's own text
    ok(callAt === 2 && J(once1) === J([[16, 2, true], [4, 3, true], [4, 2, true]]) && J(once2) === J([[16, 3, true], [16, 2, true], [4, 2, true]]), 'a call written twice stands once, at its first place: what stands behind it is found at that line; RED (the newest hit\'s line): beside the second place', { once1, once2 });
    // A LIST THAT HOLDS CARDS FROM ABOVE ITS OWN STAMP (the output kept beside the file reached further up: session-store.js `ahead`): its names are the cards', whatever the line
    const talkOf = (w) => older(8, `${w}${nS}`), upTo = (x, n) => seen(x).filter((t) => /^\d+ /.test(t) && Number(t.split(' ')[0]) >= n).length;
    const recsH = talkOf('ring'), H = world(recsH, { from: 10 }); H.mm.convertHistory(recsH.slice(6)); H.session._residentStart.ahead = true;
    const HEAD = copyOf('ahead-unread', { route: [['return st && !st.ahead && st.byte', 'return st && st.byte']] }), h1 = await climb(H, 10, 7, false), h2 = await climb(H, 10, 7, false, { door: HEAD.door });
    ok(J(seen(h1)) === J(wanted(recsH, 6)) && upTo(h2, 6) === 4, 'a list that holds four cards from above its stamp: the older pages leave them to it, each stands once; RED (that word not read): all four are drawn a second time', { h1: seen(h1), again: upTo(h2, 6) });
    // THE LIST IS LOADED ANEW WHILE A PAGE IS READ: what it holds, and the line it begins at, are judged when the page goes out
    const recsN = talkOf('anew'), meanwhile = async (door) => {
      const w = world(recsN, { from: 10 }), next = createMessageManager('claude', w.sid, { threadId: w.conv }); w.mm.convertHistory(recsN.slice(10)); next.convertHistory(recsN.slice(4));
      const r = await reading((q, go) => { if (q.kind === 'cutsIn') { w.session._normalizer = next; w.session._residentStart = { ...w.session._residentStart, byte: bytesTo(recsN, 4) }; } return go(); }, () => ask(w, { endLine: '10', count: '7' }, { on: false, ...(door ? { door } : {}) }));   // seven lines, six cards: the first line may go on a message from above it, the next page's
      return [(r.messages || []).length, (r.messages || []).filter((m) => String(m.id).includes('@L')).length];
    };
    const FIXED = copyOf('line-at-the-ask', { route: [['return st && !st.ahead && st.byte >= seam.stamp.byte && String(st.ino) === String(seam.stamp.ino) ? gap.tailStartLine : null; };', 'return gap && gap.ceiling === \'stamp\' ? gap.tailStartLine : null; };']] }), m1 = await meanwhile(), m2 = await meanwhile(FIXED.door);
    ok(J(m1) === J([6, 0]) && J(m2) === J([6, 6]), 'the list loaded anew from further up while a page is read: the page\'s cards keep the names that list knows them by; RED (the line it began at when the page was asked): all six go out under other names, and are drawn beside it', { m1, m2 });
    // …AND WHILE A PAGE IS READ THE LIST LETS GO OF ITS OLDEST CARDS (its floor goes up; 主开发 r18016 (5)): the page's lines lie above it all the same, so a record that stands again farther down in the list stays the page's own
    const cutMeanwhile = async (door) => {
      const w = world(recsA, { from: 10 }), next = createMessageManager('claude', w.sid, { threadId: w.conv }); w.mm.convertHistory(recsA.slice(10)); next.convertHistory(recsA.slice(fromA));
      const r = await reading((q, go) => { if (q.kind === 'cutsIn') { w.session._normalizer = next; w.session._residentStart = { ...w.session._residentStart, byte: bytesTo(recsA, fromA) }; } return go(); }, () => ask(w, { endLine: '10', count: '7' }, { on: false, ...(door ? { door } : {}) }));
      return (r.messages || []).map((m) => [m.srcLine, m.inList === true]);
    };
    const VERY = copyOf('the-very-byte', { route: [['st.byte >= seam.stamp.byte &&', 'st.byte === seam.stamp.byte &&']] }), k1 = await cutMeanwhile(), k2 = await cutMeanwhile(VERY.door), at = (k) => k.find(([l]) => l === at1);   // stale-pins: kept — the red copy's own text
    ok(k1.length > 1 && k1.length === k2.length && J(at(k1)) === J([at1, false]) && J(at(k2)) === J([at1, true]), 'the list lets go of its oldest cards while a page is read: a record of the page that stands again in what the list still holds goes out as the page\'s own; RED (the list known only while it begins where it did): it goes out as the list\'s card, and is left out of the page', { k1, k2 });
  }
  console.log('§9 A DOCUMENT\'S PAGE PICTURES, a page or the loaded part begun between two of its records');
  {
    const PASS = require(path.join(REPO, 'src/history-pass.js'));
    const picture = (k) => ({ type: 'user', uuid: uid(), timestamp: at(), isMeta: true, message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: `page-${k}` } }] } });
    // a document read for each question: one to three records of pictures behind the call's answer; at each fourth two documents at once, the second one's answer between the pictures
    const recs = [], turns = []; let p = 0;
    for (let i = 0; i < 24; i++) {
      const m = `msg_doc${i}`, C = `toolu_doc${i}`, two = i % 4 === 3, read1 = (id, f) => call(m, id, 'Read', { file_path: `/tmp/harbour/${f}.pdf` }), t = { a: recs.length, first: p };
      recs.push(typed(`read sheet ${i}`), read1(C, i), ...(two ? [read1(`${C}b`, `${i}-b`)] : []), result(C, 'read')); t.from = recs.length;
      recs.push(picture(p++), ...(two ? [result(`${C}b`, 'read'), picture(p++)] : Array.from({ length: i % 4 }, () => picture(p++)))); t.to = recs.length;
      recs.push(said(`${m}z`, `sheet ${i} is read.`)); turns.push({ ...t, b: recs.length, last: p });
    }
    const names = (from, to) => Array.from({ length: to - from }, (_, k) => `page-${from + k}`), shown = (cards) => cards.filter((m) => m.imageAttachment).flatMap((m) => m.content.map((b) => b.data));
    let byte = 0; const entries = recs.map((r, line) => { const l = J(r), e = { line, start: byte, rec: JSON.parse(l) }; byte += Buffer.byteLength(l) + 1; return e; }), entryAt = (k) => entries[k] || null;
    const residentOf = (from, to) => { const mm = createMessageManager('claude', 'gap'); mm.recordsFromStart = false; mm.convertHistory(recs.slice(from, to).map((r) => JSON.parse(J(r)))); return shown(mm.messages); };
    /** each turn cut at each line from its first picture to its last → how often its pictures are not shown each once, in their order: two pages that meet there; a page and the
     *  loaded part, which knows nothing above its first line; a page, the next one, and the loaded part begun one line further down */
    const missed = (P) => {
      const pass = P.createPass({ backend: 'claude', prefix: 'gap', every: 512, window: 16 }).feed(entries).finish(), page = (a, b, o) => shown(P.rangeAt(pass, entryAt, a, b, o).messages), out = { cuts: 0, pages: 0, seam: 0, between: 0 };
      for (const t of turns) for (let e = t.from; e < t.to; e++) {
        const want = J(names(t.first, t.last)); out.cuts++;
        if (J([...page(t.a, e), ...page(e, t.b)]) !== want) out.pages++;
        if (J([...page(t.a, e, { ceil: e }), ...residentOf(e, t.b)]) !== want) out.seam++;
        if (e + 1 < t.to) { const o = { ceil: e + 1 }; if (J([...page(t.a, e, o), ...page(e, e + 1, o), ...residentOf(e + 1, t.b)]) !== want) out.between++; }
      }
      return out;
    };
    const HP = read('src/history-pass.js'), red = (tag, from, to) => missed(MUT.load('src/history-pass.js', anchored(HP, from, to, tag), tag)), good = missed(PASS);
    ok(good.cuts === 54 && good.pages + good.seam + good.between === 0, `${turns.length} turns cut at each of ${good.cuts} lines among their pictures: each picture is shown once, in its order, where two pages meet, where a page meets the loaded part, and with a page between`, good);
    const none = red('no-later-pictures', '.filter((l) => l >= k).filter(ours(m));', '.filter((l) => l >= k && m.imageAttachment !== true).filter(ours(m));'), all = red('past-the-ceiling', '.filter((l) => l >= k).filter(ours(m));', '.filter((l) => l >= k && (ours(m)(l) || m.imageAttachment === true));'), whole = red('the-pass-s-copy', '  for (const m of minted) if (!folded(m).every(ours(m)) || (edge !== null && m.imageAttachment === true && folded(m).length >= FOLD_LINES_MAX)) atSeam.add(m.id);', '');
    ok(none.pages > 10 && none.between > 0, 'RED (as it was: the page above does not take the later pictures): they are on neither page', none);
    ok(all.seam > 10 && whole.seam > 0, 'RED (taken past the line the loaded part begins at; the whole file\'s copy of the card handed out there): they stand on the page and in the loaded part', { all, whole });
    // …and by the route, the loaded part begun at a picture, small pages up to the file's first line, both roads
    const climbed = async (from, count, on) => {
      const w = world(recs, { from }), roads = new Set(); w.mm.convertHistory(recs.slice(from).map((r) => JSON.parse(J(r)))); let pics = shown(w.mm.messages);
      for (let end = from, i = 0; end > 0 && i < 60; i++) { const r = await ask(w, { endLine: String(end), count: String(count) }, { on }); if (!Array.isArray(r.messages)) return { refused: r }; roads.add(r.cards || 'slab'); pics = [...shown(r.messages), ...pics]; end = r.fromLine < end ? r.fromLine : 0; }
      return { pics, roads: [...roads].join() };
    };
    const walks = {}; for (const [i, count] of [[6, 2], [6, 3], [23, 9]]) for (const on of [true, false]) { const x = await climbed(turns[i].from + 1, count, on); walks[`${i}, ${count} lines, ${on ? 'the range' : 'old slab'}`] = [x.roads || x.refused, J(x.pics) === J(names(0, p))]; }
    ok(Object.entries(walks).every(([k, [road, whole2]]) => whole2 && road === (k.endsWith('the range') ? 'range' : 'lane')), 'read by the route in pages of two, three and nine lines, on both roads: every picture of the file, once, in its order', walks);
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
finally { try { pool.close(); } catch { } }
report();
