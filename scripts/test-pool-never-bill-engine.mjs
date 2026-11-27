#!/usr/bin/env node
// B-87fd item (1), THE OWNER's SETTING (主开发 r5465 / r5472) — THE ENGINE's ROADS: the real AccountManager and the real pool engine over a
// temp data folder, every road where the engine reads the pool's setting asked with it (and without it, the release's own answer):
//   ① the setting's ONE reader (poolBillingOf): a record without the field reads «allow»; «never» reads «never»; a store that could not be
//     read answers «never» — the money side of a doubt (r5472 (a)), with its red (the same pool read: «allow»);
//   ② a START (poolChooserForModel → decideStart): on a default that bills, beside a walled ordinary member, it waits on that member;
//     with every member billing it is REFUSED by name (the store throws pool_waits: resolveForSpawn) — never the default that bills;
//   ②b the create's door (src/ws-create.js) hands that refusal to the page as its error frame, pool_waits (its source, pinned);
//   ③ THE DEFAULT PASS (maybePoolAutoSwitchForPool → decideDefault): the default on a member that bills is parked on the walled member;
//   ④ THE HOLD's ACT for a conversation that waits (holdRemoved, «waits»): its link parked on the walled member, the wait's own words;
//   ④b THE WAIT's ARM in the real auto-resume: the card's words, kept through the turn end it follows, its continue at the reset;
//   ⑤ THE DEFAULT's FALLBACK (fallbackDefaultTarget): never a member that bills;
//   ⑤b THE SIGN-IN FAILURE WALK (notePoolAuthFailure) by the setting's law (r5491 (A) and (B)): with no member that bills next, «never» and
//     a held store move as the release moves; with a member that bills next, neither moves onto it, and the words name it;
//   ⑥ the sealed orders and the auth-failure walk hand the setting (their source, pinned).
// Every account and token is made up; the world is a temp folder; nothing is spawned.
import { scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail === undefined ? '' : ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600))); } };
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const NOW = Date.now(), S = Math.floor(NOW / 1000);
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
// a reading: 5h and 7d utilization; `paying` = the producer's stated paid overage IN USE, dated now; `credits` = extra usage allowed, not in use
const reading = ({ u5 = 0.1, u7 = 0.4, paying = false, credits = false } = {}) => ({
  fetchedAt: NOW - 60e3, source: 'on-demand',
  fiveHour: { utilization: u5, resetsAt: S + 2 * 3600 }, sevenDay: { utilization: u7, resetsAt: S + 4 * 86400 }, scopedWeekly: [],
  ...(paying ? { overage: { inUse: true, asOf: NOW - 60e3, status: 'allowed' } } : credits ? { overage: { inUse: false, status: 'allowed' } } : {}),
});
const PAYING = { paying: true, u5: 0.1, u7: 0.4 }, WALLED = { u5: 0, u7: 0.99 }, LIVE = { u5: 0.1, u7: 0.4 };
const ENG_REL = 'src/server/usage-pool-engine.js';
const engMod = require(path.join(REPO, ENG_REL));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));

// THE WORLD: members D (the pool's default) and others, their readings; `billing` set on the pool record (absent = the field absent)
function world(scene, billing) {
  const root = scratchDir('pool-never-bill-engine'), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  const am = new AccountManager({ dataDir });
  const id = {};
  for (const tag of Object.keys(scene)) { id[tag] = am.createSubscription({ name: 'acct-' + tag.toLowerCase() }).id; fs.writeFileSync(path.join(am.subDir(id[tag]), '.credentials.json'), CREDS(id[tag]), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-never', members: Object.values(id) }).id;
  am.setPoolTarget(P, id.D); am.updatePool(P, { auto: true, hot: true });
  if (billing !== undefined) { const rec = am._state.accounts.find((x) => x.id === P); rec.billedLastResort = billing; }
  fs.mkdirSync(cacheDir, { recursive: true });
  for (const tag of Object.keys(scene)) fs.writeFileSync(path.join(cacheDir, id[tag] + '.json'), JSON.stringify(reading(scene[tag])));
  const notices = [];
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const autoResume = { armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null };
  const eng = engMod.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: new Map(), wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: (key, text) => notices.push({ key, text }), serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => autoResume, getQuotaProbe: () => null, getSessionMetaStore: () => null,
  });
  if (app.locals.usageEstimator) app.locals.usageEstimator.predictVerdict = () => ({ state: 'off', n: 0 });   // the raw readings: no estimate in the way
  const tagOf = (x) => (x && typeof x === 'object' ? x : Object.keys(id).find((k) => id[k] === x) || x);
  return { am, eng, P, id, tagOf, notices };
}
const OPUS = 'claude-opus-4-1';

// ① THE ONE READER
{ const w = world({ D: PAYING, O: WALLED });
  ck('① a pool record WITHOUT the field reads «allow» (the built behaviour stays the default)', w.eng.poolBillingOf(w.am.get(w.P)) === 'allow');
  const wn = world({ D: PAYING, O: WALLED }, 'never');
  ck('① a pool record set to «never» reads «never»', wn.eng.poolBillingOf(wn.am.get(wn.P)) === 'never');
  const wh = world({ D: PAYING, O: WALLED });
  wh.am.held = () => ({ code: 'torn bytes' });   // the accounts store HELD: its file could not be read
  ck('① (r5472 (a)) a pool whose record could NOT be read (the accounts store held) answers «never» — the money side of a doubt', wh.eng.poolBillingOf(wh.am.get(wh.P)) === 'never');
  wh.am.held = () => { throw new Error('the store answers nothing'); };
  ck('① …and a store that cannot even say whether it is held answers «never» too', wh.eng.poolBillingOf(wh.am.get(wh.P)) === 'never');
  ck('① RED: the same pool record READ, the field absent — «allow» (the reader is the store\'s state, not the record alone)', w.eng.poolBillingOf(wh.am.get(wh.P)) === 'allow'); }

// ② A START
{ const scene = { D: PAYING, O: WALLED };
  const wa = world(scene), wn = world(scene, 'never');
  const a = await quiet(() => wa.eng.poolChooserForModel(wa.P, { model: OPUS })), n = await quiet(() => wn.eng.poolChooserForModel(wn.P, { model: OPUS }));
  ck(`② a start on a default that bills, beside a walled ordinary member: with the setting absent it starts on the default (the built behaviour: → ${wa.tagOf(a)})`, wa.tagOf(a) === 'D', wa.tagOf(a));
  ck(`② …under «never» it waits on the walled member, never the default that bills (→ ${wn.tagOf(n)})`, wn.tagOf(n) === 'O', wn.tagOf(n));
  const n2 = await quiet(() => wn.eng.poolChooserForModel(wn.P, { model: undefined }));
  ck(`② …and a start with no family too (→ ${wn.tagOf(n2)})`, wn.tagOf(n2) === 'O', wn.tagOf(n2));
  const wh = world(scene); wh.am.held = () => ({ code: 'torn bytes' });
  const h = await quiet(() => wh.eng.poolChooserForModel(wh.P, { model: OPUS }));
  ck(`② (r5472 (a)) the store held, the field absent: the start answers as «never» (→ ${wh.tagOf(h)})`, wh.tagOf(h) === 'O', wh.tagOf(h)); }
{ const scene = { D: PAYING, Q: PAYING };   // every member bills
  const wn = world(scene, 'never');
  const r = await quiet(() => wn.eng.poolChooserForModel(wn.P, { model: OPUS }));
  ck('② every member bills, under «never»: the chooser REFUSES the start by name (pool_waits), with the way on (a pin, «Members & placement…»)', !!(r && r.refuse && r.refuse.code === 'pool_waits' && /Members & placement/.test(r.refuse.message) && /Pin it/.test(r.refuse.message)), r);
  let thrown = null;
  try { await quiet(() => wn.am.resolveForSpawn(wn.P, 'claude', { sessionKey: 'sess-never-1', chooseMember: (poolId) => wn.eng.poolChooserForModel(poolId, { model: OPUS }) })); } catch (e) { thrown = e; }
  ck(`② …the store throws it by name — never the default that bills (${thrown ? thrown.code : 'nothing thrown'})`, !!thrown && thrown.code === 'pool_waits', thrown && thrown.message);
  const wa = world(scene);
  let t2 = null; try { await quiet(() => wa.am.resolveForSpawn(wa.P, 'claude', { sessionKey: 'sess-allow-1', chooseMember: (poolId) => wa.eng.poolChooserForModel(poolId, { model: OPUS }) })); } catch (e) { t2 = e; }
  ck('② RED: with the setting absent the same start is made (the built behaviour bills: nothing refused)', !t2, t2 && t2.message); }

// ②b THE CREATE's DOOR: the store's refusal reaches the page as its own error frame, before the host rescue and the «deleted account» degrade
{ const W = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const at = W.indexOf("if (e && e.code === 'pool_waits') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'pool_waits'");
  const line = at < 0 ? '' : W.slice(at, W.indexOf('\n', at));
  ck('②b the create sends a start the pool refuses as its error frame pool_waits, with the store\'s words, and returns — before the host rescue and the «deleted account» degrade', at > 0 && /message: e\.message \}\)\); return; \}$/.test(line) && at < W.indexOf('let rescued = null;', at) && W.indexOf('let rescued = null;', at) > 0, line.slice(0, 200)); }

// ③ THE DEFAULT PASS
{ const scene = { D: PAYING, O: WALLED };
  const wa = world(scene), wn = world(scene, 'never');
  await quiet(async () => { await wa.eng.maybePoolAutoSwitchForPool(wa.P, { force: true }); await wn.eng.maybePoolAutoSwitchForPool(wn.P, { force: true }); });
  ck(`③ the default on a member that bills, the setting absent: it stays (→ ${wa.tagOf(wa.am.poolCurrent(wa.P))})`, wa.am.poolCurrent(wa.P) === wa.id.D);
  ck(`③ …under «never» the default is parked on the walled member: its followers meet a wall, never the bill (→ ${wn.tagOf(wn.am.poolCurrent(wn.P))})`, wn.am.poolCurrent(wn.P) === wn.id.O); }

// ④ THE HOLD's ACT for a conversation that waits
{ const wn = world({ D: PAYING, O: WALLED }, 'never');
  const s = { _webuiId: 'sess-wait-1', name: 'work', backend: 'claude', claudeSessionId: 'c-wait-1', _isStreaming: false, _turnState: 'idle' };
  const out = await quiet(() => wn.eng.holdRemoved(wn.P, 'sess-wait-1', s, wn.id.D, { to: null, reason: 'pool-waits', holdTo: wn.id.O }, Date.now(), 'waits'));
  const link = (() => { try { return wn.am.sessionPoolMember ? wn.am.sessionPoolMember(wn.P, 'sess-wait-1') : null; } catch { return null; } })();
  ck(`④ a conversation that waits is PARKED on the walled member (its own link: ${link ? wn.tagOf(link) : 'read by the act'}; the act: held ${out.held}, to ${wn.tagOf(out.to)})`, out.held === true && out.to === wn.id.O && (!link || link === wn.id.O), out);
  const said = wn.notices.find((x) => /waits/.test(x.key));
  ck('④ …its words say THIS POOL WAITS BY ITS OWN SETTING and name the door (r5472 (c)) — never «was removed from the pool»', !!said && /waits by its own setting/.test(said.text) && /Members & placement/.test(said.text) && !/removed from the pool/.test(said.text), said); }

// ④b THE WAIT's ARM in the REAL auto-resume (src/server/auto-resume.js, the three lines the wait added): its card's words; the arm KEPT
// through the turn end it follows (the wait arms at that turn's end, as a removed member's hold does); its continue at the reset with no
// wall's stop fact (never «outlived»). RED: the same arm with no cause is dropped by that turn end, and without it is outlived at the fire
{ const AR = require(path.join(REPO, 'src/server/auto-resume.js'));
  const cause = { kind: 'pool-waits', member: { id: 'm1', name: 'acct-d' }, holdTo: { id: 'm2', name: 'acct-o' } };
  const card = String(AR.armNoticeFor('the pool waits by its own setting (acct-d bills)', NOW + 3600e3, NOW, cause) || '');
  ck('④b the wait\'s card says the pool waits by its own setting and names the door that changes it (「成员与分配方式…」), never a usage limit', /按它自己的设置等待/.test(card) && /成员与分配方式/.test(card) && !/用量上限/.test(card), card);
  const arm = (c, { turnEnd = true } = {}) => {
    const sent = [], s = { mode: 'chat', backend: 'claude', pty: {}, _isStreaming: false, _stoppedBy: null }, sessions = new Map([['s1', s]]);
    const ar = AR.create({ dataDir: scratchDir('pool-never-bill-ar'), activeSessions: sessions, serverSetting: () => true, sendToSession: (id, s2, text) => { sent.push(text); return true; } });
    const resets = Date.now() + 10 * 60000;
    const armed = !!ar.armIfEnabled('s1', s, resets, 'the pool waits by its own setting (acct-d bills)', c ? { cause: c } : undefined);
    if (turnEnd) ar.noteRecovered('s1', 'turn completed normally');
    const kept = ar.armedIds().includes('s1');
    const n = ar.tick(resets + AR.GRACE_MS + 1);
    return { armed, kept, n, sent: sent.length };
  };
  const w = await quiet(async () => arm(cause)), r1 = await quiet(async () => arm(null)), r2 = await quiet(async () => arm(null, { turnEnd: false }));
  ck(`④b the wait's arm is KEPT through the turn end it follows, and its continue goes at the reset with no wall's stop fact (armed ${w.armed}, kept ${w.kept}, fired ${w.n})`, w.armed && w.kept && w.n === 1 && w.sent === 1, w);
  ck(`④b RED: the same arm with no cause is dropped by that turn end (kept ${r1.kept}, fired ${r1.n}), and without the turn end it is outlived at the fire (fired ${r2.n})`, r1.armed && !r1.kept && r1.n === 0 && r2.armed && r2.kept && r2.n === 0, { r1, r2 }); }

// ⑤ THE DEFAULT's FALLBACK
{ const scene = { D: LIVE, Q: PAYING, O: WALLED };
  const wa = world(scene), wn = world(scene, 'never');
  const fa = wa.eng.fallbackDefaultTarget(wa.P, wa.id.D), fn = wn.eng.fallbackDefaultTarget(wn.P, wn.id.D);
  ck(`⑤ the default's fallback beside a paying member that can serve and a walled ordinary one: the setting absent → ${wa.tagOf(fa)} (rule 3's order, the built behaviour)`, wa.tagOf(fa) === 'Q', wa.tagOf(fa));
  ck(`⑤ …under «never» → ${wn.tagOf(fn)}: never a member that bills`, wn.tagOf(fn) === 'O', wn.tagOf(fn)); }

// ⑤b THE SIGN-IN FAILURE WALK by the setting's law (r5491 (A) and (B)): the walk moves the failing member's conversation (here the pool's
// default) onto the first member that ranks, else the list's first member. With nothing that bills next, «never» and a HELD store move
// exactly as the release does and say nothing of the setting; with a member that bills next, neither moves onto it, and the words name it
{ const AUTH = { status: 403, message: 'API Error: 403 {"type":"error","error":{"type":"permission_error"}}' };
  const walk = async (scene, billing, held) => {
    const w = world(scene, billing);
    if (held) w.am.held = () => ({ code: 'torn bytes' });
    const s = { _webuiId: 'sess-auth-1', name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-auth-1' };
    await quiet(() => w.eng.notePoolAuthFailure(s, 'sess-auth-1', AUTH));
    const said = w.notices.find((x) => /pool-authfail-waits/.test(x.key)) || null;
    return { to: w.tagOf(w.am.poolCurrent(w.P)), said: said && said.text };
  };
  const free = { D: LIVE, O: WALLED };   // nothing bills: the walled ordinary member ranks nowhere, so it is the list's first member
  const ra = await walk(free), rn = await walk(free, 'never'), rh = await walk(free, undefined, true);
  ck(`⑤b no member that bills next: the release moves the failing default onto the walled ordinary member, the list's first (→ ${ra.to}); «never» (→ ${rn.to}) and a HELD store (→ ${rh.to}) move the same, and say nothing of the setting`, ra.to === 'O' && rn.to === 'O' && rh.to === 'O' && !rn.said && !rh.said, { ra, rn, rh });
  const bill = { D: LIVE, Q: PAYING };
  const ba = await walk(bill), bn = await walk(bill, 'never'), bh = await walk(bill, undefined, true);
  ck(`⑤b a member that bills next: the release moves onto it (→ ${ba.to}); «never» (→ ${bn.to}) and a HELD store (→ ${bh.to}) do not, and the words name the member that bills and the pool's own setting`, ba.to === 'Q' && bn.to === 'D' && bh.to === 'D' && !!bn.said && /the member it would move onto, acct-q, bills/.test(bn.said) && /waits by its own setting/.test(bn.said) && !!bh.said, { ba, bn, bh }); }

// ⑥ THE SOURCE: the sealed orders and the auth-failure walk hand the setting; every decision gets it through providerIn
{ const src = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
  const body = (fn) => { const i = src.indexOf(`\nasync function ${fn}(`) >= 0 ? src.indexOf(`\nasync function ${fn}(`) : src.indexOf(`\nfunction ${fn}(`); const j = src.indexOf('\nfunction ', i + 10); return i < 0 ? '' : src.slice(i, j < 0 ? undefined : j); };
  ck('⑥ every decision takes the setting through providerIn (one reader: poolBillingOf)', /function providerIn\(a, session = null, model = null\) \{\n  return \{[^\n]*billing: poolBillingOf\(a\) \};/.test(src));
  ck('⑥ the device\'s sealed orders rank with the setting (pushSealedOrders)', /billing: poolBillingOf\(a\)/.test(body('pushSealedOrders')));
  ck('⑥ the auth-failure walk reads the setting only where the release\'s move bills (r5491 (A)), and ranks free members only then', /const waits = poolBillingOf\(a\) === 'never' && memberBills\(relTo, /.test(body('notePoolAuthFailure')) && /const freeRanked = waits \? rankAs\('never'\) : null;/.test(body('notePoolAuthFailure')) && /const to = waits \? /.test(body('notePoolAuthFailure')));
  ck('⑥ the default\'s fallback walks with it (fallbackDefaultTarget)', /billing: poolBillingOf\(a\)/.test(body('fallbackDefaultTarget'))); }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
