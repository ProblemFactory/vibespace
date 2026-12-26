#!/usr/bin/env node
// test-index-journal-engine — the QUICK TWIN of test-index-journal (主开发 r18168): the legs of row B-360d unit 1 that run a REAL ENGINE
// (src/server/channels-engine.js over the fake vendor, 1 200 rows), moved VERBATIM out of that suite, which stood at the ten seconds
// of the quick tier:
//   ⑩ THE ENGINE (r1312): the static census — under the mail driver and the engine's passes no update scope reaches the
//      whole map (one that does is NAMED: its reason and its site); and law 4's refusal storm — 600 rows the fake vendor
//      refuses, each refusal a change of the row, ride the journal: index.json never written nor owed. RED: a refusal's
//      update scope that reads live() (named by the census; the storm owes the index).
//   ⑬ (f) THE PURGE'S FAILURE through the engine's own remove(): the person's reply, the log and the audit row say it. CONTROL: the
//      same road with the compaction landed.
// test-index-journal pins (§T) that this file holds them and runs none of them. The helpers here (kill, familyMap) are the same text as there.
// Run: node scripts/test-index-journal-engine.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const M = mutantCopies('index-journal-engine', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'index-journal-engine-'));
let n = 0;
// THE KILL: the folder as it stands, copied with the store open, read by a second store (as the next boot reads it)
// (file by file: a file the writer renames or removes while the copy runs is left as a kill would leave it — gone; in NAME
// order — index-acts.ndjson before index.json — so the journal is always the older of the pair, a state a real kill can make:
// r1542 (5))
function kill(dir, tag) {
  const k = path.join(ROOT, `${tag}-kill-${n++}`);
  const copy = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) { const f = path.join(from, e.name), t = path.join(to, e.name); try { if (e.isDirectory()) copy(f, t); else fs.copyFileSync(f, t); } catch (err) { if (!err || err.code !== 'ENOENT') throw err; } } };
  copy(dir, k);
  return k;
}
const familyMap = (dir) => { const ix = CS.readIndexFamily(dir); return ix ? JSON.parse(JSON.stringify(ix.conversations)) : null; };

// ═══ ⑩ THE ENGINE: THE STATIC CENSUS UNDER MAIL + THE REFUSAL STORM ═══
console.log('⑩ the engine under mail and a refusal storm — no whole touch (each named), no whole write');
// r1312: «the static census of the update scopes that reach the whole map becomes the unit's leg (a whole touch under the
// mail driver, red by name)» and «the refusal storm of your stand-in is law 4's own leg». A real engine (the fake vendor)
// over two stand-in accounts of 600 rows each the vendor does not know. SAID: the fake vendor refuses nothing — it answers
// a room it does not know with an empty, complete page, and ingest writes the row (the storm the B-360d measure saw on
// `mail`, there misnamed a refusal storm); on `refuse` the fake's history() is wrapped to REFUSE every room (forbidden),
// so each due row's poll is a refusal the engine writes on the row (noteConvRefusal) — the true refusal storm. Each round
// moves the clock 20 minutes, writes one new message as ingest writes it on a row (the measures' mail driver: unread,
// lastAt, the authors), and runs the engine's tick and both accounts' passes. A whole touch is NAMED where it is made
// (the store's onWholeTouch tap: its reason and the first two frames outside the store).
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const TE = Date.UTC(2026, 10, 21, 12, 0, 0), HOUR_E = 3600e3, AE = 'mail', AR = 'refuse';
const FAKE = require(path.join(REPO, 'src/channels/fake.js')), { ChannelError } = require(path.join(REPO, 'src/channels/index.js'));
const fakeCreate = FAKE.fakePoll.create;   // the registry calls the module's create() when it builds an account's adapter
const refusing = (on) => { FAKE.fakePoll.create = !on ? fakeCreate : (record, deps) => {
  const impl = fakeCreate(record, deps);
  if (!record || record.id !== AR) return impl;
  const refuse = async (convId) => { throw new ChannelError('forbidden', `fake: the vendor refuses ${convId}`, { retryable: false }); };
  return new Proxy(impl, { get: (t, k) => (k === 'history' ? refuse : t[k]) });   // the adapter as it is, but every room refused
}; };
const mkEng = (EM, dataDir, clock) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => clock.t, log: quiet, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
const TPL_E = path.join(ROOT, 'tpl-e');
{
  fs.mkdirSync(path.join(TPL_E, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(TPL_E, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [AE, AR].map((id) => ({ id, kind: 'fake-poll', label: id, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, discovery: { cursor: null, at: TE, complete: true, completeAt: TE } })) }));
  const e0 = mkEng(ENG, TPL_E, { t: TE }), ix = e0.store.index;
  await ix.update(() => { for (const a of [AE, AR]) for (let i = 0; i < 600; i++) Object.assign(ix.entry(a, `s-${i}`), { title: `Thread ${i}`, kind: 'dm', lastAt: TE - 30 * HOUR_E, unread: 0, readAt: TE - 86400e3, listedAt: TE, lane: { via: 'poll', lastPollAt: TE - 40 * HOUR_E, firstSeenByPoll: 1, firstSeenTotal: 1 } }); });
  ix.flush();
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
}
// THE FIND OF 2026-11-26 (lane bl-loop-a, 主开发 r4781; one gate's box zone: «written 0, owed false»): the red control read the
// index's state ONCE, after the journal was durable — and at that moment the index's own whole write can be IN FLIGHT: taken by the
// writer (no longer `dirty`, so not owed) and not landed (not yet written). Every clause of this leg is now read after a WAIT ON ITS
// FACT — the index's own durable(), which waits for a whole write in flight (it rides `wholeOwed`, kept until the landing) — with a
// NAMED EXPIRY (a harness line, never a silent read of whatever is there). STANDX: a stand-in writer thread (the real writeJob) that
// HOLDS an index.json write while `stallix` exists in its folder and says so (`stallix.held`) — the find placed red at will.
const STANDX = path.join(ROOT, 'standx.cjs');
fs.writeFileSync(STANDX, `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'); const path = require('path');
const { writeJob } = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = new Int32Array(workerData.sab);
parentPort.on('message', (m) => {
  if (!m || (m.ev !== 'write' && m.ev !== 'unlink')) return;
  Atomics.store(S, 0, m.id); const t0 = process.hrtime.bigint(); let err = null, own = null; const was = m.ev === 'write' && fs.existsSync(m.file), dirOf = path.dirname(m.file);
  if (m.ev === 'write' && /index\\.json$/.test(m.file) && fs.existsSync(path.join(dirOf, 'stallix'))) { fs.writeFileSync(path.join(dirOf, 'stallix.held'), '1'); const z = new Int32Array(new SharedArrayBuffer(4)), t1 = Date.now(); while (fs.existsSync(path.join(dirOf, 'stallix')) && Date.now() - t1 < 20000) Atomics.wait(z, 0, 0, 10); }
  if (m.ev === 'unlink') { try { fs.unlinkSync(m.file); } catch { } } else { try { own = (writeJob(m, fs) || {}).own || null; } catch (e) { err = { code: e.code || null, message: e.message }; try { if (m.tmp) fs.unlinkSync(m.tmp); } catch { } } }
  if (m.ev === 'write' && m.ownOnly && !own && !was) { try { const st = fs.statSync(m.file, { bigint: true }); own = { dev: st.dev, ino: st.ino }; } catch { } }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  Atomics.store(S, 2, err ? 2 : 1); Atomics.store(S, 1, S[1] + 1); Atomics.store(S, 0, 0); Atomics.notify(S, 0);
  parentPort.postMessage({ ev: m.ev === 'unlink' ? 'unlinked' : 'written', id: m.id, ms, err, file: m.file, own });
});
`);
/** a wait ON A FACT with a NAMED EXPIRY: `pred` asked every 10 ms; past `ms` the leg fails by this harness line */
async function waitFact(pred, ms, what) { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`HARNESS ⑩: ${what} — not within ${ms} ms`); await new Promise((z) => setTimeout(z, 10)); } }
const within = (p, ms, what) => { let t = null; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`HARNESS ⑩: ${what} — not within ${ms} ms`)), ms); })]).finally(() => clearTimeout(t)); };
const siteOf = (stack) => String(stack).split('\n').slice(1).map((x) => x.trim()).filter((x) => !/channel-store\.js|node:|test-index-journal/.test(x)).slice(0, 2).map((x) => { const m = /([\w.-]+\.c?js):(\d+):\d+\)?$/.exec(x); const fn = /^at ([\w.$<>]+) \(/.exec(x); return m ? `${fn ? fn[1] + ' ' : ''}${m[1]}:${m[2]}` : x.replace(/^at /, ''); }).join(' ← ');
async function engineLeg(EM, tag, rounds = 3, { placed = false } = {}) {
  const D = path.join(ROOT, `e-${tag}`); fs.cpSync(TPL_E, D, { recursive: true });
  refusing(true);
  const sw0 = SW.storeWriter, standW = placed ? SW.create({ log: quiet, workerPath: STANDX }) : null;   // the placed find: the store's writer on STANDX
  if (standW) SW.storeWriter = () => standW;
  try {
  const clock = { t: TE }, e = mkEng(EM, D, clock), ix = e.store.index;
  const named = [];
  if (ix.flushStats().lastFull !== 'boot') named.push(`${ix.flushStats().lastFull} @ the engine's create (before the tap)`);   // a whole touch during create
  ix.onWholeTouch((why) => named.push(`${why} @ ${siteOf(new Error().stack) || '?'}`));
  const f0 = ix.flushStats(), j0 = f0.journaled || 0;
  const held = path.join(D, 'channels', 'stallix');
  if (placed) fs.writeFileSync(held, '1');   // the storm's whole write is held at its start, IN FLIGHT
  for (let i = 0; i < rounds; i++) {
    clock.t = TE + (i + 1) * 20 * 60e3;
    await ix.update(() => { const en = ix.entry(AE, `s-${i * 7}`, { create: false }); en.unread = (en.unread || 0) + 1; en.lastAt = clock.t; en.authors = [{ id: `p${i}`, name: `Person ${i}`, isSelf: false }, ...(en.authors || []).slice(0, 4)]; });   // the mail driver
    e.tick();
    for (let k = 0; k < 20; k++) await new Promise((z) => setImmediate(z));
    await e.idle(AE); await e.idle(AR);
  }
  let once = null, waited = null;
  if (placed) {   // THE RELEASE's READ, ONCE, at the moment the whole write is in flight (the stand-in says it holds it)
    try { await waitFact(() => fs.existsSync(held + '.held'), 20e3, 'the stand-in thread holding the index\'s whole write'); } catch (err) { waited = String(err.message); }
    once = { wholeWrites: ix.flushStats().writes - f0.writes, indexOwed: ix.journalStats().indexOwed };
    try { fs.unlinkSync(held); } catch { }
  }
  await ix.journalDurable();
  // every clause below is read after the index's own write could land: its durable() waits for one in flight (wholeOwed)
  try { await within(ix.durable(), 20e3, 'the index\'s own write landing (its durable())'); } catch (err) { waited = waited || String(err.message); }
  const f1 = ix.flushStats(), js = ix.journalStats();
  const rows = ix.rows(), refused = Object.keys(rows).filter((k) => k.startsWith(`${AR}/`) && rows[k].lane && rows[k].lane.lastError && rows[k].lane.lastError.code === 'forbidden' && rows[k].lane.lastError.at > TE).length;
  const walked = Object.keys(rows).filter((k) => k.startsWith(`${AE}/`) && rows[k].walkedAt > TE).length;   // the empty pages' storm (ingest)
  const sample = Object.keys(rows).find((k) => k.startsWith(`${AR}/`) && rows[k].lane && rows[k].lane.lastError);
  const back = sample ? ((familyMap(kill(D + '/channels', `e-${tag}`)) || {})[sample] || {}).lane : null;   // the kill: the last refusal read back
  const r = { named, wholeWrites: f1.writes - f0.writes, indexOwed: js.indexOwed || SW.storeWriter().pending(path.join(D, 'channels', 'index.json')), journaled: (f1.journaled || 0) - j0, journalBytes: js.journalBytes, refused, walked, once, waited, lastRefusalKept: !!(sample && back && back.lastError && back.lastError.at === rows[sample].lane.lastError.at) };
  try { e.stop(); } catch { }
  try { await e.store.close?.(); } catch { }
  return r;
  } finally { refusing(false); SW.storeWriter = sw0; if (standW) { try { standW.stop(); } catch { } } }   // the fake and the writer put back whatever the leg does
}
{
  const r = await engineLeg(ENG, 'census');
  console.log(`   ⑩ the storm: ${r.refused} rows refused (${AR}), ${r.walked} rows walked from an empty page (${AE}), ${r.journaled} rows journaled (${r.journalBytes} bytes), index.json written ${r.wholeWrites} times, owed ${r.indexOwed}; whole touches: ${r.named.length ? r.named.join(' | ') : 'none'}`);
  ok(r.named.length === 0, `⑩ THE STATIC CENSUS: under the mail driver and the engine's passes, no update scope reached the whole map${r.named.length ? ' — BY NAME: ' + r.named.join(' | ') : ''}`, r.named);
  ok(r.waited === null && r.refused >= 300 && r.journaled >= r.refused + r.walked && r.wholeWrites <= Math.floor(r.journalBytes / (8 * 1024 * 1024)) && !r.indexOwed && r.lastRefusalKept,
    `⑩ LAW 4 — THE REFUSAL STORM: ${r.refused} rows refused and ${r.walked} walked from an empty page (each a change of the row) rode the journal (${r.journaled} rows journaled, ${r.journalBytes} bytes, under its 8 MB bound) — index.json written ${r.wholeWrites} times and not owed (${r.indexOwed}); the kill copy holds the last refusal (${r.lastRefusalKept})`, r);
  const from = '      en.lane = { ...(en.lane || {}), lastError: { code, at: now(), why: String((err && err.message) || err).slice(0, 200) } };   // the refusal is a real change of the row…';
  const line = ENGSRC.slice(0, ENGSRC.indexOf(from)).split('\n').length;
  const EM = M.load('src/server/channels-engine.js', anchored(ENGSRC, from, 'void store.index.live(); ' + from.trimStart(), 'a refusal\'s update scope reads live()'), 'refusal-reads-live');
  // THE FIND, PLACED RED AT WILL: the red copy, its whole write HELD in flight at the release's one read — written 0 and not owed: the
  // release's control reads «nothing» there; read after the wait on its fact (the write released), the same storm is written — and the
  // red control below is judged on that very run (one engine run for both)
  const placedRed = await engineLeg(EM, 'census-red-placed', 1, { placed: true });
  ok(!!placedRed.once && placedRed.once.wholeWrites === 0 && placedRed.once.indexOwed === false && placedRed.waited === null && placedRed.wholeWrites > 0,
    `⑩ THE FIND PLACED: the whole write held in flight at a read made ONCE — written ${placedRed.once && placedRed.once.wholeWrites}, owed ${placedRed.once && placedRed.once.indexOwed} (the release's control red at will); read after the wait on its fact: written ${placedRed.wholeWrites}`, { once: placedRed.once, waited: placedRed.waited, written: placedRed.wholeWrites });
  const red = placedRed;   // the same run: the red copy's storm, read after the wait on its fact (one engine run for the find and the control)
  ok(red.waited === null && red.named.some((x) => x.startsWith('update read live() @ ') && /channels-engine/.test(x) && x.includes(`:${line}`)) && (red.wholeWrites > 0 || red.indexOwed),
    `⑩ RED CONTROL: a refusal's update scope that reads live() — the census names it (${red.named.length} whole touches, the first: ${red.named[0] || 'none'}) and the storm owes index.json (written ${red.wholeWrites}, owed ${red.indexOwed}) — both legs above would go red`, { first: red.named.slice(0, 2), line, wholeWrites: red.wholeWrites, indexOwed: red.indexOwed });
}

// ═══ ⑬ (f) THE FOLLOW's own engine leg (主开发 r1542 (1) / (2)) ═══
console.log('⑬ (f) the purge\'s failure through the engine\'s own remove()');
// (f) THE PURGE'S FAILURE THROUGH THE REAL ROAD: an account that forgets its data (fake-poll given purge-on-remove), removed by
// the engine's own remove() → removeRecord → purgeIfDeclared, whose journal the storage does not rewrite now (the store's
// journalDurable answers false). The PERSON's reply says it (r1542 (1)), the log says it, the audit row is 'purge-owed'.
// CONTROL: the same road with the compaction landed — a plain reply, the audit 'purge'.
async function purgeLeg(fails, tag) {
  const D = path.join(ROOT, `p-${tag}`); fs.cpSync(TPL_E, D, { recursive: true });
  const caps = FAKE.fakePoll.caps, had = caps.retention, said = [], audits = [];
  caps.retention = 'purge-on-remove';
  try {
    const clock = { t: TE };
    const e = ENG.create({ dataDir: D, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => clock.t, log: { ...quiet, warn: (...a) => said.push(a.join(' ')) }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
    const a0 = e.store.audit; e.store.audit = (rec) => { audits.push(rec); return a0 ? a0.call(e.store, rec) : undefined; };
    e.store.index.journalDurable = () => Promise.resolve(!fails);   // the storage's answer to the compaction
    let reply = null; try { reply = await e.remove(AE); } catch (err) { reply = { threw: (err && err.message) || String(err) }; }
    try { e.stop(); } catch { } try { await e.store.close?.(); } catch { }
    return { reply, owed: audits.some((x) => x && x.op === 'purge-owed'), clean: audits.some((x) => x && x.op === 'purge'), said: said.some((l) => /could not be rewritten now/.test(l)) };
  } finally { if (had === undefined) delete caps.retention; else caps.retention = had; }
}
{
  const pf = await purgeLeg(true, 'purge-fails');
  ok(pf.reply && pf.reply.removed === true && pf.reply.journalOwed === true && /not erased from disk yet/.test(pf.reply.note || '') && pf.owed && !pf.clean && pf.said, `⑬ (f) THE PURGE'S FAILURE through the real remove(): the person's reply says it (journalOwed ${pf.reply && pf.reply.journalOwed}: «${pf.reply && pf.reply.note}»), the audit row is 'purge-owed' (${pf.owed}), the log says it (${pf.said})`, pf);
  const pc = await purgeLeg(false, 'purge-lands');
  ok(pc.reply && pc.reply.removed === true && !pc.reply.journalOwed && pc.clean && !pc.owed, `⑬ (f) CONTROL: the same road with the compaction landed — a plain reply (journalOwed ${pc.reply && pc.reply.journalOwed}), the audit row 'purge' (${pc.clean})`, pc);
}

SW.storeWriter().stop();   // the process's own writer, which the engines' stores ran on
fs.rmSync(ROOT, { recursive: true, force: true });
report();
