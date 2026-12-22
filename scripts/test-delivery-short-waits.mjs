#!/usr/bin/env node
// test-delivery-short-waits — B-574d SET TWO (主开发 r15056, lane lg-store-writes): THE DELIVERY'S DOORS THAT ANSWER AT ONCE WAIT A SHORT TIME, ONCE
// A SPELL. A message stashed for a conversation, a restore, a delivery parked for a retry each answer «stored» in the same call, so each waits on
// the hub's loop for its file's landing. Before, up to the writer's own bound (30 s under systemd, 10 s in a pod), again at every message. FAST,
// in-process: the REAL deliverer, hand-over view and clear over scratch folders, the REAL store writer with its stand-in thread (the REAL
// writeJob; a placed hold or refusal is that thread's). Judged by FACTS — what each door asked the writer, what the files hold, what was posted —
// never by a wall-clock bound; each red copy carries its witness (主开发 r5135 law 1).
//   W1 a storage that does not answer: a message's door asks 500 ms, comes back «not on disk yet», the message kept; ten messages to ten
//      conversations ask ONCE. RED: no spell — ten waits
//   W2 a disk slower than the bound that does land: inside thirty seconds of the miss no door waits again, landing or not; after them one does.
//      RED: the spell ended by the landing alone — a wait at every message
//   W3 a door inside the spell answers the file's own last word: no failure since — a card's entry KEPT; a write that FAILED — taken back, its
//      producer told; the folder refused since — taken back too. RED: every skipped wait read as «in flight» — the card's entry kept over a write
//      that failed; RED: the folder's refusal not asked — kept over a folder nothing is written in
//   W4 the park's doors and the stamps before a post read ONE spell: a door's wait ran out, the next due post is put back with no wait of its own
//   W5 A PARKED ENTRY'S CLAIM NOT ON DISK POSTS NOTHING (point 5): the press is told, everything keeps waiting, no claim left; once the disk
//      answers it is posted ONCE, the claim in the file at the post. RED: the post that does not wait for it — the frame leaves over an unstamped file
//   W6 …the park HELD unread posts (its entries are in memory only)
//   W7 THE CLEAR'S ANSWER WAITS FOR THE LIST AND THE PARK, the loop turning: a hold — «not on disk» at its bound (20 s in the hub, 250 ms here); a landing — the words
//      in neither file at the answer. RED: the clear that asks the jobs' store alone — «cleared» with the words still in the file
//   W8 a restore's two files share ONE bound; a memory that missed it is not waited for again inside its own spell
//   W9 the list's healthy landing on this machine, measured and printed (judged nothing)
//   W10 ANOTHER STORE's WRITE HANGS: a message's door waits its 500 ms behind it, the next ones not at all — and the list lands by itself a second
//      into that write, which still hangs. RED: a writer whose own clock moves nothing aside — the messages in memory only for as long as it hangs
//   W11 A DISK THAT LANDS EVERY WRITE OF THE PARK LATER THAN A POST WAITS FOR IT: two waits in thirty seconds, then the posts wait for their end.
//      RED: the second miss reads nothing — a wait at every landing, the loop held most of the time and nothing posted
// A HEALTHY phase runs with the writer's clock slowed (its 500 ms pass in ten seconds of this machine's time), so a loaded machine misses no
// bound the leg did not place; a wait runs out only over a hold the leg placed and lifts itself, the clock run ten times faster meanwhile.
// Run: node scripts/test-delivery-short-waits.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('dlshort');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js', RP = 'src/server/record-clear.js';
const DELIVER = require(path.join(REPO, DP)), SH = require(path.join(REPO, SP)), CLEAR = require(path.join(REPO, RP));
const AR = require(path.join(REPO, 'src/agent-routes.js')), JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const SWM = require(path.join(REPO, 'src/store-writer.js')), STANDS = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const PLANTS = new Map();
globalThis.__dlshortPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); return false; };
const MARK = (n) => `globalThis.__dlshortPlant && globalThis.__dlshortPlant(${JSON.stringify(n)})`;
const redIf = (n, cond, words, detail) => { if ((PLANTS.get(n) || 0) > 0) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (主开发 r5135 law 1)`); return true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a FACT waited for, never a margin: bounded, the bound answers false */
const until = async (fact, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) return false; await sleep(5); } };

const STASH = 'msg-stash.json', PARK = 'msg-retry.json', MEMO = 'stash-handover.json';
const T0 = Date.UTC(2026, 10, 30, 12, 0);   // made up
const cidOf = (n) => `dddddddd-0000-4000-8000-${String(n).padStart(12, '0')}`;
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
const rowsOf = (dir, f, cid) => { const j = readJson(dir, f); return j && Array.isArray(j[cid]) ? j[cid] : []; };
const msg = (text, more = {}) => ({ source: 'agent', kind: 'peer', fromName: 'a made-up peer', text, ...more });
let seq = 0;
const HEALTHY = 0.05, PLACED = 10;   // the writer's clock against this machine's: slowed while nothing is held, fast over a placed hold
/** one hub's delivery over its own folder. `speed(k)`: the WRITER's clock runs k times real time from here on (never back) — the deliverer's own
 *  clock is the suite's (`c.now`), so a spell of thirty seconds is a number, never a wait */
function rig({ D = DELIVER, S = SH, C = CLEAR, W = SWM, clearLandMs = undefined, claimLandMs = 150, plant = null } = {}) {
  const dir = path.join(ROOT, 'r' + (++seq)); fs.mkdirSync(dir, { recursive: true });
  if (plant) plant(dir);
  const stand = STANDS.make(path.join(dir, 'ctl')), c = { now: T0, timers: [] };
  let k0 = HEALTHY, r0 = Date.now(), base = 1e9;
  const clockNow = () => base + (Date.now() - r0) * k0, speed = (k) => { base = clockNow(); r0 = Date.now(); k0 = k; };
  const writer = W.create({ workerPath: stand.path, log: { warn() { }, log() { }, error() { } }, now: clockNow });
  const asked = [], real = writer.flushSync;   // every synchronous wait a door asked: its file, the bound it named, whether it landed
  writer.flushSync = function (names, o) { const r = real.call(this, names, o), file = path.basename(String((names || [])[0] || '')); asked.push({ file, budgetMs: o && o.budgetMs != null ? o.budgetMs : null, landed: !!r && !(r.left || []).length }); return r; };
  const waits = (file) => asked.filter((x) => x.file === file);
  const sessions = new Map(), live = new Set(), posts = [], logs = [], said = [];
  const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const deliver = D.create({
    dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log: (...a) => logs.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text, park: rowsOf(dir, PARK, peer.name) }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend: () => { }, releaseSpend: () => { }, writer, ...(clearLandMs ? { clearLandMs } : {}),
  });
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => null, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, claimLandMs, writer, handoverLandMs: 100, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => c.now, dataDir: dir });
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  deliver.registerOwedWake('test-short', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
  // the person's clear of a job over the REAL clear: its store a stand-in that answers «on disk» at once — what is left to wait for is the delivery's own files
  const jobs = { ready: true, clearJobs: (ids) => { deliver.redactStash((e) => (e && String(e.text || '').includes('CLEAR-ME') ? { text: 'cleared' } : null), { jobIds: ids }); return { cleared: ids.slice(), already: [], unknown: [], refused: [] }; }, persisted: (answer) => { answer(true); return Promise.resolve(true); } };
  const clear = C.create({ getJobs: () => jobs, getHandover: () => view, getDeliver: () => deliver, log: (...a) => logs.push(a.join(' ')) });
  const goLive = (cid) => { live.add(cid); const s = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }; sessions.set('w-' + cid, s); return s; };
  /** the suite's clock moved to `to`, each timer fired in its order (no landing waited for between them: a leg places its own) */
  const advanceTo = async (to) => { for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > to) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await sleep(2); } c.now = to; await sleep(2); };
  const owe = (cid, key, retryInMs = 60_000) => deliver.parkOwedWake(cid, { producer: 'test-short', key, retryInMs, text: 'a wake held for the pace', meta: { k: key } });
  /** PLACED: `file`'s writes held until `lift` — a wait for one of them runs out in 50 ms of this machine's time */
  const hold = (file) => { stand.holdUntil(file); speed(PLACED); };
  const lift = async (file) => { speed(HEALTHY); stand.unhold(file); await landed(); };
  const landed = async () => { await deliver.whenStashOnDisk({ timeoutMs: 8000 }); await deliver.whenRetryOnDisk({ timeoutMs: 8000 }); await new Promise((r) => setImmediate(r)); };
  const end = () => { for (const f of [STASH, PARK, MEMO]) { stand.unhold(f); stand.failOn(f, false); } try { deliver.closeRetries(); } catch { /* ends */ } try { writer.stop(); } catch { /* ends */ } };
  return { dir, stand, c, writer, asked, waits, deliver, view, clear, posts, logs, said, goLive, advanceTo, owe, landed, speed, hold, lift, end };
}

const SKIP_LINE = "      const skip = !full && inSpell(f);\n";
const IN_SPELL = "if (!s.landed || nowMs() - s.at < SPELL_FLOOR_MS) return true;";
const LAST_WORD = "landingOwed = true; stashInFlight = !lastWriteError && !folderRefused(); return false; }";
const SLOW_LEFT = 'return s && s.again ? ';
const PARK_WAIT = "    if (await park) return null;\n";
const COPIES = "    const copies = !touched.memory ? [] : [[getHandover, 'the memory of delivered hand-overs'], [getDeliver, 'the messages waiting for conversations']]";

console.log('W1 a storage that does not answer: one short wait a spell, never one a message');
{
  const run = async (D) => {
    const r = rig({ D });
    try {
      r.deliver.stashFor(cidOf(1), msg('a first message')); await r.landed();
      const before = r.waits(STASH).length;
      r.stand.clearApplied(STASH); r.hold(STASH);   // PLACED: the list's writes held until this leg lifts them
      const answers = []; for (let k = 1; k <= 10; k++) answers.push(r.deliver.stashFor(cidOf(k), msg(`message ${k}`)));
      const asked = r.waits(STASH).slice(before), kept = [...Array(10)].filter((_, i) => r.deliver.stashEntries(cidOf(i + 1)).some((e) => e.text.includes(`message ${i + 1}`))).length;
      const formed = await until(() => r.stand.applied(STASH).includes('hold'));
      await r.lift(STASH);
      return { formed, asked: asked.map((x) => x.budgetMs), missed: asked.every((x) => !x.landed), stored: answers.filter((a) => a && a.stored).length, why: String((answers[1] || {}).why || ''), kept, disk: [...Array(10)].filter((_, i) => rowsOf(r.dir, STASH, cidOf(i + 1)).some((e) => e.text.includes(`message ${i + 1}`))).length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.formed && w.asked.length === 1 && w.asked[0] === 500 && w.missed && w.stored === 0 && w.kept === 10 && w.disk === 10, `W1 ten messages to ten conversations over a list the storage holds: the loop waited ${w.asked.length} time(s), ${w.asked[0]} ms at most; none said «stored» (${w.stored}), all ten kept in memory (${w.kept}) and on disk once the storage answers (${w.disk})`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[SKIP_LINE, `      const skip = ${MARK('W1')};\n`]], 'no spell'));
  redIf('W1', x.asked.length === 10, `W1 RED CONTROL (no spell): the loop waited ${x.asked.length} times, once a message`, x);
}

console.log('W2 a disk slower than the bound that does land: one wait in thirty seconds, never one a landing');
{
  const run = async (D) => {
    const r = rig({ D });
    try {
      const C = cidOf(20); r.deliver.stashFor(C, msg('a first message')); await r.landed();
      const n0 = r.waits(STASH).length, at = [];
      // PLACED: each write is held past the bound of a wait for it, then lands
      const say = async (sec) => { r.c.now = T0 + sec * 1000; r.hold(STASH); const n = r.waits(STASH).length; r.deliver.stashFor(C, msg(`at ${sec} s`)); if (r.waits(STASH).length > n) at.push(sec); await r.lift(STASH); };
      for (const sec of [0, 5, 12, 29, 31, 45]) await say(sec);   // each one lands before the next is said
      return { at, asked: r.waits(STASH).slice(n0).map((x) => x.budgetMs), missed: r.waits(STASH).slice(n0).every((x) => !x.landed), disk: rowsOf(r.dir, STASH, C).length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.at.join() === '0,31' && w.asked.every((b) => b === 500) && w.missed && w.disk === 7, `W2 six messages over 45 s, each landed before the next: the loop waited at second ${w.at.join(' and ')} alone; all ${w.disk} on disk`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[IN_SPELL, `if (!s.landed || ${MARK('W2')}) return true;`]], 'the landing alone ends the spell'));
  redIf('W2', x.at.length === 6, `W2 RED CONTROL (the landing alone ends the spell): the loop waited at second ${x.at.join(', ')} — a wait at every message`, x);
}

console.log('W3 a door inside the spell answers the file\'s own last word');
{
  const run = async (D) => {
    const r = rig({ D });
    try {
      const C = cidOf(30), heard = []; r.deliver.onStash((ev, cid, entries) => heard.push(ev + ':' + entries.map((e) => e.ref || '-').join()));
      const card = (ref) => { try { return r.deliver.stashFor(C, msg('a made-up receipt', { ref })); } catch (e) { return { threw: String(e && e.message) }; } };
      const has = (ref) => r.deliver.stashEntries(C).some((e) => e && e.ref === ref);
      r.deliver.stashFor(C, msg('a first message')); await r.landed();
      r.hold(STASH); r.deliver.stashFor(C, msg('the one that waits'));   // the wait runs out: the spell opens
      const n = r.waits(STASH).length, a = card('p-held'), keptHeld = has('p-held');
      const word = r.writer.whyNotDurable; r.writer.whyNotDurable = () => ({ why: 'failed', code: 'EFOLDER' });   // PLACED: another store's write found the folder replaced
      const f = card('p-folder'), keptFolder = has('p-folder'); r.writer.whyNotDurable = word;
      r.stand.failOn(STASH, true); r.stand.unhold(STASH);   // the same write answers now: REFUSED
      const refused = await until(() => !!r.deliver.stashHealth().error && !r.deliver.stashHealth().owed);
      const b = card('p-failed'), keptFailed = has('p-failed'), waited = r.waits(STASH).length - n;
      r.stand.failOn(STASH, false);
      return { refused, waited, held: { stored: a && a.stored, kept: keptHeld, why: String((a && a.why) || '') }, folder: { stored: f && f.stored, kept: keptFolder }, failed: { stored: b && b.stored, kept: keptFailed } };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  if (!w.refused) ok(false, 'W3 NOT FORMED: the placed refusal never answered', w);
  else ok(w.waited === 0 && w.held.stored === false && w.held.kept && w.folder.stored === false && !w.folder.kept && w.failed.stored === false && !w.failed.kept, 'W3 three receipts with a card, all inside the spell, none waited for: the write still in flight — kept, «not on disk yet»; the folder refused since, the write refused since — taken back, their cards told', w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[LAST_WORD, `landingOwed = true; stashInFlight = !(${MARK('W3')}); return false; }`]], 'every skipped wait read as in flight'));
  if (x.refused) redIf('W3', x.failed.kept === true, 'W3 RED CONTROL (every skipped wait read as «in flight»): the receipt is kept over a write that failed — its card says it waits', x);
  PLANTS.clear();
  const y = await run(copyOf(DP, [[LAST_WORD, `landingOwed = true; stashInFlight = !lastWriteError && !(${MARK('W3f')}); return false; }`]], 'the folder not asked'));
  redIf('W3f', y.folder.kept === true, 'W3 RED CONTROL (the folder\'s refusal not asked): the receipt is kept over a folder nothing is written in', y);
}

console.log('W4 the park\'s doors and the stamps before a post read one spell');
{
  const r = rig({});
  try {
    const C = cidOf(40), E = cidOf(41); r.goLive(C); r.goLive(E);
    r.owe(C, 'k-1'); await r.landed(); const n0 = r.waits(PARK).length;
    r.hold(PARK); r.owe(E, 'k-2');   // a delivery's park over a storage that holds it: its wait runs out
    const door = r.waits(PARK).slice(n0);
    await r.advanceTo(T0 + 61_000);   // both fall due: each stamp before its post reads the same spell
    const stamps = r.waits(PARK).length - n0 - door.length, posted = r.posts.length;
    await r.lift(PARK); await r.advanceTo(r.c.now + 1); await until(() => r.posts.length >= 2);
    ok(door.length === 1 && door[0].budgetMs === 500 && !door[0].landed && stamps === 0 && posted === 0 && r.posts.length === 2, `W4 a parked delivery's wait ran out (${door.length} wait of ${door[0] && door[0].budgetMs} ms); the two posts due after it were put back with no wait of their own (${stamps}), nothing posted (${posted}); the landing sent each once (${r.posts.length})`, { door, stamps, posted, after: r.posts.length });
  } finally { r.end(); }
}

console.log('W5 a parked entry\'s claim not on disk posts nothing; on disk, it posts once');
{
  const run = async (S) => {
    const r = rig({ S });
    try {
      const C = cidOf(50); r.goLive(C);
      await r.deliver.deliverToConversation(C, 'a made-up report', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });   // posted: the floor holds the next one
      await r.deliver.deliverToConversation(C, 'a second made-up report', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });
      r.deliver.stashFor(C, msg('a made-up message')); await r.landed();
      const parked = r.deliver.retryEntries(C).length, n0 = r.posts.length;
      r.stand.clearApplied(PARK); r.hold(PARK);   // PLACED: the claim's write held
      const w0 = r.waits(PARK).length, a = await r.view.handOver('w-' + C), waits = r.waits(PARK).length - w0;
      const first = { code: a && a.code, posted: r.posts.length - n0, stamp: r.posts.length > n0 ? r.posts[r.posts.length - 1].park.filter((e) => e.ho).length : null, parked: r.deliver.retryEntries(C).length, claimed: r.deliver.retryEntries(C).filter((e) => e.ho).length, listed: r.deliver.stashEntries(C).filter((e) => !e.ho).length };
      const said = r.said.filter((l) => /still being retried is not on disk within .* nothing is posted/.test(l)).length;
      await r.lift(PARK);
      let b = null; for (let k = 0; k < 60; k++) { b = await r.view.handOver('w-' + C); if (!b || b.ok || b.code !== 'claim_not_saved') break; }   // a loaded machine may miss the claim's 150 ms: the press again, as a person's
      await r.landed();
      const p = r.posts[r.posts.length - 1];
      return { formed: r.stand.applied(PARK).includes('hold'), parked, waits, first, again: { ok: !!(b && b.ok), posted: r.posts.length - n0, stamp: p ? p.park.filter((e) => e.ho).length : null, both: !!p && p.text.includes('a second made-up report') && p.text.includes('a made-up message'), left: rowsOf(r.dir, PARK, C).length }, said };
    } finally { r.end(); }
  };
  const w = await run(SH);
  if (!w.formed || w.parked !== 1) ok(false, 'W5 NOT FORMED: no parked entry, or its placed hold never applied', w);
  else {
    ok(w.first.code === 'claim_not_saved' && w.first.posted === 0 && w.first.parked === 1 && w.first.claimed === 0 && w.first.listed === 1 && w.waits === 0 && w.said === 1, `W5 the claim not on disk: nothing posted (${w.first.posted}), the press told by name (${w.first.code}), the parked report and the message both waiting, no claim left (${w.first.claimed}); the loop never waited (${w.waits})`, w);
    ok(w.again.ok && w.again.posted === 1 && w.again.stamp === 1 && w.again.both && w.again.left === 0, `W5 the storage answers: ONE post carries both (${w.again.posted}), the claim in the park's file at that post (${w.again.stamp}), then the park lets go (${w.again.left} left)`, w);
  }
  PLANTS.clear();
  const x = await run(copyOf(SP, [[PARK_WAIT, `    ${MARK('W5')}; return null;\n`]], 'the post not waiting for the park\'s claim'));
  redIf('W5', x.first.posted === 1 && x.first.stamp === 0, `W5 RED CONTROL (the post not waiting): the frame left over a file with no claim (${x.first.stamp} stamped) — a crash there posts it again at the next start, billed`, x);
}

console.log('W6 the park held unread posts: its entries are in memory only');
{
  const real = fs.readFileSync; let r = null, n = 0;
  try {
    r = rig({ claimLandMs: 8000, plant: (dir) => { fs.writeFileSync(path.join(dir, PARK), '{}'); const f = path.resolve(dir, PARK); fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f) { n++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; } });
  } finally { fs.readFileSync = real; }
  try {
    const C = cidOf(60); r.goLive(C);
    await r.deliver.deliverToConversation(C, 'a made-up report', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });
    await r.deliver.deliverToConversation(C, 'a second made-up report', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });
    const parked = r.deliver.retryEntries(C).length, n0 = r.posts.length, a = await r.view.handOver('w-' + C);
    ok(n >= 1 && parked === 1 && !!(a && a.ok) && r.posts.length - n0 === 1, `W6 the park's file could not be read: the hand-over of the report parked since goes out once (${r.posts.length - n0})`, { reads: n, parked, a });
  } finally { r.end(); }
}

console.log('W7 a clear\'s answer waits for the list and the park, the loop turning');
{
  const run = async (C, { landing = false } = {}) => {
    const r = rig({ C, clearLandMs: landing ? 8000 : 250 });
    try {
      const X = cidOf(70); r.goLive(X);
      await r.deliver.deliverToConversation(X, 'a made-up report', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });
      await r.deliver.deliverToConversation(X, 'CLEAR-ME in the park', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up' });
      r.deliver.stashFor(X, msg('CLEAR-ME in the list')); await r.landed();
      const words = () => [STASH, PARK].filter((f) => rowsOf(r.dir, f, X).some((e) => String(e.text).includes('CLEAR-ME'))).length;
      const before = words(), w0 = r.asked.length;
      for (const f of [STASH, PARK]) if (landing) r.stand.hold(f, 60); else r.stand.holdUntil(f);
      let turns = 0, answered = false; const spin = (async () => { while (!answered) { turns++; await new Promise((res) => setImmediate(res)); } })();
      const a = await r.clear.clearMany([{ kind: 'job', id: 'jb-made-up' }], { caller: { role: 'owner' } });
      const at = words(); answered = true; await spin;
      return { before, ok: !!(a && a.ok), notOnDisk: !!(a && a.notOnDisk), at, turns, waits: r.asked.length - w0, said: r.logs.filter((l) => /cleared in memory, the messages waiting for conversations not on disk yet/.test(l)).length };
    } finally { r.end(); }
  };
  const h = await run(CLEAR), g = await run(CLEAR, { landing: true });
  ok(h.before === 2 && h.ok && h.notOnDisk && h.at === 2 && h.waits === 0 && h.turns > 1 && h.said === 1, `W7 both files held: the clear answers «not on disk yet» (the words still in ${h.at} files), the loop never waited (${h.waits}) and turned ${h.turns} times`, h);
  ok(g.before === 2 && g.ok && !g.notOnDisk && g.at === 0 && g.waits === 0, `W7 both land late: the clear answers once the words are in neither file (${g.at})`, g);
  PLANTS.clear();
  const x = await run(copyOf(RP, [[COPIES, `    const copies = !(${MARK('W7')}) ? [] : [[getHandover, 'the memory of delivered hand-overs'], [getDeliver, 'the messages waiting for conversations']]`]], 'the clear that asks the stores alone'));
  redIf('W7', x.ok && !x.notOnDisk && x.at === 2, `W7 RED CONTROL (the clear that asks the jobs' store alone): «cleared», with the words still in ${x.at} files`, x);
}

console.log('W8 a restore\'s two files share one bound');
{
  const r = rig({});
  try {
    const C = cidOf(80), memo = path.join(r.dir, MEMO), rows = (k) => [msg(`a restored message ${k}`, { ts: T0 + k, sid: `s-${k}` })];
    const own = (v) => r.writer.dirty(memo, { name: 'stash-handover.write', produce: () => Buffer.from(JSON.stringify({ v })), mode: 0o600, rank: 0, urgent: true, answers: true });
    r.deliver.stashFor(C, msg('a first message')); await r.landed();
    r.hold(MEMO); own(1); const n = r.asked.length;
    r.deliver.restoreStash(C, rows(1), { keptBy: 'handover-handed', first: memo });
    const one = r.asked.slice(n), n2 = r.asked.length;
    own(2); r.deliver.restoreStash(C, rows(2), { keptBy: 'handover-handed', first: memo });
    const two = r.asked.slice(n2);
    ok(one.length === 2 && one[0].file === MEMO && one[0].budgetMs === 500 && !one[0].landed && one[1].file === STASH && one[1].budgetMs <= 500 - one[0].budgetMs + 1 && two.every((x) => x.file !== MEMO), `W8 the memory's mark first (${one[0] && one[0].budgetMs} ms), the list with what is left of it (${one[1] && one[1].budgetMs} ms); the next restore does not wait for that memory again (${two.map((x) => x.file).join() || 'no wait'})`, { one, two });
  } finally { r.end(); }
}

console.log('W10 another store\'s write hangs: the list lands by itself, one second into it');
{
  const OTHER = 'made-up-other.json';
  const run = async (W, boundMs) => {
    const r = rig({ W });
    try {
      const C = cidOf(90), other = path.join(r.dir, OTHER);
      r.deliver.stashFor(C, msg('a first message')); await r.landed();
      r.stand.holdUntil(OTHER); r.writer.dirty(other, { name: 'made-up-other.write', produce: () => '{}', debounceMs: 0, urgent: true, answers: true });   // PLACED: an answering store of its own, its write held
      const formed = await until(() => r.stand.applied(OTHER).includes('hold')), n = r.waits(STASH).length; r.speed(PLACED);   // the held write is a fraction of a second old by the writer's clock: no wait moves it aside, the clock alone does
      for (let k = 1; k <= 3; k++) r.deliver.stashFor(C, msg(`behind it ${k}`));
      const asked = r.waits(STASH).slice(n), landed = await until(() => rowsOf(r.dir, STASH, C).length === 4, boundMs), hangs = !fs.existsSync(other);
      r.speed(HEALTHY); r.stand.unhold(OTHER); await until(() => fs.existsSync(other)); await r.landed();
      return { formed, asked: asked.map((x) => x.budgetMs), missed: asked.every((x) => !x.landed), landed, hangs, after: rowsOf(r.dir, STASH, C).length, other: fs.existsSync(other) };
    } finally { r.stand.unhold(OTHER); r.end(); }
  };
  PLANTS.clear();
  const [w, x] = await Promise.all([run(SWM, 8000), run(copyOf('src/store-writer.js', [['    watchHung(LS);', `    ${MARK('W10')};`]], 'the writer\'s clock moves nothing aside'), 1500)]);
  ok(w.formed && w.asked.length === 1 && w.asked[0] === 500 && w.missed && w.landed && w.hangs && w.after === 4 && w.other, `W10 three messages behind another store's hung write: ${w.asked.length} wait of ${w.asked[0]} ms, then all in the list's file while that write still hangs (${w.hangs}); it lands too once the storage answers`, w);
  redIf('W10', x.formed && !x.landed && x.hangs && x.after === 4, `W10 RED CONTROL (the writer's own clock moves nothing aside): the messages stand in memory only for as long as the other write hangs`, x);
}

console.log('W11 a disk that lands every write of the park later than a post waits for it');
{
  const run = async (D) => {
    const r = rig({ D });
    try {
      const C = cidOf(110), E = cidOf(111); r.goLive(C); r.goLive(E);
      r.owe(C, 'k-1'); r.owe(E, 'k-2', 70_000); await r.landed();
      const n0 = r.waits(PARK).length, at = [];
      r.hold(PARK);
      for (let s = 0; s <= 30; s++) {   // half a minute of the deliverer's clock from the first post due: each write held past its wait, then landed
        const n = r.waits(PARK).length; await r.advanceTo(T0 + 60_000 + s * 1000);
        for (let k = r.waits(PARK).length - n; k > 0; k--) at.push(s);
        await r.lift(PARK); r.hold(PARK);
      }
      const asked = r.waits(PARK).slice(n0), slow = r.posts.length;
      await r.lift(PARK); await r.advanceTo(r.c.now + 40_000); await until(() => r.posts.length >= 2); await r.landed();   // the storage is quick again: the floor ends, each goes once
      return { at, budgets: asked.every((x) => x.budgetMs === 500 && !x.landed), slow, to: r.posts.map((p) => p.cid).sort().join() === [C, E].sort().join(), left: r.deliver.retryEntries(C).length + r.deliver.retryEntries(E).length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.at.length === 2 && w.budgets && w.slow === 0 && w.to && w.left === 0, `W11 two parked deliveries over half a minute of such a disk: the loop waited at second ${w.at.join(' and ')} alone, nothing posted meanwhile (${w.slow}); quick again, each went once`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[SLOW_LEFT, `return s && s.again && ${MARK('W11')} ? `]], 'the second miss reads nothing'));
  redIf('W11', x.at.length >= 20 && x.slow === 0, `W11 RED CONTROL (the second miss reads nothing): the loop waited ${x.at.length} times in that half minute, a wait at every landing, and nothing was posted`, x);
}

console.log('W9 the measure');
{
  const wr = SWM.create({ log: { warn() { }, log() { }, error() { } } }), took = [], real = wr.flushSync, dir = path.join(ROOT, 'measure'); fs.mkdirSync(dir, { recursive: true });
  wr.flushSync = function (names, o) { const t0 = process.hrtime.bigint(), r = real.call(this, names, o); if (path.basename(String((names || [])[0])) === STASH && r && !(r.left || []).length) took.push(Number(process.hrtime.bigint() - t0) / 1e6); return r; };
  const d = DELIVER.create({ dataDir: dir, activeSessions: new Map(), serverSetting: () => undefined, log: () => { }, writer: wr, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) } });
  try {
    for (let k = 0; k < 40; k++) d.stashFor(cidOf(900 + (k % 8)), msg(`a made-up message ${k} ` + 'x'.repeat(1500)));
    const s = took.slice().sort((a, b) => a - b); let bytes = 0; try { bytes = fs.statSync(path.join(dir, STASH)).size; } catch { /* none */ }
    console.log(`  ⏱ W9 a healthy landing of the list on this machine (the real store writer: its thread's write and rename, the loop's synchronous wait): ${s.length} landings, the median ${s.length ? s[s.length >> 1].toFixed(2) : '—'} ms, the longest ${s.length ? s[s.length - 1].toFixed(2) : '—'} ms, the list ${Math.round(bytes / 1024)} KB at the end`);
  } finally { try { wr.stop(); } catch { /* ends */ } }
}

report();
