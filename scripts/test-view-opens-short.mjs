#!/usr/bin/env node
// test-view-opens-short.mjs — FAST (in-process + the real transcript pool's worker): VIEW HISTORY OPENS FROM THE NEWEST PART OF A LONG CONVERSATION (主开发 r19447, r19478; lane lg-vault-file,
// row B-512b). Before its answer eight MiB of the file are read, as before a live window's; where that part does not hold the newest screen, or cannot be counted by, the whole tail is, once more.
//   §1 a file past twelve MiB: one read, of its newest part; every page, the map and the total are the window's own list, and no ask behind it reads the whole tail either
//   §2 the file grows under the open window: by a little, and by more than is folded in (the whole tail is read once then, and never again a part at every ask)
//   §3 one no and it is whole: fewer cards than a window begins with, a message no record is known to have, no list of its own; the switch off; a paired machine's
//   §4 a window that waited for its history asks for the same part; one that was closed while the whole was read is drawn nothing
// Its world, the hub's own roads over made-up transcripts, and how a red is made: scripts/lib/view-own-read-world.mjs.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { ok, report, read, mod, J, HANDED, SS, BUF, CWD, X, T0, uid, said, typed, talk, sizeOf, world, grow, lineAt, faces, same, listOf, of, LIVE, MUT, red, HUB, sources, REAL } from './lib/view-own-read-world.mjs';

const MB = 1048576, KEEP = 8 * MB, OVER = 12 * MB;
const LOAD = mod('src/server/short-load.js'), TRIM = mod('src/server/history-trim.js');
const PAD = 'a line of the log the tool printed while it worked. '.repeat(800);
const used = (k) => { const r = said(`msg_used_${k}`, 'the last answer', k); r.message.usage = { input_tokens: 9, output_tokens: 9 }; return r; };   // what a status says stands in the newest part
const LONG = [...talk(330, 'early', 0, PAD), ...talk(60, 'late', 1000), used(1200)];
ok(LONG.reduce((n, r) => n + sizeOf(r), 0) > OVER + MB && LONG.reduce((n, r) => n + sizeOf(r), 0) < 32 * MB, 'premise: a file past twelve MiB, and one a whole load has from its first line');

/** the reads of the file's end since `X.asked` was emptied, in their order: 'short' or 'whole'; and those of a part of it for one window's list */
const reads = () => X.asked.filter((x) => x.payload && x.payload.entry && !x.payload.token).map((x) => (x.payload.short ? 'short' : 'whole'));
const parts = () => X.asked.filter((x) => x.payload && x.payload.part && !x.payload.token).length;
const begin = (H, w) => (H.M.SS.viewStampOf(w.vid) || { stamp: {} }).stamp.byte;
/** its windows closed, and its file with them: each is many MiB */
const end = (w, ...open) => { for (const F of open) F.shut(); fs.rmSync(w.fp, { force: true }); };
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
  const later = await red('pages-read-whole', { 'src/session-store.js': [['list.start.short === true ? { short: true } : null', 'null']] }, opens);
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
    end(w, F);
    return got;
  } finally { LOAD.viewWhy = was; X.standIn = null; if (frames) { fs.rmSync(file, { force: true }); await HANDED.warm([w.conv], { dir: BUF }); } }
};
const ruleOf = (tag, from, to) => MUT.load('src/server/short-load.js', anchored(read('src/server/short-load.js'), from, to, tag), tag, { esm: false }).viewWhy;
{
  const HUGE = [...Array.from({ length: 6 }, (_, i) => [typed(`one long paste ${i}. ${PAD.repeat(62)}`, 10 * i), said(`msg_h_${i}`, `answer ${i}`, 10 * i + 1)]).flat(), used(100)];
  ok(HUGE.reduce((n, r) => n + sizeOf(r), 0) > OVER, 'premise: thirteen cards, past twelve MiB');
  const g = await opened(HUGE), bare = await opened(HUGE, { rule: ruleOf('few-is-enough', "above() > 0 ? null : 'few'", 'null') });
  ok(J(g.reads) === '["short","whole"]' && g.total === 13 && g.k === 0 && g.page && g.mark === 'string', 'fewer cards than a window begins with: the whole tail, read once more, and all thirteen are there', g);
  ok(J(bare.reads) === '["short"]' && bare.total < 13, 'RED (that part taken all the same): the window begins with the few that stand in it', bare);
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
  const g = await gone(HUB), on = await red('drawn-for-nobody', { 'src/ws-handler.js': [['list = ws.readyState === WS_OPEN ? await draws() : null;', 'list = await draws();'], ['if (own && ws.readyState !== WS_OPEN) return null;', '']] }, gone);
  ok(g.closed && !g.drawn, 'closed while the whole tail was read: nothing is drawn, and nothing sent', g);
  ok(!on.threw && on.closed && on.drawn, 'RED (never asked whether it still stands): it is drawn for nobody', on);
}
report();
