#!/usr/bin/env node
// test-range-identity.mjs — E4 «RANGE CARDS» (lane lg-rewind; 主开发 r8146 / r8154 — the ten lines' second form §3 / §5 / §9): THE
// IDENTITY SUITE. A range of a conversation's disk records must draw the cards the WHOLE conversion of the same records draws there,
// card for card, on what a person sees (§3: its id — the page's drop never takes a real card —, what it draws, its turnIndex, a tool
// card's status and result, a task card's status, summary and end, the rewound mark, a notice's kind; the cards' order). Its STAND-IN
// CONVERSATIONS are made up and written at run time in this run's scratch home, each carrying classes stage 1 answers for:
//   A «runs and results»  a message's run longer than a range (split across ranges: E1's exit), a message id that recurs far below its
//                         first run, a far result (the call in one range, its result many lines below)
//   B «turns»             the 12-card look (the person's word queued again mid-turn: drawn once), a peer's message id delivered twice
//                         (drawn once), an auto-resume continue
//   C «the control»       plain turns, every result beside its call
// THE READER UNDER TEST is, until stage 1's range op lands, E1's slab — src/transcript-service.js gapSlabAt's local road, replicated
// here line for line and pinned by its lines (§5): every class is RED there (this suite's red control), and a range from line 0 with
// nothing far equals the whole (its green control). Stage 1 adds the range op to READERS: it must then be equal on every range of
// every stand-in at three byte bounds, and on every witness.
// A whole card's LINE (the record that minted it) is read by watching the manager mint: its per-record feed and its id mint are
// wrapped on the INSTANCE (never the module); a tool card's id names its call, whose line is the record carrying it. A card minted
// outside any record (a hub-only card: an `s<seq>` id) has no line and is never compared by id (§3's «not held»).
import './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = scratch('range-identity');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the tree's modules load
let pass = 0, fail = 0;
const skipped = [];   // 主开发 r10683 R3: a leg not formed is COUNTED and named in the closing line, never a silent green
const ok = (c, n, extra) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok(cond, name): the condition of «${n}» is a ${typeof c}, not a boolean`);
  if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 2000)); }
};
const J = (x) => JSON.stringify(x);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const SEAM = require(path.join(REPO, 'src/history-seam.js'));
const PASS = require(path.join(REPO, 'src/history-pass.js'));
const { isSubagentMessage } = require(path.join(REPO, 'src/session-store.js'));

// ── the stand-ins' records (made-up ids keep the minted shapes: a uuid's body hex, never a placeholder's run of zeros) ──
const PREFIX = 'e4e40000-0000-4000-8000-0000000b0001';   // the hub session id both conversions mint with (the route's own prefix)
const SID = 'e4e40000-0000-4000-8000-0000000a0001';      // the conversation (its threadId)
const T0 = Date.UTC(2026, 11, 1, 9);
const iso = (k) => new Date(T0 + k * 1000).toISOString();
const U = (n) => `e4e40000-0000-4000-8000-${(0x100000 + n).toString(16).padStart(12, '0')}`;
const CONT = 'You can continue now. Continue the task you were working on when the usage limit was reached; do not repeat work that is already complete.';
const text = (t) => ({ type: 'text', text: t });
const think = (t) => ({ type: 'thinking', thinking: t, signature: 'c2lnbmF0dXJl' });
const call = (id, cmd) => ({ type: 'tool_use', id, name: 'Bash', input: { command: cmd } });
function maker() {
  const recs = [], mark = {};
  let n = 0, prev = null;
  const put = (o, name) => { if (name) mark[name] = recs.length; recs.push(o); prev = o.uuid; return recs.length - 1; };
  const base = () => ({ parentUuid: prev, isSidechain: false, uuid: U(++n), timestamp: iso(n), sessionId: SID });
  return {
    recs, mark,
    person: (t, name) => put({ ...base(), type: 'user', promptSource: 'sdk', message: { role: 'user', content: t } }, name),
    said: (mid, block, name) => put({ ...base(), type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [block] } }, name),
    result: (toolId, t, name) => put({ ...base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: toolId, type: 'tool_result', content: t }] } }, name),
    queued: (prompt, origin, name) => put({ ...base(), type: 'attachment', attachment: { type: 'queued_command', prompt, ...(origin ? { origin } : {}) } }, name),
    raw: (o, name) => { if (name) mark[name] = recs.length; recs.push(o); return recs.length - 1; },   // a record as given: no uuid, no message id
  };
}
function convA() {
  const c = maker();
  c.person('first ask: list the files', 'p1');
  c.said('msg_e4a0000001', think('looking at the folder'), 'r1'); c.said('msg_e4a0000001', text('I will list them.')); c.said('msg_e4a0000001', call('toolu_e4a0000001', 'ls -la'));
  c.result('toolu_e4a0000001', 'a.txt b.txt');
  c.said('msg_e4a0000002', text('Two files.'));
  c.raw({ type: 'system', subtype: 'informational', level: 'info', content: 'a notice with neither a uuid nor a message id', timestamp: iso(5000) }, 'keyless');   // its card's id: the hash of its own bytes
  c.person('second ask: count the lines', 'p2');
  c.said('msg_e4a0000003', text('Counting.')); c.said('msg_e4a0000003', call('toolu_e4a00000fa', 'wc -l *'), 'farCall');
  for (let i = 0; i < 6; i++) { c.person(`a side question ${i}`); c.said(`msg_e4a00001${i}0`, text(`a side answer ${i} ${'·'.repeat(40)}`)); }
  c.result('toolu_e4a00000fa', '12 a.txt\n30 b.txt', 'farResult');
  c.said('msg_e4a0000004', text('Twelve and thirty.'));
  c.person('third ask: a long one', 'p3');
  c.said('msg_e4a0000005', text('step 0 of a long answer'), 'longRun');
  for (let i = 1; i < 40; i++) c.said('msg_e4a0000005', i % 4 === 0 ? call(`toolu_e4a00002${String(i).padStart(2, '0')}`, `echo ${i}`) : text(`step ${i} of a long answer ${'-'.repeat(60)}`), i === 20 ? 'longMid' : undefined);
  c.mark.longEnd = c.recs.length;
  for (let i = 4; i < 40; i += 4) c.result(`toolu_e4a00002${String(i).padStart(2, '0')}`, `${i}`);
  c.person('fourth ask', 'p4');
  c.said('msg_e4a0000001', text('a record of the first message written again'), 'recur'); c.said('msg_e4a0000001', text('and its second block again'));
  c.said('msg_e4a0000006', text('Done.'), 'end');
  return c;
}
function convB() {
  const c = maker();
  c.person('continue', 'p1');
  c.said('msg_e4b0000001', text('Going on.'), 'r1'); c.said('msg_e4b0000001', call('toolu_e4b0000001', 'make'));
  c.result('toolu_e4b0000001', 'built');
  c.queued([text('continue')], null, 'dedup');   // the person typed the same word again mid-turn: the whole draws it once (the 12-card look)
  c.said('msg_e4b0000002', text('Still going.'));
  const PEER = { kind: 'peer', msg_id: 'pm-e4b0000001', name: 'lane-x' };
  c.queued('a note from a peer', PEER, 'peer1');
  c.said('msg_e4b0000003', text('Noted.'));
  for (let i = 0; i < 8; i++) { c.person(`filler ask ${i}`); c.said(`msg_e4b00001${i}0`, text(`filler answer ${i}`)); }   // 16 cards: past the 12-card look
  c.queued('a note from a peer', PEER, 'peer2');   // delivered twice: its message id says it was drawn
  c.said('msg_e4b0000004', text('Already seen.'));
  c.person(CONT, 'cont');
  c.said('msg_e4b0000005', text('Continuing after the limit.'));
  c.person('last ask', 'p9'); c.said('msg_e4b0000006', text('Last answer.'), 'end');
  return c;
}
function convC() {
  const c = maker();
  for (let i = 0; i < 8; i++) {
    c.person(`plain ask ${i}`, `p${i}`);
    c.said(`msg_e4c00000${i}0`, text(`plain answer ${i}`)); c.said(`msg_e4c00000${i}0`, call(`toolu_e4c00000${i}0`, `echo ${i}`));
    c.result(`toolu_e4c00000${i}0`, `${i}`);
    c.said(`msg_e4c00000${i}1`, text(`done ${i}`));
  }
  return c;
}
function convD() {   // D «a rewind reaching back»: more cards than any window; the cut's target 37 turns back; one tool id used twice, 24 turns apart
  const c = maker();
  const turn = (i, tag) => {
    c.person(`${tag} ask ${i}`, `${tag}${i}`);
    c.said(`msg_e4d${tag === 'deep' ? '0' : '1'}0000${String(i).padStart(2, '0')}0`, text(`${tag} answer ${i} ${'.'.repeat(30)}`), tag === 'deep' && i === 2 ? 'leaf' : undefined);
    if (tag === 'deep' && i % 3 === 0) {
      const tid = i === 0 || i === 24 ? 'toolu_e4d000000dup' : `toolu_e4d0000000${String(i).padStart(2, '0')}`;
      c.said(`msg_e4d00000${String(i).padStart(2, '0')}0`, call(tid, `echo ${i}`), i === 24 ? 'dup' : undefined); c.result(tid, `${i}`);
    }
  };
  for (let i = 0; i < 40; i++) turn(i, 'deep');
  c.raw({ type: 'last-prompt', lastPrompt: 'deep ask 3', explicit: true, sessionId: SID, leafUuid: c.recs[c.mark.leaf].uuid, rewound: true, cutUuid: c.recs[c.mark.deep3].uuid }, 'cut');
  for (let i = 0; i < 5; i++) turn(i, 'after');
  return c;
}
function convE() {   // E «the inputs»: an empty hook's card (drawn only with chat.hideEmptyHooks off) and the auto-resume continue (VibeSpace's own send, by its row)
  const c = maker();
  c.person('first ask: list the files', 'p1');
  c.said('msg_e4e0000001', call('toolu_e4e0000001', 'ls'));
  const at = Date.parse(c.recs[c.recs.length - 1].timestamp) + 300;
  c.raw({ type: 'attachment', parentUuid: c.recs[c.recs.length - 1].uuid, isSidechain: false, uuid: U(5001), timestamp: new Date(at).toISOString(), sessionId: SID, attachment: { type: 'hook_success', hookName: 'PostToolUse:Bash', hookEvent: 'PostToolUse', content: '', stdout: '', stderr: '', exitCode: 0 } }, 'hook');
  c.result('toolu_e4e0000001', 'a.txt');
  c.said('msg_e4e0000002', text('One file.'));
  for (let i = 0; i < 4; i++) { c.person(`a side ask ${i}`); c.said(`msg_e4e00001${i}0`, text(`a side answer ${i} ${'~'.repeat(30)}`)); }
  c.person(CONT, 'cont');
  c.said('msg_e4e0000003', text('Continuing after the limit.'));
  c.person('last ask', 'p9'); c.said('msg_e4e0000004', text('Last answer.'), 'end');
  return c;
}
// ── STAGE 2a's stand-ins (主开发 r9280; the stage-2 ten lines' point 9) ──
function convCut(kind) {   // each cut kind just past a range's end: 24 turns (every third with a call), the kind's record(s), three turns
  const c = maker(), tag = { cut: '1', leafnull: '2', twin: '3', tomb: '4', heal: '5', healresult: '7' }[kind], h2 = (i) => i.toString(16).padStart(2, '0');
  for (let i = 0; i < 24; i++) {
    c.person(`${kind} ask ${i}`, `p${i}`);
    if ((kind === 'twin' || kind === 'healresult') && i === 23) { const tid = `toolu_e4f${tag}00000${h2(i)}`; c.said(`msg_e4f${tag}0000${h2(i)}1`, call(tid, `echo ${i}`), `r${i}`); c.result(tid, `${i}`, 'tip'); continue; }   // the twin's last turn: one call, answered — no card streams at its row (a streaming one keeps the range feeding past its end, to the row's flush)
    c.said(`msg_e4f${tag}0000${h2(i)}0`, text(`${kind} answer ${i} ${'.'.repeat(30)}`), `r${i}`);
    if (i % 3 === 0) { const tid = `toolu_e4f${tag}00000${h2(i)}`; c.said(`msg_e4f${tag}0000${h2(i)}1`, call(tid, `echo ${i}`)); c.result(tid, `${i}`); }
  }
  const u = (name) => c.recs[c.mark[name]].uuid;
  const row = (o, name) => c.raw({ type: 'last-prompt', lastPrompt: `${kind} ask 5`, explicit: true, sessionId: SID, ...o }, name);
  if (kind === 'cut') row({ leafUuid: u('r4'), rewound: true, cutUuid: u('p5') }, 'cut');   // the rewind's row: back to ask 5
  else if (kind === 'leafnull') row({ leafUuid: null, rewound: true }, 'cut');                // nothing kept: every card goes
  else if (kind === 'twin') row({ leafUuid: u('p23'), rewound: true }, 'cut');                 // the leaf road with no turn after it: its card goes, no notice
  else if (kind === 'tomb') c.raw({ type: 'tombstone', message: { type: 'assistant', uuid: u('r20'), message: { id: `msg_e4f${tag}0000${h2(20)}0` } }, uuid: U(7001), timestamp: iso(7001), sessionId: SID }, 'cut');
  else { row({ leafUuid: u('r4'), rewound: true, cutUuid: u('p5') }, 'cut'); row({ leafUuid: u(kind === 'heal' ? 'r9' : 'tip') }, 'heal'); }   // the CLI healed: no cut (healresult: the uncut tip is the last call's result, a record without a card)
  for (let i = 0; i < 3; i++) { c.person(`${kind} after ${i}`); c.said(`msg_e4f${tag}0001${h2(i)}0`, text(`${kind} after answer ${i}`)); }
  return c;
}
function convF() {   // F «a task closed thirty ranges later»: a background command launched, thirty turns, its notification (a queue-operation record), three turns
  const c = maker();
  c.person('start the long build in the background', 'p0');
  c.said('msg_e4f6000000a0', text('Starting it.'));
  c.said('msg_e4f6000000a0', { type: 'tool_use', id: 'toolu_e4f60000000b1', name: 'Bash', input: { command: 'make all', description: 'build all', run_in_background: true } }, 'launch');
  c.result('toolu_e4f60000000b1', 'Command running in background with ID: bf4e0000a1', 'ack');
  c.said('msg_e4f6000000a1', text('It runs; I will tell you when it ends.'));
  for (let i = 0; i < 30; i++) { c.person(`meanwhile ask ${i}`, `m${i}`); c.said(`msg_e4f60001${i.toString(16).padStart(2, '0')}0`, text(`meanwhile answer ${i} ${'~'.repeat(40)}`)); }
  c.raw({ type: 'queue-operation', operation: 'enqueue', timestamp: iso(8001), sessionId: SID, content: '<task-notification>\n<task-id>bf4e0000a1</task-id>\n<tool-use-id>toolu_e4f60000000b1</tool-use-id>\n<status>completed</status>\n<summary>Background command "build all" completed (exit code 0)</summary>\n</task-notification>' }, 'close');
  for (let i = 0; i < 3; i++) { c.person(`after ask ${i}`); c.said(`msg_e4f60002${i}0`, text(`after answer ${i}`)); }
  return c;
}
function written(name, c) {
  const fp = path.join(HOME, `${name}.jsonl`);
  fs.writeFileSync(fp, c.recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const L = fs.readFileSync(fp, 'utf8').split('\n'); if (L[L.length - 1] === '') L.pop();
  return { name, fp, L, mark: c.mark };
}

// ── THE WHOLE: one manager over every record (the hub's own conversion), each card's minting line watched ──
const HUB_ONLY = /:s\d+(?:\.\d+)?$/;
function wholeOf(L) {
  const recs = L.map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r));
  const lineOf = new Map(recs.map((r, k) => [r, k]));
  const mm = createMessageManager('claude', PREFIX, { threadId: SID });
  const born = new Map(); let cur = -1;
  const feed = mm._processMessage, mint = mm._nextId;
  mm._processMessage = function (msg, emit) { const was = cur; if (lineOf.has(msg)) cur = lineOf.get(msg); try { return feed.call(this, msg, emit); } finally { cur = was; } };
  mm._nextId = function () { const id = mint.call(this); if (!born.has(id)) born.set(id, cur); return id; };
  mm.convertHistory(recs);
  recs.forEach((r, k) => { const c = r && r.message && Array.isArray(r.message.content) ? r.message.content : []; for (const b of c) if (b && b.type === 'tool_use' && typeof b.id === 'string') { const id = `${PREFIX}:t:${b.id}`; if (!born.has(id)) born.set(id, k); } });
  return { cards: mm.messages.slice(), born };
}
const wholeIn = (W, from, to) => W.cards.filter((m) => { const k = W.born.get(m.id); return Number.isInteger(k) && k >= from && k < to && !HUB_ONLY.test(m.id); });
const bornAt = (W, k) => W.cards.filter((m) => W.born.get(m.id) === k);

// ── TODAY's READER: E1's slab (src/transcript-service.js gapSlabAt, the local road — its lines pinned in §5) ──
/** …and its question of a page that holds one message alone: did that one begin above it (the nearest record above that is a part of a message says so) */
function beganAbove(L, line, key) {
  for (let k = line - 1; k >= 0; k--) { let rec = null; try { rec = JSON.parse(L[k]); } catch { } const at = rec && !isSubagentMessage(rec) ? SEAM.runKeyOf(rec) : null; if (at) return at === key; }
  return false;
}
function e1Slab(L, fromLine, toLine) {
  let records = [];
  for (let k = fromLine; k < toLine; k++) { const t = L[k].trim(); if (!t) continue; try { const rec = JSON.parse(t); rec.__line = k; records.push(rec); } catch { } }   // the reader's own records: each carries its line
  records = records.filter((rec) => !isSubagentMessage(rec));
  let from = fromLine, runCut = null;
  const lineOf = (rec, dflt) => (rec && Number.isFinite(rec.__line) ? rec.__line : dflt);
  if (fromLine > 0 && records.length) {
    const lead = SEAM.leadingRun(records);
    if (lead.whole && !beganAbove(L, fromLine, lead.key)) Object.assign(lead, { n: 0, whole: false });
    if (lead.whole) runCut = { key: lead.key, line: fromLine };
    else if (lead.n) { records = records.slice(lead.n); from = lineOf(records[0], fromLine); }
  }
  const mm = createMessageManager('claude', PREFIX, { threadId: SID });
  mm.convertHistory(records);
  let messages = mm.tail(mm.total);
  if (runCut) messages = messages.map((m) => { const id = SEAM.exitId(m.id, PREFIX, runCut.key, runCut.line); return id === m.id ? m : { ...m, id }; });
  return { messages: messages.filter((m) => !HUB_ONLY.test(m.id)), from, to: toLine, runCut };
}
// STAGE 1: THE RANGE OP (src/history-pass.js) — one pass a stand-in at a given checkpoint spacing, then rangeAt; equal everywhere
const entriesOf = (L) => { let at = 0; return L.map((l, k) => { const start = at; at += Buffer.byteLength(l) + 1; let rec = null; try { rec = JSON.parse(l); } catch { } return rec ? { line: k, start, rec } : null; }); };
const passes = new Map();
const passOf = (L, every, win) => { const key = `${every}:${win}:${L.length}:${L[0] && L[0].length}`; if (!passes.has(key)) { const E = entriesOf(L); passes.set(key, { E, pass: PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every, ...(win ? { window: win } : {}) }).feed(E.filter(Boolean)).finish() }); } return passes.get(key); };   // .finish(): the file's real end, the whole's one end
const rangeReader = (every, win) => (L, a, b) => { const { E, pass } = passOf(L, every, win); const r = PASS.rangeAt(pass, (k) => E[k] || null, a, b); return { messages: r.messages.filter((m) => !HUB_ONLY.test(m.id)), from: r.from, to: r.to, runCut: null }; };
const READERS = [{ name: 'E1\'s slab (today)', read: e1Slab, equal: false },
  { name: 'the range op (a checkpoint every 512 B)', read: rangeReader(512), equal: true }, { name: 'the range op (a checkpoint every 3 KiB)', read: rangeReader(3 * 1024), equal: true },
  { name: 'the range op (a checkpoint every 512 B, a window of 16 cards — the converter\'s 12-card look kept — the rest the ledger\'s rows)', read: rangeReader(512, 16), equal: true }];

// ── THE COMPARISON on what a person sees (§3) ──
const FIELDS = ['role', 'status', 'turnIndex', 'rewound', 'noticeKind', 'originKind', 'peerFrom', 'content', 'taskInfo'];
const taskView = (t) => (t && typeof t === 'object' ? { status: t.status ?? null, summary: t.summary ?? null, end: t.endTime ?? t.endedAt ?? null } : t);
const view = (m) => { const o = {}; for (const f of FIELDS) { const v = m[f]; if (v !== undefined && v !== null) o[f] = f === 'taskInfo' ? taskView(v) : v; } return o; };
function compare(wholeCards, rangeCards) {
  const W = new Map(wholeCards.map((m) => [m.id, m])), R = new Map(rangeCards.map((m) => [m.id, m]));
  const diffs = [];
  for (const [id, m] of W) {
    if (!R.has(id)) { diffs.push({ kind: 'missing', id }); continue; }
    const a = view(m), b = view(R.get(id));
    for (const f of FIELDS) if (J(a[f]) !== J(b[f])) diffs.push({ kind: 'field', id, field: f, whole: a[f] ?? null, range: b[f] ?? null });
  }
  for (const id of R.keys()) if (!W.has(id)) diffs.push({ kind: 'extra', id });
  const wo = wholeCards.map((m) => m.id).filter((id) => R.has(id)), ro = rangeCards.map((m) => m.id).filter((id) => W.has(id));
  if (J(wo) !== J(ro)) diffs.push({ kind: 'order', whole: wo, range: ro });
  return diffs;
}
const kindsOf = (diffs) => { const o = {}; for (const d of diffs) { const k = d.kind === 'field' ? `field:${d.field}` : d.kind; o[k] = (o[k] || 0) + 1; } return o; };

const A = written('a-runs-and-results', convA()), B = written('b-turns', convB()), C = written('c-control', convC()), D = written('d-rewind-reaching-back', convD());
for (const S of [A, B, C, D]) S.W = wholeOf(S.L);

console.log('§1 the stand-ins, written at run time — each class formed in the WHOLE conversion');
{
  const far = A.W.cards.find((m) => m.id === `${PREFIX}:t:toolu_e4a00000fa`);
  ok(!!far && far.status !== 'pending' && A.mark.farResult - A.mark.farCall >= 12,
    `A: the far call's card is answered in the whole (${far && far.status}) — its result ${A.mark.farResult - A.mark.farCall} lines below its call`, far && view(far));
  const longBytes = A.L.slice(A.mark.longRun, A.mark.longEnd).reduce((s, l) => s + Buffer.byteLength(l) + 1, 0);
  ok(A.mark.longEnd - A.mark.longRun === 40 && longBytes > Math.ceil(fs.statSync(A.fp).size / 9),
    `A: one message's run of 40 lines (${longBytes} bytes) is longer than the smallest range bound (${Math.ceil(fs.statSync(A.fp).size / 9)} bytes)`);
  const kl = bornAt(A.W, A.mark.keyless);
  ok(kl.some((m) => m.id.includes(':h:')), `A: a record with neither a uuid nor a message id mints its card in the whole, its id the hash of its own bytes (${kl.map((m) => m.id.slice(PREFIX.length)).join(', ')})`, kl.map(view));
  ok(A.mark.recur - A.mark.r1 > 60 && SEAM.runKeyOf(JSON.parse(A.L[A.mark.recur])) === SEAM.runKeyOf(JSON.parse(A.L[A.mark.r1])),
    `A: the first message's id recurs ${A.mark.recur - A.mark.r1} lines below its first run (lines ${A.mark.r1} and ${A.mark.recur})`);
  const dedupCards = bornAt(B.W, B.mark.dedup), peer1 = bornAt(B.W, B.mark.peer1), peer2 = bornAt(B.W, B.mark.peer2), cont = bornAt(B.W, B.mark.cont);
  ok(dedupCards.length === 0 && peer1.length === 1 && peer1[0].peerFrom === 'lane-x' && peer2.length === 0,
    `B: the whole draws the queued «continue» nowhere (the person's card is within 12), the peer's first delivery once (from ${peer1[0] && peer1[0].peerFrom}) and its second nowhere (its message id was drawn); the auto-resume continue (line ${B.mark.cont}) as the whole draws it: ${cont.length} card(s)${cont[0] ? `, turn ${cont[0].turnIndex}` : ''}`,
    { dedup: dedupCards.map(view), peer1: peer1.map(view), peer2: peer2.map(view) });
  const calls = C.W.cards.filter((m) => m.role === 'tool');
  ok(calls.length === 8 && calls.every((m) => m.status !== 'pending'), `C: eight calls, each answered beside it (${[...new Set(calls.map((m) => m.status))].join(', ')})`);
  ok([A, B, C].every((S) => S.W.cards.every((m) => HUB_ONLY.test(m.id) || Number.isInteger(S.W.born.get(m.id)) && S.W.born.get(m.id) >= 0)),
    `every record-made card of the three wholes has its minting line (${A.W.cards.length} + ${B.W.cards.length} + ${C.W.cards.length} cards)`,
    [A, B, C].flatMap((S) => S.W.cards.filter((m) => !HUB_ONLY.test(m.id) && !(S.W.born.get(m.id) >= 0)).map((m) => `${S.name} ${m.id}`)));
}

console.log('§2 the comparison judges what a person sees');
{
  const w = wholeIn(C.W, 0, C.L.length);
  const same = compare(w, w);
  const moved = w.map((m, i) => (i === 3 ? { ...m, turnIndex: (m.turnIndex || 0) + 1 } : m));
  const lost = w.filter((_, i) => i !== 5), swapped = [w[1], w[0], ...w.slice(2)];
  ok(same.length === 0 && J(kindsOf(compare(w, moved))) === J({ 'field:turnIndex': 1 }) && J(kindsOf(compare(w, lost))) === J({ missing: 1 }) && kindsOf(compare(w, swapped)).order === 1,
    'CONTROLS: the whole against itself is equal; one turn number moved, one card lost and two cards swapped are each one difference of its kind');
}

console.log('§3 the witnesses — one range a class; E1\'s slab is RED on each (the red control), equal from line 0 with nothing far (the green)');
const WITNESSES = [
  // E1's slab leaves the message it begins in, or before, to the page above (a person's words do not end the look, r16150): a witness begins above another one
  { cls: 'a far result', S: A, from: A.mark.r1, to: A.mark.farResult, red: (d) => d.some((x) => x.kind === 'field' && x.field === 'status' && x.id === `${PREFIX}:t:toolu_e4a00000fa` && x.range === 'pending') },
  { cls: 'a run longer than a range (E1\'s exit)', S: A, from: A.mark.longMid, to: A.mark.longMid + 8, red: (d) => d.some((x) => (x.kind === 'missing' || x.kind === 'extra') && x.id.includes('m:msg_e4a0000005')) },
  { cls: 'a message id that recurs', S: A, from: A.mark.p3, to: A.L.length, red: (d) => d.some((x) => (x.kind === 'missing' || x.kind === 'extra') && x.id.includes('m:msg_e4a0000001')) },
  { cls: 'a key-less record (its id the hash of its bytes)', S: A, from: A.mark.keyless, to: A.mark.p2 + 1, red: (d) => d.some((x) => (x.kind === 'missing' || x.kind === 'extra') && x.id.includes(':h:')) },
  { cls: 'the 12-card look', S: B, from: B.mark.r1, to: B.mark.peer1, red: (d) => d.some((x) => x.kind === 'extra' && x.id === `${PREFIX}:u:${JSON.parse(B.L[B.mark.dedup]).uuid}`) },
  { cls: 'a peer\'s message id twice', S: B, from: B.mark.peer2 - 1, to: B.L.length, red: (d) => d.some((x) => x.kind === 'extra' && x.id === `${PREFIX}:u:${JSON.parse(B.L[B.mark.peer2]).uuid}`) },
  { cls: 'the turns below the first range', S: C, from: C.mark.p4, to: C.L.length, red: (d) => d.length > 0 && d.every((x) => x.kind === 'field' && x.field === 'turnIndex') },
];
for (const R of READERS) {
  for (const w of WITNESSES) {
    const got = R.read(w.S.L, w.from, w.to), diffs = compare(wholeIn(w.S.W, got.from, got.to), got.messages);
    if (R.equal) ok(diffs.length === 0, `${R.name} — ${w.cls} (${w.S.name} lines ${got.from}–${got.to}): every card equals the whole's`, diffs.slice(0, 6));
    else ok(w.red(diffs), `${R.name} is RED on ${w.cls} (${w.S.name}, asked ${w.from}–${w.to}, answered ${got.from}–${got.to}${got.runCut ? ', inside one message' : ''}): ${J(kindsOf(diffs))}`, diffs.slice(0, 6));
  }
  const g = R.read(C.L, 0, C.mark.p4), gd = compare(wholeIn(C.W, g.from, g.to), g.messages);
  ok(gd.length === 0 && g.messages.length > 10, `${R.name} from line 0 with nothing far (C, lines 0–${C.mark.p4}): its ${g.messages.length} cards equal the whole's (the green control)`, gd.slice(0, 6));
}

console.log('§4 every range of each stand-in, at three byte bounds (pairs of run starts, from the end down, as the page reads)');
function runStarts(L) {
  const out = []; let prev;
  L.forEach((l, k) => { const key = SEAM.runKeyOf(JSON.parse(l)); if (k === 0 || key === null || key !== prev) out.push(k); prev = key; });
  return out;
}
function rangesAt(L, starts, S) {
  const pre = [0]; for (const l of L) pre.push(pre[pre.length - 1] + Buffer.byteLength(l) + 1);
  const out = []; let b = L.length;
  while (b > 0) {
    let a = 0;
    for (let i = starts.length - 1; i >= 0; i--) { const s = starts[i]; if (s < b && pre[b] - pre[s] >= S) { a = s; break; } }
    out.push([a, b]); b = a;
  }
  return out.reverse();
}
for (const R of READERS) {
  const tally = [];
  let shapeOk = true, n = 0;
  for (const St of [A, B, C]) {
    const starts = runStarts(St.L), size = fs.statSync(St.fp).size;
    for (const div of [9, 5, 3]) {
      const S = Math.ceil(size / div), rs = rangesAt(St.L, starts, S);
      shapeOk = shapeOk && rs.length >= 2 && rs[0][0] === 0 && rs[rs.length - 1][1] === St.L.length && rs.every(([a, b], i) => a < b && starts.includes(a) && (i === 0 || rs[i - 1][1] === a));
      const all = [];
      for (const [a, b] of rs) { const got = R.read(St.L, a, b); all.push(...compare(wholeIn(St.W, got.from, got.to), got.messages)); n++; }
      tally.push({ at: `${St.name} /${div}`, ranges: rs.length, diffs: all.length, kinds: kindsOf(all), first: all[0] || null });
    }
  }
  console.log('    ' + tally.map((t) => `${t.at}: ${t.ranges} ranges, ${t.diffs} differences ${J(t.kinds)}`).join('\n    '));
  ok(shapeOk && n >= 18, `the ranges cover each file from line 0 to its end, each starting at a run start (${n} ranges over three stand-ins and three bounds)`);
  if (R.equal) ok(tally.every((t) => t.diffs === 0), `${R.name}: every range of every stand-in at every bound equals the whole`, tally.filter((t) => t.diffs));
  else ok(tally.every((t) => t.diffs > 0), `${R.name} differs from the whole at every bound of every stand-in (the red control, its kinds counted above)`, tally.filter((t) => !t.diffs));
}

console.log('§7 D «a rewind reaching back»: a cut whose target lies past any window, one tool id used twice — the pass and every range');
{
  const DUP = `${PREFIX}:t:toolu_e4d000000dup`;
  const marked = D.W.cards.filter((m) => m.rewound === 'rollback'), notice = D.W.cards.filter((m) => m.noticeKind === 'rewound'), dups = D.W.cards.filter((m) => m.id === DUP);
  ok(marked.length > 64 && notice.length === 1 && notice[0].content && notice[0].content[0] && notice[0].content[0].rewindData && notice[0].content[0].rewindData.prompts === 37 && dups.length === 1,
    `D formed (the whole): the cut marks ${marked.length} cards taken back (more than a 64-card window), ONE notice (${notice[0] && J(notice[0].content[0].rewindData)}), and the tool id used twice keeps ONE card`, notice.map(view));
  const E = entriesOf(D.L), PD = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512, window: 16 }).feed(E.filter(Boolean)).finish();
  const k = Math.min(64, PD.mm.messages.length), lastW = D.W.cards.slice(-k), lastP = PD.mm.messages.slice(-k);
  ok(PD.ledger && PD.ledger.n > 64, `the pass with a window of 16 cards keeps ${PD.ledger && PD.ledger.n} of D's cards as ledger rows (${PD.ledger && PD.ledger.bytes()} bytes counted), ${PD.mm.messages.length} full`);
  const passDiffs = compare(lastW.filter((m) => !HUB_ONLY.test(m.id)), lastP.filter((m) => !HUB_ONLY.test(m.id)));
  ok(passDiffs.length === 0, `the pass's own last ${k} cards (its window: the notice, its counts read over the ledger's rows, the marks) equal the whole's`, passDiffs.slice(0, 6));
  // every range at three bounds; a range that ENDS before the cut's row carries the cut's marks (stage 2a, §22) and may differ ONLY in
  // the second use of the tool id (its card's result) where that card left as a ledger row: STAGE 2b's edit log, named here
  const cutLine = D.mark.cut, starts = runStarts(D.L), size = fs.statSync(D.fp).size;
  for (const R of READERS.filter((r) => r.equal)) {
    let n = 0, all = [], held = 0;
    for (const div of [9, 5, 3]) for (const [a, b] of rangesAt(D.L, starts, Math.ceil(size / div))) {
      const got = R.read(D.L, a, b), w = wholeIn(D.W, got.from, got.to); n++;
      let d = compare(w, got.messages);
      if (b <= cutLine) { const before = d.length; d = d.filter((x) => x.id !== DUP); held += before - d.length; }
      all.push(...d.map((x) => ({ ...x, at: `${a}–${b}` })));
    }
    ok(all.length === 0 && n >= 9, `${R.name} on D: every range at three bounds equals the whole (${n} ranges, the cut's marks before its row included; ${held} differences held for stage 2b's edit log: the repeated call's second result where its card left as a row)`, all.slice(0, 6));
  }
}

console.log('§8 THE LANE\'s OP (src/adapters/codex.js transcriptConvert, run as src/transcript-worker.js runs it): paged, resident, its ranges');
{
  const TW = require(path.join(REPO, 'src/transcript-worker.js'));
  const fp = path.join(HOME, 'd-lane.jsonl'); fs.writeFileSync(fp, D.L.join('\n') + '\n');
  const PG = { bytes: 4096, ms: 60000 }, ask = (q) => TW.runOp('convert', { fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, ...q }, page: PG }).result;
  let r = null, mores = 0; for (let g = 0; g < 2000; g++) { r = ask({ kind: 'pass' }); if (r && r.__foldMore) { mores++; continue; } break; }
  ok(!!r && r.done === true && r.lines === D.L.length && mores >= 3, `the pass in pages of 4 KiB: «more» ${mores} times, then done at line ${r && r.at} of ${D.L.length} (${r && r.checkpoints} checkpoints, ${r && r.bytes} bytes counted)`, r);
  const E = entriesOf(D.L), PD = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(E.filter(Boolean));
  const cutLine = D.mark.cut, DUP = `${PREFIX}:t:toolu_e4d000000dup`, rs = rangesAt(D.L, runStarts(D.L), Math.ceil(fs.statSync(D.fp).size / 5));
  const bad = [];
  for (const [a, b] of rs) {
    let x = null; for (let g = 0; g < 200; g++) { x = ask({ kind: 'range', a, b }); if (x && x.__foldMore) continue; break; }
    const mine = PASS.rangeAt(PD, (k) => E[k] || null, a, b), d1 = compare(mine.messages, x.messages || []);
    let d2 = compare(wholeIn(D.W, a, b), (x.messages || []).filter((m) => !HUB_ONLY.test(m.id)));
    if (b <= cutLine) d2 = d2.filter((y) => y.id !== DUP);   // stage 2b's, as in §7 (the cut's marks: the whole's, stage 2a)
    if (b === D.L.length) d2 = d2.filter((y) => !(y.kind === 'field' && y.field === 'status'));   // the file's end is the resident's (the lane's pass never ends a live file)
    if (d1.length || d2.length) bad.push({ at: `${a}–${b}`, lane: d1.slice(0, 2), whole: d2.slice(0, 2) });
  }
  ok(bad.length === 0 && rs.length >= 4, `every range the lane answers (${rs.length} at one bound) equals the in-process pass's, and the whole's (the repeated call's card held as in §7)`, bad.slice(0, 3));
  // a grown file RESUMES (the same pass, further); a replaced one STARTS AGAIN
  const before = ask({ kind: 'status' });
  fs.appendFileSync(fp, JSON.stringify({ type: 'user', uuid: U(9001), parentUuid: null, isSidechain: false, timestamp: iso(9001), sessionId: SID, message: { role: 'user', content: 'one more ask' } }) + '\n');
  let g2 = null; for (let g = 0; g < 200; g++) { g2 = ask({ kind: 'pass' }); if (g2 && g2.__foldMore) continue; break; }
  ok(!!g2 && g2.done && g2.at === D.L.length + 1 && g2.checkpoints >= before.checkpoints, `an append resumes the same pass (at ${g2 && g2.at}, its ${g2 && g2.checkpoints} checkpoints kept)`, { before, after: g2 });
  fs.writeFileSync(fp, C.L.join('\n') + '\n');
  let g3 = null; for (let g = 0; g < 200; g++) { g3 = ask({ kind: 'pass' }); if (g3 && g3.__foldMore) continue; break; }
  ok(!!g3 && g3.done && g3.at === C.L.length, `a file replaced under its name starts the pass again (done at ${g3 && g3.at}, C's ${C.L.length} lines)`, g3);
  // THE BOUND: one budget of counted bytes over every pass; past it the least recently asked pass that reached its file's end goes
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), fp2 = path.join(HOME, 'a-lane.jsonl'); fs.writeFileSync(fp2, A.L.join('\n') + '\n');
  const toEnd = (f) => { let x = null; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp: f, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'pass' }, page: PG }).result; if (x && x.__foldMore) continue; break; } return x; };
  const sizeOf = (f) => { const P = CX._passesForTest(null); P.clear(); CX._overForTest().clear(); toEnd(f); const st = TW.runOp('convert', { fp: f, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'status' } }).result; P.clear(); return st.bytes; };
  const b1 = sizeOf(fp), b2 = sizeOf(fp2), fit = Math.max(b1, b2) + Math.floor(Math.min(b1, b2) / 2);
  const kept = (budget) => { const P = CX._passesForTest(budget); P.clear(); CX._overForTest().clear(); toEnd(fp); toEnd(fp2); const ks = [...P.keys()].map((k) => path.basename(k.split('\n')[0])); CX._passesForTest(null); return ks; };
  const small = kept(fit), big = kept(64 * 1024 * 1024);
  ok(small.join() === 'a-lane.jsonl' && big.length === 2, `two passes over a budget that holds either alone, not both (${fit} bytes; they count ${b1} and ${b2}): the one asked first goes, the one asked last stays (${small.join(', ')}); CONTROL — under 64 MiB both stay (${big.join(', ')})`, { small, big });
  // ONE PASS PAST THE BUDGET (the probe's 1 GiB: 106.8 MiB counted, 82.3 of it checkpoints): its checkpoints are thinned, every range still the whole's
  const stat = () => TW.runOp('convert', { fp: fp2, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'status' } }).result;
  const P2 = CX._passesForTest(null, 512); P2.clear(); CX._overForTest().clear(); toEnd(fp2); const fat = stat();
  P2.clear(); const budget = fat.bytes - Math.floor(fat.cpBytes / 3); CX._passesForTest(budget, 512); toEnd(fp2); const thin = stat();   // a third of its checkpoints' bytes over: thinning reaches it
  const bad2 = [];
  for (const [a, b] of rangesAt(A.L, runStarts(A.L), Math.ceil(fs.statSync(A.fp).size / 5))) {
    let x = null; for (let g = 0; g < 200; g++) { x = TW.runOp('convert', { fp: fp2, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'range', a, b }, page: PG }).result; if (x && x.__foldMore) continue; break; }
    const d = compare(wholeIn(A.W, a, b), (x.messages || []).filter((m) => !HUB_ONLY.test(m.id))).filter((y) => !(b === A.L.length && y.kind === 'field' && y.field === 'status'));
    if (d.length) bad2.push({ at: `${a}–${b}`, d: d.slice(0, 2) });
  }
  CX._passesForTest(null, null); P2.clear(); CX._overForTest().clear();
  ok(fat.checkpoints >= 4 && !thin.overBudget && thin.checkpoints < fat.checkpoints && (thin.bytes <= budget || thin.checkpoints === 1) && bad2.length === 0,
    `one pass past its budget (${budget} of its ${fat.bytes} bytes): its checkpoints thinned ${fat.checkpoints} → ${thin.checkpoints} (${thin.bytes} bytes counted), and every range it answers is still the whole's`, { fat, thin, bad: bad2.slice(0, 2) });
}

console.log('§9 THE INPUTS (the plan check\'s finds 17 / 29): the sent rows and chat.hideEmptyHooks — the pass converts with the hub\'s own');
{
  const SP = require(path.join(REPO, 'src/sent-provenance.js'));
  const E = written('e-inputs', convE()), contAt = Date.parse(JSON.parse(E.L[E.mark.cont]).timestamp);
  const IN = { sent: [SP.rowOf(CONT, 'auto-resume', contAt - 2000)], hideEmptyHooks: false };
  const WI = PASS.withInputs(IN, () => wholeOf(E.L)), W0 = wholeOf(E.L);
  const hooks = (cards) => cards.filter((m) => /Hook:/.test(((m.content || [])[0] || {}).text || '')).length;
  const contOf = (Wx) => bornAt(Wx, E.mark.cont)[0] || {};
  ok(hooks(WI.cards) === 1 && hooks(W0.cards) === 0 && contOf(WI).originKind === 'auto-resume' && contOf(W0).typed === true, `the inputs change the whole: with them the empty hook is drawn (${hooks(WI.cards)} card; without: ${hooks(W0.cards)}) and the continue is VibeSpace's own (${contOf(WI).originKind}; without: typed ${contOf(W0).typed})`);
  const E9 = entriesOf(E.L), rs = rangesAt(E.L, runStarts(E.L), Math.ceil(fs.statSync(E.fp).size / 4));
  const judge = (P, Wx) => { const bad = []; for (const [a, b] of rs) { const d = compare(wholeIn(Wx, a, b), PASS.rangeAt(P, (k) => E9[k] || null, a, b).messages.filter((m) => !HUB_ONLY.test(m.id))); if (d.length) bad.push({ at: `${a}–${b}`, d: d.slice(0, 2) }); } return bad; };
  const PI = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512, inputs: IN }).feed(E9.filter(Boolean)).finish();
  const P0 = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512 }).feed(E9.filter(Boolean)).finish();
  const good = judge(PI, WI), red = judge(P0, WI);
  ok(good.length === 0 && rs.length >= 3, `every range of a pass made with the hub's inputs (${rs.length}) equals the whole converted with them`, good.slice(0, 2));
  ok(red.length > 0, `RED: a pass made without them answers ${red.length} of ${rs.length} ranges unlike that whole (the hook missing, the continue typed)`, red.slice(0, 1));
  // the lane: the inputs ride the ask; a pass asked under other inputs is another pass
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), PG = { bytes: 4096, ms: 60000 };
  const laneRange = (q, a, b) => { let x = null; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp: E.fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'range', a, b, ...q }, page: PG }).result; if (x && x.__foldMore) continue; break; } return (x && x.messages || []).filter((m) => !HUB_ONLY.test(m.id)); };
  const [a0, b0] = rs.find(([a, b]) => a <= E.mark.hook && E.mark.hook < b) || rs[0];   // the range that holds the hook (its card the inputs decide)
  const withIn = compare(wholeIn(WI, a0, b0), laneRange({ sent: IN.sent, hideEmptyHooks: false }, a0, b0)), without = compare(wholeIn(W0, a0, b0), laneRange({}, a0, b0));
  ok(withIn.length === 0 && without.length === 0 && hooks(wholeIn(WI, a0, b0)) === 1, `the lane's range ${a0}–${b0} with the hub's inputs equals the whole made with them; asked again without them, a new pass equals the whole made without (the hook card: ${hooks(wholeIn(WI, a0, b0))} and ${hooks(wholeIn(W0, a0, b0))})`, { withIn: withIn.slice(0, 2), without: without.slice(0, 2) });
}

console.log('§10 THE RESIDENT SEEDED at its stamp (the ten lines §1, finds 7 / 16 / 27): a resident converted from a run start with the pass\'s seed draws the whole\'s cards');
{
  const E = written('e-inputs', convE());
  let stamps = 0; const bad = [], red = [], held = [];
  // the converter writes a text record INTO the last placed card while it streams text — whatever its message id (A's «recur» then «end»;
  // B's peer note delivered twice, dropped, between two texts): a stamp there begins a resident inside that card, so the seed says it
  // (streamAbove) and the resident's text draws nothing until a step closes the stream
  for (const St of [A, B, C, E]) {
    const En = entriesOf(St.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512 }).feed(En.filter(Boolean)).finish();
    const W = St === E ? wholeOf(E.L) : St.W, n = St.L.length;
    for (const L of runStarts(St.L).filter((k) => k > 0)) {
      const seed = PASS.seedAt(P, (k) => En[k] || null, L, n);
      const resident = (sd) => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); PASS.applySeed(mm, sd); mm.convertHistory(St.L.slice(L).map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r))); return mm.messages.filter((m) => !HUB_ONLY.test(m.id)); };
      const d = compare(wholeIn(W, L, n), resident(seed)), d0 = compare(wholeIn(W, L, n), resident(null)); stamps++;
      if (d.length) bad.push({ st: St.name, L, d: d.slice(0, 3) });
      if (d0.length) red.push(L);
    }
  }
  ok(bad.length === 0 && stamps >= 20, `a resident from each of ${stamps} run starts, seeded by the pass (its turn count, its keys' counts, the peer ids, the 12-card look back, a stream above the stamp), draws the whole's cards from that line on (ids, turns, content, status)`, bad.slice(0, 3));
  ok(red.length >= stamps / 2, `RED: unseeded (numbered from 0, as today) ${red.length} of ${stamps} residents differ from the whole`, red.slice(0, 5));
  // the lane answers the same seed by the stamp's BYTE (a line's start); a byte inside a line answers no seed, said
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), PG = { bytes: 4096, ms: 60000 }, En = entriesOf(A.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En.filter(Boolean)).finish();
  const L0 = runStarts(A.L).filter((k) => k > 0)[3], at = En[L0].start;
  const laneSeed = (byte) => { let x = null; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp: A.fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'seed', byte }, page: PG }).result; if (x && x.__foldMore) continue; break; } return x; };
  const got = laneSeed(at), want = PASS.seedAt(P, (k) => En[k] || null, L0, A.L.length), inside = laneSeed(at + 3);
  ok(!!got && J(got.seed) === J(want) && want.turnIndex > 0 && !!inside && inside.notALine === true, `the lane's seed at byte ${at} (line ${L0}) equals the pass's: turn ${want.turnIndex}, ${want.counts.length} keys counted; a byte inside a line: no seed (notALine)`, { got, want, inside });
}

console.log('§10b THE SEED CARRIES THE MERGE MAPS (主开发 r9555 / r9612): the resident from a seeded stamp equals the whole; at every stamp the page above and the resident draw what the whole draws, no word lost, none twice; the law reads the converter');
{
  // the stand-in M: thirty turns; the CLI's own pr-link record every five (one card by its url, the later ones merged into it), a
  // record shape that grew every seven (a notice carrying a field its kind does not declare: one drift card a conversation), a hook's
  // two records two seconds apart every six (the second folds into the first's card) and a safety stop's two records every six (the
  // notice, then the nudge: ONE card) — each pair a run start between its records, so a stamp falls between them
  const SSR = require(path.join(REPO, 'src/safety-stop.js')).SAFETY_STOP_ROWS, SS_NOTICE = SSR.find((r) => r.id === 'notice').text, SS_NUDGE = SSR.find((r) => r.id === 'err').text;
  const c = maker(), h4 = (i) => i.toString(16).padStart(4, '0');
  for (let i = 0; i < 30; i++) {
    c.person(`merge ask ${i}`, `p${i}`); c.said(`msg_e4c7${h4(i)}`, text(`merge answer ${i}`));
    if (i % 5 === 2) c.raw({ type: 'pr-link', sessionId: SID, prNumber: 7, prUrl: 'https://example.invalid/pr/7', prRepository: 'example/merge', timestamp: iso(6000 + i) });
    if (i % 7 === 3) c.raw({ type: 'system', subtype: 'informational', level: 'info', content: `a notice ${i}`, uuid: U(6100 + i), timestamp: iso(6100 + i) });
    if (i % 6 === 1) for (const k of [0, 1]) c.raw({ type: 'attachment', attachment: { type: 'hook_success', hookName: 'PostToolUse:Bash', hookEvent: 'PostToolUse', content: `merge hook ${i} said ${k ? 'it again, longer' : 'it'}` }, uuid: U(6400 + 2 * i + k), timestamp: iso(8000 + 10 * i + 2 * k), sessionId: SID });
    if (i === 26) c.raw({ type: 'system', subtype: 'informational', level: 'info', content: 'a notice that grew again', grownAgain: 1, uuid: U(6126), timestamp: iso(6126) });   // the drift card's later fold: a new field
    if (i === 27) c.raw({ type: 'system', subtype: 'code_change_published', url: 'https://example.invalid/pr/7', action: 'merged', provider: 'github', repo: 'example/merge', identifier: '7', uuid: U(6227), timestamp: iso(6227) });   // the code-change card's later fold: a new action
    if (i % 6 === 4) {
      c.raw({ type: 'system', subtype: 'informational', level: 'info', content: `Opus 5.5${SS_NOTICE}`, uuid: U(6500 + i), timestamp: iso(6500 + i) });
      c.raw({ type: 'user', isMeta: true, message: { role: 'user', content: SS_NUDGE }, uuid: U(6600 + i), timestamp: iso(6600 + i), sessionId: SID });
    }
  }
  const M = written('m-merge-maps', c); M.W = wholeOf(M.L);
  const prCards = M.W.cards.filter((m) => m.noticeKind === 'code-change-published'), drift = M.W.cards.filter((m) => m.noticeKind === 'unknown-fields');
  const isHook = (m) => !!(m && m.content && m.content[0] && m.content[0].hookData && m.content[0].hookData.name === 'PostToolUse:Bash'), hooks = M.W.cards.filter(isHook);
  const stops = M.W.cards.filter((m) => m.noticeKind === 'safety-stop'), whole2 = stops.filter((m) => m.content[0].notice && m.content[0].nudge).length;
  ok(prCards.length === 1 && drift.length >= 1 && hooks.length === 5 && stops.length === 5 && whole2 === 5,
    `M formed (the whole): six pr-link records, ONE code-change card; the grown shapes, ONE drift card each; five hook pairs, ONE card each; five safety stops, ONE card each holding both halves (${prCards.length}, ${drift.length}, ${hooks.length}, ${stops.length}, ${whole2})`);
  const En = entriesOf(M.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512 }).feed(En.filter(Boolean)).finish(), n = M.L.length;
  const resident = (sd) => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.recordsFromStart = false; PASS.applySeed(mm, sd); mm.convertHistory(M.L.slice(sd.line).map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r))); return mm.messages.filter((m) => !HUB_ONLY.test(m.id)); };
  let stamps = 0; const bad = [], red = [], redBy = {};
  const kindOf = (m) => (m && m.noticeKind) || (isHook(m) ? 'hook' : (m && m.role) || '?');
  // r13178 (the fast tier's time): the seeded resident at each stamp is ONE pure function of its inputs (PASS.seedAt over the same pass,
  // the same stand-in) — converted once here and read again by both seams below (the green's and the red copy's: each still asks its
  // own module's rangeAt for the page above); compare and view only read it
  const seededAt = new Map();
  for (const L of runStarts(M.L).filter((k) => k > 0)) {
    const seed = PASS.seedAt(P, (k) => En[k] || null, L, n); stamps++;
    const rs = resident(seed); seededAt.set(L, rs);
    const d = compare(wholeIn(M.W, L, n), rs);
    const { merge, ...today } = seed, rt = resident(today), d0 = compare(wholeIn(M.W, L, n), rt);   // RED: today's seed (no merge maps)
    if (d.length) bad.push({ L, d: d.slice(0, 2) });
    if (d0.some((x) => x.kind === 'extra')) red.push(L);
    if (d0.length) { const r0 = new Map(rt.map((m) => [m.id, m])); for (const x of d0) if (x.kind === 'extra') { const k = kindOf(r0.get(x.id)); redBy[k] = (redBy[k] || 0) + 1; } }
  }
  ok(bad.length === 0 && stamps >= 40 && red.length >= stamps / 2 && ['code-change-published', 'unknown-fields', 'hook', 'safety-stop'].every((k) => redBy[k] > 0),
    `a resident from each of ${stamps} seeded stamps of M equals the whole from that line on — RED (today's seed, no merge maps): ${red.length} stamps draw a second card at the seam, by kind ${J(redBy)}`, bad.slice(0, 2));
  // 主开发 r9612 (must two): A SEAM LOSES NO WORDS AND DRAWS NOTHING TWICE — at every stamp the page above (its ceiling at the stamp, the
  // resident below it seeded) and the seeded resident from the stamp together draw what the whole draws, each of the four kinds — RED:
  // this unit's first form (7b14b99bf: no page took a fold past its end — the nudge, the longer output, the merged action, the new field lost)
  const seamOf = (HPm) => {
    const out = { stamps: 0, bad: 0, by: {} };
    for (const L of runStarts(M.L).filter((k) => k > 0)) {
      out.stamps++;
      const above = HPm.rangeAt(P, (k) => En[k] || null, 0, L, { ceil: L, seededBelow: true }).messages, below = seededAt.get(L) || resident(PASS.seedAt(P, (k) => En[k] || null, L, n));
      const union = [...above, ...below], d = compare(wholeIn(M.W, 0, n), union);
      if (!d.length) continue;
      out.bad++; const byId = new Map([...M.W.cards, ...union].map((m) => [m.id, m]));
      for (const x of d) { const kk = x.id ? kindOf(byId.get(x.id)) : x.kind; out.by[kk] = (out.by[kk] || 0) + 1; }
      if (!out.first) out.first = d.slice(0, 4).map((x) => ({ L, kind: x.kind, card: x.id ? kindOf(byId.get(x.id)) : null, id: x.id ? String(x.id).slice(-24) : null, field: x.field || null, whole: x.whole !== undefined ? J(x.whole).slice(0, 240) : undefined, range: x.range !== undefined ? J(x.range).slice(0, 240) : undefined }));
    }
    return out;
  };
  const ModuleS = require('module'), loadHP = (src) => { const file = path.join(REPO, 'src/history-pass.js'); const m = new ModuleS(file, null); m.filename = file; m.paths = ModuleS._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
  const swap1 = (src, a, b) => { if (src.split(a).length !== 2) throw new Error(`§10b red copy: the anchor is not there once: ${a.slice(0, 80)}`); return src.replace(a, b); };
  const HPs0 = read('src/history-pass.js'), seamG = seamOf(PASS), seamR = seamOf(loadHP(swap1(swap1(HPs0, '  const folding = !useCeil || seededBelow === true;\n', '  const folding = false;\n'), 'const live = atSeam.has(m.id) ? null : pass.mm.messageIndex.get(m.id); return live &&', 'const live = null; return live &&')));
  // the red is this unit's first form, with no fold and none of stage 2a's live copies, which draw a carried card's final state. Beside them the drift
  // card alone lost its words, while the pass named it by its notice's id; its names are counted right now (§6b), so with them on nothing is lost here
  ok(seamG.bad === 0 && seamG.stamps >= 40 && seamR.bad > 0 && (seamR.by['unknown-fields'] || 0) > 0 && P.foldBytes() > 0,
    `A SEAM LOSES NO WORDS AND DRAWS NOTHING TWICE: at each of ${seamG.stamps} stamps of M the page above and the seeded resident draw what the whole draws (${seamG.bad} stamps differ) — the hook's and the stop's later record taken past the page's end (the pass keeps their lines: ${P.foldBytes()} B, counted in its bound), the code-change and drift cards drawn as the whole leaves them — RED (the first form, no fold past a page and no live copy): ${seamR.bad} stamps lose words, by kind ${J(seamR.by)}`, { seamG, seamR });
  // THE LAW: every map the converter carries is in the table, each with its word and its reason; namedIds reads the table and nothing else
  const HPs = read('src/history-pass.js'), named = HPs.slice(HPs.indexOf('function namedIds(mm) {'), HPs.indexOf('\n}\n', HPs.indexOf('function namedIds(mm) {')));
  const words = PASS.CARRIED.map((x) => x.word), seedRows = PASS.CARRIED.filter((x) => x.word === 'seed').map((x) => x.name);
  const seed0 = PASS.seedAt(P, (k) => En[k] || null, runStarts(M.L).filter((k) => k > 0).pop(), n);
  // 主开发 r9612 / r9668 (the must): THE CENSUS ANCHORS ON WHAT CANNOT BE SPELLED ANOTHER WAY — (a) THE MAKING: every «new Map(» and
  // «new Set(» in the converter's three files, whatever the statement around it, is attributed by the name its statement gives it (the
  // last assignment target before it: this.X — a row; a local, a constant, a class's static — CONVERTER_LOCALS; an entry's own field, a
  // spread or iterated temporary — CONVERTER_LOCALS); a site it cannot attribute is red, so a new spelling can only add a name or a red;
  // (b) THE RUN: after the stand-in is converted, every table the manager holds (a Map, a Set, an Array, a plain object) is a row, or
  // RUN_STATE's — this catches a table made by no «new Map|Set» and one never touched by a spelling. Controls: one planted table per
  // spelling the tree uses (this.X = new Map(); the lazy (this.X || (this.X = new Set())); the self-or this.X = this.X || new Map(); a
  // local not named), and one made only at run time — each red
  const ROWS = new Set([...PASS.CARRIED.map((x) => x.name), ...PASS.NOT_A_MERGE.map((x) => x.name), ...PASS.WIRING, ...PASS.LET_GO, ...PASS.GLOBAL]);
  const LOCALS = new Set(PASS.CONVERTER_LOCALS.map((x) => x.name)), RUNSTATE = new Set(PASS.RUN_STATE.map((x) => x.name));
  const TARGET = /(this\.\w+|[A-Z]\w*\.\w+|\b[a-zA-Z_]\w*)\s*(?:\|\||&&|\?\?)?=(?![=>])/g;
  const attribute = (t, at) => {
    const pre = t.slice(Math.max(0, at - 600), at), cut = Math.max(pre.lastIndexOf(';'), pre.lastIndexOf('{\n'), pre.lastIndexOf('}\n'), pre.lastIndexOf('\n\n'));
    const stmt = cut >= 0 ? pre.slice(cut + 1) : pre;
    if (/\.\.\.\s*$/.test(stmt) || /\bof\s*$/.test(stmt)) return { kind: 'local', name: '(a temporary)' };
    const key = /(\w+)\s*:\s*$/.exec(stmt); if (key) return { kind: 'local', name: key[1] };
    let tg = null; for (const m of stmt.matchAll(TARGET)) tg = m[1];
    if (!tg) return { kind: 'unattributed', name: stmt.slice(-60).replace(/\s+/g, ' ') };
    return tg.startsWith('this.') ? { kind: 'this', name: tg.slice(5) } : { kind: 'local', name: tg };
  };
  const makingRed = (srcs) => { const out = []; let sites = 0; for (const [f, t] of srcs) for (const m of t.matchAll(/new (?:Map|Set)\(/g)) { sites++; const a = attribute(t, m.index); if (a.kind === 'unattributed' || (a.kind === 'this' ? !ROWS.has(a.name) : !LOCALS.has(a.name))) out.push(`${f}: ${a.kind} ${a.name}`); } return { out, sites }; };
  const convSrcs = ['src/message-manager.js', 'src/message-window.js', 'src/codex-message-manager.js'].map((f) => [f, read(f)]);
  const making = makingRed(convSrcs);
  const PLANTS = { 'this.X = new Map()': '\nclass P1 { a() { this._plantA = new Map(); } }\n', 'the lazy (this.X || (this.X = new Set()))': '\nclass P2 { a() { (this._plantB || (this._plantB = new Set())).add(1); } }\n',
    'the self-or this.X = this.X || new Map()': '\nclass P3 { a() { this._plantC = this._plantC || new Map(); } }\n', 'a local not named': '\nfunction p4() { const plantD = new Map(); return plantD; }\n' };
  const plantRed = Object.fromEntries(Object.entries(PLANTS).map(([k, txt]) => [k, makingRed(convSrcs.map(([f, t], q) => [f, q === 0 ? t + txt : t])).out.filter((x) => /plant/.test(x))]));
  // (b) THE RUN: the stand-in converted whole, every table the manager holds
  const isTable = (v) => v instanceof Map || v instanceof Set || Array.isArray(v) || (!!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype);
  const runOf = (patch) => {
    const proto = require(path.join(REPO, 'src/message-manager.js')).MessageManager.prototype, orig = proto._processMessage;
    if (patch) proto._processMessage = function (...a) { this['_plant' + 'Run'] = this['_plant' + 'Run'] || {}; return orig.apply(this, a); };
    try { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.convertHistory(M.L.map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r))); return Object.keys(mm).filter((k) => isTable(mm[k]) && !ROWS.has(k) && !RUNSTATE.has(k)); }
    finally { proto._processMessage = orig; }
  };
  const runRed = runOf(false), runPlant = runOf(true);
  const both = PASS.CARRIED.filter((x) => PASS.NOT_A_MERGE.some((y) => y.name === x.name)).map((x) => x.name);
  ok(making.out.length === 0 && runRed.length === 0 && Object.values(plantRed).every((x) => x.length === 1) && runPlant.length === 1 && runPlant[0] === '_plantRun' && both.length === 0
    && PASS.CARRIED.length >= 16 && words.every((w) => w === 'seed' || w === 'window') && [...PASS.CARRIED, ...PASS.NOT_A_MERGE, ...PASS.CONVERTER_LOCALS, ...PASS.RUN_STATE].every((x) => typeof x.why === 'string' && x.why.length >= 40)
    && J(Object.keys(seed0.merge).sort()) === J(seedRows.slice().sort()) && !/mm\./.test(named),
    `THE CENSUS ANCHORS ON THE MAKING AND THE RUN: (a) all ${making.sites} sites where the converter's three files make a Map or a Set are attributed by their statements' names (rows: CARRIED ${PASS.CARRIED.length}, NOT_A_MERGE ${PASS.NOT_A_MERGE.length}, the pass's own; named locals ${PASS.CONVERTER_LOCALS.length}) — unattributed or unrowed: ${making.out.length}; (b) the stand-in converted, every table the manager holds is a row or RUN_STATE's (${PASS.RUN_STATE.length}) — unrowed: ${J(runRed)}; RED, one planted table per spelling: ${J(plantRed)}; one made only at run time: ${J(runPlant)}`, { making: making.out, runRed });
  // the seed's added bytes: what the answer grows by (the maps already live in the pass's checkpoint blobs, counted there)
  const grown = J(seed0).length - J((({ merge, ...t }) => t)(seed0)).length;
  const capped = PASS.CARRIED.find((x) => x.name === '_codeChangeCards').take({ _codeChangeCards: new Map(Array.from({ length: 300 }, (_, q) => [`https://example.invalid/pr/${q}`, `c${q}`])) });
  ok(grown > 0 && grown < 4096 && capped.length === PASS.CODE_CHANGE_SEED_MAX && capped[capped.length - 1][0].endsWith('/299'), `the seed's added bytes, measured on this one stand-in: ${grown} B on M's last stamp (its merge maps' keys); the seed's answer is counted in no bound — it is handed once, at a shown attach; the code-change keys it carries are capped at the last ${PASS.CODE_CHANGE_SEED_MAX} (300 planted: ${capped.length} carried, the newest kept)`);
}

console.log('§6 a COLLISION in the compact counts (src/history-pass.js MintTable; a 4-bit hash — 16 buckets for ~35 keys a stand-in, so collisions are certain by count): what it costs');
{
  // the stated cost (主开发 r8358, corrected): the later key's cards count one higher than a full load — the same cards, the same words,
  // their ids differing only in the run's number; the pass and every range agree with each other (one table)
  PASS._setHashBitsForTest(4);   // 8 bits planted none: FNV-1a's low bits are near one-to-one in the last character, and these keys differ there
  let ranges = 0, cards = 0, shifted = 0; const bad = [];
  try {
    for (const St of [A, B, C]) {
      const E = entriesOf(St.L), P8 = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512 }).feed(E.filter(Boolean)).finish();
      const rs = rangesAt(St.L, runStarts(St.L), Math.ceil(fs.statSync(St.fp).size / 5));
      for (const [a, b] of rs) {
        const got = PASS.rangeAt(P8, (k) => E[k] || null, a, b).messages.filter((m) => !HUB_ONLY.test(m.id)), w = wholeIn(St.W, a, b); ranges++;
        if (got.length !== w.length) { bad.push({ at: `${St.name} ${a}–${b}`, got: got.length, whole: w.length }); continue; }
        got.forEach((m, i) => { cards++; const x = w[i], stem = (id) => id.replace(/\.\d+$/, '');
          if (J(view(m)) !== J(view(x)) || stem(m.id) !== stem(x.id)) bad.push({ at: `${St.name} ${a}–${b} #${i}`, got: m.id, whole: x.id });
          else if (m.id !== x.id) shifted++; });
      }
    }
  } finally { PASS._setHashBitsForTest(null); }
  ok(bad.length === 0 && shifted > 0 && ranges >= 6,
    `a collision costs only a card's number: over ${ranges} ranges, ${cards} cards — every card there, in order, with the whole's words; ${shifted} of them carry their run's number one higher (the plant formed)`, bad.slice(0, 6));
}

console.log('§6b THE COUNT OF A NAME: a message that speaks, calls and speaks again is two cards, the second «.1», whatever its name hashes to');
{
  // the stand-ins above hold one message that speaks again behind other lines, and its name has a hash without the top bit: the table was right for it by chance
  const c = maker(), again = [], N = 24, mid = (i) => `msg_e4f00000${String(i).padStart(2, '0')}`, fnv32 = (s) => { let h = 0x811c9dc5; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; return h; };
  for (let i = 0; i < N; i++) { c.person(`ask ${i}`); c.said(mid(i), text(`I look ${i}.`)); c.said(mid(i), call(`toolu_${mid(i)}`, `echo ${i}`)); c.result(`toolu_${mid(i)}`, `${i}`); again.push(c.said(mid(i), text(`It says ${i}.`))); }
  const L = c.recs.map(J), E = entriesOf(L), W = wholeOf(L), whole = again.map((l) => wholeIn(W, l, l + 1).map((m) => m.id).join()), top = again.map((l, i) => i).filter((i) => fnv32(`m:${mid(i)}`) >= 2 ** 31), all = again.map((l, i) => i);
  const read1 = (HP) => {
    const p = HP.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 1 }).feed(E).finish(), at = (k) => E[k] || null, own = new Set(p.mm.messages.map((m) => m.id));
    return { pass: all.filter((i) => !own.has(whole[i])), range: all.filter((i) => HP.rangeAt(p, at, again[i], again[i] + 1).messages.map((m) => m.id).join() !== whole[i]), seed: all.filter((i) => J(HP.seedAt(p, at, again[i], again[i] + 1).counts) !== J([[`m:${mid(i)}`, 1]])) };
  };
  const Mod6 = require('module'), file6 = path.join(REPO, 'src/history-pass.js'), signed = new Mod6(file6, null); signed.filename = file6; signed.paths = Mod6._nodeModulePaths(path.dirname(file6));
  signed._compile(anchored(read('src/history-pass.js'), '(fnv(k, 0x811c9dc5) & HASH_MASK) >>> 0', 'fnv(k, 0x811c9dc5) & HASH_MASK', '§6b the mask\'s signed number'), file6);   // stale-pins: kept — the red copy's own text
  const g = read1(PASS), r = read1(signed.exports), lost = J({ pass: top, range: top, seed: top });
  ok(whole.every((id, i) => id === `${PREFIX}:m:${mid(i)}.1`) && top.length > 5 && top.length < N - 5 && J(g) === J({ pass: [], range: [], seed: [] }),
    `${N} such messages, ${top.length} with the top bit in their hash: the pass, a range that begins at the second card and the seed of a list that begins there all name it as the whole does`, g);
  ok(J(r) === lost, `RED (the mask's signed number, as released): each of those ${top.length} is counted 0 on all three, so its second card takes the first one's name`, r);
  ok(PASS.keptParse(require('node:v8').serialize({ v: 1 })).bad === 'version', 'a state kept on disk with the older counts is dropped: the file is walked anew once');
}

console.log('§5 the replicated slab is E1\'s own (src/transcript-service.js gapSlabAt, its lines pinned)');
{
  const TS = read('src/transcript-service.js');
  const i = TS.indexOf('  async function gapSlabAt('), body = i < 0 ? '' : TS.slice(i, TS.indexOf('\n  async function ', i + 10));
  const lines = [
    'records = records.filter((rec) => !isSubagentMessage(rec));',
    'const lineOf = (rec, dflt) => (rec && Number.isFinite(rec.__line) ? rec.__line : dflt);',
    'const lead = SEAM.leadingRun(records, { runs: runsIn(norm(ref)) });',
    'if (lead.n && (snapEnd || lead.whole)) {',
    'above = await beganAbove(ref, fp, fromLine, lead.key);',
    'if (!above) Object.assign(lead, { n: 0, whole: false });',
    'if (lead.whole) runCut = { key: lead.key, line: fromLine };',
    'else if (lead.n) { records = records.slice(lead.n); from = lineOf(records[0], fromLine); }',
    'const mm = createMessageManager(r.backend, prefix, { threadId: r.sessionId });',
    'let messages = mm.tail(mm.total);',
    'for (const x of exits) id = SEAM.exitId(id, prefix, x.key, x.line);',
  ];
  const missing = lines.filter((l) => !body.includes(l));
  const CX = read('src/adapters/codex.js');
  ok(body.length > 0 && missing.length === 0 && /rec\.__line = curLine; records\.push\(rec\);/.test(CX),
    `the slab's ${lines.length} lines stand in gapSlabAt as replicated here, and the reader tags each record with its line (codex.js)`, missing);
}

console.log('§11 THE ROUTE\'s ROAD (src/transcript-service.js gapSlabAt with `ranges` — one door; src/routes/sessions.js by rangeRoad)');
{
  const SS = require(path.join(REPO, 'src/session-store.js'));
  const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), MMm = require(path.join(REPO, 'src/message-manager.js')), TW = require(path.join(REPO, 'src/transcript-worker.js'));
  const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const ref = { backend: 'claude', sessionId: SID, cwd: HOME };
  const slab = (fp, a, b, o = {}) => svc.gapSlabAt(ref, fp, a, b, { prefix: PREFIX, ranges: true, ...o });
  const real = CX.transcriptConvertAsync, prevGet = MMm.MessageManager.getSetting, asks = [];
  const K = `${PREFIX}:m:msg_e4k0000001`, O = `${PREFIX}:m:msg_e4k0000002`;
  try {
    MMm.MessageManager.getSetting = (k) => (k === 'chat.hideEmptyHooks' ? false : undefined);
    CX.transcriptConvertAsync = async (fp, backend, q) => { asks.push({ backend, q }); return { messages: [{ id: K, role: 'assistant' }, { id: `${K}.1`, role: 'assistant' }, { id: O, role: 'assistant' }], from: q.a + 1, to: q.b }; };
    const un = await slab(A.fp, 10, 20, { cutKey: 'm:msg_e4k0000001', seeded: false });
    const se = await slab(A.fp, 10, 20, { cutKey: 'm:msg_e4k0000001', seeded: true, snapEnd: true });
    const ids = (x) => (x.messages || []).map((m) => m.id.slice(PREFIX.length));
    ok(un.cards === 'range' && J(ids(un)) === J([':m:msg_e4k0000001@L11', ':m:msg_e4k0000001@L11.1', ':m:msg_e4k0000002']) && J(ids(se)) === J([':m:msg_e4k0000001', ':m:msg_e4k0000001.1', ':m:msg_e4k0000002']) && un.fromLine === 11 && un.toLine === 20,
      `an UNSEEDED resident: the range's cards of the stamp's key take E1's exit (${ids(un).slice(0, 2).join(', ')}), the rest the whole's ids; a SEEDED one: none renamed (${ids(se).slice(0, 2).join(', ')}); the lines the lane covered answered (${un.fromLine}–${un.toLine}), said «${un.cards}»`, { un: ids(un), se: ids(se) });
    const q0 = asks[0] && asks[0].q, q1 = asks[1] && asks[1].q;
    ok(!!q0 && q0.kind === 'range' && q0.a === 10 && q0.b === 20 && q0.maxBytes === 4 * 1024 * 1024 && q0.prefix === PREFIX && q0.threadId === SID && Array.isArray(q0.sent) && q0.hideEmptyHooks === false && !q0.down && q1.down === true && asks[0].backend === 'claude',
      `the lane is asked with the hub's own inputs: the sent rows (${q0 && Array.isArray(q0.sent) ? q0.sent.length : '?'} rows), chat.hideEmptyHooks as the hub reads it (${q0 && q0.hideEmptyHooks}), 4 MiB a page, the conversation's prefix and thread; a downward read says so`, asks.map((a) => a.q));
    const n0 = asks.length; let devErr = null; try { await slab('\u0000device:box', 10, 20); } catch (e) { devErr = e; }
    ok(!!devErr && devErr.code === 'device-unreachable' && asks.length === n0, `a paired machine's file asks no lane: E1's device road answers (here no machine answers — its refusal by name, ${devErr && devErr.code})`);
    const copy = await svc.gapSlabAt({ ...ref, host: 'box' }, A.fp, 10, 20, { prefix: PREFIX, ranges: true });   // the same file as asks[0]'s, held here as that machine's copy
    ok(copy.cards === 'device' && copy.messages.length > 0 && asks.length === n0 && n0 > 0, `…nor does the hub's own copy of a paired machine's file (its list has no stamp): E1's slab, said «${copy.cards}», while this machine's own file asked the lane`, { cards: copy.cards, n: (copy.messages || []).length, asks: asks.length - n0 });
    const lane = TW.runOp('convert', { fp: A.fp, backend: 'codex', q: { prefix: PREFIX, threadId: SID, kind: 'range', a: 0, b: 4 }, page: { bytes: 4096, ms: 60000 } }).result;
    CX.transcriptConvertAsync = async () => ({ noPass: 'harness' });
    const cx = await slab(A.fp, 10, 20);
    ok(!!lane && lane.noPass === 'harness' && cx.cards === 'harness' && Array.isArray(cx.messages), `another harness: the LANE says its converter has no pass (${lane && lane.noPass}) — never an id branch in the service; the door answers E1's slab, said «${cx.cards}»`, lane);
    CX.transcriptConvertAsync = () => new Promise(() => { });
    const late = await slab(A.fp, 10, 20, { rangeWaitMs: 40 });
    ok(late.cards === 'late' && Array.isArray(late.messages), `a pass that does not answer within its wait is not waited for: E1's slab, said «${late.cards}» (the pass goes on)`, { cards: late.cards });
    require(path.join(REPO, 'src/transcript-service.js'))._walksForTest.reset();   // the stand-in lane above never answers: its driver is forgotten before the next leg
    CX.transcriptConvertAsync = async () => { throw Object.assign(new Error('EACCES: permission denied, open'), { code: 'EACCES' }); };
    let caught = null; try { await slab(A.fp, 10, 20); } catch (e) { caught = e; }
    CX.transcriptConvertAsync = async () => { throw Object.assign(new Error('the transcript reader is restarting'), { code: 'transcript_reader_restarting' }); };
    let caught2 = null; try { await slab(A.fp, 10, 20); } catch (e) { caught2 = e; }
    ok(!!caught && caught.code === 'transcript-unreadable' && !!caught2 && caught2.code === 'transcript_reader_restarting', `a lane read that fails is E1's cause by name (${caught && caught.code}); the reader's refusal stays the reader's (${caught2 && caught2.code})`);
    CX.transcriptConvertAsync = async () => { throw new Error('unknown safeFs lane: convert'); };
    const laneFail = await slab(A.fp, 10, 20);
    ok(laneFail.cards === 'lane' && Array.isArray(laneFail.messages) && laneFail.messages.length > 0, `the LANE's own fault (a worker gone, a lane missing) is never «could not be read»: the older page is E1's slab, said «${laneFail.cards}» (${laneFail.messages.length} cards)`);
    const n1 = asks.length, off = await svc.gapSlabAt(ref, A.fp, 10, 20, { prefix: PREFIX });
    ok(!('cards' in off) && asks.length === n1 && Array.isArray(off.messages), 'without `ranges` (an unseeded list\'s page): no lane ask and no word added by the door — E1\'s answer as it stood');
  } finally { CX.transcriptConvertAsync = real; MMm.MessageManager.getSetting = prevGet; }
  const R = read('src/routes/sessions.js');
  const TSs = read('src/transcript-service.js');
  ok(!/rangeCardsOn|rangeOn\b|history\.rangeCards/.test(R + TSs) && /const road = createTranscriptService\.rangeRoad\(\{ backend: ref\.backend, host: ref\.host \|\| null, stamp: seam\.stamp, ceilLine: gap \? gap\.tailStartLine : null \}\);/.test(R) && R.includes('...road.opts') && /\.\.\.\(slab\.cards \? \{ cards: slab\.cards \} : road\.cards \? \{ cards: road\.cards \} : \{\}\) \}\);/.test(R),
    'the route: ONE door (gapSlabAt), its road by ONE decision (rangeRoad: what the list is, never a setting: 主开发 r17789) — the range where the harness has a pass and the file is this machine\'s, but for an unseeded resident, which takes E1 for every older page of its load, said «unseeded» (E4 line 8, 主开发 r9600)');
}

console.log('§12 THE REBUILD TAKES A SEED OF ITS OWN STAMP — and a seed rides only a shown attach: the live window\'s rebuild and a view\'s conversion, each asked within its bound (主开发 r9600 line 7; r9089: no act of its own ever seeds a resident)');
{
  const NZ = require(path.join(REPO, 'src/normalizers.js')), SS = require(path.join(REPO, 'src/session-store.js'));
  // THE REBUILD: a seed taken for its stamp numbers the resident as the whole does; a seed of another stamp is not taken
  const En = entriesOf(A.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En.filter(Boolean)), n = A.L.length;
  const L = runStarts(A.L).filter((k) => k > 0)[4], st = fs.statSync(A.fp);
  const stampOf = (byte) => ({ ino: st.ino, dev: st.dev, byte, skipped: L, runCut: null });
  const stamped = (stamp) => { const sm = Object.create(SS.SessionMessages.prototype); sm._all = A.L.slice(L).map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r)); sm._display = sm._all.slice(); sm._ensureParsed = () => { }; sm._residentStart = stamp; return sm.raw(); };
  const seed = { ...PASS.seedAt(P, (k) => En[k] || null, L, n), byte: En[L].start, ino: st.ino };
  const rebuilt = async (sd) => { const session = { backend: 'claude', claudeSessionId: SID, cwd: HOME, buffer: '', mode: 'chat' }; await NZ.rebuildHistory(session, PREFIX, stamped(stampOf(En[L].start)), sd ? { seed: sd } : {}); return session; };
  const good = await rebuilt(seed), other = await rebuilt({ ...seed, byte: seed.byte + 1 }), none = await rebuilt(null);
  const cardsOf = (s) => s._normalizer.messages.filter((m) => !HUB_ONLY.test(m.id));
  const d = compare(wholeIn(A.W, L, n), cardsOf(good)), dOther = compare(wholeIn(A.W, L, n), cardsOf(other)), dNone = compare(wholeIn(A.W, L, n), cardsOf(none));
  ok(d.length === 0 && good._residentStart.seeded === true && seed.turnIndex > 0, `a rebuild handed the seed of its stamp (line ${L}, turn ${seed.turnIndex}) draws the whole's cards from there and says it is seeded`, d.slice(0, 3));
  ok(dOther.length > 0 && !other._residentStart.seeded && dNone.length > 0 && !none._residentStart.seeded, `RED: a seed taken for another byte is not applied (${dOther.length} differences, unseeded), nor is none (${dNone.length})`);
  // NO ROAD SEEDS A RESIDENT (r9089): no rebuild is handed a seed anywhere in the tree; a page socket's close asks nothing of the history
  const srcs = ['src/ws-handler.js', 'src/normalizers.js', 'src/server/history-release.js', 'src/transcript-service.js', 'src/routes/sessions.js'].map((f) => [f, read(f)]);
  // each CALL of rebuildHistory (never its definition: «function rebuildHistory(…, seed = null)»), its own arguments read to their closing paren
  const callsOf = (t) => { const out = []; let i = -1; while ((i = t.indexOf('rebuildHistory(', i + 1)) >= 0) { if (t.slice(Math.max(0, i - 9), i) === 'function ') continue; let d = 0, k = i + 'rebuildHistory'.length; for (; k < t.length; k++) { if (t[k] === '(') d++; else if (t[k] === ')' && --d === 0) break; } out.push(t.slice(i, k + 1)); } return out; };
  const calls = srcs.flatMap(([f, t]) => callsOf(t).map((c) => [f, c]));
  const seededCall = calls.filter(([, c]) => /\bseed\b/.test(c)).map(([f]) => f);
  const WSs = read('src/ws-handler.js'), closeBlock = WSs.slice(WSs.indexOf("ws.on('close', () => {"), WSs.indexOf("ws.on('close', () => {") + 1200);
  ok(calls.length >= 3 && seededCall.length === 1 && seededCall[0] === 'src/ws-handler.js' && /\.\.\.\(attachSeedAsk && attachSeedAsk\.seed \? \{ seed: attachSeedAsk\.seed \} : \{\}\)/.test(calls.find(([, c]) => /\bseed\b/.test(c))[1]) && callsOf('function rebuildHistory(a, { seed = null } = {}) { } x.rebuildHistory(s, id, r, { seed })').length === 1 && !fs.existsSync(path.join(REPO, 'src/server/history-reseed.js')) && !/reseed|rebuildHistory/i.test(closeBlock) && !/residentSeed/.test(read('src/transcript-service.js'))
    && /const viewSeedAsk = data\.seen === true \? await require\('\.\/transcript-service'\)\.attachSeed\(\{[^\n]*stamp: require\('\.\/session-store'\)\.residentStartOf\(sm\.raw\(\)\) \}\)\.catch\(\(\) => null\) : null;/.test(WSs)
    && WSs.includes("const viewStamp = require('./transcript-service').seedView(mm, viewSeedAsk && viewSeedAsk.seed, sm._residentStart || null);") && !/\.applySeed\(/.test(WSs) && WSs.includes('noteViewStamp(data.sessionId, backendSessionId, viewStamp, own, still)'),
    `ONE road hands a rebuild a seed — the shown attach's, its seed asked within the bound; and a VIEW's conversion takes one the same way (its seed asked only for a shown view, taken only for its own stamp's byte and file: transcript-service seedView, driven in §26) (${calls.length} calls read: ${seededCall.join(', ') || 'none'} with one; the reader finds a planted one), the background reseed is gone, and a page socket's close rebuilds nothing (a dropped socket is never «nobody looks»)`);
}


console.log('§13 THE PAGE\'s REPLACE-IN-PLACE RULE (the ten lines §4 find 11; src/lib/history-causes.js slabCardsToReplace, src/lib/chat-view-seek.js)');
{
  const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
  // the far result: A's call drawn first by E1's slab (pending: its result lies on a later page), then the range's copy of it (complete)
  const call = `${PREFIX}:t:toolu_e4a00000fa`, from = A.mark.farCall - 2, to = A.mark.farCall + 1;
  const slabCard = e1Slab(A.L, from, to).messages.find((m) => m.id === call), En = entriesOf(A.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En.filter(Boolean));
  const rangeCard = PASS.rangeAt(P, (k) => En[k] || null, from, to).messages.find((m) => m.id === call);
  const drawn = new Map([[call, HC.cardMark(slabCard || {})]]);
  const swap = HC.slabCardsToReplace([rangeCard], drawn), same = HC.slabCardsToReplace([slabCard], drawn), fresh = HC.slabCardsToReplace([rangeCard], new Map());
  ok(!!slabCard && !!rangeCard && slabCard.status === 'pending' && rangeCard.status === 'complete' && swap.length === 1 && swap[0] === rangeCard && same.length === 0 && fresh.length === 0,
    `a held older card whose new copy differs is replaced in place (${slabCard && slabCard.status} → ${rangeCard && rangeCard.status}); the same copy again is not (${same.length}); a card the page does not hold is drawn, not replaced (${fresh.length})`, { slab: slabCard && slabCard.status, range: rangeCard && rangeCard.status });
  const SKs = read('src/lib/chat-view-seek.js');
  const iRep = SKs.indexOf('for (const msg of slabCardsToReplace(msgs, drawn, { lines: '), iIns = SKs.indexOf('const insRef = markerEl._gapAnchor && markerEl._gapAnchor.parentNode === this._messageList');
  const gapHeld = HC.slabCardsToDraw([{ id: 'gap:t:toolu_e4gap0000001' }], new Set(['gap:t:toolu_e4gap0000001'])).length;   // E1's rule: a «gap:» id is drawn again
  ok(gapHeld === 1 && /if \(msg && msg\.id != null && replacedIds\.has\(String\(msg\.id\)\)\) continue;/.test(SKs) && /el = old && old\.isConnected \? this\._redrawGapCard\(old, msg, \{ mark: cardMark\(msg\) \}\) : null;\s+if \(!el\) continue;\s+replacedIds\.add\(String\(msg\.id\)\);/.test(SKs),
    `a card replaced in place is never drawn again — E1's draw rule draws a held «gap:» id again (${gapHeld}), so the page skips what it replaced (the scene's find: two far cards in a history view)`);
  ok(iRep > 0 && iIns > iRep && /if \(this\._seekSentinel\?\._gapAnchor === old\) this\._seekSentinel\._gapAnchor = el;/.test(SKs) && /if \(reader && reader\.el === old\) reader\.el = el;/.test(SKs) && /if \(opens\[i\]\) d\.open = true;/.test(SKs) && /el\.dataset\.gapId = msg\.id; el\._gapMark = cardMark\(msg\); \}/.test(SKs) && /^\d+:[0-9a-f]+$/.test(HC.cardMark(rangeCard || {})),
    'the page: a range\'s answer replaces the older cards it drew whose copy differs (in place) BEFORE the place to insert is taken (the anchor and the reader\'s card follow the new element, an open part stays open); each drawn card keeps a short mark of its copy, never its whole content');
}

console.log('§14 THE MEMORY CENSUS ROW (主开发 r8154): the convert lane\'s counted bytes, against the one budget of 64 MiB');
{
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), CX = require(path.join(REPO, 'src/adapters/codex.js')), WM = require(path.join(REPO, 'src/worker-memory.js')), MC = require(path.join(REPO, 'src/memory-census.js'));
  CX._passesForTest().clear(); CX._overForTest().clear();
  const none = CX.convertCounted();
  for (let g = 0; g < 400; g++) { const x = TW.runOp('convert', { fp: A.fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'pass' }, page: { bytes: 4096, ms: 60000 } }).result; if (!(x && x.__foldMore)) break; }
  const row = CX.convertCounted(), st = TW.runOp('convert', { fp: A.fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'status' } }).result;
  ok(none === null && !!row && row.count === 1 && row.bytes === st.bytes && row.ceiling === 64 * 1024 * 1024 && row.name === 'convert passes', `the lane's row: ${row && row.count} ${row && row.unit}, ${row && row.bytes} bytes counted (its status: ${st && st.bytes}), ceiling ${row && row.ceiling}; none held: no row`, { none, row, st });
  // the worker's memory answer carries it; the census keeps it on that worker's row and says it in the hour's line
  let answered = null; const port = { postMessage: (m) => { answered = m; } };
  WM.setCounted(() => CX.convertCounted()); WM.answerMemory({ op: WM.MEMORY_OP, id: 7 }, port); WM.setCounted(null);
  const c = MC.memoryCensus({ main: { rss: 1 << 30, heapTotal: 1 << 26, heapUsed: 1 << 25 }, workers: [{ name: 'transcript#3', mem: answered && answered.mem }] });
  const rows = MC.censusRows(c), w = rows && rows.workers[0];
  ok(!!answered && !!answered.mem && !!answered.mem.counted && answered.mem.counted.bytes === row.bytes && !!w && !!w.counted && w.counted.bytes === row.bytes && /; in the workers: transcript#3 convert passes [\d.]+\/64 MB \(1 pass\)/.test(MC.cachesText(c)),
    `the worker's memory answer carries the row; the census keeps it on that worker (${w && w.counted && w.counted.bytes} bytes) and the hour's line says it («${MC.cachesText(c).trim()}»)`, { counted: answered && answered.mem && answered.mem.counted, line: MC.cachesText(c) });
  const SRs = read('src/lib/sidebar-rail.js'), TWs = read('src/transcript-worker.js');
  ok(/w\.counted \? tr\(MEMORY_WORDS\.countedRow, \{ n: w\.counted\.count, size: fmt\(w\.counted\.bytes\)/.test(SRs) && /setCounted\(\(\) => \{ const C = require\.cache\[require\.resolve\('\.\/adapters\/codex'\)\] \? _codex\(\) : null;/.test(TWs),
    'the System window draws it on the worker\'s row; the transcript worker hands it (none before its lane loaded the converter)');
  CX._passesForTest().clear();
}

console.log('§15 THE PASS THINS ITS CHECKPOINTS (src/history-pass.js thin): every other goes, the spacing doubles, every range the whole\'s');
{
  for (const St of [A, D]) {
    const En = entriesOf(St.L), P = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 256 }).feed(En.filter(Boolean)).finish(), n0 = P.checkpoints.length;
    const f1 = P.thin(), n1 = P.checkpoints.length, f2 = P.thin(), n2 = P.checkpoints.length;
    const bad = [];
    for (const [a, b] of rangesAt(St.L, runStarts(St.L), Math.ceil(fs.statSync(St.fp).size / 5))) {
      let d = compare(wholeIn(St.W, a, b), PASS.rangeAt(P, (k) => En[k] || null, a, b).messages.filter((m) => !HUB_ONLY.test(m.id)));
      if (St === D && b <= D.mark.cut) d = d.filter((y) => y.id !== `${PREFIX}:t:toolu_e4d000000dup`);   // stage 2b's, as in §7
      if (d.length) bad.push({ at: `${a}–${b}`, d: d.slice(0, 2) });
    }
    ok(n0 >= 6 && n1 === Math.ceil(n0 / 2) && n2 === Math.ceil(n1 / 2) && f1 > 0 && f2 > 0 && P.every === 1024 && P.checkpoints[0].line === 0 && bad.length === 0,
      `${St.name}: ${n0} checkpoints thinned to ${n1}, then ${n2} (${f1 + f2} bytes let go; the spacing ${P.every} B), the first kept — every range still the whole's`, bad.slice(0, 2));
  }
}

console.log('§16 PAST THE BUDGET (主开发 r8943 (A)): the pass stopped and its conversation said by name; the late page said, the next one the range\'s; the System window counts them');
{
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), CX = require(path.join(REPO, 'src/adapters/codex.js')), MC = require(path.join(REPO, 'src/memory-census.js'));
  const HC = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
  const PG = { bytes: 4096, ms: 60000 };
  const ask = (fp, q) => { let x = null, pages = 0; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, ...q }, page: PG }).result; if (x && x.__foldMore) { pages++; continue; } break; } return { x, pages }; };
  const fp3 = path.join(HOME, 'a-over.jsonl'); fs.writeFileSync(fp3, A.L.join('\n') + '\n');
  const P = CX._passesForTest(4096, 512); P.clear(); CX._overForTest().clear();
  const first = ask(fp3, { kind: 'pass' }), held = P.size, row = CX.convertCounted(), again = ask(fp3, { kind: 'range', a: 0, b: 10 });
  ok(!!first.x && first.x.overBudget === true && held === 0 && !!row && row.over === 1 && !!again.x && again.x.overBudget === true && again.pages === 0,
    `a pass that cannot fit its budget (4096 bytes) even thinned is STOPPED: its memory let go (${held} passes held), the file remembered (${row && row.over} over), a later range answered «over-budget» at once (${again.pages} pages walked)`, { first: first.x, row, again: again.x });
  CX._passesForTest(null, null); fs.writeFileSync(fp3 + '.new', C.L.join('\n') + '\n'); fs.renameSync(fp3 + '.new', fp3);
  const after = ask(fp3, { kind: 'pass' }), row2 = CX.convertCounted();
  ok(!!after.x && after.x.done === true && !after.x.overBudget && !!row2 && row2.over === 0, `a file replaced under its name walks again, under the stated 64 MiB (done at line ${after.x && after.x.at}; over ${row2 && row2.over})`, { after: after.x, row2 });
  P.clear(); CX._overForTest().clear();
  // the service's word, and THE LATE PAGE with the wait PLACED (a delay in this process, no load): the walk answers 80 ms after a 30 ms wait
  const SS = require(path.join(REPO, 'src/session-store.js')), { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
  const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), hosts: null }), ref = { backend: 'claude', sessionId: SID, cwd: HOME };
  const real = CX.transcriptConvertAsync, card = { id: `${PREFIX}:m:msg_e4late0001`, role: 'assistant' };
  let calls = 0;
  try {
    CX.transcriptConvertAsync = async () => ({ overBudget: true });
    const ob = await svc.gapSlabAt(ref, A.fp, 10, 20, { prefix: PREFIX, ranges: true });
    CX.transcriptConvertAsync = (fp, b, q) => { calls++; return calls === 1 ? new Promise((r) => setTimeout(() => r({ messages: [card], from: q.a, to: q.b }), 80)) : Promise.resolve({ messages: [card], from: q.a, to: q.b }); };
    const l1 = await svc.gapSlabAt(ref, A.fp, 10, 20, { prefix: PREFIX, ranges: true, rangeWaitMs: 30 });
    await new Promise((r) => setTimeout(r, 100));
    const l2 = await svc.gapSlabAt(ref, A.fp, 0, 10, { prefix: PREFIX, ranges: true, rangeWaitMs: 30 });
    ok(ob.cards === 'over-budget' && l1.cards === 'late' && l2.cards === 'range' && l2.messages.length === 1 && l2.messages[0].id === card.id,
      `the door's words: past the budget «${ob.cards}» (E1's slab); the wait placed in this process — the first page «${l1.cards}», the page after it «${l2.cards}» (${l2.messages ? l2.messages.length : 0} card)`, { ob: ob.cards, l1: l1.cards, l2: l2.cards });
  } finally { CX.transcriptConvertAsync = real; }
  // THE PAGE says it in plain words, once a window for each cause, where those older pages begin
  const wo = HC.rangeNoteWords('over-budget'), wl = HC.rangeNoteWords('late');
  const wn = HC.rangeNoteWords('lane');
  ok(/too large/.test(wo) && /page by page/.test(wo) && /still being read/.test(wl) && !/drawn in full/.test(wl) && /could not be read as a whole/.test(wn) && [wo, wl, wn].every((w) => / a subagent or workflow whose end is on a later page may show as still running\.$/.test(w)) && HC.rangeNoteWords('range') === null && HC.rangeNoteWords('device') === null && HC.rangeNoteWords(undefined) === null,
    `the page's sentences: «${wo}» · «${wl}» · «${wn}» (the late one promises nothing of the next page; what such a page may leave unsaid is the end of a helper: a tool's result it asks for by itself, 主开发 r16782); a range, a paired machine's slab, an older hub's answer: none`);
  const SKs = read('src/lib/chat-view-seek.js');
  ok(HC.rangeNoteOnce('over-budget') && HC.rangeNoteOnce('unseeded') && HC.rangeNoteOnce('late') && !HC.rangeNoteOnce('lane') && /const saidOnce = rangeNoteOnce\(data && data\.cards\) && !!this\._messageList\.querySelector\(`\.chat-range-note\[data-range-note="\$\{data\.cards\}"\]`\);/.test(SKs) && /if \(words && !saidOnce\) \{/.test(SKs) && /this\._messageList\.insertBefore\(note, insRef\);/.test(SKs),
    'the page draws the sentence where the page it came with begins: past the budget, in a list opened before its older part had been read, and where the walk is still on its way, once among the drawn pages; a lane-failed page at each such page');
  // THE SYSTEM WINDOW counts the conversations past the budget
  const c = MC.memoryCensus({ main: { rss: 1 << 30, heapTotal: 1 << 26, heapUsed: 1 << 25 }, workers: [{ name: 'transcript#2', mem: { heapTotal: 1 << 24, heapUsed: 1 << 23, counted: { name: 'convert passes', bytes: 1 << 20, count: 1, unit: 'pass', ceiling: 64 << 20, over: 2 } } }] });
  const wr = MC.censusRows(c).workers[0], SRs = read('src/lib/sidebar-rail.js');
  ok(!!wr.counted && wr.counted.over === 2 && /2 conversations past it/.test(MC.cachesText(c)) && /w\.counted && w\.counted\.over \? tr\(MEMORY_WORDS\.countedOver, \{ n: w\.counted\.over \}\)/.test(SRs) && /tr\(MEMORY_WORDS\.countedRow, \{ n: w\.counted\.count/.test(SRs) && /\{n\}/.test(MC.WORDS.countedOver) && /\{size\}/.test(MC.WORDS.countedRow),
    `the System window's worker row names how many conversations stand over the budget (${wr.counted && wr.counted.over}); the hour's line says it («${MC.cachesText(c).trim()}»)`);
}

console.log('§17 THE LANE EXISTS IN THE POOL (src/safe-fs.js LANES; the heavy read at ec3237172 found every range refused «unknown safeFs lane: convert»)');
{
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
  const pool = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneOpts: { convert: { hungMs: 0 } } });
  let lane = null, err = null;
  try { lane = pool.lane('convert'); } catch (e) { err = e; }
  const CXs = read('src/adapters/codex.js');
  ok(!err && !!lane && lane.name === 'transcript-convert' && /laneFor: \(op, p\) => \(op === 'convert' \? 'convert' :/.test(CXs), `the transcript pool opens its lane 'convert' (${lane ? lane.name : err && err.message}), and the convert op is sent there`);
  try { pool.close(); } catch { }
}

console.log('§18 THE ROUND (主开发 r9089 (1)–(4)): whole lines only, one walk a file, the bound counts what it holds, no words twice at the seam');
{
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), CX = require(path.join(REPO, 'src/adapters/codex.js')), SP = require(path.join(REPO, 'src/sent-provenance.js'));
  const PG = { bytes: 4096, ms: 60000 };
  const ask = (fp, q) => { let x = null; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, ...q }, page: PG }).result; if (!(x && x.__foldMore)) break; } return x; };
  CX._passesForTest(null, null).clear(); CX._overForTest().clear();
  // (1) A LAST LINE CUT IN HALF (its writer still writing it), then whole: the walk stops before it and feeds it whole
  const fpH = path.join(HOME, 'a-half.jsonl'), full = A.L.join('\n') + '\n', last = A.L[A.L.length - 1], cut = full.length - 1 - Math.floor(last.length / 2);
  fs.writeFileSync(fpH, full.slice(0, cut));
  const w1 = ask(fpH, { kind: 'pass' });
  fs.appendFileSync(fpH, full.slice(cut));
  const w2 = ask(fpH, { kind: 'pass' }), n = A.L.length, a0 = runStarts(A.L).filter((k) => k < n - 1).pop();
  const lane = (ask(fpH, { kind: 'range', a: a0, b: n }).messages || []).filter((m) => !HUB_ONLY.test(m.id));
  const dHalf = compare(wholeIn(A.W, a0, n), lane).filter((y) => !(y.kind === 'field' && y.field === 'status'));   // the file's end is the resident's (as §8)
  // RED: the walk that went past the half line for good (the line fed as a broken record, then never again)
  const En = entriesOf(A.L), PR = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En.filter((e, k) => e && k !== n - 1)).finish();
  const dRed = compare(wholeIn(A.W, a0, n), PASS.rangeAt(PR, (k) => (k === n - 1 ? null : En[k] || null), a0, n).messages.filter((m) => !HUB_ONLY.test(m.id)));
  ok(!!w1 && w1.done === false && w1.at === n - 1 && !!w2 && w2.done === true && w2.at === n && dHalf.length === 0 && dRed.length > 0,
    `a last line cut in half: the walk stops before it (at ${w1 && w1.at} of ${n}, not done), then feeds it whole (at ${w2 && w2.at}); the range over it equals the whole — RED (walked past it for good): ${dRed.length} differences`, { w1, w2, dHalf: dHalf.slice(0, 2) });
  // (2) ONE WALK A FILE, PREFIX AND THREAD: a send never starts a walk again; a flipped empty-hooks setting does
  const E = written('e-inputs', convE()), En2 = entriesOf(E.L), lastAt = Date.parse(JSON.parse(E.L[E.L.length - 1]).timestamp);
  const R1 = [], R2 = [SP.rowOf('a message sent after every record of the file', 'typed', lastAt + 60000)];
  CX._passesForTest(null, null).clear();
  const w0 = CX._walksForTest();
  const r1 = ask(E.fp, { kind: 'range', a: 0, b: 4, sent: R1 }), r2 = ask(E.fp, { kind: 'range', a: 0, b: 4, sent: R2 }), wSend = CX._walksForTest() - w0;
  const r3 = ask(E.fp, { kind: 'range', a: 0, b: 4, sent: R2, hideEmptyHooks: false }), wFlip = CX._walksForTest() - w0;
  const W2 = PASS.withInputs({ sent: R2, hideEmptyHooks: true }, () => wholeOf(E.L));
  const dSend = compare(wholeIn(W2, 0, 4), (r2.messages || []).filter((m) => !HUB_ONLY.test(m.id)));
  ok(wSend === 1 && wFlip === 2 && dSend.length === 0 && PASS.inputsSig({ sent: R1 }) !== PASS.inputsSig({ sent: R2 }) && Array.isArray(r1.messages) && Array.isArray(r3.messages),
    `a new sent row is handed to the one walk (walks: ${wSend}, its range still the whole's — RED: the rows' mark changed, «${PASS.inputsSig({ sent: R1 })}» → «${PASS.inputsSig({ sent: R2 })}», which started a walk before); the empty-hooks setting flipped starts it again (walks: ${wFlip})`, { wSend, wFlip, dSend: dSend.slice(0, 2) });
  // (3) THE BOUND COUNTS WHAT IS HELD: a window card's content, never a flat figure a card
  const big = maker(); big.person('one big result'); big.said('msg_e4big0000001', call('toolu_e4big0000001', 'cat big'));
  big.result('toolu_e4big0000001', 'x'.repeat(1 << 20)); big.said('msg_e4big0000002', text('Read it.'));
  const B = written('big-result', big);
  CX._passesForTest(null, null).clear();
  ask(B.fp, { kind: 'pass' });
  const stB = TW.runOp('convert', { fp: B.fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'status' } }).result;
  ok(!!stB && stB.bytes >= 2 * (1 << 20), `a walk holding a card of a 1 MiB result counts ${stB && stB.bytes} bytes (its content, two bytes a character) — RED: the flat figure a card counted it as ${4 * 2048} bytes`, stB);
  CX._passesForTest(null, null).clear();
  // (4) NO WORDS TWICE AT THE SEAM: a resident whose stamp falls between two text records of one message (A's long answer, step 21 | 22)
  const L4 = A.mark.longRun + 22, a4 = runStarts(A.L).filter((k) => k < A.mark.longRun).pop(), En4 = entriesOf(A.L);
  const P4 = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En4.filter(Boolean)).finish();
  const txt = (m) => (m.content || []).map((b) => (b && b.text) || '').join('');
  const res = createMessageManager('claude', PREFIX, { threadId: SID }); res.convertHistory(A.L.slice(L4).map((l) => JSON.parse(l)));
  const resWords = res.messages.filter((m) => m.role === 'assistant').map(txt).filter(Boolean);
  const seamed = PASS.rangeAt(P4, (k) => En4[k] || null, a4, L4, { ceil: L4 }).messages.map(txt), loose = PASS.rangeAt(P4, (k) => En4[k] || null, a4, L4).messages.map(txt);
  const twice = (words) => words.filter((w) => resWords.includes(w));
  {
    // 主开发 r9225 (the round's must): a JUMP read past the ceiling (b > ceil: the minimap's, a search's, the pages read downward after it)
    // feeds on until its cards freeze — its last message, straddling b, keeps its later words. RED: the form that honoured the ceiling
    // for every range (a copy of src/history-pass.js), which closed that card at b and lost its words in every page
    const Module = require('module');
    const copyOf = (rel, src) => { const file = path.join(REPO, rel); const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
    const HPs = read('src/history-pass.js'), A1 = 'const useCeil = ceil != null && b <= ceil;';
    if (HPs.split(A1).length !== 2) throw new Error('§18 the ceiling red copy: its anchor is not there once');
    const OLD = copyOf('src/history-pass.js', HPs.replace(A1, 'const useCeil = ceil != null;'));
    const P4o = OLD.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(En4.filter(Boolean)).finish();
    // A's long answer: a following text record writes into the streaming card (its text the newest record's), so a range ending at
    // L4 (step 22's line) holds a card the records after it still write — the ceiling below it (the answer's first line)
    const ceil = A.mark.longRun, lastTxt = (r) => { const c = r.messages.filter((m) => !HUB_ONLY.test(m.id)); return c.length ? txt(c[c.length - 1]) : ''; };
    const jump = PASS.rangeAt(P4, (k) => En4[k] || null, a4, L4, { ceil }), old = OLD.rangeAt(P4o, (k) => En4[k] || null, a4, L4, { ceil });
    const want = loose.join('\u0001'), got = jump.messages.map(txt).join('\u0001'), gotOld = old.messages.map(txt).join('\u0001');
    ok(L4 > ceil && got === want && gotOld !== want,
      `a downward range past the ceiling (lines ${a4}–${L4}, the ceiling ${ceil}) whose last message straddles its end draws it as the whole does: its last card «${lastTxt(jump).slice(0, 28)}…» — RED (the ceiling honoured for every range): «${lastTxt(old).slice(0, 28)}…», the words after its end lost`);
  }
  ok(resWords.length > 0 && twice(seamed).length === 0 && twice(loose).length > 0,
    `an unseeded resident beginning between two text records of one message: the range before it never draws the resident's words (${twice(seamed).length} twice) — RED (the range fed past the seam): ${twice(loose).length} card(s) of the resident's words drawn twice («${(twice(loose)[0] || '').slice(0, 40)}»)`);
}

console.log('§19 THE WALK GOES ON AFTER A LATE PAGE (主开发 r9089 (8)): the real lane, the wait placed by its held worker; RED a door that stops the walk when nobody waits');
{
  const Module = require('module');
  const loadCopy = (rel, src) => { const file = path.join(REPO, rel); const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js')), CX = require(path.join(REPO, 'src/adapters/codex.js')), SS = require(path.join(REPO, 'src/session-store.js'));
  const TS_SRC = read('src/transcript-service.js');
  const swap = (src, a, b) => { if (src.split(a).length !== 2) throw new Error(`§19 red copy: the anchor is not there once: ${a.slice(0, 80)}`); return src.replace(a, b); };
  // the red: the door hands the walk a signal it pulls when its wait ends (the walk stops at its next page — nobody waits for it)
  let RED_SRC = swap(TS_SRC, "    const turn = await walkTurn(key, 'page', () => convertAsk(key, fp, r.backend || 'claude', q), { attended: true, deadline: t0 + waitMs });\n",
    "    const stopAtLate = new AbortController(); const turn = await walkTurn(key, 'page', () => convertAsk(key, fp, r.backend || 'claude', q, { signal: stopAtLate.signal }), { attended: true, deadline: t0 + waitMs });\n");
  RED_SRC = swap(RED_SRC, "    const late = new Promise((res) => { timer = setTimeout(() => res(RANGE_LATE), Math.max(0, waitMs - (Date.now() - t0))); });\n",
    "    const late = new Promise((res) => { timer = setTimeout(() => { stopAtLate.abort(); res(RANGE_LATE); }, Math.max(0, waitMs - (Date.now() - t0))); });\n");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const realAsync = CX.transcriptConvertAsync;
  const lateRun = async (TSmod, tag) => {
    const pool = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } } });
    const fpL = path.join(HOME, `a-late-${tag}.jsonl`); fs.writeFileSync(fpL, A.L.join('\n') + '\n');
    let settled = null;
    CX._setTranscriptPoolForTest(pool); CX._setPageForTest({ bytes: 4096, ms: 60000 });
    CX.transcriptConvertAsync = (...a) => { const p = realAsync(...a); p.then((x) => { settled = settled || { ok: true, cards: x && Array.isArray(x.messages) ? x.messages.length : null }; }, (e) => { settled = settled || { ok: false, code: (e && (e.code || e.message)) || String(e) }; }); return p; };
    try {
      const L = pool.lane('convert'), sab = new SharedArrayBuffer(4);
      const held = L.call('__hold', { sab, ms: 20000 }).catch(() => null);
      for (let k = 0; k < 400 && !L.stats().inflight; k++) await sleep(5);
      const svc = TSmod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), hosts: null }), ref = { backend: 'claude', sessionId: SID, cwd: HOME };
      const n = A.L.length, starts = runStarts(A.L), a1 = starts.filter((k) => k < n - 1).pop(), a0 = starts.filter((k) => k < a1).pop();
      const l1 = await svc.gapSlabAt(ref, fpL, a1, n, { prefix: PREFIX, ranges: true, rangeWaitMs: 30 });   // the walk queued behind the held worker: late, placed
      Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); await held;
      for (let k = 0; k < 400 && !settled; k++) await sleep(25);   // the walk's own end: its answer, or its stop
      const st = await L.call('convert', { fp: fpL, backend: 'claude', q: { prefix: PREFIX, threadId: SID, kind: 'status' } }).catch((e) => ({ error: e && e.message }));
      const l2 = await svc.gapSlabAt(ref, fpL, a0, a1, { prefix: PREFIX, ranges: true, rangeWaitMs: 5000 });   // the page above, asked after: no wait placed
      return { l1: l1.cards, settled, st, l2: l2.cards, n };
    } finally { CX.transcriptConvertAsync = realAsync; CX._setPageForTest(null); CX._setTranscriptPoolForTest(null); try { pool.close(); } catch { } }
  };
  const TS = require(path.join(REPO, 'src/transcript-service.js'));
  const g = await lateRun(TS, 'g'), r = await lateRun(loadCopy('src/transcript-service.js', RED_SRC), 'r');
  const goesOn = (x) => x.l1 === 'late' && !!x.settled && x.settled.ok === true && !!x.st && x.st.at === x.n && x.l2 === 'range';
  ok(goesOn(g) && r.l1 === 'late' && !goesOn(r),
    `a late page (its walk queued behind the lane's held worker, the wait 30 ms): «${g.l1}»; the walk went on alone to the file's end (its answer ${g.settled && g.settled.ok ? 'given' : 'not given'}, at line ${g.st && g.st.at} of ${g.n}) and the page above came from it: «${g.l2}» — RED (the door stops the walk when its wait ends): ${JSON.stringify(r.settled)}, at line ${r.st && r.st.at} of ${r.n}, the page above «${r.l2}»`, { g, r });
}

const CX0 = require(path.join(REPO, 'src/adapters/codex.js'));
console.log('§20 THE LINE BOUND (主开发 r9142 (1), (2), (4)): a record past it is never handed to a parse — not by the walk, not by the slab it falls back to; ONE card in its place, the next record drawn');
{
  const TW = require(path.join(REPO, 'src/transcript-worker.js')), CX = require(path.join(REPO, 'src/adapters/codex.js'));
  const PG = { bytes: 4096, ms: 60000 }, B = 64 * 1024;   // the bound handed small for the leg (the product's is CX.LINE_BOUND, 64 MiB)
  const ask = (fp, q) => { let x = null; for (let g = 0; g < 400; g++) { x = TW.runOp('convert', { fp, backend: 'claude', q: { prefix: PREFIX, threadId: SID, ...q }, page: PG }).result; if (!(x && x.__foldMore)) break; } return x; };
  // a record just past the bound, put before one of A's run starts: the records before and after it stay whole
  const rs = runStarts(A.L), k = rs[Math.floor(rs.length / 2)];
  const big = JSON.stringify({ type: 'assistant', message: { id: 'msg_e4bound000001', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'x'.repeat(B) }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'e4e40000-0000-4000-8000-00000000b0b1', timestamp: JSON.parse(A.L[k]).timestamp });
  const LB = [...A.L.slice(0, k), big, ...A.L.slice(k)], fpB = path.join(HOME, 'a-bound.jsonl'); fs.writeFileSync(fpB, LB.join('\n') + '\n');
  const a0 = rs.filter((x) => x < k).pop(), b0 = Math.min(LB.length, k + 8);
  const isNote = (m) => m && m.role === 'system' && m.content && m.content[0] && m.content[0].say === 'record-not-read';
  const walkOf = (bound) => {
    CX._setLineBoundForTest(bound); CX._passesForTest(null, null).clear(); CX._overForTest().clear();
    const P = CX._parsesForTest(); P.n = 0; P.max = 0;
    try {
      const done = ask(fpB, { kind: 'pass' }), r = ask(fpB, { kind: 'range', a: a0, b: b0 });
      return { done, cards: (r && r.messages) || [], max: P.max };
    } finally { CX._setLineBoundForTest(null); CX._passesForTest(null, null).clear(); }
  };
  const slabOf = (bound) => {
    CX._setLineBoundForTest(bound); const P = CX._parsesForTest(); P.n = 0; P.max = 0;
    try {
      const recs = CX.readJsonlLineRange(fpB, a0, b0), mm = createMessageManager('claude', PREFIX, { threadId: SID }); mm.convertHistory(recs);
      return { recs, cards: mm.tail(mm.total), max: P.max };
    } finally { CX._setLineBoundForTest(null); }
  };
  const w = walkOf(B), sl = slabOf(B), wr = walkOf(Infinity), sr = slabOf(Infinity);
  const wn = w.cards.filter(isNote), sn = sl.cards.filter(isNote), after = JSON.parse(A.L[k]);
  const afterDrawn = (cards) => cards.some((m) => (m.content || []).some((b) => typeof b.text === 'string' && typeof after.message.content === 'string' && b.text === after.message.content) || m.uuid === after.uuid);
  ok(!!w.done && w.done.done === true && wn.length === 1 && wn[0].srcLine === k && w.max < B && afterDrawn(w.cards)
     && sn.length === 1 && sl.recs.some((x) => x.subtype === 'vs_record_not_read' && x.__line === k) && sl.max < B && afterDrawn(sl.cards) && wn[0].id === sn[0].id
     && /is not shown here/.test(wn[0].content[0].text) && wn[0].content[0].params.mib === 0.1
     && wr.max >= B && wr.cards.filter(isNote).length === 0 && sr.max >= B && sr.cards.filter(isNote).length === 0,
    `a record of ${Buffer.byteLength(big)} bytes past the bound (${B}) at line ${k}: the walk parsed nothing that long (its longest ${w.max}) and drew ONE card in its place (line ${wn[0] && wn[0].srcLine}, «${wn[0] && wn[0].content[0].text}»), the slab the same card, one id (${wn[0] && sn[0] && wn[0].id === sn[0].id}), the record after it drawn by both — RED (no bound): the walk parsed ${wr.max} characters, the slab ${sr.max}, no card`,
    { w: { max: w.max, notes: wn.length }, s: { max: sl.max, notes: sn.length } });
}
{
  // the turn map's and the cuts' one long-line judge (foldLineJudged) — the same bound: past it the line is unjudged, said by the map's code word
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), B = 64 * 1024;
  const LB = fs.readFileSync(path.join(HOME, 'a-bound.jsonl'), 'utf8').split('\n'), k = LB.findIndex((l) => l.includes('msg_e4bound000001'));
  const start = LB.slice(0, k).reduce((n, l) => n + Buffer.byteLength(l) + 1, 0), end = start + Buffer.byteLength(LB[k]) + 1;
  const judge = (bound) => { CX._setLineBoundForTest(bound); try { return CX.foldLineJudged({ fp: path.join(HOME, 'a-bound.jsonl'), backend: 'claude', line: k, start, end, kind: 'turn' }); } finally { CX._setLineBoundForTest(null); } };
  const jb = judge(B), jr = judge(Infinity);
  ok(k > 0 && !!jb && jb.unjudged === 'line-unjudged' && jb.cand === undefined && !!jr && !jr.unjudged && jr.cand === false,
    `the turn map's long-line judge: a line past the bound is UNJUDGED, never read (${JSON.stringify(jb)}) — RED (no bound): read and judged (${JSON.stringify(jr && { cand: jr.cand, unjudged: jr.unjudged })})`);
}
{
  // r9225 (1): A CODEX CONVERSATION GETS THE SAME CARD — the slab's bound is every harness's; never a hidden «Unknown event»
  const stand = { type: 'system', subtype: 'vs_record_not_read', uuid: 'vsnotread-7-70000000', line: 7, bytes: 70000000 };
  const CMM = createMessageManager('codex', PREFIX, { threadId: SID }); CMM.convertHistory([stand]);
  const LMM = createMessageManager('claude', PREFIX, { threadId: SID }); LMM.convertHistory([{ ...stand }]);
  const noteOf = (mm) => mm.messages.filter((m) => m.role === 'system' && m.content && m.content[0] && m.content[0].say === 'record-not-read');
  const unknownOf = (mm) => mm.messages.filter((m) => m.noticeKind === 'unknown-record' || m.noticeKind === 'unknown-fields' || (m.content || []).some((b) => b && (b.type === 'unknown_record' || b.type === 'unknown_fields')));
  const cn = noteOf(CMM), ln = noteOf(LMM);
  ok(cn.length === 1 && unknownOf(CMM).length === 0 && ln.length === 1 && unknownOf(LMM).length === 0 && JSON.stringify(cn[0].content) === JSON.stringify(ln[0].content) && cn[0].content[0].params.mib === 66.8,
    `the stand-in of a 70 000 000-byte record: the Codex manager draws the same one card as the Claude manager («${cn[0] && cn[0].content[0].text}»), no «Unknown event» card on either (${unknownOf(CMM).length} / ${unknownOf(LMM).length})`);
  // r9225 (2): THE ID COLUMN's VERIFY under the same bound — a candidate past it is unjudged, never read; RED: the bound off, read and matched
  const FO = require(path.join(REPO, 'src/transcript-folds.js')), fpB = path.join(HOME, 'a-bound.jsonl'), LBs = fs.readFileSync(fpB, 'utf8').split('\n');
  const kB = LBs.findIndex((l) => l.includes('msg_e4bound000001')), uB = 'e4e40000-0000-4000-8000-00000000b0b1';
  const ids = (bound) => { FO._setForTest({ line: bound }); try { return FO.create().idLines(fpB, uB); } finally { FO._setForTest({ line: null }); } };
  const ib = ids(64 * 1024), ir = ids(1e12);
  ok(kB > 0 && !ib.includes(kB) && !!ib.unjudged && ib.unjudged.lines.includes(kB) && ir.includes(kB) && FO.LINE_BOUND === CX0.LINE_BOUND && FO.LINE_BOUND === 64 * 1048576,
    `the id column's verify: a candidate line past the bound (line ${kB}) is unjudged, never read (${JSON.stringify(ib.unjudged)}) — RED (the bound off): read and matched (${JSON.stringify(ir)}); ONE constant, ${FO.LINE_BOUND} bytes, the folds' and the reader's`);
}
console.log('§21 THE DEADLINE SAYS WHAT DID NOT ANSWER (主开发 r9142 (6)): the convert lane\'s own words, every other lane as before');
{
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
  const pool = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } }, timeouts: { default: 10000, __hold: 80 } });
  const held = async (L) => { const sab = new SharedArrayBuffer(4); let err = null; try { await L.call('__hold', { sab, ms: 3000 }); } catch (e) { err = e; } Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); return err; };
  let lane = null, main = null, queued = null;
  const keep = setInterval(() => { }, 1000);   // the queue's wait timer is unref'd (as in the hub, whose server keeps the loop): this leg keeps it
  try {
    lane = await held(pool.lane('convert'));
    // r9223 (a): A CALL THAT WAITED in the lane's queue past its wait while no worker ran a call (the deadline above ended the worker;
    // it comes back at the first step, 500 ms) says it waited for a worker — never «storage»: no storage was asked
    try { await pool.lane('convert').call('__hold', { sab: new SharedArrayBuffer(4), ms: 10 }, { waitMs: 60 }); } catch (e) { queued = e; }
    main = await held(pool);
  } finally { try { pool.close(); } catch { } }
  // RED: the release's words for that queue — a copy of src/safe-fs.js with them back, the same scene
  const SFs = read('src/safe-fs.js'), QW = 'new Error(`waited ${+((opts.waitMs || timeoutMs) / 1000).toFixed(2)} s for a worker that never took it — not started; try again in a moment`)';
  const Module = require('module'), sfFile = path.join(REPO, 'src/safe-fs.js'), mOld = new Module(sfFile, null); mOld.filename = sfFile; mOld.paths = Module._nodeModulePaths(path.dirname(sfFile));
  mOld._compile(anchored(SFs, QW, "new Error('Storage not responding (operation timed out).')", 'the release\'s words for a call that waited in a lane\'s queue'), sfFile);
  const poolOld = new mOld.exports.SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } }, timeouts: { default: 10000, __hold: 80 } });
  let queuedOld = null;
  try { await held(poolOld.lane('convert')); try { await poolOld.lane('convert').call('__hold', { sab: new SharedArrayBuffer(4), ms: 10 }, { waitMs: 60 }); } catch (e) { queuedOld = e; } } finally { try { poolOld.close(); } catch { } clearInterval(keep); }
  ok(!!queued && queued.message === 'waited 0.06 s for a worker that never took it — not started; try again in a moment' && !/storage/i.test(queued.message) && queued.status === 503 && queued.safeFsTimeout === true && queued.notTaken === true
     && !!queuedOld && /Storage not responding/.test(queuedOld.message),
    `a call that waited in the lane's queue past its wait, no worker running a call: «${queued && queued.message}» (503, its flags kept) — RED (the release's words): «${queuedOld && queuedOld.message}»`);
  // r9281: THE WRITE VERDICT reads that reply as NEVER STARTED (one condition, beside the mark that says so already): a write that waited
  // for a worker that never took it is «not saved: it never started» — tried again at once with no risk of a double write. RED: the
  // verdict without the condition (a copy of src/server/file-writes.js): «unknown». No write runs in a lane today: this keeps the day one does
  const FW = require(path.join(REPO, 'src/server/file-writes.js')), fwFile = path.join(REPO, 'src/server/file-writes.js'), mFW = new Module(fwFile, null); mFW.filename = fwFile; mFW.paths = Module._nodeModulePaths(path.dirname(fwFile));
  mFW._compile(anchored(read('src/server/file-writes.js'), "if (e.neverStarted || e.notTaken) return 'never';", "if (e.neverStarted) return 'never';", 'the write verdict before r9281'), fwFile);
  const ansQ = queued && FW.answerOf(queued, 'this machine');
  ok(!!queued && FW.outcomeOf(queued) === 'never' && !!ansQ && ansQ.body.code === 'write_never_started' && mFW.exports.outcomeOf(queued) === 'unknown' && FW.outcomeOf({ deadline: true, safeFsTimeout: true }) === 'unknown',
    `the write verdict of a call no worker took: «${FW.outcomeOf(queued)}» (${ansQ && ansQ.body.code}: «${ansQ && ansQ.body.error}») — a call that ran past its deadline stays «unknown»; RED (the verdict without the condition): «${mFW.exports.outcomeOf(queued)}»`);
  ok(!!lane && lane.status === 503 && lane.message === 'the history read did not answer in 0.08 s' && !!main && main.message === 'Storage not responding (operation timed out).',
    `the convert lane's call past its deadline: «${lane && lane.message}»; the pool's own: «${main && main.message}»`);
}

// ── STAGE 2a (主开发 r9280 (3), (4), (6)): each RED with stage 1's copy — a copy of the module without stage 2a's lines ──
const NodeModule = require('module');
const copyOfSrc = (rel, src) => { const file = path.join(REPO, rel); const m = new NodeModule(file, null); m.filename = file; m.paths = NodeModule._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
const S1 = copyOfSrc('src/history-pass.js', anchored(anchored(read('src/history-pass.js'),
  'if (pass.marks && pass.marks.size) for (const m of minted) {', 'if (false) for (const m of minted) {', "§22 stage 1's copy (3)"),
  'const messages = minted.map((m) => { const live = atSeam.has(m.id) ? null : pass.mm.messageIndex.get(m.id); return live && Number.isFinite(m.__ord) && live.__ord === m.__ord ? structuredCloneRec(live) : m; });', 'const messages = minted;', "§23 stage 1's copy (4)"));
// stage 1's pass on a HEAL whose leaf left as a row (the cure in this round): the rows' uuids resolved for the cut's own only
const NOHEAL = copyOfSrc('src/history-pass.js', anchored(read('src/history-pass.js'), ' : aH && ledger.uH[i] === aH[0] && ledger.uL[i] === aH[1] ? al', '', "§22 the heal's leaf unread among the rows"));
const passWith = (HP, L, win) => { const E = entriesOf(L); return { E, P: HP.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 512, ...(win ? { window: win } : {}) }).feed(E.filter(Boolean)).finish() }; };
const cardsOf = (HP, { E, P }, a, b) => HP.rangeAt(P, (k) => E[k] || null, a, b).messages.filter((m) => !HUB_ONLY.test(m.id));
const turnRanges = (S, prefix, n, end) => { const out = []; for (let i = 0; i < n; i++) { const a = S.mark[`${prefix}${i}`], b = i + 1 < n ? S.mark[`${prefix}${i + 1}`] : end; if (Number.isInteger(a) && Number.isInteger(b) && a < b && b <= end) out.push([a, b]); } return out; };

console.log('§22 STAGE 2a — THE CUTS PAST A RANGE\'s END (主开发 r9280 (3)): every range before a cut\'s record carries the whole\'s marks, each cut kind, both windows — RED: stage 1\'s copy');
{
  const CUTS = ['cut', 'leafnull', 'twin', 'tomb', 'heal', 'healresult'].map((k) => { const S = written(`g-${k}`, convCut(k)); S.kind = k; S.W = wholeOf(S.L); return S; });
  const judge = (S, win, HP) => {
    const pw = passWith(HP, S.L, win), size = fs.statSync(S.fp).size;
    const rs = [...turnRanges(S, 'p', 24, S.mark.cut), ...[9, 5, 3].flatMap((div) => rangesAt(S.L, runStarts(S.L), Math.ceil(size / div)).filter(([, b]) => b <= S.mark.cut))];
    let marks = 0; const diffs = [];
    for (const [a, b] of rs) { const got = cardsOf(HP, pw, a, b); marks += got.filter((m) => m.rewound).length; diffs.push(...compare(wholeIn(S.W, a, b), got).map((x) => ({ ...x, at: `${a}–${b}` }))); }
    return { n: rs.length, marks, diffs, recorded: pw.P.marks ? pw.P.marks.size : 0, rows: pw.P.ledger ? pw.P.ledger.n : 0 };
  };
  for (const S of CUTS) {
    const wm = S.W.cards.filter((m) => m.rewound && Number.isInteger(S.W.born.get(m.id)) && S.W.born.get(m.id) < S.mark.cut);
    for (const win of [0, 16]) {
      const now = judge(S, win, PASS), old = judge(S, win, S1), oldMarks = old.diffs.filter((x) => x.kind === 'field' && x.field === 'rewound').length;
      const at = `${S.kind}, ${win ? `a window of ${win} cards (${now.rows} of them the ledger's rows)` : 'the window as shipped'}`;
      if (S.kind === 'healresult') ok(wm.length === 0 && now.recorded === 0 && now.n >= 10 && now.diffs.length === 0, `${at}: a heal that names the last call's result marks nothing in the whole (${wm.length}) and the pass records no mark (${now.recorded}); its ${now.n} ranges equal the whole's`, now.diffs.slice(0, 4));
      else if (S.kind === 'heal') {
        // the heal names the uncut tip's ask-9 answer, INSIDE the cut: with a window of 16 it left as a row before the heal's row came
        const nh = win ? judge(S, win, NOHEAL) : null;
        ok(wm.length === 0 && now.recorded === 0 && now.n >= 10 && now.diffs.length === 0 && old.diffs.length === 0 && (!win || nh.recorded > 0),
          `${at}: a healed cut marks nothing in the whole (${wm.length}) and the pass records no mark (${now.recorded}) — its ${now.n} ranges equal the whole's${win ? ` — RED (the heal's leaf unread among the rows, stage 1's pass): ${nh.recorded} mark(s) recorded, the cut made` : ' (nothing to carry)'}`, now.diffs.slice(0, 4));
      }
      else ok(wm.length > 0 && now.n >= 10 && now.marks > 0 && now.diffs.length === 0 && oldMarks > 0,
        `${at}: the whole marks ${wm.length} card(s) before the cut's record (${[...new Set(wm.map((m) => m.rewound))].join(', ')}); its ${now.n} ranges ending before it carry them (${now.marks} marked cards drawn), every card the whole's — RED (stage 1's copy): ${oldMarks} card(s) drawn unmarked`, now.diffs.slice(0, 4));
    }
  }
  // B-4fba: A PAGE THAT ENDS AT AN OPEN TEXT, a card of a person's role right behind it (a message typed into the running turn): the whole closes that text at the next call, so the page
  // reads on to it. The pass's own copy hides nothing here: twenty turns on, its window of sixteen cards has let the text go
  {
    const c = maker(); c.person('show me the page'); c.said('msg_e4p0000001', text('Here it is: ![the page](shots/page.png)'), 'pic'); c.queued('and the second one?', null, 'midTurn');
    c.said('msg_e4p0000002', call('toolu_e4p0000001', 'ls shots')); c.result('toolu_e4p0000001', 'page.png'); c.said('msg_e4p0000003', text('There is no second one.'));
    for (let i = 0; i < 20; i++) { c.person(`later ask ${i}`); c.said(`msg_e4p00001${String(i).padStart(2, '0')}`, text(`later answer ${i}`)); }
    const L = c.recs.map((r) => J(r)), W = wholeOf(L), end = c.mark.midTurn, OLDSTOP = copyOfSrc('src/history-pass.js', anchored(read('src/history-pass.js'),
      "  const frozen = () => !mm.messages.some((m) => inRange.has(m.id) && m.status === 'streaming');\n", '  const frozen = () => {\n    const ms = mm.messages; let last = -1;\n    for (let i = ms.length - 1; i >= 0; i--) if (inRange.has(ms[i].id)) { last = i; break; }\n    if (last < 0 || !ms.some((m) => inRange.has(m.id) && m.status === \'streaming\')) return true;\n    for (let i = last + 1; i < ms.length; i++) if (ms[i].role === \'user\' && !(mm._afloat || []).includes(ms[i])) return true;\n    return false;\n  };\n', '§22 the stop at a card of a person\'s role'));   // stale-pins: kept — the red copy's own text
    const page = (HP) => { const pw = passWith(HP, L, 16), got = cardsOf(HP, pw, 0, end); return { left: !pw.P.mm.messages.some((m) => m.content[0] && String(m.content[0].text).startsWith('Here it is')), open: got.filter((m) => m.role === 'assistant').map((m) => m.status), diffs: compare(wholeIn(W, 0, end), got) }; }, now = page(PASS), old = page(OLDSTOP);
    ok(end === 2 && now.left && old.left && now.diffs.length === 0 && J(now.open) === J(['complete']) && J(old.open) === J(['streaming']), `a page that ends at an answer's text, a message typed into the turn right behind it: the text is whole and closed, as the whole's — RED (the stop at that message): ${old.open.join(', ')}`, { now, old: old.diffs.slice(0, 2) });
    // …AND THE PAGE RIGHT ABOVE A LOADED PART (`ceil`), that ends behind the laid card: what closes the text is the loaded part's own first line, which this page does not read. It is closed at the
    // seam. RED: the manager that only walks up from the end, put in place while the pass and the page are made
    const PROTO = require(path.join(REPO, 'src/message-manager.js')).MessageManager.prototype, cur = PROTO._finalizeStreaming, ceil = end + 1;
    const NONAME = copyOfSrc('src/message-manager.js', anchored(read('src/message-manager.js'), '    if (open && this.messageIndex.get(open.id) === open) close(open);\n', '', '§22 the close by name'));
    const above = (fin) => { PROTO._finalizeStreaming = fin; try { const { E, P } = passWith(PASS, L, 16); return PASS.rangeAt(P, (k) => E[k] || null, 0, ceil, { ceil }).messages.filter((m) => m.role === 'assistant'); } finally { PROTO._finalizeStreaming = cur; } };
    const at = above(cur), walked = above(NONAME.MessageManager.prototype._finalizeStreaming), whole = wholeIn(W, 0, ceil).filter((m) => m.role === 'assistant');
    ok(at.length === 1 && compare(whole, at).length === 0 && at[0].status === 'complete' && J(walked.map((m) => m.status)) === J(['streaming']), `the page right above a loaded part, a laid card behind its last text: the text is closed there, as the whole's — RED (no close by name): ${walked.map((m) => m.status).join(', ')}`, { at: at.map((m) => m.status), diffs: compare(whole, at).slice(0, 2) });
  }
  // 主开发 r15689: THE REWIND's LINE ON THIS ROAD. Its row says no time: the line wears the time of the last stamped record above it, which a range that starts AT the row knows from
  // its checkpoint alone, and it is its own row's line (`compare` holds neither the time nor the line). A window of two cards: a line the pass still holds full is answered as the pass's
  // own copy (its time right whatever the checkpoint says), so the pass must have let this one go before the range is asked
  const NOSTAMP = copyOfSrc('src/history-pass.js', anchored(read('src/history-pass.js'), 'if (WIRING.has(k) || LET_GO.has(k) || GLOBAL.has(k)) continue;', "if (k === '_stampTs' || WIRING.has(k) || LET_GO.has(k) || GLOBAL.has(k)) continue;", '§22 a checkpoint without the last stamp'));
  const fromRow = (S, HP, win) => { const at = S.mark.cut, E = entriesOf(S.L), P = HP.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID, every: 1, ...(win ? { window: win } : {}) }).feed(E.filter(Boolean)).finish(); return { starts: P.checkpoints.some((c) => c.line === at), held: P.mm.messages.filter((m) => m.noticeKind === 'rewound').length, cards: cardsOf(HP, { E, P }, at, S.L.length) }; };
  for (const S of CUTS.filter((x) => x.kind === 'cut' || x.kind === 'leafnull')) {
    const at = S.mark.cut, stamp = Date.parse(S.L.slice(0, at).map((l) => JSON.parse(l).timestamp).filter(Boolean).pop()), rewinds = (cards) => cards.filter((m) => m.noticeKind === 'rewound').map((m) => [m.id, m.ts]);
    const whole = rewinds(S.W.cards), now = fromRow(S, PASS, 2), bad = fromRow(S, NOSTAMP, 2), old = rewinds(bad.cards), got = rewinds(now.cards);
    ok(now.starts && now.held === 0 && bad.held === 0 && whole.length === 1 && whole[0][1] === stamp && J(got) === J(whole) && now.cards.find((m) => m.noticeKind === 'rewound').srcLine === at && old.length === 1 && old[0][0] === whole[0][0] && old[0][1] > stamp + 60000,
      `${S.kind}: a range that starts at the rewind's row (line ${at}), its line let go by the pass, draws that line with the whole's id and time, the last stamped record's above it, and as its own line — RED (a checkpoint that leaves the last stamp out): the time of the reading`, { whole, got, old, starts: now.starts, held: [now.held, bad.held], stamp });
  }
  {
    // the heal that names the last call's result, read by a range that starts AT the rewind's row: the tip comes with its checkpoint
    const S = CUTS.find((x) => x.kind === 'healresult'), lines = (cards) => cards.filter((m) => m.noticeKind === 'rewound').length;
    const NOTIP = copyOfSrc('src/history-pass.js', anchored(read('src/history-pass.js'), 'if (WIRING.has(k) || LET_GO.has(k) || GLOBAL.has(k)) continue;', "if (k === '_tipUuid' || k === '_tipTurnUuid' || WIRING.has(k) || LET_GO.has(k) || GLOBAL.has(k)) continue;", '§22 a checkpoint without the tip'));
    const now = fromRow(S, PASS), old = fromRow(S, NOTIP);
    ok(now.starts && lines(S.W.cards) === 0 && lines(now.cards) === 0 && lines(old.cards) === 1, `healresult: a range that starts at the healed row draws no rewind's line, as the whole — RED (a checkpoint that leaves the tip out): ${lines(old.cards)} line`, { now: lines(now.cards), whole: lines(S.W.cards) });
  }
}

console.log('§23 STAGE 2a — THE CARDS THE CONVERTER CARRIES (主开发 r9280 (4)): a background task launched in one range and closed thirty ranges later; the repeated call\'s card — RED: stage 1\'s copy');
{
  const F = written('f-task-closed-late', convF()); F.W = wholeOf(F.L);
  const TASK = `${PREFIX}:t:toolu_e4f60000000b1`, wt = F.W.cards.find((m) => m.id === TASK);
  ok(!!wt && !!wt.taskInfo && wt.taskInfo.status === 'completed' && /build all/.test(wt.taskInfo.summary || '') && F.mark.close - F.mark.launch > 60,
    `F formed (the whole): the task's card closes by its notification ${F.mark.close - F.mark.launch} lines below its launch (${wt && J(taskView(wt.taskInfo))})`, wt && view(wt));
  const rs = [[F.mark.p0, F.mark.m0], ...turnRanges(F, 'm', 30, F.mark.close)];
  for (const win of [0, 16]) {
    const pw = passWith(PASS, F.L, win), pwo = passWith(S1, F.L, win), diffs = [];
    for (const [a, b] of rs) diffs.push(...compare(wholeIn(F.W, a, b), cardsOf(PASS, pw, a, b)).map((x) => ({ ...x, at: `${a}–${b}` })));
    const card = cardsOf(PASS, pw, F.mark.p0, F.mark.m0).find((m) => m.id === TASK), oldCard = cardsOf(S1, pwo, F.mark.p0, F.mark.m0).find((m) => m.id === TASK);
    ok(rs.length >= 31 && diffs.length === 0 && !!card && !!card.taskInfo && card.taskInfo.status === 'completed' && !!oldCard && !!oldCard.taskInfo && oldCard.taskInfo.status === 'running',
      `${win ? `a window of ${win} cards` : 'the window as shipped'}: the launch's range (lines ${F.mark.p0}–${F.mark.m0}) draws the task's card as the whole's (${card && card.taskInfo && card.taskInfo.status}), and each of the ${rs.length - 1} ranges after it the whole's — RED (stage 1's copy): «${oldCard && oldCard.taskInfo && oldCard.taskInfo.status}»`, diffs.slice(0, 4));
  }
  // D's repeated call (one tool id used twice, 24 turns apart): with the window as shipped no card of D leaves as a row, so the pass's
  // live copy is its final card — the first use's range draws the second result (a window of 16: the card leaves as a row, §7's hold)
  const DUP = `${PREFIX}:t:toolu_e4d000000dup`, pd = passWith(PASS, D.L, 0), pdo = passWith(S1, D.L, 0), a = D.mark.deep0, b = D.mark.deep1;
  const dNow = compare(wholeIn(D.W, a, b), cardsOf(PASS, pd, a, b)), dOld = compare(wholeIn(D.W, a, b), cardsOf(S1, pdo, a, b));
  ok(!!pd.P.ledger && pd.P.ledger.n === 0 && dNow.length === 0 && dOld.some((x) => x.id === DUP),
    `the repeated call's card in the first use's range (lines ${a}–${b}) is the whole's — RED (stage 1's copy): ${J(kindsOf(dOld.filter((x) => x.id === DUP)))}`, dNow.slice(0, 4));
}

console.log('§24 STAGE 2a FOLLOW (主开发 r9364 (1), (5)): no live road makes a far cut — the op and its page rule left; a resident whose records do not reach the start strikes its own cards before a cut whose anchor lies before it, and reads a heal there — RED: the tip\'s manager');
{
  const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
  const MMs = read('src/message-manager.js');
  // stage 2a's tip (67747b417) as it was: no strike before the resident, the heal read through the cut's ids only
  const TIP = copyOfSrc('src/message-manager.js', anchored(anchored(MMs,
    /^ {4}if \(!c\.placed && this\.recordsFromStart === false && unseen\) \{\n(?:[^\n]*\n){5}/m, '', "§24 the tip's cut (5)"),
    /^ {4}if \(!c\.placed && this\.recordsFromStart === false\) return [^\n]*\n/m, '', "§24 the tip's heal read (5)"));
  const t0 = D.mark.deep10, cut = D.mark.cut, recs = (from, to) => D.L.slice(from, to).map((l) => JSON.parse(l)).filter((r) => !isSubagentMessage(r));
  // the hub's resident: D from ask 10 (its records do not reach the start: rebuildHistory's word), the cut's row back to ask 3, then the rest
  const resident = (Ctor, extra = null) => { const mm = new Ctor(PREFIX, { threadId: SID }); mm.recordsFromStart = false; mm.convertHistory([...recs(t0, cut + 1), ...(extra ? [extra] : []), ...recs(cut + 1, D.L.length)]); return mm; };
  const before = (mm) => { const k = mm.messages.findIndex((m) => m.noticeKind === 'rewound'); return { k, notice: k >= 0 ? mm.messages[k] : null, held: k >= 0 ? mm.messages.slice(0, k).filter((m) => m.noticeKind !== 'rewound') : [] }; };
  const now = before(resident(MessageManager)), old = before(resident(TIP.MessageManager));
  const rd = now.notice && now.notice.content && now.notice.content[0] && now.notice.content[0].rewindData;
  ok(now.held.length > 20 && now.held.every((m) => m.rewound === 'rollback') && !!rd && rd.before === true && rd.placed === false && rd.taken === now.held.length && old.held.length === now.held.length && old.held.every((m) => !m.rewound),
    `a resident from ask 10 (its records not from the start), a cut back to ask 3: its ${now.held.length} cards before the notice are struck, as the whole strikes them, and the notice says the cut began before this view (${J(rd)}) — RED (the tip's manager): ${old.held.filter((m) => m.rewound).length} struck`);
  const W0 = new Set(D.W.cards.filter((m) => m.rewound === 'rollback').map((m) => m.uuid).filter(Boolean)), withUuid = now.held.filter((m) => m.uuid);
  ok(withUuid.length > 10 && withUuid.every((m) => W0.has(m.uuid)), `…every one of them the whole marks too (${withUuid.length} by their record's uuid)`);
  // a HEAL after the far cut: its leaf the uncut tip, a card the resident holds — the CLI kept everything: nothing struck, no notice
  let tip = null; for (let k = cut - 1; k >= t0 && !tip; k--) { const r = JSON.parse(D.L[k]); if (r.type === 'assistant' && r.message && Array.isArray(r.message.content) && r.message.content[0] && r.message.content[0].type === 'text') tip = r.uuid; }   // the uncut tip: the last answer's card
  const HEAL = { type: 'last-prompt', lastPrompt: 'deep ask 3', explicit: true, sessionId: SID, leafUuid: tip };
  const h = resident(MessageManager, HEAL), ho = resident(TIP.MessageManager, HEAL);
  ok(h.messages.every((m) => !m.rewound && m.noticeKind !== 'rewound') && ho.messages.some((m) => m.noticeKind === 'rewound'),
    `a heal naming the uncut tip after a cut whose anchor lies before the resident: nothing struck, no notice — RED (the tip's manager): the heal unread, a notice drawn (${ho.messages.filter((m) => m.rewound).length} struck there)`);
  // a resident whose records DO reach the start, an anchor it does not hold (not in this file): nothing struck, the notice as it stood
  const W1 = new MessageManager(PREFIX, { threadId: SID }); W1.recordsFromStart = true;
  W1.convertHistory([...recs(0, cut), { ...JSON.parse(D.L[cut]), cutUuid: 'e4e40000-0000-4000-8000-0000000fffff' }, ...recs(cut + 1, D.L.length)]);
  const w1 = W1.messages.find((m) => m.noticeKind === 'rewound');
  ok(!!w1 && W1.messages.every((m) => !m.rewound) && w1.content[0].rewindData.placed === false && !w1.content[0].rewindData.before,
    'a whole conversion (its records from the start) with an anchor it does not hold: nothing struck, the notice «not in this view» as it stood');
  // 主开发 r9410 (a MUST): AN ANCHOR IN THIS VIEW THAT MAKES NO CARD — a tool result's record — is never taken for one before the view.
  // RED: the follow's tip (d8a138a2d), whose strike ran for any anchor it did not hold as a card, and whose heal read cards only
  const FOLLOW = copyOfSrc('src/message-manager.js', anchored(anchored(MMs,
    'const unseen = !!anchor && !!this._fedUuids && !this._fedUuids.has(anchor);', 'const unseen = !!anchor;', "§24 the follow's strike (r9410)"),
    '(!!this._fedUuids && this._fedUuids.has(leafUuid)) || ', '', "§24 the follow's heal read (r9410)"));
  let resultUuid = null; for (let k = t0; k < cut && !resultUuid; k++) { const r = JSON.parse(D.L[k]); if (r.type === 'user' && r.message && Array.isArray(r.message.content) && r.message.content[0] && r.message.content[0].type === 'tool_result') resultUuid = r.uuid; }
  const withRow = (Ctor, row, extra = null) => { const mm = new Ctor(PREFIX, { threadId: SID }); mm.recordsFromStart = false; mm.convertHistory([...recs(t0, cut), row, ...(extra ? [extra] : []), ...recs(cut + 1, D.L.length)]); return mm; };
  const struck = (mm) => mm.messages.filter((m) => m.rewound).length, noticeOf = (mm) => { const n = mm.messages.find((x) => x.noticeKind === 'rewound'); return n ? n.content[0].rewindData : null; };
  const CUT_IN = { ...JSON.parse(D.L[cut]), cutUuid: resultUuid }, LEAF_IN = { type: 'last-prompt', lastPrompt: 'deep ask 3', explicit: true, rewound: true, sessionId: SID, leafUuid: resultUuid };
  const a1 = withRow(MessageManager, CUT_IN), a0 = withRow(FOLLOW.MessageManager, CUT_IN), l1 = withRow(MessageManager, LEAF_IN), l0 = withRow(FOLLOW.MessageManager, LEAF_IN);
  ok(!!resultUuid && struck(a1) === 0 && !!noticeOf(a1) && !noticeOf(a1).before && struck(a0) > 20,
    `a cut naming a tool result's record IN this view strikes nothing — stage 1's notice «not in this view» (${J(noticeOf(a1))}) — RED (the follow's tip): ${struck(a0)} kept cards struck`);
  ok(struck(l1) === 0 && struck(l0) > 20, `a leaf-only cut whose leaf is a tool result's record in this view strikes nothing — RED (the follow's tip): ${struck(l0)} kept cards struck`);
  const HEAL2 = { type: 'last-prompt', lastPrompt: 'deep ask 3', explicit: true, sessionId: SID, leafUuid: resultUuid };
  const h2 = resident(MessageManager, HEAL2), h20 = resident(FOLLOW.MessageManager, HEAL2);
  ok(struck(h2) === 0 && !h2.messages.some((m) => m.noticeKind === 'rewound') && struck(h20) > 20,
    `a heal whose leaf is a tool result's record this view was fed is a heal: nothing struck, no notice — RED (the follow's tip): ${struck(h20)} struck`);
  // r9424 (1): NOT PROVEN WHOLE is not a tail — a paired machine's WHOLE load (its records from line 0, recordsFromStart false) with a cut
  // naming a tool result's record: it was fed, so nothing is struck — RED (the follow's tip): the conversation struck from its first card
  const wholeRow = (Ctor) => { const mm = new Ctor(PREFIX, { threadId: SID }); mm.recordsFromStart = false; mm.convertHistory([...recs(0, cut), CUT_IN, ...recs(cut + 1, D.L.length)]); return mm; };
  const p1 = wholeRow(MessageManager), p0 = wholeRow(FOLLOW.MessageManager);
  ok(struck(p1) === 0 && struck(p0) > 60, `a paired machine's whole load (not proven whole) with a cut naming a tool result's record it was fed strikes nothing — RED (the follow's tip): ${struck(p0)} cards struck from its first`);
  // r9424 (3): A TWIN of a far cut (the same row read twice, one turn between): ONE notice, the turn between joins the cut — RED: a second notice
  const TWIN_RED = copyOfSrc('src/message-manager.js', anchored(MMs, /^ {6}if \(this\._farCuts && this\._farCuts\.has\(anchor\)\) return this\._farTwin\([^\n]*\n/m, '', "§24 the far twin (r9424)"));
  const twinOf = (Ctor) => { const mm = new Ctor(PREFIX, { threadId: SID }); mm.recordsFromStart = false; mm.convertHistory([...recs(t0, cut + 3), JSON.parse(D.L[cut]), ...recs(cut + 3, D.L.length)]); return mm; };
  const tw = twinOf(MessageManager), tw0 = twinOf(TWIN_RED.MessageManager), notices = (mm) => mm.messages.filter((m) => m.noticeKind === 'rewound').length;
  const between = tw.messages.filter((m) => { const i = tw.messages.indexOf(m), k = tw.messages.findIndex((x) => x.noticeKind === 'rewound'); return i > k && m.noticeKind !== 'rewound' && m.role === 'user' && /after ask 0/.test(J(m.content)); });
  ok(notices(tw) === 1 && between.length === 1 && between[0].rewound === 'rollback' && notices(tw0) === 2,
    `a twin row of a far cut draws ONE notice and the turn between joins the cut (${between.length} card(s), ${between[0] && between[0].rewound}) — RED (the twin branch out): ${notices(tw0)} notices`);
  const fedLeft = resident(MessageManager);
  ok(fedLeft._fedUuids === null && fedLeft._farCuts === null && rd.taken === now.held.length, `a cut truly before the view still strikes, its count the count struck (${rd.taken}); the fed records' ids and the far cuts are dropped at the conversion's end (${J(fedLeft._fedUuids)}, ${J(fedLeft._farCuts)})`);
  // (1) THE FAR CUT's OP LEFT (no live road): the manager has no op without ids, the page no branch for one, no attribute for it
  const RO = read('src/rewind-ops.js'), CV = read('src/lib/chat-view.js'), SK = read('src/lib/chat-view-seek.js'), HCs = read('src/lib/history-causes.js');
  ok(!/targetUuid \}\)\);/.test(MMs) && !/targetUuid/.test(RO) && !/targetUuid/.test(CV) && !/_markOlderFrom|olderCutMarks|dataset\.uuid|rewindNotice/.test(SK) && !/olderCutMarks/.test(HCs),
    'the far cut\'s op and its page rule are gone (no live road makes one: the stream carries no rewind row, the door refuses an anchor it does not hold, the CLI\'s answer cuts only a held echo)');
}

console.log('§25 STAGE 2b (主开发 r9480): A RETRACTION FAR BACK — the tombstone reads the rows as the heal\'s leaf does; a message is never drawn struck on a hash alone — RED: the window-only read; the hash alone');
{
  // the stand-in: 120 turns, then a tombstone naming turn 5's answer about 230 cards later (its card a ledger row by then), three turns after
  const c = maker(), h4 = (i) => i.toString(16).padStart(4, '0');
  for (let i = 0; i < 120; i++) { c.person(`tomb ask ${i}`, `p${i}`); c.said(`msg_e4b2${h4(i)}`, text(`tomb answer ${i}`), `r${i}`); }
  const T = c.recs[c.mark.r5], T2 = c.recs[c.mark.r6];
  c.raw({ type: 'tombstone', message: { type: 'assistant', uuid: T.uuid, message: { id: T.message.id } }, uuid: U(9001), timestamp: iso(9001), sessionId: SID }, 'tomb');
  for (let i = 0; i < 3; i++) { c.person(`tomb after ${i}`); c.said(`msg_e4b3${h4(i)}`, text(`tomb after answer ${i}`)); }
  const S = written('h-tombstone-far', c); S.W = wholeOf(S.L);
  const E = entriesOf(S.L), opts = { backend: 'claude', prefix: PREFIX, threadId: SID, every: 512 };
  const wT = S.W.cards.find((m) => m.uuid === T.uuid), wT2 = S.W.cards.find((m) => m.uuid === T2.uuid);
  const P = PASS.createPass(opts).feed(E.filter(Boolean)).finish();
  const r5 = cardsOf(PASS, { E, P }, S.mark.p5, S.mark.p6), c5 = r5.find((m) => m.uuid === T.uuid);
  // RED: the window-only read (the tombstone as stage 2a left it), put in place while the pass is built
  const MMproto = require(path.join(REPO, 'src/message-manager.js')).MessageManager.prototype, cur = MMproto._processTombstone;
  const WIN = copyOfSrc('src/message-manager.js', anchored(read('src/message-manager.js'), 'const list = this._ledger && uuid ? this._cutCards({ targetUuid: uuid }) : this.messages;', 'const list = this.messages;', "§25 the window-only tombstone"));
  let Pw = null; MMproto._processTombstone = WIN.MessageManager.prototype._processTombstone;
  try { Pw = PASS.createPass(opts).feed(E.filter(Boolean)).finish(); } finally { MMproto._processTombstone = cur; }
  const w5 = cardsOf(PASS, { E, P: Pw }, S.mark.p5, S.mark.p6).find((m) => m.uuid === T.uuid);
  ok(!!wT && wT.rewound === 'superseded' && !wT2.rewound && P.ledger.n > 100 && !!c5 && c5.rewound === 'superseded' && compare(wholeIn(S.W, S.mark.p5, S.mark.p6), r5).length === 0 && !!w5 && !w5.rewound,
    `a retraction ${S.mark.tomb - c.mark.r5} lines after its message (a ledger row by then; ${P.ledger.n} rows) strikes exactly that message's card on its older page — the row its own uuid names (a message over several records, or a tombstone with no uuid, stays unstruck: named limits) — RED (the window-only read): drawn unstruck`);
  // a second message whose ROW is made to share the retracted one's uuid hash (planted in the ledger before the tombstone is fed): the
  // pass finds both rows by the hash; only the card whose own id is the record's is drawn struck — RED: a copy whose range draws by the hash
  const HASHONLY = copyOfSrc('src/history-pass.js', anchored(read('src/history-pass.js'), 'if (mk && mk.at >= b && (!mk.exact || rewoundByRecord([m], mk.exact).length === 1)) m.rewound = mk.k;', 'if (mk && mk.at >= b) m.rewound = mk.k;', "§25 the hash alone"));
  const planted = (HPm) => {
    const P2 = HPm.createPass(opts), k = S.mark.tomb;
    P2.feed(E.filter((e) => e && e.line < k));
    const rows = P2.mm._ledger.withCards(P2.mm.messages, { targetUuid: T.uuid, leafUuid: T2.uuid });
    const i = rows.find((r) => r.__row !== undefined && r.uuid === T.uuid), j = rows.find((r) => r.__row !== undefined && r.uuid === T2.uuid);
    if (i && j) { P2.ledger.uH[j.__row] = P2.ledger.uH[i.__row]; P2.ledger.uL[j.__row] = P2.ledger.uL[i.__row]; }
    P2.feed(E.filter((e) => e && e.line >= k)).finish();
    const at6 = cardsOf(HPm, { E, P: P2 }, S.mark.p6, S.mark.p7).find((m) => m.uuid === T2.uuid), at5 = cardsOf(HPm, { E, P: P2 }, S.mark.p5, S.mark.p6).find((m) => m.uuid === T.uuid);
    return { planted: !!(i && j), both: [...P2.marks.values()].filter((x) => x.exact).length, found6: !!at6, at5: at5 && at5.rewound, at6: at6 && at6.rewound };
  };
  const pl = planted(PASS), plo = planted(HASHONLY);
  ok(pl.planted && pl.both === 2 && pl.at5 === 'superseded' && pl.found6 && !pl.at6 && plo.planted && plo.at6 === 'superseded',
    `a second message whose row shares the retracted one's uuid hash (planted): the pass marks both rows by the hash (${pl.both}), but only the card whose own id the record names is drawn struck (turn 5 ${pl.at5}, turn 6 ${pl.at6 || 'unstruck'}) — RED (the hash alone): turn 6 drawn ${plo.at6}`);
  // 主开发 r9507 (b): (1) a tombstone that names no row and no card strikes nothing and records no mark
  const NONE = S.L.slice(); NONE[S.mark.tomb] = JSON.stringify({ type: 'tombstone', message: { type: 'assistant', uuid: 'e4e40000-0000-4000-8000-0000000fff01', message: { id: 'msg_e4b2ffff' } }, uuid: U(9002), timestamp: iso(9002), sessionId: SID });
  const En0 = entriesOf(NONE), P0 = PASS.createPass(opts).feed(En0.filter(Boolean)).finish(), W0n = wholeOf(NONE);
  ok(P0.marks.size === 0 && W0n.cards.every((m) => !m.rewound) && cardsOf(PASS, { E: En0, P: P0 }, S.mark.p5, S.mark.p6).every((m) => !m.rewound),
    `a tombstone naming no row and no card strikes nothing (the whole: ${W0n.cards.filter((m) => m.rewound).length}) and records no mark (${P0.marks.size})`);
  // (2) THE LEDGER's COMMIT IS READ: the live view of the same pass (what a later cut of it reads) carries the row's mark — RED: the
  // tombstone without its commit line (the row unmarked there, its mark only in pass.marks)
  const rowOf = (Pm) => Pm.mm._ledger.withCards(Pm.mm.messages, { targetUuid: T.uuid }).find((r) => r.__row !== undefined && r.uuid === T.uuid);
  const NOCOMMIT = copyOfSrc('src/message-manager.js', anchored(read('src/message-manager.js'), /^ {4}if \(this\._ledger && list !== this\.messages\) this\._ledger\.commit\(list\);\n/m, '', "§25 the tombstone's commit"));
  let Pnc = null; MMproto._processTombstone = NOCOMMIT.MessageManager.prototype._processTombstone;
  try { Pnc = PASS.createPass(opts).feed(E.filter(Boolean)).finish(); } finally { MMproto._processTombstone = cur; }
  const rNow = rowOf(P), rNc = rowOf(Pnc);
  ok(!!rNow && rNow.rewound === 'superseded' && !!rNc && !rNc.rewound, `the ledger's commit is read: the pass's own view (what a later cut of it reads) carries the row's mark (${rNow && rNow.rewound}) — RED (the commit line out): ${rNc && (rNc.rewound || 'unmarked')}`);
  // (3) THE PASS's BYTE COUNT grows by the marks' bytes: the lane's own count against a copy of src/adapters/codex.js without that term
  const CXn = require(path.join(REPO, 'src/adapters/codex.js'));
  const CXo = copyOfSrc('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), '(e.pass.marks ? e.pass.marks.size * 48 + (e.pass.marks.exactBytes || 0) : 0)', '(e.pass.marks ? e.pass.marks.size * 48 : 0)', "§25 the marks' bytes"));
  const q = { prefix: PREFIX, threadId: SID }, walk = (CXm) => { let r = null; for (let g = 0; g < 50; g++) { r = CXm.transcriptConvert(S.fp, 'claude', { ...q, kind: 'pass' }); if (!(r && r.__foldMore)) break; } return CXm.transcriptConvert(S.fp, 'claude', { ...q, kind: 'status' }); };
  const sNow = walk(CXn), sOld = walk(CXo);
  ok(!!sNow && !!sOld && sNow.bytes - sOld.bytes === P.marks.exactBytes && P.marks.exactBytes > 0, `the pass's counted bytes grow by the marks' exact ids: ${sNow && sNow.bytes} against ${sOld && sOld.bytes} without the term — ${sNow && sOld ? sNow.bytes - sOld.bytes : '?'} B, the marks' ${P.marks.exactBytes} B`);
  // record 3326's law with rows in play: a pass is never a view «not proven whole» — its manager never takes the strike before the view
  ok(P.mm.recordsFromStart !== false && Number.isFinite(P.marks.exactBytes) && P.marks.exactBytes > 0, `the pass's manager never takes the tail strike (recordsFromStart ${J(P.mm.recordsFromStart)}); the row's exact ids counted in the pass's bytes (${P.marks.exactBytes} B)`);
}

console.log('§26 THE WALK AND THE SEED AT THE ATTACH (主开发 r9600, (c) lines 6–10): five laws, each with its red');
{
  const Module = require('module');
  const loadCopy = (rel, src) => { const file = path.join(REPO, rel); const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
  const swap = (src, a, b) => { if (src.split(a).length !== 2) throw new Error(`§26 red copy: the anchor is not there once: ${a.slice(0, 80)}`); return src.replace(a, b); };
  const TSM = require(path.join(REPO, 'src/transcript-service.js')), CX = require(path.join(REPO, 'src/adapters/codex.js')), SS = require(path.join(REPO, 'src/session-store.js')), NZ = require(path.join(REPO, 'src/normalizers.js'));
  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
  const TS_SRC = read('src/transcript-service.js'), real = CX.transcriptConvertAsync;
  const copyOf = (pairs) => { let src = TS_SRC; for (const [x, y] of pairs) src = swap(src, x, y); return loadCopy('src/transcript-service.js', src); };
  const fpCopy = (tag) => { const f = path.join(HOME, `walk-${tag}.jsonl`); fs.writeFileSync(f, A.L.join('\n') + '\n'); return f; };
  const tick = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // a lane of stand-ins: every convert ask recorded (its kind; whether its first page is asked as a page), each answered when the leg says;
  // its worker holds nothing: a status is answered at once, «not held» (r9990: the seed asks it when a walk in flight has not paged yet)
  const stubLane = () => { const calls = []; CX.transcriptConvertAsync = (fp, backend, q, opts) => { if (q && q.kind === 'status') return Promise.resolve({ held: false, at: 0, byte: 0 }); let res; const pr = new Promise((r) => { res = r; }); calls.push({ fp, kind: q && q.kind, page0: !!(opts && typeof opts.pageOf === 'function' ? opts.pageOf(0) : opts && opts.page), opts, res }); return pr; }; return calls; };
  const ENa = entriesOf(A.L), La = runStarts(A.L).filter((k) => k > 0)[4], stampOf = (fp) => ({ byte: ENa[La].start, ino: fs.statSync(fp).ino, dev: fs.statSync(fp).dev, skipped: La, runCut: null }), PART = { byte: ENa[La].start, ino: 0 };   // PART: the start of a list that begins inside its file, so that it has an older part (these files are small: with no start known none is walked, (e))
  const svcOf = (T) => T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), hosts: null }), ONCE_OF = require(path.join(REPO, 'src/read-once.js'));
  try {
    // (a) SHOWN IS THE PAGE's OWN WORD: the hub walks only for an attach whose page said `seen: true`; it never infers it
    const words = async (T) => {
      T._walksForTest.reset(); const calls = stubLane(), out = {};
      for (const [k, seen] of [['nothing', undefined], ['notShown', false], ['aString', 'true'], ['seen', true]]) { const n0 = calls.length; await T.attachWalk({ conv: `a-${k}`, fp: fpCopy(`a-${k}`), prefix: PREFIX, seen, stamp: PART }); out[k] = calls.length - n0; }
      for (const c of calls) c.res({ at: 1, lines: 1, done: true });
      await tick(); return out;
    };
    const a = await words(TSM), aRed = await words(copyOf([['return seen === true && !host', 'return seen !== false && !host']]));
    const VV = require(path.join(REPO, 'src/lib/view-visibility.js')), CVs = read('src/lib/chat-view.js'), SLs = read('src/lib/session-lifecycle.js'), WSs = read('src/ws-handler.js');
    ok(a.nothing === 0 && a.notShown === 0 && a.aString === 0 && a.seen === 1 && aRed.nothing === 1
      && VV.pageSeen(false, 'visible') === true && VV.pageSeen(true, 'visible') === false && VV.pageSeen(false, 'hidden') === false && VV.pageSeen(false, null) === false
      && CVs.includes("if (pageSeen(this._suspended, typeof document !== 'undefined' ? document.visibilityState : null)) attachFrame.seen = true;")
      && SLs.includes("}, pageSeen(shown === false, typeof document !== 'undefined' ? document.visibilityState : null) ? { seen: true } : {}), (msg) => {")
      && SLs.includes("this.ws.request(Object.assign({}, viewSpec, itselfWord(asksByItself(winInfo, this)), askId != null ? { askId } : {}, pageSeen(!!chatView._suspended, typeof document !== 'undefined' ? document.visibilityState : null) ? { seen: true } : {}), (msg) => {")
      && CVs.includes("this._historyReloadCancel = this.ws.request(Object.assign({}, spec, { askId }, askedAgain(this, press), pageSeen(this._suspended, typeof document !== 'undefined' ? document.visibilityState : null) ? { seen: true } : {}), (msg) => {")
      && (WSs.match(/attachWalk\(\{[^\n]*seen: data\.seen(?:, stamp: session\._historyLoaded \? session\._residentStart \|\| \(require\('\.\/server\/card-lines\.js'\)\.bornHere\(session\) \? \{ byte: 0 \} : null\) : null)? \}\)/g) || []).length === 2,
      `(a) SHOWN IS THE PAGE's OWN WORD: an attach that states nothing walks ${a.nothing}, «not shown» ${a.notShown}, a word that is not «true» ${a.aString}, «seen» ${a.seen}; the live window's attach frames and a VIEW's (its first send and its reload, each the word at its own time; the kept spec carries none) say it only when a person can see the window (the page in front, the window not held off-screen) and the hub's two walk calls (the live attach, the view's) read data.seen alone — RED (a copy reading «not false» as shown): an attach that stated nothing walks ${aRed.nothing}`, { a, aRed });

    // (b) ONE WALK A CONVERSATION: an attach's walk in flight; the page, the seed and a first turn of that conversation join it
    const oneWalk = async (T) => {
      T._walksForTest.reset(); const calls = stubLane(), X = fpCopy('b'), svc = svcOf(T), ref = { backend: 'claude', sessionId: SID, cwd: HOME };
      await T.attachWalk({ conv: SID, fp: X, prefix: PREFIX, seen: true, stamp: PART });
      const pageP = svc.gapSlabAt(ref, X, 0, 4, { prefix: PREFIX, ranges: true, rangeWaitMs: 60000 });
      const seedP = T.attachSeed({ conv: SID, fp: X, prefix: PREFIX, seen: true, stamp: stampOf(X), boundMs: 60000 });
      const turnP = T.firstTurnWalk({ fp: X, backend: 'claude', prefix: PREFIX, threadId: SID });
      await sleep(50); const whileWalking = calls.length, joinedWhile = T._walksForTest.WALK_COUNT.joined;
      let settled = false; Promise.all([pageP, seedP, turnP].map((x) => Promise.resolve(x).catch(() => null))).then(() => { settled = true; });
      for (let i = 0; i < 400 && !settled; i++) { const c = calls.find((x) => !x.done); if (c) { c.done = true; c.res(c.kind === 'range' ? { messages: [], from: 0, to: 4 } : c.kind === 'seed' ? { seed: { turnIndex: 1 } } : { at: 1, lines: 1, done: true }); } await sleep(5); }
      const C = T._walksForTest.WALK_COUNT; return { whileWalking, joinedWhile, settled, kinds: calls.map((c) => c.kind), twoAtOnce: C.twoAtOnce };
    };
    const b = await oneWalk(TSM), bRed = await oneWalk(copyOf([["    const turn = await walkTurn(key, 'page', () => convertAsk(key, fp, r.backend || 'claude', q), { attended: true, deadline: t0 + waitMs });\n    if (!turn.done) return { notHere: 'late' };   // the walk in flight goes on; E1's slab answers this page\n    const ask = turn.done;\n", "    const ask = convertAsk(key, fp, r.backend || 'claude', q);\n"]]));
    ok(b.settled && b.whileWalking === 1 && b.twoAtOnce === 0 && b.joinedWhile >= 3 && J(b.kinds) === J(['pass', 'range', 'seed']) && bRed.twoAtOnce >= 1,
      `(b) ONE WALK A CONVERSATION: while an attach's walk is in flight the older page, the seed and a first turn of that conversation ask nothing of the lane (${b.whileWalking} ask in flight) — they join it (${b.joinedWhile} joins), then ask one after the other (${b.kinds.join(', ')}), never two at once (${b.twoAtOnce}) — RED (a copy whose page asks without joining): ${bRed.twoAtOnce} asks of one file at once`, { b, bRed });

    // (c) A PERSON's PAGE GOES FIRST — the real lane: three attach walks queued behind its held worker, then a person's older page in
    // another conversation; the page is answered before the walks (a walk nobody waits on asks every page as a page)
    const personFirst = async (T, tag) => {
      T._walksForTest.reset(); CX.transcriptConvertAsync = real;
      const pool = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } } });
      CX._setTranscriptPoolForTest(pool); CX._setPageForTest({ bytes: 1 << 30, ms: 60000 });
      const order = [];
      try {
        const P = fpCopy(`c-person-${tag}`), refP = { backend: 'claude', sessionId: `c-person-${tag}`, cwd: HOME }, svc = svcOf(T);
        await svc.gapSlabAt(refP, P, 0, 4, { prefix: PREFIX, ranges: true, rangeWaitMs: 60000 });   // the person's conversation, walked before
        const L = pool.lane('convert'), sab = new SharedArrayBuffer(4), held = L.call('__hold', { sab, ms: 20000 }).catch(() => null);
        for (let k = 0; k < 400 && !L.stats().inflight; k++) await sleep(5);
        const WK = T._walksForTest, walks = [];   // the walks' first pages queue behind the held worker before the person's page is asked
        for (const i of [1, 2, 3]) { const f = fpCopy(`c-w${i}-${tag}`); await T.attachWalk({ conv: `c-w${i}-${tag}`, fp: f, prefix: PREFIX, seen: true, stamp: PART }); const w = WK.WALKING.get(WK.walkKey(f, PREFIX, `c-w${i}-${tag}`)); walks.push(w ? w.done.then(() => order.push(`walk ${i}`)) : Promise.resolve(order.push(`walk ${i} not started`))); }
        for (let k = 0; k < 400 && L._waiting.length < 3; k++) await sleep(5);   // r9835 (g): a MARKER, never a sleep — the three walks' first pages queued
        const page = svc.gapSlabAt(refP, P, 0, 4, { prefix: PREFIX, ranges: true, rangeWaitMs: 60000 }).then((x) => { order.push('page'); return x; });
        for (let k = 0; k < 400 && L._waiting.length < 4; k++) await sleep(5);   // the person's page queued beside them
        Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); await held;
        const pg = await page; await Promise.all(walks);
        return { order, cards: pg && pg.cards };
      } finally { CX._setPageForTest(null); CX._setTranscriptPoolForTest(null); try { pool.close(); } catch { } }
    };
    const c = await personFirst(TSM, 'g'), cRed = await personFirst(copyOf([['    pageOf: () => !(w.waiting > 0),\n', '    pageOf: (n) => n > 0,\n']]), 'r');
    const WSAFE = read('src/safe-fs.js');
    ok(c.order[0] === 'page' && c.cards === 'range' && cRed.order.indexOf('page') === 3 && WSAFE.includes('const at = job.page ? -1 : this._waiting.findIndex((j) => j.page);'),
      `(c) A PERSON's PAGE GOES FIRST: three attach walks queued behind the lane's held worker, then a person's older page in another conversation — answered first (${c.order.join(' → ')}; «${c.cards}»): a walk nobody waits on asks even its first page as a page, and the pool serves any other job before a page — RED (a copy whose walk asks its first page as a person's): ${cRed.order.join(' → ')}`, { c, cRed });

    // (d) NO WAIT THAT CANNOT BE WON: judged before the wait — a file whose walk could not reach the stamp inside the bound asks nothing
    // and waits nothing (answered at once, unseeded); a near one is seeded through the lane and the rebuild takes it
    const LONG = path.join(HOME, 'walk-long.jsonl'); fs.writeFileSync(LONG, A.L.join('\n') + '\n'); fs.truncateSync(LONG, 200 * 1024 * 1024);   // sparse: its size, never read
    const farSeed = async (T) => { T._walksForTest.reset(); const calls = stubLane(); const r = await T.attachSeed({ conv: 'd-long', fp: LONG, prefix: PREFIX, seen: true, stamp: stampOf(LONG) }); return { why: r.why, seed: r.seed, asks: calls.filter((x) => x.kind !== 'status').length, toWalk: r.toWalk, C: { ...T._walksForTest.WALK_COUNT.seed } }; };
    const d = await farSeed(TSM), dRed = await farSeed(copyOf([['  if (toWalk + WARM_BYTES > reachOf(boundMs)) { WALK_COUNT.seed.beyond++; return { seed: null, why: \'beyond-reach\', toWalk }; }\n', '']]));
    CX.transcriptConvertAsync = real; TSM._walksForTest.reset();
    const pool = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } } });
    let near = null, rebuilt = null;
    try {
      CX._setTranscriptPoolForTest(pool);
      const N = fpCopy('d-near'), st = stampOf(N);
      near = await TSM.attachSeed({ conv: SID, fp: N, prefix: PREFIX, seen: true, stamp: st, boundMs: 60000 });   // the judgement, then the lane's own seed (a wide bound: the seed's truth is judged here, its time by (d) above)
      const sm = Object.create(SS.SessionMessages.prototype); sm._all = A.L.slice(La).map((l) => JSON.parse(l)).filter((x) => !isSubagentMessage(x)); sm._display = sm._all.slice(); sm._ensureParsed = () => { }; sm._residentStart = st;
      const session = { backend: 'claude', claudeSessionId: SID, cwd: HOME, buffer: '', mode: 'chat' };
      await NZ.rebuildHistory(session, PREFIX, sm.raw(), near && near.seed ? { seed: near.seed } : {});
      rebuilt = { seeded: !!(session._residentStart && session._residentStart.seeded), d: compare(wholeIn(A.W, La, A.L.length), session._normalizer.messages.filter((m) => !HUB_ONLY.test(m.id))) };
    } finally { CX._setTranscriptPoolForTest(null); try { pool.close(); } catch { } }
    ok(d.why === 'beyond-reach' && d.asks === 0 && !d.seed && d.toWalk > TSM.REACH_BYTES && dRed.asks === 1 && dRed.why === 'late' && !dRed.seed
      && !!near && !!near.seed && near.why === 'seeded' && !!rebuilt && rebuilt.seeded && rebuilt.d.length === 0,
      `(d) NO WAIT THAT CANNOT BE WON: a 200 MiB file (${d.toWalk} bytes to walk, past the ${TSM.REACH_BYTES} a walk covers inside ${TSM.SEED_BOUND_MS} ms) asks the lane nothing (${d.asks}) and is answered at once, unseeded («${d.why}»); a near stamp is seeded by the lane and the rebuild takes it (seeded ${rebuilt && rebuilt.seeded}, ${rebuilt ? rebuilt.d.length : '?'} differences from the whole) — RED (a copy without the judgement): the far file asked (${dRed.asks}) and sat out the bound, back unseeded («${dRed.why}»)`, { d, dRed, near: near && near.why, rebuilt: rebuilt && { seeded: rebuilt.seeded, d: rebuilt.d.slice(0, 2) } });

    // 主开发 r17988: NOR WHERE THE LIST SAYS IT CANNOT COME — how close the records of the list stand (its stamp's `load` and `records`) says how long its seed takes, whatever the walk has done: the seed feeds the
    // list once more. A file of 60 MiB, inside the one rate's reach, its list the last 32: of small records nothing is asked, not the worker's status either; of fat ones the seed is asked and comes; between the two
    // the bytes still to walk decide, by the worker's word; a stamp that says no count is judged by the one rate. RED, today's one rate: the small ones ask and sit out the bound
    const SIXTY = path.join(HOME, 'walk-sixty.jsonl'), MB = 1048576; fs.writeFileSync(SIXTY, A.L.join('\n') + '\n'); fs.truncateSync(SIXTY, 60 * MB);   // sparse: its size, never read
    const listOf = (aMiB) => ({ ...stampOf(SIXTY), byte: 28 * MB, load: { from: 28 * MB, to: 60 * MB }, records: aMiB * 32 });
    const opened = async (T, stamp, { walked = 0, comes = false } = {}) => {
      T._walksForTest.reset(); const asks = [];
      CX.transcriptConvertAsync = (fp, b, q) => { asks.push(q.kind); return q.kind === 'status' ? Promise.resolve({ held: walked > 0, at: 1, byte: walked }) : comes ? Promise.resolve({ seed: { turnIndex: 1 } }) : new Promise(() => { }); };
      const r = await T.attachSeed({ conv: 'd-close', fp: SIXTY, prefix: PREFIX, seen: true, stamp });
      return { why: r.why, asks, beyond: T._walksForTest.WALK_COUNT.seed.beyond };
    };
    const ONE_RATE = copyOf([['  const inVain = (toWalk) => {', '  const inVain = () => false, _judged = (toWalk) => {']]), FIRST_ONLY = copyOf([["  if (inVain(toWalk)) { WALK_COUNT.seed.beyond++; return { seed: null, why: 'beyond-reach', toWalk }; }\n", '']]);
    const close = await opened(TSM, listOf(1211), { walked: 60 * MB }), fat = await opened(TSM, listOf(20), { comes: true }), mid = await opened(TSM, listOf(300)), midHeld = await opened(TSM, listOf(300), { walked: 60 * MB, comes: true }), unsaid = await opened(TSM, { ...listOf(1211), records: undefined }, { comes: true });
    const closeRed = await opened(ONE_RATE, listOf(1211), { walked: 60 * MB }), midRed = await opened(FIRST_ONLY, listOf(300));
    CX.transcriptConvertAsync = real;
    ok(J([close, mid]) === J([{ why: 'beyond-reach', asks: [], beyond: 1 }, { why: 'beyond-reach', asks: ['status'], beyond: 1 }]) && [fat, midHeld, unsaid].every((x) => x.why === 'seeded' && J(x.asks) === J(['status', 'seed'])) && [closeRed, midRed].every((x) => x.why === 'late' && J(x.asks) === J(['status', 'seed'])),
      `NOBODY WAITS FOR A SEED THAT CANNOT COME IN TIME (主开发 r17988): a 60 MiB file whose list holds 1 211 records a MiB, its walk held at its end — nothing asked (${J(close.asks)}), answered at once («${close.why}»); at 20 a MiB asked and «${fat.why}»; at 300 the walk decides: nothing walked «${mid.why}» on the worker's word alone, walked to the end «${midHeld.why}» — RED (today's one rate): the small ones asked ${J(closeRed.asks)} and sat out the bound («${closeRed.why}»); RED (the list judged alone, what is left to walk not): «${midRed.why}»`, { close, fat, mid, midHeld, unsaid, closeRed, midRed });

    // 主开发 r9835 MUST TWO: REACH IS JUDGED FROM WHAT IS HELD NOW — a page driver walked this long file to its end and ended; the worker
    // has since dropped its pass (its status: not held). A shown attach of the file, now past reach, asks nothing but the worker's status
    // and is answered at once («beyond-reach»). RED (today's road: an ended driver credited as walked to the end): it asks the seed and
    // sits out the bound («late»)
    const dropped = async (T) => {
      T._walksForTest.reset(); const asks = [];
      CX.transcriptConvertAsync = (fp, b, q) => { asks.push(q && q.kind); return q && q.kind === 'status' ? Promise.resolve({ held: false, at: 0 }) : q && q.kind === 'seed' ? new Promise(() => { }) : Promise.resolve({ ok: true }); };
      const t = await T._walksForTest.walkTurn(T._walksForTest.walkKey(LONG, PREFIX, 'd-drop'), 'page', () => Promise.resolve({ ok: true }), { attended: true });
      await t.done; await tick();
      const r = await T.attachSeed({ conv: 'd-drop', fp: LONG, prefix: PREFIX, seen: true, stamp: stampOf(LONG) });
      return { why: r.why, seed: !!r.seed, asks: asks.filter((k) => k !== 'status'), status: asks.filter((k) => k === 'status').length };
    };
    const dd = await dropped(TSM), ddRed = await dropped(copyOf([['    walked = Math.min(size, await heldAt(fp, backend, prefix, conv, Math.min(STATUS_MS, left)));\n', '    walked = size;   // the old credit: an ended driver read as walked to the end\n']]));
    CX.transcriptConvertAsync = real;
    const CXs = read('src/adapters/codex.js');
    ok(dd.why === 'beyond-reach' && dd.asks.length === 0 && dd.status === 1 && !dd.seed && ddRed.why === 'late' && ddRed.asks.includes('seed')
      && /if \(!e && kind === 'status'\) \{ const kh = KEPT_HELD\.get\(key\);[^\n]*: \{ held: false, at: 0, byte: 0 \}; \}/.test(CXs) && CXs.includes("if (kind !== 'status' && e) e.at = Date.now();") && !/WALKED\.(get|set)/.test(read('src/transcript-service.js')),
      `MUST TWO (主开发 r9835): REACH IS JUDGED FROM WHAT IS HELD NOW — a page driver ended, the worker dropped its pass: a shown attach of the file (past reach) asks the walk nothing (${J(dd.asks)}; the worker's status once: ${dd.status}) and is answered at once («${dd.why}»); a status creates no pass and is no use of one; no map of what was walked — RED (an ended driver credited as walked to the end): it asks ${J(ddRed.asks)} and sits out the bound («${ddRed.why}»)`, { dd, ddRed });

    // 主开发 r9990 MUST A: ONE UNIT FOR ONE JUDGEMENT — the worker's status answers its pass's place in BYTES (the next line's start), the
    // unit of the file's size it is held against. (i) THE REAL LANE: a pass walked to its file's end answers the file's size (its line
    // place is a line count); RED: a copy whose status answers the line place. (ii) A LONG FILE WHOSE PASS THE WORKER HOLDS AT ITS END: a
    // shown attach of it is asked and seeded; RED: a copy of the reach reading the line place (`at`) — «beyond-reach», unseeded
    const LINEPLACE = copyOfSrc('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), 'byte: e.byte || 0, ', 'byte: e.pos, ', "§26 MUST A: the status's line place"));
    const statusAtEnd = (M, tag) => {
      const P = M._passesForTest(null); P.clear(); M._overForTest().clear();
      const f = fpCopy(`ma-${tag}`), q = { prefix: PREFIX, threadId: 'ma' };
      for (let g = 0; g < 400; g++) { const x = M.transcriptConvert(f, 'claude', { ...q, kind: 'pass' }); if (!(x && x.__foldMore)) break; }
      const st = M.transcriptConvert(f, 'claude', { ...q, kind: 'status' }); P.clear();
      return { held: st && st.held, byte: st && st.byte, at: st && st.at, size: fs.statSync(f).size };
    };
    const heldLong = async (T) => {
      T._walksForTest.reset(); const asks = [], size = fs.statSync(LONG).size;
      CX.transcriptConvertAsync = (fp, b, q) => { asks.push(q && q.kind); return Promise.resolve(q && q.kind === 'status' ? { held: true, at: 300000, byte: size } : q && q.kind === 'seed' ? { seed: { turnIndex: 1 } } : { ok: true }); };
      const r = await T.attachSeed({ conv: 'ma-held', fp: LONG, prefix: PREFIX, seen: true, stamp: stampOf(LONG) });
      CX.transcriptConvertAsync = real;
      return { why: r.why, seeded: !!r.seed, toWalk: r.toWalk, asks };
    };
    const maS = statusAtEnd(CX, 'n'), maSRed = statusAtEnd(LINEPLACE, 'r');
    const ma = await heldLong(TSM), maRed = await heldLong(copyOf([["  return !r || typeof r.held !== 'boolean' ? null : r.held && (kept || !r.kept) && Number.isFinite(r.byte) ? r.byte : 0;", "  return !r || typeof r.held !== 'boolean' ? null : r.held && Number.isFinite(r.at) ? r.at : 0;"]]));
    ok(maS.held === true && maS.byte === maS.size && maS.at < maS.size && maSRed.byte !== maSRed.size
      && ma.why === 'seeded' && ma.seeded && ma.toWalk === 0 && J(ma.asks) === J(['status', 'seed']) && maRed.why === 'beyond-reach' && !maRed.seeded && !maRed.asks.includes('seed'),
      `MUST A (主开发 r9990): ONE UNIT FOR ONE JUDGEMENT — the real lane's status of a pass at its file's end answers byte ${maS.byte} of the file's ${maS.size} (its line place ${maS.at}); a 200 MiB file whose pass the worker holds at its end: the shown attach asks ${J(ma.asks)} and is «${ma.why}» (${ma.toWalk} bytes to walk) — RED (the line place): the status answers ${maSRed.byte}; the reach reading it answers «${maRed.why}», asking ${J(maRed.asks)}`, { maS, maSRed, ma, maRed });

    // 主开发 r9990 MUST B: LAW (e) IS JUDGED BY THE ASK THAT TRIMS, never by a mark for good — (i) a person pages B now (its range asked:
    // B at its end) while a walk nobody waits on of A, whose person mark is an hour old, passes the budget: B stays; RED (the lasting mark:
    // the asking pass's own old mark switches the rule off) B is pushed out. (ii) THE BOUND HOLDS after many paged conversations: six
    // passes paged an hour ago, then a walk nobody waits on of a seventh past the budget — the counted bytes come back under it; RED: the
    // lasting mark keeps every pass ever paged
    const STICKY = copyOfSrc('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), '    if (!personAsk && e.person && Date.now() - e.person < PASS_HELD_MS) continue;', '    if (keep && !keep.person && e.person) continue;', '§26 MUST B: the lasting mark'));
    const trims = (M) => {
      const P = M._passesForTest(null); P.clear(); M._overForTest().clear();
      const ask = (f, kind, extra = {}) => { let x = null; for (let g = 0; g < 400; g++) { x = M.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: path.basename(f), kind, ...extra }); if (!(x && x.__foldMore)) break; } return x; };
      const entry = (f) => { for (const [k, e] of P) if (k.startsWith(f + '\n')) return e; return null; };
      const fA = fpCopy('mb-a'), fB = fpCopy('mb-b');
      ask(fA, 'range', { a: 0, b: 4 }); entry(fA).person -= 3600e3;   // A: paged an hour ago
      ask(fB, 'range', { a: 0, b: 4 });                               // B: a person pages it now (at its end)
      const one = M.transcriptConvert(fB, 'claude', { prefix: PREFIX, threadId: path.basename(fB), kind: 'status' }).bytes;
      M._passesForTest(one + Math.floor(one / 2));                   // the budget holds one pass, not two
      ask(fA, 'pass');                                                 // a walk nobody waits on of A
      const bStays = !!entry(fB), aStays = !!entry(fA);
      P.clear(); M._passesForTest(null);
      const many = [0, 1, 2, 3, 4, 5].map((i) => fpCopy(`mb-p${i}`));
      for (const f of many) { ask(f, 'range', { a: 0, b: 4 }); const e = entry(f); e.person -= 3600e3; e.at -= 3600e3; }
      const budget = 2 * one + Math.floor(one / 2); M._passesForTest(budget);
      ask(fpCopy('mb-p6'), 'pass');                                    // a walk nobody waits on of a seventh
      const counted = M.convertCounted(), left = P.size;
      P.clear(); M._passesForTest(null); M._overForTest().clear();
      return { bStays, aStays, one, budget, bytes: counted ? counted.bytes : 0, left };
    };
    const mb = trims(CX), mbRed = trims(STICKY);
    ok(mb.bStays && mb.aStays && mb.bytes <= mb.budget && mb.left < 7 && !mbRed.bStays && mbRed.bytes > mbRed.budget && mbRed.left === 7,
      `MUST B (主开发 r9990): LAW (e) BY THE ASK THAT TRIMS — a walk nobody waits on of a pass paged an hour ago, past a budget of one pass (${mb.one} bytes a pass): the pass a person pages now stays (${mb.bStays}); after six passes paged an hour ago a seventh's walk brings the counted bytes back under the bound (${mb.bytes} of ${mb.budget}; ${mb.left} passes left) — RED (the lasting mark): the person's pass pushed out (stays: ${mbRed.bStays}), the bound passed for good (${mbRed.bytes} of ${mbRed.budget}; ${mbRed.left} passes)`, { mb, mbRed });

    // r9990: A STATUS TOUCHES NOTHING — after a pass walked its file to the end: an append, then a status: the pass's size is not grown;
    // the file replaced under its name, then a status: «not held», and the pass is not dropped (a walking ask's to drop) — RED: a copy
    // whose status grows the size and drops a replaced file's pass
    const UNTOUCH = copyOfSrc('src/adapters/codex.js', anchored(anchored(read('src/adapters/codex.js'), "  if (kind !== 'status' && e) e.size = Math.max(e.size, st.size);", '  if (e) e.size = Math.max(e.size, st.size);', '§26 a status grows the size'),
      "{ if (kind === 'status') return { held: false, at: 0, byte: 0 }; PASSES.delete(key); e = null; }", '{ PASSES.delete(key); e = null; }', "§26 a status drops a replaced file's pass"));
    const touches = (M, tag) => {
      const P = M._passesForTest(null); P.clear(); M._overForTest().clear();
      const f = fpCopy(`st-${tag}`), q = { prefix: PREFIX, threadId: 'st' };
      for (let g = 0; g < 400; g++) { const x = M.transcriptConvert(f, 'claude', { ...q, kind: 'pass' }); if (!(x && x.__foldMore)) break; }
      const key = [...P.keys()][0], size0 = P.get(key).size;
      fs.appendFileSync(f, A.L[1] + '\n'); M.transcriptConvert(f, 'claude', { ...q, kind: 'status' }); const grown = P.get(key).size !== size0;
      fs.writeFileSync(f + '.new', C.L.join('\n') + '\n'); fs.renameSync(f + '.new', f);   // replaced under its name: another file
      const st = M.transcriptConvert(f, 'claude', { ...q, kind: 'status' }), kept = P.has(key);
      P.clear(); return { grown, held: !!(st && st.held), kept };
    };
    const tn = touches(CX, 'n'), tnRed = touches(UNTOUCH, 'r');
    ok(!tn.grown && !tn.held && tn.kept && tnRed.grown && !tnRed.kept,
      `A STATUS TOUCHES NOTHING (r9990): after an append the status grows no size (${tn.grown ? 'grown' : 'kept'}); the file replaced, its status says «not held» and drops nothing (the pass kept: ${tn.kept}) — RED (a status that grows and drops): grown ${tnRed.grown}, the pass kept ${tnRed.kept}`, { tn, tnRed });

    // r9990 (c): A LATE JOIN COUNTS NO WAITER — a person's join that comes at or past its deadline is answered «late» at once and raises no
    // wait (its walk keeps no person's priority with nobody waiting); RED: a copy counting the waiter before the deadline's check
    const lateJoin = async (T) => {
      T._walksForTest.reset(); const WK = T._walksForTest, key = WK.walkKey(fpCopy('c-late'), PREFIX, 'c-late'); let rel = null;
      const t1 = await WK.walkTurn(key, 'attach', () => new Promise((r) => { rel = r; })); await tick();
      const t2 = await WK.walkTurn(key, 'seed', () => Promise.resolve(null), { attended: true, deadline: Date.now() - 1 });
      const w = WK.WALKING.get(key), waiting = w ? w.waiting : null; if (rel) rel({ done: true }); await t1.done; await tick();
      return { late: !!(t2 && t2.late), waiting };
    };
    const lj = await lateJoin(TSM), ljRed = await lateJoin(copyOf([['    WALK_COUNT.joined++;\n    const left = deadline - Date.now(); if (!(left > 0)) return { joined: true, late: true };\n    if (attended) w.waiting++;', '    WALK_COUNT.joined++; if (attended) w.waiting++;\n    const left = deadline - Date.now(); if (!(left > 0)) return { joined: true, late: true };\n    if (false) w.waiting++;']]));
    ok(lj.late && lj.waiting === 0 && ljRed.late && ljRed.waiting === 1,
      `(c) A LATE JOIN COUNTS NO WAITER (r9990): a person's join past its deadline is «late» at once and the walk counts ${lj.waiting} waiting — RED (counted before the check): ${ljRed.waiting}`, { lj, ljRed });

    // r9990 (a), r10056 (ii): THE ATTACH's PLACE, never a find on the loop, READING NOTHING, every harness its own — a claude
    // conversation: the path a find answered, else its folder's own path, computed (no stat: one that moved gets that path, and its
    // walk, asked for a list whose start is in hand, fails behind the pool's door); a codex thread: its store's own locator, never the claude
    // folder's path — RED (the follow's hint, the session store's guess for every harness): the codex thread handed a claude path
    const HR = require(path.join(REPO, 'src/harnesses/index.js')), hC = HR.get('claude'), hX = HR.get('codex');
    const keepLocate = hC.store.locate, keepX = hX.store.locateAsync; let finds = 0;
    const ownDir = path.join(HOME, 'proj-own'), ownConv = 'a-place-own', ownFp = SS.transcriptPathOf(ownConv, ownDir), movedDir = path.join(HOME, 'proj-moved');
    fs.mkdirSync(path.dirname(ownFp), { recursive: true }); fs.writeFileSync(ownFp, A.L.join('\n') + '\n');
    const placeOf = async (T) => {
      T._walksForTest.reset(); const calls = stubLane(), realStat = fs.promises.stat; let stats = 0;
      fs.promises.stat = (...x) => { stats++; return realStat(...x); };
      let out;
      try { out = { own: await T.attachPlace('claude', ownConv, ownDir), moved: await T.attachPlace('claude', 'a-place-moved', movedDir), codex: await T.attachPlace('codex', 'th-place', ownDir) }; out.stats = stats; }
      finally { fs.promises.stat = realStat; }
      out.movedWalk = await T.attachWalk({ conv: 'a-place-moved', cwd: movedDir, prefix: PREFIX, seen: true, stamp: PART });
      out.asks = calls.filter((x) => x.kind === 'pass').length; for (const c of calls) c.res({ at: 1, lines: 1, done: true }); await tick(); return out;
    };
    let pl = null, plRed = null, plFinds = null;
    try {
      hC.store.locate = (...x) => { finds++; return keepLocate(...x); }; hX.store.locateAsync = async (id) => `/rollouts/${id}.jsonl`;
      pl = await placeOf(TSM); plFinds = finds;
      plRed = await placeOf(copyOf([["  if (typeof S.placeOf === 'function') return S.placeOf(conv, cwd) || null;\n", "  return require('./session-store').knownPathOf(conv, cwd);   // the follow's hint, for every harness\n"]]));
    } finally { hC.store.locate = keepLocate; hX.store.locateAsync = keepX; CX.transcriptConvertAsync = real; }
    ok(pl.own === ownFp && pl.moved === SS.transcriptPathOf('a-place-moved', movedDir) && pl.codex === '/rollouts/th-place.jsonl' && plFinds === 0 && pl.stats === 0 && pl.movedWalk.walk === true && pl.asks === 1
      && plRed.codex === SS.transcriptPathOf('th-place', ownDir) && !/knownPathOf\(/.test(read('src/ws-handler.js')),
      `(a) THE ATTACH's PLACE (r9990, r10056 (ii)): a conversation in its folder → its path; one that moved → its folder's own path, computed (${J(pl.moved)}; the store's find asked ${plFinds} times, the place's stats ${pl.stats}; its walk asked of the worker: ${pl.asks}, where a path with no file fails behind the pool's door); a codex thread → its store's own («${pl.codex}»); no call site hands the session store's guess — RED (that guess for every harness): the codex thread handed «${plRed.codex}»`, { pl, plRed });

    // 主开发 r10056 (i): THE ROAD NO LEG DROVE — a walk in flight that has NOT PAGED yet (its position 0), on a pass the worker holds at
    // its end: the seed asks the byte status anyway and is seeded (the walk joined, then the seed); RED: a copy that trusts the walk in
    // flight alone (no status while a walk is in flight) — «beyond-reach»
    const unpaged = async (T) => {
      T._walksForTest.reset(); const asks = [], size = fs.statSync(LONG).size; let relPass = null, walkingAtStatus = null;
      CX.transcriptConvertAsync = (fp, b, q) => {
        const k = q && q.kind; asks.push(k);
        if (k === 'pass') return new Promise((r) => { relPass = r; });
        if (k === 'status') { walkingAtStatus = T._walksForTest.WALKING.size; setImmediate(() => relPass && relPass({ done: true })); return Promise.resolve({ held: true, at: 300000, byte: size }); }
        if (k === 'seed') return Promise.resolve({ seed: { turnIndex: 1 } });
        return Promise.resolve({ ok: true });
      };
      await T.attachWalk({ conv: 'i-unpaged', fp: LONG, prefix: PREFIX, seen: true, stamp: PART });
      const r = await T.attachSeed({ conv: 'i-unpaged', fp: LONG, prefix: PREFIX, seen: true, stamp: stampOf(LONG) });
      if (relPass) relPass({ done: true }); await tick();
      CX.transcriptConvertAsync = real; T._walksForTest.reset();
      return { why: r.why, seeded: !!r.seed, toWalk: r.toWalk, asks, walkingAtStatus };
    };
    const iu = await unpaged(TSM), iuRed = await unpaged(copyOf([['  if (!(walked > 0) && !(w && w.size > 0)) {', '  if (!w && !(walked > 0)) {']]));
    ok(iu.why === 'seeded' && iu.seeded && iu.toWalk === 0 && iu.walkingAtStatus === 1 && J(iu.asks) === J(['pass', 'status', 'seed']) && iuRed.why === 'beyond-reach' && !iuRed.asks.includes('status'),
      `(i) A WALK IN FLIGHT NOT YET PAGED, ON A PASS HELD AT ITS END (r10056): the seed asks the byte status while the walk is in flight (walks then: ${iu.walkingAtStatus}), joins it, and is «${iu.why}» (${iu.toWalk} bytes to walk; asks ${J(iu.asks)}) — RED (the walk in flight trusted alone): «${iuRed.why}», asks ${J(iuRed.asks)}`, { iu, iuRed });

    // 主开发 r10056 (ii): A HUNG MOUNT HOLDS ONE THREADPOOL STAT A FILE — two shown attaches (each its walk and its seed) of a file whose
    // stat never answers: the place reads nothing, the walks' look and both seeds' join ONE stat, the seeds are answered «late» at the bound; RED: a copy whose
    // seed stats for itself (one more stuck thread an attach)
    const hungAttach = async (T) => {
      T._walksForTest.reset(); const calls = stubLane(), realStat = fs.promises.stat, HUNG = path.join(HOME, `hung-${T === TSM ? 'n' : 'r'}.jsonl`); let stuck = 0;
      fs.writeFileSync(HUNG, A.L.join('\n') + '\n'); const stamp = stampOf(HUNG);
      fs.promises.stat = (p, ...x) => (String(p) === HUNG ? (stuck++, new Promise(() => { })) : realStat(p, ...x));
      const whys = [];
      try {
        for (let i = 0; i < 2; i++) {
          T.attachWalk({ conv: 'ii-hung', fp: HUNG, prefix: PREFIX, seen: true }).catch(() => { });   // as the hub asks it, not waited for: no list is loaded yet, so it looks at the file's size
          whys.push((await T.attachSeed({ conv: 'ii-hung', fp: HUNG, prefix: PREFIX, seen: true, stamp, boundMs: 60 })).why);
        }
      } finally { fs.promises.stat = realStat; }
      for (const c of calls) c.res({ at: 1, lines: 1, done: true }); await tick(); CX.transcriptConvertAsync = real; T._walksForTest.reset();
      return { stuck, whys, walks: calls.length };
    };
    const h2 = await hungAttach(TSM), h2Red = await hungAttach(copyOf([['  const st = await within(statOnce(fp), deadline - Date.now());', '  const st = await within(fs.promises.stat(fp).catch(() => null), deadline - Date.now());']]));
    ok(h2.stuck === 1 && h2.walks === 0 && J(h2.whys) === J(['late', 'late']) && h2Red.stuck === 3,
      `(ii) A HUNG MOUNT HOLDS ONE THREADPOOL STAT A FILE (r10056): two shown attaches of a file whose stat never answers hold ${h2.stuck} stuck stat (each seed «late» at its bound: ${J(h2.whys)}; the walks, which look at its size first, asked nothing: ${h2.walks}; the place reads nothing) — RED (each seed its own stat): ${h2Red.stuck}`, { h2, h2Red });

    // 主开发 r17893: A FILE NO LIST IS LOADED OF YET IS LOOKED AT ONCE, AND NOT AT ALL WHERE ITS STORAGE DOES NOT ANSWER — with no stamp a file past the first load's bound has an older part and is walked;
    // the storage memory (src/adapters/codex.js fileStorageHung) is asked before the one stat. RED: a copy that looks at the file all the same
    const newLook = async (T, hung) => {
      T._walksForTest.reset(); const calls = stubLane(), realStat = fs.promises.stat, realHung = CX.fileStorageHung; let stats = 0, w = null;
      fs.promises.stat = (p, ...x) => { if (String(p) === LONG) stats++; return realStat(p, ...x); }; CX.fileStorageHung = (p) => p === LONG && hung;
      try { w = await T.attachWalk({ conv: 'iii-new', fp: LONG, prefix: PREFIX, seen: true }); await tick(); } finally { fs.promises.stat = realStat; CX.fileStorageHung = realHung; }
      const walks = calls.filter((x) => x.kind === 'pass').length; for (const c of calls) c.res({ at: 1, lines: 1, done: true }); await tick(); CX.transcriptConvertAsync = real; T._walksForTest.reset();
      return { walk: !!w.walk, why: w.why || null, walks, stats };
    };
    const nl = await newLook(TSM, false), nh = await newLook(TSM, true), nhRed = await newLook(copyOf([["  if (C.fileStorageHung(fp)) return 'storage';\n", '']]), true);
    ok(nl.walk && nl.walks === 1 && nl.stats === 1 && !nh.walk && nh.why === 'storage' && nh.walks === 0 && nh.stats === 0 && nhRed.stats === 1,
      `(iii) A FILE NO LIST IS LOADED OF YET: 200 MiB with no stamp — ${nl.walks} walk after ${nl.stats} look at its size; on a storage that does not answer: «${nh.why}», ${nh.walks} walks and ${nh.stats} looks — RED (the memory not asked): ${nhRed.stats}`, { nl, nh, nhRed });

    // 主开发 r17893: NOBODY WAITS LONGER THAN BEFORE FOR AN OLDER PAGE — what is left of the walk is weighed against the page's wait first. A file whose rest no walk covers in that time is answered at once by the
    // hub's own page and the walk goes on alone (or begins); one held to its end, one in reach and one nobody can say are asked for their range. A copy's rate stands for a long file: the wait covers half of this one
    const PF = fpCopy('iv-page'), PS = fs.statSync(PF).size, WAIT = 400, RATE = ['const WALK_RATE = 400e6;', `const WALK_RATE = ${Math.floor(PS / 2 / (WAIT / 1000))};`], card4 = { id: `${PREFIX}:m:msg_e4page00001`, role: 'assistant' };
    const olderPage = async (T, status, walkedTo = 0, more = {}) => {
      T._walksForTest.reset(); const asks = [];
      CX.transcriptConvertAsync = (fp, b, q, o) => {
        asks.push(q.person ? `${q.kind} for a person` : q.kind);
        if (q.kind === 'status') return status ? Promise.resolve(status) : new Promise(() => { });
        if (status && status.noPass) return Promise.resolve(status);
        if (q.kind === 'range') return status && !status.held ? new Promise(() => { }) : Promise.resolve({ messages: [card4], from: q.a, to: q.b });   // a range first walks what is left of the file: here it never ends
        if (walkedTo && o && typeof o.onPage === 'function') o.onPage({ pos: walkedTo, size: PS, ...more });
        return new Promise(() => { });
      };
      try {
        if (walkedTo) { await T.attachWalk({ conv: SID, fp: PF, prefix: PREFIX, seen: true, stamp: PART }); await tick(); }
        const t0 = Date.now(), r = await svcOf(T).gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, PF, 0, 4, { prefix: PREFIX, ranges: true, rangeWaitMs: WAIT, bytes: PS }); await tick();
        return { cards: r.cards, n: r.messages.length, asks: asks.join(), drives: T._walksForTest.WALK_COUNT.drives, ms: Date.now() - t0 };
      } finally { CX.transcriptConvertAsync = real; T._walksForTest.reset(); }
    };
    const NONE = { held: false, at: 0, byte: 0 }, ALL = { held: true, at: 9, byte: PS }, LONGER = copyOf([RATE]), WAITS = copyOf([RATE, ['    if (bytes > reachOf(waitMs)) {', '    if (false) {']]);
    const pg = { none: await olderPage(LONGER, NONE), all: await olderPage(LONGER, ALL), unknown: await olderPage(LONGER, null), going: await olderPage(LONGER, NONE, Math.floor(PS / 4)), small: await olderPage(TSM, ALL), red: await olderPage(WAITS, NONE),
      index: await olderPage(LONGER, null, Math.floor(PS * 0.9), { walked: 0 }), indexRed: await olderPage(copyOf([RATE, ['w.pos = m.walked ?? m.pos;', 'w.pos = m.pos;']]), null, Math.floor(PS * 0.9), { walked: 0 }), nobody: await olderPage(copyOf([RATE, ["...(why === 'page' ? { person: true } : {}), ", '']]), NONE), noPass: await olderPage(LONGER, { noPass: 'harness' }),
      unknownRed: await olderPage(copyOf([RATE, ['  if (r === undefined) return r;\n', '']]), null) };
    ok(pg.none.cards === 'late' && pg.none.n > 0 && pg.none.asks === 'status,pass for a person' && pg.all.cards === 'range' && pg.all.asks === 'status,range' && pg.noPass.cards === 'harness' && pg.noPass.asks === 'status,range'
      && pg.going.cards === 'late' && pg.going.asks === 'pass' && pg.going.drives === 1 && pg.small.cards === 'range' && pg.small.asks === 'range' && pg.red.cards === 'late' && pg.red.asks === 'range' && pg.red.ms >= WAIT - 20,
      `(iv) NOBODY WAITS LONGER THAN BEFORE (主开发 r17893): a file whose rest is more than a walk covers in the page's wait — the hub's own page («${pg.none.cards}», ${pg.none.n} cards, ${pg.none.ms} ms) and the walk begun (asks ${pg.none.asks}); a walk on its way with too much left: the same, no second walk (${pg.going.asks}); held to its end: «${pg.all.cards}» (${pg.all.asks}); a harness with no pass: its range is asked for and says so («${pg.noPass.cards}», ${pg.noPass.asks}); a file in reach: nothing asked beside the range (${pg.small.asks}) — RED (not weighed): ${pg.red.ms} ms of a wait of ${WAIT}, asks ${pg.red.asks}`, pg);
    ok(pg.index.cards === 'late' && pg.index.asks === 'pass' && pg.index.ms < WAIT - 20 && pg.indexRed.cards === 'late' && pg.indexRed.ms >= WAIT - 20 && pg.nobody.asks === 'status,pass',
      `(iv) …and a walk that still builds the line index is judged by its own place, not the index's: the index at nine tenths, the walk at the first byte: answered after ${pg.index.ms} ms — RED (the index's place taken for the walk's): ${pg.indexRed.ms} ms of a wait of ${WAIT}; the walk a page begins is a person's (${pg.none.asks}) — RED (not said): ${pg.nobody.asks}`, { index: pg.index, indexRed: pg.indexRed, nobody: pg.nobody });
    ok(pg.unknown.cards === 'late' && pg.unknown.asks === 'status,pass for a person' && pg.unknownRed.asks === 'status,range',
      `(iv) …and a worker that does not say in time (busy, or begun just now, the pass let go with the one before it) is taken to hold nothing: the hub's own page after ${pg.unknown.ms} ms of a wait of ${WAIT}, the walk begun (asks ${pg.unknown.asks}) — RED (taken for a harness with no pass): the range is asked and its wait spent (${pg.unknownRed.asks})`, { unknown: pg.unknown, red: pg.unknownRed });
    const keptIs = await olderPage(LONGER, { ...ALL, kept: true }), keptRed = await olderPage(copyOf([RATE, ['r.held && (kept || !r.kept) && ', 'r.held && ']]), { ...ALL, kept: true });
    ok(keptIs.cards === 'late' && keptIs.asks === 'status,pass for a person' && keptIs.ms < WAIT - 20 && keptRed.asks === 'status,range',
      `(iv) …and a kept state that is held says nothing of the walk (主开发 r17937): the range is walked from the first byte, so the hub's own page answers at once, after ${keptIs.ms} ms of a wait of ${WAIT} (asks ${keptIs.asks}) — RED (taken for walked): the range is asked and waited for (${keptRed.asks})`, { keptIs, keptRed });
    // …AND THE WAIT ITSELF is the page's own, inside two seconds; the results of a page's calls keep theirs. RED: the page waits as long as the results
    const SHORT = [['const PAGE_WAIT_MS = 1500;', 'const PAGE_WAIT_MS = 30;'], ['RANGE_WAIT_MS = 10000,', 'RANGE_WAIT_MS = 1500,']];
    const plainWait = async (T) => {
      T._walksForTest.reset(); CX.transcriptConvertAsync = () => new Promise(() => { });
      const p = svcOf(T).gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, PF, 0, 4, { prefix: PREFIX, ranges: true }).then((r) => r.cards), first = await Promise.race([p, sleep(800).then(() => 'still waiting')]);
      await p; CX.transcriptConvertAsync = real; T._walksForTest.reset(); return first;
    };
    const pw = await plainWait(copyOf(SHORT)), pwRed = await plainWait(copyOf([...SHORT, ['waitMs: rangeWaitMs ?? PAGE_WAIT_MS', 'waitMs: rangeWaitMs ?? RANGE_WAIT_MS']]));
    ok(pw === 'late' && pwRed === 'still waiting' && TS_SRC.includes('agentWaitOf(rangeWaitMs, Date.now() - resultsSince) : rangeWaitMs ?? RANGE_WAIT_MS'), `…and the wait is the page's own (1.5 s, the hub's own page in the rest of the two): «${pw}» at its end; the results of a page's calls keep their ten seconds — RED (one wait for both): «${pwRed}»`);

    // …AND IT IS THE ASK's, NOT EACH PAGE's (主开发 r17937): an ask whose pages come out empty (every record has its place elsewhere) reads on, up to four of them, and all four share one wait. RED: a road that hands no
    // beginning on: each page waits its own
    const PO = require(path.join(REPO, 'src/server/read-once-file.js')), ONE = 300, askOfFour = async (handed) => {
      const T = copyOf([['const PAGE_WAIT_MS = 1500;', `const PAGE_WAIT_MS = ${ONE};`]]), svc = svcOf(T), begun = Date.now(), words = []; T._walksForTest.reset(); CX.transcriptConvertAsync = () => new Promise(() => { });
      const read1 = async (at) => { const to = at === null ? A.L.length : at, x = await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, PF, Math.max(0, to - 4), to, { prefix: PREFIX, ranges: true, ...(handed ? { since: begun } : {}) }); words.push(x.cards); return x; };
      try { const x = await PO.pageOf(ONCE_OF.placesFor([], {}), read1, async () => ({ cards: [], said: null, took: 0 })); return { pages: words.length, words: [...new Set(words)].join(), from: x.page.fromLine, ms: Date.now() - begun }; }
      finally { CX.transcriptConvertAsync = real; T._walksForTest.reset(); }
    };
    const four = await askOfFour(true), fourRed = await askOfFour(false), RSo = read('src/routes/sessions.js');
    ok(four.pages === 4 && four.words === 'late' && four.ms >= ONE - 20 && fourRed.pages === 4 && fourRed.ms - four.ms >= 2 * ONE && /since = Date\.now\(\), read = async \(line\) => \{/.test(RSo) && / once, since, bytes: gap\.read \?/.test(RSo),
      `…and it is the ask's, not each page's: an ask that read ${four.pages} pages, not one of them in time («${four.words}»), waited ${four.ms} ms in all where one wait is ${ONE} — RED (the ask's beginning not handed on): ${fourRed.ms} ms`, { four, fourRed });

    // 主开发 r10056 (iii): A PERSON's OWN ASK STILL TRIMS AS BEFORE — a person's range ask of A past a budget of one pass pushes out B,
    // which a person paged a moment ago (persons compete by age, as before); RED: a copy whose guard ignores the asking ask's nature
    const PERSONLESS = copyOfSrc('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), '    if (!personAsk && e.person && Date.now() - e.person < PASS_HELD_MS) continue;', '    if (e.person && Date.now() - e.person < PASS_HELD_MS) continue;', "§26 (iii): the guard blind to the ask"));
    const personTrims = (M) => {
      const P = M._passesForTest(null); P.clear(); M._overForTest().clear();
      const ask = (f, kind, extra = {}) => { let x = null; for (let g = 0; g < 400; g++) { x = M.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: path.basename(f), kind, ...extra }); if (!(x && x.__foldMore)) break; } return x; };
      const entry = (f) => { for (const [k, e] of P) if (k.startsWith(f + '\n')) return e; return null; };
      const fA = fpCopy('iii-a'), fB = fpCopy('iii-b');
      ask(fB, 'range', { a: 0, b: 4 });                                // B: a person paged it a moment ago (at its end)
      const one = M.transcriptConvert(fB, 'claude', { prefix: PREFIX, threadId: path.basename(fB), kind: 'status' }).bytes;
      M._passesForTest(one + Math.floor(one / 2));                    // the budget holds one pass, not two
      ask(fA, 'range', { a: 0, b: 4 });                                // A person's own ask of A
      const bStays = !!entry(fB), aStays = !!entry(fA);
      P.clear(); M._passesForTest(null); M._overForTest().clear();
      return { bStays, aStays };
    };
    const p3 = personTrims(CX), p3Red = personTrims(PERSONLESS);
    ok(!p3.bStays && p3.aStays && p3Red.bStays,
      `(iii) A PERSON's OWN ASK STILL TRIMS AS BEFORE (r10056): a person's range of A past a budget of one pass pushes out B, paged by a person a moment ago (B kept: ${p3.bStays}; A kept: ${p3.aStays}) — RED (the guard blind to the asking ask): B kept ${p3Red.bStays}`, { p3, p3Red });

    // 主开发 r10056 (v): A LOCATOR THAT THREW IS SAID AS ITS OWN REASON — a store whose place throws: the walk and the seed both say
    // «no-place», never «no-file»; RED: a copy that takes the throw for no file
    const threwPlace = async (T) => {
      T._walksForTest.reset(); const calls = stubLane(), keep = hC.store.placeOf;
      hC.store.placeOf = () => { throw new Error('the store could not be read'); };
      let w = null, s = null;
      try {
        w = await T.attachWalk({ conv: 'v-threw', cwd: ownDir, prefix: PREFIX, seen: true });
        s = await T.attachSeed({ conv: 'v-threw', cwd: ownDir, prefix: PREFIX, seen: true, stamp: { byte: ENa[La].start, ino: 1 } });
      } finally { hC.store.placeOf = keep; CX.transcriptConvertAsync = real; }
      return { walk: w && w.why, seed: s && s.why, asks: calls.length };
    };
    const tv = await threwPlace(TSM), tvRed = await threwPlace(copyOf([["  if (typeof S.placeOf === 'function') return S.placeOf(conv, cwd) || null;\n", "  if (typeof S.placeOf === 'function') { try { return S.placeOf(conv, cwd) || null; } catch { return null; } }\n"]]));
    ok(tv.walk === 'no-place' && tv.seed === 'no-place' && tv.asks === 0 && tvRed.walk === 'no-file' && tvRed.seed === 'no-file',
      `(v) A LOCATOR THAT THREW (r10056): the walk says «${tv.walk}», the seed «${tv.seed}», the lane asked nothing (${tv.asks}) — RED (the throw taken for no file): «${tvRed.walk}» / «${tvRed.seed}»`, { tv, tvRed });

    // r9990 (f) AT THE ROUTE, BY BEHAVIOUR: a first turn's walk ask (walk=1) for a paired machine's conversation is answered «no walk» before
    // any read — the gap facts never asked; CONTROL: this machine's, the facts read; RED: a copy of the route without the refusal reads them. (A list held from its file's first line is
    // refused before any read too: test-history-at §2)
    const RT_SRC = read('src/routes/sessions.js');
    const routeWalk = async (R) => {
      const realCTS = TSM.createTranscriptService; let facts = 0;
      TSM.createTranscriptService = Object.assign((o) => { const sv = realCTS(o); return new Proxy(sv, { get: (t, k) => (k === 'gapInfo' ? async () => { facts++; return { gap: null, fp: null }; } : t[k]) }); }, realCTS);
      try { R.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: HOME, PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined }); }
      finally { TSM.createTranscriptService = realCTS; }
      const handle = R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
      const call = async (query) => {
        const f0 = facts; let out = null; const res = { status() { return res; }, json(x) { out = x; return res; }, set() { return res; }, setHeader() { }, end() { } };
        try { await handle({ query: { backend: 'claude', backendSessionId: 'f-route', cwd: HOME, walk: '1', ...query }, headers: {}, on() { } }, res); } catch { }
        return { out, facts: facts - f0 };
      };
      return { host: await call({ host: 'm1' }), here: await call({}) };
    };
    const rw = await routeWalk(require(path.join(REPO, 'src/routes/sessions.js'))), rwRed = await routeWalk(loadCopy('src/routes/sessions.js', swap(RT_SRC, '    if (req.query.walk && req.query.host) return res.json({ walk: false });\n', '')));
    ok(rw.host.facts === 0 && J(rw.host.out) === J({ walk: false }) && rw.here.facts === 1 && rwRed.host.facts === 1,
      `(f) AT THE ROUTE (r9990): walk=1 for a paired machine's conversation is answered ${J(rw.host.out)} reading no gap facts (${rw.host.facts}); CONTROL — this machine's: the facts read (${rw.here.facts}) — RED (a route without the refusal): the paired machine's reads them (${rwRed.host.facts})`, { rw, rwRed });

    // r9990 (b): THE RE-CHECK AFTER A SEED's WAIT, pinned on both roads — the live attach reads its socket and its session again; a VIEW
    // reads its socket (a window closed meanwhile converts nothing); where nothing was asked no step is added
    const WSb = read('src/ws-handler.js');
    ok(/if \(attachSeedAsk && attachSeedAsk\.why !== 'not-asked'\) \{[^\n]*\n {20}if \(ws\.readyState !== WS_OPEN\) break;\n {20}if \(session !== activeSessions\.get\(data\.sessionId\)\)/.test(WSb)
      && /const viewSeedAsk = [^\n]*\n[^\n]*\n {12}if \(viewSeedAsk && viewSeedAsk\.why !== 'not-asked' && ws\.readyState !== WS_OPEN\) break;/.test(WSb),
      '(b) THE RE-CHECK AFTER A SEED\'s WAIT (r9990): the live attach reads its socket and its session again, a view its socket — each only when a seed was asked');

    // 主开发 r9835 MUST ONE: ONE NAME FOR A VIEW's WALK — a view's attach walk (the ws view branch's prefix: history-seam VIEW_PREFIX), its
    // first turn and its first older page (both asked under the route's view seam) are ONE drive: the first turn and the page join it,
    // never a second walk. RED: the attach under the view's own id (0250c2e09's prefix) — the first turn walks the file again
    const SEAMm = require(path.join(REPO, 'src/history-seam.js'));
    const viewOne = async (T, attachPrefix, withPage) => {
      T._walksForTest.reset(); const calls = stubLane();
      const f = fpCopy(`b-view-${withPage ? 'p' : 'r'}`), conv = 'b-view-conv', vid = 'view-b-view-conv';
      const seam = SEAMm.seamOfAsk({ sid: vid, host: '', conv, active: null, view: { conv, stamp: null } });
      await T.attachWalk({ conv, fp: f, prefix: attachPrefix, seen: true, stamp: PART });
      const ft = await T.firstTurnWalk({ fp: f, prefix: seam.prefix, threadId: conv });
      const pg = withPage ? svcOf(T).gapSlabAt({ backend: 'claude', sessionId: conv, cwd: HOME }, f, 0, 4, { prefix: seam.prefix, ranges: true, rangeWaitMs: 1000 }) : null;
      if (pg) await tick();
      const WK = T._walksForTest, out = { walking: WK.WALKING.size, passAsks: calls.filter((x) => x.kind === 'pass').length, rangeAsks: calls.filter((x) => x.kind === 'range').length, joined: WK.WALK_COUNT.joined, ft, seamPrefix: seam.prefix };
      for (const c of calls) c.res({ at: 1, lines: 1, done: true });
      // r13178 (the fast tier's time): the page's later asks are answered AS THEY COME until it settles (it waited out its 1000 ms bound
      // for an answer handed only after it) — the drive's facts above are read before any answer
      if (pg) { let settled = false; pg.then(() => { settled = true; }, () => { settled = true; }); for (let i = 0; i < 400 && !settled; i++) { for (const c of calls) c.res({ at: 1, lines: 1, done: true }); await tick(); } await pg.catch(() => null); }
      await tick(); for (const c of calls) c.res({ at: 1, lines: 1, done: true });
      return out;
    };
    const vb = await viewOne(TSM, SEAMm.VIEW_PREFIX, true), vbRed = await viewOne(TSM, 'view-b-view-conv', false);
    const WSv = read('src/ws-handler.js');
    // the view branch's wiring BY ITS CALLS' SHAPE, never by one spelling of their keys (主开发 r12487, the full round: a count of one key
    // order was a trap the product bent to): its walk, its read, its seed and its open's answer each name the view's ONE prefix, history-seam
    // VIEW_PREFIX, and the page's seen word, in whatever order their keys stand; no prefix anywhere is the page's own id. RED: a copy whose
    // seed takes the page's own id
    const VIEW_CALLS = ['attachWalk', 'readOffLoop', 'attachSeed', 'answerSmallOpen'];
    const viewWiring = (src) => { const lines = src.split('\n');
      const byCall = VIEW_CALLS.map((c) => lines.filter((l) => l.includes(`${c}(`) && /\bprefix: require\('\.\/history-seam'\)\.VIEW_PREFIX\b/.test(l) && /\bseen: data\.seen\b/.test(l)).length);
      return { byCall, every: byCall.every((n) => n === 1), other: /prefix: data\.sessionId \|\| 'view'/.test(src) }; };
    const vw = viewWiring(WSv), vwRed = viewWiring(WSv.replace(/(attachSeed\([^\n]*?)prefix: require\('\.\/history-seam'\)\.VIEW_PREFIX/, "$1prefix: data.sessionId || 'view'"));
    ok(vb.walking === 1 && vb.passAsks === 1 && vb.rangeAsks === 0 && vb.ft.joined === true && vb.joined >= 2 && vb.seamPrefix === SEAMm.VIEW_PREFIX
      && vbRed.walking === 2 && vbRed.passAsks === 2 && vbRed.ft.joined === false
      && vw.every && !vw.other && !vwRed.every && vwRed.other,
      `MUST ONE (主开发 r9835): ONE NAME FOR A VIEW's WALK — its attach walk, its first turn and its first older page are one drive (walks in flight ${vb.walking}, pass asks ${vb.passAsks}, the first turn joined: ${vb.ft.joined}, the page waiting on it: ${vb.rangeAsks === 0}); the view branch's walk, read, seed and answer take history-seam VIEW_PREFIX («${vb.seamPrefix}», the route's view seam; one call each by its shape: ${vw.byCall.join(' / ')}; RED, a seed under the page's own id: ${vwRed.byCall.join(' / ')}) — RED (the attach under the view's own id): ${vbRed.walking} walks of one file at once, the first turn joined ${vbRed.ft.joined}`, { vb, vbRed, vw, vwRed });

    // 主开发 r9835 (g): THE FIRST TURN's GUARD — a harness whose converter has no pass asks the lane nothing at a first turn; RED: a copy without the guard asks
    // once. THE ROUTE refuses a first turn's walk ask before any read when the conversation is a paired machine's (f)
    const ftOther = async (T, backend) => { T._walksForTest.reset(); const calls = stubLane(); const r = await T.firstTurnWalk({ fp: fpCopy('e-ft'), backend, prefix: PREFIX, threadId: 'e-ft' }); const n = calls.length; for (const c of calls) c.res({ at: 1, lines: 1, done: true }); await tick(); return { walk: r.walk, asks: n }; };
    const fo = await ftOther(TSM, 'opencode'), foOwn = await ftOther(TSM, 'claude'), foRed = await ftOther(copyOf([["  if (!fp || isDeviceHandle(fp) || !require('./history-pass.js').passable(backend || 'claude')) return { walk: false };\n", '  if (!fp || isDeviceHandle(fp)) return { walk: false };\n']]), 'opencode');
    const RTf = read('src/routes/sessions.js');
    ok(fo.walk === false && fo.asks === 0 && foOwn.walk === true && foOwn.asks === 1 && foRed.asks === 1
      && ['await transcripts.copyMoved(ref)', 'const seam = seamOf();', 'await transcripts.gapInfo(ref,'].every((later) => RTf.indexOf('    if (req.query.walk && req.query.host) return res.json({ walk: false });\n') > 0 && RTf.indexOf('return res.json({ walk: false });') < RTf.indexOf(later)),
      `THE FIRST TURN's GUARD (r9835 (g)): a harness whose converter has no pass asks the lane nothing (${fo.asks}), Claude's own once (${foOwn.asks}) — RED (no guard): ${foRed.asks}; the route refuses walk=1 for a paired machine's conversation before any read (r9835 (f))`, { fo, foOwn, foRed });

    // 主开发 r9835 (g): LINE 8 BY BEHAVIOUR — the route's one decision (rangeRoad), driven: seeded → the range; unseeded → E1, said
    // «unseeded»; no stamp (a tail from the file's start), or a list numbered from its file's first line → the range; a paired machine's file, a harness with no pass → neither, and
    // nothing said. RED: a copy blind to the stamp; one that takes a list held from its first line for an unseeded one
    const roads = (T) => [{ seeded: true, ino: 1, byte: 5 }, { ino: 1, byte: 5 }, null, { ino: 1, byte: 0 }].map((stamp) => T.rangeRoad({ stamp, ceilLine: 9 })).concat([T.rangeRoad({ host: 'm1', stamp: { ino: 1, byte: 5 }, ceilLine: 9 }), T.rangeRoad({ backend: 'opencode', stamp: null, ceilLine: 9 })]);
    const UNS = '  const unseeded = !!(stamp && !stamp.seeded && !SEAM.fromFirstLine(stamp));\n';
    const r8 = roads(TSM), r8Red = roads(copyOf([[UNS, '  const unseeded = false;\n']])), r8First = roads(copyOf([[UNS, '  const unseeded = !!(stamp && !stamp.seeded);\n']]));   // stale-pins: kept — the red copy's own text
    ok(r8[0].opts.ranges === true && r8[0].opts.seeded === true && r8[0].opts.ceilLine === 9 && r8[0].cards === null && r8[1].opts.ranges === undefined && r8[1].cards === 'unseeded'
      && r8[2].opts.ranges === true && r8[3].opts.ranges === true && r8[3].cards === null && [r8[4], r8[5]].every((r) => r.opts.ranges === undefined && r.cards === null) && r8Red[1].opts.ranges === true && r8First[3].cards === 'unseeded',
      `LINE 8 BY BEHAVIOUR (r9835 (g)): seeded → the range (${J(r8[0])}); UNSEEDED → E1's slab, said (${J(r8[1])}); no stamp, and a list from its file's first line → the range; a paired machine's file, a harness with no pass → neither (${J([r8[4], r8[5]])}) — RED (blind to the stamp): an unseeded resident given the range (${J(r8Red[1])}); RED (the first line not asked): a whole list said «${r8First[3].cards}»`);

    // the VIEW's SEED BY BEHAVIOUR (seedView, 0250c2e09): the seed of its own stamp numbers the view's resident as the whole and the stamp
    // says «seeded»; a seed of another byte, or of another file, is not applied (the stamp as it was) — §12's rebuild leg as the template
    {
      const PV = PASS.createPass({ backend: 'claude', prefix: PREFIX, threadId: SID }).feed(ENa.filter(Boolean)), nA = A.L.length;
      const st = { ino: 77, dev: 1, byte: ENa[La].start, skipped: La, runCut: null };
      const sv = { ...PASS.seedAt(PV, (k) => ENa[k] || null, La, nA), byte: ENa[La].start, ino: 77 };
      const viewWith = (sd) => { const mm = createMessageManager('claude', PREFIX, { threadId: SID }); const stamp = TSM.seedView(mm, sd, st); mm.convertHistory(A.L.slice(La).map((l) => JSON.parse(l)).filter((x) => !isSubagentMessage(x))); return { seeded: !!(stamp && stamp.seeded), d: compare(wholeIn(A.W, La, nA), mm.messages.filter((m) => !HUB_ONLY.test(m.id))).length }; };
      const vg = viewWith(sv), vo = viewWith({ ...sv, byte: sv.byte + 1 }), vf = viewWith({ ...sv, ino: 78 }), vn = viewWith(null);
      ok(vg.seeded && vg.d === 0 && !vo.seeded && vo.d > 0 && !vf.seeded && vf.d > 0 && !vn.seeded,
        `THE VIEW's SEED BY BEHAVIOUR (r9835 (g)): its own stamp's seed numbers the resident as the whole (${vg.d} differences) and says «seeded»; another byte's (${vo.d}) or another file's (${vf.d}) is not applied, nor is none`, { vg, vo, vf, vn });
    }

    // r9835 (g): THE PAGE's FIRST TURN, pinned (its scroll call within two viewports, once a load, reset at each attach)
    const CVw = read('src/lib/chat-view.js');
    ok(CVw.includes('if (scrollTop < 2 * clientHeight) this._askWalkOnce();') && CVw.includes('if (this._walkAsked || !this._hasEarlier() || !(this._gapMinimapActive || this._historyFloor)) return;') && CVw.includes('this._walkAsked = false;   // E4 line 6: a new load asks its first turn\'s walk again'),
      'THE PAGE\'s FIRST TURN (r9835 (g)): a wheel within two viewports of the first card with older history above, where the hub has said that an older part stands, asks the walk once a load (the call, its once, its reset at each attach)');

    // (e) THE HUB's START IS COUNTED, AND A CONVERSATION HELD WHOLE IS NOT READ (主开发 r17789): fifty attaches, three of them saying `seen` — three walks, forty-seven none; the same
    // fifty of lists held from their file's first line, and of small files not loaded yet (their first load takes them whole) — none; their seeds ask nothing either. RED: a copy that walks
    // whatever the list is
    const start = async (T, stamp) => {
      T._walksForTest.reset(); const calls = stubLane(), whys = new Set();
      for (let i = 0; i < 50; i++) { const seen = i % 17 === 3 ? true : i % 2 ? false : undefined, w = await T.attachWalk({ conv: `e-${i}`, fp: fpCopy(`e-${i}`), prefix: `${PREFIX.slice(0, -2)}${String(i).padStart(2, '0')}`, seen, stamp }); if (seen === true) whys.add(w.why || 'walked'); }
      const kinds = calls.map((x) => x.kind), pages = calls.every((x) => x.page0 === true); for (const x of calls) x.res({ at: 1, lines: 1, done: true }); await tick();
      return { walks: kinds.length, pass: kinds.filter((k) => k === 'pass').length, pages, whys: [...whys].join() };
    };
    const FIRST = { byte: 0, ino: 1 }, WALKS_ALL = copyOf([["  const none = await noOlderPart(fp, stamp); if (none) return { walk: false, why: none };\n", '']]);
    const eOn = await start(TSM, PART), eWhole = await start(TSM, FIRST), eNew = await start(TSM, null), eRed = await start(WALKS_ALL, FIRST), eRedNew = await start(WALKS_ALL, null);
    const seedWhole = await (async () => { TSM._walksForTest.reset(); const calls = stubLane(), r = await TSM.attachSeed({ conv: SID, fp: fpCopy('e-seed'), prefix: PREFIX, seen: true, stamp: FIRST, boundMs: 50 }); return { why: r.why, asks: calls.length }; })();
    ok(eOn.walks === 3 && eOn.pass === 3 && eOn.pages && [eWhole, eNew].every((x) => x.walks === 0 && x.whys === 'held-whole') && seedWhole.why === 'not-asked' && seedWhole.asks === 0 && eRed.walks === 3 && eRedNew.walks === 3
      && CX.wholeAtLoad(fs.statSync(fpCopy('e-size')).size) && /if \(session\.mode === 'chat'\) require\('\.\/transcript-service'\)\.attachWalk\(/.test(WSs),
      `(e) THE HUB's START IS COUNTED: fifty attaches, three saying «seen» — ${eOn.walks} walks (each page asked as a page: ${eOn.pages}), forty-seven none; the same start of conversations held whole — ${eWhole.walks} («${eWhole.whys}»), and before their first load, by the file's size — ${eNew.walks}, their seed «${seedWhole.why}» (${seedWhole.asks} asks): nothing stands above such a list, so its file is not read; every attach goes through one call of its kind (src/ws-handler.js: the live chat attach's, a view's) — RED (a copy that walks whatever the list is): ${eRed.walks} and ${eRedNew.walks}`, { eOn, eWhole, eNew, seedWhole, eRed, eRedNew });
  } finally { CX.transcriptConvertAsync = real; TSM._walksForTest.reset(); }
  // LINE 8 by the route's own lines (§11 reads them too) and LINE 7 by the attach's: the seed asked before the join, handed to the rebuild
  const RSs = read('src/routes/sessions.js'), WSs2 = read('src/ws-handler.js');
  ok(/const road = createTranscriptService\.rangeRoad\(\{ backend: ref\.backend, host: ref\.host \|\| null, stamp: seam\.stamp, ceilLine: gap \? gap\.tailStartLine : null \}\);/.test(RSs) && /if \(req\.query\.walk\) \{ const w = await createTranscriptService\.firstTurnWalk\(/.test(RSs)
    && WSs2.indexOf('const attachSeedAsk = data.seen === true') > 0 && WSs2.indexOf('const attachSeedAsk = data.seen === true') < WSs2.indexOf('// STAGE B, THE LAW (r7927 (2)): a SHOWN attach is never answered by a RING rebuild'),
    'LINES 7 AND 8 by their own lines: the route answers an unseeded resident by E1 for every older page («unseeded») and walks on a first turn (walk=1); the shown attach asks its seed before the rebuild\'s join and hands it to the rebuild');
}

console.log('§27 THE KEPT SEED (主开发 r9606 laws a–g, r10160 (a)–(h)): made once and bounded, resumed from the tail, confirmed by the walk, dropped with its conversation');
{
  const v8k = require('v8'), cryptoK = require('crypto'), Module27 = require('module');
  const CXk = require(path.join(REPO, 'src/adapters/codex.js')), KS = require(path.join(REPO, 'src/kept-seed.js')), TSK = require(path.join(REPO, 'src/transcript-service.js'));
  const { SafeFs: SafeFs27 } = require(path.join(REPO, 'src/safe-fs.js')), SSk = require(path.join(REPO, 'src/session-store.js'));
  const KDIR = path.join(HOME, 'kept-27'), keep = { dir: KDIR, floor: 0 }, realAsync = CXk.transcriptConvertAsync;
  const SIG = PASS.inputsSig({ sent: [], hideEmptyHooks: true });
  const reset = (M) => { M._passesForTest(null, 512).clear(); M._overForTest().clear(); const K = M._keptForTest(); K.KEPT_OUT.length = 0; K.KEPT_HELD.clear(); K.KEPT_AT.clear(); };
  const askM = (M, f, q) => { let x = null; for (let g = 0; g < 400; g++) { x = M.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: SID, keep, ...q }); if (!(x && x.__foldMore)) break; } return x; };
  const fileK = (tag, L) => { const f = path.join(HOME, `k27-${tag}.jsonl`); fs.writeFileSync(f, L.join('\n') + '\n'); return f; };
  const nameK = (f) => { const st = fs.statSync(f); return PASS.keptName(st.dev, st.ino, PREFIX, SID); };
  const putK = (item) => { fs.mkdirSync(KDIR, { recursive: true }); fs.writeFileSync(path.join(KDIR, item.name), Buffer.from(item.ab)); return PASS.keptParse(fs.readFileSync(path.join(KDIR, item.name))).state; };
  const flush = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); await new Promise((r) => setTimeout(r, 20)); };
  const codexCopy = (anchor, to, name) => copyOfSrc('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), anchor, to, name));
  const tsCopy = (anchor, to, name) => { const file = path.join(REPO, 'src/transcript-service.js'), m = new Module27(file, null); m.filename = file; m.paths = Module27._nodeModulePaths(path.dirname(file)); m._compile(anchored(read('src/transcript-service.js'), anchor, to, name), file); return m.exports; };
  try {
    // (b) THE FORMAT: one state at the walk's FIRST end, its buffer the answer's transfer; its version beside the inputs mark — another
    // version, other inputs: dropped, never restored into another shape
    reset(CXk); const fA = fileK('a', A.L);
    const r1 = askM(CXk, fA, { kind: 'pass' }), it = r1 && Array.isArray(r1.__kept) ? r1.__kept[0] : null, bufA = it ? Buffer.from(it.ab) : Buffer.alloc(0);
    const pA = PASS.keptParse(bufA, { sig: SIG }), other = it ? v8k.serialize({ ...v8k.deserialize(bufA), v: PASS.KEPT_V + 1 }) : null;
    ok(!!it && r1.__kept.length === 1 && it.name === nameK(fA) && /^[0-9a-f]{64}$/.test(it.name) && !!pA.state && pA.state.v === PASS.KEPT_V && pA.state.sig === SIG
      && PASS.keptParse(other).bad === 'version' && PASS.keptParse(bufA, { sig: 'another|hidden' }).bad === 'inputs' && Array.isArray(r1.__transfer) && r1.__transfer[0] === it.ab,
      `(b) THE FORMAT: one state at the walk's first end (${bufA.length} bytes, its buffer the answer's transfer), its name opaque (${it ? it.name.slice(0, 12) : '?'}…), version ${pA.state && pA.state.v} beside the inputs mark — another version «${PASS.keptParse(other).bad}», other inputs «${PASS.keptParse(bufA, { sig: 'another|hidden' }).bad}»`);

    // (c) A STATE THAT DOES NOT PARSE — cut short, noise, past its bound — is refused by name and never thrown; the worker's resume over
    // a file of noise answers keptBad, no seed
    const noise = cryptoK.randomBytes(4096), bads = [PASS.keptParse(bufA.subarray(0, bufA.length >> 1)).bad, PASS.keptParse(noise).bad, PASS.keptParse(bufA, { maxBytes: bufA.length - 1 }).bad];
    fs.mkdirSync(KDIR, { recursive: true }); fs.writeFileSync(path.join(KDIR, it.name), noise);
    reset(CXk); const EA = entriesOf(A.L), RS = runStarts(A.L);
    let threw = null, rb = null; try { rb = askM(CXk, fA, { kind: 'seed', byte: EA[RS[RS.length - 1]].start, ino: fs.statSync(fA).ino, kept: { name: it.name } }); } catch (e) { threw = e; }
    ok(bads.every(Boolean) && bads[2] === 'too-large' && !threw && !!rb && !!rb.keptBad && !rb.seed,
      `(c) A STATE THAT DOES NOT PARSE: cut short «${bads[0]}», noise «${bads[1]}», past its bound «${bads[2]}» — never thrown; the worker's resume over noise answers «${rb && rb.keptBad}», no seed${threw ? ` — THREW ${threw.message}` : ''}`);

    // THE SEED FROM A KEPT STATE IS THE WHOLE's: at the kept checkpoint's line and at the last run start, on A and on D (a rewind reaching
    // back) — the worker resumes from the tail since the checkpoint; the seed (counts, look, peers, merge maps) equals the full pass's
    const same = (tag, L) => {
      reset(CXk); const f = fileK(`eq-${tag}`, L), ino = fs.statSync(f).ino, E = entriesOf(L);
      const r = askM(CXk, f, { kind: 'pass' }), item = r && r.__kept && r.__kept[0];
      if (!item) return { tag, made: false };
      const kst = putK(item), line = kst.cp.line, out = [];
      for (const k of [...new Set([line, runStarts(L).filter((x) => x >= line).pop()])].filter((x) => Number.isInteger(x) && E[x])) {
        reset(CXk); askM(CXk, f, { kind: 'pass' });
        const whole = askM(CXk, f, { kind: 'seed', byte: E[k].start, ino });
        reset(CXk);
        const kept = askM(CXk, f, { kind: 'seed', byte: E[k].start, ino, kept: { name: item.name } });
        out.push({ k, eq: !!(whole && whole.seed && kept && kept.seed) && J(whole.seed) === J(kept.seed), kept: !!(kept && kept.kept) });
      }
      return { tag, made: true, line, out };
    };
    const sa = same('a', A.L), sd = same('d', D.L);
    ok(sa.made && sd.made && sa.out.length > 0 && sd.out.length > 0 && [...sa.out, ...sd.out].every((x) => x.eq && x.kept),
      `THE SEED FROM A KEPT STATE IS THE WHOLE's: A (kept at line ${sa.line}) ${J(sa.out)}, D — a rewind reaching back — (kept at line ${sd.line}) ${J(sd.out)}`, { sa, sd });

    // (b) THE WALK CONFIRMS IT: a file changed IN PLACE past its head at the same size — the kept state still names it (identity, head,
    // size) and seeds the resident; that resident gets no range until the walk has passed the kept checkpoint's byte and found the same
    // bytes there: here they differ — «unconfirmed», the state to be replaced; CONTROL the unchanged file: the range. RED: a copy of the
    // worker without the check — the range drawn beside the wrongly seeded tail
    const confirm = (M, change) => {
      reset(M); const f = fileK(`cf-${change ? 'x' : 'o'}-${M === CXk ? 'n' : 'r'}`, A.L), E = entriesOf(A.L), ino = fs.statSync(f).ino;
      const r = askM(M, f, { kind: 'pass' }), item = r && r.__kept && r.__kept[0]; if (!item) return { made: false };
      const kst = putK(item), Kb = kst.cp.start;
      if (change) {   // one letter of a text value, after the head and before the kept checkpoint, changed where it stands
        const b = fs.readFileSync(f), at = b.indexOf('"text":"', 4096);
        if (at < 0 || at + 9 >= Kb) return { made: false, why: 'no text before the checkpoint' };
        const fd = fs.openSync(f, 'r+'); try { const c = b[at + 8]; fs.writeSync(fd, Buffer.from([c === 0x61 ? 0x62 : 0x61]), 0, 1, at + 8); } finally { fs.closeSync(fd); }
      }
      reset(M);
      const s = askM(M, f, { kind: 'seed', byte: E[runStarts(A.L).filter((x) => x >= kst.cp.line).pop()].start, ino, kept: { name: item.name } });
      const g = askM(M, f, { kind: 'range', a: 0, b: 4, keptFrom: s && s.kept });   // the resident's own kept marks (r10299 (1))
      return { made: true, seeded: !!(s && s.seed), range: g && g.notHere ? g.notHere : Array.isArray(g && g.messages) ? 'range' : J(g), differs: !!(g && g.keptDiffers), name: g && g.keptName === item.name };
    };
    const NOCHECK = codexCopy('      if (keptFrom) {\n', '      if (false) {\n', '§27 the walk confirms it');
    const cx = confirm(CXk, true), co = confirm(CXk, false), cr = confirm(NOCHECK, true);
    ok(cx.made && cx.seeded && cx.range === 'unconfirmed' && cx.differs && cx.name && co.made && co.range === 'range' && cr.made && cr.range === 'range',
      `(b) THE WALK CONFIRMS IT: a file changed in place past its head at the same size is still named by its kept state (seeded: ${cx.seeded}); its resident's range waits for the walk — «${cx.range}», the bytes differ (${cx.differs}): the state to be replaced; CONTROL the unchanged file: «${co.range}» — RED (no check): «${cr.range}» beside the wrongly seeded tail`, { cx, co, cr });

    // (a) WHEN IT IS WRITTEN AGAIN, over a run of appends (r10299: the quiet write WIRED — a walk's end; the bound a FILE's): the first
    // end writes; walks inside the gap write nothing; past the gap with new bytes one walk's end writes; at once again none; a pass
    // dropped past the gap with new bytes writes once. RED: no gap
    const writes = (M) => {
      reset(M); const f = fileK(`wr-${M === CXk ? 'n' : 'r'}`, A.L), f2 = fileK(`wr2-${M === CXk ? 'n' : 'r'}`, A.L), nm = nameK(f), seen = []; let asks = 0;
      const count = (x) => { asks++; for (const i of (x && x.__kept) || []) if (i.name === nm) seen.push(i.why); };
      count(askM(M, f, { kind: 'pass' }));
      for (let i = 0; i < 4; i++) { fs.appendFileSync(f, A.L[1 + i] + '\n'); count(askM(M, f, { kind: 'pass' })); count(askM(M, f, { kind: 'pass' })); }
      const P = M._passesForTest(), K = M._keptForTest(), gap = K.KEEP_GAP_MS;
      const back = () => { for (const e of P.values()) if (e.keptAt !== undefined) e.keptAt -= gap + 1; for (const v of K.KEPT_AT.values()) v.at -= gap + 1; };
      back(); count(askM(M, f, { kind: 'pass' })); count(askM(M, f, { kind: 'pass' }));
      fs.appendFileSync(f, A.L[6] + '\n'); count(askM(M, f, { kind: 'pass' })); back();
      M._passesForTest(1); count(askM(M, f2, { kind: 'pass' })); M._passesForTest(null);
      return { seen, asks };
    };
    const NOGAP = codexCopy("  if (last && (now - last.at < KEEP_GAP_MS || !((e.byte || 0) > last.byte))) return false;   // the file's last state: inside the gap, or nothing new\n", "  if (last && !((e.byte || 0) > last.byte)) return false;\n", '§27 the write gap');
    const { seen: wn, asks: wa } = writes(CXk), { seen: wr } = writes(NOGAP);
    ok(J(wn) === J(['first', 'quiet', 'drop']) && wr.length > wn.length,
      `(a) WHEN IT IS WRITTEN AGAIN: over five appends, ${wa} walks — ${wn.length} writes (${wn.join(', ')}): the first end, one walk's end past the file's gap with new bytes (the quiet write, wired), the pass dropped past it — RED (no gap): ${wr.length} (${wr.join(', ')})`, { wn, wr });

    // (d) A READ THAT MISSES THE BOUND IS NOT LOST: the worker finishes the resume and HOLDS it — the next status says held (kept), and the
    // next seed is answered from what it holds, even with the state's file gone
    reset(CXk); const fH = fileK('held', A.L), rH = askM(CXk, fH, { kind: 'pass' }), iH = rH.__kept[0], kH = putK(iH), EH = entriesOf(A.L), inoH = fs.statSync(fH).ino;
    reset(CXk);
    const sH1 = askM(CXk, fH, { kind: 'seed', byte: EH[runStarts(A.L).filter((x) => x >= kH.cp.line).pop()].start, ino: inoH, kept: { name: iH.name } });
    const stH = askM(CXk, fH, { kind: 'status' });
    fs.unlinkSync(path.join(KDIR, iH.name));
    const sH2 = askM(CXk, fH, { kind: 'seed', byte: EH[runStarts(A.L).filter((x) => x >= kH.cp.line).pop()].start, ino: inoH, kept: { name: iH.name } });
    ok(!!(sH1 && sH1.seed) && stH && stH.held === true && stH.kept === true && stH.byte === kH.cp.start && !!(sH2 && sH2.seed && sH2.kept),
      `(d) A READ THAT MISSES THE BOUND IS NOT LOST: the resume is HELD — the next status: held ${stH && stH.held}, kept ${stH && stH.kept}, at byte ${stH && stH.byte} (the checkpoint's ${kH.cp.start}); the next seed answered from what is held with the file gone (${!!(sH2 && sH2.seed)})`);

    // (e) THE CEILING's ORDER IS THE HUB's OWN RECORD OF USE, never the file system's access times; (f) A FAILED WRITE is said once and
    // none is tried again; (c) A CONVERSATION's STATES DROPPED — by the archive's write (dropArchived: its rows at once, its files OFF the
    // loop — no synchronous file call — gone when its promise resolves, r10299 (5)), awaited
    // by the Rescue (drop)
    const KD2 = path.join(HOME, 'kept-27-ks'); KS._setDirForTest(KD2);
    const wrote = [], SW = { dirty: (file, o) => { wrote.push(o.name); const b = o.produce(); const bufs = b && b.list ? b.list : [b]; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(bufs.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(x))))); if (o.onWritten) o.onWritten(true, null); }, forget: () => { }, byRef: (l) => ({ list: l }) };
    KS._setWriterForTest(SW); KS._setCeilingForTest(3000);
    const mk = (i, conv) => ({ name: cryptoK.createHash('sha256').update(`k27-${i}`).digest('hex'), conv, prefix: PREFIX, size: 10, byte: 0, hash: 'h', ab: new ArrayBuffer(1000) });
    const m1 = mk(1, 'c1'), m2 = mk(2, 'c2'), m3 = mk(3, 'c3'), m4 = mk(4, 'c4');
    KS.keep([m1, m2]); await KS.load(); await flush();
    const IX = KS._stateForTest().index; IX[m1.name].usedAt = Date.now() - 2000; IX[m2.name].usedAt = Date.now() - 3000;   // m1 used last by the hub's record
    fs.utimesSync(path.join(KD2, m1.name), new Date(1000), new Date(1000)); fs.utimesSync(path.join(KD2, m2.name), new Date(9e12), new Date(9e12));   // the access times say the opposite
    KS.keep([m3, m4]); await flush();
    const left = [m1, m2, m3, m4].map((m) => fs.existsSync(path.join(KD2, m.name)));
    const SYNC27 = Object.keys(fs).filter((k) => /Sync$/.test(k) && typeof fs[k] === 'function'), real27 = new Map(SYNC27.map((k) => [k, fs[k]])); let syncCalls = 0, dropP = null;
    KS._setWriterForTest({ dirty: (file, o) => { setImmediate(() => SW.dirty(file, o)); }, forget: () => { }, byRef: SW.byRef });   // r10619 (1): the drop hands its index write in its own call — landed off it, as the real writer's thread does
    try { for (const k of SYNC27) fs[k] = function (...x) { syncCalls++; return real27.get(k).apply(this, x); }; dropP = KS.dropArchived('c1'); } finally { for (const k of SYNC27) fs[k] = real27.get(k); }
    const rowGone = !KS._stateForTest().index[m1.name], nowDrop = await dropP, goneAtOnce = rowGone && !fs.existsSync(path.join(KD2, m1.name)) && syncCalls === 0;
    KS._setWriterForTest(SW);
    const later = await KS.drop('c3'), goneAfter = !fs.existsSync(path.join(KD2, m3.name));
    const warns = []; const cw = console.warn; console.warn = (...x) => warns.push(x.join(' '));
    try {
      KS._setDirForTest(path.join(HOME, 'kept-27-fail')); let tries = 0;
      KS._setWriterForTest({ dirty: (file, o) => { tries++; if (o.onWritten) o.onWritten(false, Object.assign(new Error('no room'), { code: 'ENOSPC' })); }, forget: () => { }, byRef: (l) => ({ list: l }) });
      KS.keep([mk(5, 'c5')]); await KS.load(); await flush(); const t1 = tries;
      KS.keep([mk(6, 'c6')]); await flush(); KS.keep([mk(7, 'c7')]); await flush();
      ok(J(left) === J([true, false, true, true]) && nowDrop === 1 && goneAtOnce && later === 1 && goneAfter && t1 >= 1 && tries === t1 && warns.filter((w) => /\[kept-seed\]/.test(w) && /could not be written/.test(w)).length === 1,
        `(e) THE CEILING BY THE HUB's RECORD OF USE: past a ceiling of three, the least recently used by the index goes (kept: ${J(left)}) though the file system's access times say the opposite; (c) the archive's drop: its row gone at once (${rowGone}), ${nowDrop} file gone when its promise resolved, ${syncCalls} synchronous file call(s) (${goneAtOnce}), drop: ${later} gone when awaited (${goneAfter}); (f) a failed write said ${warns.filter((w) => /could not be written/.test(w)).length} time(s), writes tried ${tries} (none after the first failure: ${tries === t1})`, { left, warns, tries, t1 });
    } finally { console.warn = cw; KS._setWriterForTest(null); KS._setCeilingForTest(null); }

    // (c) THE HOOKS, pinned: the archive's write drops at once before it is handed on; the Rescue drops after its swap, before it answers
    const PRS = read('src/routes/persistence.js'), TSS = read('src/transcript-service.js');
    ok(/const seen = \{\};\n {4}UO\.moveFacts\([^\n]*maxMoves, seen, [^\n]*\n {4}keptDropArchived\(seen\.moves\);/.test(PRS) && /KS\.dropArchived\(/.test(PRS)
      && /function keptDropArchived\(moves\) \{\n {4}let KS = null; try \{ KS = require\('\.\.\/kept-seed\.js'\); \} catch \{ return; \}\n {4}if \(!KS\.isActive\(\)\) return;/.test(PRS) && !/userStateHold\.after\s*=/.test(PRS)
      && /const out = await rescueOnce\(fp, ctx, \{[^\n]*\);\n(?: {6}\/\/[^\n]*\n)+ {6}if \(out\.replaced \|\| out\.skipped \|\| \(out\.notRead && out\.notRead\.records\)\) \{ try \{ keptSeed\(\)\.drop\(r\.sessionId\)\.catch\(\(\) => \{ \}\); \} catch \{ \} \}\n/.test(TSS),
      '(c) THE HOOKS (r10553): the archive (writeUserState STARTS the newly archived conversation\'s drop, waited for by nothing — the feature is touched only when a conversation was newly archived, and nothing runs in a life that kept or looked up no state) and the Rescue (after its rewrite landed: started, never awaited — since the rescue off the loop\'s train form, in rescue() where the session is in scope, on the road that rewrote the file)');

    // (g) FOR A LIST HELD WHOLE NOTHING IS KEPT AND THE FOLDER IS NEVER MADE (主开发 r17789): the attach's walk and seed ask the lane nothing; RED: a copy
    // that walks whatever the list is asks with the kept folder
    const KD3 = path.join(HOME, 'kept-27-off'); KS._setDirForTest(KD3);
    const wholeRoad = async (T) => {
      const asks = [], stamp = { byte: 0, ino: fs.statSync(fA).ino }; CXk.transcriptConvertAsync = (fp, b, q) => { asks.push(q); return new Promise(() => { }); };
      try {
        T._walksForTest.reset();
        await T.attachWalk({ conv: SID, fp: fA, prefix: PREFIX, seen: true, stamp });
        await T.attachSeed({ conv: SID, fp: fA, prefix: PREFIX, seen: true, stamp, boundMs: 50 });
      } finally { CXk.transcriptConvertAsync = realAsync; T._walksForTest.reset(); }
      return { asks: asks.length, keep: asks.filter((q) => q && q.keep && q.keep.dir === KD3).length };
    };
    const go = await wholeRoad(TSK), goRed = await wholeRoad(tsCopy("  const none = await noOlderPart(fp, stamp); if (none) return { walk: false, why: none };\n", '', '§27 a walk of a list held whole'));
    ok(go.asks === 0 && !fs.existsSync(KD3) && goRed.keep >= 1,
      `(g) A LIST HELD WHOLE: the attach's walk and seed asked the lane ${go.asks} time(s), no folder made (${!fs.existsSync(KD3)}) — RED (walked all the same): ${goRed.keep} ask(s) naming the kept folder`);

    // (h) NOTHING IS KEPT FOR NOW (主开发 r17893: what is kept on disk must be of use): the module as the hub has it, no folder handed to it. An open of a conversation with an older part walks it and asks for
    // its seed, no ask names a folder, no index is read, and a walk that is told of no folder makes no state. RED: a copy that keeps
    const KSP = path.join(REPO, 'src/kept-seed.js'), KD4 = path.join(HOME, 'kept-27-none'), HERE = ["path.join(__dirname, '..', 'data', 'kept-seeds')", JSON.stringify(KD4)];
    const shipped = (...more) => copyOfSrc('src/kept-seed.js', [HERE, ...more].reduce((t, [a, b]) => anchored(t, a, b, '§27 (h) the store as the hub has it'), read('src/kept-seed.js')));
    const keptNow = async (M) => {
      const asks = [], was = require.cache[require.resolve(KSP)].exports, EF = entriesOf(A.L), stamp = { byte: EF[runStarts(A.L).pop()].start, ino: fs.statSync(fA).ino };
      require.cache[require.resolve(KSP)].exports = M; CXk.transcriptConvertAsync = (fp, b, q) => { asks.push(q); return new Promise(() => { }); };
      try {
        TSK._walksForTest.reset();
        await TSK.attachWalk({ conv: SID, fp: fA, prefix: PREFIX, seen: true, stamp });
        await TSK.attachSeed({ conv: SID, fp: fA, prefix: PREFIX, seen: true, stamp, boundMs: 80 });
      } finally { CXk.transcriptConvertAsync = realAsync; require.cache[require.resolve(KSP)].exports = was; TSK._walksForTest.reset(); }
      return { asks: asks.map((q) => q.kind).join(), named: asks.filter((q) => q.keep).length, active: M.isActive() };   // `active`: the folder named, or the index asked for
    };
    const none = await keptNow(shipped()), noneRed = await keptNow(shipped(['let keeps = false;', 'let keeps = true;']));
    reset(CXk); const bare = askM(CXk, fA, { kind: 'pass', keep: null });
    ok(/pass/.test(none.asks) && none.named === 0 && !none.active && !!bare && !bare.__kept && noneRed.named >= 1 && noneRed.active,
      `(h) NOTHING IS KEPT FOR NOW: an open's walk and its seed (asks ${none.asks}) name no folder (${none.named}), its index is not asked for (${!none.active}) and a walk told of none makes no state (${!bare.__kept}) — RED (a copy that keeps): ${noneRed.named} ask(s) name it`, { none, noneRed });

    // (h) NO NEW WORD: a kept seed not yet confirmed reads on the page as today's «unseeded» (E1's slab and its sentence); the ask said
    // the resident's kept marks. RED: a copy that hands the lane's own word through
    const unconf = async (T) => {
      let asked = null; CXk.transcriptConvertAsync = (fp, b, q) => { if (q && q.kind === 'range') asked = q; return Promise.resolve(q && q.kind === 'range' ? { notHere: 'unconfirmed' } : { at: 1, lines: 1, done: true }); };
      try { T._walksForTest.reset(); const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SSk.SessionMessages(x, undefined, {}), hosts: null }); const r = await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, fA, 0, 4, { prefix: PREFIX, ranges: true, keptFrom: { byte: 0, hash: 'h' }, rangeWaitMs: 1000 }); return { cards: r && r.cards, kept: !!(asked && asked.keptFrom) }; }
      catch (e) { return { cards: `threw: ${e.message}`, kept: !!(asked && asked.keptFrom) }; }
      finally { CXk.transcriptConvertAsync = realAsync; T._walksForTest.reset(); }
    };
    const hn = await unconf(TSK), hr = await unconf(tsCopy("cards = rc && rc.notHere === 'unconfirmed' ? 'unseeded' : (rc && rc.notHere) || 'slab';", "cards = (rc && rc.notHere) || 'slab';", '§27 no new word'));
    ok(hn.cards === 'unseeded' && hn.kept && hr.cards === 'unconfirmed',
      `(h) NO NEW WORD: an unconfirmed kept seed's older page reads «${hn.cards}» (E1's slab and its sentence, as today); the ask carried the resident's kept marks: ${hn.kept} — RED (the lane's word handed through): «${hr.cards}»`);

    // (i) WHAT IS KEPT ON DISK IS OF USE (主开发 r17893), THE WORKER's HALF: a state is resumed while the file's walk is on its way — the seed is answered beside it, the walk not driven by it; and the walk, whose own
    // checkpoints lie elsewhere (this one was made with a wide spacing), takes the digest at the state's place, so the list's older pages are confirmed. RED: a copy that resumes only where nothing is held (the ask drives
    // the walk instead); a copy that does not hand the walk the place (the older pages are never confirmed)
    const beside = (M, tag) => {
      reset(M); const f = fileK(`by-${tag}`, A.L), ino = fs.statSync(f).ino, E = entriesOf(A.L), r = askM(M, f, { kind: 'pass' }), item = r && r.__kept && r.__kept[0]; if (!item) return { made: false };
      const kst = putK(item), at = E[runStarts(A.L).filter((x) => x >= kst.cp.line).pop()].start;
      reset(M); M._passesForTest(undefined, 1e9);
      const one = (q) => { try { return M.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: SID, keep, ...q }, { bytes: 4096, ms: 60000 }); } catch (e) { return { more: Number.isFinite(e.pos) ? e.pos : String(e.message) }; } };
      const p1 = one({ kind: 'pass' }), pass = [...M._passesForTest().values()][0], was = pass ? pass.byte : -1, nobodys = !(pass && pass.person);
      const s = one({ kind: 'seed', byte: at, ino, kept: { name: item.name, byte: kst.cp.start } }), now = pass ? pass.byte : -2, held = M._keptForTest().KEPT_HELD.size;
      if (pass) delete pass.person;
      const full = askM(M, f, { kind: 'pass', person: true }), persons = !!(pass && pass.person > 0), g = askM(M, f, { kind: 'range', a: 0, b: 4, keptFrom: { byte: kst.cp.start, hash: kst.cp.hashAt } });
      return { made: true, nobodys, persons, page: Number.isFinite(p1.more), far: was > 0 && was < kst.cp.start, seeded: !!s.seed, kept: !!s.kept, moved: now - was, held, passes: M._passesForTest().size, done: !!(full && full.done), range: g && g.notHere ? g.notHere : Array.isArray(g && g.messages) ? 'range' : J(g) };
    };
    const byN = beside(CXk, 'n'), byAlone = beside(codexCopy('(!e || (!e.atEnd && (e.byte || 0) <= Number(q.kept.byte)))', '!e', '§27 (i) resumed only where nothing is held'), 'r'), byBlind = beside(codexCopy('    if (e && e.pass.hash) e.pass.want(Number(q.kept.byte));', '    ', '§27 (i) the walk not handed the place'), 'b'), byNobody = beside(codexCopy(" || !!(q && q.person === true);", ';', '§27 (i) a walk that is a person\'s, not marked'), 'p');
    ok(byN.made && byN.page && byN.far && byN.seeded && byN.kept && byN.moved === 0 && byN.held === 0 && byN.passes === 1 && byN.done && byN.range === 'range' && !byAlone.seeded && byAlone.moved > 0 && byBlind.seeded && byBlind.range === 'unconfirmed',
      `(i) A STATE IS RESUMED BESIDE THE WALK ON ITS WAY: one page of the walk made, the seed answered from the state (${byN.seeded}, kept ${byN.kept}), the walk moved by it ${byN.moved} bytes, nothing held beside the one pass (${byN.held}, ${byN.passes}); the walk then ends and the older page is «${byN.range}» — RED: resumed only where nothing is held, the ask drives the walk (${byAlone.moved} bytes, seeded ${byAlone.seeded}); the walk not handed the place: «${byBlind.range}»`, { byN, byAlone, byBlind });

    ok(byN.nobodys && byN.persons && !byNobody.persons, `(i) …and a walk begun for a person's older page is marked as a person's for the minute after, as a page of a range marks it (${byN.persons}); one an open began is not (${!byN.nobodys}) — RED (its word not read): ${byNobody.persons}`, { byN, byNobody });

    // (j) THE CHECKPOINT THAT IS KEPT lies before the place where an open of the file begins its list (its last 32 MiB, here a copy's few): the seed of that very place is answered from it and is the whole's. RED: the last
    // checkpoint of all lies behind it and seeds nobody. One too far from the file's end for an attach's wait is not written
    const fJ = fileK('border', A.L), szJ = fs.statSync(fJ).size, EJ = entriesOf(A.L), RJ = runStarts(A.L);
    reset(CXk); const lastJ = askM(CXk, fJ, { kind: 'pass' }), startsJ = [...CXk._passesForTest().values()][0].pass.checkpoints.map((c) => c.start), lineJ = RJ.find((x) => EJ[x].start >= startsJ[2] + 1 && EJ[x].start < startsJ[3]) ?? RJ.find((x) => EJ[x].start === startsJ[3]), openJ = EJ[lineJ].start;
    const wantJ = startsJ.filter((x) => x <= openJ).pop(), BORDER = codexCopy('const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', `const JSONL_TAIL_BYTES = ${szJ - openJ};`, '§27 (j) a small tail');
    const keptAt = (M, reach) => { reset(M); const r = askM(M, fJ, { kind: 'pass', keep: { ...keep, ...(reach === undefined ? {} : { reach }) } }); return r && r.__kept ? r.__kept[0] : null; };
    const seedAtOpen = (M, item) => { if (!item) return { seed: null }; putK(item); reset(M); return askM(M, fJ, { kind: 'seed', byte: openJ, ino: fs.statSync(fJ).ino, kept: { name: item.name, byte: item.byte } }); };
    reset(CXk); const wholeJ = askM(CXk, fJ, { kind: 'seed', byte: openJ, ino: fs.statSync(fJ).ino });
    const kJ = keptAt(BORDER), sJ = seedAtOpen(BORDER, kJ), rJ = lastJ.__kept[0], sJr = seedAtOpen(CXk, rJ), near = keptAt(BORDER, szJ - wantJ), farJ = keptAt(BORDER, szJ - wantJ - 1);
    ok(startsJ.length >= 5 && !!kJ && kJ.byte === wantJ && kJ.byte <= openJ && !!sJ.seed && !!wholeJ.seed && J(sJ.seed) === J(wholeJ.seed) && rJ.byte === startsJ[startsJ.length - 1] && rJ.byte > openJ && sJr.keptBelow === true && !sJr.seed && !!near && farJ === null,
      `(j) THE CHECKPOINT KEPT LIES BEFORE THE OPEN's PLACE: of ${startsJ.length} checkpoints the one at byte ${kJ && kJ.byte} (the list begins at ${openJ} of ${szJ}); its seed is the whole's (${J(sJ.seed) === J(wholeJ.seed)}) — RED (the last one, at ${rJ && rJ.byte}): no seed («below»: ${!!sJr.keptBelow}); one that lies past an attach's reach is not written (${farJ === null}), one at its edge is (${!!near})`, { startsJ, openJ, wantJ, kept: kJ && kJ.byte, sJ: { ...sJ, seed: !!sJ.seed }, sJr: { ...sJr, seed: !!sJr.seed } });

    // (k) ASKED IN THE ORDER OF A REAL OPEN, THROUGH THE REAL LANE: the attach's own walk begins at the file's first byte, the seed is asked right behind it. The list is seeded from the kept state while the walk is still on
    // its way, no second walk of the file begins, and once that walk has ended the list's older pages are the range's. The attach's wait covers what lies behind the checkpoint and not the file (a copy's rate stands for a
    // long one). RED: a copy that looks at no kept state while a walk is on its way: «beyond-reach», as every open after a start of the hub was
    KS._setDirForTest(KDIR); KS._setWriterForTest(SW);
    reset(CXk); const fO = fileK('order', A.L), iO = askM(CXk, fO, { kind: 'pass' }).__kept[0], kO = putK(iO), EO = entriesOf(A.L), szO = fs.statSync(fO).size, stampO = { byte: EO[runStarts(A.L).filter((x) => x >= kO.cp.line).pop()].start, ino: fs.statSync(fO).ino };
    const bbO = fs.readFileSync(path.join(KDIR, iO.name)); KS.keep([{ ...iO, ab: bbO.buffer.slice(bbO.byteOffset, bbO.byteOffset + bbO.byteLength) }]); await KS.load(); await flush();
    const RATEO = (sec) => `const WALK_RATE = ${Math.floor(((szO - kO.cp.start) + szO) / 2 / sec)};`, tsOf = (more = [], sec = 20) => { let src = read('src/transcript-service.js'); for (const [x, y] of [['const WALK_RATE = 400e6;', RATEO(sec)], ['const WARM_BYTES = 8 * 1024 * 1024;', 'const WARM_BYTES = 0;'], ...more]) src = anchored(src, x, y, '§27 (k)'); const tsFile = path.join(REPO, 'src/transcript-service.js'), m = new Module27(tsFile, null); m.filename = tsFile; m.paths = Module27._nodeModulePaths(path.dirname(tsFile)); m._compile(src, tsFile); return m.exports; };
    const orderOf = async (T, { sec = 20, page = { bytes: 4096, ms: 60000 }, landed = false } = {}) => {   // `landed`: the seed is asked once the walk's first page has come home, and not beside it
      const pool = new SafeFs27({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } } }), W = T._walksForTest, asks = [];
      let open = null, first = null, here = null; const gate = new Promise((r) => { open = r; }), paged = new Promise((r) => { here = r; });
      try {
        CXk._setTranscriptPoolForTest(pool); W.reset();
        CXk.transcriptConvertAsync = (fp, b, q, o) => {
          asks.push(q.kind); if (q.kind !== 'pass') return realAsync(fp, b, q, o);
          return (async () => { try { const x = await pool.lane('convert').call('convert', { fp, backend: b, q, page }); if (x && x.__foldMore) { first = x.__foldMore; o.onPage(first); } } finally { here(); } await gate; return realAsync(fp, b, q, o); })();   // the walk stands after its first page till the leg says: on its way
        };
        const at = { conv: SID, fp: fO, prefix: PREFIX, seen: true, stamp: stampO };
        await T.attachWalk(at); if (landed && W.WALKING.size) await paged; const s = await T.attachSeed({ ...at, boundMs: sec * 1000 }), w = [...W.WALKING.values()][0] || null;
        const out = { why: s.why, kept: s.kept === true, going: !!w && w.pos < kO.cp.start, drives: W.WALK_COUNT.drives, first, asks: asks.join() };
        open(); if (w) await w.done;
        if (s.seed) out.page = (await T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SSk.SessionMessages(x, undefined, {}), hosts: null }).gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, fO, 0, 4, { prefix: PREFIX, ranges: true, seeded: true, keptFrom: s.seed.kept, rangeWaitMs: 60000 })).cards;
        return out;
      } finally { open(); CXk.transcriptConvertAsync = realAsync; W.reset(); CXk._setTranscriptPoolForTest(null); try { pool.close(); } catch { } }
    };
    const od = await orderOf(tsOf()), odRed = await orderOf(tsOf([['  let kk = kleft > 0 ?', '  let kk = !w && kleft > 0 ?']]));   // stale-pins: kept — the red copy's own text
    // …and in the first moment of all, when the walk still builds the line index: that page's place is the index's, far past the state's, and the walk stands at the first byte. The file grew by a few lines since: the state's checkpoint was its last one, and no page could stand between that and the end
    fs.appendFileSync(fO, Array.from({ length: 6 }, (_, i) => `${JSON.stringify({ type: 'user', uuid: U(9100 + i), parentUuid: null, isSidechain: false, timestamp: iso(9100 + i), sessionId: SID, message: { role: 'user', content: `and one more, ${i}` } })}\n`).join('')); const szG = fs.statSync(fO).size;
    const IDX = { bytes: kO.cp.start + Math.floor((szG - kO.cp.start) / 2), chunk: 512, ms: 60000 }, ix = await orderOf(tsOf(), { page: IDX, landed: true }), ixRed = await orderOf(tsOf([['w.pos = m.walked ?? m.pos;', 'w.pos = m.pos;']], 1), { page: IDX, sec: 1, landed: true });
    KS._setWriterForTest(null);
    ok(od.why === 'seeded' && od.kept && od.going && od.drives === 1 && od.page === 'range' && odRed.why === 'beyond-reach' && !odRed.kept,
      `(k) ASKED IN THE ORDER OF A REAL OPEN: the walk begun first and still on its way (${od.going}), the list «${od.why}» from the kept state (${od.kept}), ${od.drives} walk of the file; the walk ended, its older page is «${od.page}» (asks: ${od.asks}) — RED (no kept state is looked at while a walk is on its way): «${odRed.why}»`, { od, odRed });

    ok(!!ix.first && ix.first.pos > kO.cp.start && ix.first.pos < szG && ix.first.walked === 0 && ix.why === 'seeded' && ix.kept && ix.going && ix.drives === 1 && !ixRed.kept && ixRed.why !== 'seeded',
      `(k) …AND WHILE THE LINE INDEX IS BUILT: its page stands at byte ${ix.first && ix.first.pos}, past the state's ${kO.cp.start}, the walk at ${ix.first && ix.first.walked}: the list is «${ix.why}» from the state (asks: ${ix.asks}) — RED (the index's place taken for the walk's): «${ixRed.why}»`, { ix, ixRed });

    // (l) A WALK BEGUN ANEW FOR A LIST THAT WAS SEEDED FROM A KEPT STATE TAKES THE DIGEST AT THAT STATE's PLACE (主开发 r17937): the file's pass was let go meanwhile, and a page too far off for its wait begins the walk alone
    // and is the hub's own; the next one, the walk done, is the range's. So it is for the walk of a later attach and of a first turn. The walk's own checkpoints lie elsewhere (a wide spacing stands for a long file's thinned
    // ones). RED: the place not handed on: the walk goes past it, and every older page of that load is drawn by itself
    const letGo = async (T, begin) => {
      reset(CXk); const f = fileK('letgo', A.L), kst = putK(askM(CXk, f, { kind: 'pass' }).__kept[0]), kept = { byte: kst.cp.start, hash: kst.cp.hashAt }, W = T._walksForTest;
      reset(CXk); CXk._passesForTest(undefined, 1e9); W.reset(); CXk.transcriptConvertAsync = async (fp, b, q) => askM(CXk, fp, q);
      const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SSk.SessionMessages(x, undefined, {}), hosts: null });
      const page = async () => (await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: HOME }, f, 0, 4, { prefix: PREFIX, ranges: true, seeded: true, keptFrom: kept, bytes: fs.statSync(f).size })).cards;
      try {
        const at = { fp: f, prefix: PREFIX, stamp: { ...stampO, ino: fs.statSync(f).ino, kept } }, first = begin === 'page' ? await page() : (begin === 'attach' ? await T.attachWalk({ ...at, conv: SID, seen: true }) : await T.firstTurnWalk({ ...at, threadId: SID })).walk;
        for (const w of [...W.WALKING.values()]) await w.done;
        return `${first} ${W.WALK_COUNT.drives} ${await page()}`;
      } finally { CXk.transcriptConvertAsync = realAsync; W.reset(); reset(CXk); }
    };
    const lg = [], lgRed = [await letGo(tsOf([["why: 'page', keptFrom })", "why: 'page' })"]]), 'page')]; for (const b of ['page', 'attach', 'turn']) lg.push(await letGo(tsOf(), b)); for (const b of ['attach', 'turn']) lgRed.push(await letGo(tsOf([['const keptFromOf = (stamp) => (stamp && stamp.kept) || null;', 'const keptFromOf = () => null;']]), b));
    ok(J(lg) === J(['late 1 range', 'true 1 range', 'true 1 range']) && J(lgRed) === J(['late 1 unseeded', 'true 1 unseeded', 'true 1 unseeded']) && /threadId: resolvedSessionId, stamp: seam\.stamp \}\)/.test(read('src/routes/sessions.js')),
      `(l) THE FILE's PASS WAS LET GO: a list seeded from a kept state, its walk begun anew by a page, by a later attach, by a first turn («what it answered, walks, the older page behind it»): ${lg.join(' · ')} — RED (the state's place not handed to the walk): ${lgRed.join(' · ')}`, { lg, lgRed });

    // (f) NOTHING OF IT ON THE MAIN LOOP: a shown attach seeded from a kept state through the REAL lane — the main thread reads no state
    // and parses none (counted); the loop's longest turn during it is printed, not judged (a count stands for the law)
    KS._setDirForTest(KDIR); KS._setWriterForTest(SW);
    reset(CXk); const fF = fileK('main', A.L), rF = askM(CXk, fF, { kind: 'pass' }), iF = rF.__kept[0], kF = putK(iF), EF = entriesOf(A.L), stF = fs.statSync(fF);
    const bbF = fs.readFileSync(path.join(KDIR, iF.name)); KS.keep([{ ...iF, ab: bbF.buffer.slice(bbF.byteOffset, bbF.byteOffset + bbF.byteLength) }]); await KS.load(); await flush();
    reset(CXk);
    const pool = new SafeFs27({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript', poolSize: 1, laneFor: (op) => (op === 'convert' ? 'convert' : null), laneOpts: { convert: { hungMs: 0 } } });
    const rf = fs.readFileSync, rp = fs.promises.readFile, dz = v8k.deserialize; let mainReads = 0, mainParses = 0;
    const isState = (p) => typeof p === 'string' && /[0-9a-f]{64}$/.test(p);
    const { monitorEventLoopDelay } = require('perf_hooks'), h = monitorEventLoopDelay({ resolution: 10 });
    let fr = null;
    try {
      CXk._setTranscriptPoolForTest(pool);
      fs.readFileSync = function (p, ...x) { if (isState(p)) mainReads++; return rf.call(this, p, ...x); };
      fs.promises.readFile = function (p, ...x) { if (isState(p)) mainReads++; return rp.call(this, p, ...x); };
      v8k.deserialize = function (...x) { mainParses++; return dz.apply(this, x); };
      h.enable();
      fr = await TSK.attachSeed({ conv: SID, fp: fF, prefix: PREFIX, seen: true, stamp: { byte: EF[runStarts(A.L).filter((x) => x >= kF.cp.line).pop()].start, ino: stF.ino }, boundMs: 60000 });
      h.disable();
    } finally { fs.readFileSync = rf; fs.promises.readFile = rp; v8k.deserialize = dz; CXk._setTranscriptPoolForTest(null); try { pool.close(); } catch { } KS._setWriterForTest(null); }
    ok(!!fr && fr.why === 'seeded' && fr.kept === true && !!(fr.seed && fr.seed.kept) && mainReads === 0 && mainParses === 0,
      `(f) NOTHING OF IT ON THE MAIN LOOP: a shown attach seeded from a kept state through the real lane («${fr && fr.why}», kept ${fr && fr.kept}) — the main thread read ${mainReads} state(s) and parsed ${mainParses}; the loop's longest turn during it ${Math.round(h.max / 1e6)} ms (printed, not judged)`);
  } finally { CXk.transcriptConvertAsync = realAsync; reset(CXk); CXk._passesForTest(null, null); KS._setDirForTest(KDIR); }
}

console.log('§28 THE KEPT SEED\'s CURE ROUND (主开发 r10299): the check is of the seed itself on every range road; another converter\'s state never restored; nothing kept out of reach; nothing held after the landing; nothing of it in a life that kept nothing, nothing synchronous in one that did');
{
  const v8q = require('v8'), cryptoQ = require('crypto');
  const CXq = require(path.join(REPO, 'src/adapters/codex.js')), KSq = require(path.join(REPO, 'src/kept-seed.js')), TSq = require(path.join(REPO, 'src/transcript-service.js'));
  const SSq = require(path.join(REPO, 'src/session-store.js'));
  const realQ = CXq.transcriptConvertAsync, KDQ = path.join(HOME, 'kept-28'), keepQ = () => ({ dir: KSq.dir(), floor: 0 });   // the folder the module names now
  const resetQ = (M) => { M._passesForTest(null, 512).clear(); M._overForTest().clear(); const K = M._keptForTest(); K.KEPT_OUT.length = 0; K.KEPT_HELD.clear(); K.KEPT_AT.clear(); };
  const askQ = (M, f, q) => { let x = null; for (let g = 0; g < 400; g++) { x = M.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: SID, keep: keepQ(), ...q }); if (!(x && x.__foldMore)) break; } return x; };
  const fileQ = (tag, L) => { const f = path.join(HOME, `k28-${tag}.jsonl`); fs.writeFileSync(f, L.join('\n') + '\n'); return f; };
  const nameQ = (f) => { const st = fs.statSync(f); return PASS.keptName(st.dev, st.ino, PREFIX, SID); };
  const hexQ = (t) => cryptoQ.createHash('sha256').update(t).digest('hex');
  const flushQ = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); await new Promise((r) => setTimeout(r, 20)); };
  const srcCopy = (rel, edits) => { let t = read(rel); for (const [a, b, why] of edits) t = anchored(t, a, b, why); return copyOfSrc(rel, t); };
  // a store writer that lands in the call (its onWritten at once), every producer it was handed captured
  const handed = [];
  const writeOf = (file, b) => { const bufs = b && b.list ? b.list : [b]; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(bufs.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(x))))); };
  const SWQ = { dirty: (file, o) => { handed.push(o); const b = o.produce(); if (b !== null && b !== undefined) writeOf(file, b); if (o.onWritten) o.onWritten(true, null); }, forget: () => { }, byRef: (l) => ({ list: l }) };
  // the same, landing OFF the call (a turn later), as the real writer's thread does: a scene that counts the synchronous file calls
  // made IN a drop's own call (r10619 (1): the drop hands its index write in that call)
  const SWQ_LATER = { dirty: (file, o) => { setImmediate(() => SWQ.dirty(file, o)); }, forget: () => { }, byRef: SWQ.byRef };
  const E = entriesOf(A.L), RS = runStarts(A.L);
  const stateOf = (it) => v8q.deserialize(Buffer.from(it.ab));
  const lineOf = (it) => RS.filter((x) => x >= stateOf(it).cp.line).pop();
  const itemQ = (tag, conv, n = 1000) => ({ name: hexQ(`k28-${tag}`), conv, prefix: PREFIX, size: 10, byte: 0, hash: 'h', since: Date.now(), ab: new ArrayBuffer(n) });
  try {
    // ── (1) THE CHECK IS OF THE SEED ITSELF, ON EVERY ROAD THAT SERVES A RANGE: a walk keeps K; a shown attach seeds the resident from K
    // (its stamp carries K's checkpoint and digest); then (changed) the file changed in place past its head, or (replaced) changed AND a
    // later walk keeps K2 from the new bytes, its pass trimmed before the scroll; the person scrolls through the GAP road (rangeRoad →
    // gapSlabAt), the one road there is since 2.369.461. CONTROL (same): the range. REDs: a road that hands no marks, the tip's
    // confirm (the state on disk now)
    const laneQ = (M) => async (fp, b, q) => { let x = null; for (let g = 0; g < 400; g++) { x = M.transcriptConvert(fp, b, q); if (!(x && x.__foldMore)) break; } if (x && typeof x === 'object' && x.__kept) { const it = x.__kept; delete x.__kept; delete x.__transfer; KSq.keep(it); } return x; };
    const refQ = { backend: 'claude', sessionId: SID, cwd: HOME };
    const change1 = (f, before) => { const b = fs.readFileSync(f), at = b.indexOf('"text":"', 4096); if (at < 0 || at + 9 >= before) return false; const fd = fs.openSync(f, 'r+'); try { const c = b[at + 8]; fs.writeSync(fd, Buffer.from([c === 0x61 ? 0x62 : 0x61]), 0, 1, at + 8); } finally { fs.closeSync(fd); } return true; };
    const scene = async ({ M, T, kind, tag }) => {
      resetQ(M); T._walksForTest.reset(); KSq._setDirForTest(path.join(KDQ, `c1-${tag}`)); KSq._setWriterForTest(SWQ); KSq.reachBy(() => false);
      const f = fileQ(`c1-${tag}`, A.L), ino = fs.statSync(f).ino;
      const r0 = askQ(M, f, { kind: 'pass' }), K = r0 && r0.__kept && r0.__kept[0]; if (!K) return { made: false, why: 'no state' };
      KSq.keep([K]); await KSq.load(); await flushQ();
      resetQ(M);
      const line = lineOf(K), s = askQ(M, f, { kind: 'seed', byte: E[line].start, ino, kept: { name: K.name } });
      if (!(s && s.seed && s.kept)) return { made: false, why: 'not seeded' };
      const stamp = { seeded: true, kept: s.kept, byte: E[line].start, ino };
      if (kind !== 'same' && !change1(f, K.byte)) return { made: false, why: 'no text before the checkpoint' };
      let K2 = null;
      if (kind === 'replaced') {
        M._keptForTest().KEPT_AT.clear();   // ten minutes on
        const r2 = askQ(M, f, { kind: 'pass' }); K2 = r2 && r2.__kept && r2.__kept[0];
        if (K2) { KSq.keep([K2]); await flushQ(); }
        M._passesForTest().clear();   // the bound trimmed that pass
      }
      M._keptForTest().KEPT_HELD.clear();
      CXq.transcriptConvertAsync = laneQ(M);
      let cards;
      try {
        const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SSq.SessionMessages(x, undefined, {}), hosts: null });
        const o = T.rangeRoad({ stamp, ceilLine: line }).opts, r = await svc.gapSlabAt(refQ, f, Math.max(0, line - 4), line, { prefix: PREFIX, ...o, rangeWaitMs: 60000 }); cards = r && r.cards;
      } catch (e) { cards = `threw: ${e.message}`; }
      finally { CXq.transcriptConvertAsync = realQ; T._walksForTest.reset(); }
      await flushQ();
      const row = (KSq._stateForTest().index || {})[K.name];
      return { made: true, cards, row: !row ? 'none' : row.hash === K.hash ? 'K' : 'K2', replaced: !!K2 && K2.hash !== K.hash };
    };
    const R1 = {};
    for (const kind of ['same', 'changed', 'replaced']) R1[kind] = await scene({ M: CXq, T: TSq, kind, tag: kind });
    const MARKLESS = srcCopy('src/transcript-service.js', [[', ...(stamp && stamp.kept ? { keptFrom: { byte: stamp.kept.byte, hash: stamp.kept.hash } } : {}) } : {}, cards:', ' } : {}, cards:', '§28 a road that hands no kept marks']]);
    const DISK_RED = srcCopy('src/adapters/codex.js', [['        const got = keptFrom ? e.pass.digestAt(keptFrom.byte) : undefined, differs = got !== undefined && got !== keptFrom.hash;\n',
      '        const dk = (() => { try { const k = HP.keptParse(fs.readFileSync(path.join(keep.dir, HP.keptName(st.dev, st.ino, prefix, threadId)))); return k.state ? { byte: k.state.cp.start, hash: k.state.cp.hashAt } : null; } catch { return null; } })();\n'
      + '        const got = dk ? e.pass.digestAt(dk.byte) : undefined, differs = got !== undefined && got !== dk.hash;\n', '§28 the confirm reads the state on disk now (the tip)']]);
    const red1 = { changed: await scene({ M: CXq, T: MARKLESS, kind: 'changed', tag: 'red-changed' }), replaced: await scene({ M: CXq, T: MARKLESS, kind: 'replaced', tag: 'red-replaced' }),
      diskReplaced: await scene({ M: DISK_RED, T: TSq, kind: 'replaced', tag: 'red-disk-replaced' }) };
    const made1 = [...Object.values(R1), ...Object.values(red1)].every((x) => x.made) && R1.replaced.replaced;
    ok(made1 && R1.same.cards === 'range' && R1.changed.cards === 'unseeded' && R1.replaced.cards === 'unseeded' && R1.changed.row !== 'K' && R1.replaced.row === 'K2'
      && red1.changed.cards === 'range' && red1.replaced.cards === 'range' && red1.diskReplaced.cards === 'range',
      `(1) THE CHECK IS OF THE SEED ITSELF: a resident seeded from K — unchanged «${R1.same.cards}», changed in place «${R1.changed.cards}» (K no longer kept: ${R1.changed.row !== 'K'} — the walk's end kept the new bytes' state), K replaced by a later walk and its pass trimmed «${R1.replaced.cards}» (K2 stays: ${R1.replaced.row}) — RED (a road that hands no marks): changed «${red1.changed.cards}», replaced «${red1.replaced.cards}»; RED (the tip's confirm, the state on disk now): replaced «${red1.diskReplaced.cards}» beside the wrongly seeded tail`, { R1, red1 });

    // ── (2) A STATE WRITTEN BY ANOTHER CONVERTER IS NEVER RESTORED: the state carries its shape's mark, computed; another mark is dropped
    // and the open unseeded; the converter gains a field — another mark; RED: a hand-kept mark — the field gained, the old state restored
    resetQ(CXq); KSq._setDirForTest(path.join(KDQ, 'mark')); KSq._setWriterForTest(SWQ);
    const fM = fileQ('mark', A.L), rM = askQ(CXq, fM, { kind: 'pass' }), iM = rM.__kept[0], bM = Buffer.from(iM.ab), sM = v8q.deserialize(bM);
    const otherM = v8q.serialize({ ...sM, mark: '0'.repeat(32) });
    fs.mkdirSync(KSq.dir(), { recursive: true }); fs.writeFileSync(path.join(KSq.dir(), iM.name), otherM);
    resetQ(CXq);
    const sOther = askQ(CXq, fM, { kind: 'seed', byte: E[lineOf(iM)].start, ino: fs.statSync(fM).ino, kept: { name: iM.name } });
    const GAIN = ['const CARRIED = [\n', "const CARRIED = [\n  { name: '_k28', ids: () => [], word: 'seed', why: 'the r10299 leg: a field the converter gained' },\n", '§28 the converter gains a carried field'];
    const HAND = ["const markOf = (shape) => crypto.createHash('sha256').update(JSON.stringify(shape)).digest('hex').slice(0, 32);", "const markOf = (shape) => crypto.createHash('sha256').update(String(shape.v)).digest('hex').slice(0, 32);", '§28 a hand-kept mark'];
    const GAINED = srcCopy('src/history-pass.js', [GAIN]), H0 = srcCopy('src/history-pass.js', [HAND]), H1 = srcCopy('src/history-pass.js', [HAND, GAIN]);
    const shapeM = PASS._shapeOfForTest('claude'), ownMark = PASS._markOfForTest({ ...shapeM, own: [...shapeM.own, ['_k28', 'map']] });
    const handBlob = v8q.serialize({ ...sM, mark: H0.keptMark('claude') }), handRed = H1.keptParse(handBlob);
    ok(typeof sM.mark === 'string' && sM.mark === PASS.keptMark('claude') && PASS.keptParse(otherM).bad === 'version' && !!sOther && sOther.keptBad === 'version' && !sOther.seed
      && GAINED.keptMark('claude') !== PASS.keptMark('claude') && GAINED.keptParse(bM).bad === 'version' && ownMark !== PASS.keptMark('claude') && !!handRed.state,
      `(2) ANOTHER CONVERTER's STATE IS NEVER RESTORED: a state carries its shape's mark (${String(sM.mark).slice(0, 8)}…: the converter's tables, a fresh manager's own fields, the state's own) — another mark «${PASS.keptParse(otherM).bad}», its open «${sOther && sOther.keptBad}» (no seed: unseeded); the converter GAINS a carried field: another mark, this hub's state «${GAINED.keptParse(bM).bad}»; a fresh manager's field added: another mark (${ownMark !== PASS.keptMark('claude')}) — RED (a hand-kept mark): the field gained, the old state restored (${!!handRed.state})`);

    // ── (3) NOTHING IS KEPT FOR A CONVERSATION OUT OF A PERSON's REACH: after the archive's drop no state of it lands — a walk still
    // running, a held pass trimmed later, an item already queued; the Rescue's drop the same for a walk begun before it; lifted when it is
    // back in reach (a NEW walk keeps). RED: a copy whose keep refuses nothing
    const archived = new Set();
    const outScene = async (K, which) => {
      resetQ(CXq); archived.clear(); K._setDirForTest(path.join(KDQ, `out-${which}-${K === KSq ? 'n' : 'r'}`)); K._setWriterForTest(SWQ); K.reachBy((c) => archived.has(c)); K.dir();
      const f = fileQ(`out-${which}`, A.L), f2 = fileQ(`out2-${which}`, A.L), nm = nameQ(f), items = [];
      const take = (x) => { if (x && x.__kept) for (const i of x.__kept) if (i.name === nm) items.push(i); return x; };
      const P = CXq._passesForTest(), KK = CXq._keptForTest(), gap = KK.KEEP_GAP_MS, back = () => { for (const e of P.values()) if (e.keptAt !== undefined) e.keptAt -= gap + 1; for (const v of KK.KEPT_AT.values()) v.at -= gap + 1; };
      const kept = () => fs.existsSync(path.join(K.dir(), nm));
      let before = null;
      if (which === 'running' || which === 'rescue') {   // a walk begun, not ended, when the drop lands
        let more = false; try { const x = CXq.transcriptConvert(f, 'claude', { prefix: PREFIX, threadId: SID, keep: keepQ(), kind: 'pass' }, { bytes: 4096, ms: 60000 }); more = !!(x && x.__foldMore); take(x); } catch { more = true; }
        if (!more) return { which, made: false, why: 'the walk ended in one page' };
        if (which === 'running') { archived.add(SID); await K.dropArchived(SID); } else await K.drop(SID);
        take(askQ(CXq, f, { kind: 'pass' }));
      } else if (which === 'held') {   // kept, archived (dropped), new bytes walked, the pass trimmed past the gap later
        take(askQ(CXq, f, { kind: 'pass' })); K.keep(items.splice(0)); await K.load(); await flushQ(); before = kept();
        archived.add(SID); await K.dropArchived(SID);
        fs.appendFileSync(f, A.L[1] + '\n'); take(askQ(CXq, f, { kind: 'pass' })); back();
        CXq._passesForTest(1); take(askQ(CXq, f2, { kind: 'pass' })); CXq._passesForTest(null);
      } else if (which === 'queued') {   // made, not yet handed on, when the archive lands
        take(askQ(CXq, f, { kind: 'pass' })); archived.add(SID); await K.dropArchived(SID);
      }
      const n = items.length; K.keep(items.splice(0)); await K.load(); await flushQ();
      const written = kept();
      // lifted: back in reach (un-archived; after the Rescue it never left), ten minutes on, a NEW walk keeps
      archived.clear(); resetQ(CXq); take(askQ(CXq, f, { kind: 'pass' })); K.keep(items.splice(0)); await flushQ();
      return { which, made: true, items: n, written, before, lifted: kept() };
    };
    const NOREFUSE = srcCopy('src/kept-seed.js', [["      if (refused(it.conv || null, it.since)) continue;   // r10299 (3): out of reach, or made from bytes read before its drop\n", '', '§28 keep refuses nothing'],
      ["        if (refused(meta.conv, meta.since)) { remove(name); return; }   // dropped while it flew: gone again\n", '', '§28 the landing refuses nothing']]);
    const W3 = ['running', 'held', 'queued', 'rescue'], O3 = {}, O3r = {};
    for (const w of W3) O3[w] = await outScene(KSq, w);
    for (const w of W3) O3r[w] = await outScene(NOREFUSE, w);
    ok(W3.every((w) => O3[w].made && O3[w].items >= 1 && !O3[w].written && O3[w].lifted && O3r[w].made && O3r[w].written) && O3.held.before === true,
      `(3) NOTHING IS KEPT OUT OF REACH: after the archive's drop — a walk still running: ${O3.running.items} state(s) made, written ${O3.running.written}; a held pass trimmed later: ${O3.held.items}, written ${O3.held.written} (its first state was on disk before: ${O3.held.before}); an item already queued: ${O3.queued.items}, written ${O3.queued.written}; after the Rescue's drop, a walk begun before it: ${O3.rescue.items}, written ${O3.rescue.written}; lifted (back in reach, a new walk): ${W3.map((w) => O3[w].lifted).join('/')} — RED (keep refuses nothing): written ${W3.map((w) => O3r[w].written).join('/')}`, { O3, O3r });

    // ── (4) A KEPT STATE IS ON DISK, NOT IN THE HUB's MEMORY (r10389 (1): AFTER THE LANDING NOTHING THE HUB HOLDS REACHES THE STATE's
    // BYTES — proved by REACH, never by what a producer yields): a weak reference to each item's buffer, the writes landed through a
    // REAL store writer (its slot keeps the producer and the landing's callback), the leg's own references dropped, a forced collection:
    // every reference cleared. RED: the tip's landing callback, which names the item
    const SWR = require(path.join(REPO, 'src/store-writer.js'));
    let gcQ = globalThis.gc; if (typeof gcQ !== 'function') { v8q.setFlagsFromString('--expose-gc'); gcQ = require('vm').runInNewContext('gc'); }
    const reachScene = async (K, tag) => {
      const w = SWR.create({ log: { log() { }, warn() { }, error() { } } });
      K._setDirForTest(path.join(KDQ, `reach-${tag}`)); K._setWriterForTest(w); K.reachBy(() => false); K.dir();
      const names = [];
      // r10553: the copy road (1 MiB) and the PIECES road real states take (one item above store-writer.js PIECE_BYTES)
      const refs = (() => { const items = [[1, 1 << 20], [2, 1 << 20], [3, SWR.PIECE_BYTES + (1 << 20)]].map(([i, n]) => itemQ(`reach-${tag}-${i}`, `r${i}`, n)); for (const it of items) names.push(it.name); const r = items.map((it) => new WeakRef(it.ab)); K.keep(items); return r; })();
      let landed = false;
      for (let i = 0; i < 400 && !landed; i++) { await new Promise((r) => setTimeout(r, 20)); const ix = K._stateForTest().index || {}; landed = names.every((n) => !!ix[n]); }
      await flushQ(); gcQ(); await new Promise((r) => setTimeout(r, 30)); gcQ(); await new Promise((r) => setTimeout(r, 30));
      return { landed, onDisk: names.every((n) => fs.existsSync(path.join(K.dir(), n))), reached: refs.filter((r) => r.deref() !== undefined).length, of: refs.length };
    };
    const REACH_RED = srcCopy('src/kept-seed.js', [['      writeState(meta, Buffer.from(it.ab));   // a view of the transferred buffer: nothing copied here\n', '      writeState({ ...meta, item: it }, Buffer.from(it.ab));\n', '§28 (4) the landing\'s callback names the item (the tip)']]);
    // r13178 (the fast tier's time): the two scenes SIDE BY SIDE — each its own folder, its own real writer and its own module, each
    // reading only its own weak references; the writer's debounce is waited out once for both, never bypassed
    const [h4, h4r] = await Promise.all([reachScene(KSq, 'n'), reachScene(REACH_RED, 'r')]);
    ok(h4.landed && h4.onDisk && h4.of === 3 && h4.reached === 0 && h4r.landed && h4r.reached === 3,
      `(4) ON DISK, NOT IN MEMORY, BY REACH: three states landed through a real store writer — two of 1 MiB (the copy road), one of ${Math.round((SWR.PIECE_BYTES + (1 << 20)) / 1048576)} MiB (the pieces road, above its ${Math.round(SWR.PIECE_BYTES / 1048576)} MiB) (on disk: ${h4.onDisk}); after a forced collection ${h4.reached} of ${h4.of} buffers can still be reached — RED (the tip's landing callback naming the item): ${h4r.reached} of ${h4r.of} still reached`, { h4, h4r });
    KSq._setWriterForTest(SWQ);

    // r13178 (the fast tier's time) THE FOLDER SETTLES: every readdir and unlink of fs.promises the kept seed's sweeps start is counted
    // while it flies — landScene's «flying» below, widened to the folder's listing. A sweep off the load ends when its listing and its
    // unlinks have answered: the scenes from (5) to (6) wait on THAT FACT, never on a clock (a red that starts none settles at once, its
    // file still there — it waited out 2 s for a removal that could never come). A scene's own stand-in unlink (one held for ever, one
    // refused) replaces this one while it stands and restores it after; one never answered is never counted
    const FSPQ = fs.promises, readdirQ = FSPQ.readdir, unlinkQ = FSPQ.unlink; let flyingQ = 0;
    const countedQ = (fn) => function (...x) { flyingQ++; const p = fn.apply(this, x); p.then(() => { flyingQ--; }, () => { flyingQ--; }); return p; };
    FSPQ.readdir = countedQ(readdirQ); FSPQ.unlink = countedQ(unlinkQ);
    const settledQ = async () => { for (let i = 0; i < 1000; i++) { await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); if (flyingQ === 0) return true; await new Promise((r) => setTimeout(r, 2)); } return false; };
    // ── (5) WITH THE SWITCH OFF NOTHING OF IT RUNS; WITH IT ON NOTHING OF IT IS SYNCHRONOUS ON THE LOOP; A PERSON's ANSWER NEVER STANDS
    // BEHIND THE CLEANUP OF THIS CACHE (r10553): the drops are started by their door and waited for by nothing. NEVER SERVED AFTER: the
    // unlink held for ever, the archived conversation's state still on disk — the read never serves it, archived nor back in reach
    // before a new state is kept; RED: the feature's own record and the read's checks cut (the drop leaves its row) — served. GONE IN
    // THE END: an unlink the storage refused leaves the file; the index's next load (a new life, the same folder) sweeps it; RED: a
    // sweep that removes nothing. THE LIST OF WAITS IS EMPTY: the user-state door and the Rescue name no promise of the kept seed
    KSq._setDirForTest(path.join(KDQ, 'off'));
    const offDrop = KSq.dropArchived(SID), offPlain = await KSq.drop(SID), offActive = KSq.isActive();
    const SYNC5 = Object.keys(fs).filter((k) => /Sync$/.test(k) && typeof fs[k] === 'function'), real5 = new Map(SYNC5.map((k) => [k, fs[k]]));
    const servedScene = async (K, tag) => {
      K._setDirForTest(path.join(KDQ, `served-${tag}`)); K._setWriterForTest(SWQ); const arch = new Set(); K.reachBy((c) => arch.has(c));
      const a = itemQ(`served-${tag}`, 'c5', 64); K.keep([a]); await K.load(); await flushQ();
      const o = { before: !!K.lookup(a.name), sync: 0, rowGone: null, onDisk: null, archived: 'x', back: 'x' };
      K._setWriterForTest(SWQ_LATER);   // r10619 (1): the index's write is handed in the drop's own call — landed off it, as the real writer does
      const ulk = fs.promises.unlink; fs.promises.unlink = () => new Promise(() => { });   // the storage never answers
      try {
        try { for (const k of SYNC5) fs[k] = function (...x) { o.sync++; return real5.get(k).apply(this, x); }; arch.add('c5'); K.dropArchived('c5'); o.rowGone = !(K._stateForTest().index || {})[a.name]; }
        finally { for (const k of SYNC5) fs[k] = real5.get(k); }
        await flushQ();
        o.onDisk = fs.existsSync(path.join(K.dir(), a.name));
        o.archived = !!K.lookup(a.name);
        arch.delete('c5'); o.back = !!K.lookup(a.name);   // back in reach, no new state kept yet
      } finally { fs.promises.unlink = ulk; }
      return o;
    };
    const SERVED_RED = srcCopy('src/kept-seed.js', [['  if (index) delete index[name];\n', '', "§28 (5) the drop leaves its row"],
      ['  if (!v || outNow(v.conv)) return null;\n', '  if (!v) return null;\n', "§28 (5) the read's reach check cut"],
      ['  if (v.conv && lastDrop.has(v.conv) && !(Number(v.writtenAt) > lastDrop.get(v.conv))) return null;   // r10553: NEVER SERVED AFTER its conversation\'s drop\n', '', "§28 (5) the read's drop check cut"]]);
    const sv = await servedScene(KSq, 'n'), svr = await servedScene(SERVED_RED, 'r');
    const goneScene = async (K, tag) => {
      const d = path.join(KDQ, `gone-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false);
      const a = itemQ(`gone-${tag}`, 'c7', 64); K.keep([a]); await K.load(); await flushQ();
      const ulk = fs.promises.unlink; fs.promises.unlink = () => Promise.reject(Object.assign(new Error('the storage refused'), { code: 'EIO' }));
      try { await K.dropArchived('c7'); } finally { fs.promises.unlink = ulk; }
      const left = fs.existsSync(path.join(d, a.name));
      K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false);   // a new life, the same folder
      await K.load();
      await settledQ();   // the sweep is off the loop: waited on its listing and its unlinks (r13178: the fact, never a clock)
      return { left, gone: !fs.existsSync(path.join(d, a.name)) };
    };
    const NOSWEEP = srcCopy('src/kept-seed.js', [['  if (!known) return;   // the index unread: its keep list unknown — every file stays\n', '  return;\n', '§28 (5) the sweep removes nothing']]);
    const gn = await goneScene(KSq, 'n'), gr = await goneScene(NOSWEEP, 'r');
    const PRS5 = read('src/routes/persistence.js'), TSS5 = read('src/transcript-service.js');
    const waitsOf = (door, rescue) => [/userStateHold\.after\s*=/.test(door), /whenDropped|dropWithin|keptLast/.test(door), /await\s+keptSeed\(\)/.test(rescue), /dropWithin|keptLate/.test(rescue)].filter(Boolean).length;
    const TIP_DOOR = "    userStateHold.after = (answer, o) => { const drops = keptLast(); after0((ok) => (ok ? KS.whenDropped(drops, answer, { exiting: keptExiting() }) : answer(false)), o); }; }\n";
    const TIP_RESCUE = "    try { keptLate = !(await keptSeed().dropWithin(r.sessionId)); } catch { keptLate = true; }\n";
    const w0 = waitsOf(PRS5, TSS5), wRed = waitsOf(PRS5 + TIP_DOOR, TSS5 + TIP_RESCUE);
    ok(offDrop === null && offPlain === 0 && !offActive && sv.before && sv.sync === 0 && sv.rowGone && sv.onDisk && !sv.archived && !sv.back && svr.onDisk && svr.archived && svr.back
      && gn.left && gn.gone && gr.left && !gr.gone && w0 === 0 && wRed === 4,
      `(5) IN A LIFE THAT KEPT NOTHING (no road named the folder): the archive's drop ${offDrop}, a drop ${offPlain} (active ${offActive}); in one that kept, the drop STARTED and waited for by nothing: its row at once (${sv.rowGone}), ${sv.sync} synchronous file call(s); NEVER SERVED AFTER — its unlink held for ever, the file on disk (${sv.onDisk}): served archived ${sv.archived}, back in reach ${sv.back} — RED (the record and the read's checks cut): served ${svr.archived}/${svr.back}; GONE IN THE END — an unlink refused left the file (${gn.left}), the next load swept it (${gn.gone}) — RED (no sweep): gone ${gr.gone}; THE LIST OF WAITS behind an answer or a start: ${w0} — RED (this tip's door and Rescue): ${wRed}`, { sv, svr, gn, gr });
    // ── (6) THE SMALL FOLLOW (主开发 r10619), each with its red:
    // (a) NEVER SERVED AFTER, ACROSS A RESTART TOO: the archive's drop with its unlink held for ever, the hub restarted (a new life, the
    // same folder) with the conversation back in reach before its first load — the index ON DISK no longer names the row: never served.
    // RED (the drop's index written only after its unlinks settle): the old row on disk, served
    const restartScene = async (K, tag) => {
      const d = path.join(KDQ, `restart-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); const arch = new Set(); K.reachBy((c) => arch.has(c));
      const a = itemQ(`restart-${tag}`, 'c9', 64); K.keep([a]); await K.load(); await flushQ();
      const ulk = fs.promises.unlink; fs.promises.unlink = () => new Promise(() => { });   // the storage never answers
      try {
        arch.add('c9'); K.dropArchived('c9'); await flushQ();
        let ix = null; try { ix = JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')); } catch { ix = null; }
        const o = { before: true, file: fs.existsSync(path.join(d, a.name)), rowOnDisk: !!(ix && ix[a.name]) };
        K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false);   // the hub restarts; the conversation back in reach
        await K.load(); o.served = !!K.lookup(a.name);
        return o;
      } finally { fs.promises.unlink = ulk; }
    };
    const RESTART_RED = srcCopy('src/kept-seed.js', [["  const ps = names.map((n) => remove(n, { later: true }));\n  writeIndex({ now: true });\n  return Promise.all(ps).then(() => names.length);\n",
      "  return Promise.all(names.map((n) => remove(n))).then(() => { writeIndex(); return names.length; });\n", '§28 (6a) the index written after the unlinks']]);
    const rs6 = await restartScene(KSq, 'n'), rs6r = await restartScene(RESTART_RED, 'r');
    // (b) GONE IN THE END COVERS THE TEMP OF A WRITE THAT DIED — r10683 THE MUST: DEAD IS JUDGED BY THE LIFE, NEVER BY A NUMBER (a
    // container's hub comes back with the same process number): the store writer's temps of a state go at the first load, whatever their
    // number — one under THIS process's own number too (a write of an earlier life with the same number) — even with an index that cannot
    // be read (no index names a temp). REDS: the sweep of temps cut (they stay for good); this tip's rule, dead by the number (the temp under
    // this process's number stays for good)
    const tempScene = async (K, tag) => {
      const d = path.join(KDQ, `temp-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false); fs.mkdirSync(d, { recursive: true });
      const nm = hexQ(`temp-${tag}`), dead = path.join(d, `${nm}.tmp-999991`), deadW = path.join(d, `${nm}.tmp-999992-w`), mine = path.join(d, `${nm}.tmp-${process.pid}`);   // mine: an earlier life's, under this number
      for (const f of [dead, deadW, mine]) fs.writeFileSync(f, 'a temp');
      fs.writeFileSync(path.join(d, 'index.json'), '{ not an index');   // unread: its keep list unknown
      await K.load();
      await settledQ();   // a red's sweep is off the load: waited on its listing and its unlinks (r13178: the fact, never a clock)
      return { dead: fs.existsSync(dead), deadW: fs.existsSync(deadW), mine: fs.existsSync(mine) };
    };
    const TEMP_RED = srcCopy('src/kept-seed.js', [['return sweepTemps().then(() => { swept = true; sweep(known); return index; });', 'swept = true; sweep(known); return index;', '§28 (6b) the sweep of temps cut']]);
    const NUMBER_RED = srcCopy('src/kept-seed.js', [['return !!t && !writing.has(t[1]); })', 'return !!t && Number(t[2]) !== process.pid && !writing.has(t[1]); })', '§28 (6b) dead judged by the number (this tip)']]);
    const tp6 = await tempScene(KSq, 'n'), tp6r = await tempScene(TEMP_RED, 'r'), tp6n = await tempScene(NUMBER_RED, 'p');
    // (b') NO WRITE OF THIS LIFE IS IN FLIGHT WHEN THE SWEEP LISTS THE FOLDER (the clock-free form, shown by the code's order): a life's
    // first act is a keep() — its load, then its write — over a dead temp of the SAME name under this process's number: when the state's
    // write is handed, the sweep has already taken that temp. RED (the load answering before its sweep settles): the write is handed with
    // the dead temp still there (a sweep after it could not tell the two apart)
    const orderScene = async (K, tag) => {
      const d = path.join(KDQ, `order-${tag}`); fs.mkdirSync(d, { recursive: true }); K._setDirForTest(d); K.reachBy(() => false);
      const a = itemQ(`order-${tag}`, 'c13', 64), dead = path.join(d, `${a.name}.tmp-${process.pid}`), seen = [];
      fs.writeFileSync(dead, 'a write of an earlier life, under this number');
      K._setWriterForTest({ dirty: (file, o) => { if (file === path.join(d, a.name)) seen.push(fs.existsSync(dead)); SWQ.dirty(file, o); }, forget: () => { }, byRef: SWQ.byRef });
      K.keep([a]); await flushQ(); await K.load(); await flushQ();
      await settledQ();   // r13178: the red's sweep answers after its load — waited on its listing and its unlinks, never a clock
      return { handed: seen.length, deadAtHand: seen[0], dead: fs.existsSync(dead), served: !!K.lookup(a.name) };
    };
    const ORDER_RED = srcCopy('src/kept-seed.js', [['return sweepTemps().then(() => { swept = true; sweep(known); return index; });', 'sweepTemps(); swept = true; sweep(known); return index;', '§28 (6b\') the load answering before its sweep settles']]);
    const od6 = await orderScene(KSq, 'n'), od6r = await orderScene(ORDER_RED, 'r');
    // (c) THE VERY CONTENT IT WAS BUILT FROM: a kept state records its file's BIRTH; the transcript rewritten in a life the switch was off —
    // a NEW file (its own birth), the same bytes (the head the same, no shorter) — that took the old numbers again. THE PLANT, said: the
    // old state carried under the new file's numbers (the numbers a file system may give again cannot be made to come back here). Its
    // resume is refused (not this file); RED (the birth check cut): the old state seeds the new file
    const bornScene = async (M, tag) => {
      resetQ(M); KSq._setDirForTest(path.join(KDQ, `born-${tag}`)); KSq._setWriterForTest(SWQ); KSq.reachBy(() => false);
      const f1 = fileQ(`born1-${tag}`, A.L), st1 = fs.statSync(f1);
      const r = askQ(M, f1, { kind: 'pass' }), item = r && r.__kept && r.__kept[0]; if (!item) return { made: false };
      await new Promise((res) => setTimeout(res, 15));   // the rewrite comes later: its own birth
      const f2 = fileQ(`born2-${tag}`, A.L), st2 = fs.statSync(f2), s0 = stateOf(item);
      if (!(st1.birthtimeMs > 0) || !(st2.birthtimeMs > 0) || st1.birthtimeMs === st2.birthtimeMs) return { made: true, formed: false, b1: st1.birthtimeMs, b2: st2.birthtimeMs };
      const name2 = PASS.keptName(st2.dev, st2.ino, PREFIX, SID);
      fs.mkdirSync(KSq.dir(), { recursive: true }); fs.writeFileSync(path.join(KSq.dir(), name2), v8q.serialize({ ...s0, file: { ...s0.file, dev: st2.dev, ino: st2.ino } }));
      resetQ(M);
      const x = askQ(M, f2, { kind: 'seed', byte: E[lineOf(item)].start, ino: st2.ino, kept: { name: name2 } });
      return { made: true, formed: true, recorded: s0.file.born === st1.birthtimeMs && item.born === st1.birthtimeMs, bad: x && x.keptBad, seeded: !!(x && x.seed) };
    };
    const BORN_RED = srcCopy('src/adapters/codex.js', [["    if (Number(f.born) > 0 && f.born !== st.birthtimeMs) return { keptBad: 'not-this-file' };\n", '', '§28 (6c) the birth check cut']]);
    const bn6 = await bornScene(CXq, 'n'), bn6r = await bornScene(BORN_RED, 'r');
    if (bn6.made && bn6.formed === false) { skipped.push('§28 (6c) NOT FORMED (no birth on this file system)'); console.log(`  ⊘ SKIP §28 (6c) the birth check: NOT FORMED — this file system gives no birth (${bn6.b1} / ${bn6.b2}); the life rule stands for it, judged below`); }   // r10683 R3
    // (c') where the file system gives NO birth: a row does not outlive the life that wrote it (it could not watch a life the switch was
    // off) — swept at the next life's first load and never served; a row with a birth stays (the worker checks it at every resume).
    // RED (the life rule cut): the unwatched row is served in the next life
    const lifeScene = async (K, tag) => {
      const d = path.join(KDQ, `life-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false); K._setLifeForTest(`L1-${tag}`);
      const a = itemQ(`life-${tag}-a`, 'c11', 64), b = { ...itemQ(`life-${tag}-b`, 'c11', 64), born: 1765200000123.5 };
      K.keep([a, b]); await K.load(); await flushQ();
      const before = [!!K.lookup(a.name), !!K.lookup(b.name)];
      K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false); K._setLifeForTest(`L2-${tag}`);   // a new life, the same folder
      await K.load();
      await settledQ();   // r13178: the sweep's unlink is off the load — waited on it, never a clock
      const o = { before, a: !!K.lookup(a.name), b: !!K.lookup(b.name), aFile: fs.existsSync(path.join(d, a.name)), bFile: fs.existsSync(path.join(d, b.name)) };
      K._setLifeForTest(null);
      return o;
    };
    const LIFE_RED = srcCopy('src/kept-seed.js', [['now - v.usedAt > AGE_MS || unwatched(v)) { remove(name); n++; }', 'now - v.usedAt > AGE_MS) { remove(name); n++; }', '§28 (6c) the life rule cut (the sweep)'],
      ['  if (unwatched(v)) return null;   // r10619 (3): no birth to check, written in another life (the sweep takes it at the load)\n', '', '§28 (6c) the life rule cut (the read)']]);
    const lf6 = await lifeScene(KSq, 'n'), lf6r = await lifeScene(LIFE_RED, 'r');
    // (d) A STATE OF A NAME WHOSE OLD FILE's REMOVAL IS IN FLIGHT IS NOT WRITTEN (the next making writes it): the drop's unlink held,
    // a new state of the same name (a pass begun after the drop) handed, then the unlink let go — nothing names a file that is not
    // there. RED (the guard cut): the new state lands, the late unlink takes its file, and its row names nothing
    const raceScene = async (K, tag) => {
      const d = path.join(KDQ, `race-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); K.reachBy(() => false);
      const a = itemQ(`race-${tag}`, 'c10', 64); K.keep([a]); await K.load(); await flushQ();
      const ulk = fs.promises.unlink, held = []; fs.promises.unlink = (f) => new Promise((res) => { held.push(() => ulk(f).then(res, res)); });
      try {
        K.dropArchived('c10'); await flushQ();
        await new Promise((r) => setTimeout(r, 5));
        K.keep([{ ...itemQ(`race-${tag}`, 'c10', 64), since: Date.now() }]); await flushQ();   // a new state of the name, its pass begun after the drop
        const written = !!(K._stateForTest().index || {})[a.name];
        await Promise.all(held.splice(0).map((go) => go())); await flushQ();   // the held unlinks LANDED before the reading (a load red, 12-10:
        // at load 53 the red copy's unlink had not landed within the six turns and 20 ms — its file still there, the red not formed)
        const row = !!(K._stateForTest().index || {})[a.name], file = fs.existsSync(path.join(d, a.name));
        return { written, row, file, coherent: row === file };
      } finally { fs.promises.unlink = ulk; }
    };
    const RACE_RED = srcCopy('src/kept-seed.js', [['      if (removing.has(it.name)) continue;   // r10619 (4): its old file\'s removal is queued or in flight — the next making writes it\n', '', '§28 (6d) the guard cut']]);
    const rc6 = await raceScene(KSq, 'n'), rc6r = await raceScene(RACE_RED, 'r');
    KSq._setLifeForTest(null);
    // (e) r10683 R2: A DROP's FILES GO ONCE ITS OWN WRITE OF THE INDEX HAS LANDED. The writer keeps one slot a file (a later hand replaces
    // the producer and the landing's callback; a write in flight lands with the newest callback) — a stand-in of that slot: an index
    // write begun and in flight (the record of use), the archive's drop (its rows out, its own write handed behind it), the OLDER write
    // lands — it still names the row: the file stays; the drop's own write lands: the file goes. RED (any landing lets them go, this
    // tip): the file gone while the index on disk names its row
    const slotWriter = () => {
      const slots = new Map(), W = { forget: () => { }, byRef: SWQ.byRef,
        dirty: (file, o) => { let s0 = slots.get(file); if (!s0) slots.set(file, (s0 = { flying: null, dirty: false })); if (o.produce) s0.produce = o.produce; if (o.onWritten) s0.onWritten = o.onWritten; s0.dirty = true; },
        start: (file) => { const s0 = slots.get(file); if (!s0 || s0.flying !== null || !s0.dirty) return false; s0.dirty = false; s0.flying = s0.produce(); return true; },
        land: (file) => { const s0 = slots.get(file); if (!s0 || s0.flying === null) return false; writeOf(file, s0.flying); s0.flying = null; if (s0.onWritten) s0.onWritten(true, null); return true; } };
      return W;
    };
    const landScene = async (K, tag) => {
      const d = path.join(KDQ, `land-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ); const arch = new Set(); K.reachBy((c) => arch.has(c));
      const a = itemQ(`land-${tag}`, 'c12', 64); K.keep([a]); await K.load(); await flushQ();
      const SW = slotWriter(), IX = path.join(d, 'index.json'), rowOf = () => { try { return !!JSON.parse(fs.readFileSync(IX, 'utf8'))[a.name]; } catch { return null; } };
      // THE UNLINKS A LANDING LETS GO, AWAITED before the folder is read (a load red, 12-10, the UTC zone at load 52.6: read after six
      // turns and 20 ms, the drop's real unlink had not landed — «file true» after its own write): placement, never a longer clock
      const ulk = fs.promises.unlink, flying = [];
      fs.promises.unlink = (f) => { const q = ulk(f); flying.push(q.then(() => { }, () => { })); return q; };
      const settled = async () => { await flushQ(); await Promise.all(flying.splice(0)); };
      try {
        K._setWriterForTest(SW);
        K.use(a.name); const begun = SW.start(IX);   // an index write begun, in flight
        arch.add('c12'); K.dropArchived('c12'); await flushQ();   // the drop: its rows out, its own write handed behind the one in flight
        SW.land(IX); await settled();   // the OLDER write lands
        const o = { begun, olderRow: rowOf(), olderFile: fs.existsSync(path.join(d, a.name)) };
        o.ownBegun = SW.start(IX); SW.land(IX); await settled();   // the drop's own write
        o.ownRow = rowOf(); o.ownFile = fs.existsSync(path.join(d, a.name));
        return o;
      } finally { fs.promises.unlink = ulk; }
    };
    const LAND_RED = srcCopy('src/kept-seed.js', [['drainAfterIndex(wrote); } }); }', 'drainAfterIndex(Infinity); } }); }', '§28 (6e) any landing lets the files go (this tip)']]);
    const ld6 = await landScene(KSq, 'n'), ld6r = await landScene(LAND_RED, 'r');
    // (f) r10683 R1: A SAVE BY THE HUB's OWN EDITOR of a file the index names drops its rows — the conversation its name carries
    // (`<id>.jsonl`), before the write, whatever the save's road: out of the index at once (on disk first, the file after), and a state
    // made from a pass begun before the save is never written; in a life that kept and looked up no state nothing runs. RED (the
    // editor's drop cut): the old state served after the save
    const savedScene = async (K, tag) => {
      const d = path.join(KDQ, `saved-${tag}`); K._setDirForTest(d); K._setWriterForTest(SWQ_LATER); K.reachBy(() => false);
      const conv = 'e5e5aaaa-0000-4000-8000-0000000000c6', saved = path.join(KDQ, `projects-${tag}`, `${conv}.jsonl`);   // the transcript, named by its conversation
      const off = { ret: K.savedOver(saved), active: K.isActive(), folder: fs.existsSync(d) };   // no state kept or looked up in this life: nothing
      const a = itemQ(`saved-${tag}`, conv, 64); K.keep([a]); await K.load(); await flushQ();
      const o = { off, before: !!K.lookup(a.name) };
      const since = Date.now() - 1;   // a pass begun before the save
      const p = K.savedOver(saved); o.started = p !== null; o.served = !!K.lookup(a.name); await flushQ(); if (p) await p;
      K.keep([{ ...itemQ(`saved-${tag}`, conv, 64), since }]); await flushQ();   // that pass's state arrives after the save
      let ix = null; try { ix = JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')); } catch { ix = null; }
      o.rowOnDisk = !!(ix && ix[a.name]); o.file = fs.existsSync(path.join(d, a.name)); o.servedAfter = !!K.lookup(a.name); o.other = K.savedOver(path.join(KDQ, 'notes.txt'));
      return o;
    };
    const SAVED_RED = srcCopy('src/kept-seed.js', [['function savedOver(file) {\n  if (!active', 'function savedOver(file) {\n  return null; if (!active', '§28 (6f) the editor\'s drop cut']]);
    const sd6 = await savedScene(KSq, 'n'), sd6r = await savedScene(SAVED_RED, 'r');
    FSPQ.readdir = readdirQ; FSPQ.unlink = unlinkQ;   // r13178: the counted listing and unlink end with the scenes that wait on them
    const FR6 = read('src/routes/files.js');
    const door6 = FR6.includes("    const p = remotePath(req.body.path), machine = String(R.host);   // the machine by its id: no hosts lookup on this road (the page words it without the name)\n    keptSaved(p);\n")
      && FR6.includes("    const p = safePath(req.body.path);\n    keptSaved(p);\n    await FW.orderedWrite(`\\n${p}`, () => sfs(req).call('writeFile', { path: p, content }));\n")
      && FR6.includes("const keptSaved = (p) => { try { require('../kept-seed').savedOver(String(p)); } catch { /* a cache: never a save's refusal */ } };");
    // (g) r10683 SMALL: where the birth moves with every write, the journal says it ONCE by name — the same name born again twice
    KSq._setDirForTest(path.join(KDQ, 'born-moves')); KSq._setWriterForTest(SWQ); KSq.reachBy(() => false);
    const bmName = hexQ('born-moves'); await KSq.dropName(bmName, 'not-this-file'); const bm1 = KSq._stateForTest().said.includes('born-moves');
    await KSq.dropName(bmName, 'not-this-file'); const bm2 = KSq._stateForTest().said.includes('born-moves');
    ok(!tp6n.dead && !tp6n.deadW && tp6n.mine && od6.handed === 1 && od6.deadAtHand === false && !od6.dead && od6.served && od6r.handed === 1 && od6r.deadAtHand === true,
      `(6) THE MUST (r10683): DEAD IS JUDGED BY THE LIFE — a temp under THIS process's own number (an earlier life's) goes at the first load (${!tp6.mine}); RED (dead by the number, this tip): it stays (${tp6n.mine}). No write of this life is in flight when the sweep lists the folder: the life's first state handed after the sweep took a dead temp of its own name (there at the hand: ${od6.deadAtHand}; served ${od6.served}); RED (the load answering before its sweep settles): there at the hand (${od6r.deadAtHand})`, { tp6, tp6n, od6, od6r });
    ok(ld6.begun && ld6.olderRow === true && ld6.olderFile && ld6.ownBegun && ld6.ownRow === false && !ld6.ownFile && ld6r.olderRow === true && !ld6r.olderFile,
      `(6e) R2: A DROP's FILES GO ONCE ITS OWN INDEX WRITE HAS LANDED — an older write in flight lands still naming the row: the file stays (${ld6.olderFile}); the drop's own write lands: row ${ld6.ownRow}, file ${ld6.ownFile}; RED (any landing, this tip): the file gone while the index on disk names its row (${!ld6r.olderFile}, ${ld6r.olderRow})`, { ld6, ld6r });
    ok(sd6.off.ret === null && sd6.off.active === false && !sd6.off.folder && sd6.before && sd6.started && !sd6.served && !sd6.servedAfter && !sd6.rowOnDisk && !sd6.file && sd6.other === null
      && sd6r.before && sd6r.servedAfter && door6,
      `(6f) R1: A SAVE BY THE HUB's OWN EDITOR (src/routes/files.js /api/file/write, both roads, before the write) of a transcript the index names: its conversation's state is never served after (at once ${!sd6.served}; after ${!sd6.servedAfter}), its row off the disk and its file gone (${!sd6.rowOnDisk}, ${!sd6.file}); a state of a pass begun before the save is never written; a name with no conversation id drops nothing; THE SWITCH OFF: nothing runs (${sd6.off.ret}, active ${sd6.off.active}); RED (the editor's drop cut): served after the save (${sd6r.servedAfter})`, { sd6, sd6r, door6 });
    ok(!bm1 && bm2, `(6g) where the birth moves with every write, the journal says it once by name at the second refusal of one name (${bm1} → ${bm2})`);
    ok(rs6.file && !rs6.rowOnDisk && !rs6.served && rs6r.file && rs6r.rowOnDisk && rs6r.served
      && !tp6.dead && !tp6.deadW && !tp6.mine && tp6r.dead && tp6r.deadW && tp6r.mine
      && bn6.made && (bn6.formed === false || (bn6.recorded && bn6.bad === 'not-this-file' && !bn6.seeded && bn6r.formed && bn6r.seeded))
      && J(lf6.before) === J([true, true]) && !lf6.a && !lf6.aFile && lf6.b && lf6.bFile && lf6r.a
      && !rc6.written && !rc6.row && !rc6.file && rc6.coherent && rc6r.written && !rc6r.coherent,
      `(6) THE SMALL FOLLOW (r10619): (a) ACROSS A RESTART — the archive's unlink held for ever, the file on disk (${rs6.file}): the index on disk names its row ${rs6.rowOnDisk}, served in the next life ${rs6.served}; RED (the index written after the unlinks): ${rs6r.rowOnDisk}, served ${rs6r.served}. (b) A DEAD WRITE's TEMPS go at the first load, the index unread, whatever their number — this process's own too (${!tp6.dead && !tp6.deadW && !tp6.mine}); RED (the sweep cut): they stay (${tp6r.dead && tp6r.deadW && tp6r.mine}). (c) THE VERY CONTENT: the state records its file's birth (${bn6.recorded}); the old state under a rewritten file's numbers ${bn6.formed === false ? 'NOT FORMED here (this file system gives no birth: the life rule below stands for it)' : `refused (${bn6.bad}), seeded ${bn6.seeded}; RED (the birth check cut): seeded ${bn6r.seeded}`}; with no birth, a row written in another life is swept and never served (${!lf6.a && !lf6.aFile}), one with a birth stays (${lf6.b}); RED: served (${lf6r.a}). (d) A NEW STATE WHILE ITS NAME's OLD FILE IS BEING REMOVED is not written (${!rc6.written}): row ${rc6.row}, file ${rc6.file}; RED: written ${rc6r.written}, then its file taken under its row (row ${rc6r.row}, file ${rc6r.file})`,
      { rs6, rs6r, tp6, tp6r, bn6, bn6r, lf6, lf6r, rc6, rc6r });
    // the drop marks: one a conversation, the oldest let go past LAST_DROP_MAX (r10389 (5))
    KSq._setDirForTest(path.join(KDQ, 'marks')); KSq._setWriterForTest(SWQ); KSq.reachBy(() => false); KSq.dir(); await KSq.load();
    for (let i = 0; i < KSq.LAST_DROP_MAX + 5; i++) KSq.dropArchived(`m${i}`);
    const marks = KSq._stateForTest().lastDrop;
    ok(marks.size === KSq.LAST_DROP_MAX && !marks.has('m0') && marks.has(`m${KSq.LAST_DROP_MAX + 4}`), `THE DROP MARKS ARE BOUNDED: ${KSq.LAST_DROP_MAX + 5} conversations dropped, ${marks.size} marks kept (the oldest let go: ${!marks.has('m0')})`);

    // ── THE SHOULDS (r10299)
    // the ten-minute bound is a FILE's: a NEW pass of the file inside it writes nothing; RED: the bound a pass's (the tip)
    const bound = (M) => { resetQ(M); const f = fileQ(`bound-${M === CXq ? 'n' : 'r'}`, A.L), nm = nameQ(f), seen = []; const c = (x) => { for (const i of (x && x.__kept) || []) if (i.name === nm) seen.push(i.why); };
      c(askQ(M, f, { kind: 'pass' })); M._passesForTest().clear(); c(askQ(M, f, { kind: 'pass' })); return seen; };
    const PERPASS = srcCopy('src/adapters/codex.js', [["  if (last && (now - last.at < KEEP_GAP_MS || !((e.byte || 0) > last.byte))) return false;   // the file's last state: inside the gap, or nothing new\n", '', '§28 the bound a pass\'s (the tip)']]);
    const bn = bound(CXq), br = bound(PERPASS);
    ok(J(bn) === J(['first']) && br.length === 2, `THE BOUND IS A FILE's: two passes of one file inside ten minutes write ${bn.length} (${bn.join(', ')}) — RED (a pass's bound, the tip): ${br.length}`);

    // the first load: the index read before the first lookup (lookupAsync); rows out of reach or unused past AGE_MS and files the index
    // does not name (a kill between a state's landing and its index) go, off the loop
    // r10619 (3): the live row carries its file's BIRTH (a row with none written in another life does not outlive it: §28 (6c))
    const KDS = path.join(KDQ, 'sweep'); fs.mkdirSync(KDS, { recursive: true });
    const [nOrphan, nOld, nArch, nLive] = ['orphan', 'old', 'arch', 'live'].map((t) => hexQ(`k28-sweep-${t}`)), now5 = Date.now();
    for (const n of [nOrphan, nOld, nArch, nLive]) fs.writeFileSync(path.join(KDS, n), 'x');
    fs.writeFileSync(path.join(KDS, 'index.json'), JSON.stringify({ [nOld]: { conv: 'o', bytes: 1, byte: 0, size: 1, hash: 'h', usedAt: now5 - KSq.AGE_MS - 1000 }, [nArch]: { conv: 'arch', bytes: 1, byte: 0, size: 1, hash: 'h', usedAt: now5 }, [nLive]: { conv: 'live', bytes: 1, byte: 0, size: 1, hash: 'h', usedAt: now5, born: now5 - 5000 } }));
    KSq._setDirForTest(KDS); KSq._setWriterForTest(SWQ); KSq.reachBy((c) => c === 'arch');
    const firstLook = await KSq.lookupAsync(nLive);
    for (let i = 0; i < 200 && [nOrphan, nOld, nArch].some((n) => fs.existsSync(path.join(KDS, n))); i++) await new Promise((r) => setTimeout(r, 20));   // the sweep's unlinks are off the loop: waited on the files themselves
    const leftS = [nOrphan, nOld, nArch, nLive].map((n) => fs.existsSync(path.join(KDS, n)));
    ok(!!firstLook && J(leftS) === J([false, false, false, true]), `THE FIRST LOAD: the first lookup after a start reads the index first (found: ${!!firstLook}); swept off the loop — a file the index does not name, a row unused past ${Math.round(KSq.AGE_MS / 86400000)} days, a row out of reach: left ${J(leftS)} (orphan, old, archived, live)`);

    // a row is recorded at the LANDING (never a row naming a file not there yet)
    const later = []; KSq._setDirForTest(path.join(KDQ, 'landing'));
    KSq._setWriterForTest({ dirty: (file, o) => { later.push(() => { const b = o.produce(); if (b !== null && b !== undefined) writeOf(file, b); if (o.onWritten) o.onWritten(true, null); }); }, forget: () => { }, byRef: (l) => ({ list: l }) });
    KSq.reachBy(() => false);
    const itL = itemQ('landing', 'cl', 64); KSq.keep([itL]); await KSq.load(); await flushQ();
    const beforeL = KSq.lookup(itL.name); for (const g of later.splice(0)) g(); const afterL = KSq.lookup(itL.name);
    ok(beforeL === null && !!afterL, `A ROW AT THE LANDING: before its write landed the index names nothing (${beforeL}); after: ${!!afterL}`);

    // the worker: a tail past the reach refused; a state past the bound refused by its size, unread; a held state let go when a pass of its
    // key is made, its checkpoint WANTED (the pass's digest there is the state's)
    KSq._setDirForTest(KDQ); KSq._setWriterForTest(SWQ); KSq.reachBy(() => false); resetQ(CXq);
    const fR = fileQ('reach', A.L), iR = askQ(CXq, fR, { kind: 'pass' }).__kept[0], stR = stateOf(iR), lineR = lineOf(iR), inoR = fs.statSync(fR).ino;
    fs.mkdirSync(KSq.dir(), { recursive: true }); fs.writeFileSync(path.join(KSq.dir(), iR.name), Buffer.from(iR.ab));
    resetQ(CXq); const beyond = askQ(CXq, fR, { kind: 'seed', byte: E[lineR].start, ino: inoR, kept: { name: iR.name }, reachBytes: 1 });
    resetQ(CXq); CXq._passesForTest(64); const big = askQ(CXq, fR, { kind: 'seed', byte: E[lineR].start, ino: inoR, kept: { name: iR.name } }); CXq._passesForTest(null);
    resetQ(CXq); const sH = askQ(CXq, fR, { kind: 'seed', byte: E[lineR].start, ino: inoR, kept: { name: iR.name } }), heldB = CXq._keptForTest().KEPT_HELD.size;
    askQ(CXq, fR, { kind: 'pass' }); const heldA = CXq._keptForTest().KEPT_HELD.size, pe = [...CXq._passesForTest().values()][0];
    ok(!!beyond && beyond.keptBeyond === true && !beyond.seed && !!big && big.keptBad === 'too-large' && !!(sH && sH.seed) && heldB === 1 && heldA === 0 && !!pe && pe.pass.digestAt(stR.cp.start) === stR.cp.hashAt,
      `THE WORKER: a tail past the reach «${beyond && (beyond.keptBeyond ? 'refused' : J(beyond))}»; a state past the bound «${big && big.keptBad}» (its size read first); a held state let go when a pass of its key is made (${heldB} → ${heldA}), its checkpoint wanted: the pass's digest there is the state's (${!!pe && pe.pass.digestAt(stR.cp.start) === stR.cp.hashAt})`);

    // the attach: a kept state whose checkpoint lies past the stamp's byte is not asked for — the stamp is judged as a plain seed
    KSq.keep([{ ...iR, ab: iR.ab.slice(0) }]); await KSq.load(); await flushQ();
    const seedAsks = async (byte) => { const asks = []; CXq.transcriptConvertAsync = (fp, b, q) => { asks.push(q); return Promise.resolve(q && q.kind === 'status' ? { held: false, at: 0, byte: 0 } : { seed: null }); };
      try { TSq._walksForTest.reset(); await TSq.attachSeed({ conv: SID, fp: fR, prefix: PREFIX, seen: true, stamp: { byte, ino: inoR }, boundMs: 60000 }); } finally { CXq.transcriptConvertAsync = realQ; TSq._walksForTest.reset(); }
      const s = asks.find((q) => q && q.kind === 'seed'); return s ? (s.kept ? 'kept' : 'plain') : 'none'; };
    const below = await seedAsks(E[1].start), atOrPast = await seedAsks(E[lineR].start);
    ok(below === 'plain' && atOrPast === 'kept', `THE ATTACH: a stamp below the kept checkpoint asks a plain seed («${below}»), at or past it the kept one («${atOrPast}»)`);

    // the red controls the round found missing: (c) a state of another shape — RED: no shape check (thrown or restored); (e) the ceiling's
    // order — RED: by the files' access times; (f) a failed write said once — RED: no stop after it
    const wrongShape = v8q.serialize({ ...sM, cp: { ...sM.cp, blob: 'x' } }), NOSHAPE = srcCopy('src/history-pass.js', [["  if (!shaped) return { bad: 'shape' };\n", '', '§28 no shape check']]);
    let shapeRed; try { shapeRed = NOSHAPE.keptParse(wrongShape).state ? 'restored' : 'refused'; } catch { shapeRed = 'threw'; }
    const ceilScene = async (K, tag) => {
      K._setDirForTest(path.join(KDQ, `ceil-${tag}`)); K._setWriterForTest(SWQ); K._setCeilingForTest(3000); K.reachBy(() => false);
      const m = [1, 2, 3, 4].map((i) => itemQ(`ceil-${tag}-${i}`, `e${i}`));
      K.keep([m[0], m[1]]); await K.load(); await flushQ();
      const IX = K._stateForTest().index; IX[m[0].name].usedAt = Date.now() - 2000; IX[m[1].name].usedAt = Date.now() - 3000;
      fs.utimesSync(path.join(K.dir(), m[0].name), new Date(1000), new Date(1000)); fs.utimesSync(path.join(K.dir(), m[1].name), new Date(9e12), new Date(9e12));
      K.keep([m[2], m[3]]); await flushQ(); K._setCeilingForTest(null);
      return m.map((x) => fs.existsSync(path.join(K.dir(), x.name)));
    };
    const ATIME = srcCopy('src/kept-seed.js', [['  const order = Object.entries(index).sort((a, b) => a[1].usedAt - b[1].usedAt);\n', '  const order = Object.entries(index).sort((a, b) => fs.statSync(fileOf(a[0])).atimeMs - fs.statSync(fileOf(b[0])).atimeMs);\n', '§28 the ceiling by access times']]);
    const ce = await ceilScene(KSq, 'n'), cr = await ceilScene(ATIME, 'r');
    const failScene = async (K, tag) => {
      let tries = 0; K._setDirForTest(path.join(KDQ, `fail-${tag}`)); K.reachBy(() => false);
      K._setWriterForTest({ dirty: (file, o) => { tries++; if (o.onWritten) o.onWritten(false, Object.assign(new Error('no room'), { code: 'ENOSPC' })); }, forget: () => { }, byRef: (l) => ({ list: l }) });
      const cw = console.warn; console.warn = () => { };
      try { for (const i of [1, 2, 3]) { K.keep([itemQ(`fail-${tag}-${i}`, `f${i}`)]); await K.load(); await flushQ(); } } finally { console.warn = cw; }
      return tries;
    };
    const NOSTOP = srcCopy('src/kept-seed.js', [["  if (broken) { sayOnce('broken', 'a kept state was made after a failed write: not written'); return; }\n", '', '§28 no stop after a failed write']]);
    const fn = await failScene(KSq, 'n'), fr = await failScene(NOSTOP, 'r');
    ok(PASS.keptParse(wrongShape).bad === 'shape' && shapeRed !== 'refused' && J(ce) === J([true, false, true, true]) && J(cr) !== J(ce) && fn === 1 && fr > fn,
      `THE RED CONTROLS: (c) a state of another shape «${PASS.keptParse(wrongShape).bad}» — RED (no shape check): ${shapeRed}; (e) the ceiling by the hub's record ${J(ce)} — RED (by access times): ${J(cr)}; (f) writes tried after a failure: ${fn} — RED (no stop): ${fr}`);
  } finally { CXq.transcriptConvertAsync = realQ; resetQ(CXq); CXq._passesForTest(null, null); KSq._setWriterForTest(null); KSq._setCeilingForTest(null); KSq.reachBy(null); KSq._setDirForTest(KDQ); }
}

console.log('§29 E8 (b0) (主开发 r12233): THE TWO CLASSES A SMALLER FIRST LOAD NEEDS — E «a compaction» (its boundary and its summary record) and F «a person\'s message the agent took while it worked» (its queued record below the records written while it waited): the whole forms each; E1\'s slab is RED on each (the red control); the range op equals the whole on each witness and on every range at three bounds');
{
  // E: turns, then the CLI's compaction as it writes it — the boundary (a system record, parentUuid null, its logical parent the last
  // record) and the summary (a user record the CLI marks isCompactSummary, its words the summary) — then more turns
  function convE() {
    const c = maker();
    for (let i = 0; i < 5; i++) { c.person(`an ask before the compaction ${i}`, i === 0 ? 'p1' : undefined); c.said(`msg_e4e00000${i}0`, text(`an answer before it ${i} ${'·'.repeat(30)}`)); c.said(`msg_e4e00000${i}0`, call(`toolu_e4e00000${i}0`, `echo ${i}`)); c.result(`toolu_e4e00000${i}0`, `${i}`); }
    const last = c.recs[c.recs.length - 1].uuid;
    c.raw({ parentUuid: null, logicalParentUuid: last, isSidechain: false, type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', isMeta: false, timestamp: iso(900), uuid: U(900), level: 'info', compactMetadata: { trigger: 'manual', preTokens: 120345 }, sessionId: SID }, 'boundary');
    c.raw({ parentUuid: U(900), isSidechain: false, type: 'user', message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.' }, isVisibleInTranscriptOnly: true, isCompactSummary: true, uuid: U(901), timestamp: iso(901), sessionId: SID }, 'summary');
    for (let i = 0; i < 5; i++) { c.person(`an ask after the compaction ${i}`, i === 0 ? 'p2' : undefined); c.said(`msg_e4e00001${i}0`, text(`an answer after it ${i} ${'·'.repeat(30)}`)); }
    c.said('msg_e4e0000099', text('Done.'), 'end');
    return c;
  }
  // F: a long turn; the person's message sent while it ran waits (no record of it yet); the CLI takes it INTO the running turn and writes
  // it then — its queued record BELOW the records the turn wrote while it waited (more than 12 cards: past the converter's look) —, the
  // turn answers it and ends; the next turn
  function convF() {
    const c = maker();
    c.person('start the long job', 'p1');
    c.said('msg_e4f1000001', text('Starting.'), 'r1'); c.said('msg_e4f1000001', call('toolu_e4f1000001', 'make all'));
    c.result('toolu_e4f1000001', 'step 0 done');
    for (let i = 1; i <= 8; i++) { c.said(`msg_e4f10000${String(i).padStart(2, '0')}`, text(`step ${i} of the job`)); c.said(`msg_e4f10000${String(i).padStart(2, '0')}`, call(`toolu_e4f10000${String(i).padStart(2, '0')}`, `make part${i}`)); c.result(`toolu_e4f10000${String(i).padStart(2, '0')}`, `part ${i} done`); }
    c.queued([text('also check the logs when you are done')], null, 'taken');   // the person's message, written where the CLI took it
    c.said('msg_e4f1000020', text('Checking the logs too.'), 'answer');
    c.said('msg_e4f1000021', text('All done, the logs are clean.'));
    c.person('thank you, next', 'p2'); c.said('msg_e4f1000030', text('Next.'), 'end');
    return c;
  }
  const E = written('e-compaction', convE()), F = written('f-queued-taken', convF());
  for (const S of [E, F]) S.W = wholeOf(S.L);
  const sum = bornAt(E.W, E.mark.summary), bnd = bornAt(E.W, E.mark.boundary);
  ok(sum.length === 1 && sum[0].role === 'user' && bnd.length === 0 && E.W.cards.some((m) => m.role === 'user' && /an ask after the compaction 0/.test(J(m.content))),
    `E: the whole draws the compaction's summary as one card (${sum.map((m) => m.role).join()}) and the boundary as none (${bnd.length}), the turns after it drawn`, { sum: sum.map(view), bnd: bnd.map(view) });
  const tk = bornAt(F.W, F.mark.taken), before = F.W.cards.filter((m) => { const k = F.W.born.get(m.id); return Number.isInteger(k) && k > F.mark.p1 && k < F.mark.taken; });
  ok(tk.length === 1 && tk[0].role === 'user' && /also check the logs/.test(J(tk[0].content)) && before.length > 12 && F.W.cards.indexOf(tk[0]) > F.W.cards.indexOf(before[before.length - 1]),
    `F: the whole draws the person's taken message once (${tk.length}), BELOW the ${before.length} cards the turn wrote while it waited (past the converter's 12-card look)`, tk.map(view));
  const W8 = [
    { cls: 'a compaction (a range from its boundary)', S: E, from: E.mark.boundary, to: E.L.length },
    { cls: 'a compaction (a range across it)', S: E, from: E.mark.boundary - 4, to: E.mark.summary + 4 },
    { cls: 'a message taken while the turn ran (a range from it)', S: F, from: F.mark.taken, to: F.L.length },
    { cls: 'a message taken while the turn ran (a range across its wait)', S: F, from: F.mark.r1, to: F.mark.answer + 1 },
  ];
  for (const R of READERS) {
    for (const w of W8) {
      const got = R.read(w.S.L, w.from, w.to), diffs = compare(wholeIn(w.S.W, got.from, got.to), got.messages);
      if (R.equal) ok(diffs.length === 0, `${R.name} — ${w.cls} (${w.S.name} lines ${got.from}–${got.to}): every card equals the whole's`, diffs.slice(0, 6));
    }
    if (!R.equal) {   // THE RED CONTROL: E1's slab differs from the whole on at least one witness of each class (its kinds said)
      const per = (S) => W8.filter((w) => w.S === S).map((w) => { const got = R.read(w.S.L, w.from, w.to); return compare(wholeIn(w.S.W, got.from, got.to), got.messages); });
      const eD = per(E), fD = per(F);
      ok(eD.some((d) => d.length > 0) && fD.some((d) => d.length > 0), `${R.name} is RED on each class (E: ${J(eD.map(kindsOf))}; F: ${J(fD.map(kindsOf))})`, { e: eD.map((d) => d.slice(0, 3)), f: fD.map((d) => d.slice(0, 3)) });
    }
    const tally = [];
    for (const St of [E, F]) {
      const starts = runStarts(St.L), size = fs.statSync(St.fp).size;
      for (const div of [9, 5, 3]) {
        const all = [];
        for (const [a, b] of rangesAt(St.L, starts, Math.ceil(size / div))) { const got = R.read(St.L, a, b); all.push(...compare(wholeIn(St.W, got.from, got.to), got.messages)); }
        tally.push({ at: `${St.name} /${div}`, diffs: all.length, kinds: kindsOf(all), first: all[0] || null });
      }
    }
    if (R.equal) ok(tally.every((t) => t.diffs === 0), `${R.name}: every range of E and F at every bound equals the whole`, tally.filter((t) => t.diffs));
  }
}

const skipTail = skipped.length ? `, ${skipped.length} skipped: ${skipped.join('; ')}` : '';   // R3: the closing line names every leg not formed
console.log(fail ? `✗ ${fail} failed, ${pass} passed${skipTail}` : `ALL PASS (${pass}${skipTail})`);
process.exit(fail ? 1 : 0);
