#!/usr/bin/env node
// A CLAUDE TERMINAL ON A PAIRED MACHINE LEARNS ITS CONVERSATION FROM THAT MACHINE (row B-8656, part one, 主开发 r17851). Its program writes the id into a lock file of its own there, which this hub never sees: such a
// terminal showed no conversation for as long as it ran, and its Task Groups, what was ticked at its start and its saved settings waited for ever.
//   ① THE RULE IS ONE, on both sides: one table of made-up machines, judged as this computer's capture judges it and as a paired machine's agent does (src/claude-lock-rule.js)
//   ② WHOSE A LOCK IS stands on both sides of its read; a program that ended between the walk and the answer is none
//   ③ WHAT CROSSES THE LINK: an id, whether it began there and three times; no path, no user, nothing of another program
//   ④ ONE WALK ANSWERS FOR ALL that wait on a machine, and the hub's ladder is one for a machine
//   ⑤ WHAT THE HUB DOES WITH IT: taken as on this computer · held by another window: by nobody · a branch's source is not the branch's · two answers end the asking for as long as that program lives
//   ⑥ WHOSE IT IS: its start's own joins the Task Groups of its start, an older one brought back in it does not
//   ⑦ WHAT A PERSON READS
// The op over the real agent, through the dial bridge: scripts/test-sysinfo-op.mjs §4f. What was ticked at such a start: scripts/test-start-ticks.mjs. Every rule beside a copy of the product that lacks it, which is red for it.
// Run: node scripts/test-claude-there.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-claude-there-')); process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker(), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const RULE = 'src/claude-lock-rule.js', THERE = 'src/server/claude-there.js', OPSF = 'src/server/conversation-ops.js';
const LR = require('../src/claude-lock-rule.js'), CT = require('../src/server/claude-there.js'), OPS = require('../src/server/conversation-ops.js'), LOCK = require('../src/claude-lock-capture.js'), DF = require('../src/discovery-facts.js'), CODEX = require('../src/codex-session-store.js');
const TGW = require('../src/server/task-groups-wiring.js'), { TaskGroupManager } = require('../src/task-groups.js');
const MC = mutantCopies('claude-there', REPO), ruleWith = (a, b, tag) => MC.load(RULE, anchored(read(RULE), a, b, tag), tag);
/** the hub's ops over a changed copy of the ladder's file */
const thereWith = (a, b, tag) => MC.load(OPSF, anchored(read(OPSF), "require('./claude-there.js').create({", `require(${J(MC.write(THERE, anchored(read(THERE), a, b, tag), tag))}).create({`, tag + '-ops'), tag + '-ops');
let made = 0; const uuid = () => `0000beef-0000-4000-8000-${String(++made).padStart(12, '0')}`;
const T0 = Date.now() - 60000, quietly = async (fn) => { const { log, warn } = console, said = []; console.log = console.warn = (...a) => { said.push(a.join(' ')); }; try { return await fn(said); } finally { console.log = log; console.warn = warn; } };

// ── a machine made up: its processes by number { parent, when they started }, and the lock files its programs wrote ──────
let machines = 0;
function machine({ procs, locks }) {
  const dir = path.join(ROOT, `machine-${++machines}`, 'sessions'); fs.mkdirSync(dir, { recursive: true });
  for (const [pid, l] of Object.entries(locks)) fs.writeFileSync(path.join(dir, `${pid}.json`), typeof l === 'string' ? l : J({ pid: Number(pid), cwd: '/work', startedAt: T0 + 1000, procStart: String((procs[pid] || [])[1] || ''), ...l }));
  const statOf = (pid) => (procs[pid] ? { ppid: procs[pid][0], start: 'l' + procs[pid][1] } : null);
  return { dir, home: path.dirname(dir), statOf, isCli: (pid) => !!procs[pid] && procs[pid][2] === 'claude' };
}
const ROOTP = { pid: 100, start: 'l500' }, A = uuid(), B = uuid(), began = async () => true;
/** as a paired machine's agent judges it, by its child's whole work */
const there = async (m, L = LR, more = {}) => (await L.answersOf([[ROOTP.pid, ROOTP.start, T0, [m.dir], true]], { statOf: m.statOf, isCli: m.isCli, began, ...more }))[0];
/** …and as this computer's capture does, with the window's wrapper for that root */
const here = (m) => LOCK.pickClaudeLock({ locks: LOCK.readClaudeLocks(m.dir), createdAt: T0, claimed: null, pidDepth: LOCK.wrapperDepthOf(ROOTP.pid, (p) => (m.statOf(p) || { ppid: null }).ppid), isWriter: (l) => LOCK.lockWrittenByItsPid(l, { procStartOf: (p) => { const s = m.statOf(p); return s ? s.start.slice(1) : null; }, isCli: m.isCli }) });

console.log('— ① ONE RULE ON BOTH SIDES');
{
  const root = [1, 500], sh = [100, 510], TABLE = [
    ['its own program', { procs: { 100: root, 110: [100, 520, 'claude'] }, locks: { 110: { sessionId: A } } }, 'own'],
    ['its own program under a shell', { procs: { 100: root, 105: sh, 110: [105, 520, 'claude'] }, locks: { 110: { sessionId: A } } }, 'own'],
    ['one that its program runs holds another: the nearest is meant', { procs: { 100: root, 110: [100, 520, 'claude'], 120: [110, 530, 'claude'] }, locks: { 110: { sessionId: A }, 120: { sessionId: B } } }, 'own'],
    ['two as near as each other', { procs: { 100: root, 110: [100, 520, 'claude'], 111: [100, 521, 'claude'] }, locks: { 110: { sessionId: A }, 111: { sessionId: B } } }, 'ambiguous'],
    ['the nearest torn, a readable one below it', { procs: { 100: root, 110: [100, 520, 'claude'], 120: [110, 530, 'claude'] }, locks: { 110: '{"pid": 110, "sess', 120: { sessionId: B } } }, 'unread'],
    ['a file from before this terminal', { procs: { 100: root, 110: [100, 520, 'claude'] }, locks: { 110: { sessionId: A, startedAt: T0 - 5000 } } }, 'none'],
    ['a file of a program that is gone, its number used again', { procs: { 100: root, 110: [100, 540] }, locks: { 110: { sessionId: A, procStart: '520' } } }, 'none'],
    ['another terminal\'s program', { procs: { 100: root, 200: [1, 501], 210: [200, 520, 'claude'] }, locks: { 210: { sessionId: B } } }, 'none'],
    ['no program that keeps a lock', { procs: { 100: root, 110: [100, 520] }, locks: {} }, 'none'],
  ];
  const got = []; for (const [name, spec, want] of TABLE) { const m = machine(spec), a = await there(m), h = here(m); got.push([name, a.state, a.cid || null, h, want]); }
  ok(got.every(([, state, id, h, want]) => state === want && id === h && (want === 'own' ? id === A : id === null)), `${TABLE.length} made-up machines: the paired machine's agent names what this computer's capture takes, and where that takes none it says why`, got.filter(([, s, id, h, w]) => s !== w || id !== h));
  const far = await Promise.all(TABLE.map(([, spec]) => there(machine(spec), ruleWith('if (d < bestDepth) { best = l;', 'if (d >= (best ? bestDepth : 0)) { best = l;', 'the-farthest'))));
  ok(far[2].cid === B, 'RED, a copy of the rule that takes the farthest: a program that its program runs would name the window\'s conversation', far[2]);
  const became = await there(machine({ procs: { 100: [1, 500, 'claude'] }, locks: { 100: { sessionId: A } } })), again = await there(machine({ procs: { 100: [1, 700], 110: [100, 720, 'claude'] }, locks: { 110: { sessionId: A } } }));
  ok(became.cid === A && again.state === 'none', 'the terminal\'s shell that became the program itself is its own; a root whose number was used again is another program, and nothing below it is this terminal\'s', { became, again });
  const went = machine({ procs: { 100: root, 110: [100, 520, 'claude'] }, locks: { 110: { sessionId: A, sessionSince: T0 + 7000 } } }), since = [(await there(went)).since, (await there(machine(TABLE[0][1]))).since, LOCK.readClaudeLocks(went.dir)[0].sessionSince], deaf = (await there(went, ruleWith('since: Number(said.sessionSince) > 0 ? Number(said.sessionSince) : null', 'since: Number(said.since) > 0 ? Number(said.since) : null', 'another-field'))).since;
  ok(same(since, [T0 + 7000, null, T0 + 7000]) && deaf === null, 'since when its program runs that conversation is read out of the file by the name its program writes it under, on both sides; a file without it says none (RED: a copy that reads another field hears nothing)', { since, deaf });
  const m = machine(TABLE[0][1]), off = { ...fs.promises, readdir: async () => { throw Object.assign(new Error('denied'), { code: 'EACCES' }); } }, untold = (await LR.answersOf([[100, 'l500', T0, [path.join(ROOT, 'nobody')], false], [100, 'l500', T0, [path.join(ROOT, 'nobody')], true]], { statOf: m.statOf, isCli: m.isCli, began })).map((a) => a.state);
  ok((await there(m, LR, { fsp: off })).state === 'unread' && same(untold, ['unread', 'none']), 'a folder that cannot be read, or a home that the login shell did not name, is «not read», never «none»; a folder that is not there has none');
}

console.log('— ② BOTH SIDES OF THE READ');
{
  const spec = { procs: { 100: [1, 500], 110: [100, 520, 'claude'] }, locks: { 110: { sessionId: A, procStart: null } } };   // (an older program's file: it does not say when that started)
  /** its number, as asked the n-th time: 0 = gone */
  const turning = (m, starts) => { let n = 0; return { ...m, statOf: (pid) => { if (pid !== 110) return m.statOf(pid); const s = starts[Math.min(n++, starts.length - 1)]; return s ? { ppid: 100, start: 'l' + s } : null; } }; };
  const ask = async (starts, L = LR) => (await there(turning(machine(spec), starts), L)).state, ONCE = ruleWith('if (!now || now.start !== before.start) continue;', 'if (!now) continue;', 'asked-once');
  ok(same([await ask([520, 520]), await ask([520, 0]), await ask([520, 640])], ['own', 'none', 'none']), 'a program that ended, or whose number changed hands, while its file was read has no lock');
  ok(await ask([520, 640], ONCE) === 'own', 'RED, a copy that does not hold the second look against the first: the next program under that number is given the conversation of the one before');
  const wrong = machine({ procs: spec.procs, locks: { 110: { pid: 111, sessionId: A } } }), young = machine({ procs: { 100: [1, 500], 105: [100, 530], 110: [105, 520, 'claude'] }, locks: { 110: { sessionId: A } } }), OLD = ruleWith('if (!st || ticksOf(st.start) > ticksOf(under)) break;', 'if (!st) break;', 'any-parent');
  ok((await there(wrong)).state === 'none' && (await there(young)).state === 'none' && (await there(young, OLD)).state === 'own', 'a file that names another process than its own name does is nobody\'s; a parent younger than its child is a number used again (RED: a copy that climbs over it)');
  const rec = { openedAt: T0, birth: Promise.resolve(ROOTP) }, walk = async () => new Map([['100 l500', { pid: 100, start: 'l500', state: 'own', cid: A, since: null, by: [110, 'l520'], began: true }]]), GONE = ruleWith("return say(a.state === 'own' && !(await still(a.by)) ? { state: 'none' } : a);", 'return say(a);', 'not-asked-again');
  const of = async (still, L = LR) => (await L.answerFor(rec, { walk, platform: 'linux', still })).state;
  ok(await of(async () => true) === 'own' && await of(async () => false) === 'none' && await of(async () => false, GONE) === 'own', 'a program that ended between the walk and the answer is none (RED: a copy that does not look again says it is still there)');
  const self = LR.stillThere, stat = fs.readFileSync('/proc/self/stat', 'utf8'), mine = 'l' + stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
  ok(await self([process.pid, mine]) === true && await self([process.pid, 'l1']) === false && await self([2 ** 22 + 7, mine]) === false && await self(null) === false, 'that look is by the number and the start together');
}

console.log('— ③ WHAT CROSSES THE LINK');
{
  const inner = { pid: 100, start: 'l500', state: 'own', cid: A, since: T0 + 9, by: ['process-110', 'l520'], began: true, bornAt: T0 + 5, dir: '/home/somebody/.claude/sessions', cwd: '/home/somebody/work', user: 'somebody', other: B, openedAt: T0 };
  const out = LR.answerOf(inner), rest = ['none', 'ambiguous', 'unread', 'no-procfs', 'not-held', 'a new word', undefined].map((state) => LR.answerOf({ ...inner, state })), ALL = MC.load(RULE, anchored(read(RULE), 'return { state, cid: own ? a.cid : null,', 'return { ...a, state, cid: own ? a.cid : null,', 'all-of-it'), 'all-of-it');
  const CLOSED = ['state', 'cid', 'since', 'began', 'bornAt', 'why', 'at', 'openedAt', 'readAt', 'answered', 'parent', 'firstAt'], beyond = (a) => Object.keys(a).filter((k) => !CLOSED.includes(k));
  ok(same(out, { state: 'own', cid: A, since: T0 + 9, began: true, bornAt: T0 + 5, openedAt: T0 }) && [out, ...rest].every((a) => beyond(a).length === 0) && beyond(ALL.answerOf(inner)).length === 7 && !/somebody|process-110|l520/.test(J([out, rest])), 'its id, since when, whether it began there, when its file was made, and when that terminal was opened: that is all of it', out);
  ok(rest.every((r) => r.cid === null && r.since === null && r.began === null && !('bornAt' in r)) && same(rest.map((r) => r.state), ['none', 'ambiguous', 'unread', 'no-procfs', 'not-held', 'unread', 'unread']) && /somebody/.test(J(ALL.answerOf(inner))), 'any other answer names no conversation at all, and a word nobody knows is «not read» (RED: a copy that hands on what stands behind it names the folder and the user)', rest);
  ok(LR.answerOf({ ...inner, cid: '../../etc' }).state === 'unread' && same(LR.answerOf({ ...inner, began: null, why: 'birth-moves', at: T0 }), { state: 'own', cid: A, since: T0 + 9, began: null, why: 'birth-moves', at: T0, openedAt: T0 }) && !('why' in LR.answerOf({ ...inner, began: null, why: '/a/path' })), 'an id that is none is not handed on; why nobody can tell where it began is one of two words');
  const bare = (birth, platform) => LR.answerFor({ openedAt: T0, birth: Promise.resolve(birth) }, { walk: async () => new Map(), platform }), says = [await LR.answerFor(null, { walk: async () => { throw new Error('not asked'); } }), await bare(null, 'darwin'), await bare(null, 'linux'), await bare(ROOTP, 'linux'), await LR.answerFor({ openedAt: T0, birth: Promise.resolve(ROOTP) }, { walk: async () => null })].map((a) => a.state);
  ok(same(says, ['not-held', 'no-procfs', 'unread', 'unread', 'unread']), 'a terminal it did not open: not-held, and nothing is read for it; a machine with no process file system says that; a walk that failed, or that nobody looked for this one in, is «not read»', says);
  ok(same([...LR.answersRead([{ pid: 100, start: 'l500', state: 'own' }, { pid: 'x', start: 'l1' }, { pid: 7, start: '../x' }, null]).keys()], ['100 l500']) && LR.answersRead({ a: 1 }) === null, 'what the walk\'s own process prints is read by its form');
}

console.log('— ③b DID IT BEGIN THERE, BY THE FILE ITS PROGRAM WRITES');
{
  const home = path.join(ROOT, 'began'), dir = path.join(home, 'sessions'), cwd = '/work/harbour', projects = path.join(home, 'projects', require('../src/session-store.js').cwdToProjectDir(cwd)); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(projects, { recursive: true });
  const m = machine({ procs: { 100: [1, 500], 110: [100, 520, 'claude'] }, locks: {} }); fs.writeFileSync(path.join(dir, '110.json'), J({ pid: 110, sessionId: A, cwd, startedAt: Date.now(), procStart: '520' }));
  const at = async (openedAt) => { const [a] = await LR.answersOf([[100, 'l500', openedAt, [dir], true]], { statOf: m.statOf, isCli: m.isCli }); return a; };
  const unwritten = await at(T0); const f = path.join(projects, `${A}.jsonl`); fs.writeFileSync(f, '{}\n'); await new Promise((r) => setTimeout(r, 20)); fs.appendFileSync(f, '{}\n');
  const st = fs.statSync(f), keeps = st.birthtimeMs > 0 && st.birthtimeMs < st.ctimeMs, within = await at(T0), older = await (async () => { fs.writeFileSync(path.join(dir, '110.json'), J({ pid: 110, sessionId: A, cwd, startedAt: Date.now() + 90000, procStart: '520' })); return at(Date.now() + 60000); })();
  ok(unwritten.began === true && !('bornAt' in unwritten) && (keeps ? within.began === true && within.bornAt === Math.floor(st.birthtimeMs) && older.began === false && older.bornAt === within.bornAt : within.began === null && ['no-birth', 'birth-moves'].includes(within.why)), `one that nothing was written of yet is of now; else its file's own birth says it, held against the terminal's open${keeps ? '' : ' (this file system keeps no birth time: not known, and it says so)'}`, { unwritten, within, older, keeps });
}

// ── the hub's side: windows as a create leaves them, a stand-in machine and a clock that a leg moves ────────────────────
const keyOf = (s, id) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : `webui:${id}`; };
function hub(tag, { O = OPS } = {}) {
  const active = new Map(), timers = [], lines = [], kept = new Map(), far = new Map(), heard = { list: 0 };
  const dataDir = path.join(ROOT, tag, 'data'), cwd = path.join(ROOT, tag, 'elsewhere'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const tg = new TaskGroupManager({ dataDir, homeDir: path.join(ROOT, tag, 'home'), ...TGW.memberNames(active, keyOf), onChange: () => { } }), gid = tg.create({ title: 'Harbour works', objective: 'the harbour objective' }).id;
  /** a paired machine: `says(terminal id)` its answer, `old` an agent that does not know the question, `link` which of its links this is (each has one hello of its own, as the real client's) */
  const pair = (host, o = {}) => { const m = { linked: true, old: false, link: 1, asked: [], says: () => ({ state: 'none', openedAt: T0 }), ...o }, hellos = new Map(); m.dm = { helloInfo: () => { const at = J([m.link, m.old]); if (!hellos.has(at)) hellos.set(at, { platform: m.platform || 'linux', capabilities: m.old ? ['probe'] : ['probe', 'claude-own-conversation'] }); return hellos.get(at); }, codexOwnThread: async (id) => { m.asked.push('codex ' + id); return { state: 'none', openedAt: T0 }; },
    claudeOwnConversation: async (id) => { m.asked.push(id); if (m.old) throw Object.assign(new Error('older'), { code: 'host_needs_daemon' }); return m.says(id); } }; far.set(host, m); return m; };
  const keep = (s, facts) => { kept.set(s.sockName, { ...(kept.get(s.sockName) || {}), ...JSON.parse(J(facts)) }); };
  let ops = null; const parts = { tasks: tg, activeSessions: active, getSessionKey: (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, deviceOf: (h) => { const m = far.get(h); return m && m.linked ? m.dm : null; }, keepStart: keep, keepBegun: (s) => keep(s, { begunId: s._begunId }), listChanged: () => { heard.list++; ops.settleBirthGroups(); } };
  // the ladder takes its clock as it is made: this one's
  const { setTimeout: st, clearTimeout: ct } = globalThis; globalThis.setTimeout = (fn, ms) => { const t = { fn, ms, unref() { } }; timers.push(t); return t; }; globalThis.clearTimeout = (t) => { if (t) t.fn = null; };
  try { ops = O.forDeps(parts); } finally { globalThis.setTimeout = st; globalThis.clearTimeout = ct; }
  const w = { active, timers, lines, kept, heard, ops, tg, gid, pair, parts, waits: () => timers.filter((t) => t.fn) };
  w.open = (id, { host = 'h1', into = [], shows = null, more = {} } = {}) => { const s = { backend: 'claude', mode: 'terminal', host, _agentdSession: true, sockName: 'cw-' + id, name: id, cwd, createdAt: T0, backendSessionId: shows, claudeSessionId: shows, _begunId: null, _begunNot: null, _initialGroupId: into[0] || null, _initialGroupIds: into, _birthBind: into.length ? { groupId: into[0], groupIds: into, by: null } : null, ...more }; active.set(id, s); return s; };
  w.rest = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
  /** the next step of every machine's ladder → how long each had waited */
  w.step = async () => { const due = w.waits(), ms = due.map((t) => t.ms); await quietly(async (said) => { for (const t of due) { const fn = t.fn; t.fn = null; fn(); } await w.rest(); lines.push(...said); }); return ms; };
  w.arm = (id) => quietly(async (said) => { const r = ops.askedThere.arm(id, active.get(id)); lines.push(...said); return r; });
  w.said = (re) => lines.filter((l) => re.test(l)).length;
  w.listed = (id) => (tg.get(gid).sessions || []).includes(keyOf(active.get(id), id));
  return w;
}

console.log('— ④ ONE WALK FOR ALL, ONE LADDER A MACHINE');
{
  const many = async (Lib) => {   // forty terminals at a machine whose agent walks as the real one does: agentWalk, with a stand-in for the child it starts
    const w = hub('many-' + (Lib === DF ? 'one' : 'red')), clock = { t: 0 }, N = 40, recs = new Map(); let walks = 0;
    const readApart = (asks, cb) => { walks++; setImmediate(() => cb(null, J(asks.map(([pid, start]) => { const r = [...recs.values()].find((x) => x.pid === pid); return { pid, start, state: r.id ? 'own' : 'none', ...(r.id ? { cid: r.id, since: null, by: [pid, 'l5'], began: true } : {}) }; })))); };
    const walk = LR.agentWalk({ roots: () => [...recs.values()], keeper: Lib.ownWalkKeeper, readApart, home: '/h', loginDir: async () => '', now: () => clock.t, gather: async () => { } });
    const m = w.pair('h1', { says: (id) => { const r = recs.get(id); r.askedAt = clock.t; return LR.answerFor(r, { walk, platform: 'linux', still: async () => true }); } }), other = w.pair('h2');
    for (let i = 1; i <= N; i++) { recs.set('t' + i, { pid: 1000 + i, id: null, openedAt: T0, askedAt: -1e9, birth: Promise.resolve({ pid: 1000 + i, start: 'l5' }) }); w.open('t' + i); await w.arm('t' + i); } w.open('o1', { host: 'h2' }); await w.arm('o1');
    const o = { ladders: w.waits().length }; o.first = await w.step(); o.walks1 = walks; o.asked1 = m.asked.length; o.elsewhere = other.asked.length;
    clock.t += 6000; for (const r of recs.values()) r.id = uuid(); await w.step(); o.walks2 = walks; o.taken = [...recs].filter(([id, r]) => w.active.get(id).claudeSessionId === r.id).length; o.told = w.heard.list; await w.step(); o.left = w.waits().length; o.asked3 = m.asked.length; return o;
  };
  const got = await many(DF), RED = await many(MC.load('src/discovery-facts.js', anchored(anchored(read('src/discovery-facts.js'), '    const age = cur && cur.done ? now() - cur.at : -1; if (age >= 0 && age < keepMs) return Promise.resolve(cur.r);', '    //', 'no-keep'), '    if (cur && !cur.done) return cur.p;\n', '', 'no-join'), 'no-keep'));
  ok(same([got.ladders, got.first, got.asked1, got.walks1, got.walks2, got.elsewhere], [2, [2000, 2000], 40, 1, 2, 1]), 'forty terminals on one machine and one on another: two ladders. Each step asks for all forty, and that machine read its locks once for it', got);
  ok(got.taken === 40 && got.told === 1 && got.left === 1 && got.asked3 === 80, 'each has its own conversation then, the list is told once, and only the other machine is still asked', got);
  ok(RED.walks1 > 1, 'RED, an agent that keeps no walk: it reads its locks for each of them', RED);
  // …that machine's clock set back while an answer is kept: it is not «five seconds old» for as long as it was set back by
  const back = async (Lib) => { const clock = { t: 1_000_000 }; let walks = 0; const walk = Lib.ownWalkKeeper({ now: () => clock.t, read: (v) => v, runChild: (cb) => { walks++; cb(null, '[]'); } }); await walk(); clock.t += 1000; await walk(); clock.t -= 600000; await walk(); return walks; };
  ok(await back(DF) === 2 && await back(MC.load('src/discovery-facts.js', anchored(read('src/discovery-facts.js'), 'if (age >= 0 && age < keepMs)', 'if (cur && cur.done && age < keepMs)', 'younger-than-now'), 'younger-than-now')) === 1, 'a clock set back by ten minutes over a kept answer: it reads its locks anew (RED: a copy that takes the answer to come for a young one keeps it for those ten minutes)');
  /** what the child is handed, walk after walk: `login` = what the login shell names, one word an ask */
  const handed = async (L, { login, envDir = '', recs = [{ openedAt: T0, askedAt: 1, birth: Promise.resolve(ROOTP) }], walks = 3 }) => { const clock = { t: 1 }, out = []; let asked = 0; const walk = L.agentWalk({ roots: () => recs, keeper: DF.ownWalkKeeper, home: '/h', envDir, loginDir: async () => login[Math.min(asked++, login.length - 1)], now: () => clock.t, gather: async () => { }, readApart: (asks, cb) => { out.push(asks); cb(null, '[]'); } }); for (let i = 0; i < walks; i++) { await walk(); clock.t += 6000; } return { out, asked }; };
  const LATE = { login: [null, '/opt/its-home'], envDir: '/env/home' }, late = await handed(LR, LATE), dirs = (x) => x.out.map((asks) => asks[0].slice(3)), two = ['/h/.claude/sessions', '/env/home/sessions'], never = await handed(ruleWith('    if (!told) rec.homes = null;\n', '', 'asked-once-for-good'), LATE);
  ok(same(dirs(late), [[two, false], [[...two, '/opt/its-home/sessions'], true], [[...two, '/opt/its-home/sessions'], true]]) && late.asked === 2 && dirs(never)[2][1] === false, 'the folders: this home\'s, the one its environment names, the one the login shell names. A shell that did not answer is asked again with the next walk, one that did never more for that terminal (RED: a copy that keeps the first silence reads one folder too few for as long as the program runs)', { late: dirs(late), asked: late.asked, never: dirs(never) });
  const many2 = [...Array(300)].map((_, i) => ({ openedAt: T0, askedAt: i === 299 ? -1e9 : 1, birth: Promise.resolve({ pid: 2000 + i, start: 'l5' }) })), bounded = await handed(LR, { login: [''], recs: many2, walks: 1 }), odd = await handed(LR, { login: ['a/relative/one'], walks: 1 });
  ok(bounded.out[0].length === 250 && !bounded.out[0].some((a) => a[0] === 2299) && same(dirs(odd), [[['/h/.claude/sessions'], false]]), 'at most 250 of them in one walk, none that nobody has asked about for two minutes; a folder named by half a path is one that could not be told', { n: bounded.out[0].length, odd: dirs(odd) });
  const w = hub('rhythm'); w.pair('h1'); w.open('a'); await w.arm('a'); const ms = []; for (let i = 0; i < 33; i++) ms.push(...await w.step());
  ok(ms[0] === 2000 && ms.slice(1, 31).every((x) => x === 6000) && ms.slice(31).every((x) => x === 30000), 'two seconds, then every six for three minutes, then twice a minute', ms.slice(0, 3).concat(ms.slice(-3)));
  const long = async (tag, O) => { const v = hub(tag, { O }); v.pair('h1'); v.open('a'); await v.arm('a'); const at = []; for (let i = 0; i < 153; i++) at.push(...await v.step()); return at; }, end = await long('long'), same30 = await long('long-red', thereWith('n <= RESTS ? REST_MS : SLOW_MS', 'REST_MS', 'one-pace-for-ever'));
  ok(end.slice(31, 151).every((x) => x === 30000) && same(end.slice(151), [300000, 300000]) && same(same30.slice(151), [30000, 30000]), 'a terminal that gets no answer for an hour is asked about every five minutes from then on, and is asked on (RED: a copy with one pace asks twice a minute for as long as its window stands)', { hour: end.slice(149), red: same30.slice(149) });
  w.open('b'); await w.arm('b'); const [next] = await w.step(); ok(next === 2000 && w.waits().length === 1, 'a terminal opened there later is asked about soon, on the same ladder');
  w.active.delete('a'); w.active.delete('b'); await w.step(); ok(w.waits().length === 0 && same(w.ops.askedThere.waiting(), []), 'and with the last of them gone nobody asks that machine any more');
  const none = hub('nobody'); none.pair('h1'); const NOT = { chat: { more: { mode: 'chat' } }, codex: { more: { backend: 'codex' } }, here: { host: null, more: { _agentdSession: false } }, 'by SSH, no agent': { more: { _agentdSession: false } }, 'opened by a Resume': { shows: uuid() } }, arms = [];
  for (const [name, o] of Object.entries(NOT)) { none.open(name, o); arms.push(!!await none.arm(name)); }
  ok(!arms.some(Boolean) && none.waits().length === 0 && [...none.active.values()].every((s) => !('_idThere' in s)), `asked for none of these: ${Object.keys(NOT).join(' · ')}`, arms);
}

console.log('— ⑤ WHAT THE HUB DOES WITH IT');
{
  const own = (cid, more = {}) => ({ state: 'own', cid, since: null, began: true, openedAt: T0 + 3, ...more });
  const w = hub('taken'), m = w.pair('h1'), s = w.open('a'), c = uuid(); await w.arm('a'); const waiting = [s._idThere, LOCK.neverTold(s)]; await w.step(); m.says = () => own(c); await w.step();
  ok(same(waiting, ['waiting', false]) && s.claudeSessionId === c && s.backendSessionId === c && !('_idThere' in s) && w.kept.get('cw-a').claudeSessionId === c && w.kept.get('cw-a').openedThere === T0 && w.kept.get('cw-a').begunId === c && s._begunId === c && w.heard.list === 1 && w.said(new RegExp(c)) === 1, 'the conversation it names is the window\'s: its id, whose it is and when that terminal was opened (by the first answer that said it) stand in the record, and the pages are told', { s: s.claudeSessionId, kept: w.kept.get('cw-a'), told: w.heard.list });
  ok(w.lines.every((l) => !/\/|home|pid/.test(l.replace(/\[session\]/, ''))), 'the journal\'s line names the window and the conversation, no folder and no process', w.lines);

  const slow = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), out = [], a = w.open('a'), b = w.open('b'), ids = { a: uuid(), b: uuid() }; await w.arm('a'); await w.arm('b'); m.says = (id) => (id === 'a' ? own(ids.a) : new Promise((r) => out.push(() => r(own(ids.b))))); await w.step(); const at = [a.claudeSessionId === ids.a, b.claudeSessionId, w.heard.list]; await quietly(async () => { out.forEach((f) => f()); await w.rest(); }); return [...at, b.claudeSessionId === ids.b, w.heard.list]; };
  const sl = await slow('slow'), slRed = await slow('slow-red', thereWith('if (!telling) { telling = true;', 'if (false) { telling = true;', 'told-by-nobody'));
  ok(same(sl, [true, null, 1, true, 2]) && same(slRed, [true, null, 0, true, 0]), 'the list hears of one that was taken while another terminal of that machine still waits for its answer: who may reach what is judged anew then (RED: a copy that does not tell it)', { sl, slRed });

  const claimed = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), held = uuid(); w.open('holder', { host: null, shows: held, more: { _agentdSession: false } }); const s = w.open('a'); await w.arm('a'); m.says = () => own(held); for (let i = 0; i < 3; i++) await w.step(); return [s.claudeSessionId === held, s._idThere || null, w.said(/which another window here holds/)]; };
  ok(same(await claimed('claimed'), [false, 'waiting', 1]) && (await claimed('claimed-red', thereWith("if (LC.claimedLockIds(D().activeSessions, id).has(a.cid))", 'if (false)', 'claimed-by-both')))[0] === true, 'one that another window of this hub holds is taken by nobody, and the journal says so once (RED: a copy that does not look has two windows with one conversation)');

  const branched = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), src = uuid(), next = uuid(), s = w.open('f', { shows: src, more: { _forkRequested: true, _forkSourceId: src, forkedFrom: [] } }); await w.arm('f'); m.says = () => own(src); await w.step(); await w.step(); const still = [LOCK.liveForkPending(s), s._begunId, w.said(/a branch whose program still runs/)]; m.says = () => own(next); await w.step(); return { still, own: LOCK.addressableId(s) === next, from: same(s.forkedFrom, [src]), kept: (w.kept.get('cw-f') || {}).forkRequested }; };
  ok(same(await branched('branch'), { still: [true, null, 1], own: true, from: true, kept: false }) && (await branched('branch-red', thereWith("if (LC.liveForkPending(s) && a.cid ===", "if (false && a.cid ===", 'the-source-too'))).still[1] !== null, 'a branch that still runs the conversation it was made from has none of its own yet: asked again, and its own one is taken then (RED: a copy that takes the source\'s for it)');

  /** `on(i, w, m, s)`: what comes between the steps */
  const ended = async (tag, { says = () => ({ state: 'not-held', openedAt: null }), opened = false, old = false, steps = 20, on = null, O } = {}) => { const w = hub(tag, { O }), m = w.pair('h1', { says, old }), s = w.open('a'); if (opened) CODEX.noteProgramOpened(s); const t = Date.now, at = []; let ms = 0; await w.arm('a'); try { for (let i = 0; i < steps && w.waits().length; i++) { if (on) await quietly(async () => { on(i, w, m, s); }); ms += w.waits()[0].ms; Date.now = () => t() + ms; await w.step(); at.push(s._idThere); } } finally { Date.now = t; } return { w, m, s, word: s._idThere, after: ms, asked: m.asked.length, said: w.said(/cannot be told/), left: w.waits().length }; };
  const first = await ended('unheld'), known = await ended('unheld-opened', { opened: true }), mac = await ended('mac', { says: () => ({ state: 'no-procfs', openedAt: T0 }) }), old = await ended('older', { old: true });
  ok(first.word === 'not-held' && first.after >= CT.UNHELD_MS && first.after < CT.UNHELD_MS + 12000 && first.left === 0 && first.said === 1, '«it holds no such terminal» is waited over while the terminal may not be opened there yet, and believed after a minute and a quarter: nobody asks again, and the journal says it once', { after: first.after, asked: first.asked });
  ok(known.word === 'not-held' && known.after === first.after && mac.word === 'no-procfs' && mac.asked === 1 && old.word === 'agent-older' && old.asked === 0 && [known, mac, old].every((x) => x.said === 1) && same([known.left, mac.left, old.left], [0, 0, 1]), '…and no sooner where that machine\'s program was opened before the question: a link that died took what its agent holds along; a machine that can never tell is asked once; an agent that does not know the question never', [known, mac, old].map((x) => [x.word, x.after, x.asked, x.said, x.left]));
  // …that time is counted over one link, and from the last program or way back: each brings the same gap again (主开发 r17993)
  const LATER = 10, gap = (what, O) => ended('gap-' + what + (O ? '-red' : ''), { O, steps: 40, on: (i, w, m, s) => { if (i !== LATER) return; if (what === 'link') m.link++; else if (what === 'back') w.ops.askedThere.programBack('a', s); else { CODEX.noteProgramOpened(s); w.ops.askedThere.programOpened('a', s); } } }), gaps = [];
  for (const what of ['link', 'back', 'opened']) gaps.push(await gap(what));
  const GAPS = [await gap('link', thereWith('if (!u || u.link !== link) unheld.set', 'if (!u) unheld.set', 'one-clock-for-all-links')), await gap('back', thereWith('    unheld.delete(s);\n    if (looks(s)) lookOnce(id, s, true);', '    if (looks(s)) lookOnce(id, s, true);', 'its-way-back-unheard')), await gap('opened', thereWith('    unheld.delete(s);\n    if (looks(s)) { lookOnce(id, s); return; }', '    if (looks(s)) { lookOnce(id, s); return; }', 'its-program-unheard'))];
  ok(gaps.every((g) => g.word === 'not-held' && g.said === 1 && g.after >= first.after + 50000) && GAPS.every((g) => g.word === 'not-held' && g.after < first.after + 12000), 'a new link after a minute, the terminal back on its program, another program in it: a minute and a quarter from then (RED, each by itself: a copy whose clock goes on over it believes the first answers of the next gap)', { first: first.after, gaps: gaps.map((g) => g.after), GAPS: GAPS.map((g) => g.after) });
  // …and that one rule answers whoever asks, not the ladder alone
  const once1 = async (o, act = () => { }) => { const w = hub('once-' + ++made), m = w.pair('h1', { says: () => ({ state: 'not-held', openedAt: null }), ...o }), s = w.open('a', { shows: uuid() }); act(m, w); const a = await quietly(() => w.ops.askedThere.once('a', s)); return a && [a.state, a.passing === true]; }, throws = (code) => () => { throw Object.assign(new Error('it ended'), { code }); };
  const ONCE1 = [await once1({}), await once1({ linked: false }), await once1({ says: throws('link_lost') }), await once1({ says: throws('link-lost') }), await once1({ says: throws('op_failed') }), await once1({ old: true }), await once1({ platform: 'darwin' }), await once1({ says: () => ({ state: 'none', openedAt: T0 }) }), await once1({ says: () => null })];
  ok(same(ONCE1, [['not-held', true], ['away', false], ['away', false], ['away', false], null, ['agent-older', false], ['no-procfs', false], ['none', false], null]), 'one question, for whoever has one: «not held» is told as passing until that rule believes it, a machine with no link, or whose link ended over it, is away, and only one that is there and does not answer is no answer', ONCE1);
  const aged = async (O) => { const w = hub('aged-' + ++made, { O }), m = w.pair('h1', { says: () => ({ state: 'not-held', openedAt: null }) }), s = w.open('a', { shows: uuid() }), t = Date.now; let ms = 0; const at = []; try { Date.now = () => t() + ms; for (const by of [0, 74000, 2000]) { ms += by; at.push((await w.ops.askedThere.once('a', s)).passing === true); } } finally { Date.now = t; } return [at, m.asked.length]; };
  ok(same(await aged(), [[true, true, false], 3]), 'after a minute and a quarter of that one answer it is believed for all of them');
  // …a window that waits is back on the first steps with its terminal, however slowly its machine was asked by then
  const brisk = async (tag, O) => { const w = hub(tag, { O }); w.pair('h1'); const s = w.open('a'); await w.arm('a'); const ms = []; for (let i = 0; i < 36; i++) ms.push(...await w.step()); await quietly(async () => { w.ops.askedThere.programBack('a', s); }); return [ms.at(-1), ...await w.step(), ...await w.step(), w.waits().length]; };
  ok(same(await brisk('brisk'), [30000, 2000, 6000, 1]) && same(await brisk('brisk-red', thereWith('else { arm(id, s); if (LOOKED.has(s._idThere)) soon(s.host); }', 'else arm(id, s);', 'slow-as-it-was')), [30000, 30000, 30000, 1]), 'its terminal is back: its machine is asked within two seconds, and every six from then (RED: a copy that leaves the ladder where it was has it wait half a minute, or five)');
  // …the end is said once a program, though a start arms such a window and the program opened a second later arms it anew; and the pages hear it where it is found, not at the list's next change
  const once = async (tag, o, O) => { const w = hub(tag, { O }), m = w.pair('h1', o), s = w.open('a'); await w.arm('a'); await w.rest(); const at = [w.heard.list]; await quietly(async (said) => { CODEX.noteProgramOpened(s); w.ops.askedThere.programOpened('a', s); await w.rest(); w.lines.push(...said); }); return [...at, w.heard.list, w.said(/cannot be told/), s._idThere, m.asked.length]; };
  const TWICE = thereWith('if (was && dm && cannot(dm) === was) return;', '', 'said-again');
  ok(same([await once('once-mac', { platform: 'darwin' }), await once('once-older', { old: true })], [[1, 1, 1, 'no-procfs', 0], [1, 1, 1, 'agent-older', 0]]) && (await once('once-mac-red', { platform: 'darwin' }, TWICE))[2] === 2 && (await once('once-deaf-red', { platform: 'darwin' }, thereWith("if (shownOf(s) !== was) tell();   // (a start of the hub", '// (a start of the hub', 'found-and-kept')))[0] === 0, 'what a machine\'s hello says is told to the pages as it is found, and written in the journal once, not again for the program that is opened there a moment later (RED: a copy that asks anew says it twice, one that tells nobody leaves the page as it was)');
  const again = async (tag, O) => { const g = await ended(tag, { opened: true, O }), was = [g.s._idThere, g.w.heard.list]; await quietly(async () => { CODEX.noteProgramOpened(g.s); g.w.ops.askedThere.programOpened('a', g.s); await g.w.rest(); }); return [...was, g.s._idThere, g.w.heard.list]; };
  ok(same(await again('again'), ['not-held', 1, 'waiting', 2]) && same(await again('again-red', thereWith('arm(id, s); if (shownOf(s) !== was) tell();', 'arm(id, s);', 'asked-and-not-told')), ['not-held', 1, 'waiting', 1]), 'a new program in a window that had its reason: it is asked about, and the reason leaves the page at once (RED: a copy that tells nobody)');
  // …an agent that is updated while such a terminal stands: its link comes back with another hello
  const newer = async (tag, says, O) => { const w = hub(tag, { O }), m = w.pair('h1', { old: true }), s = w.open('a'); await w.arm('a'); await w.step(); await w.step(); const at = [s._idThere, m.asked.length, w.said(/cannot be told/)], heard = w.heard.list; m.old = false; m.says = says; await w.step(); return [...at, s._idThere || null, s.claudeSessionId, m.asked.length, w.heard.list > heard]; }, n1 = uuid();
  ok(same(await newer('newer', () => ({ state: 'none', openedAt: T0 })), ['agent-older', 0, 1, 'waiting', null, 1, true]) && same(await newer('newer-own', () => own(n1)), ['agent-older', 0, 1, null, n1, 1, true]) && same(await newer('newer-red', () => own(n1), thereWith("new Set(['waiting', 'agent-older'])", "new Set(['waiting'])", 'older-for-good')), ['agent-older', 0, 1, 'agent-older', null, 0, false]), 'an agent that was too old is not asked, and its hello is looked at with each step: once it knows the question it is asked, and the word that said it was old is gone from the page (RED: a copy that lets such a window go says so until VibeSpace is started again)');
  // …a link that is lost while the walk is out ends that one ask, never the asking
  const lost = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a'), out = []; await w.arm('a'); m.says = () => new Promise((_, no) => out.push(() => no(Object.assign(new Error('device link lost'), { code: 'link_lost' })))); await w.step(); await quietly(async () => { out.forEach((f) => f()); await w.rest(); }); const at = [s._idThere, w.waits().length, w.said(/cannot be told/)]; m.says = () => own(n1); await w.step(); return [...at, m.asked.length, s.claudeSessionId === n1]; };
  ok(same(await lost('lost'), ['waiting', 1, 0, 2, true]) && same((await lost('lost-red', thereWith("return e && e.code === 'host_needs_daemon' && live(id, s) ?", 'return live(id, s) ?', 'any-error-is-old'))).slice(0, 1), ['agent-older']), 'the link lost in the middle of a walk: still waiting, and asked again with the next step (RED: a copy that takes any error for an old agent says that it is one)');
  // …two as near as each other, and a folder that could not be read: neither is an end, and neither counts as «not held»
  const between = async (tag, mid, O) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a'), t = Date.now; let ms = 0; await w.arm('a'); const on = async (state, by) => { m.says = () => ({ state, openedAt: T0 }); ms += by; Date.now = () => t() + ms; await w.step(); }; try { await on('not-held', 0); for (const [state, by] of mid) await on(state, by); await on('not-held', 6000); } finally { Date.now = t; } return [s._idThere, s.claudeSessionId, m.asked.length, w.said(/two programs as near/)]; }, KEEPS = "if (a.state !== 'not-held') { unheld.delete(s); return a; }";
  const TWO = [['ambiguous', 40000], ['ambiguous', 40000]], UNREAD = [['unread', 40000], ['unread', 40000]], oldClock = thereWith(KEEPS, "if (a.state !== 'not-held') return a;", 'its-clock-goes-on');
  ok(same([await between('two', TWO), await between('unread', UNREAD)], [['waiting', null, 4, 1], ['waiting', null, 4, 0]]) && same([(await between('two-clock-red', TWO, oldClock))[0], (await between('unread-red', UNREAD, oldClock))[0]], ['not-held', 'not-held']) && (await between('two-red', TWO, thereWith("if (a.state === 'ambiguous' && !w.said.has('two'))", "if (a.state === 'ambiguous')", 'two-each-time')))[3] === 2, 'two programs as near as each other: none is taken, the journal says so once, it is asked again; «not read» is asked again without a word. Either sets the wait for a terminal that is not held back to its beginning (RED: a copy whose clock goes on ends the asking, one that says it each time)');
  const hello = async (tag, o, O) => { const w = hub(tag, { O }), m = w.pair('h1', o), s = w.open('a'); await w.arm('a'); const at = [s._idThere, LOCK.neverTold(s)]; await w.step(); return [...at, m.asked.length]; }, deaf = thereWith('return !info ? null :', 'return true ? null :', 'its-hello-unread');
  ok(same([await hello('hello-mac', { platform: 'darwin' }), await hello('hello-older', { old: true }), await hello('hello-linux', {})], [['no-procfs', true, 0], ['agent-older', true, 0], ['waiting', false, 1]]) && same([await hello('hello-mac-red', { platform: 'darwin' }, deaf), await hello('hello-older-red', { old: true }, deaf)], [['waiting', false, 1], ['waiting', false, 1]]), 'what its hello says already is known at the start itself: such a window is one that nobody is told of, as before, so the page that made it hears at once that nothing is saved with it (RED: a copy that reads no hello says nothing of it, and asks)');
  await quietly(async () => { mac.m.says = () => own(c); CODEX.noteProgramOpened(mac.s); mac.w.ops.askedThere.programOpened('a', mac.s); }); const armed = [mac.s._idThere, mac.w.waits().length]; await mac.w.step();
  ok(same(armed, ['waiting', 1]) && mac.s.claudeSessionId === c, 'a new program opened in that window is asked about anew');

  const late = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a'), before = uuid(), out = []; await w.arm('a'); m.says = () => new Promise((r) => out.push(() => r(own(before)))); await w.step(); await quietly(async () => { CODEX.noteProgramOpened(s); w.ops.askedThere.programOpened('a', s); out.forEach((f) => f()); await w.rest(); }); return [s.claudeSessionId, (w.kept.get('cw-a') || {}).openedThere || null, s._idThere]; };
  ok(same(await late('late'), [null, null, 'waiting']) && (await late('late-red', thereWith("|| programsOpened(s) !== opened) return null;", ') return null;', 'any-answer')))[0] !== null, 'an answer that comes once a new program was opened in the window speaks of the one before it, and is let go (RED: a copy that takes it)');
  const closed = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a'), out = []; await w.arm('a'); m.says = () => new Promise((r) => out.push(() => r(own(uuid())))); await w.step(); await quietly(async () => { w.active.delete('a'); out.forEach((f) => f()); await w.rest(); }); return [s.claudeSessionId, w.kept.has('cw-a')]; };
  ok(same(await closed('closed'), [null, false]) && same((await closed('closed-red', thereWith('return !!all && all.get(id) === s; }', 'return !!all; }', 'whoever-asked'))).map(Boolean), [true, true]), 'a window that was closed while its answer was out takes nothing, and nothing is written of it (RED: a copy that does not look writes its record again)');
  const odd = async (tag, O) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a'); await w.arm('a'); m.says = () => own('../../elsewhere'); await w.step(); return [s.claudeSessionId, s._idThere || null, w.said(/elsewhere/)]; };
  ok(same(await odd('odd'), [null, 'waiting', 0]) && (await odd('odd-red', thereWith('? answerOf(a) : null; }', '? a : null; }', 'as-it-was-sent')))[0] === '../../elsewhere', 'an answer is taken by its form here too, whatever that agent sent: an id that is none is no conversation (RED: a copy that takes it as sent)');
  const down = hub('down'), dm = down.pair('h1', { linked: false }); down.open('a'); await down.arm('a'); await down.step(); await down.step(); const quiet = dm.asked.length; dm.linked = true; await down.step();
  ok(quiet === 0 && dm.asked.length === 1 && down.active.get('a')._idThere === 'waiting', 'a machine that is away is asked once it is back');
  const early = hub('early'); early.pair('h1'); early.open('a'); await early.arm('a'); early.parts.activeSessions = undefined; const s1 = await early.step(), s2 = await early.step(); early.parts.activeSessions = early.active; await early.step();
  ok(same([s1, s2], [[2000], [2000]]) && early.active.get('a')._idThere === 'waiting' && early.waits().length === 1, 'a step before the hub handed its live windows over lets nobody go');
  const boot = read('src/server/boot-restore.js'), create = read('src/ws-create.js'), arm = create.indexOf('OPS.askedThere.arm(id, session);');
  ok(arm > 0 && arm < create.indexOf("type: 'created', sessionId: id") && boot.includes("if (s && s.host) { dialProgramBack(id); return; }") && boot.includes("require('./conversation-ops.js').askedThere.programOpened(id, s);"), 'asked from a create on, before the page is told of the window, from a start of the hub on, and where a program is opened in one');
}

console.log('— ⑥ WHOSE IT IS');
{
  const own = (cid, more = {}) => ({ state: 'own', cid, since: null, began: true, openedAt: T0, ...more }), run = async (tag, answer, { O, more = {}, steps = 2 } = {}) => { const w = hub(tag, { O }), m = w.pair('h1'), s = w.open('a', { into: [w.gid], more }), c = uuid(); await w.arm('a'); await quietly(async () => { w.ops.settleBirthGroups(); }); m.says = () => answer(c); for (let i = 0; i < steps; i++) await w.step(); return { w, m, s, c, in: w.listed('a'), begun: s._begunId === c, not: s._begunNot && s._begunNot.is, owes: !!s._birthBind }; };
  const its = await run('its', (c) => own(c)), older = await run('older-one', (c) => own(c, { began: false, bornAt: T0 - 86400000 })), brief = (x) => [x.in, x.begun, x.not || null, x.owes];
  ok(same(brief(its), [true, true, null, false]) && same(brief(older), [false, false, 'older', false]) && its.m.asked.length === 1 && older.m.asked.length === 1, 'the conversation its start began joins the Task Group it was started in, an older one brought back in it does not; the answer that brought the id said so, and nobody asks a second time', { its: brief(its), older: brief(older) });
  const RED = await run('older-red', (c) => own(c, { began: false, bornAt: T0 - 86400000 }), { O: thereWith('begunTold(id, s, a.cid, beganBy(a, s), ', 'begunTold(id, s, a.cid, true, ', 'always-its-own') });
  ok(RED.in === true && RED.begun, 'RED, a copy that calls every one its start\'s own: the older conversation is in the group');
  const none = await run('no-birth', (c) => own(c, { began: null, why: 'no-birth' })), waits = await run('not-read', (c) => own(c, { began: null }));
  ok(same(brief(none), [true, false, 'cannot', false]) && same(brief(waits), [false, false, null, true]), 'a storage that keeps no birth time can never tell: it counts, as before; one that was not read is asked again, and its Task Groups wait', { none: brief(none), waits: brief(waits) });
  // a restart of the terminal goes on with what its first start owes: that one's open counts, by the same machine's clock
  const first = { groupId: null, groupIds: null, by: null }, on = (began) => ({ _birthBind: { ...first, start: { asked: T0, began, chat: false } } });
  ok(CT.beganBy(own('x', { began: false, bornAt: T0 - 500 }), on(T0 - 1000)) === true && CT.beganBy(own('x', { began: false, bornAt: T0 - 5000 }), on(T0 - 1000)) === false && CT.beganBy(own('x', { began: true }), on(T0 - 1000)) === true && CT.beganBy(own('x', { began: null, why: 'no-birth' }), on(T0 - 1000)) === null && CT.beganBy(own('x', { began: false, bornAt: T0 - 500 }), {}) === false, 'where a Restart goes on with what an earlier start owes, the conversation is held against that start\'s own open');
  // an id that stands already (a start of the hub, a Resume): asked of Claude's own question, never of Codex's
  const asks = async (tag, O) => { const w = hub(tag, { O }), c = uuid(), m = w.pair('h1', { says: () => own(c) }), s = w.open('a', { shows: c, into: [w.gid] }); await quietly(() => w.ops.settleBegun('a', s)); return [m.asked, s._begunId === c]; };
  const claudes = await asks('settle'), codexs = await asks('settle-red', MC.load(OPSF, anchored(read(OPSF), 'return claudeRun(s) ? deviceClaudeBegan(', 'return false ? deviceClaudeBegan(', 'codex-for-all'), 'codex-for-all'));
  ok(same(claudes, [['a'], true]) && same(codexs, [['codex a'], false]), 'an id it shows already is asked about by the same question (RED: a copy that asks Codex\'s of a Claude terminal is told nothing)', { claudes, codexs });
  const about = async (answer) => { const w = hub('about-' + ++made), c = uuid(); w.pair('h1', { says: () => answer }); const s = w.open('a', { shows: c, into: [w.gid] }); await quietly(() => w.ops.settleBegun('a', s)); return s._begunNot ? s._begunNot.why : s._begunId; };
  ok(await about(own(uuid())) === null && await about({ state: 'no-procfs', openedAt: T0 }) === 'no-procfs', 'an answer about another conversation tells nothing of this one; a machine that can never tell ends the asking');
}

console.log('— ⑦ WHAT A PERSON READS');
{
  const { idThereWords } = await import(path.join(REPO, 'src/lib/id-there-words.js')), words = Object.keys(CT.ENDS).map((k) => idThereWords(k, (x) => x)), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  ok(words.length === 3 && words.every((x) => typeof x === 'string' && x.length > 80 && ZH.includes(J(x) + ': ') && JA.includes(J(x) + ': ')) && new Set(words).size === 3 && idThereWords('waiting', (x) => x) === null && idThereWords(undefined, (x) => x) === null, 'each answer that ends the asking has its sentence, in three languages; a window that has its conversation, or waits for it, has none', words);
  ok(!words.some((x) => /lock|agentd|procfs|\bpid\b|not-held/i.test(x)), 'in a person\'s words');
  ok(same(['not-held', 'no-procfs', 'agent-older', 'waiting', undefined].map((k) => CT.shownOf({ _idThere: k }) || null), ['not-held', 'no-procfs', 'agent-older', null, null]) && read('server.js').includes('idThere: idThereOf(s),') && read('src/lib/session-props.js').includes("const noConv = idThereWords(s.idThere, t), convRow = noConv ? row(idSec, t('Conversation'), escHtml(noConv), { wrap: true }) : null;") && read('src/lib/session-props.js').includes("if (convRow && s.idThere === 'agent-older') convRow.lastChild.append(' ', agentUpdateDoor(s.host || null,"), 'the page is told of the three ends alone, and Session Properties draws them under the ID; the one about an old agent holds the way to its update');
  const why = (o) => CT.whyNoId({ backend: 'claude', host: 'h1', ...o });
  ok(/try again in a minute/.test(why({ _idThere: 'waiting' })) && /cannot tell/.test(why({ _idThere: 'no-procfs' })) && why({ _idThere: 'waiting', claudeSessionId: 'x' }) === null && why({}) === null && /try again/.test(why({ _idThere: 'waiting', claudeSessionId: 'x', _forkRequested: true, _forkSourceId: 'x' })), 'an agent in such a terminal whose command needs the conversation is told what is so');
}

report();
