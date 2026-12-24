'use strict';
// STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer — the owner, 2026-10-24: «可以丢弃但是把内容回填到输入框»,
// amending the 2026-09-07 law «Stop clears the queue, every harness»). Stop still DROPS the queue — nothing queued runs
// after it (the 2026-09-07 reason holds: queued items ran the instant Stop landed = the agent kept working) — and what it
// dropped comes back into the input box, once, on every open client:
//   · the WRAPPER says what it dropped: ONE `queue_dropped` record per Stop, between the per-item `queue_op_result
//     {reason:'stopped'}` results and the emptied `queue_changed` (acp / agy / codex; each carries an inline TWIN of
//     droppedRecordFor below — a wrapper cannot require src/ — and test-queue-putback pins every twin to this one);
//   · the SERVER's ONE writer (src/server/queue-putback.js, at session-stdout's feedLive gate) prepends the texts to the
//     session's draft as an ABSOLUTE value whose op carries `prepended` (the prefix's length);
//   · every CLIENT lands that op as a prefix over its LIVE box (landDraftPrepend — unsaved typing kept, caret shifted)
//     — the first row of landDraft, THE verdict for every draft another client saved (lane draft-focus-guard)
//     and the arrival rule always applies it (src/sync-arrival.js, the delta row); a toast says how many (putbackNotice).
// A codex row the app-server had DRAINED under the sweep, whose own turn is the one Stop interrupts, comes back too,
// marked `started: true` (lane codex-interrupted-putback — the owner, 2026-10-25: «可以 按照你推荐来»: a duplicate send
// is cheaper than a lost message); drainedWasStopped is the rule, judged by the TURN's state, never by a clock.
// The person's rows only: a peer / nudge / retry / system row goes back through its own ladder. Attachments are named
// (descriptors), never restored — the draft is a string. PURE — imports nothing: the bundle (src/lib/chat-input.js),
// the server door, ws-handler's belt and the normalizer base (src/message-window.js) share it.

const PUTBACK_ITEM_MAX_CHARS = 20000;    // = the wrappers' QUEUE_EDIT_MAX_CHARS (the edit control refuses at the same bound)
const PUTBACK_TOTAL_MAX_CHARS = 100000;  // text carried in ONE record; rows past it are counted (`omitted`), not carried
const PUTBACK_SEP = '\n\n';              // between put-back rows, and between the put-back and the draft it lands on
const PUTBACK_MAX_ITEMS = 500;           // a record's rows, bounded (a reader never walks an unbounded array)
const PUTBACK_BELT_MAX = 4;              // the put-backs a session remembers for the server belt (beltValue)

const isVersion = (v) => Number.isSafeInteger(v) && v > 0;
const IMAGE_TYPES = new Set(['image', 'localImage']);

/** THE RECORD's payload — the person's rows Stop removed, oldest first, each text cut at 20000 (never inside a
 *  surrogate pair), rows past 100000 chars of text in one record counted as `omitted`, attachments as descriptors;
 *  a row that had started and was stopped carries `started: true` (absent otherwise — the older shape, unchanged).
 *  Each wrapper carries a BYTE-IDENTICAL inline twin of this function (they cannot require src/); test-queue-putback
 *  pins every twin's text to this one and drives them on one fixture. */
function droppedRecordFor(rows, { dropId, turnId } = {}) {
  const ITEM_MAX = 20000, TOTAL_MAX = 100000;
  const items = []; let total = 0, omitted = 0;
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== 'object') continue;
    const full = typeof r.text === 'string' ? r.text : '';
    let text = full.length > ITEM_MAX ? full.slice(0, ITEM_MAX) : full;
    if (text.length < full.length && /[\uD800-\uDBFF]$/.test(text)) text = text.slice(0, -1);
    if (total + text.length > TOTAL_MAX) { omitted++; continue; }
    total += text.length;
    const attachments = (Array.isArray(r.attachments) ? r.attachments : []).filter((a) => a && typeof a.type === 'string' && a.type).slice(0, 32)
      .map((a) => ({ type: a.type.slice(0, 32), mime: typeof a.mime === 'string' && a.mime ? a.mime.slice(0, 100) : null, name: typeof a.name === 'string' && a.name ? a.name.slice(0, 200) : null }));
    items.push({ id: String(r.id || ''), msgId: String(r.msgId || ''), ts: Number.isFinite(r.ts) ? r.ts : null, text, cut: text.length < full.length, attachments, ...(r.started === true ? { started: true } : {}) });
  }
  return { dropId: String(dropId || ''), by: 'stop', turnId: typeof turnId === 'string' && turnId ? turnId : null, items, omitted };
}

/** The ONE extractor: a wrapper record → its QueueDropped payload, validated, or null. Three envelopes — acp / agy
 *  `{type:'acp', kind:'queue_dropped', …}` (recognised by `kind`, NEVER by the harness id: 'acp' is a FAMILIES row of
 *  the id-branch census), codex `{type:'event_msg', payload:{type:'queue_dropped', …}}` and its bare payload (the codex
 *  normalizer hands the payload), and a top-level `{type:'queue_dropped', …}` (a claude wrapper line, should one ever be
 *  measured in). O(1) miss for every other record. A malformed row is dropped, never thrown on (a wrapper of another
 *  version must not break the door or the normalizer). */
function queueDroppedOf(record) {
  if (!record || typeof record !== 'object') return null;
  let p = null;
  if (record.kind === 'queue_dropped') p = record;
  else if (record.type === 'queue_dropped') p = record;
  else if (record.type === 'event_msg' && record.payload && typeof record.payload === 'object' && record.payload.type === 'queue_dropped') p = record.payload;
  if (!p) return null;
  const dropId = typeof p.dropId === 'string' ? p.dropId.slice(0, 128) : '';
  if (!dropId) return null;
  const items = [];
  for (const it of Array.isArray(p.items) ? p.items.slice(0, PUTBACK_MAX_ITEMS) : []) {
    if (!it || typeof it !== 'object') continue;
    const raw = typeof it.text === 'string' ? it.text : '';
    const text = raw.length > PUTBACK_ITEM_MAX_CHARS ? raw.slice(0, PUTBACK_ITEM_MAX_CHARS) : raw;
    const attachments = [];
    for (const a of Array.isArray(it.attachments) ? it.attachments.slice(0, 32) : []) {
      if (!a || typeof a !== 'object' || typeof a.type !== 'string' || !a.type) continue;
      attachments.push({ type: a.type.slice(0, 32), mime: typeof a.mime === 'string' && a.mime ? a.mime.slice(0, 100) : null, name: typeof a.name === 'string' && a.name ? a.name.slice(0, 200) : null });
    }
    if (!text && !attachments.length) continue;
    items.push({ id: typeof it.id === 'string' ? it.id : '', msgId: typeof it.msgId === 'string' ? it.msgId : '', ts: Number.isFinite(it.ts) ? it.ts : null, text, cut: it.cut === true || text.length < raw.length, attachments, ...(it.started === true ? { started: true } : {}) });
  }
  const omitted = Number.isSafeInteger(p.omitted) && p.omitted > 0 ? p.omitted : 0;
  // EACH HANDED FRAME'S FATE (lane claude-steer-inject r2, claude): messages the person had already HANDED to the turn Stop
  // ends are never put back (they are the turn's) — `kept` the CLI still held (they stay in the conversation, unanswered),
  // `landed` the model had already read. Counted for the toast, and named (`keptIds` / `landedIds`) so the bubbles' chips
  // are drawn from THIS record; a record may carry them and no items at all
  const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x).map((x) => x.slice(0, 128)).slice(0, PUTBACK_MAX_ITEMS) : []);
  const count = (n) => (Number.isSafeInteger(n) && n > 0 ? Math.min(n, PUTBACK_MAX_ITEMS) : 0);
  const kept = count(p.kept), landed = count(p.landed), acts = count(p.acts), keptIds = ids(p.keptIds), landedIds = ids(p.landedIds);
  return { dropId, by: typeof p.by === 'string' && p.by ? p.by.slice(0, 32) : 'stop', turnId: typeof p.turnId === 'string' && p.turnId ? p.turnId : null, items, omitted, ...(kept ? { kept } : {}), ...(keptIds.length ? { keptIds } : {}), ...(landed ? { landed } : {}), ...(landedIds.length ? { landedIds } : {}), ...(acts ? { acts } : {}) };
}

/** THE MERGE (the server door's one rule): the put-back texts, oldest first, blank-line separated, IN FRONT of the draft
 *  the store holds. `prepended` = the prefix's length, INCLUDING the trailing separator — always present, so whatever a
 *  client still has unsaved lands on its own line. An attachment-only row contributes no text. count 0 ⇒ nothing to
 *  write (text = the existing draft, prepended 0). */
function mergeDraft(existing, items) {
  const base = typeof existing === 'string' ? existing : '';
  const texts = (Array.isArray(items) ? items : []).map((it) => (it && typeof it.text === 'string' ? it.text : '')).filter((s) => s.trim() !== '');
  if (!texts.length) return { text: base, count: 0, prepended: 0 };
  const prefix = texts.join(PUTBACK_SEP) + PUTBACK_SEP;
  return { text: prefix + base, count: texts.length, prepended: prefix.length };
}

/** THE LANDING RULE (every client, src/lib/chat-input.js): the op's prefix = value.slice(0, prepended), put in front of
 *  the LIVE box — never the op's whole value, which the server merged against a store that may be seconds stale (the
 *  300 ms autosave never fires while a person keeps typing; codex's Stop sweep takes up to 6 s). Every character in
 *  the box survives; both caret ends move by exactly the prefix. */
function landDraftPrepend({ current, selStart, selEnd, value, prepended } = {}) {
  const cur = typeof current === 'string' ? current : '';
  const v = typeof value === 'string' ? value : '';
  const n = Number.isSafeInteger(prepended) ? Math.max(0, Math.min(prepended, v.length)) : 0;
  const prefix = v.slice(0, n);
  const at = (x) => (Number.isSafeInteger(x) && x >= 0 && x <= cur.length ? x : cur.length);
  return { value: prefix + cur, selStart: at(selStart) + prefix.length, selEnd: at(selEnd) + prefix.length };
}

/** THE DRAFT LANDING VERDICT (lane draft-focus-guard, B-b0fa — the naive-user walk 2026-10-25: two clients on one conversation,
 *  the other's 300 ms autosave landed in the box being typed in, «oko好，退款那条…\nk» was SENT, and the box's own pending
 *  autosave then wrote the overwritten value back): what a draft ANOTHER client saved does to this box. ONE rule for every
 *  arrival and every re-judge (src/lib/chat-input.js `_landDraft`); the put-back prefix is its first row. A value lands only
 *  on a box NOBODY IS TYPING IN; otherwise it is HELD (the store already has it — only the box waits) and judged again when
 *  the box lets go (a blur, an emptied box) or this client saves (which supersedes it: the box's own typing is the newer
 *  fact). focused = the page has focus and the box is its active element; dirty = typing the 300 ms autosave has not saved;
 *  held = a re-judge of a held value, stored = the store's value now, taken = what the box last took from the store. A held
 *  value never deletes words typed here since: it replaces a non-empty box only when it keeps every character of it.
 *  → {act:'replace', why, value, selStart?, selEnd?, save?} | {act:'hold', why} | {act:'drop', why}; DRAFT_LANDING_TABLE
 *  lists the rows in their order. */
const DRAFT_LANDING_TABLE = Object.freeze([
  Object.freeze({ why: 'putback', act: 'replace', when: 'the op carries `prepended` > 0 (Stop put the dropped queue back)', then: 'the PREFIX lands in front of the live box (landDraftPrepend), saved once where that differs from the op' }),
  Object.freeze({ why: 'superseded', act: 'drop', when: 'a held value the store no longer holds', then: 'this client saved since — its own typing is the newer fact' }),
  Object.freeze({ why: 'same', act: 'drop', when: 'the value equals the box', then: 'nothing to land (a held value goes too)' }),
  Object.freeze({ why: 'focused', act: 'hold', when: 'the box is focused', then: 'a person is in it — judged again at the blur' }),
  Object.freeze({ why: 'typing', act: 'hold', when: 'the box holds typing not saved yet', then: 'judged again after the box\'s own autosave (which supersedes it)' }),
  Object.freeze({ why: 'typed-here', act: 'hold', when: 'a held value over a non-empty box typed here that it does not keep', then: 'landing would delete words the store no longer has' }),
  Object.freeze({ why: 'free', act: 'replace', when: 'otherwise (unfocused, nothing unsaved)', then: 'the box takes the value, as before the rule' }),
]);

/** Does `whole` keep every character of `part`, in order (a continuation of it, nothing deleted)? */
function keepsText(whole, part) {
  let i = 0;
  for (let j = 0; i < part.length && j < whole.length; j++) if (whole[j] === part[i]) i++;
  return i === part.length;
}

function landDraft({ focused, dirty, current, incoming, prepended, selStart, selEnd, held, stored, taken } = {}) {
  const cur = typeof current === 'string' ? current : '';
  const inc = typeof incoming === 'string' ? incoming : '';
  if (Number.isSafeInteger(prepended) && prepended > 0) {
    const r = landDraftPrepend({ current: cur, selStart, selEnd, value: inc, prepended });
    return { act: 'replace', why: 'putback', value: r.value, selStart: r.selStart, selEnd: r.selEnd, save: r.value !== inc };
  }
  if (held === true && typeof stored === 'string' && stored !== inc) return { act: 'drop', why: 'superseded' };
  if (inc === cur) return { act: 'drop', why: 'same' };
  if (focused === true) return { act: 'hold', why: 'focused' };
  if (dirty === true) return { act: 'hold', why: 'typing' };
  if (held === true && cur !== '' && cur !== taken && !keepsText(inc, cur)) return { act: 'hold', why: 'typed-here' };
  return { act: 'replace', why: 'free', value: inc };
}

/** The toast's facts: n = rows whose text came back, images / others = attachments named but not restored, cut = rows
 *  shortened to 20000, omitted = rows past the record's 100000 chars (not carried at all), started = those of the n that
 *  had already started and were stopped (`started: true`, codex — the toast names them), kept = messages handed to the
 *  stopped turn that the CLI still held — they stay with it, unanswered; landed = handed messages the model had already
 *  read (claude, lane claude-steer-inject — the toast names each count that is not 0); acts = answers and commands of the person that
 *  the agent did not take in (B-4f35: no text of a message, so nothing comes back into the box). */
function putbackNotice(d) {
  const items = d && Array.isArray(d.items) ? d.items : [];
  let n = 0, images = 0, others = 0, cut = 0, started = 0;
  for (const it of items) {
    if (!it) continue;
    if (typeof it.text === 'string' && it.text.trim()) { n++; if (it.started === true) started++; }
    if (it.cut) cut++;
    for (const a of Array.isArray(it.attachments) ? it.attachments : []) { if (a && IMAGE_TYPES.has(a.type)) images++; else if (a) others++; }
  }
  const kept = d && Number.isSafeInteger(d.kept) && d.kept > 0 ? d.kept : 0;
  const landed = d && Number.isSafeInteger(d.landed) && d.landed > 0 ? d.landed : 0;
  return { n, images, others, cut, omitted: d && Number.isSafeInteger(d.omitted) && d.omitted > 0 ? d.omitted : 0, started, ...(kept ? { kept } : {}), ...(landed ? { landed } : {}), ...(d && Number.isSafeInteger(d.acts) && d.acts > 0 ? { acts: d.acts } : {}) };
}

/** A row the app-server DRAINED under codex's Stop sweep (`{deleted:false}` — it left the queue to run): was it STOPPED?
 *  Its TURN decides, never a clock. turnId = the turn its `userMessage` entered (the app-server's own witness), stopTurnId =
 *  the turn Stop interrupts, ended = that turn has already ended. The same turn, still running ⇒ true: the person's
 *  message was cut off before it answered — it goes back into the composer (`started: true`). Its turn ended ⇒ it RAN to
 *  the end (stays `gone`); no witness ⇒ nothing proves it was stopped (stays `gone`, as before). The codex wrapper carries
 *  a BYTE-IDENTICAL inline twin (test-queue-putback pins it). */
function drainedWasStopped({ turnId, stopTurnId, ended } = {}) {
  return typeof turnId === 'string' && turnId !== '' && turnId === stopTurnId && ended !== true;
}

/** THE SERVER BELT (ws-handler's `state-set` on drafts/chat:<id>): a client set whose `basedOn` is BELOW a put-back's
 *  version PROVES that client never saw it — its autosave was already in flight — so the stored value keeps the
 *  put-back in front: every remembered prefix newer than basedOn (newest first, as the merges stacked them) + the
 *  value. An emptied box (a send, a clear) with a stale basedOn keeps the prefixes too: it was not a decision about
 *  words the person had not seen come back. A set with basedOn ≥ every put-back (or no basedOn) is stored as-is — no
 *  double prefix. belt = [{version, prefix}] (noteBelt). */
function beltValue(belt, value, basedOn) {
  if (!Array.isArray(belt) || !belt.length || !Number.isSafeInteger(basedOn) || basedOn < 0) return value;
  const newer = belt.filter((e) => e && isVersion(e.version) && e.version > basedOn && typeof e.prefix === 'string' && e.prefix)
    .sort((a, b) => b.version - a.version);
  if (!newer.length) return value;
  return newer.map((e) => e.prefix).join('') + (typeof value === 'string' ? value : '');
}

/** The session's belt after one more put-back (bounded to the newest PUTBACK_BELT_MAX). */
function noteBelt(belt, entry) {
  const out = (Array.isArray(belt) ? belt : []).filter((e) => e && isVersion(e.version));
  if (entry && isVersion(entry.version) && typeof entry.prefix === 'string' && entry.prefix) out.push({ version: entry.version, prefix: entry.prefix });
  return out.slice(-PUTBACK_BELT_MAX);
}

/** A DRAFT GOES ON WITH ITS CONVERSATION (row B-cf46, 主开发 r17167): a chat's box is kept under its RUN's id, and a Resume begins a new
 *  run. `text` = what stands under the ended run, `now` = what the new one's box holds by then; `shown` = pages may show that box already
 *  and hold words the hub has not seen: the prefix then ends in a blank line, as a put-back's does.
 *  → { text, prefix } (the prefix lands in front of a live box, landDraftPrepend), or null: nothing stood there. */
function draftGoesOn(text, now, shown = false) {
  const words = typeof text === 'string' ? text : '', rest = typeof now === 'string' ? now : '';
  if (!words.trim()) return null;
  const prefix = (rest || shown) && !words.endsWith(PUTBACK_SEP) ? words + PUTBACK_SEP : words;
  return { text: prefix + rest, prefix };
}
/** …AND WHAT A PAGE STILL WRITES UNDER THE ENDED RUN after its words went on (its last autosave, a page that was away). `moved` = what
 *  went on, `prefix` = how it was laid in the new box, `now` = that box, `value` = the page's write. Old words are never laid a second
 *  time, new ones are never lost. The write goes on from `moved`, or from its tail behind a blank line (a page that had not seen what the
 *  end put in front). → null: nothing in it is new · { text, prefix, moved, grown: true }: the words that went on still stand in front
 *  there, so it takes their place · { …, grown: false }: they were sent or changed since, so what is new in it goes in front. */
function lateDraft({ moved = '', prefix = '', now = '', value = '' } = {}) {
  const v = typeof value === 'string' ? value : '', n = typeof now === 'string' ? now : '';
  if (!v.trim() || moved.includes(v) || n.includes(v)) return null;
  let at = 0;   // where in `moved` the part begins that the write goes on from
  while (at >= 0 && !v.startsWith(moved.slice(at))) { const next = moved.indexOf(PUTBACK_SEP, at); at = next < 0 ? -1 : next + PUTBACK_SEP.length; }
  const whole = v.includes(moved) ? v : at < 0 ? null : moved.slice(0, at) + v;
  if (whole !== null && prefix && n.startsWith(prefix)) return { ...draftGoesOn(whole, n.slice(prefix.length), prefix !== moved), moved: whole, grown: true };
  const add = draftGoesOn(at < 0 ? v : v.slice(moved.length - at).trimStart(), n, true);
  return add && { ...add, moved: v, grown: false };
}

module.exports = {
  PUTBACK_ITEM_MAX_CHARS, PUTBACK_TOTAL_MAX_CHARS, PUTBACK_SEP, PUTBACK_MAX_ITEMS, PUTBACK_BELT_MAX,
  droppedRecordFor, queueDroppedOf, mergeDraft, landDraftPrepend, putbackNotice, drainedWasStopped, beltValue, noteBelt,
  DRAFT_LANDING_TABLE, landDraft, draftGoesOn, lateDraft,
};
