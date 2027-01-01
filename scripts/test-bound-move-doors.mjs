#!/usr/bin/env node
// test-bound-move-doors.mjs — A CONVERSATION ITS POOL MOVED AT A LIMIT GOES ON BY ITSELF (Antigravity; the owner's word of 2026-12-22,
// 主开发 r15151 / r15169 / r15180, lane bl-scratch): EVERY DOOR IT COMES BACK BY. It starts a BILLED turn nobody typed, so every leg asks two things:
// was exactly one continue sent, and where none was sent, was the move's own line said («nothing was sent»).
// THE RIG is scripts/lib/bound-move-world.mjs, all in this process, nothing spawned. The engine and the core are the other half of these legs, numbered with
// them: scripts/test-bound-move-goes-on.mjs (①–⑤ ⑨ ⑩ ⑫–⑭).
//   ⑥ no page open: the hub starts it by its own road (src/server/inbox-reopen.js → the real create), on the account it landed on
//   ⑦ a page's restart: the key goes from the move's message to the create (the real page door, the real create)
//   ⑧ the card's Allow once through the real route
//   ⑪ the card in the chat says VibeSpace sent it, live and rebuilt
//   ⑮ THE PRESS IN FOR YOU through the page's real model: a page that has the conversation starts it, for any other the hub does; the switch for all
// Run: node scripts/test-bound-move-doors.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { loadLifecycle } from './layout-dup-world.mjs';
import { REPO, J, say, cry, legTimes, read, need, AGY, ENG_REL, CWD, registry, creator, wsDoor, pageIn, until, LINE, CID, nth, world, moved, HELD } from './lib/bound-move-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { ok, report } = checker({ log: say, err: cry });
const WAKE = need('src/server/delivery-wake.js');
const M = mutantCopies('move-doors', REPO);
const SP = need('src/sent-provenance.js'), IR_REL = 'src/server/inbox-reopen.js', PURE_IR = 'src/inbox-reopen.js', MM_REL = 'src/acp-message-manager.js', IR = need(IR_REL);
const engText = read(ENG_REL);
const engBy = (from, to, tag) => M.load(ENG_REL, anchored(engText, from, to, tag), tag);

/** THE HUB's OWN ROAD over one world: its real reopen (src/server/inbox-reopen.js → the real create). `road` = what a leg changes in it (null: it has none) */
function hubRoad(w, c, { irs = IR, road = {} } = {}) {
  const journal = console.log, H = creator(w.sessions, undefined, { accounts: w.am }), o = { asks: [], ended: [], runs: [], res: [], s: null };
  const R = irs.create({ activeSessions: w.sessions, discover: async () => ({ cwd: CWD, name: 'listed name' }), readUserState: () => ({ sessionConfigs: { ['antigravity:' + c.cid]: { autoResume: true } } }), defaultsFor: () => ({ permission: 'bypassPermissions', effort: 'max' }), keptOf: async () => null, log() { },
    getOpenConversation: () => async (spec, by, x) => { await H.handle(x.ws, spec, x.attachedSessions); } });
  const more = (typeof road === 'function' ? road(w, c, o) : road) || {}, start = more.reopen || ((item, x) => R.reopen(item, x));
  w.road = road === null ? null : { end: async (t) => { o.ended.push(t && t.sessionId); return { ok: true }; }, personEnded: async (s, id, at) => w.ends.find((e) => e.at >= at) || null, line: { submit: ({ payload }) => { o.runs.push(payload.run()); return { ok: true }; } }, ...more, reopen: (item, x) => { o.asks.push({ item, o: x }); return start(item, x); } };
  /** its starts are over, and the run it made names its conversation */
  o.landed = async () => {
    o.res = await Promise.all(o.runs); console.log = journal;
    const s = o.s = [...w.sessions.values()].find((x) => x !== c.s && x.backendSessionId === c.cid) || [...w.sessions.values()][0] || null;
    if (s) await named(w, s, c.cid);
    return o;
  };
  return o;
}
/** a run the real create made names its conversation (the consumer's word), and what the move owes it is settled */
async function named(w, s, cid) {
  Object.assign(s, { backendSessionId: cid, _historyLoaded: true });
  s._normalizer = { injectPeerCard: (x) => { w.said.push({ id: s._webuiId, text: x.text }); return true; } };
  w.eng.feedOwedLine(s); await w.answered();
}

say('— ⑥ NO PAGE OPEN: THE HUB STARTS IT');
{
  const byHub = async ({ irs, road, on = true, first = {}, ...opts } = {}) => {
    const w = world(opts), c = w.conv({ page: false, on, ...first }), o = hubRoad(w, c, { irs, road });
    const d = w.walled(c); if (d && d.done) await d.done;
    const { s } = await o.landed();
    return { w, c, ...o, s, account: s && s._accountId === w.LAND ? 'Home' : s && s._accountId === w.LEFT ? 'Work' : s ? s._accountId : null };
  };
  const seen = (o) => ({ asks: o.asks.length, res: o.res, account: o.account, sent: o.w.sent.length, said: o.w.said.length, ended: o.ended, journal: o.w.journal.slice(-5) });
  const g = await byHub();
  ok(g.asks.length === 1 && g.asks[0].o.accountId === g.w.LAND && !!g.asks[0].item.goOn && g.account === 'Home', 'the hub\'s own reopen starts it, once, on the account it landed on, with the key', seen(g));
  ok(g.w.sent.length === 1 && g.w.said.length === 0 && J(g.w.charged) === J(['pool-restart on Home', 'auto-resume on Home']), '…and it goes on: one continue, counted once', seen(g));
  const off = await byHub({ on: null });
  ok(off.asks.length === 0 && off.s === null && off.w.sent.length === 0, 'its switch is off: the hub starts nothing (it waits for its Resume press, as before)', seen(off));
  const pure = M.write(PURE_IR, anchored(read(PURE_IR), "(pool && it.own === true) || goOn || it.accountJudged === true ? ['account'] : []", "(pool && it.own === true) || it.accountJudged === true ? ['account'] : []", 'the account is not stated'), 'reopen-unstated');
  HELD.asked = false;   // (where the accounts' folders are asked, the create itself finds the conversation on the other one and refuses by name; this is the line of the reopen alone)
  const r = await byHub({ irs: M.load(IR_REL, anchored(read(IR_REL), "require('../inbox-reopen.js')", `require(${J(pure)})`, 'the server half over it'), 'reopen-unstated-hub') }); HELD.asked = true;
  ok(r.account === 'Work' && r.w.sent.length === 0, 'RED, a reopen that does not state the account: it comes back on the one it left, and nothing is sent', seen(r));

  // WHAT KEEPS THE HUB FROM STARTING IT: nothing is sent, what the move owed is forgotten, and whoever opens it next is told «nothing was sent»
  const PERSON = { by: { kind: 'human' } }, ENDED = { personEnded: async () => PERSON }, LATE = { personEnded: async (s, id, at, x) => (x && x.keep === false ? PERSON : null), reopen: async () => ({ ok: true, sessionId: 'sg-late' }) };
  const AGAIN = (w, c, o) => ({ line: { submit: ({ payload }) => { w.conv({ cid: c.cid, account: w.LAND }); o.runs.push(payload.run()); return { ok: true }; } } });
  // …and by what it is called now (row B-f271): a person may have resumed it meanwhile, and it goes on under another id. The road asks the wake's own question (src/server/delivery-wake.js wentOnOver); `says` = what the list of those changes answers at the nth ask
  const NEW = CID(), CALLED = (says) => () => { let n = 0; return { wentOn: WAKE.wentOnOver({ namesNow: (l) => says(l, ++n) }, () => { }) }; }, ITSELF = (l) => l.map((q) => ({ id: q.id, at: q.at })), OTHER = (l) => l.map((q) => ({ id: NEW, at: q.at + 1 }));
  const GONE_ON = CALLED(OTHER), UNREAD = CALLED(() => null), MAYBE = CALLED((l) => l.map((q) => ({ id: q.id, at: q.at, maybe: [q.id, NEW] }))), GOES_LATE = CALLED((l, n) => (n > 1 ? OTHER : ITSELF)(l));
  const NOT = [['the hub has no road to start it by', { road: null }, 'no-road', 0], ['it runs on another machine', { first: { host: 'h-1' } }, 'remote', 0], ['a person ended it meanwhile', { road: ENDED }, 'a person ended it', 0], ['it runs again already', { road: AGAIN }, 'it runs again already', 0],
    ['the start is refused', { road: { reopen: async () => ({ ok: false, code: 'not-here' }) } }, 'not-here', 1], ['the start throws', { road: { reopen: async () => { throw new Error('no such folder'); } } }, 'no such folder', 1],
    ['the line of starts refuses it', { road: { line: { submit: () => ({ ok: false, code: 'line-full' }) } } }, 'line-full', 0], ['another start of it is in that line', { road: { line: { submit: () => ({ ok: true, joined: true }) } } }, 'another resume of it is in line', 0],
    ['a person ended it while it was being started', { road: LATE }, 'a person ended it while it was being started', 1],
    ['it goes on under another id', { road: GONE_ON }, 'it goes on under another id', 0], ['it gets another id between its turn and the create', { road: GOES_LATE }, 'it goes on under another id', 1],
    ['what it is called now cannot be asked just then', { road: UNREAD }, 'names_unread', 0], ['the list does not show what it is called now', { road: MAYBE }, 'id_not_shown', 0], ['the hub has not finished its start, so nobody can be asked', { road: { wentOn: (...a) => need('src/server/conversation-ops.js').callOp('no such question yet', ...a) } }, 'not_ready', 0]];
  const TOLD = NOT.filter((x) => ['not-here', 'no such folder', 'names_unread', 'id_not_shown', 'not_ready'].includes(x[2])).map((x) => x[1]);
  for (const [name, o, why, asks] of NOT) {
    const x = await byHub(o);
    if (!x.s) { const p = x.w.conv({ cid: x.c.cid, account: x.w.LAND, _goOnKey: 'a key of no move' }); x.w.eng.feedOwedLine(p.s); await x.w.answered(); }
    ok(x.w.why(why) && x.asks.length === asks && x.w.sent.length === 0 && x.w.said.length === 1 && x.w.said[0].text === LINE && !x.w.why('another start of it came first') && J(x.w.charged) === J(['pool-restart on Home']) && J(x.ended) === J(o.road === LATE ? ['sg-late'] : []),
      `${name}: nothing sent, nothing owed any more, the next start says the line (${why})`, seen(x));
    // a start that was in line, so the page had said «Moved to Home.», and then failed: the person is told. Where a person ended it, or it runs already, there is nothing to tell
    const tells = TOLD.includes(o);
    ok(tells ? x.w.notices.length === 1 && /could not be restarted on Home\. It was not resumed by itself/.test(x.w.notices[0]) : x.w.notices.length === 0, `…${tells ? 'and a notice says so' : 'and no notice'}`, x.w.notices);
  }
  const quiet = await byHub({ ...TOLD[0], eng: engBy("    if (!res || res.ok === false) return lost(", "    if (!res || res.ok === false) return drop(", 'start-lost-unsaid') });   // stale-pins: kept — the red copy's own text
  ok(quiet.w.why('not-here') && quiet.w.notices.length === 0, 'RED, a hub road that leaves it to the journal: the start failed and nobody is told', { notices: quiet.w.notices });
  const asksOf = async (road, from, tag) => { const x = await byHub({ road, eng: engBy(from, '', tag) }); return x.asks.length; };
  ok(await asksOf(ENDED, "    if (await personEnd()) return drop('a person ended it');\n", 'end-unseen') === 1, 'RED, a hub road that does not ask: a conversation its person ended is started again');
  ok(await asksOf(AGAIN, "    for (const [id, x] of activeSessions) if (x && id !== sid && (x.backend || 'claude') === backend && x.backendSessionId === conv) return drop('it runs again already');\n", 'run-unseen') === 1, 'RED, a hub road that does not look: a second run of a conversation that runs');
  ok(await asksOf(GONE_ON, "    { const no = named(); if (no) return renamed(no); }\n", 'name-unasked') === 1, 'RED, a hub road that does not ask what it is called now: the earlier id is on its way to a start');
  const beside = await byHub({ road: GOES_LATE, eng: engBy(", accountId: String(to), still: named });", ", accountId: String(to) });", 'no-last-word') });
  ok(beside.account === 'Home' && beside.asks.length === 1 && beside.w.sent.length === 1, 'RED, a hub road that asks at its turn alone: the earlier id is started, and goes on, beside the one that carries the conversation', seen(beside));
  // …and the one that carries it on is seen where it runs, also where the list has not heard of it: it says itself whom it was copied from
  const RUNS = (at) => (w, c, o) => ({ wentOn: WAKE.wentOnOver({ namesNow: ITSELF, goesOnHere: WAKE.goesOnHereOver({ activeSessions: w.sessions }) }, () => { }), line: { submit: ({ payload }) => { w.conv({ cid: NEW, account: w.LAND, _goOnKey: 'a key of no move', copiedFrom: [c.cid], createdAt: at() }); o.runs.push(payload.run()); return { ok: true }; } } });
  const here = await byHub({ road: RUNS(() => Date.now()) }), older = await byHub({ road: RUNS(() => 5) });
  ok(here.w.why('it goes on under another id') && here.asks.length === 0 && here.w.notices.length === 0 && older.asks.length === 1, 'a session that carries it on under another id runs here: the hub starts nothing; one that was opened before it ended does not carry it on', { here: here.w.journal.slice(-3), older: older.asks.length });
  ok(read('server.js').includes("wentOn: (conv, key, facts) => require('./src/server/conversation-ops.js').callOp('endedGoesOn', conv, key, facts) }") && read('src/server/mounts-plugins-wiring.js').includes("const endedGoesOn = require('./delivery-wake.js').wentOnOver(deliveryWakeSeams, (m) => console.log(m));\nrequire('./conversation-ops.js').provide({ endedGoesOn, runsAway: deliveryWakeSeams.runsAway, askAway: deliveryWakeSeams.askAway });"), 'the hub\'s road asks by the very seams the wakes ask by');
  const blind = await byHub({ road: LATE, eng: engBy('const late = res.sessionId && !res.already ? await personEnd({ keep: false }) : null;', 'const late = null;', 'late-end-unseen') });
  ok(blind.ended.length === 0, 'RED, a hub road that does not ask again after the start: the run a person had ended stays up', seen(blind));
}

const LIFE = read('src/lib/session-lifecycle.js'), PARTS = { real: ['../resume-continuity.js', './stopped-why.js'] }, install = await loadLifecycle(LIFE, PARTS);
const rowOf = (c, over = {}) => ({ status: 'live', webuiId: c.id, sessionId: c.cid, backendSessionId: c.cid, backend: 'antigravity', cwd: CWD, name: c.s.name, webuiMode: 'chat', ...over });
say('— ⑦ A PAGE\'S RESTART HANDS THE KEY BACK');
{
  const byPage = async ({ msgOf = (m) => m, row = {}, inst = install } = {}) => {
    const g = await moved({ restart: false }), w = g.w, journal = console.log, H = creator(w.sessions, undefined, { accounts: w.am });
    const P = pageIn(inst, wsDoor(w.sessions), [rowOf(g.c, typeof row === 'function' ? row(w) : row)], { cfg: { autoResume: true } });
    const took = P.app._poolBoundRestart(msgOf(g.msg));
    if (took) await until(() => P.creates.length > 0);
    const frame = P.creates[0] || null, made = frame ? await H.create(frame) : null;
    console.log = journal;
    return { ...g, took, frame, made };
  };
  const g = await byPage();
  const f = g.frame || {}, s = (g.made && g.made.session) || {};
  ok(!!g.key && !!f.restartOf && f.restartOf.goOn === g.key && f.accountId === g.w.LAND, 'the page\'s create carries the key and names the account', { restartOf: f.restartOf, errs: g.made && g.made.errs });
  ok(s._goOnKey === g.key && s._accountId === g.w.LAND && s._autoResume === true, 'the run it makes holds the key, on that account, with its switch as it was', { key: s._goOnKey, on: s._accountId === g.w.LAND, sw: s._autoResume, errs: g.made && g.made.errs });
  const q = await byPage({ msgOf: (m) => ({ ...m, goesOn: undefined }) });
  ok(!!q.frame && !!q.frame.restartOf && !('goOn' in q.frame.restartOf) && !!q.made && !!q.made.session && q.made.session._goOnKey === null, 'a move that owes nothing: no key in the frame, none on the run', { restartOf: q.frame && q.frame.restartOf, errs: q.made && q.made.errs });
  // a page with no window of it, its list read after the move ended the run: only the STOPPED row is left, and it names no run
  const STOPPED = { status: 'stopped', webuiId: null }, n = await byPage({ row: STOPPED });
  ok(n.took === true && !!n.frame && n.frame.resumeId === n.c.cid && n.frame.accountId === n.w.LAND && !!n.frame.restartOf && n.frame.restartOf.goOn === n.key && !!n.made && !!n.made.session && n.made.session._goOnKey === n.key, 'only its stopped row is on the page: found by the conversation, started with the key', { took: n.took, restartOf: n.frame && n.frame.restartOf, errs: n.made && n.made.errs });
  const byRun = await byPage({ row: STOPPED, inst: await loadLifecycle(anchored(LIFE, "(goesOn && (rows.find((s) => !s.webuiId && (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === backendSessionId) || row))", 'null', 'found by its run alone'), PARTS) });
  ok(byRun.took === false && byRun.frame === null, 'RED, a page that looks for the run alone: nothing starts, so nothing goes on', { took: byRun.took });
  // the list was read while its files travelled: its row still names the account it LEFT, and this harness keeps a conversation in one account's store
  const bound = (src) => loadLifecycle(anchored(src, "accountBound, landedAway, onlyReadIn } from './agent-meta.js';", "landedAway, onlyReadIn } from './agent-meta.js';\nconst accountBound = () => true;", 'a harness whose conversation lives in one account'), PARTS);
  const old = (w) => ({ ...STOPPED, accountId: w.LEFT }), on = await byPage({ row: old, inst: await bound(LIFE) });
  ok(on.took === true && !!on.frame && on.frame.accountId === on.w.LAND && !!on.made && !!on.made.session, 'the page\'s list still names the account it left: started on the one the move landed it on', { frame: on.frame && on.frame.accountId === on.w.LAND, errs: on.made && on.made.errs });
  const left = await byPage({ row: old, inst: await bound(anchored(LIFE, '(landed || !(accountBound(backend) && !hostId))', '!(accountBound(backend) && !hostId)', 'the row first, always')) });
  ok(!!left.frame && left.frame.accountId === left.w.LEFT, 'RED, a page that takes the row first even here: it asks for the account the conversation left, which the hub refuses', { frame: left.frame && left.frame.accountId === left.w.LEFT, errs: left.made && left.made.errs });
  ok(LIFE.split('landed: true, winBounds, excludeWebuiId: ').length === 3, 'both roads that hold a mover\'s answer say so: the pool\'s move, and «Switch billing»');
  // the key is a resume's alone: a fork is another conversation. Agy forks none (refused by name), so the create is asked with a harness that does
  const agy = await creator(new Map(), undefined, { accounts: g.w.am }).create({ ...f, fork: true });
  ok(!agy.session && /cannot be forked here/.test(agy.errs.join(' ')), 'a fork of an agy conversation starts nothing at all', { errs: agy.errs });
  const kept = async (o) => { const x = await creator(new Map()).create({ type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, resume: true, resumeId: CID(), reqId: 'r-goeson', accountId: 'sub-a1', restartOf: { run: 'sg-none', states: [], goOn: g.key }, ...o }); return { made: !!x.session, key: x.session ? x.session._goOnKey : undefined, errs: x.errs }; };
  const again = await kept({}), fork = await kept({ fork: true });
  ok(again.made && again.key === g.key && fork.made && fork.key === null, 'the same frame as a resume holds the key; as a fork it starts and holds none', { again, fork });
}

/** THE CARD's DOOR: the real route over one world → press(askId, body) → { code, body } */
function cardDoor(w) {
  const CM = need('src/server/conversation-move.js'), AUR = need('src/server/account-usage-routes.js'), handlers = new Map(), on = (verb) => (p, h) => handlers.set(verb + ' ' + p, h);
  AUR.create({ app: { get: on('GET'), post: on('POST'), put: on('PUT'), delete: on('DELETE'), patch: on('PATCH'), use() { }, locals: {} }, rootDir: scratchDir('goeson-r' + nth()), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions, auth: { enabled: false }, engine: w.eng,
    serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => w.am, getHosts: () => null, getMounts: () => null, getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }), broadcastAll() { } });
  return async (askId, asked) => {
    const shared = CM.shared; CM.shared = () => ({ move: (o) => w.move(o) });
    try {
      let body = null, code = 200;
      const res = { json: (o) => { body = JSON.parse(J(o)); return res; }, status: (n) => { code = n; return res; } };
      await handlers.get('POST /api/accounts/pool-bound/asks/:askId')({ params: { askId }, body: asked, headers: { 'sec-fetch-site': 'same-origin' }, socket: {} }, res);
      return { code, body };
    } finally { CM.shared = shared; }
  };
}
say('— ⑧ THE CARD: ALLOW ONCE');
{
  /** `here` = the pressing page's own word: it has a row or a window of the conversation, so it can start it */
  const press = async ({ before = null, answer = 'once', here = true, road = {}, ...opts } = {}) => {
    const w = world({ mode: 'ask', ...opts }), c = w.conv(), hub = here ? null : hubRoad(w, c, { road });
    w.walled(c);
    const card = w.items[0] || {};
    if (before) before(w, c);
    const { code, body } = await cardDoor(w)(card.action && card.action.askId, { answer, ...(here ? { here: true } : {}) });
    const key = (body && body.goesOn) || null, out = { w, c, card, body, code, key, hub };
    if (hub) { await hub.landed(); return out; }
    out.r = w.conv({ cid: c.cid, account: w.LAND, ...(key ? { _goOnKey: key } : {}) });
    w.eng.feedOwedLine(out.r.s); await w.answered();
    return out;
  };
  const seen = (o) => ({ code: o.code, body: o.body, sent: o.w.sent.length, said: o.w.said.length, charged: o.w.charged, ...(o.hub ? { asks: o.hub.asks.length, res: o.hub.res } : {}), journal: o.w.journal.slice(-4) });
  const g = await press();
  ok(g.w.moves.length === 1 && g.code === 200 && g.body.state === 'moved' && !!g.key && g.body.restartOn === g.w.LAND, 'the press moves it, and its reply hands the pressing page the key', seen(g));
  ok(g.w.sent.length === 1 && g.w.sent[0].id === g.r.id && g.w.said.length === 0 && J(g.w.charged) === J(['auto-resume on Home']), 'it goes on: one continue, counted; the person\'s own move is not', seen(g));
  ok(String(g.card.detail).includes('Allow once moves it to Home now. With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.'), 'the card says both ends of the switch', g.card.detail);
  const later = await press({ before: (w, c) => { c.s._turnOpenedAt = Date.now() + 5; } });
  ok(later.body.state === 'moved' && !later.key && later.w.sent.length === 0 && later.w.said.length === 1 && later.w.why('later-turn'), 'a turn ran between the card and the press: moved, nothing sent', seen(later));
  const always = await press({ answer: 'always' });
  ok(!!always.key && always.w.sent.length === 1, '«Always» moves this one the same way: it goes on', seen(always));
  // PRESSED WHERE NOTHING OF IT IS HELD (a page that has not listed it; a door that says nothing of itself): the HUB starts it, one start by the one key
  const far = await press({ here: false });
  ok(far.body.state === 'moved' && far.body.byHub === true && !far.key && far.body.restartOn === null && far.hub.asks.length === 1 && far.hub.asks[0].o.accountId === far.w.LAND && !!far.hub.asks[0].item.goOn, 'the press comes from a page that cannot start it: the reply hands it no key and no account, the hub starts it', seen(far));
  ok(far.w.sent.length === 1 && far.w.said.length === 0 && J(far.w.charged) === J(['auto-resume on Home']), '…and it goes on: one continue, counted once', seen(far));
  const farAlways = await press({ here: false, answer: 'always' });
  ok(farAlways.body.byHub === true && farAlways.hub.asks.length === 1 && farAlways.w.sent.length === 1, '«Always» from there: the same', seen(farAlways));
  const pageOnly = await press({ here: false, eng: engBy('if (!key || a.here !== false || !a.session) return key;', 'return key;', 'page-only') });
  ok(pageOnly.hub.asks.length === 0 && pageOnly.w.sent.length === 0, 'RED, a door that leaves it to the page: nobody starts it, nothing goes on', seen(pageOnly));
  const early = await press({ here: false, eng: engBy('since: (Number(r.endedAt) || now) + 1 };', 'since: 0 };', 'press-time') });
  ok(early.hub.asks.length === 0 && early.w.why('a person ended it'), 'RED, a hub road that counts ends from before the move: the move\'s own end reads as the person\'s, and nothing starts', seen(early));
  // A PERSON's TERMINATE ON ANOTHER PAGE, between the move's own end of it (noted as the pressing person's) and its landing: the last word, whoever would start it
  const ended = (w) => { w.during = () => { w.ends.push({ at: Date.now(), by: { kind: 'human' } }); }; }, asked = (w) => { w.road = { personEnded: async (s, id, at) => w.ends.find((e) => e.at >= at) || null }; };
  const over = await press({ here: false, before: ended });
  ok(over.body.state === 'moved' && over.hub.asks.length === 0 && over.w.sent.length === 0 && over.w.why('a person ended it') && !over.w.notices.length, 'a person ends it on another page while its files move: the hub does not start it, nothing is sent', seen(over));
  const hidden = await press({ here: false, before: ended, eng: engBy('since: (Number(r.endedAt) || now) + 1 };', 'since: now + 1 };', 'landing-time') });
  ok(hidden.hub.asks.length === 1 && hidden.w.sent.length === 1, 'RED, an engine that asks from the landing on: that end is not seen, and a billed continue is sent', seen(hidden));
  const mine = await press({ before: asked }), other = await press({ before: (w) => { asked(w); ended(w); } });
  ok(!!mine.key && mine.w.sent.length === 1, 'the page that pressed starts it itself: the move\'s own end is not read as a person\'s, it goes on', seen(mine));
  ok(!!other.key && other.w.sent.length === 0 && other.w.said.length === 1 && other.w.unasked('a person ended the conversation meanwhile'), '…ended on another page meanwhile: the page starts it, nothing is sent, the line said', seen(other));
  const unread = await press({ before: (w) => { asked(w); ended(w); }, eng: engBy('  if (await personEndSince(session, g.fromSid, g.since, { keep: false })) {', '  if (false) {', 'end-unasked') });
  ok(unread.w.sent.length === 1, 'RED, a continue asked without that look: it is sent after the person ended the conversation', seen(unread));
  const roadless = await press({ here: false, road: null });
  ok(roadless.body.state === 'moved' && !roadless.key && !roadless.body.byHub && roadless.body.restartOn === roadless.w.LAND && roadless.w.why('no-road'), 'the hub has no road either: the reply says where it stands, to be resumed there', seen(roadless));
}

say('— ⑪ THE CARD IN THE CHAT');
{
  const TEXT = 'Please go on with the task.', cid = CID(), at = Date.now(), iso = new Date(at).toISOString();
  const cards = (MM) => {
    const SESSION = { ts: iso, type: 'acp', kind: 'session', sessionId: cid }, hub = registry.get('antigravity').formatChatInput(TEXT, at + '-auto').userMsg;
    const own = { ...hub, originKind: 'auto-resume', originNote: 'moved to Home' }, plain = { ts: iso, type: 'acp', kind: 'user', msgId: at + '-auto', content: [{ type: 'text', text: TEXT }] };
    const mm = new MM('goeson-live'), ops = []; mm.onOp((op) => ops.push(op));
    mm.processLive(SESSION); mm.processLive(own);
    const live = (ops.find((o) => o.op === 'create' && o.message && o.message.role === 'user') || {}).message || {};
    const rebuilt = (rows) => SP.withRows(rows, () => new MM('goeson-re').convertHistory([SESSION, plain])).find((m) => m.role === 'user') || {};
    return { live: live.originKind || null, note: live.originNote || null, rebuilt: rebuilt([SP.rowOf(TEXT, 'auto-resume', at)]).originKind || null, typed: rebuilt([]).originKind || null };
  };
  const g = cards(need(MM_REL).AcpMessageManager);
  ok(g.live === 'auto-resume' && g.note === 'moved to Home', 'live: the card says VibeSpace sent it, and why', g);
  ok(g.rebuilt === 'auto-resume' && g.typed === null, 'read again from the wrapper\'s own record: the hub\'s sent record says so; the same words with no such record are the person\'s', g);
  const r = cards(M.load(MM_REL, anchored(read(MM_REL), '    if (own) Object.assign(msg, own);\n', '', 'the card is not marked'), 'card-unmarked').AcpMessageManager);
  ok(r.live === null && r.rebuilt === null, 'RED, a card not marked: it reads as the person\'s own message', r);
}

/** a module of the page as it is (`src` = its text): its imports stand in, but for the ones in `real`; one it opens only at a press (a dynamic import) is
 *  left out of the bundle; the page's words, asks and notices are read. One build a text */
const PAGE_SAYS = { t: 'export const t = (s, p = {}) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (k in p ? String(p[k]) : m));', fetchJson: 'export const fetchJson = (...a) => globalThis.__goeson.fetch(...a);', showToast: 'export const showToast = (m) => { globalThis.__goeson.toasts.push(String(m)); return null; };',
  api: 'export const api = (...a) => globalThis.__goeson.fetch(...a);', autoResumeCapsFor: 'export const autoResumeCapsFor = (b) => globalThis.__goeson.caps(b);' };
const PAGES = new Map();
const pageModule = (src, real = []) => { if (!PAGES.has(src)) PAGES.set(src, buildPage(src, real)); return PAGES.get(src); };
async function buildPage(src, real) {
  const esbuild = createRequire(path.join(REPO, 'package.json'))('esbuild'), names = new Map(), stub = new Map();
  for (const m of src.matchAll(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';/gm)) if (!real.includes(m[2])) names.set(m[2], new Set([...(names.get(m[2]) || []), ...m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)]));
  for (const [p, ns] of names) stub.set(p, [...ns].map((n) => PAGE_SAYS[n] || `export const ${n} = function () { return null; };`).join('\n'));
  const out = await esbuild.build({ stdin: { contents: src, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'page-module.js', loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'stubs', setup(b) { b.onResolve({ filter: /^\.\.?\// }, (a) => (a.kind === 'dynamic-import' ? { path: a.path, external: true } : stub.has(a.path) ? { path: a.path, namespace: 'stub' } : null)); b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stub.get(a.path), loader: 'js' })); } }] });
  const f = path.join(scratchDir('goeson-page' + nth()), 'module.mjs'); fs.writeFileSync(f, out.outputFiles[0].text);
  return import(pathToFileURL(f).href);
}
say('— ⑮ THE PRESS IN FOR YOU, ON A PAGE WITH NO WINDOW OF IT');
{
  const ACTIONS = read('src/lib/user-todos-actions.js');
  /** the press on the card; the page has the conversation in its list (`has`), and a list read while it moves names no run of it */
  const clicked = async ({ has = true, src = ACTIONS } = {}) => {
    const w = world({ mode: 'ask' }), c = w.conv(), journal = console.log, hub = hubRoad(w, c), H = creator(w.sessions, undefined, { accounts: w.am });
    w.walled(c);
    const P = pageIn(install, wsDoor(w.sessions), has ? [rowOf(c)] : [], { cfg: { autoResume: true } }), door = cardDoor(w), card = w.items[0] || {}, toasts = [];
    w.during = () => { P.app.sidebar._allSessions = []; };
    globalThis.__goeson = { toasts, fetch: async (url, o) => (o && o.method === 'POST' ? (await door(decodeURIComponent(String(url).split('/').pop()), JSON.parse(o.body))).body : null) };
    const took = await (await pageModule(src, ['../foryou-actions.js'])).inboxModel(P.app).runAction({ id: card.id, sessionKey: card.key, action: card.action }, 'once');
    await until(() => P.creates.length > 0 || hub.runs.length > 0, 200);   // asked for before the press answers: true at the first look, but in the red
    const frame = P.creates[0] || null, made = frame ? await H.create(frame) : null;
    console.log = journal;
    if (made && made.session) await named(w, made.session, c.cid); else await hub.landed();
    return { w, took, creates: P.creates.length, goOn: !!(frame && frame.restartOf && frame.restartOf.goOn), asks: hub.asks.length, toasts, errs: made && made.errs };
  };
  const seen = (o) => ({ took: o.took, creates: o.creates, goOn: o.goOn, asks: o.asks, sent: o.w.sent.length, said: o.w.said.length, toasts: o.toasts, errs: o.errs, journal: o.w.journal.slice(-4) });
  const g = await clicked();
  ok(g.took === true && g.creates === 1 && g.goOn && g.asks === 0 && g.w.sent.length === 1 && g.w.said.length === 0, 'the page lists it, with no window of it: the row read at the press starts it with the key, once, and it goes on', seen(g));
  const far = await clicked({ has: false });
  ok(far.took === true && far.creates === 0 && far.asks === 1 && far.w.sent.length === 1 && far.w.said.length === 0 && J(far.toasts) === J(['Moved to Home.']), 'the page does not list it: the hub starts it, once, it goes on, and the page says «Moved to Home.»', seen(far));
  const r = await clicked({ src: anchored(ACTIONS, 'goesOn: r.goesOn, row })', 'goesOn: r.goesOn })', 'the row is not handed on') });   // stale-pins: kept — the red copy's own text
  ok(r.creates === 0 && r.w.sent.length === 0, 'RED, a press that does not hand on the row it read: nothing starts, nothing goes on', seen(r));

  // «AUTO-CONTINUE FOR EVERY CONVERSATION», the page's half: the choice it saves with each conversation. This harness's switch serves a pool's move alone
  const BULK = read('src/lib/bulk-resume.js');
  const turned = async (on, src = BULK) => {
    const w = world(), auth = (mark) => AGY.billingIdentity({ _accountId: w.LEFT, _poolMark: mark }, { accounts: w.am, withHost: (x) => x }), set = [];
    globalThis.__goeson = { fetch: async () => ({ ok: true }), caps: (b) => (b === 'antigravity' ? { supported: true, only: 'bound-move' } : { supported: true }) };
    const rows = [{ webuiId: 'in-pool', backend: 'antigravity', auth: auth({ pool: w.P }) }, { webuiId: 'in-none', backend: 'antigravity', auth: auth(null) }, { webuiId: 'other', backend: 'claude', auth: null }];
    await (await pageModule(src)).setAutoResumeForAll({ sidebar: { _allSessions: rows, getSessionConfig: () => ({ autoResume: !on }), setSessionConfigs: (pairs) => { for (const [s] of pairs) set.push(s.webuiId); } } }, on);
    return set;
  };
  const on = await turned(true), off = await turned(false);
  ok(J(on) === J(['in-pool', 'other']) && J(off) === J(['in-pool', 'in-none', 'other']), 'turned on for all: only where a pool holds the conversation, as the hub does it; turned off for all: every one', { on, off });
  const all = await turned(true, anchored(BULK, "      if (on && verb.only === 'bound-move' && !(s.auth && s.auth.poolId)) continue;", '', 'every one is turned on'));
  ok(all.includes('in-none'), 'RED, a page that does not ask: a switch that would do nothing is saved as on', { all });
}
legTimes();
report();
