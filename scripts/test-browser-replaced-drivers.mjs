#!/usr/bin/env node
// 主开发 r15380 (4) / r15887: A REPLACED DRIVER IS ENDED. On a named profile more than one browser driver of ONE session can stand: one serves
// it, the others are reachable by no command and run on beside the person's work until the profile's browser ends. The keeper's census ends
// them — hard, by number and start; who serves is the process that takes a connection to the session's own socket, read off the kernel. The
// browser, its tabs and what was typed under such an end were read on the real driver (box row 3807); this suite drives the hub's half. A law's
// red stands beside it: a patched copy with the one line changed, over the same scene.
//   A  the PURE verdict: which sessions are judged, what keeps them, whom the answer names; two censuses in a row, one session a census; the
//      journal's line
//   B  THE CENSUS OVER A PLANTED TABLE (no process is it: every end goes to the suite's own hand): the hub's first minute, a profile set aside,
//      a command that is out, a page size that was set, a recorded profile, a browser not proven to live, another VibeSpace's driver, another profile's, a session
//      whose server is not told, a table not read, one that does not end, an end that fails; and what changes between the answer and the signal
//   THE READINGS off a process tree the suite makes (another network, two command sockets, no kernel tables at all), and who serves over a socket
//      of its own: the wait for a slow one reads the tables ever more seldom
//   C  THE CENSUS OVER PROCESSES THAT ONLY STAND THERE (small node children with the driver's name, its two sockets and its files): the replaced
//      one is ended by the hard signal and the present one's files, process and answer stay; the soft signal takes them (red); one a live view
//      or a command stands on is kept until they let go; a serving one that takes no connection ends none; where none stands none comes.
//      Each census there is A LOOK that may say nothing on a loaded machine: the scenes look again until two in a row named the same one (`dueEnd`)
// No word is put to a driver and no program is started by any of it: counted over every scene. THE FENCE: the process table is read over the
// suite's own children and itself alone (daemonRows' `pids`); a signal reaches a child it holds or none. No browser, no driver, no hub; port 0
// on the loopback.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const O = require('../src/browser-orphans.js'), F = require('../src/browser-facts.js'), K = require('../src/server/browser-keeper.js');
const { ok, report } = checker();
const Js = JSON.stringify, MIN = 60000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(10); } return !!(await f()); };
const ROOT = scratch('replaced-drivers');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const kids = [], keepers = [];
const endAll = () => { for (const k of keepers.splice(0)) { try { k.shutdown(); } catch { /* shut */ } } for (const c of kids) { try { c.kill('SIGKILL'); } catch { /* gone */ } } };
process.on('exit', () => { endAll(); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* none */ } });

/** A red control's edit: its anchor stands in the product exactly once, else the copy is not the control it says (a red row by name). */
function editAnchor(text, from, to, file) {
  const n = text.split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${Js(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return text.replace(from, () => to);
}
const M = mutantCopies('browser-replaced-drivers', REPO);
const copyOf = (file) => { const src = fs.readFileSync(path.join(REPO, file), 'utf8'); return (tag, from, to) => M.load(file, editAnchor(src, from, to, file), tag); };
const pureOf = copyOf('src/browser-orphans.js'), keeperOf = copyOf('src/server/browser-keeper.js'), factsOf = copyOf('src/browser-facts.js');

// ═══ A — THE PURE HALF ═══
console.log('— A: the pure verdict, its count, its line');
const NONE = 4200000;   // above the kernel's own bound for a process number (2^22): no process is one of these
const NS = 'vs-bp-000000a1', S1 = 'vs-bk-000000b1', S2 = 'vs-bk-000000b2', D = (n) => ({ pid: NONE + n, starttime: 70 + n });
const AT = (ns = NS, session = S1, root = '/r') => `${root}/namespaces/${ns}/run/${session}.sock`;
const TIE = (x = {}) => ({ read: true, at: AT(), streams: 0, taken: [], loose: 0, ...x });
const T = (by = {}) => new Map([1, 2, 3].map((n) => [NONE + n, TIE(by[n])]));
const says = (n, file = n) => ({ pid: NONE + n, filePid: file === null ? null : NONE + file });
const BASE = { session: S1, namespace: NS, drivers: [D(1), D(2)], lives: true, ties: T(), answer: says(2) };
const ROWS = [   // [the case, what differs, the act, the replaced ones by number]
  ['two of one session', {}, 'candidate', [1]],
  ['three of one session', { drivers: [D(1), D(2), D(3)] }, 'candidate', [1, 3]],
  ['one driver', { drivers: [D(2)] }, 'keep'],
  ["the hub's first minute", { young: true }, 'keep'],
  ['a profile set aside', { held: true }, 'keep'],
  ['a profile being started, stopped or switched', { busy: true }, 'keep'],
  ['a browser not proven to live', { lives: false }, 'keep'],
  ['a command of the session out', { commandOut: true }, 'keep'],
  ['a page size that was set', { sized: true }, 'keep'],
  ['a recorded profile', { recorded: true }, 'keep'],
  ['who stands on them not read yet', { ties: undefined, answer: undefined }, 'look'],
  ['that reading failed', { ties: null }, 'keep'],
  ['one of them not read', { ties: T({ 1: { read: false } }) }, 'keep'],
  ['one of them listens at another place', { ties: T({ 1: { at: AT(NS, S1, '/other') } }) }, 'keep'],
  ["both listen at another session's place", { ties: T({ 1: { at: AT(NS, S2) }, 2: { at: AT(NS, S2) } }) }, 'keep'],
  ['a command out in the replaced one', { ties: T({ 1: { taken: ['5'] } }) }, 'keep'],
  ['a command out in the serving one', { ties: T({ 2: { taken: ['5'] } }) }, 'keep'],
  ['a connection none of them has taken yet', { ties: T({ 2: { loose: 1 } }) }, 'keep'],
  ['a view on the serving one', { ties: T({ 2: { streams: 1 } }) }, 'candidate', [1]],
  ['a view on the replaced one', { ties: T({ 1: { streams: 1 } }) }, 'candidate', []],
  ['of three, a view on one replaced one', { drivers: [D(1), D(2), D(3)], ties: T({ 1: { streams: 1 } }) }, 'candidate', [3]],
  ['who serves not read yet', { answer: undefined }, 'ask'],
  ['who serves not told', { answer: null }, 'keep'],
  ['a third one serves', { answer: says(3) }, 'keep'],
  ["the session's pid file names the other one", { answer: says(2, 1) }, 'keep'],
  ["the session's pid file not read", { answer: says(2, null) }, 'keep'],
  ["the serving one's start not read", { drivers: [D(1), { ...D(2), starttime: null }] }, 'keep'],
  ["a replaced one's start not read", { drivers: [{ ...D(1), starttime: null }, D(2), D(3)] }, 'candidate', [3]],
];
const wrong = (V) => ROWS.filter(([, x, act, gone = []]) => { const v = V.replacedVerdict({ ...BASE, ...x }); return v.act !== act || Js(v.replaced.map((d) => d.pid - NONE)) !== Js(gone) || (act === 'ask' && v.at !== AT()); }).map(([label]) => label);
ok(Js(wrong(O)) === '[]', `the verdict's table holds (${ROWS.length} cases)`, wrong(O));
for (const [tag, from, to, red] of [
  ['young', "  if (young) return no('this hub has just started');\n", '', ["the hub's first minute"]],
  ['held', "  if (held) return no('its profile is set aside: the person decides on its row');\n", '', ['a profile set aside']],
  ['busy', "  if (busy) return no('its profile is being started, stopped or switched');\n", '', ['a profile being started, stopped or switched']],
  ['lives', "  if (!lives) return no(\"its profile's browser is not proven to live: the other judgement's\");\n", '', ['a browser not proven to live']],
  ['command', "  if (commandOut) return no('a command of its session is out');\n", '', ['a command of the session out']],
  ['sized', "  if (sized) return no('a page size was set on its browser: it may go with the driver that set it');\n", '', ['a page size that was set']],
  ['recorded', "  if (recorded) return no('its profile is recorded: a recording runs inside the driver it was started in');\n", '', ['a recorded profile']],
  ['not-read', 'on.some((x) => !x.tie || !x.tie.read)', 'on.some((x) => !x.tie)', ['one of them not read']],
  ['two-places', "  if (on.some((x) => x.tie.at !== at)) return no('its drivers listen at two places');\n", '', ['one of them listens at another place']],
  ['own-place', "  if (!String(at).endsWith(`/namespaces/${namespace}/run/${session}.sock`)) return no(\"its drivers do not listen at the session's own place\");\n", '', ["both listen at another session's place"]],
  ['taken', 'x.tie.taken.length || x.tie.loose', 'x.tie.loose', ['a command out in the replaced one', 'a command out in the serving one']],
  ['loose', 'x.tie.taken.length || x.tie.loose', 'x.tie.taken.length', ['a connection none of them has taken yet']],
  ['watched', ' && !x.tie.streams', '', ['a view on the replaced one', 'of three, a view on one replaced one']],
  ['no-answer', "  if (!answer || !Number.isInteger(answer.pid)) return no('which driver serves it could not be told');\n", '  if (!answer) answer = { pid: drivers[1].pid, filePid: drivers[1].pid };\n', ['who serves not told']],
  ['a-third', 'const serving = drivers.find((d) => d.pid === answer.pid);', 'const serving = drivers.find((d) => d.pid === answer.pid) || drivers[1];', ['a third one serves']],
  ['pid-file', "  if (answer.filePid !== answer.pid) return no(\"the session's pid file names another driver than the one that serves it\");\n", '', ["the session's pid file names the other one", "the session's pid file not read"]],
  ['start', 'if (!serving || serving.starttime == null) return no(', 'if (!serving) return no(', ["the serving one's start not read"]],
]) { const w = wrong(pureOf(tag, from, to)); ok(Js(w) === Js(red), `RED (the verdict without that line): ${red.join(' · ')}`, w); }

const L = (n, namespace, session) => ({ d: { ...D(n), env: {} }, lease: { profileId: namespace.slice(3), namespace, session } });
const LEASES = [L(1, NS, S1), L(2, NS, S1), L(3, NS, S2), L(4, 'vs-bp-000000a2', S1)];
const crowds = (V) => V.crowdedSessions(LEASES).map((s) => [s.namespace, s.session, s.drivers.map((d) => d.pid - NONE)]);
ok(Js(crowds(O)) === Js([[NS, S1, [1, 2]]]), 'a session is one namespace AND one session: another session of the profile and the same conversation on another profile are not beside it', crowds(O));
const byName = crowds(pureOf('by-session', '`${x.lease.namespace}\\0${x.lease.session}`', '`${x.lease.session}`'));
ok(Js(byName) === Js([[NS, S1, [1, 2, 4]]]), "RED (keyed by the session's name alone): the driver of the same conversation on ANOTHER profile stands among them", byName);

const f = (n, serving, ids) => ({ key: `k${n}`, session: `s${n}`, serving, replaced: ids.map(D) });
const steps = (V, ...censuses) => { let seen = new Map(); return censuses.map((found) => { const r = V.replacedStep(seen, found); seen = r.seen; return r.ripe ? [r.ripe.session, r.ripe.replaced.map((d) => d.pid - NONE)] : null; }); };
const A1 = f(1, 'x', [1]), A2 = f(2, 'y', [2, 3]);
const STEPS = { 'the second census in a row': [[A1], [A1]], 'another one serves by then': [[A1], [f(1, 'z', [1])]], 'not found in between': [[A1], [], [A1]], 'one session a census': [[A1, A2], [A1, A2], [A2]], 'only the ones found before': [[A1], [f(1, 'x', [1, 4])]] };
const stepsOf = (V) => Object.fromEntries(Object.entries(STEPS).map(([k, c]) => [k, Js(steps(V, ...c))]));
const WANT = { 'the second census in a row': '[null,["s1",[1]]]', 'another one serves by then': '[null,null]', 'not found in between': '[null,null,null]', 'one session a census': '[null,["s1",[1]],["s2",[2,3]]]', 'only the ones found before': '[null,["s1",[1]]]' };
const off = (V) => { const r = stepsOf(V); return Object.keys(WANT).filter((k) => r[k] !== WANT[k]); };
ok(off(O).length === 0, 'two censuses in a row under the same serving one, one session a census, and only the drivers found both times', stepsOf(O));
{
  const once = off(pureOf('at-once', 'f.replaced.filter((d) => seen.get(`${d.pid}:${d.starttime}`) === f.serving)', 'f.replaced'));
  ok(once.includes('the second census in a row') && once.includes('not found in between') && once.includes('only the ones found before'), 'RED (no count): a driver seen once is ended', once);
  const any = off(pureOf('any-serving', 'seen.get(`${d.pid}:${d.starttime}`) === f.serving', 'seen.has(`${d.pid}:${d.starttime}`)'));
  ok(Js(any) === Js(['another one serves by then']), 'RED (whoever serves): one counts on while the serving driver changed', any);
  const all = off(pureOf('all-sessions', 'if (!ripe && again.length) ripe = { ...f, replaced: again };', 'if (again.length) ripe = { ...f, replaced: [...(ripe ? ripe.replaced : []), ...again] };'));
  ok(Js(all) === Js(['one session a census']), 'RED (every ripe session at once): two sessions lose theirs in one census', all);
}
const line = O.replacedLine({ pid: 77, session: S1, why: 'another driver serves its session now', result: 'ended' }), odd = O.replacedLine({ pid: 77, session: '/home/x\nword', why: 'w', result: 'r' });
ok(line === `the replaced driver pid 77 of session ${S1}: another driver serves its session now — ended` && odd === 'the replaced driver pid 77 of session ?: w — r', "the journal's line: the number, the session's id and the reason; a session in none of the hub's own shapes is never printed", { line, odd });

// ═══ THE KEEPER's WORLD ═══
const P1 = 'bp-000000a1', P2 = 'bp-000000a2', KEY = 'bk-000000b1', KEY2 = 'bk-000000b2', KID = `${KEY}.1`, LABEL = 'Ada work';
const ME = { pid: process.pid, starttime: F.procStart(process.pid) };   // a browser that LIVES: this suite's own process, read, never signalled
let programs = 0;   // every program any keeper of this suite asked for (the driver's CLI is the only one it has)
/** One keeper with a named profile whose browser lives and a conversation's lease of it. `rowsOf(plain)` = a planted table (its browser NONE's own
 *  row) with planted ties (`w.ties[n]` = what differs for the driver numbered n) and `answerOf({ at, pids })` = who serves (the last one unless
 *  said); without it the REAL readers over `w.own` (`facts`' own; `w.boundMs`: two dozen children start at once here, so the wait for one to take a connection is long, save at the one census over a halted one; `rowAs` = what differs in the real table's rows). `w.between(w)` runs once, as the ties are read for the THIRD time: beside the signal of the second census. `endAs(n)` = the end's answer over
 *  a planted table. `aged: false` = the hub's age as the product reads it itself. `w.census(ms)` = the clock and the hub's age forward, one census → the numbers it ended and reported. */
let nW = 0;
const LAST = ({ pids }) => says(Math.max(...pids) - NONE);
async function world(Kmod, tag, { rowsOf = null, answerOf = LAST, endAs = () => 'ended', browserStart = 70, facts = F, aged = true, rowAs = null } = {}) {
  const dataDir = path.join(ROOT, `w${nW++}-${tag}`), home = path.join(dataDir, 'home'), cfg = path.join(dataDir, 'browser-env'), plain = path.join(cfg, 'machine.json');
  fs.mkdirSync(cfg, { recursive: true }); fs.mkdirSync(home);
  const asks = [], lines = [], ended = [], w = { asks, lines, ended, plain, own: [], rows: rowsOf ? rowsOf(plain) : null, ties: {}, reads: 0, between: null, boundMs: 15000 };
  const log = { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error: (l) => lines.push(String(l)) }, env = { PATH: path.join(ROOT, 'nobin'), HOME: home };
  const execFileImpl = (bin, args, opts, cb) => { programs++; setImmediate(() => cb(new Error('no program in this suite'), '', '')); };
  const planted = {
    driverTies: async (pids) => { if (++w.reads === 3 && w.between) w.between(w); if (w.ties === null) throw new Error('its table cannot be read'); return new Map(pids.map((pid) => { const x = w.rows.find((r) => r.pid === pid); return [pid, x ? TIE({ at: AT(x.env.AGENT_BROWSER_NAMESPACE, x.env.AGENT_BROWSER_SESSION), ...(w.ties[pid - NONE] || {}) }) : { read: false, at: null, streams: 0, taken: [], loose: 0 }]; })); },
    whoServes: async (qs) => { const r = qs.map((q) => { asks.push(q.pids.map((p) => p - NONE)); return answerOf(q); }); return r; },
    endIdentity: async (pid, st, o = {}) => { const r = endAs(pid - NONE); ended.push([pid - NONE, st, o.hard === true, o.heldNow ? o.heldNow() : null, r]); if (r === 'ended') w.rows = w.rows.filter((x) => x.pid !== pid); return r; },
  };
  // the real readers, each reading noted as it came (copied: a red copy writes over the map it is handed)
  const seen = { ties: [], told: [] }, real = {
    driverTies: async (pids) => { const t = await F.driverTies(pids); seen.ties.push([...t.values()].map((x) => (!x.read ? 'not read' : x.taken.length || x.loose ? 'a connection on it' : '')).filter(Boolean).join(', ')); return t; },
    whoServes: async (qs) => { asks.push(...qs.map((q) => q.pids)); const r = await facts.whoServes(qs, { boundMs: w.boundMs }); seen.told.push(r[0]); return r; },
  };
  /** what the census just made was told: who serves (`told`), and the same where the session's pid file names it too (`named`); `beside` = what kept the drivers in the readings beside the signal */
  const lookOf = () => { const [first, ...beside] = seen.ties.splice(0), [a] = seen.told.splice(0); return { told: a ? a.pid : null, named: a && a.filePid === a.pid ? a.pid : null, why: a ? '' : first || (first === undefined ? 'not judged' : a === undefined ? 'nobody asked' : 'no answer'), beside: beside.filter(Boolean).join('; ') }; };
  const born = 1_800_000_000_000; let clock = born;
  const k = Kmod.create({ dataDir, homeDir: home, env: () => env, liveKeys: () => new Set([KEY, KEY2]), install: false, log, now: () => clock, ...(aged ? { hubUp: () => clock - born } : {}), tickMs: 3600e3, socketDirBase: path.join(ROOT, 's'),
    runtime: F.createBrowserRuntime({ env, execFileImpl, daemonCwd: () => ({ ok: true, dir: home }) }), judgeIdentity: () => ({ verdict: 'same' }),
    daemonTable: async () => { if (w.rows) return w.rows; const t = await F.daemonRows({ pids: [ME.pid, ...w.own] }); return rowAs ? t.map((r) => ({ ...r, ...rowAs(r, w.own) })) : t; }, ...(rowsOf ? planted : real) });
  keepers.push(k); w.k = k; w.rec = () => k._reg().browsers[P1];
  for (const [id, label] of [[P1, LABEL], [P2, 'Ben shop']]) k.createProfile({ label }, { owner: { kind: 'instance', id: null }, id });
  const br = rowsOf ? { pid: NONE, starttime: browserStart } : ME;
  k.reshapeStore((reg) => {
    for (const id of [P1, P2]) reg.browsers[id] = { profileId: id, ns: `vs-${id}`, pid: NONE + 900, starttime: 1, state: 'ready', startedAt: clock, hostId: null, external: false, browser: { ...br, dir: path.join(home, id) } };
    reg.leases.push({ profileId: P1, browserKey: KEY, sessionId: 'sess-1', targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null, alias: 'held' });
  });
  w.census = async (ms) => { clock += ms; lookOf(); const n = ended.length, o = await k.orphanCensus('the suite', clock, { force: true }); return { look: lookOf(), ended: rowsOf ? ended.slice(n).map((e) => e[0]) : o.ended.map((x) => x.pid), reported: o.reported.map((x) => x.pid - NONE) }; };
  w.start = (key = KEY) => k.resolveFor({ browserKey: key, handle: 'held', verb: 'snapshot' }).ok === true;
  w.finish = (key = KEY) => k.audit({ sessionId: 'sess-1', browserKey: key, profileId: P1, verb: ['snapshot'], ok: true });
  w.aside = () => { k._lockKept().set(P1, { pid: NONE + 800, start: 1, at: 1, why: 'a suite keeps its holder', whose: 'unproven', other: null, dir: null }); return !!k.heldFor({ profileId: P1 }); };
  w.said = () => lines.filter((l) => /replaced driver/.test(l));
  w.close = () => { keepers.splice(keepers.indexOf(k), 1); k.shutdown(); };
  return w;
}

// ═══ B — THE CENSUS OVER A PLANTED TABLE ═══
console.log('— B: the census over a planted table');
const row = (n, { ns = NS, session = S1, plain }) => ({ ...D(n), ppid: 1, startedAt: 0, argv: ['agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: plain, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: session } });
const CHROME = { ...D(0), ppid: 1, startedAt: 0, argv: ['/opt/chrome/chrome'] };
const pair = (plain) => [CHROME, row(1, { plain }), row(2, { plain })];
/** the scene in one keeper → its facts, and how many sessions' servers were asked for */
const once = async (Kmod, tag, opts, run) => { const w = await world(Kmod, tag, opts), r = await run(w); r.asked = w.asks.length; w.close(); return r; };
/** …in the product and in its red copy */
const both = async (tag, opts, run, [from, to]) => [await once(K, tag, opts, run), await once(keeperOf(tag, from, to), `${tag}-red`, opts, run)];
const twice = async (w) => [...(await w.census(2 * MIN)).ended, ...(await w.census(2 * MIN)).ended];
/** OVER THE REAL READERS a census is a look, and one that says nothing (a table that did not come whole, no answer) keeps them all and starts the count
 *  anew: the product's word, and on a loaded machine a common one. So an end is DUE at the second look in a row that names the same one (`by`) with
 *  nothing beside the signal that keeps them; this looks until then, MOST times. `ended` = by that look, `early` = by any before it. */
const MOST = 8;
async function dueEnd(w, by = 'named') {
  const r = { formed: false, looks: [], ended: [], early: [], stood: true };
  for (let last = null; !r.formed && !r.early.length && r.looks.length < MOST;) {
    r.stood = w.own.every((pid) => F.pidAlive(pid)); const { look, ended } = await w.census(2 * MIN); r.looks.push(look);
    r.formed = look[by] !== null && look[by] === last && !look.beside; (r.formed ? r.ended : r.early).push(...ended); last = look[by];
  }
  return r;
}
/** looks until one is as wanted (`met`), MOST times: the last one */
const lookFor = async (w, f) => { let c; for (let n = 0; n < MOST; n++) { c = await w.census(2 * MIN); if (f(c)) return { ...c, met: true }; } return { ...c, met: false }; };
/** before a leg's words, where its looks never came to the point it judges and nothing was ended either: no word on the product */
const NF = (...rs) => (rs.every((r) => !r || r.formed || r.early.length) ? '' : `NOT FORMED, look again (the looks it needs did not come in ${MOST}; each stands in the detail): `);
const FACT = { rowsOf: pair };
{
  const [a, b] = await both('young', FACT, async (w) => { const early = [...(await w.census(20000)).ended, ...(await w.census(20000)).ended], asks = w.asks.length; return { early, asks, late: await twice(w), then: (await w.census(2 * MIN)).ended, end: w.ended[0], lines: w.said() }; },
    ['young: upMs() < O.HUB_YOUNG_MS,', 'young: false,']);
  ok(Js(a.early) === '[]' && a.asks === 0 && Js(a.late) === '[1]' && Js(a.then) === '[]' && Js(a.end) === Js([1, 71, true, false, 'ended']), "in the hub's first minute no session is judged and nothing is ended; after it the replaced one is, at the second census, by its number and start and with no soft signal first", a);
  ok(Js(b.early) === '[1]', "RED (the hub's own age not read): it is ended inside the hub's first minute", b);
  ok(a.lines.length === 1 && a.lines[0] === `[browser] the replaced driver pid ${NONE + 1} of session ${S1}: another driver serves its session now — ended (seen by the suite)` && !a.lines[0].includes(LABEL) && !a.lines[0].includes('/'), 'one journal line: the number, the session, the reason; no name of the profile, no path', a.lines);
  ok(a.asked === 2, 'who serves is read once a census while two stand for the session, and not after', a);
  const [c, d] = await both('own-age', { ...FACT, aged: false }, async (w) => ({ ended: (await w.census(2 * MIN)).ended }), ['(hubUp ? hubUp() : performance.now() - bornMs)', '(hubUp ? hubUp() : Infinity)']);
  ok(Js(c.ended) === '[]' && c.asked === 0, 'a keeper that reads its age ITSELF is in its first minute here, whatever the clock on the wall says by then: nothing is asked', c);
  ok(d.asked === 1, 'RED (an age that is always great): it is judged at once', d);
}
{
  // three stand, the last one serves: both others end at one census, the second one judged without the first
  const three = (plain) => [...pair(plain), row(3, { plain })];
  const [a, b] = await both('three', { rowsOf: three }, async (w) => ({ ended: await twice(w), then: await twice(w) }), ['if (left) leaseLeft.add(idOf(d)); else stand = stand.filter((x) => x !== d);', 'if (left) leaseLeft.add(idOf(d));']);
  ok(Js(a.ended) === '[1,2]' && Js(a.then) === '[]', 'of three the two that do not serve are ended at the same census', a);
  ok(Js(b.ended) === '[1]', 'RED (the one just ended still counted among them): the second is not read, so it stands on', b);
}
{
  const [a, b] = await both('held', FACT, async (w) => { const r = { formed: w.aside() }; r.while = await twice(w); r.asks = w.asks.length; w.k._lockKept().delete(P1); r.after = await twice(w); return r; }, ['held: heldNowR(s.profileId),', 'held: false,']);
  ok(a.formed && Js(a.while) === '[]' && a.asks === 0 && Js(a.after) === '[1]', 'a profile set aside: its session is not judged, nothing ended; once the person let it go, it is', a);
  ok(b.formed && b.asks > 0, 'RED (not asked whether it is set aside): its session is judged under it (the ask beside the signal still keeps it)', b);
}
{
  // the conversation's own command counts for its helper's session on that browser too; a command whose end never came stops counting
  const S1K = `vs-${KID}`, rowsOf = (plain) => [...pair(plain), row(3, { plain, session: S1K }), row(4, { plain, session: S1K })];
  const [a, b] = await both('command', { rowsOf }, async (w) => { const r = { started: w.start() }; r.while = await twice(w); r.asks = w.asks.length; w.finish(); r.after = [...await twice(w), ...(await w.census(2 * MIN)).ended].sort(); return r; }, ['commandOut: outOn(s.profileId, s.session),', 'commandOut: false,']);
  ok(a.started && Js(a.while) === '[]' && a.asks === 0 && Js(a.after) === '[1,3]', "while a command of the conversation is out, neither its session's nor its helper's drivers are judged; after its end they are, one session a census", a);
  ok(b.started && b.while.length === 1, 'RED (the command not read): one is ended under it', b);
  const [c, d] = await both('lost-command', FACT, async (w) => ({ started: w.start(), soon: await twice(w), late: [...(await w.census(8 * MIN)).ended, ...(await w.census(2 * MIN)).ended] }), ['now() - at < O.COMMAND_OUT_MS', 'true']);
  ok(c.started && Js(c.soon) === '[]' && Js(c.late) === '[1]', 'a command whose end never came holds it for ten minutes, not for good', c);
  ok(d.started && Js([...d.soon, ...d.late]) === '[]', 'RED (no bound on it): it is held for good', d);
}
{
  const run = async (w) => { const r = {}; for (const [kind, note] of [['agent', { agent: { width: 900, height: 700 } }], ['view', { applied: { width: 900, height: 700 } }], ['fixed', { fixed: { w: 900, h: 700 } }]]) { w.rec().viewport = note; r[kind] = [(await twice(w)).length, w.asks.length]; } w.rec().viewport = { agent: null, applied: null, fixed: null, baseline: { width: 1200, height: 800 } }; r.none = await twice(w); return r; };
  const [a, b] = await both('sized', FACT, run, ['sized: !!(size.agent || size.applied || size.fixed),', 'sized: false,']);
  ok([a.agent, a.view, a.fixed].every((x) => Js(x) === '[0,0]') && Js(a.none) === '[1]', "while a page size stands on the profile's browser — the agent's, a view's or a fixed one — nothing is judged; with none set it is ended", a);
  ok(Js(b.agent) === '[1,2]', 'RED (the size not read): it is ended under it', b);
  const [c, d] = await both('recorded', FACT, async (w) => { const p = w.k._reg().profiles.find((x) => x.id === P1); p.record = true; const r = { on: await twice(w), asks: w.asks.length }; p.record = false; r.off = await twice(w); return r; }, ['recorded: !!(profile(s.profileId) || {}).record,', 'recorded: false,']);
  ok(Js(c.on) === '[]' && c.asks === 0 && Js(c.off) === '[1]', 'while the profile is recorded nothing is judged: a recording runs inside the driver it was started in, with no connection to be seen; switched off, it is ended', c);
  ok(Js(d.on) === '[1]', 'RED (the recording not asked): it is ended under it', d);
}
{
  // THE PROFILE'S BROWSER PROVEN TO LIVE: one census each, whether its session is judged at all
  const LIVES = 'isLocalRec(rec) && ownRec(rec) && B.isLiveBrowser(rec) && !!ident';
  for (const [tag, what, opts, set, from, to] of [
    ['start', 'is not the recorded one by its start', { browserStart: 71 }, () => { }, ' && String(rowStart.get(ident.pid)) === String(ident.starttime)', ''],
    ['paired', "is a paired machine's", {}, (r) => { r.hostId = 'h-1'; }, LIVES, 'ownRec(rec) && B.isLiveBrowser(rec) && !!ident'],
    ['foreign', "is another VibeSpace's by its record", {}, (r) => { r.foreign = true; }, LIVES, 'isLocalRec(rec) && B.isLiveBrowser(rec) && !!ident'],
    ['stopped', 'was stopped by its record', {}, (r) => { r.state = 'stopped'; }, LIVES, 'isLocalRec(rec) && ownRec(rec) && !!ident'],
  ]) {
    const [a, b] = await both(tag, { ...FACT, ...opts }, async (w) => { set(w.rec()); return { ended: (await w.census(2 * MIN)).ended }; }, [from, to]);
    ok(Js(a.ended) === '[]' && a.asked === 0 && b.asked === 1, `the profile's browser ${what}: its sessions are the other judgement's — with its RED (that word not read: judged)`, { product: a, red: b });
  }
}
{
  // a further browser of the profile has a namespace of its own (`vs-<profile>-<browser>`): the same session's name in the two is two sessions
  const H1 = `${NS}-bk-000000c1`, got = await once(K, 'handle', { rowsOf: (plain) => [CHROME, row(1, { plain, ns: H1 }), row(2, { plain, ns: H1 }), row(3, { plain })] }, async (w) => ({ ended: await twice(w) }));
  ok(Js(got.ended) === '[1]' && got.asked === 2, "a further browser's namespace: the replaced one of the two there is ended, the driver of the same name on the first is not among them", got);
  const [a, b] = await both('end-fails', { ...FACT, endAs: () => { throw Object.assign(new Error('a word nobody prints'), { code: 'EPERM' }); } }, async (w) => { const r = []; for (let i = 0; i < 2; i++) r.push(await w.census(2 * MIN).then((x) => x.ended.length, () => 'the census failed')); return { r, lines: w.lines.filter((l) => /replaced drivers? /.test(l)) }; },
    ["catch (e) { log.warn?.(`[browser] the replaced drivers were not judged (${(e && e.code) || 'an error'})`); }", 'finally { }']);
  ok(Js(a.r) === '[0,0]' && Js(a.lines) === Js(['[browser] the replaced drivers were not judged (EPERM)']), 'an end that fails costs the census nothing: one line with its code, not its words', a);
  ok(b.r[1] === 'the census failed', 'RED (not caught): the whole census fails with it', b);
}
{
  // ANOTHER VIBESPACE of the same person on this machine: its own plain file, the same names. And the same conversation on another profile
  const rowsOf = (plain) => [CHROME, row(1, { plain: '/another/hub/browser-env/machine.json' }), row(2, { plain }), row(5, { plain, ns: `vs-${P2}` })];
  const [a, b] = await both('hubs', { rowsOf }, async (w) => ({ ended: [...await twice(w), ...await twice(w)] }), ['O.leaseShape(d, plainFiles)', 'O.leaseShape(d, [...plainFiles, d.env.AGENT_BROWSER_CONFIG])']);
  ok(Js(a.ended) === '[]' && a.asked === 0, "another VibeSpace's driver of the same session name is never judged and never ended; nor is this hub's own on another profile", a);
  ok(Js(b.ended) === '[1]', "RED (its plain file not read): the other hub's driver is ended", b);
}
{
  const got = {};
  for (const [what, answerOf] of Object.entries({ 'not told': () => null, 'the reading failed': () => { throw new Error('none'); }, 'a third one serves': () => says(9), 'the pid file names the other one': () => says(2, 1) })) got[what] = await once(K, 'answer', { ...FACT, answerOf }, async (w) => ({ ended: await twice(w) }));
  ok(Object.values(got).every((x) => Js(x.ended) === '[]' && x.asked === 2), 'who serves not told, or told of one the census does not see: nothing is ended (the verdict and its reds: A)', got);
  const blind = await once(K, 'ties-unread', FACT, async (w) => { w.ties = null; const r = { unread: await twice(w), asks: w.asks.length }; w.ties = {}; r.read = await twice(w); return r; });
  ok(Js(blind) === Js({ unread: [], asks: 0, read: [1], asked: 2 }), 'who stands on them could not be read: nothing further is read and nothing ended; read again, it counts from nought', blind);
}
{
  const run = async (w) => { const rows = w.rows, r = [(await w.census(2 * MIN)).ended]; w.rows = Object.assign([], { unread: true }); r.push((await w.census(2 * MIN)).ended); const asks = w.asks.length; w.rows = rows; r.push((await w.census(2 * MIN)).ended); return { r, asks }; };
  const [a, b] = await both('unread', FACT, run, ['if (!rows.unread) { try { await judgeReplaced(', 'if (true) { try { await judgeReplaced(']);
  ok(Js(a.r) === '[[],[],[1]]' && a.asks === 1, 'a table that could not be read judges nothing, ends nothing and changes no count', a);
  ok(Js(b.r) === '[[],[],[]]', 'RED (an unread table taken for an empty one): the count is lost', b);
}
{
  // WHAT CHANGES BETWEEN THE ANSWER AND THE SIGNAL: the second census is told who serves, the end is due, then something happens
  const LOOK = "      if (heldFor({ profileId, spare: true })) return;\n      if (v.act !== 'candidate' || !v.replaced.some((x) => idOf(x) === idOf(d))) continue;\n";
  const NOLOOK = keeperOf('no-second-look', LOOK, '');
  const late = {
    'its profile is set aside': [(w) => w.aside(), true],
    'a command of the session starts': [(w) => w.start(), true],
    'its profile is being started': [(w) => w.k._starting().set(P1, Promise.resolve()), true],
    'this hub is on its way out': [(w) => w.k.shutdown(), true],
    'a command reaches one of its drivers': [(w) => { w.ties[2] = { taken: ['9'] }; }, false],
    'a view opens on it': [(w) => { w.ties[1] = { streams: 1 }; }, false],
    'a page size is set': [(w) => { w.rec().viewport = { applied: { width: 900, height: 700 } }; }, false],
  }, got = {}, red = {};
  const run = (between) => async (w) => { w.between = between; const ended = await twice(w); return { ended, end: w.ended[0] || null }; };
  for (const [what, [between]] of Object.entries(late)) { got[what] = await once(K, 'late', FACT, run(between)); red[what] = await once(NOLOOK, 'late-red', FACT, run(between)); }
  ok(Object.values(got).every((x) => x.asked === 2 && Js(x.ended) === '[]'), `the verdict is put again beside the signal: ${Object.keys(late).join('; ')} — nothing is ended`, got);
  ok(Object.values(red).every((x) => Js(x.ended) === '[1]'), 'RED (not put again): each of them loses it', red);
  ok(Object.entries(late).every(([what, [, refuses]]) => red[what].end[3] === refuses), 'the end is handed the same ask for its own last instant: set aside, a command started, being started, the hub on its way out', red);
}
{
  const left = async (w) => { const r = [await w.census(2 * MIN), await w.census(2 * MIN), await w.census(2 * MIN), await w.census(2 * MIN)]; return { tries: r.map((x) => x.ended.length), reported: r[1].reported, lines: w.said() }; };
  const [a, b] = await both('survivor', { ...FACT, endAs: () => 'survived' }, left, ['v.replaced.filter((d) => !leaseLeft.has(idOf(d)))', 'v.replaced']);
  ok(Js(a.tries) === '[0,1,0,0]' && a.reported.includes(1) && a.lines.length === 1 && a.lines[0].includes('it did not end; left, not signalled again in this life of the hub'), 'one that does not end is left: said once, never signalled again', a);
  ok(b.tries.reduce((x, y) => x + y, 0) > 1, 'RED (not remembered): it is signalled again', b);
  const [c, d] = await both('recycled', { ...FACT, endAs: () => 'unproven' }, async (w) => { const r = [await w.census(2 * MIN), await w.census(2 * MIN)]; return { reported: r[1].reported.includes(1), lines: w.said() }; }, ["const unsent = result === 'gone' || result === 'unproven'", 'const unsent = false']);
  ok(c.reported && c.lines.length === 1 && c.lines[0].includes('NOT SIGNALLED: its number was no longer that process when its end came'), 'its number is another process by its end: not signalled, and the journal says so', c);
  ok(!d.reported && !d.lines.some((l) => l.includes('NOT SIGNALLED')), 'RED (its answer not read): the journal says nothing of it', d);
}

// ═══ WHO SERVES: the reading itself, over a socket of the suite's own and planted readings of who took what ═══
console.log('— who serves, by who takes the connection');
const tieOf = async (pid) => (await F.driverTies([pid])).get(pid);
{
  const mine = await tieOf(process.pid), nobody = await tieOf(NONE + 1);
  ok(!mine.read && !nobody.read, '«who stands on it» of a process with no listening unix socket, and of a number no process has, is «not read», never «nobody»', { mine, nobody });
  const at = path.join(ROOT, 'u.sock'), srv = net.createServer((c) => { srv.took++; c.on('error', () => { /* closed */ }); c.resume(); }); srv.took = 0;
  await new Promise((r) => srv.listen(at, r));
  const A = NONE + 1, C = NONE + 2, seq = (...reads) => { let i = 0; return async () => { const now = reads[Math.min(i++, reads.length - 1)]; return new Map([A, C].map((pid) => [pid, now ? TIE({ taken: now[pid] || [] }) : { read: false, taken: [] }])); }; };
  const SCENES = {
    'one new connection, gone as ours is closed': [{ [A]: ['1'] }, { [A]: ['1'] }, { [A]: ['1'], [C]: ['7'] }, { [A]: ['1'] }],
    'two new ones at once': [{}, { [A]: ['6'], [C]: ['7'] }, {}],
    'one that does not go': [{}, { [C]: ['7'] }],
    'the first reading not whole': [null, { [A]: ['1'] }, {}],
    'none is taken': [{}],
  };
  const AT_THE_BOUND = ['one that does not go', 'none is taken'];   // these two end by the bound alone; the others are told, or not, by a reading
  const ask = async (V, told = null) => { const r = {}; await Promise.all(Object.entries(SCENES).map(async ([what, reads]) => { const [x] = await V.whoServes([{ at, pids: [A, C] }], { boundMs: AT_THE_BOUND.includes(what) && what !== told ? 1000 : 15000, stepMs: 5, ties: seq(...reads) }); r[what] = x ? x.pid - NONE : null; })); return Object.fromEntries(Object.keys(SCENES).map((k) => [k, r[k]])); };
  const WANTS = { 'one new connection, gone as ours is closed': 2, 'two new ones at once': null, 'one that does not go': null, 'the first reading not whole': null, 'none is taken': null };
  const a = await ask(F), n = srv.took; ok(Js(a) === Js(WANTS) && n === 4, 'told only by exactly one new connection among them that goes as ours is closed; where the first reading was not whole none is made', { a, n });
  await Promise.all([
    ['does-not-go', 'if (!now.has(x.got[0])) x.said = x.got[1];', 'x.said = x.got[1];', 'one that does not go'],
    ['two-at-once', 'if (fresh.length > 1) x.said = null; else if (fresh.length)', 'if (fresh.length)', 'two new ones at once'],
    ['not-whole', "    if (!whole(before, a)) { x.said = null; return x; }\n", '', 'the first reading not whole'],
  ].map(async ([tag, from, to, what]) => { const r = await ask(factsOf(tag, from, to), what); ok(Js(Object.keys(WANTS).filter((k) => r[k] !== WANTS[k])) === Js([what]), `RED (without that line): ${what} — one is told`, r); }));
  // a driver that is slow to take it: the readings of the whole table come ever further apart
  const readings = async (V) => { let n = 0; await V.whoServes([{ at, pids: [A, C] }], { boundMs: 1000, stepMs: 5, ties: async () => { n++; return new Map([A, C].map((pid) => [pid, TIE()])); } }); return n; };
  const [wide, narrow] = await Promise.all([F, factsOf('step-as-it-was', 'step = Math.min(step * 2, 160)', 'step = stepMs')].map(readings));
  ok(wide > 2 && wide <= 16, `none takes it for a whole second: ${wide} readings, not one each step`, wide);
  ok(narrow > 16, `RED (the step never widens): ${narrow}`, narrow);
  // THE READINGS OFF A TREE OF THE SUITE'S OWN: one driver as it stands, and what makes one «not read»
  const tree = path.join(ROOT, 'proc'), sock = (i) => `socket:[${i}]`, put = (f, to) => { fs.mkdirSync(path.dirname(path.join(tree, f)), { recursive: true }); fs.symlinkSync(to, path.join(tree, f)); };
  put('self/ns/net', 'net:[1]');
  for (const [pid, its, fds] of [[1, 'net:[1]', [101, 102, 111]], [2, 'net:[2]', [201]], [3, 'net:[1]', [301, 302]], [4, 'net:[1]', [401]]]) { put(`${pid}/ns/net`, its); fds.forEach((i, n) => put(`${pid}/fd/${n}`, sock(i))); }
  fs.writeFileSync(path.join(tree, '4/fd/9'), '');   // an open file of it that cannot be read as one
  const unixRow = (flags, st, inode, p) => `0000000000000000: 00000002 00000000 ${flags} 0001 ${st} ${inode} ${p}`, tcpRow = (local, st, inode) => `   0: 0100007F:${local} 0100007F:0001 ${st} 00000000:00000000 00:00000000 00000000  1000        0 ${inode} 1`;
  fs.mkdirSync(path.join(tree, 'net'));
  fs.writeFileSync(path.join(tree, 'net/unix'), ['Num RefCount Protocol Flags Type St Inode Path', ...[[101, '/r/1.sock'], [201, '/r/2.sock'], [301, '/r/3.sock'], [302, '/r/other.sock'], [401, '/r/4.sock']].map(([i, p]) => unixRow('00010000', '01', i, p)), unixRow('00000000', '03', 111, '/r/1.sock'), unixRow('00000000', '02', 0, '/r/1.sock')].join('\n') + '\n');
  fs.writeFileSync(path.join(tree, 'net/tcp'), ['  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode', tcpRow('1F90', '0A', 102), tcpRow('1F90', '01', 0)].join('\n') + '\n');   // (no net/tcp6: a machine without that family)
  const readOf = async (V) => { const t = await V.driverTies([1, 2, 3, 4], { procRoot: tree }); return [1, 2, 3, 4].map((p) => t.get(p).read); };
  const whole1 = (await F.driverTies([1, 2, 3, 4], { procRoot: tree })).get(1);
  ok(Js(whole1) === Js({ read: true, at: '/r/1.sock', streams: 1, taken: ['111'], loose: 1 }), 'a driver as it stands: its one command socket, a connection on its stream, one it took and one not taken yet; a machine without the second address family is read all the same', whole1);
  ok(Js(await readOf(F)) === '[true,false,false,false]', 'NOT READ: a process of another network than this one, one that listens at two command sockets, one with an open file that could not be read');
  for (const [tag, from, to, want] of [
    ['any-network', 'if (await linkOf(`${pid}/ns/net`) === here) files.set(', 'files.set(', '[true,true,false,false]'],
    ['two-places', 'if (at.length !== 1) continue;', 'if (!at.length) continue;', '[true,false,true,false]'],
    ['unread-file', "catch (e) { if (!e || e.code !== 'ENOENT') throw e; }", 'catch { /* passed over */ }', '[true,false,false,true]'],
    ['second-family', ".catch((e) => { if (e && e.code === 'ENOENT') return []; throw e; })", '', '[false,false,false,false]'],
  ]) { const r = Js(await readOf(factsOf(tag, from, to))); ok(r === want, `RED (${tag}): that word taken out, the reading is another one`, r); }
  // NO KERNEL TABLES AT ALL (a Mac): nobody is read, and no connection is made
  const bare = path.join(ROOT, 'no-proc'); fs.mkdirSync(bare);
  const none = async (V) => { const n0 = srv.took, t = await F.driverTies([A, C], { procRoot: bare }), r = await V.whoServes([{ at, pids: [A, C] }], { boundMs: 300, ties: (p, o) => F.driverTies(p, { ...o, procRoot: bare }) }); await sleep(50); return { read: [A, C].map((p) => t.get(p).read), told: r, made: srv.took - n0 }; };
  const mac = await none(F), macRed = await none(factsOf('connects-unread', '    if (!whole(before, a)) { x.said = null; return x; }\n', ''));
  ok(Js(mac) === Js({ read: [false, false], told: [null], made: 0 }), 'on a machine with no such tables nobody is read, nobody is told and no connection is made', mac);
  ok(macRed.made === 1, 'RED (connected all the same): one is made', macRed);
  await new Promise((r) => srv.close(r));
}

// ═══ C — THE CENSUS OVER PROCESSES THAT ONLY STAND THERE ═══
console.log('— C: the census over stand-in processes');
// the driver's own order (daemon.rs): its pid file, the socket another left there removed, its own bound; a soft end removes the session's files BY
// PATH. Every word it is sent is said on its own output: `heard`
const STANDIN = path.join(ROOT, 'standin.cjs');
fs.writeFileSync(STANDIN, `const net = require('net'), fs = require('fs'), path = require('path');
const session = process.env.AGENT_BROWSER_SESSION, namespace = process.env.AGENT_BROWSER_NAMESPACE, dir = path.join(process.argv[2], 'namespaces', namespace, 'run'), at = (x) => path.join(dir, session + '.' + x);
setTimeout(() => process.exit(3), 60000).unref();
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(at('pid'), String(process.pid));
try { fs.unlinkSync(at('sock')); } catch { /* none */ }
const cmd = net.createServer((c) => { c.on('error', () => { /* gone */ }); c.once('data', () => { process.stdout.write('heard\\n'); c.end(JSON.stringify({ backgroundPid: process.pid, session, namespace })); }); });
const stream = net.createServer((c) => { c.on('error', () => { /* gone */ }); });
process.on('SIGTERM', () => { for (const x of ['sock', 'pid', 'stream']) { try { fs.unlinkSync(at(x)); } catch { /* none */ } } process.exit(0); });
cmd.listen(at('sock'), () => stream.listen(0, '127.0.0.1', () => { const { port } = stream.address(); fs.writeFileSync(at('stream'), String(port)); process.stdout.write('up ' + port + '\\n'); }));
`);
async function driver(w, dir, { ns = NS, session = S1 } = {}) {
  const c = spawn(process.execPath, [STANDIN, dir], { argv0: 'agent-browser-linux-x64', stdio: ['ignore', 'pipe', 'ignore'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: w.plain, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: session } });
  const d = { pid: c.pid, child: c, exit: null, out: '', heard: () => d.out.split('heard').length - 1 }; kids.push(c); c.once('exit', (code, sig) => { d.exit = sig || `exit ${code}`; }); c.stdout.on('data', (b) => { d.out += b; });
  if (!await until(() => /up \d+\n/.test(d.out) || d.exit !== null) || d.exit !== null) throw new Error('a stand-in driver never came up');
  d.port = Number(/up (\d+)\n/.exec(d.out)[1]); d.starttime = F.procStart(c.pid); d.stands = () => F.pidAlive(d.pid) && F.sameProcess(d.pid, d.starttime);
  w.own.push(d.pid); return d;
}
const fileOf = (dir, x, session = S1) => path.join(dir, 'namespaces', NS, 'run', `${session}.${x}`), filesOf = (dir) => ['sock', 'pid', 'stream'].filter((x) => fs.existsSync(fileOf(dir, x)));
/** a session's next command: who answers on its socket (the number, null: nobody) */
const reached = (dir) => new Promise((r) => { const c = net.connect(fileOf(dir, 'sock')); let t = ''; c.on('error', () => r(null)); c.on('data', (b) => { t += b; }); c.on('end', () => { try { r(JSON.parse(t).backgroundPid); } catch { r(null); } }); c.write('info\n'); });
const place = (tag) => { const dir = path.join(ROOT, tag); fs.mkdirSync(dir); return dir; };
const tiesOf = async (...ds) => { const t = await F.driverTies(ds.map((d) => d.pid)); return ds.map((d) => { const x = t.get(d.pid); return [x.read, x.streams, x.taken.length, x.loose]; }); };
/** a session's first driver, then the one that serves it now; the looks to its end and one more → what stands. Then the present one's own end */
async function ending(Kmod, tag) {
  const dir = place(tag), w = await world(Kmod, tag), old = await driver(w, dir), now = await driver(w, dir);
  const r = { both: old.stands() && now.stands(), files0: filesOf(dir), ...await dueEnd(w) };
  r.ended = r.ended.map((p) => p === old.pid); if (r.ended.length) await until(() => old.exit !== null); r.heard = [old.heard(), now.heard()];
  Object.assign(r, { exit: old.exit, present: now.stands(), files: filesOf(dir), names: fs.existsSync(fileOf(dir, 'pid')) ? Number(fs.readFileSync(fileOf(dir, 'pid'), 'utf8')) === now.pid : null, answers: await reached(dir) === now.pid });
  r.asked = w.asks.length; r.next = (await w.census(2 * MIN)).ended; r.askedNext = w.asks.length - r.asked; r.asked = w.asks.length;
  now.child.kill('SIGKILL'); await until(() => now.exit !== null);
  r.none = { files: filesOf(dir), census: (await w.census(2 * MIN)).ended, asked: w.asks.length - r.asked, told: await F.whoServes([{ at: fileOf(dir, 'sock'), pids: [] }, { at: path.join(dir, 'never.sock'), pids: [] }]), standing: w.own.filter((pid) => pid === old.pid ? old.stands() : now.stands()).length };
  w.close(); return r;
}
/** a session of three: a live view stands on the first, a command is out in the second, the third serves it */
async function tied(Kmod, tag, most = 4) {
  const dir = place(tag), w = await world(Kmod, tag), one = await driver(w, dir), view = net.connect(one.port, '127.0.0.1');
  view.on('error', () => { /* its driver is ended */ }); await until(() => !view.connecting);
  const two = await driver(w, dir), command = net.connect(fileOf(dir, 'sock')); command.on('error', () => { /* its driver is ended */ }); await until(() => !command.connecting);
  const now = await driver(w, dir), FORMED = Js([[true, 1, 0, 0], [true, 0, 1, 0], [true, 0, 0, 0]]), formed = await until(async () => Js(await tiesOf(one, two, now)) === FORMED);
  const r = { formed, kept: 0, looks: [] }; while (!r.kept && r.looks.length < most) { const c = await w.census(2 * MIN); r.kept = c.ended.length; r.looks.push(c.look); }
  r.stand = [one, two, now].map((d) => d.stands());
  if (r.kept === 0) {
    command.destroy(); r.letGo = await until(async () => (await tiesOf(one, two, now)).every(([, , taken, loose]) => !taken && !loose));
    r.end = await dueEnd(w); r.then = r.end.ended.map((p) => [one.pid, two.pid, now.pid].indexOf(p)); if (r.then.length) await until(() => two.exit !== null); r.exit = two.exit; r.after = [one, two, now].map((d) => d.stands());
  }
  view.destroy(); command.destroy(); w.close(); return r;
}
/** the serving one takes no connection (its process is halted, as one deep in a command takes none): the census ends nothing and is not held by it */
async function halted() {
  const dir = place('halted'), w = await world(K, 'halted'), old = await driver(w, dir), now = await driver(w, dir), a = await lookFor(w, (c) => c.look.named !== null || c.ended.length), r = { first: a.ended };
  // (a look whose table did not come whole asked nobody: again, until one asked the halted driver)
  now.child.kill('SIGSTOP'); w.boundMs = 1500; const n0 = w.asks.length, c = await Promise.race([lookFor(w, (x) => w.asks.length > n0 || x.ended.length), sleep(40000).then(() => null)]); r.back = !!c; r.second = c && c.ended; r.asked = w.asks.length - n0; w.boundMs = 15000; r.look = c && c.look; r.formed = a.met && (!c || c.met); r.early = [...a.ended, ...(c ? c.ended : [])];
  await until(async () => { r.waiting = (await tiesOf(old, now)).map((x) => x[3]); return r.waiting.every((n) => n > 0); }); r.asked0 = w.asks.length; r.third = (await w.census(2 * MIN)).ended; r.askedAgain = w.asks.length - r.asked0; r.stood = old.stands();
  now.child.kill('SIGCONT'); r.taken = await until(async () => (await tiesOf(old, now)).every(([read, , taken, loose]) => read && !taken && !loose)); r.end = await dueEnd(w); r.then = r.end.ended.map((p) => p === old.pid); r.present = now.stands(); w.close(); return r;
}
/** two that started together: the session's pid file names the one that does NOT serve; then it names the serving one */
async function mixed(facts, tag) {
  const dir = place(tag), w = await world(K, tag, { facts }), old = await driver(w, dir), now = await driver(w, dir), names = (d) => fs.writeFileSync(fileOf(dir, 'pid'), String(d.pid));
  names(old); const a = await dueEnd(w, 'told'), r = { told: a, other: a.ended.length }; if (r.other === 0) { names(now); r.end = await dueEnd(w); r.own = r.end.ended.map((p) => p === old.pid); } r.present = now.stands(); w.close(); return r;
}
const SOFT = keeperOf('soft', "{ hard: true, site: 'the keeper: a replaced driver'", "{ hard: false, termMs: 10000, site: 'the keeper: a replaced driver'");
const BLIND = keeperOf('ties-not-asked', 'return await driverTies(list.flatMap((s) => s.drivers.map((d) => d.pid)));', 'const m = await driverTies(list.flatMap((s) => s.drivers.map((d) => d.pid))); for (const x of m.values()) Object.assign(x, { streams: 0, taken: [], loose: 0 }); return m;');
/** the table names the replaced one by a start one off (its number is another process's by then): the hard end is asked, and nothing is signalled */
async function oneOff(Kmod, tag) {
  const dir = place(tag), w = await world(Kmod, tag, { rowAs: (r, own) => (r.pid === own[0] ? { starttime: Number(r.starttime) + 1 } : {}) }), old = await driver(w, dir), now = await driver(w, dir);
  const r = await dueEnd(w); await until(() => old.exit !== null, 300); r.stands = old.stands(); r.present = now.stands(); r.said = w.said().map((l) => /NOT SIGNALLED/.test(l)); w.close(); return r;
}
/** the looks themselves: no answer comes at all (as on a loaded machine), then every one but the one after the first */
async function gaps() {
  let mode = 'none', given = 0; const whoServes = async (...a) => { const r = await F.whoServes(...a); if (mode === 'none') return r.map(() => null); return r[0] && ++given === 2 ? r.map(() => null) : r; };
  const dir = place('gaps'), w = await world(K, 'gaps', { facts: { whoServes } }), old = await driver(w, dir); await driver(w, dir);
  const none = await dueEnd(w); mode = 'one'; const one = await dueEnd(w); one.ended = one.ended.map((p) => p === old.pid); w.close(); return { none, one, given };
}
const ANYSTART = keeperOf('any-start', 'const same = () => F.pidAlive(pid) && F.sameProcess(pid, starttime);', 'const same = () => F.pidAlive(pid);');
const NOFILE = factsOf('pid-file-not-read', 'filePid: /^\\d{1,10}$/.test(named) ? Number(named) : null', 'filePid: x.said');
const [hard, soft, kept, blind, ice, mix, unnamed, off1, off1Red, gap] = await Promise.all([ending(K, 'hard'), ending(SOFT, 'soft'), tied(K, 'tied'), tied(BLIND, 'tied-red', MOST), halted(), mixed(F, 'mixed'), mixed(NOFILE, 'mixed-red'), oneOff(K, 'one-off'), oneOff(ANYSTART, 'one-off-red'), gaps()]);
ok(fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8').split('driverTies = F.driverTies, whoServes = F.whoServes,').length === 2, 'the readers these scenes hand the keeper are the ones it takes itself');
ok(!gap.none.formed && gap.none.looks.length === MOST && !gap.none.ended.length && !gap.none.early.length && gap.none.stood && NF(gap.none).startsWith('NOT FORMED') && NF({ formed: true, early: [] }, undefined) === '' && NF({ formed: false, early: [1] }) === '', `where no look is answered nothing is ended, and a scene over such looks says so by name (${MOST} looks)`, gap.none);
ok(gap.one.formed && gap.given >= 4 && gap.one.looks.length >= 4 && !gap.one.early.length && gap.one.stood && Js(gap.one.ended) === '[true]', `${NF(gap.one)}a look whose answer does not come starts the count anew: one named, one said nothing, and the end comes at the second one in a row after it`, gap);
ok(hard.both && hard.formed && Js(hard.early) === '[]' && hard.stood && Js(hard.ended) === '[true]' && hard.exit === 'SIGKILL', `${NF(hard)}two drivers of one session stand: at the second census in a row that names the serving one the replaced one is ended, by the hard signal alone`, hard);
ok(hard.present && Js(hard.files) === Js(['sock', 'pid', 'stream']) && hard.names === true && hard.answers, "the present driver's process stands, every file of the session is there and names it, and it answers", hard);
ok(Js(hard.next) === '[]' && hard.askedNext === 0 && Js(hard.heard) === '[0,0]', 'the files that stay are read as no driver: the next census reads nobody; no driver was sent a word by any of the three', hard);
ok(soft.both && soft.formed && soft.exit === 'exit 0' && soft.present && Js(soft.files) === '[]' && !soft.answers, NF(soft) + "RED (a soft signal first): the replaced one takes the session's files with it, and the present driver, still running, is reached by no command any more", soft);
ok(Js(hard.none) === Js({ files: ['sock', 'pid', 'stream'], census: [], asked: 0, told: [null, null], standing: 0 }), 'WHERE NO DRIVER STANDS none comes: its files still there, the census reads nobody; the reading itself over that socket and over none at all tells nobody', hard.none);
ok(kept.formed && kept.kept === 0 && Js(kept.stand) === '[true,true,true]', 'a replaced driver a live view stands on, and one a command is out in, are kept over four censuses', kept);
ok(kept.letGo === true && kept.end.formed && !kept.end.early.length && Js(kept.then) === '[1]' && kept.exit === 'SIGKILL' && Js(kept.after) === '[true,false,true]', `${NF(kept.end)}the command ended: that one is ended at the second census in a row after, the one with the view stands on`, kept);
ok(blind.formed && blind.kept > 0 && blind.stand.slice(0, 2).includes(false) && blind.stand[2], NF({ formed: blind.kept > 0 || blind.looks.some((l, i) => i && l.named !== null && l.named === blind.looks[i - 1].named), early: [] }) + 'RED (who stands on it not asked): they are ended under the view and the command', blind);
ok(Js(ice.first) === '[]' && ice.back && Js(ice.second) === '[]' && ice.look.told === null && ice.asked === 1 && ice.waiting.every((n) => n > 0) && Js(ice.third) === '[]' && ice.askedAgain === 0 && ice.stood, NF(ice) + 'a serving driver that takes no connection: nothing is ended, the census comes back while it is still halted, and none is asked for again while that connection waits', ice);
ok(ice.taken && ice.end.formed && !ice.end.early.length && Js(ice.then) === '[true]' && ice.present, NF(ice.end) + '…once it takes them again, the count begins anew and the replaced one is ended', ice);
ok(mix.told.formed && !mix.told.early.length && mix.other === 0 && mix.end.formed && !mix.end.early.length && Js(mix.own) === '[true]' && mix.present, NF(mix.told, mix.end) + "the session's pid file names the driver that does not serve (two that started together): nothing is ended; once it names the serving one, the other is", mix);
ok(unnamed.told.formed && unnamed.other === 1, NF(unnamed.told) + "RED (the file not read): one is ended while the file names it", unnamed);
ok(off1.formed && !off1.early.length && !off1.ended.length && off1.stands && off1.present && Js(off1.said) === '[true]', NF(off1) + 'the hard end over a start one off signals nothing: the process stands, and the journal says that its number was no longer that one', off1);
ok(off1Red.formed && !off1Red.stands && off1Red.present, NF(off1Red) + 'RED (the start not read at the end): it is killed', off1Red);
ok(programs === 0, `no program was started by any census of this suite (${nW} keepers)`, programs);
endAll();
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 50 })) ok(r.pass === true, r.name, r.detail);
report();
