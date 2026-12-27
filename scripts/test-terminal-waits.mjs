#!/usr/bin/env node
// A CLAUDE TERMINAL WORKS, WAITS FOR THE PERSON OR STANDS IDLE, AND ONE THAT WAITS IS TOLD (row B-1c52, unit 2). Its program writes that word in the small record it keeps of itself; the hub read
// the conversation's id there and passed the word over, so a terminal that stood at a permission read «working» in the list and nobody heard of it.
// The table, the identity of one wait and what a row shows are src/terminal-says.js (pure); the reading and the item are src/server/terminal-says.js. Here, over a computer made of words
// (scripts/lib/standing-world.mjs: a process table and a folder of records in memory, a clock moved by hand), with the real one that knows whose record it is and the real For-you store in a scratch folder:
//   ① the table: a word that is not in it is NOT KNOWN, never idle · ② what a row shows · ③ the reading: one changed file, no pass on a clock · ④ where no watch can be had · ⑤ the item: after its minute, once a
//   wait, gone when it goes on · ⑥ a key typed, a clock that is off, a time written again · ⑦ a hub that starts anew · ⑧ another conversation in the window, another Claude inside it · ⑨ WHO STAYS CLOSED: each
//   reader that acts on a turn, by its own lines, hears of a terminal what it heard before · ⑩ the page: the card, the board, the title bar, the tray's dot.
// Beside each a copy of the product without that rule, red for it. Nothing is started, no record of anybody is read, no leg waits by the wall clock.
// Run: node scripts/test-terminal-waits.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { clock, machine, turn, cid, HOME } from './lib/standing-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const T = require('../src/terminal-says.js'), HUB = require('../src/server/terminal-says.js'), SW = require('../src/server/window-standing.js'), OPS = require('../src/server/conversation-ops.js'), TODOS = require('../src/user-todos.js');
const MC = mutantCopies('terminal-waits', REPO), RULE = 'src/terminal-says.js', HALF = 'src/server/terminal-says.js';
const ruleWith = (a, b, tag) => MC.load(RULE, anchored(read(RULE), a, b, tag), tag), hubWith = (a, b, tag) => MC.load(HALF, anchored(read(HALF), a, b, tag), tag);
/** the hub's half over a copy of the pure rule */
const hubOver = (a, b, tag) => hubWith("require('../terminal-says.js')", `require(${J(MC.write(RULE, anchored(read(RULE), a, b, tag), tag))})`, tag + '-hub');
const scratch = scratchDir('terminal-waits'); process.on('exit', () => { try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { } });
const quiet = () => { const lines = [], one = (...a) => { lines.push(a.join(' ')); }; return { log: one, warn: one, error: one, lines }; };
const MIN = 60 * 1000;

let worlds = 0;
/** One computer, and the hubs that run on it one after another. `open` a terminal as a start leaves it · `writes` its program's record, as the program writes it, and the watch says its name */
function world({ BY = HUB, polled = false, pc = null, clk = clock(), store = null } = {}) {
  pc = pc || machine(clk); const active = new Map(), log = quiet(), dir = path.join(scratch, String(++worlds)); fs.mkdirSync(dir);
  const todos = store || new TODOS.UserTodoManager({ dataDir: dir, now: clk.now, onChange: () => { } }); let pid = 1000 + worlds * 100, tell = null, watches = 0;
  const parts = { activeSessions: active, savePicks: (rows) => rows.length, keepStart: () => { }, tasks: null };
  const standing = SW.create({ activeSessions: active, buffersDir: HOME, ops: OPS.forDeps(parts), patchMeta: () => { }, broadcast: () => { }, cut: () => { }, notice: () => { }, moves: () => true, kept: () => false,
    sessionsDir: `${HOME}/sessions`, projectsDir: `${HOME}/projects`, procDir: `${HOME}/proc`, fsp: pc.fsp, hung: () => false, sidecar: async (id) => ({ pid: active.get(id)?.wrapper }), isClaude: pc.isClaude, now: clk.now, later: clk.later, drop: clk.drop, log });
  const one = BY.create({ activeSessions: active, standing: () => standing, getUserTodos: () => todos, sessionKeyOf: (s, id) => (s.claudeSessionId ? `claude:${s.claudeSessionId}` : `webui:${id}`), sessionsDir: `${HOME}/sessions`,
    watch: (d, o, cb) => { watches++; tell = cb; return { polled, close() { } }; }, now: clk.now, later: clk.later, drop: clk.drop, log });
  const open = (id, { mode = 'terminal', backend = 'claude', host = null, name = 'Harbour', wrapper = ++pid, program = ++pid, more = {} } = {}) => {
    if (!pc.files.has(pc.proc(program))) { pc.put(wrapper, 1); pc.put(program, wrapper); }
    const shows = cid(id), s = { backend, mode, host, sockName: 'cw-' + id, name, createdAt: clk.now(), claudeSessionId: shows, backendSessionId: shows, wrapper, program, ...more }; active.set(id, s); return s;
  };
  /** `status`, `waitingFor`: the program's words; `at`: when it wrote them; `silent`: nobody says that the file changed */
  const writes = async (id, status, waitingFor, { at = clk.now(), silent = false, pid: by = null, start = null, more = {} } = {}) => {
    const s = active.get(id), p = by || s.program, r = { pid: p, sessionId: s ? s.claudeSessionId : cid('x'), procStart: start || `${p}00`, startedAt: clk.now(), version: '9.9.1', kind: 'interactive', status, updatedAt: at, statusUpdatedAt: at, waitingFor, ...more };
    pc.lock(p, r.sessionId); pc.write(pc.lockFile(p), J(r)); if (!silent && tell) tell('change', `${p}.json`); await settle(HUB.SETTLE_MS + 1);
  };
  const settle = async (ms = 0) => { await clk.pass(ms); await one.settled(); await turn(); };
  const start = async () => { one.note(); await settle(HUB.NOTE_MS + 1); };
  const items = () => todos.itemsWithKeyPrefix(T.KEY).map((i) => `${i.status}${i.status === 'open' ? '' : `:${i.resolvedBy}`}`), open1 = () => todos.itemsWithKeyPrefix(T.KEY).filter((i) => i.status === 'open');
  const looked = () => pc.reads.filter((f) => /\/sessions\/\d+\.json$/.test(f)).length;
  return { clk, pc, active, todos, one, log, open, writes, settle, start, items, open1, looked, says: (id) => { const v = one.saysOf(active.get(id)); return v ? (v.kind ? `${v.is} ${v.kind}` : v.is) : null; }, tell: (...a) => tell(...a), watches: () => watches, standing };
}

console.log('— ① THE TABLE');
{
  const at = 1_800_000_000_000, prog = { pid: 11, start: '1100' }, rec = (o) => ({ pid: 11, procStart: '1100', statusUpdatedAt: at, ...o }), of = (o, by = T, p = prog) => { const v = by.saysOf(rec(o), p); return v ? (v.kind ? `${v.is} ${v.kind}` : v.is) : null; };
  ok(same([of({ status: 'busy' }), of({ status: 'idle' }), of({ status: 'waiting', waitingFor: 'permission prompt' }), of({ status: 'waiting', waitingFor: 'input needed' }), of({ status: 'waiting', waitingFor: 'dialog open' })], ['working', 'idle', 'waiting permission', 'waiting input', 'waiting dialog']),
    'busy, idle and the three waits each have their word');
  const strange = (by) => [of({ status: 'resting' }, by), of({}, by), of({ status: 7 }, by), of({ status: 'toString' }, by), of({ status: 'waiting', waitingFor: 'a new thing' }, by), of({ status: 'waiting' }, by)], red = strange(ruleWith("if (!is) return null;\n  const at", "if (!is) return { is: 'idle', kind: null, at: null };\n  const at", 'strange-is-idle'));
  ok(strange(T).every((v) => v === null) && red[0] === 'idle' && red[1] === 'idle', 'a word that is not in the table, a missing one, no text, a name every object has, a wait for a thing nobody knows: NOT KNOWN, never idle (RED: told as idle)', { now: strange(T), red });
  const foreign = (by) => [by.saysOf(rec({ status: 'busy', procStart: '9900' }), prog), by.saysOf(rec({ status: 'busy', pid: 12 }), prog), by.saysOf(rec({ status: 'busy' }), null), by.saysOf({ pid: 11, unreadable: true }, prog), by.saysOf(null, prog), by.saysOf(rec({ status: 'busy', procStart: undefined }), prog)];
  const taken = foreign(ruleWith("|| rec.procStart == null || String(rec.procStart) !== String(prog.start)) return null", ') return null', 'any-start'));
  ok(foreign(T).every((v) => v === null) && taken[0] !== null, 'the record of another process under a number used again, of another number, of no program, half a file, none at all: NOT KNOWN (RED: the start not compared, a dead program\'s word is taken)', { now: foreign(T), taken });
}

console.log('— ② WHAT A ROW SHOWS');
{
  const row = (o, by = T) => by.shownOf({ live: true, terminal: true, ...o })?.state ?? null, wait = { is: 'waiting', kind: 'permission' };
  // (the page of before this row: no word of the program was read, and whatever ran and had set nothing was «working»)
  const before = read(RULE), old = MC.load(RULE, anchored(anchored(anchored(before, "  if (terminal && says && says.is === 'waiting') return own('waits', says.kind);\n", '', 'b1'), '  if (terminal && says) return own(says.is);\n', '', 'b2'), "own(terminal ? 'running' : 'working')", "own('working')", 'b3'), 'page-of-before');
  ok(row({ says: wait }) === 'waits' && row({ says: wait }, old) === 'working', 'a permission waits, and the list says that it waits for the person (RED, the page of before: «a permission waits and the list says working»)', { now: row({ says: wait }), red: row({ says: wait }, old) });
  ok(same([row({ says: { is: 'working', kind: null } }), row({ says: { is: 'idle', kind: null } }), row({}), row({}, old), row({ terminal: false })], ['working', 'idle', 'running', 'working', 'working']),
    'it works, it is idle, and «running» where nothing is known: a Codex or an OpenCode terminal, an older Claude; a chat stays «working» (RED, the page of before: an unknown terminal is «working»)');
  ok(same([row({ says: wait, declared: 'blocked' }), row({ says: { is: 'working' }, declared: 'review' }), row({ says: { is: 'idle' }, declared: 'done' }), row({ declared: 'blocked' })], ['waits', 'review', 'done', 'blocked']), 'a wait stands over what the agent set, while it lasts; working and idle do not');
  ok(same([row({ live: false, says: wait }), row({ live: false, declared: 'working' }), row({ live: false, declared: 'done' }), row({ blinks: true }), row({ blinks: true, says: { is: 'idle' } })], [null, null, 'done', 'needs-input', 'idle']), 'a row that runs no more shows no word of its program');
}

console.log('— ③ THE READING');
{
  const w = world(), a = w.open('t1'), b = w.open('t2'), chat = w.open('c1', { mode: 'chat' }), far = w.open('f1', { host: 'h1', more: { _agentdSession: true } }), cx = w.open('x1', { backend: 'codex' });
  await w.writes('t1', 'busy', undefined, { silent: true }); await w.writes('t2', 'idle', undefined, { silent: true }); await w.writes('c1', 'busy', undefined, { silent: true });
  ok(w.looked() === 0 && w.says('t1') === null, 'before the list\'s first word nothing is read');
  await w.start(); const first = w.looked();
  ok(same(['t1', 't2', 'c1', 'f1', 'x1'].map(w.says), ['working', 'idle', null, null, null]) && !!a && !!b && !!chat && !!far && !!cx, 'after a start each Claude terminal of this computer is read; a chat, a terminal of a paired machine and a Codex one are not known', ['t1', 't2', 'c1', 'f1', 'x1'].map(w.says));
  const n = w.pc.reads.length; await w.writes('t2', 'busy'); const mine = w.pc.reads.slice(n).filter((f) => f.includes('/sessions/'));
  ok(w.says('t2') === 'working' && first > 0 && same([...new Set(mine)], [w.pc.lockFile(b.program)]) && w.watches() === 1, 'a record that changed is read, that one and no other, by one watch of the folder', { mine, watches: w.watches() });
  const still = w.looked(); for (let i = 0; i < 30; i++) { w.one.note(); await w.settle(20 * 1000); }
  const every = hubWith('if (door && door.polled) inTurn(slowLook);', 'inTurn(slowLook);', 'every-record'), r = world({ BY: every }); r.open('t1'); await r.writes('t1', 'busy', undefined, { silent: true }); await r.start(); const was = r.looked(); await r.settle(10 * MIN);
  ok(w.looked() === still && r.looked() - was > 20, 'ten minutes in which no program writes, with the list told anew thirty times: no record is read (RED: a clock that reads them all)', { read: w.looked() - still, red: r.looked() - was });
  // the digest moves with the word, and holds nothing else
  const d0 = w.one.digest(); await w.writes('t2', 'waiting', 'input needed'); const d1 = w.one.digest(); w.active.delete('t2');
  ok(d0 === 't1:working:,t2:working:,' && d1 === 't1:working:,t2:waiting:input,' && w.one.digest() === 't1:working:,', 'the list\'s digest carries each word once, and none of a window that is gone', { d0, d1 });
  // half a file: what stood stands; the whole one comes with its own change, and without it at the next look
  await w.writes('t1', 'waiting', 'permission prompt'); w.pc.tear(a.program); w.tell('change', `${a.program}.json`); await w.settle(100); const torn = w.says('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.settle(HUB.TORN_MS[0]);
  ok(torn === null && w.says('t1') === 'working', 'half a file: not known, and it is read again by itself', { torn, then: w.says('t1') });
  // a terminal whose program is still starting at the first look
  const late = w.open('t3'); await w.start(); const none = w.says('t3'); await w.writes('t3', 'idle', undefined, { silent: true }); await w.settle(HUB.SECOND_MS); ok(none === null && w.says('t3') === 'idle' && !!late, 'a terminal that had no record at its first look is looked at once more');
}
{
  // the program ended, and its number is another's now; the program was started again under a new number
  const w = world(), a = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); const was = w.says('t1');
  w.pc.put(a.program, 1, { start: '77' }); w.tell('change', `${a.program}.json`); await w.settle(100); const foreign = w.says('t1');
  const again = a.program + 50; w.pc.put(again, a.wrapper); a.program = again; await w.writes('t1', 'busy'); ok(was === 'waiting permission' && foreign === null && w.says('t1') === 'working', 'a program that is gone says nothing; the one started after it in the same window does', { was, foreign, then: w.says('t1') });
}

console.log('— ④ WHERE NO WATCH CAN BE HAD');
{
  const w = world({ polled: true }), many = Array.from({ length: 3 }, (_, i) => w.open('t' + i)); for (const id of ['t0', 't1', 't2']) await w.writes(id, 'idle', undefined, { silent: true }); await w.start(); const was = w.looked();
  await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.settle(HUB.SLOW_MS); const one = w.looked() - was;
  ok(many.length === 3 && w.says('t1') === 'waiting permission' && one >= 3 && one <= 6 && w.watches() >= 2, 'each terminal\'s one record is read by a slow look, and the watch is asked for again', { says: w.says('t1'), one, watches: w.watches() });
  await w.settle(MIN); ok(same(w.items(), ['open']), '…and its wait is told as anywhere');
}

console.log('— ⑤ THE ITEM');
{
  const w = world(), s = w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.start();
  await w.writes('t1', 'waiting', 'permission prompt', { more: { waitingTool: 'Bash', prompt: 'rm -rf /srv/harbour' } }); await w.settle(MIN - 5000); const early = w.items(); await w.settle(5000);
  const it = w.open1()[0] || {}, page = J(it);
  ok(early.length === 0 && w.items().length === 1 && it.text === 'Harbour is waiting for you: its terminal asks for a permission' && it.urgency === 'high' && it.kind === 'action' && it.sessionKey === `claude:${s.claudeSessionId}` && same(it.action, { type: 'terminal-waits', sessionId: 't1', cid: s.claudeSessionId }),
    'nothing for a minute, then one item: which conversation, what kind of thing, and the window its press opens', { early, it });
  ok(!/harbour\/|rm -rf|Bash/.test(page), 'it holds no command, no tool and no word of the screen');
  for (let i = 0; i < 5; i++) { w.one.note(); await w.settle(5 * MIN); } ok(w.items().length === 1, 'twenty-five minutes on it is one item still');
  await w.writes('t1', 'busy'); ok(same(w.items(), ['done:went-on']), 'it goes by itself the moment the terminal goes on', w.items());
  await w.settle(MIN); await w.writes('t1', 'waiting', 'input needed'); await w.settle(MIN + 1000); ok(same(w.items().sort(), ['done:went-on', 'open']) && /needs an answer/.test(w.open1()[0].text), 'the next wait is another item, with its own words', w.items());
  // hidden stays hidden
  w.todos.setStatus(w.open1()[0].id, 'dismissed'); w.one.note(); await w.settle(10 * MIN); ok(w.open1().length === 0 && w.items().length === 2, 'one that the person hid is not brought back while that wait lasts', w.items());
  // it ended
  await w.writes('t1', 'busy'); await w.writes('t1', 'waiting', 'permission prompt'); await w.settle(MIN + 1000); const stood = w.open1().length; w.active.delete('t1'); await w.start(); ok(stood === 1 && w.items().filter((x) => x === 'done:ended').length === 1 && w.open1().length === 0, 'the window ended while it waited: its item goes, and says why', w.items());
}
{
  const told = async (words, by = HUB) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', ...words, { silent: true }); await w.start(); await w.settle(5 * MIN); return w.items().length; };
  const now = [await told(['idle']), await told(['busy']), await told(['waiting', 'dialog open']), await told(['waiting', 'a new thing']), await told(['resting'])], red = await told(['waiting', 'dialog open'], hubOver("kind: 'dialog', tells: false", "kind: 'input', tells: true", 'menu-tells'));
  ok(same(now, [0, 0, 0, 0, 0]) && red === 1, 'an idle prompt is no wait; nor is work, a menu that the person opened themselves, or a word nobody knows (RED: the menu told)', { now, red });
  // a helper in the background asks while the main turn is at rest: the program writes the wait over its idle word
  const w = world(); w.open('t1'); await w.writes('t1', 'idle', undefined, { silent: true }); await w.start(); await w.settle(3 * MIN); await w.writes('t1', 'waiting', 'permission prompt'); await w.settle(MIN); ok(w.says('t1') === 'waiting permission' && same(w.items(), ['open']), 'a helper in the background asks for a permission while the turn is at rest: it waits, and is told');
  // a wait that ends within its minute; the store that cannot be read
  const q = world(); q.open('t1'); await q.writes('t1', 'waiting', 'permission prompt', { silent: true }); await q.start(); await q.settle(30 * 1000); await q.writes('t1', 'busy'); await q.settle(5 * MIN); ok(q.items().length === 0, 'a wait answered within its minute leaves no item');
  const h = world(); h.open('t1'); await h.writes('t1', 'waiting', 'permission prompt', { silent: true }); let held = true; const waits = []; h.todos.isHeldUnread = () => held; h.todos.whenRead = (f) => { waits.push(f); }; await h.start(); await h.settle(2 * MIN); const no = h.items().length, asked = waits.length; const lift = async () => { held = false; for (const f of waits.splice(0)) f(); await h.settle(1000); }; await lift(); const told1 = h.items(); held = true; await h.writes('t1', 'busy'); const stands = h.items(); await lift();
  ok(no === 0 && asked === 1 && same(told1, ['open']) && same(stands, ['open']) && same(h.items(), ['done:went-on']), 'a tray that cannot be read: the wait is told once it can, and one that ended meanwhile is taken back then', { no, asked, told1, stands, then: h.items() });
}

console.log('— ⑥ A KEY TYPED, A CLOCK THAT IS OFF, A TIME WRITTEN AGAIN');
{
  const typed = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(50 * 1000); s._userInputAt = w.clk.now(); await w.settle(50 * 1000); const mid = w.items().length; await w.settle(15 * 1000); return [mid, w.items().length]; };
  const now = await typed(HUB), red = await typed(hubOver('Math.max(wait.from, Number(typedAt) || 0) + ms', 'wait.from + ms', 'key-unheard')); ok(same(now, [0, 1]) && same(red, [1, 1]), 'a key typed into that very terminal begins its minute anew (RED: unheard)', { now, red });
  const off = async (ahead, by = HUB) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true, at: w.clk.now() + ahead }); await w.start(); const once = w.items().length; await w.settle(MIN); return [once, w.items().length]; };
  const fwd = await off(3600 * 1000), back = await off(-3600 * 1000), never = await off(3600 * 1000, hubOver('from: Math.min(key, now)', 'from: key', 'ahead')); ok(same(fwd, [0, 1]) && same(back, [1, 1]) && same(never, [0, 0]), 'a time that lies ahead of the clock counts from now: neither at once nor never; one long past is told at once (RED: ahead, never)', { fwd, back, never });
  // the same wait, its time written again without a change of the word
  const again = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); await w.writes('t1', 'waiting', 'permission prompt'); await w.settle(2 * MIN); const n = w.items(); s._userInputAt = w.clk.now(); await w.settle(1000); await w.writes('t1', 'waiting', 'permission prompt'); return [n.length, w.items().length, w.open1().length]; };
  const kept = await again(HUB), twice = await again(hubOver(' || !(typedAt > was.from)', '', 'every-time')); ok(same(kept, [1, 1, 0]) && twice[0] === 2, 'its time written again is the same wait still, one item; after a key it is the next question: the first item goes (RED: told twice for one wait)', { kept, twice });
}

console.log('— ⑦ A HUB THAT STARTS ANEW');
{
  /** a hub over the same computer and the same tray */
  const next = (w, by = HUB) => { w.one.stop(); const n = world({ BY: by, pc: w.pc, clk: w.clk, store: w.todos }); for (const [id, s] of w.active) n.active.set(id, { ...s, _userInputAt: undefined }); return n; };
  const w = world(); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(2 * MIN); const n = next(w); await n.start(); await n.settle(5 * MIN); const m = next(n); await m.start(); await m.settle(5 * MIN);
  ok(same(m.items(), ['open']), 'two starts of the hub in the middle of a wait: one item, the one of before', m.items());
  m.todos.setStatus(m.open1()[0].id, 'dismissed'); const h = next(m); await h.start(); await h.settle(5 * MIN); ok(h.open1().length === 0 && h.items().length === 1, '…and one that the person hid stays hidden over a start');
  const u = world(); u.open('t1'); await u.writes('t1', 'waiting', 'permission prompt', { silent: true }); await u.settle(10 * MIN); await u.start(); ok(same(u.items(), ['open']), 'a wait that is older than its minute at a start is told at once, and once');
  const g = next(u); await g.writes('t1', 'busy', undefined, { silent: true }); await g.start(); ok(same(g.items(), ['done:went-on']), 'a wait that ended while no hub ran: its item goes at the first reading', g.items());
  const e = world(); e.open('t1'); await e.writes('t1', 'waiting', 'permission prompt', { silent: true }); await e.start(); await e.settle(MIN); const x = next(e); x.active.delete('t1'); await x.start(); const soon = x.items(); await x.settle(HUB.START_MS + 1000); ok(same(soon, ['open']) && same(x.items(), ['done:ended']), 'a window that did not come back: its item waits a while for it, then goes', { soon, then: x.items() });
}

console.log('— ⑧ ANOTHER CONVERSATION IN THE WINDOW, ANOTHER CLAUDE INSIDE IT');
{
  const clears = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); const stood = w.open1().length; s.claudeSessionId = s.backendSessionId = cid('next'); await w.start(); await w.settle(5 * MIN); return [stood, w.open1().length, w.items().length]; };
  const now = await clears(HUB), red = await clears(hubWith('if (wait.told && !wait.over && (nobody || wait.cid !== cid))', 'if (false)', 'along')); ok(same(now, [1, 0, 1]) && red[1] === 1, 'the window goes on with another conversation while it waits (a /clear): the item goes, and is not told again under the next name (RED: it stays under the one that was left)', { now, red });
  const w = world(), s = w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.start();
  const inner = s.program + 30; w.pc.put(inner, s.program); await w.writes('t1', 'waiting', 'permission prompt', { pid: inner }); await w.settle(5 * MIN); ok(w.says('t1') === 'working' && w.items().length === 0, 'a Claude that somebody runs inside the terminal\'s own says nothing of the terminal', { says: w.says('t1'), items: w.items() });
  const other = 9001; w.pc.put(other, 1); const was = w.pc.reads.length; await w.writes('t1', 'busy', undefined, { pid: other }); const first = w.pc.reads.length - was; for (let i = 0; i < 20; i++) await w.writes('t1', 'busy', undefined, { pid: other }); const then = w.pc.reads.length - was - first; ok(first > 0 && then === 0, 'a program of no terminal (a chat writes there too) is asked about once, not at each of its writes', { first, then });
}

console.log('— ⑨ WHO STAYS CLOSED');
{
  // the world of the leg: a terminal whose program says each of the three words, seen by the lines of each reader that acts on a turn, with the hub's own facts of a turn and with a copy that takes a terminal in
  const w = world(), s = w.open('t1', { more: { _browserKey: 'bk1' } }); await w.start(); const TFF = 'src/server/turn-facts.js', TF = require('../src/server/turn-facts.js');
  const TAKEN = MC.write(TFF, anchored(anchored(read(TFF), "return !!s && s.mode === 'chat';", 'return !!s;', 'known'), "  if (!s) return 'idle';\n", "  if (!s) return 'idle';\n  if (s.mode === 'terminal' && s._word) return { working: 'running', waiting: 'waiting', idle: 'idle' }[s._word];\n", 'of'), 'takes-terminals'), taken = require(TAKEN), DAYF = 'src/server/loop-day-report.js', DAY = require('../src/server/loop-day-report.js'), DAY_RED = MC.load(DAYF, anchored(read(DAYF), "function turnsOf(entries, t, times = new Map()) {\n  const TF = require('./turn-facts.js');", `function turnsOf(entries, t, times = new Map()) {\n  const TF = require(${J(TAKEN)});`, 'day'), 'day');
  const cut = (file, from, to, more = '') => { const t = read(file), i = t.indexOf(from), j = t.indexOf(to, i); if (i < 0 || j < 0 || t.indexOf(from, i + 1) >= 0) throw new Error(`${file}: the lines of this reader are not there once: ${from}`); return t.slice(i, j) + more; };
  const run = (args, body) => new Function(...Object.keys(args), body)(...Object.values(args)), only = (tf) => (f) => { if (!/turn-facts\.js$/.test(f)) throw new Error(`another file: ${f}`); return tf; };
  const READERS = {
    'the browser keeper: a turn that ended lets its browser go (mounts-plugins-wiring.js)': (tf) => run({ activeSessions: w.active, require: only(tf) }, `return ({ ${cut('src/server/mounts-plugins-wiring.js', '      conversationFacts: (bk) => {', '      // MULTIVIEW D4')} }).conversationFacts('bk1').turn;`),
    'the facts of a conversation, by which one is ended or proposed for it (conversation-facts.js)': (tf) => run({ s, call: (f, x) => f(x), ...tf }, `${cut('src/server/conversation-facts.js', '    const chat = !!call(turnKnown, s);', '    const caps = ')} return turn;`),
    'the page size of a browser that an agent uses (browser-stream.js)': (tf) => run({ TF: tf, activeSessions: w.active }, `${cut('src/server/browser-stream.js', '  const turnOfSession = ', '\n')} return turnOfSession('t1');`),
    'a wake\'s own reopen, taken back while no turn runs on it (conversation-deliver.js)': (tf) => run({ s, require: only(tf) }, `${cut('src/server/conversation-deliver.js', "    const TF = require('./turn-facts.js');   // the ONE turn fact", '\n  }')}`),
    'the day\'s count of idle conversations (loop-day-report.js)': (tf) => { const o = (tf === TF ? DAY : DAY_RED).turnsOf([['t1', s]], w.clk.now(), new Map([['t1', w.clk.now()]])); return o['turn-unknown'] === 1 ? null : 'counted'; },
  };
  for (const [who, f] of Object.entries(READERS)) {
    const now = [], red = [];
    for (const [word, more] of [['busy'], ['idle'], ['waiting', 'permission prompt']]) { await w.writes('t1', word, more); s._word = w.says('t1').split(' ')[0]; now.push(f(TF)); red.push(f(taken)); }
    delete s._word; ok(now.every((v) => v === null || v === undefined) && red.some((v) => v !== null && v !== undefined), `${who}: a terminal is not known, whatever its program says (RED: the turn's facts take it in)`, { now, red });
  }
  // the two that read the turn alone, and the one that asks for a chat
  const watchTurn = run({ turnOf: TF.turnOf }, `${cut('src/server/wait-watch.js', '  const inTurn = (s) => {', '\n')} return inTurn;`), watchRed = run({ turnOf: taken.turnOf }, `${cut('src/server/wait-watch.js', '  const inTurn = (s) => {', '\n')} return inTurn;`);
  s._word = 'waiting'; ok(watchTurn(s) === false && watchRed(s) === true, 'messages that waited behind a turn (wait-watch.js): a terminal is in none (RED)');
  const busy = (tf) => run({ localSessionFor: () => s, clock: w.clk, RETRY_TERMINAL_BUSY_MS: 5000, TF: tf }, `${cut('src/server/conversation-deliver.js', '  function busyOf(cid) {', '\n  const machineTurnFor')} return busyOf('x');`);
  const busyRed = run({ localSessionFor: () => ({ ...s, mode: 'chat', _turnStateSeen: true }), clock: w.clk, RETRY_TERMINAL_BUSY_MS: 5000 }, `${cut('src/server/conversation-deliver.js', '  function busyOf(cid) {', '\n  const machineTurnFor')} return busyOf('x');`);
  ok(busy(TF) === null && busyRed === false, 'a message handed over (conversation-deliver.js busyOf): a terminal is read by its recent output alone, not known here (RED: judged as a chat, it is free)');
  const index = (tf, mode) => run({ s: { ...s, mode }, cfg: { turnOf: tf.turnOf } }, `let turn = null; ${cut('src/server/local-index.js', "    if (s.mode === 'chat' && typeof cfg.turnOf === 'function')", '\n')} return turn;`); ok(index(taken, 'terminal') === null && index(taken, 'chat') !== null, 'the person\'s own command line (local-index.js): a terminal has no turn, whatever the turn\'s facts say (RED: a chat has)');
  delete s._word;
  // THE CENSUS: who names the new word at all. A file that is not here and asks for it is a new reader: say what it shows, or leave it closed
  const files = fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => 'src/' + String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.js') && !/\/i18n-/.test(f)).concat('server.js');
  const asks = (t) => /require\([^)]*\/terminal-says\.js'\)|from '[^']*\/terminal-says(?:-view)?\.js'/.test(t), WHO = ['server.js', 'src/foryou-actions.js', 'src/lib/session-card.js', 'src/lib/sidebar-tasks.js', 'src/lib/sidebar.js', 'src/lib/tab-group.js', 'src/lib/terminal-says-view.js', 'src/lib/trailing-bar.js', 'src/lib/window.js', 'src/server/terminal-says.js'];
  const who = files.filter((f) => asks(read(f))).sort(), listed = WHO.filter((f) => f !== 'src/foryou-actions.js');
  ok(same(who, listed) && asks("const says = require('./terminal-says.js').saysOf(s);") && !asks('// src/terminal-says.js'), 'the hub\'s list and the page\'s places that show a state are the only ones that ask for a terminal\'s word (CONTROL: a line that asks is seen, a comment is not)', { who, listed });
  const srv = read('server.js'), from = [...srv.matchAll(/require\('\.\/src\/server\/terminal-says\.js'\)\.(\w+)\(/g)].map((m) => m[1]).sort(); ok(same(from, ['digest', 'install', 'note', 'saysOf']), 'server.js takes it up at a start, puts it in the list, in the list\'s digest, and says that the list moved: once each', from);
}

console.log('— ⑩ THE PAGE');
{
  const V = await import('../src/lib/terminal-says-view.js'), L = await import('../src/lib/user-todos-layout.js'), zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const row = (says, o = {}) => ({ status: 'live', webuiMode: 'terminal', webuiId: 't1', ...(says ? { says } : {}), ...o }), words = (says, o, ctx) => { const v = V.shownStateOf(row(says, o), ctx); return v && [v.state, V.activityOf(v)]; };
  ok(same([words({ is: 'waiting', kind: 'permission' }), words({ is: 'waiting', kind: 'input' }), words({ is: 'waiting', kind: 'dialog' }), words({ is: 'idle' }), words({ is: 'working' }), words(null), words(null, { webuiMode: 'chat' })],
    [['waits', 'its terminal asks for a permission'], ['waits', 'its terminal needs an answer'], ['waits', 'a menu stands open in its terminal'], ['idle', 'its turn is over'], ['working', null], ['running', 'VibeSpace cannot tell whether it works or waits'], ['working', null]]), 'each state of a terminal says on its chip what is seen of it');
  const dot = (says, o = {}) => L.liveDotState({ live: true, mode: 'terminal', says, ...o }); ok(same([dot({ is: 'working' }), dot({ is: 'waiting' }), dot({ is: 'idle' }), dot(null), dot({ is: 'idle' }, { mode: 'chat', turn: 'running' }), dot({ is: 'working' }, { live: false }), dot({ is: 'working' }, { remoteState: 'gone' })], ['running', 'waiting', 'idle', 'live', 'running', 'off', 'unreachable']), 'the tray\'s dot follows the word, and says «its turns are not tracked» only where nothing is known');
  // the cards in place: the one whose word moved is painted again, no other
  const card = (id, says) => ({ _webuiId: id, _says: says }), cards = [card('t1', 'working:'), card('t2', 'idle:'), card('t3', undefined), card('c1', undefined)], painted = []; V.patchSays({ querySelectorAll: () => cards }, [row({ is: 'idle' }), row({ is: 'idle' }, { webuiId: 't2' }), row(null, { webuiId: 'c1', webuiMode: 'chat' })], (c, s) => painted.push([c._webuiId, s.says.is]));
  ok(same(painted, [['t1', 'idle']]), 'a word that moved paints its own card\'s chip and no other', painted);
  // who counts as waiting on this page: with a window or without one, and never a menu
  const app = read('src/lib/app.js'), i = app.indexOf('  getWaitingSessionKeys() {'), keys = (rows) => [...new Function(`return new (class {\n${app.slice(i, app.indexOf('\n  }\n', i) + 5)}\n})();`)().getWaitingSessionKeys.call({ sidebar: { _webuiSessions: rows }, wm: { windows: new Map() } })];
  ok(same(keys([{ id: 'a', backend: 'claude', claudeSessionId: 'A', says: { is: 'waiting', kind: 'permission' } }, { id: 'b', backend: 'claude', claudeSessionId: 'B', says: { is: 'waiting', kind: 'dialog' } }, { id: 'c', claudeSessionId: 'C', says: { is: 'idle' } }, { id: 'd', early: { fork: true }, says: { is: 'waiting', kind: 'input' } }, { id: 'e', claudeSessionId: 'E' }]), ['claude:A', 'webui:d']), 'the board counts a terminal that waits, with a window open here or without one; a menu raises nothing');
  const said = [...Object.values(T.TEXT), T.DETAIL, 'waits for you', 'Open the terminal', 'Open the terminal and answer there', 'it went on', 'its program ended', 'terminal-state::idle', 'terminal-state::running', ...['permission', 'input', 'dialog'].map((kind) => V.activityOf({ derived: true, state: 'waits', kind })), V.activityOf({ derived: true, state: 'idle' }), V.activityOf({ derived: true, state: 'running' })], missing = said.filter((k) => !zh[k] || !ja[k] || (/\{name\}/.test(k) && !(/\{name\}/.test(zh[k]) && /\{name\}/.test(ja[k]))));
  ok(missing.length === 0 && zh[T.TEXT.permission] === '{name} 在等你：终端里有一个权限要你决定', 'every new sentence has its Chinese and its Japanese', missing);
}

report();
