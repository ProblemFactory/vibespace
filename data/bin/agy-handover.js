#!/usr/bin/env node
'use strict';
// THE HAND-OVER CHILD (row B-4373 step two, the memo's unit 7; 主开发 r10991 / r10992, slice 1a «the move a person presses»): it
// moves ONE stopped Antigravity conversation's OWN files from one account's store to another's, on the hub's word, and says what it
// did on one line of JSON. Started by the hub through its child starter with PATH and LANG only, bounded by the hub.
//   node agy-handover.js <CHECK|MOVE|FINISH|PLAN|WHERE> '<json>'   (PLAN, r11423 R1: FINISH's check, read-only — its members)
//   json = { id, from: { account, root, own }, to: { account, root, own }, mark, ids: { wrapper, cli }, waitMs, carried }
//   (carried = the ids the hub's last landing of it recorded — the second move, r11246; absent = no set)
//   (root = the account's HOME root; own = the machine's own login, whose root is the hub's own home — no product mark there, r10992)
// THE LAWS (memo unit 7, r10991, r10992):
//   - ONLY conversations/<id>.db and brain/<id> move; paths come ONLY from a checked id (a UUID) and the two roots the hub hands it,
//     joined with fixed names — no built path can name the sign-in file (a suite proves it);
//   - a link on the way is REFUSED, never followed; no name under the target is ever replaced (an existing one refuses the move);
//   - NOTHING IS COPIED: brain/<id> by rename, the database by a link to its new name and then the unlink of the old (two roots on
//     different file systems are refused by name: the stores are large);
//   - a «<id>.db-…» file beside the database (the vendor's journal) means NOT MOVED (the measure of 2026-12-01);
//   - the move CARRIES ITS SUB-AGENTS (each a conversation of its own, found by the index's parent column in the folder being left —
//     主开发 r11011 (1), measured 2026-12-10 — and, for a conversation this hub landed, from the set its landing recorded: r11246, walk());
//     an index that cannot be read refuses by name («not read», never «none»); every refusal says what stands (under);
//   - the process gate: the wrapper's and the CLI's identities (pid + start token + boot id) read FRESH, waited for at most waitMs,
//     NEVER a signal;
//   - FINISH runs the SAME checks and the SAME gate as a first run, and goes FORWARD only once anything stands under the target;
//     where NOTHING does it moves nothing and answers `not-started` (the row goes back to its source — 主开发 r11084).
//   - r11177: NOTHING READ BEFORE THE GATE's WAIT IS TRUSTED AFTER IT — the whole check runs again after the gate, before the first
//     rename (K4); no item is skipped (a copy under both stores at its rename refuses two copies, before the act); a refusal of the
//     check keeps what it knows of this move (K3: FINISH says `this` where an act of it stands; MOVE says `none` or `other`); a failure
//     before any act of this move says `none` (K6: the row goes back).
const fs = require('fs');
const path = require('path');

const AS = require(path.join(__dirname, '..', '..', 'src', 'agy-store.js'));   // PURE: the index's own words — a «self» row (selfRow), the columns this index has
let PI = null; try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); } catch { PI = null; }

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const STORE = ['.gemini', 'antigravity-cli'];   // the store under an account's root (src/agy-store-fs.js)
const say = (o) => { try { process.stdout.write(JSON.stringify(SYNC_SAID.length ? { ...o, syncSaid: SYNC_SAID.slice(0, 8) } : o) + '\n'); } catch { } };
const no = (code, said, extra = {}) => ({ ok: false, code, said, ...extra });
const lst = (p) => { try { return IO.lstat(p); } catch (e) { return e && e.code === 'ENOENT' ? null : { error: (e && e.code) || 'EIO' }; } };
/** r11423 R3: the child's own file reads in ONE place, so a leg can plant a standing or a passing error (no second device, no root runner) */
const IO = { lstat: (p) => fs.lstatSync(p), readdir: (p) => fs.readdirSync(p), read: (p) => fs.readFileSync(p, 'utf8') };

/** the store's folders of one end → { cli, conv, brain } | a refusal; a link anywhere on the way is refused */
function storeOf(end, mark, { forTarget = false } = {}) {
  const side = { end: forTarget ? 'to' : 'from' };   // r11633 A1: which end — the judge words it (the machine's own login has its own sentence)
  if (!end || typeof end.root !== 'string' || !path.isAbsolute(end.root)) return no('no-root', 'an account root was not given', side);
  const root = path.resolve(end.root);
  const rs = lst(root);
  if (!rs || rs.error || !rs.isDirectory() || rs.isSymbolicLink()) return no('no-root', `the account's root is not a folder (${end.account})`, side);
  if (!end.own) {   // a NAMED account's root carries the product's mark (src/harnesses/antigravity.js ACCOUNT_MARK)
    const m = lst(path.join(root, String(mark || '')));
    if (!mark || !m || m.error || !m.isFile()) return no('no-mark', `the folder of ${end.account} is not an account home VibeSpace keeps`);
  }
  let dir = root;
  for (const seg of STORE) {
    dir = path.join(dir, seg);
    const s = lst(dir);
    if (s && s.error) return no('io', `a folder of ${end.account}'s store could not be read (${s.error})`);
    if (s && s.isSymbolicLink()) return no('store-link', `a folder of ${end.account}'s store is a link`, { end: forTarget ? 'to' : 'from' });   // r11423 R2 (a)
    if (!s && !forTarget) return no('no-store', `${end.account} has no Antigravity store`);
    if (s && !s.isDirectory()) return no('no-store', `${end.account}'s store is not a folder`);
  }
  const cli = dir, conv = path.join(cli, 'conversations'), brain = path.join(cli, 'brain');
  for (const d of [conv, brain]) {
    const s = lst(d);
    if (s && s.error) return no('io', `a folder of ${end.account}'s store could not be read (${s.error})`);
    if (s && (s.isSymbolicLink() || !s.isDirectory())) return no('store-link', `a folder of ${end.account}'s store is a link or not a folder`, { end: forTarget ? 'to' : 'from' });   // r11423 R2 (a)
  }
  if (end.own && !lst(conv)) return no('no-store', 'the machine\'s own login holds no conversations folder');
  return { ok: true, root, cli, conv, brain };
}
/** what of this id stands in one store → { db, brain, side: [names], stDev } */
function presentIn(st, id) {
  const db = lst(path.join(st.conv, id + '.db')), br = lst(path.join(st.brain, id));
  let side = [];
  try { side = fs.readdirSync(st.conv).filter((n) => n.startsWith(id + '.db-')); } catch { side = []; }
  return { db, br, side };
}
/** THE BRAIN's OWN LIST OF ITS SUB-AGENTS, READ HONESTLY (主开发 r11244 D4): brain/<id>/.system_generated/subagents/<sub>.json, its record
 *  {conversationId, …} (kb-file-structure, the Antigravity store). No such folder = no list ([]) — never «no sub-agents» for anything else:
 *    - r11322 F2: what stands until the vendor's files change (no press clears it while the row moves) has its OWN code,
 *      sub-agent-record-unread: a list that is not a folder, a record that is a link or not a file, too large, or not a record;
 *    - the system's own failure of a read at that moment (EACCES, EIO, …) is sub-agent-list-failed («could not be read just now»);
 *    - the id is the one the record INSIDE names, which must equal its file's name (sub-agent-record-differs).
 *  → { ok: true, ids } | a refusal */
const RECORD_MAX = 1 << 20;
/** r11328 (b): the errors that STAND (no retry clears them without a hand change): a permission refused, a link loop, a name too long, a
 *  path that is not a folder — sorted as standing; every other errno is the system's failure of that moment */
const STANDING_ERRNO = new Set(['EACCES', 'EPERM', 'ELOOP', 'ENAMETOOLONG', 'ENOTDIR']);
const standing = (code) => STANDING_ERRNO.has(String(code || ''));
/** r11328 (a): a database error of the index that passes (busy, locked, an I/O error, out of memory, interrupted) — by SQLite's primary code */
// r11423 R5: SQLITE_CANTOPEN (14) is the MOMENT's too — SQLite reports any failed open so, and a mount's passing I/O failure gives it (a file
// mode alone that refuses the open is rare here: the hub runs as the store's owner); R6: an older runtime gives no errcode — the message
const SQLITE_MOMENT = new Set([5, 6, 7, 9, 10, 14]);
const indexMoment = (e) => !!e && (SQLITE_MOMENT.has(Number(e.errcode) & 0xff) || (typeof e.code === 'string' && /^E[A-Z]+$/.test(e.code) && !standing(e.code))
  || (e.errcode === undefined && /database is locked|database table is locked|disk I\/O error|unable to open database/i.test(String(e.message || ''))));
function subagentsOf(st, id) {
  const dir = path.join(st.brain, id, '.system_generated', 'subagents');
  let names = null;
  try { names = IO.readdir(dir); } catch (e) {
    if (e && e.code === 'ENOENT') return { ok: true, ids: [] };
    if (e && standing(e.code)) return no('sub-agent-record-unread', `the list of its sub-agents cannot be read (${e.code}), so it cannot be moved whole`);
    return no('sub-agent-list-failed', `the list of its sub-agents could not be read just now (${(e && e.code) || 'EIO'})`);
  }
  const ids = [], got = new Set();
  for (const n of names) {
    const m = /^([0-9a-fA-F-]{36})\.json$/.exec(n);
    if (!m || !ID_RE.test(m[1].toLowerCase())) continue;   // not a sub-agent's record (the list's own other files)
    const f = path.join(dir, n), s = lst(f);
    if (s && s.error && standing(s.error)) return no('sub-agent-record-unread', `a record of its sub-agents cannot be read (${s.error}), so it cannot be moved whole`);
    if (!s || s.error) return no('sub-agent-list-failed', `a record of its sub-agents could not be read just now (${(s && s.error) || 'gone while read'})`);
    if (s.isSymbolicLink() || !s.isFile()) return no('sub-agent-record-unread', 'a record of its sub-agents is a link or not a file, so it cannot be moved whole');
    if (s.size > RECORD_MAX) return no('sub-agent-record-unread', 'a record of its sub-agents is too large to be one, so it cannot be moved whole');
    let text = null; try { text = IO.read(f); } catch (e) { return standing(e && e.code) ? no('sub-agent-record-unread', `a record of its sub-agents cannot be read (${e.code}), so it cannot be moved whole`) : no('sub-agent-list-failed', `a record of its sub-agents could not be read just now (${(e && e.code) || 'EIO'})`); }
    let rec = null; try { rec = JSON.parse(text); } catch { return no('sub-agent-record-unread', 'a record of its sub-agents is not a record, so it cannot be moved whole'); }
    const named = String((rec && rec.conversationId) || '').toLowerCase();
    if (named !== m[1].toLowerCase()) return no('sub-agent-record-differs', 'its history names a sub-agent whose own record gives another id, so it cannot be moved whole');
    if (!got.has(named)) { got.add(named); ids.push(named); }   // r11328 6: linear
  }
  return { ok: true, ids };
}
/** the brain's list read WHERE THAT BRAIN STANDS — the source, else the target (a cut of this move renamed it); neither = no list */
function listOf(src, dst, id) {
  for (const st of [src, dst]) {
    const b = lst(path.join(st.brain, id));
    if (b && b.error) return standing(b.error) ? no('history-folder-blocked', `a folder of its history cannot be read (${b.error}), so it cannot be moved whole`) : no('sub-agent-list-failed', `a folder of the conversation could not be read just now (${b.error})`);   // r11423 R2 (c)
    if (b && b.isSymbolicLink()) return no('link', 'a folder of the conversation is a link');   // r11328 5: refused BEFORE anything reads through it
    if (b) return subagentsOf(st, id);
  }
  return { ok: true, ids: [] };
}
const devOf = (p) => { for (let d = p; ; d = path.dirname(d)) { const s = lst(d); if (s && !s.error) return s.dev; if (d === path.dirname(d)) return null; } };

/** THE PROCESS GATE: an identity is ALIVE while its pid, start token and boot id are the ones read at the press; never a signal */
function alive(x) {
  if (!x || !Number.isInteger(x.pid) || x.pid <= 0) return false;
  if (!PI) return true;   // nothing can prove it gone: alive (the gate refuses)
  let boot = ''; try { boot = PI.bootToken(); } catch { boot = ''; }
  if (x.boot && boot && x.boot !== boot) return false;   // another boot: gone
  let r = null; try { r = PI.startTokenOf(x.pid); } catch { r = null; }
  if (!r || r.unread) return true;   // not read: not proven gone
  if (!r.token) return false;   // no such process
  return !x.start || r.token === x.start;   // the same birth = the same process
}
function gate(ids, waitMs) {
  const all = [ids && ids.wrapper, ids && ids.cli].filter(Boolean);
  const until = Date.now() + Math.max(0, Math.min(Number(waitMs) || 0, 8000));
  for (;;) {
    const live = all.filter(alive);
    if (!live.length) return { ok: true };
    if (Date.now() >= until) return no('running', 'the conversation\'s program is still running', { live: live.map((x) => x.pid) });
    try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } catch { }
  }
}
const SYNC_SAID = [];   // a folder whose sync or close failed — said on the answer's line (never swallowed)
function syncDir(d) {
  let fd = null;
  try { fd = fs.openSync(d, 'r'); fs.fsyncSync(fd); } catch (e) { SYNC_SAID.push(`${path.basename(d)}: sync ${(e && e.code) || 'EIO'}`); }
  finally { if (fd != null) { try { fs.closeSync(fd); } catch (e) { SYNC_SAID.push(`${path.basename(d)}: close ${(e && e.code) || 'EIO'}`); } } }
}

/** THE MOVE SET (主开发 r11011 (1), measured 2026-12-10 M5–M7): a sub-agent is a conversation of its own (its own database and brain
 *  folder beside its parent's; its index row names the parent). A parent moved alone cannot reach its earlier sub-agents, so the move
 *  CARRIES THE CHILDREN. THE SECOND MOVE (主开发 r11244 / r11246, D3–D6): the members are
 *    - the leaving folder's INDEX children, walked from the conversation by the parent column (and theirs, by the same rule), as before;
 *    - PLUS every id of `carried` (the set the hub's last landing of it recorded — the receiving index lists a moved-in sub-agent only once a
 *      run there has reached it, M8) that STANDS in either store (the leaving one, or where this move's own cut left it); a carried id that
 *      stands nowhere is dropped first (nothing of it to carry); and the index children of those, by the same walk and bounds;
 *    - a carried member the leaving index PLACES ELSEWHERE (a conversation of its own, or under a parent outside the set) refuses in words
 *      that say what the index says;
 *    - the brains' own lists (each read where its brain stands) keep ONE task: an id one of them names that is neither indexed nor carried
 *      cannot be proven part of it — sub-agent-not-indexed.
 *  An index that cannot be read refuses by name («not read», never «none»); an index that is ABSENT counts as one with no rows only for a
 *  conversation the hub landed (`carried` handed, the empty set included) — else it refuses as absent (index-absent), never «cannot be read».
 *  Index children and carried members count together against MAX_CHILDREN and MAX_DEPTH. `known` (on a refusal too) = every id the walk
 *  learned of — the check reads what of them stands, so every refusal says where it stands (D1).
 *  → { ok: true, ids: [member ids], known } | a refusal with `known` */
let SQ = null;
function sqlite() {
  if (SQ !== null) return SQ;
  const emit = process.emitWarning; process.emitWarning = () => { };
  try { SQ = require('node:sqlite'); } catch { SQ = false; } finally { process.emitWarning = emit; }
  return SQ;
}
const INDEX = 'conversation_summaries.db';
const MAX_DEPTH = 4, MAX_CHILDREN = 200;
/** the `carried` argument → null (no set handed) | [ids] | false (not a set the hub's record can hand: refused, never cut short) */
function carriedOf(a, id) {
  if (!a || a.carried === undefined || a.carried === null) return null;
  if (!Array.isArray(a.carried) || a.carried.length > MAX_CHILDREN) return false;
  const out = [], got = new Set();
  for (const x of a.carried) { const c = typeof x === 'string' ? x.toLowerCase() : ''; if (!ID_RE.test(c)) return false; if (c !== id && !got.has(c)) { got.add(c); out.push(c); } }   // r11328 6: linear
  return out;
}
function walk(src, dst, id, carried) {
  const known = new Set(carried || []), carriedSet = new Set(carried || []);   // r11328 6: linear
  // what the conversation's own brain names, read best-effort FIRST: a refusal before the walk still says what of them stands (D1)
  { const l = listOf(src, dst, id); if (l.ok) for (const x of l.ids) known.add(x); }
  // r11328 (e): `partial` = a refusal raised BEFORE the set is complete (the index, its walk, the carried members' files) — what the walk
  // learned may not be the whole set; a refusal of the brains' lists comes after it (those lists add no member): there «none» is proven
  const fail = (r, partial = false) => ({ ...r, known: [...known], ...(partial ? { partial: true } : {}) });
  const idx = path.join(src.cli, INDEX), s = lst(idx);
  // r11328 (a): an index that STANDS unreadable (a link, not a file, no reader, a standing error) is index-not-read; the moment's own failure
  // (busy, locked, an I/O error) is index-busy — each worded true in both of FINISH's cells
  const notRead = (why) => fail(no('index-not-read', `its folder's index cannot be read, so its sub-agents cannot be told${why ? ` (${why})` : ''}`), true);
  const busy = (why) => fail(no('index-busy', `its folder's index could not be read just now, so its sub-agents cannot be told (${why})`), true);
  const failed = (e) => { const why = (e && (e.errstr || e.code || e.message)) || 'EIO'; return indexMoment(e) ? busy(why) : notRead(why); };
  let db = null;
  if (!s) { if (!carried) return fail(no('index-absent', 'its folder has no index of its conversations yet, so its sub-agents cannot be told'), true); }
  else if (s.error) return standing(s.error) ? notRead(s.error) : busy(s.error);
  else if (s.isSymbolicLink() || !s.isFile()) return notRead('not a file');
  else {
    const SQL = sqlite();
    if (!SQL) return notRead('no database reader');
    try { db = new SQL.DatabaseSync(idx, { readOnly: true }); } catch (e) { return failed(e); }
  }
  try {
    const q = db ? db.prepare('SELECT conversation_id FROM conversation_summaries WHERE parent_conversation_id = ?') : null;
    const rowQ = db ? db.prepare(AS.ruleSql(db.prepare(AS.COLUMNS_SQL).all())) : null;
    const kids = (p) => (q ? q.all(p) : []).map((r) => String((r && r.conversation_id) || '').toLowerCase()).filter((c) => ID_RE.test(c));
    const out = [], seen = new Set([id]);
    const take = (c) => { seen.add(c); out.push(c); known.add(c); return out.length > MAX_CHILDREN ? fail(no('too-many-children', 'it has more sub-agents than one move carries'), true) : null; };
    /** the index's own walk from these roots, MAX_DEPTH levels; a level past the bound that still has children is not carried whole */
    const indexWalk = (roots) => {
      let level = roots;
      for (let d = 0; d < MAX_DEPTH && level.length; d++) {
        const next = [];
        for (const p of level) for (const c of kids(p)) if (!seen.has(c)) { const r = take(c); if (r) return r; next.push(c); }
        level = next;
      }
      for (const p of level) if (kids(p).length) return fail(no('children-too-deep', 'its sub-agents nest deeper than one move carries'), true);
      return null;
    };
    { const r = indexWalk([id]); if (r) return r; }
    // the carried members the index lacks: those that stand (in either store); one that stands nowhere is dropped first
    const fromSet = [];
    for (const c of carried || []) {
      if (seen.has(c)) continue;
      const sp = presentIn(src, c), tp = presentIn(dst, c);
      for (const x of [sp.db, sp.br, tp.db, tp.br]) if (x && x.error) return fail(no('io', `a file of the conversation could not be read (${x.error})`), true);
      if (!(sp.db || sp.br || tp.db || tp.br)) continue;
      { const r = take(c); if (r) return r; }
      fromSet.push(c);
    }
    { const r = indexWalk(fromSet); if (r) return r; }   // a sub-agent a carried member made since, indexed under it
    // D6: a carried member the leaving index places ELSEWHERE — said as the index says it. r15139 / r15150: a row that names a parent is
    // judged as before, whoever its agent is; one that names none is a conversation of its own unless it says «self» (a workflow's worker:
    // AS.selfRow), which places it nowhere else: the set the hub's landing recorded stands
    if (rowQ) for (const c of fromSet) {
      const r = rowQ.get(c);
      if (!r) continue;
      const parent = String(r.parent_conversation_id || '').toLowerCase(), named = ID_RE.test(parent);
      if (named ? Number(r.nesting_depth) === 0 : !AS.selfRow(r)) return fail(no('member-own-conversation', 'its folder\'s index lists one of its sub-agents as a conversation of its own, so it cannot be moved whole'));
      if (named && !seen.has(parent)) return fail(no('member-under-other', 'its folder\'s index lists one of its sub-agents under another conversation, so it cannot be moved whole'));
    }
    // the brains' own lists: an id one of them names that is neither indexed nor carried cannot be proven part of it
    for (const p of [id, ...out]) {
      const l = listOf(src, dst, p);
      if (!l.ok) return fail(l);
      for (const x of l.ids) known.add(x);
      for (const x of l.ids) if (!seen.has(x) && !carriedSet.has(x)) return fail(no('sub-agent-not-indexed', 'a sub-agent its history names is neither in its folder\'s index nor one its last move carried, so it cannot be moved whole'));
    }
    return { ok: true, ids: out, known: [...known] };
  } catch (e) { return failed(e); }   // a query of the index that throws: the walk did not finish (partial), sorted as (a)
  finally { try { if (db) db.close(); } catch { } }
}

/** R7 (主开发 r11128): a conversation whose OWN index row names a parent is a SUB-AGENT — moved alone it is lost to its parent; so is one whose
 *  row says «self» (r15139: AS.selfRow, a workflow's worker). → { id, title } of the parent ({ id: null } where a «self» row names none) | null
 *  (no row, no parent). An index that cannot be read is the walk's refusal, said first. */
function parentOf(st, id) {
  const idx = path.join(st.cli, INDEX), s = lst(idx);
  if (!s || s.error || s.isSymbolicLink() || !s.isFile()) return null;
  const SQL = sqlite();
  if (!SQL) return null;
  let db = null;
  try {
    db = new SQL.DatabaseSync(idx, { readOnly: true });
    const r = db.prepare(AS.ruleSql(db.prepare(AS.COLUMNS_SQL).all())).get(id);
    const p = String((r && r.parent_conversation_id) || '').toLowerCase();
    if (!ID_RE.test(p)) return AS.selfRow(r) ? { id: null, title: '' } : null;
    const t = db.prepare('SELECT title FROM conversation_summaries WHERE conversation_id = ?').get(p);
    return { id: p, title: String((t && t.title) || '').replace(/\s+/g, ' ').trim().slice(0, 80) };
  } catch { return null; }
  finally { try { if (db) db.close(); } catch { } }
}

/** WHERE ONE MEMBER OF THE MOVE STANDS (主开发 r11128 M2 / M3), from what each store holds of it:
 *   'source' — under the source alone · 'absent' — nowhere · 'moved' — under the target alone
 *   'half'   — THIS MOVE's OWN CUT: our order is each brain by rename, then its database by a link and the unlink of the old name, so a
 *              cut leaves the brain over with the database still under the source, or the database linked under both (ONE file)
 *   'two'    — TWO COPIES: a brain under both stores, or a database under both as two different files
 *   'foreign'— what our order never leaves: the database over without its brain (a hand act, an older split) */
function stateOf(s, t) {
  const sameDb = !!(s.db && t.db && s.db.ino === t.db.ino && s.db.dev === t.db.dev);
  if ((s.br && t.br) || (s.db && t.db && !sameDb)) return 'two';
  const anyS = !!(s.db || s.br), anyT = !!(t.db || t.br);
  if (!anyT) return anyS ? 'source' : 'absent';
  if (!anyS) return 'moved';
  if (t.br && !s.br) return 'half';
  if (sameDb && !s.br && !t.br) return 'half';
  return 'foreign';
}
/** what stands under the target, over the whole set → { under: 'none' | 'this' | 'other', thisToo, where: { state: count } }:
 *  'this' — only this move's own acts stand there; 'other' — something our order never leaves (two copies, a foreign split) */
function underOf(set) {
  const where = {};
  for (const x of set) where[x.state] = (where[x.state] || 0) + 1;
  const mine = set.some((x) => x.state === 'moved' || x.state === 'half');
  const other = set.some((x) => x.state === 'two' || x.state === 'foreign');
  return { under: other ? 'other' : mine ? 'this' : 'none', thisToo: other && mine, where };
}

/** 主开发 r11244 D1 — WHAT STANDS, for a refusal of the walk: every id it learned of (the index's, the set's, the brains') and the
 *  conversation, read in both stores → { under, thisToo, where } (a read that fails: 'unknown') */
function standingOf(src, dst, id, ids) {
  const set = [];
  for (const cid of [...new Set(ids || [])].filter((x) => x !== id).concat(id)) {
    const s = presentIn(src, cid), t = presentIn(dst, cid);
    if ([s.db, s.br, t.db, t.br].some((x) => x && x.error)) return { under: 'unknown' };
    const state = stateOf(s, t);
    if (cid !== id && state === 'absent') continue;
    set.push({ state });
  }
  return underOf(set);
}
/** the checks every mode runs first, over the WHOLE move set (the conversation and its children); every answer says `under` */
function check(a) {
  const unknown = (r) => ({ ...r, under: 'unknown' });
  const id = String(a.id || '').toLowerCase();
  if (!ID_RE.test(id)) return unknown(no('not-an-id', 'not a conversation id'));
  if (!a.from || !a.to || String(a.from.account) === String(a.to.account)) return unknown(no('not-a-pair', 'the move needs two different accounts'));
  const src = storeOf(a.from, a.mark), dst = storeOf(a.to, a.mark, { forTarget: true });
  if (!src.ok) return unknown(src);
  if (!dst.ok) return unknown(dst);
  const carried = carriedOf(a, id);
  if (carried === false) return unknown(no('bad-args', 'the set it was handed is not a list of at most 200 conversation ids'));
  const w = walk(src, dst, id, carried);
  // D1: every refusal of the walk says what stands of what it learned; r11322 F1 refined by r11328 (e): `partial` only for one raised before
  // the set was complete (then what it learned may not be the whole set); after it, «none» is proven and the row may go back
  if (!w.ok) { const { known, ...r } = w; return { ...r, ...standingOf(src, dst, id, known) }; }
  const set = [], side = [];
  for (const cid of [...w.ids, id]) {   // the children first: the parent's database is the LAST name to move (the commit point)
    const s = presentIn(src, cid), t = presentIn(dst, cid);
    for (const x of [s.db, s.br, t.db, t.br]) if (x && x.error) return unknown(no('io', `a file of the conversation could not be read (${x.error})`));
    if ([s.db, s.br, t.db, t.br].some((x) => x && x.isSymbolicLink())) return unknown(no('link', 'a file of the conversation is a link'));
    side.push(...s.side, ...t.side);
    const state = stateOf(s, t);
    if (cid !== id && state === 'absent') continue;   // a child row whose files stand nowhere: nothing of it to carry
    set.push({ id: cid, s, t, state });
  }
  const u = underOf(set);
  const parent = parentOf(src, id);
  // r15139: one whose parent the index does not name is refused only while nothing of it stands under the target: a move cut before this rule goes forward
  if (parent && (parent.id || u.under === 'none')) return { ...no('is-sub-agent', 'it is a sub-agent of another conversation', { parent }), ...u };
  // r11011 (4): a file beside a database (the vendor's journal) — whether a program holds it or not, NOT MOVED
  if (side.length) return { ...no('side-file', 'a file beside its database (the program\'s journal) is left from its last run', { found: side.slice(0, 8) }), ...u };
  const dS = devOf(src.cli), dT = devOf(dst.cli);
  if (dS == null || dT == null || dS !== dT) return { ...no('different-storage', 'the two accounts\' stores are on different storage, so nothing is copied or moved'), ...u };
  return { ok: true, id, src, dst, set, children: set.length - 1, ...u };
}

function moveFrom(c) {
  const { src, dst, set } = c;
  // r11177 K6: what stands under the target is THIS move's only once an act of it stands — a part a cut run moved (moved / half), or an act
  // of this run; a failure before any of them (the target's folders could not be made) leaves nothing of it: `none`, the row goes back
  let acted = set.some((x) => x.state === 'moved' || x.state === 'half');
  const cut = (code, said) => no(code, said, { step: 'move', under: acted ? 'this' : 'none' });
  // r11177 K4 (i): NO ITEM IS SKIPPED — a copy that stands under both stores at its rename (it came during the gate's wait) is refused there,
  // before the act: two copies (under `this` when an act of this move stands, else `other`)
  const two = (said) => no('two-copies', said, { step: 'move', under: acted ? 'this' : 'other' });
  try {
    for (const d of [dst.cli, dst.conv, dst.brain]) { if (!lst(d)) fs.mkdirSync(d, { mode: 0o700 }); }
    for (const x of set) {   // each conversation of the set: its brain by rename, its database LAST by a link and then the unlink of the old name
      const sb = path.join(src.brain, x.id), tb = path.join(dst.brain, x.id);
      const SB = lst(sb), TB = lst(tb);
      // r11205 N6: a stat that FAILED (not «absent») is the failure it is, never «two copies»
      if ((SB && SB.error) || (TB && TB.error)) return cut('io', `a file of the conversation could not be read (${(SB && SB.error) || TB.error}); nothing more was moved`);
      if (SB && TB) return two('a brain of the conversation stands under both accounts; nothing more was moved');
      if (SB) { fs.renameSync(sb, tb); acted = true; }
      const sd = path.join(src.conv, x.id + '.db'), td = path.join(dst.conv, x.id + '.db');
      const S = lst(sd), T = lst(td);
      if ((S && S.error) || (T && T.error)) return cut('io', `a file of the conversation could not be read (${(S && S.error) || T.error}); nothing more was moved`);   // r11205 N6
      if (S && !T) { fs.linkSync(sd, td); acted = true; fs.unlinkSync(sd); }
      else if (S && T) {
        if (S.ino === T.ino && S.dev === T.dev) { fs.unlinkSync(sd); acted = true; }   // a move cut between its link and its unlink: the same file
        else return two('both accounts hold a different copy of the conversation; nothing more was moved');
      }
    }
    for (const d of [src.conv, src.brain, dst.conv, dst.brain]) syncDir(d);
  } catch (e) { return cut('io', acted ? `the move stopped (${(e && e.code) || 'EIO'}); the record keeps it moving and the next press goes on` : `the move could not begin (${(e && e.code) || 'EIO'}); nothing of it was moved`); }
  for (const x of set) {
    const end = presentIn(dst, x.id), left = presentIn(src, x.id);
    if (left.db || left.br || ((x.s.db || x.t.db) && !end.db)) return no('io', 'the files are not whole under the target after the move', { step: 'verify', under: 'this' });
  }
  return { ok: true, moved: true, children: c.children, ids: membersOf(c), under: 'this' };
}
/** 主开发 r11244 A — THE LANDING RECORDS WHAT IT CARRIED: the ids of the set's members, the conversation itself left out (the set's
 *  last entry; the walk refused more than MAX_CHILDREN before any act, so never more) — MOVE and FINISH answer them, the hub's
 *  landing writes them into the conversation's row */
const membersOf = (c) => c.set.filter((x) => x.id !== c.id).map((x) => x.id);

function main() {
  const mode = String(process.argv[2] || '').toUpperCase();
  let a = null; try { a = JSON.parse(process.argv[3] || '{}'); } catch { a = null; }
  if (!a) return say({ ...no('bad-args', 'the hand-over was not told what to do'), under: 'unknown' });
  if (mode === 'WHERE') {
    const id = String(a.id || '').toLowerCase();
    if (!ID_RE.test(id)) return say(no('not-an-id', 'not a conversation id'));
    const held = [], unread = [];
    for (const end of Array.isArray(a.roots) ? a.roots : []) {
      const st = storeOf(end, a.mark);
      if (!st.ok) { if (st.code !== 'no-store') unread.push(end.account); continue; }
      const p = presentIn(st, id);
      if (p.db && p.db.error) unread.push(end.account); else if (p.db && p.db.isFile()) held.push(end.account);
    }
    return say({ ok: true, mode, held, unread });
  }
  if (!['CHECK', 'MOVE', 'FINISH', 'PLAN'].includes(mode)) return say({ ...no('bad-mode', 'not a mode of the hand-over'), under: 'unknown' });
  return say(handOver(mode, a));
}
/** CHECK / MOVE / FINISH → the answer main() says. `gateOf` is the process gate (a suite hands one that acts inside the wait). */
function handOver(mode, a, { gateOf = gate } = {}) {
  // r11423 R1: PLAN = FINISH's own check and verdict, read-only (no gate, no rename): its members, so the hub tests them live before a
  // FINISH of a row that names none (a row 2.369.442 wrote); its refusal is FINISH's own, and the hub places it as FINISH's
  if (mode === 'PLAN') { const c0 = check(a); const v0 = verdictOf('FINISH', c0, false); if (v0) return { ...v0, mode: 'PLAN' }; return { ok: true, mode: 'PLAN', ids: membersOf(c0), under: c0.under }; }
  const c = check(a);
  const v = verdictOf(mode, c, false);
  if (v) return v;
  const g = gateOf(a.ids, a.waitMs);
  if (!g.ok) return { ...g, mode, under: c.under, thisToo: c.thisToo, where: c.where };
  // r11177 K4 (ii): NOTHING READ BEFORE THE GATE's WAIT IS TRUSTED AFTER IT — the whole check again (the set's files, the side files, the
  // index, the storage) and the same verdict, before the first rename, in MOVE and in FINISH
  const c2 = check(a);
  const v2 = verdictOf(mode, c2, true);
  if (v2) return v2;
  return { ...moveFrom(c2), mode };
}
/** THE VERDICT OF A MODE over a check (the same before and after the gate's wait) → an answer to say | null (go on to the move) */
function verdictOf(mode, c, afterGate) {
  if (!c.ok) {
    // r11177 K3: A REFUSAL OF THE CHECK KEEPS WHAT IT KNOWS OF THIS MOVE — in FINISH `this` wherever an act of this move stands (the row stays
    // moving: a part it moved stands under the target); in MOVE / CHECK nothing of this move stands before its first rename: `none` or `other`
    // r11322 F1: in FINISH a refusal OF THE WALK never says «none» (nor «other»): the walk that did not finish proves nothing about the whole
    // set — a member the cut moved and it never learned of may stand under the target. It says «this» where it found an act of this move,
    // else «unknown» (the row stays moving, as at the release); the row goes back only when the whole set was walked
    const under = c.under === 'unknown' || !c.under ? 'unknown'
      : mode === 'FINISH' ? (c.under === 'this' || c.thisToo ? 'this' : c.partial ? 'unknown' : c.under)
        : (c.under === 'none' ? 'none' : 'other');
    return { ...c, mode, under };
  }
  const parent = c.set[c.set.length - 1];
  const where = { under: c.under, thisToo: c.thisToo, where: c.where };
  if (mode === 'CHECK' || mode === 'MOVE') {
    // a first run: ANYTHING of the set under the target is not this move's (r11128 M1 / M3) — refused, nothing touched
    if (c.under !== 'none') return { ...no('target-holds', 'the other account already holds files of this conversation'), mode, ...where, under: 'other' };
    if (!parent.s.db || !parent.s.db.isFile()) return { ...no('no-database', 'the account holds no database of this conversation'), mode, ...where };
    if (mode === 'CHECK') return { ok: true, mode, children: c.children, ids: membersOf(c), ...where };   // r11246 D8: the members, for the hub's live test before the row
    return null;
  }
  // FINISH (主开发 r11084 / r11128): by the ROW's own direction — two copies or a foreign split refused BEFORE any rename (M3); nothing of
  // this move under the target ⇒ nothing moved (`not-started`: the row goes back); else the gate, then FORWARD
  if (c.under === 'other') return { ...no('two-copies', 'both accounts hold part of this conversation as two copies (or a split this move never makes), so nothing was moved'), mode, ...where, under: c.thisToo ? 'this' : 'other' };
  if (c.under === 'none') return { ...no('not-started', 'nothing of it stands under the target: it goes back to its account'), mode, ...where };
  if (afterGate && c.set.every((x) => x.state === 'moved' || x.state === 'absent')) return { ok: true, mode, moved: true, already: true, children: c.children, ids: membersOf(c), ...where };
  return null;
}
if (require.main === module) main();
module.exports = { IO, standing, indexMoment, listOf, check, walk, subagentsOf, carriedOf, parentOf, stateOf, underOf, storeOf, presentIn, alive, handOver, moveFrom, verdictOf, ID_RE, STORE };
