#!/usr/bin/env node
'use strict';
// THE HAND-OVER CHILD (row B-4373 step two, the memo's unit 7; 主开发 r10991 / r10992, slice 1a «the move a person presses»): it
// moves ONE stopped Antigravity conversation's OWN files from one account's store to another's, on the hub's word, and says what it
// did on one line of JSON. Started by the hub through its child starter with PATH and LANG only, bounded by the hub.
//   node agy-handover.js <CHECK|MOVE|FINISH|WHERE> '<json>'
//   json = { id, from: { account, root, own }, to: { account, root, own }, mark, ids: { wrapper, cli }, waitMs }
//   (root = the account's HOME root; own = the machine's own login, whose root is the hub's own home — no product mark there, r10992)
// THE LAWS (memo unit 7, r10991, r10992):
//   - ONLY conversations/<id>.db and brain/<id> move; paths come ONLY from a checked id (a UUID) and the two roots the hub hands it,
//     joined with fixed names — no built path can name the sign-in file (a suite proves it);
//   - a link on the way is REFUSED, never followed; no name under the target is ever replaced (an existing one refuses the move);
//   - NOTHING IS COPIED: brain/<id> by rename, the database by a link to its new name and then the unlink of the old (two roots on
//     different file systems are refused by name: the stores are large);
//   - a «<id>.db-…» file beside the database (the vendor's journal) means NOT MOVED (the measure of 2026-12-01);
//   - the move CARRIES ITS SUB-AGENTS (each a conversation of its own, found by the index's parent column in the folder being left —
//     主开发 r11011 (1), measured 2026-12-10); an index that cannot be read refuses by name («not read», never «none»);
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

let PI = null; try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); } catch { PI = null; }

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const STORE = ['.gemini', 'antigravity-cli'];   // the store under an account's root (src/agy-store-fs.js)
const say = (o) => { try { process.stdout.write(JSON.stringify(SYNC_SAID.length ? { ...o, syncSaid: SYNC_SAID.slice(0, 8) } : o) + '\n'); } catch { } };
const no = (code, said, extra = {}) => ({ ok: false, code, said, ...extra });
const lst = (p) => { try { return fs.lstatSync(p); } catch (e) { return e && e.code === 'ENOENT' ? null : { error: (e && e.code) || 'EIO' }; } };

/** the store's folders of one end → { cli, conv, brain } | a refusal; a link anywhere on the way is refused */
function storeOf(end, mark, { forTarget = false } = {}) {
  if (!end || typeof end.root !== 'string' || !path.isAbsolute(end.root)) return no('no-root', 'an account root was not given');
  const root = path.resolve(end.root);
  const rs = lst(root);
  if (!rs || rs.error || !rs.isDirectory() || rs.isSymbolicLink()) return no('no-root', `the account's root is not a folder (${end.account})`);
  if (!end.own) {   // a NAMED account's root carries the product's mark (src/harnesses/antigravity.js ACCOUNT_MARK)
    const m = lst(path.join(root, String(mark || '')));
    if (!mark || !m || m.error || !m.isFile()) return no('no-mark', `the folder of ${end.account} is not an account home VibeSpace keeps`);
  }
  let dir = root;
  for (const seg of STORE) {
    dir = path.join(dir, seg);
    const s = lst(dir);
    if (s && s.error) return no('io', `a folder of ${end.account}'s store could not be read (${s.error})`);
    if (s && s.isSymbolicLink()) return no('link', `a folder of ${end.account}'s store is a link`);
    if (!s && !forTarget) return no('no-store', `${end.account} has no Antigravity store`);
    if (s && !s.isDirectory()) return no('no-store', `${end.account}'s store is not a folder`);
  }
  const cli = dir, conv = path.join(cli, 'conversations'), brain = path.join(cli, 'brain');
  for (const d of [conv, brain]) {
    const s = lst(d);
    if (s && s.error) return no('io', `a folder of ${end.account}'s store could not be read (${s.error})`);
    if (s && (s.isSymbolicLink() || !s.isDirectory())) return no('link', `a folder of ${end.account}'s store is a link or not a folder`);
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
function subagentsOf(st, id) {
  try { return fs.readdirSync(path.join(st.brain, id, '.system_generated', 'subagents')).filter((n) => !n.startsWith('.')); } catch { return []; }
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
 *  CARRIES THE CHILDREN, found by the index's parent column in the folder being left (and theirs, by the same rule). An index that cannot
 *  be read refuses by name («not read», never «none»); a sub-agent the parent's brain names but the index does not list refuses too.
 *  → { ok: true, ids: [child ids] } | a refusal */
let SQ = null;
function sqlite() {
  if (SQ !== null) return SQ;
  const emit = process.emitWarning; process.emitWarning = () => { };
  try { SQ = require('node:sqlite'); } catch { SQ = false; } finally { process.emitWarning = emit; }
  return SQ;
}
const INDEX = 'conversation_summaries.db';
const MAX_DEPTH = 4, MAX_CHILDREN = 200;
function childrenOf(st, id) {
  const notRead = (why) => no('index-not-read', `its folder's index cannot be read, so its sub-agents cannot be told${why ? ` (${why})` : ''}`);
  const idx = path.join(st.cli, INDEX), s = lst(idx);
  if (!s || s.error || s.isSymbolicLink() || !s.isFile()) return notRead(!s ? 'no index' : s.error || 'not a file');
  const SQL = sqlite();
  if (!SQL) return notRead('no database reader');
  let db = null; const out = [];
  try {
    db = new SQL.DatabaseSync(idx, { readOnly: true });
    const q = db.prepare('SELECT conversation_id FROM conversation_summaries WHERE parent_conversation_id = ?');
    let level = [id];
    for (let d = 0; d < MAX_DEPTH && level.length; d++) {
      const next = [];
      for (const p of level) for (const r of q.all(p)) { const c = String((r && r.conversation_id) || '').toLowerCase(); if (ID_RE.test(c) && c !== id && !out.includes(c)) { out.push(c); next.push(c); } }
      if (out.length > MAX_CHILDREN) return no('too-many-children', 'it has more sub-agents than one move carries');
      level = next;
    }
    if (level.length) {   // a level past the bound still has children of its own: not carried whole
      for (const p of level) if (q.all(p).length) return no('children-too-deep', 'its sub-agents nest deeper than one move carries');
    }
  } catch (e) { return notRead((e && (e.code || e.message)) || 'EIO'); }
  finally { try { if (db) db.close(); } catch { } }
  for (const p of [id, ...out]) for (const n of subagentsOf(st, p)) {
    const sid = n.replace(/\.json$/, '').toLowerCase();
    if (ID_RE.test(sid) && !out.includes(sid)) return no('sub-agent-not-indexed', 'a sub-agent its history names is not in its folder\'s index, so it cannot be moved whole');
  }
  return { ok: true, ids: out };
}

/** R7 (主开发 r11128): a conversation whose OWN index row names a parent is a SUB-AGENT — moved alone it is lost to its parent.
 *  → { id, title } of the parent | null (no row, no parent). An index that cannot be read is childrenOf's refusal, said first. */
function parentOf(st, id) {
  const idx = path.join(st.cli, INDEX), s = lst(idx);
  if (!s || s.error || s.isSymbolicLink() || !s.isFile()) return null;
  const SQL = sqlite();
  if (!SQL) return null;
  let db = null;
  try {
    db = new SQL.DatabaseSync(idx, { readOnly: true });
    const r = db.prepare('SELECT parent_conversation_id FROM conversation_summaries WHERE conversation_id = ?').get(id);
    const p = String((r && r.parent_conversation_id) || '').toLowerCase();
    if (!ID_RE.test(p)) return null;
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

/** the checks every mode runs first, over the WHOLE move set (the conversation and its children); every answer says `under` */
function check(a) {
  const unknown = (r) => ({ ...r, under: 'unknown' });
  const id = String(a.id || '').toLowerCase();
  if (!ID_RE.test(id)) return unknown(no('not-an-id', 'not a conversation id'));
  if (!a.from || !a.to || String(a.from.account) === String(a.to.account)) return unknown(no('not-a-pair', 'the move needs two different accounts'));
  const src = storeOf(a.from, a.mark), dst = storeOf(a.to, a.mark, { forTarget: true });
  if (!src.ok) return unknown(src);
  if (!dst.ok) return unknown(dst);
  const ch = childrenOf(src, id);
  if (!ch.ok) return unknown(ch);
  const set = [], side = [];
  for (const cid of [...ch.ids, id]) {   // the children first: the parent's database is the LAST name to move (the commit point)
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
  if (parent) return { ...no('is-sub-agent', 'it is a sub-agent of another conversation', { parent }), ...u };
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
 *  last entry; childrenOf refused more than MAX_CHILDREN before any act, so never more) — MOVE and FINISH answer them, the hub's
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
  if (!['CHECK', 'MOVE', 'FINISH'].includes(mode)) return say({ ...no('bad-mode', 'not a mode of the hand-over'), under: 'unknown' });
  return say(handOver(mode, a));
}
/** CHECK / MOVE / FINISH → the answer main() says. `gateOf` is the process gate (a suite hands one that acts inside the wait). */
function handOver(mode, a, { gateOf = gate } = {}) {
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
    const under = c.under === 'unknown' || !c.under ? 'unknown'
      : mode === 'FINISH' ? (c.under === 'this' || c.thisToo ? 'this' : c.under)
        : (c.under === 'none' ? 'none' : 'other');
    return { ...c, mode, under };
  }
  const parent = c.set[c.set.length - 1];
  const where = { under: c.under, thisToo: c.thisToo, where: c.where };
  if (mode === 'CHECK' || mode === 'MOVE') {
    // a first run: ANYTHING of the set under the target is not this move's (r11128 M1 / M3) — refused, nothing touched
    if (c.under !== 'none') return { ...no('target-holds', 'the other account already holds files of this conversation'), mode, ...where, under: 'other' };
    if (!parent.s.db || !parent.s.db.isFile()) return { ...no('no-database', 'the account holds no database of this conversation'), mode, ...where };
    if (mode === 'CHECK') return { ok: true, mode, children: c.children, ...where };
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
module.exports = { check, childrenOf, parentOf, stateOf, underOf, storeOf, presentIn, alive, handOver, moveFrom, verdictOf, ID_RE, STORE };
