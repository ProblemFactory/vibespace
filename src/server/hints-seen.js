'use strict';
/**
 * THE HINTS BESIDE A CHAT'S BOX THAT A PERSON HAS PUT AWAY (row B-5e94, 主开发 r18767): one memory of it, the hub's, so a ✕ counts on every device and after a reload. It is kept with the live session
 * (`_hintsSeen`, in its record as `hintsSeen`), and every page gets what is left to draw with the list of live sessions. Nothing here ends or changes what a hint speaks of.
 *  - THE OPEN STEP of the agent's list («Drawing the chart (3/7)»). `step` {how, sig}: the list of that content is not shown. 'seen': its ✕ was pressed · 'old': the turn that wrote it is over and the next one has begun without
 *    touching it. THE AGENT'S NEXT WRITE OF ITS LIST TAKES THE MARK AWAY, for then it is news. What is read again after a start of the hub, what its program plays back at a resume, or what comes in late, is no write: there the content
 *    alone decides (`sig`, a digest, no words). A helper's list is none of this chat's. WHAT THIS HUB KNOWS OF A LIST MAY BE A PART OF IT (a program that keeps it task by task says one task at a time, and what came before a start of the hub is
 *    not heard again), so nothing here goes by how much of it is done.
 *  - WHAT WAITS FOR THE CONVERSATIONS BEFORE A CLEAR. `before` {id: n}: that many waited there when the line was put away, or when that conversation was opened. More than that is news; fewer lowers the number, none takes it away.
 * The other two have their owner elsewhere: the damaged list and a notice nobody can place are the stash's (./conversation-deliver.js tornSeen, putAway); this file has their one door for a person's press.
 */
const crypto = require('node:crypto');
const LATE = require('../record-lateness.js');
const { pressBearer } = require('../write-origin.js');
const { PREVIEW_MAX } = require('../stash-summary.js');

const CROSS_MS = 10 * 1000;   // a press was on its way for so long at the most
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** what a record holds, or {}: a record is read as it lies on the disk */
const stateOf = (s) => (s && plain(s._hintsSeen) ? s._hintsSeen : {});
const stepOf = (s) => { const x = stateOf(s).step; return plain(x) && (x.how === 'seen' || x.how === 'old') ? x : null; };
/** a list by its content: the same steps at the same marks. A digest, for it goes into the session's record */
const sigOf = (todos) => crypto.createHash('sha1').update(JSON.stringify((todos || []).map((x) => [String((x && (x.content || x.step)) || ''), String((x && x.status) || '')]))).digest('hex').slice(0, 16);

let now0 = null;   // the hub's one (server.js), for the writers that have no handle on it
/** `save(session)`: its `_hintsSeen` into the session's record (session-stdout.js patchSessionMeta) · `inRing(session)`: a line that an attach plays again is read this moment · `getDeliver`: the stash's owner · `keptOf(session)`: the record of that conversation's run before (boot-restore.js keptRecordOf) */
function create({ activeSessions, save = () => { }, broadcastSessions = () => { }, inRing = () => false, getDeliver = () => null, cidOf = () => null, keptOf = () => null, now = Date.now } = {}) {
  function put(s, part) {
    const next = { ...stateOf(s), ...part }, full = plain(next.before) ? Object.entries(next.before).filter(([, n]) => Number(n) > 0) : []; if (full.length) next.before = Object.fromEntries(full); else delete next.before;
    if (!next.step) delete next.step;
    s._hintsSeen = Object.keys(next).length ? next : null; save(s);
  }
  /** is what is read now a line of long ago (played again by an attach, or late behind a stalled way)? */
  const again = (s) => { if (inRing(s)) return true; try { return !!s._recordClock && LATE.verdictOfClock(s._recordClock, { remote: !!s.host }).verdict === 'late'; } catch { return false; } };

  /** what the agent of a conversation wrote last, in this run of it: when, how many steps, and how many of them done */
  const wrote = new WeakMap(), countOf = (todos) => ({ total: todos.length, done: todos.filter((x) => x && x.status === 'completed').length });
  /** the agent wrote its list (session-stdout.js updateSessionTodos: the one place for every program). `helper`: one of its helpers did, and the page of this chat draws no list of theirs · `replay`: its program plays a conversation back */
  function touched(s, todos, { helper = false, replay = false } = {}) {
    if (helper) return;
    s._todoSig = sigOf(todos); if (replay || again(s)) return;
    wrote.set(s, { at: now(), ...countOf(todos) }); if (stepOf(s)) put(s, { step: null });
  }
  /** a turn of conversation `cid` began (the ladder's one word of it for every program: conversation-deliver.js onTurnStarted) */
  function turnBegan(cid) { for (const s of activeSessions.values()) if (s && cid && (s.backendSessionId === cid || s.claudeSessionId === cid)) getsOld(s); }
  /** …so its list is of a turn before. A run that began here and has written none has none */
  function getsOld(s) {
    if (again(s) || stepOff(s) || (s._todoSig == null && s._bornHere === true)) return;
    put(s, { step: { how: 'old', sig: s._todoSig || null } }); broadcastSessions();
  }
  /** A RESUME IS THE SAME CONVERSATION in a new window, whatever its program: what was put away in its run before stays so, unless this run has written or put away something meanwhile. Asked once a window that this hub started (`_bornHere` false);
   *  behind a start of the hub its own record says it */
  const asked = new WeakSet();
  function carry(s) {
    if (s._bornHere !== false || asked.has(s) || s._forkRequested || s._hintsSeen || !cidOf(s)) return; asked.add(s);
    Promise.resolve(keptOf(s)).then((m) => { if (!m || !plain(m.hintsSeen) || s._hintsSeen || wrote.has(s)) return; put(s, m.hintsSeen); broadcastSessions(); }).catch(() => { });
  }
  /** is the open step not to be drawn? (the live row's `todoOff`) */
  function stepOff(s) { carry(s); const x = stepOf(s); return !!x && (!x.sig || !s._todoSig || x.sig === s._todoSig); }

  /** `n` things wait now for `id`, a conversation this window went on from → may the line say so? (stash-handover.js waitsBefore asks it, only where the whole of it is counted) */
  function saysBefore(s, id, n) {
    const had = Number((plain(stateOf(s).before) ? stateOf(s).before : {})[id]) || 0; if (!had) return n > 0;
    if (n < had) put(s, { before: { ...stateOf(s).before, [id]: n } });
    return n > had;
  }

  /** did the agent write again behind the list that a page showed ({ done, total }), while the press was on its way? More steps than it showed, or as many with others done. (Fewer may be a part of it, and say nothing) */
  const behind = (s, shown) => { const w = wrote.get(s), total = Number(shown && shown.total), done = Number(shown && shown.done); return !!w && now() - w.at < CROSS_MS && total > 0 && done >= 0 && (w.total > total || (w.total === total && w.done !== done)); };
  const gone = { ok: false, code: 'no_session', error: 'no such conversation here' };
  /** a person's press → { ok }. `what`: 'step' (`shown`: { done, total } of the list it showed; one that came behind it is not put away: `moved`) · 'before' (`seen`: [{ id, n }], what the page showed) · 'damaged' ·
   *  'placeless' (`upTo`: the newest it showed, `n`: how many; Details shows PREVIEW_MAX and no more) */
  function press(id, { what, seen, shown, upTo, n: many } = {}) {
    const s = activeSessions.get(String(id)); if (!s) return gone;
    if (what === 'step' && behind(s, shown)) return { ok: true, moved: true };
    if (what === 'step') put(s, { step: { how: 'seen', sig: s._todoSig || null } });
    else if (what === 'before') {
      const its = (Array.isArray(seen) ? seen : []).slice(0, 50).filter((x) => x && typeof x.id === 'string' && x.id.length <= 200 && Number(x.n) > 0); if (!its.length) return { ok: false, code: 'nothing_named', error: 'no conversation was named' };
      put(s, { before: { ...stateOf(s).before, ...Object.fromEntries(its.map((x) => [x.id, Number(x.n)])) } });
    } else if (what === 'damaged') { const d = getDeliver(); if (!d) return gone; d.tornSeen(); }
    else if (what === 'placeless') { const d = getDeliver(), cid = cidOf(s); if (!d || !cid) return gone; const n = d.putAway(cid, { upTo: Number(upTo), most: Number(many) > 0 ? Math.min(Number(many), PREVIEW_MAX) : PREVIEW_MAX }); return n ? { ok: true, n } : { ok: false, code: 'nothing_there', error: 'no such notice waits here any more' }; }
    else return { ok: false, code: 'unknown_hint', error: 'no such hint' };
    broadcastSessions(); return { ok: true };
  }
  /** a PERSON's page alone: every bearer is refused, as at the strip beside it (./stash-handover.js); it starts no turn and spends nothing */
  function register(app) {
    app.post('/api/sessions/:id/hints/put-away', (req, res) => {
      try {
        if (pressBearer(req.headers)) return res.status(403).json({ error: 'the person’s hints — not an agent route', code: 'agent_forbidden' });
        const r = press(req.params.id, req.body || {}); return res.status(r.ok ? 200 : r === gone ? 404 : 400).json(r);
      } catch (e) { return res.status(500).json({ error: (e && e.message) || String(e) }); }
    });
  }
  return (now0 = { touched, turnBegan, stepOff, saysBefore, press, register });
}

module.exports = { create, sigOf, current: () => now0 };
