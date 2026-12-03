#!/usr/bin/env node
// test-pod-update-quiet — row B-079b unit U7, THE QUIET RULE (主开发 r7872 / r7875; memo «THE QUIET RULE», states 4 / 5 / 8; memo-3
// :149-155, :204). FAST and in-process: the real engine (src/server/pod-update-engine.js) on a loopback express app, an injected
// clock, an injected source of the quiet facts, a store writer stand-in, the K2 fake release service on 127.0.0.1 (every request opened
// with the wire's own openRequest). Every seed is made at run time; every name is made up; nothing leaves the box.
// THE LEGS (each with its red where one can bite):
//   the road closed before its opening (asked; the promise's date = the opening); the 48-hour floor (PURE)
//   OVERDUE → ANNOUNCED → the quiet wish through THE SAME signed call a press makes (the service cannot tell them apart)
//   any activity cancels the announcement; each fact of the list breaks quiet, an unknown is not quiet, a hub up under 2 h is not
//   quiet, 2 h held WITHOUT A BREAK — RED: a verdict that skips the list reads quiet
//   «Not now» holds 24 hours; the owner's ceiling (held) — the retry re-judges quiet LIVE and a person back takes the wish down —
//   RED: a retry that does not look again calls a second time
//   the service no longer releases (its end, or refused closed): no announcement, the strip promises nothing «by itself»
//   the back strip after a restart nobody pressed, and its [OK]; the three doors are a PERSON's (a token is refused)
//   the page's closed «why» words EQUAL the model's; the road delivers to no conversation and starts no turn (the engine's code)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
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
async function serviceOf(mode = { state: 'released' }) {
  const s = { asked: 0, opened: [], mode };
  s.server = http.createServer((req, res) => {
    const parts = []; req.on('data', (c) => parts.push(c));
    req.on('end', () => {
      s.asked++;
      s.opened.push(W.openRequest(Buffer.concat(parts), { pubOf: (who) => (who === 'pod-a' ? PUB : null), crypto }));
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
/** one engine: the clock, the facts and the store are the leg's */
async function serve(o = {}) {
  const clock = o.clock || { t: NOW0 };
  const facts = o.facts || { now: ALL_HELD() };
  const writer = o.writer || writerOf();
  if (o.flag) writer.disk = JSON.stringify(o.flag);
  const dataDir = newDir();
  if (o.flag) fs.writeFileSync(path.join(dataDir, ENG.FILE_NAME), JSON.stringify(o.flag));
  const presets = o.presets || presetsOf(o);
  const pushes = [];
  const app = express(); app.use(express.json());
  const eng = (o.mod || ENG).create({ app, dataDir, presets, env: o.env || { ...CLUSTER_ENV }, appVersion: '2.400.0', broadcast: (m) => pushes.push(m), log: { log() {}, warn() {}, error() {} }, now: () => clock.t,
    writer, readStamp: () => Promise.resolve({ version: '9.9.8' }), callLimits: { timeoutMs: 2000, retryMs: 30, jitterMs: 0 },
    quietSource: () => facts.now, upAt: 'upAt' in o ? o.upAt : NOW0 - 3 * H, quietLimits: { tickMs: o.tickMs || 15, announceMs: 40 } });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const call = (method, p, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: { ...(data ? { 'content-type': 'application/json', 'content-length': data.length } : {}), ...headers } }, (res) => {
      let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } resolve({ status: res.statusCode, body: j }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const s = { eng, pushes, writer, clock, facts, presets, view: () => eng.view(), post: (p, body = { id: T.id }) => call('POST', p, body, PAGE), postAs: (p, body, h) => call('POST', p, body, h),
    close: () => new Promise((r) => { eng.stop(); srv.close(() => r()); }) };
  opened.push(s);
  await eng.ready;
  return s;
}
/** the road open: 48 h after the first notice (the deadline is a day ahead) */
const openRoad = (s) => { s.clock.t = NOW0 + 48 * H + 1000; s.presets.poke(); };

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
{
  const svc = await serviceOf({ state: 'held' });   // a pod WITH the release road (no road: no announcement at all, the leg below ④); the ceiling holds, nothing released
  const s = await serve({ road: svc.road });
  openRoad(s);
  await until(() => s.view().state === 'announced', 3000);
  s.facts.now = { ...ALL_HELD(), stamps: { person: s.clock.t, terminal: 0 } };   // a person came back
  const back = await until(() => s.view().state === 'overdue', 3000);
  const fl = flagOn(s.writer);
  ok(back && !(fl && fl.wish), 'ANY activity cancels the announcement: back to overdue, no wish raised', { v: s.view(), fl });
  ok(s.view().quietRoad.why === 'person', 'and the strip says why, in one closed word', s.view().quietRoad);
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
  s.clock.t += 24 * H + 1000; s.presets.poke();
  ok(await until(() => s.view().state === 'announced', 3000), 'after the 24 hours it is announced again at a quiet time');
  await s.close();
}

// ═══ ③ THE OWNER's CEILING (r7875 (3)) ═══
console.log('③ the ceiling holds a quiet wish like a press: quiet judged LIVE at every retry');
for (const [label, mod] of [['the engine', ENG], ['RED', M.load(ENG_REL, anchored(ENG_SRC, "    if (flag && flag.wish && flag.wish.by === 'quiet') lookNow();   // U7 (r7875 (3)): a quiet wish held by the ceiling is judged LIVE at every retry\n", '', 'U7 the live look at a retry'), 'puq-no-relook')]]) {
  const svc = await serviceOf({ state: 'held' });
  const s = await serve({ road: svc.road, mod, tickMs: 600000 });   // the coarse look far away: only the retry's own live look can see the person back
  openRoad(s);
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
  ok(v.state === 'overdue' && v.variant === 'ended' && v.quietRoad.byItself === false && svc.asked === 0, 'past the deadline + 7 days: overdue, variant ended, byItself false, no announcement, no call', v);
  await s.close();
}
{
  const svc = await serviceOf({ state: 'refused', code: 'closed' });
  const s = await serve({ road: svc.road });
  openRoad(s);
  await until(() => svc.asked === 1, 3000);
  await sleep(100);
  const v = s.view();
  ok(v.state === 'waiting' || (v.state === 'overdue' && v.variant === 'ended'), 'the service answered refused, closed: what the pod reads it from (its own answer)', v);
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
  const code = ENG_SRC.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
  ok(!/require\(['"][^'"]*(deliver|conversation-deliver|user-input|wake|turn)[^'"]*['"]\)/.test(code) && !/\bdeliver\w*\(|startTurn|wake\w*\(/.test(code), 'the road delivers to no conversation, wakes no agent and starts no turn (the engine\'s code holds no such door)');
}
for (const s of opened) { try { await s.close(); } catch { } }
for (const s of services) { try { await s.close(); } catch { } }
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(r.pass === true, 'mutant-copy census: ' + r.name, r.pass ? undefined : r.detail);
console.log(fail ? `\nFAIL (${fail} failed, ${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
