#!/usr/bin/env node
// test-window-audit-appender — B-574d U1 (lane bl-windows, 主开发 r6673 R3): THE WINDOWS' AUDIT (data/window-audit.jsonl) has ONE
// appender, the store writer's (src/server/window-audit.js over src/device-audit.js journal) — both engines' lines (the window
// targets engine, origin «vibespace»; the desktop hand-over engine, origin «machine») go through it, never an append on the hub's loop:
//   §1 a verb's line is QUEUED before the verb answers (a synchronous verb: nothing can land in between), the lines keep the verbs'
//      order across the two engines, the file is untouched on the loop (0 synchronous calls on it), and the writer's thread lands
//      exactly the queued lines in that order
//   §2 RED CONTROLS (copies of each engine, the tip's own text with one plant): the release's append on the loop
//      (appendFileSync: one synchronous call a line, the file written before the verb answers) — and a hand-off one turn late
//      (the line not queued when the verb answers)
//   §3 a FAILED append (the file's path a folder: EISDIR) — the verbs answer; the writer says the failure once; the lines stay
//      queued, in order, and the retry lands them all once the storage is back
//   §4 the hub's ordinary stop writes what is queued: the store writer's synchronous flush (the exit's) lands every queued line
//   §5 (主开发 r6741) the screenshot road's re-check answers in the same turn: held ⇒ nothing awaited between it and the answer
// Run: node scripts/test-window-audit-appender.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

// THE COUNTER (test-exit-cost's form) — installed before any src module is loaded: every fs …Sync, outer calls only, on the
// audit file being watched (the store writer's own appends run on its thread: another isolate, never counted here)
let watch = null, depth = 0;
const seen = [];
for (const k of Object.keys(fs)) {
  if (!k.endsWith('Sync') || typeof fs[k] !== 'function') continue;
  const orig = fs[k];
  fs[k] = function (...a) {
    if (depth > 0) return orig.apply(this, a);
    depth++;
    try { return orig.apply(this, a); }
    finally {
      depth--;
      const p = typeof a[0] === 'string' ? path.resolve(a[0]) : null;
      if (watch && p === watch) seen.push(k);
    }
  };
}

const WTE_REL = 'src/server/window-targets-engine.js', DHE_REL = 'src/server/desktop-handover-engine.js';
const WTE = require(path.join(REPO, WTE_REL));
const DHE = require(path.join(REPO, DHE_REL));
const WA = require(path.join(REPO, 'src/server/window-audit.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const M = mutantCopies('window-audit-appender', REPO);
const { ok, report } = checker();
const dirs = [];

const S1 = 'aaaaaaaa-1111-4000-8000-000000000081';
const mkRec = (id) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 });
/** both engines over one data folder (the hub's shape: the same window-audit.jsonl), stand-ins for the keeper and the stream */
async function world(name, { W = WTE, H = DHE, plant = null } = {}) {
  const dir = scratchDir(name); dirs.push(dir);
  if (plant) plant(dir);
  const sessions = new Map([['w-A', { agentToken: 'vsst_A', claudeSessionId: S1, backendSessionId: S1, backend: 'claude', name: 'agent A', mode: 'chat' }]]);
  const records = new Map([['da-one', mkRec('da-one')]]);
  const logs = [];
  const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: () => null, registry: () => [] };
  const win = W.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: sessions, bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn: (l) => logs.push(String(l)), log() { } }, broadcast: () => { } });
  win.boot();
  const dev = { key: 'k1', hostId: 'pc1', sid: 's1', dm: { connect: async () => ({ info: { capabilities: ['desktop-grab', 'desktop-input'] } }) }, platform: 'win32', source: { kind: 'screen', origin: { x: 0, y: 0 } }, stats: null, state: 'connected' };
  const ho = H.create({ dataDir: dir, activeSessions: sessions, tickMs: 0, holderGraceMs: 0, log: { log() { }, warn: (l) => logs.push(String(l)) } });
  ho.setWebrtc({ device: (k) => (k === 'k1' ? dev : null), nudge() { } });
  await ho.give({ hostId: 'pc1', streamKey: 'k1', principal: `agent:${S1}` });   // the hand-over held: its pause and resume are synchronous verbs
  const end = () => { try { win.shutdown(); } catch { } try { ho.shutdown(); } catch { } };
  return { dir, win, ho, logs, end, file: path.join(dir, WA.AUDIT_FILE), J: WA.windowAudit({ dataDir: dir }) };
}
const textOf = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const verbsOf = (text) => text.split('\n').filter(Boolean).map((l) => JSON.parse(l).verb);
/** five SYNCHRONOUS verbs, the two engines interleaved — each verb's growth of the one queue read the moment it answered */
const STEPS = [
  ['reach-grant', (w) => w.win.grantReach('da-one', { kind: 'session', id: 'w-A', name: 'agent A' })],
  ['lease-pause', (w) => w.ho.pause('pc1')],
  ['reach-mode', (w) => w.win.setShareMode('da-one', 'pixels')],
  ['lease-resume', (w) => w.ho.resume('pc1')],
  ['reach-revoke', (w) => w.win.revokeReach('da-one', { kind: 'session', id: 'w-A' })],
];
function runSteps(w) {
  const disk0 = textOf(w.file);
  watch = w.file; seen.length = 0;
  const got = [];
  let diskAt = null;
  try {
    for (const [verb, fn] of STEPS) {
      const before = w.J.pending().length;
      const answer = fn(w);
      const q = w.J.pending();
      got.push({ verb, answered: !!answer, grew: q.length - before, last: q.length ? JSON.parse(q[q.length - 1]).verb : null });
    }
  } finally { watch = null; }
  diskAt = textOf(w.file);   // (the suite's own read — after the watch)
  return { got, sync: seen.slice(), disk0, diskAt, queued: w.J.pending().slice() };
}

console.log('§1 a verb\'s line is QUEUED before the verb answers, in the verbs\' order, both engines in ONE appender — the loop never touches the file');
{
  const w = await world('wa-order');
  ok(await w.win.auditWritten(), 'the setup: the hand-over\'s give line landed (the window engine\'s door and the journal answer the same file)');
  ok(WA.windowAudit({ dataDir: w.dir }) === w.J && w.J.file === w.file, 'ONE journal a file: the two engines\' appender is the same object (src/device-audit.js journal, keyed by the file)');
  const r = runSteps(w);
  ok(r.got.every((g) => g.answered && g.grew === 1 && g.last === g.verb), 'each verb\'s own line is in the one queue the moment the verb answers — window and machine lines alike', r.got);
  ok(r.sync.length === 0 && r.diskAt === r.disk0, `and none was written on the hub's loop: ${r.sync.length} synchronous calls on window-audit.jsonl, the file unchanged after five verbs`, { sync: r.sync });
  ok(await w.J.whenWritten(), 'the writer\'s thread lands the queue');
  const landed = textOf(w.file).slice(r.disk0.length);
  ok(landed === r.queued.join('') && JSON.stringify(verbsOf(landed)) === JSON.stringify(STEPS.map(([v]) => v)), 'the lines on disk are the queued lines byte for byte, in the verbs\' order', verbsOf(landed));
  ok(JSON.stringify(landed.split('\n').filter(Boolean).map((l) => JSON.parse(l).origin)) === JSON.stringify(['vibespace', 'machine', 'vibespace', 'machine', 'vibespace']), 'both engines\' lines in the one file, interleaved as their verbs ran (origin vibespace / machine)');
  w.end();
}

console.log('§2 RED CONTROLS — the release\'s append on the loop, and a hand-off one turn late (copies of both engines)');
{
  const ANCHOR = "auditJournal.append(JSON.stringify({ at: now(), origin: ORIGIN, ...line }) + '\\n');";
  const RELEASE = "require('fs').appendFileSync(require('path').join(dataDir, AUDIT_FILE), JSON.stringify({ at: now(), origin: ORIGIN, ...line }) + '\\n'); /* the plant: the release's append on the loop */";
  const LATE = "{ const t = JSON.stringify({ at: now(), origin: ORIGIN, ...line }) + '\\n'; setImmediate(() => auditJournal.append(t)); } /* the plant: the line handed one turn after the verb answered */";
  const copyOf = (rel, to, tag) => M.load(rel, anchored(fs.readFileSync(path.join(REPO, rel), 'utf8'), ANCHOR, to, tag), tag);
  const wr = await world('wa-red-release', { W: copyOf(WTE_REL, RELEASE, 'wte-release'), H: copyOf(DHE_REL, RELEASE, 'dhe-release') });
  const rr = runSteps(wr);
  ok(rr.sync.filter((k) => k === 'appendFileSync').length === STEPS.length && verbsOf(rr.diskAt.slice(rr.disk0.length)).length === STEPS.length,
    `RED (the release's audit, both engines): ${rr.sync.length} synchronous calls on the file during the five verbs, each line on disk before its verb answered — §1's «0 on the loop» fails on it`, { sync: rr.sync });
  wr.end();
  const wl = await world('wa-red-late', { W: copyOf(WTE_REL, LATE, 'wte-late'), H: copyOf(DHE_REL, LATE, 'dhe-late') });
  const rl = runSteps(wl);
  ok(rl.got.every((g) => g.answered && g.grew === 0), 'RED (a hand-off one turn late): no verb\'s line is queued when it answers — §1\'s «queued before the answer» fails on it', rl.got);
  await new Promise((res) => setImmediate(res));
  const lateLanded = (await wl.J.whenWritten()) ? verbsOf(textOf(wl.file)).filter((v) => v !== 'lease-give') : null;   // (the setup's give line is late too)
  ok(JSON.stringify(lateLanded) === JSON.stringify(STEPS.map(([v]) => v)), 'the late copy\'s lines land afterwards, in order (the plant moved only the hand-off\'s time)', lateLanded);
  wl.end();
}

console.log('§3 a FAILED append: the verbs answer, the writer says it once, the lines stay queued in order and land on the retry');
{
  const warns = [];
  const cw = console.warn;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
  try {
    const w = await world('wa-fail', { plant: (dir) => fs.mkdirSync(path.join(dir, WA.AUDIT_FILE)) });   // the plant: the file's path is a folder — every append fails
    const failSaid = () => warns.filter((l) => /\[store-write\] window-audit\.write not written \(E[A-Z]+; attempt \d+\)/.test(l));
    const p = w.ho.pause('pc1');
    const first = await w.ho.auditWritten();
    const r = w.ho.resume('pc1');
    const kept = w.J.pending().map((t) => JSON.parse(t).verb);
    ok(!!(p && p.ok && r && r.ok) && first === false, 'the verbs answer (pause, resume) while the audit cannot be appended; the landing door answers false', { first, p: !!p, r: !!r });
    ok(failSaid().length === 1 && /attempt 1\)/.test(failSaid()[0]), 'the failure is said ONCE (the store writer\'s line: its first attempt)', failSaid());
    ok(JSON.stringify(kept) === JSON.stringify(['lease-give', 'lease-pause', 'lease-resume']), 'every line is kept, in order, for the retry (the failed append\'s and the one queued after it)', kept);
    fs.rmdirSync(w.file);   // the storage answers again
    const landed = await w.ho.auditWritten();
    ok(landed && JSON.stringify(verbsOf(textOf(w.file))) === JSON.stringify(['lease-give', 'lease-pause', 'lease-resume']) && failSaid().length === 1,
      'the storage back: the retry lands every kept line in order, and the failure was never said again', { landed, onDisk: verbsOf(textOf(w.file)), said: failSaid().length });
    w.end();
  } finally { console.warn = cw; }
}

console.log('§4 a flush of every store writes what is queued (the store writer\'s synchronous one; the exit\'s own two passes: test-store-writer-exit-hang)');
{
  const w = await world('wa-stop');
  ok(await w.J.whenWritten(), 'the setup landed');
  const disk0 = textOf(w.file);
  for (let i = 0; i < 20; i++) { w.ho.pause('pc1'); w.ho.resume('pc1'); }
  const queued = w.J.pending().length;
  const f = SW.storeWriter().flushSync(null, { deadline: Infinity, waitedBy: 'the exit' });   // every store, no names (the round's should); this process's one writer goes on, so no stop is begun here
  const onDisk = verbsOf(textOf(w.file).slice(disk0.length));
  ok(queued === 40 && onDisk.length === 40 && w.J.pending().length === 0 && onDisk.every((v, i) => v === (i % 2 ? 'lease-resume' : 'lease-pause')), `a flush of every store (no names) writes every queued line (${onDisk.length} of ${queued}), in order, none left queued`, { written: f.written, left: f.left });
  w.end();
}

console.log('§5 the screenshot road\'s re-check answers in the SAME TURN (主开发 r6741\'s hard point: no revoke between the re-check and the picture)');
{
  // the release re-checked and answered in one synchronous run; U1's first form awaited heldOrUnlink on EVERY road — one microtask hop
  // between the re-check and the answer, where a revoke already queued in that turn's microtasks could end the grant and the picture
  // still be answered. The cure: HELD ⇒ null synchronously (nothing awaited), LOST ⇒ a promise that removes the image, then refuses.
  const judge = (src) => {
    const body = (/\n  function heldOrUnlink\(rec, facts, file\) \{\n([\s\S]*?)\n  \}/.exec(src) || [])[1] || '';
    const sites = (src.match(/\{ const lost = heldOrUnlink\(rec, facts, out\); if \(lost\) await lost; \}/g) || []).length;
    const awaited = (src.match(/await heldOrUnlink\(/g) || []).length;   // stale-pins: kept (U1's first form, an absence check / its red)
    return { syncHeld: /try \{ stillHeld\(rec, facts, 'screenshot'\); return null; \} catch \(e\) \{ return fs\.promises\.unlink\(file\)\.catch\(\(u\) => \{[^\n]*\}\)\.then\(\(\) => \{ throw e; \}\); \}/.test(body), failSaid: /if \(!u \|\| u\.code !== 'ENOENT'\) log\.warn\?\.\([^\n]*path\.basename\(file\)[^\n]*could not be removed/.test(body), sites, awaited };
  };
  const SRC = fs.readFileSync(path.join(REPO, WTE_REL), 'utf8');
  const tip = judge(SRC);
  ok(tip.syncHeld && tip.sites === 3 && tip.awaited === 0, 'the re-check answers null synchronously when the window is held; its three calls await only a LOST window\'s promise (the image removed, then the refusal)', tip);
  ok(tip.failSaid, 'r6754 (3): a removal that FAILS (not «not written») is said in the hub\'s log by the file\'s name — «the image is gone» is never silent when false', tip);
  const U1 = SRC.replace(/\{ const lost = heldOrUnlink\(rec, facts, out\); if \(lost\) await lost; \}/g, 'await heldOrUnlink(rec, facts, out);');   // stale-pins: kept (U1's first form, an absence check / its red)
  const red = judge(U1);
  ok(red.awaited === 3 && red.sites === 0, 'RED (U1\'s first form: every call awaited — a microtask hop between the re-check and the answer): the pin fails on it', red);
}

for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
report();
