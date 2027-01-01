'use strict';
/**
 * PURE (imports nothing) — WHAT A CLAUDE TERMINAL SAYS OF ITSELF (row B-1c52, unit 2). Claude Code writes, in the one small record it keeps
 * for each of its processes (sessions/<pid>.json, which the hub reads for the conversation's id already), whether it works, waits for the
 * person or stands idle, and for what it waits. This file is the table of those words, the identity of ONE wait, what a row shows, and the
 * words of the one For-you item. The reading is src/server/terminal-says.js.
 *
 * NOT KNOWN IS NEVER IDLE. A word that is not in the table, a missing one (an older build; the first moment after a start; the question of
 * trust, where the record has none), half a file, a record of another process than this terminal's own program: null, and no item. Beside
 * «waiting» alone a word that is not known, or none, hides nothing: it waits, for what is not known (`kind` null), and nobody is told.
 *
 * THIS WORD IS SHOWN AND NOTHING ACTS ON IT. `turnOf` and `turnKnown` (src/server/turn-facts.js) stay the chats' own: whoever starts a turn,
 * hands a message over, stops a browser or restarts a program asks those, and hears of a terminal what it heard before. One act of a person's is HELD BACK by it, and begun by it never: whether a prompt is the first since the program
 * rested (src/server/terminal-says.js restedAt, asked by src/server/window-standing.js alone: row B-0848, step two).
 */
const i18nKey = (s) => s;   // marks a dictionary key (src/lib/i18n-zh.js, i18n-ja.js)

/** `status` in the record → our word */
const STATUS = Object.freeze({ busy: 'working', idle: 'idle', waiting: 'waiting' });
/** `waitingFor` in the record → the kind of thing it waits for; `tells`: a wait of that kind that lasts is told in For you. «dialog open» is a menu that
 *  the person opened with a command of their own (/model, /status …): the list says it, and nobody is reminded of it. The last two are ASSUMED: they stand beside the three measured ones
 *  in the program (2.1.358), and that they are written into this very field is read off those neighbours, not measured */
const WAITS = Object.freeze({
  'permission prompt': Object.freeze({ kind: 'permission', tells: true }),
  'input needed': Object.freeze({ kind: 'input', tells: true }),
  'dialog open': Object.freeze({ kind: 'dialog', tells: false }),
  'sandbox request': Object.freeze({ kind: 'permission', tells: true }),
  'worker request': Object.freeze({ kind: 'permission', tells: true }),
});
const KINDS = Object.freeze(Object.fromEntries(Object.values(WAITS).map((w) => [w.kind, w])));
const inTable = (table, word) => (typeof word === 'string' && Object.hasOwn(table, word) ? table[word] : null);

/** a record under this program's number that another process wrote: the number was used again, or two machines share the folder. It says nothing of this terminal, and ends nothing */
const anothers = (rec, prog) => Number(rec.pid) !== prog.pid || (rec.procStart != null && String(rec.procStart) !== String(prog.start));
/** One record → { is: 'working' | 'waiting' | 'idle', kind, at } or null: not known. `prog` = { pid, start }, the terminal's own program as the kernel names it:
 *  a record that another process wrote (`anothers`) says nothing here. `at` = when the word was written, by the program's clock, or null */
function saysOf(rec, prog) {
  if (!rec || typeof rec !== 'object' || rec.unreadable || !prog) return null;
  if (rec.procStart == null || anothers(rec, prog)) return null;
  const is = inTable(STATUS, rec.status); if (!is) return null;
  const at = Number.isSafeInteger(rec.statusUpdatedAt) && rec.statusUpdatedAt > 0 ? rec.statusUpdatedAt : null;
  const w = is === 'waiting' ? inTable(WAITS, rec.waitingFor) : null;
  return { is, kind: w ? w.kind : null, at };
}

/** …and as the agent of a paired machine hands it on (src/claude-lock-rule.js saysThere), whatever that one sent → the same, with `since`: when the word was written, by THIS computer's clock. `lead` = how far that machine's clock is ahead of it */
function saysFrom(a, lead) {
  if (!a || !Object.values(STATUS).includes(a.is)) return null;
  const at = Number.isSafeInteger(a.at) && a.at > 0 ? a.at : null, kind = a.is === 'waiting' ? (typeof a.kind === 'string' && Object.hasOwn(KINDS, a.kind) ? a.kind : null) : null;
  return { is: a.is, kind, at, ...(at ? { since: at - lead } : {}) };
}

/**
 * ONE WAIT, by the time its program wrote for it → { key, from, kind, at, last } or null: it does not wait, or since when is not written (such a wait is shown, and told
 * nobody). That time stands in the record, so a hub that starts anew finds the same wait under the same key, and nothing of it is kept. `was` = the wait that stood
 * before this reading: the same kind with another time (`at`, the last one read) is still that wait, unless a key was typed into the terminal since (`typedAt`, against `last`):
 * nobody answers without one. A time that lies ahead of the clock counts from now, one that was kept before this computer's clock was set back too: it neither files at once nor never. (Of a paired machine the key is the time as it was written
 * there; the while is counted, and a key typed is held against it, by this computer's clock: `since`.)
 */
function waitOf(was, says, now, typedAt = 0) {
  if (!says || says.is !== 'waiting') return null;
  const at = says.at, last = Math.min(says.since || at || now, now);
  if (was && was.kind === says.kind && (!at || at === was.at || !(typedAt > was.last))) {
    const kept = was.from > now || was.last > now ? { ...was, from: Math.min(was.from, now), last: Math.min(was.last, now) } : was;
    return !at || at === was.at ? kept : { ...kept, at, last };
  }
  return at ? { key: at, from: last, kind: says.kind, at, last } : null;
}
/** when a wait is told: a while after it began, and a key typed into that very terminal begins the while anew (somebody stands at it) */
const dueAt = (wait, typedAt, ms) => Math.max(wait.from, Number(typedAt) || 0) + ms;
const tells = (wait) => !!(wait && KINDS[wait.kind] && KINDS[wait.kind].tells);

/** THE ITEM. Its key names the window and the wait, by its time and its kind, whatever its conversation is called by then */
const ACTION = 'terminal-waits';
const KEY = 'terminal-waits:';
const itemKeyOf = (id, wait) => `${KEY}${id}:${wait.key}:${wait.kind}`;
const TEXT = Object.freeze({
  permission: i18nKey('{name} is waiting for you: its terminal asks for a permission'),
  input: i18nKey('{name} is waiting for you: its terminal needs an answer'),
});
/** THE ITEM A HUB BEFORE THIS ONE LEFT OPEN for window `id` is this wait's, though the program wrote its time again while no hub ran: the same kind of thing → that wait, under the key it was told by. (One that the
 *  person hid is found by its own key alone: a new time is a new question then, for a program writes the time of a wait once.) */
function toldAs(wait, id, item) {
  const m = /^(\d{1,16}):(\w+)$/.exec(String((item && item.itemKey) || '').slice(`${KEY}${id}:`.length)), key = m ? Number(m[1]) : 0;
  return wait && m && m[2] === wait.kind && Number.isSafeInteger(key) && key > 0 ? { ...wait, key, from: Math.min(wait.from, key) } : null;
}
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

/** does a window that blinks for the person still do so? Its blink is set as a turn ends and goes as somebody looks; a program that works again is over it */
const blinkHolds = (says) => !(says && says.is === 'working');
/** WHAT A ROW SHOWS, for every place of the page that shows a state of the list (the card's chip, the board's order and filter, the phone's bar) → { state, kind, derived } or null: nothing.
 *  `declared` = the state its agent, or the person, set; `blinks` = its window on this page blinks for the person: a turn that is over and that nobody has looked at yet needs them, as a chat's does, and is idle
 *  once they have. `state` is a board state, or one of three that only a terminal has: 'waits' (it stands over a declared word while it lasts), 'idle', and 'running': it runs, and nothing tells whether it works
 *  or waits. (A window's title bar and its tab show the program's own word and nothing else: src/lib/terminal-says-view.js saysMark.) */
function shownOf({ live = false, terminal = false, says = null, declared = null, blinks = false } = {}) {
  const own = (state, kind = null) => ({ state, kind, derived: true });
  if (!live) return declared && declared !== 'working' && declared !== 'needs-input' ? { state: declared, kind: null, derived: false } : null;   // (those two tell of a process that runs no more)
  if (terminal && says && says.is === 'waiting') return own('waits', says.kind);
  if (declared) return { state: declared, kind: null, derived: false };
  if (blinks && (!terminal || blinkHolds(says))) return own('needs-input');
  if (terminal && says) return own(says.is);
  return own(terminal ? 'running' : 'working');
}

module.exports = { STATUS, WAITS, anothers, saysOf, saysFrom, waitOf, dueAt, tells, ACTION, KEY, itemKeyOf, itemFor, toldAs, TEXT, DETAIL, blinkHolds, shownOf };
