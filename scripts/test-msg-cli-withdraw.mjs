#!/usr/bin/env node
// test-msg-cli-withdraw.mjs — B-0ec4 unit 2 (主开发 r15152, r15546 (h)): `vibespace-msg withdraw`, AN AGENT TAKES ITS OWN UNREAD MESSAGE BACK, as an
// agent types it and reads it, and the route behind it. Its laws in the engine: test-message-take-back and -parked. A suite of its own, for
// test-msg-cli-groups (the groups' CLI, whose stub and whose routes these are) would have come near ten seconds with it.
//   ① data/bin/vibespace-msg against a STUB server: the request, one line a message with what became of it, every reason of the hub's closed
//      set in words of its own, never certain where the hub is not, the flags it refuses, inside a job refused here; the clause of `read` and
//      the count a send says
//   ② the ROUTE over the REAL groups engine, channel store and delivery ladder: the author is the caller's own conversation, whatever the body
//      says; a job and a pending fork are refused; an empty list is a mistake, never «all»; the same text may go again after it
import { scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker, verdictOf, gateOf } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const CLI = path.join(REPO, 'data/bin/vibespace-msg');
const ROOT = scratchDir('msg-cli-withdraw');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });

console.log('① the verb against a stub server');
const seen = [];
let override = null;   // (method and path) => { status, body } | null
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const u = new URL(req.url, 'http://x'), b = body ? JSON.parse(body) : null;
    seen.push({ method: req.method, path: u.pathname, query: Object.fromEntries(u.searchParams), body: b, auth: req.headers.authorization || null });
    const o = (override && override(req.method + ' ' + u.pathname, b)) || { status: 404, body: { error: 'no stub' } };
    res.writeHead(o.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(o.body));
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${srv.address().port}`;
// ASYNC: the stub lives in THIS process — a spawnSync would block the loop that answers it
const run = (args, env = { VIBESPACE_SESSION_TOKEN: 'vsst_cli' }) => new Promise((resolve) => {
  execFile(process.execPath, [CLI, ...args], { encoding: 'utf-8', env: { PATH: process.env.PATH, VIBESPACE_API: API, ...env }, timeout: 15000 },
    (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: stdout || '', err: stderr || '' }));
});
const last = () => seen[seen.length - 1];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{
  let r;
  {
    const TB = require(path.join(REPO, 'src/channel-groups.js')).TAKE_BACK_NO;
    const at = Date.UTC(2026, 11, 22, 3, 20);
    const answer = (messages, extra = {}) => { override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 200, body: { ok: true, group: { id: 'g-0000ffff', name: 'alpha & beta', pair: true }, messages, ...extra } } : null); };
    answer([{ at: 7, text: 'the old order', of: [{ name: 'beta', state: 'taken-back', at }] }, { at: 8, text: 'the older one', of: [{ name: 'beta', state: 'too-late', why: 'read', at }] }]);
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && last().method === 'POST' && last().path === '/api/agent/msg/withdraw' && gateOf(same(last().body, { to: 'beta' })) && last().auth === 'Bearer vsst_cli', 'withdraw <agent> ⇒ POST /withdraw {to} with the session bearer — no list of messages names none: what nobody has read yet', JSON.stringify(last()));
    ok(gateOf(/"alpha & beta" \(g-0000ffff\): 1 message taken back\n/.test(r.out)) && gateOf(r.out.includes('- [7] the old order — taken back from beta\n')) && gateOf(r.out.includes('- [8] the older one — too late for beta: read already 03:20Z\n')) && verdictOf(/nobody is woken for it; a wake you already paid for stays paid/.test(r.out)), 'one line a message with what became of it, the count at the head, and that nothing is given back', r.out);
    r = await run(['withdraw', 'api', '7', '8']);
    ok(verdictOf(same(last().body, { to: 'api', ids: ['7', '8'] })), 'withdraw <group> <message>… ⇒ {to, ids}: the numbers `read` prints in brackets', JSON.stringify(last().body));
    // every reason of the hub's closed set has its own words (a new one without a row is red by name)
    answer(TB.map((why, i) => ({ at: 100 + i, text: 'reason-' + why + '.', of: [{ name: 'beta', state: 'too-late', why }] })));
    r = await run(['withdraw', 'beta']);
    const said = TB.map((why) => (r.out.split('\n').find((l) => l.includes('reason-' + why + '.')) || '').split(' — ').slice(1).join(' — '));
    ok(r.code === 0 && gateOf(/nothing was taken back\n/.test(r.out)) && gateOf(said.every((w) => w.length > 5)) && new Set(said).size === TB.length && !/stays paid/.test(r.out), `each of the ${TB.length} reasons the hub can give has words of its own; with nothing taken the head says so and no money line follows`, JSON.stringify(said));
    answer([{ at: 7, text: 'kept in memory', of: [{ name: 'beta', state: 'taken-back', at }] }], { notOnDisk: true });
    r = await run(['withdraw', 'beta', '7']);
    ok(r.code === 0 && gateOf(/1 message taken back/.test(r.out)) && gateOf(/not on disk yet: the storage has not written it/.test(r.out)), 'taken back, and the storage has not written it: both are said', r.out);
    const noOlder = !/older of yours/.test(r.out); answer([{ at: 7, text: 'one of many', of: [{ name: 'beta', state: 'taken-back', at }] }], { older: 3 });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && noOlder && gateOf(r.out.includes('  3 older of yours still wait there — run it again for them, or name them by number\n')), 'more waited than one call takes: how many are left is said, with what to do; without them no such line', r.out);
    answer([{ at: 7, text: 'one that stays', of: [{ name: 'beta', state: 'too-late', why: 'on-its-way' }] }], { older: 3 });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && gateOf(r.out.includes('  3 older of yours still wait there — name them by number\n')) && !/run it again/.test(r.out), '…a call that took nothing back would meet the same ones again: it says to name the older ones by number, never to run it again', r.out);
    answer([{ at: null, text: '', unknown: true, ref: '999', of: [] }, { at: 9, text: 'asked for', of: [{ name: 'beta', state: 'asked' }, { name: 'gamma', state: 'taken-back', at, maybe: true }] }]);
    r = await run(['withdraw', 'api', '999', '9']);
    ok(gateOf(r.out.includes('- [999] is none of your messages there')) && gateOf(/asked back from beta's queue, no answer yet — vibespace-msg read g-0000ffff/.test(r.out)) && gateOf(/taken back from gamma \(it had gone out once — it may have read it\)/.test(r.out)) && verdictOf(/1 message taken back \(1 may have been read\) · 1 message asked back/.test(r.out)), 'a number that names no message of the caller, a copy asked back with no answer yet, and one nobody can vouch for: each said', r.out);
    answer([{ at: 7, text: 'asked twice', of: [{ name: 'beta', state: 'too-late', why: 'already', at, maybe: true }, { name: 'gamma', state: 'too-late', why: 'already', at }] }]);
    r = await run(['withdraw', 'api', '7']);
    ok(gateOf(r.out.includes('taken back from beta before 03:20Z (it may have read it) · taken back from gamma before 03:20Z\n')), 'one taken back earlier that nobody could vouch for is not said as certain the second time', r.out);
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'handed', at }] } });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && gateOf(r.out.includes('no message of yours waits in "alpha & beta" (g-0000ffff) that nobody has read yet\n')) && verdictOf(/your newest message there: \[12\] the newest — read by beta 03:20Z/.test(r.out)), 'nothing waiting: said, with what became of the newest one; a pair has no others, so no word of them', r.out);
    answer([], { group: { id: 'g-0000ffff', name: 'the lane', pair: false }, latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null }, { name: 'gamma', state: 'left', at }] } });
    r = await run(['withdraw', 'g-0000ffff']);
    ok(r.code === 0 && gateOf(r.out.includes('no message of yours waits in "the lane" (g-0000ffff) that nobody has read yet — one that some have read is taken back from the others by its number\n')) && gateOf(r.out.includes('the newest — waiting: beta · left: gamma\n')), '…in a group it says how one that some have read is taken back, and a receiver that left is said as left', r.out);
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null, maybe: true }] } }); const mayOne = (await run(['withdraw', 'beta'])).out;
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null, maybe: true }, { name: 'gamma', state: 'handed', at }] } }); const mayTwo = (await run(['withdraw', 'beta'])).out;
    ok(gateOf(mayOne.includes("the newest — waiting for beta's next turn — it may have read it\n")) && gateOf(mayTwo.includes('the newest — waiting: beta (it may have read it) · read: gamma 03:20Z\n')), 'the newest one went out once and nobody confirmed it: it waits, and may have been read — both are said', JSON.stringify([mayOne, mayTwo]));
    const saysOf = async (...of) => { answer([], { latest: { at: 12, text: 'the newest', of } }); return ((await run(['withdraw', 'beta'])).out.split('the newest — ')[1] || '').trim(); }, may = { name: 'beta', maybe: true }, sure = { name: 'beta' };
    const M = await saysOf({ ...may, state: 'muted' }), Mx = await saysOf({ ...sure, state: 'muted' }), E = await saysOf({ ...may, state: 'undeliverable', why: 'gone' }), Ex = await saysOf({ ...sure, state: 'undeliverable', why: 'gone' }), D = await saysOf({ ...may, state: 'undeliverable', why: 'dropped' }), L = await saysOf({ ...may, state: 'undeliverable', why: 'gone' }, { name: 'gamma', state: 'undeliverable', why: 'dropped', maybe: true });
    ok(gateOf(M === 'beta is muted — it may have read it' && E === "beta's conversation is gone — it may have read it" && D === 'the copy for beta was dropped — it may have read it' && L.includes('gamma (it may have read it)') && L.includes('beta (it may have read it)')), 'one that may have been read is never told as not read in the same line: muted since, ended since, dropped since', JSON.stringify([M, E, D, L]));
    ok(gateOf(Mx === 'beta is muted (never reads it)' && Ex === "not delivered — beta's conversation is gone"), 'CONTROL: the same rows without the doubt say it plainly', JSON.stringify([Mx, Ex]));
    override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 404, body: {} } : null);
    r = await run(['withdraw', 'beta']);
    ok(r.code === 1 && gateOf(/older than the verb «vibespace-msg withdraw» — nothing was taken back/.test(r.err)), 'a hub without the route: said by name, exit 1', r.err);
    override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 404, body: { error: 'no agent session "zed" you can message', code: 'unreachable' } } : null);
    r = await run(['withdraw', 'zed']);
    ok(r.code === 1 && gateOf(/refused \[unreachable\]/.test(r.err)) && !/older than/.test(r.err), 'CONTROL: a typed 404 keeps its own words', r.err);
    override = null;
    const nW = seen.length;
    r = await run(['withdraw', 'beta', '--wake']);
    ok(r.code === 2 && seen.length === nW && verdictOf(/--wake/.test(r.err)), 'a flag the verb does not take is refused by name, exit 2, nothing sent', r.err);
    // the text doors leave the words before the flag law reads them: `--text "the old order"` would vanish with its value, and a take-back that names no message is «all of them»
    const doored = []; for (const words of [['--text', 'the old order'], ['--text=the old order'], ['--text-file', '/nowhere'], ['--text']]) { r = await run(['withdraw', 'beta', ...words]); doored.push(`${r.code} ${seen.length - nW} ${/--text/.test(r.err) && /not an option of vibespace-msg withdraw/.test(r.err)}`); }
    ok(verdictOf(doored.every((x) => x === '2 0 true')), 'a text flag is refused by name too, in each of its forms: never dropped, never «take back everything»', JSON.stringify(doored));
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs'), MB = mutantCopies('msg-cli-bin', REPO);
    const oldLaw = MB.write('data/bin/vibespace-msg', editAnchor(fs.readFileSync(CLI, 'utf-8'), 'argv: texts ? argv : process.argv.slice(2),', 'argv,', 'data/bin/vibespace-msg'), 'old-law', { esm: false });
    answer([]); const bare = await new Promise((resolve) => execFile(process.execPath, [oldLaw, 'withdraw', 'beta', '--text', 'the old order'], { encoding: 'utf-8', env: { PATH: process.env.PATH, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_cli' }, timeout: 15000 }, (e, out, err) => resolve({ code: e ? e.code : 0, out, err }))); override = null;
    ok(bare.code === 0 && seen.length === nW + 1 && gateOf(same(last().body, { to: 'beta' })), 'CONTROL: the law asked of the words without their doors lets it through, and the ask names no message: every one of them', JSON.stringify([bare, last().body]));
    for (const c of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 1, label: 'withdraw flag control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
    const nW2 = seen.length;
    r = await run(['withdraw', 'beta'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
    ok(r.code === 1 && seen.length === nW2 && verdictOf(/refused \[job-token\]/.test(r.err)), 'inside a job it is refused here, no request leaves', r.err);
    // the read clause, and the count a send says
    override = (key) => (key === 'GET /api/agent/msg/read' ? { status: 200, body: { ok: true, group: { id: 'g-0000abcd', name: 'api' }, records: [
      { at: 7, from: 'alpha', kind: 'message', text: 'one', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha' }] },
      { at: 8, from: 'alpha', kind: 'message', text: 'two', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha', maybe: true }] },
      { at: 9, from: 'alpha', kind: 'message', text: 'three', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha' }, { member: 'c', name: 'gamma', state: 'handed', at }] },
      { at: 10, from: 'alpha', kind: 'message', text: 'four', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha', maybe: true }, { member: 'c', name: 'gamma', state: 'taken-back', at, by: 'alpha' }] }] } } : null);
    r = await run(['read', 'api']);
    ok(gateOf(r.out.includes('- [7] alpha: one — taken back from beta 03:20Z\n')) && gateOf(r.out.includes('- [8] alpha: two — taken back from beta 03:20Z — it may have read it\n')) && verdictOf(r.out.includes('- [9] alpha: three — read: gamma 03:20Z · taken back from: beta 03:20Z\n')) && verdictOf(r.out.includes('- [10] alpha: four — taken back from: beta 03:20Z (it may have read it), gamma 03:20Z\n')), 'read: a copy taken back is said, in a direct group and among others; one that may have been read says so in both', r.out);
    const sent = (n, more = false) => { override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 200, body: { posted: true, group: { id: 'g-0000ffff', name: 'alpha & beta', pair: true }, pairCreated: false, woke: [], refused: [], nextTurn: ['beta'], chars: 2, ...(n == null ? {} : { yourUnread: n, ...(more ? { yourUnreadMore: true } : {}) }) } } : null); };
    sent(3); r = await run(['send', 'beta', 'hi']);
    ok(verdictOf(/3 of your messages wait there unread — no longer meant\? vibespace-msg withdraw g-0000ffff asks for them back and says what became of each/.test(r.out)), 'send: the count of the sender\'s own unread messages, with the verb, and no promise', r.out);
    const exact = r.out; sent(100, true); r = await run(['send', 'beta', 'hi']);
    ok(gateOf(r.out.includes('  at least 100 of your messages wait there unread — ')) && !/at least/.test(exact), 'a count whose look was full is said as «at least»; one that saw them all is not', r.out);
    sent(1); const one = await run(['send', 'beta', 'hi']); sent(null); const none = await run(['send', 'beta', 'hi']);
    ok(!/wait there unread/.test(one.out) && !/wait there unread/.test(none.out) && gateOf(/posted to/.test(one.out)), 'CONTROL: one message, or no count at all, says nothing', one.out);
    override = null;
  }

  r = await run(['help-me']);
  { const one = /naming no message takes back what nobody has read yet/i, flat = (s) => s.replace(/\s+/g, ' '); ok(gateOf(one.test(flat(r.out))) && gateOf(one.test(flat(fs.readFileSync(path.join(REPO, 'docs/agent/msg-manual.md'), 'utf-8')))) && ['docs/kb-features.md', 'docs/kb-api.md', 'docs/kb-file-structure.md'].every((f) => gateOf(one.test(flat(fs.readFileSync(path.join(REPO, f), 'utf-8'))))), 'the help, the manual and the kb say in one sentence which messages an ask that names none takes back'); }
}
srv.close();

console.log('② the route over the REAL engine + store + ladder');
{
  const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
  const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
  const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  {
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
    const MW = mutantCopies('msg-cli-withdraw', REPO);
    let legNo = 0;
    async function withdrawLeg(ARmod, name, GEmod = GE, hang = false) {
      const [P, T] = ['dddddddd-4444-4000-8000-0000000003', 'eeeeeeee-5555-4000-8000-0000000003'].map((x) => x + String(legNo).padStart(2, '0')); legNo++;   // each leg its own two: the routes' floor map outlives a leg, and one leg's words are no repeat of another's
      const dir = path.join(ROOT, name); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      const st = createChannelStore({ dir: path.join(dir, 'channels') });
      const ros = [{ cid: P, name: 'pilot', groups: ['tg1'], reachability: null }, { cid: T, name: 'target', groups: ['tg1'], reachability: null }];
      const ss = new Map([
        ['w-P', { claudeSessionId: P, name: 'pilot', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P' }],
        ['w-F', { claudeSessionId: P, name: 'pilot (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true }],
        ['w-T', { claudeSessionId: T, name: 'target', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_T' }],
      ]);
      const posted = [], asked = [];
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer) => { posted.push(peer.name); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: (req) => { asked.push(req.cid); return { ok: true, identity: { key: 'slot-1' } }; }, noteSpend: () => {}, releaseSpend: () => {} });
      let tt = Date.UTC(2026, 11, 22, 3, 0, 0);
      const ge = GEmod.create({ store: st, deliver: dl, broadcast: () => {}, now: () => (tt += 1000), roster: () => ros, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } }); let cur = ge;
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x) => 'claude:' + x.claudeSessionId, serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => ({ ready: true, jobByToken: (tok) => (tok === 'jbt_P' ? { id: 'j', owner: { conversation: { id: P } } } : null), jobs: new Map() }), deliver: dl, getGroups: () => cur });
      const c = (p, token, body, query = {}) => new Promise((resolve) => { let status = 200; rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } }); });
      const W = 'POST /api/agent/msg/withdraw', S = 'POST /api/agent/msg/send';
      const states = (x) => (x.body.messages || []).map((m) => `${m.text}:${m.unknown ? 'unknown' : m.of.map((d) => d.name + '=' + d.state + (d.why ? '/' + d.why : '')).join(',')}`).join(' | ');
      const o = {};
      o.never = await c(W, 'vsst_P', { to: 'target' });
      const s1 = await c(S, 'vsst_P', { to: 'target', text: 'do the first thing' });
      const s2 = await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' });
      const s3 = await c(S, 'vsst_T', { to: 'pilot', text: 'a word of the target' });
      o.counts = [s1, s2, s3].map((x) => x.body.yourUnread || 0).join(',');
      const gid = s1.body.group.id;
      o.job = await c(W, 'jbt_P', { to: 'target' }); o.fork = await c(W, 'vsst_F', { to: 'target' }); o.empty = await c(W, 'vsst_P', { to: 'target', ids: [] }); o.noTo = await c(W, 'vsst_P', {});
      o.asOther = await c(W, 'vsst_T', { to: gid, by: P, from: P });   // the target names the pilot in the body: only the target's own message goes
      o.asOtherSaid = states(o.asOther);
      const read = async (tok, limit) => (await c('GET /api/agent/msg/read', tok, {}, { group: gid, ...(limit ? { limit } : {}) })).body.records;
      const first = (await read('vsst_P')).find((r) => r.text === 'do the first thing');
      const word = (await read('vsst_T', 1)).find((r) => r.text === 'a word of the target');   // its own newest line alone: a page that showed it the pilot's messages would be their reading
      o.others = states(await c(W, 'vsst_P', { to: gid, ids: [word ? word.at : 0] }));   // the target's message, named by the pilot
      o.byNumber = states(await c(W, 'vsst_P', { to: 'target', ids: [String(first.at)] }));
      o.again = (await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' })).status;   // still waiting there: not resent
      o.rest = states(await c(W, 'vsst_P', { to: 'target' }));
      const seenByT = (await read('vsst_T')).filter((r) => r.kind === 'message' && r.from === 'pilot');
      o.record = seenByT.length === 2 && seenByT.every((r) => /^\[taken back by pilot at .*, before you read it\]$/.test(r.text)) && JSON.stringify(seenByT).indexOf('thing') < 0;
      const seenByP = (await read('vsst_P')).find((r) => r.at === first.at);
      o.own = seenByP.text === 'do the first thing' && seenByP.delivery[0].state === 'taken-back' && seenByP.delivery[0].by === 'pilot';
      o.resend = (await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' })).status;
      // one nobody can vouch for (the index holds `maybe`, as the engine writes it for a copy that had gone out once): said so by the read and by a second ask
      await st.groups.update((gr) => { for (const t of Object.values(gr.groups[gid].takenBack)) if (t.of[T]) t.of[T].maybe = true; });
      const rowU = (await read('vsst_P')).find((r) => r.at === first.at).delivery[0], askU = (await c(W, 'vsst_P', { to: 'target', ids: [String(first.at)] })).body.messages[0].of[0];
      o.unsure = `${rowU.state} ${rowU.maybe === true} · ${askU.why} ${askU.maybe === true}`;
      // the floor stands for one message, asked as it is now: words the belt changed on their way in; a copy that came back after the answer; another message of the same words that still waits
      const say = (text, tok = 'vsst_P') => c(S, tok, { to: 'target', text, masked: true }), at = async (text) => (await read('vsst_P')).filter((r) => r.kind === 'message' && r.from === 'pilot' && r.text.includes(text)).map((r) => String(r.at));
      const KEYED = 'rotate ' + ['gh', 'p_' + 'a1B2'.repeat(9)].join('') + ' and ' + ['xo', 'xb-1234567890-' + 'abcdefghij'.repeat(2)].join('') + ' now';
      const k1 = await say(KEYED), kept = (await ge.readPage({ by: P, group: gid })).records.pop().text; await c(W, 'vsst_P', { to: 'target' });
      o.belted = `${k1.status} ${kept !== KEYED} ${(await say(KEYED)).status}`;
      const f1 = await say('do the fourth thing'), r4 = (await at('do the fourth thing')).pop(), id4 = (await ge.readPage({ by: P, group: gid })).records.find((r) => String(r.at) === r4).vendorId; o.stands = (await say('do the fourth thing')).status;
      await st.groups.update((gr) => { const g = gr.groups[gid]; g.takenBack = { ...g.takenBack, [id4]: { by: P, of: { [T]: { at: Number(r4) + 1 } } } }; });   // the queue's own answer, after the ask was answered «asked»
      o.later = `${f1.status} ${(await say('do the fourth thing')).status}`;
      const m1 = (await at('do the fourth thing')).pop(); await say('something else'); const again = (await say('do the fourth thing')).status; await c(W, 'vsst_P', { to: 'target', ids: [m1] });
      o.twice = `${again} ${(await say('do the fourth thing')).status}`;   // the older of two is gone; the newer waits
      const ofJob = await say('a word of the job', 'jbt_P'), ofSelf = await say('a word of its own'); o.jobTold = `${ofJob.status} ${ofJob.body.yourUnread === undefined} ${Number(ofSelf.body.yourUnread) >= 2}`;
      if (hang) {   // the log that the count is read from hangs: «posted» is answered without it. The bound is read off the timer the route sets beside the ask (in the same step), and met by hand
        // Each wait ends by what it waits for, the count's ask or the answer, 30 s at most: how many turns the loop takes meanwhile says nothing of the
        // disk the send writes to (a count of 20,000 of them ran out on a busy machine before the count was asked)
        let release = null, bound = null, sayAsked = null; const order = [], timer = globalThis.setTimeout, countAsked = new Promise((r) => { sayAsked = r; });
        const oneOf = (...events) => { let t = null; return Promise.race([...events, new Promise((r) => { t = timer(r, 30e3); })]).finally(() => clearTimeout(t)); };
        cur = { ...ge, ownUnread: () => { globalThis.setTimeout = (fn, ms, ...with_) => { bound = { ms, meet: () => fn(...with_) }; globalThis.setTimeout = timer; return null; }; queueMicrotask(() => { globalThis.setTimeout = timer; }); return new Promise((r) => { release = r; sayAsked(); }); } };
        const p = say('a word while the log hangs').then((x) => order.push(`${x.status} ${x.body.yourUnread || 'no count'}`));
        await oneOf(countAsked, p); if (!release) throw new Error('NOT FORMED: the count was not asked, ' + (order.length ? 'and the message answered: ' + order[0] : 'nor the message answered, in 30 s'));
        for (let i = 0; i < 50 && !order.length; i++) await new Promise((r) => setImmediate(r));   // (nothing is awaited here: an answer that waits for no count would come now, before the bound)
        order.push(bound ? `the bound of ${bound.ms} ms` : 'no bound'); if (bound) { bound.meet(); await oneOf(p); }
        order.push('the log answers'); release({ n: 5, more: false }); await oneOf(p); cur = ge; o.hung = order.join(' · ');
      }
      const look = async (more) => { cur = { ...ge, ownUnread: async () => ({ n: 3, more }) }; const x = (await say(`a word more, ${more}`)).body; cur = ge; return `${x.yourUnread}${x.yourUnreadMore === undefined ? '' : `/${x.yourUnreadMore}`}`; }; o.more = `${await look(true)} ${await look(false)}`;   // a look that was full says so on its way out
      o.quiet = posted.length === 0 && asked.length === 0;
      const broke = []; for (const e of [Object.assign(new Error('EIO: /the/data/groups.json'), { code: 'E-LOG' }), new TypeError('of /the/data'), null]) { cur = { ...ge, takeBack: async () => { throw e; } }; const x = await c(W, 'vsst_P', { to: 'target' }); broke.push(`${x.status} ${x.body.error}`); } cur = ge; o.broke = broke.join(' · ');
      try { dl.flush(); } catch {}
      st.close();
      return o;
    }
    const w = await withdrawLeg(AR, 'withdraw');
    ok(w.never.status === 200 && w.never.body.group === null && w.never.body.messages.length === 0, 'withdraw where nothing was ever sent: a plain empty answer, no group made', JSON.stringify(w.never.body));
    ok(w.counts === '0,2,0', 'the send answer names the count from the second waiting message on, and never the other side\'s', w.counts);
    ok(w.job.status === 403 && w.job.body.code === 'job-token' && w.fork.status === 409 && w.fork.body.code === 'bad-member', 'a job token and a pending fork are refused by name', JSON.stringify([w.job.body, w.fork.body]));
    ok(w.empty.status === 400 && w.empty.body.code === 'bad-request' && w.noTo.status === 400, 'an empty list of messages is refused, never read as «all of them»', JSON.stringify([w.empty.body, w.noTo.body]));
    ok(w.asOtherSaid === 'a word of the target:pilot=taken-back', 'the author is the caller\'s own conversation: a sender named in the body changes nothing', w.asOtherSaid);
    ok(w.others === ':unknown', 'a message of somebody else, named by its number, is no message of the caller', w.others);
    ok(w.byNumber === 'do the first thing:target=taken-back' && w.rest === 'do the second thing:target=taken-back', 'by its number one goes and the other stays; unnamed, the rest goes', JSON.stringify([w.byNumber, w.rest]));
    ok(w.record && w.own, 'the receiver\'s read keeps both rows as taken back, without a word of them; the sender still reads them, with the state', JSON.stringify([w.record, w.own]));
    ok(w.again === 429 && w.resend === 200, 'the same text is not resent while it waits there, and goes again at once after it was taken back', JSON.stringify([w.again, w.resend]));
    ok(w.unsure === 'taken-back true · already true', 'a copy that may have been read is told so by the read\'s row and by a second take-back: an uncertain case never reads as certain', w.unsure);
    ok(w.quiet, 'nobody was woken and nothing was asked of the spend guard in the whole scene');
    const src = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    const cBody = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'c.ge.takeBack({ by: c.cid, to,', 'c.ge.takeBack({ by: req.body.by || c.cid, to,', 'src/agent-routes.js'), 'by-from-body'), 'withdraw-ctl-by');
    ok(/do the (first|second) thing:target=taken-back/.test(cBody.asOtherSaid), 'CONTROL: a route that reads the author from the body lets the target take the pilot\'s messages back', cBody.asOtherSaid);
    const cAlways = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(editAnchor(src, 'if (own && own.n >= 2) r = {', 'if (own) r = {', 'src/agent-routes.js'), ', ...(r.yourUnreadMore ? { yourUnreadMore: true } : {})', '', 'src/agent-routes.js'), 'count-always'), 'withdraw-ctl-count');
    ok(cAlways.counts === '1,2,1', 'CONTROL: a route that always says the count says it at one', cAlways.counts);
    ok(w.more === '3/true 3' && cAlways.more === '3 3', 'a look that was full reaches the sender beside the count, and only then — CONTROL (left out of the answer): «3» said of three or more', JSON.stringify([w.more, cAlways.more]));
    ok(w.belted === '200 true 200' && w.stands === 429 && w.later === '200 200', 'a text the belt changed on its way in, and a copy its queue gave back after the answer: the same text goes again; one that stands is not repeated', JSON.stringify([w.belted, w.stands, w.later]));
    ok(w.twice === '200 429', 'the older of two messages of the same words taken back: the newer still waits, and a third is not sent', w.twice);
    ok(w.jobTold === '200 true true', 'a job that sends is not told of the verb it may not run; its conversation is', w.jobTold);
    const cFloor = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, ' && !takenBackSince(ge, rate)) return', ') return', 'src/agent-routes.js'), 'floor-kept'), 'withdraw-ctl-floor');
    ok(cFloor.resend === 429 && cFloor.belted === '200 true 429' && cFloor.later === '200 429', 'CONTROL: with the identical-text floor kept, the text taken back cannot be sent again', JSON.stringify([cFloor.resend, cFloor.belted, cFloor.later]));
    const cAny = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'ge.takenBackWhole(rate.gid, rate.rec) === true; }', 'Object.keys(ge.get(rate.gid).takenBack || {}).length > 0; }', 'src/agent-routes.js'), 'floor-any'), 'withdraw-ctl-any');
    ok(cAny.twice === '200 200', 'CONTROL: a floor that any take-back lifts sends the words a third time while the second still waits', cAny.twice);
    const cJob = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, "const own = !who.job && typeof ge.ownUnread === 'function'", "const own = typeof ge.ownUnread === 'function'", 'src/agent-routes.js'), 'job-told'), 'withdraw-ctl-job');
    ok(cJob.jobTold === '200 false true', 'CONTROL: a route that does not ask who sends tells a job to run a verb it is refused', cJob.jobTold);
    const hung = await withdrawLeg(AR, 'withdraw-hung', GE, true), cHung = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'await within(ge.ownUnread(r.group.id, myCid), OWN_UNREAD_WAIT_MS, null)', 'await ge.ownUnread(r.group.id, myCid)', 'src/agent-routes.js'), 'waits-for-the-count'), 'withdraw-ctl-hung', GE, true);
    ok(hung.hung === 'the bound of 1000 ms · 200 no count · the log answers' && cHung.hung === 'no bound · the log answers · 200 5', 'a message that was posted is answered at the bound, one second, though the count beside it never comes — CONTROL (the count waited for): the sender hears nothing until the log answers, and would send it again', JSON.stringify([hung.hung, cHung.hung]));
    ok(w.broke === "500 the take-back failed (E-LOG) · 500 the take-back failed (TypeError) · 500 the take-back failed (an error)", 'an engine that fails: the agent hears the error\'s code, else its name, never its message', w.broke);
    const FORK = "  const own = ownConversationIdOf(s);\n  return { job: null, cid: own.cid, cidWhy: own.why, s, id, myGroups: _myGroupIds(s, id), speaksIn: speaksInFor(tasks, own.cid) };";
    const cFence = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(editAnchor(editAnchor(src, "  if (c.job) return res.status(403).json({ error: JOB_NO_WITHDRAW, code: 'job-token' });\n", '', 'src/agent-routes.js'), FORK, "  return { job: null, cid: s.claudeSessionId || s.backendSessionId || null, s, id, myGroups: _myGroupIds(s, id) };", 'src/agent-routes.js'), "the take-back failed (${(err && (err.code || err.name)) || 'an error'})", 'the take-back failed (${err && err.message})', 'src/agent-routes.js'), 'no-fence'), 'withdraw-ctl-fence');
    ok(cFence.job.status === 200 && /do the (first|second) thing/.test(JSON.stringify(cFence.job.body)) && cFence.fork.status === 200 && /\/the\/data/.test(cFence.broke), 'CONTROLS (the job not asked; a fork\'s borrowed id taken; the error by its message): a job takes back what its conversation wrote, a fork passes for its parent, a path stands in the answer', JSON.stringify([cFence.job.status, cFence.fork.status, cFence.broke]));
    const cEmpty = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'ids.length > 0 && ids.length <= 200 &&', 'ids.length <= 200 &&', 'src/agent-routes.js'), 'empty-list'), 'withdraw-ctl-empty');
    ok(cEmpty.empty.status === 200, 'CONTROL: without the length check an empty list is taken as an ask', JSON.stringify(cEmpty.empty.body));
    const cSure = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, "...(d.by ? { by: msgName(d.by) } : {}), ...(d.maybe ? { maybe: true } : {}) })));", "...(d.by ? { by: msgName(d.by) } : {}) })));", 'src/agent-routes.js'), 'maybe-dropped'), 'withdraw-ctl-maybe');
    ok(cSure.unsure === 'taken-back false · already true', 'CONTROL: a read row without the mark reads as certain', cSure.unsure);
    const cSecond = await withdrawLeg(AR, 'withdraw-ctl-second', MW.load('src/server/groups-engine.js', editAnchor(fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf-8'), "...(Number.isFinite(v.at) ? { at: v.at } : {}), ...(v.maybe ? { maybe: true } : {}) }); continue; }", "...(Number.isFinite(v.at) ? { at: v.at } : {}) }); continue; }", 'src/server/groups-engine.js'), 'second-ask-certain'));
    ok(cSecond.unsure === 'taken-back true · already false', 'CONTROL: an engine that drops the mark of an earlier take-back says the second time that it is certain', cSecond.unsure);
    for (const c of copiesCensus(MW.files, MW.dir, REPO, { minCopies: 8, label: 'withdraw controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }
}

report();
