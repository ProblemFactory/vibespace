'use strict';
/**
 * ORCH — A CLAUDE TERMINAL ON A PAIRED MACHINE LEARNS ITS CONVERSATION FROM THAT MACHINE (row B-8656, part one, 主开发 r17851).
 * Its program writes the id into a lock file of its own there; this hub reads the locks of its own computer alone (src/claude-lock-capture.js), so such a terminal, unless it was opened by a Resume, showed no conversation for as long as it
 * ran: its Task Groups, what was ticked at its start, its saved settings waited for ever. That machine's agent answers it now (the op claude-own-conversation; the rule is src/claude-lock-rule.js on both sides).
 *
 *  · WHO: a Claude terminal behind a machine's agent that has no conversation yet, or shows still the one it was branched from. The question names the terminal and nothing else.
 *  · WHEN: one ladder A MACHINE, not a terminal: two seconds after a start, every six seconds for three minutes, then twice a minute for as long as one waits. All that wait there are asked in one step, and that machine reads its locks
 *    once for all of them. A program opened in a window begins the ladder anew.
 *  · THE ID IS TAKEN as on this computer (adoptCapturedId), and kept in the window's record. One that another window here holds is taken by nobody, and the journal says so once; one that a branch was made from is not the branch's.
 *  · TWO ANSWERS END THE ASKING for as long as that program lives: `no-procfs` (nobody can tell on that machine; one whose hello names no Linux is not asked at all) and `not-held` (its agent did not open this terminal, or holds it no more: the program went on while its link was away, or
 *    VibeSpace was started again; a terminal comes back to its held program without a word of whose it is). The window says it in Session Properties (`_idThere`; idThereWords), and the journal once a program.
 *    `not-held` is believed where a program was opened here before that question, else once it was the answer for UNHELD_MS: a terminal just made is not opened there yet.
 *  · AN AGENT WITHOUT THE OP is never asked, and the window says that too. Each step looks at the hello that its link holds (memory, nothing is sent), and one that knows the question by then is asked.
 *  · NOTHING IS WRITTEN HERE OF WHOSE IT IS (its start's own, or an older one): conversation-ops begunTold hears the answer that brought the id, and its settleBegun asks again (`beganBy` reads either) where that one did not tell.
 */
const LC = require('../claude-lock-capture.js'), { answerOf } = require('../claude-lock-rule.js');
const FIRST_MS = 2000, STEP_MS = 6000, BRISK = 30, REST_MS = 30000, RESTS = 150, SLOW_MS = 5 * 60 * 1000, UNHELD_MS = 75000;   // (a machine keeps an answer five seconds: asked sooner it would say the same)
const OP = 'claude-own-conversation';
/** why nobody asks any more → what the journal says of it (the page's words: src/lib/id-there-words.js) */
const ENDS = Object.freeze({ 'not-held': 'the agent there does not hold this terminal by its name (any more)', 'no-procfs': 'that machine has no process file system', 'agent-older': 'the agent there does not know the question yet' });
/** the two words of a window that has a place on its machine's ladder: it is asked · its agent is too old, until that machine's hello says otherwise */
const LOOKED = new Set(['waiting', 'agent-older']);

/** …for the live list, or undefined: Session Properties says it (src/lib/id-there-words.js) */
const shownOf = (s) => (s && Object.hasOwn(ENDS, s._idThere || '') ? s._idThere : undefined);
/** …and what a verb that needs the conversation's id is refused with (src/agent-routes.js), or null: not such a terminal */
const whyNoId = (s) => (!s || !s._idThere || LC.addressableId(s) ? null : s._idThere === 'waiting' ? 'VibeSpace is asking the machine of this terminal which conversation runs in it: try again in a minute'
  : `VibeSpace cannot tell which conversation runs in this terminal: ${ENDS[s._idThere] || 'its machine does not say'}. A conversation started in chat mode names its id itself`);

const waitDelay = (n) => (n <= 0 ? FIRST_MS : n <= BRISK ? STEP_MS : n <= RESTS ? REST_MS : SLOW_MS);
const there = (s) => LC.claudeRun(s) && s.mode !== 'chat' && !!s.host && s._agentdSession === true;
/** does this window wait for its conversation, and may that machine's agent know it */
const wants = (s) => there(s) && !s._nobody && (LC.liveForkPending(s) || !(s.claudeSessionId || s.backendSessionId));
/** …or it has one, or is nobody, and what its program runs NOW is asked once more: that is heard by the law of a window that went on (src/server/window-standing.js there) */
const looks = (s) => there(s) && !wants(s);

/** DID THE CONVERSATION IN THIS ANSWER BEGIN IN THAT WINDOW → true · false · null: not known. Its machine judged it against its own open of this terminal; where a restart goes on with what an earlier window's start owes, that one's open counts (startBeganThen, by the same
 *  machine's clock), and when the conversation's file was made is held against it here: nothing written yet is of now */
function beganBy(a, s) {
  const then = LC.startBeganThen(s); if (then === null) return typeof a.began === 'boolean' ? a.began : null;
  return Number(a.bornAt) > 0 ? Number(a.bornAt) >= then : a.began === true ? true : null;
}

/** that machine asked → its answer in its closed form, whatever its agent sent: an id that is none is «not read», a word nobody knows is dropped · null: none */
async function askThere(dm, id, after = 0) { const a = await dm.claudeOwnConversation(id, { after }); return a && typeof a === 'object' ? answerOf(a) : null; }

/** `D()` = conversation-ops' parts (activeSessions, deviceOf, keepStart, listChanged) · `openedSince(id, s)` → who hears when that machine opened this terminal · `begunTold(id, s, cid, began, keep)` = whose it is, where the answer says it, and `keep(its)` the write of both */
function create({ D, openedSince, begunTold, standing = () => require('./window-standing.js').current(), programsOpened = (s) => require('../codex-session-store.js').programsOpened(s), log = console, later = setTimeout, drop = clearTimeout, now = () => Date.now() }) {
  const machines = new Map(); let telling = false;   // host → { waits: Map(terminal id → { s, unheldAt, said, once? }), n, timer, air }; `once`: it has a conversation (looks), and is asked until one answer names what its program runs
  const live = (id, s) => { const all = D().activeSessions; return !!all && all.get(id) === s; }, stands = (id, s, once = false) => live(id, s) && (once ? looks(s) : wants(s));
  const linkOf = (host) => { try { return (typeof D().deviceOf === 'function' && D().deviceOf(host)) || null; } catch { return null; } };
  /** what that machine's hello says already: 'no-procfs' (no Linux: nobody can tell there) · 'agent-older' · null: it can be asked, or its hello is not here yet. Nothing is sent */
  const cannot = (dm) => { const info = typeof dm.helloInfo === 'function' ? dm.helloInfo() : null; return !info ? null : info.platform && info.platform !== 'linux' ? 'no-procfs' : Array.isArray(info.capabilities) && !info.capabilities.includes(OP) ? 'agent-older' : null; };
  /** THE LIST'S ONE NOTIFY POINT, handed here as `listChanged` (src/ws-handler.js): who may reach what is judged anew, the birth pass runs, the pages are told */
  const broadcastActiveSessions = () => { try { if (typeof D().listChanged === 'function') D().listChanged(); } catch (e) { log.warn(`[session] what a paired machine said of a terminal was not told to the pages (${(e && e.code) || 'an error'})`); } };
  function ends(id, w, why) {
    if (w.s._idThere === why) return;   // (said already)
    w.s._idThere = why;
    log.log(`[session] ${id}: which conversation its program runs on its machine cannot be told: ${ENDS[why]}; it is ${LOOKED.has(why) ? 'asked once that agent was updated' : 'not asked again while that program runs'}`);
  }
  /** the answer's id is this window's conversation from now on. Everybody hears it now, not at the end of the step (the others asked in it may take seconds), and once for all that one read of its link brought → true: taken · false: not this one's, or not now */
  function take(id, w, a) {
    const s = w.s, first = (k) => !w.said.has(k) && !!w.said.add(k);
    if (LC.liveForkPending(s) && a.cid === (s.claudeSessionId || s.backendSessionId)) { if (first('source')) log.log(`[session] ${id}: a branch whose program still runs the conversation it was made from: not taken, asked again`); return false; }
    if (LC.claimedLockIds(D().activeSessions, id).has(a.cid)) { if (first(a.cid)) log.log(`[session] ${id}: its machine names conversation ${a.cid}, which another window here holds: not taken`); return false; }
    const kept = LC.adoptCapturedId(s, a.cid); delete s._idThere;
    log.log(`[session] ${id}: conversation ${a.cid} adopted: its machine says that its own program runs it`);
    begunTold(id, s, a.cid, beganBy(a, s), (its) => { if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, { ...kept, ...its }, id); });
    standing().there(id, s, a);   // (…and when it was seen to run it: a branch of it is younger than that)
    tell();
    return true;
  }
  function tell() { if (!telling) { telling = true; setImmediate(() => { telling = false; broadcastActiveSessions(); }); } }
  /** ONE QUESTION, for whoever has one → the answer, in its closed form · { state: 'no-procfs' | 'agent-older' } by that machine's hello alone · null: its link is away, or no answer came, or the window ended or had a new program opened in it meanwhile: this answer is
   *  about the one before */
  async function once(id, s, { dm = linkOf(s.host), after = 0 } = {}) {   // `after`: when that machine looked last, where an answer from that look is none (src/server/window-standing.js farLook)
    const no = dm && cannot(dm); if (!dm || no) return no ? { state: no } : null;
    const opened = programsOpened(s), heard = openedSince(id, s); let a = null;
    try { a = await askThere(dm, id, after); } catch (e) { return e && e.code === 'host_needs_daemon' && live(id, s) ? { state: 'agent-older' } : null; }   // (a link that went away: the next step)
    if (!a || !live(id, s) || programsOpened(s) !== opened) return null;
    if (a.openedAt) heard(a.openedAt);
    return a;
  }
  /** one terminal asked: what is so of it now stands in its word (`_idThere`), or its id was taken */
  async function ask(dm, id, w) {
    const opened = programsOpened(w.s), a = await once(id, w.s, { dm }); if (!a || !stands(id, w.s, w.once)) return;
    if (w.once) { w.done = !!standing().there(id, w.s, a) || (a.state === 'own' ? !a.readAt : a.state === 'not-held' ? held(w, opened) : Object.hasOwn(ENDS, a.state)); return; }   // (no `readAt`: an agent of before that rule)
    if (a.state === 'agent-older') { ends(id, w, a.state); return; }
    if (a.state !== 'no-procfs') w.s._idThere = 'waiting';   // (its agent was too old until now)
    if (a.state === 'own') { w.unheldAt = 0; take(id, w, a); return; }
    if (a.state === 'no-procfs') { ends(id, w, a.state); return; }
    if (a.state !== 'not-held') {
      w.unheldAt = 0;
      if (a.state === 'ambiguous' && !w.said.has('two')) { w.said.add('two'); log.log(`[session] ${id}: two programs as near as each other in it hold a conversation each on its machine: none is taken`); }
      return;
    }
    if (held(w, opened)) ends(id, w, a.state);
  }
  /** is a «not-held» its last word */
  function held(w, opened) { w.unheldAt = w.unheldAt || now(); return opened > 0 || now() - w.unheldAt >= UNHELD_MS; }
  function next(host, m) {
    if (m.timer) drop(m.timer);
    m.timer = later(() => { m.timer = null; step(host, m).catch((e) => { log.warn(`[session] a paired machine could not be asked which conversations its terminals run (${(e && e.code) || 'an error'}); asked again`); if (machines.get(host) === m && !m.timer) next(host, m); }); }, waitDelay(m.n));
    if (m.timer && m.timer.unref) m.timer.unref();
  }
  /** one step for all that wait on that machine */
  async function step(host, m) {
    if (m.air) return;   // (the step that is out sets the next one)
    if (!D().activeSessions) { next(host, m); return; }   // (a start of the hub: nobody has handed its live windows over yet)
    for (const [id, w] of m.waits) if (w.once ? w.done || !stands(id, w.s, true) : !stands(id, w.s) || !LOOKED.has(w.s._idThere)) { m.waits.delete(id); if (!w.once && LOOKED.has(w.s._idThere)) delete w.s._idThere; }   // (it ended, or its conversation came by another road)
    if (!m.waits.size) { if (machines.get(host) === m) machines.delete(host); return; }
    m.air = true; const all = [...m.waits], shown = all.map(([, w]) => shownOf(w.s));
    try { const dm = linkOf(host); if (dm) await Promise.all(all.map(([id, w]) => ask(dm, id, w))); } finally { m.air = false; }
    if (all.some(([, w], i) => shownOf(w.s) !== shown[i])) broadcastActiveSessions();
    m.n++; next(host, m);
  }
  const onLadder = (id, s, once) => { let m = machines.get(s.host); if (!m) machines.set(s.host, m = { waits: new Map(), n: 0, timer: null, air: false }); m.waits.set(id, { s, unheldAt: 0, said: new Set(), ...(once ? { once } : {}) }); m.n = 0; if (!m.air) next(s.host, m); };
  /** this window waits for its conversation: asked from now on (once a window; anew where a program was opened in it) → true: it is asked, or will be */
  function arm(id, s) {
    if (!wants(s) || LOOKED.has(s._idThere)) return !!s && s._idThere === 'waiting';
    const was = shownOf(s), dm = linkOf(s.host), no = dm && cannot(dm);
    if (no) ends(id, { s }, no); else s._idThere = 'waiting';   // (known at once: what a start says of it to its page, `neverTold`, is said right after this)
    if (shownOf(s) !== was) tell();   // (a start of the hub has no list of its own to say it with)
    if (no === 'no-procfs') return false;
    onLadder(id, s, false); return !no;
  }
  /** A PROGRAM WAS OPENED IN IT on its machine (boot-restore dialProgramOpened): what was said of the one before it is over, and the first steps come from now. What its machine's hello says is so of any program: it stands, and was said */
  function programOpened(id, s) {
    if (looks(s)) { lookOnce(id, s); return; }   // (it holds a conversation: does the new program run that one)
    if (!wants(s) || !s._idThere) return;
    const was = shownOf(s), dm = linkOf(s.host); if (was && dm && cannot(dm) === was) return;
    delete s._idThere; const m = machines.get(s.host); if (m) m.waits.delete(id);
    arm(id, s); if (shownOf(s) !== was) tell();
  }
  const lookOnce = (id, s, back = false) => { standing().anew(id, s, { back }); onLadder(id, s, true); };
  /** …AND IT IS BACK, on the program its machine holds (after a lost link; boot-restore dialProgramBack) or in the list of a hub that was started again: its agent can be asked again, which finds that program by its holder's mark (r17919). What went on meanwhile is heard then */
  function programBack(id, s) { if (looks(s)) lookOnce(id, s, true); else if (wants(s) && s._idThere === 'not-held') programOpened(id, s); else arm(id, s); }
  return { arm, once, programOpened, programBack, waiting: () => [...machines].map(([host, m]) => [host, m.waits.size, m.n]) };
}

module.exports = { create, wants, looks, waitDelay, askThere, beganBy, shownOf, whyNoId, ENDS, UNHELD_MS };
