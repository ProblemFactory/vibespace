#!/usr/bin/env node
// test-bound-move-goes-on.mjs — A CONVERSATION ITS POOL MOVED AT A LIMIT GOES ON BY ITSELF (Antigravity; the owner's word of 2026-12-22,
// 主开发 r15151 / r15169 / r15180, lane bl-scratch). It starts a BILLED turn nobody typed, so every leg asks two things: was exactly one
// continue sent, and where none was sent, was the move's own line said («nothing was sent»).
// THE RIG, all in this process, nothing spawned: the REAL engine (src/server/usage-pool-engine.js: the wall, the move, the queue, the gate,
// the spend guard), the REAL core (src/server/auto-resume.js, wired as server.js wires it), a REAL accounts store with two signed-in accounts
// and a pool of them, transcripts as agy keeps them in each account's own folder. Stood in: the mover (it answers where the conversation
// landed and ends the run; scripts/test-agy-move-chrome.mjs has the real one), the pages' sockets, and the send (it records).
//   ① the verdict (PURE): what a continue needs, each part taken away in turn
//   ② the proof: the stopped message is in the conversation's transcript where it landed: yes, no, not read
//   ③ the pool's own move with a page open: one continue, counted once; every reason that sends none, each said by its own word
//   ④ the restarted run: a start without the key, on another account, already at work, stopped; a person who comes first
//   ⑤ the hourly cap; two conversations at once
//   ⑥ no page open: the hub starts it by its own road (src/server/inbox-reopen.js → the real create), on the account it landed on
//   ⑦ a page's restart: the key goes from the move's message to the create (the real page door, the real create)
//   ⑧ the card's Allow once through the real route
//   ⑨ the core: the wait is in memory only, never due on the clock, armed for no other occasion
//   ⑩ a turn that met its pool's wall is no proof of work for the breaker
//   ⑪ the card in the chat says VibeSpace sent it, live and rebuilt
// Run: node scripts/test-bound-move-goes-on.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const say = console.log.bind(console), cry = console.error.bind(console);   // the suite's own lines; the hub's journal is kept apart (read by its code words)
const { ok, report } = checker({ log: say, err: cry });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('goeson-home');   // the person's own folders are never read
const M = mutantCopies('goes-on', REPO);
const need = (f) => require(path.join(REPO, f));
const { AccountManager } = need('src/accounts.js');
require('./lib/accounts-landed.cjs').waitEverySave(AccountManager);
const AGY = need('src/harnesses/antigravity.js'), AW = need('src/harnesses/antigravity-wall.js'), AS = need('src/agy-store.js'), QM = need('src/quota-model.js'), UW = need('src/usage-cache-write.js');
const APA = need('src/account-pool-auto.js'), OPS = need('src/server/conversation-ops.js'), SP = need('src/sent-provenance.js');
const ENG_REL = 'src/server/usage-pool-engine.js', AR_REL = 'src/server/auto-resume.js', BF_REL = 'src/agy-backfill.js', IR_REL = 'src/server/inbox-reopen.js', PURE_IR = 'src/inbox-reopen.js', MM_REL = 'src/acp-message-manager.js';
const ENG = need(ENG_REL), AR = need(AR_REL), BF = need(BF_REL), IR = need(IR_REL);
const engText = read(ENG_REL);
const engBy = (from, to, tag) => M.load(ENG_REL, anchored(engText, from, to, tag), tag);
const { CWD, registry, creator, wsDoor, page: pageIn } = runWorld('goeson');
const tick = (ms) => new Promise((r) => setTimeout(r, ms));

const G = AW.GEMINI_GROUP, MODEL = 'gemini-4-argon-high', CLI = path.join('.gemini', 'antigravity-cli');
const NOW = Math.floor(Date.now() / 1000), READ_AT = (NOW - 3 * 3600) * 1000;   // the readings hang on the run's own clock
const LINE = 'Moved to Home after reaching its limit on Work. It is ready there; nothing was sent.';
const limit = (used) => QM.makeLimit({ limitId: G, name: G, scope: 'model', source: 'cli-usage', fetchedAt: READ_AT, windows: [QM.makeWindow({ kind: '7d', usedPct: used, resetsAt: NOW + 3 * 86400, measuredAt: READ_AT })] });
let seq = 0;
const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const step = (i, type, at, content) => JSON.stringify({ step_index: i, source: type === 'USER_INPUT' ? 'USER' : 'MODEL', type, status: 'DONE', created_at: new Date(Math.floor(at / 1000) * 1000).toISOString(), content });   // agy keeps whole seconds

/** one hub: two accounts (Work, Home), a pool of both, the real engine and the real core over one map of live sessions */
function world({ eng: EM = ENG, ar: AM = AR, settings = {}, mode = 'allow' } = {}) {
  const root = scratchDir('goeson-w' + (++seq)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const w = { root, dataDir, sessions: new Map(), sent: [], said: [], told: [], charged: [], calls: [], journal: [], moves: [], items: [], road: null, answer: null };
  console.log = console.warn = (...a) => { w.journal.push(a.join(' ')); };
  w.am = new AccountManager({ dataDir });
  const login = (name) => { const a = w.am.createHomeSubscription('antigravity', { name }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); w.am.finalizeHomeSubscription(a.id); return a.id; };
  w.LEFT = login('Work'); w.LAND = login('Home');
  for (const [id, used] of [[w.LEFT, 70], [w.LAND, 20]]) UW.writeCacheObject({ cacheDir, key: id, obj: { backend: 'antigravity', source: 'cli-usage' }, set: QM.makeLimitSet({ identity: id, fetchedAt: READ_AT, source: 'cli-usage', limits: [limit(used)] }), measuredAt: READ_AT, source: 'cli-usage', backend: 'antigravity' });
  w.P = w.am.createPool({ name: 'Team', backend: 'antigravity' }).id;
  if (mode === 'allow') w.am.updatePool(w.P, { boundMove: 'allow' });
  const serverSetting = (k) => settings[k];
  /** the mover's stand-in: the run ends (its values noted, as the hub's one end does), the conversation stands on `to` */
  w.move = async (o) => {
    w.moves.push(o);
    const found = [...w.sessions].find(([, s]) => s.backendSessionId === o.id);
    if (found) { OPS.noteRun(w.sessions, found[0], found[1]); w.sessions.delete(found[0]); }
    return w.answer ? w.answer(o) : { ok: true, code: 'moved', live: true, restartOn: o.to, from: w.LEFT, to: o.to };
  };
  let ar = null;
  w.eng = EM.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: w.sessions, wss: { clients: new Set() }, WS_OPEN: 1,
    broadcastToSession() { }, serverNotice() { }, serverSetting, getAccounts: () => w.am, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { },
    adapterRegistry: registry, getAutoResume: () => ar, getQuotaProbe: () => null, getSessionMetaStore: () => null, conversationHolders: () => null, conversationMove: () => ({ move: (o) => w.move(o) }), getRestartRoad: () => w.road,
    getUserTodos: () => ({ add: (key, o) => { const it = { id: 'td' + (w.items.length + 1), key, ...o }; w.items.push(it); return it; }, setStatus: (id, status, by) => { const it = w.items.find((x) => x.id === id); if (it) Object.assign(it, { status, by }); }, openItems: () => [], onStatus() { }, idsWhere: () => [] }),
    offerTiming: { paceMs: 5, gateWaitMs: 2000, floorMs: 0, pollMs: 2 },
  });
  const SG = w.eng.spendGuard, note0 = SG.note;
  SG.note = (o) => { w.charged.push(`${o.reason} on ${o.identity && o.identity.key === w.LAND ? 'Home' : 'another'}`); return note0.call(SG, o); };   // counted for real, and read here
  const core = AM.create({   // as server.js wires it; the send is the one stand-in
    dataDir, activeSessions: w.sessions, serverSetting, beforeFire: (id, s, o) => w.eng.beforeAutoResumeFire(id, s, o), noteDelivered: (id, sent, why) => w.eng.markProofDelivered(id, sent, why), fireIdentity: (id, s) => w.eng.fireIdentityFor(s), modelOf: (id, s) => w.eng.sessionModelFor(s),
    authorizeSpend: (id, s, identity, o) => SG.authorize({ reason: 'auto-resume', session: s, sessionId: id, sessionName: s && s.name, identity, hold: !!(o && o.hold) }), noteSpend: (id, s, identity, hold) => SG.note({ reason: 'auto-resume', session: s, identity, hold }), releaseSpend: (id, s, hold) => SG.release({ hold }),
    broadcast() { }, notify: (id, s, text) => { w.told.push(text); }, log: (...a) => { w.journal.push(a.join(' ')); },
    sendToSession: (id, s, text, carried) => { s._isStreaming = true; w.sent.push({ id, text, note: (carried && carried.note) || null }); return true; },
  });
  ar = w.ar = { ...core, noteFireOutcome: (...a) => { w.calls.push(['refused', ...a]); return core.noteFireOutcome(...a); }, noteRecovered: (...a) => { w.calls.push(['recovered', ...a]); return core.noteRecovered(...a); } };
  /** a live conversation of the pool; `page` = somebody has it open */
  w.conv = ({ cid = CID(), account = w.LEFT, page = true, on = true, ...over } = {}) => {
    const id = 'sg-' + (++seq), client = { readyState: 1, sent: [], send(m) { this.sent.push(JSON.parse(m)); } };
    const s = { _webuiId: id, backend: 'antigravity', backendSessionId: cid, _accountId: account, _poolMark: { pool: w.P }, name: 'Talk ' + id, mode: 'chat', cwd: CWD, buffer: '', pty: { write() { } }, _spawnModel: MODEL, _model: MODEL, _isStreaming: false, _turnOpenedAt: 0,
      _historyLoaded: true, clients: new Map(page ? [[client, true]] : []), _normalizer: { injectPeerCard: (c) => { w.said.push({ id, text: c.text }); return true; } }, ...(on === null ? {} : { _autoResume: on }), ...over };
    w.sessions.set(id, s);
    return { id, cid, s, client };
  };
  /** the conversation's transcript in an account's folder, as agy writes it (the real mover carries the file there) */
  w.transcript = (cid, account, lines) => { const f = path.join(dataDir, 'agy-subs', account, CLI, AS.storePaths(cid).transcript); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, lines.join('\n') + '\n'); };
  /** its turn meets the limit: opened a minute ago, the wall named on the stream, ended in the error */
  w.walled = (c, { ended = 'error', person = false, asked = 0, kept = true, turnEnd = false } = {}) => {
    const opened = Date.now() - 60e3;
    if (kept) w.transcript(c.cid, w.LAND, [step(0, 'USER_INPUT', opened - 600e3, 'an earlier question'), step(1, 'PLANNER_RESPONSE', opened - 590e3, 'an earlier answer'), ...(asked === null ? [] : [step(2, 'USER_INPUT', opened + asked, 'the message the limit stopped')])]);
    Object.assign(c.s, { _isStreaming: true, _turnOpenedAt: opened, _turnOpenSaidAt: opened });
    w.eng.noteBoundWall(c.s, { limitId: G, resetsAtMs: Date.now() + 3600e3 });
    Object.assign(c.s, { _isStreaming: false, _promptStopReason: ended, _turnPersonStop: person });
    if (turnEnd) { w.eng.noteTurnEnd(c.s); return null; }
    return w.eng.boundAtTurnEnd(c.s);
  };
  w.answered = async (n = 1) => { const all = await until(() => w.sent.length + w.said.length >= n && w.eng._offerIdle(), 4000); await w.ar.whenSettled(); await tick(20); return all; };   // sent, or its line said — then a moment for a second one
  w.why = (word) => w.journal.some((l) => l.includes(`(${word})`));
  return w;
}
const told = (c) => c.client.sent.find((m) => m.type === 'pool-bound-moved') || null;
/** the whole way with a page open: the wall, the pool's own move, the page's word, the restarted run (`run` = what is different about it) */
async function moved({ turn = {}, first = {}, run = {}, then = null, restart = true, ...opts } = {}) {
  const w = world(opts), c = w.conv(first);
  const d = w.walled(c, turn);
  if (d && d.done) await d.done;
  const msg = told(c);
  const out = { w, c, msg, key: (msg && msg.goesOn) || null };
  if (!restart) return out;
  const r = out.r = w.conv({ cid: c.cid, account: w.LAND, ...(out.key ? { _goOnKey: out.key } : {}), ...run });
  w.eng.feedOwedLine(r.s);   // the consumer's word as the new run names its conversation (src/server/stdout/acp-events.js)
  if (then) then(w, r);
  await w.answered();
  return out;
}
const facts = (o) => ({ key: !!o.key, sent: o.w.sent.length, said: o.w.said.length, charged: o.w.charged });
const one = (o) => !!o.key && o.w.sent.length === 1 && o.w.sent[0].id === o.r.id && o.w.said.length === 0;
const none = (o) => o.w.sent.length === 0 && o.w.said.length === 1 && o.w.said[0].id === o.r.id && o.w.said[0].text === LINE && J(o.w.charged) === J(['pool-restart on Home']);

say('— ① THE VERDICT');
{
  const T = Date.now(), BASE = { enabled: true, moved: true, live: true, stop: { at: T, since: T - 60e3, failed: true, person: false }, openedAt: T - 60e3 };
  const v = (mod, o) => mod.boundContinueVerdict({ ...BASE, ...o });
  ok(v(APA, {}).go === true, 'the move landed, the switch is on, the limit ended the turn in the error, nobody stopped it, no later turn: it goes on', v(APA, {}));
  const LESS = [['the move did not happen', { moved: false }, 'not-moved'], ['the move ended no running CLI', { live: false }, 'not-moved'], ['the switch is off', { enabled: false }, 'switched-off'], ['the stop is not known', { stop: null }, 'stop-not-known'],
    ['the turn\'s start is not known', { stop: { ...BASE.stop, since: null } }, 'stop-not-known'], ['a person pressed Stop in that turn', { stop: { ...BASE.stop, person: true } }, 'person-stop'], ['the turn did not end in the error', { stop: { ...BASE.stop, failed: false } }, 'not-stopped-by-it'], ['a turn began after the stop', { openedAt: T + 1 }, 'later-turn']];
  for (const [name, o, why] of LESS) ok(v(APA, o).go === false && v(APA, o).why === why, `${name}: no continue (${why})`, v(APA, o));
  ok(APA.boundContinueVerdict().go === false, 'nothing known: no continue');
  const src = read('src/account-pool-auto.js');
  const R = M.load('src/account-pool-auto.js', anchored(anchored(src, "  if (stop.person === true) return no('person-stop');\n", '', 'the Stop line'), "  if (Number(openedAt) > Number(stop.at)) return no('later-turn');\n", '', 'the later turn'), 'verdict-blind');
  ok(v(R, { stop: { ...BASE.stop, person: true } }).go === true && v(R, { openedAt: T + 1 }).go === true, 'RED, a verdict without those two lines: it goes on after a person\'s Stop, and into a later turn');
}

say('— ② THE PROOF: the stopped message is in the conversation\'s own transcript, where it landed');
{
  const w = world(), at = Date.now() - 60e3, NUDGE = '<vibespace-reminder>still running</vibespace-reminder>';
  const asks = async (lines, { account = w.LAND, since = at, mod = BF, on = w.LAND } = {}) => { const id = CID(); if (lines) w.transcript(id, on, lines); return mod.stopReached({ id, accountId: account, since }, { dataDir: w.dataDir }); };
  const OLD = step(0, 'USER_INPUT', at - 600e3, 'earlier'), HIT = step(1, 'USER_INPUT', at, 'the stopped message');
  ok(await asks([OLD, HIT]) === true, 'the last thing it was asked is the stopped turn\'s (its instant kept in whole seconds, just before the turn\'s own): yes');
  ok(await asks([OLD, step(1, 'PLANNER_RESPONSE', at + 1000, 'words')]) === false, 'the last thing it was asked is older than that turn: no');
  ok(await asks([OLD, step(1, 'USER_INPUT', at + 5000, NUDGE)]) === false, 'agy\'s own stop-time reminder is not a message of the conversation: no');
  ok(await asks(null) === null && await asks([OLD, HIT], { on: w.LEFT }) === null, 'no transcript there, or only in the account it left: not read');
  ok(await asks([step(0, 'PLANNER_RESPONSE', at + 1000, 'words')]) === null && await asks([OLD, HIT], { since: 0 }) === null, 'nothing asked in it, or a turn whose start is not known: not read');
  const big = [step(0, 'USER_INPUT', at, 'the stopped message'), ...Array.from({ length: 9 }, (x, i) => step(i + 1, 'GENERIC', at + 1000, 'x'.repeat(1024 * 1024)))];
  ok(await asks(big) === null, 'the question lies before the part that is read (the last 8 MB): not read, so nothing is sent');
  const blind = M.load(BF_REL, anchored(read(BF_REL), '  return at == null ? null : at >= Math.floor(Number(since) / 1000) * 1000;', '  return at == null ? null : true;', 'any question will do'), 'proof-blind');
  ok(await asks([OLD], { mod: blind }) === true && await asks([OLD]) === false, 'RED, a proof that takes any question: an older one passes');
}

say('— ③ THE POOL\'S OWN MOVE, A PAGE OPEN');
{
  const g = await moved(), s0 = g.w.sent[0] || {};
  ok(!!g.msg && g.msg.moved === true && g.msg.restartOn === g.w.LAND && /^[0-9a-f]{24}$/.test(String(g.key)), 'the page is told where it stands and that it goes on: a key of its own', g.msg);
  ok(one(g), 'the restarted conversation is sent ONE continue; the line «nothing was sent» is not said', facts(g));
  ok(J(g.w.charged) === J(['pool-restart on Home', 'auto-resume on Home']), 'counted once by the hourly limit, on the account it landed on, beside the move\'s own', g.w.charged);
  ok(/Home/.test(String(s0.note)) && !g.w.told.length, 'its card names the account; no second notice', { note: s0.note, told: g.w.told });
  const again = g.w.conv({ cid: g.c.cid, account: g.w.LAND, _goOnKey: g.key });
  g.w.eng.feedOwedLine(again.s); await tick(60);
  ok(g.w.sent.length === 1 && g.w.said.length === 0, 'a second start that brings the same key: nothing more', facts(g));
  const whole = await moved({ turn: { turnEnd: true }, restart: false });
  ok(await until(() => !!told(whole.c), 3000) && !!told(whole.c).goesOn, 'the same through the turn\'s own end (noteTurnEnd)', whole.w.journal.slice(-3));

  const NO = [['the switch is off (the default)', { first: { on: null } }, 'switched-off'], ['a person pressed Stop in the stopped turn', { turn: { person: true } }, 'person-stop'], ['the turn did not end in the error', { turn: { ended: 'end_turn' } }, 'not-stopped-by-it'],
    ['the stopped message is not in the transcript', { turn: { asked: null } }, 'not-in-its-transcript'], ['the transcript is not there', { turn: { kept: false } }, 'transcript-not-read']];
  for (const [name, o, why] of NO) {
    const x = await moved(o);
    ok(!!x.msg && x.msg.moved === true && x.key === null && none(x) && x.w.why(why), `${name}: moved, nothing sent, the line said (${why})`, { ...facts(x), journal: x.w.journal.slice(-4) });
  }
  const w = world(), c = w.conv(); w.answer = () => ({ ok: false, code: 'refused', live: true, restartOn: w.LEFT, parts: [] });
  const d = w.walled(c); if (d && d.done) await d.done;
  ok(!!told(c) && told(c).moved === false && !told(c).goesOn && w.items.length === 1, 'a move that was taken back owes nothing: the page starts it where it stands, the card is filed', { msg: told(c), items: w.items.length });
  const noProof = engBy("    why = reached === true ? null : reached === false ? 'not-in-its-transcript' : 'transcript-not-read';", '    why = null;', 'no-proof');
  const r = await moved({ eng: noProof, turn: { asked: null } });
  ok(one(r), 'RED, an engine that skips the proof: a continue is sent for a message the conversation does not hold', facts(r));
}

say('— ④ THE RESTARTED RUN, AND A PERSON WHO COMES FIRST');
{
  const RUNS = [['a person\'s own Resume (no key)', { run: { _goOnKey: null } }, 'another start of it came first'], ['another key', { run: { _goOnKey: 'f'.repeat(24) } }, 'another start of it came first'], ['it came back on another account', { run: { account: null } }, 'it runs on another account'],
    ['a turn of its own is running', { run: { _isStreaming: true } }, 'a turn of its own began'], ['a person pressed Stop in it', { run: { _turnPersonStop: true } }, 'a person pressed Stop']];
  for (const [name, o, why] of RUNS) {
    const x = await moved(o);
    ok(!!x.key && none(x) && x.w.why(why), `${name}: nothing sent, the line said`, { ...facts(x), journal: x.w.journal.slice(-3) });
  }
  const typed = await moved({ then: (w, r) => { r.s._isStreaming = true; } });
  ok(none(typed), 'a person\'s message goes out while the continue is being judged: it takes its place', facts(typed));
  const off = await moved({ then: (w, r) => { w.ar.setEnabled(r.id, false); } });
  ok(none(off), 'the switch is turned off at that moment: nothing sent', facts(off));
  const anyStart = engBy("!session._goOnKey || session._goOnKey !== g.key ? 'another start of it came first'", "false ? ''", 'any-start');
  const r = await moved({ eng: anyStart, run: { _goOnKey: null } });
  ok(r.w.sent.length === 1, 'RED, an engine that asks no key: a person\'s own Resume gets a billed continue', facts(r));
}

say('— ⑤ THE HOURLY LIMIT, AND TWO AT ONCE');
{
  const cap = await moved({ settings: { 'spend.unattendedPerIdentityHour': 1 } });
  ok(!!cap.key && none(cap), 'a limit of one an hour, taken by the move: the continue is refused and the line said', facts(cap));
  const w = world(), a = w.conv(), b = w.conv();
  await Promise.all([a, b].map((c) => { const d = w.walled(c); return d && d.done; }));
  const runs = [a, b].map((c) => w.conv({ cid: c.cid, account: w.LAND, _goOnKey: (told(c) || {}).goesOn }));
  for (const r of runs) w.eng.feedOwedLine(r.s);
  await w.answered(2);
  ok(J(w.sent.map((x) => x.id)) === J(runs.map((r) => r.id)) && !w.said.length && w.charged.filter((x) => x.startsWith('auto-resume')).length === 2, 'two conversations moved together: one continue each, each counted', { sent: w.sent.map((x) => x.id), charged: w.charged });
}

say('— ⑥ NO PAGE OPEN: THE HUB STARTS IT');
{
  const byHub = async ({ irs = IR, on = true, ...opts } = {}) => {
    const w = world(opts), c = w.conv({ page: false, on }), journal = console.log, H = creator(w.sessions, undefined, { accounts: w.am }), asks = [], runs = [];
    const R = irs.create({ activeSessions: w.sessions, discover: async () => ({ cwd: CWD, name: 'listed name' }), readUserState: () => ({ sessionConfigs: { ['antigravity:' + c.cid]: { autoResume: true } } }), defaultsFor: () => ({ permission: 'bypassPermissions', effort: 'max' }), keptOf: async () => null, log() { },
      getOpenConversation: () => async (spec, by, o) => { await H.handle(o.ws, spec, o.attachedSessions); } });
    w.road = { end: async () => ({ ok: true }), personEnded: async () => null, line: { submit: ({ payload }) => { runs.push(payload.run()); return { ok: true }; } }, reopen: (item, o) => { asks.push({ item, o }); return R.reopen(item, o); } };
    const d = w.walled(c); if (d && d.done) await d.done;
    const res = await Promise.all(runs);
    console.log = journal;
    const s = [...w.sessions.values()].find((x) => x.backendSessionId === c.cid && x !== c.s) || [...w.sessions.values()][0] || null;
    if (s) {
      Object.assign(s, { backendSessionId: c.cid, _historyLoaded: true });
      s._normalizer = { injectPeerCard: (x) => { w.said.push({ id: s._webuiId, text: x.text }); return true; } };
      w.eng.feedOwedLine(s); await w.answered();
    }
    return { w, c, asks, res, s, account: s && s._accountId === w.LAND ? 'Home' : s && s._accountId === w.LEFT ? 'Work' : s ? s._accountId : null };
  };
  const seen = (o) => ({ asks: o.asks.length, res: o.res, account: o.account, sent: o.w.sent.length, said: o.w.said.length, journal: o.w.journal.slice(-5) });
  const g = await byHub();
  ok(g.asks.length === 1 && g.asks[0].o.accountId === g.w.LAND && !!g.asks[0].item.goOn && g.account === 'Home', 'the hub\'s own reopen starts it, once, on the account it landed on, with the key', seen(g));
  ok(g.w.sent.length === 1 && g.w.said.length === 0 && J(g.w.charged) === J(['pool-restart on Home', 'auto-resume on Home']), '…and it goes on: one continue, counted once', seen(g));
  const off = await byHub({ on: null });
  ok(off.asks.length === 0 && off.s === null && off.w.sent.length === 0, 'its switch is off: the hub starts nothing (it waits for its Resume press, as before)', seen(off));
  const pure = M.write(PURE_IR, anchored(read(PURE_IR), "(pool && it.own === true) || goOn ? ['account'] : []", "(pool && it.own === true) ? ['account'] : []", 'the account is not stated'), 'reopen-unstated');
  const r = await byHub({ irs: M.load(IR_REL, anchored(read(IR_REL), "require('../inbox-reopen.js')", `require(${J(pure)})`, 'the server half over it'), 'reopen-unstated-hub') });
  ok(r.account === 'Work' && r.w.sent.length === 0, 'RED, a reopen that does not state the account: it comes back on the one it left, and nothing is sent', seen(r));
}

say('— ⑦ A PAGE\'S RESTART HANDS THE KEY BACK');
{
  const install = await loadLifecycle(read('src/lib/session-lifecycle.js'), { real: ['../resume-continuity.js', './stopped-why.js'] });
  const byPage = async (msgOf) => {
    const g = await moved({ restart: false }), w = g.w, journal = console.log, H = creator(w.sessions, undefined, { accounts: w.am });
    const P = pageIn(install, wsDoor(w.sessions), [{ status: 'live', webuiId: g.c.id, sessionId: g.c.cid, backendSessionId: g.c.cid, backend: 'antigravity', cwd: CWD, name: g.c.s.name, webuiMode: 'chat' }], { cfg: { autoResume: true } });
    P.app._poolBoundRestart(msgOf(g.msg));
    await until(() => P.creates.length > 0);
    const frame = P.creates[0] || null, made = frame ? await H.create(frame) : null;
    console.log = journal;
    return { ...g, frame, made };
  };
  const g = await byPage((m) => m);
  const f = g.frame || {}, s = (g.made && g.made.session) || {};
  ok(!!g.key && !!f.restartOf && f.restartOf.goOn === g.key && f.accountId === g.w.LAND, 'the page\'s create carries the key and names the account', { restartOf: f.restartOf, errs: g.made && g.made.errs });
  ok(s._goOnKey === g.key && s._accountId === g.w.LAND && s._autoResume === true, 'the run it makes holds the key, on that account, with its switch as it was', { key: s._goOnKey, on: s._accountId === g.w.LAND, sw: s._autoResume, errs: g.made && g.made.errs });
  const q = await byPage((m) => ({ ...m, goesOn: undefined }));
  ok(!!q.frame && !!q.frame.restartOf && !('goOn' in q.frame.restartOf) && !!q.made && !!q.made.session && q.made.session._goOnKey === null, 'a move that owes nothing: no key in the frame, none on the run', { restartOf: q.frame && q.frame.restartOf, errs: q.made && q.made.errs });
  const H2 = creator(new Map(), undefined, { accounts: g.w.am }), fork = await H2.create({ ...f, fork: true });
  ok(!fork.session || fork.session._goOnKey === null, 'a fork takes no key', { errs: fork.errs });
}

say('— ⑧ THE CARD: ALLOW ONCE');
{
  const CM = need('src/server/conversation-move.js'), AUR = need('src/server/account-usage-routes.js');
  const press = async ({ before = null, answer = 'once', ...opts } = {}) => {
    const w = world({ mode: 'ask', ...opts }), c = w.conv(), handlers = new Map(), shared = CM.shared;
    const on = (verb) => (p, h) => handlers.set(verb + ' ' + p, h);
    AUR.create({ app: { get: on('GET'), post: on('POST'), put: on('PUT'), delete: on('DELETE'), patch: on('PATCH'), use() { }, locals: {} }, rootDir: scratchDir('goeson-r' + (++seq)), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions, auth: { enabled: false }, engine: w.eng,
      serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => w.am, getHosts: () => null, getMounts: () => null, getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }), broadcastAll() { } });
    CM.shared = () => ({ move: (o) => w.move(o) });
    try {
      w.walled(c);
      const card = w.items[0] || {};
      if (before) before(w, c);
      let body = null, code = 200;
      const res = { json: (o) => { body = o; return res; }, status: (n) => { code = n; return res; } };
      await handlers.get('POST /api/accounts/pool-bound/asks/:askId')({ params: { askId: card.action && card.action.askId }, body: { answer }, headers: { 'sec-fetch-site': 'same-origin' }, socket: {} }, res);
      const key = (body && body.goesOn) || null, r = w.conv({ cid: c.cid, account: w.LAND, ...(key ? { _goOnKey: key } : {}) });
      w.eng.feedOwedLine(r.s); await w.answered();
      return { w, c, r, card, body, code, key };
    } finally { CM.shared = shared; }
  };
  const seen = (o) => ({ code: o.code, body: o.body, sent: o.w.sent.length, said: o.w.said.length, charged: o.w.charged });
  const g = await press();
  ok(g.w.moves.length === 1 && g.code === 200 && g.body.state === 'moved' && !!g.key && g.body.restartOn === g.w.LAND, 'the press moves it, and its reply hands the pressing page the key', seen(g));
  ok(g.w.sent.length === 1 && g.w.sent[0].id === g.r.id && g.w.said.length === 0 && J(g.w.charged) === J(['auto-resume on Home']), 'it goes on: one continue, counted; the person\'s own move is not', seen(g));
  ok(String(g.card.detail).includes('Allow once moves it to Home now. With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.'), 'the card says both ends of the switch', g.card.detail);
  const later = await press({ before: (w, c) => { c.s._turnOpenedAt = Date.now() + 5; } });
  ok(later.body.state === 'moved' && !later.key && later.w.sent.length === 0 && later.w.said.length === 1 && later.w.why('later-turn'), 'a turn ran between the card and the press: moved, nothing sent', seen(later));
  const always = await press({ answer: 'always' });
  ok(!!always.key && always.w.sent.length === 1, '«Always» moves this one the same way: it goes on', seen(always));
}

say('— ⑨ THE CORE\'S WAIT');
{
  const wait = async (AM) => {
    const w = world({ ar: AM }), c = w.conv({ account: w.LAND }), file = path.join(w.dataDir, 'auto-resume.json');
    const rec = w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'switched to a usable account (Home)', { cause: { kind: 'bound-move' } });
    need('src/store-writer.js').storeWriter().flushSync([file], { waitedBy: 'this suite: what is on disk after an arm' });
    let kept = null; try { kept = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).armed || {}); } catch { kept = []; }
    const fired = w.ar.tick(Date.now() + 3600e3); await w.ar.whenSettled(); await tick(60);
    return { w, c, rec: !!rec, kept: kept.includes(c.id), fired, sent: w.sent.length };
  };
  const g = await wait(AR);
  ok(g.rec && !g.kept && g.fired === 0 && g.sent === 0, 'the wait of this continue is on no disk, and the clock never sends it', { rec: g.rec, kept: g.kept, fired: g.fired, sent: g.sent });
  const r = await wait(M.load(AR_REL, anchored(read(AR_REL), "  const inMemoryOnly = (a) => !!(a && a.cause && a.cause.kind === 'bound-move');", '  const inMemoryOnly = () => false;', 'a wait like any other'), 'kept-wait'));
  ok(r.kept && r.fired === 1, 'RED, a core that keeps it as any wait: it is on disk, and the clock sends it', { kept: r.kept, fired: r.fired, sent: r.sent });
  const w = world(), c = w.conv(), loose = w.conv({ _poolMark: null });
  ok(w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'usage limit reached') === null && w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'x', { cause: { kind: 'pool' } }) === null && w.ar.statusFor(c.id).armed !== true, 'no other occasion arms this harness: a limit\'s own wait, a pool\'s');
  ok(w.ar.statusFor(loose.id).applies === false && !('applies' in w.ar.statusFor(c.id)), 'a conversation no pool holds: its switch is told as one that does nothing here');
}

say('— ⑩ THE BREAKER');
{
  const ends = async (EM, wall) => {
    const g = await moved({ eng: EM }), { w, r } = g;
    w.calls.length = 0;
    Object.assign(r.s, { _isStreaming: true, _turnOpenedAt: Date.now(), _turnOpenSaidAt: Date.now() });
    if (wall) w.eng.noteBoundWall(r.s, { limitId: G, resetsAtMs: Date.now() + 3600e3 });
    Object.assign(r.s, { _isStreaming: false, _promptStopReason: wall ? 'error' : 'end_turn' });
    w.eng.noteTurnEnd(r.s); await tick(30);
    return { refused: w.calls.some((x) => x[0] === 'refused' && x[1] === r.id && x[2] === false), worked: w.calls.some((x) => x[0] === 'recovered' && x[1] === r.id && x[2] === 'turn completed normally') };
  };
  const g = await ends(ENG, true), fine = await ends(ENG, false);
  ok(g.refused && !g.worked, 'the continue\'s turn met the next account\'s wall: the breaker is told it was refused, never that it worked', g);
  ok(fine.worked && !fine.refused, 'a turn that ended by itself: the breaker is told it worked, as before', fine);
  const r = await ends(engBy('  const boundWalled = !!session._boundWall;', '  const boundWalled = false;', 'wall-unseen'), true);
  ok(r.worked && !r.refused, 'RED, a turn end that does not see the wall: the refused continue is credited as work', r);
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
report();
