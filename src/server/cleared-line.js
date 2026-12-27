'use strict';
// THE LINE BETWEEN TWO CONVERSATIONS OF ONE CHAT (row B-8656, 主开发 r17938): «Cleared. Before it: NAME», the name a link that opens that conversation. A chat that is cleared (or whose plan
// is accepted with a fresh start) goes on with a new conversation, and no transcript says which one was there before: the new one's file begins with itself. So that one fact is kept here,
// under the NEW conversation's id: data/cleared-lines.json, one writer. src/server/window-standing.js says it in the step itself (its `cleared`), and a list drawn anew has the line first
// of all, in the window and in that conversation's own view (src/normalizers.js, by the road of the hub's other kept lines, src/server/writes-lost.js).
//   · memory is what counts; the write is the store writer's (src/store-writer.js), nothing waits for it on the loop. A hub killed in that moment loses the line, not the conversation: both
//     stand in the list of conversations
//   · its own file unreadable (src/store-read-hold.js): the lines of this hub's life are drawn from memory and join what the file holds once it reads
//   · one nobody spoke to is no conversation a person would open: cleared once more, the next one's line names the one before them both
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { costBegins } = require('../cost-segments.js');
const STANDS = require('../window-standing.js');

const MAX = 2000, NAME_MAX = 300;   // (a line is some 150 bytes; the ones noted first go)
const CHAIN = 100;   // …so many clears are gone back over, one behind the other, for what still waits before them
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const idOk = (x) => typeof x === 'string' && ID_RE.test(x);
const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.lines);
/** one line as the file holds it, or null: it is none */
const rowOf = (r) => (r && idOk(r.id) && idOk(r.before) && r.id !== r.before && Number.isFinite(r.at) ? { id: r.id, before: r.before, name: typeof r.name === 'string' ? r.name.slice(0, NAME_MAX) : '', at: r.at } : null);
/** …and as the chat's reader is handed it: a record of the hub's own, drawn by src/message-manager.js. `of`: the conversation that begins behind it */
const idIn = (s) => (s && (s.claudeSessionId || s.backendSessionId || (s._nobody && s._nobody.named))) || '';
const recordOf = (r) => ({ type: 'system', subtype: 'vs_cleared', uuid: `vscleared-${r.id}`, of: r.id, before: { id: r.before, name: r.name } });

function create({ dataDir, writer = null, log = (l) => console.warn(l), now = () => Date.now() } = {}) {
  if (!dataDir) throw new Error('cleared-line: dataDir is required');
  const FILE = path.join(dataDir, 'cleared-lines.json'), W = () => writer || require('../store-writer.js').storeWriter();
  let rows = new Map();   // the conversation that begins → its line, the newest last
  const listOf = (doc) => new Map((doc ? doc.lines : []).map(rowOf).filter(Boolean).map((r) => [r.id, r]));
  const bounded = (m) => { for (const id of m.keys()) { if (m.size <= MAX) break; m.delete(id); } return m; };
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'cleared_lines_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read right now which conversation a cleared chat came from (${h.code}); it reads it again by itself every few minutes. Nothing is written over it`,
    log: (l) => log('[cleared-line] ' + l),
    onLift: (v) => { const mine = rows; rows = bounded(new Map([...listOf(v), ...mine])); if (mine.size) land(); },
  });
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  rows = bounded(listOf(readStore()));
  function land() {
    if (hold.held()) return false;
    try {
      W().dirty(FILE, { name: 'cleared-lines.write', mode: 0o600, makeDir: true, urgent: true, ...hold.firstLanding(), produce: () => JSON.stringify({ v: 1, lines: [...rows.values()] }), onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); } });
      return true;
    } catch (e) { log(`[cleared-line] a line was not handed to the store writer (${(e && e.code) || 'an error'}): it stands in memory`); return false; }
  }
  return {
    /** CONVERSATION `id` BEGINS WHERE `before` WAS LEFT. `spoken: false`: nobody had said a word to that one → the record to draw now, or null: there is none before it to name */
    note(id, { before, name = '', spoken = true } = {}) {
      const was = spoken ? null : rows.get(before), r = spoken || was ? rowOf({ id, before: was ? was.before : before, name: was ? was.name : name, at: now() }) : null; if (!r) return null;
      rows.delete(id); rows.set(id, r); bounded(rows); land(); return recordOf(r);
    },
    /** the source of src/normalizers.js: that conversation's line, for a list that is drawn anew (a chat that is nobody yet: of the one its program named) */
    cards({ session = null, conversationId = null } = {}) {
      const r = rows.get(conversationId || idIn(session));
      return r ? [{ type: 'cleared', at: r.at, record: recordOf(r) }] : [];
    },
    /** …and in two ids, for the hub's answer to a page that attaches: one that was away as the line came may never be handed the line itself → { of, before }, or null */
    begun(session) { const r = rows.get(idIn(session)); return r ? { of: r.id, before: r.before } : null; },
    /** …and every one that stood before it, clear behind clear, the newest first → [{ id, name }] */
    chain(session) {
      const out = []; for (let r = rows.get(idIn(session)); r && out.length < CHAIN && !out.some((x) => x.id === r.before); r = rows.get(r.before)) out.push({ id: r.before, name: r.name });
      return out;
    },
    /** was conversation `id` left by a clear → when, or null */
    leftAt(id) { let at = null; for (const r of rows.values()) if (r.before === id) at = r.at; return at; },
    stop() { hold.stop(); },
    file: FILE,
  };
}

// THE HUB'S ONE STORE: installed once by the wiring; a suite that installs none has no store and no line
let store = null;
function install(opts) {
  if (store) store.stop();
  store = opts ? create(opts) : null;
  require('../normalizers.js').setClearedSource(store ? store.cards : null);
  return store;
}
/** a chat that was cleared before its first word: its list, seen from the first record on, holds nothing but that command */
const CLEARS = /^\s*(<command-name>)?\/(clear|reset|new)\b/, wordsOf = (m) => (Array.isArray(m.content) ? m.content : []).map((b) => (b && b.text) || '').join('');
const nothingSaid = (mm) => !!mm && Array.isArray(mm.messages) && mm.recordsFromStart === true && !(mm._headCut > 0) && !mm.messages.some((m) => m && (m.role === 'assistant' || m.role === 'tool' || (m.role === 'user' && !CLEARS.test(wordsOf(m)))));
/** the step itself (src/server/window-standing.js `cleared`; `before`: { id, name, spoken }): kept first, then drawn in the window behind what stands there; where there is no conversation to name, the list
 *  hears the step alone → from what sum on the cost of the one that begins is counted (src/cost-segments.js), for the window's record. `late`: the step is taken behind words the new one has said, so the
 *  line is kept alone and the list drawn anew (src/server/window-standing.js drawnAnew): what stands there says nothing of the one before either; nor does a list that is in the making (a rebuild), empty until its first card is laid */
function told(session, id, { id: was, name = '', spoken = true, late = false }) {
  const mm = session._normalizer, line = store && store.note(id, { before: was, name, spoken: spoken && (late || !!session._rebuildQueue || !nothingSaid(mm)) });
  if (late) return mm && typeof mm.costState === 'function' && mm.costState() ? costBegins(mm.costState()) : null;
  require('../normalizers.js').feedLive(session, line || { ...recordOf({ id, before: '', name: '' }), before: null });
  return (mm && typeof mm.costState === 'function' && mm.costState()) || null;
}

const begunAtClear = (session) => (store ? store.begun(session) : null);
/** THE CONVERSATIONS THAT STOOD BEFORE THE ONE THIS WINDOW RUNS, the newest first → [{ id, name, chat }]. By the lines kept here (`chat`: it was cleared in a chat; a window that was started again since, or opened on that conversation later, says the same), and by what
 *  the window itself let go: a terminal's have no line, and neither has a clear whose line was lost with the hub */
function beforeOf(session) {
  const lines = new Map((store ? store.chain(session) : []).map((x) => [x.id, x.name])), ids = new Set([...STANDS.leftOf(session), ...lines.keys()]), chat = STANDS.saysFor(session); ids.delete(idIn(session));
  return [...ids].map((id) => ({ id, name: lines.get(id) || '', chat: chat || lines.has(id) }));
}
/** HOW THE CONVERSATION OF `key` WAS LEFT, WHERE ITS WINDOW WENT ON WITHOUT IT (主开发 r18488). No record of an end is kept of it, for that window lives on; but whoever cleared it ended it by hand, so it is woken as
 *  one that was ended on purpose is: by a job or a schedule that has the person's permission, and by nothing else. Where it worked is that window's, while one stands; else the start finds it by its own file
 *  → the facts of an end as src/server/resume-line.js keptFacts has them, or null: nothing here says so */
function leftFacts(key, sessions = []) {
  const k = String(key || ''), i = k.indexOf(':'), backend = k.slice(0, i), id = i > 0 ? k.slice(i + 1) : ''; if (!idOk(id)) return null;
  let on = null, chat = false; for (const s of sessions) { const x = s && (s.backend || 'claude') === backend ? beforeOf(s).find((b) => b.id === id) : null; if (x) { on = s; chat = x.chat; break; } }
  const at = store && STANDS.saysFor({ mode: 'chat', backend }) ? store.leftAt(id) : null; if (!on && at === null) return null;
  return { goal: 'unknown', queue: null, timerMark: null, mode: on && !chat ? 'terminal' : 'chat', cwd: on ? on.cwd || null : null, ...(on ? { hostId: on.host || null } : {}), permission: null, openedIn: '', kept: true, ended: true, run: null, stopReason: 'ended',
    stoppedAt: at || (on && STANDS.leftOf(on)[0] === id && Number(on._letGoAt)) || null, closedAt: null, endedBy: { kind: 'person', wentOn: true }, accountId: on ? on._accountId || null : null, afterError: null, deadFacts: null, byItself: null };
}

/** …and the reader a wake asks (src/server/delivery-wake.js `factsOf`): one that could not be read (`read`) stays that. A record of an earlier end is there still where the conversation was opened again and cleared before a turn of it ended
 *  well: of the two the later one tells how it ended, and the rest of the record stands */
const leftFactsOver = ({ read, activeSessions }) => async (key) => {
  const f = await read(key), left = f && f.unread ? null : leftFacts(key, activeSessions ? activeSessions.values() : []); if (!left || !(f && f.kept)) return left || f;
  return (left.stoppedAt || 0) > (f.closedAt || f.stoppedAt || 0) ? { ...f, stopReason: left.stopReason, stoppedAt: left.stoppedAt, closedAt: null, endedBy: left.endedBy, afterError: null, deadFacts: null, byItself: null } : f;
};

module.exports = { create, install, told, begunAtClear, beforeOf, leftFactsOver, recordOf, MAX, NAME_MAX };
