#!/usr/bin/env node
// test-mount-park-tries — B-edbe (lane bl-scratch, 主开发 r7236 / r7240 / r7242 / r7243; the owner's ask of 12-01: «a mount that
// wedges is parked and then never tried again»; the owner's word «重试应该更频繁»): A PARKED MOUNT IS TRIED AGAIN BY ITSELF. FAST, in-process:
// the REAL MountManager over stand-ins (a mount program whose listing hangs while a fresh check of the provider answers; no mount of
// any kind), a clock the suite HANDS IN (mm._clockNow — never a sleep), a recording child starter (no process is started).
//   (a) a parked mount is tried at its ladder's first step (2 min of the handed clock), not before
//   (b) a try that wedges again is re-parked one step up (n 2, the next at +5 min); the ladder 2 · 5 · 10 · 20 · 40 · 60 (the cap)
//   (c) a try counts BACK only at the sweep's first alive verdict — never at its mount() (the park, the path's block, the item)
//   (d) a wedge inside the probation re-parks one step up; past the probation of alive sweeps the count returns to 0
//   (e) the person's Reconnect acts at once and resets the count
//   (f) a try that met a refusal (the sign-in words) stops the tries — no more mounts
//   (g) a restart keeps the park's ladder (persisted)
//   (h) ONE For-you item across the tries (the real producer over the real store), its words naming the next try
//   (i) every step of a try is a child with its deadline, and no synchronous call touches the mount point
//   the start road (r7242): (s1) src/server/cwd-wait.js refuses a PARKED storage whether its folder stands or not; (s2) ws-create's
//   ONE send carries the parked mark; (s3) the REAL page says the door's own sentence where the person started, with the row's door
//   «limited» (主开发 r7275 / r7276): (L0) the two frames by name; (L1) a throttle is no strike, no teardown, no park, said once;
//   (L2) one frame alone is today's; (L3) the 30-min bound; (L4) no backend check, no new listing while limited; (L5) the episode's
//   end (DEBUG back to NOTICE); (L6) an unknown profile is today's
//   «paced» (主开发 r9278): (P0) the calls waiting by the frames' names, their order and each stack's count; (P1) a call waiting in the
//   daemon's OWN rate limit while the provider answers is no strike, said on the row with the rate read through the socket; (P2) no
//   reply to the fresh ask is today's; (P3) no call waiting is today's; (P4) limited's 30-min bound, on its clock; (P5) the rate unread
// Each with its RED, a copy through anchored(). Run: node scripts/test-mount-park-tries.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, tick, S, T, DOC, hub, loadHandler, pageOn, loadLifecycle } from './layout-dup-world.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('mount-park-tries', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const LIVENESS = require(path.join(REPO, 'src/mount-liveness.js'));
const CS = require(path.join(REPO, 'src/server/child-starter.js'));
const MOUNTS_SRC = read('src/mounts.js');
const MIN = 60e3;
const ROOT = scratchDir('mount-park-tries');   // every scene's data dir lives under it (the suite's own scratch, ended at exit)

// THE RECORDING STARTER: every child a try asks for, with its deadline; none is started (the fusermount pair answers «not mounted»)
// and the daemon's control socket (`rclone rc --unix-socket …`, B-edbe's evidence): its answers as the scene sets them
const kids = [], rc = { order: [], answer: 'none', big: false, fuse: null, ls: null, options: null };
CS.setChildStarter({ run: async (cmd, args, o = {}) => {
  const a = (args || []).map(String); kids.push({ cmd: String(cmd), args: a, timeoutMs: o.timeoutMs });
  if (/^fusermount/.test(String(cmd)) && rc.fuse) await rc.fuse();   // the cure's (S1): a person's press inside the clearing pair's window
  if (String(cmd) === 'ls' && rc.ls) return rc.ls(a, o);   // «limited»'s scenes: the REAL listing probe's child
  if (a[0] === 'rc') {
    rc.order.push(a[3] === 'options/set' ? `options/set ${a[5]}` : a[3]);
    if (rc.answer === 'silent') return { started: true, timedOut: true };
    if (rc.answer === 'none') return { started: true, code: 1, stderr: 'Failed to rc: connection failed' };
    if (a[3] === 'options/get' && rc.options) return { started: true, code: 0, stdout: JSON.stringify(rc.options) };   // «paced»: the daemon's own options
    return { started: true, code: 0, stdout: a[3] === 'core/stats' && rc.big ? JSON.stringify({ lastError: 'x'.repeat(100 * 1024) }) : JSON.stringify({ asked: a[3] }) };
  }
  return { started: true, code: 1, stdout: '', stderr: 'not mounted' };
} });

function rig(MM, tag, { refuse = false, D: dir = null } = {}) {
  const D = dir || fs.mkdtempSync(path.join(ROOT, tag + '-'));   // `D`: a NEW manager over the same state (a restart)
  const clock = { t: Date.UTC(2026, 11, 1, 10, 0, 0) };
  const st = { mounted: true, hung: true, mounts: 0, parks: [], unparks: [] };
  const mm = new MM({ dataDir: D, broadcast: () => {} });
  mm.maybeUpgradePinnedRclone = () => {}; mm.rcloneAvailable = () => true;
  mm._clockNow = () => clock.t;
  mm.isMounted = (m) => m.id === 'od' && st.mounted; mm._daemonAlive = async () => st.mounted; mm._daemonPids = async () => []; mm._kindOf = () => 'mount';
  mm._probeMountpoint = async (mp, ms, verb) => verb === 'attr' ? { health: 'ok', ms: 4 } : (st.hung ? { health: 'hung', ms } : { health: 'ok', ms: 900 });
  mm._probeBackendAccess = async () => 'ok'; mm._accessErrorFor = async () => null; mm._killMountDaemon = async () => [];
  mm.unmount = async (id, o) => { st.mounted = false; const r = mm._state.mounts.find((x) => x.id === id); if (!(o && o.internal) && r) { r.desired = 'unmounted'; if (r.parked) mm._unpark(r, 'unmounted'); } };
  // the mount program's start: up at once, then the REAL first check (_afterMounted: _probeLiveness → _livenessApply)
  mm._mountInner = async (id) => {
    st.mounts++;
    if (refuse) { mm._errors.set(id, 'connected but access denied — this share credential has expired'); return false; }
    st.mounted = true; const r = mm._state.mounts.find((x) => x.id === id); return mm._afterMounted(r, mm.pathOf(r));
  };
  mm.onPark = (m, info) => st.parks.push([m.id, { ...info }]); mm.onUnpark = (m, why) => st.unparks.push([m.id, why]);
  if (!dir) mm._state.mounts.push({ id: 'od', name: 'OneDrive', type: 'onedrive', desired: 'mounted', customPath: path.join(D, 'mnt', 'od') });
  const rec = () => mm._state.mounts.find((x) => x.id === 'od');
  return { D, mm, st, rec, clock, sweep: () => mm._healthSweep(), at: (min) => { clock.t += min * MIN; } };
}
const quiet = async (fn) => { const w = console.warn; console.warn = () => {}; try { return await fn(); } finally { console.warn = w; } };
const MM = require(path.join(REPO, 'src/mounts.js')).MountManager;
const copyMM = (text, tag) => require(MC.write('src/mounts.js', text, tag)).MountManager;

// THE LADDER SCENE: park → (a) not before 2 min → the try → (c) not back at its mount() → (b) wedged again: one step up → back at alive
async function ladder(M, tag) {
  return quiet(async () => {
    const R = rig(M, tag), out = {};
    await R.sweep(); await R.sweep();   // the listing hung twice while the provider answered: wedged ⇒ parked
    const p1 = R.rec().parked;
    out.park = { n: p1 && p1.n, wait: p1 && (p1.nextAt - R.clock.t) / MIN, blocked: !!R.mm.pathBlocked(R.mm.pathOf(R.rec())), row: R.mm.list().find((x) => x.id === 'od') };
    R.at(1); await R.sweep(); out.before = R.st.mounts;   // (a) one minute: no try
    R.at(1.05); kids.length = 0;
    await R.sweep(); out.tryMounts = R.st.mounts; out.kids = kids.slice();
    const p2 = R.rec().parked;
    out.afterMount = { parked: !!p2, trying: !!(p2 && p2.trying), blocked: !!R.mm.pathBlocked(R.mm.pathOf(R.rec())), unparks: R.st.unparks.length };
    R.at(1); await R.sweep();   // its listing still hangs: the second strike ⇒ wedged again, re-parked
    const p3 = R.rec().parked;
    out.again = { n: p3 && p3.n, wait: p3 && (p3.nextAt - R.clock.t) / MIN, trying: !!(p3 && p3.trying) };
    R.at(5.05); R.st.hung = false; await R.sweep();   // the second try: its first check answers ⇒ BACK
    const p4 = R.rec().parked;
    out.back = { parked: !!p4, unparks: R.st.unparks.slice(), ladder: R.rec().ladder ? { n: R.rec().ladder.n } : null, blocked: !!R.mm.pathBlocked(R.mm.pathOf(R.rec())) };
    return { ...out, R };
  });
}
// THE HANDED HOUR: the listing hangs throughout; a sweep a minute — how many tries (mounts) the ladder makes
async function hour(M, tag) {
  return quiet(async () => { const R = rig(M, tag); for (let i = 0; i < 62; i++) { await R.sweep(); R.at(1); } return R.st.mounts; });
}

console.log('(a)–(c) the ladder: tried at its first step, never before; one step up when it wedges again; back only at the sweep\'s alive');
{
  const L = await ladder(MM, 'live');
  const steps = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => LIVENESS.parkWaitMs(n) / MIN);
  ok(JSON.stringify(steps) === JSON.stringify([2, 5, 10, 20, 40, 60, 60, 60]) && LIVENESS.PARK_RETRY.probationMs === 2 * 3600e3,
    `the ladder in ONE place: ${steps.join(' · ')} min (the cap 60), the probation ${LIVENESS.PARK_RETRY.probationMs / 3600e3} h`);
  ok(L.park.n === 1 && L.park.wait === 2 && L.park.blocked && L.park.row.parked && L.park.row.parked.nextAt > 0 && L.park.row.errorCode === 'liveness_parked' && L.park.row.errorParams.at === L.park.row.parked.nextAt,
    `(a) parked at step 1: its next try in ${L.park.wait} min, its path blocked, its row's words by code with the time (${L.park.row.error})`);
  ok(L.before === 0 && L.tryMounts === 1, `(a) no try at +1 min (${L.before} mounts); ONE try at +2 min (${L.tryMounts})`);
  ok(L.afterMount.parked && L.afterMount.trying && L.afterMount.blocked && L.afterMount.unparks === 0,
    '(c) the try\'s mount() returned while its listing still hangs: still PARKED (trying), its path still blocked, its item not resolved');
  ok(L.again.n === 2 && L.again.wait === 5 && !L.again.trying, `(b) wedged again: re-parked one step up (n ${L.again.n}, the next in ${L.again.wait} min)`);
  ok(!L.back.parked && JSON.stringify(L.back.unparks) === JSON.stringify([['od', 'back']]) && L.back.ladder && L.back.ladder.n === 2 && !L.back.blocked,
    `(c) the second try's first check answered: BACK — the park ended (${JSON.stringify(L.back.unparks)}), the path unblocked, the count kept for the probation (n ${L.back.ladder && L.back.ladder.n})`);
  // (d) the probation: a wedge inside it re-parks ONE STEP UP; past it (alive sweeps), the count returns to 0
  const R = L.R;
  await quiet(async () => { R.at(30); R.st.hung = true; await R.sweep(); await R.sweep(); });
  const pd = R.rec().parked;
  ok(pd && pd.n === 3 && (pd.nextAt - R.clock.t) / MIN === 10, `(d) a wedge 30 min after it came back (inside the 2 h probation): parked at step ${pd && pd.n} (the next in ${pd && (pd.nextAt - R.clock.t) / MIN} min)`);
  // (e) the person's Reconnect acts at once and resets the count
  const rc = await quiet(async () => { R.st.hung = false; const r = await R.mm.reconnect('od'); return { r, parked: !!R.rec().parked, ladder: R.rec().ladder || null, last: R.st.unparks[R.st.unparks.length - 1] }; });
  ok(rc.r && rc.r.ok && !rc.parked && rc.ladder === null && JSON.stringify(rc.last) === JSON.stringify(['od', 'reconnect']), `(e) Reconnect: at once (${JSON.stringify(rc.r)}), the park ended, the count reset (ladder ${JSON.stringify(rc.ladder)})`);
  await quiet(async () => { R.at(10); R.st.hung = true; await R.sweep(); await R.sweep(); });
  const pe = R.rec().parked;
  ok(pe && pe.n === 1 && (pe.nextAt - R.clock.t) / MIN === 2, `(e) a wedge after the Reconnect starts the ladder again at step ${pe && pe.n}`);
  // (d) past the probation: back after a try, then 2 h of alive sweeps ⇒ the count returns to 0
  await quiet(async () => { R.at(2.05); R.st.hung = false; await R.sweep(); for (let i = 0; i < 4; i++) { R.at(31); await R.sweep(); } });
  ok(!R.rec().parked && !R.rec().ladder, `(d) back, then ${4 * 31} min of alive sweeps: the count returned to 0 (no ladder kept)`);
  // (i) every step of the try: a child with its deadline (the clearing pair; the start is the manager's own detached road)
  ok(L.kids.length >= 2 && L.kids.every((k) => Number(k.timeoutMs) > 0) && L.kids.some((k) => k.cmd === 'fusermount3' && k.args[0] === '-uz'),
    `(i) the try's children, each with its deadline: ${L.kids.map((k) => `${k.cmd} ${k.timeoutMs} ms`).join(' · ')}`);
}

console.log('(i) no synchronous call touches the mount point while a try runs');
{
  const R = await quiet(async () => { const R = rig(MM, 'sync'); await R.sweep(); await R.sweep(); R.at(2.05); return R; });
  const mp = R.mm.pathOf(R.rec()), touched = [];
  const names = ['statSync', 'lstatSync', 'readdirSync', 'existsSync', 'realpathSync', 'accessSync', 'openSync', 'readFileSync', 'mkdirSync', 'writeFileSync'];
  const keep = Object.fromEntries(names.map((n) => [n, fs[n]]));
  for (const n of names) fs[n] = function watched(p, ...a) { if (String(p).startsWith(mp)) touched.push(`${n} ${p}`); return keep[n].call(fs, p, ...a); };
  try { await quiet(() => R.sweep()); } finally { Object.assign(fs, keep); }
  ok(R.st.mounts === 1 && touched.length === 0, `the try ran (${R.st.mounts} mount) and no synchronous fs call touched ${mp} (${touched.join(', ') || 'none'})`);
}

console.log('(f) a try that met a refusal stops the tries; (g) a restart keeps the ladder');
{
  const R = await quiet(async () => { const R = rig(MM, 'refused', { refuse: true }); R.st.mounted = true; await R.sweep(); await R.sweep(); R.at(2.05); await R.sweep(); R.at(1); await R.sweep(); for (let i = 0; i < 30; i++) { R.at(5); await R.sweep(); } return R; });
  ok(R.st.mounts === 1 && R.rec().parked && R.rec().parked.stopped === 'refused', `(f) ONE try met the refusal: the tries stopped (${R.st.mounts} mount in 2.5 h), the park says ${R.rec().parked && R.rec().parked.stopped}`);
  const MS = read('src/mounts.js'), sweepRe = (MS.match(/if \(!mpOwn && \/([^\n]+?)\/i\.test\(err\)\) return;/) || [])[1], tryRe = (MS.match(/return !pointOwn && \/([^\n]+?)\/i\.test\(words\);/) || [])[1];
  ok(!!sweepRe && sweepRe === tryRe, `(f) a try stops on the SAME auth test as the sweep's reconnect — one text (${sweepRe ? sweepRe.slice(0, 48) + '…' : 'not found'})`);
  const L2 = await quiet(async () => { const R = rig(MM, 'restart'); await R.sweep(); await R.sweep(); const before = { ...R.rec().parked };
    const mm2 = new MM({ dataDir: R.D, broadcast: () => {} }); const r2 = mm2._state.mounts.find((x) => x.id === 'od'); return { before, after: r2 && r2.parked }; });
  ok(L2.after && L2.after.n === L2.before.n && L2.after.nextAt === L2.before.nextAt && L2.after.firstAt === L2.before.firstAt, `(g) a restart reads the park back with its ladder (n ${L2.after && L2.after.n}, its next try kept)`);
}

console.log('(h) ONE For-you item across the tries, its words naming the next try');
{
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const items = async (FY, tag) => quiet(async () => {
    const D = fs.mkdtempSync(path.join(ROOT, 'fy-' + tag + '-'));
    const u = new UserTodoManager({ dataDir: D, onChange: () => {}, expirySweepMs: 0 });
    const fy = FY.create({ getUserTodos: () => u });
    const R = rig(MM, 'fy-' + tag); R.mm.onPark = (m, info) => fy.park(m, info); R.mm.onUnpark = (m) => fy.unpark(m);
    await R.sweep(); await R.sweep(); R.at(2.05); await R.sweep(); R.at(1); await R.sweep();   // parked, tried, wedged again
    const open = u.forSession([FY.ITEM_KEY]).filter((i) => i.status === 'open');
    return { open, n: R.rec().parked && R.rec().parked.n };
  });
  const live = await items(MP, 'live');
  const it = live.open[0] || {};
  ok(live.open.length === 1 && live.n === 2 && /tries again by itself at \d\d:\d\d \(try 2\)$/.test(it.text || '') && it.i18n && it.i18n.text.key === MP.TEXT && it.i18n.text.params.t === '2',
    `(h) ONE open item after the park and a try (n ${live.n}): «${it.text}»`);
  const KEYED = anchored(read('src/server/mount-for-you.js'), "itemKey: `park:${m.id}`", "itemKey: `park:${m.id}:${(info && info.n) || 1}`", 'the one item per park');
  const red = await items(require(MC.write('src/server/mount-for-you.js', KEYED, 'refiled')), 'refiled');
  ok(KEYED !== read('src/server/mount-for-you.js') && red.open.length === 2, `RED (an item per try, in a copy): ${red.open.length} open items`);
}

console.log('REDs of the ladder, each a copy of src/mounts.js');
{
  const live = await hour(MM, 'hour');
  const ZERO = anchored(anchored(MOUNTS_SRC, 'nextAt: now + LIVENESS.parkWaitMs(rung)', 'nextAt: now', 'the first wait'), 'pk.nextAt = now + LIVENESS.parkWaitMs(pk.n);', 'pk.nextAt = now;', 'the next wait');
  const red0 = await hour(copyMM(ZERO, 'no-wait'), 'hour-red');
  ok(live <= 5 && red0 >= 10, `the handed hour, the listing hung throughout: ${live} tries by the ladder; RED (the wait cut to 0, in a copy): ${red0} tries — a tight loop`);
  const EARLY = anchored(MOUNTS_SRC, "if (pm && pm.parked && via !== 'parkTry') this._unpark(pm, 'reconnect');", "if (pm && pm.parked) this._unpark(pm, 'reconnect');", 'the try keeps the park');   // stale-pins: kept — the RED restores the release's line
  const re = await ladder(copyMM(EARLY, 'early-back'), 'early');
  ok(!re.afterMount.parked && re.afterMount.unparks === 1, `RED (a try counted back at its mount(), in a copy): the park ended — its item resolved — while the listing still hung (parked ${re.afterMount.parked}, ${re.afterMount.unparks} unpark)`);
  const RESET = anchored(MOUNTS_SRC, '    m.ladder = { n, backAt: this._nowMs(), firstAt };\n', '    delete m.ladder;\n', 'the count kept for the probation');
  const rr = await ladder(copyMM(RESET, 'reset'), 'reset');
  await quiet(async () => { rr.R.at(30); rr.R.st.hung = true; await rr.R.sweep(); await rr.R.sweep(); });
  ok(rr.R.rec().parked && rr.R.rec().parked.n === 1, `RED (the count reset at the end of a park, in a copy): a wedge inside the probation parks at step ${rr.R.rec().parked && rr.R.rec().parked.n}`);
  // (e) a Reconnect DURING THE PROBATION (the count kept from a try that came back): the next wedge starts at step 1 — RED: step 3
  const NORESET = anchored(MOUNTS_SRC, " if (pm && via === 'person' && pm.ladder) { delete pm.ladder; this._save(); }", '', 'the Reconnect resets');
  const afterReconnect = async (M, tag) => { const L = await ladder(M, tag); await quiet(async () => { const R = L.R; R.at(30); R.st.hung = false; await R.mm.reconnect('od'); R.at(10); R.st.hung = true; await R.sweep(); await R.sweep(); }); return L.R.rec().parked; };
  const ln = await afterReconnect(MM, 'reset-live'), rn = await afterReconnect(copyMM(NORESET, 'no-reset'), 'no-reset');
  ok(ln && ln.n === 1 && rn && rn.n === 3, `(e) a Reconnect inside the probation resets the count: the next wedge parks at step ${ln && ln.n}; RED (the Reconnect not resetting, in a copy): step ${rn && rn.n}`);
}

console.log('(s1)–(s3) the start road: a conversation is never started in the bare folder of a parked storage');
{
  const NEXT = Date.UTC(2026, 11, 1, 10, 7, 0), MP = '/srv/vs-park/od';
  const mgr = { parkedAt: (p) => (p === MP || String(p).startsWith(MP + '/')) ? { id: 'od', name: 'OneDrive', mp: MP, n: 2, nextAt: NEXT, trying: false, stopped: null } : null, shadowedBy: () => null, pathOf: () => MP };
  const CWSRC = read('src/server/cwd-wait.js');
  const judge = (CW) => { CW.register({ mounts: mgr }); const w = CW.verdict(MP + '/proj', { missing: false }); return { w, words: w ? CW.downWords(MP + '/proj', w) : '' }; };
  const live = judge(require(path.join(REPO, 'src/server/cwd-wait.js')));
  const DOOR = require(path.join(REPO, 'src/mount-door.js'));
  ok(live.w && live.w.why === 'mount_down' && live.w.parked && live.w.parked.at === NEXT && live.words.startsWith(DOOR.parkedSentence('OneDrive', { nextAt: NEXT })),
    `(s1) the folder STANDS (a bare directory) and its storage is parked: refused — mount_down, the parked mark, the door's own sentence («${live.words}»)`);
  const NOPARK = anchored(CWSRC, "  const pk = parkedOf(cwd);\n  if (pk) return { why: 'mount_down', root: pk.mp || null, name: String(pk.name || ''), parked: { at: Number(pk.nextAt) || 0, trying: !!pk.trying, stopped: pk.stopped || null } };\n", '', 'the parked storage refused');
  const red = judge(require(MC.write('src/server/cwd-wait.js', NOPARK, 'no-park')));
  ok(red.w === null, `RED (the release's verdict, in a copy): ${JSON.stringify(red.w)} — the conversation starts in the bare folder`);
  // (s2) ws-create's ONE send carries the mark (a pin of the send, its plant checked)
  const WS = read('src/ws-create.js'), SEND = /code: w\.why, cwd, waitsFor: w\.name, \.\.\.\(w\.held \? \{ held: true \} : \{\}\), \.\.\.\(w\.parked \? \{ parked: w\.parked \} : \{\}\), message: w\.why === 'vault_locked' \? CW\.lockedWords\(cwd, w\) : CW\.downWords\(cwd, w\)/;
  const planted = anchored(WS, '...(w.parked ? { parked: w.parked } : {}), ', '', 'the parked mark sent');
  ok(SEND.test(WS) && !SEND.test(planted), '(s2) ws-create\'s refusal send carries the parked mark beside the door\'s words; RED (the release\'s send, in a copy): the pin goes red');
  // (s3) THE PAGE (the REAL session-lifecycle on the stand-in hub): the door's sentence where the person started it, with the row's door
  const toasts = [];
  globalThis.__edbeToast = (tag) => (m, o = {}) => { toasts.push({ tag, m: String(m), o }); return { remove() {} }; };
  const SRC = read('src/lib/session-lifecycle.js');
  const seamed = (src, tag) => loadLifecycle(anchored(src, 'showToast(', `globalThis.__edbeToast(${JSON.stringify(tag)})(`, tag, { count: 'any' }));
  const page = (install) => {
    const H = hub(loadHandler(), DOC({ 'desk-v': [] }), { alive: [S, T] });
    const P = pageOn(H, install, 'desk-v', { attachMs: 60000 });
    class Life {} install(Life);
    for (const k of ['resumeSession', 'createSession', '_openMountsAt', '_windowPending', '_snapshotWinBounds', '_placeCarried', '_reopenWin', '_reopenedAs', '_attachInRow', '_closeSecondView', '_markResume', '_closeFenced', '_fenceSays', '_winIs', '_pendingResumeWin', '_respawnAfterExit']) if (Life.prototype[k]) P.app[k] = Life.prototype[k].bind(P.app);
    Object.assign(P.app, { isMobile: false, _getBackendSessionDefaults: () => ({}), _viewIntoWindow: () => null });
    P.app.sidebar.getSessionConfig = () => ({}); P.app.sidebar._getSessionTasks = () => [];
    P.creates = [];
    P.app.ws.request = (m, cb, o = {}) => { if (m && m.type === 'create') P.creates.push({ m, cb, o }); return () => {}; };
    return P;
  };
  const refuse = async (inst, tag) => {
    const P = page(inst);
    P.app.resumeSession('fade0000-0000-4000-8000-00000000edbe', MP + '/proj', 'Conv on OneDrive', { backend: 'claude', backendSessionId: 'fade0000-0000-4000-8000-00000000edbe' });
    await tick(20);
    const c = P.creates[0];
    if (!c) return null;
    c.cb({ type: 'error', reqId: c.m.reqId, code: 'mount_down', cwd: c.m.cwd, waitsFor: 'OneDrive', parked: { at: NEXT, trying: false, stopped: null }, message: live.words });
    await tick(5);
    return toasts.find((x) => x.tag === tag && x.o && x.o.type === 'error') || null;
  };
  const SPY = anchored(SRC, "parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, t)", "parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, (k, p) => { (globalThis.__edbeParams = globalThis.__edbeParams || []).push(p || {}); return t(k, p); })", 'the words\' params seen');   // the cure (r7301 S7): the name handed, never an unfilled «{name}»
  const t = await refuse(await seamed(SPY, 'edbe-live'), 'edbe-live');
  // the rig's t() hands the dictionary form back unfilled: the key itself proves the sentence chosen
  ok((globalThis.__edbeParams || []).some((p) => p.name === 'OneDrive') && t && /^“(?:OneDrive|\{name\})” is reconnecting by itself \(its listing kept hanging\) — the next try is at .+; press Connect on its row to try now\.$/.test(t.m) && t.o.action && t.o.action.label === 'Show in Remote',
    `(s3) where the person started it: «${t && t.m}», with the row's door «${t && t.o.action && t.o.action.label}»`);
  const NOWORDS = anchored(SRC, "msg.code === 'mount_down' && msg.parked ? parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, t)\n          : ", '', 'the parked words');
  const tr = await refuse(await seamed(NOWORDS, 'edbe-red'), 'edbe-red');
  ok(tr && !/reconnecting by itself/.test(tr.m) && /not mounted right now/.test(tr.m), `RED (the page without the parked words, in a copy): «${tr && tr.m}»`);
}

console.log('the wedge\'s evidence (r7243): strike one asks DEBUG; strike two, BEFORE the teardown, the daemon\'s own account in ONE 0600 file');
{
  const http = require('node:http');
  // the daemon's control socket as the runtime serves it: /debug/pprof/goroutine?debug=1 (its stacks); `rc.answer === 'silent'` never answers
  const stackServer = () => http.createServer((req, res) => { rc.order.push(req.url === '/debug/pprof/goroutine?debug=1' ? 'stacks' : `http ${req.url}`); if (rc.answer === 'silent') return; res.writeHead(200, { 'content-type': 'text/plain' }); res.end('goroutine profile: total 14\n1 @ 0x43a1e5\n#\t0x43a1e4\truntime.gopark+0xc4\n'); });
  const EVSRC = MOUNTS_SRC;
  const scene = async (M, tag, { answer = 'json', big = false, heal = false } = {}) => quiet(async () => {
    const R = rig(M, tag), sock = path.join(R.D, 'od.sock');
    const srv = stackServer(); await new Promise((r) => srv.listen(sock, r));   // the daemon's socket: its runtime's stack page (the rc questions are the stand-in starter's)
    R.mm._rcSocketPick = () => ({ path: sock });
    const un = R.mm.unmount; R.mm.unmount = async (id, o) => { rc.order.push('teardown'); return un(id, o); };
    rc.order = []; rc.answer = answer; rc.big = big; kids.length = 0;
    try {
      await R.sweep();
      if (heal) R.st.hung = false;
      await R.sweep();
    } finally { srv.close(); rc.answer = 'none'; rc.big = false; }
    const f = R.mm._evidenceFile('od'); let text = '', mode = 0;
    try { text = fs.readFileSync(f, 'utf8'); mode = fs.statSync(f).mode & 0o777; } catch { }
    return { R, order: rc.order.slice(), kids: kids.filter((k) => k.args[0] === 'rc'), text, mode, file: f, info: R.rec() && R.rec().parked ? R.mm._parkInfo(R.rec()) : null };
  });
  const ACC = ['core/stats', 'vfs/queue', 'core/memstats'];
  const L = await scene(MM, 'ev');
  const td = L.order.indexOf('teardown');
  const sx = L.order.indexOf('stacks', 2);   // strike two's stacks (strike one's are the first thing asked)
  ok(L.order[0] === 'stacks' && L.order[1] === 'options/set {"main":{"LogLevel":"DEBUG"}}' && sx > 1 && ACC.every((c) => L.order.indexOf(c) > sx && L.order.indexOf(c) < td) && td > 0,
    `(ev1) the order: ${L.order.join(' → ')} — strike one: the STACKS first (主开发 r7268), then DEBUG; strike two: the stacks first, then the stats, all BEFORE the teardown`);
  ok(L.kids.length === 4 && L.kids.every((k) => k.timeoutMs === 3000 && k.args[1] === '--unix-socket'), `(ev2) each question a child with its deadline, through the daemon's own socket (${L.kids.map((k) => `${k.args[3]} ${k.timeoutMs} ms`).join(' · ')})`);
  ok(L.mode === 0o600 && L.file.endsWith(path.join('mount-logs', 'od.evidence')) && ACC.every((c) => L.text.includes(`--- ${c} (answered in `)) && L.text.indexOf('--- its goroutine stacks (/debug/pprof/goroutine?debug=1: answered') >= 0 && L.text.indexOf('--- its goroutine stacks') < L.text.indexOf('--- core/stats') && /runtime\.gopark/.test(L.text) && L.info && L.info.evidence === L.file,
    `(ev3) ONE file beside the mount's log (${path.basename(L.file)}, mode ${L.mode.toString(8)}): the stacks FIRST, then each stats answer; the park's item names its path`);
  const S2 = await scene(MM, 'ev-silent', { answer: 'silent' });
  ok(ACC.every((c) => S2.text.includes(`--- ${c} (no answer in `)) && /--- its goroutine stacks \(\/debug\/pprof\/goroutine\?debug=1: no answer in \d+ ms\)\nNOT answered \(no answer in 3000 ms\)/.test(S2.text) && S2.order.indexOf('teardown') > 0,
    '(ev4) a socket that does not answer is itself evidence: «NOT answered (no answer in 3000 ms)» under each question, and the teardown goes on');
  const H = await scene(MM, 'ev-heal', { heal: true });
  ok(JSON.stringify(H.order) === JSON.stringify(['stacks', 'options/set {"main":{"LogLevel":"DEBUG"}}', 'options/set {"main":{"LogLevel":"NOTICE"}}']) && !H.info && /strike 1\/2: the listing hung while the provider answered — its goroutine stacks/.test(H.text),
    `(ev5) the chain broken at strike one (the listing answered): its stacks, DEBUG, then NOTICE again — no stats asked (${H.order.join(' → ')})`);
  // (ev6) BOUNDED: five wedges' accounts, a 100 KiB answer among them ⇒ the last three kept, the big answer cut
  const B = await quiet(async () => {
    const R = rig(MM, 'ev-bound'), sock = path.join(R.D, 'od.sock'), srv = stackServer(); await new Promise((r) => srv.listen(sock, r));
    R.mm._rcSocketPick = () => ({ path: sock }); rc.answer = 'json'; rc.big = true; R.mm._mountGen = R.mm._mountGen || new Map();
    try { for (let i = 0; i < 5; i++) { R.mm._mountGen.set('od', 100 + i); await R.mm._wedgeEvidence(R.rec(), { strikes: { n: 2, N: 2 } }); } } finally { srv.close(); rc.answer = 'none'; rc.big = false; }   // five daemons, each wedged once
    const text = fs.readFileSync(R.mm._evidenceFile('od'), 'utf8');
    return { wedges: (text.match(/before the teardown — the daemon's own account/g) || []).length, cut: (text.match(/; cut at 32768 bytes\)/g) || []).length, bytes: Buffer.byteLength(text) };
  });
  ok(B.wedges === 3 && B.cut === 3 && B.bytes < 3 * (131072 + 4 * 32768 + 4096), `(ev6) bounded: ${B.wedges} wedges kept of 5, each 100 KiB answer cut at 32768 bytes (${B.cut}), ${B.bytes} bytes in all`);
  // (ev7) THE LAW OF THE STATS (主开发 r7251: each stats ask leaves one goroutine in the daemon): ONCE a daemon — a second account of the
  // same daemon asks its stacks only; RED: the law's number raised, in a copy — the stats asked twice
  const once = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), sock = path.join(R.D, 'od.sock'), srv = stackServer(); await new Promise((r) => srv.listen(sock, r));
    R.mm._rcSocketPick = () => ({ path: sock }); rc.answer = 'json'; rc.order = [];
    try { await R.mm._wedgeEvidence(R.rec(), { strikes: { n: 2, N: 2 } }); await R.mm._wedgeEvidence(R.rec(), { strikes: { n: 2, N: 2 } }); } finally { srv.close(); rc.answer = 'none'; }
    return { stats: rc.order.filter((x) => x === 'core/stats').length, stacks: rc.order.filter((x) => x === 'stacks').length, said: /--- its stats: not asked again of this daemon/.test(fs.readFileSync(R.mm._evidenceFile('od'), 'utf8')) };
  });
  const o1 = await once(MM, 'ev-once'), o2 = await once(copyMM(anchored(EVSRC, 'statsPerDaemon: 1,', 'statsPerDaemon: 99,', 'the law of the stats'), 'ev-twice'), 'ev-twice');
  ok(o1.stats === 1 && o1.stacks === 2 && o1.said && o2.stats === 2, `(ev7) the stats ONCE a daemon (${o1.stats} core/stats in two accounts, the stacks ${o1.stacks} times, the second said); RED (the law's number raised, in a copy): ${o2.stats}`);
  // (ev8) EVERY CALLER OF THE CONTROL SOCKET, pinned (r7251 (1)): the stats only at strike two before the teardown (and the release's stale
  // daemon, right before its kill); no sweep, timer or status asks; no other src file speaks to rclone's rc. 主开发 r9278 «paced»: options/get
  // (the daemon's own rate — by the documentation, asked once a daemon) at a sweep the table's paced rule holds
  const census = (src) => {
    const count = (re) => (src.match(re) || []).length;
    const stale = /rcQueue = \(await this\._rcStats\(m\)\)\.queue[^\n]*\n[^\n]*\n\s*await this\._killMountDaemon\(mp\);/.test(src);
    const before = /const evidence = v\.verdict === 'wedged' \? await this\._wedgeEvidence\(m, v, w\.stacks\)[^\n]*\n[^\n]*\n\s*await this\.unmount\(m\.id, \{ internal: true \}\);/.test(src);
    return { socketArgs: count(/'--unix-socket'/g), socketPath: count(/socketPath: /g), rcStats: count(/this\._rcStats\(/g), evidence: count(/this\._wedgeEvidence\(/g), strikeOne: count(/this\._wedgeStrikeOne\(/g), rcAsk: count(/this\._rcAsk\(/g), stacks: count(/this\._rcStacks\(/g), level: count(/this\._wedgeLogLevel\(/g), witness: count(/LIVENESS\.pacerWitness\(/g), rule: count(/LIVENESS\.limitedNow\(/g), rate: count(/this\._pacedRate\(/g), pacedWitness: count(/LIVENESS\.pacedWitness\(/g), pacedRule: count(/LIVENESS\.pacedNow\(/g), stale, before };
  };
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.m?js$/.test(e.name) ? [path.join(d, e.name)] : []));
  const others = walk(path.join(REPO, 'src')).filter((f) => !f.endsWith(path.join('src', 'mounts.js')) && /\['rc', '--unix-socket'|rcloneBin\(\), \['rc'/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(REPO, f));
  const C = census(EVSRC), want = { socketArgs: 2, socketPath: 1, rcStats: 1, evidence: 1, strikeOne: 1, rcAsk: 3, stacks: 3, level: 3, witness: 1, rule: 1, rate: 1, pacedWitness: 1, pacedRule: 1, stale: true, before: true };
  const planted = census(anchored(EVSRC, "  _evidenceFile(id) {", "  _rowStatus(m) { return this._rcStats(m); }\n  _evidenceFile(id) {", 'a status that asks the stats'));
  ok(JSON.stringify(C) === JSON.stringify(want) && others.length === 0 && planted.rcStats === 2,
    `(ev8) the callers of the control socket: ${JSON.stringify(C)}; no other src file asks rclone's rc (${others.join(', ') || 'none'}); RED (a status that asks the stats, planted): rcStats ${planted.rcStats}`);
  const LATE = anchored(EVSRC, "      const evidence = v.verdict === 'wedged' ? await this._wedgeEvidence(m, v, w.stacks).catch(() => null) : null;\n      this._wedgeDebugDrop(m, dkey);",
    "      await this.unmount(m.id, { internal: true });\n      const evidence = v.verdict === 'wedged' ? await this._wedgeEvidence(m, v, w.stacks).catch(() => null) : null;\n      this._wedgeDebugDrop(m, dkey); // late", 'the account before the teardown');
  const RL = await scene(copyMM(LATE, 'ev-late'), 'ev-late');
  ok(RL.order.indexOf('teardown') < RL.order.indexOf('core/stats'), `RED (the account taken after the teardown, in a copy): ${RL.order.join(' → ')}`);
  const OPEN = anchored(anchored(EVSRC, "    const fh = await fs.promises.open(tmp, 'w', 0o600);\n", "    const fh = await fs.promises.open(tmp, 'w', 0o644);\n", 'the file made 0600'), "    await fs.promises.chmod(tmp, 0o600);\n", "    await fs.promises.chmod(tmp, 0o644);\n", 'the file kept 0600');
  const RO = await scene(copyMM(OPEN, 'ev-open'), 'ev-open');
  ok(RO.mode === 0o644, `RED (the file made readable by others, in a copy): mode ${RO.mode.toString(8)}`);
  // (ev9) THE EVIDENCE NEVER ASKS WHAT NEEDS A FOLDER's LOCK (主开发 r7276): no vfs/stats — at v1.69.3 its walk holds each cached
  // folder's lock on the way down, so under a provider's throttle it waits holding the root's; RED: the ask planted back, in a copy
  const FOLD = anchored(EVSRC, "asks = ['core/stats', 'vfs/queue', 'core/memstats'];", "asks = ['core/stats', 'vfs/stats', 'vfs/queue', 'core/memstats'];", 'the asks of the evidence');   // stale-pins: kept (the RED restores the release's ask)
  const RF = await scene(copyMM(FOLD, 'ev-fold'), 'ev-fold');
  ok(!L.order.includes('vfs/stats') && !S2.order.includes('vfs/stats') && L.kids.every((k) => k.args[3] !== 'vfs/stats') && RF.order.includes('vfs/stats'),
    `(ev9) no ask of the evidence needs a folder's lock: never vfs/stats (asked: ${L.order.filter((x) => x !== 'stacks').join(' · ')}); RED (the ask planted back, in a copy): ${RF.order.includes('vfs/stats') ? 'vfs/stats asked' : 'not asked'}`);
}

console.log('THE CURE (主开发 r7301): the item\'s times are instants; DEBUG set back after a restart and bounded; an alive parked record is back; the shoulds');
{
  const http = require('node:http');
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js')), DOOR = require(path.join(REPO, 'src/mount-door.js'));
  const sockOf = async (R, name = 'od.sock') => { const sock = path.join(R.D, name), srv = http.createServer((q, s) => { s.writeHead(200); s.end('goroutine profile: total 1\n'); }); await new Promise((r) => srv.listen(sock, r)); R.mm._rcSocketPick = () => ({ path: sock }); return srv; };
  const asked = () => rc.order.filter((x) => x.startsWith('options/set')).map((x) => x.replace(/.*"LogLevel":"(\w+)".*/, '$1'));
  // (M1) THE ITEM's TIMES ARE INSTANTS: the stored params are epochs the page words in the reader's zone; the English fill renders them
  const it = MP.itemOf({ id: 'od', name: 'OneDrive' }, { provider: 'OneDrive', strikes: 2, n: 9, nextAt: Date.UTC(2026, 11, 1, 6, 5), firstAt: Date.UTC(2026, 11, 1, 1, 0) });
  const since = (it.i18n.detail.find((l) => l.params && 'since' in l.params) || {}).params;
  ok(JSON.stringify(it.i18n.text.params.at) === JSON.stringify({ at: Date.UTC(2026, 11, 1, 6, 5) }) && since && JSON.stringify(since.since) === JSON.stringify({ at: Date.UTC(2026, 11, 1, 1, 0) }) && !/object Object/.test(it.text + it.detail) && it.text.includes(LIVENESS.clockOf(Date.UTC(2026, 11, 1, 6, 5), 'en')),
    `(M1) the item stores INSTANTS (at ${JSON.stringify(it.i18n.text.params.at)}, since ${JSON.stringify(since && since.since)}), the English fill renders them: «${it.text.slice(0, 110)}…»`);
  // (M2) DEBUG IS SET BACK AFTER A RESTART: strike one raises it; a NEW manager over the same state; the first alive asks NOTICE
  const restart = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), srv = await sockOf(R); rc.order = []; rc.answer = 'json';
    try { await R.sweep(); const raised = !!R.rec().wedgeDebug;   // strike one: DEBUG, the mark kept on the record
      // the record's landing is the store writer's, off the loop: the restart comes once the mark is ON DISK (a fact, its ceiling 3 s)
      const onDisk = () => { try { return fs.readFileSync(path.join(R.D, 'mounts.json'), 'utf8').includes('"wedgeDebug"'); } catch { return false; } };
      for (let i = 0; i < 300 && !onDisk(); i++) await tick(10);
      const R2 = rig(M, tag + '-2', { D: R.D }), srv2 = await sockOf(R2, 'od-2.sock'); R2.st.hung = false;   // the restarted hub's own socket file (the first still listens); its listing answers
      const loaded = !!(R2.rec() && R2.rec().wedgeDebug);
      try { await R2.sweep(); } finally { srv2.close(); }
      return { raised, loaded, levels: asked(), kept: !!(R2.rec() && R2.rec().wedgeDebug), verdict: R2.mm._liveness && R2.mm._liveness.get('od') && R2.mm._liveness.get('od').verdict };
    } finally { srv.close(); rc.answer = 'none'; }
  });
  const MEMONLY = copyMM(anchored(MOUNTS_SRC, "if (v.verdict === 'alive' && (this._wedgeDebug?.has(dkey) || m.wedgeDebug)) {", "if (v.verdict === 'alive' && this._wedgeDebug?.has(dkey)) {", 'the mark kept on the record'), 'cure-memonly');
  const A = await restart(MM, 'cure-restart'), RA = await restart(MEMONLY, 'cure-memonly');
  ok(A.raised && A.loaded && A.verdict === 'alive' && A.levels.join() === 'DEBUG,NOTICE' && !A.kept && RA.levels.join() === 'DEBUG', `(M2) strike one, then a NEW manager over the same state (its mark read back: ${A.loaded}), then ${A.verdict}: ${A.levels.join(' → ')}, the mark cleared (${!A.kept}); RED (the memory-only mark, in a copy): ${RA.levels.join(' → ')} — left at DEBUG`);
  // (M2) …AND BOUNDED: while raised, the daemon's log past EVIDENCE.debugLogBytes since the raise sets it back, said once
  const bound = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), srv = await sockOf(R), log = path.join(R.D, 'mount-logs', 'od.log'); fs.mkdirSync(path.dirname(log), { recursive: true }); fs.writeFileSync(log, 'started\n');
    rc.order = []; rc.answer = 'json';
    try { await R.sweep(); R.mm._probeBackendAccess = async () => 'unknown'; fs.truncateSync(log, 9 * 1024 * 1024); R.at(1); await R.sweep(); R.at(1); await R.sweep(); return { levels: asked(), kept: !!R.rec().wedgeDebug }; }
    finally { srv.close(); rc.answer = 'none'; }
  });
  const NOBOUND = copyMM(anchored(MOUNTS_SRC, "    else if (v.verdict !== 'alive' && m.wedgeDebug) await this._wedgeDebugBound(m, dkey);\n", '', 'the bound while raised'), 'cure-nobound');
  const B = await bound(MM, 'cure-bound'), RB = await bound(NOBOUND, 'cure-nobound');
  ok(B.levels.join() === 'DEBUG,NOTICE' && !B.kept && MM.EVIDENCE.debugLogBytes === 8 * 1024 * 1024 && RB.levels.join() === 'DEBUG', `(M2) the log grew 9 MiB at DEBUG (the bound ${MM.EVIDENCE.debugLogBytes / 1048576} MiB): ${B.levels.join(' → ')}, ONCE across two sweeps; RED (no bound, in a copy): ${RB.levels.join(' → ')}`);
  // (M3) AN ALIVE VERDICT ON A PARKED RECORD IS THE BACK, whatever «trying» says (a restart mid-try: the daemon came up after it)
  const back = async (M, tag) => quiet(async () => { const R = rig(M, tag); await R.sweep(); await R.sweep(); R.rec().parked.trying = false; R.st.mounted = true; R.st.hung = false; await R.sweep(); return { parked: !!R.rec().parked, unparks: R.st.unparks.slice() }; });
  const OLDBACK = copyMM(anchored(MOUNTS_SRC, '      if (m.parked) this._parkBack(m);', '      if (m.parked && m.parked.trying) this._parkBack(m);', 'the back at alive'), 'cure-oldback');   // stale-pins: kept — the RED restores the line before the cure
  const C = await back(MM, 'cure-back'), RC3 = await back(OLDBACK, 'cure-oldback');
  ok(!C.parked && JSON.stringify(C.unparks) === JSON.stringify([['od', 'back']]) && RC3.parked, `(M3) parked, not trying, mounted and alive: BACK (${JSON.stringify(C.unparks)}); RED (the back only while trying, in a copy): parked for good`);
  // (S1) a person's Unmount INSIDE the clearing pair's window wins: no mount after it
  const pair = async (M, tag) => quiet(async () => { const R = rig(M, tag); await R.sweep(); await R.sweep(); R.at(2.05); rc.fuse = () => { rc.fuse = null; return R.mm.unmount('od'); }; try { await R.sweep(); } finally { rc.fuse = null; } return { mounts: R.st.mounts, desired: R.rec().desired }; });
  const NOREASK = copyMM(anchored(MOUNTS_SRC, "    if (!(m.parked && m.desired === 'mounted' && !this._connecting?.has(m.id))) return;   // the cure (r7301 S1)", '    // (cut)', 'the ask after the pair'), 'cure-noreask');
  const P1 = await pair(MM, 'cure-pair'), RP1 = await pair(NOREASK, 'cure-noreask');
  ok(P1.mounts === 0 && P1.desired === 'unmounted' && RP1.mounts === 1, `(S1) an Unmount inside the pair's window: ${P1.mounts} mount, desired «${P1.desired}»; RED (no second ask, in a copy): ${RP1.mounts} mount against the person's word`);
  // (S4) a clock that went back: a next time further ahead than its own step is due now
  const jump = async (M, tag) => quiet(async () => { const R = rig(M, tag); await R.sweep(); await R.sweep(); R.rec().parked.nextAt = R.clock.t + 10 * 3600e3; R.at(0.1); await R.sweep(); return R.st.mounts; });
  const NOJUMP = copyMM(anchored(MOUNTS_SRC, '    if ((Number(pk.nextAt) || 0) - now > LIVENESS.parkWaitMs(pk.n)) pk.nextAt = now;', '    // (cut)', 'the clock that went back'), 'cure-nojump');
  const J1 = await jump(MM, 'cure-jump'), RJ1 = await jump(NOJUMP, 'cure-nojump');
  ok(J1 === 1 && RJ1 === 0, `(S4) a next try 10 h ahead (its step 2 min): tried now (${J1}); RED (no cap, in a copy): ${RJ1} tries — the park sits for the jump`);
  // (S5) the probation is two hours of ALIVE sweeps: a verdict that is not alive starts it again
  const prob = async (M, tag) => quiet(async () => { const R = rig(M, tag); await R.sweep(); await R.sweep(); R.at(2.05); R.st.hung = false; await R.sweep(); R.at(60); R.st.hung = true; R.mm._probeBackendAccess = async () => 'unknown'; await R.sweep(); R.st.hung = false; for (let i = 0; i < 5; i++) { R.at(15); await R.sweep(); } return !!R.rec().ladder; });
  const NOPROB = copyMM(anchored(MOUNTS_SRC, '    if (m.ladder && !m.parked) { m.ladder.backAt = this._nowMs(); this._save(); }', '    // (cut)', 'the alive probation'), 'cure-noprob');
  const S5 = await prob(MM, 'cure-prob'), RS5 = await prob(NOPROB, 'cure-noprob');
  ok(S5 === true && RS5 === false, `(S5) back, a slow sweep at +1 h, then 75 min of alive sweeps (2 h 15 since the back): the count KEPT (${S5}); RED (two hours since the back, in a copy): cleared`);
  // (S2) a park item the person DISMISSED is not re-opened by a try's update; a change of state files it again
  const dismiss = async (FY, tag) => quiet(async () => {
    const D = fs.mkdtempSync(path.join(ROOT, 'cure-fy-' + tag + '-')), u = new UserTodoManager({ dataDir: D, onChange: () => {}, expirySweepMs: 0 }), fy = FY.create({ getUserTodos: () => u });
    const R = rig(MM, 'cure-fy-' + tag); R.mm.onPark = (m, info) => fy.park(m, info); R.mm.onUnpark = (m) => fy.unpark(m);
    await R.sweep(); await R.sweep();
    const open = () => (u.forSession([MP.ITEM_KEY]) || []).filter((i) => i.status === 'open' && i.action && i.action.type === MP.TYPE);
    const first = open()[0]; u.setStatus(first.id, 'done', 'user');   // the person's own dismiss (the store's default door: no decision stamped)
    R.at(2.05); await R.sweep(); R.at(1); await R.sweep();   // a try, and its count
    return { reopened: open().length, tries: R.st.mounts };
  });
  const FYSRC = read('src/server/mount-for-you.js');
  const ALWAYS = require(MC.write('src/server/mount-for-you.js', anchored(FYSRC, "    if (info && info.update && !openOf(t, m.id).some((i) => i.status === 'open')) return null;\n", '', 'a try updates an open item only'), 'cure-always'));
  const S2 = await dismiss(MP, 'live'), RS2 = await dismiss(ALWAYS, 'red');
  ok(S2.tries === 1 && S2.reopened === 0 && RS2.reopened === 1, `(S2) dismissed by the person, then a try and its count: ${S2.reopened} item re-opened; RED (every try files, in a copy): ${RS2.reopened} — asked again at every try`);
  // (S6) the evidence leaves with its record; its temp name is unique a write
  const S6 = await quiet(async () => { const R = rig(MM, 'cure-rm'), f = R.mm._evidenceFile('od'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'x\n'); R.st.mounted = false; await R.mm.remove('od').catch((e) => e); await tick(50); return fs.existsSync(f); });
  ok(S6 === false && /\$\{process\.pid\}\.\$\{\(this\._evidenceSeq = \(this\._evidenceSeq \|\| 0\) \+ 1\)\}\.tmp/.test(MOUNTS_SRC), `(S6) the record removed: its evidence file ${S6 ? 'LEFT' : 'gone'}; the temp is unique a write`);
  // (S7) A PARK THE RELEASE MADE (no ladder fields): its first try due at the first sweep, ONE try, its item's words naming a time
  const rel = await quiet(async () => {
    const R = rig(MM, 'cure-release'); R.st.mounted = false;
    R.rec().parked = { at: R.clock.t - 3600e3, verdict: 'wedged', reason: 'the listing hung 2 sweeps in a row while the backend answered each time', strikes: 2, provider: 'OneDrive', mp: R.mm.pathOf(R.rec()) };
    R.mm.restore = R.mm.restore.bind(R.mm); await R.mm.restore().catch(() => null);
    const due = R.rec().parked && R.rec().parked.nextAt, words = MP.itemOf(R.rec(), R.mm._parkInfo(R.rec())).text;
    await R.sweep(); return { due, now: R.clock.t, words, tries: R.st.mounts };
  });
  ok(rel.due === rel.now && rel.tries === 1 && !/at\s+\(/.test(rel.words) && rel.words.includes(LIVENESS.clockOf(rel.now, 'en')), `(S7) a park the release made: due at the first sweep (${rel.tries} try), its words «${rel.words.slice(0, 120)}…»`);
  // (S7) the refused words: the item's and the door's
  const refusedItem = MP.itemOf({ id: 'od', name: 'OneDrive' }, { provider: 'OneDrive', n: 3, stopped: 'refused' }).text, refusedDoor = DOOR.parkedSentence('OneDrive', { stopped: 'refused', n: 3 });
  ok(/sign/i.test(refusedItem) && refusedItem.includes('OneDrive') && /OneDrive/.test(String(refusedDoor)) && String(refusedDoor) !== DOOR.parkedSentence('OneDrive', { nextAt: Date.now() + 60e3, n: 2 }),
    `(S7) the tries stopped by a refusal: the item «${refusedItem.slice(0, 100)}…», the door «${String(refusedDoor).slice(0, 100)}…»`);
}

console.log('THE SHORT ROUND (主开发 r7383): NOTICE asked again until the daemon replies; a daemon raised at most once; the died daemon\'s marks; a restart never re-opens a dismissed item; the record looked at after strike one\'s wait; the page words the detail\'s instant');
{
  const http = require('node:http');
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const MP = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const sockOf = async (R) => { const sock = path.join(R.D, 'od.sock'), srv = http.createServer((q, s) => { s.writeHead(200); s.end('goroutine profile: total 1\n'); }); await new Promise((r) => srv.listen(sock, r)); R.mm._rcSocketPick = () => ({ path: sock }); return srv; };
  const asked = () => rc.order.filter((x) => x.startsWith('options/set')).map((x) => x.replace(/.*"LogLevel":"(\w+)".*/, '$1'));
  // (MUST) a NOTICE ask that gets no reply leaves the mark: the next alive verdict asks again and clears it on the reply
  const again = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), srv = await sockOf(R); rc.order = []; rc.answer = 'json';
    try { await R.sweep(); R.st.hung = false; rc.answer = 'silent'; R.at(1); await R.sweep(); const kept = !!R.rec().wedgeDebug; rc.answer = 'json'; R.at(1); await R.sweep(); return { levels: asked(), kept, cleared: !R.rec().wedgeDebug }; }
    finally { srv.close(); rc.answer = 'none'; }
  });
  const FIRST = copyMM(anchored(MOUNTS_SRC, "    if (v.verdict === 'alive' && (this._wedgeDebug?.has(dkey) || m.wedgeDebug)) { if (await this._wedgeLogLevel(m, 'NOTICE', 'the chain broken: the listing answered').catch(() => false)) this._wedgeDebugDrop(m, dkey, { stats: false }); }\n",
    "    if (v.verdict === 'alive' && (this._wedgeDebug?.delete(dkey) || m.wedgeDebug)) { if (m.wedgeDebug) { delete m.wedgeDebug; this._save(); } await this._wedgeLogLevel(m, 'NOTICE', 'the chain broken: the listing answered').catch(() => false); }\n", 'the mark cleared on the reply only'), 'short-first');   // stale-pins: kept — the RED restores the cure's delete-first order
  const G = await again(MM, 'short-again'), RG = await again(FIRST, 'short-first');
  ok(G.levels.join() === 'DEBUG,NOTICE,NOTICE' && G.kept && G.cleared && RG.levels.join() === 'DEBUG,NOTICE',
    `(must) the NOTICE ask unanswered: the mark KEPT (${G.kept}), the next alive verdict asks again and clears it: ${G.levels.join(' → ')}; RED (the delete-first order, in a copy): ${RG.levels.join(' → ')} — left at DEBUG with no mark`);
  // (a) a daemon raised AT MOST ONCE: after its bound set NOTICE back, a later strike one of the SAME daemon raises nothing
  const once = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), srv = await sockOf(R), log = path.join(R.D, 'mount-logs', 'od.log'); fs.mkdirSync(path.dirname(log), { recursive: true }); fs.writeFileSync(log, 'started\n');
    rc.order = []; rc.answer = 'json';
    try { await R.sweep(); R.mm._probeBackendAccess = async () => 'unknown'; fs.truncateSync(log, 9 * 1024 * 1024); R.at(1); await R.sweep(); R.mm._probeBackendAccess = async () => 'ok'; R.at(1); await R.sweep(); return asked(); }
    finally { srv.close(); rc.answer = 'none'; }
  });
  const RAISE2 = copyMM(anchored(MOUNTS_SRC, ' && !this._wedgeBounded?.has(dkey)) {', ') {', 'raised at most once'), 'short-raise2');
  const A = await once(MM, 'short-once'), RA = await once(RAISE2, 'short-raise2');
  ok(A.join() === 'DEBUG,NOTICE' && RA.join() === 'DEBUG,NOTICE,DEBUG', `(a) raised, bounded back to NOTICE, then a later strike one of the same daemon: ${A.join(' → ')}; RED (no «bounded» mark, in a copy): ${RA.join(' → ')} — 8 MiB a raise`);
  // (b) the DIED daemon's marks leave with it
  const died = async (M, tag) => quiet(async () => { const R = rig(M, tag); R.rec().wedgeDebug = { at: R.clock.t, size0: 0 }; await R.mm._livenessApply(R.rec(), R.mm.pathOf(R.rec()), { daemonAlive: false, now: R.clock.t }); return !!R.rec().wedgeDebug; });
  const NODIED = copyMM(anchored(MOUNTS_SRC, "    if (v.teardown && v.verdict === 'died') this._wedgeDebugDrop(m, dkey);", '    // (cut)', 'the died daemon\'s marks'), 'short-nodied');
  const B = await died(MM, 'short-died'), RB = await died(NODIED, 'short-nodied');
  ok(B === false && RB === true, `(b) a died daemon's mark dropped where it is forgotten (${B ? 'kept' : 'gone'}); RED (no drop at «died», in a copy): ${RB ? 'kept' : 'gone'}`);
  // (c) a person's dismissal outlives a hub start: the restore files the park's item as an UPDATE
  const boot = async (M, tag) => quiet(async () => {
    const D = fs.mkdtempSync(path.join(ROOT, 'short-fy-' + tag + '-')), u = new UserTodoManager({ dataDir: D, onChange: () => {}, expirySweepMs: 0 }), fy = MP.create({ getUserTodos: () => u });
    const R = rig(M, 'short-fy-' + tag); R.mm.onPark = (m, info) => fy.park(m, info); R.mm.onUnpark = (m) => fy.unpark(m);
    await R.sweep(); await R.sweep();
    const open = () => (u.forSession([MP.ITEM_KEY]) || []).filter((i) => i.status === 'open' && i.action && i.action.type === MP.TYPE);
    u.setStatus(open()[0].id, 'done', 'user');
    await R.mm.restore().catch(() => null);
    return open().length;
  });
  const REFILE = copyMM(anchored(MOUNTS_SRC, "        try { this.onPark?.(m, { ...this._parkInfo(m), update: true }); } catch { }", "        try { this.onPark?.(m, this._parkInfo(m)); } catch { }", 'the restore\'s update'), 'short-refile');   // stale-pins: kept — the RED restores the release's re-file
  const C = await boot(MM, 'live'), RC = await boot(REFILE, 'red');
  ok(C === 0 && RC === 1, `(c) the park's item dismissed by the person, then a hub start: ${C} re-opened; RED (the restore re-files, in a copy): ${RC}`);
  // (d) strike one reads the log's size BEFORE the mark and looks at the record again: an Unmount inside that wait leaves no mark
  const wait = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), srv = await sockOf(R); rc.order = []; rc.answer = 'json';
    R.mm._mountLogSize = async () => { await R.mm.unmount('od'); return 0; };
    try { await R.sweep(); return { mark: !!R.rec().wedgeDebug, levels: asked() }; } finally { srv.close(); rc.answer = 'none'; }
  });
  const NOLOOK = copyMM(anchored(MOUNTS_SRC, "      if (this._state.mounts.includes(m) && m.desired !== 'unmounted' && `${m.id}:${this._mountGen?.get(m.id) ?? 0}` === dkey) {", '      {', 'the look after the wait'), 'short-nolook');
  const Dd = await wait(MM, 'short-wait'), RD = await wait(NOLOOK, 'short-nolook');
  ok(!Dd.mark && Dd.levels.length === 0 && RD.mark && RD.levels.join() === 'DEBUG', `(d) an Unmount inside strike one's wait: no mark, nothing asked (${Dd.levels.join(' → ') || 'nothing'}); RED (no look after the wait, in a copy): marked, ${RD.levels.join(' → ')} on a record the person unmounted`);
  // (f) THE PAGE words an instant inside the item's DETAIL lines as in its text: the real renderer's line function over the «since» line
  const { saidLine } = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-layout.js')).href);
  const { stampAt } = await import(pathToFileURL(path.join(REPO, 'src/lib/page-time.js')).href);
  const first = Date.UTC(2026, 11, 1, 1, 0), it = MP.itemOf({ id: 'od', name: 'OneDrive' }, { provider: 'OneDrive', strikes: 2, n: 9, nextAt: Date.UTC(2026, 11, 1, 6, 5), firstAt: first });
  const sinceLine = it.i18n.detail.find((l) => l.params && 'since' in l.params), fillT = (k, p) => String(k).replace(/\{(\w+)\}/g, (_, n) => (p && p[n] != null ? p[n] : `{${n}}`));
  const shown = saidLine(sinceLine, fillT), want = stampAt(first, { now: Date.now(), words: true });
  ok(typeof shown === 'string' && shown.includes(want) && !/object Object|\{since\}/.test(shown), `(f) the detail's «since» line on the page's own renderer: «${shown.slice(0, 120)}» (the instant worded as the page words its time: «${want}»)`);
}

console.log('THE ROW\'s CLOCK (B-edbe\'s pictures, r7419): the page says a row\'s time with ITS OWN formatter, as the item, the door and the start do');
{
  const MWm = require(path.join(REPO, 'src/mount-error-words.js')), AT = Date.UTC(2026, 11, 1, 7, 47), clock = (ms) => `«page:${ms}»`;
  const row = MWm.wordsFor('liveness_parked', { N: 2, n: 6, at: AT }, { lang: 'en', clock });
  const NOCLOCK = require(MC.write('src/mount-error-words.js', anchored(read('src/mount-error-words.js'), "lang || 'en', p, { clock });", "lang || 'en', p);", 'the page\'s clock handed through'), 'rowclock-red'));   // stale-pins: kept — the RED restores the call without the page's clock
  const red = NOCLOCK.wordsFor('liveness_parked', { N: 2, n: 6, at: AT }, { lang: 'en', clock });
  const SB = read('src/lib/sidebar-mounts.js');
  ok(row.includes(`«page:${AT}»`) && SB.includes("{ t: tr, lang: resolveLang(), clock: (ms) => when(ms) }") && !red.includes('«page:') && red.includes(LIVENESS.clockOf(AT, 'en')),
    `the row's words take the page's own clock («${row.slice(0, 90)}…»), the Remote row hands it (src/lib/sidebar-mounts.js); RED (the clock not handed through, in a copy): the device's clock — «${red.slice(0, 90)}…»`);
}

console.log('«limited» (主开发 r7275 / r7276): a mount its provider throttles is NOT wedged — no strike, no teardown, no park; while it lasts the sweep asks the provider nothing more');
{
  const http = require('node:http');
  // THE STAND-IN PROFILES (r7276 (8)): texts written from the FUNCTION NAMES at the pinned v1.69.3 in the runtime's debug=1 form, never a
  // copy of a real dump. The WAITER: a call waiting for its turn in the pacer's begin-call; the SLEEPER: begin-call's closure in its
  // sleep; ON_LOCK: a listing waiting on a folder's lock (the others behind the waiter). Each frame's file:line is a stand-in, never read.
  const fr = (fn) => `#\t0x4a1b2c\t${fn}+0x5c\t/src/${fn.replace(/[^A-Za-z]+/g, '_')}.go:1`;
  const PACER = 'github.com/rclone/rclone/lib/pacer.(*Pacer)';
  const WAITER = ['runtime.gopark', 'runtime.chanrecv', 'runtime.chanrecv1', `${PACER}.beginCall`, `${PACER}.call`, `${PACER}.Call`, 'github.com/rclone/rclone/backend/onedrive.(*Fs).listAll'];
  const SLEEPER = ['runtime.gopark', 'time.Sleep', `${PACER}.beginCall.func1`];
  const ON_LOCK = ['runtime.gopark', 'sync.runtime_SemacquireMutex', 'sync.(*Mutex).lockSlow', 'sync.(*Mutex).Lock', 'github.com/rclone/rclone/vfs.(*Dir).stat'];
  const profile = (...stacks) => `goroutine profile: total ${stacks.length + 11}\n` + stacks.map((s) => `1 @ 0x43a1e5 0x40b9cd\n${s.map(fr).join('\n')}\n`).join('\n');
  const BOTH = profile(WAITER, SLEEPER, ON_LOCK, ON_LOCK), ALONE_W = profile(WAITER, ON_LOCK), ALONE_S = profile(SLEEPER, ON_LOCK), NONE = profile(ON_LOCK);
  const PW = (t) => JSON.stringify(LIVENESS.pacerWitness(t));
  ok(PW(BOTH) === '{"waiter":true,"sleeper":true}' && PW(ALONE_W) === '{"waiter":true,"sleeper":false}' && PW(ALONE_S) === '{"waiter":false,"sleeper":true}' && PW(NONE) === '{"waiter":false,"sleeper":false}' && PW('<html>no profile</html>') === '{"waiter":false,"sleeper":false}',
    '(L0) the two frames read by their FUNCTION NAMES: the waiter (the method), the sleeper (its closure WITH time.Sleep) — both, each alone, none, a text that is no profile');
  ok(PW(profile(['runtime.gopark', 'runtime.chansend', 'runtime.chansend1', `${PACER}.beginCall.func1`])) === '{"waiter":false,"sleeper":false}' && PW(BOTH.replace(/\.go:1$/gm, '.go:4242')) === PW(BOTH),
    '(L0) the closure outside its sleep is no sleeper; a frame\'s line number is never read (other lines, the same witness)');

  // THE SCENE: the REAL manager and the REAL listing probe (its child through the stand-in starter: a hung listing is HELD — this very
  // process stands in for the held child, alive — and ends when the provider answers); the daemon's socket serves the profile
  const scene = async (M, tag, steps, { options = null, bump = false } = {}) => quiet(async () => {
    const R = rig(M, tag), sock = path.join(R.D, 'od.sock'), page = { text: NONE, how: 'ok', asked: 0, backend: 'ok' };
    const srv = http.createServer((req, res) => {
      page.asked++;
      if (page.how === 'closed') return req.socket.destroy();
      if (page.how === 'refused') { res.writeHead(500); return res.end(); }
      res.writeHead(200, { 'content-type': 'text/plain' }); res.end(page.text);
    });
    await new Promise((r) => srv.listen(sock, r));
    R.mm._rcSocketPick = () => ({ path: sock });
    delete R.mm._probeMountpoint;
    // r9302 (2): a connect that really starts moves the generation FIRST, as the real _mountInner does (its B-e783 line, pinned below)
    if (bump) { const inner = R.mm._mountInner; R.mm._mountInner = async (id) => { R.mm._bumpGen(id); return inner(id); }; }
    let late = null; const n = { lsf: 0, teardowns: 0, notifies: 0 };
    rc.ls = async (a, o) => {
      if (a[0] === '-d') return { started: true, code: 0, stdout: '' };
      if (R.st.hung) { late = o.onLateExit; if (o.onTimeout) o.onTimeout(process.pid); return { started: true, timedOut: true }; }
      return { started: true, code: 0, stdout: '' };
    };
    R.mm._probeBackendAccess = async () => { n.lsf++; return page.backend; };   // the stand-in backend ask: ok, or a step's «hung»
    const un = R.mm.unmount; R.mm.unmount = async (id, o) => { n.teardowns++; return un(id, o); };
    const nt = R.mm._notify.bind(R.mm); R.mm._notify = () => { n.notifies++; return nt(); };
    const journal = [], seen = [];
    rc.order = []; rc.answer = 'json'; rc.options = options; kids.length = 0;
    try {
      for (const s of steps) {
        if (s.text) { page.text = s.text; page.how = 'ok'; }
        if (s.how) page.how = s.how;
        if (s.backend) page.backend = s.backend;
        // r9302: the kernel mount DROPS (the daemon gone with it) — the row's words are still the last verdict's; the path's block (65 s
        // on the real clock) stands passed, as at the sweep after the next
        if (s.drop) { R.st.mounted = false; R.mm._blockedPaths?.clear(); }
        if (s.heal) { R.st.hung = false; const f = late; late = null; if (f) f(); }   // the provider answers: the held listing ends
        if (s.at) R.at(s.at);
        const cw = console.warn; console.warn = (...a) => journal.push(a.join(' '));
        try { await R.sweep(); } finally { console.warn = cw; }
        const row = R.mm.list().find((x) => x.id === 'od'), lv = R.mm._liveness.get('od') || {};
        seen.push({ verdict: lv.verdict, strikes: lv.strikes, code: (row && row.errorCode) || null, error: (row && row.error) || '', blocked: !!R.mm.pathBlocked(R.mm.pathOf(R.rec())), parked: !!R.rec().parked });
      }
    } finally { srv.close(); rc.answer = 'none'; rc.ls = null; rc.options = null; }
    return { R, seen, n, journal, said: journal.filter((l) => / limited: /.test(l)), asked: page.asked, order: rc.order.slice(), parks: R.st.parks.length, lists: kids.filter((k) => k.cmd === 'ls' && k.args[0] !== '-d').length };
  });
  const V = (S) => S.seen.map((x) => x.verdict).join(' · ');
  const FOUR = [{ text: BOTH }, { at: 1 }, { at: 1 }, { at: 1 }];
  // a copy of the manager over a copy of the verdict table (its ONE rule edited), for the table's REDs
  const withTable = (livText, tag) => copyMM(anchored(MOUNTS_SRC, "const LIVENESS = require('./mount-liveness.js');", `const LIVENESS = require(${JSON.stringify(MC.write('src/mount-liveness.js', livText, tag))});`, 'the table the manager reads'), tag);
  const LIVSRC = read('src/mount-liveness.js');

  // (L1) THE THROTTLE: four sweeps, the listing hung throughout, both frames in the profile
  const L1 = await scene(MM, 'lim', FOUR);
  ok(L1.seen.every((x) => x.verdict === 'limited' && !x.parked && x.blocked && x.code === 'liveness_limited' && x.strikes === 0) && L1.n.teardowns === 0 && L1.parks === 0,
    `(L1) limited by the provider: ${V(L1)} — no strike counted, no teardown, no park, the path blocked as for slow (no reader of the hub waits inside the queue)`);
  ok(L1.said.length === 1 && L1.n.notifies === 1 && /slowing down or refusing its requests/.test(L1.seen[3].error) && /many folders listed in a short time/.test(L1.seen[3].error) && !/comes back by itself/.test(L1.seen[3].error),   // stale-pins: kept — a deliberate absence check (r7823 (a): no promise of recovery)
    `(L1) said ONCE an episode: the journal ${L1.said.length} line («${(L1.said[0] || '').slice(0, 120)}»), the row's words set once (${L1.n.notifies} change) and kept while it lasts: «${L1.seen[3].error.slice(0, 90)}…»`);
  const CUT = copyMM(anchored(MOUNTS_SRC, 'pacer = stacks.ok ? LIVENESS.pacerWitness(stacks.out) : null;', 'pacer = null;', 'the profile read for the pacer'), 'lim-cut');
  const R1 = await scene(CUT, 'lim-cut', FOUR);
  ok(R1.seen[1].verdict === 'wedged' && R1.seen[1].parked && R1.n.teardowns === 1, `RED (the frames' test cut, in a copy): ${V(R1)} — strike two tore down a LIVE daemon (${R1.n.teardowns} teardown) and parked it`);

  // (L2) TWO FRAMES, NOT ONE (r7276 (2)): a waiter alone (a connection turn behind calls hung on a dead network), a sleeper alone
  const AW = await scene(MM, 'lim-w', [{ text: ALONE_W }, { at: 1 }]), AS = await scene(MM, 'lim-s', [{ text: ALONE_S }, { at: 1 }]);
  ok(V(AW) === 'slow · wedged' && V(AS) === 'slow · wedged' && AW.n.lsf === 2 && AS.n.lsf === 2,
    `(L2) one frame alone is NOT limited — today's verdicts: the waiter alone ${V(AW)}, the sleeper alone ${V(AS)} (the backend asked each sweep)`);
  const RW = await scene(withTable(anchored(LIVSRC, 'p.waiter === true && p.sleeper === true', 'p.waiter === true', 'both frames'), 'lim-rw'), 'lim-rw', [{ text: ALONE_W }, { at: 1 }]);
  const RS = await scene(withTable(anchored(LIVSRC, 'p.waiter === true && p.sleeper === true', 'p.sleeper === true', 'both frames'), 'lim-rs'), 'lim-rs', [{ text: ALONE_S }, { at: 1 }]);
  ok(V(RW) === 'limited · limited' && V(RS) === 'limited · limited', `REDs (one frame taken for both, in a copy of the table): the waiter alone ${V(RW)}; the sleeper alone ${V(RS)} — untrue words`);

  // (L3) THE BOUND: thirty handed minutes of one episode; past it the strikes count again and the ladder takes over
  const HALF = [{ text: BOTH }, { at: 10 }, { at: 10 }, { at: 10 }, { at: 10 }];
  const L3 = await scene(MM, 'lim-bound', HALF);
  ok(V(L3) === 'limited · limited · limited · slow · wedged' && L3.seen[4].parked && L3.n.lsf === 2 && LIVENESS.LIMITED.boundMs === 30 * MIN,
    `(L3) the bound (${LIVENESS.LIMITED.boundMs / MIN} min, in ONE place): ${V(L3)} — past it the backend is asked again (${L3.n.lsf}), the strikes count, the park`);
  const RB = await scene(withTable(anchored(LIVSRC, 'boundMs: 30 * 60e3,', 'boundMs: Infinity,', 'the bound'), 'lim-rb'), 'lim-rb', HALF);
  ok(V(RB) === 'limited · limited · limited · limited · limited' && !RB.seen[4].parked, `RED (no bound, in a copy of the table): ${V(RB)} — limited for ever`);

  // (L4) THE SWEEP's COST while limited: no fresh backend process, no new listing child — the held one stays the witness
  ok(L1.n.lsf === 0 && L1.lists === 1 && L1.asked === 4, `(L4) while limited: ${L1.n.lsf} backend checks, ${L1.lists} listing child (the held one), the profile asked ${L1.asked} times (the socket: no provider request)`);
  const RC = await scene(copyMM(anchored(MOUNTS_SRC, 'if (!LIVENESS.limitedNow(this._liveness?.get(m.id)?.state, { list, pacer, now: this._nowMs() })) {', 'if (true) {', 'the back-off'), 'lim-rc'), 'lim-rc', FOUR);
  ok(RC.n.lsf === 4 && V(RC).startsWith('limited'), `RED (the back-off cut, in a copy): the backend asked ${RC.n.lsf} times in ${RC.seen.length} limited sweeps — against the very limit`);

  // (L5) THE EPISODE's END: strike one (an unreadable profile: DEBUG), then limited (the chain HELD at 1), then the held listing answers
  const L5 = await scene(MM, 'lim-end', [{ text: 'not a profile' }, { text: BOTH, at: 1 }, { at: 1 }, { heal: true, at: 1 }]);
  const dbg = L5.order.indexOf('options/set {"main":{"LogLevel":"DEBUG"}}'), notice = L5.order.indexOf('options/set {"main":{"LogLevel":"NOTICE"}}');
  ok(V(L5) === 'slow · limited · limited · alive' && L5.seen[1].strikes === 1 && L5.seen[2].strikes === 1 && dbg >= 0 && notice > dbg && L5.seen[3].code === null && !L5.seen[3].blocked && L5.said.length === 1,
    `(L5) ${V(L5)}: the chain held at 1 while limited (never advanced, never reset); at the first alive the words cleared, the path unblocked, DEBUG set back to NOTICE (${L5.order.filter((x) => x.startsWith('options/set')).map((x) => x.replace(/.*"LogLevel":"(\w+)".*/, '$1')).join(' → ')})`);

  // (L6) UNKNOWN STAYS TODAY's (r7276 (6)): a profile refused, cut off, or no profile at all — never «limited» (not answered in its
  // bound: (ev4)'s silent socket, the strikes and the teardown as today)
  const U = [];   // one scene at a time: they share the stand-in starter
  for (const [t, s] of [['refused', { how: 'refused' }], ['closed', { how: 'closed' }], ['garbage', { text: '<html>no profile</html>' }]]) U.push(await scene(MM, 'lim-u-' + t, [s, { at: 1 }]));
  ok(U.every((S) => V(S) === 'slow · wedged' && S.n.lsf === 2), `(L6) the profile refused / cut off / no profile: ${U.map(V).join(' | ')} — today's verdicts`);

  // «PACED» (主开发 r9275 / r9278): the root's listing hung, the provider ANSWERED the fresh ask (as in both of the owner's episodes on
  // 2.369.430) and calls wait in the daemon's OWN request rate limit — ALIVE: never a strike, said on its row. THE STAND-INS, written from
  // the function names at the pinned v1.69.3 and golang.org/x/time v0.8.0 (never a copy of a real dump): a listing's call and a file
  // read's call, each waiting in the limiter's wait under LimitTPS under the transport's RoundTrip, under the pacer that runs it (its
  // begin-call has RETURNED: «limited»'s frames do not stand); each stack's goroutines by its «<count> @»
  console.log('«paced» (主开发 r9278): a mount waiting in its OWN request rate limit is alive — never a strike, said on its row');
  const TPS = ['golang.org/x/time/rate.(*Limiter).wait', 'golang.org/x/time/rate.(*Limiter).WaitN', 'golang.org/x/time/rate.(*Limiter).Wait', 'github.com/rclone/rclone/fs/accounting.LimitTPS', 'github.com/rclone/rclone/fs/fshttp.(*Transport).RoundTrip'];
  const HTTP = ['net/http.send', 'net/http.(*Client).send', 'net/http.(*Client).do', 'net/http.(*Client).Do', 'github.com/rclone/rclone/lib/rest.(*Client).Call'];
  const LISTING = [...TPS, ...HTTP, 'github.com/rclone/rclone/backend/onedrive.(*Fs).listAll.func1', `${PACER}.call`, `${PACER}.Call`, 'github.com/rclone/rclone/backend/onedrive.(*Fs).listAll'];
  const READING = [...TPS, ...HTTP, 'github.com/rclone/rclone/backend/onedrive.(*Object).open.func1', `${PACER}.call`, `${PACER}.Call`, 'github.com/rclone/rclone/backend/onedrive.(*Object).open'];
  const counted = (...rows) => `goroutine profile: total ${rows.reduce((a, [k]) => a + k, 11)}\n` + rows.map(([k, st]) => `${k} @ 0x43a1e5 0x40b9cd\n${st.map(fr).join('\n')}\n`).join('\n');
  const Q41 = counted([38, LISTING], [3, READING], [2, ON_LOCK]), Q0 = counted([2, ON_LOCK]), SWAP = counted([5, [TPS[0], TPS[1], TPS[2], TPS[4], TPS[3]]]);
  const PQ = (t) => LIVENESS.pacedWitness(t).waiting;
  // r9302 (4): TWO NEAR MISSES — the limit function standing with no wait under it; a rate wait under ANOTHER caller: rclone's bandwidth
  // bucket (fs/accounting token_bucket.go at v1.69.3: «func (tb *tokenBucket) LimitBandwidth(i TokenBucketSlot, n int) {» … «tb.curr[i].WaitN»)
  const NO_WAIT = counted([7, TPS.slice(3).concat(HTTP)]), BANDWIDTH = counted([7, [TPS[0], TPS[1], 'github.com/rclone/rclone/fs/accounting.(*tokenBucket).LimitBandwidth']]);
  ok(PQ(NO_WAIT) === 0 && PQ(BANDWIDTH) === 0 && PQ(counted([7, LISTING], [7, TPS.slice(3).concat(HTTP)], [7, [TPS[0], TPS[1], 'github.com/rclone/rclone/fs/accounting.(*tokenBucket).LimitBandwidth']])) === 7,
    `(P0) the near misses count NONE: LimitTPS standing with no limiter's wait under it (${PQ(NO_WAIT)}); a limiter's wait under the bandwidth bucket (${PQ(BANDWIDTH)}) — beside a true waiter only it is counted`);
  const ANYWAIT = require(MC.write('src/mount-liveness.js', anchored(anchored(LIVSRC, "    'github.com/rclone/rclone/fs/accounting.LimitTPS',\n", '', 'the rate limit\'s frame'),
    "    'github.com/rclone/rclone/fs/fshttp.(*Transport).RoundTrip',\n", '', 'the transport\'s frame'), 'paced-anywait'));
  ok(ANYWAIT.pacedWitness(BANDWIDTH).waiting === 7, `RED (the limiter's wait alone taken for the rate limit, in a copy of the table): the bandwidth bucket's ${ANYWAIT.pacedWitness(BANDWIDTH).waiting} counted as waiting`);
  const NOWAIT = require(MC.write('src/mount-liveness.js', anchored(LIVSRC, "    'golang.org/x/time/rate.(*Limiter).wait',\n", '', 'the limiter\'s wait'), 'paced-nowait'));
  ok(NOWAIT.pacedWitness(NO_WAIT).waiting === 7, `RED (the limiter's wait not asked, in a copy of the table): LimitTPS standing with no wait under it counted — ${NOWAIT.pacedWitness(NO_WAIT).waiting} waiting`);
  ok(PQ(Q41) === 41 && PQ(counted([160, LISTING])) === 160 && PQ(Q0) === 0 && PQ(SWAP) === 0 && PQ(counted([5, TPS.filter((f) => !f.endsWith('.LimitTPS'))])) === 0 && PQ('<html>no profile</html>') === 0
    && PQ(Q41.replace(/\.go:1$/gm, '.go:4242')) === 41 && PW(Q41) === '{"waiter":false,"sleeper":false}',
    `(P0) the calls waiting, by the FUNCTION NAMES in their order and each stack's count: ${PQ(Q41)} (38 listings + 3 reads), 160 — none for a folder's lock alone, the order swapped, LimitTPS missing, a text that is no profile; a line number never read; «limited»'s frames do not stand (${PW(Q41)})`);
  const ORDER = require(MC.write('src/mount-liveness.js', anchored(LIVSRC, '(at = fns.indexOf(f, at + 1)) >= 0', 'fns.includes(f)', 'the frames\' order'), 'paced-order'));
  ok(ORDER.pacedWitness(SWAP).waiting === 5, `RED (the order not read, in a copy of the table): the transport's call ABOVE LimitTPS counted — ${ORDER.pacedWitness(SWAP).waiting} waiting`);

  // (P1) PACED: four sweeps, the listing hung throughout, the provider answering, 41 calls waiting; the daemon's options through its socket
  const OPTS = { main: { TPSLimit: 2, TPSLimitBurst: 20, LogLevel: 'NOTICE' } }, FOURQ = [{ text: Q41 }, { at: 1 }, { at: 1 }, { at: 1 }];
  const P1 = await scene(MM, 'paced', FOURQ, { options: OPTS }), said1 = LIVENESS.wordsFor('paced', 'en', { r: 2, m: 41 });
  ok(P1.seen.every((x) => x.verdict === 'paced' && x.strikes === 0 && !x.parked && x.blocked && x.code === 'liveness_paced') && P1.n.teardowns === 0 && P1.parks === 0 && P1.seen[3].error === said1,
    `(P1) paced: ${V(P1)} — no strike, no teardown, no park, the path blocked as for slow; the row (no card, no notice): «${P1.seen[3].error}»`);
  const gets = (S) => S.order.filter((x) => x === 'options/get').length, plines = P1.journal.filter((l) => / paced: /.test(l));
  ok(gets(P1) === 1 && P1.n.lsf === 4 && plines.length === 1 && / — paced by its own request limit: 41 calls waiting in the daemon's rate limit \(2 a second\)/.test(plines[0]),
    `(P1) the rate read through the daemon's control socket ONCE a daemon (options/get ${gets(P1)}), never typed; the provider asked each sweep (${P1.n.lsf} — the rule needs its answer); ONE journal line an episode: «${(plines[0] || '').slice(0, 170)}»`);
  const RP1 = await scene(withTable(anchored(LIVSRC, '  if (pacedNow(s, w)) {', '  if (false) {', 'the paced rule'), 'paced-judge'), 'paced-judge', FOURQ, { options: OPTS });
  ok(RP1.seen[1].verdict === 'wedged' && RP1.seen[1].parked && RP1.n.teardowns === 1,
    `RED (the candidate's judge — no paced rule, in a copy of the table): ${V(RP1)} — strike two tore down a LIVE daemon (${RP1.n.teardowns} teardown) and parked it`);

  // (P2) CALLS WAITING, NO REPLY to the fresh ask: today's verdicts — a dead network is never called paced
  const SILENT = [{ text: Q41, backend: 'hung' }, { at: 1 }];
  const P2 = await scene(MM, 'paced-silent', SILENT, { options: OPTS });
  ok(V(P2) === 'unreachable · unreachable' && P2.n.lsf === 2 && gets(P2) === 0 && P2.seen.every((x) => !x.parked),
    `(P2) calls waiting but the fresh ask got NO REPLY: today's verdicts — ${V(P2)} (torn down at its ceiling as today; the rate not even asked)`);
  const RP2 = await scene(withTable(anchored(LIVSRC, "w.backend && w.backend.state === 'ok' && ", '', 'the provider\'s answer'), 'paced-silent-red'), 'paced-silent-red', SILENT, { options: OPTS });
  ok(V(RP2) === 'paced · paced', `RED (the provider's answer not asked, in a copy of the table): ${V(RP2)} — a dead network called paced`);

  // (P3) NO CALL WAITING (a folder's lock alone): today's verdicts — the strike, the teardown, the park
  const P3 = await scene(MM, 'paced-none', [{ text: Q0 }, { at: 1 }], { options: OPTS });
  ok(V(P3) === 'slow · wedged' && P3.seen[1].parked && P3.n.teardowns === 1, `(P3) NO call waiting: today's verdicts — ${V(P3)}, torn down and parked`);
  const RP3 = await scene(withTable(anchored(LIVSRC, 'if (count > 0 && PACED.frames.every((f) => (at = fns.indexOf(f, at + 1)) >= 0)) waiting += count;', 'waiting += count;', 'the frames'), 'paced-none-red'), 'paced-none-red', [{ text: Q0 }, { at: 1 }], { options: OPTS });
  ok(V(RP3) === 'paced · paced', `RED (any goroutine counted as a call waiting, in a copy of the table): ${V(RP3)} — a wedge called paced`);

  // (P4) THE BOUND (主开发 r9278 (2)): «limited»'s, on its clock — past it the strikes count again and the ladder takes over
  const TENQ = [{ text: Q41 }, { at: 10 }, { at: 10 }, { at: 10 }, { at: 10 }];
  const P4 = await scene(MM, 'paced-bound', TENQ, { options: OPTS });
  ok(V(P4) === 'paced · paced · paced · slow · wedged' && P4.seen[4].parked && P4.n.teardowns === 1,
    `(P4) the bound (${LIVENESS.LIMITED.boundMs / MIN} min of one episode, ONE place for both): ${V(P4)} — past it the strikes count again, the teardown, the park's ladder`);
  const RP4 = await scene(withTable(anchored(LIVSRC, 'boundMs: 30 * 60e3,', 'boundMs: Infinity,', 'the bound'), 'paced-bound-red'), 'paced-bound-red', TENQ, { options: OPTS });
  ok(V(RP4) === 'paced · paced · paced · paced · paced' && !RP4.seen[4].parked, `RED (no bound, in a copy of the table): ${V(RP4)} — a true wedge with calls waiting kept for ever`);

  // (P5) THE RATE NOT READ (the socket's answer holds no main block): the words without it — never a typed rate; asked again next sweep
  const P5 = await scene(MM, 'paced-norate', [{ text: Q41 }, { at: 1 }]);
  ok(V(P5) === 'paced · paced' && P5.seen[1].code === 'liveness_pacedQueue' && P5.seen[1].error === LIVENESS.wordsFor('pacedQueue', 'en', { m: 41 }) && gets(P5) === 2,
    `(P5) the rate not read: «${P5.seen[1].error}» — asked again at the next sweep (${gets(P5)} asks in ${P5.seen.length} sweeps)`);

  // (P6) 主开发 r9302 (1): 401 CALLS WAITING IS NO REFUSED SIGN-IN — the row's words are a liveness verdict's own (its code), never read
  // for 401 / 403, on both roads that read them: the sweep's reconnect after the kernel mount dropped, and a parked try's stop
  const Q401 = counted([398, LISTING], [3, READING]);
  const REFUSE = (tag) => copyMM(anchored(anchored(MOUNTS_SRC, "    const pointOwn = !!coded && coded.words === words && /^(?:mp_|liveness_)/.test(String(coded.code || ''));", "    const pointOwn = !!coded && coded.words === words && /^mp_/.test(String(coded.code || ''));", 'the try\'s exemption'),   // stale-pins: kept — the RED puts the release's line back (the mp_ codes alone)
    "    const mpOwn = !!said && said.words === err && /^(?:mp_|liveness_)/.test(String(said.code || ''));", "    const mpOwn = !!said && said.words === err && /^mp_/.test(String(said.code || ''));", 'the reconnect\'s exemption'), tag);   // stale-pins: kept — the RED puts the release's line back (the mp_ codes alone)
  const ROAD_A = [{ text: Q401 }, { drop: true, at: 2 }];
  const A = await scene(MM, 'paced-401', ROAD_A, { options: OPTS }), RA = await scene(REFUSE('paced-401-red'), 'paced-401-red', ROAD_A, { options: OPTS });
  ok(/with 401 waiting their turn/.test(A.seen[0].error) && A.seen[0].code === 'liveness_paced' && A.R.st.mounts === 1 && RA.R.st.mounts === 0,
    `(P6) the sweep's reconnect: paced «…with 401 waiting…», then the kernel mount dropped — reconnected by itself (${A.R.st.mounts} mount); RED (the exemption taken out, a copy): read as a refused sign-in, never reconnected (${RA.R.st.mounts})`);
  const ROAD_B = [{ text: Q0 }, { at: 1 }, { text: Q401, at: 2.05 }, { drop: true, at: 1 }];
  const B = await scene(MM, 'paced-401-try', ROAD_B, { options: OPTS }), RB2 = await scene(REFUSE('paced-401-try-red'), 'paced-401-try-red', ROAD_B, { options: OPTS });
  const pk = (S) => S.R.rec().parked || {};
  ok(V(B).startsWith('slow · wedged · paced') && /with 401 waiting/.test(B.seen[2].error) && !pk(B).stopped && pk(B).n === 2 && pk(RB2).stopped === 'refused',
    `(P6) a parked try paced «…with 401 waiting…», then dropped: the try counted (n ${pk(B).n}), the ladder goes on; RED (the exemption taken out, a copy): the tries stopped as «${pk(RB2).stopped}» — never again by itself`);

  // (P7) 主开发 r9302 (2): A NEW DAEMON IS A NEW EPISODE — a strike before, paced 24 minutes, the kernel mount drops and the sweep's
  // reconnect starts a new daemon whose queue the walk refills: judged on ITS clock and an empty chain, never the old daemon's
  ok(/async _mountInner\(id, opts = \{\}\) \{[\s\S]{0,600}?this\._bumpGen\(id\);   \/\/ B-e783: a connect that really starts/.test(MOUNTS_SRC) && /if \(!\(opts && opts\.internal\)\) \{ this\._bumpGen\(id\);/.test(MOUNTS_SRC),
    '(P7) the generation moves where a daemon starts (the real _mountInner, a connect that really starts) and at the person\'s Unmount — the scene\'s connect moves it the same way');
  const NEWD = [{ text: Q0 }, { text: Q41, at: 1 }, { at: 10 }, { at: 10 }, { at: 4 }, { drop: true, at: 1 }, { at: 5 }];
  const N = await scene(MM, 'paced-new', NEWD, { options: OPTS, bump: true });
  const RN = await scene(copyMM(anchored(MOUNTS_SRC, '    if (lv) this._liveness.set(id, { ...lv, state: undefined });\n', '', 'a new daemon a new episode'), 'paced-new-red'), 'paced-new-red', NEWD, { options: OPTS, bump: true });
  ok(V(N) === 'slow · paced · paced · paced · paced · paced · paced' && N.seen[5].strikes === 0 && !N.seen[6].parked && N.parks === 0
    && RN.seen[6].verdict === 'wedged' && RN.seen[6].parked,
    `(P7) the new daemon on its own clock and an empty chain: ${V(N)} (strikes ${N.seen[5].strikes} after the reconnect); RED (the state carried, a copy): ${V(RN)} — the old clock passed its bound 5 min into the new daemon and the old held strike made that sweep a teardown and a park`);
}

// B-edbe's start doors, its round's MUST (主开发 r8170 (1)): THE STORAGE's BACK SIGNAL AT EVERY TURN FROM NOT LIVE TO LIVE, whoever caused it —
// driven through the storage's OWN turns (the jobs' hook is never called by hand here): its first answer; parked, then a PERSON's Reconnect;
// its program dead (not parked), then the reconnect BY ITSELF — each turn back signals once at least (src/jobs.js storageBack judges the
// waiting runs, idempotent). RED (the release's two sites, in a copy): only the first answer in a hub's life — a Reconnect and a
// reconnect signal nothing, so a run that waited «until it is back» waits for ever
{
  console.log('B-edbe start doors (r8170 (1)): the storage\'s back at EVERY turn to live, whoever caused it');
  const turns = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), seen = []; R.mm.onBack = (m, how) => seen.push(how);
    R.st.hung = false; await R.sweep();                                          // its first answer in this hub's life
    const first = seen.length;
    R.st.hung = true; R.at(1); await R.sweep(); R.at(1); await R.sweep();        // the listing hung twice: wedged ⇒ parked
    const parked = !!R.rec().parked;
    R.st.hung = false; const n1 = seen.length; await R.mm.mount('od', { via: 'person' });   // a PERSON's Reconnect
    const reconnect = seen.length - n1;
    await R.mm._livenessApply(R.rec(), R.mm.pathOf(R.rec()), { daemonAlive: false, now: R.clock.t });   // its program died (not parked)
    const n2 = seen.length; await R.mm.mount('od', { via: 'auto' });            // the reconnect BY ITSELF
    const auto = seen.length - n2;
    return { first, parked, reconnect, auto, seen };
  });
  const g = await turns(MM, 'back-turns');
  const NOBACK = copyMM(anchored(anchored(MOUNTS_SRC, "    if (!accErr && m.desired === 'mounted' && !m.parked && this.isMounted(m)) {", '    if (false) {', 'no back at a mount'),
    "if ((first || (was && was !== 'alive') || this._wentDown?.has(m.id)) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');", "if (first && m.desired === 'mounted' && !m.parked) { try { this.onBack?.(m, 'answered'); } catch { } }", 'the first answer only'), 'noback');   // stale-pins: kept (the red rebuilds the release's line)
  const r = await turns(NOBACK, 'back-turns-red');
  ok(g.first === 1 && g.parked && g.reconnect >= 1 && g.auto >= 1 && r.first === 1 && r.parked && r.reconnect === 0 && r.auto === 0,
    `r8170 (1): its first answer signals (${g.first}); parked, a person's Reconnect signals (${g.reconnect}); its program dead, the reconnect by itself signals (${g.auto}) — RED (the release's two sites, a copy): ${r.reconnect} / ${r.auto}`, { g, r });
}

// its read (MUST, 主开发 r8170 (1)): A TURN TO LIVE WITH NO «not alive» VERDICT BETWEEN — a row with its OWN mount (CephFS: its connect never
// passes _afterMounted) whose kernel mount went away and came back by the sweep's OWN reconnect (the REAL connect road; only the kernel
// mount's start is a stand-in) signals ONCE: the turn is marked where it began, signalled where it ended; the next alive verdict signals
// nothing more. RED (the first cure's rule, a copy): nothing — a run that waited «until it is back» would wait for ever
{
  console.log('B-edbe start doors (r8170 (1), its read): a turn with no «not alive» verdict between — a row with its own mount');
  const own = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), seen = []; R.mm.onBack = (m, how) => seen.push(how);
    R.rec().type = 'cephfs'; R.mm._mountInner = M.prototype._mountInner;          // the REAL connect road (rowFor → the CephFS row's own mount)
    R.mm._mountCephfs = async () => { R.st.mounted = true; return true; };         // the kernel mount's start: a stand-in (no sudo here)
    R.st.hung = false; await R.sweep();                                           // its first answer
    const first = seen.length;
    R.st.mounted = false; R.at(1); await R.sweep();                               // the kernel mount gone: the sweep's own reconnect
    const remount = seen.length - first, back = R.st.mounted;
    R.at(1); await R.sweep();                                                     // alive — the turn already signalled
    const after = seen.length - first - remount;
    return { first, remount, after, back, seen };
  });
  const g = await own(MM, 'own-turn');
  const NOMARK = copyMM(anchored(anchored(MOUNTS_SRC,
    "    if (prow.mount) { const r = await prow.mount(id, this); if (m.desired === 'mounted' && !m.parked && this.isMounted(m)) this._backSignal(m, 'mounted'); return r; }", '    if (prow.mount) return prow.mount(id, this);', 'no back at an own mount'),   // stale-pins: kept (the release's line, in the red)
    "if ((first || (was && was !== 'alive') || this._wentDown?.has(m.id)) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');", "if ((first || (was && was !== 'alive')) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');", 'no mark'), 'nomark');   // stale-pins: kept (the red rebuilds the first cure's lines)
  const r = await own(NOMARK, 'own-turn-red');
  ok(g.first === 1 && g.back && g.remount === 1 && g.after === 0 && r.first === 1 && r.back && r.remount + r.after === 0,
    `r8170 (1), its read: a row with its own mount, gone and back by the sweep's reconnect with no «not alive» verdict between — signals once (${g.remount}), the next alive verdict nothing more (${g.after}) — RED (the first cure's rule, a copy): ${r.remount + r.after}`, { g, r });
}

// its second read: the MARK's own two sites — a remount whose first check got NO ANSWER (no signal there) leaves the turn to the sweep's
// mark: the next alive verdict (its previous verdict «alive», never a «not alive» between) signals once, the one after nothing. RED (the
// first cure's rule, a copy): nothing — the run waits for ever
{
  console.log('B-edbe start doors (r8170 (1), its second read): a remount whose first check got no answer — the sweep\'s mark ends the turn');
  const unk = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), seen = []; R.mm.onBack = (m, how) => seen.push(how);
    const probe0 = R.mm._probeMountpoint; let unknownOnce = false;
    R.mm._probeMountpoint = async (mp, ms, verb) => (verb !== 'attr' && unknownOnce ? (unknownOnce = false, { health: 'unknown', ms }) : probe0(mp, ms, verb));
    R.st.hung = false; await R.sweep();                                           // its first answer
    const first = seen.length;
    R.st.mounted = false; unknownOnce = true; R.at(1); await R.sweep();           // the program gone: the sweep's reconnect, its first check unanswered
    const remount = seen.length - first, back = R.st.mounted, mounts = R.st.mounts;
    R.at(1); await R.sweep();                                                     // the next sweep: alive — the turn's end
    const next = seen.length - first - remount;
    R.at(1); await R.sweep();                                                     // and the one after: nothing more
    const after = seen.length - first - remount - next;
    return { first, remount, next, after, back, mounts, seen };
  });
  const g = await unk(MM, 'unknown-turn');
  const NOTERM = copyMM(anchored(MOUNTS_SRC, "if ((first || (was && was !== 'alive') || this._wentDown?.has(m.id)) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');",
    "if ((first || (was && was !== 'alive')) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');", 'no mark term'), 'noterm');   // stale-pins: kept (the red rebuilds the first cure's line)
  const r = await unk(NOTERM, 'unknown-turn-red');
  ok(g.first === 1 && g.back && g.mounts === 1 && g.remount === 0 && g.next === 1 && g.after === 0 && r.first === 1 && r.back && r.remount === 0 && r.next === 0,
    `r8170 (1), its second read: a remount whose first check got no answer signals nothing (${g.remount}); the sweep's next alive verdict ends the turn — once (${g.next}), then nothing (${g.after}) — RED (the first cure's rule, a copy): ${r.next}`, { g, r });
}

report();
