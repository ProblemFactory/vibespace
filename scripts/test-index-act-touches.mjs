#!/usr/bin/env node
// B-f37d A3 (主开发 r6646 / r6705, lane bl-ci, 2026-11-30): NO PRODUCT ACT REACHES THE WHOLE MAP OF THE CHANNELS INDEX.
// Four acts reached `ix.conversations` through their update's view: setGrain's filter cleanup and removePattern (both through
// filterReferenced), setFilter(null), and an account's removal. Each reach made the act's write a WHOLE one (index.json laid
// out again: every account's rows), and the act's durable answer waited on it. Now:
//   (a)(b)(c) a check that only READS goes through the store's read-only `rows()` — it marks nothing;
//   (d) the removal goes over the account's own rows by the store's own list of them (`keysOf`: its kept keys with any row whose
//       key and account disagree), touching each row while it is still in the map and then deleting it: ONE journal line
//       (`"key":null`, the replay's own removal), the answer waiting on that line — past the journal's bound the store makes
//       it one whole write itself (the law allows it: said with its count);
//   «A PURGE LEAVES NO BYTE» stands: a purging account's removal asks the index's whole write itself (`fold()`, landed before
//       its mark), then the compaction it owes — judged over EVERY FILE in the store's folder, whatever its form (a temp too);
//       a fold the storage did not take STOPS the removal before the mark, the release's answer (503 «not-durable»: the account stands).
// Every act runs under the store's whole-touch tap (`onWholeTouch`) and `flushStats()`; each has a RED CONTROL on a copy of
// the engine carrying the RELEASE's road (the view reached: a whole touch, index.json laid out again before the answer). The
// replies, the rows gone and the filters kept or deleted are the release's, compared act by act. Fakes only, no server.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order: the first import after node's own
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CS = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const FAKE = require(path.join(REPO, 'src/channels/fake.js'));
const ROOT = scratch('index-act-touches');
fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const TE = Date.UTC(2026, 10, 30, 12, 0, 0);
const AGENT = { kind: 'agent', id: 'agent-1', name: 'Worker' };
const acc = (p) => ({ principal: p, authority: 'draft' });
const RULE = { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] };
const FILTER = { match: 'any', rules: [{ kind: 'keyword', value: 'deploy' }] };
const WATCH = { principal: AGENT, delivery: 'wake', notify: 'digest', digestMinutes: 45, dailyWakeCap: 7, mode: 'filtered', filter: FILTER };
const J = (x) => JSON.stringify(x);
let seq = 0;

// ── the engines: the tree's, and copies carrying the RELEASE's road (each a red control) ──
const M = mutantCopies('index-act-touches', REPO);
const SRC = engineSource(REPO);
const mut = (src, tag) => M.load('src/server/channels-engine.js', src, tag);
const REL_ACCESS = mut(anchored(anchored(SRC,
  '    for (const en of Object.values(store.index.rows() || {})) {',
  '    for (const en of Object.values(ix.conversations || {})) {', "filterReferenced: the release's walk of the view's whole map"),
  'if (fid && !Object.values(store.index.rows()).some((x) => x.filterId === fid)) delete filtersOf(ix)[fid];',
  'if (fid && !Object.values(ix.conversations).some((x) => x.filterId === fid)) delete filtersOf(ix)[fid];', "setFilter(null): the release's walk of the view's whole map"), 'release-access');   // stale-pins: kept — the release's own text, restored in a red copy
const REMOVAL = '      for (const k of store.index.keysOf(rec.id)) { const en = rows[k]; if (en && en.adapterId === rec.id) { store.index.touch(k); delete rows[k]; } }';
const REL_REMOVAL = mut(anchored(SRC, REMOVAL,
  '      for (const k of Object.keys(ix.conversations)) if (ix.conversations[k] && ix.conversations[k].adapterId === rec.id) delete ix.conversations[k];', "the release's removal: the view's whole map"), 'release-removal');   // stale-pins: kept — the release's own text, restored in a red copy
const BY_PREFIX = mut(anchored(SRC, REMOVAL,
  '      for (const k of Object.keys(rows).filter((x) => x.startsWith(`${rec.id}/`))) { const en = rows[k]; if (en && en.adapterId === rec.id) { store.index.touch(k); delete rows[k]; } }', 'the rows by their key\'s prefix, not the store\'s list'), 'by-prefix');
const DELETE_FIRST = mut(anchored(SRC, REMOVAL,
  '      for (const k of store.index.keysOf(rec.id)) { const en = rows[k]; if (en && en.adapterId === rec.id) { delete rows[k]; store.index.touch(k); } }', 'the row deleted before its touch'), 'delete-first');
const NO_TEST = mut(anchored(SRC, REMOVAL,
  '      for (const k of store.index.keysOf(rec.id)) { const en = rows[k]; if (en) { store.index.touch(k); delete rows[k]; } }', 'every key of the store\'s list taken, its account untested'), 'no-test');
const NO_LINE = mut(anchored(SRC, REMOVAL,
  '      for (const k of store.index.keysOf(rec.id)) { const en = rows[k]; if (en && en.adapterId === rec.id) { delete rows[k]; } }', 'rows deleted with no journal line (no touch)'), 'no-line');
const PRESS_NO_WAIT = mut(anchored(SRC, '    try { journalClean = store.index.journalDurable ? (await store.index.journalDurable()) !== false : true; } catch { journalClean = false; }   // the press\'s own wait\n',
  '', '«Try again» without its wait for the journal'), 'press-no-wait');
const NO_FOLD = mut(anchored(SRC, '      try { folded = (await store.index.fold()) !== false; } catch { folded = false; }',
  '      folded = true;', 'the purge without its fold'), 'no-fold');
const ON_PAST_FAILED_FOLD = mut(anchored(SRC, '      if (!folded) {\n', '      if (false) {\n', 'a removal that goes on past a fold that did not land'), 'past-failed-fold');

// ── a world: an engine over accounts of its own, their rows written as a running hub has them on disk ──
const siteOf = (stack) => String(stack).split('\n').slice(1).map((x) => x.trim()).filter((x) => !/channel-store\.js|node:|test-index-act-touches/.test(x)).slice(0, 1).map((x) => x.replace(/^at /, '').slice(0, 160)).join('') || '?';
const rowsN = (id, n, f = (i) => ({ title: `${id} room ${i}` })) => Array.from({ length: n }, (_, i) => [`c${i}`, f(i)]);
function world(E, accounts, tag) {
  const dir = path.join(ROOT, `${tag}-${++seq}`), chan = path.join(dir, 'channels');
  fs.mkdirSync(chan, { recursive: true });
  fs.writeFileSync(path.join(chan, 'adapters.json'), J({ v: 1, adapters: accounts.map((a) => ({ id: a.id, kind: a.kind || 'fake-poll', label: a.id, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, discovery: { cursor: null, at: TE, complete: true, completeAt: TE } })) }));
  const clock = { t: TE };
  const e = E.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => clock.t, log: quiet, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
  const ix = e.store.index, named = [];
  ix.onWholeTouch((why) => named.push(`${why} @ ${siteOf(new Error().stack)}`));   // the census tap: the reason and the site, at the touch
  return { e, ix, dir, chan, named };
}
async function seed(w, accounts) {
  await w.ix.update(() => { for (const a of accounts) for (const [cid, f] of a.rows) Object.assign(w.ix.entry(a.id, cid), { kind: 'group', listedAt: TE, readAt: TE, ...f }); });
  await w.ix.fold(); await w.ix.journalDurable();   // the index written whole, its journal folded: the hub's files at rest
}
const stop = (w) => { try { w.e.stop(); } catch { } try { w.e.store.close?.(); } catch { } };
/** ONE act under the tap and the store's counters: what it touched whole, what it wrote by its answer — and, once the index's
 *  own durable() has waited for every write the act OWES (a paced act's whole write lands after its answer: setGrain's), what
 *  it owed in all (`fullOwed`, `writesOwed`) */
async function measure(w, act) {
  const n0 = w.named.length, f0 = w.ix.flushStats();
  let reply; try { reply = await act(); } catch (err) { reply = { threw: (err && err.message) || String(err), code: (err && err.code) || null, status: (err && err.status) || null }; }
  const f1 = w.ix.flushStats();
  try { await w.ix.durable(); } catch { }
  const f2 = w.ix.flushStats();
  return { reply, named: w.named.slice(n0), full: f1.full - f0.full, incremental: f1.incremental - f0.incremental, writes: f1.writes - f0.writes, journaled: (f1.journaled || 0) - (f0.journaled || 0), bursts: (f1.bursts || 0) - (f0.bursts || 0),
    fullOwed: f2.full - f0.full, writesOwed: f2.writes - f0.writes };
}
const strip = (row) => { const o = {}; for (const k of Object.keys(row || {}).sort()) if (!k.startsWith('_')) o[k] = row[k]; return o; };
const rowsOf = (map, id) => J(Object.keys(map).filter((k) => map[k] && map[k].adapterId === id).sort().map((k) => [k, strip(map[k])]));
const filterKeys = (w) => Object.keys(w.ix.table('filters') || {}).sort();
const said = (m) => `${m.named.length} whole touch(es)${m.named.length ? ` — ${m.named.join(' | ')}` : ''}; index.json laid out whole ${m.full} by the answer (${m.fullOwed} once every owed write landed), written ${m.writes} (${m.writesOwed}); ${m.journaled} row(s) journaled`;
const same = (a, b) => J(a) === J(b);

console.log('\n§1 (a) setGrain: a filter its grain minted, referenced no more, goes — the check reads the store\'s rows, read-only');
async function grainLeg(E, tag) {
  const A = [{ id: 'pa', rows: rowsN('pa', 40) }, { id: 'pb', rows: rowsN('pb', 40) }];
  const w = world(E, A, tag); await seed(w, A);
  const set = await w.e.setGrain('pa', { kind: 'account' }, { access: [acc(AGENT)], watchers: [WATCH] }, { by: 'user' });
  const minted = filterKeys(w), other0 = rowsOf(w.ix.rows(), 'pb');
  const m = await measure(w, () => w.e.setGrain('pa', { kind: 'account' }, { access: [acc(AGENT)], watchers: [] }, { by: 'user' }));
  const gone = minted.filter((f) => !filterKeys(w).includes(f));
  const r = { set: !!(set && set.ok), minted, gone, otherSame: rowsOf(w.ix.rows(), 'pb') === other0, ...m };
  stop(w);
  return r;
}
{
  const g = await grainLeg(ENG, 'grain'), gr = await grainLeg(REL_ACCESS, 'grain-red');
  ok(g.set && g.reply && g.reply.ok !== false && g.minted.length >= 1 && g.gone.length >= 1 && g.otherSame && g.named.length === 0 && g.full === 0 && g.fullOwed === 0,
    `(a) setGrain's cleanup: the filter its grain minted (${g.minted.join(', ')}) left with its last watcher — ${said(g)}; the other account's rows untouched`, g);
  ok(gr.named.length >= 1 && gr.fullOwed >= 1, `(a) RED CONTROL: the release's filterReferenced (the view's whole map) — ${said(gr)}`, gr);
  ok(same(g.reply, gr.reply) && same(g.gone, gr.gone), '(a) the same answer and the same filters deleted as the release\'s road', { tree: g.reply, release: gr.reply, gone: [g.gone, gr.gone] });
}

console.log('\n§2 (b) removePattern: the rule and its filter leave — the check reads the store\'s rows, read-only');
async function ruleLeg(E, tag) {
  const A = [{ id: 'pa', rows: rowsN('pa', 40, (i) => ({ title: i % 2 ? `Ops ${i}` : `pa room ${i}` })) }, { id: 'pb', rows: rowsN('pb', 40) }];
  const w = world(E, A, tag); await seed(w, A);
  const set = await w.e.setGrain('pa', { kind: 'pattern' }, { pattern: RULE, access: [acc(AGENT)], watchers: [WATCH] }, { by: 'user' });
  const pid = set && set.grain ? set.grain.id : null;
  const minted = filterKeys(w), other0 = rowsOf(w.ix.rows(), 'pb');
  const m = await measure(w, () => w.e.removePattern('pa', pid));
  const r = { set: !!(set && set.ok), pid, minted, gone: minted.filter((f) => !filterKeys(w).includes(f)), ruleGone: !!pid && !((w.ix.table('patternAssignments') || {})[pid]), otherSame: rowsOf(w.ix.rows(), 'pb') === other0, ...m };
  stop(w);
  return r;
}
{
  const b = await ruleLeg(ENG, 'rule'), br = await ruleLeg(REL_ACCESS, 'rule-red');
  ok(b.set && !!b.pid && b.reply && b.reply.ok === true && b.ruleGone && b.gone.length >= 1 && b.otherSame && b.named.length === 0 && b.full === 0 && b.fullOwed === 0,
    `(b) a rule removed: the rule and its filter (${b.gone.join(', ')}) gone — ${said(b)}; the other account's rows untouched`, b);
  ok(br.named.length >= 1 && br.fullOwed >= 1, `(b) RED CONTROL: the release's filterReferenced — ${said(br)}`, br);
  ok(same({ ...b.reply, id: null }, { ...br.reply, id: null }) && b.reply.id === b.pid && br.reply.id === br.pid && b.gone.length === br.gone.length && br.ruleGone,
    '(b) the same answer ({ ok, removed } and each its own rule\'s id) and the same filter deleted as the release\'s road', { tree: b.reply, release: br.reply });
}

console.log('\n§3 (c) setFilter(null): the filter kept while another row names it, deleted when none does');
async function filterLeg(E, tag, referenced) {
  const A = [{ id: 'pa', rows: rowsN('pa', 40) }, { id: 'pb', rows: rowsN('pb', 40) }];
  const w = world(E, A, tag); await seed(w, A);
  const s = await w.e.setFilter('pa', 'c1', FILTER);
  const fid = (w.ix.peek('pa/c1') || {}).filterId || null;
  if (referenced && fid) { await w.ix.update(() => { w.ix.rows()['pa/c2'].filterId = fid; w.ix.touch('pa/c2'); }); await w.ix.journalDurable(); }
  const other0 = rowsOf(w.ix.rows(), 'pb');
  const m = await measure(w, () => w.e.setFilter('pa', 'c1', null));
  const r = { set: !!(s && s.ok !== false), fid, kept: !!fid && filterKeys(w).includes(fid), cleared: (w.ix.peek('pa/c1') || {}).filterId === null, otherSame: rowsOf(w.ix.rows(), 'pb') === other0, ...m };
  stop(w);
  return r;
}
for (const referenced of [true, false]) {
  const c = await filterLeg(ENG, `filter-${referenced}`, referenced), cr = await filterLeg(REL_ACCESS, `filter-${referenced}-red`, referenced);
  const word = referenced ? 'still named by another row: KEPT' : 'named by no row: DELETED';
  ok(c.set && !!c.fid && c.cleared && c.kept === referenced && c.otherSame && c.named.length === 0 && c.full === 0 && c.fullOwed === 0 && same(c.reply, { ok: true, filter: null }),
    `(c) setFilter(null), the filter ${word} — ${said(c)}; the answer { ok: true, filter: null }`, c);
  ok(cr.named.length >= 1 && cr.fullOwed >= 1, `(c) RED CONTROL (${referenced ? 'referenced' : 'not referenced'}): the release's check over the view's map — ${said(cr)}`, cr);
  ok(same(c.reply, cr.reply) && c.kept === cr.kept, `(c) the same answer and the same filter ${referenced ? 'kept' : 'deleted'} as the release's road`, { tree: c.reply, release: cr.reply });
}

console.log('\n§4 (d) an account removed: its own rows by the store\'s own list of them, one journal line, the same rows gone');
async function removalLeg(E, tag) {
  const A = [{ id: 'pa', rows: rowsN('pa', 40) }, { id: 'pb', rows: rowsN('pb', 40) }];
  const w = world(E, A, tag); await seed(w, A);
  // a row whose key and account disagree (only a damaged act line makes one): the store's list holds it, a key's prefix does not
  await w.ix.update(() => { Object.assign(w.ix.entry('pb', 'odd-1'), { kind: 'group', title: 'odd' }); w.ix.rows()['pb/odd-1'].adapterId = 'pa'; });
  // r6874 (2): the OTHER direction — a row under THIS account's key prefix whose account field names another: LEFT, as at the release
  await w.ix.update(() => { Object.assign(w.ix.entry('pa', 'odd-2'), { kind: 'group', title: 'odd the other way' }); w.ix.rows()['pa/odd-2'].adapterId = 'pb'; });
  await w.ix.journalDurable();
  const other0 = rowsOf(w.ix.rows(), 'pb');
  const m = await measure(w, () => w.e.remove('pa'));
  const live = w.ix.rows(), acts = (() => { try { return fs.readFileSync(path.join(w.chan, 'index-acts.ndjson'), 'utf8'); } catch { return ''; } })();
  const r = { ...m, left: Object.keys(live).filter((k) => live[k] && live[k].adapterId === 'pa').length, oddGone: !Object.prototype.hasOwnProperty.call(live, 'pb/odd-1'), otherSame: rowsOf(live, 'pb') === other0,
    otherWayStands: Object.prototype.hasOwnProperty.call(live, 'pa/odd-2') && live['pa/odd-2'].adapterId === 'pb',
    // a row whose key and account disagree is handed to EVERY account's list by design (the store's oddKeys): aside from a live row
    // of ANOTHER account, the list holds no key — none whose row is gone (a key left in the set after its row went without a touch)
    keysLeft: w.ix.keysOf('pa').filter((k) => !(live[k] && live[k].adapterId !== 'pa')).length, nullLines: (acts.match(/"pa\/c\d+":null/g) || []).length + (acts.includes('"pb/odd-1":null') ? 1 : 0) };
  // A RESTART BETWEEN THE ACT's JOURNAL LINE AND THE NEXT WHOLE WRITE — killing nothing: the start's own reader over the SAME files
  // (index.json + index-acts.ndjson, the first engine still open), and a SECOND STORE opened over a byte copy of them
  const liveRows = Object.fromEntries(Object.keys(live).sort().map((k) => [k, strip(live[k])]));
  const fam = CS.readIndexFamily(w.chan);
  r.familySame = !!fam && same(Object.fromEntries(Object.keys(fam.conversations).sort().map((k) => [k, strip(fam.conversations[k])])), liveRows);
  const copy = path.join(ROOT, `${tag}-copy-${++seq}`); fs.cpSync(w.chan, copy, { recursive: true });
  const w2 = SW.create({ log: quiet }), st2 = CS.createChannelStore({ dir: copy, log: quiet, writer: w2 }), rows2 = st2.index.rows();
  r.reopenSame = same(Object.fromEntries(Object.keys(rows2).sort().map((k) => [k, strip(rows2[k])])), liveRows);
  try { st2.close(); } catch { } try { w2.stop(); } catch { }
  stop(w);
  return r;
}
{
  const d = await removalLeg(ENG, 'removal'), dr = await removalLeg(REL_REMOVAL, 'removal-red');
  ok(d.reply && d.reply.ok === true && d.reply.removed === true && d.left === 0 && d.oddGone && d.otherSame && d.named.length === 0 && d.full === 0 && d.fullOwed === 0 && d.writes === 0 && d.journaled >= 41 && d.nullLines === 41,
    `(d) a keep account removed among another's rows: its 40 rows and the odd row its account holds left by ${d.nullLines} journal line(s) "key":null — ${said(d)}; the other account's rows untouched`, d);
  ok(d.keysLeft === 0, `(d) the per-account keys after the removal hold none of its keys (${d.keysLeft})`);
  ok(d.otherWayStands && dr.otherWayStands, '(d) r6874 (2): a row under the removed account\'s key prefix whose account is ANOTHER stands — by the store\'s list as by the release\'s walk', { tree: d.otherWayStands, release: dr.otherWayStands });
  const nt = await removalLeg(NO_TEST, 'removal-no-test');
  ok(!nt.otherWayStands, 'RED CONTROL: a removal that takes every key of the store\'s list untested takes the other account\'s row under its prefix', nt.otherWayStands);
  ok(d.writesOwed === 0 && d.familySame && d.reopenSame, `(d) a restart between the act's journal line and the next whole write (index.json written ${d.writesOwed} time(s) since the act) gives the same rows: the start's reader over the same files, and a second store over a copy of them (nothing killed: the first engine stays open)`, d);
  ok(dr.named.length >= 1 && dr.fullOwed >= 1, `(d) RED CONTROL: the release's removal (the view's whole map) — ${said(dr)}`, dr);
  ok(same(d.reply, dr.reply) && dr.left === 0 && dr.oddGone, '(d) the same answer and the same rows gone as the release\'s road', { tree: d.reply, release: dr.reply });
  const px = await removalLeg(BY_PREFIX, 'removal-prefix');
  ok(!px.oddGone, 'RED CONTROL: a removal over the rows its key\'s prefix names (not the store\'s list) leaves the row whose account is the removed one', px);
  const nl = await removalLeg(NO_LINE, 'removal-no-line');
  ok(nl.left === 0 && !(nl.familySame && nl.reopenSame), 'RED CONTROL (the restart): rows deleted with no journal line come back at a restart — the start\'s reader and a second store hold rows the live map does not', { familySame: nl.familySame, reopenSame: nl.reopenSame });
  ok(nl.keysLeft > 0, `RED CONTROL (the per-account keys): rows deleted with no touch leave their keys in the account's list (${nl.keysLeft})`, nl.keysLeft);
  const df = await removalLeg(DELETE_FIRST, 'removal-delete-first');
  ok(df.named.length >= 1, `RED CONTROL: a row deleted BEFORE its touch is a touch of a row not in the map — ${said(df)}`, df);
}

console.log('\n§5 a removal past the journal\'s bound is ONE whole write (the law allows it), never a whole touch');
{
  const BIG = 4100;   // past the journal's row bound at its 8 MB (4 096 rows): the store makes the act one whole write itself
  const A = [{ id: 'pbig', rows: rowsN('pbig', BIG) }, { id: 'pb', rows: rowsN('pb', 40) }];
  const w = world(ENG, A, 'bound'); await seed(w, A);
  const other0 = rowsOf(w.ix.rows(), 'pb');
  const m = await measure(w, () => w.e.remove('pbig'));
  const live = w.ix.rows(), left = Object.keys(live).filter((k) => live[k] && live[k].adapterId === 'pbig').length;
  ok(m.reply && m.reply.ok === true && left === 0 && rowsOf(live, 'pb') === other0 && m.bursts === 1 && m.writes >= 1 && m.journaled === 0 && m.named.length === 0,
    `(d) ${BIG} rows removed — past the bound: ${m.bursts} burst, index.json written ${m.writes} time(s) (laid out whole ${m.full}, in place ${m.incremental}), ${m.journaled} rows journaled, ${m.named.length} whole touch(es)`, m);
  stop(w);
}

console.log('\n§6 a purge leaves no byte — over every file in the store\'s folder, whatever its form');
const MARK = 'Q7xPURGEDROW';
/** every file under the store's folder (a temp left behind too), each read whole — a gzip body read inside it too */
function scan(dir) {
  const out = { files: 0, holding: [] };
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { walk(f); continue; }
    if (!e.isFile()) continue;
    out.files++;
    const buf = fs.readFileSync(f);
    let text = buf.toString('latin1');
    if (buf[0] === 0x1f && buf[1] === 0x8b) { try { text += zlib.gunzipSync(buf).toString('latin1'); } catch { } }
    const n = text.split(MARK).length - 1;
    if (n) out.holding.push(`${path.relative(dir, f)} ×${n}`);
  } };
  walk(dir);
  return out;
}
/** r6874 (1): the removal's road up to its fold landed, its purge's mark written and its record gone — then THE KILL before the
 *  compaction (the journal written back as it stood, as test-index-journal's held leg does) — a start over the same folder, and
 *  «Try again» */
async function againLeg(E, tag) {
  const caps = FAKE.fakePoll.caps, had = caps.retention;
  caps.retention = 'purge-on-remove';
  try {
    const A = [{ id: 'pq', kind: 'fake-poll', rows: Array.from({ length: 12 }, (_, i) => [`room-${MARK}-${i}`, { title: `${MARK} title ${i}` }]) }, { id: 'pk', kind: 'fake-scan', rows: rowsN('pk', 12) }];
    const w = world(E, A, tag); await seed(w, A);
    await w.ix.update(() => { const rows = w.ix.rows(); for (let i = 0; i < 12; i++) { const k = `pq/room-${MARK}-${i}`; rows[k].title = `${MARK} later ${i}`; w.ix.touch(k); } });
    await w.ix.journalDurable();
    await w.ix.update(() => { const rows = w.ix.rows(); for (const k of w.ix.keysOf('pq')) if (rows[k] && rows[k].adapterId === 'pq') { w.ix.touch(k); delete rows[k]; } });
    await w.ix.journalDurable();   // its journal line on disk (an append: nothing folded yet)
    const acts = path.join(w.chan, 'index-acts.ndjson'), saved = fs.readFileSync(acts, 'utf8');
    await w.ix.fold();
    await w.e.store.purgeBegin('pq', { service: 'fake', label: 'pq' });
    await w.e.store.adapters.update((a) => { const i = a.adapters.findIndex((x) => x && x.id === 'pq'); if (i >= 0) a.adapters.splice(i, 1); });
    await w.ix.journalDurable();   // the compaction the fold owed LANDS now (the shared writer keeps no job of the closing store's)
    stop(w);
    fs.writeFileSync(acts, saved);   // THE KILL before the compaction landed: the journal as it stood
    const clock = { t: TE };
    const e2 = E.create({ dataDir: w.dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => clock.t, log: quiet, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
    const inJournal = () => { try { return fs.readFileSync(acts, 'utf8').split(MARK).length - 1; } catch { return 0; } };
    const premise = inJournal();
    let reply; try { reply = await e2.purgeAgain('pq'); } catch (err) { reply = { threw: (err && err.message) || String(err), code: (err && err.code) || null }; }
    const r = { premise, reply, journal: inJournal(), after: scan(w.chan), owedAfter: !!(e2.store.index.journalStats() || {}).compactOwed };
    try { e2.stop(); } catch { } try { e2.store.close?.(); } catch { }
    return r;
  } finally { if (had === undefined) delete caps.retention; else caps.retention = had; }
}
async function purgeLeg(E, tag, { foldFails = false } = {}) {
  const caps = FAKE.fakePoll.caps, had = caps.retention;
  caps.retention = 'purge-on-remove';   // the purging account (Slack alone at the release) stands in as a fake declaring it
  try {
    const A = [{ id: 'pq', kind: 'fake-poll', rows: Array.from({ length: 20 }, (_, i) => [`room-${MARK}-${i}`, { title: `${MARK} title ${i}`, participants: `${MARK} person` }]) }, { id: 'pk', kind: 'fake-scan', rows: rowsN('pk', 20) }];
    const w = world(E, A, tag); await seed(w, A);
    // later changes of its rows: the journal holds their bytes too, as index.json does from the last whole write
    await w.ix.update(() => { const rows = w.ix.rows(); for (let i = 0; i < 20; i++) { const k = `pq/room-${MARK}-${i}`; rows[k].title = `${MARK} later ${i}`; w.ix.touch(k); } });
    await w.ix.journalDurable();
    const before = scan(w.chan), keep0 = rowsOf(w.ix.rows(), 'pk');
    if (foldFails) w.ix.fold = () => Promise.resolve(false);   // the storage does not take the purge's whole write
    const m = await measure(w, () => w.e.remove('pq'));
    if (foldFails) {
      let pend = ''; try { pend = fs.readFileSync(path.join(w.chan, 'purge-pending.json'), 'utf8'); } catch { }
      const r = { reply: m.reply, recordStands: (w.e.store.adapters.live().adapters || []).some((a) => a && a.id === 'pq'), marked: pend.includes('"pq"'), after: scan(w.chan) };
      stop(w);
      return r;
    }
    const after = scan(w.chan), fam = CS.readIndexFamily(w.chan);
    const r = { reply: m.reply, before, after, keepStands: rowsOf(w.ix.rows(), 'pk') === keep0 && !!fam && rowsOf(fam.conversations, 'pk') === keep0, named: m.named };
    stop(w);
    return r;
  } finally { if (had === undefined) delete caps.retention; else caps.retention = had; }
}
{
  const p = await purgeLeg(ENG, 'purge');
  ok(p.before.holding.some((x) => x.startsWith('index.json')) && p.before.holding.some((x) => x.startsWith('index-acts.ndjson')),
    `the purging account's rows are in index.json AND the journal before its removal (${p.before.holding.join(', ')})`, p.before);
  ok(p.reply && p.reply.ok === true && p.reply.removed === true && !p.reply.journalOwed && p.after.files >= 3 && p.after.holding.length === 0 && p.keepStands,
    `«A PURGE LEAVES NO BYTE»: after the removal says done, no byte of its rows in any of the ${p.after.files} files of the store's folder; the keep account's rows stand`, p);
  const pr = await purgeLeg(NO_FOLD, 'purge-red');
  ok(pr.after.holding.some((x) => x.startsWith('index.json')), `RED CONTROL: the purge without its fold leaves the rows' bytes in ${pr.after.holding.join(', ')}`, pr.after);
  // the read's SHOULD 2: a fold the storage does not take STOPS the removal before its mark — the release's answer for a whole write
  // that did not land (503 «not-durable», applied); the account stands, nothing purged, nothing marked
  const pf = await purgeLeg(ENG, 'purge-fold-fails', { foldFails: true });
  ok(pf.reply && pf.reply.code === 'not-durable' && pf.reply.status === 503 && /the account is not removed/i.test(pf.reply.threw || '') && pf.recordStands && !pf.marked,
    `a purge whose fold did not land: the removal stops before its mark, answered «not on disk yet» — the account stands (${pf.recordStands}), no purge mark (${pf.marked})`, pf);
  const pfr = await purgeLeg(ON_PAST_FAILED_FOLD, 'purge-fold-fails-red', { foldFails: true });
  ok(pfr.reply && pfr.reply.ok === true && !pfr.recordStands && pfr.after.holding.some((x) => x.startsWith('index.json')), `RED CONTROL: a removal that goes on past a fold that did not land removes the account and purges, its rows' bytes still in index.json (${pfr.after.holding.join(', ')})`, pfr);
  // r6874 (1): «TRY AGAIN» AFTER A RESTART BETWEEN THE FOLD AND ITS COMPACTION — the journal still holds the purged rows' older lines
  // at the next start (a compaction owed that nothing asked): the press awaits the journal's durability before it says done
  const pa = await againLeg(ENG, 'again'), par = await againLeg(PRESS_NO_WAIT, 'again-red');
  ok(pa.premise && pa.reply && pa.reply.ok === true && !pa.reply.journalOwed && pa.journal === 0 && pa.after.holding.length === 0,
    `«Try again» after a restart between the fold and its compaction: the journal held ${pa.premise} line(s) of the purged rows at the start; after the press says done, ${pa.journal} — no byte in any of the ${pa.after.files} files`, pa);
  ok(par.premise && par.reply && par.reply.ok === true && par.journal > 0 && par.owedAfter, `RED CONTROL: the press without its wait for the journal says done while the journal still holds the purged rows' lines (${par.journal}) and its compaction is still owed`, par);
}

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 9 })) ok(c.pass, c.name, c.detail);
report();
