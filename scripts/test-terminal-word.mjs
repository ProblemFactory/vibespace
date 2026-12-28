#!/usr/bin/env node
// WHAT A PROGRAM TELLS ITS TERMINAL OF ITSELF (row B-1c52, unit 3): a Codex terminal says in the list whether it works, waits for the person or rests, and one that waits is told in For you, as a Claude one is.
// Codex says it in its output, in one line that a terminal does not draw (OSC 7501). MEASURED: ⑫ plays what Codex 0.177.3 was recorded saying, offline, with its own times (scripts/fixtures/codex-terminal-words.json). The scenes of the other
// parts are made up, in that same form; what only Codex's public source says (`auth`, an update at the start, the versions before the kind) is called «published» where a leg names it. No Codex runs here. The form and the table are src/terminal-word.js (pure), the record is the terminal wrapper's (data/bin/pty-wrapper.js), the reading and the item src/server/terminal-says.js.
//   ① the form, and what is no word · ② a stream in pieces · ③ a question beside a program that rests · ④ whose words count · ⑤ the list and the item · ⑥ a hub that starts anew · ⑦ a road that was cut
//   · ⑧ a flood, a record that is behind, a word that nobody listened to · ⑨ a wrapper from before this, a record that cannot be read · ⑩ the terminal's own lines · ⑪ the real wrapper, over a stand-in terminal · ⑫ as it was recorded
// ROUND 932: the bytes go first and the record is written behind them (⑪), only a window whose own program tells its terminal has the ear (④ ⑪), a word that nobody knows ends a wait (⑤).
// Where a leg says RED, a copy of the product without that rule ran beside it and did it wrong. No agent program is started, and no leg waits by the wall clock.
// Run: node scripts/test-terminal-word.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { clock, turn } from './lib/standing-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const WORD = 'src/terminal-word.js', HALF = 'src/server/terminal-says.js', WRAP = 'data/bin/pty-wrapper.js', OUT = 'src/server/session-stdout.js';
const P = require('../src/terminal-word.js'), HUB = require('../src/server/terminal-says.js'), T = require('../src/terminal-says.js'), WF = require('../src/server/wrapper-files.js'), TODOS = require('../src/user-todos.js');
const MC = mutantCopies('terminal-word', REPO), wordWith = (a, b, tag) => MC.load(WORD, anchored(read(WORD), a, b, tag), tag), hubWith = (a, b, tag) => MC.load(HALF, anchored(read(HALF), a, b, tag), tag);
const hubOver = (a, b, tag) => hubWith("require('../terminal-word.js')", `require(${J(MC.write(WORD, anchored(read(WORD), a, b, tag), tag))})`, tag + '-hub');
const scratch = scratchDir('terminal-word'); process.on('exit', () => { try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { } });
const MIN = 60 * 1000, quiet = () => { const one = () => { }; return { log: one, warn: one, error: one }; };

/** the lines, in the published form */
const say = (state, { kind = null, id = null, app = 'codex' } = {}) => `\x1b]7501;state=${state}:app=${app}${kind ? `:kind=${kind}` : ''}${id ? `:id=${id}` : ''}\x1b\\`, clear = (id = null) => `\x1b]7501;state=clear${id ? `:id=${id}` : ''}\x1b\\`;
const WORKS = say('working'), RESTS = say('idle'), ASKS = say('blocked', { kind: 'permission' }), QUESTION = say('blocked', { kind: 'question' }), HOOKS = say('blocked', { kind: 'permission', id: 'startup/hooks' });
const shown = (v) => (v ? (v.kind ? `${v.is} ${v.kind}` : v.is) : v === undefined ? 'not known' : 'nothing');
/** what stands once all of `text` was said */
const toldIn = (text, at, by = P) => by.takeAll(null, by.reader().feed(text), at), after = (text, by = P, app = 'codex') => shown(by.saysIn(toldIn(text, 1000, by), app));

console.log('— ① THE FORM, AND WHAT IS NO WORD');
{
  ok(same([WORKS, RESTS, say('done'), say('error'), ASKS, QUESTION, say('blocked', { kind: 'auth' }), clear()].map((t) => after(t)), ['working', 'idle', 'idle', 'idle', 'waiting permission', 'waiting input', 'waiting input', 'nothing']),
    'each published word has its own: it works, it rests (also after it is done, or an error), it waits for a permission or for an answer; `clear` takes the word back');
  ok(same([say('blocked'), say('blocked', { kind: 'a-new-thing' }), say('blocked', { kind: 'toString' })].map((t) => after(t)), ['waiting', 'waiting', 'waiting']) && !T.tells({ kind: null }), 'it waits and names no kind (0.163.0), or one that nobody knows: it waits all the same, and nobody is told');
  const strange = [say('paused'), say('toString'), '\x1b]7501;app=codex\x1b\\', '\x1b]7501;state=working:app=codex:scope=part\x1b\\', '\x1b]7501;state=working:state=idle:app=codex\x1b\\', '\x1b]7501;state=wor king:app=codex\x1b\\', '\x1b]7501;state=working:app=codex:kind=\x1b\\'];
  const stale = wordWith('return strange || !f.state ? {', 'if (strange || !f.state) return null; return false ? {', 'strange-is-silent');
  ok(strange.every((t) => after(WORKS + t) === 'not known') && after(WORKS + strange[3], stale) === 'working', 'a word of Codex in a form that is not known (a state, a field, one that stands twice, letters of no name): NOT KNOWN from then on (RED: the word before it goes on standing, and the list says «works»)', { now: strange.map((t) => after(WORKS + t)), red: after(WORKS + strange[3], stale) });
  const nobodys = ['\x1b]7501;?\x1b\\', '\x1b]7501;\x1b\\', '\x1b]7501;state=idle\x1b\\', '\x1b]7501;state=idle:app=\x1b\\', '\x1b]7501;state=clear:scope=part\x1b\\', '\x1b]750;state=idle:app=codex\x1b\\', '\x1b]0;state=idle:app=codex\x07', 'state=idle:app=codex'];
  ok(nobodys.every((t) => after(WORKS + t) === 'working'), 'what names no program, or is another line: passed over', nobodys.map((t) => after(WORKS + t)));
  const said = toldIn('\x1b]7501;state=blocked:app=codex:kind=question:msg=Shall I remove the harbour file?\x1b\\', 1000), text = J(said); ok(after('\x1b]7501;state=idle:app=codex\x07') === 'idle' && said.length === 1 && !/harbour|msg/.test(text) && same(Object.keys(said[0]).sort(), ['app', 'at', 'id', 'kind', 'state']),
    'it may end with a bell too; free words that stand in one are kept nowhere', said);
  // a word said again keeps the time it was said first; one said after another begins anew
  const at = (list) => list.reduce((told, [t, ms]) => P.takeAll(told, P.reader().feed(t), ms), null).map((x) => x.at); ok(same(at([[ASKS, 5], [ASKS, 9]]), [5]) && same(at([[ASKS, 5], [WORKS, 7], [ASKS, 9]]), [9]) && same(at([[ASKS, 5], [clear(), 7], [ASKS, 9]]), [9]), 'a word said again keeps the time it was said first; one said behind another, or behind a clear, begins anew');
}

console.log('— ② A STREAM IN PIECES');
{
  const text = `ab${WORKS}\x1b[2Jcd\x1b]${ASKS}\x1b\x1b]0;t\x07${HOOKS}ef${clear('startup/hooks')}`, whole = P.reader().feed(text), pieces = (by, n) => { const r = by.reader(), out = []; for (let i = 0; i < text.length; i += n) out.push(...r.feed(text.slice(i, i + n))); return out; };
  const cuts = (by) => { const out = []; for (let i = 1; i < text.length; i++) { const r = by.reader(); out.push(same([...r.feed(text.slice(0, i)), ...r.feed(text.slice(i))], whole)); } return out.filter(Boolean).length; };
  const headless = wordWith('{ rest = tail.slice(n); break; }', '{ break; }', 'head-lost'), bodyless = wordWith('if (end < 0 && body.length <= LONGEST) { rest = text.slice(a); return out; }', 'if (end < 0 && body.length <= LONGEST) return out;', 'body-lost'), n = text.length - 1;
  ok(whole.length === 4 && cuts(P) === n && [1, 2, 3, 7].every((k) => same(pieces(P, k), whole)) && cuts(headless) < n && cuts(bodyless) < n, 'a word cut in two by the stream, at any letter, and one that comes letter by letter, is heard whole (RED twice: what stood before the cut is not kept)', { whole, now: cuts(P), red: [cuts(headless), cuts(bodyless)], of: n });
  const r = P.reader(), open = '\x1b]7501;state=working:app=codex:msg='; let heard = 0, most = 0; heard += r.feed(open).length; for (let i = 0; i < 2000; i++) heard += r.feed('x'.repeat(100)).length; const then = r.feed(`\x1b\\${RESTS}`); most = then.length;
  ok(heard === 0 && most === 1 && after(`${open}${'x'.repeat(5000)}\x1b\\${RESTS}`) === 'idle' && after(`\x1b]7501;state=wor\r\n${RESTS}`) === 'idle' && after(`\x1b]7501;state=wor${RESTS}`) === 'idle', 'one that never ends, one that is far too long, one that another line breaks off: none of them is a word, and the next one is heard', { heard, then });
}

console.log('— ③ A QUESTION BESIDE A PROGRAM THAT RESTS');
{
  const one = wordWith('const list = Array.isArray(told) ? told : [], ofIt = (x) => x.id === word.id && ', 'const list = Array.isArray(told) ? told : [], ofIt = (x) => ', 'one-word-each');
  ok(after(HOOKS + RESTS) === 'waiting permission' && after(HOOKS + RESTS + clear('startup/hooks')) === 'idle' && after(HOOKS + RESTS, one) === 'idle', 'a question of the start stands beside a program that rests: it waits, until that question is cleared (RED: one word a program; it rests, and nobody hears of the question)', { now: after(HOOKS + RESTS), red: after(HOOKS + RESTS, one) });
  ok(after(HOOKS + WORKS + clear()) === 'waiting permission' && after(HOOKS + clear('startup/trust')) === 'waiting permission' && after(HOOKS + clear('startup/hooks')) === 'nothing' && after(QUESTION + HOOKS) === 'waiting input', '`clear` takes back the one it names: its own word alone, or that question; where both wait, its own word is told');
  const many = toldIn(Array.from({ length: 500 }, (_, i) => say('blocked', { id: `part/${i}` })).join('') + WORKS, 1); ok(many.length === P.MOST && many.some((x) => !x.id), 'five hundred parts: the last few are kept, no more', many.length);
}

/** THE WRAPPER'S OWN LINES (data/bin/pty-wrapper.js), run over the hub's moved clock: its record is a file in memory. `text` = a copy of the wrapper */
const LINES = (text) => { const a = text.indexOf('const TOLD_MS = '), b = text.indexOf('// Child output → stdout', a); if (a < 0 || b < 0) throw new Error('the wrapper\'s lines are not there'); return text.slice(a, b); };
function wrapper(clk, { text = read(WRAP), by = P, out = () => { } } = {}) {
  const w = { record: J({ pid: 7, told: null }), writes: 0, tries: 0, fails: 0, shut: 0 }, meta = { pid: 7, told: null };
  const put = (file, data) => { w.tries++; if (w.shut > 0) { w.shut--; return false; } if (w.fails > 0) { w.fails--; throw Object.assign(new Error('full'), { code: 'ENOSPC' }); } w.writes++; w.record = data; return true; };
  const parts = new Function('TW', 'meta', 'metaFile', 'overwriteIfPresent', 'log', 'process', 'setTimeout', 'clearTimeout', 'Date', `${LINES(text)}\nreturn { hear, toldCut };`)(by, meta, 'x.json', put, () => { }, { stdout: { write: (t) => { w.outs = (w.outs || 0) + 1; out(t); } } }, clk.later, clk.drop, { now: clk.now });
  return Object.assign(w, parts, { meta });
}
const CUTLESS = anchored(read(WRAP), '  const told = meta.told || [], stands', '  return;\n  const told = meta.told || [], stands', 'nothing-forgotten'), ONCE = anchored(read(WRAP), "why = 'it did not open, or not all of it was taken'", "why = ''", 'not-open-is-written'), EACH = anchored(read(WRAP), 'const TOLD_MS = 250', 'const TOLD_MS = 0', 'each-word-written');
let worlds = 0;
/** One hub, and the terminals of it: `open` one, `says` = the wrapper hands it on to the hub's ear, as the bytes go, hears it and writes behind that */
function world({ BY = HUB, clk = clock(), store = null, active = new Map(), text = undefined, sidecar = null } = {}) {
  const dir = path.join(scratch, String(++worlds)); fs.mkdirSync(dir); const todos = store || new TODOS.UserTodoManager({ dataDir: dir, now: clk.now, onChange: () => { } }); let reads = 0;
  const side = sidecar || (async (id) => { reads++; const r = active.get(id)?.wrap?.record; return r == null ? null : { told: JSON.parse(r).told }; });
  const one = BY.create({ activeSessions: active, standing: () => { throw new Error('a terminal that tells of itself is asked no lock'); }, getUserTodos: () => todos, sessionKeyOf: (s, id) => `webui:${id}`, sidecar: side, now: clk.now, later: clk.later, drop: clk.drop, log: quiet() });
  const settle = async (ms = 0) => { await clk.pass(ms); await one.settled(); await turn(); };
  const attach = (id) => { const s = active.get(id); s.ear = one.ear(id, s); return s; };
  const open = (id, { backend = 'codex', mode = 'terminal', host = null, more = {} } = {}) => { const s = { backend, mode, host, name: 'Harbour', createdAt: clk.now(), ...more }; active.set(id, s); s.pass = (t) => { if (s.ear) s.ear(t); }; s.wrap = wrapper(clk, { text, by: s.rule || P, out: s.pass }); attach(id); return s; };
  const says = async (id, t, ms = HUB.HEARD_MS + 1) => { const s = active.get(id); s.pass(t); s.wrap.hear(t); if (ms) await settle(ms); };
  const items = () => todos.itemsWithKeyPrefix(T.KEY).map((i) => `${i.status}${i.status === 'open' ? '' : `:${i.resolvedBy}`}`), open1 = () => todos.itemsWithKeyPrefix(T.KEY).filter((i) => i.status === 'open');
  return { clk, active, todos, one, open, attach, says, settle, items, open1, reads: () => reads, start: async () => { one.note(); await settle(HUB.NOTE_MS + HUB.HEARD_MS + 2); }, word: (id) => { const v = one.saysOf(active.get(id)); return v ? shown(v) : null; } };
}

console.log('— ④ WHOSE WORDS COUNT');
{
  const w = world(), kinds = [{}, { host: 'h1' }, { mode: 'chat' }, { mode: 'interactive' }, { more: { isTmuxView: true } }]; kinds.forEach((o, i) => { w.open(`t${i}`, o); });
  await w.start(); for (let i = 0; i < kinds.length; i++) await w.says(`t${i}`, ASKS); const words = kinds.map((_, i) => w.word(`t${i}`)), ears = kinds.map((_, i) => typeof w.active.get(`t${i}`).ear === 'function');
  const others = require('../src/harnesses/index.js').list().map((h) => h.id).filter((id) => id !== 'codex'), heard = others.filter((backend) => w.one.ear('t9', { backend, mode: 'terminal' }) !== null || w.one.saysOf({ backend, mode: 'terminal' }) !== null);
  ok(same(words, ['waiting permission', 'waiting permission', null, null, null]) && same(ears, [true, true, false, false, false]) && others.length >= 4 && !heard.length,
    'the word of a terminal whose own program is Codex counts, on this computer and on another; a chat\'s, a third kind\'s, a view\'s of somebody else\'s terminal and any other program\'s (a shell\'s, whatever runs in it) are not even heard', { words, ears, others, heard });
  // the hub's create says it to the terminal's wrapper, by the row of that program alone; a mark that the hub itself was started with reaches no window
  const line = read('src/ws-create.js').split('\n').filter((l) => l.includes('VIBESPACE_TERMINAL_WORD')), { capsOf } = require('../src/backend-caps.js'), marks = line.length === 1 ? new Function('sessionMode', 'backend', 'capsOf', `return { ${line[0].slice(0, line[0].indexOf('// row'))} };`) : () => ({});
  const marked = require('../src/harnesses/index.js').list().flatMap((h) => ['terminal', 'chat'].map((m) => [h.id, m])).filter(([b, m]) => marks(m, b, capsOf).VIBESPACE_TERMINAL_WORD === '1'), E = require('../src/agent-env.js'), C = require('../src/conversation-env.js');
  ok(same(marked, [['codex', 'terminal']]) && !('VIBESPACE_TERMINAL_WORD' in E.agentEnv({ PATH: '/x', VIBESPACE_TERMINAL_WORD: '1' })) && C.CONVERSATION_ENV.includes('VIBESPACE_TERMINAL_WORD'), 'the create marks a terminal whose own program is Codex, and no other window; one that the hub was started with itself is handed to none', { marked, lines: line.length });
  const inside = async (BY) => { const x = world({ BY }); x.open('t1'); await x.start(); await x.says('t1', WORKS); await x.says('t1', say('blocked', { kind: 'permission', app: 'another' })); const at = x.word('t1'); await x.says('t1', RESTS); return [at, x.word('t1')]; };
  const now = await inside(HUB), red = await inside(hubOver('(x) => x && x.app === app && x.state !== OVER)', '(x) => x && x.state !== OVER)', 'any-app')); ok(same(now, ['working', 'idle']) && red[1] === 'waiting permission', 'another program inside that terminal says a word under its own name: it is not Codex\'s (RED: taken for it)', { now, red });
}

console.log('— ⑤ THE LIST AND THE ITEM');
{
  const w = world(); w.open('t1'); await w.start(); const none = w.word('t1'); await w.says('t1', RESTS); const rests = w.word('t1'); await w.says('t1', WORKS); const works = w.word('t1'), d0 = w.one.digest(); await w.says('t1', ASKS);
  const row = (v) => T.shownOf({ live: true, terminal: true, says: v })?.state, waits = w.one.saysOf(w.active.get('t1'));
  ok(same([none, rests, works, w.word('t1')], [null, 'idle', 'working', 'waiting permission']) && row(waits) === 'waits' && row(null) === 'running' && d0 === 't1:working:,' && w.one.digest() === 't1:waiting:permission,', 'nothing is known until it says something; it rests, it works, and over a permission the list says that it waits (before this unit: «running», whatever it did)', { none, rests, works, d0 });
  await w.settle(MIN - HUB.HEARD_MS - 2 * 1000); const early = w.items().length; await w.settle(3000); const it = w.open1()[0];
  ok(early === 0 && !!it && /its terminal asks for a permission/.test(it.text) && it.action.sessionId === 't1' && it.itemKey === `${T.KEY}t1:${w.active.get('t1').wrap.meta.told[0].at}:permission`, 'after its minute one item, as a Claude terminal\'s: the kind alone, under the time that it was said', { early, item: it && it.text });
  const readsThen = w.reads(); await w.settle(10 * MIN); const still = w.items(), each = w.reads() - readsThen; await w.says('t1', WORKS); ok(same(still, ['open']) && each >= 9 && each <= 11 && same(w.items(), ['done:wait-over']) && w.word('t1') === 'working', 'ten minutes on it is still that one item, its record read once a minute; it goes on, and the item goes', { still, each, then: w.items() });
  await w.settle(MIN); const idle = w.reads(); await w.settle(60 * MIN); ok(w.reads() === idle, 'an hour in which it says nothing and does not wait: nothing is read', w.reads() - idle);
  await w.says('t1', QUESTION); w.active.get('t1')._userInputAt = w.clk.now() + 30 * 1000; await w.settle(30 * 1000); await w.settle(31 * 1000); const typed = w.open1().length; await w.settle(30 * 1000); ok(typed === 0 && w.open1().length === 1 && /needs an answer/.test(w.open1()[0].text), 'a key typed into it begins the minute anew; a question is told as one', { typed, then: w.open1().length });
  await w.says('t1', say('blocked')); await w.settle(3 * MIN); ok(w.word('t1') === 'waiting' && w.open1().length === 0, 'it waits for something it does not name: shown, and nobody is told', { word: w.word('t1'), items: w.items() });
  const strangely = async (BY) => { const x = world({ BY }); x.open('t1'); await x.start(); await x.says('t1', ASKS); await x.settle(MIN + 1000); const n = x.open1().length; await x.says('t1', '\x1b]7501;state=working:app=codex:step=2\x1b\\'); await x.settle(10 * MIN); const at = [n, x.word('t1'), x.items().join()]; await x.says('t1', ASKS); await x.settle(MIN + 1000); return [...at, x.open1().length]; };
  const st = await strangely(HUB), stRed = await strangely(hubWith('if (unread || (older && !told)) {', 'if (says === undefined) {', 'strange-ends-nothing')); ok(same(st, [1, null, 'done:wait-over', 1]) && stRed[2] === 'open', 'it waits and was told, and its next word is one that nobody knows: the wait is over all the same, and the next one is a wait of its own (RED: For you says that it waits, on every page, until a known word comes)', { now: st, red: stRed });
  await w.says('t1', ASKS); await w.settle(MIN + 1000); const before = w.open1().length; w.active.delete('t1'); await w.start(); ok(before === 1 && w.open1().length === 0, 'the terminal ends: its item goes with it', { before, then: w.items() });
}

console.log('— ⑥ A HUB THAT STARTS ANEW');
{
  const anew = async (BY, act) => {
    const a = world({ BY }); a.open('t1'); await a.start(); await a.says('t1', ASKS); await a.settle(MIN + 1000); const first = a.open1()[0]; if (act) act(a, first); a.one.stop(); await a.clk.pass(20 * 1000);
    const b = world({ BY, clk: a.clk, store: a.todos, active: a.active }), early = b.word('t1'); b.attach('t1'); await b.start(); const at = b.word('t1'); await b.settle(3 * MIN); return { early, at, keys: b.todos.itemsWithKeyPrefix(T.KEY).map((i) => i.itemKey === first?.itemKey), items: b.items(), b };
  };
  const stood = await anew(HUB); await stood.b.says('t1', WORKS);
  ok(stood.early === null && stood.at === 'waiting permission' && same(stood.items, ['open']) && same(stood.keys, [true]) && same(stood.b.items(), ['done:wait-over']), 'a hub starts anew while Codex waits, and Codex says nothing again: the list has its word at once, the item is the same one, and it goes when it goes on', { ...stood, b: 0 });
  const hide = (w, it) => { w.todos.setStatus(it.id, 'dismissed'); }, hidden = await anew(HUB, hide), red = await anew(hubWith('    const older = !!rec && rec.told === undefined,', '    if (rec && rec.told) rec.told = rec.told.map((x) => ({ ...x, at: k.says ? k.says.at : now() }));\n    const older = !!rec && rec.told === undefined,', 'since-now'), hide);
  ok(hidden.items.length === 1 && /^dismissed/.test(hidden.items[0]) && red.items.includes('open'), 'one that the person hid stays hidden over that start, for its time stands in the wrapper\'s record (RED: counted from the start of the hub, it is told a second time)', { now: hidden.items, red: red.items });
  // while no hub ran it went on
  const a = world(); a.open('t1'); await a.start(); await a.says('t1', ASKS); await a.settle(MIN + 1000); a.one.stop(); a.active.get('t1').wrap.hear(WORKS); a.active.get('t1').ear = null; await a.clk.pass(5000);
  const b = world({ clk: a.clk, store: a.todos, active: a.active }); b.attach('t1'); await b.start(); ok(b.word('t1') === 'working' && same(b.items(), ['done:wait-over']), 'it was answered while no hub ran: it works, and the item is gone', { word: b.word('t1'), items: b.items() });
}

console.log('— ⑦ A ROAD THAT WAS CUT');
{
  // `first` is said, its road is cut `ms` later (`typed`: a key went that way in between) → what the list says and which items there are, at once and ten minutes on
  const cut = async (first, { text, rule, ms = 1000, typed = false } = {}) => {
    const w = world({ text }), s = w.open('t1', { host: 'h1', more: rule ? { rule } : {} }); await w.start(); await w.says('t1', first); await w.settle(ms); if (typed) { s._userInputAt = w.clk.now(); await w.settle(1000); }
    const n = w.open1().length; s.wrap.toldCut(); await w.settle(HUB.HEARD_MS + 1); const at = w.word('t1'); await w.settle(10 * MIN); return { n, at, then: w.word('t1'), items: w.open1().length, w, s };
  }, bare = ({ w, s, ...x }) => x;
  const works = await cut(WORKS), red = await cut(WORKS, { text: CUTLESS });
  ok(works.at === null && works.then === null && red.then === 'working', 'the link to the machine is cut while it works: not known from then on, for what it says there nobody hears (RED: it «works» for as long as the link is gone, and after)', { now: bare(works), red: bare(red) });
  const all = wordWith("const stands = told.filter((x) => x.state === 'blocked'); return", 'const stands = []; return', 'cut-forgets-all'), waits = await cut(ASKS), start = await cut(HOOKS), lost = await cut(ASKS, { rule: all }), keyed = await cut(ASKS, { ms: MIN + 1000, typed: true });
  ok(waits.n === 0 && waits.at === 'waiting permission' && waits.then === 'waiting permission' && waits.items === 1 && start.then === 'waiting permission' && start.items === 1 && lost.then === null && lost.items === 0,
    'it is cut within the minute of a wait, or of a question of its start: it waits on, and has its item after its minute (RED: all is forgotten; Codex does not say it again, and nobody is ever told)', { now: bare(waits), start: bare(start), red: bare(lost) });
  ok(keyed.n === 1 && keyed.at === 'waiting permission' && keyed.then === keyed.at && keyed.items === 1, 'keys that went into a link that was dead already, a password of ssh, the page\'s own answers to a question of the terminal: none of them is an answer, and it waits on under its one item', bare(keyed));
  await waits.w.says('t1', WORKS); await keyed.w.says('t1', RESTS); ok(waits.w.word('t1') === 'working' && waits.w.open1().length === 0 && keyed.w.word('t1') === 'idle' && keyed.w.open1().length === 0, '…and its next word behind the cut ends it: the first letter typed there brings one, where it was answered in the very moment of the cut', [waits.w.word('t1'), keyed.w.word('t1')]);
  // a question of the start that was answered in that moment, or whose program was started anew meanwhile: its end is said to nobody
  const stale = await cut(HOOKS, { ms: MIN + 1000, rule: wordWith("(x.state === OVER || x.cut === true)", '(x.state === OVER)', 'cut-part-stays') }), over = await cut(HOOKS, { ms: MIN + 1000 }); await over.w.says('t1', RESTS); await stale.w.says('t1', RESTS);
  ok(over.items === 1 && over.w.word('t1') === 'idle' && over.w.open1().length === 0 && stale.w.word('t1') === 'waiting permission' && stale.w.open1().length === 1, 'a question of a start stood as the link was cut, and the next thing that is heard is a main word: the start is over, and it with it (RED: it waits for good, for no word will end it)', { now: over.w.word('t1'), red: stale.w.word('t1') });
  // the link is tried again and again, for days
  const s = waits.s, w0 = [s.wrap.tries, s.wrap.outs]; for (let i = 0; i < 500; i++) { s.wrap.toldCut(); await waits.w.clk.pass(30 * 1000); } ok(same([s.wrap.tries, s.wrap.outs], [w0[0] + 1, (w0[1] || 0) + 1]), 'five hundred tries at a machine that is away: one write, one line in the output, and none for each', [w0, [s.wrap.tries, s.wrap.outs]]);
  s.wrap.hear(ASKS); await waits.w.clk.pass(1000); const w1 = [s.wrap.tries, s.wrap.outs]; for (let i = 0; i < 500; i++) { s.wrap.toldCut(); await waits.w.clk.pass(30 * 1000); } ok(same([s.wrap.tries, s.wrap.outs], [w1[0] + 1, w1[1]]), '…also where a question stands: that it stands through a cut is written once', [w1, [s.wrap.tries, s.wrap.outs]]);
  const kept = await cut(ASKS, { ms: MIN + 1000 }); kept.w.one.stop(); const b = world({ clk: kept.w.clk, store: kept.w.todos, active: kept.w.active }); b.attach('t1'); await b.start(); await b.settle(5 * MIN); const at = [b.word('t1'), b.open1().length, b.items().length]; await b.says('t1', RESTS); ok(same(at, ['waiting permission', 1, 1]) && b.word('t1') === 'idle' && b.open1().length === 0, 'a machine that dials in loses its link with each start of the hub: a wait stands through it, under the one item', { at, then: b.word('t1') });
  const half = world(), h = half.open('t1', { host: 'h1' }); await half.start(); await half.says('t1', WORKS); h.wrap.hear('\x1b]7501;state=blo'); h.wrap.toldCut(); await half.says('t1', RESTS); ok(half.word('t1') === 'idle' && h.wrap.meta.told.length === 1, 'half a word stood at the cut: it is not glued to the next', half.word('t1'));
}

console.log('— ⑧ A FLOOD, A RECORD THAT IS BEHIND, A WORD THAT NOBODY LISTENED TO');
{
  const flood = async (text) => { const w = world({ text }), s = w.open('t1'); await w.start(); const n0 = s.wrap.writes, r0 = w.reads(); for (let i = 0; i < 1000; i++) { await w.says('t1', i % 2 ? WORKS : RESTS, 0); await w.clk.pass(1); } await w.says('t1', ASKS, 0); await w.settle(1000); return { writes: s.wrap.writes - n0, reads: w.reads() - r0, word: w.word('t1') }; };
  const f = await flood(), red = await flood(EACH); ok(f.writes <= 6 && f.reads <= 10 && f.word === 'waiting permission' && red.writes > 900, 'a thousand words in a second: the record is written a few times and read a few times, and the last word stands (RED: written for each one)', { now: f, red });
  // the record cannot be written: the hub heard what the record does not hold
  const full = async (BY) => { const w = world({ BY }), s = w.open('t1'); await w.start(); await w.says('t1', WORKS); s.wrap.fails = 1; await w.says('t1', ASKS); const at = w.word('t1'); await w.settle(20 * 1000); return [at, w.word('t1')]; };
  const now = await full(HUB), blind = await full(hubOver("const holds = (told, last, app, now) => { if (!last) return true;", 'const holds = (told, last, app, now) => { if (last || !last) return true;', 'never-behind'));
  ok(same(now, [null, 'waiting permission']) && blind[0] === 'working', 'the disk is full as it asks: the record still says «works», what was heard says otherwise, so it is not known until the record is written again (RED: the list says «works» over a permission)', { now, red: blind });
}

{
  // its record does not open four times, and a hub starts anew behind the first: the old word stands in the record until it is written again. That hub has heard nothing, so it looks a few times more
  const shut = async (text, BY) => { const w = world({ text, BY }), s = w.open('t1'); await w.start(); await w.says('t1', WORKS); s.wrap.shut = 4; await w.says('t1', ASKS); const at = w.word('t1'); w.one.stop(); const b = world({ BY, clk: w.clk, store: w.todos, active: w.active }); b.attach('t1'); await b.start(); await b.settle(12 * 1000); const soon = b.word('t1'); await b.settle(7 * MIN); return [at, soon, b.word('t1'), b.open1().length]; };
  const now = await shut(), red = await shut(ONCE), mute = await shut(undefined, hubWith('nth < ATTACH_MS.length ?', 'nth < 1 ?', 'one-late-look'));
  ok(same(now, [null, 'working', 'waiting permission', 1]) && same(red, [null, 'working', 'working', 0]) && same(mute, red), 'its record does not open as it asks, and a hub starts anew meanwhile: it can only read the old word, till the record is written; one of its next looks finds it, and it waits and has its item (RED twice: taken for written; one look alone: «works» over a question for good)', { now, red, mute });
  const clk = clock(), w = wrapper(clk); w.shut = 1e9; w.hear(ASKS); await clk.pass(60 * MIN); const tries = w.tries; w.shut = 0; w.hear(WORKS); await clk.pass(300); ok(tries >= 60 && tries <= 66 && J(JSON.parse(w.record).told).includes('working'), 'a record that never opens is tried once a minute, and the next word waits for no such pause', { tries, record: w.record });
  // two words within a quarter of a second, before the hub's end of the terminal was connected: the second is written behind the first reading
  const early = async (BY) => { const w = world({ BY }), s = w.open('t1'); await w.settle(5 * MIN); s.ear = null; w.attach('t1'); const ear = s.ear; s.ear = null; await w.settle(90); s.wrap.hear(WORKS); await w.settle(10); s.wrap.hear(ASKS); await w.settle(HUB.HEARD_MS - 99); s.ear = ear; const at = w.word('t1'); await w.settle(HUB.ATTACH_MS[0]); return [at, w.word('t1')]; };
  const e = await early(HUB), eRed = await early(hubWith('drop(k.late); lookLate(id, s, k); ', 'drop(k.late); ', 'one-look')); ok(same(e, ['working', 'waiting permission']) && eRed[1] === 'working', 'a word that was said just before anybody listened, and written just behind the first reading: a second look finds it (RED: «works» until its next word)', { now: e, red: eRed });
  // a hub starts over two hundred of them: a few small reads each, one after another, and then none
  let air = 0, most = 0, looks = 0; const all = new Map(), crowd = world({ active: all, sidecar: async (id) => { looks++; most = Math.max(most, ++air); await turn(); air--; return { told: JSON.parse(all.get(id).wrap.record).told }; } });
  for (let i = 0; i < 200; i++) crowd.open(`c${i}`); await crowd.start(); for (let i = 0; i < 600; i++) await crowd.settle(1000); const first = looks;   // (second by second: each second's looks end in it)
  await crowd.settle(60 * MIN); ok(first > 0 && first <= 200 * 5 && looks === first && most === 1, 'two hundred of them as a hub starts, none of which says anything: five small reads each at most, never two at a time, and none in the hour behind that', { first, then: looks - first, most });
  // what was heard is older than what the record holds
  const rec = (state, at, kind = '', app = 'codex') => [{ app, id: '', state, kind, at }], last = (state, kind = '', app = 'codex') => ({ app, id: '', state, kind, at: 40 }), h = (r, l) => P.holds(r, l, 'codex', 60);
  ok(h(rec('blocked', 50, 'permission'), last('working')) && !h(rec('working', 30), last('blocked', 'permission')) && !h(rec('working', 500), last('blocked', 'permission')) && h(rec('working', 30, '', 'another'), last('clear', '', '')), 'a record that is ahead of what was heard is believed, one that is behind is not, nor one that lies ahead of the clock (it was set back), and another program\'s word in it is neither');
  // attached again by the same hub (a bridge that was dead): what was said in between is in the record alone, and with a wrapper from before nowhere
  const again = async (BY, old) => { const w = world({ BY }), s = w.open('t1'); if (old) { s.wrap.hear = () => { }; s.wrap.record = J({ pid: 7 }); } await w.start(); await w.says('t1', old ? ASKS : WORKS); await w.settle(old ? MIN + 1000 : 1000); s.ear = null; s.wrap.hear(old ? WORKS : ASKS); await w.settle(1000); w.attach('t1'); await w.settle(HUB.HEARD_MS + 1); return [w.word('t1'), w.open1().length]; };
  const g = [await again(HUB, false), await again(HUB, true)], gRed = await again(hubWith('k.heard = null; k.told = null; ', 'k.heard = null; ', 'told-stays'), true);
  ok(same(g, [['waiting permission', 0], [null, 1]]) && gRed[0] === 'waiting permission', 'attached again by the same hub: the record says what was missed; with a wrapper from before it is not known, and its item stands (RED: what was heard before the gap goes on counting)', { now: g, red: gRed });
}

console.log('— ⑨ A WRAPPER FROM BEFORE THIS, A RECORD THAT CANNOT BE READ');
{
  const w = world(), old = w.open('t1'), far = w.open('t2', { host: 'h1' }); old.wrap.hear = far.wrap.hear = () => { }; old.wrap.record = far.wrap.record = J({ pid: 7 }); await w.start(); const none = ['t1', 't2'].map(w.word);
  for (const id of ['t1', 't2']) await w.says(id, `lines\r\n${ASKS}more\r\n`); const words = ['t1', 't2'].map(w.word); await w.says('t1', 'x'.repeat(200000)); await w.settle(6 * MIN); const one = w.items();
  ok(same(none, [null, null]) && same(words, ['waiting permission', null]) && w.word('t1') === 'waiting permission' && same(one, ['open']), 'a terminal opened before this (its wrapper keeps nothing): not known until its next word, and from then on what this hub heard counts, whatever is drawn behind it; on another machine it stays not known, for such a wrapper says nothing of a cut link', { none, words, items: one });
  // a hub that starts anew has heard nothing: it knows nothing, and tells nothing twice, neither where the item stands nor where the person hid it
  const anew = async (hide) => { const a = world(), s = a.open('t1'); s.wrap.hear = () => { }; s.wrap.record = J({ pid: 7 }); await a.start(); await a.says('t1', ASKS); await a.settle(MIN + 1000); if (hide) a.todos.setStatus(a.open1()[0].id, 'dismissed'); a.one.stop(); const b = world({ clk: a.clk, store: a.todos, active: a.active }); b.attach('t1'); await b.start(); await b.settle(5 * MIN); const at = [b.word('t1'), b.items().length, b.open1().length]; await b.says('t1', WORKS); return [...at, b.word('t1'), b.open1().length]; };
  const st = await anew(false), hid = await anew(true); ok(same(st, [null, 1, 1, 'working', 0]) && same(hid, [null, 1, 0, 'working', 0]), '…a hub that starts anew knows nothing of it until it says something, and tells no wait twice', { stood: st, hidden: hid });
  // the record cannot be read
  const u = world(), s = u.open('t1'); await u.start(); await u.says('t1', ASKS); await u.settle(MIN + 1000); const kept = s.wrap.record; s.wrap.record = null; await u.settle(MIN); const at = [u.word('t1'), u.open1().length]; const r0 = u.reads(); await u.settle(10 * MIN); const asked = u.reads() - r0; s.wrap.record = kept; await u.settle(MIN); ok(same(at, [null, 1]) && asked >= 9 && asked <= 14 && u.word('t1') === 'waiting permission' && u.open1().length === 1, 'the record cannot be read: not known, what stood stands, and it is asked again once a minute until it can', { at, asked, then: u.word('t1') });
  const f = path.join(scratch, 'gone'); fs.mkdirSync(f); ok(await WF.toldOf(f, 't1') === null, '…and a record that is not there is one that cannot be read, not one from before this: on another machine too no wait ends by it');
}

console.log('— ⑩ THE TERMINAL\'S OWN LINES');
{
  const t = read(OUT), a = t.indexOf('    let attachPreambleUntil = Date.now() + 2000;'), b = t.indexOf('  if (caught || gate) {', a), lines = t.slice(a, t.lastIndexOf('  }', b));
  const run = (text, fault = false) => { const session = { buffer: '' }, got = [], sent = []; let on = null; new Function('session', 'id', 'ptyProcess', 'broadcastToSession', 'require', text)(session, 't1', { onData: (f) => { on = f; } }, (s, id, m) => { sent.push(m.data); }, () => ({ ear: (id, s) => (s === session && id === 't1' ? (x) => { got.push([x, s.buffer, sent.length]); if (fault) throw new Error('a fault'); } : null) })); on('\x1b[H\x1b[J'); for (const x of [WORKS, 'two']) { try { on(x); } catch { } } return { got, sent, buffer: session.buffer }; };
  const r = run(lines), bad = run(lines, true), first = run(anchored(lines.replace(/^ *if \(ear\) ear\(output\);.*\n/m, ''), '      broadcastToSession(session, id, {', '      if (ear) ear(output);\n      broadcastToSession(session, id, {', 'ear-first'), true);
  ok(a > 0 && b > a && same(r.got, [[WORKS, WORKS, 1], ['two', `${WORKS}two`, 2]]) && same(r.sent, [WORKS, 'two']) && same(bad.sent, r.sent) && first.sent.length === 0, 'each piece of a terminal\'s output goes to the page as it was, and then to that ear: a fault there keeps nothing from a page (RED: the ear first, and the page gets nothing)', { r, bad: bad.sent, red: first.sent });
  ok(HUB.ear('t1', { backend: 'codex', mode: 'terminal' }) === null, '…and where no hub reads terminals, nobody hears');
}

console.log('— ⑪ THE REAL WRAPPER, OVER A STAND-IN TERMINAL');
{
  const PRE = path.join(scratch, 'pre.cjs');
  fs.writeFileSync(PRE, `
const Module = require('module'), fs = require('fs'), file = process.argv[3], waiting = [], born = Date.now(); let off = 0, data = null, end = null, given = null, own = null, puts = 0; const bad = { close: 0, short: 0 };
Date.now = () => born + off;
global.setTimeout = (fn, ms) => { const w = { at: Date.now() + (ms || 0), fn }; waiting.push(w); return { unref() { }, gone() { const i = waiting.indexOf(w); if (i >= 0) waiting.splice(i, 1); } }; };
global.clearTimeout = (t) => { if (t && t.gone) t.gone(); };
const real = { open: fs.openSync, write: fs.writeSync, close: fs.closeSync };   // the record, as it is written in place: its close fails, or only half of it is taken, as often as a leg says
fs.openSync = (f, how, ...a) => { const fd = real.open(f, how, ...a); if (f === file && how === 'r+') { own = fd; puts++; } return fd; };
fs.writeSync = (fd, b, o, l, at) => (fd === own && bad.short > 0 ? (bad.short--, real.write(fd, b, o, Math.floor(l / 2), at)) : real.write(fd, b, o, l, at));
fs.closeSync = (fd) => { const mine = fd === own; if (mine) own = null; real.close(fd); if (mine && bad.close > 0) { bad.close--; throw Object.assign(new Error('quota'), { code: 'EDQUOT' }); } };
const pty = { spawn: (c, a, o) => (given = o.env, { pid: 0, onData(f) { data = f; }, onExit(f) { end = f; }, write() { }, resize() { } }) };   // planted-pid: 0 is «no process», a stand-in terminal's; nothing is signalled by it
const load = Module._load; Module._load = function (r, ...a) { if (process.env.TW_FAULT && /terminal-word\\.js$/.test(r)) return { ...load.call(this, r, ...a), reader: () => ({ feed() { throw new Error('a fault'); } }) }; return /[\\\\/]node-pty$/.test(r) ? pty : load.call(this, r, ...a); };
const record = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }, write = process.stdout.write.bind(process.stdout);
process.on('message', (m) => { const seen = []; process.stdout.write = (t) => { seen.push({ t: String(t), told: record()?.told }); return write(t); };
  Object.assign(bad, m.bad); if (m.says) data(m.says); if (m.pass !== undefined) { off += m.pass; for (const w of waiting.splice(0)) (w.at <= Date.now() ? w.fn() : waiting.push(w)); } if (m.exit !== undefined) end({ exitCode: m.exit, signal: 0 });
  process.stdout.write = write; process.send({ seen, record: record(), puts, marked: 'VIBESPACE_TERMINAL_WORD' in given }); });
process.on('disconnect', () => process.exit(0));
`);
  let n = 0;
  const start = async (file, { retry = false, mark = true, fault = false } = {}) => {
    const d = path.join(scratch, `w${++n}`); fs.mkdirSync(d); const env = { PATH: process.env.PATH, HOME: d, ...(retry ? { VIBESPACE_REMOTE_RETRY: '1' } : {}), ...(mark ? { VIBESPACE_TERMINAL_WORD: '1' } : {}), ...(fault ? { TW_FAULT: '1' } : {}) };
    const ch = spawn(process.execPath, ['--require', PRE, file, path.join(d, 't1.buf'), path.join(d, 't1.json'), '/bin/sh', '-c', 'x'], { cwd: d, env, stdio: ['pipe', 'pipe', 'pipe', 'ipc'] }); ch.stdout.resume(); ch.stderr.resume(); const over = new Promise((r) => ch.once('exit', r));   // (its end, not its «close»: that one never comes for a child whose channel was let go here)
    const ask = (m) => new Promise((resolve) => { ch.once('message', resolve); ch.once('exit', () => resolve(null)); ch.send(m); }); return { d, ask, over, end: async () => { if (ch.connected) ch.disconnect(); await over; } };
  };
  const told = (r) => (r && r.record ? shown(P.saysIn(r.record.told, 'codex')) : 'no record');
  const w = await start(path.join(REPO, WRAP)), birth = await w.ask({ says: 'x' }), first = await w.ask({ says: `a${ASKS}b` }), stands = await w.ask({ pass: 0 }), again = await w.ask({ says: ASKS }), soon = await w.ask({ says: WORKS }), late = await w.ask({ pass: 300 }), theirs = await WF.toldOf(w.d, 't1'), gone = await WF.toldOf(w.d, 'nobody'); fs.writeFileSync(path.join(w.d, 'half.json'), '{"told":['); const half = await WF.toldOf(w.d, 'half');
  // THE BYTES GO FIRST (round 932). RED: as it stood, the record opened, written and closed before its piece went out; and written behind the piece, but in the same turn, so that the next piece waits for it
  const IN_TURN = anchored(read(WRAP), 'if (!toldTimer) toldTimer = setTimeout(writeTold, ms);', 'if (!toldTimer) { if (ms) toldTimer = setTimeout(writeTold, ms); else writeTold(); }', 'in-the-turn'), BEFORE = anchored(anchored(IN_TURN, '  if (TW) hear(data);   // (behind the bytes)\n', '', 'before-a'), 'function onChildData(data) {\n', 'function onChildData(data) {\n  if (TW) hear(data);\n', 'before-b');
  const how = async (text, tag) => { const x = await start(MC.write(WRAP, text, tag)), r = await x.ask({ says: ASKS }); await x.end(); return [r.seen[0].told?.[0]?.state || null, r.puts]; }, redA = await how(BEFORE, 'before'), redB = await how(IN_TURN, 'in-turn');
  ok(birth.record.told === null && birth.record.pid > 0 && 'startedAt' in birth.record && !birth.marked && same(first.seen, [{ t: `a${ASKS}b`, told: null }]) && first.puts === 0 && told(first) === 'nothing' && told(stands) === 'waiting permission' && stands.puts === 1 && !stands.seen.length && again.record.told[0].at === stands.record.told[0].at && same([redA, redB], [['blocked', 1], [null, 1]]),
    'the wrapper listens from its start, and says so; a piece goes out as the program wrote it, its record untouched, and the word is written behind it, in a turn of its own; the program is not told of the mark (RED twice: written before its bytes go out; written in their turn)', { birth, first, stands, red: [redA, redB] });
  ok(told(soon) === 'waiting permission' && told(late) === 'working' && same(theirs.told, late.record.told) && gone === null && half === null, 'the next one within a quarter of a second is written at its end, and the hub reads what stands there; no record, or half a one, is none that can be read', { soon: told(soon), late: told(late), theirs, gone, half });
  await w.ask({ exit: 3 }); await w.over; const end = { record: JSON.parse(fs.readFileSync(path.join(w.d, 't1.json'), 'utf8')) }; ok(end.record.childExitCode === 3 && told(end) === 'working', 'its end is written beside it, as before', end.record);
  const far = await start(path.join(REPO, WRAP), { retry: true }); await far.ask({ says: ASKS }); await far.ask({ pass: 300 }); const lost = await far.ask({ exit: 255 }), rec = path.join(far.d, 't1.json'); fs.chmodSync(rec, 0o400); const back = await far.ask({ pass: 1000 }); fs.chmodSync(rec, 0o600); const put = await far.ask({ pass: 5000 }); await far.ask({ says: WORKS }); const on = await far.ask({ pass: 300 }); await far.ask({ pass: 60000 }); const lost2 = await far.ask({ exit: 255 }), then = await far.ask({ pass: 300 }); await far.end();
  ok(told(lost) === 'waiting permission' && !lost.seen.some((x) => /7501/.test(x.t)) && lost.seen.some((x) => /connection lost/.test(x.t)) && told(back) === 'waiting permission' && !back.seen.length && !back.record.told[0].cut && told(put) === 'waiting permission' && !put.seen.length && put.record.told[0].cut === true,
    'a cut link: a question stands through it; the next try cannot write its record: it is written again behind that, and the wrapper puts no line of its own between two pieces of the program\'s', { lost: lost.seen.map((x) => x.t), back: back.seen, put: put.seen, told: put.record.told });
  ok(told(on) === 'working' && told(then) === 'nothing' && lost2.seen[0]?.t === '\x1b]7501;state=clear:app=codex\x1b\\' && /connection lost/.test(lost2.seen[1]?.t), 'it goes on, and the link is cut again: that it works is taken back, in the output too, beside the wrapper\'s own words of the link', { words: [told(on), told(then)], then: lost2.seen.map((x) => x.t) });
  // ONLY A WINDOW WHOSE OWN PROGRAM TELLS ITS TERMINAL HAS THE EAR: without the hub's mark Codex's words in it, and a cut, are nobody's
  const deaf = async (file) => { const x = await start(file, { retry: true, mark: false }), a = await x.ask({ says: `a${WORKS}b` }), p = await x.ask({ pass: 300 }), c = await x.ask({ exit: 255 }), e = await x.ask({ pass: 300 }); await x.end(); return { out: a.seen.map((s) => s.t), puts: e.puts, field: 'told' in e.record, line: [...p.seen, ...c.seen, ...e.seen].some((s) => /7501/.test(s.t)), says: c.seen.length }; };
  const shell = await deaf(path.join(REPO, WRAP)), heard = await deaf(MC.write(WRAP, anchored(read(WRAP), 'if (process.env.VIBESPACE_TERMINAL_WORD) try', 'if (true) try', 'mark-ignored'), 'mark-ignored'));
  ok(same(shell, { out: [`a${WORKS}b`], puts: 0, field: false, line: false, says: 1 }) && heard.field && heard.puts > 0 && heard.line, 'a shell in which somebody starts Codex by hand, and whose link is cut: no field in its record, no write, not a byte in its output but the wrapper\'s words of the link (RED: the mark ignored)', { shell, red: heard });
  // its record is not whole on the disk: a close that failed (a full quota of a network folder is told there), or a write of which half was taken
  const torn = async (bad, file = path.join(REPO, WRAP)) => { const x = await start(file); await x.ask({ says: ASKS, bad }); const a = await x.ask({ pass: 0 }), b = await x.ask({ pass: 5000 }); await x.end(); return [a.puts, told(a), b.puts, told(b)]; }, UNSURE = MC.write(WRAP, anchored(read(WRAP), ', sure: true }', ' }', 'unsure'), 'unsure');
  const bads = [await torn({ close: 1 }), await torn({ short: 1 })], badRed = [await torn({ close: 1 }, UNSURE), await torn({ short: 1 }, UNSURE)]; ok(bads.every((x) => x[0] === 1 && x[2] === 2 && x[3] === 'waiting permission') && bads[1][1] !== 'waiting permission' && badRed.every((x) => x[2] === 1) && badRed[1][3] !== 'waiting permission', 'a close that failed, or half a write, is no written record: it is written again (RED: taken for written)', { bads, red: badRed });
  const ill = await start(path.join(REPO, WRAP), { fault: true }), i1 = await ill.ask({ says: `x${ASKS}y` }), i2 = await ill.ask({ says: 'z' }), i3 = await ill.ask({ pass: 300 }); await ill.end(); ok(same([i1, i2].map((x) => x.seen.map((s) => s.t)), [[`x${ASKS}y`], ['z']]) && i3.record.told === null, 'a fault in the ear: the terminal\'s output goes on, and nothing is known', { i1, i2, told: i3.record.told });
  const noise = `\x00\x01\ufffd\ud800\x1b\x1b[\x1b]7501;state=\x00\xff\x1b]7501;\x7f${WORKS}\ufffd`, raw = await start(path.join(REPO, WRAP)), n1 = await raw.ask({ says: noise }), n2 = await raw.ask({ pass: 300 }); await raw.end(); ok(n1.seen.length === 1 && n1.seen[0].t === noise && told(n2) === 'working', 'bytes that are no text, and a head that nothing follows: they go out as they came, and the word among them is heard', { same: n1.seen[0]?.t === noise, told: n2.record.told });
  const bare = await start(MC.write(WRAP, anchored(read(WRAP), "'terminal-word.js'", "'terminal-word-that-is-not-there.js'", 'no-file'), 'no-file')), r = await bare.ask({ says: ASKS }); await bare.end(); ok(!!r && r.seen.length === 1 && r.record && !('told' in r.record), 'a tree without the reader: the terminal runs as before, and its record says nothing of this', r);
}

console.log('— ⑫ AS IT WAS RECORDED');
{
  const SEEN = JSON.parse(read('scripts/fixtures/codex-terminal-words.json')), osc = (w) => `\x1b]7501;${w}\x1b\\`, find = (run, re) => osc(SEEN.runs[run].find(([, w]) => w && re.test(w))[1]);
  // what each word means in the list, written out by hand; a word behind which the next comes sooner than the hub reads is not looked at
  const means = (w) => (/state=clear/.test(w) ? null : /state=working/.test(w) ? 'working' : /state=(idle|done|error)/.test(w) ? 'idle' : /kind=permission/.test(w) ? 'waiting permission' : /kind=question/.test(w) ? 'waiting input' : 'no such word');
  const press = (w, s) => { s._userInputAt = w.clk.now(); }, wrong = [], kinds = new Set(); let looked = 0;
  for (const [run, said] of Object.entries(SEEN.runs)) {
    const w = world(), s = w.open('t1'); await w.start(); let t = 0; const upTo = async (ms) => { await w.settle(Math.max(0, ms - t)); t = Math.max(t, ms); };
    for (const [i, [ms, word]] of said.entries()) {
      await upTo(ms); if (!word) { press(w, s); continue; }
      await w.says('t1', osc(word), 0); const next = said.slice(i + 1).find(([, x]) => x); if (next && next[0] - ms <= HUB.HEARD_MS + 1) continue;
      await upTo(ms + HUB.HEARD_MS + 1); looked++; kinds.add(String(means(word))); if (w.word('t1') !== means(word)) wrong.push([run, ms, word, w.word('t1')]);
    }
    if (w.items().length) wrong.push([run, w.items()]);
  }
  ok(wrong.length === 0 && looked === 35 && kinds.size === 5, 'five runs of Codex 0.177.3, word by word at their own times: the list says of each what it means, and no item comes before its minute', { wrong, looked, kinds: [...kinds] });
  const words = SEEN.pieces.map((st) => { const text = st.map(([, x]) => x).join(''), whole = P.reader().feed(text), r = P.reader(), came = st.flatMap(([, x]) => r.feed(x)); let cuts = 0; for (let i = 1; i < text.length; i++) { const c = P.reader(); if (same([...c.feed(text.slice(0, i)), ...c.feed(text.slice(i))], whole)) cuts++; } return same(whole, came) && cuts === text.length - 1 ? whole : ['not the same']; });
  ok(same(words, [['state=working:app=codex'], ['state=blocked:app=codex:kind=permission']]), 'two stretches of its real output, with what it draws and its title around the word: read whole, in its own pieces, and cut at any letter', words);
  // the two pages of a start: 46 ms between them, one wait
  const pages = async (stay, rule) => {
    const w = world(), s = w.open('t1', { more: rule ? { rule } : {} }), a = [find('trust', /blocked.*trust/), find('trust', /clear.*trust/), find('trust', /blocked.*hooks/), find('trust', /clear.*hooks/)]; await w.start(); await w.says('t1', a[0]); await w.settle(stay); press(w, s);
    await w.says('t1', a[1], 0); await w.settle(46); await w.says('t1', a[2]); const soon = [w.word('t1'), w.items().join()]; await w.settle(50 * 1000); const before = w.items().join(); await w.settle(MIN); const then = w.items().join(); press(w, s); await w.says('t1', a[3], 0); await w.settle(29); await w.says('t1', RESTS); return [...soon, before, then, w.word('t1'), w.items().join()];
  };
  const two = wordWith('again ? was.at : before ? before.at : at', 'again ? was.at : at', 'two-waits'), long = await pages(MIN + 1000), quick = await pages(3000), red = await pages(MIN + 1000, two);
  ok(same(long, ['waiting permission', 'open', 'open', 'open', 'idle', 'done:wait-over']) && same(quick, ['waiting permission', '', '', 'open', 'idle', 'done:wait-over']) && red[1] === 'done:wait-over' && red[3].includes('open'),
    'a start that asks twice, 46 ms between its pages: one wait and one item, from the first page to the answer of the last (RED: the first page\'s item goes, and a second one comes a minute later)', { long, quick, red });
  // …also for a hub that starts anew on the second page, where the person hid the item
  const h = world(), hs = h.open('t1'), pg = [find('trust', /blocked.*trust/), find('trust', /clear.*trust/), find('trust', /blocked.*hooks/)]; await h.start(); await h.says('t1', pg[0]); await h.settle(3000); press(h, hs); await h.says('t1', pg[1], 0); await h.settle(46); await h.says('t1', pg[2]); await h.settle(2 * MIN); const hid = h.open1().length; h.todos.setStatus(h.open1()[0].id, 'dismissed'); h.one.stop();
  const h2 = world({ clk: h.clk, store: h.todos, active: h.active }); h2.attach('t1'); await h2.start(); await h2.settle(3 * MIN); ok(hid === 1 && h2.word('t1') === 'waiting permission' && h2.items().length === 1 && h2.open1().length === 0, '…a hub that starts anew on the second page finds it under the same time: one that was hidden stays hidden', h2.items());
  // two asks one behind the other: 55 ms of work between them, two waits
  const w = world(), s = w.open('t1'), ask = find('asks', /blocked/), work = find('asks', /working/); await w.start(); await w.says('t1', ask); await w.settle(MIN + 1000); const first = w.items().join(); press(w, s); await w.says('t1', work, 0); await w.settle(55); await w.says('t1', ask); const soon = w.items().join(); await w.settle(55 * 1000); const early = w.items().join(); await w.settle(6000);
  ok(first === 'open' && soon === 'done:wait-over' && early === soon && same(w.items().sort(), ['done:wait-over', 'open']) && w.word('t1') === 'waiting permission', 'two asks one behind the other, 55 ms of work between them: the second is a wait of its own, with a minute of its own', { first, soon, early, then: w.items() });
}
report();
