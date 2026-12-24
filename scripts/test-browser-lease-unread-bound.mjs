#!/usr/bin/env node
import { scratchDir, anchored, freePort } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// A BROWSER PROFILE LEASE WHOSE TASK GROUPS CANNOT BE READ HAS A BOUND (row B-a64a, the browser profile lease part, lane lg-vault-file,
// 主开发 r9152 / r9159 / r9163). THE LAW: an open lease never gets more than a new ask in the same state; nothing is loosened.
//   ① THE RESOLVE (the real keeper, a lease planted on a profile its Task Group row admits, the conversation's Task Groups unread): its own
//      command is refused groups_unreadable at once and at 59 s («run the same command again once»), groups_unread_bound past 60 s (the
//      closed words: the lease is kept and works again by itself — do not try again); the lease stands. RED: the keeper without the bound.
//   ② THE CHANNEL (the real mediator over a fake Chrome, its grant's pause fact the REAL keeper's): before the bound a read call is
//      answered and an event heard; past it EVERY call is refused by the unit's own code (a read too) and no event is forwarded (counted),
//      on the scope road and the mediated road alike (the person-driving pause, by contrast, passes a read). REDs: the mediator without the
//      refusal block; the mediator without the event drop.
//   ③ THE HUB READS AGAIN BY ITSELF (the keeper's re-read, the tick's): the list reads and the conversation is still a member — the pause
//      lifts, the next call is answered, the audit line «lease-reads-again» carries the events the channel did not forward; a member no
//      more — the lease ENDS with no ask. REDs: the re-judge that never clears (a pause that never lifts); the re-read that judges nothing.
//   ④ UNTOUCHED: a lease admitted by its own conversation key, and a linked holder (its link's facts), are never bounded. RED: a mark on
//      every lease.
//   ⑤ A HUB START while the store is held pauses nothing for 60 s from the start. RED: the clock taken from before the start.
//   ⑥ the wiring: the keeper's three grants hand the bound in their pause fact; the resolve's status is 409.
//   ⑦b THE SEAMS (r9250): every acting route past the bound four ways (named, no name, an empty handle, a name that resolves to nothing); ⑧ a viewer of the PERSON, a keys
//      read that throws marks never ends; ⑨ THE CENSUS of every agent browser route (printed), a planted route with no row its red.
//   ⑦c THE ORDINARY STATE (主开发 r9308): every caller kind (a live conversation, its job, a job of a STOPPED conversation, a helper's child
//      handle) × every acting row it may use, on a profile a Task Group row admits and one a conversation row admits — each act passes, each
//      lease stands; its reds the facts dropped at the tab seam (refused) and, with «not live» dropped too, the job DETACHED. ⑧b the tick
//      says a bound nobody read, once, as a lease event the bridge sends a person already watching. ⑦b + one red a seam, the strict withdraw,
//      the audit's own why and its one judgement a request.
//   ⑦ THE ACT ROUTES (r9159 (a), the second commit): the REAL routes over the real keeper — each of the seven that reads or drives
//      through a held lease is refused at once by the resolve's own facts (groups_unreadable, groups_unread_bound past the bound); the
//      acts that only let go (close its own tab, withdraw its own takeover request, cancel its own passkey ask) never are. RED: a
//      routes copy where one route does not ask the judge.
// Run: node scripts/test-browser-lease-unread-bound.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const B = require('../src/browser-profiles.js');
const K = require('../src/server/browser-keeper.js');
const GS = require('../src/server/grants-store.js');
const HOLD = require('../src/server/groups-hold.js');
const MED = require('../src/server/cdp-mediator.js');
const BM = require('../src/browser-mediation.js');
const SB = require('../src/server/browser-stream.js');
const { WebSocket, WebSocketServer } = require('ws');
const { ok, report } = checker();
const MC = mutantCopies('browser-lease-unread-bound', REPO);
const quiet = { log() { }, warn() { }, error() { } };
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const KSRC = src('src/server/browser-keeper.js'), MSRC = src('src/server/cdp-mediator.js'), RSRC = src('src/routes/browser.js');
let clock = Date.UTC(2026, 11, 5, 12, 0, 0);
const now = () => clock;
const ROOT = scratchDir('browser-lease-unread-bound');
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(HOME, { recursive: true });
const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 15)); } return fn(); };   // a wait's bound, never a verdict
const G = 'T-261205-lease', G_OTHER = 'T-261205-other', LINK = 'pl-1a2b3c4d';
const KEY = 'bk-0000a64a', KEY_OWN = 'bk-0000a64b', HOLDER = 'bk-5eed0a64', KEY_X = 'bk-0000a64c';
/** the Task Groups a key belongs to NOW, as the wiring answers them (taskIdsForKey) — set by each leg */
const groupsOf = new Map();
const taskIdsForKey = (bk) => groupsOf.get(bk) || { ids: [], unreadable: false, live: false };
/** a profile's list AS THE STORE READS IT (the grants store's read road over its own file) */
function rowAsRead(tag, id, to) {
  const d = path.join(ROOT, 'rows-' + tag); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'grants.json'), JSON.stringify({ v: 1, rows: [{ door: 'browser-profile', resource: id, to, except: [] }] }));
  return B.useOfRows(GS.create({ dataDir: d }).rowsFor('browser-profile', id));
}
/** ONE keeper (the tree's, or a copy) over its own data folder: a profile its Task Group row admits, one its conversation row admits,
 *  one a link admits — each with a lease planted as the keeper holds it */
function keeperOf(Kmod, tag, { mediator = null, lineage = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: '/nonexistent', HOME }), log: quiet, now, tickMs: 3600e3, install: false, taskIdsForKey, ...(mediator ? { mediator } : {}), ...(lineage ? { groupLineageOf: lineage } : {}) });
  // ordinary named profiles (a legacy shared one keeps its cooperative sharing — the held store's re-judge passes it by, rightly)
  const mk = (label, id, to) => { k.createProfile({ label }, { id }); const p = k.profile(id); p.grantUse = rowAsRead(`${tag}-${id}`, id, to); return p; };
  const grp = mk('Team browser', 'bp-0000a641', [{ kind: 'group', id: G }]);
  const own = mk('Own browser', 'bp-0000a642', [{ kind: 'conversation', key: KEY_OWN }]);
  const lnk = mk('Linked use', 'bp-0000a643', [{ kind: 'peer', peer: LINK, of: 'everyone' }]);
  const lease = (profileId, browserKey, extra = {}) => k._reg().leases.push({ profileId, browserKey, sessionId: null, targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null, ...extra });
  lease(grp.id, KEY); lease(own.id, KEY_OWN); lease(lnk.id, HOLDER, { peer: { link: LINK, key: 'conv-b-0001', name: 'Planner' } });
  return { k, grp, own, lnk, D };
}
const resolveOf = async (k, profileId, browserKey) => { try { await k.attach({ profileId, browserKey, sessionId: null, taskIds: [], groupsUnreadable: true }); return { code: 'admitted' }; } catch (e) { return { code: e && e.code, error: String(e && e.message), remedy: e && e.remedy }; } };
const auditOf = async (w) => { await w.k.auditWritten(); /* B-574d family (2) (主开发 r11374, lane bl-vault): the keeper's line is queued — read after it is written */ try { return fs.readFileSync(path.join(w.D, 'browser-audit.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const leaseOn = (k, profileId, browserKey) => !!B.findLease(k._reg().leases, profileId, browserKey);
const unread = (bk) => groupsOf.set(bk, { ids: [], unreadable: true, live: true });
const member = (bk, ids) => groupsOf.set(bk, { ids, unreadable: false, live: true });

try {
  console.log('① THE RESOLVE — refused at once while unread, the closed code past the bound, the lease kept');
  {
    const run1 = async (Kmod, tag) => {
      const w = keeperOf(Kmod, tag); unread(KEY);
      const t0 = clock; const a = await resolveOf(w.k, w.grp.id, KEY);
      clock = t0 + 59 * 1000; const b = await resolveOf(w.k, w.grp.id, KEY);
      clock = t0 + 61 * 1000; const c = await resolveOf(w.k, w.grp.id, KEY);
      const out = { a, b, c, stands: leaseOn(w.k, w.grp.id, KEY), audit: (await auditOf(w)).map((l) => l.verb) };
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return out;
    };
    const r = await run1(K, 'resolve');
    ok(r.a.code === 'groups_unreadable' && r.b.code === 'groups_unreadable' && /run the same command again once/.test(r.a.error), 'its own command while its Task Groups are unread: groups_unreadable at once and at 59 s — «run the same command again once» (nothing loosened)', r);
    ok(r.c.code === B.UNREAD_BOUND_CODE && r.c.error.includes('could not be read for 60 s') && r.c.error.includes('your lease is kept and works again by itself once it reads') && /do not try again/.test(r.c.error) && /do not run it again/.test(r.c.remedy || ''),
      'past 60 s the CLOSED code groups_unread_bound and its own words (the lease kept, works again by itself, do not try again) — never a revoke\'s', r.c);
    ok(r.stands && r.audit.filter((v) => v === 'lease-unread-bound').length === 1, 'the lease STANDS through it all; the bound said ONCE in the audit', r);
    ok(r.audit.filter((v) => v === 'lease-unread-unbounded').length === 1, 'r9197 (8): THE RAW ROAD said once in the audit (no mediator here: its own channel is not bounded) — «lease-unread-unbounded»', r.audit);
    const redRaw = await run1(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    if (raw) { audit({ sessionId, browserKey, profileId: p.id, verb: 'lease-unread-unbounded', ok: false });", "    if (false) {", 'the raw road unsaid'), 'r1-raw'), 'resolve-red-raw');
    ok(!redRaw.audit.includes('lease-unread-unbounded'), 'RED (the raw road unsaid): no audit line names it — ① reads it', redRaw.audit);
    const red = await run1(MC.load('src/server/browser-keeper.js', anchored(KSRC, "const ub = unreadBoundOf(p, browserKey, sessionId); if (ub) throw namedError(ub.code, ub.error, { remedy: ub.remedy }); }", "}", 'the resolve without the bound'), 'r1-no-bound'), 'resolve-red');
    ok(red.c.code === 'groups_unreadable', 'RED (the keeper without the bound at the resolve): past 60 s still «run the same command again once» — ① reads it', red.c);
  }

  console.log('② THE CHANNEL — past the bound every call refused by its own code, no event forwarded (the real mediator, the real keeper\'s fact)');
  const ups = []; const fakePort = await freePort();   // 主开发 r13959: the helper's pick (scratch.mjs: the band, claimed for this process's life)
  // the fake Chrome answers HTTP (json/list, json/version) and the browser's WebSocket on ONE port; an attach answers a page session
  const httpSrv = require('node:http').createServer((q, r) => { r.setHeader('content-type', 'application/json'); if (q.url === '/json/list' || q.url === '/json') { r.end(JSON.stringify([{ id: 'T0', type: 'page', url: 'about:blank', title: 't0', webSocketDebuggerUrl: `ws://127.0.0.1:${fakePort}/devtools/page/T0` }])); return; } if (q.url === '/json/version') { r.end(JSON.stringify({ Browser: 'Chrome/158.0.0.0', webSocketDebuggerUrl: `ws://127.0.0.1:${fakePort}/devtools/browser/fake-a64a` })); return; } r.statusCode = 404; r.end('{}'); });
  await new Promise((r) => httpSrv.listen(fakePort, '127.0.0.1', r));
  const chrome = new WebSocketServer({ server: httpSrv });
  chrome.on('connection', (ws) => { ups.push(ws); ws.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m.id == null) return; const result = m.method === 'Target.getTargets' ? { targetInfos: [{ targetId: 'T0', type: 'page', url: 'about:blank', title: 't0', attached: false }] } : m.method === 'Target.attachToTarget' ? { sessionId: 'S0' } : {}; ws.send(JSON.stringify({ id: m.id, result, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); }); });
  const UP = `ws://127.0.0.1:${fakePort}/devtools/browser/fake-a64a`;
  let mark = 0;
  /** one grant on the REAL mediator (the tree's or a copy), its pause fact the given function → its client and the reads */
  const channel = async (MEDmod, mode, pausedFn, { profileId = 'bp-0000a641', browserKey = KEY, med: given = null, unread = null } = {}) => {
    ups.length = 0;
    const med = given || MEDmod.create({ log: quiet }); await med.listen();
    const g = await med.grantFor({ profileId, browserKey, upstream: UP, targetIds: ['T0'], mode, paused: pausedFn, ...(unread ? { unread } : {}) });
    const heard = [], replies = new Map(); let id = 100;
    const cdp = new WebSocket(g.url); await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
    cdp.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id != null) replies.set(m.id, m); else if (m.method) heard.push(m); });
    await until(() => ups.length >= 1);
    const call = async (method, params = {}, sessionId = null) => { const i = ++id; cdp.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); return await until(() => replies.get(i), 3000) || { id: i, none: true }; };
    /** a raw event of the browser toward the daemon (any method, a session or none) → heard within the bound, or not */
    const push = async (method, params = {}, sessionId = null, ms = 250) => { const tag = `m-${++mark}`; for (const u of ups) u.send(JSON.stringify({ method, params: { ...params, tag }, ...(sessionId ? { sessionId } : {}) })); return !!(await until(() => heard.some((m) => m.method === method && m.params && m.params.tag === tag), ms)); };
    /** the scoped address's HTTP side (json/list) → its status and code */
    const list = async () => { try { const r = await fetch(`${g.httpBase}/json/list`); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, code: j && j.error ? String(j.error) : null, tabs: Array.isArray(j) ? j.length : null }; } catch (e) { return { status: 0, code: String(e && e.message) }; } };
    // an event of the page toward the daemon: heard, or not within the bound (absence judged after the bound; the drop-free RED shows it arrives)
    const event = async () => { const title = `sentinel-${++mark}`; for (const u of ups) u.send(JSON.stringify({ method: 'Target.targetInfoChanged', params: { targetInfo: { targetId: 'T0', type: 'page', url: 'about:blank', attached: false, title } } })); return !!(await until(() => heard.some((m) => m.method === 'Target.targetInfoChanged' && m.params.targetInfo.title === title), 250)); };
    return { med, g, call, push, list, event, async close() { try { cdp.close(); } catch { } if (!given) { try { med.shutdown(); } catch { } } } };
  };
  const codeOf = (rep) => (!rep || rep.none ? 'NO REPLY' : rep.error && typeof rep.error.message === 'string' ? rep.error.message.split(':')[0] : null);
  const scene2 = async (MEDmod, mode, tag) => {
    const w = keeperOf(K, tag); unread(KEY);
    const ch = await channel(MEDmod, mode, () => w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }) || false, { unread: () => w.k.unreadStateFor({ profileId: w.grp.id, browserKey: KEY }) });
    const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);   // the first unreadable judgement of THAT lease: its clock starts
    const before = { read: codeOf(await ch.call('Browser.getVersion')), heard: await ch.event() };
    clock = t0 + 61 * 1000;
    const past = { read: codeOf(await ch.call('Browser.getVersion')), heard: await ch.event(), heard2: await ch.event() };
    const dropped = (ch.med.takeUnreadDropped({ profileId: w.grp.id, browserKey: KEY }) || {}).dropped;
    await ch.close(); clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
    return { before, past, dropped };
  };
  for (const mode of [BM.SCOPE_MODE, BM.MEDIATED_MODE]) {
    const s = await scene2(MED, mode, 'chan-' + mode);
    ok(s.before.read === null && s.before.heard === true, `(${mode}) before the bound: a read call answered by the browser, an event heard`, s.before);
    ok(s.past.read === B.UNREAD_BOUND_CODE && s.past.heard === false && s.past.heard2 === false && s.dropped >= 2,
      `(${mode}) past the bound: the READ call refused by the unit's own code, no event forwarded (${s.dropped} counted, read once at the lift)`, s);
  }
  {
    // the person-driving pause, by contrast: a read passes it (the census's PAUSED_RULE) — the unread pause is no copy of it
    const ch = await channel(MED, BM.MEDIATED_MODE, () => true);
    const r = codeOf(await ch.call('Browser.getVersion')); await ch.close();
    ok(r === null, 'the PERSON-DRIVING pause (mediated road) passes a read — the unread pause refuses it: two reasons on one pause fact', { r });
  }
  const redNoRefuse = await scene2(MC.load('src/server/cdp-mediator.js', anchored(MSRC, "      if (us && !credit && !viewPass) {\n", "      if (false) {\n", 'no unread refusal'), 'r2-no-refuse'), BM.SCOPE_MODE, 'chan-red1');
  ok(redNoRefuse.past.read === null, 'RED (the mediator without its unread refusal): past the bound the read is answered — ② reads it', redNoRefuse.past);
  const redNoDrop = await scene2(MC.load('src/server/cdp-mediator.js', anchored(MSRC, "      if (ev) { const us = unreadStateOf(g); if (us && !(us === 2 && M.UNREAD_VIEW_EVENTS.has(msg.method))) { g.unreadDropped = (g.unreadDropped || 0) + 1; return; }", "      if (ev) { const us = 0;", 'no event drop'), 'r2-no-drop'), BM.SCOPE_MODE, 'chan-red2');
  ok(redNoDrop.past.heard === true, 'RED (the mediator without its event drop): past the bound the event reaches the daemon — ② reads it', redNoDrop.past);

  console.log('②b r9197: the HTTP side; the person\'s own view; the person\'s credited input; a download\'s frame — past the bound, each with its RED');
  const scene2b = async (MEDmod, tag, { viewer = false } = {}) => {
    const w = keeperOf(K, tag); unread(KEY);
    const ch = await channel(MEDmod, BM.SCOPE_MODE, () => w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }) || false, { unread: () => w.k.unreadStateFor({ profileId: w.grp.id, browserKey: KEY }) });
    const sid = ((await ch.call('Target.attachToTarget', { targetId: 'T0', flatten: true })).result || {}).sessionId || null;
    await ch.call('Browser.setDownloadBehavior', { behavior: 'allow', eventsEnabled: true });
    const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);
    const dl = (guid) => ch.push('Browser.downloadWillBegin', { guid, frameId: 'T0', url: 'http://shop.example.test/f.txt', suggestedFilename: 'f.txt' }, null, 150);
    const before = { list: await ch.list(), dl: await dl('g-before'), cast: codeOf(await ch.call('Page.startScreencast', { format: 'jpeg' }, sid)), frame: await ch.push('Page.screencastFrame', { data: '', metadata: {}, sessionId: 1 }, sid, 150) };
    if (viewer) w.k.noteViewers(KEY, w.grp.id, 1, 1);   // r9250 (4): one viewer, signed in as the PERSON
    clock = t0 + 61 * 1000;
    const credit = ch.med.creditInput({ profileId: w.grp.id, browserKey: KEY, record: { type: 'input_keyboard', eventType: 'keyDown', key: 'a' } });
    const past = { list: await ch.list(), dl: await dl('g-past'), cast: codeOf(await ch.call('Page.startScreencast', { format: 'jpeg' }, sid)), frame: await ch.push('Page.screencastFrame', { data: '', metadata: {}, sessionId: 2 }, sid, 150), read: codeOf(await ch.call('Browser.getVersion')),
      credited: codeOf(await ch.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a' }, sid)), uncredited: codeOf(await ch.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'b' }, sid)), stop: codeOf(await ch.call('Page.stopScreencast', {}, sid)) };
    Promise.resolve(credit).catch(() => null);
    const took = ch.med.takeUnreadDropped({ profileId: w.grp.id, browserKey: KEY }) || {};
    await ch.close(); clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
    return { sid, before, past, took };
  };
  {
    const C = B.UNREAD_BOUND_CODE;
    const nv = await scene2b(MED, 'chan-b-noview'), vw = await scene2b(MED, 'chan-b-view', { viewer: true });
    ok(!!nv.sid && nv.before.list.status === 200 && nv.past.list.status === 409 && nv.past.list.code === C, '(1) THE HTTP SIDE of the scoped address: json/list answers before the bound, past it 409 by the unit\'s own code (the tabs, their url and title, told no more)', { before: nv.before.list, past: nv.past.list });
    ok(nv.before.cast === null && nv.before.frame === true && nv.past.cast === C && nv.past.frame === false && nv.past.read === C, '(2) NO viewer of the person attached: past the bound the screencast\'s own calls are refused and its frames dropped like everything else', { before: nv.before, past: nv.past });
    ok(vw.past.cast === null && vw.past.frame === true && vw.past.read === C && (vw.took.shown || 0) >= 2, `(2) a viewer of the PERSON attached: past the bound the screencast's own calls and frames pass (${vw.took.shown} counted apart), and a read of the holder's is still refused`, { past: vw.past, took: vw.took });
    ok(nv.past.stop === null && vw.past.stop === null, 'r9250: Page.stopScreencast ALWAYS passes while paused, a viewer or none (it gives the holder nothing and ends the upstream cast)', { nv: nv.past.stop, vw: vw.past.stop });
    ok(nv.past.credited === null && nv.past.uncredited === C, '(8) the PERSON\'s credited input passes past the bound; the same call with no credit is refused by the code', { credited: nv.past.credited, uncredited: nv.past.uncredited });
    ok(nv.before.dl === true && nv.past.dl === false && (nv.took.dropped || 0) >= 2, `(8) a download's frame the lease asked for: forwarded before the bound, dropped past it (${nv.took.dropped} not forwarded in all)`, { before: nv.before.dl, past: nv.past.dl, took: nv.took });
    const m2 = (find, repl, label) => MC.load('src/server/cdp-mediator.js', anchored(MSRC, find, repl, label), 'r2b-' + label.replace(/[^a-z]+/g, '-'));
    const rHttp = await scene2b(m2("    if (unreadStateOf(g)) { const uf = unreadFactOf(g); return answer(res, 409, { error: uf.code, message: uf.error }); }\n", '', 'no http check'), 'chan-b-r1');
    ok(rHttp.past.list.status === 200, 'RED (onRequest without its pause read): past the bound json/list still tells the tabs — (1) reads it', rHttp.past.list);
    const rView = await scene2b(m2('viewPass = (us === 2 && M.UNREAD_VIEW_METHODS.has(msg.method)) ||', 'viewPass = false ||', 'no view pass'), 'chan-b-r2', { viewer: true });
    ok(rView.past.cast === C, 'RED (no pass for the person\'s view): the screencast is refused with a viewer attached — the person\'s picture freezes; (2) reads it', rView.past);
    const rCredit = await scene2b(m2('      if (us && !credit && !viewPass) {\n', '      if (us && !viewPass) {\n', 'no credit'), 'chan-b-r3');
    ok(rCredit.past.credited === C, 'RED (the pause without the credit\'s pass): the person\'s own input is refused — (8) reads it', rCredit.past);
    const rDl = await scene2b(m2('if (deliver && unreadStateOf(g)) g.unreadDropped = (g.unreadDropped || 0) + 1; else if (deliver)', 'if (deliver)', 'no download drop'), 'chan-b-r4');
    ok(rDl.past.dl === true, 'RED (the download road without the drop): a download\'s frame reaches the paused daemon — (8) reads it', rDl.past);
  }

  console.log('③ THE HUB READS AGAIN BY ITSELF — a member: the pause lifts (the count said); a member no more: the lease ends, no ask');
  {
    const scene3 = async (Kmod, tag, after) => {
      const med = MED.create({ log: quiet }); await med.listen();
      // the keeper's count reads the SAME mediator the channel rides; the stand-in names only what a keeper calls (no grant of its own)
      const w = keeperOf(Kmod, tag, { mediator: { available: () => false, takeUnreadDropped: (x) => med.takeUnreadDropped(x), revoke: () => { } } }); unread(KEY);
      const ch = await channel(MED, BM.SCOPE_MODE, () => w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }) || false, { med, unread: () => w.k.unreadStateFor({ profileId: w.grp.id, browserKey: KEY }) });
      const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);
      clock = t0 + 61 * 1000; const notHeard = [await ch.event()];   // an event not forwarded
      after(); clock = t0 + 95 * 1000;
      const n = w.k._rereadUnread();
      const out = { notHeard, n, stands: leaseOn(w.k, w.grp.id, KEY), bound: w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }), read: codeOf(await ch.call('Browser.getVersion')), audit: (await auditOf(w)).filter((l) => /^lease-/.test(l.verb || '')) };
      await ch.close(); try { med.shutdown(); } catch { } clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return out;
    };
    const lifted = await scene3(K, 'lift', () => member(KEY, [G]));
    const again = lifted.audit.find((l) => l.verb === 'lease-reads-again');
    ok(lifted.n >= 1 && lifted.stands && lifted.bound === null && lifted.read === null && !!again && again.ok === true && lifted.notHeard.every((h) => h === false) && again.count >= 1,
      `the list reads and the conversation is still a member: the re-read lifts the pause by itself (no ask), the lease stands, the next call is answered, «lease-reads-again» said with the ${again && again.count} events its channel did not forward`, lifted);
    const ended = await scene3(K, 'end', () => member(KEY, [G_OTHER]));
    ok(!ended.stands, 'the list reads and the conversation is a member NO MORE: the lease ENDS with no ask of its holder (the one detach)', ended);
    const redLift = await scene3(MC.load('src/server/browser-keeper.js', anchored(KSRC, "      if (may.ok) { clearUnread(profileId, l.browserKey); continue; }", "      if (may.ok) continue;", 'never cleared'), 'r3-no-clear'), 'lift-red', () => member(KEY, [G]));
    ok(redLift.bound !== null, 'RED (the re-judge that never clears the clock): a pause that never lifts — ③ reads it', { bound: !!redLift.bound });
    const redRead = await scene3(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    const rj = rejudgeAll('unread-reread');\n", "    const rj = { profiles: 0, detached: [] };\n", 'judges nothing'), 'r3-no-read'), 'end-red', () => member(KEY, [G_OTHER]));
    ok(redRead.stands, 'RED (the re-read that judges nothing): the member no more keeps its lease — ③ reads it', redRead);
  }

  console.log('③b r9197 (4), (8): THE CLOCK STARTS WITH NO ASK — the tick\'s own re-read, its 30 s throttle, a lineage read that throws; the clock goes with the lease');
  {
    const sceneT = async (Kmod, tag, { lineage = null } = {}) => {
      // a lineage read matters only where the admission rests on an ANCESTOR: the conversation is in a child of the admitted group
      const w = keeperOf(Kmod, tag, { lineage }); if (lineage) member(KEY, ['T-261205-child']); else unread(KEY);
      const t0 = clock; let threw = null;
      try { await Promise.race([w.k.tick(), new Promise((r) => setTimeout(r, 3000))]); } catch (e) { threw = String(e && e.message); }
      clock = t0 + 10 * 1000; const again = w.k._rereadUnread();
      clock = t0 + 61 * 1000; const bound = w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY });
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return { threw, again, bound: bound ? bound.code : null };
    };
    const r = await sceneT(K, 'tick');
    ok(r.bound === B.UNREAD_BOUND_CODE && r.again === 0, 'the TICK\'s own re-read judges a lease nobody asked about (its clock starts at the tick), and a second re-read inside 30 s judges nothing (the throttle)', r);
    const rr = await sceneT(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    try { rereadUnread(); } catch (e) { log.warn?.(`[browser] the unread re-read failed: ${e && e.message}`); }   // row B-a64a: the hub reads again by itself (r9197 (4): every Task-Group-admitted lease, 30 s)\n", '', 'the tick without its re-read'), 'r3b-tick'), 'tick-red');
    ok(rr.bound === null, 'RED (the tick without its re-read): a lease nobody asks about never gets a clock — ③b reads it', rr);
    const lin = () => { throw new Error('the lineage read threw'); };
    const rl = await sceneT(K, 'lineage', { lineage: lin });
    ok(rl.bound === B.UNREAD_BOUND_CODE, 'a LINEAGE read that throws (its own groups read) marks the lease too: bounded at 61 s', rl);
    const rlr = await sceneT(MC.load('src/server/browser-keeper.js', anchored(KSRC, '(g.unreadable || (lineRead && lineRead.unreadable) || GM.stillReading(g.ids))', '(g.unreadable)', 'no lineage mark'), 'r3b-lin'), 'lineage-red', { lineage: lin });
    ok(rlr.bound === null, 'RED (the mark without the lineage read): a lease whose lineage cannot be read never gets a clock — ③b reads it', rlr);
    const sceneE = async (Kmod, tag) => {
      const w = keeperOf(Kmod, tag); unread(KEY);
      const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);
      let det = null; try { w.k.detach({ profileId: w.grp.id, browserKey: KEY, by: 'user' }); det = 'detached'; } catch (e) { det = String(e && e.code || e && e.message); }
      w.k._reg().leases.push({ profileId: w.grp.id, browserKey: KEY, sessionId: null, targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null });
      clock = t0 + 61 * 1000; const bound = w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY });
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return { det, bound: bound ? bound.code : null };
    };
    const e = await sceneE(K, 'lease-end');
    ok(e.det === 'detached' && e.bound === null, 'the clock goes WITH ITS LEASE: a lease ended and taken again later starts with no clock', e);
    const er = await sceneE(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    if (ev && (ev.kind === 'detach' || ev.kind === 'lease-dropped') && ev.browserKey && ev.profileId) { try { clearUnread(String(ev.profileId), String(ev.browserKey), { readable: false }); } catch { /* the table not built yet */ } }\n", '', 'the clock kept past its lease'), 'r3b-end'), 'lease-end-red');
    ok(er.bound !== null, 'RED (the lease\'s end without the clear): the next lease inherits the old clock — ③b reads it', er);
  }

  console.log('④ UNTOUCHED — a lease its own conversation key admits, and a linked holder, are never bounded');
  {
    const scene4 = async (Kmod, tag) => {
      const w = keeperOf(Kmod, tag); unread(KEY_OWN); unread(HOLDER);
      const t0 = clock;
      w.k.rejudgeLeases(w.own.id, 'leg'); w.k.rejudgeLeases(w.lnk.id, 'leg');
      clock = t0 + 61 * 1000;
      const out = { own: w.k.unreadBoundFor({ profileId: w.own.id, browserKey: KEY_OWN }), link: w.k.unreadBoundFor({ profileId: w.lnk.id, browserKey: HOLDER }), ownStands: leaseOn(w.k, w.own.id, KEY_OWN) };
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return out;
    };
    const r = await scene4(K, 'untouched');
    ok(r.own === null && r.link === null && r.ownStands, 'a lease admitted by its own conversation key, and a linked holder judged by its link: never bounded, whatever the Task Group store says', r);
    const red = await scene4(MC.load('src/server/browser-keeper.js', anchored(KSRC, "      if (may.ok) { clearUnread(profileId, l.browserKey); continue; }", "      if (may.ok) { markUnread(p, l.browserKey); continue; }", 'marks every lease'), 'r4-every'), 'untouched-red');
    ok(red.own !== null, 'RED (a mark on every lease): the own key\'s lease is bounded — ④ reads it', { own: !!red.own });
  }

  console.log('⑤ A HUB START while the store is held — nothing paused for 60 s from the start');
  {
    const scene5 = async (Kmod, tag) => {
      HOLD.setHeld(() => true);
      try {
        const w = keeperOf(Kmod, tag); unread(KEY);
        const start = clock; w.k._rereadUnread();   // the held store's re-read: every lease a group can move judged
        clock = start + 59 * 1000; const at59 = w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY });
        clock = start + 61 * 1000; const at61 = w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY });
        clock = start + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
        return { at59, at61 };
      } finally { HOLD.setHeld(() => false); }
    };
    const r = await scene5(K, 'start');
    ok(r.at59 === null && r.at61 !== null && r.at61.code === B.UNREAD_BOUND_CODE, 'a start with the store held: its first re-read starts the clock — nothing bounded at 59 s from the start, bounded at 61 s', { at59: r.at59, at61: r.at61 && r.at61.code });
    const red = await scene5(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    const rec = { since: now(), said: false, raw, ...(typeof cause === 'string' && cause ? { cause } : {}) };", "    const rec = { since: 0, said: false, raw, ...(typeof cause === 'string' && cause ? { cause } : {}) };", 'clock from before the start'), 'r5-before'), 'start-red');
    ok(red.at59 !== null, 'RED (the clock taken from before the start): bounded at once at a start — ⑤ reads it', { at59: !!red.at59 });
  }

  console.log('⑥ the wiring — the keeper\'s grants hand the bound in their pause fact; the resolve\'s status');
  {
    const grants = KSRC.split('\n').filter((l) => l.includes('mediator.grantFor('));
    ok(grants.length === 3 && grants.every((l) => /paused: \(\) => unreadBoundOf\(profile\(p\.id\) \|\| p, (?:String\(browserKey\)|browserKey|bk)\) \|\| inputStateFor\(/.test(l)), `each of the keeper's ${grants.length} grants hands the lease's bound in its ONE pause fact, beside the person's drive`, grants.map((l) => l.trim().slice(0, 80)));
    ok(/groups_unread_bound: 409/.test(src('src/routes/browser.js')), 'the resolve answers groups_unread_bound 409 (routes/browser.js STATUS)');
    ok(grants.every((l) => /unread: \(\) => unreadStateOf\(p\.id, (?:String\(browserKey\)|browserKey|bk)\)/.test(l)), 'r9197 (7): each grant hands the mediator the unread part as its OWN cheap fact (unreadStateOf: one map read), beside the pause fact');
    // r9197 (4): THE TWO READERS of membership land on ONE unread fact — the routes' facts (tasksForSession) and the keeper's (taskIdsForKey)
    // call grantMemberIds with the same session facts; the reader's name reaches only a held store's log line; an unheld store answers memberIds
    const WS = src('src/server/mounts-plugins-wiring.js');
    const readers = [...WS.matchAll(/grantMemberIds\(tasks, \{ sessionKey: key, cwd: (\w+)\.cwd, hostId: \1\.host \|\| null, initialGroupId: \1\._initialGroupId, initialGroupIds: \1\._initialGroupIds \}, '([a-z-]+)'\)/g)].map((m) => m[2]).sort();
    const oneFact = /const grantMemberIds = \(tasks, a, reader\) => \(typeof tasks\.isHeldUnread === 'function' && tasks\.isHeldUnread\(\) \? tasks\.groupIdsForGrant\(a, reader\) : tasks\.memberIds\(a\)\);/.test(WS);
    ok(readers.join() === 'browser,browser-key' && oneFact, 'r9197 (4): the routes\' reader («browser») and the keeper\'s («browser-key») ask grantMemberIds with the SAME session facts, and its reader names only a held store\'s log line — one unread fact, so an act route\'s admission never clears a clock the tick sets', readers);
    ok(B.UNREAD_BOUND_MS === 60000 && B.pastUnreadBound(0, 59999) === false && B.pastUnreadBound(0, 60000) === true && B.pastUnreadBound(NaN, 1e9) === false, 'PURE: the bound is 60 s, counted from the first unreadable judgement; no clock, no bound');
  }

  console.log('⑦ THE ACT ROUTES — each that reads or drives through a held lease judged at once by the resolve\'s own facts; a let-go act never');
  {
    const express = require('express');
    const TOKEN = 'vsst_' + 'a64a'.repeat(6);
    let tasksUnread = true;
    let memberOf = [G];
    const tasksForSession = () => { const a = tasksUnread ? [] : [...memberOf]; if (tasksUnread) Object.defineProperty(a, 'unread', { value: true }); return a; };
    const TOKEN2 = 'vsst_' + 'a64b'.repeat(6);
    const routesWorld = async (Rmod, tag, Kmod = K) => {
      const w = keeperOf(Kmod, tag);
      const app = express(); app.use(express.json());
      const sessions = new Map([['sess-a64a', { agentToken: TOKEN, _browserKey: KEY, _browserVariant: null, sockName: 'cw-a64a', name: 'Lease holder', webuiName: 'Lease holder' }], ['sess-a64b', { agentToken: TOKEN2, _browserKey: KEY_OWN, _browserVariant: null, sockName: 'cw-a64b', name: 'Own holder', webuiName: 'Own holder' }]]);
      const bridge = SB.create({ keeper: w.k, activeSessions: sessions, requestAuthed: () => true, log: quiet, now });   // the size's seam is the bridge's setFixed
      const DSTUB = new Proxy({}, { get: (_o, key) => (key === 'then' ? undefined : () => ({})) });   // every dialogs method answers: a route reaches its seam
      Rmod.setup({ keeper: w.k, activeSessions: sessions, tasksForSession, notice: () => { }, persistPin: () => { }, dialogs: DSTUB, browserFixed: (q) => bridge.setFixed(q) });
      app.use(Rmod.router);
      const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
      const API = `http://127.0.0.1:${srv.address().port}`;
      const ask = async (method, p, body, token = TOKEN) => { const r = await fetch(API + p, { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, code: j && j.code, error: j && j.error }; };
      return { w, ask, close: () => new Promise((r) => { try { bridge.shutdown?.(); } catch { /* */ } srv.close(() => r()); }) };
    };
    const PROF = 'bp-0000a641';
    const ACTS = [
      ['the dialog wait', 'GET', `/api/agent/browser/dialog?profile=${PROF}&wait=0`, null],
      ['a dialog answer', 'POST', '/api/agent/browser/dialog', { profile: PROF, action: 'status' }],
      ['passkey', 'POST', '/api/agent/browser/passkey', { profile: PROF, action: 'status' }],
      ['direct screenshot', 'POST', '/api/agent/browser/direct', { profile: PROF, action: 'screenshot' }],
      ['restart', 'POST', '/api/agent/browser/restart', { profile: PROF }],
      ['site-reset', 'POST', '/api/agent/browser/site-reset', { profile: PROF, host: 'example.test' }],
      ['a takeover request', 'POST', '/api/agent/browser/takeover-request', { text: 'please look', handle: PROF }],
      ['size (r9197: the eighth)', 'POST', '/api/agent/browser/size', { profile: PROF, size: '1280x800' }],
      ['permission', 'POST', '/api/agent/browser/permission', { profile: PROF, origin: 'http://shop.example.test', permission: 'geolocation', setting: 'granted' }],
      ['a tab list', 'POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: PROF }],
    ];
    const LETGO = [
      ['close its own tab', 'POST', '/api/agent/browser/direct', { profile: PROF, action: 'close' }],
      ['withdraw its own takeover request', 'POST', '/api/agent/browser/takeover-request', { withdraw: true, handle: PROF }],
      ['cancel its own passkey ask', 'POST', '/api/agent/browser/passkey', { profile: PROF, action: 'cancel' }],
      ['close its own tab (the tab verb)', 'POST', '/api/agent/browser/tab', { argv: ['tab', 'close'], handle: PROF }],
      ['size\'s check form (it reads nothing)', 'POST', '/api/agent/browser/size', { profile: PROF, size: '1280x800', check: true }],
    ];
    const R = require('../src/routes/browser.js');
    const rw = await routesWorld(R, 'routes');
    tasksUnread = true;
    const t0 = clock;
    const acts = []; for (const [n, m, p, b] of ACTS) acts.push([n, await rw.ask(m, p, b)]);
    const letgo = []; for (const [n, m, p, b] of LETGO) letgo.push([n, await rw.ask(m, p, b)]);
    clock = t0 + 61 * 1000;
    const past = await rw.ask('POST', '/api/agent/browser/restart', { profile: PROF });
    tasksUnread = false; member(KEY, [G]);
    clock = t0 + 62 * 1000;
    const readable = await rw.ask('POST', '/api/agent/browser/restart', { profile: PROF });
    await rw.close(); clock = t0 + 3600 * 1000; try { rw.w.k.shutdown(); } catch { /* */ }
    const wrong = acts.filter(([, r]) => !(r.status === 409 && r.code === 'groups_unreadable'));
    ok(wrong.length === 0, `each of the ${acts.length} act routes through a held lease, its Task Groups unread: refused AT ONCE, 409 groups_unreadable (the resolve's own facts)`, wrong);
    ok(letgo.every(([, r]) => r.code !== 'groups_unreadable' && r.code !== B.UNREAD_BOUND_CODE), 'the acts that only let go are never refused for the unread list (close its own tab, withdraw its own takeover request, cancel its own passkey ask)', letgo);
    ok(past.status === 409 && past.code === B.UNREAD_BOUND_CODE, 'past the lease\'s bound an act route answers the closed groups_unread_bound', past);
    ok(readable.code !== 'groups_unreadable' && readable.code !== B.UNREAD_BOUND_CODE, 'once the list reads (still a member) the act route is no longer refused for it', readable);
    // r9197 (6): the judge names only what it can resolve — an act naming no lease of the caller, and the request wait of an unknown id
    {
      const rw6 = await routesWorld(R, 'routes-names');
      tasksUnread = true;
      const none = await rw6.ask('POST', '/api/agent/browser/restart', { profile: 'bp-0000ffff' }), unknown = await rw6.ask('GET', '/api/agent/browser/takeover-request?id=tr-0000a64a&wait=0');
      // a lease its OWN conversation key admits (another session, the own profile) is never refused for the unread list
      const own = await rw6.ask('POST', '/api/agent/browser/restart', { profile: 'bp-0000a642' }, TOKEN2);
      await rw6.close(); try { rw6.w.k.shutdown(); } catch { /* */ }
      ok(none.code !== 'groups_unreadable' && unknown.code !== 'groups_unreadable', 'r9197 (6): an act naming no lease the caller can name, and the wait of a request it cannot find, are judged on NOTHING (never every lease of the caller)', { none, unknown });
      ok(own.code !== 'groups_unreadable' && own.code !== B.UNREAD_BOUND_CODE, '(8) a lease its OWN conversation key admits passes the act route while the Task Group list cannot be read', own);
    }
    // (8) THE NOT-OWNER branch: the list reads, the conversation is a member of another group only — refused as the resolve refuses it, its lease ended
    const notOwner = async (Kmod, tag) => {
      const rwn = await routesWorld(R, tag, Kmod);
      tasksUnread = false; memberOf = [G_OTHER]; member(KEY, [G_OTHER]);
      const r = await rwn.ask('POST', '/api/agent/browser/restart', { profile: PROF });
      const stands = leaseOn(rwn.w.k, PROF, KEY);
      await rwn.close(); try { rwn.w.k.shutdown(); } catch { /* */ } memberOf = [G];
      return { r, stands };
    };
    const no = await notOwner(K, 'routes-notowner');
    ok(no.r.code === 'not_owner' && !no.stands, 'the act route refuses a conversation the list no longer admits (not_owner) and its lease is ended by the one re-judge — as the resolve does', no);
    const noRed = await notOwner(MC.load('src/server/browser-keeper.js', anchored(KSRC, "      let closed = false;\n      if (may.code === 'not_owner') { const rj = rejudgeLeases(p.id, 'verb-time', { onlyKey: B.parentKeyOf(bk), facts }); closed = rj.detached.length > 0; if (closed) tell(B.parentKeyOf(bk)); }\n      return { ...may, error: closed ? `${may.error} (Your tab in its browser was closed.)` : may.error };", '      continue;', 'no not-owner branch'), 'r7-notowner'), 'routes-notowner-red');
    ok(noRed.r.code !== 'not_owner' && noRed.stands, 'RED (the judge without its not-owner branch): the act goes on through a lease the list no longer admits — ⑦ reads it', noRed);
    // RED: a routes copy whose restart does not ask the judge
    const Rred = MC.load('src/routes/browser.js', anchored(RSRC, "    { const jv = judgedLease(k, f, id); if (jv) return failVerdict(res, jv); }   // row B-a64a (r9250): the seam — the lease the restart picked (named, the hung one or the only one), judged\n", '', 'restart without the judge'), 'r7-restart');
    const rr = await routesWorld(Rred, 'routes-red');
    tasksUnread = true;
    const red = await rr.ask('POST', '/api/agent/browser/restart', { profile: PROF });
    await rr.close(); try { rr.w.k.shutdown(); } catch { /* */ }
    try { R.setup({ keeper: null, activeSessions: new Map() }); } catch { /* the router's own state back to nothing */ }
    ok(red.code !== 'groups_unreadable', 'RED (a routes copy where restart does not ask the judge): the restart goes on through a lease whose list cannot be read — ⑦ reads it', red);
  }
  console.log('⑦b r9250: THE SEAMS — every acting route past the bound, four ways: its profile named, NO name, an empty handle, a name that resolves to nothing');
  {
    const express = require('express');
    const R = require('../src/routes/browser.js');
    const P = 'bp-0000a641', PX = 'bp-0000ffff';   // PX: a profile id of the minted shape no profile has
    // [label, kind, named, none, empty] — kind «default»: the seam picks the default lease when nothing is named (the act would land: it is judged);
    // kind «named-only»: the seam has no default (nothing is named ⇒ not found, as at d44404a0a: nothing acts)
    const ROWS = [
      ['size', 'default', ['POST', '/api/agent/browser/size', { size: '1280x800', profile: P }], ['POST', '/api/agent/browser/size', { size: '1280x800' }], ['POST', '/api/agent/browser/size', { size: '1280x800', profile: '' }]],
      ['tab list', 'default', ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: P }], ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'] }], ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: '' }]],
      ['restart', 'default', ['POST', '/api/agent/browser/restart', { profile: P }], ['POST', '/api/agent/browser/restart', {}], ['POST', '/api/agent/browser/restart', { profile: '' }]],
      ['takeover request', 'default', ['POST', '/api/agent/browser/takeover-request', { text: 'please look', handle: P }], ['POST', '/api/agent/browser/takeover-request', { text: 'please look' }], ['POST', '/api/agent/browser/takeover-request', { text: 'please look', handle: '' }]],
      ['dialog wait', 'named-only', ['GET', `/api/agent/browser/dialog?profile=${P}&wait=0`, null], ['GET', '/api/agent/browser/dialog?wait=0', null], ['GET', '/api/agent/browser/dialog?profile=&wait=0', null]],
      ['dialog answer', 'named-only', ['POST', '/api/agent/browser/dialog', { profile: P, action: 'status' }], ['POST', '/api/agent/browser/dialog', { action: 'status' }], ['POST', '/api/agent/browser/dialog', { profile: '', action: 'status' }]],
      ['passkey', 'named-only', ['POST', '/api/agent/browser/passkey', { profile: P, action: 'status' }], ['POST', '/api/agent/browser/passkey', { action: 'status' }], ['POST', '/api/agent/browser/passkey', { profile: '', action: 'status' }]],
      ['direct screenshot', 'named-only', ['POST', '/api/agent/browser/direct', { profile: P, action: 'screenshot' }], ['POST', '/api/agent/browser/direct', { action: 'screenshot' }], ['POST', '/api/agent/browser/direct', { profile: '', action: 'screenshot' }]],
      ['site-reset', 'named-only', ['POST', '/api/agent/browser/site-reset', { profile: P, host: 'shop.example.test' }], ['POST', '/api/agent/browser/site-reset', { host: 'shop.example.test' }], ['POST', '/api/agent/browser/site-reset', { profile: '', host: 'shop.example.test' }]],
      ['permission', 'named-only', ['POST', '/api/agent/browser/permission', { profile: P, origin: 'http://shop.example.test', permission: 'geolocation', setting: 'granted' }], ['POST', '/api/agent/browser/permission', { origin: 'http://shop.example.test', permission: 'geolocation', setting: 'granted' }], ['POST', '/api/agent/browser/permission', { profile: '', origin: 'http://shop.example.test', permission: 'geolocation', setting: 'granted' }]],
      ['fill-vault form', 'named-only', ['POST', '/api/agent/browser/fill-vault', { target: '#u', spec: 'site/user', profile: P }], ['POST', '/api/agent/browser/fill-vault', { target: '#u', spec: 'site/user' }], ['POST', '/api/agent/browser/fill-vault', { target: '#u', spec: 'site/user', profile: '' }]],   // r9308: a RUN row (was a text pin only)
    ];
    const matrix = async (Kmod, tag, { Rmod = R, SBmod = SB, only = null, extras = false } = {}) => {
      let tasksU = true;
      unread(KEY);   // BOTH readers say unread, as in the product (r9197 (4): ONE fact) — a seam with no route facts (the size, the tab act) reads the keeper's own
      const TOK = 'vsst_' + 'a64c'.repeat(6);
      const tfs = () => { const a = []; if (tasksU) Object.defineProperty(a, 'unread', { value: true }); return a; };
      const w = keeperOf(Kmod, tag);
      const sessions = new Map([['sess-a64c', { agentToken: TOK, _browserKey: KEY, _browserVariant: null, sockName: 'cw-a64c', name: 'Lease holder', webuiName: 'Lease holder' }]]);
      const bridge = SBmod.create({ keeper: w.k, activeSessions: sessions, requestAuthed: () => true, log: quiet, now });
      const DSTUB = new Proxy({}, { get: (_o, key) => (key === 'then' ? undefined : () => ({})) });
      const app = express(); app.use(express.json());
      Rmod.setup({ keeper: w.k, activeSessions: sessions, tasksForSession: tfs, notice: () => { }, persistPin: () => { }, dialogs: DSTUB, browserFixed: (q) => bridge.setFixed(q) });
      app.use(Rmod.router);
      const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
      const API = `http://127.0.0.1:${srv.address().port}`;
      const ask = async ([method, p0, body]) => { const r = await fetch(API + p0, { method, headers: { Authorization: 'Bearer ' + TOK, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, code: j && j.code ? String(j.code) : null, why: j && j.why ? String(j.why) : null }; };
      const t0 = clock; await resolveOf(w.k, P, KEY);   // the lease's clock starts at the resolve (the reference seam), whichever seam a red takes out
      clock = t0 + 61 * 1000;
      const out = [];
      for (const [label, kind, named, none, empty] of ROWS.filter((x) => !only || only.includes(x[0]))) out.push({ label, kind, named: await ask(named), none: await ask(none), empty: await ask(empty), unres: await ask(JSON.parse(JSON.stringify(named).split(P).join(PX))) });   // the fourth way: a name that resolves to nothing (r9250 (3))
      if (extras) {
        // r9308 SMALL: a withdraw is the strict value true — a hand-built body with 1 is judged, never a request filed unjudged
        const wd = await ask(['POST', '/api/agent/browser/takeover-request', { withdraw: 1, text: 'please look', handle: P }]);
        // r9308 SMALL: the audit's scrub refused by the judge says the JUDGE's code; and on that road the judge is asked ONCE a request
        const real = w.k.judgeHeldAct; let n = 0; w.k.judgeHeldAct = (q) => { n++; return real(q); };
        const au = await ask(['POST', '/api/agent/browser/audit', { verb: 'answer', profile: P, cover: { state: 'covered' }, snapshotRefs: ['e1'], output: { out: 'x', err: '' } }]);
        w.k.judgeHeldAct = real;
        out.ex = { wd, au, judged: n };
      }
      await new Promise((r) => { try { bridge.shutdown?.(); } catch { /* */ } srv.close(() => r()); }); clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return out;
    };
    const C = B.UNREAD_BOUND_CODE;
    const m = await matrix(K, 'seams', { extras: true });
    for (const r of m) console.log(`  · ⑦b ${r.label} (${r.kind}): named ${r.named.status} ${r.named.code} · no name ${r.none.status} ${r.none.code} · empty ${r.empty.status} ${r.empty.code} · a name that resolves to nothing ${r.unres.status} ${r.unres.code}`);
    const nothing = (x) => x.code === 'groups_unreadable' || x.code === C || x.status === 200;   // it acted, or it was judged on a lease it did not name
    const wrong = m.filter((r) => r.named.code !== C || (r.kind === 'default' ? (r.none.code !== C || r.empty.code !== C) : [r.none, r.empty].some(nothing)) || nothing(r.unres));
    ok(wrong.length === 0, `past the bound EVERY acting route answers the closed code for its profile named; a seam with a default answers it for NO name and an empty handle too (the default it picks is judged); a seam with no default acts on nothing (not found, as at d44404a0a); a name that resolves to nothing acts on nothing and is judged on nothing — ${m.length} routes, four ways`, wrong);
    const red = await matrix(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    ensureLoaded();\n    const bk = String(browserKey || '');\n    if (!bk) return null;\n    let only = null;\n", "    ensureLoaded();\n    const bk = String(browserKey || '');\n    if (!bk || bk) return null;\n    let only = null;\n", 'the seam without its judge'), 'r7b-nojudge'), 'seams-red');
    ok(red.filter((r) => r.named.code === C).length === 0, 'RED (the one judge taken out of the seams): no acting route answers the closed code — ⑦b reads it', red.map((r) => `${r.label} ${r.named.code}`));
    ok(!!m.ex && m.ex.wd.code === C, 'r9308: a takeover request\'s withdraw is the strict value true — a hand-built body with 1 is judged (the closed code), never a request filed unjudged', m.ex && m.ex.wd);
    ok(!!m.ex && m.ex.au.code === 'scrub_unchecked' && m.ex.au.why === C, 'r9308: an audit\'s scrub the judge refused says the JUDGE\'s own code as its why (never «no browser of this conversation by that name»)', m.ex && m.ex.au);
    ok(!!m.ex && m.ex.judged === 1, `r9308: on the audit road the judge is asked ONCE a request, its reply reused (${m.ex && m.ex.judged} for a cover, a snapshot and a scrub)`, m.ex);
    const exRed = await matrix(K, 'seams-red-ex', { Rmod: MC.load('src/routes/browser.js', anchored(RSRC, '  if (memo && memo.has(pid)) return memo.get(pid);\n', '', 'the judge asked at every call'), 'r9308-no-memo'), only: [], extras: true });
    ok(!!exRed.ex && exRed.ex.judged > 1, `RED (the judge asked at every call): the audit road asks it ${exRed.ex && exRed.ex.judged} times — ⑦b reads it`, exRed.ex);
    const wdRed = await matrix(K, 'seams-red-wd', { Rmod: MC.load('src/routes/browser.js', anchored(RSRC, '{ letGo: req.body?.withdraw === true && req.body?.status !== true }', '{ letGo: !!req.body?.withdraw }', 'a truthy withdraw lets go'), 'r9308-withdraw-truthy'), only: [], extras: true });   // stale-pins: kept (the red's own replacement: d44404a0a's line, put back on purpose)
    ok(!!wdRed.ex && wdRed.ex.wd.code !== C, 'RED (a truthy withdraw lets go, as d44404a0a had it): a body with 1 skips the judge — ⑦b reads it', wdRed.ex && wdRed.ex.wd);
    // r9308: ONE RED A SEAM — each seam's own call taken out, its rows lose the closed code (beside the red that takes the judge out whole)
    const SSRC = src('src/server/browser-stream.js');
    const SEAMRED = [
      ['dialogTargetFor', { Rmod: MC.load('src/routes/browser.js', anchored(RSRC, '  if (!letGo) { const jv = judgedLease(k, f, p.id); if (jv) return jv; }', '  if (false) { }', 'dialogTargetFor without its judge'), 'r9308-seam-dialog') }, ['dialog wait', 'dialog answer', 'passkey', 'direct screenshot', 'site-reset', 'permission', 'fill-vault form']],
      ['actTargetFor', { Rmod: MC.load('src/routes/browser.js', anchored(RSRC, '  return judgedLease(k, f, t.profileId) || t;', '  return t;', 'actTargetFor without its judge'), 'r9308-seam-act') }, ['takeover request']],
      ['the restart\'s pick', { Rmod: MC.load('src/routes/browser.js', anchored(RSRC, '    { const jv = judgedLease(k, f, id); if (jv) return failVerdict(res, jv); }', '    { }', 'the restart without its judge'), 'r9308-seam-restart') }, ['restart']],
      ['the keeper\'s tab act', { Kmod: MC.load('src/server/browser-keeper.js', anchored(KSRC, 'const jv = judgeHeldAct({ profileId: p.id, browserKey: bk, facts });', 'const jv = null;', 'the tab act without its judge'), 'r9308-seam-tab') }, ['tab list']],
      ['the bridge\'s fixed size', { SBmod: MC.load('src/server/browser-stream.js', anchored(SSRC, 'const jv = keeper.judgeHeldAct({ profileId: target.profileId, browserKey: f.browserKey, sessionId: sid, facts });', 'const jv = null;', 'the fixed size without its judge'), 'r9308-seam-size') }, ['size']],
    ];
    const seamReds = [];
    for (const [seam, mods, rows] of SEAMRED) { const rr = await matrix(mods.Kmod || K, 'seamred-' + seam.replace(/[^a-z]+/gi, '-'), { Rmod: mods.Rmod || R, SBmod: mods.SBmod || SB, only: rows }); seamReds.push({ seam, rows: rr.map((r) => `${r.label} ${r.named.code}`), still: rr.filter((r) => r.named.code === C).length, n: rr.length }); }
    ok(seamReds.every((x) => x.n > 0 && x.still === 0), `RED, ONE A SEAM (r9308): each seam's own call taken out, its rows answer the closed code no more — ${seamReds.map((x) => `${x.seam} (${x.rows.join(', ')})`).join('; ')}`, seamReds);
    try { R.setup({ keeper: null, activeSessions: new Map() }); } catch { /* */ }
  }

  console.log('⑦c r9308: THE ORDINARY STATE — the folder read, no bound: every caller kind × every acting row it may use; each act passes, each lease stands');
  {
    const express = require('express');
    const R7 = require('../src/routes/browser.js');
    const KEYC = 'bk-0000a6c1', KEYS2 = 'bk-0000a6c2', TOKC = 'vsst_' + 'a6c1'.repeat(6);
    const JL = 'jbt_' + 'a6c1'.repeat(6), JS = 'jbt_' + 'a6c2'.repeat(6);
    const PT = 'bp-0000a6c1', PC = 'bp-0000a6c2';
    const JUDGE = new Set(['not_owner', 'groups_unreadable', B.UNREAD_BOUND_CODE, 'not_granted', 'not_attached']);
    /** a world in the ordinary state: one LIVE conversation (KEYC, in G), its job, a job whose conversation is STOPPED (KEYS2, in G by the
     *  store), each holding a lease on a profile its Task Group row admits (PT) and one a conversation row admits (PC); the conversation's
     *  helper (a child handle). The keeper's own reader answers as the wiring does: the live key its groups, any other key none, NOT live */
    const world7c = async (Rmod, Kmod, tag, { outOfGroup = false } = {}) => {   // outOfGroup (r9430 F3): the STOPPED conversation taken out of G
      const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
      const JOBS = new Map([[JL, { id: 'jb-0000a6c1', name: 'live job', state: 'up', owner: { conversation: { id: 'conv-a6c1' } } }], [JS, { id: 'jb-0000a6c2', name: 'stopped job', state: 'up', owner: { conversation: { id: 'conv-a6c2' } } }]]);
      const ids = new Set([...JOBS.values()].map((j) => j.id));
      const own7 = (bk) => (bk === KEYC ? { ids: [G], unreadable: false, live: true } : { ids: [], unreadable: false, live: false });
      const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: '/nonexistent', HOME }), log: quiet, now, tickMs: 3600e3, install: false, taskIdsForKey: own7, jobRunning: (id) => ids.has(String(id)) });
      const mk = (label, id, to) => { k.createProfile({ label }, { id }); const p = k.profile(id); p.grantUse = rowAsRead(`${tag}-${id}`, id, to); return p; };
      mk('Team seven c', PT, [{ kind: 'group', id: G }]);
      mk('Conversation seven c', PC, [{ kind: 'conversation', key: KEYC }, { kind: 'conversation', key: KEYS2 }]);
      const jm = { ready: true, jobs: new Map([...JOBS.values()].map((j) => [j.id, j])), jobByToken: (t) => JOBS.get(t) || null, labelOf: (j) => j.name };
      const sessions = new Map([['sess-a6c1', { agentToken: TOKC, _browserKey: KEYC, _browserVariant: null, claudeSessionId: 'conv-a6c1', sockName: 'cw-a6c1', name: 'Live one', webuiName: 'Live one' }]]);
      const hL = k.jobHandleFor({ ownerKey: KEYC, jobId: 'jb-0000a6c1' }), hS = k.jobHandleFor({ ownerKey: KEYS2, jobId: 'jb-0000a6c2' });
      const lease = (profileId, browserKey) => k._reg().leases.push({ profileId, browserKey, sessionId: null, targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null });
      for (const bk of [KEYC, hL, hS]) { lease(PT, bk); lease(PC, bk); }
      let child = null; try { child = k.newChild({ browserKey: KEYC, sessionId: 'sess-a6c1' }).handle; } catch { child = null; }
      const bridge = SB.create({ keeper: k, activeSessions: sessions, requestAuthed: () => true, log: quiet, now });
      const DSTUB = new Proxy({}, { get: (_o, key) => (key === 'then' ? undefined : () => ({})) });
      const app = express(); app.use(express.json());
      Rmod.setup({ keeper: k, activeSessions: sessions, getJobs: () => jm, bindingsLookup: (cid) => (cid === 'conv-a6c1' ? KEYC : cid === 'conv-a6c2' ? KEYS2 : ''), tasksForSession: () => [G], tasksForConversation: (cid) => (cid === 'conv-a6c1' || (cid === 'conv-a6c2' && !outOfGroup) ? [G] : []), notice: () => { }, persistPin: () => { }, dialogs: DSTUB, browserFixed: (q) => bridge.setFixed(q) });
      app.use(Rmod.router);
      const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
      const API = `http://127.0.0.1:${srv.address().port}`;
      const ask = async (tok, [method, p0, body]) => { const r = await fetch(API + p0, { method, headers: { Authorization: 'Bearer ' + tok, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, code: j && j.code ? String(j.code) : null }; };
      const close = () => new Promise((r) => { try { bridge.shutdown?.(); } catch { /* */ } srv.close(() => r()); }).then(() => { try { k.shutdown(); } catch { /* */ } });
      return { k, ask, hL, hS, child, close };
    };
    const ROWS7 = (P, conversation) => [
      ['size', ['POST', '/api/agent/browser/size', { size: '1280x800', profile: P }]],
      ['tab list', ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: P }]],
      ['dialog wait', ['GET', `/api/agent/browser/dialog?profile=${P}&wait=0`, null]],
      ['dialog answer', ['POST', '/api/agent/browser/dialog', { profile: P, action: 'status' }]],
      ['passkey', ['POST', '/api/agent/browser/passkey', { profile: P, action: 'status' }]],
      ['direct screenshot', ['POST', '/api/agent/browser/direct', { profile: P, action: 'screenshot' }]],
      ['permission', ['POST', '/api/agent/browser/permission', { profile: P, origin: 'http://shop.example.test', permission: 'geolocation', setting: 'granted' }]],
      ['fill-vault form', ['POST', '/api/agent/browser/fill-vault', { target: '#u', spec: 'site/user', profile: P }]],
      // the routes a job may not use (browser-job-principal JOB_ROUTES_ALLOWED) run for the conversation only; its takeover request last, then let go
      ...(conversation ? [['site-reset', ['POST', '/api/agent/browser/site-reset', { profile: P, host: 'shop.example.test' }]], ['restart', ['POST', '/api/agent/browser/restart', { profile: P }]], ['takeover request', ['POST', '/api/agent/browser/takeover-request', { text: 'please look', handle: P }]], ['its withdraw', ['POST', '/api/agent/browser/takeover-request', { withdraw: true, handle: P }]]] : []),
    ];
    const w = await world7c(R7, K, 'seven-c');
    const KINDS = [['a live conversation', TOKC, true, KEYC], ['a job of a live conversation', JL, false, w.hL], ['a job of a STOPPED conversation', JS, false, w.hS]];
    const res7 = [];
    for (const [kind, tok, conv] of KINDS) for (const [pk, P] of [['a Task Group row', PT], ['a conversation row', PC]]) {
      const line = [];
      for (const [label, q] of ROWS7(P, conv)) { const r = await w.ask(tok, q); res7.push({ kind, pk, label, ...r }); line.push(`${label} ${r.status} ${r.code || '-'}`); }
      console.log(`  · ⑦c ${kind}, the profile shared by ${pk}: ${line.join(' · ')}`);
    }
    // the conversation's HELPER: its own browser by its child handle — its acts reach no lease, and the conversation's leases stand after them.
    // r9430 (F2): no row of a helper ON A SHARED PROFILE can exist — a child handle is a browser of its own (never a lease on a profile); a helper
    // command that names a profile is its conversation's own (the conversation's token and key: the first kind above)
    const helper = [];
    if (w.child) for (const [label, q] of [['tab list', ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: w.child }]], ['size', ['POST', '/api/agent/browser/size', { size: '1280x800', profile: w.child }]]]) { const r = await w.ask(TOKC, q); helper.push({ label, ...r }); res7.push({ kind: 'a child handle of a conversation', pk: 'its own browser', label, ...r }); }
    console.log(`  · ⑦c a child handle of a conversation (${w.child ? 'minted' : 'NOT minted'}): ${helper.map((r) => `${r.label} ${r.status} ${r.code || '-'}`).join(' · ') || 'nothing asked'}`);
    const stands = [];
    for (const [kind, , , bk] of KINDS) for (const P of [PT, PC]) stands.push({ kind, P, stands: leaseOn(w.k, P, bk) });
    await w.close();
    const bad = res7.filter((r) => JUDGE.has(r.code)), gone = stands.filter((s) => !s.stands);
    ok(!!w.child && bad.length === 0 && gone.length === 0, `⑦c the ORDINARY state (the folder read, no bound): ${res7.length} acts of four caller kinds on two kinds of sharing — none refused by the judge, and every lease STANDS after them (6 of 6)`, { bad, gone, child: w.child });
    // ITS RED: the facts dropped at one seam (the tab act handed none, as b9b88c73e had it): the stopped conversation's job is refused its own
    // act (the keeper's own reader says not live, not read) — and with the keeper dropping «not live» as well (b9b88c73e), DETACHED by it
    const stoppedTab = async (Rmod, Kmod, tag) => { const ww = await world7c(Rmod, Kmod, tag); const r = await ww.ask(JS, ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: PT }]); const st = leaseOn(ww.k, PT, ww.hS); await ww.close(); return { ...r, stands: st }; };
    const Rnf = MC.load('src/routes/browser.js', anchored(RSRC, ", facts: seamFacts(f) }); }   // 主开发 r9308 LAW A: the seam is handed the route's facts", ' }); }', 'the tab seam handed no facts'), 'r9308-tab-nofacts');
    const red1 = await stoppedTab(Rnf, K, 'seven-c-red1');
    const szStop = res7.filter((r) => r.kind === 'a job of a STOPPED conversation' && r.label === 'size');
    ok(szStop.length === 2 && szStop.every((r) => r.status === 410 && r.code === 'session-gone'), 'r9430 (F2): a job of a STOPPED conversation sizing the picture is refused BY NAME (410 session-gone: its conversation is not running; the picture is that conversation\'s live view) — never a not-found that names no door', szStop);
    // r9430 (F3): LAW C's MUST-END on the new seams — a job of a STOPPED conversation its group no longer holds (the route's facts read, whole)
    // runs a tab act: refused not_owner and its lease DETACHED at once (a new ask with the same facts would be refused for good)
    const outTab = async (Kmod, tag) => { const ww = await world7c(R7, Kmod, tag, { outOfGroup: true }); const r = await ww.ask(JS, ['POST', '/api/agent/browser/tab', { argv: ['tab', 'list'], handle: PT }]); const st = leaseOn(ww.k, PT, ww.hS); await ww.close(); return { ...r, stands: st }; };
    const out1 = await outTab(K, 'seven-c-out');
    ok(out1.code === 'not_owner' && !out1.stands, 'r9430 (F3): a job of a STOPPED conversation its group no longer holds runs a tab act — refused not_owner and its lease DETACHED at once (LAW C: the route\'s facts whole)', out1);
    const outRed = await outTab(MC.load('src/server/browser-keeper.js', anchored(KSRC, "      if (may.code === 'not_owner') { const rj = rejudgeLeases(p.id, 'verb-time', { onlyKey: B.parentKeyOf(bk), facts }); closed = rj.detached.length > 0; if (closed) tell(B.parentKeyOf(bk)); }\n", '', 'no end at the verb'), 'r9430-no-end'), 'seven-c-out-red');
    ok(outRed.stands, 'RED (the judge that never ends a lease at the verb): the job its group no longer holds keeps its lease — ⑦c reads it', outRed);
    ok(JUDGE.has(red1.code) && red1.stands, 'RED (the tab seam handed no facts): the stopped conversation\'s job is REFUSED its own tab act (the keeper\'s own reader: not live, not read) — ⑦c reads it; even then its lease stands (LAW C)', red1);
    const Kold = MC.load('src/server/browser-keeper.js', anchored(KSRC, '    const notLive = !!(own && own.live === false);\n', '    const notLive = false;\n', 'not live dropped'), 'r9308-notlive-dropped');
    const red2 = await stoppedTab(Rnf, Kold, 'seven-c-red2');
    ok(red2.code === 'not_owner' && !red2.stands, 'RED (… and the keeper dropping «not live», as b9b88c73e did): the stopped conversation\'s job is DETACHED by using its own browser — ⑦c reads it', red2);
    try { R7.setup({ keeper: null, activeSessions: new Map() }); } catch { /* */ }
  }
  console.log('⑧b r9308: a bound that passes while nobody reads is said by the tick — a person ALREADY watching is told then');
  {
    const tickSays = async (Kmod, tag) => {
      const w8 = keeperOf(Kmod, tag); unread(KEY);
      const t0 = clock; await resolveOf(w8.k, w8.grp.id, KEY);   // its clock starts at the resolve
      const evs = []; const off = w8.k.onLease((ev) => { if (ev && ev.kind === 'unread-bound') evs.push(ev); });
      clock = t0 + 61 * 1000; w8.k._rereadUnread(); const first = evs.length; w8.k._rereadUnread(); const second = evs.length;
      try { off(); } catch { /* */ } clock = t0 + 3600 * 1000; try { w8.k.shutdown(); } catch { /* */ }
      return { first, second, ev: evs[0] || null, said: (await auditOf(w8)).filter((l) => l.verb === 'lease-unread-bound').length };
    };
    const r = await tickSays(K, 'tick-says');
    ok(r.first === 1 && r.second === 1 && !!r.ev && r.ev.profileId === 'bp-0000a641' && r.ev.browserKey === KEY && r.said === 1, 'r9308: past the bound with nobody reading, the tick says it ONCE — the audit line and one «unread-bound» lease event (its lease, its key), not again at the next tick', r);
    const red = await tickSays(MC.load('src/server/browser-keeper.js', anchored(KSRC, '    for (const [k, r] of [...unreadAt]) if (!r.said && B.pastUnreadBound(r.since, t)) {', '    for (const [k, r] of []) if (!r.said && B.pastUnreadBound(r.since, t)) {', 'the tick says no bound'), 'r9308-tick-silent'), 'tick-silent');
    ok(red.first === 0, 'RED (the tick that says no bound): a person already watching hears nothing until someone reads — ⑧b reads it', red);
    const SS8 = src('src/server/browser-stream.js');
    ok(SS8.includes("if (ev && ev.kind === 'unread-bound' && ev.profileId) {") && SS8.includes("for (const v of r.viewers.values()) if (!credentialView(v)) send(v.ws, { type: 'page-note', paused: 'groups_unread_bound' });"), 'r9308: the bridge sends that event to the PERSON\'s viewers of the lease\'s relay as the bar\'s one-line note (page-note, paused) — the note a joining viewer gets', null);
  }

  console.log('⑧ r9250 (4), (5): a viewer of the PERSON is the person\'s; in the tick a throw is «not read», never «no»');
  {
    const v4 = async (Kmod, tag) => {
      const w = keeperOf(Kmod, tag); unread(KEY);
      const t0 = clock; await resolveOf(w.k, w.grp.id, KEY); clock = t0 + 61 * 1000;
      w.k.noteViewers(KEY, w.grp.id, 1, 0); const agentOnly = w.k.unreadStateFor({ profileId: w.grp.id, browserKey: KEY });
      w.k.noteViewers(KEY, w.grp.id, 2, 1); const person = w.k.unreadStateFor({ profileId: w.grp.id, browserKey: KEY });
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return { agentOnly, person };
    };
    const r4 = await v4(K, 'viewer');
    ok(r4.agentOnly === 1 && r4.person === 2, '(4) a viewer opened with a conversation\'s or a job\'s own sign-in never opens the screencast\'s pass (state 1); a viewer signed in as the PERSON does (state 2)', r4);
    const r4r = await v4(MC.load('src/server/browser-keeper.js', anchored(KSRC, '    return (personWatchers.get(inputKey(String(browserKey), profileId)) || 0) > 0 ? 2 : 1;', '    return (watchers.get(inputKey(String(browserKey), profileId)) || 0) > 0 ? 2 : 1;', 'every viewer counted'), 'r8-viewers'), 'viewer-red');
    ok(r4r.agentOnly === 2, 'RED (the pass counting every viewer): the holder\'s own view opens the pass — (4) reads it', r4r);
    const BSRC = src('src/server/browser-stream.js');
    ok(BSRC.includes('relay.viewers.size, [...relay.viewers.values()].filter((v) => !credentialView(v)).length') && BSRC.includes("send(viewer.ws, { type: 'page-note', paused: 'groups_unread_bound' })") && src('src/lib/browser-live-window.js').includes("case 'page-note': pageNote(m.permission || null, m.paused || null)"),
      'the bridge hands the keeper the PERSON\'s own viewers apart (no bearer, no agent sign-in), and tells a person\'s viewer joining a paused lease why its picture may stay dark (the bar\'s one-line note)');
    // (5) the conversation's keys read THROWS once — the tick's re-judge marks and keeps the lease, never ends it
    const v5 = async (Kmod, tag, says = false) => {   // `says`: the read answers by another name and says that it is not known (row B-34bd), instead of a throw
      let throwKeys = false;
      const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
      const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: '/nonexistent', HOME }), log: quiet, now, tickMs: 3600e3, install: false, taskIdsForKey,
        conversationKeysForKey: (bk) => { if (throwKeys && says) return { keys: ['conv-a64x-before'], live: false, unread: true }; if (throwKeys) throw new Error('the keys read threw'); return { keys: bk === KEY_X ? ['conv-a64x'] : [] }; } });
      k.createProfile({ label: 'Mixed browser' }, { id: 'bp-0000a644' }); const p = k.profile('bp-0000a644'); p.grantUse = rowAsRead(`${tag}-x`, p.id, [{ kind: 'group', id: G }, { kind: 'conversation', key: 'conv-a64x' }]);
      k._reg().leases.push({ profileId: p.id, browserKey: KEY_X, sessionId: null, targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null });
      member(KEY_X, [G_OTHER]);   // readable, in no group of the row: the conversation key is what admits it
      const t0 = clock; throwKeys = true; k._rereadUnread(); throwKeys = false;
      const stands = leaseOn(k, p.id, KEY_X); clock = t0 + 61 * 1000; const marked = k.unreadStateFor({ profileId: p.id, browserKey: KEY_X });
      clock = t0 + 3600 * 1000; try { k.shutdown(); } catch { /* */ }
      return { stands, marked };
    };
    const r5 = await v5(K, 'keys-throw');
    ok(r5.stands && r5.marked === 1, '(5) the conversation\'s keys read THROWS on a tick: the lease a conversation key admits STANDS, marked (not read), never ended', r5);
    const r5r = await v5(MC.load('src/server/browser-keeper.js', anchored(KSRC, '} catch { return { keys: own, unread: true }; } };', '} catch { return { keys: own, unread: false }; } };', 'the own key as the answer'), 'r8-keys'), 'keys-throw-red');
    ok(!r5r.stands, 'RED (a keys read that throws answers the own key alone): the tick ENDS a lease its conversation key admits — (5) reads it', r5r);
    // row B-34bd (主开发 r16197 (e)): …and a reader that SAYS the name is not known (a stopped conversation's, while the Task Groups are held) is no «no» either
    const r6 = await v5(K, 'keys-say', true), r6r = await v5(MC.load('src/server/browser-keeper.js', anchored(KSRC, 'unread: r.unread === true, ...(r.forkOf', 'unread: false, ...(r.forkOf', 'the name taken as known'), 'r8-keys-said'), 'keys-say-red', true);
    ok(r6.stands && r6.marked === 1 && !r6r.stands, '(5) a conversation\'s keys answered as NOT KNOWN on a tick: the lease stands, marked; RED (the word unread): the tick ends it by a name the row does not have', { r6, r6r });
  }

  console.log('⑨ r9250 (2): THE CENSUS of every agent browser route — through a seam, or acting on no lease (printed)');
  {
    const ROW = {
      'POST /api/agent/browser/resolve': 'seam: attach (decideAttach judges every command — the reference seam)',
      'POST /api/agent/browser/tab': 'seam: the keeper\'s tab act (its resolved lease judged; a close only lets go)',
      'GET /api/agent/browser/dialog': 'seam: dialogTargetFor', 'POST /api/agent/browser/dialog': 'seam: dialogTargetFor',
      'POST /api/agent/browser/passkey': 'seam: dialogTargetFor (a cancel only lets go)', 'POST /api/agent/browser/fill-vault': 'seam: dialogTargetFor (its fill form)',
      'POST /api/agent/browser/permission': 'seam: dialogTargetFor', 'POST /api/agent/browser/direct': 'seam: dialogTargetFor (a close only lets go)',
      'POST /api/agent/browser/site-reset': 'seam: dialogTargetFor', 'POST /api/agent/browser/size': 'seam: the bridge\'s fixed size (setFixed; its check form reads nothing)',
      'POST /api/agent/browser/restart': 'seam: the restart\'s own pick (judgedLease)', 'POST /api/agent/browser/takeover-request': 'seam: actTargetFor (a withdraw only lets go)',
      'GET /api/agent/browser/takeover-request': 'seam: the request\'s own lease (judgedLease)',
      'POST /api/agent/browser/backend': 'acts on no lease: a switch it is not admitted to becomes the person\'s proposal (switchBackend\'s own mayAttachL)',
      'POST /api/agent/browser/audit': 'acts on no lease: records its own run (its url, its tab root, the scrub, tab notes)',
      'GET /api/agent/browser/profiles': 'acts on no lease: a list', 'POST /api/agent/browser/use': 'acts on no lease: it ASKS for one (attach judges it)',
      'POST /api/agent/browser/peer-run': 'acts on no lease here: a linked VibeSpace\'s profile (its link\'s own judge)', 'POST /api/agent/browser/resume': 'acts on no lease: the conversation\'s own browser (no grant)',
      'POST /api/agent/browser/new-child': 'acts on no lease: mints a helper\'s handle', 'GET /api/agent/browser/providers': 'acts on no lease: reads rows',
      'POST /api/agent/browser/new': 'acts on no lease: makes a profile', 'POST /api/agent/browser/detach': 'acts on no lease: lets go',
      'GET /api/agent/browser/status': 'acts on no lease: reads its own record', 'POST /api/agent/browser/pin': 'acts on no lease: sets the pin (its next command attaches through attach)',
      'GET /api/agent/browser/backend': 'acts on no lease: reads a view', 'POST /api/agent/browser/blocked': 'acts on no lease: records a claim (mayAttach judges it)',
      'POST /api/agent/browser/site-hint': 'acts on no lease: per-site memory',
    };
    const routesOf = (s) => [...new Set([...s.matchAll(/router\.(get|post|put|patch|delete)\('(\/api\/agent\/browser\/[^']+)'/g)].map((x) => `${x[1].toUpperCase()} ${x[2]}`))].sort();
    const census = (s) => { const r = routesOf(s); return { routes: r, noRow: r.filter((x) => !ROW[x]), stale: Object.keys(ROW).filter((x) => !r.includes(x)) }; };
    const c = census(RSRC);
    for (const x of c.routes) console.log(`  · ⑨ ${x} — ${ROW[x] || 'NO ROW'}`);
    ok(c.routes.length === Object.keys(ROW).length && !c.noRow.length && !c.stale.length, `every agent browser route has its row (${c.routes.length}): through a seam, or acting on no lease with its reason`, { noRow: c.noRow, stale: c.stale });
    const fill = RSRC.slice(RSRC.indexOf("router.post('/api/agent/browser/fill-vault'"), RSRC.indexOf('\nrouter.', RSRC.indexOf("router.post('/api/agent/browser/fill-vault'") + 10));
    ok((fill.match(/dialogTargetFor\(k, f, body\.profile\)/g) || []).length === 2 && !/letGo/.test(fill), 'fill-vault\'s fill form gets its lease through the seam (dialogTargetFor, twice, no let-go): a vault entry never reaches a lease the judge did not pass');
    const planted = census(RSRC.replace("router.post('/api/agent/browser/site-hint'", "router.post('/api/agent/browser/zz-planted', (q, r) => r.end());\nrouter.post('/api/agent/browser/site-hint'"));
    ok(planted.noRow.includes('POST /api/agent/browser/zz-planted'), 'RED (a route mounted with no row): the census names it — ⑨ reads it', planted.noRow);
  }

  try { chrome.close(); } catch { /* */ }
} catch (e) {
  ok(false, 'the suite threw', e && (e.stack || e.message));
} finally {
  try { fs.rmSync(MC.dir, { recursive: true, force: true }); } catch { /* */ }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* */ }
}
report();
