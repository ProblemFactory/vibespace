#!/usr/bin/env node
// A CLAUDE TERMINAL WORKS, WAITS FOR THE PERSON OR STANDS IDLE, AND ONE THAT WAITS IS TOLD (row B-1c52, unit 2). Its program writes that word in the small record it keeps of itself; the hub read
// the conversation's id there and passed the word over, so a terminal that stood at a permission read «working» in the list and nobody heard of it.
// The table, the identity of one wait and what a row shows are src/terminal-says.js (pure); the reading and the item are src/server/terminal-says.js. Here, over a computer made of words
// (scripts/lib/standing-world.mjs: a process table and a folder of records in memory, a clock moved by hand), with the real one that knows whose record it is and the real For-you store in a scratch folder:
//   ① the table: a word that is not in it is NOT KNOWN, never idle · ② what a row shows · ③ the reading: one changed file, no pass on a clock · ④ where no watch can be had · ⑤ the item: after its minute, once a
//   wait, gone when it goes on · ⑥ a key typed, a clock that is off, a time written again · ⑦ a hub that starts anew · ⑧ another conversation in the window, another Claude inside it · ⑨ WHO STAYS CLOSED: each
//   reader that acts on a turn, by its own lines, hears of a terminal what it heard before · ⑩ the page: what a card, the board's filter, a tab's strip and the tray's dot show, and what is drawn late or in place.
// Where a leg says RED, a copy of the product without that rule ran beside it and did it wrong. The page itself, drawn, is scripts/test-terminal-waits-page.mjs. Nothing is started, no record of anybody is read, no leg
// waits by the wall clock.
// Run: node scripts/test-terminal-waits.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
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
/** the lines of one of the product's own functions, out of its file; `run` = as code, with what they reach for handed in */
const cut = (file, from, to, more = '') => { const t = read(file), i = t.indexOf(from), j = t.indexOf(to, i); if (i < 0 || j < 0 || t.indexOf(from, i + 1) >= 0) throw new Error(`${file}: the lines of this reader are not there once: ${from}`); return t.slice(i, j) + more; };
const run = (args, body) => new Function(...Object.keys(args), body)(...Object.values(args));

let worlds = 0;
/** One computer, and the hubs that run on it one after another. `open` a terminal as a start leaves it · `writes` its program's record, as the program writes it, and the watch says its name */
function world({ BY = HUB, STANDING = SW, polled = false, pc = null, clk = clock(), store = null, hung = () => false } = {}) {
  pc = pc || machine(clk); const active = new Map(), log = quiet(), dir = path.join(scratch, String(++worlds)); fs.mkdirSync(dir);
  const todos = store || new TODOS.UserTodoManager({ dataDir: dir, now: clk.now, onChange: () => { } }); let pid = 1000 + worlds * 100, tell = null, watches = 0, poll = polled;
  const parts = { activeSessions: active, savePicks: (rows) => rows.length, keepStart: () => { }, tasks: null };
  const stuck = new Map(), hold = (fn) => async (fp, ...a) => { if (stuck.has(fp)) await new Promise((r) => { stuck.get(fp).push(r); }); return fn(fp, ...a); }, fsp = { ...pc.fsp, readFile: hold(pc.fsp.readFile), stat: hold(pc.fsp.stat) };   // (a file that does not answer, until it is let go)
  const standing = STANDING.create({ activeSessions: active, buffersDir: HOME, ops: OPS.forDeps(parts), patchMeta: () => { }, broadcast: () => { }, cut: () => { }, notice: () => { }, moves: () => true, kept: () => false,
    sessionsDir: `${HOME}/sessions`, projectsDir: `${HOME}/projects`, procDir: `${HOME}/proc`, fsp, hung, sidecar: async (id) => ({ pid: active.get(id)?.wrapper }), isClaude: pc.isClaude, now: clk.now, later: clk.later, drop: clk.drop, log });
  const one = BY.create({ activeSessions: active, standing: () => standing, getUserTodos: () => todos, sessionKeyOf: (s, id) => (s.claudeSessionId ? `claude:${s.claudeSessionId}` : `webui:${id}`), sessionsDir: `${HOME}/sessions`,
    watch: (d, o, cb) => { watches++; tell = cb; return { polled: poll, close() { } }; }, now: clk.now, later: clk.later, drop: clk.drop, log });
  const open = (id, { mode = 'terminal', backend = 'claude', host = null, name = 'Harbour', wrapper = ++pid, program = ++pid, more = {} } = {}) => {
    if (!pc.files.has(pc.proc(program))) { pc.put(wrapper, 1); pc.put(program, wrapper); }
    const shows = cid(id), s = { backend, mode, host, sockName: 'cw-' + id, name, createdAt: clk.now(), claudeSessionId: shows, backendSessionId: shows, wrapper, program, ...more }; active.set(id, s); return s;
  };
  /** `status`, `waitingFor`: the program's words; `at`: when it wrote them; `silent`: nobody says that the file changed */
  const writes = async (id, status, waitingFor, { at = clk.now(), silent = false, pid: by = null, start = null, more = {} } = {}) => {
    const s = active.get(id), p = by || s.program, r = { pid: p, sessionId: s ? s.claudeSessionId : cid('x'), procStart: start || `${p}00`, startedAt: clk.now(), version: '9.9.1', kind: 'interactive', status, updatedAt: at, statusUpdatedAt: at, waitingFor, ...more };
    pc.lock(p, r.sessionId); pc.write(pc.lockFile(p), J(r)); if (!silent && tell) tell('change', `${p}.json`); await settle(HUB.SETTLE_MS + 1);
  };
  const settle = async (ms = 0) => { await clk.pass(ms); if (!stuck.size) await one.settled(); await turn(); };
  const start = async () => { one.note(); await settle(HUB.NOTE_MS + 1); };
  const items = () => todos.itemsWithKeyPrefix(T.KEY).map((i) => `${i.status}${i.status === 'open' ? '' : `:${i.resolvedBy}`}`), open1 = () => todos.itemsWithKeyPrefix(T.KEY).filter((i) => i.status === 'open');
  const looked = () => pc.reads.filter((f) => /\/sessions\/\d+\.json$/.test(f)).length, passes = () => pc.reads.filter((f) => f === `${HOME}/sessions/`).length;
  const asks = () => [...stuck.values()].reduce((n, l) => n + l.length, 0), sticks = (fp) => { stuck.set(fp, []); return () => { const l = stuck.get(fp); stuck.delete(fp); for (const r of l) r(); }; };
  return { clk, pc, active, todos, one, log, open, writes, settle, start, items, open1, looked, passes, sticks, asks, watched: (v) => { poll = !v; }, says: (id) => { const v = one.saysOf(active.get(id)); return v ? (v.kind ? `${v.is} ${v.kind}` : v.is) : null; }, tell: (...a) => tell(...a), watches: () => watches, standing };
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
  ok(same([row({ live: false, says: wait }), row({ live: false, declared: 'working' }), row({ live: false, declared: 'done' }), row({ blinks: true })], [null, null, 'done', 'needs-input']), 'a row that runs no more shows no word of its program');
  const blinks = ['idle', 'working'].map((is) => row({ blinks: true, says: { is, kind: null } })); ok(same(blinks, ['needs-input', 'working']) && row({ blinks: true, says: wait }) === 'waits' && T.blinkHolds({ is: 'idle' }) && !T.blinkHolds({ is: 'working' }), 'its turn is over and its window blinks, for nobody has looked yet: it needs the person, as a chat does, and is idle once they have; a blink that is still on while its program works again counts no more', blinks);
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
  const every = hubWith('if (!door || door.polled) {', '{', 'every-record'), r = world({ BY: every }); r.open('t1'); await r.writes('t1', 'busy', undefined, { silent: true }); await r.start(); const was = r.looked(); await r.settle(10 * MIN);
  ok(w.looked() === still && r.looked() - was > 20, 'ten minutes in which no program writes, with the list told anew thirty times: no record is read (RED: a clock that reads them all)', { read: w.looked() - still, red: r.looked() - was });
  // the digest moves with the word, and holds nothing else
  const d0 = w.one.digest(); await w.writes('t2', 'waiting', 'input needed'); const d1 = w.one.digest(); w.active.delete('t2');
  ok(d0 === 't1:working:,t2:working:,' && d1 === 't1:working:,t2:waiting:input,' && w.one.digest() === 't1:working:,', 'the list\'s digest carries each word once, and none of a window that is gone', { d0, d1 });
  // half a file: what stood stands; the whole one comes with its own change, and without it at the next look
  await w.writes('t1', 'waiting', 'permission prompt'); w.pc.tear(a.program); w.tell('change', `${a.program}.json`); await w.settle(100); const torn = w.says('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.settle(HUB.TORN_MS[0]);
  ok(torn === null && w.says('t1') === 'working', 'half a file: not known, and it is read again by itself', { torn, then: w.says('t1') });
  // a terminal whose program is still starting at the first look
  const late = w.open('t3'); await w.start(); const none = w.says('t3'); await w.writes('t3', 'idle', undefined, { silent: true }); await w.settle(HUB.LATER_MS[0]); ok(none === null && w.says('t3') === 'idle' && !!late, 'a terminal that had no record at its first look is looked at once more');
}
{
  // NOT READ IS NO END: half a file, a record that is gone while its program lives, a storage that does not answer
  const unread = (spoil) => async (by) => {
    const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); const stood = w.open1().length;
    spoil(w, s); w.tell('change', `${s.program}.json`); await w.settle(100); const at = [w.says('t1'), w.open1().length]; await w.settle(5 * MIN); const long = w.open1().length;
    await w.writes('t1', 'busy', undefined, { silent: true }); await w.settle(MIN); return [stood, ...at, long, w.says('t1'), w.open1().length];
  };
  const half = unread((w, s) => w.pc.tear(s.program)), gone = unread((w, s) => { w.pc.files.delete(w.pc.lockFile(s.program)); }), right = [1, null, 1, 1, 'working', 0], asks = '(prog && (!rec || rec.unreadable))';
  const a = await half(HUB), b = await gone(HUB), ra = await half(hubWith(asks, 'false', 'half-ends')), rb = await gone(hubWith(asks, '(prog && rec && rec.unreadable)', 'gone-ends')), rc = await half(hubWith('timer(() => again(id, s), TORN_MS[Math.min(k.torn, TORN_MS.length - 1)])', 'k.torn < 3 ? timer(() => again(id, s), TORN_MS[k.torn]) : null', 'gives-up'));
  ok(same(a, right) && same(b, right) && ra[2] === 0 && rb[2] === 0, 'half a file, or a record that is gone while its program lives: not known, and what stands stands (RED: either ends the wait)', { a, b, ra, rb });
  ok(rc[4] === null && rc[5] === 1, '…and it is read again for as long as it cannot be read (RED: given up after three times, it is not known for good, and its item stays)', rc);
  // one record that never answers: the others go on, and it is back once it does
  const stuck = async (by) => { const w = world({ BY: by }), s = w.open('t1'); w.open('t2'); await w.writes('t1', 'idle', undefined, { silent: true }); await w.writes('t2', 'idle', undefined, { silent: true }); await w.start(); const was = [w.says('t1'), w.says('t2')], free = w.sticks(w.pc.lockFile(s.program)); w.tell('change', `${s.program}.json`); await w.settle(100); await w.writes('t2', 'busy'); await w.settle(HUB.READ_MS + 1000); const mid = [w.says('t1'), w.says('t2')]; free(); await w.settle(2 * MIN); return [...was, ...mid, w.says('t1'), w.says('t2')]; };
  const s1 = await stuck(HUB), s2 = await stuck(hubWith('const t = timer(() => { hangs.add(who); resolve(undefined); }, READ_MS)', 'const t = null', 'unbounded')); ok(same(s1, ['idle', 'idle', null, 'working', 'idle', 'working']) && s2[3] === 'idle', 'a record that never answers holds no other terminal up, and is read once it does answer (RED: without a bound)', { now: s1, red: s2 });
  // …nor the look for the programs of others; and with three such questions out nobody asks another
  const beside = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'idle', undefined, { silent: true }); await w.start(); const free = w.sticks(w.pc.lockFile(s.program)); w.tell('change', `${s.program}.json`); await w.settle(HUB.READ_MS + 1000); w.open('t2'); await w.writes('t2', 'busy', undefined, { silent: true }); await w.start(); await w.settle(1000); const says = w.says('t2'); free(); return says; };
  const h1 = await beside(HUB), h2 = await beside(hubWith('if (hangs.has(who) || hangs.size >= HUNG_MAX) return undefined;', "if (hangs.has(who) || hangs.size >= (who === 'programs' ? 1 : HUNG_MAX)) return undefined;", 'one-stops-all')); ok(h1 === 'working' && h2 === null, 'one record that never answers does not keep a new terminal from being found (RED)', { now: h1, red: h2 });
  const dead = async (by) => { const w = world({ BY: by }), ids = ['t1', 't2', 't3', 't4', 't5'], all = ids.map((id) => w.open(id)); for (const id of ids) await w.writes(id, 'idle', undefined, { silent: true }); await w.start(); const free = all.map((s) => w.sticks(w.pc.lockFile(s.program))); for (const s of all) w.tell('change', `${s.program}.json`); await w.settle(5 * MIN); const out = w.asks(); for (const f of free) f(); await w.settle(MIN + 1000); return [out, ids.every((id) => w.says(id) === 'idle')]; };
  const d1 = await dead(HUB), d2 = await dead(hubWith(' || hangs.size >= HUNG_MAX) return undefined;', ') return undefined;', 'no-limit')); ok(same(d1, [3, true]) && d2[0] === 5, 'a storage that answers nobody holds three questions and no more, and each terminal is known again within a minute of its answer (RED: one for each terminal)', { now: d1, red: d2 });
  // the folder cannot be read for a long while after a start: the look goes on until it can
  const blind = async (by) => { const clk = clock(), pc = machine(clk), names = pc.fsp.readdir; let no = true; pc.fsp.readdir = async (d) => { if (no) throw Object.assign(new Error('no answer'), { code: 'EIO' }); return names(d); }; const w = world({ BY: by, clk, pc }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(30 * MIN); const then = w.says('t1'); no = false; await w.settle(HUB.LATER_MS[2] + 1000); return [then, w.says('t1'), w.items().join()]; };
  const e1 = await blind(HUB), e2 = await blind(hubWith('if (!none.length || (unsure && nth >= LATER_MS.length)) return;', 'if (!none.length || nth >= LATER_MS.length) return;', 'four-looks')); ok(same(e1, [null, 'waiting permission', 'open']) && e2[1] === null, 'a storage that gave no answer for half an hour after a start: the look goes on, and the terminal is known once it does (RED: given up after four looks)', { now: e1, red: e2 });
  // many terminals of which no program is known: one pass over the folder for all of them
  const five = async (by) => { const w = world({ BY: by }); for (let i = 0; i < 5; i++) w.open('t' + i); await w.start(); const first = w.passes(); await w.settle(10 * MIN); return [first, w.passes()]; };
  const p1 = await five(HUB), p2 = await five(hubWith("if (found.has(id)) await read(id, s); else {", 'await read(id, s); if (!found.has(id)) {', 'one-by-one')); ok(same(p1, [1, 2]) && p2[0] >= 6, 'five terminals of which no program is known: one pass over the folder for all, one more ten seconds on, and none after (RED: one for each)', { now: p1, red: p2 });
  // its first record is half written as the watch names it
  const birth = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.start(); await w.settle(MIN); w.pc.tear(s.program); w.tell('change', `${s.program}.json`); await w.settle(100); await w.writes('t1', 'idle', undefined, { silent: true }); await w.settle(1000); return w.says('t1'); };
  const b1 = await birth(HUB), b2 = await birth(hubWith('if (!s || (prog !== undefined && (!prog || prog.pid !== pid))) {', 'if (prog === undefined) return;\n      if (!s || !prog || prog.pid !== pid) {', 'dropped')); ok(b1 === 'idle' && b2 === null, 'a program\'s first record, half written as it is named, is read again (RED: dropped, the terminal is not known until its next word)', { now: b1, red: b2 });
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
  const asked = w.watches(); await w.settle(4 * MIN); ok(w.watches() - asked === 4, 'the watch is asked for again once a minute, not at every look', w.watches() - asked);
  const back = async (by) => { const w = world({ BY: by, polled: true }); w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.start(); w.watched(true); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.settle(HUB.SLOW_MS); const says = w.says('t1'), n = w.looked(); await w.settle(10 * 1000); return [says, w.looked() - n]; };
  const now = await back(HUB), red = await back(hubWith('if (nth) arm(true); inTurn(() => eachRecord(nth));', 'if (nth) arm(true); if (door && door.polled) inTurn(() => eachRecord(nth));', 'in-between')); ok(same(now, ['waiting permission', 0]) && red[0] === 'working', 'a watch that can be had again: what was written in between is read once, and no record after that (RED: nobody tells it)', { now, red });
  const g = world(); g.open('t1'); await g.writes('t1', 'busy', undefined, { silent: true }); await g.start(); await g.writes('t1', 'idle', undefined, { silent: true }); g.tell('rename', 'sessions'); await g.settle(HUB.SETTLE_MS + 1); ok(g.watches() === 2 && g.says('t1') === 'idle', 'the folder itself came anew: it is watched anew, and each terminal\'s record is read once', { watches: g.watches(), says: g.says('t1') });
}

{
  // the folder came anew at the moment when its storage hangs: no watch stands, and that is known
  const both = async (by) => { let hangs = false; const w = world({ BY: by, hung: () => hangs }); w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.start(); hangs = true; w.tell('rename', 'sessions'); await w.settle(1000); hangs = false; await w.settle(HUB.SLOW_MS + 1000); return [w.watches(), w.says('t1')]; };
  const now = await both(HUB), red = await both(hubWith('    door = null; if (standing().recordsHang()) return;', '    if (standing().recordsHang()) return;', 'dead-door')); ok(same(now, [2, 'working']) && red[0] === 1, 'the folder came anew while its storage hung: the watch is asked for again at the next slow look (RED: the dead one is taken for one that stands)', { now, red });
  const uses = [...new Set([...read(HALF).matchAll(/standing\(\)\.(\w+)\(/g)].map((m) => m[1]))], st = world().standing; ok(uses.length >= 5 && uses.every((k) => typeof SW.NONE[k] === 'function' && typeof st[k] === 'function'), 'each question it asks of the one that knows whose record it is has an answer before that one stands, too', uses);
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
  // opened again after its end (the undo of «all seen»): it goes at the next word of the list, or of the terminal
  const undo = async (by, how) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN + 1000); const id = w.open1()[0].id; w.todos.setStatus(id, 'done'); await w.writes('t1', 'busy'); w.todos.setStatus(id, 'open'); const back = w.open1().length; if (how === 'list') await w.start(); else await w.writes('t1', 'idle'); return [back, w.items().join()]; };
  const u1 = [await undo(HUB, 'list'), await undo(HUB, 'word')], u2 = [await undo(hubWith(': k && k.met && !k.torn && !k.wait)', ': false)', 'not-by-the-list'), 'list'), await undo(hubWith('k.met = true; k.readAt = t; takeBack(open.filter((it) => it !== mine), why);', 'if (!k.met) takeBack(open.filter((it) => it !== mine), why); k.met = true; k.readAt = t;', 'first-reading-alone'), 'word')];
  ok(same(u1, [[1, 'done:went-on'], [1, 'done:went-on']]) && u2.every((r) => r[1] === 'open'), 'an item that a person opened again though its terminal went on long ago does not stay (RED, both)', { now: u1, red: u2 });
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
  // a change that nobody told; an item that cannot be filed
  const lost = async (by) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(5 * MIN); const was = w.items(); await w.writes('t1', 'busy', undefined, { silent: true }); await w.settle(MIN); return [...was, ...w.items()]; };
  const l1 = await lost(HUB), l2 = await lost(hubWith('if (wait.told) { look(k.readAt + waitMs); return; }', 'if (wait.told) return;', 'told-and-left')); ok(same(l1, ['open', 'done:went-on']) && same(l2, ['open', 'open']), 'a terminal whose item stands is read once a minute: an end that nobody told takes it back (RED: it stays)', { now: l1, red: l2 });
  const fails = async (by) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); let tries = 0; const add = w.todos.add; w.todos.add = () => { tries++; throw Object.assign(new Error('no'), { code: 'EIO' }); }; await w.start(); await w.settle(MIN); const one = tries; for (let i = 0; i < 10; i++) { w.one.note(); await w.settle(3000); } const then = tries; w.todos.add = add; await w.settle(MIN); return [one, then, w.items().join(), w.log.lines.filter((x) => x.includes('was not filed')).length]; };
  const f1 = await fails(HUB), f2 = await fails(hubWith('Math.max(T.dueAt(wait, typed, waitMs), wait.next || 0)', 'T.dueAt(wait, typed, waitMs)', 'at-every-word')); ok(same(f1, [1, 1, 'open', 1]) && f2[1] > 5, 'an item that could not be filed is tried again a minute later, said once, not at each word of the list (RED)', { now: f1, red: f2 });
  ok(no === 0 && asked === 1 && same(told1, ['open']) && same(stands, ['open']) && same(h.items(), ['done:went-on']), 'a tray that cannot be read: the wait is told once it can, and one that ended meanwhile is taken back then', { no, asked, told1, stands, then: h.items() });
}

console.log('— ⑥ A KEY TYPED, A CLOCK THAT IS OFF, A TIME WRITTEN AGAIN');
{
  const typed = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(50 * 1000); s._userInputAt = w.clk.now(); await w.settle(50 * 1000); const mid = w.items().length; await w.settle(15 * 1000); return [mid, w.items().length]; };
  const now = await typed(HUB), red = await typed(hubOver('Math.max(wait.from, Number(typedAt) || 0) + ms', 'wait.from + ms', 'key-unheard')); ok(same(now, [0, 1]) && same(red, [1, 1]), 'a key typed into that very terminal begins its minute anew (RED: unheard)', { now, red });
  const off = async (ahead, by = HUB) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true, at: w.clk.now() + ahead }); await w.start(); const once = w.items().length; await w.settle(MIN); return [once, w.items().length]; };
  const fwd = await off(3600 * 1000), back = await off(-3600 * 1000), never = await off(3600 * 1000, hubOver('Math.min(at || now, now)', '(at || now)', 'ahead')); ok(same(fwd, [0, 1]) && same(back, [1, 1]) && same(never, [0, 0]), 'a time that lies ahead of the clock counts from now: neither at once nor never; one long past is told at once (RED: ahead, never)', { fwd, back, never });
  // the same wait, its time written again without a change of the word
  const again = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); await w.writes('t1', 'waiting', 'permission prompt'); await w.settle(2 * MIN); const n = w.items(); s._userInputAt = w.clk.now(); await w.settle(1000); await w.writes('t1', 'waiting', 'permission prompt'); return [n.length, w.items().length, w.open1().length]; };
  const kept = await again(HUB), twice = await again(hubOver(' || !(typedAt > was.last)', '', 'every-time')); ok(same(kept, [1, 1, 0]) && twice[0] === 2, 'its time written again is the same wait still, one item; after a key it is the next question: the first item goes (RED: told twice for one wait)', { kept, twice });
  const later = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); await w.writes('t1', 'waiting', 'permission prompt'); await w.settle(MIN); s._userInputAt = w.clk.now(); await w.settle(1000); w.tell('change', `${s.program}.json`); await w.settle(3 * MIN); return w.items(); };
  const l1 = await later(HUB), l2 = await later(hubOver('return !at || at === was.at ? kept : { ...kept, at, last };', 'return kept;', 'first-time-alone')); ok(same(l1, ['open']) && l2.length === 2, '…and a key that comes after that second time, with nothing written behind it, begins no other question (RED: told twice)', { now: l1, red: l2 });
  // the same time under another word: another wait, with words of its own; a menu tells nobody
  const word = async (by, to) => { const w = world({ BY: by }); w.open('t1'); const at = w.clk.now(); await w.writes('t1', 'waiting', 'permission prompt', { silent: true, at }); await w.start(); await w.settle(MIN + 1000); await w.writes('t1', 'waiting', to, { at }); await w.settle(MIN + 1000); return [w.items().join(), w.open1().map((i) => /needs an answer/.test(i.text)).join()]; };
  const k1 = [await word(HUB, 'input needed'), await word(HUB, 'dialog open')], k2 = await word(hubOver('${KEY}${id}:${wait.key}:${wait.kind}`;', '${KEY}${id}:${wait.key}`;', 'by-time-alone'), 'input needed'); ok(k1[0][0].split(',').length === 2 && k1[0][1] === 'true' && same(k1[1], ['done:went-on', '']) && k2[1] === 'false', 'the word changed and its time did not: the first item goes, and a question comes with its own words (RED: it still says «a permission»)', { now: k1, red: k2 });
  // this computer's clock is set back by an hour, half a minute into a wait: before a key, or after one
  const set = async (by, key) => { const base = clock(), off = { v: 0 }, w = world({ BY: by, clk: { ...base, now: () => base.now() + off.v } }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(20 * 1000); if (key) s._userInputAt = w.clk.now(); await w.settle(10 * 1000); off.v = -3600 * 1000; w.one.note(); await w.settle(3 * MIN); return w.items().length; };
  const c1 = [await set(HUB, false), await set(HUB, true)], c2 = [await set(hubOver('was.from > now || was.last > now ? {', 'false ? {', 'from-ahead'), false), await set(hubWith('typed = key > t ? 0 : key;', 'typed = key;', 'key-ahead'), true)]; ok(same(c1, [1, 1]) && same(c2, [0, 0]), 'this computer\'s clock is set back while a terminal waits: it is told all the same, once (RED: not before the clock is there again)', { now: c1, red: c2 });
  const bare = async (by) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true, more: { statusUpdatedAt: undefined } }); await w.start(); await w.settle(5 * MIN); return [w.says('t1'), w.items().length]; };
  const b1 = await bare(HUB), b2 = await bare(hubOver('return at ? { key: at, from: last,', 'return last ? { key: at || last, from: last,', 'since-now')); ok(same(b1, ['waiting permission', 0]) && b2[1] > 0, 'a wait whose record does not say since when: the list says it, and no item is filed on it (RED: counted from the hub\'s own look)', { now: b1, red: b2 });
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
  const anew = (word) => async (by) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(2 * MIN); const n = next(w, by); await n.writes('t1', 'waiting', word, { silent: true }); await n.start(); await n.settle(5 * MIN); await n.writes('t1', 'busy'); return n.items(); };
  const a1 = await anew('permission prompt')(HUB), a2 = await anew('permission prompt')(hubWith('if (wait && !mine && !k.met) {', 'if (false) {', 'not-taken')), a3 = await anew('input needed')(HUB);
  ok(same(a1, ['done:went-on']) && a2.length === 2 && a3.length === 2, 'its time written again while no hub ran: the item of before is this wait\'s, one in all (RED: a second one); a wait for another kind of thing is another one', { now: a1, red: a2, other: a3 });
  // …told of the conversation that the window ran then: it is not this one's
  const other = async (by) => { const w = world({ BY: by }); w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(2 * MIN); const n = next(w, by), s = n.active.get('t1'); s.claudeSessionId = s.backendSessionId = cid('next'); await n.writes('t1', 'waiting', 'permission prompt', { silent: true }); await n.start(); await n.settle(5 * MIN); return n.items().sort(); };
  const o1 = await other(HUB), o2 = await other(hubWith(' && (!it.action.cid || it.action.cid === W.heldIdOf(s))', '', 'any-conversation')); ok(same(o1, ['done:went-on', 'open']) && same(o2, ['done:went-on']), 'another conversation runs in the window by then, and waits: the item of the one before goes, and this one is told (RED: taken for told, nobody hears of it)', { now: o1, red: o2 });
  // a program that ended while no hub ran, beside an old terminal that never said its wrapper's number: that one is looked for a few times more, and holds nobody else's item
  const beside = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(2 * MIN); const n = next(w, by), old = n.open('t9'); old.wrapper = 0; old.createdAt = n.clk.now() - 60 * MIN; n.pc.gone(s.program); const was = n.passes(); await n.start(); const soon = n.items().join(); await n.settle(10 * MIN); const mid = n.passes() - was; await n.settle(60 * MIN); return [soon, mid, n.passes() - was]; };
  const b1 = await beside(HUB), b2 = await beside(hubWith('if (unsure && !unsure.has(id) && !of(s).wait)', 'if (unsure && !unsure.size && !of(s).wait)', 'all-or-none')), b3 = await beside(hubWith('if (!none.length || (unsure && nth >= LATER_MS.length)) return;', 'if (!none.length) return;', 'for-ever'));
  ok(same(b1, ['done:ended', 4, 4]) && b2[0] === 'open' && b3[2] > 10, 'a program that ended while no hub ran: its item goes, also beside an old terminal that nobody can judge; that one is looked for three times more and no longer (RED: the item stays; a look without end)', { now: b1, red: [b2, b3] });
  const e = world(); e.open('t1'); await e.writes('t1', 'waiting', 'permission prompt', { silent: true }); await e.start(); await e.settle(MIN); const x = next(e); x.active.delete('t1'); await x.start(); const soon = x.items(); await x.settle(HUB.START_MS + 1000); ok(same(soon, ['open']) && same(x.items(), ['done:ended']), 'a window that did not come back: its item waits a while for it, then goes', { soon, then: x.items() });
}

console.log('— ⑧ ANOTHER CONVERSATION IN THE WINDOW, ANOTHER CLAUDE INSIDE IT');
{
  const clears = async (by) => { const w = world({ BY: by }), s = w.open('t1'); await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); await w.settle(MIN); const stood = w.open1().length; s.claudeSessionId = s.backendSessionId = cid('next'); await w.start(); await w.settle(5 * MIN); return [stood, w.open1().length, w.items().length]; };
  const now = await clears(HUB), red = await clears(hubWith('if (wait.told && !wait.over && wait.cid && wait.cid !== cid)', 'if (false)', 'along')); ok(same(now, [1, 0, 1]) && red[1] === 1, 'the window goes on with another conversation while it waits (a /clear): the item goes, and is not told again under the next name (RED: it stays under the one that was left)', { now, red });
  const w = world(), s = w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); await w.start();
  const inner = s.program + 30; w.pc.put(inner, s.program); await w.writes('t1', 'waiting', 'permission prompt', { pid: inner }); await w.settle(5 * MIN); ok(w.says('t1') === 'working' && w.items().length === 0, 'a Claude that somebody runs inside the terminal\'s own says nothing of the terminal', { says: w.says('t1'), items: w.items() });
  // its program runs a conversation that is not the window's own: while that is found out nothing is filed and nothing goes; once it stands so, the window is told of under its own name
  const nobody = async (by, early) => {
    const w = world({ BY: by }), s = w.open('t1'), was = s.claudeSessionId; await w.writes('t1', 'waiting', 'permission prompt', { silent: true }); await w.start(); if (early) await w.settle(MIN);
    s._nobody = { was, named: cid('b'), why: null, left: false, since: w.clk.now() }; s.claudeSessionId = s.backendSessionId = null; await w.start(); await w.settle(3 * MIN); const checking = w.items().join();
    if (early) { s._nobody = null; s.claudeSessionId = s.backendSessionId = was; } else Object.assign(s._nobody, { why: 'older', left: true }); await w.start(); await w.settle(MIN); const l = w.todos.itemsWithKeyPrefix(T.KEY); return [checking, w.items().join(), l.map((i) => i.sessionKey === `claude:${was}` ? 'its own' : i.sessionKey).join()];
  };
  const n1 = await nobody(HUB, false), n2 = await nobody(HUB, true), n3 = await nobody(hubWith("if (W.standsAt(s) === 'checking') { look(k.readAt + waitMs); return; }", '', 'told-meanwhile'), true), n4 = await nobody(hubWith('if (wait.over || !T.tells(wait)) return;', 'if (W.nobodyOf(s) || wait.over || !T.tells(wait)) return;', 'nobody-never'), false);
  ok(same(n1, ['', 'open', 'webui:t1']) && same(n2, ['open', 'open', 'its own']) && n3[0] === 'done:went-on' && n4[1] === '', 'a window whose program went on with a conversation that is not its own: nothing is filed or taken back while that is asked, and then it is told of under the window\'s name (RED: its item goes for a moment\'s doubt; it is never told)', { n1, n2, n3, n4 });
  const other = 9001; w.pc.put(other, 1); const was = w.pc.reads.length; await w.writes('t1', 'busy', undefined, { pid: other }); const first = w.pc.reads.length - was; for (let i = 0; i < 20; i++) await w.writes('t1', 'busy', undefined, { pid: other }); const then = w.pc.reads.length - was - first; ok(first > 0 && then === 0, 'a program of no terminal (a chat writes there too) is asked about once, not at each of its writes', { first, then });
  // …also beside a terminal that never said its wrapper's number
  const old = async (STANDING) => { const w = world({ STANDING }); w.open('t1'); await w.writes('t1', 'busy', undefined, { silent: true }); const s = w.open('t9'); s.wrapper = 0; s.createdAt = w.clk.now() - 60 * MIN; await w.start(); w.pc.put(other, 1); await w.writes('t1', 'busy', undefined, { pid: other }); const asked = () => w.pc.reads.filter((f) => f === w.pc.proc(other)).length, n = asked(); for (let i = 0; i < 5; i++) { await w.settle(8000); await w.writes('t1', 'busy', undefined, { pid: other }); } return asked() - n; };
  const o1 = await old(SW), o2 = await old(MC.load('src/server/window-standing.js', anchored(read('src/server/window-standing.js'), 'else if (!(now() - (Number(s.createdAt) || 0) > LOOK_MS)) whole = false; }\n    let up =', 'else whole = false; }\n    let up =', 'old-ones'), 'old-ones')); ok(o1 === 0 && o2 > 0, 'one old terminal that never said its wrapper\'s number does not have every stranger asked about again (RED)', { now: o1, red: o2 });
}

console.log('— ⑨ WHO STAYS CLOSED');
{
  // the world of the leg: a terminal whose program says each of the three words, seen by the lines of each reader that acts on a turn, with the hub's own facts of a turn and with a copy that takes a terminal in
  const w = world(), s = w.open('t1', { more: { _browserKey: 'bk1' } }); await w.start(); const TFF = 'src/server/turn-facts.js', TF = require('../src/server/turn-facts.js');
  const TAKEN = MC.write(TFF, anchored(anchored(read(TFF), "return !!s && s.mode === 'chat';", 'return !!s;', 'known'), "  if (!s) return 'idle';\n", "  if (!s) return 'idle';\n  if (s.mode === 'terminal' && s._word) return { working: 'running', waiting: 'waiting', idle: 'idle' }[s._word];\n", 'of'), 'takes-terminals'), taken = require(TAKEN), DAYF = 'src/server/loop-day-report.js', DAY = require('../src/server/loop-day-report.js'), DAY_RED = MC.load(DAYF, anchored(read(DAYF), "function turnsOf(entries, t, times = new Map()) {\n  const TF = require('./turn-facts.js');", `function turnsOf(entries, t, times = new Map()) {\n  const TF = require(${J(TAKEN)});`, 'day'), 'day');
  const only = (tf) => (f) => { if (!/turn-facts\.js$/.test(f)) throw new Error(`another file: ${f}`); return tf; };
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
  const busyText = cut('src/server/conversation-deliver.js', '  function busyOf(cid) {', '\n  const machineTurnFor'), busy = (text) => run({ localSessionFor: () => s, clock: w.clk, RETRY_TERMINAL_BUSY_MS: 5000 }, `${text} return busyOf('x');`);
  ok(busy(busyText) === null && busy(anchored(busyText, '    const at = Number(s._lastPtyDataAt) || 0;', "    if (s._word) return s._word === 'working';\n    const at = Number(s._lastPtyDataAt) || 0;", 'busy')) === false, 'a message handed over (conversation-deliver.js busyOf): a terminal is read by its recent output alone, not known here (RED: by its word, one that waits for the person is free)');
  const index = (tf, mode) => run({ s: { ...s, mode }, cfg: { turnOf: tf.turnOf } }, `let turn = null; ${cut('src/server/local-index.js', "    if (s.mode === 'chat' && typeof cfg.turnOf === 'function')", '\n')} return turn;`); ok(index(taken, 'terminal') === null && index(taken, 'chat') !== null, 'the person\'s own command line (local-index.js): a terminal has no turn, whatever the turn\'s facts say (CONTROL: a chat has one)');
  delete s._word;
  // THE CENSUS: who names the new word at all. A file that is not here and asks for it is a new reader: say what it shows, or leave it closed
  const files = trackedFiles(REPO, 'src', 'server.js', 'data/bin').filter((f) => (f.endsWith('.js') || f.startsWith('data/bin/')) && !/\/i18n-/.test(f));
  const bare = (t) => t.replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, ''), asks = (t) => /require\([^)]*\/terminal-says\.js'\)|from '[^']*\/terminal-says(?:-view)?\.js'/.test(t) || /\bsays\??\.(?:is|kind)\b/.test(bare(t));   // (who takes the file up, and who reads the word off a row of the list)
  const listed = ['server.js', 'src/lib/app.js', 'src/lib/session-card.js', 'src/lib/session-props.js', 'src/lib/sidebar-state.js', 'src/lib/sidebar-tasks.js', 'src/lib/sidebar.js', 'src/lib/tab-group.js', 'src/lib/terminal-says-view.js', 'src/lib/trailing-bar.js', 'src/lib/user-todos-layout.js', 'src/lib/window.js', 'src/server/terminal-says.js', 'src/terminal-says.js'];
  const who = files.filter((f) => asks(read(f))).sort();
  ok(same(who, listed) && asks("const says = require('./terminal-says.js').saysOf(s);") && asks("  if (row.says?.is === 'idle') wake(row);") && !asks('// src/terminal-says.js, says.is'), 'the hub\'s list and the page\'s places that show a state are the only ones that ask for a terminal\'s word (CONTROL: a line that takes it up and one that reads it off a row are seen, a comment is not)', { who, listed });
  // what an agent is told of a conversation's open questions: this item is VibeSpace's own reminder, and none of them
  const held = { userTodos: { forSession: () => [{ id: 'q', by: 'agent', kind: 'question' }, { id: 'w', by: 'agent', kind: 'action', action: { type: T.ACTION } }], isHeldUnread: () => false }, onScreen: require('../src/foryou-actions.js').onScreen }, listOf = (text) => run(held, `return ({ ${text} }).asksOf('k').map((i) => i.id).join();`);
  const two = [['src/server/conversation-facts.js', '    asksOf: (key) => {'], ['src/server/mounts-plugins-wiring.js', '    asksOf: (key) => {']].map(([f, a]) => cut(f, a, '\n')), cutOut = ' && !onScreen(i)';
  ok(two.every((x) => listOf(x) === 'q' && listOf(anchored(x, cutOut, '', 'asks')) === 'q,w'), 'neither the facts of a conversation nor its archiving counts the reminder among the questions its agent asked (RED: both do)', two.map(listOf));
  const srv = read('server.js'), from = [...srv.matchAll(/require\('\.\/src\/server\/terminal-says\.js'\)\.(\w+)\(/g)].map((m) => m[1]).sort(); ok(same(from, ['digest', 'install', 'note', 'saysOf']), 'server.js takes it up at a start, puts it in the list, in the list\'s digest, and says that the list moved: once each', from);
}

console.log('— ⑩ THE PAGE');
{
  const V = await import('../src/lib/terminal-says-view.js'), L = await import('../src/lib/user-todos-layout.js'), zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const row = (says, o = {}) => ({ status: 'live', webuiMode: 'terminal', webuiId: 't1', ...(says ? { says } : {}), ...o }), words = (says, o, ctx) => { const v = V.shownStateOf(row(says, o), ctx); return v && [v.state, V.activityOf(v)]; };
  ok(same([words({ is: 'waiting', kind: 'permission' }), words({ is: 'waiting', kind: 'input' }), words({ is: 'waiting', kind: 'dialog' }), words({ is: 'idle' }), words({ is: 'working' }), words(null), words(null, { webuiMode: 'chat' })],
    [['waits', 'its terminal asks for a permission'], ['waits', 'its terminal needs an answer'], ['waits', 'a menu stands open in its terminal'], ['idle', 'its turn is over'], ['working', null], ['running', 'VibeSpace cannot tell whether it works or waits'], ['working', null]]), 'each state of a terminal says on its chip what is seen of it');
  const dot = (says, o = {}) => L.liveDotState({ live: true, mode: 'terminal', says, ...o }); ok(same([dot({ is: 'working' }), dot({ is: 'waiting' }), dot({ is: 'idle' }), dot(null), dot({ is: 'idle' }, { mode: 'chat', turn: 'running' }), dot({ is: 'working' }, { live: false }), dot({ is: 'working' }, { remoteState: 'gone' })], ['running', 'waiting', 'idle', 'live', 'running', 'off', 'unreachable']), 'the tray\'s dot follows the word, and says «its turns are not tracked» only where nothing is known');
  // Properties, the title bar and the list's own render: which facts of a row draw it anew
  const gate = run({}, `return ({ ${cut('src/lib/sidebar.js', '  says: { digest: (v) =>', '\n')} }).says.digest;`); ok(same([gate({ is: 'working' }), gate({ is: 'idle' }), gate(null), gate({ is: 'waiting', kind: 'permission' })], ['', '', '', 'waits permission']), 'the list is drawn anew as a wait begins or ends, never for a turn');
  // the cards in place: the one whose word moved is painted again, no other
  const card = (id, says) => ({ _webuiId: id, _says: says }), cards = [card('t1', 'working:'), card('t2', 'idle:'), card('t3', undefined), card('c1', undefined)], painted = []; V.patchSays({ querySelectorAll: () => cards }, [row({ is: 'idle' }), row({ is: 'idle' }, { webuiId: 't2' }), row(null, { webuiId: 'c1', webuiMode: 'chat' })], (c, s) => painted.push([c._webuiId, s.says.is]));
  ok(same(painted, [['t1', 'idle']]), 'a word that moved paints its own card\'s chip and no other', painted);
  // …and the rows that a folder out of sight will draw later take the word along
  const lateRow = row({ is: 'working' }), box = { _lazyItems: [lateRow, row(null, { webuiId: 'c1', webuiMode: 'chat' })] }; V.patchSays({ querySelectorAll: (q) => (q === '.folder-sessions' ? [box] : []) }, [row({ is: 'idle' })], () => { }); ok(lateRow.says.is === 'idle', 'a card that is drawn late says what its terminal says by then');
  // the list heard of a word: a chip is judged by what it was drawn with; a state filter draws the board where a row comes or goes by the word, and only there
  const SB = read('src/lib/sidebar.js'), movedOf = (text) => run({ patchSays: V.patchSays, paintStateChip: (c, s) => { c._says = `${s.says.is}:${s.says.kind || ''}`; } }, `return new (class {\n${text}\n})();`), movedText = cut('src/lib/sidebar.js', '  _saysMoved() {', '\n  }\n', '\n  }');
  const chips = (text) => { const c = card('t1', 'working:'), p = movedOf(text), at = (is) => { p._allSessions = [row({ is })]; p._saysMoved(); }; p.listEl = { querySelectorAll: (q) => (q === '.folder-sessions' ? [] : [c]) }; at('working'); c._says = 'idle:'; at('working'); return c._says; };   // (a full draw in between left it «idle»)
  const sig = "    const sig = (this._allSessions || []).map((s) => `${s.webuiId}:${s.says.is}`).join(); if (sig === this._saysSig) return; this._saysSig = sig;\n    const rows = this._allSessions || [];\n"; ok(SB.includes('this._saysMoved') && chips(movedText) === 'working:' && chips(anchored(movedText, '    const rows = this._allSessions || [];\n', sig, 'sig')) === 'idle:', 'a chip follows also behind a full draw of the list (RED: judged by the words heard last, it says «idle» for a whole turn)');
  const board = (filter, words) => { let drawn = 0; const p = movedOf(movedText); Object.assign(p, { listEl: { querySelectorAll: () => [] }, _activeTab: 'tasks', _boardView: 'tasks', _taskViewStatusFilter: filter, _render: () => { drawn++; }, _waitingSet: () => new Set(), _taskViewMatch: (s) => V.filterHas(filter, V.shownStateOf(s).state) }); const out = []; for (const is of words) { p._allSessions = [row({ is })]; p._saysMoved(); out.push(drawn); } return out; };
  ok(same(board(['working'], ['working', 'idle', 'idle', 'working']), [1, 2, 2, 3]) && same(board(['blocked'], ['working', 'idle', 'working', 'idle']), [1, 1, 1, 1]), 'with a state filter on, the board is drawn where the word lets a row come or go, not at each turn');
  ok(V.filterHas(['working'], 'running') && !V.filterHas(['working'], 'idle') && V.filterHas(['needs-input'], 'waits') && V.filterHas(['blocked'], 'waits', 'blocked') && !V.filterHas(['blocked'], 'waits') && V.filterHas(['running'], 'running') && !V.filterHas(['running'], 'working'), 'a filter that was saved before: «working» holds a terminal of which nothing is known, «needs input» one that waits, and a declared state is found under a wait');
  // who counts as waiting on this page: with a window or without one, and never a menu
  const app = read('src/lib/app.js'), i = app.indexOf('  getWaitingSessionKeys() {'), keys = (rows, wins = [], spec = {}, by = app) => [...new Function(`return new (class {\n${by.slice(i, by.indexOf('\n  }\n', i) + 5)}\n})();`)().getWaitingSessionKeys.call({ sidebar: { _webuiSessions: rows }, wm: { windows: new Map(wins.map((id) => [id, { element: { classList: { contains: () => true } }, _openSpec: { backend: 'claude', serverId: id, ...spec } }])) } })];
  ok(same(keys([{ id: 'a', backend: 'claude', claudeSessionId: 'A', says: { is: 'waiting', kind: 'permission' } }, { id: 'b', backend: 'claude', claudeSessionId: 'B', says: { is: 'waiting', kind: 'dialog' } }, { id: 'c', claudeSessionId: 'C', says: { is: 'idle' } }, { id: 'd', early: { fork: true }, says: { is: 'waiting', kind: 'input' } }, { id: 'e', claudeSessionId: 'E' }]), ['claude:A', 'webui:d']), 'the board counts a terminal that waits, with a window open here or without one; a menu raises nothing');
  const sideKey = run({ proto: {} }, `${cut('src/lib/sidebar-state.js', '  proto._waitKeyOf = ', '\n')} return proto._waitKeyOf;`);
  const none = [{ id: 'n1', says: { is: 'waiting', kind: 'input' } }, { id: 'n2', says: { is: 'idle' } }], asRow = (s) => V.waitKeyOf(row(s.says, { webuiId: s.id, backend: 'claude' })); ok(same(keys(none), ['webui:n1']) && asRow(none[0]) === 'webui:n1' && asRow(none[1]) === 'webui:n2' && V.waitKeyOf(row(null, { claudeSessionId: 'A' })) === 'claude:A' && V.waitKeyOf({ backend: 'codex', backendSessionId: 'x' }) === 'codex:x' && [row(null, { claudeSessionId: 'A' }), row(null, { early: { fork: true }, claudeSessionId: 'A' }), row(null, {}), { backend: 'codex', backendSessionId: 'x' }, {}].every((x) => sideKey(x) === V.waitKeyOf(x)), 'two terminals whose conversation is not the window\'s own: each is told by its own name, and one that waits does not mark the other');
  ok(same(keys([{ id: 'a', claudeSessionId: 'A', says: { is: 'working' } }, { id: 'b', claudeSessionId: 'B', says: { is: 'idle' } }, { id: 'c', claudeSessionId: 'C' }], ['a', 'b', 'c']), ['claude:B', 'claude:C']), 'a window that blinks counts while its turn is over, not while its program works again');
  const left = [{ id: 'n3', says: { is: 'idle' } }], OLD = { backendSessionId: 'OLD' }, blinkRed = keys(left, ['n3'], OLD, anchored(app, "if (!bsid) { keys.add('webui:' + live.id); continue; } }   // row B-1c52", 'bsid = bsid || spec.backendSessionId; }   // row B-1c52', 'by-the-window'));
  ok(same(keys(left, ['n3'], OLD), ['webui:n3']) && asRow(left[0]) === 'webui:n3' && same(keys([{ id: 'n4', claudeSessionId: 'NEW', says: { is: 'idle' } }], ['n4'], OLD), ['claude:NEW']) && same(blinkRed, ['claude:OLD']), 'a window that blinks is told by the conversation its live row names, not by the one its window was opened with (RED: its row says «idle», and the row of the old one is marked)', { red: blinkRed });
  const press = (text) => run({ item: { action: { type: T.ACTION, sessionId: 'fork' } }, onScreen: require('../src/foryou-actions.js').onScreen, sessionFor: (k) => [{ key: 'claude:A', webuiId: 'source' }, { key: 'claude:A', webuiId: 'fork' }].find((r) => r.key === k || `webui:${r.webuiId}` === k) || null }, `let key = 'claude:A'; ${text} return s.webuiId;`), way = cut('src/lib/user-todos-actions.js', '    if (item?.action && onScreen(item) && sessionFor(', "\n    if (!s) { showToast(t('Session not found"); ok(press(way) === 'fork' && press(way.slice(way.indexOf('\n'))) === 'source', 'the press on the item of a fork that has no word of its own yet opens the fork, whose terminal waits (RED: its source, whose name it carries)');
  const said = ['its own program says so', 'Hidden: VibeSpace does not remind you of this wait again', ...Object.values(T.TEXT), T.DETAIL, 'waits for you', 'Open the terminal', 'Open the terminal and answer there', 'it went on', 'its program ended', 'terminal-state::idle', 'terminal-state::running', ...['permission', 'input', 'dialog'].map((kind) => V.activityOf({ derived: true, state: 'waits', kind })), V.activityOf({ derived: true, state: 'idle' }), V.activityOf({ derived: true, state: 'running' })], missing = said.filter((k) => !zh[k] || !ja[k] || (/\{name\}/.test(k) && !(/\{name\}/.test(zh[k]) && /\{name\}/.test(ja[k]))));
  ok(zh['terminal-state::running'] === '运行中' && ja['terminal-state::running'] === '実行中' && ja['terminal-state::idle'] === '待機中' && !/待機/.test(ja['VibeSpace cannot tell whether it works or waits']), 'in Japanese the word for idle is not the one for waiting in the sentence beside it');
  ok(missing.length === 0 && zh[T.TEXT.permission] === '{name} 在等你：终端里有一个权限要你决定', 'every new sentence has its Chinese and its Japanese', missing);
}

report();
