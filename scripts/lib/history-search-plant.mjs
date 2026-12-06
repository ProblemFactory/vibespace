// THE PLANTED LONG CONVERSATION OF E5's SEARCH (E5 unit 1, commit 3; lane bl-chat-c, 主开发 r9267; r7403 — every real-run suite has a
// fast twin of its setup). ONE maker, two readers: scripts/test-history-search-chrome.mjs plants it under its own hub's scratch HOME and
// searches it in a real page; scripts/test-history-search.mjs ⑯ writes the same file in its own scratch folder and judges its shape without a
// browser (past the 34 MiB gate, each word's cards by the real search op, the 4 MiB before the deep hit). Made up, every word of it; the ids
// keep their minted shapes (a uuid's body, `msg_` / `toolu_` and hex, counted — never random). NOT a test-*.mjs on purpose (like check.mjs).
// THE FILE — a claude transcript, records of the shapes the claude normalizer reads, a second between records:
//   THE OLD PART (never resident): the first person's turn; (2) the Chinese phrase's OLDEST card; (4) a Bash call whose RESULT holds a
//     quote and a backslash (the call's card holds its result's words, as the page draws them — a person types them so; the file's line
//     holds them JSON-escaped: the release's raw pre-filter missed them). Not a never-answered call: the op looks for an answer forward
//     only PAIR_BYTES (8 MiB) and SAYS the rest not searched — honest, and not this plant's case; 140
//     short exchanges, the first 60 answers each holding (6) the MANY word (主开发 r9484: more than one page's 50 hits, so the page asks a
//     second page — the heavy suite holds that ask to picture «… — searching older…»); ten Read results of 512 KiB (5 MiB); then (3) the English word's OLDEST card, THE DEEP HIT — the 300 lines before it
//     hold more than 4 MiB (E4's jump read keeps a 4 MiB page from its start, 300 lines above the hit: the hard landing); the word's
//     second card, a person's turn, and the phrase's second, still old (two assistant text records with nothing between are ONE card: the
//     window's stream rule, src/message-manager.js — a shape the CLI never writes, r8040);
//   THE BULK: 66 Read results of 512 KiB (33 MiB) — the resident (the hub's last 32 MiB, src/adapters/codex.js JSONL_TAIL_BYTES) begins
//     inside it, so everything above it is the old part by more than a MiB;
//   THE TAIL (resident): 30 short exchanges, the word's two NEWEST cards (a person's question; the answer, which holds the phrase too), 10
//     short exchanges — the 82 cards a view opens on are short (the attach's text window never reaches a 512 KiB card).
// (5) an UNJUDGED line is NOT planted: no product knob sets the line bound or a fold's deadline for a hub run (src/transcript-folds.js
// `_setForTest` and src/adapters/codex.js `_setLineBoundForTest` are in-process seams), and a real line past the 64 MiB bound would make the
// file past 100 MiB — the map's «not known» is judged in the fast tier (scripts/test-history-search.mjs ⑮).
import fs from 'node:fs';
import path from 'node:path';

/** the words searched: (1) English, (2) Chinese, (4) a quote and a backslash as a call's result holds them (as typed), (6) a word of MANY
 *  cards (PLANT_MANY of them, all in the old part: past one page's 50 hits) */
export const PLANT_WORDS = Object.freeze({ en: 'tidepool', zh: '潮汐池的灯', tool: '"ebb\\flow"', many: 'driftwood' });
export const PLANT_MANY = 60;
export const PLANT_FILL_BYTES = 512 * 1024;
const FILL = (() => { const l = 'a long log line of the planted conversation, nothing to find in it 0123456789\n'; return l.repeat(Math.ceil(PLANT_FILL_BYTES / l.length)).slice(0, PLANT_FILL_BYTES); })();

/** the records and, beside them, where each word's cards are: { recs, hits: { en, zh, tool, many } (each [{ at, key }], oldest first: `at` the
 *  record's line, `key` its card's record key), deep: the deep hit } */
export function historySearchRecords({ sessionId, t0 = Date.UTC(2026, 10, 20, 9) } = {}) {
  const recs = [];
  let n = 0, prev = null;
  const U = (k) => `e5c30000-0000-4000-8000-${(0x300000 + k).toString(16).padStart(12, '0')}`;
  const M = (k) => `msg_e5c3${k.toString(16).padStart(8, '0')}`;
  const T = (k) => `toolu_e5c3${k.toString(16).padStart(8, '0')}`;
  const put = (o) => { recs.push(o); prev = o.uuid; return recs.length - 1; };
  const base = () => { n++; return { parentUuid: prev, isSidechain: false, uuid: U(n), timestamp: new Date(t0 + n * 1000).toISOString(), sessionId }; };
  const asst = (b, content) => ({ ...b, type: 'assistant', message: { id: M(n), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content } });
  const person = (text) => { const b = base(); return { at: put({ ...b, type: 'user', promptSource: 'sdk', message: { role: 'user', content: text } }), key: 'u:' + b.uuid }; };
  const said = (text) => { const b = base(), key = 'm:' + M(n); return { at: put(asst(b, [{ type: 'text', text }])), key }; };
  const call = (name, input) => { const b = base(), id = T(n); return { at: put(asst(b, [{ type: 'tool_use', id, name, input }])), key: 't:' + id, id }; };
  const result = (id, content) => put({ ...base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content }] } });
  const read = (file) => { const c = call('Read', { file_path: file }); result(c.id, FILL); };
  const W = PLANT_WORDS, hits = { en: [], zh: [], tool: [], many: [] };
  // THE OLD PART
  person('Begin the planted notes on the shore log, please.');
  hits.zh.push(said(`The first lamp: ${W.zh} is lit at dusk.`));
  { const g = call('Bash', { command: 'grep -rn ebb logs' }); hits.tool.push(g); result(g.id, 'logs/tide.txt:3: the "ebb\\flow" marker'); }   // its card holds its result's words
  person('Never mind that search; keep the notes going.');
  for (let i = 0; i < 140; i++) { person(`note ${i}: the shore at hour ${i % 24}`); if (i < PLANT_MANY) hits.many.push(said(`Noted ${i}: ${W.many} on the sand.`)); else said(`Noted ${i}.`); }
  for (let i = 0; i < 10; i++) read(`/srv/stand-in/shore-${i}.log`);
  const deep = said(`The first ${W.en} sits here, deep in the old part.`);
  hits.en.push(deep);
  person('And later?');
  hits.en.push(said(`A second ${W.en}, later on.`));
  person('And the lamp?');
  hits.zh.push(said(`Again: ${W.zh} at the second dusk.`));
  // THE BULK
  for (let i = 0; i < 66; i++) read(`/srv/stand-in/bulk-${i}.log`);
  // THE TAIL
  for (let i = 0; i < 30; i++) { person(`late note ${i}`); said(`Late ${i}.`); }
  hits.en.push(person(`Where is the newest ${W.en}?`));
  const newest = said(`The newest ${W.en} is by the pier, under ${W.zh}.`);
  hits.en.push(newest);
  hits.zh.push(newest);
  for (let i = 0; i < 10; i++) { person(`closing note ${i}`); said(`Closed ${i}.`); }
  return { recs, hits, deep };
}

/** writes the planted conversation to `fp` (its folder made) → { fp, size, totalLines, words, hits, deep, offsets (each line's first byte) } */
export function plantHistorySearch(fp, opts = {}) {
  const { recs, hits, deep } = historySearchRecords(opts);
  const lines = recs.map((r) => JSON.stringify(r));
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, lines.join('\n') + '\n');
  const offsets = [];
  let at = 0;
  for (const l of lines) { offsets.push(at); at += Buffer.byteLength(l) + 1; }
  return { fp, size: at, totalLines: lines.length, words: PLANT_WORDS, hits, deep, offsets };
}
