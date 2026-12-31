'use strict';
// THE CLI UPDATE DOOR — POST /api/cli-update {backend} (主开发 r5800; the plan and the answer are PURE src/cli-update-plan.js).
// A person's «Update» on a CLI row of Manage agents (this machine): the door resolves the CLI AS THE PERSON'S SHELL DOES
// (cliCmds.check with `reask` — src/server/cli-cmd.js, the one resolution the tree has), follows the link to the file it names,
// reads who owns that copy (the npm global folder it sits in: the package its path and its package file name, its own npm, whether this account may write it),
// and starts the ONE update the plan names — that folder's own npm, into that folder or the one that npm names, or the CLI's own updater (its harness
// descriptor's `ownUpdate`) — through the
// hub's starter (never a fork of the hub), bounded (RUN_MS, SIGTERM first). AFTER it, the version is read again through the
// same resolution, and the answer is that re-read's: «updated» only when the shell's copy reads the new version. Nothing is
// started where the owner cannot be told (each refusal by name); no managed prefix, no pin, no link is made or changed; ONE
// update per CLI at a time (a second press while one runs is refused by name). The press is a PERSON's by the tree's one verdict
// (write-origin ownerPageWhy: the owner's page — a bearer, a call with no page, another site refused; r5855 (3)). A remote
// machine's row never reaches this door (the page types a CLI's own updater into that machine's terminal; a CLI with none
// gets the recipe in words).
// r5855 (the round's must and the rulings, cured in one commit):
// - THE CHILD's WHOLE ENVIRONMENT is built by the tree's lawful builder with the egress names (serviceEnv(process.env, {egress:
//   true}): a proxy, its exceptions, a trust root — as the other network children), the npm's own folder first on its PATH,
//   handed to the starter whole (scripts/spawn-env-census.mjs WHOLE_ROWS). What a person exports only in an rc file is not seen
//   (the hub is no login shell); npm's own configuration file (~/.npmrc, under HOME) is.
// - THE ANSWER DOES NOT HANG ON ONE LONG REQUEST: the press answers at once that the update started; its outcome reaches every
//   open page by the hub's push (`cli-update`: a notice, the row read again); GET /api/cli-update says what runs now.
// - THE SLOT is freed when the child's end is known (the starter's onLateExit after its bound), not at the bound's first signal.
// - THE JOURNAL names no home path (the home is written «~»).
// - WHERE THE UPDATE IS PUT (row B-e243, 主开发 r15442): before the start the door ASKS the copy's own npm where it installs
//   (`npm prefix -g`, ASK_MS) and stores nothing. In a container whose image tells npm to install under the home, the update of the
//   image's copy goes there and a rebuild keeps it. No answer, or an answer the plan does not take: the copy's own folder, as ever.
//   A home with no room for the program is such an answer: npm there cuts files short, warns, and ends with 0.
//   Before a start that would put a SECOND copy there the same npm is asked for the registry's newest version (`npm view`, ASK_MS):
//   it is what the shell runs: nothing is installed and that is the answer (主开发 r15497, r15528). Another one, or no answer: the start.
//   A run that did not finish names the package folder it is known to have left unfinished; this door remembers it until a run there ends well.
// r5805 / r5854: beside it, GET /api/cli-copies (the copies of one CLI on this machine, observed and bounded) and POST
// /api/cli-copies/use (the person's press: ONE link of theirs repointed at a listed copy's own file, shown first) — below.
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = require('../cli-update-plan.js');
const C = require('../cli-copies.js');
const { pressBearer, ownerPageWhy } = require('../write-origin.js');
const { serviceEnv } = require('../agent-env.js');

const RUN_MS = 10 * 60 * 1000;
const ASK_MS = 10 * 1000;   // one question to an npm: where it installs (it reads its own settings; its look for a newer npm on the network is told off), or the registry's newest version of a package
const ROOM_BYTES = 1024 ** 3;   // free on the disk of npm's own place, or the update stays in the copy's folder (Codex unpacks to about 410 MB, its download lies beside it)
const LATE_MS = 60 * 1000;   // after the bound: how long the slot waits for the child's known end (SIGTERM, then the starter's kill)
const USE_MS = 15 * 1000;   // the choice's press: its own ceiling (every read inside it is bounded at 3 s; r5956 M3)
const TAIL_BYTES = 4000;
/** beyond the egress names, what a node program (npm, the CLIs) reads to trust its registry: an extra trust root (a registry
 *  mirror rides npm's own configuration file, ~/.npmrc — the npm_config_* names have a secret's shape and never pass) */
const NODE_NET_KEEP = Object.freeze(['NODE_EXTRA_CA_CERTS']);

/** the npm the person's login shell resolves (r5855 (2): a prefix with no npm of its own) → its path | null */
async function shellNpmOf() {
  const CC = require('./cli-cmd.js');
  try { const { shell } = await CC.loginShellOf(); const a = await CC.askShell('npm', { shell }); return a && a.kind === 'path' && typeof a.path === 'string' ? a.path : null; } catch { return null; }
}

const IN_FOLDER = 'cd -- "$1" && exec "$2" --version';
/** the line that is a version, with the program's name before it or a word in brackets behind it (the twin of src/opencode-serve.js) */
const OWN_LINE = /^(?:[\w-]+ )?v?\d+\.\d+\.\d+\S*(?: \([^)]*\))?$/;
/** the copy's own `--version` answer, the line of it that is a version (OWN_LINE, the last such line: a start file of the person's may say something first, a bare number too), else its FIRST LINE, read as the rows read it (src/machine-probes.js cliFacts: the hub's starter,
 *  5 s — never machineProbes.cliVersion, whose first-line-that-starts-with-a-number reads «codex-cli 0.63.0» as «unparsed»);
 *  under VS_NO_REAL_CLI only the stand-in the env names runs (B-ec25). `PATH`: the one it is asked under, else the hub's; `cwd`: the folder it is asked in; `numbered`: the first line with a version in it, where a wrapper says something
 *  before the program does; `late()` is told where no answer came in time → the line | null.
 *  THE FOLDER IS NO PART OF THE START (round 1023): handed to a start it is entered before the program runs, and whoever starts it stands until it is: a storage that does not answer held the hub's starter there, its bound
 *  not even begun, and from the second time on the hub itself. So a small `sh` is started, which is there at once and enters the folder itself; the bound ends it like any other. Both words are its arguments, never its text */
function versionLineOf(id, p, { env = process.env, via = null, PATH = '', cwd = '', numbered = false, late = null } = {}) {
  if (!p) return Promise.resolve(null);
  const MP = require('../machine-probes.js');
  if (MP.realCliRefusal(id, { env, cmd: p })) return Promise.resolve(null);
  const run = via || (() => { const CS = require('./child-starter.js'); return CS.execFileVia(CS.childStarter()); })();
  const [file, words] = cwd ? ['/bin/sh', ['-c', IN_FOLDER, 'sh', cwd, p]] : [p, ['--version']];
  return Promise.resolve().then(() => run(file, words, { timeout: 5000, maxBuffer: 64 * 1024, ...(PATH ? { envAdd: { PATH } } : {}) })).then((r) => {
    if (r && r.err && r.err.late && late) late();
    const lines = r && !r.err ? String(r.stdout || '').trim().split('\n').map((l) => l.trim()) : []; return lines.filter((l) => OWN_LINE.test(l)).pop() || (numbered && lines.find((l) => /\d+\.\d+\.\d+/.test(l))) || lines[0] || null;
  }, () => null);
}

/** @param {object} o
 *  @param {object} [o.app] the express app (the route is mounted when handed)
 *  @param {{check: Function}} o.cliCmds the one resolution (check(backend, {reask}) → the shell's path | null)
 *  @param {(backend: string, cmdPath: string) => Promise<string|null>} [o.versionOf] the version line of that path (versionLineOf)
 *  @param {{run: Function}} o.starter the hub's starter (src/server/child-starter.js)
 *  @param {object} [o.fsp] fs.promises (a suite's seam)
 *  @param {string} [o.hubPath] the PATH an npm start gets after its own folder (the hub's)
 *  @param {(id: string) => object|null} [o.harnessOf] the harness descriptor (its `ownUpdate` row)
 *  @param {Function} [o.planUpdate] the plan (a suite's seam: its red control plants the release's road)
 *  @param {() => Promise<string|null>} [o.shellNpm] the npm the login shell resolves (shellNpmOf)
 *  @param {(msg: object) => void} [o.broadcast] the hub's push to every open page
 *  @param {object} [o.baseEnv] the hub's env the child's is built from (process.env)
 *  @param {string} [o.home] the person's home (the journal writes it «~»; a link a press may change lies under it — r5805)
 *  @param {string} [o.nodePath] the node that runs the hub (its prefix is read for a copy too — r5805)
 *  @param {(dir: string) => Promise<{free: number}|null>} [o.freeAt] the room on a folder's disk (src/disk-free.js; null: not read)
 *  @param {number} [o.uid] the person's account id (the link and its folder must be theirs — r5854 (3)) */
function create({ app = null, cliCmds, versionOf = versionLineOf, harnessOf = (id) => require('../harnesses').get(id), starter, fsp = fs.promises, hubPath = process.env.PATH || '', planUpdate = P.planUpdate,
  shellNpm = shellNpmOf, broadcast = () => { }, baseEnv = process.env, home = os.homedir(), lateMs = LATE_MS, now = Date.now, log = (l) => console.log(l),
  nodePath = process.execPath, uid = typeof process.getuid === 'function' ? process.getuid() : -1, useMs = USE_MS, readMs = C.READ_MS, freeAt = (d) => require('../disk-free.js').diskFree(d),
  // B-27e2: the CLI whose update the self-measure holds — read off its harness's own declared row: a harness that declares the
  // long-lived token (its expirySweep: claude's) has accounts that wait for the new build's check — and that hold's preview (the
  // self-measure's global: the accounts' answer and the last check's time; null where none is wired)
  holdsOn = (backend) => { let h = null; try { h = harnessOf(backend); } catch { h = null; } return !!(h && typeof h.expirySweep === 'function'); }, holdPreview = () => (typeof global.__vsUpdateHoldPreview === 'function' ? global.__vsUpdateHoldPreview() : null) } = {}) {
  const running = new Map(), last = new Map();
  /** backend → the package folder a run of this door left unfinished (its path, inode and time of birth: another folder there is not that one) */
  const cutAt = new Map(), folderKey = (d, st) => `${d}|${st.ino}|${st.birthtimeMs}`;
  const tilde = (x) => (home && home.length > 1 ? String(x).split(home).join('~') : String(x));
  const readJson = async (f) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return null; } };
  const can = async (f, mode) => { try { await fsp.access(f, mode); return true; } catch { return false; } };
  const realOf = async (f) => { try { return await fsp.realpath(f); } catch { return null; } };
  const statOf = async (f) => { try { return await fsp.stat(f); } catch { return null; } };
  const lstatOf = async (f) => { try { return await fsp.lstat(f); } catch { return null; } };
  const listOf = async (d) => { try { return await fsp.readdir(d); } catch { return null; } };
  const readlinkOf = async (f) => { try { return await fsp.readlink(f); } catch { return null; } };
  const choosing = new Set();   // the choice's own slot (r5956 (d))
  const versionAt = async (backend, p) => { if (!p) return null; try { return (await versionOf(backend, p)) || null; } catch { return null; } };

  /** the door serves a CLI the hub resolves (a registered harness CLI) → its descriptor's own updater, or false (not one) */
  const served = (backend) => {
    let h = null; try { h = harnessOf(String(backend)); } catch { h = null; }
    let ids = []; try { ids = typeof cliCmds.ids === 'function' ? cliCmds.ids() : []; } catch { ids = []; }
    if (!h || !ids.includes(String(backend))) return false;
    return { ownUpdate: Array.isArray(h.ownUpdate) ? h.ownUpdate : null };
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

  /** the version a program says of itself, asked ONCE for as long as its file is the same one: the listing is read at every draw of the
   *  page, and each ask is a start (two at once share it; an answer that did not come is not kept) */
  const versionSaid = new Map();
  const versionOfFile = async (backend, cmdPath, real) => {
    const st = await statOf(real), key = st ? `${real}|${st.ino}|${st.size}|${st.mtimeMs}` : null, m = versionSaid.get(backend);
    if (key && m && m.key === key) return m.said;
    const said = versionAt(backend, cmdPath); if (key) versionSaid.set(backend, { key, said });
    const v = await said; if (!v && (versionSaid.get(backend) || {}).said === said) versionSaid.delete(backend);
    return v;
  };

  // ── r5805 / r5854: THE COPIES OF THIS CLI, AND THE PERSON'S CHOICE (PURE verdicts: src/cli-copies.js) ──
  /** the copies on this machine, observed: the shell's own (its npm folder), the version folders beside it (ONE listing of
   *  their parent, version-named entries only, at most C.MAX_VERSIONS), the node that runs the hub — every read asynchronous and
   *  inside ONE bound (C.READ_MS; a bound reached is said). What decides which one the shell runs: a link of the person's (its
   *  verdict) or the folder first on the PATH (the recipe a manager the shape shows would take). `newer`: one of these newer than the
   *  shell's, the copy under ~/.local looked at too, or null (row B-e243). Writes nothing. */
  async function copies(backend, { reask = false } = {}) {
    const row = served(backend);
    if (!row) return { ok: false, code: 'no-cli' };
    let cmdPath = null; try { cmdPath = await cliCmds.check(backend, { reask }); } catch { cmdPath = null; }
    if (!cmdPath) return { ok: false, code: 'cli-missing' };
    // EVERY read below is inside ONE bound (r5956 M3: a home on a network drive that stalls never holds the listing or the press)
    const t0 = now();
    let timedOut = false;
    const bounded = (p) => new Promise((resolve) => {
      const tm = setTimeout(() => { timedOut = true; resolve(null); }, Math.max(0, readMs - (now() - t0)));
      Promise.resolve(p).then((v) => { clearTimeout(tm); resolve(v); }, () => { clearTimeout(tm); resolve(null); });
    });
    const command = path.basename(cmdPath);
    const real = await bounded(realOf(cmdPath)), own = real ? P.npmOwnerOf(real) : null;
    const hubPrefix = path.dirname(path.dirname(nodePath));
    if (!own) {
      // a copy no npm folder owns (a CLI with an installer of its own, under the home) has no list — but the image's, npm's own beside
      // the node that runs the hub, may be newer: said, nothing offered (row B-e243)
      const beside = P.npmOwnerOf(await bounded(realOf(path.join(hubPrefix, 'bin', command))));
      const pkg = beside && (await bounded(can(path.join(hubPrefix, 'bin', command), fs.constants.X_OK))) ? await bounded(readJson(`${beside.pkgDir}/package.json`)) : null;   // one that does not run is no newer copy
      const newer = pkg && pkg.name === beside.pkg ? C.newerCopy(P.versionIn(await bounded(versionOfFile(backend, cmdPath, real))), [{ version: pkg.version, pkgDir: beside.pkgDir }]) : null;
      return { ok: true, command, copies: [], newer: timedOut ? null : newer, decides: { kind: timedOut ? 'unread' : 'own' }, bound: { cut: false, timedOut, max: C.MAX_VERSIONS } };
    }
    const shape = C.versionShapeOf(own.prefix);
    const nb = C.neighbourPrefixes(shape, shape ? ((await bounded(listOf(shape.parent))) || []) : []);
    const prefixes = [...new Set([own.prefix, ...nb.prefixes, hubPrefix])];
    const rowOf = async (pre) => {
      const pkgDir = `${pre === '/' ? '' : pre}/lib/node_modules/${own.pkg}`;
      const pkg = await bounded(readJson(`${pkgDir}/package.json`));
      if (!pkg || pkg.name !== own.pkg) return null;
      const binRel = C.binOf(pkg, command), target = binRel ? path.resolve(pkgDir, binRel) : null;
      const targetReal = target ? await bounded(realOf(target)) : null, pkgDirReal = await bounded(realOf(pkgDir)), preReal = await bounded(realOf(pre));
      const st = targetReal ? await bounded(statOf(targetReal)) : null;
      const runnable = targetReal ? (await bounded(can(targetReal, fs.constants.X_OK))) === true : false;
      const here = C.versionShapeOf(pre);
      return { id: pre, preReal, pkgDir, version: typeof pkg.version === 'string' ? pkg.version : null, folder: here ? here.version : null, hub: pre === hubPrefix, shell: pre === own.prefix,
        target: targetReal, targetWhy: C.targetVerdict({ binRel, targetReal, pkgDirReal, isFile: !!(st && st.isFile()), runnable }) };
    };
    const list = (await Promise.all(prefixes.map(rowOf))).filter(Boolean);
    const dir = path.dirname(cmdPath);
    const [lst, dst, dirReal, homeReal, points, ownReal] = await Promise.all([bounded(lstatOf(cmdPath)), bounded(statOf(dir)), bounded(realOf(dir)), bounded(realOf(home)), bounded(readlinkOf(cmdPath)), bounded(realOf(own.prefix))]);
    // WHERE THE SHELL's ENTRY STANDS, judged on RESOLVED paths (r5956 M1): a link inside a copy's own folder — npm's bin link in a
    // version folder, reached by name or THROUGH A LINKED FOLDER on the search path (fnm's ordinary setup) — is the package
    // manager's file, never the person's: there the search path decides (the recipe), and no press
    const roots = [own.prefix, ownReal, ...list.flatMap((c) => [c.id, c.preReal])].filter(Boolean);
    const inCopy = roots.some((pre) => C.inside(cmdPath, pre) || (!!dirReal && (dirReal === pre || C.inside(dirReal, pre))));
    let decides;
    if (timedOut) decides = { kind: 'unread' };   // a read did not answer in time: nothing is offered
    else if (inCopy) decides = { kind: 'path', dir: dirReal || dir, manager: shape ? shape.manager : null };
    else if (lst && lst.isSymbolicLink()) decides = { kind: 'link', link: cmdPath, points: points || null, from: real, why: C.linkVerdict({ isLink: true, linkUid: lst.uid, dirUid: dst ? dst.uid : null, dirMode: dst ? dst.mode : 0o777, uid, dirReal, homeReal }) };
    else decides = { kind: 'file', file: cmdPath };   // a wrapper or a hard link of the person's own: no press, and no recipe that would change nothing (r5956 (c))
    // THE WAY BACK (r5854 (4), r5956 M2 / (f)): a press only where the copy left behind is listed again from the chosen one — the
    // same version-folder family with the left copy inside the cap, or the left copy is the node that runs the hub (always listed)
    const back = (c) => own.prefix === hubPrefix || (!!shape && !!C.versionShapeOf(c.id) && C.versionShapeOf(c.id).parent === shape.parent && nb.prefixes.includes(own.prefix));
    for (const c of list) {
      c.noBack = decides.kind === 'link' && !c.shell && !back(c);
      c.use = decides.kind === 'link' && !decides.why && !c.shell && !c.targetWhy && !c.noBack;
      c.recipe = decides.kind === 'path' && !c.shell ? C.recipeFor(decides.manager, c.folder) : null;
    }
    // the copy under ~/.local (where an image's npm and «Install persistent copy» put one) is looked at for `newer` alone, last: no row of
    // the list, and a read of it out of time takes nothing else away
    const late = timedOut, underHome = path.join(home, '.local'), kept = late || prefixes.includes(underHome) ? null : await rowOf(underHome);
    const newer = timedOut ? null : C.newerCopy((list.find((c) => c.shell) || {}).version, [...list, kept].filter((c) => c && !c.shell && !c.targetWhy));   // a copy with no runnable file of its own is no newer one
    return { ok: true, command, copies: list, newer, decides, bound: { cut: nb.cut, timedOut: late, max: C.MAX_VERSIONS } };
  }
  /** THE PERSON'S PRESS (r5854 (1)–(4), r5956): every fact read again NOW inside the bound (the shell asked again, the link and its
   *  folder judged again, the chosen copy's file judged again, the way back judged again); the link must still run what the list
   *  showed (`from`), else nothing changes. ONE link is changed — a new link beside it renamed over it (atomic); its temporary
   *  name is removed only when the press made it; nothing deleted, nothing else touched. A press abandoned at its ceiling changes
   *  nothing after it. The answer is the shell's re-read; every open page hears the change; one journal line, no home path. */
  async function use(backend, { prefix, from } = {}, token = { gone: false }) {
    const L = await copies(backend, { reask: true });
    if (!L.ok) return L;
    if (L.bound && L.bound.timedOut) return { ok: false, code: 'timed-out' };
    if (!L.decides || L.decides.kind !== 'link') return { ok: false, code: 'no-link' };
    if (L.decides.why) return { ok: false, code: L.decides.why, path: L.decides.link };
    if (typeof from !== 'string' || from !== L.decides.from) return { ok: false, code: 'changed' };
    const c = L.copies.find((x) => x.id === prefix && !x.shell);
    if (!c) return { ok: false, code: 'not-a-listed-copy' };
    if (c.targetWhy) return { ok: false, code: c.targetWhy, path: c.pkgDir };
    if (c.noBack) return { ok: false, code: 'no-way-back', path: c.pkgDir };
    if (token.gone) return { ok: false, code: 'timed-out' };
    const link = L.decides.link, tmp = path.join(path.dirname(link), `.${path.basename(link)}.vibespace-use-${process.pid}-${now()}`);
    let made = false;
    try {
      await fsp.symlink(c.target, tmp); made = true;
      // r5990 (a): the press's mark read AGAIN between the new link and the rename — a press abandoned at its ceiling while the new
      // link was being made renames nothing: its new name is removed, and the page's «nothing was changed» stays true
      if (token.gone) { try { await fsp.unlink(tmp); } catch { } return { ok: false, code: 'timed-out' }; }
      await fsp.rename(tmp, link);
    } catch (e) { if (made) { try { await fsp.unlink(tmp); } catch { } } return { ok: false, code: 'swap-failed', why: (e && e.code) || 'error' }; }
    let afterPath = null; try { afterPath = await cliCmds.check(backend, { reask: true }); } catch { afterPath = null; }
    const after = P.versionIn(await versionAt(backend, afterPath));
    const runs = !!after && after === c.version;
    log(`[cli-copies] ${backend}: the person's link now points at the copy ${c.folder ? `of node ${c.folder}` : 'of another folder'} (${c.version || '?'}) — the shell's copy reads ${after || '(not read)'}`);
    try { broadcast({ type: 'cli-copies', backend }); } catch { }   // r5956 (e): every open page reads the row again
    return { ok: runs, outcome: runs ? 'now-runs' : 'still-runs', after, chosen: c.version, copy: afterPath, from: L.decides.from, to: c.target };
  }

  if (app) app.get('/api/cli-copies', async (req, res) => {
    if (pressBearer(req.headers)) return res.status(403).json({ error: 'the person\'s page only', code: 'agent_forbidden' });
    const backend = String((req.query && req.query.backend) || '');
    if (!served(backend)) return res.status(400).json({ ok: false, error: 'no-cli', code: 'no-cli' });
    try { res.json(await copies(backend)); } catch (e) { res.json({ ok: false, code: 'unread', why: (e && e.message) || String(e) }); }
  });
  if (app) app.post('/api/cli-copies/use', async (req, res) => {
    const why = ownerPageWhy(req);   // r5854 (2) / r5855 (3): a person's press by the tree's ONE verdict
    if (why) return res.status(403).json({ ok: false, error: 'the person\'s page only — the choice is a person\'s act', code: 'not-the-page', why });
    const backend = String((req.body && req.body.backend) || '');
    if (!served(backend)) return res.status(400).json({ ok: false, error: 'no-cli', code: 'no-cli' });
    if (running.has(backend)) return res.status(409).json({ ok: false, error: 'update-running', code: 'update-running' });
    if (choosing.has(backend)) return res.status(409).json({ ok: false, error: 'choice-running', code: 'choice-running' });
    // THE PRESS's OWN SLOT (r5956 (d): never the update's), released by a ceiling of its own (M3) — a press that outlives it
    // changes nothing after it
    choosing.add(backend);
    const token = { gone: false };
    let tm = null;
    const ceiling = new Promise((resolve) => { tm = setTimeout(() => { token.gone = true; resolve({ ok: false, code: 'timed-out' }); }, useMs); });
    const p = use(backend, { prefix: String((req.body && req.body.prefix) || ''), from: String((req.body && req.body.from) || '') }, token).catch((e) => ({ ok: false, code: 'swap-failed', why: (e && e.message) || String(e) }));
    let a = null;
    try { a = await Promise.race([p, ceiling]); } finally { clearTimeout(tm); choosing.delete(backend); }
    res.json(a);
  });
  /** a press: started at once; the answer is pushed to every open page when it is known (r5855 (4)) */
  function start(backend, prepared = null, since = now()) {
    const p = (prepared ? runPrepared(backend, prepared) : update(backend)).catch((e) => ({ ok: false, outcome: 'failed', why: (e && e.message) || String(e) })).then((answer) => {
      last.set(backend, { ...answer, at: now() });
      running.delete(backend);
      try { broadcast({ type: 'cli-update', backend, answer }); } catch { }
      return answer;
    });
    running.set(backend, { since, p });
    return { since, p };
  }
  /** what the door says now: the CLIs updating, each one's last answer, each harness's own updater (the paired machine's road) */
  const state = () => {
    const own = {};
    let ids = []; try { ids = typeof cliCmds.ids === 'function' ? cliCmds.ids() : []; } catch { ids = []; }
    for (const id of ids) { let h = null; try { h = harnessOf(id); } catch { h = null; } if (h && Array.isArray(h.ownUpdate)) own[id] = h.ownUpdate; }
    return { ok: true, running: [...running.keys()], since: Object.fromEntries([...running].map(([k, v]) => [k, v.since])), last: Object.fromEntries(last), own };
  };

  if (app) app.get('/api/cli-update', (req, res) => {
    if (pressBearer(req.headers)) return res.status(403).json({ error: 'the person\'s page only', code: 'agent_forbidden' });
    res.json(state());
  });
  if (app) app.post('/api/cli-update', async (req, res) => {
    const why = ownerPageWhy(req);   // the tree's ONE verdict of a person's press (a bearer, no page, another site: refused)
    if (why) return res.status(403).json({ ok: false, error: 'the person\'s page only — an update is a person\'s act', code: 'not-the-page', why });
    const backend = String((req.body && req.body.backend) || '');
    if (!served(backend)) return res.status(400).json({ ok: false, error: 'no-cli', code: 'no-cli' });
    if (running.has(backend)) return res.status(409).json({ ok: false, error: 'update-running', code: 'update-running' });
    if (choosing.has(backend)) return res.status(409).json({ ok: false, error: 'choice-running', code: 'choice-running' });
    const since = now();
    running.set(backend, { since, p: null });   // the slot, claimed BEFORE the plan (a second press meanwhile is refused)
    let pr = null; try { pr = await prepare(backend); } catch (e) { pr = { ok: false, outcome: 'failed', why: (e && e.message) || String(e) }; }
    if (!pr.ok) { running.delete(backend); return res.json(pr); }   // r5907 (1): a refusal is answered by the press itself — no «started», no push
    // B-27e2 (主开发 r8274, the owner's word «A»): an update of claude holds every account that stands on the long-lived-token file
    // while the new build is checked (law 2). Where that would leave some pool with NO account it can place, the FIRST press starts
    // nothing: it answers who stops taking new conversations, about how long, and which pool is left with none; the SECOND press
    // (the page's own dialog: `confirmHold`) goes ahead. Every other case starts at the first press, as before
    if (holdsOn(backend) && !(req.body && req.body.confirmHold === true)) {
      let pv = null; try { pv = holdPreview(); } catch { pv = null; }
      if (pv && Array.isArray(pv.emptied) && pv.emptied.length) {
        running.delete(backend);
        return res.json({ ok: false, code: 'would-empty-pool', held: Array.isArray(pv.held) ? pv.held : [], emptied: pv.emptied, aboutMs: Number(pv.aboutMs) > 0 ? Number(pv.aboutMs) : null });
      }
    }
    start(backend, pr, since);
    res.json({ ok: true, started: true, since });
  });
  return { update, prepare, start, state, running, copies, use };
}

module.exports = { create, versionLineOf, shellNpmOf, RUN_MS, ASK_MS, LATE_MS, USE_MS };
