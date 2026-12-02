#!/usr/bin/env node
// test-who-rows — 主开发 r7703 (row B-98ea lane A, the picture tree's find): «EVERY DOOR THAT TAKES «WHO MAY USE IT» ROWS ACCEPTS EVERY
// KIND THE MODEL NAMES, BY ONE RESOLVER». The who-dialog's own door (src/routes/browser-trace.js, the Save's PATCH) walked the rows in a
// loop of its own and sent a linked VibeSpace's row to the task branch — 400 «task id undefined is not an id», nothing granted — while
// the profile doors (src/routes/browser.js resolveUseRows) walked theirs in another. Both now hand their rows to ONE function,
// src/server/who-rows.js resolveWhoRows. PURE, in-process, no server, no hub:
//   ① THE WALK: every kind the model names (src/browser-profiles.js WHO_KINDS), its rows here (a picked live session and a stored key
//      for «session»), in use.who AND in use.except, shaped by the model's own verdict (useShapeVerdict) then resolved — each comes out
//      as ITS OWN kind with its own fields, never refused for its kind, never another kind. A kind of the model with no row here is
//      red BY NAME: a new kind is red until this walk and the one resolver take it.
//   ② BOTH DOORS: every route that takes a «who may use it» shape (src/routes/*.js calling useShapeVerdict) hands its rows to
//      resolveWhoRows and tests no row kind of its own in that branch (the dialog's PATCH branch, the profile doors' resolveUseRows,
//      read whole from the tree) — red by name.
//   ③ the door's facts reach the walk: a picked session resolved to its key and named in knownKeys; its refusal said with its own
//      words, nothing resolved; a left-out conversation picked live resolved to its key; a key held on another machine refused where
//      the door names it, and passed where it does not.
//   RED CONTROLS (each its edit anchored once, the copies outside the tree): (R1) TODAY's LOOP — the walk whose last branch sends every
//   other row to the task branch, as the dialog's door did: «peer» turned into «task», red by ①; (R2) TODAY's DOOR — the dialog's
//   branch with its own walk back: red by ②; (R3) A KIND THE MODEL GAINS — the model's list with one more kind: red by ① until the walk
//   takes it.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // r7703: each red control's edit found once, by name
import { mutantCopies } from './mutant-copy.mjs';   // the red controls' copies live outside the tree (§51)
import { checker, verdictOf } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const B = require(path.join(REPO, 'src/browser-profiles.js'));
const WR = require(path.join(REPO, 'src/server/who-rows.js'));
const { ok, report } = checker();
const J = (v) => JSON.stringify(v);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

// THE ROWS of every kind this walk knows — a kind of the model missing here is red by name (①)
const ROWS = {
  session: [{ row: { kind: 'session', key: 'cid:cid-ada' }, out: (r) => r.kind === 'session' && r.key === 'cid:cid-ada' },
    { row: { kind: 'session', session: 'w-bee' }, out: (r) => r.kind === 'session' && r.key === 'cid:cid-bee', picked: true }],
  task: [{ row: { kind: 'task', id: 'g-team' }, out: (r) => r.kind === 'task' && r.id === 'g-team' }],
  peer: [{ row: { kind: 'peer', peer: 'pl-0a1b2c3d', of: 'everyone' }, out: (r) => r.kind === 'peer' && r.peer === 'pl-0a1b2c3d' && r.of === 'everyone' }],
};
const DEPS = { keyForPickedSession: async (s) => ({ ok: true, key: 'cid:cid-' + String(s).replace(/^w-/, '') }), exceptKeyForPicked: (s) => ({ ok: true, key: 'cid:cid-' + String(s).replace(/^w-/, '') }), status: { no_browser_key: 409, 'session-gone': 410, 'bad-request': 400 } };

/** ① the walk of the model's kinds through a resolver → the problems, each named (an empty list is green) */
async function walk(kinds, resolve, law = []) {
  const problems = [];
  for (const kind of kinds) {
    const rows = ROWS[kind];
    if (!rows) { problems.push(`the model names «${kind}»: no row of it here — no door is shown to take it (add its rows to the one resolver and to this walk)`); continue; }
    let resolved = 0;
    for (const { row, out } of rows) {
      for (const [where, use] of [['who', { mode: 'only', who: [row] }], ['except', { mode: 'all', except: [row] }]]) {
        const sv = B.useShapeVerdict(use);
        // the MODEL's own law (its shape verdict refuses the kind in this place, e.g. «a linked VibeSpace is never left out»): said,
        // never a door's refusal — the doors walk what the model admits
        if (!sv.ok) { law.push(`use.${where}: the model's own law refuses «${kind}» there — ${sv.error}`); continue; }
        let r = null; try { r = await resolve(sv, DEPS); } catch (e) { r = { ok: false, body: { error: 'threw: ' + ((e && e.message) || e) } }; }
        if (!r || !r.ok) { problems.push(`use.${where}: «${kind}» ${J(row)} REFUSED by the door's walk: ${J(r && r.body)}`); continue; }
        const got = where === 'who' ? (r.use.who || [])[0] : (r.use.except || [])[0];
        if (!got || !out(got)) problems.push(`use.${where}: «${kind}» ${J(row)} came out as ${J(got)} — ${got && got.kind !== kind ? `TURNED INTO «${got.kind}»` : 'not itself'}`);
        else resolved++;
      }
    }
    if (!resolved) problems.push(`the model names «${kind}» but no place of it was walked through the door (the model's own law refused it everywhere, or the door did)`);
  }
  return problems;
}

/** ② the doors: every route that shapes a «who may use it» hands its rows to the one resolver, and its branch tests no row kind */
function doorsWalk(texts) {
  const problems = [], seen = [];
  for (const [file, text] of Object.entries(texts)) {
    if (!text.includes('useShapeVerdict(')) continue;
    seen.push(file);
    if (!text.includes('resolveWhoRows(')) problems.push(`${file} shapes «who may use it» rows and does not hand them to resolveWhoRows`);
    for (const m of text.matchAll(/for \(const r of sv\.(rows|except)\b[^)]*\)/g)) problems.push(`${file} walks sv.${m[1]} in a loop of its own (at ${text.slice(0, m.index).split('\n').length})`);
  }
  return { problems, seen };
}
const ROUTES = fs.readdirSync(path.join(REPO, 'src/routes')).filter((f) => f.endsWith('.js')).map((f) => 'src/routes/' + f);

console.log('① the walk: every kind the model names, in use.who and use.except, through the one resolver');
{
  const law = [];
  const p = await walk(B.WHO_KINDS, WR.resolveWhoRows, law);
  if (law.length) console.log(`    (the model's own law, not a door's: ${law.join(' · ')})`);
  ok(verdictOf(B.WHO_KINDS.includes('peer') && p.length === 0), `every kind of the model (${B.WHO_KINDS.join(', ')}) comes out of the one resolver as ITSELF wherever the model admits it, in use.who and use.except — never refused for its kind, never another kind`, p);
}

console.log('② both doors: every route that shapes «who may use it» hands its rows to the one resolver');
{
  const texts = Object.fromEntries(ROUTES.map((f) => [f, read(f)]));
  const d = doorsWalk(texts);
  ok(verdictOf(d.seen.includes('src/routes/browser-trace.js') && d.seen.includes('src/routes/browser.js') && d.problems.length === 0),
    `the routes that shape «who may use it» (${d.seen.join(', ')}) hand their rows to resolveWhoRows and walk no row kind of their own`, d.problems);
}

console.log('③ the door\'s facts reach the walk');
{
  const sv1 = B.useShapeVerdict({ mode: 'only', who: [{ kind: 'session', session: 'w-bee' }] });
  const a = await WR.resolveWhoRows(sv1, DEPS);
  ok(verdictOf(a.ok && J(a.knownKeys) === J(['cid:cid-bee'])), 'a picked live session resolves to its key, named in knownKeys', a);
  const b = await WR.resolveWhoRows(sv1, { ...DEPS, keyForPickedSession: async () => ({ ok: false, code: 'session-gone', error: 'that conversation has ended', name: 'Bee' }) });
  ok(verdictOf(!b.ok && b.status === 410 && b.body.code === 'session-gone' && b.body.error === 'that conversation has ended' && b.body.name === 'Bee' && b.body.session === 'w-bee'), 'its refusal is said in its own words and status — nothing resolved', b);
  const sv2 = B.useShapeVerdict({ mode: 'all', except: [{ kind: 'session', session: 'w-cee' }] });
  const c = await WR.resolveWhoRows(sv2, DEPS);
  ok(verdictOf(c.ok && J(c.use) === J({ mode: 'all', except: [{ kind: 'session', key: 'cid:cid-cee' }] }) && J(c.knownKeys) === J(['cid:cid-cee'])), 'a left-out conversation picked live resolves to its key (All agents, «除了» it)', c);
  const sv3 = B.useShapeVerdict({ mode: 'only', who: [{ kind: 'session', key: 'cid:cid-ada' }] });
  const far = await WR.resolveWhoRows(sv3, { ...DEPS, remoteHolderOf: (k) => (k === 'cid:cid-ada' ? { name: 'Ada' } : null) });
  const near = await WR.resolveWhoRows(sv3, DEPS);
  ok(verdictOf(!far.ok && far.body.code === 'no_browser_key' && far.body.why === 'remote' && far.body.name === 'Ada' && near.ok), 'a key held on another machine is refused where the door names it (the dialog\'s), and passed where it does not', { far, near });
}

console.log('RED CONTROLS');
{
  const M = mutantCopies('who-rows-red', REPO);
  const src = read('src/server/who-rows.js');
  // (R1) TODAY's LOOP: the walk's last branch sends every other row to the task branch, as the dialog's door did
  const today = M.load('src/server/who-rows.js', anchored(src, "    else if (r.kind === 'peer') rows.push({ kind: 'peer', peer: r.peer, of: r.of });   // row B-98ea: a linked VibeSpace's row passes whole — the store's write judges it\n    else return noRoad(r, 'who', S);", "    else rows.push({ kind: 'task', id: r.id, ...(r.only === true || r.only === false ? { only: r.only } : {}) });   // TODAY's LOOP (the red control)", 'todays-loop'), 'r1');
  const p1 = await walk(B.WHO_KINDS, today.resolveWhoRows);
  ok(verdictOf(p1.some((x) => /use\.who: «peer» .* TURNED INTO «task»/.test(x))), `(R1) RED as it must be: TODAY's LOOP turns a linked VibeSpace's row into a task row — ${p1.find((x) => /TURNED INTO/.test(x)) || 'not seen'}`, p1);
  // (R2) TODAY's DOOR: the dialog's branch with its own walk back
  const bt = read('src/routes/browser-trace.js');
  const btToday = anchored(bt, "      const wr = await require('../server/who-rows.js').resolveWhoRows(sv, {", "      const rows = []; for (const r of sv.rows) { if (r.kind === 'session') rows.push({ kind: 'session', key: r.key }); else rows.push({ kind: 'task', id: r.id }); }   // TODAY's DOOR (the red control)\n      const wr = { ok: true, knownKeys: [], use: { mode: sv.mode, who: rows } }; void ({", 'todays-door');
  const d2 = doorsWalk({ 'src/routes/browser-trace.js': btToday.replace(/resolveWhoRows\(/g, 'resolveNothing('), 'src/routes/browser.js': read('src/routes/browser.js') });
  ok(verdictOf(d2.problems.some((x) => /browser-trace\.js walks sv\.rows in a loop of its own/.test(x)) && d2.problems.some((x) => /browser-trace\.js shapes .* does not hand them to resolveWhoRows/.test(x))), `(R2) RED as it must be: TODAY's DOOR, the dialog's own walk back — ${d2.problems.join(' · ')}`, d2.problems);
  // (R3) A KIND THE MODEL GAINS: red until this walk and the one resolver take it
  const p3 = await walk([...B.WHO_KINDS, 'grant-bot'], WR.resolveWhoRows);
  const own = await WR.resolveWhoRows({ mode: 'only', rows: [{ kind: 'grant-bot', id: 'x' }], except: [] }, DEPS);
  ok(verdictOf(p3.some((x) => /the model names «grant-bot»: no row of it here/.test(x)) && !own.ok && /of kind "grant-bot" has no road at this door yet/.test(own.body.error)), `(R3) RED as it must be: a kind the model gains is red by name until the walk takes it — ${p3.find((x) => /grant-bot/.test(x))}; the one resolver itself refuses it by name («${own.body && own.body.error}»), never another kind`, { p3, own });
}

report();
