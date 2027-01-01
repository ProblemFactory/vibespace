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
const { addressableId } = require('../claude-lock-capture.js');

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
    /** the conversation that stood in this one's window before it → { id, at: when it was cleared }, or null */
    beforeId(id) { const r = rows.get(id); return r ? { id: r.before, at: r.at } : null; },
    /** was conversation `id` left by a clear → when it last was, or null */
    leftAt(id) { let at = null; for (const r of rows.values()) if (r.before === id) at = r.at; return at; },
    /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED: their own lines go; in the line of the one that came after, the name goes and the line stays (that chat was cleared, whatever became of the one before) → was there anything; null: held unread */
    dropConversation(ids) {
      if (hold.held()) return null;
      const its = new Set(ids); let went = false;
      for (const [id, r] of [...rows]) { if (its.has(id)) { rows.delete(id); went = true; } else if (its.has(r.before) && r.name) { rows.set(id, { ...r, name: '' }); went = true; } }
      if (went) land();
      return went;
    },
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
/** THE CONVERSATIONS THAT STOOD BEFORE THE ONE THIS WINDOW RUNS, the newest first → [{ id, name }]. By the lines kept here (a window that was started again since, or opened on that conversation later, says the same), and by what
 *  the window itself let go: a terminal's have no line, and neither has a clear whose line was lost with the hub. A fork that waits for its first message shows the id of the one it came from: that is no conversation of its own, and
 *  what stood before that one is not said there (the rule of src/server/stash-handover.js summaryFor) */
function beforeOf(session) {
  if (STANDS.heldIdOf(session) && !addressableId(session)) return [];
  const lines = new Map((store ? store.chain(session) : []).map((x) => [x.id, x.name])), ids = new Set([...STANDS.leftOf(session), ...lines.keys()]); ids.delete(idIn(session));
  return [...ids].map((id) => ({ id, name: lines.get(id) || '' }));
}
/** WAS THE CONVERSATION OF `key` LEFT BEHIND THE END THAT IS ON RECORD OF IT (主开发 r18506; the owner's word of 2026-12-27: no turn begins by itself)? A wake asks it (src/server/delivery-wake.js). Nothing that waits for the conversation before a
 *  clear starts it, no message, no job and no schedule with the person's permission either: it is there when somebody opens it. Its window lives on, so no end is on record of it, or one from before, where it was opened again and cleared
 *  before a turn of it ended well. `ended`: when that end was. Of the two times one that is not known counts as left since → 'cleared' (in a chat) | 'went_on' (in a terminal) | null: nothing here says so, or it runs again in a window */
function leftSince(key, ended = 0, sessions = []) {
  const k = String(key || ''), i = k.indexOf(':'), backend = k.slice(0, i), id = i > 0 ? k.slice(i + 1) : ''; if (!idOk(id)) return null;
  const on = [...sessions].filter((s) => s && (s.backend || 'claude') === backend); if (on.some((s) => addressableId(s) === id)) return null;
  const since = (at) => !(ended > 0) || !(at > 0) || at > ended, at = store && STANDS.saysFor({ mode: 'chat', backend }) ? store.leftAt(id) : null; if (at !== null && since(at)) return 'cleared';
  for (const s of on) {
    const gone = STANDS.leftOf(s), chat = STANDS.saysFor(s); if (!gone.includes(id) || (chat && at !== null)) continue;   // (a chat's line above has the time)
    if (since(gone[0] === id ? Number(s._letGoAt) : 0)) return chat ? 'cleared' : 'went_on';   // (the window keeps the time of the newest alone)
  }
  return null;
}

const installed = () => store;
module.exports = { create, install, installed, told, begunAtClear, beforeOf, leftSince, recordOf, MAX, NAME_MAX };
