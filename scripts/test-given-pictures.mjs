#!/usr/bin/env node
// test-given-pictures.mjs — WHAT THE INPUT BOX DOES WITH A PICTURE THAT IS NOT IN IT YET (row B-1e68, 主开发 r18246): one that comes back with a message a Stop took out of the queue, or one that was
// pasted and is still being read. Enter waits for it, and nobody is locked by it: a wait has a bound (src/lib/given-pictures.js). What the hub keeps and tells is test-draft-pictures'.
//   ① they come, and go into the message · ② the bound of a wait · ③ what the box's one door says · ④ sent, refused, taken off elsewhere · ⑤ an attach, and what never comes · ⑥ a person's own picture
//   ⑦ the bytes · ⑧ the box's own part, and ⑨ its send, a connection that is lost, a box that ends (src/lib/chat-input.js, cut verbatim)
// The clock and the fetch are the suite's; no DOM, no network. RED CONTROLS: copies of the product with ONE edit. The keys, the chips and the toasts in a browser: test-draft-pictures-chrome.
// Run: node scripts/test-given-pictures.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import * as GIVEN from '../src/lib/given-pictures.js';
import * as DOOR from '../src/lib/image-attach.js';

const { ok, report } = checker(), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), REL = 'src/lib/given-pictures.js', read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const M = mutantCopies('given-pictures', REPO), J = (x) => JSON.stringify(x), is = (a, b) => J(a) === J(b), turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const red = async (from, to, tag) => import(pathToFileURL(M.write(REL, anchored(read(REL), from, to, tag), tag)).href);
const section = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

/** a box round the product's list: its clock (`pass`), its fetches (`asked`, each ended by hand), its tray, and what it was told */
function box(mod = GIVEN, { door = null } = {}) {
  let now = 0, seq = 0; const timers = new Map(), b = { tray: [], asked: [], drawn: 0, lost: [], told: [], timers };
  const door0 = async (files, tag) => { if (tag.run.over) return { added: [], refused: [] }; b.tray.push(tag.id || files[0].name); return { added: [files[0]], refused: [] }; };
  b.given = mod.createGivenPictures({
    load: (row, signal, touch) => new Promise((done, fail) => { b.asked.push({ id: row.id, touch, signal, done: () => done({ name: `${row.id}.png` }), fail: () => fail(new Error('made up')) }); }),
    add: (files, tag) => (door || door0)(files, tag, door0), untray: (id) => { b.tray = b.tray.filter((x) => x !== id); }, onChange: () => { b.drawn++; }, onLost: (n) => b.lost.push(n), onTold: (ids) => b.told.push(ids.join()),
    later: (fn, ms) => { timers.set(++seq, { at: now + ms, fn }); return seq; }, cancel: (id) => { timers.delete(id); },
  });
  b.pass = async (ms) => { const end = now + ms; for (;;) { const next = [...timers].filter(([, t]) => t.at <= end).sort((x, y) => x[1].at - y[1].at)[0]; if (!next) break; now = next[1].at; timers.delete(next[0]); next[1].fn(); await turns(2); } now = end; await turns(2); };
  b.chips = () => b.given.chips().map((c) => `${c.id}:${c.state}`).join();
  b.fetch = (id) => b.asked.filter((a) => a.id === id).at(-1);
  b.ids = () => b.asked.map((a) => a.id).join();
  return b;
}
const row = (id, more = {}) => ({ id, mediaType: 'image/png', bytes: 9, ...more }), coming = (id) => row(id, { coming: true });

await section('① they come, and go into the message', async () => {
  const b = box(); b.given.setRows([coming('a'), coming('b')]);
  ok(b.given.waiting() === 2 && b.asked.length === 0 && b.chips() === 'a:coming,b:coming', 'told before their files stand: two chips, Enter waits, nothing is fetched', b.chips());
  b.given.setRows([row('a'), coming('b')]); await turns();
  ok(b.ids() === 'a' && b.given.waiting() === 2, 'the first file stands: it is fetched, once', b.ids());
  b.given.setRows([row('a'), coming('b')]); b.fetch('a').done(); await turns(); b.given.setRows([row('a'), row('b')]); await turns(); b.fetch('b').done(); await turns();
  ok(b.ids() === 'a,b' && is(b.tray, ['a', 'b']) && b.given.waiting() === 0 && b.chips() === '' && b.timers.size === 0 && b.given.behind() === 0, 'both are in the message, no chip is left, and no clock runs', { ids: b.ids(), tray: b.tray });
  b.given.setRows([row('a'), row('b')]); await turns(); ok(b.ids() === 'a,b', 'the same rows said again are fetched no second time', b.ids());
  const many = box(); many.given.setRows(['a', 'b', 'c', 'd', 'e'].map((x) => row(x))); await turns(); const first = many.ids(); many.fetch('b').done(); await turns();
  ok(first === 'a,b,c' && many.ids() === 'a,b,c,d', 'three are fetched at a time, the next as one is done', many.ids());
});

await section('② the bound of a wait', async () => {
  const silent = async (mod) => { const b = box(mod); b.given.setRows([row('a')]); await turns(); await b.pass(GIVEN.SILENT_MS - 1); const before = b.given.waiting(); await b.pass(1); const at = { before, waiting: b.given.waiting(), chips: b.chips(), behind: b.given.behind(), ended: b.fetch('a').signal.aborted }; b.fetch('a').done(); await turns(); return { b, at, tray: b.tray.join() }; };
  const s = await silent(), rs = await silent(await red('run.silent = later(late, SILENT_MS);', 'run.silent = null;', 'no bound'));
  ok(is(s.at, { before: 1, waiting: 0, chips: 'a:failed', behind: 1, ended: true }), 'twenty seconds without a byte: the fetch is over, its chip says so, and Enter waits no longer', s.at);
  ok(s.tray === '', '…and what still arrives of it goes nowhere: the message may be on its way without it', s.tray);
  ok(rs.at.waiting === 1 && rs.at.chips === 'a:fetching', 'RED (no bound for a silent one): Enter waits still', rs.at);
  const late = await silent(await red("const file = await load(e, run.ctl.signal, run.touch);\n      if (run.over) return;", 'const file = await load(e, run.ctl.signal, run.touch);', 'late all the same'));
  ok(late.tray === '' && late.b.chips() === 'a:failed', '…dropped by the box\'s door too, for one that was being read there as its time ran out', late.tray);
  s.b.given.again('a'); await turns(); const going = s.b.chips(); s.b.fetch('a').done(); await turns();
  ok(going === 'a:fetching' && s.b.asked.length === 2 && s.b.tray.join() === 'a' && s.b.given.waiting() === 0, '«Try again» asks for it once more, and it goes in', { going, tray: s.b.tray });

  const slow = box(); slow.given.setRows([row('a')]); await turns(); for (let i = 0; i < 8; i++) { await slow.pass(10000); slow.fetch('a').touch(); } const alive = slow.given.waiting(); await slow.pass(GIVEN.WHOLE_MS - 80000);
  ok(alive === 1 && slow.chips() === 'a:failed', 'a slow line that goes on is waited for, a minute and a half at most', { alive, chips: slow.chips() });
  // …a large one longer: as long as its bytes need at 32 KiB a second
  const large = async (mod) => { const b = box(mod); b.given.setRows([row('a', { bytes: 6 * 1024 * 1024 })]); await turns(); const at = {}; for (let s = 10; s <= 200; s += 10) { await b.pass(10000); b.fetch('a').touch(); if (s === 100 || s === 190 || s === 200) at[s] = b.given.waiting(); } return at; };
  const lg = await large(), rg = await large(await red('run.whole = later(late, wholeMs(e.bytes));', 'run.whole = later(late, WHOLE_MS);', 'one bound for every size'));
  ok(is(lg, { 100: 1, 190: 1, 200: 0 }) && GIVEN.wholeMs(9) === GIVEN.WHOLE_MS, 'six MiB on a slow line that goes on: waited for, 192 seconds at most', lg);
  ok(rg[100] === 0, 'RED (one bound for every size): given up at a minute and a half, at each try again', rg);
  const five = box(); five.given.setRows(['a', 'b', 'c', 'd', 'e'].map((x) => row(x))); await turns(); await five.pass(GIVEN.SILENT_MS);
  ok(five.given.waiting() === 0 && five.ids() === 'a,b,c' && five.given.behind() === 5, 'a dead line: those behind it are given up with it, nobody waits one bound after the other', five.chips());
  five.given.again('d'); await turns(); five.fetch('d').done(); await turns(); ok(five.tray.join() === 'd', '…and each can be asked for by itself', five.tray);
  const no = box(); no.given.setRows([row('a')]); await turns(); no.fetch('a').fail(); await turns(); ok(no.chips() === 'a:failed' && no.given.waiting() === 0 && no.timers.size === 0, 'a fetch that is refused fails at once', no.chips());
  const never = box(); never.given.setRows([coming('a')]); await never.pass(GIVEN.SILENT_MS); const at = never.chips(); never.given.setRows([row('a')]); await turns(); never.fetch('a').done(); await turns();
  ok(at === 'a:failed' && never.tray.join() === 'a', 'the hub does not say that its file stands: over as well, and it comes in as soon as the hub does', { at, tray: never.tray });
});

await section('③ what the box\'s one door says', async () => {
  let word = 'too_much'; const door = async (files, tag, taken) => (word ? { added: [], refused: [{ name: files[0].name, code: word, size: 9 }] } : taken(files, tag));
  const b = box(GIVEN, { door }); b.given.setRows([row('a')]); await turns(); b.fetch('a').done(); await turns();
  ok(b.chips() === 'a:noroom' && b.given.waiting() === 0 && b.given.behind() === 1 && b.given.chips()[0].why.code === 'too_much', 'no room in this message: its chip says so and stays, Enter does not wait', b.chips());
  word = null; b.given.room(); await turns(); b.fetch('a').done(); await turns(); ok(b.tray.join() === 'a' && b.chips() === '', '…the message went: it goes into the next one', b.tray);
  word = 'too_wide'; const c = box(GIVEN, { door }); c.given.setRows([row('a')]); await turns(); c.fetch('a').done(); await turns(); c.given.room(); await turns();
  ok(c.chips() === 'a:refused' && c.asked.length === 1, 'one that this program never takes: said, and not asked for again', c.chips());
});

const filled = async (opt, mod) => { const b = box(mod || GIVEN, opt); b.given.setRows([row('a'), row('b')]); await turns(); b.fetch('a').done(); b.fetch('b').done(); await turns(); return b; };
await section('④ sent, refused, taken off elsewhere', async () => {
  {
    // another page sends what stood in the message: what had no room beside it comes in
    let held_ = 0; const door = async (files, tag, taken) => (held_ >= 1 ? { added: [], refused: [{ name: files[0].name, code: 'too_much', size: 9 }] } : (held_++, taken(files, tag)));
    const moves = async (mod) => { held_ = 0; const b = box(mod || GIVEN, { door }); b.given.setRows([row('a'), row('b')]); await turns(); b.fetch('a').done(); await turns(); b.fetch('b').done(); await turns(); const at = b.chips(); held_ = 0; b.given.setRows([row('b')]); await turns(); b.fetch('b').done(); await turns(); return { at, tray: b.tray.join(), chips: b.chips() }; };
    const m = await moves(), rm = await moves(await red('if (left) room();', '', 'room not looked at'));
    ok(is(m, { at: 'b:noroom', tray: 'b', chips: '' }) && rm.chips === 'b:noroom', 'the message it had no room beside went from another page: it comes in now; RED (nobody looks): it waits for this page\'s own next send of a picture', { m, rm });
  }
  const b = await filled(); b.given.setRows([row('b')]); ok(is(b.tray, ['b']), 'its row left the hub\'s list (sent or taken off on another page): so does the picture here', b.tray);
  const c = await filled(); c.tray = []; c.given.sent(['a', 'b']); c.tray = ['one of the next message']; c.given.setRows([]); ok(is(c.tray, ['one of the next message']) && c.chips() === '', 'sent from here and taken: the rows are over, the box is left alone', c.tray);
  const d = await filled(); d.given.sent(['a', 'b']); d.given.setRows([row('b')]); const back = d.given.back(['a', 'b']);
  ok(is(back, ['b']) && d.given.waiting() === 0, 'sent and refused: they stand in the box again; of the one whose row is over meanwhile the box is told', back);
  const e = await filled(), told = [e.given.takeOff('a'), e.given.takeOff('a')]; ok(is(told, [true, false]) && e.given.placeOf('b') === 1, 'taken off here: the hub is told, once', told);
  const f = box(); f.given.setRows([row('a')]); await turns(); f.given.takeOff('a'); f.fetch('a').done(); await turns(); ok(f.fetch('a').signal.aborted && f.tray.length === 0 && f.given.waiting() === 0, 'taken off while it is fetched: the fetch ends', f.tray);
});

await section('⑤ an attach, and what never comes', async () => {
  const mark = (id, lost = 1) => ({ id, lost }), hub1 = { life: 1 }, hub2 = { life: 2 };
  const b = box(); b.given.setRows([coming('a'), row('b')], hub1); await turns(); b.given.setRows([row('b')], hub2);
  ok(is(b.lost, [1]) && b.chips() === 'b:fetching', 'the hub was ended before a file stood: at the next attach the row is not there, and the person is told of one', { lost: b.lost, chips: b.chips() });
  b.given.setRows([mark('m', 2)]); b.given.setRows([mark('m', 2)], hub2); ok(is(b.lost, [1, 2]) && is(b.told, ['m', 'm']) && b.chips() === '', 'the hub says itself that two do not come: the person is told once, and the hub hears that it was said, again where it had not heard it', { lost: b.lost, told: b.told });
  const went = async (mod) => { const v = box(mod); v.given.setRows([coming('a')], hub1); v.given.setRows([], hub1); return v.lost; }, off = await went(), ro = await went(await red('const anew = !!life && !!was && life !== was;', 'const anew = !!life;', 'any attach'));
  ok(is(off, []) && is(ro, [1]), 'one that was sent or taken off on another page while this one had no line is not «lost», also where the history was loaded anew meanwhile (the hub\'s life is the same: test-draft-pictures ⑧); RED (any attach means that): it is told as lost, and attached twice', { off, ro });
  const late = async (mod) => { const b = box(mod); b.given.setRows([coming('a')], hub1); await b.pass(GIVEN.SILENT_MS); const at = b.chips(); b.given.setRows([], hub2); return { at, lost: b.lost }; }, lt = await late(), rt = await late(await red("if (anew && (torn || e.unready) && e.state !== 'sent' && !marked.has(e.id)) gone++;", "if (anew && e.state === 'coming' && !marked.has(e.id)) gone++;", 'only while it waits'));
  ok(is(lt, { at: 'a:failed', lost: [1] }) && is(rt.lost, []), '…also when its wait here was over by then; RED (only while it waits): its chip goes, and nobody is told', { lt, rt });
  const twice = box(); twice.given.setRows([coming('a')], hub1); twice.given.setRows([mark('a')], hub2); ok(is(twice.lost, [1]), 'the page and the hub both know of it: told once', twice.lost);
  // the hub's list was torn, so this life of it began with none: what stood in the message is gone, and nobody sent it
  const torn = async (say, mod) => { const v = await filled(undefined, mod); v.given.setRows([row('a'), row('b')], hub1); v.given.sent(['b']); v.given.setRows([], { life: 2, ...say }); return { lost: v.lost, tray: v.tray.join() }; };
  const tn = await torn({ torn: true }), tq = await torn({}), tr = await torn({ torn: true }, await red('(torn || e.unready)', '(e.unready)', 'torn or not'));
  ok(is(tn, { lost: [1], tray: 'b' }) && is(tq.lost, []), 'the hub\'s own list could not be used, and it began with none: the picture leaves the message, and the person is told of it; the one that this page had sent is not counted', { tn, tq });
  ok(is(tr.lost, []), 'RED (torn or not): it leaves without a word', tr);
  // AN ANSWER THAT IS LAID LATE, over a frame that came after it: behind a start of the hub a window waits up to half a second before it lays its attach's
  const late2 = async (mod) => {
    const v = box(mod), out = {}; v.given.setRows([row('a')], { life: 1, at: 1, attach: true }); await turns(); v.fetch('a').done(); await turns();
    v.given.sent(['a']); v.tray = []; v.given.setRows([], { life: 2, at: 30 }); v.given.setRows([row('a')], { life: 2, at: 20, attach: true }); await turns(); out.sent = v.ids();   // the message with it went meanwhile
    v.given.setRows([row('c')], { life: 2, at: 40 }); await turns(); v.fetch('c').done(); await turns(); v.given.setRows([], { life: 2, at: 35, attach: true }); await turns(); out.came = v.tray.join(); return out;   // …and a Stop on the phone brought another one
  };
  const l2 = await late2(), rl2 = await late2(await red('if (at === null || at > heard || (at === heard && !attach)) {', 'if (true) {', 'whichever is laid last'));
  ok(is(l2, { sent: 'a', came: 'c' }), 'an attach\'s answer that is laid behind a newer frame changes nothing: a picture that went is not fetched again, one that came meanwhile stays', l2);
  ok(is(rl2, { sent: 'a,a', came: '' }), 'RED (whichever is laid last): «could not be fetched» of a picture that went, and one that had come leaves without a word', rl2);
  const tie = async (mod) => { const v = box(mod); v.given.setRows([row('a')], { life: 1, at: 5 }); await turns(); v.fetch('a').done(); await turns(); v.given.setRows([], { life: 1, at: 5, attach: true }); const stood = v.tray.join(); v.given.setRows([], { life: 1, at: 5 }); return [stood, v.tray.join()]; };
  const held = await tie(), heldR = await tie(await red('(at === heard && !attach)', 'at === heard', 'a tie is the attach\'s'));
  ok(is(held, ['a', '']) && is(heldR, ['', '']), 'an attach and a frame in one tick of the clock: the frame holds, and a frame behind it counts; RED (the later one laid wins): a picture that stands leaves the box', { held, heldR });
  const first = box(); first.given.setRows([coming('a')], { life: 1, at: 1 }); first.given.setRows([row('n')], { life: 2, at: 9 }); first.given.setRows([row('n')], { life: 2, at: 5, attach: true }); ok(is(first.lost, [1]), '…the frame says too which life of the hub speaks: what never stood is told by whichever of the two comes first, once', first.lost);
  // THE PAGE SLEPT, or its line was gone, while they were fetched: the next attach asks for what the hub still names, by itself
  const slept = async (mod) => {
    const v = box(mod); v.given.setRows([row('a'), row('b'), row('c'), row('d'), coming('e')], { life: 1, at: 1, attach: true }); await turns(); await v.pass(GIVEN.SILENT_MS); const at = v.chips(), n = v.asked.length;
    v.given.setRows([row('a'), row('b'), row('c'), row('d'), coming('e')], { life: 1, at: 2 }); await turns(); const frame = v.asked.length - n; v.given.setRows([row('a'), row('b'), row('c'), coming('e')], { life: 1, at: 3, attach: true }); await turns(); return { at, frame, then: v.chips() };
  };
  const sl = await slept(), rsl = await slept(await red("if (attach) for (const e of known.values()) if (!e.own && e.state === 'failed') askAgain(e);", '', 'a press for each'));
  ok(is(sl, { at: 'a:failed,b:failed,c:failed,d:failed,e:failed', frame: 0, then: 'a:fetching,b:fetching,c:fetching,e:coming' }), 'five that failed while the line was gone: the next attach asks once more for each that the hub still names, without a press; a frame alone does not', sl);
  ok(rsl.then === 'a:failed,b:failed,c:failed,e:failed', 'RED (a press for each): they stay as they failed', rsl);
  // a send whose fate nobody knows: the line broke
  const doubt = await filled(); doubt.given.sent(['a']); doubt.given.setRows([row('a'), row('b')], hub1); await turns(); ok(doubt.ids() === 'a,b' && doubt.chips() === '' && doubt.given.behind() === 0, 'sent, and the hub still has its row at the next attach: it stays with that message until the box gives it back', doubt.ids());
  const end = box(); end.given.setRows([row('a')]); await turns(); end.given.end(); end.fetch('a').done(); await turns(); end.given.setRows([row('b'), mark('m')], { life: 1, attach: true }); await turns(); ok(end.fetch('a').signal.aborted && end.ids() === 'a' && end.tray.length === 0 && end.timers.size === 0 && end.given.waiting() === 0 && is(end.told, []), 'the box is closed: nothing is fetched, no clock runs, and what the hub says of what does not come is left for a box that somebody sees', { ids: end.ids(), told: end.told });
});

await section('⑥ a person\'s own picture', async () => {
  let let_ = null; const door = (files, tag, taken) => new Promise((r) => { let_ = async () => r(await taken(files, tag)); });
  const b = box(GIVEN, { door }), said = b.given.take({ name: 'pasted.png' }); await turns();
  ok(b.given.waiting() === 1 && b.chips() === 'own-1:fetching' && b.given.chips()[0].own === true, 'pasted and still being read: Enter waits for it as for the others', b.chips());
  await let_(); const r = await said; ok(is(r.added.length, 1) && b.tray.join() === 'pasted.png' && b.chips() === '' && b.given.waiting() === 0, 'read: it stands in the message, and whoever handed it hears the door\'s answer', b.tray);
  const s = box(GIVEN, { door }); s.given.take([{ name: 'one.png' }]); await turns(); await s.pass(GIVEN.SILENT_MS); const at = s.chips(), first = let_; s.given.again('own-1'); await turns(); await first(); await turns(); const old = s.tray.length; await let_(); await turns();
  ok(at === 'own-1:failed' && old === 0 && is(s.tray, ['one.png']) && s.chips() === '', 'a read that hangs is over after the same bound; tried again it goes in, once', { at, tray: s.tray });
  // three picked at once, and the third one hangs: the two that were read are in the message, «Try again» is about the third
  const three = async (mod) => {
    const files = ['one.png', 'two.png', 'three.png'].map((name) => ({ name })); let hang = true, b = null;
    const some = async (list, tag) => { const added = []; for (const f of list) { if (hang && f === files[2]) return new Promise(() => { }); if (tag.run.over) continue; tag.run.took?.(f); b.tray.push(f.name); added.push(f); } return { added, refused: [] }; };
    b = box(mod, { door: some }); b.given.take(files); await turns(); await b.pass(GIVEN.SILENT_MS); const at = b.given.chips().map((c) => `${c.name}:${c.state}`).join(); hang = false; b.given.again('own-1'); await turns(); return { at, tray: b.tray.join() };
  };
  const th = await three(), rth = await three(await red('run.took = (file) => {', 'run.never = (file) => {', 'all of them again'));
  ok(is(th, { at: 'three.png:failed', tray: 'one.png,two.png,three.png' }), 'three at once, one of them hangs: its chip names it, and «Try again» adds that one alone', th);
  ok(rth.tray === 'one.png,two.png,one.png,two.png,three.png', 'RED (all of them again): two stand in the message twice', rth);
  const t = box(GIVEN, { door }); t.given.take([{ name: 'one.png' }]); await turns(); ok(t.given.takeOff('own-1') === false && t.given.waiting() === 0, 'taken off: no row of the hub\'s, and Enter is free', t.chips());
});

await section('⑦ the bytes', async () => {
  const asked = [], pieces = [Buffer.from('one '), Buffer.from('two')], from = (status) => async (url, o) => { asked.push([url, !!o.signal]); return { ok: status === 200, status, body: { getReader: () => { let i = 0; return { read: async () => (i < pieces.length ? { done: false, value: pieces[i++] } : { done: true }) }; } } }; };
  let touched = 0; const f = await GIVEN.loadPicture('run/1', row('a'), new AbortController().signal, () => { touched++; }, from(200));
  ok(is(asked, [['/api/draft-picture/run%2F1/a', true]]) && (await f.text()) === 'one two' && f.type === 'image/png' && touched === 2, 'asked for under its own run, read piece by piece, each one said', { asked, touched });
  let no = null; try { await GIVEN.loadPicture('run-1', row('a'), null, () => { }, from(410)); } catch (e) { no = String(e.message); } ok(no === 'HTTP 410', 'a file that is gone is a failure, not a picture of its answer', no);
});

const hub = (rows, more = {}) => ({ life: 'one', rows, ...more });   // the hub's word, as it stands in a frame or an answer
await section('⑧ the box\'s own part', async () => {
  const SRC = read('src/lib/chat-input.js'), from = SRC.indexOf('\n  _addImageAttachment(files) {'), to = SRC.indexOf('\n  _renderAttachments() {'); if (from < 0 || to < from) throw new Error('src/lib/chat-input.js: its picture methods are not where this suite cuts them');
  const classOf = (src) => new Function('createImageDoor', 'heldOf', 'refusalText', 'showToast', 't', 'lateFocus', 'startNow', 'imageLimitsOf', `return class {${src} };`);
  const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from('0000000d4948445200000010000000100806000000', 'hex'), Buffer.alloc(40)]);
  const scene = (src = SRC.slice(from, to)) => {
    const toasts = [], focused = [], sent = [], Cls = classOf(src)(DOOR.createImageDoor, DOOR.heldOf, DOOR.refusalText, (m) => toasts.push(m), (k, v = {}) => k.replace(/\{(\w+)\}/g, (_, n) => v[n]), () => focused.push(1), () => 1, () => null);
    const b = new Cls(); Object.assign(b, { _attachments: [], _sessionId: 'run-1', _textarea: { closest: () => null, parentElement: null }, _getBackend: () => 'claude', _renderAttachments() { }, _ws: { send: (m) => sent.push(m) } });
    b._given = GIVEN.createGivenPictures({ load: async (r) => new File([r.id === 'text' ? Buffer.from('no picture') : PNG], `${r.id}.png`), add: (files, tag) => b._pictureDoor().hand(files, tag), untray: (id) => b._untray(id) });
    return { b, toasts, focused, sent, names: () => b._attachments.map((a) => a.rowId || a.name).join() };
  };
  const s = scene(); await s.b._addImageAttachment([new File([PNG], 'mine.png')]); await turns(); s.b.setDraftPictures(hub([row('a'), row('b')])); await turns(20);
  ok(s.names() === 'mine.png,a,b' && s.focused.length === 1 && s.toasts.length === 0, 'the person\'s own first, then those that came back, in the hub\'s order; only a person\'s own act takes the keys', { names: s.names(), focused: s.focused.length });
  s.b._attachments.splice(1, 1); s.b._takeOffGiven('a'); s.b._takeOffGiven('a'); ok(is(s.sent, [{ type: 'draft-pictures-remove', sessionId: 'run-1', ids: ['a'] }]), 'the ✕ on one of them tells the hub, once', s.sent);
  s.b.setDraftPictures(hub([])); ok(s.names() === 'mine.png', 'its row is over: the picture leaves the box, the person\'s own stays', s.names());
  const order = scene(); let hold = null; order.b._given = GIVEN.createGivenPictures({ load: (r) => new Promise((done) => { const f = () => done(new File([PNG], `${r.id}.png`)); if (r.id === 'a') hold = f; else f(); }), add: (files, tag) => order.b._pictureDoor().hand(files, tag) });
  order.b.setDraftPictures(hub([row('a'), row('b')])); await turns(20); const early = order.names(); hold(); await turns(20); ok(early === 'b' && order.names() === 'a,b', 'the first one is slower: it stands in its own place all the same', { early, names: order.names() });
  const edit = scene(); edit.b._editingQueueId = 'q-1'; edit.b.setDraftPictures(hub([row('a')])); await turns(20); ok(edit.names() === '' && is(edit.b._picsAfterEdit.map((a) => a.rowId), ['a']), 'a queued message is open for editing, and takes no picture: it waits beside the box', edit.names());
  edit.b.setDraftPictures(hub([])); ok(is(edit.b._picsAfterEdit, []), '…and leaves from there too', edit.b._picsAfterEdit);
  const slow = scene(); let sh = null; slow.b._editingQueueId = 'q-1'; slow.b._given = GIVEN.createGivenPictures({ load: (r) => new Promise((done) => { const f = () => done(new File([PNG], `${r.id}.png`)); if (r.id === 'a') sh = f; else f(); }), add: (files, tag) => slow.b._pictureDoor().hand(files, tag) });
  slow.b.setDraftPictures(hub([row('a'), row('b')])); await turns(20); sh(); await turns(20); ok(is(slow.b._picsAfterEdit.map((a) => a.rowId), ['a', 'b']), '…in their order there too', slow.b._picsAfterEdit.map((a) => a.rowId));
  const bad = scene(); bad.b.setDraftPictures(hub([row('text')])); await turns(20); ok(bad.toasts.length === 0 && bad.b._given.chips()[0].state === 'refused' && bad.b._given.chips()[0].why.code === 'not_image', 'one that the box does not take says so on its chip, not in a toast that nobody asked for', bad.b._given.chips());
  await bad.b._addImageAttachment([new File([Buffer.from('no picture')], 'mine.txt')]); ok(bad.toasts.length === 1, '…a person\'s own refused one is answered by the toast, as before', bad.toasts);
  const rs = scene(anchored(SRC.slice(from, to), 'tray.splice(i < 0 ? tray.length : i, 0, picture);', 'tray.push(picture);', 'as they come')); let rh = null;
  rs.b._given = GIVEN.createGivenPictures({ load: (r) => new Promise((done) => { const f = () => done(new File([PNG], `${r.id}.png`)); if (r.id === 'a') rh = f; else f(); }), add: (files, tag) => rs.b._pictureDoor().hand(files, tag) });
  rs.b.setDraftPictures(hub([row('a'), row('b')])); await turns(20); rh(); await turns(20); ok(rs.names() === 'b,a', 'RED (each at the end): the slower one stands behind the other', rs.names());
  // THE CONNECTION WAS LOST BEHIND A SEND, and nobody can say whether it went: its words come back into the box (_wordsGivenBack), and so does the picture that the hub's list has
  const w0 = SRC.indexOf('\n  _wordsGivenBack(id) {'), w1 = SRC.indexOf('\n  }\n', SRC.indexOf('\n  _picsBack(list) {', w0)) + 5; if (w0 < 0 || w1 < w0) throw new Error('src/lib/chat-input.js: _wordsGivenBack is not where this suite cuts it');
  const lost = async (mine, takenAfterAll) => {
    const v = scene(SRC.slice(from, to) + mine); v.b.setDraftPictures(hub([row('a')])); await turns(20); await v.b._addImageAttachment([new File([PNG], 'mine.png')]); const pics = v.b._attachments; v.b._attachments = []; v.b._given.sent(['a']); v.b._sentAwaiting = new Map([['m-1', { text: 'words', attachments: pics }]]);
    v.b._wordsGivenBack('m-1'); const back = v.names(); v.b.setDraftPictures(hub(takenAfterAll ? [] : [row('a')]), { attach: true }); await turns(20); return { back, after: v.names(), kept: [...v.b._sentAwaiting.values()].map((p) => `${p.text}|${p.attachments.map((a) => a.rowId || a.name).join()}`).join() };
  };
  const own = SRC.slice(w0, w1), li = await lost(own, false), lj = await lost(own, true), lr = await lost(anchored(own, 'if (rows.length) this._picsBack(rows);', '', 'the words alone'), false);
  ok(is(li, { back: 'a', after: 'a', kept: '|mine.png' }), 'words given back after the connection was lost bring the hub\'s picture along, once; a pasted one waits for the hub\'s refusal, as before', li);
  ok(lj.back === 'a' && lj.after === '', '…the hub had taken the message after all: its next list is without the row, and the picture leaves the box', lj);
  ok(lr.after === '', 'RED (the words alone): the hub has the picture, and no page shows it', lr);
  // an action of the page (a button's fixed text) goes through the same send: what the person's message waits for holds it back no more than the person's own attachments go with it
  const s0 = SRC.indexOf('\n  sendText(text, '), s1 = SRC.indexOf('\n  }\n', s0) + 5; if (s0 < 0 || s1 < s0) throw new Error('src/lib/chat-input.js: sendText is not where this suite cuts it');
  const act = (src) => {
    const Cls = new Function('loadDraft', 'saveDraft', 'showToast', 't', `return class {${src} };`)(() => '', () => { }, () => { }, (k) => k), b = new Cls(), given = { waiting: () => 1 }; let seen = null, threw = false;
    Object.assign(b, { _attachments: ['mine'], _textarea: { value: 'half a line' }, _sessionId: 'run-1', _given: given, _renderAttachments() { }, _send() { seen = this._attachments.length; return !(this._given && this._given.waiting() > 0); } });
    const r = { went: b.sendText('/compact'), seen, box: b._textarea.value, back: b._given === given && is(b._attachments, ['mine']) };
    b._send = () => { throw new Error('made up'); }; try { b.sendText('/compact'); } catch { threw = true; } return { r, after: threw && b._given === given };
  };
  const { r: mine, after } = act(SRC.slice(s0, s1)), held = act(anchored(SRC.slice(s0, s1), 'const given = this._given; this._given = null;', 'const given = this._given;', 'it waits too')).r, bare = act(anchored(SRC.slice(s0, s1), 'try { sent = this._send() !== false; } finally { this._given = given; }', 'sent = this._send() !== false; this._given = given;', 'no finally')).after;
  ok(is(mine, { went: true, seen: 0, box: 'half a line', back: true }), 'a button of the page sends its own text while a picture is on its way; the person\'s words, attachments and pictures stand in the box as before', mine);
  ok(held.went === false, 'RED (the pictures not set aside): the button does nothing until the picture is there', held);
  ok(after === true && bare === false, 'a send that throws in there leaves the box its pictures; RED (laid back behind it alone): every later paste of this window throws', { after, bare });
});

await section('⑨ its send, a connection that is lost, a box that ends', async () => {
  const SRC = read('src/lib/chat-input.js'), VIEW = read('src/lib/chat-view.js'), door0 = SRC.slice(SRC.indexOf('\n  _addImageAttachment(files) {'), SRC.indexOf('\n  _renderAttachments() {'));
  const cut = (name) => { const a = SRC.indexOf(`\n  ${name}(`), b = SRC.indexOf('\n  }\n', a) + 5; if (a < 0 || b < a) throw new Error(`src/lib/chat-input.js: ${name} is not where this suite cuts it`); return SRC.slice(a, b); };
  const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from('0000000d4948445200000010000000100806000000', 'hex'), Buffer.alloc(40)]);
  /** the composer's own methods; its toasts, its frames, its clock (`clock`: what waits, run by hand) and its fetches (`asked`) are the suite's */
  const composer = (...edit) => {
    let src = door0 + ['_typedIn', '_send', 'refusedSend', '_wordsBack', 'putBack', '_announceUnsent', '_todaysRoad', '_wordsGivenBack', '_picsBack', 'setReadOnly'].map(cut).join('') + ['gaveAway', 'giveBack'].map((n) => { const l = SRC.split('\n').find((x) => x.startsWith(`  ${n}(`)); if (!l) throw new Error(`src/lib/chat-input.js: ${n} is not where this suite cuts it`); return `\n${l}\n`; }).join(''); if (edit.length) src = anchored(src, ...edit);
    const v = { toasts: [], frames: [], lost: [], asked: [], clock: [] }, D = { createImageDoor: DOOR.createImageDoor, heldOf: DOOR.heldOf, refusalText: DOOR.refusalText, showToast: (m) => v.toasts.push(m), t: (k, o = {}) => k.replace(/\{(\w+)\}/g, (_, n) => o[n]), lateFocus() { }, startNow: () => 1, imageLimitsOf: () => null, loadDraft: () => '', saveDraft() { }, PUTBACK_SEP: '\n\n' };
    const b = v.b = new (new Function('D', `const { ${Object.keys(D).join(', ')} } = D; return class {${src} };`)(D))();
    Object.assign(b, { _attachments: [], _sessionId: 'run-1', _textarea: { value: '', style: {}, closest: () => null, parentElement: null, dispatchEvent: () => true }, _element: { style: {} }, _getBackend: () => 'claude', _renderAttachments() { }, _ws: { send: (m) => v.frames.push(m) }, _onSend() { }, showTyping() { }, _judgeHeldDraft() { }, _sendModes: () => ({}), _wordWaitEnds() { }, _heldDraft: null });
    b._given = GIVEN.createGivenPictures({ load: async (r, signal) => { v.asked.push({ id: r.id, signal }); return new File([PNG], `${r.id}.png`); }, add: (files, tag) => b._pictureDoor().hand(files, tag), untray: (id) => b._untray(id), onLost: (n) => v.lost.push(n), onTold: (ids) => b._givenOver(ids), later: (fn, ms) => { const w = { fn, ms }; v.clock.push(w); return w; }, cancel: (w) => { v.clock = v.clock.filter((x) => x !== w); } });
    v.names = () => b._attachments.map((a) => a.rowId || a.name).join();
    v.enter = (text) => { b._textarea.value = text; const r = b._send(); return typeof r === 'string' ? r : { sent: r, box: b._textarea.value }; };
    return v;
  };
  /** a file of the person's whose read ends when the suite says so, each time it is read */
  const slowFile = () => { const f = new File([PNG], 'mine.png'), reads = []; f.arrayBuffer = () => new Promise((r) => reads.push(() => r(new Uint8Array(PNG).buffer))); return { f, reads }; };

  // ENTER RIGHT BEHIND A PASTE
  const paste = async (...edit) => { const v = composer(...edit), s = slowFile(); v.b._addImageAttachment([s.f]); await turns(20); const empty = v.enter(''), first = v.enter('look at this'), said = v.toasts.length, out = v.frames.length; s.reads[0]?.(); await turns(20); const then = typeof v.enter('look at this'), f = v.frames.at(-1); return { empty, first, said, out, then, picture: !!f && String(f.text).includes('"type":"image"'), words: !!f && String(f.text).includes('look at this') }; };
  const p = await paste(), rp = await paste('if (coming) { this._sayPicturesComing(); return false; }   // the words stay', '// the words stay', 'it does not wait');
  ok(is(p, { empty: { sent: false, box: '' }, first: { sent: false, box: 'look at this' }, said: 2, out: 0, then: 'string', picture: true, words: true }), 'Enter while the pasted picture is still being read: nothing goes, the words stay in the box and it is said; once it is read, both go', p);
  ok(typeof rp.first === 'string' && rp.out === 1, 'RED (it does not wait): the words go without the picture', rp);
  const back = composer(); back.b.setDraftPictures(hub([coming('a')])); const bw = back.enter('go on'); back.b.setDraftPictures(hub([row('a')])); await turns(20); back.enter('go on'); ok(bw.sent === false && back.frames.length === 1 && is(back.frames[0].draftPictures, ['a']), 'one that comes back with a message is waited for in the same way, and the message names its row to the hub', { bw, frames: back.frames.length });

  // A READ THAT ENDS TOO LATE: tried again meanwhile, and the first one comes in behind
  const hung = async (...edit) => { const v = composer(...edit), s = slowFile(); v.b._addImageAttachment([s.f]); await turns(20); for (const w of v.clock.filter((x) => x.ms === GIVEN.SILENT_MS)) w.fn(); const at = v.b._given.chips().map((c) => c.state).join(); v.b._given.again('own-1'); await turns(20); s.reads[0](); await turns(20); const early = v.names(); s.reads[1](); await turns(20); return { at, early, names: v.names() }; };
  const hg = await hung(), rh = await hung('if (tag.run.over) return; ', '', 'late all the same');
  ok(is(hg, { at: 'failed', early: '', names: 'mine.png' }), 'a read that hung and was tried again: what the first one still brings goes nowhere, and the picture is there once', hg);
  ok(rh.names === 'mine.png,mine.png', 'RED (the door takes a read that is over): it stands in the message twice', rh);

  // A SEND THAT THE HUB REFUSED, with one row that is over by then (another page sent that picture)
  const refused = async (...edit) => { const v = composer(...edit); v.b.setDraftPictures(hub([row('a'), row('b')])); await turns(20); const id = v.enter('with both'); v.b.setDraftPictures(hub([row('b')])); const put = v.b.refusedSend(id), names = v.names(); v.enter(v.b._textarea.value); return { put, names, rows: v.frames.at(-1).draftPictures }; };
  const rf = await refused(), rrf = await refused('for (const a of p.attachments) if (a.rowId && !still.has(a.rowId)) delete a.rowId;', '', 'a row that is over');
  ok(is(rf, { put: 'restored', names: 'a.png,b', rows: ['b'] }), 'a send that was refused gives words and pictures back; the one whose row is over is the person\'s own from here on', rf);
  ok(is(rrf.rows, ['a', 'b']), 'RED (it keeps its row): the next message names a row that the hub does not have', rrf);

  // ONE THAT GOES TO SOMEBODY ELSE OF A TEAM, by the team's own road (src/lib/team-at.js): the picture that had come back is over once it is there, and back in the box where it did not go
  const byTeam = async (there, ...edit) => { const v = composer(...edit); let held = null; v.b._reach = { route: ({ attachments }) => { held = attachments; return true; } }; v.b.setDraftPictures(hub([row('a')])); await turns(20); const went = v.enter('@name-b look'); v.b.setDraftPictures(hub([row('a')])); await turns(20); const meanwhile = v.names(); if (there) v.b.gaveAway(held); else v.b.giveBack('@name-b look', held); await turns(20); return { went: went.sent, meanwhile, names: v.names(), told: v.frames.filter((f) => f.type === 'draft-pictures-remove').map((f) => f.ids.join()) }; };
  const tt = await byTeam(true), tb = await byTeam(false), ro = await byTeam(true, 'if (ids.length) this._givenOver(ids); }', '}', 'the hub is not told');
  ok(is(tt, { went: true, meanwhile: '', names: '', told: ['a'] }) && is(tb, { went: true, meanwhile: '', names: 'a', told: [] }), 'a picture that had come back and goes to another of the team leaves the hub\'s list as it is there; where it did not go it stands in the box again, once', { tt, tb });
  ok(!ro.told.length, 'RED (the hub is not told): its list has the picture still, the next page brings it back, and it may go out twice', ro);

  // THE LINE BROKE BEHIND A MESSAGE WITHOUT WORDS, and nobody can say whether it went
  const wordless = async (...edit) => { const v = composer(...edit); v.b.setDraftPictures(hub([row('a')])); await turns(20); await v.b._addImageAttachment([new File([PNG], 'mine.png')]); const id = v.enter(''); v.b._todaysRoad(id, ''); return { names: v.names(), kept: (v.b._sentAwaiting.get(id) || { attachments: [] }).attachments.map((a) => a.rowId || a.name).join(), said: v.toasts.length }; };
  const wl = await wordless(), rw = await wordless("    if (put === 'none' && this._sentAwaiting?.get(id)?.attachments.length) this._wordsGivenBack(id);", '', 'words alone');
  ok(is(wl, { names: 'a', kept: 'mine.png', said: 1 }), 'the picture that the hub still names comes back into the box, as one behind words does; a pasted one waits for the hub\'s refusal', wl);
  ok(rw.names === '' && rw.said === 1, 'RED (only behind words): the hub has the picture, and this page shows it at its next load', rw);
  const act = composer(); act.b._sentAwaiting = new Map([['x', { text: '', attachments: [], action: true }]]); act.b._todaysRoad('x', ''); ok(act.b._sentAwaiting.has('x'), '…an action of the page (Compact now) keeps its entry: its refusal can still be said', [...act.b._sentAwaiting.keys()]);

  // ONE ROW IS ONE PICTURE
  const twice = async (...edit) => { const v = composer(...edit); v.b.setDraftPictures(hub([row('a')])); await turns(20); v.b._trayGiven({ name: 'again.png' }, 'a'); return v.names(); };
  ok((await twice()) === 'a' && (await twice('    this._untray(id);   // one row is one picture', '    // one row is one picture', 'each one laid')) === 'a,a', 'a row that is laid once more takes the place of its picture; RED (each one laid): it stands there twice');

  // THE RUN ENDED: nobody sees this box any more, and the hub keeps its rows for the next run's
  const ends = async (...edit) => { const v = composer(...edit); let sig = null; v.b._given.end(); v.b._given = GIVEN.createGivenPictures({ load: (r, signal) => { v.asked.push(r.id); sig = signal; return new Promise(() => { }); }, add: () => { }, onLost: (n) => v.lost.push(n), onTold: (ids) => v.b._givenOver(ids), later: () => 0, cancel() { } });
    v.b.setDraftPictures(hub([row('a')])); await turns(); v.b.setReadOnly(); v.b.setDraftPictures(hub([row('b'), { id: 'm', lost: 1 }])); await turns(); return { ended: sig.aborted, asked: v.asked.join(), lost: v.lost.length, told: v.frames.length }; };
  const en = await ends(), ren = await ends("    this._given?.end();   // row B-1e68: nothing is fetched for a box that nobody sees; the hub keeps its rows for the next run's\n", '', 'it goes on');
  ok(is(en, { ended: true, asked: 'a', lost: 0, told: 0 }), 'the run ended: its box fetches nothing any more, and what does not come back is left for the box that the person sees next', en);
  ok(ren.ended === false && ren.asked === 'a,b' && ren.told === 1, 'RED (it goes on): the pictures are fetched for a box that is hidden, and again for the next one', ren);

  // the window hands the hub's word over with the moment it came: an answer that waited for its rebuild is judged by when it arrived
  const line = (has) => { const l = VIEW.split('\n').filter((x) => x.includes(has)); return l.length === 1 ? l[0] : `throw new Error('${l.length} lines')`; }, heard = [], view = { _chatInput: { setDraftPictures: (said, how) => heard.push([said, how]) } };
  new Function('meta', 'rxAt', line("if ('draftPictures' in meta)")).call(view, { draftPictures: 'word' }, 7); const t0 = performance.now(); new Function('msg', line('this._chatInput?.setDraftPictures?.(msg, ')).call(view, 'frame'); const [an, fr] = heard;
  ok(is(an, ['word', { at: 7, attach: true }]) && fr[0] === 'frame' && fr[1].at >= t0 && !fr[1].attach, 'the answer to an attach by its own moment, a frame by now', heard);
});

report();
