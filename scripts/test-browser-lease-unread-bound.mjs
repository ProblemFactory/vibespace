#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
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
const KEY = 'bk-0000a64a', KEY_OWN = 'bk-0000a64b', HOLDER = 'bk-5eed0a64';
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
function keeperOf(Kmod, tag, { mediator = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: '/nonexistent', HOME }), log: quiet, now, tickMs: 3600e3, install: false, taskIdsForKey, ...(mediator ? { mediator } : {}) });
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
const auditOf = (D) => { try { return fs.readFileSync(path.join(D, 'browser-audit.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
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
      const out = { a, b, c, stands: leaseOn(w.k, w.grp.id, KEY), audit: auditOf(w.D).map((l) => l.verb) };
      clock = t0 + 3600 * 1000; try { w.k.shutdown(); } catch { /* */ }
      return out;
    };
    const r = await run1(K, 'resolve');
    ok(r.a.code === 'groups_unreadable' && r.b.code === 'groups_unreadable' && /run the same command again once/.test(r.a.error), 'its own command while its Task Groups are unread: groups_unreadable at once and at 59 s — «run the same command again once» (nothing loosened)', r);
    ok(r.c.code === B.UNREAD_BOUND_CODE && r.c.error.includes('could not be read for 60 s') && r.c.error.includes('your lease is kept and works again by itself once it reads') && /do not try again/.test(r.c.error) && /do not run it again/.test(r.c.remedy || ''),
      'past 60 s the CLOSED code groups_unread_bound and its own words (the lease kept, works again by itself, do not try again) — never a revoke\'s', r.c);
    ok(r.stands && r.audit.filter((v) => v === 'lease-unread-bound').length === 1, 'the lease STANDS through it all; the bound said ONCE in the audit', r);
    const red = await run1(MC.load('src/server/browser-keeper.js', anchored(KSRC, "const ub = unreadBoundOf(p, browserKey, sessionId); if (ub) throw namedError(ub.code, ub.error, { remedy: ub.remedy }); }", "}", 'the resolve without the bound'), 'r1-no-bound'), 'resolve-red');
    ok(red.c.code === 'groups_unreadable', 'RED (the keeper without the bound at the resolve): past 60 s still «run the same command again once» — ① reads it', red.c);
  }

  console.log('② THE CHANNEL — past the bound every call refused by its own code, no event forwarded (the real mediator, the real keeper\'s fact)');
  const ups = []; const fakePort = await new Promise((res) => { const s = require('node:net').createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
  const chrome = new WebSocketServer({ port: fakePort, host: '127.0.0.1' }); await new Promise((r) => chrome.on('listening', r));
  chrome.on('connection', (ws) => { ups.push(ws); ws.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m.id == null) return; const result = m.method === 'Target.getTargets' ? { targetInfos: [{ targetId: 'T0', type: 'page', url: 'about:blank', title: 't0', attached: false }] } : {}; ws.send(JSON.stringify({ id: m.id, result, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); }); });
  const UP = `ws://127.0.0.1:${fakePort}/devtools/browser/fake-a64a`;
  let mark = 0;
  /** one grant on the REAL mediator (the tree's or a copy), its pause fact the given function → its client and the reads */
  const channel = async (MEDmod, mode, pausedFn, { profileId = 'bp-0000a641', browserKey = KEY, med: given = null } = {}) => {
    ups.length = 0;
    const med = given || MEDmod.create({ log: quiet }); await med.listen();
    const g = await med.grantFor({ profileId, browserKey, upstream: UP, targetIds: ['T0'], mode, paused: pausedFn });
    const heard = [], replies = new Map(); let id = 100;
    const cdp = new WebSocket(g.url); await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
    cdp.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id != null) replies.set(m.id, m); else if (m.method) heard.push(m); });
    await until(() => ups.length >= 1);
    const call = async (method, params = {}) => { const i = ++id; cdp.send(JSON.stringify({ id: i, method, params })); return await until(() => replies.get(i), 3000) || { id: i, none: true }; };
    // an event of the page toward the daemon: heard, or not within the bound (absence judged after the bound; the drop-free RED shows it arrives)
    const event = async () => { const title = `sentinel-${++mark}`; for (const u of ups) u.send(JSON.stringify({ method: 'Target.targetInfoChanged', params: { targetInfo: { targetId: 'T0', type: 'page', url: 'about:blank', attached: false, title } } })); return !!(await until(() => heard.some((m) => m.method === 'Target.targetInfoChanged' && m.params.targetInfo.title === title), 250)); };
    return { med, call, event, async close() { try { cdp.close(); } catch { } if (!given) { try { med.shutdown(); } catch { } } } };
  };
  const codeOf = (rep) => (!rep || rep.none ? 'NO REPLY' : rep.error && typeof rep.error.message === 'string' ? rep.error.message.split(':')[0] : null);
  const scene2 = async (MEDmod, mode, tag) => {
    const w = keeperOf(K, tag); unread(KEY);
    const ch = await channel(MEDmod, mode, () => w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }) || false);
    const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);   // the first unreadable judgement of THAT lease: its clock starts
    const before = { read: codeOf(await ch.call('Browser.getVersion')), heard: await ch.event() };
    clock = t0 + 61 * 1000;
    const past = { read: codeOf(await ch.call('Browser.getVersion')), heard: await ch.event(), heard2: await ch.event() };
    const dropped = ch.med.takeUnreadDropped({ profileId: w.grp.id, browserKey: KEY });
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
  const redNoRefuse = await scene2(MC.load('src/server/cdp-mediator.js', anchored(MSRC, "      if (pauseFact && typeof pauseFact === 'object' && pauseFact.code && !credit) {\n", "      if (false) {\n", 'no unread refusal'), 'r2-no-refuse'), BM.SCOPE_MODE, 'chan-red1');
  ok(redNoRefuse.past.read === null, 'RED (the mediator without its unread refusal): past the bound the read is answered — ② reads it', redNoRefuse.past);
  const redNoDrop = await scene2(MC.load('src/server/cdp-mediator.js', anchored(MSRC, "      if (ev && unreadPausedOf(g)) { g.unreadDropped = (g.unreadDropped || 0) + 1; return; }", "      if (false) { }", 'no event drop'), 'r2-no-drop'), BM.SCOPE_MODE, 'chan-red2');
  ok(redNoDrop.past.heard === true, 'RED (the mediator without its event drop): past the bound the event reaches the daemon — ② reads it', redNoDrop.past);

  console.log('③ THE HUB READS AGAIN BY ITSELF — a member: the pause lifts (the count said); a member no more: the lease ends, no ask');
  {
    const scene3 = async (Kmod, tag, after) => {
      const med = MED.create({ log: quiet }); await med.listen();
      // the keeper's count reads the SAME mediator the channel rides; the stand-in names only what a keeper calls (no grant of its own)
      const w = keeperOf(Kmod, tag, { mediator: { available: () => false, takeUnreadDropped: (x) => med.takeUnreadDropped(x), revoke: () => { } } }); unread(KEY);
      const ch = await channel(MED, BM.SCOPE_MODE, () => w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }) || false, { med });
      const t0 = clock; await resolveOf(w.k, w.grp.id, KEY);
      clock = t0 + 61 * 1000; const notHeard = [await ch.event()];   // an event not forwarded
      after(); clock = t0 + 95 * 1000;
      const n = w.k._rereadUnread();
      const out = { notHeard, n, stands: leaseOn(w.k, w.grp.id, KEY), bound: w.k.unreadBoundFor({ profileId: w.grp.id, browserKey: KEY }), read: codeOf(await ch.call('Browser.getVersion')), audit: auditOf(w.D).filter((l) => /^lease-/.test(l.verb || '')) };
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
    const redRead = await scene3(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    for (const pid of new Set([...unreadAt.keys()].map((k) => k.slice(0, k.indexOf('|'))))) { try { rejudgeLeases(pid, 'unread-reread', { quietUndecided: true }); n++; }", "    for (const pid of []) { try { n++; }", 'judges nothing'), 'r3-no-read'), 'end-red', () => member(KEY, [G_OTHER]));
    ok(redRead.stands, 'RED (the re-read that judges nothing): the member no more keeps its lease — ③ reads it', redRead);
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
    const red = await scene5(MC.load('src/server/browser-keeper.js', anchored(KSRC, "    const rec = { since: now(), said: false, raw };", "    const rec = { since: 0, said: false, raw };", 'clock from before the start'), 'r5-before'), 'start-red');
    ok(red.at59 !== null, 'RED (the clock taken from before the start): bounded at once at a start — ⑤ reads it', { at59: !!red.at59 });
  }

  console.log('⑥ the wiring — the keeper\'s grants hand the bound in their pause fact; the resolve\'s status');
  {
    const grants = KSRC.split('\n').filter((l) => l.includes('mediator.grantFor('));
    ok(grants.length === 3 && grants.every((l) => /paused: \(\) => unreadBoundOf\(profile\(p\.id\) \|\| p, (?:String\(browserKey\)|browserKey|bk)\) \|\| inputStateFor\(/.test(l)), `each of the keeper's ${grants.length} grants hands the lease's bound in its ONE pause fact, beside the person's drive`, grants.map((l) => l.trim().slice(0, 80)));
    ok(/groups_unread_bound: 409/.test(src('src/routes/browser.js')), 'the resolve answers groups_unread_bound 409 (routes/browser.js STATUS)');
    ok(B.UNREAD_BOUND_MS === 60000 && B.pastUnreadBound(0, 59999) === false && B.pastUnreadBound(0, 60000) === true && B.pastUnreadBound(NaN, 1e9) === false, 'PURE: the bound is 60 s, counted from the first unreadable judgement; no clock, no bound');
  }

  console.log('⑦ THE ACT ROUTES — each that reads or drives through a held lease judged at once by the resolve\'s own facts; a let-go act never');
  {
    const express = require('express');
    const TOKEN = 'vsst_' + 'a64a'.repeat(6);
    let tasksUnread = true;
    const tasksForSession = () => { const a = tasksUnread ? [] : [G]; if (tasksUnread) Object.defineProperty(a, 'unread', { value: true }); return a; };
    const routesWorld = async (Rmod, tag) => {
      const w = keeperOf(K, tag);
      const app = express(); app.use(express.json());
      Rmod.setup({ keeper: w.k, activeSessions: new Map([['sess-a64a', { agentToken: TOKEN, _browserKey: KEY, _browserVariant: null, sockName: 'cw-a64a', name: 'Lease holder', webuiName: 'Lease holder' }]]), tasksForSession, notice: () => { }, persistPin: () => { } });
      app.use(Rmod.router);
      const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
      const API = `http://127.0.0.1:${srv.address().port}`;
      const ask = async (method, p, body) => { const r = await fetch(API + p, { method, headers: { Authorization: 'Bearer ' + TOKEN, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, code: j && j.code, error: j && j.error }; };
      return { w, ask, close: () => new Promise((r) => srv.close(() => r())) };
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
      ['its answer\'s wait', 'GET', '/api/agent/browser/takeover-request?id=tr-0000a64a&wait=0', null],
    ];
    const LETGO = [
      ['close its own tab', 'POST', '/api/agent/browser/direct', { profile: PROF, action: 'close' }],
      ['withdraw its own takeover request', 'POST', '/api/agent/browser/takeover-request', { withdraw: true, handle: PROF }],
      ['cancel its own passkey ask', 'POST', '/api/agent/browser/passkey', { profile: PROF, action: 'cancel' }],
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
    // RED: a routes copy whose restart does not ask the judge
    const Rred = MC.load('src/routes/browser.js', anchored(RSRC, "  if (!heldActJudged(k, f, res, req.body?.profile)) return;   // row B-a64a (r9159 (a)): judged at once by the resolve's own facts\n  if (typeof k.restartProfile !== 'function')", "  if (typeof k.restartProfile !== 'function')", 'restart without the judge'), 'r7-restart');
    const rr = await routesWorld(Rred, 'routes-red');
    tasksUnread = true;
    const red = await rr.ask('POST', '/api/agent/browser/restart', { profile: PROF });
    await rr.close(); try { rr.w.k.shutdown(); } catch { /* */ }
    try { R.setup({ keeper: null, activeSessions: new Map() }); } catch { /* the router's own state back to nothing */ }
    ok(red.code !== 'groups_unreadable', 'RED (a routes copy where restart does not ask the judge): the restart goes on through a lease whose list cannot be read — ⑦ reads it', red);
  }
  try { chrome.close(); } catch { /* */ }
} catch (e) {
  ok(false, 'the suite threw', e && (e.stack || e.message));
} finally {
  try { fs.rmSync(MC.dir, { recursive: true, force: true }); } catch { /* */ }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* */ }
}
report();
