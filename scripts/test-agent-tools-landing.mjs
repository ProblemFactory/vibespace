#!/usr/bin/env node
// test-agent-tools-landing — B-574d (lane lg-store-writes, 主开发 r11073): THE AGENT TOOLS LAND THROUGH THE STORE WRITER. The REAL
// src/server/agent-tool-generators.js over a scratch root, its landings through the REAL store writer; each law with its red copy:
//   ① LAW 1 — the roads that run the tools wait: right after create() the landings are in flight; a bound of 1 ms REFUSES by name
//      (never a set half old, half new); the bounded wait answers once every tool is on disk. RED: a toolsLanded that answers at once
//      — a road would find no hook on disk
//      Beyond the generator: a new conversation on ANY transport waits BEFORE its ladder (the ssh ladder ships data/bin; RED: the
//      wait after the remote ladders, local only); the Install on a paired machine sends nothing in flight (RED: no wait)
//   ② LAW 2 — a running tool never changes under it: a second create() with the same bytes writes NOTHING (the same file, its mtime);
//      the changed tool of ②③④ is the editor helper (editor/code: it carries the hub's port, so a new port lands it again)
//      a changed tool lands by a new file and a rename — a descriptor opened on the old script (a conversation running it) still
//      reads the old bytes. RED: the write in place (the release's) — the running script's bytes change under it
//   ③ LAW 3 — the mode rides the landing: a standing tool narrowed to 0700 stays 0700 (its execute bit with it) after a landing; a
//      new tool takes 0755 under the umask. RED: the exact 0755 — wider than the file stood
//   ④ LAW 4 — a landing that fails is said ONCE by its name, and the old tool stands whole. RED: the failure not said
//   ⑤ LAW 5 — create() makes no synchronous write: its synchronous fs calls counted (every one a read of its own templates)
//      RED: a planted synchronous write at each landing
//   r11208: ① held on a gate (the writer's door), never a race; S2 the bound on NO progress (RED: on the whole); S1 one landing a
//      file at a time (RED: a second dirty() replaces the writer's one listener); S7 the health check's heal waits (RED: no wait);
//      S5 a crash's temp swept at the start (RED: no sweep); ⑥ M1 — every act on the opt-out mark once, in the order of the presses,
//      never later by itself, each press bounded: (a)–(e), each RED 307aa967b's form
// Run: node scripts/test-agent-tools-landing.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, counts } = checker();
const ROOT = scratchDir('atland');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const GEN_REL = 'src/server/agent-tool-generators.js';
const GEN_SRC = fs.readFileSync(path.join(REPO, GEN_REL), 'utf8');
const GEN = require(path.join(REPO, GEN_REL));
const MC = mutantCopies('atland', REPO);
// r11007's split (主开发 r11208's follow, the kit's QUIET 9853 / 9984 ms past 9.5 s): the red copies run only in the heavy twin
// scripts/test-agent-tools-landing-reds.mjs (AGENT_TOOLS_LANDING_REDS=1 — the whole file and every red); the fast row keeps every green
// scene and every control that is not a mutant copy
const REDS = process.env.AGENT_TOOLS_LANDING_REDS === '1';
const COPIED = ['browser-verbs.js', 'browser-stuck.js', 'browser-passkey.js', 'browser-read-back.js', 'agent-cli-text.js', 'cli-call.js', 'fd-close.js', 'local-index.js'];
let n = 0;
let law5 = 'not read';   // ⑤'s figures, carried to the LAST line (a gate keeps a suite's last line: its TAILS)
/** a scratch root: the sources the copies read, nothing in data/bin yet */
function root() {
  const r = path.join(ROOT, `r${++n}`);
  fs.mkdirSync(path.join(r, 'src'), { recursive: true });
  for (const f of COPIED) fs.copyFileSync(path.join(REPO, 'src', f), path.join(r, 'src', f));
  return r;
}
/** the console's warnings while `fn` runs (the module says a failed landing there) */
async function warnings(fn) {
  const said = [], w = console.warn;
  console.warn = (...a) => { said.push(a.join(' ')); };
  try { return { value: await fn(), said }; } finally { console.warn = w; }
}
const make = (mod, rootDir, port = 41001) => mod.create({ rootDir, port });
// r11208 S7: A LANDING IS HELD ON A GATE, never raced against a clock — the store writer's door (the one process-wide writer: a mutant
// copy reaches the same one) holds every dirty() whose file `match`es until the leg releases it
const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
const realDirty = SW.dirty;
let gate = null;
SW.dirty = function (f, o, ...a) { if (gate && gate.match(f)) { gate.held.push(() => realDirty.call(this, f, o, ...a)); return undefined; } return realDirty.call(this, f, o, ...a); };
const holdLandings = (match) => {
  const g = { match, held: [] }; gate = g;
  return {
    count: () => g.held.length,
    releaseOne: () => { const go = g.held.shift(); if (go) go(); return !!go; },
    release: ({ reverse = false } = {}) => { if (gate === g) gate = null; const hs = reverse ? g.held.slice().reverse() : g.held.slice(); g.held.length = 0; for (const go of hs) go(); },
  };
};
/** a fact, waited for (bounded) — never a fixed sleep */
const until = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!fn(); };
const within = (r) => (f) => f.startsWith(r + path.sep);
const TOOL_NAMES = ['vibespace-hook.mjs', 'vibespace-status', 'code', 'vibespace-hook-register.mjs', ...COPIED.map((f) => ({ 'browser-verbs.js': 'vibespace-browser-verbs.js', 'browser-stuck.js': 'vibespace-browser-stuck.js', 'browser-passkey.js': 'vibespace-browser-passkey.js', 'browser-read-back.js': 'vibespace-browser-read-back.js', 'local-index.js': 'vibespace-local-index.js' })[f] || f)];
const allTools = (G) => [G.HOOK_CMD, G.STATUS_CMD, G.EDITOR_CMD, ...TOOL_NAMES.slice(3).map((n) => path.join(G.AGENT_BIN_DIR, n))];

console.log('① LAW 1: the roads that run the tools wait for their landings');
{
  const r = root();
  const h = holdLandings(within(r));
  const G = make(GEN, r);
  const handed = await until(() => h.count() >= 12);   // every landing handed to the writer and HELD there (the gate)
  const early = await G.toolsLanded({ why: 'a test spawn', boundMs: 200 });
  const hookEarly = fs.existsSync(G.HOOK_CMD);
  h.release();
  const after = await G.toolsLanded({ why: 'a test spawn' });
  const all = allTools(G), onDisk = all.filter((f) => fs.existsSync(f)).length;
  ok(handed && early.ok === false && early.held === false && /still being written to disk/.test(early.why || '') && /none landed for/.test(early.why || '') && /was not started/.test(early.why || ''), '① a road asked while the landings are HELD (none settles within its bound): REFUSED by name (never a set half old, half new)', early);
  ok(after.ok === true && onDisk === all.length, `① …released, the bounded wait answers once every tool is on disk (${onDisk} of ${all.length})`, { after, onDisk, of: all.length });
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const NOWAIT = MC.load(GEN_REL, anchored(GEN_SRC, '    if (!toolLandings.size) return Promise.resolve({ ok: true, waited: 0 });\n', '    return Promise.resolve({ ok: true, waited: 0 });\n', 'atland-no-wait'), 'atland-no-wait');
    const r2 = root(), h2 = holdLandings(within(r2));
    const G2 = make(NOWAIT, r2);
    await until(() => h2.count() >= 12);
    const t2 = await G2.toolsLanded({ why: 'a test spawn' });
    const hookAt = fs.existsSync(G2.HOOK_CMD);
    h2.release();
    await until(() => allTools(G2).every((f) => fs.existsSync(f)));   // its landings, uncounted by the copy, on disk before the next scene
    ok(t2.ok === true && hookAt === false && hookEarly === false, '① RED (no wait): the road is told «landed» while the hook is held, not on disk — it would run without it', { t2, hookAt, hookEarly });
  }
}

console.log('① (r13213 e) a start over a stop that left the tools owed: a road waits, and runs the NEW bytes, never yesterday\'s');
{
  // 主开发 r13213 (e): a stop leaves the tools owed (a store made again — test-store-writer-lanes ⑫ (r13213 a)), their files holding
  // yesterday's whole bytes. THE NEXT START lands every one again (the bytes compared), and a conversation started right after it waits
  // for those landings — its road answers only once every tool on disk is the NEW bytes. While it waits, a tool's write is URGENT (the
  // road's moment) and never rank 0 (made again)
  const r = root(), bin = path.join(r, 'data', 'bin');
  fs.mkdirSync(bin, { recursive: true });
  const h = holdLandings(within(r));
  const G = make(GEN, r);
  const all = allTools(G);
  for (const f of all) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'OLD — yesterday\'s bytes, left by the stop\n'); }
  const handed = await until(() => h.count() >= 12);
  let answered = null; const road = G.toolsLanded({ why: 'a conversation right after the start', boundMs: 8000 }).then((x) => { answered = x; return x; });
  await new Promise((res) => setImmediate(res));
  const waitedWhileHeld = answered === null && all.every((f) => /^OLD/.test(fs.readFileSync(f, 'utf8')));
  h.release();   // the landings reach the writer now (the gate held their dirty()) — as at a real start, BEFORE a road asks them
  const road2 = G.toolsLanded({ why: 'a second conversation', boundMs: 8000 });   // a road that begins to wait NOW asks every owed tool (hurryTools)
  const rows = all.map((f) => SW.stats().find((x) => x.file === f)).filter(Boolean);   // read in the same turn: nothing written yet
  const urgentNotRank0 = rows.length > 0 && rows.every((x) => x.rederived === true && x.rank !== 0) && rows.some((x) => x.urgent === true);
  const res = await road; await road2;
  const newBytes = all.filter((f) => !/^OLD/.test(fs.readFileSync(f, 'utf8'))).length;
  ok(handed && waitedWhileHeld && res.ok === true && newBytes === all.length && urgentNotRank0,
    `① (r13213 e) the road waited while the landings were held, then answered with every tool the NEW bytes (${newBytes} of ${all.length}); their writes urgent at the road's moment, never rank 0`, { handed, waitedWhileHeld, res, newBytes, of: all.length, rows: rows.slice(0, 3) });
  if (REDS) {   // the red copies ride the heavy twin
    const NOWAIT = MC.load(GEN_REL, anchored(GEN_SRC, '    if (!toolLandings.size) return Promise.resolve({ ok: true, waited: 0 });\n', '    return Promise.resolve({ ok: true, waited: 0 });\n', 'atland-e-no-wait'), 'atland-e-no-wait');
    const r2 = root(), h2 = holdLandings(within(r2)), G2 = make(NOWAIT, r2), all2 = allTools(G2);
    for (const f of all2) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'OLD — yesterday\'s bytes, left by the stop\n'); }
    await until(() => h2.count() >= 12);
    const t2 = await G2.toolsLanded({ why: 'a conversation right after the start' });
    const oldRun = all2.filter((f) => /^OLD/.test(fs.readFileSync(f, 'utf8'))).length;
    h2.release();
    await until(() => all2.every((f) => !/^OLD/.test(fs.readFileSync(f, 'utf8'))));
    ok(t2.ok === true && oldRun === all2.length, `① (r13213 e) RED (the road does not wait): the conversation would run yesterday's bytes (${oldRun} of ${all2.length} old)`, { t2, oldRun });
  }
}

console.log('① (r13296 (4)) ONE durable a tool A LANDING, never one a road');
{
  // 主开发 r13296 (4): a resume-all of N conversations starts N roads at once — each road's hurryTools asked a durable of every owed tool
  // (twelve waiters a road). Now a landing the writer holds is hurried ONCE: three roads in one turn ask each owed tool once. RED (the
  // heavy twin): hurryTools as it was — once a road (three a tool)
  const durableAsks = async (mod) => {
    const r = root(), h = holdLandings(within(r)), G = make(mod, r), all = allTools(G);
    await until(() => h.count() >= 12);
    h.release();   // the landings reach the writer now, no road waiting: owed, not yet urgent
    const asked = new Map(), realDurable = SW.durable;
    SW.durable = function (f, ...a) { if (typeof f === 'string' && within(r)(f)) asked.set(f, (asked.get(f) || 0) + 1); return realDurable.call(this, f, ...a); };
    let roads = [];
    try { roads = [1, 2, 3].map((k) => G.toolsLanded({ why: `conversation ${k} of a resume-all`, boundMs: 8000 })); } finally { SW.durable = realDurable; }
    const res = await Promise.all(roads);
    const counts = all.map((f) => asked.get(f) || 0);
    return { answered: res.every((x) => x.ok === true), most: Math.max(...counts), toolsAsked: counts.filter((x) => x > 0).length, total: counts.reduce((x, y) => x + y, 0), of: all.length };
  };
  const d1 = await durableAsks(GEN);
  ok(d1.answered && d1.most === 1 && d1.toolsAsked >= 1, `① (r13296 (4)) three roads at once: every owed tool asked ONE durable (${d1.total} asks over ${d1.toolsAsked} tools, never more than ${d1.most} a tool); every road answered`, d1);
  if (REDS) {
    const ONEAROAD = MC.load(GEN_REL, anchored(GEN_SRC, "  function hurryTools() { let W; try { W = SWr(); } catch { return; } for (const [f, landing] of toolLandings) { if (!path.isAbsolute(f) || path.basename(f).includes('(')) continue; /* a source's read, a crash's temps: no file of the writer's */ if (landing && typeof landing === 'object' && (typeof W.pending !== 'function' || W.pending(f))) { if (hurried.has(landing)) continue; hurried.add(landing); } try { const p = W.durable(f); if (p && typeof p.catch === 'function') p.catch(() => { }); } catch { } } }", "  function hurryTools() { for (const f of toolLandings.keys()) { if (!path.isAbsolute(f) || path.basename(f).includes('(')) continue; /* a source's read, a crash's temps: no file of the writer's */ try { const p = SWr().durable(f); if (p && typeof p.catch === 'function') p.catch(() => { }); } catch { } } }", 'atland-hurry-each-road'), 'atland-hurry-each-road');
    const d0 = await durableAsks(ONEAROAD);
    ok(d0.most === 3 && d0.total === 3 * d0.toolsAsked, `① (r13296 (4)) RED (hurryTools as it was): every road asks every owed tool again — ${d0.total} asks over ${d0.toolsAsked} tools`, d0);
  }
}

console.log('① S2: the bound is on NO PROGRESS, not on the whole — a slow, healthy disk never refuses a start');
{
  // the disk lands the twelve one after another, one every 80 ms (each well within the 800 ms bound, the whole ~1 s past it)
  const scene = async (mod) => {
    const rr = root(), hh = holdLandings(within(rr));
    const A = make(mod, rr, 41012);
    await until(() => hh.count() >= 12);
    const ask = A.toolsLanded({ why: 'a test spawn', boundMs: 800 });
    const tick = setInterval(() => { if (!hh.releaseOne()) clearInterval(tick); }, 80);
    const res = await ask;
    clearInterval(tick); hh.release();
    await until(() => allTools(A).every((f) => fs.existsSync(f)));
    return { ok: res.ok, why: res.why || null };
  };
  const g = await scene(GEN);
  ok(g.ok === true, '① S2 twelve landings settling one after another past the bound as a whole, each within it: the start WAITS and goes (no refusal)', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const WHOLE = MC.load(GEN_REL, anchored(GEN_SRC, '} else arm(); };   // progress: the bound starts again', '} };', 'atland-whole-bound'), 'atland-whole-bound');
    const x = await scene(WHOLE);
    ok(x.ok === false && /none landed for/.test(x.why || ''), '① S2 RED (the bound on the whole, this unit\'s first form): the same healthy disk refuses the start', x);
  }
}

console.log('① S1: one landing a file at a time — a later landing joins the one in flight');
{
  // two Install presses while the hook file is missing (each runs createHookHelper): the second and third landings of the same file;
  // the writer then hears them in the reverse order (the last press's write first)
  const scene = async (mod) => {
    const rr = root(), A = make(mod, rr, 41013);
    await A.toolsLanded();
    fs.rmSync(A.HOOK_CMD);
    const hh = holdLandings((f) => f === A.HOOK_CMD);
    A.createHookHelper();
    await until(() => hh.count() >= 1);
    A.createHookHelper(); A.createHookHelper();
    const joined = !(await until(() => hh.count() >= 3, 400));   // the cured landings JOIN the one in flight: nothing more reaches the writer
    hh.release({ reverse: true });
    const res = await A.toolsLanded({ why: 'a test spawn', boundMs: 600 });
    return { joined, ok: res.ok, onDisk: fs.existsSync(A.HOOK_CMD) };
  };
  const g = await scene(GEN);
  ok(g.joined && g.ok === true && g.onDisk, '① S1 three landings of one file: the later two JOIN the one in flight and compare again once it settled — every promise settles, the roads go', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const NOJOIN = MC.load(GEN_REL, anchored(GEN_SRC, '      if (prev) await prev.then(() => null, () => null);\n', '', 'atland-no-join'), 'atland-no-join');
    const x = await scene(NOJOIN);
    ok(!x.joined && x.ok === false, '① S1 RED (a second dirty() of the file while the first is owed — the writer\'s one listener replaced): a landing never answers and every later road is refused', x);
  }
}

console.log('① S2 (r11264 R3): every landing that settles is progress — a chain joined on one file never reads as none');
{
  // three landings of the hook file, the later two joined; each lands, and its file goes again (so the next one writes): one settles every
  // 250 ms against a 400 ms bound — the whole ~750 ms past it
  const scene = async (mod) => {
    const rr = root(), A = make(mod, rr, 41017);
    await A.toolsLanded();
    fs.rmSync(A.HOOK_CMD);
    const held = [], prev = SW.dirty;
    // 主开发 r13213: a SLOW LANDING is its ANSWER held, never its dirty() — a tool's write is paced unless a road waits (made again at
    // every start), and a dirty() held past the road's ask would reach the writer with the options of before it (no real caller can)
    SW.dirty = function (f, o, ...a) { if (f === A.HOOK_CMD && o && typeof o.onWritten === 'function') { const ow = o.onWritten; return prev.call(this, f, { ...o, onWritten: (ok2, err) => { held.push(() => { try { fs.rmSync(f, { force: true }); } catch { /* gone */ } ow(ok2, err); }); } }, ...a); } return prev.call(this, f, o, ...a); };
    let res = null;
    try {
      A.createHookHelper(); A.createHookHelper(); A.createHookHelper();
      await until(() => held.length >= 1);
      const ask = A.toolsLanded({ why: 'a test spawn', boundMs: 400 });
      const tick = setInterval(() => { const go = held.shift(); if (go) go(); }, 250);
      res = await ask; clearInterval(tick);
      while (held.length) held.shift()();
      await A.toolsLanded({ boundMs: 2000 });
    } finally { SW.dirty = prev; }
    return { ok: res && res.ok, why: res && res.why };
  };
  const g = await scene(GEN);
  ok(g.ok === true, '① R3 a chain of three landings joined on one file, each settling within the bound, the whole past it: every settle is progress — the road goes', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const CLEARONLY = MC.load(GEN_REL, anchored(GEN_SRC, "if (!toolLandings.size) toolsHeldSaid = false; } landingProgress(); };", "if (!toolLandings.size) toolsHeldSaid = false; landingProgress(); } };", 'atland-r3-clear-only'), 'atland-r3-clear-only');
    const x = await scene(CLEARONLY);
    ok(x.ok === false, '① R3 RED (progress only when a file\'s entry clears whole — ed17189d9\'s form): the joined chain reads as no progress and the road is refused', x);
  }
}

console.log('① S7: the health check heals the hook script and WAITS for it before anything reads it');
{
  const scene = async (mod) => {
    const rr = root(), A = make(mod, rr, 41014);
    await A.toolsLanded();
    fs.rmSync(A.HOOK_CMD);   // the script went missing mid-run
    const hh = holdLandings((f) => f === A.HOOK_CMD);
    let answered = false; const p = A.healHookScript().then((x) => { answered = true; return x; });
    await until(() => hh.count() >= 1);
    const answeredHeld = answered, onDiskHeld = fs.existsSync(A.HOOK_CMD);
    hh.release();
    const res = await p;
    await until(() => fs.existsSync(A.HOOK_CMD));
    return { answeredHeld, onDiskHeld, ok: res && res.ok };
  };
  const g = await scene(GEN);
  ok(!g.answeredHeld && !g.onDiskHeld && g.ok === true, '① S7 the heal answers only once the script is on disk (held: not answered)', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const NOHEAL = MC.load(GEN_REL, anchored(GEN_SRC, "return toolsLanded({ why: 'the hook health check' }); }", 'return Promise.resolve({ ok: true, waited: 0 }); }', 'atland-heal-no-wait'), 'atland-heal-no-wait');
    const x = await scene(NOHEAL);
    ok(x.answeredHeld && !x.onDiskHeld, '① S7 RED (the heal without its wait): the check reads on while the script is not on disk', x);
  }
}

console.log('S5: a temp a crash left beside a tool is swept at the start, off the loop');
{
  const scene = async (mod) => {
    const rr = root(), A = make(mod, rr, 41015);
    await A.toolsLanded();
    const left = path.join(A.AGENT_BIN_DIR, 'cli-call.js.tmp-999999-w'), mine = path.join(A.AGENT_BIN_DIR, `cli-call.js.tmp-${process.pid}-w`);
    fs.writeFileSync(left, 'left by a crash', { mode: 0o755 }); fs.writeFileSync(mine, 'this process\'s own');
    const B = make(mod, rr, 41015);   // the next start: every tool's bytes unchanged (nothing written, the writer's own sweep never runs)
    await B.toolsLanded();
    const r = { leftGone: !fs.existsSync(left), mineKept: fs.existsSync(mine) };
    try { fs.rmSync(mine); } catch { /* gone */ }
    return r;
  };
  const g = await scene(GEN);
  ok(g.leftGone && g.mineKept, 'S5 another process\'s temp beside a tool is removed at the start (a start waits for the sweep); this process\'s own is never touched', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const NOSWEEP = MC.load(GEN_REL, anchored(GEN_SRC, 'trackLanding(path.join(AGENT_BIN_DIR, \'(a crash\\\'s temps)\'), sweepToolTemps(', 'void ((', 'atland-no-sweep'), 'atland-no-sweep');
    const x = await scene(NOSWEEP);
    ok(!x.leftGone, 'S5 RED (no sweep at the start): the temp stands on the agents\' PATH for good', x);
  }
}

console.log('① LAW 1 beyond the generator: every start\'s ladder and the paired-machine install wait for the whole set');
{
  // a new conversation (a start, a resume, a delivery's reopen — every road of handleCreate) on ANY transport: the local ladder runs the
  // tools here, the ssh ladder tars data/bin to the machine it starts on (src/spawn/ssh.js), the dial ladder writes the editor there
  const WSC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const WAIT = "await toolsLanded({ why: 'a new conversation' })";   // the words both forms keep (the red moves the line and narrows its guard)
  const order = (src) => { const w = src.indexOf(WAIT); const ladders = ['spawnFor(h).terminal(', 'spawnFor(h).chat(', 'spawnFor(null)['].map((k) => src.indexOf(k)); return { w, ladders, ok: w > 0 && ladders.every((i) => i > w) }; };
  const o = order(WSC);
  ok(o.ok, '① a new conversation on ANY transport waits for the landings BEFORE its ladder — the local one, the ssh ladder that ships data/bin, the dial ladder (src/ws-create.js)', o);
  const waitLine = WSC.split('\n').find((l) => l.includes(WAIT)) + '\n';
  const XL = '          if (!data.hostId) await X_ENV?.ready?.();';
  const LATE = anchored(anchored(WSC, waitLine, '', 'atland-wait-gone'), XL, waitLine.replace("if (typeof toolsLanded === 'function') {", "if (!data.hostId && typeof toolsLanded === 'function') {") + XL, 'atland-wait-late');
  const ol = order(LATE);
  ok(!ol.ok && ol.w > 0 && ol.ladders[0] < ol.w && ol.ladders[1] < ol.w, '① RED (local starts only, after the remote ladders — this unit\'s first form): a start on a paired machine ships data/bin while a landing is in flight', ol);
  // the Install of the tools on a paired machine (POST /api/hosts/:id/agent-tools/install): nothing sent while a landing is in flight
  const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8');
  const HEAD = "app.post('/api/hosts/:id/agent-tools/install', ";
  const routeOf = async (src, landed) => {
    const i = src.indexOf(HEAD), j = src.indexOf('\n});\n', i);
    const sent = [];
    const hosts = { installAgentTools: async (id, dir) => { sent.push({ id, dir }); return { notLanded: [] }; } };
    // eslint-disable-next-line no-new-func
    const h = new Function('hosts', 'integrationEnabled', 'AGENT_BIN_DIR', 'toolsLanded', 'DAU', 'toolsMark', 'require', `return (${src.slice(i + HEAD.length, j + 2)});`)(hosts, () => true, '/x/bin', async () => landed, { byOfReq: () => 'human:me' }, async () => false, createRequire(path.join(REPO, 'src/server/exit-routes.js')));
    let out = null; const res = { status(c) { this.code = c; return this; }, json(b) { out = { status: this.code || 200, ...b }; return this; } };
    await h({ params: { id: 'h-0001' }, body: {}, headers: { 'sec-fetch-site': 'same-origin' } }, res);   // as the page presses it
    return { ...out, sent: sent.length };
  };
  const LANDING = { ok: false, why: 'the agent tools are still being written to disk (vibespace-status) after 10 s — the tools install on a paired machine was not started' };
  const held = await routeOf(ER, LANDING), free = await routeOf(ER, { ok: true, waited: 0 });
  ok(held.status === 503 && held.code === 'tools-landing' && held.sent === 0 && free.success === true && free.sent === 1, '① the Install on a paired machine while a landing is in flight: NOTHING sent, 503 by name (the page words it, zh / ja); landed: sent once', { held, free });
  const ROUTE_WAIT = ER.split('\n').find((l) => l.includes("toolsLanded({ why: 'the tools install on a paired machine' })")) + '\n';
  const NOWAITR = anchored(ER, ROUTE_WAIT, '', 'atland-install-no-wait');
  const x = await routeOf(NOWAITR, LANDING);
  ok(x.sent === 1, '① RED (the install that does not wait, the release\'s): the set is shipped while a landing is in flight', x);
}

console.log('② LAW 2: a running tool never changes under it; unchanged bytes are not written');
{
  const r = root();
  const G = make(GEN, r, 41002);
  await G.toolsLanded();
  const st0 = fs.statSync(G.STATUS_CMD);
  const G1 = make(GEN, r, 41002);   // the same bytes again
  await G1.toolsLanded();
  const st1 = fs.statSync(G.STATUS_CMD);
  ok(st1.ino === st0.ino && st1.mtimeMs === st0.mtimeMs, '② the same bytes again: NOT written (the same file, its mtime unmoved)', { ino: [st0.ino, st1.ino], mtime: [st0.mtimeMs, st1.mtimeMs] });
  const scene = async (mod, tag) => {
    const rr = root();
    const A = make(mod, rr, 41003);
    await A.toolsLanded();
    const before = fs.readFileSync(A.EDITOR_CMD);
    const fd = fs.openSync(A.EDITOR_CMD, 'r');   // a conversation running the script holds it open
    const B = make(mod, rr, 41004);   // the hub's port moved: the editor helper's bytes change (it carries the port)
    await B.toolsLanded();
    const buf = Buffer.alloc(before.length); fs.readSync(fd, buf, 0, buf.length, 0); fs.closeSync(fd);
    const now = fs.readFileSync(A.EDITOR_CMD);
    return { tag, changed: !now.equals(before), runningKept: buf.equals(before) };
  };
  const g = await scene(GEN, 'cured');
  ok(g.changed && g.runningKept, '② a changed tool lands by a NEW FILE and a rename: the running script (its descriptor) keeps its own bytes', g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const INPLACE = MC.load(GEN_REL, anchored(GEN_SRC, "        try { SWr().dirty(dst, { name: 'agent-tools.write', produce: () => b, mode: keep, makeDir: true, rederived: true, answers: true, ...(roadsWaiting > 0 ? { urgent: true } : {}), onWritten: done }); }\n", "        try { fs.mkdirSync(path.dirname(dst), { recursive: true }); const fdw = fs.openSync(dst, fs.existsSync(dst) ? 'r+' : 'w', keep); fs.writeSync(fdw, b, 0, b.length, 0); fs.ftruncateSync(fdw, b.length); fs.closeSync(fdw); done(true); }\n", 'atland-in-place'), 'atland-in-place');
    const x = await scene(INPLACE, 'in-place');
    ok(x.changed && !x.runningKept, '② RED (the write in place, the release\'s): the running script\'s bytes change under it', x);
  }
}

console.log('③ LAW 3: the mode rides the landing, never wider than the tool stood');
{
  const scene = async (mod) => {
    const rr = root();
    const A = make(mod, rr, 41005);
    await A.toolsLanded();
    const fresh = fs.statSync(A.EDITOR_CMD).mode & 0o777;
    fs.chmodSync(A.EDITOR_CMD, 0o700);   // the owner narrowed it
    const B = make(mod, rr, 41006);   // a new port: the editor helper lands again
    await B.toolsLanded();
    return { fresh: fresh.toString(8), after: (fs.statSync(A.EDITOR_CMD).mode & 0o777).toString(8) };
  };
  const um = process.umask(); process.umask(um);
  const g = await scene(GEN);
  ok(g.after === '700' && g.fresh === (0o755 & ~um).toString(8), `③ a new tool takes 0755 under the umask (${g.fresh}); a tool that stood 0700 stays 0700 after a landing, its execute bit with it`, g);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    const EXACT = MC.load(GEN_REL, anchored(GEN_SRC, '      const keep = ((st && keepStanding ? st.mode : mode & ~umaskNow()) & 0o777) | (mode & 0o100);\n', '      const keep = mode;\n', 'atland-exact-mode'), 'atland-exact-mode');
    const x = await scene(EXACT);
    ok(x.after === '755', '③ RED (the exact 0755): the tool ends readable wider than it stood', x);
  }
}

console.log('④ LAW 4: a landing that fails is said once by name; the old tool stands whole');
{
  const scene = async (mod) => {
    const rr = root();
    const A = make(mod, rr, 41007);
    await A.toolsLanded();
    const before = fs.readFileSync(A.EDITOR_CMD), dir = path.dirname(A.EDITOR_CMD);
    fs.chmodSync(dir, 0o555);   // the editor's folder refuses a new file
    let w = null, now = null;
    try { w = await warnings(async () => { const B = make(mod, rr, 41008); return B.toolsLanded(); }); now = fs.readFileSync(A.EDITOR_CMD); } finally { fs.chmodSync(dir, 0o755); }   // a new port: the editor helper must land again
    return { whole: now.equals(before), said: w.said.filter((l) => /the editor helper \(editor\/code\) did not land/.test(l)).length };
  };
  if (process.getuid && process.getuid() === 0) console.log('  SKIP ④: root ignores a folder\'s mode');
  else {
    const g = await scene(GEN);
    ok(g.whole && g.said === 1, '④ the folder refuses: the landing is SAID ONCE by the tool\'s name, the old tool whole under it', g);
    if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
      const MUTE = MC.load(GEN_REL, anchored(GEN_SRC, "          if (!toolSaid.has(dst)) { toolSaid.add(dst); console.warn(", "          if (false) { toolSaid.add(dst); console.warn(", 'atland-unsaid'), 'atland-unsaid');
      const x = await scene(MUTE);
      ok(x.whole && x.said === 0, '④ RED (the failure not said): nobody learns the tool did not land', x);
    }
  }
}

console.log('⑤ LAW 5: create() makes no synchronous write');
{
  const NAMES = ['writeFileSync', 'renameSync', 'mkdirSync', 'chmodSync', 'unlinkSync', 'rmSync', 'copyFileSync', 'openSync', 'readFileSync', 'existsSync', 'statSync'];
  const real = {}, calls = {};
  let G = null;
  const r5 = root();   // the scratch root (its sources copied) BEFORE the count: only create()'s own calls are counted
  for (const k of NAMES) { real[k] = fs[k]; calls[k] = 0; fs[k] = (...a) => { calls[k]++; return real[k](...a); }; }
  const t0 = process.hrtime.bigint();
  try { G = make(GEN, r5, 41009); } finally { for (const k of NAMES) fs[k] = real[k]; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  await G.toolsLanded();
  const writes = ['writeFileSync', 'renameSync', 'mkdirSync', 'chmodSync', 'unlinkSync', 'rmSync', 'copyFileSync', 'openSync'].reduce((a, k) => a + calls[k], 0);
  law5 = `create() made ${writes} synchronous write(s); ${calls.readFileSync} readFileSync, ${calls.existsSync} existsSync, ${calls.statSync} statSync; ${ms.toFixed(1)} ms over a scratch root`;
  ok(writes === 0, `⑤ create() made ${writes} synchronous write(s); its synchronous reads: ${calls.readFileSync} readFileSync, ${calls.existsSync} existsSync, ${calls.statSync} statSync — ${ms.toFixed(1)} ms in all over this scratch root`, calls);
  if (REDS) {   // r11007's split: the red copies ride the heavy twin (scripts/test-agent-tools-landing-reds.mjs)
    // ⑤ RED: a planted synchronous write (the release's ensureDir, put back at the head of each landing) — the count reads it
    const SYNCW = MC.load(GEN_REL, anchored(GEN_SRC, '    const prev = toolLandings.get(dst) || null;\n', '    fs.mkdirSync(path.dirname(dst), { recursive: true }); const prev = toolLandings.get(dst) || null;\n', 'atland-sync-write'), 'atland-sync-write');
    const rx = root(); let wx = 0; const realMk = fs.mkdirSync; fs.mkdirSync = (...a) => { wx++; return realMk(...a); };
    let GX = null; try { GX = make(SYNCW, rx, 41016); } finally { fs.mkdirSync = realMk; }
    await GX.toolsLanded();
    ok(wx >= 1, `⑤ RED (a planted synchronous write at each landing): create() made ${wx} synchronous mkdir(s) — the count catches it`, { wx });
  }
}

console.log('⑥ LAW 4 (r11208 M1): every act on the opt-out mark is done once, in the order of the presses, never later by itself');
{
  // the Install's removal held on a gate at whichever door the form uses (the writer's removeAfter: 307aa967b's; the unlink: the cure's),
  // and a mark write's ANSWER held while the write itself lands (a slow answer lane)
  const realRemoveAfter = SW.removeAfter, realUnlink = fs.promises.unlink;
  let rmGate = null, answerGate = null;
  SW.removeAfter = function (f, ...a) { if (rmGate && path.resolve(String(f)) === rmGate.file) return new Promise((res) => { rmGate.held.push(() => res(realRemoveAfter.call(this, f, ...a))); }); return realRemoveAfter.call(this, f, ...a); };
  fs.promises.unlink = function (f, ...a) { if (rmGate && path.resolve(String(f)) === rmGate.file) return new Promise((res, rej) => { rmGate.held.push(() => realUnlink.call(this, f, ...a).then(res, rej)); }); return realUnlink.call(this, f, ...a); };
  const gatedDirty = SW.dirty;
  SW.dirty = function (f, o, ...a) { if (answerGate && f === answerGate.file && o && typeof o.onWritten === 'function') { const ow = o.onWritten; return gatedDirty.call(this, f, { ...o, onWritten: (ok, err) => { answerGate.held.push(() => ow(ok, err)); } }, ...a); } return gatedDirty.call(this, f, o, ...a); };
  const holdRemoval = (file) => { const g = { file: path.resolve(file), held: [] }; rmGate = g; return { count: () => g.held.length, release: () => { if (rmGate === g) rmGate = null; const hs = g.held.slice(); g.held.length = 0; for (const go of hs) go(); } }; };
  const holdAnswer = (file) => { const g = { file, held: [] }; answerGate = g; return { count: () => g.held.length, release: () => { if (answerGate === g) answerGate = null; const hs = g.held.slice(); g.held.length = 0; for (const go of hs) go(); } }; };
  // r11264: the mark's READ planted at its own door (fs.promises.access): 'eio' answers EIO (not read), 'hold' never answers; the mark's
  // writes counted (a press on a mark not read, or one that stands, writes nothing); a write that fails planted at the writer's door
  const realAccess = fs.promises.access;
  let accessGate = null, failGate = null; const markWrites = [], markReads = [];   // r11312 S2: the mark's reads counted too
  fs.promises.access = function (f, ...a) { if (String(f).endsWith('.agent-hooks-optout')) markReads.push(f); if (accessGate && path.resolve(String(f)) === accessGate.file) return accessGate.mode === 'hold' ? new Promise(() => {}) : Promise.reject(Object.assign(new Error('EIO: a placed refusal'), { code: 'EIO' })); return realAccess.call(this, f, ...a); };
  const answerDirty = SW.dirty;
  SW.dirty = function (f, o, ...a) { if (typeof f === 'string' && f.endsWith('.agent-hooks-optout')) markWrites.push(f); if (failGate && f === failGate && o && typeof o.onWritten === 'function') { const ow = o.onWritten; setImmediate(() => ow(false, Object.assign(new Error('EIO: a placed refusal'), { code: 'EIO' }))); return undefined; } return answerDirty.call(this, f, o, ...a); };
  const HOME0 = process.env.HOME, FORCE0 = process.env.VIBESPACE_FORCE_AGENT_HOOKS;
  const home = path.join(ROOT, 'm1-home'); fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  process.env.HOME = home; process.env.VIBESPACE_FORCE_AGENT_HOOKS = '1';   // a scratch HOME: the generator writes only there (as test-presence-held's world)
  const world = async (mod, { markBoundMs = 5000 } = {}) => {
    const rr = root(), applied = [];
    const G = mod.create({ rootDir: rr, port: 41020, markBoundMs, applyThisMachine: (o) => { applied.push(o.strip ? 'strip' : o.hooks ? 'hooks' : 'apply'); return Promise.resolve({ ok: true, receipts: [], created: [], after: {} }); },
      homeRead: (fn) => Promise.resolve().then(fn).then((value) => ({ value }), (error) => ({ error })) });
    if (typeof G.rootFactsNow === 'function') await G.rootFactsNow();
    await G.toolsLanded();
    const last = () => [...applied].reverse().find((k) => k === 'hooks' || k === 'strip') || null;
    return { G, applied, last, mark: G.HOOK_OPTOUT_FILE, dataDir: path.dirname(G.HOOK_OPTOUT_FILE) };
  };
  const keep = (p) => { const k = setInterval(() => {}, 250); return Promise.resolve(p).finally(() => clearInterval(k)); };   // the scene keeps the loop while a press waits (the writer's thread is unref'd; 307aa967b's Remove has no bound of its own)
  const pending = (p, ms) => Promise.race([p.then(() => false, () => false), new Promise((r) => setTimeout(() => r(true), ms))]);   // still unanswered after ms (a NEGATIVE: only where the press must wait)
  // 307aa967b's form of the two acts (the round's find), planted back for the reds
  const cut = (src, from, to) => { const i = src.indexOf(from); return src.slice(i, src.indexOf(to, i) + to.length); };
  const NEW_INSTALL = cut(GEN_SRC, '  if (!auto) return markAct(', '\n'), NEW_REMOVE = cut(GEN_SRC, 'function removeAgentHooks() {', '\n}\n');
  const OLD_INSTALL = "  if (!auto) return SWr().removeAfter(HOOK_OPTOUT_FILE).then((r) => (r && (r.removed || r.why === 'absent') ? registerWhenLanded() : optOutMarkStuck({ code: (r && r.why) || 'not removed' })), (e) => optOutMarkStuck(e));\n", OLD_REMOVE = "function removeAgentHooks() {\n  // Durable: record the opt-out so startup won't re-register (finding #3). B-f276 (s1126): a mark that could not be WRITTEN removes\n  // nothing, by name (the Remove route says it) \u2014 the next start, finding no mark, would put the hooks back\n  // r11073: the mark lands through the store writer (a new file beside and a rename) and is AWAITED on disk before anything is removed\n  return new Promise((resolve) => {\n    const said = (e) => { const why = `the opt-out mark could not be written (${(e && e.code) || (e && e.message) || e}) \u2014 the hooks were not removed: the next start would have put them back. Try again`; console.warn(`[hooks] ${why}`); resolve({ ok: false, receipts: [], created: [], why }); };\n    try { SWr().dirty(HOOK_OPTOUT_FILE, { name: 'agent-hooks-optout.write', produce: () => new Date().toISOString() + '\\n', urgent: true, answers: true, onWritten: (ok, err) => (ok ? resolve(stripAgentHookEntries()) : said(err || { code: 'not landed' })) }); }\n    catch (e) { said(e); }\n  });\n}\n";
  const TODAY = !REDS ? null : MC.load(GEN_REL, anchored(anchored(GEN_SRC, NEW_INSTALL, OLD_INSTALL, 'atland-m1-install'), NEW_REMOVE, OLD_REMOVE, 'atland-m1-remove'), 'atland-m1-today');
  const asRoot = process.getuid && process.getuid() === 0;
  try {
    // (a) a failed write, the disk well again: NOTHING happens later
    const failedThenWell = async (mod) => {
      const w = await world(mod);
      fs.chmodSync(w.dataDir, 0o555);
      let rm = null; try { rm = await keep(w.G.removeAgentHooks()); } finally { fs.chmodSync(w.dataDir, 0o755); }
      const n0 = w.applied.length;
      await SW.durable(w.mark, { timeoutMs: 5000 });   // the writer's next try (its failure backoff kept): whatever it still owes the mark lands now
      await until(() => fs.existsSync(w.mark) || w.applied.slice(n0).includes('strip'), 300);
      return { told: rm && rm.ok, why: rm && rm.why, markLater: fs.existsSync(w.mark), stripLater: w.applied.slice(n0).filter((k) => k === 'strip').length };
    };
    // (b) an Install after a failed Remove: the hooks STAY
    const installAfterFailed = async (mod) => {
      const w = await world(mod);
      fs.chmodSync(w.dataDir, 0o555);
      try { await keep(w.G.removeAgentHooks()); } finally { fs.chmodSync(w.dataDir, 0o755); }
      await keep(w.G.ensureAgentHooks({ auto: false }));
      const n0 = w.applied.length;
      await SW.durable(w.mark, { timeoutMs: 5000 });
      await until(() => w.applied.slice(n0).includes('strip'), 300);
      return { installed: w.last() === 'hooks', mark: fs.existsSync(w.mark) };
    };
    if (asRoot) console.log('  SKIP ⑥ (a) (b): root ignores a folder\'s mode');
    else {
      const a = await failedThenWell(GEN);
      ok(a.told === false && /could not be written/.test(a.why || '') && !a.markLater && a.stripLater === 0, '⑥ (a) a Remove whose mark write FAILED, the disk well again: told «not removed», and NOTHING happens later (no mark lands, no strip runs)', a);
      if (REDS) { const ax = await failedThenWell(TODAY);
        ok(ax.markLater && ax.stripLater >= 1, '⑥ (a) RED (307aa967b: the failed write stays owed, its listener stays): the disk well again, the mark lands and the hooks are stripped with nobody told', ax); }
      const b = await installAfterFailed(GEN);
      ok(b.installed && !b.mark, '⑥ (b) an Install after a failed Remove: the hooks STAY (nothing of the failed write lands after it)', b);
      if (REDS) { const bx = await installAfterFailed(TODAY);
        ok(!bx.installed && bx.mark, '⑥ (b) RED (307aa967b): the failed Remove\'s owed write lands after the Install and strips its hooks — every later start reads «opted out»', bx); }
    }
    // (c) Install then Remove, the Install's removal held: the LAST press (Remove) holds
    const installThenRemove = async (mod) => {
      const w = await world(mod);
      await keep(w.G.removeAgentHooks());   // an earlier Remove that landed: the mark stands
      const hr = holdRemoval(w.mark);
      const pi = keep(w.G.ensureAgentHooks({ auto: false }));
      await until(() => hr.count() >= 1);
      const pr = keep(w.G.removeAgentHooks());   // the person presses Remove a moment later
      const removeWaits = await pending(pr, 300);
      hr.release();
      await pi; await pr;
      return { removeWaits, mark: fs.existsSync(w.mark), last: w.last() };
    };
    const c = await installThenRemove(GEN);
    ok(c.removeWaits && c.mark && c.last === 'strip', '⑥ (c) Install, then Remove while the Install\'s removal is held: the Remove waits its turn, and the LAST press holds (the mark stands, the hooks removed)', c);
    if (REDS) { const cx = await installThenRemove(TODAY);
      ok(!cx.mark && cx.last === 'hooks', '⑥ (c) RED (307aa967b: the two acts on two writer lanes, no order between them): the Install\'s late removal undoes the Remove told «removed»', cx); }
    // (d) Remove then Install, the Remove's write held: the LAST press (Install) holds
    const removeThenInstall = async (mod) => {
      const w = await world(mod);
      const hh = holdLandings((f) => f === w.mark);
      const pr = keep(w.G.removeAgentHooks());
      await until(() => hh.count() >= 1);
      const pi = keep(w.G.ensureAgentHooks({ auto: false }));
      const installWaits = await pending(pi, 300);
      hh.release();
      await pr; await pi;
      return { installWaits, mark: fs.existsSync(w.mark), last: w.last() };
    };
    const d = await removeThenInstall(GEN);
    ok(d.installWaits && !d.mark && d.last === 'hooks', '⑥ (d) Remove, then Install while the Remove\'s write is held: the Install waits its turn, and the LAST press holds (no mark, the hooks registered)', d);
    if (REDS) { const dx = await removeThenInstall(TODAY);
      ok(dx.mark && dx.last === 'strip', '⑥ (d) RED (307aa967b): the held write lands after the Install told «installed» and strips its hooks', dx); }
    // (e) each press answered within its bound: a mark write that lands but whose answer does not come
    const bounded = async (mod) => {
      const w = await world(mod, { markBoundMs: 300 });
      const ha = holdAnswer(w.mark);
      const t0 = Date.now(), pr = keep(w.G.removeAgentHooks());
      const late = await pending(pr, 1500);
      const ms = Date.now() - t0;
      const n0 = w.applied.length;
      ha.release();   // the late answer arrives
      const rm = await pr;
      await until(() => w.applied.slice(n0).includes('strip'), 300);
      return { answeredInBound: !late, ms, told: rm && rm.ok, mark: fs.existsSync(w.mark), stripAfter: w.applied.slice(n0).filter((k) => k === 'strip').length };
    };
    const e = await bounded(GEN);
    ok(e.answeredInBound && e.told === false && !e.mark && e.stripAfter === 0, `⑥ (e) a Remove whose write landed but whose answer did not come: answered within its bound (${e.ms} ms), «not removed» and TRUE — the mark removed again, no strip when the late answer comes`, e);
    if (REDS) { const ex = await bounded(TODAY);
      ok(!ex.answeredInBound, '⑥ (e) RED (307aa967b: the press waits on the writer with no bound): unanswered past 1.5 s', ex); }
    // ed17189d9's form of the Remove (the short round's finds), planted back for the reds of (f)–(j)
    const TIP_REMOVE = "function removeAgentHooks() {\n  // Durable: record the opt-out so startup won't re-register (finding #3). B-f276 (s1126): a mark that could not be WRITTEN removes\n  // nothing, by name (the Remove route says it) \u2014 the next start, finding no mark, would put the hooks back\n  // r11073: the mark lands through the store writer (a new file beside and a rename) and is AWAITED on disk before anything is removed.\n  // r11208 M1: the strip runs ONLY at the landing this press waited for; a write that failed (or did not answer within the bound) is\n  // FORGOTTEN by the writer \u2014 nothing of it lands afterwards (a write still in flight is unlinked again once it lands) \u2014 and said ONCE\n  // What the person is told is TRUE: a write that failed (or answered after the bound) is forgotten and its mark removed again \u2014 unless\n  // a mark stood before this press (an earlier Remove's): then nothing is undone and the words say the earlier Remove stands\n  return markAct(() => optOutMark().then((m) => m !== 'not', () => true).then((stood) => new Promise((resolve) => {\n    let answered = false, timer = null;\n    const said = (e) => { const code = (e && e.code) || (e && e.message) || e; const why = stood ? `the opt-out mark could not be written again (${code}) \u2014 nothing changed: the earlier Remove still stands` : `the opt-out mark could not be written (${code}) \u2014 the hooks were not removed: the next start would have put them back. Try again`; console.warn(`[hooks] ${why}`); resolve({ ok: false, receipts: [], created: [], why }); };\n    const answer = (ok, err) => {\n      if (answered) return;   // the writer's later answers: this press was answered\n      answered = true; clearTimeout(timer);\n      if (ok) { resolve(stripAgentHookEntries()); return; }\n      if (stood) { said(err || { code: 'not landed' }); return; }   // the mark stands either way: a late landing of this write changes nothing, and its answer is ignored\n      try { SWr().forget(HOOK_OPTOUT_FILE); } catch { /* no writer: nothing owed */ }   // nothing of it lands afterwards (a write in flight is unlinked again once it lands)\n      fs.promises.unlink(HOOK_OPTOUT_FILE).then(() => null, () => null).then(() => said(err || { code: 'not landed' }));   // a write that landed but answered late is undone\n    };\n    timer = setTimeout(() => answer(false, { code: `no answer from the data folder within ${Math.round(markBoundMs / 1000)} s` }), markBoundMs);\n    try { SWr().dirty(HOOK_OPTOUT_FILE, { name: 'agent-hooks-optout.write', produce: () => new Date().toISOString() + '\\n', urgent: true, answers: true, onWritten: (ok, err) => answer(ok, err) }); }\n    catch (e) { answer(false, e); }\n  })));\n}\n";
    const TIP = !REDS ? null : MC.load(GEN_REL, anchored(GEN_SRC, NEW_REMOVE, TIP_REMOVE, 'atland-r11264-tip'), 'atland-r11264-tip');
    // a1af69eb5's form of the Remove (r11312: the cure's own read), planted back for the reds of (k) and (h)'s S2 part
    const A1_REMOVE = "function removeAgentHooks() {\n  // Durable: record the opt-out so startup won't re-register (finding #3). B-f276 (s1126): a mark that could not be WRITTEN removes\n  // nothing, by name (the Remove route says it) \u2014 the next start, finding no mark, would put the hooks back.\n  // r11073: the mark lands through the store writer (a new file beside and a rename) and is AWAITED on disk before anything is removed.\n  // r11208 M1: the strip runs ONLY at the landing this press waited for; a write that failed (or did not answer within the bound) is\n  // FORGOTTEN by the writer \u2014 nothing of it lands afterwards (a write still in flight is unlinked again once it lands) \u2014 and said ONCE.\n  // r11264 THE MUST \u2014 THE MARK HAS THREE ANSWERS AND THE PRESS KEEPS THEM APART: READ AS STANDING \u2014 nothing is written (R2: nothing reads\n  // the mark's bytes, only its being there), the strip runs; READ AS ABSENT \u2014 the write, and on its failure the forgetting and the undo;\n  // NOT READ (an error other than absent, or no answer within the bound) \u2014 NOTHING is written, removed, stripped or owed, said by name.\n  // R1: THE BOUND IS COUNTED FROM THE ACT'S START (the read, the write and the undo after a failure inside it): at the bound the press is\n  // answered and the chain moves on (an undo still pending goes on, unawaited)\n  return markAct(() => new Promise((resolve) => {\n    let answered = false, phase = 'read', writeErr = null;\n    const secs = Math.round(markBoundMs / 1000);\n    const codeOf = (e) => (e && e.code) || (e && e.message) || e;\n    const said = (why) => { if (answered) return; answered = true; clearTimeout(bound); console.warn(`[hooks] ${why}`); resolve({ ok: false, receipts: [], created: [], why }); };\n    const notRead = (code) => said(`the opt-out mark could not be read (${code}) \u2014 nothing was changed: no mark written, no hook removed. Press Remove again`);\n    const notWritten = (code) => said(`the opt-out mark could not be written (${code}) \u2014 the hooks were not removed: the next start would have put them back. Try again`);\n    const strip = () => { if (answered) return; answered = true; clearTimeout(bound); resolve(stripAgentHookEntries()); };\n    const bound = setTimeout(() => {\n      if (phase === 'read') { notRead(`no answer within ${secs} s`); return; }\n      try { SWr().forget(HOOK_OPTOUT_FILE); } catch { /* no writer: nothing owed */ }   // nothing of the write lands afterwards\n      if (phase === 'write') fs.promises.unlink(HOOK_OPTOUT_FILE).then(() => null, () => null);   // a write that landed but did not answer is undone (unawaited)\n      notWritten(phase === 'undo' && writeErr ? codeOf(writeErr) : `no answer within ${secs} s`);\n    }, markBoundMs);\n    optOutMark().then((m) => {\n      if (answered) return;   // the read answered past the bound: the press was answered \u00abnot read\u00bb \u2014 nothing is written now\n      if (m === 'opted-out') { strip(); return; }   // READ AS STANDING (R2: not written again)\n      if (m !== 'not') { notRead((m && m.unread) || 'not read'); return; }   // NOT READ is neither standing nor absent\n      phase = 'write';\n      const landed = (ok, err) => {\n        if (answered || phase !== 'write') return;   // the writer's later answers: this press was answered\n        if (ok) { strip(); return; }\n        phase = 'undo'; writeErr = err || { code: 'not landed' };\n        try { SWr().forget(HOOK_OPTOUT_FILE); } catch { /* no writer: nothing owed */ }   // nothing of it lands afterwards (a write in flight is unlinked again once it lands)\n        fs.promises.unlink(HOOK_OPTOUT_FILE).then(() => null, () => null).then(() => notWritten(codeOf(writeErr)));   // a write that landed but answered late is undone (inside the bound)\n      };\n      try { SWr().dirty(HOOK_OPTOUT_FILE, { name: 'agent-hooks-optout.write', produce: () => new Date().toISOString() + '\\n', urgent: true, answers: true, onWritten: (ok, err) => landed(ok, err) }); }\n      catch (e) { landed(false, e); }\n    }, (e) => notRead(codeOf(e) || 'not read'));\n  }));\n}\n";
    const A1 = !REDS ? null : MC.load(GEN_REL, anchored(GEN_SRC, NEW_REMOVE, A1_REMOVE, 'atland-r11312-a1'), 'atland-r11312-a1');
    // (f) (g) THE MUST (r11264): a mark NOT READ is neither standing nor absent — the press writes, removes, strips and owes nothing
    const unreadPress = async (mod, { writeFails }) => {
      const w = await world(mod);
      const n0 = w.applied.length; markWrites.length = 0;
      accessGate = { file: path.resolve(w.mark), mode: 'eio' };
      if (writeFails) fs.chmodSync(w.dataDir, 0o555);
      let rm = null; try { rm = await keep(w.G.removeAgentHooks()); } finally { accessGate = null; if (writeFails) fs.chmodSync(w.dataDir, 0o755); }
      await SW.durable(w.mark, { timeoutMs: 5000 });   // the writer's next try: whatever it still owes the mark lands now
      const markAfter = fs.existsSync(w.mark), stripsAtPress = w.applied.slice(n0).filter((k) => k === 'strip').length;
      return { told: rm && rm.ok, why: rm && rm.why, writes: markWrites.length, markAfter, stripsAtPress };
    };
    if (asRoot) console.log('  SKIP ⑥ (f): root ignores a folder\'s mode');
    else {
      const f = await unreadPress(GEN, { writeFails: true });
      ok(f.told === false && /could not be read \(EIO\)/.test(f.why || '') && /nothing was changed/.test(f.why || '') && f.writes === 0 && !f.markAfter && f.stripsAtPress === 0, '⑥ (f) a Remove on a mark NOT READ (EIO), its write one that would fail: said by name, NOTHING written, nothing owed — the disk well again, no mark lands', f);
      if (REDS) { const fx = await unreadPress(TIP, { writeFails: true });
        ok(fx.writes >= 1 && fx.markAfter, '⑥ (f) RED (ed17189d9: not read counted as standing): the write is tried, stays owed, and the mark lands by itself — the next start strips', fx); }
    }
    const g = await unreadPress(GEN, { writeFails: false });
    ok(g.told === false && /could not be read \(EIO\)/.test(g.why || '') && g.writes === 0 && !g.markAfter && g.stripsAtPress === 0, '⑥ (g) a Remove on a mark NOT READ, its write one that would land: NOTHING written, nothing stripped', g);
    if (REDS) { const gx = await unreadPress(TIP, { writeFails: false });
      ok(gx.writes >= 1 && gx.markAfter && gx.stripsAtPress >= 1, '⑥ (g) RED (ed17189d9): the write lands and the hooks are stripped on a mark nobody read', gx); }
    // (h) (i) R1: each press answered within the bound counted from the act's START — the read held; the undo after a failure held
    const readHeld = async (mod, { s2 = false } = {}) => {
      const w = await world(mod, { markBoundMs: 600 });
      accessGate = { file: path.resolve(w.mark), mode: 'hold' };
      const t0 = Date.now(), pr = keep(w.G.removeAgentHooks());
      const late = await pending(pr, 2500), ms = Date.now() - t0;
      accessGate = null;
      const pi = keep(w.G.ensureAgentHooks({ auto: false }));   // the next press, behind it on the chain
      const lateI = await pending(pi, 2500);
      const rm = late ? null : await pr;
      let third = null;
      if (s2) {   // r11312 S2: the first read is still out (held for good) — a third press is answered at once, by name, and starts no second read
        const n0 = markReads.length, r3 = await keep(w.G.removeAgentHooks());
        third = { why: r3 && r3.why, reads: markReads.length - n0 };
      }
      return { answered: !late, ms, why: rm && rm.why, nextAnswered: !lateI, writes: markWrites.filter((x) => x === w.mark).length, third };
    };
    markWrites.length = 0;
    const h = await readHeld(GEN, { s2: true });
    ok(h.answered && /could not be read \(no answer within 1 s\)/.test(h.why || '') && h.writes === 0 && h.nextAnswered, `⑥ (h) a Remove whose READ never answers: answered within its bound (${h.ms} ms) «not read», nothing written — and the Install pressed behind it is answered too`, h);
    if (REDS) { const hx = await readHeld(TIP);
      ok(!hx.answered && !hx.nextAnswered, '⑥ (h) RED (ed17189d9: the bound armed after the read): the press is never answered, and every press behind it waits', hx); }
    ok(h.third && /an earlier read of the opt-out mark has not answered yet/.test(h.third.why || '') && /nothing was changed/.test(h.third.why || '') && h.third.reads === 0, '⑥ (h) r11312 S2: AT MOST ONE READ OF THE MARK IS OUT — a Remove pressed while the held read is still out is answered at once by name, nothing changed, and starts no second read', h.third);
    if (REDS) { const hy = await readHeld(A1, { s2: true });
      ok(hy.third && hy.third.reads >= 1, '⑥ (h) S2 RED (a1af69eb5: the chain moves past the held read): the third press starts a second read — each press on a held folder parks one more on the shared pool', hy.third); }
    const removalHeld = async (mod) => {
      const w = await world(mod, { markBoundMs: 600 });
      failGate = w.mark;   // the mark's write fails
      const hr = holdRemoval(w.mark);   // and every removal of the mark (the undo, then the Install's) does not answer
      const t0 = Date.now(), pr = keep(w.G.removeAgentHooks());
      const late = await pending(pr, 2500), ms = Date.now() - t0;
      failGate = null;
      const pi = keep(w.G.ensureAgentHooks({ auto: false }));
      const lateI = await pending(pi, 2500);
      hr.release();
      await Promise.race([Promise.all([pr, pi]), new Promise((r) => setTimeout(r, 2000))]);
      return { answered: !late, ms, nextAnswered: !lateI };
    };
    const ri = await removalHeld(GEN);
    ok(ri.answered && ri.nextAnswered, `⑥ (i) a Remove whose write failed and whose undo never answers: answered within its bound (${ri.ms} ms) — and the Install behind it answered within its own`, ri);
    if (REDS) { const rix = await removalHeld(TIP);
      ok(!rix.answered && !rix.nextAnswered, '⑥ (i) RED (ed17189d9: the words wait on an unbounded undo): the press is never answered, the chain held', rix); }
    // (j) R2: a Remove on a mark that STANDS owes the writer nothing (nothing reads the mark's bytes): not written again, the strip runs
    const standsAgain = async (mod) => {
      const w = await world(mod);
      await keep(w.G.removeAgentHooks());   // an earlier Remove that landed: the mark stands
      markWrites.length = 0; const n0 = w.applied.length;
      const rm = await keep(w.G.removeAgentHooks());
      return { writes: markWrites.length, strip: w.applied.slice(n0).includes('strip'), mark: fs.existsSync(w.mark), ok: !!(rm && rm.ok !== false) };
    };
    const j2 = await standsAgain(GEN);
    ok(j2.writes === 0 && j2.strip && j2.mark, '⑥ (j) a Remove on a mark that STANDS: not written again (the writer owes nothing), the strip runs, the mark stands', j2);
    if (REDS) { const jx = await standsAgain(TIP);
      ok(jx.writes >= 1, '⑥ (j) RED (ed17189d9): the standing mark is written again — a failed rewrite would stay owed for good', jx); }
    // (k) r11312 S1: WHAT A PRESS SAID STANDS IS NOT UNDONE BY AN EARLIER PRESS'S LATE WORK — Remove 1's write held past its bound (told
    // «not written»; its undo out, held at the removal's gate), then its write lands: the mark stands while that undo is out
    const earlierUndo = async (mod, { red = false } = {}) => {
      const w = await world(mod, { markBoundMs: 600 });
      const hh = holdLandings((f) => f === w.mark), hr = holdRemoval(w.mark);
      const r1 = await keep(w.G.removeAgentHooks());
      hh.release(); const stands = await until(() => fs.existsSync(w.mark), 5000);   // the disk answers: Remove 1's write lands
      const n0 = w.applied.length; markWrites.length = 0;
      const strips = () => w.applied.slice(n0).filter((x) => x === 'strip').length;
      if (red) {   // the ruling's order: Remove 2 strips on the standing mark and says «removed»; then the earlier undo lands
        const r2 = await keep(w.G.removeAgentHooks()); hr.release(); await until(() => !fs.existsSync(w.mark), 2000);
        return { why1: r1 && r1.why, stands, told2: !!(r2 && r2.ok), strips: strips(), markAfter: fs.existsSync(w.mark) };
      }
      const r2 = await keep(w.G.removeAgentHooks());   // the earlier undo does not answer within this press's bound: said by name, nothing changed
      const writes2 = markWrites.length, strips2 = strips();
      const p3 = keep(w.G.removeAgentHooks()); hr.release();   // Remove 3 waits for the earlier undo, which answers now — then writes its own mark
      const r3 = await p3;
      return { why1: r1 && r1.why, stands, told2: r2 && r2.ok, why2: r2 && r2.why, writes2, strips2, told3: !!(r3 && r3.ok), strips: strips(), markAfter: fs.existsSync(w.mark) };
    };
    const k = await earlierUndo(GEN);
    ok(/could not be written \(no answer within 1 s\)/.test(k.why1 || '') && k.stands && k.told2 === false && /an earlier press's removal of the opt-out mark has not answered \(no answer within 1 s\)/.test(k.why2 || '') && k.writes2 === 0 && k.strips2 === 0 && k.told3 && k.strips === 1 && k.markAfter,
      '⑥ (k) r11312 S1: Remove 1 told «not written», its write landing after it while its undo is out — the next Remove waits for that undo within its bound and says so by name, nothing changed; the one after it, the undo answered, writes its own mark: told removed, the mark stands at the end', k);
    if (REDS) { const kx = await earlierUndo(A1, { red: true });
      ok(kx.stands && kx.told2 && kx.strips >= 1 && !kx.markAfter, '⑥ (k) RED (a1af69eb5: a standing read trusted while an earlier press\'s undo is out): Remove 2 told removed, then the earlier undo takes the mark — the next start registers the hooks again', kx); }
  } finally {
    SW.removeAfter = realRemoveAfter; fs.promises.unlink = realUnlink; fs.promises.access = realAccess; SW.dirty = gatedDirty; rmGate = null; answerGate = null; accessGate = null; failGate = null;
    if (HOME0 === undefined) delete process.env.HOME; else process.env.HOME = HOME0;
    if (FORCE0 === undefined) delete process.env.VIBESPACE_FORCE_AGENT_HOOKS; else process.env.VIBESPACE_FORCE_AGENT_HOOKS = FORCE0;
  }
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed · ⑤ ${law5}`);
process.exit(counts.fail ? 1 : 0);
