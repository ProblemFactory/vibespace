#!/usr/bin/env node
// test-pod-update-quiet — row B-079b unit U7, THE QUIET RULE (主开发 r7872 / r7875; memo «THE QUIET RULE», states 4 / 5 / 8; memo-3
// :149-155, :204). FAST and in-process: the real engine (src/server/pod-update-engine.js) on a loopback express app, an injected
// clock, an injected source of the quiet facts, a store writer stand-in, the K2 fake release service on 127.0.0.1 (every request opened
// with the wire's own openRequest; only one that opens as this run's own signed request is THE POD's call, 主开发 r13610). Every seed
// is made at run time; every name is made up; nothing leaves the box.
// THE LEGS (each with its red where one can bite):
//   the road closed before its opening (asked; the promise's date = the opening); the 48-hour floor (PURE)
//   OVERDUE → ANNOUNCED → the quiet wish through THE SAME signed call a press makes (the service cannot tell them apart)
//   any activity cancels the announcement; each fact of the list breaks quiet, an unknown is not quiet, a hub up under 2 h is not
//   quiet, 2 h held WITHOUT A BREAK — RED: a verdict that skips the list reads quiet
//   «Not now» holds 24 hours; the owner's ceiling (held) — the retry re-judges quiet LIVE and a person back takes the wish down —
//   RED: a retry that does not look again calls a second time
//   the service no longer releases (its end, or refused closed): no announcement, the strip promises nothing «by itself»
//   a request the pod did not make (nobody signed it) is no call of the pod's — RED: a stand-in counting every request reads it as one
//   the back strip after a restart nobody pressed, and its [OK]; the three doors are a PERSON's (a token is refused)
//   the page's closed «why» words EQUAL the model's; the road delivers to no conversation and starts no turn (the engine's code)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require('express');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c === true) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(5); } return !!fn(); };

const ENG_REL = 'src/server/pod-update-engine.js', MODEL_REL = 'src/pod-update-model.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8'), MODEL_SRC = fs.readFileSync(path.join(REPO, MODEL_REL), 'utf8');
const ENG = require(path.join(REPO, ENG_REL));
const POD = require(path.join(REPO, MODEL_REL));
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const M = mutantCopies('puq', REPO);
const ROOT = scratch('puq');
let dirs = 0;
const newDir = () => { const d = path.join(ROOT, 'data-' + (++dirs)); fs.mkdirSync(d, { recursive: true }); return d; };

const H = 3600000, NOW0 = 1_800_000_000_000;
const isoS = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const SEED = crypto.randomBytes(32).toString('base64');
const PUB = W.publicOfSeed(SEED, crypto);
const T = { id: '2026-12-a', reason: { en: 'Security fixes.' }, deadline: isoS(NOW0 + 24 * H), paused: false };
const CLUSTER_ENV = { VIBESPACE_INSTANCE_NAME: 'pod-a', VIBESPACE_POD_GENERATION: '2026-11-z' };
const PAGE = { 'sec-fetch-site': 'same-origin' };
const ALL_HELD = () => ({ look: Object.fromEntries(POD.QUIET_FACTS.map((k) => [k, true])), stamps: { person: 0, terminal: 0 } });

function presetsOf(o = {}) {
  let fleet = { podUpdate: 'target' in o ? o.target : T, podStaged: T.id, ...(o.road ? { podRelease: o.road } : {}) };
  const fns = new Set();
  return { dir: path.join(ROOT, 'presets'), fleet: () => ({ ...fleet }), onChange: (fn) => { fns.add(fn); return () => fns.delete(fn); },
    set(patch) { fleet = { ...fleet, ...patch }; for (const fn of fns) fn(); }, poke() { for (const fn of fns) fn(); } };
}
function writerOf() {
  const w = { disk: null, produce: null };
  w.dirty = (file, o) => { w.produce = o.produce; };
  w.durable = (file, { answer }) => { w.disk = w.produce ? w.produce() : null; answer(true); return Promise.resolve(); };
  return w;
}
const flagOn = (w) => { try { return JSON.parse(String(w.disk)); } catch { return null; } };
const services = [], opened = [];
// 主开发 r13610: THE POD's CALL is a request that opens as this run's own signed one (the seed is made at run time: no other program can
// sign with it). Any other request that reaches the port (another program's, on a port the box handed out again under load) is kept
// apart in `others` and never counted. `every` is the stand-in as it was (every request counted as a call): the RED's own.
async function serviceOf(mode = { state: 'released' }, { every = false } = {}) {
  const s = { asked: 0, opened: [], others: [], mode };
  s.server = http.createServer((req, res) => {
    const parts = []; req.on('data', (c) => parts.push(c));
    req.on('end', () => {
      const o = W.openRequest(Buffer.concat(parts), { pubOf: (who) => (who === 'pod-a' ? PUB : null), crypto });
      if (every || (o && o.ok === true)) { s.asked++; s.opened.push(o); } else s.others.push(o);
      const m = s.mode;
      res.writeHead(200, { 'content-type': 'application/json', connection: 'close' }); res.end(W.buildReply(m.code ? { state: m.state, code: m.code } : { state: m.state }));
    });
  });
  await new Promise((r) => s.server.listen(0, '127.0.0.1', r));
  s.road = { url: `http://127.0.0.1:${s.server.address().port}`, key: SEED };
  s.close = () => new Promise((r) => s.server.close(() => r()));
  services.push(s);
  return s;
}
/** one request NOBODY signed, to a stand-in's own address at the wire's path (as another program's that held the port before) → the
 *  status it was answered with (the stand-in has counted it, or kept it apart, before it answers) */
const strayPost = (url) => new Promise((resolve) => {
  const u = new URL(W.PATH, url), body = Buffer.from('{"stray":true}');
  const req = http.request({ host: u.hostname, port: u.port, method: 'POST', path: u.pathname, agent: false, headers: { 'content-type': 'application/json', 'content-length': body.length } }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
  req.on('error', () => resolve(null)); req.end(body);
});
/** one engine: the clock, the facts and the store are the leg's */
async function serve(o = {}) {
  const clock = o.clock || { t: NOW0 };
  const facts = o.facts || { now: ALL_HELD() };
  const writer = o.writer || writerOf();
  if (o.flag) writer.disk = JSON.stringify(o.flag);
  const dataDir = newDir();
  if (o.flag) fs.writeFileSync(path.join(dataDir, ENG.FILE_NAME), JSON.stringify(o.flag));
  const presets = o.presets || presetsOf(o);
  const pushes = [], looks = { n: 0 };
  const app = express(); app.use(express.json());
  const eng = (o.mod || ENG).create({ app, dataDir, presets, ...(o.kind ? { kind: o.kind } : {}), env: o.env || { ...CLUSTER_ENV }, appVersion: '2.400.0', broadcast: (m) => pushes.push(m), log: { log() {}, warn() {}, error() {} }, now: () => clock.t,
    writer, readStamp: () => Promise.resolve({ version: '9.9.8' }), callLimits: { timeoutMs: 2000, retryMs: 30, jitterMs: 0 },
    quietSource: () => { looks.n++; return facts.now; }, upAt: 'upAt' in o ? o.upAt : NOW0 - 3 * H, quietLimits: { tickMs: o.tickMs || 15, announceMs: o.announceMs || 40 } });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const call = (method, p, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: { ...(data ? { 'content-type': 'application/json', 'content-length': data.length } : {}), ...headers } }, (res) => {
      let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } resolve({ status: res.statusCode, body: j }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const s = { eng, pushes, looks, writer, clock, facts, presets, view: () => eng.view(), post: (p, body = { id: T.id }) => call('POST', p, body, PAGE), postAs: (p, body, h) => call('POST', p, body, h),
    close: () => new Promise((r) => { eng.stop(); srv.close(() => r()); }) };
  opened.push(s);
  await eng.ready;
  return s;
}
/** the road open: 48 h after the first notice (the deadline is a day ahead). 主开发 r8207 (1): NO poke — nothing settles the engine at
 *  the opening; its own look (armed since the notice with a road stood) finds it */
const openRoad = (s) => { s.clock.t = NOW0 + 48 * H + 1000; };

// ═══ ① THE PURE RULE ═══
console.log('① the PURE rule (src/pod-update-model.js)');
{
  const tgt = POD.parseTarget(T);
  ok(POD.roadOpenAt(T, { targetId: T.id, at: NOW0 }) === NOW0 + 48 * H, 'the road opens at the later of the deadline and the first notice + 48 h (here the 48 h)');
  ok(POD.roadOpenAt({ ...T, deadline: isoS(NOW0 + 90 * H) }, { targetId: T.id, at: NOW0 }) === NOW0 + 90 * H && POD.roadOpenAt(T, null) === null, 'a later deadline opens it; a pod that never showed the notice never opens it');
  ok(tgt !== null, 'the target parses');
  const q0 = { upAt: NOW0 - 3 * H, brokenAt: 0, look: ALL_HELD().look, stamps: {} };
  ok(POD.quietOf(q0, NOW0).quiet === true, 'every fact held and the hub up 3 h: QUIET');
  const each = POD.QUIET_FACTS.map((k) => [k, POD.quietOf({ ...q0, look: { ...q0.look, [k]: false } }, NOW0)]);
  ok(each.every(([k, v]) => v.quiet === false && v.why === k), `each of the ${POD.QUIET_FACTS.length} facts BREAKS quiet, its own word why`, each.filter(([k, v]) => v.why !== k));
  ok(POD.QUIET_FACTS.every((k) => POD.quietOf({ ...q0, look: { ...q0.look, [k]: null } }, NOW0).why === 'unknown'), 'an UNKNOWN is never quiet (its word: unknown)');
  ok(POD.quietOf({ ...q0, upAt: NOW0 - 1 * H }, NOW0).why === 'up', 'a hub up under 2 h is never quiet');
  const brk = POD.quietOf({ ...q0, brokenAt: NOW0 - 1 * H, brokenWhy: 'turn' }, NOW0), held = POD.quietOf({ ...q0, brokenAt: NOW0 - 2 * H - 1 }, NOW0);
  ok(brk.quiet === false && brk.why === 'turn' && held.quiet === true, '2 h held WITHOUT A BREAK: a break 1 h ago keeps it not quiet (its word), one over 2 h ago does not');
  ok(POD.quietOf({ ...q0, stamps: { person: NOW0 - 10 * 60000 } }, NOW0).why === 'person' && POD.quietOf({ ...q0, stamps: { terminal: NOW0 - 60000 } }, NOW0).why === 'terminal', 'a person\'s input or a terminal\'s byte within 2 h breaks it, by its word');
  // RED: a verdict that skips the list reads quiet with a conversation working
  const red = M.load(MODEL_REL, anchored(MODEL_SRC, "  for (const k of QUIET_FACTS) if (look[k] !== true) return { quiet: false, since: null, why: look[k] === false ? k : 'unknown' };\n", '', 'U7 the list read'), 'puq-skip-list');
  ok(red.quietOf({ ...q0, look: { ...q0.look, turn: false } }, NOW0).quiet === true, 'RED CONTROL: a verdict that skips the list reads QUIET with a conversation working');
  // r7875 (2) on a pod with NO release road (no podRelease field, or a name the wire refuses): no service restarts it — the
  // administrator's hand; never announced, never «by itself», whatever the look says
  const F0 = { kind: 'cluster', target: T, store: 'read', app: '2.400.0', wish: null, firstShownAt: { targetId: T.id, at: NOW0 }, now: NOW0 + 48 * H + 1000, quiet: { quiet: true }, announce: { targetId: T.id, until: NOW0 + 49 * H } };
  const nr = POD.noticeOf(F0), nc = POD.noticeOf({ ...F0, road: 'call' }), ar = POD.viewOf({ ...F0, now: NOW0, announce: null }), ac = POD.viewOf({ ...F0, road: 'call', now: NOW0, announce: null });
  ok(nr.state === 'overdue' && nr.variant === 'by-hand' && POD.viewOf(F0).quietRoad.byItself === false && nc.state === 'announced' && ar.state === 'asked' && ar.quietRoad.byItself === false && ac.quietRoad.byItself === true, 'NO RELEASE ROAD: overdue by the administrator\'s hand, never announced, and no promise «by itself» before the opening either (with the road: announced, the promise)', { nr, nc, ar: ar.quietRoad, ac: ac.quietRoad });
  const redRoad = M.load(MODEL_REL, anchored(MODEL_SRC, "    if (f.road !== 'call') return Object.freeze({ state: 'overdue', variant: t.paused ? 'paused' : 'by-hand' });   // U7 (r7875 (2)): NO RELEASE ROAD — no service restarts this pod; the administrator's hand, never «by itself»\n", '', 'U7 the road read'), 'puq-no-road-read');
  ok(redRoad.noticeOf(F0).state === 'announced', 'RED CONTROL: a rule that does not read the road ANNOUNCES a restart no service will make');
  ok(POD.goOf({ target: T, wish: { targetId: T.id, by: 'quiet', at: NOW0 }, quiet: { quiet: true } }, NOW0) === true && POD.goOf({ target: T, wish: { targetId: T.id, by: 'quiet', at: NOW0 }, quiet: { quiet: false } }, NOW0) === false, 'goOf for a quiet wish IS the verdict (memo-3 :204)');
}

// ═══ ② THE ROAD, END TO END ═══
console.log('② overdue → announced → the quiet wish through the same call');
{
  const svc = await serviceOf({ state: 'released' });
  const s = await serve({ road: svc.road });
  const a0 = s.view();
  ok(a0.state === 'asked' && a0.quietRoad && a0.quietRoad.openAt === NOW0 + 48 * H && a0.quietRoad.byItself === true, 'before the opening: asked, its promise dated at the opening', a0);
  openRoad(s);
  const announced = await until(() => s.view().state === 'announced', 3000);
  ok(announced, 'past the opening and quiet: ANNOUNCED (ten minutes on every open page)', s.view());
  const called = await until(() => svc.asked === 1, 3000);
  const fl = flagOn(s.writer);
  ok(called && fl && fl.wish && fl.wish.by === 'quiet', 'at its end: the wish by:\'quiet\' landed and THE SAME signed call left', { asked: svc.asked, fl });
  ok(svc.opened[0] && svc.opened[0].ok === true && svc.opened[0].who === 'pod-a' && svc.opened[0].id === T.id && svc.opened[0].say === 'go', 'the service opened it as any press: who, id, go — it cannot tell a quiet wish from a press', svc.opened[0]);
  ok(s.pushes.some((p) => p.state === 'announced') && s.pushes.some((p) => p.state === 'waiting' && p.variant === 'quiet'), 'every open page was told: announced, then the quiet wish', s.pushes.map((p) => `${p.state}/${p.variant}`));
  await s.close();
}
// the announcement LONG (ten minutes, as the product's): only the cancel can bring the strip back before its end (the round's should)
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, "    if (n.state === 'announced' && !q) { endAnnounce(); return; }   // ANY activity cancels the announcement\n", '', 'U7 the cancel'), 'puq-no-cancel')]]) {
  const svc = await serviceOf({ state: 'held' });   // a pod WITH the release road (no road: no announcement at all, the leg below ④); the ceiling holds, nothing released
  const s = await serve({ road: svc.road, mod, announceMs: 600000 });
  openRoad(s);
  await until(() => s.view().state === 'announced', 3000);
  s.facts.now = { ...ALL_HELD(), stamps: { person: s.clock.t, terminal: 0 } };   // a person came back
  const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  const back = s.view().state === 'overdue', fl = flagOn(s.writer);
  if (label === 'RED') ok(!back && s.view().state === 'announced', 'RED CONTROL: without the cancel the announcement stands with the person back (three looks later)', s.view());
  else {
    ok(back && !(fl && fl.wish), 'ANY activity cancels the announcement: back to overdue at the next look, no wish raised', { v: s.view(), fl });
    ok(s.view().quietRoad.why === 'person', 'and the strip says why, in one closed word', s.view().quietRoad);
  }
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });   // a pod WITH the release road (no road: no announcement at all, the leg below ④); the ceiling holds, nothing released
  const s = await serve({ road: svc.road });
  openRoad(s);
  await until(() => s.view().state === 'announced', 3000);
  const r = await s.post('/api/pod-update/later');
  const fl = flagOn(s.writer);
  ok(r.status === 200 && fl && fl.laterUntil === s.clock.t + 24 * H && s.view().state === 'overdue' && s.view().quietRoad.laterUntil === fl.laterUntil, '«Not now»: the road off for 24 hours (the flag carries it), the strip says until when', { r, fl, v: s.view() });
  await sleep(120);
  ok(s.view().state === 'overdue', 'while «Not now» holds, a quiet pod is not announced again');
  s.clock.t += 24 * H + 1000;   // no poke: the look finds it
  ok(await until(() => s.view().state === 'announced', 3000), 'after the 24 hours it is announced again at a quiet time');
  await s.close();
}

// ═══ ③ THE OWNER's CEILING (r7875 (3)) ═══
console.log('③ the ceiling holds a quiet wish like a press: quiet judged LIVE at every retry');
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, "    if (flag && flag.wish && flag.wish.by === 'quiet') lookNow();   // U7 (r7875 (3)): a quiet wish held by the ceiling is judged LIVE at every retry\n", '', 'U7 the live look at a retry'), 'puq-no-relook')]]) {
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road, mod, tickMs: 600000 });   // the coarse look far away: only the retry's own live look can see the person back
  openRoad(s); s.eng.lookNow(); s.presets.poke();   // the coarse tick is far: ONE look and a settle by hand open the road here
  await until(() => svc.asked === 1, 3000);
  s.facts.now = { ...ALL_HELD(), stamps: { person: s.clock.t, terminal: 0 } };   // the person is back before the retry
  await sleep(200);
  const fl = flagOn(s.writer);
  if (label === 'RED') ok(svc.asked > 1, 'RED CONTROL: a retry that does not look again calls the service a second time with the person back', { asked: svc.asked });
  else ok(svc.asked === 1 && !(fl && fl.wish), 'held by the ceiling, then a person back: the retry looks again, the wish is taken DOWN, no second call', { asked: svc.asked, fl });
  await s.close();
}

// ═══ ④ THE SERVICE NO LONGER RELEASES (r7875 (2)) ═══
console.log('④ past the service\'s end, or refused closed: nothing promises «by itself»');
{
  const svc = await serviceOf({ state: 'released' });
  const s = await serve({ road: svc.road });
  s.clock.t = NOW0 + 24 * H + 7 * 24 * H + 1000; s.presets.poke();   // past deadline + 7 days
  await sleep(150);
  const v = s.view();
  ok(v.state === 'overdue' && v.variant === 'ended' && v.quietRoad.byItself === false && svc.asked === 0, 'past the deadline + 7 days: overdue, variant ended, byItself false, no announcement, no call', { v, asked: svc.asked, others: svc.others });
  await s.close();
}
// 主开发 r13610: leg ④ read red ONCE in the whole tier at load 21.68 (run bfcc17b36-20261217211104-both): the view right, the stand-in
// asked once. The engine had called nothing: the view's quiet verdict was still its first look's (watch, since NOW0), so no look ran
// after the jump; only a look's announcement leads to a quiet wish, and only a wish this hub landed to the call. The stand-in counted
// every request that reached its port. ITS RED AT WILL: leg ④'s own scene, the stand-in as it was, one request nobody signed (as
// another program's) — the leg's check reads «a call» with the engine having made none. The stand-in now keeps such a request apart.
for (const [label, every] of [['the stand-in', false], ['RED', true]]) {
  const svc = await serviceOf({ state: 'released' }, { every });
  svc.planted = true;
  const s = await serve({ road: svc.road });
  s.clock.t = NOW0 + 24 * H + 7 * 24 * H + 1000; s.presets.poke();   // leg ④'s scene: past deadline + 7 days
  const stray = await strayPost(svc.road.url);
  await sleep(150);
  const v = s.view(), right = v.state === 'overdue' && v.variant === 'ended' && v.quietRoad.byItself === false;
  if (label === 'RED') ok(stray === 200 && right && svc.asked >= 1, 'RED: a stand-in that counts every request reads one the pod did not make as its call — leg ④\'s «no call» red with the view right, the engine having called nothing', { stray, asked: svc.asked, v });
  else ok(stray === 200 && right && svc.asked === 0 && svc.others.length >= 1 && svc.others.every((o) => !(o && o.ok === true)), 'a request the pod did not make (nobody signed it: another program\'s, on a port handed out again) reaches the stand-in and is NO call of the pod\'s — kept apart, never counted', { stray, asked: svc.asked, others: svc.others, v });
  await s.close();
}
// 主开发 r8207 (3): the service's «closed» is KEPT for its target — a person's activity takes the quiet wish down and the pod still
// promises nothing, is never announced again, and calls no second time
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, 'serviceEnd: refusedEnd, ', '', 'r8207 (3) the kept refusal'), 'puq-refusal-forgotten')]]) {
  const svc = await serviceOf({ state: 'refused', code: 'closed' });
  const s = await serve({ road: svc.road, mod });
  openRoad(s);
  await until(() => svc.asked === 1, 3000);
  await until(() => s.view().release && s.view().release.state === 'refused', 3000);
  s.facts.now = { ...ALL_HELD(), stamps: { person: s.clock.t, terminal: 0 } };   // a person types
  await until(() => !(flagOn(s.writer) || {}).wish, 3000);
  s.facts.now = ALL_HELD();   // and goes away: quiet again two hours later
  s.clock.t += 2 * H + 60000;
  const n0 = s.looks.n, p0 = s.pushes.length; await until(() => s.looks.n >= n0 + 4, 3000); await sleep(80);
  const v = s.view(), again = s.pushes.slice(p0).some((x) => x.state === 'announced');
  if (label === 'RED') ok(v.variant !== 'ended' && (again || svc.asked > 1 || v.quietRoad.byItself === true), 'RED CONTROL: a refusal forgotten at the next activity promises «by itself» again (and announces, and calls)', { v, again, asked: svc.asked });
  else ok(v.state === 'overdue' && v.variant === 'ended' && v.quietRoad.byItself === false && !again && svc.asked === 1, 'refused, closed (the pod reads it from ITS OWN call\'s answer): KEPT past a person\'s activity — overdue by the administrator\'s hand, nothing promised, never announced again, one call only', { v, again, asked: svc.asked });
  await s.close();
}

{
  const s = await serve({});   // a cluster pod with NO release road (the field absent): quiet past the opening
  openRoad(s);
  await sleep(200);
  const v = s.view(), fl = flagOn(s.writer);
  ok(v.state === 'overdue' && v.variant === 'by-hand' && v.quietRoad.byItself === false && !s.pushes.some((p) => p.state === 'announced') && !(fl && fl.wish), 'no release road: overdue by the administrator\'s hand — never announced, no quiet wish lands, nothing promised «by itself»', { v, fl, pushes: s.pushes.map((p) => `${p.state}/${p.variant}`) });
  await s.close();
}

// ═══ ④b THE ROUND's MUSTS (主开发 r8207): the look armed with the road, two hours of LOOKS, released, a pause ═══
console.log('④b the look runs while a notice with a road stands; two hours of looks; released holds; a pause takes a quiet wish down');
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, "  const lookOn = (n) => roadOpenNotice(n) || (n.state === 'asked' && (() => { const v = POD.viewOf(factsOf(flag)); return !!(v.quietRoad && v.quietRoad.byItself === true); })());", '  const lookOn = (n) => roadOpenNotice(n);', 'r8207 (1) the asked look'), 'puq-no-asked-look')]]) {
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road, mod });
  await sleep(40);
  openRoad(s);   // the hub runs straight through the opening: nothing pokes
  const got = await until(() => s.view().state === 'announced', label === 'RED' ? 400 : 3000);
  if (label === 'RED') ok(!got, 'RED CONTROL: a look armed only once the road is open never finds the opening of a hub that runs through it', s.view());
  else ok(got, 'r8207 (1): a hub that runs THROUGH the opening, no settle, no poke — its own look finds it and announces', s.view());
  await s.close();
}
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, "      brokenAt = now(); brokenWhy = 'watch';\n", '', 'r8207 (2) the first look is a break'), 'puq-no-seed')]]) {
  const svc = await serviceOf({ state: 'held' });
  // the road already OPEN at the start (the notice first shown three days ago, the clock past the deadline), every fact held, the hub
  // up for a day: the look's first moment is its start
  const S0 = NOW0 + 25 * H;
  const s = await serve({ road: svc.road, mod, clock: { t: S0 }, flag: { v: 1, targetId: T.id, firstShownAt: NOW0 - 72 * H, wish: null } });
  await sleep(60);
  const v0 = s.view();
  if (label === 'RED') { ok(v0.state === 'announced' || v0.quietRoad.quiet === true, 'RED CONTROL: a first look with no history reads QUIET at once', v0); await s.close(); continue; }
  ok(v0.state === 'overdue' && v0.quietRoad.quiet === false && v0.quietRoad.why === 'watch' && v0.quietRoad.since === S0, 'r8207 (2): every fact held at the FIRST look — not quiet: two hours of LOOKS are owed (its word: watch, since the look began)', v0.quietRoad);
  s.clock.t = S0 + 2 * H - 60000; const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  ok(s.view().state === 'overdue' && s.view().quietRoad.why === 'watch', 'still not quiet a minute before the two hours of looks', s.view().quietRoad);
  s.clock.t = S0 + 2 * H + 1000;
  ok(await until(() => s.view().state === 'announced', 3000), 'two hours of looks later: announced', s.view());
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road });
  s.clock.t = NOW0 + 47 * H;
  const r = await s.post('/api/pod-update/active', { id: T.id, unsaved: false });   // a press on the page while it still says «asked»
  openRoad(s);
  const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  ok(r.status === 200 && s.view().state === 'overdue' && s.view().quietRoad.why === 'page', 'r8207 (2): a page\'s activity is recorded whenever a target stands — a press an hour before the opening keeps it from being quiet', s.view().quietRoad);
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road });
  s.facts.now = { look: { ...ALL_HELD().look, terminal: null }, stamps: { person: 0, terminal: 0 }, named: { screen: ['Data pipeline'], shell: [], work: [], shellUnknown: 0 } };   // an agent's screen left open
  openRoad(s);
  const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  const q = s.view().quietRoad;
  ok(s.view().state === 'overdue' && q.quiet === false && q.why === 'screen' && q.heldBy === 'Data pipeline' && q.since === null, 'r8242: a pod held back by an agent\'s terminal screen says WHICH conversation (by its name) — never quiet while it stays open', s.view());
  s.facts.now = ALL_HELD();   // it was ended
  const n1 = s.looks.n; await until(() => s.looks.n >= n1 + 3, 3000);
  ok(s.view().quietRoad.heldBy === null && s.view().quietRoad.since !== null, 'once that conversation is ended the name is no longer said (the last break is, within the two hours)', s.view().quietRoad);
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road });
  openRoad(s);
  const look = async (now) => { s.facts.now = now; const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000); return s.view().quietRoad; };
  const NM = (o) => ({ screen: [], shell: [], work: [], shellUnknown: 0, ...o });
  const qs = await look({ look: { ...ALL_HELD().look, terminal: false }, stamps: {}, named: NM({ shell: ['Build box'] }) });
  const qw = await look({ look: { ...ALL_HELD().look, work: false }, stamps: {}, named: NM({ work: ['python3 (4242)'] }) });
  const q2 = await look({ look: { ...ALL_HELD().look, terminal: null, turn: null }, stamps: {}, named: NM({ screen: ['Data pipeline'] }) });
  const q3 = await look({ look: { ...ALL_HELD().look, terminal: null }, stamps: {}, named: NM({ screen: ['Data pipeline'], shellUnknown: 1 }) });
  ok(qs.why === 'terminal' && qs.heldBy === 'Build box' && qw.why === 'work' && qw.heldBy === 'python3 (4242)', 'r8259: a busy shell terminal is named by its conversation, a program at work by its short name and number (the pod\'s own page)', { qs, qw });
  ok(q2.why === 'unknown' && q2.heldBy === null && q3.why === 'unknown' && q3.heldBy === null, 'r8259: an agent\'s screen is named ONLY when it alone holds the pod (not beside another unknown, not beside a shell read as unknown)', { q2, q3 });
  await s.close();
}
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, '!released && ', '', 'r8207 (5) released holds'), 'puq-released-down')]]) {
  const svc = await serviceOf({ state: 'released' });
  const s = await serve({ road: svc.road, mod });
  openRoad(s);
  await until(() => s.view().release && s.view().release.state === 'released', 3000);
  s.facts.now = { ...ALL_HELD(), stamps: { person: s.clock.t, terminal: 0 } };   // a person comes back after the service let it go
  const n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000); await sleep(40);
  const fl = flagOn(s.writer), v = s.view();
  if (label === 'RED') ok(!(fl && fl.wish), 'RED CONTROL: a released wish taken down by the person\'s return says nothing is coming', { fl, v });
  else ok(!!(fl && fl.wish && fl.wish.by === 'quiet') && v.state === 'waiting' && v.release && v.release.state === 'released', 'r8207 (5): once the service answered «released» the wish stays and the strip says the restart is coming now', { fl, v });
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road });
  openRoad(s);
  await until(() => (flagOn(s.writer) || {}).wish, 3000);
  s.presets.set({ podUpdate: { ...T, paused: true } });
  await until(() => !(flagOn(s.writer) || {}).wish, 3000);
  const v = s.view();
  ok(!(flagOn(s.writer) || {}).wish && v.state === 'overdue' && v.variant === 'paused' && v.quietRoad.byItself === false, 'r8207 (9): a quiet wish whose target is paused meanwhile is taken DOWN — never drawn as «restarts now»', v);
  await s.close();
}
{
  const late = { kind: 'cluster', target: T, store: 'read', app: '2.400.0', road: 'call', wish: null, now: NOW0, firstShownAt: { targetId: T.id, at: Date.parse(T.deadline) + 6 * 24 * H } };
  const ontime = { ...late, firstShownAt: { targetId: T.id, at: NOW0 } };
  ok(POD.viewOf(late).quietRoad.byItself === false && POD.viewOf(ontime).quietRoad.byItself === true, 'r8207 (9): the promise before the opening only where the road can still open before the service\'s end (a notice first shown six days past the deadline promises nothing)', { late: POD.viewOf(late).quietRoad, ontime: POD.viewOf(ontime).quietRoad });
}
{
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road, announceMs: 600000 });
  openRoad(s);
  await until(() => s.view().state === 'announced', 3000);
  const KEY = 'a1b2c3d4e5f60718';
  await s.post('/api/pod-update/active', { id: T.id, unsaved: true, page: KEY, auto: true });   // the page's own repeat: no press
  const v1 = s.view();
  ok(v1.state === 'overdue' && v1.quietRoad.why === 'unsaved' && v1.quietRoad.since === null, 'r8207 (9): a page that SAYS it holds unsaved work cancels the announcement (its own repeat moves no activity stamp: the word is «unsaved», not «someone used it»)', v1.quietRoad);
  s.clock.t += 9 * 60000; let n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  ok(s.view().quietRoad.why === 'unsaved' && s.view().quietRoad.since === null, 'nine minutes on with no repeat: still «unsaved» this moment (two missed repeats are owed)', s.view().quietRoad);
  await s.post('/api/pod-update/active', { id: T.id, unsaved: true, page: KEY, auto: true });
  s.clock.t += 12 * 60000; n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  ok(s.view().quietRoad.since !== null, 'a page that stopped saying it (closed) is forgotten after two missed repeats (no fact broken this moment; the strip still names the last break within the two hours)', s.view().quietRoad);
  await s.post('/api/pod-update/active', { id: T.id, unsaved: true, page: KEY, auto: true });
  await s.post('/api/pod-update/active', { id: T.id, unsaved: false, page: KEY, auto: true });
  n0 = s.looks.n; await until(() => s.looks.n >= n0 + 3, 3000);
  ok(s.view().quietRoad.since !== null, 'and a page that says «saved» is forgotten at once', s.view().quietRoad);
  await s.close();
}
{
  const s = await serve({ kind: 'local' });   // not of the cluster kind
  await sleep(80);
  ok(s.looks.n === 0 && s.view().state === 'none', 'dark elsewhere: an instance not of the cluster kind arms no look at all (no timer, no read)', { looks: s.looks.n, v: s.view() });
  await s.close();
}

// ═══ ⑥ THE REAL GATHERER (主开发 r8207 (4) / (6) / (8) / (10)): stand-in sessions, rows and jobs ═══
console.log('⑥ the gatherer itself: every fact both ways, every unknown, each field pinned to its real maker');
{
  const QF_REL = 'src/server/pod-update-quiet-facts.js', QF_SRC = fs.readFileSync(path.join(REPO, QF_REL), 'utf8');
  const QF = require(path.join(REPO, QF_REL));
  const N = NOW0;
  const CHAT = { turn: 'idle', asks: 0, heldPrompts: 0, handover: false, background: [], timers: [], goal: 'none', continue: { armed: false }, browser: null, mode: 'chat', host: null };
  const NOTERM = { kick() {}, seen: () => null, work: () => ({ work: false, names: [], at: N }) };
  const lookOf = (row, sess = {}, o = {}, G = QF) => G.gather({ sessions: new Map([['a', { backend: 'claude', mode: row.mode || 'chat', ...sess }]]), rowOf: () => row, jobs: { jobs: new Map() }, transfersRunning: () => false, selfUpdating: () => false, terminals: NOTERM, now: N, ...o }).look;
  const base = lookOf(CHAT);
  const HELD = POD.QUIET_FACTS.filter((k) => k !== 'unsaved');
  ok(HELD.every((k) => base[k] === true), 'an idle chat conversation, no task, no transfer, no update, no hours stated: every fact HELD (the page adds «unsaved»)', base);
  const CASES = [
    ['a turn running', { turn: 'running' }, {}, 'turn', false], ['compacting', {}, { _streamingKind: 'compacting' }, 'turn', false], ['the turn unknown', { turn: null }, {}, 'turn', null],
    ['waiting on the person', { turn: 'waiting' }, {}, 'waiting', false], ['an open ask', { asks: 2 }, {}, 'waiting', false], ['the asks unknown (For you unread)', { asks: null }, {}, 'waiting', null],
    ['a held prompt', { heldPrompts: 1 }, {}, 'queue', false], ['a hand-over in flight', { handover: true }, {}, 'queue', false], ['held prompts unknown', { heldPrompts: null }, {}, 'queue', null], ['the hand-over unknown', { handover: undefined }, {}, 'queue', null],
    ['background work', { background: [{ id: 'b' }] }, {}, 'cli', false], ['a timer', { timers: [1] }, {}, 'cli', false], ['an active goal', { goal: 'active' }, {}, 'cli', false], ['an armed auto-continue', { continue: { armed: true } }, {}, 'cli', false],
    ['the background unknown', { background: null }, {}, 'cli', null], ['the goal unknown', { goal: undefined }, {}, 'cli', null], ['the continue unknown', { continue: undefined }, {}, 'cli', null],
    ['a person drives the agent browser', { browser: { drivenBy: 'person', viewers: 0, personBrowsing: false } }, {}, 'browser', false], ['a person watches it', { browser: { drivenBy: null, viewers: 1, personBrowsing: false } }, {}, 'browser', false],
    ['a person browses in its profile', { browser: { drivenBy: null, viewers: 0, personBrowsing: true } }, {}, 'browser', false], ['the browser unknown', { browser: { known: false } }, {}, 'browser', null],
    ['r8207 (8): a TERMINAL-mode conversation\'s browser driven by a person', { mode: 'terminal', browser: { drivenBy: 'person', viewers: 0, personBrowsing: false } }, { mode: 'terminal' }, 'browser', false],
    ['another machine\'s running turn (the restart does not end it)', { turn: 'running', host: 'box' }, { host: 'box' }, 'turn', true],
    ['a paired machine\'s running turn, a chat (its agent holds it)', { turn: 'running', host: 'dial-lap' }, { host: 'dial-lap', _dialDeviceId: 'lap' }, 'turn', true],
    ['a paired machine\'s chat is no terminal', { host: 'dial-lap' }, { host: 'dial-lap', _dialDeviceId: 'lap' }, 'terminal', true],
  ];
  const bad = CASES.map(([n, rp, sp, k, want]) => [n, lookOf({ ...CHAT, ...rp }, sp)[k], want]).filter(([, got, want]) => got !== want);
  ok(bad.length === 0, `${CASES.length} cases of a conversation's row, each fact both ways and every absent value UNKNOWN (r8207 (6))`, bad);
  const SH = { backend: 'shell', mode: 'terminal', _childPid: 4242 }, TROW = { mode: 'terminal', browser: null };
  const term = (seen, sess = SH) => lookOf(TROW, sess, { terminals: { kick() {}, seen: () => seen } }).terminal;
  const tb = [['a program running under the shell', term({ busy: true, at: N }), false], ['the shell idle (read this look)', term({ busy: false, at: N }), true],
    ['a read older than two looks', term({ busy: false, at: N - QF.TERM_KEEP_MS - 1 }), null], ['a read that could not be made', term({ busy: null, at: N }), null], ['never read yet', term(null), null],
    ['an agent\'s own terminal screen (its background work cannot be read)', term(null, { backend: 'claude', mode: 'terminal' }), null], ['a session listed with its record unread (its machine and its kind not known)', term(null, { backend: undefined, mode: undefined, _metaUnread: { sock: 'cw-x' } }), null], ['an ssh machine\'s shell (its own dtach there outlives the pod)', term({ busy: true, at: N }, { ...SH, host: 'box' }), true]].filter(([, got, want]) => got !== want);
  ok(tb.length === 0, 'r8207 (4): a SHELL TERMINAL with a program running under it is NOT quiet; unreadable or stale is unknown; an agent\'s terminal screen unknown; an ssh machine\'s does not count', tb);
  // row B-fb3d: A TERMINAL ON A PAIRED MACHINE. A restart can cost its program (no dtach there, a plain shell, a conversation nobody can name)
  const PAIR = { host: 'dial-lap', _dialDeviceId: 'lap', mode: 'terminal' }, QUIETJOBS = { jobs: { jobs: new Map() }, transfersRunning: () => false, selfUpdating: () => false, terminals: NOTERM, now: N };
  const there = (backend, { G = QF, sess = {}, row = { ...TROW, host: 'dial-lap', name: 'Home server' } } = {}) => G.gather({ sessions: new Map([['p', { ...PAIR, backend, ...sess }]]), rowOf: () => row, machineName: (id) => (id === 'dial-lap' ? 'Lab box' : null), ...QUIETJOBS });
  const pt = [['shell', there('shell')], ['claude', there('claude')], ['codex', there('codex')], ['opencode', there('opencode')], ['antigravity', there('antigravity')]];
  ok(pt.every(([k, g]) => g.look.terminal === null && JSON.stringify(g.named.screen) === (k === 'shell' ? '["Home server (Lab box)"]' : '["Home server"]') && g.named.shellUnknown === 0 && HELD.every((k) => k === 'terminal' || g.look[k] === true)),
    'B-fb3d: a terminal on a PAIRED machine, a shell or an agent\'s, is UNKNOWN while it is open and named (a plain shell with its machine\'s name behind: every one is called «Terminal»), and it is the only fact that is not held', pt);
  const nameAt = (machineName, sess = {}) => QF.gather({ sessions: new Map([['p', { ...PAIR, backend: 'shell', hostName: 'Old name', ...sess }]]), rowOf: () => ({ ...TROW, host: 'dial-lap', name: 'Terminal' }), ...QUIETJOBS, machineName }).named.screen[0];
  const names = [nameAt(() => 'New name'), nameAt(() => null), nameAt(() => { throw new Error('held'); }), nameAt(null), nameAt(() => null, { hostName: null })];
  ok(JSON.stringify(names) === '["Terminal (New name)","Terminal (Old name)","Terminal (Old name)","Terminal (Old name)","Terminal"]', 'B-fb3d (r15465): the machine\'s name is its record\'s, a renamed one\'s new name; the kept copy where the record does not answer; none known: the terminal\'s own name alone', names);
  const norow = there('shell', { row: null, sess: { name: 'Home server' } });
  ok(norow.look.terminal === null && norow.look.turn === true && JSON.stringify(norow.named.screen) === '["Home server (Lab box)"]', 'B-fb3d: such a terminal with no row of its own is unknown and named too, never passed over', norow);
  const driven = there('claude', { row: { ...TROW, host: 'dial-lap', name: 'Home server', heldPrompts: 1, browser: { drivenBy: 'person', viewers: 0, personBrowsing: false } } }).look;
  ok(driven.queue === false && driven.browser === false && driven.terminal === null, 'B-fb3d: what lives in THIS hub breaks quiet for it as before: a prompt held for it, its agent browser driven by a person', driven);
  const signIn = { sess: { _purpose: 'sign-in', _userInputAt: N - 60000 } }, si = there('shell', signIn);
  ok(si.look.terminal === true && si.named.screen.length === 0 && si.stamps.person === N - 60000, 'B-fb3d: the terminal a SIGN-IN on that machine opened holds no pod once no page shows it (no list names it: nobody could end it); the person\'s input there still counts', si);
  const shown = there('shell', { sess: { _purpose: 'sign-in', clients: new Map([[{}, {}]]) } });
  ok(shown.look.terminal === null && shown.named.screen.length === 1, 'B-fb3d: while a page shows it, it is a terminal like any other: unknown and named', shown);
  {   // …and a page that CLOSES leaves that set (主开发 r15471): the hub's own close handler (src/ws-handler.js), run over this session with stand-ins
    const WSH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), head = "    ws.on('close', () => {\n", at = WSH.indexOf(head), end = WSH.indexOf('\n    });\n', at), DEL = '          session.clients.delete(ws);\n';
    const body = at > 0 && end > at ? WSH.slice(at + head.length, end) : '';
    const closed = (text) => {
      const ws = {}, s = { ...PAIR, backend: 'shell', _purpose: 'sign-in', clients: new Map([[ws, {}]]) }, sessions = new Map([['p', s]]), look = () => QF.gather({ sessions, rowOf: () => ({ ...TROW, host: 'dial-lap', name: 'Terminal' }), ...QUIETJOBS }).look.terminal, before = look();
      new Function('ws', 'attachedSessions', 'activeSessions', 'SHOWN', 'LOAD_LINE', 'getDesign', 'resizeSessionToMin', '_copyViews', 'require', text)(ws, new Set(['p']), sessions, { noteGone() { } }, { dropSocket() { } }, null, () => { }, new Map(), () => ({ socketClosed() { }, dropJsonlViews() { } }));
      return [before, look()];
    };
    const g = closed(body), red = closed(body.split(DEL).length === 2 ? body.replace(DEL, '') : 'throw new Error("the removal is not there once");');
    ok(WSH.split(head).length === 2 && g[0] === null && g[1] === true, 'B-fb3d: the page that shows a sign-in\'s terminal CLOSES: the hub\'s own close handler takes it out of the session\'s pages, and the terminal holds the pod no longer', g);
    ok(red[0] === null && red[1] === null, 'RED CONTROL: a close that leaves the page in that set keeps the pod held by a terminal nobody can see', red);
  }
  const QC = M.load(QF_REL, anchored(QF_SRC, "!!s._dialDeviceId && (s.mode || 'terminal') !== 'chat' && ", '!!s._dialDeviceId && ', 'B-fb3d a paired chat is no terminal'), 'puq-gather-chat');
  ok(lookOf({ ...CHAT, host: 'dial-lap' }, { host: 'dial-lap', _dialDeviceId: 'lap' }, {}, QC).terminal === null, 'RED CONTROL: a gatherer that does not look at the mode holds the pod for a CHAT on a paired machine, which its agent holds');
  const QS = M.load(QF_REL, anchored(QF_SRC, " && !(s._purpose === 'sign-in' && !(s.clients && s.clients.size > 0));", ';', 'B-fb3d the sign-in terminal'), 'puq-gather-signin');
  ok(there('shell', { ...signIn, G: QS }).look.terminal === null, 'RED CONTROL: without that exception a sign-in\'s left-over terminal holds the pod, on no list and on no page');
  const QP = M.load(QF_REL, anchored(QF_SRC, "      if (there) { unknown('terminal'); named.screen.push(thereName(r, s, machineName)); continue; }   // B-fb3d: a restart can cost its program\n", '', 'B-fb3d the paired terminal'), 'puq-gather-paired');
  ok(there('shell', { G: QP }).look.terminal === true, 'RED CONTROL: a gatherer that takes a paired terminal for a chat there reads it as quiet');
  const QN = M.load(QF_REL, anchored(QF_SRC, "if (there) { unknown('terminal'); named.screen.push(thereName(r, s, machineName)); } else if (!paired) unknown('turn');", "if (!paired) unknown('turn');", 'B-fb3d the terminal with no row'), 'puq-gather-norow');
  ok(there('shell', { G: QN, row: null }).look.terminal === true, 'RED CONTROL: one that passes a rowless paired terminal over reads it as quiet');
  // what the POD does with it: the real gatherer's answer under the real engine, the road open and nothing else in the way
  for (const [label, G] of [['the gatherer', QF], ['RED', QP]]) {
    const svc = await serviceOf({ state: 'held' });
    const facts = { now: there('shell', { G }) }, s = await serve({ road: svc.road, facts });
    openRoad(s);
    const said = () => s.pushes.some((p) => p.state === 'announced'), n0 = s.looks.n;
    await until(() => (label === 'RED' ? said() : s.looks.n >= n0 + 3), 3000);
    const v = s.view();
    if (label === 'RED') ok(said(), 'RED CONTROL: with that gatherer the pod ANNOUNCES its restart over the open paired terminal', v);
    else ok(!said() && s.looks.n >= n0 + 3 && v.state === 'overdue' && v.quietRoad.quiet === false && v.quietRoad.why === 'screen' && v.quietRoad.heldBy === 'Home server (Lab box)' && v.quietRoad.since === null, 'B-fb3d: a pod with a paired terminal open announces nothing and says which one holds it (its name and its machine\'s, on the pod\'s own page)', v);
    if (label !== 'RED') {   // …and beside another terminal (主开发 r15471): what the page names, on the same pod
      const two = (other, row, seen, { first = true, machineName = () => 'Lab box' } = {}) => QF.gather({ sessions: new Map([...(first ? [['p', { ...PAIR, backend: 'shell' }]] : []), ['q', other]]), rowOf: (id) => (id === 'p' ? { ...TROW, host: 'dial-lap', name: 'Terminal' } : row), machineName, ...QUIETJOBS, terminals: { ...NOTERM, seen: (id) => (id === 'q' ? seen : null) } });
      const saw = async (g) => { facts.now = g; const n = s.looks.n; await until(() => s.looks.n >= n + 3, 3000); return { ...s.view().quietRoad, screen: g.named.screen, shell: g.named.shell }; };
      const data = [{ ...PAIR, backend: 'claude' }, { ...TROW, host: 'dial-lap', name: 'Data pipeline' }, null], N80 = 'N'.repeat(80), M60 = 'M'.repeat(60);
      const busy = await saw(two({ ...SH }, { ...TROW, name: 'Build' }, { busy: true, at: N })), pair = await saw(two(...data)), lone = await saw(two(...data, { first: false }));
      const long = await saw(two({ ...PAIR, backend: 'shell' }, { ...TROW, host: 'dial-lap', name: N80 }, null, { first: false, machineName: () => M60 }));
      ok(busy.why === 'terminal' && busy.heldBy === 'Build' && JSON.stringify(busy.screen) === '["Terminal (Lab box)"]', 'B-fb3d: beside a BUSY SHELL of the pod the page names the busy shell (its program is the one that would be cut)', busy);
      ok(pair.why === 'screen' && pair.heldBy === 'Terminal (Lab box)' && JSON.stringify(pair.screen) === '["Terminal (Lab box)","Data pipeline"]' && lone.why === 'screen' && lone.heldBy === 'Data pipeline' && !said(), 'B-fb3d: beside a SECOND paired terminal it names the first; the other is named once that one is gone', { pair, lone });
      ok(long.heldBy === `${N80} (${M60})`, 'B-fb3d: the longest name and the longest machine\'s name reach the page whole', long);
    }
    await s.close();
  }
  const scr = QF.gather({ sessions: new Map([['a', { backend: 'claude', mode: 'terminal' }], ['b', { ...SH }]]), rowOf: (id) => (id === 'a' ? { ...TROW, name: 'Data pipeline' } : TROW), terminals: { kick() {}, seen: (id) => (id === 'b' ? { busy: null, at: N } : null) }, now: N });
  ok(scr.look.terminal === null && JSON.stringify(scr.named.screen) === '["Data pipeline"]' && scr.named.shellUnknown === 1, 'r8242: an agent\'s own terminal screen left open is unknown AND named (its conversation\'s name, for the pod\'s own page); a shell read as unknown is never named as one', scr);
  const QR = M.load(QF_REL, anchored(QF_SRC, "          else if (t.busy === true) { no('terminal'); named.shell.push(nameOf(r, s)); }   // r8259: a busy shell named (the pod's own page)\n", '', 'r8207 (4) the busy shell'), 'puq-gather-busy');
  ok(lookOf(TROW, SH, { terminals: { kick() {}, seen: () => ({ busy: true, at: N }) } }, QR).terminal === true, 'RED CONTROL: a gatherer that does not judge the shell reads a silent build as quiet');
  const asked = [];
  const sess = new Map([['s1', { ...SH }], ['s2', { ...SH, _childPid: 4343 }], ['s3', { ...SH, _childPid: 4444 }], ['s4', { backend: 'shell', mode: 'terminal' }], ['c', { backend: 'claude', mode: 'chat', _childPid: 99 }]]);
  await QF.refreshTerminals(sess, { readChildren: (pid) => { asked.push(pid); return pid === 4242 ? [5000] : pid === 4343 ? [] : new Promise(() => {}); }, readProc: () => null, now: () => N, readMs: 50 });   // stand-in readers only: no leg reads the machine's own /proc
  const seenOf = (id) => QF.terminalSeen(id) && QF.terminalSeen(id).busy;
  ok(JSON.stringify(asked.sort()) === JSON.stringify([4242, 4343, 4444]) && seenOf('s1') === true && seenOf('s2') === false && seenOf('s3') === null && seenOf('s4') === null && QF.terminalSeen('c') === null,
    'the terminals\' pass (off the loop, bounded): only shell terminals are read, by their own program\'s pid; children ⇒ busy, none ⇒ idle, a read past its bound or no pid ⇒ unknown', { asked, s1: seenOf('s1'), s2: seenOf('s2'), s3: seenOf('s3'), s4: seenOf('s4') });
  const job = (j) => lookOf(CHAT, {}, { jobs: { jobs: new Map([['j', j]]) } });
  const jb = [['a task running', job({ kind: 'task', state: 'running' }).task, false], ['a service running (starts again by itself)', job({ kind: 'service', state: 'running' }).task, true], ['a task done', job({ kind: 'task', state: 'done' }).task, true],
    ['a schedule due in 10 minutes', job({ kind: 'schedule', nextFireAt: N + 10 * 60000 }).schedule, false], ['a schedule due in 40 minutes', job({ kind: 'schedule', nextFireAt: N + 40 * 60000 }).schedule, true],
    ['no jobs handle', lookOf(CHAT, {}, { jobs: null }).task, null]].filter(([, got, want]) => got !== want);
  ok(jb.length === 0, 'tasks and schedules both ways; no jobs handle ⇒ unknown', jb);
  const one = (o) => lookOf(CHAT, {}, o);
  const xb = [['a transfer running', one({ transfersRunning: () => true }).transfer, false], ['none', one({ transfersRunning: () => false }).transfer, true], ['unknown', one({ transfersRunning: () => null }).transfer, null],
    ['a transfer read that threw', one({ transfersRunning: () => { throw new Error('x'); } }).transfer, null], ['no transfer handle', one({ transfersRunning: undefined }).transfer, null],
    ['an update running', one({ selfUpdating: () => true }).updating, false], ['no update', one({ selfUpdating: () => false }).updating, true], ['no update handle', one({ selfUpdating: undefined }).updating, null],
    ['no working hours stated (a named choice: held)', one({ offHours: { tz: '' }, hoursVerdict: () => ({ state: 'inside' }) }).hours, true], ['inside the stated hours', one({ offHours: { tz: 'UTC' }, hoursVerdict: () => ({ state: 'inside' }) }).hours, false],
    ['outside them', one({ offHours: { tz: 'UTC' }, hoursVerdict: () => ({ state: 'outside' }) }).hours, true], ['the off-hours guard switched off (a named choice: held)', one({ offHours: { tz: 'UTC', enabled: false }, hoursVerdict: () => ({ state: 'off' }) }).hours, true], ['hours not readable', one({ offHours: { tz: 'Mars/Base' }, hoursVerdict: () => ({ state: 'unparseable' }) }).hours, null]].filter(([, got, want]) => got !== want);
  ok(xb.length === 0, 'a transfer, an update and the stated hours, both ways; every absent handle unknown', xb);
  const none = QF.gather({ now: N }).look;
  ok(['waiting', 'turn', 'queue', 'cli', 'terminal', 'browser', 'task', 'schedule', 'transfer', 'updating'].every((k) => none[k] === null), 'no source handed at all: every fact UNKNOWN — never quiet', none);
  const st = QF.gather({ sessions: new Map([['a', { _userInputAt: N - 5, _draftEditAt: N - 3, _lastPtyDataAt: N - 7 }]]), rowOf: () => CHAT, terminals: NOTERM, now: N }).stamps;
  ok(st.person === N - 3 && st.terminal === N - 7, 'the stamps: a person\'s input or draft, a terminal\'s byte (the latest of each)', st);
  // EACH FIELD's NAME PINNED TO ITS REAL MAKER: the row's (src/server/conversation-facts.js liveRow and browserOf) and the session's
  const CFS = fs.readFileSync(path.join(REPO, 'src/server/conversation-facts.js'), 'utf8');
  const made = (f) => new RegExp(`(?:\\br\\.${f}\\s*=[^=]|[{,(]\\s*${f}\\s*[:,}])`).test(CFS);
  const ROWF = ['turn', 'asks', 'heldPrompts', 'handover', 'background', 'timers', 'goal', 'continue', 'browser', 'mode', 'host', 'drivenBy', 'viewers', 'personBrowsing', 'known'];
  ok(ROWF.every(made), `the ${ROWF.length} row fields the gatherer reads are each MADE by the row's maker (a renamed field would read as held)`, ROWF.filter((f) => !made(f)));
  const SESSF = { _userInputAt: ['src/server/user-input.js', 'src/ws-handler.js'], _draftEditAt: ['src/ws-handler.js'], _lastPtyDataAt: ['src/server/session-stdout.js'], _streamingKind: ['src/server/stdout/claude-stream-json.js'], _childPid: ['src/server/webui-pids.js'], isTmuxView: ['src/ws-handler.js'] };
  const sessBad = Object.entries(SESSF).filter(([f, files]) => !files.some((x) => new RegExp(`(?:\\.${f}\\s*=[^=]|[{,]\\s*${f}\\s*:)`).test(fs.readFileSync(path.join(REPO, x), 'utf8'))));
  ok(sessBad.length === 0, 'and the session fields: each set by its maker (the input, the draft, the pty bytes, the stream\'s kind, the pid pass, the tmux view)', sessBad);
  const WSC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), DIAL = fs.readFileSync(path.join(REPO, 'src/spawn/dial.js'), 'utf8'), iT = DIAL.indexOf('async function terminal()'), iC = DIAL.indexOf('async function chat()');   // the TERMINAL's own start: the chat's sets the same field
  const DEVF = [['a start (src/spawn/dial.js terminal)', iT > 0 && iC > iT ? DIAL.slice(iT, iC) : '', /\bsession\._dialDeviceId\s*=\s*h\.deviceId/], ['a hub restart (src/server/boot-restore.js)', fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8'), /\b_dialDeviceId:\s*meta\.dialDeviceId/],
    ['its record (src/ws-create.js)', WSC, /\bdialDeviceId:\s*session\._dialDeviceId/], ['a sign-in\'s start', WSC, /\b_purpose:\s*DAY_ONE\.knownPurpose\(data\.purpose\)/], ['a sign-in after a hub restart', fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8'), /\b_purpose:\s*\(\/\^\(sign-in\|install:[^\n]*\.exec\(meta\.purpose\)/], ['the pages that show it', WSC, /\bclients:\s*new Map\(/],
    ['a restored one, shown by no page yet', (/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/.exec(fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8')) || [''])[0], /\bclients: new Map\(\),/]].filter(([, src, re]) => !re.test(src)).map(([n]) => n);
  ok(DEVF.length === 0, 'B-fb3d: the paired device\'s field is set by BOTH its makers, a start and a hub restart, over its record; the sign-in\'s mark and the pages by theirs (one renamed would read as no paired terminal)', DEVF);
  // the wiring's source: the clock and the stated hours read AT EACH LOOK (inside the registered function), the transfers of every kind
  // THE WIRING's SOURCE, behaviourally (r8259): called twice with two clocks and two settings — each call reads its own; every
  // transfer kind and the DAV door's stamp reach the facts (sessions null: no pass is started, nothing of the machine is read)
  let clockNow = N, set = { 'channels.offHoursTz': 'UTC' }, dav = { inFlight: 0, actAt: N - 5 };
  const seenAt = [];
  const src = QF.sourceOf({ sessions: null, rowOf: null, jobs: { jobs: new Map() }, files: () => ({ transfersRunning: () => false }), channels: () => null, dav: () => dav, selfUpdating: () => false,
    setting: (k) => set[k], hoursVerdict: (g, at) => { seenAt.push([g.tz, at]); return { state: g.tz === 'UTC' ? 'inside' : 'off' }; }, now: () => clockNow });
  const c1 = src(); clockNow = N + 3600000; set = { 'channels.offHoursTz': 'Asia/Tokyo' }; dav = { inFlight: 1, actAt: N + 1000 };
  const c2 = src();
  ok(JSON.stringify(seenAt) === JSON.stringify([['UTC', N], ['Asia/Tokyo', N + 3600000]]) && c1.look.hours === false && c2.look.hours === true && c1.stamps.dav === N - 5 && c2.stamps.dav === N + 1000 && c1.look.transfer === true && c2.look.transfer === false,
    'the wiring\'s source reads the clock and the stated hours AT EACH CALL (two calls, two clocks, two settings), the DAV door\'s stamp and a request in flight there', { seenAt, h: [c1.look.hours, c2.look.hours], dav: [c1.stamps.dav, c2.stamps.dav], tr: [c1.look.transfer, c2.look.transfer] });
  const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/register\(require\('\.\/pod-update-quiet-facts\.js'\)\.sourceOf\(\{[\s\S]{0,900}files: \(\) => require\('\.\.\/routes\/files\.js'\)[\s\S]{0,200}channels: [\s\S]{0,200}dav: \(\) => require\('\.\.\/webdav\.js'\)\.davState\(\)[\s\S]{0,300}setting: \(k\) => serverSetting\(k\)/.test(WIRE),
    'and the hub\'s wiring registers exactly that source with its real handles (files, the channels engine, the DAV door, the settings)');
  ok(/register\(require\('\.\/pod-update-quiet-facts\.js'\)\.sourceOf\(\{[\s\S]{0,1400}machineName: \(id\) => hosts\.nameOf\(id\),\n\}\)\)/.test(WIRE), '…and the machine\'s name from its record by id');
  // WORK ON THE MACHINE (r8259 (A)): a PURE verdict over MADE-UP tables — no leg burns CPU to form it, no leg reads the machine's /proc
  const ST = (pid, comm, ut, st, start, cut = 0, cst = 0) => `${pid} (${comm}) S 1 1 1 0 -1 4194560 100 0 0 0 ${ut} ${st} ${cut} ${cst} 20 0 1 0 ${start} 1000 10 18446744073709551615`;
  const ps = QF.parseStat(ST(4242, 'my (odd) prog', 300, 50, 777)), garbled = QF.parseStat('garbage');
  ok(!!ps && ps.pid === 4242 && ps.comm === 'my (odd) prog' && ps.cpu === 350 && ps.start === 777 && garbled === null, 'a stat line read: its number, its name (spaces and parentheses kept), its start, its two CPU counters; anything else is no row', ps);
  const T = (at, rows) => ({ at, rows: new Map(rows.map(([pid, comm, cpu, start]) => [pid, { comm, cpu, start }])) });
  const prev = T(0, [[10, 'idle', 500, 1], [11, 'train', 1000, 2], [12, 'gone', 50, 3], [13, 'reused', 9000, 4], [1, 'hub', 0, 1]]);
  const next = T(300000, [[10, 'idle', 510, 1], [11, 'train', 1700, 2], [13, 'reused', 40, 99], [14, 'fresh', 900, 50], [15, 'quietnew', 3, 51], [1, 'hub', 99999, 1]]);
  const v = QF.workOf(prev, next, { own: new Set([1]) });
  ok(v.work === true && JSON.stringify(v.names) === JSON.stringify(['fresh (14)', 'train (11)']), 'over 2 % of the time between the passes is WORK, the largest first: a process that grew (train: 7 s of 300 s) and a new one (fresh: 9 s); not one that barely grew (idle: 0.1 s), a number reused with another start (by all it has: 0.4 s), a gone one, a quiet new one, or the hub\'s own', v);
  const edge = QF.workOf(T(0, [[20, 'edge', 0, 1]]), T(100000, [[20, 'edge', 200, 1]]), {}), over = QF.workOf(T(0, [[20, 'edge', 0, 1]]), T(100000, [[20, 'edge', 201, 1]]), {});
  ok(edge.work === false && over.work === true, 'the bound itself is not work; one tick over it is (2 s of 100 s)', { edge, over });
  ok(QF.workOf(null, next).work === null && QF.workOf(prev, null).work === null && QF.workOf(next, next).work === null, 'no previous pass, an unread pass, or no time between them: UNKNOWN (never quiet)');
  // r8270 (1): work made of many short processes — the parent's own counters stand still, its ended children's grow (fields 16 + 17)
  const TL = (at, lines) => ({ at, rows: new Map(lines.map((l) => { const r = QF.parseStat(l); return [r.pid, r]; })) });
  const make0 = TL(0, [ST(30, 'make', 100, 10, 5, 0, 0)]), make1 = TL(300000, [ST(30, 'make', 100, 10, 5, 600, 150)]), still = TL(300000, [ST(30, 'make', 100, 10, 5, 0, 0)]);
  const mk = QF.workOf(make0, make1, {}), st0 = QF.workOf(make0, still, {});
  ok(mk.work === true && JSON.stringify(mk.names) === '["make (30)"]' && st0.work === false, 'r8270 (1): a parent whose own counters stand still while its ended children\'s grow (a build, a test run, a shell loop of short workers) is WORK; one where nothing grows is not', { mk, st0 });
  // r8270 (2): a stat line unread for another reason than its process being gone makes the WHOLE pass unknown
  const tbl = (fail) => QF.procTable({ readDir: async () => ['1', '2', 'self', 'net'], readStat: async (p) => { if (p === '2' && fail) throw Object.assign(new Error(fail), { code: fail }); return p === '2' && fail === 'garbled' ? 'not a stat line' : ST(Number(p), 'p' + p, 1, 1, 1); } });
  const okT = await tbl(null), goneT = await tbl('ENOENT'), srchT = await tbl('ESRCH'), accT = await tbl('EACCES'), ioT = await tbl('EIO');
  const garbT = await QF.procTable({ readDir: async () => ['1', '2'], readStat: async (p) => (p === '2' ? 'not a stat line' : ST(1, 'p1', 1, 1, 1)) });
  const manyT = await QF.procTable({ max: 1, readDir: async () => ['1', '2'], readStat: async (p) => ST(Number(p), 'p', 1, 1, 1) }), noDir = await QF.procTable({ readDir: async () => { throw Object.assign(new Error('no proc'), { code: 'ENOENT' }); } });
  ok(okT instanceof Map && okT.size === 2 && goneT instanceof Map && goneT.size === 1 && srchT instanceof Map && srchT.size === 1 && accT === null && ioT === null && garbT === null && manyT === null && noDir === null,
    'r8270 (2): a process GONE between the list and its read is left out; any other unread or garbled stat line, more than the bound, or no /proc makes the WHOLE pass unknown — never silently left out', { ok: okT && okT.size, gone: goneT && goneT.size, acc: accT, io: ioT, garb: garbT, many: manyT, noDir });
  const passes = [new Map([[11, { comm: 'train', cpu: 1000, start: 2 }]]), new Map([[11, { comm: 'train', cpu: 1700, start: 2 }]]), null];
  let clk = N;
  const machine = async () => { await QF.refreshMachine(new Map(), { readChildren: () => [], readProc: () => passes.shift(), now: () => clk, own: new Set() }); return QF.machineWork(); };
  const m1 = await machine(); clk += 300000; const m2 = await machine(); clk += 300000; const m3 = await machine();
  ok(m1.work === null && m2.work === true && JSON.stringify(m2.names) === '["train (11)"]' && m3.work === null, 'the pass keeps the last table in memory: the first pass is a baseline (unknown), the next judges by it, an unread pass is unknown', { m1, m2, m3 });
  const wl = (w) => lookOf(CHAT, {}, { terminals: { kick() {}, seen: () => null, work: () => w } });
  const wb = [['work measured', wl({ work: true, names: ['train (11)'], at: N }).work, false], ['no work measured', wl({ work: false, names: [], at: N }).work, true], ['the pass unread', wl({ work: null, names: [], at: N }).work, null], ['a verdict older than two looks', wl({ work: false, names: [], at: N - QF.TERM_KEEP_MS - 1 }).work, null]].filter(([, got, want]) => got !== want);
  ok(wb.length === 0, 'the work fact: measured work breaks quiet, none holds it, an unread or stale pass is unknown', wb);
  // THE DAV DOOR (r8259 (B)), one leg each way: a listing or a probe stamps nothing; a file carried stamps activity and runs as a
  // transfer while its request lasts (the real door over loopback, a scratch share, a stand-in token)
  {
    const WD = require(path.join(REPO, 'src/webdav.js'));
    const share = fs.realpathSync(fs.mkdtempSync(path.join(ROOT, 'dav-share-'))); fs.writeFileSync(path.join(share, 'a.txt'), 'hello');
    const dapp = express(); WD.registerWebdav(dapp, { tokens: { resolve: (t) => (t === 'vsmt_puq_leg' ? { mode: 'rw', root: share } : null) } });
    const dsrv = http.createServer(dapp); await new Promise((r) => dsrv.listen(0, '127.0.0.1', r));
    const dport = dsrv.address().port, AUTH = { authorization: 'Bearer vsmt_puq_leg' };
    const dav = (method, p, headers = {}) => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port: dport, method, path: p, headers: { ...AUTH, ...headers } }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); }); q.on('error', () => resolve(0)); q.end(); });
    const a0 = WD.davState().actAt;
    const pf = await dav('PROPFIND', '/dav/', { depth: '1' }), op = await dav('OPTIONS', '/dav/');
    const a1 = WD.davState();
    const t0 = Date.now(); const gt = await dav('GET', '/dav/a.txt');
    const a2 = WD.davState();
    ok(pf === 207 && op === 200 && a1.actAt === a0 && a1.inFlight === 0 && gt === 200 && a2.actAt >= t0 && a2.inFlight === 0, 'the DAV door: a listing and a probe stamp NOTHING (a mount asking whether the pod is there never holds it back); a file read stamps activity', { pf, op, gt, a0, a1, a2 });
    const put = http.request({ host: '127.0.0.1', port: dport, method: 'PUT', path: '/dav/b.txt', headers: { ...AUTH, 'content-length': 10 } });
    const done = new Promise((r) => { put.on('response', (res) => { res.resume(); res.on('end', () => r(res.statusCode)); }); put.on('error', () => r(0)); });
    put.write('12345');
    const during = await until(() => WD.davState().inFlight === 1, 3000);
    put.end('67890');
    const code = await done; await until(() => WD.davState().inFlight === 0, 3000);
    ok(during && (code === 201 || code === 204) && WD.davState().inFlight === 0 && fs.readFileSync(path.join(share, 'b.txt'), 'utf8') === '1234567890', 'a file written through the DAV door is a transfer IN FLIGHT while its request lasts, and no longer once it ends', { during, code, st: WD.davState() });
    await new Promise((r) => dsrv.close(() => r()));
  }
  const OPS = fs.readFileSync(path.join(REPO, 'src/server/ops-routes.js'), 'utf8');
  const sun = (/function selfUpdatingNow\(\) \{([^\n]*)\}/.exec(OPS) || [])[1] || '';
  ok(/exitCode === null/.test(sun) && /signalCode === null/.test(sun) && !/kill/.test(sun), 'r8207 (7): «updating» ends when the update\'s child has ended — its own exit state, no signal sent', sun);
}

// ═══ ⑤ THE BACK STRIP, THE DOORS, THE WORDS, THE LAWS ═══
console.log('⑤ the strip after a restart nobody pressed; the doors are a person\'s; the words; the laws');
{
  const s = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id }, flag: { v: 1, targetId: T.id, firstShownAt: NOW0 - 72 * H, wish: { by: 'quiet', at: NOW0 - H } } });
  await sleep(50);
  const v = s.view();
  ok(v.state === 'done' && v.variant === 'quiet' && v.doneAt === NOW0, 'back after a restart nobody pressed: ONE strip, «updated on {date}»', v);
  const r = await s.post('/api/pod-update/ack', {});
  ok(r.status === 200 && s.view().variant === undefined && s.view().state === 'done', 'its [OK]: the strip goes (ackAt kept on the flag)', { r, v: s.view() });
  await s.close();
}
{
  const svc = await serviceOf({ state: 'held' });   // a pod WITH the release road (no road: no announcement at all, the leg below ④); the ceiling holds, nothing released
  const s = await serve({ road: svc.road });
  openRoad(s);
  const bearer = await s.postAs('/api/pod-update/later', { id: T.id }, { authorization: 'Bearer vs_made_up_token' });
  const active = await s.postAs('/api/pod-update/active', { id: T.id }, { authorization: 'Bearer vs_made_up_token' });
  ok(bearer.status === 403 && active.status === 403, 'later and active are a PERSON\'s doors: a token is refused (403)', { bearer, active });
  const ping = await s.post('/api/pod-update/active', { id: T.id, unsaved: true });
  await sleep(60);
  ok(ping.status === 200 && s.view().state === 'overdue' && s.view().quietRoad.why === 'unsaved', 'a page\'s ping saying «unsaved work» breaks quiet, by its word', s.view().quietRoad);
  await s.close();
}
{
  const page = fs.readFileSync(path.join(REPO, 'src/lib/pod-update.js'), 'utf8');
  const m = /const QUIET_WHY_WORDS = Object\.freeze\(\{([\s\S]*?)\}\);/.exec(page);
  const pairs = m ? Object.fromEntries([...m[1].matchAll(/(\w+): '([^']*)'/g)].map((x) => [x[1], x[2]])) : null;
  ok(!!pairs && JSON.stringify(Object.keys(pairs).sort()) === JSON.stringify(Object.keys(POD.QUIET_WHY).sort()) && Object.entries(pairs).every(([k, v]) => POD.QUIET_WHY[k] === v), 'the page\'s closed «why» words EQUAL the model\'s (copied, never required)', pairs);
  // THE COST DIALOG's PROMISES ABOUT TERMINALS (主开发 r15471), word for word in three languages: a changed promise is read again by who changes it
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const COST = (/const COST = Object\.freeze\(\[([\s\S]*?)\n\]\);/.exec(page) || ['', ''])[1], group = (name) => { const i = COST.indexOf(`['${name}', [`); return i < 0 ? '' : COST.slice(i, COST.indexOf('\n  ]],', i)); };
  const PROMISES = [
    ['What stops', 'Terminals on this pod close for good. A terminal cannot be resumed and its earlier output is not shown again; a new one must be opened.', '这个 pod 上的终端会彻底关闭。终端无法恢复，之前的输出也不会再显示；需要打开一个新的。', 'この pod のターミナルは完全に閉じます。ターミナルは再開できず、以前の出力も再び表示されません。新しく開く必要があります。'],
    ['What is kept', 'A chat running on a paired machine keeps running there. After the restart it shows as stopped; Resume joins the same running chat.', zhSays('A chat running on a paired machine keeps running there. After the restart it shows as stopped; Resume joins the same running chat.'), 'ペアリング済みのマシンで実行中のチャットは、そこで実行を続けます。再起動後は停止中と表示されます。「再開」で同じ実行中のチャットにつながります。'],
    ['What is kept', 'A terminal on a paired machine is kept where that machine has dtach and the terminal runs Claude Code or a resumed conversation. Any other terminal there is lost.', zhSays('A terminal on a paired machine is kept where that machine has dtach and the terminal runs Claude Code or a resumed conversation. Any other terminal there is lost.'), 'ペアリング済みのマシンのターミナルは、そのマシンに dtach があり、ターミナルで Claude Code または再開した会話が動いている場合に残ります。そこにあるその他のターミナルは失われます。'],
  ];
  const broken = PROMISES.filter(([g, en, zh, ja]) => !group(g).includes(`'${en}'`) || ZH[en] !== zh || JA[en] !== ja).map(([g, en]) => [g, en.slice(0, 60), ZH[en], JA[en]]);
  ok(broken.length === 0, 'the cost dialog\'s three sentences about terminals and chats on machines, each in its group, English, Chinese and Japanese', broken);
  const screen = /overdueScreen: "([^"]*)"/.exec(page), sEn = screen ? screen[1] : '';
  ok(sEn.endsWith('End it, or update now.') && String(ZH[sEn] || '').endsWith('结束它，或立即更新。') && String(JA[sEn] || '').endsWith('それを終了するか、今すぐ更新してください。'), 'the strip\'s sentence for an open terminal screen says «End it»: a plain shell is no conversation', { sEn, zh: ZH[sEn], ja: JA[sEn] });
  const code = ENG_SRC.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
  ok(!/require\(['"][^'"]*(deliver|conversation-deliver|user-input|wake|turn)[^'"]*['"]\)/.test(code) && !/\bdeliver\w*\(|startTurn|wake\w*\(/.test(code), 'the road delivers to no conversation, wakes no agent and starts no turn (the engine\'s code holds no such door)');
}
for (const s of opened) { try { await s.close(); } catch { } }
{   // 主开发 r13610: a request nobody signed that reached a stand-in in a REAL leg (not the planted ones) is said, never silent
  const strays = services.filter((x) => !x.planted).reduce((n, x) => n + x.others.length, 0);
  if (strays) console.log(`NOTE test-pod-update-quiet: ${strays} request(s) nobody signed reached a stand-in's port (another program's, on a port handed out again) — kept apart, no leg read one as a call`);
}
for (const s of services) { try { await s.close(); } catch { } }
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(r.pass === true, 'mutant-copy census: ' + r.name, r.pass ? undefined : r.detail);
console.log(fail ? `\nFAIL (${fail} failed, ${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
