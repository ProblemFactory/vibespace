'use strict';
/**
 * card-lines.js — E7 STEP THREE «A LIVE CARD LEARNS ITS LINE» (memo 3 §E7 laws 2–4; 主开发 r10696 / r10702; lane bl-chat-a). ORCH.
 *
 * A card the hub made from the live stream (or rebuilt from the transcript's tail) carries no file line: the slab's cards do (the
 * converter hands each record its line), the live ones never did. Here a live card LEARNS its line from the transcript itself:
 *  · WHEN (r10702 (a)): at the TURN's END (the parse's `result`, and the device feed's twin), for every conversation, whatever a page
 *    draws (主开发 r17700); and for a list just LOADED from the file, once, behind the answer of the attach that loaded it (主开发 r18268: loadLines
 *    below). Never on a timer, never for a page's ask: a jump to a card the list holds goes by its place in the list.
 *  · HOW A LOAD's CARDS: by the byte their record began at when the file was read. Its line index says which line begins there; no key is read back,
 *    and a file that is not, to its end, what was read gives no line of any.
 *  · HOW ANY OTHER CARD (主开发's law 1): a transcript worker reads the keys of the lines past the resident's stamp (src/transcript-folds.js keysAt) and a
 *    line is placed ONLY when the record at it carries that very key, READ BACK by a parse — u: its top-level uuid; t: a tool_use
 *    block with that id; m: its message's id AND the card's own block (type, length, head). No order of the vendor's records is
 *    assumed: a key two records carry, or none, places nothing. One record on several lines is one (src/read-once.js): the first of them, where the list draws it.
 *  · NOTHING ON THE LOOP (主开发's law 2): the walk and the parse run in a transcript worker (the turn's end in the look's own lane, a press in
 *    the file's fold lane: src/adapters/codex.js backgroundRead / poolRead); the hub keeps a line on a card it already holds
 *    and no more (no column, no number of its own: a walk begins at the line held by the cards above the oldest one asked, else at the
 *    stamp: startLine). A long turn's cards are asked in portions, a bounded number a turn's end, the newest ones first (place).
 *  · THE MARK (law 1): the stamp's inode is the file the resident was read from — a file that is not it (an adopted fork, a replaced
 *    file) places nothing. A PAIRED MACHINE's conversation places nothing (its road is closed since step one: the index road stays,
 *    said in kb-api.md); a harness whose cards carry no record uuid (CARD_UUID false) places nothing.
 *  · LAW 3, THE RE-KEY: a card keyed by its own bytes' hash (a typed prompt, `h:`) whose record lands is re-keyed to the record's
 *    key — the id a slab of the file gives it (`<prefix>:u:<uuid>`). A card whose answer a person still owes is left WHOLE, re-keyed at the
 *    first landing after it settles (r10702 (b): no alias, never two ids for one card) — but a CALL's card, whose id never moves, learns its
 *    line while its question waits (主开发 r15902: isCall), and the waiting row says it (src/helper-ask.js pendingAsksOf). AN ID THAT
 *    MOVES IS A STORE MOVE (主开发 r10970 B1): the re-key walks ONE closed census of every holder (REKEY_HOLDERS below; the page's twin
 *    REKEY_PAGE). It runs for everyone since 2.369.462 (before, only with the setting history.rangeCards on); it waits while an older
 *    page holds the conversation (rekeyMay), and a page's press that still says the OLD id is answered by it (nowNamed: 主开发 r17789 (7)).
 *  · ONE OP A LANDING, and one for every LOAD_SLICE cards of a load (主开发's law 4): `{op: 'lines', lines: {id: line}, rekeys: [{from, to}]}` through the conversation's normalizer —
 *    every page of the conversation gets it (the op ring); kb-api.md.
 * LAW 4, THE CARD KINDS: `kindOf` classes every card's key — FILE-BACKED (m:, u:, t:, a frame-stamped h:) or HUB-ONLY (s<seq>, an h:
 * with no record uuid, the fixed ids of the hub's own makers) — and test-card-lines holds every minting site to a row.
 */
const { isDeepStrictEqual } = require('node:util');
const { cutOf, isPersonPrompt, isSummary, startsATurn, rowOfChain } = require('../rewind-cut.js');
const HOMES = require('../card-homes.js');
const { RECORD_KEY } = require('../message-manager.js');
const { placeId } = require('../history-seam.js');
const { rewoundByRecord } = require('../rewind-ops.js');
const KEYS_MAX = 256;   // one landing's ask (src/transcript-folds.js KEYS_MAX)
const PORTIONS_MAX = 4;   // a turn's end: landings at most (1 024 cards), the rest at the next one
const MISSES_MAX = 3, MISSES_TYPED = 32;   // turns' ends a card is asked at while no walk finds its record (place)
const missed = new WeakMap();   // card → how many walks to the file's end gave it no line
const HEAD = 64;        // an m: card's block head, read back against its record's block
const HUB_ONLY = /^s\d+$/;   // message-window _nextId's s-fallback (transcript-service HUB_ONLY's twin, without the .n)

/** do this harness's cards carry their record's uuid (its normalizer's own word) */
function cardUuidOf(backend) { try { return require('../harnesses').get(backend || 'claude')?.Normalizer?.CARD_UUID === true; } catch { return false; } }
/** a card id's record part without its prefix and its .n (`<prefix>:<recordKey>[.n]`) */
function keyPartOf(id) {
  const s = String(id == null ? '' : id), i = s.indexOf(':');
  return i < 0 ? '' : s.slice(i + 1).replace(/\.\d+$/, '');
}
const anchorable = (u) => { try { return require('../history-at.js').anchorable(u); } catch { return false; } };
/** an m: card's block, the way the record's own block is read back (text or thinking: its type, its length, its head) */
function blockOf(m) {
  const b = m && Array.isArray(m.content) ? m.content[0] : null;
  const text = b && typeof b.text === 'string' ? b.text : null;
  return b && (b.type === 'text' || b.type === 'thinking') && text !== null ? { type: b.type, len: text.length, head: text.slice(0, HEAD) } : null;
}
/** LAW 4 (PURE): the card's kind by its key → 'file' | 'hub' */
function kindOf(m) {
  const rk = keyPartOf(m && m.id);
  if (!rk || HUB_ONLY.test(rk) || m.beforeClear === true || rk.startsWith('u:vscleared-')) return 'hub';   // (row B-8656: a card above the line of a chat that was cleared is of another file, and the line itself of none)
  if (/^[mut]:/.test(rk)) return 'file';
  if (rk.startsWith('h:') && anchorable(m.uuid)) return 'file';   // a typed prompt the wrapper stamped with its record's uuid
  return 'hub';
}
/** the ask of one card with no line (PURE) → {k, v, b?, rekey?, beside?} | null */
const askOf = (m) => (m && HOMES.fileLine(m) === null ? besideOf(m) || recordOf(m) : null);
/** A CARD WHOSE RECORD STANDS ELSEWHERE IN THE FILE THAN THE CARD IN THE LIST, or is another card's too (主开发 r17826): its line is learnt BESIDE it (src/card-homes.js RECORD_LINE), it is told to no page, and
 *  nothing is re-keyed. One of several messages the program took as one record (`batchOf`: that record's uuid) · another agent's message the hub drew itself (src/message-manager.js RECORD_KEY: the
 *  program's id of it, else its words) · a published change (its address). → its key | null: it stands where its record is, or nothing names that */
function besideOf(m) {
  if (m.batchOf && anchorable(m.batchOf)) return { k: 'u', v: m.batchOf, beside: true };
  if (m[RECORD_KEY]) return { ...m[RECORD_KEY], beside: true };
  const b = m.noticeKind === 'code-change-published' && Array.isArray(m.content) ? m.content[0] : null;
  return b && typeof b.url === 'string' && b.url ? { k: 'l', v: b.url.slice(0, 200), beside: true } : null;
}
/** …and of a card whatever it knows: the key its record is read back by */
function recordOf(m) {
  if (!m || kindOf(m) !== 'file') return null;
  const rk = keyPartOf(m.id);
  if (rk.startsWith('m:')) { const b = blockOf(m); return b ? { k: 'm', v: rk.slice(2), b } : null; }
  if (rk.startsWith('u:')) return { k: 'u', v: rk.slice(2) };
  if (rk.startsWith('t:')) return { k: 't', v: String(m.toolCallId || rk.slice(2)) };   // the call's own id: one that ends in a point and a number is no second card's name
  return { k: 'u', v: m.uuid, rekey: true };   // h: with its record's uuid (kindOf said so)
}
/** THE CALL's CARD MAY LEARN ITS LINE WHILE A PERSON OWES ITS ANSWER (主开发 r15902): its id is the call's own, `t:<tool id>`, and never moves, so a
 *  line is all a landing gives it — and a waiting question is what a person jumps to. What is left whole is what a re-key would move */
const isCall = (m) => keyPartOf(m && m.id).startsWith('t:');
/** the ids whose answer a person still owes (left whole: no re-key until they settle, and no line but a call's) */
function owedIds(mm) {
  const out = new Set();
  try { for (const a of (typeof mm.pendingAsks === 'function' ? mm.pendingAsks() : [])) if (a && a.msgId) out.add(a.msgId); } catch { }
  for (const m of mm.messages || []) if (m && m.permission && typeof m.permission === 'object' && !m.permission.resolved) out.add(m.id);   // an ask still open (message-manager: `resolved` set when it settles)
  for (const m of (mm._afloat || [])) if (m && m.id) out.add(m.id);   // a person's message the agent has not read yet
  return out;
}

/** 主开发 r10970 B1 — THE RE-KEY's CENSUS (the class: an id moves, so EVERY holder is counted). ONE CLOSED LIST of everything that can
 *  hold a card's id while a turn ends, each a ROW with its word:
 *   'moved'     — the re-key moves it (`move`; a Map or a Set by key, by value and by member: MAPSET);
 *   'stable'    — keyed by something that never moves (said);
 *   'cannot'    — it never holds a typed message's id (why);
 *   'not-moved' — it can hold one and stays as it is: why no person meets the old id there, or what the re-key waits for.
 *  `at`: 'mm' (a field of the conversation's normalizer — test-card-lines §7 holds EVERY field the converter's two files assign on
 *  themselves to a row: one not on it is red), 'session' (a field of the hub's session), 'store' (a store outside the conversation).
 *  The page's twin: src/lib/chat-view.js REKEY_PAGE (the page's walk of its own list). rekeyCard walks THIS list. */
const MAPSET = (x, from, to) => {
  if (x instanceof Map) {
    if (x.has(from)) { const v = x.get(from); x.delete(from); x.set(to, v); }
    for (const [k, v] of x) if (v === from) x.set(k, to);
  } else if (x instanceof Set) { if (x.has(from)) { x.delete(from); x.add(to); } }
};
const FIELD = (key) => (o, from, to) => { if (o && typeof o === 'object' && o[key] === from) o[key] = to; };
const row = (at, name, word, why, move = null) => ({ at, name, word, why, ...(move ? { move } : {}) });
const NUM = 'a number: no card id', BOOL = 'a yes or no: no card id';
const REKEY_HOLDERS = [
  // ── the conversation's normalizer (src/message-manager.js, src/message-window.js) ──
  row('mm', 'messages', 'moved', 'the cards themselves: the card\'s own id is set once, after every row below (rekeyCard)'),
  row('mm', 'messageIndex', 'moved', 'the cards by id: the key moves', MAPSET),
  row('mm', 'userMessageIds', 'moved', 'a webui msgId → the card\'s id: the value moves', MAPSET),
  row('mm', '_cliUserUuids', 'moved', 'a CLI record\'s uuid → the card drawn for it: the value moves', MAPSET),
  row('mm', '_floatFacts', 'moved', 'an afloat card\'s facts by its id (the key moves) and the card it rides before (rideBefore moves)', (x, from, to) => { MAPSET(x, from, to); if (x instanceof Map) for (const v of x.values()) FIELD('rideBefore')(v, from, to); }),
  row('mm', '_floatSeq', 'moved', 'the order a card went afloat, by its id: the key moves', MAPSET),
  row('mm', '_landedFloats', 'moved', 'the ids of cards that took their place: the member moves', MAPSET),
  row('mm', '_tornBack', 'cannot', 'how many messages the hub gave back as torn, whose wrapper says so a moment later: ' + NUM),
  row('mm', '_webuiCopies', 'moved', 'a webui msgId → {cliUuid, id, ran}: the copy\'s card id moves, so a copy still unclaimed is claimed after the re-key', (x, from, to) => { if (x instanceof Map) for (const v of x.values()) FIELD('id')(v, from, to); }),
  row('mm', '_stopMark', 'moved', 'the program\'s own word of an interruption, drawn in the turn that runs ({id}): its card\'s id moves, so the turn\'s end still finds it', FIELD('id')),
  row('mm', '_openedBy', 'moved', 'the card that opened a turn above held floats ({id, landed}): its id moves; landed are the cards themselves', FIELD('id')),
  row('mm', '_rewindAsked', 'moved', 'a rewind asked: its last card\'s id (lastId, the cut\'s bound) moves', FIELD('lastId')),
  row('mm', '_rewindPressed', 'moved', 'a rewind pressed: its last card\'s id (lastId, the cut\'s bound) moves', FIELD('lastId')),
  row('mm', '_rkCounts', 'moved', 'the cards minted a record key: the new key is counted, so a later record of it mints «.1», never the re-keyed card\'s id', null),
  row('mm', '_afloat', 'moved', 'the afloat cards themselves (an afloat card is owed: never re-keyed while afloat)'),
  row('mm', '_askIds', 'moved', 'the asks\' card ids (tool cards): the member moves', MAPSET),
  row('mm', '_lateWaiting', 'moved', 'the late allows\' card ids (tool cards): the member moves', MAPSET),
  row('mm', 'pendingToolCalls', 'cannot', 'a tool_use id → {msgId: the TOOL card\'s id}: never a typed message\'s'),
  row('mm', 'taskMsgByToolUse', 'cannot', 'a tool_use id → a TASK card\'s id'),
  row('mm', 'taskMsgByTaskId', 'cannot', 'a task id → a TASK card\'s id'),
  row('mm', '_autoAllowLines', 'cannot', 'a tool_use id → its ASK card\'s id'),
  row('mm', '_codeChangeCards', 'cannot', 'a url → its CODE CHANGE card'),
  row('mm', '_shapeDrift', 'cannot', 'a record shape → its DRIFT card ({msgId}: a system card)'),
  row('mm', '_lastHookCard', 'cannot', 'the last HOOK card ({msgId}: a system card)'),
  row('mm', '_openSafetyStop', 'cannot', 'the open SAFETY STOP card ({id}: a system card)'),
  row('mm', '_openText', 'cannot', 'the text card of an answer still open, the card itself: never a typed message\'s'),
  row('mm', '_writing', 'cannot', 'the text whose letters come before its record (row B-f955), the card itself: never a typed message\'s'),
  row('mm', '_blocks', 'cannot', 'a count of the newest answer\'s blocks, by its message\'s id: no card'),
  row('mm', '_initMsgId', 'cannot', 'the INIT card\'s id'),
  row('mm', '_rcOffers', 'cannot', 'the open reset-credit offers: the hub\'s own cards'),
  row('mm', '_outcomeDriftStash', 'cannot', 'a rebuild\'s pending drift notes (no live card)'),
  row('mm', '_asksSig', 'cannot', 'the open asks\' signature (tool cards\' asks)'),
  row('mm', '_unknownCarded', 'cannot', 'the last unknown record carded whole: a raw record'),
  row('mm', '_initFrame', 'cannot', 'the init frame: a raw record'),
  row('mm', '_lastInitPrint', 'cannot', 'the init frame\'s print'),
  row('mm', '_currentRk', 'cannot', 'the record key of the record being converted: set inside one record\'s conversion only'),
  row('mm', '_currentUuid', 'cannot', 'the uuid of the record being converted'),
  row('mm', '_tipUuid', 'cannot', 'the uuid of the newest record of the conversation, a card or none'),
  row('mm', '_border', 'cannot', 'the uuids of the compaction boundaries met, which draw no card, and those of the records the last one carried over'),
  row('mm', '_tipTurnUuid', 'cannot', 'the uuid of its newest record of a turn'),
  row('mm', '_currentLine', 'cannot', 'the file line of the record being converted'),
  row('mm', 'heldStart', 'cannot', 'where the kept copy begins that is shown while the file is not loaded: a place in a file, no card'),
  row('mm', '_currentTs', 'cannot', 'the time of the record being converted'),
  row('mm', '_stampTs', 'cannot', 'the time of the last record that carried one'),
  row('mm', '_noTime', 'cannot', 'does the record being converted say no time'),
  row('mm', '_peerMsgIds', 'stable', 'peer notes\' own msg_ids, never a card id'),
  row('mm', '_handOvers', 'stable', 'by the number of a press that handed group messages over, never a card id'),
  row('mm', '_queuedMsgIds', 'stable', 'webui msgIds (the bubbles wearing a queued chip)'),
  row('mm', '_latePics', 'stable', 'webui msgIds (the bubbles with a picture that could not be read as they were drawn, row B-3a40)'),
  row('mm', '_cliPlaced', 'stable', 'webui msgIds the CLI\'s record placed'),
  row('mm', '_cliHas', 'stable', 'webui msgIds whose copy the CLI\'s record claimed'),
  row('mm', '_acts', 'stable', 'webui msgId → the count of acts on it'),
  row('mm', '_queue', 'stable', 'the wrapper\'s queue rows, by webui msgId'),
  row('mm', '_putbackToasted', 'stable', 'put-back drop ids'),
  row('mm', '_picsBack', 'stable', 'the pictures that came back with one put-back: its drop id and three counts'),
  row('mm', '_askedAt', 'stable', 'helper asks by their request id'),
  row('mm', '_askStash', 'stable', 'control requests by their request id'),
  row('mm', '_helperOrphans', 'stable', 'helper asks by their request id'),
  row('mm', '_rewindAnswers', 'stable', 'rewind request ids'),
  row('mm', '_rewindPresses', 'stable', 'rewind presses: request ids, moments and record uuids'),
  row('mm', '_rewindMoments', 'stable', 'the presses the records of a conversion speak of, by record, only while it runs'),
  row('mm', '_notifKeys', 'stable', 'a harness notice\'s key → its turn'),
  row('mm', '_writesLostSeen', 'stable', 'record uuids'),
  row('mm', '_fedUuids', 'stable', 'record uuids'),
  row('mm', '_turnUuids', 'stable', 'record uuids (the init\'s user_message_uuids)'),
  row('mm', '_farCuts', 'stable', 'far cuts by their anchor record'),
  row('mm', '_pendingRowCut', 'stable', 'a rewind cut by its record uuids'),
  row('mm', '_chain', 'stable', 'the chain of the file\'s rows, by record uuids, only while a conversion runs (src/rewind-cut.js Chain)'),
  row('mm', '_backAt', 'moved', 'the last card above the first row written after a rewind in the terminal ({lastId}), until the file proves it: its id moves', FIELD('lastId')),
  row('mm', '_harnessTasks', 'stable', 'harness tasks by their task id'),
  row('mm', '_pendingTaskCreates', 'stable', 'TaskCreate calls by their tool_use id'),
  row('mm', '_addedKinds', 'stable', 'record kinds → a count'),
  row('mm', '_bgTasks', 'stable', 'background task levels'),
  row('mm', '_makes', 'cannot', 'what it makes just now, one word of the wrapper\'s (row B-5418)'),
  row('mm', '_ledger', 'stable', 'the pass\'s mint ledger (src/history-pass.js): ids as MINTED — a re-key mints nothing, and the CLI\'s own record of a stamped prompt is drawn by _cliUserUuids (moved above), never minted again'),
  row('mm', '_noteFold', 'cannot', 'the pass\'s fold note: a function (its folds are hook, safety-stop and page-picture cards)'),
  row('mm', '_place', 'cannot', 'a page of the pass watches the one door every card is laid by: a function (src/history-pass.js rangeIn)'),
  row('mm', 'recordsFromStart', 'cannot', BOOL),
  row('mm', 'belowStart', 'cannot', BOOL),
  row('mm', '_follow', 'cannot', 'the list of a file followed as it grows (its open answer, the card itself): it is no live conversation\'s, and nothing is typed into it'),
  row('mm', 'derivedArtifacts', 'cannot', 'a rebuild\'s artifact rows (tool ops)'),
  row('mm', 'helperFilesOwed', 'cannot', 'records of the file that ended a helper, taken off as the rebuild ends: no card'),   // row B-512b: a rebuild whose helpers' files are learnt behind it
  row('mm', 'cardsLate', 'cannot', 'one word: how a helper\'s card that is still being read comes to this list (row B-512b)'),
  row('mm', 'artifactSlab', 'cannot', 'a rebuild\'s slab bounds (lines)'),
  row('mm', 'olderDues', 'cannot', 'the stores\' cards the older pages lay, by their own ids (a group\'s, a notice\'s, a deliverable\'s…), and the cards nothing gives back, as they are: of the typed messages only one that never ran, which no record will ever name'),
  row('mm', '_goalState', 'cannot', 'the goal\'s condition'),
  row('mm', '_cost', 'cannot', 'the cost reading'),
  row('mm', '_costSeek', 'cannot', 'the cost reading\'s key'),
  row('mm', '_settling', 'cannot', 'a settle window ({until, hook})'),
  row('mm', '_queueVerbs', 'cannot', 'the queue\'s verb list'),
  row('mm', '_queueModeFrom', 'cannot', 'the running wrapper\'s word on from when a mode picked holds'),
  row('mm', '_lastServedModel', 'cannot', 'a model name'),
  row('mm', '_listFacts', 'cannot', 'while a list is converted: what it says of the places it passed over and of the answers to close (src/read-once.js listFacts), by record — null outside a conversion'),
  row('mm', 'listeners', 'cannot', 'functions'),
  row('mm', 'recordTable', 'cannot', 'the record table\'s functions'),
  row('mm', '_refusalOf', 'cannot', 'the reader its harness\'s descriptor handed in (B-e243, src/normalizers.js createMessageManager): a function, no card id'),
  row('mm', 'sessionId', 'cannot', 'the conversation\'s own id (every card\'s prefix)'),
  row('mm', 'harnessLabel', 'cannot', 'the harness\'s words'),
  row('mm', '_placeTx', 'cannot', 'the conversation\'s thread id'),
  ...['seq', 'turnIndex', 'fedChars', 'initsHeard', 'initsCarded', '_floatSeqN', '_handOrder', '_asksVer', '_asksLetGo', '_replayAt', '_permOps', '_headCut', 'leftChars', '_handedFrom'].map((n) => row('mm', n, 'cannot', NUM)),   // _headCut: E8 cut (i), the cards trimmed from the head (a count) · leftChars: of the characters fed, those its cards hold no more (src/server/history-trim.js) · _handedFrom: a position
  row('mm', '_load', 'cannot', 'a load\'s own table till its cards\' lines are known (主开发 r18268): the cards themselves, by the byte their record begins at — no id'),
  row('mm', '_leftRows', 'cannot', 'one row of each card that stands above the list, let go of or never in it (src/history-rows.js): a re-key is of a card the list holds'),
  ...['_live', '_subView', '_farResults', '_queuePublished', '_turnLive'].map((n) => row('mm', n, 'cannot', BOOL)),
  row('mm', '_turnStartPending', 'cannot', 'yes, no, or «owed» (row B-f955: the turn\'s first card was taken back): no card id'),
  // ── the hub's session ──
  row('session', '_searchIx', 'moved', 'the search index\'s live cursor (src/server/search-index.js): the ids it sent and walked move, so the re-keyed card is never sent as a second row', (x, from, to) => { if (x && typeof x === 'object') { MAPSET(x.sent, from, to); MAPSET(x.walked, from, to); } }),
  row('session', '_opRing', 'stable', 'the ops by their seq: the `lines` op rides the ring after the card\'s create, so a page that replays it re-keys in order'),
  row('session', '_rewindOut', 'stable', 'rewind requests by their request id'),
  // 主开发 r11038 S2 — THE SESSION's OTHER HOLDERS, HUNTED (every SESSION_FIELDS row read; test-card-lines §7 walks a session the turn's
  // consumers wrote): only the normalizer, the search index's cursor and the op ring hold a card id; these name the rest the ruling asked
  row('session', '_normalizer', 'moved', 'the conversation\'s normalizer: its own fields are the rows at «mm» above'),
  row('session', '_noticeCards', 'cannot', 'VibeSpace\'s own notices kept on the conversation (no msgId, src/notice-ring.js): card objects, never a typed message — an id there would follow card.id'),
  row('session', '_turnOpen', 'stable', 'THE TURN\'s TRUTH (src/server/session-brain.js): record uuids and task ids'),
  row('session', '_sbSeen', 'stable', 'the record gate: record uuids (or request ids)'),
  row('session', '_turnBy', 'cannot', 'the turn\'s opener facts: no card id'),
  row('session', '_convFacts', 'stable', 'the conversation facts: task ids'),
  row('session', '_artifacts', 'cannot', 'THE ARTIFACT ROWS: lastId is the op that moved a row (a tool call\'s, an ask\'s, a page\'s id), never a typed message\'s'),
  row('session', '_helperArtifacts', 'cannot', 'a helper\'s artifact door: tool ids'),
  row('session', '_resetCreditAsked', 'cannot', 'THE FOR-YOU BOOKKEEPING of a wall: a limit event\'s key'),
  row('session', '_resetCreditEvent', 'cannot', 'the limit event: its key'),
  row('session', 'buffer', 'stable', 'the chat ring: records by webui msgId'),
  // B-54e3 THE KEPT HEAD (src/server/journal-head.js): what an ACP ring's trim cuts — record lines, the conversation's words, as the ring holds them
  row('session', '_headKeep', 'stable', 'the head\'s queue on the store writer: cut record lines by their own ids, as the ring held them'),
  row('session', '_headChain', 'stable', 'the cuts in order: a pending step holds its cut\'s record lines (their own ids) until the queue takes them'),
  row('session', '_headHeld', 'stable', 'a failed keep\'s cuts kept in memory: record lines by their own ids'),
  row('session', '_headPend', 'stable', 'the restart seam: the cuts waiting behind the life\'s identity — record lines by their own ids, as the ring held them'),
  row('session', '_cutsWhileRead', 'stable', 'the cuts a whole read keeps for its fold: ring text, records by their own ids'),
  row('session', '_subNormalizers', 'cannot', 'the helpers\' own normalizers (src/server/stdout/claude-stream-json.js): their cards carry «sub-<toolUseId>:» ids, never a typed message of this conversation'),
  // ── the stores outside the conversation ──
  row('store', 'search index rows', 'moved', 'the search index keeps a typed message\'s row under its record key (mid): the re-key hands the index its moves (src/server/search-index.js noteRekeys), and the next flush moves each row in the index\'s own worker (rekeyMessages; a row of the new key already standing: the old one dropped); a move that fails falls to «drop the row and send the card again» at the next flush — a hit never names an id no card holds for longer than one flush (主开发 r11038 S1 / r11060 (a))'),
  row('store', 'a page\'s id on its way to a hub door', 'moved', 'a rewind press or confirm (src/server/rewind-requests.js, rewind-files-door.js) carries the id the page held when it was sent, or when its confirm was opened: each door looks it up by nowNamed, so the OLD id names the same card (主开发 r17789 (7)). No second id is drawn or sent: the names kept answer an ask, no more'),
  row('store', 'the read mark', 'stable', 'the page\'s unread line is by position and time, never kept on the hub by a card id'),
  row('store', 'a For-you quote', 'stable', 'a tray answer\'s quote names its ITEM\'s id (src/artifacts.js quotedOps), never a card\'s'),
  row('store', 'a bookmark', 'cannot', 'bookmarks.json keeps folders (paths), never a card'),
  row('store', 'a message\'s meta row', 'cannot', 'a billing row is by its request id (an agent\'s message): a typed message has none'),
  row('store', 'an artifact row', 'cannot', 'its lastId is the op that moved it (a tool call\'s own id), never a typed message\'s'),
  row('store', 'the rewind\'s kept-lines record', 'not-moved', 'a line a files rewind kept (src/server/rewind-kept-door.js) is keyed by its PRESS; it keeps the card\'s id (msgId, from the page\'s ask) seven days and is sent to every page, but NO reader reads that id today — the line\'s words read the message\'s time (msgAt) — so a stale id is met by no person; not moved (a write to the conversation\'s kept record)'),
  row('store', 'a draft', 'stable', 'drafts.json keeps the composer\'s text by its window, never a card id'),
  row('store', 'an older page (no history-at word)', 'not-moved', 'an older bundle\'s view holds the cards it was sent and reads no `lines` op, so it cannot move a re-keyed id (主开发 r11220 (iii)): while one holds the conversation its re-key WAITS (rekeyMay, src/server/old-page.js holds) — the typed message keeps its hash id and no line, the turn\'s other cards are placed; ONE EPOCH (主开发 r11414): an older page that attached or created it marks the conversation, and the wait holds while one is attached OR the mark stands at the current epoch — it ends when the epoch moves (a hub restart, a rebuild of the history), where a returning page rebuilds its window from the slab'),
];
/** 主开发 r11151 T5 — THE SESSION's FIELDS THAT HOLD NO CARD ID, TYPED with each why (read from src/session-schema.js's note or the line
 *  that writes it): with the «session» rows above they class EVERY session field the code makes — the registry's SESSION_FIELDS and
 *  every «session.<name> =» (=, ||=, ??=) the tree writes; test-card-lines §7 derives that list and a field in neither is red by name */
const SESSION_NO_CARD = [
  ["_accountId", "the billing account or pool id of the spawn"],
  ["_acpLate", "a function, the late road for agy subagent records"],
  ["_agentPressAt", "a time in ms"],
  ["_agentdCfgFile", "a cfg file path"],
  ["_agentdSession", "a yes or no, the daemon pipe-session marker"],
  ["_agyCards", "agy subagent records keyed by raw toolCallId, before any mint"],
  ["_agySeen", "raw toolCallIds to a signature string and a fed count"],
  ["_apiKeySource", "the CLI init apiKeySource word"],
  ["_arFiring", "a yes or no"],
  ["_argsLeftOut", "a yes or no"],
  ["_artifactsTimer", "a timer handle"],
  ["_askRefused", "a model name the API refused"],
  ["_askReport", "a model name the CLI reported for the ask"],
  ["_askSeq", "a count"],
  ["_attachFailed", "error words of a failed restore attach"],
  ["_attachPending", "a function that attaches the restored session"],
  ["_attachProbeHeals", "a count"],
  ["_authAtSpawn", "one fixed word, the login a spawn found"],
  ["_autoAllowed", "a count"],
  ["_autoResume", "a yes or no preference"],
  ["_bareRemote", "a yes or no"],
  ["_beforePlan", "a permission mode word, a time in ms and two yes or no, or none"],
  ["_billingHow", "a billing road word"],
  ["_birthBind", "Task Group ids and an automation caller"],
  ["_ticked", "ids and names of what a person ticked for this conversation"],
  ["_ticksHere", "ids and names of what a person ticked for each conversation of this window"],
  ["_bookkeptAt", "a time in ms"],
  ["_bornHere", "a yes or no"],
  ["_boundWall", "two times, a reset time and a limit id"],
  ["_bridgeCatchUp", "catch-up state words and a note function"],
  ["_bridgeEmptyHeals", "a count"],
  ["_bridgeHeals", "times in ms"],
  ["_bridgeHeldInputs", "typed input lines and a pty handle"],
  ["_bridgePort", "a port number"],
  ["_browserCap", "a number"],
  ["_browserEnv", "browser env names and values"],
  ["_browserHelpers", "tool_use ids and keeper browser handles"],
  ["_browserKey", "a browser key, bk and hex"],
  ["_browserKeyOwed", "a browser key, bk and hex"],
  ["_browserPinOrigin", "a ladder rung word"],
  ["_browserPinOwed", "pin ladder facts owed to the keeper"],
  ["_browserProfileActive", "a browser profile id"],
  ["_browserProfileId", "a browser profile id"],
  ["_browserVariant", "a rung letter"],
  ["_browserWent", "browser keys, conversation ids, times in ms, a browser profile id and a number"],
  ["_bulkRead", "a yes or no mark"],
  ["_cacheFact", "a cache TTL, a word and token counts"],
  ["_captureReservedThreadId", "a codex thread id"],
  ["_carry", "staged deliveries by their route: an id, kinds, claims and functions"],
  ["_channelTouches", "channel touch rows with their own ct ids"],
  ["_childIdentity", "a process identity, pid start and boot"],
  ["_childPid", "a process id"],
  ["_cliConfirmed", "the confirmed record of a CLI's own init: the conversation id the CLI named, its number and start, a moment"],
  ["_cliModel", "a model name"],
  ["_cliSaidId", "the conversation own id the CLI reported"],
  ["_lockSaidId", "the conversation id its lock file named"],
  ["_cliTitle", "a title text"],
  ["_ownName", "what it is called by itself: a name and a yes or no"],
  ["_calledBefore", "the names it had until a moment ago, each with when"],
  ["_namesGiven", "the names of the person that its program was started with"],
  ["_nameAsk", "what a new chat is still to be asked for its name by: a count, a person's first words, the number of a request and its moment"],
  ["_cmdYes", "the commands that run now, their folders and whether a person said yes to each or for the whole conversation"],
  ["_codexCaptureEnded", "a flag: the codex picker's tries ended with no match (the refusal's true way out, B-7e2d)"],
  ["_codexLastLane", "a codex limit id"],
  ["_codexLastResetsAt", "a time in unix seconds"],
  ["_codexLimitsWaiters", "promise resolvers and timers"],
  ["_codexPicking", "a flag: the folder-and-time picker is trying (the refusal says not matched yet, B-7e2d)"],
  ["_codexResetTriedAt", "a time in ms"],
  ["_codexThreadBaseline", "a codex thread listing baseline"],
  ["_codexRests", "a flag: nobody has spoken in this codex terminal yet (row B-9a0f)"],
  ["_codexOpen", "conversation ids that this codex terminal's program has open (row B-9a0f)"],
  ["_codexWitness", "a flag: 'waiting' while the codex witness capture is armed (B-7e2d F8)"],
  ["_idThere", "one word: 'waiting', or why nobody asks a paired machine for its conversation any more (row B-8656)"],
  ["_compactedAt", "a time in ms"],
  ["_compactedBy", "a record uuid of the stream"],
  ["_compactionHeard", "a time and the id its program gave it"],
  ["_copyMark", "a time in ms"],
  ["_copyStood", "a yes or no"],
  ["_copyPaged", "a yes or no"],
  ["_copyLet", "a yes or no"],
  ["_cpuNice", "a CPU priority number and a reason word"],
  ["_csiAccepted", "a yes or no"],
  ["_ctxSig", "group ids to context signatures"],
  ["_cwdRecreated", "a yes or no"],
  ["_dialDeviceId", "a dial device id"],
  ["_dialReversePort", "a port number"],
  ["_draftEditAt", "a time in ms"],
  ["_droppedLines", "counts per kind"],
  ["_echoModel", "a model name"],
  ["_echoSeq", "a count"],
  ["_effort", "an effort word"],
  ["_effortOrigin", "an origin word"],
  ["_endSettle", "a yes or no"],
  ["_endState", "a state word"],
  ["_ending", "a promise"],
  ["_exitAsked", "who asked the exit and a time"],
  ["_fallbackStopFired", "a yes or no"],
  ["_fileCheckpoints", "a yes or no"],
  ["_fileCheckpointsFacts", "switch facts, a time, a reason word and a version"],
  ["_fileRoad", "three counts"],
  ["_fiveHourSeen", "reset times and member keys"],
  ["_forkAdopted", "a yes or no, the requested fork first id change taken (src/copied-from.js)"],
  ["_forkRequested", "a yes or no"],
  ["_forkSourceId", "the parent conversation own id"],
  ["_gateDeferred", "a reason word and a tick"],
  ["_goOnKey", "a one-use random word"],
  ["_floorWordless", "an epoch number and a time in ms: a page without the floor's word (src/server/history-floor.js)"],
  ["_goal", "objective text"],
  ["_goalElapsed", "seconds used"],
  ["_goalJsonlFetchAt", "a time in ms"],
  ["_goalStatus", "a status word"],
  ["_goalTokensUsed", "a count"],
  ["_groupCards", "group message text keyed by group id and time; ids derived on read"],
  ["_groupHandover", "a hand-over id, a time and a state word"],
  ["_groupSeenAt", "group ids to times"],
  ["_groupSnap", "group ids to backlog snapshots"],
  ["_headAt", "a count of characters (the restart seam's AT)"],
  ["_headCuts", "a count of the ring's trims"],
  ["_headEnded", "a yes or no"],
  ["_headFailed", "an error code"],
  ["_headFresh", "a yes or no"],
  ["_headHeldCut", "a yes or no"],
  ["_headHoleGap", "a count of characters"],
  ["_headHoles", "counts of characters (places in the ring)"],
  ["_headIdent", "a yes or one word"],
  ["_headPassed", "a yes or no"],
  ["_heldLate", "late facts with replay functions"],
  ["_heldLinkSaid", "a yes or no"],
  ["_heldPeerCards", "peer card inputs, held before the normalizer mints an id"],
  ["_heldPoolMember", "a pool member key"],
  ["_heldPoolOrigin", "an origin word"],
  ["_heldRestartAskedAt", "a time in ms"],
  ["_helperAskedAt", "request ids to times in ms"],
  ["_helperAskedAtKey", "JSON of request ids to times"],
  ["_nowKept", "how many helpers work, and request ids: what its wrapper's file said as the hub began"],
  ["_helperRearm", "tool_use ids to counts and raw record uuids"],
  ["_hintsSeen", "digests, conversation ids and counts"],
  ["_historyFloor", "the place, the file line and the file's opaque mark the list begins at, and the epoch's number (src/server/history-floor.js)"],
  ["_historyLoaded", "a yes or no"],
  ["_historyNotLoaded", "a refusal code"],
  ["_historyNotLoadedInfo", "storage words and a retry time"],
  ["_holderId", "a process identity, pid start and boot"],
  ["_inProgressTools", "tool_use ids"],
  ["_initialGroupId", "a Task Group id"],
  ["_initialGroupIds", "Task Group ids"],
  ["_holdLook", "a time in ms"],
  ["_holdSettled", "a yes or no, a hold's wrapper side was read once"],
  ["_holdTold", "the id of a team's hold its wrapper was told"],
  ["_inputAt", "the moment of the last write into the conversation's input"],
  ["_interruptTimer", "a timer handle"],
  ["_isStreaming", "a yes or no"],
  ["_interactive", "what is known of an interactive conversation without its screen: words of its program, tools, no card"],
  ["_interactiveKept", "the same, as the hub before kept it"],
  ["_jobsEventsSeenTs", "a time stamp"],
  ["_keptFiles", "image file names to bytes"],
  ["_keptLoad", "a promise"],
  ["_killAnswered", "the agent answer to a Terminate"],
  ["_killAsk", "the pending Terminate ask of the agent"],
  ["_killPresses", "page press ids and their answers"],
  ["_ladder", "re-attach ladder counts and a reason"],
  ["_lastContext", "a token count, a model name and a time"],
  ["_lastGoalStatusUuid", "a record uuid of the stream, or the goal check's own mark (look-N)"],
  ["_lastKinds", "the last three record kind words"],
  ["_lastPtyDataAt", "a time in ms"],
  ["_lastReadingFp", "a slot key and a window fingerprint"],
  ["_lastRequestAt", "a time in ms"],
  ["_lastRequestMember", "a pool member key"],
  ["_lastRequestOutAt", "a time in ms"],
  ["_lastSendLocal", "a yes or no"],
  ["_lastStopNudge", "a time in ms"],
  ["_lateBurst", "a count, a lateness, kind words and a time"],
  ["_leftBehind", "process rows pid start comm and a mark"],
  ["_leftBehindLines", "said line data, process names and flags"],
  ["_letGoAt", "a time in ms"],
  ["_nobody", "which conversation the terminal ran last and which one its program runs now, and the settings saved with the last one"],
  ["_fronts", "which conversation was in front in the terminal from when on: ids, and the starts of processes"],
  ["_home", "which conversation the terminal goes back to, and what its window had of that one: ids, group ids, a given name, settings"],
  ["_startGave", "the stated name of the start"],
  ["_nextWaits", "a yes or no"],
  ["_unsaid", "a yes or no, or one of two words of this hub's"],
  ["_startAs", "how the terminal was started"],
  ["_outOwed", "conversation ids, a cause word and the settings saved with the one before each"],
  ["_outDone", "conversation ids"],
  ["_begunId", "the conversation own id"],
  ["_begunNot", "the conversation own id, words and Task Group ids"],
  ["_letGoOlder", "a yes or no"],
  ["_openedThere", "a time in ms"],
  ["_copyOwn", "a yes or no"],
  ["_frontThere", "a yes or no"],
  ["_letGoThreads", "conversation ids of programs that ended"],
  ["_listCuts", "a count"],
  ["_loadedAt", "a time in ms"],
  ["_lockedContext", "a context word"],
  ["_lockedModel", "a model name"],
  ["_machineInputAt", "a time in ms"],
  ["_markProofStart", "a reset mark proof record for the billing row"],
  ["_markUnheard", "one fixed word, or a no"],
  ["_marksRestored", "a yes or no"],
  ["_metaUnread", "a socket name and path"],
  ["_mgrIntroSeen", "a yes or no, or a build version"],
  ["_modeAccepted", "a permission mode word and a time"],
  ["_modeOwed", "permission mode words on their way, and who said each: a kind, a sign-in's or a conversation's id and name"],
  ["_modeSaid", "the permission words its program stated"],
  ["_modelLeft", "a model name and whose it is"],
  ["_modelLocked", "a yes or no"],
  ["_modelOrigin", "an origin word"],
  ["_modelSeq", "a count"],
  ["_moveHold", "a press's hold: the target account's id, a moment, a flag that a Stop met the press"],
  ["_msgReachability", "a reach word"],
  ["_nameExplicit", "a yes or no"],
  ["_normEpoch", "an epoch number, a time in ms"],
  ["_noticeThere", "a yes or no and a reason word"],
  ["_oatFileGen", "a slot key and a token mint time"],
  ["_oatGen", "a token mint time"],
  ["_oatRoad", "a road word"],
  ["_olderPageEpoch", "an epoch number: the history epoch at which an older page touched the conversation (src/server/old-page.js mark)"],
  ["_opencodePtyId", "an OpenCode serve pty id"],
  ["_openedMode", "the permission mode words of the opening"],
  ["_outputStyle", "a style name"],
  ["_ownWrapper", "the conversation's wrapper birth {pid, start, boot}, read once from its own sidecar (B-7e2d F8)"],
  ["_peekStamp", "a function"],
  ["_pendingEditor", "an editor open in flight"],
  ["_pendingModeReqs", "control request ids (or a press's own note, where the harness names none) to a mode word, a time and the pressing window's short name"],
  ["_pendingTaskCreates", "tool_use ids to TaskCreate inputs"],
  ["_permissionMode", "a permission mode word"],
  ["_pickedModel", "a model name"],
  ["_pickedModelAt", "a time in ms"],
  ["_picks", "the stated model, effort, permission, account and name still owed, or a yes"],
  ["_picksSent", "model picks sent and not yet echoed"],
  ["_planAllowed", "a time, or a no"],
  ["_planWho", "who said yes to the plan: a kind, a sign-in's or a conversation's id and name"],
  ["_poolFallback", "a pool id, member keys, model names and a time"],
  ["_poolFallbackDwell", "a time in ms"],
  ["_poolMark", "a pool id"],
  ["_poolPick", "a pool id, a basis, a percent and times"],
  ["_poolPin", "a member id, a pool id and a time"],
  ["_prLinks", "published change urls and names"],
  ["_preambleSeen", "a hash of the preamble text"],
  ["_pressedBy", "the sign-in handle of the person whose press opened it, or none"],
  ["_prevGoal", "objective text"],
  ["_promptStopReason", "a stop reason word"],
  ["_prompted", "times, and lengths and digests of prompts"],
  ["_ptyOpenedAt", "a time in ms"],
  ["_purpose", "a word, sign-in or install:<program>"],
  ["_putbackBelt", "versions and draft prefixes"],
  ["_putbackSeen", "queue drop ids"],
  ["_quietParse", "message ids or record uuids of the stream"],
  ["_readingShadowEndedAt", "a time in ms"],
  ["_readsOffWall", "a time, a scope and a code"],
  ["_reattachAttempts", "a count"],
  ["_rebuildProgress", "two counts"],
  ["_rebuildPromise", "a promise"],
  ["_rebuildQueue", "raw records and card inputs held while a rebuild runs"],
  ["_recordClock", "times in ms"],
  ["_remotePort", "a port number"],
  ["_remoteState", "a link state word"],
  ["_reportSeq", "a count"],
  ["_resetCreditKey", "a credit identity key"],
  ["_resetCreditOrigin", "an origin word"],
  ["_resetCreditStale", "a yes or no"],
  ["_resetCreditUnwrittenFor", "an identity and reset time key"],
  ["_resetCreditsSeen", "a count, a time and an identity key"],
  ["_residentStart", "a file inode, device and byte offsets, a count of records, names of messages, a folder of the hub's"],
  ["_restoreAgentTasks", "tool_use ids and agent ids"],
  ["_restoreBuf", "a file name, lengths and offsets, and for the moment until its attach what the wrapper said while no hub listened"],
  ["_resumeLoad", "a loading state word, a byte count, a time and two yes or no"],
  ["_resumeSpawn", "a yes or no"],
  ["_resumeSwept", "process ids"],
  ["_resumeWarning", "a note text"],
  ["_resumedBy", "a delivery key, names and ids of jobs and message groups, a rule and a time"],
  ["_retireCompaction", "a bound function"],
  ["_ringAt", "a time in ms"],
  ["_ringChars", "a character count"],
  ["_ringHeadKept", "a yes or no"],
  ["_savedAtStart", "one or two conversation ids, up to three mode words, an effort word, one to three account ids, a yes or no, four times and the settings saved with the conversation before it"],
  ["_sawFirstId", "a yes or no"],
  ["_secondStepSaid", "a yes or no"],
  ["_seenMarksKey", "JSON of the seen marks"],
  ["_servedFactModel", "a model name"],
  ["_servedModel", "a model name"],
  ["_servedModelAt", "a time in ms"],
  ["_servedQuiet", "a yes or no"],
  ["_servedRecIds", "message ids or record uuids of the stream"],
  ["_servedSeq", "a count"],
  ["_servedViaFallback", "two model names and a time"],
  ["_settingsFileGoverns", "setting kind words"],
  ["_settleTurnLane", "a bound function"],
  ["_shown", "a set of viewers and two times in ms"],
  ["_sigStale", "group ids to counts"],
  ["_sizeOwnerWs", "a socket connection"],
  ["_spawnContext", "a context word"],
  ["_spawnModel", "a model name"],
  ["_stampOnRecord", "the request stamp on the record: two times, a pool member id and a cache fact"],
  ["_startAskedAt", "a time in ms"],
  ["_startSubagentWatcher", "a bound function"],
  ["_startedByKey", "a yes or no"],
  ["_stdinAckReceived", "a yes or no"],
  ["_stopAskedAt", "a time in ms"],
  ["_stopContinuedAt", "a time in ms"],
  ["_stoppedBy", "a stop kind, times, a member id and words"],
  ["_streamingKind", "a kind word"],
  ["_streamingLabel", "an activity label"],
  ["_takenSends", "the page's own send ids the typed door took (an instant, a dash, a random part), each to its take on a steady clock, a floor, and which of them the hub still holds"],
  ["_taskList", "task numbers to task text and status"],
  ["_taskRecords", "tool_use ids to raw task records"],
  ["_taskRecordsTimer", "a timer handle"],
  ["_teamTold", "a digest of its place in a team"],
  ["_todoSig", "a digest of the task list"],
  ["_todos", "todo counts and current text"],
  ["_toolPick", "tool allow and deny names"],
  ["_toolsIntroSeen", "a yes or no, or a build version"],
  ["_transcriptModel", "a model name"],
  ["_turnAsks", "account keys to model families"],
  ["_turnBannerLane", "a lane kind, a model name and a time"],
  ["_turnByBackground", "task ids to opener keys"],
  ["_turnLaneDefer", "rejection keys, times and windows"],
  ["_turnLastError", "an error word and text"],
  ["_turnJumpStop", "a yes or no"],
  ["_turnLedgerHeld", "a time and a reason"],
  ["_turnLive", "a yes or no"],
  ["_turnOpenLate", "a yes or no"],
  ["_turnOpenSaidAt", "a time"],
  ["_turnOpenedAt", "a time in ms"],
  ["_turnOpenerFaults", "a count"],
  ["_turnPersonStop", "a yes or no"],
  ["_turnReadingSlot", "a slot key, a flag and a time"],
  ["_turnStartedAt", "a time in ms"],
  ["_turnState", "a state word"],
  ["_turnStateSeen", "a yes or no"],
  ["_turnTold", "a yes or no"],
  ["_turnUnread", "a yes or no"],
  ["_turnWallRefile", "member keys and a time"],
  ["_turnWallRefuted", "a member key, a reason and a time"],
  ["_turnWallSigs", "wall signals, times, buckets and slot keys"],
  ["_turnWorkAfterSig", "a count"],
  ["_typedModel", "a model word, a count of turns, and by whose page it was typed"],
  ["_undeliveredActs", "a yes or no"],
  ["_unseenAt", "a time in ms"],
  ["_usageHeard", "usage percents, reset times, account row ids and times"],
  ["_userInputAt", "a time in ms"],
  ["_personTypedAt", "a time in ms"],
  ["_valuesNotKnown", "a yes or no, or one fixed word"],
  ["_vaultWait", "a time in ms"],
  ["_vcs", "a vcs kind, branch, path and time"],
  ["_waitedBack", "a queue drop id and three numbers"],
  ["_waitedBefore", "a queue drop id and three numbers"],
  ["_wallProbeTimer", "a timer handle"],
  ["_webuiId", "the webui session id alone, no record key"],
  ["_wentOn", "the conversation id its program went on in, and a yes or no"],
  ["_wfRuns", "workflow run ids, dirs and times"],
  ["_wfToolIds", "tool_use ids"],
  ["_wholeReads", "a count of whole reads waiting for their fold"],
  ["_worktree", "a yes or no"],
  ["_worktreePath", "a directory path"],
  ["_wrapperFrameFile", "a yes or no"],
  ["agentKind", "an agent kind word"],
  ["agentNickname", "a nickname text"],
  ["agentRole", "a role text"],
  ["agentdSession", "a yes or no, the daemon pipe-session marker"],
  ["backendSessionId", "the conversation own id"],
  ["claudeSessionId", "the conversation own id"],
  ["copiedFrom", "earlier conversation own ids, the ones a copy replaced (src/copied-from.js)"],
  ["cwd", "a directory path"],
  ["defaultMode", "a chat or terminal word, a client settings key, never on a session"],
  ["forkedFrom", "earlier conversation own ids"],
  ["form", "which form of its mode it runs in, a word"],
  ["host", "a paired machine id"],
  ["hostName", "a machine display name"],
  ["interactive", "the hub half of an interactive conversation: its pages and its wrapper lines, a handle"],
  ["keeperSid", "a keeper session id"],
  ["name", "a display title"],
  ["parentThreadId", "a parent thread id"],
  ["pty", "a child process handle"],
  ["sockName", "a socket file name"],
  ["socketPath", "a socket file path"],
  ["sourceKind", "a thread source word"],
  ["subagentBuffers", "raw subagent records keyed by tool_use id"],
  ["subagentEmittedUuids", "record uuids of the stream per tool_use id"],
  ["subagentWatchers", "file watcher handles per tool_use id"],
];
/** 主开发 r11220 (iii): MAY THIS CONVERSATION's TYPED MESSAGES BE RE-KEYED NOW — yes, but while an OLDER PAGE holds it (a page without the
 *  history-at word reads no `lines` op: src/server/old-page.js — attached now, or attached once in this epoch: r11414's mark). Read before the
 *  walk and AGAIN after it (S5): an older page that attached while the walk ran stops it too. A module that cannot be read: the wait */
function rekeyMay(session) {
  try { return !require('./old-page.js').holds(session); } catch { return false; }
}

/** A PRESS BY EITHER NAME (主开发 r17789 (7)). A page names a message by the id it held when the press was sent, or when its confirm was opened;
 *  the turn that ended meanwhile may have re-keyed that card. The hub keeps the names a conversation's cards had (the newest NAMES_KEPT, for
 *  as long as its session lives: a rebuilt list has the new ids too) and nowNamed says the id a card has NOW. A card that wears the asked id
 *  itself comes first; an id never moved, or not known, comes back as it was asked, and the door refuses it by its own name */
const NAMES_KEPT = 256;
const oldNames = new WeakMap();   // the hub's session → Map(the id a card had → the id it has), the oldest first
function keepNames(session, rekeys) {
  let m = oldNames.get(session);
  if (!m) oldNames.set(session, (m = new Map()));
  for (const { from, to } of rekeys) { m.delete(from); m.set(from, to); }
  while (m.size > NAMES_KEPT) m.delete(m.keys().next().value);
}
function nowNamed(session, id) {
  const ix = session && session._normalizer && session._normalizer.messageIndex;
  if (typeof id !== 'string' || (ix && typeof ix.has === 'function' && ix.has(id))) return id;
  const m = session ? oldNames.get(session) : null;
  return (m && m.get(id)) || id;
}

/** A PAGE READ BY FILE LINE IS AS THE HUB HOLDS IT (主开发 r11220 / r11222, whole since r15902; PURE). A page read by line — the jump, the newer
 *  page, the older page above a file that moved — reaches INTO the list the hub holds, and the file knows less of those cards than the list: a typed
 *  message may still go by its hash key (its re-key waits, it is owed, or no turn's end has reached it), an ask in a call's card (open,
 *  allowed, denied, a helper's) stands in no transcript, a rewind strikes before its row is written. So where the list holds the card a
 *  record of the page draws, THE HELD CARD ITSELF goes out, never a list of fields laid over the file's copy (the next live field would be
 *  the forgotten one), under the held id: the page drops what it holds BY ID. Two cares: it is a COPY made here, at the reply (the caller awaits
 *  nothing between this call and its answer), never the hub's own object; and THE LINE BESIDE IT IS THE FILE's, the one the converter read
 *  for this page — a card the converter gives none goes out with none, never with the list's. ONE WORD THE FILE MAY KNOW FIRST: that
 *  the message was taken back (a rewind made outside this hub is a row of the file, and nothing told the list) — a mark the page's card wears stays.
 *  WHICH CARD: only a page minted under this conversation's own prefix (the route's guard judges whose session the ask names; this is the
 *  second belt: a foreign conversation's cards come as «gap:»). By the record's key, `m:` / `u:` / `t:` — never a hub-only `s<n>`, whose number
 *  may be another card's; an `m:` card only when its block is the same one (one text begins the other: a list that starts inside a message may
 *  number its blocks otherwise). A typed message's record (`u:`) is every held card that wears it — two sends the CLI folded into one record,
 *  the earlier members of a batch — in the list's order, each once a page. Its uuid rides with it, so a page that took the re-key first still
 *  knows the two names are one card (src/lib/history-causes.js cardNames). `mm`: the live conversation's normalizer; `cards`: the page's.
 *  AND IT SAYS SO: `inList: true` rides on every card that went out as a held one, and on no other. A press that only the list can answer
 *  («Rewind to here») is offered on a card drawn by line where that word stands, and nowhere else (主开发 r16782: no door offers what the
 *  press refuses)
 *  TWO PLACES OF THE FILE ARE TWO CARDS (主开发 r16180): `from` = the line the list begins at (its stamp's; null: not known, by the name as before). A card read
 *  from a line above it is none of the list's, whatever name it wears: it stays what the file says, and where the list holds that name it goes
 *  out under one of its own (placeOf). BUT FOR ONE THE LIST HAS FROM THE OUTPUT RING ALONE (`ring`, the stamp's word: src/session-store.js _seamCut; a page of a jump is asked without it, for
 *  no list stands beside it): no line of the list's own part is that record, so the one above is no second place of it but the held card itself, and stands once (ofRing)
 *  A CARD THAT LEFT THE LIST (a floor), or stands above the begin of a list that has the rows of what is above it (src/server/short-load.js), is the file's, but for three things its row says (`ofRows`): the name the list had it under, the mark of a rewind made since, and that
 *  the hub knows it: `inRows: true`, by which «Rewind to here» stands on it as on one the list holds, with the row's place (`rowAt`), by which a rewind made later strikes it whatever file it was read from. A person's
 *  message whose row is on its way says the first and no place yet: a press on it waits for the row (src/server/short-load.js `awaited`) */
function asHeld(mm, cards, { from = null, ring = null } = {}) {
  if (!mm || !Array.isArray(mm.messages) || !mm.messageIndex || !Array.isArray(cards) || !cards.length) return cards;
  const own = `${mm.sessionId}:`, sent = new Set(), out = [];
  const wornBy = wornIn(mm);
  const put = (h, c) => {
    if (sent.has(h.id)) return;
    sent.add(h.id);
    const { srcLine, ...rest } = c.rewound && !h.rewound ? { ...h, rewound: c.rewound } : h;
    out.push(Number.isFinite(c.srcLine) ? { ...rest, srcLine: c.srcLine, inList: true } : { ...rest, inList: true });
  };
  for (const c of cards) {
    if (c && Number.isFinite(from) && Number.isFinite(c.srcLine) && c.srcLine < from) { const h = ring ? ofRing(mm, ring, c, sent) : null; if (h) put(h, c); else out.push(placeOf(mm, c, c.srcLine, wornBy)); continue; }
    const id = c && typeof c.id === 'string' ? c.id : '', rk = id.startsWith(own) ? id.slice(own.length) : '';
    const same = /^[mut]:/.test(rk) ? mm.messageIndex.get(id) : null;
    const held = (rk.startsWith('u:') ? wornBy(rk.slice(2)) : []).concat(same && (!rk.startsWith('m:') || sameBlock(same, c)) ? [same] : []);   // a batch: the members under their hash keys, then the last one, which its record names
    if (!held.length) { out.push(c); continue; }
    for (const h of held) put(h, c);
  }
  const page = mm._leftRows ? ofRows(mm, out) : out;
  const SHORT = require('./short-load.js');
  return SHORT.hoped(mm) ? page.map((c) => (rowDue(c, from) ? SHORT.due(mm, c) : c)) : page;
}
/** a person's message above the list, by its record; one that wears its line in its name has none of its own (placeOf) */
const rowDue = (c, from) => !!c && !c.inList && !c.inRows && c.role === 'user' && anchorable(c.uuid) && c.srcLine < from && !/@L\d+/.test(c.id);
/** …the page's cards that stand in the rows, each a copy. Never a name twice on a page: where another card of it wears the row's, this one keeps the file's, and no press finds it by that */
function ofRows(mm, cards) {
  const out = cards.map((c) => (c && !c.inList ? { ...c } : c)), names = new Set(out.map((c) => c && c.id)), rows = mm._leftRows, held = rows.over(mm.messages);
  for (const [c, i] of held.page(out.filter((c) => c && !c.inList)).at) {
    const id = rows.idOf(i);
    if (id !== c.id && names.has(id)) continue;
    names.add(id); c.id = id; c.inRows = true; c.rowAt = rows.place(i);
    if (held.at(i).compacted) c.compacted = true;   // row B-16b9: the row alone says it, for the page was drawn from a part of the file above that compaction
  }
  return out;
}
/** a record's uuid → the held cards that wear it under a hash key, in the list's order (read once, at the first ask) */
function wornIn(mm) {
  let worn = null;
  return (u) => {
    if (!worn) {
      worn = new Map();
      for (const m of mm.messages) if (m && keyPartOf(m.id).startsWith('h:')) for (const x of new Set([m.uuid, m.batchOf])) if (anchorable(x)) worn.set(x, [...(worn.get(x) || []), m]);
    }
    return worn.get(u) || [];
  };
}
/** the list's card that a page's card `c`, of a line above the list, is: `ring` has its record's name, and the two say the same (a call: it stands as far in both, its answer with it), none of them taken back where the
 *  other is not. By the words, not by the block's number: a ring cut inside a message counts from there, and a page that begins inside one says its line (src/history-seam.js exitId); each of the list's is one card of
 *  the page (`sent`). null: none does, and both stand */
function ofRing(mm, ring, c, sent) {
  const as = (m) => (Array.isArray(m.content) && m.content[0] && m.content[0].type) || null;
  const own = `${mm.sessionId}:`, id = c.role === 'tool' ? String(c.id) : String(c.id).replace(/(?:@L\d+)?(?:\.\d+)?$/, '');
  if (!id.startsWith(own) || !ring.has(id.slice(own.length))) return null;
  for (let n = 0, h; (h = mm.messageIndex.get(n ? `${id}.${n}` : id)); n++) if (!sent.has(h.id) && h.role === c.role && !c.rewound === !h.rewound && (c.role === 'tool' ? h.status === c.status && as(h) === as(c) : isDeepStrictEqual(h.content, c.content))) return h;
  return null;
}
/** a card, or a search's hit, of the file's line `line` above the list: itself, or a copy whose name says that line where the list holds the name */
function placeOf(mm, x, line, wornBy) {
  const id = typeof x.id === 'string' ? x.id : '', own = `${mm.sessionId}:`;
  return id.startsWith(own) && (mm.messageIndex.has(id) || (id.startsWith(`${own}u:`) && wornBy(id.slice(own.length + 2)).length)) ? { ...x, id: placeId(id, line) } : x;
}
/** the hits of a search's page (changed in place), named as the pages name the cards they stand for: `from` as in asHeld */
function hitsApart(mm, page, { from = null } = {}) {
  if (!mm || !mm.messageIndex || !Array.isArray(mm.messages) || !Number.isFinite(from) || !Array.isArray(page.hits)) return page;
  const wornBy = wornIn(mm);
  page.hits = page.hits.map((h) => (h && !h.hubOnly && Number.isFinite(h.line) && h.line < from ? placeOf(mm, h, h.line, wornBy) : h));
  return page;
}
/** one block of one message, read twice: the same kind, and one text the beginning of the other (a live card may still be growing) */
function sameBlock(a, b) {
  const x = a && a.content && a.content[0], y = b && b.content && b.content[0];
  if (!x || !y || x.type !== y.type) return false;
  const s = String(x.text || ''), t = String(y.text || '');
  return s.startsWith(t) || t.startsWith(s);
}

/** A PAGE OF THE OLD SLAB WEARS WHAT THE FILE TOOK BACK (主开发 r15902, the second cure). The range's cards are drawn by a pass over the whole
 *  file; the slab converts its own lines alone, so a rewind whose row lies below it, or whose message lies above it, struck nothing on it,
 *  and a row that ends it was read without the heal behind it. Here the marks are laid anew from THE FILE's OWN RECORD OF ITS CUTS (the folds
 *  worker's column `cutsIn`, off the loop; no op of its own), by the one rule of a cut (src/rewind-cut.js cutOf) over the page's cards, with a
 *  stand-in at their head for what lies above the page: the message the row names, and one turn where no earlier cut took all of what is there.
 *  · in the file's order, for a row's twin is known by the cut before it; a helper's rows cut nothing here. ONLY THE ROWS THAT CAN TOUCH THE
 *    PAGE are asked of the reader: those from its first line on, and of those above it the ones that lie behind such a row's own message;
 *  · A HEALED ROW cuts nothing: the next record of the conversation is a plain explicit row whose message lies inside the cut;
 *  · a last message KEPT whose record draws no card of its uuid (a tool's result, a call) cuts nothing, as the pass has it;
 *  · A ROW ON THIS PAGE: a healed row and a twin lose the notice the slab drew; one whose message lies above says how many it struck here.
 *  Bounded: past `waitMs`, a look or a strike that failed, more rows than STRIKE_MAX allows the page's cards (the strike walks them on the hub's
 *  loop), a row or a message the reader could not judge, or a look for a turn that ended at its bound → `said: 'unread'`, which the page shows a
 *  person in words (src/lib/history-causes.js notCheckedWords): cards on it may have been taken back and wear no mark. A look that was late goes
 *  on in the worker, so the next page finds it read; a message on a line too long for the reader is said so each time. ONE LOOK IN FLIGHT A FILE
 *  (`oneLook`): a page asked meanwhile waits for it within its own bound, and past it asks for nothing. → { cards, said, took: strikeBy's } —
 *  copies, `cards` untouched. NAMED: a paired machine's page (the caller asks for none), a harness whose cards carry no record uuid; a heal is
 *  known by its message's line, not by its card. A REWIND MADE IN THE TERMINAL (row B-1c52) has no row: the reader hands one all the same (`behind`, src/transcript-folds.js backsOf), at the line of the
 *  first record written after it, whose own cards stand and are laid behind its notice. A row that names only the last message KEPT (the CLI names both, unless a vendor switch is off)
 *  or, for a rewind to the very start, nobody, is a twin or a cut by whether a TURN begins above the page that no earlier cut took: the lines there are
 *  drawn and asked by the same rule. Taken above the page and no turn (a hook's card before the first message) is not counted in a notice's words */
const CUTS_WAIT_MS = 2000, HEAL_NEAR = 64, STRIKE_MAX = 1000000, TURN_LINES = 1024;   // HEAL_NEAR: a heal follows its row at once; the lines between them are read back. STRIKE_MAX: rows times cards of one page. TURN_LINES: how far a turn above the page is looked for (none in them and none on the page: the row is read as a twin; the page says it was not checked)
const LOOKS = new Map();   // a file → its look in flight (never rejects; gone when it ends)
async function oneLook(fp, over, go) {
  while (LOOKS.has(fp)) { await LOOKS.get(fp); if (over()) return null; }
  const run = go();
  LOOKS.set(fp, run.then(() => { }, () => { }).then(() => { LOOKS.delete(fp); }));
  return run;
}
/** A LOOK THAT FAILS IS SAID IN EVERY ANSWER (a page, a search), and in the journal once a minute a cause (主开发 r16333): a person who scrolls asks page
 *  after page. The next line counts the answers since the last one */
const TOLD = new Map();   // what is said and its cause → { at, more }
const steadyNow = () => globalThis.performance.now();   // a clock no one sets back
function onceAMinute(words, why) {
  const key = `${words} (${why})`, was = TOLD.get(key), now = steadyNow();
  if (was && now - was.at < 60000) { was.more++; return; }
  TOLD.set(key, { at: now, more: 0 });
  console.warn(`[transcript] ${key} — said in the answer${was && was.more ? `; so were ${was.more} after the last such line` : ''}`);
}
async function takenBack({ fp, backend = 'claude', from = 0, to = 0, cards = [], once = null, came = null } = {}, { waitMs = CUTS_WAIT_MS } = {}) {
  if (!fp || !cards.length || !cardUuidOf(backend)) return { cards, said: null };
  let timer = null, over = false, why = 'late';
  const late = new Promise((res) => { timer = setTimeout(() => { over = true; res(null); }, waitMs); });
  try {
    const facts = await Promise.race([oneLook(fp, () => over, () => cutFactsOf(fp, backend, from, to, cards, once)), late]);
    if (facts && facts.rows.length * cards.length > STRIKE_MAX) why = 'too-many-rows';
    else if (facts) return { ...(facts.rows.length || facts.passed || cards.some(offChain) ? strikeBy(facts, from, to, cards, once, came) : { cards }), said: facts.doubt ? 'unread' : null };
  } catch (e) { why = (e && e.code) || 'failed'; } finally { clearTimeout(timer); }
  onceAMinute('an older page was not checked for messages taken back later', why);
  // …and a line the page read off its own rows (offChain) is no surer than what was not read: it goes, and with it the marks of the page's rewinds. A mark too few the page's words say, one too many no word does
  return { cards: cards.some(offChain) ? cards.filter((m) => m && !offChain(m)).map(({ rewound, ...m }) => (rewound && rewound !== 'rollback' ? { ...m, rewound } : m)) : cards, said: 'unread' };
}
/** what the file says of its cuts → { rows: the ones that can touch the page, in the file's order, a rewind's with `heal` (none: nothing from line
 *  `from` on takes anything back), `turn` and `card` and `notice` (below), lines: uuid → its record's lines, bare: the last messages kept above `from` whose
 *  record draws no card, doubt, passed: does a rewind's row on the page take nothing for its line is a second place (`once`): the page's own conversion went by it, so the marks are laid anew } */
async function cutFactsOf(fp, backend, from, to, cards, once) {
  const CX = require('../adapters/codex.js'), ans = await CX.transcriptFoldsAsync(fp, backend, { kind: 'cutsIn', from: 0 }, null);
  const all = ans.rows.filter((r) => !r.side), lines = new Map(), bare = new Set(), asked = new Map(), names = new Map();   // names: uuid → its ask, in flight or answered
  let doubt = !!(ans.unjudged && ans.unjudged.lines.some((l) => l >= from)), low = from;
  const passed = once ? all.filter((r) => r.rewound && r.line >= from && r.line < to && !once.first(r.line)).map((r) => r.line) : [];   // the page's rows that take nothing, though its own conversion went by them
  /** the heal's message, when the conversation's next record is the heal's own plain row (a helper's records between them are none of its) */
  const healOf = async (i) => {
    const r = all[i], n = all[i + 1];
    if (r.behind) return null;
    if (!n || n.kind !== 'last-prompt' || !n.explicit || n.rewound || n.line - r.line > HEAL_NEAR) return null;
    const between = n.line === r.line + 1 ? [] : await CX.readJsonlLineRangeAsync(fp, r.line + 1, n.line);
    return between.every((x) => x && (x.parent_tool_use_id || x.isSidechain)) ? n.leafUuid : null;
  };
  const linesOf = async (u) => {   // each name once; a name already asked is waited for, never read as a message with no line
    if (!u) return;
    if (!names.has(u)) {
      if (names.size >= KEYS_MAX) throw Object.assign(new Error('more rewinds than one look asks'), { code: 'too-many-rewinds' });
      names.set(u, CX.transcriptFoldsAsync(fp, backend, { kind: 'idLines', uuid: u }, null).then((a) => { if (a.unavailable || a.long || a.unjudged) doubt = true; lines.set(u, a.lines || []); }));
    }
    await names.get(u);
  };
  for (let more = true; more;) {   // a row above the page is asked only when it lies behind the first message of a row asked before it; one whose line is a second place (`once`: it was written again with its stretch) is none: the list passes it over
    const next = all.map((r, i) => i).filter((i) => !asked.has(i) && all[i].rewound && (!once || once.first(all[i].line)) && (all[i].line >= from || all[i].line > low));
    more = next.length > 0;
    await Promise.all(next.map(async (i) => {
      const r = all[i], name = r.cutUuid || r.leafUuid, heal = await healOf(i);
      asked.set(i, heal);
      await Promise.all([linesOf(name), linesOf(heal)]);
      low = Math.min(low, name ? (lines.get(name)[0] ?? low) : r.hasLeaf ? 0 : low);
    }));
  }
  const rows = all.flatMap((r, i) => (asked.has(i) ? [{ ...r, heal: asked.get(i) }] : r.kind === 'tombstone' && r.line >= from ? [r] : []));
  await Promise.all([...new Set(rows.filter((r) => r.rewound && !r.cutUuid && r.leafUuid).map((r) => r.leafUuid))].map(async (u) => {
    const above = lines.get(u).filter((l) => l < from);
    if (!above.length) return;
    const mm = require('../normalizers.js').createMessageManager(backend, 'cut');
    mm.convertHistory(await CX.readJsonlLineRangeAsync(fp, above[0], above[0] + 1));
    if (!mm.messages.some((m) => m.uuid === u)) bare.add(u);
  }));
  // THE PROGRAM NAMES ITS UNCUT TIP where a cut was not made: the newest record before the row, or the newest of a turn, though that is a second place (src/message-manager.js _namesThePendingCut)
  if (once) await Promise.all(rows.filter((r) => r.heal).map(async (r) => {
    const newest = await CX.transcriptFoldsAsync(fp, backend, { kind: 'newestBefore', line: r.line, lines: TURN_LINES, named: (lines.get(r.heal) || [])[0] }, null);
    if (!newest.met) doubt = true;
    r.tip = newest.record === r.heal || newest.turn === r.heal; r.summary = newest.summary && r.heal !== r.cutUuid;
  }));
  // …and A COMPACTION's SUMMARY is taken by no cut but one that names it (cutOf): is it what this row takes back (`sole`)? Asked only where a row before this one has it inside its cut by its line
  if (once) await Promise.all(rows.filter((r) => r.cutUuid && rows.some((x) => x.rewound && x.line < r.line && x.line > lines.get(r.cutUuid)[0])).map(async (r) => {
    if ((await CX.transcriptFoldsAsync(fp, backend, { kind: 'newestBefore', line: 0, lines: 0, named: lines.get(r.cutUuid)[0] }, null)).summary) r.sole = r.cutUuid;
  }));
  // A ROW THAT NAMES NO MESSAGE TAKEN BACK: does a turn it takes stand above the page (`turn`), or any card it takes (`card`: its marks begin there)? The
  // lines of its cut that no row before it took are drawn from the first on, no further than the first turn: a rewind takes back a message, so one stands
  // right there. Judged by cutOf itself; a mark the few lines drew alone says nothing. ONLY A ROW ON THE PAGE (`on`) NEEDS ITS TURN, for its
  // notice. One above or below it is asked for its first card alone, and only where a row from the page on names the message it kept (`asks`): a row that
  // took no card leaves none behind for that one to find. NOTHING FOUND IN AS MANY LINES AS ARE READ (`out`) is not known, and said where the page leans
  // on it: the turn of its own row, or the card of a row that names what it kept, also where a row before it ran out (`dim`)
  const spans = [], span = (l, by) => spans.find((s) => l >= s.start && l < s.end && (!by || s.cut === by)), asks = rows.some((r) => r.rewound && !r.cutUuid && r.leafUuid && r.line >= from);
  for (const r of rows.filter((x) => x.rewound)) {
    const { name, start, healed, misread } = cutStart(r, lines, span, once); r.healed = healed;
    if (start === undefined || healed || bare.has(name)) continue;
    const on = r.line >= from && r.line < to; let out = false, dim = false; r.misread = on && (misread || passed.some((l) => l < r.line));
    for (let a = start, left = TURN_LINES, b; !r.cutUuid && (on || asks) && a < Math.min(from, r.line) && !(on ? r.turn : r.card); a = b) {
      if (span(a)) { if (span(a).card) r.card = true; dim = dim || span(a).dim; b = span(a).end; continue; }
      if (left <= 0) { out = true; break; }
      b = Math.min(from, r.line, a + 64, ...spans.map((s) => s.start).filter((l) => l > a)); left -= b - a;
      const mm = require('../normalizers.js').createMessageManager(backend, 'cut');
      mm.convertHistory((await CX.readJsonlLineRangeAsync(fp, a, b)).filter((x) => !once || once.first(x.__line)).filter((x) => !x.isSidechain && !x.parent_tool_use_id));   // a helper's records are none of the conversation's; a turn at its second place is none this row takes
      const c = cutOf([...(name ? [{ role: 'user', uuid: name }] : []), ...mm.messages.filter((m) => !once || !name || m.uuid !== name).map(({ rewound, ...m }) => m)], { leafUuid: name || null });   // `once`: the kept message written again among them is no anchor
      if (c.ids.length) { r.card = true; r.turn = !c.already; }
    }
    if ((on && out) || (r.line >= from && name && !r.card && (out || dim))) doubt = true;
    spans.push({ start, end: r.line, cut: r.cutUuid, card: !!(r.cutUuid || r.card), dim: !r.card && (out || dim) });   // `card`: it took one above the page
  }
  // A REWIND TO THE CONVERSATION's VERY START names no message: on a page with no person's message above its row the slab took the row for a twin, and
  // struck what stood there without a word. Its notice's card, for strikeBy to lay in its own words where the row is no twin. So too a row the slab MISREAD (cutStart)
  const drawn = new Set(cards.filter((c) => c.noticeKind === 'rewound').map((c) => c.srcLine)), mute = rows.filter((r) => r.rewound && ((from > 0 && r.hasLeaf && !r.leafUuid && !r.cutUuid) || r.misread || r.behind) && r.line >= from && r.line < to && !drawn.has(r.line));
  if (mute.length > KEYS_MAX) throw Object.assign(new Error('more rewinds than one look asks'), { code: 'too-many-rewinds' });
  await Promise.all(mute.map(async (r) => {
    const mm = require('../normalizers.js').createMessageManager(backend, 'cut');
    const said = r.behind ? [Object.defineProperty(rowOfChain({ target: r.cutUuid, kept: r.leafUuid, row: r.behind }), '__line', { value: r.line, enumerable: false })] : await CX.readJsonlLineRangeAsync(fp, r.line, r.line + 1);
    mm.convertHistory([{ type: 'user', ...(r.behind ? { uuid: r.cutUuid } : {}), message: { role: 'user', content: 'what stood above' } }, ...said]);
    r.notice = mm.messages.find((m) => m.noticeKind === 'rewound') || null;
  }));
  return { rows, lines, bare, doubt, passed: passed.length > 0 };
}
/** where a row's cut begins, by the lines of the message it names and the cuts before it; `healed`: the row behind it names a message inside it.
 *  A MESSAGE KEPT THAT THE FILE HOLDS TWICE (`once` = the places of the asking window, src/read-once.js placesFor; row B-54e3): the cut begins behind its first line, which is the place a page shows it
 *  at, never behind its last: what was said right behind the message stands between the two. A window whose list shows it farther down has the cards of its page behind that first line all the same.
 *  Written once more in OTHER WORDS it is two records, both shown: behind the last of those, whoever holds it, as behind the last card of its name in a list. So too the message a row NAMES to take back:
 *  by its first lines, and one that a cut before took is taken back already, though it was written again since. A later line of the window's list that the file's fact does
 *  not reach yet (`told`) is taken for a copy; one above it for a record of its own, as ever; but of the message the row BEHIND a cut names, each such line is a copy: that row names what was kept.
 *  And the row behind a cut is judged by first lines, for the kept message's second one lies inside a cut that never took it, or by the uncut tip (`r.tip`). A COMPACTION's SUMMARY lies inside
 *  the cut by its line and is never taken: named there, as the kept message is, it says nothing of the cut, unless it is that tip, or what the row took back. Nor does a line that a cut before took (a summary: one that named it, `sole`). `misread`: the page's
 *  own conversion had both places before it, so it may have taken a cut for one that was not made, or for a twin: the file's rows tell it, never its marks. With no `once`, every line, as ever */
function cutStart(r, lines, taken, once = null) {
  const name = r.cutUuid || r.leafUuid, all = (lines.get(name) || []).filter((l) => l < r.line), firsts = (list) => (once ? list.filter((l, i) => !i || ((once.told(l) || once.above(l)) && once.first(l))) : list), each = firsts(all), at = once && !r.cutUuid ? each.slice(-1) : each;
  const start = r.cutUuid ? at.find((l) => !taken(l, r.sole)) : name ? (at.length ? at[at.length - 1] + 1 : undefined) : r.hasLeaf ? 0 : undefined;
  const heals = lines.get(r.heal) || [], inside = (list) => !!r.heal && start !== undefined && list.some((l) => l >= start && l < r.line);
  const healed = once ? !!r.tip || (!r.summary && inside(firsts(heals).filter((l, i) => (!i || once.told(l)) && !taken(l, r.heal === r.cutUuid && r.sole)))) : inside(heals);
  return { name, at, start, healed, misread: !!once && !healed && (all.length > 1 || inside(heals)) };
}
/** a rewind's notice in the pass's own three sentences (src/message-manager.js _processRewindCut): `n` cards of the page taken back, `prompts` of them the person's; `over` = the cut began above the page */
function sayTaken(card, n, prompts, over) {
  const was = card.content[0].rewindData, left = was.files ? '' : ' (files unchanged)', s = n === 1 ? '' : 's', text = !n ? 'The conversation was rewound here — what it took back is not in this view'
    : over ? `Rewound to a message before this view — it and the ${n} message${s} above were taken back${left}` : `Rewound to before your message — ${n} message${s} taken back${left}`;
  return { ...card, content: [{ ...card.content[0], text, rewindData: { harness: was.harness, taken: n, prompts, placed: n > 0 && !over, ...(n && over ? { before: true } : {}), ...(was.files ? { files: was.files } : {}) } }] };
}
/** A NOTICE COUNTS THE CARDS THAT STAY (PURE; 主开发 r17127): `was` = a page's cards as the file's rows struck them, both places of a record written twice among them, `now` = those left, each record
 *  at its one place (src/read-once.js onePlace). WHICH CARDS A NOTICE TOOK the strike says (`took`: its id → theirs): a twin that names only the last message kept takes what a cut left and says nothing,
 *  so they are not always the last ones struck. One that came in by its own records is taken with the card it stands behind (onePlace). A cut that begins above the page counts what the page has.
 *  NAMED: the range's cards come struck by the whole file's pass, which says no names: the last ones struck above a notice, as many as it said, that no notice before it took; and it counts the whole
 *  file, so a notice of theirs whose cut begins above the page keeps that count, both places in it */
function countAgain(was, now, took = null) {
  const place = new Map(was.map((c, i) => [c.id, i])), stay = new Set(now.map((c) => c.id)), taken = new Set();
  const behind = (m) => { const i = was.findIndex((x) => Number.isFinite(x.srcLine) && x.srcLine > m.srcLine); return was[(i < 0 ? was.length : i) - 1]; };
  const came = now.filter((m) => !place.has(m.id) && m.rewound === 'rollback').map((m) => [m, behind(m)]);
  return now.map((c) => {
    const d = c.noticeKind === 'rewound' && c.content && c.content[0] ? c.content[0].rewindData : null;
    if (!d || !(d.taken > 0) || !place.has(c.id)) return c;
    const own = took && (took.get(c.id) || new Set()), mine = own ? was.filter((m) => own.has(m.id)) : [];
    for (let i = place.get(c.id) - 1; !own && i >= 0 && mine.length < d.taken; i--) if (was[i].rewound === 'rollback' && !taken.has(was[i].id)) { mine.push(was[i]); taken.add(was[i].id); }
    if (mine.length < d.taken) return c;
    const more = came.filter(([, m]) => mine.includes(m)).map(([m]) => m), left = [...mine.filter((m) => stay.has(m.id)), ...more];
    return !more.length && left.length === mine.length ? c : sayTaken(c, left.length, left.filter(({ rewound, ...m }) => isPersonPrompt(m)).length, d.before === true);
  });
}
/** the line of a rewind that was read off the file's chain, by a page's own conversion or here. THE PAGE KNOWS ITS OWN LINES ALONE: what says that nothing was taken back (a second program's rows: src/rewind-cut.js
 *  Chain) may stand above it, so a line of the page's own that the file's reader has no row for goes, and its marks with it */
const offChain = (m) => !!m && m.noticeKind === 'rewound' && !!m.content && !!m.content[0] && !!m.content[0].rewindData && m.content[0].rewindData.files === 'unknown';
/** the marks of the lines [from, to), laid anew over copies of its cards (PURE); `came` = the cards that come in beside them, by the page's own records (src/read-once.js readApart)
 *  → { cards, took: a notice's id → the ids of the cards it took } */
function strikeBy({ rows, lines, bare }, from, to, cards, once = null, came = null) {
  const list = cards.map(({ rewound, ...c }) => c), was = new Set(cards.filter((c) => c.rewound).map((c) => c.id)), gone = new Set(), spans = [], took = new Map();
  const taken = (l, by) => spans.some((s) => l >= s.start && l < s.end && (!by || s.cut === by));
  const strike = (ids, kind) => { const want = new Set(ids); for (const m of list) if (want.has(m.id) && !m.rewound) m.rewound = kind; };
  for (const m of list) if (offChain(m) && !rows.some((r) => r.behind && r.line === m.srcLine)) gone.add(m);
  rows.forEach((r) => {
    const here = r.line >= from && r.line < to; let said = here ? list.findIndex((m) => m.noticeKind === 'rewound' && m.srcLine === r.line) : -1;
    const below = said >= 0 ? said : here ? list.findIndex((m) => (r.behind ? m.srcLine >= r.line : m.srcLine > r.line)) : -1, above = r.line < from ? [] : below < 0 ? list : list.slice(0, below);
    if (r.kind === 'tombstone') { strike(rewoundByRecord(above, { uuid: r.uuid, messageId: r.messageId }), 'superseded'); return; }
    const { name, at, start, healed } = cutStart(r, lines, taken, once);
    if (once ? r.healed : healed) { if (said >= 0) gone.add(list[said]); return; }   // `r.healed`: judged with every cut before it, those too that begin below the page
    // what lies above the page, as cutOf reads it: the anchor (struck when an earlier cut holds it), and what a row that names only a kept message takes there.
    // `over`: what this row took back begins above the page
    const head = at.filter((l) => l < from && !bare.has(name)).map((l) => ({ role: 'user', uuid: name, ...(r.cutUuid && taken(l, r.sole) ? { rewound: 'rollback' } : {}) }));
    const over = r.cutUuid ? head.some((m) => !m.rewound) : !!r.turn;
    if (r.card) head.push({ role: r.turn ? 'user' : 'system', uuid: 'above' });
    // the other places of the message it names are no anchor; those behind the cut's begin go with it: what comes in beside one of them wears its mark, and is counted with it (onePlace, countAgain)
    const others = once && name ? above.filter((m) => m.uuid === name && !at.includes(m.srcLine)) : [], again = others.filter((m) => m.srcLine >= start), stand = above.filter((m) => !others.includes(m));
    // …and one that went into a copy's card (words right behind it) is no card here yet: it comes in at its line, and the cut begins behind that
    const own = came && !r.cutUuid && name && !stand.some((m) => m.uuid === name) ? [...came.values()].find((m) => m.uuid === name && m.srcLine === at[0]) : null;
    if (own) { const i = stand.findIndex((m) => m.srcLine > own.srcLine); stand.splice(i < 0 ? stand.length : i, 0, { role: own.role, uuid: name, srcLine: own.srcLine }); }
    const c = cutOf([...head, ...stand], { targetUuid: r.cutUuid, leafUuid: r.cutUuid || !r.hasLeaf ? undefined : r.leafUuid });
    const mayBe = (id) => !!id && (said >= 0 || !here || r.misread || !!r.behind || was.has(id)), ids = c.ids.filter(mayBe);   // a row on the page the slab drew no notice for is a twin it read itself: its own marks bound it
    if (!c.placed) return;
    if (c.already && r.cutUuid) { if (said >= 0) gone.add(list[said]); return; }   // the message it names is taken back already: its twin, which takes nothing
    const n = ids.length, all = [...ids, ...again.filter((m) => !m.rewound && mayBe(m.id)).map((m) => m.id)], prompts = list.filter((m) => all.includes(m.id) && isPersonPrompt(m)).length, laid = said < 0 && here && !!r.notice;
    strike(all, 'rollback');
    const mine = new Set(all), copies = !!once && !r.cutUuid && !over && !list.some((m) => mine.has(m.id) && startsATurn(m) && once.first(m.srcLine));   // every turn it took here is a second place: a twin, as the list has it
    spans.push({ start, end: r.line, cut: r.cutUuid });   // a twin that names only the last message kept takes what came since, as cutOf has it
    if (c.already || copies || (!r.cutUuid && !over && !n)) { if (said >= 0) gone.add(list[said]); return; }   // no turn to take, above or here: a twin, as the pass has it
    if (laid) {
      const by = list[above.length - 1] || list[above.length];
      said = above.length; list.splice(said, 0, { ...r.notice, id: String(cards[0].id).split(':')[0] + r.notice.id.slice(3), ts: (r.behind && Date.parse(r.ts)) || by.ts, turnIndex: by.turnIndex });
    }
    if (said >= 0) list[said] = sayTaken(list[said], all.length, prompts, over);   // by what the page holds
    if (said >= 0) took.set(list[said].id, new Set(all));
  });
  const out = list.filter((m) => !gone.has(m)), first = out.findIndex((m) => m.noticeKind !== 'rewound');
  // A row says no time and wears the one above it; at the page's head none stands above: the first card's, never the time of the reading
  for (let i = 0; i < first; i++) if (out[i].ts > out[first].ts) out[i] = { ...out[i], ts: out[first].ts };
  return { cards: out, took };
}

/** WHAT NO FILE GIVES BACK STANDS IN ITS PLACE (E8 cut (ii), the other half of unit 10; 主开发 r16001) ⇒ kb-file-structure «src/card-homes.js». The
 *  stores' cards older than a load's first record are kept aside on its manager (src/normalizers.js leftToPages); an older page lays the ones of
 *  its own lines, and a page that reaches into the list lays the list's cards of no record between their records. TWO STEPS, as the marks above:
 *  · `dueLines` (before the reply, off the loop): the line each of them stands before, asked once a load of the file's reader (transcript-folds
 *    momentsAt over the lines above the load, `end`), so the page above and the page below judge a card by ONE number and exactly one takes it;
 *  · `ownCards` (inside the reply's own expression, nothing awaited): the page's cards with them among its own. A page of the lines [from, to) has
 *    the cards that stand before a line past `from` and up to `to`; the file's first page also those above its first line.
 *  A line not known in time, or a look that failed → `ownCards: 'unread'`, which the page shows a person in words. So does a page asked by a window
 *  whose session ended (`gone`: the id it names, held no more) when that load kept cards aside: they went with it; and a page asked while the
 *  conversation is being loaded, or could not be (`loading`): which cards are whose is not known yet; and one asked under a session that has taken
 *  another conversation since (主开发 r16333). An agent whose cards carry no record's id gets nothing here, neither cards nor the word: its list's
 *  cards could not be told apart from the page's */
const placed = (d, end) => d.told === true || d.end === end;   // is its line known: said by the floor it left at, or looked up over the lines above `end`
const loading = (s) => !!s && (!!s._rebuildQueue || !!s._historyNotLoaded || !s._normalizer);
async function dueLines(mm, { fp, backend = 'claude', end } = {}, { waitMs = CUTS_WAIT_MS } = {}) {
  const dues = mm && mm.olderDues ? [...mm.olderDues.values()].filter((d) => !placed(d, end)) : [];
  if (!fp || !dues.length) return;
  let timer = null, over = false, why = 'late';
  const late = new Promise((res) => { timer = setTimeout(() => { over = true; res('late'); }, waitMs); });
  const look = async () => {
    const left = dues.filter((d) => !placed(d, end));   // a page that waited for another's look finds them said
    if (!left.length) return;
    const ans = await require('../adapters/codex.js').transcriptFoldsAsync(fp, backend, { kind: 'momentsAt', moments: left.map((d) => d.at), end }, null);
    left.forEach((d, i) => { d.pos = ans.lines[i]; d.end = end; });   // a look that was late still says them to the next page
  };
  try { if (await Promise.race([oneLook(`${fp} moments`, () => over, look), late]) !== 'late') return; } catch (e) { why = (e && e.code) || 'failed'; } finally { clearTimeout(timer); }
  onceAMinute("an older page's own cards were not placed", why);
}
const duesAt = (mm, end, on) => (mm && mm.olderDues ? [...mm.olderDues.values()].filter((d) => placed(d, end) && on(d.pos, d)) : []);
const duesUnread = (mm, end) => !!(mm && mm.olderDues) && [...mm.olderDues.values()].some((d) => !placed(d, end));
const wentAway = (gone) => !!gone && require('../normalizers.js').keptAside(gone);
/** the row of a card of that name that the list HELD (a floor's; those from above its begin were never in it: src/history-rows.js `base`), or -1 */
const leftAt = (rows, id) => (rows ? rows.findId(id, { from: rows.base }) : -1);
/** has the hub a card of that name in its list, or had it one there */
const listed = (mm) => (id) => mm.messageIndex.has(id) || leftAt(mm._leftRows, id) >= 0;
/** …each that left the list itself (a floor) with what its row says: was it taken back since */
function byRow(mm, due) {
  const rows = mm._leftRows, held = rows && rows.over(mm.messages);
  return !rows ? due : due.map((d) => { const i = leftAt(rows, d.card.id); return i < 0 ? d : { ...d, taken: held.markAt(i) !== null }; });
}
/** DID A CUT BEGIN AT THIS MESSAGE of the page, as far as the hub knows? A card that a page begins with has none above it: it stands where the message below was the one gone back to, and went with it where the cut
 *  began farther up. The presses the hub heard say it: the last one on this very message, and of each later one that it went back to a message below it (on this page, or in the list). A later one on a message nobody
 *  here knows the place of may have gone farther up, and so may a cut no press is known of: then no, and the card goes by the message below it, as it always did */
function cutBegins(mm, page) {
  const presses = mm._rewindPresses || [], nameOf = (m) => m.batchOf || m.uuid;
  return (m) => {
    const here = presses.findLast((p) => p.target && p.target === nameOf(m));
    if (!here) return false;
    const later = new Set(presses.filter((p) => p.at > here.at).map((p) => p.target || p));
    for (const cards of [page.slice(page.indexOf(m) + 1), mm.messages]) for (const c of cards) { if (!later.size) return true; later.delete(nameOf(c)); }
    return !later.size;
  };
}
function ownCards(mm, cards, { from = 0, to = 0, end = 0, backend = 'claude', gone = '', session = null } = {}) {
  if (loading(session) && Array.isArray(cards) && cardUuidOf(backend)) return { messages: cards, ownCards: 'unread' };
  if (!mm) return { messages: cards, ...(wentAway(gone) ? { ownCards: 'unread' } : {}) };   // whatever the page's lines: the load's own start went with it
  if (!Array.isArray(cards) || !mm.constructor.CARD_UUID) return { messages: cards };
  // row B-74e3: the frame of a press whose own cards stand, in the list or on a page, is left out here as it is there; not one that opened a turn (`midTurn`), nor while the hub's own cards of these pages are not placed yet
  if (session && cards.some((m) => m && m.handedBy) && !duesUnread(mm, end)) { const stand = require('../group-card.js').ringHandOvers(session._groupCards); cards = cards.filter((m) => !(m && m.handedBy && m.midTurn === true && stand.has(m.handedBy))); }
  // …and those that stood across one of its ends: the page beside it lays them, and what the file says of the same fact may stand on this one. Behind its last line alone: a rewind's notice stands on
  // the page that holds its row, whoever draws that page (src/history-pass.js settleRow)
  const lays = (pos) => pos <= to && (pos > from || (pos === 0 && from === 0));
  const due = duesAt(mm, end, (pos, d) => lays(pos) || (pos > to && d.after < to - 1));
  const { cards: page, dues } = HOMES.ownOn(cards, byRow(mm, require('../normalizers.js').drawDues(mm, due, backend)), { lays, knows: listed(mm) });
  const pairs = [...HOMES.layIn(page, dues, { presses: mm._rewindPresses || [], begins: cutBegins(mm, page), summary: isSummary }), ...(to > end ? HOMES.layHeld(page, mm.messages, { head: from <= end }) : [])];
  return { messages: HOMES.putIn(page, pairs), ...(duesUnread(mm, end) && from < end ? { ownCards: 'unread' } : {}) };
}
/** THE SEARCH reads them too (`page`: one page of its answer, changed in place): a hit under the last line above the card, so that the jump to it
 *  reads the page that lays the card, and no `index`, for the list does not hold it. Each on the page of the answer that covers its line; where a
 *  page would say that they are missing (above), the search says that it did not read them. A FACT THE FILE TELLS TOO is one hit, the hub's: that is the card the page there
 *  draws (src/card-homes.js ownOn), so the file's own hit of the same words between the same two lines goes */
function findOwn(mm, page, q, { end = 0, first = false, backend = 'claude', gone = '', session = null } = {}) {
  const unread = () => { const said = page.notSearched || []; if (!said.some((s) => s.why === 'hub-cards')) page.notSearched = [...said, { from: null, to: null, why: 'hub-cards' }]; };   // once, whoever says it (the search of the list may have)
  if (first && Array.isArray(page.hits) && cardUuidOf(backend) && (mm ? loading(session) : wentAway(gone))) unread();
  if (!mm || !mm.olderDues || !Array.isArray(page.hits) || !(page.covered || first)) return page;
  const lineOf = (pos) => Math.max(0, pos - 1), [a, b] = page.covered || [0, Infinity], word = String(q).toLowerCase(), hits = [];
  const knows = listed(mm);
  for (const d of require('../normalizers.js').drawDues(mm, duesAt(mm, end, (p, x) => lineOf(p) >= a && (lineOf(p) < b || x.after < b - 1)), backend)) {
    const { card, pos } = d, text = String(mm._extractText(card) || ''), i = text.toLowerCase().indexOf(word);
    if (!word || i < 0) continue;
    const hit = { id: card.id, line: lineOf(pos), ts: Number(card.ts) || 0, role: card.role, preview: require('../card-search-text.js').previewAt(text, i, word.length, 160), hubOnly: true };
    if (d.own && HOMES.twofold(card)) { const n = page.hits.findIndex((h) => !h.hubOnly && h.role === hit.role && h.preview === hit.preview && HOMES.between(h.line, d) && !knows(h.id)); if (n >= 0) page.hits.splice(n, 1); }
    if (hit.line < b) hits.push(hit);
  }
  if (first && !loading(session) && duesUnread(mm, end)) unread();
  page.hits = [...hits.sort((x, y) => y.ts - x.ts), ...page.hits].sort((x, y) => y.line - x.line);
  return page;
}

/** THE RE-KEY of one card (law 3), BY THE CENSUS: every 'moved' row's holder moves the id — the normalizer's fields, the session's —
 *  and the card's own id last; never two ids for one card. `holders`: the census (a suite's copy). → true when moved */
function rekeyCard(mm, from, to, session = null, holders = REKEY_HOLDERS) {
  if (!mm || !from || !to || from === to || (mm.messageIndex && mm.messageIndex.has(to))) return false;
  const card = mm.messageIndex && mm.messageIndex.get(from);
  if (!card) return false;
  for (const r of holders) {
    const host = r.at === 'mm' ? mm : r.at === 'session' ? session : null;
    if (!host || host[r.name] == null) continue;
    const v = host[r.name];
    if (v instanceof Map || v instanceof Set) MAPSET(v, from, to);   // THE BELT: every Map and Set the list names, whatever its word
    if (r.word !== 'moved') continue;
    if (r.name === '_rkCounts') { const rk = keyPartOf(to); if (v instanceof Map && rk && !v.has(rk)) v.set(rk, 1); continue; }
    if (r.move) r.move(v, from, to);
  }
  card.id = to;
  return true;
}

/** WHERE A WALK BEGINS (PURE; 主开发 r15264 (2)): AT the highest line a card ABOVE the oldest asked one holds (r15294 (1) (b): that line itself,
 *  for the asked card may be another card of the same record) — never by the highest line known: a card left without a line above a later
 *  placed one is reached again. Two belts, for the walk must not begin below the record it looks for: a line counts only while it is under
 *  every line a card BELOW holds, and a PERSON's message says nothing (it is drawn when it is sent, its record written when the CLI takes
 *  it). → the line, or null: no such card, the walk begins at the stamp */
function startLine(cards, first) {
  let under = Infinity, at = null;
  for (let i = cards.length - 1; i >= 0; i--) {
    const c = cards[i], line = c && c.role !== 'user' ? c.srcLine : null;
    if (!Number.isFinite(line)) continue;
    if (i > first) { if (line < under) under = line; } else if (line < under && (at === null || line > at)) at = line;
  }
  return at;
}

/** WHICH FILE A CONVERSATION's CARDS ARE LOOKED FOR IN, and from which byte on → { mm, born, stamp, bsid, fp } or { said }: why in none */
function seatOf(session) {
  const mm = session && session._normalizer;
  if (!mm || !Array.isArray(mm.messages)) return { said: 'no-cards' };
  if (session.host) return { said: 'paired-machine' };
  if (!cardUuidOf(session.backend)) return { said: 'harness' };
  const born = bornHere(session), stamp = born ? { ino: null, byte: 0 } : session._residentStart && Number.isFinite(session._residentStart.byte) && session._residentStart.ino != null ? session._residentStart : null;   // born: its list begins at its file's first byte, whichever file that is
  const bsid = session.backendSessionId || session.claudeSessionId || null;
  if (!stamp || !bsid) return { said: 'no-stamp' };
  const fp = require('../session-store.js').knownPathOf(bsid, session.cwd || '');
  return fp ? { mm, born, stamp, bsid, fp } : { said: 'no-file' };
}
/** may what the file answered still be laid on this list: it, and its conversation, are those that were asked about */
const seatHolds = (session, { mm, bsid }) => session._normalizer === mm && (session.backendSessionId || session.claudeSessionId || null) === bsid;

/** what the reader says of a look that gave nothing: it ran out its bound (`silent`), or was not sent, for one before it did (its own word). One that was answered says `read`, whatever the answer. UNREAD: the words by which nothing of the file was learnt; the last two were never a look: nobody knows where the list begins in it, or which file it is */
const LOOK_HELD = 'look-held', UNREAD = ['not-read', LOOK_HELD, 'file-moved', 'no-stamp', 'no-file'], unreadSaid = (e) => (e && e.silent === true ? { silent: true } : e && e.code === 'look_held' ? { said: LOOK_HELD } : null);
/** how many walks to the file's end may give a card no line before it is asked no more: a message's record is written when the program takes it, which may be many turns after the card */
const missesOf = (a) => (a.rekey || (a.beside && a.k !== 'l') ? MISSES_TYPED : MISSES_MAX);
/** may a line still come for this card: it knows its record's key, and was not asked in vain too often */
const mayLearn = (m) => { const a = askOf(m); return !!a && (missed.get(m) || 0) < missesOf(a); };
/** where the turn of the card at `i` begins in the list: the card that wears its mark, and the lines of the system's own right above that one, which may be the turn's (src/server/history-floor.js openedAbove) */
function turnTop(cards, i) { let n = i; while (n > 0 && cards[n].turnStart !== true) n--; while (n > 0 && cards[n - 1].role === 'system') n--; return n; }

/** ONE LANDING — at most KEYS_MAX cards asked in one walk, in the order they are drawn (async; the walk and the parse in a transcript
 *  worker). `ids`: the named cards alone (else every card with no line, the oldest KEYS_MAX of them). `background`: nobody waits on
 *  it (the turn's end) — the transcript is LOOKED at, src/adapters/codex.js backgroundRead: a look that ran out its bound blames nobody and is
 *  not sent again until a person's read of that file was answered; the cards it left are asked at a later turn's end. `run`: place's own, one
 *  a turn's end — which cards it asked (none yet ⇒ this landing takes the NEWEST KEYS_MAX, unless it is an ask for the lines still `left`), the last card it may ask, whether more wait.
 *  → { placed, rekeyed, said } — `said` names why nothing was placed; `silent`: the file did not answer within the look's bound */
async function landing(session, { ids = null, prefix = null, background = false, run = null, over = (p) => p, holds = true } = {}) {
  const seat = seatOf(session), { mm, born, stamp, fp } = seat;
  if (seat.said) return { placed: 0, rekeyed: 0, said: seat.said };
  const owed = owedIds(mm), want = ids ? new Set(ids) : null, asks = [], rekeyGo = rekeyMay(session);
  // 主开发 r11614 T1: FOLDED SENDS — two queued sends the CLI folds into ONE record, both cards wearing its uuid: neither is re-keyed (both
  // keep their hash ids, and the record's line beside them; the page's rule draws both, src/lib/history-causes.js slabCardsToDraw), never the newer alone
  const worn = new Map();
  for (const m of mm.messages) if (m && keyPartOf(m.id).startsWith('h:') && anchorable(m.uuid)) worn.set(m.uuid, (worn.get(m.uuid) || 0) + 1);
  const lastAt = run ? mm.messages.lastIndexOf(run.last) : -1, end = lastAt < 0 ? mm.messages.length : lastAt + 1;   // a further portion asks no card drawn after this turn's end: its record may still be on its way
  const newest = !!run && !run.left && run.asked.size === 0;   // 主开发 r15294 (1) (a): a turn's end asks the newest cards FIRST — the turn that just ended (after a hub's start every loaded card is without a line, and would go before it)
  let first = -1, above = Infinity;   // `above`: where the turn of one told at its end begins (its record may have opened it)
  for (let n = 0; n < end; n++) {
    const i = newest ? end - 1 - n : n, m = mm.messages[i];
    if (!m || (owed.has(m.id) && !isCall(m)) || (want && !want.has(m.id))) continue;
    let a = askOf(m);
    if (a && a.rekey && (worn.get(m.uuid) || 0) > 1) a = { k: a.k, v: a.v, beside: true };   // T1: a folded send is never re-keyed (another hash card wears its record)
    if (a && a.rekey && !rekeyGo) continue;   // 主开发 r10970 B1: a typed message is asked only when its re-key may run (rekeyMay: no older page) — else it keeps its id and no line
    if (!a || (run && (run.asked.has(m) || (missed.get(m) || 0) >= missesOf(a)))) continue;
    if (asks.length >= KEYS_MAX) { if (run) run.more = true; break; }   // the rest: the next portion
    if (newest || first < 0) first = i;   // the oldest card asked, whichever end the taking began at
    if (a.beside && a.k !== 'u') above = Math.min(above, turnTop(mm.messages, i));
    if (run) run.asked.add(m);
    asks.push({ ...a, id: m.id });
  }
  if (!asks.length) return { placed: 0, rekeyed: 0, said: 'nothing-to-place' };
  if (newest) asks.reverse();
  // the walk's start: by the oldest card asked (startLine), else the stamp — a named card's from the stamp (a card the earlier walks could not
  // place may lie anywhere in the resident)
  const q = { kind: 'keysAt', ino: stamp.ino, keys: asks.map(({ k, v, b }) => (b ? { k, v, b } : { k, v })) };
  const from = want ? null : startLine(mm.messages, Math.min(first, above - 1));   // `above` itself says no line here: that record may stand right before its own
  if (from !== null) q.from = from; else q.fromByte = stamp.byte;
  let ans = null, silent = null;
  try { ans = await over(require('../adapters/codex.js').transcriptFoldsAsync(fp, 'claude', q, null, background ? { background: true, holds } : undefined)); } catch (e) { silent = unreadSaid(e); }
  if (run && (!ans || ans.moved)) for (const { id } of asks) run.asked.delete(mm.messageIndex && mm.messageIndex.get(id));   // looked for nowhere: a later asking of the same pass may
  if (!ans) return { placed: 0, rekeyed: 0, said: 'not-read', ...silent };
  if (ans.moved) return { placed: 0, rekeyed: 0, said: 'file-moved', read: true };
  if (!seatHolds(session, seat)) return { placed: 0, rekeyed: 0, said: 'none-held', read: true };   // replaced while the file was read: these cards are no list's any more
  if (born) bornStamp(session, ans.fid);
  if (run) for (let i = 0; i < asks.length; i++) {   // the walk went to the file's end: a card it gave no line is counted (no record from its start on, two of one key, one too long to judge)
    const card = (ans.lines || {})[i] === undefined && mm.messageIndex ? mm.messageIndex.get(asks[i].id) : null;
    if (card) missed.set(card, (missed.get(card) || 0) + 1);
  }
  const pre = prefix || mm.sessionId || null, lines = {}, rekeys = [];
  let waits = false;
  const owedNow = owedIds(mm);   // 主开发 r10970 B4: the owed set taken ONCE after the wait (an ask opened meanwhile is in it), never once a line
  const rekeyStill = !asks.some((a) => a.rekey) || rekeyMay(session);   // 主开发 r11038 S5: READ AGAIN after the wait — an older page come meanwhile (r11220 (iii)), a re-key ask places nothing
  for (const [i, line] of Object.entries(ans.lines || {})) {
    const a = asks[Number(i)], card = a && mm.messageIndex && mm.messageIndex.get(a.id);
    if (!card || HOMES.fileLine(card) !== null || (owedNow.has(card.id) && !isCall(card)) || !Number.isInteger(line)) continue;   // it moved, is owed now or was placed meanwhile
    if (a.beside) { HOMES.setRecordLine(card, line); if (card[RECORD_KEY]) card[RECORD_KEY] = null; continue; }   // the hub's own knowledge: no page is told a line this card does not stand at; what its record was looked for by goes
    if (a.rekey && !rekeyStill) continue;   // S5: an older page came during the walk — the typed message keeps its id and no line
    card.srcLine = line;
    if (owedNow.has(card.id)) waits = true;
    let id = card.id;
    if (a.rekey && pre) { const to = `${pre}:u:${a.v}`; if (rekeyCard(mm, id, to, session)) { rekeys.push({ from: id, to }); id = to; } }
    lines[id] = line;
  }
  const placed = Object.keys(lines).length;
  if (placed && typeof mm._emit === 'function') mm._emit({ op: 'lines', lines, ...(rekeys.length ? { rekeys } : {}) });
  if (waits && typeof mm._syncPendingAsks === 'function') mm._syncPendingAsks();   // 主开发 r15902: a waiting row whose card learned its line says it, one op to every open page
  if (rekeys.length) keepNames(session, rekeys);   // before any page can name one of them: the op above went out on this turn of the loop
  if (rekeys.length) { try { require('./search-index.js').noteRekeys(session, rekeys); } catch { } }   // 主开发 r11038 S1: the search index's kept row moves with its card
  return { placed, rekeyed: rekeys.length, said: placed ? null : 'none-held', lines, rekeys, read: true };
}

/** THE STAMP OF A CONVERSATION BORN HERE (主开发 r15902, the fourth cure). A loaded conversation's stamp says from which byte of its file the
 *  hub's list was read; one this hub started was read from none, so its cards never learned a line and a page read by line met its typed
 *  messages as strangers. It saw every record from the first on (`recordsFromStart`), so its list begins at byte 0 of its file — said here, once
 *  that file was read for its first placing: the worker names the file it read (`fid`), so the hub's own process never looks at the disk for it,
 *  and a storage that does not answer is the worker's bound. `cleared`: the chat was cleared while it was open, and what was said before stands above the line still: no list read from that file has those cards, so this one's name says so
 *  (src/history-seam.js listName). NEVER for a resume, a fork, an adopted session (`_bornHere` false), a paired machine's, a list whose head was cut */
const bornHere = (s) => !!s && !s._residentStart && s._bornHere === true && !s.host && s._historyLoaded === true && !!s._normalizer && s._normalizer.recordsFromStart === true && !(s._normalizer._headCut > 0) && !!(s.backendSessionId || s.claudeSessionId) && cardUuidOf(s.backend);
const bornStamp = (session, fid) => { if (fid && fid.ino != null && bornHere(session)) session._residentStart = { ino: fid.ino, dev: fid.dev, byte: 0, skipped: 0, runCut: null, held: false, ...(session._normalizer.messages.some((m) => m.beforeClear === true) ? { cleared: true } : {}) }; };

/** ONE PLACING of a live conversation's cards → { placed, rekeyed, said, lines, rekeys, more }. NAMED cards (`ids`): one landing. A TURN's END
 *  (主开发 r15264 (2)): the cards of a long turn are asked in PORTIONS, KEYS_MAX a landing, PORTIONS_MAX at most, each its own walk, its own
 *  `lines` op and its own turn of the loop — THE NEWEST FIRST (r15294 (1) (a): after a hub's start a loaded conversation holds thousands of
 *  cards with no line; the turn that just ended has its lines at its own end), then the oldest still without one; what is left waits for the
 *  next turn's end, and no portion follows one that was not read. A message still waiting below the last placed card (afloat) is not asked, nor what is drawn after this turn's end. A card a
 *  walk to the file's end gave no line is asked again at MISSES_MAX turns' ends at most, for a card that never landed would hold every later
 *  walk's start at its place; a typed message at MISSES_TYPED, its record is written when its queue comes to it. NAMED: a card whose record
 *  stands before the record of a card drawn above it and placed at an earlier landing is behind the walk's start: asked by name, it is
 *  looked for from the stamp. THE LINES STILL MISSING (`left`, linesLeft below): the same portions, the OLDEST first; `more`: cards wait beyond them */
async function place(session, { ids = null, prefix = null, background = false, left = false, over = (p) => p, looked = null, holds = true } = {}) {
  if (ids) return landing(session, { ids, prefix, background });
  const mm = session && session._normalizer;
  const run = { left, asked: looked || new Set(), more: false, last: (mm && typeof mm._lastPlaced === 'function' && mm._lastPlaced()) || null };
  let all = null;
  const own = mm && mm._load ? await linesOfLoad(session, over, holds) : null;   // a list no page was drawn of since it was loaded: its cards' own lines first, in one question (主开发 r18268)
  if (own && own.silent) return { ...own, rekeyed: 0, more: false };   // …and a file that does not answer is not asked again in the same placing
  for (let n = 0; n < PORTIONS_MAX; n++) {
    if (n) await over(new Promise((r) => setImmediate(r)));
    if (n && left && endedMeanwhile.has(session)) break;   // a turn ended meanwhile: its own lines first, these at the next asking (`more`)
    run.more = false;
    const r = await landing(session, { prefix, background, run, over, holds });
    all = all ? { placed: all.placed + r.placed, rekeyed: all.rekeyed + r.rekeyed, said: all.placed + r.placed ? null : r.said, lines: { ...all.lines, ...r.lines }, rekeys: [...(all.rekeys || []), ...(r.rekeys || [])], ...(r.silent ? { silent: true } : {}), ...(all.read || r.read ? { read: true } : {}) } : r;
    if (!run.more || UNREAD.includes(r.said)) break;
  }
  if (own && own.said === 'not-read' && all.read && !run.more) mm._load = null;   // its one question failed, and not by a storage that is slow: the landings found these cards, so the table goes, for a cut may let such a card go
  return { ...all, ...(own && own.placed ? { placed: all.placed + own.placed, said: null } : {}), ...(own && own.read ? { read: true } : {}), more: run.more };
}

/** THE TURN's END (the parse's `result`, the device feed's twin): one placing, fire-and-forget — never awaited by the stream, and a
 *  BACKGROUND look (B-54e3 unit 4): a disk that stopped answering is never said, held or marked for a look nobody asked */
const inFlight = new WeakSet(), endedMeanwhile = new WeakSet();   // …one at a time a conversation; a turn that ends while one is out is asked behind it (its cards are drawn after that one's last)
function turnEnded(session) {
  if (!session) return;
  if (inFlight.has(session)) { endedMeanwhile.add(session); return; }
  inFlight.add(session);
  place(session, { background: true }).catch(() => null).finally(() => placingOver(session));
}
const placingOver = (session) => { inFlight.delete(session); if (endedMeanwhile.delete(session)) turnEnded(session); else if (owedLoads.delete(session)) loadLines(session).catch(() => { }); };

// ── A LOAD SAYS ITS CARDS' LINES (主开发 r18268) ──
/** Behind its drawing, never in it. The load knows at which byte each record it read begins (`_load`, laid by the conversion: src/message-window.js _noteByte), and not how many lines stand above its part; ONE question to the
 *  file's line index says both (src/transcript-folds.js linesAt), in a transcript worker, where a landing walks the file once for every KEYS_MAX cards. WHICH cards: those a landing would ask for by their own record's key,
 *  under its own rules; one whose record stands elsewhere, or that is to be re-keyed, and one a person owes an answer, stay the landings'. A FILE CHANGED MEANWHILE (cut, written anew, another in its place) gives no line of
 *  any, never a wrong one, and all are the landings' again; one that grew gives them; a storage that did not answer, or is not asked again yet, keeps the table for the next asker, and so does a question that failed otherwise, till the landings are through (place). LAID IN SLICES, a turn of the loop between. TOLD ARE THE PAGES, by the landings'
 *  op, of the cards from the lowest on that one was handed (`_handedFrom`): one handed out from now on carries its line, and the ring of ops is not filled with cards no page holds. WHO ASKS: the attach behind its answer
 *  (src/ws-handler.js), and every placing first (place: a list no page was drawn of yet). The attach's own look holds the file for no turn's end where it runs out its bound (`holds` false): nobody waits for it, and a storage that was slow once
 *  would keep the later turns' cards without a line. `over`, `holds`: linesLeft's → { placed, said }, `silent` and `read` as landing's */
const LOAD_SLICE = 1024, owedLoads = new WeakSet();
const LOADS = { n: 0, cards: 0, none: 0 };   // the hour's: loads that said their lines, of how many cards, and those that could not (src/server/history-trim.js)
const loadsSaid = () => { const out = { ...LOADS }; LOADS.n = LOADS.cards = LOADS.none = 0; return out; };
async function loadLines(session) {
  if (!session || !session._normalizer || !session._normalizer._load) return { placed: 0, said: 'no-load' };
  if (inFlight.has(session)) { owedLoads.add(session); return { placed: 0, said: 'busy' }; }
  inFlight.add(session);
  try { return await linesOfLoad(session, undefined, false); } finally { placingOver(session); }
}
async function linesOfLoad(session, over = (p) => p, holds = true) {
  const seat = seatOf(session), mm = session._normalizer, load = mm && mm._load, turn = () => over(new Promise((r) => setImmediate(r)));
  if (!load || session._rebuildPromise) return { placed: 0, said: 'no-load' };   // (a conversion is under way: its table is not whole)
  if (seat.said) { mm._load = null; return { placed: 0, said: seat.said }; }
  const cards = [], bytes = [];
  let i = 0;
  for (const [card, byte] of load.cards) {
    if (++i % LOAD_SLICE === 0) await turn();
    const a = askOf(card);
    if (a && !a.beside && !a.rekey) { cards.push(card); bytes.push(byte); }
  }
  if (!cards.length) { mm._load = null; return { placed: 0, said: 'nothing-to-place' }; }
  let ans = null, silent = null;
  try { ans = await over(require('../adapters/codex.js').transcriptFoldsAsync(seat.fp, 'claude', { kind: 'linesAt', ino: seat.stamp.ino, dev: seat.stamp.dev, end: load.end && { at: load.end.at, len: load.end.len }, bytes }, null, { holds, background: true })); } catch (e) { silent = unreadSaid(e); }
  if (!ans) return { placed: 0, said: 'not-read', ...silent };
  mm._load = null;
  if (ans.moved || !require('../session-store.js').sameEnd(ans.end, load.end)) { LOADS.none++; return { placed: 0, said: 'file-moved', read: true }; }
  let placed = 0, waits = false;
  for (let at = 0; at < cards.length; at += LOAD_SLICE) {
    if (at) await turn();
    if (!seatHolds(session, seat)) return { placed, said: placed ? null : 'none-held', read: true };   // replaced meanwhile: these cards are no list's any more, and the hour counts no such load
    const owed = owedIds(mm), handed = new Set(mm._handedFrom < Infinity ? mm.messages.slice(Math.max(0, mm.idxOf(mm._handedFrom))) : []), lines = {};
    for (let k = at; k < Math.min(cards.length, at + LOAD_SLICE); k++) {
      const card = cards[k];
      if (mm.messageIndex.get(card.id) !== card || HOMES.fileLine(card) !== null || (owed.has(card.id) && !isCall(card))) continue;
      card.srcLine = ans.lines[k]; placed++;
      if (handed.has(card)) lines[card.id] = card.srcLine;
      if (owed.has(card.id)) waits = true;
    }
    if (Object.keys(lines).length) mm._emit({ op: 'lines', lines });
  }
  if (waits && typeof mm._syncPendingAsks === 'function') mm._syncPendingAsks();
  LOADS.n++; LOADS.cards += placed;
  return { placed, said: placed ? null : 'none-held', read: true };
}

// ── WHAT A CUT OF THE LIST ASKS OF THE FILE (E8 cut (ii); 主开发 r17699, r17826): src/server/history-trim.js asks both ──
/** THE LINES STILL MISSING, the oldest cards first: every card above a cut has to know its line, and a turn's end begins at the other end. After a hub's start, and behind a
 *  turn longer than one turn's end asks for, cards stand without one, and no later turn need ever come. → place's answer (`more`: ask again, at your own pace), or { said: 'busy' }: a placing is out, and it asks some of
 *  these very cards. One the file does not hold is counted as at a turn's end, and is asked no more after its last count: it stands without a line then. `over` (here and below): the caller's own way to wait, by which it knows how long what
 *  stands between two waits held the loop. `looked`: the cards looked for before in the same pass, of several askings: none is asked, or counted, twice in it (one whose walk gave no answer was not looked for). `holds` false (here and below): a look that nobody but a
 *  rehearsal wants; where a storage lets it run out its bound, a turn's end may ask for its own lines all the same (src/adapters/codex.js lookOnce). `silent` (both): the file did not answer within that bound; `read`: it answered */
async function linesLeft(session, over = (p) => p, { looked = null, holds = true } = {}) {
  if (!session || inFlight.has(session)) return { placed: 0, rekeyed: 0, said: session ? 'busy' : 'no-cards' };
  inFlight.add(session);
  try { return await place(session, { background: true, left: true, over, looked, holds }); } finally { placingOver(session); }
}
/** WHERE THE RECORDS OF SOME CARDS BEGIN (KEYS_MAX at most, in ONE walk): each its line and its BYTE, and the file both are of — what the step that sets a floor is handed (src/server/history-floor.js cutHead) and
 *  no card holds. READ BACK NOW, by the card's own key, from the lowest line they know to the file's end (a record written again below is found at the line the card knows): two records of one key, one that moved, a file that another took the place of, each is a word and no
 *  place. A look nobody waits on, as at a turn's end. → one answer a name, in the order asked: { line, byte, ino, dev } or { said }; { said } alone: none of them could be asked for */
async function recordsAt(session, ids, over = (p) => p, { holds = true } = {}) {
  const seat = seatOf(session);
  if (seat.said) return { said: seat.said };
  const held = (id) => (seat.mm.messageIndex ? seat.mm.messageIndex.get(id) : undefined), keys = [], from = [];
  const asks = ids.slice(0, KEYS_MAX).map((id) => {
    const card = held(id), key = recordOf(card);
    if (!key) return { said: card ? 'no-record' : 'not-held' };
    if (!Number.isInteger(card.srcLine)) return { said: 'no-line' };
    from.push(card.srcLine);
    return { id, card, n: keys.push(key.b ? { k: key.k, v: key.v, b: key.b } : { k: key.k, v: key.v }) - 1 };
  });
  if (!keys.length) return asks;
  let ans = null, silent = null;
  try { ans = await over(require('../adapters/codex.js').transcriptFoldsAsync(seat.fp, 'claude', { kind: 'keysAt', ino: seat.stamp.ino, from: Math.min(...from), keys }, null, { background: true, holds })); } catch (e) { silent = unreadSaid(e); }
  if (!ans) return { said: 'not-read', ...silent };
  if (ans.moved) return { said: 'file-moved', read: true };
  if (!seatHolds(session, seat)) return { said: 'not-held', read: true };
  if (seat.born) bornStamp(session, ans.fid);
  return Object.assign(asks.map(({ said, id, card, n }) => {
    if (said) return { said };
    if (held(id) !== card) return { said: 'not-held' };
    const line = (ans.lines || {})[n];
    if (line === undefined) return { said: (ans.twice || []).includes(n) ? 'twice' : 'not-in-file' };
    return line === card.srcLine ? { line, byte: ans.bytes[n], ino: ans.fid.ino, dev: ans.fid.dev } : { said: 'other-line' };
  }), { read: true });
}

module.exports = { UNREAD, place, turnEnded, loadLines, loadsSaid, linesLeft, recordsAt, startLine, rekeyMay, nowNamed, NAMES_KEPT, asHeld, hitsApart, takenBack, countAgain, dueLines, ownCards, findOwn, CUTS_WAIT_MS, askOf, mayLearn, kindOf, keyPartOf, blockOf, rekeyCard, owedIds, REKEY_HOLDERS, SESSION_NO_CARD, KEYS_MAX, HEAD };
module.exports.bornHere = bornHere;   // the step that sets a floor stamps such a list itself (src/server/history-floor.js)
