'use strict';
// WHERE A CARD IS READ BACK FROM (E8 cut (ii), the pure half of unit 10; 主开发 r15561; the design's judge, musts 6 and 14, rulings A and B;
// row B-54e3). A hub that lets the older cards of a long conversation go may let go only what something else gives back. This file is the
// CLOSED TABLE of that: every kind of card has ONE home. PURE: no clock, no I/O, imports nothing. Its readers: the page of the older
// history, which lays the cards of no record among its own (layIn, layHeld, ownOn below), and the step that sets a floor, which asks a card's home before
// what this very card knows (src/server/history-floor.js); scripts/test-card-homes.mjs holds every place that makes a card to a row here.
//
//   'file'   the conversation's transcript holds the card's own record: the older page draws it again. `from` = the records' shapes in the
//            transcript (src/record-shape.js); `id` = 'own': under the card's own id, when the CLI gives its two carriers one uuid (the
//            CLI's half, not this table's) · 'other': the hub drew it from another record of the same fact (a delivery's, a frame typed
//            here, a page's pictures one by one), so the page's card has another id. `less` = what the live card says and the file's does not.
//   'kept'   the file never holds it and a NAMED STORE does. A store has a bound (`keeps`): past it the card is not there, so a trim ASKS
//            THE STORE for this very card and never trusts the kind. `restart` false: the store lives in memory, a hub restart empties it.
//   'stays'  nothing gives it back. When the list lets it go THE CARD ITSELF stays, beside the list, and the older pages lay it where it stood
//            (src/server/history-floor.js). `most` = the characters its maker lets its words hold (every string of its content, added up) ·
//            null: the maker sets no bound. No trim sets one: beside the list a card takes what it took in it, and no word of it is lost.
//
//  · A ROW SAYS WHAT THE FILE HOLDS OF A KIND, NOT THAT THIS CARD'S RECORD LANDED, nor on which line: a card drawn live carries no line, the
//    page's card does (`srcLine`), a call's too. The trim asks that.
//  · A PAGE DRAWS A CARD FROM THE RECORDS IT HOLDS. What a LATER record said onto it is there only when that record is on the page too: the
//    mark of a rewind (`rewound`, on every card it took back) and a turn's length (`meta`) are not in the card's own record. Whoever lets
//    a card go keeps its `rewound`: without it a message taken back comes back as if it stood.
//  · A ROW IS A CLAIM ABOUT THE PRODUCT. The suite proves it by a leg: the real maker draws the card, the list drops it, the real reader of
//    its home gives it back. That the CLI WRITES the record is asked of real transcripts (主开发 r15629: which kinds were SEEN, a word a kind), kept in
//    the suite. A row with no such leg, or whose record was not seen, says so in `unproved`, by name, and is never let go on the kind's
//    word; one carrier of several that was not seen is named in `unseen`.
//  · WHAT IS NOT KNOWN STAYS: a card no row knows, and a 'file' card of an agent whose manager stamps no record's uuid (`ids` false:
//    CARD_UUID, today every agent but Claude Code) — no line of a file can be named for it. `only: 'no-ids'` = a kind only such an agent makes.
//  · `laid: false` = a page that reaches into the list never takes this card from it (layHeld): it waits at the list's end, or the page may
//    draw the same fact from the file under another id (one that left the list is laid all the same, unless the page does: ownOn).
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
  cleared: store({ at: 'data/cleared-lines.json', by: 'src/server/cleared-line.js', keeps: 2000, unit: 'lines of the whole hub, one a conversation; those noted first dropped past it', restart: true }),
  handed: store({ at: 'handed/<conversation>.json', by: 'data/bin/chat-wrapper.js', keeps: 50, unit: 'records, 8 MiB a file; their pictures beside it, 64 MiB a conversation, the oldest first (one that got no place there stays in its record up to 2 MiB)', restart: true, ids: true }),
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
  kept('cleared', says('cleared'), 'cleared'),   // the line between two conversations of one chat (row B-8656)

  // ── a message typed here: its chip (src/queue-chips.js) says whether the agent ever had it ──
  kept('message/undelivered', chip('undelivered', 'unconfirmed'), 'handed'),
  stays('message/never-ran', chip('removed', 'stopped', 'resent', 'dismissed'), 'taken back before the agent read it: no transcript holds the words', null),
  stays('message/waiting', chip('queued', 'handed', 'kept'), 'its fate is still open: owed whatever its kind', null, { laid: false }),

  // ── what the transcript holds ──
  file('task-notification', origin('task-notification'), ['user', 'attachment/queued_command'], 'own'),
  file('peer', origin('peer-message'), ['user', 'attachment/queued_command'], 'other', { less: Object.freeze(['peerChannel']) }),   // drawn at the delivery or from the turn's result; the record is the CLI's own, its words framed, a channel notice's link not in it
  file('local-command', origin('local-command'), ['system/local_command'], 'own'),
  file('page-images', (m) => m.role === 'user' && m.imageAttachment === true, ['user'], 'other'),   // live: one record a page; the file: one record
  file('message', (m) => m.role === 'user', ['user', 'attachment/queued_command'], 'other', { less: Object.freeze(['originNote']) }),   // typed here: keyed by its own bytes until its record lands (several the CLI ran together: one record, one card); a wakeup; the hub's own continue, known on the page by the hub's record of what it sent, without the note of why
  file('thinking', (m, b) => m.role === 'assistant' && b.type === 'thinking', ['assistant'], 'own'),
  file('text', (m, b) => m.role === 'assistant' && b.type === 'text', ['assistant'], 'own'),
  file('tool', (m) => m.role === 'tool', ['assistant', 'user'], 'own', { less: Object.freeze(['permission', 'taskInfo', 'helperAsks', 'exitCard']) }),   // the call and its result; what only the live stream says of it (the answer given, a helper's progress and its asks, a machine's words) is unit 9's
  file('model-fallback', notice('model-fallback'), ['assistant'], 'own'),
  file('model-refusal-fallback', notice('model-refusal-fallback'), ['system/model_refusal_fallback'], 'own', { less: Object.freeze(['cliText']) }),   // the rule's explanation: on the stream alone, by its maker's own note
  file('model-refusal-no-fallback', notice('model-refusal-no-fallback'), ['system/model_refusal_no_fallback'], 'own', { less: Object.freeze(['cliText']) }),
  file('harness-notification', notice('harness-notification'), ['system/notification'], 'own', { unproved: NOT_SEEN }),
  file('record-not-read', says('record-not-read'), ['line'], 'own'),   // the reader's own stand-in for a line past its bound: the line is its record
  file('banner', (m, b) => m.noticeKind === 'harness-informational' && !b.say, ['system/informational'], 'own'),
  file('safety-stop', notice('safety-stop'), ['system/informational', 'user'], 'own'),
  file('away-summary', notice('away-summary'), ['system/away_summary'], 'own'),
  file('code-change', notice('code-change-published'), ['system/code_change_published', 'pr-link'], 'other', { unseen: Object.freeze(['system/code_change_published']), less: Object.freeze(['provider', 'action', 'branch']) }),   // the stream's record or the file's pointer: one fact, the pointer says less of it
  file('rewound', notice('rewound'), ['last-prompt'], 'other', { unproved: NOT_SEEN }),   // a last-prompt row that says a rewind; live: the CLI's answer to the press; the file: its anchor row; one made in the terminal: the first row written after it (src/rewind-cut.js Chain). A page that holds none of what was taken back says so, without the count
  file('hook', (m, b) => !!b.hookData && HOOK_FILE.includes(b.hookData.outcome), ['attachment/hook_success', 'attachment/hook_additional_context'], 'own'),
  file('hook-summary', hookCount, ['system/stop_hook_summary'], 'own'),

  // ── what neither holds ──
  stays('hook/other', (m, b) => !!b.hookData, "the stream's own record of a hook (the file's record of it, if it has one, is another card under another id), or an attachment no transcript was seen to hold (hook_failure, hook_error) or that no leg proves (hook_system_message)", null, { laid: false }),
  stays('model-line', (m, b) => !!b.initData, "the stream's first record: never in the transcript", null),
  stays('result-line', (m, b) => plain(m, b) && (m.status === 'error' || m.status === 'interrupted'), "a turn's result («Error», «Interrupted», a late stop): never in the transcript", null),
  stays('auto-allow', says('bypass-auto-allow'), "VibeSpace's own record of an allow it wrote", null),
  stays('copy-stands', says('copy-stands'), "VibeSpace's own line behind a copy that stands still (src/copy-stands.js): never in the transcript", 450),
  stays('cli-notice', says('per-turn-effort-off', 'instruction-size', 'attachments-missing'), 'no transcript was seen to hold the record', 1200),
  stays('queue-notice', notice('notice'), "the wrapper's own record of its queue", null),
  stays('queue-backstop', notice('queue-backstop'), "the wrapper's own record of its queue", 200),
  stays('jump', notice('jump'), "the wrapper's own record of a message that jumped the queue", null),
  stays('unknown-record', notice('unknown-record'), 'a record no table knows: whether the file holds it is not known', 66000, { laid: false }),
  stays('unknown-fields', notice('unknown-fields'), 'one card a shape, merged from every record that grew: no one record gives it back', null, { laid: false }),

  // ── what only an agent with no record's id makes: named here so that no place of theirs is without a row ──
  stays('agent-notice', notice('compact', 'resume-ended', 'agy-step-error'), NO_IDS_WHY, null, { only: 'no-ids' }),
  stays('agent-lines-missing', notice('own-lines'), "VibeSpace's own word where records of such an agent are in no file, or stand above what an opening reads: no transcript holds it", null, { only: 'no-ids' }),
  stays('agent-line', plain, NO_IDS_WHY, null, { only: 'no-ids' }),
  stays('agent-mode-table', says('mode-table-missing'), "the wrapper's own word at the conversation's start (its table of permission modes could not be loaded): no transcript holds it", 500, { only: 'no-ids' }),
]);

/** THE ROW OF WHAT NO ROW KNOWS: it stays. A new kind of card is never let go before it has a row. */
const UNKNOWN = stays('unknown', () => true, 'no row knows this card', null, { laid: false });
/** …and of a card whose agent's manager stamps no record's uuid on it (`ids` false), where its home is the file or a store with `ids` */
const NO_IDS = stays('no-record-id', () => true, NO_IDS_WHY, null, { laid: false });

/** THE ROW OF A CARD, never null. `ids` = does its manager stamp a record's uuid on a card (the class's CARD_UUID; a capability, never an
 *  agent's name). */
function rowOf(card, { ids = true } = {}) {
  if (!card || typeof card !== 'object') return UNKNOWN;
  const b = block0(card), row = ROWS.find((r) => r.is(card, b)) || UNKNOWN;
  return !ids && (row.home === 'file' || (row.home === 'kept' && STORES[row.store].ids === true)) ? NO_IDS : row;
}

/** THE LINE OF A CARD's RECORD, where the card does not stand at its record's place or shares it with others (another agent's message told at a turn's end, a published change, the earlier ones of several messages the
 *  program took as one): learnt by src/server/card-lines.js and kept beside the card, for `srcLine` says where a card STANDS, and pages are told that one. A symbol: it rides to no page. It is asked by whoever has to know
 *  on which side of a floor the file has the card: the step that sets one, the trim, the reading */
const RECORD_LINE = Symbol('recordLine');
const setRecordLine = (card, line) => { Object.defineProperty(card, RECORD_LINE, { value: line, enumerable: false, configurable: true, writable: true }); };
const fileLine = (m) => (!m ? null : Number.isInteger(m.srcLine) ? m.srcLine : Number.isInteger(m[RECORD_LINE]) ? m[RECORD_LINE] : null);

/** WHERE THE CARDS KEPT AS THEY ARE STAND IN THE FILE (ruling A (2)) → Map(card → { after, pos }): `pos` = the line it stands before, the smallest one of the cards behind it in the list;
 *  `after` = the line right above it (-1: none). What the file itself says of the same fact stands between the two (ownOn). `list` = the cards that leave, in order; `own` = those of them;
 *  `line` = the floor's, behind them all. A card that does not stand where its record is (another agent's message, a code change: told where the stream told them) says nothing of what
 *  stands beside it */
function standsBetween(list, own, line) {
  const out = new Map(), lines = list.map((m) => (own.has(m) || lineOf(m) === null || ['peer', 'code-change'].includes(rowOf(m).kind) ? null : lineOf(m)));
  let first = line;
  for (let i = list.length - 1; i >= 0; i--) {
    const at = own.has(list[i]) ? lineOf(list[i]) : lines[i];   // one of them that knows its own line (a record no table knows) stands there: what is above it stands before that line
    if (own.has(list[i])) out.set(list[i], { after: -1, pos: first });
    if (at !== null && at < first) first = at;
  }
  let up = null;   // the one kept right above: beside it, the same line stands above both
  list.forEach((m, i) => {
    const at = out.get(m);
    if (at && up && up.pos === at.pos) at.after = up.after;
    else if (at) for (let k = i - 1; k >= 0 && at.after < 0; k--) if (lines[k] !== null && lines[k] < at.pos) at.after = lines[k];
    up = at || null;
  });
  return out;
}

// ── A PAGE OF THE FILE AND THE CARDS NO RECORD OF IT DRAWS (the other half of unit 10; 主开发 r16001) ──
// Both answer [index, card] pairs over the page's cards (the card goes before the one at that index; the page's own never move), put in by
// `putIn`. `struck`: the word a rewind's mark says on what it took back.
const lineOf = (c) => (c && Number.isFinite(c.srcLine) ? c.srcLine : null);
const struck = (c) => !!c && c.rewound === 'rollback';
const saysCut = (c) => !!c && c.noticeKind === 'rewound';
/** the store's cards DUE on this page, `dues` = [{card, pos (the line it stands before), at (the moment it is laid by), came (its own)}]: each before the
 *  page's first card of its line or a later one, and above the cards of no line next to that one which are not older (a card its converter gives none).
 *  A REWIND's NOTICE right above that place (its row says no time, so the card stands behind it): the card goes above it, taken back with
 *  the rest, unless a press known to be this notice's says that the card came after it. A card that stands among what a rewind took back
 *  wears its mark: `begins(card)` = is a cut known to have begun at this very message (one a page begins with has only the message below to go by); `summary(card)` = is it a compaction's summary, which stands
 *  unmarked inside a cut (src/rewind-cut.js isSummary) and says nothing of what stands beside it: the next card on that side is asked. A due that says itself whether it was
 *  taken back (`taken`: the hub has a row of the card) is believed: at a page's edge its neighbours may say nothing.
 *  THOSE KEPT AS THEY ARE STAND IN THE ORDER THE LIST HAD THEM (`seat`: their place in it), whatever their clocks say: a message typed first and never run stood below the turn's
 *  «Interrupted», and what was told behind a rewind's notice stands behind it, also where no press is known */
const SEATS = new WeakMap();   // a card laid as it was kept → its place in the hub's list
const seated = (d) => Number.isInteger(d.seat);
/** the dues in the order they are laid: by line, then by moment. One with a seat counts by the latest moment of those before it on that line, so no store's card comes between two in the wrong order */
function inOrder(dues) {
  let up = null;
  const own = dues.filter(seated).sort((a, b) => a.pos - b.pos || a.seat - b.seat).map((d) => (up = up && up.pos === d.pos ? { ...d, at: Math.max(d.at, up.at), came: Math.max(d.came, up.came) } : d));
  return [...dues.filter((d) => !seated(d)), ...own].sort((a, b) => a.pos - b.pos || a.at - b.at);
}
function layIn(cards, dues, { presses = [], begins = () => false, summary = () => false } = {}) {
  const pairs = [], ts = (c) => (c && Number(c.ts)) || 0, says = saysCut;
  const speaks = (k, step) => { while (cards[k] && !struck(cards[k]) && summary(cards[k])) k += step; return cards[k]; };
  const asked = presses.slice().sort((x, y) => x.at - y.at).filter((p, n, all) => !p.target || all.findIndex((q) => q.target === p.target) === n);   // a message taken back twice draws one notice
  /** the press of the notice at `k`: the one whose message stands among what it took back here, else the one of its place among the presses of the
   *  time between the cards around it and the notices next to it (counted from the side whose time is known; neither: not known) */
  const pressAt = (k) => {
    const run = cards.slice(cards.slice(0, k).findLastIndex(says) + 1, k), named = asked.find((p) => run.some((c) => struck(c) && c.uuid === p.target));
    if (named) return named;
    let a = k, z = k;
    while (says(cards[a - 1])) a--;
    while (says(cards[z + 1])) z++;
    const above = ts(cards[a - 1]), below = ts(cards[z + 1]), between = asked.filter((p) => p.at >= above && p.at <= (below || Infinity));
    return below ? between[between.length - 1 - (z - k)] : above ? between[k - a] : undefined;
  };
  /** where the hub's list had both this one and that notice: did it stand behind it? null: not known */
  const behind = (d, c) => (seated(d) && SEATS.has(c) ? d.seat > SEATS.get(c) : null);
  let from = 0;
  for (const d of inOrder(dues)) {
    while (from < cards.length && !(lineOf(cards[from]) >= d.pos && lineOf(cards[from]) !== null)) from++;
    let i = from, cut = false;
    while (i > 0 && lineOf(cards[i - 1]) === null && ts(cards[i - 1]) >= d.at && !behind(d, cards[i - 1])) i--;
    for (; i > 0 && says(cards[i - 1]); i--, cut = true) {
      const after = behind(d, cards[i - 1]), press = after === null ? pressAt(i - 1) : null;
      if (after || (press && d.came > press.at)) break;
    }
    const prev = cards[i - 1], next = cards[i];
    const above = speaks(i - 1, -1), below = speaks(i, 1), taken = typeof d.taken === 'boolean' ? d.taken : !says(d.card) && (cut || (above ? struck(above) && (!below || struck(below) || says(below)) : struck(below) && !begins(below)));   // a rewind's own notice says what was taken back, and never goes with it
    const card = { ...d.card, turnIndex: turnAt(prev, next), ...(taken ? { rewound: 'rollback' } : {}) };
    if (seated(d)) SEATS.set(card, d.seat);
    pairs.push([i, card]);
  }
  return pairs;
}
/** THE CARDS KEPT AS THEY ARE (`own`: nothing gives them back, so they left the list as themselves) AND WHAT THE PAGE DRAWS OF THE SAME FACT: never both, and THE LIST's OWN STANDS, for that
 *  is the card a person was shown: a rewind's notice (it says how much was taken back), a hook the stream told, a record no table knows. The page's own of that fact goes: the one between the
 *  two lines the kept one stood between, also where the page ends between them and another page lays the kept one (`lays`: does this page lay what stands before that line; a due it does not lay is asked for this alone), and on
 *  the page that lays it a hook of the same name or words within HOOK_MS wherever it stands. Each kept one answers for ONE of the page's, and for none the list had beside it (`knows`: a name the hub had in its list).
 *  THE NOTICES GO IN FIRST: the cards laid after them look for a notice there (layIn). → { cards, dues }: the page with those notices in it, and the dues still to be laid */
const HOOK_MS = 5000;   // two records of one hook are one card this long (src/message-manager.js _lastHookCard)
function sameFact(c, m) {
  const a = block0(c), b = block0(m), near = Math.abs((Number(c.ts) || 0) - (Number(m.ts) || 0)) < HOOK_MS;
  if (b.hookData) return near && !!a.hookData && (a.hookData.name === b.hookData.name || (!!b.hookData.output && String(a.hookData.output).slice(0, 200) === String(b.hookData.output).slice(0, 200)));
  return !!m.noticeKind && c.noticeKind === m.noticeKind && (m.noticeKind === 'unknown-fields' ? a.shape === b.shape : near && a.kind === b.kind && a.name === b.name);
}
const twofold = (card) => saysCut(card) || rowOf(card).laid === false;   // the kinds the file may tell too
const between = (line, d) => line !== null && line > d.after && line < d.pos;
function ownOn(cards, dues, { to = Infinity, lays = (pos) => pos <= to, knows = () => false } = {}) {
  const gone = new Set(), here = dues.filter((d) => lays(d.pos)), cuts = here.filter((d) => d.own && saysCut(d.card));
  for (const d of dues) {
    if (!d.own || !twofold(d.card)) continue;
    const cut = saysCut(d.card), at = cut ? lineOf(d.card) : null;   // `at`: a notice drawn from the file's own row, which says its line
    const same = (c) => c.id === d.card.id || (at !== null ? saysCut(c) && lineOf(c) === at : (cut ? saysCut(c) && between(lineOf(c), d) : sameFact(c, d.card) && (lays(d.pos) || between(lineOf(c), d))) && !knows(c.id));   // `knows` LAST, of the few the cheap questions leave: it may look through every row that left (75 000 of them), and stood before them it was asked of each card of the page for each due
    const c = cards.find((x) => !gone.has(x) && same(x));
    if (c) gone.add(c);
  }
  const rest = gone.size ? cards.filter((c) => !gone.has(c)) : cards;
  return { cards: cuts.length ? putIn(rest, layIn(rest, cuts)) : rest, dues: here.filter((d) => !cuts.includes(d)) };
}
/** the turn a card laid between these two stands in (src/normalizers.js placeBrowserCard's rule) */
const turnAt = (prev, next) => (prev ? prev.turnIndex || 0 : next ? Math.max(0, (next.turnIndex || 0) - (next.role === 'user' ? 1 : 0)) : 0);
/** THE LIST's OWN CARDS OF NO RECORD on a page that reaches into the list: each behind the record card it follows there, on the page that holds
 *  that card, and above the one it stands before, on the page that holds THAT one. So where two pages meet between those two both answers have
 *  it, under one id, and the page draws an id once: a card born after a page was read, at what was the file's end then, comes with the next one.
 *  A record of the list that is not on the page ends the run: what stands behind it is another page's. SOME RECORDS GO BY ANOTHER ID ON A PAGE
 *  (a message from another conversation, a rewind's notice or a code change drawn live: the table's `other`, but for a typed message, whose page card
 *  is brought to the list's id, and a peer's message the load itself drew, whose id is its record's), so not finding one proves nothing: the next of
 *  the page's cards the list does not know, of the same row, is taken for it (not where fewer of that row stand there, up to a card the list knows,
 *  than the list still has: one of them is drawn as another kind), and where the page ends without one the card behind it waits for the page of the next record the list can name. With none to come it is laid all the same: a card is
 *  never on no page. `head`: the list's lines begin on this page: a list that holds no record's card at all is laid at its end. The copies say
 *  whose they are (`aside: 'list'`): by it, and by nothing else, a page read downward leaves out one it has already (an agent may use a call's id twice).
 *  WHAT IT COSTS (主开发 r16333): one look by id at each card of the list, and the table's rules for THE STRETCH ROUND THE PAGE alone: from the first record
 *  above the page's own cards to the first one below them (what stands past those is another page's), however long the list; a page with none of the list's cards asks them up to its first record */
function layHeld(cards, list, { head = false } = {}) {
  const at = new Map(cards.map((c, i) => [c.id, i])), held = new Set(), rows = [], pairs = [];   // held: the page's cards the list has · rows: read at need
  let first = -1, end = -1;
  list.forEach((m, n) => { if (at.has(m.id)) { held.add(m.id); if (first < 0) first = n; end = n; } });
  const rowAt = (n) => rows[n] || (rows[n] = rowOf(list[n]));
  const copy = (m) => ({ ...m, aside: 'list' }), strange = (c) => !!c && !held.has(c.id), ts = (c) => Number(c.ts) || 0;
  const recorded = (m) => typeof m.uuid === 'string' && !/^$|-0{11,}1?$/.test(m.uuid);   // the CLI's stand-in uuid names no record (MessageManager.recordKey)
  const named = (n) => { const m = list[n]; if (at.has(m.id)) return true; const row = rowAt(n); return row.home === 'file' && (row.id === 'own' || (recorded(m) && (row.kind === 'message' || (row.kind === 'peer' && keyOf(m) === 'u:' + m.uuid)))); };
  let from = first, to = end;
  if (first < 0) {   // none of the list's cards is on the page
    if (!head || list.some((m, n) => named(n))) return pairs;
    from = 0; to = list.length - 1;
  } else {
    while (from > 0 && !named(from - 1)) from--;
    while (to < list.length - 1 && !named(++to));
  }
  const last = first >= 0 && to > end && named(to) ? to : end;   // the last record's card of the stretch
  const seek = (i, step, row) => { let q = i; while (strange(cards[q]) && rowOf(cards[q]) !== row) q += step; return q; };   // from `i` over the page's cards the list does not know, to one of that row
  const room = (i, row) => { let q = i, c = 0; for (; strange(cards[q]); q++) if (rowOf(cards[q]) === row) c++; return q < cards.length ? c : Infinity; };   // how many of that row stand there, up to a card the list knows (the page ends first: the rest are the next page's)
  const more = (n, row) => { let c = 0; for (let q = n + 1; q < list.length && !named(q); q++) if (rowAt(q) === row) c++; return c; };   // the list's own of that row that still come, below this one
  let i = null, wait = [];
  list.slice(from, to + 1).forEach((m, j) => {
    const n = from + j, row = rowAt(n), k = at.get(m.id);
    if (k !== undefined) {
      if (i === null) { let up = k; pairs.push(...wait.reverse().flatMap((w) => { if (w.m) return [[up, copy(w.m)]]; const q = seek(up - 1, -1, w.row); if (strange(cards[q])) up = q; return []; }).reverse()); }
      wait = []; i = k + 1;
    } else if (named(n)) { i = null; wait = []; }
    else if (row.home === 'file') {
      const q = i === null ? 0 : seek(i, 1, row);
      if (i === null) wait.push({ row });
      else if (strange(cards[q])) { if (room(i, row) > more(n, row)) i = q + 1; }
      else if (q === cards.length && n < last) i = null;
    } else if (row.laid === false || m.queueState === 'unconfirmed') return;
    else if (i === null) wait.push({ m });
    else {
      while (strange(cards[i]) && ts(cards[i]) <= ts(m) && !more(n, rowOf(cards[i]))) i++;
      pairs.push([i, copy(m)]);
    }
  });
  if (first < 0) for (const w of wait) if (w.m) pairs.push([cards.length, copy(w.m)]);
  return pairs;
}
/** …and the page with them in it: cards of one place in the order they are handed */
function putIn(cards, pairs) {
  if (!pairs.length) return cards;
  const by = new Map();
  for (const [i, c] of pairs) if (by.has(i)) by.get(i).push(c); else by.set(i, [c]);
  return [...cards.flatMap((c, i) => [...(by.get(i) || []), c]), ...(by.get(cards.length) || [])];
}

module.exports = { HOMES, STORES, ROWS, UNKNOWN, NO_IDS, HOOK_MS, RECORD_LINE, setRecordLine, fileLine, rowOf, standsBetween, layIn, layHeld, ownOn, twofold, between, putIn };
