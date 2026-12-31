#!/usr/bin/env node
// test-view-opens-short.mjs — FAST (in-process + the real transcript pool's worker): VIEW HISTORY OPENS FROM THE NEWEST PART OF A LONG CONVERSATION (主开发 r19447, r19478; lane lg-vault-file,
// row B-512b). Before its answer eight MiB of the file are read, as before a live window's; where that part does not hold the newest screen, or cannot be counted by, the whole tail is, once more.
//   §1 a file past twelve MiB: one read, of its newest part; every page, the map and the total are the window's own list, and no ask behind it reads the whole tail either
//   §2 the file grows under the open window: by a little, and by more than is folded in (the whole tail is read once then, and never again a part at every ask)
//   §3 one no and it is whole: fewer cards than a window begins with, a message no record is known to have, no list of its own; the switch off; a paired machine's
//      cards of the hub's own from before that part are none of the screen; a part nobody can place; a second read that is refused
//   §3b beside a window that holds the newest part: who asks for the whole tail, what a status is read from, a restart of the hub
//   §4 a window that waited for its history asks for the same part; one that was closed while the whole was read is drawn nothing
//   §5 the first page of a conversation that is resumed: from the newest part too, its status and its map with it; each later ask by position names that list, and one of another list is refused by name (主开发 r19488); the search names it too: a hit's place is a place in it
//   §6 its file cannot be read for a while: the window drawn again keeps that part and its name; what is kept of a file that went on has a name of its own, and is no list read later (last: the store asks a refused file again by itself, and that read is nobody's here)
// Its world, the hub's own roads over made-up transcripts, and how a red is made: scripts/lib/view-own-read-world.mjs.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { ok, report, read, mod, J, bare, HANDED, SS, BUF, CWD, X, T0, uid, said, typed, talk, sizeOf, world, grow, lineAt, faces, same, listOf, of, LIVE, MUT, red, HUB, sources, card } from './lib/view-own-read-world.mjs';

const MB = 1048576, KEEP = 8 * MB, OVER = 12 * MB;
const LOAD = mod('src/server/short-load.js'), TRIM = mod('src/server/history-trim.js');
const PAD = 'a line of the log the tool printed while it worked. '.repeat(800);
const used = (k) => { const r = said(`msg_used_${k}`, 'the last answer', k); r.message.usage = { input_tokens: 9, output_tokens: 9 }; return r; };   // what a status says stands in the newest part
const LONG = [...talk(330, 'early', 0, PAD), ...talk(60, 'late', 1000), used(1200)];
ok(LONG.reduce((n, r) => n + sizeOf(r), 0) > OVER + MB && LONG.reduce((n, r) => n + sizeOf(r), 0) < 32 * MB, 'premise: a file past twelve MiB, and one a whole load has from its first line');

/** the reads of the file's end since `X.asked` was emptied, in their order: 'short' or 'whole'; and those of a part of it for one window's list */
const reads = () => X.asked.filter((x) => x.payload && x.payload.entry && !x.payload.token).map((x) => (x.payload.short ? 'short' : 'whole'));
const parts = () => X.asked.filter((x) => x.payload && x.payload.part && !x.payload.token).length;
const begin = (H, w) => ((H.M.SS.viewStampOf(w.vid) || {}).stamp || {}).byte;
/** its windows closed, and its file with them: each is many MiB */
const end = (w, ...open) => { for (const F of open) F.shut(); fs.rmSync(w.fp, { force: true }); };
const refuses = () => Promise.reject(Object.assign(new Error('the reader is away (a stand-in)'), { status: 503, code: 'stand-in' }));   // the reader takes this file no more (a worker that is not there at all has its work done in slices on the hub's own thread: that is no refusal)
/** a read of the file's end, by either of its roads: in pages, or in one piece where the paged one gave up */
const endAsk = (op, q) => !!q && !q.token && (q.entry === true || op === 'jsonlTail'), wholeAsk = (op, q) => endAsk(op, q) && !q.short;
const clean = (H) => { sources(H.M.N); X.told = []; X.owedNow = null; X.small = false; X.standIn = null; X.asked = []; };

console.log('§1 its newest part, and nothing else');
const opens = async (H) => {
  clean(H);
  const w = world(LONG), F = await H.attach(w), first = reads(), rs = F.residentMark, byte = begin(H, w), k = lineAt(w, byte), mm = await listOf(w, k), T = of(mm);
  const r = { first, byte, kept: fs.statSync(w.fp).size - byte, k, total: F.totalCount, want: T.length, tail: same(faces(F.messages), T.slice(-F.messages.length)), shown: F.messages.length, mark: typeof rs };
  X.asked = [];
  const top = await H.page(w, rs, 0, 40), map = await H.map(w, rs), all = await H.all(w, rs);
  Object.assign(r, { top: same(faces(top.messages), T.slice(0, 40)), map: same(map.turns, JSON.parse(J(mm.turnMap()))), all: same(all, T), behind: reads(), parts: parts() });
  end(w, F);
  return r;
};
{
  const g = await opens(HUB);
  ok(J(g.first) === '["short"]' && g.k > 0 && g.kept <= KEEP && g.kept > KEEP - MB && g.shown >= 50, `one read before the answer, of ${g.kept} bytes of the file's end: the list begins at line ${g.k}`, g);
  ok(g.mark === 'string' && g.total === g.want && g.tail && g.top && g.map && g.all, `every position of its ${g.want} cards, the map and the total are the list that begins there`, g);
  ok(!g.behind.includes('whole') && g.parts === 0, 'and none of its asks read the whole tail after all', g);
  const old = await red('opens-whole', { 'src/ws-handler.js': [['const short = SHORT.viewWants(data);', 'const short = false;']] }, opens);
  ok(!old.threw && J(old.first) === '["whole"]' && old.k === 0, 'RED (as it was): the whole tail is read before the window is answered', old);
  const later = await red('pages-read-whole', { 'src/session-store.js': [['...(list.start.short === true ? { short: true } : {}), ', '']] }, opens);
  ok(!later.threw && later.all && later.behind.includes('whole'), 'RED (its pages ask for the whole tail): the first of them reads it all the same', later);
}

console.log('§2 the file grows under the window');
const grows = async (H) => {
  clean(H);
  const w = world(LONG), F = await H.attach(w), rs = F.residentMark, k = lineAt(w, begin(H, w)), r = {};
  const asks = async (word) => { X.asked = []; const T = of(await listOf(w, k)), a = await H.page(w, rs, 0, 30), b = await H.page(w, rs, T.length - 20, 50); r[word] = { ok: same(faces(a.messages), T.slice(0, 30)) && same(faces(b.messages), T.slice(-20)) && a.total === T.length, reads: reads(), parts: parts(), said: [a.refused, b.refused] }; };
  grow(w, [...talk(40, 'more', 2000, PAD), used(2100)]); await asks('little');
  grow(w, [...talk(230, 'much', 3000, PAD), used(3500)]); await asks('much'); await asks('again');
  end(w, F);
  return r;
};
{
  const g = await grows(HUB);
  ok(g.little.ok && g.little.reads.every((x) => x === 'short') && g.little.parts === 0, 'by two MiB: they are taken on, and every page is the window\'s own', g);
  ok(g.much.ok && g.much.reads.filter((x) => x === 'whole').length === 1 && g.much.parts === 0 && g.again.ok && g.again.reads.length === 0 && g.again.parts === 0, 'by nine more, so that the newest part begins behind the list: the whole tail once, and the next ask reads nothing', g);
  const each = await red('a-part-each-time', { 'src/session-store.js': [['if (tail && tail.short && tail.spanStart > from) {', 'if (false) {']] }, grows);
  ok(!each.threw && each.much.ok && each.again.ok && each.much.parts + each.again.parts >= 3, 'RED (the newest part kept): what lies between is read at every ask again', each);
}

console.log('§3 one no, and it is whole');
/** one conversation opened, and what of it the window holds; `standIn`, the frame's own fields and a rule of src/server/short-load.js in place of the hub's as the scene says */
const opened = async (recs, { frames = null, standIn = null, x = {}, rule = null, H = HUB } = {}) => {
  clean(H);
  const w = world(recs), file = path.join(BUF, HANDED.DIRNAME, `${w.conv}.json`), was = LOAD.viewWhy;
  if (frames) { fs.writeFileSync(file, J({ frames })); await HANDED.warm([w.conv], { dir: BUF }); }
  X.standIn = standIn; X.asked = []; if (rule) LOAD.viewWhy = rule;
  try {
    const F = await H.attach(w, x), first = reads(), rs = F.residentMark; X.standIn = null;
    const at = Math.max(0, F.totalCount - 5), page = await H.page(w, rs || null, at, 5), got = { reads: first, total: F.totalCount, mark: typeof rs, k: lineAt(w, begin(H, w)), page: same(faces(page.messages).map((c) => c.replace(/^\S* /, '')), faces(F.messages.slice(-5)).map((c) => c.replace(/^\S* /, ''))), lost: F.messages.concat((await H.page(w, rs || null, 0, 100000)).messages).some((m) => J(m).includes('never delivered')) };
    got.want = (await listOf(w, got.k)).messages.length; end(w, F);
    return got;
  } finally { LOAD.viewWhy = was; X.standIn = null; if (frames) { fs.rmSync(file, { force: true }); await HANDED.warm([w.conv], { dir: BUF }); } }
};
const ruleOf = (tag, from, to) => MUT.load('src/server/short-load.js', anchored(read('src/server/short-load.js'), from, to, tag), tag, { esm: false }).viewWhy;
{
  const HUGE = [...Array.from({ length: 6 }, (_, i) => [typed(`one long paste ${i}. ${PAD.repeat(62)}`, 10 * i), said(`msg_h_${i}`, `answer ${i}`, 10 * i + 1)]).flat(), used(100)];
  ok(HUGE.reduce((n, r) => n + sizeOf(r), 0) > OVER, 'premise: a dozen cards, past twelve MiB');
  const g = await opened(HUGE), bare = await opened(HUGE, { rule: ruleOf('few-is-enough', "above && !(above() > 0) ? 'few' : null", 'null') });
  ok(J(g.reads) === '["short","whole"]' && g.total === g.want && g.total >= 12 && g.k === 0 && g.page && g.mark === 'string', 'fewer cards than a window begins with: the whole tail, read once more, and all of them are there', g);
  ok(J(bare.reads) === '["short"]' && bare.total < g.total, 'RED (that part taken all the same): the window begins with the few that stand in it', bare);
}
{
  const frame = { msgId: 'lost-1', state: 'undelivered', at: T0 + 20500, copy: J({ type: 'user', message: { role: 'user', content: 'never delivered: the third question' }, msgId: 'lost-1', cliUuid: uid(), _fromWebui: true, webui_copy: true, timestamp: new Date(T0 + 20500).toISOString() }) };
  const g = await opened(LONG, { frames: [frame] }), deaf = await opened(LONG, { frames: [frame], rule: ruleOf('unsaid-unheard', "stamp.unsaid ? 'lost' : ", '') });
  ok(J(g.reads) === '["short","whole"]' && g.k === 0 && g.lost && g.page, 'a message handed over before that part, of which no record is known: the whole tail says that it never came, and the window shows it', g);
  ok(J(deaf.reads) === '["short"]' && !deaf.lost, 'RED (not asked): nobody is told that it never came', deaf);
}
{
  const no = () => Promise.reject(mod('src/safe-fs.js').noWorkerRefusal('the transcript reader')), away = (op) => (op === 'viewHead' ? no() : undefined);
  const g = await opened(LONG, { standIn: away }), blind = await opened(LONG, { standIn: away, rule: ruleOf('no-list-is-one', "!list ? 'no-list' : ", '') });
  ok(J(g.reads) === '["short","whole"]' && g.mark === 'undefined' && g.page, 'its place in the file cannot be asked, so it is handed no mark: its pages count in the whole tail\'s list, and so does the window', g);
  ok(J(blind.reads) === '["short"]' && !blind.page, 'RED (drawn of that part with no list of its own): a page by its place is another card', blind);
}
{
  const set = (v) => TRIM.wire({ activeSessions: LIVE, serverSetting: (k) => (k === 'history.openNewest' ? v : undefined) });
  set(false); const off = await opened(LONG), word = LOAD.viewWants({ sessionId: 'view-1' }); set(undefined);
  ok(J(off.reads) === '["whole"]' && off.k === 0 && word === false, 'the switch off: the whole tail at once, and one read', off);
  ok(LOAD.viewWants({ sessionId: 'view-1' }) === true && LOAD.viewWants({ sessionId: 'view-1', host: 'box' }) === false && LOAD.viewWants({}) === false, 'a paired machine\'s conversation, or a window with no name: their pages count in the whole tail\'s list, so it is read');
}

{
  // fifteen cards of browser sessions from before that part stand in front of its forty-odd, and the window's fifty would begin among them. (Each paste is answered: a list that begins inside its file begins at a turn, so one long run of pastes would stand above it whole)
  const PASTES = [...Array.from({ length: 22 }, (_, i) => [typed(`one paste ${i}. ${PAD.repeat(15)}`, 2 * i), said(`msg_read_${i}`, `read ${i}`, 2 * i + 1)]).flat(), ...talk(10, 'then', 100), used(200)];
  const heap = async (H, taken = false) => { clean(H); const w = world(PASTES), cards = Array.from({ length: 15 }, (_, i) => card((i + 1).toString(16), i % 8)), was = LOAD.viewWhy, why = []; X.told = cards; X.asked = []; LOAD.viewWhy = (s, o) => { const y = taken ? null : was(s, o); why.push([y, o.above ? o.above() : null, o.list ? [o.list.laid.length, o.list.total ?? null] : null]); return y; }; try { const F = await H.attach(w), k = lineAt(w, begin(H, w)), r = { reads: reads(), total: F.totalCount, k, first: (F.messages[0] || {}).noticeKind || (F.messages[0] || {}).role, shown: F.messages.length, why, want: (await listOf(w, k, { cards })).messages.length }; end(w, F); return r; } finally { LOAD.viewWhy = was; X.told = []; } };
  const part = await heap(HUB, true); ok(part.reads.join() === 'short' && part.k > 0 && part.first === 'browser-session' && part.shown === 50 && part.total > 52 && part.total - 15 < 50, 'premise: that part taken all the same has fewer cards of its own than a window begins with, and more with the fifteen in front', part);
  const g = await heap(HUB), counted = await red('heap-counts', { 'src/ws-handler.js': [[' - (list.drawn ? list.drawn.out.laid.filter((x) => x.j === 0).length : 0)', '']] }, heap);
  ok(J(g.reads) === '["short","whole"]' && g.total === g.want && g.k === 0 && g.why.at(-1)[1] <= 0, 'the hub\'s own cards from before that part are no part of the newest screen: the whole tail', g);
  ok(!counted.threw && J(counted.reads) === '["short"]' && counted.total === counted.want && counted.total < g.total && counted.why.at(-1)[1] > 0, 'RED (counted with it): the window begins with a heap of old cards, and the messages that stand there are not in it', counted);
}
{
  // the part\'s place is not known, for its entry is not kept: a stand-in for a cache that did not admit it
  const placeless = async (H) => opened(LONG, { H }), M = [['    if (!lead) return;\n    const { entry, cut } = lead,', '    if (!lead || lead.entry.short) return;\n    const { entry, cut } = lead,']];
  const g = await red('no-place', { 'src/session-store.js': M }, placeless), was = LOAD.viewWhy; LOAD.viewWhy = ruleOf('place-unasked', "if (!stamp) return read ? 'no-place' : null;", 'if (!stamp) return null;');
  const old = await red('no-place-unasked', { 'src/session-store.js': M }, placeless); LOAD.viewWhy = was;
  ok(!g.threw && J(g.reads) === '["short","whole"]' && g.k === 0 && g.mark === 'string' && g.page, 'where nobody can say where the part begins: the whole tail', g);
  ok(J(old.reads) === '["short"]' && old.mark === 'undefined', 'RED (not asked): it is drawn of that part, with no mark, and its pages count elsewhere', old);
  // the second read is refused: the few cards stand, under the word that not all is loaded
  clean(HUB); const w = world([...Array.from({ length: 6 }, (_, i) => typed(`one long paste ${i}. ${PAD.repeat(62)}`, 10 * i)), used(100)]); X.standIn = (op, q) => (wholeAsk(op, q) ? refuses() : undefined); X.asked = [];
  const F = await HUB.attach(w); X.standIn = null; const said = [F.type, F.historyNotLoaded || null, F.residentMark === undefined]; end(w, F);
  ok(J(said) === '["attached","transcript_reader_restarting",true]', 'the whole tail cannot be read now: said, never the few as the conversation', said);
}

console.log('§3b beside a window that holds the newest part');
const beside = async (H) => {
  clean(H);
  const w = world(LONG), F = await H.attach(w), r = {};
  X.standIn = (op, q) => (endAsk(op, q) ? refuses() : undefined); const p = await H.page(w, null, 0, 10); X.standIn = null;
  r.page = [p.notLoaded || null, (p.messages || []).length, p.total === F.totalCount]; end(w, F);
  return r;
};
{
  const g = await beside(HUB), old = await red('short-for-whole', { 'src/session-store.js': [['this._askedWhole = anew || !(short || today || statusOnly);', 'this._askedWhole = anew;']] }, beside);
  ok(g.page[0] === 'transcript_reader_restarting', 'the reader refuses, and somebody asks for the whole tail: «not loaded yet», for what is kept is the newest part alone', g);
  ok(!old.threw && old.page[0] === null && old.page[2] === true, 'RED (whatever is kept): that part, passed off as the conversation', old);
  // the facts of a list that goes farther up stay when the view\'s part goes
  const facts = async (S) => { S.jsonlCacheClear(); const w = world(LONG), of = () => (S._tailFacts.of(w.conv) || {}).spanStart; await S.warmSessionJsonlAsync(w.conv, CWD); await S.letTailGo(w.conv); const a = of(); await S.warmSessionJsonlAsync(w.conv, CWD, { short: true }); const held = S.jsonlHas(w.conv); await S.letTailGo(w.conv); const b = of(); fs.rmSync(w.fp, { force: true }); return [a, held, b === a ? 'stay' : 'cut', S.jsonlHas(w.conv)]; };
  const kept = await facts(SS), cut = await facts(MUT.load('src/session-store.js', anchored(read('src/session-store.js'), 'const had = whole.short ? _facts.get(id) : null;', 'const had = null;', 'facts-cut'), 'facts-cut'));
  ok(J(kept) === '[0,true,"stay",false]' && J(cut) === '[0,true,"cut",false]', 'what a loaded conversation\'s status is read from goes on from its first line, and the view\'s part is let go; RED: it is cut to eight MiB', { kept, cut });
}
/** the hub was started again under the window, and its map of the file is asked for */
const restarted = async (H) => { clean(H); const w = world(LONG), F = await H.attach(w), rs = F.residentMark, k = lineAt(w, begin(H, w)); for (let i = 0; i < 600; i++) H.M.SS.noteViewStamp(`view-later-${i}`, `later-${i}`, { ino: 1, dev: 1, byte: 0 }); const m = await H.get('g', w, { fullturnmap: 1, sid: w.vid, rs }); end(w, F); return { k, from: m.tailStartLine ?? null, turns: (m.fullTurns || []).length, gap: 'gap' in m ? m.gap : 'none' }; };
{
  const g = await restarted(HUB), old = await red('start-lost', { 'src/routes/sessions.js': [['found = await transcripts.listStart(ref, { rs, sid: req.query.sid });', ';']] }, restarted);
  ok(g.k > 0 && g.from === g.k && g.turns > 300, 'after a restart of the hub its mark still says where it begins: what stands above it is told', g);
  ok(!old.threw && old.gap === null, 'RED (not looked for): «nothing stands above it»', old);
}

console.log('§4 a window that waited, and one that is gone');
const waited = async (H) => {
  clean(H);
  const w = world(LONG), small = world(talk(3, 'small', 0)), F = await H.attach(small), n = F.frames.length; X.asked = [];
  await F.h.message(J({ type: 'history-ask', sessionId: w.vid, viewOnly: true, backend: 'claude', backendSessionId: w.conv, claudeSessionId: w.conv, cwd: CWD }));
  const r = { said: F.frames.slice(n).map((f) => f.type), reads: reads() };
  end(w, F); fs.rmSync(small.fp, { force: true });
  return r;
};
{
  const g = await waited(HUB), old = await red('waits-for-the-whole', { 'src/ws-handler.js': [[', short: !live && SHORT.viewWants(data) });', ' });']] }, waited);
  ok(J(g.said) === '["history-ready"]' && J(g.reads) === '["short"]', 'its history can be read now: one read, of the part its window will be drawn from', g);
  ok(!old.threw && old.reads.includes('whole'), 'RED (the whole tail asked for): it waits for thirty-two MiB to be told that they can be read', old);
}
/** …closed in the turn in which the whole tail is asked for */
const gone = async (H) => {
  clean(H);
  const HUGE = [...Array.from({ length: 6 }, (_, i) => typed(`one long paste ${i}. ${PAD.repeat(62)}`, 10 * i)), used(100)], w = world(HUGE), small = world(talk(3, 'small', 0)), F = await H.attach(small);
  X.standIn = (op, q) => { if (q && q.entry && !q.token && !q.short) { F.sock.readyState = 3; F.frames.push({ type: 'error', closed: true }); } return undefined; };
  await H.attach(w, {}, F); X.standIn = null;
  const r = { closed: F.frames.some((f) => f.closed), drawn: F.frames.some((f) => f.type === 'attached' && f.sessionId === w.vid) };
  end(w, F); fs.rmSync(small.fp, { force: true });
  return r;
};
{
  const g = await gone(HUB), on = await red('drawn-for-nobody', { 'src/ws-handler.js': [['list = ws.readyState === WS_OPEN ? await draws() : null;', 'list = await draws();'], ['if (own && ws.readyState !== WS_OPEN) return null;', '']] }, gone);   // stale-pins: kept — the red copy's own text
  ok(g.closed && !g.drawn, 'closed while the whole tail was read: nothing is drawn, and nothing sent', g);
  ok(!on.threw && on.closed && on.drawn, 'RED (never asked whether it still stands): it is drawn for nobody', on);
}
console.log('§5 a conversation that is resumed');
/** the page that pressed Resume: it never attaches, and its first page is an ask of its own while the hub has not loaded the conversation */
const resumed = async (H, { names = 1 } = {}) => {
  clean(H);
  const w = world(LONG), sid = 'live-short', st = fs.statSync(w.fp), s = { mode: 'chat', backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), buffer: '', _normalizer: H.M.N.createMessageManager('claude', sid), _historyLoaded: false }, q = { webuiId: sid, historyFloor: 'history-floor' }, r = {};
  LIVE.set(sid, s);
  try {
    const F = await H.get('m', w, { ...q, withStatus: 1, names }), byte = Number(String(F.inList || '').split('.')[1]), mm = await listOf(w, byte > 0 ? lineAt(w, byte) : 0), T = bare(of(mm));
    Object.assign(r, { reads: reads(), name: F.inList || null, kept: byte > 0 ? st.size - byte : null, total: F.total === T.length, tail: same(bare(faces(F.messages)), T.slice(-F.messages.length)), map: same(F.turnMap, JSON.parse(J(mm.turnMap()))), status: !!F.chatStatus && F.chatStatus.model === 'claude-x' });
    const above = async (x) => { const g = (await H.get('g', w, { info: 1, sid, ...x })).gap; return g ? g.tailStartLine : null; };   // where the older part ends, for this window
    r.above = [await above({ in: F.inList }), await above({}), lineAt(w, byte)];
    /** the search bar's ask, every page of it, by the name of the window's list → each hit: its line, and the card of THIS list that stands at the place it was given (null: it was given none) */
    const finds = async (word) => { const out = []; for (let before = null, more = true; more;) { const p = (await H.search(w, word, null, { sid, in: F.inList, before })).raw; for (const h of p.hits) out.push([h.line, Number.isFinite(h.index) ? String((mm.messages[h.index] || {}).id).replace(/^[^:]*:/, '') : null]); before = p.before; more = p.more; } return out; };
    const twoWords = async () => { X.asked = []; return [await finds('early answer 40.'), await finds('late answer 30.'), reads().includes('whole')]; };
    r.found = await twoWords();
    X.asked = [];
    const at = F.total - 90, ask = (x = {}) => H.get('m', w, { ...q, offset: at, limit: 40, in: F.inList, ...x }), page = await ask();
    Object.assign(r, { page: same(bare(faces(page.messages)), T.slice(at, at + 40)), pageReads: reads() });
    // …a second page's attach loads the hub's list from the file's first line
    Object.assign(s, { _normalizer: await listOf(w, 0), _historyLoaded: true, _residentStart: { ino: st.ino, dev: st.dev, byte: 0 } });
    const other = await ask(), map = await H.get('m', w, { ...q, turnmap: 1, in: F.inList }), own = await ask({ in: `${st.ino}.0` });
    r.beside = await above({ in: F.inList }); r.foundBeside = await twoWords();
    Object.assign(r, { other: [other.refused || null, (other.messages || []).length], map2: map.refused || null, own: own.refused || (own.messages || []).length });
    // …its program ended: that very list can be read again
    LIVE.delete(sid); H.M.SS.jsonlCacheClear(); X.asked = []; const after = await ask(); r.over = await above({ in: F.inList }); r.foundOver = await twoWords(); r.after = [after.refused || same(bare(faces(after.messages)), T.slice(at, at + 40)), reads()];
  } finally { LIVE.delete(sid); end(w); }
  return r;
};
{
  const g = await resumed(HUB);
  ok(J(g.reads) === '["short"]' && /^\d+\.\d+\.s$/.test(g.name) && g.kept <= KEEP && g.total && g.tail && g.map && g.status, 'its first page, its status and its map: one read, of the newest part, and the answer names the list', g);
  ok(g.page && !g.pageReads.includes('whole') && g.after[0] === true && !g.after[1].includes('whole'), 'a page by position that says that name is a page of that list, also when the program has ended', g);
  ok(g.above[0] > 0 && g.above[0] === g.above[2] && g.beside === g.above[0] && g.over === g.above[0] && g.above[1] === null, 'what stands above its list is told by that name: while the hub holds none, when it holds another one, and when the program has ended; RED (no name said): «nothing stands above it»', { above: g.above, beside: g.beside, over: g.over });
  ok(J(g.other) === '["resident-moved",0]' && g.map2 === 'resident-moved' && g.own === 40, 'the hub holds another list of it by now: refused by name, the map too, and nothing of it sent; who names that one is answered', g);
  // the search (its hits' places): one that stands in the list is at its own card there, one above it has a line alone
  const HITS = '[[[81,null]],[[721,"m:msg_late_30"]],false]', LINES = '[[[81,null]],[[721,null]],false]';
  ok(J(g.found) === HITS && J(g.foundOver) === HITS && J(g.foundBeside) === LINES, 'a search says that name too: a hit has its place in that very list, and no more of the file is read for it; while the hub holds another list each hit has its line alone', { found: g.found, beside: g.foundBeside, over: g.foundOver });
  const old = await resumed(HUB, { names: null });
  ok(J(old.reads) === '["whole"]' && old.name === null && old.other[1] === 40, 'a page of before, which names no list: the whole tail, as ever', old);
  const TS = 'src/transcript-service.js', blind = await red('any-list-answers', { [TS]: [['return !!name && name.at !== r.inList.at; };', 'return false; };']] }, resumed);
  ok(!blind.threw && blind.other[0] === null && blind.other[1] === 40, 'RED (never asked whose list answers): forty cards of another place, without a word', blind);
  ok(blind.foundBeside[1][0][1] !== null && blind.foundBeside[1][0][1] !== 'm:msg_late_30', 'RED (the same): and a hit is told the place of another card', blind.foundBeside);
  const deaf = await red('search-knows-no-list', { 'src/routes/sessions.js': [['rs: req.query.rs, inList: req.query.in, host: req.query.host, by: pressOfReq(req), memo: {} };   // one request, one read of its history', 'rs: req.query.rs, host: req.query.host, by: pressOfReq(req), memo: {} };   // one request, one read of its history']] }, resumed);
  ok(!deaf.threw && deaf.found[2] && deaf.found[1][0][1] !== 'm:msg_late_30' && deaf.found[1][0][1] !== null, 'RED (as it was: the search is told no list): the whole tail is read for it, and its hit is told the place of another card', deaf.found);
  const steps = await red('status-reads-whole', { [TS]: [['...(shortly(r) ? { short: true } : {}) });', '});']] }, resumed);
  ok(!steps.threw && steps.reads.includes('whole'), 'RED (its status asks for the whole tail): it is read before the page is answered', steps);
}
console.log('§6 its file cannot be read for a while');
/** a window over the newest part; the reader refuses its file, and the window is drawn again (a page by position cannot find its list in such a file); then the file is read again. `grown`: many MiB were written meanwhile, so what is kept is behind the file */
const forAWhile = async (H, grown = false) => {
  clean(H);
  const w = world(LONG), ino = fs.statSync(w.fp).ino, F = await H.attach(w), byte = begin(H, w), T = of(await listOf(w, lineAt(w, byte))), r = { byte }, by = (G) => (G.residentMark ? { rs: G.residentMark, sid: w.vid } : G.inList ? { in: G.inList } : {});
  if (grown) grow(w, talk(160, 'since', 2000, PAD));
  const told = (d) => [d.refused || d.notLoaded || null, (d.messages || d.turns || []).length, d.total];
  X.standIn = () => refuses(); X.asked = [];
  const P = await H.get('m', w, { offset: 0, limit: 20, ...by(F) }); r.first = P.refused || P.notLoaded || null;
  const G = await H.attach(w), q = by(G);
  Object.assign(r, { said: G.historyNotLoaded || null, name: typeof G.inList === 'string' ? G.inList.replace(String(ino), 'its-file') : null, mark: typeof G.residentMark, total: G.totalCount, want: T.length, drawn: same(faces(G.messages), T.slice(-G.messages.length)) });
  const page = async () => { const d = await H.get('m', w, { offset: 0, limit: 20, ...q }); return [...told(d), same(faces(d.messages || []).map((c) => c.replace(/^\S*?:/, '')), T.slice(0, 20).map((c) => c.replace(/^\S*?:/, '')))]; };
  r.away = [await page(), told(await H.get('m', w, { turnmap: 1, ...q }))];
  const loaded = { in: `${ino}.${byte}.s` }; r.theirs = [told(await H.get('m', w, { offset: 0, limit: 20, ...loaded }))[0], told(await H.get('m', w, { turnmap: 1, ...loaded }))[0]];   // …and one whose program ended asks by the name of the loaded list it was drawn from
  X.standIn = null; for (const t = performance.now(); (r.back = await page())[0] === 'transcript_reader_restarting' && performance.now() - t < 5000;) await new Promise((res) => setTimeout(res, 40));
  end(w, F, G);
  return r;
};
{
  const WS = 'src/ws-handler.js', NOT = 'transcript_reader_restarting', GOES = ["              if (sm.notLoaded && list.again === 'no-list' && LIST_OF(list.viewStamp) && !SHORT.viewWhy(list.viewStamp, { list: true })) sm = part;\n", ''], NAMELESS = ['LIST_OF(viewStamp || sm.heldStart) ? { inList: LIST_OF(viewStamp || sm.heldStart) } : {}', 'LIST_OF(viewStamp) ? { inList: LIST_OF(viewStamp) } : {}'];
  const g = await forAWhile(HUB);
  ok(g.first !== null && g.said === null && g.name === `its-file.${g.byte}.s` && g.mark === 'undefined' && g.total === g.want && g.drawn, 'drawn again while its file refuses: that part was read and stands, no history «not loaded», and the answer says its name', g);
  ok(J(g.away) === J([[null, 20, g.want, true], [null, g.away[1][1], g.want]]) && g.away[1][1] > 100 && J(g.back) === J([null, 20, g.want, true]), 'its pages and its map count in it, while the file refuses and once it is read again', g);
  const h = await forAWhile(HUB, true);
  ok(h.said === NOT && /^its-file\.\d+k\.s$/.test(h.name) && h.away.every((x) => x[0] === NOT), 'many MiB were written meanwhile, so what is kept is behind the file: said to be not loaded, and the kept copy has a name of its own', h);
  ok(J(h.back) === '["resident-moved",0,0,false]', '…so a page by position, the file read again, is refused by name: the window is drawn anew', h);
  const was = await red('as-it-was', { [WS]: [GOES, NAMELESS] }, forAWhile), other = await red('kept-with-no-name', { [WS]: [NAMELESS] }, (H) => forAWhile(H, true));
  ok(!was.threw && was.said === NOT && was.name === null && was.back[0] === null && was.back[1] === 20 && was.back[2] > was.total && was.back[3] === false, 'RED (as it was): «not loaded», no name, and the file read again its page by position is one of the whole tail\'s, without a word', was);
  ok(!other.threw && other.name === null && other.back[0] === null && other.back[3] === false, 'RED (the kept copy says no name): the same, of a file that grew', other);
  const moved = await red('kept-is-another', { 'src/transcript-service.js': [['const name = r.inList && !v.notLoaded ?', 'const name = r.inList ?']] }, (H) => forAWhile(H, true));
  ok(J(h.theirs) === J([NOT, NOT]) && J(g.theirs) === '[null,null]' && !moved.threw && J(moved.theirs) === '["resident-moved","resident-moved"]', 'a window drawn from a loaded list asks while the kept copy alone can be had: «not loaded», so it keeps its cards and asks again; RED (a kept copy taken for another list): it is drawn anew over that copy, and its reader thrown to the end', { theirs: h.theirs, red: moved.theirs });
  const lost = await red('refused-is-not-loaded', { [WS]: [GOES] }, forAWhile);
  ok(!lost.threw && lost.said === NOT && lost.back[0] === 'resident-moved', 'RED (the part let go for a read that was refused): a window that had its cards is told they are not loaded, and is drawn a third time', lost);
  const SEAM = mod('src/history-seam.js'), at = { ino: 5, byte: 70, short: true }, kept = { ...at, kept: true };
  ok(SEAM.listName(kept) === '5.70k.s' && J(SEAM.stampIn('5.70k.s')) === J({ ino: 5, byte: 70, kept: true, short: true }) && SEAM.sameList('5.70k.s', kept) && !SEAM.sameList('5.70k.s', at) && !SEAM.sameList('5.70.s', kept), 'a kept copy is cut nowhere, so a list read later is another one, though it began at the same byte');
}
report();
