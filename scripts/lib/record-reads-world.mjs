// scripts/lib/record-reads-world.mjs — THE WORLD OF THE MEASURED CENSUS (B-54e3, 主开发 r15970 (3), r15972 (6); test-record-reads): the
// hub's own chain in this process — the accounts store, the usage and pool engine, the three stdout parsers, the device feed, the
// automatic continue and the spend guard — built from THE HUB'S OWN WIRING TEXT (server.js, by parse), never a copied list of deps, over
// a scratch root; and THE WATCH, which writes down every synchronous call on a disk that one step makes on the loop.
//
//   · THE WATCH IS INSTALLED AT THIS MODULE'S LOAD, before any product file is required: src/run-reads.js wraps fs's writes over it, and
//     what reaches it is what reaches the disk (an answer the run's memo gives is no call). Every call the hub's own meter of a held loop takes
//     (src/server/loop-blame.js: each fs function whose name ends in Sync, fs.watch, realpathSync.native, a Dir's readSync), and child_process's three synchronous runs. A call that fs makes inside another is no call of its own. Not a disk: /proc, /sys, /dev,
//     and the program's own source with its packages (a module loaded once). THE CHECKOUT'S OWN data/ IS ONE, and so is the machine's temp folder: a hub's data folder stands
//     there in life, and a module that names it from its own place in the tree asks that disk (placeOf).
//   · THE WORLD IS A HUB THAT HAS RUN: two months of its usage ledger, the readings kept of each member and what was learned of them, a few
//     transcripts it has counted, each with its cursor (madeHistory below). EVERY hub's ledger is in memory and each member was judged before
//     its first step, whatever its accounts are; one whose ledger still loads is thrown. `grow` = the newest month, each member's readings and one transcript, longer since the last look.
//   · THE HUB'S TIMERS ARE HELD while a world lives: a timer of TIMER_HELD_MS or more is noted by its length and who armed it, and fires
//     when a step says so — so what a step costs does not depend on how loaded the machine is. WHAT A STEP ARMS IS ITS OWN COST, LATER:
//     when the step is over, each timer it left standing comes to its time once, the shortest first, and what that asks is counted
//     (`later`); what those arm in their turn is said by name (`then`) and judged, not brought to its time.
//   · A STEP IS OVER BY WHAT IS STILL AT WORK, NEVER BY A WAIT: every read sent off the loop, every program, every thread that holds a job
//     (AT_WORK below). ONE HELD TIMER COMES TO ITS TIME INSIDE THE STEP, the store writer's: when nothing else is at work its clock goes on to
//     what it owes, so what a landed write sets going is counted, always, and no write of one row is owed in the next.
//   · THE HOME IS THE WORLD'S OWN (HOME, set here before any product file is read): no program's folder of the machine is ever asked.
//   · THE CLOCK STANDS while a world lives, and moves STEP_MS before the step that is measured: what it costs depends on what the hub knows
//     and how old that is, never on how long the machine took; chance is a row of numbers, the same for every hub. It starts an hour past the
//     machine's own time, not at one fixed instant: a file's age is the machine's to say. A STEP IS A WARM HUB'S FIRST IN A MINUTE: every
//     memory of a minute or less has gone and every gate that short is open, WHAT THE HUB KEEPS ON A CLOCK is as young as its beats keep it (`keeps`:
//     the readings folder's reply, the links of its pools, its sign-ins — what a look before a turn nobody typed stands on).
//     So a number is not what the step asks a second time in the same few seconds — and NOT THE MOST IT EVER ASKS: a memory of more than a
//     minute (what was learned of an account, ten minutes; what is read once a process) is warm, and its next reading is in no row.
//   · WHAT IS NOT THE HUB'S: every name of the hub's wiring that the world hands in its place is a line of HANDED with why. What it is asked to
//     do is written down as a door; A PROGRAM AND A TERMINAL ARE NEVER STARTED, they are thrown and named as what the world has not; a function of server.js around a module's own name is taken by its text (handsOf), and one it has under a name this file
//     fills by hand is a name the world has not; a setting, a list or a store that is empty here answers in silence. A name server.js takes by a plain
//     require out of another file of the hub is that file's own, typed nowhere here. Any other name the world has not is kept
//     (`missing`) and judged by the suites. BESIDE THEM, by hand in this file: the pass over the machine's processes, a harness's own usage
//     read (each a door), that the restore after a start is over, and what a thread of the file door's does in life: the three calls of the links' beat, and
//     the hub's own file door (`fileDoor`: the members' sign-ins are read through it; without it no hub of this world knew who is signed in).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { REPO, wiring, wiringIn, handsOf, CONFIGURED } from './hub-wiring.mjs';
export { REPO, wiring };
const require = createRequire(import.meta.url);
const roots = [];
process.on('exit', () => { for (const d of roots) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-record-reads-home-')); roots.push(HOME);
process.env.HOME = HOME; for (const k of ['CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME']) delete process.env[k];

// ── THE WATCH ──
const realSetTimeout = globalThis.setTimeout, realClearTimeout = globalThis.clearTimeout, realSetInterval = globalThis.setInterval;
const fds = new Map();   // descriptor → its path (a call through it rides its open: counted, not named again)
let rec = null;          // what is being written down now
let world = null;        // the world whose places have names
const HELPERS = new Set(['src/run-reads.js', 'src/read-exact.js']);   // a reader's reader: the frame above it is the one that asked
const FEEDS = /^src\/server\/(?:stdout\/|session-brain\.js|session-stdout\.js)/;
const WRITE_OF = new Set(['writeFileSync', 'appendFileSync', 'renameSync', 'copyFileSync', 'cpSync', 'symlinkSync', 'linkSync', 'unlinkSync', 'rmSync', 'rmdirSync', 'mkdirSync', 'mkdtempSync', 'mkdtempDisposableSync', 'truncateSync', 'utimesSync', 'lutimesSync', 'chmodSync', 'lchmodSync', 'chownSync', 'lchownSync']);
const LAST_PATH = new Set(['renameSync', 'copyFileSync', 'cpSync', 'symlinkSync', 'linkSync']);   // the place written is the second one
const openWrites = (f) => (f == null ? false : typeof f === 'number' ? (f & (fs.constants.O_WRONLY | fs.constants.O_RDWR | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_APPEND)) !== 0 : /[wa+]/.test(String(f)));
const textOf = (p) => (typeof p === 'string' ? p : Buffer.isBuffer(p) ? p.toString() : p instanceof URL ? fileURLToPath(p) : null);
const under = (p, d) => p === d || p.startsWith(d + path.sep);
const PACKAGES = (() => { try { return fs.realpathSync(path.join(REPO, 'node_modules')); } catch { return path.join(REPO, 'node_modules'); } })();
const OWN_DATA = path.join(REPO, 'data');
/** where the gate's own reader of requests writes its lines (scripts/egress-sampler.cjs), in this very process: no call of the hub's */
const GATE_FILE = process.env.VIBESPACE_SUITE_EGRESS_FILE ? path.resolve(process.env.VIBESPACE_SUITE_EGRESS_FILE) : null;
/** a path as the table names it: relative to the scratch root (or ~), every id of the world by its kind. null = not a disk of this world */
export function placeOf(p) {
  if (!world || !p) return null;
  const r = path.resolve(p);
  if (r === GATE_FILE || /^\/(?:proc|sys|dev)(?:\/|$)/.test(r)) return null;
  const home = os.homedir();
  let rel = under(r, world.root) ? path.relative(world.root, r) : under(r, home) ? '~/' + path.relative(home, r) : null;
  if (rel == null && under(r, OWN_DATA) && !under(r, path.join(OWN_DATA, 'bin'))) rel = `the checkout's data/${path.relative(OWN_DATA, r)}`;   // the hub's data folder in life, reached from a module's own place and not by the folder it is handed
  if (rel == null && (under(r, REPO) || under(r, PACKAGES) || roots.some((d) => under(r, d)))) return null;   // the program's own source, or another world's folder (its held timers never fire; a step's own never reads it)
  if (rel == null) rel = under(r, os.tmpdir()) ? `the temp folder/${path.relative(os.tmpdir(), r)}` : 'outside: ' + r;
  for (const [id, word] of world.words) rel = rel.split(id).join(word);
  rel = rel.replace(/\bevents-(\d{4}-\d{2})\b/, (_, m) => `events-<${m === world.past.month ? 'this month' : 'a month before'}>`);
  return rel.replace(/\.swap-[0-9a-f]{8}$/, '.swap-<hex>').replace(/\d{6,}/g, '<n>').replace(/[0-9a-f]{12,}/g, '<hex>') || '.';
}
function chain() {
  const lim = Error.stackTraceLimit; Error.stackTraceLimit = 80;
  const st = String(new Error('x').stack); Error.stackTraceLimit = lim;
  const names = [];
  for (const l of st.split('\n')) {
    const m = /^\s+at (?:async )?(?:new )?(?:(.+?) \()?(?:file:\/\/)?(\/[^():]+):\d+:\d+\)?$/.exec(l);
    if (!m || !under(m[2], path.join(REPO, 'src'))) continue;
    const file = path.relative(REPO, m[2]);
    if (HELPERS.has(file)) continue;
    const fn = m[1] ? m[1].replace(/ \[as .*\]$/, '').replace(/^.*\./, '') : '(a callback)';
    if (FEEDS.test(file)) { names.push(`${fn} [${path.basename(file, '.js')}]`); break; }
    if (names[names.length - 1] !== fn) names.push(fn);
  }
  return names.length > 6 ? [...names.slice(0, 3), '…', ...names.slice(-2)].join(' ← ') : names.join(' ← ');
}
function note(kind, place) {
  const at = rec.phase; const m = at[kind]; m[place] = (m[place] || 0) + 1;
  if (rec.asked) { const k = kind === 'writes' ? 'write ' + place : place; const c = chain(); const by = (rec.asked[k] ??= {}); by[c] = (by[c] || 0) + 1; }
}
function seen(name, a) {
  if (typeof a[0] === 'number') { const p = fds.get(a[0]); if (p && placeOf(p)) rec.phase.calls++; return; }
  const i = LAST_PATH.has(name) ? 1 : 0;
  const p = textOf(a[i]); const place = p == null ? null : placeOf(p);
  if (place == null) return;
  rec.phase.calls++;
  note(WRITE_OF.has(name) || (name === 'openSync' && openWrites(a[1])) ? 'writes' : 'reads', name === 'watch' ? 'a watch set on ' + place : place);
}
let rides = null;
/** a red control's hand: `fn` runs beside every watched call that `on(name, place)` takes, inside a step alone — a line put next to one of the
 *  product's own, wherever that stands. → { times } ; `beside(null)` ends it */
export function beside(on, fn) { rides = on ? { on, fn, times: 0 } : null; return rides; }
function ride(name, a) { const r = rides, p = typeof a[0] === 'number' ? fds.get(a[0]) : textOf(a[LAST_PATH.has(name) ? 1 : 0]), place = p ? placeOf(p) : null; if (place == null || !r.on(name, place)) return; rides = null; try { r.times++; r.fn(); } finally { rides = r; } }
let inside = 0;   // a Sync function of fs that calls another (readFileSync its openSync) is one call on the disk
/** `orig` of fs, written down as `name`; `of` = what it is asked of, where its first argument does not say it */
function watched(name, orig, of = null) {
  const wrapped = function (...a) {
    if (rec && !inside) { try { const on = of ? of(this) : a; seen(name, on); if (rides) ride(name, on); } catch (e) { rec.watchFailed = String((e && e.message) || e); } }
    let v; inside++; try { v = orig.apply(this, a); } finally { inside--; }
    if (name === 'openSync' && typeof v === 'number') fds.set(v, path.resolve(textOf(a[0]) || '.'));
    else if (name === 'closeSync') fds.delete(a[0]);
    return v;
  };
  for (const k of Reflect.ownKeys(orig)) if (!Object.prototype.hasOwnProperty.call(wrapped, k)) { try { Object.defineProperty(wrapped, k, Object.getOwnPropertyDescriptor(orig, k)); } catch { } }   // realpathSync.native kept
  return wrapped;
}
/** the calls of fs that are watched, by their names: the hub's own list of what can hold its loop (src/server/loop-blame.js), judged by test-record-reads */
export const WATCHED = new Set();
for (const name of Object.keys(fs)) if ((/Sync$/.test(name) || name === 'watch') && typeof fs[name] === 'function') { fs[name] = watched(name, fs[name]); WATCHED.add(name); }
// …and the two that are no fs.<x>Sync: a system call of its own, and each entry that a Dir hands on
Object.defineProperty(fs.realpathSync, 'native', { ...Object.getOwnPropertyDescriptor(fs.realpathSync, 'native'), value: watched('realpathSync', fs.realpathSync.native) });
fs.Dir.prototype.readSync = watched('readSync', fs.Dir.prototype.readSync, (dir) => [String(dir.path)]);
/** WHAT A HUB OF THIS WORLD STARTS IS NEVER RUN: a program (it would be the machine's own claude or codex, on its author's machine, before the red is read) and a
 *  terminal (a bridge that never spoke is opened anew). It is thrown, and kept as a name the world has not (`missing`): a terminal once started here ended at
 *  once, and what followed was the end of a conversation, read as the cost of the step */
let lacks = null, lives = false;   // `lives`: from a hub's first line to its end (makeHub, endHub)
const refused = (word) => { lacks?.add(word); throw new Error(`${word}: this world has none`); }, programOf = (a) => path.basename(String(a[0]).split(' ')[0]);
for (const name of ['execFileSync', 'execSync', 'spawnSync']) {
  const orig = cp[name];
  cp[name] = function (...a) { if (!lives) return orig.apply(this, a); const word = `a program run on the loop: ${programOf(a)}`; if (rec) { rec.phase.calls++; note('reads', word); } return refused(word); };
}
for (const name of ['spawn', 'execFile', 'exec', 'fork']) {
  const orig = cp[name];
  cp[name] = function (...a) { if (!lives) return orig.apply(this, a); const word = `a program started: ${programOf(a)}`; door(word); return refused(word); };
}
require('node-pty').spawn = function (file) { return refused(`a terminal the hub starts: ${path.basename(String(file))}`); };
function door(word) { if (rec) rec.doors.add(word); }
/** a hand that is not the hub's, inside a step: done, and not written down */
export function unseen(fn) { const r = rec; rec = null; try { return fn(); } finally { rec = r; } }
/** a page that has a conversation open: what it is sent is a door */
export const aPage = () => ({ readyState: 1, send: (m) => { let t = 'a frame'; try { t = JSON.parse(m).type; } catch { } door(`a frame to its page: ${t}`); } });

// ── THE HELD TIMERS ──
export const TIMER_HELD_MS = 20;
const held = new Set();
/** every timer armed in this process's worlds, by its name: each comes to its time in some row, or has why not (record-reads-rows.mjs) */
export const armed = new Set();
let holding = false;
/** who armed it: the first function of the product on the stack */
const armer = () => { for (const l of String(new Error('x').stack).split('\n')) { const m = /^\s+at (?:async )?(?:new )?(?:(.+?) \()?(\/[^():]+):\d+:\d+\)?$/.exec(l); if (m && under(m[2], path.join(REPO, 'src'))) return `${m[1] ? m[1].replace(/ \[as .*\]$/, '').replace(/^.*\./, '') : '(a callback)'} [${path.basename(m[2], '.js')}]`; } return '(the world)'; };
/** a length as a timer's name says it: up to the next 5 ms, from a second on the next 50 — one that is what is left of another, by the clock, is a
 *  few ms shorter at times (`asks` below moves it), and is the same timer */
const lasts = (ms) => { const n = Math.round(ms), up = n < 1000 ? Math.ceil(n / 5) * 5 : Math.ceil(n / 50) * 50; return up < 1000 ? `${up} ms` : `${up / 1000} s`; };
const fake = (fn, ms, what, by = armer()) => { const t = { fn, ms, at: clock.at + ms, beat: what === 'a beat of', name: `${what} ${lasts(ms)}, ${by}`, unref() { return t; }, ref() { return t; }, hasRef: () => false, refresh() { t.at = clock.at + ms; return t; }, close() { held.delete(t); return t; }, [Symbol.toPrimitive]: () => NaN }; held.add(t); if (by !== WRITER) armed.add(t.name); return t; };
// the one timer of the process's store writer: held whatever its length, and never what a step owes (`writes` below)
const WRITER = 'schedule [store-writer]';
/** timers by their names, two of one name told apart by their order: «…», «… (2)» → [name, timer] */
const byName = (list) => { const n = new Map(); return list.map((t) => { const k = (n.get(t.name) || 0) + 1; n.set(t.name, k); return [k === 1 ? t.name : `${t.name} (${k})`, t]; }); };
/** the timers that stand now, each by itself */
export const standing = () => byName([...held]).map(([n]) => n).sort();
/** …and one of them, come to its time */
export function comes(name) { const hit = byName([...held]).find(([n]) => n === name); if (!hit) throw new Error(`no timer stands of that name: ${name}`); return fires(hit[1]); }
const fires = (t) => { if (t.beat) t.at = clock.at + t.ms; else held.delete(t); return t.fn(); };
let came = 0;
/** how often the writer's timer was taken as such: none = its function has another name now, and the numbers say less than they did */
export const writerCame = () => came;
const shortOut = new Set();   // the timers shorter than that, which run: a step is over when they have
globalThis.setTimeout = Object.assign(function setTimeout(fn, ms, ...a) {
  if (!holding) return realSetTimeout(fn, ms, ...a);
  const by = armer();
  if (by === WRITER) { came++; const t = fake(() => fn(...a), Number(ms) || 0, 'a timer of', by); t.due = clock.mono + t.ms; if (!rec) { const now = realSetTimeout(() => { shortOut.delete(now); writes(t); }, 0); shortOut.add(now); } return t; }   // between two steps it comes at once: whoever awaits a landing there is no settle's
  if (Number(ms) >= TIMER_HELD_MS) return fake(() => fn(...a), Number(ms), 'a timer of');
  const t = realSetTimeout(() => { shortOut.delete(t); fn(...a); }, ms); shortOut.add(t); return t;
}, realSetTimeout);
globalThis.setInterval = Object.assign(function setInterval(fn, ms, ...a) { return holding ? fake(() => fn(...a), Number(ms), 'a beat of') : realSetInterval(fn, ms, ...a); }, realSetInterval);
for (const name of ['clearTimeout', 'clearInterval']) { const orig = globalThis[name]; globalThis[name] = function (t) { if (t && held.has(t)) { held.delete(t); return; } shortOut.delete(t); return orig(t); }; }
for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(realSetTimeout))) if (!(k in globalThis.setTimeout)) { try { Object.defineProperty(globalThis.setTimeout, k, d); } catch { } }   // util.promisify's own form
export const sleep = (ms) => new Promise((r) => realSetTimeout(r, ms));

// ── THE STANDING CLOCK ──
export const STEP_MS = 61000;
const realNow = Date.now.bind(Date), realPerf = performance.now.bind(performance), realHr = process.hrtime.bind(process), hrMs = () => { const t = realHr(); return t[0] * 1e3 + t[1] / 1e6; };
const clock = { on: false, at: 0, perf: 0, asked: 0, mono: 0, monoAsked: 0 };
const asks = () => { if (++clock.asked % 1000 === 0) later(1); };   // a loop that waits by the clock alone ends
Date.now = function now() { if (!clock.on) return realNow(); asks(); return clock.at; };
performance.now = function now() { if (!clock.on) return realPerf(); asks(); return clock.perf; };
// the store writer's (process.hrtime): it stands with the others, and goes on to what the writer owes (writes)
process.hrtime = Object.assign(function hrtime(was) { if (!clock.on) return realHr(was); if (++clock.monoAsked % 1000 === 0) clock.mono += 1; const ns = Math.round(clock.mono * 1e6) - (was ? was[0] * 1e9 + was[1] : 0); return [Math.floor(ns / 1e9), ns % 1e9]; }, { bigint: process.hrtime.bigint });
export function later(ms) { clock.at += ms; clock.perf += ms; clock.mono += ms; }
/** …its count of questions begun again: where it moves by itself in a step is that step's own, and not of what ran before it */
const counts = () => { clock.asked = 0; clock.monoAsked = 0; };
// chance: while a world lives the same row of numbers for every hub, so a wait with some chance in it has one length and one name
const realRandom = Math.random; let chance = 1;
Math.random = function random() { if (!holding) return realRandom(); chance = (chance * 48271) % 2147483647; return chance / 2147483647; };
/** the store writer's timer `t` comes to its time, if it still stands */
function writes(t) { if (!held.delete(t)) return false; clock.mono = Math.max(clock.mono, t.due + 1); t.fn(); return true; }

const { createMessageManager, feedLive, feedPeerCard } = require(path.join(REPO, 'src/normalizers.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const { SessionStatusManager } = require(path.join(REPO, 'src/session-status.js'));
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const HARNESSES = require(path.join(REPO, 'src/harnesses/index.js'));
await import('./ledger-asked.mjs');   // B-574d (主开发 r16329): a hub whose guard was asked once already — what its very first turn waits for (the ledger's own write) is no look's cost. HERE: the home and the watch stand before any product file is read
const MADE = { AccountManager, UsageHistory, UserTodoManager, SessionStatusManager };
// the pass over the machine's own processes, asked after a jump's restart: never walked here
require(path.join(REPO, 'src/server/webui-pids.js')).refresh = () => { door('the pass over the machine\'s processes'); return null; };

/** WHAT THE WORLD HANDS IN THE HUB'S PLACE, every name of it with why: what it is asked to do is a door (a setting, a list, a store that is empty
 *  here answers in silence), and one that is null says so where the hub's wiring asks for it. makeHub's own `stands` holds exactly these names, or no hub is made */
export const HANDED = Object.freeze({
  app: 'the web server: no request comes, its routes are taken and never asked; the file door it carries is `fileDoor`', wss: 'the page sockets: none but the one a row opens (aPage)',
  serverSetting: 'the settings: a row\'s own, else unset', persistenceRouter: 'the person\'s own stores: empty', bootTrace: 'the boot\'s own trace', mountHealth: 'the mounts\' health: nothing is paused',
  broadcastToSession: 'a frame to the conversation\'s pages', broadcastActiveSessions: 'the list of conversations sent anew (its building reads each conversation: not in any row)', serverNotice: 'a notice to the person',
  noteModelSeen: 'the model list\'s own store (src/server/cli-env.js: at the first sight of a model after a start it reads its file, and may write it)', noteHarnessModels: 'the model list\'s own store',
  fdGauge: 'the gauge of open files', usage: 'the usage panel\'s program', deliver: 'the delivery ladder', consumeKeptOf: 'the kept record of an ended conversation, taken at a turn\'s end (src/server/boot-restore.js: no read on the loop by its text)',
  hosts: 'the machines: one stand-in, no device agent, no command and no transcript of it', telemetry: 'the counted events', permissionRules: 'the view of the permission rules', publishedPages: 'the pages an agent publishes',
  exitProxy: 'the machines\' exits', deviceMgr: 'the local device agent: null, as a hub has it whose switches are off', getSyncStore: 'the stores the pages share: none',
  wsApi: 'the conversations\' own acts (an end, a start): null, so a restart is judged and not carried out', resumeLine: 'the line the starts wait in: null, as above', resumeRoad: 'the road of a reopened conversation',
  bridgeWatch: 'the watch over the attached bridges', daemonPtyShim: 'the device agent\'s own stream: none',
  windowEngine: 'the app windows a conversation borrowed: none', rowName: 'what the thing of a grant\'s row is called: no name',   // which conversation a window runs asks these
  jobsWiring: 'the background jobs: none', designEngine: 'the design windows: none', portForwards: 'the port forwards: none', instanceUrl: 'the hub\'s own address: none',   // the deliverables\' registry asks these
});
/** an object that is not here: every method of it says that it was asked, and does nothing; `own` = what a row needs of it */
const standIn = (word, own = {}) => new Proxy(own, { get: (t, k) => (k in t ? t[k] : typeof k !== 'string' || k === 'then' || k === 'toJSON' ? undefined : (...a) => { void a; door(`${word}: ${k}`); }) });
/** a method call of `obj` said as a door, the object itself unchanged */
function saying(obj, word, only = null) {
  for (const k of new Set([...Object.keys(obj), ...Object.getOwnPropertyNames(Object.getPrototypeOf(obj) || {})])) {
    if (k === 'constructor' || k.startsWith('_') || (only && !only.test(k))) continue;
    let f; try { f = obj[k]; } catch { continue; }
    if (typeof f !== 'function') continue;
    try { obj[k] = function (...a) { door(`${word}: ${k}${k === 'authorize' && a[0] ? ` «${a[0].reason}»${a[0].hold === false ? ' (no hold)' : ''}` : (k === 'authorizeBatch' || k === 'previewBatch') && a[0] ? ` «${a[0].reason}»` : ''}`); return f.apply(this, a); }; } catch { }
  }
  return obj;
}

const made = (...parts) => ['made', 'up', ...parts, 'x'.repeat(8)].join('-');
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let seq = 0;
/** the one paired machine of the world (a conversation of it: `converse(w, { host: FAR })`) */
export const FAR = 'made-up-machine';

const monthOf = (ms) => new Date(ms).toISOString().slice(0, 7);
/** the hub's own name of an account's readings */
const keyOf = (backend, id, email = null) => require(path.join(REPO, 'src/server/usage-pool-engine.js')).groupKeyOf({ accountId: id, cache: null, email, ownBe: backend === 'claude' ? null : backend });
/** AN ACCOUNT, its id drawn until what is learned of it counts for ten minutes or less: a hub spreads that over seven and a half to twelve and a half by the
 *  id itself (rateTtlMs), so by a free draw a timer of ten minutes would meet it still good in one run and too old in the next */
function drawn(backend, prefix, make) {
  const { rateTtlMs } = require(path.join(REPO, 'src/usage-estimator.js')), real = crypto.randomBytes, lasting = (id) => rateTtlMs(keyOf(backend, id)) > 6e5;
  crypto.randomBytes = (n, ...a) => { let b = real(n, ...a); while (n === 6 && !a.length && lasting(`${prefix}-${b.toString('hex')}`)) b = real(6); return b; };
  let id; try { id = make().id; } finally { crypto.randomBytes = real; }
  if (!id.startsWith(prefix + '-') || lasting(id)) throw new Error('an account\'s id is made another way now: how long what was learned of it counts is left to chance');
  return id;
}
/** …AND ITS ADDRESS: a hub that has read who a member is signed in as keeps its readings under that address, and not under the id. Made up until what is learned under
 *  it counts for ten minutes or less, for the same reason */
const addressOf = (backend, i) => { const { rateTtlMs } = require(path.join(REPO, 'src/usage-estimator.js')); for (let n = 0; ; n++) { const a = `member${i}${n ? `-${n}` : ''}@example.com`; if (rateTtlMs(keyOf(backend, null, a)) <= 6e5) return a; } };
/** no hub of this world stands near a month's border, by the world's own clock: the ledger's newest month holds a day's work, in every run */
function offTheBorder() { const at = new Date(Date.now()), day = (m) => Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + m, 1), now = at.getTime(), H = 36e5; if (day(1) - now < 3 * H) later(day(1) + 7 * H - now); else if (now - day(0) < 7 * H) later(day(0) + 7 * H - now); }
/** the model a conversation of this harness runs, here and in the ledger's rows */
const modelOf = (backend) => (backend === 'claude' ? 'claude-fable-5' : backend === 'codex' ? 'gpt-5' : 'gemini-4-argon-high');
let rows = 0;
/** one answer in the usage ledger, as its scanner writes it */
const ledgerLine = (backend, member, pool, name, ts) => { const n = ++rows; return JSON.stringify({ rid: 'req_made_up_ledger_' + n, mid: 'msg_made_up_ledger_' + n, ts, sid: 'bbbbbbbb-0000-4000-8000-' + String(n % 7).padStart(12, '0'), be: backend, model: modelOf(backend), acct: member, ...(pool ? { pool } : {}), atype: 'subscription', aname: name, mode: 'chat', host: '', cwd: '/made/up', i: 1200, cw5: 0, cw1: 90000, cr: 420000, o: 9000, tier: 'standard' }) + '\n'; };
/** one reading of a member, as the engine's sweep keeps it (src/usage-anchors.js maybeRecord): `k` half hours before `now`, what it used of a window
 *  as of that window's one reset — the five-hour one turned over once in the time kept, the weekly never. A pair of them teaches a rate only within one window */
const anchorLine = (member, key, used, now, k, was) => { const at = now - k * 18e5, end = Math.floor(now / 1000) + 5 * 1800, here = k <= 5; return JSON.stringify({ ts: at + 5000, fetchedAt: at, source: 'on-demand', accountId: member, identityKey: key, buckets: { fiveHour: { u: here ? Math.max(0, used - 0.04 * k) : 0.04 * (ANCHOR_LINES + 1 - k), resetsAt: here ? end : end - 5 * 3600 }, sevenDay: { u: 0.2 - 0.01 * k, resetsAt: Math.floor(now / 1000) + 168 * 1800 }, scopedWeekly: [] }, prevFetchedAt: was, elapsedSec: was ? Math.round((at - was) / 1000) : null, costSince: was ? { total: 1.5, byFamily: { fable: 1.5, opus: 0, sonnet: 0, haiku: 0, other: 0 }, requests: 9 } : null }) + '\n'; };
/** WHERE A CONVERSATION OF THIS WORLD WORKS: a folder that is not there, under no temp folder — the usage walk passes over a folder of a suite's own
 *  (src/fixture-guard.js: one under the machine's temp folder), so a world whose place was its scratch root was walked or not by where TMPDIR stands */
const WORKS_IN = '/made/up/its-work', folderOf = (cwd) => cwd.replace(/[/._]/g, '-');
/** one answer in a transcript of Claude's, with what it used: what the usage walk takes into its ledger */
const answerLine = (sid, at) => { const n = ++rows; return JSON.stringify({ type: 'assistant', uuid: `dddddddd-0000-4000-8000-${String(n).padStart(12, '0')}`, sessionId: sid, cwd: '/made/up/other-work', requestId: 'req_made_up_talk_' + n, timestamp: new Date(at).toISOString(), message: { id: 'msg_made_up_talk_' + n, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'a made-up answer' }], usage: { input_tokens: 12, output_tokens: 240, cache_read_input_tokens: 42000, cache_creation_input_tokens: 900 } } }) + '\n'; };
/** THE TRANSCRIPTS A HUB THAT HAS RUN HAS COUNTED, of conversations that are not its own: three of Claude's, two of codex's, each read to its end (its cursor).
 *  Codex's lie in a folder of their day and bear their start: both are named by what they are, a row with a date in it is red the day after */
function madeTalks(now, words) {
  const cursors = {}, talks = [], day = new Date(now - 36e5 * 30).toISOString().slice(0, 10), put = (f, id, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); cursors[f] = { offset: Buffer.byteLength(text), lastRid: null, sid: id }; talks.push({ file: f, id }); words.push([id, '<another\'s id>']); };
  words.push([day.split('-').join(path.sep), '<a day>']);
  for (let i = 1; i <= 3; i++) { const id = `cccccccc-0000-4000-8000-${String(i).padStart(12, '0')}`; put(path.join(HOME, '.claude', 'projects', '-made-up-other-work', id + '.jsonl'), id, answerLine(id, now - i * 36e5)); }
  for (let i = 4; i <= 5; i++) { const id = `cccccccc-0000-4000-8000-${String(i).padStart(12, '0')}`; put(path.join(HOME, '.codex', 'sessions', ...day.split('-'), `rollout-${day}T00-00-0${i}-${id}.jsonl`), id, JSON.stringify({ timestamp: new Date(now - i * 36e5).toISOString(), type: 'session_meta', payload: { id, cwd: '/made/up/other-work', originator: 'made-up' } }) + '\n'); words.push([`${day}T00-00-0${i}`, '<its start>']); }
  return { cursors, talks };
}
const LEDGER_LINES = 24, ANCHOR_LINES = 12;
/** THE FILES A HUB THAT HAS RUN HAS and a new one has not: the usage ledger's two months with answers of each member, the transcripts it has counted with
 *  their cursors, each member's readings kept, and what was learned of them. Written before the ledger and the engine are made, which read them as they do at a start */
function madeHistory({ dataDir, backend, members, addresses, pool, used, words }) {
  const { anchorSlug } = require(path.join(REPO, 'src/usage-anchors.js')), { learnRates } = require(path.join(REPO, 'src/usage-estimator.js'));
  const hist = path.join(dataDir, 'usage-history'), anch = path.join(dataDir, 'usage-anchors'), now = Date.now(), month = monthOf(now), first = Date.parse(month + '-01T00:00:00Z'), before = monthOf(first - 1);
  fs.mkdirSync(hist, { recursive: true }); fs.mkdirSync(anch, { recursive: true });
  const shard = (m) => path.join(hist, `events-${m}.ndjson`), name = (i) => 'Member ' + 'ABCDEF'[i % members.length];
  let old = '', young = '';
  for (let k = LEDGER_LINES; k > 0; k--) members.forEach((id, i) => { old += ledgerLine(backend, id, pool, name(i), first - k * 36e5); young += ledgerLine(backend, id, pool, name(i), now - k * 9e5); });
  fs.writeFileSync(shard(before), old); fs.writeFileSync(shard(month), young); const { cursors, talks } = madeTalks(now, words); fs.writeFileSync(path.join(hist, '_cursors.json'), JSON.stringify(cursors));
  fs.writeFileSync(path.join(hist, '.attrib-rebake-v1'), JSON.stringify({ at: first }));   // its rows were named anew once, long ago: that pass reads every month whole, once in a hub's life
  const keys = members.map((id, i) => keyOf(backend, id, addresses[i])), files = keys.map((k) => path.join(anch, `anchors-${anchorSlug(k)}.ndjson`)), rates = {};
  members.forEach((id, i) => { const t = []; for (let k = ANCHOR_LINES; k > 0; k--) t.push(anchorLine(id, keys[i], used[i], now, k, k === ANCHOR_LINES ? null : now - (k + 1) * 18e5)); fs.writeFileSync(files[i], t.join('')); rates[keys[i]] = { computedAt: now - 36e5, nAnchors: ANCHOR_LINES, buckets: learnRates(t.map((x) => JSON.parse(x))) }; });
  fs.writeFileSync(path.join(anch, 'rates.json'), JSON.stringify(rates));
  return { month, keys, files, shard: shard(month), name, now, used, talks };
}
/** the newest month of the ledger, each member's readings and one transcript, one line longer than the hub last saw them (by a hand that is not its own: the readings by
 *  a repair of this hub's, which says so at its write — B-f8f8: a line nobody tells the hub of is no line of its past readings) */
export function grow(w) { unseen(() => { const { shard, files, keys, name, now, used, talks } = w.past; fs.appendFileSync(talks[0].file, answerLine(talks[0].id, now - 1000)); w.members.forEach((id, i) => { fs.appendFileSync(shard, ledgerLine(w.backend, id, w.P, name(i), now - 1000)); fs.appendFileSync(files[i], anchorLine(id, keys[i], used[i], now, 0, now - 18e5)); }); }); const { noteAnchorsRewritten } = require(path.join(REPO, 'src/usage-anchors.js')); w.past.files.forEach((f) => noteAnchorsRewritten(path.dirname(f), f)); }
/** THE KEPT READINGS TAKEN AWAY (a red control's half): this hub's estimator asks the files on the loop, as it did before the hub kept their lines */
export const unkept = (w) => { w.E.app.locals.usageEstimator._store = null; };

/** why no hub is made in this checkout, or null: the search for a transcript reads its data/remote-jsonl. One that is empty changes no number (a suite of this
 *  tree may have left it); one that holds something does, and is named */
export function foundIn(dir) { let has = []; try { has = fs.readdirSync(dir); } catch { } return has.length ? `the search for a transcript reads ${path.relative(REPO, dir) || dir}, and it holds ${has.slice(0, 3).join(', ')}${has.length > 3 ? ` and ${has.length - 3} more` : ''}: a hub or a suite that ran in this tree left it. Take it away and run this suite again` : null; }

/** THE HUB'S FILE DOOR, answered as its worker does (src/safe-fs-worker.js) and off the loop as there, by fs's promises: what goes through it is no call on the loop.
 *  An op nobody here has asked yet is a name the world has not */
const fileDoor = { call: async (op, { path: p, maxSize = 0 }) => {
  if (op === 'realpath') return { path: await fs.promises.realpath(p) };
  if (op !== 'stat' && op !== 'readText') return refused(`the file door's «${op}»`);
  const st = await fs.promises.stat(p);
  if (op === 'stat') return { isDirectory: st.isDirectory(), isFile: st.isFile(), size: st.size, mtimeMs: st.mtimeMs, birthtimeMs: st.birthtimeMs, mode: st.mode, uid: st.uid, gid: st.gid, dev: st.dev };
  if (maxSize && st.size > maxSize) throw Object.assign(new Error('too large'), { size: st.size });
  return { content: await fs.promises.readFile(p, 'utf-8'), size: st.size };
} };

/** ONE HUB over a scratch root. `backend` = the harness of its accounts; `pooled` = the conversations bill a pool of the three (its
 *  switches of a sign-in under a running process allowed or not: `hot`; no member left: billed or not, `billed`); `used` = each member's
 *  five-hour use; `overage` = what the first one's reading states of paid usage, `credits` = its stored reset credits */
export async function makeHub({ backend = 'claude', pooled = true, hot = true, used = [0.4, 0.1, 0.2], settings = {}, crossProvider = undefined, billed = undefined, overage = null, credits = null } = {}) {
  holding = true; chance = 1; counts();
  // an hour ahead of the machine's: a file of this world is never younger than the world's now, in the first row as in the last
  if (!clock.on) Object.assign(clock, { on: true, at: realNow() + 36e5, perf: realPerf() + 36e5, mono: hrMs() });
  offTheBorder();
  { const left = foundIn(path.join(OWN_DATA, 'remote-jsonl')); if (left) throw new Error(left); }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-record-reads-')); roots.push(root);
  const dataDir = path.join(root, 'data');
  for (const d of ['data/usage-cache', 'data/session-meta', 'data/session-buffers', 'data/sockets']) fs.mkdirSync(path.join(root, d), { recursive: true });
  const missing = lacks = new Set(); lives = true;
  const stands = {
    app: standIn('the web server', { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: { safeFs: fileDoor } }), wss: standIn('the page sockets', { clients: new Set() }),
    serverSetting: (k) => (k in settings ? settings[k] : undefined), persistenceRouter: standIn('the person\'s own stores', { readUserState: () => ({}), readSettings: () => settings }),
    bootTrace: standIn('the boot\'s own trace', { syncControl: false }), mountHealth: standIn('the mounts\' health', { paused: () => false }),
    broadcastToSession: (s, id, m) => door(`a frame to its pages: ${m && m.type}`), broadcastActiveSessions: () => door('the list of conversations sent anew'), serverNotice: () => door('a notice to the person'),
    noteModelSeen: () => door('the model list told of a model'), noteHarnessModels: () => door('the model list told of a harness\'s models'), fdGauge: standIn('the gauge of open files'),
    usage: standIn('the usage panel', { refreshViaCliPanel: async () => { door('the usage panel\'s program asked for a reading'); return null; } }),
    deliver: standIn('the delivery ladder'), consumeKeptOf: async () => { door('the kept record of an ended conversation taken'); },
    hosts: standIn('the machines', { get: (id) => (id === FAR ? { id: FAR, name: 'a paired machine' } : null), list: () => [], linkState: () => 'online', held: () => false,
      device: async () => { door('the device agent asked'); throw new Error('no device agent in the census\'s world'); }, _hostShell: async () => { door('a command on another machine'); return ''; },
      fetchSessionJsonl: async () => { door('a transcript fetched from another machine'); return null; }, harvestUsage: async () => { door('another machine asked for its usage ledger'); return { added: 0 }; } }),
    telemetry: standIn('the counted events', { record: () => door('a telemetry event') }), permissionRules: standIn('the view of the permission rules'), publishedPages: standIn('the published pages'), exitProxy: standIn('the machines\' exits'),
    deviceMgr: null, getSyncStore: () => { door('a store the pages share asked for'); return null; }, wsApi: null, resumeLine: null, resumeRoad: standIn('the road of a reopened conversation'), bridgeWatch: standIn('the watch over the bridges'), daemonPtyShim: () => { door('the device agent\'s own stream asked for'); return null; },
    windowEngine: standIn('the app windows'), rowName: () => { door('the name of a grant\'s row asked for'); return ''; },
    jobsWiring: standIn('the background jobs', { getJobs: () => null }), designEngine: standIn('the design windows', { heldWords: () => null }), portForwards: standIn('the port forwards', { list: () => [] }), instanceUrl: standIn('the hub\'s own address', { url: () => '' }),
  };
  const odd = [...Object.keys(stands).filter((k) => !(k in HANDED)), ...Object.keys(HANDED).filter((k) => !(k in stands))];
  if (odd.length) throw new Error(`a name the world hands in the hub's place without its line in HANDED, or a line without its name: ${odd.join(', ')}`);
  const E = {
    __dirname: root, path, fs, WS_OPEN: 1, console, process,
    require: (p) => (p.startsWith('./') ? require(path.join(REPO, p)) : require(p)),
    USAGE_CACHE_DIR: path.join(dataDir, 'usage-cache'), BUFFERS_DIR: path.join(dataDir, 'session-buffers'), META_DIR: path.join(dataDir, 'session-meta'), SOCKETS_DIR: path.join(dataDir, 'sockets'),
    DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(root, 'no-scanner'), PORT: 0,
    activeSessions: new Map(), _seenStreamTypes: new Set(), _arRestoreSettled: true,
    ...stands, autoResume: null, sessionBrain: null, noConvoRef: { map: new Map() }, feedLive, feedPeerCard,
  };
  E.adapterRegistry = createAdapterRegistry({ claudeCmd: 'claude', codexCmd: 'codex', chatWrapper: path.join(REPO, 'data/bin/chat-wrapper.js'), codexChatWrapper: path.join(REPO, 'data/bin/codex-chat-wrapper.js'), acpWrapper: path.join(REPO, 'data/bin/acp-wrapper.js'), acpCommands: {}, ptyWrapper: path.join(REPO, 'data/bin/pty-wrapper.js'), buffersDir: E.BUFFERS_DIR });
  /** a text of the hub's wiring, made in this world under the names of `names`; a name `file` takes by a plain require out of another file of the hub is that
   *  file's own; any other they have not is kept (`missing`) and thrown as in life */
  const evaluator = (names, file = 'server.js') => { const scope = new Proxy(names, {
    has: (t, k) => typeof k === 'string' && k !== '__world' && (k in t || !(k in globalThis)),
    get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (k in t) { if (t[k] === null && k in HANDED) door(`asked for and not here: ${k}`); return t[k]; } const at = wiringIn(file).required.get(k); if (at) { const m = require(path.join(REPO, path.dirname(file), at[0])); return at[1] ? m[at[1]] : m; } missing.add(String(k)); throw new ReferenceError(`${String(k)} is not in the census's world`); },
  }); return (text) => new Function('__world', `with (__world) { return (${text}\n); }`)(scope); };
  const ev = evaluator(E), byText = new Set(['sessionStatusKey']);
  /** what a module made, under the names server.js knows it by; server.js's own function around one of them by its text */
  const take = (of, made, said = (k, v) => v) => {
    for (const [to, k, text] of handsOf(wiringIn(), of)) if (text) { E[to] = ev(text); byText.add(to); } else if (!(to in E)) E[to] = said(k, made[k]);
    for (const [k, v] of Object.entries(made)) if (!(k in E) && !wiringIn().own.has(k)) E[k] = said(k, v);
  };
  E.sessionStatusKey = ev(wiring('named', 'sessionStatusKey'));
  E.CLAUDE_STREAM_TYPES = ev(wiring('named', 'CLAUDE_STREAM_TYPES'));
  const accs = require(path.join(REPO, 'src/server/harness-config-sync.js')).accessorsFor({ serverSetting: E.serverSetting, harnesses: HARNESSES });
  E.harnessSetting = accs.harnessSetting; E.harnessDeclares = accs.harnessDeclares;
  // the list of the conversations' changed ids (row B-f2a0): the hub's own over this root's data, made and installed before the first store that follows it, as server.js does
  const ids = require(path.join(REPO, 'src/server/id-changes-store.js')); E.idChanges = ids.install(ids.create(ev(wiring('create', './src/server/id-changes-store.js'))));
  E.reloginAsks = require(path.join(REPO, 'src/server/relogin-ask.js')).create({ todos: () => E.userTodos });   // the hub's own: every change of the accounts list goes to it (server.js onChange)
  for (const [name, as] of [['UserTodoManager', 'userTodos'], ['SessionStatusManager', 'sessionStatus'], ['AccountManager', 'accounts']]) E[as] = new MADE[name](ev(wiring('made', name)));
  const am = E.accounts, members = [], nowS = Math.floor(Date.now() / 1000);
  const words = [[folderOf(WORKS_IN), '<its folder>']];
  for (let i = 0; i < used.length; i++) {
    const name = 'Member ' + 'ABCDEF'[i], who = { accountUuid: `00000000-0000-4000-8000-00000000000${i + 1}`, emailAddress: addressOf(backend, i), organizationUuid: `10000000-0000-4000-8000-00000000000${i + 1}` };
    let id;
    if (backend === 'claude') {
      id = drawn(backend, 'sub', () => am.createSubscription({ name }));
      fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: made('a', i), refreshToken: made('r', i), expiresAt: Date.now() + 8 * 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
      fs.writeFileSync(path.join(am.subDir(id), '.claude.json'), JSON.stringify({ oauthAccount: who }), { mode: 0o600 });
    } else if (backend === 'codex') {
      id = drawn(backend, 'cxs', () => am.createCodexSubscription({ name }));
      fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: made('c', i), id_token: `${b64u({ alg: 'none', typ: 'JWT' })}.${b64u({ email: who.emailAddress, 'https://api.openai.com/auth': { chatgpt_plan_type: 'plus', chatgpt_account_id: who.accountUuid } })}.sig` } }));
    } else {
      let a = null; id = drawn(backend, am._credsOf(backend).idPrefix, () => (a = am.createHomeSubscription(backend, { name })));
      const T = require(path.join(REPO, 'src/harnesses', backend + '.js')).TOKEN_REL;
      if (T) { fs.mkdirSync(path.dirname(path.join(a.dir, T)), { recursive: true }); fs.writeFileSync(path.join(a.dir, T), 'LOGIN', { mode: 0o600 }); }
      am.finalizeHomeSubscription(id);
    }
    members.push(id); words.push([id, '<account>'], [who.emailAddress, '<address>']);
    const win = (u, h) => ({ utilization: u, usedPercent: u * 100, windowMinutes: h * 60, resetsAt: nowS + h * 1800 });
    fs.writeFileSync(path.join(E.USAGE_CACHE_DIR, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60e3, source: backend === 'codex' ? 'codex-rate-limits' : 'on-demand', ...(backend === 'codex' ? { limitId: 'codex' } : {}), fiveHour: win(used[i], 5), sevenDay: win(0.2, 168), ...(i === 0 && overage ? { overage: { ...overage, asOf: Date.now() - 60e3 } } : {}), ...(i === 0 && credits != null ? { resetCredits: { availableCount: credits, at: Date.now() - 60e3 } } : {}) }));
  }
  let P = null;
  if (pooled) {
    P = am.createPool({ name: 'stand-in', ...(backend === 'claude' ? {} : { backend }) }).id;
    if (!am.memberBoundPool(am.get(P))) am.setPoolTarget(P, members[0]);
    am.updatePool(P, { auto: true, hot, ...(crossProvider ? { crossProvider } : {}), ...(billed ? { billedLastResort: billed } : {}) });
    words.push([P, '<pool>']);
  }
  // who each member is signed in as is read before the hub looks at what is kept of it: the name its readings are kept under
  const shown = await quiet(async () => { for (const id of members) am.displayRefresh(id); await am.displaySettled(); return am.decisionList({ since: 0 }).accounts; });
  const past = madeHistory({ dataDir, backend, members, addresses: members.map((id) => { const a = shown.find((x) => x.id === id); return (a && a.email) || null; }), pool: P, used, words });
  E.usageHistory = new MADE.UsageHistory(ev(wiring('made', 'UsageHistory')));
  take('./src/server/usage-attribution.js', require(path.join(REPO, 'src/server/usage-attribution.js')).create(ev(wiring('create', './src/server/usage-attribution.js'))));
  const eng = require(path.join(REPO, 'src/server/usage-pool-engine.js')).create(ev(wiring('create', './src/server/usage-pool-engine.js')));
  // the engine's names as the wiring hands them on, each saying that it was called (`reached`: which of them a record's road comes to)
  const asked = (k, f) => Object.assign(function (...a) { if (rec) rec.reached.add(k); return f.apply(this, a); }, f);
  take('./src/server/usage-pool-engine.js', eng, (k, v) => (typeof v === 'function' && !k.startsWith('_') ? asked(k, v) : v));
  take('./src/server/goal-sync.js', require(path.join(REPO, 'src/server/goal-sync.js')).create(ev(wiring('create', './src/server/goal-sync.js'))));
  const so = require(path.join(REPO, 'src/server/session-stdout.js')).create(ev(wiring('create', './src/server/session-stdout.js')));
  take('./src/server/session-stdout.js', so);
  E.sessionBrain = require(path.join(REPO, 'src/server/session-brain.js')).create(ev(wiring('create', './src/server/session-brain.js')));
  take('sessionBrain', Object.fromEntries(['sbSeenFirst', 'claudeSideEffects', 'noteTurnFeed'].map((k) => [k, E.sessionBrain[k]])));
  const feedDevice = ev(wiring('set', 'hosts.onSessionEvents'));
  E.autoResume = require(path.join(REPO, 'src/server/auto-resume.js')).create(ev(wiring('create', './src/server/auto-resume.js')));
  E.autoResume.start();   // as the hub does in its next line (server.js): its own beat stands
  // which conversation a window runs (row B-8656: a chat's own line says that it was cleared, and the step is taken in that line's own turn), over the hub's own grants and the lines it keeps, as server.js makes them
  const GS = require(path.join(REPO, 'src/server/grants-store.js')); E.grants = GS.install(GS.create(ev(wiring('create', './src/server/grants-store.js'))));
  require(path.join(REPO, 'src/server/cleared-line.js')).install({ dataDir });
  require(path.join(REPO, 'src/server/window-standing.js')).wire(ev(wiring('wired', './src/server/window-standing.js')));
  // the modules that are handed their parts after their load, each by the text of the file that does it: server.js's in its names, the account routes' in theirs
  const door0 = { read: async () => { door('the harness\'s own usage read'); return { ok: false, status: 409, error: 'a stand-in' }; } };
  const ROUTES = 'src/server/account-usage-routes.js', R = { path, console, rootDir: root, accounts: am, activeSessions: E.activeSessions, usageDoor: door0, app: E.app, engine: eng, require: (p) => require(p.startsWith('.') ? path.join(REPO, 'src/server', p) : p) }, evR = evaluator(R, ROUTES);
  R.shownOf = evR(wiring('named', 'shownOf', ROUTES));
  for (const [file, modules] of Object.entries(CONFIGURED)) for (const m of modules) require(path.join(REPO, path.dirname(file), m)).configure((file === ROUTES ? evR : ev)(wiring('configured', m, file)));
  require(path.join(REPO, 'src/server/conversation-holders.js')).shared().prime();   // as the routes do in their next line
  // a name this file fills by hand and server.js has a function of its own for: not the hub's any more
  for (const k of Object.keys(E)) if (!(k in HANDED) && !byText.has(k) && wiringIn().own.has(k)) missing.add(`${k}, which server.js makes itself`);
  saying(eng.spendGuard, 'the spend guard', /^(?:authorize|authorizeBatch|previewBatch|note|release)$/);
  saying(E.autoResume, 'the automatic continue', /^(?:armIfEnabled|noteRecovered|noteQuotaReading|noteFireOutcome|noteNoPoolTarget|noteLanesOffered|fireNow|fireNowOnClaim|resumeBatch|forget)$/);
  saying(E.userTodos, 'the For-you tray', /^(?:add|setStatus|resolve|update)$/);
  saying(am, 'the accounts store', /^(?:ensureSessionPoolLink|setPoolTarget|dropSessionPoolLink|updatePool|noteDeviceRepoint)$/);
  // the one reader of the pools' links on a clock (B-54e3 U1c), by the hub's own line but for its door; its timer is not started, `keeps` is its beat
  const links = evaluator({ require: (p) => { const M = require(path.join(REPO, p)); return M.doorOver ? { ...M, doorOver: () => ({ readlink: (at) => fs.promises.readlink(at), names: (at) => fs.promises.readdir(at), ends: () => 0 }) } : M; }, accounts: am, activeSessions: E.activeSessions, app: E.app })(wiring('named', 'poolLinksBeat'));
  const w = { root, dataDir, am, eng, so, E, P, members, missing, words, backend, pooled, past, ev, feedDevice, links, sessions: E.activeSessions, waits: new Set() };
  // a hub that has run for a while: its folder replies in, its walk made and its ledger in memory (server.js: eight seconds after a start, whatever its accounts
  // are), each member judged twice — its past readings are read off the loop at the first ask (B-f8f8), and what they teach is learned at the next —, one pass of its pools made, every module loaded
  await keeps(w);
  quietly(() => E.usageHistory.scan()); await settle(w); quietly(() => E.usageHistory.warmStepped()); await settle(w);
  if (E.usageHistory.ledgerLoading()) throw new Error('the usage ledger of this hub still loads: what its first step asks would be a hub\'s first seconds');
  for (let i = 0; i < 2; i++) { for (const id of members) quietly(() => eng.quotaVerdictFor(id, { model: modelOf(backend) })); await settle(w); }
  if (P) { await quiet(async () => { await eng.maybePoolAutoSwitchForPool(P, { force: true }); }); await settle(w); }
  const groups = quietly(() => [...eng.usageIdentityGroupsCached().keys()]).sort(), kept = [...past.keys].sort();
  if (groups.join() !== kept.join()) throw new Error(`the readings kept in this world are not those of the hub's own accounts: ${kept.length} kept, ${groups.length} asked for (${groups.filter((k) => !kept.includes(k)).map((k) => k.split(':')[0]).join(', ')})`);
  return w;
}

export function quietly(fn) { const o = console.log, c = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return fn(); } finally { console.log = o; console.warn = c; console.error = e; } }
export async function quiet(fn) { const o = console.log, c = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = c; console.error = e; } }

/** what is at work for this process: a read sent off the loop and its close, a program and its pipes (they may close after it has ended, and its answer is told then), a thread that holds a job (src/safe-fs.js keeps its worker's port
 *  referenced for as long as it does). The store writer's thread and the usage ledger's are never referenced: they are asked themselves — the ledger's
 *  first load is asked for by a hub's first look at it and lands when its thread is done, its later looks read its folder off the loop (row B-9a2a) and land a slice a turn, and either lets the pools decide:
 *  a step that did not wait for it had those calls or had them not, by how busy the machine was */
const AT_WORK = /^(?:FSReq|CloseReq|DirHandle|Process|Pipe|MessagePort|Zlib)/;
const { storeWriter } = require(path.join(REPO, 'src/store-writer.js')), KNOWN = require(path.join(REPO, 'src/known-picture.js'));
void process.stdout; void process.stderr;   // this suite's own output: a pipe where it is read by a runner, opened at its first line otherwise, so after the count below
const tally = () => { const n = new Map(); for (const x of process.getActiveResourcesInfo()) n.set(x, (n.get(x) || 0) + 1); return n; }, born = tally();   // …and what stood before the first world is not the hub's
const ledgerOut = (w) => { const h = w && w.E && w.E.usageHistory; return !!(h && (h._rb || (h._evCache && h._evCache.absorbing))); };
const A_WRITE = 'a store\'s write';
const atWork = (w) => [...(ledgerOut(w) ? ['the usage ledger\'s load'] : []), ...(shortOut.size ? ['a timer of under 20 ms'] : []), ...[...tally()].filter(([x, n]) => AT_WORK.test(x) && n > (born.get(x) || 0)).map(([x]) => x), ...(storeWriter().stats().some((x) => x.inflight) ? [A_WRITE] : [])];
/** the kinds that stood when a step was over, and are none of those: judged by the rows, so that a new kind of work is not taken for none. A thread nobody
 *  references and a job of the thread pool (zlib, crypto) are in no such list: the writer's and the ledger's are asked themselves, another would not be seen */
export const stood = new Set();
const QUIET = 3, WAITING = 40, WRITES_MOST = 200, STEP_MOST_MS = 20000;
/** everything a step started has run: the turns of this process, what is at work for it, the writes the hub owes its disk, the rounds of the pools asked so far,
 *  a continue's record on its way: QUIET looks in a row with nothing at work. What is still awaited after WAITING of them waits for a held timer: it is asked no more
 *  on this hub (`waits`: said beside a slow row). A step that is not over in STEP_MOST_MS, or whose writes never end, is no measure: it throws, with what is still at work */
export async function settle(w) {
  const t0 = realPerf(); let wrote = 0;
  const asked = [['the pools\' rounds', w.eng && w.eng._poolRoundsSettled], ['a continue\'s record', w.E && w.E.autoResume && w.E.autoResume.whenSettled]];
  await quiet(async () => {
    for (let still = 0; ;) {
      const open = new Set();
      for (const [k, f] of asked) if (f && !w.waits.has(k)) { open.add(k); Promise.resolve(f()).then(() => open.delete(k), () => open.delete(k)); }
      for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r));
      const busy = atWork(w), comesNow = busy.length === 1 && busy[0] === A_WRITE && [...held].find((t) => t.due !== undefined && t.due <= clock.mono);   // one write waits for another's lane, and the writer's next turn, due now, is what lets it go
      if (comesNow) { still = 0; if (++wrote > WRITES_MOST) throw new Error(`the step's writes did not end: ${WRITES_MOST} of them`); writes(comesNow); continue; }
      if (busy.length) { still = 0; if (realPerf() - t0 > STEP_MOST_MS) throw new Error(`the step was not over in ${STEP_MOST_MS / 1000} s: still at work: ${[...new Set(busy)].join(', ')}`); await sleep(1); continue; }
      const owed = [...held].find((t) => t.due !== undefined);
      if (owed) { still = 0; if (++wrote > WRITES_MOST) throw new Error(`the step's writes did not end: ${WRITES_MOST} of them`); writes(owed); continue; }
      if (++still < QUIET) continue;
      if (!open.size) break;
      if (still >= WAITING) { for (const k of open) w.waits.add(k); still = 0; } else await sleep(1);
    }
  });
  for (const [x, n] of tally()) if (x !== 'Timeout' && x !== 'Immediate' && n > (born.get(x) || 0)) stood.add(x);
}

/** WHAT THE HUB KEEPS ON A CLOCK, read once more (the beats' own timers are held): the readings' folder, the links of its pools, its sign-ins */
async function keeps(w) {
  await quiet(async () => { for (const id of [...w.members, ...(w.P ? [w.P] : [])]) w.am.displayRefresh(id); await Promise.all([w.eng.usageFolder.refresh(), w.links.beat(), w.am.displaySettled()]); });
  await settle(w);
}
/** a conversation of the hub, attached to its parser by the hub's own road. `transcript`: in its own folder, in another one (the conversation moved), or nowhere */
export async function converse(w, { member = 0, host = null, extra = {}, fields = {}, account, transcript = 'its own folder' } = {}) {
  const n = ++seq, sid = `conv-${n}-${1791900000000 + n}`, cid = `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const L = [], wrote = [];
  const pty = { onData(cb) { L.push(cb); return { dispose() { const i = L.indexOf(cb); if (i >= 0) L.splice(i, 1); } }; }, onExit() { return { dispose() { } }; }, write(x) { wrote.push(String(x)); door('written to the program\'s input'); }, resize() { }, kill() { } };
  const bound = w.pooled && w.am.memberBoundPool(w.am.get(w.P));   // its conversation is the member's, with the pool's mark (src/ws-create.js)
  const holds = w.pooled && !bound && !host && account === undefined && w.backend === 'codex' ? w.members[member] : null;   // …and a program that keeps the account it starts on has that written down at its start (the same file): one without it gets no turn nobody typed (主开发 r18003)
  const s = {
    mode: 'chat', backend: w.backend, name: 'conversation ' + n, cwd: WORKS_IN, sockName: 'cw-' + sid, socketPath: path.join(w.dataDir, 'sockets', 'cw-' + sid), buffer: '', createdAt: Date.now() - 36e5,
    backendSessionId: cid, claudeSessionId: w.backend === 'claude' ? cid : null, clients: new Map(), _webuiId: sid, _accountId: account !== undefined ? account : w.pooled && !bound ? w.P : w.members[member], ...(bound ? { _poolMark: { pool: w.P } } : {}), ...(holds ? { _heldPoolMember: holds } : {}),
    _isStreaming: false, _autoResume: true, _spawnModel: modelOf(w.backend), ...(host ? { host, keeperSid: 'k-' + sid } : {}), ...extra,
  };
  s._normalizer = createMessageManager(w.backend, sid);
  w.words.unshift([sid, '<conversation>'], [cid, '<its id>']);
  // what a program that has run a while left on the disk: its transcript, and the wrapper's two files
  if (w.backend === 'claude' && transcript !== 'nowhere') { const d = path.join(HOME, '.claude', 'projects', transcript === 'another folder' ? '-made-up-other-folder' : folderOf(WORKS_IN)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, cid + '.jsonl'), JSON.stringify({ type: 'user', uuid: cid, sessionId: cid, cwd: WORKS_IN, timestamp: new Date(Date.now() - 36e5).toISOString(), message: { role: 'user', content: 'a first question' } }) + '\n'); }
  fs.writeFileSync(path.join(w.dataDir, 'session-buffers', sid + '.buf'), ''); fs.writeFileSync(path.join(w.dataDir, 'session-buffers', sid + '.json'), JSON.stringify({ sessionId: sid, model: s._spawnModel }));
  w.sessions.set(sid, s);
  await quiet(async () => {
    if (w.pooled && s._accountId === w.P && w.backend === 'claude') w.am.ensureSessionPoolLink(w.P, sid, w.members[member], { why: 'spawn' });
    w.so.writeSessionMeta(s.sockName, { name: s.name, cwd: s.cwd, backend: s.backend, backendSessionId: cid, claudeSessionId: s.claudeSessionId, webuiSessionId: sid, mode: 'chat', accountId: s._accountId, createdAt: s.createdAt, ...(holds ? { heldPoolMember: holds } : {}), ...fields }, { durable: true, whole: true });
  });
  await settle(w);
  // …and who pays it was looked at once: its rows of the slot record are read by the first look that misses them. A hub that does not know it after that lets no turn
  // go that nobody typed: every row of such a turn would count its refusal
  const lacking = () => quietly(() => KNOWN.known(() => { w.eng.payerUnknownOf(s); w.eng.noMemberOf(s); const to = w.eng.fireIdentityFor(s); if (to && to.key) w.eng.accountCredentialState(to.key); })).missing.filter((m) => m.why !== 'no-keeper' && m.why !== 'not-kept');
  let not = lacking(); for (let i = 0; i < 3 && not.length; i++) { await keeps(w); not = lacking(); }
  if (not.length && !host) throw new Error(`this hub does not know who pays its conversation: ${not.map((m) => `${m.what}, ${m.why}${m.code ? ` (${m.code})` : ''}`).join(' · ')}`);
  const c = { s, sid, cid, pty, wrote, w, say: (line) => { for (const cb of [...L]) cb(line); } };
  // …and what a connected bridge says first (dtach's two codes): one that never spoke is taken for dead, and nothing nobody typed is written into it
  c.attach = ({ speaks = true } = {}) => { w.so.setupSessionPty(s, sid, pty); if (speaks) c.say('\x1b[H\x1b[J'); };
  return c;
}

const SKIP_FIELDS = new Set(['buffer', 'pty', '_normalizer', 'clients', '_ptyOpenedAt']);
const sig = (v) => { if (v === null || typeof v !== 'object') return typeof v === 'function' ? 'fn' : String(v); if (v instanceof Map || v instanceof Set) return `${v.constructor.name} ${v.size} ${[...v.keys()].slice(0, 20).join()}`; try { return JSON.stringify(v).slice(0, 4000); } catch { return 'object'; } };
const stampsOf = (s) => { const o = {}; for (const k of Object.keys(s)) if (!SKIP_FIELDS.has(k)) o[k] = sig(s[k]); return o; };
const phase = () => ({ calls: 0, reads: {}, writes: {} });

/** ONE STEP WRITTEN DOWN: `fn` in one synchronous run, then what it left running, until this process's own turns are done; then each timer it left
 *  standing, once, at its time (the shortest first; the readings folder's beat goes on between them), with what that leaves running. `owes` =
 *  those timers by name, `then` = the timers those left standing, `keep(name)` = not brought to its time.
 *  → { run, after, later, doors, owes, then, stamps, reached, asked, threw } */
export async function measure(w, s, fn, { asked = true, keep = () => false } = {}) {
  await settle(w);
  world = w; later(STEP_MS);
  await keeps(w);
  const r = { run: phase(), after: phase(), later: phase(), doors: new Set(), reached: new Set(), asked: asked ? {} : null, watchFailed: null }, before0 = new Set(held);
  const left = (than) => byName([...held].filter((t) => !than.has(t) && t.due === undefined).sort((a, b) => a.at - b.at));
  r.phase = r.run;
  const before = s ? stampsOf(s) : {};
  let threw = null, out, answer = null;
  await new Promise((res) => setImmediate(res));   // a run of its own: no memo of the run before
  counts(); rec = r;
  try { out = quietly(fn); } catch (e) { threw = String((e && e.message) || e); }
  r.phase = r.after;
  let open = !!(out && typeof out.then === 'function');
  if (open) out.then((v) => { open = false; answer = v; }, (e) => { open = false; threw = String((e && e.message) || e); });
  else answer = out;
  try { await settle(w); } finally { rec = null; }
  const now = s ? stampsOf(s) : {};
  const mine = left(before0), known = new Set([...before0, ...mine.map(([, t]) => t)]);
  r.phase = r.later;
  for (const [name, t] of mine) {
    if (!held.has(t) || keep(name)) continue;   // an earlier one let it go
    if (t.at > clock.at) later(t.at - clock.at);
    await keeps(w);
    if (!held.has(t)) continue;
    await new Promise((res) => setImmediate(res));   // a run of its own
    counts(); rec = r;
    try { const p = quietly(() => fires(t)); if (p && typeof p.then === 'function') p.then(() => { }, () => { }); } catch (e) { threw ??= `${name}: ${String((e && e.message) || e)}`; }
    try { await settle(w); } finally { rec = null; }
  }
  const owes = mine.map(([n]) => n), then = [...new Set(left(known).map(([n]) => n))];
  if (open) owes.push('its answer has not come');
  const stamps = [...new Set([...Object.keys(before), ...Object.keys(now)])].filter((k) => before[k] !== now[k]).sort();
  const cut = (p) => ({ calls: p.calls, reads: sorted(p.reads), writes: sorted(p.writes) });
  return { run: cut(r.run), after: cut(r.after), later: cut(r.later), doors: [...r.doors].sort(), owes: owes.sort(), then: then.sort(), stamps, reached: [...r.reached].sort(), asked: r.asked, answer, threw, watchFailed: r.watchFailed };
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));

/** a hub whose step is done: the writer owes it nothing more, its held timers are dropped, and what its programs left in the home is gone (the next hub's walk of the home reads its own) */
export function endHub(w) { lives = false; if (world === w) world = null; for (const x of storeWriter().stats()) if (under(x.file, w.root) || under(x.file, HOME)) storeWriter().forget(x.file); for (const t of [...held]) if (t.due !== undefined) writes(t); held.clear(); for (const d of ['.claude/projects', '.codex/sessions']) fs.rmSync(path.join(HOME, d), { recursive: true, force: true }); try { require(path.join(REPO, 'src/server/after-turn-read.js')).stop(); } catch { } }
