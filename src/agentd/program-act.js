'use strict';
/**
 * AN AGENT PROGRAM MADE NEW, OR TAKEN OFF, ON THIS MACHINE (row B-6631; the op `program-act`, asked only of an agent that names it): the plan, the one start and the answer after are the hub's own, shared
 * (src/cli-update-run.js); where a program is, this machine's login shell says (src/program-facts.js, one keeper for the look and for the act).
 *   preview  what taking it off would take: reads only
 *   start    { act: 'update' | 'remove', program, name, from } → { ok, run, since } at once, or the refusal by name; ONE act of a program at a time
 *   wait     { run, waitMs } → { done, answer }: the hub asks until it is done, half a minute at a time, over a link that may break meanwhile. The answer is kept for as long as this agent runs, KEEP of them
 * A run that this agent does not know (it was restarted, or updated itself) says so: `lost`, and nothing is claimed.
 */
const { spawn } = require('child_process');
const path = require('path');
const PI = require('../proc-identity.js');
const KEEP = 12, WAIT_MAX = 30 * 1000;

/** what the hub's starter does, in this process: one program, bounded, its whole environment handed in (src/server/child-starter.js run). It leads a group of its own, and past its bound the whole group ends: an npm starts programs of its own,
 *  and one that went on would write into the folder that the next act takes (a Windows machine: the one program) */
const GROUPS = process.platform !== 'win32';
function run(file, args, { timeoutMs, termFirst = 2000, maxBuffer = 64 * 1024, env, onLateExit = () => { } } = {}) {
  return new Promise((resolve) => {
    let c = null, out = '', err = '', done = false, late = false, gone = false, swept = false, t = null, k = null, since = null;
    const said = (r) => { if (done) return; done = true; clearTimeout(t); resolve({ stdout: out, stderr: err, ...r }); };
    const more = (was, d) => (was + d).slice(-maxBuffer);
    const free = () => { if (late && gone && swept) onLateExit(); };   // (its place is free once its leader has ended and the whole group was told for good)
    // while its leader is not seen to have ended, the group is ours. Behind that its number is ours only as long as no process holds it and one that is no older than the leader was is in that group; where nobody can read that (a Mac), no more is sent
    const left = () => { try { const st = PI.stateOf(c.pid); return !(st && st !== 'Z') && since !== null && PI.membersOf({ pgid: c.pid, since }).length > 0; } catch { return false; } };
    const end = (sig) => { if (GROUPS && gone && !left()) return; try { if (GROUPS) process.kill(-c.pid, sig); else c.kill(sig); } catch { /* it has ended */ } };
    try { c = spawn(file, args, { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, detached: GROUPS }); } catch (e) { said({ code: null, started: false, error: (e && (e.code || e.message)) || 'error' }); return; }
    if (GROUPS && c.pid) { try { since = PI.starttimeOf(c.pid); } catch { since = null; } }
    c.on('error', (e) => said({ code: null, started: false, error: (e && (e.code || e.message)) || 'error' }));   // (first: a program that could not be started has no pipes, and says so here)
    c.stdout?.on('data', (d) => { out = more(out, d); }); c.stderr?.on('data', (d) => { err = more(err, d); });
    t = setTimeout(() => { late = true; end('SIGTERM'); k = setTimeout(() => { end('SIGKILL'); swept = true; free(); }, termFirst); said({ code: null, timedOut: true }); }, timeoutMs);   // (the second word goes to the group also where its leader has ended: one of it may not have heard the first)
    c.on('exit', (code, signal) => { gone = true; free(); setTimeout(() => said({ code, signal }), 200).unref(); }); c.on('close', (code, signal) => said({ code, signal }));   // (its own end counts; a child of it that holds the pipe longer does not)
  });
}

function create({ keeper = () => require('../machine-probes.js').programKeeper(), refuse = (id, p) => require('../machine-probes.js').realCliRefusal(id, { cmd: p }), env = () => process.env, harnesses = require('../harnesses/index.js'), start = run, now = Date.now, home, log = () => { } } = {}) {
  const names = new Map(), runs = new Map(); let n = 0, acts = null;
  const words = (id) => names.get(id) || id;
  const look = async (id, name, force) => ((await keeper().look([{ id, name }], { force }))[id] || {}).cmdPath || null;
  /** the one resolution (src/server/cli-cmd.js) as the shared half asks it, by this machine's keeper */
  const cliCmds = { ids: () => harnesses.ids(), check: (id, { reask = false } = {}) => look(id, words(id), reask), spawnPath: (id) => (keeper().known(id) || {}).searched || null, census: (id) => keeper().known(id) || {} };
  const versionOf = async (id, p) => {
    if (refuse(id, p)) return null;
    const e = env(), r = await start(p, ['--version'], { timeoutMs: 5000, env: { ...e, PATH: [path.dirname(p), e.PATH].filter(Boolean).join(path.delimiter) } });
    return r.code === 0 ? r.stdout.split('\n').map((l) => l.trim()).find((l) => /\d+\.\d+/.test(l)) || null : null;
  };
  const its = () => (acts = acts || require('../cli-update-run.js').create({ cliCmds, versionOf, harnessOf: (id) => (harnesses.has(id) ? harnesses.get(id) : null), starter: { run: start }, refuse, shellNpm: () => look('npm', 'npm', true), baseEnv: env(), hubPath: env().PATH || '', now, log, ...(home ? { home } : {}) }));
  const over = async (act, program, pr, from) => { try { return act === 'remove' ? await its().runRemove(program, pr, { from }) : await its().runPrepared(program, pr); } catch (e) { return { ok: false, outcome: 'failed', why: String((e && e.message) || e).slice(0, 300) }; } };

  async function ask({ action, act = 'update', program, name, from = null, run: id = null, waitMs = 0 } = {}) {
    if (action === 'wait') {
      const r = runs.get(String(id)); if (!r) return { done: true, lost: true };
      let t = null; const answer = r.answer || await Promise.race([r.p, new Promise((res) => { t = setTimeout(res, Math.min(WAIT_MAX, Math.max(0, Number(waitMs) || 0)), null); })]); clearTimeout(t);
      return answer ? { done: true, answer } : { done: false, since: r.since };
    }
    program = String(program || ''); if (!harnesses.has(program) || !['update', 'remove'].includes(act) || !['preview', 'start'].includes(action)) return { ok: false, code: 'no-cli' };
    if (typeof name === 'string' && require('../login-shell.js').NAME_OK.test(name)) names.set(program, name);
    if (action === 'preview') { const pr = await its().prepareRemove(program); return pr.ok ? its().previewOf(pr) : pr; }
    if ([...runs.values()].some((r) => r.program === program && !r.answer)) return { ok: false, code: 'update-running' };
    const key = `${now().toString(36)}-${++n}`, r = { program, act, since: now(), answer: null, p: null }; runs.set(key, r);   // (claimed before the plan: a second press meanwhile is refused)
    let pr = null; try { pr = act === 'remove' ? await its().prepareRemove(program) : await its().prepare(program); } catch (e) { pr = { ok: false, outcome: 'failed', why: String((e && e.message) || e).slice(0, 300) }; }
    if (pr.ok && act === 'remove' && from !== pr.plan.from) pr = { ok: false, code: 'changed' };
    if (!pr.ok) { runs.delete(key); return pr; }
    r.p = over(act, program, pr, from).then((a) => { r.answer = a; for (const [k, x] of runs) { if (runs.size <= KEEP) break; if (x.answer) runs.delete(k); } return a; });
    return { ok: true, run: key, since: r.since };
  }
  return { ask };
}

module.exports = { create, run, KEEP, WAIT_MAX };
