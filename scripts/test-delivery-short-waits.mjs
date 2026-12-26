#!/usr/bin/env node
// test-delivery-short-waits — B-574d SET TWO (主开发 r15056, lane lg-store-writes): THE DELIVERY'S DOORS THAT ANSWER AT ONCE WAIT A SHORT TIME, ONCE
// A SPELL. A message stashed for a conversation, a restore, a delivery parked for a retry each answer «stored» in the same call, so each waits on
// the hub's loop for its file's landing. Before, up to the writer's own bound (30 s under systemd, 10 s in a pod), again at every message. FAST,
// in-process: the REAL deliverer, hand-over view and clear over scratch folders, the REAL store writer with its stand-in thread (the REAL
// writeJob; a placed hold or refusal is that thread's). Judged by FACTS — what each door asked the writer, what the files hold, what was posted —
// never by a wall-clock bound; each red copy carries its witness (主开发 r5135 law 1).
//   W1 a storage that does not answer: a message's door asks 500 ms, comes back «not on disk yet», the message kept; ten messages to ten
//      conversations ask ONCE. RED: no spell — a wait a message
//   W2 a disk slower than the bound that does land: inside thirty seconds of the miss no door waits again, landing or not; after them one does.
//      RED: the spell ended by the landing alone — a wait at every message
//   W3 a door inside the spell answers the file's own last word: no failure since — a card's entry KEPT; a write that FAILED — taken back, its
//      producer told; the folder refused since — taken back too. RED: every skipped wait read as «in flight» — the card's entry kept over a write
//      that failed; RED: the folder's refusal not asked — kept over a folder nothing is written in
//   W4 the park's doors read ONE spell: a door's wait ran out, the next ten parks ask for no wait of their own. The next due posts wait for their
//      stamps OFF the loop (主开发 r15177) and go at the landing, none put back. REDS: the doors with no spell — a wait at each; the stamps that
//      read a door's miss as theirs — each due post put back
//   W5 A PARKED ENTRY'S CLAIM NOT ON DISK POSTS NOTHING (point 5): the press is told, everything keeps waiting, no claim left; once the disk
//      answers it is posted ONCE, the claim in the file at the post. The hand-over of a RESUMED conversation the same way. REDS: the post that
//      does not wait for it, on either road — the frame leaves over an unstamped file
//   W6 …the park HELD unread posts (its entries are in memory only). RED: a hold read as «not on disk» — nothing is posted for as long as it stands
//   W7 THE CLEAR'S ANSWER WAITS FOR THE LIST AND THE PARK, the loop turning: a hold — «not on disk» at its bound (20 s in the hub, 250 ms here); a landing — the words
//      in neither file at the answer. RED: the clear that asks the jobs' store alone — «cleared» with the words still in the file
//   W7b …AND FOR WORDS THAT LEFT A MOMENT BEFORE IT (主开发 r15681): a turn took them, the memory forgot them — in no memory, still in the file until
//      that write lands. One file a run (the list, the park, the memory of delivered hand-overs, the ladder's own file of what waits in a wrapper's queue). REDS: each left out —
//      «cleared» with the words in it
//   W7c …and where that last file cannot be read, nobody knows whether it holds them: «not on disk yet», at once. RED: not asked — «cleared»
//   W8 a restore's two files share ONE bound; a memory that missed it is not waited for again inside its own spell. REDS: a bound for each; the
//      memory's miss opens nothing
//   W9 the list's healthy landing on this machine, measured and printed (judged nothing)
//   W10 ANOTHER STORE's WRITE HANGS: a message's door waits its 500 ms behind it, the next ones not at all — and the list lands by itself a second
//      into that write, which still hangs. RED: a writer whose own clock moves nothing aside — the messages in memory only for as long as it hangs
//   W11 A DISK THAT LANDS EVERY WRITE OF THE PARK LATER THAN A POST WAITS FOR IT (three seconds, off the loop; 40 ms here): two waits in thirty
//      seconds, then the posts wait for their end. RED: the second miss reads nothing — a wait, a write and an event at every landing
//   W12 THE STOP AND THE START LAND WHAT WAS SAID LAST, INSIDE A SPELL TOO (主开发 r15177: that is where memory is lost), in server.js's own order: the
//      park is on disk when its door shuts (the writer's own bound), the list when the exit's FIRST pass returns — behind its own older write too,
//      moved aside by the park's; an earlier hand-over's claims are released on disk when the start answers. REDS: the short bound at the park's
//      door — the last parked delivery in no file there; at the start — the claims still stand in the file (the exit's: test-store-writer-lanes q8)
//   W13 THE AUTOMATIC HAND-OVERS TRY AGAIN BY THEMSELVES after a claim not saved (nobody may type there): the one armed at a turn's end, at 30 s
//      then a minute, said once; the one of a conversation owed a wake, at its chain's next step. REDS: the miss ends either — no look is left
//   W14 a write that hangs again and again is moved aside each time and SAID ONCE, until one of its landings is quick. RED: said every time
//   W15 a claim that FAILED names a code, else the error's NAME, never its message. RED: the message — a path in the journal
//   W16 WHERE THE TAKE-BACK (B-0ec4) AND THIS LAW MEET: a bare wake's message is gone at the last door, and what came during the resume is claimed
//      THERE — a second claim, under the same law: on disk, ONE post; not on disk in time, nothing is posted and no turn is asked for, what it took in
//      the park and the list is given back, and once the disk answers the next hand-over posts both once, or the parked report goes by itself. REDS:
//      that claim's answer not read — the frame leaves over an unstamped file; its releases not kept — the words stay claimed by a hand-over that ended
// A HEALTHY phase runs with the writer's clock slowed (its 500 ms pass in ten seconds of this machine's time), so a loaded machine misses no
// bound the leg did not place; a wait runs out only over a hold the leg placed and lifts itself, the clock run ten times faster meanwhile.
// door-budget: none — this suite JUDGES the bounds that helper widens, over writers of its own.
// Run: node scripts/test-delivery-short-waits.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { parkLanding } from './lib/park-landing.mjs';
import { placedOn } from './lib/door-budget.mjs';   // its reader of the stand-in's switches alone: no writer of this suite is handed to it (the head's «none»)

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

const STASH = 'msg-stash.json', PARK = 'msg-retry.json', MEMO = 'stash-handover.json', LEDGER = 'msg-queued.json';
const T0 = Date.UTC(2026, 10, 30, 12, 0);   // made up
const cidOf = (n) => `dddddddd-0000-4000-8000-${String(n).padStart(12, '0')}`;
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
const rowsOf = (dir, f, cid) => { const j = readJson(dir, f); return j && Array.isArray(j[cid]) ? j[cid] : []; };
const msg = (text, more = {}) => ({ source: 'agent', kind: 'peer', fromName: 'a made-up peer', text, ...more });
let seq = 0;
const HEALTHY = 0.05, PLACED = 10;   // the writer's clock against this machine's: slowed while nothing is held, fast over a placed hold
/** one hub's delivery over its own folder. `speed(k)`: the WRITER's clock runs k times real time from here on (never back) — the deliverer's own
 *  clock is the suite's (`c.now`), so a spell of thirty seconds is a number, never a wait */
function rig({ D = DELIVER, S = SH, C = CLEAR, W = SWM, clearLandMs = undefined, claimLandMs = 150, stampLandMs = undefined, plant = null, jm = null, groups = null } = {}) {
  const dir = path.join(ROOT, 'r' + (++seq)); fs.mkdirSync(dir, { recursive: true });
  const stand = STANDS.make(path.join(dir, 'ctl')), c = { now: T0, timers: [] };
  let k0 = HEALTHY, r0 = Date.now(), base = 1e9;
  const clockNow = () => base + (Date.now() - r0) * k0, speed = (k) => { base = clockNow(); r0 = Date.now(); k0 = k; }, age = (ms) => { base += ms; };   // age: the writer's clock goes on by `ms` at once — a timer of the writer's own runs on this machine's time, a faster clock never brings it forward
  if (plant) plant(dir, stand, speed);
  const written = [], writer = W.create({ workerPath: stand.path, log: { warn: (l) => written.push(String(l)), log() { }, error() { } }, now: clockNow });
  const asked = [], real = writer.flushSync;   // every synchronous wait a door asked: its file, the bound it named, whether it landed
  writer.flushSync = function (names, o) { const r = real.call(this, names, o), file = path.basename(String((names || [])[0] || '')); asked.push({ file, budgetMs: o && o.budgetMs != null ? o.budgetMs : null, landed: !!r && !(r.left || []).length }); return r; };
  const waits = (file) => asked.filter((x) => x.file === file);
  // the stamps before a post, waited for off the loop: the milliseconds each named (its `afterLanding` says what it is). A leg's short bound is its own while something is placed, never a healthy disk's
  const stamps = [], after = writer.afterLanding, durable = writer.durable; let stamp = false;
  writer.afterLanding = function (file, step, o) { if (/stamp|posting mark/.test(String(o && o.what))) stamp = true; return after.call(this, file, step, o); };
  writer.durable = function (file, o) { if (!stamp) return durable.call(this, file, o); stamp = false; stamps.push(o.timeoutMs); return durable.call(this, file, placedOn(stand) ? o : { ...o, timeoutMs: Math.max(o.timeoutMs, 8000) }); };
  const sessions = new Map(), live = new Set(), posts = [], logs = [], said = [], later = [], turns = { asked: 0 }, post = { misses: false };   // misses: an agent that does not answer — a transient miss, so the ladder parks the delivery
  const schedule = (fn, ms) => { if (ms < 1000) { const t = setTimeout(fn, ms); t.unref?.(); return t; } later.push({ fn, ms }); return null; };   // the view's own looks of a second or more: kept, run by the leg
  const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const deliver = D.create({
    dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log: (...a) => logs.push(a.join(' ')), renderBatch: AR.renderMsgStash,
    peerMsg: { findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { if (post.misses) return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }; posts.push({ cid: peer.name, text, park: rowsOf(dir, PARK, peer.name) }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: () => { turns.asked++; return { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }; }, noteSpend: () => { }, releaseSpend: () => { }, writer, ...(clearLandMs ? { clearLandMs } : {}), ...(stampLandMs ? { stampLandMs } : {}),
  });
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, schedule, getJobs: () => jm, getGroups: () => groups, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, claimLandMs, writer, handoverLandMs: 100, log: { log: (...a) => said.push(a.join(' ')), warn: (...a) => said.push(a.join(' ')) }, now: () => c.now, dataDir: dir });
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  deliver.registerRedactor((match, scope) => view.redactDelivered(match, scope));   // as server.js wires it: a clear reaches the memory of hand-overs through the ladder's door
  deliver.registerOwedWake('test-short', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
  // the person's clear of a job over the REAL clear: its store a stand-in that answers «on disk» at once — what is left to wait for is the delivery's own files
  const jobs = { ready: true, clearJobs: (ids) => { deliver.redactStash((e) => (e && String(e.text || '').includes('CLEAR-ME') ? { text: 'cleared' } : null), { jobIds: ids }); return { cleared: ids.slice(), already: [], unknown: [], refused: [] }; }, persisted: (answer) => { answer(true); return Promise.resolve(true); } };
  const clear = C.create({ getJobs: () => jobs, getHandover: () => view, getDeliver: () => deliver, log: (...a) => logs.push(a.join(' ')) });
  const goLive = (cid) => { live.add(cid); const s = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'live', _isStreaming: false }; sessions.set('w-' + cid, s); return s; };
  /** …or a Codex one in the middle of a turn: its wrapper takes a message into its own queue */
  const busyCodex = (cid) => { const wid = 'x-' + cid, s = { backendSessionId: cid, mode: 'chat', backend: 'codex', name: 'busy', host: null, socketPath: path.join(dir, 'c-' + wid), _isStreaming: true, _turnStateSeen: true, _turnOpenedAt: c.now, pty: { write() { } } }; live.delete(cid); sessions.delete('w-' + cid); sessions.set(wid, s); fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true }); fs.writeFileSync(path.join(dir, 'session-buffers', wid + '.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: 'codex', threadId: cid, caps: { peerMessage: true, queueVerbs: ['remove'] } })); return s; };
  /** the suite's clock moved to `to`, each timer fired in its order; the park's landing taken after each through the ONE helper (主开发 r10825),
   *  but where a leg PLACED something on the storage: what stands in flight then is its subject */
  const advanceTo = async (to) => { for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > to) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await sleep(2); if (!placedOn(stand)) await parkLanding(deliver, path.join(dir, PARK), writer); } c.now = to; await sleep(2); };
  /** a delivery the agent does not take now: the REAL ladder parks it for a retry */
  const park = async (cid, text) => { post.misses = true; try { return await deliver.deliverToConversation(cid, text, { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · made up', retry: { producer: 'test-short', meta: {} } }); } finally { post.misses = false; } };
  const owe = (cid, key, retryInMs = 60_000) => deliver.parkOwedWake(cid, { producer: 'test-short', key, retryInMs, text: 'a wake held for the pace', meta: { k: key } });
  /** PLACED: `file`'s writes held until `lift` — a wait for one of them runs out in 50 ms of this machine's time */
  const hold = (file) => { stand.holdUntil(file); speed(PLACED); };
  const lift = async (file) => { speed(HEALTHY); stand.unhold(file); await landed(); };
  const landed = async () => { await deliver.whenStashOnDisk({ timeoutMs: 8000 }); await deliver.whenRetryOnDisk({ timeoutMs: 8000 }); await new Promise((r) => setImmediate(r)); };
  const end = () => { for (const f of [STASH, PARK, MEMO, LEDGER]) { stand.unhold(f); stand.failOn(f, false); } try { deliver.closeRetries(); } catch { /* ends */ } try { writer.stop(); } catch { /* ends */ } };
  return { dir, stand, c, writer, written, later, turns, post, park, asked, waits, stamps, deliver, view, clear, posts, logs, said, goLive, busyCodex, advanceTo, owe, landed, speed, age, hold, lift, end };
}

const SKIP_LINE = "      const skip = !full && inSpell(f);\n";
const IN_SPELL = "if (!s.landed || nowMs() - s.at < SPELL_FLOOR_MS) return true;";
const LAST_WORD = "landingOwed = true; stashInFlight = !lastWriteError && !folderRefused(); return false; }";
const SLOW_LEFT = 'return s && s.again ? ';
const PARK_WAIT = "    if (parked && (jobsOn.landed || !waking.length)) return null;\n";
const PARK_SPELL = "    const skip = budgetMs > 0 && inSpell(retryFile);\n";
const STAMPS_OPEN = ' || slowLeft(retryFile) > 0;';
const WAKE_UNSAVED = '      if (unsaved) return unsaved;   // B-574d SET TWO, the same law';
const SINCE_UNSAVED = '        if (unsavedSince) return unsavedSince;   // the same law for the claim made here (B-574d SET TWO)', SINCE_KEPT = '        prep = claimed.prep = since;\n';
const UNREAD_POSTS = 'release.onDisk = (o) => (landing ? landing(o) : Promise.resolve(true)';
const ONE_ROOM = "      if (f !== stashFile) { room = Math.max(1, (r.budgetMs - r.ms) || 1);";
const MEMO_SPELL = "if (!full && !r.deferred && ranOut((r.left || []).find((x) => x.file === f))) openSpell(f); }\n";
const STOP_PARK = "writeRetryNow('msg-retry.json: the stop', { budgetMs: null })", START_LIST = "of an earlier hand-over', { full: true })";
const ARMED_AGAIN = "    if (r && r.code === 'claim_not_saved') { armAgain(cid, why, r); return; }\n", CHAIN_AGAIN = "      if (r && r.code === 'claim_not_saved') { heldByDisk(cid);";
const SIDE_ONCE = '    if (s && s.sideSaid) return true;', FAILED_NAME = "`could not be written (${h.failedAs || 'an error'})`";
const COPIES = "    const copies = !touched.memory ? [] : [[getHandover, 'the memory of delivered hand-overs'], [getDeliver, 'the messages waiting for conversations']]";

// THE LEGS WHOSE WAITS ARE ALL OFF THE LOOP (W5, W7, W10, W11, W13, W16: a claim's bound, a look, a landing) run SIDE BY SIDE, in the time of the
// longest; each prints its lines together, when it ends. The others hold the loop while they wait, one after another
const legs = [];

console.log('W1 a storage that does not answer: one short wait a spell, never one a message');
{
  const run = async (D, many = 10) => {
    const r = rig({ D });
    try {
      r.deliver.stashFor(cidOf(1), msg('a first message')); await r.landed();
      const before = r.waits(STASH).length;
      r.stand.clearApplied(STASH); r.hold(STASH);   // PLACED: the list's writes held until this leg lifts them
      const answers = []; for (let k = 1; k <= many; k++) answers.push(r.deliver.stashFor(cidOf(k), msg(`message ${k}`)));
      const asked = r.waits(STASH).slice(before), kept = [...Array(many)].filter((_, i) => r.deliver.stashEntries(cidOf(i + 1)).some((e) => e.text.includes(`message ${i + 1}`))).length;
      const formed = await until(() => r.stand.applied(STASH).includes('hold'));
      await r.lift(STASH);
      return { formed, asked: asked.map((x) => x.budgetMs), missed: asked.every((x) => !x.landed), stored: answers.filter((a) => a && a.stored).length, why: String((answers[1] || {}).why || ''), kept, disk: [...Array(many)].filter((_, i) => rowsOf(r.dir, STASH, cidOf(i + 1)).some((e) => e.text.includes(`message ${i + 1}`))).length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.formed && w.asked.length === 1 && w.asked[0] === 500 && w.missed && w.stored === 0 && w.kept === 10 && w.disk === 10, `W1 ten messages to ten conversations over a list the storage holds: the loop waited ${w.asked.length} time(s), ${w.asked[0]} ms at most; none said «stored» (${w.stored}), all ten kept in memory (${w.kept}) and on disk once the storage answers (${w.disk})`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[SKIP_LINE, `      const skip = ${MARK('W1')};\n`]], 'no spell'), 3);
  redIf('W1', x.asked.length === 3, `W1 RED CONTROL (no spell): three messages, the loop waited ${x.asked.length} times`, x);
}

console.log('W2 a disk slower than the bound that does land: one wait in thirty seconds, never one a landing');
{
  const run = async (D, secs = [0, 5, 12, 29, 31, 45]) => {
    const r = rig({ D });
    try {
      const C = cidOf(20); r.deliver.stashFor(C, msg('a first message')); await r.landed();
      const n0 = r.waits(STASH).length, at = [];
      // PLACED: each write is held past the bound of a wait for it, then lands
      const say = async (sec) => { r.c.now = T0 + sec * 1000; r.hold(STASH); const n = r.waits(STASH).length; r.deliver.stashFor(C, msg(`at ${sec} s`)); if (r.waits(STASH).length > n) at.push(sec); await r.lift(STASH); };
      for (const sec of secs) await say(sec);   // each one lands before the next is said
      return { at, asked: r.waits(STASH).slice(n0).map((x) => x.budgetMs), missed: r.waits(STASH).slice(n0).every((x) => !x.landed), disk: rowsOf(r.dir, STASH, C).length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.at.join() === '0,31' && w.asked.every((b) => b === 500) && w.missed && w.disk === 7, `W2 six messages over 45 s, each landed before the next: the loop waited at second ${w.at.join(' and ')} alone; all ${w.disk} on disk`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[IN_SPELL, `if (!s.landed || ${MARK('W2')}) return true;`]], 'the landing alone ends the spell'), [0, 5, 12]);
  redIf('W2', x.at.length === 3, `W2 RED CONTROL (the landing alone ends the spell): the loop waited at second ${x.at.join(', ')} — a wait at every message`, x);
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
      const refused = await until(() => r.deliver.stashHealth().since != null);   // the write itself FAILED (an owed one has an error and no instant)
      const b = card('p-failed'), keptFailed = has('p-failed'), waited = r.waits(STASH).length - n;
      r.stand.failOn(STASH, false);
      return { refused, waited, held: { stored: a && a.stored, kept: keptHeld, why: String((a && a.why) || '') }, folder: { stored: f && f.stored, threw: !!(f && f.threw), kept: keptFolder }, failed: { stored: b && b.stored, threw: !!(b && b.threw), kept: keptFailed } };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  if (!w.refused) ok(false, 'W3 NOT FORMED: the placed refusal never answered', w);
  else ok(w.waited === 0 && w.held.stored === false && w.held.kept && w.folder.threw && !w.folder.kept && w.failed.threw && !w.failed.kept, 'W3 three receipts with a card, all inside the spell, none waited for: the write still in flight — kept, «not on disk yet»; the folder refused since, the write refused since — taken back, their cards told by a throw', w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[LAST_WORD, `landingOwed = true; stashInFlight = !(${MARK('W3')}); return false; }`]], 'every skipped wait read as in flight'));
  if (x.refused) redIf('W3', x.failed.kept === true, 'W3 RED CONTROL (every skipped wait read as «in flight»): the receipt is kept over a write that failed — its card says it waits', x);
  PLANTS.clear();
  const y = await run(copyOf(DP, [[LAST_WORD, `landingOwed = true; stashInFlight = !lastWriteError && !(${MARK('W3f')}); return false; }`]], 'the folder not asked'));
  redIf('W3f', y.folder.kept === true, 'W3 RED CONTROL (the folder\'s refusal not asked): the receipt is kept over a folder nothing is written in', y);
}

console.log('W4 the park\'s doors read one spell; the stamps before a post wait off the loop');
{
  const run = async (D, boundMs = 8000, many = 10) => {
    const r = rig({ D });
    try {
      const C = cidOf(40), E = cidOf(41), more = [...Array(many)].map((_, i) => cidOf(400 + i)); for (const c of [C, E, ...more]) r.goLive(c);
      r.owe(C, 'k-1'); await r.landed(); const n0 = r.waits(PARK).length;
      r.hold(PARK); r.owe(E, 'k-2');   // a delivery's park over a storage that holds it: its wait runs out
      const door = r.waits(PARK).slice(n0);
      more.forEach((c, i) => r.owe(c, `m-${i}`, 300_000));   // ten more parks: the same spell; none due in this leg (a wait past the longest step, ten minutes, is read as a clock gone back and pulled to thirty seconds)
      const doors = r.waits(PARK).length - n0 - door.length, n1 = r.waits(PARK).length;
      await r.advanceTo(T0 + 61_000);   // C and E fall due: the first one's stamp is waited for while the write is held
      const onLoop = r.waits(PARK).length - n1, posted = r.posts.length;
      await r.lift(PARK); await r.advanceTo(r.c.now + 1); await until(() => r.posts.length >= 2, boundMs);
      return { door, doors, onLoop, posted, bounds: [...new Set(r.stamps)].join(), putBack: r.logs.filter((l) => /is NOT posted — its stamp did not land/.test(l)).length, after: r.posts.length };
    } finally { r.end(); }
  };
  const w = await run(DELIVER);
  ok(w.door.length === 1 && w.door[0].budgetMs === 500 && !w.door[0].landed && w.doors === 0 && w.onLoop === 0 && w.posted === 0 && w.bounds === '3000' && w.putBack === 0 && w.after === 2, `W4 a parked delivery's wait ran out (${w.door.length} wait of ${w.door[0] && w.door[0].budgetMs} ms): ten more parks asked for none (${w.doors}); the posts due after it asked ${w.bounds} ms for their stamps, never on the loop (${w.onLoop}), nothing posted meanwhile (${w.posted}), none put back (${w.putBack}); the landing sent each once (${w.after})`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[PARK_SPELL, `    const skip = ${MARK('W4d')};\n`]], 'the park\'s doors with no spell'), 8000, 3);
  redIf('W4d', x.doors === 3, `W4 RED CONTROL (the park's doors with no spell): three more parks, the loop waited ${x.doors} more times`, x);
  PLANTS.clear();
  const y = await run(copyOf(DP, [[STAMPS_OPEN, ` || ${MARK('W4s')} || inSpell(retryFile);`]], 'a door\'s miss read as a stamp\'s'), 50);
  redIf('W4s', y.putBack >= 1, `W4 RED CONTROL (a door's miss read as a stamp's): the due posts are put back (${y.putBack}), none waited for its stamp`, y);
}

legs.push(async function W5() {
  const run = async (S, { resumed = false } = {}) => {
    const r = rig({ S });
    try {
      const C = cidOf(50); r.goLive(C);
      // the two roads of a hand-over: a press, and the one after a resume (its claim taken before the reopen — delivery-wake.js)
      const hand = async () => { if (!resumed) return r.view.handOver('w-' + C); const cl = r.view.claimForWake(C); return cl.ok ? r.view.handOverWake(C, cl, { reason: 'job-notification' }) : cl; };
      await r.park(C, 'a second made-up report');
      r.deliver.stashFor(C, msg('a made-up message')); await r.landed();
      const parked = r.deliver.retryEntries(C).length, n0 = r.posts.length;
      r.stand.clearApplied(PARK); r.hold(PARK);   // PLACED: the claim's write held
      const w0 = r.waits(PARK).length, a = await hand(), waits = r.waits(PARK).length - w0;
      const first = { code: a && a.code, posted: r.posts.length - n0, stamp: r.posts.length > n0 ? r.posts[r.posts.length - 1].park.filter((e) => e.ho).length : null, parked: r.deliver.retryEntries(C).length, claimed: r.deliver.retryEntries(C).filter((e) => e.ho).length, listed: r.deliver.stashEntries(C).filter((e) => !e.ho).length };
      const said = r.said.filter((l) => /still being retried is not on disk within .* nothing is posted/.test(l)).length;
      await until(() => r.stand.applied(PARK).includes('hold'));   // the thread meets the hold when it comes to that write, on a loaded machine after the claim's 150 ms
      await r.lift(PARK);
      let b = null; for (let k = 0; k < 60; k++) { b = await hand(); if (!b || b.ok || b.code !== 'claim_not_saved') break; }   // a loaded machine may miss the claim's 150 ms: the press again, as a person's
      await r.landed();
      const p = r.posts[r.posts.length - 1];
      return { formed: r.stand.applied(PARK).includes('hold'), parked, waits, first, again: { ok: !!(b && b.ok), posted: r.posts.length - n0, stamp: p ? p.park.filter((e) => e.ho).length : null, both: !!p && p.text.includes('a second made-up report') && p.text.includes('a made-up message'), left: rowsOf(r.dir, PARK, C).length }, said };
    } finally { r.end(); }
  };
  // side by side (none of them holds the loop: each waits for its claim's bound)
  const [w, v, u, x] = await Promise.all([run(SH), run(SH, { resumed: true }),
    run(copyOf(SP, [[WAKE_UNSAVED, `      if (unsaved && ${MARK('W5r')}) return unsaved;   // the copy`]], 'the resumed road posts all the same'), { resumed: true }),
    run(copyOf(SP, [[PARK_WAIT, `    ${MARK('W5')}; return null;\n`]], 'the post not waiting for the park\'s claim'))]);
  console.log('W5 a parked entry\'s claim not on disk posts nothing; on disk, it posts once');
  if (!w.formed || w.parked !== 1) ok(false, 'W5 NOT FORMED: no parked entry, or its placed hold never applied', w);
  else {
    ok(w.first.code === 'claim_not_saved' && w.first.posted === 0 && w.first.parked === 1 && w.first.claimed === 0 && w.first.listed === 1 && w.waits === 0 && w.said === 1, `W5 the claim not on disk: nothing posted (${w.first.posted}), the press told by name (${w.first.code}), the parked report and the message both waiting, no claim left (${w.first.claimed}); the loop never waited (${w.waits})`, w);
    ok(w.again.ok && w.again.posted === 1 && w.again.stamp === 1 && w.again.both && w.again.left === 0, `W5 the storage answers: ONE post carries both (${w.again.posted}), the claim in the park's file at that post (${w.again.stamp}), then the park lets go (${w.again.left} left)`, w);
  }
  ok(v.formed && v.parked === 1 && v.first.code === 'claim_not_saved' && v.first.posted === 0 && v.first.claimed === 0 && v.first.listed === 1 && v.again.ok && v.again.posted === 1 && v.again.stamp === 1, `W5 the hand-over of a RESUMED conversation the same way: refused by name (${v.first.code}), nothing posted, its claim given back (a later one is taken); on disk, ONE post (${v.again.posted})`, v);
  redIf('W5r', u.first.posted === 1 && u.first.stamp === 0, `W5 RED CONTROL (the resumed road posts all the same): the frame left over a file with no claim (${u.first.stamp} stamped)`, u);
  redIf('W5', x.first.posted === 1 && x.first.stamp === 0, `W5 RED CONTROL (the post not waiting): the frame left over a file with no claim (${x.first.stamp} stamped) — a crash there posts it again at the next start, billed`, x);
});

console.log('W6 the park held unread posts: its entries are in memory only');
{
  const run = async (D) => {
    const real = fs.readFileSync; let r = null, reads = 0;
    try {
      r = rig({ D, claimLandMs: 8000, plant: (dir) => { fs.writeFileSync(path.join(dir, PARK), '{}'); const f = path.resolve(dir, PARK); fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f) { reads++; throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; } });
      const C = cidOf(60); r.goLive(C);
      await r.park(C, 'a second made-up report');   // the file's read again at this park answers EIO too: the hold stands
      const held = !!r.deliver.retryHeldState(), parked = r.deliver.retryEntries(C).length, a = await r.view.handOver('w-' + C);
      return { reads, held, parked, code: a && a.code, ok: !!(a && a.ok), posted: r.posts.length };
    } finally { fs.readFileSync = real; if (r) r.end(); }
  };
  const w = await run(DELIVER);
  if (!w.held || w.parked !== 1) ok(false, 'W6 NOT FORMED: the park did not stand unread with one entry', w);
  else ok(w.ok && w.posted === 1, `W6 the park's file could not be read: the hand-over of the report parked since goes out once (${w.posted})`, w);
  PLANTS.clear();
  const x = await run(copyOf(DP, [[UNREAD_POSTS, `release.onDisk = (o) => (landing ? landing(o) : Promise.resolve(!retryHeld || ${MARK('W6')})`]], 'a hold read as not on disk'));
  redIf('W6', x.held && !x.ok && x.code === 'claim_not_saved' && x.posted === 0, `W6 RED CONTROL (a hold read as «not on disk»): nothing is posted (${x.posted}) for as long as the file cannot be read`, x);
}

legs.push(async function W7() {
  const run = async (C, { landing = false } = {}) => {
    const r = rig({ C, clearLandMs: landing ? 8000 : 250 });
    try {
      const X = cidOf(70); r.goLive(X);
      await r.park(X, 'CLEAR-ME in the park');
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
  const [h, g, x] = await Promise.all([run(CLEAR), run(CLEAR, { landing: true }),
    run(copyOf(RP, [[COPIES, `    const copies = !(${MARK('W7')}) ? [] : [[getHandover, 'the memory of delivered hand-overs'], [getDeliver, 'the messages waiting for conversations']]`]], 'the clear that asks the stores alone'))]);   // side by side: the loop turns through all three
  console.log('W7 a clear\'s answer waits for the list and the park, the loop turning');
  ok(h.before === 2 && h.ok && h.notOnDisk && h.at === 2 && h.waits === 0 && h.turns > 1 && h.said === 1, `W7 both files held: the clear answers «not on disk yet» (the words still in ${h.at} files), the loop never waited (${h.waits}) and turned ${h.turns} times`, h);
  ok(g.before === 2 && g.ok && !g.notOnDisk && g.at === 0 && g.waits === 0, `W7 both land late: the clear answers once the words are in neither file (${g.at})`, g);
  redIf('W7', x.ok && !x.notOnDisk && x.at === 2, `W7 RED CONTROL (the clear that asks the jobs' store alone): «cleared», with the words still in ${x.at} files`, x);
});

console.log('W7b …and for words that left a moment before it: in no memory any more, still in the file');
{
  const LIST = 'if (n ? handStash() : leaving(stashFile)) owesClear(stashFile);', PARKED = 'if (parked ? handRetry() : leaving(retryFile)) owesClear(retryFile);', FORGOTTEN = 'else if (file && SW().pending(file)) clearsMade++;', WAITED = 'if (queued.redact(cleared) || leaving(queued.file)) owesClear(queued.file);';
  // ONE FILE A RUN, nothing owed in the other two: the wait for one never covers another's
  const run = async (file, { D = DELIVER, S = SH, red = false } = {}) => {
    const r = rig({ D, S, clearLandMs: 8000, claimLandMs: 8000 }); let later = null;
    try {
      const X = cidOf(71), Y = cidOf(72); for (const c of [X, Y]) r.goLive(c);
      const words = () => [STASH, PARK, MEMO, LEDGER].filter((f) => { try { return fs.readFileSync(path.join(r.dir, f), 'utf8').includes('CLEAR-ME'); } catch { return false; } }).join();
      const kept = () => [...r.view._delivered.values()].some((x) => JSON.stringify(x).includes('CLEAR-ME'));
      if (file === PARK) await r.park(X, 'CLEAR-ME in the park'); else if (file !== LEDGER) r.deliver.stashFor(X, msg('CLEAR-ME'));
      else { r.busyCodex(X); await r.deliver.deliverToConversation(X, 'CLEAR-ME behind the turn', { kind: 'peer', spendReason: 'peer-message', fromName: 'a made-up peer' }); await until(() => words() === LEDGER); }   // B-6b6b: the frame waits in its wrapper's queue, its words in the ladder's own file
      if (file === MEMO) { await r.landed(); await r.view.handOver('w-' + X); await r.view.whenMemoryOnDisk({ timeoutMs: 8000 }); r.c.now += SH.DELIVERED_TTL_MS + 1000; r.deliver.stashFor(Y, msg('another made-up message')); }
      await r.landed(); const before = words();
      r.stand.holdUntil(file);   // PLACED: the write that takes the words out does not land until this leg lets it
      if (file === MEMO) { later = r.view.handOver('w-' + Y); await until(() => !kept()); }   // the memory forgets the day-old hand-over at the next one
      else if (file === PARK) r.deliver.retryTake(X, r.deliver.retryEntries(X)); else if (file === LEDGER) r.deliver.settleRpcDelivery(X, { ok: true, mode: 'turn' }); else r.deliver.drainStash(X);   // a turn took them
      const gone = !kept() && !r.deliver.stashEntries(X).length && !r.deliver.retryEntries(X).length && !r.deliver.queuedEntries(X).length, others = [STASH, PARK, MEMO, LEDGER].filter((f) => f !== file && r.writer.pending(path.join(r.dir, f))).length, w0 = r.asked.length;
      let said = null; const asked = r.clear.clearMany([{ kind: 'job', id: 'jb-made-up' }], { caller: { role: 'owner' } }).then((a) => { said = { ok: !!(a && a.ok), notOnDisk: !!(a && a.notOnDisk), at: words() }; });
      const early = await until(() => said, red ? 8000 : 100);
      r.stand.unhold(file); await asked;
      return { before, formed: before === file && gone && others === 0, early, said, waits: r.asked.length - w0 };
    } finally { r.stand.unhold(file); if (later) await later; r.end(); }
  };
  PLANTS.clear();
  const REDS = [[STASH, 'the list', 'W7l', { D: () => copyOf(DP, [[LIST, `if (n ? handStash() : ${MARK('W7l')}) owesClear(stashFile);`]], 'the list left out') }],
    [PARK, 'the park', 'W7p', { D: () => copyOf(DP, [[PARKED, `if (parked ? handRetry() : ${MARK('W7p')}) owesClear(retryFile);`]], 'the park left out') }],
    [MEMO, 'the memory of a day-old hand-over', 'W7m', { S: () => copyOf(SP, [[FORGOTTEN, `else if (${MARK('W7m')}) clearsMade++;`]], 'the memory left out') }],
    [LEDGER, 'what waits in a wrapper\'s queue', 'W7q', { D: () => copyOf(DP, [[WAITED, `if (queued.redact(cleared) || ${MARK('W7q')}) owesClear(queued.file);`]], 'the ledger left out') }]];
  const got = await Promise.all(REDS.map(async ([file, , , { D, S }]) => Promise.all([run(file), run(file, { red: true, ...(D ? { D: D() } : {}), ...(S ? { S: S() } : {}) })])));
  REDS.forEach(([file, what, plant], i) => {
    const [w, x] = got[i];
    ok(w.formed && !w.early && w.said.ok && !w.said.notOnDisk && w.said.at === '' && w.waits === 0, `W7b ${what}: the words gone from memory, the write that takes them out held — the clear does not answer; landed, it answers with the words in no file, the loop never waited (${w.waits})`, w);
    redIf(plant, x.formed && x.early && x.said.ok && !x.said.notOnDisk && x.said.at === file, `W7b RED CONTROL (${what} left out): «cleared», with the words still in ${x.said && x.said.at}`, x);
  });
}

console.log('W7c …and where the ladder\'s own file of what waits cannot be read, whether it holds the words is not known');
{
  const run = async (D) => { const r = rig({ D, clearLandMs: 8000, plant: (dir) => fs.writeFileSync(path.join(dir, LEDGER), 'no record of ours') }); try { const a = await r.clear.clearMany([{ kind: 'job', id: 'jb-made-up' }], { caller: { role: 'owner' } }); return { ok: !!(a && a.ok), notOnDisk: !!(a && a.notOnDisk) }; } finally { r.end(); } };
  const g = await run(DELIVER), x = await run(copyOf(DP, [[' || queued.fileState().unread ? (answer)', ` || ${MARK('W7c')} ? (answer)`]], 'the unread ledger not asked'));
  ok(g.ok && g.notOnDisk, 'W7c the ledger unread: the clear answers «not on disk yet»', g);
  redIf('W7c', x.ok && !x.notOnDisk, 'W7c RED CONTROL (not asked): «cleared», and nobody can say so', x);
}

console.log('W8 a restore\'s two files share one bound');
{
  const run = async (D) => {
    const r = rig({ D });
    try {
      const C = cidOf(80), memo = path.join(r.dir, MEMO), rows = (k) => [msg(`a restored message ${k}`, { ts: T0 + k, sid: `s-${k}` })];
      const own = (v) => r.writer.dirty(memo, { name: 'stash-handover.write', produce: () => Buffer.from(JSON.stringify({ v })), mode: 0o600, rank: 0, urgent: true, answers: true });
      r.deliver.stashFor(C, msg('a first message')); await r.landed();
      r.hold(MEMO); own(1); const n = r.asked.length;
      r.deliver.restoreStash(C, rows(1), { keptBy: 'handover-handed', first: memo });
      const one = r.asked.slice(n), n2 = r.asked.length;
      own(2); r.deliver.restoreStash(C, rows(2), { keptBy: 'handover-handed', first: memo });
      return { one, two: r.asked.slice(n2) };
    } finally { r.end(); }
  };
  const { one, two } = await run(DELIVER);
  ok(one.length === 2 && one[0].file === MEMO && one[0].budgetMs === 500 && !one[0].landed && one[1].file === STASH && one[1].budgetMs === 1 && two.every((x) => x.file !== MEMO), `W8 the memory's mark first (${one[0] && one[0].budgetMs} ms), the list with what is left of it (${one[1] && one[1].budgetMs} ms); the next restore does not wait for that memory again (${two.map((x) => x.file).join() || 'no wait'})`, { one, two });
  PLANTS.clear();
  const x = await run(copyOf(DP, [[ONE_ROOM, `      if (f !== stashFile) { ${MARK('W8')};`]], 'a bound for each file'));
  redIf('W8', x.one.length === 2 && x.one[1].budgetMs === 500, `W8 RED CONTROL (a bound for each file): the list waits a whole one of its own after the memory's (${x.one.map((a) => a.budgetMs).join(' + ')} ms)`, x);
  PLANTS.clear();
  const y = await run(copyOf(DP, [[MEMO_SPELL, `${MARK('W8m')}; }\n`]], 'the memory\'s miss opens nothing'));
  redIf('W8m', y.two.some((a) => a.file === MEMO), 'W8 RED CONTROL (the memory\'s miss opens nothing): the next restore waits for that memory again', y);
}

legs.push(async function W10() {
  const OTHER = 'made-up-other.json';
  let greenDown = false;
  const run = async (W, green) => {
    const r = rig({ W });
    try {
      const C = cidOf(90), other = path.join(r.dir, OTHER);
      r.deliver.stashFor(C, msg('a first message')); await r.landed();
      r.stand.holdUntil(OTHER); r.writer.dirty(other, { name: 'made-up-other.write', produce: () => '{}', debounceMs: 0, urgent: true, answers: true });   // PLACED: an answering store of its own, its write held
      const formed = await until(() => r.stand.applied(OTHER).includes('hold')), n = r.waits(STASH).length, asks = r.writer.flushSync;
      // PLACED: the held write is 450 ms old by the writer's clock when the message comes, and the fast clock starts with that message's wait: it runs out before the write's second — no wait moves it aside, the clock alone does
      r.age(450); r.writer.flushSync = function (...a) { r.speed(PLACED); return asks.apply(this, a); };
      for (let k = 1; k <= 3; k++) r.deliver.stashFor(C, msg(`behind it ${k}`));
      const asked = r.waits(STASH).slice(n), all = () => rowsOf(r.dir, STASH, C).length === 4;
      const landed = green ? (greenDown = await until(all)) : (await until(() => all() || greenDown), await sleep(100), all()), hangs = !fs.existsSync(other);   // the red, begun beside it, is read a tenth of a second after the real one landed
      r.speed(HEALTHY); r.stand.unhold(OTHER); await until(() => fs.existsSync(other)); await r.landed();
      return { formed, asked: asked.map((x) => x.budgetMs), missed: asked.every((x) => !x.landed), landed, hangs, after: rowsOf(r.dir, STASH, C).length, other: fs.existsSync(other) };
    } finally { r.stand.unhold(OTHER); r.end(); }
  };
  const [w, x] = await Promise.all([run(SWM, true), run(copyOf('src/store-writer.js', [['    watchHung(LS);', `    ${MARK('W10')};`]], 'the writer\'s clock moves nothing aside'), false)]);
  console.log('W10 another store\'s write hangs: the list lands by itself, one second into it');
  ok(w.formed && w.asked.length === 1 && w.asked[0] === 500 && w.missed && w.landed && w.hangs && w.after === 4 && w.other, `W10 three messages behind another store's hung write: ${w.asked.length} wait of ${w.asked[0]} ms, then all in the list's file while that write still hangs (${w.hangs}); it lands too once the storage answers`, w);
  redIf('W10', x.formed && !x.landed && x.hangs && x.after === 4, `W10 RED CONTROL (the writer's own clock moves nothing aside): the messages stand in memory only for as long as the other write hangs`, x);
});

legs.push(async function W11() {
  const run = async (D, seconds = 30) => {
    const r = rig({ D, stampLandMs: 40 });
    try {
      const C = cidOf(110), E = cidOf(111); r.goLive(C); r.goLive(E);
      r.owe(C, 'k-1'); r.owe(E, 'k-2', 70_000); await r.landed();
      const n0 = r.waits(PARK).length, at = [];
      r.hold(PARK);
      for (let s = 0; s < seconds; s++) {   // half a minute of the deliverer's clock from the first post due (at its thirtieth second the floor ends): each write held past its stamp's bound, then landed
        const n = r.stamps.length; await r.advanceTo(T0 + 60_000 + s * 1000); await until(() => !r.deliver.retryInFlightCount());
        for (let k = r.stamps.length - n; k > 0; k--) at.push(s);
        await r.lift(PARK); r.hold(PARK);
      }
      const onLoop = r.waits(PARK).length - n0, slow = r.posts.length;
      await r.lift(PARK); await r.advanceTo(r.c.now + 40_000); await until(() => r.posts.length >= 2); await r.landed();   // the storage is quick again: the floor ends, each goes once
      return { at, onLoop, slow, to: r.posts.map((p) => p.cid).sort().join() === [C, E].sort().join(), left: r.deliver.retryEntries(C).length + r.deliver.retryEntries(E).length };
    } finally { r.end(); }
  };
  const [w, x] = await Promise.all([run(DELIVER), run(copyOf(DP, [[SLOW_LEFT, `return s && s.again && ${MARK('W11')} ? `]], 'the second miss reads nothing'), 15)]);
  console.log('W11 a disk that lands every write of the park later than a post waits for it');
  ok(w.at.length === 2 && w.onLoop === 0 && w.slow === 0 && w.to && w.left === 0, `W11 two parked deliveries over half a minute of such a disk: a stamp waited for at second ${w.at.join(' and ')} alone, never on the loop (${w.onLoop}), nothing posted meanwhile (${w.slow}); quick again, each went once`, w);
  redIf('W11', x.at.length >= 10 && x.slow === 0, `W11 RED CONTROL (the second miss reads nothing): ${x.at.length} stamps waited for in fifteen seconds of it, one at every landing, and nothing was posted`, x);
});

console.log('W12 the stop and the start land what was said last, inside a spell too');
{
  // PLACED: the two files' writes held past a door's 500 ms of the fast clock, and lifted as the stop begins; its own calls run on the slowed one,
  // far inside the writer's bound. All of it in one turn of the loop: what a file holds when a call returns is what a kill then leaves
  const stop = async (D) => {
    const r = rig({ D });
    try {
      const C = cidOf(120), E = cidOf(121), F = cidOf(122), G = cidOf(124); for (const c of [E, F, G]) r.goLive(c);
      r.deliver.stashFor(C, msg('a first message')); r.owe(E, 'k-1'); await r.landed();
      for (const f of [STASH, PARK]) r.stand.holdUntil(f); r.speed(PLACED);
      r.deliver.stashFor(C, msg('the one whose wait runs out')); r.owe(G, 'k-2');   // both spells open
      r.deliver.stashFor(C, msg('the last word')); r.owe(F, 'k-last');
      const spells = [STASH, PARK].map((f) => r.waits(f)[r.waits(f).length - 1]).every((a) => !a.landed), n = r.asked.length;
      // server.js's stop: the park's door shut; the writer's exit begun, its first pass; the other stores, the list's own flush among them; its last pass
      const inList = () => rowsOf(r.dir, STASH, C).some((e) => e.text.includes('the last word'));
      r.speed(HEALTHY); for (const f of [STASH, PARK]) r.stand.unhold(f); r.deliver.closeRetries();
      const asked = r.asked.slice(n), park = rowsOf(r.dir, PARK, F).length, moved = r.written.filter((l) => /^\[store-write\] msg-stash.* has been in flight /.test(l)).length;
      r.writer.beginExit(); r.writer.exitFlush({ only: 'rank0' }); const list = inList();
      r.deliver.flush(); r.writer.exitFlush({}); const last = { list: inList(), park: rowsOf(r.dir, PARK, F).length };
      return { spells, moved, asked, park, list, last, said: r.logs.filter((l) => /the retry park stops NOT on disk/.test(l)).length };
    } finally { r.end(); }
  };
  const w = await stop(DELIVER);
  if (!w.spells) ok(false, 'W12 NOT FORMED: a door\'s wait did not run out', w);
  else ok(w.asked.length === 1 && w.asked[0].file === PARK && w.asked[0].budgetMs === null && w.asked[0].landed && w.park === 1 && w.said === 0 && w.list && w.last.list && w.last.park === 1, `W12 THE STOP inside both spells: the last parked delivery is on disk when the park's door shuts (the writer's own bound), the last message when the exit's first pass returns (its older write moved aside ${w.moved} time)`, w);
  PLANTS.clear();
  const y = await stop(copyOf(DP, [[STOP_PARK, `(${MARK('W12p')}, writeRetryNow('msg-retry.json: the stop'))`]], 'the stop\'s park at a door\'s bound'));
  redIf('W12p', y.park === 0 && y.said === 1 && y.list, 'W12 RED CONTROL (the stop\'s park at a door\'s bound): the last parked delivery is in no file when its door shuts, and the posts in flight are waited for after it', y);

  const start = (D) => {
    const C = cidOf(123);
    const r = rig({ D, plant: (dir, stand, speed) => { fs.writeFileSync(path.join(dir, STASH), JSON.stringify({ [C]: [msg('claimed by a process that died', { ts: T0, sid: 's-1', ho: 'ho-made-up' })] })); stand.hold(STASH, 250); speed(5); } });   // PLACED: 250 ms a write — a door's bound passes in 100, the writer's own in seconds
    try { return { released: r.deliver.releasedAtBoot.length, asked: r.waits(STASH), disk: rowsOf(r.dir, STASH, C).map((e) => e.ho || null), waiting: r.deliver.stashEntries(C).length }; } finally { r.end(); }
  };
  const a = start(DELIVER);
  ok(a.released === 1 && a.asked.length === 1 && a.asked[0].budgetMs === null && a.asked[0].landed && a.disk.length === 1 && a.disk[0] === null && a.waiting === 1, 'W12 THE START: the claim of a hand-over the last process did not finish is released ON DISK when the start answers (the writer\'s own bound)', a);
  PLANTS.clear();
  const b = start(copyOf(DP, [[START_LIST, `of an earlier hand-over', { full: ${MARK('W12s')} })`]], 'the start\'s release at a door\'s bound'));
  redIf('W12s', b.released === 1 && b.disk[0] === 'ho-made-up', 'W12 RED CONTROL (the start\'s release at a door\'s bound): the claim still stands in the file, and the list\'s spell is open from the first second', b);
}

legs.push(async function W13() {
  const at = (r) => r.later.map((t) => t.ms), take = (r) => { const t = r.later.shift(); if (t) t.fn(); return !!t; };
  /** a look of the view run, then its end waited for: a frame posted, its next look kept, or the plant of a copy after which neither comes read */
  const look = async (r, plant = null) => { const n = r.posts.length; if (!take(r)) return false; await until(() => r.posts.length > n || r.later.length > 0 || (PLANTS.get(plant) || 0) > 0, 2000); return true; };
  const armed = async (S) => {
    const r = rig({ S, stampLandMs: 150 });   // once the hand-over missed, the turn's end tries the parked report by itself: its posting mark waits too, while the park's writes are held — the product's own bound is three seconds
    try {
      const C = cidOf(130), s = r.goLive(C);
      await r.park(C, 'a made-up report'); r.deliver.stashFor(C, msg('a made-up message')); await r.landed();
      r.hold(PARK); r.later.length = 0;
      const arm = r.deliver.armStashHandover(C, 'a made-up why');
      await r.deliver.noteTurnEnd(s);   // the turn's end takes the arm: its claim is not on disk in time
      const first = { posted: r.posts.length, armed: r.deliver.handoverArmed(C), at: at(r) };
      await look(r); const second = { posted: r.posts.length, armed: r.deliver.handoverArmed(C), at: at(r) };   // the disk still does not answer
      const said = r.said.filter((l) => /the armed hand-over after the turn end was not made — claim_not_saved/.test(l)).length;
      await r.lift(PARK); for (let k = 0; k < 60 && !r.posts.length && r.later.length; k++) await look(r);   // a loaded machine may miss the claim's 150 ms: its own next look again
      if (r.posts.length) await until(() => !r.deliver.stashEntries(C).length && !r.deliver.retryEntries(C).length);
      const p = r.posts[0];
      return { arm, first, second, said, posted: r.posts.length, both: !!p && p.text.includes('a made-up report') && p.text.includes('a made-up message'), left: at(r).length, armedAfter: r.deliver.handoverArmed(C) };
    } finally { r.end(); }
  };

  const chain = async (S, plant = null) => {
    const C = cidOf(131), notes = [];   // empty while the view comes up: its own look at the start is another road
    // a stand-in of the jobs engine: one notice, owed a wake; its claim and its drain land at once
    const jm = { ready: true, pendingNotifs: new Map([[C, notes]]), peekNotifs: (c) => (c === C ? notes.slice() : []), wakeOwed: (c) => (c === C ? notes.slice() : []), claimNotifs: () => () => { }, drainNotifs: (c, set) => Object.assign(notes.splice(0).filter((n) => set.has(n)), { landed: true }), wakeSettled: () => { } };
    const r = rig({ S, jm });
    try {
      r.goLive(C); await r.park(C, 'a made-up report'); await r.landed();
      notes.push({ jobId: 'jb-made-up', jobName: 'a made-up job', text: 'a made-up result', ts: T0, held: { kind: 'not-running' } });
      r.view.changed(); await until(() => r.later.length > 0);   // the store's change arms the chain: its first look
      const armedAt = at(r); r.hold(PARK); await look(r, plant);
      const first = { posted: r.posts.length, at: at(r) };
      await r.lift(PARK); for (let k = 0; k < 60 && !r.posts.length && r.later.length; k++) await look(r);
      if (r.posts.length) await until(() => !notes.length);
      return { armedAt, first, posted: r.posts.length, both: !!r.posts[0] && r.posts[0].text.includes('a made-up report') && r.posts[0].text.includes('a made-up result'), notes: notes.length };
    } finally { r.end(); }
  };
  const [w, x, c, d] = await Promise.all([armed(SH), armed(copyOf(SP, [[ARMED_AGAIN, `    ${MARK('W13a')};\n`]], 'the miss ends the arm')), chain(SH),
    chain(copyOf(SP, [[CHAIN_AGAIN, `      if (r && r.code === 'claim_not_saved' && ${MARK('W13c')}) { heldByDisk(cid);`]], 'the miss ends the chain'), 'W13c')]);   // side by side: each waits for a claim's bound, none holds the loop
  console.log('W13 the automatic hand-overs try again by themselves after a claim not saved');
  ok(w.arm && w.first.posted === 0 && w.first.armed && w.first.at.join() === '30000' && w.second.posted === 0 && w.second.armed && w.second.at.join() === '60000' && w.said === 1 && w.posted === 1 && w.both && w.left === 0 && !w.armedAfter, `W13 THE ONE ARMED AT A TURN'S END: its claim not on disk — nothing posted, armed again with a look of its own in ${w.first.at.map((x) => x / 1000)} s, then ${w.second.at.map((x) => x / 1000)} s, said ${w.said} time; the disk answers — ONE post carries both, nothing left armed`, w);
  redIf('W13a', x.first.posted === 0 && !x.first.armed && x.first.at.length === 0 && x.posted === 0, 'W13 RED CONTROL (the miss ends the arm): no look is left — the notices wait for a prompt nobody types', x);
  ok(c.armedAt.join() === '5000' && c.first.posted === 0 && c.first.at.join() === '30000' && c.posted === 1 && c.both && c.notes === 0, `W13 THE ONE OF A CONVERSATION OWED A WAKE: its claim not on disk — nothing posted, its chain looks again in ${c.first.at.map((k) => k / 1000)} s; the disk answers — ONE post`, c);
  redIf('W13c', d.first.posted === 0 && d.first.at.length === 0 && d.posted === 0, 'W13 RED CONTROL (the miss ends the chain): no look is left until something new comes', d);
});

console.log('W14 a write that hangs again and again is said once');
{
  const OTHER = 'made-up-other.json';
  const run = async (W) => {
    const r = rig({ W });
    try {
      const C = cidOf(140), other = path.join(r.dir, OTHER), lines = () => r.written.filter((l) => /has been in flight .* goes on with a fresh thread/.test(l)).length, seen = [];
      let v = 0; const write = () => r.writer.dirty(other, { name: 'made-up-other.write', produce: () => `{"v":${v}}`, debounceMs: 0, urgent: true, answers: true });
      r.deliver.stashFor(C, msg('a first message')); await r.landed();
      const hangs = async () => {   // PLACED: the other store's write held, then the writer's clock set past that write's second: the message behind it moves it aside at once
        v++; r.stand.clearApplied(OTHER); r.stand.holdUntil(OTHER); write();
        const formed = await until(() => r.stand.applied(OTHER).includes('hold')); r.age(1100);
        r.deliver.stashFor(C, msg(`behind it ${v}`)); const aside = await until(() => rowsOf(r.dir, STASH, C).some((e) => e.text.includes(`behind it ${v}`)));
        const stood = (readJson(r.dir, OTHER) || {}).v !== v;
        r.stand.unhold(OTHER); await until(() => !r.writer.pending(other)); await r.landed(); seen.push(lines()); return formed && aside && stood;
      };
      const a = await hangs(), b = await hangs();
      let quick = false; for (let k = 0; k < 20 && !quick; k++) { v++; write(); await until(() => !r.writer.pending(other)); quick = r.writer.stats().some((x) => x.file === other && x.lastMs < 900); }   // one quick landing (a loaded machine may need more than one)
      const c = await hangs();
      return { formed: a && b && quick && c, seen };
    } finally { r.stand.unhold(OTHER); r.end(); }
  };
  const w = await run(SWM);
  if (!w.formed) ok(false, 'W14 NOT FORMED: a placed hang was not moved aside', w);
  else ok(w.seen.join() === '1,1,2', `W14 two hangs in a row are said once, the one after a quick landing again (${w.seen.join(', ')} lines)`, w);
  PLANTS.clear();
  const x = await run(copyOf('src/store-writer.js', [[SIDE_ONCE, `    if (${MARK('W14')}) return true;`]], 'said every time'));
  redIf('W14', x.formed && x.seen.join() === '1,2,3', `W14 RED CONTROL (said every time): ${x.seen.join(', ')} lines`, x);
}

console.log('W15 a claim that failed names a code or the error\'s name, never its message');
{
  const run = async (S, health) => {
    const r = rig({ S });
    try {
      const C = cidOf(150); r.goLive(C); r.deliver.stashFor(C, msg('a made-up message')); await r.landed();
      r.deliver.whenStashOnDisk = async () => false; r.deliver.stashHealth = () => ({ durable: false, since: 1, ...health });   // PLACED: the claim's write failed
      const a = await r.view.handOver('w-' + C);
      return { ok: !!(a && a.ok), line: (r.said.find((l) => /the claim of hand-over .* could not be written/.test(l)) || '').replace(/^.*(could not be written \([^)]*\)).*$/, '$1') };
    } finally { r.end(); }
  };
  // the health's own word for a failure, read from the REAL one: a write its storage refused (a code), one that threw with none (the error's name)
  const words = () => {
    const r = rig();
    try {
      r.stand.failOn(STASH, true); r.deliver.stashFor(cidOf(151), msg('a made-up message')); const coded = r.deliver.stashHealth(); r.stand.failOn(STASH, false);
      const real = r.writer.flushSync; r.writer.flushSync = () => { throw new TypeError('cannot make /made/up/path of a store'); };   // PLACED
      r.deliver.stashFor(cidOf(152), msg('another made-up message')); const bare = r.deliver.stashHealth(); r.writer.flushSync = real;
      return { coded: [coded.failedAs, coded.code], bare: [bare.failedAs, bare.code || null] };
    } finally { r.end(); }
  };
  const h = words();
  ok(!!h.coded[0] && h.coded[0] === h.coded[1] && h.bare[0] === 'TypeError' && h.bare[1] === null, `W15 the list's health says a failed write by its code («${h.coded[0]}»), and one with no code by the error's name («${h.bare[0]}»)`, h);
  const bare = { error: 'cannot make /made/up/path of a store', failedAs: 'TypeError' };
  const w = await run(SH, { ...bare, failedAs: 'EIO' }), n = await run(SH, bare);
  ok(w.ok && w.line === 'could not be written (EIO)' && n.ok && n.line === 'could not be written (TypeError)', `W15 the journal says «${w.line}», and with no code «${n.line}»; the post goes on`, { w, n });
  PLANTS.clear();
  const x = await run(copyOf(SP, [[FAILED_NAME, "`could not be written (${(" + MARK('W15') + ", h.error)})`"]], 'the message in the journal'), bare);
  redIf('W15', x.line.includes('/made/up/path'), 'W15 RED CONTROL (the message in the journal): a path stands in the line', x);
}

legs.push(async function W16() {
  const REPORT = 'a report that came meanwhile', MESSAGE = 'a message that came meanwhile';
  const run = async (S, { held = true, pressed = true } = {}) => {
    const group = { waiting: 1 }, r = rig({ S, ...(held ? {} : { claimLandMs: 8000 }), groups: { reportsForTurn: () => ({ pending: Array.from({ length: group.waiting }, () => ({ made: 'up' })), unread: 0 }) } });
    try {
      // a peer's message with a wake: nothing stashed, its words in the group's log — a BARE claim; then the resume, and while it ran the message
      // was taken back by its sender, a delivery was parked and a message stashed: both were told this start hands them over
      const C = cidOf(160), cl = r.view.claimForWake(C, { bare: true }), bare = !!(cl.ok && cl.prep.bare && !cl.prep.releases.length);
      r.goLive(C); group.waiting = 0;
      await r.park(C, REPORT); r.deliver.stashFor(C, msg(MESSAGE)); await r.landed();
      const parked = r.deliver.retryEntries(C).length, n0 = r.posts.length, t0 = r.turns.asked;
      r.stand.clearApplied(PARK); if (held) r.hold(PARK);   // PLACED: the write of the claim made at the last door held
      const w0 = r.asked.length, a = await r.view.handOverWake(C, cl, { reason: 'peer-message', lead: 'a made-up message' }), waits = r.asked.length - w0;
      const first = { code: a && a.code, posted: r.posts.length - n0, turns: r.turns.asked - t0, stamp: r.posts.length > n0 ? r.posts[r.posts.length - 1].park.filter((e) => e.ho).length : null, parked: r.deliver.retryEntries(C).length, claimed: r.deliver.retryEntries(C).filter((e) => e.ho).length, listed: r.deliver.stashEntries(C).filter((e) => !e.ho).length, going: r.view.inFlight(C) };
      if (!held) { await r.landed(); const p = r.posts[r.posts.length - 1]; return { formed: bare && parked === 1, waits, first, both: !!p && p.text.includes(REPORT) && p.text.includes(MESSAGE), left: rowsOf(r.dir, PARK, C).length + r.deliver.stashEntries(C).length }; }
      const formed = bare && parked === 1 && await until(() => r.stand.applied(PARK).includes('hold'));   // waited for: on a loaded machine the thread comes to that write after the claim's 150 ms
      await r.lift(PARK);
      let b = null;
      if (pressed) for (let k = 0; k < 60; k++) { const again = r.view.claimForWake(C); b = again.ok ? await r.view.handOverWake(C, again, { reason: 'job-notification' }) : again; if (!b || b.ok || b.code !== 'claim_not_saved') break; }   // a loaded machine may miss the claim's 150 ms: asked again
      else for (let k = 0; k < 20 && r.posts.length === n0; k++) await r.advanceTo(r.c.now + 60_000);   // nobody asks: the parked report's own next attempt
      await r.landed(); await r.advanceTo(r.c.now + 600_000); await r.landed();   // …and nothing goes a second time in the ten minutes after it
      const mine = r.posts.slice(n0), holds = (t) => mine.filter((p) => p.text.includes(t)).length;
      return { formed, waits, first, again: { ok: !!(b && b.ok), posts: mine.length, report: holds(REPORT), message: holds(MESSAGE), stamp: mine[0] ? mine[0].park.filter((e) => e.ho).length : null, listed: r.deliver.stashEntries(C).length, left: rowsOf(r.dir, PARK, C).length } };
    } finally { r.end(); }
  };
  const [w, own, z, x, y] = await Promise.all([run(SH), run(SH, { pressed: false }), run(SH, { held: false }),
    run(copyOf(SP, [[SINCE_UNSAVED, `        if (unsavedSince && ${MARK('W16')}) return unsavedSince;   // the copy`]], 'the last door\'s claim not read')),
    run(copyOf(SP, [[SINCE_KEPT, `        ${MARK('W16r')}; prep = claimed.prep = { ...since, releases: [] };\n`]], 'the last door\'s claim never given back'))]);
  console.log('W16 what came while a bare wake was resumed: its claim, made at the last door, not on disk posts nothing either');
  if (!w.formed || !own.formed || !z.formed) ok(false, 'W16 NOT FORMED: no bare claim, no parked report, or no write of a claim made at the last door met the placed hold', { w, own, z });
  else {
    ok(z.first.posted === 1 && z.first.turns === 1 && z.first.stamp === 1 && z.both && z.left === 0 && !z.first.going, `W16 the claim made at the last door on disk: ONE post carries both (${z.first.posted}), the claim in the park's file at that post (${z.first.stamp}), nothing left (${z.left})`, z);
    ok([w, own].every(({ first: f, waits }) => f.code === 'claim_not_saved' && f.posted === 0 && f.turns === 0 && waits === 0), `W16 the claim made at the last door not on disk: refused by name (${w.first.code}), nothing posted (${w.first.posted}), no turn asked of the spend gate (${w.first.turns}); the loop never waited (${w.waits})`, { w, own });
    ok([w, own].every(({ first: f }) => f.parked === 1 && f.claimed === 0 && f.listed === 1 && !f.going), `W16 …and what it took is given back: the parked report unclaimed (${w.first.claimed} claimed), the message waiting (${w.first.listed}), no hand-over left under way`, { w, own });
    ok(w.again.ok && w.again.posts === 1 && w.again.report === 1 && w.again.message === 1 && w.again.stamp === 1 && w.again.listed === 0 && w.again.left === 0, `W16 the storage answers, the next hand-over: ONE post carries both (${w.again.posts}), its claim in the park's file at that post (${w.again.stamp}), nothing left`, w);
    ok(own.again.report === 1 && own.again.left === 0 && own.again.message + own.again.listed === 1, `W16 the storage answers and nobody asks: the parked report goes at its own next attempt, once (${own.again.report}); the message waits for the next turn or went with it, never both (${own.again.listed} waiting, ${own.again.message} gone)`, own);
  }
  redIf('W16', x.formed && x.first.posted === 1 && x.first.stamp === 0 && x.first.turns === 1, `W16 RED CONTROL (the last door's claim not read): a billed turn started over a file with no claim (${x.first.stamp} stamped) — a crash there posts it again at the next start`, x);
  redIf('W16r', y.formed && y.first.posted === 0 && y.first.claimed === 1 && y.first.listed === 0, `W16 RED CONTROL (its releases not kept): the hand-over ended, the report and the message still claimed (${y.first.claimed}, ${y.first.listed} free)`, y);
});

PLANTS.clear();
await Promise.all(legs.map((leg) => leg()));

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
