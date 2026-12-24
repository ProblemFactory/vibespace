#!/usr/bin/env node
// test-view-own-read-asks.mjs — FAST (in-process + the real transcript pool's worker): WHO ASKS A VIEW HISTORY'S OWN LIST, AND WHEN (E8 cut (ii), unit 11, its second commit; 主开发 r16307,
// r16682; lane lg-vault-file, row B-54e3). The other half of scripts/test-view-own-read.mjs (what the list holds), over the same world, scripts/lib/view-own-read-world.mjs.
//   §1 a reader that refuses is «not loaded yet», never «moved»
//   §2 what comes while a page is made: the browser's cards sent to its window, a card whose place can be told no more, a second window that read farther (while it is converted, or its file asked)
//   §3 who reads: one ask, one reader a road; the folder is the window's; two windows' parts one after the other, and nothing of a part stays in the hub
//   §4 a search places its hits in the window's own list · §5 a seeded window stays seeded · §6 src/view-list.js by itself
//   §7 who is handed no mark (no file here, a paired machine, a Codex or an ACP window), and the page's half, by its lines
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serialize } from 'node:v8';
import { ok, report, read, mod, J, CX, CXS, SS, REAL, HOME, CWD, BUF, X, pool, realCall, SETS, at, sess, typed, wrote, answered, talk, sizeOf, world, grow, lineAt, faces, same, listOf, of, LIVE, MUT, red, HUB, BIG, sources, card, SHORT } from './lib/view-own-read-world.mjs';

console.log('§1 a reader that refuses');
const no = () => Promise.reject(mod('src/safe-fs.js').noWorkerRefusal('the transcript reader'));   // the pool's own refusal
const refuses = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const w = world(BIG); H.bound(w, false);
  const F = await H.attach(w), rs = F.residentMark, T = await H.all(w, rs), r = {};
  X.standIn = (op) => (op === 'viewHead' ? no() : undefined);
  const page = await H.page(w, rs, 0, 10), map = await H.map(w, rs);
  H.bound(w, true); X.standIn = (op, q) => (op === 'boundedParsedPage' && q.part ? no() : undefined);   // the entry begins later than the window's list
  const part = await H.page(w, rs, 0, 10);
  X.standIn = null;
  for (let i = 0; i < 600; i++) H.M.SS.noteViewStamp(`view-more-${i}`, `more-${i}`, { ino: 1, dev: 1, byte: 0 });
  X.standIn = (op) => (op === 'viewHead' ? no() : undefined);
  const again = await H.page(w, rs, 0, 10);
  X.standIn = null;
  Object.assign(r, { drawn: Array.isArray(T), said: [page, map, part, again].map((x) => x.refused || x.notLoaded), none: (page.messages || []).length, cause: page.readerCause, next: page.retryIn > 0, back: same(await H.all(w, rs), T) });
  F.shut(); X.small = false;
  return r;
};
{
  const g = await refuses(HUB), wait = 'transcript_reader_restarting';
  ok(g.drawn && same(g.said, [wait, wait, wait, wait]) && g.none === 0 && g.cause === 'restarting' && g.next, 'the place, the map\'s, the part, or the place after a restart cannot be asked now: «not loaded yet» with its cause and its next try, never «moved»', g);
  ok(g.back, 'the reader is back: the same list');
  const moved = await red('a-refusal-said-as-moved', { 'src/transcript-service.js': [["    const unread = (e) => ({ mm: fresh(), session: null, notLoaded: 'transcript_reader_restarting',", "    const unread = (e) => ({ ...MOVED, mm: fresh(), session: null, notLoaded: 'transcript_reader_restarting',"]] }, refuses);
  ok(!moved.threw && moved.drawn && moved.said.every((x) => x === 'resident-moved'), 'RED (a refusal said as «moved»): the window is told its place is lost, and draws itself anew for a reader that is only starting', moved);
}
{
  // the place asked at the attach: refused once it is asked again, refused twice the window has no mark
  X.told = []; X.small = false;
  const v = world(SHORT); let asks = 0, no2 = 0;
  X.standIn = (op) => (op === 'viewHead' && asks++ < no2 ? no() : undefined);
  no2 = 1; const once = await HUB.attach(v), n1 = asks; asks = 0; no2 = 2; const twice = await HUB.attach(v), n2 = asks;
  X.standIn = null;
  ok(typeof once.residentMark === 'string' && n1 === 2 && twice.type === 'attached' && twice.totalCount === once.totalCount && !('residentMark' in twice) && n2 === 2, 'the place its list begins at, refused once at the attach, is asked once more; refused twice, the window is drawn and handed no mark', { once: once.residentMark, asks: [n1, n2], twice: twice.type });
  once.shut(); twice.shut();
}

console.log('§2 what comes while a page is made');
/** the next conversion is held where it looks for its helpers' files: `begun` = it is there; `go` lets it on */
const hold = (H) => {
  let at = null, go = null, left = 1;
  const begun = new Promise((r) => { at = r; }), wait = new Promise((r) => { go = r; });
  H.M.N.setArtifactHelperSource((who, rec, state, got) => (got && rec && rec.type === 'user' && got[rec.uuid]) || [], async () => { if (left-- > 0) { at(); await wait; } return X.helped; });
  return { begun, go };
};
const sent = async (F, n) => {   // the browser's cards are in the window, and the step that sent them is over
  for (const t = performance.now(); F.frames.filter((f) => f.type === 'msg' && f.op === 'create').length < n && performance.now() - t < 5000;) await new Promise((z) => setTimeout(z, 2));
  await new Promise((z) => setImmediate(z));
};
/** a window drawn before the browser's record was read; `on`: its list went on since; the cards come while its next page is converted */
const during = (cards, on = false) => async (H) => {
  sources(H.M.N); X.told = []; X.helped = null; X.small = false;
  let come = null; X.owedNow = new Promise((r) => { come = r; });
  const w = world(SHORT), F = await H.attach(w), rs = F.residentMark;
  if (on) { grow(w, talk(3, 'since', 80)); await H.all(w, rs); }
  const held = hold(H), ask = H.all(w, rs); await Promise.race([held.begun, ask]);   // refused before it is converted: the legs say so
  X.told = cards; X.owedNow = null; come(); await sent(F, cards.length); held.go();
  const page = await ask, next = await H.all(w, rs), want = of(await listOf(w, 0, { cards }));
  F.shut(); sources(H.M.N); X.told = [];
  return { page: Array.isArray(page) ? same(page, want) : page, next: Array.isArray(next) ? same(next, want) : next, n: [page.length, next.length, want.length] };
};
{
  const two = [card(1, 11), card(2, 25)], end = [card(1, 75)];
  const g = await during(two)(HUB), p = await during(end, true)(HUB);
  ok(g.page === true && g.next === true, 'two cards are sent to the window while its page is converted: that page and the next count with them, each at its place', g);
  ok(p.page === 'resident-moved' && p.next === 'resident-moved', 'a card whose place can be told no more comes while its page is converted, and the list is let go: that page is refused by name, and the next', p);
  const deaf = await red('converted-past-them', { 'src/transcript-service.js': [['      if (list.rev !== was) continue;', '']] }, during(two));
  ok(!deaf.threw && deaf.page === false, 'RED (what came meanwhile is not asked): the page is one without the cards its window shows', deaf);
  const kept = await red('answered-though-let-go', { 'src/transcript-service.js': [['      if (kept ? ST.viewListOf(r.sessionId, rs) !== list : (', '      if (kept ? false : (']] }, during(end, true));
  ok(!kept.threw && kept.page === false, 'RED (a list let go meanwhile is answered from): a page of places the window has no more', kept);
}
/** …or where it waits for the browser's cards, its file read: the first to ask waits, and nobody after it */
const holdCards = (H) => {
  let at = null, go = null, left = 1;
  const begun = new Promise((r) => { at = r; }), wait = new Promise((r) => { go = r; });
  H.M.N.setBrowserCardSource(() => X.told.slice(), { home: () => (left-- > 0 ? (at(), wait) : null), whole: () => X.owedNow });
  return { begun, go };
};
/** a second window of the same list is drawn while a page of the first is converted, or waits to be (`by`), of a file grown since */
const overtaken = (by) => async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.helped = null; X.small = false;
  const w = world(SHORT), A = await H.attach(w), rs = A.residentMark, held = by(H), ask = H.all(w, rs); await Promise.race([held.begun, ask]);
  grow(w, talk(6, 'since', 80));
  const B = await H.attach(w), T = of(await listOf(w, 0)), far = H.M.SS.viewListOf(w.conv, rs), was = [far.n, far.end && far.end.at];
  held.go(); const page = await ask, now = [far.n, far.end && far.end.at];
  X.helped = { [w.recs[SHORT.length + 2].uuid]: [{ path: path.join(CWD, 'by-the-late.html'), op: 'write', bytes: 5, id: 'h-3' }] };   // read since, of a record the second window had counted
  const then = await H.all(w, B.residentMark);
  X.helped = null; A.shut(); B.shut(); sources(H.M.N);
  return { one: B.residentMark === rs && B.totalCount === T.length, page: same(page, T), then: same(then, T), was, now, n: [page.length, then.length, T.length] };
};
{
  const g = await overtaken(hold)(HUB), c = await overtaken(holdCards)(HUB);
  ok(g.one && g.page && g.then && same(g.now, g.was) && g.was[0] === SHORT.length + 12, 'a second window took the list on while a page of the first was converted: that page reads on to where the second one counted, and no count goes back', g);
  ok(c.one && c.page && c.then && same(c.now, c.was) && c.was[0] === SHORT.length + 12, '…and while that page waited for the browser\'s cards, its file read: the count is held against what was read before each draft', c);
  const unasked = { 'src/transcript-service.js': [['      if (list.n > sm.raw().length) {\n', '      if (false) {\n']] }, back = await red('its-count-set-back', unasked, overtaken(hold)), soon = await red('its-count-set-back-at-once', unasked, overtaken(holdCards));
  ok([back, soon].every((x) => !x.threw && x.one && !x.then && x.now[0] < x.was[0]), 'RED (converted of the records it had): the list goes back to the first window\'s end, and a card is laid inside what the second one had counted', { back, soon });
}

/** …or while the first one's file is asked: `op` = the ask of the worker that is held, the bytes at the list's place or the part above the store's entry */
const meanwhile = (op) => async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.helped = null; X.small = false;
  const w = world(BIG), byPart = op === 'boundedParsedPage'; H.bound(w, false);
  const A = await H.attach(w), rs = A.residentMark; let at = null, go = null, left = 1;
  await H.all(w, rs); if (byPart) H.bound(w, true);   // the entry begins later than the list: the part above it is read
  const begun = new Promise((r) => { at = r; }), wait = new Promise((r) => { go = r; });
  X.standIn = (o, q) => (o === op && (!byPart || q.part) && left-- > 0 ? (at(), wait.then(() => realCall(o, q))) : undefined);
  const ask = H.all(w, rs); await Promise.race([begun, ask]);
  if (byPart) H.bound(w, false);
  grow(w, talk(6, 'since', 1000));
  const B = await H.attach(w), T = of(await listOf(w, 0)); go();
  const page = await ask, then = await H.all(w, B.residentMark);
  X.standIn = null; A.shut(); B.shut(); X.small = false;
  return { one: B.residentMark === rs && B.totalCount === T.length, page: Array.isArray(page) ? same(page, T) : page, then: Array.isArray(then) ? same(then, T) : then };
};
{
  const place = await meanwhile('viewHead')(HUB), part = await meanwhile('boundedParsedPage')(HUB), whole = { one: true, page: true, then: true };
  ok(same(place, whole) && same(part, whole), 'a second window took the list on while the first one\'s file was asked, at its place or for its part: both go on, each with the whole list', { place, part });
  const late = await red('its-end-read-behind-the-answer', { 'src/session-store.js': [['      if (!VL.stillThere(list, at, end) ||', '      if (!VL.stillThere(list, at) ||']] }, meanwhile('viewHead'));   // stale-pins: kept — the red copy's own text
  ok(!late.threw && late.one && late.page === 'resident-moved' && late.then === 'resident-moved', 'RED (the end as it is once the answer is home): the bytes before another end; both windows, the one just drawn too, are refused', late);
  const short = await red('short-of-the-second-one', { 'src/session-store.js': [['    return list.n > n && this.readOwn(list);', '    return false;']] }, meanwhile('boundedParsedPage'));
  ok(!short.threw && short.one && short.page === 'resident-moved' && short.then === 'resident-moved', 'RED (short of what is counted by now is short of the list): both are refused', short);
}

console.log('§3 who reads it, and what stays');
/** the window beside its conversation running: a page and the status told with it are two reads, each by its own road's reader; and an ask that says another folder than the window's */
const roads = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; X.small = false;
  const w = world(SHORT), F = await H.attach(w), rs = F.residentMark, T = await H.all(w, rs), made = (l) => l.filter((x) => / artifact$/.test(x)).length;
  LIVE.set('live-3', { _normalizer: await listOf(w, 0), backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), buffer: '', _historyLoaded: true });
  let readers = null;
  try { H.made.length = 0; await H.page(w, rs, 0, 5, { withStatus: 1 }); readers = [...new Set(H.made)].map(String).sort(); } finally { LIVE.delete('live-3'); }
  grow(w, [wrote('msg_again', 'w-again', 'plan.html', 80), answered('w-again', 81)]);   // the same file, by its name in the window's folder
  const p = await H.page(w, rs, 0, 100000, { cwd: path.join(CWD, 'elsewhere') }), l = faces(p.messages);
  F.shut();
  return { readers, files: [made(T), made(l)], n: [T.length, l.length], refused: p.refused || null };
};
{
  const g = await roads(HUB);
  ok(same(g.readers, ['live-3', 'null']), 'one ask, one reader a road: the window\'s page by a stopped conversation\'s, the status told with it by the running one\'s, which has its side file', g.readers);
  ok(same(g.files, [1, 1]) && g.n[1] > g.n[0] && !g.refused, 'a file written again by its name in the window\'s folder has the one card it had, though the ask says another folder', g);
  const one = await red('one-reader-an-ask', { 'src/transcript-service.js': [['    const sm = createSessionMessages(sessionShape(r, null), undefined);\n', '    const sm = readerFor(r, null);\n']] }, roads);
  ok(!one.threw && same(one.readers, ['null']), 'RED (one reader an ask): the status is told by the window\'s reader, which has no side file', one);
  const asks = await red('the-folder-the-ask-says', { 'src/transcript-service.js': [['{ artifacts: N.artifactDeriveOpts({ backend: r.backend, cwd: list.cwd }), view: made }', '{ artifacts: N.artifactDeriveOpts({ backend: r.backend, cwd: r.cwd }), view: made }']] }, roads);   // stale-pins: kept — the red copy's own text
  ok(!asks.threw && same(asks.files, [1, 2]), 'RED (the folder the ask says): the file has a second card, and every place behind it is one off', asks);
}
{
  // THE WORKER KEEPS ONE PART: two windows that each need one are read one after the other. And the hub keeps none
  const a = world(BIG), b = world(BIG), q = { entry: true, slot: 'view', start: 0, count: 8192, maxBytes: 4 * 1048576 };
  X.asked = [];
  const [pa, pb] = await Promise.all([a, b].map((w) => CX.readJsonlPartAsync(w.fp, { from: 0 }))), order = X.asked.filter((x) => x.payload && x.payload.slot === 'view').map((x) => (x.payload.fp === a.fp ? 'a' : 'b')).join('');
  ok(same(pa.messages, BIG) && same(pb.messages, BIG) && /^a{2,}b{2,}$/.test(order), 'two parts of several pages asked at once: both whole, the second begun when the first was home', { order, n: [pa.messages.length, pb.messages.length] });
  const x = await realCall('boundedParsedPage', { ...q, fp: a.fp, part: { from: 0, to: null } }); await realCall('boundedParsedPage', { ...q, fp: b.fp, part: { from: 0, to: null } });
  const y = await realCall('boundedParsedPage', { ...q, fp: a.fp, start: x.next, token: x.token });
  ok(x.next < x.total && y.gone === true, 'CONTRAST (asked in turns, as two reads at once would be): the first one\'s next page is gone', { next: x.next, total: x.total, gone: y.gone });
  const none = await CX.readJsonlPartAsync(`${a.fp}.none`, { from: 0 }).then(() => null, (e) => e.code || 'threw'), then = await CX.readJsonlPartAsync(a.fp, { from: 0, to: sizeOf(BIG[0]) });
  ok(none && same(then.messages, BIG.slice(0, 1)), 'one that fails holds up none behind it', { none, n: then.messages.length });
  const stays = async (C) => { const p = await C.readJsonlPartAsync(a.fp, { from: 0, to: sizeOf(BIG[0]) }), v = await C._partTurnForTest(); return [p.messages.length, v === undefined ? 'nothing' : `${(v.messages || []).length} records`]; };
  const TURN = '_partTurn = run.then(() => { }, () => { }); return run; }', copyOf = (to, tag) => { const c = MUT.load('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), TURN, to, tag), tag); c._setTranscriptPoolForTest(pool); return c; };
  const now = await stays(CX), copy = copyOf('_partTurn = run.catch(() => { }); return run; }', 'part-handed-through');   // stale-pins: kept — the red copy's own text
  const was = await stays(copy);
  ok(same(now, [1, 'nothing']) && same(was, [1, '1 records']), 'the turn of the parts holds nothing of the last one once it is home; RED (its value handed through): the last window\'s whole part stays in the hub until the next read', { now, was });
  const failed = async (C) => { const e = await C.readJsonlPartAsync(`${a.fp}.none`, { from: 0 }).then(() => null, (x) => x), v = await C._partTurnForTest(); return [!!e, v === undefined ? 'nothing' : v === e ? 'its error' : typeof v]; };
  const none2 = await failed(CX), held2 = await failed(copyOf('_partTurn = run.then(() => { }, (e) => e); return run; }', 'part-error-handed-through'));
  ok(same(none2, [true, 'nothing']) && same(held2, [true, 'its error']), '…and nothing of one that failed; RED (its error handed through)', { none2, held2 });
}

{
  // WHAT IS KEPT OF A WINDOW: its list, and never a record of the file. A window that closes leaves it until newer ones push it out
  X.told = []; X.small = false;
  const w = world(BIG); HUB.bound(w, false);
  const kept = async (told) => { X.told = told; const F = await HUB.attach(w), rs = F.residentMark; await HUB.all(w, rs); F.shut(); X.told = []; return { rs, bytes: serialize(SS.viewListOf(w.conv, rs)).length }; }, plain = await kept([]), laid = await kept([1, 2, 3, 4].map((n) => card(n, 10 * n)));
  const v = world(SHORT), F = await HUB.attach(v), had = SS.viewListOf(v.conv, F.residentMark); F.shut();
  for (let i = 0; i < 255; i++) SS.noteViewStamp(`view-new-${i}`, `new-${i}`, had.start, { ...had, id: `view-new-${i}`, conv: `new-${i}`, flushAt: new Set() });
  const stays = SS.viewListOf(v.conv, F.residentMark) === had; for (let i = 255; i < 512; i++) SS.noteViewStamp(`view-new-${i}`, `new-${i}`, had.start, { ...had, id: `view-new-${i}`, conv: `new-${i}`, flushAt: new Set() });
  ok(plain.bytes < 4096 && laid.bytes - plain.bytes < 4 * 2048 && laid.rs !== plain.rs, `what is kept of a window over a file of ${Math.round(fs.statSync(w.fp).size / 1024)} KiB: ${plain.bytes} bytes, and ${Math.round((laid.bytes - plain.bytes) / 4)} for each card of the hub's laid in it`, { plain: plain.bytes, laid: laid.bytes });
  ok(stays && SS.viewListOf(v.conv, F.residentMark) === null, 'a window takes two of the 512 places, its id\'s and its mark\'s: a closed one\'s list stands while 255 newer windows are opened. Looked at then, it is the newest again, and 257 more push it out', stays);
}

console.log('§4 a search places its hits in the window\'s own list');
const finds = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null;
  const recs = [...BIG.slice(0, 300), typed('where does the ferry land', 600), ...BIG.slice(300), typed('the ferry again', 700)], w = world(recs), r = {};
  H.bound(w, true);
  const F = await H.attach(w), rs = F.residentMark, k = lineAt(w, H.M.SS.viewStampOf(w.vid).stamp.byte), mm = await listOf(w, k), want = mm.messages.flatMap((m, i) => (/ferry/.test(J(m.content)) ? [i] : [])).reverse();
  LIVE.set('live-2', { _normalizer: await listOf(w, 0), backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), buffer: '', _historyLoaded: true });
  try {
    H.bound(w, false);
    const own = await H.search(w, 'ferry', rs), old = await H.search(w, 'ferry', null), moved = await H.search(w, 'ferry', `${rs.slice(0, 15)}~${rs.slice(16)}`), live = await H.search({ ...w, vid: 'live-2' }, 'ferry', null);
    Object.assign(r, { want, own: own.hits.map((h) => h.index), old: old.hits.map((h) => h.index), oldWhy: old.why, moved: moved.hits.map((h) => h.index), movedWhy: moved.why, live: live.hits.map((h) => h.index), lines: own.hits.map((h) => h.line), told: [own, old, moved, live].map((x) => x.raw.listMoved === true) });
  } finally { LIVE.delete('live-2'); X.small = false; F.shut(); }
  return r;
};
{
  const g = await finds(HUB);
  ok(g.want.length === 2 && same(g.own, g.want) && g.live.length === 2 && !same(g.live, g.own) && g.live.every(Number.isFinite), 'beside a live conversation whose list begins elsewhere: a window\'s hits say their places in the window\'s list, the live window\'s in its own', g);
  ok(same(g.old, [null, null]) && g.oldWhy.includes('hub-cards') && same(g.moved, [null, null]) && g.movedWhy.includes('hub-cards'), 'a window that hands no mark, and one whose mark is refused: the hits by their lines, no place in any list, and it is said that the hub\'s own cards were not searched', g);
  ok(same(g.told, [false, false, true, false]), 'the one whose mark is refused is told so with its hits, and no other', g.told);
  const join = await red('join-by-the-live-list', { 'src/transcript-service.js': [['v = ownsItsList(ref, { rs, sid }) ? await ownView(ref, rs, sid) : await view(ref);', 'v = await view(ref);']] }, finds);   // stale-pins: kept — the red copy's own text
  ok(!join.threw && !same(join.own, join.want) && same(join.own, join.live), 'RED (as released): a window\'s hits say the live list\'s places', join);
}

console.log('§5 a seeded window');
const seeded = async (H) => {
  sources(H.M.N); X.told = []; X.owedNow = null; SETS['history.rangeCards'] = true;
  try {
    const w = world(BIG); H.bound(w, true);
    let F = null, st = null;
    for (let i = 0; i < 40 && !(st && st.seeded); i++) { if (F) F.shut(); F = await H.attach(w, { seen: true }); st = (H.M.SS.viewStampOf(w.vid) || {}).stamp; if (!(st && st.seeded)) await new Promise((r) => setTimeout(r, 25)); }   // its seed comes inside the bound once the walk is ahead of it
    const rs = F.residentMark, whole = await listOf(w, 0), first = whole.messages.findIndex((m) => m.uuid === w.recs[lineAt(w, st.byte)].uuid), want = whole.messages.slice(first).map((m) => `${m.uuid} ${m.turnIndex}`), told2 = (ms) => ms.map((m) => `${m.uuid} ${m.turnIndex}`);
    grow(w, talk(2, 'since', 900)); H.bound(w, true);
    const p = await H.page(w, rs, 0, 40), tail = told2(F.messages);
    const r = { seeded: !!st.seeded, weighs: serialize(H.M.SS.viewListOf(w.conv, rs)).length, file: fs.statSync(w.fp).size, first, turn: Number(want[0].split(' ')[1]), tail: same(tail, want.slice(-tail.length)), page: same(told2(p.messages || []), want.slice(0, 40)), refused: p.refused || null };
    for (let i = 0; i < 600; i++) H.M.SS.noteViewStamp(`view-else-${i}`, `else-${i}`, { ino: 1, dev: 1, byte: 0 });
    r.after = await H.all(w, rs); F.shut();
    return r;
  } finally { delete SETS['history.rangeCards']; X.small = false; }
};
{
  const g = await seeded(HUB);
  ok(g.seeded && g.weighs < g.file / 20 && g.first > 0 && g.turn > 50 && g.tail && g.page && !g.refused, `a window seeded at its start: its later pages go on counting the turns as its first answer did (the first card is of turn ${g.turn}); its list weighs ${g.weighs} bytes, the seed in it, of a file of ${g.file}`, g);
  ok(g.after === 'resident-moved', 'after a restart its seed is gone: refused as moved, never answered unseeded', g);
  const bare = await red('answered-unseeded', { 'src/transcript-service.js': [['      if (list.seed) seedView(mm, structuredClone(list.seed), list.start);\n', '']] }, seeded);
  ok(!bare.threw && bare.seeded && bare.tail && !bare.page, 'RED (its seed not applied at a page): the turns are counted from one again', { page: bare.page, threw: bare.threw });
}

console.log('§6 the list by itself');
{
  const VL = REAL.VL, hash = (s) => createHash('sha256').update(s).digest('base64url').slice(0, 16), start = { ino: 7, dev: 1, byte: 500, runCut: null };
  const make = (x = {}) => VL.viewList({ id: 'view-c', conv: 'c', start, size: 900, head: { head: 'h', len: 400 }, ...x }), mark = (x, y) => VL.markOf(Object.assign(make(x), y || {}), hash);
  const base = mark();
  ok(base === mark() && new Set([base, mark({ start: { ...start, byte: 501 } }), mark({ start: { ...start, ino: 8 } }), mark({ start: { ...start, dev: 2 } }), mark({ start: { ...start, runCut: 'm:1' } }), mark({ start: { ...start, seeded: true } }), mark({ head: { head: 'i', len: 400 } }), mark({ head: { head: 'h', len: 399 } }), mark({ id: 'view-d' }),
    mark({ recs: [{ j: 1, rec: { a: 1 } }] }), mark({ recs: [{ j: 1, rec: { a: 2 } }] }), mark({ recs: [{ j: 2, rec: { a: 1 } }] }), mark({ hide: true }), mark({ owed: true }), mark({}, { laid: [{ j: 3, key: 'x', c: {} }] }), mark({}, { laid: [{ j: 4, key: 'x', c: {} }] }), mark({}, { laid: [{ j: 3, key: 'y', c: {} }] })]).size === 17, 'every part of what makes a list another one makes its mark another');
  ok(mark({ start: { ...start, byte: 0 } }) === mark({ start: { ...start, byte: 0, seeded: true } }), 'a seed of a list from the file\'s first byte says nothing');
  ok(same(VL.placeIn(base), { byte: 500, len: 400 }) && ['', null, undefined, 5, 'none', base.slice(1), `${base}97`, `${base}.1`, base.replace('.500.', '.0500.'), base.replace('.500.', '.-5.'), base.replace('.500.', '.1e3.'), base.replace('.400', '.4097'), `${base}\n`, base.replace('.500.', `.${'9'.repeat(16)}.`)].every((m) => VL.placeIn(m) === null), 'a place is read from a mark of its exact form alone', ['', 'none', `${base}\n`].map((m) => VL.placeIn(m)));
  const recs = [1, 2, 3], x = { j: 0, rec: 'x' }, y = { j: 2, rec: 'y' }, z = { j: 5, rec: 'z' };
  ok(same(VL.withRecs(recs, [x, y, z]), ['x', 1, 'y', 2, 3, 'z']) && same(VL.withRecs([...recs, 4], [x, y, z]), ['x', 1, 'y', 2, 3, 'z', 4]) && VL.withRecs(recs, []) === recs && same(VL.recsOf(['x', 1, 'y', 2, 3, 'z'], new Set(['x', 'y', 'z'])), [x, y, z]), 'the undelivered ones go back to their own indexes, and one that stood at the end stands before what came since');
  const L = Object.assign(make({ owed: true }), { n: 10, laid: [{ j: 3, key: 'a', c: 1 }, { j: 7, key: 'b', c: 1 }], firsts: new Map([['r5', 5]]) }), laid = () => L.laid.map((c) => `${c.j}${c.key}`).join(' ');
  const one = VL.late(L, [{ key: 'q', c: 2, next: null }, { key: 'p', c: 2, next: 'r5' }, { key: 'o', c: 2, next: 'b' }, { key: 'a', c: 2, next: 'r5' }], 10), after = laid();
  ok(one === true && after === '3a 5p 7o 7b 10q' && L.owed === false && L.rev === 1, `late cards take the place in front of the card they were sent before; one that stands already is not laid twice (${after})`);
  const M = () => Object.assign(make({ owed: true }), { n: 10, laid: [], firsts: new Map([['r5', 5]]) });
  ok(VL.late(M(), [{ key: 'p', c: 2, next: 'r6' }], 10) === false && VL.late(M(), [{ key: 'p', c: 2, next: null }], 9) === false, 'in front of a card no record begins with, or at the end of a list that went on: its place cannot be told');
  const a3 = [[3, 'a']], endAt = (at, hash = 'e') => ({ at, len: 9, hash }), list = (n, x = {}) => ({ laid: (x.laid || a3).map(([j, key]) => ({ j, key })), n, flushAt: new Set(x.at || [6]), owed: !!x.owed, end: 'end' in x ? x.end : endAt(n), state: { of: n }, rev: 0, ends: [[n, n]] }), kept = list(10);
  ok(VL.oneList(kept, list(10)) && VL.oneList(kept, list(10, { end: null })) && [list(10, { end: endAt(11) }), list(10, { end: endAt(10, 'f') }), list(12)].every((x) => !VL.oneList(kept, x) && VL.oneList(kept, x, true)), 'two lists that end at one place of the file are one; one that went farther is, once the file is asked');
  ok([list(9), list(10, { laid: [] }), list(10, { laid: [[3, 'b']] }), list(12, { laid: [...a3, [11, 'n']] }), list(10, { at: [] }), list(12, { at: [6, 12] })].every((x) => !VL.oneList(kept, x) && !VL.oneList(kept, x, true)) && VL.oneList(list(10, { owed: true }), list(10, { owed: true })) && !VL.oneList(list(10, { owed: true }), list(12, { owed: true }), true), '…never where one has a card or a rewind\'s end the other has not, where the kept one went farther, or where the browser\'s cards are owed to two ends');
  const far = list(12), on = VL.goneOn(list(10), far), stay = VL.goneOn(list(10), list(10, { end: endAt(11) }));
  ok(same([on.n, on.state, on.end, on.rev], [12, { of: 12 }, endAt(12), 1]) && on.laid === far.laid && same(on.ends, [[10, 10], [12, 12]]) && same([stay.n, stay.end, stay.rev], [10, endAt(11), 0]), 'the kept list goes on to the later window\'s end, its cards as that one saw them, and an answer under way begins anew');
  const ends1 = MUT.load('src/view-list.js', anchored(read('src/view-list.js'), '  for (const [total, at] of made.ends) noteEnd(kept, total, at);\n', '', 'the ends not carried over'), 'ends-left').goneOn(list(10), list(12)).ends;   // stale-pins: kept — the red copy's own text
  ok(same(ends1, [[10, 10]]), 'RED (the later window\'s ends not carried over): a window that counts as many as that one is taken for one that was never answered', ends1);
  const went = make({ end: endAt(880) }), out = { n: 5, laid: [], state: null }, to = [endAt(700), null, endAt(880, 'f'), endAt(900)].map((end) => { VL.commit(went, { out, end }); return `${went.end.at}${went.end.hash}`; });
  ok(same(to, ['880e', '880e', '880f', '900e']), 'an answer read to an earlier end than another window of the list since does not set that end back', to);
  const low = make({ end: endAt(880) }); MUT.load('src/view-list.js', anchored(read('src/view-list.js'), '  if (end && !(L.end && L.end.at > end.at)) L.end = end;', '  if (end) L.end = end;', 'the end as the last answer read it'), 'end-set-back').commit(low, { out, end: endAt(700) });   // stale-pins: kept — the red copy's own text
  ok(low.end.at === 700, 'RED (the end as the last answer read it): it is set back', low.end);
  const here = { ino: 7, dev: 1, size: 900, line: true, len: 400, head: 'h', end: 'e' }, E = make({ end: { at: 880, len: 380, hash: 'e' } });
  ok(VL.stillThere(E, here) && VL.stillThere(make(), { ...here, end: null }) && [{ end: 'f' }, { end: null }, { head: 'i' }, { len: 399 }, { line: false }, { size: 899 }, { ino: 8 }, { dev: 2 }].every((x) => !VL.stillThere(E, { ...here, ...x })) && !VL.stillThere(E, null), 'the file is the one the list was read from only where its numbers, its size, the bytes at its place and the ones before its counted end say so');
}

{
  // HOW FAR THE LIST GOES FOR A WINDOW THAT COUNTS SO MANY CARDS (row B-54e3, 主开发 r17127), through the real attach and an ask of a file grown since
  X.told = []; X.small = false;
  const w = world(SHORT), F = await HUB.attach(w), L = SS.viewListOf(w.conv, F.residentMark), size = () => fs.statSync(w.fp).size, was = size(), first = J(L.ends); grow(w, talk(3, 'since', 80));
  const P = await HUB.page(w, F.residentMark, 0, 10), now = size(), VL = REAL.VL, at1 = (n) => { const x = VL.heldBy(L, n); return x === L ? 'all' : x && x.end.at; };
  ok(first === J([[F.totalCount, was]]) && P.total === F.totalCount + 6 && J(L.ends) === J([[F.totalCount, was], [P.total, now]]), 'the attach and each answer note how far the file was read when they counted so many cards', { first, ends: L.ends, total: P.total });
  ok(same([F.totalCount, F.totalCount + 1, P.total, String(P.total + 5), F.totalCount - 1, undefined, '', 'x', -1].map(at1), [was, was, now, now, null, 'all', 'all', 'all', 'all']) && VL.heldBy(null, 5) === null, 'a window that counts as many: that far, cards that came late in its count; fewer than any answer counted: not known; no count: the list itself');
  F.shut();
  const M = VL.viewList({ id: 'v', conv: 'c', start: { ino: 1, dev: 1, byte: 0 }, head: { head: 'h', len: 1 } }), out = { n: 1, laid: [], state: null };
  for (const [total, end] of [[9, 90], [5, 50], [9, 80], [9, 95], [7, 70]]) VL.commit(M, { out, end: { at: end, len: 1, hash: 'e' }, total }); const laid = J(M.ends); VL.commit(M, { out }); for (let i = 0; i < 300; i++) VL.commit(M, { out, end: { at: 100 + i, len: 1, hash: 'e' }, total: 10 + i });
  ok(laid === J([[5, 50], [7, 70], [9, 80]]) && M.ends.length === 256 && M.ends[0][0] === 54 && M.ends.at(-1)[1] === 399, 'one count twice: the nearer place; an answer that comes home late stands at its count; two hundred and fifty-six are kept', [laid, M.ends.length, M.ends[0]]);
  // A CARD THAT CAME LATE is in the window's count and in every answer's: a window answered at five cards, the list since gone on to six, says six once the card has come, and holds what the five held
  const W = VL.viewList({ id: 'v', conv: 'c', start: { ino: 1, dev: 1, byte: 0 }, head: { head: 'h', len: 1 } }); for (const [total, end] of [[5, 50], [6, 60]]) VL.commit(W, { out: { n: total, laid: [], state: null }, end: { at: end, len: 1, hash: 'e' }, total });
  W.firsts = new Map([['m2', 2]]); const card1 = { key: 'b1', c: { id: 'b1' }, next: 'm2' }, went = [VL.late(W, [card1], 5), VL.late(W, [card1], 6)], far = (n) => { const x = VL.heldBy(W, n); return x && x.end.at; };
  ok(same(went, [true, true]) && same(W.ends, [[6, 50], [7, 60]]) && same([5, 6, 7].map(far), [null, 50, 60]), 'a late card, sent to two windows of one list, counts once in every answer: neither window is taken for one that was answered farther on', [went, W.ends]);
}

console.log('§7 who is handed no mark, and the page\'s half');
{
  X.told = []; X.small = false;
  const w = world(SHORT), none = await HUB.attach({ ...w, conv: sess(), vid: 'view-none' }), paired = await HUB.attach(w, { host: 'a-machine' }), plain = await HUB.attach(w);
  ok([none, paired, plain].every((x) => x.type === 'attached') && paired.totalCount === plain.totalCount && !('residentMark' in none) && /^\d{1,16}$/.test(paired.residentMark) && typeof plain.residentMark === 'string' && !/^\d+$/.test(plain.residentMark), 'a conversation with no file here is handed no mark; a window of a file of this machine its list\'s, with no setting asked; a paired machine\'s the time its copy was read, which names no list (row B-1309, step A3)', [none, paired, plain].map((x) => [x.type, x.totalCount, x.residentMark || null]));
  for (const x of [none, paired, plain]) x.shut();
  ok((await REAL.TS.ownListOf({ id: 'v', conv: w.conv, cwd: CWD, stamp: null })) === null, 'a reader that makes no stamp (every other harness\'s): no list to name');
  const CV = read('src/lib/chat-view.js'), CP = read('src/lib/chat-place.js'), CS = read('src/lib/chat-search.js'), SL = read('src/lib/session-lifecycle.js'), said = 'This window lost its place in the history, so it is drawn again from the newest messages.';
  const half = {
    page: CV.includes("if (askedWith) { query.set('rs', askedWith); query.set('sid', String(this._residentSid || this.sessionId || '')); }"), map: CV.includes("&turnmap=1${host ? `&host=${encodeURIComponent(host)}` : ''}${!host && !this._readOnly ? `&historyFloor=${HISTORY_FLOOR}` : ''}${this._ofAgent ? '&by=agent' : ''}${askedWith ? this._gapSidQ() : ''}`, askInit("),
    lines: CV.includes("_gapSidQ() { const sid = (this._residentMark && this._residentSid) || this.sessionId; return sid ? `&sid=${encodeURIComponent(sid)}${this._residentMark ? `&rs=${encodeURIComponent(this._residentMark)}&held=${this._total || 0}` : ''}` : ''; }"),
    search: CS.includes("const own = typeof this._listMark === 'function' ? this._listMark() : null; if (own) { base.set('rs', own); const at = typeof this._listSid === 'function' ? this._listSid() : null; if (at) base.set('sid', at); }") && CV.includes('listMark: () => this._residentMark || null, listSid: () => this._residentSid || null,'),
    searchTakes: CS.includes("if (own && data && data.listMoved && typeof this._listMoved === 'function') this._listMoved(own);") && CV.includes('listMoved: (mark) => this._residentMoved(mark),'),
    // the id the list is kept under: a window whose session ended is drawn as a view under the view's id, and the cards that come late to that list are drawn there
    itsId: CV.includes("this._residentSid = this._residentMark && typeof msg.sessionId === 'string' ? msg.sessionId : null;") && CV.includes("if (msg.type === 'msg' && msg.sessionId !== sessionId && this._residentSid === msg.sessionId) { this._onLiveOp(msg); return; }"),
    answered: CV.includes('if (askedWith && data && askedWith === this._residentMark) this._residentAnswered();') && CV.includes('if (askedWith && d && Array.isArray(d.turns) && !d.notLoaded) this._residentAnswered();'),
    sameSlab: CV.includes("cur[off + i]?.id === m?.id)) { if (!this._residentMark) this._noteResidentMark(msg); return false; }"),
    takes: CV.includes("data.refused === 'resident-moved') { this._residentMoved(askedWith);"), mapTakes: CV.includes("if (askedWith !== (this._residentMark || null) || copies !== (this._copyRedraws || 0)) return; if (d && d.refused === 'resident-moved') { this._residentMoved(askedWith); return; }"),
    late: /_residentMoved\(askedWith = this\._residentMark \|\| null\) \{\n\s*if \(askedWith !== \(this\._residentMark \|\| null\)\) return;/.test(CV), rescue: CV.includes('this.sessionId = viewId;\n      this._noteResidentMark(msg);'), saidTwice: CV.includes('if (soon || this._residentRefused === this._residentMark) {'),
    jumpsDrop: CV.includes("if (movesAsked !== this._residentGen) { this._trace('jumpToIndex:moved'") && CV.includes("if (movesAsked !== this._residentGen) { this._trace('jumpToBottom:moved'"),
    whereReplaced: CV.includes('const replaced = !!(msg.messages?.length && this._reloadViewSlab(msg));') && CV.includes('if (replaced || !msg.historyNotLoaded) this._residentMovedFor = null;') && /this\._noteResidentMark\(msg\);[^\n]*\n\s*this\.loadHistory\(msg\.messages, msg\.totalCount, false, \{ chatStatus: msg\.chatStatus \}\);/.test(CV) && /this\._layViewSlab\(msg\);[^\n]*\n\s*return true;/.test(CV),
    beforeDraw: SL.split('chatView._noteResidentMark?.(msg);').length === 3 && ['chatView.loadHistory(msg.messages, msg.totalCount, msg.isStreaming, msg);', 'chatView.loadHistory(msg.messages, msg.totalCount, false, { chatStatus: msg.chatStatus });'].every((draw) => { const at = SL.indexOf(draw), note = SL.lastIndexOf('chatView._noteResidentMark?.(msg);', at); return note > 0 && at - note < 1200; }),
    words: CV.split(said).length === 2 && CP.split(said).length === 2 && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(J(said))) };
  ok(Object.values(half).every(Boolean), 'the page sends the mark it was handed with every page, its map, its older lines and its search, notes it before each draw, and takes a refusal once a mark, a late one never, in the one sentence of three languages', half);
}
{
  // …and a Codex window through the same attach: its reader makes no stamp of a place in a file
  const id = '019a6e00-0000-7000-8000-0000000c51de', dir = path.join(HOME, '.codex', 'sessions', '2026', '12', '23'), item = (k, role, text) => ({ timestamp: at(k), type: 'response_item', payload: { type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }] } });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `rollout-2026-12-23T06-00-00-${id}.jsonl`), [{ timestamp: at(0), type: 'session_meta', payload: { id, timestamp: at(0), cwd: CWD, originator: 'codex_cli_rs', cli_version: '0.153.0' } }, item(1, 'user', 'one step'), item(2, 'assistant', 'done'), item(3, 'user', 'and one more'), item(4, 'assistant', 'done too')].map(J).join('\n') + '\n');
  const w = { conv: id, vid: `view-codex-${id}` }, F = await HUB.attach(w, { backend: 'codex', claudeSessionId: undefined }), page = await HUB.page(w, null, 0, 10, { backend: 'codex', sid: w.vid }), asked = await HUB.page(w, `${'a'.repeat(16)}.0.400`, 0, 10, { backend: 'codex' });
  ok(F.type === 'attached' && F.totalCount >= 4 && !('residentMark' in F) && (page.messages || []).length === F.totalCount && !page.refused, 'a Codex window: drawn, handed no mark, and its pages come without one', { type: F.type, n: F.totalCount, mark: F.residentMark || null, page: (page.messages || []).length });
  ok(asked.refused === 'resident-moved' && asked.messages.length === 0, '…and a mark of any form asked for it is refused by name, never answered from a list it does not name', asked);
  F.shut();
  const c = sess(), cp = SS.transcriptPathOf(c, CWD); fs.mkdirSync(path.dirname(cp), { recursive: true }); fs.writeFileSync(cp, SHORT.map(J).join('\n') + '\n');
  const AM = mod('src/acp-message-manager.js'), claude = new SS.SessionMessages({ backend: 'claude', backendSessionId: c, claudeSessionId: c, cwd: CWD, buffer: '' }, null, { buffersDir: BUF, permissionModes: ['default'] }), readers = { codex: new CXS.CodexSessionMessages({ backend: 'codex', backendSessionId: id, cwd: CWD, buffer: '' }, undefined, { buffersDir: BUF }), acp: new AM.AcpSessionMessages({ backend: 'gemini', mode: 'chat', buffer: '' }, 'w-acp', { buffersDir: BUF }) };
  const says = (x) => { const n = x.raw().length; return [n > 0, typeof x.readOwn === 'function', !!x._residentStart, typeof x.listEnd === 'function']; }, said = [claude, readers.codex, readers.acp].map(says);   // each once it has read
  ok(same(said, [[true, true, true, true], [true, false, false, false], [false, false, false, false]]), 'neither the Codex reader, its file read, nor the one of every ACP program, which has no file here, says a place its list begins at, so none of their windows is given a mark; the one of Claude\'s files does', said);
}

console.log('§8 the list is the hub\'s alone (主开发 r17084): a machine\'s agent has no such file, never asks for it, and is never asked by one');
{
  // The device bundle carries src/session-store.js and src/transcript-service.js, and not src/view-list.js (scripts/test-architecture.mjs §107): there src/hub-pool.js hubOnly answers null. A closed world whose
  // list file is nothing IS that agent. Each question its door takes (src/agentd/agentd.js transcript-op), by a hub of today and by one from before «a record is read once», is answered as with the file there
  const w = world(SHORT), MARK = `${'a'.repeat(16)}.0.400`, HP = mod('src/hub-pool.js'), NOTHING = { 'src/view-list.js': [['module.exports = {', 'module.exports = null; void {']] };
  ok(HP.hubOnly('view-list.js') === REAL.VL && HP.hubOnly('no-such-file.js') === null, 'a file only the hub uses: its exports where it stands beside the code, null where it does not');
  const agentOf = (M) => M.TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new M.SS.SessionMessages(x, undefined, { everyPlace: !(x && x.once) }), hosts: null });   // as the agent makes it
  const file = async (svc, r, ask, none) => { const g = await svc.gapInfo(r); return g.fp ? ask(g) : none; };
  const ASKS = { page: (v, r) => v.page(r, { offset: 3, limit: 12 }), newest: (v, r) => v.page(r, {}), turnmap: (v, r) => v.turnmap(r), searchIndexed: (v, r) => v.searchIndexed(r, 'question 7'), status: (v, r) => v.status(r), taskState: (v, r) => v.taskState(r), gapInfo: (v, r) => v.gapInfo(r),
    gapSlab: (v, r) => v.gapSlabHere(r, { fromLine: 0, toLine: 12, snap: true }), searchFull: (v, r) => file(v, r, (g) => v.searchFull(r, g.fp, 'question 7'), 'no file'), fullTurnmap: (v, r) => file(v, r, (g) => v.fullTurnmap(r, g.fp, g.gap), 'no file'), picture: (v, r) => v.pictureHere(r, { agent: null, key: 'w-1', n: 0 }), folds: (v, r) => v.foldsHere(r, { q: { kind: 'turnsIn', from: 0 } }) };
  const answers = async (M) => { const out = {}; for (const once of [true, false]) for (const [k, ask] of Object.entries(ASKS)) { try { out[`${k}, ${once ? 'today' : 'before'}`] = J(await ask(agentOf(M), { backend: 'claude', sessionId: w.conv, cwd: CWD, once })) || 'nothing'; } catch (e) { out[`${k}, ${once ? 'today' : 'before'}`] = `threw ${e && (e.code || e.message)}`; } } return out; };
  const marked = async (M) => { try { const a = await agentOf(M).page({ backend: 'claude', sessionId: w.conv, cwd: CWD }, { offset: 0, limit: 5, rs: MARK, sid: w.vid }); return `${a.refused} ${a.messages.length}`; } catch (e) { return `threw ${e && e.name}`; } };
  const there = await answers(REAL), without = await red('no-list-file', NOTHING, async (H) => ({ gone: H.M.VL, all: await answers(H.M), marked: await marked(H.M) }));
  const off = Object.keys(there).filter((k) => without.all && there[k] !== without.all[k]);
  ok(without.gone === null && !without.threw && off.length === 0 && Object.values(there).every((x) => !x.startsWith('threw') && x !== 'nothing'), `its ${Object.keys(ASKS).length} questions, by a hub of today and by an older one: each answered without that file as with it`, { off, there: off.map((k) => there[k].slice(0, 160)), threw: without.threw || Object.entries(there).filter(([, x]) => x.startsWith('threw') || x === 'nothing') });
  const bareAsk = await red('no-list-file-unasked', { ...NOTHING, 'src/transcript-service.js': [["    if (!VL || r.host || typeof sid !== 'string'", "    if (r.host || typeof sid !== 'string'"]] }, (H) => marked(H.M));   // stale-pins: kept — the red copy's own text
  ok(without.marked === 'resident-moved 0' && bareAsk === 'threw TypeError', `…and an ask that names a window's list is refused there by that name; RED (the file taken for there): ${bareAsk}`, { marked: without.marked, bareAsk });
  // …and no hub asks one so: what is sent to an agent of any age names no window's list, though the ask of the page did
  const conv = sess(), sentTo = async (caps, TS = REAL.TS) => {
    const sent = [], svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), hosts: { deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: caps } }), transcriptOp: async (m, r, q = {}) => { sent.push(J([m, r, q])); return { messages: [], total: 0, turns: [], matches: [], gap: null, hasFile: false }; } }) } });
    const ref = { backend: 'claude', sessionId: conv, cwd: CWD, host: 'shed' }, by = { rs: MARK, sid: w.vid };
    for (const ask of [() => svc.page(ref, { offset: 0, limit: 5, ...by }), () => svc.turnmap(ref, by), () => svc.searchIndexed(ref, 'lamp', by)]) { try { await ask(); } catch { } }
    return `${sent.length} asked, ${sent.filter((x) => x.includes(MARK) || x.includes(w.vid)).length} named`;
  };
  SS.noteHostUnanswered(conv, 'unreadable', 'shed');   // no copy of it stands here: the agent of any age is what there is to ask
  const OLD = ['transcript-op'], NEW = ['transcript-op', 'gap-snap', 'gap-parts', 'read-once'], tells = MUT.load('src/transcript-service.js', anchored(read('src/transcript-service.js'), "tryDevice(r0, 'page', { offset, limit, untilUuid })", "tryDevice(r0, 'page', { offset, limit, untilUuid, rs, sid })", 'the mark sent on'), 'mark-sent-on');
  const sent = [await sentTo(OLD), await sentTo(NEW), await sentTo(NEW, tells)];
  ok(sent[0] === '3 asked, 0 named' && sent[1] === sent[0] && sent[2] === '3 asked, 1 named', `an old agent and one of today are asked the page, the map and the search, and none is told of a window's list (${sent[0]}; ${sent[1]}); RED (sent on): ${sent[2]}`, sent);
}
CX.wireFirstLoad({});
report();
