#!/usr/bin/env node
// A LOAD SAYS ITS CARDS' LINES (lane lg-vault-file; 主开发 r18268, row B-54e3) — in-process, over made-up claude transcripts, the product's own tail reader, session store and conversion, the real transcript pool's workers:
//   §1 THE QUESTION (src/transcript-folds.js linesAt): bytes → the lines that begin there, and the end's own bytes; one byte that begins no line, another file, an end past the file: no line of any
//   §2 WHAT A LOAD SAYS (src/server/card-lines.js loadLines): one question, and every card a landing would place stands at the line that landing gives; one written twice stands at the place it was drawn from
//   §3 WHO IS TOLD: the pages, of the cards that one was handed, and nobody where none was; a card handed later wears its line
//   §4 A FILE THAT CHANGED BETWEEN: appended to, it says them; cut short, written anew, another in its place: none of any
//   §5 OFF THE LOOP: the hub's own thread reads nothing of the file, and lays them a slice a turn
//   §6 WHO ASKS: a turn's end and the lines still missing ask the load's own first; a file that does not answer is asked once, and the table waits for the next asker
//   §7 WHAT STAYS A LANDING's: a message a person owes an answer, a list replaced meanwhile; and the loads that keep no table
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { J, mod, CWD, CX, SS, N, LINES, LIVE, pool, MUT, changed, chat, typed, said, when, uid, file, sessionOf, listening, lineAll, bytesTo, say, ended } from './lib/floor-hub.mjs';

const { ok, report } = checker(), HOMES = mod('src/card-homes.js'), CARDS = 'src/server/card-lines.js';
const section = async (title, f) => { console.log(title); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 600)); } };
const until = async (f) => { for (let i = 0; i < 1000 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return f(); };
// a tail of 24 KB, so that a made-up conversation is read in part, as one past the product's bound is
const SMALL = MUT.load('src/adapters/codex.js', changed('src/adapters/codex.js', [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', 'const JSONL_HEAD_BYTES = 2 * 1024;\nconst JSONL_TAIL_BYTES = 24 * 1024;\n']], 'small-tail'), 'small-tail');
/** LOADED as an attach loads it: the tail's entry, the session store's own reader over it, the conversion. `whole`: with the product's own bounds, from the first byte */
const load = async (recs, { whole = false, session = {}, notLoaded = null, ring = [], by = N } = {}) => {
  const w = file(recs), entry = (whole ? CX : SMALL).readJsonlTail(w.fp, null, { dropSubagent: true }).entry;
  w.session = sessionOf(w, by, { buffer: ring.map((r) => `${J(r)}\n`).join(''), mode: 'chat', ...session });
  const sm = new SS.SessionMessages({ ...w.session, _normalizer: null }, w.sid, { buffersDir: CWD, permissionModes: ['default'] });
  sm._takenEntry = entry; try { sm._ensureParsed(); } finally { sm._takenEntry = null; }
  await by.rebuildHistory(w.session, w.sid, sm.raw(), { fromStart: sm.fromStart === true, notLoaded });
  LIVE.set(w.sid, w.session); listening(w);
  w.from = w.recs.findIndex((r) => r.uuid === entry.messages[0].uuid);
  return w;
};
const lined = (w) => w.list().filter((m) => HOMES.fileLine(m) !== null), linesOf = (w) => w.list().map((m) => [m.id.slice(w.sid.length), HOMES.fileLine(m)]);
/** every card with a line stands at one of its own record's */
const right = (w, recs = w.recs) => lined(w).every((m) => { const r = recs[m.srcLine]; return !!r && (r.uuid === m.uuid || J(r).includes(`"${m.toolCallId || String(m.id).split(':m:')[1]}"`)); });
/** what the transcript pool was asked while `f` ran: the kinds, in their order. `answer(kind, q)`: in place of the pool's */
const asked = async (f, answer = () => undefined) => { const real = CX.transcriptFoldsAsync, kinds = [], holds = []; CX.transcriptFoldsAsync = async (...a) => { kinds.push(a[2].kind); holds.push(a[4] && a[4].holds); const own = await answer(a[2].kind, a[2], () => real(...a)); return own === undefined ? real(...a) : own; }; try { return { got: await f(), kinds, holds }; } finally { CX.transcriptFoldsAsync = real; } };
const told = (w) => w.ops.filter((o) => o.op === 'lines').map((o) => Object.keys(o.lines).length), RED = (tag, edits) => MUT.load(CARDS, changed(CARDS, edits, tag), tag);
/** the conversion over a red copy of the list's own files: `list` = edits of src/message-manager.js, `below` = of src/message-window.js. The program's own row names the list's class, so the copy is put in its place there */
const CONVERTS = (tag, list, below = null) => {
  const red = (rel, edits) => MUT.write(rel, changed(rel, edits, tag), tag, { esm: false }), under = below ? [["require('./message-window.js')", `require(${J(red('src/message-window.js', below))})`]] : [];
  return MUT.load('src/normalizers.js', changed('src/normalizers.js', [["= require('./message-manager');", `= require(${J(red('src/message-manager.js', [...list, ...under]))});`], ['[h.id, h.Normalizer\n', "[h.id, (h.id !== 'claude' && h.Normalizer)\n"]], tag), tag);
};

await section('§1 THE QUESTION', async () => {
  const w = file(chat(40)), at = w.recs.map((_, i) => bytesTo(w.recs, i)), size = fs.statSync(w.fp).size, q = (more) => CX.transcriptFoldsAsync(w.fp, 'claude', { kind: 'linesAt', ino: w.st.ino, dev: w.st.dev, bytes: at.slice(7), end: { at: size, len: 32 }, ...more });
  const all = await q(), text = fs.readFileSync(w.fp, 'latin1');
  ok(J(all.lines) === J(at.slice(7).map((_, i) => i + 7)) && all.end === text.slice(-32) && all.total === 40, 'the byte each record begins at gives its line, and the end\'s own bytes come with them', all);
  const none = [await q({ bytes: [at[9], at[9] + 1] }), await q({ ino: w.st.ino + 1 }), await q({ dev: w.st.dev + 1 }), await q({ end: { at: size + 1, len: 32 } })];
  ok(none.every((x) => x.moved === true && x.lines === undefined), 'one byte that begins no line, another file, an end past the file: no line of any', none);
  fs.appendFileSync(w.fp, `${J(said(when(41), 'msg_late', 'one more'))}\n`); const grown = await q();
  ok(J(grown.lines) === J(all.lines) && grown.end === all.end && grown.total === 41, 'the file grew behind them: the same', { total: grown.total, moved: grown.moved });
  const ANY = MUT.load('src/transcript-folds.js', changed('src/transcript-folds.js', [['if ((ino != null && String(ino) !== String(s.ino)) || (dev != null && String(dev) !== String(s.dev)) || (end &&', 'if ((end &&']], 'any-file'), 'any-file').create({});
  const others = [{ ino: w.st.ino + 1, dev: w.st.dev }, { ino: w.st.ino, dev: w.st.dev + 1 }].map((x) => ANY.linesAt(w.fp, { ...x, bytes: [at[9]] }));
  ok(others.every((x) => J(x.lines) === '[9]'), 'RED (its number and its device not asked): another file that has a line there is taken for the one that was read', others);
  const RF = MUT.load('src/transcript-folds.js', changed('src/transcript-folds.js', [['if (k < 0 || offs[k] !== bytes[i]) return { moved: true, ...said };', 'if (k < 0) return { moved: true, ...said };']], 'near-enough'), 'near-enough');
  const red = RF.create({}).linesAt(w.fp, { ino: w.st.ino, dev: w.st.dev, bytes: [at[9] + 1] });
  ok(J(red.lines) === '[9]', 'RED (the line a byte stands in, not the one it begins): a line is said of what is no record\'s beginning', red);
});

await section('§2 WHAT A LOAD SAYS', async () => {
  const recs = chat(600), a = await load(recs), b = await load(recs), had = a.mm()._load;
  ok(a.from > 100 && !!had && had.at === null && had.cards.size > 60 && lined(a).length === 0, 'loaded in part: no card knows its line, and the load kept where each one\'s record begins, not the records', { from: a.from, table: had && had.cards.size });
  const one = await asked(() => LINES.loadLines(a.session)); b.mm()._load = null;
  const walks = await asked(() => lineAll(b));
  ok(J(one.kinds) === '["linesAt"]' && a.mm()._load === null && one.got.placed === a.list().length && right(a), 'one question, and every card stands at its own record\'s line; the table is gone', { asked: one.kinds, got: one.got, cards: a.list().length });
  ok(J(linesOf(a)) === J(linesOf(b)) && walks.kinds.every((k) => k === 'keysAt') && walks.kinds.length >= 1, 'the very lines the landings read back by the cards\' keys', { first: linesOf(a).filter((x, i) => J(x) !== J(linesOf(b)[i])).slice(0, 3), walks: walks.kinds.length });
  // a record that stands in the file twice
  const twice = chat(100); twice.splice(90, 0, { ...twice[81] }); const c = await load(twice, { whole: true }), d = await load(twice, { whole: true }); d.mm()._load = null; await LINES.loadLines(c.session); await lineAll(d);
  const of = (w) => w.list().filter((m) => m.uuid === twice[81].uuid).map((m) => HOMES.fileLine(m));
  ok(twice[81].type === 'assistant' && J(of(c)) === '[81]' && J(of(d)) === '[81]', 'a record written twice, drawn once: it stands at the place it was drawn from, as the landings have it', { load: of(c), key: of(d) });
  // two messages whose words stand in one card, for nothing was drawn between them: it shows the second's under the first's name, and stands at neither's line; a landing finds none for it either
  const of2 = (id, text) => { const recs = chat(40); recs.splice(20, 0, typed(when(20) - 3000, 'and between'), said(when(20) - 2000, 'msg_one', 'the first message'), said(when(20) - 1000, id, text)); return recs; }, pair = of2('msg_two', 'the second'), same = of2('msg_one', 'the first message, whole');
  const joined = async (recs, by = N) => { const w = await load(recs, { whole: true, by }), card = () => w.list().find((m) => String(m.id).endsWith(':m:msg_one')); await LINES.loadLines(w.session); const line = HOMES.fileLine(card()); await lineAll(w); return [card().content[0].text, line, HOMES.fileLine(card()), w.list().length - lined(w).length]; };
  const two = await joined(pair), one2 = await joined(same), blind = await joined(pair, CONVERTS('joined-stays', [['this._load.cards.delete(last);', '{ }']]));
  ok(J(two) === J(['the second', null, null, 1]) && J(one2) === J(['the first message, whole', 21, 21, 0]), 'words of another message written into a card: it is given no line; two records of one message: the first one\'s', { two, one: one2 });
  ok(J(blind) === J(['the second', 21, 21, 0]), 'RED (the card stays on the table): the second message\'s words stand at the first one\'s line', blind);
  // the notice of a rewind, by the program's own row. It is said when the next record comes, so another such row behind it is where the reader stands then
  const back = chat(40), row = (cut, leaf) => ({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', rewound: true, uuid: uid(), cutUuid: back[cut].uuid, leafUuid: back[leaf].uuid }), rows = [row(35, 34), row(25, 24)];
  const noticed = async (by = N) => { const w = await load([...back, ...rows, typed(when(41), 'and again')], { whole: true, by }), notes = () => w.list().filter((m) => m.noticeKind === 'rewound'); await LINES.loadLines(w.session); const out = notes().map((m) => HOMES.fileLine(m)); await lineAll(w); return [out, notes().map((m) => HOMES.fileLine(m))]; };
  const notes = await noticed(), taken = await noticed(CONVERTS('of-no-record', [], [['if (this._load && this._load.byte !== null && this._currentUuid) ', 'if (this._load && this._load.byte !== null) ']]));   // stale-pins: kept — the red copy's own text
  ok(J(notes[0]) === '[null,null]' && notes[1].every((n, i) => n === null || n === 40 + i), 'a rewind\'s notice is a card of no record the reader stands at: the load gives it no line, a landing its own row\'s or none', notes);
  ok(taken[0][0] === 41, 'RED (the byte noted for it all the same): it takes the line of the row behind its own', taken);
  const again = await asked(() => LINES.loadLines(a.session));
  ok(again.got.said === 'no-load' && again.kinds.length === 0, 'asked once more: nothing is looked at', again);
});

await section('§3 WHO IS TOLD', async () => {
  const recs = chat(300), scene = async (of, see) => { const w = await load(recs, { whole: true }); see(w.mm()); await of.loadLines(w.session); return w; };
  const nobody = await scene(LINES, () => { }), tail = await scene(LINES, (mm) => { mm.tail(40); }), slab = await scene(LINES, (mm) => { mm.tail(40); mm.slice(100, 20); }), n = nobody.list().length;
  ok(lined(nobody).length === n && told(nobody).length === 0 && nobody.mm().tail(3).every((m) => m.srcLine >= 0), 'no page was handed a card: the list knows its lines, nobody is told, and a card handed later wears its own', { cards: n, lined: lined(nobody).length, told: told(nobody) });
  const ids = tail.ops.filter((o) => o.op === 'lines').flatMap((o) => Object.entries(o.lines)), newest = tail.list().slice(-40);
  ok(lined(tail).length === n && J(ids) === J(newest.map((m) => [m.id, m.srcLine])), 'a page holds the newest forty: it is told of those, and of no other', { told: told(tail) });
  ok(J(told(slab)) === J([n - 100]), '…and one that scrolled up to the hundredth: from there on', { told: told(slab), cards: n });
  let slabbed = 0; const opened = await scene(LINES, (mm) => { slabbed = mm.tailWindow({ minText: 0 }).length; });
  ok(slabbed > 0 && slabbed < n && J(told(opened)) === J([slabbed]), 'the window an attach answers with is told of as well', { slabbed, told: told(opened) });
  // handed out while the lines are laid: what a slice laid before is worn already, the rest is told
  const between = async (of) => { const w = await load(chat(3600), { whole: true }), mm = w.mm(), all = w.list().length, get = mm.messageIndex.get; let k = 0; mm.messageIndex.get = function (id) { if (++k === 1024) setImmediate(() => { mm.slice(0, all); }); return get.call(this, id); }; try { await of.loadLines(w.session); } finally { delete mm.messageIndex.get; } return all - told(w).reduce((a, b) => a + b, 0) === 1024 ? 'the rest' : told(w); };
  const mid = await between(LINES), once = await between(RED('handed-once', [["  let placed = 0, waits = false;\n  for (let at = 0; at < cards.length; at += LOAD_SLICE) {", "  let placed = 0, waits = false; const handed = new Set(mm._handedFrom < Infinity ? mm.messages.slice(Math.max(0, mm.idxOf(mm._handedFrom))) : []);\n  for (let at = 0; at < cards.length; at += LOAD_SLICE) {"], ["const owed = owedIds(mm), handed = new Set(mm._handedFrom < Infinity ? mm.messages.slice(Math.max(0, mm.idxOf(mm._handedFrom))) : []), lines = {};", "const owed = owedIds(mm), lines = {};"]]));
  ok(mid === 'the rest' && J(once) === '[]', 'a page is handed the whole list between two slices: it is told of what was not laid yet; RED (asked once, before the first slice): of nothing', { mid, once });
  const red = await scene(RED('tells-all', [['handed = new Set(mm._handedFrom < Infinity ? mm.messages.slice(Math.max(0, mm.idxOf(mm._handedFrom))) : []), lines = {};', 'handed = new Set(mm.messages), lines = {};']]), () => { });
  ok(J(told(red)) === J([n]), 'RED (told of every card): the ring of a conversation nobody looks at is filled with them', told(red));
});

await section('§4 A FILE THAT CHANGED BETWEEN', async () => {
  const recs = chat(300), write = (w, rs) => fs.writeFileSync(w.fp, rs.map((r) => `${J(r)}\n`).join(''));
  const DEAF = RED('end-unread', [["if (ans.moved || !require('../session-store.js').sameEnd(ans.end, load.end)) {", 'if (ans.moved) {']]);
  const scene = async (change, of = LINES) => { const w = await load(recs), was = fs.statSync(w.fp).ino; w.mm().tail(500); LINES.loadsSaid(); change(w); const r = await of.loadLines(w.session); return { w, r, same: fs.statSync(w.fp).ino === was, lined: lined(w).length, told: told(w).length, hour: LINES.loadsSaid(), table: w.mm()._load }; };
  const grew = await scene((w) => fs.appendFileSync(w.fp, `${J(said(when(301), 'msg_grew', 'one more'))}\n`));
  ok(grew.r.placed === grew.w.list().length && right(grew.w) && J(grew.hour) === J({ n: 1, cards: grew.r.placed, none: 0 }), 'appended to: every line, and the hour counts the load and its cards', { r: grew.r, hour: grew.hour });
  // …and the hour's line says it (src/server/history-trim.js); an hour that has nothing else to say but that the trim stopped by itself, too
  const hours = async (of, before) => { const lines = []; of.wire({ activeSessions: new Map(), serverSetting: () => false }); of.seams({ journal: (l) => lines.push(l) }); await before(); for (let i = 0; i < of.HOUR; i++) await of.tick(); of.wire(null); return lines.at(-1) || null; };
  const TRIM = mod('src/server/history-trim.js'), one = await load(recs), hurt = await load(recs), counted = async () => { await LINES.loadLines(one.session); fs.truncateSync(hurt.fp, 4000); await LINES.loadLines(hurt.session); };
  const line = await hours(TRIM, counted), still = await hours(TRIM, () => { TRIM.paged({ _historyFloor: {} }, 'lost'); });
  ok(!!line && line.endsWith(`lines known from the load itself: ${one.list().length} messages of 1 loaded conversations, none of 1 more, whose file had changed`), 'the hour\'s line: how many messages of how many loads, and the loads whose file had changed', line);
  ok(!!still && still.includes('lines known from the load itself: 0 messages of 0 loaded conversations; it stopped by itself'), '…and in an hour that says no more than that the trim stopped: from this clause on its figures are of one kind', still);
  const none = (x) => x.r.said === 'file-moved' && x.lined === 0 && x.told === 0 && x.table === null && x.hour.none === 1 && x.hour.n === 0;
  const cut = await scene((w) => write(w, recs.slice(0, 280))), above = await scene((w) => write(w, recs.filter((_, i) => i !== 4)));
  ok(cut.same && none(cut) && above.same && none(above), 'cut short, or a line taken out above the loaded part, in the same file: no card gets a line', { cut: cut.r, above: above.r });
  const other = await scene((w) => { write({ fp: `${w.fp}.new` }, recs); fs.renameSync(`${w.fp}.new`, w.fp); });
  ok(!other.same && none(other), 'another file in its place, were it the same to the byte: none', other.r);
  // the same places, other records: every line as long as it was
  const swapped = recs.map((r) => JSON.parse(J(r).replace(/f1000000/g, 'f2000000').replace(/"answer/g, '"rowing')));
  const anew = await scene((w) => write(w, swapped)), deaf = await scene((w) => write(w, swapped), DEAF);
  ok(anew.same && none(anew), 'written anew with every line at its old place: its end is not what was read, and no card gets a line', anew.r);
  ok(deaf.lined > 60 && !right(deaf.w, swapped), 'RED (its end not asked): the cards are given the lines of records that are not theirs', { lined: deaf.lined });
});

await section('§5 OFF THE LOOP', async () => {
  const w = await load(chat(3600), { whole: true }), n = w.list().length, real = {}, seen = [];
  w.mm().tail(n);
  for (const k of ['openSync', 'readSync', 'readFileSync', 'statSync', 'open', 'stat', 'readFile', 'createReadStream']) { real[k] = fs[k]; fs[k] = (...a) => { if (a[0] === w.fp) seen.push(k); return real[k].apply(fs, a); }; }
  const scene = async (of, x) => { const by = [], had = x.mm().messageIndex.get; let turn = 0, on = true; const tick = () => { turn++; if (on) setImmediate(tick); }; setImmediate(tick);
    x.mm().messageIndex.get = function (id) { by[turn] = (by[turn] || 0) + 1; return had.call(this, id); }; try { await of.loadLines(x.session); } finally { on = false; delete x.mm().messageIndex.get; } return Math.max(...by.filter(Boolean)); };
  let most; try { most = await scene(LINES, w); } finally { Object.assign(fs, real); }
  ok(n > 2500 && lined(w).length === n && seen.length === 0, `${n} cards: the hub's own thread opened and read nothing of the file`, { n, lined: lined(w).length, seen });
  const x = await load(chat(3600), { whole: true }), one = await scene(RED('one-slice', [['const LOAD_SLICE = 1024,', 'const LOAD_SLICE = 1e9,']]), x);
  ok(most <= 1024 && told(w).every((k) => k <= 1024) && told(w).length === Math.ceil(n / 1024), 'laid a thousand and twenty-four a turn of the loop, an op each', { most, told: told(w) });
  ok(one === n, 'RED (no slices): all in one turn', { one });
});

await section('§6 WHO ASKS', async () => {
  const recs = chat(300), more = [typed(when(300), 'question 300'), said(when(301), 'msg_new', 'the newest answer')];
  const turn = async () => { const w = await load(recs); for (const r of more) { w.recs.push(r); fs.appendFileSync(w.fp, `${J(r)}\n`); say(w, r); } w.mm().processLive(ended(w)); return w; };
  { const w = await turn(), r = await asked(async () => { LINES.turnEnded(w.session); return until(() => lined(w).length === w.list().length); });
    ok(r.got && r.kinds[0] === 'linesAt' && r.kinds.filter((k) => k === 'linesAt').length === 1 && r.kinds.filter((k) => k === 'keysAt').length === 1 && right(w), 'a turn ends before any page asked: the load\'s own cards in one question, then the turn\'s', { kinds: r.kinds, lined: lined(w).length, cards: w.list().length, without: w.list().filter((m) => HOMES.fileLine(m) === null).map((m) => [m.id, m.role]) }); }
  const left = async (of, answer) => { const w = await load(recs), r = await asked(() => of.linesLeft(w.session), answer); return { w, ...r }; };
  const all = await left(LINES);
  ok(J(all.kinds) === '["linesAt"]' && all.got.placed === all.w.list().length && all.got.said === null && all.got.more === false && all.got.read === true && right(all.w), 'the lines still missing, asked for by a trim: the same one question, none is left, and it is said that the file answered', { kinds: all.kinds, got: { ...all.got, lines: undefined } });
  const hung = () => { throw Object.assign(new Error('the storage did not answer'), { silent: true }); }, still = await left(LINES, hung), RETRY = RED('asks-on', [['  if (own && own.silent) return { ...own, rekeyed: 0, more: false };', '']]), red = await left(RETRY, hung);
  ok(J(still.kinds) === '["linesAt"]' && still.got.said === 'not-read' && still.got.silent === true && !!still.w.mm()._load, 'a file that does not answer: asked once, that said, and the table waits', { kinds: still.kinds, got: still.got });
  ok(red.kinds.length > 1, 'RED (it goes on): a second look at the storage that is silent', red.kinds);
  const then = await asked(() => LINES.linesLeft(still.w.session));
  ok(J(then.kinds) === '["linesAt"]' && lined(still.w).length === still.w.list().length, '…and the next asker gets them', then.kinds);
  // a question that failed, and not by a storage that is slow: the landings go on, and once they are through no table holds the cards they placed (a cut may let such a card go)
  const failed = (code = null) => (kind) => { if (code || kind === 'linesAt') throw Object.assign(new Error('made up'), code ? { code } : {}); };
  const broke = await left(LINES, failed()), kept = await left(RED('table-stays', [["  if (own && own.said === 'not-read' && all.read && !run.more) mm._load = null;", '']]), failed());
  ok(broke.kinds[0] === 'linesAt' && broke.kinds.length > 1 && lined(broke.w).length === broke.w.list().length && broke.w.mm()._load === null, 'a question that failed: the landings give the cards their lines, and the table goes', { kinds: broke.kinds, got: { ...broke.got, lines: undefined } });
  ok(lined(kept.w).length === kept.w.list().length && kept.w.mm()._load !== null && kept.w.mm()._load.cards.size > 60, 'RED (it stays): it holds every card, and none of them has a line to learn', kept.w.mm()._load && kept.w.mm()._load.cards.size);
  const barred = await left(LINES, failed('look_held'));
  ok(barred.got.said === 'look-held' && barred.w.mm()._load !== null && lined(barred.w).length === 0, '…a look that is not sent yet, for one before it was not answered: the table waits', { kinds: barred.kinds, got: barred.got });
  { const w = await load(chat(3600), { whole: true }), n = w.list().length, by = []; for (let i = 0; i < 6 && w.mm()._load; i++) { await asked(() => LINES.linesLeft(w.session), failed()); by.push(`${lined(w).length === n ? 'all' : 'some'} ${w.mm()._load ? 'kept' : 'gone'}`); }
    ok(by.length > 1 && by.slice(0, -1).every((x) => x === 'some kept') && by.at(-1) === 'all gone', '…and it waits as long as cards do: a longer list than one placing asks for', by); }
  // a look that runs out its bound (src/adapters/codex.js lookOnce) holds the file against the turns' ends where it says `holds`: the attach's does not
  const mine = await load(recs), by = await asked(() => LINES.loadLines(mine.session));
  ok(J(by.holds) === '[false]' && then.holds.every((h) => h !== false), 'the attach\'s own look holds a slow file for no turn\'s end; a turn\'s end\'s and a trim\'s do, as ever', { attach: by.holds, later: then.holds });
  // asked while a landing is out: behind it, not beside it (that one was not read, so the cards wait still)
  const b = await load(recs), held = b.mm()._load; b.mm()._load = null; let free; const gate = new Promise((r) => { free = r; });
  const both = await asked(async () => { const first = LINES.linesLeft(b.session); b.mm()._load = held; const second = await LINES.loadLines(b.session); free(); await first; await until(() => b.mm()._load === null && lined(b).length === b.list().length); return second.said; }, async (kind) => { if (kind === 'linesAt') return undefined; await gate; throw new Error('made up'); });
  ok(both.got === 'busy' && J(both.kinds) === '["keysAt","linesAt"]' && b.mm()._load === null && lined(b).length === b.list().length, 'an attach while the file is looked at for this conversation: asked behind that look', { said: both.got, kinds: both.kinds });
});

await section('§7 WHAT STAYS A LANDING\'S', async () => {
  // a record the output ring alone has (not written yet when the file was read): its card knows no byte, and takes no line from the others
  { const news = said(when(300), 'msg_ring', 'not written yet'), r = await load(chat(300), { ring: [news] }), card = () => r.list().find((m) => String(m.id).endsWith('msg_ring')); const had = r.mm()._load.cards.has(card()), g = await LINES.loadLines(r.session);
    ok(!!card() && !had && g.placed === r.list().length - 1 && HOMES.fileLine(card()) === null && right(r), 'a card only the output ring has: no line, and every other one has its own', { had, g, cards: r.list().length }); }
  const recs = chat(300), w = await load(recs), calls = w.list().filter((m) => m.toolCallId), words = w.list().filter((m) => m.role === 'assistant' && !m.toolCallId), owed = [calls.at(-1), words.at(-2)];
  for (const m of owed) m.permission = { requestId: `ask-${m.id.slice(-4)}`, resolved: null };
  let rows = 0; w.mm()._syncPendingAsks = () => { rows++; }; await LINES.loadLines(w.session);
  ok(HOMES.fileLine(owed[0]) !== null && HOMES.fileLine(owed[1]) === null && lined(w).length === w.list().length - 1 && rows === 1, 'a card whose answer a person owes is left whole; a call\'s learns its line, and the waiting row says it', { owed: owed.map((m) => HOMES.fileLine(m)), rows });
  const replaced = async (of) => { const x = await load(recs), old = x.mm(), cards = x.list(); LINES.loadsSaid(); of.loadsSaid();
    const r = await asked(() => of.loadLines(x.session), async (kind, q, real) => { const got = await real(); x.session._normalizer = N.createMessageManager('claude', x.sid, { threadId: x.conv }); return got; }); return { got: r.got, bare: cards.every((m) => HOMES.fileLine(m) === null), table: old._load, told: x.ops.some((o) => o.op === 'lines'), hour: of.loadsSaid() }; };
  const gone = await replaced(LINES), told0 = await replaced(RED('counted', [["if (!seatHolds(session, seat)) return { placed, said: placed ? null : 'none-held', read: true };   // replaced", 'if (!seatHolds(session, seat)) break;   // replaced']]));   // stale-pins: kept — the red copy's own text
  ok(gone.got.placed === 0 && gone.bare && gone.table === null && !gone.told && J(gone.hour) === J({ n: 0, cards: 0, none: 0 }), 'the list was replaced while the file was read: no line is laid, no page is told, and the hour counts no such load', gone);
  ok(told0.hour.n === 1 && told0.hour.cards === 0, 'RED (it is counted): a load that said nothing stands among those that said their lines', told0.hour);
  const none = { 'a paired machine\'s': await load(recs, { session: { host: 'harbour-2' } }), 'the output ring\'s alone': await load(recs, { notLoaded: 'not_shown' }) };
  ok(Object.values(none).every((v) => v.mm()._load === null), 'a load that is no whole reading of a file of this machine keeps no table', Object.fromEntries(Object.entries(none).map(([k, v]) => [k, v.mm()._load === null])));
});

try { pool.close(); } catch { }
report();
