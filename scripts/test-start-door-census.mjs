#!/usr/bin/env node
// test-start-door-census — 主开发 r7317: EVERY DOOR THAT STARTS A PROCESS IN A PERSON's FOLDER ASKS THE ONE VERDICT (B-edbe's required
// follow, lane bl-scratch). FAST, in-process, no fs of a person's, no spawn of a job (the start is stopped at the budget's look by a
// stand-in), one child only: cwd-wait's own folder probe (`test -d`, bounded).
//   ① THE CENSUS: every line of the tracked product (server.js, src, data/bin) that STARTS a process handing it a folder (a spawn /
//      execFile / fork / exec / the starter's run / startApp … with `cwd:` on the line) is a ROW of its file, with its count — «asks»
//      (the door is pinned in ②), «asked upstream» (its caller's door asks), or «exempt: why» (the hub's own folders, a wrapper inside a
//      live session, another machine's own); a new line with no row is RED, a row that no longer finds its count is RED.
//      The two roads whose folder travels another way (a conversation's and a shell's: src/ws-create.js; a job's run: its spec file) are
//      pinned in ② by their asks.
//   ② THE FOUR DOORS, pinned (r7317 (1)/(2): one site each, no more): the conversation's and the shell's (src/ws-create.js), a job's run
//      (src/jobs.js), a vault run (src/server/vault-run-door.js), a desktop app this machine launches (src/server/desktop-app-keeper.js →
//      src/desktop-serve.js); the storage's ONE back signal (src/server/mounts-plugins-wiring.js). REDs: a planted fifth start with a
//      folder and no row; a pin cut.
//   ③ THE ONE VERDICT (src/server/cwd-wait.js, a stand-in mounts registration): askNow / ask / doorWords — a storage down on the path
//      refuses at a job's start whether its folder stands or not; a folder elsewhere goes; the conversation's words are the release's.
//   ④ A JOB's RUN (the real JobManager): a timer's fire SKIPPED and SAID on its own row (no For-you item, no run, the next fire judged
//      afresh); a person's press refused at once with the door's sentence; a restart WAITS (said once) and starts at the storage's back;
//      each with its RED in a copy (the gate cut: the start goes on in the bare folder).
// Run: node scripts/test-start-door-census.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();

// ── ① THE CENSUS ──
console.log('① the census: every start that hands a process a folder is a row');
const START = /\b(?:spawn|execFile|fork|exec|spawnSync|execFileSync|execSync|spawnDetached|startApp|spawnImpl|run)\s*\(/;
const startsIn = (text) => String(text).split('\n').filter((l) => /\bcwd\s*:/.test(l) && START.test(l)).length;
const SELF = "the hub's own folder";
const ROWS = [
  ['data/bin/acp-wrapper.js', 1, 'exempt', 'a wrapper restarting its own child INSIDE a live session (its conversation asked the door at its start; r7317 (3): a running process is never touched)'],
  ['data/bin/agy-wrapper.js', 1, 'exempt', 'the same: a wrapper\'s own child inside a live session'],
  ['data/bin/vibespace-browser', 1, 'exempt', 'the agent browser\'s daemon in its own run folder (the hub\'s, never a person\'s)'],
  ['data/bin/vibespace-remote-keeper', 1, 'exempt', 'the keeper\'s own process on its own machine (r7317 (4): a paired machine\'s own storage stays outside)'],
  ['src/codex-reset-helper.js', 1, 'exempt', SELF],
  ['src/desktop-display.js', 2, 'asked upstream', 'the app\'s start and its display: its launch asked the door (src/desktop-serve.js, the keeper\'s gate — ②)'],
  ['src/desktop-serve.js', 1, 'asks', 'the app\'s start: asked at its launch through the keeper\'s gate (②)'],
  ['src/opencode-serve.js', 1, 'exempt', SELF],
  ['src/routes/files.js', 3, 'exempt', 'the Files window\'s archive tools: bounded, on a path the files routes\' own guard (src/mount-door.js) judged first — no start a person keeps running'],
  ['src/routes/vault.js', 1, 'asked upstream', 'the vault run: its door asks (src/server/vault-run-door.js run — ②)'],
  ['src/server/browser-attach-launch.js', 1, 'exempt', 'a browser profile\'s own folder under the data folder'],
  ['src/server/browser-cli-install.js', 1, 'exempt', 'the hub\'s own install prefix'],
  ['src/server/browser-installs.js', 1, 'exempt', 'the hub\'s own install folder'],
  ['src/server/child-starter-proc.js', 1, 'exempt', 'the ONE starter: the door is its caller\'s (a conversation\'s at src/ws-create.js — ②; its other callers run in the hub\'s own folders)'],
  ['src/server/child-starter.js', 1, 'exempt', 'the same: the starter\'s own spawn'],
  ['src/server/claude-signin.js', 1, 'exempt', SELF],
  ['src/server/git-identity.js', 1, 'exempt', 'the root folder (a read of git\'s own config)'],
  ['src/server/oat-mint.js', 1, 'exempt', SELF],
  ['src/server/plugin-loader.js', 1, 'exempt', 'a plugin\'s own folder under the data folder'],
  ['src/server/provider-test.js', 1, 'exempt', 'its own mkdtemp run folder'],
  ['src/server/vault-run-door.js', 1, 'asks', 'the vault run: asked before its spawn (②)'],
  ['src/usage-routes.js', 1, 'exempt', 'the usage probe\'s own folder'],
];
const tracked = () => String(spawnSync('git', ['ls-files', '-z', 'server.js', 'src', 'data/bin'], { cwd: ROOT, encoding: 'utf8' }).stdout || '').split('\0').filter((f) => f && (/\.js$/.test(f) || f.startsWith('data/bin/')));
const census = (patch = {}) => {
  const by = new Map();
  for (const f of [...new Set([...tracked(), ...Object.keys(patch)])]) {
    let text = patch[f]; if (text === undefined) { try { text = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; } }
    const n = startsIn(text); if (n) by.set(f, n);
  }
  const rows = new Map(ROWS.map((r) => [r[0], r]));
  return { by, unrowed: [...by].filter(([f]) => !rows.has(f)).map(([f, n]) => `${f} ×${n}`), moved: [...rows].filter(([f, r]) => (by.get(f) || 0) !== r[1]).map(([f, r]) => `${f} ${r[1]} → ${by.get(f) || 0}`) };
};
const C1 = census();
ok(C1.by.size >= 15 && ROWS.every((r) => ['asks', 'asked upstream', 'exempt'].includes(r[2]) && String(r[3]).length > 8), `① the census is non-vacuous (${C1.by.size} files, ${[...C1.by.values()].reduce((a, b) => a + b, 0)} starts with a folder) and every row names its verdict and its why`);
ok(!C1.unrowed.length && !C1.moved.length, `① every start that hands a folder is a row with its count${C1.unrowed.length ? ' — NEW: ' + C1.unrowed.join(', ') : ''}${C1.moved.length ? ' — MOVED: ' + C1.moved.join(', ') : ''}`, C1);
const planted = census({ 'src/server/new-door.js': "'use strict';\nconst { spawn } = require('child_process');\nmodule.exports = (cwd) => spawn('sh', ['-c', 'make'], { cwd: cwd, stdio: 'ignore' });\n" });
ok(planted.unrowed.join() === 'src/server/new-door.js ×1', '① RED: a planted FIFTH start with a person\'s folder and no row is named by its file', planted.unrowed);

// ── ② THE DOORS, pinned ──
console.log('② the four doors and the storage\'s back, pinned (one site each)');
const PINS = [
  ['src/ws-create.js', '} else {   // 主开发 r7317 (6): a SHELL asks the start door too', 'the conversation\'s preflight opened to the shell'],
  ['src/ws-create.js', 'let w = CW.verdict(cwd, { missing });', 'a conversation and a shell ask the one verdict'],
  ['src/ws-create.js', 'const dirMissing = () => require(\'./server/cwd-wait.js\').missingAt(cwd);', 'the one folder probe'],
  ['src/jobs.js', 'if (this._storageGate(job, trigger, fire) === false) return;', 'a job\'s run asks at its ONE spawn, before the budget'],
  ['src/jobs.js', 'w = CW.askNow(String(cwd));', 'the run\'s gate asks the one verdict'],
  ['src/server/vault-run-door.js', 'w = await CW.ask(String(cwd)); if (w) { note(\'storage_blocked\');', 'a vault run asks before its spawn'],
  ['src/server/desktop-app-keeper.js', 'o.cwdGate = async (cwd) => { const CW = require(\'./cwd-wait.js\'), w = await CW.ask(String(cwd));', 'this machine\'s launch hands the one verdict'],
  ['src/desktop-serve.js', 'if (cwd && opts && typeof opts.cwdGate === \'function\') { const no = await opts.cwdGate(cwd); if (no) throw namedError(\'storage_blocked\', no); }', 'the shared launch asks the gate it is handed'],
  ['src/server/mounts-plugins-wiring.js', "mounts.onBack = (m, how) => storageBackToJobs.tell(", 'the storage\'s ONE back signal re-judges the waiting runs'],
  ['src/mounts.js', "if (why === 'back') { try { this.onBack?.(m, 'back'); } catch { } }", 'a parked storage back by itself is the back signal'],
  ['src/mounts.js', "if (first && m.desired === 'mounted' && !m.parked) { try { this.onBack?.(m, 'answered'); } catch { } }", 'a mounted storage\'s first answer is the back signal'],
  // the box's read of the pictures suite at a5d700780: a press refused for its storage reached the page WITHOUT the storage (the act route
  // named only error / code / stopped / budget / version), so the page fell to the hub's English sentence with no door
  ['src/server/jobs-wiring.js', '...(r.storage ? { storage: r.storage } : {}),', 'a press refused for its storage carries that storage through the act route'],
  ['src/lib/jobs-panel.js', "if (r?.error && r.code === 'storage_down' && r.storage) {", 'the page words that refusal by its code and its storage, with the storage\'s door'],
];
const pinned = (patch = {}) => PINS.map(([f, needle, why]) => { const t = patch[f] !== undefined ? patch[f] : fs.readFileSync(path.join(ROOT, f), 'utf8'); return { f, why, n: t.split(needle).length - 1 }; });
const P1 = pinned();
ok(P1.every((p) => p.n === 1), `② every door asks, ONE site each: ${P1.map((p) => `${p.f} ${p.n}`).join(' · ')}`, P1.filter((p) => p.n !== 1));
const JOBS_SRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const cut = pinned({ 'src/jobs.js': anchored(JOBS_SRC, '    if (this._storageGate(job, trigger, fire) === false) return;\n', '', 'the run\'s gate') });
ok(cut.some((p) => p.f === 'src/jobs.js' && p.n === 0), '② RED: the job\'s gate cut (a copy) is named by its pin', cut.filter((p) => p.n !== 1));
const WIRING_SRC = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf8');
const dropped = pinned({ 'src/server/jobs-wiring.js': anchored(WIRING_SRC, '...(r.storage ? { storage: r.storage } : {}), ', '', 'the route\'s storage') });
ok(dropped.some((p) => p.f === 'src/server/jobs-wiring.js' && p.n === 0), '② RED: the act route dropping the refusal\'s storage (the release\'s answer, in a copy) is named by its pin', dropped.filter((p) => p.n !== 1));

// ── ③ THE ONE VERDICT ──
console.log('③ the one verdict: askNow / ask / doorWords');
const CW = require(path.join(ROOT, 'src/server/cwd-wait.js'));
const ST = '/vs-start-door/OneDrive';
const under = (p) => p === ST || String(p).startsWith(ST + '/');
const stand = { down: true, parked: null };
CW.register({ mounts: {
  shadowedBy: (p) => (stand.down && under(p) ? { id: 'od', name: 'OneDrive', desired: 'mounted' } : null),
  waitFacts: () => ({}), pathOf: () => ST, parkedAt: (p) => (stand.parked && under(p) ? stand.parked : null) },
  vault: { facts: () => ({ state: 'unlocked', unlockedSince: 0 }) } });
const RUNCWD = path.join(ST, 'proj');
const v1 = CW.askNow(RUNCWD), v2 = CW.askNow('/tmp');
ok(v1 && v1.why === 'mount_down' && v1.name === 'OneDrive' && v2 === null, `③ askNow: a storage down on the path refuses a job's start (whether its folder stands or not: no probe on its road) — «${v1 && v1.why}»; a folder elsewhere goes`, { v1, v2 });
const v3 = await CW.ask(RUNCWD);
ok(v3 && v3.why === 'mount_down', `③ ask: the folder probe (a child, bounded) and the verdict — «${v3 && v3.why}»`, v3);
stand.parked = { id: 'od', name: 'OneDrive', mp: ST, nextAt: Date.now() + 30 * 60e3, trying: false, stopped: null };
const vp = CW.askNow(RUNCWD); stand.parked = null;
const w1 = CW.doorWords(v1, RUNCWD, 'the job was not started'), w0 = CW.downWords(RUNCWD, v1), wp = CW.doorWords(vp, RUNCWD, 'this fire was skipped');
ok(/the folder \S+ is on OneDrive, which is not mounted right now — the job was not started and nothing was made there/.test(w1)
  && w0 === `the folder ${RUNCWD} is on OneDrive, which is not mounted right now — nothing was started and nothing was made there (an empty folder would hide the mount); resume once it is back`
  && vp && vp.parked && /\(this fire was skipped\)$/.test(wp),
  `③ ONE sentence a door, its own tail: «${w1}»; the conversation's words are the release's; a parked storage says the door's own sentence — «${wp}»`);

// ── ④ A JOB's RUN ──
console.log('④ a job\'s run: a timer\'s fire skipped and said, a press refused, a restart waits for the storage\'s back');
const MC = mutantCopies('start-door-census', ROOT);
const NOGATE = MC.write('src/jobs.js', anchored(JOBS_SRC, '    if (this._storageGate(job, trigger, fire) === false) return;\n', '', 'the run\'s gate'), 'nogate');
const world = (modPath, tag) => {
  const d = scratch('start-door-' + tag); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  const { JobManager } = require(modPath);
  const notes = [], reached = [];
  const jm = new JobManager({ dataDir: d, broadcast: () => { }, notifyUser: (...a) => { notes.push(a); return { ok: true }; }, log() { }, archivePolicy: () => ({ doneAfterHours: 0, failedAfterDays: 7 }) });
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  // THE START STOPPED at the budget's look (the first thing after the door): reaching it IS «the run started» — no wrapper is spawned
  jm._budgetVerdict = (job) => { reached.push(job.id); throw Object.assign(new Error('the stand-in: the start reached the budget'), { code: 'test-reached' }); };
  return { jm, notes, reached, d };
};
const TASK = (cwd) => ({ type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'true'], cwd } } });
const cronIn = (jm, cwd) => { const id = 'jb-sdcron01'; jm.jobs.set(id, { id, kind: 'cron', name: 'nightly', state: 'up', owner: {}, access: { conversations: [] }, action: TASK(cwd), schedule: { every: 3600e3 }, desiredUp: true, runs: [], createdAt: Date.now() - 1000, nextFireAt: Date.now() }); return jm.jobs.get(id); };
const taskIn = (jm, cwd, id = 'jb-sdtask01') => { jm.jobs.set(id, { id, kind: 'task', name: 'build', state: 'down', owner: {}, access: { conversations: [] }, cmd: { argv: ['sh', '-c', 'true'], cwd }, runs: [], createdAt: Date.now() - 1000 }); return jm.jobs.get(id); };
const eventsOf = (jm, id) => jm.events.filter((e) => e.jobId === id).map((e) => e.what);
{
  // (b) a timer's fire on a storage that is down: SKIPPED and SAID on its own row; no run; no For-you item; the next fire judged afresh
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'fire'), cron = cronIn(L.jm, RUNCWD);
  let threw = null; try { L.jm._fireCron(cron, 'cron'); } catch (e) { threw = e; }
  const said = eventsOf(L.jm, cron.id);
  const R = world(NOGATE, 'fire-red'), rcron = cronIn(R.jm, RUNCWD);
  let rthrew = null; try { R.jm._fireCron(rcron, 'cron'); } catch (e) { rthrew = e; }
  ok(!threw && !L.reached.length && said.some((w) => /^fire skipped — the folder \S+ is on OneDrive, which is not mounted right now — this fire was skipped; the next one is judged again/.test(w)) && !L.notes.length && !cron.missedSlot
    && rthrew && rthrew.code === 'test-reached' && R.reached.length === 1,
    `④ a timer's fire: skipped and said on its own row («${said[said.length - 1] || ''}»), no run, no For-you item, no catch-up owed; RED (the gate cut, a copy): the fire STARTED in the bare folder`, { said, rthrew: rthrew && rthrew.message });
  // the next fire with the storage back: it starts (reaches the budget's look)
  stand.down = false; let t2 = null; try { L.jm._fireCron(cron, 'cron'); } catch (e) { t2 = e; }
  ok(t2 && t2.code === 'test-reached' && L.reached.length === 1, '④ the next fire, the storage back: judged afresh — it starts');
}
{
  // a person's press: refused AT ONCE with the door's sentence
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'press'), job = taskIn(L.jm, RUNCWD);
  let e1 = null; try { L.jm._spawn(job, 'manual'); } catch (e) { e1 = e; }
  ok(e1 && e1.code === 'storage_down' && /the job was not started — start it again once it is back/.test(e1.message) && !L.reached.length && job.state !== 'waiting',
    `④ a person's press: refused at once, by name — «${e1 && e1.message}»`);
}
{
  // (c) a restart WAITS (said once), and starts at the storage's ONE back signal (storageBack); RED (the gate cut): it starts at once
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'wait'), job = taskIn(L.jm, RUNCWD);
  L.jm._spawn(job, 'restart-policy'); L.jm._spawn(job, 'restart-policy');
  const waited = { state: job.state, waitFor: job.waitFor, said: eventsOf(L.jm, job.id) };
  L.jm.storageBack('the stand-in: still down'); const still = L.reached.length;
  stand.down = false; L.jm.storageBack('the stand-in: back');
  const R = world(NOGATE, 'wait-red'), rjob = taskIn(R.jm, RUNCWD); stand.down = true;
  let rt = null; try { R.jm._spawn(rjob, 'restart-policy'); } catch (e) { rt = e; }
  ok(waited.state === 'waiting' && waited.waitFor === 'storage' && waited.said.filter((w) => /the run waits and starts when it is back/.test(w)).length === 1 && still === 0
    && L.reached.length === 1 && rt && rt.code === 'test-reached',
    `④ a restart: WAITS, said once («${waited.said[0] || ''}»); a back signal while still down starts nothing; the storage's back starts it; RED (the gate cut, a copy): it started at once in the bare folder`, waited);
}
report();
