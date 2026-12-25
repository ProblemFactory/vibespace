'use strict';
/**
 * B-69a7 — THE HUB'S HALF of «what a stopped turn's command tool left running» (src/left-behind.js reads; this file asks and
 * answers). ONE read when a person's Stop SETTLES (claude-stream-json: the CLI's idle while `_stopAskedAt` is set) — never a loop:
 * this machine through src/left-behind.js (the hub's own records — src/proc-identity.js keptOut — held out; THIS conversation's
 * own chain KNOWN BY RECORD: the wrapper's own meta `<buffers>/<id>.json` (`pid`, `childPid` — the file the pid refresh reads),
 * the recorded CLI pid; the pty beside them, never proof alone — unknown ⇒ «could not be read», nothing named, no door), a
 * paired machine through the device agent's READ-ONLY op (asked only of an agent that says it has it; the conversation's
 * keeper sid names its record there). THE TURN'S START is the later of the hub's input stamps and the instant the CLI's own
 * init opened the turn (session-brain `_turnBy.at`); neither known ⇒ «could not be read». Said ONCE in the conversation (a meta
 * line); nothing said when nothing is left; «could not be read» is said once per conversation and reason, never at every Stop.
 * THE END DOOR (this machine; a paired machine's agent runs the same press as its act left-behind-end — B-69a7 (b)): a PERSON's press (the owner's page
 * verdict at the socket's handshake, ws-handler `_personPage` — anything else refused by name) on ONE said line (its `at`; a
 * later Stop never replaces an earlier line's list), each listed pid read AGAIN at the press with the scan's own bound (the same
 * start time, not under anything the hub holds NOW, still this conversation's mark and no job's), then endListed's own end —
 * src/proc-identity.js endTree on Linux, src/left-behind.js endPs on macOS (B-69a7 (c): async, its lstart read again at each
 * signal) — the pid alone (never a group), judged again at the signal, SIGTERM then SIGKILL — and says what ended, what still
 * runs, what the hub or a job holds now, what could not be read again (kept listed for another press) — the whole press under
 * ONE deadline. A press that does not finish is said and keeps its list; one press at a time on a line.
 */
const path = require('path');
const LB = require('../left-behind.js');
const PI = require('../proc-identity.js');
const { turnStartOf } = require('../stop-nudge.js');

const LISTS = 4;   // the End lists a conversation keeps (one per said line, newest last)
const BUFFERS = path.join(__dirname, '..', '..', 'data', 'session-buffers');   // the wrapper's own meta (server.js BUFFERS_DIR)
const SAID = new WeakMap();   // conversation → the «could not be read» reasons already said to it
const PRESSING = new WeakMap();   // conversation → the lines (`at`) whose press is running now
const markOf = (id) => `CLAUDE_WEBUI_SESSION_ID=${id}`;
const nameOfHost = (hosts, id) => { try { const h = hosts && typeof hosts.get === 'function' ? hosts.get(id) : null; return (h && h.name) || String(id); } catch { return String(id); } };
/** A WALL-CLOCK STEP SINCE THE TURN OPENED (主开发 r274 / r541): the hub's wall clock minus its monotonic one (against its time
 *  origin), sampled when the turn opened (session-brain setTurnBy → `_turnBy.step`) and now. Their difference is the step a clock
 *  set DURING the turn made — taken out of the turn's age, so the birth-time cut (src/left-behind.js: the kernel's btime, derived
 *  from the wall clock at each read) names the turn's own start: a forward step no longer lists an earlier turn's process as this
 *  turn's, a backward one no longer hides this turn's. A turn with no sample (an older record) is aged as before. */
const wallStepNow = () => Math.round(Date.now() - (performance.timeOrigin + performance.now()));
function stepSince(session, nowStep) { const s = session && session._turnBy && session._turnBy.step; return Number.isFinite(s) && Number.isFinite(nowStep) ? nowStep - s : 0; }
/** the start of the turn that stopped: the later of the input stamps and the CLI's own opening of the turn — or null */
function startOf(session) {
  const a = turnStartOf(session) || 0, b = Number(session && session._turnBy && session._turnBy.at) || 0;
  return Math.max(a, b) || null;
}
const pidOk = (p) => Number.isInteger(p) && p > 1;
const ptyOf = (session) => [Number(session && session.pty && session.pty.pid)].filter(pidOk);
const recordedOf = (session) => [Number(session && session._childPid)].filter(pidOk);
const recordFileOf = (buffersDir, id) => { const root = path.resolve(buffersDir), f = path.resolve(root, `${id}.json`); return path.dirname(f) === root ? f : null; };
/** «could not be read» once per conversation and reason — when it is ALL the line would say; beside named rows the caveat is
 *  always carried (a partial list never reads as a whole one) → the reasons to say now (and now marked said) */
function fresh(session, reasons, withRows) {
  const s = SAID.get(session) || new Set();
  SAID.set(session, s);
  const out = reasons.filter((r) => r && (withRows || !s.has(r)));
  for (const r of out) s.add(r);
  return out;
}

/** after a person's Stop settled: read once, say once → the said line's data (null when nothing was said) */
async function afterStop(session, id, { broadcastToSession, hosts = null, read = LB.leftBehind, now = Date.now, buffersDir = BUFFERS, wallStep = wallStepNow } = {}) {
  if (!session || !id || typeof broadcastToSession !== 'function') return null;
  const started = startOf(session), mark = markOf(id);
  const ageOf = () => Math.max(0, now() - started - stepSince(session, wallStep()));   // the turn's age with a step made during it taken out
  let r;
  if (!started) r = { unread: 'no-turn-start' };
  else if (session.host) {
    const ageMs = ageOf(), sid = typeof session.keeperSid === 'string' && /^[\w-]+$/.test(session.keeperSid) ? session.keeperSid : null;
    try {
      const dm = hosts && typeof hosts.deviceBounded === 'function' ? await hosts.deviceBounded(session.host, 6000) : null;
      r = dm && typeof dm.leftBehind === 'function' ? await dm.leftBehind({ mark, ageMs, sid }) : { unread: 'no-agent-op' };
    } catch (e) { r = { unread: /lacks left-behind/.test(String(e && e.message)) ? 'no-agent-op' : e && e.code === 'hosts-unread' ? 'hosts-unread' : 'machine-unreachable' }; }   // the B-f276 stores chain: a HELD machines list is its own reason — VibeSpace cannot read its record of the machine, never «unreachable»
  } else {
    const own = [...recordedOf(session), ...ptyOf(session)], file = recordFileOf(buffersDir, id);
    r = await read({ mark, ageMs: ageOf(), keep: PI.keptOut(own), own: ptyOf(session), recordPids: recordedOf(session), records: file ? [file] : [] });
  }
  const left = Array.isArray(r && r.left) ? r.left : [], kept = Array.isArray(r && r.kept) ? r.kept : [], jobs = Array.isArray(r && r.jobs) ? r.jobs : [];
  const n = Math.max(0, Number(r && r.scan && r.scan.unreadable) || 0);
  const said = fresh(session, [(r && r.unread) || (r && r.scan && r.scan.cut ? 'cut' : null), n > 0 ? 'unreadable' : null], left.length + kept.length + jobs.length > 0);
  const unread = said.find((x) => x !== 'unreadable') || null, unreadable = said.includes('unreadable') ? n : 0;
  if (!left.length && !kept.length && !jobs.length && !unread && !unreadable) return null;
  // the door: this machine; a paired machine whose agent says it ends a press's rows (canEnd — B-69a7 (b)); never on a read that says it could not
  const at = now(), door = left.length > 0 && !(r && r.unread) && (!session.host || (r && r.canEnd === true));
  if (door) {
    const lists = (Array.isArray(session._leftBehind) ? session._leftBehind : []).concat([{ at, mark, rows: left.map((x) => ({ pid: x.pid, start: x.start, comm: x.comm })) }]);
    session._leftBehind = lists.slice(-LISTS);
  }
  const names = (l) => l.map((x) => ({ pid: x.pid, comm: x.comm }));
  const data = { at, left: names(left), kept: names(kept), jobs: names(jobs), machine: session.host ? nameOfHost(hosts, session.host) : null, door, unread, unreadable };
  // B-69a7 (d): the said line is KEPT (at most LISTS, newest last) — a page that reloads is sent it again with its attach
  session._leftBehindLines = (Array.isArray(session._leftBehindLines) ? session._leftBehindLines : []).concat([data]).slice(-LISTS);
  try { broadcastToSession(session, id, { type: 'msg', sessionId: id, op: 'meta', subtype: 'left-behind', data }); } catch { }
  return data;
}
/** B-69a7 (d): the lines a page that ATTACHES draws again (a reload) — each as it was said, its door only while its End list is
 *  still here (a line whose press ended everything it named is no longer kept) */
function linesOf(session) {
  const lines = session && Array.isArray(session._leftBehindLines) ? session._leftBehindLines : [];
  const lists = session && Array.isArray(session._leftBehind) ? session._leftBehind : [];
  return lines.map((d) => ({ ...d, door: !!d.door && lists.some((l) => l && Number(l.at) === Number(d.at)) }));
}

/** THE END DOOR: a person's press on the line said at `at` → {ok, ended: [comm], still: [comm], gone: n, unread: n} | {ok: false, reason} */
async function endLeft(session, { by = null, at = null, end = null /* endListed's own: proc-identity endTree on Linux, the async endPs on macOS (B-69a7 (c)) */, still = LB.stillLeft, graceMs = 3000, hosts = null, platform = process.platform } = {}) {
  if (!by || by.kind !== 'human') return { ok: false, reason: 'not-the-person' };
  if (!session) return { ok: false, reason: 'stopped' };
  const lists = Array.isArray(session._leftBehind) ? session._leftBehind : [];
  const lb = lists.find((l) => l && Number(l.at) === Number(at)) || null;
  if (!lb || !Array.isArray(lb.rows) || !lb.rows.length) return { ok: false, reason: 'nothing-listed' };
  const setList = (rows) => {   // this line's list: kept (rows left to end) or gone; the other lines' lists untouched
    const others = (Array.isArray(session._leftBehind) ? session._leftBehind : []).filter((l) => l !== lb);
    const next = (rows.length ? others.concat([{ ...lb, rows }]).sort((a, b) => a.at - b.at) : others).slice(-LISTS);
    session._leftBehind = next.length ? next : null;
  };
  const running = PRESSING.get(session) || new Set();
  PRESSING.set(session, running);
  if (running.has(lb.at)) return { ok: false, reason: 'already-pressed' };   // one press at a time on a line, said
  running.add(lb.at);
  try {
    let r;
    if (session.host) {
      // B-69a7 (b): ON A PAIRED MACHINE the press is a device act its own agent runs (op left-behind-end: the same endListed there,
      // its own records held out), asked only of an agent that names it. Every way it does not happen keeps the list and is said by
      // name: the machine not reachable now (unreachable), the hub's machines list held (hosts-unread), an agent without the op
      // (paired-machine — the list dropped: the page drops its door), the machine's own allow list (machine-refused: its `run` flag
      // off — or the hub's own act gate: stage 'gate'), a presser's name the send point refuses (not-the-person), no connect
      // (stage 'connect': unreachable), the agent no longer knowing the conversation's own chain (own-unknown — dropped too),
      // anything else, a link lost mid-press included (press-failed: it may have ended some). END_ROWS rows a press; the rest stay listed
      const sid = typeof session.keeperSid === 'string' && /^[\w-]+$/.test(session.keeperSid) ? session.keeperSid : null;
      let dm = null, held = null;
      try { dm = hosts && typeof hosts.deviceBounded === 'function' ? await hosts.deviceBounded(session.host, LB.PRESS_MS * 2, { by: by.actBy }) : null; } catch (e) { dm = null; held = e && e.code === 'hosts-unread' ? 'hosts-unread' : null; }
      if (!dm) { setList(lb.rows); return { ok: false, reason: held || 'unreachable' }; }
      if (typeof dm.leftBehindEnd !== 'function') { setList([]); return { ok: false, reason: 'paired-machine' }; }
      const ask = lb.rows.slice(0, LB.END_ROWS), rest = lb.rows.slice(LB.END_ROWS);
      let a;
      try { a = await dm.leftBehindEnd({ mark: lb.mark, rows: ask, sid, by: (by && by.actBy) || 'human:local' }); }
      catch (e) {   // a press that never travelled says so by its own name (nothing was sent, nothing ended) — 主开发 r1056 2
        const c = e && e.code, st = e && e.stage, old = c === 'host_needs_daemon';
        setList(old ? [] : lb.rows);
        return { ok: false, reason: old ? 'paired-machine' : c === 'op-not-allowed' ? 'machine-refused' : c === 'act_without_by' ? 'not-the-person' : st === 'connect' ? 'unreachable' : st === 'gate' ? 'machine-refused' : 'press-failed' };
      }
      if (!a || a.ok !== true) { const why = a && a.reason === 'own-unknown' ? 'own-unknown' : a && (a.reason === 'nothing-listed' || a.reason === 'no-mark') ? 'nothing-listed' : 'press-failed'; setList(why === 'press-failed' ? lb.rows : []); return { ok: false, reason: why }; }
      const back = (Array.isArray(a.unreadRows) ? a.unreadRows.filter((x) => ask.some((y) => Number(y.pid) === Number(x.pid) && Number(y.start) === Number(x.start))) : []).concat(rest);
      r = { ended: Array.isArray(a.ended) ? a.ended.map(String) : [], still: Array.isArray(a.still) ? a.still.map(String) : [], gone: Number(a.gone) || 0, held: Number(a.held) || 0, unread: back.length, unreadRows: back };
    } else {
      const own = [...recordedOf(session), ...ptyOf(session)];
      const keep = PI.keptOut(own).concat(own.map((p) => [p, 0]));   // what the hub holds NOW, and the conversation's own
      r = await LB.endListed({ rows: lb.rows, mark: lb.mark, keep, still, end, graceMs, platform });   // THE PRESS's one implementation (the device runs it too)
    }
    setList(r.unreadRows.length ? r.unreadRows : []);   // what could not be read again stays listed for another press
    if (!r.unreadRows.length && Array.isArray(session._leftBehindLines)) session._leftBehindLines = session._leftBehindLines.filter((d) => Number(d.at) !== Number(lb.at));   // (d) nothing left of it to tell a reload
    return { ok: true, ended: r.ended, still: r.still, gone: r.gone, held: r.held, unread: r.unread };
  } catch {
    setList(lb.rows);   // a press that did not finish vouches for nothing: the list is kept (a second press re-checks every row), said
    return { ok: false, reason: 'press-failed' };
  } finally { running.delete(lb.at); }
}

module.exports = { afterStop, endLeft, linesOf, markOf, startOf };
