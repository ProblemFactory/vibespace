'use strict';
// STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer — the owner, 2026-10-24: «可以丢弃但是把内容回填到输入框»,
// amending the 2026-09-07 law «Stop clears the queue, every harness»). Stop still DROPS the queue — nothing queued runs
// after it (the 2026-09-07 reason holds: queued items ran the instant Stop landed = the agent kept working) — and what it
// dropped comes back into the input box, once, on every open client:
//   · the WRAPPER says what it dropped: ONE `queue_dropped` record per Stop, between the per-item `queue_op_result
//     {reason:'stopped'}` results and the emptied `queue_changed` (acp / agy / codex; each carries an inline TWIN of
//     droppedRecordFor below, and test-queue-putback pins every twin to this one);
//   · the SERVER's ONE writer (src/server/queue-putback.js, at session-stdout's feedLive gate) prepends the texts to the
//     session's draft as an ABSOLUTE value whose op carries `prepended` (the prefix's length);
//   · every CLIENT lands that op as a prefix over its LIVE box (landDraftPrepend — unsaved typing kept, caret shifted)
//     — the first row of landDraft, THE verdict for every draft another client saved (lane draft-focus-guard)
//     and the arrival rule always applies it (src/sync-arrival.js, the delta row); a toast says how many (putbackNotice).
// A codex row the app-server had DRAINED under the sweep, whose own turn is the one Stop interrupts, comes back too,
// marked `started: true` (lane codex-interrupted-putback — the owner, 2026-10-25: «可以 按照你推荐来»: a duplicate send
// is cheaper than a lost message); drainedWasStopped is the rule, judged by the TURN's state, never by a clock.
// The person's rows only: a peer / nudge / retry / system row goes back through its own ladder. Attachments are named
// (descriptors): the draft is a string. A PICTURE comes back beside it, out of the message's own card (row B-1e68, src/server/draft-pictures.js). PURE — imports nothing: the bundle (src/lib/chat-input.js),
// the server door, ws-handler's belt and the normalizer base (src/message-window.js) share it.

// A person's words come back WHOLE (主开发 r19200): the box they were typed in and the drafts behind it know no length, and the bubble that has the rest goes with the next draw of the window. This bound is a million characters of a message, more than
// a program can read in one go, and five of all together; it is there so that no record is without end. (It was 20000 of a message, the bound of an edit in the queue.)
const PUTBACK_ITEM_MAX_CHARS = 1000000;
const PUTBACK_TOTAL_MAX_CHARS = 5000000; // text carried in ONE record; rows past it are counted (`omitted`), not carried
const PUTBACK_SEP = '\n\n';              // between put-back rows, and between the put-back and the draft it lands on
const PUTBACK_MAX_ITEMS = 500;           // a record's rows, bounded (a reader never walks an unbounded array)
const PUTBACK_BELT_MAX = 4;              // the put-backs a session remembers for the server belt (beltValue)

const isVersion = (v) => Number.isSafeInteger(v) && v > 0;
const IMAGE_TYPES = new Set(['image', 'localImage']);

/** THE RECORD's payload — the person's rows Stop removed, oldest first, whole up to a million characters (a cut is never inside a
 *  surrogate pair), rows past five million in one record counted as `omitted`, attachments as descriptors;
 *  a row that had started and was stopped carries `started: true` (absent otherwise — the older shape, unchanged).
 *  Each wrapper carries a BYTE-IDENTICAL inline twin of this function; test-queue-putback
 *  pins every twin's text to this one and drives them on one fixture. */
function droppedRecordFor(rows, { dropId, turnId } = {}) {
  const ITEM_MAX = 1000000, TOTAL_MAX = 5000000;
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
  return { dropId, by: typeof p.by === 'string' && p.by ? p.by.slice(0, 32) : 'stop', turnId: typeof p.turnId === 'string' && p.turnId ? p.turnId : null, items, omitted, ...(kept ? { kept } : {}), ...(keptIds.length ? { keptIds } : {}), ...(landed ? { landed } : {}), ...(landedIds.length ? { landedIds } : {}), ...(acts ? { acts } : {}), ...(p.goal === true ? { goal: true } : {}) };
}

/** WHAT WAITED WITH A WRAPPER THAT GAVE NOTHING BACK (row B-b79a): one that ends says the person's words itself (`queue_dropped`, by «exit»); one that is ended from outside cannot. So its
 *  file says at any moment what that record would hold (`left`: the words whole, the pictures by name, what was cut or too long; `goal`: a goal it had paused for them stays paused), under the
 *  id that record has: read where both are there it is one put-back. → the record, validated, or null. `meta`: the file, read at the session's end */
function leftWaitingOf(meta) {
  const left = meta && typeof meta === 'object' && meta.left && typeof meta.left === 'object' ? queueDroppedOf({ ...meta.left, type: 'queue_dropped' }) : null;
  return left && (left.items.length || left.omitted || left.goal) ? { type: 'queue_dropped', ...left } : null;
}
/** THE MARK OF THOSE WORDS (that record's id, how many, how long, how many it left out): the hub that gave them back writes it into the run's own record (`waitedBack`), and at a later end of that run asks
 *  by it whether they were (src/server/queue-putback.js `atEnd`). null: nothing waited */
function leftMark(left) {
  return left && Array.isArray(left.items) ? [left.dropId, left.items.length, left.items.reduce((n, it) => n + String((it && it.text) || '').length, 0), left.omitted || 0].join(' ') : null;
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
  Object.freeze({ why: 'putback', act: 'replace', when: 'the op carries `prepended` > 0 (Stop put the dropped queue back)', then: 'the PREFIX lands in front of the live box (landDraftPrepend), saved once where that differs from the op; a box that begins with those very words keeps them, once' }),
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
    // A box that begins with those very words has them already (its page put them there itself, away from the hub: row B-fea9): not a second time; what it holds is saved over the store, where they stand twice
    const prefix = inc.slice(0, prepended), whole = prefix.endsWith(PUTBACK_SEP) ? prefix.trimEnd() : '';
    if (whole && (cur === whole || cur.startsWith(prefix))) return { act: 'replace', why: 'putback', value: cur, selStart: Number.isSafeInteger(selStart) ? selStart : cur.length, selEnd: Number.isSafeInteger(selEnd) ? selEnd : cur.length, save: cur !== inc };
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
 *  shortened (ITEM_MAX), omitted = rows past the record's TOTAL_MAX (not carried at all), started = those of the n that
 *  had already started and were stopped (`started: true`, codex — the toast names them), kept = messages handed to the
 *  stopped turn that the CLI still held — they stay with it, unanswered; landed = handed messages the model had already
 *  read (claude, lane claude-steer-inject — the toast names each count that is not 0); acts = answers and commands of the person that
 *  the agent did not take in (B-4f35: no text of a message, so nothing comes back into the box); goal =
 *  a goal that was paused for what waited stays paused. `pics` (row B-1e68) = what the hub found of the pictures in the messages' cards:
 *  `images` are then those alone that do NOT come back (`left`), `back` all that do, and `alone` those of them whose message had no words, which `n` does not count. */
function putbackNotice(d, pics = null) {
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
  if (pics) images = pics.left;
  const names = images > 0 && !pics ? items.flatMap((it) => (it && Array.isArray(it.attachments) ? it.attachments : [])).filter((a) => a && IMAGE_TYPES.has(a.type) && a.name).map((a) => a.name) : images > 0 && pics.names || [];   // of the pictures that do not come back, where they have one
  return { n, images, ...(names.length ? { names: names.slice(0, 8) } : {}), ...(pics && pics.back > 0 ? { back: pics.back } : {}), ...(pics && pics.alone > 0 ? { alone: pics.alone } : {}), others, cut, omitted: d && Number.isSafeInteger(d.omitted) && d.omitted > 0 ? d.omitted : 0, started, ...(kept ? { kept } : {}), ...(landed ? { landed } : {}), ...(d && Number.isSafeInteger(d.acts) && d.acts > 0 ? { acts: d.acts } : {}), ...(d && d.goal === true ? { goal: true } : {}) };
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
  // …oldest first: a page whose box holds those very words at its head already (it had kept them itself while it was away) does not get them a second time
  return newer.reduceRight((v, { prefix }) => (v.startsWith(prefix) || (v !== '' && v === prefix.trimEnd()) ? v : prefix + v), typeof value === 'string' ? value : '');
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
/** …AND WHAT A PAGE STILL WRITES UNDER THE ENDED RUN after its words went on (主开发 r17202). A SAVE IS THAT PAGE'S WHOLE BOX, no piece of news: a page that was away sends all it saved,
 *  one behind the other. So the hub keeps, front to back, the PIECES those words are made of (ids, text and numbers, nothing else):
 *    { text, at, by }              what stood in the old box, by who wrote it last there: each put-back an end laid in front, then the words behind it (frontOf)
 *    { text, by, late: true, old } what a late save laid; `old` = of that page's box, what had left the new one by then (sent, changed): its next save holds it still
 *  WHOSE PLACE a save takes (lateDraft), whole: longer, shorter, changed in the middle, or empty —
 *    · the piece this very page (`by`) wrote before; else the pieces it had SEEN (`basedOn` ≥ `at`, or its own), as long as it wrote before it heard that they went on
 *      (`gone`: from then on its old box may have been emptied by the move itself, and what it holds says nothing of them);
 *    · else, of a page nobody can say that of, the words its text goes on FROM (it begins with them, see shortWord): all of them stand in it, none is lost.
 *  A page that had not seen them puts its text in front, once: its next save is the first rule's. WHERE WHAT IT WOULD REPLACE STANDS NO MORE (sent, or changed by a person) only what is new
 *  AS A WHOLE goes in front: whole parts, between blank lines, never a piece inside another word (newParts). An empty box takes away what it held, never what it had not seen. */
const isGap = (c) => /\s/.test(c);
/** A text that begins with the old one goes on from it (r17229) — but ONE SHORT WORD of a script that sets its words apart may only look so: «ok», then «okay, do it». Chinese, Japanese, Thai and
 *  their like set none apart: there a text goes on with the very next sign, and a word cut in half («please chec») goes on with its own next letter */
const LETTER = '(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}])[\\p{L}\\p{M}\\p{N}_]';
const letterFirst = new RegExp('^' + LETTER, 'u'), shortWord = new RegExp(`^(?:${LETTER}){1,8}$`, 'u');
/** from `i` on, by `step`: nothing but blanks to the `end`, or to a blank line? */
const free = (box, i, step, end) => { let lines = 0; for (; i !== end && isGap(box[i]); i += step) if (box[i] === '\n') lines++; return i === end || lines > 1; };
/** where `text` stands in `box` as whole parts (at its ends, or between blank lines) → [from, to), or null */
function standsAt(box, text) {
  const t = text.trim();
  if (!t) return null;
  for (let i = box.indexOf(t); i >= 0; i = box.indexOf(t, i + 1)) if (free(box, i - 1, -1, -1) && free(box, i + t.length, 1, box.length)) return [i, i + t.length];
  return null;
}
/** `text` in the place of `old` in `box`, the rest as it is (blank: `old` goes, with its blank line) → the box, or null: `old` does not stand there */
function swapPart(box, old, text) {
  const at = standsAt(box, old);
  if (!at) return null;
  let head = box.slice(0, at[0]); const tail = box.slice(at[1]);
  if (text.trim()) {   // it brings its own first blanks: those the old text began with go (they grew with each save), never the blank line that sets it apart
    const lead = old.slice(0, old.length - old.trimStart().length); let n = 0;
    while (n < lead.length && n < head.length && head[head.length - 1 - n] === lead[lead.length - 1 - n]) n++;
    const less = head.slice(0, head.length - n), before = less + text.slice(0, text.length - text.trimStart().length);
    if (free(before, before.length - 1, -1, -1)) head = less;
    return head + (tail ? text.trimEnd() : text) + tail;
  }
  return !head.trim() ? tail.trimStart() : !tail.trim() ? head.trimEnd() : head + tail.trimStart();
}
const partsOf = (text) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
/** what of `text` is new as a whole part beside the texts `known`; of a part that goes on from a known one in its next line, the lines behind it → { text, old: its parts that are known } */
function newParts(text, known) {
  const have = new Set(known.filter(Boolean).flatMap(partsOf)), sizes = new Set([...have].map((p) => p.length)), fresh = [], old = [];
  for (const p of partsOf(text)) {
    let from = have.has(p) ? p.length : 0;
    for (let nl = p.lastIndexOf('\n'); nl > 0 && !from; nl = p.lastIndexOf('\n', nl - 1)) if (sizes.has(nl) && have.has(p.slice(0, nl))) from = nl;
    if (from) old.push(p.slice(0, from));
    if (from < p.length) fresh.push(p.slice(from).trim());
  }
  return { text: old.length ? fresh.join(PUTBACK_SEP) : text, old: old.join(PUTBACK_SEP) };
}
/** the pieces of what went on: `moved` as it stood, `writes` = SyncStore lastWrites */
function frontOf(moved, { laid = [], at = 0, by = null } = {}) {
  const out = []; let rest = typeof moved === 'string' ? moved : '';
  for (const l of laid) {
    if (!rest.startsWith(l.prefix)) return [{ text: moved, at: Math.max(at, laid[0].at), by: null }];   // not made of these: nothing is said of its parts
    out.push({ text: l.prefix, at: l.at, by: null }); rest = rest.slice(l.prefix.length);
  }
  return [...out, { text: rest, at, by }];
}
/** `was` = all that went on, `now` = the new box, `value` = the save → null: nothing changes · { text, pieces, put }: `put` stands in front of the box · { text, pieces, old, fresh }: `fresh`
 *  stands where `old` stood */
function lateDraft({ pieces = [], gone = Infinity, was = '', now = '', value = '', basedOn, by = null } = {}) {
  const v = typeof value === 'string' ? value : '', box = typeof now === 'string' ? now : '', textOf = (list) => list.map((p) => p.text).join('');
  const mine = by ? pieces.findIndex((p) => p.late && p.by === by) : -1;
  let a = mine, b = mine + 1;
  if (mine < 0 && Number.isSafeInteger(basedOn) && basedOn < gone) {
    const saw = (p) => !p.late && (p.at <= basedOn || (!!by && p.by === by));   // asked of each piece by itself: what another page typed behind a put-back this one had seen stays
    a = pieces.findIndex(saw);
    for (b = a + 1; a >= 0 && b < pieces.length && saw(pieces[b]);) b++;
  }
  const inFront = (text, old, rest) => { const put = text.endsWith(PUTBACK_SEP) ? text : text + PUTBACK_SEP; return { text: put + box, put, pieces: [{ text, by, late: true, old }, ...rest] }; };
  if (a >= 0) {
    const stood = textOf(pieces.slice(a, b)), left = mine < 0 ? '' : pieces[a].old, text = left ? newParts(v, [left]).text : v;
    const others = [...pieces.slice(0, a), ...pieces.slice(b)], inPlace = () => [...pieces.slice(0, a), { text, by, late: true, old: left }, ...pieces.slice(b)];
    if (text.trim() === stood.trim()) return null;
    if (stood.trim()) {
      const t = swapPart(box, stood, text);
      if (t !== null) return { text: t, old: stood, fresh: text, pieces: inPlace() };
      const n = newParts(v, [left, stood, box]);
      return n.text.trim() ? inFront(n.text, [left, stood, n.old].filter((x) => x.trim()).join(PUTBACK_SEP), others) : null;
    }
    const ahead = textOf(pieces.slice(0, a).filter((p) => !p.late)), both = ahead.trimEnd() + PUTBACK_SEP + text, t = swapPart(box, ahead, both);   // it typed behind words it had not seen come back
    return t !== null ? { text: t, old: ahead, fresh: both, pieces: inPlace() } : inFront(text, left, others);
  }
  if (!v.trim()) return null;
  const goesOn = (from) => { const f = from.trimEnd(); return !!f.trim() && v.startsWith(f) && !(shortWord.test(f.trim()) && letterFirst.test(v.slice(f.length, f.length + 2))); };
  const first = pieces.findIndex((p) => !p.late), went = pieces.filter((p) => !p.late), whole = textOf(went);
  for (let cut = 0; cut >= 0;) {   // …from all that went on, or from its end behind a blank line
    const from = whole.slice(cut), t = goesOn(from) ? swapPart(box, from, v) : null;
    if (t !== null) return v.trim() === from.trim() ? null : { text: t, old: from, fresh: v, pieces: [...pieces.slice(0, first), ...(cut ? [{ text: whole.slice(0, cut), at: went[0].at, by: null }] : []), { text: v, by, late: true, old: '' }, ...pieces.slice(first + went.length)] };
    const next = whole.indexOf(PUTBACK_SEP, cut); cut = next < 0 ? -1 : next + PUTBACK_SEP.length;
  }
  for (const [i, p] of pieces.entries()) {
    const t = p.late && goesOn(p.text) ? swapPart(box, p.text, v) : null;
    if (t !== null) return v.trim() === p.text.trim() ? null : { text: t, old: p.text, fresh: v, pieces: [...pieces.slice(0, i), { ...p, text: v, by }, ...pieces.slice(i + 1)] };
  }
  const n = newParts(v, [box, was, ...pieces.flatMap((p) => [p.text, p.old])]);
  return n.text.trim() ? inFront(n.text, n.old, pieces) : null;
}
/** …and the belt of the run that box is of: a page that had not seen the piece is given the one that stands there now */
function beltSwap(belt, old, text) {
  return (Array.isArray(belt) ? belt : []).flatMap((e) => {
    const p = e && typeof e.prefix === 'string' ? swapPart(e.prefix, old, text) : null;
    return p === null ? [e] : p.trim() ? [{ version: e.version, prefix: p.trimEnd() + PUTBACK_SEP }] : [];
  });
}

module.exports = {
  PUTBACK_ITEM_MAX_CHARS, PUTBACK_TOTAL_MAX_CHARS, PUTBACK_SEP, PUTBACK_MAX_ITEMS, PUTBACK_BELT_MAX,
  droppedRecordFor, queueDroppedOf, leftWaitingOf, leftMark, mergeDraft, landDraftPrepend, putbackNotice, drainedWasStopped, beltValue, noteBelt,
  DRAFT_LANDING_TABLE, landDraft, draftGoesOn, lateDraft, frontOf, standsAt, swapPart, newParts, beltSwap,
};
