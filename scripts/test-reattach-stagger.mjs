#!/usr/bin/env node
// THE OPS OF THE STAGGER WINDOW ARE HELD FOR THE REBUILD (B-63f1 ②, lane S1
// verify r2, 2026-09-26). After a server restart a page NOT reloaded re-attaches
// and gets an `attached` frame of a NEW epoch; the view defers the slab swap by
// 0–500 ms (the 2.338.0 stagger: N windows rebuilding in one tick froze the
// page). Every op the server emitted inside that window ran into the list the
// slab was about to REPLACE — and advanced the seq watermark — so `_fullViewReset`
// wiped them and no resume by seq ever replayed them (measured on real pages:
// 9 of 12 restarts on the lane build, 4 of 6 on master). Now `_onOp` queues while
// a rebuild is pending and the rebuild drains the queue AFTER the slab it
// post-dates. The real ChatView prototype over a fake ws + fake timers:
//   ① an epoch-changed `attached` arms ONE timer; ops inside the window are held
//      (not rendered, the watermark untouched); the rebuild renders the slab then
//      the held ops in order; the watermark = the last applied op
//   ② a held op the slab already describes (seq ≤ opSeq) is skipped, a create the
//      slab holds anyway dedups by id — nothing renders twice
//   ③ a `lagged` inside the window ⇒ a second `attached` of the same rebuild
//      supersedes the held snapshot: the view is rebuilt from the NEWER slab, the
//      ops it already holds are skipped, the view is whole
//   ④ a HELD resume arriving while pending has its replay queued; ops of another
//      epoch are not this slab's; dispose ends a pending rebuild; a queue past
//      the cap poisons the watermark instead of dropping a card
//   ⑤ CONTROL (scripts/mutant-copy.mjs): the pre-fix `_onOp` (no hold) — the ops
//      land in the old list and the reset wipes them; the ① leg goes red
//   ⑦ THE WINDOW IS SHOWN INSIDE THE STAGGER: its hidden attach was answered «not
//      shown» and that answer waits; shown, it asks. The older answer, laid over that
//      ask, says «Loading its saved history…» again and asks nothing; an answer to the
//      ask itself speaks for itself. CONTROL: judged without the ask's number, the line
//      says that the history could not be read, and a second ask is armed
// Run: node scripts/test-reattach-stagger.mjs (~0.5 s, no network)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);

// ── fake timers: setTimeout/clearTimeout captured per leg, fired by hand ──
const timers = [];
const realSetTimeout = globalThis.setTimeout, realClearTimeout = globalThis.clearTimeout;
globalThis.setTimeout = (fn, ms) => { const t = { fn, ms, dead: false }; timers.push(t); return t; };
globalThis.clearTimeout = (t) => { if (t && typeof t === 'object') t.dead = true; else realClearTimeout(t); };
// only the RESET timers are judged (≤ RESET_JITTER_MS): _reattach also arms its
// 20 s retry ladder and the 30 s input re-enable, which never fire here
const isReset = (t) => !t.dead && t.ms <= 500;
const fireTimers = () => { const due = timers.filter(isReset); for (const t of due) { t.dead = true; t.fn(); } return due.length; };
const pendingTimers = () => timers.filter(isReset);

const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));

/** A view over the real prototype: rendering is a list of ids; loadHistory is the
 *  real one's contract at this level (the slab replaces the list, ids remembered,
 *  the meta's opSeq adopted by the real _applyLiveMeta). */
function mkView(Proto, { epoch = 'e1', lastSeq = 10 } = {}) {
  const sent = []; const handlers = [];
  const ws = { send(m) { sent.push(m); }, onGlobal(h) { handlers.push(h); }, offGlobal(h) { const i = handlers.indexOf(h); if (i >= 0) handlers.splice(i, 1); }, attachesInFlight: () => 0 };
  const v = Object.create(Proto);
  const rendered = [];
  Object.assign(v, {
    sessionId: 'sid-stagger', ws, app: {}, _readOnly: false, _disconnected: false, _disposed: false, _suspended: false,
    _normEpoch: epoch, _seqEpoch: epoch, _serverOpSeq: lastSeq, _lastSeq: lastSeq,
    _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { } }, _trace() { },
    _messages: [], _elements: new Map(), _renderedMsgIds: new Set(), _newMsgCount: 0, _total: 0, _windowStart: 0, _windowEnd: 0,
    _messageList: { querySelectorAll: () => [] }, _resetGapAfterJump() { }, _noteRecordKind() { }, _onServerStreamLabel() { }, applyStatus() { },
    _reattachCatchUp() { v.catchUps = (v.catchUps || 0) + 1; }, _attachSlabHint: () => 'floor', _onMeta(op) { v.metas = (v.metas || []).concat(op.subtype); },
    _onCreateMessage(m) { if (v._renderedMsgIds.has(m.id)) return; v._renderedMsgIds.add(m.id); v._messages.push(m); rendered.push(m.id); },
    _onEditMessage(id, fields) { const m = v._messages.find((x) => x.id === id); if (m) Object.assign(m, fields); v.edits = (v.edits || []).concat(id); },
    loadHistory(messages, total, isStreaming, meta) { v.loads = (v.loads || 0) + 1; for (const m of messages) v._onCreateMessage(m); v._total = total; v._windowEnd = total; if (meta) v._applyLiveMeta(meta); },
  });
  v.sent = sent; v.handlers = handlers; v.rendered = rendered;
  return v;
}
const op = (seq, id, extra = {}) => ({ type: 'msg', sessionId: 'sid-stagger', op: 'create', seq, message: { id, role: 'assistant', content: [{ type: 'text', text: id }] }, ...extra });
const editOp = (seq, id, fields) => ({ type: 'msg', sessionId: 'sid-stagger', op: 'edit', seq, id, fields });
const attached = (epoch, opSeq, ids, extra = {}) => ({ type: 'attached', sessionId: 'sid-stagger', normEpoch: epoch, opSeq, totalCount: ids.length, messages: ids.map((id) => ({ id, role: 'assistant', content: [{ type: 'text', text: id }] })), ...extra });
/** deliver a frame the way ws.js does: the permanent handler first (it stamps the epoch), then the temp one */
const deliver = (v, frame) => { if (frame.type === 'attached' && frame.normEpoch) v._normEpoch = frame.normEpoch; for (const h of [...v.handlers]) h(frame); };
const liveOp = (v, o) => { if (v._resetPending) { v._onOp(o); return; } v._onOp(o); };

function legs(Proto, label, expectFix = true) {
  const r = {};
  // ① the window: attached (new epoch) → ops → the timer fires → the slab, then the ops
  {
    timers.length = 0;
    const v = mkView(Proto);
    v._messages = [{ id: 'old-9' }, { id: 'old-10' }]; v._renderedMsgIds = new Set(['old-9', 'old-10']);
    v._reattach(true);
    deliver(v, attached('e2', 3, ['n1', 'n2', 'n3']));
    r.armed = pendingTimers().length === 1 && v._resetPending != null && v.loads === undefined;
    liveOp(v, op(4, 'n4')); liveOp(v, op(5, 'n5')); liveOp(v, editOp(6, 'n4', { edited: true }));
    r.heldNotRendered = !v.rendered.includes('n4') && !v.rendered.includes('n5') && v._messages.length === 2;
    r.watermarkUntouched = v._lastSeq === 10 && v._seqEpoch === 'e1';
    const fired = fireTimers();
    r.oneTimer = fired === 1 && pendingTimers().length === 0;
    r.slabThenOps = JSON.stringify(v._messages.map((m) => m.id)) === JSON.stringify(['n1', 'n2', 'n3', 'n4', 'n5']) && v._messages.find((m) => m.id === 'n4')?.edited === true;
    r.watermarkApplied = v._lastSeq === 6 && v._seqEpoch === 'e2' && v._serverOpSeq === 3;
    r.pendingCleared = v._resetPending == null && v._resetQueue == null;
    r.catchUps = v.catchUps || 0;
    r.leg1 = r.armed && r.heldNotRendered && r.watermarkUntouched && r.oneTimer && r.slabThenOps && r.watermarkApplied && r.pendingCleared && r.catchUps === 0;
  }
  // ② dedup: a held op the slab describes (seq ≤ opSeq) is skipped; a create whose id the slab holds anyway renders once
  {
    timers.length = 0;
    const v = mkView(Proto);
    v._reattach(true);
    // an op of the new epoch that arrived BEFORE its attached (the server's rebuild await) ran into the old list, tagged e1 — the slab holds it
    liveOp(v, op(1, 'n1'));
    deliver(v, attached('e2', 3, ['n1', 'n2', 'n3']));
    liveOp(v, op(3, 'n3'));           // ≤ opSeq: in the slab
    liveOp(v, op(4, 'n4'));           // > opSeq: this slab's follower
    liveOp(v, op(5, 'n2', {}));       // > opSeq but an id the slab holds (a replayed frame) — dedups by id
    fireTimers();
    const ids = v._messages.map((m) => m.id);
    r.noDouble = ids.length === new Set(ids).size && JSON.stringify(ids) === JSON.stringify(['n1', 'n2', 'n3', 'n4']);
    r.renderedOnce = v.rendered.filter((x) => x === 'n1').length === 2 /* once in the old list, once in the slab: the old list is WIPED between */ && v.rendered.filter((x) => x === 'n3').length === 1 && v.rendered.filter((x) => x === 'n2').length === 1;
    r.leg2 = r.noDouble && r.renderedOnce && v._lastSeq === 5;
  }
  // ③ a `lagged` inside the window: the second attached (same epoch, newer slab) supersedes; the view is whole
  {
    timers.length = 0;
    const v = mkView(Proto);
    v._reattach(true);
    deliver(v, attached('e2', 3, ['n1', 'n2', 'n3']));
    liveOp(v, op(4, 'n4')); liveOp(v, op(5, 'n5'));
    v._onLagged({ type: 'lagged', sessionId: 'sid-stagger', normEpoch: 'e2', seq: 5 });
    const frame = [...v.sent].reverse().find((m) => m.type === 'attach');
    r.laggedReattached = !!frame && frame.sinceEpoch === 'e1' && frame.sinceSeq === 10; // the view still holds e1's position: the server answers a full slab
    deliver(v, attached('e2', 6, ['n1', 'n2', 'n3', 'n4', 'n5', 'n6']));   // the newer snapshot (built after n4..n6)
    liveOp(v, op(7, 'n7'));
    r.stillOneTimer = pendingTimers().length === 1 && v._resetPending && v._resetPending.opSeq === 6;
    fireTimers();
    const ids = v._messages.map((m) => m.id);
    r.wholeAfterLagged = JSON.stringify(ids) === JSON.stringify(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7']) && ids.length === new Set(ids).size && v.loads === 1;
    r.leg3 = r.laggedReattached && r.stillOneTimer && r.wholeAfterLagged && v._lastSeq === 7 && (v.catchUps || 0) === 0;
  }
  // ④ a HELD resume while pending queues its replay; foreign-epoch ops are not this slab's; dispose; the cap
  {
    timers.length = 0;
    const v = mkView(Proto);
    v._reattach(true);
    deliver(v, attached('e2', 3, ['n1', 'n2', 'n3']));
    liveOp(v, op(4, 'n4'));
    v._reattach(false);
    deliver(v, { type: 'attached', sessionId: 'sid-stagger', normEpoch: 'e2', opSeq: 5, slab: 'held', replay: [op(5, 'n5')] });
    fireTimers();
    r.heldQueued = JSON.stringify(v._messages.map((m) => m.id)) === JSON.stringify(['n1', 'n2', 'n3', 'n4', 'n5']) && v.loads === 1;
    // a second restart inside the window: ops tagged e2 are dropped by the e3 slab
    const w = mkView(Proto);
    w._reattach(true);
    deliver(w, attached('e2', 3, ['n1', 'n2', 'n3']));
    liveOp(w, op(4, 'n4'));
    w._reattach(false);
    deliver(w, attached('e3', 2, ['m1', 'm2']));
    liveOp(w, op(3, 'm3'));
    fireTimers();
    r.foreignDropped = JSON.stringify(w._messages.map((m) => m.id)) === JSON.stringify(['m1', 'm2', 'm3']) && w._lastSeq === 3 && w._seqEpoch === 'e3';
    // dispose ends a pending rebuild
    const d = mkView(Proto);
    d._reattach(true);
    deliver(d, attached('e2', 3, ['n1']));
    liveOp(d, op(4, 'n4'));
    d._disposed = true; if (d._resetTimer) { clearTimeout(d._resetTimer); d._resetTimer = null; } d._resetPending = null; d._resetQueue = null; // what dispose() does (its DOM teardown is not runnable here)
    r.disposeEnds = fireTimers() === 0 && d.loads === undefined;
    // the cap: a queue past RESET_QUEUE_CAP poisons the watermark, never drops silently
    const c = mkView(Proto);
    c._reattach(true);
    deliver(c, attached('e2', 3, ['n1']));
    for (let i = 0; i < 10001; i++) liveOp(c, op(4 + i, 'x' + i));
    r.capPoisons = c._seqPoisoned === true && (c._resetQueue || []).length === 10000;
    const sentBefore = c.sent.length;
    fireTimers();
    // verify r2: the rebuild's own heal (`_seqPoisoned = false` after the slab) must NOT
    // clear an overflow — the op past the cap was never held, so the view is not whole:
    // poisoned again after the drain + an attach asking for NO seq (the full rung heals it)
    const healAttach = c.sent.slice(sentBefore).find((m) => m.type === 'attach');
    r.capStaysPoisoned = c._seqPoisoned === true && !!healAttach && healAttach.sinceSeq === undefined && c._resetOverflow === false;
    // a rebuild that THROWS poisons the watermark (the ops held for it are gone with it)
    const x = mkView(Proto);
    x._reattach(true);
    deliver(x, attached('e2', 3, ['n1']));
    liveOp(x, op(4, 'n4'));
    x.loadHistory = () => { throw new Error('render failed'); };
    let threw = false; try { fireTimers(); } catch { threw = true; }
    r.throwPoisons = threw && x._seqPoisoned === true && x._resetPending == null;
    r.leg4 = r.heldQueued && r.foreignDropped && r.disposeEnds && r.capPoisons && r.capStaysPoisoned && r.throwPoisons;
  }
  if (!expectFix) return r;
  ok(`${label} ① an epoch-changed attached arms ONE timer; the ops inside the window are held (not rendered, watermark untouched)`, gateOf(r.armed) && gateOf(r.heldNotRendered) && gateOf(r.watermarkUntouched) && verdictOf(r.oneTimer), r);
  ok(`${label} ① …the rebuild renders the slab, then the held ops IN ORDER (an edit lands on its create); the watermark = the last applied op; nothing pending, no catch-up`, gateOf(r.slabThenOps) && gateOf(r.watermarkApplied) && gateOf(r.pendingCleared) && r.catchUps === 0, r);
  ok(`${label} ② a held op the slab already describes (seq ≤ opSeq) is skipped and a create the slab holds dedups by id — nothing renders twice`, verdictOf(r.leg2), r);
  ok(`${label} ③ a lagged inside the window re-attaches from the OLD position (a full slab, never a held resume), the newer snapshot supersedes, the view is whole with one rebuild`, verdictOf(r.leg3), r);
  ok(`${label} ④ a held resume while pending queues its replay; ops of another epoch are not this slab's; dispose ends the rebuild; a queue past the cap poisons the watermark`, gateOf(r.heldQueued) && gateOf(r.foreignDropped) && gateOf(r.disposeEnds) && verdictOf(r.capPoisons), r);
  ok(`${label} ④ (r2) …and the overflow SURVIVES the rebuild's heal: poisoned after the drain + an attach with no seq (the full rung heals it); a rebuild that throws poisons the watermark`, gateOf(r.capStaysPoisoned) && verdictOf(r.throwPoisons), { capStaysPoisoned: r.capStaysPoisoned, throwPoisons: r.throwPoisons });
  return r;
}

console.log('① – ④ the real ChatView prototype over a fake ws + fake timers');
const fixed = legs(ChatView.prototype, 'fix');

console.log('⑤ the jitter seam + wiring');
{
  const v = mkView(ChatView.prototype);
  const j = Array.from({ length: 50 }, () => v._resetJitterMs());
  ok('⑤ _resetJitterMs() = 0–500 ms (the 2.338.0 stagger is kept; a suite pins it to its maximum through the seam)', gateOf(j.every((x) => x >= 0 && x < 500)) && new Set(j).size > 1);
  timers.length = 0;
  v._resetJitterMs = () => 500;
  v._reattach(true);
  deliver(v, attached('e2', 1, ['n1']));
  ok('⑤ the timer is armed with the seam\'s value', pendingTimers().length === 1 && pendingTimers()[0].ms === 500);
  fireTimers();
  const cv = read('src/lib/chat-view.js');
  ok('⑤ wiring: _onOp holds while a rebuild is pending — the FIRST thing it does', verdictOf(/_onOp\(op\) \{\s*\n(\s*\/\/.*\n)*\s*if \(this\._resetPending\) \{ this\._holdResetOp\(op\); return; \}/.test(cv)));
  ok('⑤ wiring: the epoch branch arms the reset (and a pending one re-arms with the newer snapshot); no bare setTimeout(_fullViewReset) is left', gateOf(/if \(epochChanged \|\| this\._resetPending\) \{[\s\S]*?this\._armViewReset\(msg\);/.test(cv)) && !/setTimeout\(\(\) => \{ if \(!this\._disposed\) this\._fullViewReset\(msg\); \}/.test(cv));
  ok('⑤ wiring: _fullViewReset consumes the pending state FIRST and drains AFTER loadHistory (the slab it post-dates)', verdictOf((() => { const a = cv.indexOf('  _fullViewReset(msg) {'); const b = cv.indexOf('this._resetPending = null;', a); const c = cv.indexOf('this.loadHistory(msg.messages || [], msg.totalCount || 0, msg.isStreaming, msg);', a); const d = cv.indexOf('this._drainResetQueue(held, msg);', a); return a > 0 && b > a && c > b && d > c; })()));
  // the three roads of a live window's answer ask for the reader's own page first, and a read-only window's 2 s poll reads no end off the old cards (src/lib/chat-picture.js; what the picture does: test-chat-picture)
  const asks = { 'the timer of a wait': 'if (m && !this._holdPicture?.(m)) this._fullViewReset(m);', 'an answer to a gap in the numbers': 'if (!this._holdPicture?.(msg)) this._fullViewReset(msg);', 'a View History read anew': 'if (!this._holdPicture?.(msg, () => this._layViewSlab(msg))) this._layViewSlab(msg);', 'the poll of a read-only window': 'if (this._picture) { this._readOnlyPollTimer = setTimeout(tick, 2000); return; }' };
  const missing = Object.keys(asks).filter((k) => cv.split(asks[k]).length !== 2);
  ok('⑤ wiring: every road that would draw the list anew under a reader looks at the picture first', missing.length === 0, missing.join('; '));
  ok('⑤ wiring: dispose ends a pending rebuild', verdictOf(/if \(this\._resetTimer\) \{ clearTimeout\(this\._resetTimer\); this\._resetTimer = null; \}[^\n]*\n\s*this\._resetPending = null; this\._resetQueue = null;/.test(cv.slice(cv.indexOf('  dispose() {')))));
}

console.log('⑥ CONTROL: the pre-fix _onOp (no hold) — the ops of the window land in the list the slab replaces');
{
  const M = mutantCopies('reattach-stagger', REPO);
  const src = read('src/lib/chat-view.js');
  const needle = '    if (this._resetPending) { this._holdResetOp(op); return; }\n';
  ok('⑥ the patch site exists', verdictOf(src.includes(needle)));
  const mut = M.write('src/lib/chat-view.js', editAnchor(src, needle, '', "src/lib/chat-view.js"), 'no-hold');
  const { ChatView: Mut } = await import(pathToFileURL(mut).href);
  const r = legs(Mut.prototype, '⑥ mutant', false);
  ok('⑥ CONTROL: without the hold the window\'s ops are rendered into the OLD list, the watermark moves, and the rebuild WIPES them (the measured loss) — leg ① can go red', r.heldNotRendered === false && r.watermarkUntouched === false && r.slabThenOps === false, r);
  ok('⑥ CONTROL: …and the lagged-in-window leg is not whole either', r.wholeAfterLagged === false, r);
  // ⑥b (r2): the rebuild's heal clearing an overflow (the pre-r2 shape) — the ④ (r2) leg can go red
  const needle2 = '    if (overflow) {\n      this._seqPoisoned = true;';
  ok('⑥b the overflow-heal patch site exists', verdictOf(src.includes(needle2)));
  const mut2 = M.write('src/lib/chat-view.js', editAnchor(src, needle2, '    if (false) {\n      this._seqPoisoned = true;', "src/lib/chat-view.js"), 'overflow-cleared');
  const { ChatView: Mut2 } = await import(pathToFileURL(mut2).href);
  const r2 = legs(Mut2.prototype, '⑥b mutant', false);
  ok('⑥b CONTROL: without the overflow re-poison the heal clears the flag and no heal attach is sent — the dropped op is lost with a clean watermark', r2.capStaysPoisoned === false && r2.capPoisons === true, { capStaysPoisoned: r2.capStaysPoisoned });
  for (const row of copiesCensus(M.files, M.dir, REPO, { label: '⑥ ' })) ok(row.name, verdictOf(row.pass), row.detail);
}

console.log('⑦ shown inside the stagger: the older answer does not speak for the ask that is out');
{
  const LOADING = 'Loading its saved history…';
  /** hidden → its attach answered «not shown», held → shown: the show's own ask (_showAsks) → the held answer is laid. `answer`: what the ask itself is answered, before that */
  const shownInside = (Proto, { answer = null } = {}) => {
    timers.length = 0;
    const v = mkView(Proto), said = []; let line = null;
    v._renderers = { appendSystem(w) { said.push(w); const inner = { set textContent(x) { said.push(x); }, append() { } }; return (line = { isConnected: true, dataset: {}, querySelector: () => inner, remove() { this.isConnected = false; } }); } };
    v._messageList = { querySelectorAll: () => (line && line.isConnected ? [line] : []) };   // a redraw takes the line with the cards
    v._resetJitterMs = () => 500;
    const land = (frame) => { if (frame.historyNotLoaded) v._sayHistoryNotLoaded(frame.historyNotLoaded, { info: null }); else v._historyLoadedNow(frame); deliver(v, frame); };   // the permanent handler's word first, as the view hears it
    const asks = () => v.sent.filter((m) => m.type === 'attach');
    v._suspended = v._offShow = true; v._reattach();
    land(attached('e2', 3, ['n1'], { historyNotLoaded: 'not_shown', attachId: asks()[0].attachId }));
    const hidden = { said: said.length, held: v._resetPending != null, word: asks()[0].shown };
    v._suspended = v._offShow = false; v._showAsks();
    const shown = { said: [...said], asks: asks().length, word: asks()[1]?.shown ?? null };
    if (answer) land(attached('e2', 3, ['n1'], { ...answer, attachId: asks()[1].attachId }));
    const before = said.length; fireTimers();
    const laid = { loads: v.loads || 0, said: said.slice(before), line: line?.isConnected === true, armed: v._reask?.due > 0, asks: asks().length };
    if (!answer) { land(attached('e3', 5, ['n1', 'n2'], { attachId: asks()[1].attachId })); fireTimers(); }
    return { hidden, shown, laid, end: { ids: v._messages.map((m) => m.id), line: v._historyNotLoadedEl == null, armed: v._reask?.due > 0 } };
  };
  const S = shownInside(ChatView.prototype);
  ok('⑦ setup: hidden, its attach says so and its answer waits for the stagger, no line drawn; shown inside it, the window asks ONCE and says that it loads',
    S.hidden.said === 0 && gateOf(S.hidden.held) && S.hidden.word === false && S.shown.asks === 2 && S.shown.word === null && JSON.stringify(S.shown.said) === JSON.stringify([LOADING]), S);
  ok('⑦ the older answer is laid while that ask is out: the line stands again in the same words, no re-ask is armed and none is sent; the ask answered whole, the messages are there and the line is gone',
    S.laid.loads === 1 && JSON.stringify(S.laid.said) === JSON.stringify([LOADING]) && gateOf(S.laid.line) && !S.laid.armed && S.laid.asks === 2 && JSON.stringify(S.end.ids) === JSON.stringify(['n1', 'n2']) && gateOf(S.end.line) && !S.end.armed, S);
  const A = shownInside(ChatView.prototype, { answer: { historyNotLoaded: 'not_shown' } });
  ok('⑦ …and where the ask ITSELF was answered «not shown», its words are those of when, before and after the redraw, and the re-ask is armed (never a silent end)',
    A.laid.loads === 1 && A.laid.said.length === 1 && A.laid.said[0] !== LOADING && verdictOf(A.laid.armed) && gateOf(A.laid.line), A);
  const src = read('src/lib/chat-view.js'), M = mutantCopies('reattach-stagger-shown', REPO);
  const mut = M.write('src/lib/chat-view.js', editAnchor(src, 'if (of != null && this._liveAttachId > of && !this._readOnly) {', 'if (false) {', 'src/lib/chat-view.js'), 'no-number');
  const { ChatView: Mut } = await import(pathToFileURL(mut).href), R = shownInside(Mut.prototype);
  ok(`⑦ CONTROL: a copy that does not ask which answer it is says «${R.laid.said[0] || ''}» while its ask is out, and arms a second one`, R.laid.said.length === 1 && R.laid.said[0] !== LOADING && R.laid.armed === true && R.laid.asks === 2, R);
  for (const row of copiesCensus(M.files, M.dir, REPO, { label: '⑦ ' })) ok(row.name, verdictOf(row.pass), row.detail);
}

globalThis.setTimeout = realSetTimeout; globalThis.clearTimeout = realClearTimeout;
console.log(`\n${fail ? '✗' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
