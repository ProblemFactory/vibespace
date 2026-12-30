#!/usr/bin/env node
// test-usage-writer-sites — WHAT A USAGE READING COSTS THE HUB'S LOOP (row B-574d, 主开发 r18249 / r18497, lane lg-store-writes). An account's reading lies in one
// file of data/usage-cache; whoever learns of a limit writes it there, and while a call to that folder runs no page answers and no key is echoed. COUNTS, in-process:
//   ① every synchronous call on the folder while the REAL roads run over a throwaway one: a turn's limit report, a limit that is met and its banner (the REAL
//     engine), the same report for an account with two files, a wall in an agent's stream, a Codex report. EXACT: a call more is red, a call less is
//     told here. RED: the folder asked for before each write, and a producer that reads the file for its base, as both were until 2.369.463
//   ② every place in src/ that hands a reading to the writer, takes its base from the writer's look, asks the file for what stands in it, looks at it once a run or
//     writes a window's file: a row a module, exact, with why. No producer asks the file for its base. RED: one more place
// Run: node scripts/test-usage-writer-sites.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { stripComments } from './reach-model.mjs';
import { REPO, read, sleep, quietly, scene, diskBack } from './lib/payer-world.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker();
const CAP = require(path.join(REPO, 'src/rate-limit-capture.js')), UW = require(path.join(REPO, 'src/usage-cache-write.js')), WALLS = require(path.join(REPO, 'src/server/stream-wall.js'));
const sec = () => Math.floor(Date.now() / 1000), WEEK = sec() + 4 * 86400, FIVE = sec() + 7200;

// ── ① THE CALLS ──
/** every synchronous call of the runtime on `dir` while `fn` runs, in order: what it is and what of the folder it names (a call the runtime makes inside another is that other one) */
function callsOn(dir, fn) {
  const was = {}, out = [], who = [], fds = new Set(); let depth = 0;
  const asker = () => { const l = String(new Error().stack).split('\n').slice(2).find((x) => /\/src\//.test(x) && !/usage-cache-write|run-reads/.test(x)); const m = l && /at (?:Object\.)?([\w.$]+) /.exec(l); return m ? m[1] : '?'; };
  const of = (p) => { const s = typeof p === 'number' ? (fds.has(p) ? dir + '/an open one' : '') : String(p instanceof URL ? p.pathname : p); if (s !== dir && !s.startsWith(dir + path.sep)) return null; const b = path.basename(s);
    return s === dir ? 'the folder' : /\.tmp$/.test(b) ? 'the text beside' : /^\.(?:window|apiwin|signin)-/.test(b) ? 'a window file' : /^__models__/.test(b) ? 'the models list' : /\.json$/.test(b) ? 'the reading' : b; };
  for (const n of Object.keys(fs)) if (/Sync$/.test(n) && typeof fs[n] === 'function') {
    was[n] = fs[n];
    fs[n] = Object.assign(function (...a) { const at = depth ? null : of(a[0]); if (at) { out.push(`${n.replace(/Sync$/, '')} ${at}`); who.push(asker()); } depth++; try { const r = was[n].apply(fs, a); if (at && n === 'openSync') fds.add(r); return r; } finally { depth--; } }, was[n]);
  }
  try { return { value: quietly(fn), calls: Object.assign(out, { who }) }; } finally { for (const [n, f] of Object.entries(was)) fs[n] = f; }
}
const read1 = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const put = (dir, key, o) => fs.writeFileSync(path.join(dir, `${key}.json`), JSON.stringify(o));
const stored = (org) => ({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK }, scopedWeekly: [], ...(org ? { orgUuid: org } : {}) });
const said = (used) => ({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', resetsAt: FIVE, utilization: used, overageStatus: 'rejected', isUsingOverage: false } });
const met = () => ({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: FIVE, overageStatus: 'rejected', isUsingOverage: false } });
const tally = (l) => { const n = new Map(); for (const x of l) n.set(x, (n.get(x) || 0) + 1); return [...n].map(([k, v]) => `${v} × ${k}`).join(', '); };
const show = (l) => `${tally(l)}; asked by ${tally(l.who.filter((_, i) => /^readFile/.test(l[i])))}`;

/** a Codex account's own report, as its running program pushes it */
async function codexRoad() {
  const sc = await scene('default', { backend: 'codex' }), dir = sc.cacheDir; put(dir, sc.id.A, stored());
  await sc.eng.usageFolder.refresh(); await sleep(3); sc.s._accountId = sc.id.A;
  const push = (used) => ({ type: 'rate_limits_updated', rateLimits: { primary: { used_percent: used, window_minutes: 300, resets_at: FIVE }, secondary: { used_percent: 40, window_minutes: 10080, resets_at: WEEK } } });
  quietly(() => sc.eng.recordCodexQuotaSignal(sc.s, push(30))); await sleep(5);
  return { codex: callsOn(dir, () => sc.eng.recordCodexQuotaSignal(sc.s, push(31))).calls };
}
async function engineRoads() {
  const sc = await scene('own'), dir = sc.cacheDir; for (const k of [sc.id.A, sc.id.B]) put(dir, k, stored());
  await sc.eng.usageFolder.refresh(); await sleep(3);
  Object.assign(sc.s, { _isStreaming: true, _turnState: 'running', _turnStartedAt: Date.now(), _lastRequestOutAt: Date.now() });
  const out = {}; quietly(() => sc.eng.recordRateLimitEvent(sc.s, said(0.31))); await sleep(5);   // the first of a turn finds whose it is
  out.report = callsOn(dir, () => sc.eng.recordRateLimitEvent(sc.s, said(0.32))).calls; await sleep(5);
  out.press = callsOn(dir, () => sc.eng.writeUsageCacheForKey(sc.id.A, { fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.33, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK } }, { producer: 'ev:made-up' })).calls; await sleep(5);
  out.met = callsOn(dir, () => sc.eng.recordRateLimitEvent(sc.s, met())).calls; await sleep(5);
  out.banner = callsOn(dir, () => sc.eng.markLimitBanner(sc.s, "You've hit your 5-hour limit · resets 3pm")).calls;
  return out;
}
function writerRoads() {
  const dir = path.join(process.env.TMPDIR || '/tmp', `usage-sites-${process.pid}`), out = {}; fs.mkdirSync(dir, { recursive: true });
  try {
    for (const k of ['sub-aaaaaaaa', 'sub-bbbbbbbb']) put(dir, k, stored('org-one'));
    const ev = () => { const e = CAP.parseRateLimitEvent(said(0.4)); return e; };
    out.one = callsOn(dir, () => CAP.captureRateLimitEvent({ cacheDir: dir, key: 'sub-aaaaaaaa', identityIds: ['sub-aaaaaaaa'], ev: ev() }));
    out.two = callsOn(dir, () => CAP.captureRateLimitEvent({ cacheDir: dir, key: 'sub-aaaaaaaa', identityIds: ['sub-aaaaaaaa', 'sub-bbbbbbbb'], ev: ev() }));
    const wall = WALLS.createStreamWallRoad({ harnessOf: () => ({ quota: { signalFromStream: () => ({ kind: 'exhausted', source: 'stream', limitId: 'model:made up', window: '5h', usedPct: 100, resetsAt: FIVE, measuredAt: Date.now() }) } }), cacheDir: dir, log: () => { } });
    out.wall = callsOn(dir, () => wall.onRecord({ backend: 'antigravity', _accountId: 'sub-aaaaaaaa' }, { kind: 'notice', ts: new Date().toISOString() }));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.calls]));
}
const allRoads = async () => ({ ...await engineRoads(), ...await codexRoad(), ...writerRoads() });
/** the roads with `door` of the writer standing in another way, put back after */
async function planted(doors) {
  const was = {}; for (const [n, make] of Object.entries(doors)) { was[n] = UW[n]; UW[n] = make(was[n]); }
  try { return await allRoads(); } finally { Object.assign(UW, was); }
}
// a road → [its calls, the writes among them, what it is]
const ROADS = {
  report: [3, 1, 'a turn\'s limit report'], press: [3, 1, 'a refresh that a running conversation answers'], met: [7, 1, 'a limit that is met, what the pool decides on it among them'], banner: [6, 1, 'its banner, the same'], codex: [3, 1, 'a Codex report'],
  one: [3, 1, 'the capture, an account with one file'], two: [6, 2, 'the same, with two files'], wall: [3, 1, 'a wall in an agent\'s stream'],
};
const CALLS = await allRoads(), counts = (c) => Object.fromEntries(Object.entries(c).map(([k, l]) => [k, l.length]));
const wrote = (l) => l.filter((x) => /^rename /.test(x)).length;
for (const [k, l] of Object.entries(CALLS)) console.log(`  [calls] ${k}: ${l.length} — ${show(l)}`);
for (const [k, [n, w, what]] of Object.entries(ROADS)) ok(CALLS[k].length === n && wrote(CALLS[k]) === w, `① ${what}: ${n} synchronous calls on the folder, ${w} of them a file put in its place`, `${CALLS[k].length}: ${show(CALLS[k])}`);
ok(Object.keys(CALLS).every((k) => ROADS[k]) && Object.values(CALLS).every((l) => !l.some((x) => /^mkdir /.test(x))), '① …and none of them asks for the folder, which is there', counts(CALLS));
const mk = (f) => (a, ...r) => { fs.mkdirSync(typeof a === 'string' ? a : a.cacheDir, { recursive: true }); return f(a, ...r); };
const asWas = await planted({ writeCacheObject: mk, writeSidecar: mk });
console.log(`  [calls] the folder asked for before each write, as it was: ${JSON.stringify(counts(asWas))}`);
ok(Object.entries(ROADS).every(([k, [n, w]]) => asWas[k].length === n + w), '① RED: with the folder asked for before each write every road counts one call more a write', counts(asWas));
const looked = await planted({ baseOf: () => (d, k) => { try { return UW.readCacheJson(UW.cacheFileFor(d, k)) || null; } catch { return null; } } });
console.log(`  [calls] a producer that reads the file for its base, as it was: ${JSON.stringify(counts(looked))}`);
ok(Object.entries(ROADS).every(([k, [n]]) => looked[k].length > n), '① RED: a producer that reads the file for its base looks twice, on every road', counts(looked));
{ // THE LOOK: one for a producer and for the write that follows it, never past its run
  const dir = path.join(process.env.TMPDIR || '/tmp', `usage-look-${process.pid}`), key = 'sub-aaaaaaaa', at = path.join(dir, `${key}.json`), mark = (n) => put(dir, key, { ...stored(), note: n });
  const report = (note) => UW.writeCacheObject({ cacheDir: dir, key, obj: { ...stored(), fetchedAt: Date.now(), note }, source: 'on-demand', backend: 'claude' }), reads = (c) => c.calls.filter((x) => x === 'readFile the reading').length;
  fs.mkdirSync(dir, { recursive: true });
  try {
    mark('one'); const b = UW.baseOf(dir, key); b.note = 'changed by its producer';
    ok(UW.baseOf(dir, key).note === 'one', '① a base is the producer\'s own copy');
    await sleep(1); mark('two');
    ok(UW.baseOf(dir, key).note === 'two', '① a look is not kept past its run: the next one finds what another process wrote');
    await sleep(1);
    const twice = callsOn(dir, () => { UW.baseOf(dir, key); report('a'); const between = UW.baseOf(dir, key).note; report('b'); return between; });
    ok(twice.value === 'a' && reads(twice) === 2 && read1(at).note === 'b', '① it is good for one write: a second write in the same run stands on a look of its own', show(twice.calls));
    fs.unlinkSync(at); ok(UW.baseOf(dir, key) === null, '① no file: no base'); await sleep(1);
    fs.writeFileSync(at, '{"fetchedAt": 1'); ok(UW.baseOf(dir, key) === null && !UW.readingUnread(key), '① torn bytes: no base, and the look marks nobody'); await sleep(1);
    fs.unlinkSync(at); fs.mkdirSync(at);
    const no = quietly(() => { const base = UW.baseOf(dir, key), w = report('c'); return { base, w }; });
    ok(no.base === null && no.w.ok === false && no.w.unread === true && !!UW.readingUnread(key), '① a file that cannot be read: no base, and the write says so and marks the account', no);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
{ // the folder gone under the hub: the write makes it and lands
  const dir = path.join(process.env.TMPDIR || '/tmp', `usage-gone-${process.pid}`, 'usage-cache'), obj = () => ({ ...stored(), fetchedAt: Date.now() });
  try {
    const first = callsOn(dir, () => UW.writeCacheObject({ cacheDir: dir, key: 'sub-aaaaaaaa', obj: obj(), source: 'on-demand', backend: 'claude' }));
    ok(first.value.ok === true && fs.existsSync(path.join(dir, 'sub-aaaaaaaa.json')), '① a write into a folder that is not there makes it, and lands', first);
    ok(quietly(() => UW.writeSidecar(path.join(dir, 'deeper'), '.apiwin-sub-aaaaaaaa', { at: 1 })) === true && fs.existsSync(path.join(dir, 'deeper', '.apiwin-sub-aaaaaaaa')), '① …a window file\'s too');
    fs.writeFileSync(path.join(dir, 'a file'), ''); const no = quietly(() => UW.writeCacheObject({ cacheDir: path.join(dir, 'a file'), key: 'sub-aaaaaaaa', obj: obj(), source: 'on-demand', backend: 'claude' }));
    ok(no.ok === false, '① a folder that cannot be made is a write that failed, said to its caller', no);
  } finally { fs.rmSync(path.dirname(dir), { recursive: true, force: true }); }
}

// ── ② THE PLACES ──
const DOORS = { 'hands a reading over': /\b(?:writeCacheObject|writeReading)\(/g, 'asks the file': /\b(?:readCacheObject|readStored)\(/g, 'takes its base': /\busageWrite\.baseOf\(/g, 'looks once a run': /\bvia: RR\b/g, 'writes a window file': /\bwriteSidecar\(/g, 'replaces a file': /\batomicWrite\(/g };
const callEnd = (t, i) => { let d = 0; for (; i < t.length; i++) { if (t[i] === '(') d++; else if (t[i] === ')' && !--d) return i; } return t.length; };
/** the places of one text, a number a door; a plain read (`readCacheJson`) counts where it names no kept copy (`via`) */
function placesOf(text) {
  const t = stripComments(text), out = {};
  for (const [d, re] of Object.entries(DOORS)) { const n = (t.match(re) || []).length; if (n) out[d] = n; }
  for (const m of t.matchAll(/\breadCacheJson\(/g)) if (!/\bvia\b/.test(t.slice(m.index, callEnd(t, m.index)))) out['asks the file'] = (out['asks the file'] || 0) + 1;
  return out;
}
const files = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'lib' && dir === 'src' ? [] : files(`${dir}/${e.name}`)) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
const found = {}; for (const f of files('src')) { const p = placesOf(read(f)); if (Object.keys(p).length) found[f] = p; }
for (const [f, p] of Object.entries(found)) console.log(`  [places] ${f}: ${JSON.stringify(p)}`);
// a module → its places, and why each ASK of the file is no producer's base (a base is its write's own look, `baseOf`)
const ENGINE = 'src/server/usage-pool-engine.js', PLACES = {
  'src/usage-cache-write.js': [{ 'hands a reading over': 4, 'asks the file': 5, 'writes a window file': 1, 'replaces a file': 6 }, 'the doors themselves (+1, B-574d U2b: the identity repair hands its text to the store writer, `handText`); the asks: the one look of a write, and the person\'s set-aside, which looks once more'],
  [ENGINE]: [{ 'hands a reading over': 5, 'takes its base': 6, 'asks the file': 1, 'looks once a run': 4, 'writes a window file': 6 }, 'the ask: a held row\'s own facts, for its door; the looks decide and write nothing'],
  'src/usage-routes.js': [{ 'hands a reading over': 9, 'takes its base': 2, 'asks the file': 1 }, 'the ask: where no engine hands in what a page shows (a stand-in)'],
  'src/rate-limit-capture.js': [{ 'hands a reading over': 2, 'takes its base': 3 }, 'a turn\'s limit report'],
  'src/server/stream-wall.js': [{ 'hands a reading over': 1, 'takes its base': 1, 'asks the file': 1 }, 'the ask: where no engine hands in what a page shows'],
  'src/server/cli-usage-door.js': [{ 'hands a reading over': 1 }, 'a whole statement: it has no base'],
  'src/server/usage-answer.js': [{ 'hands a reading over': 1, 'takes its base': 1 }, 'an answer the program already had: each window over nothing newer'],
  'src/reading-repair.js': [{ 'hands a reading over': 1, 'asks the file': 1 }, 'the identity repair replaces; its ask must throw inside a one-shot, which a write\'s look does not'],
  'src/quota-model-migrate.js': [{ 'hands a reading over': 1, 'asks the file': 1 }, 'a one-shot: it stamps what the file says'],
  'src/weekly-lanes-unfold.js': [{ 'asks the file': 2 }, 'a one-shot: which accounts, and what it left'],
  'src/door-reads.js': [{ 'asks the file': 1 }, 'when an account was read last'],
  'src/server/after-turn-read.js': [{ 'asks the file': 1 }, 'the same, where no engine hands in what a page shows'],
  'src/server/auto-cli-loop.js': [{ 'looks once a run': 1 }, 'which account is due for a read'],
  'src/window-stamp.js': [{ 'writes a window file': 1 }, 'an account\'s window'],
  'src/relogin-known.js': [{ 'writes a window file': 1 }, 'who a row\'s own sign-in is, as it was proved (.468): beside the readings, never in one, for a reading is written anew by many who know nothing of it'],
};
const sorted = (o) => JSON.stringify(Object.entries(o || {}).sort(([a], [b]) => (a < b ? -1 : 1)));
const differs = (now) => [...new Set([...Object.keys(now), ...Object.keys(PLACES)])].filter((f) => sorted(now[f]) !== sorted(PLACES[f] && PLACES[f][0])).map((f) => `${f}: ${JSON.stringify(now[f] || {})}, its row ${JSON.stringify((PLACES[f] || [{}])[0])}`);
ok(!differs(found).length, `② the places of the readings stand as their rows say (${Object.keys(PLACES).length} modules); one more is a row to be argued`, differs(found));
const more = (line) => differs({ ...found, [ENGINE]: placesOf(`${read(ENGINE)}\n${line}\n`) });
ok(more('function made(key) { const prev = usageWrite.readCacheObject(USAGE_CACHE_DIR, key) || {}; return prev; }').length === 1 && more('function made(key) { return usageWrite.readCacheJson(usageWrite.cacheFileFor(USAGE_CACHE_DIR, key)); }').length === 1 && !more('// usageWrite.readCacheObject(USAGE_CACHE_DIR, key)').length, '② RED: a producer that asks the file for its base is one place more; a sentence about one is none');
diskBack();
report();
