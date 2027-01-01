'use strict';
/**
 * A REQUEST FOR A PERMISSION AS EACH PROGRAM WRITES IT INTO ITS STREAM, AND WHAT ITS «NO» CAN CARRY (row B-5418) — PURE, one declared row per program.
 * Read by src/server/team-approvals.js alone, for a conversation whose history nobody has read since a start of VibeSpace. THE HUB'S ALONE, as ./predict-adapters.js is: nothing on a device requires it, and no descriptor does.
 *   find(rid)                  what to look for in that text
 *   of(record, { rid, call })  one record of it → { ask: the records that its own reader (src/normalizers.js) makes the card out of } | { over: true }: answered, or taken back | null: it is about another one
 *   whyWithNo                  a No of its protocol takes words along, and its agent reads them; where there is no place for them they go as a message
 * A program without a row: its requests are never looked up, and lie with the person.
 */
const ASKS = Object.freeze({
  claude: Object.freeze({
    whyWithNo: true, find: (rid) => JSON.stringify(rid),
    of(r, { rid }) {
      if (r.type === 'control_request' && r.request_id === rid && r.request && r.request.subtype === 'can_use_tool') return { ask: [{ type: 'assistant', uuid: `u-${rid}`, message: { id: `m-${rid}`, role: 'assistant', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: r.request.tool_use_id, name: r.request.tool_name, input: r.request.input || {} }] } }, { ...r, request: { ...r.request, agent_id: undefined } }] };
      return (r.type === 'control_response' && r.response && r.response.request_id === rid) || (r.type === 'control_cancel_request' && r.request_id === rid) ? { over: true } : null;
    },
  }),
  codex: Object.freeze({
    whyWithNo: false, find: () => '"server_request',
    of(r, { rid, call }) {
      const p = r.payload || {}, kind = r.type === 'event_msg' ? p.type : r.type; if (String(p.id) !== rid) return null;
      if (kind === 'server_request' && p.params && (p.params.itemId || null) === call) return { ask: [r] }; return kind === 'server_request_resolved' ? { over: true } : null;
    },
  }),
});
const rowOf = (program) => (Object.hasOwn(ASKS, String(program)) ? ASKS[program] : null);
/** what the newest records of `text` say of that request → { ask, over } | null: nothing of it there */
function askIn(program, text, which) {
  const row = rowOf(program); if (!row) return null; const all = String(text || ''), word = row.find(which.rid); let ask = null, over = false;
  for (let i = all.indexOf(word); i >= 0; i = all.indexOf(word, i + 1)) {
    const from = all.lastIndexOf('\n', i) + 1, to = all.indexOf('\n', i); let r = null; try { r = JSON.parse(all.slice(from, to < 0 ? undefined : to)); } catch { r = null; }
    const v = r && typeof r === 'object' ? row.of(r, which) : null; if (v && v.ask) { ask = v.ask; over = false; } else if (v && v.over && ask) over = true; if (to < 0) break; i = to;
  }
  return ask ? { ask, over } : null;
}
module.exports = { askIn, whyWithNo: (program) => !!(rowOf(program) || {}).whyWithNo, PROGRAMS: Object.freeze(Object.keys(ASKS)) };
