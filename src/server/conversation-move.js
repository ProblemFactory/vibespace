'use strict';
// THE MOVE A PERSON PRESSES — ITS JUDGE (row B-4373 step two, slice 1a; 主开发 r10991 / r10992 / r10995 / r10996 / r11011 / r11084 / r11128):
// ONE STOPPED conversation of an account-bound harness (Antigravity) moved from the account whose store holds it to another signed-in account
// of the same harness on this instance, by its own items (data/bin/agy-handover.js renames, never copies). ONE press = ONE call of move():
//   1. a RUNNING conversation is refused first (r10992 Q4); a 'moving' row no running move holds is SETTLED by this press (r11084);
//   2. the source is the account the hub names for it (routes/sessions heldAccountOfNow — the holder record first, r10995 (a)); the target
//      another named account of the same harness, signed in (its sign-in file STAT'ed, never read), carrying the product's mark — a pool or
//      an account of another kind refused by its own cause (r11128 R6);
//   3. THE CHECK BEFORE THE ROW (r11128 M1): the child's whole check (the set, both stores) answers before anything is written — a refusal
//      writes no row and says where it stands;
//   4. a usage read of the SOURCE running ⇒ the move WAITS for it inside the read door's own bound (r10992 Q3);
//   5. the 'moving' row DURABLE (law 2), the target read AGAIN (r11128 R4), the live / in-flight check again, then the child's MOVE;
//   6. EVERY ANSWER OF THE CHILD HAS ONE PLACE IN THE CLOSED TABLE below (r11128 M2): the row after it, the words, what the next press does.
// Nothing spawns a conversation, nothing is sent to one. THE MACHINE's OWN LOGIN (r10992 Q1) is refused by name in 1a (slice 1b's).
// A USAGE READ UNDER AN ACCOUNT's ROOT (cli-usage-door: the CLI with `-p /usage`, no conversation named) writes its own new conversation and the
// shared index, never another conversation's database or brain by name — so only a move that RUNS (its items renamed under both roots at
// that moment) holds the two accounts' usage reads (runningWith); an unfinished row does not (r11128 M4). The REMOVAL of an account a moving
// row names is held (its files may stand under it), and only that (removalFenceOf).
// THE SECOND MOVE (主开发 r11244 / r11246): a conversation moved WHOLE can be moved whole again. Its row's `set` (what its last landing
// carried) is handed to the child as `carried` — the receiving folder's index lists a moved-in sub-agent only once a run there reached it
// (M8) — and the child takes a member that index lacks from it (data/bin/agy-handover.js walk()). A member's own id answers its parent's
// row (conversation-holders rowOf, D7): it is never moved alone; every member is tested live with its parent (D8); every refusal of the
// walk says what stands, so a FINISH refusal no press clears says so (D1, FINISH_WORDS).
const fs = require('fs');
const path = require('path');

const CHILD = path.join(__dirname, '..', '..', 'data', 'bin', 'agy-handover.js');
const CHILD_MS = 30000;             // the child's bound (its gate waits ≤ 8 s; a large rename is one call)
const GATE_WAIT_MS = 8000;          // the child's wait for the last wrapper and CLI to be gone (r10991)
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MACHINE_LOGIN = 'subscription';

/** THE WORDS (the page says them in the reader's language: en / zh / ja carry the same keys). `{from}` / `{to}` = the accounts' names. */
const WORDS = Object.freeze({
  moved: 'Now on {to}.',
  stays: 'It stays on {from}.',
  'not-movable': 'Only an Antigravity conversation can be moved between accounts.',
  'not-an-id': 'That is not a conversation id.',
  'source-unknown': 'Which account holds this conversation cannot be told, so it was not moved.',
  'same-account': 'It is already on {to}.',
  'target-unknown': 'That account is not one of this instance\'s Antigravity accounts.',
  'target-signed-out': '{to} is not signed in.',
  'target-pooled': '{to} is a pool, not an account that holds conversations.',
  'target-other-kind': '{to} is not an Antigravity account.',
  running: 'It is running — stop it, then move it.',
  'side-file-unproven': 'Its last start left no record of its program, so it cannot be proven stopped.',
  'usage-read-running': 'A usage reading of {from} is running and did not end in time — try again in a minute.',
  'move-in-progress': 'A move of it is already in progress.',
  'side-file': 'A file beside its database is left from its last run. Resume it on {from} and end it without sending anything, then move it.',
  'index-not-read': 'Its folder\'s index cannot be read, so its sub-agents cannot be told.',
  'index-absent': '{from} has no index of its conversations yet, so its sub-agents cannot be told. Once it has one, press Switch billing again.',   // r11246 D5: absent, never «cannot be read»; r11328 (c): the press that finishes it
  'index-busy': 'Its folder\'s index could not be read just now, so its sub-agents cannot be told. Try again in a minute.',   // r11328 (a): the moment's own failure
  'link': 'A folder or file of this conversation is a link, so VibeSpace does not move it.',   // r11328 5: refused before anything reads through it
  'store-link-from': 'A folder of {from}\'s Antigravity files is a link, so VibeSpace does not move conversations from it.',   // r11423 R2 (a): the ACCOUNT's folder
  'store-link-to': 'A folder of {to}\'s Antigravity files is a link, so VibeSpace does not move conversations to it.',   // r11423 R2 (a)
  'history-folder-blocked': 'A folder of its history cannot be read, so it cannot be moved whole.',   // r11423 R2 (c): the brain folder itself, not «a record of its sub-agents»
  // r11246 D9: what stands, and no promise past what was measured (the receiving index lists a sub-agent once a run there REACHED it — M8)
  'sub-agent-not-indexed': 'A sub-agent its history names is neither in {from}\'s index nor one its last move carried, so it cannot be moved whole.',
  'sub-agent-record-differs': 'Its history names a sub-agent whose own record gives another id, so it cannot be moved whole.',   // r11246 D4
  'sub-agent-record-unread': 'A record of its sub-agents in its history cannot be read, so it cannot be moved whole.',   // r11322 F2: stands until the program's files change
  'sub-agent-list-failed': 'The list of its sub-agents could not be read just now. Try again in a minute.',   // r11322 F2: the system's own failure of that moment; r11328 (d): no «not moved» beside «cut partway»
  'member-own-conversation': 'Its folder\'s index lists one of its sub-agents as a conversation of its own, so it cannot be moved whole.',   // r11246 D6
  'member-under-other': 'Its folder\'s index lists one of its sub-agents under another conversation, so it cannot be moved whole.',   // r11246 D6
  'member-running': 'A sub-agent of it is running as a conversation of its own — stop it, then move it.',   // r11246 D8
  'program-alive': 'The program of its last run is still alive, so it was not moved. Move it once that program has ended.',   // r11246 D8: the child's gate on a stopped row
  'too-many-children': 'It has more sub-agents than one move carries.',
  'children-too-deep': 'Its sub-agents nest deeper than one move carries.',
  'is-sub-agent': 'This is a sub-agent of «{parent}»: move that conversation, and it comes along.',
  'is-sub-agent-untitled': 'This is a sub-agent of another conversation: move that conversation, and it comes along.',   // its parent has no title: a person never reads its id (test-channel-names)
  'different-storage': 'The two accounts keep their files on different storage, so nothing was moved.',
  'sign-in-unknown': 'Whether {to} is signed in could not be read just now, so nothing was moved. Try again in a minute.',   // r11633 M1
  'other-machine': 'This conversation is held on another machine, so it is not moved from this one.',   // r11633 A2
  'home-unknown': 'This machine\'s home folder could not be named, so nothing moves to or from its own login.',   // r11633 A5
  'no-root-from': 'The home folder of {from} is missing or is not a plain folder, so VibeSpace does not move conversations from it.',   // r11633 A1
  'no-root-to': 'The home folder of {to} is missing or is not a plain folder, so VibeSpace does not move conversations to it.',
  'no-root-own': 'This machine\'s home folder is missing or is not a plain folder, so VibeSpace does not move conversations to or from its own login.',
  'store-link-own': 'This machine\'s own login keeps its Antigravity files behind a link, so VibeSpace does not move conversations to or from it.',
  'no-store': 'One of the two accounts holds no Antigravity files yet, so nothing was moved.',
  'no-store-own': 'This machine\'s own login holds no Antigravity conversations yet, so nothing moves to or from it until Antigravity has run one there.',
  'storage-apart': 'This machine\'s own login keeps its files on other storage than VibeSpace\'s accounts, so conversations are not moved between them here.',   // slice 1b: THE ONE SENTENCE (resume-account-bar apartStorageText)
  'target-holds': '{to} already holds files of this conversation.',
  'no-database': '{from} holds no database of this conversation.',
  'not-durable': 'The record of the move could not be written, so nothing was moved.',
  'back-not-durable': 'Nothing of it was moved, but the record of the move could not be written, so it cannot be resumed yet. Press Switch billing again to settle it.',   // r11177 K2
  'finish-held': 'The move was cut partway and cannot be finished yet. Press Switch billing again later; until it is finished it cannot be resumed.',   // r11177 K5: the cell «FINISH, a refusal, under this»
  'finish-running': 'The program of its last run is still alive, so the move that was cut cannot be finished yet. Press Switch billing again once it has ended.',   // r11177 K5 / r11246 D8: names what runs (a stopped row offers no Stop)
  'finish-member-running': 'A sub-agent of it is running as a conversation of its own, so the move that was cut cannot be finished yet. Stop it, then press Switch billing again.',   // r11246 D8
  // r11246 D1: the walk's refusals no press clears (its sub-agents cannot be told or carried whole now), under an act of this move
  'finish-members': 'The move was cut partway, and its sub-agents cannot be moved whole now, so it cannot be finished. Part of it stands on {to}; it stays unfinished.',
  // r11322 F2: the same codes where what stands under the target is NOT known (a walk that did not finish, F1): no «press again» for them
  'finish-stays': 'The move that was cut stays unfinished; until it is finished it cannot be resumed.',
  'finish-index-absent': '{from} has no index of its conversations yet, so the move that was cut cannot be finished now. Part of it stands on {to}; once {from} has one, press Switch billing again.',   // r11328 (c)
  'finish-link': 'A folder or file of it is a link, so the move that was cut cannot be finished. It stays unfinished.',   // r11328 5; r11423 R2 (b): true in both FINISH cells
  'finish-history': 'A folder of its history cannot be read, so the move that was cut cannot be finished. It stays unfinished.',   // r11423 R2 (c)
  // r11205 N3: the codes no later press can clear (nothing of VibeSpace clears them while the row moves) — what stands, cleared by hand
  'finish-side-file': 'A file beside its database is left from a run of its program, so the move that was cut cannot be finished. It stays unfinished while that file is there.',   // r11214 P2: it is the vendor database's own journal — never «remove it by hand»
  'finish-sub-agent': 'Its folder\'s index now names it a sub-agent of another conversation, so the move that was cut cannot be finished. Part of it stands on {to}; it stays unfinished.',   // r11246: no hand act on the vendor's files
  'finish-storage': 'The two accounts now keep their files on different storage, so the move that was cut cannot be finished. It stays unfinished until they share one storage again.',
  'settled-meanwhile': 'Another press settled this move meanwhile: it is on {on} now.',   // r11205 N5: a going back that found the row settled
  unfinished: 'The move was cut partway. Press Switch billing again to finish it; until then it cannot be resumed.',
  stuck: '{from} and {to} each hold part of this conversation as two copies, so nothing was moved. VibeSpace moves neither copy; it stays unfinished while both stand.',   // round w50fef4e6: never «remove a copy» (either may hold data)
  'settled-back': 'The move that was cut is undone.',
  'finished-first': 'An unfinished move to {to} was settled first — press again to move it to {named}.',
  failed: 'The move did not happen.',
});
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/** THE CLOSED TABLE (主开发 r11128 M2), AS DATA — every answer of the child has ONE place: [mode, answer, under] → the row after, the words, what
 *  the next press does. `answer` = the child's code, 'moved' (ok), or 'silent' (no answer: not started, past its bound, killed); `under` = what
 *  stands under the target (the child's own reading): 'none' — nothing of it · 'this' — only this move's own acts · 'other' — something this
 *  move's order never leaves (two copies, a foreign split) · 'unknown' — not read (a check that failed before the set was told).
 *  row: 'none' (nothing written: CHECK) · 'back' (held on the source again, said) · 'moving' (an act of THIS move stands, or the outcome is not
 *  known) · 'held' (landed on the target). The FIRST matching line rules; '*' matches any. NO LINE KEEPS A ROW 'moving' UNLESS AN ACT OF THIS
 *  MOVE STANDS OR THE OUTCOME IS NOT KNOWN. */
const TABLE = Object.freeze([
  //  mode      answer          under      row       words              the next press
  ['CHECK', 'ok', '*', 'go', null, 'the move goes on: the row is written, then MOVE'],
  ['CHECK', '*', '*', 'none', 'code', 'nothing was written; the same press again once its cause is gone'],
  ['MOVE', 'moved', '*', 'held', 'moved', 'none: it is on the target (resume it there)'],
  ['MOVE', 'silent', '*', 'moving', 'unfinished', 'settles it by FINISH (forward if an act stands, else back)'],
  ['MOVE', '*', 'this', 'moving', 'unfinished', 'settles it by FINISH (an act of this move stands)'],
  ['MOVE', '*', '*', 'back', 'code', 'a new move (nothing of this one stands)'],
  ['FINISH', 'moved', '*', 'held', 'moved', 'none: it is on the target'],
  ['FINISH', 'not-started', 'none', 'back', 'settled-back', 'a new move (nothing of the cut one stood)'],
  ['FINISH', 'silent', '*', 'moving', 'unfinished', 'FINISH again'],
  ['FINISH', 'two-copies', 'this', 'moving', 'stuck', 'FINISH again — refused the same way while both copies stand (VibeSpace moves neither)'],
  ['FINISH', 'two-copies', '*', 'back', 'target-holds', 'a new move, refused by its check while the copy stands'],
  ['FINISH', '*', 'this', 'moving', 'finish-held', 'FINISH again once its cause is gone'],   // r11177 K5: ONE true sentence (a code's own remedy may be one the moving row forbids)
  ['FINISH', '*', 'unknown', 'moving', 'code+unfinished', 'FINISH again once its cause is gone'],
  ['FINISH', '*', '*', 'back', 'code', 'a new move (nothing of the cut one stood)'],
]);
function outcomeOf(mode, r) {
  const answer = !r ? 'silent' : r.ok && mode === 'CHECK' ? 'ok' : r.ok && r.moved ? 'moved' : String(r.code || 'failed');
  const under = !r ? 'unknown' : ['none', 'this', 'other', 'unknown'].includes(r.under) ? r.under : 'unknown';
  const line = TABLE.find(([m, a, u]) => m === mode && (a === '*' || a === answer) && (u === '*' || u === under));
  return { answer, under, row: line[3], words: line[4], next: line[5] };
}

function create({ dataDir, accounts, activeSessions, harnessOf = (id) => require('../harnesses').get(id),
  holders = () => require('./conversation-holders.js').shared(),
  heldNow = (backend, id) => require('../routes/sessions').heldAccountOfNow(backend, id),
  titleOf = (backend, id) => require('../routes/sessions').heldTitleOf(backend, id),   // r11328 4: a conversation's title from the list's rows
  inFlight = (backend, id) => require('../ws-create.js').resumeInFlight(backend, id),
  keptOf = (key) => require('./boot-restore.js').keptRecordOf(key),
  follow = (key, to) => require('./boot-restore.js').followHolder(key, to),
  usageDoor = null, usageBoundMs = null,   // the wait for a running read: the read door's own bound (TIMEOUT_MS) unless a suite names a shorter one
  run = (bin, args, opts) => require('./child-starter').childStarter().run(bin, args, opts),
  readJson = async (f) => { try { return JSON.parse(await fs.promises.readFile(f, 'utf8')); } catch (e) { return e && e.code === 'ENOENT' ? undefined : null; } },
  stat = null,   // slice 1b follow (r11633 M1): a stat through the FILE DOOR with its deadline (SafeFs, the storage fact's own road) unless a suite names one
  safeFs = null, statBoundMs = 5000,
  homeDir = null,   // slice 1b: the machine's own login's root (the hub's home — the harness's sharedHome) unless a suite names a stand-in
  log = console } = {}) {
  if (!dataDir) throw new Error('conversation-move: dataDir is required');
  // r11633 M1: the sign-in file of a target (named or the machine's own login) is STAT'ed through the file door with its deadline,
  // and the judge bounds it itself (a door that never answers never holds a press): ABSENT alone is «not signed in»; a deadline or
  // any other error is its own refusal by name (sign-in-unknown), nothing begun, no row
  let ownDoor = null;
  const door = () => (typeof safeFs === 'function' ? safeFs() : safeFs) || ownDoor || (ownDoor = new (require('../safe-fs.js').SafeFs)({ poolSize: 1, name: 'move-door' }));
  const viaDoor = (op, payload) => door().call(op, payload, { timeoutMs: statBoundMs });
  const bounded = (pr) => { let t = null; return Promise.race([Promise.resolve(pr), new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error('past its bound'), { code: 'ETIMEDOUT' })), statBoundMs + 250); if (t.unref) t.unref(); })]).finally(() => clearTimeout(t)); };
  const statOf = (f) => bounded(stat ? stat(f) : viaDoor('stat', { path: f }));
  const signedInCause = async (f) => { try { await statOf(f); return null; } catch (e) { return e && e.code === 'ENOENT' ? 'target-signed-out' : 'sign-in-unknown'; } };
  const running = new Map();   // '<backend>:<id>' → { from, to } while a move of it RUNS in this hub (a press, or the start's recovery — r11128 R1); cleared in a finally
  const stuckSaid = new Set();   // M4: a row no press can settle is said in the journal ONCE
  const nameOf = (id) => { if (id === MACHINE_LOGIN) return 'this machine\'s login'; let a = null; try { a = accounts && accounts.get(id); } catch { a = null; } return (a && a.name) || id; };
  const partsOf = (key, P, code) => {
    if (key === 'code') return [{ key: WORDS[code] || WORDS.failed, params: P }, ...(P.from && code !== 'same-account' && code !== 'move-in-progress' && code !== 'running' ? [{ key: WORDS.stays, params: P }] : [])];
    if (key === 'code+unfinished' && UNKNOWN_WORDS[code]) return [{ key: WORDS[UNKNOWN_WORDS[code]], params: P }];   // r11423 R2 (b): FINISH's own sentence where part may have moved
    if (key === 'code+unfinished') return [...(WORDS[code] ? [{ key: WORDS[code], params: P }] : []), { key: WORDS[NO_PRESS.has(code) ? 'finish-stays' : 'unfinished'], params: P }];   // r11322 F2
    if (key === 'settled-back') return [{ key: WORDS['settled-back'], params: P }, { key: WORDS.stays, params: P }];
    if (key === 'target-holds') return [{ key: WORDS['target-holds'], params: P }, { key: WORDS.stays, params: P }];
    // r11635: the machine's own end that STANDS (a store behind a link, a home that cannot be used, no store yet) — its own sentence and «stays
    // unfinished», never «press again» in the «this» cell either (no press clears it)
    if (key === 'finish-held' && OWN_STANDING.has(code)) return [{ key: WORDS[code], params: P }, { key: WORDS['finish-stays'], params: P }];
    if (key === 'finish-held') return [{ key: WORDS[FINISH_WORDS[code] || 'finish-held'], params: P }];   // r11205 N3
    return [{ key: WORDS[key] || WORDS.failed, params: P }];
  };
  /** the FINISH cell «a refusal, under this» (r11177 K5): a code with its own true sentence; the codes no press clears say so (r11205 N3,
   *  r11246 D1 — the walk's refusals now reach this cell: every one of them says what stands) */
  const OWN_STANDING = new Set(['store-link-own', 'no-root-own', 'no-store-own']);   // r11635: the own end's standing refusals (also in NO_PRESS)
  const FINISH_WORDS = { running: 'finish-running', 'side-file': 'finish-side-file', 'is-sub-agent': 'finish-sub-agent', 'different-storage': 'finish-storage',
    'index-absent': 'finish-index-absent', link: 'finish-link', 'history-folder-blocked': 'finish-history',   // r11328 (c), 5 — index-busy keeps the cell's own «press again later» (a)
    ...Object.fromEntries(['index-not-read', 'sub-agent-not-indexed', 'sub-agent-record-differs', 'sub-agent-record-unread', 'member-own-conversation', 'member-under-other', 'too-many-children', 'children-too-deep'].map((c) => [c, 'finish-members'])) };
  /** r11322 F2: the walk's codes NO PRESS CLEARS (they stand until the vendor's files or index change, and no resume runs while the row moves) —
   *  never told «press again» in any cell; r11328 (a): index-not-read is now the index that STANDS unreadable — index-busy and
   *  sub-agent-list-failed are the moment's own failures and keep it; index-absent's own sentence names its press (c) */
  const UNKNOWN_WORDS = { link: 'finish-link', 'history-folder-blocked': 'finish-history' };   // r11423 R2 (b): FINISH's own sentence in its «unknown» cell
  const NO_PRESS = new Set(['index-absent', 'index-not-read', 'link', 'store-link-from', 'store-link-to', 'store-link-own', 'no-root-own', 'no-root-from', 'no-root-to', 'no-store-own', 'history-folder-blocked', 'sub-agent-not-indexed', 'sub-agent-record-differs', 'sub-agent-record-unread', 'member-own-conversation', 'member-under-other', 'too-many-children', 'children-too-deep']);
  /** r11423 R2 (a): the words' code of a child's answer — a store folder that is a link is named by ITS account (from or to) */
  // r11633 A1 / A3: the words of a child's answer know BOTH ends — a refusal at the machine's own login's end says its own sentence (a store
  // behind a link, no store yet, a home that cannot be used), and other storage between the machine's login and a named account says
  // THE ONE SENTENCE at the second check too; in a FINISH cell (`finish`) the code stays the cell's own but for those ends' words
  const wordsOf = (r, from = null, to = null, finish = false) => {
    if (!r) return r;
    const c = r.code, ownEnd = (end) => (end === 'to' ? to : from) === MACHINE_LOGIN, anyOwn = from === MACHINE_LOGIN || to === MACHINE_LOGIN;
    if (c === 'store-link') return ownEnd(r.end) ? 'store-link-own' : r.end === 'to' ? 'store-link-to' : 'store-link-from';
    if (c === 'no-root') return ownEnd(r.end) ? 'no-root-own' : r.end === 'to' ? 'no-root-to' : 'no-root-from';
    if (c === 'no-store') return anyOwn ? 'no-store-own' : 'no-store';
    if (finish) return c;
    if (c === 'different-storage' && anyOwn) return 'storage-apart';
    return c === 'running' ? 'program-alive' : c;
  };
  const answerOf = (ok, code, parts, extra = {}) => ({ ok, code, said: parts.map((x) => fill(x.key, x.params)).join(' '), parts, ...extra });
  /** a refusal before the child is asked (no row written): its words and «It stays on …» */
  const refuse = (code, p = {}, extra = {}) => answerOf(false, code, partsOf('code', p, code), extra);
  const liveOf = (backend, id) => { for (const [, s] of activeSessions || []) if (s && (s.backend || 'claude') === backend && !s.host && s.backendSessionId === id) return true; return false; };
  /** a named account's root under this hub (the harness's own folder of account homes) + its mark → { root, mark } | null */
  /** the machine's own login's home: absolute, and not the file system's root (r11633 A6) — else none (its own word, home-unknown) */
  const homeOf = (h) => { const home = homeDir || (h && h.creds && typeof h.creds.sharedHome === 'function' ? h.creds.sharedHome() : null);
    return typeof home === 'string' && home && path.isAbsolute(home) && path.resolve(home) !== path.parse(path.resolve(home)).root ? path.resolve(home) : null; };
  // r11633 A1: a home reached through a link (common on shared machines) is handed to the child as its REAL folder — resolved ONCE a
  // press through the file door with its deadline; not resolved (a deadline, an error): the home as named, and the child says why
  const realHome = new Map();
  async function resolveHome(backend) {
    const home = homeOf(harnessOf(backend));
    if (!home) return;
    try { const r = await bounded(viaDoor('realpath', { path: home })); const real = r && typeof r.path === 'string' ? r.path : (typeof r === 'string' ? r : null); if (real && path.isAbsolute(real)) realHome.set(home, real); } catch { realHome.delete(home); }
  }
  function rootOf(backend, accountId) {
    const h = harnessOf(backend);
    const sub = h && h.creds && h.creds.subsDirName;
    const mark = require('../harnesses/antigravity.js').ACCOUNT_MARK;
    // slice 1b (主开发 r11393 (2)): THE OWN-ROOT ROAD — the machine's own login is a store too: its root is the hub's own home, and it
    // carries no mark (the person's own login, not a home VibeSpace made); the child judges such an end `own` (its store must stand)
    if (String(accountId || '') === MACHINE_LOGIN) {
      const home = homeOf(h);
      return sub && home ? { root: realHome.get(home) || home, mark, own: true } : null;   // r11633 A1: its REAL folder where the home is a link
    }
    if (!sub || !/^[a-z]+-[0-9a-f]{6,32}$/.test(String(accountId || ''))) return null;
    return { root: path.join(dataDir, sub, accountId), mark, own: false };
  }
  /** the target fit for a move (r11128 R6: a pool or an account of another kind by its own cause) → null | a refusal code */
  async function targetCauseOf(backend, target, h) {
    if (target === MACHINE_LOGIN) {   // slice 1b: the machine's own login — signed in when its sign-in file stands (STAT'ed, never read)
      const r = rootOf(backend, target);
      if (!r) return 'home-unknown';   // r11633 A5: its own word for the end it is
      return signedInCause(path.join(r.root, h.creds.authFile));   // r11633 M1
    }
    let ta = null; try { ta = accounts && accounts.get(target); } catch { ta = null; }
    if (!ta) return 'target-unknown';
    if (ta.type === 'pooled' || ta.pooled === true) return 'target-pooled';
    if ((ta.backend || 'claude') !== backend) return 'target-other-kind';
    const r = rootOf(backend, target);
    if (!r) return 'target-unknown';
    return signedInCause(path.join(r.root, h.creds.authFile));   // STAT'ed, never read — r11633 M1: through the door, bounded; absent alone is «not signed in»
  }
  /** the identities of the conversation's last wrapper (its side file) → { wrapper, cli } | { unproven } | { none } */
  async function idsOf(backend, id) {
    let rec = null; try { rec = await keptOf(`${backend}:${id}`); } catch { rec = null; }
    const m = rec && (rec.meta || rec);
    const wid = m && typeof m.webuiSessionId === 'string' && /^[A-Za-z0-9._-]+$/.test(m.webuiSessionId) && !m.webuiSessionId.includes('..') ? m.webuiSessionId : null;
    if (!wid) return { none: true };
    const side = await readJson(path.join(dataDir, 'session-buffers', wid + '.json'));
    if (side === undefined) return { none: true };   // no side file: no wrapper of it is known to this hub
    if (!side || !Number.isInteger(side.pid) || (side.childPid != null && !Number.isInteger(side.childPid))) return { unproven: true };
    const wrapper = { pid: side.pid, start: String(side.pidStart || ''), boot: String(side.pidBoot || '') };
    const cli = Number.isInteger(side.childPid) ? { pid: side.childPid, start: String(side.childStart || ''), boot: String(side.childBoot || '') } : null;
    if (!wrapper.start || (cli && !cli.start)) return { unproven: true };
    return { wrapper, cli };
  }
  async function child(mode, a) {
    let r = null;
    try { r = await run(process.execPath, [CHILD, mode, JSON.stringify(a)], { timeoutMs: CHILD_MS, capture: true, maxBuffer: 64 * 1024, wholeEnv: true, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8' } }); } catch { r = null; }
    const line = r && typeof r.stdout === 'string' ? r.stdout.trim().split('\n').pop() : '';
    let o = null; try { o = line ? JSON.parse(line) : null; } catch { o = null; }
    return o && typeof o === 'object' ? o : null;   // null = no answer (not started, past its bound, killed): what happened is NOT known
  }
  // r11246 D2: `carried` = the set the conversation's last landing recorded (its row's `set`), handed to the child as is; none = no set
  const argsOf = (backend, conv, from, to, ids, carried = null) => {
    const src = rootOf(backend, from), dst = rootOf(backend, to);
    return src && dst ? { id: conv, from: { account: from, root: src.root, own: !!src.own }, to: { account: to, root: dst.root, own: !!dst.own }, mark: src.mark, ids: { wrapper: (ids && ids.wrapper) || null, cli: (ids && ids.cli) || null }, waitMs: GATE_WAIT_MS, ...(Array.isArray(carried) ? { carried } : {}) } : null;
  };
  /** r11246 D8: a member of the set (a sub-agent the move carries) running as a conversation of its own — its files would move under it */
  const liveAny = (backend, ids) => (Array.isArray(ids) ? ids : []).some((m) => liveOf(backend, m) || inFlight(backend, m));
  /** r11205 N5: a going back that answered false — the record NOT written (the row still moving), or ANOTHER writer settled the row
   *  meanwhile (no longer moving): told apart, the row said as it now is → { row, words, on } */
  const backNot = (CH, backend, conv) => { let now = null; try { now = CH.rowOf(backend, conv); } catch { now = null; }
    return now && now.state !== 'moving' ? { row: now.state === 'held' ? 'held' : 'none', words: 'settled-meanwhile', on: now.holder || null } : { row: 'moving', words: 'back-not-durable', on: null }; };
  /** THE TABLE APPLIED to a row (MOVE or FINISH): the row after, said → { o, landed } */
  async function apply(CH, backend, conv, o, r, to) {
    const said = r ? `${r.code || (r.moved ? 'moved' : 'answered')}: ${r.said || ''}`.slice(0, 200) : 'the hand-over gave no answer';
    if (o.row === 'held') {
      // r11244 A: THE LANDING RECORDS WHAT IT CARRIED — the ids the child answered it moved, inside the landing's one write
      if (!(await CH.land(backend, conv, { set: r && Array.isArray(r.ids) ? r.ids : undefined }))) return { o: { ...o, row: 'moving', words: 'unfinished' }, landed: false };   // the landing not on disk: the row stays moving (R2: memory follows the disk)
      try { await follow(`${backend}:${conv}`, to); } catch { }
      return { o, landed: true };
    }
    // r11177 K2 (R2 at the going back): a back whose write did not land leaves the row «moving» in memory and on disk — said as it is
    if (o.row === 'back') { if (!(await CH.back(backend, conv, { said }))) { const b = backNot(CH, backend, conv); return { o: { ...o, row: b.row, words: b.words, on: b.on }, landed: false }; } return { o, landed: false }; }
    if (o.row === 'moving') await CH.sayMoving(backend, conv, said);
    return { o, landed: false };
  }

  /** ONE PRESS. → { ok: true, from, to, said, parts } | { ok: false, code, said, parts }. One move of a conversation at a time in this hub. */
  async function move({ backend, id, to } = {}) {
    const k = `${String(backend || '')}:${String(id || '').toLowerCase()}`;
    if (running.has(k)) return refuse('move-in-progress');
    running.set(k, { from: null, to: null });
    try { return await press(k, { backend, id, to }); } finally { running.delete(k); }
  }
  async function press(k, { backend, id, to } = {}) {
    const h = harnessOf(backend);
    // movable: an account-bound harness whose accounts are HOME roots under the hub (its creds name their folder and sign-in file)
    if (!h || !h.store || h.store.accountBound !== true || !(h.creds && h.creds.subsDirName && h.creds.authFile)) return refuse('not-movable');
    const conv = String(id || '').toLowerCase();
    if (!ID_RE.test(conv)) return refuse('not-an-id');
    const CH = holders();
    if (!CH) return refuse('failed');
    // r10992 Q4: a RUNNING conversation is refused by name FIRST — before the seam is asked (a live conversation has no stopped row there)
    if (liveOf(backend, conv) || inFlight(backend, conv)) return refuse('running');
    // r11084: a 'moving' row NO running move holds (a cut move) is SETTLED by this press, by the row's OWN direction, in this life
    let cut = null; try { cut = CH.rowOf(backend, conv); } catch { cut = null; }
    // r11246 D7: a MEMBER's id answers its parent's row — a sub-agent is never moved alone (its folder's index may not call it one)
    if (cut && cut.memberOf) {   // r11328 4: names its parent by the list's title (never an id; none ⇒ the untitled words)
      let title = ''; try { title = String(titleOf(backend, cut.memberOf) || '').replace(/\s+/g, ' ').trim().slice(0, 80); } catch { title = ''; }
      return answerOf(false, 'is-sub-agent', partsOf('code', { parent: title }, title ? 'is-sub-agent' : 'is-sub-agent-untitled'), { row: 'none' });
    }
    if (cut && cut.state === 'moving') { running.set(k, { from: cut.from, to: cut.to }); return settle(CH, backend, conv, cut, String(to || '')); }
    let held = null; try { held = await heldNow(backend, conv); } catch { held = null; }
    if (held && held.code === 'conversation-moving') return refuse('move-in-progress');
    if (held && held.refuse) return { ok: false, code: held.code || 'source-unknown', said: held.refuse, parts: [{ key: held.refuse, params: held.params || {} }] };
    const from = held && held.accountId ? String(held.accountId) : null;
    if (!from) return refuse('source-unknown');
    const target = String(to || '');
    const P = { from: nameOf(from), to: nameOf(target) };
    if (target === from) return refuse('same-account', P);
    if (held && held.host) return refuse('other-machine', P);   // r11633 A2: the route carries no machine — a row another machine holds is refused here
    if (from === MACHINE_LOGIN || target === MACHINE_LOGIN) await resolveHome(backend);   // r11633 A1
    { const cause = await targetCauseOf(backend, target, h); if (cause) return refuse(cause, P); }
    const ids = await idsOf(backend, conv);
    if (ids.unproven) return refuse('side-file-unproven', P);
    // r11246 D2: the set is handed when THIS row is held on the source the press moves from (row.holder — never row.from or row.to)
    const carried = cut && cut.state === 'held' && cut.holder === from && Array.isArray(cut.set) ? cut.set : null;
    if (liveAny(backend, carried)) return refuse('member-running', P);   // D8: before the check, the row's own set
    const a = argsOf(backend, conv, from, target, ids, carried);
    if (!a) return refuse(from === MACHINE_LOGIN || target === MACHINE_LOGIN ? 'home-unknown' : 'target-unknown', P);   // r11633 A5
    running.set(k, { from, to: target });   // from here no new usage read of either account starts (runningWith)
    // r10992 Q3 / r11177 K9: a usage read of the SOURCE running — wait for it inside the read door's own bound FIRST, then the check: the
    // check reads the folder's index, and a read writing it at that instant would make the check refuse where the person used to wait
    const reading = usageDoor && typeof usageDoor.readingNow === 'function' ? usageDoor.readingNow(from) : null;
    if (reading) {
      const bound = Number.isFinite(usageBoundMs) ? usageBoundMs : (require('./cli-usage-door.js').TIMEOUT_MS || 30000);
      let t = null;
      await Promise.race([Promise.resolve(reading).catch(() => null), new Promise((r) => { t = setTimeout(r, bound); })]);
      clearTimeout(t);
      if (usageDoor.readingNow(from)) return refuse('usage-read-running', P);
    }
    // r11128 M1: THE CHECK BEFORE THE ROW — a refusal here writes nothing and says where it stands
    let checked = [];
    { const r = await child('CHECK', a); const o = outcomeOf('CHECK', r);
      // R7: the parent is named by its TITLE; a parent with none is «another conversation» — a person never reads its id
      const parentTitle = r && r.parent && typeof r.parent.title === 'string' && r.parent.title.trim() ? r.parent.title.trim() : '';
      // slice 1b (r11393 (a)): between the machine's own login and a named account, other storage is said in THE ONE SENTENCE the
      // switcher's line and the held note say (two named accounts apart keep the plain different-storage words)
      const wordsCode = r && r.code === 'is-sub-agent' && !parentTitle ? 'is-sub-agent-untitled' : (r ? wordsOf(r, from, target) : 'failed');
      if (o.row !== 'go') return answerOf(false, (r && r.code) || 'silent', partsOf(o.words, { ...P, parent: parentTitle }, wordsCode), { row: 'none' });
      checked = r && Array.isArray(r.ids) ? r.ids : []; }
    if (liveAny(backend, checked)) return refuse('member-running', P);   // D8: the members the check found, before the row
    // law 2: the 'moving' row on disk BEFORE anything moves (a write that did not land is taken back in memory: r11128 R2)
    const begun = await CH.beginMove(backend, conv, { from, to: target, wrapper: ids.wrapper || null, cli: ids.cli || null, checked });   // r11328 1: the check's members, in the one write
    if (!begun.ok) return refuse(begun.code === 'move_in_progress' ? 'move-in-progress' : begun.code === 'not_durable' ? 'not-durable' : 'failed', P);
    // r11128 R4: the target read AGAIN after the row (the wait for a usage read can last half a minute)
    const notBack = () => { const b = backNot(CH, backend, conv); return answerOf(false, b.words === 'settled-meanwhile' ? 'settled-meanwhile' : 'unfinished', partsOf(b.words, { ...P, on: b.on ? nameOf(b.on) : '' }), { row: b.row }); };   // r11177 K2 / r11205 N5
    { const cause = await targetCauseOf(backend, target, h); if (cause) { if (!(await CH.back(backend, conv, { said: `${cause}: the target changed before the move began` }))) return notBack(); return refuse(cause, P); } }
    // a resume that began between the first look and the row: refused here (one after the row reads 'moving' and is refused by name)
    if (liveOf(backend, conv) || inFlight(backend, conv)) { if (!(await CH.back(backend, conv, { said: 'it was resumed before the move began' }))) return notBack(); return refuse('running', P); }
    if (liveAny(backend, [...(carried || []), ...checked])) { if (!(await CH.back(backend, conv, { said: 'a sub-agent of it was resumed before the move began' }))) return notBack(); return refuse('member-running', P); }   // D8
    const r = await child('MOVE', a);
    const { o: done, landed } = await apply(CH, backend, conv, outcomeOf('MOVE', r), r, target);
    if (landed) log.log(`[conversation-move] ${backend}:${conv}: moved ${from} → ${target}`);
    else if (done.row === 'moving') log.warn(`[conversation-move] ${backend}:${conv}: the move ${from} → ${target} is not finished (${r ? `${r.code}: ${r.said}` : 'no answer'}) — it stays «moving»; the next press settles it`);
    // r11246 D8: the child's gate on a stopped row («running») names what runs — its last program, still alive
    return answerOf(landed, landed ? 'moved' : done.words === 'settled-meanwhile' ? 'settled-meanwhile' : done.row === 'moving' ? 'unfinished' : (r && r.code) || 'failed', partsOf(done.words, { ...P, on: done.on ? nameOf(done.on) : '' }, wordsOf(r, from, target)), { from, to: landed ? target : from, row: done.row });   // r11633 A3: the second check says the one sentence too
  }

  /** r11084 / r11128 — A CUT MOVE SETTLED BY THE PERSON's NEXT PRESS (or the start's recovery): the child's FINISH by the ROW's OWN direction (a
   *  press naming another target is said, and pressed again), its answer placed by THE TABLE. */
  async function settle(CH, backend, conv, row, named) {
    const P = { from: nameOf(row.from), to: nameOf(row.to), named: nameOf(named) };
    // round w50fef4e6: «settled first» is said only where this FINISH settled it — landed, or went back
    const first = named && named !== row.to ? [{ key: WORDS['finished-first'], params: P }] : [];
    if (row.from === MACHINE_LOGIN || row.to === MACHINE_LOGIN) await resolveHome(backend);   // r11633 A1
    const a = argsOf(backend, conv, row.from, row.to, { wrapper: row.wrapper, cli: row.cli }, row.set);   // r11246 D2: the last landing's set (beginMove kept it)
    if (!a) { await CH.sayMoving(backend, conv, 'an account of the move is gone'); return answerOf(false, 'unfinished', [{ key: WORDS.unfinished, params: P }], { settled: true, row: 'moving' }); }
    // r11423 R1: FINISH NEVER MOVES A MEMBER IT HAS NOT TESTED LIVE — a row 2.369.442 wrote names no checked members: FINISH's own check
    // (PLAN, read-only) answers them first; its refusal is FINISH's own, placed by the table; no answer: nothing moves, the row stays moving
    let planned = Array.isArray(row.checked) ? row.checked : null;
    if (!planned) {
      const p = await child('PLAN', a);
      if (!p) { await CH.sayMoving(backend, conv, 'its members could not be told before the finish'); return answerOf(false, 'unfinished', [{ key: WORDS.unfinished, params: P }], { settled: true, row: 'moving' }); }
      if (!p.ok) {
        const o0 = outcomeOf('FINISH', p);
        const { o: done0 } = await apply(CH, backend, conv, o0, p, row.to);
        return answerOf(false, done0.words === 'settled-meanwhile' ? 'settled-meanwhile' : done0.row === 'back' ? (o0.words === 'settled-back' ? 'settled-back' : p.code || 'failed') : done0.words === 'stuck' ? 'stuck' : 'unfinished', /* the same codes as the FINISH's own (another writer may settle it meanwhile) */ [...(done0.row === 'back' ? first : []), ...partsOf(done0.words, { ...P, on: done0.on ? nameOf(done0.on) : '' }, wordsOf(p, row.from, row.to, true))], { settled: true, from: row.from, to: row.from, row: done0.row });
      }
      planned = Array.isArray(p.ids) ? p.ids : [];
    }
    if (liveAny(backend, [...(row.set || []), ...planned])) { await CH.sayMoving(backend, conv, 'a sub-agent of it is running as a conversation of its own'); return answerOf(false, 'member-running', [{ key: WORDS['finish-member-running'], params: P }], { settled: true, row: 'moving' }); }   // D8
    const r = await child('FINISH', a);
    const o = outcomeOf('FINISH', r);
    const { o: done, landed } = await apply(CH, backend, conv, o, r, row.to);
    const key = `${backend}:${conv}`;
    if (landed) log.log(`[conversation-move] ${key}: the cut move ${row.from} → ${row.to} finished`);
    else if (done.row === 'back') log.log(`[conversation-move] ${key}: the cut move ${row.from} → ${row.to} went back (${r ? r.code : 'no answer'})`);
    else if (done.words === 'stuck' && !stuckSaid.has(key)) { stuckSaid.add(key); log.warn(`[conversation-move] ${key}: ${row.from} and ${row.to} each hold part of it as two copies — VibeSpace moves neither copy, and no press settles it while both stand (${JSON.stringify((r && r.where) || {})})`); }
    const code = landed ? 'moved' : done.words === 'settled-meanwhile' ? 'settled-meanwhile' : done.row === 'back' ? (o.words === 'settled-back' ? 'settled-back' : (r && r.code) || 'failed') : done.words === 'stuck' ? 'stuck' : 'unfinished';
    return answerOf(landed, code, [...(landed || done.row === 'back' ? first : []), ...partsOf(done.words, { ...P, on: done.on ? nameOf(done.on) : '' }, r ? wordsOf(r, row.from, row.to, true) : r && r.code)], { settled: true, from: row.from, to: landed ? row.to : row.from, row: done.row });
  }

  /** THE START's RECOVERY (memo unit 7 (7), r11128 R1): every 'moving' row, settled as a press settles it, under the same in-memory mark */
  async function recover() {
    const CH = holders();
    if (!CH) return [];
    let rows = []; try { rows = CH.moving(); } catch { return []; }
    const out = [];
    for (const row of rows) {
      const k = row.key, i = k.indexOf(':');
      if (running.has(k)) { out.push({ key: k, state: 'running' }); continue; }
      // r11177 K8: the row read AGAIN before it is settled (a press may have settled it, or moved it again, since the list was read)
      let now = null, unread = false; try { now = CH.rowOf(k.slice(0, i), k.slice(i + 1)); } catch { unread = true; }
      if (unread) { out.push({ key: k, state: 'unread' }); continue; }   // r11205 N7: not read — it still moves; never logged «gone»
      if (!now || now.state !== 'moving') { out.push({ key: k, state: now ? now.state : 'gone' }); continue; }
      running.set(k, { from: now.from, to: now.to });
      try {
        const r = await settle(CH, k.slice(0, i), k.slice(i + 1), now, '');
        out.push({ key: k, state: r.row === 'held' ? 'held' : r.row === 'back' ? 'back' : 'moving', on: r.row === 'held' ? now.to : r.row === 'back' ? now.from : null });
      } finally { running.delete(k); }
    }
    if (out.length) log.log(`[conversation-move] the start's recovery: ${out.map((x) => `${x.key} ${x.state}${x.on ? ' on ' + x.on : ''}`).join('; ')}`);
    return out;
  }

  /** M4: the two accounts' usage reads are held only while a move of a conversation between them RUNS */
  function runningWith(accountId) { const a = String(accountId || ''); for (const v of running.values()) if (v && (v.from === a || v.to === a)) return true; return false; }
  /** THE REMOVAL FENCE (memo unit 8, r11128 R8): an account a running move or a 'moving' row names is not removed (its files may stand under
   *  it); a record that cannot be read holds only the accounts of a harness whose conversations are bound to an account → null | { code, error } */
  function removalFenceOf(accountId) {
    const a = String(accountId || '');
    if (runningWith(a)) return { code: 'account-moving', error: 'a conversation is being moved off or onto this account — remove it once the move has ended' };
    const CH = holders();
    if (!CH) return null;
    try { return CH.movingWith(a) ? { code: 'account-moving', error: 'an unfinished move of a conversation names this account (its files may stand under it) — finish the move, then remove it' } : null; }
    catch {
      let acc = null; try { acc = accounts && accounts.get(a); } catch { acc = null; }
      let bound = false; try { const hh = acc ? harnessOf(acc.backend || 'claude') : null; bound = !!(hh && hh.store && hh.store.accountBound === true); } catch { bound = false; }
      return bound ? { code: 'holders_unread', error: 'the record of moved conversations cannot be read — no account of this kind is removed until it reads' } : null;
    }
  }

  /** r11423 R2 (d): a move of this conversation RUNS now in this hub (a press, or the start's recovery) — not a cut row */
  const isRunning = (key) => running.has(String(key || '').toLowerCase());
  return { move, recover, runningWith, removalFenceOf, isRunning, WORDS };
}

let _shared = null;
function configure(opts) { _shared = create(opts); return _shared; }
function shared() { return _shared; }
module.exports = { create, configure, shared, WORDS, TABLE, outcomeOf, CHILD };
