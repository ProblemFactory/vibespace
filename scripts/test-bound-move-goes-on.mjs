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
//   ④ the restarted run: a start without the key, on another account, already at work, stopped; a person who comes first; a send that is refused
//   ⑤ the hourly cap; two conversations at once
//   ⑥ no page open: the hub starts it by its own road (src/server/inbox-reopen.js → the real create), on the account it landed on
//   ⑦ a page's restart: the key goes from the move's message to the create (the real page door, the real create)
//   ⑧ the card's Allow once through the real route
//   ⑨ the core: the wait is in memory only, never due on the clock, armed for no other occasion
//   ⑩ a turn that met its pool's wall is no proof of work for the breaker
//   ⑪ the card in the chat says VibeSpace sent it, live and rebuilt
//   ⑫ the line and the continue are never both said: a run named twice (the real reader), the line marked at the delivery's reply
//   ⑬ the doors a queued continue is asked again at: a Stop, a move in progress, a reading of the account filed meanwhile
//   ⑭ the next account meets its limit too: one move and one continue a stop, and never back to an account it left
//   ⑮ THE PRESS IN FOR YOU through the page's real model: a page that has the conversation starts it, for any other the hub does; the switch for all
// Run: node scripts/test-bound-move-goes-on.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const LEGS = [], print = console.log.bind(console), cry = console.error.bind(console);   // the suite's own lines; the hub's journal is kept apart (read by its code words)
const say = (l) => { if (/^— ./.test(l)) LEGS.push([l.slice(2, 3), Date.now()]); print(l); };   // each leg's own time, said in ONE «NOTE legs» line at the end (the gate's TAILS keep it)
const { ok, report } = checker({ log: say, err: cry });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('goeson-home');   // the person's own folders are never read
const M = mutantCopies('goes-on', REPO);
const need = (f) => require(path.join(REPO, f));
const { AccountManager } = need('src/accounts.js');
require('./lib/accounts-landed.cjs').waitEverySave(AccountManager);
const AGY = need('src/harnesses/antigravity.js'), AW = need('src/harnesses/antigravity-wall.js'), AS = need('src/agy-store.js'), QM = need('src/quota-model.js'), UW = need('src/usage-cache-write.js');
const APA = need('src/account-pool-auto.js'), OPS = need('src/server/conversation-ops.js'), SP = need('src/sent-provenance.js'), CHS = need('src/server/conversation-holders.js');
const ENG_REL = 'src/server/usage-pool-engine.js', AR_REL = 'src/server/auto-resume.js', BF_REL = 'src/agy-backfill.js', IR_REL = 'src/server/inbox-reopen.js', PURE_IR = 'src/inbox-reopen.js', MM_REL = 'src/acp-message-manager.js';
const ENG = need(ENG_REL), AR = need(AR_REL), BF = need(BF_REL), IR = need(IR_REL);
const arBy = (from, to, tag) => M.load(AR_REL, anchored(read(AR_REL), from, to, tag), tag);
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

/** one hub: two accounts (Work, Home; `third`: one more), a pool of them, the real engine and the real core over one map of live sessions.
 *  `refuse` = the hub's one send says no (server.js sendToSession: nothing written) · `holders` = the real holder record too (src/server/conversation-holders.js): a move's line is kept on its row */
function world({ eng: EM = ENG, ar: AM = AR, settings = {}, mode = 'allow', holders = false, third = false, refuse = false, paceMs = 5 } = {}) {
  const root = scratchDir('goeson-w' + (++seq)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const w = { root, dataDir, sessions: new Map(), sent: [], refused: [], said: [], told: [], notices: [], charged: [], calls: [], journal: [], moves: [], items: [], ends: [], marks: [], road: null, answer: null, during: null };
  console.log = console.warn = (...a) => { w.journal.push(a.join(' ')); };
  w.am = new AccountManager({ dataDir });
  const login = (name) => { const a = w.am.createHomeSubscription('antigravity', { name }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); w.am.finalizeHomeSubscription(a.id); return a.id; };
  w.LEFT = login('Work'); w.LAND = login('Home'); if (third) w.NEXT = login('Third');
  for (const [id, used] of [[w.LEFT, 70], [w.LAND, 20], ...(third ? [[w.NEXT, 30]] : [])]) UW.writeCacheObject({ cacheDir, key: id, obj: { backend: 'antigravity', source: 'cli-usage' }, set: QM.makeLimitSet({ identity: id, fetchedAt: READ_AT, source: 'cli-usage', limits: [limit(used)] }), measuredAt: READ_AT, source: 'cli-usage', backend: 'antigravity' });
  w.P = w.am.createPool({ name: 'Team', backend: 'antigravity' }).id;
  if (mode === 'allow') w.am.updatePool(w.P, { boundMove: 'allow' });
  w.CH = holders ? CHS.create({ dataDir, writer: null, log: { log() { }, warn() { } } }) : null;
  const serverSetting = (k) => settings[k];
  /** the mover's stand-in: the run ends (its values noted, as the hub's one end does), the conversation stands on `to`, its holder row says so. A person's
   *  press ends the run as that person's (`w.ends`, as the hub's one end notes it), and the answer hands on the moment that end was over (never in its
   *  text). `w.during` = what else happens before the files stand there */
  w.move = async (o) => {
    w.moves.push(o);
    const found = [...w.sessions].find(([, s]) => s.backendSessionId === o.id);
    const from = found ? found[1]._accountId : w.LEFT, by = o.by || {};
    if (w.CH) await w.CH.beginMove('antigravity', o.id, { from, to: o.to, ...(by.kind === 'pool' ? { pool: { restartOn: o.to, sid: by.sid, pid: by.pid, until: by.until } } : {}) });
    if (found) { OPS.noteRun(w.sessions, found[0], found[1]); w.sessions.delete(found[0]); }
    if (by.kind !== 'pool') w.ends.push({ at: Date.now(), by: { kind: 'human' } });
    const endedAt = Date.now(); await tick(5);   // the end first, the files after it
    if (w.during) w.during();
    if (w.CH) await w.CH.land('antigravity', o.id, {});
    return w.answer ? w.answer(o) : Object.defineProperty({ ok: true, code: 'moved', live: true, restartOn: o.to, from, to: o.to }, 'endedAt', { value: endedAt, enumerable: false });
  };
  let ar = null;
  w.eng = EM.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: w.sessions, wss: { clients: new Set() }, WS_OPEN: 1,
    broadcastToSession() { }, serverNotice: (key, text) => { w.notices.push(text); }, serverSetting, getAccounts: () => w.am, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { },
    adapterRegistry: registry, getAutoResume: () => ar, getQuotaProbe: () => null, getSessionMetaStore: () => null, conversationHolders: () => w.CH, conversationMove: () => ({ move: (o) => w.move(o) }), getRestartRoad: () => w.road,
    getUserTodos: () => ({ add: (key, o) => { const it = { id: 'td' + (w.items.length + 1), key, ...o }; w.items.push(it); return it; }, setStatus: (id, status, by) => { const it = w.items.find((x) => x.id === id); if (it) Object.assign(it, { status, by }); }, openItems: () => [], onStatus() { }, idsWhere: () => [] }),
    offerTiming: { paceMs, gateWaitMs: 2000, floorMs: 0, pollMs: 2 },
  });
  const SG = w.eng.spendGuard, note0 = SG.note;
  SG.note = (o) => { w.charged.push(`${o.reason} on ${o.identity && o.identity.key === w.LAND ? 'Home' : 'another'}`); return note0.call(SG, o); };   // counted for real, and read here
  const core = AM.create({   // as server.js wires it; the send is the one stand-in
    dataDir, activeSessions: w.sessions, serverSetting, beforeFire: (id, s, o) => w.eng.beforeAutoResumeFire(id, s, o), noteDelivered: (id, sent, why) => { const r = w.eng.markProofDelivered(id, sent, why), s = w.sessions.get(id), row = w.CH && s ? w.CH.rowOf('antigravity', s.backendSessionId) : null; if (row) w.marks.push({ sent, fed: row.fed === row.at, owed: !!row.owed }); return r; }, fireIdentity: (id, s) => w.eng.fireIdentityFor(s), modelOf: (id, s) => w.eng.sessionModelFor(s),
    authorizeSpend: (id, s, identity, o) => SG.authorize({ reason: 'auto-resume', session: s, sessionId: id, sessionName: s && s.name, identity, hold: !!(o && o.hold) }), noteSpend: (id, s, identity, hold) => SG.note({ reason: 'auto-resume', session: s, identity, hold }), releaseSpend: (id, s, hold) => SG.release({ hold }),
    broadcast() { }, notify: (id, s, text) => { w.told.push(text); }, log: (...a) => { w.journal.push(a.join(' ')); },
    sendToSession: (id, s, text, carried) => { if (refuse) { w.refused.push(id); return false; } s._isStreaming = true; w.sent.push({ id, text, note: (carried && carried.note) || null }); return true; },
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
  /** its turn meets the limit: opened a minute ago, the wall named on the stream, ended in the error (`on` = where the pool will move it) */
  w.walled = (c, { ended = 'error', person = false, asked = 0, kept = true, turnEnd = false, on = w.LAND } = {}) => {
    const opened = Date.now() - 60e3;
    if (kept) w.transcript(c.cid, on, [step(0, 'USER_INPUT', opened - 600e3, 'an earlier question'), step(1, 'PLANNER_RESPONSE', opened - 590e3, 'an earlier answer'), ...(asked === null ? [] : [step(2, 'USER_INPUT', opened + asked, 'the message the limit stopped')])]);
    Object.assign(c.s, { _isStreaming: true, _turnOpenedAt: opened, _turnOpenSaidAt: opened });
    w.eng.noteBoundWall(c.s, { limitId: G, resetsAtMs: Date.now() + 3600e3 });
    Object.assign(c.s, { _isStreaming: false, _promptStopReason: ended, _turnPersonStop: person });
    if (turnEnd) { w.eng.noteTurnEnd(c.s); return null; }
    return w.eng.boundAtTurnEnd(c.s);
  };
  w.answered = async (n = 1) => { const all = await until(() => w.sent.length + w.said.length >= n && w.eng._offerIdle(), 4000); await w.ar.whenSettled(); await tick(20); return all; };   // sent, or its line said — then a moment for a second one
  w.why = (word) => w.journal.some((l) => l.includes(`(${word})`));
  w.unasked = (why) => w.journal.some((l) => l.includes(`the continue after its move is not sent (${why})`));
  return w;
}
const told = (c) => c.client.sent.find((m) => m.type === 'pool-bound-moved') || null;
/** its continue is on its way: the queue has asked it, the core's gate and record are still out */
const underWay = async (s) => { for (let i = 0; i < 500 && !s._arFiring; i++) await null; };
/** the whole way with a page open: the wall, the pool's own move, the page's word, the restarted run (`run` = what is different about it) */
async function moved({ turn = {}, first = {}, run = {}, then = null, restart = true, late = 0, ...opts } = {}) {
  const w = world(opts), c = w.conv(first);
  const d = w.walled(c, turn);
  if (d && d.done) await d.done;
  const msg = told(c);
  const out = { w, c, msg, key: (msg && msg.goesOn) || null };
  if (!restart) return out;
  const r = out.r = w.conv({ cid: c.cid, account: w.LAND, ...(out.key ? { _goOnKey: out.key } : {}), ...run });
  const clock = Date.now; if (late) Date.now = () => clock() + late;   // `late` = how long after the move it came back
  try { w.eng.feedOwedLine(r.s); } finally { Date.now = clock; }   // the consumer's word as the new run names its conversation (src/server/stdout/acp-events.js)
  if (then) { await underWay(r.s); then(w, r); }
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
  const LINES = { 'not-moved': "  if (moved !== true || live !== true) return no('not-moved');\n", 'switched-off': "  if (enabled !== true) return no('switched-off');\n", 'stop-not-known': "  if (!stop || !(Number(stop.at) > 0) || !(Number(stop.since) > 0)) return no('stop-not-known');\n",
    'person-stop': "  if (stop.person === true) return no('person-stop');\n", 'not-stopped-by-it': "  if (stop.failed !== true) return no('not-stopped-by-it');\n", 'later-turn': "  if (Number(openedAt) > Number(stop.at)) return no('later-turn');\n" };
  for (const [why, line] of Object.entries(LINES)) {
    const [name, o] = LESS.filter((x) => x[2] === why).pop(), R = M.load('src/account-pool-auto.js', anchored(src, line, '', why), 'verdict-' + why);
    ok(v(R, o).go === true, `RED, a verdict without that line (${why}): ${name}, and it goes on`, v(R, o));
  }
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
  // a read that never answers (a folder on a slow disk): the move's word to the page waits for it five seconds at most, then goes without a continue. `ms` = how long this leg looks, from the read's own start
  const silent = async (EM, ms) => { const kept = BF.stopReached, asked = new Promise((go) => { BF.stopReached = () => { go(); return new Promise(() => { }); }; }); try { return await Promise.race([moved({ eng: EM }), asked.then(() => tick(ms)).then(() => null)]); } finally { BF.stopReached = kept; } };
  const b = await silent(engBy('GO_ON_PROOF_MS = 5000', 'GO_ON_PROOF_MS = 40', 'proof-bound'), 1500);   // the bound itself, in this leg's own time
  ok(!!b && !!b.msg && b.key === null && none(b) && b.w.why('transcript-not-read'), 'a read of the transcript that never answers: the page is told at the bound, nothing sent, the line said', b && facts(b));
  ok(await silent(engBy('done(null), GO_ON_PROOF_MS)', 'done(null), 3600e3)', 'proof-unbound'), 200) === null, 'RED, a proof waited for without its bound: five times as long after the read began, the page is told nothing');
}

say('— ④ THE RESTARTED RUN, AND A PERSON WHO COMES FIRST');
{
  const RUNS = [['a person\'s own Resume (no key)', { run: { _goOnKey: null } }, 'another start of it came first'], ['another key', { run: { _goOnKey: 'f'.repeat(24) } }, 'another start of it came first'], ['it came back on another account', { run: { account: null } }, 'it runs on another account'],
    ['a turn of its own is running', { run: { _isStreaming: true } }, 'a turn of its own began'], ['a person pressed Stop in it', { run: { _turnPersonStop: true } }, 'a person pressed Stop']];
  for (const [name, o, why] of RUNS) {
    const x = await moved(o);
    ok(!!x.key && none(x) && x.w.unasked(why), `${name}: nothing sent, the line said`, { ...facts(x), journal: x.w.journal.slice(-3) });
  }
  // the run's own three facts, asked before anything is queued: a copy that asks none of them hands each case to the queue's looks
  const unlooked = engBy("\n    : String(session._accountId || '') !== g.to ? 'it runs on another account'\n      : session._isStreaming || session._turnOpenedAt ? 'a turn of its own began'\n        : session._turnPersonStop === true ? 'a person pressed Stop' : null;", ' : null;', 'run-unlooked');
  for (const [name, o, why] of RUNS.slice(2)) {
    const x = await moved({ eng: unlooked, ...o });
    ok(!!x.key && !x.w.unasked(why), `RED, a take that does not look at the run: ${name}, and its continue is queued all the same`, { ...facts(x), journal: x.w.journal.slice(-3) });
  }
  const typed = await moved({ then: (w, r) => { r.s._isStreaming = true; } });
  ok(none(typed), 'a person\'s message goes out while the continue is being judged: it takes its place', facts(typed));
  const off = await moved({ then: (w, r) => { w.ar.setEnabled(r.id, false); } });
  ok(none(off), 'the switch is turned off at that moment: nothing sent', facts(off));
  const anyStart = engBy("!session._goOnKey || session._goOnKey !== g.key ? 'another start of it came first'", "false ? ''", 'any-start');
  const r = await moved({ eng: anyStart, run: { _goOnKey: null } });
  ok(r.w.sent.length === 1, 'RED, an engine that asks no key: a person\'s own Resume gets a billed continue', facts(r));
  const MIN = 60e3, old = await moved({ late: 6 * MIN }), slow = await moved({ late: 4 * MIN });
  ok(none(old) && old.w.why('its move is minutes old') && one(slow), 'it came back six minutes after its move: nothing sent, the line said; after four: it goes on', { old: facts(old), slow: facts(slow), journal: old.w.journal.slice(-3) });
  const ageless = await moved({ late: 6 * MIN, eng: engBy("Date.now() - g.at > GO_ON_OWED_MS ? 'its move is minutes old' : ", '', 'ageless') });
  ok(one(ageless), 'RED, an engine whose owed continue has no age: it is sent into a conversation somebody opens later', facts(ageless));
  // THE CORE's LAST LOOK, right before the delivery (its gate has answered, its record is on disk)
  const LAST = [['a person pressed Stop meanwhile', (w, x) => { x.s._turnPersonStop = true; }, 'person-stop', "            if (inMemoryOnly(a2) && session._turnPersonStop === true) return 'person-stop';"], ['it is being moved again', (w, x) => { x.s._moveHold = { to: w.LEFT }; }, 'being-moved', "            if (session._moveHold) return 'being-moved';"]];
  for (const [name, then, why, line] of LAST) {
    const x = await moved({ then }), red = await moved({ then, ar: arBy(line, '', 'last-look-' + why) });
    ok(none(x) && x.w.why(why), `${name}, the continue already on its way: nothing sent, nothing counted, the line said`, { ...facts(x), journal: x.w.journal.slice(-3) });
    ok(red.w.sent.length === 1, `RED, a core without that look (${why}): it is sent`, facts(red));
  }
  // THE HUB's ONE SEND SAYS NO (server.js sendToSession: nothing was written). That no is this continue's end (主开发 r15454 (1)): its wait is in
  // memory only and the clock never asks it (⑨), and a try again by itself would be a second road for a turn nobody typed. The person is told
  const NO_SEND = { refuse: true, settings: { 'spend.unattendedPerIdentityHour': 2 } };   // the move's own restart took one of the two; this continue held the other
  const after = ({ w: x, r: c }) => ({ asked: x.refused.length, armed: x.ar.statusFor(c.id).armed, room: x.eng.spendGuard.authorize({ reason: 'auto-resume', session: c.s, sessionId: c.id, identity: x.eng.fireIdentityFor(c.s), hold: false }).ok, later: x.ar.tick(Date.now() + 3600e3) });
  const no = await moved(NO_SEND), a = after(no);
  ok(!!no.key && none(no) && a.asked === 1 && a.armed === false && a.later === 0, 'the send is refused: asked once, the line said once, nothing stays armed, nothing counted', { ...facts(no), ...a });
  ok(a.room === true, '…and the place it held in the hourly limit is free again', a);
  const waits = await moved({ ...NO_SEND, eng: engBy("    try { ar.noteRecovered(id, 'the continue after its move was not sent', { worked: false }); } catch { }\n", '', 'still-armed') }), b = after(waits);
  ok(b.asked === 1 && b.armed === true, 'RED, an engine that leaves the wait after the no: the conversation still says that it goes on by itself, and nothing ever asks it', { ...facts(waits), ...b });
  const kept = after(await moved({ ...NO_SEND, ar: arBy('(will retry)`); giveBack(); putBack(', '(will retry)`); putBack(', 'place-kept') }));
  ok(kept.asked === 1 && kept.room === false, 'RED, a core that keeps the place after the no: the hourly limit is full with a turn that never ran', kept);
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
  const pure = M.write(PURE_IR, anchored(read(PURE_IR), "(pool && it.own === true) || goOn ? ['account'] : []", "(pool && it.own === true) ? ['account'] : []", 'the account is not stated'), 'reopen-unstated');
  const r = await byHub({ irs: M.load(IR_REL, anchored(read(IR_REL), "require('../inbox-reopen.js')", `require(${J(pure)})`, 'the server half over it'), 'reopen-unstated-hub') });
  ok(r.account === 'Work' && r.w.sent.length === 0, 'RED, a reopen that does not state the account: it comes back on the one it left, and nothing is sent', seen(r));

  // WHAT KEEPS THE HUB FROM STARTING IT: nothing is sent, what the move owed is forgotten, and whoever opens it next is told «nothing was sent»
  const PERSON = { by: { kind: 'human' } }, ENDED = { personEnded: async () => PERSON }, LATE = { personEnded: async (s, id, at, x) => (x && x.keep === false ? PERSON : null), reopen: async () => ({ ok: true, sessionId: 'sg-late' }) };
  const AGAIN = (w, c, o) => ({ line: { submit: ({ payload }) => { w.conv({ cid: c.cid, account: w.LAND }); o.runs.push(payload.run()); return { ok: true }; } } });
  const NOT = [['the hub has no road to start it by', { road: null }, 'no-road', 0], ['it runs on another machine', { first: { host: 'h-1' } }, 'remote', 0], ['a person ended it meanwhile', { road: ENDED }, 'a person ended it', 0], ['it runs again already', { road: AGAIN }, 'it runs again already', 0],
    ['the start is refused', { road: { reopen: async () => ({ ok: false, code: 'not-here' }) } }, 'not-here', 1], ['the start throws', { road: { reopen: async () => { throw new Error('no such folder'); } } }, 'no such folder', 1],
    ['the line of starts refuses it', { road: { line: { submit: () => ({ ok: false, code: 'line-full' }) } } }, 'line-full', 0], ['another start of it is in that line', { road: { line: { submit: () => ({ ok: true, joined: true }) } } }, 'another resume of it is in line', 0],
    ['a person ended it while it was being started', { road: LATE }, 'a person ended it while it was being started', 1]];
  const TOLD = NOT.filter((x) => ['not-here', 'no such folder'].includes(x[2])).map((x) => x[1]);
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
  const bound = (src) => loadLifecycle(anchored(src, "accountBound, landedAway } from './agent-meta.js';", "landedAway } from './agent-meta.js';\nconst accountBound = () => true;", 'a harness whose conversation lives in one account'), PARTS);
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
  AUR.create({ app: { get: on('GET'), post: on('POST'), put: on('PUT'), delete: on('DELETE'), patch: on('PATCH'), use() { }, locals: {} }, rootDir: scratchDir('goeson-r' + (++seq)), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions, auth: { enabled: false }, engine: w.eng,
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

say('— ⑫ THE LINE AND THE CONTINUE ARE NEVER BOTH SAID');
{
  const AE = need('src/server/stdout/acp-events.js');
  /** the restarted run read by the REAL reader. The agy wrapper names its conversation twice: as it loads it, and once more when its CLI confirmed it */
  const twice = async (EM) => {
    const g = await moved({ eng: EM, holders: true, restart: false }), { w, c } = g, r = g.r = w.conv({ cid: c.cid, account: w.LAND, _goOnKey: g.key });
    let feed = null;
    AE.create({ engine: { noteTurnEnd() { }, feedOwedLine: (s) => w.eng.feedOwedLine(s) }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
      .attach(r.s, r.id, { onData: (f) => { feed = f; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    const rec = (how) => J({ type: 'acp', kind: 'session', sessionId: c.cid, how, ts: new Date().toISOString() }) + '\r\n';
    feed(rec('load') + rec('confirmed'));
    await w.answered();
    feed(rec('confirmed')); await tick(20);   // and again after it went out (a hub restart replays the record)
    return g;
  };
  const g = await twice(ENG);
  ok(one(g), 'the run names its conversation twice while its continue waits, and once after: one continue, and «nothing was sent» is never said', { ...facts(g), said: g.w.said });
  const r = await twice(engBy('  if (_goOnOut.has(session._webuiId)) return;', '', 'named-twice'));
  ok(r.w.sent.length === 1 && r.w.said.length === 1 && r.w.said[0].text === LINE, 'RED, an engine that does not ask whether a continue is out: the chat says nothing was sent, and the continue goes', { ...facts(r), said: r.w.said });

  // …and the mark that did not land (a full disk): the run names itself once more after the continue went out, and is not told «nothing was sent»
  const UNMARKED = ['g.sent = true; try { g.mark(); } catch { }', 'g.sent = true;'], kept = await twice(engBy(...UNMARKED, 'sent-kept'));
  ok(one(kept), 'the line\'s mark did not land: the run it was sent to still never hears «nothing was sent»', { ...facts(kept), said: kept.w.said });
  const lostMark = await twice(M.load(ENG_REL, anchored(anchored(engText, ...UNMARKED, 'the mark that does not land'), "    if (out.sent) return;   // its line", "    _goOnOut.delete(id);\n    if (out.sent) return;   // its line", 'its entry goes first'), 'sent-forgotten'));   // stale-pins: kept — the red copy's own text
  ok(lostMark.w.sent.length === 1 && lostMark.w.said.length === 1 && lostMark.w.said[0].text === LINE, 'RED, an engine that forgets the run once its continue was sent: it says nothing was sent beside the continue', { ...facts(lostMark), said: lostMark.w.said });

  // THE HOLDER ROW: its line is marked said at the delivery's own reply, so a hub stopped right after it says nothing at the next start
  const next = async (EM) => { const x = await moved({ eng: EM, holders: true }), n = x.w.conv({ cid: x.c.cid, account: x.w.LAND }); x.w.eng.feedOwedLine(n.s); await tick(20); return { ...x, marks: x.w.marks, after: x.w.said.length }; };
  const m = await next(ENG);
  ok(m.w.sent.length === 1 && J(m.marks) === J([{ sent: true, fed: true, owed: false }]) && m.after === 0, 'its line on the holder row is marked at the delivery\'s reply; the next start says nothing', { marks: m.marks, after: m.after });
  const late = await next(engBy('g.sent = true; try { g.mark(); } catch { }', 'g.sent = true;', 'unmarked'));
  ok(late.w.sent.length === 1 && late.marks.length === 1 && late.marks[0].fed === false && late.after === 1, 'RED, a delivery that marks nothing: the next start says «nothing was sent» of a move that went on', { marks: late.marks, after: late.after });
}

say('— ⑬ ASKED AGAIN AT ITS TURN IN THE QUEUE');
{
  /** two conversations moved together: the first one's continue holds the queue while `change` happens to the second's */
  const second = async (change, opts = {}) => {
    const w = world({ paceMs: 60, ...opts }), cs = [w.conv(), w.conv()];
    await Promise.all(cs.map((c) => { const d = w.walled(c); return d && d.done; }));
    const runs = cs.map((c) => w.conv({ cid: c.cid, account: w.LAND, _goOnKey: (told(c) || {}).goesOn })), nameOf = (x) => (x.id === runs[0].id ? 'first' : 'second');
    for (const r of runs) w.eng.feedOwedLine(r.s);
    await underWay(runs[0].s); for (let i = 0; i < 20; i++) await null;   // the first one's continue is out, the second one's waits behind it
    change(w, runs[1].s);
    await w.answered(2);
    return { w, sent: w.sent.map(nameOf), said: w.said.map(nameOf), journal: w.journal.slice(-5) };
  };
  const DOORS = [['a person pressed Stop in it', (w, s) => { s._turnPersonStop = true; }, 'a person pressed Stop', "q.cause === 'bound-move' && s._turnPersonStop === true ? 'a person pressed Stop' : ", "            if (inMemoryOnly(a2) && session._turnPersonStop === true) return 'person-stop';"],
    ['it is being moved to another account', (w, s) => { s._moveHold = { to: w.LEFT }; }, 'it is being moved to another account', "s._moveHold ? 'it is being moved to another account' : ", "            if (session._moveHold) return 'being-moved';"]];
  for (const [name, change, why, atQueue, atCore] of DOORS) {
    const g = await second(change), tag = why.includes('Stop') ? 'stop' : 'hold';
    ok(J(g.sent) === J(['first']) && J(g.said) === J(['second']) && g.w.why(why), `${name} while its continue waits its turn: dropped at its turn, the line said`, { sent: g.sent, said: g.said, journal: g.journal });
    const r = await second(change, { eng: engBy(atQueue, '', 'queue-' + tag), ar: arBy(atCore, '', 'core-' + tag) });
    ok(J(r.sent) === J(['first', 'second']), `RED, neither the queue nor the core looks (${tag}): it is sent`, { sent: r.sent, said: r.said, journal: r.journal });
  }
  // A READING of the account they landed on is filed meanwhile: a waiting conversation is offered it, but this continue stays what it is
  const reading = (w) => { const at = Date.now(); UW.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: w.LAND, obj: { backend: 'antigravity', source: 'cli-usage' }, measuredAt: at, source: 'cli-usage', backend: 'antigravity',
    set: QM.makeLimitSet({ identity: w.LAND, fetchedAt: at, source: 'cli-usage', limits: [QM.makeLimit({ limitId: 'plan', scope: 'plan', source: 'cli-usage', fetchedAt: at, windows: [QM.makeWindow({ kind: '7d', usedPct: 20, resetsAt: NOW + 3 * 86400, measuredAt: at })] })] }) }); };
  const g = await second(reading), r = await second(reading, { eng: engBy("    if (q && q.cause === 'bound-move') continue;", '', 'offered') });
  ok(J(g.sent) === J(['first', 'second']) && g.said.length === 0, 'a reading of its account is filed while it waits its turn: it goes on, as itself', { sent: g.sent, said: g.said, journal: g.journal });
  ok(J(r.sent) === J(['first']) && J(r.said) === J(['second']), 'RED, a queue that turns it into that reading\'s offer: nothing is sent', { sent: r.sent, said: r.said, journal: r.journal });
}

say('— ⑭ THE NEXT ACCOUNT MEETS ITS LIMIT TOO');
{
  const chain = async (EM) => {
    const g = await moved({ eng: EM, third: true }), { w, r } = g;   // Work → Home, and it went on there
    const d2 = w.walled(r, { on: w.NEXT }); if (d2 && d2.done) await d2.done;
    const msg = told(r) || {}, r2 = w.conv({ cid: g.c.cid, account: String(msg.restartOn || ''), _goOnKey: msg.goesOn });
    w.eng.feedOwedLine(r2.s); await w.answered(2);
    const d3 = w.walled(r2);   // and the third one's
    if (d3 && d3.done) await d3.done;
    return { ...g, r2, d3, to: w.moves.map((m) => (m.to === w.LAND ? 'Home' : m.to === w.NEXT ? 'Third' : 'Work')) };
  };
  const g = await chain(ENG), w = g.w;
  ok(J(g.to) === J(['Home', 'Third']) && J(w.sent.map((x) => x.id)) === J([g.r.id, g.r2.id]) && w.said.length === 0, 'the continue meets the next account\'s limit: a second stop, moved on once more, one more continue there', { to: g.to, sent: w.sent.map((x) => x.id), said: w.said, journal: w.journal.slice(-5) });
  ok(J(w.charged) === J(['pool-restart on Home', 'auto-resume on Home', 'pool-restart on another', 'auto-resume on another']), 'each move and each continue is counted by the hourly limit', w.charged);
  ok(g.d3 === null && w.moves.length === 2 && w.sent.length === 2, 'the third limit: no account is left that it has not met, so it stays, and nothing more is sent', { d3: g.d3 && g.d3.by, moves: w.moves.length });
  const r = await chain(engBy('left: boundLeftOf(key, nowSec), pinned: false, from: b.from, nowSec });\n  if (!d || !d.member)', 'left: [], pinned: false, from: b.from, nowSec });\n  if (!d || !d.member)', 'left-forgotten'));
  ok(r.w.moves.length === 3 && r.to[2] !== 'Third', 'RED, a pool that forgets the accounts it left: the third limit moves it back to one of them, and it would go round', { to: r.to });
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
  const f = path.join(scratchDir('goeson-page' + (++seq)), 'module.mjs'); fs.writeFileSync(f, out.outputFiles[0].text);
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
{ const end = Date.now(); print(`  NOTE legs (ms): ${LEGS.map(([n, at], i) => `${n} ${(LEGS[i + 1] ? LEGS[i + 1][1] : end) - at}`).join(' · ')}`); }
report();
