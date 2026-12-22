'use strict';
// WHERE A CARD IS READ BACK FROM (E8 cut (ii), the pure half of unit 10; 主开发 r15561; the design's judge, musts 6 and 14, rulings A and B;
// row B-54e3). A hub that lets the older cards of a long conversation go may let go only what something else gives back. This file is the
// CLOSED TABLE of that: every kind of card has ONE home. PURE: no clock, no I/O, imports nothing. NOTHING CALLS IT YET (unit 10 and the
// trim, unit 14, will): scripts/test-card-homes.mjs alone reads it, and holds every place that makes a card to a row here.
//
//   'file'   the conversation's transcript holds the card's own record: the older page draws it again. `from` = the records' shapes in the
//            transcript (src/record-shape.js); `id` = 'own': under the card's own id, when the CLI gives its two carriers one uuid (the
//            CLI's half, not this table's) · 'other': the hub drew it from another record of the same fact (a delivery's, a frame typed
//            here, a page's pictures one by one), so the page's card has another id. `less` = what the live card says and the file's does not.
//   'kept'   the file never holds it and a NAMED STORE does. A store has a bound (`keeps`): past it the card is not there, so a trim ASKS
//            THE STORE for this very card and never trusts the kind. `restart` false: the store lives in memory, a hub restart empties it.
//   'stays'  nothing gives it back. The card stays, small, in a block of its own. `most` = the characters its maker lets its words hold
//            (every string of its content, added up) · null: the maker sets no bound, unit 10 has to.
//
//  · A ROW SAYS WHAT THE FILE HOLDS OF A KIND, NOT THAT THIS CARD'S RECORD LANDED, nor on which line: a card drawn live carries no line, the
//    page's card does (`srcLine`), but for a row with `line: false`: neither has one (the call's id names its record). The trim asks that.
//  · A PAGE DRAWS A CARD FROM THE RECORDS IT HOLDS. What a LATER record said onto it is there only when that record is on the page too: the
//    mark of a rewind (`rewound`, on every card it took back) and a turn's length (`meta`) are not in the card's own record. Whoever lets
//    a card go keeps its `rewound`: without it a message taken back comes back as if it stood.
//  · A ROW IS A CLAIM ABOUT THE PRODUCT. The suite proves it by a leg: the real maker draws the card, the list drops it, the real reader of
//    its home gives it back. That the CLI WRITES the record is asked of real transcripts (主开发 r15629: which kinds were SEEN, a word a kind), kept in
//    the suite. A row with no such leg, or whose record was not seen, says so in `unproved`, by name, and is never let go on the kind's
//    word; one carrier of several that was not seen is named in `unseen`.
//  · WHAT IS NOT KNOWN STAYS: a card no row knows, and a 'file' card of an agent whose manager stamps no record's uuid (`ids` false:
//    CARD_UUID, today every agent but Claude Code) — no line of a file can be named for it. `only: 'no-ids'` = a kind only such an agent makes.
//  · WHAT STILL WAITS IS NOT THIS TABLE'S: an open question, a running helper, an unread message, an open offer is OWED whatever its kind
//    (ruling A) and never leaves on a row's word.
const HOMES = Object.freeze(['file', 'kept', 'stays']);

const block0 = (m) => (Array.isArray(m.content) && m.content[0] && typeof m.content[0] === 'object' ? m.content[0] : {});
/** a card id's record part (`<prefix>:<record part>`) */
const keyOf = (m) => { const s = String(m.id == null ? '' : m.id), i = s.indexOf(':'); return i < 0 ? '' : s.slice(i + 1); };
const notice = (...words) => (m) => words.includes(m.noticeKind);
const says = (...words) => (m, b) => m.noticeKind === 'harness-informational' && words.includes(b.say);
const origin = (word) => (m) => m.role === 'user' && m.originKind === word;
const chip = (...words) => (m) => m.role === 'user' && words.includes(m.queueState);
const plain = (m, b) => m.role === 'system' && !m.noticeKind && b.type === 'system_info';
const HOOK_FILE = Object.freeze(['hook_success', 'context']);   // hookData.outcome of a card drawn from an attachment the transcript is known to hold (record-shape's ATTACHMENT_PAYLOADS), never from the stream's hook_response
/** the turn's counted line («3 hooks ran»): with the hooks' own words behind it, or bare when the record names none */
const hookCount = (m, b) => plain(m, b) && (b.hookData ? b.hookData.event === 'Stop' && b.hookData.exitCode === null && /^\d+ hooks$/.test(String(b.hookData.name)) : !b.initData && /^\d+ hooks ran/.test(String(b.text)));

// ── THE STORES ── `keeps` = its bound in `unit`s, for one conversation unless `unit` says otherwise; `by` = the file that keeps that bound;
// `ids` true: only the wrapper of an agent whose cards carry a record's id writes it (another agent's card has no record there)
const store = (s) => Object.freeze(s);
const STORES = Object.freeze({
  groups: store({ at: 'session._groupCards', by: 'src/group-card.js', keeps: 120, unit: 'cards', restart: true }),
  notices: store({ at: 'session._noticeCards', by: 'src/notice-ring.js', keeps: 262144, unit: 'bytes', restart: false }),
  artifacts: store({ at: 'session._artifacts', by: 'src/artifacts.js', keeps: 500, unit: 'rows', restart: true }),
  services: store({ at: "the jobs engine's own records", by: 'src/artifacts.js', keeps: null, unit: 'the jobs that listen; a stopped one for a day', restart: true }),
  browser: store({ at: "the browser trace's markers", by: 'src/server/browser-trace.js', keeps: null, unit: 'markers, never swept by size; gone with their profile', restart: true }),
  proposals: store({ at: "the browser registry's claims", by: 'src/server/browser-keeper.js', keeps: 50, unit: 'claims of the whole hub, and as many site resets; those nobody waits on dropped first', restart: true }),
  passkeys: store({ at: "the passkey watch's asks", by: 'src/server/browser-dialogs.js', keeps: 64, unit: 'asks of the whole hub, the closed ones dropped past it', restart: false }),
  lost: store({ at: 'data/writes-lost.json', by: 'src/server/writes-lost.js', keeps: 8, unit: 'records', restart: true }),
  handed: store({ at: 'handed/<conversation>.json', by: 'data/bin/chat-wrapper.js', keeps: 50, unit: 'records, 8 MiB a file; one past 2 MiB keeps its words and loses its pictures', restart: true, ids: true }),
});

const file = (kind, is, from, id, more = {}) => Object.freeze({ kind, is, home: 'file', from: Object.freeze(from), id, ...more });
const kept = (kind, is, where, more = {}) => Object.freeze({ kind, is, home: 'kept', store: where, ...more });
const stays = (kind, is, why, most, more = {}) => Object.freeze({ kind, is, home: 'stays', why, most, ...more });
const NOT_SEEN = 'the maker and the reader agree on the record, but no real transcript was seen to hold one: that the CLI writes it is not proved';
const NO_IDS_WHY ="its agent's cards carry no record's id: no line of a file can be named for it, and no wrapper keeps what it handed over";

/** THE TABLE, read from the top: the FIRST row whose `is(card, its first block)` is true is the card's. */
const ROWS = Object.freeze([
  // ── the cards the hub makes itself (src/normalizers.js): no record of the agent's says them ──
  kept('browser-session', notice('browser-session'), 'browser'),
  kept('browser-proposal/passkey', (m, b) => b.type === 'browser_proposal' && !!b.passkey, 'passkeys'),   // the watch's own ask, in memory: never in the registry (its block carries the ask itself)
  kept('browser-proposal', notice('browser-proposal'), 'proposals'),
  kept('artifact/service', (m, b) => m.noticeKind === 'artifact' && b.kind === 'service', 'services', { unproved: "the jobs engine is the store: the suite starts none, so that it gives the card back is not shown" }),
  kept('artifact', notice('artifact'), 'artifacts'),
  kept('group', (m) => m.role === 'user' && !!m.peerGroup && keyOf(m).startsWith('gm:'), 'groups'),   // a report's card; a group message that WOKE the conversation is a 'peer' card: the CLI recorded it
  kept('notice/own', (m) => m.role === 'user' && m.ownNotice === true, 'notices'),
  kept('notice/dropped', notice('notices-dropped'), 'notices'),   // the counted line: the ring's own count
  kept('writes-lost', says('writes-lost'), 'lost'),

  // ── a message typed here: its chip (src/queue-chips.js) says whether the agent ever had it ──
  kept('message/undelivered', chip('undelivered', 'unconfirmed'), 'handed'),
  stays('message/never-ran', chip('removed', 'stopped', 'resent', 'dismissed'), 'taken back before the agent read it: no transcript holds the words', null),
  stays('message/waiting', chip('queued', 'handed', 'kept'), 'its fate is still open: owed whatever its kind', null),

  // ── what the transcript holds ──
  file('task-notification', origin('task-notification'), ['user', 'attachment/queued_command'], 'own'),
  file('peer', origin('peer-message'), ['user', 'attachment/queued_command'], 'other', { less: Object.freeze(['peerChannel']) }),   // drawn at the delivery or from the turn's result; the record is the CLI's own, its words framed, a channel notice's link not in it
  file('local-command', origin('local-command'), ['system/local_command'], 'own'),
  file('page-images', (m) => m.role === 'user' && m.imageAttachment === true, ['user'], 'other'),   // live: one record a page; the file: one record
  file('message', (m) => m.role === 'user', ['user', 'attachment/queued_command'], 'other', { less: Object.freeze(['originNote']) }),   // typed here: keyed by its own bytes until its record lands (several the CLI ran together: one record, one card); a wakeup; the hub's own continue, known on the page by the hub's record of what it sent, without the note of why
  file('thinking', (m, b) => m.role === 'assistant' && b.type === 'thinking', ['assistant'], 'own'),
  file('text', (m, b) => m.role === 'assistant' && b.type === 'text', ['assistant'], 'own'),
  file('tool', (m) => m.role === 'tool', ['assistant', 'user'], 'own', { line: false, less: Object.freeze(['permission', 'taskInfo', 'helperAsks', 'exitCard']) }),   // the call and its result; what only the live stream says of it (the answer given, a helper's progress and its asks, a machine's words) is unit 9's
  file('model-fallback', notice('model-fallback'), ['assistant'], 'own'),
  file('model-refusal-fallback', notice('model-refusal-fallback'), ['system/model_refusal_fallback'], 'own', { less: Object.freeze(['cliText']) }),   // the rule's explanation: on the stream alone, by its maker's own note
  file('model-refusal-no-fallback', notice('model-refusal-no-fallback'), ['system/model_refusal_no_fallback'], 'own', { less: Object.freeze(['cliText']) }),
  file('harness-notification', notice('harness-notification'), ['system/notification'], 'own', { unproved: NOT_SEEN }),
  file('record-not-read', says('record-not-read'), ['line'], 'own'),   // the reader's own stand-in for a line past its bound: the line is its record
  file('banner', (m, b) => m.noticeKind === 'harness-informational' && !b.say, ['system/informational'], 'own'),
  file('safety-stop', notice('safety-stop'), ['system/informational', 'user'], 'own'),
  file('away-summary', notice('away-summary'), ['system/away_summary'], 'own'),
  file('code-change', notice('code-change-published'), ['system/code_change_published', 'pr-link'], 'other', { unseen: Object.freeze(['system/code_change_published']), less: Object.freeze(['provider', 'action', 'branch']) }),   // the stream's record or the file's pointer: one fact, the pointer says less of it
  file('rewound', notice('rewound'), ['last-prompt'], 'other', { unproved: NOT_SEEN }),   // a last-prompt row that says a rewind; live: the CLI's answer to the press; the file: its anchor row. A page that holds none of what was taken back says so, without the count
  file('hook', (m, b) => !!b.hookData && HOOK_FILE.includes(b.hookData.outcome), ['attachment/hook_success', 'attachment/hook_additional_context'], 'own'),
  file('hook-summary', hookCount, ['system/stop_hook_summary'], 'own'),

  // ── what neither holds ──
  stays('hook/other', (m, b) => !!b.hookData, "the stream's own record of a hook (the file's record of it, if it has one, is another card under another id), or an attachment no transcript was seen to hold (hook_failure, hook_error) or that no leg proves (hook_system_message)", null),
  stays('model-line', (m, b) => !!b.initData, "the stream's first record: never in the transcript", null),
  stays('result-line', (m, b) => plain(m, b) && (m.status === 'error' || m.status === 'interrupted'), "a turn's result («Error», «Interrupted», a late stop): never in the transcript", null),
  stays('auto-allow', says('bypass-auto-allow'), "VibeSpace's own record of an allow it wrote", null),
  stays('cli-notice', says('per-turn-effort-off', 'instruction-size', 'attachments-missing'), 'no transcript was seen to hold the record', 1200),
  stays('queue-notice', notice('notice'), "the wrapper's own record of its queue", null),
  stays('queue-backstop', notice('queue-backstop'), "the wrapper's own record of its queue", 200),
  stays('jump', notice('jump'), "the wrapper's own record of a message that jumped the queue", null),
  stays('unknown-record', notice('unknown-record'), 'a record no table knows: whether the file holds it is not known', 66000),
  stays('unknown-fields', notice('unknown-fields'), 'one card a shape, merged from every record that grew: no one record gives it back', null),

  // ── what only an agent with no record's id makes: named here so that no place of theirs is without a row ──
  stays('agent-notice', notice('compact', 'resume-ended', 'agy-step-error'), NO_IDS_WHY, null, { only: 'no-ids' }),
  stays('agent-line', plain, NO_IDS_WHY, null, { only: 'no-ids' }),
]);

/** THE ROW OF WHAT NO ROW KNOWS: it stays. A new kind of card is never let go before it has a row. */
const UNKNOWN = stays('unknown', () => true, 'no row knows this card', null);
/** …and of a card whose agent's manager stamps no record's uuid on it (`ids` false), where its home is the file or a store with `ids` */
const NO_IDS = stays('no-record-id', () => true, NO_IDS_WHY, null);

/** THE ROW OF A CARD, never null. `ids` = does its manager stamp a record's uuid on a card (the class's CARD_UUID; a capability, never an
 *  agent's name). */
function rowOf(card, { ids = true } = {}) {
  if (!card || typeof card !== 'object') return UNKNOWN;
  const b = block0(card), row = ROWS.find((r) => r.is(card, b)) || UNKNOWN;
  return !ids && (row.home === 'file' || (row.home === 'kept' && STORES[row.store].ids === true)) ? NO_IDS : row;
}

/** WHERE A CARD THAT STAYS IS LAID INTO AN OLDER PAGE (ruling A (2)): before the next card that has a line in the file → that line, or
 *  null: no newer card has one, so nothing says where it stands and that conversation is not trimmed. `list` = the cards in order;
 *  `lineOf` = what the caller knows of a card's line (a card drawn live carries none of its own: unit 10 hands in what it learnt). */
function anchorOf(list, i, lineOf = (m) => m.srcLine) {
  for (let k = i; k < list.length; k++) { const l = list[k] ? lineOf(list[k]) : null; if (Number.isFinite(l)) return l; }
  return null;
}

module.exports = { HOMES, STORES, ROWS, UNKNOWN, NO_IDS, rowOf, anchorOf };
