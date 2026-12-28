'use strict';
/**
 * THE descriptor STORE hooks a resume consults — read generically, never by
 * harness id (dc-harness-store, 2.369.213). ws-create calls these; the hooks
 * live on each harness's `store` (src/harnesses/<id>.js), and a harness that
 * declares none simply gets no sweep / no fork-chain env.
 *
 *  · writerSweepOpts → `store.writerSweep` (the pre-resume writer sweep's
 *    holder legs; src/writer-sweep.js sweepWriters runs it on any machine)
 *    + the protect list: webui ids of the LIVE sessions of the SAME harness on
 *    the TARGET machine (a codex app-server holds every rollout of its thread
 *    tree open, so a live session's holder is never swept — the 2.284.4
 *    class; a harness whose legs ignore the list loses nothing)
 *    + `onOther(id)`: those of them that run ANOTHER conversation than `id`
 *    now, for the look before the sweep and for the sweep itself (B-a69b).
 *    + `windowOf(sid)`: the window that such a holder belongs to, for the
 *    refusal of a start beside it (heldRefusal, row B-449d).
 *  · forkChainEnv → `store.forkChain(id)` (the persisted forked-from chain the
 *    wrapper merges on resume) handed to the wrapper under the env name the
 *    harness declares (`store.forkChainEnv`).
 */
// lazy: the descriptors require modules that may require this one
const storeOf = (backend) => { try { return require('./harnesses').get(backend).store || {}; } catch { return {}; } };

const spawnOf = (backend) => { try { return require('./harnesses').get(backend).spawn || {}; } catch { return {}; } };

/** Does this harness declare a pre-resume writer sweep? (the local-sweep gate) */
function hasWriterSweep(backend) { return typeof storeOf(backend).writerSweep === 'function'; }

/** The folder, below a home, of this harness's OWN lock files (`<pid>.json` naming the pid's conversation: `store.scene.locks`), '' = it writes none */
function locksOf(backend) { const s = storeOf(backend).scene; return (s && typeof s.locks === 'string' && s.locks) || ''; }

/** → { sweep, protectSids, onOther } spread into sweepWriters(); `activeSessions` = the server's Map. `onOther(conversation id)` (B-a69b, 主开发 r16848): a window's START LINE can
 *  name a conversation it does not run: a CLI that finds the one it was to resume held by another process copies it by itself and goes on under an id of its own, which the hub
 *  took. Such a window is no run of the other. A window is listed only where every id the hub knows for it is another one: the id its card goes by (the live guard's own rule,
 *  src/ws-create.js) and the one its CLI last spoke for (after a /clear the two differ). One that runs the very conversation, and one whose id nobody has said yet, are not
 *  listed: the look finds their run as before, and the create goes into it, or a person is asked. Nor is the very run whose end a person asked for by name (`ends`): the look had
 *  told them of it by its program's own lock file, a word newer than the hub's (a window that came back to this conversation before the hub heard of it) */
function writerSweepOpts(backend, activeSessions, hostId, { ends = null } = {}) {
  const sweep = storeOf(backend).writerSweep;
  const live = [...(activeSessions || [])]
    .filter(([, es]) => (es.backend || 'claude') === backend && (es.host || null) === (hostId || null));
  const sidsOf = (rows) => rows.flatMap(([eid, es]) => (es.keeperSid && es.keeperSid !== eid ? [eid, String(es.keeperSid)] : [eid]));   // a window that went back into a run stands for that run, a chat's or a held terminal's (B-a69b, B-fb3d)
  const field = spawnOf(backend).conversationIdField || null, idsOf = (es) => [field && es[field], es.backendSessionId, es._cliSaidId].filter(Boolean);
  const another = (es, id) => idsOf(es).length > 0 && !idsOf(es).includes(id);
  return { sweep, protectSids: sidsOf(live), onOther: (id) => sidsOf(live.filter(([, es]) => another(es, id))).filter((sid) => sid !== ends), windowOf: (sid) => live.find((w) => sidsOf([w]).includes(sid)) || null };
}

/** A START OF A CONVERSATION THAT A LIVING WINDOW OF OURS HOLDS OPEN (row B-449d) → the refusal by that window's name, or null: nobody holds it. `r` = the sweep's answer (`held`), `windowOf` = writerSweepOpts' own, `data` = the start's frame, `machine` = its name.
 *  One rule for this computer, a paired machine and one over ssh. A window that ended in this very moment has no name any more: its program is said by its number, as any other that could not be proven gone, and to an automation (`asker`: whose start it is) in its own words: a wake then waits, as beside any program that still runs there */
function heldRefusal(r, windowOf, data, machine, asker = null) {
  const x = ((r && r.held) || [])[0]; if (!x) return null;
  const win = typeof windowOf === 'function' ? windowOf(x.sid) : null;
  return win ? require('./window-standing.js').heldInWindow({ id: data.resumeId, name: data.sessionName, win }) : require('./resume-line.js').strangerRefusal(asker, require('./writer-sweep.js').sweepBlock({ unproven: [x.pid] }, machine), r);
}

/** → env entries for a resume of `resumeId` ({} when the harness declares no chain). */
function forkChainEnv(backend, resumeId) {
  const st = storeOf(backend);
  if (!resumeId || typeof st.forkChain !== 'function' || !st.forkChainEnv) return {};
  const chain = [...(st.forkChain(resumeId) || [])];
  if (!chain.includes(resumeId)) chain.push(resumeId);
  return { [st.forkChainEnv]: chain.join(',') };
}

/** B-a60e remainder: the same on the resume's (asynchronous) road — a harness's awaited chain when it declares one (codex: its
 *  rollout awaited in the rollout index, never a walk on the hub's thread), else its synchronous one */
async function forkChainEnvAsync(backend, resumeId) {
  const st = storeOf(backend);
  if (!resumeId || !st.forkChainEnv || (typeof st.forkChainAsync !== 'function' && typeof st.forkChain !== 'function')) return {};
  const chain = [...((typeof st.forkChainAsync === 'function' ? await st.forkChainAsync(resumeId) : st.forkChain(resumeId)) || [])];
  if (!chain.includes(resumeId)) chain.push(resumeId);
  return { [st.forkChainEnv]: chain.join(',') };
}

module.exports = { hasWriterSweep, locksOf, writerSweepOpts, heldRefusal, forkChainEnv, forkChainEnvAsync };
