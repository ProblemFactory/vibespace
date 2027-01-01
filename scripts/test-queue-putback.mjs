#!/usr/bin/env node
// STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer — the owner, 2026-10-24: «可以丢弃但是把内容回填到输入框»,
// amending the 2026-09-07 law «Stop clears the queue, every harness»). Stop still drops the queue — nothing queued runs —
// and what the person queued comes back into the composer, once, on every open client. Fast, in-process, DETERMINISTIC:
//   §1 the PURE rules (src/queue-putback.js): the three envelopes + junk, the caps, the merge, the landing rule, the toast
//      facts, the server belt; the wrappers' inline twins of droppedRecordFor pinned BYTE-IDENTICAL and driven on one fixture
//   §2 THE DOOR (src/server/queue-putback.js) over the REAL drafts SyncStore behind the REAL ws `state-set` / `state-resync`
//      cases (src/ws-handler.js, cut verbatim) and two REAL client StateSyncs (src/lib/utils.js, cut verbatim) on a
//      discrete-event clock: ONE state-sync carrying `prepended` to BOTH clients, no ack, drafts.json holds it; a dropId
//      twice writes once; a second Stop lands in front; nothing textful ⇒ no write; no store ⇒ a line, no throw; no
//      `_draftEditAt` (the person's door stamps it — control)
//   §3 THE CLIENT: the composer's landing handler (src/lib/chat-input.js, cut verbatim) on a fake box — THE LOST-UPDATE RACE
//      (an autosave already in flight when the put-back lands: the delta row + the belt keep it on every client and the
//      server; the pre-fix client + store lose it — CONTROL), exactly ONE extra set from two clients (one typing, one
//      idle), the caret shifted, no double prefix
//   §4 the normalizers: each envelope ⇒ ONE `queue-putback` meta op with the facts, zero unknown-record cards, the
//      undispatched prompt's chip 'removed', nothing on a history convert
//   §5 wiring pins: the ONE gate per attach, the server's lazy store, the belt, the wrapper order law + filters
//   §6 CLAUDE, LIVE (lane claude-wrapper-queue, 2.369.354 — the wrapper owns claude's mid-turn queue): the REAL
//      data/bin/chat-wrapper.js over a stand-in CLI (every frame a turn: running → result → idle; an interrupt ends it)
//      — a frame sent mid-turn never reaches the CLI, Stop's records come in the order law BEFORE the interrupt reaches
//      it, nothing runs after it, and the wrapper's stdout through the REAL door lands the words in a REAL drafts store;
//      CONTROL: a frame the stand-in got mid-turn (the pre-.354 forward) DOES run after the interrupt
//   §7 THE STARTED ROW (lane codex-interrupted-putback — the owner, 2026-10-25): a codex row the app-server drained under
//      the sweep whose own turn Stop interrupts comes back too (`started: true`) — counted, merged, named in the toast and
//      on its chip; a row whose turn ENDED stays `gone` (drainedWasStopped + its wrapper twin; RED controls)
//   §8 THE DRAFT LANDING (lane draft-focus-guard, B-b0fa): landDraft — the ONE verdict for every draft another client saved
//      (the put-back prefix its first row): its rows, a grid of every combination (a focused or typing box is never replaced,
//      a held value never deletes words typed here), and two composers over the same world with the REAL autosave callback —
//      the verifier's «x» vs «hel», a×8 / b×8 interleaved at two cadences, the blur legs; RED CONTROL = the 2.369.354 rule
//      (the box overwritten, then its own pending autosave writes the overwritten value back)
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import { anchored, landingWriter } from './scratch.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const S = JSON.stringify;
const QP = require('../src/queue-putback.js');
const { PUTBACK_ITEM_MAX_CHARS, PUTBACK_TOTAL_MAX_CHARS, PUTBACK_SEP, PUTBACK_BELT_MAX, droppedRecordFor, queueDroppedOf, leftWaitingOf, leftMark, mergeDraft, landDraftPrepend, putbackNotice, drainedWasStopped, beltValue, noteBelt, landDraft, DRAFT_LANDING_TABLE } = QP;
const { SyncStore } = require('../src/sync-store.js');
const { arrivalVerdict, ARRIVAL_TABLE } = require('../src/sync-arrival.js');
const DOOR = require('../src/server/queue-putback.js');

// ── the real code, cut verbatim ──
const handler = read('src/ws-handler.js');
const h0 = handler.indexOf("        case 'state-set': {"), h1 = handler.indexOf("        case 'layout-sync': {");
const CASES = h0 > 0 && h1 > h0 ? handler.slice(h0, h1) : '';
const utils = read('src/lib/utils.js');
const c0 = utils.indexOf('class StateSync {'), c1 = utils.indexOf('\nlet _stateSync = null;');
const CLASS = c0 > 0 && c1 > c0 ? utils.slice(c0, c1) : '';
const ci = read('src/lib/chat-input.js');
// the landing block: the held draft, the ONE landing (landDraft), its re-judge + the blur listener, the sync handler
const d0 = ci.indexOf('    this._heldDraft = null;\n'), d1 = ci.indexOf('\n    };\n', ci.indexOf('    this._draftSyncHandler = (value, key, op) => {'));
const HANDLER = d0 > 0 && d1 > d0 ? ci.slice(d0, d1 + 7) : '';
// the input listener's autosave callback, cut verbatim (the timer nulls itself, saves, judges a held draft again)
const TIMER = (ci.match(/this\._draftTimer = setTimeout\((\(\) => \{[^\n]*?\}), 300\);/) || [])[1] || '';
const LAND_RE = /    this\._landDraft = \(value, op, held = false\) => \{\n[\s\S]*?\n    \};\n/;
// what a box does not show, for it stands in the chat and waits (row B-fea9)
const w0 = ci.indexOf('  waitingHere(rows = '), w1 = ci.indexOf('\n  }\n', w0), WAITS = w0 > 0 && w1 > w0 ? ci.slice(w0, w1 + 4) : '';
// the pre-fix pair (CONTROL): a client whose arrival rule has no delta row, a store whose state-set has no belt, a
// composer that overwrites the box with the op's value (no landing)
const PRE_FIX_ARRIVAL = (input) => arrivalVerdict({ ...input, remote: input && input.remote ? { ...input.remote, prepended: undefined } : input && input.remote });
const NO_BELT = (belt, value) => value;
const PRE_FIX_HANDLER = HANDLER.replace(LAND_RE, "    this._landDraft = (value) => { this._textarea.value = value || ''; this._autoSize?.(); };\n");
// THIS LANE'S RED CONTROL = the 2.369.354 composer: the put-back prefix, otherwise the box OVERWRITTEN; its autosave reads
// the box when it fires (so it writes back whatever landed) and never nulls itself
const BASE_354_HANDLER = HANDLER.replace(LAND_RE, `    this._landDraft = (value, op) => {
      if (op && Number.isSafeInteger(op.prepended) && op.prepended > 0) {
        const focused = typeof document !== 'undefined' && document.activeElement === this._textarea;
        const r = landDraftPrepend({ current: this._textarea.value, selStart: this._textarea.selectionStart, selEnd: this._textarea.selectionEnd, value: value || '', prepended: op.prepended });
        this._textarea.value = r.value;
        if (focused) { try { this._textarea.setSelectionRange(r.selStart, r.selEnd); } catch { } }
        this._autoSize?.();
        if (r.value !== (value || '')) { clearTimeout(this._draftTimer); this._draftTimer = null; saveDraft('chat', this._sessionId, r.value); }
        return;
      }
      this._textarea.value = value || '';
      this._autoSize?.();
    };
`);
const BASE_354_TIMER = "() => saveDraft('chat', this._sessionId, this._textarea.value)";

const row = (id, text, extra = {}) => ({ id, msgId: 'm-' + id, ts: 1, text, cut: false, attachments: [], ...extra });

console.log('§0 the cuts');
ok(gateOf(/case 'state-set'/.test(CASES)) && gateOf(/putbackBelt\(belt, data\.value, data\.basedOn\)/.test(CASES)) && verdictOf(/store\.set\(data\.key, value, ws, data\.basedOn\)/.test(CASES)), 'src/ws-handler.js: the state-set case cut verbatim — the belt judges the value before the store writes it');
ok(gateOf(CLASS.includes('this._notify(s, op.key, op.op === \'delete\' ? \'\' : op.value, op);')) && verdictOf(/_notify\(s, key, value, op\)/.test(CLASS)), 'src/lib/utils.js: the client StateSync cut verbatim — its listeners get (value, key, op)');
ok(gateOf(/landDraft\(\{ focused, dirty: this\._draftTimer !== null,/.test(HANDLER)) && gateOf(/if \(v\.save\) saveDraft\('chat', this\._sessionId, v\.value\);/.test(HANDLER)) && gateOf(/this\._landDraft\(value \|\| '', op\);/.test(HANDLER)) && !/dispatchEvent/.test(HANDLER), 'src/lib/chat-input.js: the composer\'s landing block cut verbatim — ONE verdict (landDraft) for every arrival, the prefix saved once, NO synthetic input');
ok(verdictOf(/this\._draftTimer = null; saveDraft\('chat', this\._sessionId, this\._textarea\.value\); this\._judgeHeldDraft\(\);/.test(TIMER)), 'src/lib/chat-input.js: the autosave callback cut verbatim — it nulls its timer, saves, judges a held draft again', TIMER);
ok(PRE_FIX_HANDLER !== HANDLER && BASE_354_HANDLER !== HANDLER && !/landDraft\(\{|op\.prepended/.test(PRE_FIX_HANDLER) && gateOf(/this\._textarea\.value = value \|\| '';/.test(PRE_FIX_HANDLER)) && verdictOf(/landDraftPrepend\(/.test(BASE_354_HANDLER)), 'control targets present: the landing (the pre-.353 composer overwrites; the .354 one prepends a put-back, overwrites the rest)');

// ── §1 THE PURE RULES ──
console.log('§1 the PURE rules');
const DROP = { dropId: '4242-1', by: 'stop', turnId: 'p1-4242', omitted: 0, items: [
  { id: 'q1-4242', msgId: 'm1', ts: 1, text: 'first queued', cut: false, attachments: [] },
  { id: 'q2-4242', msgId: 'm2', ts: 2, text: 'second, with a picture', cut: false, attachments: [{ type: 'image', mime: 'image/png', name: null }] },
] };
{
  const acp = { ts: '2026-10-24T00:00:00Z', type: 'acp', kind: 'queue_dropped', ...DROP };
  const codex = { timestamp: '2026-10-24T00:00:00Z', type: 'event_msg', payload: { type: 'queue_dropped', ...DROP } };
  const bare = { type: 'queue_dropped', ...DROP };
  for (const [name, rec] of [['acp / agy {type:acp, kind:queue_dropped}', acp], ['codex {type:event_msg, payload:{type:queue_dropped}}', codex], ['the bare payload / a top-level line {type:queue_dropped}', bare]]) {
    const d = queueDroppedOf(rec);
    ok(gateOf(d) && d.dropId === '4242-1' && d.items.length === 2 && d.items[0].text === 'first queued' && d.items[1].attachments[0].type === 'image' && d.turnId === 'p1-4242', `queueDroppedOf: ${name} ⇒ the payload, validated`, d);
  }
  const junk = [null, 'x', 42, {}, { type: 'acp', kind: 'queue_changed', items: [] }, { type: 'event_msg', payload: { type: 'queue_changed' } }, { type: 'queue_dropped' }, { type: 'queue_dropped', dropId: '' }, { kind: 'queue_dropped', dropId: 7 }, { type: 'acp', dropId: 'x', items: [] }];
  ok(verdictOf(junk.every((r) => queueDroppedOf(r) === null)), 'queueDroppedOf: junk, another kind, no / empty / non-string dropId, and a `type:acp` record without the kind ⇒ null');
  const mal = queueDroppedOf({ type: 'queue_dropped', dropId: 'm-1', omitted: -3, items: [null, 'x', { text: 5 }, { text: '' }, { id: 1, text: 'kept', attachments: [null, { type: '' }, { type: 'image', mime: 9 }, 'y'] }, { text: '', attachments: [{ type: 'image' }] }] });
  ok(gateOf(mal) && mal.items.length === 2 && mal.items[0].text === 'kept' && mal.items[0].id === '' && S(mal.items[0].attachments) === S([{ type: 'image', mime: null, name: null }]) && mal.items[1].text === '' && mal.omitted === 0, 'queueDroppedOf: malformed rows dropped (non-objects, no text and no attachment), fields coerced, never a throw', mal);
  const src = read('src/queue-putback.js');
  ok(!/=== 'acp'|'acp' ===|=== "acp"/.test(src) && !/require\(/.test(src.replace(/\/\/.*$/gm, '')), 'src/queue-putback.js recognises the envelopes by kind / type, never by the harness id \'acp\', and requires nothing (PURE)');

  const big = droppedRecordFor([{ id: 'a', msgId: 'ma', ts: 5, text: 'x'.repeat(PUTBACK_ITEM_MAX_CHARS + 1), attachments: [] }], { dropId: '1-1', turnId: null });
  ok(big.items[0].cut === true && big.items[0].text.length === PUTBACK_ITEM_MAX_CHARS && big.omitted === 0 && big.by === 'stop' && big.turnId === null, `droppedRecordFor: ${PUTBACK_ITEM_MAX_CHARS + 1} chars ⇒ cut:true, ${PUTBACK_ITEM_MAX_CHARS} kept`);
  const six = droppedRecordFor(Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, msgId: 'm' + i, ts: i, text: String(i).repeat(PUTBACK_ITEM_MAX_CHARS) })), { dropId: '1-2', turnId: 't' });
  ok(six.items.length === 5 && six.omitted === 1 && six.items.map((x) => x.id).join() === 'q0,q1,q2,q3,q4' && six.items.reduce((n, x) => n + x.text.length, 0) === PUTBACK_TOTAL_MAX_CHARS, `droppedRecordFor: 6 × ${PUTBACK_ITEM_MAX_CHARS} ⇒ five carried (${PUTBACK_TOTAL_MAX_CHARS} chars), omitted 1, oldest first`);
  // NO WORD IS CUT (主开发 r19200): the record as a wrapper writes it, as its file keeps it for one that is ended from outside, and as the hub reads and lays it, against the bound of before
  const longs = [row('w0', 'a'.repeat(30000)), ...Array.from({ length: 6 }, (_, i) => row('w' + (i + 1), String(i).repeat(19000)))], sizesOf = (d) => d.items.map((i) => i.text.length).join() + ' ' + d.items.filter((i) => i.cut).length + ' ' + d.omitted;
  const roads = (M) => { const d = M.droppedRecordFor(longs, { dropId: '1-9' }), read = M.queueDroppedOf({ type: 'queue_dropped', ...d }), kept = M.leftWaitingOf({ left: { ...d, by: 'exit' } }); return [sizesOf(d), sizesOf(read), sizesOf(kept), M.mergeDraft('', read.items).text.length]; };
  const PBF = 'src/queue-putback.js', OLD = ((text) => { const m = { exports: {} }; new Function('module', 'exports', text)(m, m.exports); return m.exports; })(editAnchor(editAnchor(editAnchor(src, 'const ITEM_MAX = 1000000, TOTAL_MAX = 5000000;', 'const ITEM_MAX = 20000, TOTAL_MAX = 100000;', PBF), 'const PUTBACK_ITEM_MAX_CHARS = 1000000;', 'const PUTBACK_ITEM_MAX_CHARS = 20000;', PBF), 'const PUTBACK_TOTAL_MAX_CHARS = 5000000;', 'const PUTBACK_TOTAL_MAX_CHARS = 100000;', PBF));
  const whole = '30000' + ',19000'.repeat(6) + ' 0 0', was = '20000' + ',19000'.repeat(4) + ' 1 2', all = 30000 + 6 * 19000 + 7 * PUTBACK_SEP.length;
  ok(S(roads(QP)) === S([whole, whole, whole, all]), 'a long message and six behind it come back whole: in the record, in the wrapper\'s file, as the hub reads them and in the box', roads(QP));
  ok(S(roads(OLD).slice(0, 3)) === S([was, was, was]), '…RED (the bound of before): 20,000 of the first, and two of them nowhere', roads(OLD));
  const sur = droppedRecordFor([{ text: 'a'.repeat(PUTBACK_ITEM_MAX_CHARS - 1) + '😀' }], { dropId: '1-3' });
  ok(sur.items[0].text.length === PUTBACK_ITEM_MAX_CHARS - 1 && verdictOf(sur.items[0].cut), 'droppedRecordFor: a cut never splits a surrogate pair');
  const att = droppedRecordFor([null, 'x', { id: 'q', text: '', attachments: [{ type: 'localImage', name: 'shot.png', mime: null, path: '/Users/me/shot.png', url: 'data:image/png;base64,AAAA' }, { nope: 1 }] }], { dropId: '1-4' });
  ok(att.items.length === 1 && S(att.items[0].attachments) === S([{ type: 'localImage', mime: null, name: 'shot.png' }]), 'droppedRecordFor: attachments are DESCRIPTORS (type / mime / name) — never bytes, a data URL or a path; non-object rows skipped');
  // B-b79a: what a wrapper's file says waited with it, word for word the record it would write at its end; a wrapper that is ended from outside writes none
  const waits = { ...droppedRecordFor([row('own-77-1', 'mine', { msgId: 'm2' }), row('own-77-2', 'x'.repeat(PUTBACK_ITEM_MAX_CHARS + 9))], { dropId: '77-end-0', turnId: null }), by: 'exit', goal: true }, left = leftWaitingOf({ pid: 77, queue: [{ id: 'q1', text: 'the program keeps this one', kind: 'user' }], left: waits });
  ok(!!left && left.type === 'queue_dropped' && left.by === 'exit' && left.dropId === '77-end-0' && left.goal === true && S(left.items.map((i) => [i.msgId, i.text.length, i.cut])) === S([['m2', 4, false], ['m-own-77-2', PUTBACK_ITEM_MAX_CHARS, true]]) && putbackNotice(left).goal === true && putbackNotice(left).n === 2,
    'leftWaitingOf: the file\'s own record, under the id the wrapper\'s end would have used, with what was cut and that a goal stays paused; not what the program\'s queue holds', left);
  ok([null, {}, { left: 'x' }, { left: {} }, { left: { dropId: 'a', items: [] } }, { queue: [{ id: 'q1', text: 'a', kind: 'user' }] }].every((m) => leftWaitingOf(m) === null), 'leftWaitingOf: nothing of that kind there ⇒ null');

  const m = mergeDraft('my draft', DROP.items);
  ok(m.text === 'first queued' + PUTBACK_SEP + 'second, with a picture' + PUTBACK_SEP + 'my draft' && m.count === 2 && m.prepended === m.text.length - 'my draft'.length, 'mergeDraft: oldest first, blank-line separated, IN FRONT of the draft, `prepended` = the prefix incl. its trailing separator', m);
  ok(gateOf(mergeDraft(undefined, DROP.items).text.endsWith(PUTBACK_SEP)) && mergeDraft({ x: 1 }, DROP.items).text === mergeDraft('', DROP.items).text, 'mergeDraft: the trailing separator is always there (unsaved typing lands on its own line); a non-string draft counts as empty');
  const none = mergeDraft('kept', [{ text: '' , attachments: [{ type: 'image' }] }, { text: '   ' }]);
  ok(none.count === 0 && none.prepended === 0 && none.text === 'kept', 'mergeDraft: attachment-only / blank rows contribute nothing ⇒ count 0 (the door writes nothing)');

  const L = landDraftPrepend({ current: 'typed after Stop', selStart: 5, selEnd: 9, value: 'Q' + PUTBACK_SEP + 'old saved', prepended: 1 + PUTBACK_SEP.length });
  ok(L.value === 'Q' + PUTBACK_SEP + 'typed after Stop' && L.selStart === 5 + 3 && L.selEnd === 9 + 3, 'landDraftPrepend: the prefix goes IN FRONT of the LIVE box (unsaved words kept, the stale value\'s tail ignored), both caret ends move by the prefix', L);
  const L2 = landDraftPrepend({ current: 'ab', selStart: 99, selEnd: undefined, value: 'P\n\n', prepended: 50 });
  ok(L2.value === 'P\n\nab' && L2.selStart === 5 && L2.selEnd === 5, 'landDraftPrepend: an out-of-range caret goes to the end; `prepended` is clamped to the value', L2);

  const N = putbackNotice({ items: [...DROP.items, { text: 'y', cut: true, attachments: [{ type: 'skill', mime: null, name: 'k' }, { type: 'localImage' }] }, { text: '', attachments: [{ type: 'audio' }] }], omitted: 2 });
  ok(S(N) === S({ n: 3, images: 2, others: 2, cut: 1, omitted: 2, started: 0 }), 'putbackNotice: n = rows whose text came back, images / others = attachments named not restored, cut, omitted, started (none here)', N);

  const belt = noteBelt(noteBelt([], { version: 10, prefix: 'P1\n\n' }), { version: 14, prefix: 'P2\n\n' });
  ok(beltValue(belt, 'typed', 9) === 'P2\n\nP1\n\ntyped', 'beltValue: a set based below BOTH put-backs keeps both prefixes, newest first (as the merges stacked them)');
  ok(beltValue(belt, 'P1\n\ntyped', 12) === 'P2\n\nP1\n\ntyped', 'beltValue: a set that saw the first put-back but not the second gets only the second');
  ok(beltValue(belt, 'P2\n\nP1\n\ntyped', 14) === 'P2\n\nP1\n\ntyped' && beltValue(belt, 'x', 20) === 'x', 'beltValue: basedOn ≥ every put-back ⇒ stored as-is (no double prefix)');
  ok(beltValue(belt, 'P1\n\ntyped', 9) === 'P2\n\nP1\n\ntyped' && beltValue(belt, 'P2', 12) === 'P2', 'beltValue: a page that kept those very words itself while it was away does not get them a second time (row B-fea9)');
  ok(beltValue(belt, 'x', undefined) === 'x' && beltValue(belt, 'x', -1) === 'x' && beltValue([], 'x', 0) === 'x' && beltValue(null, 'x', 0) === 'x', 'beltValue: no basedOn / no belt ⇒ as-is (nothing proves the client missed it)');
  ok(beltValue(belt, '', 13) === 'P2\n\n' && beltValue(belt, null, 13) === 'P2\n\n', 'beltValue: an emptied box (a send) based below a put-back keeps the put-back — clearing was no decision about words not yet seen');
  let b = []; for (let v = 1; v <= 9; v++) b = noteBelt(b, { version: v, prefix: 'p' + v });
  ok(b.length === PUTBACK_BELT_MAX && b[0].version === 9 - PUTBACK_BELT_MAX + 1 && noteBelt(b, { version: 0, prefix: 'z' }).length === PUTBACK_BELT_MAX, `noteBelt: bounded to the newest ${PUTBACK_BELT_MAX}; a versionless entry is ignored`);

  // THE TWINS: each wrapper's inline droppedRecordFor is byte-identical to the PURE one and answers the same
  const cutFn = (txt) => { const a = txt.indexOf('function droppedRecordFor('); if (a < 0) return ''; const z = txt.indexOf('\n}\n', a); return z > a ? txt.slice(a, z + 2) : ''; };
  const pure = cutFn(src);
  const fixture = [{ id: 'q1', msgId: 'm1', ts: 3, text: 'hello', attachments: [{ type: 'image', mimeType: 'x', mime: 'image/jpeg' }] }, { id: 'q0', msgId: 'm0', ts: 2, text: 'it had started', started: true, attachments: [] }, { id: 'q9', text: 'not a boolean', started: 'yes' }, { id: 'q2', msgId: '', ts: null, text: 'z'.repeat(PUTBACK_ITEM_MAX_CHARS + 7), attachments: [] }, null, ...Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i, text: 'w'.repeat(19999) }))];
  const want = S(droppedRecordFor(fixture, { dropId: '9-9', turnId: 'turn-1' }));
  for (const w of ['data/bin/acp-wrapper.js', 'data/bin/agy-wrapper.js', 'data/bin/codex-chat-wrapper.js', 'data/bin/chat-wrapper.js']) {
    const twin = cutFn(read(w));
    let got = null; try { got = S(new Function(twin + '\nreturn droppedRecordFor;')()(fixture, { dropId: '9-9', turnId: 'turn-1' })); } catch (e) { got = 'threw ' + e.message; }
    ok(gateOf(twin) && twin === pure && got === want, `${w}: the inline droppedRecordFor twin is byte-identical to src/queue-putback.js and answers the same fixture (${twin.length} chars)`, { same: twin === pure, got: got && got.slice(0, 200) });
  }
  ok(gateOf(/"started":true/.test(want)) && (want.match(/"started"/g) || []).length === 1, 'the twins\' fixture carries ONE started row (`started: true` only — a non-boolean is no claim)', want.slice(0, 300));
  ok(arrivalVerdict({ remote: { version: 7, prepended: 12 }, own: { pending: true, ackedVersion: 3 } }) === 'apply' && arrivalVerdict({ remote: { version: 7, prepended: 12 }, own: { ackedVersion: 9 } }) === 'apply' && arrivalVerdict({ remote: { version: 7, prepended: 0 }, own: { pending: true } }) === 'queue', 'the arrival rule\'s delta row: an op carrying prepended > 0 is applied over a pending own set AND under a higher acked one; prepended 0 is no delta');
  ok(ARRIVAL_TABLE.length === 6 && ARRIVAL_TABLE[1].verdict === 'apply' && verdictOf(/prepended/.test(ARRIVAL_TABLE[1].when)), 'the arrival table names the delta row (six rows)');
}

// ── a discrete-event clock + one server store + N clients (the test-sync-arrival world, on the drafts store) ──
function makeClock() {
  const q = []; let now = 0, seq = 0;
  return {
    get now() { return now; },
    at(t, fn) { q.push({ t: Math.max(t, now), s: seq++, fn }); },
    run() { let n = 0; while (q.length && n++ < 100000) { let i = 0; for (let j = 1; j < q.length; j++) if (q[j].t < q[i].t || (q[j].t === q[i].t && q[j].s < q[i].s)) i = j; const [e] = q.splice(i, 1); now = e.t; e.fn(); } return n; },
  };
}
const SID = 'e2e00000-0000-4000-8000-00000000c0de';
const KEY = 'chat:' + SID;
function world({ cls = CLASS, cases = CASES, handlerSrc = HANDLER, waitsSrc = WAITS, timerSrc = TIMER, land = landDraft, belt = beltValue, arrival = arrivalVerdict, filePath = null, storeUp = true, Door = DOOR } = {}) {
  const clock = makeClock();
  const wss = { clients: new Set() };
  // the store writer's contract AT THE CALL (lane lg-recovery, r3321: the store's flush is the writer's now): ② reads drafts.json after the flush
  const store = new SyncStore('drafts', filePath, wss, { saveDelay: 60000, writer: landingWriter() });
  const log = [];
  const push = store._pushOp.bind(store); store._pushOp = (op) => { log.push(op); push(op); };
  const stores = { drafts: store };
  const session = { id: SID };
  const activeSessions = new Map([[SID, session]]);
  const handle = new Function('getSyncStore', 'activeSessions', 'putbackBelt', 'endedBelt', `return function handle(data, ws) { switch (data.type) {\n${cases}\n} };`)((n) => stores[n], activeSessions, belt, Door.endedBelt);
  const lines = [];
  const door = Door.create({ getSyncStore: (n) => (storeUp ? stores[n] : undefined), activeSessions, log: (l) => lines.push(String(l)) });
  const fetchFake = async (url) => { const st = stores[String(url).split('/').pop()]; return { ok: !!st, json: async () => JSON.parse(S(st ? st.getSnapshot() : {})) }; };
  const StateSync = new Function('fetch', 'arrivalVerdict', cls + '\nreturn StateSync;')(fetchFake, arrival);
  const client = (name, { up = 5, down = 5 } = {}) => {
    const globals = [], states = [], events = [];
    let sock = null, lastUp = 0, lastDown = 0, closed = false;
    sock = { name, readyState: 1, send(m) {
      const t = Math.max(lastDown, clock.now + down); lastDown = t;
      clock.at(t, () => { if (closed) return; const d = JSON.parse(m); events.push({ kind: 'frame', t: clock.now, d }); for (const h of globals) h(d); });
    } };
    wss.clients.add(sock);
    const wm = { onGlobal: (h) => globals.push(h), onStateChange: (h) => states.push(h), send: (d) => { events.push({ kind: 'sent', t: clock.now, d: JSON.parse(S(d)) }); const txt = S(d); const t = Math.max(lastUp, clock.now + up); lastUp = t; clock.at(t, () => handle(JSON.parse(txt), sock)); } };
    const sync = new StateSync(wm);
    // the composer: a fake box + the handler cut verbatim, bound to this client's saveDraft
    const ta = { value: '', selectionStart: 0, selectionEnd: 0, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }, _on: {}, addEventListener(t, f) { (this._on[t] ||= []).push(f); } };
    const doc = { activeElement: ta };   // no hasFocus() ⇒ the page is not focused (the §2–§3 composers); §8's call focus()
    const timers = new Set();
    const composer = { _sessionId: SID, _textarea: ta, _pendingEdit: null, _editingQueueId: null, _editDraftBefore: null, _draftTimer: null, _autoSize() { } };
    const saveDraft = (type, id, value) => sync.set('drafts', type + ':' + id, value);
    const loadDraft = (type, id) => sync.get('drafts', type + ':' + id) || '';
    // afterPress: no pointer in this world — the judge runs one event later (the product: one task later)
    new Function('landDraft', 'landDraftPrepend', 'saveDraft', 'loadDraft', 'document', 'clearTimeout', 'afterPress', `return function install() {\n${handlerSrc}\n};`)(land, landDraftPrepend, saveDraft, loadDraft, doc, (h) => { timers.delete(h); }, (fn) => clock.at(clock.now, fn)).call(composer);
    if (waitsSrc) composer.waitingHere = new Function('loadDraft', `return { ${waitsSrc} }.waitingHere;`)(loadDraft);
    const autosave = new Function('saveDraft', `return ${timerSrc};`).call(composer, saveDraft);
    const C = {
      name, events, sync, ta, composer, timers,
      async init() { await sync.init('drafts'); sync.on('drafts', KEY, composer._draftSyncHandler); },
      sets() { return events.filter((e) => e.kind === 'sent' && e.d.type === 'state-set'); },
      syncs() { return events.filter((e) => e.kind === 'frame' && e.d.type === 'state-sync'); },
      acks() { return events.filter((e) => e.kind === 'frame' && e.d.type === 'state-ack'); },
      // the person types: the box changes and the 300 ms autosave is armed (a fake timer the test fires by hand)
      // (the input listener: the previous timer cleared, a new one armed; its callback = the product's, cut verbatim)
      type(text) { ta.value += text; ta.selectionStart = ta.selectionEnd = ta.value.length; timers.clear(); const h = { fire: () => { if (timers.has(h)) { timers.delete(h); autosave(); } } }; timers.add(h); composer._draftTimer = h; return h; },
      autosaveNow() { for (const h of [...timers]) h.fire(); },
      // a keystroke on the world's clock: the 300 ms debounce fires unless another keystroke re-arms it first
      key(text) { const h = C.type(text); clock.at(clock.now + 300, () => h.fire()); },
      focus() { doc.activeElement = ta; doc.hasFocus = () => true; },
      blur() { doc.activeElement = null; doc.hasFocus = () => false; for (const f of ta._on.blur || []) f(); },
      sentValues() { return C.sets().map((e) => e.d.value); },
      close() { closed = true; sock.readyState = 3; wss.clients.delete(sock); },   // the tab closed: what is in flight TO it is lost, what it sent still lands
    };
    return C;
  };
  const record = (dropId, items, extra = {}) => ({ ts: new Date(0).toISOString(), type: 'acp', kind: 'queue_dropped', dropId, by: 'stop', turnId: null, items, omitted: 0, ...extra });
  const feed = (msg) => door.onLiveRecord(session, SID, msg);
  return { clock, store, log, session, activeSessions, handle, door, lines, client, record, feed };
}
// ── §2 THE DOOR ──
console.log('§2 the door — the ONE writer over the real drafts store');
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-'));
  const file = path.join(tmp, 'drafts.json');
  const w = world({ filePath: file });
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  w.store.set(KEY, 'my draft'); w.clock.run();
  const before = w.log.length;
  w.feed(w.record('77-1', [row('q1', 'first queued'), row('q2', 'second queued')]));
  w.clock.run();
  const op = w.log.at(-1);
  const toA = A.syncs().filter((e) => e.d.version === op.version), toB = B.syncs().filter((e) => e.d.version === op.version);
  ok(w.log.length === before + 1 && op.value === 'first queued\n\nsecond queued\n\nmy draft' && op.prepended === 'first queued\n\nsecond queued\n\n'.length && !('from' in op) && !('basedOn' in op), '② one record ⇒ ONE write: the texts oldest first, in front of the draft, the op stamped `prepended` (no sender, no basedOn)', op);
  ok(toA.length === 1 && toB.length === 1 && toA[0].d.prepended === op.prepended && A.acks().length === 0 && B.acks().length === 0, '② …broadcast to BOTH clients (the one that pressed Stop too) with `prepended`, acked to nobody');
  ok(A.ta.value === op.value && B.ta.value === op.value && A.sets().length === 0 && B.sets().length === 0, '② …both idle composers now show it and save NOTHING (their boxes held the stored draft — nothing unsaved to merge)', { A: A.ta.value, sets: A.sets().length + B.sets().length });
  w.store.flush();
  const disk = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok(disk.data[KEY] === op.value && disk.version === op.version, '② drafts.json holds the put-back after the flush (tmp + rename, the store\'s own)');
  ok(!('_draftEditAt' in w.session) && S(w.session._putbackSeen) === S(['77-1']) && w.session._putbackBelt.length === 1 && w.session._putbackBelt[0].version === op.version && w.session._putbackBelt[0].prefix === op.value.slice(0, op.prepended), '② the door stamps no _draftEditAt (a machine write is not a person composing); it remembers the dropId and the belt entry {version, prefix}');
  const n1 = w.log.length;
  w.feed(w.record('77-1', [row('q1', 'first queued'), row('q2', 'second queued')]));
  w.feed({ type: 'acp', kind: 'queue_dropped', dropId: '77-1', items: [row('q9', 'other bytes, same Stop')] });
  ok(w.log.length === n1, '② the same dropId fed again (a gap-fill, a double feed) writes NOTHING');
  w.feed({ timestamp: 'x', type: 'event_msg', payload: { type: 'queue_dropped', dropId: '88-1', by: 'stop', turnId: 't', items: [row('c1', 'a codex row')], omitted: 0 } });
  w.clock.run();
  ok(w.store.get(KEY) === 'a codex row\n\nfirst queued\n\nsecond queued\n\nmy draft' && A.ta.value === w.store.get(KEY) && B.ta.value === w.store.get(KEY), '② a second Stop (any envelope) lands IN FRONT of the first, on every client');
  const n2 = w.log.length;
  w.feed(w.record('77-2', [row('i1', '', { attachments: [{ type: 'image', mime: 'image/png', name: null }] })]));
  w.feed(w.record('77-3', [], { omitted: 0 }));
  ok(w.log.length === n2 && verdictOf(w.lines.some((l) => /Stop put 0 queued message/.test(l))), '② nothing textful (an attachment-only row) ⇒ no write, one journal line; an empty record ⇒ nothing at all');
  // B-4f35: the journal names whose put-back it is
  const saidBy = (D) => { const lines = []; D.create({ getSyncStore: () => ({ get: () => '', set() { }, version: 1 }), log: (l) => lines.push(l) }).onLiveRecord({}, 'x', w.record('77-4', [row('u1', 'not taken in')], { by: 'unread' })); return lines.join('\n'); };
  const nameless = { exports: {} };
  new Function('require', 'module', anchored(read('src/server/queue-putback.js'), "d.by === 'stop' ? 'Stop put' : `the wrapper (${d.by}) put`", "'Stop put'", 'the cause not said'))((m) => require(m.replace('../', '../src/')), nameless);
  ok(verdictOf(/: the wrapper \(unread\) put 1 queued message\(s\) back into the draft /.test(saidBy(DOOR))), 'B-4f35: …a put-back that is no Stop\'s is said with its cause', saidBy(DOOR));
  ok(verdictOf(/: Stop put 1 queued/.test(saidBy(nameless.exports))), 'RED (the cause not said, in a copy): it reads as a Stop\'s', saidBy(nameless.exports));
  for (let i = 0; i < 40; i++) w.feed(w.record('seen-' + i, [row('s' + i, 'x' + i)]));
  ok(w.session._putbackSeen.length === DOOR.SEEN_MAX && w.session._putbackBelt.length === PUTBACK_BELT_MAX, `② the per-session memories are bounded (dropIds ${DOOR.SEEN_MAX}, belt ${PUTBACK_BELT_MAX})`);
  // the CONTROL for the _draftEditAt fence: the PERSON's door (the ws state-set) stamps it
  const w2 = world();
  w2.handle({ type: 'state-set', store: 'drafts', key: KEY, value: 'a person typing', basedOn: 0 }, { readyState: 1, send() { } });
  ok(typeof w2.session._draftEditAt === 'number', '② CONTROL: the ws state-set path (a person composing) DOES stamp _draftEditAt — the door\'s absence above is real');
  const w3 = world({ storeUp: false });
  let threw = null; try { w3.feed(w3.record('99-1', [row('q', 'lost?')])); } catch (e) { threw = e; }
  ok(!threw && w3.lines.length === 1 && verdictOf(/drafts store not up — 1 message\(s\) NOT put back \(dropId 99-1\)/.test(w3.lines[0])), '② no drafts store yet (boot) ⇒ ONE journal line naming the count and dropId, no throw', w3.lines);
  let threw2 = null; try { w3.door.onLiveRecord(null, SID, null); w3.door.onLiveRecord({}, SID, { kind: 'queue_dropped', dropId: 'q', items: 'nope' }); w3.door.onLiveRecord({ _putbackSeen: 'corrupt' }, SID, { type: 'queue_dropped', dropId: 'z', items: [row('a', 'b')] }); } catch (e) { threw2 = e; }
  ok(!threw2, '② a malformed record / a missing session / a corrupt memory never throws into the gate');
  fs.rmSync(tmp, { recursive: true, force: true });
}

// ── §2b A WRAPPER THAT WAS KILLED OUTRIGHT (row B-b79a) ──
console.log('§2b a wrapper that was killed outright said nothing: the hub gives back what waited with it, from its file, and the exit says how many');
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-left-')), BUF = path.join(root, 'buffers'), META = path.join(root, 'meta'); for (const d of [BUF, META]) fs.mkdirSync(d);
  require(path.join(REPO, 'src/server/unexpected-exit.js')).onExit = () => { };   // (nothing is started again in here)
  const SS = 'src/server/session-stdout.js', ssRed = (from, to) => { const m = { exports: {} }; new Function('module', 'exports', 'require', editAnchor(read(SS), from, to, SS))(m, m.exports, createRequire(path.join(REPO, SS))); return m.exports; };
  /** `torn`: its file does not parse; `shut`: it cannot be read at all (a folder stands in its place); `rows`: the list the page has */
  const tombs = {}, left = async (held, name, { Stdout = require(path.join(REPO, SS)), torn = false, shut = false, rows = null, goal = false } = {}) => {
    const w = world(), frames = [], id = SID, file = path.join(BUF, SID + '.json'), pid = noProcessPid(2); w.store.set(KEY, 'half a line'); w.clock.run();
    const lines = [], says = console.log; if (torn || shut) console.log = (...a) => { lines.push(a.join(' ')); };   // what the hub's own log says of a file nobody could read
    const eng = Stdout.create({ rootDir: root, BUFFERS_DIR: BUF, META_DIR: META, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: w.activeSessions, engine: {}, checkClaudeGoalStatus() { },
      broadcastToSession: (s, sid, m) => frames.push(m), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
      getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null, getSyncStore: () => w.store });
    fs.rmSync(file, { recursive: true, force: true }); if (shut) fs.mkdirSync(file); else fs.writeFileSync(file, torn ? '{"left": {' : JSON.stringify({ pid, queue: [{ id: 'q1', text: 'the program keeps this one', kind: 'user' }], queueReadAt: 1, ...(held.length || goal ? { left: { ...droppedRecordFor(held, { dropId: '9-end-0', turnId: null }), by: 'exit', ...(goal ? { goal: true } : {}) } } : {}) }));
    let ends = null; const s = Object.assign(w.session, { name, mode: 'terminal', backend: 'shell', backendSessionId: 'conv-2b', clients: new Map(), buffer: '', socketPath: null, cwd: root, sockName: 'cw-9-1796200000009' });
    eng.setupSessionPty(s, id, { pid, onData() { }, onExit(cb) { ends = cb; }, write() { }, resize() { }, kill() { } }, { cleanupOnExit: true }); if (rows) s._normalizer = { listeners: [], _queue: rows }; ends({ exitCode: null });
    for (let i = 0; i < 500 && !frames.some((f) => f.type === 'exited'); i++) await new Promise((r) => setTimeout(r, 10));
    console.log = says; w.clock.run();
    for (let i = 0; i < 500 && !shut && fs.existsSync(file); i++) await new Promise((r) => setTimeout(r, 10));   // an end puts the run's files away behind its frame: the next scene's stand under the same name
    const tomb = () => { try { return JSON.parse(fs.readFileSync(path.join(root, 'data', 'exit-tombs', id + '.meta.json'), 'utf8')); } catch { return null; } }; for (let i = 0; i < 100 && !(tomb() && !('left' in tomb())); i++) await new Promise((r) => setTimeout(r, 10));
    tombs[name] = tomb() && [Array.isArray(tomb().queue), 'left' in tomb()]; fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
    return { draft: w.store.get(KEY), putBack: frames.filter((f) => f.type === 'exited').map((f) => ('putBack' in f ? (f.putBack.lost ? `${f.putBack.n} lost` : f.putBack.missing ? `${f.putBack.n}, and ${f.putBack.missing} missing` : f.putBack.goal && !f.putBack.n ? 'its goal' : f.putBack.n) : 'none')), ...(torn || shut ? { why: lines.filter((l) => /^\[queue-putback\] .*: ended, and/.test(l)).map((l) => (/could not be read \(/.test(l) ? 'not read' : /does not hold all/.test(l) ? 'holds less' : l)) } : {}) };
  };
  const two = await left([row('own-1-1', 'typed under another mode')], 'two'), none = await left([], 'none');
  ok(S(two) === S({ draft: 'typed under another mode\n\nhalf a line', putBack: [1] }), '②b the person\'s words stand in front of the draft, and the exit says how many; the program\'s row is not among them', two);
  ok(S(none) === S({ draft: 'half a line', putBack: ['none'] }), '②b CONTROL: with nothing of that kind in the file the draft stays as it is, and the exit says nothing of it', none);
  const copyRed = await left([row('own-1-1', 'typed under another mode')], 'a copy', { Stdout: ssRed('if (mark) more({ left: undefined });', 'if (false) more({ left: undefined });') });
  ok(S(copyRed) === S(two) && S(tombs.two) === S([true, false]) && S(tombs['a copy']) === S([true, true]), '②b the copy of that file that is kept after an end goes on without those words once the box has them, on the disk; RED (not written again): they lie there too', tombs);
  // a disk that was full: the file it reads is an older one, and the list on the page has more
  const own = (id, msgId, more = {}) => ({ id, kind: 'user', held: 'mode', msgId, waits: true, ...more }), LIST = [{ id: 'q1', kind: 'user', msgId: 'm-q1' }, own('own-1-1', 'm-own-1-1'), own('own-1-2', 'm-own-1-2'), own('own-1-3', 'm-own-1-3', { waits: false })];
  const some = await left([row('own-1-1', 'typed first')], 'some', { rows: LIST }), nothingKept = await left([], 'nothing kept', { rows: LIST }), itsGoal = await left([], 'its goal', { goal: true });
  ok(S(some) === S({ draft: 'typed first\n\nhalf a line', putBack: ['1, and 1 missing'] }) && S(nothingKept) === S({ draft: 'half a line', putBack: ['2 lost'] }), '②b what the list on the page has and the file does not is said by its number: beside what comes back, or alone; one whose start had gone out is not among them', { some, nothingKept });
  ok(S(itsGoal) === S({ draft: 'half a line', putBack: ['its goal'] }), '②b only a goal was paused there, for another conversation\'s message: the exit says that it stays so', itsGoal);
  const torn = { torn: true, rows: [{ id: 'q1', kind: 'user' }, { id: 'own-1-1', kind: 'user', held: 'mode' }] }, unread = await left([], 'torn', torn), unreadRed = await left([], 'torn too', { ...torn, Stdout: ssRed("settle.torn ? { unread: 'it did not read whole' } : null", 'null') });
  const LOST = { draft: 'half a line', putBack: ['1 lost'] };
  ok(S(unread) === S({ ...LOST, why: ['not read'] }) && S(unreadRed) === S({ ...LOST, why: ['holds less'] }), '②b its file does not parse: how many waited with it is known from the list on the page, the exit says that nothing keeps them, and the log why; RED (taken for an empty one): the log says that the file holds less', { unread, unreadRed });
  const shut = await left([], 'shut', { ...torn, torn: false, shut: true }), shutRed = await left([], 'shut too', { ...torn, torn: false, shut: true, Stdout: ssRed("catch (e) { torn = !!e && e.code !== 'ENOENT'; }", 'catch { }') });
  ok(S(shut) === S({ ...LOST, why: ['not read'] }) && S(shutRed) === S({ ...LOST, why: ['holds less'] }), '②b its file answers with an error and not with its bytes: the same is said; RED (any error taken for «no such file»): that it holds less', { shut, shutRed });
  fs.rmSync(root, { recursive: true, force: true });
}

// ── §2c THE END AND ITS WORDS (row B-b79a) ──
console.log('§2c what waited at an end is given back once, into the box where its conversation stands now, and said as lost where nobody can resume it');
{
  const PB = 'src/server/queue-putback.js', PB_SRC = read(PB), CONV = 'thread-2c', NEXT = 'c0de0000-0000-4000-8000-00000000c0de', THIRD = 'c0de0000-0000-4000-8000-00000000c0df', boxOf = (w, id) => w.store.get('chat:' + id) || null;
  const red = (from, to) => { const m = { exports: {} }; new Function('module', 'exports', 'require', editAnchor(PB_SRC, from, to, PB))(m, m.exports, createRequire(path.join(REPO, PB))); return m.exports; };
  const left = (dropId, ...texts) => ({ type: 'queue_dropped', dropId, by: 'exit', items: texts.map((t, i) => row('e' + i, t)), omitted: 0 }), LEFT = left('5-end-0', 'typed before'), ALL = 'typed before\n\nhalf a line';
  const that = (w, conv = CONV) => Object.assign(w.session, { backend: 'codex', backendSessionId: conv });
  /** a run of that conversation ends as `act` says → what the exit says of it, what stands in its box then, and whether the journal says that nothing brings the words back */
  const story = (act, { Door = DOOR, conv = CONV } = {}) => {
    const w = world({ Door }); that(w, conv); w.store.set(KEY, 'half a line'); const facts = act(w);
    return { n: facts ? facts.n : null, lost: !!(facts && facts.lost), box: boxOf(w, SID), said: w.lines.some((l) => /nothing brings them back \(it had no conversation of its own yet/.test(l)) };
  };
  const is = (r, want) => S(r) === S({ n: null, lost: false, box: ALL, said: false, ...want });
  const said1 = (w) => { w.feed(LEFT); return w.door.atEnd(w.session, SID); }, unsaid1 = (w) => w.door.atEnd(w.session, SID, LEFT), both1 = (w) => { w.feed(LEFT); return w.door.atEnd(w.session, SID, LEFT); };
  const said = story(said1), unsaid = story(unsaid1), nothing = story((w) => w.door.atEnd(w.session, SID));
  ok(is(said, {}) && is(unsaid, { n: 1 }) && is(nothing, { box: 'half a line' }), '②c the wrapper said it at its end: its words stand in the box; it could not say it: the same, from its file, and the exit says how many; nothing waited: the box stays as it was', { said, unsaid, nothing });
  const two = story(both1), redTwice = (() => { const m = { exports: {} }; new Function('module', 'exports', 'require', editAnchor(editAnchor(PB_SRC, 'news = !!all && firstSeen(session, all.dropId)', 'news = !!all', PB), 'noteBack(session, d.items); ', '', PB))(m, m.exports, createRequire(path.join(REPO, PB))); return m.exports; })(), twoRed = story(both1, { Door: redTwice });
  ok(is(two, {}) && twoRed.n === 1, '②c said and in the file too: one put-back, said once; RED (the record\'s id not asked): said a second time', { two, twoRed });
  // the hub gave back a line that its wrapper never answered (src/server/input-road.js neverRead), and the wrapper, ended in between, has it in its file with what waited before it (主开发 r19154)
  const silent1 = (w) => { w.feed({ ...left('hub-1', '-', 'typed after'), items: left('hub-1', '-', 'typed after').items.slice(1) }); return w.door.atEnd(w.session, SID, left('5-end-0', 'typed before', 'typed after')); }, silent = story(silent1), silentRed = story(silent1, { Door: red('noteBack(session, d.items); ', '') });
  ok(is(silent, { n: 1, box: 'typed before\n\ntyped after\n\nhalf a line' }) && silentRed.box === 'typed before\n\ntyped after\n\ntyped after\n\nhalf a line', '②c a line without an answer, given back by the hub, and in its wrapper\'s file too: once, in the order of typing; RED (nobody notes what went back at an end): twice', { silent, silentRed });
  // …where rows B-2f5a and B-fea9 meet: that note is of the message, whoever gave it back; the mark for the caller is of the wrapper's own record alone (主开发 r19334)
  const ASKED = "if (d.by === 'exit') { noteBack(session, d.items); if (!d.dropId.startsWith('hub-')) { session._waitedBack = leftMark(d); return true; } }", inFront = story(silent1, { Door: red(ASKED, "if (d.by === 'exit' && !d.dropId.startsWith('hub-')) { noteBack(session, d.items); session._waitedBack = leftMark(d); return true; }") });
  const marks = async (Door = DOOR) => { const w = world({ Door }); that(w); const says = w.feed({ ...LEFT, dropId: 'hub-2' }); return [says === true, await w.door.keptBack(w.session)]; }, hubs = await marks(), hubsRed = await marks(red("if (!d.dropId.startsWith('hub-')) {", 'if (true) {'));
  ok(inFront.box === 'typed before\n\ntyped after\n\ntyped after\n\nhalf a line' && S(hubs) === S([false, null]) && S(hubsRed) === S([true, leftMark({ ...LEFT, dropId: 'hub-2' })]), '②c RED (whose record it is asked in front of that note): twice as well; a record of the hub\'s own leaves no mark of the wrapper\'s file, RED (not asked): it does', { inFront, hubs, hubsRed });
  // an end of the same run in the hub's next life: its record bears the mark of what was given back then
  const again1 = (mark) => (w) => { w.session._waitedBefore = mark; return unsaid1(w); }, before = story(again1(leftMark(LEFT))), others = story(again1(leftMark(left('5-end-0', 'typed')))), beforeRed = story(again1(leftMark(LEFT)), { Door: red('session._waitedBefore === leftMark(left)', 'false') });
  ok(is(before, { box: 'half a line' }) && is(others, { n: 1 }) && is(beforeRed, { n: 1 }), '②c given back at an end the hub saw in its life before, as the run\'s record says: not a second time; a record that speaks of other words says nothing of these; RED (the record not asked)', { before, others, beforeRed });
  const kept = async (onDisk, Door = DOOR) => { const w = world({ Door }); that(w); w.store.durable = async () => onDisk; const none = await w.door.keptBack(w.session); w.door.atEnd(w.session, SID, LEFT); return [none, await w.door.keptBack(w.session)]; };
  const heard = async (rec) => { const w = world(); that(w); const says = w.feed(rec); return [says === true, await w.door.keptBack(w.session)]; }, live = [await heard(LEFT), await heard({ ...LEFT, by: 'stop' })];
  ok(S(live) === S([[true, leftMark(LEFT)], [false, null]]), '②c its record at the end is read while it runs on (a jump whose restart failed): the mark is there at once, not at the end the hub sees later; a Stop\'s record leaves none', live);
  const onDisk = await kept(true), owed = await kept(false), owedRed = await kept(false, red("(typeof store.durable !== 'function' || await store.durable())", 'true')), asked = [], aside = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-disk-')), FILE = path.join(aside, 'drafts.json'), stores = [null, FILE].map((f) => { const s = new SyncStore('drafts', f, { clients: new Set() }, { writer: { dirty() { }, durable: async (x) => { asked.push(x); return false; } } }); return s.durable(); });
  ok(S(onDisk) === S([null, leftMark(LEFT)]) && S(owed) === S([null, null]) && S(owedRed) === S(onDisk) && S(await Promise.all(stores)) === S([true, false]) && S(asked) === S([FILE]), '②c the mark is said once the drafts are on the disk, by their writer\'s own word; RED (that not asked): said while the disk does not have them', { onDisk, owed, owedRed, asked });
  fs.rmSync(aside, { recursive: true, force: true });
  const STANDS = "if (!standsAt(String(store.get(to) || ''), words)) land(", found = (w) => { w.store.set(KEY, ALL); return w.door.atEnd({ backend: 'codex' }, SID, LEFT, CONV); }, dead = story(found), deadRed = story(found, { Door: red(STANDS, 'land(') });
  ok(is(dead, { n: 1 }) && deadRed.box === 'typed before\n\n' + ALL, '②c found dead at the hub\'s start, its words in the box since the life before: they are not put there again; RED: twice', { dead, deadRed });
  const part = (w) => { w.store.set(KEY, 'google it later'); return w.door.atEnd(w.session, SID, left('5-end-0', 'go')); }, short = story(part), shortRed = story(part, { Door: red(STANDS, "if (!String(store.get(to) || '').includes(words)) land(") });
  ok(is(short, { n: 1, box: 'go\n\ngoogle it later' }) && shortRed.box === 'google it later', '②c a short word that stands inside a longer one of the box is not that word; RED (any part of it): it is gone', { short, shortRed });
  // no conversation of its own yet: nobody can resume it
  const own = { conv: null }, late1 = (w) => { w.feed(LEFT); w.store.set(KEY, ''); return w.door.atEnd(w.session, SID); }, stood1 = (w) => { w.store.set(KEY, ALL); return unsaid1(w); }, stood = story(stood1, own), lost = story(unsaid1, own), lostSaid = story(said1, own), emptied = story(late1, own);
  const lostRed = story(stood1, { ...own, Door: red('(words && (!store || !conv)) || back', 'back') }), saidRed = story(said1, { ...own, Door: red('(words && (!store || !conv)) || back', 'words && (!store || !conv)') }), emptiedRed = story(late1, { ...own, Door: red("(session._putbackBelt || []).some((b) => standsAt(String(store.get('chat:' + id) || ''), b.prefix))", '(session._putbackBelt || []).length > 0') });
  ok([lost, stood].every((r) => is(r, { n: 1, lost: true, said: true })) && is(lostSaid, { n: 0, lost: true, said: true }), '②c ended before it had a conversation of its own: the exit says that nothing keeps them, and so does the journal; the same where they stand in the box since the hub\'s life before, and where its own record had put them back', { lost, stood, lostSaid });
  ok(lostRed.lost === false && saidRed.lost === false, 'RED (the one, then the other not looked at): the person is told that they come back', { lostRed, saidRed });
  ok(is(emptied, { box: null }) && emptiedRed.lost === true, '②c …but a box its person has emptied has lost nothing; RED (its words not looked for): said all the same', { emptied, emptiedRed });
  // nowhere to put them, or nothing to read them from → [how many, is it said as lost, the journal]
  const told = (from, { Door = DOOR, storeUp = true, first = () => { } } = {}) => { const w = world({ Door, storeUp }); that(w); w.session._normalizer = { _queue: [{ id: 'q1', kind: 'user' }, { id: 'own-1-1', kind: 'user', held: 'mode', msgId: 'm-e0' }, { id: 'own-1-2', kind: 'peer', held: 'mode' }] }; first(w); const had = w.lines.length, f = w.door.atEnd(w.session, SID, from); return [f ? f.n : null, !!(f && f.lost), w.lines.slice(had).map((l) => l.replace(/^\[queue-putback\] [^:]*: /, '')).join('; ')]; };
  const noStore = told(LEFT, { storeUp: false }), noStoreRed = told(LEFT, { storeUp: false, Door: red('(words && (!store || !conv)) || back', '(words && !conv) || back') });
  ok(S(noStore) === S([1, true, 'ended with words that waited or were given back — nothing brings them back (the drafts store is not up, dropId 5-end-0)']) && S(noStoreRed) === S([1, false, '']), '②c no drafts store: the exit and the journal say that nothing keeps them; RED (not asked for): they are said to come back', { noStore, noStoreRed });
  const NOT_READ = { unread: 'EIO' }, NONE = 'none is known of', unread = told(NOT_READ), recorded = told(NOT_READ, { first: (w) => w.feed(LEFT) }), SAYS = (what) => `ended, and what waited with its wrapper could not be read (EIO): ${what}`;
  const unreadRed = told(NOT_READ, { Door: red('gone = waitedAt(session).filter(', 'gone = [].filter(') }), theirsRed = told(NOT_READ, { Door: red('waitsWithWrapper(r) && ', '') }), recordedRed = told(NOT_READ, { first: (w) => w.feed(LEFT), Door: red('(session._putbackSeen || []).some((x) => /-end-\\d+$/.test(x)) ? [] : ', '') });
  ok(S(unread) === S([1, true, SAYS('1 message(s) are not given back (own-1-1)')]) && S(recorded) === S([null, false, SAYS(NONE)]), '②c its file cannot be read: the person\'s message that waited with the wrapper is said as lost, not the program\'s own row nor another conversation\'s; where the wrapper\'s record was read, that one gave it back', { unread, recorded });
  ok(S(unreadRed) === S([null, false, SAYS(NONE)]) && theirsRed[0] === 2 && recordedRed[1] === true, 'RED (the list not looked at; the program\'s row counted; that record not asked for): not a word; one too many; said as lost though it stands in the box', { unreadRed, theirsRed, recordedRed });
  // …and one whose program keeps no queue (OpenCode, Antigravity: every row there waits with the wrapper, and says so by `waits`); an older wrapper's row says nothing of it
  const waiting = (w) => { w.session._normalizer._queue = [{ id: 'q1-1', kind: 'user', msgId: 'm-e0', waits: true }, { id: 'q2-1', kind: 'peer', waits: true }, { id: 'q3-1', kind: 'user' }]; }, whole = told(NOT_READ, { first: waiting }), wholeRed = told(NOT_READ, { first: waiting, Door: red('waitsWithWrapper(r) && ', "typeof r.held === 'string' && ") });
  ok(S(whole) === S([1, true, SAYS('1 message(s) are not given back (q1-1)')]) && S(wholeRed) === S([null, false, SAYS(NONE)]), '②c the same where the program keeps no queue and all that waits is with the wrapper; RED (only a row that stands apart from the program\'s counted): not a word', { whole, wholeRed });
  const files = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-file-')); fs.writeFileSync(path.join(files, 'torn.json'), '{"left": {'); fs.mkdirSync(path.join(files, 'folder.json')); fs.writeFileSync(path.join(files, 'has.json'), S({ left: LEFT }));
  const onFile = (await Promise.all(['none', 'torn', 'folder', 'has'].map((n) => DOOR.leftOnFile(files, n)))).map((r) => r && (r.unread || r.dropId)); fs.rmSync(files, { recursive: true, force: true });
  ok(S(onFile) === S([null, 'SyntaxError', 'EISDIR', '5-end-0']), '②c its file is not there: nothing waited; it does not parse, or cannot be read: that is said, never taken for nothing', onFile);
  // ITS FOURTH ACT (row B-1c52): words that one program did not take, or gave back, whole however long; behind the run's end in the box of the one its conversation went on in
  { const w = world({}), LONG = 'x'.repeat(30000), knew = w.store.version; w.store.set(KEY, 'typed since'); const one = w.door.back(w.session, SID, [LONG, 'two']), stood = w.store.get(KEY); w.handle({ type: 'state-set', store: 'drafts', key: KEY, value: 'typed since, on', basedOn: knew }, { readyState: 1, send() { } }); w.store.flush(); const after = w.store.get(KEY), none = world({ storeUp: false }).door.back(w.session, SID, ['x']), nobody = w.door.back(null, SID, ['x']);
    ok(one === true && stood === `${LONG}\n\ntwo\n\ntyped since` && after === `${LONG}\n\ntwo\n\ntyped since, on` && none === false && nobody === false && !w.lines.some((l) => l.includes('two') || l.includes('xxx')), '②d the hand of the third mode lays words back: whole, the oldest first, in front of what was typed, also where a page saves its box as it knew it; no store, or no such run: it says so, and whoever asked keeps them; no word of them stands in the journal', { one, len: stood.length, after: after.slice(-30), none, nobody }); }
  // A PAGE THAT WAS AWAY AT THAT END saves its box as it knew it
  const away = ({ Door = DOOR, goesOn = false } = {}) => {
    const w = world({ Door }); that(w); w.store.set(KEY, 'half a line'); const knew = w.store.version; w.door.atEnd(w.session, SID, LEFT); w.activeSessions.delete(SID);
    if (goesOn) { w.activeSessions.set(NEXT, { id: NEXT }); w.door.goesOn(NEXT, SID); }
    w.handle({ type: 'state-set', store: 'drafts', key: KEY, value: 'half a line, and more', basedOn: knew }, { readyState: 1, send() { } }); w.store.flush(); return boxOf(w, goesOn ? NEXT : SID);
  };
  const MORE = 'typed before\n\nhalf a line, and more', late = [away(), away({ goesOn: true })], lateRed = [away({ Door: red("if (store && boxNow(store, id) === 'chat:' + id) keepBelt(", 'if (false) keepBelt(') }), away({ goesOn: true, Door: red('      beltsOf(store).delete(from);\n', '') })];
  ok(S(late) === S([MORE, MORE]), '②c a page that was away as the run ended saves its box behind that: what came back stays in front, in the ended run\'s box and in the one its conversation went on in', late);
  ok(lateRed[0] === 'half a line, and more' && lateRed[1] !== MORE, 'RED (the ended run\'s belt not kept; not let go as the box went on): they are written over; they stand there twice', lateRed);
  // A NEXT RUN WAS BEGUN BEFORE THE FILE WAS READ (it is read off the loop, up to two seconds): the box has gone on, and what waited goes after it
  const gap = (after = () => { }, Door = DOOR) => {
    const w = world({ Door }), n = { id: NEXT }, begins = (id, s, from) => { w.activeSessions.delete(from); w.activeSessions.set(id, s); w.door.goesOn(id, from); }; that(w); w.store.set(KEY, 'half a line');
    begins(NEXT, n, SID); after(w, begins); const f = w.door.atEnd(w.session, SID, LEFT);
    return { n: f && f.n, ended: boxOf(w, SID), next: boxOf(w, NEXT), third: boxOf(w, THIRD), belt: (n._putbackBelt || []).map((b) => b.prefix) };
  };
  const goes = (r, want) => S(r) === S({ n: 1, ended: null, next: null, third: null, belt: ['half a line\n\n'], ...want }), THERE = { next: ALL, belt: ['half a line\n\n', 'typed before\n\n'] };
  const next = gap(), nextRed = gap(undefined, red('const to = boxNow(store, id);', "const to = 'chat:' + id;")), beltRed = gap(undefined, red("land(to === 'chat:' + id ? session : activeSessions.get(to.slice(5)), to, d, store)", 'land(session, to, d, store)'));
  ok(goes(next, THERE), '②c the next run began first: the words stand in its box, in front of what went on there, and under its belt', next);
  ok(nextRed.next === 'half a line' && nextRed.ended !== null, 'RED (the ended run\'s own box): they stand under a run nobody shows', nextRed);
  ok(beltRed.next === ALL && beltRed.belt.length === 1, 'RED (the belt of the ended run): a page that had not seen them writes over them', beltRed);
  const third = gap((w, begins) => begins(THIRD, { id: THIRD }, NEXT)), again = (w) => w.activeSessions.set(SID, w.session), listed = gap(again), listedRed = gap(again, red("typeof store.goneTo === 'function' && !activeSessions.has(to.slice(5)) && (", "typeof store.goneTo === 'function' && ("));
  ok(goes(third, { third: ALL }), '②c …and where that one has ended too, they follow to the one after it', third);
  ok(listed.next === 'half a line' && (listed.ended || '').trimEnd() === 'typed before' && listedRed.next === ALL, '②c a run that is listed again keeps its own; RED (not asked): they go to the other', { listed, listedRed });
  // WHILE THE DRAFTS CANNOT BE READ (a folder stands where their file belongs), and then they can: the real store, held and lifted
  const lifts = async (act) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-unread-')), file = path.join(root, 'drafts.json'); fs.mkdirSync(file);
    const w = world({ filePath: file }), begins = () => { w.activeSessions.delete(SID); w.activeSessions.set(NEXT, { id: NEXT }); w.door.goesOn(NEXT, SID); }; that(w);
    const held = !!w.store.held(); act(w, begins); fs.rmdirSync(file); fs.writeFileSync(file, S({ version: 3, data: { [KEY]: 'half a line' } })); const lifted = await w.store._hold.again(); w.store._hold.stop();
    const out = { held, lifted: lifted === true && !w.store.held(), ended: (boxOf(w, SID) || '').trimEnd() || null, next: (boxOf(w, NEXT) || '').trimEnd() || null }; fs.rmSync(root, { recursive: true, force: true }); return out;
  };
  const isLift = (r, want) => S(r) === S({ held: true, lifted: true, ended: null, next: null, ...want });
  const alone = await lifts(unsaid1), thenNext = await lifts((w, begins) => { unsaid1(w); begins(); }), nextThen = await lifts((w, begins) => { begins(); unsaid1(w); });
  ok(isLift(alone, { ended: ALL }) && isLift(thenNext, { next: ALL }) && isLift(nextThen, { next: ALL }), '②c ended while the drafts cannot be read: once they can its words stand in its box, and in the next run\'s where one was begun meanwhile, before it or after', { alone, thenNext, nextThen });
  // the doors that end a run
  const wh = read('src/ws-handler.js'), ss = read('src/server/session-stdout.js'), br = read('src/server/boot-restore.js');
  ok(gateOf((wh.match(/reason: 'terminated', \.\.\.gaveBack\(waited\) \}/g) || []).length === 2 && (wh.match(/type: 'exited',[^\n]*reason: 'terminated'/g) || []).length === 2) && gateOf((ss.match(/\bgiveBackLeft\(/g) || []).length === 2)
    && gateOf((br.match(/create\(\{ getSyncStore, activeSessions \}\)\.atEnd\(/g) || []).length === 2) && gateOf((br.match(/if \(dm\.form === 'interactive' && widOf\(dm\)\) void require\('\.\/terminal-cards\.js'\)\.leftWaiting\([^\n]*\.atEnd\(/g) || []).length === 1) && gateOf((ss.match(/left: \(session, id\) => \{ void require\('\.\/terminal-cards\.js'\)\.leftWaiting\(session, id\)[^\n]*putback\.atEnd\(session, id, left, conv\); keepMark\(session, id\); if \(facts\) saysLeft\(session, id, facts\);/g) || []).length === 1) && gateOf((ss.match(/saysLeft\(session, id, \{ lost: true, unread: true \}\)/g) || []).length === 1) && gateOf((ss.match(/words: \(session, id\) => require\('\.\/interactive-hand\.js'\)\.takeOver\(session, \(texts\) => putback\.back\(session, id, texts, \{ once: true \}\)\)/g) || []).length === 1) && gateOf(/\.atEnd\(session, \(session\._metaUnread && session\._metaUnread\.id\) \|\| data\.sessionId, waited\)/.test(wh)) && verdictOf(/putback\.atEnd\(\{ backend \}, id, await PB\.leftOnFile\(BUFFERS_DIR, id\), claudeSessionId\);\n\s*boxGoesOver\(putback, id, backend, claudeSessionId\);/.test(br)),
    '②c every door that ends a run asks it: the program\'s own exit and the end of the re-attach tries, Terminate (both its ways), a socket found dead at the start and a second one of one conversation (driven: test-boot-probes-pairs); of the third mode, whose program has a list of its own, each end by its conversation\'s file, told to its pages behind the end, and what was on its way as the hub went down by the next hub (row B-1c52)');
}

// ── §3 THE CLIENT ──
console.log('§3 the client — the landing rule, the delta row, the belt (THE LOST-UPDATE RACE)');
/** The race: A types 'hello' and its 300 ms autosave goes out (basedOn V) — then the wrapper's record reaches the door
 *  BEFORE that set reaches the server (A's uplink is slow); A keeps typing ' world' (unsaved). */
async function race(opts = {}) {
  const w = world(opts);
  const A = w.client('A', { up: 40, down: 5 }), B = w.client('B', { up: 5, down: 5 });
  await A.init(); await B.init();
  A.type('hello'); A.autosaveNow();              // the set leaves A at t=0, basedOn 0 (lands at t=40)
  w.clock.at(10, () => w.feed(w.record('5-1', [row('q1', 'queued one')])));   // the put-back is written at t=10 (V1), reaches A at t=15
  w.clock.at(12, () => A.type(' world'));          // A keeps typing — the debounce never fires while it does
  w.clock.run();
  return { w, A, B, srv: w.store.get(KEY) };
}
{
  const r = await race();
  const want = 'queued one\n\nhello world';
  ok(r.A.ta.value === want && r.srv === want && r.B.ta.value === want, `③ THE RACE: an autosave in flight when the put-back lands — A, B and the server all hold «${want.replace(/\n/g, '⏎')}» (the prefix kept, every typed word kept)`, { A: r.A.ta.value, B: r.B.ta.value, srv: r.srv });
  const beltOp = r.w.log.find((o) => o.from && o.basedOn === 0);
  ok(gateOf(beltOp) && beltOp.value === 'queued one\n\nhello', '③ …the server BELT: A\'s stale set (basedOn 0 < the put-back\'s version) was stored as prefix + value', beltOp);
  ok(r.A.sets().length === 2 && r.A.sets()[1].d.value === want && r.B.sets().length === 0, '③ …the delta row landed the op on A at once (not held behind its pending set), and A saved ONCE — its box held unsaved words; B, idle, saved nothing', r.A.sets().map((e) => e.d.value));
  // CONTROLS: take away each fix and the put-back is lost
  const pre = await race({ arrival: PRE_FIX_ARRIVAL, belt: NO_BELT, handlerSrc: PRE_FIX_HANDLER });
  ok(!pre.A.ta.value.includes('queued one') && !pre.srv.includes('queued one'), `③ CONTROL: the pre-fix client + store (no delta row, no belt, an overwriting composer) LOSE the put-back — A «${pre.A.ta.value}», server «${pre.srv}»`, { A: pre.A.ta.value, srv: pre.srv });
  const noBelt = await race({ belt: NO_BELT });
  ok(gateOf(noBelt.srv.includes('queued one')) && verdictOf(noBelt.A.ta.value.includes('queued one')), `③ the client half alone converges here (A re-saves the landed prefix) — server «${noBelt.srv.replace(/\n/g, '⏎')}»`, { srv: noBelt.srv });
  const noRow = await race({ arrival: PRE_FIX_ARRIVAL });
  ok(gateOf(noRow.srv.includes('queued one')) && !noRow.A.ta.value.includes('queued one'), `③ CONTROL: without the delta row A's held op is DROPPED at its ack — the belt keeps it on the server («${noRow.srv.replace(/\n/g, '⏎')}») but A's box never shows it («${noRow.A.ta.value}»): both halves are needed`, { A: noRow.A.ta.value, srv: noRow.srv });
}
{
  // THE BELT ON ITS OWN: the typing client's tab closes right after its autosave left — it can never land or re-save
  const run = async (belt) => {
    const w = world({ belt });
    const A = w.client('A', { up: 40, down: 5 }), B = w.client('B');
    await A.init(); await B.init();
    A.type('typed, then the tab closed'); A.autosaveNow();
    w.clock.at(2, () => A.close());
    w.clock.at(10, () => w.feed(w.record('8-1', [row('q1', 'queued one')])));
    w.clock.run();
    return { srv: w.store.get(KEY), B: B.ta.value };
  };
  const r = await run(beltValue), n = await run(NO_BELT);
  ok(r.srv === 'queued one\n\ntyped, then the tab closed' && r.B === r.srv, '③ the BELT alone: the typing tab closed right after its autosave left — its stale set (basedOn below the put-back) keeps the prefix on the server and on every other client', r);
  ok(n.srv === 'typed, then the tab closed' && n.B === n.srv, '③ CONTROL: without the belt that set erases the put-back for good (nobody is left to re-save it)', n);
}
{
  // exactly ONE extra set: two composers, one with unsaved typing, one idle
  const w = world();
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  w.store.set(KEY, 'saved'); w.clock.run();
  A.type(' + unsaved');                          // A's box: 'saved + unsaved', not yet saved (the debounce is armed)
  A.ta.selectionStart = 2; A.ta.selectionEnd = 4;
  const setsBefore = A.sets().length + B.sets().length;
  w.feed(w.record('6-1', [row('q', 'back')]));
  w.clock.run();
  const extra = A.sets().length + B.sets().length - setsBefore;
  ok(extra === 1 && A.sets().at(-1).d.value === 'back\n\nsaved + unsaved' && w.store.get(KEY) === 'back\n\nsaved + unsaved' && B.ta.value === w.store.get(KEY), '③ two composers (one typing, one idle) ⇒ exactly ONE extra set, from the one with unsaved words: store = prefix + what it typed, and the idle one follows', { extra, srv: w.store.get(KEY), B: B.ta.value });
  ok(A.ta.selectionStart === 2 + 6 && A.ta.selectionEnd === 4 + 6 && A.timers.size === 0, '③ the caret moved by exactly the prefix; the armed autosave was cancelled (its save is the one above)');
  // no double prefix: the re-save (basedOn ≥ the put-back) is stored as-is
  ok((w.store.get(KEY).match(/back/g) || []).length === 1, '③ no double prefix: the composer\'s re-save is based on the put-back\'s version, so the belt leaves it as-is');
  // a snapshot / an op without prepended still overwrites (the old path) and a one-argument call keeps it
  w.store.set(KEY, 'hub wrote'); w.clock.run();
  ok(A.ta.value === 'hub wrote' && B.ta.value === 'hub wrote', '③ an ordinary op (no prepended) overwrites the box exactly as before');
  A.composer._draftSyncHandler('one argument');
  ok(A.ta.value === 'one argument', '③ the handler called with ONE argument (test-queue-steer\'s own pin) keeps the overwrite path');
  // while an edit is open the put-back lands on the STASH (the whole merged value), never the live box
  A.composer._editingQueueId = 'q7'; A.ta.value = 'the queued text being edited';
  w.feed(w.record('6-2', [row('q7', 'the queued text')])); w.clock.run();
  ok(A.ta.value === 'the queued text being edited' && A.composer._editDraftBefore === w.store.get(KEY) && verdictOf(w.store.get(KEY).startsWith('the queued text\n\n')), '③ while a queue edit is open the put-back lands on the edit\'s stash (restored when the edit ends), never over the rewrite');
}
{
  // a reconnecting client gets the op from the ring with `prepended` intact and prepends onto its own value
  const w = world();
  const A = w.client('A');
  await A.init();
  w.store.set(KEY, 'v0'); w.clock.run();
  const ringOp = (() => { w.feed(w.record('7-1', [row('q', 'ring')])); return w.store.getOpsSince(1).ops.find((o) => o.prepended); })();
  ok(gateOf(ringOp) && ringOp.prepended === 'ring\n\n'.length && ringOp.value === 'ring\n\nv0', '③ the op rides the store\'s ring whole — a state-resync replays it with `prepended` intact', ringOp);
}

// ── §4 THE NORMALIZERS ──
console.log('§4 the normalizers — ONE base method, the three envelopes');
{
  const { createMessageManager } = require('../src/normalizers.js');
  const { AcpMessageManager } = require('../src/acp-message-manager.js');
  const metaOps = (ops) => ops.filter((o) => o.op === 'meta' && o.subtype === 'queue-putback');
  const unknown = (mm) => mm.messages.filter((m) => m.noticeKind === 'unknown-record' || m.noticeKind === 'unknown-fields').length;
  // acp / agy: the undispatched active prompt — its chip CLEARED when the drain shifted it ("it ran"); the record says removed
  const a = new AcpMessageManager('putback-acp');
  const ops = []; a.onOp((o) => ops.push(o));
  a.processLive({ type: 'acp', kind: 'user', msgId: 'm-p1', content: [{ type: 'text', text: 'claimed, never dispatched' }] });
  a.processLive({ type: 'acp', kind: 'queue_changed', items: [{ id: 'q1', msgId: 'm-p1', preview: 'x', kind: 'user' }], verbs: ['remove', 'reorder', 'edit'] });
  a.processLive({ type: 'acp', kind: 'queue_changed', items: [], verbs: ['remove', 'reorder', 'edit'] });
  const bubble = a.messages.find((m) => m.role === 'user');
  const chipBefore = bubble && bubble.queueState;
  a.processLive({ ts: 'x', type: 'acp', kind: 'queue_dropped', dropId: '1-1', by: 'stop', turnId: 'p1', items: [{ id: 'p1', msgId: 'm-p1', ts: null, text: 'claimed, never dispatched', cut: false, attachments: [{ type: 'image', mime: 'image/png', name: null }] }], omitted: 0 });
  const m1 = metaOps(ops);
  ok(chipBefore === null && bubble.queueState === 'removed' && verdictOf(ops.some((o) => o.op === 'edit' && o.id === bubble.id && o.fields && o.fields.queueState === 'removed')), 'acp: the undispatched prompt\'s chip had CLEARED (= "it ran"); the record stamps it removed');
  ok(m1.length === 1 && S({ ...m1[0], op: undefined, subtype: undefined }) === S({ dropId: '1-1', n: 1, images: 1, others: 0, cut: 0, omitted: 0, started: 0 }) && unknown(a) === 0, 'acp: ONE `queue-putback` meta op {dropId, n, images, others, cut, omitted, started}, zero unknown-record cards', m1);
  const c = createMessageManager('codex', 'putback-codex');
  const cops = []; c.onOp((o) => cops.push(o));
  c.processLive({ timestamp: 'x', type: 'event_msg', payload: { type: 'queue_dropped', dropId: '2-1', by: 'stop', turnId: 't1', items: [{ id: 'a1', msgId: 'mm', ts: 1, text: 't'.repeat(20000), cut: true, attachments: [] }], omitted: 2 } });
  const m2 = metaOps(cops);
  ok(m2.length === 1 && m2[0].n === 1 && m2[0].cut === 1 && m2[0].omitted === 2 && unknown(c) === 0, 'codex: the event_msg envelope ⇒ ONE meta op with the facts, zero unknown-record / unknown-fields cards (the record-shape row is declared)', { m2, cards: c.messages.map((m) => m.noticeKind) });
  // the same record fed twice (the door's own idempotency key) toasts ONCE
  a.processLive({ ts: 'x', type: 'acp', kind: 'queue_dropped', dropId: '1-1', by: 'stop', turnId: 'p1', items: [{ id: 'p1', msgId: 'm-p1', ts: null, text: 'claimed, never dispatched', cut: false, attachments: [] }], omitted: 0 });
  ok(metaOps(ops).length === 1, 'the same record fed twice (one dropId) ⇒ still ONE meta op — one toast per Stop');
  // a malformed record from another wrapper version never throws inside the normalizer
  let threw = null; try { a.processLive({ type: 'acp', kind: 'queue_dropped', dropId: 'bad', items: [{ text: 1, attachments: 'x' }, null] }); c.processLive({ type: 'event_msg', payload: { type: 'queue_dropped', items: 7 } }); } catch (e) { threw = e; }
  ok(!threw && metaOps(ops).length === 1 && metaOps(cops).length === 1, 'a malformed record (no text, no dropId) is validated by the ONE extractor — no throw, no op');
  // a history convert emits nothing (live only) but still marks the bubble
  const h = new AcpMessageManager('putback-hist');
  const hops = []; h.onOp((o) => hops.push(o));
  await h.convertHistoryAsync([{ type: 'acp', kind: 'user', msgId: 'mh', content: [{ type: 'text', text: 'old' }] }, { type: 'acp', kind: 'queue_dropped', dropId: '3-1', items: [{ id: 'q', msgId: 'mh', text: 'old', attachments: [] }] }]);
  ok(hops.length === 0 && h.messages.find((m) => m.role === 'user').queueState === 'removed', 'a history convert emits NO op (the toast is live-only) and the rebuilt bubble still reads removed');
  const base = read('src/message-window.js');
  ok(gateOf(/_stampQueueChip\(\) \{ return false; \}/.test(base)) && verdictOf(/_processQueueDropped\(record, emit\) \{\n    const d = queueDroppedOf\(record\);/.test(base)), 'src/message-window.js: ONE base method validating through the ONE extractor, and a base _stampQueueChip (acp/codex override)');
  ok(gateOf(/case 'queue_dropped': return this\._processQueueDropped\(record, emit\);/.test(read('src/acp-message-manager.js'))) && verdictOf(/if \(type === 'queue_dropped'\) return this\._processQueueDropped\(event, emit\);/.test(read('src/codex-message-manager.js'))), 'acp and codex route the raw envelope to the base method (no second reader)');
  // claude (2.369.354): the wrapper's TOP-LEVEL records on the claude stream — the bubble the server fed live (the
  // adapter's userMsg) carries its msgId, the held row chips it, Stop's per-item result says removed, ONE toast
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js');
  const cl = createMessageManager('claude', 'putback-claude');
  const clops = []; cl.onOp((o) => clops.push(o));
  cl.processLive(new ClaudeCodeAdapter({ buffersDir: os.tmpdir() }).formatChatInput('held while a turn runs', 'm-cl1').userMsg);
  const VERBS = ['remove', 'reorder', 'edit'];
  cl.processLive({ type: 'queue_changed', items: [{ id: 'q1-9', msgId: 'm-cl1', preview: 'held while a turn runs', text: 'held while a turn runs', ts: 1, kind: 'user', from: null }], turn_id: null, verbs: VERBS });
  cl.processLive({ type: 'queued_input', msg_id: 'm-cl1', turn_id: null });
  const clb = cl.messages.find((m) => m.role === 'user');
  const queuedChip = clb && clb.queueState;
  cl.processLive({ type: 'queue_op_result', op: 'remove', id: 'q1-9', ok: true, msg_id: 'm-cl1', reason: 'stopped' });
  cl.processLive({ type: 'queue_dropped', dropId: '9-1', by: 'stop', turnId: null, items: [{ id: 'q1-9', msgId: 'm-cl1', ts: 1, text: 'held while a turn runs', cut: false, attachments: [] }], omitted: 0 });
  cl.processLive({ type: 'queue_changed', items: [], turn_id: null, verbs: VERBS });
  ok(gateOf(clb) && clb.webuiMsgId === 'm-cl1' && queuedChip === 'queued' && clb.queueState === 'removed' && metaOps(clops).length === 1 && metaOps(clops)[0].n === 1 && unknown(cl) === 0 && cl.queueState().length === 0 && S(cl.queueVerbsPublished()) === S(VERBS),
    'claude: the live bubble carries its msgId, the held row chips it queued, Stop\'s result marks it removed (the emptied republish leaves that alone), ONE meta op, zero unknown-record cards', { chip: queuedChip, now: clb && clb.queueState, metas: metaOps(clops), cards: cl.messages.map((m) => m.noticeKind) });
  ok(verdictOf(/case 'queue_dropped': return this\._processQueueDropped\(raw, emit\);/.test(read('src/message-manager.js'))), 'claude routes the raw top-level record to the base method too (no second reader)');
  // r14953 (item 5): a person's message the input that waits (a restart, a reconnect) could not hold — the wrapper refuses it at its
  // bound and puts it back by the same record, its cause «held»: the bubble the server drew marks removed, the ONE meta op carries the
  // cause to its own toast (a message never sent, never queued: no row, no per-item result)
  const ch = createMessageManager('claude', 'putback-held');
  const chops = []; ch.onOp((o) => chops.push(o));
  ch.processLive(new ClaudeCodeAdapter({ buffersDir: os.tmpdir() }).formatChatInput('past the held bound', 'm-held').userMsg);
  ch.processLive({ type: 'queue_dropped', dropId: '9-2', by: 'held', turnId: null, items: [{ id: '', msgId: 'm-held', ts: 1, text: 'past the held bound', cut: false, attachments: [] }], omitted: 0 });
  const chb = ch.messages.find((m) => m.role === 'user'), chm = metaOps(chops);
  ok(gateOf(chb) && chb.queueState === 'removed' && chm.length === 1 && chm[0].by === 'held' && chm[0].n === 1 && unknown(ch) === 0,
    'r14953 (item 5), claude: a message refused at the held bound — its put-back (by «held») marks the bubble removed, and its ONE meta op carries the cause to the toast', { chip: chb && chb.queueState, metas: chm, cards: ch.messages.map((m) => m.noticeKind).filter(Boolean) });
  // B-4f35: an answer or a command the agent did not take in has no text: the record carries its count alone, and it is said
  ch.processLive({ type: 'queue_dropped', dropId: '9-3', by: 'unread', turnId: null, items: [], omitted: 0, acts: 2 });
  ch.processLive({ type: 'queue_dropped', dropId: '9-5', by: 'exit', turnId: null, items: [], omitted: 0, acts: 1 });
  ch.processLive({ type: 'queue_dropped', dropId: '9-4', by: 'unread', turnId: null, items: [], omitted: 0, acts: 'x' });
  const act = metaOps(chops).slice(1);
  ok(act.length === 2 && act[0].by === 'unread' && act[0].acts === 2 && act[0].n === 0 && act[1].by === 'exit' && act[1].acts === 1 && unknown(ch) === 0, 'B-4f35, claude: a record with a count and no message ⇒ its ONE meta op carries the count, of an agent that lives and of one that has ended; a count that is none says nothing', { metas: act });
}

// ── §5 WIRING PINS ──
console.log('§5 wiring pins');
{
  const ss = read('src/server/session-stdout.js');
  ok(gateOf(/getSyncStore = \(\) => null \}\) \{/.test(ss)) && gateOf(/const putback = require\('\.\/queue-putback\.js'\)\.create\(\{ getSyncStore, activeSessions \}\);/.test(ss)) && gateOf(/const helpersFor = \(id\) => \(\{ \.\.\.stdoutHelpers, feedLive: \(s, m\) => \{ if \(putback\.onLiveRecord\(s, id, m\)\) keepMark\(s, id\); stdoutHelpers\.feedLive\(s, m\); (?:require\('\.\/conv-now\.js'\)\.sees\(id, s, m\); )?\} \}\);/.test(ss)) && verdictOf(/consumer\.attach\(session, id, ptyProcess, helpersFor\(id\)\);/.test(ss)), 'session-stdout: the door is built once (getSyncStore defaults to null for every other create() caller) and rides the ONE gate per attach, BEFORE the normalizer; what it gave back at an end goes into the run\'s own record at once');
  ok(verdictOf(/getSyncStore: \(name\) => \{ try \{ return getSyncStore\(name\); \} catch \{ return null; \} \}/.test(read('server.js'))), 'server.js hands session-stdout a LAZY drafts-store getter (the store is built later in boot)');
  const consumers = ['claude-stream-json', 'codex-events', 'acp-events'].map((f) => read(`src/server/stdout/${f}.js`));
  ok(verdictOf(consumers.every((s) => !/queue_dropped/.test(s))), 'no stdout consumer spells queue_dropped — the door sits at the gate, never in a parse block');
  const acp = read('data/bin/acp-wrapper.js'), agy = read('data/bin/agy-wrapper.js'), cx = read('data/bin/codex-chat-wrapper.js');
  const order = (s, results, dropped, republish) => { const i = s.search(results), j = s.search(dropped), k = s.search(republish); return i > 0 && j > i && k > j; };
  ok(verdictOf(order(acp, /for \(const q of dropped\) record\('queue_op_result', \{ op: 'remove'[^\n]*reason: 'stopped' \}\);/, /record\('queue_dropped', droppedRecordFor\(/, /\n      if \(activePrompt\) activePrompt\.cancelled = true;[^\n]*\n(?:      \/\/[^\n]*\n)+      if \(activePrompt\?\.dispatched\) \{\n        notify\('session\/cancel', [^\n]*\n        log\([^\n]*\n      \}\n      if \(dropped\.length\) publishQueue\(\);\n/)), 'acp-wrapper: per-item stopped results → ONE queue_dropped → the word to the agent → the emptied republish (the order law)');
  ok(verdictOf(order(agy, /for \(const q of dropped\) record\('queue_op_result', \{ op: 'remove'[^\n]*reason: 'stopped' \}\);/, /record\('queue_dropped', droppedRecordFor\(/, /\n      if \(dropped\.length\) publishQueue\(\);\n      for \(const q of dropped\) \{ peerBack\(q, /)), 'agy-wrapper: the same order (the republish, then the dropped peers back through peerBack — lane agy-peer-wake)');
  ok(verdictOf(order(cx, /emitTaskEvent\('queue_op_result', \{ op: 'remove', id, ok: true, msg_id: known\?\.msgId \|\| '', reason: 'stopped' \}\);/, /if \(putBack\.length\) emitTaskEvent\('queue_dropped', droppedRecordFor\(putBack,/, /await refreshQueue\(\{ timeoutMs: rpcBudget\(\) \}\);/)), 'codex-chat-wrapper: every result → ONE queue_dropped (after the latch) → the republish');
  ok(gateOf(/const theirs = \(q\) => !q\.opts\?\.peer && !q\.opts\?\.nudge && !q\.opts\?\.retry && !q\.opts\?\.silentQueue;/.test(acp)) && gateOf(/activePrompt && !activePrompt\.dispatched && !activePrompt\.cancelled && activePrompt\.blocks && theirs\(activePrompt\) \? \[activePrompt\] : \[\]/.test(acp)) && verdictOf(/dispatched: false, blocks, opts \}/.test(acp)), 'acp-wrapper: the person\'s rows only, and the UNDISPATCHED active prompt first (the claim carries its blocks + opts)');
  ok(gateOf(/const theirs = \(q\) => !q\.opts\?\.peer && !q\.opts\?\.nudge && !q\.opts\?\.retry && !q\.opts\?\.silentQueue && typeof q\.text === 'string';/.test(agy)) && gateOf(/activePrompt && !activePrompt\.dispatched && activePrompt\.cancelled !== 'stop' && theirs\(activePrompt\)/.test(agy)) && verdictOf(/dispatched: false, opts, text \}/.test(agy)), 'agy-wrapper: the same filter, the undispatched prompt first (the claim carries its text)');
  ok(verdictOf(/if \(known \? known\.kind !== 'peer' : !AGENT_ROW_CID\.test\(cid\)\) \{\n\s+putBack\.push\(/.test(cx)), 'codex-chat-wrapper: only deleted:true rows of the person — an INHERITED agent\'s row is judged by the wrapper\'s own cid convention');
  const minted = [...new Set([...cx.matchAll(/`([a-z]+)-\$\{process\.pid\}-\$\{nextId\+\+\}`/g)].map((m) => m[1]))].sort();   // 主开发 r15156: the convention is said ONCE, and holds every form the wrapper gives but the person's own `queued-`
  ok(cx.split('const AGENT_ROW_CID = /^(peer|notif|jump)-\\d+-\\d+$/;').length === 2 && verdictOf(JSON.stringify(minted) === JSON.stringify(['jump', 'notif', 'peer', 'queued'])), `codex-chat-wrapper: AGENT_ROW_CID names its three forms (peer-, notif-, jump-): every id form the wrapper gives but the person's own (${JSON.stringify(minted)})`);
  const cw = read('data/bin/chat-wrapper.js');
  ok(gateOf(order(cw, /for \(const q of dropped\) record\('queue_op_result', \{ op: 'remove', id: q\.id, ok: true, msg_id: q\.msgId, reason: 'stopped' \}\);/, /if \(putBack\.length \|\| keptIds\.length \|\| landedIds\.length\) \{\n\s+record\('queue_dropped', \{\n\s+\.\.\.droppedRecordFor\(/, /\n  if \(dropped\.length\) publishQueue\(\);\n  const dropWords = `interrupt: dropped/))
    && verdictOf(/if \(parsed\.type === 'control_request' && parsed\.request && parsed\.request\.subtype === 'interrupt'\) \{\n\s+handedAfterStop = true;\n\s+try \{ dropHeldForStop\(\); \} finally \{ handedAfterStop = false; \}\n\s+if \(!holdEarlyStop\(line\)\) stopGoes\(line\);/.test(cw))   /* r5172: the drop (memory) first, then the interrupt to the CLI */, 'chat-wrapper (2.369.354): per-item stopped results → ONE queue_dropped (since 2.369.361 it also says what became of each frame handed to the stopped turn — `keptIds` / `landedIds`, lane claude-steer-inject r2) → the emptied republish, all BEFORE the interrupt line goes on to the CLI');
  ok(verdictOf(/const putBack = dropped\.filter\(\(q\) => !q\.origin\);/.test(cw)), 'chat-wrapper: only the person\'s rows come back — a frame VibeSpace typed (webui_origin: auto-resume / dispatch) is dropped, never put into the composer');
  ok(!/'queue-cleared'/.test(acp) && !/send \$\{userDropped/.test(acp), 'acp-wrapper: the «send them again» queue-cleared notice is retired (the toast is the ONE notice on every harness)');
  const ws = read('src/ws-handler.js');
  ok(gateOf(/const \{ beltValue: putbackBelt \} = require\('\.\/queue-putback\.js'\);/.test(ws)) && verdictOf(/data\.store === 'drafts' && data\.key\.startsWith\('chat:'\) \? activeSessions\.get\(data\.key\.slice\(5\)\)\?\._putbackBelt \|\| endedBelt\(store, data\.key\.slice\(5\)\) : null;/.test(ws)), 'ws-handler: the belt reads the session\'s put-back memory, or that of a run that has ended, on a drafts chat:<id> set only');
  ok(verdictOf(/'codex:rollout:event\/queue_dropped': sh\(\['type', 'dropId', 'by', 'turnId', 'items', 'omitted'\]\)/.test(read('src/record-shape.js'))), 'record-shape: the codex queue_dropped row (no field-drift card on the routed event)');
  const view = read('src/lib/chat-view.js');
  ok(gateOf(/op\.subtype === 'queue-putback'/.test(view)) && gateOf(/showToast\(parts\.join\(' · '\), \{ duration: 6000 \}\)/.test(view)) && verdictOf(/setQueueOpResult\(op\.id, op\.ok !== false, op\.text \|\| '', op\.queueOp \|\| null\)/.test(view)), 'chat-view: the ONE toast for queue-putback; the queue result names its verb to the composer');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = ['Stop put {n} queued message(s) back into the input box', '{k} attached image(s) were not put back — attach them again', '{k} other attachment(s) were not put back — attach them again', '{m} message(s) came back shortened', '{k} more queued message(s) were too long to put back',
    '{k} picture(s) put back into the input box', '{k} picture(s) of a message without words were kept: they stand in the input box when you resume it'];   // row B-1e68
  ok(verdictOf(keys.every((k) => view.includes(`t('${k}'`) && zh.includes(`"${k}":`) && ja.includes(`"${k}":`))), 'the toast\'s strings go through t() with zh AND ja entries');
  const HELD_KEY = 'While the agent was restarting or reconnecting it could not hold {n} more message(s) — put back into the input box';
  ok(gateOf(view.includes("op.subtype === 'queue-putback' && (op.by === 'held' || op.by === 'full' || op.by === 'unread' || op.by === 'mode') && (op.n > 0 || op.acts > 0 || op.images > 0 || op.alone > 0 || op.others > 0)")) && verdictOf(view.includes(`t('${HELD_KEY}'`) && zh.includes(`"${HELD_KEY}":`) && ja.includes(`"${HELD_KEY}":`)),
    'r14953 (item 5): the held bound\'s put-back has its own toast (its cause, not a Stop\'s) through t() with zh AND ja entries');
  const UNREAD_KEY = 'The agent did not take in {n} message(s) — put back into the input box. If this goes on, end the conversation and resume it';
  ok(verdictOf(view.includes(`op.by === 'unread' ? t('${UNREAD_KEY}'`) && zh.includes(`"${UNREAD_KEY}":`) && ja.includes(`"${UNREAD_KEY}":`)), 'B-4f35: what an agent on another machine did not take in has its own sentence (what happened, what to do) through t() with zh AND ja entries');
  const ACTS_KEY = '{n} answer(s) or command(s) did not reach the agent. If this goes on, end the conversation and resume it', ONLY_KEY = 'A message that held only attachments did not reach the agent',
    LATE_KEY = 'The agent there was busy and more was sent to it than its machine keeps waiting. It still runs. What it did not take in comes back into the input box.', SHUT_KEY = 'The agent there no longer takes what is sent to it. It still runs, and what it says still arrives here. To go on, end the conversation and resume it.';
  const bar = read('src/lib/chat-status-bar.js'), shut = /^const INPUT_SHUT = \/([^/]+)\/, /m.exec(bar), late = /, INPUT_LATE = \/([^/]+)\/[,;]/.exec(bar);
  ok(verdictOf(view.includes(`t('${ACTS_KEY}', { n: op.acts })`) && [zh, ja].every((d) => d.includes(`"${ACTS_KEY}":`))), 'B-4f35: an answer or a command the agent did not take in is said by its count, through t() with zh AND ja entries');
  ok(verdictOf(view.includes(`if (!(op.n > 0) && (op.images > 0 || op.alone > 0 || op.others > 0)) said.push(t('${ONLY_KEY}'))`) && [zh, ja].every((d) => d.includes(`"${ONLY_KEY}":`))), 'B-4f35: a message of attachments alone has nothing to put back: that it did not arrive is said, through t() with zh AND ja entries');
  ok(gateOf(!!shut) && verdictOf(read('src/agentd/attach-cli.js').includes(`\`the program there ${shut && shut[1]} (`) && bar.includes(`INPUT_SHUT.test(String(err || '')) ? t('${SHUT_KEY}')`) && [zh, ja].every((d) => d.includes(`"${SHUT_KEY}":`))),
    'B-4f35: beside «reconnecting» the page says that case in its own words (never «nothing is lost»): it knows it by the very line the attach writes; zh AND ja entries');
  ok(gateOf(!!late) && verdictOf(read('src/agentd/attach-cli.js').includes(`'the program there ${late && late[1]}. It still runs'`) && bar.includes(`INPUT_LATE.test(String(err || '')) ? t('${LATE_KEY}')`) && [zh, ja].every((d) => d.includes(`"${LATE_KEY}":`))), 'B-4f35: …and one that was given more than its machine keeps waiting has its own: it is not said to have closed anything');
  // …and at a conversation's end: what of a message could not go back is said beside its words
  const exitPart = (src) => { const i = src.indexOf('  _sayEndPutBack(op) {\n'), k = src.indexOf('\n  }\n', i); return i < 0 || k < 0 || !src.includes("if (op.subtype === 'queue-putback' && op.by === 'exit') { this._endPutBack(op); return; }") || !src.includes("this._endPutBack(msg.putBack && typeof msg.putBack === 'object' ? msg.putBack : null, true);") ? '' : src.slice(i, k); };   // B-b79a: one method for the wrapper's record and the `exited` frame
  const lostSaid = (part) => part.includes("if (op.images > 0) said.push(t('{k} attached image(s) were not put back — attach them again', { k: op.images }));") && part.includes("if (op.others > 0) said.push(t('{k} other attachment(s) were not put back — attach them again', { k: op.others }));");
  ok(gateOf(!!exitPart(view)) && verdictOf(lostSaid(exitPart(view))), 'B-4f35: a message with a picture that comes back at a conversation\'s end: its words are back, and that the picture is not is said');
  const ENDED_ACTS = '{n} answer(s) or command(s) did not reach the agent: it had ended', endSaid = (part) => part.includes('if (said.length) showToast(') && part.includes(`if (op.acts > 0) said.push(t('${ENDED_ACTS}', { n: op.acts }));`) && part.includes(`if (!(op.n > 0) && (op.images > 0 || op.others > 0)) said.push(t('${ONLY_KEY}'));`);
  ok(verdictOf(endSaid(exitPart(view)) && [zh, ja].every((d) => d.includes(`"${ENDED_ACTS}":`))), 'B-4f35: …and an answer or a command that did not arrive before that end, or a message of attachments alone, is said there too, with no message beside it; zh AND ja entries');
  ok(!endSaid(exitPart(view).replace(/^ +if \(op\.acts.*$/gm, '')), 'RED (its line cut, in a copy): the count is gone without a word');
  ok(!lostSaid(exitPart(view).replace(/^ +if \(op\.(images|others).*$/gm, '')), 'RED (the release\'s branch, those two lines cut): the picture is gone without a word');
  ok(verdictOf(read('src/message-window.js').includes("...(['exit', 'held', 'full', 'unread', 'mode'].includes(d.by) ? { by: d.by } : {})")), 'src/message-window.js: the meta op carries the causes «held», «full», «unread» and «mode» as it carries «exit»');
  // B-b79a: a message whose mode the agent did not take: the conversation's own line says it, so the toast says only what did not come back with the words
  const heldPart = (src) => { const i = src.indexOf("    if (op.subtype === 'queue-putback' && (op.by === 'held'"), k = src.indexOf('\n    }\n', i); return i < 0 || k < 0 ? '' : src.slice(i, k + 6); };
  const toasts = (src, op) => { const out = []; new Function('op', 't', 'showToast', heldPart(src))({ subtype: 'queue-putback', n: 1, images: 0, others: 0, cut: 0, omitted: 0, acts: 0, ...op }, (s, v = {}) => s.replace(/\{(\w+)\}/g, (all, k) => String(v[k])), (s) => out.push(s)); return out; };
  const bare = view.replace("!(op.n > 0) || op.by === 'mode' ? []", '!(op.n > 0) ? []');
  ok(verdictOf(toasts(view, { by: 'held', plain: true })[0] === '1 message(s) could not go to the agent — put back into the input box' && view.includes("if (op.subtype === 'queue-putback' && op.by === 'refused') op = { ...op, by: 'held', plain: true };")), 'B-fea9: one that was refused for a rewind, a move or a file that was not stored: its sentence names no restart');
  ok(gateOf(toasts(view, { by: 'held' }).length === 1 && bare !== view) && verdictOf(JSON.stringify([toasts(view, { by: 'mode' }), toasts(view, { by: 'mode', images: 1 })]) === JSON.stringify([[], ['1 attached image(s) were not put back — attach them again']])), 'B-b79a: one whose mode the agent did not take makes no toast of its own, for the line in the conversation says it; a picture that did not come back with its words does');
  ok(toasts(bare, { by: 'mode' })[0].startsWith('While the agent was restarting'), 'RED: it is told as one that a restart could not hold');
  // row B-1e68: the pictures that came back are said as well: with a message that a waiting input could not hold, and with one without words at a conversation's end
  const BACK_LINE = "      if (op.back > 0) said.push(t('{k} picture(s) put back into the input box', { k: op.back }));   // row B-1e68: as many as stand in the box\n", noBack = view.replace(BACK_LINE, '');
  ok(gateOf(noBack !== view) && verdictOf(toasts(view, { by: 'full', back: 2, images: 1 })[0].endsWith(' · 2 picture(s) put back into the input box · 1 attached image(s) were not put back — attach them again') && toasts(view, { by: 'mode', back: 1 })[0] === '1 picture(s) put back into the input box'), 'row B-1e68: a message put back by a full or waiting input says how many of its pictures stand in the box, and how many do not', toasts(view, { by: 'full', back: 2, images: 1 }));
  ok(!toasts(noBack, { by: 'full', back: 2, images: 1 })[0].includes('2 picture(s)'), 'RED (that line cut): the pictures stand there, and nobody says so', toasts(noBack, { by: 'full', back: 2, images: 1 }));
  const endToast = (src, op) => { const out = []; new Function('t', 'showToast', `return { ${exitPart(src)}\n  } };`)((s, v = {}) => s.replace(/\{(\w+)\}/g, (all, k) => String(v[k])), (s) => out.push(s))._sayEndPutBack(op); return out.join(); };
  const ALONE = '1 picture(s) of a message without words were kept: they stand in the input box when you resume it', noAlone = view.replace(/^    if \(op\.alone > 0\) said\.push\(.*\n    else if /m, '    if ');
  ok(gateOf(noAlone !== view) && verdictOf(endToast(view, { n: 0, alone: 1 }) === ALONE && endToast(view, { n: 0, alone: 1, images: 1 }) === `${ALONE} · 1 attached image(s) were not put back — attach them again` && endToast(view, { n: 0, images: 1 }).startsWith('A message that held only attachments')), 'row B-1e68: a conversation ended while a picture without words waited: that it is kept is said, and never that it did not reach the agent', endToast(view, { n: 0, alone: 1 }));
  ok(!endToast(noAlone, { n: 0, alone: 1 }).includes('were kept'), 'RED (that line cut): nobody hears that the picture is there', endToast(noAlone, { n: 0, alone: 1 }));
  const FULL_KEY = 'Too much is waiting for the agent already — {n} message(s) put back into the input box';   // B-a134: the Codex wrapper's bound, its link may stand
  ok(gateOf(view.includes(`op.by === 'full' ? t('${FULL_KEY}'`)) && verdictOf(zh.includes(`"${FULL_KEY}":`) && ja.includes(`"${FULL_KEY}":`)), '…and «full» has its own toast, in both languages: nothing in it says that the agent restarts or reconnects');
}

// ── §6 CLAUDE, LIVE ──
console.log('§6 claude, live — the REAL chat-wrapper over a stand-in CLI, its stdout through the REAL door');
{
  // the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs): the measured stream-json turn shape — running → result →
  // idle per frame, a mid-turn frame queued and RUN after an interrupt (the 2.1.308 measurement, +27 ms)
  const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(20); } return fn(); };
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js');
  const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
  const runOne = async (wrapperPath, label) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-claude-'));
    const cap = path.join(dir, 'cli-got.jsonl');
    // a FILE, never `-e`: the wrapper appends the transport flags (--output-format …), which node would read as its own
    const w = spawn(process.execPath, [wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STUB_CAPTURE: cap, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
    const recs = []; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    const got = () => (fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
    const gotUser = (t) => got().some((f) => f.type === 'user' && JSON.stringify(f).includes(t));
    const turns = () => recs.filter((r) => r.type === 'system' && r.state === 'running').length;
    const inits = (from = 0) => recs.slice(from).filter((r) => r.type === 'system' && r.subtype === 'init').length;
    await until(() => fs.existsSync(path.join(dir, 's.json')));
    w.stdin.write(ad.formatChatInput('LONG-A the running turn', 'm-a').stdinPayload + '\n');
    // A's OWN init read first (主开发 r8918: the control red once under ~1100 suites — «turns 2»): the stand-in says 'running'
    // and THEN the turn's init, and the control's wait below reads the CLI's capture FILE, not this stream — A's init landing
    // after recsAtStop was counted as a turn the Stop let run
    await until(() => turns() >= 1 && inits() >= 1);
    w.stdin.write(ad.formatChatInput('B typed while A runs', 'm-b').stdinPayload + '\n');
    await until(() => recs.some((r) => r.type === 'queue_changed' && (r.items || []).length) || gotUser('B typed while A runs'), 2000);
    const heldBeforeStop = !gotUser('B typed while A runs');
    const stopLine = ad.formatInterrupt();
    const recsAtStop = recs.length;
    w.stdin.write(stopLine + '\n');
    await until(() => got().some((f) => f.type === 'control_request'));
    await sleep(400);   // anything that would run after the interrupt has run by now (the CLI's own: +27 ms)
    if (label === 'control') await until(() => inits(recsAtStop) >= 1, 5000);   // the control's run is a PRESENCE: waited for, bounded (the lane's is an absence: the window above)
    const after = recs.slice(recsAtStop).filter((r) => r.type !== '_stdin_ack');
    const out = { heldBeforeStop, bRan: gotUser('B typed while A runs'), turnsAfterStop: after.filter((r) => r.type === 'system' && r.subtype === 'init').length, after, recs };
    try { w.kill('SIGKILL'); } catch { }
    fs.rmSync(dir, { recursive: true, force: true });
    return out;
  };
  const r = await runOne(path.join(REPO, 'data/bin/chat-wrapper.js'), 'lane');
  const kinds = r.after.map((x) => x.type + (x.reason ? ':' + x.reason : ''));
  const iRes = kinds.indexOf('queue_op_result:stopped'), iDrop = kinds.indexOf('queue_dropped'), iEmpty = r.after.findIndex((x) => x.type === 'queue_changed' && !(x.items || []).length), iCtl = kinds.indexOf('control_response');
  ok(verdictOf(r.heldBeforeStop), '§6 a frame typed while a turn runs is HELD by the wrapper — the CLI never got it');
  ok(iRes >= 0 && iDrop > iRes && iEmpty > iDrop && iCtl > iEmpty, `§6 Stop: the stopped result → ONE queue_dropped → the emptied queue_changed, then the CLI answers the interrupt (${kinds.join(' · ')})`);
  ok(!r.bRan && r.turnsAfterStop === 0, '§6 NOTHING RUNS after Stop (the 2026-09-07 law) — the held frame never reached the CLI, no turn started', { bRan: r.bRan, turns: r.turnsAfterStop });
  // the wrapper's stdout through the REAL door into a REAL drafts store
  const store = new SyncStore('drafts', null, { clients: new Set() }, { saveDelay: 60000 });
  const door = DOOR.create({ getSyncStore: () => store, log: () => { } });
  const session = {};
  for (const rec of r.recs) door.onLiveRecord(session, 'claude-live', rec);
  ok(store.get('chat:claude-live') === 'B typed while A runs\n\n', '§6 …and the words come back: the REAL door writes the held text into the session\'s draft', store.get('chat:claude-live'));
  const drop = r.recs.find((x) => x.type === 'queue_dropped');
  ok(gateOf(drop) && drop.items.length === 1 && drop.items[0].msgId === 'm-b' && drop.items[0].text === 'B typed while A runs', '§6 the record names the bubble (msgId from the frame\'s webui_msg_id) and the full text', drop);
  // CONTROL — the same flow with the frame forwarded to the CLI mid-turn (the pre-.354 wrapper: no hold): it RUNS
  // after the interrupt, exactly what the 2.1.308 measurement saw. A copy of the wrapper with its hold switched off.
  const ctlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-claude-ctl-'));
  const cwSrc = read('data/bin/chat-wrapper.js');
  const ctlSrc = editAnchor(cwSrc, "if (!(turnBusy || cliOwesTurn || stopping) || !opensTurn(o)) { forwardUser(line, o, buffered); return; }", "{ forwardUser(line, o, buffered); return; }", "data/bin/chat-wrapper.js");
  fs.mkdirSync(path.join(ctlDir, 'data', 'bin'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'src'), path.join(ctlDir, 'src'));
  fs.writeFileSync(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'), ctlSrc);
  const c = await runOne(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'), 'control');
  ok(ctlSrc !== cwSrc && !c.heldBeforeStop && gateOf(c.bRan) && c.turnsAfterStop === 1, '§6 CONTROL: forwarded mid-turn (no hold), the frame RUNS right after the interrupt — the leg above can say no', { mutated: ctlSrc !== cwSrc, held: c.heldBeforeStop, ran: c.bRan, turns: c.turnsAfterStop });
  fs.rmSync(ctlDir, { recursive: true, force: true });
  // AN INIT SAID OUTSIDE A TURN opens nothing: a CLI (or a stand-in) that says `system/init` before its first input must
  // not wedge the gate — the first frame still reaches it. The turn start an init marks is only one said while the CLI's
  // last word was 'running' (a background task's notification turn has nothing else). CONTROL: a gate that starts a turn
  // on ANY init holds that first frame for ever.
  const bootOne = async (wrapperPath) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-claude-boot-'));
    const cap = path.join(dir, 'cli-got.jsonl');
    const w = spawn(process.execPath, [wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STUB_CAPTURE: cap, STAND_IN_BOOT_INIT: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
    let out = ''; w.stdout.setEncoding('utf8'); w.stdout.on('data', (d) => { out += d; });
    await until(() => /"subtype":"init"/.test(out));
    w.stdin.write(ad.formatChatInput('the first message after a boot init', 'm-boot').stdinPayload + '\n');
    const reached = await until(() => fs.existsSync(cap) && fs.readFileSync(cap, 'utf8').includes('the first message after a boot init'), 1500);
    try { w.kill('SIGKILL'); } catch { }
    fs.rmSync(dir, { recursive: true, force: true });
    return reached;
  };
  ok(verdictOf(await bootOne(path.join(REPO, 'data/bin/chat-wrapper.js'))), '§6 an init said BEFORE any input (no turn behind it) opens nothing — the first message reaches the CLI');
  const anyInitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-claude-anyinit-'));
  const anyInitSrc = editAnchor(cwSrc, "msg.subtype === 'init' && busyWord;", "msg.subtype === 'init';", "data/bin/chat-wrapper.js");
  fs.mkdirSync(path.join(anyInitDir, 'data', 'bin'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'src'), path.join(anyInitDir, 'src'));
  fs.writeFileSync(path.join(anyInitDir, 'data', 'bin', 'chat-wrapper.js'), anyInitSrc);
  ok(anyInitSrc !== cwSrc && !(await bootOne(path.join(anyInitDir, 'data', 'bin', 'chat-wrapper.js'))), '§6 CONTROL: a gate that starts a turn on ANY init holds that first message for ever — the leg above can say no');
  fs.rmSync(anyInitDir, { recursive: true, force: true });
}

// ── §6b THE NEXT LIFE'S FILE (B-5a4d — the coordinator's law 2026-11-20: what the next life needs to draw a person's held message
// is ON DISK before the page is told) ──
console.log('§6b claude, live — a held message, its edit, removal and hand-over are IN THE WRAPPER\'S FILE before they are said (a hub restarting at any instant draws them)');
{
  const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(10); } return fn(); };
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js');
  const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
  const SS = require('../src/session-store.js');
  const { createMessageManager } = require('../src/normalizers.js');
  const readFile = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
  const linesOf = (t) => t.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } });
  /** what a hub restarting NOW draws from the file: its own restore road (SessionMessages → the claude normalizer) */
  const rebuild = (dir, text) => { let sid = null; for (const x of linesOf(text)) if (x.type === 'system' && x.subtype === 'init' && x.session_id) { sid = x.session_id; break; }
    const mm = createMessageManager('claude', 'next-life'); mm.convertHistory(new SS.SessionMessages({ buffer: text, cwd: dir, claudeSessionId: sid, backend: 'claude' }, 'next-life', { buffersDir: dir }).raw());
    return { bubbles: mm.messages.filter((m) => m.role === 'user').map((m) => ({ text: (m.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(' ').slice(0, 60), chip: m.queueState || null })), queue: (mm._queue || []).map((it) => it.msgId) }; };
  const lifeOf = async (wrapperPath) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-next-life-'));
    const buf = path.join(dir, 's.buf');
    // the turn's tool ends only when its release file exists — never here: the turn outlives every step by construction, never a clock
    const w = spawn(process.execPath, [wrapperPath, buf, path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STAND_IN_RELEASE_FILE: path.join(dir, 'never-released'), VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
    const recs = []; let lb = '';
    // THE WITNESS: the file AS IT STANDS the moment a queue record is SAID — read in the same handler, before any other tick
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { continue; }
      if (/^(queued_input|queue_changed|queue_op_result|input_handover)$/.test(r.type)) r.__file = readFile(buf); recs.push(r); } });
    const say = (text, msgId) => w.stdin.write(ad.formatChatInput(text, msgId).stdinPayload + '\n');
    const op = (o) => w.stdin.write(JSON.stringify({ type: 'queue-op', ...o }) + '\n');
    const rowOf = (msgId) => { for (let k = recs.length - 1; k >= 0; k--) if (recs[k].type === 'queue_changed') { const it = (recs[k].items || []).find((x) => x.msgId === msgId); if (it) return it.id; } return null; };
    const fileHas = (text, pred) => linesOf(text).some(pred);
    await until(() => fs.existsSync(path.join(dir, 's.json')));
    say('TOOL-1 LONGER- a turn whose tool runs until the leg ends', 'm-a');
    await until(() => recs.some((r) => r.type === 'system' && r.state === 'running'));
    say('HELD-F the person held this', 'm-f'); say('HELD-G held, then removed', 'm-g');
    await until(() => recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-g'));
    const qiF = recs.find((r) => r.type === 'queued_input' && r.msg_id === 'm-f');
    const said = { copy: fileHas(qiF.__file, (x) => x.type === 'user' && x.webui_copy && x.msgId === 'm-f'), queueRecord: fileHas(qiF.__file, (x) => x.type === 'queue_changed' && (x.items || []).some((it) => it.msgId === 'm-f')) };
    await sleep(50);   // THE MADE RESTART: a hub that comes back 50 ms after the hold was said reads the file as it stands
    const at50 = rebuild(dir, readFile(buf));
    const nE = recs.length; op({ op: 'edit', id: rowOf('m-f'), text: 'HELD-F the person held this, then EDITED it' });
    await until(() => recs.slice(nE).some((r) => r.type === 'queue_op_result' && r.op === 'edit'));
    const edit = recs.slice(nE).find((r) => r.type === 'queue_op_result' && r.op === 'edit');
    const edited = !!edit && edit.ok && fileHas(edit.__file, (x) => x.type === 'user' && x.webui_copy && x.msgId === 'm-f' && JSON.stringify(x.message).includes('then EDITED it'));
    const editFacts = { result: edit ? { ok: edit.ok, reason: edit.reason || null, id: edit.id } : null, row: rowOf('m-f'),
      copiesInFile: edit ? linesOf(edit.__file).filter((x) => x.type === 'user' && x.webui_copy && x.msgId === 'm-f').map((x) => JSON.stringify(x.message).slice(0, 160)) : null };
    const nR = recs.length; op({ op: 'remove', id: rowOf('m-g') });
    await until(() => recs.slice(nR).some((r) => r.type === 'queue_changed' && !(r.items || []).some((it) => it.msgId === 'm-g')));
    const rem = recs.slice(nR).find((r) => r.type === 'queue_changed' && !(r.items || []).some((it) => it.msgId === 'm-g'));
    const lastQueue = rem ? linesOf(rem.__file).filter((y) => y.type === 'queue_changed').pop() : null;
    const removed = !!rem && fileHas(rem.__file, (x) => x.type === 'queue_op_result' && x.op === 'remove' && x.msg_id === 'm-g') && !!lastQueue && !(lastQueue.items || []).some((it) => it.msgId === 'm-g');
    const nH = recs.length; op({ op: 'steer', id: rowOf('m-f') });
    await until(() => recs.slice(nH).some((r) => r.type === 'input_handover' && r.state === 'handed'));
    const hand = recs.slice(nH).find((r) => r.type === 'input_handover' && r.state === 'handed');
    const handed = !!hand && fileHas(hand.__file, (x) => x.type === 'input_handover' && x.state === 'handed' && (x.msg_ids || []).includes('m-f'));
    try { w.kill('SIGKILL'); } catch { }
    fs.rmSync(dir, { recursive: true, force: true });
    return { said, at50, edited, editFacts, removed, handed };
  };
  const L = await lifeOf(path.join(REPO, 'data/bin/chat-wrapper.js'));
  ok(gateOf(L.said.copy) && verdictOf(L.said.queueRecord), '§6b the moment the HOLD is said (queued_input on stdout), the wrapper\'s FILE already holds the held copy AND the queue record naming it — the next life reads both', L.said);
  ok(gateOf(L.at50.bubbles.some((b) => /HELD-F/.test(b.text) && b.chip === 'queued')) && verdictOf(L.at50.queue.includes('m-f')), '§6b THE MADE RESTART at +50 ms after the hold: the restore\'s own rebuild of the file draws the held message ONCE, «Queued», and its strip row', L.at50);
  ok(gateOf(L.edited) && gateOf(L.removed) && verdictOf(L.handed), '§6b …and its EDIT (the copy\'s new words), a REMOVAL (the removal result and the queue without it) and its HAND-OVER (input_handover handed) are each in the file before they are said', { edited: L.edited, editFacts: L.editFacts, removed: L.removed, handed: L.handed });
  // RED CONTROL — its plant proven first: the one write-through set, spelled once; a wrapper whose queue records wait for the 2 s
  // timer (the base) says the hold with NOTHING of it in the file — the leg above can say no
  const cwSrc6b = read('data/bin/chat-wrapper.js');
  const PLANT = "const DURABLE_RECORDS = new Set(['queue_changed', 'queued_input', 'queue_op_result', 'queue_dropped', 'input_handover', 'queue_settle', 'rewind_out']);";
  ok(cwSrc6b.split(PLANT).length === 2, '§6b ANCHOR: the write-through set, spelled once (the control below plants there)');
  if (cwSrc6b.split(PLANT).length === 2) {
    const ctlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-next-life-ctl-'));
    fs.mkdirSync(path.join(ctlDir, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(ctlDir, 'src'));
    const TEE6 = "  if (msg && (msg.type === 'result' || (msg.type === 'system' && (msg.subtype === 'init' || msg.subtype === 'session_state_changed' || msg.subtype === 'compact_boundary')))) durable();\n";
    // B-cd4b (the wrapper's hold): the base is the timer ALONE — the said journal (every said line on disk before it is said) cut too
    const JOURNAL6 = "const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => persistNow(), say: log }) : null;";
    fs.writeFileSync(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'), anchored(anchored(anchored(cwSrc6b, PLANT, 'const DURABLE_RECORDS = new Set();', 'the queue records wait for the 2 s timer'), TEE6, '', 'a turn\'s start and end wait for the 2 s timer'), JOURNAL6, 'const JOURNAL = null;', 'the said journal cut'));
    const C = await lifeOf(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'));
    ok(!C.said.copy && !C.said.queueRecord && !C.at50.bubbles.some((b) => /HELD-F/.test(b.text)), 'MUTANT RED (the base\'s 2 s timer): the hold is said with neither the copy nor its queue record in the file — a hub restarting at +50 ms draws NO bubble and no strip row', { said: C.said, at50: C.at50 });
    fs.rmSync(ctlDir, { recursive: true, force: true });
  }
  // A TURN THAT STARTED OR ENDED (the coordinator's law 08:14Z): its init, its state words and its result are in the file the moment
  // they are said — a hub restarting then draws a running turn as running and an ended one as ended
  const turnOf = async (wrapperPath) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-turn-life-'));
    const buf = path.join(dir, 's.buf');
    const w = spawn(process.execPath, [wrapperPath, buf, path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
    const said = []; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { continue; }
      const kind = r.type === 'result' ? 'result' : r.type === 'system' && r.subtype === 'init' ? 'init' : r.type === 'system' && r.subtype === 'session_state_changed' ? 'state:' + r.state : null;
      if (kind) said.push({ kind, inFile: readFile(buf).includes(l) }); } });
    await until(() => fs.existsSync(path.join(dir, 's.json')));
    w.stdin.write(ad.formatChatInput('QUICK-T a turn that starts and ends', 'm-t').stdinPayload + '\n');
    await until(() => said.some((s) => s.kind === 'result'));
    await sleep(30);
    try { w.kill('SIGKILL'); } catch { }
    fs.rmSync(dir, { recursive: true, force: true });
    return said;
  };
  const T1 = await turnOf(path.join(REPO, 'data/bin/chat-wrapper.js'));
  ok(gateOf(T1.some((s) => s.kind === 'init')) && gateOf(T1.some((s) => s.kind === 'state:running')) && gateOf(T1.some((s) => s.kind === 'result')) && verdictOf(T1.every((s) => s.inFile)),
    '§6b a turn\'s START (its init, its «running» state word) and its END (its result) are each in the wrapper\'s file the moment they are said (since B-cd4b\'s said journal every said line is: test-wrapper-said-journal)', T1);
  const cwT = read('data/bin/chat-wrapper.js');
  const TEE = "  if (msg && (msg.type === 'result' || (msg.type === 'system' && (msg.subtype === 'init' || msg.subtype === 'session_state_changed' || msg.subtype === 'compact_boundary')))) durable();\n";
  ok(cwT.split(TEE).length === 2, '§6b ANCHOR: the tee\'s write-through of a turn\'s start and end, spelled once (the control below plants there)');
  if (cwT.split(TEE).length === 2) {
    const ctlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-putback-turn-life-ctl-'));
    fs.mkdirSync(path.join(ctlDir, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(ctlDir, 'src'));
    const JOURNALT = "const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => persistNow(), say: log }) : null;";   // B-cd4b: the timer ALONE
    fs.writeFileSync(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'), anchored(anchored(anchored(cwT, TEE, '', 'a turn\'s start and end wait for the 2 s timer'), PLANT, 'const DURABLE_RECORDS = new Set();', 'the queue records wait for the 2 s timer'), JOURNALT, 'const JOURNAL = null;', 'the said journal cut'));
    const T0 = await turnOf(path.join(ctlDir, 'data', 'bin', 'chat-wrapper.js'));
    ok(verdictOf(T0.some((s) => s.kind === 'result' && !s.inFile)), 'MUTANT RED (the timer alone): the turn\'s result is said with nothing of it in the file — a hub restarting then draws a turn with no end, the page «still working»', T0);
    fs.rmSync(ctlDir, { recursive: true, force: true });
  }
}

// ── §7 THE STARTED ROW (lane codex-interrupted-putback) ──
console.log('§7 the started row (codex: drained, then cut off by Stop)');
{
  // the shape: `started` rides only when true, in the record AND through the ONE extractor
  const rec = droppedRecordFor([{ id: 'qa', msgId: 'ma', text: 'queued', attachments: [] }, { id: 'qb', msgId: 'mb', text: 'it had started', started: true, attachments: [] }, { id: 'qc', msgId: 'mc', text: 'claim', started: 1 }], { dropId: '5-1', turnId: 'turn-3' });
  ok(rec.items.length === 3 && !('started' in rec.items[0]) && rec.items[1].started === true && !('started' in rec.items[2]), 'droppedRecordFor: `started: true` rides on its row only (absent elsewhere — the older shape unchanged; 1 is no boolean)', rec.items);
  const ex = queueDroppedOf({ type: 'event_msg', payload: { type: 'queue_dropped', ...rec } });
  ok(gateOf(ex) && ex.items[1].started === true && !('started' in ex.items[0]) && !('started' in ex.items[2]), 'queueDroppedOf: carries `started` through (true only)', ex && ex.items);
  // counted, merged
  const N = putbackNotice(rec);
  ok(N.n === 3 && N.started === 1, 'putbackNotice: the started row is one of the n that came back, and counted as started', N);
  ok(putbackNotice({ items: [{ text: '  ', started: true, attachments: [{ type: 'image' }] }] }).started === 0, 'putbackNotice: a started row with no text came back as no words ⇒ not counted as started (started ⊆ n)');
  const m = mergeDraft('draft', rec.items);
  ok(m.text === 'queued' + PUTBACK_SEP + 'it had started' + PUTBACK_SEP + 'claim' + PUTBACK_SEP + 'draft' && m.count === 3, 'mergeDraft: a started row merges like any row, in queue order (mergeDraft unchanged)', m);
  // THE RULE — by the turn's state
  ok(drainedWasStopped({ turnId: 'turn-3', stopTurnId: 'turn-3', ended: false }) === true, 'drainedWasStopped: its turn IS the one Stop interrupts and has not ended ⇒ stopped (put back)');
  ok(drainedWasStopped({ turnId: 'turn-2', stopTurnId: 'turn-2', ended: true }) === false, 'drainedWasStopped: its turn ENDED ⇒ it RAN to the end — stays gone');
  ok(drainedWasStopped({ turnId: 'turn-2', stopTurnId: 'turn-3', ended: false }) === false && drainedWasStopped({ turnId: 'turn-2', stopTurnId: null }) === false, 'drainedWasStopped: another turn is the one Stop interrupts (or none) ⇒ stays gone');
  ok(drainedWasStopped({ turnId: null, stopTurnId: null }) === false && drainedWasStopped({ turnId: '', stopTurnId: '' }) === false && drainedWasStopped() === false, 'drainedWasStopped: no witness (the turn was never named) ⇒ nothing proves it was stopped — stays gone');
  // RED CONTROL: the rule without its turn-state clause puts back a row that ran to completion (the leg above would red)
  const src = read('src/queue-putback.js');
  const cutRule = (txt) => { const a = txt.indexOf('function drainedWasStopped('); if (a < 0) return ''; const z = txt.indexOf('\n}\n', a); return z > a ? txt.slice(a, z + 2) : ''; };
  const pureRule = cutRule(src);
  const mutant = pureRule.replace(' && ended !== true', '');
  ok(mutant !== pureRule && new Function(mutant + '\nreturn drainedWasStopped;')()({ turnId: 'turn-2', stopTurnId: 'turn-2', ended: true }) === true, 'RED CONTROL: the rule without `ended` puts back a completed-turn row — the gone-stays-gone leg bites');
  const mutant2 = pureRule.replace(' && turnId === stopTurnId', '');
  ok(mutant2 !== pureRule && new Function(mutant2 + '\nreturn drainedWasStopped;')()({ turnId: 'turn-2', stopTurnId: 'turn-3', ended: false }) === true, 'RED CONTROL: the rule without the same-turn clause puts back a row of another turn');
  // the codex wrapper's twin: byte-identical, and the sweep reads the witness, judges after the loop, inside the latch
  const cx = read('data/bin/codex-chat-wrapper.js');
  const twin = cutRule(cx);
  ok(gateOf(twin) && twin === pureRule, `data/bin/codex-chat-wrapper.js: the inline drainedWasStopped twin is byte-identical to src/queue-putback.js (${twin.length} chars)`);
  ok(verdictOf(/if \(item\.type === 'userMessage'\) noteCidTurn\(item\.clientId \|\| item\.client_id, itemCtx\.turnId\);/.test(cx)), 'codex-chat-wrapper: the witness — every userMessage item names the turn its submission entered');
  const sweep = cx.slice(cx.indexOf('async function _clearQueueForStop()'), cx.indexOf('function interruptTurn('));
  const iDrain = sweep.indexOf('drained.push({ id, cid'), iJudge = sweep.indexOf('drainedWasStopped({ turnId: cidTurns.get(d.cid) || null, stopTurnId: stopTurn, ended: completedTurns.has(cidTurns.get(d.cid)) })'), iLatch = sweep.indexOf('} finally { queueSweepActive = false; }'), iRec = sweep.indexOf("if (putBack.length) emitTaskEvent('queue_dropped', droppedRecordFor(putBack,");
  ok(iDrain > 0 && iJudge > iDrain && iLatch > iJudge && iRec > iLatch, `codex-chat-wrapper: a drained row is held, judged by its turn AFTER the loop and INSIDE the latch, then the ONE record (${iDrain} < ${iJudge} < ${iLatch} < ${iRec})`);
  ok(gateOf(/reason: 'gone', started: true, detail: 'it had started and was stopped — put back', msg_id: d\.msgId/.test(sweep)) && gateOf(/putBack\.splice\(drained\[k\]\.at, 0, \{ \.\.\.drained\[k\]\.row, started: true \}\)/.test(sweep)) && verdictOf(/row: \(known \? known\.kind !== 'peer' : !AGENT_ROW_CID\.test\(cid\)\) \?/.test(sweep)), 'codex-chat-wrapper: its result stays honest (gone + started + the detail), its row joins in queue order, and only the person\'s row ever does (a drained peer stays gone)');
  // the normalizers: the chip names it, the card says it, the toast counts it — and nothing reads as an unknown field
  const { createMessageManager } = require('../src/normalizers.js');
  const c = createMessageManager('codex', 'putback-started');
  const ops = []; c.onOp((o) => ops.push(o));
  c.processLive({ timestamp: 'x', type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: 'mb', content: [{ type: 'input_text', text: 'it had started' }] } });
  c.processLive({ timestamp: 'x', type: 'event_msg', payload: { type: 'queue_op_result', op: 'remove', id: 'qb', ok: false, reason: 'gone', started: true, detail: 'it had started and was stopped — put back', msg_id: 'mb' } });
  c.processLive({ timestamp: 'x', type: 'event_msg', payload: { type: 'queue_dropped', ...rec } });
  const bubble = c.messages.find((x) => x.role === 'user');
  const meta = ops.filter((o) => o.op === 'meta' && o.subtype === 'queue-putback');
  const res = ops.find((o) => o.op === 'meta' && o.subtype === 'queue-result');
  const cards = c.messages.filter((x) => x.role === 'system').map((x) => x.content?.[0]?.text || '');
  ok(gateOf(bubble) && bubble.queueState === 'stopped' && verdictOf(ops.some((o) => o.op === 'edit' && o.fields && o.fields.queueState === 'stopped')), "codex: the started row's bubble reads 'stopped' (it reached the agent — 'Removed' would be false)", bubble && bubble.queueState);
  ok(meta.length === 1 && meta[0].n === 3 && meta[0].started === 1, 'codex: ONE queue-putback meta op, started counted', meta);
  ok(gateOf(res) && res.reason === 'gone' && gateOf(/had already started — Stop stopped it and put it back into the input box/.test(res.text || '')) && gateOf(cards.some((x) => /had already started/.test(x))) && !cards.some((x) => /it already ran/.test(x)), 'codex: the result and its card say it started and came back — never «it already ran»', { res, cards });
  ok(!c.messages.some((x) => /unknown/.test(String(x.noticeKind || ''))), 'codex: `started` (on the result, inside the record\'s items) raises no unknown-record / unknown-fields card (record-shape judges top-level keys)', c.messages.map((x) => x.noticeKind));
  const plain = createMessageManager('codex', 'putback-gone');
  plain.processLive({ timestamp: 'x', type: 'event_msg', payload: { type: 'queue_op_result', op: 'remove', id: 'qz', ok: false, reason: 'gone', msg_id: '' } });
  ok(verdictOf(plain.messages.some((x) => x.role === 'system' && /no longer queued — it already ran/.test(x.content?.[0]?.text || ''))), 'codex: a plain gone (it RAN) keeps its words');
  // the client: the toast clause + the chip words, through t() with zh and ja
  const view = read('src/lib/chat-view.js'), rend = read('src/lib/chat-renderers.js');
  ok(verdictOf(/\(op\.started > 0 \? t\(', \{n\} had already started and was stopped — put back too', \{ n: op\.started \}\) : ''\)/.test(view)), 'chat-view: the toast adds the started clause only when started > 0');
  ok(gateOf(/state !== 'removed' && state !== 'stopped'(?: && state !== '[a-z]+')*\) return null;/.test(rend)) && verdictOf(/state === 'stopped' \? t\('Started, then stopped'\)/.test(rend)), "chat-renderers: the chip has a 'stopped' state with its own words");
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [', {n} had already started and was stopped — put back too', 'Started, then stopped', 'It had already started when Stop cut it off — its words are back in the input box'];
  ok(verdictOf(keys.every((k) => (view + rend).includes(`t('${k}'`) && zh.includes(`"${k}":`) && ja.includes(`"${k}":`))), 'the three new strings go through t() with zh AND ja entries');
}

// ── §8 THE DRAFT LANDING (lane draft-focus-guard) ──
console.log('§8 the draft landing — a draft another client saved never replaces what you are typing (B-b0fa)');
// the 2.369.354 verdict, as landDraft's shape (CONTROL): a put-back prepends, everything else replaces
const BASE_354_LAND = (o) => (o && Number.isSafeInteger(o.prepended) && o.prepended > 0 ? landDraft(o) : { act: 'replace', why: 'free', value: typeof o.incoming === 'string' ? o.incoming : '' });
const keeps = (whole, part) => { let i = 0; for (const ch of whole) if (i < part.length && ch === part[i]) i++; return i === part.length; };
{
  const ROWS = [
    ['the report: A focused mid-typing, B\'s autosave «oko…k» arrives', { focused: true, dirty: true, current: '好，退款那条也改成同样的策略', incoming: 'oko…k' }, 'hold', 'focused'],
    ['the verifier: B focused, «x» typed and not saved yet, A\'s «hel» arrives', { focused: true, dirty: true, current: 'x', incoming: 'hel' }, 'hold', 'focused'],
    ['…the same box unfocused, «x» still unsaved', { focused: false, dirty: true, current: 'x', incoming: 'hel' }, 'hold', 'typing'],
    ['focused, nothing unsaved (a pause past the autosave)', { focused: true, dirty: false, current: 'saved words', incoming: 'other words' }, 'hold', 'focused'],
    ['focused, an empty box', { focused: true, current: '', incoming: 'from B' }, 'hold', 'focused'],
    ['unfocused and clean — as before the rule', { focused: false, dirty: false, current: 'old', incoming: 'new' }, 'replace', 'free'],
    ['unfocused and clean, a clear from another client (it sent)', { current: 'sent elsewhere', incoming: '' }, 'replace', 'free'],
    ['the value equals the box', { focused: true, dirty: true, current: 'same', incoming: 'same' }, 'drop', 'same'],
    ['re-judge: the store no longer holds it (this client saved since)', { held: true, stored: 'x', current: 'x', incoming: 'hel', taken: '' }, 'drop', 'superseded'],
    ['re-judge at the blur, the box empty', { held: true, stored: 'from B', current: '', incoming: 'from B', taken: 'old' }, 'replace', 'free'],
    ['re-judge at the blur, words typed here it would delete', { held: true, stored: 'other words', current: 'my words', incoming: 'other words', taken: '' }, 'hold', 'typed-here'],
    ['re-judge at the blur, the other client CONTINUED the words', { held: true, stored: 'hello world', current: 'hello', incoming: 'hello world', taken: '' }, 'replace', 'free'],
    ['re-judge at the blur, the box shows what it took from the store', { held: true, stored: '', current: 'shared', incoming: '', taken: 'shared' }, 'replace', 'free'],
    ['re-judge, the box still focused', { held: true, stored: 'v', focused: true, current: '', incoming: 'v', taken: '' }, 'hold', 'focused'],
    ['the put-back, focused mid-typing', { focused: true, dirty: true, current: 'typing', incoming: 'Q\n\nold', prepended: 3, selStart: 6, selEnd: 6 }, 'replace', 'putback'],
  ];
  for (const [name, input, act, why] of ROWS) { const v = landDraft(input); ok(v.act === act && v.why === why, `landDraft: ${name} ⇒ ${act} (${why})`, v); }
  const pb = landDraft(ROWS.at(-1)[1]);
  ok(pb.value === 'Q\n\ntyping' && pb.selStart === 9 && pb.selEnd === 9 && pb.save === true, 'landDraft: the put-back row IS landDraftPrepend (prefix + live box, caret moved, saved once — it differs from the op)', pb);
  const strs = ['', 'mine', 'mine and more', 'theirs'];
  const bad = [], whys = [];
  let n = 0;
  for (const focused of [false, true]) for (const dirty of [false, true]) for (const held of [false, true]) for (const current of strs) for (const incoming of strs)
    for (const stored of [incoming, 'elsewhere']) for (const taken of [current, '']) for (const prepended of [undefined, 0, 2]) {
      const v = landDraft({ focused, dirty, held, current, incoming, stored, taken, prepended });
      n++; if (!whys.includes(v.why)) whys.push(v.why);
      const putback = prepended > 0;
      if (!putback && (focused || dirty) && v.act === 'replace') bad.push(['a focused or typing box replaced', { focused, dirty, current, incoming }]);
      if (putback && !(v.act === 'replace' && v.value === incoming.slice(0, 2) + current)) bad.push(['a put-back that is not prefix + the live box', { current, incoming, v }]);
      if (!putback && v.act === 'replace' && v.value !== incoming) bad.push(['a replace that is not the value', { current, incoming, v }]);
      if (!putback && held && v.act === 'replace' && current !== '' && current !== taken && !keeps(incoming, current)) bad.push(['a held value deleted words typed here', { current, incoming, taken }]);
      if (v.why === 'superseded' && !(held && stored !== incoming)) bad.push(['superseded outside a re-judge', { held, stored, incoming }]);
      if (v.act !== 'replace' && 'value' in v) bad.push(['a hold / drop carries a value', v]);
    }
  ok(bad.length === 0, `landDraft over ${n} combinations: a focused or typing box is never replaced, a put-back is prefix + the live box, a replace is the value, a held value never deletes words typed here`, bad.slice(0, 3));
  ok(S(whys.slice().sort()) === S(DRAFT_LANDING_TABLE.map((r) => r.why).sort()) && DRAFT_LANDING_TABLE.length === 7 && verdictOf(DRAFT_LANDING_TABLE.every((r) => ['replace', 'hold', 'drop'].includes(r.act) && r.when && r.then)), 'DRAFT_LANDING_TABLE: its seven rows are exactly the verdicts the grid reaches (replace / hold / drop, each with when + then)', whys);
  ok(BASE_354_LAND(ROWS[0][1]).act === 'replace' && BASE_354_LAND(ROWS[1][1]).act === 'replace', 'RED CONTROL (PURE): the 2.369.354 rule replaces the report\'s focused, typing box and the verifier\'s');
}
// two composers on one conversation over the §3 world: the real StateSync + ws cases + the landing block + the autosave callback
const frameTypes = (...cs) => [...new Set(cs.flatMap((c) => c.events.map((e) => (e.kind === 'sent' ? 'sent:' : '') + e.d.type)))].sort();
async function verifierRun(opts = {}) {
  const w = world(opts);
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  A.focus(); B.focus();
  w.clock.at(0, () => A.key('h')); w.clock.at(40, () => A.key('e')); w.clock.at(80, () => A.key('l'));   // A's «hel» is saved at 380
  w.clock.at(200, () => B.key('x'));                                                                      // B's «x» is due at 500
  w.clock.run();
  return { w, A, B, srv: w.store.get(KEY) };
}
{
  const r = await verifierRun();
  ok(r.A.ta.value === 'hel' && r.B.ta.value === 'x', `⑧ the verifier's case: B focused with «x» unsaved when A's «hel» arrives — each box keeps what was typed in it (A «${r.A.ta.value}», B «${r.B.ta.value}»)`, { A: r.A.ta.value, B: r.B.ta.value });
  ok(S(r.B.sentValues()) === S(['x']) && S(r.A.sentValues()) === S(['hel']) && r.srv === 'x', '⑧ …B\'s autosave saved «x» — never a value it did not type — and the store holds the last save', { A: r.A.sentValues(), B: r.B.sentValues(), srv: r.srv });
  ok(r.B.composer._heldDraft === null && r.A.composer._heldDraft === 'x', '⑧ …B\'s own save SUPERSEDED the «hel» it held; A, still focused, holds «x» (not dropped: the store has it)', { A: r.A.composer._heldDraft, B: r.B.composer._heldDraft });
  r.A.blur(); r.w.clock.run();
  ok(r.A.ta.value === 'hel' && r.A.composer._heldDraft === 'x' && r.A.sentValues().length === 1, '⑧ …A blurs: «hel» was typed here and «x» does not keep it ⇒ still held, nothing sent (typed words are never deleted by a held draft)', { A: r.A.ta.value, held: r.A.composer._heldDraft });
  ok(S(frameTypes(r.A, r.B)) === S(['sent:state-set', 'state-ack', 'state-sync']), '⑧ …no new frame: holding, re-judging and superseding use the store\'s own set / sync / ack', frameTypes(r.A, r.B));
  const base = await verifierRun({ handlerSrc: BASE_354_HANDLER, timerSrc: BASE_354_TIMER });
  ok(base.B.ta.value === 'hel' && gateOf(base.B.sentValues().includes('hel')) && base.srv === 'hel' && !base.A.ta.value.includes('x') && !base.B.ta.value.includes('x'), `⑧ RED CONTROL (the 2.369.354 composer): B's focused box became «${base.B.ta.value}», its own pending autosave then SAVED «hel» — «x» lost on both sides (server «${base.srv}»)`, { A: base.A.ta.value, B: base.B.ta.value, Bsent: base.B.sentValues(), srv: base.srv });
}
// row B-fea9: the page that sent a message keeps its words in the store while it waits; every page of the conversation, a reload too, has its bubble by then
const WAITROW = [{ msgId: 'm1', text: 'one' }], LONGROW = [{ msgId: 'm1', text: 'o'.repeat(20000), cut: true }];
async function waitsRun(how, { value = 'one', ...opts } = {}) {
  const w = world(opts), B = w.client('B'), says = [], note = () => says.push(B.ta.value); await B.init(); const ci = B.composer, sets = (v) => { w.store.set(KEY, v); w.clock.run(); };
  how({ w, B, ci, sets, note, at: (rows, o) => ci.waitingHere?.(rows, o), value }); w.clock.run(); note(); return { says: says.join('|'), store: w.store.get(KEY) || '', sent: B.sentValues().length };
}
{
  const goes = ({ ci, sets, note, at }) => { sets('one'); at(WAITROW); note(); at(undefined, { went: 'm1' }); note(); sets(''); at([]); };
  const a = await waitsRun(goes), late = await waitsRun(({ sets, note, at }) => { at(WAITROW); sets('one'); note(); at([]); }), red = await waitsRun(goes, { waitsSrc: '' });
  ok(S(a) === S({ says: '||', store: '', sent: 0 }), '⑨ a reload inside the wait: the words that stand in the chat do not stand in the box, not while they wait and not once they went; the box writes nothing for that', a);
  ok(S(late) === S({ says: '|one', store: 'one', sent: 0 }), '⑨ …nor where the store tells them later than the list; and a message that came back to nobody shows in the box again', late);
  ok(red.says === 'one|one|', 'RED CONTROL (the box shows what the store holds): the words stand twice, one Enter from a second send', red);
  const focus = await waitsRun(({ w, B, sets, note, at }) => { B.focus(); at(WAITROW); sets('one'); note(); B.blur(); w.clock.run(); }), long = await waitsRun(({ sets, note, at }) => { sets('o'.repeat(20001)); at(LONGROW); note(); });
  ok(focus.says === '|' && long.says === '|', '⑨ …nor when a box that held the draft lets go of it, nor for a message whose row has only its beginning', { focus, long: long.says.length });
  const typed = await waitsRun(({ w, B, note, at }) => { B.focus(); B.type('one').fire(); w.clock.run(); at(WAITROW); note(); }), other = await waitsRun(({ sets, note, at }) => { sets('one more'); at(WAITROW); note(); });
  ok(typed.says === 'one|one' && other.says === 'one more|one more', '⑨ the same words typed here once more stay, and so does a draft that only begins like it', { typed, other });
  // …and once the first of them went the hub empties the store where it still holds exactly those words: `went`
  const again = ({ w, B, note, at }) => { B.type('one').fire(); w.clock.run(); B.composer._draftTimer = null; at(WAITROW); note(); at(undefined, { went: 'm1' }); w.door.wentOff(SID, 'one'); w.clock.run(); };
  const shows = (used, back) => ({ w, B, sets, note }) => { sets('one'); if (used) B.focus(); note(); w.door.wentOff(SID, 'one'); if (back) w.feed(w.record('hub-9', [{ id: '', msgId: 'm1', ts: 1, text: 'one', cut: false, attachments: [] }])); w.clock.run(); };
  const KEEPS = 'if (op && op.went && !value && box && box.length === op.went.chars && box.startsWith(op.went.head)) {', redOf = { handlerSrc: anchored(HANDLER, KEEPS, 'if (false) {', 'the box that keeps what was typed') };
  const kept = await waitsRun(again), taken = await waitsRun(shows(false)), redAgain = await waitsRun(again, redOf), used = await waitsRun(shows(true, true)), blind = (o) => landDraft({ ...o, ...(o.prepended ? { current: `~${o.current}` } : {}) }), redUsed = await waitsRun(shows(true, true), { ...redOf, land: blind });
  ok(S(kept) === S({ says: 'one|one', store: 'one', sent: 2 }) && S(taken) === S({ says: 'one|', store: '', sent: 0 }), '⑨ the same short words typed again on purpose stay in the box that wrote them, and are saved once more; a box that only showed the store is emptied with it', { kept, taken });
  ok(used.says.trim() === 'one|one' && used.store.trim() === 'one', '⑨ …though somebody is about to write in it: the hub gives the message back a moment later, and it stands there once', used);
  ok(redUsed.says.trim() !== 'one|one', 'RED CONTROL (a box in use holds on to them): they stand there twice, one Enter from a doubled message', redUsed);
  const twice = (handlerSrc) => waitsRun(({ w, B, sets, note }) => { sets('one'); B.ta.value = 'one'; B.composer._draftTaken = ''; note(); w.feed(w.record('hub-7', [{ id: '', msgId: 'm1', ts: 1, text: 'one', cut: false, attachments: [] }])); }, handlerSrc), had = await twice(), redHad = await twice({ land: blind });
  ok(had.says.trim() === 'one|one' && had.store.trim() === 'one', '⑨ a page that put the words into its box itself, away from the hub, does not get them a second time, and the store is set right', had);
  ok(redHad.says.trim() !== 'one|one', 'RED CONTROL (the box is not looked at): they stand there twice', redHad);
  const elsewhere = await waitsRun(({ w, B, sets, note }) => { B.focus(); B.type('half a').fire(); w.clock.run(); B.composer._draftTimer = null; sets('half a line, whole'); note(); w.door.wentOff(SID, 'half a line, whole'); });
  ok(elsewhere.sent === 1 && elsewhere.store === '', '⑨ a box in use that holds other words of its own writes nothing back as a message goes', elsewhere);
  const again2 = await waitsRun(({ w, B, note, at }) => { w.feed(w.record('hub-8', [{ id: '', msgId: 'm1', ts: 1, text: 'one', cut: false, attachments: [] }])); w.clock.run(); note(); w.store.set(KEY, 'one'); w.clock.run(); at(WAITROW); note(); w.door.wentOff(SID, 'one'); });
  ok(again2.says.split('|').map((x) => x.trim()).join('|') === 'one||' && again2.store === '' && again2.sent === 0, '⑨ words that came back into it, and were sent again on another page, are the store\'s: hidden while they wait, gone once they went', again2);
  ok(redAgain.says === 'one|' && redAgain.store === '', 'RED CONTROL (every box follows the store): the second «one» is taken out of the box it was typed in', redAgain);
  const cutTold = await waitsRun(({ sets, note, at }) => { sets('o'.repeat(20001)); at([{ ...LONGROW[0], chars: 30000 }]); note(); }), off = await waitsRun(({ sets, note, at }) => { sets('one'); at(WAITROW); note(); at([], { off: ['m1'] }); note(); });
  ok(cutTold.says.length === 40003 && off.says === '||', '⑨ a draft that shares only the beginning of a very long one is not hidden for it; and the words of one that the list says went do not show again in that step', { cut: cutTold.says.length, off });
}
{ // several that come back to the page that sent them, one by one: a Stop refuses the oldest first, an attach names the newest first
  const a0 = ci.indexOf('  _amongThoseBack('), SRC = ci.slice(a0, ci.indexOf('\n  }\n', a0) + 4), run = (src, ids, box = '', touch = null) => {
    const c = { _textarea: { selectionStart: box.length, selectionEnd: box.length }, among: new Function('PUTBACK_SEP', `return { ${src} }._amongThoseBack;`)('\n\n') }; let v = box;
    for (const [k, id] of ids.entries()) { const text = { 1: 'one', 2: 'two', 3: 'three' }[id[0]], r = c.among(v, id, text); v = r ? r.value : v ? `${text}\n\n${v}` : text; c._textarea.selectionStart = c._textarea.selectionEnd = r ? r.selEnd : v.length; if (touch && !k) v = touch(v); } return `${v.replaceAll('\n\n', ' / ')} @${v.length - c._textarea.selectionEnd}`;
  };
  const UP = ['1-a', '2-b', '3-c'], DOWN = [...UP].reverse(), got = [run(SRC, UP), run(SRC, DOWN), run(SRC, UP, 'typed'), run(SRC, DOWN, 'typed'), run(SRC, UP.slice(0, 2), '', (v) => v + '!')], red = run(anchored(SRC, 'let i = list.length; while (i > 0 && sentAt(list[i - 1].id) > sentAt(id)) i--;', 'const i = 0;', 'the newest in front'), UP);
  ok(S(got.map((x) => x.split(' @')[0])) === S(['one / two / three', 'one / two / three', 'one / two / three / typed', 'one / two / three / typed', 'two / one!']) && got.slice(0, 4).every((x) => x.endsWith('@0')), '⑨ they stand in the order they were sent, whichever comes back first, in front of what was typed since, and the caret stays behind all of it; words a person has changed meanwhile are the person\'s, and the next one comes in front of them', got);
  ok(red.startsWith('three / two / one'), 'RED CONTROL (each in front of the last): they stand the wrong way round', red);
}
async function interleave(gap, opts = {}) {
  const w = world(opts);
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  A.focus(); B.focus();
  for (let i = 0; i < 8; i++) { w.clock.at(i * 2 * gap, () => A.key('a')); w.clock.at(i * 2 * gap + gap, () => B.key('b')); }
  w.clock.run();
  const kept = (A.ta.value.match(/a/g) || []).length + (B.ta.value.match(/b/g) || []).length;
  const own = (c, ch) => c.sentValues().every((v) => v === ch.repeat(v.length));
  return { A, B, kept, lost: 16 - kept, ownOnly: own(A, 'a') && own(B, 'b'), srv: w.store.get(KEY), saves: A.sets().length + B.sets().length };
}
for (const gap of [120, 200]) {
  const r = await interleave(gap), base = await interleave(gap, { handlerSrc: BASE_354_HANDLER, timerSrc: BASE_354_TIMER });
  ok(r.A.ta.value === 'aaaaaaaa' && r.B.ta.value === 'bbbbbbbb' && r.lost === 0 && verdictOf(r.ownOnly), `⑧ a×8 / b×8 interleaved every ${gap} ms, both boxes focused (${r.saves} autosaves): 0 of 16 characters lost — each box holds exactly its own typing, each client saved only what it typed`, { A: r.A.ta.value, B: r.B.ta.value, sent: [r.A.sentValues(), r.B.sentValues()] });
  ok(base.lost > 0 && !base.ownOnly, `⑧ RED CONTROL (2.369.354) at ${gap} ms: ${base.lost} of 16 characters lost (A «${base.A.ta.value}», B «${base.B.ta.value}»), a client saved the other's characters`, { A: base.A.ta.value, B: base.B.ta.value, sent: [base.A.sentValues(), base.B.sentValues()] });
}
{
  // A blurs with an EMPTY box ⇒ the remote draft lands; nothing is sent by the landing
  const w = world();
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  A.focus(); B.focus();
  w.clock.at(0, () => B.key('draft typed on B'));
  w.clock.run();
  const heldWhileFocused = A.ta.value === '' && A.composer._heldDraft === 'draft typed on B';
  A.blur(); w.clock.run();
  ok(gateOf(heldWhileFocused) && A.ta.value === 'draft typed on B' && A.composer._heldDraft === null && A.sets().length === 0, '⑧ A focused with an EMPTY box holds B\'s draft; A blurs ⇒ it lands — and the landing sends nothing (the store already has it)', { A: A.ta.value, held: A.composer._heldDraft, sets: A.sets().length });
}
{
  // a blur over words typed here: held (typed-here) until A's own next save supersedes it; CONTROL: without that row they go
  const run = async (land) => {
    const w = world({ land });
    const A = w.client('A'), B = w.client('B');
    await A.init(); await B.init();
    A.focus(); w.clock.at(0, () => A.key('my words')); w.clock.run();              // saved at 300 — clean, still focused
    B.focus(); w.clock.at(w.clock.now + 10, () => B.key(' other words')); w.clock.run();   // B's box took «my words» unfocused, B typed on
    const held = A.composer._heldDraft;
    A.blur(); w.clock.run();
    return { w, A, B, held, afterBlur: A.ta.value };
  };
  const r = await run(landDraft);
  ok(r.held === 'my words other words' && r.afterBlur === 'my words other words' && r.A.composer._heldDraft === null && r.A.sets().length === 1, '⑧ B continued A\'s words while A was focused ⇒ held; A blurs ⇒ «my words other words» keeps every character of «my words» ⇒ it lands, and A sends nothing for it', { held: r.held, afterBlur: r.afterBlur, sets: r.A.sets().length });
}
{
  const run = async (land) => {
    const w = world({ land });
    const A = w.client('A'), B = w.client('B');
    await A.init(); await B.init();
    A.focus(); B.focus();
    w.clock.at(0, () => A.key('my words')); w.clock.at(5, () => B.key('other words')); w.clock.run();   // both saved, each box focused
    A.blur(); w.clock.run();
    const afterBlur = A.ta.value, heldAfterBlur = A.composer._heldDraft;
    A.focus(); w.clock.at(w.clock.now + 10, () => A.key('!')); w.clock.run();
    return { w, A, B, afterBlur, heldAfterBlur };
  };
  const r = await run(landDraft);
  ok(r.afterBlur === 'my words' && r.heldAfterBlur === 'other words', '⑧ A and B typed different words at once; A blurs ⇒ «other words» would delete «my words» (typed here, saved nowhere now) ⇒ STILL HELD', { afterBlur: r.afterBlur, held: r.heldAfterBlur });
  ok(r.A.ta.value === 'my words!' && r.A.composer._heldDraft === null && r.w.store.get(KEY) === 'my words!' && r.B.ta.value === 'other words', '⑧ …A types on ⇒ its own save supersedes the held draft; B, focused, keeps its own words (it holds A\'s)', { A: r.A.ta.value, B: r.B.ta.value, srv: r.w.store.get(KEY) });
  const noRow = await run((o) => { const v = landDraft(o); return v.why === 'typed-here' ? { act: 'replace', why: 'free', value: o.incoming } : v; });
  ok(noRow.afterBlur === 'other words', `⑧ RED CONTROL: without the typed-here row A's blur puts «${noRow.afterBlur}» over the words A typed — gone from every box and the store`, { afterBlur: noRow.afterBlur });
}
{
  // the box shows what it TOOK from the store (nothing typed here): a clear from the client that sent it lands at the blur
  const w = world();
  const A = w.client('A'), B = w.client('B');
  await A.init(); await B.init();
  B.focus(); w.clock.at(0, () => B.key('shared draft')); w.clock.run();        // A, unfocused and clean, took it at arrival
  const took = A.ta.value;
  A.focus();
  w.clock.at(w.clock.now + 10, () => B.sync.set('drafts', KEY, '')); w.clock.run();   // B sent it: its deferred clear
  const heldClear = A.composer._heldDraft === '' && A.ta.value === 'shared draft';
  A.blur(); w.clock.run();
  ok(took === 'shared draft' && gateOf(heldClear) && A.ta.value === '', '⑧ an unfocused clean box takes a draft at arrival (as before); focused, it holds B\'s clear; at the blur the box only showed what it took from the store ⇒ the clear lands', { took, heldClear, A: A.ta.value });
}
{
  // the chat-input wiring the legs above cannot see (the page-level press wait, the send, dispose)
  const at = (re) => re.test(ci);
  ok(gateOf(at(/function afterPress\(fn\) \{\n  if \(!pressDown\) \{ setTimeout\(fn, 0\); return; \}/)) && gateOf(at(/window\.addEventListener\('pointerdown', \(\) => \{ pressDown = true; \}, true\);/)) && verdictOf(at(/this\._textarea\.addEventListener\('blur', \(\) => \{ if \(this\._heldDraft !== null\) afterPress\(\(\) => this\._judgeHeldDraft\(\)\); \}\);/)), 'chat-input: the blur judges a held draft only after the press that moved the focus has ended (afterPress — a press on Send sends what the box held)');
  ok(gateOf(at(/const storeBefore = this\._heldDraft !== null \? null : loadDraft\('chat', this\._sessionId\);/)) && gateOf(at(/this\._pendingSend = \{ text, storeBefore \};\n    this\._judgeHeldDraft\(\);/)) && verdictOf(at(/    clearTimeout\(this\._draftTimer\);\n    this\._draftTimer = null;\n    \/\/ WHAT THIS SEND DISPLACED/)), 'chat-input: a send nulls the autosave timer, never lets the pinless clear take a HELD draft, and judges it again in the emptied box');
  ok(gateOf(at(/this\._heldDraft = null;   \/\/ a blur judge still pending finds nothing/)) && (ci.match(/this\._textarea\.value = value \|\| '';/g) || []).length === 0, 'chat-input: dispose forgets the held draft; no overwrite of the box outside landDraft is left');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
