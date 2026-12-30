'use strict';
// THE ROAD BETWEEN THE HUB AND AN INTERACTIVE CONVERSATION'S WRAPPER (row B-1c52: the third mode, Chat (interactive)): one place joins a
// terminal (dtach's client, whichever start of the hub made it) to the hub's half of the conversation (src/server/interactive-session.js),
// keeps what is known of it (src/interactive-facts.js) in its record, and says it to the pages and the list.
// NOBODY ELSE WRITES INTO THIS TERMINAL. Some forty places of the hub write into `session.pty`: a chat's frames, a size, a shell's keys. For
// this form its `write` and `resize` do nothing (`guard`), so a road nobody thought of presses nothing here and changes no size; the half
// alone holds the real one. The first such letter of a conversation is said in the hub's log, with the place it came from and no letter.
// Its wrapper's journal is no output of a terminal and has a name of its own (KIND, never `.buf`): whoever reads a buffer finds none.
const path = require('path'), crypto = require('crypto');
const F = require('../interactive-facts.js'), C = require('../interactive-claude.js'), { askKind } = require('../interactive-acts.js'), { create } = require('./interactive-session.js'), { isInteractive } = require('./interactive-door.js');

const FORM = 'interactive', KIND = 'told', SAID_MS = 60000, AGAIN = 500, ENDS_MS = 1000, FOLDER_MS = 7000, ASK_MS = [5000, 60000];   // (longer than one read of the folder waits itself: src/server/team-line-read.js · where the person's answer cannot be told it is asked for again, later each time)
const journalOf = (dir, id) => path.join(dir, `${id}.${KIND}`);
const REAL = new WeakMap();   // a terminal → its own write
let deps = null;
/** `dir` = where the wrappers keep their files · `toPages(session, id, frame)` · `patch(session, id, fields)` = into its record, off the loop · `moved()` = the list says something else · `asks(session, id)` = its person is asked something else than before, or nothing (two asks of one tool are one row of the list) · `left(session, id)` = the conversation is over: what waited in its program goes back into its box · `words(session, id)` = this hub is not the one that had a person's words in its hands: src/server/interactive-hand.js takeOver · `count(session, act, code)` = a sum of what is pressed · `folder({ agent, cwd })` = what this hub knows of a folder: { how: 'with' | 'without' | null, the person's answer about what it brings, lines: what that is, real: its real path (src/server/folder-door.js toldOf), unread } · `answerNow({ agent, place })` = that answer alone, out of memory · `first(session)` = has nobody ever sent a message in this form here · `make` = another maker of the half (a suite) */
function wire(d) { deps = d; }
/** one more act, or an ask that went to the program's own screen (`deps.count`: src/server/interactive-counts.js) */
const count = (session, act, code) => { deps?.count?.(session, act, code); };
/** the conversations whose pages say what is different, for nobody had sent a message in this form here · one went in, in whichever of them: it is said in none any more */
const FIRSTS = new Set(), sent = () => { for (const I of [...FIRSTS]) { FIRSTS.delete(I); I.first = false; if (!I.facts.ended) I.look(); } };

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
/** what its person is asked now (src/interactive-facts.js asksNow), beside it the numbers of all calls that are open, and whether it stands at something by its own word · has all been told that its wrapper said before this hub came: until then none of that is known */
const askedOf = (session) => { const f = session && session._interactive && session._interactive.facts; return f ? { asks: F.asksNow(f), open: f.open.map((o) => o.id), blocked: !f.ended && f.said === 'blocked' } : { asks: [], open: [], blocked: false }; };
const caughtUp = (session) => { const s = session && session.interactive ? session.interactive.state() : null; return !!s && (!!s.now || s.over); };
/** the few words of it a list's row carries: never what stands on its screen, never an input. To a credential (an agent's, a job's) that it waits and for which kind: the words name what a person is asked */
function rowOf(session, { page = true } = {}) { const v = factsOf(session); return v ? { stage: v.stage, waits: v.waits ? { kind: v.waits.kind, ...(page ? { words: v.waits.words } : {}) } : null, calls: v.calls, ...(v.why ? { why: v.why } : {}) } : null; }
/** which asks of it stand on its own screen alone from now on, and why (src/interactive-told.js): 'question', or 'permission', a plan's too */
const offOf = (tool) => (askKind(tool) === 'question' ? 'question' : 'permission');
/** A PAGE BEFORE THE START THAT A CARD ANSWERS: which one, the program's own rows, and of a folder it does not trust yet what the person has said about it here, and what it brings. Told once that is read; till then, and of any other page, the terminal alone has it. `card` = a short name made of all that stands on it: a press says which card it was made on */
const pageOf = (v, I) => {
  const rows = C.KNOWN_PAGES[v.page], f = I.folder; if (!v.page || (v.page === 'trust' && !(f && f.cwd))) return null; if (!rows) return { is: v.page };   // (one that is known by its name alone: it is answered in the terminal, and the page says what it asks)
  const its = { is: v.page, rows: rows(f || {}), ...(v.page === 'trust' ? { how: f.how || null, lines: f.lines || [], root: f.root || null, ...(f.below ? { below: f.below, more: f.more || 0 } : {}), ...(f.home ? { home: true } : {}), ...(f.unread ? { unread: true } : {}) } : {}) };
  return { ...its, card: crypto.createHash('sha256').update(JSON.stringify(its)).digest('base64url').slice(0, 16) };
};
/** …read as the page comes, and once more before a yes; never waited for without an end: a disk that does not answer is no answer, and then the person's own is not known either. It is asked for again as long as the page stands */
async function readFolder(session, I) {
  const inTime = (p) => { let t = null; return Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => { t = setTimeout(r, FOLDER_MS, null); t.unref?.(); })]).finally(() => clearTimeout(t)); };
  const its = deps.folder ? await inTime(deps.folder({ agent: session.backend || 'claude', cwd: session.cwd })) : null, place = (its && its.place) || { folder: session.cwd, named: session.cwd, root: null, home: '', ...(its ? {} : { lost: true }) }, wait = (I.folder && I.folder.wait) || 0; I.folder = { ...(its || { how: 'unknown', unread: true }), place, cwd: (its && its.real) || session.cwd }; saidNow(session, I);   // (by its real path, as the program names it: where nobody could tell that, another one than the page's stands on no row of it, and no key goes in)
  clearTimeout(I.asks); if (I.folder.how === 'unknown') { I.folder.wait = Math.min(ASK_MS[1], wait * 2 || ASK_MS[0]); I.asks = setTimeout(() => { if (F.view(I.facts, performance.now()).page === 'trust') void readFolder(session, I).then(I.look); }, I.folder.wait); I.asks.unref?.(); }
}
/** THE PERSON'S ANSWER ABOUT WHAT THAT FOLDER BRINGS, as it stands in this moment, out of memory: it may have been given since, in a chat → 'with' | 'without' | 'unknown' | null */
function saidNow(session, I) { const how = deps.answerNow ? deps.answerNow({ agent: session.backend || 'claude', place: I.folder.place }) : I.folder.how || null; I.folder.how = how || null; return I.folder.how; }
const frameOf = (id, v, now, I) => ({ type: 'interactive-facts', sessionId: id, stage: v.stage, ...(v.page ? { page: pageOf(v, I) } : {}), form: v.form, calls: v.calls, why: v.why || null, says: v.says, waits: v.waits ? { kind: v.waits.kind, words: v.waits.words, ...(v.waits.own ? { own: true } : {}), ms: Math.round(now - v.waits.since) } : null, turn: v.turn, ends: v.ends, sent: v.sent, again: v.again, mode: v.mode, ...(I.first ? { first: true } : {}), ...(I.meant && I.meant.is ? { meant: I.meant.mode } : {}), ...(I.off.size ? { off: [...I.off].map(([kind, x]) => ({ kind, ...(x ? { why: x.kind, words: x.words } : {}) })) } : {}), open: v.open });
/** back once `test(facts)` holds → true, or when `ms` are over or the conversation is → false */
function until(session, test, ms) {
  const I = session && session._interactive; if (!I) return Promise.resolve(false); if (test(I.facts)) return Promise.resolve(true);
  return new Promise((done) => { const end = (v) => { clearTimeout(timer); I.waits.delete(look); done(v); }, timer = setTimeout(end, ms, false), look = () => { if (test(I.facts)) end(true); else if (I.facts.ended) end(false); }; timer.unref?.(); I.waits.add(look); });
}
/** THE LAST ROWS OF ONE THAT ENDED WITH AN ERROR OF ITS OWN, for whoever looks for the cause of an end: this terminal has no buffer to look in. `never` = it had not begun to run */
const lastOf = (session) => { const l = session && session._interactive && session._interactive.last; return { words: l ? l.words : '', never: !!l && !l.ran }; };
/** something to say to every page of it */
const tell = (session, frame) => { const I = session._interactive; deps.toPages(session, I.id, { ...frame, sessionId: I.id }); };
/** the state of now to one page that has just come */
function greet(session, id, send) { const v = factsOf(session); if (v) send(frameOf(id, v, performance.now(), session._interactive)); }

/** the conversation's own part: its half and its facts, made once and kept over every terminal to its wrapper */
function own(session, id) {
  if (session._interactive) return session._interactive;
  const kept = session._interactiveKept || {}, I = session._interactive = { id, facts: F.back(kept.facts, performance.now()), timer: null, said: '', listed: '', asked: '', kept: '', freed: new Set(), there: 0, off: new Map((Array.isArray(kept.off) ? kept.off : []).filter((x) => x === 'question' || x === 'permission').map((x) => [x, null])), meant: null, waits: new Set(), at: Number(kept.heard) || 0, soon: false, words: (Array.isArray(kept.words) ? kept.words : []).filter((w) => w && Array.isArray(w.texts) && w.texts.every((t) => typeof t === 'string')), wordsKept: '' };
  delete session._interactiveKept; I.over = () => { FIRSTS.delete(I); if (!I.facts.ended) F.tell(I.facts, { type: 'exit' }, C, performance.now()); for (const w of [...I.waits]) w(); moved(); };
  /** a held call ended, and nobody pressed anything here: answered on the program's own screen, or its hour was over. A Stop of ours ends it too, and is counted as one */
  const wentThere = (who, call) => { I.there++; count(session, 'terminal', who === 'person' && I.much?.has(call) ? 'too-much' : who); };   // (one that is too much for a card is nobody's choice)
  const overThere = ({ id: call, by }) => { if (I.freed.delete(call) || I.stopping) return; if (by === 'time') wentThere('hub'); else if (by === 'program') setTimeout(() => { if (!I.facts.ended) { wentThere('person', call); moved(); } }, ENDS_MS).unref?.(); };   // (…or the program ends, which it says a moment later)
  /** a fact moved, or only time went by: to the pages, the list and the record, each only where it says something else than before */
  function moved() {
    if (!I.folder && F.view(I.facts, performance.now()).page === 'trust') { I.folder = { }; void readFolder(session, I).then(moved); }
    clearTimeout(I.timer); I.timer = null; if (I.meant && I.meant.is && I.facts.mode && I.facts.mode !== I.meant.is) I.meant = null; const now = performance.now(), v = F.view(I.facts, now), frame = frameOf(id, v, now, I), said = JSON.stringify({ ...frame, waits: frame.waits && { ...frame.waits, ms: 0 } }), listed = JSON.stringify(rowOf(session));
    if (said !== I.said) { I.said = said; deps.toPages(session, id, frame); }
    if (listed !== I.listed) { I.listed = listed; deps.moved(); }
    const asked = `${caughtUp(session)}:${F.asksNow(I.facts).map((a) => a.id)}`; if (asked !== I.asked) { I.asked = asked; deps.asks?.(session, id); }
    const s = session.interactive.state(), k = { who: s.who, heard: s.heard, facts: F.keep(I.facts), ...(I.off.size ? { off: [...I.off.keys()] } : {}) }, once = JSON.stringify([k.who, k.off, I.there, ...['form', 'first', 'http', 'listed'].map((x) => k.facts[x])]);
    const words = I.words.map(({ act, texts, key, plan }) => ({ act, texts, key, plan })), way = words.map((w) => w.plan).join();
    if (((once !== I.kept || s.heard - I.at >= AGAIN) && !s.over) || way !== I.wordsKept) { I.kept = once; I.at = s.heard; I.wordsKept = way; deps.patch(session, id, { interactive: words.length ? { ...k, words } : k }); }   // what happens once in a run, and now and then up to where was heard: all the rest a new hub hears again from the journal, from that number on
    for (const call of F.loose(I.facts)) if (!I.freed.has(call)) { I.freed.add(call); wentThere('person', call); session.interactive.answer(call); }   // answered in the terminal: nobody else ends our call there
    for (const o of I.facts.open) if (o.held && !o.agentId && I.off.has(offOf(o.tool)) && !I.freed.has(o.id)) { I.freed.add(o.id); wentThere('hub'); session.interactive.answer(o.id); }   // …and these: its program asks on its own screen. (A helper's stay with their cards: where it cannot ask there, letting go would be a No nobody pressed)
    const ms = F.due(I.facts, now); if (ms !== null) { I.timer = setTimeout(moved, ms + 5); I.timer.unref?.(); }
  }
  session.interactive = (deps.make || create)({
    sessionId: id, journal: journalOf(deps.dir, id), heard: Number(kept.heard) || 0, who: typeof kept.who === 'string' ? kept.who : '',
    write: (text) => { const w = session.pty && REAL.get(session.pty); return w ? (w(text), true) : false; },
    told: (o) => { if (o.type === 'call-end') overThere(o); if (o.type === 'play' && o.state !== 'begun') for (const w of I.words) if (w.plan === o.id) w.end = o; F.tell(I.facts, o, C, performance.now()); if (o.type === 'exit') I.last = { words: typeof o.last === 'string' ? o.last : '', ran: I.facts.ranAt !== null }; for (const w of [...I.waits]) w(); if (!I.soon) { I.soon = true; setImmediate(() => { I.soon = false; moved(); }); } },   // many lines at once (a new hub that catches up) are one look
    log: (l) => console.warn(`[interactive] ${id}: ${l}`),
  });
  I.look = moved; if (deps.first) void Promise.resolve(deps.first(session)).then((yes) => { if (yes === true && !I.facts.ended) { I.first = true; FIRSTS.add(I); moved(); } }, () => { }); if (I.words.length) deps.words?.(session, id); return I;
}
/** THE WORDS OF A PERSON THAT ARE ON THEIR WAY stand in the conversation's record for as long as nobody can say where they are: a hub that starts meanwhile finds them there, and by the name of their plan (`w.plan`) in the wrapper's journal what became of them.
 *  `w` = { act, texts, key, plan } → it, till `arrived` */
function onWay(session, w) { const I = session._interactive; I.words.push(w); I.look(); return w; }
function arrived(session, w) { const I = session._interactive; I.words = I.words.filter((x) => x !== w); I.look(); }

/** a (new) terminal to its wrapper: guarded before, fed here. The wrapper is spoken to once dtach has spoken: it takes nothing earlier */
function attach(session, id, pty) {
  own(session, id); const half = session.interactive; let spoke = false; half.joined();
  pty.onData((d) => { if (session.pty !== pty) return; half.feed(String(d)); if (!spoke) { spoke = true; half.hello(); } });
}
/** the terminal broke and another one will come */
const parted = (session) => { if (session.interactive) session.interactive.parted(); };
/** the conversation is over: what its wrapper said last is told, then it is over for every page. → when that is done */
function ended(session) { const I = session._interactive; if (!I || !session.interactive) return Promise.resolve(); if (!I.left) { I.left = true; deps.left?.(session, I.id); } return session.interactive.gone().then(I.over, () => { }); }

module.exports = { FORM, KIND, FOLDER_MS, ASK_MS, pageOf, readFolder, saidNow, sent, offOf, count, tell, wire, guard, attach, parted, ended, journalOf, factsOf, openCalls, askedOf, caughtUp, rowOf, greet, until, onWay, arrived, lastOf, isInteractive };
