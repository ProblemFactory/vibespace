'use strict';
/**
 * HOW FAR EACH CHAT WAS HEARD, KEPT OVER A START OF THE HUB (the rule: PURE ../heard-marks.js) — ORCH, one small file: data/heard-marks.json = { v: 1, marks: { '<window>': { at, lines: [digest…], end, known } } }.
 *   hear(session, id)   the listener that goes beside the reader of its stream (./session-stdout.js setupSessionPty): what its reader was given is heard
 *   markOf(id)          what the hub before this one had heard last of it
 *   place(session)      …and what this one has, for a line that is made again with no start between
 *   stands(session, id, goesOn)   its stream is taken up at that place (`goesOn`: 'line', or 'file' where more was said than the file keeps; 'again': with no start between): what was known there stands again, behind its reader's own attach
 *   lost(session)       …but what lies between could not be read after all: of its turn nothing is known
 *   forget(ids)         the windows of a conversation that was deleted: their marks go now, and not two days later (what its program said of an error stands in them, and who began its turn)
 * WRITTEN at once behind a line that something follows from, else every TEN SECONDS, and as the hub stops. So a hub that is killed hears again what came in its last moments, and nothing that a turn, an answer or a message hung on: those were on the disk the step after they were heard.
 * ANOTHER HUB RAN HERE SINCE, one that keeps no such file (an older release that was gone back to): what it heard nobody knows, so nothing of before counts (`anotherSince`).
 * A file that cannot be read says nothing: then a start draws what was said meanwhile and hears it not, as it did before there was this file.
 */
const path = require('path');
const fs = require('fs'), SH = require('../store-hold.js'), H = require('../heard-marks.js'), L = require('../turn-lines.js'), RL = require('../record-lateness.js'), { noteRequestHeard } = require('../turn-state.js'), { readExactSync } = require('../read-exact.js'), { shownNow } = require('../shown-clock.js');

const SOON_MS = 10000, GONE_MS = 48 * 3600e3;
const valid = (v) => !!v && typeof v === 'object' && v.v === 1 && !!v.marks && typeof v.marks === 'object' && !Array.isArray(v.marks);
/** Each hub writes a line into the turn log as it begins, and one that keeps this file says so there (`heard`). → did one that does not begin behind `at` and before `began`? A log that is there and cannot be read: nothing is sure, yes. One look at a start, from its end */
const LOOK_MOST = 8 * 1024 * 1024;
function anotherSince(dir, at, began) {
  for (const file of new Set([at, began].map((t) => L.fileOf(L.monthOf(t))))) {
    let fd = null, text = '';
    try { fd = fs.openSync(path.join(dir, file), 'r'); const { size } = fs.fstatSync(fd), n = Math.min(size, LOOK_MOST), b = Buffer.alloc(n); readExactSync(fd, b, 0, n, size - n); text = b.toString('utf8'); } catch (e) { if (e && e.code === 'ENOENT') continue; return true; } finally { if (fd !== null) try { fs.closeSync(fd); } catch (e) { console.warn(`[heard] the turn log could not be closed (${(e && e.code) || 'an error'})`); } }
    for (let i = text.lastIndexOf('{"hub":"up"'); i >= 0; i = i ? text.lastIndexOf('{"hub":"up"', i - 1) : -1) { let o = null; try { o = JSON.parse(text.slice(i, (text.indexOf('\n', i) + 1 || text.length + 1) - 1)); } catch { continue; } if (o.at <= at) break; if (o.at < began && !o.heard) return true; }
  }
  return false;
}
function create({ dataDir, runs = () => false, writer, now = () => Date.now(), setTimer = (f, ms) => { const t = setTimeout(f, ms); t?.unref?.(); return t; }, log = console }) {
  const hold = SH.create({ file: path.join(dataDir, 'heard-marks.json'), valid, log, writer: writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer, onLift: () => { }, onSaid: () => { } });
  const ears = new WeakMap(), moved = new Map(), live = new Map();   // live: every chat that is being heard; what was known of one may have moved with no line of its own
  let marks = null, before = {}, timer = null, due = false; const began = now();
  const load = () => { if (marks) return; marks = {}; try { hold.readAtStart(); const v = hold.answer(); hold.takeText(); if (v) { marks = v.marks; const at = Math.max(0, ...Object.values(marks).map((m) => Number(m && m.at) || 0)); if (at && !anotherSince(path.join(dataDir, 'usage-history'), at, began)) before = { ...marks }; } } catch { /* (held: this life keeps its own, and is not written over what could not be read) */ } };
  function write(whole = false) {
    for (const [id, x] of live) if (!runs(id)) live.delete(id); else if (whole === true) moved.set(id, x);
    due = false; if (timer) { clearTimeout(timer); timer = null; } load(); if (!moved.size) return; const t = now();
    const next = {}; for (const [id, m] of Object.entries(marks)) if (runs(id) || t - (Number(m && m.at) || 0) < GONE_MS) next[id] = m;
    for (const [id, { ear, session }] of moved) { const m = ear.mark(); if (m.lines.length) next[id] = { at: t, ...m, known: H.known(session) }; } moved.clear(); marks = next;
    const all = { v: 1, marks }; try { hold.owe(all, { name: 'heard-marks.write', bytes: (v) => JSON.stringify(v) }); } catch { /* held, or refused: the next one tries */ }
  }
  const soon = () => { if (!timer) timer = setTimer(() => { timer = null; write(); }, SOON_MS); }, atOnce = () => { if (!due) { due = true; setImmediate(() => write()); } };
  return {
    hear(session, id) {
      let ear = ears.get(session); if (!ear) { ear = H.createEar((line) => { moved.set(id, { ear, session }); if (H.weighty(line)) atOnce(); else soon(); }); ears.set(session, ear); load(); ear.begin(before[id]); live.set(id, { ear, session }); }
      return (piece) => { try { ear.take(piece); } catch (e) { log.warn(`[heard] ${id}: a piece of its stream was not noted (${(e && (e.code || e.name)) || 'an error'})`); } };
    },
    markOf(id) { load(); const m = before[id]; return m && Array.isArray(m.lines) && m.lines.length && m.lines.every((x) => typeof x === 'string') ? m : null; },
    place: (session) => { const ear = ears.get(session), m = ear && ear.mark(); return m && m.lines.length ? m : null; },
    /** it is taken up again under another name (over ssh: a new wrapper reads the far stream from its first byte) → whether anything was kept of it */
    goesOnAs(id, was) { load(); if (!before[was]) return false; before[id] = before[was]; return true; },
    /** → to be called behind its reader's own attach, which forgets */
    stands(session, id, goesOn) { load(); const was = goesOn === 'again' ? H.known(session) : (before[id] || {}).known, opener = goesOn === 'again' ? session._turnOpen : null; return () => { if (was) H.giveBack(session, was, { turn: goesOn !== 'file' }); if (opener) session._turnOpen = opener; }; },
    /** → how many there were · null: the file cannot be read, so nobody knows · false: they are gone here, and the disk has them still */
    async forget(ids) {
      load(); if (hold.held()) return null; const its = ids.filter((id) => !runs(id)), n = its.filter((id) => marks[id]).length; for (const id of its) { moved.delete(id); live.delete(id); delete before[id]; } if (n) marks = Object.fromEntries(Object.entries(marks).filter(([id]) => !its.includes(id)));
      const all = { v: 1, marks }; try { if (n) hold.owe(all, { name: 'heard-marks.write', bytes: (v) => JSON.stringify(v) }); } catch { return hold.held() ? null : false; }
      return await new Promise((done) => hold.after(done)) ? n : false;
    },
    write, stop() { write(true); if (shared === this) { closed = true; waits.length = 0; } try { hold.stop(); } catch { } },
  };
}
let shared = null;
function lost(session) { H.giveBack(session, null); if (session._turnOpen) require('./session-brain.js').noteTurnAttach(session); else require('./turn-log.js').lost(session); }
/** whose stream goes on where it was, with no start between: its reader's attach forgets nothing (./session-brain.js noteTurnAttach) */
const goesOn = new WeakSet();
/** whose last turn, of those that ended while nobody listened, is being heard this moment: its end is how the conversation stands, however old (./usage-pool-engine.js) */
const standing = new WeakSet();
/** whose lines are read out to its reader from the file this moment: each was said while nobody listened, at its own time */
const meanwhile = new WeakSet(), fromFile = (session, run) => { meanwhile.add(session); reading++; try { return run(); } finally { reading--; heardAt = performance.now(); meanwhile.delete(session); } };
/** A START HEARS MANY CHATS, AND THE HUB ONE PIECE A TURN OF THE LOOP, whoever it is for: `inTurn(piece, session)`, `piece()` → true where it has more. They go round, so who has little to hear waits for no long one; a chat that somebody looks at goes first. What many were told by a start at one moment goes in the same line. `fell`: what is done for one whose piece broke, for that one is not asked again. A hub that stops hears no further: its next start goes on from there */
const waits = []; let going = false, reading = 0, heardAt = -Infinity, closed = false;
const next = () => { if (!waits.length) { going = false; return; } const [one] = waits.splice(Math.max(0, waits.findIndex((w) => shownNow(w.session))), 1); let more = false; reading++; try { more = one.piece() === true; } catch (e) { console.warn(`[heard] a piece was not heard to its end (${(e && (e.code || e.name)) || 'an error'})`); try { one.fell?.(); } catch { /* said above */ } } finally { reading--; heardAt = performance.now(); } if (more) waits.push(one); if (waits.length) setImmediate(next); else going = false; };
const inTurn = (piece, session = null, fell = null) => { if (closed) return; waits.push({ piece, session, fell }); if (!going) { going = true; setImmediate(next); } };
/** …and what is heard with no wait, as a chat is taken up: one piece of text a turn of the loop too, for all that are taken up in it (a start attaches several at once). `room(n)` → may `n` characters more be heard now; what there is no room for goes in the line */
let taken = 0;
const room = (n) => { if (taken && taken + n > H.SLICE) return false; if (!taken) setImmediate(() => { taken = 0; }); taken += Math.max(1, n); return true; };
/** …what follows from it writes, and behind a start many chats have that at one moment: `turnOf(session)` → null: it is its turn, now (nobody waits, and none had it in this turn of the loop) · a promise, kept when it is. Whoever waited looks anew at what it is about to do */
let lent = false;
const turnOf = (session) => { if (!going && !lent && !closed) { lent = true; setImmediate(() => { lent = false; }); return null; } return new Promise((go) => inTurn(() => { go(); }, session)); };
/** …AND THE LIST OF THE CONVERSATIONS IS TOLD ONCE FOR ALL THAT MOVED MEANWHILE, and not at each line: it is counted anew whole each time, for every chat there is. What follows from it comes a moment behind it (./window-standing.js, a second) and is told the same way. Asked at its one notify point (server.js broadcastActiveSessions) → true: `tell` runs in TELL_MS, for whatever moves till then */
const TELL_MS = 250, BEHIND_MS = 2000; let owed = false, telling = false;
const toldLater = (tell) => { if (telling || !(reading || going || performance.now() - heardAt < BEHIND_MS)) return false; if (!owed) { owed = true; setTimeout(() => { owed = false; telling = true; try { tell(); } finally { telling = false; } }, TELL_MS).unref?.(); } return true; };
/** …and one of them that sends a request, a helper's too (`sub`): that request went out as the line says, by this machine's clock; a line with no time of its own: nobody knows when */
function requestHeard(session, msg, { sub = false, now = Date.now() } = {}) { if (meanwhile.has(session)) noteRequestHeard(session, RL.stampOf(msg) ? now - RL.lateBy(session.host ? session._recordClock || null : null, msg, now) : null, { sub }); }
/** whose stretch is heard in pieces, and not to its end yet: `onceHeard(session, run)` runs at its end, at once where nothing waits. What became of it meanwhile is known then */
const pieces = new WeakMap(), inPieces = (session) => { if (!pieces.has(session)) pieces.set(session, []); }, allHeard = (session) => { const l = pieces.get(session) || []; pieces.delete(session); for (const f of l) f(); };
const onceHeard = (session, run) => new Promise((res, rej) => { const f = () => { try { res(run()); } catch (e) { rej(e); } }, l = pieces.get(session); if (l) l.push(f); else f(); });
module.exports = { create, configure: (o) => { closed = false; return (shared = create(o)); }, current: () => shared, lost, goesOn, standing, meanwhile, fromFile, inTurn, room, turnOf, toldLater, requestHeard, inPieces, allHeard, onceHeard, SOON_MS, TELL_MS };
