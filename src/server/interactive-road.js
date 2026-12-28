'use strict';
// THE ROAD BETWEEN THE HUB AND AN INTERACTIVE CONVERSATION'S WRAPPER (row B-1c52: the third mode, Chat (interactive)): one place joins a
// terminal (dtach's client, whichever start of the hub made it) to the hub's half of the conversation (src/server/interactive-session.js),
// keeps what is known of it (src/interactive-facts.js) in its record, and says it to the pages and the list.
// NOBODY ELSE WRITES INTO THIS TERMINAL. Some forty places of the hub write into `session.pty`: a chat's frames, a size, a shell's keys. For
// this form its `write` and `resize` do nothing (`guard`), so a road nobody thought of presses nothing here and changes no size; the half
// alone holds the real one. The first such letter of a conversation is said in the hub's log, with the place it came from and no letter.
// Its wrapper's journal is no output of a terminal and has a name of its own (KIND, never `.buf`): whoever reads a buffer finds none.
const path = require('path');
const F = require('../interactive-facts.js'), C = require('../interactive-claude.js'), { create } = require('./interactive-session.js'), { isInteractive } = require('./interactive-door.js');

const FORM = 'interactive', KIND = 'told', SAID_MS = 60000, AGAIN = 500;
const journalOf = (dir, id) => path.join(dir, `${id}.${KIND}`);
const REAL = new WeakMap();   // a terminal → its own write
let deps = null;
/** `dir` = where the wrappers keep their files · `toPages(session, id, frame)` · `patch(session, id, fields)` = into its record, off the loop · `moved()` = the list says something else · `make` = another maker of the half (a suite) */
function wire(d) { deps = d; }

/** the place behind the one that called, for a log: a file and a line */
const placeOf = () => { const l = String(new Error().stack || '').split('\n').slice(3).find((x) => !/server\/interactive-road|stampedWrite/.test(x)) || ''; return (/([\w.-]+\.[cm]?js:\d+)(?::\d+)?\)?$/.exec(l.trim()) || [])[1] || 'somewhere'; };
/** this terminal is the half's alone from now on */
function guard(session, id, pty) {
  if (!isInteractive(session) || !pty || REAL.has(pty)) return;
  const write = pty.write.bind(pty); let said = -Infinity;
  const shut = (what) => { const now = performance.now(); if (now - said < SAID_MS) return; said = now; console.warn(`[interactive] ${id}: ${what} from ${placeOf()} is not passed on: this terminal takes its keys and plans by a door of its own`); };
  Object.defineProperty(pty, 'write', { configurable: true, writable: true, value: () => { shut('a line'); } });
  Object.defineProperty(pty, 'resize', { configurable: true, writable: true, value: () => { } });   // the size is ours: a window of another size is no word to anybody
  REAL.set(pty, write);
}

/** what is known of it, for whoever asks: the facts now, or nothing where it is no such conversation */
const factsOf = (session) => (session && session._interactive ? F.view(session._interactive.facts, performance.now()) : null);
const openCalls = (session) => (session && session._interactive ? session._interactive.facts.open : []);
/** the few words of it a list's row carries: never what stands on its screen, never an input. To a credential (an agent's, a job's) that it waits and for which kind: the words name what a person is asked */
function rowOf(session, { page = true } = {}) { const v = factsOf(session); return v ? { stage: v.stage, waits: v.waits ? { kind: v.waits.kind, ...(page ? { words: v.waits.words } : {}) } : null, calls: v.calls, ...(v.why ? { why: v.why } : {}) } : null; }
const frameOf = (id, v, now) => ({ type: 'interactive-facts', sessionId: id, stage: v.stage, form: v.form, calls: v.calls, why: v.why || null, says: v.says, waits: v.waits ? { kind: v.waits.kind, words: v.waits.words, ms: Math.round(now - v.waits.since) } : null, open: v.open });
/** the state of now to one page that has just come */
function greet(session, id, send) { const v = factsOf(session); if (v) send(frameOf(id, v, performance.now())); }

/** the conversation's own part: its half and its facts, made once and kept over every terminal to its wrapper */
function own(session, id) {
  if (session._interactive) return session._interactive;
  const kept = session._interactiveKept || {}, I = session._interactive = { facts: F.back(kept.facts, performance.now()), timer: null, said: '', listed: '', kept: '', at: Number(kept.heard) || 0, soon: false };
  delete session._interactiveKept; I.over = () => { if (!I.facts.ended) F.tell(I.facts, { type: 'exit' }, C, performance.now()); moved(); };
  /** a fact moved, or only time went by: to the pages, the list and the record, each only where it says something else than before */
  function moved() {
    clearTimeout(I.timer); I.timer = null; const now = performance.now(), v = F.view(I.facts, now), frame = frameOf(id, v, now), said = JSON.stringify({ ...frame, waits: frame.waits && { ...frame.waits, ms: 0 } }), listed = JSON.stringify(rowOf(session));
    if (said !== I.said) { I.said = said; deps.toPages(session, id, frame); }
    if (listed !== I.listed) { I.listed = listed; deps.moved(); }
    const s = session.interactive.state(), k = { who: s.who, heard: s.heard, facts: F.keep(I.facts) }, once = JSON.stringify([k.who, ...['form', 'first', 'http', 'listed'].map((x) => k.facts[x])]);
    if ((once !== I.kept || s.heard - I.at >= AGAIN) && !s.over) { I.kept = once; I.at = s.heard; deps.patch(session, id, { interactive: k }); }   // what happens once in a run, and now and then up to where was heard: all the rest a new hub hears again from the journal, from that number on
    const ms = F.due(I.facts, now); if (ms !== null) { I.timer = setTimeout(moved, ms + 5); I.timer.unref?.(); }
  }
  session.interactive = (deps.make || create)({
    sessionId: id, journal: journalOf(deps.dir, id), heard: Number(kept.heard) || 0, who: typeof kept.who === 'string' ? kept.who : '',
    write: (text) => { const w = session.pty && REAL.get(session.pty); return w ? (w(text), true) : false; },
    told: (o) => { F.tell(I.facts, o, C, performance.now()); if (!I.soon) { I.soon = true; setImmediate(() => { I.soon = false; moved(); }); } },   // many lines at once (a new hub that catches up) are one look
    log: (l) => console.warn(`[interactive] ${id}: ${l}`),
  });
  return I;
}

/** a (new) terminal to its wrapper: guarded before, fed here. The wrapper is spoken to once dtach has spoken: it takes nothing earlier */
function attach(session, id, pty) {
  own(session, id); const half = session.interactive; let spoke = false; half.joined();
  pty.onData((d) => { if (session.pty !== pty) return; half.feed(String(d)); if (!spoke) { spoke = true; half.hello(); } });
}
/** the terminal broke and another one will come */
const parted = (session) => { if (session.interactive) session.interactive.parted(); };
/** the conversation is over: what its wrapper said last is told, then it is over for every page. → when that is done */
function ended(session) { const I = session._interactive; if (!I || !session.interactive) return Promise.resolve(); return session.interactive.gone().then(I.over, () => { }); }

module.exports = { FORM, KIND, wire, guard, attach, parted, ended, journalOf, factsOf, openCalls, rowOf, greet, isInteractive };
