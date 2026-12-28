'use strict';
/**
 * THE LINE OF A CONVERSATION THAT A DELIVERY STARTED AGAIN, AND ITS END (row B-ae0a, 主开发 r18732). Every such start is SEEN (the manager design's piece 7, rule 3): the hub keeps the fact on the live
 * session (`_resumedBy`, in memory, the session's life; set by ./delivery-wake.js), and each page of the conversation draws it above its box (src/lib/resumed-line.js). Seen is not standing for good:
 *  - `seen` {at, how} is a mark BESIDE the fact, never its end: whoever reads the fact still has what it says. The pages hide a line that bears it, all of them and after a reload.
 *  - WHAT SETS IT: a person's press on its ✕ ('press') · the person's next message from the conversation's own window, on whichever device ('message', src/ws-handler.js: the box, and «Send again» on a message there; who writes there has
 *    seen it; what an agent, a job, a schedule or a reply from For you sends is not written there) · for a line that says that something still WAITS (`refused`), that it was handed over ('handed').
 *    Such a line a message does not take while it is so: that message's own turn hands it over, and then it goes.
 *  - EVERY NAME: the line cuts them at three and counts the rest; `items` has each job, schedule and message group once, by its id, and `detailsOf` says what each is NOW, for the sheet a press opens.
 *  - A CLEARED JOB's NAME leaves the line too (`cleared`, called by the clear's own door as every copy of its words is: conversation-deliver.js registerRedactor).
 */
const D = require('../delivery-wake.js');
const { CLEARED_TEXT } = require('../record-clear.js');
const { pressBearer } = require('../write-origin.js');

/** What a start delivers, each once: a job or a schedule by its id, a message group by its id and who wrote there. PURE. `entry` = the owed wake (its `metas`: a job's {jobId, jobName}, an agent's message's {gid,
 *  fromName}) with whoever rides it: its hand-over is the one turn that carries them all. A message kept from before its mark had the sender's name takes the wake's own, where that can be of no other group */
function itemsOf(entry) {
  const out = [], had = new Set();
  for (const e of entry ? [entry, ...(Array.isArray(entry.riders) ? entry.riders : [])] : []) {
    const metas = (Array.isArray(e.metas) ? e.metas : e.meta ? [e.meta] : []).filter((m) => m && (m.jobId || m.gid)), one = new Set(metas.map((m) => m.gid).filter(Boolean)).size === 1;
    for (const m of metas) {
      const kind = m.jobId ? 'job' : 'group', id = String(m.jobId || m.gid), name = String((m.jobId ? m.jobName : m.fromName || (one && e.fromName)) || ''), key = kind === 'job' ? id : `${id} ${name}`;
      if (!had.has(key)) { had.add(key); out.push({ kind, id, name }); }
    }
  }
  return out;
}

/** The line a session shows next. A start whose first hand-over was refused is offered again by the hub itself, and says then what it delivered: one that a person has seen meanwhile stays
 *  closed; one that went by itself was seen by nobody, and the new line stands */
const next = (was, line) => (was && was.seen && was.seen.how !== 'handed' && line ? { ...line, seen: was.seen } : line);

/** Does what the line says is waiting still wait? `stash` = the conversation's `stash` fact now (./stash-handover.js summaryFor): something as old as the line, or something that could not be read, or that cannot be judged now and could be when the line was set (`kept0`).
 *  `back`: may a line that went come back? Only for what is there and as old as it */
const BACK_MS = 10 * 60 * 1000;   // how long a line that went because nothing waited comes back, should its words come back (a frame that was handed back, a claim that ended)
const stillWaits = (line, stash, back = false) => !!stash && ((!back && (!!stash.stashUnread || Number(stash.kept) > (line.kept0 || 0))) || (Number(stash.count) > 0 && !(Number(stash.oldestAt) > Number(line.at))));

let now0 = null;   // the hub's one (server.js), for the doors that have no handle on it
function create({ activeSessions, stashOf = () => null, getJobs = () => null, getGroups = () => null, broadcastSessions = () => { }, now = () => Date.now() } = {}) {
  const lineOf = (s) => (s && s._resumedBy && typeof s._resumedBy === 'object' ? s._resumedBy : null);
  function mark(line, how) { line.seen = { at: now(), how }; }
  /** what waited is looked at anew, for a line that says so: once it was there and is not any more, it was handed over */
  function look(s, line) {
    const back = !!line.seen && line.seen.how === 'handed' && now() - line.seen.at < BACK_MS; if (!line.refused || (line.seen && !back)) return;
    const stash = stashOf(s); if (line.kept0 === undefined) line.kept0 = Number(stash && stash.kept) || 0;
    if (stillWaits(line, stash, back)) { line.waits = true; if (back) delete line.seen; } else if (line.waits) { line.waits = false; mark(line, 'handed'); }
  }
  /** the fact as the pages get it, with each list of the live sessions (server.js activeSessionsPayload): without the names behind the third, which are asked for by a press */
  function factOf(s) {
    const line = lineOf(s); if (!line) return null;
    look(s, line);
    const { items, waits, kept0, ...said } = line; return said;
  }
  /** `at` = the line that was pressed: a page that still shows the one before takes no newer one away → { ok, seen } */
  function press(id, at) {
    const line = lineOf(activeSessions.get(String(id)));
    if (!line) return { ok: false, code: 'no_line', error: 'this conversation has no such line' };
    if (Number(at) !== Number(line.at)) return { ok: true, seen: false };
    if (!line.seen || line.seen.how === 'handed') { mark(line, 'press'); broadcastSessions(); }   // (one that has just gone by itself does not come back after this)
    return { ok: true, seen: true };
  }
  /** a person sent a message from the conversation's own box */
  function spoke(id) {
    const s = activeSessions.get(String(id)), line = lineOf(s); if (!line || line.seen) return;
    look(s, line); if (line.seen || (line.refused && line.waits)) return;
    mark(line, 'message'); broadcastSessions();
  }
  /** one of `items` as it is now → its name, and what a press on it may open: `state` 'here' · 'cleared' (a person cleared its content) · 'gone' (it is in no list any more) */
  function itemNow(x) {
    if (x.kind === 'group') { let g = null; try { const ge = getGroups(); g = ge && typeof ge.get === 'function' ? ge.get(x.id) : null; } catch { return { ...x, state: 'here' }; } return { ...x, name: x.name || (g && g.name) || '', state: g ? 'here' : 'gone' }; }   // (a list that is not read now says nothing of it: its window will)
    let jm = null, job = null, read = false;
    try { jm = getJobs(); job = jm.jobs.get(x.id) || jm.archivedById(x.id); read = !jm.heldReason() && !jm.archiveHeld(); } catch { read = false; }
    if (x.name === CLEARED_TEXT || (job && job.clearedAt)) return { ...x, name: CLEARED_TEXT, state: 'cleared' };
    return { ...x, name: (job && jm.labelOf(job)) || x.name, state: job || !read ? 'here' : 'gone' };
  }
  /** all of it, for the sheet → { ok, line, items }. An ended job may stand in the archive alone, whose first read is waited for off the loop */
  async function detailsOf(id) {
    let first = lineOf(activeSessions.get(String(id))), jm = null; try { jm = getJobs(); } catch { }
    if (first && jm && (first.items || []).some((x) => x.kind === 'job' && !jm.jobs.has(x.id))) { try { await jm.archiveRead(); } catch { } }
    const s = activeSessions.get(String(id)), line = lineOf(s);
    return line ? { ok: true, line: factOf(s), items: (line.items || []).map(itemNow) } : { ok: false, code: 'no_line', error: 'this conversation has no such line' };
  }
  /** the content of these jobs was cleared: their names leave the lines that hold them */
  function cleared(jobIds) {
    const ids = new Set((Array.isArray(jobIds) ? jobIds : []).map(String)); let any = false;
    for (const s of ids.size ? activeSessions.values() : []) {
      const line = lineOf(s), its = line && Array.isArray(line.items) ? line.items.filter((x) => x.kind === 'job' && ids.has(x.id) && x.name !== CLEARED_TEXT) : []; if (!its.length) continue;
      for (const x of its) x.name = CLEARED_TEXT;
      line.params = { ...line.params, what: D.shownNames(line.items.map((x) => x.name), line.items.length) }; any = true;
    }
    if (any) broadcastSessions();
    return any;
  }
  /** a PERSON's page alone: every bearer is refused, as at the strip beside it (./stash-handover.js); neither act starts a turn or spends anything */
  function register(app) {
    const door = (fn) => async (req, res) => {
      try {
        if (pressBearer(req.headers)) return res.status(403).json({ error: 'the person’s line — not an agent route', code: 'agent_forbidden' });
        const r = await fn(req); res.status(r.ok ? 200 : 404).json(r);
      } catch (e) { res.status(500).json({ error: (e && e.message) || String(e) }); }
    };
    app.get('/api/sessions/:id/resumed-by', door((req) => detailsOf(req.params.id)));
    app.post('/api/sessions/:id/resumed-by/seen', door((req) => press(req.params.id, (req.body || {}).at)));
  }
  return (now0 = { factOf, press, spoke, detailsOf, cleared, register });
}

module.exports = { create, itemsOf, next, stillWaits, current: () => now0 };
