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
 *    VibeSpace was started again; a terminal comes back to its held program without a word of whose it is). So does an agent without the op, which is never asked. The window says it in Session Properties (`_idThere`; idThereWords).
 *    `not-held` is believed where a program was opened here before that question, else once it was the answer for UNHELD_MS: a terminal just made is not opened there yet.
 *  · NOTHING IS WRITTEN HERE OF WHOSE IT IS (its start's own, or an older one): conversation-ops begunTold hears the answer that brought the id, and its settleBegun asks again (`beganBy` reads either) where that one did not tell.
 */
const LC = require('../claude-lock-capture.js'), { answerOf } = require('../claude-lock-rule.js');
const FIRST_MS = 2000, STEP_MS = 6000, BRISK = 30, REST_MS = 30000, UNHELD_MS = 75000;   // (a machine keeps an answer five seconds: asked sooner it would say the same)
const OP = 'claude-own-conversation';
/** why nobody asks any more → what the journal says of it (the page's words: src/lib/id-there-words.js) */
const ENDS = Object.freeze({ 'not-held': 'the agent there does not hold this terminal by its name (any more)', 'no-procfs': 'that machine has no process file system', 'agent-older': 'the agent there does not know the question yet' });

/** …for the live list, or undefined: Session Properties says it (src/lib/id-there-words.js) */
const shownOf = (s) => (s && Object.hasOwn(ENDS, s._idThere || '') ? s._idThere : undefined);
/** …and what a verb that needs the conversation's id is refused with (src/agent-routes.js), or null: not such a terminal */
const whyNoId = (s) => (!s || !s._idThere || LC.addressableId(s) ? null : s._idThere === 'waiting' ? 'VibeSpace is asking the machine of this terminal which conversation runs in it: try again in a minute'
  : `VibeSpace cannot tell which conversation runs in this terminal: ${ENDS[s._idThere] || 'its machine does not say'}. A conversation started in chat mode names its id itself`);

const waitDelay = (n) => (n <= 0 ? FIRST_MS : n <= BRISK ? STEP_MS : REST_MS);
/** does this window wait for its conversation, and may that machine's agent know it */
const wants = (s) => LC.claudeRun(s) && s.mode !== 'chat' && !!s.host && s._agentdSession === true && !s._nobody && (LC.liveForkPending(s) || !(s.claudeSessionId || s.backendSessionId));

/** DID THE CONVERSATION IN THIS ANSWER BEGIN IN THAT WINDOW → true · false · null: not known. Its machine judged it against its own open of this terminal; where a restart goes on with what an earlier window's start owes, that one's open counts (startBeganThen, by the same
 *  machine's clock), and when the conversation's file was made is held against it here: nothing written yet is of now */
function beganBy(a, s) {
  const then = LC.startBeganThen(s); if (then === null) return typeof a.began === 'boolean' ? a.began : null;
  return Number(a.bornAt) > 0 ? Number(a.bornAt) >= then : a.began === true ? true : null;
}

/** that machine asked → its answer in its closed form, whatever its agent sent: an id that is none is «not read», a word nobody knows is dropped · null: none */
async function askThere(dm, id) { const a = await dm.claudeOwnConversation(id); return a && typeof a === 'object' ? answerOf(a) : null; }

/** `D()` = conversation-ops' parts (activeSessions, deviceOf, keepStart, listChanged) · `openedSince(id, s)` → who hears when that machine opened this terminal · `begunTold(id, s, cid, began)` = whose it is, where the answer says it */
function create({ D, openedSince, begunTold, programsOpened = (s) => require('../codex-session-store.js').programsOpened(s), log = console, later = setTimeout, drop = clearTimeout, now = () => Date.now() }) {
  const machines = new Map(); let telling = false;   // host → { waits: Map(terminal id → { s, unheldAt, said }), n, timer, air }
  const stands = (id, s) => { const live = D().activeSessions; return !!live && live.get(id) === s && wants(s); };
  const linkOf = (host) => { try { return (typeof D().deviceOf === 'function' && D().deviceOf(host)) || null; } catch { return null; } };
  /** what that machine's hello says already: 'no-procfs' (no Linux: nobody can tell there) · 'agent-older' · null: it can be asked, or its hello is not here yet. Nothing is sent */
  const cannot = (dm) => { const info = typeof dm.helloInfo === 'function' ? dm.helloInfo() : null; return !info ? null : info.platform && info.platform !== 'linux' ? 'no-procfs' : Array.isArray(info.capabilities) && !info.capabilities.includes(OP) ? 'agent-older' : null; };
  /** THE LIST'S ONE NOTIFY POINT, handed here as `listChanged` (src/ws-handler.js): who may reach what is judged anew, the birth pass runs, the pages are told */
  const broadcastActiveSessions = () => { try { if (typeof D().listChanged === 'function') D().listChanged(); } catch (e) { log.warn(`[session] what a paired machine said of a terminal was not told to the pages (${(e && e.code) || 'an error'})`); } };
  function ends(id, w, why) {
    w.s._idThere = why;
    log.log(`[session] ${id}: which conversation its program runs on its machine cannot be told: ${ENDS[why]}; it is not asked again while that program runs`);
  }
  /** the answer's id is this window's conversation from now on. Everybody hears it now, not at the end of the step (the others asked in it may take seconds), and once for all that one read of its link brought → true: taken · false: not this one's, or not now */
  function take(id, w, a) {
    const s = w.s, first = (k) => !w.said.has(k) && !!w.said.add(k);
    if (LC.liveForkPending(s) && a.cid === (s.claudeSessionId || s.backendSessionId)) { if (first('source')) log.log(`[session] ${id}: a branch whose program still runs the conversation it was made from: not taken, asked again`); return false; }
    if (LC.claimedLockIds(D().activeSessions, id).has(a.cid)) { if (first(a.cid)) log.log(`[session] ${id}: its machine names conversation ${a.cid}, which another window here holds: not taken`); return false; }
    const kept = LC.adoptCapturedId(s, a.cid); delete s._idThere;
    if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, kept, id);
    log.log(`[session] ${id}: conversation ${a.cid} adopted: its machine says that its own program runs it`);
    begunTold(id, s, a.cid, beganBy(a, s));
    if (!telling) { telling = true; setImmediate(() => { telling = false; broadcastActiveSessions(); }); }
    return true;
  }
  /** one terminal asked → true: something of it is to be told (an id that was taken is told already) */
  async function ask(dm, id, w) {
    const no = cannot(dm); if (no) { ends(id, w, no); return true; }
    const opened = programsOpened(w.s), heard = openedSince(id, w.s); let a = null;
    try { a = await askThere(dm, id); } catch (e) { if (e && e.code === 'host_needs_daemon' && stands(id, w.s)) { ends(id, w, 'agent-older'); return true; } return false; }   // (a link that went away: the next step)
    if (!a || !stands(id, w.s) || programsOpened(w.s) !== opened) return false;   // it ended, or a new program was opened in it: this answer is about the one before
    if (a.openedAt) heard(a.openedAt);
    if (a.state === 'own') { w.unheldAt = 0; take(id, w, a); return false; }
    if (a.state === 'no-procfs') { ends(id, w, a.state); return true; }
    if (a.state !== 'not-held') {
      w.unheldAt = 0;
      if (a.state === 'ambiguous' && !w.said.has('two')) { w.said.add('two'); log.log(`[session] ${id}: two programs as near as each other in it hold a conversation each on its machine: none is taken`); }
      return false;
    }
    w.unheldAt = w.unheldAt || now();
    if (opened > 0 || now() - w.unheldAt >= UNHELD_MS) { ends(id, w, a.state); return true; }
    return false;
  }
  function next(host, m) {
    if (m.timer) drop(m.timer);
    m.timer = later(() => { m.timer = null; step(host, m).catch((e) => { log.warn(`[session] a paired machine could not be asked which conversations its terminals run (${(e && e.code) || 'an error'}); asked again`); if (machines.get(host) === m && !m.timer) next(host, m); }); }, waitDelay(m.n));
    if (m.timer && m.timer.unref) m.timer.unref();
  }
  /** one step for all that wait on that machine */
  async function step(host, m) {
    if (m.air) return;   // (the step that is out sets the next one)
    if (!D().activeSessions) { next(host, m); return; }   // (a start of the hub: nobody has handed its live windows over yet)
    for (const [id, w] of m.waits) if (!stands(id, w.s) || w.s._idThere !== 'waiting') { m.waits.delete(id); if (w.s._idThere === 'waiting') delete w.s._idThere; }   // (it ended, or its conversation came by another road)
    if (!m.waits.size) { if (machines.get(host) === m) machines.delete(host); return; }
    m.air = true; let news = false;
    try { const dm = linkOf(host); if (dm) news = (await Promise.all([...m.waits].map(([id, w]) => ask(dm, id, w)))).some(Boolean); } finally { m.air = false; }
    if (news) broadcastActiveSessions();
    m.n++; next(host, m);
  }
  /** this window waits for its conversation: asked from now on (once a window; anew where a program was opened in it) → true: it is asked, or will be */
  function arm(id, s) {
    if (!wants(s) || s._idThere === 'waiting') return s && s._idThere === 'waiting';
    const dm = linkOf(s.host), no = dm && cannot(dm); if (no) { ends(id, { s }, no); return false; }   // (known at once: what a start says of it to its page, `neverTold`, is said right after this)
    s._idThere = 'waiting';
    let m = machines.get(s.host); if (!m) machines.set(s.host, m = { waits: new Map(), n: 0, timer: null, air: false });
    m.waits.set(id, { s, unheldAt: 0, said: new Set() }); m.n = 0; if (!m.air) next(s.host, m);
    return true;
  }
  /** A PROGRAM WAS OPENED IN IT on its machine (boot-restore dialProgramOpened): what was said of the one before it is over, and the first steps come from now */
  function programOpened(id, s) {
    if (!wants(s) || !s._idThere) return;
    delete s._idThere; const m = machines.get(s.host); if (m) m.waits.delete(id);
    arm(id, s);
  }
  return { arm, programOpened, waiting: () => [...machines].map(([host, m]) => [host, m.waits.size, m.n]) };
}

module.exports = { create, wants, waitDelay, askThere, beganBy, shownOf, whyNoId, ENDS, UNHELD_MS };
