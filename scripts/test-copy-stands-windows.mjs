#!/usr/bin/env node
// ROW B-1309, STEP A: THE WINDOWS THAT ARE OPEN WHEN A COPY BEGINS TO STAND STILL, and when it is the file's again. Every window drawn from that copy is told,
// whichever window's look found it; its own quiet ask is answered without a read of the history; a live conversation keeps what only it holds; and the hub's
// note itself: whose a copy is no more, and which of two words is the newer. Then, of another file that lands over the copy (step A3): a live conversation of
// several files, the look beside an ask at a window's end, a landing over ssh, one that a first load meets, one behind a history let go for room, and the
// hub's clock. What such a window shows is scripts/test-copy-stands.mjs.
// No CLI, no machine, no network: scripts/lib/copy-stands-world.mjs.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CHECKOUT, HOME, REPO, SRC, COPIES, read, copyOf, HOSTS, STORE, SERVICE, SOCKET, RELEASE, CWD, farCodex, put, newId, turns, claude, machine, readersOf, server, routes, drawn, run, start } from './lib/copy-stands-world.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.log('✗ src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }   // the page's own modules (⑤, ⑥)
const hub = start();

console.log('— ④ the windows that are open: told when the copy begins to stand still, and when it is the file\'s again');
{
  const scene = async (WSH, SS = hub.SS) => {
    const conv = newId(), other = newId(), m = machine(hub), srv = server({ ...hub, WSH, SS }, m), [p1, p2, p3] = [srv.page(), srv.page(), srv.page()], twin = { host: m.also = m.id + 'b' };
    m.hm._state.hosts.push({ id: m.also, name: 'Q', transport: 'dial' });
    claude(conv, turns(conv, 1, 2)); claude(other, turns(other, 1, 2));
    // 'a' twice: two windows of one id, one of them closed. 'e' and 'g': the other machine's window, which holds no copy of its own
    await p1.open('a', conv); await p1.open('a', conv); await p1.close('a'); await p2.open('b', conv); await p2.open('c', other); await p1.open('e', conv, twin);
    claude(conv, turns(conv, 7, 12)); m.cap = 1000;
    const f = await p3.open('f', conv), begins = [p1, p2, p3].map((p) => p.moved()).join('/'), far = await p3.open('g', conv, twin), asks = (await p3.ask('g', conv, true, twin)).type;
    const reads = srv.reads, still = await p1.ask('a', conv, true), changed = await p1.ask('a', conv, false), read1 = srv.reads - reads;
    m.cap = null; const lands = await p1.ask('a', conv, true), ends = [p1, p2, p3].map((p) => p.moved()).join('/');
    return { f: drawn(f.messages), far: `${drawn(far.messages)} ${far.copyStands === true} ${asks}`, begins, still: `${still.type} ${still.historyNotLoaded}`, changed: changed.type, reads: read1, lands: lands.type, ends };
  };
  const g = await scene(hub.WSH);
  ok(g.f === `${run(1, 2)} |large` && g.begins === 'a e@the other/b/', 'another window\'s look finds it: every open window drawn from that copy is told, one that shares its id with a closed one and one of a machine that holds no copy among them; never the one that looked, nor one of another conversation', g);
  ok(g.far === `${run(1, 2)} |large true history-not-loaded`, `that other machine's window, opened now, is drawn from the same copy, with its line, and its quiet ask is answered «still so»: ${g.far}`, g);
  ok(g.still === 'history-not-loaded copy-stands' && g.changed === 'history-ready' && g.reads === 0 && g.lands === 'history-ready' && g.ends === 'a a e@the other e@the other/b b/f g@the other', `the window's own quiet ask: «still so» or «ready», with no read of the history for it (${g.reads}); the look that lands the file answers «ready» and tells every open window`, g);
  const deaf = await scene(copyOf(SOCKET, "ws.send(JSON.stringify({ type: 'history-copy-moved', sessionId: v.sid, host: v.host, stands: STANDS.conversation(v.host, v.backend, v.id) }));", '', 'nobody told'));
  ok(deaf.begins === '//' && deaf.ends === '//' && deaf.lands === g.lands, 'RED (nobody told): the windows keep a line that is true no more, or none where one is due', deaf);
  const own = await scene(hub.WSH, copyOf(STORE, "    STANDS.readBy(fp, { host: session.host, backend: session.backend, id: historySessionId }, { only: true });\n", '', 'read from it, unsaid'));
  ok(own.begins === 'a/b/' && own.far === `${run(1, 2)} |large true history-ready`, `RED (which copy a window was drawn from not kept): the other machine's window is told nothing, and its own ask answers «ready» for ever: ${own.far}`, own);
  const drops = await scene(copyOf(SOCKET, 'dropLateCards(ws, data.sessionId); break; } // B-360d', 'dropLateCards(ws, data.sessionId); { const m = _copyViews.get(ws); if (m) for (const at of [...m.keys()]) if (at.startsWith(`${data.sessionId}\n`)) m.delete(at); } break; } // B-360d', 'let go by its id'));
  ok(drops.begins === 'e@the other/b/', 'RED (let go by its id at a close): the window that is still open under that id is told nothing', drops);
  const reading = await scene(copyOf(SOCKET, "if (typeof data.copyStands === 'boolean') {", 'if (false) {', 'asked as any window'));
  ok(reading.still.startsWith('history-ready') && reading.reads === 2, `RED (asked as a window that waits): the whole history read at each ask (${reading.reads}), and «ready» each time: the window drawn again for nothing`, reading);

  // what changes while an answer is on its way is told behind it: told before, the page has no window yet, or takes the answer for the newer word
  const again = (c, m) => hub.STANDS.note(path.join(COPIES, m.id, `${c}.jsonl`), { host: m.id, backend: 'claude', id: c }, null);   // «the file's again», as the look that lands it notes it
  const stood = async (WSH) => { const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m); claude(c, turns(c, 1, 2)); await m.look(c); claude(c, turns(c, 7, 12)); m.cap = 1000; await m.look(c); return { c, m, srv }; };
  const onItsWay = async (WSH) => { const { c, m, srv } = await stood(WSH), p = srv.page(); srv.during = () => again(c, m); const a = await p.open('h', c); return `${drawn(a.messages)}: ${p.order('h')}`; };
  const behind = await onItsWay(hub.WSH), before = await onItsWay(copyOf(SOCKET, 'v.changes++; if (!v.held) sayCopyMoved(ws, v);', 'sayCopyMoved(ws, v);', 'told at once'));
  ok(behind === `${run(1, 2)} |large: attached copy-moved` && before === `${run(1, 2)} |large: copy-moved attached`, `a copy that changes while a window's answer is being made: «${behind}»; RED (told at once): ${before}`, { behind, before });
  // whose look each is on that machine (row B-1bcc): the person's who opened the window, and who asks for its history again; the quiet ask of the window's own clock says that nobody pressed it (`byItself`): the hub's, for that machine's Hub automation list to judge
  const whose = async (WSH) => {
    const { c, m, srv } = await stood(WSH), p = srv.page(), by = [], look = m.hm.fetchTranscript; p.sock._actBy = 'human:0123456789ab';
    m.hm.fetchTranscript = (h, b, s, o) => { by.push(!o || !o.by ? 'the hub' : o.by === p.sock._actBy ? 'the person' : o.by); return look(h, b, s, o); };
    await p.open('w', c); await p.ask('w', c); await p.ask('w', c, true); await p.ask('w', c, false); return by.join(', ');
  };
  const acts = await whose(hub.WSH), clock = await whose(copyOf(SOCKET, "bsid, { by: pressedBy(ws, data), look }", 'bsid, { by: pressedBy(ws), look }', 'the clock in a person\'s name'));
  ok(acts === 'the person, the person, the hub, the hub' && clock === 'the person, the person, the person, the person', `whose look at that machine it is — opened, waiting for its history, and twice by the window's own clock: ${acts}; RED (the clock's in the person's name): ${clock}`, { acts, clock });
  // two answers of one window on their way at the change: each says so behind itself. One whose making began after it says nothing — each word is
  // one more ask of the page, so an answer that spoke for an older one's change would never let two that overlap come to an end
  const overlap = async (WSH) => {
    const { c, m, srv } = await stood(WSH), p = srv.page(), asks = [], until = async (is) => { for (let k = 0; k < 4000 && !is(); k++) await new Promise((r) => setTimeout(r, 2)); }, held = (n) => until(() => srv.gates.length >= n), went = () => p.frames.filter((f) => f.type === 'attached').length;
    srv.gates = [];
    asks.push(p.view('h', c), p.view('h', c)); await held(2); again(c, m);
    asks.push(p.view('h', c)); await held(3);
    for (let k = 0; k < 3; k++) { srv.gates[k](); await until(() => went() > k); }
    await Promise.all(asks);
    return p.order('h');
  };
  const ends = await overlap(hub.WSH), feeds = await overlap(copyOf(SOCKET, 'if (hold.v.changes > hold.since) sayCopyMoved(ws, hold.v);', 'if (hold.v.changes) sayCopyMoved(ws, hold.v);', 'said by every answer'));
  ok(ends === 'attached copy-moved attached copy-moved attached' && feeds === `${ends} copy-moved`, `two answers on their way at one change, a third begun after it: ${ends}; RED (every answer says it): ${feeds}`, { ends, feeds });
  // a page that went while its copy was fetched: its socket's end was heard before its window was noted
  const went = async (WSH) => { const { c, m, srv } = await stood(WSH), p = srv.page(), going = p.view('h', c); p.sock.readyState = 3; await going; p.sock.readyState = 1; again(c, m); return p.order('h'); };
  const late = await went(hub.WSH), noted = await went(copyOf(SOCKET, 'if (!ws || ws.readyState !== 1 || !sid || !id) return null;', 'if (!ws || !sid || !id) return null;', 'noted after its end'));
  ok(late === '' && noted === 'copy-moved', `a page that closed while its window's copy was fetched is not kept among those to tell (seen by opening its socket again); RED: ${noted}`, { late, noted });
  // the page's next socket: it says which windows it holds and what each has drawn. No answer, no look at the machine, no read. A window that
  // names no machine may be drawn from another machine's copy too: it says so as well
  const next = async (WSH) => {
    const { c, m, srv } = await stood(WSH), [p, q] = [srv.page(), srv.page()], first = await q.open('plain', c, { host: '' }), looks = m.looks, reads = srv.reads;
    if (first.copyStands !== true) return `not drawn from the copy: ${drawn(first.messages)}`;
    await p.here('same', c, true); await p.here('plain', c, true, { host: '' }); await p.here('other', c, false); await p.here('unknown', c, undefined);
    const said = p.frames.filter((f) => f.sessionId).map((f) => `${f.type} ${f.sessionId}`).join(), cost = `${m.looks - looks} ${srv.reads - reads}`;
    m.cap = null; await q.open('q', c);
    return `${said} · ${cost} · ${p.moved()}`;
  };
  const known = await next(hub.WSH), lost = await next(copyOf(SOCKET, 'if (data.here === true) {', 'if (false) {', 'asked as ever'));
  ok(known === 'history-copy-moved other · 0 0 · other other plain@ same', `on a new socket a window says what it has drawn: the one that has it otherwise is told, and both hear the next change: ${known}`, known);
  ok(lost !== known && !/ · 0 0 · /.test(lost), `RED (taken for a window that waits): ${lost}`, lost);
  const unnamed = await next(copyOf(SOCKET, "hold = data.viewOnly && typeof data.copyStands === 'boolean' ?", "hold = data.viewOnly && data.host && typeof data.copyStands === 'boolean' ?", 'of a named machine alone'));
  ok(unnamed === 'history-copy-moved other · 0 0 · other other same', `RED (heard of a window that names its machine alone): ${unnamed}`, unnamed);

  // a LIVE conversation of that machine is drawn from the same copy: with its line; the file lands ⇒ its history is let go, and its page attaches again
  const live = async (WSH) => {
    const { c, m, srv } = await stood(WSH), [p, q] = [srv.page(), srv.page()]; srv.live('sess-1', c);
    const a = await p.live('sess-1'); m.cap = null; await q.open('q', c);
    const told = p.order('sess-1'), b = await p.live('sess-1');
    return `${drawn(a.messages)} ${a.copyStands} · ${told} · ${drawn(b.messages)} ${b.copyStands}`;
  };
  const goes = await live(hub.WSH), stays = await live(copyOf(SOCKET, 'if (s && whose.has(STANDS.keyOf(s.host,', 'if (false && whose.has(STANDS.keyOf(s.host,', 'a live one not told'));
  ok(goes === `${run(1, 2)} |large true · attached let-go · ${run(7, 12)} false`, `a live conversation of it: ${goes}`, goes);
  ok(stays === `${run(1, 2)} |large true · attached · ${run(7, 12)} false`, `RED (not let go): its page keeps the line of a copy that is the file's again until it attaches: ${stays}`, stays);
  const liveOnItsWay = async (WSH) => { const { c, m, srv } = await stood(WSH), p = srv.page(); srv.live('sess-1', c); srv.during = () => again(c, m); const a = await p.live('sess-1'); await new Promise((r) => setTimeout(r, 5)); return `${drawn(a.messages)}: ${p.order('sess-1')}`; };
  const twice = await liveOnItsWay(hub.WSH), once = await liveOnItsWay(copyOf(SOCKET, '              copyMovedMeanwhile(session, data.sessionId, ws, !hidden && (!livePayload.historyNotLoaded || notLooked(livePayload.historyNotLoadedInfo)));\n', '', 'not said again'));
  ok(twice === `${run(1, 2)} |large: let-go attached let-go` && once === `${run(1, 2)} |large: let-go attached`, `…and where that happens while its answer is being made, it is said again behind the answer: ${twice}; RED: ${once}`, { twice, once });
  // two pages attach to it at once and the copy begins to stand still between their reads: it is drawn by the one that comes first, with its line, and the other, held up behind a read of
  // before, joins what is drawn and says nothing of it (the load line off: with it the second one waits for the first)
  const LINE = require(path.join(SRC, 'server', 'load-line.js')), together = async (WSH) => {
    LINE.setLoadLineBound(Infinity);
    try {
      const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()], waits = []; srv.held = () => new Promise((go) => { waits.push(go); }); claude(c, turns(c, 1, 2)); srv.live('sess-1', c);
      const first = p.live('sess-1'); for (let k = 0; k < 4000 && !waits.length; k++) await new Promise((r) => setTimeout(r, 2));
      claude(c, turns(c, 7, 12)); m.cap = 1000; const go = () => waits[0]?.(), late = setTimeout(go, 10000), b = await q.live('sess-1'); clearTimeout(late); go(); const a = await first;   // (`late`: a second page that waits for the first one is a red, not a hang)
      return `${drawn(b.messages)} ${b.copyStands} · ${drawn(a.messages)} ${a.copyStands} · ${p.order('sess-1')} · ${q.order('sess-1')}`;
    } finally { LINE.setLoadLineBound(); LINE.resetLoadLine(); }
  };
  const [joins, says] = [await together(hub.WSH), await together(copyOf(SOCKET, 'const draws = !session._historyLoaded && !settleSaid;', 'const draws = true;', 'the word of what was not drawn'))], WHOLE = `${run(1, 2)} |large true`;
  ok(joins === `${WHOLE} · ${WHOLE} · attached · attached` && /let-go/.test(says), `two pages attach at once, one of them with a read of before: what is drawn keeps its word: ${joins}; RED (each attach notes its own read): it is let go for nothing: ${says}`, { joins, says });
  // one whose copy only BEGINS to stand still keeps what it has: what ran since is in no copy
  const begins = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()]; claude(c, turns(c, 1, 2)); srv.live('sess-1', c);
    const a = await p.live('sess-1'); srv.runs('sess-1', 44); claude(c, turns(c, 7, 12)); m.cap = 1000; const b = await q.open('q', c), order = p.order('sess-1');
    return `${drawn(a.messages)} ${a.copyStands} · ${drawn(b.messages)} · ${order} · ${drawn((await p.live('sess-1')).messages)}`;
  };
  const keeps = await begins(hub.WSH), loses = await begins(copyOf(SOCKET, 'return stands ? old && typeof had', 'return stands ? typeof had', 'let go at the beginning'));
  ok(keeps === `${run(1, 2)} false · ${run(1, 2)} |large · attached · ${run(1, 2)} (44)` && loses === `${run(1, 2)} false · ${run(1, 2)} |large · attached let-go · ${run(1, 2)} |large`, `a live one whose copy begins to stand still is not drawn again, and what it said meanwhile stays: ${keeps}; RED: ${loses}`, { keeps, loses });
  // …nor one whose copy goes on standing under its other word (its file grew past the bound, or came under it), nor one of several files of which one landed
  const also = async (WSH, news) => {
    const { c, m, srv } = await stood(WSH), p = srv.page(); srv.live('sess-1', c); await p.live('sess-1'); srv.runs('sess-1', 44);
    news((name, word) => hub.STANDS.note(path.join(COPIES, m.id, `${name || c}.jsonl`), { host: m.id, backend: 'claude', id: c }, word)); const order = p.order('sess-1'); return `${order} · ${drawn((await p.live('sess-1')).messages)}`;
  };
  const [HELD, GONE] = [`attached · ${run(1, 2)} |large (44)`, `attached let-go · ${run(1, 2)} |large`];
  const other1 = (note) => { note(null, 'waits'); note(null, 'large'); }, oneLands = (note) => { note('another-part', 'waits'); note('another-part', null); };
  const stays2 = await also(hub.WSH, other1), goes2 = await also(copyOf(SOCKET, 'return stands ? old && typeof had', 'if (stands && had === true) return true; return stands ? old && typeof had', 'for its other word too'), other1);
  const stays3 = await also(hub.WSH, oneLands), goes3 = await also(copyOf(SOCKET, '(had === true || landedSince(s)) && !copyStandsNow(s);', '(had === true || landedSince(s));', 'for the first that lands'), oneLands);
  ok(stays2 === HELD && goes2 === GONE, `one whose copy goes on standing under its other word keeps what it has: ${stays2}; RED: ${goes2}`, { stays2, goes2 });
  ok(stays3 === HELD && goes3 === GONE, `…and one of whose files one landed while another stands still: ${stays3}; RED: ${goes3}`, { stays3, goes3 });
  // a conversation RESUMED on a page draws its history from the page's own ask, not from an attach: that answer says how the copy stood, its window
  // says it on to the hub, and the landing lets it go. `then`: what happens between that answer and the window's word
  const resumed = async (WSH, then = async () => { }) => {
    const { c, m, srv } = await stood(WSH), [p, q] = [srv.page(), srv.page()]; srv.live('sess-1', c);
    const svc = hub.TS.createTranscriptService({ activeSessions: srv.madeBy('sess-1', p), createSessionMessages: readersOf(hub), hosts: m.hm }), a = await svc.page({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, webuiId: 'sess-1', memo: {} });
    await then({ c, m, q }); await p.made('sess-1', a.copyStands === true); const said = p.order('sess-1');
    m.cap = null; await q.open('q', c); const b = await p.live('sess-1');
    return `${drawn(a.messages)} ${a.copyStands} · ${said} · ${p.order('sess-1')} · ${drawn(b.messages)} ${b.copyStands}${q.order('sess-1') ? ` · ${q.order('sess-1')}` : ''}`;
  };
  const LIVE_HERE = ['if (data.here === true && live) { copyPaged(live, data.sessionId, ws, data.copyStands); break; }', 'if (data.here === true && live) break;'];
  const paged = await resumed(hub.WSH), unsaid = await resumed(copyOf(SOCKET, ...LIVE_HERE, 'a made window\'s word not heard')), PAGED = `${run(1, 2)} |large true`, NEW = `${run(7, 12)} false`;
  ok(paged === `${PAGED} ·  · let-go attached · ${NEW}` && unsaid === `${PAGED} ·  · attached · ${NEW}`, `a conversation resumed under the line: its page's answer says so, and the landing takes it back: ${paged}; RED (its window's word not heard): ${unsaid}`, { paged, unsaid });
  const between = await resumed(hub.WSH, async ({ c, m }) => again(c, m)), missed = await resumed(copyOf(SOCKET, 'if (copyStandsNow(s) !== stood) letCopyGo(s, sid);', '', 'not compared'), async ({ c, m }) => again(c, m));
  ok(between === `${PAGED} · let-go · let-go attached · ${NEW}` && missed === `${PAGED} ·  · let-go attached · ${NEW}`, `…its file landed before its window said so: told at that word: ${between}; RED: ${missed}`, { between, missed });
  const byOther = async ({ c, m, q }) => { again(c, m); m.cap = null; await q.live('sess-1'); }, other = await resumed(hub.WSH, byOther), alone = await resumed(copyOf(SOCKET, 'if ((s._copyStood === true) !== stood) {', 'if (false) {', 'a word that differs, passed over'), byOther);
  ok(other === `${PAGED} · let-go · let-go attached · ${NEW} · attached` && alone === `${PAGED} ·  · attached · ${NEW} · attached`, `…and drawn anew by another page's load meanwhile: this page alone is told: ${other}; RED: ${alone}`, { other, alone });

  // a hub over its budget lets go of histories off the screen and reads them back at their show: not one whose copy stands still
  const bar = (R, id) => { R.wire({ activeSessions: new Map(), harnessOf: () => ({ store: { ringReader: true } }), hosts: { linkState: () => 'online' }, serverSetting: () => undefined }); return R.barOf({ mode: 'chat', backend: 'claude', host: 'm8', backendSessionId: id, _historyLoaded: true, clients: new Map(), _normalizer: hub.NORM.createMessageManager('claude', 'sess-1') }); };
  hub.STANDS.note(path.join(COPIES, 'm8', 'c-8.jsonl'), { host: 'm8', backend: 'claude', id: 'c-8' }, 'large');
  const held = [bar(hub.HR, 'c-8'), bar(hub.HR, 'c-7')], freed = bar(copyOf(RELEASE, " && !require('../copy-stands.js').conversation(s.host, s.backend, require('../session-store').getHistorySessionId(s))", '', 'read back all the same'), 'c-8');
  ok(held[0] === 'unreadable' && held[1] !== 'unreadable' && freed === held[1], `the history of a conversation whose copy stands still is held: ${held.join(' / ')}; RED: ${freed}`, { held, freed });
}

console.log('— …of the hub\'s note itself: whose a copy is no more, and which of two words is the newer');
{
  const [a, b, own] = ['m1', 'm2', ''].map((h) => (h ? path.join(COPIES, h, 'c-1.jsonl') : path.join(HOME, 'own', 'c-1.jsonl'))), of = { host: 'm9', backend: 'claude', id: 'c-1' }, NOTE = 'src/copy-stands.js';
  const moves = (S) => { S.readBy(a, of, { only: true }); S.note(a, { host: 'm1', backend: 'claude', id: 'c-0' }, 'large'); const was = S.conversation('m9', 'claude', 'c-1'); S.readBy(own, of, { only: true }); const here = S.conversation('m9', 'claude', 'c-1'); S.readBy(a, of, { only: true }); S.readBy(b, of, { only: true }); return `${was} ${here} ${S.conversation('m9', 'claude', 'c-1')}`; };
  const left = moves(copyOf(NOTE, 'const MAX = 512;', 'const MAX = 511;', 'a note of its own')), kept = moves(copyOf(NOTE, '  if (only) for (const [other, o] of _readers)', '  if (false) for (const [other, o] of _readers)', 'never let go')), late = moves(copyOf(NOTE, '  if (!id) return;\n', '  if (!id || !at) return;\n', 'its own file passed over'));
  ok(left === 'true false false' && kept === 'true true true' && late === 'true true false', `a conversation of one file read from this machine's own, or from another machine's copy, has nothing more to do with the copy before: ${left}; RED: ${kept} (never let go), ${late} (its own file passed over)`, { left, kept, late });
  const slow = async (S) => { let go; S.recordsBy(() => new Promise((r) => { go = r; })); S.readBy(a, of, { only: true }); await new Promise((r) => setTimeout(r, 0)); S.note(a, { host: 'm1', backend: 'claude', id: 'c-1' }, null); go({ word: 'waits' }); await new Promise((r) => setTimeout(r, 0)); return S.conversation('m9', 'claude', 'c-1'); };
  const newer = await slow(copyOf(NOTE, 'const MAX = 512;', 'const MAX = 511;', 'a note of its own')), older = await slow(copyOf(NOTE, 'if (_known.get(at) === mine) note(fp,', 'note(fp,', 'the record\'s word last'));
  const asked = async (S) => { let n = 0; const read = async () => { if (++n < 2) throw new Error('the disk'); }; for (let k = 0; k < 3; k++) await S.readOnce('m1', 'claude', 'c-1', read); return n; };
  const reads = await asked(copyOf(NOTE, 'const MAX = 512;', 'const MAX = 511;', 'a note of its own')), taken = await asked(copyOf(NOTE, '.catch(() => { if (_read.get(k) === p) _read.delete(k); });', '.catch(() => { });', 'a failed read kept'));
  ok(reads === 2 && taken === 1, `records that could not be read are read again by the next asker, and then no more (${reads}); RED: ${taken}`, { reads, taken });
  // a folder of copies that could not be listed is none that is empty: the next asker lists it again, and whoever asks whose file a copy is of is told nothing
  const listed = async (Host) => {
    const x = machine(hub, Host), id = newId(), dir = path.join(COPIES, x.id, 'codex'), at = path.join(dir, `rollout-2026-12-23T00-00-00-${id}.jsonl`); fs.mkdirSync(path.dirname(dir), { recursive: true }); fs.writeFileSync(dir, '');
    const said = await x.hm.copyIsOfAnother(x.id, 'codex', id).catch(() => 'not known'); await x.hm.standsKnown(x.id, 'codex', id); fs.rmSync(dir); fs.mkdirSync(dir); fs.writeFileSync(at, '{}\n'); fs.writeFileSync(at + '.meta', JSON.stringify({ size: 3, stands: 'large' }));
    await x.hm.standsKnown(x.id, 'codex', id); return `${said} ${hub.STANDS.conversation(x.id, 'codex', id)}`;
  };
  const again = await listed(hub.HostManager), empty = await listed(copyOf(HOSTS, "if (e.code === 'ENOENT') return []; throw e;", 'return [];', 'any failure is none').HostManager);
  ok(again === 'not known true' && empty === 'false false', `a folder of copies that could not be listed is asked again: ${again}; RED (taken for an empty one): ${empty}`, { again, empty });
  // two files that land at once are waited for once, not one behind the other
  const waits = async (S) => {
    const real = globalThis.setTimeout; let n = 0; S.readBy(a, of); S.readBy(b, of); S.landed(a); S.landed(b);
    globalThis.setTimeout = (fn, ms, ...x) => { if (ms === 7) n++; return real(fn, ms, ...x); };
    try { await S.recordsHome('m9', 'claude', 'c-1'); } finally { globalThis.setTimeout = real; }
    return `${n} ${S.movedSince('m9', 'claude', 'c-1', 1)}`;
  };
  const SHORT = ['const LANDING_WAIT_MS = 10000;', 'const LANDING_WAIT_MS = 7;'], oneWait = await waits(copyOf(NOTE, [SHORT], null, 'a short wait')), inTurn = await waits(copyOf(NOTE, [SHORT, ['  if (begun.length) { let t;', '  for (const _ of begun) { let t;']], null, 'one wait each'));
  ok(oneWait === '1 true' && inTurn === '2 true', `two files that land at once: one wait for both, and past it they count as landed (${oneWait}); RED (one wait each): ${inTurn}`, { oneWait, inTurn });
  ok(newer === false && older === true, 'a look that ends while the copy\'s record is being read has the newer word; RED: the record\'s, of before that look, stands', { newer, older });
}

console.log('— ⑧ another file lands over the copy (the rest of it: scripts/test-copy-landing-windows.mjs)');
{
  const MOVED = 'resident-moved', NEW = run(7, 12), codex = { backend: 'codex' };
  const service = (m, { TS = hub.TS, sessions = new Map() } = {}) => TS.createTranscriptService({ activeSessions: sessions, createSessionMessages: readersOf(hub), hosts: m.hm });
  /** the looks at that machine from now on: `home`, when all of them are over */
  const looksOf = (m) => { const look = m.hm.fetchTranscript, all = []; m.hm.fetchTranscript = (...a) => { const one = look(...a); one.catch(() => { }); all.push(one); return one; }; return { all, home: () => Promise.allSettled(all) }; };
  // ONE OF SEVERAL FILES LANDS WHILE ANOTHER STANDS STILL: a live conversation keeps its list (④), so its pages and its map are that list's, under the mark it was drawn with
  const FIX = JSON.parse(fs.readFileSync(path.join(CHECKOUT, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, F = require(path.join(REPO, 'src/discovery-facts.js')), C = require(path.join(REPO, 'src/adapters/codex.js'));
  const [A1, A3] = ['01', '25'].map((t) => Object.keys(FIX).find((n) => F.codexFileIdOf(n).endsWith('0000000000' + t))), THREAD = F.codexThreadIdOf(A1), textOf = (n) => FIX[n].join('\n') + '\n', other = (n, was, is) => textOf(n).replaceAll(was, is) + FIX[n].at(-1) + '\n';
  /** …and by the hub's own doors, with this route's red copy: its older lines and their search under the mark it has and under an older one, what the first turn's walk is told, and a second conversation of the same id (a fork's) */
  const doors = async (m, sessions, mark, twin, Route) => {
    const ask = routes(hub, sessions, m.hm, undefined, Route), of = { ...codex, backendSessionId: THREAD, cwd: CWD, host: m.id }, gap = async (o) => { const a = await ask('history-gap', { ...of, sid: 'sess-1', rs: mark, ...o }); return `${ask.status} ${a.code || a.refused || JSON.stringify(a).slice(0, 80)}`; };
    const page = async (o) => { const a = await ask('messages', { ...of, offset: '0', limit: '50', rs: twin, ...o }); return a.refused || drawn(a.messages); };
    return { map: await gap({ fullturnmap: '1' }), lines: await gap({ endLine: '5', count: '5' }), find: await gap({ search: 'VS-A15 ', page: '1' }), older: await gap({ info: '1', rs: String(Number(mark) - 1) }), walk: await gap({ walk: '1' }), twin: `${await page({ webuiId: 'sess-2' })} · ${await page({})}` };
  };
  const several = async (TS, reds = null) => {
    fs.rmSync(farCodex, { recursive: true, force: true }); for (const n of [A1, A3]) put(farCodex, n, textOf(n));
    const m = machine(hub), srv = server(hub, m), p = srv.page(), svc = service(m, { TS, sessions: srv.sessions }); srv.live('sess-1', THREAD, m.id, 'codex');
    const { residentMark: mark } = await p.live('sess-1'), looks = looksOf(m);
    const ask = async (rs) => { const ref = { ...codex, sessionId: THREAD, cwd: CWD, host: m.id, webuiId: 'sess-1', rs }, a = await svc.page(ref, { offset: 0, limit: 50, rs }), b = await svc.turnmap(ref, { rs }); await looks.home(); return `${a.refused || drawn(a.messages)}, ${b.refused || `${b.turns.length} turns`}`; };
    const before = `${await ask(mark)}, ${looks.all.length} look`; srv.live('sess-2', THREAD, m.id, 'codex'); const { residentMark: twin } = await p.live('sess-2');
    put(farCodex, A1, other(A1, 'VS-U11', 'VS-U81').replace('.750Z', '.751Z')); m.cap = 20000; await m.look(THREAD, 'codex'); const stands = hub.STANDS.conversation(m.id, 'codex', THREAD);   // past the bound, and another one: its first bytes differ
    put(farCodex, A3, other(A3, 'VS-U15', 'VS-U85')); await m.look(THREAD, 'codex'); const landed = hub.STANDS.movedSince(m.id, 'codex', THREAD, Number(mark));
    const same = (await p.live('sess-1')).residentMark === mark, now = await ask(mark), older = await ask(String(Number(mark) - 1)), door = [];
    if (reds) for (const Route of [undefined, ...reds]) door.push(await doors(m, srv.sessions, mark, twin, Route));
    // …and where that list begins at a floor (E8 unit 11), what lies below it is said and never answered, as of any live list
    const s1 = srv.sessions.get('sess-1'), low = { ...codex, sessionId: THREAD, cwd: CWD, host: m.id, webuiId: 'sess-1', rs: mark, floorWord: true }; s1._historyFloor = { at: 3, line: 9, file: 'f-1', epoch: 1 };
    const below = await svc.page(low, { offset: 0, limit: 2, rs: mark }), its = await svc.turnmap(low, { rs: mark }), floor = `${below.refused || `${below.messages.length} cards`}, ${its.historyFloor ? its.historyFloor.at : 'not said'}`; delete s1._historyFloor; await looks.home();
    fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true }); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();   // the next machine's copies are the conversation's
    return { before, stood: `${stands} ${landed} ${same} ${p.order('sess-1')}`, now, older, door, floor };
  };
  const HELD = 's && s._copyMark === r.since && liveWithHistory(r) ? s._normalizer : null', HOLDS = ['(transcripts.holdsUnder({ ...ref, webuiId: req.query.sid }) ? ', '(false ? '], WALK = ['    if (req.query.walk && (req.query.host || !createTranscriptService.rangeCardsOn(serverSetting))) return res.json({ walk: false });\n', ''], kept = await several(hub.TS, [HOLDS, WALK]), WAS = '11 (11) 15 (15) 16 (16), ';
  const judged = await several(copyOf(SERVICE, HELD, 'null', 'its own list judged too')), anyMark = await several(copyOf(SERVICE, HELD, 's && liveWithHistory(r) ? s._normalizer : null', 'under any mark')), BESIDE = [['if (held) refreshRemote(r0, { throttled: true });', 'if (held) { }'], ['if (held) { refreshRemote(r, { throttled: true }); return {', 'if (held) { return {']];
  const lookOf = async (cuts, why) => (await several(copyOf(SERVICE, cuts, null, why))).before.split(', ').pop(), noLook = [await lookOf(BESIDE, 'no look beside them'), await lookOf([BESIDE[0]], 'the map\'s look alone'), await lookOf([BESIDE[1]], 'the page\'s look alone')].join();
  ok(kept.stood === 'true true true attached attached' && kept.before.startsWith(WAS) && kept.before.endsWith(' turns, 1 look') && kept.now === kept.before.replace(', 1 look', '') && kept.older === `${MOVED}, ${MOVED}`,
    `a live conversation of two files, the first one's copy stands still and the second one lands: its list stays, and its older pages and its map are read from it: «${kept.now}»; an ask under an older mark is refused (${kept.older})`, kept);
  ok(judged.stood === kept.stood && judged.now === `${MOVED}, ${MOVED}` && anyMark.older === kept.now && noLook === '0 look,1 look,1 look', `RED (judged as any other): refused for as long as the hub runs: ${judged.now}; (under any mark): pages of another list: ${anyMark.older}; (no look beside a page and the map, beside the page, beside the map): ${noLook}`, { judged, anyMark, noLook });
  const noFloor = await several(copyOf(SERVICE, [['{ mm: held, session: liveSession(r0) }', '{ mm: held, session: null }'], ['{ mm: held, session: liveSession(r) }', '{ mm: held, session: null }']], null, 'its floor not asked'));
  ok(kept.floor === 'history-floor, 3' && noFloor.floor === '2 cards, not said', `a kept list that begins at a floor: what lies below is said and not answered, and its map says the floor: ${kept.floor}; RED (its floor not asked): ${noFloor.floor}`, { kept: kept.floor, noFloor: noFloor.floor });
  const [own, again, walked] = kept.door, CAUSE = '503 copy-moved', DRAWN = `200 ${MOVED}`;
  ok(own.map === CAUSE && own.lines === CAUSE && own.find === CAUSE && own.older === DRAWN && own.walk === '200 {"walk":false}', `the lines before that list, their map and the search are read from the copies: a cause of their own is said, and the window is not drawn again (${own.map}); under an older mark it is (${own.older}); the first turn's walk asks for no line: ${own.walk}`, own);
  ok(again.map === DRAWN && again.find === DRAWN && walked.walk === CAUSE, `RED (refused as a window drawn from a file that is gone): drawn again from the very same list, and refused again: ${again.map}; (the walk judged as a line): ${walked.walk}`, { again, walked });
  const [mine, unnamed] = own.twin.split(' · '); ok(kept.now.startsWith(mine) && mine.startsWith('11 (11) 15 (15)') && unnamed === MOVED, `a second conversation of the same id: its page names it, and is read from its own list: «${mine}»; RED (not named, as before): judged by the other one's mark: ${unnamed}`, own);
  // …held with no copy that stands still, it is a landing nobody was told of (learnt from a copy's record): that window is drawn again, and its attach lets the list go
  const unheard = async (TS) => {
    const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(); claude(c, turns(c, 1, 3)); srv.live('sess-1', c); const { residentMark: rs } = await p.live('sess-1');
    hub.STANDS.landedAt(path.join(COPIES, m.id, `${c}.jsonl`), hub.STANDS.tick()); const ask = routes(hub, srv.sessions, m.hm, TS), a = await ask('history-gap', { backend: 'claude', backendSessionId: c, cwd: CWD, host: m.id, sid: 'sess-1', rs, info: '1' });
    return `${ask.status} ${a.code || a.refused}, then ${Number((await p.live('sess-1')).residentMark) > Number(rs) ? 'another mark' : 'the same'}`;
  };
  const untold = await unheard(), kept1 = await unheard(copyOf(SERVICE, 'return !!heldUnder(r) && STANDS.conversation(r.host, r.backend, r.sessionId); }', 'return !!heldUnder(r); }', 'held, whatever for'));
  ok(untold === `200 ${MOVED}, then another mark` && kept1 === '503 copy-moved, then another mark', `a landing nobody was told of: ${untold}; RED (every held list taken for one that is kept): the window stays as it is, though an attach would draw the new file: ${kept1}`, { untold, kept1 });
  // AN ASK AT A WINDOW's END is the agent's, and names no file: the hub's own look goes beside it, at most one in ten seconds, and is what tells the window
  const beside = async (lands, TS) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), svc = service(m, { TS }), said = []; claude(c, turns(c, 1, 3)); const { residentMark: rs } = await p.open('v', c), looks = looksOf(m);
    if (lands) claude(c, turns(c, 7, 12));
    for (let k = 0; k < (lands ? 1 : 3); k++) { const a = await svc.page({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, end: true, rs }, { offset: 0, limit: 50, rs }); said.push(a.refused || drawn(a.messages)); await looks.home(); }
    return `${said.join(' ')}, ${looks.all.length} look, told: ${p.moved() || 'nothing'}`;
  };
  const LOOK = 'if (r0.end) refreshRemote(r0, { throttled: true });', ends = [await beside(true), await beside(false)], blind = await beside(true, copyOf(SERVICE, LOOK, '', 'no look at its end')), each = await beside(false, copyOf(SERVICE, LOOK, 'if (r0.end) refreshRemote(r0);', 'a look each'));
  ok(ends[0] === '999, 1 look, told: v' && ends[1] === '999 999 999, 1 look, told: nothing', `asked for what is new at its end, the window hears of the file that landed by the look beside that answer: ${ends[0]}; three such asks: ${ends[1]}`, ends);
  ok(blind === '999, 0 look, told: nothing' && each === '999 999 999, 3 look, told: nothing', `RED (no look): the agent's answers under the old cards, and nobody told: ${blind}; (a look each): ${each}`, { blind, each });
  // …over ssh, where that machine's agent is away
  const bySsh = async (HM) => {
    const c = newId(), m = machine(hub, HM), srv = server(hub, m), [p, q] = [srv.page(), srv.page()]; m.away = m.ssh = true; claude(c, turns(c, 1, 3));
    const a = await p.open('v', c); claude(c, turns(c, 7, 12)); const b = await q.open('w', c), rs = a.residentMark, told = p.moved(), old = await service(m).page({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, rs }, { offset: 0, limit: 50, rs });
    return { drawn: `${drawn(a.messages)}, then ${drawn(b.messages)}`, told: told || 'nobody', old: old.refused || drawn(old.messages) };
  };
  const ssh = await bySsh(hub.HostManager), hushed = await bySsh(copyOf(HOSTS, [['      if (copyNowSsh && other) over?.();   // B-1309 step A3: as on the rung above\n', ''], ['      if (other) over?.(true, !copyNowSsh);\n', '']], null, 'that rung lands unsaid').HostManager);
  ok(ssh.drawn === `${run(1, 3)}, then ${NEW}` && ssh.told === 'v' && ssh.old === MOVED, `a file that lands over ssh: the window drawn from the one before is told (${ssh.told}), and its older page is refused (${ssh.old})`, ssh);
  ok(hushed.drawn === ssh.drawn && hushed.told === 'nobody', `RED (that road says nothing of it): it lands all the same, and told is ${hushed.told}`, hushed);
  // THE FIRST LOAD of a live conversation meets the landing: what it read is the file before, so it goes at once, and its page draws the file that stands. Not
  // noticed there, it is let go at the next attach; noticed at neither it stays for good
  const first = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), p = srv.page(); claude(c, turns(c, 1, 3)); srv.live('sess-1', c);
    srv.held = async () => { claude(c, turns(c, 7, 12)); await m.look(c); };
    const a = await p.live('sess-1'); for (let k = 0; k < 50; k++) await new Promise((go) => setImmediate(go)); const then = p.order('sess-1');
    return `${drawn(a.messages)} · ${then} · ${drawn((await p.live('sess-1')).messages)}`;
  };
  const AT_LOAD = ['((!agrees && s._copyLet !== now) || landedSince(s))) letCopyGo(s, sid);', '(!agrees && s._copyLet !== now)) letCopyGo(s, sid);'], AT_ATTACH = ['if (s0._historyLoaded && landedSince(s0) && !copyStandsNow(s0)) letCopyGo(s0, data.sessionId);', ''];
  const meets = await first(hub.WSH), later = await first(copyOf(SOCKET, [AT_LOAD], null, 'its first load asks nothing')), never = await first(copyOf(SOCKET, [AT_LOAD, AT_ATTACH], null, 'nor its next attach'));
  ok(meets === `${run(1, 3)} · let-go attached let-go · ${NEW}`, `a live conversation's first load meets the landing: ${meets}`, meets);
  ok(later === `${run(1, 3)} · attached · ${NEW}` && never === `${run(1, 3)} · attached · ${run(1, 3)}`, `RED (not asked at the load): its page is told nothing: ${later}; (nor at the next attach): ${never}`, { later, never });
  // a history let go for room has no mark any more: a file that lands later is no second letting go
  const freed = async (R) => {
    const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(), H = R || hub.HR; claude(c, turns(c, 1, 3)); srv.live('sess-1', c); await p.live('sess-1'); m.hm.linkState = () => 'online';
    if (R) R.wire({ activeSessions: srv.sessions, createSessionMessages: readersOf(hub), harnessOf: require(path.join(SRC, 'harnesses')).get, rebuildHistory: hub.NORM.rebuildHistory, serverSetting: () => undefined, hosts: m.hm });
    p.say({ type: 'view-shown', sessionId: 'sess-1', shown: false }); H.setNow(() => Date.now() + 3600000);
    let act; try { act = await H.releaseHistory(srv.sessions.get('sess-1'), 'sess-1'); } finally { H.setNow(null); }
    const then = p.order('sess-1'); claude(c, turns(c, 7, 12)); await m.look(c); return `${act.why || 'done'} · ${then} · ${p.order('sess-1')}`;
  };
  const room = await freed(), marked = await freed(copyOf(RELEASE, '  session._copyMark = null;', '  ', 'its mark kept'));
  ok(room === 'done · attached let-go · attached let-go' && marked === 'done · attached let-go · attached let-go let-go', `a history let go for room, then a file lands: ${room}; RED (its mark kept): ${marked}`, { room, marked });
  // the hub's clock set back, and standing: a mark and the landing behind it are still one before the other, also where a record says a time that has not come yet
  const NOTE = 'src/copy-stands.js', clock = (S) => {
    const real = Date.now, t = real() - 3600000, [a, b] = ['c-7', 'c-6'].map((id) => ({ fp: path.join(COPIES, 'm7', `${id}.jsonl`), id })), moved = (x, mark) => S.movedSince('m7', 'claude', x.id, mark), out = [];
    for (const x of [a, b]) S.readBy(x.fp, { host: 'm7', backend: 'claude', id: x.id }); S.tick(); Date.now = () => t;
    try { for (let k = 0; k < 3; k++) { const mark = S.tick(); S.landed(a.fp, true); out.push(moved(a, mark) && !moved(a, S.tick()) ? 'told' : 'missed'); } S.landedAt(b.fp, t + 7200000); out.push(moved(b, S.tick()) ? 'for ever' : 'once'); } finally { Date.now = real; }
    return out.join(' ');
  };
  const keepsTime = clock(copyOf(NOTE, 'const MAX = 512;', 'const MAX = 511;', 'a note of its own')), wall = clock(copyOf(NOTE, 'const tick = () => (_tick = Math.max(Date.now(), _tick + 1));', 'const tick = () => Date.now();', 'the clock\'s own time')), ahead = clock(copyOf(NOTE, '_tick = Math.max(_tick, Number(t)); keepLanded(', 'keepLanded(', 'the record\'s time not taken'));
  ok(keepsTime === 'told told told once' && /missed/.test(wall) && wall.endsWith('for ever') && ahead === 'told told told for ever', `a clock set back that stands: each landing is behind the mark before it, and before the next one: ${keepsTime}; RED (the clock's own time): ${wall}; (a record's later time not taken): ${ahead}`, { keepsTime, wall, ahead });
}

console.log('— ⑤ a window the machine\'s agent drew, over a new start of the hub and over a new socket: from then on the hub\'s own list, and its pages with it');
{
  // the hub's two sides and the page's own methods joined: the opener's first page, a page asked by the window, the answer to its attach. What it draws is counted, not drawn
  globalThis.requestAnimationFrame ||= (fn) => setTimeout(fn, 0);
  const VIEW = 'src/lib/chat-view.js', { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW)).href), red = path.join(REPO, 'src/lib/chat-view-red.js');
  fs.writeFileSync(red, anchored(read(VIEW), "    this._ofAgent = false;   // …and this slab is the hub's\n", '', 'its source kept over an attach'));
  const { ChatView: Keeps } = await import(pathToFileURL(red).href);
  const across = async (what, View = ChatView) => {
    let at = start(); const c = newId(), m = machine(at), srv = server(at, m), page = srv.page(), was = globalThis.fetch; let ask, list = null;
    claude(c, turns(c, 1, 3)); await m.look(c); claude(c, turns(c, 7, 12)); srv.live('sess-1', c); ask = routes(at, srv.madeBy('sess-1', page), m.hm);
    const v = Object.assign(Object.create(View.prototype), { sessionId: 'sess-1', _readOnly: false, _disposed: false, _suspended: false, _total: 0, _elements: new Map(), _renderedMsgIds: new Set(), _messageList: { querySelectorAll: () => [] },
      _getSessionIds: () => ({ backend: 'claude', backendSessionId: c, cwd: CWD, host: m.id }), _resetGapAfterJump() { }, loadHistory(ms) { list = drawn(ms); } });
    const older = () => v._fetchMessagePage(0, 50).then((p) => `${drawn(p.messages)} of ${v._total}`, (e) => e.code || e.message);
    globalThis.fetch = async (u) => { const url = new URL(u, 'http://hub.invalid'), a = await ask(url.pathname.split('/api/session-')[1], Object.fromEntries(url.searchParams)); return { ok: true, json: async () => a }; };
    try {
      const first = await ask('messages', { backend: 'claude', backendSessionId: c, cwd: CWD, host: m.id, webuiId: 'sess-1', withStatus: '1' }); v._ofAgent = first.byAgent === true;
      m.cap = 1000; await page.open('view-1', c); const before = await older();   // another window's look sees that file past the bound
      let to = srv.page();
      if (what === 'hub') { at = start(); const x = machine(at, at.HostManager, m.id), next = server(at, x); x.cap = 1000; next.live('sess-1', c); to = next.page(); ask = routes(at, next.madeBy('sess-1', to), x.hm); }
      v._fullViewReset(await to.live('sess-1'));
      return `${drawn(first.messages)} · ${before} · ${list} · ${await older()}`;
    } finally { globalThis.fetch = was; }
  };
  const COPY = `${run(1, 3)} |large`, WANT = `999 · 999 of 1 · ${COPY} · ${COPY} of 7`, both = [await across('hub'), await across('socket')], kept = [await across('hub', Keeps), await across('socket', Keeps)];
  ok(both.every((r) => r === WANT), `the first page and an older one are the agent's; after a new start of the hub, and over a new socket, the attach draws the hub's own list, and an older page is that list's: ${both[0]}`, both);
  ok(kept.every((r) => r === `999 · 999 of 1 · ${COPY} · 999 of 1`), `RED (its source kept over the attach): the agent's page above the cards of the copy: ${kept.join(' / ')}`, kept);
}

console.log('— ⑥ an agent too old to give lines: its words on the row and in the search bar, each with the way to its update');
{
  const node = (tag, words = '') => ({ tag, words, kids: [], style: {}, dataset: {}, classList: { toggle() { } }, isConnected: true, setAttribute() { }, addEventListener() { }, appendChild(k) { this.kids.push(k); }, append(...k) { this.kids.push(...k); },
    set innerHTML(x) { this.words = x; this.kids = []; }, get textContent() { return this.words + this.kids.map((k) => k.textContent ?? k).join('|'); }, set textContent(x) { this.words = x; this.kids = []; } });
  const { ChatView } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-view.js')).href), { ChatSearch } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-search.js')).href);
  const without = async (file, line, name) => { const f = path.join(REPO, 'src/lib', name); fs.writeFileSync(f, anchored(read(file), line, 'if (false)', 'its door left out')); return import(pathToFileURL(f).href); };
  const { ChatView: BareRow } = await without('src/lib/chat-view.js', 'if (isAgentOld(code))', 'chat-view-bare.js'), { ChatSearch: BareBar } = await without('src/lib/chat-search.js', 'if (!(this._searching && S.going) && isAgentOld(S.failed))', 'chat-search-bare.js');
  const { ChatView: BareLine } = await without('src/lib/chat-view.js', 'if (isAgentOld(readerKindOf(info)))', 'chat-view-line.js'), { ChatSearch: BareRead } = await without('src/lib/chat-search.js', 'if (isAgentOld(readerKindOf(data)))', 'chat-search-read.js');
  const was = [globalThis.document, globalThis.app], opened = [], host = { id: 'h-1', transport: 'dial', deviceId: 'dev-1' };
  const app = globalThis.app = { sidebar: { _hostsData: { hosts: [{ ...host, id: 'h-0' }, host] }, _showDevicePairDialog: (h) => opened.push(h.id) } }; globalThis.document = { createElement: (tag) => node(tag), createTextNode: (x) => node('#text', x) };
  const ids = () => ({ backend: 'claude', backendSessionId: 'c', cwd: CWD, host: 'h-1' }), press = (el) => { const b = el.kids.find((k) => k.dataset && k.dataset.agentDoor); b?.onclick({ preventDefault() { }, stopPropagation() { } }); return !!b; };
  const row = (code, View = ChatView) => { const v = Object.assign(Object.create(View.prototype), { app, _container: node('div'), _messageList: { scrollTop: 0 }, _getSessionIds: ids, _seatHistoryStatus() { }, _trace() { }, _gapProbeFailed: { code } }); v._noEarlier(true); const pill = v._historyStatus.kids[0]; return { said: pill.textContent, door: press(pill) }; };
  const bar = (code, Search = ChatSearch) => { const s = Object.assign(Object.create(Search.prototype), { _serverSearchResults: [], _searchResultIdx: -1, _pages: { failed: code }, _searchStatus: node('span'), _getSessionIds: ids }); s._updateSearchStatus(); return { said: s._searchStatus.textContent, door: press(s._searchStatus) }; };
  // …and where a page, the map or the search is refused by that cause (`readerCause`): the line where the history would be, the bar, and the toast a press gets
  const line = (cause, View = ChatView) => { const inner = node('span'), v = Object.assign(Object.create(View.prototype), { app, _getSessionIds: ids, _reaskEvent: () => ({ due: 0 }), _renderers: { appendSystem: (w) => { inner.textContent = w; return { isConnected: true, querySelector: () => inner }; } } }); v._sayHistoryNotLoaded('transcript_reader_restarting', { info: { readerCause: cause } }); return { said: inner.textContent, door: press(inner) }; };
  const read1 = async (cause, Search = ChatSearch) => { const s = Object.assign(Object.create(Search.prototype), { _serverSearchResults: [], _searchStatus: node('span'), _getSessionIds: ids }), real = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, json: async () => ({ notLoaded: 'transcript_reader_restarting', readerCause: cause }) }); try { await s._pageSearch({ ...ids(), q: 'word', stale: () => false }); } finally { globalThis.fetch = real; } return { said: s._searchStatus.textContent, door: press(s._searchStatus) }; };
  const toast = (cause) => { const v = Object.assign(Object.create(ChatView.prototype), { app, _getSessionIds: ids }), door = v._readerDoor({ readerCause: cause }), asked = []; v._readerDoor = (i) => { asked.push(i.readerCause); throw new Error('no toast is drawn here'); }; try { v._sayReaderRestarting({ readerCause: cause }); } catch { } door?.action.run(); return { said: door ? `|${door.action.label}` : '', door: !!door, asked: asked.join() }; };
  try {
    const old = [row('device-agent-old'), bar('device-agent-old')], silent = [row('device-unreachable'), bar('device-unreachable')], UPDATE = 'Update its agent…';
    ok(old.every((x) => x.door && x.said.includes('is too old to') && x.said.endsWith('|' + UPDATE)) && old[0].said.includes('|Retry|') && opened.join() === 'h-1,h-1', 'the row at the top (beside its Retry) and the search bar: the way to its update opens that very machine\'s sheet', { old, opened });
    const bare = [row('device-agent-old', BareRow), bar('device-agent-old', BareBar)];
    ok(bare.every((x) => !x.door && x.said.includes('is too old to')) && opened.length === 2, 'RED (its door left out): the words alone, and no way on', bare);
    ok(silent.every((x) => !x.door && x.said.includes('did not answer') && !x.said.includes(UPDATE)), 'a machine that did not answer is not told to update', silent);
    const other = [row('copy-moved'), bar('copy-moved')], nameless = [row('no-such-cause'), bar('no-such-cause')], CHANGED = 'have changed, and this hub does not have all of the new ones';
    ok(other.every((x) => x.said.includes(CHANGED) && !x.door) && !other[1].said.includes('press Enter') && nameless.every((x) => !x.said.includes(CHANGED)), `lines of other files than the list's (step A3): the row and the bar say why, and the bar promises no try; RED (a cause without its sentence): ${nameless.map((x) => x.said).join(' / ')}`, { other, nameless });
    const reads = [line('agent-old'), await read1('agent-old'), toast('agent-old')], away = [line('unreachable'), await read1('unreachable'), toast('unreachable')], none = [line('agent-old', BareLine), await read1('agent-old', BareRead)];
    ok(reads.every((x) => x.door && x.said.endsWith('|' + UPDATE)) && reads.slice(0, 2).every((x) => x.said.includes('is too old to read this conversation\'s history')) && reads[2].asked === 'agent-old' && opened.join() === 'h-1,h-1,h-1,h-1,h-1', `…so do the line where the history would be, a search the reader refused, and the toast of a page: «${reads[0].said}»`, { reads, opened });
    ok(away.every((x) => !x.door) && none.every((x) => !x.door && x.said.includes('is too old to read')), 'RED (their door left out): the words alone; and none beside a machine that did not answer', { away, none });
  } finally { [globalThis.document, globalThis.app] = was; }
}

console.log('— ⑦ a list the hub cannot have again (row B-54e3, E8 unit 11): no window is drawn anew without end, nor beside the redraw its moved copy owes');
{
  const VIEW = 'src/lib/chat-view.js', of = async (name, line, to) => { const f = path.join(REPO, 'src/lib', name); if (line) fs.writeFileSync(f, anchored(read(VIEW), line, to, name)); return (await import(pathToFileURL(f).href)).ChatView; };
  // steps: x — an ask is refused under the mark the last draw was handed (each draw is handed a new one) · + — a page or the map of that list is answered · > — a minute goes by → what the window did
  const goes = (View, steps, more = {}) => {
    const did = [], real = Date.now; let draws = 1, now = 1e12;
    const v = Object.assign(Object.create(View.prototype), { _readOnly: true, _residentMark: 'm-1', _windowGen: 1, _getSessionIds: () => ({ host: '' }), _showHistoryStatus(words, o) { if (o.kind === 'error') did.push('said'); }, _reloadHistory() { did.push('drawn'); this._residentMark = `m-${++draws}`; this._residentMovedFor = null; } }, more);
    Date.now = () => now;
    try { for (const s of steps) { if (s === '+') v._residentAnswered(); else if (s === '>') now += 61000; else v._residentMoved(); } } finally { Date.now = real; }
    return `${did.join(' ') || 'nothing'}${more._copyStands === null ? `, ${v._windowGen - 1} dropped` : ''}`;
  };
  const View = await of('chat-view.js'), byMark = await of('chat-view-mark.js', 'if (soon || this._residentRefused === this._residentMark) {', 'if (this._residentRefused === this._residentMark) {'), beside = await of('chat-view-beside.js', ' || this._copyStands === null) return;   // its reload is out', ') return;   // its reload is out');   // stale-pins: kept — the red copy's own text
  const own = [goes(View, 'xxx'), goes(View, 'x+x'), goes(View, 'x>x'), goes(View, 'xx>x')], bare = goes(byMark, 'xx');   // (twice: the third within a minute is stopped by the count of chat-place.js too, whatever was answered between)
  ok(own.join() === 'drawn said said,drawn drawn,drawn drawn,drawn said drawn', `refused, drawn anew and refused at once: it is said in a line with its Retry, each time, and not drawn again (${own[0]}); where the list was answered between, or a minute after that redraw, it is drawn again`, own);
  ok(bare === 'drawn drawn', `RED (told by the mark alone, and each draw is handed a new one): ${bare}`, bare);
  const owed = goes(View, 'x', { _copyStands: null }), both = goes(beside, 'x', { _copyStands: null });
  ok(owed === 'nothing, 1 dropped' && both === 'drawn, 1 dropped', `its copy is another file now and that redraw is owed: what is out is dropped, and this refusal draws nothing beside it (${owed}); RED: ${both}`, { owed, both });
  // …and the other order, in a window not on screen: the refusal's redraw is on its way when the hub says that the copy is another file. That slab is the new file's, so nothing of the old one stays with it
  const slab = (V, stands) => { const did = [], v = Object.assign(Object.create(V.prototype), { _readOnly: true, _messages: [], _total: 3, _copyStands: stands, _elements: new Map(), _renderedMsgIds: new Set(), _messageList: { querySelectorAll: () => [] }, _forgetCopy() { did.push('let go'); }, _resetGapAfterJump() { }, loadHistory() { did.push('drawn'); } }); v._reloadViewSlab({ messages: [{ id: 'a' }], totalCount: 1 }); return did.join(' '); };
  const keeps = await of('chat-view-keeps.js', 'const moved = this._copyMoved === true || this._copyStands === null, force', 'const moved = this._copyMoved === true, force'), slabs = [slab(View, null), slab(View, true), slab(keeps, null)];   // stale-pins: kept — the red copy's own text
  ok(slabs.join() === 'let go drawn,drawn,drawn', `the old file's start and map go with the slab that comes under that word, and stay where no such word came: ${slabs[0]}; ${slabs[1]}; RED: ${slabs[2]}`, slabs);
}

report();
