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
//   ⑥ the sealed orders and the auth-failure walk hand the setting (their source, pinned);
//   ⑦ the place a person meets it: the pool record's field, the PATCH route, the «Members & placement…» row and its save;
//   ⑦b the roster's row carries it (the dialog opens on it), and the row's two sentences of r5491 (C) and (D), in three languages;
//   ⑧ THE STOP (r5472 (ii)): nowhere that bills nothing — the conversation stops after its turn, parked nowhere, and the card says why.
// Every account and token is made up; the world is a temp folder; nothing is spawned.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail === undefined ? '' : ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600))); } };
const quietSync = (fn) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = o; console.warn = w; } };   // ㉔: a sync door, its journal lines kept out of the leg's output
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const NOW = Date.now(), S = Math.floor(NOW / 1000);
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
// a reading: 5h and 7d utilization; `paying` = the producer's stated paid overage IN USE, dated now; `credits` = extra usage allowed, not in use
const reading = ({ u5 = 0.1, u7 = 0.4, paying = false, credits = false, fable = null, refused = false } = {}) => ({
  fetchedAt: NOW - 60e3, source: 'on-demand',
  fiveHour: { utilization: u5, resetsAt: S + 2 * 3600 }, sevenDay: { utilization: u7, resetsAt: S + 4 * 86400 }, scopedWeekly: fable == null ? [] : [{ name: 'Fable', utilization: fable, resetsAt: S + 3 * 86400 }],
  ...(paying ? { overage: { inUse: true, asOf: NOW - 60e3, status: 'allowed' } } : credits ? { overage: { inUse: false, status: 'allowed' } } : refused ? { overage: { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled' } } : {}),
});
const PAYING = { paying: true, u5: 0.1, u7: 0.4 }, WALLED = { u5: 0, u7: 0.99 }, LIVE = { u5: 0.1, u7: 0.4 };
const CREDITS_SPENT = { credits: true, u5: 0.1, u7: 0.99 }, CREDITS_LIVE = { credits: true, u5: 0.1, u7: 0.4 };   // r5570: a credits member past its quota, and the same after its reset
const PAYING_OUT = { paying: true, u5: 0.1, u7: 0.99 };   // a paying member past its quota (overage in use, its week spent): a pin on it «cannot serve» by the bars
const ENG_REL = 'src/server/usage-pool-engine.js';
const engMod = require(path.join(REPO, ENG_REL));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));

// THE WORLD: members D (the pool's default) and others, their readings; `billing` set on the pool record (absent = the field absent)
function world(scene, billing, E = engMod, AMC = AccountManager, extra = {}) {
  const sessions = new Map();   // r5525 (3): the conversations the REAL pass walks
  const root = scratchDir('pool-never-bill-engine'), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  const am = new AMC({ dataDir });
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
  const eng = E.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: (key, text) => notices.push({ key, text }), serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => autoResume, getQuotaProbe: () => null, getSessionMetaStore: () => null, ...extra,
  });
  if (app.locals.usageEstimator) app.locals.usageEstimator.predictVerdict = () => ({ state: 'off', n: 0 });   // the raw readings: no estimate in the way
  const tagOf = (x) => (x && typeof x === 'object' ? x : Object.keys(id).find((k) => id[k] === x) || x);
  return { am, eng, P, id, tagOf, notices, sessions, cacheDir, autoResume };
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

// ⑦ THE PLACE A PERSON MEETS IT (r5472 (i)): the pool record's field, the PATCH route, the «Members & placement…» row
{ const w = world({ D: PAYING, O: WALLED });
  const rec = () => w.am._state.accounts.find((x) => x.id === w.P);
  w.am.updatePool(w.P, { billedLastResort: 'never' });
  ck('⑦ the store keeps what the person chose: «never»', rec().billedLastResort === 'never' && w.eng.poolBillingOf(w.am.get(w.P)) === 'never');
  w.am.updatePool(w.P, { billedLastResort: 'allow' });
  ck('⑦ …and «allow»', rec().billedLastResort === 'allow' && w.eng.poolBillingOf(w.am.get(w.P)) === 'allow');
  let bad = null; try { w.am.updatePool(w.P, { billedLastResort: 'sometimes' }); } catch (e) { bad = e; }
  ck('⑦ any other value is refused by name, the record untouched', !!bad && /billedLastResort must be 'allow' or 'never'/.test(bad.message) && rec().billedLastResort === 'allow', bad && bad.message);
  w.am.updatePool(w.P, { members: Object.values(w.id) });
  ck('⑦ a save that does not carry it leaves it as it is', rec().billedLastResort === 'allow');
  let stale = null; try { w.am.updatePool(w.P, { billedLastResort: 'never', billedLastResortOpened: 'never' }); } catch (e) { stale = e; }
  ck('⑦ a stale dialog\'s choice is refused by name (it opened on «never», the record now says «allow»)', !!stale && stale.code === 'pool_changed_elsewhere' && /When no account with quota left can take the work/.test(stale.message) && rec().billedLastResort === 'allow', stale && stale.message);
  const R = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  ck('⑦ the PATCH route hands it to the store and judges it a person\'s field (the same verdict as the pool\'s other money fields)', /billedLastResort: req\.body\?\.billedLastResort, billedLastResortOpened: req\.body\?\.billedLastResortOpened/.test(R) && /req\.body\.billedLastResort !== undefined\)\) \{ const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\)/.test(R));
  const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const T = (s) => s, ESC = (s) => String(s);
  const allow = MA.billingRowHtml({ billing: 'allow' }, T, ESC), never = MA.billingRowHtml({ billing: 'never' }, T, ESC);
  ck('⑦ the dialog\'s row: the heading and both values in a person\'s words, «Go on, billed» checked by default', /When no account with quota left can take the work/.test(allow) && /value="allow" checked/.test(allow) && /value="never" >/.test(allow) && /Go on, billed/.test(allow) && /Wait for a reset — only my own press spends/.test(allow));
  ck('⑦ …«never» checked when the record says so, its note saying a pin or a press of the person\'s still spends', /value="never" checked/.test(never) && /A pin, or a press of yours, still spends/.test(never));
  ck('⑦ …a ChatGPT pool has no such row (no member there bills this way)', MA.billingRowHtml({ codex: true, billing: 'never' }, T, ESC) === '');
  const base = { members: ['m1'], priority: [], cross: 'never', cross0: 'never', fb: [], fb0: [] };
  const untouched = MA.poolSaveBody({ ...base, billing: 'allow', billing0: 'allow' }), changed = MA.poolSaveBody({ ...base, billing: 'never', billing0: 'allow' }), back = MA.poolSaveBody({ ...base, billing: 'allow', billing0: 'allow', billingTouched: true });
  ck('⑦ the save sends it only when the person touched it, with its value at the dialog\'s opening', !('billedLastResort' in untouched) && changed.billedLastResort === 'never' && changed.billedLastResortOpened === 'allow' && back.billedLastResort === 'allow' && back.billedLastResortOpened === 'allow'); }

// ⑦c (主开发 r5677) THE LIST KEEPS ITS HEIGHT: the dialog's body is a scrolling flex column capped by the dialog (80vh); the members list is
// a scroll box inside it, whose flex minimum is 0 — when the setting's section made the body taller than the dialog the list was the ONE
// item that shrank, to nothing, and every ⋯ was clipped away (test-pool-pin-all-chrome §0 red at 1280×860). The real page is that heavy
// suite; here its rule, read, with its red
{ const CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8'), MAs = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const keeps = (css) => /\n\.pool-mem-list \{ max-height: 300px; overflow-y: auto; flex-shrink: 0; \}\n/.test(css) && /\n\.dialog-body \{[^}]*display: flex; flex-direction: column;[^}]*overflow-y: auto; \}/.test(css);
  const order = MAs.indexOf('<div class="pool-mem-list">'), after = MAs.indexOf('${billingRowHtml({ codex, billing: st.billing }, t, escHtml)}');
  ck('⑦c the members list keeps its height in the dialog\'s scrolling column (flex-shrink 0): the body scrolls, the list is never squeezed to nothing under the sections after it (the setting\'s among them)', keeps(CSS) && order > 0 && after > order);
  ck('⑦c RED: the rule before r5677 lets the list shrink (a scroll box\'s flex minimum is 0)', !keeps(anchored(CSS, '.pool-mem-list { max-height: 300px; overflow-y: auto; flex-shrink: 0; }\n', '.pool-mem-list { max-height: 300px; overflow-y: auto; }\n', 'the list\'s rule (before r5677)'))); }   // stale-pins: kept — the red plants the rule before r5677

// ⑦b (r5489's pictures, r5491 (C) and (D)): the dialog opens on what the record says, because the roster's row of the pool carries the
// setting; under the two values one plain line (the choice is only about the moment every quota is used up), and in the help words the
// one sentence of what «bills» rests on (the account's usage reading alone) — both in Chinese and Japanese
{ const w = world({ D: PAYING, O: WALLED });
  const row = () => ((w.am.list() || {}).accounts || []).find((x) => x.id === w.P) || {};
  const r0 = row().billedLastResort;
  w.am.updatePool(w.P, { billedLastResort: 'never' }); const rn = row().billedLastResort;
  w.am.updatePool(w.P, { billedLastResort: 'allow' }); const ra = row().billedLastResort;
  ck(`⑦b the roster's row of the pool carries the setting, so «Members & placement…» opens on it (absent → ${r0}, «never» → ${rn}, «allow» → ${ra})`, r0 === 'allow' && rn === 'never' && ra === 'allow');
  const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const WHY = "An account is used for its plan's quota like every other; this choice is only about what happens when every account's quota is used up.";
  const LIMIT = 'An account counts as billing only when its usage reading says so (extra usage turned on, or in use); an account whose reading does not say is treated as an ordinary account, as it is today.';
  const both = ['allow', 'never'].map((b) => MA.billingRowHtml({ billing: b }, (x) => x, (x) => String(x)));
  ck('⑦b under the two values, in both states, one plain line: an account is used for its quota like every other, and the choice is only about every quota used up', both.every((h) => h.includes(WHY) && h.indexOf(WHY) > h.indexOf('value="never"')));
  ck('⑦b …and in the help words, in both states, what «bills» rests on: the account\'s usage reading alone', both.every((h) => h.indexOf(LIMIT) > h.indexOf('pool-bill-note')));
  ck('⑦b …both sentences in Chinese and in Japanese', [WHY, LIMIT].every((k) => typeof ZH[k] === 'string' && ZH[k].length > 0 && typeof JA[k] === 'string' && JA[k].length > 0)); }

// ⑧ THE STOP (r5472 (ii)): under «never», nowhere that bills nothing — the conversation STOPS after its turn, parked nowhere: the stop fact
// the card reads (why, and the way on), no park; a removed member's conversation the same, in its own true words
{ const SB = require(path.join(REPO, 'src/stopped-by.js'));
  const wn = world({ D: PAYING, Q: PAYING }, 'never');
  const mk = (sid) => ({ _webuiId: sid, name: 'work', backend: 'claude', claudeSessionId: 'c-' + sid, _isStreaming: false, _turnState: 'idle' });
  const s1 = mk('sess-stop-1');
  const o1 = await quiet(() => wn.eng.holdRemoved(wn.P, 'sess-stop-1', s1, wn.id.D, { to: null, reason: 'pool-waits', holdTo: null, waitsBySetting: true }, Date.now(), 'waits'));
  ck(`⑧ a conversation that waits with nowhere free STOPS after its turn, parked nowhere (stopped ${o1.stopped}, held ${o1.held}; its stop fact: ${s1._stoppedBy && s1._stoppedBy.kind})`, o1.stopped === true && o1.held === false && !!s1._stoppedBy && s1._stoppedBy.kind === 'pool-waits' && s1._stoppedBy.memberId === wn.id.D, o1);
  const n1 = wn.notices.find((x) => /waits-nowhere/.test(x.key));
  ck('⑧ …its words say the pool waits by its own setting and give the way on (a pin, «Members & placement…»)', !!n1 && /waits by its own setting/.test(n1.text) && /Pin it to an account/.test(n1.text) && /Members & placement/.test(n1.text), n1);
  const s2 = mk('sess-stop-2');
  const o2 = await quiet(() => wn.eng.holdRemoved(wn.P, 'sess-stop-2', s2, wn.id.D, { to: null, reason: 'removed-hold', holdTo: null, waitsBySetting: true, billingBlocked: [{ id: wn.id.Q, why: 'paying' }] }, Date.now()));
  const n2 = wn.notices.find((x) => /removed-waits/.test(x.key));
  ck('⑧ a REMOVED member\'s conversation whose remaining members all bill stops the same way, in its own true words (never «no member is signed in»)', o2.stopped === true && !!s2._stoppedBy && s2._stoppedBy.kind === 'pool-waits' && !!n2 && /was removed from the pool/.test(n2.text) && /waits by its own setting/.test(n2.text) && !/signed in/.test(n2.text), { o2, n2 });
  const wa = world({ D: PAYING, Q: PAYING });
  const s3 = mk('sess-stop-3');
  const o3 = await quiet(() => wa.eng.holdRemoved(wa.P, 'sess-stop-3', s3, wa.id.D, { to: null, reason: 'removed-hold', holdTo: null }, Date.now()));
  ck('⑧ RED: the release\'s own nowhere (nobody signed in, no setting in it) keeps the release\'s act — no stop fact, its own words', !o3.stopped && !s3._stoppedBy && !!wa.notices.find((x) => /-nowhere$/.test(x.key) && !/waits/.test(x.key)), o3);
  const chip = SB.chipWords({ kind: 'pool-waits', at: Date.now(), memberId: wn.id.D }, null, { autoResumeOn: true });
  ck(`⑧ the card reads the stop: «${chip && chip.text}», the way on in its tip, and no auto-continue switch (nothing continues it by itself)`, !!chip && /waits by its own setting/.test(chip.text) && /Pin it to an account/.test(chip.tip) && /Members & placement/.test(chip.tip) && chip.toggle === null && chip.cls === 'pool-waits', chip); }

// ④c THE CONVERSATION's PASS ITSELF (r5525 (3)): one conversation through the REAL maybePoolAutoSwitchForPool — on a paying member beside
// a walled ordinary one, under «never» the hold's act parks it on the walled member, with the wait's words; RED: the field absent, it stays
const M = mutantCopies('pool-never-bill-engine', REPO);
const onLink = async (scene, billing, { pin = null, E = engMod } = {}) => {
  const w = world(scene, billing, E), sid = 'sess-pass-1';
  const s = { _webuiId: sid, name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-pass-1', _isStreaming: false, _turnState: 'idle', ...(pin ? { _poolPin: { memberId: w.id[pin], at: Date.now() } } : {}) };
  w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' }); w.sessions.set(sid, s);
  const start = await quiet(() => w.eng.poolChooserForModel(w.P, { model: OPUS, ...(pin ? { pin: w.id[pin] } : {}) }));   // asked first: the pass may park the default
  await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  return { w, at: w.tagOf(w.am.poolCurrentFor(w.P, sid)), start: start && typeof start === 'object' ? (start.refuse ? 'refused' : 'object') : w.tagOf(start), said: (w.notices.find((x) => /waits by its own setting/.test(x.text)) || {}).text || null };
};
{ const n = await onLink({ D: PAYING, O: WALLED }, 'never'), a = await onLink({ D: PAYING, O: WALLED });
  ck(`④c the REAL pass: a conversation on a paying member beside a walled ordinary one is parked on the walled member under «never» (→ ${n.at}), with the wait's words`, n.at === 'O' && !!n.said, { at: n.at, said: n.said && n.said.slice(0, 160) });
  ck(`④c RED: the field absent, the same pass leaves it on the paying member (→ ${a.at})`, a.at === 'D', { at: a.at }); }

// ⑨ A PERSON's PIN IS A PERSON's ACT — AND NOTHING MORE (r5525 (1), r5570 N4). Under «never», a conversation a person pinned onto a member
// that bills — past its quota, so the pin «cannot serve» by the bars — keeps the release's OWN pin answer: it STAYS there through the REAL pass,
// and a start pinned there starts there, as at the release. A pin that cannot serve and whose release answer is ANOTHER member falls back under
// the pool's real field: the pool never moves or starts it on a member that bills which the person did not choose.
// RED (the first): today's pure rule before the cure (no pin's block), which parks the pinned conversation on the walled member.
// RED (the second, N4): the cure's first form (the pin's «allow» handed to the whole placement), which lands on the second member that bills.
const SRC_P = 'src/account-pool-auto.js', srcP = fs.readFileSync(path.join(REPO, SRC_P), 'utf8'), engText = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const engWith = (pure, tag) => M.load(ENG_REL, engText.split("require('../account-pool-auto.js')").join(`require(${JSON.stringify(M.write(SRC_P, pure, tag))})`), tag);
const PIN_BLOCK = "  if (opts.billing === 'never' && !opts.pinAsked && m && (membership == null || (typeof membership.has === 'function' ? membership.has(pinId) : membership.includes(pinId))) && memberBills(pinId, opts)) {\n    const rel = decidePinnedPlacement({ ...opts, billing: 'allow' });\n    if (rel && (rel.to === pinId || (!rel.to && currentId === pinId))) return rel;\n    return decidePinnedPlacement({ ...opts, pinAsked: true });\n  }\n";
{ const preCure = engWith(anchored(srcP, PIN_BLOCK, '', 'the pin\'s block'), 'pin-pre-cure');
  const n = await onLink({ D: PAYING_OUT, O: WALLED }, 'never', { pin: 'D' }), a = await onLink({ D: PAYING_OUT, O: WALLED }, undefined, { pin: 'D' });
  const t = await onLink({ D: PAYING_OUT, O: WALLED }, 'never', { pin: 'D', E: preCure });
  ck(`⑨ under «never» a conversation pinned onto a paying member past its quota STAYS there through the real pass (→ ${n.at}), and a start pinned there starts there (→ ${n.start}) — as at the release (→ ${a.at}, ${a.start})`, n.at === 'D' && n.start === 'D' && a.at === 'D' && a.start === 'D', { n: [n.at, n.start], a: [a.at, a.start] });
  ck(`⑨ RED: today's pure rule before the cure (no pin's block) moves the pinned conversation off its pin (→ ${t.at}) and places the pinned start elsewhere (→ ${t.start})`, t.at !== 'D' && t.start !== 'D', { t: [t.at, t.start] }); }
{ const leak = engWith(anchored(srcP, PIN_BLOCK, "  if (opts.billing === 'never' && m && (membership == null || (typeof membership.has === 'function' ? membership.has(pinId) : membership.includes(pinId))) && memberBills(pinId, opts)) return decidePinnedPlacement({ ...opts, billing: 'allow' });\n", 'the pin\'s block → the cure\'s first form'), 'pin-leak');   // stale-pins: kept — the red plants the older form into its copy
  const scene = { D: PAYING_OUT, Q: PAYING, O: WALLED };   // the pin past its quota; a SECOND member that bills, with quota of its own; a walled ordinary one
  const a = await onLink(scene, undefined, { pin: 'D' }), n = await onLink(scene, 'never', { pin: 'D' }), l = await onLink(scene, 'never', { pin: 'D', E: leak });
  ck(`⑨b (N4) the plant: with the field absent the release itself moves the pinned conversation onto the second member that bills (→ ${a.at}; its start → ${a.start})`, a.at === 'Q', { a: [a.at, a.start] });
  ck(`⑨b (N4) under «never» the pin's «allow» is the pin's own answer and nothing more: the fallback never lands on the second member that bills — the conversation (→ ${n.at}), the pinned start (→ ${n.start})`, n.at !== 'Q' && n.start !== 'Q' && n.at !== 'D', { n: [n.at, n.start] });
  ck(`⑨b RED: the cure's first form (the pin's «allow» handed to the whole placement) lands on it (→ ${l.at}, start → ${l.start})`, l.at === 'Q' || l.start === 'Q', { l: [l.at, l.start] }); }

// ⑩ THE STORE's SELF-HEAL (r5525, small; r5239: a default on a bill is a person's choice): a default whose member's sign-in is gone, with
// every other member billing — under «never» the store does not re-point it onto a member that bills: the start is refused by name and
// the default stays; RED: the field absent, the self-heal re-points it onto a member that bills
{ const heal = async (billing) => {
    const w = world({ D: LIVE, Q: PAYING, R: PAYING }, billing);
    fs.rmSync(path.join(w.am.subDir(w.id.D), '.credentials.json'), { force: true });   // the default's sign-in gone
    let e = null; try { await quiet(() => w.am.resolveForSpawn(w.P, 'claude', { chooseMember: (poolId, how = {}) => w.eng.poolChooserForModel(poolId, { model: OPUS, ...how }) })); } catch (x) { e = x; }
    return { def: w.tagOf(w.am.poolCurrent(w.P)), code: e ? (e.code || String(e.message).slice(0, 80)) : null };
  };
  const n = await heal('never'), a = await heal();
  ck(`⑩ under «never» the self-heal of a signed-out default does not re-point it onto a member that bills: refused by name (${n.code}), the default stays (→ ${n.def})`, n.code === 'pool_waits' && n.def === 'D', n);
  ck(`⑩ RED: the field absent, the self-heal re-points the default onto a member that bills (→ ${a.def})`, a.def === 'Q' || a.def === 'R', a); }

// ⑩b (N5) A START THAT CARRIES A PERSON's PIN IS PLACED ON ITS PIN: the default signed out, every signed-in member billing — a pinned resume
// (its own link) is never refused by the default's repair; it starts on its pin. RED: the cure's first form of the heal (it refused every spawn)
{ const accSrc = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const TodayAM = M.load('src/accounts.js', anchored(accSrc, "          if (refused && !opts.sessionKey) throw Object.assign(new Error(refused.message), { code: refused.code || 'pool_waits' });\n", "          if (refused) throw Object.assign(new Error(refused.message), { code: refused.code || 'pool_waits' });\n", 'the heal\'s refusal → its first form'), 'heal-first').AccountManager;   // stale-pins: kept — the red plants the older form into its copy
  const pinnedResume = async (AMC) => {
    const w = world({ D: LIVE, Q: PAYING, R: PAYING }, 'never', engMod, AMC);
    fs.rmSync(path.join(w.am.subDir(w.id.D), '.credentials.json'), { force: true });   // the default's sign-in gone
    let e = null; try { await quiet(() => w.am.resolveForSpawn(w.P, 'claude', { sessionKey: 'sess-pin-heal', chooseMember: (poolId, how = {}) => w.eng.poolChooserForModel(poolId, { model: OPUS, ...(how.forDefault ? { forDefault: true } : { pin: w.id.Q }) }) })); } catch (x) { e = x; }
    let on = null; try { on = w.am.poolCurrentFor(w.P, 'sess-pin-heal'); } catch { }
    return { on: w.tagOf(on), code: e ? (e.code || String(e.message).slice(0, 80)) : null };
  };
  const n = await pinnedResume(AccountManager), t = await pinnedResume(TodayAM);
  ck(`⑩b (N5) under «never», the default signed out and every signed-in member billing, a PINNED resume starts on its pin (→ ${n.on}; refused: ${n.code})`, n.on === 'Q' && !n.code, n);
  ck(`⑩b RED: the heal's first form refuses it by name (${t.code}), telling the person to pin it`, t.code === 'pool_waits', t); }

// (the gate legs below ride credits members past their quota: paid overage IN USE is refused first by the release's own rule, before any of this)
// ⑪ (N1 / N2) THROUGH THE REAL TURN END: a conversation on a member that bills, every other member billing, under «never» — its turn ends
// (the engine's own noteTurnEnd: the stop's pass, then the turn end's clear). The stop its own pass said STAYS (the card's words), and a parked
// delivery asking the REAL gate is refused (the fact of now). RED: today's turn end (it wiped the stop its pass had just said), with today's
// gate (it read the mark): the delivery goes out, billed
const TODAYS_MARK = (s) => !!(s && s._stoppedBy && s._stoppedBy.kind === 'pool-waits');
const SG = require(path.join(REPO, 'src/server/spend-guard.js'));
const markGate = () => SG.create({ dataDir: scratchDir('pool-never-bill-markgate'), identityOf: (s) => (s ? { key: 'k-' + (s._webuiId || 'x'), name: 'k' } : null), poolWaitsNow: TODAYS_MARK, getUserTodos: () => ({ items: [], add() { return { id: 'ut' }; }, idsWhere: () => [], setStatus() { }, forSession: () => [] }), log: () => { } });
const onBill = (w, sid) => { const s = { _webuiId: sid, name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-' + sid, _isStreaming: false, _turnState: 'idle' }; w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' }); w.sessions.set(sid, s); return s; };
const OWN_STOP = "    // r5584 (s5): …nor a STANDING one while its fact of now holds — this turn end's pass may not have decided it (the ten-second gate)\n    const ownStop = !ov && !!session._stoppedBy && session._stoppedBy.kind === 'pool-waits' && (Number(session._stoppedBy.at) >= passAt || poolWaitsNow(session, fireIdentityFor(session)));\n";   // the turn end's ownStop (r5570 N2, r5584 (s5)) as the tip reads it
{ const todayTurn = M.load(ENG_REL, anchored(engText, OWN_STOP + "    if (ownStop) { /* r5570 N2: the pool's own stop, said by this turn end's pass — kept */ } else if (ov) noteStoppedBy(session, ov); else clearStoppedBy(session, 'turn completed');\n", "    if (ov) noteStoppedBy(session, ov); else clearStoppedBy(session, 'turn completed');\n", 'the turn end\'s clear → today\'s'), 'turn-today');   // stale-pins: kept — the red plants the older form into its copy
  const w = world({ D: CREDITS_SPENT, Q: CREDITS_SPENT }, 'never'), s = onBill(w, 'sess-turn-1');
  await quiet(() => w.eng.noteTurnEnd(s, null));
  const v = w.eng.spendGuard.authorize({ reason: 'peer-message', session: s, hold: false });
  const wt = world({ D: CREDITS_SPENT, Q: CREDITS_SPENT }, 'never', todayTurn), st = onBill(wt, 'sess-turn-2');
  await quiet(() => wt.eng.noteTurnEnd(st, null));
  const vt = markGate().authorize({ reason: 'peer-message', session: st, hold: false });
  ck(`⑪ THROUGH THE REAL TURN END under «never»: the stop its own pass said stays (${s._stoppedBy && s._stoppedBy.kind}), and a parked delivery asking the real gate is refused by name (${v.why})`, !!s._stoppedBy && s._stoppedBy.kind === 'pool-waits' && v.ok === false && v.why === 'pool-waits', { stop: s._stoppedBy, why: v.why });
  ck(`⑪ RED: today's turn end wipes the stop (${st._stoppedBy ? st._stoppedBy.kind : 'none'}) and today's gate, reading the mark, lets the delivery go out (${vt.ok})`, !st._stoppedBy && vt.ok === true, { stop: st._stoppedBy, ok: vt.ok }); }

// ⑫ (N1 / N2) A CHANGE TO «ALLOW» IS RIGHT AT THE VERY NEXT ASK: the same conversation stopped by the pool — the person changes the row to «Go
// on, billed»: the next wake goes out at once (no pass needed), and the pass then takes the card's words away. RED: today's gate (the mark)
// still refuses it; today's pass (no clear) leaves the words
{ const noClear = M.load(ENG_REL, anchored(engText, "      if (s2._stoppedBy && s2._stoppedBy.kind === 'pool-waits' && !stillNowhere) clearStoppedBy(s2, 'the pool no longer waits');\n", '', 'the pass\'s clear'), 'pass-no-clear');
  const flip = async (E) => {
    const w = world({ D: CREDITS_SPENT, Q: CREDITS_SPENT }, 'never', E), s = onBill(w, 'sess-flip-1');
    await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
    const before = w.eng.spendGuard.authorize({ reason: 'job-notification', session: s, hold: false });
    w.am.updatePool(w.P, { billedLastResort: 'allow' });
    const next = w.eng.spendGuard.authorize({ reason: 'job-notification', session: s, hold: false }), markSays = markGate().authorize({ reason: 'job-notification', session: s, hold: false });
    await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
    return { before: before.why, next: next.ok, markSays: markSays.ok, words: s._stoppedBy ? s._stoppedBy.kind : null };
  };
  const n = await flip(engMod), t = await flip(noClear);
  ck(`⑫ a change to «allow»: refused before (${n.before}), the next wake goes out at once (${n.next}), and the pass takes the card's words away (${n.words || 'none'})`, n.before === 'pool-waits' && n.next === true && n.words === null, n);
  ck(`⑫ RED: today's gate (the mark) still refuses that wake (${n.markSays}); today's pass leaves the words (${t.words})`, n.markSays === false && t.words === 'pool-waits', { mark: n.markSays, words: t.words }); }

// ⑬ (N1 / N2) A RESET MOVES THE CONVERSATION: stopped on a member that bills beside a credits member past its quota; the credits member resets
// (its reading inside its quota): the pass moves the conversation there, the next wake goes out (its account bills nothing now), and the card's
// words go. RED: today's gate (the mark) refuses it; today's pass leaves the words
{ const noClear = M.load(ENG_REL, anchored(engText, "      if (s2._stoppedBy && s2._stoppedBy.kind === 'pool-waits' && !stillNowhere) clearStoppedBy(s2, 'the pool no longer waits');\n", '', 'the pass\'s clear'), 'pass-no-clear-2');
  const reset = async (E) => {
    const w = world({ D: CREDITS_SPENT, C: CREDITS_SPENT }, 'never', E), s = onBill(w, 'sess-reset-1');
    await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
    const stopped = s._stoppedBy ? s._stoppedBy.kind : null, before = w.eng.spendGuard.authorize({ reason: 'stop-nudge', session: s, hold: false }).why;
    fs.writeFileSync(path.join(w.cacheDir, w.id.C + '.json'), JSON.stringify(reading(CREDITS_LIVE)));   // the reset
    await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
    const at = w.tagOf(w.am.poolCurrentFor(w.P, 'sess-reset-1'));
    const next = w.eng.spendGuard.authorize({ reason: 'stop-nudge', session: s, hold: false }), markSays = markGate().authorize({ reason: 'stop-nudge', session: s, hold: false });
    return { stopped, before, at, next: next.ok, why: next.why, markSays: markSays.ok, words: s._stoppedBy ? s._stoppedBy.kind : null };
  };
  const n = await reset(engMod), t = await reset(noClear);
  ck(`⑬ a reset moves it: stopped (${n.stopped}, refused ${n.before}), the pass moves it onto the member that reset (→ ${n.at}), the next wake goes out (${n.next}), the words go (${n.words || 'none'})`, n.stopped === 'pool-waits' && n.before === 'pool-waits' && n.at === 'C' && n.next === true && n.words === null, n);
  ck(`⑬ RED: today's gate (the mark) refuses that wake (${t.markSays}), today's pass leaves the words (${t.words})`, t.markSays === false && t.words === 'pool-waits', { mark: t.markSays, words: t.words }); }

// ⑭ (r5584 P1) ONE PREDICATE WITH THE PASS: «does this member bill this conversation» is read by the gate exactly as the conversation's pass
// reads it — the conversation's family view of the member's reading (the engine's poolBillView, handed to the pass's decisions as their
// billReadCache). A credits member whose OTHER family's weekly cap is spent (Fable) does not bill an Opus conversation inside its quota: the
// REAL pass does not stop it, and a wake on it goes out. RED: (g)'s gate (the WHOLE reading, poolReadCache) refuses that wake while the pass
// shows no stop — a conversation nobody wakes, and no card says why
const FABLE_OUT = { credits: true, u5: 0.1, u7: 0.4, fable: 1 };   // a credits member: its 5h and 7d inside, its Fable cap spent
const onOpus = (w, sid, extra = {}) => Object.assign(onBill(w, sid), { _modelLocked: true, _lockedModel: OPUS }, extra);   // the conversation's model, held by its lock
const BILL_LINE = "    const billView = poolBillView(session);\n";
{ const whole = M.load(ENG_REL, anchored(engText, BILL_LINE, '    const billView = poolReadCache(poolId);\n', "the gate's reader → (g)'s whole reading"), 'gate-whole');
  const lockOnly = M.load(ENG_REL, anchored(engText, BILL_LINE, '    const billView = (id) => projectCacheForFamily(poolReadReading({ memoOnly: true })(id), familyOfModel(sessionModelFor(session)));\n', "the gate's family → the conversation's model alone (the pass keeps the rule)"), 'gate-model-only');
  const scene = async (E, extra = {}) => {
    const w = world({ D: FABLE_OUT, Q: CREDITS_SPENT }, 'never', E), s = onOpus(w, 'sess-fam-1', extra);
    await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
    const v = w.eng.spendGuard.authorize({ reason: 'peer-message', session: s, hold: false });
    return { stop: s._stoppedBy ? s._stoppedBy.kind : null, ok: v.ok, why: v.why, on: w.tagOf(w.am.poolCurrentFor(w.P, 'sess-fam-1')) };
  };
  const n = await scene(engMod), r = await scene(whole);
  ck(`⑭ (P1) ONE PREDICATE WITH THE PASS: a credits member whose Fable cap is spent does not bill an Opus conversation inside its quota — the real pass does not stop it (${n.stop || 'no stop'}, on ${n.on}), and a wake on it goes out (${n.ok})`, n.stop === null && n.on === 'D' && n.ok === true, n);
  ck(`⑭ RED: (g)'s gate reads the WHOLE reading — it refuses that wake (${r.why}) while the pass shows no stop (${r.stop || 'none'})`, r.stop === null && r.ok === false && r.why === 'pool-waits', r);
  // ⑭b A STANDING REROUTE AS THE PASS: the same Opus conversation answered by Fable (the classifier's reroute stands) reads every cap — the
  // pass stops it (nowhere bills nothing) and the gate refuses its wake. RED: a gate that projects on the conversation's model alone lets it go out
  const fb = { _servedViaFallback: { to: 'claude-fable-5', at: Date.now() } };
  const b = await scene(engMod, fb), bl = await scene(lockOnly, fb);
  ck(`⑭b a standing reroute as the pass: the conversation answered by Fable reads every cap — the pass stops it (${b.stop}) and the gate refuses its wake (${b.why})`, b.stop === 'pool-waits' && b.ok === false && b.why === 'pool-waits', b);
  ck(`⑭b RED: a gate that projects on the conversation's model alone lets that wake go out (${bl.ok}) while the pass stops it (${bl.stop})`, bl.stop === 'pool-waits' && bl.ok === true, bl); }

// ⑮ (r5584 P2) THE GATE's ASK READS NOTHING BUT THE MEMBER THE CONVERSATION IS ON, AND NO FILE THE GUARD HAS NOT ALREADY READ IN THAT RUN. Every
// path-named ask of the mount under the world's data folder is counted for ONE guard call — a turn nobody typed, a person's press, a gated
// batch of one — on a conversation whose fact is computed whole (the pool «never», its member a credits member inside its quota: every read
// made, the answer «does not bill», so each guard takes the same road after it). THE RELEASE's NUMBER is the same guard with the fact absent
// (the engine's line that hands it removed: the release's guard had none). RED: (g)'s form (the member resolved again, the pool's member list
// walked, the pool's reader with its identity memo and its estimate, the fact asked at every call) asks more — at a person's press too
const ASK_FNS = ['readFileSync', 'readlinkSync', 'lstatSync', 'statSync', 'readdirSync', 'openSync', 'existsSync', 'accessSync', 'realpathSync'];
let counting = null;
for (const name of ASK_FNS) {
  const orig = fs[name];
  if (typeof orig !== 'function') continue;
  fs[name] = function (...a) { if (counting && typeof a[0] === 'string') { const r = path.resolve(a[0]); if (r === counting.root || r.startsWith(counting.root + path.sep)) { counting.n++; counting.files.add(r); } } return orig.apply(this, a); };
  for (const k of Reflect.ownKeys(orig)) if (!Object.prototype.hasOwnProperty.call(fs[name], k)) { try { Object.defineProperty(fs[name], k, Object.getOwnPropertyDescriptor(orig, k)); } catch { } }   // realpathSync.native kept
}
const hush = (fn) => { const o = console.log, wn = console.warn, e = console.error; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { console.log = o; console.warn = wn; console.error = e; } };
const macrotask = () => new Promise((r) => setTimeout(r, 0));   // a run of its own: run-reads' memo never carries across one
const asksOf = async (root, fn) => { await macrotask(); counting = { root, n: 0, files: new Set() }; try { hush(fn); } finally { /* the run's asks are what it asked */ } const c = counting; counting = null; return { n: c.n, files: c.files.size }; };
{ const GSRC = fs.readFileSync(path.join(REPO, 'src/server/spend-guard.js'), 'utf8');
  const noFact = M.load(ENG_REL, anchored(engText, "  poolWaitsNow: (session, identity) => poolWaitsNow(session, identity),   // B-87fd (1), the pool's own setting (r5570 N1): the gate's fact, computed at each ask, of the member the guard named (r5584 P2)\n", '', 'the fact handed → absent (the release)'), 'gate-absent');
  const gGuard = M.write('src/server/spend-guard.js', anchored(GSRC, "      poolWaits: waitsAsked(reason) && poolWaitsOf(session, identity),", "      poolWaits: poolWaitsOf(session),", "the guard's ask → (g)'s, at every call"), 'guard-g');   // stale-pins: kept — the red plants the older form into its copy
  const gForm = M.load(ENG_REL, anchored(anchored(engText, "    const cur = identity && typeof identity.key === 'string' ? identity.key : null;\n    if (!cur || cur === poolId) return false;   // no member named (the slot unresolved: the guard's key is then the pool's own id)\n    const pin = poolPinOf(session, poolId);\n    if (pin && pin.memberId === cur) return false;   // there by a person's pin: the person's own act spends (N4)\n    const billView = poolBillView(session);\n    return memberBills(cur, { readCache: billView, nowSec: nowSecOf(), readLogin: poolReadLogin(), ...walkTierSets([{ id: cur }]) });\n", "    const cur = sessionBillingMember(session, poolId).id;\n    if (!cur) return false;\n    const pin = poolPinOf(session, poolId);\n    if (pin && pin.memberId === cur) return false;   // there by a person's pin: the person's own act spends (N4)\n    const members = accounts.poolMembers(poolId) || [];\n    return memberBills(cur, { readCache: poolReadCache(poolId), nowSec: nowSecOf(), readLogin: poolReadLogin(), ...walkTierSets(members) });\n", "the gate's reads → (g)'s"), "const spendGuard = require('./spend-guard.js').create({", `const spendGuard = require(${JSON.stringify(gGuard)}).create({`, "the engine's guard → (g)'s"), 'gate-g');   // stale-pins: kept — the red plants the older form into its copy
  const count = async (E) => {
    const w = world({ D: CREDITS_LIVE, Q: CREDITS_SPENT, O: LIVE, R: LIVE }, 'never', E), s = onOpus(w, 'sess-count-1'), root = path.dirname(w.cacheDir);
    hush(() => w.eng.spendGuard.authorize({ reason: 'peer-message', session: s, hold: false }));   // the guard's first call (its own start) — not counted
    const gated = await asksOf(root, () => w.eng.spendGuard.authorize({ reason: 'peer-message', session: s, hold: false }));
    const press = await asksOf(root, () => w.eng.spendGuard.authorize({ reason: 'owner-channel-send', session: s, hold: false }));
    const batch = await asksOf(root, () => w.eng.spendGuard.authorizeBatch({ reason: 'auto-resume', items: [{ session: s, sessionId: 'sess-count-1', sessionName: 'work' }] }));
    const v = hush(() => w.eng.spendGuard.authorize({ reason: 'peer-message', session: s, hold: false }));
    return { gated, press, batch, ok: v.ok, why: v.why };
  };
  const h = await count(engMod), rel = await count(noFact), g = await count(gForm);
  ck(`⑮ (P2) ONE GUARD CALL asks the mount the RELEASE's number of times — a turn nobody typed ${h.gated.n} asks over ${h.gated.files} files (the fact absent: ${rel.gated.n} over ${rel.gated.files}), a person's press ${h.press.n} (${rel.press.n}), a gated batch of one ${h.batch.n} (${rel.batch.n}); the fact computed whole, «does not bill» (${h.ok})`,   // stale-pins: kept — a check's words, not a pin
    h.gated.n === rel.gated.n && h.gated.files === rel.gated.files && h.press.n === rel.press.n && h.batch.n === rel.batch.n && h.gated.n > 0 && h.ok === true && rel.ok === true, { h, rel });
  ck(`⑮ RED: (g)'s form asks more — a turn nobody typed ${g.gated.n} asks over ${g.gated.files} files, a person's press ${g.press.n} (the fact asked there too)`, g.gated.n > rel.gated.n && g.gated.files > rel.gated.files && g.press.n > rel.press.n, { g, rel }); }

// ⑯ (r5584 s1) THE REFUSAL's WORDS SAY WHAT THE FACT SAYS: the account the conversation is on bills (never «every account that could take it
// bills» — the gate reads that one member), in three languages
{ const AZ = require(path.join(REPO, 'src/spend-authorizer.js'));
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const rows = AZ.REFUSAL_WORDS['pool-waits'];
  ck('⑯ (s1) the refusal\'s words say the fact: the account it is on bills, and its pool waits by its own setting — never «every account that could take it bills»', rows.length === 2 && rows.every((k) => k.includes('the account it is on bills') && !k.includes('every account that could take it')), rows);   // stale-pins: kept — an absence check: the old words are gone
  ck('⑯ …in Chinese and in Japanese, each saying the account it is on bills', rows.every((k) => typeof ZH[k] === 'string' && ZH[k].includes('它所在的账号会计费') && typeof JA[k] === 'string' && JA[k].includes('いま使っているアカウントは課金')), rows.map((k) => [ZH[k], JA[k]])); }

// ⑰ (r5584 s2) THE FOR-YOU NOTICE OF THE POOL's REFUSAL NAMES ITS OWN DOOR — the pool's setting, or a message of the person's own — never
// Settings → Spending; its structured words carry the pool's door and no count of turns. RED: (g)'s notice (the ceilings' text) sends the
// person to Settings → Spending and counts their turns
{ const AZ = require(path.join(REPO, 'src/spend-authorizer.js'));
  const GSRC = fs.readFileSync(path.join(REPO, 'src/server/spend-guard.js'), 'utf8');
  const gNotice = M.load('src/server/spend-guard.js', anchored(anchored(GSRC, "          : v.why === 'pool-waits' ? \"This conversation's pool waits by its own setting rather than bill: the account it is on bills, and it is not there by a person's pin. This is the pool's own setting, not a limit — change «When no account with quota left can take the work» in Manage Agents → «Members & placement…», or send it a message of your own: your own turns are never held.\\n\\n\"   // r5584 (s2): its own door\n", '', "the pool's notice"), "        + (v.why === 'pool-waits' || v.why === 'no-member' ? '' : 'These ceilings bound every turn", "        + ('These ceilings bound every turn", "the ceilings' sentence → under every refusal"), 'guard-notice-g');
  const noticeOf = (mod) => {
    const adds = [];
    const g = mod.create({ dataDir: scratchDir('pool-never-bill-notice'), identityOf: (s) => (s ? { key: 'sub-notice-1', name: 'Credits Max' } : null), poolWaitsNow: () => true, getUserTodos: () => ({ items: [], add(key, it) { adds.push(it); return { id: 'ut' + adds.length }; }, idsWhere: () => [], setStatus() { }, forSession: () => [] }), log: () => { } });
    const v = g.authorize({ reason: 'peer-message', session: { _webuiId: 'sess-notice-1', name: 'Refactor' }, sessionId: 'sess-notice-1', sessionName: 'Refactor', hold: false });
    return { why: v.why, item: adds[0] || null };
  };
  const n = noticeOf(SG), t = noticeOf(gNotice);
  const nd = n.item ? String(n.item.detail || '') : '', td = t.item ? String(t.item.detail || '') : '';
  const keys = n.item && n.item.i18n ? (n.item.i18n.detail || []).map((x) => x && x.key) : [];
  ck(`⑰ (s2) the For-you notice of the pool's refusal (${n.why}) names its own door — the pool's setting in «Members & placement…», or a message of the person's own — never Settings → Spending; its structured words carry the pool's door and no count of turns`,
    n.why === 'pool-waits' && /Members & placement/.test(nd) && /message of your own/.test(nd) && !/Settings → Spending/.test(nd) && !/Unattended turns used/.test(nd) && !!n.item.i18n && n.item.i18n.door === 'pool' && keys[keys.length - 1] === AZ.DOOR_WORDS.pool && !keys.includes(AZ.LINE_WORDS.counts), { detail: nd.slice(0, 300), keys });
  ck('⑰ RED: (g)\'s notice sends the person to Settings → Spending and counts their turns', t.why === 'pool-waits' && /Settings → Spending/.test(td) && /Unattended turns used/.test(td), td.slice(0, 300)); }

// ⑱ (r5584 s3) UNDER «NEVER», THE DEFAULT's LOGIN DEAD AND EVERY SIGNED-IN MEMBER BILLING: a start with no pin (its own link) whose chooser gives
// back the dead default is REFUSED BY NAME — never started on a signed-out login, nor on a lapsed one (the twin). RED: the store before (s3)
{ const accSrc = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const Before = M.load('src/accounts.js', anchored(accSrc, "        // r5584 (s3): the default's repair was REFUSED by the pool's own setting and left the default on a login that cannot start one (signed\n        // out, or lapsed): a start whose own chooser gives back no member that can is refused by that name — never started on that login\n        if (!member && waitsRefused && !servable(cur)) throw Object.assign(new Error(waitsRefused.message), { code: waitsRefused.code || 'pool_waits' });\n", '', "the start's refusal at a dead default (s3)"), 'store-s3-before').AccountManager;
  const start = async (AMC, how) => {
    const w = world({ D: LIVE, Q: PAYING, R: PAYING }, 'never', engMod, AMC);
    if (how === 'signed-out') fs.rmSync(path.join(w.am.subDir(w.id.D), '.credentials.json'), { force: true });   // the default's sign-in gone
    else w.am.setServeState(w.id.D, { state: 'lapsed', since: Date.now(), why: 'has disabled Claude subscription access for Claude Code', lastFail: Date.now() });   // the default's subscription lapsed
    let e = null, r = null; try { r = await quiet(() => w.am.resolveForSpawn(w.P, 'claude', { sessionKey: 'sess-s3-' + how, chooseMember: (poolId, hw = {}) => w.eng.poolChooserForModel(poolId, { model: OPUS, ...hw }) })); } catch (x) { e = x; }
    return { at: r && r.poolTarget ? w.tagOf(r.poolTarget) : null, code: e ? (e.code || String(e.message).slice(0, 80)) : null };   // `at`: the member the start was placed on
  };
  const so = await start(AccountManager, 'signed-out'), la = await start(AccountManager, 'lapsed'), bso = await start(Before, 'signed-out'), bla = await start(Before, 'lapsed');
  ck(`⑱ (s3) under «never», the default signed out and every signed-in member billing, a start with no pin is refused by the pool's name (${so.code}) — never placed on the signed-out login (placed on: ${so.at || 'none'})`, so.code === 'pool_waits' && so.at === null, so);
  ck(`⑱ …the lapsed twin the same (${la.code}; placed on: ${la.at || 'none'})`, la.code === 'pool_waits' && la.at === null, la);
  ck(`⑱ RED: the store before (s3) — the signed-out default's start fails on that login, never by the pool's name (${bso.code || 'no refusal'}); the lapsed one is placed on the lapsed login (${bla.at || 'none'}, ${bla.code || 'no refusal'})`, !!bso.code && bso.code !== 'pool_waits' && bso.at === null && bla.at === 'D' && !bla.code, { bso, bla }); }

// ⑲ (r5584 s4) THE PINNED REFUSAL: a start pinned on a member that cannot take it, every other member billing — the person is told to start it
// again once that account resets (nothing starts it by itself), never «it can start» as if it would
{ const w = world({ D: CREDITS_SPENT, Q: CREDITS_SPENT, X: PAYING_OUT }, 'never');
  const c = await quiet(() => w.eng.poolChooserForModel(w.P, { model: OPUS, pin: w.id.X }));
  const msg = c && c.refuse ? String(c.refuse.message || '') : '';
  ck(`⑲ (s4) the pinned refusal (${c && c.refuse ? c.refuse.code : JSON.stringify(c)}) tells the person to start it again once that account resets — nothing starts it by itself`, /pinned to cannot take it now/.test(msg) && /Start it again once that account resets \(nothing starts it by itself\)/.test(msg) && !/It can start once/.test(msg), msg.slice(0, 400)); }   // stale-pins: kept — an absence check: the old words are gone

// ⑳ (r5584 s5) THE TURN END KEEPS A STANDING STOP's WORDS WHEN ITS OWN PASS DID NOT RUN (the ten-second gate). The pool's default moved a
// moment ago (D → F: an un-forced pass waits 10 s after a default's switch); then F's quota is spent too, and a forced pass stops the
// conversation on D, parked nowhere (every member bills); its turn ends while it is still in its turn (no forced re-decide): its pass does
// not run — the stop's words stay while their fact holds; changed to «allow» under the same gate, they go.
// RED: (g)'s turn end wipes them though the conversation still waits
{ const gTurn = M.load(ENG_REL, anchored(engText, OWN_STOP, "    const ownStop = !ov && !!session._stoppedBy && session._stoppedBy.kind === 'pool-waits' && Number(session._stoppedBy.at) >= passAt;\n", "the turn end's kept stop → (g)'s"), 'turn-g');   // stale-pins: kept — the red plants the older form into its copy
  const gated = async (E, allow = false) => {
    const w = world({ D: CREDITS_SPENT, F: LIVE }, 'never', E), said = [];
    const pass = async () => { const o = console.log, wn = console.warn, er = console.error; console.log = console.warn = console.error = (...x) => said.push(x.map(String).join(' ').slice(0, 220)); try { await w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); } finally { console.log = o; console.warn = wn; console.error = er; } };
    await pass();   // the default moves off D (it bills) onto F: the ten-second gate closes
    const moved = w.tagOf(w.am.poolCurrent(w.P));
    fs.writeFileSync(path.join(w.cacheDir, w.id.F + '.json'), JSON.stringify(reading(CREDITS_SPENT)));   // …then F's quota is spent too (a credits member: it bills)
    const s = onBill(w, 'sess-gate-1');   // the conversation, on D by its own link
    await pass();   // forced: every member bills — it stops, parked nowhere
    const stopped = s._stoppedBy ? s._stoppedBy.kind : null, def = w.tagOf(w.am.poolCurrent(w.P)), onAfterPass = w.tagOf(w.am.poolCurrentFor(w.P, 'sess-gate-1'));
    if (allow) w.am.updatePool(w.P, { billedLastResort: 'allow' });
    s._isStreaming = true; s._turnState = 'running';   // still in its turn at the turn end (the idle authority comes later): no forced re-decide
    await quiet(() => w.eng.noteTurnEnd(s, null));
    return { moved, stopped, def, onAfterPass, on: w.tagOf(w.am.poolCurrentFor(w.P, 'sess-gate-1')), words: s._stoppedBy ? s._stoppedBy.kind : null, said: said.filter((l) => /\[pool\]|sess-gate-1/.test(l)).slice(0, 6) };
  };
  const n = await gated(engMod), a = await gated(engMod, true), t = await gated(gTurn);
  ck(`⑳ (s5) under the ten-second gate (the default moved → ${n.moved}, still ${n.def}), the turn end of a conversation the pool stopped (${n.stopped}, on ${n.on}) keeps the stop's words while their fact holds (${n.words})`, n.moved === 'F' && n.def === 'F' && n.stopped === 'pool-waits' && n.onAfterPass === 'D' && n.on === 'D' && n.words === 'pool-waits', n);
  ck(`⑳ …changed to «allow» under the same gate, the turn end takes them away (${a.words || 'none'})`, a.moved === 'F' && a.def === 'F' && a.stopped === 'pool-waits' && a.words === null, a);
  ck(`⑳ RED: (g)'s turn end wipes them though the conversation still waits (${t.words || 'none'})`, t.moved === 'F' && t.def === 'F' && t.stopped === 'pool-waits' && t.on === 'D' && t.words === null, t); }

// ㉑ (r5608 (2), r5623) THE MONEY OF A PIN IS ONE LAW, THE ONE-PRESS PIN'S, AND ONE FUNCTION DECIDES IT FOR BOTH PINS (spend-authorizer
// pinPaysOf, over the member's RAW reading): paid overage in use → 'overage'; its org bills usage credits past the quota, WHATEVER ITS QUOTA
// TODAY → 'credits'; the vendor stated that overage is refused → null (the one positive «no bill»); every other state → 'unknown'. The
// pin's row in a conversation's billing switcher says the two positive ones first, in a few words, and nothing for unknown or refused; the
// pin's own notice says the one press's three sentences made singular (the unknown one too). ONE TABLE, EVERY DOOR: the one press's plan
// (pinAllPlan), the single pin's notice (setConversationPin) and the page's row answer every seeded member alike — in both states of the
// setting. RED (the first form, b73a742ae: the one predicate's positive cases) says nothing of a credits member that still has quota;
// RED: an engine whose notice drops the money says it nowhere
{ const SA = require(path.join(REPO, 'src/spend-authorizer.js'));
  const PM = await import(path.join(REPO, 'src/lib/pool-priority-model.js'));
  const SCENE = { P: PAYING, C: CREDITS_SPENT, K: CREDITS_LIVE, R: { ...LIVE, refused: true }, N: LIVE, U: LIVE };   // U: its reading removed below (none at all)
  const WANT = { P: 'overage', C: 'credits', K: 'credits', R: null, N: 'unknown', U: 'unknown' };
  const OV = 'is billing paid overage now — this conversation will be billed there.', CR = 'can bill usage credits past its quota — this conversation will be billed there once its quota is spent.', UN = 'It is not known yet whether';
  const ROW = { overage: 'billing paid overage now', credits: 'can bill usage credits past its quota' };
  const fromNotice = (text) => (!text ? 'none' : text.includes(OV) ? 'overage' : text.includes(CR) ? 'credits' : text.includes(UN) ? 'unknown' : null);
  const doors = async (billing) => {
    const w = world({ D: LIVE, ...SCENE }, billing), s = onBill(w, 'sess-pin-money');
    fs.rmSync(path.join(w.cacheDir, w.id.U + '.json'), { force: true });   // no reading at all
    const raw = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id[tag] + '.json'), 'utf8')); } catch { return null; } };
    const out = {};
    for (const tag of Object.keys(SCENE)) {
      const law = SA.pinPaysOf(raw(tag));
      const press = (await quiet(() => w.eng.pinAllPlan(w.P, w.id[tag]))).pays;
      w.notices.length = 0; await quiet(() => w.eng.setConversationPin(s._webuiId, w.id[tag], { by: 'user' }));
      const said = w.notices.map((n) => n.text).filter((x) => /pinned to/.test(x)).join(' | ');
      out[tag] = { law, press: press === undefined ? 'absent' : press, notice: said ? fromNotice(said) : 'no notice', said };
    }
    const rows = Object.fromEntries(PM.poolSubmenuModel({ pool: { name: 'Team', currentName: 'acct-d', billedLastResort: billing, memberOptions: Object.keys(SCENE).map((k) => ({ id: w.id[k], name: 'acct-' + k.toLowerCase() })) }, auth: { poolTargetId: w.id.D, poolTarget: 'acct-d' }, pinId: null, live: true, applies: 'now', stateOf: () => null, paysOf: (id) => SA.pinPaysOf(raw(w.tagOf(id))) }).rows
      .filter((x) => x.act === 'pin').map((x) => [x.name.slice(5).toUpperCase(), x.notes[0] && x.notes[0].money ? x.notes[0].key : null]));
    return { out, rows, raw };
  };
  const n = await doors('never'), a = await doors('allow');
  const table = (d) => Object.keys(SCENE).map((k) => `${k} ${d.out[k].law}/${d.out[k].press}/${d.out[k].notice}/${d.rows[k] ? 'row' : '-'}`).join(' · ');
  const alike = (d) => Object.keys(SCENE).every((k) => d.out[k].law === WANT[k] && d.out[k].press === WANT[k] && d.out[k].notice === (WANT[k] === null ? null : WANT[k]));
  ck(`㉑ (r5623) ONE TABLE, EVERY DOOR — the law, the one press's plan and the single pin's notice answer every seeded member alike: paying → overage, credits past its quota and credits WITH quota → credits, refused → none, no statement and no reading → unknown (${table(n)})`, alike(n), n.out);
  ck(`㉑ …and the same under «allow»: it is the member's truth, not the setting's (${table(a)})`, alike(a) && JSON.stringify(Object.fromEntries(Object.entries(a.out).map(([k, v]) => [k, [v.law, v.press, v.notice]]))) === JSON.stringify(Object.fromEntries(Object.entries(n.out).map(([k, v]) => [k, [v.law, v.press, v.notice]]))), a.out);
  ck(`㉑ the pin's row says the two positive ones FIRST in a few words — «${ROW.overage}» on the paying member, «${ROW.credits}» on both credits members (with quota left too) — and nothing for unknown or refused, in both states`,
    n.rows.P === ROW.overage && n.rows.C === ROW.credits && n.rows.K === ROW.credits && ['R', 'N', 'U'].every((k) => n.rows[k] === null) && JSON.stringify(n.rows) === JSON.stringify(a.rows), { never: n.rows, allow: a.rows });
  ck(`㉑ unknown: nothing on the row, the unknown sentence in the notice («${(n.out.N.said.match(/It is not known yet[^|]*/) || [''])[0].slice(0, 120)}»); refused: nothing in both`,
    n.rows.N === null && n.out.N.notice === 'unknown' && n.rows.U === null && n.out.U.notice === 'unknown' && n.rows.R === null && n.out.R.notice === null, { N: n.out.N.said, U: n.out.U.said, R: n.out.R.said });
  // RED (the first form, b73a742ae): the one predicate's positive cases — memberBills over the reading, the tiers by its overage record —
  // say nothing of a credits member WITH quota left, on the row and in the notice (it only spoke once the quota was spent)
  const AP = require(path.join(REPO, 'src/account-pool-auto.js'));   // stale-pins: kept — the red plants the first form's law, from its words
  const firstForm = (id, u) => { if (!u || typeof u !== 'object' || typeof u.held === 'string') return null; const o = SA.overageState(u), one = new Set([id]); const sets = { creditsIds: o.mode === 'allowed' ? one : null, payingIds: o.inUse === 'yes' ? one : null }; return AP.memberBills(id, { readCache: () => u, nowSec: S, ...sets }) ? (sets.payingIds ? 'overage' : 'credits') : null; };
  ck(`㉑ RED: the first form says nothing of the credits member that still has quota (${firstForm('k', n.raw('K'))}) while the one press says ${n.out.K.press} for it — two pins, two answers`, firstForm('k', n.raw('K')) === null && n.out.K.press === 'credits');
  const noMoney = M.load(ENG_REL, anchored(engText, "  const money = pays && PIN_PAYS_KEYS[pays] ? PIN_PAYS_KEYS[pays] : null;   // r5608 (2) / r5623: the bill, said in the pin's own notice (the press's own law)\n", '  const money = null;\n', "the notice's money → none"), 'notice-no-money');
  { const w = world({ D: LIVE, P: PAYING, K: CREDITS_LIVE }, 'never', noMoney), s = onBill(w, 'sess-pin-money-red'); const said = [];
    for (const tag of ['P', 'K']) { w.notices.length = 0; await quiet(() => w.eng.setConversationPin(s._webuiId, w.id[tag], { by: 'user' })); said.push(w.notices.map((x) => x.text).filter((x) => /pinned to/.test(x)).join(' | ')); }
    ck('㉑ RED: an engine whose notice drops the money says it nowhere', said.every((x) => !!x && fromNotice(x) === null), said); }
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const KEYS = [ROW.overage, ROW.credits, '{member} ' + OV, '{member} ' + CR, 'It is not known yet whether {member} bills past its quota — this conversation may be billed there.'];
  ck('㉑ …its words in Chinese and in Japanese', KEYS.every((k) => typeof ZH[k] === 'string' && ZH[k].length > 0 && typeof JA[k] === 'string' && JA[k].length > 0), KEYS.filter((k) => !ZH[k] || !JA[k])); }

// ㉒ (r5632 (g)) THE SWITCHER's OWN ROWS — an account chosen directly, outside the pool — say the money too: the same law over the same
// reading (pool-priority-model pinRowWords over spend-authorizer pinPaysOf of the row's reading). RED: the direct row before (g)
{ const SA = require(path.join(REPO, 'src/spend-authorizer.js'));
  const PM = await import(path.join(REPO, 'src/lib/pool-priority-model.js'));
  const R = { P: reading(PAYING), C: reading(CREDITS_SPENT), K: reading(CREDITS_LIVE), X: reading({ ...LIVE, refused: true }), N: reading(LIVE), U: null };
  const said = Object.fromEntries(Object.entries(R).map(([k, u]) => [k, PM.pinRowWords(SA.pinPaysOf(u))]));
  ck(`㉒ a row's words of the money, by the one law: paying «${said.P}», credits past its quota and credits with quota «${said.C}» / «${said.K}»; refused, no statement, no reading say none`,
    said.P === 'billing paid overage now' && said.C === 'can bill usage credits past its quota' && said.K === said.C && [said.X, said.N, said.U].every((x) => x === null), said);
  const SL = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  const wired = (src) => src.includes("      const payW = pinRowWords(pinPaysOf(usageFor(a) || null));") && src.includes("rowHtml((cur ? '✓ ' : '') + a.name, suffix + (payW ? ' · ' + t(payW) : ''), usageHint(usageFor(a), estA))");
  ck('㉒ the switcher\'s row of an account chosen directly says them after its name, from the reading it already shows', wired(SL));
  const before = anchored(SL, "      const payW = pinRowWords(pinPaysOf(usageFor(a) || null));   // r5632 (g): an account chosen directly says its money too — the pin's one law, the same reading\n      items.push({ labelHtml: rowHtml((cur ? '✓ ' : '') + a.name, suffix + (payW ? ' · ' + t(payW) : ''), usageHint(usageFor(a), estA)), action: () => { if (!cur) doSwitch(a.id, a.name); } });\n", "      items.push({ labelHtml: rowHtml((cur ? '✓ ' : '') + a.name, suffix, usageHint(usageFor(a), estA)), action: () => { if (!cur) doSwitch(a.id, a.name); } });\n", 'the direct row before (g)');   // stale-pins: kept — the red plants the older form into its text
  ck('㉒ RED: the direct row before (g) carries its suffix alone — no money', !wired(before)); }

// ㉓ (r5637 (2), (3)) THE OPEN CONVERSATION SAYS THE POOL's STOP WHERE IT ALREADY SAYS IT WAITS: the chat status bar's auto-continue chip,
// in the card's own words (stopped-by chipWords), read from the MARK the server hands — auto-resume statusFor's `stopped`, only when the
// mark is the pool's own; the engine re-sends that status when the pool's mark is written, replaced or cleared; and the journal names
// every stop kind as itself (the pool's own stop was journaled «an overloaded model»). Each with its red
{ const AR = require(path.join(REPO, 'src/server/auto-resume.js'));
  const statusOf = (mark, ARmod = AR) => { const s = { mode: 'chat', backend: 'claude', pty: {}, _isStreaming: false, _stoppedBy: mark }; const ar = ARmod.create({ dataDir: scratchDir('pool-never-bill-ar2'), activeSessions: new Map([['s1', s]]), serverSetting: () => true, sendToSession: () => true }); return ar.statusFor('s1'); };
  const POOL = { kind: 'pool-waits', at: NOW, memberId: 'm1', said: null }, QUOTA = { kind: 'quota', at: NOW, resetsAt: NOW + 3600e3 }, OVER = { kind: 'overload', at: NOW };
  const sp = statusOf(POOL), sq = statusOf(QUOTA), sn = statusOf(null);
  ck(`㉓ the auto-continue status hands the pool's own MARK (${sp.stopped && sp.stopped.kind}) — and none for a usage limit's stop or no stop (${!!sq.stopped}, ${!!sn.stopped})`, !!sp.stopped && sp.stopped.kind === 'pool-waits' && !sq.stopped && !sn.stopped, { sp: sp.stopped, sq: sq.stopped });
  const AR_SRC = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8');
  const ARold = M.load('src/server/auto-resume.js', anchored(AR_SRC, "      // B-87fd (1), 主开发 r5637 (2): THE POOL's OWN STOP is said where the open conversation says it waits — the MARK (what a person\n      // reads, r5570 N2), handed only when it is the pool's own; the client says the card's words (src/stopped-by.js chipWords)\n      ...(session && (normalizeStoppedBy(session._stoppedBy) || {}).kind === 'pool-waits' ? { stopped: normalizeStoppedBy(session._stoppedBy) } : {}),\n", '', "the status's mark (before r5637)"), 'ar-no-mark');
  ck('㉓ RED: the status before r5637 hands no mark — the open conversation could not say the pool\'s stop', !statusOf(POOL, ARold).stopped);
  const SB_SRC = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf8');
  const chipSays = (src) => src.includes("      const poolStop = !a.armed && a.stopped && a.stopped.kind === 'pool-waits' ? stoppedChipWords(a.stopped, t) : null;\n") && src.includes("(a.armed || poolStop ? chip : inDoor)('autoresume'") && src.includes("${poolStop ? ' ' + escHtml(poolStop.text) : arLabel}") && src.includes('      if (poolStop) title = title.slice(0, title.length - titleBeforeRecord.length) + poolStop.tip;');
  ck('㉓ the chat status bar\'s auto-continue chip says the card\'s own words on row 1 when the mark is the pool\'s (its tip the card\'s tip): no new control', chipSays(SB_SRC));
  ck('㉓ RED: the chip before r5637 says nothing of the pool\'s stop', !chipSays(anchored(SB_SRC, "      const poolStop = !a.armed && a.stopped && a.stopped.kind === 'pool-waits' ? stoppedChipWords(a.stopped, t) : null;\n", '', 'the chip\'s pool stop (before r5637)')));
  // the engine re-sends the status: through the REAL engine's noteStoppedBy / clearStoppedBy, the auto-resume's refreshStatus counted
  const resent = async (E) => {
    const w = world({ D: CREDITS_SPENT }, 'never', E), s = onBill(w, 'sess-chip-1'), seen = [];
    w.autoResume.refreshStatus = (id) => seen.push(id);
    const said = [];
    { const o = console.log; console.log = (...x) => said.push(x.map(String).join(' ')); try { w.eng.noteStoppedBy(s, POOL); w.eng.clearStoppedBy(s, 'test'); w.eng.noteStoppedBy(s, QUOTA); w.eng.noteStoppedBy(s, OVER); } finally { console.log = o; } }
    return { seen: seen.length, said: said.filter((l) => /\[stopped-by\] sess-chip-1: stopped by/.test(l)) };
  };
  const r = await resent(engMod);
  ck(`㉓ the engine re-sends the open conversation's status when the pool's mark is written and when it is cleared — never for another kind (${r.seen} re-sends)`, r.seen === 2, r);
  ck(`㉓ the journal names every stop kind as itself: «${r.said.map((l) => l.replace(/^.*stopped by /, '')).join('» · «')}»`, r.said.length === 3 && /stopped by the pool's own setting \(it waits rather than bill\)$/.test(r.said[0]) && /stopped by a usage limit/.test(r.said[1]) && /stopped by an overloaded model$/.test(r.said[2]), r.said);
  const noResend = M.load(ENG_REL, anchored(anchored(engText, "  if (f.kind === 'pool-waits' || was === 'pool-waits') { try { getAutoResume()?.refreshStatus?.(session._webuiId); } catch { } }   // r5637 (2): the open conversation's chip follows the pool's mark\n", '', 'the re-send at a written mark'), "  if (was === 'pool-waits') { try { getAutoResume()?.refreshStatus?.(session._webuiId); } catch { } }   // r5637 (2): the pool's words go from the open conversation too\n", '', 'the re-send at a cleared mark'), 'no-resend');
  const oldJournal = M.load(ENG_REL, anchored(engText, "  console.log(`[stopped-by] ${session._webuiId || '?'}: stopped by ${STOP_JOURNAL_WORDS[f.kind] || `a stop of kind «${f.kind}»`}${f.resetsAt ? ` (resets ${new Date(f.resetsAt).toISOString()})` : ''}`);\n", "  console.log(`[stopped-by] ${session._webuiId || '?'}: stopped by ${f.kind === 'quota' ? 'a usage limit' : 'an overloaded model'}${f.resetsAt ? ` (resets ${new Date(f.resetsAt).toISOString()})` : ''}`);\n", "the journal's two words (before r5637)"), 'journal-two-words');   // stale-pins: kept — the red plants the older form into its copy
  const rn = await resent(noResend), rj = await resent(oldJournal);
  ck(`㉓ RED: an engine that does not re-send leaves the open conversation's chip on its old words (${rn.seen} re-sends)`, rn.seen === 0, rn);
  ck(`㉓ RED: the journal before r5637 named the pool's own stop «an overloaded model» («${(rj.said[0] || '').replace(/^.*stopped by /, '')}»)`, /stopped by an overloaded model$/.test(rj.said[0] || ''), rj.said);
  // r5656 (3): the pool's mark REPLACED by a usage limit's, no clear between — the status is re-sent at the replace too (the `was` clause)
  const replaced = async (E) => { const w = world({ D: CREDITS_SPENT }, 'never', E), s = onBill(w, 'sess-chip-2'), seen = []; w.autoResume.refreshStatus = (id) => seen.push(id);
    const o = console.log; console.log = () => {}; try { w.eng.noteStoppedBy(s, POOL); w.eng.noteStoppedBy(s, QUOTA); } finally { console.log = o; } return seen.length; };
  const rr = await replaced(engMod);
  ck(`㉓ a pool mark replaced by a usage limit's (no clear between) re-sends the status at the write AND at the replace (${rr} re-sends)`, rr === 2, rr);
  const noWas = M.load(ENG_REL, anchored(engText, "  if (f.kind === 'pool-waits' || was === 'pool-waits') { try { getAutoResume()?.refreshStatus?.(session._webuiId); } catch { } }", "  if (f.kind === 'pool-waits') { try { getAutoResume()?.refreshStatus?.(session._webuiId); } catch { } }", 'the re-send at a replaced pool mark'), 'no-was-resend');
  const rw = await replaced(noWas);
  ck(`㉓ RED: an engine without the replace's clause leaves the chip on the pool's words once a usage limit's mark replaces it (${rw} re-send)`, rw === 1, rw); }

// ㉓b (主开发 r5656) THE CHIP PROMISES NOTHING A POOL's STOP DOES NOT DO — the REAL bar (src/lib/chat-status-bar.js) under a fake DOM, rendered
// through the statuses the server hands as the mark moves: the pool's own stop is NOT drawn armed (nothing continues it by itself) and its
// press says its tip with NO act (turning auto-continue on would answer «resumes itself when the limit resets»); a record of waiting
// continues unread or damaged keeps its sentence FIRST; a cleared mark takes the words away; a usage limit's mark replacing it draws the
// armed chip with its act as ever. RED: the chip before r5656 (armed look, the act offered, the record's sentence replaced)
{ class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = new Map(); this.childNodes = []; this.parentNode = null; this._html = ''; this.style = {}; this.dataset = {}; }
    get children() { return this.childNodes.filter((n) => n instanceof El); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); } getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); } removeAttribute(k) { this.attrs.delete(k); }
    get className() { return this.getAttribute('class') || ''; } set className(v) { this.setAttribute('class', v); }
    get title() { return this.getAttribute('title') || ''; }
    get innerHTML() { return this._html; } set innerHTML(h) { this._html = String(h); }
    get textContent() { return this._html.replace(/<[^>]*>/g, ''); } set textContent(v) { this._html = String(v); }
    appendChild(n) { return this.insertBefore(n, null); }
    append(...ns) { for (const n of ns) this.appendChild(n); }
    insertBefore(n, ref) { if (n.parentNode) n.parentNode.removeChild(n); const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
    removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    addEventListener() {} get isConnected() { return true; }
  }
  const saved = { document: globalThis.document, gcs: globalThis.getComputedStyle };
  globalThis.document = { createElement: (tag) => new El(tag), addEventListener() {}, removeEventListener() {} };
  globalThis.getComputedStyle = () => ({ position: 'relative', minWidth: '0' });
  const SB_REL = 'src/lib/chat-status-bar.js', SB_NOW = fs.readFileSync(path.join(REPO, SB_REL), 'utf8');
  const { t: tI } = await import(pathToFileURL(path.join(REPO, 'src/lib/i18n.js')).href);
  const SBW = require(path.join(REPO, 'src/stopped-by.js'));
  const POOLM = { kind: 'pool-waits', at: NOW, memberId: 'm1', said: null }, words = SBW.chipWords(POOLM, tI);
  const HELD = 'The record of waiting continues could not be read — nothing continues by itself until it reads; VibeSpace reads it again every few minutes.';
  const DAMAGED = 'The record of waiting continues was damaged; its damaged bytes are kept beside it as ar.json.bad-1.';
  /** one bar over a sequence of statuses → after each: the row-1 chip (its class, words, tip) or null, and its press's panel rows */
  const drive = (mod, statuses) => {
    const bar = new mod.ChatStatusBar({ send() {} }, 'sid-pool-chip', { backend: 'claude', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
    const box = new El('div'); box.getBoundingClientRect = () => ({ left: 0, top: 0, right: 800, bottom: 40, width: 800, height: 40 });
    box.querySelector = (sel) => box.children.find((c) => ('.' + c.className.split(' ').join('.')).includes(sel)) || null;
    bar._popupContainer = box;
    return statuses.map((st) => {
      bar.setAutoResume(st);
      const el = bar.element.children.find((c) => c.getAttribute('data-chip') === 'autoresume') || null;
      if (!el) return null;
      el.getBoundingClientRect = () => ({ left: 100, top: 0, right: 220, bottom: 30, width: 120, height: 30 });
      for (const d of box.children.filter((c) => c.className === 'chat-status-dropdown')) d.remove();
      bar._onClick({ target: { closest: (sel) => (sel === '.chat-status-autoresume' ? el : null) }, stopPropagation() {} });
      const dd = box.children.find((c) => c.className === 'chat-status-dropdown');
      return { cls: el.className, text: el.textContent.trim(), tip: el.title, panel: dd ? dd.children.map((c) => c.className.split(' ').pop() + ': ' + c.textContent) : null };
    });
  };
  const SEQ = [
    { enabled: false, armed: false, stopped: POOLM },                                   // the pool's own stop
    { enabled: false, armed: false },                                                   // its mark cleared
    { enabled: false, armed: false, stopped: POOLM },                                   // the pool's stop again…
    { enabled: true, armed: true, watch: false, resetsAt: NOW + 3600e3 },               // …replaced by a usage limit's mark: armed, as ever
    { enabled: false, armed: false, held: 'unreadable', stopped: POOLM },               // the record unread, the pool's stop
    { enabled: false, armed: false, lost: 'ar.json.bad-1', stopped: POOLM },            // the record damaged, the pool's stop
  ];
  const sbNow = await import(pathToFileURL(path.join(REPO, SB_REL)).href);   // the REAL bar
  const [pool, cleared, , quota, held, lost] = drive(sbNow, SEQ);
  const onlyTip = (x) => !!x && Array.isArray(x.panel) && x.panel.length === 1 && /^chat-status-autoresume-note: /.test(x.panel[0]);
  ck(`㉓b the pool's own stop: row 1 says the card's words («${pool && pool.text}»), its tip the card's tip, and it is NOT drawn armed (${pool && pool.cls})`, !!pool && pool.text === words.text && pool.tip === words.tip && !/chat-status-autoresume-armed|chat-status-autoresume-on/.test(pool.cls), pool);
  ck('㉓b …its press says the pool\'s tip and offers NO act (no «Turn auto-continue on», whose answer promises a resume at the reset)', onlyTip(pool) && pool.panel[0] === 'chat-status-autoresume-note: ' + words.tip, pool && pool.panel);
  ck('㉓b a cleared mark takes the pool\'s words away: the chip leaves row 1 (not armed: a row of the conversation settings)', cleared === null, cleared);
  ck(`㉓b a usage limit's mark replacing the pool's: the armed chip with its time and its act, as ever (${quota && quota.text})`, !!quota && /chat-status-autoresume-armed/.test(quota.cls) && /continues at/.test(quota.text) && !quota.text.includes(words.text) && Array.isArray(quota.panel) && quota.panel.some((r) => /^chat-status-autoresume-act: Turn auto-continue off$/.test(r)), quota);
  ck('㉓b the record of waiting continues UNREAD under the pool\'s stop: its sentence first, the pool\'s tip after it', !!held && held.tip === HELD + ' ' + words.tip && onlyTip(held), held && held.tip);
  ck('㉓b the record DAMAGED under the pool\'s stop: its sentence (naming its kept copy) first, the pool\'s tip after it', !!lost && lost.tip.startsWith(DAMAGED) && lost.tip.endsWith(' ' + words.tip) && onlyTip(lost), lost && lost.tip);
  // RED: the chip before r5656 — the armed look, the act behind its press, the pool's tip in place of the record's sentence
  const before = anchored(anchored(anchored(SB_NOW,
    "      const arState = a.armed ? ' chat-status-autoresume-armed' : poolStop ? '' : (a.enabled ? ' chat-status-autoresume-on' : ' chat-status-dim');\n",
    "      const arState = a.armed || poolStop ? ' chat-status-autoresume-armed' : (a.enabled ? ' chat-status-autoresume-on' : ' chat-status-dim');\n", 'the chip\'s look (before r5656)'),   // stale-pins: kept — the red plants the chip before r5656
    "      if (this._autoResumePoolStop) { dropdown.append(note); return; }\n", '', 'the press under the pool\'s stop (before r5656)'),
    "      if (poolStop) title = title.slice(0, title.length - titleBeforeRecord.length) + poolStop.tip;   // (not armed) the record's sentence, if any, then the pool's\n", "      if (poolStop) title = poolStop.tip;\n", 'the record\'s sentence first (before r5656)');   // stale-pins: kept — the red plants the chip before r5656
  const sbOld = await import(pathToFileURL(M.write(SB_REL, before, 'chip-before-r5656', { esm: true })).href);
  const [opool, , , , oheld] = drive(sbOld, SEQ);
  ck('㉓b RED: the chip before r5656 draws the pool\'s stop ARMED and its press offers «Turn auto-continue on»', !!opool && /chat-status-autoresume-armed/.test(opool.cls) && Array.isArray(opool.panel) && opool.panel.some((r) => /^chat-status-autoresume-act: Turn auto-continue on$/.test(r)), opool);
  ck('㉓b RED: …and under an unread record its tip is the pool\'s alone (the record\'s sentence replaced)', !!oheld && oheld.tip === words.tip, oheld && oheld.tip);
  globalThis.document = saved.document; globalThis.getComputedStyle = saved.gcs; }

// ㉔ (B-87fd, THE SERVER-SIDE RESTART: the owner's «可以», 2026-11-28; 主开发 r5804 / r5913) THE RESTART's DOOR — the REAL engine's sendColdRestart
// over a COLD pool's conversation, its hub road through a REAL resume line (src/server/resume-line.js createResumeLine, a stand-in reopen):
//  · a page that has it OPEN keeps its own restart: the request to THAT page alone (a second connected page is not asked), ONE count;
//  · no such page ⇒ the HUB: its place in the line first, then (inside it) its count, its own end, the exit, the resume — the mode chat,
//    the move's model, recorded as the pool's restart; ONE count; «restarted» never said by the door before a resumed conversation exists;
//  · a batch larger than the line's room ends only what has a place running; past the room, nothing ended, its wait said;
//  · a terminal conversation: nothing ended, it waits for a page; a failed resume: no «restarted», its own line; a failed end: the count
//    released, nothing said; a move judged WHERE IT LANDS (a member billing paid overage left for a free one is not refused);
//  · AT THE CAP refused, NOTHING killed, said once an episode. REDs: a door without the count; a door judging the link, not the target
//  · (主开发 r5961) the hub's end goes as the POOL's (by kind 'pool' — its record a restart's: test-end-obeys-verdict ⑧); a failed end says
//    its wait; (a) a window that no longer addresses the conversation (a clear) does nothing at its start — RED without that judge; (c) the
//    resume LANDS on the member judged and charged (its own chooser asked at the reopen) — RED without the carry — and a member that left
//    the pool while the place waited is caught at its start; (d) a place that only JOINED another asker's entry is a wait; (e) a cross
//    move with no page at all goes to the hub's road — RED today's page-only check
{ const RL = require(path.join(REPO, 'src/server/resume-line.js'));
  const holder = { road: null };
  const mkRoad = (w, { endOk = true, resumeOk = true, maxStarts = 2, perAskerMax = 20 } = {}) => {
    const r = { ended: [], reopened: [], bys: [] };
    r.end = async (target, by) => { r.ended.push(target.sessionId); r.bys.push(by || null); if (endOk) w.sessions.delete(target.sessionId); return { ok: endOk }; };
    r.reopen = async (item, o) => { r.reopened.push({ key: item.sessionKey, model: item.model || null, by: o && o.by }); return resumeOk ? { ok: true } : { ok: false, code: 'resume-refused' }; };
    r.line = RL.createResumeLine({ start: (e) => (e.payload && typeof e.payload.run === 'function' ? e.payload.run(e) : Promise.resolve({ ok: false })), maxStarts, perAskerMax, log: () => { } });
    return r; };
  const cold = (E = engMod, { scene = { D: LIVE, Q: LIVE }, road = {}, extra = {} } = {}) => { const w = world(scene, undefined, E, AccountManager, { getRestartRoad: () => holder.road, restartExitWaitMs: 300, restartSettleMs: 0, ...extra }); w.am.updatePool(w.P, { hot: false }); holder.road = mkRoad(w, road); return w; };
  const conv = (w, sid, { page = null, mode = 'chat' } = {}) => { const s = onBill(w, sid); s.claudeSessionId = 'c-' + sid; s.mode = mode; if (page) s.clients = new Map([[page, {}]]); return s; };
  const target = (sid, more = {}) => [{ serverId: sid, backend: 'claude', backendSessionId: 'c-' + sid, cwd: '/tmp/restart-door', name: 'work', host: null, ...more }];
  const countOfKey = (w, key) => { const v = w.eng.spendGuard.authorize({ reason: 'pool-restart', session: null, identity: { key, name: key }, hold: false }); return v && v.counts ? v.counts.hour : -1; };
  const countOf = (w, sid) => countOfKey(w, w.am.poolCurrentFor(w.P, sid));
  const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 25)); } return fn(); };
  // B-7e49 (主开发 r8972, lane bl-ci — THE MONEY SUITE APART): an absence here is NO BILLED TURN STARTED. Its wait ends on the ENGINE's
  // OWN DECISION SAID — the hub restart road's journal line for that conversation («its move was not made …», «restarted by the hub
  // on …», «… ended as that person's end», «the hub's restart … did not end it») — then a quiet window never shorter than that road's
  // longest deferral: restartExitWaitMs (300 ms in this world; restartSettleMs 0; the resume line has no idle clock — the next place
  // starts when the one before it ended). The old bound stays the ceiling; a red whose effect IS made sees it inside the same wait
  // 主开发 r9030: the window is TWICE the road's longest deferral, both read from the world's own values (never typed as one of
  // them, no margin); these scenes' world takes a shorter exit wait (100 ms; its settle 0) so the row stays under ten seconds — the
  // ends here confirm at once (the end road deletes the conversation in its own call), so the exit wait is only the road's ceiling
  const SCENE_EXIT_WAIT_MS = 100, SCENE_SETTLE_MS = 0;
  const sceneWorld = Object.freeze({ restartExitWaitMs: SCENE_EXIT_WAIT_MS, restartSettleMs: SCENE_SETTLE_MS });
  const ROAD_QUIET_MS = 2 * Math.max(sceneWorld.restartExitWaitMs, sceneWorld.restartSettleMs);
  const roadSaid = [];
  { const log0 = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && a[0].startsWith('[pool] restart ')) roadSaid.push(a[0]); return log0(...a); }; }   // SUITE-WIDE from here (the round's should, wf_88c690b2-418): the engine's own one-string lines only, never String() of an argument
  const roadDecided = async (n0, sid, effect, ceilingMs) => {
    const line = () => roadSaid.slice(n0).find((l) => l.includes(`/${sid}: `)) || null;
    await until(() => effect() || !!line(), ceilingMs);
    const said = line();
    if (said && !effect()) await until(effect, ROAD_QUIET_MS);
    return { fact: said ? said.replace(/^\[pool\] restart [^ ]*?: /, '') : null, effect: effect() };
  };
  // the decision NAMED from a fixed set (the line itself carries the world's ids: a check's name stays the same run to run)
  const DECISIONS = [[/its move was not made/, 'its move was not made'], [/restarted by the hub/, 'restarted by the hub'], [/ended as that person's end/, 'ended as that person\'s end'], [/did not end it|ended it but its resume did not answer/, 'the hub\'s restart did not finish']];
  const factWords = (d) => { const name = d && d.fact ? (DECISIONS.find(([re]) => re.test(d.fact)) || [null, 'another line of its road'])[1] : null; return name ? `its wait ended on the engine's own line «${name}», then ${ROAD_QUIET_MS} ms quiet (twice the road's longest deferral: its exit wait ${sceneWorld.restartExitWaitMs} ms in this world, its settle ${sceneWorld.restartSettleMs} ms)` : 'NO line of the engine said for it: the old bound ended its wait'; };
  const page = () => ({ readyState: 1, sent: [], send(x) { this.sent.push(String(x)); } });
  const restartedSaid = (w) => w.notices.some((n) => /^pool-restart-.*-restarted-\d+$/.test(n.key));
  // the page that has it open — and a second connected page that does not
  { const other = page(), shows = page(), w = cold(engMod, { extra: { wss: { clients: new Set([other, shows]) } } }), sid = 'sess-rs-page';
    conv(w, sid, { page: shows }); const c0 = countOf(w, sid);
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    ck(`㉔ a page that has the conversation OPEN keeps its own restart: THAT page alone is asked (${shows.sent.length}), a second connected page is not (${other.sent.length}), the hub ends nothing, ONE count (${c0} → ${countOf(w, sid)})`,
      r.page.length === 1 && r.hub.length === 0 && shows.sent.length === 1 && /"type":"pool-auto-switched"/.test(shows.sent[0]) && other.sent.length === 0 && holder.road.ended.length === 0 && countOf(w, sid) === c0 + 1, r); }
  // no page: the hub, inside its place in the line
  { const w = cold(), sid = 'sess-rs-hub'; conv(w, sid); const c0 = countOf(w, sid);
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { model: 'deepseek-chat' })));
    await until(() => holder.road.reopened.length > 0);
    const re = holder.road.reopened[0] || {};
    const by0 = holder.road.bys[0] || {};
    ck(`㉔ with no page that has it open the HUB restarts it inside its place in the line: its own end (${holder.road.ended.join(',')}) sent as the POOL's (kind ${by0.kind}, never a person's), the resume (${re.key}) recorded as the pool's (${re.by}), carrying the move's model (${re.model}), ONE count (${c0} → ${countOf(w, sid)})`,
      r.hub.length === 1 && holder.road.ended.join() === sid && by0.kind === 'pool' && by0.actBy === 'pool-restart' && re.key === 'claude:c-' + sid && re.by === 'pool-restart' && re.model === 'deepseek-chat' && countOf(w, sid) === c0 + 1, { r, re, by0 });
    ck('㉔ …and the door says «restarted» to nobody itself: the word is owed to the RESUMED conversation (said when it exists, after its resume answered)', !restartedSaid(w), w.notices.map((n) => n.key)); }
  // a batch larger than the line's room: only what has a place RUNNING is ended
  { const w = cold(engMod, { road: { maxStarts: 2, perAskerMax: 1 } }), ids = ['b1', 'b2', 'b3', 'b4', 'b5'].map((x) => 'sess-rs-' + x);
    for (const sid of ids) conv(w, sid);
    let hold = null; holder.road.reopen = (item, o) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); hold = hold || []; hold.push(() => res({ ok: true })); });
    const r = quietSync(() => w.eng.sendColdRestart(w.P, ids.flatMap((sid) => target(sid))));
    await until(() => holder.road.reopened.length >= 2);
    const endedWhileRunning = holder.road.ended.length;
    ck(`㉔ a BATCH larger than the line's room (5 asked, the line runs 2 and holds 1): only what has a place running is ended (${endedWhileRunning}), the two past its room are not ended and say they wait (${r.waits.length})`,
      endedWhileRunning === 2 && r.hub.length === 3 && r.waits.length === 2 && r.waits.every((x) => x.why === 'line_full') && ids.slice(3).every((sid) => w.sessions.has(sid)), { ended: holder.road.ended, waits: r.waits });
    for (const f of hold || []) f(); }
  // r6721 + r6742: WHEN NOTHING LANDS, NOTHING IS ASKED, NOTHING IS ENDED, NOTHING IS COUNTED — a wait by name BEFORE the guard, on the
  // hub's road (its member read again at its place) and on the page's road; the wait's own words are the line (no guard refusal is made).
  //  · the conversation's member taken while its place waited (its link gone: unplaced) — RED: a door that asks the guard there anyway;
  //  · the same with a process still HELD on a member that exists (its stamp — the guard answers through the hold and allows): RED: the
  //    hub's road then ENDS the person's live conversation and reopens it with nothing carried;
  //  · the page's twin (a page has it open, its member already gone): RED: the page is asked and the restart counted
  { const NOTHING_HUB = "  if (!landsNow) { try { s._heldRestartAskedAt = 0; } catch { } restartWait(poolId, t, s, 'waitsNothing', 'nothing-lands'); waited('nothing-lands'); return { ok: false, why: 'nothing lands: no member of the pool is placed for it now — nothing asked, ended or counted' }; }\n";
    const NOTHING_DOOR = "    if (!landsOn) { out.waits.push({ serverId: t.serverId, why: 'nothing-lands' }); restartWait(poolId, t, s, 'waitsNothing', 'nothing-lands'); continue; }\n";
    const engAskHub = M.load(ENG_REL, anchored(engText, NOTHING_HUB, '', 'the hub asks the guard when nothing lands'), 'nothing-hub-asks');
    const engAskDoor = M.load(ENG_REL, anchored(anchored(engText, NOTHING_DOOR, '', 'the door asks the guard when nothing lands'), NOTHING_HUB, '', 'the hub asks too'), 'nothing-door-asks');
    const heldOn = (w, sid, D) => { const was = w.am.poolMemberOfSession.bind(w.am); w.am.poolMemberOfSession = (pid, sess, k) => (sess && sess._webuiId === sid ? { id: D, held: true, origin: 'stamp' } : was(pid, sess, k)); };   // its process HOLDS D (a stamp — a harness that cannot switch hot)
    const unplace = (w, sid, D) => { try { fs.unlinkSync(w.am.sessionPoolLinkPath(w.P, sid)); } catch { } const rec = w.am._state.accounts.find((x) => x.id === w.P); w.am._unplace(rec, sid, D, null); w.am._save(); };
    const asking = (w) => { const asks = []; const g = w.eng.spendGuard, orig = g.authorize; g.authorize = (q) => { const v = orig.call(g, q); if (q && q.reason === 'pool-restart' && q.session) asks.push({ key: (q.identity && q.identity.key) || null, why: v && v.ok ? 'ok' : (v && v.why) }); return v; }; return asks; };
    const said = (w) => w.notices.some((n) => /-waitsNothing-\d+$/.test(n.key));
    const stale = async (E, { held = false } = {}) => { const w = cold(E, { road: { maxStarts: 1 } }), sid = 'sess-rs-gone'; conv(w, sid); const D = w.id.D, c0 = countOfKey(w, D);
      if (held) heldOn(w, sid, D);
      let release = null; holder.road.line.submit({ target: 'claude:c-blocker', by: 'inbox-reply', payload: { run: () => new Promise((res) => { release = () => res({ ok: true }); }) } });
      const asks = asking(w);
      await until(() => !!release, 2000);   // the blocker holds the line's one start (its run has begun)
      const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
      unplace(w, sid, D);   // its member taken while the place waited
      if (release) release(); await until(() => asks.length > 0 || said(w), 3000); await until(() => false, 100);
      return { hub: r.hub.length, asks, ended: holder.road.ended.includes(sid), live: w.sessions.has(sid), counted: countOfKey(w, D) - c0, said: said(w), D }; };
    const now = await stale(engMod), red = await stale(engAskHub);
    ck(`㉔ r6742: its member taken while its place waited — nothing lands: NOTHING ASKED (${now.asks.length} guard asks), nothing ended (${now.ended}), nothing counted (${now.counted}), the wait's own words said (${now.said})`, now.hub === 1 && now.asks.length === 0 && !now.ended && now.live && now.counted === 0 && now.said, now);
    ck(`㉔ RED: a hub road that asks the guard when nothing lands (${red.asks.length} ask(s), «${(red.asks[0] || {}).why}»)`, red.asks.length >= 1, red);
    const nowH = await stale(engMod, { held: true }), redH = await stale(engAskHub, { held: true });
    ck(`㉔ r6742: …a process still HELD on a member that exists, its link gone — nothing asked (${nowH.asks.length}), the live conversation NOT ended (${nowH.ended}), nothing counted (${nowH.counted}), the wait said`, nowH.hub === 1 && nowH.asks.length === 0 && !nowH.ended && nowH.live && nowH.counted === 0 && nowH.said, nowH);
    ck(`㉔ RED: …the guard answers through the hold («${(redH.asks[0] || {}).why}») and the hub's road ENDS the person's live conversation (${redH.ended}) with nothing carried`, redH.asks.length >= 1 && redH.asks[0].why === 'ok' && redH.ended === true, redH);
    // the page's twin: a page has it open and its member is already gone (held on D)
    const pageTwin = async (E) => { const pg = page(), w = cold(E, { extra: { wss: { clients: new Set([pg]) } } }), sid = 'sess-rs-page-gone'; conv(w, sid, { page: pg }); const D = w.id.D, c0 = countOfKey(w, D);
      heldOn(w, sid, D); unplace(w, sid, D); const asks = asking(w);
      const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => false, 50);
      return { page: r.page.length, sent: pg.sent.filter((x) => /pool-auto-switched/.test(x)).length, asks, counted: countOfKey(w, D) - c0, waits: r.waits.map((x) => x.why), said: said(w), live: w.sessions.has(sid) }; };
    const pNow = await pageTwin(engMod), pRed = await pageTwin(engAskDoor);
    ck(`㉔ r6742: the PAGE's twin — its member gone, its process held: nothing asked (${pNow.asks.length}), the page NOT asked (${pNow.sent}), nothing counted (${pNow.counted}), a wait by name (${pNow.waits.join(',')}) in its own words`, pNow.page === 0 && pNow.sent === 0 && pNow.asks.length === 0 && pNow.counted === 0 && pNow.waits.join() === 'nothing-lands' && pNow.said && pNow.live, pNow);
    ck(`㉔ RED: a page road that asks the guard when nothing lands — the guard allows through the hold, the page is asked (${pRed.sent}) and the restart counted (${pRed.counted})`, pRed.asks.length >= 1 && pRed.sent === 1 && pRed.counted === 1, pRed); }
  // a terminal conversation: nothing ended, it waits for a page
  { const w = cold(), sid = 'sess-rs-term'; conv(w, sid, { mode: 'terminal' });
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => false, 50);
    ck('㉔ a TERMINAL conversation keeps the page\'s road: the hub ends nothing, it waits for a page that has it open (said)', r.hub.length === 0 && r.waits.length === 1 && r.waits[0].why === 'terminal' && holder.road.ended.length === 0 && w.sessions.has(sid) && w.notices.some((n) => /-waitsTerminal-\d+$/.test(n.key)), r); }
  // B-ca30 unit 1 (主开发 r9377 (3), r9382): A PERSON IS TOLD WHEN A TERMINAL CONVERSATION KEEPS PAYING — the REAL For-you store
  // (src/user-todos.js) over a scratch folder. A terminal conversation on D, whose raw reading says paid overage IN USE, waits for a page:
  // ONE item under ITS OWN key (the row's «Go to this session» opens its window) with its words; the next wait files none; a hub RESTART
  // (a new store over the same folder) finds it and files none; a member that does not bill (credits allowed, not in use) files none;
  // its END by the pool's pass — moved, ended, stopped billing. REDs: the release's wait (no item); a bill read off the credits set
  { const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
    const td = { m: null, dir: null, gen: 0 }; let tdN = 0;
    const freshTodos = () => { td.dir = path.join(scratchDir('pool-never-bill-engine'), 'todos-ca30-' + (++tdN)); fs.mkdirSync(td.dir, { recursive: true }); td.m = new UserTodoManager({ dataDir: td.dir, expirySweepMs: 0 }); };
    const termWorld = (scene, E = engMod) => { freshTodos(); const gen = ++td.gen; return cold(E, { scene, extra: { getUserTodos: () => (td.gen === gen ? td.m : null) } }); };   // its OWN store only: an older world answers none
    const itemsOf = (sid) => td.m.openItems().filter((i) => i.sessionKey === 'claude:c-' + sid && typeof i.itemKey === 'string' && i.itemKey.startsWith('pool-terminal-paying:'));
    const waitOnce = (w, sid) => quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-pay'; conv(w, sid, { mode: 'terminal' });
      waitOnce(w, sid); const one = itemsOf(sid);
      ck(`B-ca30 ① a TERMINAL conversation on a member billing paid overage, waiting for a page: ONE For-you notice under its OWN key (its row's «Go to this session» opens the window), saying the member bills and what «open it» does (${JSON.stringify(one.map((i) => [i.text, i.detail]))})`,
        one.length === 1 && one[0].origin === 'pool' && one[0].kind === 'action' && one[0].action && one[0].action.type === 'pool-terminal-move' && one[0].action.poolId === w.P && /stays on acct-d, which is billing paid overage — it runs in a terminal window that no page has open, so the pool cannot move it$/.test(one[0].text)
        && /^Open it to move it: once its terminal window is open in a page \(Go to this session, on this item\), the pool moves it at its next pass, within half a minute; if it must wait, its window says why\./.test(one[0].detail || '') && !/acct-q/.test(one[0].detail || ''), one);
      waitOnce(w, sid);
      ck('B-ca30 ② the next wait files NO second item — the open item is the mark', itemsOf(sid).length === 1, itemsOf(sid).length);
      const id0 = itemsOf(sid)[0] && itemsOf(sid)[0].id, at0 = itemsOf(sid)[0] && itemsOf(sid)[0].createdAt;
      td.m.stop(); td.m = new UserTodoManager({ dataDir: td.dir, expirySweepMs: 0 });   // a hub RESTART: a new store over the same folder
      waitOnce(w, sid);
      ck('B-ca30 ② after a hub RESTART (a new store over the same folder) the item is found by its own existence: no second one, the SAME item (its id and its time)', itemsOf(sid).length === 1 && itemsOf(sid)[0].id === id0 && itemsOf(sid)[0].createdAt === at0, itemsOf(sid));
      quietSync(() => w.eng.closeTerminalPayingItems());
      ck('B-ca30 ③ the pass closes NOTHING while it is still true (live, on D, D billing, the same words)', itemsOf(sid).length === 1, itemsOf(sid).length);
      w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'pin' }); quietSync(() => w.eng.closeTerminalPayingItems());
      ck('B-ca30 ③ its END when the conversation MOVED (the one answer names another member): closed by the pool\'s pass', itemsOf(sid).length === 0, itemsOf(sid).length); }
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-end'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      const before = itemsOf(sid).length; w.sessions.delete(sid); quietSync(() => w.eng.closeTerminalPayingItems());
      ck(`B-ca30 ③ its END when the conversation ENDED (${before} → ${itemsOf(sid).length})`, before === 1 && itemsOf(sid).length === 0); }
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-stop'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      const before = itemsOf(sid).length; fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE))); quietSync(() => w.eng.closeTerminalPayingItems());
      ck(`B-ca30 ③ its END when the member STOPPED BILLING (its raw reading's overage no longer in use) (${before} → ${itemsOf(sid).length})`, before === 1 && itemsOf(sid).length === 0); }
    { const w = termWorld({ D: CREDITS_LIVE, Q: LIVE }), sid = 'sess-term-credits'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      ck('B-ca30 ① a member that does NOT bill (usage credits allowed, not in use): no item — its own wait words stand', itemsOf(sid).length === 0 && w.notices.some((n) => /-waitsTerminal-\d+$/.test(n.key)), w.notices.map((n) => n.key)); }
    const all = (sid) => td.m.itemsWithKeyPrefix('pool-terminal-paying:').filter((i) => i.sessionKey === 'claude:c-' + sid);
    // r9431 MUST 1 — ONCE AN EPISODE MEANS ONCE: a person's ✕ (and ✓) is FINAL for the episode; the next waits file nothing; only the pool's
    // own close ends the episode, and the next episode files once. RED: the release's re-file (the store's merge reopens a dismissed item)
    const dismissLeg = async (E) => {
      const w = termWorld({ D: PAYING, Q: LIVE }, E), sid = 'sess-term-dismiss'; conv(w, sid, { mode: 'terminal' });
      waitOnce(w, sid); const it = itemsOf(sid)[0]; if (!it) return { filed: false };
      td.m.setStatus(it.id, 'dismissed', 'user'); waitOnce(w, sid); waitOnce(w, sid);
      const afterX = { open: itemsOf(sid).length, status: (all(sid)[0] || {}).status };
      td.m.setStatus(it.id, 'open', 'user'); td.m.setStatus(it.id, 'done', 'user'); waitOnce(w, sid);
      const afterTick = { open: itemsOf(sid).length, status: (all(sid)[0] || {}).status };
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE))); quietSync(() => w.eng.closeTerminalPayingItems());   // the episode ends: D stops billing
      const ended = { resolvedBy: (all(sid)[0] || {}).resolvedBy, endedBy: (all(sid)[0] || {}).endedBy, status: (all(sid)[0] || {}).status };
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(PAYING))); waitOnce(w, sid); waitOnce(w, sid);   // a NEW episode
      return { filed: true, afterX, afterTick, ended, next: itemsOf(sid).length };
    };
    { const g = await dismissLeg(engMod);
      ck(`B-ca30 r9431 ① a person's ✕ is FINAL for the episode: the next waits file nothing (${JSON.stringify(g.afterX)}); a ✓ the same (${JSON.stringify(g.afterTick)}); the pool's own close ends the episode and keeps the person's ✓ (${JSON.stringify(g.ended)}) and the NEXT episode files once (${g.next})`,
        g.filed && g.afterX.open === 0 && g.afterX.status === 'dismissed' && g.afterTick.open === 0 && g.afterTick.status === 'done' && g.ended.status === 'done' && g.ended.resolvedBy === 'user' && g.ended.endedBy === 'pool' && g.next === 1, g); }
    { const engReopen = M.load(ENG_REL, anchored(engText, "    if (todos.itemsWithKeyPrefix(itemKey).some((i) => i.sessionKey === key && i.itemKey === itemKey && terminalEpisodeOpen(i))) return null;", "    /* RED: the release — the store's merge alone */", 'a dismissal undone by the next wait'), 'terminal-paying-reopen');
      const r = await dismissLeg(engReopen);
      ck(`B-ca30 RED r9431 ① (the release): the person's ✕ is undone by the next wait — the notice is back open (${JSON.stringify(r.afterX)})`, r.filed && r.afterX.open === 1, r); }
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-agent'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      const it0 = itemsOf(sid)[0] || {};
      const agentClose = (ref) => { try { const r = td.m.resolveByAgent('claude:c-' + sid, ref); return r && r.resolvedBy; } catch (e) { return 'refused: ' + e.message; } };
      const byText = agentClose('billing paid overage'), byId = agentClose(it0.id || 'none');
      ck(`B-ca30 unit 2 (r9539 (1)) an AGENT cannot close the notice: a text fragment passes it by (${byText}) and its id is refused by name (${byId}); it stays open (${itemsOf(sid).length})`,
        /^refused: no open item matching/.test(byText) && /is a question VibeSpace asked the user/.test(byId) && itemsOf(sid).length === 1, { byText, byId }); }
    // r9431 MUST 2 — THE WORDS ARE TRUE FOR EACH KIND: a FOLLOWER of the default (no own link) is told it stays until the person moves it, and
    // how; its own link in a pool that does not place by itself (auto off) the same; its own link in an automatic pool: the pass moves it
    const follower = (w, sid) => { const s = { _webuiId: sid, name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-' + sid, _isStreaming: false, _turnState: 'idle', mode: 'terminal' }; w.sessions.set(sid, s); return s; };
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-follow'; follower(w, sid); waitOnce(w, sid); const one = itemsOf(sid);
      ck(`B-ca30 r9431 ② a FOLLOWER of the default (no own link): its notice says it stays until the person moves it, and how — never «the pool moves it» (${JSON.stringify(one.map((i) => i.detail))})`,
        one.length === 1 && /^It stays on acct-d until you move it: no pass of its pool moves it while it runs\. Press Move now… here to see where first, or open it \(Go to this session, on this item\), end it and resume it: its account chip's choice applies then\. Until then it bills paid overage on acct-d\. It closes when it moves, ends, leaves its pool, acct-d stops billing overage, or these words stop holding\.$/.test(one[0].detail || '') && !/the pool moves it at its next pass/.test(one[0].detail || ''), one); }
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-manual'; conv(w, sid, { mode: 'terminal' }); w.am._state.accounts.find((x) => x.id === w.P).auto = false; waitOnce(w, sid); const one = itemsOf(sid);   // a legacy record: updatePool ignores auto:false (the whole-pool manual switch is retired)
      ck('B-ca30 r9431 ② its own link in a pool that does NOT place by itself (automatic off): the person-moves words too', one.length === 1 && /^It stays on acct-d until you move it/.test(one[0].detail || ''), one.map((i) => i.detail));
      w.am._state.accounts.find((x) => x.id === w.P).auto = true; quietSync(() => w.eng.closeTerminalPayingItems());   // the pool places it by itself again: those words no longer hold
      const it = td.m.itemsWithKeyPrefix('pool-terminal-paying:').find((i) => i.sessionKey === 'claude:c-' + sid && /:person$/.test(i.itemKey));
      const now = itemsOf(sid).map((i) => i.itemKey);
      ck(`B-ca30 r9431 ③ its WORDS no longer hold (the pool places it by itself again): the close ends that episode (${it && it.status}/${it && it.resolvedBy}) and — r9539 (3) — the pass's kind is filed in its place, once (${JSON.stringify(now)})`, it && it.resolvedBy === 'pool' && now.length === 1 && /:pass$/.test(now[0]), { it, now }); }
    // r9431 MUST 3 — THE END ON EVERY PASS: a leg that DRIVES THE PASS (w.eng._poolPass, the 30-second tick's own function) with NO automatic
    // pool — no pool at all: a legacy manual record is turned automatic at load (src/accounts.js), so that return is met only with no pool —
    // closes the notice of a conversation that ended and the notice of one whose pool is GONE. RED: the release's order (the close after
    // the «no automatic pool» return) leaves them open
    const passLeg = async (E) => {
      const w = termWorld({ D: PAYING, Q: LIVE }, E), sid = 'sess-term-pass', sid2 = 'sess-term-pass2'; conv(w, sid, { mode: 'terminal' }); conv(w, sid2, { mode: 'terminal' });
      waitOnce(w, sid); waitOnce(w, sid2); const b = [itemsOf(sid).length, itemsOf(sid2).length];
      { const xs = w.am._state.accounts; for (const x of xs.filter((a) => a.type === 'pooled')) xs.splice(xs.indexOf(x), 1); } w.sessions.delete(sid);   // NO pool left: EVERY pool record gone (the worlds share one scratch data folder: earlier worlds' pools are in it), one conversation ended
      const pools = (w.am.list().accounts || []).filter((a) => a.type === 'pooled' && a.auto).map((a) => a.id);   // what the pass will read
      const closers = [], ss = td.m.setStatus.bind(td.m); td.m.setStatus = (id, st, by) => { if (by === 'pool') closers.push(((new Error().stack || '').split('\n').find((l) => /usage-pool-engine/.test(l)) || '?').replace(/^.*[\\/]/, '').slice(0, 90)); return ss(id, st, by); };
      await quiet(async () => { await w.eng._poolPass(); });
      return { before: b, ended: itemsOf(sid).length, wordsChanged: itemsOf(sid2).length, why: (all(sid2)[0] || {}).resolvedBy, pools, closers };
    };
    { const g = await passLeg(engMod);
      ck(`B-ca30 r9431 ③ the 30-second PASS itself, with NO automatic pool (no pool at all): the ended conversation's notice closes, and the notice of a conversation whose pool is GONE closes (${JSON.stringify(g)})`,
        g.before[0] === 1 && g.before[1] === 1 && g.pools.length === 0 && g.ended === 0 && g.wordsChanged === 0 && g.why === 'pool', g); }
    { const src0 = engText.split("    try { closeTerminalPayingItems(); } catch { }   // B-ca30 unit 1 (r9431 must 3): the terminal-paying notice's end on EVERY pass, before the «no automatic pool» return — its filing roads need no automatic pool\n").join('');
      const engLate = M.load(ENG_REL, anchored(src0, "    for (const a of pools) { try { maybePoolAutoSwitchForPool(a.id, { rosters }); } catch { } }\n", "    for (const a of pools) { try { maybePoolAutoSwitchForPool(a.id, { rosters }); } catch { } }\n    try { closeTerminalPayingItems(); } catch { }   /* RED: the release's order — after the return */\n", 'the close after the return'), 'terminal-paying-late-close');
      const r = await passLeg(engLate);
      ck(`B-ca30 RED r9431 ③ (the release's order: the close after the «no automatic pool» return): the pass leaves both notices OPEN (${JSON.stringify(r)})`, r.pools.length === 0 && r.ended === 1 && r.wordsChanged === 1, r); }
    // B-ca30 unit 2 (主开发 r9427 fork (a), r9429, r9382 (3)) — THE PRESS «Move now…» on the terminal notice. The plan (read-only) names the
    // target the pool chose; the press judges it AGAIN and hands ONE restart to the PRESSING page alone (the page road: ONE TERMINAL_PRESS_ROW
    // authorized and noted, the in-flight stamp, the carry); nothing ends at the hub; the item STAYS until the pass sees it moved.
    const BILLS_NONE = { u5: 0.1, u7: 0.4, refused: true };   // r9719 MUST 1: its overage DISABLED — the pin's one answer is «bills nothing» (a reading silent on overage is «unknown»)
    const pressWorld = (E = engMod, scene = { D: PAYING, Q: BILLS_NONE }, extra = null) => { const w = extra ? cold(E, { scene, extra: { getUserTodos: () => td.m, ...extra } }) : termWorld(scene, E), sid = 'sess-term-press-' + (++tdN); conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); return { w, sid, key: 'claude:c-' + sid }; };
    const spendAsks = (w) => { const a = []; const g = w.eng.spendGuard, oa = g.authorize, on = g.note; g.authorize = (q) => { const v = oa.call(g, q); if (q && q.session) a.push({ reason: q.reason, ok: !!(v && v.ok) }); return v; }; g.note = (q) => { if (q && q.session) a.push({ note: q.reason }); return on.call(g, q); }; return a; };
    const fillCap = (w, to) => { for (let i = 0; i < 400 && countOfKey(w, to) < 30; i++) w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: to, name: 'x' }, hold: null }); };
    const PTM = require(path.join(REPO, 'src/pool-terminal-move.js'));
    { const { w, sid, key } = pressWorld(); const a = spendAsks(w);
      const plan = w.eng.terminalMovePlan(key);
      const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      const again = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      const words = PTM.moveLines(plan).map((l) => l.key).join(' | ');
      ck(`B-ca30 unit 2 ① the press restarts it ONCE on the pressing page: the plan names the target the pool chose and says it first (${words}); the answer carries ONE pool-auto-switched restart of it; ONE pool-restart authorized and noted; nothing ended at the hub; the item STAYS; a second press is refused, in flight (${JSON.stringify({ to: plan.to, r: r && { ok: r.ok, code: r.code }, a, again: again && again.code })})`,
        plan.ok === true && plan.to === w.id.Q && plan.toPays === null && plan.toBillsOverage === false && plan.counted === true && plan.turnSeen === false
        && /^It stops billing paid overage on acct-d\.$/.test(PTM.moveLines(plan)[2].key.replace('{member}', plan.memberName)) && PTM.moveLines(plan).length === 4
        && r && r.ok === true && r.restart && r.restart.type === 'pool-auto-switched' && r.restart.poolId === w.P && r.restart.affected.length === 1 && r.restart.affected[0].serverId === sid && r.restart.affected[0].to === w.id.Q && r.restart.affected[0].byPerson === true && r.restart.affected[0].mode === 'terminal'
        && a.filter((x) => x.reason === 'pool-restart' && x.ok).length === 1 && a.filter((x) => x.note === 'pool-restart').length === 1
        && w.sessions.has(sid) && itemsOf(sid).length === 1 && again && again.ok === false && again.code === 'in-flight', { plan, r, a, again }); }
    // a target that bills paid overage too: never «stops billing»
    { const off = pressWorld(engMod, { D: PAYING, Q: PAYING }), refused = off.w.eng.terminalMovePlan(off.key);
      ck(`B-ca30 unit 2 follow (r9719 (c)) a target billing paid overage while the owner's setting refuses unattended turns: the plan refuses it BY NAME, its own sentence (${refused.code}: ${PTM.refusalLine(refused.code, refused).key})`,
        refused.ok === false && refused.code === 'overage-in-use' && /«Allow unattended turns while an account bills paid overage» is off/.test(PTM.refusalLine(refused.code, refused).key), refused); }
    { const { w, key } = pressWorld(engMod, { D: PAYING, Q: PAYING }, { serverSetting: (k) => (k === 'spend.allowOverageTurns' ? true : undefined) }); const plan = w.eng.terminalMovePlan(key);
      const lines = plan.ok ? PTM.moveLines(plan).map((l) => l.key) : [];
      ck(`B-ca30 unit 2 ① a target that bills paid overage too: the confirm never says «stops billing» — it says the turns go on billing paid overage there (${plan.code || lines.join(' | ')})`,
        plan.ok === true && plan.toBillsOverage === true && !lines.some((k) => /stops billing/.test(k)) && lines.some((k) => /^\{target\} bills paid overage too/.test(k)), plan); }
    // REFUSED BY NAME, nothing ended, nothing counted, the item stays
    { const { w, sid, key } = pressWorld(); const a = spendAsks(w); const plan = w.eng.terminalMovePlan(key);
      const changed = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: 'acct-other' }));
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE)));
      const stopped = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(PAYING)));
      const still = itemsOf(sid).length;
      w.sessions.delete(sid); const ended = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      ck(`B-ca30 unit 2 ② refused BY NAME, nothing ended and nothing counted: another target than the one shown (${changed.code}), its member stopped billing (${stopped.code}), the conversation ended (${ended.code}); the item stays (${still}); each has its sentence`,
        changed.code === 'target-changed' && stopped.code === 'not-paying' && ended.code === 'ended' && still === 1 && a.length === 0
        && [changed, stopped, ended].every((x) => !/^Not moved: the hub refused it/.test(PTM.refusalLine(x.code, x).key)), { changed, stopped, ended, a }); }
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-press-none'; conv(w, sid, { mode: 'terminal' }); quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
      const p = w.eng.terminalMovePlan('claude:c-' + sid);
      ck(`B-ca30 unit 2 ② no other account for it (the wait wanted no target and its link is the member it stays on): the plan opens to its sentence, no move offered (${p.code}: ${PTM.refusalLine(p.code, p).key})`,
        p.ok === false && p.code === 'no-target' && /^The pool has no other account for it now/.test(PTM.refusalLine(p.code, p).key), p); }
    // AT THE CAP: refused BY NAME with its bound and when it frees; nothing ended; the item stays (r9429)
    { const { w, sid, key } = pressWorld(); const plan = w.eng.terminalMovePlan(key); fillCap(w, w.id.Q);
      const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      const line = r ? PTM.refusalLine(r.code, r, { fmtTime: (ms) => 'T' + ms }) : null;
      ck(`B-ca30 unit 2 ③ AT THE CAP the press is refused BY NAME, with its bound and when it frees (${line && line.key} ${JSON.stringify(line && line.params)}); nothing ended; the item stays`,
        r && r.ok === false && r.code === 'hour-cap' && r.limits && Number(r.limits.perIdentityHour) === 30 && Number(r.retryAfter) > Date.now() && line.params.bound === '30' && line.params.when === 'T' + r.retryAfter && /It frees at \{when\}; the item stays\.$/.test(line.key)
        && w.sessions.has(sid) && itemsOf(sid).length === 1, r); }
    // THE ROW IS CHOSEN IN ONE PLACE (r9429): the owner's A is that ONE line naming an attended row — the flipped copy (a stand-in attended
    // row, owner-group-wake) is NOT refused at the cap, and its confirm no longer says the restart is counted
    { const engA = M.load(ENG_REL, anchored(engText, "const TERMINAL_PRESS_ROW = 'pool-restart';\n", "const TERMINAL_PRESS_ROW = 'owner-group-wake';   /* the owner option A, a stand-in attended row */\n", 'the press row, flipped to A'), 'terminal-press-row-a');
      const { w, key } = pressWorld(engA); const plan = w.eng.terminalMovePlan(key); fillCap(w, w.id.Q);
      const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      ck(`B-ca30 unit 2 ③ the row is chosen in ONE place: its A copy (that one line naming an attended row) is not refused at the cap (${r && (r.code || 'moved')}) and its confirm drops the count (counted ${plan.counted})`,
        plan.ok === true && plan.counted === false && r && r.ok === true, { plan, r }); }
    // THE POOL NEVER PRESSES IT: only the route calls the press
    { const files = require('node:child_process').execFileSync('git', ['-C', REPO, 'ls-files', '--', 'src', 'server.js'], { encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|cjs)$/.test(f));   // r9719 (g): the tracked source tree
      const calls = files.flatMap((f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => /pressTerminalMove\(/.test(l) && !/^\s*(\/\*\*|\*|\/\/)/.test(l) && !/^function pressTerminalMove\(/.test(l)).map((l) => f + ': ' + l.trim().slice(0, 80))).filter((x) => !/^src\/server\/account-usage-routes\.js: /.test(x));
      ck(`B-ca30 unit 2 ④ nothing presses it by itself: over the tracked source tree (${files.length} files) only the press route calls pressTerminalMove (${calls.length} other calls)`, files.length > 100 && calls.length === 0 && /terminalMovePlan, pressTerminalMove,/.test(engText), calls); }
    // REDS: the release (the item with no press); a press that skips the re-judge (it moves a conversation that stopped billing)
    { const engBare = M.load(ENG_REL, anchored(engText, " itemKey, action: { type: 'pool-terminal-move', poolId, member, kind },", " itemKey,", 'the release: a notice with no press'), 'terminal-press-bare');
      const w = termWorld({ D: PAYING, Q: LIVE }, engBare), sid = 'sess-term-bare'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); const one = itemsOf(sid);
      ck(`B-ca30 unit 2 RED (the release): the notice carries NO press — nothing on the item moves it (${JSON.stringify(one.map((i) => i.action || null))})`, one.length === 1 && !one[0].action, one);
      const by = (() => { try { const r = td.m.resolveByAgent('claude:c-' + sid, 'billing paid overage'); return r && r.resolvedBy; } catch (e) { return 'refused: ' + e.message; } })();
      ck(`B-ca30 unit 2 RED (r9539 (1), the release): with no action on it an agent's text fragment closes the notice (${by})`, by === 'agent', by); }
    { const engSkip = M.load(ENG_REL, anchored(engText, "  if (!memberPaysOverage(member)) return { ok: false, code: 'not-paying', status: 409, ...base };\n", "  /* RED: the re-judge skipped */\n", 'a press that skips the re-judge'), 'terminal-press-skip');
      const { w, key } = pressWorld(engSkip); const plan = w.eng.terminalMovePlan(key);
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE)));
      const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      ck(`B-ca30 unit 2 RED (a press that skips the re-judge): a conversation whose member STOPPED billing is moved anyway (${r && (r.code || 'moved')})`, r && r.ok === true, r); }
    // B-ca30 unit 2 (主开发 r9539 (2)) — THE PERSON's WORD STAYS: the pool's end of an episode the person dismissed keeps «dismissed by you»
    // (status and resolvedBy as they were; the store's markEnded stamps only endedBy / endedAt); the next episode files once and clears it.
    // RED: the release's re-stamp (setStatus done by the pool) writes the person's word over
    const wordLeg = (E) => { const w = termWorld({ D: PAYING, Q: LIVE }, E), sid = 'sess-term-word'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      const it = itemsOf(sid)[0]; if (!it) return { filed: false };
      td.m.setStatus(it.id, 'dismissed', 'user');
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE))); quietSync(() => w.eng.closeTerminalPayingItems());   // the episode ends
      const after = { ...(all(sid)[0] || {}) };
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(PAYING))); waitOnce(w, sid);   // a NEW episode
      const next = { ...(all(sid)[0] || {}) };
      return { filed: true, after: { status: after.status, resolvedBy: after.resolvedBy, endedBy: after.endedBy }, next: { status: next.status, endedBy: next.endedBy }, open: itemsOf(sid).length };
    };
    { const g = wordLeg(engMod);
      ck(`B-ca30 unit 2 (r9539 (2)) THE PERSON's WORD STAYS: the pool's end of an episode the person dismissed keeps their «dismissed» (${JSON.stringify(g.after)}); the next episode files once and its end mark goes (${JSON.stringify(g.next)})`,
        g.filed && g.after.status === 'dismissed' && g.after.resolvedBy === 'user' && g.after.endedBy === 'pool' && g.next.status === 'open' && g.next.endedBy === undefined && g.open === 1, g); }
    { const engStamp = M.load(ENG_REL, anchored(engText, "      else todos.markEnded(i.id, 'pool');", "      else todos.setStatus(i.id, 'done', 'pool');   /* RED: the release's re-stamp */", 'the pool re-stamps the person\'s word'), 'terminal-paying-restamp');
      const r = wordLeg(engStamp);
      ck(`B-ca30 unit 2 RED (r9539 (2), the release's re-stamp): the person's «dismissed» is written over by the pool (${JSON.stringify(r.after)})`, r.filed && r.after.resolvedBy === 'pool', r); }
    // (r9539 (3)) A KIND THAT FLIPS: its own link removed while its terminal keeps paying — the pass's notice no longer holds, and the
    // person's kind is filed in its place, once (the chip's clear asks no restart: nothing else would file it). RED: the close alone
    const flipLeg = (E) => { const w = termWorld({ D: PAYING, Q: LIVE }, E), sid = 'sess-term-flip'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      const k0 = ((itemsOf(sid)[0] || {}).itemKey) || '';
      fs.rmSync(w.am.sessionPoolLinkPath(w.P, sid), { force: true });   // its own link removed
      quietSync(() => w.eng.closeTerminalPayingItems()); quietSync(() => w.eng.closeTerminalPayingItems());   // two passes: filed once
      const open = itemsOf(sid);
      return { k0, open: open.map((i) => i.itemKey), detail: (open[0] && open[0].detail) || '' };
    };
    { const g = flipLeg(engMod);
      ck(`B-ca30 unit 2 (r9539 (3)) A KIND THAT FLIPS while it still pays: its own link removed, the pass's notice closes and the person's kind is filed in its place, once (${JSON.stringify(g.open)})`,
        /:pass$/.test(g.k0) && g.open.length === 1 && /:person$/.test(g.open[0]) && /^It stays on acct-d until you move it/.test(g.detail), g); }
    { const src = engText.split('\n').filter((l) => !l.startsWith("    if (s && sid && s.mode !== 'chat' && poolId && member && kind && terminalKindOf(poolId, sid) !== kind")).join('\n');
      const engNoFlip = M.load(ENG_REL, src, 'terminal-paying-noflip');
      const r = flipLeg(engNoFlip);
      ck(`B-ca30 unit 2 RED (r9539 (3), the close alone): the flipped conversation is left untold while it keeps paying (${JSON.stringify(r.open)})`, /:pass$/.test(r.k0) && r.open.length === 0, r); }
    // (r9539 (5)) A FAILED FILING IS SAID ONCE AN EPISODE: two waits of one episode, one line; the episode ends and a new one's failure is said again
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-warn'; conv(w, sid, { mode: 'terminal' });
      const said = [], addReal = td.m.add; td.m.add = () => { throw new Error('the store refused it (a stand-in)'); };
      const hear = (fn) => { const o = console.warn, l = console.log; console.warn = (m) => { if (/could not be filed/.test(String(m))) said.push(String(m)); }; console.log = () => { }; try { return fn(); } finally { console.warn = o; console.log = l; } };
      hear(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q }))); hear(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
      const first = said.length;
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE))); hear(() => w.eng.closeTerminalPayingItems());   // that episode ends
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(PAYING))); hear(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
      td.m.add = addReal;
      ck(`B-ca30 unit 2 (r9539 (5)) a failed filing is said ONCE AN EPISODE: two waits, one line (${first}); the episode ends, the next one's failure is said again (${said.length})`, first === 1 && said.length === 2, said); }
    // (r9539 (5)) THE EPISODE BY ITS STORED FIELDS: the item's action holds its pool, member and kind; the close never splits a key
    { const w = termWorld({ D: PAYING, Q: LIVE }), sid = 'sess-term-fields'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); const a = (itemsOf(sid)[0] || {}).action || {};
      ck(`B-ca30 unit 2 (r9539 (5)) the episode by its STORED fields: the action holds its pool, member and kind (${JSON.stringify(a)}); no key is split on a colon`,
        a.poolId === w.P && a.member === w.id.D && a.kind === 'pass' && !/itemKey\.split\(/.test(engText), a); }
    // B-ca30 unit 2's FOLLOW (主开发 r9719) — MUST 1: THE TARGET's MONEY BY THE PIN's ONE ANSWER (ignorance is never «bills nothing»): a target
    // whose usage credits are allowed, and one whose reading says nothing of overage, never read «It stops billing paid overage»; they say the
    // pin's own words. RED: the tip's money line (paid overage in use or else «stops billing»)
    const NEW_MONEY = "  // r9719 MUST 1: the target's money by the pin's one answer; «stops billing» only when it bills nothing (a plan without it is «unknown»)\n";
    const ptmText = fs.readFileSync(path.join(REPO, 'src/pool-terminal-move.js'), 'utf8');
    const PTM_TIP = require(M.write('src/pool-terminal-move.js', anchored(ptmText, "  const pays = p && Object.prototype.hasOwnProperty.call(p, 'toPays') ? p.toPays : 'unknown';\n", "  const pays = p && p.toBillsOverage ? 'overage' : null;   /* RED: the tip's rule — paid overage in use, else «stops billing» */\n", 'the tip\'s money line'), 'terminal-money-tip'));
    const moneyOf = (scene, drop = null) => { const { w, key } = pressWorld(engMod, scene); if (drop) fs.rmSync(path.join(w.cacheDir, w.id[drop] + '.json'), { force: true }); const plan = w.eng.terminalMovePlan(key); return { plan, now: plan.ok ? PTM.moveLines(plan).map((l) => l.key) : [], tip: plan.ok ? PTM_TIP.moveLines(plan).map((l) => l.key) : [] }; };
    { const g = moneyOf({ D: PAYING, Q: CREDITS_LIVE });
      ck(`B-ca30 unit 2 follow (r9719 MUST 1) a target whose usage CREDITS are allowed: the plan answers 'credits' (${g.plan.toPays}) and the confirm says the pin's own words — never «stops billing» (${g.now.join(' | ')})`,
        ptmText.includes(NEW_MONEY) && g.plan.ok === true && g.plan.toPays === 'credits' && g.now.some((k) => /^\{member\} can bill usage credits past its quota/.test(k)) && !g.now.some((k) => /stops billing/.test(k)), g);
      ck(`B-ca30 unit 2 follow RED (r9719 MUST 1, the tip's money line): the same credits target is told the move stops the paying (${g.tip.join(' | ')})`, g.tip.some((k) => /^It stops billing paid overage/.test(k)), g.tip); }
    { const g = moneyOf({ D: PAYING, Q: LIVE });
      ck(`B-ca30 unit 2 follow (r9719 MUST 1) a target whose reading says NOTHING of overage: 'unknown' (${g.plan.toPays}) — the pin's own words, never «stops billing» (${g.now.join(' | ')})`,
        g.plan.ok === true && g.plan.toPays === 'unknown' && g.now.some((k) => /^It is not known yet whether \{member\} bills past its quota/.test(k)) && !g.now.some((k) => /stops billing/.test(k)), g);
      ck(`B-ca30 unit 2 follow RED (r9719 MUST 1, the tip's money line): the same unread target is told the move stops the paying (${g.tip.join(' | ')})`, g.tip.some((k) => /^It stops billing paid overage/.test(k)), g.tip); }
    { const g = moneyOf({ D: PAYING, Q: BILLS_NONE }, 'Q');
      ck(`B-ca30 unit 2 follow (r9719 MUST 1, r9776 (3)) a target with NO reading file at all: the plan stands with 'unknown' and its words, or is refused by its one name 'cannot-serve' — never «stops billing» (${g.plan.ok ? g.plan.toPays + ': ' + g.now.join(' | ') : g.plan.code})`,
        (g.plan.ok === true ? g.plan.toPays === 'unknown' && g.now.some((k) => /^It is not known yet whether/.test(k)) : g.plan.code === 'cannot-serve') && !g.now.some((k) => /stops billing/.test(k)), g); }
    // (r9719 (c)) a conversation with NO resume id: the plan refuses it by name, never a press that waits «no-id»
    { const w = termWorld({ D: PAYING, Q: BILLS_NONE }), sid = 'sess-term-noid'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); const s = w.sessions.get(sid); delete s.claudeSessionId; delete s.backendSessionId;
      const p = w.eng.terminalMovePlan('webui:' + sid);   // r9776 (2): the name a conversation with no id is filed under
      ck(`B-ca30 unit 2 follow (r9719 (c)) no resume id: refused by name (${p.code}: ${PTM.refusalLine(p.code, p).key})`, p.ok === false && p.code === 'no-id' && /^It has no conversation id to resume it by/.test(PTM.refusalLine(p.code, p).key), p); }
    { const engNoId = M.load(ENG_REL, anchored(engText, "  if (!(s.claudeSessionId || s.backendSessionId)) return { ok: false, code: 'no-id', status: 409, ...base };", "  /* RED: no id refusal */", 'the plan without its no-id refusal'), 'terminal-plan-noid');
      const w = termWorld({ D: PAYING, Q: BILLS_NONE }, engNoId), sid = 'sess-term-noid-red'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); const s = w.sessions.get(sid); delete s.claudeSessionId; delete s.backendSessionId;
      const p = w.eng.terminalMovePlan('webui:' + sid);
      ck(`B-ca30 unit 2 follow RED (r9776 (2), the plan without its no-id line): a conversation with no id is offered a move (${p.code || 'ok'} onto ${p.to})`, p.ok === true && p.to === w.id.Q, p); }   // r9868 (a): the plan stands
    // (r9719 (b)) A CROSS WISH SURVIVES A KIND FLIP: the re-file at the flip carries it — the plan still refuses «cross-move»
    { const w = termWorld({ D: PAYING, Q: BILLS_NONE }), sid = 'sess-term-xflip'; conv(w, sid, { mode: 'terminal' });
      quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q, go: () => 'no-page' })));   // the pass's own cross wish (its go)
      fs.rmSync(w.am.sessionPoolLinkPath(w.P, sid), { force: true }); quietSync(() => w.eng.closeTerminalPayingItems());   // the kind flips
      const p = w.eng.terminalMovePlan('claude:c-' + sid);
      ck(`B-ca30 unit 2 follow (r9719 (b)) a cross wish survives a kind flip: the plan still refuses «cross-move» (${p.code})`, p.ok === false && p.code === 'cross-move', p); }
    // (r9719 (d)) the second press says WHEN a press comes back; the re-judge's red; the once-an-episode warn's red
    { const { w, key } = pressWorld(); const plan = w.eng.terminalMovePlan(key); quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to }));
      const again = w.eng.terminalMovePlan(key), line = PTM.refusalLine(again.code, again, { fmtTime: (ms) => 'T' + ms });
      ck(`B-ca30 unit 2 follow (r9719 (d)) the second press: in flight, and it says when a press comes back (${line.key} ${JSON.stringify(line.params)})`, again.code === 'in-flight' && Number(again.until) > Date.now() && line.params.when === 'T' + again.until && /If it has not restarted by then, press again\.$/.test(line.key), again); }
    { const engNoJudge = M.load(ENG_REL, anchored(engText, "  if (expectTo !== p.to) return { ...p, ok: false, code: 'target-changed', status: 409 };\n", "  /* RED: the re-judge of the target shown, dropped */\n", 'the press without its target re-judge'), 'terminal-press-nojudge');
      const { w, key } = pressWorld(engNoJudge); const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: 'acct-other' }));
      ck(`B-ca30 unit 2 follow RED (the re-judge dropped): a press naming another target than the plan's moves anyway (${r && (r.code || 'moved')})`, r && r.ok === true, r); }
    { const engWarnAlways = M.load(ENG_REL, anchored(engText, "  for (const k of _terminalPayingWarned) if (!terminalWarnHolds(k)) _terminalPayingWarned.delete(k);", "  /* RED: the mark held for the conversation's whole life */", 'the warned mark never dropped'), 'terminal-warn-life');
      const w = termWorld({ D: PAYING, Q: BILLS_NONE }, engWarnAlways), sid = 'sess-term-warnred'; conv(w, sid, { mode: 'terminal' });
      const said = [], addReal = td.m.add; td.m.add = () => { throw new Error('refused (a stand-in)'); };
      const hear = (fn) => { const o = console.warn, l = console.log; console.warn = (m) => { if (/could not be filed/.test(String(m))) said.push(String(m)); }; console.log = () => { }; try { return fn(); } finally { console.warn = o; console.log = l; } };
      hear(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(LIVE))); hear(() => w.eng.closeTerminalPayingItems());
      fs.writeFileSync(path.join(w.cacheDir, w.id.D + '.json'), JSON.stringify(reading(PAYING))); hear(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
      td.m.add = addReal;
      ck(`B-ca30 unit 2 follow RED (the release's once-a-life mark): the next episode's failed filing goes unsaid (${said.length})`, said.length === 1, said); }
    // the store's own end mark: an OPEN item is refused by name
    { const w = termWorld({ D: PAYING, Q: BILLS_NONE }), sid = 'sess-term-mark'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid); const it = itemsOf(sid)[0];
      let code = null; try { td.m.markEnded(it.id, 'pool'); } catch (e) { code = e.code || e.message; }
      ck(`B-ca30 unit 2 follow: the store's markEnded refuses an OPEN item by name (${code}); it stays open`, code === 'item_open' && itemsOf(sid).length === 1, code); }
    // r9776 (1) THE MONEY A PERSON READ IS THE MONEY AT THE PRESS: the confirm read «bills nothing»; a moment later the target reads credits —
    // the press is refused by name, nothing counted. RED: the press without that judge moves under the sentence «stops billing»
    const paysLeg = (E) => { const { w, key } = pressWorld(E); const a = spendAsks(w); const plan = w.eng.terminalMovePlan(key);
      fs.writeFileSync(path.join(w.cacheDir, w.id.Q + '.json'), JSON.stringify(reading(CREDITS_LIVE)));
      const r = quietSync(() => w.eng.pressTerminalMove(key, { expectTo: plan.to, expectPays: plan.toPays })); return { shown: plan.toPays, r: r && { ok: r.ok, code: r.code }, counted: a.filter((x) => x.reason === 'pool-restart').length }; };
    { const g = paysLeg(engMod);
      ck(`B-ca30 unit 2 follow (r9776 (1)) the money a person read is the money at the press: shown ${g.shown}, credits at the press ⇒ refused by name, nothing counted (${JSON.stringify(g)})`, g.shown === null && g.r.ok === false && g.r.code === 'pays-changed' && g.counted === 0 && /^What \{target\} bills changed since this was shown/.test(PTM.refusalLine('pays-changed', {}).key), g); }
    { const engNoPays = M.load(ENG_REL, anchored(engText, "  if (expectPays !== undefined && expectPays !== p.toPays) return { ...p, ok: false, code: 'pays-changed', status: 409 };", "  /* RED: the money not judged again */", 'the press without the money judge'), 'terminal-press-nopays');
      const g = paysLeg(engNoPays);
      ck(`B-ca30 unit 2 follow RED (r9776 (1), the money not judged at the press): it moves under «stops billing» (${JSON.stringify(g.r)})`, g.r.ok === true, g); }
    // r9776 (5) the cross wish through a flip: its red — a re-file that drops the wish lets the plan offer that member
    { const engDrop = M.load(ENG_REL, anchored(engText, ", cross: !!(w0 && w0.poolId === poolId && w0.cross) }, s); } catch { } }", " }, s); } catch { } }   /* RED: the wish dropped at the re-file */", 'the flip re-file without the wish'), 'terminal-flip-dropwish');
      const w = termWorld({ D: PAYING, Q: BILLS_NONE }, engDrop), sid = 'sess-term-xflip-red'; conv(w, sid, { mode: 'terminal' });
      quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q, go: () => 'no-page' })));
      fs.rmSync(w.am.sessionPoolLinkPath(w.P, sid), { force: true }); quietSync(() => w.eng.closeTerminalPayingItems());
      const p = w.eng.terminalMovePlan('claude:c-' + sid);
      ck(`B-ca30 unit 2 follow RED (r9776 (5), the wish dropped at the flip): the plan offers that member with no «cross-move» (${p.code || 'ok'} onto ${p.to})`, p.ok === true && p.to === w.id.Q, p); }   // r9868 (a): the plan stands, offering the wished member
    // r9776 (d) + (6): THE WORDS FOR AN ANSWER THAT NEVER CAME — what the dialog shows for a null answer promises no restart; an in-flight
    // with no time known says only that nothing more is asked
    { const dlg = fs.readFileSync(path.join(REPO, 'src/lib/pool-terminal-move-dialog.js'), 'utf8');
      const code = /refusalLine\(r && typeof r\.code === 'string' \? r\.code : 'no-answer'/.test(dlg) ? 'no-answer' : null;
      const na = PTM.refusalLine(code, {}), plain = PTM.refusalLine('in-flight', {});
      ck(`B-ca30 unit 2 follow (r9776 (d)) an answer that never came: the dialog says «${na.key}» — it promises no restart from here, the conversation stays, a press again after ten minutes`,
        code === 'no-answer' && /nothing restarts from here: the conversation stays where it is/.test(na.key) && !/restarts on this page/.test(na.key) && /press again after that\.$/.test(na.key), na);
      ck(`B-ca30 unit 2 follow (r9776 (6)) in flight with no time known: «${plain.key}» — nothing more claimed`, plain.key === 'Nothing more is asked for it now.' && /until: at \? at \+ HELD_RESTART_GAP_MS : 0/.test(engText), plain); }
    const engNoItem = M.load(ENG_REL, anchored(engText, " if (no === 'terminal') terminalPayingItem(poolId, t, s); }", ' }', 'the release: the wait alone'), 'terminal-paying-release');
    { const w = termWorld({ D: PAYING, Q: LIVE }, engNoItem), sid = 'sess-term-red1'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      ck('B-ca30 RED (the release): the same terminal conversation on a paying member waits and NOBODY is told For you', itemsOf(sid).length === 0 && w.notices.some((n) => /-waitsTerminal-\d+$/.test(n.key))); }
    const engCredits = M.load(ENG_REL, anchored(engText, "const p = overageInUseIds([{ id }]);", "const p = creditsMemberIds([{ id }]);", 'a bill read off the credits set'), 'terminal-paying-credits');
    { const w = termWorld({ D: CREDITS_LIVE, Q: LIVE }, engCredits), sid = 'sess-term-red2'; conv(w, sid, { mode: 'terminal' }); waitOnce(w, sid);
      ck('B-ca30 RED (a bill read off the credits set): a member with credits ALLOWED and not in use is told as paying', itemsOf(sid).length === 1, itemsOf(sid).length); }
  }
  // a failed resume: no «restarted», its own line; a failed end: the count released, nothing said
  { const w = cold(engMod, { road: { resumeOk: false } }), sid = 'sess-rs-nores'; conv(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.reopened.length > 0); await until(() => w.notices.some((n) => /-notFinished-/.test(n.key)));
    ck('㉔ a FAILED resume: «restarted» is never said; the conversation\'s own line says it was not resumed by itself', !restartedSaid(w) && w.notices.some((n) => /-notFinished-\d+$/.test(n.key)), w.notices.map((n) => n.key)); }
  { const w = cold(engMod, { road: { endOk: false } }), sid = 'sess-rs-noend'; conv(w, sid); const c0 = countOf(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.ended.length > 0);
    await until(() => !w.sessions.get(sid)?._heldRestartAskedAt, 3000);   // the exit's bound (300 ms here) passed: nothing resumed, the stamp cleared
    const said = w.notices.filter((n) => /^pool-restart-/.test(n.key));
    ck(`㉔ a FAILED end (its exit never seen): nothing resumed, the count released (${c0} → ${countOf(w, sid)}), the conversation runs on, its line says the move waits (its program could not be ended now: r5961 (f)) and its carry is taken back`,
      holder.road.reopened.length === 0 && countOf(w, sid) === c0 && w.sessions.has(sid) && said.length === 1 && /-waitsEnd-\d+$/.test(said[0].key) && !w.eng._crossPlacementOwed.has('c-' + sid), w.notices.map((n) => n.key)); }
  // WHERE IT LANDS: a cross-provider move off a member billing paid overage, its link still naming that member
  { const w = cold(engMod, { scene: { D: PAYING, Q: LIVE } }), sid = 'sess-rs-lands'; conv(w, sid);
    if (w.am.poolCurrentFor(w.P, sid) !== w.id.D) w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' });
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q, model: 'deepseek-chat' })));
    await until(() => holder.road.reopened.length > 0);
    ck('㉔ a move is JUDGED AND CHARGED WHERE IT LANDS: off a member billing paid overage onto a free one (the link still naming the one it leaves) it goes — ended and resumed on its model',
      r.hub.length === 1 && holder.road.ended.join() === sid && (holder.road.reopened[0] || {}).model === 'deepseek-chat' && countOfKey(w, w.id.Q) === 1, { r, re: holder.road.reopened });
    const onLink = M.load(ENG_REL, anchored(anchored(engText, "    const landsOn = t.to || linkMemberOf(s);", "    const landsOn = linkMemberOf(s);", 'where it lands (the door)'),
      "  const landsNow = (t.to && (typeof t.go === 'function' || t.model)) ? t.to : (linkMemberOf(s) || t.to);", "  const landsNow = linkMemberOf(s);", 'where it lands (its start)'), 'restart-judged-on-link');
    const w2 = cold(onLink, { scene: { D: PAYING, Q: LIVE } }), sid2 = 'sess-rs-lands2'; conv(w2, sid2); if (w2.am.poolCurrentFor(w2.P, sid2) !== w2.id.D) w2.am.ensureSessionPoolLink(w2.P, sid2, w2.id.D, { why: 'test' });
    quietSync(() => w2.eng.sendColdRestart(w2.P, target(sid2, { to: w2.id.Q, model: 'deepseek-chat' }))); await until(() => w2.notices.some((n) => /-waitsOverage-\d+$/.test(n.key)));
    ck('㉔ RED: a door judging the LINK (the member it leaves) refuses the very move off paid overage — nothing ended, its line names the overage setting', holder.road.ended.length === 0 && w2.notices.some((n) => /-waitsOverage-\d+$/.test(n.key)), w2.notices.map((n) => n.key)); }
  // at the cap: refused AT ITS START (its place taken, nothing ended), said once an episode
  { const w = cold(), sid = 'sess-rs-cap'; conv(w, sid); const to = w.am.poolCurrentFor(w.P, sid);
    for (let i = 0; i < 400 && countOf(w, sid) < 30; i++) w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: to, name: to }, hold: null });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => w.notices.some((n) => /-waitsHour-\d+$/.test(n.key)));
    ck('㉔ AT THE CAP the restart is refused at its own start and NOTHING is killed: the conversation stays, the hub ended nothing, its line says the move waits (this hour\'s limit)',
      holder.road.ended.length === 0 && holder.road.reopened.length === 0 && w.sessions.has(sid) && !w.sessions.get(sid)._heldRestartAskedAt && w.notices.some((n) => /-waitsHour-\d+$/.test(n.key)), { notices: w.notices.map((n) => n.key) });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => false, 150);
    ck(`㉔ …and the wait is said ONCE per episode, never at every pass of the pool (${w.notices.filter((n) => /-waitsHour-/.test(n.key)).length} line after two passes)`, w.notices.filter((n) => /-waitsHour-/.test(n.key)).length === 1 && holder.road.ended.length === 0); }
  // 主开发 r5915: a conversation a PAGE restarted while the hub's place still waited — its start does nothing: one restart, one count
  { const w = cold(engMod, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-q1', b = 'sess-rs-q2';
    conv(w, a); const sb = conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item, o) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    w.sessions.delete(b); w.sessions.set('sess-rs-q2-page', { ...sb, _webuiId: 'sess-rs-q2-page', clients: new Map() });   // the page restarted it: the old process gone, its resumed one live
    w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: w.am.poolCurrentFor(w.P, b), name: 'x' }, hold: null });   // …and the page's restart was counted at its ask
    release(); await until(() => false, 200);
    ck(`㉔ a conversation a PAGE restarted while the hub's place waited: the place's start does nothing — the hub ended only the first (${holder.road.ended.join(',')}) and resumed it alone; the one member both land on counts the two restarts once each (${cb0} → ${countOf(w, b)}: the hub's of the first, the page's of the second — the waiting place none)`,
      holder.road.ended.join() === a && holder.road.reopened.length === 1 && countOf(w, b) === cb0 + 2, { ended: holder.road.ended }); }
  // 主开发 r5961 (a): the live window must STILL ADDRESS this conversation at the place's start — a clear while it waited: nothing done
  const clearScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-c1', b = 'sess-rs-c2';
    conv(w, a); const sb = conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    sb.claudeSessionId = 'c-' + b + '-cleared';   // the person cleared it: the same window now holds ANOTHER conversation
    release(); await until(() => holder.road.ended.length > 1, 300);
    return { w, a, b, cb0, ended: holder.road.ended.slice() }; };
  { const c = await clearScene(engMod);
    ck(`㉔ (r5961 (a)) a window that no longer addresses the conversation (cleared while its place waited): its start does nothing — the hub ended only the first (${c.ended.join(',')}), the cleared window runs on; the member both are on counts the first's restart alone (${c.cb0} → ${countOf(c.w, c.b)})`,
      c.ended.join() === c.a && c.w.sessions.has(c.b) && countOf(c.w, c.b) === c.cb0 + 1, { ended: c.ended });
    const noJudge = M.load(ENG_REL, anchored(engText, "  if (t.backendSessionId && require('../claude-lock-capture.js').addressableId(s) !== t.backendSessionId) { waited('its window holds another conversation'); return { ok: false, why: 'its window now holds another conversation (a clear or a fork)' }; }", '  void 0;', 'the window still addresses it'), 'restart-no-window-judge');
    const r = await clearScene(noJudge);
    ck(`㉔ RED: a start that does not judge the window again ends the person's CURRENT conversation (${r.ended.join(',')})`, r.ended.includes(r.b), { ended: r.ended }); }
  // 主开发 r5961 (c): THE RESUME LANDS ON THE MEMBER IT WAS JUDGED AND CHARGED ON — the resume's own chooser (ws-create's resumeOf) at the reopen
  const landScene = async (E) => { const w = cold(E), sid = 'sess-rs-land'; conv(w, sid); w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'test' });   // its own link moved to Q; the pool's default stays D
    let landed = null; holder.road.reopen = async (item) => { holder.road.reopened.push({ key: item.sessionKey }); landed = w.eng.poolChooserForModel(w.P, { resumeOf: String(item.sessionKey).split(':')[1] }); return { ok: true }; };
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.reopened.length > 0);
    return { w, landed }; };
  { const c = await landScene(engMod);
    ck(`㉔ (r5961 (c)) the resume LANDS on the member it was judged and charged on: its own chooser answers ${c.w.tagOf(c.landed)} at the reopen; the charge on Q ${countOfKey(c.w, c.w.id.Q)}, on the pool's default D ${countOfKey(c.w, c.w.id.D)}`,
      c.landed === c.w.id.Q && countOfKey(c.w, c.w.id.Q) === 1 && countOfKey(c.w, c.w.id.D) === 0, { landed: c.landed });
    const noCarry = M.load(ENG_REL, anchored(engText, "  _crossPlacementOwed.set(k, mine);\n  return mine;\n", "  return null;\n", 'the restart\'s carry'), 'restart-no-carry');
    const r = await landScene(noCarry);
    ck(`㉔ RED: a restart that leaves no carry is charged on Q while its resume lands on ${r.w.tagOf(r.landed)} (the pool's own rules)`, r.landed !== r.w.id.Q && countOfKey(r.w, r.w.id.Q) === 1, { landed: r.landed }); }
  const leftScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-r1', b = 'sess-rs-r2';
    conv(w, a); conv(w, b); w.am.ensureSessionPoolLink(w.P, b, w.id.Q, { why: 'test' });
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    w.am.updatePool(w.P, { members: [w.id.D] });   // Q leaves the pool while b's place waits
    release(); await until(() => w.notices.some((n) => n.key.includes(b) && /-waitsLeft-\d+$/.test(n.key)) || holder.road.ended.length > 1);
    await until(() => holder.road.reopened.length > 1, 300);
    return { w, a, b, ended: holder.road.ended.slice() }; };
  { const c = await leftScene(engMod);
    ck(`㉔ (r5961 (c)) a member that LEFT the pool while the place waited is caught at its start: nothing done (the hub ended ${c.ended.join(',')}), nothing counted on it (${countOfKey(c.w, c.w.id.Q)}), its line says the move waits`,
      c.ended.join() === c.a && c.w.sessions.has(c.b) && countOfKey(c.w, c.w.id.Q) === 0 && !c.w.sessions.get(c.b)._heldRestartAskedAt && c.w.notices.some((n) => n.key.includes(c.b) && /-waitsLeft-\d+$/.test(n.key)), c.w.notices.map((n) => n.key));
    const noLeft = M.load(ENG_REL, anchored(engText, 'if (landsNow && Array.isArray(listed) && listed.length > 0 && !listed.includes(landsNow) && !fb.has(landsNow)) {', 'if (false) {', 'the member-left judge'), 'restart-no-left-judge');
    const r = await leftScene(noLeft);
    ck(`㉔ RED (r6039 (5)): a start that does not ask the pool's list again ends and restarts it onto the member that left (the hub ended ${r.ended.join(',')})`, r.ended.includes(r.b), { ended: r.ended }); }
  // 主开发 r5961 (d): a place that only JOINED another asker's entry for the conversation is a WAIT — no restart sent, nothing stamped
  const joinScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-j1', b = 'sess-rs-j2';
    conv(w, a); conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const other = holder.road.line.submit({ target: 'claude:c-' + b, by: 'inbox-reply', payload: { run: async () => ({ ok: true }) } });   // another asker's resume of b waits in line
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(b)));
    const stamped = !!w.sessions.get(b)._heldRestartAskedAt;
    release(); await until(() => false, 150);
    return { w, a, b, cb0, other, r, stamped, ended: holder.road.ended.slice() }; };
  { const c = await joinScene(engMod);
    ck(`㉔ (r5961 (d)) a place that only JOINED another asker's entry is a WAIT: not sent (${c.r.hub.length}), not stamped, said (another restart is in line)`,
      !!c.other.ok && c.r.hub.length === 0 && c.r.waits.length === 1 && c.r.waits[0].why === 'joined' && !c.stamped && c.w.notices.some((n) => n.key.includes(c.b) && /-waitsLine-\d+$/.test(n.key)), { r: c.r, other: { ok: c.other.ok, position: c.other.position } });
    ck(`㉔ …the joined entry's start stays the other asker's: the hub ended only the first (${c.ended.join(',')}), nothing counted for b's join (${c.cb0} → ${countOf(c.w, c.b)}: the first's restart alone)`, c.ended.join() === c.a && countOf(c.w, c.b) === c.cb0 + 1, { ended: c.ended });
    const noJoin = M.load(ENG_REL, anchored(engText, "    if (q.joined) { out.waits.push({ serverId: t.serverId, why: 'joined' });", "    if (false) { out.waits.push({ serverId: t.serverId, why: 'joined' });", 'the joined wait'), 'restart-joined-sent');
    const r = await joinScene(noJoin);
    ck(`㉔ RED (r6039 (5)): a door that takes a JOINED place for its own says the restart went out and stamps it (sent ${r.r.hub.length}, stamped ${r.stamped})`, r.r.hub.length === 1 && r.stamped, { r: r.r }); }
  // 主开发 r6039 (1) / r6083 THE MUST: A PERSON's TERMINATE IN THE RESTART's WINDOW IS HONOURED — pressed with THE PAGE's OWN FRAME (r6083's
  // law: a leg presses what the page sends): killSession's own text (src/lib/session-lifecycle.js) run with a stand-in socket and the
  // arguments every Terminate door hands it (the card, the taskbar, a window's close: no backend id), over the REAL end road
  // (src/server/conversation-ops.js): the hub's end, then the press right after it (nothing live: «not found», NOTED under the frame's
  // own id); the restart's read before its reopen: nothing reopened, the person's record kept, the count NOT TAKEN, the carry gone
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const pageKillFrame = (webuiId) => {
    const src = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
    const m = /\n  killSession\(webuiId, backendSessionId\) \{\n([\s\S]*?)\n  \},\n/.exec(src);
    if (!m) throw new Error('ANCHOR GONE: the page\'s killSession (src/lib/session-lifecycle.js)');
    const frames = [], ws = { send: (f) => frames.push(f), request: (f) => { frames.push(f); return () => { }; } };
    new Function('webuiId', 'backendSessionId', m[1]).call({ ws }, webuiId, undefined, { endTree: true });   // the doors' own arguments
    return frames;
  };
  { const f = pageKillFrame('sess-x');
    ck('㉔ (r6083) the page\'s Terminate sends ONE frame naming the conversation\'s SERVER id alone (no backend id) — the frame these legs press', f.length === 1 && f[0].type === 'kill' && f[0].sessionId === 'sess-x' && !('backendSessionId' in f[0]), f); }
  const endRoad = (w, kept) => OPS.forDeps({ activeSessions: w.sessions,
    endSession: async (data, { reply = () => { } } = {}) => { const id = String((data && data.sessionId) || ''); const had = w.sessions.has(id); w.sessions.delete(id); try { reply({ type: 'killed', sessionId: id, ok: had }); } catch { } },
    keepEnded: async (sock, meta, endedBy) => { kept.push({ sock, kind: endedBy && endedBy.kind }); return true; } });
  // the by ws-handler's kill case hands the end road for a PERSON's PAGE: byOfWs's own text run over such a socket (r6166 (3))
  const byOfWsSrc = /\n  const byOfWs = (\(ws\) => \(\{[^\n]*\}\));/.exec(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'));
  if (!byOfWsSrc) throw new Error('ANCHOR GONE: ws-handler\'s byOfWs');
  const byOfWs = new Function('return ' + byOfWsSrc[1])();
  const pageBy = byOfWs({ _actBy: 'human:me', _personPage: true }), sockBy = byOfWs({ _actBy: 'human:me' });
  ck('㉔ (r6166 (3)) a person\'s own page hands the end road its mark (personPage); any other frame on the socket does not', pageBy.personPage === true && !('personPage' in sockBy), { pageBy, sockBy });
  const press = (ops, sid, by = pageBy) => Promise.all(pageKillFrame(sid).map((f) => ops.endConversation(f, by)));   // ws-handler's kill case: the frame as it came, byOfWs's by
  const pressScene = async (E, pressBy = pageBy) => { const w = cold(E), sid = 'sess-rs-press'; const s = conv(w, sid); s.sockName = 'cw-rs-press'; const c0 = countOf(w, sid);
    const kept = [], ops = endRoad(w, kept);
    holder.road.end = async (t, by) => { holder.road.ended.push(t.sessionId); holder.road.bys.push(by || null);
      await ops.endConversation(t, by);   // the hub's own end (kept as the pool's restart)
      await press(ops, t.sessionId, pressBy); };   // the press, in the window, with the page's own frame
    holder.road.personEnded = (s2, id, at, o) => ops.personEndDuring(s2, id, at, o);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    await until(() => kept.some((k) => k.kind === 'person') || holder.road.reopened.length > 0); await until(() => false, 60);
    return { w, sid, c0, kept, reopened: holder.road.reopened.length }; };
  { const c = await pressScene(engMod);
    ck(`㉔ (r6039 (1)) a person's Terminate in the restart's window (after the hub's end, before its reopen) is HONOURED: nothing reopened (${c.reopened}), the person's record kept (${c.kept.map((k) => k.kind).join(' → ')}), the count NOT TAKEN (${c.c0} → ${countOf(c.w, c.sid)}), the carry gone`,
      c.reopened === 0 && c.kept.map((k) => k.kind).join() === 'restart,person' && countOf(c.w, c.sid) === c.c0 && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && !c.w.eng._crossLinesOwed.has('c-' + c.sid), { kept: c.kept });
    const noPress = M.load(ENG_REL, anchored(engText, "    try { byPerson = typeof road.personEnded === 'function' && !!(await road.personEnded(s, t.serverId, endAt)); } catch { byPerson = false; }\n", '', 'the person\'s end read'), 'restart-press-lost');
    const r = await pressScene(noPress);
    ck(`㉔ RED: a restart that does not read the person's end reopens the conversation anyway (reopened ${r.reopened}) and counts it (${r.c0} → ${countOf(r.w, r.sid)}) — the press is lost`, r.reopened === 1 && countOf(r.w, r.sid) === r.c0 + 1, { kept: r.kept });
    const n = await pressScene(engMod, sockBy);
    ck(`㉔ (r6166 (3)) a frame on the socket that is NOT a person's page is never noted as a person's end: the restart goes on (reopened ${n.reopened})`, n.reopened === 1 && !n.kept.some((k) => k.kind === 'person'), { kept: n.kept }); }
  // r6083 (a): THE WINDOW ENDS AT THE REOPEN's RETURN, AND A PRESS INSIDE THE REOPEN IS NOT LOST — the page's press placed while the reopen
  // is in flight: read once more at the reopen's return; the reopened conversation is then ended AS THAT PERSON's END (its record the person's)
  const reopenPressScene = async (E) => { const w = cold(E, { extra: sceneWorld }), sid = 'sess-rs-press2'; const s = conv(w, sid); s.sockName = 'cw-rs-press2';
    const kept = [], ops = endRoad(w, kept), NEW = 'sess-rs-press2-new';
    holder.road.end = async (t, by) => { holder.road.ended.push(t.sessionId); holder.road.bys.push(by || null); await ops.endConversation(t, by); };
    holder.road.personEnded = (s2, id, at, o) => ops.personEndDuring(s2, id, at, o);
    holder.road.reopen = async (item, o) => { holder.road.reopened.push({ key: item.sessionKey, by: o && o.by });
      w.sessions.set(NEW, { ...s, _webuiId: NEW, sockName: 'cw-rs-press2-new', clients: new Map() });   // the reopened conversation, live
      await press(ops, sid);   // the person's press on the window it had (its old id), while the reopen is in flight
      return { ok: true, sessionId: NEW }; };
    const n0 = roadSaid.length; quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    await until(() => holder.road.reopened.length > 0); const dec = await roadDecided(n0, sid, () => !w.sessions.has(NEW), 1500);
    return { w, sid, kept, dec, live: w.sessions.has(NEW) }; };
  { const c = await reopenPressScene(engMod);
    ck(`㉔ (r6083 (a)) a press while the REOPEN is in flight is not lost: read again at the reopen's return, the reopened conversation is ended as that person's end (still live: ${c.live}; records ${c.kept.map((k) => k.kind).join(' → ')})`,
      !c.live && c.kept.map((k) => k.kind).join() === 'restart,person', { kept: c.kept });
    const noLate = M.load(ENG_REL, anchored(engText, "    if (res.sessionId && !res.already) { try { late = typeof road.personEnded === 'function' ? await road.personEnded(s, t.serverId, endAt, { keep: false }) : null; } catch { late = null; } }\n", '', 'the read at the reopen\'s return'), 'restart-late-press-lost');
    const r = await reopenPressScene(noLate);
    ck(`㉔ RED: without the read at the reopen's return the press inside the reopen is lost — the reopened conversation runs on (still live: ${r.live}) — ${factWords(r.dec)}`, r.live === true, { kept: r.kept }); }
  // 主开发 r6039 (2): THE LINK IS RE-POINTED ONLY WHEN THE ROAD TOOK THE MOVE — a cross move with no page, its hub start refused (this hour's
  // limit): the move answers pending, and nothing is re-pointed or carried; an end not confirmed AFTER the move was made: the move undone
  const dX = (w) => ({ to: w.id.Q, cross: { from: 'Claude subscription', fromId: 'claude', to: 'DeepSeek', toId: 'pv-deepseek', model: OPUS, toModel: 'deepseek-chat' } });
  const capMove = async (E) => { const w = cold(E), sid = 'sess-rs-mvcap'; const s = conv(w, sid);
    for (let i = 0; i < 400 && countOfKey(w, w.id.Q) < 30; i++) w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: w.id.Q, name: 'x' }, hold: null });
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsHour-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, r, link: w.am.poolCurrentFor(w.P, sid) }; };
  const endMove = async (E) => { const w = cold(E, { road: { endOk: false } }), sid = 'sess-rs-mvend'; const s = conv(w, sid);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsEnd-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, r, link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await capMove(engMod);
    ck(`㉔ (r6039 (2)) a cross move with no page whose hub start is REFUSED (this hour's limit): it answered pending, and NOTHING is re-pointed (the link on ${c.w.tagOf(c.link)}) or carried — the CLI and the link name one member`,
      c.r.moved === true && c.r.pending === true && c.link === c.w.id.D && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && !c.w.eng._crossLinesOwed.has('c-' + c.sid) && holder.road.ended.length === 0, { r: c.r });
    const e = await endMove(engMod);
    ck(`㉔ (r6039 (2)) …the move made at its go, then its END NOT CONFIRMED: the move is undone — the link back on ${e.w.tagOf(e.link)}, nothing carried, nothing owed`,
      e.r.moved === true && e.link === e.w.id.D && !e.w.eng._crossPlacementOwed.has('c-' + e.sid) && !e.w.eng._crossLinesOwed.has('c-' + e.sid) && holder.road.reopened.length === 0, { r: e.r });
    const UNDO = '    if (made) {\n      if (toFallback) linkWord';
    const eager = M.load(ENG_REL, anchored(anchored(engText, '  const r = sendColdRestart(poolId, [{ serverId: sid, backend: convBackend(s2),', '  go(); const r = sendColdRestart(poolId, [{ serverId: sid, backend: convBackend(s2),', 'the move made before its road'), UNDO, '    if (false) {\n      if (toFallback) linkWord', 'no undo'), 'cross-move-eager');
    const rc = await capMove(eager);
    ck(`㉔ RED (today's shape: re-pointed before the road decides, never undone): the refused restart leaves the link on ${rc.w.tagOf(rc.link)} while the CLI runs on D`, rc.link === rc.w.id.Q, { r: rc.r });
    const noUndo = M.load(ENG_REL, anchored(engText, UNDO, '    if (false) {\n      if (toFallback) linkWord', 'no undo'), 'cross-move-no-undo');
    const re = await endMove(noUndo);
    ck(`㉔ RED: a move never undone after an end not confirmed leaves the link on ${re.w.tagOf(re.link)} and its carry`, re.link === re.w.id.Q && re.w.eng._crossPlacementOwed.has('c-' + re.sid), { r: re.r }); }
  // r6083 (c): THE PAGE ROAD's GO COMES FIRST — a cross move with the page that shows it, its re-point FAILING: a wait — the page not asked,
  // nothing carried, the hold released (as before the follow)
  const failGo = async (E) => { const p = page(), w = cold(E, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-gofail'; const s = conv(w, sid, { page: p }); const c0 = countOfKey(w, w.id.Q);
    const orig = w.am.ensureSessionPoolLink; w.am.ensureSessionPoolLink = function (...a) { if (a[1] === sid && a[2] === w.id.Q) throw new Error('a re-point that fails (placed)'); return orig.apply(this, a); };
    let r; try { r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w))); } finally { w.am.ensureSessionPoolLink = orig; }
    return { w, sid, r, sent: p.sent.length, c0, c1: countOfKey(w, w.id.Q), link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await failGo(engMod);
    ck(`㉔ (r6083 (c)) the page road's go comes FIRST: a re-point that fails is a WAIT — the page not asked (${c.sent}), nothing carried, the hold released (${c.c0} → ${c.c1}), the link on ${c.w.tagOf(c.link)}`,
      c.r.moved === false && c.sent === 0 && c.c1 === c.c0 && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && c.link === c.w.id.D, { r: c.r });
    const sendFirst = M.load(ENG_REL, anchored(engText, "      if (typeof t.go === 'function') { const g = t.go(); if (g !== true) { const why = typeof g === 'string' ? g : 'repoint-failed'; try { spendGuard.release({ hold: av.hold }); } catch { } out.waits.push({ serverId: t.serverId, why }); console.log(`[pool] restart ${poolId}/${t.serverId}: its move was not made (${why}) — its page not asked, nothing carried`); continue; } }\n", "      if (typeof t.go === 'function') t.go();\n", 'the page road\'s go a wait'), 'page-go-ignored');
    const r = await failGo(sendFirst);
    ck(`㉔ RED: a page road that asks its page whatever its go answered sends the restart of a move that was not made (sent ${r.sent}) and counts it`, r.sent === 1, { r: r.r }); }
  // r6083 (d): A GO NEVER WRITES OVER A PERSON's PIN — (i) a person's pin while the move waited in the line: its go REFUSES (a wait), the pin's
  // link stands; (ii) a person's pin to the move's member during its end, the end then not confirmed: the undo leaves the person's link
  const pinWhileWaiting = async (E) => { const w = cold(E, { scene: { D: LIVE, Q: LIVE, R: LIVE }, road: { maxStarts: 1, perAskerMax: 5 }, extra: sceneWorld }), a = 'sess-rs-pw1', b = 'sess-rs-pw2';
    conv(w, a); const sb = conv(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, b, sb, w.id.D, dX(w)));   // b's move takes its place behind a's
    w.am.ensureSessionPoolLink(w.P, b, w.id.R, { why: 'per-session-switch' });   // ANOTHER writer moves b's link to R meanwhile (the pool's own re-point: no pin — the pin check's legs are M1's)
    const n0 = roadSaid.length; release(); const dec = await roadDecided(n0, b, () => holder.road.ended.length > 1, 600);
    return { w, b, r, dec, link: w.am.poolCurrentFor(w.P, b), ended: holder.road.ended.slice() }; };
  { const c = await pinWhileWaiting(engMod);
    ck(`㉔ (r6083 (d), restated r6190) a link another writer moved while the move waited in the line: its go REFUSES — nothing ended for it (the hub ended ${c.ended.join(',')}), that link stands (${c.w.tagOf(c.link)}) — ${factWords(c.dec)}`,
      c.r.pending === true && !c.ended.includes(c.b) && c.link === c.w.id.R, { r: c.r });
    const overPin = M.load(ENG_REL, anchored(engText, "      if (linkNow !== prevLink) {", "      if (false) {", 'the go\'s link check'), 'go-over-link');   // the link check ALONE (no pin in this scene: it bites alone)
    const r = await pinWhileWaiting(overPin);
    ck(`㉔ RED: a go that does not ask the link again writes over the link another writer set (the link on ${r.w.tagOf(r.link)})`, r.link === r.w.id.Q, { r: r.r }); }
  // 主开发 r6166 M1: …NOR A PERSON's PIN THE LINK DOES NOT SHOW — while the move's place waits, the person pins the member the link already
  // names (it stays where it is), or clears the pin that asked the move: the go refuses, nothing re-pointed, nothing ended for it
  const pinKept = async (E, how) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 }, extra: sceneWorld }), a = 'sess-rs-pk1', b = 'sess-rs-pk2';
    conv(w, a); const sb = conv(w, b);
    if (how === 'clear') sb._poolPin = { memberId: w.id.Q, at: Date.now() - 1000, by: 'user' };   // the pin that asked the move (onto Q)
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, b, sb, w.id.D, dX(w)));   // b's move takes its place behind a's
    sb._poolPin = how === 'clear' ? null : { memberId: w.id.D, at: Date.now(), by: 'user' };   // the person: «stay on D» / the pin cleared
    const n0 = roadSaid.length; release(); const dec = await roadDecided(n0, b, () => holder.road.ended.length > 1, 600);
    return { w, b, r, dec, link: w.am.poolCurrentFor(w.P, b), ended: holder.road.ended.slice(), carry: w.eng._crossPlacementOwed.has('c-' + b) }; };
  const noPinCheck = M.load(ENG_REL, anchored(engText, "      if (atNow !== pinAt0 && !(p && p.memberId === d.to)) {", "      if (false) {", 'the go\'s pin check'), 'go-over-same-pin');
  for (const how of ['same', 'clear']) {
    const c = await pinKept(engMod, how);
    ck(`㉔ (r6166 M1) the person ${how === 'same' ? 'pins the member the link already names' : 'clears the pin that asked the move'} while its place waits: the go REFUSES — nothing ended for it (the hub ended ${c.ended.join(',')}), the link on ${c.w.tagOf(c.link)}, nothing carried — ${factWords(c.dec)}`,
      c.r.pending === true && !c.ended.includes(c.b) && c.link === c.w.id.D && !c.carry, { r: c.r });
    const r = await pinKept(noPinCheck, how);
    ck(`㉔ RED: a go that asks only the link restarts it onto the other provider against the person's ${how === 'same' ? 'pin' : 'clear'} (the hub ended ${r.ended.join(',')}, the link on ${r.w.tagOf(r.link)})`, r.ended.includes(r.b) && r.link === r.w.id.Q, { r: r.r });
  }
  const pinInEnd = async (E) => { const w = cold(E, { road: { endOk: false } }), sid = 'sess-rs-pinend'; const s = conv(w, sid);
    const end0 = holder.road.end; holder.road.end = async (t, by) => { w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'pin' }); s._poolPin = { memberId: w.id.Q, at: Date.now(), by: 'user' }; return end0(t, by); };   // the person pins it to the move's member during its end
    quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsEnd-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await pinInEnd(engMod);
    ck(`㉔ (r6083 (d)) a person's pin to the move's member during its end, the end then not confirmed: the undo leaves the person's link (${c.w.tagOf(c.link)}) — a link goes back only when nothing but the move wrote it since`, c.link === c.w.id.Q, null);
    const undoAny = M.load(ENG_REL, anchored(engText, "          if (prevLink !== d.to && names && own && !pinned) {", "          if (prevLink !== d.to && names) {", 'the undo\'s witnesses'), 'undo-over-pin');
    const r = await pinInEnd(undoAny);
    ck(`㉔ RED: an undo that asks only whether the link names the move's member puts it back over the person's pin (the link on ${r.w.tagOf(r.link)})`, r.link === r.w.id.D, null); }
  // r6083 (e): the member a move hands to is the member judged and carried, for EVERY move that hands a go — one that names no model too
  const noModel = async (E) => { const w = cold(E), sid = 'sess-rs-nomodel'; const s = conv(w, sid);
    let landed = null; holder.road.reopen = async (item) => { holder.road.reopened.push({ key: item.sessionKey, model: item.model || null }); landed = w.eng.poolChooserForModel(w.P, { resumeOf: String(item.sessionKey).split(':')[1] }); return { ok: true }; };
    const d = dX(w); d.cross = { ...d.cross, toModel: null };
    quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, d)); await until(() => holder.road.reopened.length > 0);
    return { w, sid, landed }; };
  { const c = await noModel(engMod);
    ck(`㉔ (r6083 (e)) a move that names no model still lands on the member it hands to: charged on Q (${countOfKey(c.w, c.w.id.Q)}), on D (${countOfKey(c.w, c.w.id.D)}), its resume's chooser answers ${c.w.tagOf(c.landed)}`,
      c.landed === c.w.id.Q && countOfKey(c.w, c.w.id.Q) === 1 && countOfKey(c.w, c.w.id.D) === 0, null);
    const byModel = M.load(ENG_REL, anchored(engText, "  const landsNow = (t.to && (typeof t.go === 'function' || t.model)) ? t.to : (linkMemberOf(s) || t.to);", "  const landsNow = (t.model && t.to) ? t.to : (linkMemberOf(s) || t.to);", 'where a move hands to'), 'lands-by-model-only');   // stale-pins: kept — the earlier form is the RED's own text
    const r = await noModel(byModel);
    ck(`㉔ RED (the earlier form: a move kept its target only with a model): it is judged on the link's member and its resume lands on ${r.w.tagOf(r.landed)}`, r.landed !== r.w.id.Q, null); }
  // 主开发 r6039 (7): the restart's carry is swept by age at a WRITE too (a restart whose resume never came leaves none for ever)
  { const p = page(), w = cold(engMod, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-sweep'; conv(w, sid, { page: p });
    w.eng._crossPlacementOwed.set('c-old-sweep', { poolId: w.P, to: w.id.Q, at: Date.now() - 31 * 60e3, fromSid: 'x', restart: true });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    ck('㉔ (r6039 (7)) a carry past its half hour is swept at the next restart\'s WRITE, not only at a read of its own id', !w.eng._crossPlacementOwed.has('c-old-sweep') && p.sent.length === 1, [...w.eng._crossPlacementOwed.keys()]); }
  // 主开发 r5961 (e): a cross-provider move with NO page connected at all goes to the hub's road when that road can take it
  { const d = { to: null, cross: { from: 'Claude subscription', fromId: 'claude', to: 'DeepSeek', toId: 'pv-deepseek', model: OPUS, toModel: 'deepseek-chat' } };
    const w = cold(), sid = 'sess-rs-cross'; const s = conv(w, sid);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, { ...d, to: w.id.Q }));
    await until(() => holder.road.reopened.length > 0);
    ck(`㉔ (r5961 (e)) a cross-provider move with NO page connected goes to the hub's road: moved (${r.moved}), ended and resumed on its model (${(holder.road.reopened[0] || {}).model})`,
      r.moved === true && holder.road.ended.join() === sid && (holder.road.reopened[0] || {}).model === 'deepseek-chat', r);
    const w2 = cold(engMod, { extra: { getRestartRoad: () => null } }), s2 = conv(w2, 'sess-rs-cross2');
    const r2 = quietSync(() => w2.eng.applyCrossMove(w2.P, 'sess-rs-cross2', s2, w2.id.D, { ...d, to: w2.id.Q }));
    ck('㉔ …with no road built it waits as before, nothing re-pointed (no-client)', r2.moved === false && r2.why === 'no-client' && w2.am.poolCurrentFor(w2.P, 'sess-rs-cross2') === w2.id.D, r2);
    const pageOnly = M.load(ENG_REL, anchored(engText, '  if (!open && hubNo) {', '  if (!open) {', 'the cross move\'s no-page check'), 'cross-page-only');
    const w3 = cold(pageOnly), s3 = conv(w3, 'sess-rs-cross3');
    const r3 = quietSync(() => w3.eng.applyCrossMove(w3.P, 'sess-rs-cross3', s3, w3.id.D, { ...d, to: w3.id.Q }));
    ck('㉔ RED (today\'s shape): the page-only check leaves it waiting for a page though the hub\'s road could restart it', r3.moved === false && r3.why === 'no-client' && holder.road.ended.length === 0, r3); }
  // RED: the door without its count (the page's road, the guard taken out there)
  { const uncounted = M.load(ENG_REL, anchored(engText, "      try { av = spendGuard.authorize({ reason: t.byPerson ? TERMINAL_PRESS_ROW : 'pool-restart', session: s, sessionId: t.serverId, sessionName: s.name || null, identity }); } catch { av = { ok: false, why: 'guard-threw' }; }\n", "      av = { ok: true, hold: null }; const spendGuard = { note() { }, release() { } };   // the count taken out\n", 'the restart\'s count'), 'restart-uncounted');
    const p = page(), w = cold(uncounted), sid = 'sess-rs-red'; conv(w, sid, { page: p }); const c0 = countOf(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    ck(`㉔ RED: a door without the count restarts uncounted (${c0} → ${countOf(w, sid)}, the page asked ${p.sent.length})`, p.sent.length === 1 && countOf(w, sid) === c0); }
  // the stand-in rule (主开发 r5913, accepted): every session the hub MAKES writes its viewers record at its creation
  { const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
    ck('㉔ the stand-in rule\'s premise: a real creation at each of the three sites writes the viewers record (ws-create, ws-handler, boot-restore)',
      /pty: null, clients: new Map\(\[\[ws, \{ cols: data\.cols \|\| 120, rows: data\.rows \|\| 30 \}\]\]\),/.test(src('src/ws-create.js')) && /pty: null, clients: new Map\(\[\[ws, \{ cols: data\.cols \|\| 120, rows: data\.rows \|\| 30 \}\]\]\),/.test(src('src/ws-handler.js')) && /\n\s+clients: new Map\(\),/.test(src('src/server/boot-restore.js'))); }
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'never-bill-engine: ' })) ck(r.name, r.pass);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
