'use strict';
// THE CLI UPDATE DOOR — POST /api/cli-update {backend} (主开发 r5800; the plan and the answer are PURE src/cli-update-plan.js).
// A person's «Update» on a CLI row of Manage agents (this machine): the door resolves the CLI AS THE PERSON'S SHELL DOES
// (cliCmds.check with `reask` — src/server/cli-cmd.js, the one resolution the tree has), follows the link to the file it names,
// reads who owns that copy (the npm global folder it sits in: the package its path and its package file name, its own npm, whether this account may write it),
// and starts the ONE update the plan names — that folder's own npm into that folder, or the CLI's own updater (its harness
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
const fs = require('fs');
const os = require('os');
const P = require('../cli-update-plan.js');
const { pressBearer, ownerPageWhy } = require('../write-origin.js');
const { serviceEnv } = require('../agent-env.js');

const RUN_MS = 10 * 60 * 1000;
const LATE_MS = 60 * 1000;   // after the bound: how long the slot waits for the child's known end (SIGTERM, then the starter's kill)
const TAIL_BYTES = 4000;
/** beyond the egress names, what a node program (npm, the CLIs) reads to trust its registry: an extra trust root (a registry
 *  mirror rides npm's own configuration file, ~/.npmrc — the npm_config_* names have a secret's shape and never pass) */
const NODE_NET_KEEP = Object.freeze(['NODE_EXTRA_CA_CERTS']);

/** the npm the person's login shell resolves (r5855 (2): a prefix with no npm of its own) → its path | null */
async function shellNpmOf() {
  const CC = require('./cli-cmd.js');
  try { const { shell } = await CC.loginShellOf(); const a = await CC.askShell('npm', { shell }); return a && a.kind === 'path' && typeof a.path === 'string' ? a.path : null; } catch { return null; }
}

/** the copy's own `--version` answer, its FIRST LINE, read as the rows read it (src/machine-probes.js cliFacts: the hub's starter,
 *  5 s — never machineProbes.cliVersion, whose first-line-that-starts-with-a-number reads «codex-cli 0.63.0» as «unparsed»);
 *  under VS_NO_REAL_CLI only the stand-in the env names runs (B-ec25) → the line | null */
function versionLineOf(id, p, { env = process.env, via = null } = {}) {
  if (!p) return Promise.resolve(null);
  const MP = require('../machine-probes.js');
  if (MP.realCliRefusal(id, { env, cmd: p })) return Promise.resolve(null);
  const run = via || (() => { const CS = require('./child-starter.js'); return CS.execFileVia(CS.childStarter()); })();
  return Promise.resolve().then(() => run(p, ['--version'], { timeout: 5000, maxBuffer: 64 * 1024 })).then((r) => (r && !r.err ? String(r.stdout || '').trim().split('\n')[0] || null : null), () => null);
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
 *  @param {string} [o.home] the person's home (the journal writes it «~») */
function create({ app = null, cliCmds, versionOf = versionLineOf, harnessOf = (id) => require('../harnesses').get(id), starter, fsp = fs.promises, hubPath = process.env.PATH || '', planUpdate = P.planUpdate,
  shellNpm = shellNpmOf, broadcast = () => { }, baseEnv = process.env, home = os.homedir(), lateMs = LATE_MS, now = Date.now, log = (l) => console.log(l) } = {}) {
  const running = new Map(), last = new Map();
  const tilde = (x) => (home && home.length > 1 ? String(x).split(home).join('~') : String(x));
  const readJson = async (f) => { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return null; } };
  const can = async (f, mode) => { try { await fsp.access(f, mode); return true; } catch { return false; } };
  const versionAt = async (backend, p) => { if (!p) return null; try { return (await versionOf(backend, p)) || null; } catch { return null; } };

  /** the door serves a CLI the hub resolves (a registered harness CLI) → its descriptor's own updater, or false (not one) */
  const served = (backend) => {
    let h = null; try { h = harnessOf(String(backend)); } catch { h = null; }
    let ids = []; try { ids = typeof cliCmds.ids === 'function' ? cliCmds.ids() : []; } catch { ids = []; }
    if (!h || !ids.includes(String(backend))) return false;
    return { ownUpdate: Array.isArray(h.ownUpdate) ? h.ownUpdate : null };
  };
  /** THE PLAN, made before anything starts (r5907 (1): the press makes it and answers a refusal itself) → {ok: true, plan,
   *  cmdPath} | a refusal by name. The package's name is judged BEFORE the shell is asked for anything (r5855 (6), r5907): the
   *  login shell is asked for npm only when the plan lacks nothing else but an npm. */
  async function prepare(backend) {
    const row = served(backend);
    if (!row) return { ok: false, code: 'no-cli' };
    let cmdPath = null; try { cmdPath = await cliCmds.check(backend, { reask: true }); } catch { cmdPath = null; }
    let real = null; if (cmdPath) { try { real = await fsp.realpath(cmdPath); } catch { real = null; } }
    const own = real ? P.npmOwnerOf(real) : null;   // the package READ from the copy's own folder (its path, then its package file)
    const facts = own ? {
      pkgName: ((await readJson(`${own.pkgDir}/package.json`)) || {}).name || null,
      npmUsable: await can(own.npm, fs.constants.X_OK),
      writable: await can(own.nodeModules, fs.constants.W_OK),
    } : {};
    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });
    if (!plan.ok && plan.code === 'no-npm' && own) { facts.shellNpm = await shellNpm(); plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts }); }   // the npm the login shell resolves, with THIS copy's prefix named
    if (!plan.ok) { log(`[cli-update] ${backend}: refused ${plan.code}${plan.path ? ` (${tilde(plan.path)})` : ''} — nothing started`); return plan; }
    return { ok: true, plan, cmdPath };
  }
  async function update(backend) {
    const pr = await prepare(backend);
    return pr.ok ? runPrepared(backend, pr) : pr;
  }
  async function runPrepared(backend, { plan, cmdPath }) {
    const before = await versionAt(backend, cmdPath);
    log(`[cli-update] ${backend}: ${plan.kind}${plan.npmBy ? ` (${plan.npmBy}'s npm)` : ''} — ${tilde(plan.start.join(' '))}`);
    // the child's WHOLE env: the lawful builder with the egress names, the npm's folder first on its PATH (r5855's must)
    const env = serviceEnv(baseEnv, { egress: true, keep: NODE_NET_KEEP, add: plan.pathFirst ? { PATH: [plan.pathFirst, hubPath].filter(Boolean).join(':') } : {} });
    let ended = () => { }; const endKnown = new Promise((resolve) => { ended = resolve; });
    let r = null;
    try { r = await starter.run(plan.start[0], plan.start.slice(1), { timeoutMs: RUN_MS, termFirst: 5000, maxBuffer: 4 * 1024 * 1024, capture: true, wholeEnv: true, env, onLateExit: () => ended() }); } catch (e) { r = { code: null, error: (e && e.message) || String(e) }; }
    if (r && r.timedOut) { let lateTimer = null; await Promise.race([endKnown, new Promise((resolve) => { lateTimer = setTimeout(resolve, lateMs); })]); clearTimeout(lateTimer); }   // the slot frees at the child's known end; the wait clears its own timer (r5907 (3))
    const tail = `${String((r && r.stdout) || '')}${String((r && r.stderr) || '')}`.slice(-TAIL_BYTES);
    let afterPath = null; try { afterPath = await cliCmds.check(backend, { reask: true }); } catch { afterPath = null; }
    const after = await versionAt(backend, afterPath);
    const pkgVersion = plan.pkgDir ? ((await readJson(`${plan.pkgDir}/package.json`)) || {}).version || null : null;
    const ans = P.updateAnswer({ plan, before, run: { code: r ? r.code : null, timedOut: !!(r && r.timedOut), unknown: !r || !!r.unknown, error: r && r.error, tail }, afterPath, after, pkgVersion });
    log(`[cli-update] ${backend}: ${ans.outcome} — the shell's copy ${ans.copy ? tilde(ans.copy) : '(none)'} reads ${ans.after || '(not read)'}${ans.newCopy ? `; the package folder ${tilde(ans.newCopy)} reads ${ans.newVersion || '(not read)'}` : ''}`);
    return { ...ans, by: plan.kind, ...(plan.prefix ? { prefix: plan.prefix } : {}) };
  }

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
    const since = now();
    running.set(backend, { since, p: null });   // the slot, claimed BEFORE the plan (a second press meanwhile is refused)
    let pr = null; try { pr = await prepare(backend); } catch (e) { pr = { ok: false, outcome: 'failed', why: (e && e.message) || String(e) }; }
    if (!pr.ok) { running.delete(backend); return res.json(pr); }   // r5907 (1): a refusal is answered by the press itself — no «started», no push
    start(backend, pr, since);
    res.json({ ok: true, started: true, since });
  });
  return { update, prepare, start, state, running };
}

module.exports = { create, versionLineOf, shellNpmOf, RUN_MS, LATE_MS };
