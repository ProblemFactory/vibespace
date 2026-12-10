'use strict';
/**
 * card-lines.js — E7 STEP THREE «A LIVE CARD LEARNS ITS LINE» (memo 3 §E7 laws 2–4; 主开发 r10696 / r10702; lane bl-chat-a). ORCH.
 *
 * A card the hub made from the live stream (or rebuilt from the transcript's tail) carries no file line: the slab's cards do (the
 * converter hands each record its line), the live ones never did. Here a live card LEARNS its line from the transcript itself:
 *  · WHEN (r10702 (a)): at the TURN's END (the parse's `result`, and the device feed's twin) and AT NEED (a jump that meets a card
 *    with no line asks once, inside its own wait — placeNamed, NOT MOUNTED until step four gives it an asker: 主开发 r10970 B2). Never on a
 *    timer.
 *  · HOW (主开发's law 1): the fold worker reads the keys of the lines past the resident's stamp (src/transcript-folds.js keysAt) and a
 *    line is placed ONLY when the record at it carries that very key, READ BACK by a parse — u: its top-level uuid; t: a tool_use
 *    block with that id; m: its message's id AND the card's own block (type, length, head). No order of the vendor's records is
 *    assumed: a key two lines carry, or none, places nothing.
 *  · NOTHING ON THE LOOP (主开发's law 2): the walk and the parse run in the fold worker; the hub keeps a line on a card it already holds
 *    and no more (no column, no number of its own: the next walk starts past the highest line its cards hold, else at the stamp).
 *  · THE MARK (law 1): the stamp's inode is the file the resident was read from — a file that is not it (an adopted fork, a replaced
 *    file) places nothing. A PAIRED MACHINE's conversation places nothing (its road is closed since step one: the index road stays,
 *    said in kb-api.md); a harness whose cards carry no record uuid (CARD_UUID false) places nothing.
 *  · LAW 3, THE RE-KEY: a card keyed by its own bytes' hash (a typed prompt, `h:`) whose record lands is re-keyed to the record's
 *    key — the id a slab of the file gives it (`<prefix>:u:<uuid>`). A card whose answer a person still owes (a pending permission or
 *    ask) is left WHOLE, re-keyed at the first landing after it settles (r10702 (b): no alias, never two ids for one card). AN ID THAT
 *    MOVES IS A STORE MOVE (主开发 r10970 B1): the re-key walks ONE closed census of every holder (REKEY_HOLDERS below; the page's twin
 *    REKEY_PAGE), and while a row of it is not moved the re-key waits behind history.rangeCards (off by default: today's behaviour).
 *  · ONE OP A LANDING (主开发's law 4): `{op: 'lines', lines: {id: line}, rekeys: [{from, to}]}` through the conversation's normalizer —
 *    every page of the conversation gets it (the op ring); kb-api.md.
 * LAW 4, THE CARD KINDS: `kindOf` classes every card's key — FILE-BACKED (m:, u:, t:, a frame-stamped h:) or HUB-ONLY (s<seq>, an h:
 * with no record uuid, the fixed ids of the hub's own makers) — and test-card-lines holds every minting site to a row.
 */
const KEYS_MAX = 256;   // one landing's ask (src/transcript-folds.js KEYS_MAX): the newest cards first
const HEAD = 64;        // an m: card's block head, read back against its record's block
const HUB_ONLY = /^s\d+$/;   // message-window _nextId's s-fallback (transcript-service HUB_ONLY's twin, without the .n)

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
  if (!rk || HUB_ONLY.test(rk)) return 'hub';
  if (/^[mut]:/.test(rk)) return 'file';
  if (rk.startsWith('h:') && anchorable(m.uuid)) return 'file';   // a typed prompt the wrapper stamped with its record's uuid
  return 'hub';
}
/** the ask of one card with no line (PURE) → {k, v, b?, rekey?} | null */
function askOf(m) {
  if (!m || Number.isFinite(m.srcLine) || kindOf(m) !== 'file') return null;
  const rk = keyPartOf(m.id);
  if (rk.startsWith('m:')) { const b = blockOf(m); return b ? { k: 'm', v: rk.slice(2), b } : null; }
  if (rk.startsWith('u:')) return { k: 'u', v: rk.slice(2) };
  if (rk.startsWith('t:')) return { k: 't', v: rk.slice(2) };
  return { k: 'u', v: m.uuid, rekey: true };   // h: with its record's uuid (kindOf said so)
}
/** the ids whose answer a person still owes (left whole: no line, no re-key until they settle) */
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
 *   'not-moved' — it can hold one and this follow cannot move it (why): WHILE ANY ROW SAYS SO THE RE-KEY WAITS BEHIND THE RANGE SWITCH
 *                 (history.rangeCards, off by default) — a typed message whose id never moves is today's behaviour; one whose id moves
 *                 under a holder is worse than today's.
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
  row('mm', '_webuiCopies', 'moved', 'a webui msgId → {cliUuid, id, ran}: the copy\'s card id moves, so a copy still unclaimed is claimed after the re-key', (x, from, to) => { if (x instanceof Map) for (const v of x.values()) FIELD('id')(v, from, to); }),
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
  row('mm', '_initMsgId', 'cannot', 'the INIT card\'s id'),
  row('mm', '_rcOffers', 'cannot', 'the open reset-credit offers: the hub\'s own cards'),
  row('mm', '_lookBack', 'cannot', 'a seed\'s look-back cards: file records above the stamp, keyed by their own records'),
  row('mm', '_outcomeDriftStash', 'cannot', 'a rebuild\'s pending drift notes (no live card)'),
  row('mm', '_asksSig', 'cannot', 'the open asks\' signature (tool cards\' asks)'),
  row('mm', '_unknownCarded', 'cannot', 'the last unknown record carded whole: a raw record'),
  row('mm', '_initFrame', 'cannot', 'the init frame: a raw record'),
  row('mm', '_lastInitPrint', 'cannot', 'the init frame\'s print'),
  row('mm', '_currentRk', 'cannot', 'the record key of the record being converted: set inside one record\'s conversion only'),
  row('mm', '_currentUuid', 'cannot', 'the uuid of the record being converted'),
  row('mm', '_currentLine', 'cannot', 'the file line of the record being converted'),
  row('mm', '_currentTs', 'cannot', 'the time of the record being converted'),
  row('mm', '_peerMsgIds', 'stable', 'peer notes\' own msg_ids, never a card id'),
  row('mm', '_queuedMsgIds', 'stable', 'webui msgIds (the bubbles wearing a queued chip)'),
  row('mm', '_cliPlaced', 'stable', 'webui msgIds the CLI\'s record placed'),
  row('mm', '_acts', 'stable', 'webui msgId → the count of acts on it'),
  row('mm', '_queue', 'stable', 'the wrapper\'s queue rows, by webui msgId'),
  row('mm', '_putbackToasted', 'stable', 'put-back drop ids'),
  row('mm', '_askedAt', 'stable', 'helper asks by their request id'),
  row('mm', '_askStash', 'stable', 'control requests by their request id'),
  row('mm', '_helperOrphans', 'stable', 'helper asks by their request id'),
  row('mm', '_rewindAnswers', 'stable', 'rewind request ids'),
  row('mm', '_notifKeys', 'stable', 'a harness notice\'s key → its turn'),
  row('mm', '_writesLostSeen', 'stable', 'record uuids'),
  row('mm', '_fedUuids', 'stable', 'record uuids'),
  row('mm', '_turnUuids', 'stable', 'record uuids (the init\'s user_message_uuids)'),
  row('mm', '_farCuts', 'stable', 'far cuts by their anchor record'),
  row('mm', '_pendingRowCut', 'stable', 'a rewind cut by its record uuids'),
  row('mm', '_harnessTasks', 'stable', 'harness tasks by their task id'),
  row('mm', '_pendingTaskCreates', 'stable', 'TaskCreate calls by their tool_use id'),
  row('mm', '_addedKinds', 'stable', 'record kinds → a count'),
  row('mm', '_bgTasks', 'stable', 'background task levels'),
  row('mm', '_ledger', 'stable', 'the pass\'s mint ledger (src/history-pass.js): ids as MINTED — a re-key mints nothing, and the CLI\'s own record of a stamped prompt is drawn by _cliUserUuids (moved above), never minted again'),
  row('mm', '_noteFold', 'cannot', 'the pass\'s fold note: a function (its folds are hook and safety-stop cards)'),
  row('mm', 'recordsFromStart', 'cannot', BOOL),
  row('mm', 'derivedArtifacts', 'cannot', 'a rebuild\'s artifact rows (tool ops)'),
  row('mm', 'artifactSlab', 'cannot', 'a rebuild\'s slab bounds (lines)'),
  row('mm', '_goalState', 'cannot', 'the goal\'s condition'),
  row('mm', '_cost', 'cannot', 'the cost reading'),
  row('mm', '_costSeek', 'cannot', 'the cost reading\'s key'),
  row('mm', '_settling', 'cannot', 'a settle window ({until, hook})'),
  row('mm', '_queueVerbs', 'cannot', 'the queue\'s verb list'),
  row('mm', '_lastServedModel', 'cannot', 'a model name'),
  row('mm', 'listeners', 'cannot', 'functions'),
  row('mm', 'recordTable', 'cannot', 'the record table\'s functions'),
  row('mm', 'sessionId', 'cannot', 'the conversation\'s own id (every card\'s prefix)'),
  row('mm', 'harnessLabel', 'cannot', 'the harness\'s words'),
  row('mm', '_placeTx', 'cannot', 'the conversation\'s thread id'),
  ...['seq', 'turnIndex', 'fedChars', '_floatSeqN', '_handOrder', '_asksVer', '_replayAt', '_permOps'].map((n) => row('mm', n, 'cannot', NUM)),
  ...['_live', '_subView', '_farResults', '_queuePublished', '_turnLive', '_turnStartPending', '_streamAbove'].map((n) => row('mm', n, 'cannot', BOOL)),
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
  // ── the stores outside the conversation ──
  row('store', 'search index rows', 'moved', 'the search index keeps a typed message\'s row under its record key (mid): the re-key hands the index its moves (src/server/search-index.js noteRekeys), and the next flush moves each row in the index\'s own worker (rekeyMessages; a row of the new key already standing: the old one dropped); a move that fails falls to «drop the row and send the card again» at the next flush — a hit never names an id no card holds for longer than one flush (主开发 r11038 S1 / r11060 (a))'),
  row('store', 'a page\'s id on its way to a hub door', 'not-moved', 'a rewind press or confirm (src/server/rewind-requests.js, rewind-files-door.js) carries the id the page held when it was sent: sent before the page took the `lines` op, it names the old id (target-not-found) — no alias (r10702 (b))'),
  row('store', 'the read mark', 'stable', 'the page\'s unread line is by position and time, never kept on the hub by a card id'),
  row('store', 'a For-you quote', 'stable', 'a tray answer\'s quote names its ITEM\'s id (src/artifacts.js quotedOps), never a card\'s'),
  row('store', 'a bookmark', 'cannot', 'bookmarks.json keeps folders (paths), never a card'),
  row('store', 'a message\'s meta row', 'cannot', 'a billing row is by its request id (an agent\'s message): a typed message has none'),
  row('store', 'an artifact row', 'cannot', 'its lastId is the op that moved it (a tool call\'s own id), never a typed message\'s'),
  row('store', 'the rewind\'s kept-lines record', 'not-moved', 'a line a files rewind kept (src/server/rewind-kept-door.js) is keyed by its PRESS; it keeps the card\'s id (msgId, from the page\'s ask) seven days and is sent to every page, but NO reader reads that id today — the line\'s words read the message\'s time (msgAt) — so a stale id is met by no person; not moved (a write to the conversation\'s kept record)'),
  row('store', 'a draft', 'stable', 'drafts.json keeps the composer\'s text by its window, never a card id'),
];
let deps = { serverSetting: null };
/** wired once by src/ws-handler.js (the Settings row read live) */
function wire({ serverSetting } = {}) { deps = { serverSetting: typeof serverSetting === 'function' ? serverSetting : null }; }
/** THE RE-KEY's SWITCH (主开发 r10970 B1): while any row of the census is 'not-moved', the re-key waits behind history.rangeCards (off by
 *  default; read as the route and the attach read it) — a typed message keeps its hash id and learns no line (today's behaviour) */
function rekeyOn(holders = REKEY_HOLDERS) {
  if (!holders.some((r) => r.word === 'not-moved')) return true;
  try { return require('../transcript-service.js').rangeCardsOn(deps.serverSetting); } catch { return false; }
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

/** ONE PLACING of a live conversation's cards (async; the walk and the parse in the fold worker). `ids`: at need, the cards a jump
 *  meets (else every card with no line, newest first). → { placed, rekeyed, said } — `said` names why nothing was placed */
async function place(session, { ids = null, prefix = null } = {}) {
  const mm = session && session._normalizer;
  if (!mm || !Array.isArray(mm.messages)) return { placed: 0, rekeyed: 0, said: 'no-cards' };
  if (session.host) return { placed: 0, rekeyed: 0, said: 'paired-machine' };
  let cardUuid = false;
  try { cardUuid = require('../harnesses').get(session.backend || 'claude')?.Normalizer?.CARD_UUID === true; } catch { cardUuid = false; }
  if (!cardUuid) return { placed: 0, rekeyed: 0, said: 'harness' };
  const stamp = session._residentStart && Number.isFinite(session._residentStart.byte) && session._residentStart.ino != null ? session._residentStart : null;
  const bsid = session.backendSessionId || session.claudeSessionId || null;
  if (!stamp || !bsid) return { placed: 0, rekeyed: 0, said: 'no-stamp' };
  const fp = require('../session-store.js').knownPathOf(bsid, session.cwd || '');
  if (!fp) return { placed: 0, rekeyed: 0, said: 'no-file' };
  const owed = owedIds(mm), want = ids ? new Set(ids) : null, asks = [], rekeyGo = rekeyOn();
  let top = -1;
  for (const m of mm.messages) if (m && Number.isFinite(m.srcLine) && m.srcLine > top) top = m.srcLine;
  for (let i = mm.messages.length - 1; i >= 0 && asks.length < KEYS_MAX; i--) {
    const m = mm.messages[i];
    if (!m || owed.has(m.id) || (want && !want.has(m.id))) continue;
    const a = askOf(m);
    if (a && a.rekey && !rekeyGo) continue;   // 主开发 r10970 B1: a typed message is asked only when its re-key may run (rekeyOn) — else it keeps its id and no line: today's
    if (a) asks.push({ ...a, id: m.id });
  }
  if (!asks.length) return { placed: 0, rekeyed: 0, said: 'nothing-to-place' };
  // the walk's start: past the highest line a card holds (a turn's end), else the stamp — at need from the stamp (a card the earlier
  // walks could not place may lie anywhere in the resident)
  const q = { kind: 'keysAt', ino: stamp.ino, keys: asks.map(({ k, v, b }) => (b ? { k, v, b } : { k, v })) };
  if (!want && top >= 0) q.from = top + 1; else q.fromByte = stamp.byte;
  let ans = null;
  try { ans = await require('../adapters/codex.js').transcriptFoldsAsync(fp, 'claude', q); } catch { ans = null; }
  if (!ans) return { placed: 0, rekeyed: 0, said: 'not-read' };
  if (ans.moved) return { placed: 0, rekeyed: 0, said: 'file-moved' };
  const pre = prefix || mm.sessionId || null, lines = {}, rekeys = [];
  const owedNow = owedIds(mm);   // 主开发 r10970 B4: the owed set taken ONCE after the wait (an ask opened meanwhile is in it), never once a line
  const rekeyStill = !asks.some((a) => a.rekey) || rekeyOn();   // 主开发 r11038 S5: the switch READ AGAIN after the wait — turned off meanwhile, a re-key ask places nothing
  for (const [i, line] of Object.entries(ans.lines || {})) {
    const a = asks[Number(i)], card = a && mm.messageIndex && mm.messageIndex.get(a.id);
    if (!card || Number.isFinite(card.srcLine) || owedNow.has(card.id) || !Number.isInteger(line)) continue;   // it moved, is owed now or was placed meanwhile
    if (a.rekey && !rekeyStill) continue;   // S5: the switch went off during the walk — the typed message keeps its id and no line (today's)
    card.srcLine = line;
    let id = card.id;
    if (a.rekey && pre) { const to = `${pre}:u:${a.v}`; if (rekeyCard(mm, id, to, session)) { rekeys.push({ from: id, to }); id = to; } }
    lines[id] = line;
  }
  const placed = Object.keys(lines).length;
  if (placed && typeof mm._emit === 'function') mm._emit({ op: 'lines', lines, ...(rekeys.length ? { rekeys } : {}) });
  if (rekeys.length) { try { require('./search-index.js').noteRekeys(session, rekeys); } catch { } }   // 主开发 r11038 S1: the search index's kept row moves with its card
  return { placed, rekeyed: rekeys.length, said: placed ? null : 'none-held', lines, rekeys };
}

/** THE HUB's AT-NEED PLACING of NAMED cards (E7 step three, 主开发 r10702 (a)): the same placing as the turn's end for the cards `ids` names
 *  (16 at most), walked from the resident's stamp → `{ lines: {<asked id>: {id, line}}, said }` — `id` the card's id after a re-key; an id
 *  it could not place is absent. NOT MOUNTED (主开发 r10970 B2): no route asks it until step four gives it an asker — a held card keeps the
 *  index road today. Mounted, it is a WRITE (it re-keys and broadcasts): a POST behind the same-origin verdict, one in flight a
 *  conversation, and a bound on its walks. Its legs: test-card-lines section 6 */
async function placeNamed(session, ids) {
  const want = (Array.isArray(ids) ? ids : []).filter((x) => typeof x === 'string' && x).slice(0, 16);
  if (!session || !want.length) return { lines: {}, said: session ? 'no-ids' : 'no-session' };
  let r = null;
  try { r = await place(session, { ids: want }); } catch { r = { said: 'not-read', rekeys: [] }; }
  const moved = new Map((r && Array.isArray(r.rekeys) ? r.rekeys : []).map((x) => [x.from, x.to]));
  const mm = session._normalizer, lines = {};
  for (const id of want) {
    const now = moved.get(id) || id, card = mm && mm.messageIndex ? mm.messageIndex.get(now) : null;
    if (card && Number.isInteger(card.srcLine)) lines[id] = { id: now, line: card.srcLine };
  }
  return { lines, said: (r && r.said) || null };
}

/** THE TURN's END (the parse's `result`, the device feed's twin): one placing, fire-and-forget — never awaited by the stream */
const inFlight = new WeakSet();
function turnEnded(session) {
  if (!session || inFlight.has(session)) return;
  inFlight.add(session);
  place(session).catch(() => null).finally(() => inFlight.delete(session));
}

module.exports = { place, placeNamed, turnEnded, wire, rekeyOn, askOf, kindOf, keyPartOf, blockOf, rekeyCard, owedIds, REKEY_HOLDERS, KEYS_MAX, HEAD };
