'use strict';
// CLAUDE'S REPLY LETTER BY LETTER (row B-f955, unit two, 主开发 r18932 / r18936, lane card-door-in-chat). SHARED: the chat wrapper
// (data/bin/chat-wrapper.js) and the hub (src/server/stdout/claude-stream-json.js). PURE, imports nothing.
//
// Claude Code says a text when its block is done. Started with one flag more (src/harnesses/claude-transport.js LETTERS_FLAG) it says every event of the vendor's stream as well, as
// `stream_event`: up to a hundred lines a second, of every kind (thinking, a tool's input). They END IN THE WRAPPER: the text of the
// conversation's own answer is joined for a tenth of a second (src/said-journal.js createPieces) and goes to the hub as a line of
// VibeSpace's own, which stands in no file and in no ring:
//
//   { type: '_letters', id, at, from, text }    the text block `at` of the message `id` has `text` behind its first `from` letters
//   { type: '_letters', id, at, end: true }     that block is over and no whole record of it came
//   { type: '_letters', id, at, is }            (row B-5418) a block that is no text begins: 'thinking' | 'step' (what it calls a tool with); is: '' = it is over. WHAT IT MAKES NOW is seen by this alone: between two records a long thought, a file it
//                                               writes out as a tool's input, and a request nobody has answered yet look the same
//
// The whole record comes as ever, and it is what stays. THE ORDER (measured on 2.1.358): it stands in FRONT of its block's stop, with the
// message's id and no place of the block, so only the order tells which it is; a Stop in the middle of a text gives the half text as a
// whole record; an attempt that is cut in a block has a stop and no record, then `system api_retry` or, where a block before it stands whole,
// a line of its own to the model («Your response above was cut off mid-stream …»), then the text once more under another id. A text that
// ended and has no record while its turn goes on was left out by the program: the page says so. A TEXT OF WHITE SPACE ALONE (line breaks
// between a thinking and a tool) has no record in the output either, though the program keeps it: nothing is said of one until a letter is there.
const LINE = '_letters', HEAD = `{"type":"${LINE}",`;   // JSON.stringify writes the type first: how the ring tells such a line without a parse

/** a block that is no text, by the vendor's name for it → 'thinking' | 'step' | '': a text, or one that nobody knows */
const MAKES = (type) => (/^(?:redacted_)?thinking$/.test(type || '') ? 'thinking' : /tool_use$/.test(type || '') ? 'step' : '');
const wordsOf = (msg) => { const c = msg && msg.message && msg.message.content; return Array.isArray(c) && c.some((b) => b && b.type === 'text'); };

/** THE WRAPPER's READER. `pieces` = the joining ({ add(key, text, make), now() }), whose lines go out by `tell(record)` */
function createReader({ pieces: { add, now }, tell }) {
  let id = null, open = null, makes = null;   // the message that is being written · its text block, while it is open: { id, at, text, said, begun, whole } · its block that is no text, while that is open: { id, at, is }
  const grow = (text) => { const b = open; b.text += text; if (!b.begun) { if (!/\S/.test(b.text)) return; b.begun = true; text = b.text; } add(`${b.id}\n${b.at}`, text, (t) => { const from = b.said; b.said += t.length; return { type: LINE, id: b.id, at: b.at, from, text: t }; }); };
  const over = () => { if (!open) return; now(); const b = open; open = null; if (!b.whole && b.begun) tell({ type: LINE, id: b.id, at: b.at, end: true }); };
  const made = () => { if (!makes) return; const m = makes; makes = null; tell({ type: LINE, id: m.id, at: m.at, is: '' }); };
  const letters = (t) => typeof t === 'string' && t.length > 0;
  return {
    /** one `stream_event` of the program; a helper's are none of the conversation's */
    event(msg) {
      const e = msg && msg.event;
      if (!e || msg.parent_tool_use_id) return;
      if (e.type === 'message_start') { over(); made(); id = (e.message && typeof e.message.id === 'string' && e.message.id) || null; }
      else if (e.type === 'content_block_start') { over(); made(); const b = e.content_block, is = b ? MAKES(b.type) : ''; if (id && is) { makes = { id, at: Number(e.index) || 0, is }; tell({ type: LINE, ...makes }); } if (id && b && b.type === 'text') { open = { id, at: Number(e.index) || 0, text: '', said: 0, begun: false, whole: false }; if (letters(b.text)) grow(b.text); } }
      else if (e.type === 'content_block_delta') { if (open && (Number(e.index) || 0) === open.at && e.delta && e.delta.type === 'text_delta' && letters(e.delta.text)) grow(e.delta.text); }
      else if (e.type === 'content_block_stop' || e.type === 'message_stop') { over(); made(); }
    },
    /** any other line of the program: what is held goes in front of it, and the record of the block that is open is told by its message's id */
    record(msg) { if (!open) return; now(); if (msg && msg.type === 'assistant' && !msg.parent_tool_use_id && msg.message && msg.message.id === open.id && wordsOf(msg)) open.whole = true; },
    /** the program ended, or is ended: nothing is said of the block any more, for nobody can tell whether it would have been kept */
    ended() { now(); open = id = null; made(); },
    /** the block that is being written, whole so far: for a hub that begins to listen in its middle → a line, or null */
    soFar() { now(); return open && open.begun && !open.whole ? { type: LINE, id: open.id, at: open.at, from: 0, text: open.text } : null; },
    /** …and the block that is no text, for the same hub → a line, or null */
    makes: () => (makes ? { type: LINE, ...makes } : null),
    /** the message whose stream was begun last */
    of: () => id,
  };
}

/** THE RING NEVER HOLDS SUCH A LINE: → a cut that is fed the raw output as it comes and gives back what the ring keeps. The end of a chunk that may yet become one is held till the next tells */
function createCut() {
  let begun = '', how = null;   // the begin of a line that says nothing yet · of the line that goes on: kept or not
  return (chunk) => {
    const s = begun + chunk; let out = ''; begun = '';
    for (let at = 0; at < s.length;) {
      const nl = s.indexOf('\n', at), end = nl < 0 ? s.length : nl + 1;
      if (how === null) {
        const head = s.slice(at, at + HEAD.length);
        if (nl < 0 && head.length < HEAD.length && HEAD.startsWith(head)) { begun = head; break; }
        how = head === HEAD ? 'cut' : 'keep';
      }
      if (how === 'keep') out += s.slice(at, end);
      if (nl >= 0) how = null;
      at = end;
    }
    return out;
  };
}

module.exports = { LINE, HEAD, createReader, createCut };
