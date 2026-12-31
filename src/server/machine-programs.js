'use strict';
/**
 * THE AGENT PROGRAMS OF THE PAIRED MACHINES, FROM THE HUB (row B-6631) — ORCH, one instance a hub (`install`; src/server/exit-routes.js and src/server/cli-update.js ask `current()`).
 *   status(id)   what stands there: the machine says it (src/hosts.js backendStatus with `programs`: every program where that machine's login shell finds it), the hub lays on it what is the hub's own to know: what a
 *                person needs to get one, which copy it is, an install that stands (src/server/harness-setup.js, the row it makes for this computer). AN INSTALL'S END is seen where its terminal runs, and
 *                the shell is asked anew behind it; it is written down (`ends`), so nobody has to have the page open.
 *   start(id, …) an update there, or one taken off: the machine's own agent does it (`program-act`, src/agentd/program-act.js), the hub waits for the end over a link that may break, tells every page
 *                (`cli-update` with its `host`) and keeps the answer. One act of a program at a time. An agent without the word is never asked: `host_needs_daemon`, and the page keeps its terminal.
 *   lookedAt     the last look at a machine (src/server/machine-looks.js): `GET /api/hosts/looks` says it of every machine in one answer, and each of the three routes of Manage agents beside an error, always with its time.
 */
const LOOKS = require('./machine-looks.js');

const ALL_MS = 12 * 60 * 1000;   // the update's own bound there, its late end, and a margin
const WAIT_MS = 25 * 1000, AGAIN_MS = 4000;

function create({ hosts, cliCmds = null, dataDir, activeSessions = new Map(), integrationEnabled = () => true, broadcast = () => { }, setup = null, looks = null, now = Date.now, log = (l) => console.log(l), allMs = ALL_MS, againMs = AGAIN_MS } = {}) {
  const rows = setup || require('./harness-setup.js').create({ sessions: () => activeSessions });
  const kept = looks || LOOKS.create({ dataDir, known: () => (typeof hosts.held === 'function' && hosts.held() ? null : hosts.list().map((h) => h.id)) });
  /** the word that starts each program: the hub's own registry, so another machine is asked for what a start there would ask for */
  const names = () => Object.fromEntries((cliCmds ? cliCmds.ids() : []).map((id) => { let n = null; try { n = cliCmds.remoteName(id, cliCmds.current(id)); } catch { n = null; } return [id, n]; }).filter(([, n]) => n));
  const running = new Map();   // `${host}|${program}` → { act, since }
  const begunAt = new Map();   // …and the installs seen there: one that is gone from the list has ended

  async function status(id, { by, force = false } = {}) {
    const ask = (again) => hosts.backendStatus(id, { by, programs: { names: names(), force: again, finder: integrationEnabled() && !(hosts.toolsKeptOff && hosts.toolsKeptOff(id)), fronts: rows.asksThere(id) } });
    let st = await ask(force), begun = await rows.installs({ host: id, fronts: st.fronts }); const over = await rows.ended(begun);
    if (over.ids.size) { if (!force) st = await ask(true); over.seen(); }
    const { fronts, cliWhere = {}, acts = false, ...said } = st, out = {};
    for (const [k, v] of Object.entries(said)) out[k] = v && typeof v === 'object' ? rows.thereRow(k, v, begun) : v;
    for (const [p, x] of Object.entries(begun)) { const key = `${id}|${p}`, there = !!(out[p] && out[p].installed); if (!begunAt.has(key) && !(x.runs === false && kept.ends(id)[p] && kept.ends(id)[p].at >= x.at)) begunAt.set(key, x.at); if (begunAt.has(key) && (x.runs === false || there)) { begunAt.delete(key); kept.end(id, p, { act: 'install', ok: there, version: (out[p] || {}).version || null }); } }
    for (const [key] of [...begunAt]) { const [h, p] = key.split('|'); if (h === String(id) && !begun[p]) { begunAt.delete(key); kept.end(id, p, { act: 'install', ok: !!(out[p] && out[p].installed), closed: true, version: (out[p] || {}).version || null }); } }
    // A LOOK THAT GOT NO ANSWER OF A PROGRAM TAKES NOTHING AWAY OF WHAT THE LAST ONE THAT DID SAID: that stands, with its time (`seenAt`), here and in what is kept. One of which nothing was ever heard stays not known (no `installed`)
    { const l = kept.last(id, 'status'), was = (l && l.facts) || {}, heard = (r) => !!r && typeof r === 'object' && r.installed !== undefined && !(r.installed === false && r.answer === 'unanswered'), LOOKED = ['installed', 'version', 'cmdPath', 'real', 'dirReal', 'answer', 'shell', 'seenAt'];
      for (const p of Object.keys(names())) if (!heard(out[p]) && heard(was[p])) out[p] = { ...was[p], ...Object.fromEntries(Object.entries(out[p] || {}).filter(([k, v]) => v !== undefined && !LOOKED.includes(k))), seenAt: was[p].seenAt || l.at }; }
    const rc = require('./remote-cli.js').remoteCliOf(hosts), census = rc ? rc.census(id) : {};   // B-69ec: what a start there was told of the same shell; the later answer of the two
    const where = { ...census }; for (const [p, w] of Object.entries(cliWhere)) if (!where[p] || !(Number(where[p].at) > Number(w.at))) where[p] = w;
    const facts = { ...out, cliWhere: where, acts }; kept.note(id, 'status', facts);
    return facts;
  }

  const agedOf = (l) => (l ? { ...l, age: Math.max(0, now() - l.at) } : null);
  /** what every machine of the list said last, in ONE answer and from memory: a page that opens asks nobody else for it, and stands in no line behind machines that take their time */
  const lastLooks = () => Object.fromEntries(hosts.list().map((h) => [h.id, Object.fromEntries(LOOKS.WHAT.map((w) => [w, agedOf(kept.last(h.id, w))]).filter(([, l]) => l))]));
  /** the three looks of Manage agents: `ask()`, kept where the machine answered. A look that fails hands the last one on beside its error (`last`) */
  async function look(req, res, what, ask, failed) {
    const id = String(req.params.id), had = () => agedOf(kept.last(id, what));
    try { const r = await ask(); if (what !== 'status') kept.note(id, what, r); return res.json(r); } catch (e) { return failed(res, e, had()); }
  }

  const key = (id, program) => `${id}|${program}`;
  const reasonOf = (e) => ({ ok: false, code: (e && e.code) || 'not-asked', error: String((e && e.message) || e).slice(0, 300) });
  const agentOf = async (id, by) => { hosts.get(id); return hosts.deviceBounded(id, 8000, { by }); };
  /** what taking a program off there would take */
  async function preview(id, program, { by } = {}) { try { return await (await agentOf(id, by)).programAct('preview', { program, name: names()[program] }, { by }); } catch (e) { return reasonOf(e); } }
  /** A PERSON'S PRESS: started there → { ok: true, started, since }, or the refusal by name (that machine's, its Hub automation's, no link). The end comes by the hub's push */
  async function start(id, program, act, { by, from = null } = {}) {   // (`by`: the person who pressed; nobody else starts one)
    if (!names()[program]) return { ok: false, code: 'no-cli' };
    if (running.has(key(id, program))) return { ok: false, code: 'update-running' };
    const mine = { act, since: now() }; running.set(key(id, program), mine);
    let r = null; try { r = await (await agentOf(id, by)).programAct('start', { program, act, from, name: names()[program] }, { by }); } catch (e) { r = reasonOf(e); }
    if (!r || !r.ok) { running.delete(key(id, program)); return r || { ok: false, code: 'not-asked' }; }
    log(`[machine-programs] ${id}: ${act === 'remove' ? 'taking off' : 'updating'} ${program}, by a person's press`);
    follow(id, program, act, r.run, mine, by).catch((e) => log(`[machine-programs] ${id}: the end of ${program} was not told (${(e && e.code) || 'error'})`));
    return { ok: true, started: true, since: mine.since };
  }
  async function follow(id, program, act, run, mine, by) {
    let answer = null;
    while (!answer && now() - mine.since < allMs) {
      try { const r = await (await agentOf(id, by)).programAct('wait', { run, waitMs: WAIT_MS }, { by }); if (r.lost) break; if (r.done) answer = r.answer; else if (!r.since) await nap(againMs); }
      catch (e) { if (e && e.code === 'host_not_found') break; await nap(againMs); }   // (its link is away: it goes on there, and is asked again)
    }
    // the agent there does not know the run any more, or did not come back: what stands there now is the machine's to say, and nothing is claimed
    if (!answer) answer = { ok: false, outcome: 'unread', ...(act === 'remove' ? { act } : {}) };
    running.delete(key(id, program)); kept.end(id, program, { act, ok: answer.ok === true, answer });
    broadcast({ type: 'cli-update', backend: program, host: id, act, since: mine.since, answer });
  }
  const nap = (ms) => new Promise((r) => { const t = setTimeout(r, ms); if (t.unref) t.unref(); });
  /** what runs there now, and how the last act on each program ended → { running, since, last } */
  const stateOf = (id) => { const its = [...running].filter(([k]) => k.startsWith(`${id}|`)).map(([k, v]) => [k.slice(String(id).length + 1), v.since]); return { running: its.map(([k]) => k), since: Object.fromEntries(its), last: kept.ends(id) }; };
  const state = () => Object.fromEntries(hosts.list().map((h) => [h.id, stateOf(h.id)]));
  return { status, look, lastLooks, preview, start, state, stateOf, names, looks: kept, forget: (id) => kept.forget(id) };
}

let one = null;
const install = (o) => (one = create(o));
const current = () => one;

module.exports = { create, install, current, ALL_MS };
