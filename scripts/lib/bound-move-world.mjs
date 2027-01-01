// bound-move-world.mjs — ONE HUB WHOSE POOL MOVES AN ANTIGRAVITY CONVERSATION AT ITS LIMIT, for the two suites that ask whether it goes on by itself
// (主开发 r15151 / r15169 / r15180, lane bl-scratch): scripts/test-bound-move-goes-on.mjs (the engine and the core: legs ①–⑤, ⑨, ⑩, ⑫–⑭) and
// scripts/test-bound-move-doors.mjs (every door it comes back by: ⑥–⑧, ⑪, ⑮). The legs are numbered over both. One suite stood over ten seconds.
// All in one process, nothing spawned: the REAL engine (src/server/usage-pool-engine.js: the wall, the move, the queue, the gate, the spend guard), the
// REAL core (src/server/auto-resume.js, wired as server.js wires it), a REAL accounts store with two signed-in accounts and a pool of them, transcripts
// as agy keeps them in each account's own folder. Stood in: the mover (it answers where the conversation landed and ends the run;
// scripts/test-agy-move-chrome.mjs has the real one), the pages' sockets, and the send (it records). NOT a test-*.mjs: the tier census would demand a tier.
import { scratchDir, scratchHome } from '../scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { REPO, J } from '../layout-dup-world.mjs';
import { runWorld } from '../live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export { REPO, J };
const LEGS = [], print = console.log.bind(console);   // the suite's own lines; the hub's journal is kept apart (read by its code words)
export const cry = console.error.bind(console);
export const say = (l) => { if (/^— ./.test(l)) LEGS.push([l.slice(2, 3), Date.now()]); print(l); };
/** each leg's own time, said in ONE «NOTE legs» line at the end (the gate's TAILS keep it) */
export const legTimes = () => { const end = Date.now(); print(`  NOTE legs (ms): ${LEGS.map(([n, at], i) => `${n} ${(LEGS[i + 1] ? LEGS[i + 1][1] : end) - at}`).join(' · ')}`); };
export const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
export const need = (f) => require(path.join(REPO, f));
process.env.HOME = scratchHome('goeson-home');   // the person's own folders are never read
const { AccountManager } = need('src/accounts.js');
require('./accounts-landed.cjs').waitEverySave(AccountManager);
export const AGY = need('src/harnesses/antigravity.js'), QM = need('src/quota-model.js'), UW = need('src/usage-cache-write.js');
const AW = need('src/harnesses/antigravity-wall.js'), AS = need('src/agy-store.js'), OPS = need('src/server/conversation-ops.js'), CHS = need('src/server/conversation-holders.js');
export const ENG_REL = 'src/server/usage-pool-engine.js', AR_REL = 'src/server/auto-resume.js', ENG = need(ENG_REL), AR = need(AR_REL);
export const { CWD, registry, creator, wsDoor, page: pageIn } = runWorld('goeson');
/** WHICH ACCOUNT'S FOLDER HAS A CONVERSATION'S FILE: the real lookup asks this hub's own accounts (src/agy-discover.js holdersOf), and these worlds have theirs. A conversation of a world stands in its account's, and the mover carries it on.
 *  `HELD.asked = false`: a program with no such lookup */
export const HELD = Object.assign(new Map(), { asked: true });
need('src/harnesses/index.js').get('antigravity').store.holders = async (id) => (HELD.asked ? { holders: HELD.has(id) ? [HELD.get(id)] : [], unread: [] } : null);
export const tick = (ms) => new Promise((r) => setTimeout(r, ms));
/** looks every two milliseconds: a suite over this world waits for a continue about a hundred times */
export const until = async (fn, ms = 6000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (fn()) return true; await tick(2); } return !!fn(); };

export const G = AW.GEMINI_GROUP, MODEL = 'gemini-4-argon-high', CLI = path.join('.gemini', 'antigravity-cli');
export const NOW = Math.floor(Date.now() / 1000), READ_AT = (NOW - 3 * 3600) * 1000;   // the readings hang on the run's own clock
export const LINE = 'Moved to Home after reaching its limit on Work. It is ready there; nothing was sent.';
const limit = (used) => QM.makeLimit({ limitId: G, name: G, scope: 'model', source: 'cli-usage', fetchedAt: READ_AT, windows: [QM.makeWindow({ kind: '7d', usedPct: used, resetsAt: NOW + 3 * 86400, measuredAt: READ_AT })] });
let seq = 0;
export const nth = () => ++seq;   // one count for every folder and id of a run
export const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
export const step = (i, type, at, content) => JSON.stringify({ step_index: i, source: type === 'USER_INPUT' ? 'USER' : 'MODEL', type, status: 'DONE', created_at: new Date(Math.floor(at / 1000) * 1000).toISOString(), content });   // agy keeps whole seconds

/** one hub: two accounts (Work, Home; `third`: one more), a pool of them, the real engine and the real core over one map of live sessions.
 *  `lookMs` = the pause between two looks at a line that is owed while its continue is held (the engine's own is half a second)
 *  `refuse` = the hub's one send says no (server.js sendToSession: nothing written) · `holders` = the real holder record too (src/server/conversation-holders.js): a move's line is kept on its row */
export function world({ eng: EM = ENG, ar: AM = AR, settings = {}, mode = 'allow', holders = false, third = false, refuse = false, paceMs = 5, lookMs = undefined } = {}) {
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
    if (w.during) w.during(); HELD.set(o.id, o.to);
    if (w.CH) await w.CH.land('antigravity', o.id, {});
    return w.answer ? w.answer(o) : Object.defineProperty({ ok: true, code: 'moved', live: true, restartOn: o.to, from, to: o.to }, 'endedAt', { value: endedAt, enumerable: false });
  };
  let ar = null;
  w.eng = EM.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: w.sessions, wss: { clients: new Set() }, WS_OPEN: 1,
    broadcastToSession() { }, serverNotice: (key, text) => { w.notices.push(text); }, serverSetting, getAccounts: () => w.am, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { },
    adapterRegistry: registry, getAutoResume: () => ar, getQuotaProbe: () => null, getSessionMetaStore: () => null, conversationHolders: () => w.CH, conversationMove: () => ({ move: (o) => w.move(o) }), getRestartRoad: () => w.road,
    getUserTodos: () => ({ add: (key, o) => { const it = { id: 'td' + (w.items.length + 1), key, ...o }; w.items.push(it); return it; }, setStatus: (id, status, by) => { const it = w.items.find((x) => x.id === id); if (it) Object.assign(it, { status, by }); }, openItems: () => [], onStatus() { }, idsWhere: () => [] }),
    offerTiming: { paceMs, gateWaitMs: 2000, floorMs: 0, pollMs: 2, lookMs },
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
    HELD.set(cid, account); const id = 'sg-' + (++seq), client = { readyState: 1, sent: [], send(m) { this.sent.push(JSON.parse(m)); } };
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
export const told = (c) => c.client.sent.find((m) => m.type === 'pool-bound-moved') || null;
/** its continue is on its way: the queue has asked it, the core's gate and record are still out */
export const underWay = async (s) => { for (let i = 0; i < 500 && !s._arFiring; i++) await null; };
/** the whole way with a page open: the wall, the pool's own move, the page's word, the restarted run (`run` = what is different about it) */
export async function moved({ turn = {}, first = {}, run = {}, then = null, restart = true, late = 0, ...opts } = {}) {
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
export const facts = (o) => ({ key: !!o.key, sent: o.w.sent.length, said: o.w.said.length, charged: o.w.charged });
export const one = (o) => !!o.key && o.w.sent.length === 1 && o.w.sent[0].id === o.r.id && o.w.said.length === 0;
export const none = (o) => o.w.sent.length === 0 && o.w.said.length === 1 && o.w.said[0].id === o.r.id && o.w.said[0].text === LINE && J(o.w.charged) === J(['pool-restart on Home']);
