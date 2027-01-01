'use strict';
// WHAT A FOR-YOU PLAIN ASK's CARD SHOWS (row B-3dc8 U1 — 主开发 r6400 items 9 to 11). PURE but for two PURE modules
// (src/ask-options.js — the chips, src/inbox-origin.js — the ask's own mark).
//   · THE DIGEST (item 9), on the app cards' precedent (src/app-card.js shownDigest: FNV-1a over the canonical fields, both
//     ways, and the length): id, text, detail, options, status, createdAt. The one-card page's read answers it as `shown` and
//     its two presses carry it back (OPTIONAL on both routes — the app's own card keeps its road): a reply to an item answered
//     elsewhere is SENT by the release's reply route (it never refuses on status), so the status in the digest is what stops
//     it; `createdAt` because a resolved item filed again with the same words reopens under the SAME id as a new question.
//   · THE CHIPS (item 10): the app's own, askOptions(item, its detail) — the explicit options, else the detail's.
//   · THE PAGE's KIND (item 11): the page draws a PLAIN ASK only — an agent's own ask (via 'ask') with no action, keys, card,
//     facts, open target, job, notice kind or cleared content; anything else is the door («open it in VibeSpace»).
const { askOptions } = require('./ask-options.js');
const { isAsk } = require('./inbox-origin.js');

function fnv32(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** The fields a plain ask's card shows, in a fixed order (strings or null; the options as strings). */
function askShownFields(item) {
  const i = item || {};
  const s = (v) => (v === undefined || v === null ? null : String(v));
  return ['q1', s(i.id), s(i.text), s(i.detail), Array.isArray(i.options) ? i.options.map(String) : null, s(i.status), s(i.createdAt)];
}
/** The digest of what the card shows — the same for the read that drew it and the press that carries it back. */
function askShownDigest(item) {
  const canon = JSON.stringify(askShownFields(item));
  return `q1:${fnv32(canon, 0x811c9dc5)}${fnv32(canon.split('').reverse().join(''), 0x9747b28c)}:${canon.length}`;
}
/** Is `item` a plain ask the one-card page draws (true), or the door's (false)? */
function isPagePlainAsk(item) {
  const i = item || {};
  if (!isAsk(i)) return false;
  if (i.action || i.card || i.facts || i.open || i.jobId || i.clearedAt || i.kind === 'notice') return false;
  if (i.i18n && (i.i18n.text || i.i18n.detail)) return false;
  return true;
}
// B-3dc8 U3 (主开发 r6400 items 19–23, lane bl-vault): THE VAULT's CARDS the page draws — their rule lives with the types' owner
// (src/foryou-actions.js vaultCardOf: the paste request of a value — the one vault page row; its answers Save / Refuse)
const { vaultCardOf, pageCardOf, endOf } = require('./foryou-actions.js');
const { cardLinesOf } = require('./vault-paste.js');   // r6520 / r6531 B: the lines a card draws — never «… below» where nothing is below
/** What the one-card page's read answers beside the item: its digest, its chips (a plain ask's only), its kind, and (a vault card)
 *  the ids its press sends, the answers it offers and (`vaultState`, the owner's read) whether the vault is locked — a state, never a
 *  value (r6531 D); every item not a plain ask, its lines as the page draws them; a CLOSED item, the END its record met (r6520,
 *  r6531 A: its row's ruled word, src/foryou-actions.js endOf) — never a value (the use law: these items hold none). */
function askPageView(item, { vaultState = null } = {}) {
  const plain = isPagePlainAsk(item), card = plain ? null : vaultCardOf(item), a = (item && item.action) || {};
  const live = !!card && card.answers.length > 0, closed = !!item && item.status !== 'open', e = closed ? endOf(item) : null;
  const end = closed ? (e && e.by && !e.unknown ? String(e.by) : String((item && item.resolvedBy) || '')) : null;
  let locked = null; if (live && typeof vaultState === 'function') { try { locked = vaultState() === 'locked'; } catch { locked = null; } }
  return {
    shown: askShownDigest(item), chips: plain ? askOptions(item, item && item.detail) : [], page: plain ? 'ask' : card ? 'vault' : pageCardOf(a.type) === 'request' ? 'request' : 'door',   // r6663: the item's card NAMED by its own row
    ...(card ? { vault: { id: String(a.requestId || ''), ...card, ...(locked === null ? {} : { locked }) } } : {}),
    ...(plain ? {} : { lines: cardLinesOf(item, { answerable: live, end }) }),
    ...(closed ? { end } : {}),
  };
}
// THE TRAY's FORM (主开发 r10866, lane card-door-in-chat — A PRESS SAYS WHAT IT SAW): every press of the tray, the For-you window,
// the chat's needs card and the vault window that ends, answers or acts on an item carries the digest of the copy its row was DRAWN
// from (the hub stamps `rowShown` on every item of the snapshot, from the WHOLE item; the row keeps it at its paint), and the door
// judges it before any act. It reaches wider than the page's form: what a re-file of an open item can move (src/user-todos.js add)
// and a row draws. A field of the store's items that a row's draw reads (ROW_SHOWN_DRAWS) is in ROW_SHOWN_FIELDS or has its
// ROW_SHOWN_OUTSIDE row saying why; a row nothing reads is dead (test-inbox-reply §12: the census, its planted read red). The bounds of r10866: a re-ask of the same words, an urgency or an end time that moved never refuses a press.
// r11006 R5, said in the bounds: a detail's repair (the same words, a longer copy over an older slice) moves the digest once — one
// refusal, its row redrawn with the longer words.
// the files a row's draw reads an item in (the census's list — test-inbox-reply §12)
const ROW_SHOWN_DRAWS = Object.freeze(['src/lib/user-todos-row.js', 'src/lib/user-todos-panel.js', 'src/lib/user-todos-actions.js', 'src/lib/user-todos-layout.js', 'src/lib/inbox-window.js',
  'src/lib/inbox-window-layout.js', 'src/lib/chat-needs-card.js', 'src/lib/vault-window.js', 'src/foryou-actions.js', 'src/ask-options.js', 'src/attention-model.js', 'src/team-answer.js']);
const ROW_SHOWN_FIELDS = Object.freeze(['id', 'status', 'createdAt', 'text', 'detail', 'i18n', 'options', 'action', 'card', 'facts', 'artifacts', 'kind', 'open', 'clearedAt', 'about', 'cwd', 'hostId']);
const ROW_SHOWN_OUTSIDE = Object.freeze({
  reasks: 'the same words asked again: the question did not move (r10866 bound)',
  reaskedAt: 'when the same words were asked again (r10866 bound)',
  urgency: 'where the row stands in the tray, not what it says (r10866 bound)',
  expiresAt: 'its end time; an item that ended is its status (r10866 bound)',
  judged: 'the judge\'s rank: the order of the rows, not their words',
  team: 'where in its team the one who asks stands (row B-5418): worked out as the list is sent, never the item\'s own; a press carries what the card said of it, and the hub refuses it by name where that moved (src/team-answer.js place_moved)',
  lies: 'with whom of its team it lies and why (row B-5418): it moves while the question stands as it was; an answer of the person\'s holds wherever it lies',
  sessionKey: 'the conversation it belongs to: an item never moves to another under its id (the store files by it)',
  sessionName: 'the conversation\'s name frozen at file time: a re-file never moves it',   // ui-words: not a head — the census's reason a field is outside the digest
  origin: 'its producer: kept on a re-file (the store sets it only when absent)',
  jobId: 'its job: a re-file matches by it, never moves it',
  resolvedAt: 'when it ended: the status says whether it is open',
  resolvedBy: 'how it ended: the status says whether it is open (a re-stamp of an ended item asks nothing new)',
  resolvedFact: 'the end its producer recorded: the status says whether it is open',
  reply: 'the reply that answered it: written only with its end (the status)',
  leadAnswer: 'the answer of whoever leads its team (row B-5418): written only with its end (the status)',
  detailTruncated: 'the snapshot\'s preview mark, not the item\'s: the digest is of the WHOLE item',
  by: 'who filed it: set at its filing, a re-file never moves it',
  plugin: 'which plugin filed it: set at its filing, a re-file never moves it',
  endedBy: 'its producer\'s end of an episode the person already resolved (markEnded): the person\'s word stands — the status says whether it is open',
  endedAt: 'when its producer ended that episode (markEnded): the status says whether it is open',
});
// 主开发 r11006 R3 — THE LAW'S SENTENCE MADE TRUE BY A CLOSED LIST: every press door of a For-you item, keyed by its file and its route
// as written (`${…}` read as `:x`; a route held in a variable by that variable's name). r11067 T3 — the list reaches where its sentence
// reaches: EVERY write of EVERY page file that draws an item (ROW_SHOWN_DRAWS) and of the paste box, by any sender the page has (the two
// fetch helpers, a method that is not a plain GET / HEAD, and the socket's send), and any other page file's write to /api/user-todos.
// Each row says how it holds: `digest` — it carries what its row drew (the law); `held` — its own judge holds it, naming the judge's file
// and the words it refuses a moved ask with (r11067 T2: each word is a code that file says — test-inbox-reply §12g reads it there);
// `refuses` — a press that only refuses need not say what it saw (r10866 9); `record` — an act on its own record, answering no words
// of the item; `owner` — named for its owner (r10869), not changed here; `not` — not a press on an item. test-inbox-reply §12g: a door
// on no row is red by name, a row no door carries is dead.
const PRESS_DOORS = Object.freeze([
  { file: 'src/lib/user-todos-actions.js', route: '/api/user-todos/:x', how: 'digest', what: '✓ ✕ ↺, the Undo, the sight-read (quiet), the ack of a vault band' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/user-todos/notices/:x', how: 'digest', what: 'Mark all read and its Undo ({id: digest})' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/user-todos/:x/reply', how: 'digest', what: 'every reply — typed, a chip, a grant\'s or a setting\'s closing reply' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/profiles/:x', how: 'digest', what: 'the browser grant\'s profile write — the item\'s door asked FIRST (GET /api/user-todos/:id?shown=), nothing written on a moved item' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/setting-holds/press', how: 'digest', what: 'the setting press (item + itemShown), judged before the value' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/end-proposals/:x/answer', how: 'held', judge: 'src/server/end-proposals.js (the card\'s own drawing)', words: 'card_changed / answered / gone' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/desktop/apps/:x/notifications/seen', how: 'record', what: 'the app\'s own notifications marked seen (its producer settles the item)' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/profiles/:x/restart', how: 'record', what: 'the named profile restarted (its producer settles the item)' },
  { file: 'src/lib/user-todos-actions.js', route: 'route', how: 'record', what: 'a declared check run again now (idempotent: «already running»)' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/floor/check', how: 'record', what: 'the browser floor checked now (idempotent)' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/teams/:x/pay', how: 'record', what: '«That is all» — the right to spend by use that the item names is taken back, as it stands at the press (one that was taken back or given anew meanwhile answers by name): no words of the item answered' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/teams/:x/hold', how: 'record', what: 'piece 3 of spending: «<name> goes on all the same» — the hold of that one member ends, whichever stands at the press (one that ended meanwhile answers `already`): no words of the item answered' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/hosts/:x/agent-update', how: 'record', what: 'device-update unit 3: «Try once more» — ONE try now of that machine\'s agent update (the manager judges the link and the record AT the press; a try in flight answers «in-flight»): no words of the item answered' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/exits/asks/:x', how: 'held', judge: 'src/exit-proxy.js answerAsk (the exit ask\'s own id; an Allow judged on the item as shown)', words: 'ask_unknown / ask_settled / ask_expired / ask_changed' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/hub-acts/asks/:x', how: 'held', judge: 'src/server/hub-act-ask.js (the ask\'s own id)', words: 'ask_unknown / ask_settled / ask_expired' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/accounts/pool-cross/asks/:x', how: 'held', judge: 'src/server/usage-pool-engine.js answerCrossProviderAsk (the ask\'s own id)', words: 'ask_unknown' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/automation/asks/:x', how: 'held', judge: 'src/server/automation-engine.js (the ask\'s own id)', words: 'ask_unknown / ask_settled / ask_expired' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/vault/run/asks/:x', how: 'held', judge: 'src/server/vault-run-door.js (the ask\'s id; its card redrawn at the press)', words: 'ask_redrawn / ask_changed / ask_settled' },
  { file: 'src/lib/user-todos-actions.js', route: ':x:x', how: 'held', judge: 'the row\'s declared answers door (src/routes/sign-in-notice.js: the ask\'s own id; B-4373 step 2: the bound pool\'s card, usage-pool-engine.js answerBoundMoveAsk, the ask\'s own id — ask_unknown; row B-5418: what a team asks for, src/server/team-asks.js answer, its id = what the card says)', words: 'ask_unknown / ask_restarted' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/vault/words-asks/:x/answer', how: 'held', judge: 'src/server/vault-paste-door.js answerWords (the words ask\'s own id; its item as it stands)', words: 'ask_unknown / ask_settled / entry_unknown' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/vault/job/asks/:x', how: 'held', judge: 'src/server/vault-job-door.js (the ask\'s own id)', words: 'ask_unknown / ask_settled / job_card_changed / card_not_whole' },   // row B-ae8c r13035: the job card's own code
  { file: 'src/lib/user-todos-actions.js', route: '/api/vault/request/asks/:x', how: 'held', judge: 'src/server/vault-paste-door.js (the request\'s own id)', words: 'ask_unknown / ask_settled' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/channels/reach-requests/:x/:x', how: 'owner', judge: 'src/server/channels-access.js decideRequest (the request decided once; its route src/routes/channels.js)', words: 'not-found / bad-state', what: 'the held words\' Deliver carries no digest — named for its owner (r10869)' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/channels/api/proposals/:x/reject', how: 'refuses', what: 'a channel API proposal rejected' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/channels/api/proposals/:x/approve', how: 'held', judge: 'src/routes/channels.js (the proposal\'s own shown)', words: 'proposal_changed' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/logins/cards/:x/:x', how: 'held', judge: 'src/server/browser-logins.js (the card\'s own shown, both verbs)', words: 'card_changed / card_gone' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/surfaces/:x/:x', how: 'held', judge: 'src/server/browser-dialogs.js (the surface\'s own shown, both verbs)', words: 'answered / gone' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/proposals/:x/approve', how: 'held', judge: 'src/server/browser-dialogs.js (the proposal\'s own shown)', words: 'proposal_changed' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/proposals/:x/reject', how: 'refuses', what: 'a browser proposal rejected' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/browser/hub-doubt', how: 'held', judge: 'src/server/browser-keeper.js answerHubDoubt (the press names its doubt — the id its item recorded; a doubt not the one standing refused, its item closed)', words: 'question_changed / question_unread / no_doubt / answer_replaced / answer_still_reading / answer_not_written / answer_not_taken / bad_answer' },   // 主开发 r11477 / r11479 (lane card-door-in-chat): the person's word on this data folder (row B-456e U1, record 3785)
  { file: 'src/lib/user-todos-actions.js', route: '/api/apps/proposals/:x/reject', how: 'refuses', what: 'an app install declined' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/desktop/apps', how: 'record', what: 'an installed app opened (its own record)' },
  { file: 'src/lib/user-todos-actions.js', route: 'pr.url', how: 'not', what: 'an attachment chip\'s look before it opens (askArtifactProbe: HEAD of a page, GET of a file\'s facts) — a read, never a write' },
  { file: 'src/lib/user-todos-actions.js', route: '/api/apps/proposals/:x/approve', how: 'held', judge: 'src/server/apps-engine.js (the card\'s own shown)', words: 'plan_changed / proposal_state' },
  { file: 'src/lib/user-todos-panel.js', route: '/api/user-todos/resolve-many', how: 'digest', what: 'Mark all seen ({id: digest}; a moved id left as it is, named)' },
  { file: 'src/lib/vault-window.js', route: '/api/vault/reveal-session', how: 'not', what: 'the second password asked to show a value (a reveal window of its own; no item)' },
  { file: 'src/lib/vault-window.js', route: '/api/vault/entry-kind', how: 'not', what: 'an entry marked as a user name or a secret (no item)' },
  { file: 'src/lib/vault-window.js', route: '/api/vault/reveal-end', how: 'not', what: 'the reveal window that press opened, ended (no item)' },
  { file: 'src/lib/vault-window.js', route: '/api/vault/runnable', how: 'not', what: 'an entry\'s «may run» switch (no item)' },
  { file: 'src/lib/vault-window.js', route: '/api/vault/contents/read', how: 'not', what: 'the window\'s own list read: a read, which a person\'s page asks by POST (row B-fa62), never a write' },
  { file: 'src/lib/vault-window.js', route: 'd.path', how: 'not', what: 'a stored value removed after its confirm (the vault\'s own rows; no item)' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/secret-requests/:x/answer', how: 'held', judge: 'src/server/vault-paste-door.js (the request\'s own id)', words: 'ask_unknown / ask_settled / ask-over' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/job-secrets/:x', how: 'held', judge: 'src/routes/vault.js (the job\'s own secrets ask)', words: 'job_secrets_gone' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/entry-words', how: 'not', what: 'a vault entry\'s words edited in its own dialog (no item)' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/secrets', how: 'not', what: 'a new vault entry saved in its own dialog (no item)' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/web-logins/read', how: 'not', what: 'the saved logins the card offers to pick from — a read by POST (row B-fa62), never a write' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/web-logins/site-words/read', how: 'not', what: 'the words before a site is added to a picked login — a read by POST (row B-fa62), never a write' },
  { file: 'src/lib/vault-paste-box.js', route: '/api/vault/files/:x/holders/read', how: 'not', what: 'who may use the file a decrypt card names — a read by POST (row B-fa62), never a write' },
  { file: 'src/lib/reset-credit-dialog.js', route: '/api/user-todos/:x', how: 'owner', what: 'the reset-credit dialog\'s closing status — the producer\'s dialog, its act judged on its own fresh read of the credits; it carries no digest' },
  { file: 'src/lib/browser-takeover-queue.js', route: '/api/user-todos/:x/reply', how: 'owner', what: 'the takeover view\'s reply to its own request\'s item — the live view\'s door, not the tray\'s; it carries no digest' },
]);
const PRESS_DOOR_FILES = Object.freeze([...ROW_SHOWN_DRAWS, 'src/lib/vault-paste-box.js']);   // r11067 T3: every write of these is a row (every file that draws an item, and the paste box); elsewhere, a write to /api/user-todos
function fnv32back(str, seed) {
  let h = seed >>> 0;
  for (let i = str.length - 1; i >= 0; i--) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** The fields a tray row draws, in a fixed order (each as the item holds it, null when absent). */
function rowShownFields(item) {
  const i = item || {};
  return ['r1', ...ROW_SHOWN_FIELDS.map((k) => (i[k] === undefined ? null : i[k]))];
}
const digestOfCanon = (canon) => `r1:${fnv32(canon, 0x811c9dc5)}${fnv32back(canon, 0x9747b28c)}:${canon.length}`;
/** The digest of what a tray row draws — the hub's stamp on the snapshot, the press's carried word, the door's judge. */
function rowShownDigest(item) { return digestOfCanon(JSON.stringify(rowShownFields(item))); }
/** The store's stamp at every snapshot (主开发 r11006 R2: nothing that grows with the tray is added to the hub's loop a broadcast).
 *  THE MARK THE STORE MOVES: the store REPLACES a field's value whenever it changes it (add's re-file, setCard, setFacts, redraw, the
 *  clear stamps clearedAt), so an item whose digest fields are the same values as at its last stamp is the same words: its digest is
 *  reused with no serializing and no hash; only an item the store changed is read again. test-inbox-reply §12f's census of
 *  src/user-todos.js (no write of a digest field's inside) guards that premise in the store's own file — it is a census of one file,
 *  not the safety. THE SAFETY (主开发 r11067 T5): a press is never refused twice for the same unchanged item — a refusal by the
 *  digest FORGETS that item's remembered digest (`forget`, called by the store's one judge, src/user-todos.js holdsShown), so the copy
 *  read again carries what the judge computes, even after a write inside a field the references cannot see. `onCanon` (a suite's):
 *  told of each item read again. */
function rowShownMemo({ onCanon = null } = {}) {
  const memo = new WeakMap();
  const stamp = (item) => {
    if (!item || typeof item !== 'object') return rowShownDigest(item);
    const m = memo.get(item);
    if (m && ROW_SHOWN_FIELDS.every((k, i) => m.refs[i] === item[k])) return m.digest;
    if (onCanon) onCanon(item);
    const digest = rowShownDigest(item);
    memo.set(item, { refs: ROW_SHOWN_FIELDS.map((k) => item[k]), digest });
    return digest;
  };
  stamp.forget = (item) => { if (item && typeof item === 'object') memo.delete(item); };
  return stamp;
}
/** A press that carries `shown` is judged against the item as it stands: true when absent (the app's own card before the tray's
 *  form, a script) or equal — the page's form (`q1:`) by askShownDigest, the tray's (`r1:`) by rowShownDigest. */
function shownHolds(item, shown) {
  if (shown === undefined || shown === null) return true;
  const s = String(shown);
  return s.startsWith('r1:') ? s === rowShownDigest(item) : s === askShownDigest(item);
}
/** A batch press's carried words (`{id: digest}`) → a Map of the string ones, or null (none carried: today's batch). */
function shownMapOf(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const m = new Map();
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' && v) m.set(k, v);
  return m.size ? m : null;
}

module.exports = { askShownFields, askShownDigest, isPagePlainAsk, askPageView, shownHolds, ROW_SHOWN_FIELDS, ROW_SHOWN_OUTSIDE, ROW_SHOWN_DRAWS, PRESS_DOORS, PRESS_DOOR_FILES, rowShownFields, rowShownDigest, rowShownMemo, shownMapOf };
