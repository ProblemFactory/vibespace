'use strict';
/**
 * THE FILL OF A DESKTOP APP's WINDOW BY THE PERSON's PRESSES — PURE (imports only hidden-chars — PURE → PURE; CJS so the
 * fill engine, the routes, the CLI's answer and the bundle spell ONE record, ONE set of rows and ONE sentence). Row B-47aa,
 * unit U1 (主开发 r6158: the owner's «A», revision 2 of the design; r6159: the plan's yes and its four musts).
 *
 * THE INVARIANT — THE USE LAW ON A WINDOW (design q-043 D1 「用途，不给值」): the agent ASKS for rows and gets a purpose,
 * then ONE sentence — how many rows the person typed, never which, never a value, never a length. Every row is typed by ONE
 * press of the PERSON into the box that holds the focus in that window (U1: the keys road; U2 adds the boxes the app shows,
 * U3 the steps).
 *
 *   · A ROW is ONE field of ONE vault entry, or ONE plain line the agent writes:
 *       web-login:<origin>#<user>/account   the login's account name — TYPED from the entry, read at the press (r6256 M5:
 *                                           never the agent's text); shown before it as the entry's own name
 *       web-login:<origin>#<user>/secret    its secret word (dots)
 *       web-login:<origin>#<user>/code      its paired two-step code, made at the press (dots, shown to nobody)
 *       totp:<name>/code                    a two-step code entry's code, made at the press (dots)
 *       secret:<name>/value                 a key or a password no card holds — a PIN, a licence, one long value (dots)
 *       plain «label» = «value»             a server address, a tenant: the agent's own words, SHOWN WHOLE before the
 *                                           press and the ONLY thing of the agent's that is ever typed (r6159); an
 *                                           entry's row never carries a value from the agent.
 *   · THE RECORD (one open a window): { id 'wf-…' (the purpose), handle, label (the window's own title), app, sessionId,
 *     conversationKey, why (the agent's words, never checked), rows, state 'asked' → 'open' (the person's first press, set
 *     BEFORE its typing runs — r6256 M1: the span starts) → 'done', how, askedAt, openedAt, doneAt }. A row: { id, kind, entry, field, label, secret, shown, by
 *     ('agent' | 'person'), state 'waiting' | 'typed' | 'unknown' | 'failed', why }.
 *   · ONE TYPING A PRESS (r6159 (D)): a press that failed or whose end is not known is never repeated by itself — the row
 *     says «not known whether it was typed» and only the person's next press types it again.
 *   · WHAT THE PERSON SEES (`personView`): the rows, the shown words of an account or a plain row, DOTS for every secret —
 *     no value of a secret ever leaves the engine, to the person's screen either; what the AGENT sees: the purpose, the
 *     refusals by name, and at the end ONE sentence (`sentenceOf`).
 *
 * The agent's words here are English (agent-facing, never t()); the person's words are t() keys in the client.
 * Gate: scripts/test-window-fill.mjs.
 */

const HC = require('./hidden-chars.js');

const STATES = Object.freeze(['asked', 'open', 'done']);
const ROW_STATES = Object.freeze(['waiting', 'typed', 'unknown', 'failed']);
const HOWS = Object.freeze(['done', 'closed', 'window-gone', 'withdrawn', 'cleared', 'asker-ended']);
const LIMITS = Object.freeze({ rows: 12, whyChars: 300, labelChars: 80, plainChars: 300, entryChars: 400 });
const ID_RE = /^wf-[0-9a-f]{8}$/;
const ROW_ID_RE = /^r[0-9]{1,3}$/;
const ACTION_TYPE = 'window-fill';
const LOGIN_FIELDS = Object.freeze(['account', 'secret', 'code']);

const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
// r6256 M4: a control character (C0, DEL, C1) — typed as keys it would press Tab, Enter or worse mid-value
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f]/;
const hasHidden = (s) => { HC.HIDDEN_RE.lastIndex = 0; const hit = HC.HIDDEN_RE.test(s); HC.HIDDEN_RE.lastIndex = 0; return hit; };
/** One line of words: whitespace runs (line breaks too) become one space; a hidden / reordering character is dropped. */
function cleanLine(s, max) {
  const one = str(s).replace(/[\u0000-\u001f\u007f\s]+/g, ' ').replace(HC.HIDDEN_RE, '').trim();
  const cps = [...one];
  return cps.length <= max ? one : cps.slice(0, Math.max(0, max - 1)).join('').trimEnd() + '…';
}
/** A plain value is typed AS WRITTEN — so it may not be cut, and may hold no control or hidden character at all. */
function plainValueVerdict(v) {
  const s = str(v);
  if (!s.trim()) return { ok: false, why: 'a plain row needs a value' };
  if ([...s].length > LIMITS.plainChars) return { ok: false, why: `a plain row's value is at most ${LIMITS.plainChars} characters` };
  if (/[\u0000-\u001f\u007f]/.test(s)) return { ok: false, why: 'a plain row\'s value may hold no line break, tab or control character' };
  HC.HIDDEN_RE.lastIndex = 0;
  if (HC.HIDDEN_RE.test(s)) { HC.HIDDEN_RE.lastIndex = 0; return { ok: false, why: 'a plain row\'s value may hold no hidden or reordering character' }; }
  HC.HIDDEN_RE.lastIndex = 0;
  return { ok: true, value: s };
}
const rowRefusal = (why) => ({ ok: false, code: 'fill_ask_row', why });

/** ONE agent row spec → `{ok, row}` | `{ok:false, code:'fill_ask_row', why}`. An ENTRY's row names an entry and a field,
 *  never a value; a plain row is `{plain:{label, value}}`. */
function rowOf(spec) {
  if (spec && typeof spec === 'object' && spec.plain) {
    const label = cleanLine(spec.plain.label, LIMITS.labelChars);
    if (!label) return rowRefusal('a plain row needs a label (what the box asks for — «Server», «Tenant»)');
    const v = plainValueVerdict(spec.plain.value);
    if (!v.ok) return rowRefusal(v.why);
    return { ok: true, row: { kind: 'plain', entry: null, field: null, label, secret: false, shown: v.value, value: v.value } };
  }
  const s = str(spec).trim();
  if (!s || s.length > LIMITS.entryChars) return rowRefusal('a row is «<entry>/<field>» — e.g. web-login:https://mail.example.test#me@example.test/account');
  if (/[\u0000-\u001f\u007f\s]/.test(s)) return rowRefusal('a row names an entry and a field — no spaces, no line breaks');
  if (hasHidden(s)) return rowRefusal('a row names an entry and a field — no hidden or direction-changing character');   // r6256 M5
  const cut = s.lastIndexOf('/');
  if (cut <= 0) return rowRefusal(`«${cleanLine(s, 80)}» names no field — end it with /account, /secret, /code or /value`);
  const entry = s.slice(0, cut), field = s.slice(cut + 1);
  if (/^web-login:/.test(entry)) {
    const m = /^web-login:([a-z][a-z0-9+.-]*:\/\/[^#]+)#(.+)$/i.exec(entry);
    if (!m) return rowRefusal('a website login is web-login:<site address>#<account name>');
    if (!LOGIN_FIELDS.includes(field)) return rowRefusal(`a website login's field is account, secret or code — not «${cleanLine(field, 40)}»`);
    const user = m[2];
    // the account row SHOWS the entry's own name before the press; the press types the vault's account name (and shows it after)
    if (field === 'account') return { ok: true, row: { kind: 'login', entry, field, label: 'account name', secret: false, shown: user } };
    return { ok: true, row: { kind: 'login', entry, field, label: field === 'secret' ? 'secret word' : 'two-step code', secret: true, shown: null } };
  }
  if (/^totp:[^/]+$/.test(entry)) {
    if (field !== 'code') return rowRefusal('a two-step code entry\'s field is code');
    return { ok: true, row: { kind: 'code', entry, field, label: 'two-step code', secret: true, shown: null } };
  }
  if (/^secret:[^/]+$/.test(entry)) {
    if (field !== 'value') return rowRefusal('a key or a password no card holds has one field: value');
    return { ok: true, row: { kind: 'secret', entry, field, label: 'value', secret: true, shown: null } };
  }
  return rowRefusal(`«${cleanLine(entry, 80)}» is not an entry a window fill types from — a website login (web-login:…), a two-step code (totp:…) or a key or password no card holds (secret:…)`);
}

/** The agent's ask → `{ok, rec}` | a refusal by name with its recipe. `specs` are entry rows; `plains` `{label, value}`. */
function askRecord({ id, handle, label = '', app = '', sessionId = null, conversationKey = null, why = '', specs = [], plains = [], at = 0 } = {}) {
  if (!ID_RE.test(str(id))) return { ok: false, code: 'bad-request', why: 'no purpose id' };
  const all = [...(Array.isArray(specs) ? specs : []), ...(Array.isArray(plains) ? plains.map((p) => ({ plain: p })) : [])];
  if (!all.length) return { ok: false, code: 'fill_ask_empty', why: 'name at least one row — `--row <entry>/<field>` or `--plain "Label=value"`' };
  if (all.length > LIMITS.rows) return { ok: false, code: 'fill_ask_row', why: `at most ${LIMITS.rows} rows a fill` };
  const rows = [];
  for (const sp of all) {
    const r = rowOf(sp);
    if (!r.ok) return r;
    rows.push({ ...r.row, id: `r${rows.length + 1}`, by: 'agent', state: 'waiting', why: null });
  }
  return { ok: true, rec: { id, handle: str(handle), label: cleanLine(label, 200), app: cleanLine(app, 80), sessionId, conversationKey, why: cleanLine(why, LIMITS.whyChars), rows, nextRow: rows.length + 1, state: 'asked', how: null, askedAt: at, openedAt: 0, doneAt: 0 } };
}
const isOpen = (rec) => !!rec && (rec.state === 'asked' || rec.state === 'open');
const rowById = (rec, rowId) => (rec && Array.isArray(rec.rows) ? rec.rows.find((r) => r.id === rowId) || null : null);

/** THE PERSON edits the list: add (an entry row or a plain row), remove, move up / down. → `{ok, rec}` | `{ok:false, code, why}` */
function editRows(rec, op = {}) {
  if (!isOpen(rec)) return { ok: false, code: 'fill_done', why: 'this fill has ended' };
  const rows = rec.rows.slice();
  if (op.op === 'add') {
    if (rows.length >= LIMITS.rows) return { ok: false, code: 'fill_ask_row', why: `at most ${LIMITS.rows} rows` };
    const r = rowOf(op.plain ? { plain: op.plain } : op.spec);
    if (!r.ok) return r;
    rows.push({ ...r.row, id: `r${rec.nextRow}`, by: 'person', state: 'waiting', why: null });
    return { ok: true, rec: { ...rec, rows, nextRow: rec.nextRow + 1 } };
  }
  const i = rows.findIndex((r) => r.id === op.row);
  if (i < 0) return { ok: false, code: 'no_row', why: 'no such row' };
  if (op.op === 'remove') { rows.splice(i, 1); return { ok: true, rec: { ...rec, rows } }; }
  if (op.op === 'up' || op.op === 'down') {
    const j = op.op === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= rows.length) return { ok: true, rec };
    [rows[i], rows[j]] = [rows[j], rows[i]];
    return { ok: true, rec: { ...rec, rows } };
  }
  return { ok: false, code: 'bad-request', why: 'op is add, remove, up or down' };
}

/** May the person's press type this row now? */
function pressVerdict(rec, rowId) {
  if (!isOpen(rec)) return { ok: false, code: 'fill_done', why: 'this fill has ended' };
  const row = rowById(rec, rowId);
  if (!row) return { ok: false, code: 'no_row', why: 'no such row' };
  return { ok: true, row, opens: rec.state === 'asked' };
}
/** r6256 M3 — ONLY THAT WINDOW: a window whose display the app does not own (the shared Desktop rung: the keys would land in
 *  whatever holds that desktop's focus) or a paired machine's app shown as a local window (RemoteApp: the keys go to that
 *  machine) is refused by name, at the ask and at the press. `info` = the window engine's fillInfoOf. → null | {code, why} */
function displayVerdict(handle, info) {
  const h = str(handle);
  if (info && info.remote) return { code: 'fill_ask_remote', why: `${h} is a paired machine's app shown here as a local window (${str(info.remote)}) — its keys go to that machine; a fill types only into an app on this VibeSpace's own displays. Ask the user to type it there themselves` };
  if (info && info.ownsDisplay === false) return { code: 'fill_ask_shared_desktop', why: `${h} is an app on the shared Desktop — a display it does not own, so the keys would land in whatever holds the Desktop's focus. Ask the user to type it there themselves, or to start the app in a window of its own` };
  return null;
}
/** r6256 M4: a value from the vault is typed as keys only when it holds no control character — refused BY NAME before anything
 *  is typed (the words name no length and no character). */
function valueVerdict(text) {
  return CONTROL_RE.test(str(text)) ? { ok: false, code: 'value_has_control', why: 'the stored value holds a tab, a line break or a control character — typed as keys it would press them; the person types it themselves' } : { ok: true };
}
/** The person's FIRST press opens the fill — set BEFORE its typing runs (r6256 M1: every end lifts the span from here). */
const openRecord = (rec, { at = 0 } = {}) => (rec && rec.state === 'asked' ? { ...rec, state: 'open', openedAt: at } : rec);
/** ONE press's outcome → the record. `result`: `{ok:true}` typed · `{ok:false, partial:true}` or `{unknown:true}` NOT KNOWN
 *  (keys may have landed) · `{ok:false, code}` refused BEFORE anything was typed. Never a retry: the person presses again.
 *  `unprepared` = the machine cannot prepare keys (a fact of it, never of the value): kept on the fill, told once. */
function afterPress(rec, rowId, result = {}, { at = 0, shown = null } = {}) {
  const state = result.ok ? 'typed' : (result.partial || result.unknown) ? 'unknown' : 'failed';
  const why = state === 'typed' ? null : state === 'unknown' ? 'not_known' : str(result.code || 'failed');
  // `shown`: the account name the vault typed (never a secret's) — what was typed is shown whole after the press
  return { ...rec, ...(result.unprepared ? { unprepared: true } : {}), openedAt: rec.openedAt || (rec.state === 'open' ? at : 0), rows: rec.rows.map((r) => (r.id === rowId ? { ...r, state, why, ...(!r.secret && typeof shown === 'string' && state !== 'failed' ? { shown } : {}) } : r)) };
}
const typedCount = (rec) => (rec && Array.isArray(rec.rows) ? rec.rows.filter((r) => r.state === 'typed').length : 0);
const unknownCount = (rec) => (rec && Array.isArray(rec.rows) ? rec.rows.filter((r) => r.state === 'unknown').length : 0);
function endRecord(rec, how, { at = 0 } = {}) {
  if (!isOpen(rec)) return rec;
  return { ...rec, state: 'done', how: HOWS.includes(how) ? how : 'done', doneAt: at };
}

/** r16355 (3): the fixed words of a machine that cannot prepare keys — asked at every typing there, whatever the value holds, so they say
 *  nothing of one. The person's panel says the same (window-fill-panel.js). */
const UNPREPARED = 'this machine cannot prepare keys: a value with characters outside the keyboard map may not arrive whole';

/** THE AGENT's ONE SENTENCE at the end — how many rows, never which, never a value, never a length. */
function sentenceOf(rec) {
  const n = typedCount(rec), u = unknownCount(rec);
  const rows = (k) => `${k} row${k === 1 ? '' : 's'}`;
  const where = `«${rec.label || rec.handle}»`;
  const how = rec.how === 'closed' ? 'closed the fill panel' : rec.how === 'window-gone' ? 'the window ended' : rec.how === 'withdrawn' ? 'you withdrew the ask' : rec.how === 'cleared' ? 'the user cleared the ask in For you' : rec.how === 'asker-ended' ? 'your conversation ended' : 'pressed Done';
  const typed = n ? `the user typed ${rows(n)} in ${where} by their own presses` : `the user typed no row in ${where}`;
  const unk = u ? `; for ${rows(u)} it is not known whether it was typed` : '';
  const bare = rec.unprepared ? `; ${UNPREPARED}` : '';
  return `${typed}${unk}${bare} (purpose ${rec.id}; ${how}) — your verbs on that window run again; snapshot it before you go on`;
}
/** The agent's answer to its ask. */
function askAnswer(rec) {
  return `asked · purpose ${rec.id} · ${rec.rows.length} row${rec.rows.length === 1 ? '' : 's'} proposed. The user sees them on the live view of «${rec.label || rec.handle}», changes them as they like and types them by their own presses — no value and no length comes back to you. The answer is ONE sentence when they are done. From their first press until then your verbs on this window answer window_paused.`;
}
/** What the person's panel draws: the rows (a secret as dots — no value here at all), the agent's words as its words. */
function personView(rec) {
  if (!rec) return null;
  return {
    id: rec.id, handle: rec.handle, label: rec.label, app: rec.app, why: rec.why, state: rec.state, askedAt: rec.askedAt, openedAt: rec.openedAt, unprepared: !!rec.unprepared,
    rows: rec.rows.map((r) => ({ id: r.id, kind: r.kind, entry: r.entry, field: r.field, label: r.label, secret: !!r.secret, shown: r.secret ? null : r.shown, by: r.by, state: r.state, why: r.why })),
  };
}

module.exports = {
  STATES, ROW_STATES, HOWS, LIMITS, UNPREPARED, ID_RE, ROW_ID_RE, ACTION_TYPE, LOGIN_FIELDS,
  cleanLine, plainValueVerdict, rowOf, askRecord, isOpen, rowById, editRows, pressVerdict, displayVerdict, valueVerdict, openRecord, afterPress, typedCount, unknownCount,
  endRecord, sentenceOf, askAnswer, personView,
};
