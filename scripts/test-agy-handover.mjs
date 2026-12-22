#!/usr/bin/env node
// THE HAND-OVER CHILD (row B-4373 step two, slice 1a; 主开发 r10991 / r10992 / r11011): data/bin/agy-handover.js run as the hub runs it
// (process.execPath, its mode, ONE JSON argument, PATH and LANG only) on REAL folders in a scratch dir — no vendor program, no real
// account, no real sign-in (a stand-in word in a scratch folder, compared byte for byte at the end).
//   ① MOVE: a stopped conversation's two items go from S's store to T's — brain/<id> renamed, conversations/<id>.db linked to its new
//      name and then unlinked (the SAME inode: nothing copied); S holds nothing of it after.
//   ② THE CHILDREN (r11011 (1), measured M5–M7): a sub-agent the source index's parent column names (and ITS sub) moves with it, the
//      parent's database last; an index that cannot be read refuses `index-not-read`; a sub the brain names but the index lacks refuses
//      `sub-agent-not-indexed` — nothing moved on either.
//   ③ REFUSALS BY NAME, nothing moved: a side file beside a database (`side-file`, r11011 (4): whether a program holds it or not), a
//      link on the way (`link`), the target already holding files of it (`target-holds`), a root without the product's mark
//      (`no-mark`), no database (`no-database`), not an id (`not-an-id`).
//   ④ THE GATE: a LIVE process named as the conversation's CLI (pid + start token + boot id) holds the move (`running`) and lives on (never
//      a signal); once it is gone the same MOVE goes through.
//   ⑤ A CUT AT EVERY STEP: after the brain's rename / after the database's link / after the whole move — a MOVE refuses `target-holds`,
//      FINISH goes FORWARD to the whole move (the same inode, nothing left under S); cut BEFORE anything stood under the target, FINISH
//      moves NOTHING and answers `not-started` (the row goes back — 主开发 r11084).
//   ⑥ WHERE: exactly one root holds it, the other is not «unread».
//   ⑦ THE SIGN-IN FILE: the child's source never spells its name; every run left both stand-in files byte-identical and in place.
//   ⑧ r11128 M3 — NO ITEM MOVES PAST ONE THAT CANNOT FOLLOW: FINISH meets two copies (a brain under both stores; two different
//      databases) or a foreign split (the database over without its brain — what this mover's order never leaves) and refuses `two-copies`
//      with NOTHING touched; every answer says what stands under the target (`under`: none / this / other); a cut of THIS move reads `this`.
//   ⑨ r11128 R7: a sub-agent's own conversation (its index row names a parent) is refused `is-sub-agent`, naming the parent. r15139: so is
//      a workflow's worker (agent «self», depth 0, no parent), its parent unnamed; one cut before that rule is finished.
//   ⑩ FINISH's gate: a live CLI holds a FINISH as it holds a MOVE (never a signal).
//   ⑪ r11177: K3 a check refusal keeps what it knows of this move (FINISH «this», MOVE «other»); K4 the whole check again after the
//      gate's wait (a brain or a journal that came inside it) and no rename skipped (two copies, before the act); K6 a failure before any
//      act of this move says «none».
//   ⑫ r11244 A: MOVE and FINISH (its «already» answer too) name the ids of the sub-agents they moved — never the conversation itself,
//      never a row whose files stand nowhere; no sub-agent ⇒ the empty list.
//   ⑬ r11246 THE SECOND MOVE: B's index empty (L1), listing others only (L3), absent (L4 — with the set it moves; with none it refuses AS
//      ABSENT); a sub-agent made on B (L2), and one a carried member made; A to B to C to A; 200 whole and 201 refused (bad-args); FINISH
//      across the cut; the brain's list read honestly (unreadable = io; its record's conversationId); an id B's index places elsewhere; a
//      carried sub-agent that stands nowhere dropped; an unknown named one refused — in FINISH saying what stands («this»).
//      r11322 THE FOLLOW: F1 a walk refused before it learned the whole set says «unknown» in FINISH (never «none»); F2 a record that is not a
//      record, a link, a list that is not a folder — sub-agent-record-unread; F3 (a) carried entries that are no id (bad-args, nothing outside
//      touched), (b) carried + index children together over 200, (d) children-too-deep; F4 the bound at ONE run (stand-in files).
//   ⑭ r11328: (a) an index busy at that moment («index-busy») told from one that stands unreadable; (b) a link loop on the list stands
//      (sub-agent-record-unread); (e) a refusal of the lists proves «none» in FINISH; 5 a brain folder that is a link refused before the read.
//   ⑮ r11423: PLAN (FINISH's check, read-only); standing and passing errors planted through the child's one IO door (a record, the
//      brain folder, the index's stat); the sorting itself, pure; ③'s store link said as the target account's folder.
// NOT HERE: two stores on different file systems (`different-storage`) — one scratch folder is one file system.
// Run: node scripts/test-agy-handover.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHILD = path.join(REPO, 'data/bin/agy-handover.js');
const COPIES = mutantCopies('agy-handover', REPO);
/** a red control: the child's copy with one named edit (its requires reach the tree's own files) → its path */
const childCopy = (tag, from, to, what) => COPIES.write('data/bin/agy-handover.js', anchored(fs.readFileSync(CHILD, 'utf8'), from, to, what), tag);
const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const { ok, report } = checker();
const ROOT = scratchDir('agy-handover');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let n = 0;
const ID = () => `d${String(++n).padStart(7, '0')}-0000-4000-8000-000000000000`;
const STORE = (end) => path.join(end.root, '.gemini', 'antigravity-cli');
function world(tag) {
  const d = path.join(ROOT, tag);
  const mk = (name) => {
    const root = path.join(d, 'agy-subs', name);
    for (const sub of ['conversations', 'brain']) fs.mkdirSync(path.join(root, '.gemini', 'antigravity-cli', sub), { recursive: true });
    fs.writeFileSync(path.join(root, H8.ACCOUNT_MARK), '');
    fs.writeFileSync(path.join(root, H8.TOKEN_REL), `STAND-IN-${name}`, { mode: 0o600 });
    return { account: name, root, own: false };
  };
  const W = { S: mk('agy-aaaaaaaaaaaa'), T: mk('agy-bbbbbbbbbbbb') };
  index(W.S, []);
  return W;
}
function index(end, rows) {
  const db = new DatabaseSync(path.join(STORE(end), 'conversation_summaries.db'));
  db.exec("CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))");
  const ins = db.prepare('INSERT OR REPLACE INTO conversation_summaries (conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?)');
  for (const r of rows) ins.run(r.id, r.title || 'stand-in', '2026-12-10 01:00:00.000000000+00:00', '[]', r.parent || '', r.depth || 0, '2026-12-10 01:00:00.000000000+00:00');
  if (rows.some((r) => r.agent)) {   // r15139: the index of a newer program has the agent's name; every other leg's index is an older one's, without the column
    db.exec("ALTER TABLE conversation_summaries ADD COLUMN agent_name text NOT NULL DEFAULT ''");
    for (const r of rows) if (r.agent) db.prepare('UPDATE conversation_summaries SET agent_name = ? WHERE conversation_id = ?').run(r.agent, r.id);
  }
  db.close();
}
function conv(end, id, { subs = [] } = {}) {
  const db = new DatabaseSync(path.join(STORE(end), 'conversations', id + '.db'));
  db.exec('CREATE TABLE stand_in (k TEXT)'); db.prepare('INSERT INTO stand_in (k) VALUES (?)').run(id); db.close();
  const sg = path.join(STORE(end), 'brain', id, '.system_generated');
  fs.mkdirSync(path.join(sg, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(sg, 'logs', 'transcript.jsonl'), '');
  if (subs.length) { fs.mkdirSync(path.join(sg, 'subagents'), { recursive: true }); for (const s of subs) fs.writeFileSync(path.join(sg, 'subagents', s + '.json'), JSON.stringify({ conversationId: s })); }
}
const has = (end, id) => ({ db: fs.existsSync(path.join(STORE(end), 'conversations', id + '.db')), brain: fs.existsSync(path.join(STORE(end), 'brain', id)) });
const inoOf = (end, id) => { try { return fs.statSync(path.join(STORE(end), 'conversations', id + '.db')).ino; } catch { return null; } };
const nowhere = (W, id) => !has(W.T, id).db && !has(W.T, id).brain;
const whole = (end, id) => has(end, id).db && has(end, id).brain;
function run(mode, a, child = CHILD) {   // child: a red control's copy
  const r = spawnSync(process.execPath, [child, mode, JSON.stringify(a)], { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8' } });
  const line = String(r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(line); } catch { return { unparsed: String(r.stdout || ''), stderr: String(r.stderr || '').slice(0, 400), status: r.status }; }
}
const args = (W, id, extra = {}) => ({ id, from: W.S, to: W.T, mark: H8.ACCOUNT_MARK, ids: { wrapper: null, cli: null }, waitMs: 0, ...extra });
const tokens = [];
const keepTokens = (W) => { for (const e of [W.S, W.T]) tokens.push({ f: path.join(e.root, H8.TOKEN_REL), was: fs.readFileSync(path.join(e.root, H8.TOKEN_REL)) }); };

console.log('① MOVE: the two items go from S to T, the database by its own inode');
{
  const W = world('one'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  const ino = inoOf(W.S, A);
  const r = run('MOVE', args(W, A));
  ok(r.ok === true && r.moved === true && r.children === 0, 'MOVE answers ok, moved, no children', r);
  ok(whole(W.T, A) && !has(W.S, A).db && !has(W.S, A).brain, 'T holds both items, S holds neither', { S: has(W.S, A), T: has(W.T, A) });
  ok(ino !== null && inoOf(W.T, A) === ino, 'the database under T is the SAME file (its inode) — nothing was copied', { was: ino, now: inoOf(W.T, A) });
  const c = run('CHECK', args(W, A));
  ok(c.ok === false && c.code === 'target-holds', 'a CHECK after the move refuses: the other account holds its files', c);
}

console.log('② THE CHILDREN: a sub-agent and its own sub move with the parent; an unread index or an unlisted sub refuses');
{
  const W = world('children'); keepTokens(W);
  const P = ID(), C1 = ID(), C2 = ID(), other = ID();
  conv(W.S, P, { subs: [C1] }); conv(W.S, C1, { subs: [C2] }); conv(W.S, C2); conv(W.S, other);
  index(W.S, [{ id: P }, { id: C1, parent: P, depth: 1 }, { id: C2, parent: C1, depth: 2 }, { id: other }]);
  const r = run('MOVE', args(W, P));
  ok(r.ok === true && r.moved === true && r.children === 2, 'MOVE carries the two sub-agents found by the index\'s parent column', r);
  ok([P, C1, C2].every((x) => whole(W.T, x) && !has(W.S, x).db && !has(W.S, x).brain), 'the parent and both subs stand whole under T, nothing of them under S', [P, C1, C2].map((x) => ({ S: has(W.S, x), T: has(W.T, x) })));
  ok(whole(W.S, other) && nowhere(W, other), 'another conversation of S is not touched', { S: has(W.S, other), T: has(W.T, other) });
}
{
  // r11246 D5: an index that STANDS and cannot be read («not read»), and one that is ABSENT («has no index» — never «cannot be read»)
  const W = world('unread-index'); keepTokens(W);
  const P = ID(); conv(W.S, P);
  fs.unlinkSync(path.join(STORE(W.S), 'conversation_summaries.db')); fs.mkdirSync(path.join(STORE(W.S), 'conversation_summaries.db'));   // a folder in its place
  const r = run('MOVE', args(W, P));
  ok(r.ok === false && r.code === 'index-not-read', 'an index that cannot be read refuses by name (never «no sub-agents»)', r);
  ok(whole(W.S, P) && nowhere(W, P), 'nothing moved', { S: has(W.S, P), T: has(W.T, P) });
  const W2 = world('absent-index'); keepTokens(W2);
  const P2 = ID(); conv(W2.S, P2);
  fs.unlinkSync(path.join(STORE(W2.S), 'conversation_summaries.db'));
  const r2 = run('MOVE', args(W2, P2));
  ok(r2.ok === false && r2.code === 'index-absent' && r2.under === 'none', 'r11246 D5: an ABSENT index with no set handed refuses as absent (RED at 42b8cf504: «index-not-read», cannot be read)', r2);
  ok(whole(W2.S, P2) && nowhere(W2, P2), 'nothing moved', { S: has(W2.S, P2), T: has(W2.T, P2) });
}
{
  const W = world('unlisted-sub'); keepTokens(W);
  const P = ID(), X = ID(); conv(W.S, P, { subs: [X] }); conv(W.S, X); index(W.S, [{ id: P }]);
  const r = run('MOVE', args(W, P));
  ok(r.ok === false && r.code === 'sub-agent-not-indexed', 'a sub its brain names that the index does not list refuses by name', r);
  ok(whole(W.S, P) && whole(W.S, X) && nowhere(W, P) && nowhere(W, X), 'nothing moved', { P: has(W.T, P), X: has(W.T, X) });
}

console.log('③ REFUSALS BY NAME, nothing moved');
{
  const cases = [
    ['side-file', (W, A) => fs.writeFileSync(path.join(STORE(W.S), 'conversations', A + '.db-wal'), 'x'), 'a file beside its database'],
    ['store-link', (W) => { const d = path.join(STORE(W.T), 'conversations'); fs.rmSync(d, { recursive: true }); const real = path.join(path.dirname(W.T.root), 'elsewhere'); fs.mkdirSync(real, { recursive: true }); fs.symlinkSync(real, d); }, 'a link on the way under T'],
    ['target-holds', (W, A) => fs.mkdirSync(path.join(STORE(W.T), 'brain', A)), 'T already holds a folder of it'],
    ['no-mark', (W) => fs.unlinkSync(path.join(W.S.root, H8.ACCOUNT_MARK)), 'S\'s root carries no mark of the product'],
    ['no-database', (W, A) => fs.unlinkSync(path.join(STORE(W.S), 'conversations', A + '.db')), 'S holds no database of it'],
  ];
  for (const [code, spoil, what] of cases) {
    const W = world('refuse-' + code); keepTokens(W);
    const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
    spoil(W, A);
    const r = run('MOVE', args(W, A));
    ok(r.ok === false && r.code === code, `${what}: MOVE refuses «${code}»`, r);
    ok(!has(W.T, A).db && (code === 'target-holds' || !has(W.T, A).brain) && (code === 'no-database' || has(W.S, A).db) && (code !== 'store-link' || r.end === 'to'), `${what}: nothing moved${code === 'store-link' ? ' — and the link is said as the TARGET account\'s folder (r11423 R2 (a))' : ''}`, { S: has(W.S, A), T: has(W.T, A), end: r.end });
  }
  const W = world('not-an-id'); keepTokens(W);
  const r = run('MOVE', args(W, '../../etc'));
  ok(r.ok === false && r.code === 'not-an-id', 'a path in place of an id refuses «not-an-id»', r);
}

console.log('④ THE GATE: a live CLI holds the move (never a signal); gone, the same MOVE goes through');
{
  const W = world('gate'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  fs.writeFileSync(path.join(ROOT, 'sleeper.js'), 'setTimeout(() => {}, 60000);\n');
  const sleeper = spawn(process.execPath, [path.join(ROOT, 'sleeper.js')], { stdio: 'ignore' });   // the stand-in CLI: this suite's own process
  process.on('exit', () => { try { sleeper.kill('SIGKILL'); } catch { } });
  await sleep(300);
  const tok = PI.startTokenOf(sleeper.pid);
  const cli = { pid: sleeper.pid, start: tok.token, boot: PI.bootToken() };
  ok(!!cli.start, 'the stand-in CLI\'s start token is read', tok);
  const r = run('MOVE', args(W, A, { ids: { wrapper: null, cli }, waitMs: 400 }));
  ok(r.ok === false && r.code === 'running' && Array.isArray(r.live) && r.live.includes(sleeper.pid), 'a live CLI holds the move: «running», naming its pid', r);
  ok(sleeper.exitCode === null && sleeper.signalCode === null, 'the CLI lives on: the gate never signals', { exit: sleeper.exitCode, signal: sleeper.signalCode });
  ok(whole(W.S, A) && nowhere(W, A), 'nothing moved while it lived', { S: has(W.S, A), T: has(W.T, A) });
  sleeper.kill('SIGTERM');   // the suite's own process, by its own handle
  await new Promise((res) => (sleeper.exitCode !== null || sleeper.signalCode !== null ? res() : sleeper.once('exit', res)));
  const r2 = run('MOVE', args(W, A, { ids: { wrapper: null, cli }, waitMs: 400 }));
  ok(r2.ok === true && r2.moved === true && whole(W.T, A), 'the CLI gone, the same MOVE goes through', r2);
}

console.log('⑤ A CUT AT EVERY STEP: FINISH goes forward, MOVE refuses');
{
  const cuts = [
    ['the brain renamed', (W, A) => fs.renameSync(path.join(STORE(W.S), 'brain', A), path.join(STORE(W.T), 'brain', A))],
    ['the database linked, not unlinked', (W, A) => { fs.renameSync(path.join(STORE(W.S), 'brain', A), path.join(STORE(W.T), 'brain', A)); fs.linkSync(path.join(STORE(W.S), 'conversations', A + '.db'), path.join(STORE(W.T), 'conversations', A + '.db')); }],
    ['the whole move done', (W, A) => { fs.renameSync(path.join(STORE(W.S), 'brain', A), path.join(STORE(W.T), 'brain', A)); fs.renameSync(path.join(STORE(W.S), 'conversations', A + '.db'), path.join(STORE(W.T), 'conversations', A + '.db')); }],
  ];
  for (const [what, cut] of cuts) {
    const W = world('cut-' + what.replace(/\W+/g, '-')); keepTokens(W);
    const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
    const ino = inoOf(W.S, A);
    cut(W, A);
    const m = run('MOVE', args(W, A));
    ok(m.ok === false && m.code === 'target-holds', `${what}: a MOVE refuses (only FINISH goes on)`, m);
    const f = run('FINISH', args(W, A));
    ok(f.ok === true && f.moved === true, `${what}: FINISH answers moved`, f);
    ok(whole(W.T, A) && !has(W.S, A).db && !has(W.S, A).brain && inoOf(W.T, A) === ino, `${what}: the whole conversation stands under T, the same database, nothing under S`, { S: has(W.S, A), T: has(W.T, A), ino: [ino, inoOf(W.T, A)] });
  }
}

{
  const W = world('cut-before-any'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  const f = run('FINISH', args(W, A));
  ok(f.ok === false && f.code === 'not-started' && f.under === 'none', 'cut before anything stood under the target: FINISH answers «not-started», under none', f);
  ok(whole(W.S, A) && nowhere(W, A), 'cut before anything: FINISH moved nothing (it goes back)', { S: has(W.S, A), T: has(W.T, A) });
}

console.log('⑧ M3: two copies or a foreign split — FINISH refuses with nothing touched; every answer says what stands under the target');
{
  const scenes = [
    ['a brain under both stores', (W, A) => { fs.mkdirSync(path.join(STORE(W.T), 'brain', A)); }, 'other'],
    ['two different databases', (W, A) => { const d = new DatabaseSync(path.join(STORE(W.T), 'conversations', A + '.db')); d.exec('CREATE TABLE other (k TEXT)'); d.close(); }, 'other'],
    ['the database over without its brain (a foreign split)', (W, A) => { fs.renameSync(path.join(STORE(W.S), 'conversations', A + '.db'), path.join(STORE(W.T), 'conversations', A + '.db')); }, 'other'],
  ];
  for (const [what, spoil, under] of scenes) {
    const W = world('two-' + what.replace(/\W+/g, '-').slice(0, 30)); keepTokens(W);
    const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
    spoil(W, A);
    const before = JSON.stringify([has(W.S, A), has(W.T, A), inoOf(W.S, A), inoOf(W.T, A)]);
    const f = run('FINISH', args(W, A));
    ok(f.ok === false && f.code === 'two-copies' && f.under === under, `${what}: FINISH refuses «two-copies», under «${under}»`, f);
    ok(JSON.stringify([has(W.S, A), has(W.T, A), inoOf(W.S, A), inoOf(W.T, A)]) === before, `${what}: NOTHING was touched (no rename past an item that cannot follow)`, { before, after: [has(W.S, A), has(W.T, A)] });
    const m = run('MOVE', args(W, A));
    ok(m.ok === false && m.code === 'target-holds' && m.under === 'other', `${what}: a MOVE refuses «target-holds», under «other»`, m);
  }
  const W = world('under-this'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  fs.renameSync(path.join(STORE(W.S), 'brain', A), path.join(STORE(W.T), 'brain', A));
  const c = run('CHECK', args(W, A));
  ok(c.ok === false && c.code === 'target-holds' && c.under === 'other' && c.where && c.where.half === 1, 'a cut of this move (the brain over, the database not yet): CHECK reads it as «half» and a first run refuses it', c);
  const W2 = world('under-none'); keepTokens(W2);
  const A2 = ID(); conv(W2.S, A2); index(W2.S, [{ id: A2 }]);
  const c2 = run('CHECK', args(W2, A2));
  ok(c2.ok === true && c2.under === 'none', 'nothing of it under the target: CHECK answers ok, under «none»', c2);
}

console.log('⑨ R7: a sub-agent\'s own conversation is refused, naming its parent');
{
  const W = world('sub-own'); keepTokens(W);
  const P = ID(), C = ID();
  conv(W.S, P, { subs: [C] }); conv(W.S, C);
  index(W.S, [{ id: P, title: 'Parent study' }, { id: C, parent: P, depth: 1 }]);
  const r = run('CHECK', args(W, C));
  ok(r.ok === false && r.code === 'is-sub-agent' && r.parent && r.parent.id === P && r.parent.title === 'Parent study', 'the sub-agent\'s own CHECK refuses «is-sub-agent», naming its parent (id and title)', r);
  const m = run('MOVE', args(W, C));
  ok(m.ok === false && m.code === 'is-sub-agent' && whole(W.S, C) && nowhere(W, C), 'its MOVE refuses the same, nothing moved', m);
  const F = ID(); conv(W.S, F); index(W.S, [{ id: F, parent: P }]);   // r15150: depth 0 and a parent named (the list shows it): the mover's rule of it is unchanged
  const f = run('MOVE', args(W, F));
  ok(f.ok === false && f.code === 'is-sub-agent' && f.parent && f.parent.id === P && whole(W.S, F) && nowhere(W, F), 'a row of depth 0 that names a parent is refused alone, naming it, as before', f);
  // …and one that names a parent, cut with its brain over, STAYS HELD in FINISH, as before (only a «self» row with no parent goes forward: below)
  fs.renameSync(path.join(STORE(W.S), 'brain', C), path.join(STORE(W.T), 'brain', C));
  const LET = childCopy('sub-own-forward', "if (parent && (parent.id || u.under === 'none')) return", "if (parent && u.under === 'none') return", 'a cut move of a named parent\'s let go forward');   // stale-pins: kept — a line planted in the red copy
  const cut = run('FINISH', args(W, C)), let1 = run('FINISH', args(W, C), LET);
  ok(cut.ok === false && cut.code === 'is-sub-agent' && cut.under === 'this' && cut.parent && cut.parent.id === P, 'a sub-agent whose parent the index names, cut with its brain over: FINISH refuses it with what stands («this»), naming the parent', cut);
  ok(let1.ok === true && let1.moved === true, 'RED: refused only while nothing stands under the target, it is moved away from its parent', let1);
}
{
  // r15139 (report fb-17e12f6c47): «self» (src/agy-store.js selfRow) — a workflow's worker, whose row says «self», depth 0 and no parent
  const W = world('sub-self'); keepTokens(W);
  const A = ID(), N = ID(), K = ID(); for (const x of [A, N, K]) conv(W.S, x);
  index(W.S, [{ id: A, agent: 'self' }, { id: N, agent: 'night-review' }, { id: K, agent: 'self' }]);
  const UNNAMED = childCopy('sub-self-release', "if (!ID_RE.test(p)) return AS.selfRow(r) ? { id: null, title: '' } : null;", 'if (!ID_RE.test(p)) return null;', 'a row that names no parent is a conversation');   // stale-pins: kept — the release's line planted in the red copy
  const red = run('CHECK', args(W, A), UNNAMED), r = run('MOVE', args(W, A));
  ok(r.ok === false && r.code === 'is-sub-agent' && r.parent && r.parent.id === null && whole(W.S, A) && nowhere(W, A), 'a row whose agent is «self» is a sub-agent\'s though it names no parent: refused alone, no parent named, nothing moved', r);
  ok(red.ok === true, 'RED: without that word of the rule its CHECK lets it go alone', red);
  const n = run('MOVE', args(W, N));
  ok(n.ok === true && n.moved === true && whole(W.T, N), 'a conversation with any OTHER agent\'s name moves as before', n);
  // cut by a hub of before this rule (its brain over): it goes FORWARD, never held half on each side for good
  fs.renameSync(path.join(STORE(W.S), 'brain', K), path.join(STORE(W.T), 'brain', K));
  const HELD = childCopy('sub-self-held', "if (parent && (parent.id || u.under === 'none')) return", 'if (parent) return', 'a cut move of it refused');   // stale-pins: kept — a line planted in the red copy
  const held = run('FINISH', args(W, K), HELD), f = run('FINISH', args(W, K));
  ok(held.ok === false && held.code === 'is-sub-agent' && held.under === 'this', 'RED: refused there too, a move cut before this rule could never be finished', held);
  ok(f.ok === true && f.moved === true && whole(W.T, K), 'a move of such a row cut before this rule is finished', f);
}

console.log('⑩ FINISH\'s gate: a live CLI holds a FINISH (never a signal)');
{
  const W = world('finish-gate'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  fs.renameSync(path.join(STORE(W.S), 'brain', A), path.join(STORE(W.T), 'brain', A));   // a cut of this move
  const live = spawn(process.execPath, [path.join(ROOT, 'sleeper.js')], { stdio: 'ignore' });
  process.on('exit', () => { try { live.kill('SIGKILL'); } catch { } });
  await sleep(300);
  const cli = { pid: live.pid, start: PI.startTokenOf(live.pid).token, boot: PI.bootToken() };
  const f = run('FINISH', args(W, A, { ids: { wrapper: null, cli }, waitMs: 400 }));
  ok(f.ok === false && f.code === 'running' && f.under === 'this' && live.exitCode === null && live.signalCode === null, 'a live CLI holds the FINISH: «running», under «this», the CLI lives on', f);
  ok(has(W.T, A).brain && has(W.S, A).db && !has(W.T, A).db, 'nothing more moved while it lived', { S: has(W.S, A), T: has(W.T, A) });
  live.kill('SIGTERM');
  await new Promise((res) => (live.exitCode !== null || live.signalCode !== null ? res() : live.once('exit', res)));
  const f2 = run('FINISH', args(W, A, { ids: { wrapper: null, cli }, waitMs: 400 }));
  ok(f2.ok === true && f2.moved === true && whole(W.T, A) && !has(W.S, A).db, 'the CLI gone, the same FINISH goes forward', f2);
}

console.log('⑥ WHERE: exactly one root holds it');
{
  const W = world('where'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  run('MOVE', args(W, A));
  const r = run('WHERE', { id: A, roots: [W.S, W.T], mark: H8.ACCOUNT_MARK });
  ok(r.ok === true && JSON.stringify(r.held) === JSON.stringify([W.T.account]) && Array.isArray(r.unread) && r.unread.length === 0, 'WHERE names T alone, no root unread', r);
}

console.log('⑪ r11177: a check refusal keeps what it knows of this move (K3); nothing read before the gate is trusted after it, nothing skipped (K4); a failure before any act says «none» (K6)');
{
  // K3 — FINISH: a part this move moved stands under the target (a sub-agent moved whole) beside two copies of the parent AND a journal:
  // the check refuses «side-file», and that refusal must say «this» (the row stays moving), never «other» (the table would send it back)
  const W = world('k3-finish'); keepTokens(W);
  const P = ID(), C = ID();
  conv(W.S, P, { subs: [C] }); conv(W.S, C);
  index(W.S, [{ id: P, title: 'Parent study' }, { id: C, parent: P, depth: 1 }]);
  fs.renameSync(path.join(STORE(W.S), 'brain', C), path.join(STORE(W.T), 'brain', C));
  fs.renameSync(path.join(STORE(W.S), 'conversations', C + '.db'), path.join(STORE(W.T), 'conversations', C + '.db'));   // C: moved whole (this move's act)
  fs.cpSync(path.join(STORE(W.S), 'brain', P), path.join(STORE(W.T), 'brain', P), { recursive: true });   // P: a brain under both (two copies)
  fs.writeFileSync(path.join(STORE(W.S), 'conversations', P + '.db-journal'), 'hot');   // and a journal beside P's database
  const f = run('FINISH', args(W, P));
  ok(f.ok === false && f.code === 'side-file' && f.under === 'this', 'K3: FINISH — a refusal of the check keeps «this» where an act of this move stands (RED at 6943bf63f: «other», and the table took the row back with C under T)', f);
  // K3 — MOVE: nothing of this move stands before its first rename: a refusal says «none» or «other», never «this»
  const W2 = world('k3-move'); keepTokens(W2);
  const A = ID(); conv(W2.S, A); index(W2.S, [{ id: A }]);
  fs.renameSync(path.join(STORE(W2.S), 'brain', A), path.join(STORE(W2.T), 'brain', A));   // the brain over (a «half»)
  fs.writeFileSync(path.join(STORE(W2.S), 'conversations', A + '.db-journal'), 'hot');
  const m = run('MOVE', args(W2, A));
  ok(m.ok === false && m.code === 'side-file' && m.under === 'other', 'K3: MOVE — a refusal of the check says «other» (nothing of a first run stands; RED at 6943bf63f: «this», and the table kept a row moving over a leftover)', m);
}
{
  // K4 (ii) — a brain that comes under the target DURING the gate's wait: the check runs again after the gate and refuses, nothing touched
  const HC = require(CHILD);
  const W = world('k4-after-gate'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  const plant = () => { fs.mkdirSync(path.join(STORE(W.T), 'brain', A)); return { ok: true }; };
  const r = typeof HC.handOver === 'function' ? HC.handOver('MOVE', args(W, A), { gateOf: plant }) : { missing: 'no second check after the gate at this tip' };
  ok(r.ok === false && r.code === 'target-holds' && r.under === 'other' && whole(W.S, A) && !has(W.T, A).db, 'K4 (ii): a brain planted inside the gate\'s wait — the check runs AGAIN after the gate: refused, nothing moved (RED at 6943bf63f: no second check)', { r, S: has(W.S, A), T: has(W.T, A) });
  // …and a journal that appears inside the wait (a CLI killed in it) is read again too
  const W2 = world('k4-side-after-gate'); keepTokens(W2);
  const A2 = ID(); conv(W2.S, A2); index(W2.S, [{ id: A2 }]);
  const plant2 = () => { fs.writeFileSync(path.join(STORE(W2.S), 'conversations', A2 + '.db-journal'), 'hot'); return { ok: true }; };
  const r2 = typeof HC.handOver === 'function' ? HC.handOver('MOVE', args(W2, A2), { gateOf: plant2 }) : { missing: 'no second check after the gate at this tip' };
  ok(r2.ok === false && r2.code === 'side-file' && whole(W2.S, A2) && nowhere(W2, A2), 'K4 (ii): a journal that appears inside the gate\'s wait is read again: refused, nothing moved (RED at 6943bf63f: the database moved without it)', { r2, S: has(W2.S, A2) });
  // K4 (i) — moveFrom never SKIPS a brain that stands under both stores at its rename: two copies, before the act
  const W3 = world('k4-no-skip'); keepTokens(W3);
  const A3 = ID(); conv(W3.S, A3); index(W3.S, [{ id: A3 }]);
  const c = HC.check(args(W3, A3));
  fs.mkdirSync(path.join(STORE(W3.T), 'brain', A3));   // after the check, before the rename
  const r3 = typeof HC.moveFrom === 'function' ? HC.moveFrom(c) : { missing: 'moveFrom not reachable at this tip' };
  ok(c.ok === true && r3.ok === false && r3.code === 'two-copies' && r3.under === 'other' && whole(W3.S, A3) && !has(W3.T, A3).db, 'K4 (i): a brain under both stores at its rename is refused «two-copies» — never skipped while the database moves on (RED at 6943bf63f: the split)', { r3, S: has(W3.S, A3), T: has(W3.T, A3) });
}
{
  // K6 (r11205 N7: a block root cannot pass — a folder's mode stops no root runner) — the target's folders cannot be made: their parent
  // does not exist, so the first mkdir fails before any act of this move: «none» (the row goes back)
  const HC = require(CHILD);
  const W = world('k6-mkdir'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  const c = HC.check(args(W, A));
  const nowhereDir = path.join(ROOT, 'k6-no-such-parent', 'antigravity-cli');
  const m = c.ok && typeof HC.moveFrom === 'function' ? HC.moveFrom({ ...c, dst: { ...c.dst, cli: nowhereDir, conv: path.join(nowhereDir, 'conversations'), brain: path.join(nowhereDir, 'brain') } }) : { missing: true, c };
  ok(m.ok === false && m.code === 'io' && m.under === 'none' && whole(W.S, A), 'K6: a failure before any act of this move says «none» — the row goes back, never «cut partway» (a block no runner passes, root included)', m);
}
{
  // r11205 N6 — a target whose stat FAILS (not «absent») is the failure it is, never «two copies»: its folder stands under a plain file
  const HC = require(CHILD);
  const W = world('n6-unread-target'); keepTokens(W);
  const A = ID(); conv(W.S, A); index(W.S, [{ id: A }]);
  const c = HC.check(args(W, A));
  const plain = path.join(ROOT, 'n6-a-plain-file'); fs.writeFileSync(plain, 'not a folder');
  const r = c.ok ? HC.moveFrom({ ...c, dst: { ...c.dst, brain: plain } }) : { c };
  ok(r.ok === false && r.code === 'io' && r.under === 'none' && whole(W.S, A), 'N6: a target that cannot be read answers «io», nothing moved (RED at c309019c3: «two-copies»)', r);
}

console.log('⑫ r11244 A: MOVE and FINISH answer the ids of the members they moved (the hub\'s landing records them)');
{
  const W = world('ids-move'); keepTokens(W);
  const P = ID(), C1 = ID(), C2 = ID(), gone = ID();
  conv(W.S, P, { subs: [C1] }); conv(W.S, C1, { subs: [C2] }); conv(W.S, C2);
  index(W.S, [{ id: P }, { id: C1, parent: P, depth: 1 }, { id: C2, parent: C1, depth: 2 }, { id: gone, parent: P, depth: 1 }]);   // a row whose files stand nowhere
  const r = run('MOVE', args(W, P));
  ok(r.ok === true && r.moved === true && Array.isArray(r.ids) && JSON.stringify([...r.ids].sort()) === JSON.stringify([C1, C2].sort()), 'MOVE names the two sub-agents it moved — never the conversation itself, never a row whose files stand nowhere (RED at 5dce14a18: no ids)', r);
  const W0 = world('ids-none'); keepTokens(W0);
  const A = ID(); conv(W0.S, A); index(W0.S, [{ id: A }]);
  const r0 = run('MOVE', args(W0, A));
  ok(r0.ok === true && Array.isArray(r0.ids) && r0.ids.length === 0, 'a move with no sub-agent names the EMPTY list (it carried none), never no list', r0);
}
{
  const W = world('ids-finish'); keepTokens(W);
  const P = ID(), C = ID();
  conv(W.S, P, { subs: [C] }); conv(W.S, C);
  index(W.S, [{ id: P }, { id: C, parent: P, depth: 1 }]);
  fs.renameSync(path.join(STORE(W.S), 'brain', C), path.join(STORE(W.T), 'brain', C));
  fs.renameSync(path.join(STORE(W.S), 'conversations', C + '.db'), path.join(STORE(W.T), 'conversations', C + '.db'));   // a cut of this move: the sub-agent over whole, the parent not yet
  const f = run('FINISH', args(W, P));
  ok(f.ok === true && f.moved === true && JSON.stringify(f.ids) === JSON.stringify([C]) && whole(W.T, P) && whole(W.T, C), 'FINISH names its set\'s sub-agent — the one the cut had moved already (RED at 5dce14a18: no ids)', f);
  const W2 = world('ids-finish-already'); keepTokens(W2);
  const P2 = ID(), C2 = ID();
  conv(W2.S, P2, { subs: [C2] }); conv(W2.S, C2);
  index(W2.S, [{ id: P2 }, { id: C2, parent: P2, depth: 1 }]);
  for (const x of [C2, P2]) { fs.renameSync(path.join(STORE(W2.S), 'brain', x), path.join(STORE(W2.T), 'brain', x)); fs.renameSync(path.join(STORE(W2.S), 'conversations', x + '.db'), path.join(STORE(W2.T), 'conversations', x + '.db')); }
  const f2 = run('FINISH', args(W2, P2));
  ok(f2.ok === true && f2.moved === true && f2.already === true && JSON.stringify(f2.ids) === JSON.stringify([C2]), 'a FINISH that finds the whole set over already names it too (its «already» answer)', f2);
}

console.log('⑬ r11246 THE SECOND MOVE: a conversation moved whole moves whole again (the set its last landing carried)');
const same = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
const backArgs = (W, id, carried, extra = {}) => ({ id, from: W.T, to: W.S, mark: H8.ACCOUNT_MARK, ids: { wrapper: null, cli: null }, waitMs: 0, ...(carried === undefined ? {} : { carried }), ...extra });
const nameSub = (end, parent, sub, named = sub) => { const d = path.join(STORE(end), 'brain', parent, '.system_generated', 'subagents'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, sub + '.json'), JSON.stringify({ conversationId: named })); };
const mvBoth = (from, to, x) => { fs.renameSync(path.join(STORE(from), 'brain', x), path.join(STORE(to), 'brain', x)); fs.renameSync(path.join(STORE(from), 'conversations', x + '.db'), path.join(STORE(to), 'conversations', x + '.db')); };
const offT = (W, x) => !has(W.T, x).db && !has(W.T, x).brain;
/** a parent and its sub-agents under S (S's index lists them), moved to T by the child (B's index never written — the vendor's) */
function landed(W, { subs = 1 } = {}) {
  const P = ID(), C = Array.from({ length: subs }, () => ID());
  conv(W.S, P, { subs: C }); for (const c of C) conv(W.S, c);
  index(W.S, [{ id: P }, ...C.map((c) => ({ id: c, parent: P, depth: 1 }))]);
  return { P, C, m1: run('MOVE', args(W, P)) };
}
for (const [what, prep, tag] of [
  ['L1 — B\'s index table stands EMPTY', (W) => index(W.T, []), 'l1'],
  ['L3 — B\'s index lists OTHER conversations only', (W) => index(W.T, [{ id: ID() }, { id: ID() }]), 'l3'],
  ['L4 — B has NO index file', () => { }, 'l4'],
]) {
  const W = world('second-' + tag); keepTokens(W);
  const { P, C, m1 } = landed(W);
  prep(W);
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(m1.ok === true && same(m1.ids, C) && r.ok === true && r.moved === true && same(r.ids, C) && whole(W.S, P) && whole(W.S, C[0]) && offT(W, P) && offT(W, C[0]), `${what}: A to B, then B to A with the landing's set — both move back whole (RED at 42b8cf504: refused, the set unread)`, { m1, r });
}
{
  const W = world('second-l4-noset'); keepTokens(W);
  const { P } = landed(W);
  const r = run('CHECK', backArgs(W, P));
  ok(r.ok === false && r.code === 'index-absent' && r.under === 'none' && whole(W.T, P), 'L4 with NO set handed (a row that recorded none): refused AS ABSENT — never «cannot be read» (RED at 42b8cf504: index-not-read)', r);
}
{
  const W = world('second-l2'); keepTokens(W);
  const { P, C, m1 } = landed(W);
  const Z = ID(); conv(W.T, Z); nameSub(W.T, P, Z);   // made on B by the parent's run there: its brain names it, B's index lists it under the parent (M8)
  index(W.T, [{ id: P }, { id: Z, parent: P, depth: 1 }]);
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === true && same(r.ids, [C[0], Z]) && [P, C[0], Z].every((x) => whole(W.S, x) && offT(W, x)), 'L2: a sub-agent made on B joins by B\'s index, the old one by the set — all three move (RED at 42b8cf504: refused)', r);
  const W2 = world('second-l2-nested'); keepTokens(W2);
  const L = landed(W2);
  const M = ID(); conv(W2.T, M); nameSub(W2.T, L.C[0], M);   // the CARRIED sub-agent, run on B, made one of its own
  index(W2.T, [{ id: M, parent: L.C[0], depth: 2 }]);
  const r2 = run('MOVE', backArgs(W2, L.P, L.m1.ids));
  ok(r2.ok === true && same(r2.ids, [L.C[0], M]) && whole(W2.S, M), 'a sub-agent a CARRIED member made on B (indexed under it) joins by the index — the walk goes from the carried members too', r2);
}
{
  const W = world('second-abc'); keepTokens(W);
  const { P, C, m1 } = landed(W);
  const name = 'agy-cccccccccccc', root = path.join(path.dirname(W.S.root), name);
  for (const sub of ['conversations', 'brain']) fs.mkdirSync(path.join(root, '.gemini', 'antigravity-cli', sub), { recursive: true });
  fs.writeFileSync(path.join(root, H8.ACCOUNT_MARK), ''); fs.writeFileSync(path.join(root, H8.TOKEN_REL), `STAND-IN-${name}`, { mode: 0o600 });
  tokens.push({ f: path.join(root, H8.TOKEN_REL), was: fs.readFileSync(path.join(root, H8.TOKEN_REL)) });
  const U = { account: name, root, own: false };
  const m2 = run('MOVE', backArgs(W, P, m1.ids, { to: U }));
  const m3 = run('MOVE', { ...backArgs(W, P, m2.ids), from: U });
  ok(m2.ok === true && same(m2.ids, C) && m3.ok === true && same(m3.ids, C) && whole(W.S, P) && whole(W.S, C[0]), 'A to B to C, then back to A: each landing\'s set carries the sub-agent on (RED at 42b8cf504: the second move refused)', { m2, m3 });
}
{
  // r11322 F4: ONE run at the bound — 200 carried members standing on B (stand-in files: the child names, links and renames them, it never
  // opens a database), moved back whole by the set; F3 (b) THE COMBINED BOUND first: the same 200 carried plus ONE index child on B = 201
  const W = world('second-200'); keepTokens(W);
  const P = ID(), C = Array.from({ length: 200 }, () => ID()), Z = ID();
  const stub = (end, id) => { fs.writeFileSync(path.join(STORE(end), 'conversations', id + '.db'), 'stand-in'); fs.mkdirSync(path.join(STORE(end), 'brain', id), { recursive: true }); };
  conv(W.T, P, { subs: [...C, Z] }); for (const c of [...C, Z]) stub(W.T, c);
  index(W.T, [{ id: P }, { id: Z, parent: P, depth: 1 }]);
  const both = run('CHECK', backArgs(W, P, C));
  ok(both.ok === false && both.code === 'too-many-children' && whole(W.T, P) && whole(W.T, Z) && offT(W, P) === false, 'F3 (b): 200 carried AND one index child on B count TOGETHER — 201 refused too-many-children before any rename', { code: both.code });
  fs.unlinkSync(path.join(STORE(W.T), 'conversation_summaries.db')); fs.rmSync(path.join(STORE(W.T), 'brain', Z), { recursive: true }); fs.unlinkSync(path.join(STORE(W.T), 'conversations', Z + '.db'));
  fs.unlinkSync(path.join(STORE(W.T), 'brain', P, '.system_generated', 'subagents', Z + '.json'));
  const r = run('MOVE', backArgs(W, P, C));
  ok(r.ok === true && Array.isArray(r.ids) && r.ids.length === 200 && C.every((c) => whole(W.S, c)) && whole(W.S, P), 'the bound: 200 carried members move back whole by the set (RED at 42b8cf504: refused)', { ok: r.ok, code: r.code, n: r.ids && r.ids.length });
  const W1 = world('second-201'); keepTokens(W1);
  const { P: P1, m1 } = landed(W1);
  const over = run('CHECK', backArgs(W1, P1, [...(m1.ids || []), ...Array.from({ length: 200 }, () => ID())]));
  ok(over.ok === false && over.code === 'bad-args' && whole(W1.T, P1), 'a handed set of 201 is refused by name before any read — never cut short (no files needed: a one-member world)', over);
}
{
  // r11322 F3 (a): a carried entry that is not a conversation id — a path separator, a dot segment, not a string — refused bad-args before any
  // read; nothing outside the two stores is touched
  const W = world('second-bad-ids'); keepTokens(W);
  const { P } = landed(W);
  // r11328 (f): watch where each entry WOULD land if a store's folders joined it — <store>/x and <store>/x.db for «../x», <store>/brain/a/b
  // and <store>/conversations/a/b.db for «a/b» — planted under the leaving store T, and looked for under S
  const wouldT = [path.join(STORE(W.T), 'x'), path.join(STORE(W.T), 'x.db'), path.join(STORE(W.T), 'brain', 'a', 'b'), path.join(STORE(W.T), 'conversations', 'a', 'b.db')];
  for (const f of wouldT) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'k'); }
  const wouldS = [path.join(STORE(W.S), 'x'), path.join(STORE(W.S), 'x.db'), path.join(STORE(W.S), 'brain', 'a', 'b'), path.join(STORE(W.S), 'conversations', 'a', 'b.db')];
  const near = path.join(path.dirname(W.S.root), 'x'); fs.mkdirSync(path.join(near, 'brain'), { recursive: true }); fs.writeFileSync(path.join(near, 'keep'), 'k');
  const before = JSON.stringify(fs.readdirSync(path.dirname(W.S.root)).sort());
  for (const bad of [['../x'], ['a/b'], ['.'], [42], [null], [P.slice(0, 35)]]) {
    const r = run('MOVE', backArgs(W, P, bad));
    ok(r.ok === false && r.code === 'bad-args' && whole(W.T, P), `F3 (a): carried ${JSON.stringify(bad)} refused «bad-args», nothing moved`, r);
  }
  ok(JSON.stringify(fs.readdirSync(path.dirname(W.S.root)).sort()) === before && fs.readFileSync(path.join(near, 'keep'), 'utf8') === 'k' && fs.readdirSync(path.join(near, 'brain')).length === 0
    && wouldT.every((f) => fs.readFileSync(f, 'utf8') === 'k') && wouldS.every((f) => !fs.existsSync(f)), 'F3 (a) / r11328 (f): nothing touched — not where those entries WOULD land under either store, nor beside the stores', { wouldT: wouldT.map((f) => fs.existsSync(f)), wouldS: wouldS.map((f) => fs.existsSync(f)) });
}
{
  // r11322 F3 (d): children-too-deep had no leg — a chain five levels below the conversation (the bound is four)
  const W = world('too-deep'); keepTokens(W);
  const P = ID(), chain = Array.from({ length: 5 }, () => ID());
  conv(W.S, P);
  index(W.S, [{ id: P }, ...chain.map((c, i) => ({ id: c, parent: i ? chain[i - 1] : P, depth: i + 1 }))]);
  const r = run('MOVE', args(W, P));
  ok(r.ok === false && r.code === 'children-too-deep' && whole(W.S, P) && nowhere(W, P), 'F3 (d): sub-agents nested five deep refuse «children-too-deep» before any rename', r);
}
{
  const W = world('second-finish-split'); keepTokens(W);
  const { P, C, m1 } = landed(W, { subs: 2 });
  mvBoth(W.T, W.S, C[0]);   // the cut second move: one carried member back on A already, the other and the parent still on B
  const f = run('FINISH', backArgs(W, P, m1.ids));
  ok(f.ok === true && f.moved === true && same(f.ids, C) && [P, ...C].every((x) => whole(W.S, x) && offT(W, x)), 'FINISH with one carried member the cut left on each side: it finishes, its ids name both (RED at 42b8cf504: refused)', f);
}
{
  const W = world('second-list-unread'); keepTokens(W);
  const { P, C, m1 } = landed(W);
  const sa = path.join(STORE(W.T), 'brain', P, '.system_generated', 'subagents'); fs.rmSync(sa, { recursive: true }); fs.writeFileSync(sa, 'not a folder');
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === 'sub-agent-record-unread' && whole(W.T, P) && whole(W.T, C[0]), 'D4 / r11322 F2: a list of sub-agents that is not a folder stands until the files change — its own code («sub-agent-record-unread»), nothing moved, never «no sub-agents» (RED at 491168355: «io»)', r);
  mvBoth(W.T, W.S, C[0]);   // and as a FINISH, beside an act of this move
  const f = run('FINISH', backArgs(W, P, m1.ids));
  ok(f.ok === false && f.code === 'sub-agent-record-unread' && f.under === 'this' && whole(W.S, C[0]) && whole(W.T, P), 'D1: the same refusal in FINISH beside an act of this move says «this» (the row stays moving, said truly)', f);
  for (const [what, spoil] of [['not a record', (fl) => fs.writeFileSync(fl, 'not json')], ['a link', (fl) => { fs.writeFileSync(fl + '.real', JSON.stringify({ conversationId: path.basename(fl, '.json') })); fs.symlinkSync(fl + '.real', fl); }]]) {
    const W2 = world('second-record-' + what.replace(/\W+/g, '-')); keepTokens(W2);
    const L2 = landed(W2);
    const fl = path.join(STORE(W2.T), 'brain', L2.P, '.system_generated', 'subagents', L2.C[0] + '.json'); fs.rmSync(fl); spoil(fl);
    const r2 = run('MOVE', backArgs(W2, L2.P, L2.m1.ids));
    ok(r2.ok === false && r2.code === 'sub-agent-record-unread' && whole(W2.T, L2.P), `r11322 F2: a record of its sub-agents that is ${what} — «sub-agent-record-unread», nothing moved (RED at 491168355: io / link)`, r2);
  }
}
{
  const W = world('second-record'); keepTokens(W);
  const P = ID(), C = ID(); conv(W.S, P); conv(W.S, C); nameSub(W.S, P, C, ID());   // the record inside names another id
  index(W.S, [{ id: P }, { id: C, parent: P, depth: 1 }]);
  const r = run('MOVE', args(W, P));
  ok(r.ok === false && r.code === 'sub-agent-record-differs' && whole(W.S, P) && whole(W.S, C), 'D4: a sub-agent record whose conversationId is not its file\'s name refuses by name, nothing moved (RED at 42b8cf504: the file name trusted)', r);
}
for (const [n, [code, rows, how = '']] of [['member-own-conversation', (C) => [{ id: C }]], ['member-under-other', (C) => [{ id: C, parent: ID(), depth: 1 }]],
  ['member-own-conversation', (C) => [{ id: C, parent: ID() }], ' (depth 0, a parent named: r15150, unchanged)'], ['member-own-conversation', (C) => [{ id: C, parent: ID(), agent: 'self' }], ' (depth 0, a parent named, agent «self»: the same)'],
  ['member-under-other', (C) => [{ id: C, parent: ID(), depth: 1, agent: 'self' }], ' (a «self» under another parent)']].entries()) {
  const W = world(`second-${code}-${n}`); keepTokens(W);
  const { P, C, m1 } = landed(W);
  index(W.T, rows(C[0]));
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === code && whole(W.T, P) && whole(W.T, C[0]), `D6: B's index places the carried sub-agent elsewhere — «${code}»${how}, as the index says it; nothing moved (RED at 42b8cf504: sub-agent-not-indexed)`, r);
}
{
  const W = world('second-self'); keepTokens(W);   // r15139: B's newer program lists the carried sub-agent as a «self» with no parent — nowhere else: the landing's set stands
  const { P, C, m1 } = landed(W);
  index(W.T, [{ id: P }, { id: C[0], agent: 'self' }]);
  const red = run('CHECK', backArgs(W, P, m1.ids), childCopy('second-self-release', 'if (named ? Number(r.nesting_depth) === 0 : !AS.selfRow(r)) return fail(', 'if (!ID_RE.test(parent) || Number(r.nesting_depth) === 0) return fail(', 'the release\'s rule of a member\'s row'));   // stale-pins: kept — the release's line planted in the red copy
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === true && same(r.ids, C) && whole(W.S, P) && whole(W.S, C[0]) && offT(W, C[0]), 'D6: a carried sub-agent B\'s index lists as «self» with no parent is a sub-agent still: both move back whole', r);
  ok(red.ok === false && red.code === 'member-own-conversation', 'RED: by the depth and the parent alone it was called a conversation of its own, and the parent could never move again', red);
}
{
  const W = world('second-self-named'); keepTokens(W);   // r15150: a carried «self» of depth 0 that names a parent (here the other carried member, which B's index lacks) is judged by that parent and that depth, as before
  const { P, C, m1 } = landed(W, { subs: 2 });
  index(W.T, [{ id: P }, { id: C[0], parent: C[1], agent: 'self' }]);
  const red = run('CHECK', backArgs(W, P, m1.ids), childCopy('second-self-any', 'if (named ? Number(r.nesting_depth) === 0 : !AS.selfRow(r)) return fail(', 'if (!AS.selfRow(r) && (!named || Number(r.nesting_depth) === 0)) return fail(', 'every «self» row passed over'));   // stale-pins: kept — a line planted in the red copy
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === 'member-own-conversation' && [P, ...C].every((x) => whole(W.T, x) && !has(W.S, x).db && !has(W.S, x).brain), 'D6: a carried «self» of depth 0 that names a parent is refused as before, nothing moved', r);
  ok(red.ok === true, 'RED: with every «self» row passed over the move goes on past it', red);
}
{
  const W = world('second-gone'); keepTokens(W);
  const { P, C, m1 } = landed(W, { subs: 2 });
  fs.rmSync(path.join(STORE(W.T), 'brain', C[1]), { recursive: true }); fs.rmSync(path.join(STORE(W.T), 'conversations', C[1] + '.db'));   // a sub-agent deleted on B
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === true && same(r.ids, [C[0]]) && whole(W.S, P) && whole(W.S, C[0]), 'D3: a carried sub-agent that stands nowhere is dropped — the rest moves whole though its parent\'s list still names it (RED at 42b8cf504: refused)', r);
}
{
  const W = world('second-unknown'); keepTokens(W);
  const { P, C, m1 } = landed(W);
  const X = ID(); conv(W.T, X); nameSub(W.T, P, X);   // named by its history, neither in B's index nor carried
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === 'sub-agent-not-indexed' && whole(W.T, P) && whole(W.T, X), 'D3: a sub-agent its history names that is neither indexed nor carried refuses «sub-agent-not-indexed», nothing moved', r);
  mvBoth(W.T, W.S, C[0]);   // as a FINISH beside an act of this move
  const f = run('FINISH', backArgs(W, P, m1.ids));
  ok(f.ok === false && f.code === 'sub-agent-not-indexed' && f.under === 'this', 'D1: in FINISH the walk\'s refusal says what stands — «this» beside the moved member (RED at 42b8cf504: «unknown», and the judge told a person to press again)', f);
}

{
  // r11322 F1: a FIRST move of P whose index child G is named by no list (P's brain lists nothing); the cut moved G; then the index cannot be
  // opened: the walk refuses before it learns of G — FINISH must not say «none» (the row would go back with G under the target: a split)
  const W = world('f1-partial'); keepTokens(W);
  const P = ID(), G = ID(); conv(W.S, P); conv(W.S, G);
  index(W.S, [{ id: P }, { id: G, parent: P, depth: 1 }]);
  mvBoth(W.S, W.T, G);   // the cut: G over whole
  fs.unlinkSync(path.join(STORE(W.S), 'conversation_summaries.db')); fs.mkdirSync(path.join(STORE(W.S), 'conversation_summaries.db'));   // cannot be opened now
  const f = run('FINISH', args(W, P));
  ok(f.ok === false && f.code === 'index-not-read' && f.under === 'unknown' && whole(W.T, G) && whole(W.S, P), 'r11322 F1: a walk that refused before it learned the whole set says «unknown» in FINISH, never «none» — the row stays moving, G stays under the target, nothing goes back (RED at 491168355: «none», the table sends it back: the split)', f);
  const m = run('MOVE', args(W, P));
  ok(m.ok === false && m.code === 'index-not-read' && m.under !== 'unknown', 'F1 is FINISH\'s alone: MOVE and CHECK keep what they read (nothing of a first run stands before its first rename)', m);
}

console.log('⑭ r11328 THE TRAIN UNIT: (a) the busy index told from the unreadable one; (b) a standing errno; (e) a refusal of the lists proves «none»; 5 a brain link refused before the read');
{
  // (a) a moment's failure of the index: another connection holds it EXCLUSIVE while the child reads (SQLite «busy») — index-busy, never the
  // standing index-not-read (a folder in its place: ② above)
  const W = world('index-busy'); keepTokens(W);
  const P = ID(); conv(W.S, P); index(W.S, [{ id: P }]);
  const lock = new DatabaseSync(path.join(STORE(W.S), 'conversation_summaries.db')); lock.exec('PRAGMA journal_mode=DELETE'); lock.exec('BEGIN EXCLUSIVE');   // r11423 R6: the mode pinned (an exclusive lock blocks readers only out of WAL)
  let r = null; try { r = run('CHECK', args(W, P)); } finally { try { lock.exec('COMMIT'); } catch { } lock.close(); }
  ok(r.ok === false && r.code === 'index-busy' && r.under === 'none' && whole(W.S, P), '(a): an index busy at that moment refuses «index-busy» (its words say «just now … try again») — never the standing «index-not-read» (RED at f77cefb81: index-not-read)', r);
  const r2 = run('CHECK', args(W, P));
  ok(r2.ok === true, '(a): the lock gone, the same CHECK passes — the moment passed', r2);
}
{
  // (b) a link loop on the list of its sub-agents is a STANDING error (ELOOP): sub-agent-record-unread, never «try again in a minute»
  const W = world('list-eloop'); keepTokens(W);
  const { P, m1 } = landed(W);
  const sa = path.join(STORE(W.T), 'brain', P, '.system_generated', 'subagents'); fs.rmSync(sa, { recursive: true }); fs.symlinkSync(sa, sa);   // a link to itself
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === 'sub-agent-record-unread' && whole(W.T, P), '(b): a link loop on the list (ELOOP) stands — «sub-agent-record-unread», nothing moved (RED at f77cefb81: sub-agent-list-failed, «try again in a minute»)', r);
}
{
  // (e) a cut that moved NOTHING and a record gone bad since: the lists' refusal comes after the whole set is known — «none» is proven, the
  // row may go back (as before the follow); only a refusal raised before the set is complete is a partial walk's «unknown»
  const W = world('e-none'); keepTokens(W);
  const { P, C, m1 } = landed(W);
  fs.writeFileSync(path.join(STORE(W.T), 'brain', P, '.system_generated', 'subagents', C[0] + '.json'), 'not a record');   // gone bad since
  const f = run('FINISH', backArgs(W, P, m1.ids));   // the cut moved nothing (T → S)
  ok(f.ok === false && f.code === 'sub-agent-record-unread' && f.under === 'none' && whole(W.T, P) && whole(W.T, C[0]), '(e): FINISH refused by a list after the whole set is known, nothing of the move standing — «none» (the row goes back and can be resumed) (RED at f77cefb81: «unknown», the row kept moving for good)', f);
}
{
  // 5: a brain folder that is a LINK is refused before anything reads through it — the folder it points to names a sub-agent nobody carries
  const W = world('brain-link'); keepTokens(W);
  const { P, m1 } = landed(W);
  const real = path.join(path.dirname(W.T.root), 'elsewhere-brain'); fs.renameSync(path.join(STORE(W.T), 'brain', P), real);
  const X = ID();
  fs.mkdirSync(path.join(real, '.system_generated', 'subagents'), { recursive: true }); fs.writeFileSync(path.join(real, '.system_generated', 'subagents', X + '.json'), JSON.stringify({ conversationId: X }));
  fs.symlinkSync(real, path.join(STORE(W.T), 'brain', P));
  const r = run('MOVE', backArgs(W, P, m1.ids));
  ok(r.ok === false && r.code === 'link' && fs.lstatSync(path.join(STORE(W.T), 'brain', P)).isSymbolicLink(), '5: a brain folder that is a link refuses «link» before its list is read through it (RED at f77cefb81: read through — «sub-agent-not-indexed» for the id it named)', r);
}

console.log('⑮ r11423: PLAN (FINISH\'s check, read-only); errors planted through the child\'s one IO door — a standing one on a record and on the brain folder, a passing one on the index\'s stat');
{
  const HC = require(CHILD);
  // R1's PLAN: a cut move (one carried member over), FINISH's own check — its members answered, NOTHING moved
  const W = world('plan'); keepTokens(W);
  const { P, C, m1 } = landed(W, { subs: 2 });
  mvBoth(W.T, W.S, C[0]);
  const before = JSON.stringify([whole(W.T, P), whole(W.S, C[0]), whole(W.T, C[1])]);
  const p = run('PLAN', backArgs(W, P, m1.ids));
  ok(p.ok === true && p.mode === 'PLAN' && same(p.ids, C) && JSON.stringify([whole(W.T, P), whole(W.S, C[0]), whole(W.T, C[1])]) === before, 'R1: PLAN answers FINISH\'s members (both, one already over) and moves NOTHING (RED at eed3569cf: bad-mode)', p);
  // R3: a STANDING error on a record of its sub-agents (EACCES on its read) — sub-agent-record-unread, never «try again»
  const W2 = world('io-record'); keepTokens(W2);
  const L2 = landed(W2);
  const recFile = path.join(STORE(W2.T), 'brain', L2.P, '.system_generated', 'subagents', L2.C[0] + '.json');
  const readWas = HC.IO.read;
  HC.IO.read = (f) => { if (f === recFile) throw Object.assign(new Error('denied'), { code: 'EACCES' }); return readWas(f); };
  let r2 = null; try { r2 = HC.check(backArgs(W2, L2.P, L2.m1.ids)); } finally { HC.IO.read = readWas; }
  ok(r2 && r2.ok === false && r2.code === 'sub-agent-record-unread', 'R3: a standing error (EACCES) on a record of its sub-agents is sub-agent-record-unread (RED at eed3569cf: the planted read never reached — no IO door)', r2 && { code: r2.code, said: r2.said });
  // R3: a STANDING error on the conversation's own brain FOLDER — history-folder-blocked (R2 (c): never «a record of its sub-agents»)
  const brainDir = path.join(STORE(W2.T), 'brain', L2.P);
  const lstatWas = HC.IO.lstat;
  HC.IO.lstat = (f) => { if (f === brainDir) throw Object.assign(new Error('too long'), { code: 'ENAMETOOLONG' }); return lstatWas(f); };
  let r3 = null; try { r3 = HC.check(backArgs(W2, L2.P, L2.m1.ids)); } finally { HC.IO.lstat = lstatWas; }
  ok(r3 && r3.ok === false && r3.code === 'history-folder-blocked', 'R3 / R2 (c): a standing error on the brain folder itself is history-folder-blocked (RED at eed3569cf)', r3 && { code: r3.code, said: r3.said });
  // R3: a PASSING error on the index's own stat (EIO) — index-busy, the moment's
  const W4 = world('io-index'); keepTokens(W4);
  const P4 = ID(); conv(W4.S, P4); index(W4.S, [{ id: P4 }]);
  const idxFile = path.join(STORE(W4.S), 'conversation_summaries.db');
  HC.IO.lstat = (f) => { if (f === idxFile) throw Object.assign(new Error('io'), { code: 'EIO' }); return lstatWas(f); };
  let r4 = null; try { r4 = HC.check(args(W4, P4)); } finally { HC.IO.lstat = lstatWas; }
  ok(r4 && r4.ok === false && r4.code === 'index-busy', 'R3: a passing error (EIO) on the index\'s own stat is index-busy — the moment\'s, never the standing index-not-read (RED at eed3569cf)', r4 && { code: r4.code });
  ok(HC.standing('EACCES') && HC.standing('ELOOP') && !HC.standing('EIO') && HC.indexMoment({ errcode: 14 }) && HC.indexMoment({ errcode: 261 }) && !HC.indexMoment({ errcode: 26 }) && HC.indexMoment({ message: 'database is locked' }), 'R5 / R6: the sorting, PURE — EACCES and ELOOP stand, EIO passes; CANTOPEN (14) and BUSY (5, extended 261) are the moment\'s, NOTADB (26) stands; with no errcode, «database is locked» is the moment\'s', null);
}

console.log('⑦ THE SIGN-IN FILE: never named, never touched');
{
  const src = fs.readFileSync(CHILD, 'utf8');
  const base = path.basename(H8.TOKEN_REL);
  ok(!src.includes(base) && !/oauth/i.test(src), 'the child\'s source never spells the sign-in file\'s name', base);
  const bad = tokens.filter((t) => { try { return !fs.readFileSync(t.f).equals(t.was); } catch { return true; } });
  ok(tokens.length > 0 && bad.length === 0, `every stand-in sign-in file (${tokens.length}) is in its place and byte-identical after every run`, bad.map((t) => t.f));
}

report();
