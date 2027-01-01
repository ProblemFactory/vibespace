'use strict';
/**
 * WHICH CONVERSATION A TERMINAL'S OWN PROGRAM RUNS NOW, ASKED AND WRITTEN (row B-0848, step one). The rule is src/window-standing.js (PURE: read
 * its head first); this file hears the hook's calls, reads the program's lock on a clock, and carries out what the rule answers. ONE instance a
 * hub (`install`), and every reader asks `current()`: with none installed nothing is ever nobody, as before.
 *
 *   heard(req, res, route, s, id)   the hook's own call, BEFORE a route answers it. It names the held conversation: noted, nothing waits. It names another: a bell. Whose call it is
 *                                   is read (whoseCall over the processes the hook handed on, each of them read again here), the window is nobody in that same turn, the lock is
 *                                   looked at once inside the call (CALL_MS), and the route is entered again → true, as agent-routes' readMembership
 *   answers(req, s)                 …what that route answers then: 'own' · 'start' (the next one's own start, told what the window's start gave) · 'other' (a program inside it) · 'checking' · 'went-on'
 *   gate(req, res, next)            THE ONE GATE, behind the reader of a JSON body (server.js): a window that is nobody is refused by its token, but for a closed list (W.OPEN_PATHS). A tool's call of a window whose
 *                                   next conversation waits for its first word asks that one's file whether it was spoken to already (a turn that began with no prompt hook)
 *   askNow(id, s) · goesYet(id, s)  one look, for whoever is about to end or to start a program by the id a window holds · a chat's program runs another one than the window holds, and the step to it is still to come
 *   askAll()                        every terminal once, at a start of the hub, by the same chain
 *   programNow, windowOver, recordOf  for what the record says beside the id (row B-1c52: src/server/terminal-says.js)
 *   ended(id, s) · wentPast(run, x) the window ends: a conversation not proven left yet is let go first · has the window `run`, that lives or ended a moment ago, let `x` go
 *   askPrograms()                   before a start's sweep: the program of every open terminal, one that never rang included → false: that could not be read
 *   programsSeen()                  the same look, and which windows it could not judge (null: it could not be read at all). It has no bound of its own
 *   there(id, s, a) · anew(id, s)   a terminal of a PAIRED MACHINE (row B-8656, below «a paired machine»): what its machine's ladder heard of it · its machine opened a program in it, or it is back on the one held there
 *   follows(id, s)                  a CODEX TERMINAL (row B-9a0f, below the same): it has its first id, and from here on the locks of its program say when another one stands in front; of a paired machine, once its agent can say it (`knowsThere`)
 *   isBack(id, s, { opened }) · locksMoved(host)   …of a paired machine: it is back on its program, or its machine opened a new one in it · that machine says that a folder of such locks changed
 *   tookUp(s)                       …it went on with an older conversation, as itself, and the agent of that one has not heard yet that its tools are on → true once (row B-0848, step two: below «an older one»)
 *   inDoubt(s)                      …a call named another conversation, and its machine has not said yet which one its program runs: nothing is handed INTO it meanwhile
 *   said(id, s, msg, { late })      a CHAT (row B-8656, below «a chat»): a line of its stream that names a conversation: the clear's own, a turn's first, an answer
 *
 * A LOOK reads one small file and one line of the process table, both off the loop and each under a bound; no folder is listed for it. It is judged again
 * after every wait: the window may have closed, or gone on once more. ONE CHAIN A WINDOW (LOOKS_MS), its six ends written: it is `was` again · it left it
 * and the next one is its own · it left it and the next one is not (why) · nothing answered by the last look (why) · the window ended · another one has its name.
 * A window that a Restart began, and that shows no first id by then, is asked on behind the last look (FIRST_MS): nobody types into it to ring again.
 *
 * LETTING GO is what is done for a Codex thread (boot-restore letGoThread) with what was staged given back in front of it; which field stays, is emptied,
 * is owed again or goes on is one table's answer (src/session-sides.js nextOf), never a list here.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const W = require('../window-standing.js');
const SIDES = require('../session-sides.js'), O = require('../older-in-place.js');
const { asBegan, stoodBack, waitsOn, pressedOf, SAVED } = require('../stated-picks.js'), { savedPicksOf } = require('../resume-continuity.js');
const { sameToken } = require('../pairing-token.js');
const { endedIsZ } = require('../proc-identity.js');
const { headIn: readHead, HEAD_BYTES } = require('../claude-lock-rule.js'), CANNOT = require('./claude-there.js').ENDS;   // (row B-8656: what a paired machine's agent reads for its terminals, and the ends of asking it)
const { wentOnIn } = require('../window-conversation.js');   // row B-8c35: a chat runs another conversation than it holds after its own /clear
const HEARD = require('./heard-marks.js');   // what was said while nobody listened, heard in turn
const TURNS = require('./turn-log.js');   // what a conversation spent until its clear goes on with the next one, in the sums of a member
const { helperWaits } = require('../conversation-facts.js'), { waitingOf } = require('../notice-ring.js');   // row B-939e: a helper told as ended that only waits

const LOCK_BYTES = 64 * 1024;   // a lock is some 400 bytes
const FULL = new Set(['EMFILE', 'ENFILE', 'ENOMEM', 'EAGAIN']);   // this computer has no room for one more open file just now
const LOOK_MS = 5000;                                     // a look of the chain that got no answer by then is one with none
const LAND_MS = 2000;                                     // …and how long a look waits for the disk: well within its own bound, so that what is still owed then is noted by this very look
const AWAY_AT = 3;                                        // a doubt whose machine is away, or does not hold the terminal again yet, is looked for by this step of the chain's looks (five seconds), and goes on from it once that is over
const INSIDE_MS = 60 * 1000;                              // a program inside a paired machine's terminal, told as one, is not asked about again for that long: it calls at each turn of its own
const SEEN = ['_groupSeenAt', '_ctxSig', '_groupSnap', '_sigStale', '_listCuts', '_toolsIntroSeen', '_preambleSeen', '_mgrIntroSeen', '_teamTold', '_marksRestored', '_seenMarksKey', '_jobsEventsSeenTs'];   // what a start call told on two facts alone moved

/** how often the record of a program is read again that says it rests, as a prompt of it has just come (row B-0848, step two) · …and when a pin that was not written is written again */
const TURN_LOOKS_MS = Object.freeze([50, 100, 200, 400, 800, 1500]), PIN_AGAIN_MS = 5000;
/** nothing installed: every answer is the one of before */
const NONE = Object.freeze({ follows: () => { }, knowsThere: () => false, isBack: () => { }, locksMoved: () => { }, anewHeld: () => null, begins: () => null, nameLeftOut: async () => null, firstId: () => { }, nameAgain: () => { }, rings: () => { }, startHeld: () => null, paid: () => null, typedHeld: async () => null, owesYet: () => true, payAll: () => { }, grantsLanded: () => { }, heard: () => false, answers: () => 'own', word: () => { }, toldStart: () => false, scopeOf: (id) => id, early: () => { }, gate: (req, res, next) => next(), goesYet: () => false, askNow: async () => 'unread', askPrograms: async () => true, programsSeen: async () => null, askAll: async () => null, ended: () => { }, wentPast: () => '', witnesses: () => [], programNow: async () => undefined, windowOver: async () => null, recordOf: async () => null, recordsHang: () => false, saysOnce: () => false, there: () => true, anew: () => { }, inDoubt: () => false, tookUp: () => false, said: () => { }, stats: () => ({}) });
let installed = NONE;
const install = (one) => { installed = one || NONE; return installed; };
const current = () => installed;

function create({ activeSessions, buffersDir, ops, patchMeta, broadcast = () => { }, notice = () => { }, kept = () => false, keptReady = async () => { }, startsNow = () => false, moves = () => true, carries = null, along = () => true, landing = async () => { }, stillOwed = () => true, owedYet = () => [], leaves = () => false, byName = () => true, could = () => true, byId = () => true, letsGo = () => { }, fullRow = () => null, owes = () => false, forgets = () => { }, asksGo = () => { }, cut = () => { }, over = () => { }, older = null, pinned = () => true, restedAt = () => 0, uptime = () => os.uptime(), cleared = () => { }, drawsAnew = async () => null, sessionsDir = path.join(os.homedir(), '.claude', 'sessions'), projectsDir = path.join(os.homedir(), '.claude', 'projects'),
  locks = null, procDir = '/proc', fsp = fs.promises, hung = (fp) => require('../adapters/codex').fileStorageHung(fp), sidecar = (id) => require('./wrapper-files.js').readSidecarFacts(buffersDir, id, null), now = Date.now, later = setTimeout, drop = clearTimeout, log = console, isClaude = (pid) => require('../cli-identity.js').isCliProcess(pid, 'claude') } = {}) {
  /** what is known of a window beside its fact: its program { pid, start } (`witness`; `mute`: one whose lock carries no stamp of its writer, so that nothing here can prove what it runs), when it was last heard to run what it holds, its chain, and what was told on the way */
  const KEPT = new WeakMap();
  const of = (s) => { let k = KEPT.get(s); if (!k) KEPT.set(s, k = { witness: null, mute: null, asksSpoken: 0, wrapper: null, heardAt: 0, at: 0, i: 0, timer: null, late: null, told: null, said: '', by: { id: '', source: '' }, made: new Map(), air: false, waits: null, busy: null, ends: [], name: null, version: '', cwd: '', early: null, turn: 0, lead: null, readAt: 0, inside: new Map(), past: null, doubt: null, seen: null, back: false, chat: null, sides: null, took: [], came: null, prompted: 0, parked: null, judges: null, onAgain: '', sent: 0, rest: 0, mode: '', act: null }); return k; };
  const how = new WeakMap();   // the requests judged already → what their call was
  const counts = { own: 0, other: 0, unread: 0, back: 0, clear: 0, branch: 0, older: 0, nobody: 0 };
  const stands = (id, s) => activeSessions.get(id) === s, isHere = (s) => W.byRecord(s) && !s.host;   // (`isHere`: a Claude terminal of this computer: its record, its files and its processes are read here)
  const told = (s) => !!s.host || W.byLocks(s);   // (…and one that is asked: a paired machine's, of its agent · a Codex terminal, of the locks its program holds. All answer in the words of farOf)
  const LOCKS = locks || require('./codex-here.js').create({ sidecar, now, later, drop, log, waitsWord: (s) => waitsWord(s), tells: (s) => require('./terminal-says.js').hasTold(s), askThere: (...a) => ops.askedThere.once(...a), helloAt: (host) => ops.askedThere.helloAt(host), keep: (id, s, patch) => keepMeta(id, s, patch) });
  const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = later(() => r(undefined), ms); if (t && t.unref) t.unref(); })]).finally(() => drop(t)); };
  const remember = (map, x, v) => { map.delete(x); map.set(x, v); if (map.size > W.RAN_MAX) map.delete(map.keys().next().value); };   // (the newest last, and no more of them than a window may have run)
  const keepMeta = (id, s, patch) => { if (!s.sockName || typeof patchMeta !== 'function') return undefined; try { return Promise.resolve(patchMeta(s.sockName, patch, { owner: id, durable: true })).catch(() => false); } catch (e) { log.warn(`[standing] ${id}: its record did not take the change (${(e && e.code) || 'an error'}); a restart reads its program's lock again`); return Promise.resolve(false); } };   // → its landing, false: the disk refused it
  const LC = () => require('../claude-lock-capture.js'), browser = () => require('./browser-goes-on.js').current();

  // ── the reads: each one small, off the loop, and null where there is no answer ──
  /** …null: no such process · undefined: the kernel's table could not be read now (no more files may be opened): that is no end of anybody */
  async function statOf(pid) {
    try { const t = await fsp.readFile(`${procDir}/${pid}/stat`, 'utf8'), r = t.slice(t.lastIndexOf(')') + 2).split(' '); return { state: endedIsZ(r[0]), ppid: Number(r[1]), start: String(r[19] || '') }; } catch (e) { return e && FULL.has(e.code) ? undefined : null; }
  }
  /** the lock file of that number → what it says · { pid, unreadable: true }: one is there and cannot be read whole (torn while its program writes it, refused) · null: none is there */
  async function lockOf(pid) {
    const fp = path.join(sessionsDir, `${Number(pid)}.json`), torn = { pid: Number(pid), unreadable: true }; if (hung(fp)) return { ...torn, hung: true };
    try { const st = await fsp.stat(fp), l = st.isFile() && st.size <= LOCK_BYTES ? JSON.parse(await fsp.readFile(fp, 'utf8')) : null; return l && typeof l.sessionId === 'string' && l.sessionId ? l : torn; } catch (e) { return e && e.code === 'ENOENT' ? null : torn; }
  }
  /** WHO WROTE THE LOCK `l` that stands under the number of the live process { pid, start }, by the one rule of claude-lock-capture (lockWrittenByItsPid) → 'own': that process, by its stamp · 'torn' | 'mute': the process
   *  is a Claude, and its lock cannot be read, or carries no stamp (an older build): no answer, and never a reason to judge the lock of a program below it · '': another's, under a number used again. Not asked where the storage of
   *  the locks hangs (`hung`: whose, programsOf): nothing there can tell, a shell between the hook and its program would pass for a program of its own, and what a process is may stand on the same storage: that question is a read on the loop */
  const wroteBy = (l, { pid, start }) => { if (!l || !LC().lockWrittenByItsPid({ pid, procStart: l.unreadable ? null : l.procStart }, { procStartOf: () => start, isCli: isClaude })) return ''; return l.unreadable ? 'torn' : String(l.procStart || '') === start ? 'own' : 'mute'; };
  async function wrapperOf(id, s) { const k = of(s); if (!k.wrapper) { const f = await sidecar(id); if (f && Number(f.pid) > 1) k.wrapper = Number(f.pid); } return k.wrapper; }
  /** the processes a hook handed on, read again here: the same process by number and start, each the parent of the one before → { parents, whole } or null: they do not hold */
  async function walked(call, wrapperPid) {
    const parents = []; let last = null;
    for (const p of call.parents) {
      const st = await statOf(p.pid); if (!st || st.start !== p.start || (last && last.ppid !== p.pid)) return null;
      parents.push(p); last = st; if (p.pid === wrapperPid) break;
    }
    return { parents, whole: call.whole && !!last && (last.ppid <= 1 || parents[parents.length - 1].pid === 1) };
  }
  async function whose(id, s, call) {
    const wrapperPid = await wrapperOf(id, s); if (!wrapperPid || !call.parents.length) return { is: 'unread' };
    const w = await walked(call, wrapperPid); if (!w) return { is: 'unread' };
    const locks = new Map(); for (const p of w.parents) { if (p.pid === wrapperPid) break; const l = await lockOf(p.pid); if (l && l.hung) return { is: 'unread' }; const by = wroteBy(l, p); if (by) locks.set(p.pid, by === 'own' ? l : { pid: p.pid, unreadable: true }); }
    const n = W.nobodyOf(s), mine = call.id === W.heldIdOf(s) || (n && n.first && (!n.named || n.named === call.id));   // (the first call of a window that a Restart began names a start: its own)
    return W.whoseCall({ ...w, source: mine ? '' : call.source }, { wrapperPid, locks, known: await alive(of(s).witness) });
  }
  /** the program of each window, where no call has told it: the lock nearest below its wrapper. One pass over the names of the lock files for all who ask; `want` = Map(wrapper pid → window id) → Map(window id →
   *  { depth, by: 'own' | 'torn' | 'mute' (wroteBy), at: { pid, start } }) · null: the names could not be read */
  async function programsOf(want) {
    const out = new Map(); let names = []; if (!want.size) return out;
    if (hung(sessionsDir)) return null;
    try { names = (await fsp.readdir(sessionsDir)).filter((f) => /^\d{1,10}\.json$/.test(f)); } catch (e) { return e && e.code === 'ENOENT' ? out : null; }
    for (const f of names) {
      const pid = Number(f.slice(0, -5)), st = await statOf(pid); if (st === undefined) return null; if (!st || st.state === 'Z') continue;
      let up = st.ppid, depth = 1, wid = null;
      for (; up > 1 && depth <= W.PARENTS_MAX && !(wid = want.get(up)); depth++) { const p = await statOf(up); if (p === undefined) return null; up = p ? p.ppid : 0; }
      if (!wid || (out.has(wid) && out.get(wid).depth <= depth)) continue;
      const lock = await lockOf(pid); if (lock && lock.hung) return null;
      const by = lock && Number(lock.pid) === pid ? wroteBy(lock, { pid, start: st.start }) : ''; if (by) out.set(wid, { depth, by, at: { pid, start: st.start } });
    }
    return out;
  }
  const alive = async (w) => { const st = w ? await statOf(w.pid) : null; return st && st.start === w.start && st.state !== 'Z' ? w : null; };
  /** …written down for its window → true · false: its lock could not be read just now */
  function known(k, found) { k.witness = found && found.by === 'own' ? found.at : null; k.mute = found && found.by === 'mute' ? found.at : null; return !found || found.by !== 'torn'; }
  /** a window's program → { pid, start } · null: it has none that keeps a lock by which it can be told · undefined: that could not be read */
  async function witnessOf(id, s) {
    const k = of(s); if (await alive(k.witness)) return k.witness;
    const wrapperPid = await wrapperOf(id, s), all = wrapperPid ? await programsOf(new Map([[wrapperPid, id]])) : null;   // a launcher that started the program again, or a window no call has named yet
    return known(k, all && all.get(id)) && all ? k.witness : undefined;
  }
  /** the transcript of a conversation, in the folder of the cwd its program names, by the two spellings of that folder's name → { fp, st }, { gone: true }, or null: no answer */
  async function fileOf(x, cwd) {
    if (!cwd) return null;
    const list = [...new Set([require('../session-store.js').transcriptPathOf(x, cwd), path.join(projectsDir, cwd.replace(/[^A-Za-z0-9]/g, '-'), `${x}.jsonl`)])].filter(Boolean);
    let unread = false;
    for (const fp of list) { if (hung(fp)) return null; try { return { fp, st: await fsp.stat(fp) }; } catch (e) { if (!e || e.code !== 'ENOENT') unread = true; } }
    return unread ? null : { gone: true };
  }
  const headIn = (fp, size) => readHead(fp, size, { fsp, unclosed: (e) => log.warn(`[standing] the head of a conversation's file was read, and the file did not close (${(e && e.code) || 'an error'})`) });   // (the one reader of a head, for a paired machine's agent as for this computer)
  /** …its head, and its birth where this home keeps births. The birth of a file just made is its last change too, so the question is asked of the file of the one before: that one was written after it was made */
  async function factsOf(x, says, near) {   // `near`: whose branch it may be, as far as this window goes
    const f = await fileOf(x, says.cwd); if (!f) return { head: null, born: null, gone: false };
    if (f.gone) return { head: null, born: null, gone: true };
    const head = await headIn(f.fp, f.st.size), a = head && near.includes(head.parent) ? await fileOf(head.parent, says.cwd) : null, keeps = !!(a && a.st && a.st.birthtimeMs > 0 && a.st.birthtimeMs < a.st.ctimeMs);
    return { head, born: keeps && f.st.birthtimeMs > 0 ? f.st.birthtimeMs : null, gone: false };
  }

  // ── a paired machine ──
  /** A CLAUDE TERMINAL OF A PAIRED MACHINE (row B-8656, 主开发 r17915): the same law, and nothing of it is read here. Its machine's agent answers the four reads at once (src/claude-lock-rule.js), asked by the one question of conversation-ops askedThere. → { says, head, born, gone } as lockSays and factsOf
   *  have them, and `at`: when that machine looked · { why } a word of WHY: no answer now, or its program was not found · `cannot`: nobody can tell there (no process files, an older agent, one that does not hold this terminal): such a window stays what it is, as before this row · `away`: it has no link. «It does not hold this terminal» may be passing, by the one rule of the ladder's file (claude-there.js `believed`): no answer now, till that says otherwise
   *  THE CLOCK: every moment in it is of that machine's clock, and is said here in this one's, by one lead for all of them: what its clock was ahead of this one as it looked, the largest that was seen (an answer is some ms old, or up to five seconds: a kept one), until it falls by more than a minute (a clock
   *  that was set). So they stand among each other as they do there, and a moment of this hub's (when a conversation was last heard) is off by no more than one such answer's age */
  function farOf(k, a) {
    if (a && a.here) return hereOf(k, a);
    if (!a || a.passing || a.state === 'away') return { why: 'no-answer', ...(a ? { [a.passing ? 'passing' : 'away']: true } : {}) };
    if (a.state !== 'own') { const cannot = a.cannot === true || Object.hasOwn(CANNOT, a.state); return { why: a.state === 'none' || cannot ? 'no-program' : 'no-answer', ...(cannot ? { cannot } : {}), ...(a.beside ? { beside: true } : {}) }; }
    if (!a.readAt) return { why: 'no-program', cannot: true };   // (an agent of before this rule: it names an id, and not when it looked)
    const lead = a.readAt - now(); if (k.lead === null || lead > k.lead || k.lead - lead > W.GRACE_MS) k.lead = lead;
    const here = (t) => (Number(t) > 0 ? t - k.lead : 0), read = typeof a.answered === 'boolean'; if (a.front) return hereOf(k, a, here); k.readAt = a.readAt;   // (`front`: a Codex terminal there, row B-9a0f, step three)
    const head = read && (a.firstAt || a.parent || a.answered) ? { parent: a.parent || null, at: here(a.firstAt), answered: a.answered } : null, born = a.bornAt ? here(a.bornAt) : null;
    return { says: { id: a.cid, at: here(a.since || a.openedAt), first: !a.since, cwd: '', version: '' }, at: here(a.readAt), read: a.readAt, head, born, gone: read && !a.firstAt && !a.bornAt, bare: !head && !born };   // `bare`: nothing shows that it is written: it is not, or that could not be read in time
  }
  /** A CODEX TERMINAL OF THIS COMPUTER (row B-9a0f, step two) answers in the same words (src/server/codex-here.js once), by this computer's own clock, so nothing is laid over its times. Each answer is a look of its own, begun as it was asked. An id tells its making, so whether that one was begun here at
   *  its command or brought back is said (`made`), and one that nobody has spoken in, and that has no file, is an answer as well: it is the window's at the command (主开发 r18828). OF A PAIRED MACHINE (step three): the same words, each moment laid into this computer's clock (`here`); `made` was judged there, by
   *  one clock for both of its moments */
  function hereOf(k, a, here = (t) => t) {
    k.readAt = a.readAt; if (a.state !== 'own') return { why: a.cannot || a.state === 'none' ? 'no-program' : 'no-answer', ...(a.cannot ? { cannot: true } : {}), ...(a.beside ? { beside: true } : {}) };
    const at = here(a.firstAt || 0), head = at || a.parent || a.answered ? { parent: a.parent, at, answered: a.answered } : null;
    return { says: { id: a.cid, at: here(a.since), first: false, cwd: '', version: '' }, at: here(a.readAt), read: a.readAt, head, born: a.bornAt ? here(a.bornAt) : null, gone: !head, bare: false, made: a.made, spoke: a.spoke, aside: a.aside };
  }
  /** one question. `fresh`: an answer that machine still keeps from the last one is none (the later looks of a chain, a person's press) · `at`: a moment that several windows of this computer are asked of, by one walk */
  const farLook = async (id, s, { fresh = false, at = null, named = null } = {}) => { const k = of(s); return farOf(k, W.byLocks(s) ? await LOCKS.once(id, s, { at, named }) : await ops.askedThere.once(id, s, { after: fresh ? k.readAt : 0 })); };
  /** …FROM ITS FIRST ID ON its bells stand (codex-here follow), and what one of them brings goes the road of a paired machine's answer (`there`) → true: that told enough. A window that was nobody as this hub started has them too */
  function follows(id, s) {
    if (!stands(id, s) || !LOCKS.knows(id, s) || !(W.heldIdOf(s) || W.nobodyOf(s))) return;
    LOCKS.follow(id, s, (a) => !stands(id, s) || a.cannot === true || (a.state === 'own' && (forGood(s, a.cid) || writes(s, a.cid))) || there(id, s, a));   // (one judged for good is judged once: its neighbours in that folder ring all day)
  }
  /** A CODEX TERMINAL OF A PAIRED MACHINE IS BACK ON ITS PROGRAM (after a lost link, a start of this hub, an update of its agent), or its machine opened a new one in it (`opened`): that machine is asked what stands in front now, which is what went on meanwhile (there), and its bells stand from here on. One that is nobody
   *  is judged by the chain anew; one with no first id has the road of its own */
  function isBack(id, s, { opened = false } = {}) {
    if (!s.host || !stands(id, s) || !LOCKS.knows(id, s) || !(W.heldIdOf(s) || W.nobodyOf(s))) return;
    anew(id, s, { back: !opened }); if (LOCKS.follows(s)) LOCKS.again(s); else follows(id, s);
  }
  /** has the window, which is nobody, been judged for good in front of `x`: nothing a later look reads would change it */
  const forGood = (s, x) => { const n = W.nobodyOf(s); return !!n && n.left && n.named === x && !n.heard && x !== n.was && ['held', 'known', 'older', 'branch'].includes(n.why) && !(s._outOwed || []).some((o) => o.id === x); };
  /** …and is it `x`'s as soon as what it is left out of is written: the unlock and the landing ask by themselves (payAll, grantsLanded), and so does its next call; a neighbour's lock has nothing to say of it */
  const writes = (s, x) => { const n = W.nobodyOf(s); return !!n && n.left && n.named === x && n.why === 'left-out'; };
  /** IN DOUBT (r17915): a call named another conversation than the window's, and whose call that was is not known before its machine has said what the terminal's own program runs. Until then the window is held to be nobody's for whoever would hand something INTO it (a message, a wake, a tick, a
   *  Task Group); its own calls and tools go on. Its machine is asked on the chain's own looks: another one → the window has gone on · the held one, by a look that began after that call: a program inside it called · no such answer by the last look: as before this row. THE MINUTE OF THOSE LOOKS COUNTS ONLY WHILE THE LINK STANDS (主开发 r17993): a machine that is away holds the doubt, looked for every five
   *  seconds in memory alone, and so does one that is back and does not hold this terminal again yet (`passing`: r18037, a link that died and came back between two looks); the looks begin anew after that. One that is there and names nothing for a minute leaves all as before this row. `calls`: each program that called meanwhile, by the conversation it named */
  const inDoubt = (s) => { const k = s && KEPT.get(s); return !!(k && k.doubt); };
  function doubts(id, s, call, at) {
    const k = of(s), d = k.doubt || (k.doubt = { since: now(), i: 0, timer: null, air: false, calls: new Map() }), was = d.calls.get(call.id);
    remember(d.calls, call.id, was ? { ...was, spoke: was.spoke || call.spoke } : call); d.at = at;   // `at`: by which look the held one was named already; the next one is another look, and so of after the call
    if (!d.timer && !d.air) doubtOn(id, s, d);
  }
  function doubtOn(id, s, d) {
    const k = of(s);
    d.timer = later(() => {
      d.timer = null; d.air = true; d.i++;
      within(farLook(id, s, { fresh: d.i > 2 }), LOOK_MS).catch((e) => { log.warn(`[standing] ${id}: its machine could not be asked which conversation its program runs (${(e && e.code) || 'an error'})`); return null; }).then((f) => {
        d.air = false; if (k.doubt !== d || !stands(id, s)) return;
        const runs = f && f.says ? f.says.id : null, call = runs ? d.calls.get(runs) : null;
        if (runs && runs !== W.heldIdOf(s)) { if (call) saidOf(k, call); enter(id, s, runs); ring(id, s); if (call && call.spoke) look(id, s).then(() => marked(id, s, runs, 'spoken')); return; }
        if (runs && d.at && f.read !== d.at) { k.heardAt = Math.max(k.heardAt, f.at); doubtOver(id, s, true); return; }
        if (f && (f.away || f.passing)) Object.assign(d, { since: now(), i: AWAY_AT });
        if (runs) d.at = f.read;
        if ((f && f.cannot) || d.i >= W.LOOKS_MS.length) doubtOver(id, s); else doubtOn(id, s, d);
      });
    }, Math.max(0, d.since + W.LOOKS_MS[d.i] - now()));
    if (d.timer && d.timer.unref) d.timer.unref();
  }
  const undoubt = (k) => { const d = k.doubt; if (d) { drop(d.timer); k.doubt = null; } return d; };
  /** …it is this window's still: whoever waited for that is asked again by the list (the birth pass, what is owed) */
  function doubtOver(id, s, inside = false) { const k = of(s), d = undoubt(k); if (d && inside) for (const x of d.calls.keys()) remember(k.inside, x, now()); if (d && stands(id, s)) broadcast(); }
  /** WHAT ITS MACHINE'S LADDER HEARD (src/server/claude-there.js), once its terminal is back on its program, or has a new one: the road of a start of the hub (askAll) → true: that is what it runs · false: not known yet, asked again. An id with nothing written, that no call has named, is believed at the second
   *  look where its program went on with it (a clear, a branch: its lock says since when). One that it STARTED with is not, however often it is read: a program just opened names an id of its own until it has brought back the conversation it was asked for, and may wait before that for a person's
   *  answer (a folder it asks about): it is believed once something is written in it, or a call names it (judgedThere) */
  function there(id, s, a) {
    if (!W.standsFor(s) || !stands(id, s)) return true;
    const k = of(s), f = farOf(k, a); if (!f.says) return false;
    const held = W.heldIdOf(s), n = W.nobodyOf(s), x = f.says.id;
    if (n) { if (waiting(s, x)) k.heardAt = Math.max(k.heardAt, f.at); if (!k.timer) ring(id, s); return true; }
    if (!held || LC().liveForkPending(s)) return true;
    if (x === held) { if (W.byLocks(s)) k.back = false; k.heardAt = Math.max(k.heardAt, f.at); if (f.head && f.head.answered) word(id, s); return true; }   // (a Codex's: what its machine names from here on went on before the person's own eyes, and no notice says it)
    if (f.says.first ? f.bare : f.gone && k.seen !== x) { k.seen = x; return false; }
    const { name } = s, back = k.back; if (W.byLocks(s)) k.back = false; enter(id, s, x); if (back) k.ends.push((closed) => { if (!closed) tellLeft([[id, s, name]], `windows-went-on-${id}`); }); ring(id, s); return true;   // (no word of a terminal that is gone by then, whether a person closed it or its program ended)
  }
  /** …a program was opened in it there, or (`back`) it is on the one that ran on without it: what was read before is over. A doubt stands on over a way back: the call it is about came from that program, and its machine has not answered yet */
  function anew(id, s, { back = false } = {}) { const k = of(s); if (!back) doubtOver(id, s); k.inside.clear(); Object.assign(k, { seen: null, back }); if (W.nobodyOf(s) && stands(id, s)) ring(id, s); }

  // ── who else has it ──
  /** did the hub ever hold `x`, and how → 'runs': another window does now (a chat that went on in it too: it runs there, under the id before it), or may · 'known': a window let it go, this one or another, or the record of a run of it that ended is kept: it runs nowhere
   *  that this hub knows of · false: never · null: the kept records are not read yet. The first keeps a conversation where it is; the second says that it did not begin here, and is no reason against going on with it (row B-0848, step two) */
  function whoHad(id, x) {
    let known = false;
    for (const [wid, o] of activeSessions) {
      if (!o) continue;
      if (wid !== id && ([o.claudeSessionId, o.backendSessionId, wentOnIn(o)].includes(x) || (W.nobodyOf(o) && W.mayRunIds(o).includes(x)))) return 'runs';
      if ((o._letGoThreads || []).includes(x)) known = true;
    }
    if (known) return 'known'; const k = kept(x); return k ? 'known' : k;
  }
  /** …was it ever held → true · false · null */
  const heldBefore = (id, x) => { const had = whoHad(id, x); return had === 'runs' || had === 'known' ? true : had; };
  /** may this window take back the one it ran last: nobody else runs it, and no start of it is on its way */
  const mine = (id) => (x) => {
    for (const [wid, o] of activeSessions) if (wid !== id && o && [o.claudeSessionId, o.backendSessionId].includes(x) && !LC().liveForkPending(o)) return false;   // (a fork that waits for its first message shows this id and is another one)
    return !W.windowMayRun(activeSessions, x, { but: id }) && !startsNow(x, (activeSessions.get(id) || {}).backend || 'claude');
  };

  // ── what is carried out ──
  /** HOW A CONVERSATION STANDS SAVED NOW, for the one that begins behind it (row B-69d0, 主开发 r17597: what a next one takes is what stood as it began, whichever road it goes, and nobody reads the one before later): over what `x` itself was still to take, by
   *  its note among what is owed (`o`) → { at, saved }, or null: not known, for the list cannot be read now, or what `x` takes is on its way to it, or it is too large for a note. Nothing older stands in for it (r17627): somebody may have made `x` stricter since. The one before is read then when its settings are laid.
   *  `noted` (row B-8656): what is saved with it for its next start alone, by the note of this run, or as the one before it handed that on, as far as the same is saved still */
  function stoodNow(s, x, o = null) {
    if (ops.onWayTo(x)) return null;
    let own = null; try { own = ops.savedWith(`${s.backend || 'claude'}:${x}`) || {}; } catch { return null; }
    const saved = asBegan(own, o && !o.saved && o.stood ? o.stood.saved : null), n = W.nobodyOf(s), before = [o && o.stood, n && n.stood, s._savedAtStart && s._savedAtStart.stood].find((b) => b && b.noted);
    return stoodBack({ at: now(), saved, noted: ops.knobsNoted(s, x) || waitsOn(before, saved) });
  }
  /** NOBODY, in the turn the call is judged: the ids go first, the fact beside them, and nothing of `was` is let go yet */
  function enter(id, s, named, { noted = true } = {}) {   // `noted: false`: the one it runs is let go in the same turn, and the record takes both in one change (a chat)
    const was = W.heldIdOf(s), word = LC().begunWord(s), note = s._savedAtStart && s._savedAtStart.id === was ? s._savedAtStart : null;
    // `gives` (row B-ea64): whose saved settings its next conversation takes along at its first word (conversation-ops firstPrompt). This one's, where the program was started on them: it began here, or was what the
    // start opened (a resume); one only brought back inside the program gives none. One nobody spoke to hands on what it was to take
    const gives = s._nextWaits === true ? (note && note.takes) || null : word !== 'older' || note || (LC().begunNotOf(s) || {}).why === 'resumed' ? was : null;   // (how that one stands is noted as this one is let go, once what its start still owed it is saved with it)
    s._nobody = { was, named, begun: s._begunId === was, older: word === 'older', ...(s._home && s._home.n.was ? { ran: [s._home.n.was] } : {}), gives, ...(word === 'older' && gives === was ? { resumed: true } : {}), waits: s._nextWaits === true, since: now(), left: false, why: null, ...(of(s).mode ? { mode: of(s).mode } : {}) };
    s.claudeSessionId = null; s.backendSessionId = null;
    if (noted) keepMeta(id, s, { claudeSessionId: null, backendSessionId: null, nobody: s._nobody });
    try { cut(); } catch { }   // what is open by a right of its own, without a token (a machine's network), is judged again at once
    counts.nobody++;
    const k = of(s); k.came = { id: named, at: now() }; undoubt(k); drop(k.late); k.late = later(() => { k.late = null; if (stands(id, s) && W.nobodyOf(s)) broadcast(); }, W.SAID_MS); if (k.late && k.late.unref) k.late.unref();   // (a question answered before that is told by its own answer: finish)
  }
  const emptied = (v) => { if (typeof v === 'boolean') return false; if (v instanceof Map || v instanceof Set) { v.clear(); return v; } return null; };
  /** the helpers and tasks of a chat that still run (a helper that waits for its own helpers does, row B-939e), each with the conversation it began in: its own file lies there (src/server/stdout/claude-stream-json.js) */
  const stillRun = (recs, was) => { const on = Object.entries(recs || {}).filter(([, r]) => r && (!r.notification || helperWaits(r.notification))); return on.length ? Object.fromEntries(on.map(([call, r]) => [call, r.cid ? r : { ...r, cid: was }])) : null; };
  /** what a next conversation begins without: by the table, a field at a time → the record's names of it, emptied */
  function clearSides(s, was) {
    const of = { chat: W.saysFor(s) }, gone = (next) => next === 'empty' || next === 'ended', patch = {};
    for (const f of [...Object.values(SIDES.FIELDS), ...Object.values(SIDES.PLAIN)].flat()) { const next = SIDES.nextOf(f, of); if (next === 'running') s[f] = f === '_noticeCards' ? waitingOf(s[f]) : stillRun(s[f], was); else if (gone(next) && s[f] !== null && s[f] !== undefined) s[f] = emptied(s[f]); }
    for (const n of [...Object.keys(SIDES.RECORD), ...Object.keys(SIDES.RECORD_ONLY)]) { const { next, field } = SIDES.recordOf(n, of); if (next === 'running') patch[n] = s[field]; else if (gone(next)) patch[n] = null; }
    return patch;
  }
  /** …and what of it was the one's that is left: kept beside a Codex conversation that a lock alone began, for it may turn out that its program never left (neverLeft) → field → its value, a list of its own */
  const itsOwn = (s) => Object.fromEntries([...SIDES.FIELDS.conversation, ...SIDES.PLAIN.conversation].filter((f) => ['empty', 'ended'].includes(SIDES.nextOf(f)) && s[f] !== null && s[f] !== undefined && s[f] !== false).map((f) => [f, s[f] instanceof Map ? new Map(s[f]) : s[f] instanceof Set ? new Set(s[f]) : s[f]]));
  /** …laid back, under what came since */
  const under = (v, now0) => (now0 === null || now0 === undefined || now0 === false ? v : Array.isArray(v) && Array.isArray(now0) ? [...v, ...now0] : v instanceof Map && now0 instanceof Map ? new Map([...v, ...now0]) : v instanceof Set && now0 instanceof Set ? new Set([...v, ...now0])
    : v && typeof v === 'object' && typeof now0 === 'object' && !Array.isArray(v) && !Array.isArray(now0) ? { ...v, ...now0 } : now0);
  const plainName = (id) => { const m = /^sess-(\d+)-/.exec(id); return m ? `Session ${m[1]}` : 'Session'; };
  /** …a name typed while the window was nobody went with the one it was typed for (owedGoes): the window shows its plain one until the next one is its own, which has that name too (`n.name`: adopt) */
  const unnamed = (id, s) => { const n = W.nobodyOf(s); if (s._nameExplicit !== true) return; if (n) n.name = s.name; s.name = plainName(id); s._nameExplicit = false; keepMeta(id, s, { name: s.name, nameExplicit: false }); };
  /** `was` IS PROVEN LEFT, or its window ends: everything that was its own goes back to it, or ends, before the window goes on */
  function letGo(id, s, { ending = false } = {}) {
    const n = W.nobodyOf(s); if (!n || n.left || !n.was) { if (n) n.left = true; return; }
    n.before = { at: s._letGoAt || null, older: s._letGoOlder === true };
    const was = n.was, k = of(s), unspoken = s._nextWaits === true, noted = W.copyNoted(s); let paid = false; if (noted) s._startAs = noted;   // (row B-f7b2: a copy that an earlier release opened)
    const each = (what, fn) => { try { fn(); } catch (e) { log.warn(`[standing] ${id}: ${what} of conversation ${was} did not end as it should (${(e && e.code) || 'an error'})`); } };
    each('what was staged', () => require('../turn-carry.js').leave(s));
    if (!unspoken && !ending) each('what its start still owed it', () => ops.owedLeft(id, s, was));   // (at an end whoever ends the window has noted it: conversation-ops noteRun)
    if (!unspoken) each('what it ran on', () => ops.savePicksLeft(id, s, was));   // (one nobody spoke to has no settings of its own)
    else if (s._forkSourceId) each('how it was to run', () => { n.gives = was; paid = branchGoes(id, s, was); });
    if (!unspoken && !ending && W.saysFor(s)) each('what it still owed', () => ops.owesNone(s));   // (a chat's: that is noted for the one before by now; what is pressed from here on is for the next one, conversation-ops waitsYet)
    browser().lets(s, n, { ending });   // (row B-8656: a browser that its start only owed it is no longer in any field of the window; and what it had asked a person over its browser is over)
    if (n.gives) each('how the next one runs', () => givesNow(s, n, n.gives));   // (as that stands at this moment, whichever it is: one nobody spoke to hands on whose it was to take)
    if (!unspoken) each('what stands under the name of the window', () => { early(id); const rights = W.rightsOf(s, n), did = goes(id, s, was, rights); if (!k.early) k.early = did === true ? null : { was, rights, bare: did === 'bare' }; });   // (…nor made anything: what stands there waits for the next one somebody speaks to)
    if (!ending) each('what it borrowed', () => forgets(id, s));   // (at an end the window's own teardown does)
    each('its sends', () => require('./sent-record.js').letGo(s));
    k.name = { name: s.name, explicit: s._nameExplicit === true };
    if (s._nameExplicit === true) n.name = s.name;   // (A NAME GIVEN BY HAND GOES ALONG, 主开发 r17938: the one that is left keeps it, and the next one that begins here has it too: adopt)
    if (W.byLocks(s) && !ending) k.sides = itsOwn(s);
    const patch = clearSides(s, was), list = (s._letGoThreads || []).filter((x) => x !== was);
    // the newest last: one nobody spoke to stands before the last that somebody did, for that one is who the groups of the start are asked of
    s._letGoThreads = require('./boot-restore.js').letGoThreadsOf(unspoken && list.length ? [...list.slice(0, -1), was, list[list.length - 1]] : [...list, was]);
    if (!unspoken || !list.length) { s._letGoAt = now(); s._letGoOlder = n.older; }
    s._begunId = null; s._nextWaits = false;
    s.name = plainName(id); s._nameExplicit = false; const nameAsk = require('./name-ask.js').current()?.anew(s) || null;   // (row B-333c: a name of its own is asked for the next one too)
    n.left = true;
    if (!ending) keepMeta(id, s, { claudeSessionId: null, backendSessionId: null, ...patch, ...(noted ? { startAs: noted } : {}), ...((unspoken && !paid) || !s._picks ? {} : { picks: s._picks, savedAtStart: s._savedAtStart || null }), ...(unspoken ? ops.ticksOf(s) : {}), name: s.name, nameExplicit: false, nameAsk, letGoThreads: s._letGoThreads, letGoAt: s._letGoAt, letGoOlder: s._letGoOlder, begunId: null, nextWaits: false, nobody: n });
    log.log(`[standing] ${id}: ${ending ? 'the window ends' : 'its program went on'}: conversation ${was} is let go`);
  }
  /** what a start call told on the two facts alone moved, taken back: that conversation is not this window's */
  function untell(id, s) {
    const k = of(s); if (!k.told) return; k.told = null;
    try { require('../turn-carry.js').leave(s); } catch { }
    for (const f of SEEN) if (s[f] !== null && s[f] !== undefined) s[f] = emptied(s[f]);
    keepMeta(id, s, { seenMarks: null });
  }
  function back(id, s, more = {}, seen = null) {   // `more`: what else its record takes in the same change (goesHome) · `seen`: { program: its start, at: when it took this one up } of a Claude terminal here, by its lock
    const n = W.nobodyOf(s), k = of(s), was = n.was; untell(id, s);
    const ids = LC().idFields(s, was); s.claudeSessionId = ids.claudeSessionId; s.backendSessionId = ids.backendSessionId; s._nobody = null;
    require('./sent-record.js').adoptFor(s);   // (told that the id was let go, it is told that it is back)
    const patch = { ...ids, nobody: null };
    if (n.left) {
      s._letGoThreads = require('./boot-restore.js').letGoThreadsOf((s._letGoThreads || []).filter((x) => x !== was));
      s._begunId = n.begun ? was : null; s._begunNot = n.older ? { is: 'older', why: n.resumed ? 'resumed' : 'before', id: was, groups: [] } : null;
      s._nextWaits = n.waits === true; if (n.waits) Object.assign(patch, ops.ticksOf(s, { waits: true }));   // (one nobody had spoken to waits for its first word still)
      if (n.before) { s._letGoAt = n.before.at; s._letGoOlder = n.before.older; }   // …and its approvals, its pages and its jobs stand under the name they were made by (W.windowScope, W.windowSince)
      if (k.name) { s.name = k.name.name; s._nameExplicit = k.name.explicit; }
      Object.assign(patch, { nextWaits: s._nextWaits, letGoAt: s._letGoAt, letGoOlder: s._letGoOlder, letGoThreads: s._letGoThreads, begunId: s._begunId, begunNot: s._begunNot, name: s.name, nameExplicit: s._nameExplicit });
    }
    if (seen) between(s, n, was, seen.program);
    if (s._fronts && s._fronts.list[s._fronts.list.length - 1].of !== was) Object.assign(patch, inFront(s, was, was, (seen && seen.at) || now()));   // (what the older one left running is not this one's)
    Object.assign(patch, browser().back(s));
    k.heardAt = now(); counts.back++;
    keepMeta(id, s, { ...more, ...patch }); payOut(id, s); finish(id, s);
    log.log(`[standing] ${id}: its program runs conversation ${was}: the window is that one's again`);
  }
  /** ITS PROGRAM NEVER LEFT THE ONE BEFORE (row B-9a0f, round 991). A Codex lock with no file is taken as the next conversation at the command; a helper's looks the same till its file is there. That file says so by its own head, and the program has the one in front that it had before (`far.aside`: the helper's
   *  lock is the newer one, so nobody brought that one back): what was taken between was never a conversation of this window, and the one before is its own again, whichever the law says of one that is brought back. `took`: a step for each that a lock alone began, the last one last, each with the fact of the
   *  moment the one before it was let go and what the window had then (adopt); a person may have begun one of them (nobody has spoken there), and a helper the next. Behind a start of the hub the record says whose it is, and what that one had (its settings as they stood, its rows of Artifacts) is read anew,
   *  or gone → { ids: what was taken for nothing, steps: those before, n, name, had, sides } or null: it is not so */
  const HAD = ['_bornHere', '_forkSourceId', 'forkedFrom', '_birthBind', '_picks', '_savedAtStart'];
  function neverLeftIt(id, s, n, far) {
    const aside = far.aside || [], x = far.says.id, { took } = of(s), list = s._letGoThreads || []; if (!n.was || n.was === x || !aside.includes(n.was) || !mine(id)(x)) return null;
    if (took.length && took[took.length - 1].x === n.was) for (let i = took.length - 1; i >= 0 && aside.includes(took[i].x); i--) if (took[i].n.was === x) return { ...took[i], ids: took.slice(i).map((t) => t.x), steps: took.slice(0, i) };
    if (!list.includes(x)) return null;
    const waits = !(far.head && far.head.answered), older = !waits && s._letGoOlder === true;   // (one that nobody has spoken in is owed what the start gave, as the helper's was)
    return { ids: [...list.filter((y) => aside.includes(y)), n.was], steps: [], n: { was: x, named: n.was, begun: !older, older, gives: null, waits, since: n.since, left: true, why: null }, name: null, sides: {}, had: waits ? { _savedAtStart: s._savedAtStart ? { ...s._savedAtStart, id: x } : null } : { _birthBind: null, _picks: { saved: true }, _savedAtStart: null } };
  }
  function neverLeft(id, s, { ids, steps, n, name, had, sides }) {
    const k = of(s), it = W.nobodyOf(s), patch = !it.left && it.waits ? { ...ops.ticksOf(s) } : {};   // (what was ticked at the start is owed to no helper)
    for (const y of ids) TURNS.moved(s, y, n.was);
    // NOT THE LET-GO OF THE LAW: what the window has borrowed or asked since is the one's that runs on. What was staged for the helper's, and that its id was reported, is taken back
    if (!it.left) for (const fn of [() => require('../turn-carry.js').leave(s), () => require('./sent-record.js').letGo(s)]) try { fn(); } catch (e) { log.warn(`[standing] ${id}: what was noted for a helper's conversation did not go as it should (${(e && e.code) || 'an error'})`); }
    const went = require('../browser-goes-on.js').wentOf(s._browserWent).filter((w) => !ids.includes(w.to)); k.took = steps; k.name = name || { name: s.name, explicit: s._nameExplicit === true };
    for (const [f, v] of Object.entries(sides || {})) s[f] = under(v, s[f]);
    Object.assign(s, had, { _letGoThreads: (s._letGoThreads || []).filter((y) => !ids.includes(y)), _browserWent: went.length ? went : null, _nobody: { ...n } });
    for (const [r, f] of Object.entries(SIDES.RECORD)) if (Object.hasOwn(sides || {}, f)) patch[r] = s[f];
    keepMeta(id, s, { ...patch, forkSourceId: s._forkSourceId || null, forkedFrom: s.forkedFrom || null, startOwes: s._birthBind || null, picks: s._picks, savedAtStart: s._savedAtStart || null, browserWent: s._browserWent });
    log.log(`[standing] ${id}: ${ids[ids.length - 1]} is a helper's, whose file came late: its program never left conversation ${n.was}`); back(id, s);
  }
  /** A BRANCH THE WINDOW TOOK AT ONCE, left before a word (row B-69d0): it is no empty conversation, it holds what was said in the one it was made of. How it was to run is saved with it, and what the window's start gives each of its conversations → true: its note has it, and
   *  takes from itself from here on; the list takes nothing now: both are laid once it does, and the note stays */
  function branchGoes(id, s, x) {
    const { takes = null, stood = null, ...note } = s._savedAtStart && s._savedAtStart.id === x ? s._savedAtStart : {}; if (!takes || takes === x) return false;
    const took = ops.takesSaved(id, s, takes, { to: x, wrote: () => { }, stood: stoodBack(stood) }); ops.savePicksLeft(id, s, x, { next: true, ticks: false }); if (!took) return false;
    s._savedAtStart = { id: x, ...W.owedMarks({ saved: { ...note, ...took } }).saved, takes: x }; return true;
  }
  /** WHAT A PERSON'S NARROWER WORD IS STILL OWED TO (`_outOwed`, the record's `outOwed`): the conversations proven begun in this window for which it could not be written yet, each { id, kind, after: what it was begun after, why }.
   *  It is the window's, whatever its program runs by now, and is paid as soon as the list can be written: at its next call, look and end. One that is owed is taken as the window's own without a second
   *  proof (a branch cannot give one after a start of the hub); but for one that is not proven (kind W.UNPROVEN, row B-1222): its note only says what is still to be written, and no start of it opens before that. `waiting`: the note of `x`, one proven begun here */
  const waiting = (s, x) => (s._outOwed || []).find((o) => o.id === x && o.kind !== W.UNPROVEN);
  const keepOwed = (id, s) => keepMeta(id, s, { outOwed: W.outOwedKept(s._outOwed) });
  const keepOut = (id, s, list, hush = false) => { s._outOwed = list.length ? list.slice(-W.RAN_MAX) : null; keepOwed(id, s); if (!hush && stands(id, s) && W.nobodyOf(s)) broadcast(); };   // (its bar says why at once)
  /** `stays`: written, and its note is left to the look that takes it · `quiet`: a look is about to wait for the disk (onItsWay): what is on its way is noted and no page is told of it, by whatever call it is asked for till that wait is over (`waits`) */
  function leftOut(id, s, one, { stays = false, quiet = false } = {}) {
    const k = of(s), rest = (s._outOwed || []).filter((o) => o.id !== one.id), r = along(id, one.after, one.id, s.host ? '' : s.backend || 'claude', s.host || ''); k.air = r === 'not_landed';
    if (r === 'not_landed' && !(s._outOwed || []).some((o) => o.id === one.id)) log.log(`[standing] ${id}: what conversation ${one.after[0] || 'before'} is left out of is not on disk yet for ${one.id}: ${one.kind === W.UNPROVEN ? 'no start of it opens' : 'the window is nobody'} until it is`);
    if (r !== true) { const was = (s._outOwed || []).find((o) => o.id === one.id), why = W.OUT_WHY[r] || 'list', full = why === 'full' ? fullRow(one.id) : null, hush = r === 'not_landed' && (quiet || k.waits === one.id) && (!was || was.quiet === true); if (!was || !!was.quiet !== hush || was.why !== why || was.kind !== one.kind || JSON.stringify(was.full || null) !== JSON.stringify(full)) keepOut(id, s, [...rest, { id: one.id, kind: one.kind, after: was ? was.after : one.after, why, ...(hush ? { quiet: true } : {}), ...(full ? { full } : {}), ...W.owedMarks(was), ...(was && was.landing ? { landing: true } : {}) }], hush); return false; }
    const bare = one.kind === W.UNPROVEN, done = s._outDone || [];   // (no look takes that one: nothing waits for its note)
    if ((!stays || bare) && rest.length !== (s._outOwed || []).length) keepOut(id, s, rest);
    if (bare && !done.includes(one.id)) { s._outDone = [...done, one.id].slice(-W.RAN_MAX); keepMeta(id, s, { outDone: s._outDone }); } return true;   // (once, for as long as the window lives, whichever it runs in between. One that is proven is let go by this window, and so held)
  }
  /** WHAT IS OWED TO ONE THAT A LOOK WOULD TAKE IS NOTED FIRST, AND THEN THE DISK IS WAITED FOR (B-574d): some ms on a well disk, LAND_MS and no longer, well within the look's own bound; past it, or where the disk refuses, the window stays nobody, and the landing asks again (`grantsLanded`).
   *  First, with whose settings it takes and whether somebody spoke to it: by the end of that wait another call may have the turn, its program may have gone on, the window may have ended or the hub, and each of them finds it by its note → a promise, or null: written, or refused (noted, and told) */
  const onItsWay = (id, s, one, { takes = null, spoken = false } = {}) => {
    const k = of(s); if (leftOut(id, s, one, { stays: true, quiet: true }) || !k.air) return null;
    if (takes) gaveTo(id, s, one.id, takes); marked(id, s, one.id, 'spoken', spoken);
    k.waits = one.id; return within(landing(one.id), LAND_MS).finally(() => { k.waits = null; });
  };
  /** (what a window that is nobody may run now, and what a call `names`, is left to the next look, which takes it by this very note; not at its `end`. The others are written, and their notes stay while the one it runs is not judged yet: it may be a branch of one of them, row B-69d0. One that is not proven is taken by no look, and what showed whose it is may be gone, the call of a clear: it is written here, whichever runs) */
  const payOut = (id, s, { end = false, names = null } = {}) => { const n = end ? null : W.nobodyOf(s), looks = end ? [] : [...(n ? W.mayRunIds(s) : []), names]; for (const o of (s._outOwed || []).slice()) if (o.kind === W.UNPROVEN || !looks.includes(o.id)) leftOut(id, s, o, { stays: !!n && !n.why }); };
  /** …and what is known of one that is owed stands beside it, in the record too, for the hub may be started again before that one is left (W.owedMarks) */
  const marked = (id, s, x, as, what = true) => { const o = waiting(s, x); if (!o || !what || o[as]) return; o[as] = what; if (as === 'saved') o.landing = true; keepOwed(id, s); if (as === 'saved') landed(id, s, x); };
  /** …whose settings it takes, and those as it began: one fact, written together and once. One that names somebody already keeps that, also where how that one stood is not known: it is read as it is laid then */
  const gaveTo = (id, s, x, { gives = null, stood = null }) => { const o = (s._outOwed || []).find((y) => y.id === x); if (!o || !gives || o.gives) return; o.gives = gives; if (stood) o.stood = stood; keepOwed(id, s); };
  /** …that it is saved stands in the record only once the list is on disk (row B-69d0): a hub that ends in between does not take it for saved */
  const landed = (id, s, x) => ops.onDisk().then((ok) => { const o = ok && (s._outOwed || []).find((y) => y.id === x); if (!o || !o.landing) return; delete o.landing; keepOwed(id, s); }).catch((e) => log.warn(`[standing] ${id}: whether the settings of conversation ${x} are saved could not be asked (${(e && e.code) || 'an error'})`));
  /** …and one that is owed and that its program leaves, or whose window ends, before the window took it: how the one before it is saved to run (`gives`: a stricter mode, what narrows its tools, a login of this computer's own that was picked) is
   *  saved with it, as its first word would have had it, then what it ran on here and what the window's start gives each of its conversations; once (`saved`), so that what a person changes there since stands; where the list takes nothing now, not before it has. Nothing else says who
   *  pays for it. (One that nobody spoke to has none, as ever, but for the first of a window that a Restart began, which has all that its own create stated. That one paid, the window is no longer before its first: the next one is as after a clear of it, and takes its saved settings along at the first word) */
  const ranBefore = (o) => o.spoken || o.kind === 'branch';   // (a branch holds what was said in the one it was made of)
  const owedGoes = (id, s) => {
    const n = W.nobodyOf(s), o = n && waiting(s, n.named), pressed = !!o && !!pressedOf(s); if (pressed) marked(id, s, o.id, 'spoken');   // (a press by hand in a chat is a word to the one it waits for)
    const x = o && !o.saved ? o.id : null; if (!x || !(n.first || ranBefore(o))) { if (pressed) ops.pressedLeft(s, o.id); return; } const { gives, stood } = o.gives ? o : n, { first } = n;
    const wrote = (config) => { const note = s._savedAtStart; marked(id, s, x, 'saved', W.owedMarks({ saved: { ...(note && note.id === x ? note : {}), ...config } }).saved); }; let took = {};   // (`note`: what owedLeft wrote for a first one)
    if (first) { ops.owedLeft(id, s, x, { all: true }); delete n.first; }
    else if (gives) took = ops.onWayTo(x) ? null : ops.takesSaved(id, s, gives, { to: x, wrote, stood });   // (a carry that waits for the list is asked for once: left again before that, nothing more is; one that failed is asked for again)
    if (ops.savePicksLeft(id, s, x, { next: true, name: n.name }) && took) wrote(took);
    if (first) givesNow(s, n, x);
    if (pressed) ops.pressedLeft(s, x);
    return true;
  };
  /** …and from the moment its program goes on, the next one takes from `x`, as that one stands then */
  const givesNow = (s, n, x, o = null) => { const stood = stoodNow(s, x, o); n.gives = x; if (stood) n.stood = stood; else delete n.stood; };
  /** THE VAULT WAS UNLOCKED: what waited for it is written now, in the act of the unlock, whichever window runs that conversation or none, and whichever its window went on with; and a window that was nobody for it alone is its next conversation's at once */
  const payAll = () => { owedYet(); for (const [id, s] of [...activeSessions]) if (s && s._outOwed) paying(id, s, 'at the unlock'); };
  // (`seen`: where that one look had no answer it is the first of a chain: a terminal whose program rings no bell, for its hooks are not trusted, would wait for the next unlock)
  const paying = (id, s, when) => {
    const seen = {}; return (W.nobodyOf(s) ? askNow(id, s, { seen }) : Promise.resolve()).then(() => { if (stands(id, s)) payOut(id, s); }).catch((e) => log.warn(`[standing] ${id}: what it owes was not paid ${when} (${(e && e.code) || 'an error'})`))
      .then(() => { if ('look' in seen && (!seen.look || seen.look.why === 'no-answer') && stands(id, s) && W.nobodyOf(s)) ring(id, s); });
  };
  /** A WRITE OF THE GRANTS LANDED (B-574d, 主开发 r17625): a window that is nobody because what its next conversation is left out of was not on disk yet is asked again, by itself (the store has asked itself first) */
  const grantsLanded = () => { for (const [id, s] of [...activeSessions]) if (s && (s._outOwed || []).some((o) => o.why === 'list')) paying(id, s, 'at the landing'); };
  /** BEFORE A START OF `x` IS JUDGED (startHeld): what is owed to it and can be written now is written, and is on disk, within a look's bound → a promise; null: nothing is owed */
  const paid = (x) => (owesYet(x) && startHeld(x) ? within(landing(x), LOOK_MS) : null);
  /** MAY CONVERSATION `x` BE STARTED: not while a person's narrower word is owed to it → null, or the refusal by name. It is written now where it can be. `stillOwed`: the list's own note of it, which stands when its window has ended and
   *  the hub was started again */
  function startHeld(x, name) {
    for (const [id, s] of activeSessions) { const o = s && (s._outOwed || []).find((y) => y.id === x); if (o && !leftOut(id, s, o, { stays: W.mayRunIds(s).includes(x) })) return W.leftOutRefusal({ id: x, name, why: (s._outOwed.find((y) => y.id === x) || o).why, full: fullRow(x) }); }
    const r = stillOwed(x); return r === true ? null : W.leftOutRefusal({ id: x, name, why: W.OUT_WHY[r] || 'list', full: fullRow(x) });
  }
  /** …AND OF A START WHOSE OWN TYPED ARGUMENTS BRING ONE BACK (W.typedBack). By its whole id: that one alone is asked. Else which one is not known before it runs, so it waits while something is owed: a `--continue` to one
   *  that lies in the start's own folder, a list to pick from to any; but for what waits for the vault alone: a locked vault hands nothing out, and its unlock writes that first (payAll). It reaches the conversations of the machine it starts on and no others, and the note of what is
   *  owed names that machine, whether its window still stands or not (row B-8656). Another machine's folders are not read here, so either of the two waits for each of its own → null, or the refusal by name */
  async function typedHeld(args, cwd, host = null, { backend = 'claude' } = {}) {
    const listed = W.listsBack(backend, args), { ids, last, any } = listed ? { ids: [], last: false, any: true } : W.typedBack(args); for (const x of ids) { const due = paid(x); if (due) await due; const no = startHeld(x); if (no) return no; }
    const owed = last || any ? owedYet().filter(([x, r, on]) => W.OUT_WHY[r] !== 'locked' && (on || '') === (host || '') && (!listed || W.madeByCodex(x))) : []; if (!owed.length) return null;   // (`listed`: Codex's own list reaches its own alone)
    const near = any || host ? null : await within((async () => { const real = await fsp.realpath(cwd).catch(() => cwd), out = []; for (const [x] of owed) { const at = [await fileOf(x, cwd), real === cwd ? { gone: true } : await fileOf(x, real)]; if (!at.every((f) => f && f.gone)) out.push(x); } return out; })().catch(() => null), LOOK_MS);
    for (const x of near || owed.map(([y]) => y)) { const due = paid(x); if (due) await due; const no = startHeld(x); if (no) return no; }   // (a list reaches them all; of a folder that could not be read, any may lie there)
    return null;
  }
  /** A RESTART BEGAN THIS WINDOW: `ran` = what the one before it ran, and its name. Is one of them left out of anything, the window is nobody from its start on, and the first id its program names is left out there too
   *  before it answers anywhere (lookNow, adopt): the road of a clear → that fact, or null: no such word, and the window is as any new one. `rings`: …and its program is asked, once the window stands */
  const begins = (ran) => { const fact = W.nobodyYet(ran || [], now()); return fact.ran && leaves(fact.ran) ? fact : null; };
  /** …AND ONE WHOSE GOING-ON IS NOT FOLLOWED (a Codex terminal nobody had spoken in, row B-9a0f; 主开发 r19021): till its conversation has an id it is known by its window's name alone, so that name is left out wherever the one before it was, and that is on the disk before
   *  its program starts → null, or the refusal by name: then nothing starts, and nothing is owed. It stands on each list IN THE PLACE of the window that ended (`of`), whose name answers for nobody any more: added beside it, every Restart left an entry there that nothing takes away. `placed`: the name → the one that
   *  has its place, so that a second page, which pressed «Restart» in the same moment and names the window that ended, leaves its own out too */
  const placed = new Map(), PLACED_MAX = 200, placeOf = (was, x) => { placed.delete(was); placed.set(was, x); if (placed.size > PLACED_MAX) placed.delete(placed.keys().next().value); };
  const byItsName = (id) => `webui:${id}`;   // (what a window is called on a list till it has a conversation)
  async function nameLeftOut(id, ran, of = '', seen = true) {   // `seen`: this hub saw that window run, or end; of one it knows nothing of nobody can say that it ended, and its name stays
    const was = of ? byItsName(of) : ''; ran = [...ran]; for (let n = placed.get(was); n && !ran.includes(n); n = placed.get(n)) ran.push(n);
    if (!ran.length || !leaves(ran)) return null;
    const x = byItsName(id), instead = of && seen && !activeSessions.has(of) ? was : '', before = placed.get(was), until = now() + LAND_MS; if (instead) placeOf(was, x);   // (at once: the lists have it from this write on, and the second page may ask while the disk is waited for)
    let r = byName(x, ran, instead); while (r === 'not_landed' && now() < until) { await within(landing(x), Math.max(1, until - now())); r = byName(x, ran, instead); }
    if (r === true) return null;
    if (instead && r !== 'not_landed') { if (before) placeOf(was, before); else placed.delete(was); }   // (nothing was written: that name stands where it stood)
    letsGo(x); log.warn(`[standing] ${id}: a restart begins nothing: what ${was || ran[ran.length - 1]} was left out of could not be written for it (${r})`);
    return W.anewRefusal(W.OUT_WHY[r] || 'list');
  }
  /** WOULD A RESTART OF THIS WINDOW, which ends its program first, BE REFUSED BEHIND THAT END (nameLeftOut, above; round 1 of step two)? Asked by the page before it ends anything, and nothing is written → null, or why, in a person's words. (A Claude's new window is nobody till that is written, and begins all the same) */
  function anewHeld(id, s) {
    if (!W.byLocks(s) || !stands(id, s)) return null;
    const name = byItsName(id), ran = [...new Set([...(s._letGoThreads || []).slice(-1), ...((W.startAsNow(s) || {}).ran || []), name])], r = leaves(ran) ? could(ran, name) : true;
    return ops.marksUnread && ops.marksUnread() ? W.anewHeldWords('unread') : r === true ? null : W.anewHeldWords(W.OUT_WHY[r] || 'list');
  }
  /** …AND THE FIRST ID SUCH A TERMINAL HAS IS LEFT OUT WHERE ITS WINDOW'S NAME WAS (主开发 r19078), before that id is set: the next window of that conversation has another name, and nobody knew any more what a person had left it out of. Exceptions alone, never a grant: an older conversation may have
   *  been brought back in it. On each list in the place of the window's name, for one open window that stands there twice is one that no dialog can save. What cannot be written now waits in the store's own note under the id: the window is left out by its name till then, and a start of that
   *  conversation asks for it (startHeld) */
  function firstId(id, s, x) {
    const was = byItsName(id), here = s.host ? '' : s.backend || 'claude'; if (!x || !leaves([was])) return;
    const r = byId(x, [was], was, here, s.host || ''); placeOf(was, x);
    if (r !== true && r !== 'not_landed') log.warn(`[standing] ${id}: what this terminal was left out of could not be written for its conversation ${x} (${r}): it waits, and no other window opens that conversation until it is`);
  }
  /** …AND WHERE ITS MACHINE OPENED A NEW PROGRAM there and that conversation was let go (boot-restore letGoThread), the window is known by its name alone again: that name is left out where the conversation is */
  function nameAgain(id, x) {
    if (!x || !leaves([x])) return; const r = byName(byItsName(id), [x], '', false);
    if (r !== true && r !== 'not_landed') log.warn(`[standing] ${id}: what conversation ${x} is left out of could not be written for the terminal that let it go (${r}): it waits`);
  }
  const rings = (id, s) => { if (W.nobodyOf(s) && stands(id, s)) ring(id, s); };
  /** is a person's narrower word owed to `x` still: read, and nothing written (a wake that waits for it asks) */
  const owesYet = (x) => owes(x) || [...activeSessions.values()].some((s) => s && (s._outOwed || []).some((o) => o.id === x));
  function adopt(id, s, x, kind, answered = false, { from = null, takes = null, had = null } = {}) {   // `from`: whose branch it is, by its head; `takes`: whose settings it takes, and as they stood when it began; `had`: what is saved with it already (a chat, chatBack)
    const k = of(s), n = W.nobodyOf(s), { was } = n, parent = kind === 'branch' ? from || was : null, word = answered, o = (s._outOwed || []).find((y) => y.id === x) || {}, { saved = had } = o, { gives, stood } = o.gives ? o : takes || n;   // (`saved`: it was left once before, and what it was to take is saved with it since: these)
    if (!leftOut(id, s, { id: x, kind, after: W.leftWith(n) })) return false;   // WHAT A PERSON LEFT THE ONE BEFORE OUT OF is written for this one BEFORE its id answers anywhere; where it cannot be written now the window stays nobody, and is asked again at its next call
    if (k.told && k.told !== x) untell(id, s);
    const step = W.byLocks(s) && was && !answered ? { x, n: { ...n }, name: k.name, had: Object.fromEntries(HAD.map((f) => [f, s[f] ?? null])), sides: k.sides } : null, on = !!step && n.waits === true && k.took.length > 0 && k.took[k.took.length - 1].x === was;   // (`on`: nobody had spoken in the one before it either)
    k.took = step ? [...(on ? k.took : []), step].slice(-W.RAN_MAX) : [];
    k.told = null; s._nobody = null; const home = s._home ? { home: s._home = k.parked = null } : {}; if (kind === 'clear' && n.first !== true && !W.saysFor(s)) TURNS.moved(s, was, x);   // (a terminal's clear, or a new one in Codex; a chat's: goesTo) · `home`: row B-0848, step two: with a next one of its own the way back to the one before an older one is over
    s._bornHere = !parent; s._forkSourceId = parent; s.forkedFrom = parent ? [parent] : null;   // (before its id is reported: the report links it to its parent)
    if (s._nameExplicit !== true && n.name) { s.name = n.name; s._nameExplicit = true; }   // (given by hand to the one before it; a name typed since goes before it. Its own saved name from its first word on, as the others)
    const { yes } = s._savedAtStart || {}; if (pressedOf(s)) answered = true;   // (a yes that a person gave in this run is the run's, which goes on · a press by hand while it was nobody is a word to this one)
    const patch = ops.beginsHere(s, x, { first: n.first === true });
    s._savedAtStart = { id: x, permission: '', effort: '', account: '', ...(saved ? { ...saved, takes: x } : gives ? { takes: gives, ...(stood ? { stood } : {}) } : {}), ...(yes ? { yes } : {}) };   // nothing is saved with it yet, or what VibeSpace wrote there (its own from then on, and what it hands on): its id with every value, blank where there is none, never «not known»; `takes`: whose saved settings it has from its first word on, `stood`: those, as it began
    if (s._nameExplicit !== true && s._startGave && s._startGave.name) { s.name = s._startGave.name; s._nameExplicit = true; }   // (a name stated in the start's form is among what is owed, but where a person typed one since the let-go, row B-04ef; else the window's plain name, given at the let-go)
    k.heardAt = now(); counts[kind]++;
    const goes = browser().begins(id, s, n, x, { word });   // THE WINDOW'S BROWSER GOES ALONG (row B-8656, 主开发 r18314): said in the one patch of its ids, and done behind it, once that is on the disk and somebody has spoken to it (a press by hand is no word: `word`)
    const put = keepMeta(id, s, { ...patch, ...goes, ...home, nobody: null, name: s.name, nameExplicit: s._nameExplicit === true, forkSourceId: parent, forkedFrom: s.forkedFrom, savedAtStart: s._savedAtStart });
    if (goes && goes.browserWent) browser().landed(id, s, put);
    finish(id, s);
    log.log(`[standing] ${id}: its program went on with conversation ${x}, begun here by a ${n.first ? 'restart' : kind}: the window is that one's now`);
    if (answered) ops.firstPrompt(id, s);   // (spoken to since: at a start of the hub it may have been cleared days ago)
    return true;
  }

  // ── an older one (row B-0848, step two: the rule is src/older-in-place.js, and what is kept for such a one is asked of src/server/older-in-place.js) ──
  /** does another window run `x`, or may, or is a start of it on its way: then it stays there */
  const elsewhere = (id, x) => !mine(id)(x) || [...activeSessions].some(([wid, o]) => wid !== id && o && wentOnIn(o) === x);
  /** A MESSAGE WAS SENT TO THE ONE THAT WAS BROUGHT BACK HERE. By a call of the window's own program that names it, so it is that program's; that a person wrote it is asked of the call and of the window's keys (O.promptOf, O.wrote), and the lock says once more, behind every other
   *  wait, that the program runs that one. Where the window may go on with it, it does, before that call is answered; else it stays nobody's, and its bar says why. Longer than the call can wait: it is answered as ever, and what is decided stands from then on */
  async function speaksToOlder(req, s, id, call, came, turn0) {
    const said = O.promptOf(req); if (!said) return; const k = of(s), n = W.nobodyOf(s), x = call.id, { prompted } = k; if (said.plain) k.prompted = Math.max(prompted, came);   // (one that the program made uses up no key: what somebody typed meanwhile is sent behind it)
    if (!older || !n || n.named !== x || !W.olderHere(s) || !said.plain || !O.wrote(s, { since: k.came && k.came.id === x ? k.came.at : n.since, prompted })) return;
    const over = () => !stands(id, s) || W.nobodyOf(s) !== n || n.named !== x || !W.olderHere(s) || (!!n.heard && n.heard !== x), turn = {}; k.judges = turn;   // (one message at a time: a later one is judged by itself)
    const due = paid(x); if (due) await due; if (over()) return;
    const its = await older.itsOf(x, { cwd: k.cwd || s.cwd }), before = said.mode === 'plan' ? n.mode || await older.modeBefore(s, k.cwd || s.cwd) : ''; if (over()) return;   // (`n.mode`: the last one it was in that was no plan, by its own prompts: a mode changed inside a terminal is heard there alone)
    const begun = await turnBegan(id, s, x, { ...turn0, came, over: () => over() || k.judges !== turn }); if (!begun) return; if (begun.is === 'rests' && k.sent === came) k.sent = turn0.last; if (begun.is !== 'begins' && begun.is !== 'not-told') return;
    if (startHeld(x)) { broadcast(); return; }   // (what a person left the one before it out of is owed to it still: its bar says so)
    let stays = elsewhere(id, x) ? 'elsewhere' : begun.is === 'not-told' ? 'not-told' : O.staysOf({ backend: s.backend || 'claude', its, run: { named: said.mode, before, tools: s._toolPick, words: O.typedOf(s), own: older.args() } }); let next = null; if (!stays) { next = olderIs(id, s, x, its, said.mode); if ((its.ran && !ops.keepsRan(s.backend || 'claude', x, its.ran)) || (s._poolPin && !pinned(s, null))) stays = 'not-read'; }   // (all that is to stand is made first: a value that lacks there stops this with nothing touched. WHO PAYS FOR IT LATER is saved with it before the record that says so goes)
    if (stays) { if (n.stays !== stays) { n.stays = stays; keepMeta(id, s, { nobody: n }); broadcast(); } log.log(`[standing] ${id}: somebody wrote to conversation ${x}, and the window does not go on with it (${stays})`); return; }
    const words = O.typedOf(s), tools = s._toolPick, own = older.args(); takesOlder(id, s, x, next, begun); how.set(req, 'own');
    k.act = { x, came, mode: said.mode, stays: (mode) => O.staysOf({ backend: s.backend || 'claude', its, run: { named: mode, before, tools, words, own } }) };
    require('./member-holds.js').wrote(s);   // (a person's words end its hold in a team; as they were typed the window was nobody's yet, so nobody could say whose hold that is)
  }
  /** DID A TURN OF ITS PROGRAM BEGIN WITH THAT PROMPT (O.turnAt), and does the program run `x`: by its own record, read behind every other wait, and asked again for as long as it says that it rests: the program may write it some ms behind the call → { is: a word of turnAt, program: its start, at: when it took up `x` }, or null: it is over, or runs another one */
  async function turnBegan(id, s, x, { came, last, rest, over }) {
    const k = of(s); for (let i = 0; ; i++) {
      const w = await witnessOf(id, s), lock = w ? await lockOf(w.pid) : null, says = lock ? W.lockSays(lock, w) : null, word = O.wordOf(lock); if (over() || !says || says.id !== x) return null;
      if (word.is === 'idle') { k.rest = Math.max(k.rest, word.at); if (word.at <= came) rest = Math.max(rest, word.at); }
      const is = O.turnAt(word, { rest, last, came }); if (is !== 'rests' || i >= TURN_LOOKS_MS.length) return { is, program: w.start, at: says.at };
      await new Promise((r) => { const t = later(r, TURN_LOOKS_MS[i]); if (t && t.unref) t.unref(); }); if (over()) return null;
    }
  }
  /** a prompt of the window's own program, in whichever conversation → what stood as it came: { last: when the one before it came, rest: when the program last said that it rests }. THE MODE IT NAMES is kept of one that began a turn: that the program rested since the one before is known here already. Where it did not, or nobody
   *  read that, a mode that differs is nobody's word, and what stood before a plan is not known from then on */
  function sends(id, s, said, came) {
    const k = of(s), n = W.nobodyOf(s), last = k.sent, rest = Math.max(k.rest, restedAt(s)); k.sent = came; const was = k.mode || (n && n.mode) || '';
    if (said.mode && said.mode !== 'plan' && said.mode !== was) { k.mode = rest > last ? said.mode : 'unknown'; if (n) { n.mode = k.mode; if (n.why) keepMeta(id, s, { nobody: n }); } }
    return { last, rest };
  }
  const toOlder = (req, s, id, call, came, turn0) => within(speaksToOlder(req, s, id, call, came, turn0).catch((e) => log.warn(`[standing] ${id}: whether the window goes on with conversation ${call.id} was not judged (${(e && e.code) || 'an error'})`)), W.CALL_MS);
  /** …AND THE WINDOW IS THAT ONE, AS ITSELF: every field by one table (src/session-sides.js OLDER). What it had of the one before it is put by, once: gone on with another older one from here, the way home is still to that first one. In one change of its record */
  function olderIs(id, s, x, its, mode) {
    const n = W.nobodyOf(s), k = of(s), typed = s._nameExplicit === true ? s.name : '';   // (`typed`: a name given to the window while this one stood there is this one's)
    const home = s._home || O.homeOf(s, n, { name: k.name || { name: n.name || plainName(id), explicit: !!n.name } }), name = typed || its.name;
    return O.olderFields({ ...LC().idFields(s, x), _nobody: null, _home: home, _begunNot: { is: 'older', why: 'resumed', id: x, groups: [] },
      name: name || plainName(id), _nameExplicit: !!typed || its.given, _autoResume: its.autoResume, _picks: { ...SAVED }, _savedAtStart: its.note, _openedMode: its.opened, _permissionMode: mode, _argsLeftOut: true, _toolPick: O.pickHere(s.backend || 'claude', its, s._toolPick, O.typedOf(s)) });
  }
  /** a moment of this computer's clock as the kernel counts the start of a process (hundredths of a second since it started up, asleep too) */
  const startedBy = (at) => Math.round((uptime() - (now() - at) / 1000) * 100);
  /** `x` is in front from `at` on: what is begun from then on is its own (src/older-in-place.js ⑤) → what the record takes */
  function inFront(s, was, x, at, program = s._fronts && s._fronts.program) {
    const same = s._fronts && s._fronts.program === program; s._fronts = { program, list: O.frontsWith(same ? s._fronts.list : null, was, x, startedBy(at)) }; return { fronts: s._fronts };
  }
  /** …AND THE ONE THAT STOOD THERE WITH WHICH THE WINDOW NEVER WENT ON (a message to it changed nothing, and it works all the same): what it leaves running is its own too, and not `next`'s, which comes to the front behind it. Of several nobody here can say which began it: it is none of theirs */
  function between(s, n, next, program) {
    const last = s._fronts && s._fronts.program === program ? s._fronts.list[s._fronts.list.length - 1].of : n.was, of = (n.ran || []).length > (s._home ? 1 : 0) ? '' : n.named;   // (`ran`: behind an older one that was gone on with, the first of them is the one at home)
    if (n.left && n.since && n.named && last === n.was && of !== next) inFront(s, n.was, of, n.since, program);
  }
  function takesOlder(id, s, x, { fields, patch }, { program, at }) {
    between(s, W.nobodyOf(s), x, program); const k = of(s), front = inFront(s, W.nobodyOf(s).was, x, at, program); untell(id, s); if (!s._home) k.parked = browser().aside(s);
    Object.assign(s, fields); s.backendSessionId = fields.backendSessionId; s._letGoThreads = require('./boot-restore.js').letGoThreadsOf((s._letGoThreads || []).filter((y) => y !== x));   // (its id by name: whoever sets one reports it, below)
    k.name = null; k.took = []; k.onAgain = x;
    require('./sent-record.js').adoptFor(s); try { cut(); } catch { }
    k.heardAt = now(); counts.older++;
    keepMeta(id, s, { ...patch, ...front, home: s._home, letGoThreads: s._letGoThreads }); payOut(id, s); finish(id, s);
    log.log(`[standing] ${id}: somebody wrote to conversation ${x}, which was brought back here: the window goes on as that one`);
  }
  /** …and the record of its pool member did not take that now. The window shows the one that was pinned, and that record decides at the next start of the hub: it is written once more, and where it does not take it then either, the person hears of it */
  function pinsAgain(id, s, pin) {
    const t = later(() => { if (!stands(id, s) || s._poolPin !== pin || pinned(s, pin)) return;
      notice(`window-pin-${id}`, `VibeSpace could not write down which account of the pool “${s.name || id}” is pinned to. After the next start of VibeSpace it may run on another one. Pin it again in its window.`, { i18n: { key: 'VibeSpace could not write down which account of the pool “{name}” is pinned to. After the next start of VibeSpace it may run on another one. Pin it again in its window.', params: { name: s.name || id } }, journal: `a pin not written at the way home, ${id}` }); }, PIN_AGAIN_MS);
    if (t && t.unref) t.unref();
  }
  /** …ITS PROGRAM IS BACK IN THE ONE BEFORE IT, by its lock alone: what was put by is laid back, and the road is the one of every way back. The older one was let go by then as any that a window leaves */
  function goesHome(id, s, seen) { back(id, s, laysHome(id, s), seen); }
  /** …what was put by is the window's again, and it is nobody, with that one as the last it held → what the record takes */
  function laysHome(id, s) {
    const k = of(s), home = s._home, { fields, patch } = O.homeFields(home), own = s._poolPin || fields._poolPin; Object.assign(s, fields); if (own && !pinned(s, fields._poolPin)) pinsAgain(id, s, fields._poolPin);
    s._home = null; s._nobody = { ...home.n }; s._letGoThreads = [...home.list, home.n.was]; k.name = home.name;
    const dropped = browser().home(s, k.parked); k.parked = null; return { ...patch, ...dropped, home: null };
  }
  /** TWO PROMPTS OF ONE TURN, MOMENTS APART, AND TWO MODES. One of the two was made by hand in the very moment of a person's message, and nobody can say which: the wider one counts. Where that is wider than the older conversation may be, it is let go again, as any that a window leaves, and the window is nobody's as it was before that message.
   *  A mode that the person changes while the turn runs is named later than that, and is their own */
  function oneTurnTwoModes(id, s, mode, came) {
    const k = of(s), act = k.act; if (!act) return; if (W.heldIdOf(s) !== act.x || !s._home || came - act.came > O.BEGINS_MS || Math.max(k.rest, restedAt(s)) > act.came) { k.act = null; return; }
    if (!mode || mode === act.mode) return; const stays = act.stays(mode); if (!stays) { s._permissionMode = O.wider(s.backend || 'claude', act.mode, mode); keepMeta(id, s, { permissionMode: s._permissionMode }); return; }
    k.act = null; enter(id, s, act.x, { noted: false }); letGo(id, s); const more = laysHome(id, s);
    s._nobody = { ...s._nobody, named: act.x, since: now(), left: true, why: 'known', brought: true, calls: true, stays }; k.came = { id: act.x, at: now() }; k.onAgain = '';
    keepMeta(id, s, { claudeSessionId: null, backendSessionId: null, ...more, nobody: s._nobody, letGoThreads: s._letGoThreads, name: s.name, nameExplicit: s._nameExplicit === true }); finish(id, s);
    log.log(`[standing] ${id}: two prompts of one turn named two permission modes: conversation ${act.x} is let go again (${stays})`);
  }

  /** A TURN THAT BEGAN WITH NO PROMPT HOOK (a plan accepted with its context cleared): a tool's call while the window waits for the first word asks the conversation's own file, off the call, whether its program has
   *  answered in it. The call alone is no proof: a program the one before left running keeps the token */
  async function spokenTo(id, s) {
    const k = of(s), x = W.heldIdOf(s), t = now(); if (!x || t - k.asksSpoken < W.LOOKS_MS[3]) return; k.asksSpoken = t;
    if (told(s)) { const far = await farLook(id, s, { fresh: true }); if (far.says && far.says.id === x && far.head && far.head.answered && stands(id, s) && W.heldIdOf(s) === x) word(id, s); return; }
    const f = await fileOf(x, k.cwd || s.cwd), head = f && f.st ? await headIn(f.fp, f.st.size) : null;
    if (head && head.answered && stands(id, s) && W.heldIdOf(s) === x) word(id, s);
  }
  /** SOMEBODY SPEAKS TO THE CONVERSATION OF NOW: a person's message, a wake, a job's word, or its program's own answer. What its window's start gave it is paid, where a press by hand did not do that already (conversation-ops waitsYet), and then its browser is its own (row B-8656, 主开发 r18431: a press is no word there) */
  function word(id, s) { if (s._nextWaits === true) { ops.firstPrompt(id, s); if (W.byLocks(s)) broadcast(); } browser().spoken(id, s); }   // (a Codex terminal's row says that nobody has spoken in it: no longer)
  const waitsWord = (s) => s._nextWaits === true || require('./browser-goes-on.js').waits(s);
  /** A CONVERSATION THAT WAITS, AND THAT THE PROGRAM GOES ON FROM, TO `x` (`on`: another than the one it named): what is owed to it is saved with it, and whose settings `x` takes is said */
  function onFrom(id, s, n, x, on, goes) {
    if (goes && owedGoes(id, s)) unnamed(id, s);
    const by = on && n.left ? (goes && ranBefore(goes) ? goes.id : n.gives) : null; if (by && by !== x) givesNow(s, n, by, goes && goes.id === by ? goes : null);   // (…and the next one is as after a clear or a branch of that one, not of the one before them both; of an older one that was only brought back, the one before it, as that stands by now)
  }

  // ── a chat ──
  /** A CHAT WHOSE PROGRAM GOES ON WITH ANOTHER CONVERSATION (row B-8656, 主开发 r17938): a clear, or a plan accepted with a fresh start. ITS OWN STREAM SAYS SO, in a line that names the one that begins (`conversation_reset`). No lock is read for it and nobody is asked: the line comes from the program of this window alone, and
   *  a conversation that it names has nothing in it yet. So in the turn that line is read the window lets the one before go and holds the new one, by the functions of a terminal and by the same table; and it is nobody only while what a person left the one before out of is not on the disk for the new one
   *  too (some ms; longer with a locked vault, or a list that is full). That is tried again at each landing, at an unlock, and at the window's next call.
   *    · A LINE THAT IS LATE (a backlog, read as this hub comes back to a program that ran on without it) says what was so then. The last of them says what is so now, and they are judged a second behind it, each in its turn: one in between was the window's own too, for its line names it, and what a
   *      person left the one before out of is written for it as well
   *    · A LINE OF A TURN that names a conversation nobody spoke of (its clear was in no line this hub has) is judged the same way: one that another window holds, or a kept record, is left as it was before this row (src/window-conversation.js wentOnIn)
   *    · a line of one that was let go already says nothing
   *  `msg`: the clear's line, a turn's first (`init`), or an answer of the program itself, of which the first in a conversation that waits for its first word is that word, where no hook told of it */
  const LATE_MS = 1000, TYPED = ['clear', 'onboarding'], chatOf = (s) => { const k = of(s); return k.chat || (k.chat = { late: [], timer: null, waits: [], inside: new Map(), anew: false, draws: false }); };   // `late`: [{ id, spoken }], the newest last
  function said(id, s, msg, { late = false } = {}) {
    if (!W.saysFor(s) || !stands(id, s) || LC().liveForkPending(s)) return;   // (a fork that waits for its first message: its own first line is the one that adopts)
    const reset = msg.type === 'conversation_reset', x = reset ? msg.new_conversation_id : msg.session_id, held = W.heldIdOf(s), n = W.nobodyOf(s), c = chatOf(s);
    if (!W.idOk(x) || (!held && !n) || (s._letGoThreads || []).includes(x)) return;
    const answer = msg.type === 'assistant' && !!msg.message && msg.message.model !== '<synthetic>';
    if (x === held || (n && n.named === x)) { c.late = []; if (answer) spokenHere(id, s); return; }
    const from = reset && msg.session_id !== x ? msg.session_id : null;   // (the one it leaves, where the line speaks for that one still)
    if (reset && !late && !c.late.length && (!from || !held || from === held)) { goesTo(id, s, x, { spoken: !TYPED.includes(msg.trigger) }); return; }   // (a plan accepted with a fresh start goes on by itself: that is its first word)
    const by = answer || (reset && !TYPED.includes(msg.trigger)) || (c.late.find((y) => y.id === x) || {}).spoken === true; c.late = [...c.late.filter((y) => y.id !== x), { id: x, spoken: by }].slice(-W.RAN_MAX);
    if (c.timer) drop(c.timer); c.timer = later(() => { c.timer = null; lastSaid(id, s).catch((e) => log.warn(`[standing] ${id}: which conversation its chat runs was not judged (${(e && e.code) || 'an error'})`)); }, LATE_MS); if (c.timer && c.timer.unref) c.timer.unref();
  }
  /** what the late lines named, one after the other. The start of the hub may have taken the step to one of them meanwhile (chatBack): what lies before that one is over. Each step writes, and behind a start many windows have some at one moment: each window in its turn (./heard-marks.js turnOf), and everything is looked at
   *  when that has come, not before: it may have ended meanwhile, been cleared once more (that one stands behind them in the same list), or been taken to one of them; another window may hold one of them by then; and a hub that stops takes none, for its next start does */
  async function lastSaid(id, s) {
    const c = chatOf(s), { late } = c; if (!late.length) return;
    if (late.some((y) => heldBefore(id, y.id) === null)) await Promise.resolve(keptReady()).catch(() => { });
    const turn = HEARD.turnOf(s); if (turn) await turn; if (c.late !== late || !stands(id, s) || LC().liveForkPending(s)) return; c.late = [];
    const has = late.findIndex((y) => y.id === W.heldIdOf(s) || y.id === (W.nobodyOf(s) || {}).named); if (has >= 0 && late[has].spoken) spokenHere(id, s);
    for (const { id: x, spoken } of late.slice(has + 1)) if (heldBefore(id, x) === false) goesTo(id, s, x, { spoken, late: true });
  }
  /** THE STEP WAS TAKEN LATE, behind words that the new one has said already: a line laid behind them would call them the old one's. So the window's list is drawn anew, of the conversation it holds now (src/server/history-release.js drawAnew): the line
   *  stands first there, and the cost is that one's. Several steps of one moment: once */
  function drawnAnew(id, s) {
    const c = chatOf(s); if (c.draws) return; c.draws = true;
    Promise.resolve().then(() => { c.draws = false; return stands(id, s) ? drawsAnew(id, s) : null; }).then((sum) => { if (sum && stands(id, s)) keepMeta(id, s, { costKept: sum }); })
      .catch((e) => log.warn(`[standing] ${id}: its chat's messages were not drawn anew (${(e && e.code) || 'an error'})`));
  }
  /** its program has answered in the one it has now */
  function spokenHere(id, s) { const n = W.nobodyOf(s); if (n) marked(id, s, n.named, 'spoken'); else word(id, s); }
  /** the program runs `x` now. `had`: how the one before it was saved to run went to `x` already (under a release before this row), and this is what is saved with `x` since */
  function goesTo(id, s, x, { spoken = false, had = null, late = false } = {}) {
    if (s._normalizer && s._normalizer._headCut > 0) late = true;   // (a list whose oldest cards went, src/server/history-floor.js: the rows and the places of those are the one before's, so none of it goes on and it is drawn anew as well)
    let n = W.nobodyOf(s); const before = { id: n ? n.named : W.heldIdOf(s), name: s._nameExplicit !== true && n && n.name ? n.name : s.name, spoken: n ? !!(waiting(s, n.named) || {}).spoken : s._nextWaits !== true };
    let sides = {}; TURNS.moved(s, before.id, x);
    if (!n) { enter(id, s, x, { noted: false }); n = W.nobodyOf(s); letGo(id, s); if (had) { n.gives = null; delete n.stood; } } else { onFrom(id, s, n, x, true, waiting(s, n.named)); sides = passedBy(id, s, n.named); W.runsNow(n, x); n.why = null; }
    s._cliSaidId = x; s._sawFirstId = true;   // (its next line is no first one of a resume)
    keepMeta(id, s, { ...sides, nobody: n, ...(s._resumeSpawn ? { sawFirstId: true } : {}), ...(s._picks ? { picks: s._picks, savedAtStart: s._savedAtStart || null } : {}) });
    try { keepMeta(id, s, { costKept: cleared(id, s, x, { ...before, late }) || null }); } catch (e) { log.warn(`[standing] ${id}: the line that names the conversation before ${x} was not kept (${(e && e.code) || 'an error'})`); }   // (…and from what sum on the next one's cost is counted)
    if (late) chatOf(s).anew = true; takeNamed(id, s, { spoken, had }); if (late && W.nobodyOf(s)) drawnAnew(id, s);   // (…and once more when it is the window's own: only then is its file read)
  }
  /** …CLEARED ONCE MORE BEFORE THE WINDOW HELD `x`: its program ran in `x` all the same, and its goal, its steps, its files and the helpers that ended are that one's, never the next one's. A name typed meanwhile is the window's still (owedGoes has given it where it was that one's) → what its record takes */
  function passedBy(id, s, x) {
    const named = s._nameExplicit === true, { nameExplicit: _was, ...patch } = clearSides(s, x); if (named) s._nameExplicit = true;
    forgets(id, s); return patch;
  }
  /** …and holds it, where what a person left the one before out of is on the disk for it → true: it is the window's own · false: nobody still */
  function takeNamed(id, s, { spoken = false, had = null } = {}) {
    const n = W.nobodyOf(s), x = n && n.named; if (!x) return !n;
    const o = waiting(s, x), takes = (o && o.gives) || n.gives !== x ? n : {}, word = spoken || !!(o && o.spoken);
    if (of(s).waits === x) { marked(id, s, x, 'spoken', word); return false; }   // (a write for it is waited for already)
    const land = () => {
      const { spoken: since } = waiting(s, x) || {}, own = adopt(id, s, x, 'clear', word || !!since, { takes, had });
      if (!own) { marked(id, s, x, 'spoken', word); gaveTo(id, s, x, takes); if (had) marked(id, s, x, 'saved', W.owedMarks({ saved: had }).saved); if (n.why !== 'left-out') settle(id, s, 'left-out'); }
      const c = chatOf(s); if (own && c.anew) { c.anew = false; drawnAnew(id, s); }
      for (const go of c.waits.splice(0)) go(); return own;
    };
    const way = onItsWay(id, s, { id: x, kind: 'clear', after: W.leftWith(n) }, { takes, spoken: word }); if (!way) return land();
    way.then(() => { if (stands(id, s) && W.nobodyOf(s) === n && n.named === x) land(); }).catch((e) => log.warn(`[standing] ${id}: its chat's next conversation was not taken (${(e && e.code) || 'an error'})`)); return false;
  }
  /** A START OF THE HUB: a chat that was nobody is taken as soon as it can be; and one whose program runs another conversation than the window holds takes the step now, once: cleared while no hub listened (its program's own lock names it, on this computer), or under a release before this row, whose record says so
   *  beside the id it held (`wentOn`). Was it spoken to: its file says so, on this computer (one that surely has none was not, 主开发 r18454); else it counts as spoken to */
  async function chatBack(id, s) {
    if (W.nobodyOf(s)) { chatOf(s).anew = true; takeNamed(id, s); return; }   // (a list drawn since this start, while it waited, has the ring alone)
    const went = s._wentOn, held = W.heldIdOf(s), x = wentOnIn(s); if (!W.idOk(x) || LC().liveForkPending(s) || heldBefore(id, x) !== false) return;
    const f = s.host ? null : await fileOf(x, s.cwd), head = f && f.st ? await headIn(f.fp, f.st.size) : null; if (!stands(id, s) || wentOnIn(s) !== x || W.heldIdOf(s) !== held) return;
    let had = null; if (went && went.id === x && went.saved === true) { had = savedPicksOf({}); try { had = savedPicksOf(ops.savedWith(`${s.backend || 'claude'}:${x}`)) || had; } catch { } }
    goesTo(id, s, x, { spoken: head ? head.answered : !(f && f.gone), had, late: true });
  }
  /** …AND UNTIL THAT STEP IS TAKEN (some moments behind a start of the hub, or behind a late line) the hub knows already that its program runs another one: who names the one it still holds means the one before. Where the step is never
   *  taken, for another window holds that one, it says nothing (as before this row) */
  function goesYet(id, s) { const x = W.saysFor(s) && stands(id, s) && !W.nobodyOf(s) && !LC().liveForkPending(s) && !s._metaUnread ? wentOnIn(s) : null; return W.idOk(x) && heldBefore(id, x) !== true; }
  /** THE HOOK'S CALLS OF A CHAT. The first of a new conversation can come some ms before the line that names it, and waits for that line as a terminal's call waits for the lock. Where none comes (a program inside the chat calls with a conversation of its own, at each of its turns) it is answered as before this
   *  row, and one like it is not kept waiting again for a while. One that names a conversation the window let go is no word of the one it has now */
  function heardInChat(req, res, route, s, id) {
    const call = W.callOf(req.headers), held = W.heldIdOf(s), n = W.nobodyOf(s), c = chatOf(s); if (!call) return false;
    if (of(s).early) early(id); if (s._outOwed) payOut(id, s, { names: call.id });
    if ((!held && !n) || LC().liveForkPending(s)) return false;
    if (call.id === held) { of(s).heardAt = now(); return false; }
    if ((s._letGoThreads || []).includes(call.id)) { how.set(req, 'other'); return false; }
    const named = !!n && n.named === call.id; if (!named && c.inside.has(call.id) && now() - c.inside.get(call.id) < INSIDE_MS) return false;   // (each of several inside at once)
    let own = null; how.set(req, 'unread'); const is = () => W.heldIdOf(s) === call.id || (W.nobodyOf(s) || {}).named === call.id;
    const came = named && takeNamed(id, s, { spoken: W.SPEAKS.includes(req.path) }) ? Promise.resolve() : named && of(s).waits !== call.id ? Promise.resolve() : within(new Promise((r) => { c.waits.push(r); own = r; }), W.CALL_MS).then((v) => { c.waits = c.waits.filter((r) => r !== own); return v; });
    came.then(() => { if (!stands(id, s)) return; if (!is()) { remember(c.inside, call.id, now()); return; } how.set(req, 'own'); if (W.nobodyOf(s) && W.SPEAKS.includes(req.path)) marked(id, s, call.id, 'spoken'); })
      .catch((e) => log.warn(`[standing] ${id}: a call was not judged (${(e && e.code) || 'an error'})`)).then(() => route(req, res));
    return true;
  }

  /** it stays nobody, and why */
  function settle(id, s, why) {
    const n = W.nobodyOf(s), k = of(s); if (!n) return;
    const unproven = k.by.id === n.named && k.by.source === 'clear' && n.left && (why === 'older' || why === 'no-file' || why === 'branch');
    const came = k.made.get(n.named) || (k.by.id === n.named ? k.by.source : ''); if (['resume', 'clear', 'fork'].includes(came)) n.brought = came === 'resume';
    n.why = why; n.heard = null; if (unproven) n.fresh = true; else delete n.fresh;
    untell(id, s); keepMeta(id, s, { ...browser().apart(s, n, why), nobody: n }); finish(id, s);   // (its browser stays with the one that was left: noted in `n` too)
    log.log(`[standing] ${id}: ${n.left ? `its program runs conversation ${n.named}, not taken as the window's own` : 'which conversation its program runs is not known'} (${why})`);
    if (unproven) canary(k.version, why, told(s), W.byRecord(s) ? 'Claude Code' : s.backend);
  }
  /** A CLEAR THAT COULD NOT BE PROVEN is the sign that a new version of the program orders its writes otherwise: one notice a version, a journal line each time */
  const versions = new Set();
  function canary(version, clause, far = false, program = 'Claude Code') {   // (an answer of a paired machine, or by the locks, names no version: the journal alone has it)
    const v = version || '?'; log.warn(`[standing] a clear was not proven to have begun in its window: ${clause}, ${program} ${v}`);
    if (far || versions.has(v)) return; versions.add(v);
    notice(`window-clear-unproven-${v}`, `With Claude Code ${v}, VibeSpace cannot confirm that a conversation begun by a clear belongs to its terminal. Groups, messages and VibeSpace's tools are off in such a terminal until it is restarted.`,
      { i18n: { key: 'With Claude Code {v}, VibeSpace cannot confirm that a conversation begun by a clear belongs to its terminal. Groups, messages and VibeSpace\'s tools are off in such a terminal until it is restarted.', params: { v } }, journal: `an unproven clear, version ${v}` });
  }
  /** a chain's end, whichever: its timer goes, whoever waits for it hears, and the pages are told */
  function finish(id, s) { const k = of(s); drop(k.timer); drop(k.late); k.timer = null; k.late = null; k.i = W.LOOKS_MS.length; if (s._outOwed && stands(id, s)) payOut(id, s); for (const f of k.ends.splice(0)) f(); if (stands(id, s)) { if (W.byLocks(s)) LOCKS.rests(s); if (W.saysFor(s)) asksGo(id, s); broadcast(); } }

  // ── a look, and the chain ──
  /** `last`: the chain's sixth. The lock may still name the one before when a call names another (a resume, a branch, the way back: some 20 ms), so while a call's word stands (`heard`) and the lock does not
   *  agree with it, only what the lock PROVES is carried out (`was` is left), and nothing is judged for good before the last look. `turn`: whose turn it is. A bell, or a look past its bound, takes it from this
   *  one, which writes nothing from there on: what it read is of the moment before */
  async function lookNow(id, s, last, turn) {
    const k = of(s), ends = () => (!stands(id, s) || !W.nobodyOf(s) ? { is: 'over' } : k.turn !== turn ? { is: 'wait', why: 'no-answer' } : null); let no = ends(); if (no) return no;
    const far = told(s) ? await farLook(id, s, { fresh: k.i > 2 }) : null; if ((no = ends())) return no;
    if (far && !far.says) {
      // EMPTIED A MOMENT AGO, and that program writes on in one that it had before: the lock that was believed may be a helper's (codex-here `beside`). Nothing was let go yet, so the window is the one before's again at once, and is looked at on
      const is = W.nobodyOf(s); if (far.beside && !is.left && is.was && !is.heard && mine(id)(is.was)) { back(id, s); return { is: 'back' }; }
      return { is: 'wait', why: far.why };
    }
    const wit = far ? null : await witnessOf(id, s); if ((no = ends())) return no;
    if (!far && !wit) return { is: 'wait', why: 'no-program' };
    const lock = wit && await lockOf(wit.pid), st = wit && await statOf(wit.pid); if ((no = ends())) return no;
    const n = W.nobodyOf(s), says = far ? far.says : st && st.start === wit.start && st.state !== 'Z' ? W.lockSays(lock, wit) : null, asks = () => W.lookSays(n, says, { mine: mine(id) });
    if (asks().to === 'stay') return { is: 'wait', why: 'no-answer' };
    if (!far) { const { is, at } = O.wordOf(lock); if (is === 'idle') k.rest = Math.max(k.rest, at); if (is) delete n.noWord; else n.noWord = true; }   // (row B-0848, step two: whether this build says when it rests: else no message can be told from one sent inside a turn)
    const past = !!far && !!k.past && (!k.past.read || k.past.read === far.read); if (far && k.past) { if (past) k.past.read = far.read; else k.past = null; }   // (an answer that machine still kept as the call came says nothing of what that call was: judged by it, the window would be nobody for good, and its program back in its own conversation)
    const early = !last && (past || (!!n.heard && n.heard !== says.id)), on = n.named !== says.id, goes = on && (n.left || says.id !== n.was) ? waiting(s, n.named) : null;   // (one that a call names while the lock names the window's own still is on its way or was not taken up: nobody went on from it, and the name and the account here are the other's)
    const never = far && !early ? neverLeftIt(id, s, n, far) : null; if (never) { neverLeft(id, s, never); return { is: 'back' }; }
    if (goes && far && (far.spoke || []).includes(goes.id)) marked(id, s, goes.id, 'spoken');   // (row B-9a0f: Codex keeps open what it went on from, and one that has a file was spoken to)
    if (goes && !far && !ranBefore(goes)) { const f = await fileOf(goes.id, says.cwd || k.cwd || s.cwd), h = f && f.st ? await headIn(f.fp, f.st.size) : null; if ((no = ends())) return no; if (h && h.answered) marked(id, s, goes.id, 'spoken'); }   // (row B-69d0: somebody may have spoken to it since the last look: its own file says so)
    const seen = wit && says && { program: wit.start, at: says.first ? 0 : says.at }, act = asks();   // (may this window take the older one back: asked behind the last read, in the turn it is acted in, for a start of that one may have come meanwhile)
    onFrom(id, s, n, says.id, on, goes);
    if (act.to === 'back') { if (early) return { is: 'wait', why: 'no-answer' }; back(id, s, {}, seen); return { is: 'back' }; }
    k.version = says.version; k.cwd = says.cwd; const news = !n.left || n.named !== says.id; if (on) k.came = { id: says.id, at: now() }; W.runsNow(n, says.id);
    if (!n.left && n.was) letGo(id, s); else if (news) { n.left = true; keepMeta(id, s, { nobody: n, ...(s._picks ? { picks: s._picks, savedAtStart: s._savedAtStart || null } : {}) }); }   // (a Restart's first one, with nothing to let go, too: a start of the hub that finds this window ended has the record alone to say whose its start's words are)
    if (early) return { is: 'wait', why: 'no-answer' };
    if (O.isHome(s, says.id) && mine(id)(says.id)) { goesHome(id, s, seen); return { is: 'back' }; }   // (row B-0848, step two)
    const f = far || await factsOf(says.id, says, [...W.leftWith(n), ...(s._outOwed || []).map((o) => o.id)]); if ((no = ends())) return no;
    // A BRANCH OF ONE THAT WAITS (row B-aa9c: begun here, and a person's narrower word is owed to it still): the window's next one as a branch of the one it held is, left out with it (W.leftWith), and what is saved with that one goes on with it (as that one stood when the program went on from it: `gives` and `stood`, on the note of each while it waits)
    const from = (f.head && f.head.parent) || null, waits = from && from !== says.id && waiting(s, from), takes = waits && ranBefore(waits) && n.gives !== from ? { gives: from, stood: stoodNow(s, from, waits) } : n.gives === says.id ? {} : n;
    const had = whoHad(id, says.id), held = had === 'runs' ? true : had, due = held === false && (waiting(s, says.id) || (n.first && says.first ? { kind: 'clear' } : null)), v = due ? { own: due.kind } : W.beganHere({ held, head: f.head, moment: says.at, was: waits ? from : n.was, born: f.born, heardAt: k.heardAt, made: f.made });
    if (v.own) { const way = onItsWay(id, s, { id: says.id, kind: v.own, after: W.leftWith(n) }, { takes, spoken: !!(f.head && f.head.answered) }); if (way) { await way; if ((no = ends())) return no; } }   // (WHAT A PERSON LEFT THE ONE BEFORE OUT OF IS ON THE DISK FIRST, for this one too)
    if (v.own) { const answered = !!(f.head && f.head.answered); if (adopt(id, s, says.id, v.own, answered, { from, takes })) return { is: 'own' }; if (answered) marked(id, s, says.id, 'spoken'); gaveTo(id, s, says.id, takes); return { is: 'wait', why: 'left-out' }; }
    if (v.not) {
      const came = k.made.get(says.id) || (k.by.id === says.id ? k.by.source : ''), too = W.leftWithToo(n, says.id, { held, from, came, born: f.born, since: W.ranSince(s, n, from), owed: (s._outOwed || []).map((o) => o.id), done: s._outDone });
      const one = too && { id: says.id, kind: W.UNPROVEN, after: too }, way = one && onItsWay(id, s, one); if (way) { await way; if ((no = ends())) return no; leftOut(id, s, one); }   // (for this one as well)
      settle(id, s, v.not); return { is: 'nobody' };
    }
    return { is: 'wait', why: v.wait, id: says.id, fresh: f.gone && held === false };   // `fresh`: the hub never held it and it has no file: what a start call may be told on
  }
  /** one at a time a window: two calls, or a call and the clock, never judge the same moment twice */
  function look(id, s, last = false) {
    const k = of(s), none = { is: 'wait', why: 'no-answer' };
    const p = (k.busy || Promise.resolve()).then(() => { const turn = ++k.turn; return within(lookNow(id, s, last, turn), LOOK_MS).then((r) => { if (!r && k.turn === turn) k.turn++; return r || none; }); })
      .catch((e) => { log.warn(`[standing] ${id}: a look failed (${(e && e.code) || 'an error'})`); return none; });
    k.busy = p; return p;
  }
  function next(id, s) {
    const k = of(s), n = W.nobodyOf(s), on = k.i >= W.LOOKS_MS.length; drop(k.timer); k.timer = null;   // (`on`: behind the last look, where a window that a Restart began is asked on for its first id)
    if (!stands(id, s) || !n || (on && !W.firstWaits(n))) return;
    k.timer = later(() => { k.timer = null; k.i++; const last = k.i >= W.LOOKS_MS.length;
      look(id, s, last).then((r) => { if (r.is !== 'wait' || !stands(id, s)) { if (r.is === 'over') finish(id, s); return; } if (k.timer) return; if (last && k.i >= W.LOOKS_MS.length && !(on && n.why === r.why)) settle(id, s, r.why); next(id, s); }); }, on ? W.FIRST_MS : Math.max(0, k.at + W.LOOKS_MS[k.i] - now()));
    if (k.timer && k.timer.unref) k.timer.unref();
  }
  /** a bell: the chain begins (again) at its first look. `heard` = what a call named; none where the lock itself was read. One that names another than the last did takes the turn from a look under way */
  function ring(id, s, heard = null) { const k = of(s), n = W.nobodyOf(s); if (n) { if ((n.heard || null) !== heard) k.turn++; n.why = null; n.heard = heard; } k.at = now(); k.i = 0; next(id, s); }

  // ── the hook's calls ──
  async function judged(req, s, id, call) {
    const came = now(), asked = whose(id, s, call), w = await within(asked, W.CALL_MS); counts[w ? w.is : 'unread']++;
    if (!stands(id, s)) return;
    if (w && w.is === 'other') { how.set(req, 'other'); return; }
    if (!w || w.is === 'unread') {
      sayUnread(); if (!call.parents.length || call.id === W.heldIdOf(s)) return;   // (a computer, or a hook, that hands on no processes: the answer of before)
      if (w && !W.nobodyOf(s) && await within(witnessOf(id, s), W.CALL_MS) === null) return;   // (nor can a program ever tell that keeps no lock here, or one with no stamp: the answer of before, never a terminal that hears nothing)
      if (!stands(id, s)) return;
      // IT NAMES ANOTHER CONVERSATION AND COULD NOT BE PLACED: answered as another's, so nothing of the window's is told to it or taken by it. The window is asked all the same, by its own program's lock: once
      // whose call it was is known or not to be known, and a second later, for a lock may name the next one some 20 ms after the call
      if (!W.nobodyOf(s)) how.set(req, 'other');   // (one that is nobody already has nothing of its own to tell: it is told why, as ever)
      const ask = () => { if (stands(id, s)) askNow(id, s, { hears: false }).catch(() => { }); };   // (`hears`: the lock read at once may name the one before still, and that is no word of its own conversation: a branch made this moment would be judged older than it)
      asked.then((v) => { if (v.is === 'other') return; ask(); const t = later(ask, W.LOOKS_MS[2]); if (t && t.unref) t.unref(); }, () => { });
      return;
    }
    of(s).witness = w.witness; await ownCall(req, s, id, call, came);
  }
  function saidOf(k, call) {
    if (k.by.id !== call.id) k.by = { id: call.id, source: call.source };   // (how a conversation began is said by its first call; a later one says nothing of it)
    if (call.source === 'clear' || call.source === 'fork') remember(k.made, call.id, call.source);   // (made here, also where the terminal left it before a look could read it and it is brought back later, row B-1222)
  }
  /** a call of the window's own program, which came at `came` */
  async function ownCall(req, s, id, call, came) {
    const k = of(s), its = W.nobodyOf(s); how.set(req, 'own'); saidOf(k, call); const prompt = O.promptOf(req), turn0 = prompt && prompt.sent ? sends(id, s, prompt, came) : null; if (its && !its.calls) { its.calls = true; if (its.why) { keepMeta(id, s, { nobody: its }); broadcast(); } }   // (`calls`: its hooks speak, so a message to the one that runs there will be heard)
    const hears = () => { k.heardAt = Math.max(k.heardAt, came); };   // (as of the call, not of the answer: a branch may be made while that is waited for)
    const held = W.heldIdOf(s); if (held === call.id) { hears(); return; }
    const spoke = () => { if (W.SPEAKS.includes(req.path)) marked(id, s, call.id, 'spoken'); };   // (row B-69d0: a word to one that waits is heard by its own call, as of one the window holds: its window may end before a look reads the answer)
    const n = W.nobodyOf(s); if (n && waiting(s, call.id)) { hears(); spoke(); }   // (one that waits is heard here too: a branch of it is younger than that)
    if (!n) { if (!held) return; enter(id, s, call.id); W.nobodyOf(s).calls = true; } else if (forGood(s, call.id)) { await toOlder(req, s, id, call, came, turn0); return; }
    else if (!n.left) { if (n.named !== call.id) k.came = { id: call.id, at: came }; W.runsNow(n, call.id); }
    ring(id, s, call.id);
    const asked = look(id, s), r = await within(asked, W.CALL_MS); if (!stands(id, s)) return; spoke();
    if (!r) { asked.then((l) => (l && l.is === 'nobody' && stands(id, s) ? toOlder(req, s, id, call, came, turn0) : null), () => { }); return; }   // (a look slower than a call may wait: that message is judged behind it all the same)
    if (r.is === 'nobody') { await toOlder(req, s, id, call, came, turn0); return; }
    // the next one's own start call, answered on the two facts alone: its head cannot be read before its file is there. Nothing but these words hangs on it, and they are taken back where it is not proven
    if (r.is === 'wait' && r.fresh && r.id === call.id && (call.source === 'clear' || call.source === 'startup')) how.set(req, 'start');
  }
  /** …AND IN A TERMINAL OF A PAIRED MACHINE. Whose call it is cannot be read here: the processes it hands on are of that machine. So one that names another conversation than the window's is another's, nothing of the window's is told to it, and that machine is asked at once what the terminal's own
   *  program runs: that very one: its own call, as here · the held one, or no answer in time: the window is in doubt (the answer may be some seconds old, and a lock names the next one some 20 ms after the call) · nobody can tell there: the answer of before */
  async function judgedThere(req, s, id, call) {
    const k = of(s), came = now(), same = k.inside.has(call.id) && came - k.inside.get(call.id) < INSIDE_MS;
    if (same && !W.nobodyOf(s)) { counts.other++; how.set(req, 'other'); return; }
    const f = await within(farLook(id, s, { named: call.id }), W.CALL_MS); if (!stands(id, s)) return;
    const n = W.nobodyOf(s), held = W.heldIdOf(s), runs = f && f.says ? f.says.id : null; counts[!runs ? 'unread' : runs === call.id ? 'own' : 'other']++;
    if (runs === call.id || held === call.id) { await ownCall(req, s, id, call, came); return; }
    if (n) { if (runs) how.set(req, 'other'); if (!same) { k.past = { read: runs ? f.read : 0 }; if (!k.timer) { remember(k.inside, call.id, came); ring(id, s); } } return; }   // (nobody already: it is told why where its machine does not say more, and asked again once for each that calls. By a look that began after this call: `past` is the one before it)
    if (!held || (f && f.cannot)) return;
    how.set(req, 'other');
    if (runs && runs !== held) { enter(id, s, runs); ring(id, s); return; }
    doubts(id, s, { id: call.id, source: call.source, spoke: W.SPEAKS.includes(req.path) }, runs ? f.read : 0);
  }
  let unreadSaid = false;
  function sayUnread() { if (unreadSaid) return; unreadSaid = true; log.warn('[standing] a hook\'s call could not be placed among this computer\'s processes: a terminal whose program goes on with another conversation is not noticed by such a call'); }
  /** row B-9a0f: a call from a Codex terminal of this computer that has no id yet: somebody speaks there, or a program of it starts. The locks of its program are looked at once inside this call, so that its first message is answered as its conversation's, and not as nobody's.
   *  The id that the call names is not asked: only the locks say (src/codex-session-store.js ringCodex). A call that does not speak, as at the start of its program, is no word of anybody */
  function heardFirst(req, res, route, s) {
    const look = s.mode === 'terminal' && s._codexWitness === 'waiting' ? require('../codex-session-store.js').ringCodex(s, W.SPEAKS.includes(req.path)) : null; if (!look) return false;
    how.set(req, 'first'); within(look, W.CALL_MS).catch(() => { }).then(() => route(req, res));
    return true;
  }
  function heard(req, res, route, s, id) {
    if (how.has(req)) return false;
    if (W.saysFor(s)) return heardInChat(req, res, route, s, id);
    if (!W.standsFor(s)) return heardFirst(req, res, route, s);
    if (W.byLocks(s)) { if (!W.heldIdOf(s) && !W.nobodyOf(s)) return heardFirst(req, res, route, s); follows(id, s); }   // (its first id has a road of its own, and its bells stand from then on)
    const call = W.callOf(req.headers); if (!call) return false;
    const n = W.nobodyOf(s), held = W.heldIdOf(s), k = of(s); if (k.early) early(id); if (s._outOwed) payOut(id, s, { names: call.id });   // (what a store that was held kept back goes to the one that was left, before this call hears anything under the window's name)
    if (!n && (!held || LC().liveForkPending(s))) return false;   // before its first id, and while a fork shows its parent's: the create's own chain is the one that adopts
    if (!n && held === call.id && older && isHere(s)) {   // (row B-0848, step two: which mode it was in before a plan, and when it last sent one, is asked of the next conversation)
      const p = O.promptOf(req); if (p && p.sent) { const came = now(); sends(id, s, p, came); oneTurnTwoModes(id, s, p.mode, came); if (W.nobodyOf(s)) return heard(req, res, route, s, id); }
    }
    if (!n && held === call.id && (k.witness || told(s))) { k.heardAt = now(); return false; }
    how.set(req, 'unread');
    if (!n && held === call.id) { k.heardAt = now(); whose(id, s, call).then((w) => { if (w.is === 'own' && !k.witness && stands(id, s)) k.witness = w.witness; }, () => { }); return false; }   // (the first call after a start of the hub tells the window's program; nobody waits for that)
    (told(s) ? judgedThere : judged)(req, s, id, call).catch((e) => log.warn(`[standing] ${id}: a call was not judged (${(e && e.code) || 'an error'})`)).then(() => route(req, res));
    return true;
  }
  function answers(req, s) {
    const h = how.get(req); if (h === 'other') return 'other';
    const n = W.nobodyOf(s); if (!n) return 'own';
    if (h === 'start' && !n.why) { of(s).told = n.named; return 'start'; }
    return W.standsAt(s);
  }
  /** the next conversation's own start call was answered on the two facts: what that answer carried may be confirmed */
  const toldStart = (s) => !!(KEPT.get(s) && KEPT.get(s).told);
  /** THE ONE GATE: a window that is nobody has no tool of ours, whichever path is asked. Its token is read as every route reads it; what stays open answers for such a window by itself */
  function gate(req, res, next) {
    if (W.OPEN_PATHS.includes(req.path)) return next();
    let at = null, whose = null;
    for (const [, s] of activeSessions) {   // (row B-0848, step two: a command that an earlier conversation left running in a window that went on with an older one speaks for nobody there)
      if (!s || !s._fronts || s._nobody || !sameToken(W.agentTokenOf(req), s.agentToken)) continue;
      if (O.speaksFor(s._fronts.list, W.lineOf(req.headers, O.LINEAGE_MAX).parents, s._fronts.program) === 'before') at = 'before'; if (at) whose = s; break;
    }
    if (!at) for (const [id, s] of activeSessions) {
      if (!s || !sameToken(W.agentTokenOf(req), s.agentToken) || !(s._nobody || waitsWord(s))) continue;
      whose = s; at = W.standsAt(s); if (!at && !W.saysFor(s)) spokenTo(id, s).catch((e) => log.warn(`[standing] ${id}: whether its next conversation was spoken to could not be asked (${(e && e.code) || 'an error'})`)); break;
    }
    if (!at) return next();
    const say = W.sentenceOf(whose, at); res.status(409).json({ success: false, error: say.text, code: say.code });
  }

  // ── asked by others ──
  /** the name what a page asks for by its window's id is kept under now (src/window-standing.js windowScope); a window that is gone: its id */
  /** before an act of the window moves what stands under its name to its conversation: what a store held unread kept there goes to the one that was left */
  const early = (id) => { const s = activeSessions.get(id), k = s && KEPT.get(s); if (!k || !k.early) return; const { was, rights, bare } = k.early, did = goes(id, s, was, rights, bare); if (did === true) { k.early = null; if (W.saysFor(s)) asksGo(id, s); } else if (did === 'bare') k.early.bare = true; };
  /** …its rights as that rule says whose they are (src/window-standing.js rightsOf): a copy's go by the road that carries its waiting calls too; where that one cannot go now, its status and its cards go all the same, for the next one's first word would take them along (→ 'bare': its rights alone are owed, and what stands there from then on is the next one's) */
  const goes = (id, s, was, rights, bare = false) => (rights !== 'copy' || !carries ? moves(id, was, { rights: rights !== 'none', backend: s.backend || 'claude' }) : carries(id, was, { bare }) || (!bare && moves(id, was, { rights: false }) ? 'bare' : false));   // (a copy's: a Claude terminal of a paired machine alone)
  const scopeOf = (id) => { const s = activeSessions.get(id); return s ? W.windowScope(s, id) : id; };
  /** one look for a road that ends or starts a program by the id this window holds (`hears`: a lock that names it counts as its own word, for the judging of a later one · `patient`: nobody stands before it, so a paired machine has a whole look's time to answer, and what it says may be a
   *  second or two old: the pool's own restart, which goes on no unread answer, would never go on a slow one) → 'own' · 'nobody' · 'none': its program keeps no lock, and nothing here can tell · 'unread': no answer now */
  async function askNow(id, s, { hears = true, patient = false, seen = null } = {}) {
    if (goesYet(id, s)) {   // (behind a late line the step is a second away: it is waited for, not taken here)
      const c = chatOf(s); let own = null; await within(c.timer ? new Promise((r) => { c.waits.push(r); own = r; }) : Promise.resolve(keptReady()).then(() => chatBack(id, s)).catch(() => { }), W.CALL_MS); c.waits = c.waits.filter((r) => r !== own);
      if (goesYet(id, s)) return 'unread';
    }
    if (W.saysFor(s) && stands(id, s)) return !W.nobodyOf(s) || takeNamed(id, s) ? 'own' : 'nobody';
    if (!W.standsFor(s) || !stands(id, s)) return 'own';
    if (W.nobodyOf(s)) { const r = await within(look(id, s), W.CALL_MS); if (seen) seen.look = r; return W.nobodyOf(s) ? (r ? 'nobody' : 'unread') : 'own'; }
    const held = W.heldIdOf(s); if (!held || LC().liveForkPending(s)) return 'own';
    const far = told(s) ? await within(farLook(id, s, { fresh: true }), patient ? LOOK_MS : W.CALL_MS) || { why: 'no-answer' } : null; if (far && !far.says && (far.away || far.cannot) && W.heldIdOf(s) === held) return 'own';   // (a machine that is away, or cannot tell, refuses nothing that it did not refuse before)
    const says = far ? far.says || (far.why === 'no-program' ? 'none' : null) : await within((async () => { const w = await witnessOf(id, s); return w === null ? 'none' : w ? W.lockSays(await lockOf(w.pid), w) : null; })(), W.CALL_MS);
    if (!says || says === 'none' || !stands(id, s) || W.heldIdOf(s) !== held) return W.nobodyOf(s) ? 'nobody' : says === 'none' ? 'none' : 'unread';
    if (says.id === held) { if (hears) of(s).heardAt = far ? Math.max(of(s).heardAt, far.at) : now(); if (W.byLocks(s) && far.head && far.head.answered) word(id, s); return 'own'; }   // (…and whether somebody has spoken in it by now: a Restart of one that nobody has begins a new one, restsCodex)
    if (far && says.first && far.bare) return 'unread';   // (one that its program started with, and of which nothing is seen written, is no proof that it went on, as in `there`: a Resume that asks the person something first names it as well)
    enter(id, s, says.id); ring(id, s); await within(look(id, s), W.CALL_MS);
    return W.nobodyOf(s) ? 'nobody' : 'own';
  }
  /** …the person is told of those that run another one than they were opened for, by the name each had */
  function tellLeft(all, key = 'windows-went-on') {
    const left = all.filter(([id, s]) => stands(id, s) && W.nobodyOf(s));
    const told = left.filter(([, s]) => !(s._outOwed || []).some((o) => o.id === W.nobodyOf(s).named));   // (one that opens nowhere yet has no such press: its own bar says why)
    const isBack = ([, s]) => (s._letGoThreads || []).includes((W.nobodyOf(s) || {}).named), came = told.filter(isBack), other = told.filter((r) => !isBack(r)), namesOf = (rows) => rows.map(([, , name]) => name || 'Session').slice(0, 8).join(', ') + (rows.length > 8 ? ` +${rows.length - 8}` : '');
    if (came.length) {   // (…the very one it was opened for, it may be: `ran` of standingShown)
      notice(`${key}-back`, `These terminals are back in a conversation that ran there before the last new one: ${namesOf(came)}. Groups, messages and VibeSpace's tools are off there. In each of them, a line at its top says how to go on.`,
        { i18n: { key: 'These terminals are back in a conversation that ran there before the last new one: {names}. Groups, messages and VibeSpace\'s tools are off there. In each of them, a line at its top says how to go on.', params: { names: namesOf(came) } }, journal: `${came.length} terminals are back in one before: ${came.map(([id]) => id).join(', ')}` });
    }
    if (other.length) {
      const names = namesOf(other);
      notice(key, `These terminals run another conversation than the one they were opened for: ${names}. Groups, messages and VibeSpace's tools are off there. In each of them, a line at its top says how to go on.`,
        { i18n: { key: 'These terminals run another conversation than the one they were opened for: {names}. Groups, messages and VibeSpace\'s tools are off there. In each of them, a line at its top says how to go on.', params: { names } }, journal: `${other.length} terminals: ${other.map(([id]) => id).join(', ')}` });
    }
    return left;
  }
  /** every open terminal of this computer that is followed, once, at a start of the hub (`only`: one that was listed late): what went on while no hub listened is judged by the same chain (those of a paired machine: `there`, as each is back) */
  async function askAll(only = null) {
    if (!only) owedYet();   // (what waited for the disk, or for a place in a list)
    browser().atStart(only);   // (…and whose browser is whose, by the windows' own records)
    const chats = [...activeSessions].filter(([id, s]) => (!only || id === only) && W.saysFor(s) && !s._metaUnread && (W.nobodyOf(s) || wentOnIn(s)));
    if (chats.length) { await Promise.resolve(keptReady()).catch(() => { }); await Promise.all(chats.map(([id, s]) => (stands(id, s) ? within(chatBack(id, s).catch((e) => log.warn(`[standing] ${id}: which conversation its chat goes on with was not settled at this start (${(e && e.code) || 'an error'})`)), LOOK_MS) : null))); }   // (each reads one file: a disk that does not answer keeps the terminals waiting for no longer than that, and the chat is settled when it does)
    const all = [...activeSessions].filter(([id, s]) => (!only || id === only) && (isHere(s) || (W.byLocks(s) && !s.host)) && stands(id, s) && !s._metaUnread && (W.nobodyOf(s) || (W.heldIdOf(s) && !LC().liveForkPending(s)))); if (!all.length) return null;
    await Promise.resolve(keptReady()).catch(() => { });
    const want = new Map(), at = LOCKS.moment(); for (const [id, s] of all) { const w = isHere(s) ? await wrapperOf(id, s) : null; if (w) want.set(w, id); }   // (`at`: the Codex terminals are all asked of one moment, by one walk)
    const fars = new Map(all.filter(([, s]) => !isHere(s)).map(([id, s]) => [id, within(farLook(id, s, { at }).catch(() => null), LOOK_MS)]));   // (together, and judged behind the others: a walk that hangs holds no Claude terminal up)
    const programs = await programsOf(want) || new Map(), waits = [], went = []; let same = 0, none = 0;
    for (const [id, s] of [...all.filter(([id]) => !fars.has(id)), ...all.filter(([id]) => fars.has(id))]) {
      if (!stands(id, s)) continue;
      const k = of(s), here = isHere(s); if (here && !k.witness) known(k, programs.get(id));
      const far = here ? null : await fars.get(id), says = far ? far.says : k.witness ? W.lockSays(await lockOf(k.witness.pid), k.witness) : null;
      if (!stands(id, s)) continue; follows(id, s);
      if (!W.nobodyOf(s)) { if (!says) { none++; continue; } k.version = says.version; k.cwd = says.cwd; if (says.id === W.heldIdOf(s)) { same++; k.heardAt = now(); if (waitsWord(s)) waits.push(spokenTo(id, s).catch(() => { })); continue; } went.push([id, s, s.name]); enter(id, s, says.id); } else if (says && waiting(s, says.id)) k.heardAt = now();   // (…the one that waits, too)
      waits.push(new Promise((r) => k.ends.push(r))); ring(id, s);
    }
    await Promise.all(waits);
    const left = tellLeft(went), by = [...new Set(all.map(([, s]) => of(s).version).filter(Boolean))].join(', ');
    log.log(`[standing] at this start ${all.length} terminals were asked${by ? ` (${by})` : ''}: ${same} as before, ${went.length - left.length} went on with a conversation of their own, ${left.length} run another one, ${none} not known`);
    return { all: all.length, same, went: went.length, left: left.length, none };
  }
  /** A RESTART GOES BACK TO NOTHING ITS WINDOW HAS LET GO (row B-8656), also a moment after that window ended: a page that had not heard of the clear ends a window and starts the conversation it knows some 400 ms behind that end (15 s behind its press where it hears of none), and with the window gone
   *  nothing else would say that it had gone on. `run`: the window a start names as the one it follows → 'lives' · 'over' · '' */
  const OVER = new Map(), OVER_MS = 60000, OVER_MAX = 64;
  function wentPast(run, x) { const s = activeSessions.get(run), o = s ? null : OVER.get(run); return s ? (W.hasLeft(s, x) ? 'lives' : '') : o && now() - o.at < OVER_MS && o.ids.includes(x) ? 'over' : ''; }
  /** (`mayReturn`: a window that this hub only lets go, and may list again: as another object, which is followed anew. What a Codex terminal has of the folder of its locks, here or on a paired machine, is over with this one) */
  function ended(id, s, { mayReturn = false } = {}) {
    if (!s) return; try { over(id); } catch (e) { log.warn(`[standing] ${id}: what flowed to it was not ended (${(e && e.code) || 'an error'}); the tick of its windows asks again`); }
    endsNow(id, s); if (!mayReturn) browser().ends(id, s); if (!mayReturn || W.byLocks(s)) { LOCKS.leave(s); require('../codex-session-store.js').leaveCodex(s); }
    const ids = (s._letGoThreads || []).filter((x) => W.hasLeft(s, x)); if (ids.length) { OVER.delete(id); OVER.set(id, { ids, at: now() }); if (OVER.size > OVER_MAX) OVER.delete(OVER.keys().next().value); } }
  function endsNow(id, s) { const k = KEPT.get(s); if (k) { drop(k.timer); drop(k.late); k.timer = null; k.late = null; undoubt(k); if (k.chat && k.chat.timer) { drop(k.chat.timer); k.chat.timer = null; } } const n = W.nobodyOf(s); if (n && !n.left) letGo(id, s, { ending: true }); if (s._outOwed) { owedGoes(id, s); payOut(id, s, { end: true }); } if (k) for (const f of k.ends.splice(0)) f(true); }
  /** BEFORE A START'S SWEEP (src/spawn/local.js): the program of every open terminal of this computer is looked for that is not known, or not alive any more: one whose hooks are off, or that rang never, has told
   *  none, and its program lives as well. One that keeps no lock is found by no sweep either (it goes by the locks, and by who holds the file open) → true · false: it could not be read, and no sweep may run on that */
  async function askPrograms() { const unsure = await within(programsSeen().catch(() => null), LOOK_MS); return !!unsure && !unsure.size; }
  /** …that look, with no bound of its own (whoever asks lays one over it) → the windows it could not judge · null: the records could not be read */
  async function programsSeen() {
    const want = new Map(), unsure = new Set();
    for (const [id, s] of [...activeSessions]) { if (!isHere(s) || await alive(of(s).witness)) continue; const w = await wrapperOf(id, s); if (w) want.set(w, id); else if (now() - (Number(s.createdAt) || 0) > LOOK_MS) unsure.add(id); }   // (one just started has written no record of itself yet)
    const all = await programsOf(want); if (!all) return null;
    for (const [id, p] of all) { const s = activeSessions.get(id); if (s && !known(of(s), p)) unsure.add(id); }
    return unsure;
  }
  /** the programs of the live windows, by number and start: a start's sweep signals none of them (src/harnesses/claude.js) */
  const witnesses = () => [...activeSessions].filter(([, s]) => isHere(s) && (of(s).witness || of(s).mute)).map(([id, s]) => ({ id, ...(of(s).witness || of(s).mute), may: W.nobodyOf(s) ? W.mayRunIds(s) : [W.heldIdOf(s)].filter(Boolean) }));
  // ── row B-1c52: what the same record says of its terminal beside the conversation's id (src/server/terminal-says.js, which reads it by these three) ──
  /** a window's own program, asked anew → { pid, start } · null: none that can be told by its record (an older build among them: no pass over the folder is made for it again) · undefined: that could not be read */
  async function programNow(id, s) { if (!isHere(s)) return null; const k = of(s); return (await alive(k.witness)) || ((await alive(k.mute)) ? null : witnessOf(id, s)); }
  /** whose terminal a process stands under, by its parents alone → the window's id · null: nobody's · undefined: nobody's that is known (a terminal just started has not said its wrapper's number yet; one that has not said it since is none that will) */
  async function windowOver(pid) {
    const want = new Map(); let whole = true; for (const [id, s] of [...activeSessions]) { if (!isHere(s)) continue; const w = await wrapperOf(id, s); if (w) want.set(w, id); else if (!(now() - (Number(s.createdAt) || 0) > LOOK_MS)) whole = false; }
    let up = want.size ? await statOf(pid) : null;
    for (let i = 0; up && up.ppid > 1 && i < W.PARENTS_MAX; i++) { if (want.has(up.ppid)) return want.get(up.ppid); up = await statOf(up.ppid); }
    return whole && up !== undefined ? null : undefined;
  }
  /** has the agent of this window heard the sentence of this standing already → true once */
  const saysOnce = (s, word) => { const n = W.nobodyOf(s), k = of(s), key = n ? `${n.since}:${n.named}:${word}` : ''; if (k.said === key) return false; k.said = key; return true; };
  return { follows, knowsThere: (id, s, o) => !!s.host && LOCKS.knows(id, s, o), isBack, locksMoved: (host) => LOCKS.moved(host), heard, answers, word, toldStart, gate, scopeOf, early, goesYet, askNow, askPrograms, programsSeen, askAll, begins, nameLeftOut, anewHeld, firstId, nameAgain, rings, startHeld, paid, typedHeld, owesYet, payAll, grantsLanded, tookUp: (s) => { const k = of(s), on = !!k.onAgain && k.onAgain === W.heldIdOf(s); if (on) k.onAgain = ''; return on; }, ended, wentPast, witnesses, programNow, windowOver, recordOf: lockOf, recordsHang: () => hung(sessionsDir), saysOnce, look, there, anew, inDoubt, said, stats: () => ({ ...counts }) };
}

/** NOTHING IS POSTED INTO A TERMINAL THAT IS NOBODY: the delivery's lookups of a program's inbox (src/server/conversation-deliver.js), all through this one. The registry names what a program runs NOW, so
 *  the program of a window that has gone on answers there for a conversation that is not its window's. For a conversation such a window may run: no inbox at all while no window `holds` it as its own, or
 *  while the number of that program is not known; else every inbox but that program's. The rest of `raw` is handed on as it is */
function inboxes(raw, { sessions, holds, now = Date.now }) {
  if (!raw) return raw;
  const NONE_HERE = Object.freeze({ peer: null, candidates: 0, stale: 0, why: 'an open terminal may be running it' });
  const barred = (cid) => {
    if (!holds(cid) && [...(sessions || [])].some(([, s]) => W.justLeft(s, cid, now()))) return 'all';   // (A CHAT IS CLEARED BY ITS OWN LINE, not by what the registry names, row B-8656: for that moment its program may answer there under the one it has left)
    if ([...(sessions || [])].some(([, s]) => s.form === 'interactive' && W.mayRunIds(s).includes(cid))) return 'all';   // row B-1c52, the third mode: a message put into its program's inbox starts a turn nobody typed there. It waits for the next prompt its person sends
    const at = [...(sessions || [])].filter(([, s]) => W.nobodyOf(s) && !s.host && W.mayRunIds(s).includes(cid)); if (!at.length) return null;   // (a program of another machine has no inbox here)
    const by = new Map(current().witnesses().map((w) => [w.id, w.pid])), pids = at.map(([id]) => by.get(id));
    return holds(cid) && pids.every(Boolean) ? new Set(pids) : 'all';
  };
  const ask = (fn, none) => (cid) => { const but = barred(cid); return !but ? raw[fn](cid) : but === 'all' ? none : raw[fn](cid, undefined, undefined, { but }); };
  return Object.create(raw, { findPeer: { value: ask('findPeer', null) }, lookupPeer: { get: () => (typeof raw.lookupPeer === 'function' ? ask('lookupPeer', NONE_HERE) : undefined) } });
}

/** A PERSON'S NARROWER WORD GOES ALONG, A GRANT DOES NOT (grants-store leaveOutAlong), as the one above asks it: `left` = the conversations the next one was begun after, and what still stands under the
 *  window's own name counts as theirs → true: on disk, or nothing to write · 'not_landed': written, and on its way there (`landing`) · the code it was refused with: it cannot be now, said once a conversation. `still(x)`: is it owed to `x` by the store's own note, whatever
 *  became of that window → true: no, or written now · the code. A vault row whose marks were lost hands nothing out until a person's Save decides it, and that Save writes what waits (vault-use-grants setRow): for
 *  it alone nobody waits. `row(x)`: which list is full, by its kind and the name a person sees (`nameOf`, server/may-use.js rowName), or null · `leaves`, `owes`: read alone (begins, owesYet); what cannot be read counts as yes */
function alongIn(grants, nameOf = () => null) {
  const unsaid = new Set(), full = new Map(), said = (x, ask) => { let r; try { r = ask(); } catch (e) { r = { ok: false, code: e && e.code }; } full.delete(x); if (r.full) { try { full.set(x, nameOf(r.full)); } catch { } } return r.ok || r.code === 'marks_undecided' ? true : String(r.code || 'an error'); };
  const still = (x) => { let w = null; try { w = grants().leftOutWaits(x); } catch { } return !w || said(x, () => grants().leaveOutAlong(w.from, x, w.by)); };   // (its machine stands in the store's own note)
  /** …and of every one it has a note of, written now where it can be → those still owed: [[x, code, the paired machine it began on]] ('': this computer) */
  const onOf = (x) => { try { return (grants().leftOutWaits(x) || {}).on || ''; } catch { return ''; } };
  const all = () => { let ids = []; try { ids = grants().leftOutOwed(); } catch { } return ids.map((x) => [x, still(x), onOf(x)]).filter(([, r]) => r !== true); };
  return Object.assign((id, left, x, here = '', on = '') => {   // (here: the program of a window of this machine, so whether `x` is still there can be asked, row B-2484 · on: the paired machine of any other)
    const r = said(x, () => grants().leaveOutAlong([...left, `webui:${id}`], x, 'window-went-on', { here, on }));
    if (r === true) { unsaid.delete(x); return true; }
    if (r !== 'not_landed' && !unsaid.has(x)) { unsaid.add(x); console.warn(`[standing] ${id}: what conversation ${left[0] || 'before'} is left out of could not be written for ${x} (${r}): the window is nobody until it is`); }
    return r;
  }, { still, all, could: (ran, instead) => { try { return grants().leftOutCould(ran, instead); } catch (e) { return String((e && e.code) || 'an error'); } }, byName: (x, ran, instead = '', whole = true) => said(x, () => grants().leaveOutAlong(ran, x, whole ? 'window-restarted' : 'window-went-on', { window: true, instead, whole })), byId: (x, ran, instead, here = '', on = '') => said(x, () => grants().leaveOutAlong(ran, x, 'window-went-on', { here, on, instead })), letsGo: (x) => { try { grants().leftOutLetGo(x); } catch { } }, row: (x) => full.get(x) || null, leaves: (names) => { try { return grants().leavesOut(names); } catch { return true; } }, owes: (x) => { try { const w = grants().leftOutWaits(x); return !!w && w.code !== 'marks_undecided'; } catch { return true; } } });
}

/** row B-f7b2: A COPY THAT NOBODY COULD TELL ITS OWN CONVERSATION WAS SERVED UNDER ITS WINDOW'S NAME (src/caller-facts.js), and the agent of its machine, updated since, tells it after all (row B-8656). What stands under
 *  that name goes on with the conversation, as at a going-on: its access and every other grant, its calls at a channel's raw API (those that wait, those allowed always), its status and its cards, and the word of how a call
 *  ended, which waits for its next prompt. MOVED, never added: a right that was taken back meanwhile is not there to move, and a second time finds nothing. Whose conversation it is was asked before
 *  (conversation-ops copiesKnown): one that somebody brought back in that window gets none of it. `bare`: its status and its cards went before. → true: all of it, or nothing stood there | false: a store cannot be asked now, the next pass asks again */
function copyKnownIn({ grants, moves, callOp }) {
  return (id, cid, { bare = false } = {}) => {
    const page = `webui:${id}`; let n = 0;
    const access = () => { grants().trail?.renamed(page, cid, { rule: 'copy-known' }); const r = grants().moveConversation(page, cid, 'copy-known'); n = r.ok ? r.moved.length : 0; return r.ok === true; };
    if (callOp('apiAskerKnown', page, cid, access) !== true) return false;
    if (n) console.log(`[grants] ${id}: ${n} grant${n === 1 ? '' : 's'} of its window's name go${n === 1 ? 'es' : ''} on with its own conversation, which is known now`);
    const told = callOp('waitingFollow', { from: page, to: cid, at: Date.now() });   // (null, or a hub that is still starting: not now)
    return (bare || moves(id, cid)) && !!told && Number.isFinite(told.messages);
  };
}

/** THE POOL MEMBER A PERSON PINNED A CONVERSATION TO stands in a record of its own, by its window (src/pool-pin-record.js), and that record decides at a start of the hub. The window goes on with an older conversation: the pin of the one before is none of
 *  its; it goes home: that one's is laid back → true, or false: the record did not take it, and nothing is to change */
function pinKept(accounts, s, pin) {
  if (!accounts || !accounts.dataDir || !s._accountId || !s.sockName) return true;
  try { require('../pool-pin-record.js').write(accounts.dataDir, s._accountId, s.sockName, pin && pin.memberId ? pin : { cleared: true, at: Date.now(), by: 'window-went-on' }); return true; }
  catch (e) { console.warn(`[standing] ${s.sockName}: whose pool member its conversation is pinned to was not written (${(e && e.code) || 'an error'})`); return false; }
}

/** THE HUB'S OWN ONE (server.js, once its stores and engines stand): what a let-go moves and ends beside the fields of the window.
 *  MOVED to the conversation that is left, since the window's name answers for nothing made before the going-on: what still stands under that name, its status, its cards and its grants. A store that is
 *  held unread keeps its row, and gives it up before the window's next act there (`early`: src/agent-routes/status.js).
 *  ENDED as at an end of the window: the app windows and desktop browsers it borrowed, its armed continue, the asks that wait for it (each may be asked again).
 *  A notice nobody was there to read (a start of the hub comes before the first page) is said to the next page that connects */
function wire({ app = null, activeSessions, sessionStatus, userTodos, grants, rowName, windows, autoResume, exitProxy, serverNotice, wss, harnessSetting = null, accounts = null, adapter = () => null, ...deps }) {
  const boot = require('./boot-restore.js');
  const said = new Set();   // (asked at every pass while a store cannot be read: said once)
  const moves = (id, was, { rights = true, backend = 'claude' } = {}) => {
    const from = `webui:${id}`, to = `${backend}:${was}`; let whole = true;
    const one = (what, fn) => { const k = `${id} ${what}`; try { if (fn() === false) whole = false; else said.delete(k); } catch (e) { whole = false; if (said.has(k)) return; said.add(k); console.warn(`[standing] ${id}: ${what} under the window's name did not follow conversation ${was} yet (${(e && e.code) || 'an error'})`); } };
    one('the status', () => sessionStatus.rekey(from, to) !== null);
    one('the cards', () => { userTodos.rekey(from, to); });
    if (rights) one('the grants', () => { grants().trail?.renamed(from, was, { rule: 'id-known' }); return grants().moveConversation(from, was, 'window-went-on').ok; });   // (`rights`: none to one that was not given them, rightsOf)
    return whole;
  };

  /** …but an approval or a question that a chat's program waits for: it is answered in this window, so its item in For you stands under the conversation the window holds now, or under the window's name while that is nobody */
  const asksGo = (id, s) => { const x = W.heldIdOf(s); try { userTodos.parkedAsksTo(id, x ? `claude:${x}` : `webui:${id}`); } catch (e) { console.warn(`[standing] ${id}: what its program waits for did not go along in For you (${(e && e.code) || 'an error'})`); } };
  const carries = copyKnownIn({ grants, moves, callOp: deps.ops.callOp }); deps.ops.provide({ copyKnown: carries });
  const forgets = (id, s) => { for (const fn of [() => windows().dropSession(id), () => autoResume.forget(id), () => exitProxy.onSessionEnd(s, id)]) { try { fn(); } catch (e) { console.warn(`[standing] ${id}: something it borrowed did not end (${(e && e.code) || 'an error'})`); } } };
  const waiting = [];
  const notice = (key, text, opts) => {
    if (serverNotice(key, text, opts) !== 0 || !wss || typeof wss.once !== 'function') return;
    waiting.push([key, text, opts]); if (waiting.length === 1) wss.once('connection', () => { for (const a of waiting.splice(0)) notice(...a); });
  };
  // one look, for a person's press that would act on what the page last heard (src/lib/window-standing-view.js askStanding); `quiet`: it is no press, it is the pool's own restart · `anew`: the press ends the program and begins a new conversation: would that be refused behind its end (`held`)
  if (app) app.post('/api/sessions/:id/standing', async (req, res) => {
    const id = String(req.params.id), s = activeSessions.get(id); if (!s) return res.status(404).json({ error: 'no such active session', code: 'no_window' });
    try { const is = await current().askNow(id, s, { patient: !!req.body && req.body.quiet === true }), page = !require('../write-origin.js').pressBearer(req.headers || {}), held = page && req.body && req.body.anew === true ? current().anewHeld(id, s) : null;
      res.json({ is, ...(page ? { id: W.heldIdOf(s), standing: W.standingShown(s), ...(require('../codex-session-store.js').restsCodex(s) ? { unspoken: true } : {}), ...(held ? { held } : {}) } : {}) }); } catch (e) { res.status(500).json({ error: 'VibeSpace could not ask which conversation this terminal runs' }); }
  });
  const along = alongIn(grants, rowName); grants().onLanded?.(() => current().grantsLanded?.());
  return install(create({ activeSessions, ...deps, moves, carries, along, landing: (x) => grants().leftOutLanding?.(x), stillOwed: along.still, owedYet: along.all, leaves: along.leaves, byName: along.byName, could: along.could, byId: along.byId, letsGo: along.letsGo, fullRow: along.row, owes: along.owes, forgets, asksGo, notice, cut: () => { exitProxy.rejudgeAll('window-standing'); windows().rejudgeStreams(); }, over: (id) => windows().sessionOver(id), older: harnessSetting ? require('./older-in-place.js').wire({ ops: deps.ops, harnessSetting, accounts: () => accounts, adapter }) : null, pinned: (s, pin) => pinKept(accounts, s, pin), restedAt: (s) => require('./terminal-says.js').restedAt(s), cleared: (_id, s, x, before) => require('./cleared-line.js').told(s, x, before), drawsAnew: (id, s) => require('./history-release.js').drawAnew(s, id), kept: boot.keptHoldsNow, keptReady: boot.keptReadyNow, startsNow: (x, backend) => require('../ws-create.js').resumeInFlight(backend, x) }));
}


module.exports = { create, wire, copyKnownIn, alongIn, inboxes, install, current, NONE, LOOK_MS, LAND_MS, LOCK_BYTES, HEAD_BYTES };
