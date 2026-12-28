#!/usr/bin/env node
// test-jobs-page-list — row B-9a2a (主开发 r17908): THE PAGE'S LIST OF BACKGROUND JOBS (GET /api/jobs: the Background Work window and rail panel, the
// rail's badge, Session Properties, the notice at a conversation's end) told every job the store keeps, whole, in one turn, each time a job changed.
//   §1 THE ROUTE over the real engine and wiring, a made-up store of 3000 jobs: with no word every job whole, the very bytes the one turn made; ?heads=1
//      an ended task by its head alone; ?ids= these whole; ?open=1 what a badge counts; ?archived=1; a job removed while the list is built; a throw
//   §2 THE PAGE over that route (src/lib/jobs-layout.js listToDraw): under any folds the page draws what it drew from the whole list — each line, count, age
//      and ✓, each card — and asks whole for the cards alone; a job gone or changed between the two asks; a refusal; a render that went
//   §3 THE BELT reads no further than it keeps (src/agent-output-belt.js, src/vault-scrubber.js maskText's `most`): the same characters, a value at every
//      place about the end; RED: a text cut before it is scrubbed shows half a value
//   §4 MEASURED: the loop's longest stretch, before (copies: one turn; the whole text read) and now
// NO CLOCK IS JUDGED (a quick suite's law): each stretch is printed beside the 50 ms mark and held only against the release's work in the same run.
// Run: node scripts/test-jobs-page-list.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { answerOf, fillStore, holdOf, least } from './jobs-store-kit.mjs';   // the made-up store, a response that takes pieces, the meter

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const M = require('../src/job-model.js'), JW = require('../src/server/jobs-wiring.js'), SB = require('../src/secret-box.js'), VS = require('../src/vault-scrubber.js'), BELT = require('../src/agent-output-belt.js'), { INPUT_MAX } = require('../src/secret-shapes.js');
const L = await import(pathToFileURL(path.join(REPO, 'src/lib/jobs-layout.js')).href);
const { ok, report } = checker();
const JOBS = 3000, MARK_MS = 50;   // the mark of a turn at the stand-in's size: printed beside each reading, judged by nobody here
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** the first place where two answers are not the same, and what each has there: a red says which field, not only that there is one */
const apart = (a, b, at = '') => { if (same(a, b)) return null; if (a && b && typeof a === 'object' && typeof b === 'object') { const ka = Object.keys(a), kb = Object.keys(b); if (!same(ka, kb)) return [at, 'its keys', ka.filter((k) => !kb.includes(k)), kb.filter((k) => !ka.includes(k))]; for (const k of ka) if (!same(a[k], b[k])) return apart(a[k], b[k], `${at}.${k}`); } return [at, String(JSON.stringify(a)).slice(0, 120), String(JSON.stringify(b)).slice(0, 120)]; };
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const TMP = scratchDir('jobs-page-list'), MJ = mutantCopies('jobs-page-list', REPO), CWD = path.join(TMP, 'work');
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
fs.mkdirSync(CWD, { recursive: true });

/** an open vault of twelve made-up values, its compiled forms kept as the real one keeps them */
const VALUES = Array.from({ length: 12 }, (_, k) => `made-up value no ${k} ` + String.fromCharCode(97 + k).repeat(9 + k));
const vault = () => { let kept = null; return { state: () => 'unlocked', secretNames: () => VALUES.map((_, k) => ({ name: `apikey:row${k}`, at: 1 })), secretGet: (n) => ({ ok: true, value: Buffer.from(VALUES[Number(n.slice(10))], 'utf8') }), maskForms: (build) => kept || (kept = build()) }; };

const CID = { A: 'c0ffee00-0000-4000-8000-000000009c01', B: 'c0ffee00-0000-4000-8000-000000009d02' };
const caller = (k) => ({ conversationId: CID[k], sessionId: k, sessionCreatedAt: 1, groups: new Set() }), ownerOf = (k) => ({ conversation: { id: CID[k] }, sessionId: k, sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] });
/** one hub's Background Work: the real engine and its routes over a folder of its own, nothing ever started; `ask(query)` = GET /api/jobs */
function world(name, mod = JW) {
  const routes = {}, put = (v) => (p, h) => { routes[`${v} ${p}`] = h; }, dir = path.join(TMP, name);
  fs.mkdirSync(dir, { recursive: true });
  const jm = hush(() => mod.create({ app: { get: put('GET'), post: put('POST'), put: put('PUT'), patch: put('PATCH'), delete: put('DELETE'), use() { } }, dataDir: dir, broadcastAll() { }, userTodos: { add() { }, resolveByJob() { return 0; } }, log() { }, serverSetting: () => undefined, taskGroups: null, activeSessions: new Map(),
    deliver: { peerReachable: () => false, liveForWake: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) } }).jm);
  jm._spawn = (job, trigger) => { (job.runs ||= []).push({ startedAt: Date.now(), trigger }); job.state = 'up'; };   // stubbed BEFORE init: nothing starts
  hush(() => jm.init()); for (const t of jm._timers || []) clearInterval(t);
  SB.registerVault(dir, vault());
  jm._budgetFacts = () => ({ budgetMb: 4096, running: 2, usedMb: 900 });   // the machine's own figure stands in every row and is asked again each second: one figure here, so that two answers can be held against each other
  const ask = (query = {}, during = null) => new Promise((resolve) => { const { out, res } = answerOf(resolve); routes['GET /api/jobs']({ headers: {}, params: {}, query, body: {} }, res); if (!out.ended) { out.sync = false; if (during) during(out); } });
  // the archive's first read (the hub's engine makes it behind its first turn): before it the count of archived jobs is «not known»
  const ready = async () => { for (let i = 0; i < 1000 && !jm._turned; i++) await new Promise((r) => setImmediate(r)); const w = jm.archiveRead(); if (w) await w; };
  return { jm, ask, dir, ready };
}
const W = world('now'), { jm, ask } = W, T0 = Date.now();
const make = (k, spec) => { const r = hush(() => jm.create({ kind: 'task', cmd: { argv: ['sh', '-c', 'true'], cwd: CWD }, owner: ownerOf(k), access: { view: 'all', control: 'all' }, ...spec }, caller(k))); if (!r || !r.job) throw new Error('setup create: ' + JSON.stringify(r)); return jm.jobs.get(r.job.id); };
fillStore(jm, { jobs: JOBS, now: T0, make, owners: [ownerOf('A'), ownerOf('B')], nameOf: (n) => `step ${String.fromCharCode(97 + (n % 23))}-${n}` });
{
  let n = 0; for (const j of jm.jobs.values()) if (j.kind === 'task' && j.state === 'failed' && ++n % 40 === 0) j.notifyLog = [];   // a few failures nobody has seen
  const some = [...jm.jobs.values()].filter((j) => j.kind === 'task' && j.state === 'done');
  some[5].name = `deploy ${VALUES[3]}`; some[6].context = { payload: `use ${VALUES[4]} for it` }; some[7].clearedAt = T0; some[7].reclearedAt = T0 + 1; some[8].access = { view: 'session', control: 'session' };
}
const rowsOf = (r) => JSON.parse(r.text).jobs, idsOf = (r) => rowsOf(r).map((j) => j.id), get = async (q) => JSON.parse((await ask(q)).text);

// ════════ §1 THE ROUTE ════════
console.log(`§1 the route over the real engine, a made-up store of ${JOBS} jobs`);
const LA = 'src/server/list-answer.js', WIRING = 'src/server/jobs-wiring.js', one = MJ.write(LA, anchored(read(LA), 'LIST_SLICE_MS = 8', 'LIST_SLICE_MS = Infinity', 'the list in one turn'), 'one-turn');
const before = world('before', MJ.load(WIRING, anchored(read(WIRING), "require('./list-answer.js')", `require(${JSON.stringify(one)})`, 'the list in one turn'), 'one-turn'));
for (const [id, j] of jm.jobs) before.jm.jobs.set(id, j);
await W.ready(); await before.ready();
await ask({ heads: '1' });
const was = await holdOf(() => before.ask()), now = await holdOf(() => ask()), heads = await least(() => ask({ heads: '1' })), open = await least(() => ask({ open: '1' }));
const WHOLE = JSON.parse(now.out.text), whole = new Map(WHOLE.jobs.map((j) => [j.id, j])), HEADS = JSON.parse(heads.out.text), ended = [...jm.jobs.values()].filter(M.isTerminalOneShot);
ok(now.out.code === 200 && now.out.text === was.out.text && WHOLE.jobs.length === JOBS && same(WHOLE.jobs.map((j) => j.id), [...jm.jobs.keys()]), 'with no word: every job whole, in the store\'s order, the very bytes the one turn made — a page of before the update reads what it read', { n: WHOLE.jobs.length, apart: apart(WHOLE, JSON.parse(was.out.text)) });
ok(was.out.json === 1 && was.out.sync && now.out.json === 0 && !now.out.sync && now.out.writes > 3 && now.beats > 3, `…now in pieces with turns between them (${now.out.writes} pieces, ${now.beats} turns); RED: in the copy one answer in its caller's own turn`);
const HEAD = ['id', 'head', 'kind', 'name', 'state', 'desiredUp', 'createdAt', 'clearedAt', 'reclearedAt', 'run', 'ack', 'ownerSession'], heads1 = HEADS.jobs.filter((j) => j.head);
ok(HEADS.jobs.length === JOBS && heads1.length === ended.length && ended.length > 2900 && HEADS.jobs.filter((j) => !j.head).every((j) => same(j, whole.get(j.id))), `?heads=1: the ${ended.length} ended tasks by their heads, the ${JOBS - ended.length} others whole, each in its place`, { heads: heads1.length, apart: HEADS.jobs.filter((j) => !j.head).map((j) => apart(j, whole.get(j.id), j.kind)).find(Boolean) });
ok(heads1.filter((h) => h.clearedAt === T0 && h.reclearedAt === T0 + 1).length === 1 && heads1.every((h) => { const w = whole.get(h.id); return Object.keys(h).every((k) => HEAD.includes(k)) && HEAD.every((k) => k === 'head' || same(h[k], k === 'run' ? { startedAt: w.run.startedAt, endedAt: w.run.endedAt } : w[k])); }), 'a head says what the whole row says, by the same rules (both stamps of a job cleared twice among them), and nothing of its brief, its command or its runs', heads1.filter((h) => h.reclearedAt).length);
ok(same([WHOLE.archivedCount, WHOLE.held], [HEADS.archivedCount, HEADS.held]) && WHOLE.archivedCount === 0 && WHOLE.held.total === 0 && heads.out.text.length * 4 < now.out.text.length, `both say how many are archived and what is held; ${heads.out.text.length} characters instead of ${now.out.text.length}`);
{
  const leak = (t) => VALUES.filter((v) => t.includes(v)).length, odd = heads1.find((j) => j.name.startsWith('deploy '));
  ok(leak(now.out.text) === 0 && leak(heads.out.text) === 0 && odd && odd.name === whole.get(odd.id).name && odd.name !== `deploy ${VALUES[3]}`, 'a head\'s name goes through the belt as the row\'s does: a stored value in it is masked in both', odd && odd.name);
  const pick = [heads1[3].id, 'jb-nosuch00', heads1[9].id, heads1[3].id, heads1[1].id], got = await get({ ids: pick.join(',') });
  ok(same(Object.keys(got), ['jobs']) && same(got.jobs, [heads1[3], heads1[9], heads1[1]].map((h) => whole.get(h.id))), '?ids=: these whole, as they are asked, one named twice once; one the store does not know is left out', { ids: got.jobs.length, apart: apart(got.jobs[0], whole.get(heads1[3].id)) });
  ok(rowsOf(await ask({ ids: heads1.slice(0, 260).map((j) => j.id).join(',') })).length === L.WHOLE_AT_ONCE && L.WHOLE_AT_ONCE === 200, 'no more than two hundred at one ask: the page\'s own bound');
  const o = JSON.parse(open.out.text), unseen = ended.filter((j) => M.attentionOf(j) === 'unacked-failure');
  ok(same(o.jobs.map((j) => j.id), [...jm.jobs.values()].filter((j) => !M.isTerminalOneShot(j) || unseen.includes(j)).map((j) => j.id)) && unseen.length > 2 && o.jobs.every((j) => j.head) && same(o.held, WHOLE.held), `?open=1: the heads of what has not ended and of the ${unseen.length} failures nobody has seen — ${o.jobs.length} of ${JOBS}`);
  const badge = (jobs) => L.badgeText(L.badgeCounts(jobs)), notice = (jobs) => M.endNotice(jobs, [CID.A, CID.B]);
  ok(same(badge(o.jobs), badge(WHOLE.jobs)) && badge(o.jobs).text === `${unseen.length + 5}!` && same(notice(o.jobs), notice(WHOLE.jobs)) && notice(o.jobs).jobs.length > 30, `…the rail's badge («${badge(o.jobs).text}») and the notice at a conversation's end say what they said of the whole list`, { badge: badge(o.jobs), was: badge(WHOLE.jobs) });
  ok(['A', 'B'].every((k) => same(M.ownedJobsView(HEADS.jobs, CID[k]), M.ownedJobsView(WHOLE.jobs, CID[k])) && M.ownedJobsView(HEADS.jobs, CID[k]).length > 900), '…Session Properties\' list of a conversation\'s jobs is the same from the heads');
  const archived = Array.from({ length: 80 }, (_, k) => ({ ...JSON.parse(JSON.stringify(ended[k])), id: `jb-0ld${String(k).padStart(5, '0')}`, archivedAt: T0 - 9e9, archivedWhy: 'done' })), kept = jm.archivedList;
  jm.archivedList = () => archived; const arch = JSON.parse((await ask({ archived: '1' })).text); jm.archivedList = kept;
  ok(arch.archived === true && same(arch.jobs.map((j) => j.id), archived.map((j) => j.id)) && arch.jobs.every((j) => j.archived === true && !j.head && j.context && Array.isArray(j.runs)), '?archived=1: every archived one, whole and marked (the page draws each)');
  const gone = ended.at(-1), r = await ask({ heads: '1' }, () => { jm.jobs.delete(gone.id); }); jm.jobs.set(gone.id, gone);
  ok(!r.sync && !idsOf(r).includes(gone.id) && idsOf(r).length === JOBS - 1, 'a job removed while the list is built is not told');
  const real = jm.headOf.bind(jm); let n = 0; jm.headOf = (j) => { if (++n === 2000) throw new Error('a made-up fault'); return real(j); };
  const bad = await ask({ heads: '1' }); jm.headOf = real;
  ok(bad.code === 500 && same(JSON.parse(bad.text), { error: 'the jobs could not be read: a made-up fault' }) && bad.writes === 0, 'a row that throws: the list is refused by name, never half a list');
}

// ════════ §2 THE PAGE ════════
console.log('§2 the page draws what it drew');
/** everything the panel draws of a list, as data: the counts, each section's line, each session's and family's line, and the cards that stand open */
function drawn(jobs, folds, names = { [CID.A]: 'the build conversation' }) {
  const lay = L.foldTasks(jobs.filter((j) => j.kind === 'task'), { expanded: folds || {}, sessionNames: names }), line = (x, keys) => keys.map((k) => x[k]);
  return { counts: L.badgeCounts(jobs), seen: L.ackableIds(jobs), sections: ['service', 'task', 'cron'].map((k) => { const l = jobs.filter((j) => j.kind === k); return [l.length, l.filter((j) => ['up', 'starting', 'scheduled', 'awaiting-user'].includes(j.state)).length]; }), flat: jobs.filter((j) => j.kind !== 'task'),
    tasks: lay.sessions.map((s) => [line(s, ['key', 'label', 'latestAt', 'count', 'running', 'awaiting', 'failedUnacked', 'ackable', 'expanded']), s.expanded ? s.groups.map((g) => [line(g, ['key', 'family', 'count', 'running', 'awaiting', 'failedUnacked', 'failedAcked', 'latestAt', 'expanded']), g.expanded ? g.jobs : null]) : null]) };
}
const cards = (d) => d.tasks.flatMap(([, gs]) => (gs || []).flatMap(([, js]) => js || []));
const all = L.foldTasks(WHOLE.jobs.filter((j) => j.kind === 'task'), {}), fold = (v, pick = () => true) => Object.fromEntries(all.groups.filter(pick).map((g) => [g.key, v]));
const page = async (folds, { answer = null, ...o } = {}) => { const asked = []; const r = await L.listToDraw(HEADS, { folds: () => folds, whole: async (ids) => { asked.push(ids); return answer ? answer(ids, asked.length) : get({ ids: ids.join(',') }); }, ...o }); return { r, asked }; };
{
  const cases = [['as it opens', null], ['every group closed', fold(false)], ['every third open', fold(true, (_, k) => k % 3 === 0)], ['a conversation closed', { ['s:' + CID.B]: false }]], told = [];
  for (const [what, folds] of cases) {
    const { r, asked } = await page(folds), a = drawn(r.jobs, folds), b = drawn(WHOLE.jobs, folds), want = cards(b).filter((j) => ended.some((e) => e.id === j.id)).length;
    told.push([what, same(a, b), asked.flat().length === want && new Set(asked.flat()).size === want && asked.every((x) => x.length <= 200), want]);
  }
  ok(told.every(([, x, y]) => x && y) && told[0][3] > 50 && told[1][3] === 0 && told[2][3] > 600, `each line, count, age and ✓ and each card as from the whole list; asked whole for the cards alone: ${told.map(([w, , , n]) => `${w} ${n}`).join(', ')} of ${ended.length}`, told);
  ok(!same(drawn(HEADS.jobs, null), drawn(WHOLE.jobs, null)), 'RED: drawn from the heads alone an open group\'s cards lack what they say');
}
{
  // between the two asks: one card's job goes; another starts again, its name now that of a closed family, which opens with it
  const { asked: [first] } = await page(null), gone = jm.jobs.get(first[0]), moved = jm.jobs.get(first[1]), closed = all.groups.find((g) => !g.defaultExpanded && g.sessionKey === 's:' + moved.owner.conversation.id), kept = { name: moved.name, state: moved.state };
  const { r, asked } = await page(null, { answer: (ids, n) => { if (n === 1) { jm.jobs.delete(gone.id); Object.assign(moved, { name: `${closed.family}-7`, state: 'up' }); } return get({ ids: ids.join(',') }); } });
  const [row] = (await get({ ids: moved.id })).jobs, a = drawn(r.jobs, null), b = drawn(WHOLE.jobs.filter((j) => j.id !== gone.id).map((j) => (j.id === moved.id ? row : j)), null); jm.jobs.set(gone.id, gone); Object.assign(moved, kept);
  ok(same(a, b) && asked.length >= 2 && asked.at(-1).length === closed.count && !cards(a).some((j) => j.head || j.id === gone.id), `a job gone between the two asks is not drawn; one that started again opens its new family, whose ${closed.count} are then asked for: as the list stands now`, { asks: asked.map((x) => x.length), apart: apart(a, b) });
  const no = { error: 'the job records cannot be read', code: 'records-unread' }, r1 = await page(null, { answer: () => no }), r2 = await page(null, { answer: () => null });
  ok(r1.r === no && r2.r === null, 'a refused second ask is the panel\'s refusal, as it came: no card is drawn from half its words');
  const went = await page(fold(true), { stands: () => false, answer: () => ({ jobs: [] }) });
  ok(went.r === null && went.asked.length === Math.ceil(ended.length / 200), 'a render that went meanwhile: nothing to draw and nothing more asked');
  const old = await L.listToDraw(WHOLE, { whole: () => { throw new Error('asked'); } });
  ok(same(old.jobs, WHOLE.jobs), 'a list that is whole already is drawn as it came: no second ask');
}
{
  // a press that asks for one job (row B-ae0a, src/lib/jobs-panel.js unfoldWanted): everything is folded, and its card is drawn all the same
  const tasks = HEADS.jobs.filter((x) => x.kind === 'task'), one = tasks.filter((x) => ended.some((e) => e.id === x.id))[7], shut = { ...fold(false), ...Object.fromEntries(all.sessions.map((s) => [s.key, false])) }, keys = L.foldKeysOf(one), open = { ...shut, ...Object.fromEntries(keys.map((k) => [k, true])) };
  ok(keys.length === 2 && L.drawnHeads(HEADS.jobs, shut).length === 0 && L.drawnHeads(HEADS.jobs, open).includes(one.id) && L.foldTasks(tasks, { expanded: open }).groups.filter((g) => g.expanded).length === 1, 'the two folds one job stands in, its conversation\'s and its family\'s, are opened by its row alone, and no other group with them', { keys });
}

// ════════ §3 THE BELT ════════
console.log('§3 the belt reads no further than it keeps');
const forms = VS.compileForms(VALUES.map((value, k) => ({ label: `apikey:row${k}`, value }))), plain = 'the log of a made-up build says a line like this one and then the next. ';
/** a text of `n` characters with a value at every `each`, the first at `from` */
const textWith = (n, each, from = 0) => { let t = ''; for (let k = 0; t.length < n; k++) { const v = VALUES[k % VALUES.length]; t += plain.repeat(Math.ceil((k ? each : from) / plain.length)).slice(0, k ? each : from) + v; } return t; };
{
  const texts = [textWith(140e3, 400), textWith(140e3, 60e3, INPUT_MAX - 11), textWith(140e3, 17), 'short ' + VALUES[2]], mosts = [90, INPUT_MAX - 1, INPUT_MAX + 1, 100e3, Infinity], off = [];
  for (const [i, t] of texts.entries()) { const w = VS.maskText(t, forms); for (const most of mosts) { const s = VS.maskText(t, forms, { most }); if (s.slice(0, most) !== w.slice(0, most) || (s.length < most && s !== w)) off.push([i, most]); } }
  ok(off.length === 0, `maskText with a \`most\`: its first characters are the whole text's (${texts.length} texts, ${mosts.length} bounds each)`, off);
  const about = [], places = [-60, -41, -39, -21, -20, -8, -1, 0, 1, 30].map((d) => INPUT_MAX + d); for (const at of places) { const t = plain.repeat(1300).slice(0, at) + VALUES[11] + plain.repeat(900), s = BELT.maskForSink(t, { dataDir: W.dir, message: true }); if (s.length > INPUT_MAX || [...Array(VALUES[11].length - 7).keys()].some((k) => s.includes(VALUES[11].slice(k, k + 8)) && !plain.includes(VALUES[11].slice(k, k + 8)))) about.push(at); }
  ok(about.length === 0, `a value at each of ${places.length} places about the end of what is kept: no eight characters of it are shown`, about.slice(0, 5));
  const cut = VS.maskText((plain.repeat(1300).slice(0, INPUT_MAX - 20) + VALUES[11]).slice(0, INPUT_MAX), forms);
  ok(cut.includes(VALUES[11].slice(0, 20)), 'RED: the same text cut before it is scrubbed shows the first half of the value');
}
const BSRC = 'src/agent-output-belt.js', OLDBELT = MJ.load(BSRC, anchored(read(BSRC), ', { most: INPUT_MAX }', '', 'the whole text read'), 'reads-it-all'), big = textWith(4e6, 5000);
const beltWas = await holdOf(() => OLDBELT.maskForSink(big, { dataDir: W.dir, message: true })), beltNow = await least(() => BELT.maskForSink(big, { dataDir: W.dir, message: true }));
ok(beltWas.out === beltNow.out && beltNow.out.length <= INPUT_MAX && beltNow.out.includes('[vault:apikey:row'), `a text of ${big.length} characters: what lands is the same to the last character (${beltNow.out.length} are kept, as before)`);

// ════════ §4 MEASURED ════════
console.log('§4 measured');
console.log(`  MEASURED over ${JOBS} made-up jobs, the loop's longest stretch: the whole list ${was.turn} ms before, ${now.turn} ms now; what a page asks for first ${was.turn} ms before, ${heads.turn} ms now; the badge ${was.turn} ms before, ${open.turn} ms now; a text of four million characters through the belt ${beltWas.turn} ms before, ${beltNow.turn} ms now. The mark: ${MARK_MS} ms`);
ok([now, heads, open].every((x) => x.turn * 4 < was.turn) && beltNow.turn * 4 < beltWas.turn, 'each longest stretch is under a quarter of the release\'s work in a copy', { was: was.turn, now: now.turn, heads: heads.turn, open: open.turn, beltWas: beltWas.turn, beltNow: beltNow.turn });

for (const x of copiesCensus(MJ.files, MJ.dir, REPO, { minCopies: 3, label: 'B-9a2a ' })) ok(x.pass === true, x.name, x.pass ? undefined : x.detail);
report();
