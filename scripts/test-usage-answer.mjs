#!/usr/bin/env node
// AN ANSWER THAT DID NOT COME FROM THE VENDOR IN THIS VERY ASK IS NEVER DATED NOW (lane bl-accounts, 主开发 r18190 / r18193 / r18196).
//   ① the judge (src/server/usage-answer.js) over the replies of Claude Code 2.1.358 as 主开发 measured them, offline, every figure made
//     up: the chat's and the panel's, by their numbers there; and the cases where the settings file cannot be read
//   ② whose a stored figure is: what the hub noted at its own asks, two rows inside one minute, a store nobody noted, one ask at a time
//   ③ what an old answer writes: its own time, over nothing newer, no hold ended, no claim settled, the caps' time kept; a figure of unknown
//     time, window by window, and a window that fell
//   ④ the refresh route over the REAL engine and the REAL panel road (a stand-in program; scripts/usage-answer-world.mjs): the press says it,
//     the next one begins at the panel and never asks the vendor twice, the pause of a minute, the page's own ask waits as after a true answer,
//     the account's record; turned off meanwhile, it ends. (Several rows at once, and the times and memories that reach the file: test-usage-answer-turns; where a press begins, and when nobody
//     was asked: test-usage-answer-roads)
//   ⑤ the sentences, three languages, and what the popup draws   ⑥ a window at 1 % is 1 %   ⑦ one login in two rows; a paired machine's late
//     report
// Red controls: copies of the product files with one anchored edit each (scripts/mutant-copy.mjs).
// Run: node scripts/test-usage-answer.mjs
import './scratch.mjs';   // FIRST (§113): the worlds below read a home's settings file — the re-home comes before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { worldsOf, MIN, H, DAY, T, sec, iso, R5, R7, R7B, body, parsed, store } from './usage-answer-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean (${msg})`);
  if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail === undefined ? '' : ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`)); }
};
const M = mutantCopies('usage-answer', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const A = require(path.join(REPO, 'src/server/usage-answer.js'));
const usageWrite = require(path.join(REPO, 'src/usage-cache-write.js'));
const quotaModel = require(path.join(REPO, 'src/quota-model.js'));
const { familyOfScopedBucket } = require(path.join(REPO, 'src/model-family.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));

const NONE = { at: 0, utilization: null };
const heardOf = (b, key, at) => A.heardAfter(null, parsed(b), key, at);

// ── ① the judge, by the measured cases ──────────────────────────────────────
{
  /** one ask at T whose reply comes at once: `before` / `after` = the settings file as it stands before the question and after the reply */
  const askOnce = async (mod, { before, after, b, heard = null, panel = false, dir = null }) => {
    let clock = T, asked = false;
    const asks = mod.createUsageAsks({ look: async () => (asked ? after : before), windows: () => ({ a: { sevenDay: sec(R7) } }), now: () => clock, lookMs: 0 });
    const ask = asks.begin('a', { dir }); await ask.before; asked = true; clock = T + 400;
    return asks.tell(ask, panel ? { reading: parsed(b) } : { reading: parsed(b), raw: { rate_limits: b }, heard, rows: ['a'] });
  };
  const V = [30, 40], N = [33, 41], HD = [36, 42];
  const GONE = { at: 0, utilization: null, none: true }, S5 = store(T - 5 * MIN, ...V), hd = body(...HD, { own: true });
  const CASES = [
    ['chat 1 — no store, the vendor replies with the list', { before: NONE, after: store(T + 100, ...V), b: body(...V) }, 'vendor', 0],
    ['chat 2, 3 — a store of 30 s, not asked: its figures, with the list', { before: store(T - 30e3, ...V), after: store(T - 30e3, ...V), b: body(...V) }, 'vendor', T - 30e3],
    ['chat 4, 5 — a store of 5 min, refused: its figures, without the list', { before: S5, after: S5, b: body(...V, { list: false }) }, 'old', T - 5 * MIN],
    ['chat 6 to 10 — inside the vendor’s wait, a turn heard: the two windows of its headers alone', { before: S5, after: S5, b: hd, heard: heardOf(hd, 'a', T - 2 * MIN) }, 'old', T - 2 * MIN],
    ['…the same reply where the hub heard no such turn (a restart)', { before: S5, after: S5, b: hd }, 'unknown', 0],
    ['chat 11 — no store, the vendor replies WITHOUT the list: the store’s time tells it from 4', { before: NONE, after: store(T + 50, ...V, { list: false }), b: body(...V, { list: false }) }, 'vendor', 0],
    ['chat list — the list beside an older store of the same figures: the store’s time, and nobody says that the vendor gave nothing', { before: S5, after: S5, b: body(...V) }, 'old', T - 5 * MIN],
    ['chat 12 — a store of 10 s, a turn heard since: new figures with the list, the store not written', { before: store(T - 10e3, ...V), after: store(T - 10e3, ...V), b: body(...N) }, 'vendor', 0],
    ['chat 13 — a store of 5 min, a turn heard, a reply', { before: S5, after: store(T + 80, ...N), b: body(...N) }, 'vendor', 0],
    ['chat 14 — a store of 5 min, the vendor fails: the store’s figures', { before: S5, after: S5, b: body(...V, { list: false }) }, 'old', T - 5 * MIN],
    ['…or the headers’', { before: S5, after: S5, b: body(...HD, { list: false }) }, 'unknown', 0],
    ['no settings file: the list with figures', { before: null, after: null, b: body(...V) }, 'vendor', 0],
    ['no settings file: no list is «not known since when», never old and never new', { before: null, after: null, b: body(...V, { list: false }) }, 'unknown', 0],
    ['…also where the hub heard those figures', { before: null, after: null, b: hd, heard: heardOf(hd, 'a', T - 2 * MIN) }, 'unknown', 0],
    ['panel b — no store, a reply', { before: NONE, after: store(T + 100, ...V), b: body(...V), panel: true }, 'vendor', 0],
    ['panel c — a store of 30 s, not asked', { before: store(T - 30e3, ...V), after: store(T - 30e3, ...V), b: body(...V), panel: true }, 'vendor', T - 30e3],
    ['panel d — a store of 10 min, a reply', { before: store(T - 10 * MIN, ...V), after: store(T + 100, ...N), b: body(...N), panel: true }, 'vendor', 0],
    ['…a reply of the very figures it had', { before: store(T - 10 * MIN, ...V), after: store(T + 100, ...V), b: body(...V), panel: true }, 'vendor', 0],
    ['panel e, f — a store of 10 min, refused: ITS figures, without a word', { before: store(T - 10 * MIN, ...V), after: store(T - 10 * MIN, ...V), b: body(...V), panel: true }, 'old', T - 10 * MIN],
    ['panel g — a store of 59 min, failed', { before: store(T - 59 * MIN, ...V), after: store(T - 59 * MIN, ...V), b: body(...V), panel: true }, 'old', T - 59 * MIN],
    ['panel, a window that has ended since, printed as empty: it says nothing of when', { before: store(T - 2 * H, 90, 40, { r5: T - H }), after: store(T - 2 * H, 90, 40, { r5: T - H }), b: { ...body(0, 40), five_hour: { utilization: 0, resets_at: null } }, panel: true }, 'old', T - 2 * H],
    ['panel, 104 % used: the store states it, the panel’s reader holds it at 100', { before: store(T - 10 * MIN, 104, 40), after: store(T - 10 * MIN, 104, 40), b: body(100, 40), panel: true }, 'old', T - 10 * MIN],
    ['the panel in a row’s own folder, written new: a program that keeps no store', { before: NONE, after: NONE, b: body(...V), panel: true, dir: '/a' }, 'vendor', 0],
    ['…also where its settings file cannot be read back', { before: null, after: null, b: body(...V), panel: true, dir: '/a' }, 'vendor', 0],
    ['the panel where no settings file can be read', { before: null, after: null, b: body(...V), panel: true }, 'unknown', 0],
    ['…or none is there: a program that has just answered has written one, so the hub looks in another place', { before: GONE, after: GONE, b: body(...V), panel: true }, 'unknown', 0],
    ['…where a row’s own folder needs none', { before: GONE, after: GONE, b: body(...V), panel: true, dir: '/a' }, 'vendor', 0],
  ];
  const verdicts = async (mod) => { const out = []; for (const [name, c, kind, at] of CASES) { const r = await askOnce(mod, c); out.push({ name, good: r.kind === kind && r.at === at, r }); } return out; };
  const all = await verdicts(A);
  for (const v of all) ok(v.good, `① ${v.name}`, v.r);
  ok(JSON.stringify(all.filter((v) => v.r.kind === 'old' && v.r.unsure).map((v) => v.name.slice(0, 9))) === '["chat list"]', '① …of the old ones, that one alone may have been told anew', all.map((v) => [v.name.slice(0, 9), v.r.unsure]));
  const src = read('src/server/usage-answer.js');
  const now = M.load('src/server/usage-answer.js', anchored(src, "kind: hit.at > ask.t0 - SNAPSHOT_MS ? 'vendor' : 'old', at: hit.at,", "kind: 'vendor', at: 0,", '① the store’s time not asked'), 'answer-now');
  const bad = (await verdicts(now)).filter((v) => !v.good).map((v) => v.name.slice(0, 9));
  ok(JSON.stringify(bad) === JSON.stringify(['chat 2, 3', 'chat 4, 5', 'chat list', 'chat 14 —', 'panel c —', 'panel e, ', 'panel g —', 'panel, a ', 'panel, 10']), '① RED: a judge that dates the store’s figures now is wrong in nine of them', bad);

  // the store is written BESIDE the reply of a chat: looked at again until it is there
  let s = NONE; const late = A.createUsageAsks({ look: async () => s, windows: () => ({}) });
  const ask = late.begin('a'); await ask.before; setTimeout(() => { s = store(Date.now(), ...V, { list: false }); }, 200);
  const r = await late.tell(ask, { reading: parsed(body(...V, { list: false })), raw: { rate_limits: body(...V, { list: false }) } });
  ok(r.kind === 'vendor' && r.at === 0 && r.store > 0, '① a store written a moment behind the reply is waited for', r);
  // the settings file is large and every program here writes it: after the first look it is glanced at, and read again at its first move and as the wait ends
  const busyHome = async (mod, mine) => { let cur = store(T - MIN, 1, 2), reads = 0; const other = setInterval(() => { cur = store(T - MIN, 1, 2); }, 7);
    const asks = mod.createUsageAsks({ look: async (dir, was, glance) => (was === cur ? was : glance ? { moved: true } : (reads++, cur)), windows: () => ({}), lookMs: 200, stepMs: 20 }), q = asks.begin('a'); await q.before; await new Promise((r) => setTimeout(r, 15)); reads = 0;
    const writes = mine ? setTimeout(() => { clearInterval(other); cur = store(Date.now(), ...V, { list: false }); }, 120) : null;
    const told = await asks.tell(q, { reading: parsed(body(...V, { list: false })), raw: { rate_limits: body(...V, { list: false }) } }); clearInterval(other); clearTimeout(writes); const looks = reads; reads = 0; const q2 = asks.begin('a'); await q2.before; return { kind: told.kind, looks, before: reads }; };
  const b1 = await busyHome(A, false), b2 = await busyHome(A, true), eager = await busyHome(M.load('src/server/usage-answer.js', anchored(src, '(again && now() < until)', 'false', '① read at every move'), 'answer-eager'), false);
  ok(b1.kind === 'unknown' && b1.looks > 1 && b1.looks <= 3 && b2.kind === 'vendor' && b2.looks <= 3 && b2.before === 0, '① a settings file that others keep writing is read three times at most for one reply, a store written late among them is still found, and the next ask does not read an unchanged file again', { b1, b2 });
  ok(eager.looks > 3, '① RED: without that bound it is read at every move', eager);
  // a home that does not answer (a hung mount): no press waits for it, and nothing false is said
  const hung = A.createUsageAsks({ look: () => new Promise(() => { }), oneLookMs: 20 });
  const say = async (b) => { const h = hung.begin('a'); return hung.tell(h, { reading: parsed(b), raw: { rate_limits: b } }); };
  const h1 = await say(body(...V)), h2 = await say(body(...V, { list: false }));
  ok(h1.kind === 'vendor' && h2.kind === 'unknown', '① a settings file that never answers is not waited for: the list tells, or it is not known', { h1, h2 });
  const torn = A.createUsageAsks({ look: async () => S5, windows: () => ({}), ownIds: () => { throw new Error('made'); }, lookMs: 0 }), t = torn.begin('a');
  const tr = await torn.tell(t, { reading: parsed(body(...V)), raw: { rate_limits: body(...V) } });
  ok(tr.kind === 'unknown' && tr.ours === false, '① …and what cannot be judged is not known: the press is answered', tr);
  // the real reader of that file: one parse for one state of it
  const { programUsageStore } = require(path.join(REPO, 'src/server/usage-probe-log.js')), dir = scratchDir('usage-answer-store'), put = (o) => fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify(o));
  const none = await programUsageStore(dir); put({ made: 1 }); const empty = await programUsageStore(dir);
  put({ cachedUsageUtilization: { fetchedAtMs: T, utilization: body(...V) } }); fs.utimesSync(path.join(dir, '.claude.json'), sec(T), sec(T)); const one = await programUsageStore(dir, empty), again = await programUsageStore(dir, one);
  const still = await programUsageStore(dir, one, true); fs.copyFileSync(path.join(dir, '.claude.json'), path.join(dir, 'next')); fs.utimesSync(path.join(dir, 'next'), sec(T), sec(T)); fs.renameSync(path.join(dir, 'next'), path.join(dir, '.claude.json')); const moved = await programUsageStore(dir, one, true);
  ok(still === one && moved && moved.moved === true && moved.utilization === undefined, '① a glance reads nothing: the same file is answered by the look before, another one, of the same size and time too, says that it moved', { same: still === one, moved });
  put({ cachedUsageUtilization: { fetchedAtMs: T + 5000, utilization: body(...N) }, more: 1 }); const two = await programUsageStore(dir, one);
  { const osM = require('os'), keep = [osM.homedir, process.env.HOME, process.env.CLAUDE_CONFIG_DIR]; osM.homedir = () => dir; delete process.env.HOME; delete process.env.CLAUDE_CONFIG_DIR; let at = null; try { at = await programUsageStore(); } finally { osM.homedir = keep[0]; if (keep[1] !== undefined) process.env.HOME = keep[1]; if (keep[2] !== undefined) process.env.CLAUDE_CONFIG_DIR = keep[2]; }
    ok(!!at && at.at === T + 5000, '① …and the home is the system’s, also where no variable names it', at); }
  fs.writeFileSync(path.join(dir, '.claude.json'), '{"cachedUsage'); const half = await programUsageStore(dir, two); fs.rmSync(path.join(dir, '.claude.json')); fs.mkdirSync(path.join(dir, '.claude.json')); const unread = await programUsageStore(dir, two);
  ok(half === null && unread === null, '① …one that is torn, or cannot be read, is «not known», never «none»', { half, unread });
  let looks = 0; const bare = A.createUsageAsks({ look: async () => { looks++; return none; } }), ba = bare.begin('a'); await ba.before; const bt = await bare.tell(ba, { reading: parsed(body(...V, { list: false })), raw: { rate_limits: body(...V, { list: false }) } });
  ok(bt.kind === 'unknown' && looks === 2, '① …and where there is no such file, the reply is not kept waiting for one', { bt, looks });
  ok(none.at === 0 && none.none === true && empty.none === undefined && empty.at === 0 && one.at === T && again === one && two.at === T + 5000 && two.utilization.five_hour.utilization === N[0], '① the settings file: not there, without a store, with one; unchanged it is not read twice, changed it is', { none, empty, one: one.at, same: again === one, two: two.at });
}

// ── ② whose a stored figure is ──────────────────────────────────────────────
{
  const V = [30, 40], b = body(...V), noList = body(...V, { list: false });
  const world = ({ windows = {}, mod = A } = {}) => {
    const w = { clock: T, store: NONE };
    w.asks = mod.createUsageAsks({ look: async () => w.store, windows: () => windows, ownIds: (k) => (k === 'a' || k === 'a2' ? ['a', 'a2'] : [k]), now: () => w.clock, lookMs: 0, stillOpenMs: 1 });
    /** an ask of `key` whose reply is `rl`; `then` = what the program leaves in the store */
    w.ask = async (key, rl, then = null) => { const ask = w.asks.begin(key); await ask.before; if (then) w.store = then; w.clock += 300; const told = await w.asks.tell(ask, { reading: parsed(rl), raw: { rate_limits: rl }, rows: [key] }); if (told.kind === 'vendor' && told.ours) w.asks.note(ask, told, true); return told; };
    return w;
  };
  const w = world();
  const a = await w.ask('a', b, store(T + 100, ...V));
  w.clock = T + 20e3; const other = await w.ask('b', b);
  ok(a.kind === 'vendor' && a.ours === true && other.ours === false, '② two rows inside one minute: the program answers the second out of the store the FIRST row’s ask left — not the second’s', { a, other });
  w.clock = T + 5 * MIN; const oldA = await w.ask('a', noList), oldA2 = await w.ask('a2', noList), oldB = await w.ask('b', noList);
  ok(oldA.kind === 'old' && oldA.at === T + 100 && oldA.ours === true && oldA2.ours === true && oldB.ours === false, '② five minutes on, refused: the noted figure is that row’s (and of the rows that are the same account), nobody else’s', { oldA, oldA2, oldB });
  const by = async (windows) => { const x = world({ windows }); x.store = store(T - 5 * MIN, ...V); return (await x.ask('a', noList)).ours; };
  const week = { sevenDay: sec(R7) }, elsewhere = { sevenDay: sec(R7B) };
  ok(await by({ a: week, b: elsewhere }) === true, '② a store no ask of the hub’s left counts where its week is this row’s own');
  ok(await by({ a: week, b: week }) === false && await by({ a: elsewhere, b: week }) === false, '② …not where another row stands on that week, or this row on another');
  ok(await by({ b: elsewhere }) === false && await by({}) === false, '② …and «cannot be compared» is a no');
  ok(await by({ a: week, a2: week }) === true, '② …a second row of the same account is no other');
  ok(await by({ a2: week }) === true && await by({ a2: week, b: week }) === false, '② …and the week established on that second row speaks for this one');
  // a chat's list says WHEN; where the settings file cannot be read, whose the figure is only the week can say: another row's ask may have left it there
  const listOnly = async (windows, mod = A, s = null) => { const x = world({ windows, mod }); x.store = s; const t = await x.ask('a', b); return `${t.kind} ${t.ours}`; };
  const noFile = { at: 0, utilization: null, none: true }, lo = [await listOnly({}), await listOnly({ b: week }), await listOnly({ a: week }), await listOnly({}, A, noFile), await listOnly({}, A, NONE)], lost = world(); await lost.ask('b', b); lost.store = noFile; const gone1 = await lost.ask('a', b);
  ok(lo.join() === 'vendor false,vendor false,vendor true,vendor true,vendor true' && gone1.kind === 'vendor' && gone1.ours === false, '② a new figure beside a settings file that cannot be read is this row’s only where its week says so; so is one beside a file that is gone since the hub last saw it. Beside a file that holds no such figure, or where there never was one, it is this row’s', { lo, gone1 });
  const anyRow = M.load('src/server/usage-answer.js', anchored(read('src/server/usage-answer.js'), "ours: panel || read || weekSays(ask.key, reading) === 'ours', store: 0 };", 'ours: true, store: 0 };', '② the list taken as this row’s word'), 'answer-list-mine');
  ok(await listOnly({ b: week }, anyRow) === 'vendor true', '② RED: taken as this row’s word, another row’s figure is filed here');
  const now1 = async (windows, mod = A, beside = false) => { const x = world({ windows, mod }); if (beside) x.asks.lost(x.asks.begin('b')); const t = await x.ask('a', b, store(T + 100, ...V)); return `${t.kind} ${t.at} ${t.ours}`; };
  const n1 = [await now1({ a: week }), await now1({ a: elsewhere, b: week })];
  ok(n1.join() === 'vendor 0 true,vendor 0 false', '② a store written during this very ask, by a terminal of the person: not this row’s against its week', n1);
  // a row with no week of its own: another row that stands on this one says nothing against what this very ask brought (主开发 r18256 (3))
  const n2 = [await now1({ b: week }), await now1({}), await now1({ b: week }, A, true), await now1({ a: week }, A, true)];
  ok(n2.join() === 'vendor 0 true,vendor 0 true,vendor 0 false,vendor 0 true', '② a row without a week of its own keeps what this very ask left in the store, another row on that week or not; where another ask is still open, only a week can place it', n2);
  const against = M.load('src/server/usage-answer.js', anchored(read('src/server/usage-answer.js'), "other && mine.some((k) => says(k) === 'differ') ? 'another' : null;", "other ? 'another' : null;", '② another row on that week is against it'), 'answer-week-against');
  ok(await now1({ b: week }, against) === 'vendor 0 false', '② RED: with another row’s week taken against it, the true answer of this row is refused');
  const all = M.load('src/server/usage-answer.js', anchored(read('src/server/usage-answer.js'), 'if (ask.dir) return true;   // the row', 'return true;   // the row', '② whose it is not asked'), 'answer-all-mine');
  const rw = world({ mod: all }); await rw.ask('a', b, store(T + 100, ...V)); rw.clock = T + 20e3;
  ok((await rw.ask('b', b)).ours === true, '② RED: with that not asked, the second row takes the first one’s figures');
  // one row's ask at a time: the store it is left with is that row's beyond doubt
  const x = world(); const first = x.asks.begin('b'), second = x.asks.begin('a'); await first.before; await second.before; x.store = store(T + 100, ...V); x.clock = T + 300;
  const both = await x.asks.tell(second, { reading: parsed(b), raw: { rate_limits: b } });
  ok(both.kind === 'vendor' && both.ours === false, '② two rows asked at once: whose answer the store holds cannot be told from the time alone', both);
  const z = world(), zb = z.asks.begin('b'); await zb.before; let gone = false, had = null; const waits = z.asks.turn('a'), own = z.asks.turn('b'); if (waits) waits.then((h) => { gone = true; had = h; });
  await new Promise((r) => setTimeout(r, 20)); const held = !gone; z.store = store(T + 100, ...V); z.clock = T + 300;
  const zt = await z.asks.tell(zb, { reading: parsed(b), raw: { rate_limits: b } }); await waits;
  ok(!!waits && own === null && held && gone && had === true && zt.ours === true && z.asks.turn('a') === null, '② …so the second waits for the first one’s answer, which is that row’s (its own second ask waits for nothing)', { waits: !!waits, own, held, gone, had, zt });
  z.asks.lost(z.asks.begin('b')); const slow = A.createUsageAsks({ look: async () => null, turnMs: 10 }); slow.begin('b');
  const none = z.asks.turn('a'); let at0 = null; if (none) none.then((h) => { at0 = h; }); await Promise.resolve(); await Promise.resolve();
  // …one that is over holds up nobody, nor does one of the same account; one that got no reply beside one still open: not waited for either
  const done = world(); done.asks.ended(done.asks.begin('b')); const over = done.asks.turn('a'), hold = A.createUsageAsks({ look: async () => null, ownIds: (k) => (k === 'a' || k === 'a2' ? ['a', 'a2'] : [k]) }); hold.lost(hold.begin('a2')); const twin = hold.turn('a'), twinAlone = hold.begin('a').alone, beside = hold.begin('c').alone; let had2 = 'waits'; hold.turn('c').then((h) => { had2 = h; }); await new Promise((r) => setImmediate(r));
  ok(over === null && twin === null && twinAlone === true && beside === false && had2 === false, '② …one that is over, or is of the same account, holds up nobody; beside one that got no reply nothing is waited for', { over, twin, alone: [twinAlone, beside], had2 });
  const same = world(); same.asks = A.createUsageAsks({ look: async () => same.store, windows: () => ({}), ownIds: (k) => (k === 'a' || k === 'a2' ? ['a', 'a2'] : [k]), now: () => same.clock, lookMs: 0 }); same.asks.lost(same.asks.begin('a2')); const sa = await same.ask('a', b, store(T + 100, ...V));
  ok(sa.kind === 'vendor' && sa.ours === true, '② …and what this ask left in the store is its own beside a lost one of the same account: the same figures', sa);
  ok(at0 === false && await slow.turn('a') === false, '② …an ask that got no reply is not waited for, one that hangs no longer than its bound; and the turn is not had: the program may still write the store', { at0 });
  // a conversation that was moved: its program still holds the figures of the row it left
  const own36 = body(36, 42, { own: true }), y = world(); y.store = store(T - 5 * MIN, ...V);
  const ask = y.asks.begin('a'); const moved = await y.asks.tell(ask, { reading: parsed(own36), raw: { rate_limits: own36 }, heard: heardOf(own36, 'b', T - MIN), rows: ['a'] });
  ok(moved.kind === 'unknown' && moved.ours === false, '② the figures a conversation heard on the row it left are not the new row’s', moved);
  // the hub was started again: nobody knows what the conversation heard, and on which row
  const after = async (windows) => { const q = world({ windows }); return q.ask('a', own36); };
  const blind = await after({}), known = await after({ a: week }), theirs = await after({ b: week });
  ok(blind.kind === 'unknown' && blind.ours === false && known.kind === 'unknown' && known.ours === true && theirs.ours === false, '② the program’s own memory after a restart of the hub: this row’s only where its week says so', { blind, known, theirs });
}

// ── ③ what an old answer writes ─────────────────────────────────────────────
{
  const cacheDir = scratchDir('usage-answer-cache');
  const put = (key, at, u5, u7, extra = {}, caps = null) => usageWrite.writeCacheObject({ cacheDir, key, measuredAt: at, source: 'control', familyOf: familyOfScopedBucket, backend: 'claude',
    obj: { fetchedAt: at, source: 'control', fiveHour: { utilization: u5 / 100, resetsAt: sec(R5), status: 'allowed' }, sevenDay: { utilization: u7 / 100, resetsAt: sec(R7), status: 'allowed' }, scopedWeekly: caps ? [{ name: 'Fable', utilization: caps.u / 100, resetsAt: sec(R7), status: 'allowed' }] : [], ...(caps ? { scopedFetchedAt: caps.at } : {}) }, ...extra });
  const file = (key) => usageWrite.readCacheObject(cacheDir, key), pct = (b) => (b ? Math.round(b.utilization * 100) : null), laneAt = (f, lane) => (quotaModel.lanesOfReading(f).find((l) => l.lane === lane) || {}).at;
  const old = (key, u5, u7, at, more = {}, mod = A) => mod.writeOldAnswer({ cacheDir, key, reading: parsed(body(u5, u7)), at, nowMs: T, ...more });
  put('newer', T - 2 * MIN, 50, 45);
  const a = old('newer', 30, 40, T - 40 * MIN), fa = file('newer');
  ok(pct(fa.fiveHour) === 50 && pct(fa.sevenDay) === 45 && fa.fetchedAt === T - 2 * MIN && a.kind === 'known' && a.at === T - 2 * MIN, '③ an old answer goes over nothing newer; the person is told the time of the figure that stands', { a, five: fa.fiveHour, at: fa.fetchedAt });
  put('older', T - 50 * MIN, 20, 38);
  const b = old('older', 30, 40, T - 10 * MIN), fb = file('older');
  ok(pct(fb.fiveHour) === 30 && pct(fb.sevenDay) === 40 && fb.fetchedAt === T - 10 * MIN && b.at === T - 10 * MIN && !quotaModel.isUndated(fb), '③ …it goes over an older one, with its own time, never now', { b, at: fb.fetchedAt });
  const c = old('empty', 30, 40, T - 10 * MIN); ok(c.kind === 'known' && file('empty').fetchedAt === T - 10 * MIN, '③ …and stands on a row that had none', c);
  const anew = old('empty', 30, 40, T - 10 * MIN, { unsure: true }); ok(anew.kind === 'unsure' && anew.at === T - 10 * MIN, '③ …one that may have been told anew is never «the vendor gave nothing»', anew);
  const dated = M.load('src/server/usage-answer.js', anchored(read('src/server/usage-answer.js'), 'Object.keys(windowsOf(reading)).map((id) => [id, at])', 'Object.keys(windowsOf(reading)).map((id) => [id, nowMs])', '③ dated as read now'), 'answer-dated-now');
  put('red', T - 2 * MIN, 50, 45); old('red', 30, 40, T - 40 * MIN, {}, dated);
  ok(pct(file('red').fiveHour) === 30 && file('red').fetchedAt === T, '③ RED: dated now, the old figure stands over the newer one', { five: file('red').fiveHour, at: file('red').fetchedAt - T });
  // an old answer that names no model cap leaves the caps their own time
  put('caps', T - 50 * MIN, 20, 38, {}, { u: 61, at: T - 3 * H }); old('caps', 30, 40, T - 10 * MIN); const fc = file('caps');
  ok(pct(fc.fiveHour) === 30 && pct((fc.scopedWeekly || [])[0]) === 61 && fc.scopedFetchedAt === T - 3 * H, '③ an answer that names no model cap leaves the caps their figure and their own time', { caps: fc.scopedWeekly, at: fc.scopedFetchedAt && fc.scopedFetchedAt - T });
  // a refusal, its reset ahead: a figure told before it leaves it as it is; one told after it is the vendor's later word, and stands
  put('held', T - 20 * MIN, 100, 45, { stated: ['plan:5h'], refused: ['plan:5h'] });
  const settled = []; const off = usageWrite.onLanesRead((e) => settled.push(e.key)), fiveOf = () => quotaModel.lanesOfReading(file('held')).find((l) => l.lane === 'plan:5h') || {};
  old('held', 30, 40, T - 30 * MIN); const h1 = fiveOf(); old('held', 30, 40, T - 10 * MIN); const h2 = fiveOf(); old('older', 31, 41, T - 5 * MIN); old('older', 70, 60, 0); off();
  ok(h1.usedPct === 100 && Number(h1.refusedAt) === T - 20 * MIN, '③ a limit the vendor refused stays refused over a figure it told before the refusal', { h1 });
  ok(h2.usedPct === 30 && !(Number(h2.refusedAt) > 0) && h2.at === T - 10 * MIN, '③ …and a figure it told after the refusal is its later word: that one stands, with its time', { h2 });
  ok(settled.length === 0, '③ an old answer states no limit: a person’s «I reset this» is not settled by it', settled);
  // …and no answer: the programs' count toward «this account has no 5-hour limit» goes on; every other write that states a five-hour figure ends it, one that names no lane too (the banner of unknown wording)
  const counts = (n) => Object.values(file(n).fiveHourAbsentWitnesses || {}).map((x) => x.n).join(), seen = { 'ev:made': { n: 1, lastSig: 'made', at: T - 25 * MIN } };
  for (const n of ['c1', 'c2']) { put(n, T - 30 * MIN, 20, 38); const f = file(n); fs.writeFileSync(usageWrite.cacheFileFor(cacheDir, n), JSON.stringify({ ...f, fiveHourAbsentWitnesses: seen })); }
  old('c1', 30, 40, T - 10 * MIN); put('c2', T - 10 * MIN, 30, 40, { stated: [] });
  ok(counts('c1') === '1' && !/[1-9]/.test(counts('c2')) && pct(file('c1').fiveHour) === 30, '③ …nor does it end the programs’ count toward «no 5-hour limit», which a banner that names no lane does', { old: file('c1').fiveHourAbsentWitnesses, banner: file('c2').fiveHourAbsentWitnesses });
  // of unknown time: ahead in the same window ⇒ later than the stored one, and marked; else nothing
  put('u1', T - 50 * MIN, 20, 38);
  const u = old('u1', 26, 38, 0), fu = file('u1');
  ok(u.kind === 'unknown' && u.at === 0 && pct(fu.fiveHour) === 26 && fu.fetchedAt === T - 50 * MIN + 1, '③ a figure of unknown time that is ahead stands a moment after the stored one, marked «not known since when»', { u, at: fu.fetchedAt - T });
  ok(JSON.stringify(quotaModel.undatedLanes(fu)) === '["plan:5h"]' && laneAt(fu, 'plan:7d') === T - 50 * MIN, '③ …that window alone: the week, which it did not move, keeps its known time', { undated: quotaModel.undatedLanes(fu), week: laneAt(fu, 'plan:7d') - T });
  const back = old('newer', 30, 40, 0);
  ok(back.kind === 'unsure' && back.at === T - 2 * MIN && pct(file('newer').fiveHour) === 50, '③ …one that is behind it writes nothing: ours stays, with its time', back);
  const none = A.writeOldAnswer({ cacheDir, key: 'nobody', reading: null, at: T - MIN, nowMs: T });
  ok(none.kind === 'unsure' && none.at === 0 && file('nobody') === null, '③ …and a figure nobody can say is this row’s is not written at all', none);
  const first = old('u2', 26, 38, 0), f2 = file('u2');
  ok(first.kind === 'unknown' && quotaModel.undatedLanes(f2).length === 2 && pct(f2.sevenDay) === 38 && laneAt(f2, 'plan:7d') === R7 - 7 * DAY, '③ …with nothing stored it takes the start of its window, the earliest it can be', { at: f2.fetchedAt });
  // the mark is a window's, and ends with that window's next true figure
  const CAP = require(path.join(REPO, 'src/rate-limit-capture.js'));
  const report = (key, type, u, reset, now) => CAP.captureRateLimitEvent({ cacheDir, key, identityIds: [key], ownIds: [key], now, ev: CAP.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: type, utilization: u, resetsAt: sec(reset) } }) });
  report('u2', 'seven_day', 0.39, R7, T); const f3 = file('u2');
  ok(JSON.stringify(quotaModel.undatedLanes(f3)) === '["plan:5h"]' && laneAt(f3, 'plan:7d') === T, '③ the mark ends with the window’s next true figure, and with that one’s alone', { undated: quotaModel.undatedLanes(f3) });
  // …at the very same number too: what the vendor states now, or what is known to have been told then
  put('same', T - 50 * MIN, 20, 38); old('same', 26, 38, 0); const s0 = quotaModel.undatedLanes(file('same')); report('same', 'five_hour', 0.26, R5, T - MIN); const s1 = file('same');
  put('same2', T - 50 * MIN, 20, 38); old('same2', 26, 38, 0); const k = old('same2', 26, 38, T - 10 * MIN), s2 = file('same2');
  ok(s0.join() === 'plan:5h' && !quotaModel.isUndated(s1) && laneAt(s1, 'plan:5h') === T - MIN && k.kind === 'known' && k.at === T - 10 * MIN && !quotaModel.isUndated(s2), '③ …at the very same number too: from the vendor’s own report, and from an old answer whose time is known', { s0, five: laneAt(s1, 'plan:5h') - T, k });
  const keeps = M.load('src/usage-cache-write.js', anchored(read('src/usage-cache-write.js'), 'quotaModel.undatedLanes(prevObj).filter((l) => said.includes(l) || (dates || []).includes(l)), whole', '[], whole', '③ the same number keeps its mark'), 'write-keeps-mark');
  put('same3', T - 50 * MIN, 20, 38); old('same3', 26, 38, 0); keeps.writeCacheObject({ cacheDir, key: 'same3', measuredAt: T - MIN, source: 'control', familyOf: familyOfScopedBucket, backend: 'claude', stated: ['plan:5h'], obj: { ...file('same3'), undatedAt: undefined, fetchedAt: T - MIN, fiveHour: { utilization: 0.26, resetsAt: sec(R5), status: 'allowed' } } });
  ok(quotaModel.isUndated(file('same3'), 'plan:5h'), '③ RED: without that rule a figure the vendor has just stated stays «not known since when»', quotaModel.undatedLanes(file('same3')));
  // a repair that writes the file anew keeps what is said of its windows
  put('mend', T - 50 * MIN, 20, 38); old('mend', 26, 38, 0); put('mend', T - 30 * MIN, 26, 38, { replace: true }); put('mend2', T - 50 * MIN, 60, 38); put('mend2', T - 40 * MIN, 5, 38); put('mend2', T - 40 * MIN, 5, 38, { replace: true });
  ok(quotaModel.undatedLanes(file('mend')).join() === 'plan:5h' && (file('mend2').fellAt || {})['plan:5h'] === sec(R5), '③ a repair that writes the reading anew ends neither mark: the figure nobody can date, and the window that fell', { mend: quotaModel.undatedLanes(file('mend')), fell: file('mend2').fellAt });
  put('u1', T - MIN, 27, 39); ok(!quotaModel.isUndated(file('u1')) && file('u1').undatedAt === undefined, '③ …and a reading of both leaves none');
  // a window a reading showed FALL before its reset: more used there is the figure of before it
  put('fell', T - 50 * MIN, 60, 38); put('fell', T - 40 * MIN, 5, 38); const before = file('fell'), high = old('fell', 55, 38, 0);
  ok(!!before.fellAt && before.fellAt['plan:5h'] === sec(R5) && pct(file('fell').fiveHour) === 5 && high.kind === 'unsure' && high.at === T - 40 * MIN, '③ a window that a reading showed fall: a higher figure of unknown time is the one of before it, and is not written', { fellAt: before.fellAt, five: file('fell').fiveHour, high });
  put('stood', T - 50 * MIN, 5, 38); const rose = old('stood', 55, 38, 0);
  ok(rose.kind === 'unknown' && pct(file('stood').fiveHour) === 55, '③ …where the same figure over one that never fell is ahead of it', rose);
  // no rate is learned from it, and no spend counted on from it
  const est = require(path.join(REPO, 'src/usage-estimator.js')), swept = [];
  const sweep = (key) => { const cache = file(key); est.sweepAnchorGroup({ identityKey: 'id', group: { accountId: key, accountIds: [key], cache }, estimator: { accountIdsFor: () => [key], ratesFor: () => ({}), invalidate() { } }, costBetween: () => ({ total: 1, byFamily: {} }), darkHosts: () => [],
    anchors: { lastAnchor: () => null, maybeRecord: (rec) => { swept.push(`${key} ${rec.cache.fiveHour ? '5h' : '-'} ${rec.cache.sevenDay ? '7d' : '-'}`); return true; } } }); };
  sweep('stood'); sweep('u2'); sweep('u1');
  ok(swept.join() === 'u2 - 7d,u1 5h 7d', '③ …no rate is learned from a figure of unknown time; beside a true one that window alone is left out', swept);
  const e = new est.UsageEstimator({ anchorsDir: scratchDir('usage-answer-anchors'), usageHistory: { *_events() { }, _cost: () => 0 }, resolveIdentity: () => ({ identityKey: 'org:made' }), lagS: 0 });
  Object.assign(e, { ratesFor: () => ({ fiveHour: { rate: 0.01, n: 9 }, sevenDay: { rate: 0.01, n: 9 } }), _metaOf: () => null, _costFn: () => () => ({ total: 2, byFamily: {} }), accountIdsFor: () => ['made'] });
  const eu = e.estimateFor('stood', file('stood'), T), ek = e.estimateFor('u1', file('u1'), T);
  ok(!!eu && !eu.fiveHour && !!eu.sevenDay && eu.sevenDay.utilization > 0.38 && !!ek && !!ek.fiveHour && ek.fiveHour.utilization > 0.27, '③ …and an estimate adds no spend to it: its window stands as told, the known week and a known five hours are counted on', { eu: eu && { five: eu.fiveHour, week: eu.sevenDay }, ek: ek && { five: ek.fiveHour } });
  // …nor to the one it stands over, which the record of true readings still holds
  const last = { fetchedAt: T - 40 * MIN, buckets: { fiveHour: { u: 0.05, resetsAt: sec(R5) }, sevenDay: { u: 0.38, resetsAt: sec(R7) }, scopedWeekly: [] } }, over = (E) => { const y = new E.UsageEstimator({ anchorsDir: scratchDir('usage-answer-anchors2'), usageHistory: { *_events() { }, _cost: () => 0 }, resolveIdentity: () => ({ identityKey: 'org:made' }), lagS: 0 });
    Object.assign(y, { ratesFor: () => ({ fiveHour: { rate: 0.01, n: 9 }, sevenDay: { rate: 0.01, n: 9 } }), _metaOf: () => ({ last }), _costFn: () => () => ({ total: 2, byFamily: {} }), accountIdsFor: () => ['made'] }); return y.estimateFor('stood', file('stood'), T); };
  const eo = over(est), er = over(M.load('src/usage-estimator.js', anchored(read('src/usage-estimator.js'), 'anchor = { ...anchor, buckets: datedOnly(anchor.buckets, rawCache) };', '', '③ the older anchor stands in'), 'estimator-old-anchor'));
  ok(!!eo && !eo.fiveHour && !!eo.sevenDay && !!er && !!er.fiveHour && er.fiveHour.utilization < 0.2, '③ …nor to the older figure of the same window, which would be shown in its place; RED CONTROL: a copy that takes it says 7 % where the page was told 55 %', { eo: eo && eo.fiveHour, er: er && er.fiveHour });
}

// ── ④ the press: the route over the real engine and the real panel road ─────
// The clock of these worlds: `skew` ahead, and on by every wait of the product's that the world makes shorter (the look at the store waits up to a second).
const realNow = Date.now; let skew = 0;
const clockNow = () => realNow() + skew;
{
  const world = worldsOf({ name: 'usage-answer-world', ahead: (ms) => { skew += ms; }, stamp: require(path.join(REPO, 'src/window-stamp.js')).writeWindowStamp });
  Date.now = clockNow;
  // the token road's request is counted and never sent
  const https = require('node:https'), request0 = https.request; let sends = 0;
  https.request = () => { sends++; const q = { on(ev, fn) { if (ev === 'error') q.fail = fn; return q; }, end() { setImmediate(() => q.fail && q.fail(new Error('a stand-in: nothing is sent'))); }, write() { }, setTimeout() { return q; }, destroy() { } }; return q; };
  const V = [30, 40], five = (w, key) => { const f = w.file(key); return f && f.fiveHour ? Math.round(f.fiveHour.utilization * 100) : null; };
  const w = world(); w.chat(null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false });
  w.week('__global__'); w.passive('__global__', T - 3 * MIN, 50, 45);
  const j1 = await w.press('__global__'), f1 = w.file('__global__');
  ok(j1.code === 'old-answer' && !!j1.old && j1.old.kind === 'known' && j1.old.at === T - 3 * MIN && !j1.success && w.chats === 1 && w.panels() === 0, '④ a press the vendor refused says so: one ask, no second program', { j1, chats: w.chats, panels: w.panels() });
  ok(five(w, '__global__') === 50 && f1.fetchedAt === T - 3 * MIN, '④ …and the newer figure stands with its own time (the release wrote 30 %, «just now»)', { five: f1.fiveHour, at: f1.fetchedAt - T });
  const j2 = await w.press('__global__'); ok(j2.code === 'old-answer' && !!j2.old && j2.old.kind === 'known' && j2.old.at === T - 3 * MIN && !j2.throttled && w.chats === 1 && w.panels() === 0, '④ inside the pause of a minute the same answer is said again, and nobody is asked', j2);
  skew = 80e3; const j3 = await w.press('__global__', { silent: true });
  ok(j3.throttled === true && j3.reason === 'old-answer' && w.chats === 1 && w.panels() === 0, '④ the page’s own ask waits half an hour after it, as after a true answer', j3);
  const j4 = await w.press('__global__');
  ok(j4.code === 'old-answer' && j4.rung === 'panel' && w.chats === 1 && w.panels() === 1 && w.file('__global__').fetchedAt === T - 3 * MIN, '④ the next press begins at the panel — which prints the stored figures too: still nothing dated now', { j4, chats: w.chats, panels: w.panels() });
  skew = 4 * MIN; w.setStore(store(Date.now() + 30e3, 52, 46)); w.reply = body(52, 46); const j5 = await w.press('__global__');
  ok(j5.success === true && j5.rung === 'control' && w.chats === 2 && w.panels() === 1 && five(w, '__global__') === 52 && w.file('__global__').fetchedAt >= T + 4 * MIN, '④ the press after that one begins at the running chat again; its true answer is written, now', { j5, at: w.file('__global__').fetchedAt - T });
  skew = 7 * MIN; w.reply = body(53, 46); w.setStore(store(Date.now() + 30e3, 53, 46)); const j6 = await w.press('__global__');
  ok(j6.success === true && j6.rung === 'control' && w.chats === 3 && w.panels() === 1, '④ …and from then on a press asks the running chat first', { j6, chats: w.chats });

  // the page's own ask: a turn's figures end the press's rule, not the half hour
  skew = 0; const p = world(); p.chat(null); p.setStore(store(T - 10 * MIN, ...V)); p.reply = body(...V, { list: false }); p.week('__global__'); p.passive('__global__', T - 3 * MIN, 50, 45);
  await p.press('__global__'); skew = 3 * MIN; p.passive('__global__', T + 2 * MIN, 51, 45);
  const q1 = await p.press('__global__', { silent: true }); const asked1 = p.chats; skew = 5 * MIN; const q2 = await p.press('__global__'), asked2 = p.chats, ran2 = p.panels();
  skew = 40 * MIN; const q3 = await p.press('__global__', { silent: true });
  ok(q1.throttled === true && q1.reason === 'old-answer' && asked1 === 1, '④ after a turn the page’s own ask still waits its half hour', q1);
  ok(q2.code === 'old-answer' && q2.rung === 'control' && asked2 === 2 && ran2 === 0, '④ …where the person’s next press asks the running chat again: the row holds a figure told since', { q2, asked2, ran2 });
  ok(!q3.throttled && p.chats + p.panels() === 3, '④ …and past the half hour the page may ask by itself once more', { q3, chats: p.chats, panels: p.panels() });

  // a named account: the chat's old answer is told in its record as what it is, and paces the automatic read
  skew = 0; const n = world(), id = n.named('Second'); n.chat(id); n.setStore(store(T - 10 * MIN, ...V)); n.reply = body(36, 42, { own: true });
  const row = () => n.am.probeOf(id) || {}, wait = () => { skew += 80e3; };
  const n1 = await n.press(id), rec1 = row(), words1 = (n.am.list().accounts || []).find((a) => a.id === id) || {};
  ok(n1.code === 'old-answer' && n1.old.kind === 'unsure' && n1.old.at === 0 && n1.rung === 'control' && rec1.old === 'unsure' && rec1.ok === false && Number(rec1.oldAt) > 0 && rec1.why === A.OLD_ANSWER_WHY.unsure && !!words1.probe && words1.probe.old === 'unsure', '④ the account’s record says what the read brought, and no more than is known', { n1, rec1 });
  wait(); n.panelSilent(); sends = 0; const n2 = await n.press(id), rec2 = row();
  ok(n2.code === 'old-answer' && n2.rung === 'panel' && n.chats === 1 && n.panels() === 1 && sends === 0, '④ its next press: the panel, which has no figure to print — and the press ends there, the vendor not asked a second time', { n2, chats: n.chats, panels: n.panels(), sends });
  ok(rec2.ok === false && !rec2.old && rec2.oldAt === rec1.oldAt, '④ …the panel’s failure is the record now, and since when the vendor gave nothing is kept beside it: the automatic read waits from there', { rec1, rec2 });
  wait(); n.passive(id, Date.now() - 5e3, 37, 42); n.reply = body(38, 43); n.setStore(store(Date.now() + 30e3, 38, 43)); const n3 = await n.press(id);
  ok(n3.success === true && n3.rung === 'control' && five(n, id) === 38, '④ …a figure told since: the chat first, and its true answer is written', { n3, five: five(n, id) });
  wait(); wait(); n.reply = body(38, 43, { list: false }); const n4 = await n.press(id), rec4 = row(); wait(); n.passive(id, Date.now() - 5e3, 39, 43); n.reply = body(40, 44); n.setStore(store(Date.now() + 30e3, 40, 44)); const n5 = await n.press(id);
  ok(n4.code === 'old-answer' && n4.old.kind === 'known' && rec4.old === 'known' && n5.success === true && n.am.probeOf(id) === null, '④ …the store’s figure, noted as this row’s: «no new figure», until a true answer clears the record', { n4, rec4, n5, now: n.am.probeOf(id) });
  n.am.noteProbe(id, { at: T, ok: false, why: 'refused', door: 'signed-in-as' }); wait(); wait(); n.reply = body(40, 44, { list: false }); const n6 = await n.press(id);
  ok(n6.code === 'old-answer' && row().door === 'signed-in-as', '④ …and a chat’s old answer does not take the place of a refusal of the door', { n6, rec: row() });

  // a panel first that never got as far as asking: it is not first again, and a sign-in it needs is still named
  skew = 0; sends = 0; const x = world(), xid = x.named('Third'); x.chat(xid); x.setStore(store(T - 10 * MIN, ...V)); x.reply = body(36, 42, { own: true }); x.panelFails();
  await x.press(xid); wait(); const x2 = await x.press(xid); wait(); const x3 = await x.press(xid);
  ok(x2.code === 'old-answer' && x2.rung === 'panel' && x.panels() === 1 && sends === 0 && x3.rung === 'control' && x.chats === 2, '④ a panel that fails after an old answer ends that press, and the next one asks the running chat again', { x2, x3, chats: x.chats, panels: x.panels(), sends });
  skew = 0; const y = world(), yid = y.named('Fourth'); y.chat(yid); y.setStore(store(T - 10 * MIN, ...V)); y.reply = body(36, 42, { own: true }); y.panelNoLogin(); y.am.usageToken = () => null;
  await y.press(yid); wait(); const y2 = await y.press(yid); wait(); y.sessions.delete('chat-1'); const y3 = await y.press(yid);
  ok(y2.code === 'old-answer' && y2.rung === 'control' && y.chats === 2 && y3.code === 'relogin' && y3.loginNeeded === true && y.panels() === 2 && sends === 0, '④ …one that finds no sign-in in the folder has asked nobody: that press asks the chat, and without a chat it names the missing sign-in, as a first press does', { y2, y3, chats: y.chats, panels: y.panels(), sends });

  // …and one whose folder cannot be prepared has asked nobody: the chat is asked again, which knows the vendor's wait; without a chat the press goes on
  // to the sign-in's own road, as a first press does
  skew = 0; const v = world(), vid = v.named('Seventh'); v.chat(vid); v.setStore(store(T - 10 * MIN, ...V)); v.reply = body(36, 42, { own: true }); fs.writeFileSync(path.join(v.am.subDir(vid), '.probe-config'), 'made: a file where the folder goes');
  await v.press(vid); wait(); const v2 = await v.press(vid), sent2 = sends; wait(); v.sessions.delete('chat-1'); const v3 = await v.press(vid);
  ok(v2.code === 'old-answer' && v2.rung === 'control' && v.chats === 2 && sent2 === 0 && v3.code === 'read-failed' && v.panels() === 0 && sends === 1, '④ …one that could not even be started asked nobody: that press asks the chat, or the sign-in’s own road where there is none, one ask in all', { v2, v3, chats: v.chats, panels: v.panels(), sent2, sends });
  sends = 0;

  // a turn's figures end the rule of the press, a cap that nobody can date beside them or not
  skew = 0; const c = world(), CAP = quotaModel.laneOfBucket({ scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7) }] }, 'scoped', 'Fable'), capAt = T - 50 * MIN;
  c.chat(null); c.setStore(store(T - 10 * MIN, ...V)); c.reply = body(...V, { list: false }); c.week('__global__'); c.passive('__global__', capAt, 20, 38, { scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7), status: 'allowed' }], scopedFetchedAt: capAt, undatedAt: { [CAP]: capAt } }); c.passive('__global__', T - 3 * MIN, 50, 45);
  const c1 = await c.press('__global__'); skew = 3 * MIN; c.passive('__global__', T + 2 * MIN, 51, 45); const cf = c.file('__global__'), c2 = await c.press('__global__');
  ok(quotaModel.undatedLanes(cf).join() === CAP && c1.old.kind === 'known' && c1.old.at === T - 3 * MIN && c2.rung === 'control' && c2.old.at === T + 2 * MIN && c.panels() === 0, '④ a model cap nobody can date hides neither the time of the plan’s figure nor a turn’s news: the next press asks the chat', { undated: quotaModel.undatedLanes(cf), c1, c2, panels: c.panels() });

  // two rows pressed at once: the second waits for the first one's answer, on either road
  const turns = async (o, look) => {   // in real time: the wait for one's turn ends after five seconds
    skew = 0; const a = world(o), aid = a.named('Fifth'), until = async (f, ms1 = 4000) => { for (const end = performance.now() + ms1; !f() && performance.now() < end;) await new Promise((r) => setTimeout(r, 10)); }, now1 = () => store(Date.now() + 1000, ...V); a.chat(aid); a.setStore(now1()); a.reply = body(...V); a.hold = true;
    const p1 = a.press(aid, {}, false); await until(() => a.held); const p2 = a.press('__global__', {}, false); let ms = performance.now(); await until(() => a.panels(), look); const early = a.panels(), msA = performance.now() - ms; a.hold = false; a.held(); await Promise.all([p1, p2]);
    const b = world(o), bid = b.named('Sixth'); b.chat(bid); b.setStore(now1()); b.reply = body(...V); b.panelHeld(); const q1 = b.press('__global__', {}, false); await until(() => b.panels()); const q2 = b.press(bid, {}, false); ms = performance.now(); await until(() => b.chats, look); const soon = b.chats, msB = performance.now() - ms; b.go(); await Promise.all([q1, q2]);
    return { early, panels: a.panels(), soon, chats: b.chats, ms: Math.max(msA, msB) };
  };

  // one login in two rows: the time that is told is the shown figure's, and the twin's news ends the rule too
  skew = 0; let twin = null; const org = { orgUuid: 'made-org-1' };
  const g = world({ before: (x) => { twin = x.named('Twin'); x.week('__global__'); x.passive('__global__', T - 40 * MIN, 20, 38, org); x.passive(twin, T - 2 * MIN, 50, 45, org); } });
  g.chat(null); g.setStore(store(T - 10 * MIN, ...V)); g.reply = body(...V, { list: false });
  const t1 = await g.press('__global__'); ok(t1.code === 'old-answer' && t1.old.at === T - 2 * MIN && five(g, '__global__') === 30, '④ one login in two rows: the person is told the time of the figure the page shows, the fresher row’s', { t1, own: g.file('__global__').fetchedAt - T });
  skew = 3 * MIN; g.passive(twin, T + 2 * MIN, 52, 45, org); const t2 = await g.press('__global__');
  ok(t2.code === 'old-answer' && t2.rung === 'control' && g.chats === 2 && g.panels() === 0, '④ …and a figure told on the other row since lets the next press ask the chat again', { t2, chats: g.chats, panels: g.panels() });

  // the reds: each road with its judge's word unread, and each rule of the press taken out
  skew = 0;
  const RT = read('src/usage-routes.js'), routesWith = (from, to, tag) => M.write('src/usage-routes.js', anchored(RT, from, to, '④ ' + tag), tag);
  const red = async (o, prep) => { const r = world(o); r.week('__global__'); r.passive('__global__', T - 40 * MIN, 20, 38); r.setStore(store(T - 10 * MIN, ...V)); r.reply = body(...V, { list: false }); if (prep) prep(r); const j = await r.press('__global__'); const f = r.file('__global__'); return { j, age: f ? realNow() - f.fetchedAt : null }; };
  const ENG = M.write('src/server/usage-pool-engine.js', anchored(read('src/server/usage-pool-engine.js'), "      if (told.kind !== 'vendor' || (!told.ours && !told.at)) {   // AN OLD ANSWER", "      told.kind = 'vendor'; told.at = 0; if (false) {   // AN OLD ANSWER", '④ the chat rung without the law'), 'eng-now');
  const RTS = routesWith("  if (told.kind !== 'vendor' || !told.ours) {\n", "  told.kind = 'vendor'; told.at = 0; if (false) {\n", 'routes-now');
  const r1 = await red({ engine: ENG }, (r) => r.chat(null)), r2 = await red({ routes: RTS }), g1 = await red({}, (r) => r.chat(null)), g2 = await red({});
  const lately = (x) => x.age !== null && x.age < 5 * MIN;
  ok(r1.j.success === true && lately(r1) && r2.j.success === true && lately(r2), '④ RED: without the law either road writes a figure ten minutes old as «just now»', { chat: r1, panel: r2 });
  ok(!g1.j.success && !lately(g1) && !g2.j.success && !lately(g2), '④ …where the product dates it by the store, or files nothing', { g1, g2 });
  /** two presses of a named row, 80 s apart, both refused by the vendor; between them, where `turn`, the figures of a turn; then the page's own ask */
  const two = async (o, { turn = false } = {}) => { skew = 0; sends = 0; const r = world(o), rid = r.named('Red'); r.chat(rid); r.setStore(store(T - 10 * MIN, ...V)); r.reply = body(36, 42, { own: true }); r.panelSilent(); await r.press(rid); skew = 80e3;
    if (turn) r.passive(rid, Date.now() - 5e3, 37, 42); const j = await r.press(rid, turn ? { silent: true } : {}); return { code: j.code || null, throttled: j.throttled === true, chats: r.chats, panels: r.panels(), sends }; };
  const p0 = await two({}), p1 = await two({ routes: routesWith('  let panelFirst = !!standing &&', '  let panelFirst = false && !!standing &&', 'no-panel-first') }), p2 = await two({ routes: routesWith("  if ((panelFirst && !notAsked) || (youngAt && none)) return", "  if (false) return", 'ladder-goes-on') });
  ok(p0.chats === 1 && p0.panels === 1 && p0.sends === 0 && p1.chats === 2 && p1.panels === 0 && p2.sends === 1, '④ RED: without the panel first the same chat is asked again; without the end of that press the vendor is asked a second time', { product: p0, chatAgain: p1, ladder: p2 });
  const s0 = await two({}, { turn: true }), s1 = await two({ routes: routesWith('silentTo = (_oldSeen.get(key) || 0) + SILENT_AFTER_OLD_MS', 'silentTo = ((standingOf(key) || {}).at || 0) + SILENT_AFTER_OLD_MS', 'silent-by-standing') }, { turn: true });
  ok(s0.throttled && s0.chats === 1 && !s1.throttled && s1.chats === 2, '④ RED: paced by the press’s rule alone, the page asks by itself right after the next turn', { product: s0, byRule: s1 });
  /** the reading of usage turned off while a press waits for its chat, or for the chat behind a program that is not there */
  const shut = async (o, late = false) => { skew = 0; sends = 0; const r = world(o), rid = r.named('Shut'); let off = false; r.setting = (k) => (off && k === 'accounts.onDemandQuotaRefresh' ? 'off' : undefined); r.chat(rid);
    if (late) { r.setStore(store(T - 10 * MIN, ...V)); r.reply = body(36, 42, { own: true }); await r.press(rid); wait(); r.panelGone(); }
    r.reply = null; r.onAsk = () => { off = true; }; const j = await r.press(rid); return `${j.code} ${j.http || 200} ${r.chats},${r.panels()},${sends}`; };
  const door = [await shut({}), await shut({}, true), await shut({ routes: routesWith('  if (DOOR_CODES.includes(said)) return', '  if (false) return', 'door-unheard') }), await shut({ routes: routesWith(' if (no) return doorShut(no.code);   // that chat', '   // that chat', 'door-late') }, true)];
  ok(door[0] === 'refresh-off 403 1,0,0' && door[1] === 'refresh-off 403 2,0,0', '④ turned off in Settings while a press waits for its chat, or for the chat behind a missing program: the press ends with that word', door);
  ok(door[2] === 'read-failed 200 1,0,1' && door[3] === 'read-failed 200 2,0,1', '④ RED: unheard, the token road asks the vendor all the same', door);
  /** the machine's own panel asks the vendor, and its figure is refused as another week's; the hub reads the row again, five seconds later; and a press when the minute is over, which the vendor refuses */
  const again = async (o) => { skew = 0; const r = world({ ...o, deps: { apiDerivedWindow: () => ({ sevenDay: sec(R7), fiveHour: null, scoped: {} }) } }); r.week('__global__'); r.setStore(store(T - 10 * MIN, 11, 12)); r.panelHeld(R7B); const p = r.press('__global__'); for (let i = 0; i < 4000 && !r.panels(); i++) await new Promise((f) => setTimeout(f, 5));
    r.setStore(store(Date.now(), ...V, { r7: R7B })); r.go(); const j = await p; skew += 5e3; await r.usage.refreshViaCliPanel('__global__'); const soon = r.usage.panelVerdictFor('__global__').code; skew += 70e3; const k = await r.press('__global__'); return `${j.code} ${soon} ${k.code} ${r.panels()} ${five(r, '__global__')}`; };
  const ag = await again({}), agr = await again({ routes: routesWith('  usageAsks().note(ask, told);   // this row', '  // this row', 'panel-unnoted') }), agk = await again({ routes: routesWith('  usageAsks().note(ask, told);   // this row', '  usageAsks().note(ask, told, true);   // this row', 'panel-noted-as-kept') });
  ok(ag === 'not-recorded identity old-answer 3 null' && agr === 'not-recorded store-young old-answer 3 null', '④ a figure its panel’s check refused is this row’s all the same when the program prints it again a moment later; RED: taken for another account’s', { product: ag, red: agr });
  ok(agk === 'not-recorded identity old-answer 3 30', '④ …and as an old answer, once the minute is over, it is not written past that check; RED: remembered as one that was written, the refused figure is filed', { product: ag, red: agk });
  const loose = await turns({ engine: M.write('src/server/usage-pool-engine.js', anchored(read('src/server/usage-pool-engine.js'), 'const wait = opts && opts.waited ? null : usageAsks.turn(key);', 'const wait = null;', '④ the chat’s ask out of turn'), 'eng-out-of-turn'), routes: routesWith('if (!probeConfigDir) await usageAsks().turn(key);', '', 'panel-out-of-turn') }, 4000);
  ok(loose.early === 1 && loose.soon === 1, '④ RED: out of turn, both rows ask over the one store at once', loose);
  const inTurn = await turns({}, Math.min(2000, loose.ms * 3 + 50));   // looked at three times as long as the road out of turn took here, on this machine
  ok(inTurn.early === 0 && inTurn.panels === 1 && inTurn.soon === 0 && inTurn.chats === 1, '④ two rows pressed at once: a panel waits for the chat’s answer, a chat’s ask for the panel’s — the store holds one row’s figures at a time', inTurn);
  https.request = request0; skew = 0;
}
Date.now = realNow;

// ── ⑤ the sentences ─────────────────────────────────────────────────────────
{
  const { refreshAnswerWords, REFRESH_WORD_KEYS, REFRESH_ANSWER_CODES } = await import(path.join(REPO, 'src/lib/account-wall-words.js'));
  const say = (old) => refreshAnswerWords({ error: 'x', code: 'old-answer', old }, { name: 'Work' });
  const known = say({ kind: 'known', at: T - 10 * MIN }), unsure = say({ kind: 'unsure', at: T - 10 * MIN }), none = say({ kind: 'unsure', at: 0 }), unknown = say({ kind: 'unknown', at: 0 });
  ok(/^Work: Anthropic gave no new figure just now; the one shown is from .*\d.*\.$/.test(known.text) && /^Work: no figure that is certainly new came back; the one shown is from .*\d.*\.$/.test(unsure.text)
    && none.text === 'Work: no figure that is certainly new came back.' && unknown.text === 'Work: it is not known when the figure shown was read; it may be old.', '⑤ each kind has its sentence, with the figure’s time where one is known', { known, unsure, none, unknown });
  ok([known, unsure, none, unknown].every((x) => x.type === null && x.door === null) && REFRESH_ANSWER_CODES.includes('old-answer'), '⑤ …and none is drawn as an error');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keys = REFRESH_WORD_KEYS.filter((k) => /certainly new|gave no new figure|figure shown was read/.test(k));
  ok(keys.length === 4 && keys.every((k) => zh.includes(JSON.stringify(k) + ': ') && ja.includes(JSON.stringify(k) + ': ')), '⑤ …in Chinese and Japanese too', keys);
  const loud = await import(M.write('src/lib/account-wall-words.js', anchored(read('src/lib/account-wall-words.js'), "old.kind === 'known' ? 'known' : 'unsure';", "'known';", '⑤ every kind as known'), 'words-loud'));
  ok(/Anthropic gave no new figure/.test(loud.refreshAnswerWords({ error: 'x', code: 'old-answer', old: { kind: 'unsure', at: T } }, { name: 'Work' }).text), '⑤ RED: a page that takes every kind as known says of Anthropic what nobody knows');

  // THE POPUP ITSELF, drawn over a page stub: each window says «not known since when» for itself, and gives no age there
  const MU = await import(path.join(REPO, 'src/lib/usage-meter.js'));
  const els = {}, soft = (o) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : (typeof k === 'symbol' ? undefined : () => null)) });
  const el = (id) => (els[id] = els[id] || soft({ id, innerHTML: '', classList: { toggle() { }, add() { }, remove() { }, contains: () => false }, style: { setProperty() { }, removeProperty() { } }, dataset: {}, appendChild() { }, remove() { }, closest: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, setAttribute() { }, getAttribute: () => null }));
  const NAMES = ['document', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia'], keep = NAMES.map((k) => globalThis[k]);
  Object.assign(globalThis, { requestAnimationFrame: () => 0, cancelAnimationFrame() { }, getComputedStyle: () => ({ getPropertyValue: () => '' }), matchMedia: () => ({ matches: false, addEventListener() { } }),
    document: { getElementById: (id) => el(id), querySelectorAll: () => [], querySelector: () => null, addEventListener() { }, createElement: () => el('made-' + Math.random()), body: el('body'), documentElement: el('html') } });
  class App { }
  let drawn = null, popup = null, err = null;
  try {
    MU.installUsageMeter(App, {});
    drawn = (reading) => { for (const k of Object.keys(els)) delete els[k]; const app = new App();
      Object.assign(app, { _accounts: { accounts: [], defaultAccountId: null }, _usageGlobal: { loggedIn: true, email: 'made@example.invalid' }, _usageAcctSel: '__global__', _usageAcctSelCodex: 'auto', _accountUsage: {}, _codexAccountUsage: {}, _usageCodexGlobal: {}, _codexRateLimit: null,
        _rateLimit: reading, _usageEstimates: {}, _resetClaims: {}, _usageLogins: {}, settings: { get: () => 'manual' }, _usageRowsHtml: null, _usageSecHtml: null, _usageChipHtml: null });
      popup = app; app._renderUsage(); return String((els['usage-popup'] || {}).innerHTML || ''); };
    const at = Date.now() - 2 * H, reading = (more) => ({ fetchedAt: at + 1, source: 'control', fiveHour: { utilization: 0.4, resetsAt: sec(R5), measuredAt: at + 1 }, sevenDay: { utilization: 0.59, resetsAt: sec(R7), measuredAt: at - 2 * H }, scopedWeekly: [], ...more });
    const n = (h) => h.split('Not known since when').length - 1;
    const one = drawn(reading({ undatedAt: { 'plan:5h': at + 1 } })), plain = drawn(reading({}));
    ok(quotaModel.isUndated(reading({ undatedAt: { 'plan:5h': at + 1 } }), 'plan:5h') && n(one) === 2 && !/Updated /.test(one) && /read [^<]* ago/.test(one), '⑤ the popup: the window nobody can date says so and names no age, the row’s head too; the week beside it keeps «read … ago»', { said: n(one), head: one.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500) });
    const capOnly = drawn(reading({ scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7) }], scopedFetchedAt: at - H, undatedAt: { [quotaModel.laneOfBucket({ scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7) }] }, 'scoped', 'Fable')]: at - H } }));
    ok(n(capOnly) === 1 && /Updated /.test(capOnly), '⑤ …a model cap nobody can date says it at its own row alone: the row’s head keeps its time', { said: n(capOnly), head: capOnly.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500) });
    ok(n(plain) === 0 && /Updated /.test(plain), '⑤ …and a reading whose time is known never says it', { said: n(plain) });
    // the page's own ask (its popup opened) says that it is the page's: the route paces that one after an old answer
    const asks = async (usage) => { const sent = [], fetch0 = globalThis.fetch; globalThis.fetch = async (url, o) => { sent.push([String(url), o && o.body ? JSON.parse(o.body) : null]); return { ok: true, status: 200, json: async () => null }; };
      try { class Own { } usage.installUsageMeter(Own, {}); const a = Object.assign(new Own(), popup, { settings: { get: () => 'auto' }, _quotaAutoPace: null }); a._maybeAutoRefreshQuota(); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); } finally { globalThis.fetch = fetch0; }
      return sent.filter(([u]) => /usage\/refresh$/.test(u)).map(([, b]) => b); };
    const own = await asks(MU), mute = await asks(await import(M.write('src/lib/usage-meter.js', anchored(read('src/lib/usage-meter.js'), '...(silent ? { silent: true } : {})', '', '⑤ the page’s own ask not told apart'), 'meter-mute')));
    ok(own.length === 1 && own[0].silent === true && own[0].account === '__global__' && mute.length === 1 && mute[0].silent === undefined, '⑤ the page’s own ask says that nobody pressed; RED CONTROL: a page that does not say so', { own, mute });
    // the roster's row: its age is the plan's
    const MAG = await import(path.join(REPO, 'src/lib/manage-agents.js')); class Roster { } MAG.installManageAgents(Roster, {});
    const age = (r) => { const h = new Roster()._acctUsageHtml(r); return [(/ data-old="([^"]*)"/.exec(h) || ['', ''])[1], ...[...h.matchAll(/<b class="acct-donut-pct">([^<]*)</g)].slice(0, 2).map((m) => m[1])]; }, cap = { scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7) }], scopedFetchedAt: at - H, undatedAt: { [quotaModel.laneOfBucket({ scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: sec(R7) }] }, 'scoped', 'Fable')]: at - H } };
    const ages = [age(reading({ undatedAt: { 'plan:5h': at + 1 } })), age(reading(cap)), age(reading({}))];
    ok(ages[0][0].startsWith('It is not known when this figure was read; it may be old.') && ages[0].slice(1).length === 2 && ages[0].slice(1).every((x) => x.startsWith('≈')) && String(ages[1].slice(1)) === String(ages[2].slice(1)) && ages.slice(1).every((a) => !/not known when/.test(a[0])), '⑤ the roster: a plan window nobody can date is «about» in its figures, and that nobody knows since when is said at the head of the row\'s «…»; a model cap nobody can date leaves the plan its age', ages);
    ok(read('src/lib/session-lifecycle.js').includes("quotaModel.isUndated(u, 'plan')") && /\.acct-refresh-err\.acct-refresh-told \{ white-space: normal;/.test(read('public/style.css')) && read('src/lib/manage-agents.js').includes("noNew ? { cls: 'acct-refresh-told', text: msg }") && read('src/lib/manage-agents.js').includes('el.className = `acct-refresh-err ${x.cls}`'), '⑤ …the New Session list by the same rule, and the row’s note, which ends with the time, wraps');
  } catch (e) { err = e; }
  NAMES.forEach((k, i) => { globalThis[k] = keep[i]; });
  ok(!err, '⑤ …the popup was drawn', err && String(err.stack || err).slice(0, 400));
  const { acctProbeNote } = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const note = (old) => (acctProbeNote({ probeEligibility: 'probeable', probe: { at: T, ok: false, why: 'x', oldAt: T, ...(old ? { old } : {}) } }) || {}).text;
  ok(/^The last read brought no new figure/.test(note('known')) && /certainly new/.test(note('unsure')) && /certainly new/.test(note('unknown')) && /^Last probe failed/.test(note(null)), '⑤ the account’s row says the kind too, and a failed read after it is a failed read', [note('known'), note('unsure'), note(null)]);
}

// ── ⑥ a window at 1 % is 1 % ────────────────────────────────────────────────
{
  const p = parsed({ ...body(1, 7), model_scoped: [{ display_name: 'Fable', utilization: 1, resets_at: iso(R7) }] });
  ok(p.fiveHour.utilization === 0.01 && p.fiveHour.status === 'allowed' && p.sevenDay.utilization === 0.07 && p.scopedWeekly[0].utilization === 0.01, '⑥ right after its reset a window at 1 % is read as 1 %, never as full', p);
  const over = ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: { five_hour: { used_percentage: 104, resets_at: sec(R5) } } }), frac = ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: { five_hour: { utilization: 0.31, resets_at: sec(R5) } } });
  ok(over.fiveHour.utilization === 1.04 && over.fiveHour.status === 'limited' && frac.fiveHour.utilization === 0.31, '⑥ …104 % used is over full, and a reply in fractions reads as before', { over: over.fiveHour, frac: frac.fiveHour });
  const guess = M.load('src/adapters/claude-code.js', anchored(read('src/adapters/claude-code.js'), 'iso(w) || (w.resets_at == null && isoReply) || u > 1 ? u / 100 : u;', 'u > 1 ? u / 100 : u;', '⑥ the scale guessed from the number'), 'adapter-guess');
  ok(guess.ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: body(1, 7) }).fiveHour.status === 'limited', '⑥ RED: the scale guessed from the number calls it full');
}

// ── ⑦ one login in two rows; a paired machine's late report ─────────────────
{
  const CAP = require(path.join(REPO, 'src/rate-limit-capture.js'));
  const ev = CAP.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.52, resetsAt: sec(R5) } });
  let folders = 0;
  const twoRows = (cap, twinFive = 0.5) => {
    const cacheDir = scratchDir(`usage-answer-rows-${++folders}`);
    const put = (key, at, u5, u7) => usageWrite.writeCacheObject({ cacheDir, key, measuredAt: at, source: 'control', familyOf: familyOfScopedBucket, backend: 'claude', obj: { fetchedAt: at, source: 'control', fiveHour: { utilization: u5, resetsAt: sec(R5) }, sevenDay: { utilization: u7, resetsAt: sec(R7) }, scopedWeekly: [] } });
    put('row', T - 3 * H, 0.1, 0.3); put('twin', T - H, twinFive, 0.44);
    cap.captureRateLimitEvent({ cacheDir, key: 'row', identityIds: ['row', 'twin'], ownIds: ['row', 'twin'], ev, now: T });
    const lanes = quotaModel.lanesOfReading(usageWrite.readCacheObject(cacheDir, 'row')); return (l) => lanes.find((x) => x.lane === l) || {};
  };
  const g = twoRows(CAP);
  ok(g('plan:5h').at === T && g('plan:5h').usedPct === 52 && g('plan:7d').usedPct === 44 && g('plan:7d').at === T - H, '⑦ a report that names one window dates that one alone: the week carried from the login’s other row keeps that row’s time', { five: g('plan:5h'), week: g('plan:7d') });
  ok(twoRows(CAP, 0.52)('plan:5h').at === T, '⑦ …and the window it names is dated by the report also where the other row held the very same figure', { five: twoRows(CAP, 0.52)('plan:5h') });
  const blind = M.load('src/rate-limit-capture.js', anchored(read('src/rate-limit-capture.js'), 'const spreadFrom = base && baseId !== key ? base : null;', 'const spreadFrom = null;', '⑦ the other row’s time not carried'), 'capture-blind');
  ok(twoRows(blind)('plan:7d').at === T, '⑦ RED: without it an hour-old week is dated now');

  const L = require(path.join(REPO, 'src/record-lateness.js'));
  const rec = (at) => ({ type: 'assistant', timestamp: iso(at) }), feed = (list) => list.reduce((c, [at, arrived]) => L.observe(c, rec(at), arrived, { remote: true }).clock, null);
  const behind = feed([[T - 62 * MIN - 90e3, T - 62 * MIN], [T - 60 * MIN - 90e3, T - 60 * MIN], [T - 12 * MIN - 90e3, T]]);   // its clock is 90 s behind, as two records minutes apart have shown; the third waited 12 minutes on the way
  ok(L.lateBy(behind, { type: 'rate_limit_event' }, T + 5) === 12 * MIN, '⑦ a paired machine whose clock is behind: a report is as late as its stamped neighbour says, less what is known of that clock', { late: L.lateBy(behind, {}, T + 5), clock: behind });
  ok(L.lateBy(feed([[T - 90e3, T]]), {}, T) === 90e3 && L.lateBy(null, {}, T) === 0 && L.lateBy(feed([[T + 5 * MIN - 60e3, T - 60e3], [T + 5 * MIN, T]]), {}, T) === 0, '⑦ …one record alone: by its stamp as it says it; no record: its arrival; a clock ahead: its arrival, never later');
  const drain = feed([[T - 40 * MIN, T - 300], [T - 30 * MIN, T - 200], [T - 20 * MIN, T - 100]]);
  ok(L.lateBy(drain, {}, T) === 20 * MIN - 100 && L.lateBy(null, {}, T, { ahead: () => T - 12 * MIN }) === 12 * MIN && L.lateBy(drain, rec(T - 7 * MIN), T) === 7 * MIN && L.lateBy(drain, {}, T, { ahead: () => T - 3 * MIN }) === 20 * MIN - 100 && L.lateBy(drain, {}, T, { ahead: () => T - 30 * MIN }) === 30 * MIN, '⑦ …a backlog that drains in one second is no slow clock; a report at the head of its chunk is as late as the next record in it; between two, as the older one; one with a stamp by its own', { late: L.lateBy(drain, {}, T), ahead: L.lateBy(drain, {}, T, { ahead: () => T - 3 * MIN }) });
  const N = 105, slow = Array.from({ length: N }, (_, i) => [T - 70e3 + i * 670 - (600e3 - i * 4300), T - 70e3 + i * 670]), left = 600e3 - (N - 1) * 4300, lastIn = slow[N - 1][1];
  ok(L.lateBy(feed(slow), {}, lastIn) === left, '⑦ …nor is one that takes more than a minute to drain, each record a little less late than the one before', { late: L.lateBy(feed(slow), {}, lastIn), left });
  const engineOf = (file = 'src/server/usage-pool-engine.js') => {
    const { create } = require(file.startsWith('/') ? file : path.join(REPO, file));
    const root = scratchDir(`usage-answer-late-${++folders}`), cacheDir = path.join(root, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const acct = { id: 'sub-r', name: 'R', type: 'subscription' };
    const eng = create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: new Map(), wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting() { return undefined; },
      getAccounts: () => ({ get: (k) => (k === acct.id ? acct : null), list: () => ({ accounts: [acct] }), poolCurrentFor() { return null; }, poolCurrent() { return null; }, poolMembers() { return []; }, subCredsPath: (k) => path.join(root, 'nope', k), sessionPoolLinkPath: () => path.join(root, 'nope-link') }),
      getHosts() { return null; }, getUsageHistory() { return null; }, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null });
    /** a report on `s` → how old the row's file calls it, in minutes */
    let told = 0;
    const report = (s) => { eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: (52 + told++) / 100, resetsAt: sec(R5) } }); const f = usageWrite.readCacheObject(cacheDir, 'sub-r'); return f ? Math.round((Date.now() - f.fetchedAt) / MIN) : null; };
    return { eng, report, session: (host, more = {}) => ({ backend: 'claude', mode: 'chat', host, _webuiId: 'late-1', _accountId: 'sub-r', ...more }) };
  };
  const drive = (host, file, late = 12 * MIN) => { const e = engineOf(file), s = e.session(host, { _recordClock: feed([[realNow() - 60 * MIN, realNow() - 60 * MIN], [realNow() - late, realNow()]]) }), age = e.report(s); return { age, heard: s._usageHeard || null }; };
  const far = drive('host-1'), here = drive(null, undefined, L.LATE_MS - 1000);
  ok(far.age === 12 && here.age === 0, '⑦ through the engine: the paired machine’s report that came 12 minutes late is dated 12 minutes ago; this machine’s, as late as its bound lets it be, is dated now', { far, here });
  const arrival = drive('host-1', M.write('src/server/usage-pool-engine.js', anchored(read('src/server/usage-pool-engine.js'), 'recordLateness.lateBy(clockOf(session), msg, tW, { ahead: session._peekStamp })', '0', '⑦ dated by its arrival'), 'eng-arrival'));
  ok(arrival.age === 0, '⑦ RED: without its own time the same report is dated now', arrival);
  ok(!!far.heard && !!far.heard['5h'] && far.heard['5h'].key === 'sub-r' && far.heard['5h'].u === 0.52, '⑦ …and the conversation keeps what it heard, on which row', far.heard);
  // how far a machine's clock is behind is the machine's: a new conversation there starts from what the others have shown
  const M5 = 5 * MIN, five = (host) => { const e = engineOf(), a = e.session('host-2'), b = e.session(host, { _webuiId: 'late-2', _peekStamp: () => Date.now() - M5 }); let on = 0; Date.now = () => realNow() + on;
    try { for (on = 0; on <= 2 * MIN; on += 2 * MIN) e.eng.noteStreamRecord(a, rec(Date.now() - M5)); on = 3 * MIN; return e.report(b); } finally { Date.now = realNow; } };
  const sameMachine = five('host-2'), otherMachine = five('host-3');
  ok(sameMachine === 0 && otherMachine === 5, '⑦ a machine whose clock is five minutes behind, as one conversation has shown: the very first report of the next one there is dated now; on a machine nothing is known of, by its stamp', { sameMachine, otherMachine });
  // …and a clock that is set right: the conversation that shows it speaks for the quiet one too, whose old word does not come back
  const right = () => { const e = engineOf(), a = e.session('host-4'), b = e.session('host-4', { _webuiId: 'late-2' }), out = []; let on = 0; Date.now = () => realNow() + on;
    try { e.eng.noteStreamRecord(a, rec(Date.now() + M5)); for (on = MIN; on <= 3 * MIN; on += 2 * MIN) e.eng.noteStreamRecord(b, rec(Date.now())); on = 10 * MIN; e.eng.noteStreamRecord(a, rec(Date.now())); out.push(e.report(a)); on = 11 * MIN;
      const n = e.session('host-4', { _webuiId: 'late-3', _peekStamp: () => Date.now() }); out.push(e.report(n)); return out.join(); } finally { Date.now = realNow; } };
  const set = right(); ok(set === '0,0', '⑦ …a clock that ran ahead and was set right: one conversation shows it for all of them, and a quiet one’s old word does not come back', set);
}

console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
