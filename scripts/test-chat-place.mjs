#!/usr/bin/env node
// A READER KEEPS THEIR PLACE OVER A REDRAW (the long-conversation floor, unit 12's second page, commit 2a; row B-54e3, 主开发 r16897).
//
// A chat window is drawn anew when the hub began again, when its list was let go and made anew, when a View History's file was replaced. In-process: the REAL
// methods of src/lib/chat-place.js, chat-view.js and chat-view-seek.js over a stand-in list whose cards have heights (a card never drawn has the browser's
// estimate of 80 px while the estimates are on), on a clock of the suite's own. No browser, no hub. §1 is PURE.
//   §1 WHICH CARD IT WAS (finderOf): by its record's name with no clock asked; by its words, its neighbours and the time where it names no record; never one
//      that only looks like it, where words repeat
//   §2 A WINDOW ON THE SCREEN: its own card, as far from the edge, in the redraw's own task and two seconds later; where the new list does not hold it, the
//      newest messages and one sentence; one who scrolls is let go, and stands where they scrolled to
//   §3 A HIDDEN WINDOW: the place is owed to its show, over the first few cards of a history not loaded yet, over a second redraw, and where it was hidden
//      while its landing's own heights stood for a moment
//   §4 WHAT THE PERSON HAD OPEN: a card's parts, a run of steps, an answer picked and typed in an open question
//   §5 A VIEW HISTORY whose file was replaced: what is said, and when it stops
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own leg names; the first of all: the newest messages after a redraw.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { clock, run, takeClock, El, List, T0, words, talk, slab, opened, LOST, near } from './lib/chat-window-stand.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { COPY_STANDS } from '../src/lib/history-reask.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const VIEW_JS = 'src/lib/chat-view.js', PLACE_JS = 'src/lib/chat-place.js', SEEK_JS = 'src/lib/chat-view-seek.js', texts = new Map(), read = (rel) => { if (!texts.has(rel)) texts.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); return texts.get(rel); };
const { ChatView, REKEY_PAGE } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href), PLACE = await import(pathToFileURL(path.join(REPO, PLACE_JS)).href);
const MU = mutantCopies('chat-place', REPO);
const copyOf = async (rel, tag, edits) => { let src = read(rel); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${rel}`); return import(pathToFileURL(MU.write(rel, src, tag, { esm: true })).href); };
const placeWithout = async (tag, edits) => { const mod = await copyOf(PLACE_JS, tag, edits); class V extends ChatView { } mod.installChatPlace(V); return V; };
const seekWithout = async (tag, edits) => { const mod = await copyOf(SEEK_JS, tag, edits); class V extends ChatView { } mod.installChatSeek(V); return V; };
const alone = (V) => { V.prototype._askForPlace = V.prototype._holdPicture = null; return V; };   // the roads that ask nothing; a page that is asked for is test-chat-picture's
const viewWithout = async (tag, edits) => alone((await copyOf(VIEW_JS, tag, edits)).ChatView);
alone(ChatView);

takeClock();   // from here on the time is the suite's own

// ── §1 ──
console.log('§1 which card it was');
const text = (s, more = {}) => ({ id: 'a:h:q:8', role: 'user', content: [{ type: 'text', text: s }], ts: T0, ...more });
const finding = (P, was, i, now) => P.finderOf(now)(P.markerOf(was)(i));
await leg('§1 its name', async () => {
  const was = talk(20), now = talk(24, { clockOff: 5000 }).slice(4).map((m) => ({ ...m, id: m.id.replace('win:', 'view:') }));
  was[12].content[0].text = 'line 12: wh'; now[8].ts += 31000;
  ok(finding(PLACE, was, 12, now) === 8, 'a card that names its record is found by that name: another machine\'s clock, half a minute of writing and words that grew say nothing against it');
  const red = await copyOf(PLACE_JS, 'clocked', [['if (i != null && same(facts[i])) return i; }', 'if (i != null && same(facts[i]) && facts[i].head === mark.head && Math.abs(facts[i].ts - mark.ts) <= SAME_TIME_MS) return i; } if (names.length) return -1;']]);
  ok(finding(red, was, 12, now) === -1, 'RED (two seconds and the same words asked of a named card, the page as it was read): the reader\'s own card is refused');
  const call = (status, more) => ({ id: 'a:t:toolu_1', role: 'tool', toolCallId: 'toolu_1', status, ts: T0, content: [{ type: 'tool_call', toolName: 'Bash', input: { command: 'ls' } }], ...more });
  ok(finding(PLACE, [call('pending')], 0, [text('x'), call('complete', { id: 'b:s7', content: [{ type: 'tool_result', toolName: 'Bash', input: { command: 'ls' }, output: 'four' }] })]) === 1, 'a call whose result came is the same card, by its call\'s id');
  const PLACED = [{ ...text('and now the boats of the harbour'), id: 'a:h:two:99@L40' }], LATER = [{ ...text('and now the boats of the harbour'), id: 'b:h:two:99' }];
  ok(finding(PLACE, PLACED, 0, LATER) === -1 && finding(PLACE, PLACED, 0, [...LATER, ...PLACED]) === 1, 'a record the file holds twice is two cards: the earlier one, named with its line, is never taken for the later, whatever its words and its time');
  const line = await copyOf(PLACE_JS, 'noline', [['const ids = cardNames(m).map(cardKeyOf);', "const ids = cardNames(m).map((n) => cardKeyOf(n).replace(/@L\\d+/, ''));"]]);
  ok(finding(line, PLACED, 0, LATER) === 0, 'RED (its line taken off its name): the reader is taken to the later place');
});
await leg('§1 a number is no name', async () => {
  // a Codex list: thirty answers, each with a row of a sub-agent whose call the hub numbers by the row's place in its own list; `extra` cards only that hub held before them
  const list = (extra) => { const out = Array.from({ length: extra }, (_, i) => ({ id: `win:s${i}`, role: 'system', content: [{ type: 'text', text: `the hub says ${i}` }], ts: T0 })); for (const m of talk(30, { keys: 'h' })) { out.push(m); out.push({ id: `win:h:row${m.line}:90`, role: 'tool', toolCallId: `collab:/root/a:${out.length}`, toolName: 'Sub-agent', content: [{ type: 'tool_result', toolName: 'Sub-agent', input: {}, output: 'started' }], collab: { agentPath: '/root/a' }, ts: m.ts + 9000, line: m.line + 0.5 }); } return out; };
  const wrong = (P, extra) => { const was = list(extra), now = list(0), mark = P.markerOf(was), find = P.finderOf(now); return was.filter((m, i) => m.line != null && now[find(mark(i))]?.line !== m.line).length; };
  const good = [1, 2, 3].map((n) => wrong(PLACE, n)), red = await copyOf(PLACE_JS, 'counted', [["const isName = (k) => /^[mu]:/.test(k) || (/^t:/.test(k) &&", "const isName = (k) => /^[mut]:/.test(k) || (/^t:/.test(k) &&"]]), bad = [1, 2, 3].map((n) => wrong(red, n));
  ok(good.join() === '0,0,0', 'a sub-agent\'s row is numbered by the hub\'s own list: one, two or three cards more before it, and every card is still found', good);
  ok(bad.every((n) => n > 0), 'RED (every call\'s id a record\'s name): rows on other rows, and answers refused', bad);
  // one id a shape, on two calls hours and words apart: only a record's own name says that they are one
  const SHAPES = { toolu_01: 0, 'fc_9.3': 0, 'collab:/root/a:7': -1, 4120: -1, 'win:h:row90:12': -1, 'win:s7': -1 }, call = (id, n, command) => ({ id: `a:s${n}`, role: 'tool', toolCallId: id, status: 'complete', ts: T0 + n * 3600000, content: [{ type: 'tool_result', toolName: 'Bash', input: { command }, output: '' }] });
  const verdicts = (P) => Object.keys(SHAPES).map((id) => finding(P, [call(id, 1, 'look at the harbour')], 0, [call(id, 9, 'count the boats')])).join(), want = Object.values(SHAPES).join(), asName = [];
  for (const [tag, from, to] of [['shape1', 'collab:.*|\\d+|', '\\d+|'], ['shape2', 'collab:.*|\\d+|', 'collab:.*|'], ['shape3', '.*:h:[0-9a-z]+:\\d+(?:\\.\\d+)?|', ''], ['shape4', '|.*:s\\d+(?:\\.\\d+)?)$/s', ')$/s']]) asName.push(verdicts(await copyOf(PLACE_JS, tag, [[from, to]])));
  ok(verdicts(PLACE) === want && new Set(asName).size === 4 && !asName.includes(want), 'the four that a hub or a program counts (a sub-agent\'s row, a number, a hash of the words, a card\'s number) name no record, two of a record\'s own do; RED (each of the four taken for a name): that one does', { now: verdicts(PLACE), asName });
});
await leg('§1 its card is gone', async () => {
  const was = talk(30), without = (...gone) => talk(30).filter((m) => !gone.includes(m.line)), of = (now) => { const find = PLACE.finderOf(now), mark = PLACE.markerOf(was)(12); return [find(mark), now[find.instead(mark)]?.line ?? null]; };
  ok(JSON.stringify([of(without(12)), of(without(12, 13, 14)), of(without(12, 13, 14, 15, 16, 17)), of(without(7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17))]) === '[[-1,13],[-1,15],[-1,18],[-1,null]]', 'the card alone is gone: the nearest below it by its record\'s name stands in its place, or the one behind the nearest above; none within five cards: none');
});
await leg('§1 its words', async () => {
  const was = talk(30, { keys: 'h', clockOff: 5000 }), now = talk(34, { keys: 'h' }).slice(10);
  ok(finding(PLACE, was, 14, now) === 4, 'a card that names no record (every Codex card), another machine\'s clock five seconds off: its own words, and its neighbours\'');
  const wrote = talk(30, { keys: 'h', odd: { 29: { content: [{ type: 'text', text: 'line 29: what was' }], id: 'win:h:part:17' } } }), whole = talk(30, { keys: 'h', odd: { 29: { ts: T0 + 29 * 60000 + 30000 } } });
  ok(finding(PLACE, wrote, 29, whole) === 29, 'an answer still being written, half a minute long: its beginning is enough where the card above it is the same');
  const go = (at, key, more = {}) => text('continue', { id: `a:h:q:8${key}`, ts: T0 + at * 60000, ...more }), done = (at, s = 'done') => ({ id: `a:h:d${at}${s}:4`, role: 'assistant', content: [{ type: 'text', text: s }], ts: T0 + at * 60000 });
  const list = [text('first of all, look at the harbour', { id: 'a:h:one:33' }), go(1, ''), done(2), go(3, '.1'), done(4), text('and now the boats of the harbour', { id: 'a:h:two:32', ts: T0 + 5 * 60000 })];
  ok(finding(PLACE, list, 1, list) === 1 && finding(PLACE, list, 3, list) === 3, 'two «continue» of one name, each answered «done»: each is found, by its time');
  const cut = list.slice(3).map((m, i) => (i === 0 ? { ...m, id: 'a:h:q:8' } : m));
  ok(finding(PLACE, list, 3, cut) === 0, 'the list begins at the second now, and gives it the first one\'s name: still the second');
  ok(finding(PLACE, list, 1, cut) === -1, '…and the first is not in it: not found, though a card of its name and its words stands there');
  const notold = await copyOf(PLACE_JS, 'notold', [['(only || told(mark.before, over) || told(mark.after, under))', '(only)']]), notime = await copyOf(PLACE_JS, 'notime', [['timely = apart <= SAME_TIME_MS;', 'timely = false;']]);
  ok(finding(notold, wrote, 29, whole) === -1 && finding(notime, list, 3, list) === -1, 'RED (the words above and below no proof; the time no proof): the one, and the other, is not found');
  const alone = talk(30, { keys: 'h', odd: { 14: { ts: T0 + 14 * 60000 + 30000 } } }).filter((m) => m.line !== 13 && m.line !== 15), nosole = await copyOf(PLACE_JS, 'nosole', [['const only = mark.sole && mine.length === 1', 'const only = false && mine.length === 1']]);
  ok(finding(PLACE, talk(30, { keys: 'h' }), 14, alone) === 13 && finding(nosole, talk(30, { keys: 'h' }), 14, alone) === -1, 'half a minute off and both its neighbours gone: the only card of its words on both lists is it; RED (that no proof): not found');
  const red = await copyOf(PLACE_JS, 'byhash', [['const names = mark.keys.filter(isName)', "const names = mark.keys.filter((k) => isName(k) || k.startsWith('h:'))"]]);
  ok(finding(red, list, 1, cut) === 0, 'RED (a hash taken for a record\'s name): the wrong «continue»');
  const LONG = 'please go on with the work as we said', on = (at, key) => text(LONG, { id: `a:h:g:${LONG.length}${key}`, ts: T0 + at * 60000 }), filler = (from, n) => talk(from + n, { keys: 'h' }).slice(from);
  const before = [on(0, ''), ...filler(1, 20)], after = [...filler(8, 13), on(3, ''), ...filler(40, 5)];
  ok(finding(PLACE, before, 0, after) === -1, 'words said once in each list, but behind cards that stood below the reader: another message of the same words, not found');
  const side = await copyOf(PLACE_JS, 'anyside', [['      if (up.some((n) => n >= i) || down.some((n) => n <= i)) continue;\n', '']]);
  ok(finding(side, before, 0, after) === 13, 'RED (the side not asked): the reader is taken to the same words, twenty messages on');
  ok(finding(PLACE, [text('T', { id: 'a:h:t:1' })], 0, [text('Two boats', { id: 'a:h:u:9', ts: T0 })]) === -1, 'one letter is the beginning of anything: not found by it alone');
});
await leg('§1 words that repeat', async () => {
  // the same prompt every ten minutes, answered alike each time: 120 cards, of which the new list has the newest 50. `mid`: one card with words of its own, at that place
  const day = (mid) => Array.from({ length: 120 }, (_, i) => (i === mid ? { id: 'a:h:mid:80', role: 'assistant', content: [{ type: 'text', text: 'the wind has turned to the north since' }] } : i % 2 ? { role: 'assistant', content: [{ type: 'text', text: 'the harbour is quiet, no boat came in' }], id: `a:h:ans:99.${i}` } : { role: 'user', content: [{ type: 'text', text: 'look at the harbour and say what is new' }], id: `a:h:ask:99.${i}` })).map((m, i) => ({ ...m, ts: T0 + (i >> 1) * 600000 + (i % 2) * 20000, line: i }));
  const over = (P, mid) => { const was = day(mid), now = day(mid).slice(-50), mark = P.markerOf(was), find = P.finderOf(now), at = was.map((m, i) => now[find(mark(i))]?.line ?? null); return { gone: at.slice(0, 70).filter((x) => x != null).length, own: at.slice(70).filter((x, i) => x === 70 + i).length }; };
  const good = [over(PLACE, -1), over(PLACE, 85)], noclock = over(await copyOf(PLACE_JS, 'noclock', [['(off != null && (only', '(true && (only']]), -1), far = over(await copyOf(PLACE_JS, 'far', [['      if (!one && off > CLOCKS_MS) continue;\n', '']]), 85);
  ok(JSON.stringify(good) === '[{"gone":0,"own":50},{"gone":0,"own":50}]', 'a card that is gone has fifty that look like it, neighbours and all: it is not found, and each that is there is found as itself', good);
  ok(noclock.gone > 0 && far.gone > 0, 'RED (like neighbours a proof with no clock; no bound of time): readers taken hours on, in silence', { noclock, far });
  const LONG = 'please go on with the work as we said', at = (n) => text(LONG, { id: 'a:h:g:99', ts: T0 + n * 60000 }), lines = (a, b) => talk(b, { keys: 'h' }).slice(a), was = [at(0), ...lines(1, 31)], now = [...lines(8, 31), at(31)];
  const held = (P) => { const mark = P.markerOf(was), find = P.finderOf(now); return lines(8, 31).filter((m, i) => find(mark(8 + i)) === i).length; };
  const done = (n) => ({ id: 'a:h:d:99', role: 'assistant', content: [{ type: 'text', text: 'Done.' }], ts: T0 + n * 60000 }), short = (P) => finding(P, [done(3), ...lines(4, 7)], 2, [...lines(4, 7), done(7)]);
  const every = await copyOf(PLACE_JS, 'every', [['const seats = (side) => side.filter((s) => s.named || s.off == null || Math.abs(s.off - (clocks || 0)) <= CLOCKS_MS).map((s) => s.i)', 'const seats = (side) => side.map((s) => s.i)']]), bytes = await copyOf(PLACE_JS, 'bytes', [['f.head.length >= TELLING);', "Number(recordOf(k).split(':')[2]) >= TELLING);"]]);
  ok(held(PLACE) === 23 && short(PLACE) === 1, 'words above the reader that were said again at the end since say nothing of the side: long ones by their time, short ones never', { held: held(PLACE), short: short(PLACE) });
  ok(held(every) === 0 && short(bytes) === -1, 'RED (each a seat; a record\'s bytes taken for its words): the reader\'s own card is refused', { held: held(every), short: short(bytes) });
  // a prompt sent every day, answered «Nothing new.» each time: two lists that share these words and no card, a day between them
  const DAY = 24 * 3600000, ask = (ms) => text('look at the harbour and say what is new', { id: 'a:h:ask:39', ts: T0 + ms }), none = (ms) => ({ id: 'a:h:no:12', role: 'assistant', content: [{ type: 'text', text: 'Nothing new.' }], ts: T0 + ms });
  const one = talk(30, { keys: 'h' }), next = talk(130, { keys: 'h', clockOff: DAY - 100 * 60000 }).slice(100); one.splice(14, 2, ask(14 * 60000), none(15 * 60000)); next.splice(14, 2, ask(DAY + 14 * 60000), none(DAY + 15 * 60000));
  const brief = (a, b) => Array.from({ length: b - a }, (_, i) => ({ id: `a:h:s${a + i}:6`, role: (a + i) % 2 ? 'assistant' : 'user', content: [{ type: 'text', text: `say ${a + i}` }], ts: T0 + (a + i) * 60000 }));
  const sparse = (P) => { const mark = P.markerOf([at(0), ...brief(1, 31)]), find = P.finderOf([...brief(8, 31), at(31)]); return brief(8, 31).filter((m, i) => find(mark(8 + i)) === i).length; };
  const any = await copyOf(PLACE_JS, 'anyclock', [['const clocks = clocksOf([...above, ...below], mark.up.length + mark.down.length)', 'const clocks = middle([...above, ...below].filter((s) => s.off != null).map((s) => s.off))']]);
  ok(finding(PLACE, one, 14, next) === -1 && finding(PLACE, one, 15, next) === -1 && sparse(PLACE) === 23, 'one long text both lists hold, said again a day or half an hour later, says nothing of their clocks: tomorrow\'s answer is not today\'s, and between short messages it refuses nobody their own card', { sparse: sparse(PLACE) });
  ok(finding(any, one, 15, next) === 15 && sparse(any) === 0, 'RED (their clocks taken from any words both hold): the reader is taken a day on; and every card between is refused', { next: finding(any, one, 15, next), sparse: sparse(any) });
  const hour = [talk(30, { keys: 'h', clockOff: 3600000 }), 14, talk(34, { keys: 'h' }).slice(10)], never = await copyOf(PLACE_JS, 'never', [['return one >= 3 && one * 2 >= around ? at : null;', 'return null;']]);
  ok(finding(PLACE, ...hour) === 4 && finding(never, ...hour) === -1, 'another machine\'s clock a whole hour off, and most of the cards around say the same: the reader\'s own card; RED (a large difference never believed): not found');
});

// ── §2 ──
console.log('§2 a window on the screen');
const NOPLACE = [['    this._takePlace?.();   // where the reader stands and what they had open, before the cards go (src/lib/chat-place.js)\n    this._messageList.querySelectorAll(\'.chat-msg, .chat-msg-system\').forEach(el => { if (!this._placeKeeps?.(el)) el.remove(); });\n    this._gapRedraws = (this._gapRedraws || 0) + 1;   // 主开发 r10016 (a)', '    this._messageList.querySelectorAll(\'.chat-msg, .chat-msg-system\').forEach(el => el.remove());\n    this._gapRedraws = (this._gapRedraws || 0) + 1;   // 主开发 r10016 (a)']];   // stale-pins: kept — the red copy's own text
await leg('§2 its own card', async () => {
  const at = (Of) => { const conv = talk(200), w = opened(Of, conv).stand(170, -25), was = w.at(170); w.v._fullViewReset(slab(talk(205), 2)); const now = w.at(170), pinned = w.v._pinned, chain = w.v._fsbActive; w.go(2000); return { was, now, then: w.at(170), pinned, said: w.seen.said.length, end: w.end(), chain, w }; };
  const good = at(ChatView);
  ok(good.was === -25 && good.now === -25 && !good.pinned, 'the hub began again, five messages came since: the card being read stands where it stood, 25 px above the edge, in the redraw\'s own task: no picture is drawn between', { ...good, w: 0 });
  ok(near(good.then, -25) && good.said === 0 && good.w.traced('place:kept') === 1, 'two seconds later it still does, the browser\'s estimates back above it, and nothing is said', { ...good, w: 0 });
  good.w.v._onCreateMessage({ ...talk(206)[205] }); good.w.go(600);
  ok(near(good.w.at(170), -25), 'the next live message does not take the reader along', good.w.at(170));
  const red = at(await viewWithout('noplace', NOPLACE));
  ok(red.end && red.now !== -25, 'RED, first of all (no place taken, the release): the newest messages after the redraw', { ...red, w: 0 });
  const own = at(await placeWithout('ownscroll', [["      this._cancelForcedScroll?.('place');   // the load's own way to the end\n", '']]));
  ok(good.chain === false && own.chain === true, 'the load\'s own way to the end is called off with the landing; RED: it writes on against the place, frame by frame', { good: good.chain, red: own.chain });
  const ONCE = [['      if (!at) return;\n      this._putAt(at, top);\n', '      return;\n']];
  const once = at(await placeWithout('once', ONCE));
  ok(once.now === -25 && !near(once.then, -25), 'RED (held once only): the estimates come back above the card and it moves away', { ...once, w: 0 });
  const scrolled = (Of) => { const conv = talk(200), w = opened(Of, conv).stand(170, -25); w.v._fullViewReset(slab(conv, 2)); w.go(300); w.wheel(w.list.scrollTop - 200); const chose = w.at(170); w.go(2500); return { chose, then: w.at(170) }; };
  const own2 = scrolled(ChatView), left = scrolled(await placeWithout('once2', ONCE));
  ok(near(own2.chose, 175) && near(own2.then, 175), 'the person scrolls half a second after it: the hold lets go, and what they read now stays when the estimates come back', own2);
  ok(near(left.chose, 175) && !near(left.then, 175), 'RED (nothing held for one who scrolled): it moves away under them', left);
  const moved = (Of) => { const conv = talk(200), w = opened(Of, conv).stand(170, -25); w.v._fullViewReset(slab(conv, 2)); w.list.y = 160; w.go(1000); return w.at(170); }, bar = moved(ChatView), bare = moved(await seekWithout('screen', [['const d = at.getBoundingClientRect().top - edge() - below;', 'const d = at.getBoundingClientRect().top - top;']]));   // stale-pins: kept — the red copy's own text
  ok(near(bar, -25) && !near(bare, -25), 'a bar comes above the list meanwhile: the card goes down with it; RED (held to a place on the screen): the list is scrolled for it', { bar, bare });
  // a finger's throw: the list coasts on for a second with no touch to its name, over the moment the estimates come back. How often is it set back?
  const VH = { _readOnly: true }, coast = (Of, over) => { const w = opened(Of, talk(200), over).stand(170, -25); w.v._fullViewReset(slab(talk(200), 2)); w.go(1200); w.v._notePositioning('touchmove'); let back = 0; for (let i = 0; i < 60; i++) { w.list.scrollTop -= 20; const put = w.list.scrollTop; w.go(16); if (Math.abs(w.list.scrollTop - put) > 1) back++; } return back; };
  const free = [coast(ChatView), coast(ChatView, VH)], pulled = await placeWithout('pulled', [[' || goes() : stop', ' : stop'], ['this._disposed || this._readOnly || !list', 'this._disposed || !list']]), held = [coast(pulled), coast(pulled, VH)];
  ok(free[0] <= 1 && free[1] === 0 && held.every((n) => n > 2), 'a finger\'s throw goes on while the estimates come back: put right once for the new heights, and never held; in a View History, which has no estimates, not touched. RED (held to where it was then): set back again and again', { free, held });
  const page = (Of) => { const w = opened(Of, talk(200)).stand(170, -25); w.v._fullViewReset(slab(talk(200), 2)); w.go(300).wheel(w.list.scrollTop - 200); w.list.insertBefore(new El('div', 900, 'chat-msg chat-gap-msg'), w.list.children[0]); w.go(3000); return w.list.stable; };
  ok(page(ChatView) === true && page(await placeWithout('gapmsg', [["      if (!this._teleported && [...list.children].some((el) => el.classList?.contains('chat-gap-msg'))) return;\n", '']])) === false, 'an older page was drawn above meanwhile: its cards keep their real heights; RED: they fall to the estimates');
  const end = (Of) => { const conv = talk(200), w = opened(Of, conv).stand(170, -25); w.v._fullViewReset(slab(conv, 2)); w.go(300); w.wheel(99999); return w.v._pinned; };
  ok(end(ChatView) === true && end(await seekWithout('mute', [['if (stop && stop()) { if (!over && this._jumpGuardTimer === guard && !this._fsbActive) { over = true; clearTimeout(guard); judged(); } return false; }', 'if (stop && stop()) return false;']])) === false, 'they scroll to the end while it is held: the window follows the newest message again; RED (the hold\'s own mute left on): their scroll is not judged');
});
await leg('§2 the end is followed again before the estimates come back', async () => {
  // the landing's mute is over (1.1 s) and what stood below grows short: the live end is 20 px under the pane, the listener puts the pin on, and nobody acted. Then the estimates come back (1.6 s), and a message comes
  const again = (Of) => { const w = opened(Of, talk(200)).stand(195, -25); w.v._fullViewReset(slab(talk(200), 2)); const off = w.v._pinned; w.go(1200); w.card(199).h -= 100; w.list.onscroll(); const pin = w.v._pinned; w.go(496); const at = w.at(195); w.v._onCreateMessage({ ...talk(201)[200] }); w.go(208); let back = 0; for (let i = 0; i < 60; i++) { w.go(16); if (!w.end()) back++; } return { off, pin, at, back, end: w.end() }; };
  const good = again(ChatView), red = again(await placeWithout('pinheld', [["      if (this._pinned) return;   // the pin came back meanwhile by no act of theirs (the box grew, what stood below went): the view follows its end again, and a card held on would pull it back from what comes next\n", '']]));
  ok(good.off === false && good.pin === true && near(good.at, -25) && good.back === 0 && good.end, 'a landing\'s second hold and a pin that came back by itself: what they read is put right once for the new heights, and the next message has the end', good);
  ok(red.pin === true && red.back > 0 && !red.end, 'RED (held on, whatever the pin says): the view is pulled back from the message it follows', red);
});
await leg('§2 its card is drawn anew, or folds away', async () => {
  // a tenth of a second after the landing the reader's card is another element (an answer that grew, a tool that ended), and one above it finds its height
  const anew = (Of) => { const w = opened(Of, talk(200)).stand(170, -25); w.v._fullViewReset(slab(talk(200), 2)); w.go(400); const old = w.card(170), el = new El('div', 700, 'chat-msg'); el._rawMsg = old._rawMsg; el.dataset.msgId = old.dataset.msgId; el.seen = true; old.replaceWith(el); w.v._elements.set(el.dataset.msgId, el); w.card(165).h += 300; w.go(500); const soon = w.at(170); return { soon, then: w.go(2500).at(170) }; };
  const held = anew(ChatView), let0 = anew(await seekWithout('oldel', [['now = el.isConnected || !id ? el : this._elements?.get(id);', 'now = el;']]));
  ok(near(held.soon, -25) && near(held.then, -25) && !near(let0.soon, -25), 'the card they read is drawn anew while it is held: its new element is, there and when the estimates come back; RED (the old one alone): it moves away', { held, let0 });
  const fold = (Of) => { const w = opened(Of, talk(200)).stand(170, -25); w.v._fullViewReset(slab(talk(200), 2)); w.go(400); const st = w.list.scrollTop; w.card(170).classList.add('chat-run-collapsed'); w.go(800); const by = Math.round(w.list.scrollTop - st), next = w.at(171); w.go(2500); return { by, next, then: w.at(171) }; };
  const still = fold(ChatView), up = fold(await seekWithout('nobox', [['now.isConnected && now.offsetHeight > 0 ? now : null;', 'now.isConnected ? now : null;']]));
  ok(Math.abs(still.by) <= 2 && near(still.then, still.next) && Math.abs(up.by) > 300, 'it folds into its run meanwhile: nothing holds it, the list stays, and what stands at the edge now is held while the estimates come back; RED (held with no height): the list is thrown up', { still, up });
});
await leg('§2 what a landing tells the page', async () => {
  const over = () => ({ _posIndicator: new El('div', 0, 'hidden') }), tell = (Of) => { const w = opened(Of, talk(200), over()).stand(170, -25); w.v._landingFrame = false; w.v._fullViewReset(slab(talk(205), 2)); const mark = w.v._landingFrame, pill = w.v._posIndicator; w.go(48); return { mark, after: w.v._landingFrame, pill: pill.classList.contains('hidden') ? null : pill.textContent }; };
  const now = tell(ChatView), nopill = tell(await placeWithout('nopill', [[/      this\._updatePosIndicator\?\.\(\);[^\n]*\n/, '']])), nomark = tell(await placeWithout('noframe', [['this._markLandingFrame?.(); this._traceExpect(', 'this._traceExpect(']]));
  ok(now.pill === '156–205 / 205' && nopill.pill !== now.pill, 'the pill «a–b / n» counts the new list as soon as the reader stands in it; RED: the old numbers, or none, till they scroll', { now, nopill });
  ok(now.mark === true && now.after === false && !nomark.mark, 'its frame is marked, so that a notch of the wheel in it is counted from the place landed on; RED: it is not', { now, nomark });
});
await leg('§2 an open question and the bound of the list', async () => {
  // they follow the end and answer a question; the list is drawn anew, and forty cards were held meanwhile: with them it goes over the hard bound (made small here), and the oldest go
  const odd = { 198: { permission: { requestId: 'ask-1' }, status: 'pending', role: 'tool', toolCallId: 'toolu_q' } }, all = talk(241, { odd }), some = (from, to) => all.slice(from, to).map((m) => ({ ...m }));
  const scene = (Of) => {
    const w = opened(Of, some(0, 200)), q = w.card(198), lay = w.v._onCreateMessage; q.querySelector('.chat-ask-form').value = 'half an ans';
    w.v._onCreateMessage = function (m) { lay.call(this, m); if (this._pinned && !this._loadingHistory) this._trimTop(); }; w.v._onOp = (op) => w.v._onCreateMessage(op.message);   // as the page's own does
    w.v._resetQueue = some(201, 241).map((message, i) => ({ op: { op: 'create', seq: 9 + i, message }, epoch: 2 })); w.v._fullViewReset(slab(all, 2, { messages: some(21, 201), totalCount: 201, opSeq: 8 }));
    const now = w.card(198); return { same: now === q, value: now?.querySelector('.chat-ask-form')?.value ?? null, first: w.v._messages[0].line, n: w.v._messages.length };
  };
  const now = scene(await viewWithout('small', [['const FOLD_DOM_CEILING = 3000;', 'const FOLD_DOM_CEILING = 200;']])), red = scene(await viewWithout('counted', [['const FOLD_DOM_CEILING = 3000;', 'const FOLD_DOM_CEILING = 200;'], ["')].filter((el) => !this._placeKeeps?.(el));", "')];"]]));
  ok(now.same && now.value === 'half an ans' && now.first > 21 && now.n <= 200 && !(red.same && red.value === 'half an ans'), 'the oldest cards go, and the question they are answering is not taken for the oldest: it stands in its place, with what was typed; RED (counted with them): it goes first, and its name with it', { now, red });
});
await leg('§2 no layout where none is needed', async () => {
  const looks = (act) => { let n = 0; const back = []; for (const [C, names] of [[List, ['clientHeight', 'scrollHeight', 'scrollTop']], [El, ['offsetTop', 'offsetHeight']]]) for (const k of names) { const d = Object.getOwnPropertyDescriptor(C.prototype, k); back.push(() => Object.defineProperty(C.prototype, k, d)); Object.defineProperty(C.prototype, k, { ...d, get() { n++; return d.get.call(this); } }); } try { act(); } finally { for (const f of back) f(); } return n; };
  // `up`: they read further up; `busy`: they scrolled a moment before the hide
  const hides = (Of, up, busy = false) => { const w = opened(Of, talk(200)); if (up) w.stand(170, -25); if (busy) { w.v._notePositioning('wheel'); w.list.scrollTop -= 40; run(20); } return looks(() => w.v.setHidden('desktop', true)); };
  const none = [hides(ChatView, false), hides(ChatView, true), hides(ChatView, true, true)], each = hides(await placeWithout('athide', [['if (this._pinned) this._notePlace();', 'this._notePlace();']]), true);
  ok(none.join() === '0,0,0' && each > 0, 'a window is hidden by a switch of the desktop, which hides many at once: no height and no scroll is read, whoever reads it; RED (its place read there): a layout for each', { none, each });
  const line = (Of) => { const w = opened(Of, talk(200)); return looks(() => { w.v._placeSoon(); clock.jobs.filter((j) => j.id === w.v._placeTimer).forEach((j) => j.f()); }); };
  const follows = line(ChatView), first = line(await placeWithout('first', [['still = () => list.scrollHeight', 'at0 = list.scrollHeight, still = () => list.scrollHeight']]));
  ok(follows === 0 && first > 0, 'nor each time a window that follows the newest message moves with it; RED (asked first): each time', { follows, first });
});
await leg('§2 its card is gone', async () => {
  const scene = (Of, px, odd = {}, gone = [170]) => { const w = opened(Of, talk(200)).stand(170, px); w.v._fullViewReset(slab(talk(200, { odd }).filter((m) => !gone.includes(m.line)), 2)); return { next: w.at(171), said: w.go(2000).seen.said.length, then: w.at(171) }; };
  const cut = scene(ChatView, -25), folded = scene(ChatView, -25, { 170: { gone: true } }, []);
  ok(cut.next === 0 && near(cut.then, 0) && cut.said === 0, 'the one card at the edge is in the new list no more: the next one stands there, whole, and nothing says the place is lost', cut);
  ok(folded.next === 0 && folded.said === 0, 'the new list has it, and the page shows it no more: the same', folded);
  const red = scene(await placeWithout('oneonly', [['const i = find.instead(place.mark);', 'const i = -1;']]), -25);
  const tall = (Of, h = 60) => { const w = opened(Of, talk(200, { odd: { 170: { h: 2400 } } })).stand(170, 0).stand(170, -1500); w.v._fullViewReset(slab(talk(200, { odd: { 170: { h } } }), 2)); return [w.at(170), w.go(2000).at(170)]; }, whole = tall(ChatView), past = tall(await placeWithout('past', [['      if (at.offsetHeight + top < 1) top = 0;', '      if (false) top = 0;']]));
  ok(whole[0] === 0 && near(whole[1], 0) && past[0] === -1500, 'read far down in a card that is short in the new list: it stands at the edge, whole; RED (as far below its top as before): the list stands many cards further on', { whole, past });
  const deep = tall(ChatView, 2400), guess = tall(await placeWithout('guess', [['      this._setStableHeights(true, { why: \'place\' });   // before', '      // before'], ['      let want = 0;\n', '      let want = 0; this._setStableHeights(true, { why: \'place\' });\n']]), 2400);
  ok(deep[0] === -1500 && near(deep[1], -1500) && guess[0] === 0, 'read far down in a card that is as long in the new list: it stands as it stood. RED (its height asked while it is the browser\'s estimate): its first line stands at the edge', { deep, guess });
  ok(red.said === 1 && red.next !== 0, 'RED (one card decides): the newest messages and the sentence, the next card being there', red);
});
await leg('§2 a fault in it', async () => {
  const scene = (Of) => { const w = opened(Of, talk(200)).stand(170, 0), print = console.error, told = []; w.v._readPlace = () => { throw new Error('a fault of the suite'); }; let threw = 0; console.error = (...a) => told.push(a.join(' ')); try { for (const n of [2, 3]) try { w.v._fullViewReset(slab(talk(200), n)); w.go(400); } catch { threw++; } } finally { console.error = print; w.v._disposed = true; } const once = (xs) => xs.filter(Boolean).length; return { cards: w.list.children.length, end: w.end(), threw, traced: once(w.seen.traces.map(([x, m]) => x === 'place:failed' && m.what === 'take')), told: once(told.map((x) => x.includes('(take)'))) }; };
  const now = scene(ChatView), red = scene(await placeWithout('bare', [['      try { return f(); } catch (e) {\n', '      return f(); try { } catch (e) {\n']]));
  ok(now.cards === 50 && now.end && now.threw === 0 && now.traced === 1 && now.told === 1, 'where the place cannot be read the redraw goes on as if none were kept, and the fault is said once', now);
  ok(red.threw > 0, 'RED (not caught): the redraw itself fails', red);
});
await leg('§2 when it is spent, and what is written meanwhile', async () => {
  // what was held is laid behind the slab: here a card above the reader
  const drain = (Of) => { const w = opened(Of, talk(200)).stand(170, -25); w.v._onOp = () => { const el = new El('div', 500, 'chat-msg'); el.seen = true; w.list.insertBefore(el, w.card(160)); }; w.v._resetQueue = [{ op: { op: 'create', seq: 9 }, epoch: 2 }]; w.v._fullViewReset(slab(talk(200), 2, { opSeq: 8 })); return w.at(170); };
  const now = drain(ChatView), red = drain(await viewWithout('undrained', [['    this._drainResetQueue(held, msg);\n', ''], ['    this._spendPlace?.(msg);   // behind the drain', '    this._spendPlace?.(msg); this._drainResetQueue(held, msg);   // behind the drain']]));
  ok(now === -25 && red !== -25, 'a card that was held is laid above the reader first, and their own stands where it stood; RED (landed before it): it is pushed down', { now, red });
  // shown a moment ago, and the list moved by itself while its heights came back: no scroll of theirs, and no place of theirs
  const shown = (Of) => { const w = opened(Of, talk(200)).stand(170, -25).hide(true); w.go(300).show(true).go(200); w.list.scrollTop -= 900; w.go(300); w.v._fullViewReset(slab(talk(200), 2)); return w.at(170); };
  const kept = shown(ChatView), took = shown(await placeWithout('settling', [["const shown = !this._suspended && Date.now() >= (this._resumeSettleUntil || 0);", 'const shown = !this._suspended;']])), wrote = shown(await placeWithout('settling2', [["      if (Date.now() < (this._resumeSettleUntil || 0)) { this._placeSoon(); return; }\n", '']]));
  ok(kept === -25 && took !== -25 && wrote !== -25, 'drawn again within a second of its show, while its heights come back: the place written before the hide; RED (read there; or written there): wherever the list stood just then', { kept, took, wrote });
});
await leg('§2 who follows', async () => {
  const conv = talk(200), w = opened(ChatView, conv); w.v._fullViewReset(slab(talk(203), 2)); w.go(500);
  ok(w.end() && w.v._pinned && !w.v._owedPlace && w.seen.said.length === 0, 'a window that follows the newest message goes on following it, in silence');
  const asked = (Of, act) => { const x = opened(Of, conv).stand(170, 0); x.v._noteUserNav('jumpToBottom'); x.go(100); act?.(x); x.v._fullViewReset(slab(talk(203), 2)); x.go(500); return { end: x.end(), at: x.at(170), said: x.seen.said.length, follows: x.v._pinned }; };
  const down = asked(ChatView), up = asked(ChatView, (x) => x.stand(170, 30)), red = asked(await placeWithout('noask', [[" || (this._endAsked && !this._readerActedSince(this._endAsked))", '']]));
  ok(down.end && down.follows && down.said === 0 && near(up.at, 30) && !up.follows && red.at === 0, 'the ↓ pressed far up, and the hub went away before its page came: the end they asked for; one who scrolled since stands where they scrolled to. RED (the press not asked): their old place', { down, up, red });
  const hid = (Of) => { const x = opened(Of, conv).stand(170, 0); x.v._noteUserNav('jumpToBottom'); x.go(100).hide().go(300); x.v._fullViewReset(slab(talk(203), 2)); x.go(300).show().go(3000); return { end: x.end(), at: x.at(170), follows: x.v._pinned }; };
  const gone = hid(ChatView), kept = hid(await placeWithout('shownonly', [['|| (this._endAsked && !this._readerActedSince', '|| (!this._suspended && this._endAsked && !this._readerActedSince']])), top = hid(await viewWithout('nopress', [['if (this._owedPlace || this._endAsked) this._placeAtShow?.();', 'if (this._owedPlace) this._placeAtShow?.();']]));
  ok(gone.end && gone.follows && near(kept.at, 0) && !top.end, 'the ↓ pressed, then another tab, and the hub went away: at the show the end, followed. RED (asked of a shown window alone): their old place; RED (not looked at by the show): a list that forgot its scroll stands at its first card', { gone, kept, top });
  const later = (Of) => { const x = opened(Of, conv).stand(170, 0); x.v._noteUserNav('jumpToBottom'); x.list.scrollTop = 99999; x.go(400); const came = x.v._pinned; x.list.scrollTop -= 2000; x.go(400); const line = x.list.children.find((c) => c.offsetTop + c.offsetHeight > x.list.scrollTop)._rawMsg.line, was = x.at(line); x.v._fullViewReset(slab(talk(200), 2)); return { came, was, now: x.at(line) }; };
  const stays = later(ChatView), thrown = later(await viewWithout('askedfor', [['if (on) this._newMsgCount = this._endAsked = 0;', 'if (on) this._newMsgCount = 0;']]));   // stale-pins: kept — the red copy's own text
  ok(stays.came && stays.now === stays.was && thrown.now !== thrown.was, 'the end they pressed for came, and they scrolled up again by a road that names nobody (a dragged selection): their place is kept. RED (the press still open): the end', { stays, thrown });
});
await leg('§2 a Codex list', async () => {
  const w = opened(ChatView, talk(200, { keys: 'h' })).stand(165, 10); w.v._fullViewReset(slab(talk(202, { keys: 'h', clockOff: -5000 }), 2));
  ok(w.at(165) === 10, 'cards that name no record, read again on a clock five seconds off: the reader\'s own', w.at(165));
});
await leg('§2 a card only the hub holds', async () => {
  const hubs = { 168: { id: 'win:s168', role: 'system' } }, w = opened(ChatView, talk(200, { odd: hubs })).stand(168, 0); w.v._fullViewReset(slab(talk(200).filter((m) => m.line !== 168), 2));
  ok(w.at(169) === 60 + (168 * 37) % 200, 'the hub\'s own card at the edge is in no list read from the file: the first card below it stands where it stood', w.at(169));
  const named = (Of, key) => opened(Of, talk(200, { odd: { 168: { id: `win:${key}`, role: 'system' } } })).stand(168, 0).v._place.id !== `win:${key}`, KEYS = ['s168', 'bp:1', 'n:1', 'bs:1', 'gm:1', 'af:1', 'u:one', 't:one', 'h:one:3', 's4k2x9ab.7'], blind = await placeWithout('hubs', [['const isHubs = (k) => /', 'const isHubs = (k) => false && /']]);
  ok(KEYS.map((k) => (named(ChatView, k) ? 1 : 0)).join('') === '1111110000' && !named(blind, 's168'), 'each of the six kinds a hub makes itself names no place; a record\'s, a call\'s and a hash\'s does, and a line\'s of a run whose name begins with an s and a digit; RED (none known): the hub\'s own card is the reader\'s place');
});
await leg('§2 not in the new list', async () => {
  const lose = (Of, over) => { const w = opened(Of, talk(200)).stand(152, 0); Object.assign(w.v, over); w.v._fullViewReset(slab(talk(260), 2)); w.go(500); return w; };
  const w = lose(ChatView);
  ok(w.end() && w.v._pinned && w.seen.said.join() === LOST && !w.v._owedPlace, 'sixty messages came since: the newest messages, followed, and one sentence', w.seen.said);
  w.v._fullViewReset(slab(talk(261), 3)); w.go(300);
  ok(w.seen.said.length === 1, 'said once: a window at its end has no place to lose');
  const over = { _hideHistoryStatus() { }, _historyStatus: { isConnected: true, dataset: { kind: 'error' } } }, row = lose(ChatView, over), kept = lose(await placeWithout('row', [['      this._placeUnsaid = false;\n      this._showHistoryStatus(', "      this._placeUnsaid = false; if (this._historyStatus?.dataset.kind === 'error') return;\n      this._showHistoryStatus("]]), over);
  ok(row.end() && row.seen.said.join() === LOST && row.v._historyStatus.dataset.kind === 'info' && kept.seen.said.length === 0, 'a row «couldn\'t load» of the old list stands: it goes, and the sentence is said. RED (that row left): they stand at the newest messages and nobody says why', { said: row.seen.said, red: kept.seen.said });
  const behind = (Of) => { const doc = { visibilityState: 'hidden', on: [], addEventListener(type, f) { this.on.push([type, f]); } }; globalThis.document = doc; try { const x = lose(Of); x.go(9000); const quiet = x.seen.said.length; doc.visibilityState = 'visible'; for (const [type, f] of doc.on) if (type === 'visibilitychange') f(); return { quiet, said: x.seen.said.join() }; } finally { delete globalThis.document; } };
  const seen = behind(ChatView), unseen = behind(await placeWithout('behind', [["if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {", 'if (false) {']]));
  // row B-448c: a view that ends meanwhile (replaced while its window lives on) waits for nothing any more: what the page kept of it held the whole view till somebody looked
  const ends = (Of) => { const doc = { visibilityState: 'hidden', on: [], addEventListener(type, f) { this.on.push([type, f]); }, removeEventListener(type, f) { this.on = this.on.filter(([t, g]) => t !== type || g !== f); } }; globalThis.document = doc; try { const x = lose(Of); x.go(9000); const waited = doc.on.length; x.v._placeAwaitsPage?.(); return { waited, left: doc.on.length }; } finally { delete globalThis.document; } };
  const ended = ends(ChatView), held = ends(await placeWithout('awaits', [["document.removeEventListener('visibilitychange', seen);", '']]));
  ok(ended.waited === 1 && ended.left === 0 && held.left === 1 && /\n  dispose\(\) \{[\s\S]{0,1400}this\._placeAwaitsPage\?\.\(\);/.test(read(VIEW_JS)), 'a view that ends while it waits for the page to be looked at takes its wait along; RED (not taken off): the page holds it', { ended, held });
  ok(seen.quiet === 0 && seen.said === LOST && unseen.quiet === 1, 'the page is in the background: the sentence waits till it is looked at, for it hides itself after six seconds. RED: it is said to nobody', { seen, unseen });
});
await leg('§2 an older jump', async () => {
  const hit = (Of) => { const w = opened(Of, talk(200)); w.v._setStableHeights(true); w.stand(170, 0); let again = 0; w.v._search = { _lastRevealAt: clock.now, _lastRevealRun: () => { again++; } }; w.v._fullViewReset(slab(talk(200), 2)); w.go(2500); return { again, at: w.at(170) }; };
  const now = hit(ChatView), red = hit(await placeWithout('replay', [["      this._setStableHeights?.(false, { recenter: false, why: 'place' });   // an older jump's landing, or a search's, is not made again over the new cards\n", '']]));
  ok(now.again === 0 && near(now.at, 0) && red.again === 1, 'a search hit shown just before the redraw is not shown again over the new cards; RED: it is', { now, red });
});
await leg('§2 the page asks it', async () => {
  const V = read(VIEW_JS), listener = V.slice(V.indexOf("this._messageList.addEventListener('scroll', () => {"));
  ok(listener.slice(0, 200).includes('this._placeSoon?.();') && V.includes('installChatPlace(ChatView);') && V.includes('clearTimeout(this._placeTimer);'), 'the scroll listener writes it before it decides anything, and a closed view writes no more');
  const row = REKEY_PAGE.find((r) => r[0] === '_place'), renamed = (Of) => { const w = opened(Of, talk(200)).stand(170, -7).hide(); row[3](w.v, w.v._place.mark.id, 'win:u:new-name'); const conv = talk(200); conv[170].id = 'win:u:new-name'; w.v._fullViewReset(slab(conv, 2)); w.show(); run(16); return w.at(170); };
  const now = renamed(ChatView), red = renamed(await placeWithout('oldname', [['p.mark.id = to; p.mark.keys = [...new Set([cardKeyOf(to), ...p.mark.keys])];', 'p.mark.id = to;']]));
  ok(row[1] === 'moved' && now === -7 && red !== -7, 'a card whose name changed meanwhile (a typed message whose record came) is found by the new one; RED (the mark keeps the old one alone): it is not', { now, red });
});

// ── §3 ──
console.log('§3 a hidden window');
await leg('§3 drawn again while it is hidden', async () => {
  for (const [box, how] of [[false, 'by a tab (no box at all)'], [true, 'by a desktop']]) {
    const w = opened(ChatView, talk(200)).stand(171, -12).hide(box); w.go(300); w.v._onCreateMessage({ ...talk(201)[200] }); w.v._fullViewReset(slab(talk(201), 2)); w.go(2000);
    const owed = !!w.v._owedPlace; w.show(box); run(16); const now = w.at(171); w.go(4000);
    ok(owed && now === -12 && near(w.at(171), -12) && w.seen.said.length === 0, `hidden ${how}, drawn again out of sight: at its show, before the first picture, the reader's own card`, { owed, now, then: w.at(171) });
  }
  const w = opened(ChatView, talk(200)).stand(152, 0).hide(); w.v._fullViewReset(slab(talk(260), 2)); w.go(9000); const quiet = w.seen.said.length; w.show().go(400);
  ok(quiet === 0 && w.seen.said.join() === LOST && w.end(), 'its card is not in the new list: the sentence comes at the show, not to nobody (it hides itself after six seconds)', { quiet, said: w.seen.said });
  const early = opened(await placeWithout('early', [['if (this._disposed || this._suspended || !this._messageList.clientHeight) return;', 'if (this._disposed) return;'], ['if (this._disposed || this._suspended) return;   // its show asks again', 'if (this._disposed) return;']]), talk(200)).stand(152, 0).hide(true); early.v._fullViewReset(slab(talk(260), 2)); early.go(200);
  ok(early.seen.said.length === 1, 'RED (settled while hidden): it is said where nobody sees it', early.seen.said);
  const rungs = (Of) => { const x = opened(Of, talk(200)).stand(152, 0).hide(); x.v._fullViewReset(slab(talk(260), 2)); x.go(300); x.show(); return { armed: (x.v._resumeRetailTimers || []).length, pinned: x.v._pinned, snap: x.v._pinnedAtSuspend }; }, arms = rungs(ChatView), bare = rungs(await viewWithout('norungs', [[/      if \(this\._owedPlace \|\| this\._endAsked\) this\._placeAtShow\?\.\(\);[^\n]*\n/, '']])), nosnap = rungs(await placeWithout('nosnap', [[' this._pinnedAtSuspend = true; }\n      });', ' }\n      });']]));
  ok(arms.armed > 0 && arms.pinned && arms.snap && bare.armed === 0 && !nosnap.snap, 'that window goes to its end with the show\'s own repair behind it, as one that followed the end (its heights settle late); RED: with none; RED: the repair\'s own evidence missing', { arms, bare, nosnap });
  const end = opened(ChatView, talk(200)).hide(); end.v._fullViewReset(slab(talk(203), 2)); end.go(500); end.show().go(3000);
  ok(end.end() && end.v._pinned && end.seen.said.length === 0, 'one that followed the end follows it at its show', { end: end.end(), said: end.seen.said });
});
await leg('§3 hidden while its landing settles', async () => {
  const away = (Of, box) => { const w = opened(Of, talk(200)).stand(170, -25); w.v._fullViewReset(slab(talk(200), 2)); w.go(500).hide(box).go(3000); w.show(box); run(16); return [w.at(170), w.go(4000).at(170)]; };
  const now = [away(ChatView, false), away(ChatView, true)], notowed = await placeWithout('notowed', [['(owed || Date.now() < (this._placeLanded?.until || 0)) ?', 'owed ?']]), red = [away(notowed, false), away(notowed, true)];
  ok(now.flat().every((x) => near(x, -25)), 'drawn again, and half a second later the person goes to another tab, or to another desktop: at the show their own card stands where it stood, though the estimates came back meanwhile', now);
  ok(red.every(([x]) => !near(x, -25)), 'RED (landed once, nothing owed): other messages, a thousand pixels off, and no word', red);
});
// the hub hands the six cards it has, the history to come
const ring = (n) => slab(talk(n).slice(-6), 2, { totalCount: 6, historyNotLoaded: 'not_shown' });
const sceneOf = (Of) => { const w = opened(Of, talk(200)).stand(170, -8).hide(); w.v._historyNotShown = true; w.v._sayHistoryNotLoaded = () => { }; w.v._reaskEvent = () => { }; w.v._fullViewReset(ring(203)); w.go(300); w.show().go(3000); return w; };
await leg('§3 the history not loaded yet', async () => {
  const w = sceneOf(ChatView), first = { end: w.end(), owed: !!w.v._owedPlace, said: w.seen.said.length };
  ok(first.end && first.owed && first.said === 0, 'the hub hands the few cards it has: the window stands at them, says nothing, and the place stays owed', first);
  w.v._historyNotShown = false; w.v._fullViewReset(slab(talk(203), 3));
  ok(w.at(170) === -8 && !w.v._owedPlace, 'the whole list comes: the reader\'s own card', w.at(170));
  const moves = (Of) => { const m = sceneOf(Of); m.wheel(40); const chose = m.at(197); m.hide().go(300); m.show(); run(16); const shown = m.at(197); m.go(300); m.v._fullViewReset(ring(203)); m.go(300); const again = m.at(197); m.v._historyNotShown = false; m.v._fullViewReset(slab(talk(203), 3)); m.go(100); return { chose, shown, again, then: m.at(197) }; };
  const own = moves(ChatView), wrote = moves(await placeWithout('wrote', [['if (owed && !owed.held && (this._pinned || !this._readerActedSince(owed.since) || still())) return;', 'if (owed && !owed.held) return;']])), tab = moves(await placeWithout('tab', [['{ place, held: false, since: Date.now() } : null;   // hidden while', '{ place, held: !!owed, since: Date.now() } : null;   // hidden while']]));
  ok(own.chose === -40 && near(own.shown, -40) && near(own.again, -40) && near(own.then, -40), 'the person scrolls among the few cards: that is where they read now, over a tab and back, over the few cards drawn again, and in the whole list', own);
  ok(!near(wrote.then, -40), 'RED (their scroll not written while the place is owed): the whole list takes them elsewhere', wrote);
  ok(!near(tab.shown, -40), 'RED (a hidden window\'s place taken for one that stands): the list comes back at its beginning', tab);
  const press = (Of) => { const x = sceneOf(Of); x.v._notePositioning('wheel'); x.v._resetPending = {}; x.v._settlePlace(); x.list.scrollTop = 40; run(60); return Math.round(x.list.scrollTop); };   // the wheel turned, and its scroll a moment behind it
  const stays = press(ChatView), sent = press(await placeWithout('sent', [['if (waits) { if (!this._readerActedSince(owed.since)) this._scrollToBottom(); return; }', 'if (waits) { this._scrollToBottom(); return; }']]));
  ok(stays === 40 && sent !== 40, 'they have just turned the wheel, and a further answer finds the place still owed: they are not sent to the end; RED: they are', { stays, sent });
  const idle = (Of) => { const x = sceneOf(Of); x.v._pinned = false; x.v._notePositioning('wheel'); x.list.scrollTop += 60; x.go(400); x.v._historyNotShown = false; x.v._fullViewReset(slab(talk(203), 3)); return x.go(100).at(170); };
  const kept = idle(ChatView), lost = idle(await placeWithout('anyact', [[' || still())) return;', ')) return;']]));
  ok(near(kept, -8) && !near(lost, -8), 'they turn the wheel at the end of the few cards, and nothing moves: the place stays the one it was; RED (any act taken for a move): it is one of the few cards, at the edge', { kept, lost });
  const soon = (Of) => { const x = sceneOf(Of); x.v._notePositioning('wheel'); x.list.scrollTop = 40; run(60); x.v._historyLoadedNow(); x.go(400); return { st: Math.round(x.list.scrollTop), said: x.seen.said.length }; }, there0 = soon(ChatView), sent0 = soon(await placeWithout('unwritten', [['      if (this._placeTimer && this._owedPlace && !this._owedPlace.held) this._notePlace();', '      if (false) this._notePlace();']]));
  ok(there0.st === 40 && there0.said === 0 && sent0.said === 1, 'the few cards were the whole list, said so sixty milliseconds after their scroll: they stay where they scrolled to; RED (that scroll not written yet): the newest messages and the sentence', { there0, sent0 });
  // a Codex list: «continue» stands twice, and the hub numbers the two by the list they are in: among the few cards the second has the first one's name
  const go = { content: [{ type: 'text', text: 'continue' }] }, numbered = (from) => { let n = 0; return talk(200, { keys: 'h', odd: { 160: go, 198: go } }).slice(from).map((m) => (m.content === go.content ? { ...m, id: `win:h:q:8${n++ ? `.${n - 1}` : ''}` } : m)); };
  const twice = (Of) => { const x = opened(Of, numbered(150)).stand(160, 0).hide(); x.v._historyNotShown = true; x.v._sayHistoryNotLoaded = () => { }; x.v._fullViewReset(slab(numbered(194), 2, { totalCount: 6, historyNotLoaded: 'not_shown' })); x.go(300).show().go(3000).hide().go(300).show().go(300); x.v._historyNotShown = false; x.v._fullViewReset(slab(numbered(150), 3)); return x.go(100).at(160); };
  const first2 = twice(ChatView), other = twice(await placeWithout('remark', [[/if \(owed && !owed\.held\) return;   \/\/ it goes by the list it was taken from[^\n]*\n/, '\n']]));
  ok(near(first2, 0) && !near(other, 0), 'hidden a second time over the few cards: the owed place keeps the mark of the list it was taken from; RED (marked anew by its name): the other «continue»', { first2, other });
  const holds = opened(ChatView, talk(200)).stand(196, 0).stand(196, 5).hide(); holds.v._historyNotShown = true; holds.v._sayHistoryNotLoaded = () => { }; const tail = slab(talk(200).slice(-12), 2, { totalCount: 12, historyNotLoaded: 'not_shown' }); holds.v._fullViewReset(tail); holds.show(); run(16); const there = holds.at(196); holds.go(2500).wheel(holds.list.scrollTop - 60); const moved = holds.at(196);
  holds.v._historyNotShown = false; holds.v._fullViewReset(slab(talk(200), 3));
  ok(near(there, 5) && near(moved, 65) && near(holds.at(196), 65), 'the few cards hold it: it stands there at once, a scroll from there moves the place, and the whole list keeps it', { there, moved, then: holds.at(196) });
});
await leg('§3 the whole list is on its way', async () => {
  // the hub says «loaded» in the answer whose redraw waits half a second for its turn
  const early = (Of) => { const w = sceneOf(Of); w.v._resetPending = {}; w.v._historyLoadedNow(); w.go(300); const said = w.seen.said.length; w.v._fullViewReset(slab(talk(203), 3)); return { said, at: w.at(170) }; };
  const now = early(ChatView), soon = early(await placeWithout('soon', [[' || !!this._resetPending; },', '; },']]));
  ok(now.said === 0 && now.at === -8 && soon.said === 1 && soon.at !== -8, 'its cards are on their way: nothing is given up before they stand; RED (that wait not asked): the place is lost half a second before it comes', { now, soon });
  const none = (Of) => { const w = sceneOf(Of); w.v._historyLoadedNow(); w.go(200); return { said: w.seen.said.join(), owed: !!w.v._owedPlace }; }, told = none(ChatView), silent = none(await viewWithout('silent', [["    if (this._owedPlace) setTimeout(() => this._settlePlace?.(), 0);   // the whole list is here: the reader's place is spent (a redraw of this very answer spends it first)\n", '']]));
  ok(told.said === LOST && !told.owed && silent.said === '' && silent.owed, 'the few cards were the whole list: said then; RED (the word «loaded» not heard): owed for good', { told, silent });
  const line = (Of) => { const w = opened(Of, talk(200)).stand(170, -8).hide(); w.v._sayHistoryNotLoaded = function () { this._historyNotLoadedEl = { isConnected: true, remove() { this.isConnected = false; } }; }; w.v._fullViewReset(ring(203)); w.show().go(500); return w.seen.said.length; };
  ok(line(ChatView) === 0 && line(await placeWithout('noline2', [[' || !!this._historyNotLoadedEl?.isConnected', '']])) === 1, 'the line «its history is not loaded» stands over the cards: the place stays owed at a show too; RED (the line not asked): given up');
});
await leg('§3 decided once', async () => {
  const sceneOf = (Of) => { const w = opened(Of, talk(200)).stand(170, -8).hide(true); w.v._historyNotShown = true; w.v._sayHistoryNotLoaded = () => { }; w.v._fullViewReset(slab(talk(200).slice(-6), 2, { totalCount: 6, historyNotLoaded: 'not_shown' })); w.show(true).go(3000); w.list.onscroll(); w.go(200); const stood = w.v._pinned; w.hide(true); w.v._historyNotShown = false; w.v._fullViewReset(slab(talk(201), 3)); w.go(200); w.show(true); run(16); return { stood, at: w.at(170), said: w.seen.said.length, w }; };
  const now = sceneOf(ChatView), then = now.w.go(5000).at(170);
  ok(now.stood && now.at === -8 && near(then, -8) && now.said === 0, 'hidden, drawn, shown at the end of the few cards, hidden, drawn again, shown: still the reader of the first redraw, and the show\'s own way to the end does not take them', { ...now, w: 0, then });
  const red = sceneOf(await placeWithout('twice', [['} else if (owed && !owed.held) owed.since = Date.now();', '} else if (owed && !owed.held && !this._followsEnd()) owed.since = Date.now();']]));
  ok(red.at !== -8, 'RED (asked again at the second redraw): the window had stood at the end of six cards, so the reader is one who follows', { ...red, w: 0 });
  const yank = sceneOf(await placeWithout('yank', [["      this._pinnedAtSuspend = false; this._clearResumeRetail?.();   // …and the show's\n", '']])).w.go(1400);   // read before the estimates come back, which would bring them home again: two jumps on the screen
  ok(!near(yank.at(170), -8), 'RED (the show\'s own way to the end not called off): it takes them there a moment later', yank.at(170));
  const pressed = (Of) => { const w = opened(Of, talk(200)).stand(170, -8).hide(); w.v._fullViewReset(slab(talk(201), 2)); w.v._noteUserNav('a card\'s press'); w.show().go(200); return { owed: !!w.v._owedPlace, kept: w.traced('place:kept'), said: w.seen.said.length }; };
  const door = pressed(ChatView), still = pressed(await placeWithout('still', [["      if (this._owedPlace) { this._trace?.('place:over', { via }); this._owedPlace = null; }\n", '']]));
  ok(!door.owed && door.kept === 0 && door.said === 0 && still.kept === 1, 'the person pressed a door that goes elsewhere: nothing is owed any more, and nothing is said; RED (still owed): they are taken back', { door, still });
});

// ── §4 ──
console.log('§4 what the person had open');
await leg('§4 a card\'s parts and a run', async () => {
  const odd = Object.fromEntries([166, 167, 168, 169].map((i) => [i, { step: true }])); odd[172] = { parts: ['chat-diff', 'chat-out'] }; odd[173] = { parts: ['chat-diff'] }; odd[174] = { parts: ['chat-thinking'], status: 'streaming' };
  const next = { ...odd, 173: { parts: ['chat-out'] }, 174: { parts: ['chat-thinking'], status: 'complete' } };
  // `step`: the reader stands on a step of the run, else on a card below it
  const open = (Of, step = true) => { const w = opened(Of, talk(200, { odd })).stand(172, 40), part = (i, n) => w.card(i).children[n]; part(172, 1).open = part(173, 0).open = part(174, 0).open = true; w.v._setRunOpen(w.v._runs[0], true); w.v._runStickyOpen.add(w.card(167)); const line = step ? 168 : 176; w.stand(line, -5); w.v._fullViewReset(slab(talk(201, { odd: next }), 2)); const now = w.at(line); w.go(2500); return { now, then: w.at(line), run: w.v._runs[0].open, sticky: w.v._runStickyOpen.has(w.card(167)), parts: [172, 173, 174].flatMap((n) => w.card(n).children.map((d) => d.open)).join() }; };
  const good = open(ChatView), below = open(ChatView, false);
  ok(good.now === -5 && near(good.then, -5) && good.run && good.parts === 'false,true,false,false', 'a step in a run they had opened: the run is open, the step where it stood, and the part they had opened on another card is open; not a part of another kind that stands in its place now, nor a thought the page itself held open while it was written', good);
  ok(below.now === -5 && near(below.then, -5) && below.run && below.sticky, 'the reader on a card below the run: the run they had opened is open all the same', below);
  const red = open(await placeWithout('shut', [["      if (this._placeOpen?.length || this._placeAsks?.length) this._placeTry('open', () => this._openAgain(waits || this._placeStillAsked()));\n", ''], ['    _openRest() { if (', '    _openRest() { return; if (']]), false);
  ok(red.parts === 'false,false,false,false' && !red.run && !red.sticky, 'RED (nothing opened again, the release): the part is shut, and the run', red);
  const kinds = open(await placeWithout('kinds', [['if (o.parts[i] != null && d.className === o.parts[i]) d.open = true;', 'if (o.parts[i] != null) d.open = true;']])), hand = open(await placeWithout('hand', [["m.status === 'streaming' ? [] : [...el", '[...el']]));
  ok(kinds.parts === 'false,true,true,false' && hand.parts === 'false,true,false,true', 'RED (by its number alone; the page\'s own hand taken for the person\'s): the other part is open, and the thought', { kinds: kinds.parts, hand: hand.parts });
  const pressed = (Of) => { const x = opened(Of, talk(200, { odd })).wheel(0), top = () => Math.round(x.v._runs[0].header.offsetTop - x.list.scrollTop); x.wheel(x.v._runs[0].header.offsetTop + 7).wheel(x.v._runs[0].header.offsetTop + 7); x.v._fullViewReset(slab(talk(201, { odd }), 2)); x.go(500); x.v._noteUserInput(); x.v._setRunOpen(x.v._runs[0], true); x.go(700); const soon = top(); return { soon, then: x.go(3000) && top() }; };
  const opens = pressed(ChatView), jumps = pressed(await placeWithout('nopresses', [[' || (this._lastUserScrollAt || 0) > since; },', '; },']]));
  ok(near(opens.soon, -7) && near(opens.then, -7) && !near(jumps.soon, -7), 'they press that head half a second after the landing: it opens where it stands; RED (a press no act): the head goes up by the run\'s height', { opens, jumps });
  const w = opened(ChatView, talk(200, { odd })).wheel(0); const head = w.v._runs[0].header; w.wheel(head.offsetTop + 7).wheel(head.offsetTop + 7); const was = head.offsetTop - w.list.scrollTop; w.v._fullViewReset(slab(talk(201, { odd }), 2)); const now = w.v._runs[0].header.offsetTop - w.list.scrollTop; w.go(2500); const h = w.v._runs[0].header;
  ok(was === -7 && now === -7 && near(h.offsetTop - w.list.scrollTop, -7) && !w.v._runs[0].open, 'a run they had left folded at the edge: its head stands there, and it stays folded', { was, now, then: h.offsetTop - w.list.scrollTop });
});
await leg('§4 a run, and who follows', async () => {
  // two runs, the first opened by hand: a window that follows its end closes every run but the last, except one that was opened to stay
  const step = { step: true }, odd = Object.fromEntries([166, 167, 168, 169, 190, 191].map((i) => [i, step]));
  // (their place is owed over the few cards of a history on its way: at their end the window follows again, till the whole list comes)
  const up = (Of) => { const w = opened(Of, talk(200, { odd })).stand(176, -5); w.v._setRunOpen(w.v._runs[0], true); w.stand(176, -5); Object.assign(w.v, { _historyNotShown: true, _sayHistoryNotLoaded() { }, _reaskEvent() { } }); w.v._fullViewReset(slab(talk(201, { odd }), 2, { messages: slab(talk(201, { odd }), 2).messages.slice(-6), totalCount: 6, historyNotLoaded: 'not_shown' })); w.go(1500); w.list.onscroll(); w.go(200); const ends = w.v._pinned; w.v._historyNotShown = false; w.v._fullViewReset(slab(talk(201, { odd }), 3)); return `${ends} ${w.v._runs.map((r) => r.open).join()} ${w.at(176)}`; };
  const now = up(ChatView), late = up(await placeWithout('latepin', [["      this._setPinned(false, 'place');   // before the pass over the runs, which closes what nobody opened in a window that follows\n      this._updateRuns();\n", "      this._updateRuns();\n      this._setPinned(false, 'place');\n"]])), twice = up(await placeWithout('twopass', [['if (open.length > still.length && !this._owedPlace) this._updateRuns();', 'if (open.length > still.length) this._updateRuns();']]));
  ok(now === 'true true,false -5' && late === 'true false,false -5' && twice === 'true false,false -5', 'a reader further up: the run they had opened is open; RED (the pass before the window is told that they follow no more; or once more before the landing): it is shut', { now, late, twice });
  const end = (Of) => { const w = opened(Of, talk(200, { odd: { ...odd, 194: { parts: ['chat-diff'] } } })); w.v._setRunOpen(w.v._runs[0], true); w.v._runStickyOpen.add(w.card(166)); w.card(194).children[0].open = true; w.v._fullViewReset(slab(talk(201, { odd: { ...odd, 194: { parts: ['chat-diff'] } } }), 2)); w.go(500); return `${w.v._runs.map((r) => r.open).join()} ${w.card(194).children[0].open} ${w.end()}`; };
  const follows = end(ChatView), loose = end(await placeWithout('loose', [['if (o.sticky) this._runStickyOpen?.add(c.el);', '']]));
  ok(follows === 'true,false true true' && loose === 'false,false true true', 'one who follows the newest message: the run they opened to stay, and the part of a card, are open again, and the window is at its end; RED (that word lost): the run is shut', { follows, loose });
  // the card they read stands alone in the old list, and is a step of a run in the new one
  const folds = (Of) => { const w = opened(Of, talk(200)).stand(168, -5); w.v._fullViewReset(slab(talk(201, { odd }), 2)); return [w.at(168), w.v._runs[0].open]; };
  const shows = folds(ChatView), hid = folds(await placeWithout('unrevealed', [['      if (!place.head && !(el.offsetHeight > 0)) this.revealRecord(el);\n', '']]));
  ok(shows.join() === '-5,true' && hid.join() !== '-5,true', 'their card has become a step of a run that is folded: the run is opened, and it stands where it stood; RED: it stands nowhere', { shows, hid });
});
await leg('§4 an answer half given', async () => {
  const odd = { 198: { permission: { requestId: 'ask-1' }, status: 'pending', role: 'tool', toolCallId: 'toolu_q' } };
  const give = (Of, next = odd, more = {}) => { const w = opened(Of, talk(200, { odd })), el = w.card(198); el.querySelector('.chat-ask-form').value = 'half an ans'; const moved = el.moved; w.v._fullViewReset(slab(talk(203, { odd: next }), 2, more)); w.go(400); const now = w.card(198), form = now && now.querySelector('.chat-ask-form'); return { same: now === el, stayed: el.moved === moved, value: form ? form.value : null, order: w.list.children.filter((c) => c.dataset.msgId).map((c) => c._rawMsg.line).join(), end: w.end(), el, w }; };
  const now = give(ChatView), all = talk(203).slice(-50).map((m) => m.line).join();
  ok(now.same && now.stayed && now.value === 'half an ans' && now.order === all && now.end, 'an answer half typed when the hub began again: the very element, never taken out of the page (the caret stays), in its place in the new list, for a window that follows the end as well', { ...now, el: 0, w: 0 });
  const red = give(await viewWithout('noplace4', NOPLACE));
  ok(!red.same && red.value === '', 'RED (the cards all go, the release): another box, and nothing in it', { ...red, el: 0, w: 0 });
  const over = give(ChatView, { 198: { ...odd[198], permission: { requestId: 'ask-1', resolved: 'allowed' }, status: 'complete' } });
  ok(!over.same && over.value === null && !over.el.isConnected && over.order === all, 'the question was answered elsewhere meanwhile: the new card, and the old one goes', { ...over, el: 0, w: 0 });
  const w = opened(ChatView, talk(200, { odd })), el = w.card(198); el.querySelector('.chat-ask-form').value = 'half an ans'; w.v._historyNotShown = true; w.v._sayHistoryNotLoaded = () => { };
  w.v._fullViewReset(slab(talk(203).slice(-3), 2, { totalCount: 3, historyNotLoaded: 'not_shown' })); const out = el.isConnected, cards = w.list.children.length; w.v._historyNotShown = false; w.v._fullViewReset(slab(talk(203, { odd }), 3));
  ok(!out && cards === 3 && w.card(198) === el && el.querySelector('.chat-ask-form').value === 'half an ans', 'the few cards of a history on its way do not hold it: it is kept, and stands again with the whole list', { out, cards });
  // its card's name changes between the two redraws (a typed message's record came), and nothing but the name is alike
  const renamed = (Of) => { const ask = { ...odd, 198: { ...odd[198], toolCallId: undefined } }, x = opened(Of, talk(200, { odd: ask })), q = x.card(198); q.querySelector('.chat-ask-form').value = 'half an ans'; x.v._historyNotShown = true; x.v._sayHistoryNotLoaded = () => { }; x.v._fullViewReset(slab(talk(203).slice(-3), 2, { totalCount: 3, historyNotLoaded: 'not_shown' })); REKEY_PAGE.find((r) => r[0] === '_place')[3](x.v, 'win:u:rec-198', 'win:u:new-name'); x.v._historyNotShown = false; x.v._fullViewReset(slab(talk(203, { odd: { 198: { ...ask[198], id: 'win:u:new-name', content: [{ type: 'text', text: 'other words' }], ts: T0 } } }), 3)); return x.list.querySelector('.chat-ask-form')?.value ?? null; };
  const known = renamed(ChatView), unknown = renamed(await placeWithout('askname', [[', ...(this._placeOpen || []), ...(this._placeAsks || [])]) if (p && p.mark', ']) if (p && p.mark']]));
  ok(known === 'half an ans' && unknown === '', 'its card has another name by the time the whole list comes: it is found by that one; RED (the reader\'s own card alone told): an empty box', { known, unknown });
  const quiet = (act) => { const print = console.error; console.error = () => { }; try { return act(); } finally { console.error = print; } };
  const fault = (Of) => quiet(() => { const x = opened(Of, talk(200, { odd })), q = x.card(198); q.querySelector('.chat-ask-form').value = 'half an ans'; x.v._applyElementMarks = (e) => { if (e === q) throw new Error('a fault of the suite'); }; x.v._fullViewReset(slab(talk(203, { odd }), 2)); return { stands: q.isConnected, asks: x.list.querySelectorAll('.chat-ask-form').length }; });
  const given = fault(ChatView), taken = fault(await placeWithout('taken', [["if (this._elements?.get(String(idOf(a.el))) !== a.el) a.el.remove();", 'a.el.remove();']]));
  ok(given.stands && given.asks === 1 && taken.asks === 0, 'a fault behind the moment the question was given back: it stays on the page, once; RED: the question is gone', { given, taken });
  const both = (Of) => { const x = opened(Of, talk(200, { odd: { 196: odd[198], 198: odd[198] } })), q = x.card(198); q.querySelector('.chat-ask-form').value = 'half an ans'; x.v._fullViewReset(slab(talk(203, { odd }), 2)); x.go(400); const forms = x.list.querySelectorAll('.chat-ask-form'); return { asks: forms.length, value: forms[0]?.value, order: x.list.children.filter((c) => c.dataset.msgId).map((c) => c._rawMsg.line).join() === all }; };
  const single = both(ChatView), double = both(await placeWithout('double', [['if (c && c.el.isConnected && this._giveAskBack', 'if (c && this._giveAskBack']]));
  ok(single.asks === 1 && single.value === 'half an ans' && single.order && !(double.asks === 1 && double.order), 'one question drawn twice in the old list: the later one, which was answered on the screen, is the one that stays; RED (the other given back too): two of it, or cards out of their order', { single, double });
  const thrown = (Of) => { const x = opened(Of, talk(200, { odd })), q = x.card(198); q.querySelector('.chat-ask-form').value = 'half an ans'; x.v.loadHistory = () => { throw new Error('the slab'); }; let threw = false; try { x.v._fullViewReset(slab(talk(203, { odd }), 2)); } catch { threw = true; } const left = q.isConnected; delete x.v.loadHistory; x.v._fullViewReset(slab(talk(203, { odd }), 3)); return { threw, left, same: x.card(198) === q, value: q.querySelector('.chat-ask-form').value, asks: x.list.querySelectorAll('.chat-ask-form').length }; };
  const bad = thrown(ChatView), stays = thrown(await viewWithout('stays', [['this._seqPoisoned = true; this._placeThrown?.(); throw e;', 'this._seqPoisoned = true; throw e;']]));   // stale-pins: kept — the red copy's own text
  ok(bad.threw && !bad.left && bad.same && bad.value === 'half an ans' && bad.asks === 1 && stays.left, 'the redraw threw: the question leaves the empty list with the others, and the next redraw has it, once, with what was typed; RED: it is left standing alone', { bad, stays });
});

// ── §5 ──
console.log('§5 a View History');
await leg('§5 its file was replaced', async () => {
  const view = (Of = ChatView) => { const w = opened(Of, talk(200), { _readOnly: true, _residentMark: 'm1', _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'conv', cwd: '/w' }) }); w.v._noteResidentMark = function () { this._residentMark = `m${(this.marks = (this.marks || 1) + 1)}`; }; w.v._reloadHistory = () => { w.seen.asks++; }; w.v._reopenForce = true; return w; };
  const answer = (w, conv) => { w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: conv.length }); return w.go(200); };
  const w = view().stand(170, 3); w.v._residentMoved('m1'); const first = w.seen.said.length; answer(w, talk(204));
  ok(w.seen.asks === 1 && first === 0 && w.at(170) === 3 && w.seen.said.length === 0, 'asked again and drawn: the reader stands where they stood, and nothing says they lost their place', { first, at: w.at(170), said: w.seen.said });
  const far = view().stand(152, 0); far.v._residentMoved('m1'); answer(far, talk(260));
  ok(far.end() && far.seen.said.join() === LOST, 'their card is not in the new list: the newest, and today\'s sentence, once', far.seen.said);
  // its list is answered between, as the map's own ask behind each redraw is (one refused again with nothing of it answered is said the second time: test-copy-stands-windows ⑦)
  const often = (Of, act) => { const x = view(Of).stand(170, 3); for (let i = 0; i < 3; i++) { x.v._residentMoved(x.v._residentMark); if (x.seen.asks > i) { answer(x, talk(200)); x.v._residentAnswered(); } act?.(x); } return x; };
  const loop = often(ChatView);
  ok(loop.seen.asks === 2 && loop.seen.said.join() === 'This history could not be read as this window shows it.' && !!loop.v._historyStatus.retry, 'a file written anew all the time, nobody at the window: the third time within a minute it is not drawn again, says so, and waits for a press', { asks: loop.seen.asks, said: loop.seen.said });
  const tended = often(ChatView, (x) => x.wheel(x.list.scrollTop + 1)), follows = view(); for (let i = 0; i < 4; i++) { follows.v._residentMoved(follows.v._residentMark); answer(follows, talk(200)); follows.v._residentAnswered(); }
  ok(tended.seen.asks === 3 && follows.seen.asks === 4, 'one the person scrolls between, and one that follows the end, are never stopped', { tended: tended.seen.asks, follows: follows.seen.asks });
  // the real road of the second asking, the hub's answer in the suite's hand
  const asks = (Of, how, start = (x) => x.v._residentMoved('m1')) => { const x = opened(Of, talk(200), { _readOnly: true, _residentMark: 'm1', _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'conv', cwd: '/w' }) }).stand(170, 3); let answered, late; Object.assign(x.v, { _viewSpecNow: () => ({ sessionId: 'win' }), _reaskEvent() { }, ws: { request(ask, f, o) { answered = f; late = o.onTimeout; return () => { }; } } }); start(x); x.go(600); const word = x.seen.said.join(), row = x.v._historyStatus?.dataset.kind || null; how(answered, () => late()); x.go(200); return { word, row, after: x.v._historyStatus?.dataset.kind || null, at: x.at(170) }; };
  const drawn = (f) => f({ type: 'attached', sessionId: 'win', messages: slab(talk(204), null).messages, totalCount: 204 }), came = asks(ChatView, drawn), failed = asks(ChatView, (f) => f({ type: 'error', sessionId: 'win' })), never = asks(ChatView, (f, late) => late()), mute = asks(await viewWithout('nomsg', [["this._reopenForce ? this._beginHistoryLoad(t('Loading messages…')) : null", 'null']]), drawn);
  ok(came.word === 'Loading messages…' && came.row === 'loading' && came.after === null && came.at === 3 && failed.after === null && never.after === null, 'while the file is read again the window says that it loads, for its older pages are refused till then; the row goes with the answer, with a refusal, and with no answer at all', { came, failed, never });
  ok(mute.word === '', 'RED (no word): a wheel that brings nothing, and nothing said', mute);
  const retry = (x) => { Object.assign(x.v, { _residentRefused: null, _residentMovedFor: null, _reopenForce: true }); x.v._reloadHistory(); }, again = asks(ChatView, drawn, retry), dumb = asks(await viewWithout('nopressword', [['this._reopenForce ? this._beginHistoryLoad(', 'this._residentMovedFor ? this._beginHistoryLoad(']]), drawn, retry);
  ok(again.word === 'Loading messages…' && again.after === null && again.at === 3 && dumb.word === '', 'the Retry pressed: the same word; RED (said for the first asking alone): none', { again, dumb });
  const paired = (Of) => { const x = opened(Of, talk(200), { _readOnly: true, _residentMark: 'm1', _getSessionIds: () => ({ host: 'one', backend: 'claude', backendSessionId: 'conv', cwd: '/w' }), _movedTooOften: () => true }); x.v._residentMoved('m1'); return [x.v._historyStatus?.dataset.kind, x.v._copyMoved === true]; };
  const landed = paired(ChatView), old = paired(await viewWithout('landed', [['this._residentRefused = this._residentMark; if (paired) this._copyMoved = true; }', 'this._residentRefused = this._residentMark; }']]));
  ok(landed.join() === 'error,true' && old.join() === 'error,false', 'a paired machine\'s: its Retry is drawn from the file that landed; RED: from the copy before it', { landed, old });
  const red = often(await viewWithout('forever', [['    if (this._movedTooOften?.()) {', '    if (false) {']]));
  ok(red.seen.asks === 3, 'RED (no bound): it is drawn again each time', red.seen.asks);
});
await leg('§5 drawn by its own machine first', async () => {
  // row B-333c: a conversation of a paired machine of which no copy was here: its first screen is that machine's own (each card under that reader's name for the list), and its file came behind it
  const as = (conv, pre) => conv.map((m) => ({ ...m, id: m.id.replace('win:', pre) })), scene = (Of, stands) => {
    const x = opened(Of, as(talk(200), 'api:'), { _readOnly: true, _ofAgent: true, _copyStands: false, _oldCopy: { at: T0, of: 0, why: 'there' }, _getSessionIds: () => ({ host: 'one', backend: 'claude', backendSessionId: 'conv', cwd: '/w' }) }); x.v._ofAgent = true; if (stands) x.stand(170, 3); const sent = []; let answered;
    Object.assign(x.v, { _viewSpecNow: () => ({ sessionId: 'win' }), _reask: { code: COPY_STANDS }, _refreshResumeNote() { }, _reaskEvent: (e) => { if (e.type === 'ready') x.v._reloadHistory(); }, ws: { request(ask, f) { sent.push(ask); answered = f; return () => { }; } } }); x.v._onHistoryReady(); x.go(1200); answered({ type: 'attached', sessionId: 'win', messages: slab(as(talk(204), 'view:'), null).messages, totalCount: 204 }); x.go(200); const at = x.at(170), end = x.end(); x.go(3000);
    return { at, later: x.at(170), end, said: x.seen.said, agent: x.v._ofAgent === true, looked: sent[0] && sent[0].looked === true, n: sent.length };
  };
  const reads = scene(ChatView, true), follows = scene(ChatView, false); ok(reads.at === 3 && reads.later === 3 && !reads.end && !reads.said.length && reads.agent === false && reads.looked && reads.n === 1, 'its file is here and the window is drawn of it: the reader stands at the very line, now and three seconds later, nothing is said, and its pages are asked of the hub from then on', reads);
  ok(follows.end && !follows.said.length, 'one that followed the end goes on with it', follows);
  const jump = scene(await viewWithout('nowhere', [['  _layViewSlab(msg) {\n    this._takePlace?.();', '  _layViewSlab(msg) {']]), true); ok(jump.at !== 3, 'RED (the place not taken before the cards go): the window jumps', jump);
});
await leg('§5 why it is drawn again', async () => {
  // a paired machine's file was replaced: the hub says so, and the answer takes `ms`
  const WHY = 'This history was read again while this window was open, so the window is drawn again from it.', LOAD = 'Loading messages…';
  const scene = (Of, ms) => { const x = opened(Of, talk(200), { _readOnly: true, _residentMark: 'm1', _getSessionIds: () => ({ host: 'one', backend: 'claude', backendSessionId: 'conv', cwd: '/w' }) }); let answered; Object.assign(x.v, { _viewSpecNow: () => ({ sessionId: 'win' }), _reask: { code: COPY_STANDS }, _reaskEvent: (e) => { if (e.type === 'ready') x.v._reloadHistory(); }, ws: { request(ask, f) { answered = f; return () => { }; } } }); x.v._onHistoryReady(); x.go(ms); const during = x.v._historyStatus?.text; answered({ type: 'attached', sessionId: 'win', messages: slab(talk(204), null).messages, totalCount: 204 }); x.go(200); const after = x.v._historyStatus?.text || null; x.go(6000); return { during, after, then: x.v._historyStatus?.text || null }; };
  const soon = scene(ChatView, 900), slow = scene(ChatView, 7000), red = scene(await viewWithout('overwritten', [["if (this._historyStatusAbout === 'redrawn') timer = setTimeout(say, 350); else ", '']]), 900);
  ok(soon.during === WHY && soon.after === WHY && soon.then === null, 'its answer takes a second: the sentence that says why the cards are others now stands its six seconds, over the redraw', soon);
  ok(slow.during === LOAD && slow.after === null, 'it takes longer than the sentence stands: then the window says that it loads, till the answer', slow);
  ok(red.during === LOAD && red.after === null, 'RED (the load\'s word at once): a third of a second of the reason, and then none', red);
  // the sentence of a lost place is of that kind: the page that the same turn of the wheel asks for waits with its word
  const lost = (Of) => { const x = opened(Of, talk(200)); x.v._sayPlaceLost(); const end = x.v._beginHistoryLoad(LOAD); x.go(2000); const during = x.v._historyStatus?.text || null; x.go(4600); const then = x.v._historyStatus?.text || null; end(); return { during, then }; };
  const told = lost(ChatView), gone = lost(await placeWithout('nokind', [["kind: 'info', about: 'redrawn', autoHideMs: 6000", "kind: 'info', autoHideMs: 6000"]]));   // stale-pins: kept — the red copy's own text
  ok(told.during === LOST && told.then === LOAD && gone.during === LOAD, 'a page is asked for over «This window lost its place»: the sentence is read first, then the load has its word; RED (of no kind): it is replaced after a third of a second', { told, gone });
  // …but not a press of their own, which that sentence invites
  const goes = (Of, via = 'minimap') => { const x = opened(Of, talk(200)); x.v._sayPlaceLost(); x.go(1000); x.v._noteUserNav(via); const end = x.v._beginHistoryLoad(LOAD); x.go(600); const during = x.v._historyStatus?.text || null; end(); return during; };
  const word = goes(ChatView), dumbly = goes(await placeWithout('nopress', [["if (this._historyStatusAbout === 'redrawn' && this._isDoor?.(via) !== false) this._historyStatusAbout = null;", '']])), folds = goes(ChatView, 'runBar'), any = goes(await placeWithout('anypress', [["=== 'redrawn' && this._isDoor?.(via) !== false)", "=== 'redrawn')"]]), 'runBar');
  ok(word === LOAD && dumbly === LOST, 'they press the map to go back: that jump has its word after a third of a second; RED: none for as long as the sentence stands', { word, dumbly });
  ok(folds === LOST && any === LOAD, 'they fold a run while a page is on its way: that is no jump, and the sentence is read to its end; RED (any press): the load has its word over it', { folds, any });
});

report();
