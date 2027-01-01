'use strict';
/**
 * AN AGENT PROGRAM MADE NEW, OR TAKEN OFF, WHERE IT STANDS (row B-6631) — SHARED. The hub's door (src/server/cli-update.js) runs it for the computer it is on, a paired machine's agent for its own (the op
 * `program-act`, src/agentd/program-act.js): one implementation, where the facts are. It plans (PURE src/cli-update-plan.js) and starts ONE program: the npm of the folder that holds the copy, or the program's own updater.
 *   THE UPDATE is the door's, word for word as it stood there (its laws are written at the head of that file): `prepare` answers a refusal by name before anything starts, `runPrepared` starts, and the
 *     answer is the version that the person's shell runs afterwards.
 *   TAKING ONE OFF (`prepareRemove`, `runRemove`): a copy that npm laid is npm's to take away, by that very folder's npm; one that its maker's installer laid into the home is its word in the person's
 *     bin folder and the program behind it (that installer keeps each version in a folder `versions`: all of them), and where it lays them is a fact of each program (`laidAt` of its descriptor). NOTHING ELSE GOES:
 *     conversations, settings and sign-ins lie elsewhere and stay. What goes by that name anywhere else, or is a script of the person's own in that very place, a copy of a package
 *     manager's, one outside the home, one of another account: refused by name, nothing touched. `prepareRemove` says first WHAT goes, a person reads it, and `from` (the program, and each path that goes) holds the press to that: a
 *     machine that changed meanwhile is left alone. Past its bound an npm is ended: by a machine's own agent with everything that it began, by the hub's starter that one program alone (what it had begun itself may go on to its end). The answer is again what the shell finds afterwards; another copy that it finds then is named.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = require('./cli-update-plan.js');
const C = require('./cli-copies.js');
const { serviceEnv } = require('./agent-env.js');
const { readExact } = require('./read-exact.js');

const RUN_MS = 10 * 60 * 1000;
const ASK_MS = 10 * 1000;   // one question to an npm: where it installs (it reads its own settings; its look for a newer npm on the network is told off), or the registry's newest version of a package
const ROOM_BYTES = 1024 ** 3;   // free on the disk of npm's own place, or the update stays in the copy's folder (Codex unpacks to about 410 MB, its download lies beside it)
const LATE_MS = 60 * 1000;   // after the bound: how long the slot waits for the child's known end (SIGTERM, then the starter's kill)
const TAIL_BYTES = 4000;
/** beyond the egress names, what a node program (npm, the CLIs) reads to trust its registry: an extra trust root (a registry
 *  mirror rides npm's own configuration file, ~/.npmrc — the npm_config_* names have a secret's shape and never pass) */
const NODE_NET_KEEP = Object.freeze(['NODE_EXTRA_CA_CERTS']);

/** the parameters are the door's (src/server/cli-update.js create): `cliCmds` the one resolution, `starter` what starts a program, `versionOf` what one says of itself, `shellNpm` the npm of the person's shell */
function create({ cliCmds, versionOf, harnessOf = (id) => require('./harnesses').get(id), starter, fsp = fs.promises, hubPath = process.env.PATH || '', planUpdate = P.planUpdate, planRemove = P.planRemove,
  shellNpm = async () => null, baseEnv = process.env, home = os.homedir(), lateMs = LATE_MS, now = Date.now, log = (l) => console.log(l), freeAt = (d) => require('./disk-free.js').diskFree(d),
  uid = typeof process.getuid === 'function' ? process.getuid() : -1, refuse = () => null } = {}) {   // `refuse(id, path)`: a reason why that program is never started here (a scratch hub and its machines: only the stand-in that the environment names), or null
  /** backend → the package folder a run of this door left unfinished (its path, inode and time of birth: another folder there is not that one) */
  const cutAt = new Map(), folderKey = (d, st) => `${d}|${st.ino}|${st.birthtimeMs}`;
  const tilde = (x) => (home && home.length > 1 ? String(x).split(home).join('~') : String(x));
  const readJson = async (f) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return null; } };
  const can = async (f, mode) => { try { await fsp.access(f, mode); return true; } catch { return false; } };
  const realOf = async (f) => { try { return await fsp.realpath(f); } catch { return null; } };
  const statOf = async (f) => { try { return await fsp.stat(f); } catch { return null; } };
  const lstatOf = async (f) => { try { return await fsp.lstat(f); } catch { return null; } };
  const listOf = async (d) => { try { return await fsp.readdir(d); } catch { return null; } };
  /** does it begin as a script does → true | false | null: it could not be read */
  const scriptAt = async (f) => { let h = null; try { h = await fsp.open(f, 'r'); const b = Buffer.alloc(2); return (await readExact(h, b, 0, 2, 0)) === 2 && b.toString('latin1') === '#!'; } catch { return null; } finally { if (h) await h.close().catch((e) => log(`[cli-update] a program's file whose first bytes were read did not close (${(e && e.code) || 'error'})`)); } };
  const readlinkOf = async (f) => { try { return await fsp.readlink(f); } catch { return null; } };
  const versionAt = async (backend, p) => { if (!p) return null; try { return (await versionOf(backend, p)) || null; } catch { return null; } };

  /** the door serves a CLI the hub resolves (a registered harness CLI) → its descriptor's own updater, or false (not one) */
  const served = (backend) => {
    let h = null; try { h = harnessOf(String(backend)); } catch { h = null; }
    let ids = []; try { ids = typeof cliCmds.ids === 'function' ? cliCmds.ids() : []; } catch { ids = []; }
    if (!h || !ids.includes(String(backend))) return false;
    return { ownUpdate: Array.isArray(h.ownUpdate) ? h.ownUpdate : null, laidAt: Array.isArray(h.laidAt) ? h.laidAt : [] };
  };
  /** a child's WHOLE env: the lawful builder with the egress names, the npm's folder first on its PATH (r5855's must) — the
   *  question and the update get the same one, so both read the same npm settings */
  const envFor = (first) => serviceEnv(baseEnv, { egress: true, keep: NODE_NET_KEEP, add: first ? { PATH: [first, hubPath].filter(Boolean).join(':') } : {} });
  /** may a folder that may not be there yet be made and written: its nearest folder that stands answers; a dead link on the way: no */
  const makeable = async (d) => { for (let x = d; ; x = path.dirname(x)) { const st = await statOf(x); if (st) return st.isDirectory() && can(x, fs.constants.W_OK | fs.constants.X_OK); if (x === path.dirname(x) || (await lstatOf(x))) return false; } };
  /** WHERE THE COPY'S OWN NPM INSTALLS (row B-e243) — asked only where another folder could come first: the shell found the copy
   *  among that folder's OWN programs (a link of the person's elsewhere, an alias or a function names one copy: theirs to change), and
   *  some folder is searched before it. One bounded start of that npm; nothing is stored. → the plan's three facts | null (not asked,
   *  the same folder, or no answer: the copy's own folder, as ever) */
  async function npmPlaceOf(backend, { cmdPath, own }) {
    let shellPath = null, seen = null; try { shellPath = cliCmds.spawnPath(backend); seen = cliCmds.census(backend) || {}; } catch { return null; }
    const dir = path.dirname(cmdPath), before = P.dirsBefore(dir, shellPath);
    if (!before.length || seen.via === 'alias' || !P.pathDecides(seen.wrapper, path.basename(cmdPath)) || (await realOf(dir)) !== (await realOf(own.bin))) return null;
    let r = null;
    try { r = await starter.run(own.npm, ['prefix', '-g', '--no-update-notifier'], { timeoutMs: ASK_MS, termFirst: 2000, maxBuffer: 64 * 1024, capture: true, wholeEnv: true, env: envFor(own.bin) }); } catch { r = null; }
    const npmPrefix = r && r.code === 0 && !r.timedOut && !r.unknown ? P.prefixSaid(r.stdout) : null;
    if (!npmPrefix) { log(`[cli-update] ${backend}: ${tilde(own.npm)} did not say where it installs — the copy's own folder`); return null; }
    if (npmPrefix === own.prefix || (await realOf(npmPrefix)) === (await realOf(own.prefix))) return null;
    const to = P.placesOf(npmPrefix, own.pkg), binReal = await realOf(to.bin);
    const npmPrefixFirst = before.includes(to.bin) || (!!binReal && (await Promise.all(before.map(realOf))).includes(binReal));
    // the name in that folder: free, or that package's own link (one a stopped run left); another program's is not npm's to replace
    const at = path.join(to.bin, path.basename(cmdPath)), there = await lstatOf(at), points = there && there.isSymbolicLink() ? await readlinkOf(at) : null;
    const free = !there || (!!points && C.inside(path.resolve(to.bin, points), to.pkgDir));
    const room = await Promise.resolve().then(() => freeAt(to.nodeModules)).catch(() => null), fits = !!room && room.free >= ROOM_BYTES;
    if (npmPrefixFirst && !fits) log(`[cli-update] ${backend}: ${tilde(npmPrefix)} has ${room ? 'no room for the program' : 'a disk that could not be read'} — the copy's own folder`);
    return { npmPrefix, npmPrefixFirst, npmPrefixReady: free && fits && (await makeable(to.nodeModules)) && (await makeable(path.dirname(to.pkgDir))) && (await makeable(to.bin)) };   // the scope's folder too: another account may own it
  }
  /** the registry's newest version of the plan's package, asked of the npm that would install it, in the same environment → text | null.
   *  `-g` and the install's own prefix: the very settings files the install reads. AN EMPTY CACHE of its own, gone with the answer: npm
   *  falls back to what it kept when the registry does not answer, and an old «newest» would keep an update from a person. */
  async function newestOf(plan) {
    let r = null, kept = null; const drop = () => (kept ? fsp.rm(kept, { recursive: true, force: true }).catch(() => { }) : null);
    try {
      kept = await fsp.mkdtemp(path.join(os.tmpdir(), 'vs-npm-ask-'));
      r = await starter.run(plan.start[0], ['view', '-g', '--prefix', plan.prefix, '--cache', kept, '--json=false', '--no-update-notifier', '--', `${plan.pkg}@latest`, 'version'], { timeoutMs: ASK_MS, termFirst: 2000, maxBuffer: 64 * 1024, capture: true, wholeEnv: true, env: envFor(plan.pathFirst), onLateExit: drop, onLost: drop });
    } catch { r = null; }
    await drop();
    return r && r.code === 0 && !r.timedOut && !r.unknown ? P.newestSaid(r.stdout) : null;
  }
  /** is what stands in this package folder the copy a run of this door left unfinished */
  const cutCopy = async (backend, dir) => { const st = cutAt.has(backend) ? await lstatOf(dir) : null; return !!st && cutAt.get(backend) === folderKey(dir, st); };
  /** THE PLAN, made before anything starts (r5907 (1): the press makes it and answers a refusal itself) → {ok: true, plan,
   *  cmdPath} | a refusal by name. The package's name is judged BEFORE the shell is asked for anything (r5855 (6), r5907): the
   *  login shell is asked for npm only when the plan lacks nothing else but an npm. */
  async function prepare(backend) {
    const row = served(backend);
    if (!row) return { ok: false, code: 'no-cli' };
    let cmdPath = null; try { cmdPath = await cliCmds.check(backend, { reask: true }); } catch { cmdPath = null; }
    const real = cmdPath ? await realOf(cmdPath) : null;
    const own = real ? P.npmOwnerOf(real) : null;   // the package READ from the copy's own folder (its path, then its package file)
    const facts = own ? {
      pkgName: ((await readJson(`${own.pkgDir}/package.json`)) || {}).name || (await cutCopy(backend, own.pkgDir) ? own.pkg : null),   // a run of this door may have cut that very file short
      npmUsable: await can(own.npm, fs.constants.X_OK),
      writable: await can(own.nodeModules, fs.constants.W_OK),
    } : {};
    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });
    if (!plan.ok && plan.code === 'no-npm' && own) { facts.shellNpm = await shellNpm(); plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts }); }   // the npm the login shell resolves, with THIS copy's prefix named
    if (own && facts.npmUsable && (plan.ok || plan.code === 'not-writable')) { const place = await npmPlaceOf(backend, { cmdPath, own }); if (place) plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts: { ...facts, ...place } }); }   // row B-e243
    if (!plan.ok) { log(`[cli-update] ${backend}: refused ${plan.code}${plan.path ? ` (${tilde(plan.path)})` : ''} — nothing started`); return plan; }
    const no = refuse(backend, cmdPath); if (no) { log(`[cli-update] ${backend}: ${no}`); return { ok: false, code: 'not-run', error: no }; }
    return { ok: true, plan, cmdPath };
  }
  async function update(backend) {
    const pr = await prepare(backend);
    return pr.ok ? runPrepared(backend, pr) : pr;
  }
  async function runPrepared(backend, { plan, cmdPath }) {
    const before = await versionAt(backend, cmdPath);
    const newest = plan.leaves && before ? await newestOf(plan) : null, nothing = P.newestAnswer({ plan, before, newest, path: cmdPath });   // only where a second copy would be left
    if (nothing) { log(`[cli-update] ${backend}: nothing newer (the registry's newest is ${newest}) — the shell's copy ${tilde(cmdPath)} reads ${nothing.after}; nothing started`); return { ...nothing, by: plan.kind }; }
    log(`[cli-update] ${backend}: ${plan.kind}${plan.npmBy ? ` (${plan.npmBy}'s npm)` : ''} — ${tilde(plan.start.join(' '))}${plan.leaves ? ` (that npm's own place; the copy in ${tilde(plan.leaves)} stays)` : ''}`);
    const env = envFor(plan.pathFirst), again = !!plan.pkgDir && (await cutCopy(backend, plan.pkgDir)), stood = !again && !!plan.pkgDir && !!(await lstatOf(plan.pkgDir));   // a whole copy that stood there before is not this run's
    let ended = () => { }; const endKnown = new Promise((resolve) => { ended = resolve; });
    let r = null;
    try { r = await starter.run(plan.start[0], plan.start.slice(1), { timeoutMs: RUN_MS, termFirst: 5000, maxBuffer: 4 * 1024 * 1024, capture: true, wholeEnv: true, env, onLateExit: () => ended() }); } catch (e) { r = { code: null, error: (e && e.message) || String(e) }; }
    if (r && r.timedOut) { let lateTimer = null; await Promise.race([endKnown, new Promise((resolve) => { lateTimer = setTimeout(resolve, lateMs); })]); clearTimeout(lateTimer); }   // the slot frees at the child's known end; the wait clears its own timer (r5907 (3))
    const tail = `${String((r && r.stdout) || '')}${String((r && r.stderr) || '')}`.slice(-TAIL_BYTES);
    let afterPath = null; try { afterPath = await cliCmds.check(backend, { reask: true }); } catch { afterPath = null; }
    const after = await versionAt(backend, afterPath);
    const pkgVersion = plan.pkgDir ? ((await readJson(`${plan.pkgDir}/package.json`)) || {}).version || null : null;
    const ans = P.updateAnswer({ plan, before, run: { code: r ? r.code : null, signal: (r && r.signal) || null, timedOut: !!(r && r.timedOut), unknown: !r || !!r.unknown, error: r && r.error, tail }, afterPath, after, pkgVersion });
    log(`[cli-update] ${backend}: ${ans.outcome} — the shell's copy ${ans.copy ? tilde(ans.copy) : '(none)'} reads ${ans.after || '(not read)'}${ans.newCopy ? `; the package folder ${tilde(ans.newCopy)} reads ${ans.newVersion || '(not read)'}` : ''}`);
    // what a run that did not finish left: a full disk named (npm wrote there), a folder that was not there before, or the one an earlier run left
    const cut = ans.outcome === 'failed' && plan.pkgDir && (ans.why === P.NO_SPACE || !stood) ? await lstatOf(plan.pkgDir) : null, half = cut ? plan.pkgDir : null;
    const halfRuns = !!half && !!ans.copy && C.inside(await realOf(ans.copy), await realOf(half));
    if (half) cutAt.set(backend, folderKey(half, cut)); else if (ans.ok && String(cutAt.get(backend)).startsWith(`${plan.pkgDir}|`)) cutAt.delete(backend);   // put right there, not by a run elsewhere
    return { ...ans, by: plan.kind, ...(plan.prefix ? { prefix: plan.prefix } : {}), ...(plan.leaves ? { left: plan.leaves } : {}), ...(half ? { half, halfRuns } : {}), ...(again && !plan.leaves && ans.outcome === 'same' ? { anew: true } : {}) };
  }
  /** WHAT TAKING IT OFF WOULD TAKE → { ok: true, plan, cmdPath, before } | a refusal by name. Reads only */
  async function prepareRemove(backend) {
    const row = served(backend); if (!row) return { ok: false, code: 'no-cli' };
    let cmdPath = null; try { cmdPath = await cliCmds.check(backend, { reask: true }); } catch { cmdPath = null; }
    const real = cmdPath ? await realOf(cmdPath) : null, own = real ? P.npmOwnerOf(real) : null, facts = { homeReal: await realOf(home) };
    if (own) {
      Object.assign(facts, { pkgName: ((await readJson(`${own.pkgDir}/package.json`)) || {}).name || null, npmUsable: await can(own.npm, fs.constants.X_OK), writable: await can(own.nodeModules, fs.constants.W_OK) });
      if (!facts.npmUsable) facts.shellNpm = await shellNpm();
    } else if (real) {
      const st = await statOf(real), l = await lstatOf(cmdPath), dir = path.dirname(real), at = await realOf(path.dirname(cmdPath)), its = path.basename(dir) === 'versions' ? await listOf(dir) : null;
      Object.assign(facts, { laid: row.laidAt, script: st && st.isFile() ? await scriptAt(real) : null, file: !!(st && st.isFile()), mine: !!(st && l && st.uid === uid && l.uid === uid), entryDir: at, writable: (await can(at || '/', fs.constants.W_OK)) && (await can(dir, fs.constants.W_OK)), versions: its });
    }
    const plan = planRemove({ known: true, cmdPath, real, facts });
    if (!plan.ok) { log(`[cli-update] ${backend}: not taken off, ${plan.code}${plan.path ? ` (${tilde(plan.path)})` : ''}`); return plan; }
    const no = refuse(backend, cmdPath); if (no) { log(`[cli-update] ${backend}: ${no}`); return { ok: false, code: 'not-run', error: no }; }
    return { ok: true, plan: { ...plan, from: [real, ...plan.takes].join('\n') }, cmdPath, before: await versionAt(backend, cmdPath) };
  }
  /** …and what a person is told of it before the press: every path in full, the version, how */
  const previewOf = ({ plan, before }) => ({ ok: true, from: plan.from, takes: plan.takes, kind: plan.kind, version: P.versionIn(before) });
  /** THE PRESS: only what was shown (`from`), with what it saw → the answer after (P.removeAnswer) */
  async function runRemove(backend, { plan, before }, { from = null } = {}) {
    if (!from || from !== plan.from) return { ok: false, code: 'changed' };
    log(`[cli-update] ${backend}: taking it off (${plan.kind}): ${plan.takes.map(tilde).join(', ')}`);
    let run = { code: 0 };
    if (plan.kind === 'folder') {
      let ended = () => { }; const endKnown = new Promise((resolve) => { ended = resolve; });
      try { run = await starter.run(plan.start[0], plan.start.slice(1), { timeoutMs: RUN_MS, termFirst: 5000, maxBuffer: 4 * 1024 * 1024, capture: true, wholeEnv: true, env: envFor(plan.pathFirst), onLateExit: () => ended() }); } catch (e) { run = { code: null, error: (e && e.message) || String(e) }; }
      if (run && run.timedOut) { let t = null; await Promise.race([endKnown, new Promise((resolve) => { t = setTimeout(resolve, lateMs); })]); clearTimeout(t); }
    } else {
      // its word first: from then on nobody starts it, whatever becomes of the rest
      for (const x of plan.takes) { try { if (x === plan.folder) await fsp.rm(x, { recursive: true, force: true }); else await fsp.unlink(x); } catch (e) { if (e && e.code === 'ENOENT') continue; run = { code: null, error: `${(e && e.code) || 'error'} (${x})` }; break; } }
    }
    let afterPath = null, asked = true; try { afterPath = await cliCmds.check(backend, { reask: true }); } catch { asked = false; }
    const left = []; for (const x of plan.takes) if (await lstatOf(x)) left.push(x);
    const ans = P.removeAnswer({ plan, before, run: { code: run ? run.code : null, signal: (run && run.signal) || null, timedOut: !!(run && run.timedOut), unknown: !run || !!run.unknown, error: run && run.error, tail: `${String((run && run.stdout) || '')}${String((run && run.stderr) || '')}`.slice(-TAIL_BYTES) }, left, asked, afterPath, after: await versionAt(backend, afterPath) });
    log(`[cli-update] ${backend}: ${ans.outcome}${ans.copy ? `, the shell finds ${tilde(ans.copy)} now` : ''}`);
    return ans;
  }

  return { served, prepare, update, runPrepared, prepareRemove, previewOf, runRemove, versionAt, tilde, readJson, can, realOf, statOf, lstatOf, listOf, readlinkOf };
}

module.exports = { create, RUN_MS, ASK_MS, LATE_MS };
