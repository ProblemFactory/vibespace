'use strict';
// B-54e3 unit 7 (主开发 r15241; the judge's musts 4, 15, 16): WHAT A LOADED CONVERSATION STILL ASKS OF ITS TRANSCRIPT. PURE: imports the
// one name rule of a workflow run, no file, no clock.
// Once a window drew a conversation, its parsed tail (up to 32 MiB of JSON, about twice that in the heap) was read again for four facts
// alone: the status bar (the last usage, the model served and asked, the commands), the permissions still open, the steps and background
// tasks, and which handed messages the CLI has recorded. This module makes the THIN TWIN of such a tail: a list as long as the tail's,
// record i for record i, each holding only the fields those four readers look at. SessionMessages (src/session-store.js) reads it by the
// same code as the whole tail — one reader, never a second set of rules — so the twin's law is one sentence: FOR EVERY FIELD THOSE
// READERS LOOK AT, THE SAME ANSWER. A reader that starts to look at another field adds it here AND to the made-up conversation of
// scripts/test-tail-facts.mjs, which compares every answer of the two at every length of it (a field no record there carries is not seen).
// What the readers look at (session-store.js): chatStatus · activePendingPermissions · _scanTaskState · _drawHanded · the merge's index
// (posIndex) · the seam's lead cut (src/history-seam.js: a message's id, its calls' ids, its results' ids, the CLI's mark on a user record of its own).
const { workflowNameFromAck } = require('./workflow-name.js');

const NONE = Object.freeze([]);                       // a message with no block a reader looks at
const ACK_MAX = 2000;                                 // a run's own name line: its readers look at 300 characters of it at most
const APPEND_MAX = 4 * 1024 * 1024;                   // what a transcript may gain between two asks and still be handed over in one answer (src/transcript-worker.js `tailFacts`; the warm's own inline bound)
const flat = (s) => (' ' + s).slice(1);               // a copy of its own: a slice would hold the whole text it was cut from
const cut = (s, n) => (s.length > n ? flat(s.slice(0, n)) : s);
const LAUNCHERS = new Set(['Agent', 'Workflow', 'Bash']);   // the tools whose answer may say that work goes on in the background
const LISTERS = new Set(['TaskCreate', 'TaskUpdate', 'TodoWrite']);
const usedOf = (u) => (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && x.text) || '').join(' ') : '');
const hasTodos = (b) => !!(b && b.type === 'tool_use' && b.name === 'TodoWrite' && b.input && b.input.todos);

/** The newest records whose usage, whose model and whose steps a reader would take (chatStatus and the walk read the newest only), looked
 *  for from the end a stretch at a time: `look(n)` → true once each is found or none is left (one that a conversation never had is looked
 *  for through all of it) */
function newestOf(records, end) {
  const at = { usage: -1, model: -1, todos: -1 };
  let i = end - 1;
  function look(count) {
    for (let k = 0; k < count && i >= 0; k++, i--) {
      const m = records[i], g = m && m.type === 'assistant' ? m.message : null;
      if (!g) continue;
      if (at.usage < 0 && g.usage && g.model !== '<synthetic>' && usedOf(g.usage) > 0) at.usage = i;
      if (at.model < 0 && g.model && !String(g.model).startsWith('<')) at.model = i;
      if (at.todos < 0 && Array.isArray(g.content) && g.content.some(hasTodos)) at.todos = i;
      if (at.usage >= 0 && at.model >= 0 && at.todos >= 0) i = 0;   // the loop's own step ends it
    }
    return i < 0;
  }
  return { at, look };
}

/** A notification's text (its three transports: a user record, a queue-operation, a queued command) reduced to the fields the walk reads */
function notificationOf(text) {
  if (typeof text !== 'string' || !text.includes('<task-notification>')) return '';
  let out = '<task-notification>';
  for (const tag of ['tool-use-id', 'status', 'summary']) {
    const m = text.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
    if (!m) continue;
    const v = m[1].trim();
    out += `<${tag}>${v.length > 200 ? v.slice(0, 200) + '…' : v}</${tag}>`;   // 200 characters are read: the mark after them keeps a space at the cut from being trimmed
  }
  return flat(out);
}

/** A tool's answer reduced to what says that work goes on (parseBackgroundLaunch, src/message-manager.js) or that a step was made —
 *  the same matches on the shorter text, for whichever tool gave it, IN THE ORDER THE TEXT HAS THEM (each reader takes the first match: a
 *  summary that quotes another run's «Run ID: …» below the real one stays below it); '' = neither */
function ackOf(text) {
  if (!text) return '';
  const parts = [], add = (at, words) => { parts.push({ at, words }); };
  if (text.startsWith('Async agent launched')) {
    const id = text.match(/agentId:\s*([a-z0-9]+)/);
    add(0, 'Async agent launched'); if (id) add(id.index, 'agentId: ' + id[1]);
  } else { const bg = text.match(/^Command running in background with ID:\s*([\w-]+)/); if (bg) add(0, bg[0]); }
  const run = text.includes('Run ID:') ? text.match(/Run ID:\s*(wf_[\w-]+)/) : null;
  if (run) {
    const named = text.match(/Workflow ["\u201c]([^"\u201d\n]+)["\u201d]/), sum = text.match(/^Summary:\s*(.+?)\s*$/m);
    if (named) add(named.index, `Workflow "${named[1].slice(0, ACK_MAX)}"`);
    if (sum) add(sum.index, `Summary: ${sum[1].slice(0, ACK_MAX)}`);
    add(run.index, 'Run ID: ' + run[1]);
  }
  const made = text.includes('Task #') ? text.match(/Task #(\d+) created/) : null;
  if (made) add(made.index, made[0]);
  return parts.length ? flat(parts.sort((a, b) => a.at - b.at).map((p) => p.words).join('\n')) : '';
}

/** A call's input, the fields a reader takes of it */
function inputOf(name, input) {
  const p = input || {};
  if (name === 'Agent') return { description: cut(String(p.description || ''), 120) };
  if (name === 'Bash') return { description: cut(String(p.description || p.command || ''), 120) };
  if (name === 'Workflow') return { name: flat(cut(String(workflowNameFromAck(p, '') || ''), ACK_MAX)) };   // what its answer's text does not name — a name found IN the script is a slice of it, however short (V8 keeps the whole script behind one of 13 characters)
  if (name === 'TodoWrite') return { todos: p.todos };
  const out = {};
  for (const k of name === 'TaskCreate' ? ['subject', 'activeForm'] : ['taskId', 'status', 'subject', 'activeForm']) if (p[k] !== undefined) out[k] = p[k];
  return out;
}

/** THE THIN TWIN, a few records at a time: `step(n)` takes the next n records → true once none is left, then `list` is the twin and
 *  `bytes` its estimated size in the heap. `partial` = the last record is the line the CLI has not finished (readJsonlTail reads it again
 *  at the next append): its facts are its own, so the newest usage, model and steps among the COMPLETE records stay beside it. */
function thinner(records, { partial = false } = {}) {
  const n = records.length, end = partial ? n - 1 : n;
  const newest = newestOf(records, end), keep = newest.at, list = new Array(n), uses = new Map(), names = new Map();
  let at = 0, bytes = 0;
  const S = (s) => { bytes += 16 + s.length; return s; };
  const O = (o, slots) => { bytes += 24 + 8 * slots; return o; };
  const W = (o) => { try { bytes += 2 * JSON.stringify(o).length; } catch { } return o; };   // kept whole: a few a conversation
  const N = (s) => { let v = names.get(s); if (v === undefined) { v = s; names.set(s, v); } return v; };   // one string a type, never one a record

  /** the blocks of an assistant message: its calls (their ids; what launches or lists keeps its name and those fields) and a fallback */
  function callsOf(content, i) {
    const out = [];
    for (const b of content) {
      if (!b || typeof b !== 'object') continue;
      if (b.type === 'fallback') { out.push(W(b)); continue; }
      if (b.type !== 'tool_use') continue;
      const lists = LISTERS.has(b.name), kept = LAUNCHERS.has(b.name) || (lists && (b.name !== 'TodoWrite' || (hasTodos(b) && (i === keep.todos || i >= end))));
      const t = { type: 'tool_use', id: typeof b.id === 'string' ? S(b.id) : b.id };
      if (kept) { t.name = N(b.name); t.input = inputOf(b.name, b.input); if (lists) W(t.input); else bytes += 40 + 16 + (t.input.description || t.input.name || '').length; }
      O(t, 6);
      if (t.id != null) uses.set(t.id, kept ? { name: b.name, out, k: out.length } : null);
      out.push(t);
    }
    return out.length ? O(out, out.length + 2) : NONE;
  }
  /** the blocks of a user message: the calls it answers; an answer keeps its text only where that text launches or makes something */
  function answersOf(content) {
    const out = [];
    for (const b of content) {
      if (!b || b.type !== 'tool_result') continue;
      const t = { type: 'tool_result', tool_use_id: typeof b.tool_use_id === 'string' ? S(b.tool_use_id) : b.tool_use_id };
      const use = uses.get(t.tool_use_id);
      if (use !== null) {   // null: a call of these very records whose tool starts and makes nothing; undefined: a call above them, its tool not known here
        const ack = ackOf(textOf(b.content));
        if (ack) t.content = S(ack);
        else if (use && LAUNCHERS.has(use.name)) { const u = use.out[use.k]; use.out[use.k] = { type: 'tool_use', id: u.id }; bytes -= 56 + (u.input.description || u.input.name || '').length; uses.set(t.tool_use_id, null); }   // answered, and nothing goes on: a call like any other
      }
      out.push(O(t, 5));
    }
    return out.length ? O(out, out.length + 2) : NONE;
  }
  function one(m, i) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
    const type = typeof m.type === 'string' ? N(m.type) : m.type;
    if (type === 'result' || type === 'control_request' || type === 'control_response' || type === 'control_cancel_request') return W(m);
    if (type === 'system' && (m.subtype === 'init' || m.subtype === 'commands_changed')) return W(m);
    const t = { type };
    if (m.uuid) t.uuid = typeof m.uuid === 'string' ? S(m.uuid) : m.uuid;
    if (m.timestamp != null) t.timestamp = typeof m.timestamp === 'string' ? S(m.timestamp) : m.timestamp;
    if (Array.isArray(m.mergedSendUuids)) t.mergedSendUuids = W(m.mergedSendUuids);
    for (const k of ['msgId', '_fromWebui', 'webui_copy']) if (m[k] !== undefined) t[k] = m[k];   // the hub's own marks (_drawHanded asks them)
    if (m.isMeta) t.isMeta = true;   // the CLI's own words, not a person's (the seam asks it)
    if (type === 'system') {
      if (m.subtype !== undefined) t.subtype = typeof m.subtype === 'string' ? N(m.subtype) : m.subtype;
      if (m.tool_use_id) { t.tool_use_id = m.tool_use_id; for (const k of ['task_id', 'task_type', 'description', 'last_tool_name']) if (m[k] !== undefined) t[k] = m[k]; W(t); }
    }
    if (type === 'queue-operation') { const c = notificationOf(m.content); if (c) t.content = S(c); }
    if (m.attachment && typeof m.attachment === 'object') {   // of whatever type: the reader of the handed messages does not ask it
      const a = {}, p = type === 'attachment' ? notificationOf(m.attachment.prompt) : '';
      if (typeof m.attachment.source_uuid === 'string') a.source_uuid = S(m.attachment.source_uuid);
      if (p) a.prompt = S(p);
      if (a.source_uuid || a.prompt) t.attachment = O(a, 4);
    }
    const g = m.message;
    if (g && typeof g === 'object') {
      const w = {};
      if (g.id) w.id = typeof g.id === 'string' ? S(g.id) : g.id;
      if (type === 'assistant') {
        if (i === keep.usage || i >= end) { if (g.usage) w.usage = W(g.usage); }
        if ((i === keep.usage || i === keep.model || i >= end) && g.model !== undefined) w.model = g.model;
        if (Array.isArray(g.content)) w.content = callsOf(g.content, i);
      } else if (type === 'user') {
        w.content = typeof g.content === 'string' ? S(notificationOf(g.content)) : Array.isArray(g.content) ? answersOf(g.content) : g.content == null ? g.content : NONE;
      }
      t.message = O(w, 6);
    }
    return O(t, 8);   // an object of its own even where only its type is left: the index's move over an append knows records by identity (extendPos)
  }
  return {
    step(count = Infinity) {
      if (!newest.look(16 * count)) return false;   // the look back for the newest comes first, in its own portions: sixteen looked at cost less than one made
      const to = Math.min(n, at + count);
      for (; at < to; at++) { list[at] = one(records[at], at); bytes += 8; }
      return at >= n;
    },
    list, get bytes() { return bytes; },
  };
}

/** the twin of these records, made in one go (the worker's appended lines: no loop of the hub's) → { list, bytes } */
function thin(records, opts) { const t = thinner(records, opts); t.step(); return { list: t.list, bytes: t.bytes }; }

module.exports = { thinner, thin, notificationOf, ackOf, APPEND_MAX };
