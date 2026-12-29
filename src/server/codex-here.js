'use strict';
/**
 * ORCH — A CODEX TERMINAL OF THIS COMPUTER SAYS WHICH CONVERSATION ITS PROGRAM HAS IN FRONT (row B-9a0f, step two). The twin of claude-there.js, which asks a paired machine's agent the same of a Claude terminal: both answer src/server/window-standing.js in one set of words (`farOf`), and the law
 * of a window that goes on is written there alone. The rule is src/discovery-facts.js frontAnswer: Codex keeps a lock for each conversation it has open, taken anew at each beginning and each bringing back, so the newest one is in front.
 *
 *   once(id, s, { at, named })   one look, begun now (or at `at`, a moment of the steady clock: so all who ask of one moment are answered by one walk; `named`: the conversation that a hook's call names, if one asks) → frontAnswer's words, with `here`: every time in it is of this computer's clock. `cannot`: what stands here never tells it, however often it is
 *                         asked: a computer without process files, a wrapper that noted no birth, a version without locks. Such a window keeps the conversation it shows, as before this row
 *   follow(id, s, hear)   from the window's first id on: three bells, each only asks, and `hear(answer)` says whether that told enough. The folder of the locks changed (a conversation was begun or brought back there, or a helper of one: at most one look in GAP_MS) · its program tells
 *                         its terminal that it works, where nobody is known to have spoken there yet, or the folder is not watched (src/server/terminal-says.js) · its own start. The hook's call is the fourth, and has a road of its own (window-standing judgedThere)
 *   rests(s)              the window took a conversation in which nobody has spoken yet (from there on the exception below holds for it)
 *   leave(s)              the window is closed
 *
 * AT REST NOTHING IS ASKED: a look follows a bell, and the looks behind one that told nothing end with STEPS_MS. ONE EXCEPTION, as for a terminal's first conversation (codex-session-store armCodexWitness): a program that has told its terminal no word at all, in a conversation where nobody is known to have
 * spoken yet. Its first message might ring nothing (no hook, no word; the file is written, and the folder of the locks is as it was), and a Restart would then leave behind what a person worked in: it is looked at each SLOW_MS till its file is there.
 * AND A MINUTE'S LOOKS behind each conversation that the window took with no file (LATE_MS): the lock of a helper looks the same till its file is there, some ms behind it on a computer at rest and seconds on a busy one. While another conversation of that program is written on, such a lock is no answer
 * (frontAnswer `beside`): the window stays what it is, and is looked at on. A hook's call that names that very conversation tells it from a helper's, for a helper's calls ask the hub nothing (data/bin/vibespace-hook.mjs): a person's first message there may come before its file. Where that did not tell, those looks find the file, and the window has its own again (window-standing neverLeft). A look is the walk of the transcript worker (codex-session-store holdersWalkSince): off this loop, one for all who wait.
 */
const CS = require('../codex-session-store.js'), { frontAnswer } = require('../discovery-facts.js');
const STEPS_MS = Object.freeze([250, 1000, 5000, 15000, 60000]);   // the looks behind one that told nothing yet: a lock so young that it may be a helper's, a program that is still starting, a file that is on its way
const SLOW_MS = 30000;
const LATE_MS = Object.freeze([1000, 2000, 3000, 5000, 10000, 40000]);
const GAP_MS = 1000;   // between two looks for the folder alone: every Codex that shares it, and each of its helpers, writes there

function create({ sidecar, holdersSince = CS.holdersWalkSince, readable = CS.witnessReadable, watch = require('../watch-door.js').watch, waitsWord = () => false, tells = () => true, now = Date.now, steady = () => performance.now(), later = setTimeout, drop = clearTimeout, log = console }) {
  const ROOTS = new WeakMap(), FOLLOWED = new WeakMap();   // window → its wrapper as that noted itself at its start · its bells
  const timer = (fn, ms) => { const t = later(fn, ms); if (t && t.unref) t.unref(); return t; };
  /** its wrapper's birth, read once → { pid, start, boot } · { noBirth }: it noted none · null: not written yet */
  async function rootOf(id, s) { let w = ROOTS.get(s) || s._ownWrapper || null; if (!w) w = CS.sidecarBirthOf(await sidecar(id)); if (w) ROOTS.set(s, w); return w; }
  async function once(id, s, { at = null, named = null } = {}) {
    const from = at ?? steady(), readAt = now() - Math.max(0, Math.round(steady() - from)), say = (state, more) => ({ state, readAt, here: true, ...more });
    if (!readable()) return say('no-procfs', { cannot: true });
    const root = await rootOf(id, s); if (!root) return say('unread'); if (root.noBirth) return say('no-birth', { cannot: true });
    const a = frontAnswer(root, await holdersSince(from), { at: readAt }); if (a.state === 'own') s._codexOpen = a.spoke;   // (…all that its program has open, for whoever would start one of them elsewhere: window-reach holdsOpen)
    if (a.beside && ![s.backendSessionId, named, (s._nobody || {}).heard].includes(a.cid)) return say('unread', { beside: true, dir: a.dir });
    return { ...a, here: true, ...(a.state === 'no-front' ? { cannot: true } : {}) };
  }

  function follow(id, s, hear) {
    if (FOLLOWED.has(s)) return;
    const f = { timer: null, air: false, i: 0, late: 0, open: false, word: false, due: null, lookedAt: -Infinity, over: false }; FOLLOWED.set(s, f);   // `open`: a lock with no file stands in front, and nobody can tell yet whose it is
    /** `at`: the moment of a bell that rings for several windows */
    const look = (at = null) => {
      drop(f.timer); f.timer = null; f.air = true; f.due = null; f.lookedAt = steady(); const { word } = f;
      once(id, s, { at }).catch((e) => { log.warn(`[standing] ${id}: the locks of its program were not read (${(e && e.code) || 'an error'})`); return null; }).then((a) => {
        f.air = false; if (f.over) return; f.open = !!a && a.beside === true && a.state === 'unread';
        const again = !!a && !!a.dir && !CS.watchesLocks(a.dir, s); if (again) CS.watchLocks(a.dir, s, watch, later);   // what changed before the folder was watched rang nobody: one look more, begun behind the watch
        let told = false; try { told = !!a && hear(a) === true; } catch (e) { log.warn(`[standing] ${id}: what the locks of its program said was not carried out (${(e && e.code) || 'an error'})`); }
        if (told && word && !a.cannot && a.answered !== true) told = false;   // (somebody speaks there: its file is on its way, and it is what says so)
        if (told) f.word = false;
        if (f.due || again) { const due = f.due || {}; f.i = 0; f.word = f.word || due.word === true; after(due.word ? 0 : again ? STEPS_MS[0] : GAP_MS); return; }
        if (!told && f.i < STEPS_MS.length) { after(STEPS_MS[f.i++]); return; }
        f.word = false; f.rests();
      });
    };
    f.rests = () => {
      const waits = waitsWord(s); if (f.over || f.air || f.timer || !(waits || f.open)) return;
      if (waits && f.late < LATE_MS.length) after(LATE_MS[f.late++]); else if (!tells(s)) after(SLOW_MS);
    };
    const after = (ms) => { drop(f.timer); f.timer = timer(() => { f.timer = null; if (!f.over) look(); }, ms); };
    /** a bell → true: that window is followed. `word`: its program said that it works, so somebody speaks there */
    const ring = (word = true, at = null) => {
      if (f.over) return null; if (word && f.watched() && !waitsWord(s) && !f.open) return true;   // (it has been spoken to, and the folder tells of the rest)
      if (f.air) { f.due = { word: word || (f.due || {}).word === true }; return true; }
      f.i = 0; f.word = f.word || word; const wait = word ? 0 : Math.max(0, f.lookedAt + GAP_MS - steady()); if (wait > 0) after(wait); else look(at); return true;
    };
    f.watched = () => CS.watchedLocks(s); f.ring = ring;
    CS.bellOf(s, ring); look();
  }
  function leave(s) { const f = s && FOLLOWED.get(s); if (!f) return; f.over = true; drop(f.timer); f.timer = null; FOLLOWED.delete(s); CS.leaveCodex(s, f.ring); }
  /** …said by whoever makes it so (src/server/window-standing.js finish): the look that heard of that conversation ended before the window was its own, so it asked too early whether one waits */
  const rests = (s) => { const f = FOLLOWED.get(s); if (f) { f.late = 0; f.rests(); } };
  return { once, follow, leave, rests, follows: (s) => FOLLOWED.has(s), moment: steady };
}
module.exports = { create, STEPS_MS, GAP_MS, SLOW_MS, LATE_MS };
