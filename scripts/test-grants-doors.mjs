#!/usr/bin/env node
// THE DOORS THAT ACT ON WHO MAY USE WHAT, WHILE IT IS ON ITS WAY TO THE DISK (B-574d, 主开发 r17708). The store and what stands of a change that the disk did not take: scripts/test-grants-landing.mjs. Here: what
// each door does behind the landing, what it says, and whose word counts meanwhile.
//   ① server.js: the one guard of the replies stands behind the gate and before the first /api route of the hub's own
//   ② THE CARD OF A BACKGROUND JOB: an Allow starts the job once it is on the disk; a Deny, or a close by another door, that comes before that takes it back and nothing starts
//   ③ AN AGENT'S ENTRY is deleted behind its rows; not on the disk: it stays, its jobs were stopped, and the person hears both
//   ④ the channels: a request's approval, a rule's removal, the hour of a conversation
//   ⑤ the sign-in card: «Always», asked twice, answered anew; a notice's new name
//   ⑥ a window: a request's share and the turn that is woken for it; a relaunch
//   ⑦ «IT IS THERE ALREADY» is no «saved»: a web login, an automation key, a job's approval
//   ⑧ THE PAGE'S SENTENCES by the half that stands, in three languages
// In process, over scratch folders and the real store writer with the stand-in of its thread (scripts/lib/held-grants.mjs): a write is held till the suite lifts it, or fails by the file's name.
// Each RED is a copy of the product with one place cut, run through the same leg. Run: node scripts/test-grants-doors.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants, until, asked } from './lib/held-grants.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), at = (f) => path.join(REPO, f), J = JSON.stringify, read = (f) => fs.readFileSync(at(f), 'utf8');
const GS = require(at('src/server/grants-store.js')), GM = require(at('src/grant-model.js')), VJ = require(at('src/vault-job.js')), { UserTodoManager } = require(at('src/user-todos.js'));
const { ok, report } = checker(), ROOT = scratch('grants-doors');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true }); process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, warn() { }, error() { }, info() { } }, MC = mutantCopies('grants-doors', REPO), cut = (f, tag, ...pairs) => MC.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), read(f)), tag);
const { world, leg } = heldGrants(ROOT), alive = setInterval(() => { }, 1000), turn = () => new Promise((r) => setImmediate(r));
const conv = (key) => ({ kind: 'conversation', key }), holds = (g, door, res) => g.rowsFor(door, res).flatMap((r) => r.to.map((e) => e.key || e.id || e.kind)), half = (r) => r.body.grantHalf || (r.status === 200 ? 'saved' : `${r.status} ${r.body.code}`);

console.log('① the one guard of the replies, in server.js');
{
  const GUARD = "app.use('/api', require('./src/server/grants-store.js').answerAfterLanding);", GATE = "require('./src/server/window-standing.js').current().gate(req, res, next)";
  /** where it stands among the hub's own mounts: behind the body's reader and the gate of the windows, before whatever answers an address under /api */
  const judge = (src) => {
    const lines = src.split('\n'), here = lines.findIndex((l) => l.startsWith(GUARD)), gate = lines.findIndex((l) => l.includes(GATE)), n = src.split('.answerAfterLanding').length - 1;
    const first = lines.findIndex((l, i) => i > gate && i !== here && (/\bapp\.(?:get|post|put|patch|delete|all|use)\(\s*\[?['"`]\/api/.test(l) || /\b(?:set[Uu]p|register|mount)\w*\(\s*(?:app\b|\{ ?app\b)/.test(l) || /\bapp\.use\(\w+Router\)/.test(l) || /^setupPersistence\(/.test(l)));
    const before = lines.slice(0, Math.max(here, 0)).flatMap((l) => (/\bapp\.(?:post|put|patch|delete|all)\(/.test(l) || /\bapp\.use\(\s*['"`]\/api/.test(l) ? [l.slice(0, 80)] : []));
    return [n === 1, here > gate && gate > 0, first > here && here >= 0, before.length === 0];
  };
  const SRC = read('server.js'), real = judge(SRC), gone = judge(SRC.replace(GUARD, '')), LAST = "require('./src/routes/editor.js').registerEditorRoutes(app,", late = judge(SRC.replace(GUARD, '').replace(`\n${LAST}`, `\n${LAST} `).replace(/(\nrequire\('\.\/src\/routes\/editor\.js'\)[^\n]*\n)/, `$1${GUARD}\n`));
  ok(J(real) === J([true, true, true, true]) && gone[0] === false && late[0] === true && late[2] === false, 'it is mounted once, behind the gate of the windows, and before the first route of the hub under /api (RED: not there; behind the first of them)', { real, gone, late });
}

console.log('② the approval card of a Background job');
{
  const DOORF = 'src/server/vault-job-door.js', DOOR = require(at(DOORF)), ENTRY = 'secret:k1', RES = `secrets:${ENTRY}#secret`, CONV = 'conv-a';
  /** the door over the real For-you store and the held grants, its engine a stand-in that starts what the gate lets go */
  const hub = async (D = DOOR, two = false) => {
    const w = world(), todos = new UserTodoManager({ dataDir: w.data, expirySweepMs: 0 }), told = [], starts = [], unlocks = [], v = { st: 'unlocked' };
    const vault = { state: () => v.st, secretNames: () => [{ name: ENTRY, prov: 'minted', at: 1 }], audit: (_, l) => told.push(l.op), noteUse() { }, blocked: () => false, onUnlock: (fn) => unlocks.push(fn) };
    const job = { id: 'jb-0000aaaa', kind: 'service', state: 'waiting', waitFor: 'approval', owner: { conversation: { id: CONV } }, cmd: { argv: ['/bin/true'], cwd: w.dir }, vault: [{ name: 'KEY', ref: `vault://secrets/${ENTRY}/secret` }] };
    const door = D.create({ vault, grants: () => w.g, userTodos: todos, nameOf: () => 'Harbour' }), jobs = new Map([[job.id, job]]), refused = [];
    door.bindJobs({ jobs, vaultRefused: (id, r) => { refused.push(r.code); job.state = 'failed'; } });
    door.onChange((why) => { if (job.state === 'waiting' && door.gate(job).go) { job.state = 'up'; starts.push(why); } });
    if (!door.ask(job, { missing: ['KEY'] }).ok) throw new Error('the harness: the card was not asked for'); await door.factsLanded();
    const cardOf = (j) => { const it = todos.snapshot().open.find((i) => i.action && i.action.type === VJ.ASK_TYPE && i.jobId === j.id); if (!it) throw new Error('the harness: no card was filed'); return it; }, item = cardOf(job);
    let other = null; if (two) { const j2 = { ...job, id: 'jb-0000bbbb' }; jobs.set(j2.id, j2); if (!door.ask(j2, { missing: ['KEY'] }).ok) throw new Error('the harness: the second card was not asked for'); await door.factsLanded(); other = cardOf(j2); }
    const press = (answer, it = item) => asked(() => door.answer(it.action.askId, { answer, reauthed: true, person: true, rev: 1 }));
    return { w, door, job, starts, refused, press, other, card: () => { const it = todos.get(item.id); return it.status === 'open' ? 'open' : it.resolvedBy; }, close: () => door.askOver(job.id), unlock: () => { for (const fn of unlocks) fn(); }, mem: () => w.g.rowsFor('vault-job', RES).length };
  };
  const D1 = ["if (air && !air.goes) air.undo(); ", ''], D2 = ["if (!it1 || it1.status !== 'open') air.undo();", ''], GO = ["return v.go && v.refs.length && [...answering.values()].some((a) => !a.goes && a.jobId === VJ.askJobIdOf(job)) ? { wait: 'approval', missing: [] } : v;", 'return v;'];
  // an Allow that waits for the disk: an unlock, or another judging of the job, starts nothing; its landing does, once. RED: whoever looks meanwhile starts it
  const slow = leg(async (D) => { const h = await hub(D); h.w.hang(); const yes = h.press('allow'); await h.w.hangs(); await turn(); h.unlock(); const mid = [h.starts.length, h.card()]; h.w.lift(); const r = await yes; return [mid, half(r), r.body.outcome || r.body.code, h.starts.length, h.card()]; });
  const [sl, slRed] = await Promise.all([slow(), slow(cut(DOORF, 'starts-in-the-air', GO))]);
  ok(J(sl) === J([[0, 'open'], 'saved', 'allowed', 1, 'allowed']) && slRed[0][0] === 1, 'allowed while the disk takes its time: the job starts as the approval is on it, once, and an unlock in between starts nothing (RED: that one starts it on a right which is nowhere)', { sl, slRed });
  // A PERSON'S LATER WORD: denied, or the card over by another door (its job stopped), before it landed. RED twice: what it wrote stays in memory; and nobody asks at the landing whether the card is still open
  const later = leg(async (how, D) => { const h = await hub(D); h.w.hang(); const yes = h.press('allow'); await h.w.hangs(); await turn(); const no = how === 'deny' ? h.press('deny') : (h.close(), null); await turn(); const mem = h.mem(); h.w.lift(); const a = await yes, d = no && await no; h.w.lands(); return { mem, allow: a.body.outcome || a.body.code, deny: d && d.body.outcome, starts: h.starts.length, job: h.job.state, refused: h.refused, card: h.card(), rows: h.mem(), disk: !!h.w.row('vault-job', RES) }; });
  const [no, off, noRed, noRed2, offRed] = await Promise.all([later('deny'), later('close'), later('deny', cut(DOORF, 'stays-till-it-lands', D1)), later('deny', cut(DOORF, 'nobody-asks', D1, D2)), later('close', cut(DOORF, 'nobody-asks-either', D1, D2))]);
  ok(J(no) === J({ mem: 0, allow: 'ask_settled', deny: 'denied', starts: 0, job: 'failed', refused: ['vault_denied'], card: 'denied', rows: 0, disk: false }) && noRed.mem === 1 && noRed.starts === 0 && noRed2.disk === true && noRed2.allow === 'allowed', 'a Deny pressed while the Allow is on its way: the right is taken back at once, the job does not start, and the Allow hears that the card was answered (RED twice: it is in memory till the landing; the Allow lands and stands, behind a card that says «denied»)', { no, noRed, noRed2 });
  ok(J(off) === J({ mem: 0, allow: 'ask_settled', deny: null, starts: 0, job: 'waiting', refused: [], card: 'ask-over', rows: 0, disk: false }) && offRed.disk === true, 'the same where the job was stopped meanwhile, and its card is over (RED: the Allow stands)', { off, offRed });
  // two jobs of one conversation over one entry, both allowed, one of them denied before either is on the disk, which refuses it all: the Deny asks for nothing that the other one's Allow gave
  const beside = leg(async (D) => { const h = await hub(D, true); h.w.hang(); h.w.fails(true); const b = h.press('allow', h.other); await h.w.hangs(); const a = h.press('allow'); await turn(); const no = h.press('deny'); await turn(); h.w.lift(); return [half(await b), (await a).body.code, half(await no), (await no).body.outcome || null]; });
  const [be, beRed] = await Promise.all([beside(), beside(cut(DOORF, 'asks-for-the-others-too', [', by, { taking: true })', ', by)']))]);
  ok(J(be) === J(['given', 'ask_settled', 'saved', 'denied']) && beRed[2] === 'given', 'one of two jobs is denied while the Allow of both is on its way and the disk refuses it: that one hears «denied», the other one\'s Allow «not saved» (RED: the Deny is told to try again)', { be, beRed });
  // the disk refuses it: the card stays open, and the same press works later
  const fails = leg(async () => { const h = await hub(); h.w.fails(true); const r = await h.press('allow'), mid = [half(r), h.starts.length, h.card(), h.mem()]; h.w.lands(); const again = await h.press('allow'); return [mid, again.body.outcome, h.starts.length, h.card()]; });
  ok(J(await fails()) === J([['given', 0, 'open', 0], 'allowed', 1, 'allowed']), 'the disk refuses the approval: «not saved», nothing starts, the card stays open; pressed again it starts');
}

console.log('③ an agent\'s entry goes behind its rows');
{
  const PF = 'src/server/vault-paste-door.js', PD = require(at(PF)), VUG = require(at('src/server/vault-use-grants.js')), VJD = require(at('src/server/vault-job-door.js')), E = 'agent:conv-a/key', RES = `secrets:${E}#secret`;
  const del = leg(async (P, how) => {
    const w = world(), dropped = [], stopped = [], listed = [{ name: E, prov: 'agent', at: 1 }], vault = { state: () => 'unlocked', macOf: () => 'a'.repeat(64), secretNames: () => listed, audit() { }, noteUse() { }, blocked: () => false, onUnlock() { }, onLock() { }, contentsChanged() { }, secretDrop: (n) => { dropped.push(n); listed.length = 0; return { ok: true }; } };
    const jobs = new Map([['jb-0000aaaa', { id: 'jb-0000aaaa', state: 'up', owner: { conversation: { id: 'conv-a' } }, vault: [{ name: 'KEY', ref: require(at('src/vault-run.js')).refFor('secrets', E, 'secret').ref }] }]]), vaultJob = VJD.create({ vault, grants: () => w.g }), stop = (id) => { stopped.push(id); return true; };
    vaultJob.bindJobs({ jobs, vaultEntryGone: stop });
    const useGrants = VUG.create({ grants: () => w.g, vault, dataDir: w.data, log: () => { } }), door = P.create({ vault, vaultJob, useGrants });
    if (how !== 'bare' && !w.g.set('vault-job', RES, { to: [{ ...conv('conv-a'), jobs: ['jb-0000aaaa'] }] }).ok) throw new Error('the harness: the approval'); w.lands();
    if (how === 'meanwhile') { w.hang(); const p = asked(() => door.dropAgentEntry(E)); await w.hangs(); if (!w.g.set('vault-job', RES, { to: [{ ...conv('conv-a'), jobs: ['jb-0000bbbb'] }] }).ok) throw new Error('the harness: the second approval'); w.lift(); const r = await p; w.lands(); return [r.body.ok === true, dropped.length, w.g.rowsFor('vault-job', RES).length, w.disk().rows.length]; }
    if (how === 'bare') { w.hang(); w.g.set('exit', 'h1:use', { to: [conv('conv-b')] }); await w.hangs(); } else w.fails(true);
    let r = null; const p = asked(() => door.dropAgentEntry(E)).then((x) => { r = x; }); if (how === 'bare') { for (let i = 0; i < 20 && !r; i++) await turn(); const now = [!!r && r.body.ok === true, dropped.length]; w.lift(); await p; return now; }
    await p; return [r.body.code || 'deleted', r.body.grantHalf || null, r.body.grantKept || null, dropped.length, w.g.rowsFor('vault-job', RES).length, stopped.length > 0, w.disk().rows.length, String(r.body.words || '')];
  });
  const [d, dRed, bare, bareRed] = await Promise.all([del(PD), del(cut(PF, 'before-its-rows', ['const out = landing(useGrants, rows, step, { own: true, again: true });', 'const r0 = rows(), out = r0 && r0.ok ? step() : r0;'])), del(PD, 'bare'), del(cut(PF, 'held-by-another', ['landing(useGrants, rows, step, { own: true, again: true })', 'landing(useGrants, rows, step)']), 'bare')]);
  ok(J(d.slice(0, 7)) === J(['entry_not_deleted', 'taken', 'entry', 0, 0, true, 1]) && /was not deleted/.test(d[7]) && /were stopped/.test(d[7]) && dRed[3] === 1 && dRed[6] === 1, 'its rows are not off the disk: the entry stays, its users are out and its jobs were stopped, and the answer says all of it in words of its own (RED, the entry first: it is gone, and the disk still says who may use the next one of that name)', { d, dRed });
  const [mean, meanRed] = await Promise.all([del(PD, 'meanwhile'), del(cut(PF, 'what-came-meanwhile', ['{ own: true, again: true }', '{ own: true }']), 'meanwhile')]);
  ok(J(mean) === J([true, 1, 0, 0]) && J(meanRed) === J([true, 1, 1, 1]), 'a job is allowed to use it while its delete waits for the disk: that goes too, before the entry (RED: it stays, for the next entry of that name)', { mean, meanRed });
  ok(J(bare) === J([true, 1]) && J(bareRed) === J([false, 0]), 'an entry that nobody was given goes at once, whatever else is on its way (RED: it waits for a row of another door)', { bare, bareRed });
}

console.log('④ the channels');
{
  const AF = 'src/server/channels-access.js', EF = 'src/server/channels-engine.js', ENG = require(at(EF)), WIN = require(at('src/channel-api-window.js')), A = 'fake-poll', C = 'fake-poll-ops', AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: ['g1'], msgLevelFor: () => 'none' }, B = { kind: 'agent', id: 'agent-2', name: 'Other' };
  const engineOver = (f, tag, ...pairs) => { const over = MC.write(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), read(f)), tag); return MC.load(EF, anchored(read(EF), "require('./channels-access.js')", `require(${J(over)})`, tag), `${tag}-engine`); };
  const hub = async (E = ENG) => { const w = world(), eng = E.create({ dataDir: w.data, env: { VIBESPACE_CHANNELS_FAKE: '1' }, grants: w.g, userTodos: new UserTodoManager({ dataDir: w.data, expirySweepMs: 0 }), broadcast: () => { }, log: quiet, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] }); await eng.pass(A, { force: true }); return { w, eng, end: async () => { w.lands(); await eng.stop?.(); } }; };
  const approve = leg(async (E) => { const { w, eng, end } = await hub(E); await eng.setAgentDirectory(A, { groups: true }); await eng.setReach(A, C, { principal: { kind: 'group', id: 'g1', name: 'Ops' }, level: 'requestable' }); w.lands();
    const rq = await eng.request(AG, A, C, 'to answer the alert'); if (!rq.ok) throw new Error(`the harness: the request (${rq.code})`); w.lands(); w.fails(true); const r = await asked(() => eng.decideRequest(rq.request.id, true)), status = eng.store.index.peek(`${A}/${C}`).reachRequests[0].status; w.lands(); const again = await eng.decideRequest(rq.request.id, true); await end(); return [r.body.ok, half(r), status, again.ok]; });
  const RULE = { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] };
  const unrule = leg(async (E) => { const { w, eng, end } = await hub(E); const made = await eng.setGrain(A, { kind: 'pattern' }, { pattern: RULE, access: [{ principal: B, authority: 'draft' }] }, { by: 'user' }); if (!made.ok) throw new Error(`the harness: the rule (${made.code})`); w.lands(); const id = made.grain.id; w.fails(true); const r = await asked(() => eng.removePattern(A, id)), stands = !!(eng.store.index.table('patternAssignments') || {})[id]; w.lands(); const again = await eng.removePattern(A, id); await end(); return [r.body.ok, half(r), r.body.grantKept || null, /was not removed/.test(r.body.error || ''), stands, again.ok]; });
  const hour = leg(async (E) => { const { w, eng, end } = await hub(E); w.fails(true); const r = await eng.setApiWindow('c1', { kind: 'agent', id: 'agent-1' }, (e) => WIN.open(e, 'upload', { now: Date.now(), by: 'user' })), open = eng.apiWindows().length; await end(); return [r.ok, r.half || null, open]; });
  const LAND = ["await CG.landing(() => CG.setLevel(CG.RES.request(en.key), v.grant.principal, 'visible', { at: t, by }))", "CG.setLevel(CG.RES.request(en.key), v.grant.principal, 'visible', { at: t, by })"], LAND2 = ['await CG.landing(() => CG.removeRule(id, { by }))', 'CG.removeRule(id, { by })'];
  const [ap, apRed, un, unRed, ho, hoRed] = await Promise.all([approve(), approve(engineOver(AF, 'approved-before', LAND)), unrule(), unrule(engineOver(AF, 'removed-before', LAND2)), hour(), hour(cut(EF, 'opened-before', ['return CG.landing(() => CG.setApiWindow(cred, principal, fn, { by }));', 'return CG.setApiWindow(cred, principal, fn, { by });']))]);
  ok(J(ap) === J([false, 'given', 'open', true]) && apRed[2] === 'approved', 'a request for access is approved and the disk refuses it: the request is open yet, the answer says that nothing changed, and it can be approved again (RED: it says «approved», and gives nothing)', { ap, apRed });
  ok(J(un) === J([false, 'taken', 'rule', true, true, true]) && unRed[4] === false, 'a rule is removed and its rows are not off the disk: the rule is there yet, in words of its own, and is removed by the next press (RED: it is gone, and what it gave is on the disk)', { un, unRed });
  ok(J(ho) === J([false, 'given', 0]) && hoRed[0] === true, 'an hour of calls is allowed and the disk refuses it: no hour, and whoever would run on it hears so before anything runs (RED: «allowed», and the calls go)', { ho, hoRed });
}

console.log('⑤ the sign-in card');
{
  const SF = 'src/server/sign-in-notice.js', SN = require(at(SF)), who = { conversationKey: 'conv-a', conversationKeys: ['conv-a'], sessionKey: 'claude:conv-a', name: 'Harbour' }, CALL = { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_rsa', act: 'read' };
  const hub = (S = SN, more = {}) => { const w = world(), todos = new UserTodoManager({ dataDir: w.data, expirySweepMs: 0 }), e = S.create({ userTodos: todos, grants: () => w.g, ...more }), card = () => todos.snapshot().open.find((i) => i.action && i.action.type === S.ACTION_TYPE); return { w, e, todos, has: () => holds(w.g, S.DOOR, 'ssh'), open: () => !!card(), files: (c = who) => { e.verdict(c, CALL); return card().action.askId; } }; };
  const always = leg(async (S) => { const h = hub(S), id = h.files(); h.w.fails(true); const r = await asked(() => h.e.answer(id, 'always')), mid = [half(r), h.open(), h.has().length]; h.w.lands(); const again = await asked(() => h.e.answer(id, 'always')); return [mid, again.body.ok, h.open(), h.has()]; });
  const [al, alRed] = await Promise.all([always(SN), always(cut(SF, 'closed-before', ['const out = landing(g, put, then);', 'const r0 = put(), out = r0 && r0.ok ? then(r0) : r0;']))]);
  ok(J(al) === J([['given', true, 0], true, false, ['conv-a']]) && alRed[0][1] === false, '«Always» and the disk refuses it: the card stays open, and the same press works later (RED: the card is closed over a right that is gone)', { al, alRed });
  const anew = leg(async (S) => { const h = hub(S), id = h.files(); h.w.hang(); const a = asked(() => h.e.answer(id, 'always')); await h.w.hangs(); const b = asked(() => h.e.answer(id, 'always')); await turn(); const c = asked(() => h.e.answer(id, 'deny')); await turn(); const mem = h.has().length; h.w.lift(); const all = [await a, await b, await c].map((r) => (r.body.ok ? r.body.outcome || 'yes' : r.body.code)); h.w.lands(); return [mem, all, h.open(), h.has().length, !!h.w.row(SN.DOOR, 'ssh')]; });
  const [an, anRed] = await Promise.all([anew(SN), anew(cut(SF, 'the-first-word-stands', ['if (rec.going) rec.going.undo();', '']))]);
  ok(an[0] === 0 && an[1][0] === 'ask_unknown' && an[1][1] === 'ask_unknown' && !/ask_/.test(an[1][2]) && J(an.slice(2)) === J([false, 0, false]) && anRed[0] === 1, '«Always», pressed twice, and then «no» while it is on its way: both of them hear of the one landing, the «no» stands, and the right is gone at once (RED: it is there till the landing)', { an, anRed });
  // its name changed (a conversation that had no id yet): one bad write does not lose it. RED: it is taken for a new right, and goes back
  const W = { conversationKey: 'webui:w1', conversationKeys: ['webui:w1'], sessionKey: 'webui:w1', name: 'Harbour' }, now = { ...who, conversationKeys: ['conv-a', 'webui:w1'] };
  const carried = leg(async (S) => { const h = hub(S), id = h.files(W); await h.e.answer(id, 'always'); h.w.lands(); h.w.fails(true); const passes = h.e.verdict(now, CALL).decision; await h.w.failed(); await turn(); const mem = h.has(); h.w.lands(); return [passes, mem, ((h.w.row(SN.DOOR, 'ssh') || {}).to || []).map((e) => e.key)]; });
  const [ca, caRed] = await Promise.all([carried(SN), carried(cut(SF, 'a-new-right', ["g.moveConversation(from, to, 'sign-in-notice', { only: { door: DOOR, resource: kind } })", "g.set(DOOR, kind, { to: [...was.to.filter((p) => !named(p, from)), { kind: 'conversation', key: to }], except: was.except || [] }, 'sign-in-notice')"]))]);
  ok(J(ca) === J(['pass', ['conv-a'], ['conv-a']]) && !caRed[1].includes('conv-a'), 'an «Always» goes on under the conversation\'s new id over a write that fails: it stands, and lands with the next one (RED: it is lost for good)', { ca, caRed });
  // …and gets it while the «Always» is on its way, and then the person says no. RED: the «no» looks for the earlier name alone
  const renamed = leg(async (S) => { const h = hub(S), id = h.files(W); h.w.hang(); const a = asked(() => h.e.answer(id, 'always')); await h.w.hangs(); const passes = h.e.verdict(now, CALL).decision, mid = h.has(), c = asked(() => h.e.answer(id, 'deny')); await turn(); const mem = h.has(); h.w.lift(); const all = [(await a).body.code, half(await c)]; h.w.lands(); return [passes, mid, mem, all, !!h.w.row(SN.DOOR, 'ssh')]; });
  const [re, reRed] = await Promise.all([renamed(SN), renamed(cut(SF, 'the-earlier-name-alone', ['if (q.going && q.kind === kind && q.going.keys.has(from)) q.going.keys.add(to);', ';']))]);
  ok(J(re) === J(['pass', ['conv-a'], [], ['ask_unknown', 'saved'], false]) && J(reRed[2]) === J(['conv-a']) && reRed[4] === true, 'its conversation gets its id while the «Always» is on its way, and then the person says no: the right is gone under that id too (RED: it stands, behind a «no»)', { re, reRed });
  const twice = leg(async (S) => { const h = hub(S), id = h.files(); await h.e.answer(id, 'always'); h.w.lands(); h.w.hang(); h.w.fails(true); const a = asked(() => h.e.revoke('ssh', ['conv-a'])); await h.w.hangs(); const b = asked(() => h.e.revoke('ssh', ['conv-a'])); h.w.lift(); return [half(await a), half(await b)]; });
  const [tw, twRed] = await Promise.all([twice(SN), twice(cut(SF, 'gone-here-is-gone', ['g.asItStands?.(DOOR, kind, { taking: true }); ', '']))]);
  ok(J(tw) === J(['taken', 'taken']) && twRed[1] === 'saved', 'taken back, and asked once more before that is on the disk: both hear that it is not saved yet (RED: the second hears «saved»)', { tw, twRed });
}

console.log('⑥ a window');
{
  const TF = 'src/server/window-targets-engine.js', RF = 'src/server/window-request.js', TARGETS = require(at(TF)), REQ = require(at(RF)), PRESS = require(at('src/write-origin.js'));
  const hub = (T = TARGETS, before = null) => {
    const w = world({ before }), rec = (id) => ({ id, label: 'Ours', state: 'ready', display: ':77', pids: {}, exec: 'ours', backend: 'vnc-display', startedAt: 1 }), records = new Map([['da-1', rec('da-1')]]), sessions = new Map([['s-a', { agentToken: 'vsst_a', name: 'Alpha', backend: 'claude', backendSessionId: 'conv-a', claudeSessionId: 'conv-a' }]]);
    const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: () => [], x11EnvFor: () => null }, eng = T.create({ keeper, dataDir: w.data, env: () => ({}), activeSessions: sessions, bins: { xdotool: null, gdbus: null, ffmpeg: null }, grants: () => w.g, log: quiet });
    return { w, eng, records, sessions, rec, shared: (h) => holds(w.g, 'window', h).length };
  };
  const wakes = leg(async (R, back) => {
    const h = hub(), sent = [], deliver = { stashFor: () => { sent.push('kept for its next turn'); return { stored: true }; }, deliverToConversation: async () => { sent.push('woken'); return { ok: true }; } }, door = R.create({ engine: h.eng, deliver, activeSessions: h.sessions, log: quiet });
    if (back) { h.w.hang(); const p = door.request({ handle: 'da-1', sessionId: 's-a' }).then(() => 'asked', (e) => e.code); await h.w.hangs(); h.eng.revokeReach('da-1', { kind: 'session', id: 's-a' }); h.w.lift(); const said = await p; return [said, sent.length, h.shared('da-1')]; }
    h.w.fails(true); const no = await door.request({ handle: 'da-1', sessionId: 's-a' }).then(() => ['asked', null], (e) => [e.code, e.grantHalf || null]), mid = [...no, sent.length, h.shared('da-1')]; h.w.lands(); const yes = await door.request({ handle: 'da-1', sessionId: 's-a' }); return [mid, yes.ok, sent.length, h.shared('da-1')];
  });
  const [wa, waRed, bk] = await Promise.all([wakes(REQ), wakes(cut(RF, 'asked-before', ['await (engine.grantReachLanded || engine.grantReach)(', 'await engine.grantReach('])), wakes(REQ, true)]);
  ok(J(wa) === J([['not_written', 'given', 0, 0], true, 1, 1]) && waRed[0][0] === 'asked' && waRed[0][2] === 1, 'a window is shown to an agent with a request, and the disk refuses the share: the agent is asked nothing, and the person hears which half stands; pressed again it is (RED: the agent is told of a window that it cannot see)', { wa, waRed });
  ok(J(bk) === J(['share_taken_back', 0, 0]), '…and taken back by the person while it is on its way: nothing is asked of the agent', bk);
  // shown to that agent before, and that is on the disk: another door's row on its way is not this request's
  const shown = leg(async (T) => { const h = hub(T), sent = [], door = REQ.create({ engine: h.eng, deliver: { stashFor: () => { sent.push('kept for its next turn'); return { stored: true }; } }, activeSessions: h.sessions, log: quiet }); h.eng.grantReach('da-1', { kind: 'session', id: 's-a' }); h.w.lands(); h.w.hang(); h.w.g.set('exit', 'h1:use', { to: [conv('conv-b')] }); await h.w.hangs(); let r = null; const p = door.request({ handle: 'da-1', sessionId: 's-a' }).then(() => { r = 'asked'; }, (e) => { r = e.code; }); for (let i = 0; i < 20 && !r; i++) await turn(); const said = [r, sent.length]; h.w.lift(); await p; return said; });
  const [sh, shRed] = await Promise.all([shown(TARGETS), shown(cut(TF, 'waits-for-another', ['grantReach(handle, principal, how) }), undefined, { own: true });', 'grantReach(handle, principal, how) }));']))]);
  ok(J(sh) === J(['asked', 1]) && J(shRed) === J([null, 0]), 'a window that the agent was shown before: a request goes at once, whatever else is on its way (RED: it waits for a row of another door, and is refused with it)', { sh, shRed });
  // a relaunch: its share goes on under the new name over a write that fails. RED: it is taken for a new one, and goes back
  const moves = leg(async (T) => { const h = hub(T); h.eng.grantReach('da-1', { kind: 'session', id: 's-a' }); h.w.lands(); h.records.set('da-2', h.rec('da-2')); h.records.set('da-1', { ...h.rec('da-1'), state: 'exited', replacedBy: 'da-2' }); h.w.fails(true); h.eng.reconcile({ graceMs: 0 }); await h.w.failed(); await turn(); const mem = h.shared('da-2'); h.w.lands(); return [mem, !!h.w.row('window', 'da-2'), !!h.w.row('window', 'da-1')]; });
  const [mo, moRed] = await Promise.all([moves(TARGETS), moves(cut(TF, 'a-new-share', ["g.goesOn('window', from, to, 'keeper');", "g.setMany([{ door: 'window', resource: String(to), to: r.to, except: r.except || [] }, { door: 'window', resource: String(from), to: [], except: [], removeExcept: r.except || [] }], 'keeper');"]))]);
  ok(J(mo) === J([1, true, false]) && moRed[0] === 0, 'a window is started again under another name while the disk refuses: its share goes on, and lands with the next write (RED: whoever had it has to be asked again)', { mo, moRed });
  // …and the hub ended between its two files: the mode is on the disk under the new name, the rows under the old one
  const between = leg(async (T) => { const a = hub(T); a.eng.grantReach('da-1', { kind: 'session', id: 's-a' }); a.w.lands(); const rows = fs.readFileSync(a.w.F), h = hub(T, (d) => { fs.writeFileSync(path.join(d, 'grants.json'), rows); fs.writeFileSync(path.join(d, 'window-reach.json'), J({ v: 1, savedAt: 1, windows: { 'da-2': { windowId: 'da-2', mode: 'auto' } } })); }); h.records.set('da-2', h.rec('da-2')); h.records.set('da-1', { ...h.rec('da-1'), state: 'exited', replacedBy: 'da-2' }); const was = h.shared('da-1'); h.eng.reconcile({ graceMs: 0 }); return [was, h.shared('da-1'), h.shared('da-2')]; });
  const [bt, btRed] = await Promise.all([between(TARGETS), between(cut(TF, 'the-mode-is-there', ['(!hasShare(next) || (!rowsOf(next).length && rowsOf(h).length))', '!hasShare(next)']))]);
  ok(J(bt) === J([1, 0, 1]) && J(btRed) === J([1, 0, 0]), 'the hub ended between the two files of that share: the next start carries it too (RED: the mode is taken for the share, and the only copy of who had it is dropped)', { bt, btRed });
}

console.log('⑦ «it is there already» is no «saved»');
{
  const LF = 'src/server/browser-logins.js', KF = 'src/server/automation-engine.js', JF = 'src/server/vault-job-door.js', CONV = '11111111-2222-4333-8444-555555555555', NAME = 'web-login:https://harbour.example#ada', vault = { state: () => 'unlocked', secretNames: () => [], secretGet: () => ({ ok: false }), audit() { }, noteUse() { }, blocked: () => false, onUnlock() { }, onLock() { } };
  /** the same ask twice inside one write that hangs and then fails → what each of them hears */
  const both = async (w, ask) => { w.hang(); w.fails(true); const a = asked(ask); await w.hangs(); const b = asked(ask); await turn(); w.lift(); return [half(await a), half(await b)]; };
  const login = leg(async (L) => { const w = world(), e = L.create({ vault, dataDir: w.data, grants: () => w.g }); return both(w, () => e.grant(NAME, 'this-account', `session:${CONV}`)); });
  const [lo, loRed] = await Promise.all([login(require(at(LF))), login(cut(LF, 'there-is-saved', ['if (has && !exceptList) { g.asItStands?.(BL.DOOR, resource); return', 'if (has && !exceptList) { return']))]);
  ok(J(lo) === J(['given', 'given']) && J(loRed) === J(['given', 'saved']), 'a web login is given to a conversation, twice: both hear that it is not saved (RED: the second hears «saved», of a right that is taken back a moment later)', { lo, loRed });
  // …and its delete goes behind its rows; one that nobody was given goes at once
  const gone = leg(async (L, bare) => {
    const w = world(), dropped = [], e = L.create({ vault: { ...vault, secretDrop: (n) => { dropped.push(n); return { ok: true }; } }, dataDir: w.data, grants: () => w.g }), ask = () => asked(() => e.drop(NAME)), OWN = NAME.replace('web-login:', '');
    if (bare) { w.hang(); w.g.set('exit', 'h1:use', { to: [conv('conv-b')] }); await w.hangs(); let r = null; const p = ask().then((x) => { r = x; }); for (let i = 0; i < 20 && !r; i++) await turn(); const now = [!!r && r.body.ok === true, dropped.length]; w.lift(); await p; return now; }
    if (!e.grant(NAME, 'this-account', `session:${CONV}`).ok) throw new Error('the harness: the login was not given'); w.lands(); w.fails(true); const r = await ask(), mid = [r.body.code || 'gone', r.body.grantHalf || null, r.body.grantKept || null, dropped.length, w.g.rowsFor('browser-login', OWN).length, !!w.row('browser-login', OWN)]; w.lands(); return [...mid, (await ask()).body.ok, dropped.length];
  });
  const ROAD = 'r = landing(store(), rows, step, { own: true, again: true });', LGN = require(at(LF)), [go, goRed, goBare, goBareRed] = await Promise.all([gone(LGN), gone(cut(LF, 'the-login-first', [ROAD, 'r0 = rows(), r = r0 && r0.ok ? step() : r0;'])), gone(LGN, true), gone(cut(LF, 'held-by-another-too', [ROAD, 'r = landing(store(), rows, step);']), true)]);
  ok(J(go) === J(['not_written', 'taken', 'login', 0, 0, true, true, 1]) && goRed[3] === 1 && goRed[5] === true, 'a web login is deleted and its rows are not off the disk: it is there yet, its users are out, the answer says both, and the next press deletes it (RED, the login first: it is gone, and the disk still says who may use the next one of that name)', { go, goRed });
  ok(J(goBare) === J([true, 1]) && J(goBareRed) === J([false, 0]), 'one that nobody was given goes at once, whatever else is on its way (RED: it waits for a row of another door)', { goBare, goBareRed });
  const since = leg(async (L) => { const w = world(), dropped = [], e = L.create({ vault: { ...vault, secretDrop: (n) => { dropped.push(n); return { ok: true }; } }, dataDir: w.data, grants: () => w.g }), OWN = NAME.replace('web-login:', ''), give = () => { if (!e.grant(NAME, 'this-account', `session:${CONV}`).ok) throw new Error('the harness: the login was not given'); }; give(); w.lands(); w.hang(); const p = asked(() => e.drop(NAME)); await w.hangs(); give(); w.lift(); const r = await p; w.lands(); return [r.body.ok, dropped.length, w.g.rowsFor('browser-login', OWN).length, !!w.row('browser-login', OWN)]; });
  const [si, siRed] = await Promise.all([since(LGN), since(cut(LF, 'what-came-since', [ROAD, 'r = landing(store(), rows, step, { own: true });']))]);
  ok(J(si) === J([true, 1, 0, false]) && J(siRed) === J([true, 1, 1, true]), 'a web login is given to somebody while its delete waits for the disk: that goes too, before the login (RED: it stays, for the next login of that name)', { si, siRed });
  const { keysWorld } = await import('./automation-keys-world.mjs'), KW = keysWorld({ dir: path.join(ROOT, 'keys'), now: Date.now() });
  const key = leg(async (E, tag) => { const w = world(), { engine, vault: v } = await KW.mkWorld(tag, { E: { create: (o) => E.create({ ...o, grants: () => w.g }) } }), m = engine.mint({ name: 'dispatch', scopes: ['conversations.rename'], by: 'user' }); if (!m.ok) throw new Error(`the harness: the key (${m.code})`); const give = () => engine.grant(m.key.id, [`session:${CONV}`]), two = await both(w, give); w.lands(); const third = await asked(give), rows = w.g.rowsOfDoor('automation-key-use').length; w.lands(); try { v.close?.(); } catch { } return [...two, half(third), third.body.already === true, rows]; });
  const [ke, keRed] = await Promise.all([key(require(at(KF)), 'given'), key(cut(KF, 'there-is-saved-too', ["for (const door of ['automation-key-use', 'automation-key-reach']) grantsOf()?.asItStands?.(door, there.id); continue;", 'continue;'], ['return !st || st.rowsFor(\'automation-key-use\', g.id).length > 0;', 'return true;']), 'given-red')]);
  ok(J(ke) === J(['given', 'given', 'saved', false, 1]) && J(keRed) === J(['given', 'saved', 'saved', true, 0]), 'an automation key, the same; and given once more after that it is given anew (RED: the second hears «saved», and so does every later one, of a grant that has no row)', { ke, keRed });
  const RES = 'secrets:agent:conv-a/key#secret', approval = leg(async (D) => { const w = world(), door = D.create({ vault, grants: () => w.g }); w.g.set('vault-job', RES, { to: [{ ...conv('conv-a'), jobs: ['jb-0000aaaa'] }] }); w.lands(); return both(w, () => door.dropRow(RES)); });
  const [ap, apRed] = await Promise.all([approval(require(at(JF))), approval(cut(JF, 'gone-here-is-gone-too', ['if (!row) { g?.asItStands?.(VJ.DOOR, id); return { ok: true, jobs }; }', 'if (!row) { return { ok: true, jobs }; }']))]);
  ok(J(ap) === J(['taken', 'taken']) && J(apRed) === J(['taken', 'saved']), 'the approvals of an entry are taken away, twice: both hear that it is not on the disk yet (RED: the second goes on over a row that a restart brings back)', { ap, apRed });
}

console.log('⑧ the page\'s sentences, by the half that stands');
{
  const U = await import('../src/lib/utils.js'), ZH = (await import('../src/lib/i18n-zh.js')).default, JA = (await import('../src/lib/i18n-ja.js')).default, fetch0 = globalThis.fetch, said = async (more) => { globalThis.fetch = async () => ({ json: async () => ({ ok: false, error: 'x', ...more }) }); try { return (await U.fetchJson('/api/x')).error; } finally { globalThis.fetch = fetch0; } };   // (as each answer reaches the page)
  const all = [{ code: 'not_written', grantHalf: 'given' }, { code: 'not_written', grantHalf: 'taken' }, { code: 'not_written', grantHalf: 'both' }, { code: 'entry_not_deleted', grantHalf: 'taken', grantKept: 'entry' }, { code: 'not_written', grantHalf: 'taken', grantKept: 'rule' }, { code: 'not_written', grantHalf: 'taken', grantKept: 'login' }], words = []; for (const a of all) words.push(await said(a)); const other = await said({ code: 'not_found' });
  ok(new Set(words).size === 6 && words.every((s) => s && s !== 'x') && /as it was/.test(words[0]) && words.every((s) => typeof ZH[s] === 'string' && typeof JA[s] === 'string' && ZH[s] !== s && JA[s] !== s) && other === 'x', 'six sentences: nothing changed; in effect and not on the disk yet; one half; an entry, a rule and a web login that is there yet while its users are out. Each is in the three languages, and any other refusal keeps its own words', words);
}
clearInterval(alive); report();
