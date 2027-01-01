'use strict';
/**
 * record-state.js — WHERE THE MAKER OF A RECORD GOES ON (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A normalizer is made for one list and lives as long as it does. The maker of a record ends with its thread, and a conversation of years must not be read again for a line more: so beside the rows stand the newest places at which it may go on, and what its normalizer
 * knew there.
 *   · THE NEWEST CARDS, and every card that is still open, however old it is (a tool that runs, a question, a helper), whole: what is said of them later finds them.
 *   · THE TABLES of names, their newest TABLE entries. What they no longer know is a row of the record, and is asked of it: a card by the program's own id (`wants`), and how often a name was given (`_leftRows.findId`). So no count is kept here, and none is ever begun anew.
 *     A tool's card that goes with the state is named by it for good, whatever the table has let go: else its end, hundreds of calls later, made a second card of it (`layBack`).
 *   · EVERY FIELD OF A NORMALIZER HAS ITS WORD (WORDS): one without a word would be lost in silence, and is red (scripts/test-record-state.mjs).
 *   · WHAT IS SAID OF AN OLD CARD WITHOUT ITS NAME is a question of its own to the record (`reach`): a helper's conversation, learned when rows of it stand there already; a count of turns that an older Codex took back.
 * A place at which it may go on is the end of a turn: no text is open there, and no message floats (`mayStop`).
 * This file is PURE.
 */
const { withoutBytes } = require('./record-form.js');

const KEEP_CARDS = 64, TABLE = 256, KEEP_LEAST = 8, KEEP_CHARS = 4 * 1024 * 1024;   // (a card may hold a picture of megabytes: past so many characters the newest KEEP_LEAST go, and the open ones)

/** 'data': goes with the state as it is · 'table': its newest TABLE entries · 'cards': the list itself, laid back from the kept cards · 'wired': whose list this is and how it is read, set anew by whoever makes it · 'now': of the record being read, none between two */
const word = (w, names) => names.trim().split(/\s+/).map((n) => [n, w]);
const WINDOW = [
  ...word('data', 'seq turnIndex _floatSeqN _tornBack _picsBack _rewindPressed _permOps _addedKinds fedChars initsHeard initsCarded'),
  ...word('table', '_floatFacts _floatSeq _landedFloats _putbackToasted'),
  ...word('cards', 'messages messageIndex _afloat _openedBy _headCut _rkCounts'),
  ...word('wired', 'sessionId listeners _live _load _leftRows _handedFrom'),
  ...word('now', '_currentRk _currentUuid _currentLine _listFacts'),
];
const WORDS = Object.freeze({
  AcpMessageManager: new Map([...WINDOW,
    ...word('data', '_queue _queuePublished _queueVerbs _queueModeFrom _status _initMsgId _seenInit _goalState _todos _lastPromptText _turnLive _writtenRoad _writtenPromptId _startedPromptId _agyErrorOpen _waitsFor _turnSince _stepErrorRun _turnNo _userEcho _currentTs _helpersOn _helpersSaid _piece'),
    ...word('table', 'userMessageIds toolCards _queuedMsgIds _asksDrawn _turnBubbles _turnSubStarts _turnTools _stepErrorsSeen _cardsAwaited streams'),
    ...word('cards', 'pendingApprovals'),
    ...word('wired', 'cardsLate'),
    ...word('now', '_no _made'),   // (AcpRecordReader's)
  ]),
  CodexMessageManager: new Map([...WINDOW,
    ...word('data', `_drawn _status _chat _threadId _turnN _turnNow _turnModel _turnRunning _turnStartPending _openerSeen _currentTurnId _currentTs _currentTsKind _errorLine _refusedTurn _pendingUsageRecord _lastRidKeys _lastSearchCall _lastSearchEnd _reasons _helpersOn _historyKind
      _collabSeen _goalActive _goalCondition _goalState _queue _queuePublished _queueVerbs _queueModeFrom _seenInit _initMsgId _askedIn _standsAfter _rewindAsked _rewindAnswers _shapeDrift _compacting`),
    ...word('table', 'pendingToolCalls toolCallMessageIds userMessageIds _agentMsgSeen _turns _inTurn _turnSaid _drawnSince _cmdOpen _lateEnds _queuedMsgIds streamingAgentMessages streamingReasoningMessages'),
    ...word('cards', '_uncounted _collabByCall pendingApprovals _rcOffers'),
    ...word('wired', 'harnessLabel _refusalOf'),
    ...word('now', '_recordThreadId _itemTurn _unknownCarded _ledgerKeys _scripts'),   // (_ledgerKeys: every key it gave, read by a suite alone · _scripts: of the turn that is read, and `mayStop` asks for it)
  ]),
});
/** HOW EACH READER IS ASKED. `tools`: its table of the cards by their calls · `mayStop`: is nothing half said · `holds`: which cards go with every state, however old · `lends`, `takes`: what of it is a card, or stands in one · `speaksOf`: the calls that a record names · `reach`: what it says of cards without naming them */
const ids = (...v) => v.filter((x) => typeof x === 'string' && x);
const READERS = {
  AcpMessageManager: {
    tools: 'toolCards', mayStop: (mm) => mm._turnLive !== true && mm._afloat.length === 0 && mm.streams.size === 0, holds: () => isOpen,
    speaksOf: (rec) => { const u = rec && rec.kind === 'update' ? rec.update : null; return ids(u && /^tool_call/.test(String(u.sessionUpdate)) ? u.toolCallId : null, rec && rec.toolCall && rec.toolCall.toolCallId, rec && rec.kind === 'subagent' ? rec.toolCallId : null); },
  },
  CodexMessageManager: {
    tools: 'toolCallMessageIds', mayStop: (mm) => mm.streamingAgentMessages.size === 0 && mm.streamingReasoningMessages.size === 0 && mm._scripts.list.length === 0,
    // (a call whose end never came is asked of the record when it comes after all, so an open card is not held for that)
    holds: (mm) => { const its = new Set([...newest(mm._uncounted).map((c) => c.id), ...[...newest(mm._collabByCall).values()].map((x) => x.msgId), ...[...(mm._shapeDrift || new Map()).values()].map((x) => x.msgId), (mm._lastSearchCall || {}).msgId]); return (c) => its.has(c.id); },
    /** a helper's row stands in the table and in its card, one object: it is named here by its place in the card */
    lends: (mm) => ({ uncounted: newest(mm._uncounted).map((c) => c.id), collab: [...newest(mm._collabByCall)].map(([k, { row, ...x }]) => { const c = mm.messageIndex.get(x.msgId); return [k, x, c && c.collab ? c.collab.rows.indexOf(row) : -1]; }) }),
    takes: (mm, l) => { const c = (id) => mm.messageIndex.get(id); mm._uncounted = l.uncounted.map(c).filter(Boolean); mm._collabByCall = new Map(l.collab.filter(([, x, i]) => i >= 0 && c(x.msgId)).map(([k, x, i]) => [k, { ...x, row: c(x.msgId).collab.rows[i] }])); },
    speaksOf: (rec) => { const p = (rec && rec.payload) || {}, it = p.item && typeof p.item === 'object' ? p.item : {}; return rec && ((rec.type === 'response_item' && p.type !== 'message' && p.type !== 'reasoning') || rec.type === 'event_msg') ? ids(p.call_id, p.callId, p.id, it.call_id, it.id) : []; },
    reach: (mm, rec) => {
      const p = rec && rec.type === 'event_msg' ? rec.payload || {} : {}, a = p.type === 'sub_agent_activity' ? p : p.item && p.item.type === 'SubAgentActivity' ? p.item : null;
      if (a && (a.agent_thread_id || a.agentThreadId)) { const tid = String(a.agent_thread_id || a.agentThreadId), name = String(a.agent_path || a.agentPath || ''); return Object.entries(mm._status.subagents).some(([k, v]) => v === tid && (k === name || k.endsWith(`/${name}`))) ? null : { helpers: true }; }   // (one that is known is known in its rows)
      return p.type === 'thread_rolled_back' ? { turns: Math.max(1, Math.floor(Number(p.num_turns ?? p.numTurns)) || 1) } : null;
    },
  },
};
const named = (table, mm) => { for (let c = mm && mm.constructor; c && c.name; c = Object.getPrototypeOf(c)) if (table[c.name]) return table[c.name]; return null; };
/** the table of a reader, or of the one it is made of */
const wordsOf = (mm) => named(WORDS, mm), readerOf = (mm) => named(READERS, mm);

/** a value with a Map or a Set in it, as it can be written down, and back */
const pack = (v) => (v instanceof Map ? { $m: [...v].map(([k, x]) => [k, pack(x)]) } : v instanceof Set ? { $s: [...v] } : Array.isArray(v) ? v.map(pack) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)])) : v);
const unpack = (v) => (Array.isArray(v) ? v.map(unpack) : v && typeof v === 'object' ? (Array.isArray(v.$m) ? new Map(v.$m.map(([k, x]) => [k, unpack(x)])) : Array.isArray(v.$s) ? new Set(v.$s) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x)]))) : v);
const newest = (v) => (v instanceof Map ? new Map([...v].slice(-TABLE)) : v instanceof Set ? new Set([...v].slice(-TABLE)) : Array.isArray(v) ? v.slice(-TABLE) : v);

/** may a card still change? → it goes with every state */
const isOpen = (c) => c.status === 'pending' || c.status === 'streaming' || !!(c.permission && !c.permission.resolved && !c.permission.stale) || !!(c.taskInfo && c.taskInfo.status === 'running') || c.cardReading === true;
/** may the maker go on from here later? Only where nothing is half said */
const mayStop = (mm) => readerOf(mm).mayStop(mm);

/** how many characters a card's texts have, about */
const sizeOf = (v) => (typeof v === 'string' ? v.length : Array.isArray(v) ? v.reduce((n, x) => n + sizeOf(x), 0) : v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + sizeOf(x), 0) : 0);
/** WHAT A NORMALIZER KNOWS HERE → a value that JSON writes. `ordOf(card)`: the card's place in the record; `bare`: a picture's bytes stay in the program's own file (record-form.js `withoutBytes`) */
function stateOf(mm, { ordOf, cards = KEEP_CARDS, bare = false } = {}) {
  const light = (c) => (bare && Array.isArray(c.content) && c.content.some(withoutBytes) ? { ...c, content: c.content.map((b) => withoutBytes(b) || b) } : c);
  const words = wordsOf(mm); if (!words) throw new Error('no table of its fields');
  const list = mm.messages; let from = list.length; for (let chars = 0; from > 0 && list.length - from < cards; from--) { if (list.length - from >= KEEP_LEAST && chars > KEEP_CHARS) break; chars += sizeOf(list[from - 1]); } const R = readerOf(mm), goes = R.holds(mm), held = list.filter((c, i) => i >= from || goes(c)), data = {}, table = {};
  for (const [name, w] of words) if (mm[name] !== undefined) { if (w === 'data') data[name] = pack(mm[name]); else if (w === 'table') table[name] = pack(newest(mm[name])); }
  return { of: mm.constructor.name, cards: held.map((c) => [ordOf(c), light(c)]), asks: [...mm.pendingApprovals].map(([k, p]) => [k, p.msgId]), ...(R.lends ? { lent: R.lends(mm) } : {}), data, table };
}
/** …AND A NORMALIZER THAT KNOWS IT: `mm` = a new one, `has(name)` = is a card of this name in the record above the place → Map(card → its place). The state is taken as it was read, and is this normalizer's from then on */
function layBack(mm, state, { has }) {
  if (state.of !== mm.constructor.name) throw new Error('the state is another reader\'s');
  for (const [name, v] of Object.entries(state.data)) mm[name] = unpack(v);
  for (const [name, v] of Object.entries(state.table)) mm[name] = unpack(v);
  const at = new Map(); mm.messages = []; mm.messageIndex = new Map();
  for (const [ord, card] of state.cards) lay(mm, card, at, ord);
  const R = readerOf(mm), tools = mm[R.tools]; for (const [, c] of state.cards) if (c.toolCallId && !tools.has(c.toolCallId)) tools.set(c.toolCallId, c.id);
  if (R.takes) R.takes(mm, state.lent);
  mm.pendingApprovals = new Map(state.asks.filter(([, id]) => mm.messageIndex.has(id)).map(([k, id]) => [k, { msgId: id, permission: mm.messageIndex.get(id).permission }]));   // (one object on the card and in the table: an answer is written into it)
  const pre = `${mm.sessionId}:`;
  mm._leftRows = { findId: (id) => (has(String(id).startsWith(pre) ? String(id).slice(pre.length) : String(id)) ? 0 : -1) };
  return at;
}
const lay = (mm, card, at, ord) => { mm.messages.push(card); mm.messageIndex.set(card.id, card); at.set(card, ord); };

/** WHAT A RECORD SPEAKS OF THAT ITS NORMALIZER DOES NOT HOLD → the program's own ids of the cards to be laid beside it first (`layCard`): a result that comes hundreds of cards behind its call, whose card had been closed */
function wants(mm, rec) {
  const R = readerOf(mm), tools = mm[R.tools]; return [...new Set(R.speaksOf(rec).filter((id) => !mm.messageIndex.has(tools.get(id))))];
}
/** …and what it says of cards without naming them → null · { helpers: true }: of a helper's rows, wherever they stand · { turns: n }: of the last n turns, whole */
const reach = (mm, rec) => { const R = readerOf(mm); return R.reach ? R.reach(mm, rec) : null; };
/** …a card of the record, laid where nothing stands on it: in front of the kept ones. WHOLE: of one that was cut (`fat`) the maker reads the lines again first, for what is said of it is added to what it says */
function layCard(mm, card, at, ord) {
  mm.messages.unshift(card); mm.messageIndex.set(card.id, card); at.set(card, ord);
  if (card.toolCallId) mm[readerOf(mm).tools].set(card.toolCallId, card.id);
}

module.exports = { KEEP_CARDS, TABLE, WORDS, isOpen, mayStop, stateOf, layBack, wants, reach, layCard };
