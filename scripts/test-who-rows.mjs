#!/usr/bin/env node
// test-who-rows — 主开发 r7703 (row B-98ea lane A, the picture tree's find): «EVERY DOOR THAT TAKES «WHO MAY USE IT» ROWS ACCEPTS EVERY
// KIND THE MODEL NAMES, BY ONE RESOLVER». The who-dialog's own door (src/routes/browser-trace.js, the Save's PATCH) walked the rows in a
// loop of its own and sent a linked VibeSpace's row to the task branch — 400 «task id undefined is not an id», nothing granted — while
// the profile doors (src/routes/browser.js resolveUseRows) walked theirs in another. Both now hand their rows to ONE function,
// src/who-rows.js resolveWhoRows (the file moved out of src/server/, r7813: the model and the page load its map). PURE, in-process:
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
//   ④ THE WAY BACK (主开发 r7813): ONE MAP (src/who-rows.js whoRowAs) turns a stored row into what each reader needs. (a) the map
//      names every kind the model names, in every form (MAP_FORMS), none answering its «unknown» form; (b) THE STORE's ROW COMES
//      BACK AS ITSELF: for every kind, a profile whose grant holds that kind's entry (made by the model's own useOfRows) is read back
//      by the model (whoMayUse), the digest (useDigestOf), the whole-list stamp (two rows of a kind ⇒ two stamps), the view, and the
//      tray's grant ask (ask-grant grantUseBody: its whole-list write carries the row); (c) THE READERS' CENSUS: every reader of a
//      profile's «who may use it» rows by name — through the map (its text calls whoRowAs), one kind by name, behind the map's
//      section (the page's picker rows only), or the old shape before the unify — and a sweep of the readers' files finds no
//      «kind === '…' ?» choice outside the census.
//   RED CONTROLS (each its edit anchored once, the copies outside the tree): (R1) TODAY's LOOP — the walk whose last branch sends every
//   other row to the task branch, as the dialog's door did: «peer» turned into «task», red by ①; (R2) TODAY's DOOR — the dialog's
//   branch with its own walk back: red by ②; (R3) A KIND THE MODEL GAINS — the model's list with one more kind: red by ① until the walk
//   takes it; (R4) TODAY's DIGEST — the model's digest row without the map: a linked VibeSpace's row comes back as a task, red by
//   ④ (b); (R5) A KIND THE MODEL GAINS is red by ④ (a) until the map names it.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // r7703: each red control's edit found once, by name
import { mutantCopies } from './mutant-copy.mjs';   // the red controls' copies live outside the tree (§51)
import { checker, verdictOf } from './lib/check.mjs';
import { standInTwins } from './lib/stand-in-twin.mjs';   // 主开发 r7813 (2)

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const B = require(path.join(REPO, 'src/browser-profiles.js'));
const WR = require(path.join(REPO, 'src/who-rows.js'));
const AG = require(path.join(REPO, 'src/ask-grant.js'));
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

// ④ THE WAY BACK — the store's entry of every kind (two of each: a stamp and a key must tell them apart); a kind of the model with
// none here is red by name
const STORED = {
  session: [{ kind: 'conversation', key: 'conv-ada-1' }, { kind: 'conversation', key: 'conv-bee-2' }],
  task: [{ kind: 'group', id: 'tg-team' }, { kind: 'group', id: 'tg-crew' }],
  peer: [{ kind: 'peer', peer: 'pl-0a1b2c3d', of: 'everyone' }, { kind: 'peer', peer: 'pl-0a1b2c3e', of: 'everyone' }],
};
/** a profile whose grant holds ONE entry — its grant made by the model's own maker (useOfRows), never typed (主开发 r7813 (2)) */
const profileWith = (entry, id = 'bp-0000e001') => ({ id, label: 'work', grantUse: B.useOfRows([{ door: 'browser-profile', resource: id, to: [entry], except: [] }]) });
const isUnknown = (as, v) => (as === 'key' ? String(v).startsWith('?:') : as === 'stamp' ? !Array.isArray(v) || !v.length || v[0][0] === '?' : as === 'words' ? /^a row of kind /.test(String(v)) : as === 'section' ? v === 'none' : !v || v.unknown === true);
/** ④ (a) + (b) over a map and a model → the problems, each named */
function wayBack(kinds, map, Bm = B) {
  const problems = [];
  for (const kind of kinds) {
    if (!(map.MAP_KINDS || []).includes(kind)) problems.push(`the model names «${kind}»: THE ONE MAP does not name it (MAP_KINDS ${J(map.MAP_KINDS)}) — every reader would say it «unknown»`);
    const st = STORED[kind];
    if (!st) { problems.push(`the model names «${kind}»: no stored entry of it here — its way back is not walked`); continue; }
    const [p1, p2] = [profileWith(st[0]), profileWith(st[1], 'bp-0000e002')];
    const U = Bm.whoMayUse(p1), row = U && U.who && U.who[0];
    if (!row || row.kind !== kind) { problems.push(`«${kind}»: the model reads the stored entry ${J(st[0])} back as ${J(row)}`); continue; }
    for (const as of map.MAP_FORMS || []) { const v = map.whoRowAs(row, as, {}); if (isUnknown(as, v)) problems.push(`«${kind}»: THE ONE MAP answers its form «${as}» as unknown (${J(v)})`); }
    const D = Bm.useDigestOf(p1), d = D && D.who && D.who[0];
    if (!d || d.kind !== kind || map.whoRowAs(d, 'key') !== map.whoRowAs(row, 'key')) problems.push(`«${kind}»: the DIGEST reads it back as ${J(d)} (key ${J(d && map.whoRowAs(d, 'key'))}, the model's ${J(map.whoRowAs(row, 'key'))})${d && d.kind !== kind ? ` — TURNED INTO «${d.kind}»` : ''}`);
    if (Bm.useStamp(p1) === Bm.useStamp(p2)) problems.push(`«${kind}»: two different rows of it give ONE whole-list stamp (${J(Bm.useStamp(p1))}) — a write over the other is never seen`);
    const v = map.whoRowAs(row, 'view', {});
    if (!v || v.kind !== kind) problems.push(`«${kind}»: the VIEW (what a person sees) reads it back as ${J(v)}`);
    const body = AG.grantUseBody({ use: { mode: 'only', who: [v] }, base: 'b0' }, 'sess-zed');
    const back = body && body.use && body.use.who ? body.use.who.filter((w) => w && w.kind === kind && map.whoRowAs(w, 'key') === map.whoRowAs(v, 'key')) : [];
    if (back.length !== 1) problems.push(`«${kind}»: the tray's grant ask writes the whole list back WITHOUT it (${J(body)})`);
  }
  return problems;
}

/** ④ (c) THE READERS' CENSUS — every reader of a profile's «who may use it» rows, by name, and where it stands:
 *  map — its text calls THE ONE MAP (whoRowAs) and keeps no «kind === '…' ?» choice; one — it picks ONE kind by name and turns no
 *  row into another kind; behind — the page's picker rows only (the map's section filtered them first); old — the shape before the
 *  grants unify (no linked row could be in it), read once by the migration */
const READERS = [
  { file: 'src/browser-profiles.js', at: 'const digestRow = ', via: 'map', what: 'the digest (useDigestOf)' },
  { file: 'src/browser-profiles.js', at: 'function useStamp(p) {', via: 'map', what: 'the whole-list stamp (useStamp)' },
  { file: 'src/browser-profiles.js', at: '  const had = new Set(', via: 'map', what: 'the known rows of the write (usePatchVerdict)' },
  { file: 'src/routes/browser-trace.js', at: '  function rowView(w) {', via: 'map', what: 'what a person sees: the panel\'s and the dialog\'s rows (useViewOf)' },
  { file: 'src/server/browser-keeper.js', at: '  const whoWords = ', via: 'map', what: 'the keeper\'s log words' },
  { file: 'src/server/browser-keeper.js', at: '        const wasRows = new Set(', via: 'map', what: 'the PATCH answer\'s rows before' },
  { file: 'src/server/browser-keeper.js', at: '        added = (nowUse.who || [])', via: 'map', what: 'the PATCH answer\'s added rows' },
  { file: 'src/ask-grant.js', at: 'function grantUseBody(', via: 'map', what: 'the tray\'s grant ask (its whole-list write)' },
  { file: 'src/lib/browser-who-model.js', at: 'export function whoChips(', via: 'map', what: 'the panel\'s chips (the map\'s section)' },
  { file: 'src/lib/browser-who-model.js', at: 'export function pickerRows(', via: 'map', what: 'the dialog\'s picker and its exceptions (the map\'s section)' },
  { file: 'src/lib/browser-who-model.js', at: 'export function chipKeyOf(', via: 'behind', what: 'a chip\'s and a picker row\'s key (its callers hand it picker rows only)' },
  { file: 'src/lib/browser-trace-view.js', at: "    n.className = 'bprof-who-chip' + (c.kind === 'task'", via: 'behind', what: 'a chip\'s class (whoChips\'s chips: picker rows only)' },
  { file: 'src/lib/browser-who-dialog.js', at: '    const wire = new Map([...(model.wire || new Map())].map(([k, w]) => [k, w && w.kind === \'task\' ?', via: 'one', what: 'the Save\'s «仅本组» on a group\'s wire (every other row as it is)' },
  { file: 'src/server/browser-keeper.js', at: '  function knownKeysOf(', via: 'one', what: 'the keys the keeper knows (sessions)' },
  { file: 'src/browser-profiles.js', at: '  const convOfCur = new Map(', via: 'one', what: 'the write\'s conversation of a stored key (sessions)' },
  { file: 'src/browser-profiles.js', at: "      if (!w || who.some((x) => x.kind === 'session' && x.id === w.id)) continue;", via: 'one', what: 'the pick\'s fold of pins (sessions)' },
  { file: 'src/ask-grant.js', at: "  if (who.some((w) => w && w.kind === 'session' && w.sessionId === sid)) return { already: true };", via: 'one', what: 'the tray\'s «already in the list» (sessions)' },
  { file: 'src/browser-stuck.js', at: 'function siteResetOwn(', via: 'one', what: 'a site reset\'s own-profile rule (one session)' },
  { file: 'src/grant-model.js', at: 'function fromBrowserOwner(', via: 'old', what: 'the old owner shape, read once into the grant row' },
  { file: 'src/grant-model.js', at: '  browser(U, ctx = {}) {', via: 'old', what: 'the old reader\'s admission (the migration\'s comparator)' },
];
// a «kind === '…' ?» choice over the MODEL's row kinds (a choice over another kind — a browser build, an event — is not a reader's)
const WHO_CHOICE = new RegExp(`kind (===|!==) '(?:${B.WHO_KINDS.join('|')})' \\?`);
const SWEPT = ['src/browser-profiles.js', 'src/routes/browser-trace.js', 'src/routes/browser.js', 'src/server/browser-keeper.js', 'src/ask-grant.js', 'src/lib/browser-who-model.js', 'src/lib/browser-who-dialog.js', 'src/lib/browser-trace-view.js'];
/** the reader's own text: its first line to the line that closes it at its own indent (a one-line reader is its line) */
function bodyOf(text, at) {
  const i = text.indexOf(at); if (i < 0) return null;
  const ls = text.slice(i).split('\n'), ind = /^\s*/.exec(ls[0])[0];
  if (!/\{\s*(\/\/.*)?$/.test(ls[0])) return ls[0];
  for (let k = 1; k < ls.length; k++) if (ls[k].startsWith(ind + '}') && !ls[k].startsWith(ind + ' ')) return ls.slice(0, k + 1).join('\n');
  return ls[0];
}
function readersCensus(texts) {
  const problems = [], at = {};
  for (const r of READERS) {
    const t = texts[r.file] || '';
    const n = t.split(r.at).length - 1;
    if (n !== 1) { problems.push(`${r.file}: the reader «${r.what}» is found ${n} times (its anchor ${J(r.at.slice(0, 60))})`); continue; }
    const body = bodyOf(t, r.at);
    if (r.via === 'map' && (!body.includes('whoRowAs(') || WHO_CHOICE.test(body))) problems.push(`${r.file}: «${r.what}» does not go through THE ONE MAP (no whoRowAs, or a «kind === … ?» choice of its own)`);
    (at[r.file] = at[r.file] || []).push([t.indexOf(r.at), t.indexOf(r.at) + body.length]);
  }
  for (const f of SWEPT) {
    const t = texts[f] || '';
    for (const m of t.matchAll(new RegExp(WHO_CHOICE.source, 'g'))) {
      if (!(at[f] || []).some(([a, b]) => m.index >= a && m.index < b)) problems.push(`${f}: a «${m[0]}» choice of its own at line ${t.slice(0, m.index).split('\n').length} — no reader of the census holds it (a reader goes through THE ONE MAP)`);
    }
  }
  return problems;
}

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
  // 主开发 r7813 (2): the refusals in the REAL shapes (src/routes/browser.js keyForPickedSession, pinned by ⑤): «no_browser_key» names the
  // conversation, «session-gone» names none (the stand-in typed a name the real one never gives)
  const b = await WR.resolveWhoRows(sv1, { ...DEPS, keyForPickedSession: async () => ({ ok: false, code: 'no_browser_key', why: 'remote', name: 'Bee', error: '"Bee" runs on another machine — the Agent browser runs on this machine only' }) });
  const g = await WR.resolveWhoRows(sv1, { ...DEPS, keyForPickedSession: async () => ({ ok: false, code: 'session-gone', error: 'that conversation is not running any more — pick it again from the list' }) });
  ok(verdictOf(!b.ok && b.status === 409 && b.body.code === 'no_browser_key' && b.body.why === 'remote' && b.body.name === 'Bee' && b.body.session === 'w-bee' && !g.ok && g.status === 410 && g.body.code === 'session-gone' && g.body.name === null && /not running any more/.test(g.body.error)), 'its refusals are said in their own words and status — a conversation on another machine by its name, a gone one with none; nothing resolved', { b, g });
  const sv2 = B.useShapeVerdict({ mode: 'all', except: [{ kind: 'session', session: 'w-cee' }] });
  const c = await WR.resolveWhoRows(sv2, DEPS);
  ok(verdictOf(c.ok && J(c.use) === J({ mode: 'all', except: [{ kind: 'session', key: 'cid:cid-cee' }] }) && J(c.knownKeys) === J(['cid:cid-cee'])), 'a left-out conversation picked live resolves to its key (All agents, «除了» it)', c);
  const sv3 = B.useShapeVerdict({ mode: 'only', who: [{ kind: 'session', key: 'cid:cid-ada' }] });
  const far = await WR.resolveWhoRows(sv3, { ...DEPS, remoteHolderOf: (k) => (k === 'cid:cid-ada' ? { name: 'Ada' } : null) });
  const near = await WR.resolveWhoRows(sv3, DEPS);
  ok(verdictOf(!far.ok && far.body.code === 'no_browser_key' && far.body.why === 'remote' && far.body.name === 'Ada' && near.ok), 'a key held on another machine is refused where the door names it (the dialog\'s), and passed where it does not', { far, near });
}

console.log('④ the way back: every reader of the rows goes through ONE map (主开发 r7813)');
{
  const p = wayBack(B.WHO_KINDS, WR);
  ok(verdictOf(B.WHO_KINDS.includes('peer') && p.length === 0), `every kind of the model (${B.WHO_KINDS.join(', ')}) is named by THE ONE MAP in its ${WR.MAP_FORMS.length} forms (${WR.MAP_FORMS.join(', ')}), and a stored row of it comes back AS ITSELF from the model, the digest, the stamp (two rows, two stamps), the view and the tray's grant ask`, p);
  const files = [...new Set([...READERS.map((r) => r.file), ...SWEPT])];
  const c = readersCensus(Object.fromEntries(files.map((f) => [f, read(f)])));
  const by = (v) => READERS.filter((r) => r.via === v).length;
  console.log(`    (the readers: ${READERS.length} — ${by('map')} through the map, ${by('behind')} behind its section, ${by('one')} one kind by name, ${by('old')} the old shape; ${SWEPT.length} files swept)`);
  ok(verdictOf(c.length === 0), `THE READERS' CENSUS: ${READERS.length} readers of a profile's «who may use it» rows, each where it stands — ${by('map')} call THE ONE MAP and keep no «kind === … ?» of their own; no other such choice in the ${SWEPT.length} readers' files`, c);
}

console.log('⑤ the stand-ins answer in the real shape (主开发 r7813 (2))');
{
  const TW = [
    { what: 'the door\'s keyForPickedSession', file: 'src/routes/browser.js', at: 'async function keyForPickedSession(webuiId) {', fields: ['ok', 'key', 'code', 'error', 'name', 'why'] },
    { what: 'the door\'s exceptKeyForPicked', file: 'src/routes/browser.js', at: 'function exceptKeyForPicked(webuiId) {', fields: ['ok', 'key'] },
    { what: 'the dialog door\'s remoteHolderOf', file: 'src/routes/browser-trace.js', at: 'function remoteHolderOf(key) {', fields: ['name'] },
    { what: 'R3\'s shape verdict (a kind the model refuses: no maker can make it)', file: 'src/browser-profiles.js', at: 'function useShapeVerdict(use) {', fields: ['mode', 'rows', 'except'] },
  ];
  const p = standInTwins(REPO, TW);
  ok(verdictOf(p.length === 0), `THE STAND-INS' TWINS: ${TW.length} answers typed by hand, each field named in its real function's text (${TW.map((x) => x.what).join(' · ')})`, p);
}

console.log('RED CONTROLS');
{
  const M = mutantCopies('who-rows-red', REPO);
  const src = read('src/who-rows.js');
  // (R1) TODAY's LOOP: the walk's last branch sends every other row to the task branch, as the dialog's door did
  const today = M.load('src/who-rows.js', anchored(src, "    else if (r.kind === 'peer') rows.push({ kind: 'peer', peer: r.peer, of: r.of });   // row B-98ea: a linked VibeSpace's row passes whole — the store's write judges it\n    else return noRoad(r, 'who', S);", "    else rows.push({ kind: 'task', id: r.id, ...(r.only === true || r.only === false ? { only: r.only } : {}) });   // TODAY's LOOP (the red control)", 'todays-loop'), 'r1');
  const p1 = await walk(B.WHO_KINDS, today.resolveWhoRows);
  ok(verdictOf(p1.some((x) => /use\.who: «peer» .* TURNED INTO «task»/.test(x))), `(R1) RED as it must be: TODAY's LOOP turns a linked VibeSpace's row into a task row — ${p1.find((x) => /TURNED INTO/.test(x)) || 'not seen'}`, p1);
  // (R2) TODAY's DOOR: the dialog's branch with its own walk back
  const bt = read('src/routes/browser-trace.js');
  const btToday = anchored(bt, "      const wr = await require('../who-rows.js').resolveWhoRows(sv, {", "      const rows = []; for (const r of sv.rows) { if (r.kind === 'session') rows.push({ kind: 'session', key: r.key }); else rows.push({ kind: 'task', id: r.id }); }   // TODAY's DOOR (the red control)\n      const wr = { ok: true, knownKeys: [], use: { mode: sv.mode, who: rows } }; void ({", 'todays-door');
  const d2 = doorsWalk({ 'src/routes/browser-trace.js': btToday.replace(/resolveWhoRows\(/g, 'resolveNothing('), 'src/routes/browser.js': read('src/routes/browser.js') });
  ok(verdictOf(d2.problems.some((x) => /browser-trace\.js walks sv\.rows in a loop of its own/.test(x)) && d2.problems.some((x) => /browser-trace\.js shapes .* does not hand them to resolveWhoRows/.test(x))), `(R2) RED as it must be: TODAY's DOOR, the dialog's own walk back — ${d2.problems.join(' · ')}`, d2.problems);
  // (R3) A KIND THE MODEL GAINS: red until this walk and the one resolver take it
  const p3 = await walk([...B.WHO_KINDS, 'grant-bot'], WR.resolveWhoRows);
  const own = await WR.resolveWhoRows({ mode: 'only', rows: [{ kind: 'grant-bot', id: 'x' }], except: [] }, DEPS);
  ok(verdictOf(p3.some((x) => /the model names «grant-bot»: no row of it here/.test(x)) && !own.ok && /of kind "grant-bot" has no road at this door yet/.test(own.body.error)), `(R3) RED as it must be: a kind the model gains is red by name until the walk takes it — ${p3.find((x) => /grant-bot/.test(x))}; the one resolver itself refuses it by name («${own.body && own.body.error}»), never another kind`, { p3, own });
  // (R4) TODAY's DIGEST: the model's digest row with its own «session, else task» (the release's line), the map not asked
  const bp = read('src/browser-profiles.js');
  const BT = M.load('src/browser-profiles.js', anchored(bp, "const digestRow = (w) => WR.whoRowAs(w, 'digest');", "const digestRow = (w) => (w.kind === 'session' ? { kind: 'session', key: w.id, ...(w.conversationKey ? { conversationId: w.conversationKey } : {}) } : { kind: 'task', id: w.id, ...(w.only === true ? { only: true } : {}) });", 'today\'s digest'), 'digest-today');
  const p4 = wayBack(B.WHO_KINDS, WR, BT);
  ok(verdictOf(p4.some((x) => /«peer»: the DIGEST reads it back as .* TURNED INTO «task»/.test(x))), `(R4) RED as it must be: TODAY's DIGEST turns a stored linked VibeSpace's row into a task — ${p4.find((x) => /DIGEST/.test(x)) || 'not seen'}`, p4);
  // (R5) A KIND THE MODEL GAINS: red until THE ONE MAP names it
  const p5 = wayBack([...B.WHO_KINDS, 'grant-bot'], WR);
  ok(verdictOf(p5.some((x) => /the model names «grant-bot»: THE ONE MAP does not name it/.test(x)) && isUnknown('view', WR.whoRowAs({ kind: 'grant-bot', id: 'x' }, 'view')) && WR.whoRowAs({ kind: 'grant-bot', id: 'x' }, 'wire').kind === 'grant-bot'), `(R5) RED as it must be: a kind the model gains is red by name until THE ONE MAP names it — ${p5.find((x) => /grant-bot/.test(x))}; the map itself says it «unknown», and its wire sends it back as read (never another kind)`, p5);
}

report();
