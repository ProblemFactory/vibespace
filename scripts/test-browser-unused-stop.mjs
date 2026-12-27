#!/usr/bin/env node
// scripts/test-browser-unused-stop.mjs — A NAMED BROWSER NOBODY HAS USED FOR THE BOUND STOPS BY ITSELF (主开发 r14990 / r14991 (E), r15006, r15012; the owner's answer: «unused for more than
// 24 hours, it stops by itself»). The section (E) of test-browser-stop-verb, moved word for word (r16213, lane bl-design: that suite alone read 11.1 s) over the one world
// scripts/browser-stop-world.mjs. FAST: the REAL keeper over the fake agent-browser, the clock injected, no wall-clock window. Every law with its red copy.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { until, threw, quiet, ROOT, HOME, keepers, KEY_A, KEY_B, rtEnv } from './browser-stop-world.mjs';
const require = createRequire(import.meta.url);
const BE = require('../src/server/browser-env.js');
const B = require('../src/browser-profiles.js');
const F = require('../src/browser-facts.js');
const LIMITS = require('../src/keeper-limits.js');
const K = require('../src/server/browser-keeper.js');
const express = require('express');

const { ok, report } = checker();
// the browser environment a conversation of KEY_A is started with, for the scenes that go through the agent's route
const K_DATA = path.join(ROOT, 'k-data'); fs.mkdirSync(K_DATA, { recursive: true });
const beK = BE.create({ dataDir: K_DATA, homeDir: HOME, serverSetting: (k) => ({ 'browser.idleTimeoutMs': 600000 })[k], log: quiet, socketDirBase: path.join(ROOT, 'sock') });
const envA = await beK.envFor({ browserKey: KEY_A, cwd: HOME });

// ── 主开发 r14990 / r14991 (E), THE OWNER's ANSWER: «unused for more than 24 hours, it stops by itself» — configurable; «an agent that has
// interacted with a browser has used it» (+ r15006, r15012, and two readers' finds, r15032). A NAMED profile's browser that conversations
// hold and that nobody has used for `browser.unusedStopHours` (default 24; 0 = off) stops by itself by the idle end's own road, ITS LEASES
// KEPT, its record saying so; the next command opens it again. HOW A LEG JUDGES: by the rule's own verdict (`_idleHoldersOf`, its one
// place: how many holders still count) over a PLANTED lease, no browser started; a real browser only where the tick's stop itself is the
// claim, and there by the stop rows right after the tick (a stop takes it off them in that step) — no wall-clock window. The clock is the
// real one plus a skew each scene moves (never a frozen one: the stop's own waits read it). Every law with its RED copy.
console.log('— 主开发 r14990 / r14991 / r15006 / r15012 (E): a named browser nobody has used for the bound stops by itself, its leases kept');
{
  const H = 3600e3, RA = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const MUTE = mutantCopies('browser-stop-verb-unused', RA);
  const HM = require('../src/browser-human.js');
  const ksrcE = fs.readFileSync(path.resolve(RA, 'src', 'server', 'browser-keeper.js'), 'utf8');
  const cutE = (from, to, name, count = 1) => MUTE.load('src/server/browser-keeper.js', anchored(ksrcE, from, to, name, { count }), name);
  const STAMP_AT_LOAD = '      for (const p of reg.profiles) if (p && !isEph(p) && !(Number(p.agentUsedAt) > 0)) { p.agentUsedAt = usedBase; n++; }';   // r15012: the base saved once
  const MOVE_AT = '    if (Math.abs(t - (Number(p.agentUsedAt) || 0)) >= every) {', near = (a, b) => Math.abs(Number(a) - b) < 60e3;   // the record's stamp moves here alone
  let nE = 0;
  const world = (Km, tag, { hours, idle = 600000, jobs = new Map(), dir = null, retry = null, access = null } = {}) => {
    const W = { turn: 'idle', held: false, onJobAsk: null }; let skew = 0;
    const setE = { 'browser.idleTimeoutMs': idle, ...(hours === undefined ? {} : { 'browser.unusedStopHours': hours }) };
    const dataDir = dir || path.join(ROOT, 'unused-' + tag + '-' + (nE++)); fs.mkdirSync(dataDir, { recursive: true });
    const lines = [], log = { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error() { }, info() { } };
    const live = new Map([[KEY_A, 'sess-a'], [KEY_B, 'sess-b']]);
    const k = Km.create({ dataDir, homeDir: HOME, env: () => rtEnv, serverSetting: (x) => setE[x], settingsHeld: () => (W.held ? { code: 'settings_unread', why: 'a suite holds them' } : null),
      liveKeys: () => new Set(live.keys()), liveSessionOf: (bk) => live.get(bk) || null, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }),
      limits: { ...LIMITS, CONCURRENT_CAP: 8 }, log, tickMs: 3600e3, install: false, ...(retry ? { unreadRetry: retry } : {}), ...(access ? { access } : {}),
      conversationFacts: () => ({ turn: W.turn }), now: () => Date.now() + skew, daemonTable: async () => [], jobRunning: (id) => { if (W.onJobAsk) W.onJobAsk(); return jobs.has(id) ? jobs.get(id) : false; } });
    keepers.push(k);
    return Object.assign(W, { k, lines, setE, dataDir, adv: (ms) => { skew += ms; }, at: () => Date.now() + skew });
  };
  const held = (W, id) => W.k._idleHoldersOf(id).length;                              // the rule's own verdict: how many holders still count
  const listed = (W, id) => W.k.stopRows().some((r) => r.id === id);                   // a stop takes it off the rows in the tick's own step
  const profOf = (W, id) => W.k._reg().profiles.find((x) => x.id === id) || {};
  const recOf = (W, id) => W.k._reg().browsers[id] || {};
  const leaseOf = (W, id, bk = KEY_A) => W.k._reg().leases.find((l) => l.profileId === id && l.browserKey === bk) || null;
  const plantLease = (W, id, bk = KEY_A, extra = {}) => W.k.reshapeStore((reg) => { reg.leases.push({ profileId: id, browserKey: bk, sessionId: bk === KEY_B ? 'sess-b' : 'sess-a', targetId: null, since: W.at(), input: 'agent', viewers: 0, carrierLostAt: null, alias: 'held', ...extra }); });
  /** a NAMED profile with a planted lease of KEY_A (alias `held`): no browser started */
  const planted = (W, label, extra = {}) => { const p = W.k.createProfile({ label }, { owner: { kind: 'instance', id: null } }); plantLease(W, p.id, KEY_A, extra); return p.id; };
  const resolve = (W, bk = KEY_A, handle = 'held', extra = {}) => W.k.resolveFor({ browserKey: bk, handle, verb: 'snapshot', ...extra }).ok === true;   // a command's START
  const ended = (W, id, bk = KEY_A, verb = 'snapshot') => W.k.audit({ sessionId: 'sess', browserKey: bk, profileId: id, verb: [verb], ok: true });     // …and its END
  const running = async (W, label) => {                                               // a REAL one, over the suite's fake CLI
    const p = W.k.createProfile({ label }, { owner: { kind: 'instance', id: null } });
    let alias = null; try { const a = await W.k.attach({ profileId: p.id, browserKey: KEY_A, sessionId: 'sess-a', by: 'user' }); alias = a && a.lease ? a.lease.alias : null; } catch { alias = null; }
    const formed = !!alias && await until(() => recOf(W, p.id).state === 'ready', 30000);
    return { id: p.id, alias, formed };
  };
  const stopped = (W, id) => until(() => recOf(W, id).state === 'stopped', 30000);      // a POSITIVE wait only (a stop expected)
  const endW = async (W, id = null) => { if (id) { try { await W.k.stop(id, { why: 'user' }); } catch { } } try { W.k.shutdown(); } catch { } };
  const says = (why, h, b) => String(why).startsWith(`stopped by itself: no agent has used it for ${h} h (the bound: ${b} h); its leases stay, and the next command opens it again`);

  // ── the scenes with a REAL browser, side by side (each its own keeper, folder and profile) ──
  // (a) THE CORE: a use inside the bound resets the clock; unused past it ⇒ the tick stops it, its LEASE KEPT, its RECORD SAYING SO (M1), said
  // once by ids with the hours, FIRED ONCE over later ticks; then promise (2) THROUGH THE REAL ROUTE (the agent's bearer: resolve, attach):
  // running again, the SAME lease. RED M1: the release's sentence
  const core = async (Km, tag) => {
    const W = world(Km, tag), P = await running(W, 'Unused core ' + tag);
    if (!P.formed) { await endW(W, P.id); return { formed: false }; }
    const since = leaseOf(W, P.id).since, out = { formed: true };
    resolve(W, KEY_A, P.alias); ended(W, P.id);
    W.adv(23 * H); await W.k.tick(); out.at23 = held(W, P.id) === 1 && listed(W, P.id);
    resolve(W, KEY_A, P.alias); ended(W, P.id);
    W.adv(2 * H); await W.k.tick(); out.at25 = held(W, P.id) === 1 && listed(W, P.id);
    W.adv(23 * H); out.verdict = held(W, P.id); await W.k.tick(); out.offRows = !listed(W, P.id);
    out.stopped = await stopped(W, P.id); out.why = recOf(W, P.id).lastError || null;
    out.said = W.lines.filter((l) => /no agent has used this browser for 25 h \(the bound: 24 h\) — its 1 lease\(s\) stay/.test(l)).length;
    for (let i = 0; i < 3; i++) { W.adv(H); await W.k.tick(); }
    out.fired = W.lines.filter((l) => l.includes(`${P.id} stopped (idle)`)).length; out.kept = !!leaseOf(W, P.id) && leaseOf(W, P.id).since === since;
    if (Km === K) {
      const R = require('../src/routes/browser.js'), TOKEN = 'vsst_' + 'e'.repeat(24), app = express(); app.use(express.json());
      R.setup({ keeper: W.k, activeSessions: new Map([['sess-a', { agentToken: TOKEN, _browserKey: KEY_A, _browserVariant: envA.variant, sockName: 'cw-e' }]]), browserEnv: () => beK, adoptRoots: { homeDir: HOME, dataDir: W.dataDir }, notice: () => { }, persistPin: () => { }, tasksForSession: () => [] });
      app.use(R.router);
      const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
      const ask = async () => { const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/agent/browser/resolve`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ handle: P.alias }) }); return { status: res.status, json: await res.json().catch(() => null) }; };
      try {
        const { status, json } = await ask(); out.route = { status, ok: !!json && json.ok === true, code: json && json.code };
        W.k.reshapeStore((reg) => { reg.browsers[P.id].healedClock = { at: 1, startedAt: 1, lastUsedAt: 1 }; });   // r15083: the keeper's relaunch mark on the record…
        const j2 = (await ask()).json; out.mark = { row: !!(j2 && j2.browser && j2.browser.profileId === P.id), stands: !!recOf(W, P.id).healedClock, told: JSON.stringify(j2).includes('healedClock') };   // …is never in the agent's answer
        // 主开发 r15909 (f): …AND THE ROUTE's OWN VIEW takes out whose browser it is (four fields) with that mark, whatever the keeper handed it
        const FOUR = { elsewhere: { state: 'another', name: 'desk-two', at: 5 }, daemonWas: { pid: 4242, starttime: 7 }, unproven: true };
        W.k.reshapeStore((reg) => { Object.assign(reg.browsers[P.id], FOUR); });
        const rsrc = fs.readFileSync(path.resolve(RA, 'src', 'routes', 'browser.js'), 'utf8'), RR = MUTE.load('src/routes/browser.js', anchored(anchored(rsrc, 'const { launchEnv, paint, framed, elsewhere, daemonWas,', 'const { launchEnv, paint, framed, daemonWas,', 'elsewhere kept'), "  delete rest.healedClock;   // 主开发 r15083: the keeper's own relaunch mark, never an agent's (the keeper's agentBrowserView rule)\n", '', 'the mark kept'), 'route-fields');
        const seen = async (Rm) => { Rm.setup({ keeper: W.k, activeSessions: new Map([['sess-a', { agentToken: TOKEN, _browserKey: KEY_A, _browserVariant: envA.variant, sockName: 'cw-e' }]]), browserEnv: () => beK, adoptRoots: { homeDir: HOME, dataDir: W.dataDir }, notice: () => { }, persistPin: () => { }, tasksForSession: () => [] });
          const a2 = express(); a2.use(express.json()); a2.use(Rm.router); const s2 = await new Promise((r) => { const s = a2.listen(0, '127.0.0.1', () => r(s)); });
          try { const res = await fetch(`http://127.0.0.1:${s2.address().port}/api/agent/browser/resolve`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ handle: P.alias }) }), b = ((await res.json()) || {}).browser || null; return { formed: !!b && b.profileId === P.id, keys: b ? ['daemonWas', 'elsewhere', 'healedClock', 'hub', 'unproven'].filter((x) => x in b).join() : null }; } finally { await new Promise((r) => s2.close(() => r())); } };
        out.fields = { now: await seen(R), red: await seen(RR), stand: !!recOf(W, P.id).elsewhere };
        W.k.reshapeStore((reg) => { for (const x of Object.keys(FOUR)) delete reg.browsers[P.id][x]; });
      }
      catch (e) { out.route = { status: 0, ok: false, code: (e && (e.code || e.name)) || 'error' }; }
      finally { await new Promise((r) => srv.close(() => r())); }
      out.reopened = await until(() => recOf(W, P.id).state === 'ready', 30000); out.sameLease = !!leaseOf(W, P.id) && leaseOf(W, P.id).since === since; out.heldAgain = held(W, P.id) === 1;
    }
    await endW(W, P.id); return out;
  };
  // (b) THE CLOCK OFF (0), and an idle clock LONGER than the bound: the owner's rule is its own, both end by the same road. RED: idle.expired alone
  // …and A LIVE VIEW LEFT OPEN past the bound (`view`), nobody driving, no agent (主开发 r15083): it stops. RED: the view counted as a person's hands
  const clock = async (Km, tag, opt, ms, view = false) => {
    const W = world(Km, tag, opt), P = await running(W, 'Clock ' + tag);
    if (!P.formed) { await endW(W, P.id); return { formed: false }; }
    if (view) W.k.noteViewers(KEY_A, P.id, 1);
    W.adv(ms); await W.k.tick(); const out = { formed: true, offRows: !listed(W, P.id) };
    out.why = out.offRows && await stopped(W, P.id) ? recOf(W, P.id).lastError || null : null; out.kept = !!leaseOf(W, P.id);
    await endW(W, P.id); return out;
  };
  // (c) THE RULE's OWN INSTANT (a reader's find): the bound passes INSIDE a tick (after its start, before this browser is judged — here in the
  // jobs engine's ask, which the tick's reconcile makes first): the record still says the rule's sentence. RED: judged at the tick's start
  const inside = async (Km, tag) => {
    const W = world(Km, tag), P = await running(W, 'Inside ' + tag);
    if (!P.formed) { await endW(W, P.id); return { formed: false }; }
    W.k.reshapeStore((reg) => { reg.children[KEY_B + '.9'] = { parent: KEY_B, since: W.at(), sessionId: null, carrierLostAt: null, job: 'jb-0000e0e9' }; });
    W.adv(24 * H - 60e3); const before = held(W, P.id); let jumped = 0;
    W.onJobAsk = () => { if (!jumped++) W.adv(120e3); };
    await W.k.tick(); W.onJobAsk = null;
    const out = { formed: true, before, jumped: jumped > 0, offRows: !listed(W, P.id) };
    out.why = out.offRows && await stopped(W, P.id) ? recOf(W, P.id).lastError || null : null;
    await endW(W, P.id); return out;
  };
  // (d) AN ATTACH of the existing lease (a `use`, a command's own attach) IS A USE while the browser runs. RED: the keeper's lastUsedAt not read
  const attachUse = async (Km, tag) => {
    const W = world(Km, tag), P = await running(W, 'Attach ' + tag);
    if (!P.formed) { await endW(W, P.id); return { formed: false }; }
    W.adv(25 * H); const before = held(W, P.id);
    let att = null; try { att = await W.k.attach({ profileId: P.id, browserKey: KEY_A, sessionId: 'sess-a' }); } catch { att = null; }
    W.k.reshapeStore((reg) => { reg.browsers[P.id].startedAt = W.at() - 30 * H; });     // whatever the attach did to the run, only the attach's own count is left
    W.adv(2 * H); const out = { formed: true, before, attached: !!att, after: held(W, P.id) };
    await endW(W, P.id); return out;
  };
  // (d2) THE KEEPER's OWN RELAUNCH, for real (its seam: the function its two roads call): a run it JOINS keeps no healed clock (somebody
  // else's start is a use); a run it starts keeps the clock the browser had. And THE PERSON's OWN ROW driving moves the clock. RED: both cut
  const relaunch = async (Km, tag) => {
    const W = world(Km, tag), P = await running(W, 'Relaunch ' + tag), key = HM.humanKeyFor(P.id);
    if (!P.formed) { await endW(W, P.id); return { formed: false }; }
    let took = null; try { await W.k.browse(P.id); took = W.k.humanTake({ key, viewerId: 71 }); } catch (e) { took = { ok: false, error: (e && (e.code || e.name)) || 'error' }; }
    W.adv(2 * H); held(W, P.id); const out = { formed: true, took: !!took && took.ok === true, drove: near(profOf(W, P.id).agentUsedAt, W.at()) };
    // the person's own row LEFT AWAY under a bound of six minutes, eight on: it still holds the browser (alone: the lease does not), and is no use
    W.k.humanRelease({ key, viewerId: 71 }); W.setE['browser.unusedStopHours'] = 0.1; const st = profOf(W, P.id).agentUsedAt; W.adv(8 * 60e3);
    out.away = held(W, P.id); out.awayRow = W.k._idleHoldersOf(P.id).some((h) => h.human && h.state === 'away'); out.awayNoUse = profOf(W, P.id).agentUsedAt === st; delete W.setE['browser.unusedStopHours'];
    const told = () => { try { return JSON.stringify(W.k.statusFor(KEY_A)).includes('healedClock'); } catch { return null; } };   // the agent's own status answer
    await W.k._startHealing(P.id); out.joined = !recOf(W, P.id).healedClock; out.toldJoined = told();
    await W.k.stop(P.id, { why: 'relaunch' }); out.down = recOf(W, P.id).state === 'stopped';
    W.adv(20 * H); await W.k._startHealing(P.id); out.up = recOf(W, P.id).state === 'ready' && Math.abs(recOf(W, P.id).startedAt - W.at()) < 60e3;
    out.marked = !!recOf(W, P.id).healedClock; out.told = told();
    W.adv(5 * H); out.after = held(W, P.id); out.kept = !!leaseOf(W, P.id);
    await endW(W, P.id); return out;
  };
  // (e) ANY AGENT (r14991): another conversation, a helper through its parent's attachment, a JOB by its own road (the route's resolveForJob:
  // attach with the job's handle, then a resolve — the resolve judged ALONE, twenty hours after the attach)
  const anyAgent = async () => {
    const W = world(K, 'any-agent'), p = W.k.createProfile({ label: 'Any agent' }, { owner: { kind: 'instance', id: null } }); plantLease(W, p.id); plantLease(W, p.id, KEY_B);
    const JOBH = KEY_A + '.5', out = {};
    resolve(W); ended(W, p.id);
    W.adv(20 * H); resolve(W, KEY_B); ended(W, p.id, KEY_B); W.adv(5 * H); out.other = held(W, p.id);
    W.adv(15 * H); resolve(W, KEY_A, 'held', { subagent: true }); W.adv(10 * H); out.helper = held(W, p.id);
    W.adv(10 * H); let jr = null; try { jr = await W.k.attach({ profileId: p.id, browserKey: JOBH, sessionId: null }); } catch { jr = null; }
    out.attached = !!jr && !!leaseOf(W, p.id, JOBH);
    W.adv(20 * H); out.resolved = resolve(W, JOBH, ''); W.adv(10 * H); out.job = held(W, p.id);
    W.adv(20 * H); out.last = held(W, p.id); out.leases = W.k._reg().leases.filter((l) => l.profileId === p.id).length;
    await endW(W, p.id); return out;
  };
  const K_OLDWORDS = cutE("if (why === 'idle') rec.lastError = unused ? unusedStopWords(unused) : ", "if (why === 'idle') rec.lastError = ", 'unused-old-words', 2);
  const K_IDLEONLY = cutE('      if (uf ? !askedWithin(rec.profileId, now(), UNUSED_AGAIN_MS) : idle.expired) {', '      if (idle.expired) {', 'unused-idle-clock-only');   // stale-pins: kept — the red copy's text IS the earlier tick's, put back on purpose
  const K_TICKSTART = cutE('const uf = unusedStopOf(rec.profileId, now());', 'const uf = unusedStopOf(rec.profileId, t);', 'unused-at-the-tick-start');   // stale-pins: kept — the red copy's text IS the earlier tick's, put back on purpose
  const K_NOATTACH = cutE('    if (!(healed && Number(healed.lastUsedAt) === last)) at = Math.max(at, last);', '    ;', 'unused-attach-no-use');
  const K_VIEWUSE = cutE("      if (inputStateFor(bk, scope).input === 'user') return true;", "      if (inputStateFor(bk, scope).input === 'user' || (watchers.get(inputKey(bk, scope)) || 0) > 0) return true;", 'unused-view-is-use');   // stale-pins: kept — the red copy's text IS the earlier reader's, put back on purpose
  const K_RELAUNCH = MUTE.load('src/server/browser-keeper.js', [["rec.startedBy === 'heal') { rec.healedClock = ", "rec.startedBy !== 'heal') { rec.healedClock = ", 'relaunch-is-use'], ["(h.human ? h.state === 'driving' : handsOn(h))", '(h.human ? false : handsOn(h))', 'own-row-no-use'],
    ['    if (!h || h.human || h.peer) return true;', '    if (!h || h.peer) return true;', 'away-row-no-hold'], ['    delete rest.healedClock;', '    ;', 'mark-told']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-relaunch-and-own-row');
  const [V1, V0, C1, CW, O1, OL, O0, I1, I0, U1, U0, A1, L1, L0] = await Promise.all([clock(K, 'view', {}, 25 * H, true), clock(K_VIEWUSE, 'view-red', {}, 25 * H, true), core(K, 'cure'), core(K_OLDWORDS, 'old-words'), clock(K, 'off', { idle: 0 }, 25 * H), clock(K, 'long', { idle: 24 * H, hours: 2 }, 3 * H), clock(K_IDLEONLY, 'off-red', { idle: 0 }, 25 * H),
    inside(K, 'cure'), inside(K_TICKSTART, 'red'), attachUse(K, 'cure'), attachUse(K_NOATTACH, 'red'), anyAgent(), relaunch(K, 'cure'), relaunch(K_RELAUNCH, 'red')]);
  const F0 = { V1, V0, C1, CW, O1, OL, O0, I1, I0, U1, U0, L1, L0 }, unformed = Object.keys(F0).filter((n) => !F0[n].formed);
  if (unformed.length || !I1.jumped || !I0.jumped || !U1.attached || !A1.attached || !L1.took || !L0.took || !L1.down || !L1.up || !L0.up) ok(false, 'r14990 (E) NOT FORMED: a named browser, the attach, the jump inside the tick, the person\'s row or the relaunch did not stand (red by name)', { unformed, I1, I0, U1, A1, L1, L0 });
  else {
    ok(C1.at23 && C1.at25 && C1.verdict === 0 && C1.offRows && C1.stopped && C1.kept && C1.said === 1 && C1.fired === 1, '(E) inside the bound it is held; a use inside the bound RESETS the clock; 25 h after the last use the tick STOPS it by the idle end\'s road — the LEASE KEPT, said once, FIRED ONCE over three more ticks', C1);
    ok(says(C1.why, 25, 24), 'r15006 M1 THE RECORD\'s SENTENCE is the rule\'s own: no agent used it for N h, the bound, its leases stay, the next command opens it again', C1.why);
    ok(CW.stopped && /with no lease \(idle timeout\)/.test(String(CW.why)), 'RED M1: the release\'s sentence on this stop says «with no lease (idle timeout)» while the lease stands', CW.why);
    ok(C1.route.status === 200 && C1.route.ok && C1.reopened && C1.sameLease && C1.heldAgain, '(E) (2) THROUGH THE REAL ROUTE: the agent\'s next command (POST …/resolve, its bearer) opens it again — the same lease, held again (a start is a use)', C1.route);
    ok(C1.fields && C1.fields.now.formed && C1.fields.red.formed && C1.fields.stand && C1.fields.now.keys === '' && /elsewhere/.test(C1.fields.red.keys) && /healedClock/.test(C1.fields.red.keys), 'r15909 an agent\'s command is answered without the other VibeSpace\'s computer, the daemon before, the hub\'s id and the keeper\'s marks — RED: a route\'s view that takes two of them out no more', C1.fields);
    ok(C1.mark && C1.mark.row && C1.mark.stands && !C1.mark.told, 'r15083 the keeper\'s relaunch mark on a record is never in an agent\'s answer (the route\'s own view of the browser)', C1.mark);
    ok(V1.offRows && says(V1.why, 25, 24) && V1.kept, 'r15083 A LIVE VIEW LEFT OPEN IS NO USE: open 25 h, nobody drives, no agent — the tick stops the browser, its lease kept', V1);
    ok(!V0.offRows, 'RED: the view counted as a person\'s hands (the earlier reader) — the browser never leaves the rows', V0);
    ok(O1.offRows && says(O1.why, 25, 24) && O1.kept, '(E) the idle clock OFF: 25 h unused still ends it, its lease kept, its record saying the rule\'s sentence (never «after 0 min with no lease»)', O1);
    ok(OL.offRows && says(OL.why, 3, 2) && OL.kept, 'r15032 an idle clock LONGER than the bound (24 h against 2 h) does not delay the rule: ended at 3 h', OL);
    ok(!O0.offRows, 'RED: a tick that asks the idle clock alone leaves the browser on the rows', O0);
    ok(I1.before === 1 && I1.offRows && says(I1.why, 24, 24), 'r15032 the bound passing INSIDE a tick: judged at the rule\'s own instant, the record says the rule\'s sentence', I1);
    ok(I0.offRows && /with no lease \(idle timeout\)/.test(String(I0.why)), 'RED: judged at the tick\'s start, the same stop writes «with no lease (idle timeout)» while the lease stands', I0);
    ok(U1.before === 0 && U1.after === 1, 'r15006 C4 an ATTACH of the existing lease (a `use`, a command\'s own) is a use: held again', U1);
    ok(U0.after === 0, 'RED C4: the keeper\'s own stamp not read, the attach moves nothing', U0);
    ok(L1.drove && L1.joined && L1.after === 0 && L1.kept, 'r15032 THE KEEPER\'s OWN RELAUNCH, for real: 20 h after the last use, it moves no clock — 5 h later nothing holds the browser, its lease kept; a run it only joined keeps no healed clock; the PERSON\'s own row driving moved the clock', L1);
    ok(!L0.drove && !L0.joined && L0.after === 1, 'RED: the person\'s own row not read, a joined run taken for the heal\'s, the heal\'s own counted as a use (held a whole bound more)', L0);
    ok(L1.awayRow && L1.away === 1 && L1.awayNoUse, 'r15083 the person\'s own row LEFT AWAY, a bound of six minutes, eight on: it alone still holds the browser (Continue finds it), and moves no clock', L1);
    ok(L0.away === 0, 'RED: the person\'s row not counted — a short bound ends the browser under the tab they left for a moment', L0);
    ok(L1.marked && L1.told === false && L1.toldJoined === false && L0.toldJoined === true, 'r15083 the relaunch mark stands on the healed record and the agent\'s own status answer does not carry it — RED: the line cut, it does', { cure: L1.told, red: L0.toldJoined });
    ok(A1.other === 2 && A1.helper === 2 && A1.resolved && A1.job === 3 && A1.last === 0 && A1.leases === 3, 'r14991 the clock is the BROWSER\'s: another conversation\'s command, a helper\'s, a JOB\'s resolve (thirty hours after its attach) each reset it; 30 h after the last nothing holds it, all three leases kept', A1);
  }

  // ── the scenes over a PLANTED lease (the rule's verdict; no browser) ──
  // (f) THE RULE cut: held for ever (the release's nineteen days)
  { const cut = (Km, tag) => { const W = world(Km, tag), id = planted(W, 'Rule'); W.adv(25 * H); const n = held(W, id); W.k.shutdown(); return n; };
    const n1 = cut(K, 'rule'), n0 = cut(cutE('    if (!u.unused) return hs;', '    return hs;', 'unused-no-rule'), 'rule-red');
    ok(n1 === 0 && n0 === 1, '(E) 25 h unused its lease no longer holds it — RED: the rule cut from holdersForIdle, it holds for ever (the release\'s nineteen days)', { cure: n1, red: n0 }); }
  // (g) A PERSON's HANDS COUNT AS USE (r14990 (3); a reader's find): a takeover, a request open to the person hold it AND move the clock —
  // after the hand-back it runs a whole bound more (never ended within one tick, before the woken agent's first command); a hub start right
  // after does not end it either. A live view open is none of them (r15083). RED: the hands' line cut
  {
    const hands = async (Km, tag) => {
      const W = world(Km, tag), id = planted(W, 'Hands ' + tag), out = {};
      W.adv(40 * H); const t = W.k.takeover({ browserKey: KEY_A, profileId: id, viewerId: 'v-unused' }); out.taken = !!t && t.ok !== false && W.k.inputStateFor(KEY_A, id).input === 'user';
      out.driving = held(W, id); const st = profOf(W, id).agentUsedAt; W.adv(5 * 60e3); held(W, id); out.still = profOf(W, id).agentUsedAt === st;   // five minutes on, still driving: the RECORD does not move (no write of the whole registry a look)
      W.k.handback({ browserKey: KEY_A, profileId: id, viewerId: 'v-unused' });
      out.handed = W.k.inputStateFor(KEY_A, id).input !== 'user' ? held(W, id) : -1; W.adv(24 * H - 120e3); out.fromNow = held(W, id); W.adv(H); out.over = held(W, id);   // …the clock does: 24 h less two minutes after the last look, held
      W.k.noteViewers(KEY_A, id, 1); const sv = profOf(W, id).agentUsedAt; out.viewed = held(W, id); out.viewStill = profOf(W, id).agentUsedAt === sv; W.k.noteViewers(KEY_A, id, 0);
      const rq = W.k.requestTakeover({ browserKey: KEY_A, profileId: id, sessionId: 'sess-a', text: 'Please sign in for me' }); out.asked = !!rq && rq.ok === true; out.waiting = held(W, id);
      await W.k.tick(); W.k.shutdown();                                                  // the tick's save carries the hands' stamp
      const W2 = world(Km, tag, { dir: W.dataDir }); W2.adv(W.at() - Date.now() + 30e3); W2.k.held();   // a hub start half a minute later
      out.stored = near(profOf(W2, id).agentUsedAt, W.at()); W2.k.shutdown();
      return out;
    };
    const G1 = await hands(K, 'hands'), G0 = await hands(cutE('    if (!hs.length || noteHands(profileId, hs, t)) return hs;', '    if (!hs.length) return hs;', 'unused-no-hands'), 'hands-red');
    const GS = await hands(cutE('moveUse(p, t, Math.min(HANDS_SAVE_MS, bound / 2));', 'moveUse(p, t, Infinity);', 'unused-hands-not-saved'), 'hands-save-red'), GW = await hands(cutE(MOVE_AT, '    if (true) {', 'unused-record-each-look'), 'hands-write-red');
    if (!G1.taken || !G1.asked) ok(false, '(E) NOT FORMED: the takeover or the request did not stand (red by name)', G1);
    else {
      ok(G1.driving === 1 && G1.waiting === 1, '(E) (3) a PERSON\'s hands hold it 40 h after the last agent\'s use: a takeover, a request open to the person', G1);
      ok(G1.handed === 1 && G1.over === 0 && G1.stored, 'r15032 …and COUNT AS USE: handed back it is still held at once, let go at 25 h; the stamp is saved, so a hub start reads it', G1);
      ok(G1.viewed === 0 && G1.viewStill, 'r15083 …a live view open on it past the bound is neither: it does not hold it and moves no clock', G1);
      ok(G0.driving === 0 && G0.handed === 0 && G0.waiting === 0, 'RED: without the hands\' line none of them holds it, and a hand-back ends it at the next tick', G0);
      ok(G1.still && G1.fromNow === 1, 'r15032 while the person drives the RECORD\'s stamp moves at most once in ten minutes, the clock in memory at each look (counted from the last one)', G1);
      ok(!GS.stored && GS.handed === 1 && !GW.still, 'REDS: the hands\' stamp never on the record — a hub start reads it long unused; the record moved at each look — every save writes the whole registry', { GS, GW });
    }
    // a bound SHORTER than twenty minutes: the hands' stamp is saved within half of it (a hub start never reads the browser past the bound)
    const short = (Km, tag) => { const W = world(Km, tag, { hours: 0.1 }), id = planted(W, 'Short ' + tag); W.k.takeover({ browserKey: KEY_A, profileId: id, viewerId: 'v-short' }); W.adv(4 * 60e3); held(W, id); const moved = near(profOf(W, id).agentUsedAt, W.at()); W.k.shutdown(); return moved; };
    const s1 = short(K, 'short'), s0 = short(cutE('Math.min(HANDS_SAVE_MS, bound / 2)', 'HANDS_SAVE_MS', 'unused-hands-ten-minutes'), 'short-red');
    ok(s1 && !s0, 'r15032 a bound of six minutes: a person\'s hands are on the record after four — RED: ten minutes flat, they are not', { cure: s1, red: s0 });
    // the takeover requests UNREAD (a folder in the file's place): hands not known HOLD it, and are nobody's use (the clock stays)
    const unread = (Km, tag) => { const dir = path.join(ROOT, 'unused-' + tag); fs.mkdirSync(path.join(dir, 'browser-takeovers.json'), { recursive: true }); const W = world(Km, tag, { dir }), id = planted(W, 'Unread ' + tag), was = profOf(W, id).agentUsedAt; W.adv(25 * H); const out = { unread: W.k.takeoversHeld() === true, held: held(W, id), moved: profOf(W, id).agentUsedAt !== was }; W.k.shutdown(); return out; };
    const R1 = unread(K, 'requests-unread'), R0 = unread(cutE('      if (takeoversHeld()) return null;', '      if (takeoversHeld()) return true;', 'unused-unread-is-use'), 'requests-unread-red');
    if (!R1.unread || !R0.unread) ok(false, '(E) NOT FORMED: the takeover requests were not unread (red by name)', { R1, R0 });
    else ok(R1.held === 1 && !R1.moved && R0.moved, 'r15032 the takeover requests UNREAD: the browser is held (hands not known), its clock does not move — RED: taken for a use, an outage starts a whole new bound', { R1, R0 });
  }
  // (h) A RUNNING JOB's HANDLE holds it; its run ended, it does not. A LINKED hub's holder holds it. REDS: each line cut
  {
    const jobScene = (Km, tag) => { const jobs = new Map([['jb-0000e0e0', true]]), W = world(Km, tag, { jobs }), p = W.k.createProfile({ label: 'Job ' + tag }, { owner: { kind: 'instance', id: null } }), JOBH = KEY_A + '.6';
      W.k.reshapeStore((reg) => { reg.children[JOBH] = { parent: KEY_A, since: W.at(), sessionId: null, carrierLostAt: null, job: 'jb-0000e0e0' }; }); plantLease(W, p.id, JOBH);
      W.adv(25 * H); const run = held(W, p.id); jobs.set('jb-0000e0e0', false); const over = held(W, p.id); W.k.shutdown(); return { run, over }; };
    const J1 = jobScene(K, 'job'), J0 = jobScene(cutE("    if (j === 'running' || j === 'unknown') return true;", '    ;', 'unused-no-job'), 'job-red');
    ok(J1.run === 1 && J1.over === 0 && J0.run === 0, '(E) (3) a RUNNING job\'s handle holds it 25 h with no command; its run ended, it does not — RED: the job\'s line cut lets it go', { J1, J0 });
    const peer = (Km, tag) => { const W = world(Km, tag), id = planted(W, 'Linked ' + tag, { peer: { link: 'lk-0000e0e0', key: 'bk-0000e0e2', name: 'Other hub' } }); W.adv(25 * H); const n = held(W, id); W.k.shutdown(); return n; };
    const L1 = peer(K, 'peer'), L0 = peer(cutE('    if (!h || h.human || h.peer) return true;', '    if (!h || h.human) return true;', 'unused-no-peer'), 'peer-red');
    ok(L1 === 1 && L0 === 0, 'r15006 a LINKED hub\'s holder holds it (its commands are not this keeper\'s to see) — RED: the line cut lets it go', { cure: L1, red: L0 });
  }
  // (i) A COMMAND IN FLIGHT: held while its conversation's turn runs, or is NOT KNOWN (a terminal conversation), for one more bound and no
  // longer (a killed CLI never ends its command: held for days, a reader's find; r15083: whatever the turn); not when idle. ITS END closes
  // it — and is a use of its own. The keeper's OWN audit lines are nobody's use. REDS: each cut
  {
    const flight = (Km, tag) => { const W = world(Km, tag), id = planted(W, 'Flight ' + tag), out = {};
      out.started = resolve(W); W.turn = 'running'; W.adv(25 * H); out.busy = held(W, id); W.turn = 'idle'; out.idle = held(W, id);
      W.turn = null; out.unknown = held(W, id); W.adv(24 * H); out.unknownLong = held(W, id); W.turn = 'running'; out.busyLong = held(W, id);
      W.k.shutdown(); return out; };
    const N1 = flight(K, 'flight'), N0 = flight(cutE('    if (opened === undefined) return false;', '    return false;', 'unused-no-flight'), 'flight-red'), NC = flight(cutE('    return t - opened < 2 * unusedStopMs();', '    return true;', 'unused-no-cap'), 'flight-cap-red');
    const NB = flight(cutE('    return t - opened < 2 * unusedStopMs();', '    return !!turn || t - opened < 2 * unusedStopMs();', 'unused-busy-no-cap'), 'flight-busy-red');   // stale-pins: kept — the red copy's text IS the earlier line's, put back on purpose
    ok(N1.started && N1.busy === 1 && N1.idle === 0, 'r15006 a COMMAND IN FLIGHT holds it while its conversation\'s turn runs, not when idle', N1);
    ok(N1.unknown === 1 && N1.unknownLong === 0 && N1.busyLong === 0, 'r15032 + r15083 one more bound and no longer (25 h held, 49 h let go), its turn not known OR running — a command whose CLI was killed holds it for days no more', N1);
    ok(N0.busy === 0 && NC.unknownLong === 1 && NB.unknownLong === 0 && NB.busyLong === 1, 'REDS: the in-flight line cut sees no running command; the cap cut holds the killed one for ever; the cap on a turn not known alone holds it as long as the conversation is busy', { N0, NC, NB });
    const end = (Km, tag, verb) => { const W = world(Km, tag), id = planted(W, 'End ' + tag); resolve(W); W.turn = 'running'; W.adv(20 * H); ended(W, id, KEY_A, verb); W.adv(10 * H); const after = held(W, id); W.adv(15 * H); const over = held(W, id); W.k.shutdown(); return { after, over }; };
    const E1 = end(K, 'end', 'snapshot'), EO = end(K, 'end-own', 'lease-unread-bound');
    const E0 = end(cutE('{ try { ensureLoaded(); if (!heldReg) noteAgentUse(profileId, browserKey, { open: false }); } catch', '{ try { } catch', 'unused-no-end'), 'end-red', 'snapshot'), EX = end(cutE("!/^lease-/.test(String(Array.isArray(verb) ? verb[0] : verb))", 'true', 'unused-own-lines'), 'end-own-red', 'lease-unread-bound');
    ok(E1.after === 1 && E1.over === 0, 'r15032 a command\'s END is a use and closes its mark: held 10 h after it, let go 25 h after it though the turn still runs', E1);
    ok(E0.over === 1, 'RED: the end not read — the closed command holds the browser on', E0);
    ok(EO.over === 1 && EX.over === 0, 'r15032 the keeper\'s OWN line (a Task Groups outage) neither closes a running command nor counts as a use — RED: taken for an agent\'s, it ends the mark and the browser under it', { cure: EO, red: EX });
  }
  // (j) A START and a `size` are uses (C3, C4); A HEAL IS NOT (a reader's find): the keeper's own relaunch keeps the clock the browser had. REDS
  {
    const uses = async (Km, tag) => { const W = world(Km, tag), id = planted(W, 'Uses ' + tag), out = {};
      const run = (o) => W.k.reshapeStore((reg) => { reg.browsers[id] = { profileId: id, state: 'ready', ...o }; });
      W.adv(25 * H); run({ startedAt: W.at() }); out.start = held(W, id);
      W.adv(25 * H); const t = W.at(); W.k.reshapeStore((reg) => { reg.profiles.find((x) => x.id === id).lastUsedAt = t; }); run({ startedAt: t, healedClock: { at: t - 26 * H, startedAt: t, lastUsedAt: t } }); out.heal = held(W, id);
      W.k.reshapeStore((reg) => { reg.profiles.find((x) => x.id === id).lastUsedAt = t + 1; }); out.healThenUse = held(W, id);
      W.adv(25 * H); out.beforeSize = held(W, id); W.k.reshapeStore((reg) => { delete reg.browsers[id]; });
      try { await W.k.setViewportFor({ ok: true, kind: 'profile', profileId: id, browserKey: KEY_A }, { width: 1280, height: 800 }); } catch { } out.fit = held(W, id);   // a live view's own fit of the page to its pane
      const br = require('../src/server/browser-stream.js').create({ keeper: W.k, activeSessions: new Map([['sess-a', { _browserKey: KEY_A }]]), requestAuthed: () => true, log: quiet, now: W.at });   // the REAL bridge: the one door of an explicit size
      try { const s = await br.setFixed({ sessionId: 'sess-a', profileRef: 'held', fixed: { w: 1280, h: 800 }, by: 'agent', facts: { taskIds: [], conversationKeys: [KEY_A] } }); out.sized = !!s && s.ok === true; } catch { out.sized = false; } finally { br.shutdown(); }
      out.size = held(W, id); W.k.shutdown(); return out; };
    const S1 = await uses(K, 'uses'), SS = await uses(cutE('    if (!(healed && Number(healed.startedAt) === started)) at = Math.max(at, started);', '    ;', 'unused-start-no-use'), 'uses-start-red');
    const SH = await uses(cutE('typeof rec.healedClock === \'object\' ? rec.healedClock : null;', 'typeof rec.healedClock === \'object\' ? null : null;', 'unused-heal-is-use'), 'uses-heal-red'), SZ = await uses(cutE('  function noteSizeSet(profileId, bk) { ensureLoaded(); if (!heldReg) noteAgentUse(profileId, bk); }', '  function noteSizeSet() { }', 'unused-size-no-use'), 'uses-size-red');
    const NOPROF = "      if (!p) return { ok: false, code: 'not-found', error: `no profile ${target.profileId}` };", SF = await uses(cutE(NOPROF, NOPROF + "\n      noteAgentUse(p.id, target.browserKey || '');", 'unused-fit-is-use'), 'uses-fit-red');   // stale-pins: kept — the red copy's text IS the earlier line's, put back on purpose
    if (!S1.sized || !SZ.sized) ok(false, 'r15083 NOT FORMED: the explicit size was not taken by the bridge (red by name)', { S1, SZ });
    ok(S1.start === 1 && S1.beforeSize === 0 && S1.size === 1, 'r15006 C3 + C4 a START (a person\'s Restart past the bound) and an agent\'s `size` (the real bridge\'s door) are uses: held at the next look', S1);
    ok(S1.fit === 0 && SF.fit === 1, 'r15083 a live view\'s OWN FIT of the page to its pane is no use — RED: counted (the earlier line), a view that opens, resizes or reconnects starts a whole new bound', { cure: S1.fit, red: SF.fit });
    ok(S1.heal === 0 && S1.healThenUse === 1, 'r15032 THE KEEPER\'s OWN RELAUNCH is no use: the healed run keeps the clock it had; any use after it counts', S1);
    ok(SS.start === 0 && SH.heal === 1 && SZ.size === 0, 'REDS: the start\'s count cut, the heal counted as a use, the size\'s stamp cut', { start: SS.start, heal: SH.heal, size: SZ.size });
    ok(ksrcE.split("{ why: 'heal' }").length === 2 && ksrcE.split('startHealing(').length === 5, 'r15032 every heal of the keeper goes through startHealing (the one `start` with why heal, its two callers and the suite\'s seam — source pin)');
  }
  // (k) NOT IN IT: a conversation's own UNNAMED browser, and an EXTERNAL one; a PAIRED machine's named one IS covered (C6). REDS: each taken too
  {
    const width = (Km, tag) => { const W = world(Km, tag), KEY_E = 'bk-0000e0e1', eph = 'bp-0000e0f1', pe = planted(W, 'External ' + tag), pp = planted(W, 'Paired ' + tag);
      W.k.reshapeStore((reg) => { reg.profiles.push(B.newProfileRecord({ id: eph, label: 'Own', ephemeral: true, owner: { kind: 'conversation', id: KEY_E }, now: W.at() })); reg.browsers[pe] = { profileId: pe, state: 'ready', external: true, startedAt: W.at() }; reg.browsers[pp] = { profileId: pp, state: 'ready', hostId: 'host-paired', startedAt: W.at() }; });
      plantLease(W, eph, KEY_E, { alias: 'ephemeral' }); W.adv(25 * H); const out = { eph: held(W, eph), external: held(W, pe), paired: held(W, pp) };
      W.k.reshapeStore((reg) => { reg.browsers = {}; }); W.k.shutdown(); return out; };
    const X1 = width(K, 'width'), XP = width(cutE('    if (!p || isEph(p)) return { unused: false };', '    if (!p) return { unused: false };', 'unused-eph-too'), 'width-eph-red'), XE = width(cutE('    if (rec && rec.external) return { unused: false };', '    ;', 'unused-external-too'), 'width-ext-red');
    ok(X1.eph === 1 && X1.external === 1 && X1.paired === 0, 'r15006 C6 THE WIDTH: a conversation\'s own unnamed browser and an EXTERNAL one are untouched; a PAIRED machine\'s named browser is covered', X1);
    ok(XP.eph === 0 && XE.external === 0, 'REDS: unnamed taken too (its state would not survive the stop); external taken too (its «stop» would only release a forward)', { XP, XE });
  }
  // (k2) A PAIRED machine's browser: the tick asks ITS machine to stop it, and the record says the rule's sentence too (the remote line). RED
  {
    const paired = async (Km, tag) => { const asked = [], none = async () => { throw new Error('none'); };
      const W = world(Km, tag, { access: { call: async (h, act) => { asked.push(`${h} ${act}`); return { ok: true }; }, hostKnown: () => true, forwardCdp: none, closeForward() { }, forwards: () => [] } }), id = planted(W, 'Paired stop ' + tag);
      W.k.reshapeStore((reg) => { reg.browsers[id] = { profileId: id, state: 'ready', hostId: 'host-paired', startedAt: W.at() }; });
      W.adv(25 * H); await W.k.tick(); const off = await stopped(W, id), out = { off, asked, why: recOf(W, id).lastError || null, kept: !!leaseOf(W, id) }; W.k.shutdown(); return out; };
    const [P1, P0] = await Promise.all([paired(K, 'paired'), paired(K_OLDWORDS, 'paired-red')]);
    ok(P1.off && P1.asked.includes('host-paired stop') && says(P1.why, 25, 24) && P1.kept, 'r15083 a PAIRED machine\'s browser unused 25 h: its machine is asked to stop it, the record says the rule\'s own sentence, the lease stays', P1);
    ok(P0.off && /with no lease \(idle timeout\)/.test(String(P0.why)), 'RED: the release\'s sentence on the remote line says «with no lease (idle timeout)» while the lease stands', P0);
  }
  // (k3) 主开发 r15362: A PAIRED MACHINE THAT GIVES NO ANSWER to this rule's stop: the record STAYS LIVE (its forward too) and a later tick
  // asks again, ten minutes apart, said once; the machine back, it is stopped with the rule's sentence. What the machine ANSWERS, and a
  // machine no longer paired (nobody left to ask), end the record as before. RED: «stopped» written on a silence asks once and never again.
  // Three finds of a reader, each with its red (one copy, three places): the pace (an ask of an ssh machine that is away starts a connect
  // ladder of minutes); a person's Stop pressed while an ask is out is never swallowed; a browser USED AGAIN after a silence is asked of its
  // machine, and one gone there (the stop's answer lost, a restart) ends by the one stop road, so the next command opens it. A second
  // reader's three (one more copy): «not running» is believed only from an answer its browser tool gave about this browser (it names its socket folder); a
  // daemon left there with no browser is gone too; with NO use since the silence nothing is asked (the rule turned off meanwhile)
  // 主开发 r15391 (one more copy): the MANAGER's stop is never joined to the rule's ask (its law: a machine that cannot be asked moves nothing);
  // a joined stop's entry ends with that ask; a machine whose socket folder cannot be used ran nothing: a silence; the ask's journal line is
  // said once a silence, by the code, and never says «not answered» of a machine that answered
  {
    const M = 60e3, no = (code, words = 'no answer') => { throw Object.assign(new Error(words), { code }); }, turn = () => new Promise((r) => setImmediate(r));
    // a named profile's browser on a paired machine, 25 h unused; `answer(act)` = what its machine does with an ask
    const paired = (Km, tag, answer, close = () => { }) => { const asked = [], closed = [], none = async () => { throw new Error('none'); };
      const W = world(Km, tag, { access: { call: async (h, act) => { asked.push(act); return answer(act); }, hostKnown: () => true, forwardCdp: none, closeForward(x) { closed.push(x); close(); }, forwards: () => [] } }), id = planted(W, 'Paired ' + tag);
      const unused = () => { W.k.reshapeStore((reg) => { reg.browsers[id] = { profileId: id, state: 'ready', hostId: 'host-paired', startedAt: W.at(), forward: { remotePort: 9222, localPort: 9223 }, socketDir: 'its-folder' }; }); W.adv(25 * H); };
      unused();
      const count = (act) => asked.filter((a) => a === act).length, over = () => until(() => listed(W, id) || recOf(W, id).state === 'stopped', 30000);   // the ask is over: the record is back on the rows, or stopped
      const look = async () => { await W.k.tick(); const settled = await over(); await turn(); return { settled, stops: count('stop'), looks: count('status'), state: recOf(W, id).state, closed: closed.length }; };
      return { W, id, count, over, look, unused, why: () => recOf(W, id).lastError || null }; };
    const away = async (Km, tag, code) => { let up = false; const P = paired(Km, tag, () => (up ? { ok: true } : no(code))), out = { first: await P.look(), same: await P.look() };
      P.W.adv(11 * M); out.later = await P.look(); up = true; P.W.adv(11 * M); out.back = await P.look();
      out.said = P.W.lines.filter((l) => l.includes('gave no answer to its stop')).length; out.why = P.why(); out.kept = !!leaseOf(P.W, P.id); P.W.k.shutdown(); return out; };
    // somebody else's stop pressed while the rule's ask is out (its ask hangs until `free`); `says` = what the machine answers each ask with, the last
    // one from then on (null = done). A paired machine's stop in flight is waited for by the one that joins it, so the press is read after `free`
    const pressed = async (Km, tag, why = 'user', says = ['host_unavailable']) => { let free, n = 0; const out = new Promise((r) => { free = r; }), P = paired(Km, tag, async () => { const c = says[Math.min(n++, says.length - 1)]; await out; if (c) no(c); return { ok: true }; });
      await P.W.k.tick(); const formed = await until(() => P.count('stop') === 1, 30000), press = P.W.k.stop(P.id, { why }).then((v) => v.state, (e) => e.code); let early = false; press.then(() => { early = true; }); for (let i = 0; i < 9; i++) await turn();
      const joined = P.count('stop') === 1, before = early; free(); const told = await press, settled = await P.over(), got = { formed: formed && joined, told, before, settled, stops: P.count('stop'), looks: P.count('status'), state: recOf(P.W, P.id).state, why: P.why(), by: recOf(P.W, P.id).stoppedBy || null };
      if (got.state === 'stopped') { P.unused(); got.later = await P.look(); }   // …opened again, unused again, its machine silent again: nobody pressed anything this time
      P.W.k.shutdown(); return got; };
    const GONE = { ok: true, active: false, pid: null, socketDir: 'its-folder' }, RUNS = { ok: true, active: true, pid: 7, socketDir: 'its-folder', daemon: { pid: 7, chrome: true } }, ALONE = { ...RUNS, daemon: { pid: 7, chrome: false } }, MUTE_CLI = { ...GONE, socketDir: null }, ELSEWHERE = { ...GONE, socketDir: 'another-folder' };
    // a silence, then a use (or none, the rule turned off instead), the machine back with `st` as its status; two looks, two minutes apart
    const told = (P) => P.W.lines.filter((l) => /not answered \(|could not be ended here/.test(l));
    const again = async (Km, tag, st, use = true, close = undefined, says = []) => { let up = false, n = 0; const P = paired(Km, tag, (act) => (!up ? no('host_unavailable') : act === 'status' ? st : says[n++] ? no(says[n - 1]) : { ok: true }), close), first = await P.look(); P.W.adv(1);   // the use comes after the ask, by the clock
      if (use) ended(P.W, P.id); else P.W.setE['browser.unusedStopHours'] = 0; up = true;
      const on = async (m) => { P.W.adv(m * M); await P.W.k.tick(); await turn(); return P.look(); };   // the ask is its own flight: its answer is in before the look
      const got = { first, used: await on(2), next: await on(2), late: await on(11), why: P.why(), kept: !!leaseOf(P.W, P.id), told: told(P) }; P.W.k.shutdown(); return got; };
    // a silence, then two uses two minutes apart, its machine refusing each ask with a code and a message of its own
    const refused = async (Km, tag) => { let up = false; const P = paired(Km, tag, () => (up ? no('unsupported-host', 'WORDS-OF-IT') : no('host_unavailable'))); await P.look(); up = true;
      for (let i = 0; i < 2; i++) { P.W.adv(1); ended(P.W, P.id); P.W.adv(2 * M); await P.W.k.tick(); await turn(); }
      const got = { looks: P.count('status'), state: recOf(P.W, P.id).state, told: told(P) }; P.W.k.shutdown(); return got; };
    const K_ONCE = cutE('silent = !!unused && machineSilent(e); }', 'silent = false; }', 'unused-silence-is-stopped');
    const K_LOOSE = MUTE.load('src/server/browser-keeper.js', [['uf ? !askedWithin(rec.profileId, now(), UNUSED_AGAIN_MS) : idle.expired', 'uf ? true : idle.expired', 'no pace'], ['if (silent && !stopJoined.has(profileId)) {', 'if (silent) {', 'a stop swallowed'],
      ['      if (!uf && unusedUnanswered.has(rec.profileId)) ', '      if (false) ', 'never looked at again']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-silence-loose');
    const K_TRUST = MUTE.load('src/server/browser-keeper.js', [['if (!st || !(st.active || (st.socketDir && (!rec.socketDir || String(st.socketDir) === String(rec.socketDir))))) return;', '', 'any answer believed'], ['if (st.active && !(st.daemon && st.daemon.chrome === false)) {', 'if (st.active) {', 'a daemon alone is a browser'],
      ['if (!(used > m.silent) || askedWithin(', 'if (askedWithin(', 'asked with no use']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-silence-trust');
    const K_JOIN = MUTE.load('src/server/browser-keeper.js', [["if (why !== 'manager') stopJoined.set(profileId, why);", 'stopJoined.set(profileId, why);', 'the manager joined'], ['stopping.delete(profileId); stopJoined.delete(profileId); landed(broke);', 'stopping.delete(profileId); landed(broke);', 'a joined stop kept'],
      [" || e.code === 'socket_dir_unavailable'", '', 'a folder not to be used is an answer'], ['if (!machineSilent(err) && !m.said) {', 'if (!machineSilent(err)) {', 'said at every ask'], ["and not answered (${(err && (err.code || err.name)) || 'an error'})", 'and not answered (${err && err.message})', 'its message'],
      ['}, (err) => { log.warn?.(`[browser] ${id}: its browser is gone on its machine', '}, (err) => { throw err; log.warn?.(`[browser] ${id}: its browser is gone on its machine', 'an answer told as none']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-silence-join');
    const [A1, AD, AF, AS, AG, A0, AP, AFR] = await Promise.all([away(K, 'away', 'host_unavailable'), away(K, 'away-old-agent', 'host_needs_daemon'), away(K, 'away-no-folder', 'socket_dir_unavailable'), away(K, 'away-said-no', 'stop_failed'), away(K, 'away-unpaired', 'unsupported-host'), away(K_ONCE, 'away-red', 'host_unavailable'), away(K_LOOSE, 'away-pace-red', 'host_unavailable'), away(K_JOIN, 'away-no-folder-red', 'socket_dir_unavailable')]);
    const still = (x, n) => x.settled && x.state === 'ready' && x.stops === n && x.closed === 0;
    ok([A1, AD, AF].every((x) => still(x.first, 1) && still(x.same, 1) && still(x.later, 2)) && A1.said === 1 && A1.kept, 'r15362 a PAIRED machine that gives no answer to this rule\'s stop: the record stays live, its forward and lease stand, a tick eleven minutes on asks again, said once in the journal', { A1, AD, AF });
    ok(AFR.first.state === 'stopped' && AFR.back.stops === 1, 'RED r15391: a machine whose socket folder cannot be used read as an answer — «stopped» over a stop it never ran', AFR);
    ok(A1.back.settled && A1.back.stops === 3 && A1.back.state === 'stopped' && A1.back.closed === 1 && says(A1.why, 25, 24), 'r15362 …the machine back, the next ask stops it: the record says the rule\'s own sentence', A1);
    ok([AS, AG].every((x) => x.first.settled && x.first.state === 'stopped' && x.back.stops === 1), 'r15362 a machine that ANSWERED its stop failed, and one no longer paired: the record ends as before', { AS, AG });
    ok(A0.first.state === 'stopped' && A0.back.stops === 1, 'RED r15362: «stopped» written on a silence — the machine is asked once and never again, the browser runs on there', A0);
    ok(AP.same.stops === 2, 'RED: no pace — the very next tick asks a silent machine again', AP);
    const [S1, S0, G1, GA, G0] = await Promise.all([pressed(K, 'pressed'), pressed(K_LOOSE, 'pressed-red'), again(K, 'again-gone', GONE), again(K, 'again-runs', RUNS), again(K_LOOSE, 'again-red', GONE)]);
    const [GD, GM, GE, GN, RD, RM, RE, RN] = await Promise.all([again(K, 'again-alone', ALONE), again(K, 'again-mute', MUTE_CLI), again(K, 'again-elsewhere', ELSEWHERE), again(K, 'again-no-use', GONE, false), again(K_TRUST, 'again-alone-red', ALONE), again(K_TRUST, 'again-mute-red', MUTE_CLI), again(K_TRUST, 'again-elsewhere-red', ELSEWHERE), again(K_TRUST, 'again-no-use-red', GONE, false)]);
    if (!S1.formed || !S0.formed) ok(false, 'NOT FORMED: the rule\'s ask never went out (red by name)', { S1, S0 });
    else ok(S1.settled && S1.stops === 1 && S1.state === 'stopped' && S1.by === 'user' && /^host-paired could not be asked to stop it/.test(String(S1.why)) && S0.settled && S0.state === 'ready', 'a person\'s Stop pressed while the rule\'s ask is out is THEIRS: no answer, and the record ends as a person\'s stop always did, in the person\'s name, saying the browser may still run — RED: swallowed, the browser stays on the rows', { S1, S0 });
    const boom = () => { throw Object.assign(new Error('WORDS-OF-IT'), { code: 'EBOOM' }); };
    const [SM, SMR, SJR, Q1, QR, B1, BR] = await Promise.all([pressed(K, 'pressed-manager', 'manager'), pressed(K_JOIN, 'pressed-manager-red', 'manager'), pressed(K_JOIN, 'pressed-kept-red'), refused(K, 'refused'), refused(K_JOIN, 'refused-red'), again(K, 'again-boom', GONE, true, boom), again(K_JOIN, 'again-boom-red', GONE, true, boom)]);
    if (![SM, SMR, SJR].every((x) => x.formed)) ok(false, 'NOT FORMED: the rule\'s ask never went out (red by name)', { SM, SMR, SJR });
    else {
      ok(SM.settled && SM.stops === 1 && SM.state === 'ready' && SM.by === null && SM.why === null && SMR.state === 'stopped' && SMR.by === 'manager' && /^manager; /.test(String(SMR.why)), 'r15391 the MANAGER\'s stop asked while the rule\'s ask is out is not joined: no answer, and nothing moves — RED: joined, the record is written stopped in the manager\'s name, its raw word in the error', { SM, SMR });
      ok(!!S1.later && S1.later.stops === 2 && S1.later.state === 'ready' && !!SJR.later && SJR.later.state === 'stopped', 'r15391 a joined stop ends with the ask it joined: opened again and unused again, a silence keeps the record live — RED: its entry kept, the next silence is taken for a person\'s stop', { S1, SJR });
    }
    ok(Q1.looks === 2 && Q1.state === 'ready' && Q1.told.length === 1 && Q1.told[0].includes('(unsupported-host)') && !Q1.told[0].includes('WORDS-OF-IT') && QR.told.length === 2 && QR.told.every((l) => l.includes('WORDS-OF-IT')), 'r15391 the ask after a silence refused twice: said once in the journal, by its code, never its message — RED: at every ask, in the message\'s words', { Q1, QR });
    ok(B1.used.looks === 1 && B1.told.length === 1 && /could not be ended here \(EBOOM\)/.test(B1.told[0]) && BR.told.length === 1 && /not answered \(/.test(BR.told[0]), 'r15391 the machine answered and the record\'s end threw here: the line says that — RED: «not answered» of a machine that answered', { B1, BR });
    ok(G1.first.state === 'ready' && G1.used.looks === 1 && G1.used.stops === 2 && G1.used.state === 'stopped' && G1.used.closed === 1 && G1.why === 'host-paired reports its browser gone' && G1.kept, 'USED AGAIN after a silence: its machine is asked, its browser gone there ⇒ the one stop road ends the record and says so, the lease stays, the next command opens it', G1);
    ok(GA.used.looks === 1 && GA.used.state === 'ready' && GA.late.looks === 1 && GA.late.closed === 0 && GA.late.stops === 1, '…its browser running there ⇒ nothing moves, and it is asked once', GA);
    ok(GD.used.state === 'stopped' && GD.used.stops === 2 && RD.used.state === 'ready' && RD.late.looks === 1, '…a daemon left there with no browser is a browser gone, and its stop is asked — RED: read as running, the record stands live over it for good', { GD, RD });
    ok([GM, GE].every((x) => x.used.looks === 1 && x.next.looks === 1 && x.late.looks === 2 && x.late.state === 'ready' && x.late.stops === 1) && [RM, RE].every((x) => x.used.state === 'stopped'), '…its browser tool gave no answer there, or one about another folder than this browser\'s ⇒ nothing is known: the record stays, asked again at the stop\'s own pace — RED: read as gone, a running browser is stopped under its agent', { GM, GE, RM, RE });
    ok(GN.late.looks === 0 && GN.late.state === 'ready' && RN.late.looks === 1, '…NO use since the silence (the rule turned off): nothing is asked — RED: asked with nobody there', { GN, RN });
    ok(G0.used.looks === 0 && G0.next.state === 'ready', 'RED: never looked at again — the record stands live over a browser that is gone', G0);
    // 主开发 r15851 (row B-456e's join): A STOP ITS MACHINE REFUSED BY NAME (another act on that profile is on its way there) is a word from the
    // machine: never a silence, never «stopped». The record stays live and says nothing of a stop, and the next ask waits fifteen settles (a
    // minute) for this end as for the idle one. `before`: that machine had been silent first, and what is not known since then stays not known
    const refusals = (P, id) => P.W.lines.filter((l) => l.includes(`${id}: its `) && l.includes('was refused by its machine ('));   // 主开发 r15909 (d): the tick's one line a profile
    const byName = async (Km, tag, before = null, code = 'profile_busy') => { let say = before || code; const P = paired(Km, tag, (act) => (act === 'status' ? RUNS : say ? no(say, 'REFUSED-THERE') : { ok: true })), out = { first: await P.look() };
      if (before) { say = code; P.W.adv(11 * M); out.then = await P.look(); }
      out.same = await P.look(); P.W.adv(20e3); out.soon = await P.look(); P.W.adv(41e3); out.minute = await P.look();
      out.why = P.why(); out.by = recOf(P.W, P.id).stoppedBy || null; out.quiet = P.W.lines.filter((l) => l.includes('gave no answer to its stop')).length; out.kept = !!leaseOf(P.W, P.id); out.no = refusals(P, P.id);
      P.W.adv(1); ended(P.W, P.id); P.W.adv(2 * M); await P.W.k.tick(); await turn(); out.used = await P.look();   // an agent uses it: only a silence before this is looked at again
      P.unused(); say = null; out.back = await P.look(); out.end = P.why(); P.W.k.shutdown(); return out; };
    const K_REFUSED = "            else if (!facts && e && STOP_REFUSED.includes(e.code)) throw refusedThere(e);\n";
    const K_HASTY = cutE('const id = rec.profileId; if (idleRefusedAt.has(id) &&', 'const id = rec.profileId; if (!uf && idleRefusedAt.has(id) &&', 'unused-refused-no-wait'), K_ASDONE = cutE(K_REFUSED, '', 'unused-refused-is-stopped');
    const K_ASMUTE = MUTE.load('src/server/browser-keeper.js', [[K_REFUSED, '', 'a refusal read as the others'], ["const machineSilent = (e) => !!e && (", "const machineSilent = (e) => !!e && (e.code === 'profile_busy' || ", 'a refusal is a silence']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-refused-is-silence');
    const [N1, NB, NH, ND, NM] = await Promise.all([byName(K, 'by-name'), byName(K, 'by-name-after-silence', 'host_unavailable'), byName(K_HASTY, 'by-name-hasty-red'), byName(K_ASDONE, 'by-name-stopped-red'), byName(K_ASMUTE, 'by-name-silence-red')]);
    const quietLive = (x) => x.state === 'ready' && x.settled && x.closed === 0;
    ok([N1.first, N1.same, N1.soon, N1.minute].every(quietLive) && [N1.first, N1.same, N1.soon, N1.minute].map((x) => x.stops).join() === '1,1,1,2', 'r15851 a stop of the unused rule that its machine REFUSED BY NAME: the record stays live with its forward, asked again after a minute, never at the next tick', N1);
    ok(N1.why === null && N1.by === null && N1.quiet === 0 && N1.kept && N1.used.looks === 0, 'r15851 …nothing says that it was stopped, nor that its machine was silent: no sentence on the record, no line of a silence, the lease stays, and a use after it asks nothing', N1);
    ok(N1.back.stops === 3 && N1.back.state === 'stopped' && says(N1.end, 25, 24), 'r15851 …let through at a later ask, the record says the rule\'s own sentence', N1);
    ok(NB.first.stops === 1 && NB.then.stops === 2 && NB.then.state === 'ready' && NB.same.stops === 2 && NB.minute.stops === 3 && NB.quiet === 1 && NB.used.looks === 1, 'r15851 …after a silence: the refusal does not say whether that earlier stop was carried out, so a use since is still looked at, once', NB);
    ok(NH.first.stops === 1 && NH.same.stops === 2 && NH.soon.stops === 3, 'RED r15851 (the wait for the idle end alone): the unused rule asks a machine that said no at every tick', NH);
    ok(ND.first.state === 'stopped' && says(ND.why, 25, 24) && ND.minute.stops === 1, 'RED r15851 (a refusal read as «could not be asked»): «stopped by itself» over a browser that runs on, and nobody asks again', ND);
    ok(NM.first.state === 'ready' && NM.quiet === 1 && NM.minute.stops === 1 && NM.used.looks === 1, 'RED r15851 (a refusal read as a silence): its machine is said to have given no answer, and is asked ten minutes later', NM);
    // 主开发 r15909 (f): ALL THREE CODES of such a refusal, at BOTH ends of the tick (the unused rule's, and the idle clock's over a browser nobody holds)
    const K_SHORT = cutE("const STOP_REFUSED = Object.freeze(['profile_busy', 'browser_unread', 'hub_unnamed']);", "const STOP_REFUSED = Object.freeze(['profile_busy']);", 'refused-list-shorter');
    const K_CHATTY = cutE('if ((idleRefusedAt.get(id) || {}).code !== e.code) log.log?.(', 'log.log?.(', 'refused-said-at-every-ask');
    const K_SPEAKS = cutE('it runs on, asked again later`);', 'it runs on, asked again later: ${e.message}`);', 'refused-with-its-sentence'), K_FIRSTONLY = cutE('if ((idleRefusedAt.get(id) || {}).code !== e.code) log', 'if (!idleRefusedAt.has(id)) log', 'refused-first-name-only'), K_KEEPS = cutE("        idleRefusedAt.delete(profileId);   // 主开发 r15943 (d): a stop went through, whoever asked it\n", '', 'refused-mark-outlives-a-stop');
    const oneEnd = async (Km, tag, code, idle) => { let say = code; const P = paired(Km, tag, () => (say ? no(say, 'REFUSED-THERE') : { ok: true }));
      if (idle) P.W.k.reshapeStore((reg) => { reg.leases = reg.leases.filter((l) => l.profileId !== P.id); });
      const out = { first: await P.look(), same: await P.look() }; P.W.adv(61e3); out.minute = await P.look(); out.why = P.why(); out.by = recOf(P.W, P.id).stoppedBy || null; out.no = refusals(P, P.id);
      say = null; P.W.adv(61e3); out.back = await P.look(); out.end = P.why(); P.W.k.shutdown(); return { code, idle, ...out }; };
    const ENDS = ['profile_busy', 'browser_unread', 'hub_unnamed'].flatMap((code) => [[code, false], [code, true]]);
    const [E1, E0, EC] = await Promise.all([Promise.all(ENDS.map(([c, i]) => oneEnd(K, `end-${c}-${i ? 'idle' : 'unused'}`, c, i))), Promise.all(ENDS.map(([c, i]) => oneEnd(K_SHORT, `end-${c}-${i ? 'idle' : 'unused'}-red`, c, i))), oneEnd(K_CHATTY, 'end-said-red', 'profile_busy', false)]);
    const refusedRight = (x) => quietLive(x.first) && quietLive(x.same) && quietLive(x.minute) && [x.first, x.same, x.minute].map((y) => y.stops).join() === '1,1,2' && x.why === null && x.by === null && x.back.state === 'stopped' && x.back.stops === 3 && (x.idle ? /with no lease \(idle timeout\)/.test(String(x.end)) : says(x.end, 25, 24));
    ok(E1.length === 6 && E1.every(refusedRight), 'r15909 each of the three names of a refused stop, at both ends of the tick: the record stays live and says nothing of a stop, asked again after a minute, ended by that end\'s own sentence once it is let through', E1);
    ok(E0.every((x) => refusedRight(x) === (x.code === 'profile_busy')) && E0.filter((x) => x.code !== 'profile_busy').every((x) => x.first.state === 'stopped'), 'RED (a shorter list): the two codes that left it are read as «could not be asked», and the record says stopped over a browser that runs on', E0);
    ok(E1.every((x) => x.no.length === 1 && x.no[0].includes(`(${x.code})`) && x.no[0].includes(x.idle ? 'its idle stop was' : 'its stop as unused was')) && N1.no.length === 1 && EC.no.length === 2, 'r15909 (d) the journal says such a refusal once a profile, by its code and by which end asked — RED: at every ask', { said: E1.map((x) => x.no), red: EC.no });
    // 主开发 r15943: THE LINE ENDS BEFORE THE REFUSAL'S OWN SENTENCE (it can carry the name a person gave the profile); another name of refusal is a line of its own; a person's Stop that goes through ends the spell
    const nameBy = async (Km, tag) => { let say = 'profile_busy'; const P = paired(Km, tag, (act) => (act === 'status' ? RUNS : say ? no(say, 'REFUSED-THERE') : { ok: true })), n = () => refusals(P, P.id).length, out = {};
      await P.look(); out.first = n(); say = 'browser_unread'; P.W.adv(61e3); await P.look(); out.other = n(); P.W.adv(61e3); await P.look(); out.same = n();
      say = null; out.stop = await P.W.k.stop(P.id, { why: 'user' }).then((v) => v.state, (e) => e.code); say = 'browser_unread'; P.unused(); await P.look(); out.after = n(); out.lines = refusals(P, P.id); P.W.k.shutdown(); return out; };
    const [W1, WS, WF, WK] = await Promise.all([nameBy(K, 'names'), nameBy(K_SPEAKS, 'names-speaks-red'), nameBy(K_FIRSTONLY, 'names-first-red'), nameBy(K_KEEPS, 'names-keeps-red')]), counts = (x) => [x.first, x.other, x.same, x.stop, x.after].join();
    ok(counts(W1) === '1,2,2,stopped,3' && W1.lines.every((l) => l.endsWith('it runs on, asked again later')) && [...E1, N1].every((x) => x.no.every((l) => !l.includes('REFUSED-THERE'))), 'r15943 the tick\'s line: one for each name of refusal, a new one after a person\'s Stop went through, and never the refusal\'s own sentence', W1);
    ok(WS.lines.length === 3 && WS.lines.every((l) => l.includes('REFUSED-THERE')), 'RED (its sentence said too): what the refusal carries stands in the journal', WS);
    ok(counts(WF) === '1,1,1,stopped,2' && counts(WK) === '1,2,2,stopped,2', 'RED (the first name alone; the mark kept over a Stop): the second refusal, or the one after the Stop, leaves no line', { WF, WK });
    // …A PERSON's STOP THAT JOINED AN ASK REFUSED BY NAME asks in its own name (r15362: never swallowed): the machine's answer is the press's, whichever it is
    const K_SWALLOW = cutE('        if (broke) return await stop(profileId, { why, unused, act });\n', '', 'joined-refusal-swallowed'), K_NOABS = cutE('Math.abs(now() - idleRefusedAt.get(id).at) < 15', 'now() - idleRefusedAt.get(id).at < 15', 'refused-clock-back');
    // …ANOTHER VIBESPACE's BY NOW (`another_hub`, an answer too: nothing was closed there): the record ends with the machine's words alone, never the rule's «stopped by itself»
    const others = async (Km, tag) => { const P = paired(Km, tag, () => { throw Object.assign(new Error('WORDS-OF-IT'), { code: 'another_hub', owner: { state: 'another', name: 'desk-two', at: 5 } }); }), out = { first: await P.look() }, r = recOf(P.W, P.id);
      Object.assign(out, { why: P.why(), by: r.stoppedBy || null, whose: (r.elsewhere || {}).name || null, kept: !!leaseOf(P.W, P.id), said: P.W.lines.filter((l) => /stopped on host-paired/.test(l)).length }); P.W.adv(11 * M); out.later = await P.look(); P.W.k.shutdown(); return out; };
    const K_OWNWORDS = MUTE.load('src/server/browser-keeper.js', [["rec.stoppedBy = why === 'idle' && theirs ? 'elsewhere' : why;", 'rec.stoppedBy = why;', 'by the rule'], ["if (why === 'idle' && theirs) rec.lastError = null;", 'if (false) rec.lastError = null;', 'the rule\'s sentence']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-elsewhere-own-words');
    // …the clock set back half an hour after a refusal: asked again at once, never half an hour late
    const setBack = async (Km, tag) => { const P = paired(Km, tag, () => no('profile_busy')), out = { first: await P.look() }; P.W.adv(-30 * M); out.back = await P.look(); P.W.k.shutdown(); return out; };
    // …AND THE LOOK AFTER A SILENCE meets the same two: a press or a removal on its way there (`moving`), another's browser there, a stop refused by name
    const MOVES = { ...GONE, moving: true }, OTHERS = { ...RUNS, owner: { state: 'another', name: 'desk-two', at: 5 } };
    const K_LOOKED = MUTE.load('src/server/browser-keeper.js', [['if (st && st.moving) return;', 'if (false) return;', 'a press on its way not read'], ["if (st && st.owner && st.owner.state === 'another') { unusedUnanswered", 'if (false) { unusedUnanswered', 'whose it is not read'],
      ["      return stop(id, { why: 'gone' }).then(", "      unusedUnanswered.delete(id); return stop(id, { why: 'gone' }).then(", 'its mark gone before the answer']].reduce((s, [a, b, n]) => anchored(s, a, b, n), ksrcE), 'unused-look-loose');
    const [J1, J2, J0, T1, T0, C1, C0, LM, LO, LR, LM0, LO0, LR0] = await Promise.all([pressed(K, 'joined-refused', 'user', ['profile_busy']), pressed(K, 'joined-let-through', 'user', ['profile_busy', null]), pressed(K_SWALLOW, 'joined-refused-red', 'user', ['profile_busy']), others(K, 'others'), others(K_OWNWORDS, 'others-red'), setBack(K, 'set-back'), setBack(K_NOABS, 'set-back-red'),
      ...[[K, ''], [K_LOOKED, '-red']].flatMap(([Km, x]) => [again(Km, 'look-moving' + x, MOVES), again(Km, 'look-others' + x, OTHERS), again(Km, 'look-refused' + x, GONE, true, undefined, ['profile_busy'])])]);
    // 主开发 r15909 (f): THE MANAGER's STOP NEVER WAITS for the ask that is out; and A PERSON's STOP THAT JOINED ONE WHICH ENDED WELL asks nothing more
    const K_WAITS = cutE("const waits = why !== 'manager' && !isLocalRec(rec) && stopsIn.has(profileId)", 'const waits = !isLocalRec(rec) && stopsIn.has(profileId)', 'manager-waits'), K_TWICE = cutE('if (broke) return await stop(profileId, { why, unused, act });', 'return await stop(profileId, { why, unused, act });', 'joined-asks-twice');
    const [MW, MW0, JW, JW0] = await Promise.all([pressed(K, 'manager-never-waits', 'manager'), pressed(K_WAITS, 'manager-never-waits-red', 'manager'), pressed(K, 'joined-ended-well', 'user', [null]), pressed(K_TWICE, 'joined-ended-well-red', 'user', [null])]);
    if (![MW, MW0, JW, JW0].every((x) => x.formed)) ok(false, 'NOT FORMED: the rule\'s ask never went out, or the press went out beside it (red by name)', { MW, MW0, JW, JW0 });
    else {
      ok(MW.before === true && MW.told === 'ready' && MW.stops === 1 && MW0.before === false, 'r15909 the manager\'s stop beside an ask that is out is answered at once, before that ask ends — RED: it waits for the machine', { MW, MW0 });
      ok(JW.before === false && JW.told === 'stopped' && JW.stops === 1 && JW.looks === 0 && JW.state === 'stopped' && JW.by === 'idle' && says(JW.why, 25, 24), 'r15909 a person\'s Stop that joined the rule\'s ask, and the machine carried that ask out: the press is told «stopped», nothing more is asked, and the row says the rule\'s own sentence, which is what ended it', JW);
      ok(JW0.told === 'stopped' && JW0.looks === 1, 'RED (the joined stop asked again whatever the first one\'s end): the machine is asked once more, about a browser that is stopped (whose it is, before a stop: this one\'s agent does not say)', JW0);
    }
    // …AND A START ASKED MEANWHILE WAITS FOR THAT STOP TOO, whichever of the two was asked first: the first ask refused, the record reads ready until the second one closes the browser
    const behind = async (Km, tag, startFirst) => { let free; const order = [], held = new Promise((r) => { free = r; }), P = paired(Km, tag, async (act) => { if (act !== 'stop') no('host_unavailable'); if (P.count('stop') === 1) { await held; no('profile_busy'); } for (let i = 0; i < 3; i++) await turn(); return { ok: true }; });
      const says = (what, p) => p.then((v) => v.state, (e) => e.code).then((x) => { order.push(what); return x; }), start = () => says('start', P.W.k.start(P.id)), stop = () => says('stop', P.W.k.stop(P.id, { why: 'user' }));
      await P.W.k.tick(); const formed = await until(() => P.count('stop') === 1, 30000), first = startFirst ? start() : stop(), second = startFirst ? stop() : start(); for (let i = 0; i < 9; i++) await turn();
      const waited = !order.length; free(); const [a, b] = await Promise.all([first, second]), out = { formed: formed && waited, order: order.join(), started: startFirst ? a : b, stopped: startFirst ? b : a, stops: P.count('stop'), now: recOf(P.W, P.id).state, there: recOf(P.W, P.id).hostId || null }; P.W.k.shutdown(); return out; };
    const K_ALONE = cutE('has: (id) => stopsIn.has(id) || stopsJoined.has(id), get: (id) => stopsIn.get(id) || [...(stopsJoined.get(id) || [])][0]', 'has: (id) => stopsIn.has(id), get: (id) => stopsIn.get(id)', 'a-start-waits-for-the-first-stop-alone');
    const [BH1, BH2, BH0] = await Promise.all([behind(K, 'start-then-stop', true), behind(K, 'stop-then-start', false), behind(K_ALONE, 'start-then-stop-red', true)]), AFTER = (x) => x.formed && x.order === 'stop,start' && x.stopped === 'stopped' && x.stops === 2 && x.started === 'ready' && x.now === 'ready' && x.there === null;
    ok(AFTER(BH1) && AFTER(BH2), 'a start asked while a person\'s Stop waits for the rule\'s ask, which is refused by name: it goes on when the person\'s own ask is through, and what it calls ready is a browser of its own (here: the stand-in\'s profile names no machine), never the one that was closed; whichever was pressed first', { BH1, BH2 });
    ok(BH0.formed && BH0.order === 'start,stop' && BH0.started === 'ready' && BH0.stopped === 'stopped' && BH0.now === 'stopped' && BH0.there === 'host-paired', 'RED (it waits for the first stop alone): «ready» is said of the browser that the person\'s Stop then closes', BH0);
    if (![J1, J2, J0].every((x) => x.formed)) ok(false, 'NOT FORMED: the rule\'s ask never went out, or the person\'s Stop did not join it (red by name)', { J1, J2, J0 });
    else {
      ok(J1.told === 'profile_busy' && J1.stops === 2 && J1.state === 'ready' && J1.why === null && J1.by === null, 'r15851 a person\'s Stop that joined the rule\'s ask, and the machine refused that ask by name: the Stop asks in its own name and is told the refusal; the record stays live and says nothing of a stop', J1);
      ok(J2.told === 'stopped' && J2.stops === 2 && J2.by === 'user' && J2.why === null, '…let through this time: the browser is stopped, in the person\'s name', J2);
      ok(J0.told === 'ready' && J0.stops === 1 && J0.state === 'ready', 'RED r15851 (the refusal of the joined ask not read): the Stop is answered as done, over a browser that runs on, and nobody asked the machine for it', J0);
    }
    ok(T1.first.state === 'stopped' && T1.by === 'elsewhere' && T1.why === 'host-paired: WORDS-OF-IT' && T1.whose === 'desk-two' && T1.kept && T1.said === 0 && T1.later.stops === 1, 'r15851 the unused rule\'s stop meets a browser that is another VibeSpace\'s by now: the record ends with whose it is and the machine\'s words alone, no line says that it was stopped, and it is asked once', T1);
    ok(T0.by === 'idle' && says(T0.why, 25, 24) && /; host-paired: WORDS-OF-IT$/.test(T0.why), 'RED r15851: «stopped by itself …, and the next command opens it again» over an answer that nothing was closed', T0);
    ok(C1.first.stops === 1 && C1.back.stops === 2 && C1.back.state === 'ready' && C0.back.stops === 1, 'r15851 the clock set back after a refusal: the next tick asks again — RED: held off for as long as the clock went back', { C1, C0 });
    ok(LM.used.looks === 1 && LM.next.looks === 1 && LM.late.looks === 2 && LM.late.state === 'ready' && LM.late.stops === 1 && LM0.used.state === 'stopped' && LM0.used.stops === 2, 'r15851 looked at after a silence while a press is on its way there («nothing runs», `moving`): not the end of it, asked again at the stop\'s own pace — RED: its stop asked in the middle of that press', { LM, LM0 });
    ok(LO.used.looks === 1 && LO.used.state === 'stopped' && LO.used.stops === 1 && LO.used.closed === 1 && /^another VibeSpace uses this browser profile on host-paired now/.test(String(LO.why)) && LO0.late.state === 'ready' && LO0.late.looks === 1, '…another VibeSpace\'s browser runs there: this record ends with whose it is, nothing is asked to stop — RED: read as this one\'s, the record stands live over it for good', { LO, LO0 });
    ok(LR.used.looks === 1 && LR.used.stops === 2 && LR.used.state === 'ready' && LR.late.looks === 2 && LR.late.stops === 3 && LR.late.state === 'stopped' && LR.why === 'host-paired reports its browser gone' && LR0.used.stops === 2 && LR0.late.looks === 1 && LR0.late.state === 'ready', '…its browser gone, and the stop that ends the record refused by name: looked at again later, and ended then — RED: its mark was gone before the answer, and nobody looks again', { LR, LR0 });
  }
  // (l) THE BOUND IS A SETTING (r14991), read LIVE; HELD SETTINGS (B-50e7): nothing read ⇒ OFF; a value read earlier stays in force
  {
    ok(B.unusedStopMs(undefined) === 24 * H && B.unusedStopMs('') === 24 * H && B.unusedStopMs('junk') === 24 * H && B.unusedStopMs(-3) === 24 * H && B.unusedStopMs(0) === 0 && B.unusedStopMs(2) === 2 * H && B.unusedStopMs('1.5') === 1.5 * H && B.DEFAULT_UNUSED_STOP_HOURS === 24, 'r14991 the bound read: hours ⇒ ms; 0 = off; junk, empty or negative ⇒ the default 24');
    const { SETTINGS_SCHEMA: SCH } = await import('../src/lib/settings-schema.js'), row = SCH['browser.unusedStopHours'], keys = Object.keys(SCH), idleRow = SCH['browser.idleTimeoutMs'];
    ok(!!row && row.type === 'number' && row.default === 24 && row.min === 0 && row.category === idleRow.category && /0 turns this off/.test(String(row.description)) && String(row.description).length <= 240 && Array.isArray(row.details) && keys.indexOf('browser.unusedStopHours') === keys.indexOf('browser.idleTimeoutMs') + 1, 'r14991 ONE schema row, beside the idle end\'s: hours, default 24, 0 is off (said in its description; the rest in its fold)', row && { type: row.type, default: row.default, len: String(row.description).length });
    ok(/0 = never shut down for idleness, .*a named browser no agent has used still stops by the next setting/.test(String(idleRow.description)), 'r15006 C2 the idle end\'s own description: 0 never shuts it down FOR IDLENESS; a named browser no agent has used still stops by the next setting');
    const W = world(K, 'bound'), id = planted(W, 'Bound'), at = (h) => { W.setE['browser.unusedStopHours'] = h; return held(W, id); };
    W.adv(23 * H); const d23 = held(W, id); W.adv(2 * H); const got = { d23, d25: held(W, id), c30: at(30), c2: at(2) }; W.adv(100 * H); got.off = at(0); W.k.shutdown();
    ok(got.d23 === 1 && got.d25 === 0 && got.c30 === 1 && got.c2 === 0 && got.off === 1, 'r14991 the keeper reads the bound LIVE: the default holds at 23 h and lets go at 25 h; 30 holds again; 2 lets go; 0 is OFF (held at 125 h)', got);
    const Wn = world(K, 'held-nothing'); Wn.held = true; const idn = planted(Wn, 'Held nothing'); Wn.adv(100 * H); const hn = held(Wn, idn); Wn.k.shutdown();
    const Wr = world(K, 'held-read', { hours: 2 }), idr = planted(Wr, 'Held read'), r0 = held(Wr, idr); Wr.held = true; Wr.setE['browser.unusedStopHours'] = 50; Wr.adv(3 * H); const hr = held(Wr, idr); Wr.k.shutdown();
    ok(hn === 1 && r0 === 1 && hr === 0, 'r15006 HELD SETTINGS: nothing read this run ⇒ OFF (held at 100 h); a value read before the hold (2 h) stays in force (let go at 3 h, never the unread file\'s 50)', { hn, r0, hr });
  }
  // (m) THE STORE, over lives: a store from before this unit (no stamp, a lease three weeks old) is «used now» ONCE, at the first read that
  // SUCCEEDED, and remembered (r15012); a stored stamp counts from itself; a USE is saved too; a held read is never the base (C5). A profile
  // CREATED here is stamped by its creation. REDS: the base not saved; a silence read as long ago; a use not saved; the held read as the base
  {
    const old = (W, label) => { const id = planted(W, label, { since: W.at() - 21 * 24 * H }); W.k.reshapeStore((reg) => { const r = reg.profiles.find((x) => x.id === id); delete r.agentUsedAt; r.lastUsedAt = 0; }); return id; };
    const lives = async (Km, tag, useAt10 = false) => {
      const W0 = world(K, tag), made = W0.k.createProfile({ label: 'Made ' + tag }, { owner: { kind: 'instance', id: null } }), m = profOf(W0, made.id), id = old(W0, 'Lives ' + tag), T = Date.now(); W0.k.shutdown();
      const life = (ms) => { const W = world(Km, tag, { dir: W0.dataDir }); W.adv(ms); W.k.held(); return W; };   // a hub start `ms` after the first
      const L1 = life(0); await L1.k.tick(); L1.k.shutdown();
      const L2 = life(10 * H), s2 = profOf(L2, id).agentUsedAt, h2 = held(L2, id); if (useAt10) ended(L2, id); await L2.k.tick(); L2.k.shutdown();
      const L3 = life(20 * H), s3 = profOf(L3, id).agentUsedAt, h3 = held(L3, id); L3.adv(5 * H); const h25 = held(L3, id); L3.adv(8 * H); const h33 = held(L3, id); L3.adv(2 * H); const h35 = held(L3, id), kept = !!leaseOf(L3, id); L3.k.shutdown();
      return { made: Number(m.agentUsedAt) > 0 && Number(m.agentUsedAt) === Number(m.createdAt), saved: near(s2, T), useSaved: near(s3, T + 10 * H), h2, h3, h25, h33, h35, kept };
    };
    const V1 = await lives(K, 'lives'), V0 = await lives(cutE(STAMP_AT_LOAD, '      ;', 'unused-base-not-saved'), 'lives-red'), VU = await lives(K, 'lives-use', true), VX = await lives(cutE(MOVE_AT, '    if (false) {', 'unused-use-not-saved'), 'lives-use-red', true);
    ok(V1.made && V1.saved && V1.h2 === 1 && V1.h3 === 1 && V1.h25 === 0 && V1.kept, 'r15012 THE BASE IS SAVED: a store with no stamp is stamped ONCE at its first read; restarts at 10 h and 20 h move nothing; at 25 h let go, its lease kept; a profile CREATED here is stamped by its creation', V1);
    ok(V0.h25 === 1, 'RED r15012: the base not saved — each life counts from its own start, held for ever', V0);
    ok(VU.useSaved && VU.h25 === 1 && VU.h33 === 1 && VU.h35 === 0, 'r15032 A USE IS SAVED by the tick\'s deferred save: a command\'s end at 10 h, read by the next life, holds it to 33 h, not 35', VU);
    ok(!VX.useSaved && VX.h33 === 0, 'RED: a use not saved — the next life reads the older stamp and ends it early', VX);
    const silence = (Km, tag) => { const W0 = world(K, tag), id = old(W0, 'Silence ' + tag), id2 = old(W0, 'Stored ' + tag); W0.k.reshapeStore((reg) => { reg.profiles.find((x) => x.id === id2).agentUsedAt = W0.at() - 30 * H; }); W0.k.shutdown(); const W = world(Km, tag, { dir: W0.dataDir }); W.k.held(); W.adv(H); const out = { none: held(W, id), stored: held(W, id2) }; W.k.shutdown(); return out; };
    const Q1 = silence(K, 'silence'), Q0 = silence(MUTE.load('src/server/browser-keeper.js', anchored(anchored(ksrcE, STAMP_AT_LOAD, '      ;', 'silence-no-stamp'), 'base = usedBase === null ? t : usedBase;', 'base = 0;', 'silence-base-0'), 'unused-silence-is-old'), 'silence-red');
    ok(Q1.none === 1 && Q1.stored === 0 && Q0.none === 0, '(E) (4) a stamp NOT KNOWN is «used now» (its lease three weeks old, held an hour after the start); a stored one 30 h old counts from itself — RED: a silence read as long ago stops it on a silence', { Q1, Q0 });
    const heldRead = async (Km, tag) => {
      const W0 = world(K, tag), id = old(W0, 'Held read ' + tag); W0.k.shutdown();
      const SF = path.join(W0.dataDir, K.STORE_FILE), asRoot = typeof process.getuid === 'function' && process.getuid() === 0;   // root reads a 000 file: a folder stands in its place
      if (asRoot) { fs.renameSync(SF, SF + '.aside'); fs.mkdirSync(SF); } else fs.chmodSync(SF, 0o000);
      const W = world(Km, tag, { dir: W0.dataDir, retry: { firstMs: 20, maxMs: 40 } }); let first = null;
      try { first = W.k.held(); W.adv(30 * H); } finally { if (asRoot) { fs.rmdirSync(SF); fs.renameSync(SF + '.aside', SF); } else fs.chmodSync(SF, 0o600); }
      const read = await until(() => !W.k.held(), 30000); W.adv(H); const n = read ? held(W, id) : -1; W.k.shutdown(); return { first, read, n };
    };
    const B1 = await heldRead(K, 'held-read-base'), B0 = await heldRead(cutE('    if (!heldReg && usedBase === null) {', '    if (usedBase === null) {', 'unused-held-is-base'), 'held-read-base-red');
    if (!B1.first || !B1.read || !B0.first || !B0.read) ok(false, 'r15006 C5 NOT FORMED: the store was not held, or not read again (red by name)', { B1, B0 });
    else ok(B1.n === 1 && B0.n === 0, 'r15006 C5 THE BASE is the first read that SUCCEEDED: a store unread for 30 h, then read, holds its browser an hour later — RED: the held read as the base ends it on a silence', { B1, B0 });
  }
  for (const r of copiesCensus(MUTE.files, MUTE.dir, RA, { label: 'r14990 controls: ' })) ok(r.pass === true, r.name, r.detail);
}

report();
