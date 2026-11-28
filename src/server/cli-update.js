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
// update per CLI at a time (a second press while one runs is refused by name). A bearer (an agent, a job, an automation key)
// is refused: an update is a person's act. A remote machine's row never reaches this door (the page says why and opens a
// terminal there): the hub cannot tell which copy that machine's shell runs.
const fs = require('fs');
const P = require('../cli-update-plan.js');
const { pressBearer } = require('../write-origin.js');

const RUN_MS = 10 * 60 * 1000;
const TAIL_BYTES = 4000;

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
 *  @param {Function} [o.planUpdate] the plan (a suite's seam: its red control plants the release's road) */
function create({ app = null, cliCmds, versionOf = versionLineOf, harnessOf = (id) => require('../harnesses').get(id), starter, fsp = fs.promises, hubPath = process.env.PATH || '', planUpdate = P.planUpdate, log = (l) => console.log(l) } = {}) {
  const running = new Map();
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
  async function update(backend) {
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
    const plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });
    if (!plan.ok) { log(`[cli-update] ${backend}: refused ${plan.code}${plan.path ? ` (${plan.path})` : ''} — nothing started`); return plan; }
    const before = await versionAt(backend, cmdPath);
    log(`[cli-update] ${backend}: ${plan.kind} — ${plan.start.join(' ')}`);
    let r = null;
    try { r = await starter.run(plan.start[0], plan.start.slice(1), { timeoutMs: RUN_MS, termFirst: 5000, maxBuffer: 4 * 1024 * 1024, capture: true, envAdd: plan.pathFirst ? { PATH: [plan.pathFirst, hubPath].filter(Boolean).join(':') } : {} }); } catch (e) { r = { code: null, error: (e && e.message) || String(e) }; }
    const tail = `${String((r && r.stdout) || '')}${String((r && r.stderr) || '')}`.slice(-TAIL_BYTES);
    let afterPath = null; try { afterPath = await cliCmds.check(backend, { reask: true }); } catch { afterPath = null; }
    const after = await versionAt(backend, afterPath);
    const pkgVersion = plan.pkgDir ? ((await readJson(`${plan.pkgDir}/package.json`)) || {}).version || null : null;
    const ans = P.updateAnswer({ plan, before, run: { code: r ? r.code : null, timedOut: !!(r && r.timedOut), unknown: !r || !!r.unknown, error: r && r.error, tail }, afterPath, after, pkgVersion });
    log(`[cli-update] ${backend}: ${ans.outcome} — the shell's copy ${ans.copy || '(none)'} reads ${ans.after || '(not read)'}${ans.newCopy ? `; the package folder ${ans.newCopy} reads ${ans.newVersion || '(not read)'}` : ''}`);
    return { ...ans, by: plan.kind, ...(plan.prefix ? { prefix: plan.prefix } : {}) };
  }

  if (app) app.post('/api/cli-update', async (req, res) => {
    if (pressBearer(req.headers)) return res.status(403).json({ error: 'human-triggered only — an update is a person\'s act', code: 'agent_forbidden' });
    const backend = String((req.body && req.body.backend) || '');
    if (!served(backend)) return res.status(400).json({ ok: false, error: 'no-cli', code: 'no-cli' });
    if (running.has(backend)) return res.status(409).json({ ok: false, error: 'update-running', code: 'update-running' });
    const p = update(backend).catch((e) => ({ ok: false, outcome: 'failed', why: (e && e.message) || String(e) }));
    running.set(backend, p);
    try { res.json(await p); } finally { running.delete(backend); }
  });
  return { update, running };
}

module.exports = { create, versionLineOf, RUN_MS };
