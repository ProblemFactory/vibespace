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

/** the checks every mode runs first, over the WHOLE move set (the conversation and its children) */
function check(a) {
  const id = String(a.id || '').toLowerCase();
  if (!ID_RE.test(id)) return no('not-an-id', 'not a conversation id');
  if (!a.from || !a.to || String(a.from.account) === String(a.to.account)) return no('not-a-pair', 'the move needs two different accounts');
  const src = storeOf(a.from, a.mark), dst = storeOf(a.to, a.mark, { forTarget: true });
  if (!src.ok) return src;
  if (!dst.ok) return dst;
  const ch = childrenOf(src, id);
  if (!ch.ok) return ch;
  const set = [], side = [];
  for (const cid of [...ch.ids, id]) {   // the children first: the parent's database is the LAST name to move (the commit point)
    const s = presentIn(src, cid), t = presentIn(dst, cid);
    for (const x of [s.db, s.br, t.db, t.br]) if (x && x.error) return no('io', `a file of the conversation could not be read (${x.error})`);
    if ([s.db, s.br, t.db, t.br].some((x) => x && x.isSymbolicLink())) return no('link', 'a file of the conversation is a link');
    side.push(...s.side, ...t.side);
    if (cid !== id && !s.db && !s.br && !t.db && !t.br) continue;   // a child row whose files stand nowhere: nothing of it to carry
    set.push({ id: cid, s, t });
  }
  // r11011 (4): a file beside a database (the vendor's journal) — whether a program holds it or not, NOT MOVED (the judge names the act that clears it)
  if (side.length) return no('side-file', 'a file beside its database (the program\'s journal) is left from its last run', { found: side.slice(0, 8) });
  const dS = devOf(src.cli), dT = devOf(dst.cli);
  if (dS == null || dT == null || dS !== dT) return no('different-storage', 'the two accounts\' stores are on different storage, so nothing is copied or moved');
  return { ok: true, id, src, dst, set, children: set.length - 1 };
}

function moveFrom(c) {
  const { src, dst, set } = c;
  try {
    for (const d of [dst.cli, dst.conv, dst.brain]) { if (!lst(d)) fs.mkdirSync(d, { mode: 0o700 }); }
    for (const x of set) {   // each conversation of the set: its brain by rename, its database LAST by a link and then the unlink of the old name
      const sb = path.join(src.brain, x.id), tb = path.join(dst.brain, x.id);
      if (lst(sb) && !lst(tb)) fs.renameSync(sb, tb);
      const sd = path.join(src.conv, x.id + '.db'), td = path.join(dst.conv, x.id + '.db');
      const S = lst(sd), T = lst(td);
      if (S && !T) { fs.linkSync(sd, td); fs.unlinkSync(sd); }
      else if (S && T) {
        if (S.ino === T.ino && S.dev === T.dev) fs.unlinkSync(sd);   // a move cut between its link and its unlink: the same file
        else return no('two-copies', 'both accounts hold a different copy of the conversation; nothing was removed', { step: 'move' });
      }
    }
    for (const d of [src.conv, src.brain, dst.conv, dst.brain]) syncDir(d);
  } catch (e) { return no('io', `the move stopped (${(e && e.code) || 'EIO'}); the record keeps it moving and the next try goes on`, { step: 'move' }); }
  for (const x of set) {
    const end = presentIn(dst, x.id), left = presentIn(src, x.id);
    if (left.db || left.br || (x.s.db || x.t.db ? !end.db : false)) return no('io', 'the files are not whole under the target after the move', { step: 'verify' });
  }
  return { ok: true, moved: true, children: c.children };
}

function main() {
  const mode = String(process.argv[2] || '').toUpperCase();
  let a = null; try { a = JSON.parse(process.argv[3] || '{}'); } catch { a = null; }
  if (!a) return say(no('bad-args', 'the hand-over was not told what to do'));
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
  const c = check(a);
  if (!c.ok) return say({ ...c, mode, under: 'unknown' });
  const startedUnder = c.set.some((x) => x.t.db || x.t.br);   // anything of the set already under the target: FINISH goes forward only
  const parent = c.set[c.set.length - 1];
  if (mode === 'CHECK') {
    if (startedUnder) return say({ ...no('target-holds', 'the other account already holds files of this conversation'), mode, under: 'some' });
    if (!parent.s.db || !parent.s.db.isFile()) return say({ ...no('no-database', 'the account holds no database of this conversation'), mode, under: 'none' });
    return say({ ok: true, mode, children: c.children });
  }
  if (mode === 'MOVE' || mode === 'FINISH') {
    if (mode === 'MOVE' && startedUnder) return say({ ...no('target-holds', 'the other account already holds files of this conversation'), mode, under: 'some' });
    // r11084: FINISH settles a cut move by its OWN direction — FORWARD once anything of it stands under the target, BACK (nothing moved) where nothing does
    if (mode === 'FINISH' && !startedUnder) return say({ ...no('not-started', 'nothing of it stands under the target: it goes back to its account'), mode, under: 'none' });
    if (!startedUnder && (!parent.s.db || !parent.s.db.isFile())) return say({ ...no('no-database', 'the account holds no database of this conversation'), mode, under: 'none' });
    const g = gate(a.ids, a.waitMs);
    if (!g.ok) return say({ ...g, mode, under: startedUnder ? 'some' : 'none' });
    if (c.set.every((x) => !x.s.db && !x.s.br) && parent.t.db) return say({ ok: true, mode, moved: true, already: true, children: c.children });   // FINISH: it had landed
    return say({ ...moveFrom(c), mode, under: startedUnder ? 'some' : 'none' });
  }
  return say(no('bad-mode', 'not a mode of the hand-over'));
}
if (require.main === module) main();
module.exports = { check, childrenOf, storeOf, presentIn, alive, ID_RE, STORE };
