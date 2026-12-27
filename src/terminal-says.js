'use strict';
/**
 * PURE (imports nothing) — WHAT A CLAUDE TERMINAL SAYS OF ITSELF (row B-1c52, unit 2). Claude Code writes, in the one small record it keeps
 * for each of its processes (sessions/<pid>.json, which the hub reads for the conversation's id already), whether it works, waits for the
 * person or stands idle, and for what it waits. This file is the table of those words, the identity of ONE wait, what a row shows, and the
 * words of the one For-you item. The reading is src/server/terminal-says.js.
 *
 * NOT KNOWN IS NEVER IDLE. A word that is not in the table, a missing one (an older build; the first moment after a start; the question of
 * trust, where the record has none), half a file, a record of another process than this terminal's own program: null, and no item.
 *
 * THIS WORD IS SHOWN AND NOTHING ACTS ON IT. `turnOf` and `turnKnown` (src/server/turn-facts.js) stay the chats' own: whoever starts a turn,
 * hands a message over, stops a browser or restarts a program asks those, and hears of a terminal what it heard before.
 */
const i18nKey = (s) => s;   // marks a dictionary key (src/lib/i18n-zh.js, i18n-ja.js)

/** `status` in the record → our word */
const STATUS = Object.freeze({ busy: 'working', idle: 'idle', waiting: 'waiting' });
/** `waitingFor` in the record → the kind of thing it waits for; `tells`: a wait of that kind that lasts is told in For you. «dialog open» is a menu that
 *  the person opened with a command of their own (/model, /status …): the list says it, and nobody is reminded of it */
const WAITS = Object.freeze({
  'permission prompt': Object.freeze({ kind: 'permission', tells: true }),
  'input needed': Object.freeze({ kind: 'input', tells: true }),
  'dialog open': Object.freeze({ kind: 'dialog', tells: false }),
});
const KINDS = Object.freeze(Object.fromEntries(Object.values(WAITS).map((w) => [w.kind, w])));
const inTable = (table, word) => (typeof word === 'string' && Object.hasOwn(table, word) ? table[word] : null);

/** One record → { is: 'working' | 'waiting' | 'idle', kind, at } or null: not known. `prog` = { pid, start }, the terminal's own program as the kernel names it:
 *  a record that another process wrote (a number used again) says nothing here. `at` = when the word was written, by the program's clock, or null */
function saysOf(rec, prog) {
  if (!rec || typeof rec !== 'object' || rec.unreadable || !prog) return null;
  if (Number(rec.pid) !== prog.pid || rec.procStart == null || String(rec.procStart) !== String(prog.start)) return null;
  const is = inTable(STATUS, rec.status); if (!is) return null;
  const at = Number.isSafeInteger(rec.statusUpdatedAt) && rec.statusUpdatedAt > 0 ? rec.statusUpdatedAt : null;
  if (is !== 'waiting') return { is, kind: null, at };
  const w = inTable(WAITS, rec.waitingFor);
  return w ? { is, kind: w.kind, at } : null;
}

/**
 * ONE WAIT, by the time its program wrote for it → { key, from, kind } or null: it does not wait. That time stands in the record, so a hub that starts anew finds
 * the same wait under the same key, and nothing of it is kept. `was` = the wait that stood before this reading:
 * the same kind with another time is still that wait, unless a key was typed into the terminal since it began (`typedAt`): nobody answers without one.
 * A time that lies ahead of the clock counts from now: it neither files at once nor never.
 */
function waitOf(was, says, now, typedAt = 0) {
  if (!says || says.is !== 'waiting') return null;
  const key = says.at || now;
  if (was && was.kind === says.kind && (!says.at || key === was.key || !(typedAt > was.from))) return was;
  return { key, from: Math.min(key, now), kind: says.kind };
}
/** when a wait is told: a while after it began, and a key typed into that very terminal begins the while anew (somebody stands at it) */
const dueAt = (wait, typedAt, ms) => Math.max(wait.from, Number(typedAt) || 0) + ms;
const tells = (wait) => !!(wait && KINDS[wait.kind] && KINDS[wait.kind].tells);

/** THE ITEM. Its key names the window and the wait, whatever its conversation is called by then */
const ACTION = 'terminal-waits';
const KEY = 'terminal-waits:';
const itemKeyOf = (id, wait) => `${KEY}${id}:${wait.key}`;
const TEXT = Object.freeze({
  permission: i18nKey('{name} is waiting for you: its terminal asks for a permission'),
  input: i18nKey('{name} is waiting for you: its terminal needs an answer'),
});
const DETAIL = i18nKey('What it asks stands only in its window. Open it and answer there. This goes away by itself when it goes on.');
const A_CONVERSATION = i18nKey('A conversation');
/** the kind alone: what is asked is not in the record, and no word of the screen is ever here */
function itemFor(id, wait, { name = '', cid = null } = {}) {
  const key = TEXT[wait.kind], said = String(name || '').trim();
  return {
    text: key.replace('{name}', () => said || A_CONVERSATION), detail: DETAIL,
    i18n: { text: { key, params: { name: said || { key: A_CONVERSATION } } }, detail: [{ key: DETAIL }] },
    action: { type: ACTION, sessionId: String(id), ...(cid ? { cid: String(cid) } : {}) },
    itemKey: itemKeyOf(id, wait),
  };
}

/** WHAT A ROW SHOWS, for every place of the page that shows a state (the card's chip, the board's order and filter, the title bar) → { state, kind, derived } or null: nothing.
 *  `declared` = the state its agent, or the person, set; `blinks` = its window on this page blinks for the person. `state` is a board state, or one of three that only a terminal has:
 *  'waits' (it stands over a declared word while it lasts), 'idle', and 'running': it runs, and nothing tells whether it works or waits */
function shownOf({ live = false, terminal = false, says = null, declared = null, blinks = false } = {}) {
  const own = (state, kind = null) => ({ state, kind, derived: true });
  if (!live) return declared && declared !== 'working' && declared !== 'needs-input' ? { state: declared, kind: null, derived: false } : null;   // (those two tell of a process that runs no more)
  if (terminal && says && says.is === 'waiting') return own('waits', says.kind);
  if (declared) return { state: declared, kind: null, derived: false };
  if (terminal && says) return own(says.is);
  if (blinks) return own('needs-input');
  return own(terminal ? 'running' : 'working');
}

module.exports = { STATUS, WAITS, saysOf, waitOf, dueAt, tells, ACTION, KEY, itemKeyOf, itemFor, TEXT, DETAIL, shownOf };
