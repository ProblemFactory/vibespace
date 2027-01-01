#!/usr/bin/env node
// test-msg-stash-held — r3003 (a) (主开发, lane hub-loop-stalls): data/msg-stash.json UNDER THE STORE-READ LAW (src/store-read-hold.js),
// through the REAL src/server/conversation-deliver.js and src/server/stash-handover.js over a scratch data folder of this suite's own
// (made-up entries). The unreadable file is a PLACED refusal of the read call (fs.readFileSync answers EIO for that one path, the next
// read only), never a mount, never a mode change; torn bytes are bytes written whole that do not parse. No vendor call; nothing else.
// Each law: its leg, and the RED (the release's read put back in a copy) where a line can be put back.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { roomyDoors } from './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine
import { sweepLanding, spellWatch, closingLog, parkSettled } from './lib/park-landing.mjs';   // 主开发 r11068 T5: found by the class census — its two clocks through the one helper
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker({ log: closingLog });
const CD = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const { renderMsgStash } = require(path.join(REPO, 'src/agent-routes.js'));
const { renderNotifStash } = require(path.join(REPO, 'src/job-model.js'));
const S = require(path.join(REPO, 'src/stash-summary.js'));
const M = mutantCopies('msg-stash-held', REPO);
// U3b (主开发 r7856 / r7888): msg-stash.json is the STORE WRITER's — each delivery here writes it through a writer of its own over the
// stand-in thread (scripts/fixtures/store-stand-writer.cjs, the REAL writeJob); a placed refusal of its write is that thread's (EIO), and
// what the thread APPLIED is the plant's witness (r5135 law 1)
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(scratch('msg-stash-held'), 'stand'));
const quietW = { warn: () => { }, log: () => { }, error: () => { } };
const EIO = () => Object.assign(new Error('EIO: i/o error, read (placed)'), { code: 'EIO' });
/** a PLACED refusal of the next `n` sync reads of `file` (EIO), then real reads */
const placeReads = (file, n = 1) => {
  const f = path.resolve(file), realS = fs.readFileSync; const seen = { sync: 0 };
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && seen.sync < n) { seen.sync++; throw EIO(); } return realS.call(this, p, ...a); };
  return { seen, restore: () => { fs.readFileSync = realS; } };
};
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const modeOf = (f) => { try { return fs.statSync(f).mode & 0o777; } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let dirN = 0;
const mk = () => { const d = path.join(scratch('msg-stash-held'), 'd' + (++dirN)); fs.mkdirSync(d, { recursive: true }); return d; };
const CA = 'c0ffee00-0000-4000-8000-0000000000a1', CB = 'c0ffee00-0000-4000-8000-0000000000b2', CC = 'c0ffee00-0000-4000-8000-0000000000c3';
const BEFORE = { [CA]: [{ source: 'agent', kind: 'peer', fromName: 'Ada', text: 'a message waiting for the next turn', ts: 1 }],
  [CB]: [{ source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'a receipt waiting', ref: 'p-1', ts: 2 }] };
const BYTES = JSON.stringify(BEFORE);
const deps = (dir, extra = {}) => ({ dataDir: dir, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) }, getHosts: () => null, getConvIndex: () => null,
  serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => { }, log: () => { }, writer: roomyDoors(SWM.create({ workerPath: STAND.path, log: quietW }), STAND), ...extra });
const both = (j) => !!j && [CA, CB].every((c) => Array.isArray(j[c]) && j[c].length >= 1);
const heldStart = (Mod = CD, dir = mk(), bytes = BYTES) => { const F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, bytes); const pr = placeReads(F); let D = null; try { D = Mod.create(deps(dir)); } finally { pr.restore(); } return { D, F, dir, seen: pr.seen.sync }; };
const codeOf = (fn) => { try { fn(); return null; } catch (e) { return (e && e.code) || 'threw'; } };

console.log('§1 a stash that could not be read is HELD: nothing is written over it; what comes meanwhile is KEPT IN MEMORY (r3720), and it all comes back at the lift');
{
  // CONTROL: the read answers ⇒ the stop keeps both conversations' entries
  const d0 = mk(), F0 = path.join(d0, 'msg-stash.json'); fs.writeFileSync(F0, BYTES);
  const D0 = CD.create(deps(d0)); D0.flush();
  ok(both(readJson(F0)) && D0.stashHeld() === null, 'CONTROL: the stash read at the start ⇒ the stop keeps both conversations\' waiting entries, nothing held', readJson(F0));
  const { D, F, dir, seen } = heldStart();
  const held = D.stashHeld();
  ok(seen === 1 && !!held && held.code === 'EIO' && /could not be read/.test(D.stashUnreadWords() || ''), `PLANT: the start's one read answered EIO ⇒ HELD (${held && held.code}), its words say so`, held);
  D.flush();
  ok(fs.readFileSync(F, 'utf8') === BYTES, 'HELD: the hub stop (deliver.flush) writes NOTHING over the list — its bytes as they were', fs.readFileSync(F, 'utf8').slice(0, 80));
  // r3720: every entry stashed while held — with a ref or without — is TAKEN into memory, its producer told «taken, not on disk»
  const evs = []; D.onStash((ev, cid) => evs.push(ev + ':' + cid));
  const st1 = D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'a message stashed while held' });
  const st2 = D.stashFor(CC, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'a receipt while held', ref: 'p-2' });
  ok(st1 && st1.stored === false && st2 && st2.stored === false && /taken, not on disk/.test(st1.why || '') && /lost if VibeSpace restarts before that list reads again/.test(st1.why || '') && evs.includes('unwritten:' + CC), `HELD: an entry without a ref AND one with a ref are TAKEN — «${st1 && st1.why}»`, { st1, st2, evs });
  ok(fs.readFileSync(F, 'utf8') === BYTES && D.stashEntries(CC).length === 2 && !fs.readdirSync(dir).some((n) => n !== 'msg-stash.json' && n.startsWith('msg-stash')), `HELD: both in memory (${D.stashEntries(CC).length}); no file of any kind beside the list; the list untouched`, fs.readdirSync(dir));
  ok(codeOf(() => D.stashPeek(CB)) === 'msg_stash_unread', 'HELD: stashPeek (a road that decides from the stash) is refused by name — it decides nothing', codeOf(() => D.stashPeek(CB)));
  const lifted = await D.stashReadAgain();
  const after = readJson(F);
  ok(lifted === true && D.stashHeld() === null && both(after) && after[CC] && after[CC].length === 2 && after[CC][0].text === 'a message stashed while held' && after[CC][1].ref === 'p-2' && D.stashPeek(CB).length === 1 && modeOf(F) === 0o600,
    'LIFTED: both conversations\' entries are back, the two taken while held after them — ONE write to the list (0600), peek answers again', after);
  // RED: a held write that writes the list over (the release's shape: no hold)
  const SRC0 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const OVER = M.load('src/server/conversation-deliver.js', anchored(anchored(SRC0, "    if (stashHold.held()) throw Object.assign(new Error('msg-stash.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' });\n", '', 'list-written-over-while-held (U3b: the bytes made while held)'), "    if (!stashHold.writable('a write of the messages waiting for conversations')) { landingOwed = true; return false; }", '', 'list-written-over-while-held'), 'list-written-over-while-held');
  const r = heldStart(OVER);
  r.D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'a message stashed while held' });
  ok(!both(readJson(r.F)), 'RED: a write that does not ask the hold — the list is written over with memory alone (both conversations\' entries gone)', readJson(r.F));
}

console.log('§2 a restart while held reads the same file again; the RED: the release\'s read');
{
  const { F, dir } = heldStart();
  const pr = placeReads(F); let D2 = null; try { D2 = CD.create(deps(dir)); } finally { pr.restore(); }
  D2.flush();
  ok(!!D2.stashHeld() && fs.readFileSync(F, 'utf8') === BYTES, 'a restart while the file still fails to read: held again, the file untouched by the stop', D2.stashHeld());
  // RED: the release's read put back (any failure ⇒ the empty stash) — the stop writes the file over
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const OLD = M.load('src/server/conversation-deliver.js', anchored(SRC, "    if (stashHold.start(a0) === 'data') stash = a0.value; }", "    if (a0.state === 'data') stash = a0.value; }", 'stash-old-read'), 'stash-old-read');   // stale-pins: kept — the release's read (any failure an empty stash), planted back as the RED
  const r = heldStart(OLD);
  r.D.flush();
  ok(!both(readJson(r.F)), `RED: the release's read — a failed read is an empty stash and the stop writes it over (${fs.readFileSync(r.F, 'utf8').slice(0, 40)})`, readJson(r.F));
}

console.log('§3 torn bytes: kept aside once, then the stash starts from what memory holds; the instant is remembered');
{
  const dir = mk(), F = path.join(dir, 'msg-stash.json'), TORN = BYTES.slice(0, 50);
  fs.writeFileSync(F, TORN);
  const D = CD.create(deps(dir));
  for (let i = 0; i < 200 && D.stashHeld(); i++) await sleep(10);   // the copy is made off the loop, then it lifts
  const t = D.stashTorn(), copies = fs.readdirSync(dir).filter((n) => n.startsWith('msg-stash.json.corrupt-'));
  const copyBytes = copies.length ? fs.readFileSync(path.join(dir, copies[0]), 'utf8') : null;
  ok(!D.stashHeld() && !!t && copies.length === 1 && copyBytes === TORN && t.copy === copies[0], `TORN: the bytes kept aside ONCE (${copies.join(', ')}), byte for byte; the lift names the copy`, { t, copies });
  const after = readJson(F);
  ok(!!after && Number.isFinite(after.__tornAt) && D.stashTornAt() === after.__tornAt, 'TORN: the stash written fresh carries the torn instant (`__tornAt`): a remover reading its silence knows what it could not have held', after);
  // the next start: the same instant read back (across a restart)
  const D3 = CD.create(deps(dir));
  ok(D3.stashTornAt() === after.__tornAt && !D3.stashHeld(), 'TORN: the next start reads the instant back — still known after a restart', D3.stashTornAt());
  // a second start over the SAME torn bytes makes no second copy
  const dir2 = mk(), F2 = path.join(dir2, 'msg-stash.json'); fs.writeFileSync(F2, TORN);
  fs.writeFileSync(path.join(dir2, 'msg-stash.json.corrupt-1'), TORN);
  const D4 = CD.create(deps(dir2));
  for (let i = 0; i < 200 && D4.stashHeld(); i++) await sleep(10);
  ok(!D4.stashHeld() && !!D4.stashTorn() && D4.stashTorn().copy === 'msg-stash.json.corrupt-1' && fs.readdirSync(dir2).filter((n) => n.startsWith('msg-stash.json.corrupt-')).length === 1, 'TORN: the same torn bytes already beside the store ARE their copy — it lifted, none made again', fs.readdirSync(dir2));
}

console.log('§4 a clear made while held reaches the entries when they come back (the stores that own the words judge them again)');
{
  const { D, F } = heldStart();
  // a store-backed judge (as the jobs and groups engines are): Ada's words were cleared while the stash was held
  D.registerStashJudge((e) => (e && e.fromName === 'Ada' ? { text: 'a message whose words were cleared' } : null));
  const liftedJ = await D.stashReadAgain();
  ok(liftedJ === true, 'the read again lifted (the judge\'s leg reads a lifted stash)');
  const a = (readJson(F) || {})[CA] || [];
  ok(a.length === 1 && a[0].text === 'a message whose words were cleared', 'LIFTED: the entry read back is judged again — a clear made while held reaches it', a);
}

console.log('§5 where the person meets it: the strip says the hold, the hand-over is refused by name (never «nothing waiting»)');
{
  const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
  fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true });
  const s = { name: 'Agent One', backend: 'claude', backendSessionId: CA, claudeSessionId: CA, mode: 'chat', _isStreaming: false, buffer: '', sockName: 'cw-w1', socketPath: path.join(dir, 'cw-w1') };
  const sessions = new Map([['w1', s]]);
  const pr = placeReads(F); let D = null; try { D = CD.create(deps(dir, { activeSessions: sessions })); } finally { pr.restore(); }
  const jm = new JobManager({ dataDir: dir, log: () => { }, broadcast: () => { }, onStash: () => { } });
  const view = SH.create({ activeSessions: sessions, getDeliver: () => D, getJobs: () => jm, broadcastSessions: () => { }, renderMsgStash, renderNotifStash, debounceMs: 10, log: { log() { }, warn() { } }, dataDir: dir });
  const sum = view.summaryFor(s);
  const words = S.stashSummaryWords(sum, (x, p) => (p ? x.replace(/\{(\w+)\}/g, (_, k) => p[k]) : x), { reachable: sum && sum.reachable });
  ok(!!sum && !!sum.stashUnread && sum.reachable === false && !!words && /could not be read just now/.test(words.head), `the STRIP while held: it says so in place («${words && words.head}»), no press`, sum);
  const r = await view.handOver('w1');
  ok(r && r.ok === false && r.code === 'msg_stash_unread' && SH.STATUS.msg_stash_unread === 503 && /could not be read/.test(r.error || ''), `the PRESS while held: refused by name (${r && r.code}, 503) — never «nothing is waiting»`, r);
  ok(/could not be read just now/.test(S.handOverRefusalWords({ code: 'msg_stash_unread' }, (x) => x).text), 'the press\'s refusal in the page\'s own words (stash-summary handOverRefusalWords)');
  jm.shutdown?.();
  // r3299 ROW 7: the ENDED rows' waiting fact carries the hold — every stopped row says it, never «nothing waiting»
  const wa = view.waitingAll();
  const WG = await import(new URL('../src/lib/wake-grant-rows.js', import.meta.url).href);
  const w0 = WG.waitingWords({ n: 0, stashUnread: true }), w2 = WG.waitingWords({ n: 2, stashUnread: true });
  ok(!!wa.__stashUnread && wa.__stashUnread.code === 'msg_stash_unread' && /could not be read just now/.test(w0) && /^2 notices are waiting for it · /.test(w2), `ROW 7: held, the ended rows' fact carries the hold (${JSON.stringify(wa.__stashUnread)}) — «${w0}»`, { wa, w0, w2 });
  const SA = require(path.join(REPO, 'src/sessions-assemble.js'));
  void SA;
  // a TORN lift: the strip names where the damaged bytes are kept — never «restore that copy»
  const tw = S.stashSummaryWords({ count: 0, items: [], stashTorn: { copy: 'msg-stash.json.corrupt-1' } }, (x, p) => (p ? x.replace(/\{(\w+)\}/g, (_, k) => p[k]) : x), { reachable: false });
  ok(!!tw && tw.head.includes('msg-stash.json.corrupt-1') && /Send again anything that should still reach them/.test(tw.head) && !/restore/i.test(tw.head), `the STRIP after torn bytes names the copy and what the person can do («${tw && tw.head}»)`);
}

console.log('§5b r3299 row 2c / r3329 (4) / r3720 (6): what memory keeps while held is never lost SILENTLY — the journal COUNTS every entry, never names one');
{
  const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
  const logs = [];
  const pr = placeReads(F); let D = null; try { D = CD.create(deps(dir, { log: (...a) => logs.push(a.join(' ')) })); } finally { pr.restore(); }
  for (let i = 1; i <= 5; i++) D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'secret words ' + i });
  const said = logs.filter((l) => /taken into memory only this hold/.test(l));
  D.flush();
  const stop = logs.filter((l) => /taken this hold and not handed out/.test(l));
  ok(said.length >= 2 && !said.concat(stop).some((l) => l.includes('secret words') || l.includes(CC)) && /\b1 entry taken/.test(said[0]) && said.some((l) => /\b4 entries taken/.test(l)) && stop.length === 1 && /\b5 entries taken this hold and not handed out are lost/.test(stop[0]), `ROW 2c: the journal counts every entry kept in memory only — at the first, at each doubling, the whole count at the stop — no word, no conversation («${stop[0]}»)`, said.concat(stop));
}

{
  // r3728 (the verifier's row): THE STOP COUNTS WHAT MEMORY STILL HOLDS UNHANDED — four taken while held, three handed out at the next
  // prompt, the stop says ONE is lost. RED: the hold's count of acceptances (it says four)
  const run = (Mod = CD) => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
    const logs = [];
    const pr = placeReads(F); let D = null; try { D = Mod.create(deps(dir, { log: (...a) => logs.push(a.join(' ')) })); } finally { pr.restore(); }
    for (let i = 1; i <= 3; i++) D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'handed ' + i });
    D.stashFor(CB, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'still waiting' });
    const took = D.drainStash(CC);
    D.flush();
    const stop = logs.filter((l) => /lost with this process/.test(l));
    return { took: (took || []).length, stop };
  };
  const g = run();
  ok(g.took === 3 && g.stop.length === 1 && /\b1 entry taken this hold and not handed out is lost/.test(g.stop[0]), `the stop counts what memory still holds unhanded: four taken, three handed out, «${g.stop[0]}»`, g);
  const SRC6 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const BYTAKEN = M.load('src/server/conversation-deliver.js', anchored(SRC6, "    const unhanded = isHeld() ? Object.keys(stash).filter(isConvName).reduce((n, c) => n + (Array.isArray(stash[c]) ? stash[c].length : 0), 0) : 0;", '    const unhanded = isHeld() ? memOnly : 0;', 'stop-counts-acceptances'), 'stop-counts-acceptances');
  const r = run(BYTAKEN);
  ok(r.stop.length === 1 && /\b4 entries taken this hold and not handed out are lost/.test(r.stop[0]), `RED: the hold's count of acceptances says four where one is lost («${r.stop[0]}»)`, r);
}

console.log('§6 the round wozyl97qk: the stop while held (the truth), the reserved names, one entry a slot, the owed wake, the hand-back, the park');
{
  // THE STOP WHILE HELD (r3720 (6)): an entry taken while held lives in memory only; the stop writes nothing; the next start (still held, or
  // reading) does not have it — its producer was told at acceptance, the journal counted it at the stop
  const { D, F, dir } = heldStart();
  const st = D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'accepted while held' });
  D.flush();
  const pr = placeReads(F); let D2 = null; try { D2 = CD.create(deps(dir)); } finally { pr.restore(); }
  const D3 = CD.create(deps(dir));
  ok(st && st.stored === false && fs.readFileSync(F, 'utf8') === BYTES && D2.stashEntries(CC).length === 0 && D3.stashEntries(CC).length === 0 && both(readJson(F)), 'THE STOP WHILE HELD, named: the entry taken while held is in no store after the restart — its producer was told «not on disk»; the list as it was');
}
{
  // THE RESERVED NAMES (r3329 (1)) are never a conversation — the list's __slots, __tornAt and any later `__…`: never counted, handed over,
  // trimmed or drawn
  const dir = mk(), F = path.join(dir, 'msg-stash.json');
  fs.writeFileSync(F, JSON.stringify({ ...BEFORE, __slots: { [CA]: { w: '["x"]' } }, __tornAt: 12345, __future: [{ text: 'a reserved name of a later release' }] }));
  const D = CD.create(deps(dir));
  const names = ['__slots', '__tornAt', '__future'];
  ok(!D.stashCids().some((c) => c.startsWith('__')) && D.stashTornAt() === 12345 && names.every((n) => D.stashEntries(n).length === 0 && D.stashCount(n) === 0), 'THE RESERVED NAMES are never a conversation: not counted, no entries', D.stashCids());
  D.flush();
  const j = readJson(F) || {};
  ok(j.__tornAt === 12345 && !('__future' in j) && both(j), 'a write keeps the list\'s own reserved names as its own (an unknown `__` name is never written back as a queue)', j);
}
{
  // ONE ENTRY A SLOT ACROSS THE LIFT: the file holds S's slot entry; while held wait-watch files it again in memory; the lift keeps ONE
  const dir = mk(), F = path.join(dir, 'msg-stash.json');
  fs.writeFileSync(F, JSON.stringify({ [CA]: [{ source: 'agent', fromName: 'VibeSpace', text: 'A waits for you (from the file)', slot: 'wait-watch', ts: 1 }] }));
  const pr = placeReads(F); let D = null; try { D = CD.create(deps(dir)); } finally { pr.restore(); }
  D.stashSlot(CA, 'wait-watch', { source: 'agent', fromName: 'VibeSpace', text: 'A waits for you (filed while held)' }, { set: ['A'] });
  await D.stashReadAgain();
  const slotted = ((readJson(F) || {})[CA] || []).filter((e) => e && e.slot === 'wait-watch');
  ok(slotted.length === 1 && slotted[0].text === 'A waits for you (filed while held)', `ONE ENTRY A SLOT: the slot entry made while held replaces the file's at the lift (${slotted.length})`, slotted);
}
{
  // MUST 1 — AN OWED WAKE MEETS THE HOLD: the park's door answers it held (set aside, owed), never «go» to a hand-over the hold refuses;
  // after the lift the door answers nothing (it goes). RED: the door without the stash's hold (the release's door)
  const ENDED = { id: 'r-1', cid: CA, kind: 'notification', text: 'a job result', producer: 'jobs', producers: ['jobs'], held: { why: 'ended' }, owed: true, attempts: [] };
  const { D } = heldStart();
  const heldNow = D.heldWhyOf(ENDED);
  await D.stashReadAgain();
  const after = D.heldWhyOf(ENDED);
  ok(/could not be read now/.test(heldNow || '') && after === null, `MUST 1: the park's door answers an owed wake held while the stash is held (${heldNow}), nothing after the lift (${after})`);
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const NODOOR = M.load('src/server/conversation-deliver.js', anchored(SRC, "    if (isEnded(e) && isHeld()) return { why: 'the messages waiting for conversations could not be read now (their file is held)', by: null, stash: true };", '', 'door-without-hold'), 'door-without-hold');   // stale-pins: kept — the release's door, planted back as the RED
  const r = heldStart(NODOOR);
  ok(r.D.heldWhyOf(ENDED) === null, 'RED: the door without the stash\'s hold answers «go» — the wake would reach a hand-over the hold refuses, and end «failed»');
  const dw = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  ok(/if \(!claim\.ok && claim\.code === 'msg_stash_unread'\) return \{ ok: false, outcome: 'held', code: 'held'/.test(dw), 'MUST 1 (the belt): a hand-over refused by the stash\'s hold keeps the wake owed (outcome held), never «failed»');
}
{
  // MUST 1, THE REAL PARK (r3299 row 11): an ENDED conversation's owed wake met the hold and was set aside (`stash`, still owed); at the lift it
  // is due AT ONCE — never at its next minute's ask. RED: a lift that only arms the park (the wake sits out its 60 s step)
  const run = async (Mod = CD) => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
    let now = 1_700_000_000_000; const timers = [];
    const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
    const lg1 = [], open1 = spellWatch(lg1);   // r11068
    const fire = async () => { for (let k = 0; k < 6; k++) { const d = timers.filter((t) => !t.dead && !t.ran && t.at <= now); if (!d.length) break; for (const t of d) { t.ran = true; t.fn(); } for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); } if (D) await sweepLanding(D, path.join(dir, 'msg-retry.json'), open1, { what: '§9\'s clock' }); };
    const pr = placeReads(F); let D = null;
    try { D = Mod.create(deps(dir, { log: (...a) => lg1.push(a.join(' ')), retryClock: clock, authorizeSpend: () => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 } }), noteSpend: () => { }, releaseSpend: () => { } })); } finally { pr.restore(); }
    const parked = D.parkEndedWake(CC, { producer: 'test-owed', spendReason: 'job-notification', reason: 'a job result for an ended conversation' });
    now += 5000; await fire();
    const a = D.retryPeek(CC).find((x) => x && x.producer === 'test-owed');
    const aside = !!(a && a.waitsHeld && a.waitsHeld.stash);
    now += 5000;
    await D.stashReadAgain(); await fire();
    const e = D.retryPeek(CC).find((x) => x && x.producer === 'test-owed');
    return { parked: !!(parked && parked.parked), aside, went: !e || !e.waitsHeld, waitsHeld: e ? e.waitsHeld || null : null };
  };
  const good = await run();
  ok(good.parked && good.aside && good.went, 'MUST 1, THE REAL PARK: an ENDED conversation\'s owed wake met the hold and was set aside (owed, `stash`); at the lift it is judged again AT ONCE', good);
  const SRC2 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const NODUE = M.load('src/server/conversation-deliver.js', anchored(SRC2, "    step('the owed wakes', () => { const dueAt = clock.now(); for (const q of Object.values(retry)) for (const e of q) if (e && e.waitsHeld && (e.waitsHeld.stash || e.waitsHeld.by === 'stash-wake') && !e.inflight) e.nextAt = dueAt; scheduleRetry(); });\n", "    step('the owed wakes', () => { scheduleRetry(); });\n", 'lift-without-due'), 'lift-without-due');
  const red = await run(NODUE);
  ok(red.parked && red.aside && !red.went, 'RED: a lift that only arms the park leaves the wake set aside until its next minute\'s ask', red);
  // a LIVE conversation's paced wake posts to its inbox: the door does not hold it for the list (r3326, the round's over-defence)
  const { D } = heldStart();
  ok(D.heldWhyOf({ id: 'r-2', cid: CC, kind: 'notification', text: 'a paced wake', producer: 'jobs', owed: true, attempts: [] }) === null, 'a LIVE conversation\'s owed wake is not held for the list (it needs no claim)');
}
{
  // THE FOUR HAND-BACK DOORS ARE DONE AS AT THE RELEASE (r3720): a frame handed back from a gone wrapper while held — its words go to the
  // stash WITH its ref, TAKEN into memory (never refused: a refusal would drop words the wrapper already gave up), and the frame is handed back
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  const run = (Mod = CD) => {
    const { D, dir } = heldStart(Mod);
    fs.mkdirSync(path.join(dir, 'qw'), { recursive: true }); const Q = QW.create({ dataDir: path.join(dir, 'qw'), log: () => { } });
    Q.noteWritten(CA, { text: 'a peer\'s words queued in a wrapper', kind: 'peer', fromName: 'Ada', holder: 'pid-1' });
    const backs = []; Q.onHandedBack((c, e) => backs.push(e && e.id));
    const stash = (e, w) => { D.stashFor(CA, { source: 'agent', kind: 'peer', fromName: w.fromName || null, text: w.text, ref: w.ref }); };   // the facade's heldBackStash, as at the release
    const back = Q.handBackGone(CA, stash, 'its process is gone');
    return { back: back.length, backs: backs.length, inMemory: D.stashEntries(CA).filter((e) => String(e.text || '').includes('a peer\'s words queued in a wrapper') && !!e.ref).length };
  };
  const g = run();
  ok(g.back === 1 && g.backs === 1 && g.inMemory === 1, `the hand-back while held: DONE — the words taken into memory with their ref (${g.inMemory}), the frame handed back`, g);
  const SRC3 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const REFUSE = M.load('src/server/conversation-deliver.js', anchored(SRC3, '    if (!stored && entry.ref && !stashHold.held() && !stashInFlight) {', '    if (!stored && entry.ref) {', 'refd-refused-while-held'), 'refd-refused-while-held');   // stale-pins: kept — the hold's refusal of a ref'd entry, planted back as the RED
  const r = run(REFUSE);
  ok(r.inMemory === 0 && r.back === 1, 'RED: a ref\'d entry refused while held — the hand-back drops the words the wrapper gave up (in no store)', r);
}
{
  // THE PARK's FALL WHILE HELD (r3720): a notice parked by the ladder reaches its bound while the list is held ⇒ it FALLS as at the
  // release — out of the park, into the stash's memory (its fall told «not on disk»); and a frame that may have landed is never posted again
  const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
  let now = 1_700_000_000_000; const timers = []; let posts = 0;
  const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  const session = { claudeSessionId: CC, backendSessionId: CC, mode: 'chat', backend: 'claude', name: 'Owner', _isStreaming: true };
  const sessions = new Map([['w1', session]]);
  const mkD = () => CD.create(deps(dir, { activeSessions: sessions, retryClock: clock,
    peerMsg: { findPeer: (c) => (c === CC ? { name: 'Owner', socketPath: path.join(dir, 'none.sock'), pid: process.pid } : null), postToPeer: async () => { posts++; return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: () => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 } }), noteSpend: () => { }, releaseSpend: () => { } }));
  const pr = placeReads(F); let D = null; try { D = mkD(); } finally { pr.restore(); }
  const r0 = await D.deliverToConversation(CC, 'a notice parked for retry', { fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'test' } });
  session._isStreaming = false;
  // 主开发 r12049: THE SCENE WAITS ON THE FACT, never on a count of turns. A turn end's attempt counts toward the fall only once its post
  // and the park's landing settled; under a loaded box one could still be in flight at the next turn end, and the release's 45 turns
  // (45 minutes, under the park's 60-minute bound) then ended with the entry still parked (the kit's load 54: an empty memory). Now each
  // turn end is followed by its own settle (the park's landing and its posts, scripts/lib/park-landing.mjs parkSettled), and the clock may run PAST the park's bound (RETRY_MAX_MS): the entry falls by its attempts
  // or by that bound, whichever the box allows — the scene forms either way, and says which
  const turnsMax = Math.ceil((D.RETRY_MAX_MS + 30 * 60 * 1000) / (60 * 1000));
  let turns = 0;
  for (; turns < turnsMax && D.retryCount(CC) > 0; turns++) { now += 60 * 1000; await D.noteTurnEnd(session); await parkSettled(D, path.join(dir, 'msg-retry.json')); }   // r10825: the park's landing, then its posts settled — through the ONE helper
  const mem = D.stashEntries(CC);
  ok(r0 && r0.parked === true && D.retryCount(CC) === 0 && mem.some((e) => String(e.text || '').endsWith('a notice parked for retry')) && fs.readFileSync(F, 'utf8') === BYTES, `(a) the bound reached while held: the entry FALLS as at the release — out of the park, into the stash's memory (the list untouched) — after ${turns} turn ends of a minute each (the park's bound ${D.RETRY_MAX_MS / 60000} min)`, { mem: mem.map((e) => e.text), parked: D.retryCount(CC), turns });
  // a may-have-landed entry (in flight when the last process stopped) falls to the stash at the first sweep — NEVER posted again
  const dir2 = mk(), F2 = path.join(dir2, 'msg-stash.json'); fs.writeFileSync(F2, BYTES);
  fs.writeFileSync(path.join(dir2, 'msg-retry.json'), JSON.stringify({ [CC]: [{ id: 'rt-landed-1', cid: CC, text: 'a frame that may have landed', fromName: 'Background Work · job', kind: 'notification', spendReason: 'job-notification', producer: 'test', inflight: true, firstAt: now, attempts: [{ at: now, reason: 'posted' }], nextAt: now, retries: 0 }] }));
  posts = 0;
  const pr2 = placeReads(F2); let D2 = null; try { D2 = CD.create(deps(dir2, { activeSessions: sessions, retryClock: clock, peerMsg: { findPeer: (c) => (c === CC ? { name: 'Owner', socketPath: path.join(dir2, 'none.sock'), pid: process.pid } : null), postToPeer: async () => { posts++; return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) }, authorizeSpend: () => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 } }), noteSpend: () => { }, releaseSpend: () => { } })); } finally { pr2.restore(); }
  await D2.noteTurnEnd(session);
  const mem2 = D2.stashEntries(CC);
  ok(posts === 0 && D2.retryCount(CC) === 0 && mem2.some((e) => String(e.text || '').includes('a frame that may have landed')), `a may-have-landed entry while held: handed to the stash's memory, NEVER posted again (posts ${posts})`, { posts, mem2: mem2.map((e) => e.text) });
}

{
  // THE PRODUCTION OBJECT (round wozyl97qk L3): server.js hands the ONE deliver to the channels wiring, which hands it to the engine and so to
  // channels-outbound (stashTornAt, onStashLift, stashPeek are asked of it) — a facade that dropped a name would go red here
  const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), cw = fs.readFileSync(path.join(REPO, 'src/server/channels-wiring.js'), 'utf8'), ce = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const wiringCall = sv.slice(sv.indexOf("require('./src/server/channels-wiring.js').create({"), sv.indexOf("require('./src/server/channels-wiring.js').create({") + 1400);
  ok(/\n\s*deliver, serverSetting,/.test(wiringCall) && /const channels = createEngine\(\{[^\n]*\bdeliver\b/.test(cw) && /Object\.assign\(engineCtx, ChannelsOutbound\.create\(engineCtx\)\)/.test(ce),
    'PRODUCTION: server.js passes the one deliver object to the channels wiring → the engine → channels-outbound (no facade picking names)');
}

console.log('§7 ONE ENTRY, ONCE (r3329 (2)) — delivered while held, and a producer ref');
{
  // (iii) an entry DELIVERED at a conversation's next prompt while held is never met again at the lift
  const { D, F } = heldStart();
  D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'delivered while held' });
  const took = D.drainStash(CC);
  await D.stashReadAgain();
  ok(Array.isArray(took) && took.length === 1 && !((readJson(F) || {})[CC] || []).length, '(iii) delivered at the next prompt while held: not in the list after the lift (memory handed it out; the lift writes what memory still holds)', readJson(F));
  // and a producer's ref: an entry whose ref the list already holds is never added again
  const { D: E, F: G } = heldStart();
  E.stashFor(CB, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'a receipt waiting', ref: 'p-1' });
  await E.stashReadAgain();
  ok(((readJson(G) || {})[CB] || []).filter((e) => e.ref === 'p-1').length === 1, '(iv) a producer ref the list already holds: never added twice', readJson(G));
}

console.log('§9 round w5nhhs3r7 (r3663): one ref two messages; a live wake while held');
const SRC9 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
{
  // (1) ONE REF, TWO MESSAGES: a refresh note waits in the list under the producer's one ref; while held a NEWER, different note under the
  // same ref is accepted; at the lift BOTH are there, the newer after — never dropped. RED: the merge by a ref alone
  const run = async (Mod = CD) => {
    const bytes = JSON.stringify({ ...BEFORE, [CC]: [{ source: 'agent', kind: 'notification', fromName: 'VibeSpace', text: 'refresh note A', ref: 'refresh-note', ts: 3 }] });
    const { D, F } = heldStart(Mod, mk(), bytes);
    D.stashFor(CC, { source: 'agent', kind: 'notification', fromName: 'VibeSpace', text: 'refresh note B', ref: 'refresh-note' });
    await D.stashReadAgain();
    return ((readJson(F) || {})[CC] || []).map((e) => e.text);
  };
  const g = await run();
  ok(g.join('|') === 'refresh note A|refresh note B', `(1) another text under the same ref survives the lift (${g.join(', ')})`, g);
  const BYREF = M.load('src/server/conversation-deliver.js', anchored(SRC9, '!(e.ref && same.has(keyOf(e)))', '!(e.ref && q0.some((x) => x && x.ref === e.ref))', 'merge-by-ref-alone'), 'merge-by-ref-alone');
  const r = await run(BYREF);
  ok(r.join('|') === 'refresh note A', `RED: the merge by a ref alone drops the newer note (${r.join(', ')})`, r);
}
{
  // (2) A LIVE CONVERSATION's OWED STASH-WAKE while the list is unread: its receipt waits in the list, the render cannot see it — the wake STAYS
  // OWED (set aside), never taken out as «carried»; after the lift it goes. RED: the hook without the unread list's «unknown»
  const run = async (Mod = CD) => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
    let now = 1_700_000_000_000; const timers = []; let posts = 0;
    const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
    const lg2 = [], open2 = spellWatch(lg2); let curD = null;   // r11068
    const fire = async () => { for (let k = 0; k < 6; k++) { const d = timers.filter((t) => !t.dead && !t.ran && t.at <= now); if (!d.length) break; for (const t of d) { t.ran = true; t.fn(); } for (let i = 0; i < 20; i++) await new Promise((res) => setImmediate(res)); } if (curD) await sweepLanding(curD, path.join(dir, 'msg-retry.json'), open2, { what: '(2)\'s clock' }); };
    const session = { claudeSessionId: CC, backendSessionId: CC, mode: 'chat', backend: 'claude', name: 'Owner', _isStreaming: false };
    const sessions = new Map([['w1', session]]);
    const mkD = (place) => { const pr = place ? placeReads(F) : null; try { return Mod.create(deps(dir, { log: (...a) => lg2.push(a.join(' ')), activeSessions: sessions, retryClock: clock,
      peerMsg: { findPeer: (c) => (c === CC ? { name: 'Owner', socketPath: path.join(dir, 'none.sock'), pid: process.pid } : null), postToPeer: async () => { posts++; return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
      authorizeSpend: () => ({ ok: true, identity: { key: 'acct', name: 'Work' }, hold: { k: 1 } }), noteSpend: () => { }, releaseSpend: () => { } })); } finally { if (pr) pr.restore(); } };
    const D1 = mkD(false); curD = D1;
    D1.stashFor(CC, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'a receipt for the next turn', ref: 'p-7' });
    const pk = D1.parkOwedWake(CC, { producer: 'stash-wake', key: 'p-7', meta: { ref: 'p-7' }, retryInMs: 60000, reason: 'paced' });
    D1.flush();
    const D2 = mkD(true); curD = D2;
    now += 120000; await fire();
    const owedHeld = D2.retryPeek(CC).some((x) => x && x.producer === 'stash-wake');
    await D2.stashReadAgain(); now += 1000; await fire();
    return { parked: !!(pk && pk.parked), owedHeld, posts, after: D2.retryPeek(CC).filter((x) => x && x.producer === 'stash-wake').length };
  };
  const g = await run();
  ok(g.parked && g.owedHeld && g.posts >= 1, `(2) a live conversation's owed stash-wake whose receipt waits in the unread list STAYS OWED while held, and goes after the lift (posts ${g.posts})`, g);
  const NOUNKNOWN = M.load('src/server/conversation-deliver.js', anchored(SRC9, "if (isHeld() && !(stash[cid] || []).some((x) => x && x.ref === ref)) return true;", '', 'stash-wake-silence-read-as-carried'), 'stash-wake-silence-read-as-carried');
  const r = await run(NOUNKNOWN);
  ok(r.parked && !r.owedHeld, 'RED: the hook that reads the unread list\'s silence — the owed wake is taken out as «carried» while held, and nobody is woken for the receipt after the lift', r);
}
console.log('§10 r3919 THE CLASS — every caller of the accept and of the peek reads the hold: the peek of memory, the hand-back, the refresh note, the lift that cannot merge, the census');
const SRC10 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
const RN = require(path.join(REPO, 'src/refresh-note.js'));
{
  // (a) THE PEEK OF MEMORY: while held the plain peek is refused (a road that decides from the stash's SILENCE decides nothing); `{memory:true}`
  // answers what memory holds — an entry found is evidence, a miss is no absence. The accept says TAKEN, never a failed write
  const { D } = heldStart();
  const st = D.stashFor(CC, { source: 'agent', kind: 'notification', fromName: 'VibeSpace browser', text: 'a hand-back', ref: 'bres-0a0b0c0d' });
  const plain = codeOf(() => D.stashPeek(CC)), mem = D.stashPeek(CC, { memory: true }), miss = D.stashPeek(CA, { memory: true });
  ok(st.stored === false && st.taken === true && /^taken, not on disk/.test(st.why) && !!plain && mem.length === 1 && mem[0].ref === 'bres-0a0b0c0d' && miss.length === 0, 'HELD: the accept answers TAKEN (stored:false, taken:true, its words); the plain peek is refused; the peek of memory finds memory\'s entry and finds nothing where memory holds nothing', { st, plain, mem: mem.length, miss: miss.length });
}
{
  // (b) THE HAND-BACK PRESSED TWICE WHILE HELD (a double press, a second owner tab, a retried POST): ONE frame — memory's first frame is the
  // evidence the dedupe reads. RED: the dedupe's plain peek (refused while held, read as nothing waiting): two frames, the agent reads it twice
  const HBSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-handback.js'), 'utf8');
  const press2 = async (HBm) => {
    const { D } = heldStart();
    const sess = { name: 'Agent One', backend: 'claude', backendSessionId: CC, claudeSessionId: CC, mode: 'chat' };
    const keeper = { continueState: async () => ({ ok: true, tabs: [{ url: 'https://example.test/a', title: 'A' }], currentIndex: 0, tookOver: false, own: false, rerun: null, userActs: [] }) };
    const hb = HBm.create({ keeper, deliver: D, activeSessions: new Map([['s1', sess]]), emitCard: () => true, notice: () => { }, log: { log() { }, warn() { } } });
    const a = await hb.continueFor({ sessionId: 's1', note: 'first press' });
    const b = await hb.continueFor({ sessionId: 's1', note: 'second press' });
    return { held: !!D.stashHeld(), a: a.ok, b: b.ok ? 'ok' : b.code, frames: D.stashPeek(CC, { memory: true }).filter((e) => /^bres-/.test(String(e.ref || ''))).length };
  };
  const g = await press2(require(path.join(REPO, 'src/server/browser-handback.js')));
  ok(g.held && g.a && g.b === 'already_handed_back' && g.frames === 1, `the hand-back pressed twice while the list is unread: the second refused already_handed_back — ONE frame (${g.frames})`, g);
  const r = await press2(M.load('src/server/browser-handback.js', anchored(HBSRC, 'deliver.stashPeek(cid, { memory: true })', 'deliver.stashPeek(cid)', 'dedupe-plain-peek'), 'dedupe-plain-peek'));   // stale-pins: kept — the RED puts the plain peek back
  ok(r.held && r.b === 'ok' && r.frames === 2, `RED: the dedupe's plain peek — refused while held, read as nothing waiting: two frames (${r.frames})`, r);
}
{
  // (c) THE REFRESH NOTE ACROSS THE HOLD: an earlier press's note waits IN the unread list; a newer press while held is TAKEN (counted, said) and
  // cannot take the old one out; at the lift the NEWEST stays, the older goes. RED: no replace at the lift — both, the stale note first
  const SHSRC = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8');
  const runR = async (SHm) => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json');
    fs.writeFileSync(F, JSON.stringify({ ...BEFORE, [CC]: [{ source: 'agent', kind: 'notification', fromName: RN.REFRESH_FROM, ref: RN.REFRESH_REF, text: 'refresh note A (an earlier press)', ts: 3 }] }));
    fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true });
    const s = { name: 'Owner', backend: 'claude', backendSessionId: CC, claudeSessionId: CC, mode: 'chat', _isStreaming: false, buffer: '', sockName: 'cw-r1', socketPath: path.join(dir, 'cw-r1') };
    const sessions = new Map([['r1', s]]);
    const pr = placeReads(F); let D = null; try { D = CD.create(deps(dir, { activeSessions: sessions })); } finally { pr.restore(); }
    const jm = new JobManager({ dataDir: dir, log: () => { }, broadcast: () => { }, onStash: () => { } });
    const view = SHm.create({ activeSessions: sessions, getDeliver: () => D, getJobs: () => jm, broadcastSessions: () => { }, renderMsgStash, renderNotifStash, debounceMs: 10, log: { log() { }, warn() { } }, dataDir: dir });
    const q = view.refreshLive('refresh note B (the newer press)');
    await D.stashReadAgain(); await sleep(20);
    const after = D.stashEntries(CC).filter((e) => RN.isRefreshEntry(e)).map((e) => e.text);
    jm.shutdown?.();
    return { queued: q.queued, notOnDisk: q.notOnDisk === true ? (q.takenCount || 0) : 0, after, disk: ((readJson(F) || {})[CC] || []).filter((e) => RN.isRefreshEntry(e)).length };
  };
  const g = await runR(SH);
  ok(g.queued === 1 && g.notOnDisk === 1 && g.after.length === 1 && /refresh note B/.test(g.after[0]), `the refresh note pressed while the list is unread: TAKEN and said (notOnDisk ${g.notOnDisk}); at the lift the newest stays, the older goes («${g.after.join(' | ')}»)`, g);
  const r = await runR(M.load('src/server/stash-handover.js', anchored(SHSRC, "  { const d0 = getDeliver(); if (d0 && typeof d0.onStashLift === 'function') d0.onStashLift(() => { takeOutDelivered(); keepNewestRefresh(); owedFromDisk(); }); }\n", '', 'no-refresh-replace-at-lift'), 'no-refresh-replace-at-lift'));
  ok(r.after.length === 2 && /refresh note A/.test(r.after[0]), `RED: no replace at the lift — the stale note and the new one, the stale first (${r.after.length})`, r);
}
{
  // (d) THE LIFT THAT CANNOT MERGE (a throw in the merge): HELD AGAIN — nothing written over the list, memory as it was, read again on its
  // ladder. RED: a catch that does not take the hold again — the next write covers the list with memory alone
  const THROWS = anchored(SRC10, '  function mergeQueues(base, incoming) {\n    let n = 0;\n', "  function mergeQueues(base, incoming) {\n    throw new Error('a planted merge failure');\n", 'merge-throws');
  const runM = async (src, name) => {
    const { D, F } = heldStart(M.load('src/server/conversation-deliver.js', src, name));
    D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'taken while held' });
    const lifted = await D.stashReadAgain();
    D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'after the failed lift' });
    return { lifted, held: !!D.stashHeld(), untouched: fs.readFileSync(F, 'utf8') === BYTES, mem: D.stashPeek(CC, { memory: true }).length };
  };
  const g = await runM(THROWS, 'merge-throws');
  ok(g.held && g.untouched && g.mem === 2, 'the lift whose merge throws: HELD AGAIN — the list\'s bytes as they were after another accept, memory\'s two entries kept', g);
  const r = await runM(anchored(THROWS, "      try { stashHold.start({ state: 'unreadable', error: { code: 'lift-merge-failed' } }); } catch (e2) { log('[deliver] the stash could not be held again:', e2 && e2.message); }\n", '', 'merge-throws-no-rehold'), 'merge-throws-no-rehold');
  ok(!r.held && !r.untouched, 'RED: a catch that does not hold again — the next write covers the list (its entries gone)', r);
}
{
  // (e) THE SOURCE PINS moved here from the heavy strip suite (r3919): the boot order, the stash's ONE start read, the facade's stop
  const sj = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const iDeliver = sj.indexOf("const deliver = require('./src/server/conversation-deliver.js').create("), iView = sj.indexOf("const stashView = require('./src/server/stash-handover.js').create("), iListen = sj.indexOf('hub.listen(PORT, HOST'), iRestore = sj.indexOf('restoreSessions();', iListen);
  ok(iDeliver > 0 && iView > iDeliver && iListen > iView && iRestore > iListen, 'THE BOOT ORDER: the ladder (its stash read synchronously at create), then the hand-over view, both before hub.listen; restoreSessions inside the listen callback', { iDeliver, iView, iListen, iRestore });
  ok(/let read0; try \{ read0 = \{ text: fs\.readFileSync\(stashFile, 'utf-8'\) \}; \} catch \(error\) \{ read0 = \{ error \}; \}/.test(SRC10), 'THE ONE START READ: the stash file read synchronously at create, its answer through store-read (never a JSON.parse that reads a failure as empty)');
  ok(/claimStash, claimedCount, restoreStash, registerFrameRestorer, restoreFrame, releasedAtBoot, flush: flushAtStop,/.test(SRC10), 'THE FACADE\'s STOP: `flush` is flushAtStop (the stop counts what memory holds unhanded while held)');
}
{
  // (f) THE CENSUS OF CALLERS (r3919): every call of the stash's accept (`stashFor(`) and of its peek (`stashPeek(`) in src and server.js has
  // a ROW — what it does with «taken, not on disk» and with a refused peek. A caller born without a row is RED until it is judged.
  // ITS REACH (r3988 should): it counts the TEXT of a call, per file — a caller that reaches the accept through a wrapper (end-proposals'
  // tellText, artifact-registry's note, a `deliver['stashFor']` spelling) is counted where the wrapper calls, not where it is called: a
  // mistake-guard over the doors, never a proof of every road
  const CALLERS = {
    // file: { accept: n, peek: n, plainPeek: n — the peeks that DECIDE from silence (refused while held, decide nothing) }
    'src/agent-routes.js': { accept: 1 },                 // says it: «queued in memory only — taken, not on disk …» to the sender
    'src/server/apps-engine.js': { accept: 1 },           // says it: the journal; the outcome waits in memory
    'src/server/artifact-registry.js': { accept: 1 },     // ignores it, rightly: a stored:false that is not queued:false is told
    'src/server/browser-handback.js': { accept: 4, peek: 1 },   // 177 / 418 say it (durable:false, why); 203 the journal; 480 told 'stashed' (true: it waits in memory); 407 peeks MEMORY (a hit is evidence)
    'src/server/channel-api-cards.js': { accept: 1 },     // 82 marks the receipt «not on disk» (r3919); r3988: its clearer asks the stash's own word (stashOnDisk), no peek
    'src/server/channels-engine.js': { accept: 6, peek: 1 },    // 6613 / 7126 / 8849 ignore it rightly (notes; memory holds them); 9145 / 9410 / 9853 read it right — not durable: the kept rows stay for a restart (errs toward again, never lost); 6606 peeks MEMORY for the digest's caps
    'src/server/channels-outbound.js': { accept: 1, peek: 1, plainPeek: 1 },   // 2413 the receipt's mark in its own field (r3919 must 1); 1516 the reconcile: a refused peek decides nothing
    'src/server/channels-stretch.js': { accept: 1, peek: 1 },      // B-7169: the free line «n earlier messages were brought» — ignores it rightly (a note; memory holds it, and the messages stand in the log and in the unread count); its peek reads MEMORY for the one entry it renews and for the list's room
    'src/server/connection-engine.js': { accept: 1 },     // row B-2565 U5, the wake after a connection's approval: stored, or «taken» / «kept» in memory — the waiter stays out (r11274 (g): never delivered twice), the memory-only case said in the journal; a plain refusal puts the waiter back
    'src/server/conversation-deliver.js': { accept: 5 },  // the ladder's own (a paced-out fall, the park's fall, a held-back hand-back; B-ef83 unit 1: the senders of a wake the gate could not judge told it waits; r18753: the sender of a jump of which nobody can say whether it ran, told in its own stash — memory holds it, a throw is said in the journal): its journal counts them
    'src/server/design-engine.js': { accept: 1 },         // says it: stored:false + why to the comment's sender
    'src/server/doc-engine.js': { accept: 1 },            // says it: stored:false to the doc's comment
    'src/server/end-proposals.js': { accept: 1 },         // TAKEN is told (r3919 must 2) — said in the journal
    'src/server/mounts-plugins-wiring.js': { accept: 1 }, // teamSays ignores it, rightly: what stopped with a member's hold (its words wait in memory for the end of that hold), and what a member is told of its place; the team's record holds the fact itself
    'src/server/team-room-watch.js': { peek: 1 },         // is the line for a team\'s lead still unread: MEMORY (a miss says it once more, or no more)
    'src/server/team-tasks.js': { accept: 2, peek: 1 },   // that the person wants a task no more, for one that rests: read with its next turn; a refusal is said in the answer of that press. What lies with nobody, for whoever is to give it out now: a refusal is tried again at the next look. And              // is the line for whoever judges still unread: MEMORY (a miss begins no turn, and the line is read with the next one)
    'src/server/stash-handover.js': { accept: 2, peek: 1, plainPeek: 1 },   // the refresh note (refreshLive): taken counted and SAID, the older note goes at the lift; the kept frame of a hand-over the held memory cannot see (restoreHandedOver, lines 835 + 886): its accept's throw is TOLD to its caller (it answers 0, the consumer stashes the frame as itself), its «taken» ignored rightly (the frame waits in memory as itself, judged at the lift); its twin check's plain peek decides nothing from a refusal (refused, the frame is kept again — the lift's «already restored» branch takes the copy out)
    'src/server/stdout/acp-events.js': { accept: 1 },     // a frame handed back, stashed as itself: memory holds it — ignores it rightly
    'src/server/stdout/codex-events.js': { accept: 1 },   // the same, codex
    'src/server/stdout/claude-stream-json.js': { accept: 1 },   // B-60a0 U3: the same — a chat wrapper's jump handed back with no ladder entry of its own, stashed as itself
    'src/server/vault-paste-door.js': { accept: 2 },      // 143 says it (the journal), told; 504 told (it waits in memory)
    'src/server/resume-line.js': { accept: 1 },           // 主开发 r16921, a resume that ended without a start, told to its asker: «in memory only» is said in the journal with its why; nothing is asked again
    'src/server/team-questions.js': { accept: 1 },        // row B-5418: how a member's question ended, told to its lead: «in memory only» is said in the journal with its why; the question and its answer stand in For you
    'src/server/team-asks.js': { accept: 1 },             // row B-5418: the person's answer to a team's ask, told to whoever asked: «in memory only» is said in the journal with its why; the answer itself stands in the team's record
    'src/server/window-request.js': { accept: 1 },        // says it: durable:false + why
    'src/server/window-live-wiring.js': { accept: 1 },    // B-47aa U1: the window fill's one sentence — «queued in memory only» said in the journal with its why
  };
  const strip = (t) => t.split('\n').map((l) => (/^\s*(\*|\/\/)/.test(l) ? '' : l.replace(/\s\/\/.*$/, ''))).join('\n');
  const countIn = (t) => ({ accept: (strip(t).match(/\bstashFor\s*(?:\?\.)?\(/g) || []).length - (strip(t).match(/function stashFor\s*\(/g) || []).length,
    peek: (strip(t).match(/\bstashPeek\s*(?:\?\.)?\(/g) || []).length - (strip(t).match(/function stashPeek\s*\(/g) || []).length,
    memoryPeek: (strip(t).match(/\bstashPeek\s*(?:\?\.)?\([^()]*\{\s*memory:\s*true\s*\}\s*\)/g) || []).length });
  const walk = (dir, out = []) => { for (const n of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, n.name); if (n.isDirectory()) walk(f, out); else if (/\.(c|m)?js$/.test(n.name)) out.push(f); } return out; };
  const census = (texts) => {
    const bad = [];
    for (const [rel, t] of texts) {
      const c = countIn(t), row = CALLERS[rel] || null;
      if (!c.accept && !c.peek) { if (row) bad.push(`${rel}: a row with no caller left`); continue; }
      if (!row) { bad.push(`${rel}: ${c.accept} accept / ${c.peek} peek call(s) and no row — judge each: what it does with «taken, not on disk», and with a refused peek`); continue; }
      if (c.accept !== (row.accept || 0) || c.peek !== (row.peek || 0)) bad.push(`${rel}: ${c.accept} accept / ${c.peek} peek, its row says ${row.accept || 0} / ${row.peek || 0}`);
      else if (c.peek - c.memoryPeek !== (row.plainPeek || 0)) bad.push(`${rel}: ${c.peek - c.memoryPeek} plain peek(s) that decide from silence, its row says ${row.plainPeek || 0}`);
    }
    for (const rel of Object.keys(CALLERS)) if (!texts.has(rel)) bad.push(`${rel}: a row for a file that is gone`);
    return bad;
  };
  const texts = new Map();
  for (const f of [...walk(path.join(REPO, 'src')), path.join(REPO, 'server.js')]) { const t = fs.readFileSync(f, 'utf8'); if (/\bstash(For|Peek)\b/.test(t)) texts.set(path.relative(REPO, f).split(path.sep).join('/'), t); }
  const bad = census(texts);
  const n = Object.values(CALLERS).reduce((a, r) => a + (r.accept || 0) + (r.peek || 0), 0);
  ok(bad.length === 0 && n === 47, `THE CENSUS: ${n} calls of the accept and the peek in ${Object.keys(CALLERS).length} files, each with its row (40 accepts — a team's word to a member; + a task that the person wants no more; + one that nobody has, for whoever gives it out now; B-5418: + how a member's question ended, + a team's answered ask; r18753: + the sender of a jump of unknown fate; r16921: + a resume that did not start; B-7169: + a catch-up's earlier messages; B-47aa U1: + the window fill's sentence; B-2565 U5: + the connection's wake; B-60a0 U3: + the claude reader's re-stash of a jump handed back; 6 peeks — four of memory, two plain that decide nothing from a refusal)`, bad);
  const planted = new Map(texts); planted.set('src/server/a-new-producer.js', "deliver.stashFor(cid, { text: 'x' });");
  const planted2 = new Map(texts); planted2.set('src/server/channels-engine.js', texts.get('src/server/channels-engine.js').replace('deliver.stashPeek(cid, { memory: true })', 'deliver.stashPeek(cid)'));   // stale-pins: kept — the RED puts the plain peek back
  ok(census(planted).some((b) => /a-new-producer\.js: 1 accept/.test(b)) && census(planted2).some((b) => /channels-engine\.js: 1 plain peek/.test(b)), 'RED: a caller born without a row, and a memory peek turned into a plain one, are each named');
}
{
  // (g) r3988 (A) THE STASH's OWN WORD: an entry with a ref is IN THE FILE only after a write that LANDED holding it (stashOnDisk); a lift whose
  // write FAILS says no, and tells no landing listener; the next write that lands says yes and tells them ONCE.
  // RED: a write path that notes a FAILED write as landed — the word says «in the file» over memory
  const runW = async (Mod) => {
    const { D, F } = heldStart(Mod);
    let lands = 0; D.onStashLanded(() => { lands++; });
    D.stashFor(CC, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'a receipt taken while held', ref: 'p-9' });
    const whileHeld = D.stashOnDisk(CC, 'p-9');
    STAND.failOn('msg-stash.json', true);   // U3b: the lift's write refused on the list's writer thread (EIO, placed)
    try { await D.stashReadAgain(); } finally { STAND.failOn('msg-stash.json', false); }
    const afterFailed = { onDisk: D.stashOnDisk(CC, 'p-9'), lands, inFile: ((readJson(F) || {})[CC] || []).some((e) => e && e.ref === 'p-9') };
    const tick = () => new Promise((r) => setImmediate(r));   // r4023 (D)(i): the landing is told on the loop's NEXT turn, never inside the write
    D.flush(); const insideTheWrite = lands; await tick();
    const afterLanded = { onDisk: D.stashOnDisk(CC, 'p-9'), lands, insideTheWrite, inFile: ((readJson(F) || {})[CC] || []).some((e) => e && e.ref === 'p-9') };
    D.flush(); await tick();
    return { whileHeld, afterFailed, afterLanded, landsAfterSecond: lands };
  };
  const g = await runW(CD);
  ok(g.whileHeld === false && g.afterFailed.onDisk === false && g.afterFailed.lands === 0 && !g.afterFailed.inFile && g.afterLanded.onDisk === true && g.afterLanded.insideTheWrite === 0 && g.afterLanded.lands === 1 && g.afterLanded.inFile && g.landsAfterSecond === 1, 'THE STASH\'s WORD: taken while held — not in the file; the lift\'s write FAILS — still not (no landing told); the next write LANDS — in the file, the landing told ONCE on the next turn (never inside the write; not again for a write after it)', g);
  const r = await runW(M.load('src/server/conversation-deliver.js', anchored(SRC10, "    landingOwed = true;\n    if (err && err.code === 'EDROPPED') return;", "    if (madeRefs) onDiskRefs = madeRefs; noteLanded();\n    landingOwed = true;\n    if (err && err.code === 'EDROPPED') return;", 'failed-write-noted-as-landed'), 'failed-write-noted-as-landed'));
  ok(r.afterFailed.onDisk === true && !r.afterFailed.inFile, 'RED: a failed write noted as landed — the word says «in the file» over an entry in memory only', r);
}
{
  // (h) r3988 (A) ONE CLEARER, A CENSUS PIN: the mark leaves a record in exactly the two clearers (the Outbox's reconcile, the API cards'), and
  // each asks the stash's own word; no other line in src deletes the mark or writes it false. RED: a third clearer planted
  // r4023 (small): A PIN GUARDS A MISTAKE AND PROVES NOTHING — it reads text (a delete spelled another way, or through a helper, passes it); the
  // legs of the outbox and API cards suites are the proof of the clearers' behaviour
  const walk2 = (dir, out = []) => { for (const n of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, n.name); if (n.isDirectory()) walk2(f, out); else if (/\.(c|m)?js$/.test(n.name)) out.push(f); } return out; };
  const clearersOf = (texts) => {
    const found = {};
    for (const [rel, t] of texts) {
      const dels = (t.match(/delete\s+[\w.$\[\]'"]*\.notOnDisk\b/g) || []).length, falses = (t.match(/(?:\.notOnDisk\s*=\s*false|\bnotOnDisk\s*:\s*false)\b/g) || []).length;   // the MARK written false (a property), never a local of that name
      if (dels || falses) found[rel] = { dels, falses, asks: /\bstashOnDisk\s*\(/.test(t) };
    }
    return found;
  };
  const texts2 = new Map();
  for (const f of [...walk2(path.join(REPO, 'src')), path.join(REPO, 'server.js')]) { const t = fs.readFileSync(f, 'utf8'); if (/notOnDisk/.test(t)) texts2.set(path.relative(REPO, f).split(path.sep).join('/'), t); }
  const c = clearersOf(texts2);
  const want = ['src/server/channel-api-cards.js', 'src/server/channels-outbound.js'];
  const okSet = JSON.stringify(Object.keys(c).sort()) === JSON.stringify(want) && want.every((k) => c[k].dels === 1 && c[k].falses === 0 && c[k].asks);
  ok(okSet, `ONE CLEARER: the mark is deleted in exactly ${want.length} places (${want.join(', ')}), once each, each asking the stash's own word (stashOnDisk) — no line writes it false`, c);
  const planted = new Map(texts2); planted.set('src/server/a-third-clearer.js', 'if (rec.receiptDelivery) delete rec.receiptDelivery.notOnDisk;');
  const pc = clearersOf(planted);
  ok(!!pc['src/server/a-third-clearer.js'] && !pc['src/server/a-third-clearer.js'].asks && Object.keys(pc).length === 3, 'RED: a third clearer (one that does not ask the stash) is named', pc['src/server/a-third-clearer.js']);
}
console.log('§11 主开发 r5164 (2), a silence of the release: the start\'s release of a dead process\'s claims whose write FAILS is said by name (was an empty catch)');
{
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const CLAIMED = JSON.stringify({ [CA]: [{ source: 'agent', kind: 'peer', fromName: 'Ada', text: 'a message a dead process was handing over', ts: 1, ho: 'h-dead' }] });
  const releaseRun = (Mod) => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, CLAIMED);
    const logs = [];
    // the plant: the start's write of msg-stash.json refused (EIO) on its writer thread (U3b); what that thread APPLIED is its WITNESS (r5135 law 1)
    STAND.clearApplied('msg-stash.json'); STAND.failOn('msg-stash.json', true);
    let D = null; try { D = Mod.create(deps(dir, { log: (...a) => logs.push(a.join(' ')) })); } finally { STAND.failOn('msg-stash.json', false); }
    const refused = STAND.applied('msg-stash.json').filter((x) => x === 'fail').length;
    const h = D.stashHealth();
    return { refused, said: logs.some((l) => /the release of the earlier hand-over claims of 1 conversation could not be saved to disk/.test(l)), durable: h.durable, kept: fs.readFileSync(F, 'utf8') === CLAIMED, waits: D.stashCount ? D.stashCount(CA) : null };
  };
  const r = releaseRun(CD);
  if (!(r.refused >= 1)) console.log(`  SKIP §11: the placed refusal was never read (${JSON.stringify(r)})`);
  else ok(r.said && r.durable === false && r.kept, '§11 the release\'s failed write is said BY NAME, the stash\'s health says «not durable», the file keeps the claims (the next start releases them again)', r);
  const rx = releaseRun(M.load('src/server/conversation-deliver.js', anchored(SRC, '    log(`[deliver] the release of the earlier hand-over claims of ${releasedAtBoot.length} conversation${releasedAtBoot.length === 1 ? \'\' : \'s\'} could not be saved to disk (${(lastWriteError && lastWriteError.code) || \'not landed yet\'}) — the entries wait again in memory; the file still holds the claims, so the next start releases them again; the store writer writes it again by itself`);', '    { lastWriteError = null; landingOwed = false; }', 'the release\'s empty catch'), 'empty-catch'));
  if (!(rx.refused >= 1)) console.log(`  SKIP §11 RED: the placed refusal was never read (${JSON.stringify(rx)})`);
  else ok(!rx.said && rx.durable === true, '§11 RED CONTROL (the release\'s empty catch): nothing said, the health reads «durable» over a write that failed', rx);
}

console.log('§12 主开发 r5164 (2), a silence of the release: the stash\'s health while the list is HELD says «not durable» (it read only the last write\'s error)');
{
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const healthRun = (Mod) => { const { D, seen } = heldStart(Mod); const h0 = D.stashHealth(); D.stashFor(CC, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 'kept in memory while held' }); return { seen, held: !!D.stashHeld(), h0, h1: D.stashHealth() }; };
  const h = healthRun(CD);
  if (!(h.seen === 1 && h.held)) console.log(`  SKIP §12: the placed read refusal never held the list (${JSON.stringify(h)})`);
  else ok(h.h0.durable === false && h.h0.held === true && h.h1.durable === false && /could not be read/.test(h.h1.error || ''), '§12 HELD: the health reads «not durable» (held, its words) at the start and after an entry is kept in memory', h);
  const OLD = '  const stashHealth = () => ({ durable: !lastWriteError, error: lastWriteError ? lastWriteError.message : null, since: lastWriteError ? lastWriteError.at : null });\n';   // stale-pins: kept (the release's text — this red control's own)
  const i0 = SRC.indexOf('  const stashHealth = () => {'), i1 = SRC.indexOf('\n', i0) + 1;
  const hx = healthRun(M.load('src/server/conversation-deliver.js', anchored(SRC, SRC.slice(i0, i1), OLD, 'the release\'s health: the last error only'), 'health-old'));
  if (!(hx.seen === 1 && hx.held)) console.log(`  SKIP §12 RED: the placed read refusal never held the list (${JSON.stringify(hx)})`);
  else ok(hx.h1.durable === true, '§12 RED CONTROL (the release\'s health): «durable» while nothing is written', hx);
}

console.log('§13 主开发 r5164 (2): the hand-back whose note the stash REFUSES (a failed write, the list readable) — the real road answers stash_refused, and the page\'s words say a hand-back with its warning, no path');
{
  const TT = require(path.join(REPO, 'src/browser-tabs.js'));
  const refusedRun = async () => {
    const dir = mk(), F = path.join(dir, 'msg-stash.json'); fs.writeFileSync(F, BYTES);
    const D = CD.create(deps(dir));
    const sess = { name: 'Agent One', backend: 'claude', backendSessionId: CC, claudeSessionId: CC, mode: 'chat' };
    const keeper = { continueState: async () => ({ ok: true, tabs: [{ url: 'https://example.test/a', title: 'A' }], currentIndex: 0, tookOver: true, own: false, rerun: null, userActs: [] }) };
    const hb = require(path.join(REPO, 'src/server/browser-handback.js')).create({ keeper, deliver: D, activeSessions: new Map([['s1', sess]]), emitCard: () => true, notice: () => { }, log: { log() { }, warn() { } } });
    // the plant: the stash's write refused (EIO) on its writer thread while the list reads (U3b) — a ref'd entry's write that fails is taken
    // back with a throw; what that thread APPLIED is its WITNESS
    STAND.clearApplied('msg-stash.json'); STAND.failOn('msg-stash.json', true);
    let v; try { v = await hb.continueFor({ sessionId: 's1', note: 'pick the blue one' }); } finally { STAND.failOn('msg-stash.json', false); }
    const refused = STAND.applied('msg-stash.json').filter((x) => x === 'fail').length;
    const routed = v && v.ok ? v : { error: String((v && (v.error || v.code)) || ''), code: v && v.code, handles: [] };   // src/routes/browser.js failVerdict's shape
    const w = TT.handBackAnswerWords(routed);
    return { refused, code: v && v.code, errorNamesFile: /msg-stash\.json/.test(String(v && v.error)), handedBack: w.handedBack, warn: w.warn, words: w.text, noPath: !/msg-stash|\.json|EIO/.test(w.text) };
  };
  const g = await refusedRun();
  if (!(g.refused >= 1)) console.log(`  SKIP §13: the placed refusal was never read (${JSON.stringify(g)})`);
  else ok(g.code === 'stash_refused' && g.handedBack && g.warn && /could not be queued/.test(g.words) && g.noPath, `§13 the real road: a refused stash write answers stash_refused (its error names the file: ${g.errorNamesFile}) — the page's words say HANDED BACK with a warning that the note was not queued, no path`, g);
}

console.log('§13b 主开发 r5235 (MUST): the hand-back refused BEFORE any act (the conversation has no id yet — the takeover NOT ended) — the real road answers its own code, and the page\'s words say NOT handed back');
{
  const TT = require(path.join(REPO, 'src/browser-tabs.js'));
  const HBSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-handback.js'), 'utf8');
  const earlyRun = async (HBm) => {
    const dir = mk(); const D = CD.create(deps(dir));
    const sess = { name: 'Agent Fresh', backend: 'claude', mode: 'chat' };   // its first reply has not come back: no conversation id
    let asked = 0;   // the WITNESS: the keeper's continueState (the act) is never reached on this road
    const keeper = { continueState: async () => { asked++; return { ok: true, tabs: [], currentIndex: 0, tookOver: true, own: false, rerun: null, userActs: [] }; } };
    const hb = HBm.create({ keeper, deliver: D, activeSessions: new Map([['s1', sess]]), emitCard: () => true, notice: () => { }, log: { log() { }, warn() { } } });
    const v = await hb.continueFor({ sessionId: 's1', note: 'a note before the first reply' });
    const routed = v && v.ok ? v : { error: String((v && (v.error || v.code)) || ''), code: v && v.code, handles: [] };   // src/routes/browser.js failVerdict's shape
    const w = TT.handBackAnswerWords(routed);
    return { asked, code: v && v.code, handedBack: w.handedBack, words: w.text };
  };
  const e = await earlyRun(require(path.join(REPO, 'src/server/browser-handback.js')));
  if (!(e.code && e.asked === 0)) console.log(`  SKIP §13b: the early road was not the one taken (${JSON.stringify(e)})`);
  else ok(e.code === 'no_conversation_id' && e.handedBack === false && /^Not handed back — this conversation has no id yet/.test(e.words), '§13b the refusal BEFORE any act answers no_conversation_id (the takeover not ended: the keeper never asked) — the page\'s words: NOT handed back, hand it back after the agent has answered once', e);
  const ex = await earlyRun(M.load('src/server/browser-handback.js', anchored(HBSRC, "code: !cid ? 'no_conversation_id' : 'unavailable', error: !cid ?", "code: 'stash_refused', error: !cid ?", 'the early refusal under the after-the-act code'), 'early-stash-refused'));   // stale-pins: kept (2e3d064a1's early code — this red control's own)
  if (!(ex.code && ex.asked === 0)) console.log(`  SKIP §13b RED: the early road was not the one taken (${JSON.stringify(ex)})`);
  else ok(ex.handedBack === true, '§13b RED CONTROL (2e3d064a1: the early refusal answered stash_refused): the page would say «handed back» while the takeover is still on', ex);
}

console.log('§14 主开发 r5176 (4) on the REAL stash: a person\'s decision whose receipt is taken while the list is HELD — its card says «not on disk yet», and the stash\'s LIFT clears it');
{
  const E = require(path.join(REPO, 'src/server/apps-engine.js'));
  const STUB = require(path.join(REPO, 'scripts/fixtures/apps-stub.cjs'));
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/apps-engine.js'), 'utf8');
  const quiet = { log() { }, warn() { }, error() { } };
  const S1 = { agentToken: 'vsst_s1', claudeSessionId: CC, name: 'Session One', backend: 'claude' }, sessions = new Map([['w1', S1]]), keyOf = (x) => `claude:${x.claudeSessionId}`;
  const tick = () => new Promise((r) => setImmediate(r));
  const realRun = async (Eng) => {
    const { D, seen } = heldStart();   // the plant: the start's one read of msg-stash.json refused (EIO) ⇒ HELD; `seen` its WITNESS
    const heldBefore = !!D.stashHeld();
    const d = mk(); const userTodos = new UserTodoManager({ dataDir: d, onChange: () => { }, expirySweepMs: 0 });
    const eng = Eng.create({ access: STUB.create({ log: quiet, delayMs: 5 }), userTodos, deliver: D, activeSessions: () => sessions, sessionStatusKey: keyOf, broadcast: () => { }, dataDir: d, log: quiet });
    const p = await eng.propose({ request: { kind: 'apt', packages: ['hello'] }, by: { kind: 'agent', sessionId: 'w1', conversation: CC, name: S1.name, sessionKey: keyOf(S1) } });
    const todoId = eng.get(p.id).todoId, card = () => { const it = userTodos.get(todoId); return it && it.card ? (it.card.receipt || null) : 'no-card'; };
    eng.reject(p.id);
    const after = card();
    const lifted = await D.stashReadAgain(); await tick(); await tick();
    return { seen, heldBefore, after, lifted, onDisk: D.stashOnDisk(CC, p.id), cleared: card() };
  };
  const r = await realRun(E);
  if (!(r.seen === 1 && r.heldBefore)) console.log(`  SKIP §14: the placed read refusal never held the list (${JSON.stringify(r)})`);
  else ok(r.after === 'not-on-disk' && r.lifted && r.onDisk && r.cleared === null, '§14 the REAL stash held: the decision\'s card says «not on disk yet»; at the LIFT the receipt lands (the stash\'s own word) and the card stops saying it', r);
  const rx = await realRun(M.load('src/server/apps-engine.js', anchored(ESRC, "    try { if (typeof deliver.onStashLift === 'function') deliver.onStashLift(onDiskNow); } catch { /* no lift word */ }\n", '', 'the lift not listened to'), 'apps-no-lift'));
  if (!(rx.seen === 1 && rx.heldBefore)) console.log(`  SKIP §14 RED: the placed read refusal never held the list (${JSON.stringify(rx)})`);
  else ok(rx.after === 'not-on-disk' && rx.onDisk && rx.cleared === 'not-on-disk', '§14 RED CONTROL (the lift not listened to — the commit\'s first form): the receipt is on disk, the card still says it is not', rx);
}

console.log('§15 主开发 r5319 (1) on the REAL stash: a proposal\'s receipts share ONE ref — an OLDER receipt of it on disk is not the newer one the card\'s mark is about: the stash\'s word is asked with THIS receipt\'s words');
{
  const E = require(path.join(REPO, 'src/server/apps-engine.js'));
  const STUB = require(path.join(REPO, 'scripts/fixtures/apps-stub.cjs'));
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/apps-engine.js'), 'utf8');
  const quiet = { log() { }, warn() { }, error() { } };
  const S1 = { agentToken: 'vsst_s1', claudeSessionId: CC, name: 'Session One', backend: 'claude' }, sessions = new Map([['w1', S1]]), keyOf = (x) => `claude:${x.claudeSessionId}`;
  const tick = () => new Promise((r) => setImmediate(r));
  const OLDER = 'Your proposal — an OLDER receipt of it (a failed run, before its Try again)';
  const threeRuns = async (Eng) => {
    const dir = mk(), d = mk(), F = path.join(dir, 'msg-stash.json');
    const userTodos = new UserTodoManager({ dataDir: d, onChange: () => { }, expirySweepMs: 0 });
    const engOver = (D) => Eng.create({ access: STUB.create({ log: quiet, delayMs: 5 }), userTodos, deliver: D, activeSessions: () => sessions, sessionStatusKey: keyOf, broadcast: () => { }, dataDir: d, log: quiet });
    // run 1 (the list reads): the proposal, and an OLDER receipt of it that LANDS — the plant
    const D1 = CD.create(deps(dir)); const e1 = engOver(D1);
    const p = await e1.propose({ request: { kind: 'apt', packages: ['hello'] }, by: { kind: 'agent', sessionId: 'w1', conversation: CC, name: S1.name, sessionKey: keyOf(S1) } });
    const st1 = D1.stashFor(CC, { source: 'agent', kind: 'notification', fromName: 'Desktop apps', ref: p.id, text: OLDER });
    const plantInFile = ((readJson(F) || {})[CC] || []).some((e) => e && e.ref === p.id && e.text === OLDER);
    // run 2 (the start's one read refused ⇒ HELD; `seen` its WITNESS): the person's decision — its receipt taken in memory only
    const { D: D2, seen } = heldStart(CD, dir, fs.readFileSync(F, 'utf8'));
    const heldBefore = !!D2.stashHeld();
    const e2 = engOver(D2); await tick(); await tick();
    const todoId = e2.get(p.id).todoId, card = () => { const it = userTodos.get(todoId); return it && it.card ? (it.card.receipt || null) : 'no-card'; };
    e2.reject(p.id);
    const after = card();
    // run 3 (the list reads; the newer receipt never landed — it went with run 2): the stash's own word, by ref and by words
    const D3 = CD.create(deps(dir));
    const refOnDisk = D3.stashOnDisk(CC, p.id), olderOnDisk = D3.stashOnDisk(CC, p.id, OLDER), otherWords = D3.stashOnDisk(CC, p.id, 'other words');
    engOver(D3); await tick(); await tick(); await tick();
    return { stored1: !!(st1 && st1.stored), plantInFile, seen, heldBefore, after, refOnDisk, olderOnDisk, otherWords, atStart: card() };
  };
  const r = await threeRuns(E);
  if (!(r.stored1 && r.plantInFile && r.seen === 1 && r.heldBefore && r.refOnDisk)) console.log(`  SKIP §15: the older receipt never landed, or the placed read refusal never held the list (${JSON.stringify(r)})`);
  else {
    ok(r.olderOnDisk === true && r.otherWords === false, '§15 the stash\'s word with words: the older receipt of the ref is on disk; other words of the same ref are not', r);
    ok(r.after === 'not-on-disk' && r.atStart === 'not-queued', '§15 the decision\'s receipt taken while HELD, lost with that run; at the next start an OLDER receipt of the same ref is on disk: the card says the agent was not told', r);
  }
  const rx = await threeRuns(M.load('src/server/apps-engine.js', anchored(ESRC, 'landedFor(filedAs(p), p.id, told)', 'landedFor(filedAs(p), p.id)', 'the start judged by the ref alone'), 'apps-ref-alone'));
  if (!(rx.stored1 && rx.plantInFile && rx.seen === 1 && rx.heldBefore && rx.refOnDisk)) console.log(`  SKIP §15 RED: the older receipt never landed, or the placed read refusal never held the list (${JSON.stringify(rx)})`);
  else ok(rx.after === 'not-on-disk' && rx.atStart === null, '§15 RED CONTROL (the start judged by the ref alone — 09a71cb6c): the older receipt on disk clears the mark of the newer one that was lost', rx);
}

// THE LEFTOVER UNIT (主开发 r10175 (4) / r10645 THE MUST), THE ADVERT WORD: «typed turns only» is said ONLY ON WHAT IS KNOWN — caps that STATE
// `peerAsk: false`. The release 2.369.439's wrappers make the peer ask and carry no word; a wrapper from before B-ea39 writes the very same
// caps (the release's agy literal is byte for byte its parent's): the hub cannot tell them apart, so neither is told «typed only»
{
  const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
  const BUF = path.join(mk(), 'session-buffers'); fs.mkdirSync(BUF, { recursive: true });
  // r10701: THE CAPS FROM THE WRAPPERS' OWN BYTES — today's (data/bin) and the release 660648051's (by git, as the tree's other legs read a
  // release), each wrapper its own: the caps literal of its meta, evaluated with its verb list named
  const capsOfSrc = (src) => { const m = String(src || '').match(/\n  caps: (\{[^\n]*\}),\n/); return m ? new Function('QUEUE_VERBS', 'ACP_QUEUE_VERBS', 'JUMP_LEVELS_SERVED', 'WAITS', `return (${m[1]});`)(['remove', 'steer'], ['remove'], ['gap', 'now', 'kill'], { modeFrom: 'next-turn' }) : null; };   // B-60a0 U2: + the jump's levels
  const relSrc = (f) => { try { return require('node:child_process').execFileSync('git', ['show', '660648051:' + f], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { return ''; } };
  const NOW_AGY = capsOfSrc(fs.readFileSync(path.join(REPO, 'data/bin/agy-wrapper.js'), 'utf8')), NOW_ACP = capsOfSrc(fs.readFileSync(path.join(REPO, 'data/bin/acp-wrapper.js'), 'utf8'));
  const REL_AGY = capsOfSrc(relSrc('data/bin/agy-wrapper.js')), REL_ACP = capsOfSrc(relSrc('data/bin/acp-wrapper.js'));
  const side = (id, caps) => fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ caps, queue: [] }));
  const { peerAsk: _w, ...NOW_BARE } = NOW_AGY || {};
  side('w-new', NOW_AGY); side('w-stated', { ...NOW_BARE, peerAsk: false }); side('w-acp-stated', { ...NOW_ACP, peerAsk: false });
  if (REL_AGY) side('w-rel', REL_AGY); if (REL_ACP) side('w-rel-acp', REL_ACP);
  const read = (id) => WF.wrapperCaps(BUF, id, null);   // no socket: a missing file is never looked for in /proc
  const v = { neu: SH.typedOnlyOf(capsOf('antigravity'), read('w-new')), stated: SH.typedOnlyOf(capsOf('antigravity'), read('w-stated')), statedAcp: SH.typedOnlyOf(capsOf('opencode'), read('w-acp-stated')),
    hook: SH.typedOnlyOf(capsOf('claude'), read('w-stated')), unread: SH.typedOnlyOf(capsOf('antigravity'), read('w-none')), notHeld: SH.typedOnlyOf(capsOf('antigravity'), WF.heldWrapperCaps(BUF, 'w-stated')) };
  ok(!!NOW_AGY && !!NOW_ACP && NOW_AGY.peerAsk === true && NOW_ACP.peerAsk === true && v.neu === false && v.stated === true && v.statedAcp === true && v.hook === false && v.unread === false && v.notHeld === false
    && read('w-new').peerAsk === true && read('w-stated').peerAsk === false && read('w-none').peerAsk === null && WF.heldWrapperCaps(BUF, 'w-stated') === null,
    'r10645 THE MUST — A SENTENCE ON WHAT IS KNOWN (today\'s wrappers\' own bytes): the word that says the ask is not told «typed only»; only caps that STATE `peerAsk: false` are (agy\'s and acp\'s own caps each); a hook harness, an unread side file and a copy never held say nothing (R6: the held copy only)', v);
  if (!REL_AGY || !REL_ACP) console.log('  - SKIP r10645 the release\'s own side files: the release 660648051 is not in this clone (its history is not here)');   // said by name, never counted as a pass
  else {
    const rv = { agy: SH.typedOnlyOf(capsOf('antigravity'), read('w-rel')), acp: SH.typedOnlyOf(capsOf('opencode'), read('w-rel-acp')) };
    ok(rv.agy === false && rv.acp === false && read('w-rel').peerAsk === null && read('w-rel-acp').peerAsk === null && !('peerAsk' in REL_AGY) && !('peerAsk' in REL_ACP) && REL_ACP.peerMessage === false,
      'r10645 THE MUST — the release 660648051\'s OWN side files (each wrapper\'s caps read from its bytes there, by git: no word) are NOT told «typed only», on agy nor acp — those wrappers make the peer ask', rv);
  }
  const shsrc = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8');
  const law = "  return !!row && row.contextAsk === 'wrapper' && !!wc && wc.reason === 'ok' && !!wc.frameFile && wc.peerAsk === false;\n";
  const SHR = M.load('src/server/stash-handover.js', anchored(shsrc, law, "  return !!row && row.contextAsk === 'wrapper' && !!wc && wc.reason !== 'no-sidecar' && !!wc.frameFile && !wc.peerAsk;\n", 'r10645 the stated word'), 'missing-word-as-cannot');
  if (REL_AGY && REL_ACP) ok(SHR.typedOnlyOf(capsOf('antigravity'), read('w-rel')) === true && SHR.typedOnlyOf(capsOf('opencode'), read('w-rel-acp')) === true,
    'RED CONTROL (6e47fec58\'s verdict — a missing word read as «cannot»): the release\'s own wrappers (their bytes, by git), which make the peer ask, are told «typed only» — false on every such conversation until it restarts');
  const tw = (x, q) => (q ? x.replace(/\{(\w+)\}/g, (_, k) => q[k]) : x);
  const sum = (typedOnly) => ({ count: 2, items: [{ kind: 'peer', n: 2, from: ['Agent Two'] }], ...(typedOnly ? { typedOnly: true } : {}) });
  const wOld = S.stashSummaryWords(sum(true), tw, { reachable: true }), wNew = S.stashSummaryWords(sum(false), tw, { reachable: true }), wNone = S.stashSummaryWords(sum(true), tw, { reachable: false });
  ok(/^2 notices are waiting for this agent’s next typed turn/.test(wOld.head) && /this conversation’s notices ride typed turns only, until its next start/.test(wOld.held || '') && wOld.button === 'Hand over now' && /^2 notices are waiting for this agent’s next turn$/.test(wNew.head) && !/typed/.test(wNew.held || '') && wNone.noButton === 'they ride its next typed turn',
    'r10175 (4) THE STRIP\'s SENTENCE (on a stated word): its notices ride TYPED turns until its next start, «Hand over now» kept; any other conversation, the next turn, as before; with no hand-over, «they ride its next typed turn»', { old: wOld, neu: wNew, none: wNone.noButton });
  const ssrc = fs.readFileSync(path.join(REPO, 'src/stash-summary.js'), 'utf8');
  const cut = "    : summary.typedOnly ? (n === 1 ? t('1 notice is waiting for this agent’s next typed turn') : t('{n} notices are waiting for this agent’s next typed turn', { n }))   // r10175 (4)\n";
  const SM = mutantCopies('msg-stash-held-advert', REPO).load('src/stash-summary.js', anchored(ssrc, cut, '', 'r10175 typed head'), 'no-typed-head');
  const wRed = SM.stashSummaryWords(sum(true), tw, { reachable: true });
  ok(/next turn$/.test(wRed.head) && !/typed turn/.test(wRed.head), 'RED CONTROL (the release\'s head): a conversation whose wrapper states no peer ask is told «next turn» — untrue: a turn it did not get typed carries nothing', wRed.head);
  const agy = fs.readFileSync(path.join(REPO, 'data/bin/agy-wrapper.js'), 'utf8'), acp = fs.readFileSync(path.join(REPO, 'data/bin/acp-wrapper.js'), 'utf8');
  ok([agy, acp].every((s) => /\n  caps: \{ frameFile: true, peerMessage: (true|false), [^\n]*receipts: true, peerAsk: true(?:, jumpLevels: JUMP_LEVELS_SERVED)?, modeFrom: WAITS\.modeFrom \},\n/.test(s)), 'r10175 (4) THE ADVERT: both wrappers that make the peer ask (agy, acp) say so in their caps (`peerAsk: true`)');
  ok(/WF\.heldWrapperCaps\(buffersDir, s\._webuiId\)/.test(shsrc) && !/WF\.wrapperCaps\(/.test(shsrc.split('\n').filter((l) => !/^\s*(\*|\/\/)/.test(l)).join('\n')), 'r10645 R6: the verdict (asked at every list broadcast) reads the HELD copy only — no synchronous read of a side file on the loop');
}

// THE LEFTOVER UNIT (主开发 r10175 (3)): A DROP AT THE CAP IS A WAITING FACT — the 31st entry drops the oldest, and the conversation's fact
// (the agent's line: how many, from whom, the oldest's time, the cap; the person's count) is written with the queue and read back at a
// restart; the agent's line is staged under its turn's confirm and taken BY IDENTITY; the person's count leaves when the strip is opened
{
  const dir = mk(), F = path.join(dir, 'msg-stash.json');
  const D = CD.create(deps(dir));
  for (let i = 0; i < 31; i++) D.stashFor(CA, { source: 'agent', kind: 'peer', fromName: i === 0 ? 'Ada' : 'Bo', text: `m${i}`, ts: 1000 + i });
  D.flush();
  const f1 = D.droppedOf(CA), disk = readJson(F);
  ok(!!f1 && !!f1.agent && f1.agent.n === 1 && f1.agent.from.join() === 'Ada' && f1.agent.oldestTs === 1000 && f1.agent.cap === 30 && !!f1.person && f1.person.n === 1 && !!disk && !!disk.__dropped && !!disk.__dropped[CA] && disk.__dropped[CA].agent.n === 1 && (D.stashEntries(CA) || []).length === 30,
    'r10175 (3) THE DROP IS A FACT: the 31st entry drops the oldest (Ada\'s) — 1, from Ada, its time, the cap of 30, for the agent and for the person, written with the queue (30 kept)', { f1, disk: disk && disk.__dropped });
  const D2 = CD.create(deps(dir));
  ok(JSON.stringify(D2.droppedOf(CA)) === JSON.stringify(f1) && (D2.stashEntries(CA) || []).length === 30, 'r10175 (3): read back at a restart — the fact and the 30 entries kept', D2.droppedOf(CA));
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const staged = [], carry = { stage: (kind, apply) => staged.push({ kind, apply }) };
  const line = AR.dropLineFor(D2, CA, carry);
  ok(/^\(1 older message was dropped before reaching you — the list of what waits for this conversation keeps 30 entries; from Ada; the oldest at /.test(line) && staged.length === 1 && staged[0].kind === 'msg-dropped' && D2.droppedOf(CA).agent.n === 1,
    'r10175 (3) THE AGENT\'s LINE: how many, from whom, the cap, the oldest\'s time — staged as \'msg-dropped\'; nothing taken before its turn\'s confirm', { line, staged: staged.map((x) => x.kind) });
  D2.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Cy', text: 'm31', ts: 2000 });   // a second drop AFTER the line was composed
  staged[0].apply();   // its turn's confirm
  const f2 = D2.droppedOf(CA);
  ok(!!f2 && !!f2.agent && f2.agent.n === 1 && !!f2.person && f2.person.n === 2, 'r10175 (3) BY IDENTITY: the confirm takes exactly the count told (1) — the drop counted after it stays for the next line; the person\'s count (2) waits for the strip', f2);
  ok(D2.seenDropped(CA) === true && !D2.droppedOf(CA).person && D2.droppedOf(CA).agent.n === 1, 'r10175 (3) THE STRIP OPENED: the person\'s count leaves; the agent\'s untold line stays', D2.droppedOf(CA));
  // r10645 R5: THE DROP IS TOLD ONCE AND TRUE
  const l2 = AR.dropLineFor(D2, CA, { stage: () => { } });
  ok(l2 === '(1 older message was dropped before reaching you — the list of what waits for this conversation keeps 30 entries)', 'r10645 R5: the drop counted after a told line is said by its COUNT ALONE — its sender and time were never kept apart from the ones told', l2);
  const D6 = CD.create(deps(mk()));
  for (let i = 0; i < 31; i++) D6.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `t${i}`, ts: 1000 + i });
  const sA = [], sB = [], sC = [];
  AR.dropLineFor(D6, CA, { stage: (k, a) => sA.push(a) }); AR.dropLineFor(D6, CA, { stage: (k, a) => sB.push(a) });   // a SessionStart answer and a prompt's, neither confirmed yet
  D6.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 't31', ts: 2000 });   // a drop counted between them
  sA[0](); sB[0]();
  const f6 = D6.droppedOf(CA);
  AR.dropLineFor(D6, CA, { stage: (k, a) => sC.push(a) }); sC[0]();   // that one told: the agent's half leaves
  const gone6 = D6.droppedOf(CA).agent;
  D6.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Cy', text: 't32', ts: 3000 });   // a new drop (the cap drops the OLDEST — an Ada entry): a new half
  sA[0]();   // a late confirm of a line of the half before
  const f6b = D6.droppedOf(CA);
  ok(!!f6 && !!f6.agent && f6.agent.n === 1 && f6.agent.anon === true && gone6 === null && !!f6b.agent && f6b.agent.n === 1 && f6b.agent.from.join() === 'Ada' && f6b.agent.since !== f6.agent.since,
    'r10645 R5 TOLD ONCE: two answers composed the same line and both confirmed — the second takes nothing, so the drop counted between them is still told (by its count); a late confirm of a line of an earlier half takes nothing from the new one', { f6: f6 && f6.agent, f6b: f6b.agent });
  // r10701: A RECORD THE UNIT ALONE WROTE (no «since», no sequence) — its line is told once, and a drop counted after it extends it rightly
  const dirU = mk();
  fs.writeFileSync(path.join(dirU, 'msg-stash.json'), JSON.stringify({ ...BEFORE, __dropped: { [CA]: { agent: { n: 2, from: ['Ada'], oldestTs: 1000, cap: 30 }, person: { n: 2, cap: 30 } } } }));
  const DU = CD.create(deps(dirU)), sU = [];
  const lU = AR.dropLineFor(DU, CA, { stage: (k, a) => sU.push(a) });
  sU[0]();
  const fU = DU.droppedOf(CA);
  ok(/^\(2 older messages were dropped before reaching you/.test(lU) && !!fU && fU.agent === null && !!fU.person && fU.person.n === 2,
    'r10701: a drop record the unit alone wrote (no «since») — its line is told, and its confirm takes it (a missing mark compares as none): never told again at every injection', { lU, fU });
  const csrcU = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const cmpNew = "    if (!d || !d.agent || !told || !(Number(told.upTo) > 0) || (told.since || null) !== (d.agent.since || null)) return false;   // r10701: a missing mark is none\n";
  const CDU = M.load('src/server/conversation-deliver.js', anchored(csrcU, cmpNew, "    if (!d || !d.agent || !told || !(Number(told.upTo) > 0) || told.since !== d.agent.since) return false;\n", 'r10701 the missing mark'), 'since-less-never-taken');
  const dirU2 = mk();
  fs.writeFileSync(path.join(dirU2, 'msg-stash.json'), JSON.stringify({ ...BEFORE, __dropped: { [CA]: { agent: { n: 2, from: ['Ada'], oldestTs: 1000, cap: 30 }, person: { n: 2, cap: 30 } } } }));
  const DU2 = CDU.create(deps(dirU2)), sU2 = [];
  AR.dropLineFor(DU2, CA, { stage: (k, a) => sU2.push(a) }); sU2[0]();
  ok(!!DU2.droppedOf(CA).agent && DU2.droppedOf(CA).agent.n === 2, 'RED CONTROL (9a602bbf6\'s compare — a missing «since» against null): the confirm takes nothing, so the same line is told at every injection', DU2.droppedOf(CA));
  const csrc5 = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const newTake = "    if (!d || !d.agent || !told || !(Number(told.upTo) > 0) || (told.since || null) !== (d.agent.since || null)) return false;   // r10701: a missing mark is none\n    const a = d.agent, upTo = Number(told.upTo);\n    if (!(upTo > (Number(a.takenTo) || 0))) return false;\n    const left = (Number(a.seq) || 0) - upTo;\n    if (left <= 0) d.agent = null;\n    else { a.n = left; a.takenTo = upTo; a.anon = true; a.from = []; a.oldestTs = null; }\n";
  const oldTake = "    if (!d || !d.agent || !told || !(Number(told.n) > 0)) return false;\n    d.agent.n -= Number(told.n);\n    if (d.agent.n <= 0) d.agent = null;\n";
  const CD5 = M.load('src/server/conversation-deliver.js', anchored(csrc5, newTake, oldTake, 'r10645 the take by sequence'), 'drop-subtracted-twice');
  const DR5 = CD5.create(deps(mk())), rA = [], rB = [];
  for (let i = 0; i < 31; i++) DR5.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `t${i}`, ts: 1000 + i });
  AR.dropLineFor(DR5, CA, { stage: (k, a) => rA.push(a) }); AR.dropLineFor(DR5, CA, { stage: (k, a) => rB.push(a) });
  DR5.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Bo', text: 't31', ts: 2000 });
  rA[0](); rB[0]();
  ok(DR5.droppedOf(CA).agent === null, 'RED CONTROL (6e47fec58\'s take — the count told subtracted at each confirm): the two confirms subtract it twice and the drop counted between them is never told', DR5.droppedOf(CA));
  const ar = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const tcB = ar.slice(ar.indexOf("app.get('/api/agent/task-context'"), ar.indexOf("app.get('/api/agent/prompt-context'")), pcB = ar.slice(ar.indexOf("app.get('/api/agent/prompt-context'"), ar.indexOf("app.get('/api/agent/stop-check'"));
  const tcDl = tcB.indexOf("\n    if (dl) context = context ? dl + '\\n\\n' + context : dl;"), pcDl = pcB.indexOf('\n    if (dl) parts.unshift(dl);\n');
  ok((ar.match(/\bdl = dropLineFor\(deliver, waitsUnder\(s, id, jobsCaller\(s, id\)\.conversationId\), carry\)/g) || []).length === 2 && !/dropLineFor\(deliver, caller2\./.test(ar)
    && tcB.indexOf('dl = dropLineFor(') > 0 && tcB.indexOf('dl = dropLineFor(') < tcB.indexOf('const fitsHere = ') && tcB.includes('carry.againBytes + dlRoom <= INLINE_CAP - INLINE_TAIL_MARGIN;') && tcB.includes('pendingPreambleBytes(s) - carry.againBytes - dlRoom - (context ? B(context) + 2 : 0)) });')
    && tcDl > tcB.indexOf('withPreamble(s, ') && tcDl < tcB.indexOf('drainNotifsUnderCap(') && tcDl < tcB.indexOf('drainStashUnderCap(')
    && pcDl > pcB.indexOf('const parts = [];') && pcDl < pcB.indexOf('const committed = ') && pcDl < pcB.indexOf('drainNotifsUnderCap(jm, deliver, caller.conversationId, aheadOfDrains()'),
    'r10175 (3) THE LINE\'s PLACE: both hook roads put it at the injection\'s HEAD and compose it FIRST — task-context holds its room in every fit and in the group context\'s cap, then places it before the drains; prompt-context puts it among the heads (parts.join counts it in every fit and drain) — a cap cuts the tail, never this line, and the line cuts nothing');
  const csrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const noting = '    noteDropped(cid, evicted.slice(Number(evicted.heldCap) || 0));\n';
  const CDR = M.load('src/server/conversation-deliver.js', anchored(csrc, noting, '', 'r10175 the noting'), 'no-drop-fact');
  const dr = mk(), DR = CDR.create(deps(dr));
  for (let i = 0; i < 31; i++) DR.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `m${i}`, ts: 1000 + i });
  ok(DR.droppedOf(CA) === null && (DR.stashEntries(CA) || []).length === 30, 'RED CONTROL (the release\'s cap): the noting cut — the same 31st entry drops the oldest and NOTHING says so (only a log line)', DR.droppedOf(CA));
}

// THE LEFTOVER UNIT (主开发 r10175 (1) / r10645): ROAD «ONE PULL» — the injection names the rest by its count AND the verb; the verb reads the
// conversation's OWN waiting messages in the same turn, ONE SMALL PAGE at a time (R3: one injection's own size — no harness's bound on a tool
// result is quoted in reach — its rest named with the verb run again): rendered ⇒ claimed, the CLI's confirm (after it printed) ⇒ taken
{
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const D = CD.create(deps(mk()));
  for (let i = 0; i < 8; i++) D.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `pull-${i}`, ts: 3000 + i });
  const inj = AR.renderMsgStash(D.stashEntries(CA));
  ok(inj.rest.length === 2 && /\(2 older message\(s\) held for your next turn\)\n\(read them now, in this turn: vibespace-msg stash\)/.test(inj.text),
    'r10175 (1) THE INJECTION NAMES THE REST AND THE VERB: six ride; «2 older … held for your next turn» and «read them now, in this turn: vibespace-msg stash»', inj.text.slice(-140));
  const claims = [], staged = [];
  const carry = { claim: (kind, call) => { claims.push(kind); return call(); }, stage: (kind, apply, o) => staged.push({ kind, apply, o }) };
  const text = AR.pullStashText(D, CA, carry);
  const held6 = D.stashEntries(CA).filter((e) => !!e.ho).map((e) => e.text);
  ok(/^### The messages that waited for this conversation \(vibespace-msg stash\)/.test(text) && !/pull-[01]\b/.test(text) && /pull-2/.test(text) && /pull-7/.test(text) && /\n\(2 more wait — run vibespace-msg stash again to read them\)/.test(text) && !/held for your next turn|read them now/.test(text)
    && claims.join() === 'msg-stash' && staged.length === 1 && staged[0].kind === 'msg-stash' && D.stashEntries(CA).length === 8 && held6.length === 6 && !held6.includes('pull-0'),
    'r10645 R3 ONE SMALL PAGE: the pull shows six (one injection\'s own size), names the other two with the verb run again, and CLAIMS only the six it shows — none taken yet', { held6, tail: text.slice(-90) });
  staged[0].apply();
  const left = D.stashEntries(CA).map((e) => e.text);
  ok(left.join() === 'pull-0,pull-1', 'r10175 (1) THE CONFIRM (the CLI printed them) TAKES what it showed — the two it named still wait', left);
  const st1 = [], t1 = AR.pullStashText(D, CA, { claim: (kind, call) => call(), stage: (kind, apply, o) => st1.push({ kind, apply, o }) });
  st1[0].apply();
  ok(/pull-0/.test(t1) && /pull-1/.test(t1) && !/more wait/.test(t1) && D.stashEntries(CA).length === 0, 'r10645 R3: run again, the verb reads the rest — and names nothing more', t1.slice(-80));
  for (let i = 0; i < 2; i++) D.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Bo', text: `again-${i}`, ts: 4000 + i });
  const st2 = [], c2 = { claim: (kind, call) => call(), stage: (kind, apply, o) => st2.push({ kind, apply, o }) };
  AR.pullStashText(D, CA, c2);
  st2[0].o.release();   // never confirmed: its delivery dropped, its claim released
  ok(D.stashEntries(CA).length === 2 && D.stashEntries(CA).every((e) => !e.ho), 'r10175 (1) NO CONFIRM: the claim released — both still wait, unclaimed (read is handed; not read stays)', D.stashEntries(CA).map((e) => ({ t: e.text, ho: e.ho || null })));
  const D3 = CD.create(deps(mk()));
  for (let i = 0; i < 2; i++) D3.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Cy', text: 'x'.repeat(3000), ts: 5000 + i });
  const short = AR.drainStashUnderCap(D3, CA, AR.INLINE_CAP - AR.INLINE_TAIL_MARGIN - 150, () => { });
  ok(/^\(2 messages wait for this conversation — read them now, in this turn: vibespace-msg stash\)$/.test(short) && D3.stashEntries(CA).length === 2,
    'r10175 (1) NOTHING FITS: the injection still says how many wait and the verb — nothing taken', short);
  const w1 = '(1 message waits for this conversation — read it now, in this turn: vibespace-msg stash)', L1 = Buffer.byteLength(w1, 'utf-8');
  ok(AR.waitsLine(1, 0, L1) === w1 && AR.waitsLine(1, 5, L1) === '' && AR.waitsLine(1, 5, L1 + 2) === w1 && AR.waitsLine(3, 0, 10) === '' && AR.waitsLine(3, 0, 0) === '',
    'LEG OWED (r10645): the waits line — whole with nothing ahead (no separator), its two separator bytes counted with something ahead, and NOTHING said where even it does not fit');
  const msg = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-msg'), 'utf8');
  const at = msg.indexOf("  if (verb === 'stash') {"), w = msg.indexOf("console.log(String(j.text || ''))", at), cf = msg.indexOf("'/api/agent/prompt-context/carried'", at);
  ok(at > 0 && /'X-VibeSpace-Confirm': '1'/.test(msg.slice(at, w)) && w > at && cf > w && /\n  stash: \{\},/.test(msg), 'r10175 (1) THE VERB: `vibespace-msg stash` asks as a confirming caller and confirms only AFTER it printed');
  ok(/if \(res\.status === 404 \|\| \(res\.ok && typeof j\.text !== 'string'\)\) \{ console\.error\('vibespace-msg: this VibeSpace is older than the verb «vibespace-msg stash»/.test(msg.slice(at, w)),
    'SMALL (r10645): a newer CLI against an older hub names the cause — a VibeSpace older than the verb — never «refused (HTTP 404)» nor an empty line');
  const arsrc = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const stagedLine = "  if (carry) carry.stage('msg-stash', take, { release: () => claimed.forEach((r) => { if (typeof r === 'function') r(); }) }); else take();\n";
  const ARR = M.load('src/agent-routes.js', anchored(arsrc, stagedLine, '  take();\n', 'r10175 the pull staged'), 'pull-taken-at-read');
  const D4 = CD.create(deps(mk()));
  for (let i = 0; i < 3; i++) D4.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Di', text: `red-${i}`, ts: 6000 + i });
  ARR.pullStashText(D4, CA, { claim: (kind, call) => call(), stage: () => { } });
  ok(D4.stashEntries(CA).length === 0, 'RED CONTROL (a pull that takes at its render, «read» assumed): the three are gone before any confirm — a print that never happened loses them', D4.stashEntries(CA).length);
  // r10645 R1: WHAT THE INJECTION COUNTED IS WHAT THE PULL READS — the retry park's parked delivery beside the list's entry
  const D5 = CD.create(deps(mk()));
  D5.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: 'listed-0 ' + 'y'.repeat(2990), ts: 9000 });
  const orig = { producer: 'peer', text: 'parked-0' };
  const P = { _retry: orig, source: 'agent', kind: 'peer', fromName: 'Eve', text: 'parked-0 ' + 'z'.repeat(2990), ts: 8999 };
  const calls = [];
  const DP = Object.assign(Object.create(D5), { retryEntries: () => (calls.includes('retryTake:pull') ? [] : [P]), claimRetry: (cid, es) => { calls.push('claimRetry:' + es.length); return () => calls.push('releaseRetry'); }, retryTake: (cid, set, o) => { calls.push('retryTake:' + o.via); return [orig]; } });
  const said = AR.drainStashUnderCap(DP, CA, AR.INLINE_CAP - AR.INLINE_TAIL_MARGIN - 150, () => { });
  const st5 = [], t5 = AR.pullStashText(DP, CA, { claim: (kind, call) => call(), stage: (kind, apply, o) => st5.push({ kind, apply, o }) });
  st5[0].apply();
  ok(/^\(2 messages wait for this conversation/.test(said) && /parked-0/.test(t5) && /listed-0/.test(t5) && calls.join() === 'claimRetry:1,retryTake:pull' && D5.stashEntries(CA).length === 0,
    'r10645 R1: the injection counted a parked delivery and a listed entry (2) — the pull reads BOTH, claims the parked one through the park and takes it there at the confirm (via «pull»)', { said, calls });
  // r10645 R2: NOT READ IS NEVER EMPTY
  const refusal = AR.pullRefusalOf({ stashHeld: () => ({ code: 'EIO' }), stashUnreadWords: () => 'the list of what waits could not be read (placed)' });
  const route = arsrc.slice(arsrc.indexOf("app.get('/api/agent/msg/stash'"), arsrc.indexOf("app.post('/api/agent/msg/group'"));
  ok(!!refusal && refusal.code === 'msg_stash_unread' && refusal.status === 503 && /could not be read/.test(refusal.error) && AR.pullRefusalOf(D5) === null
    && route.indexOf('const refusal = pullRefusalOf(deliver);') > 0 && route.indexOf('const refusal = pullRefusalOf(deliver);') < route.indexOf('openCarry(') && /if \(refusal\) return res\.status\(refusal\.status\)\.json\(\{ error: refusal\.error, code: refusal\.code \}\);/.test(route),
    'r10645 R2: a list held unread refuses the pull BY NAME (msg_stash_unread, the hand-over\'s own code), before any carry opens — never «Nothing waits»', refusal);
}

// LEGS OWED (r10645): THE ROUTES THEMSELVES — the pull reads ITS OWN conversation whatever a query or a header names, and a second pull before
// the first's confirm says so (R4); the person's route refuses a bearer of each kind and marks the count seen for the page
{
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const TC = require(path.join(REPO, 'src/turn-carry.js'));
  const dir = mk(), D8 = CD.create(deps(dir));
  for (let i = 0; i < 2; i++) D8.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `mine-${i}`, ts: 8000 + i });
  D8.stashFor(CB, { source: 'agent', kind: 'peer', fromName: 'Zed', text: 'theirs-0', ts: 8100 });
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() { }, delete() { }, use() { } };
  const sess = (id, cid) => ({ agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: cid, backendSessionId: cid, cwd: dir, name: id });
  AR.setupAgentRoutes({ app, activeSessions: new Map([['wa', sess('wa', CA)], ['wb', sess('wb', CB)]]), tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => { }, clear: () => null, setByUser: () => { } },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({}) },
    sessionStatusKey: (s, id) => `claude:${id}`, serverSetting: () => undefined, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null, deliver: D8, carryDir: path.join(dir, 'carry') });
  const pull = (q, h = {}) => { let out = null, code = 200; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; } }; routes['GET /api/agent/msg/stash']({ headers: { authorization: 'Bearer vsst_wa', ...h }, query: q, body: {} }, res); return { code, out }; };
  const r1 = pull({ conversation: CB, conversationId: CB, cid: CB, target: CB, group: CB, id: CB, session: 'wb' }, { 'x-vibespace-conversation': CB, 'x-conversation-id': CB, 'x-session-id': 'wb', 'x-vibespace-confirm': '1' });
  const txt1 = (r1.out && r1.out.text) || '';
  ok(r1.code === 200 && /mine-0/.test(txt1) && /mine-1/.test(txt1) && !/theirs-0/.test(txt1) && typeof (r1.out && r1.out.delivery) === 'string' && D8.stashEntries(CB).every((e) => !e.ho),
    'LEG OWED (r10645): the pull reads ITS OWN conversation — every query parameter and header naming another (its id, its session) is ignored; the other\'s entry is neither shown nor claimed', { code: r1.code, text: txt1 });
  const r2 = pull({}, { 'x-vibespace-confirm': '1' });
  const txt2 = (r2.out && r2.out.text) || '';
  ok(r2.code === 200 && txt2.startsWith(TC.AGAIN_LINE) && /mine-0/.test(txt2), 'r10645 R4 A REPEAT SAYS SO: a second pull before the first\'s confirm composes the same entries again — under the «sent again» line every other carry road carries', txt2.slice(0, 160));
  const D7 = CD.create(deps(mk()));
  for (let i = 0; i < 31; i++) D7.stashFor(CA, { source: 'agent', kind: 'peer', fromName: 'Ada', text: `s${i}`, ts: 1000 + i });
  const view = SH.create({ activeSessions: new Map([['wa', sess('wa', CA)]]), getDeliver: () => D7, renderMsgStash, renderNotifStash, log: quietW });
  const sroutes = {};
  view.register({ get: (p, h) => { sroutes['GET ' + p] = h; }, post: (p, h) => { sroutes['POST ' + p] = h; }, put() { }, delete() { }, use() { } });
  const hit = (auth) => { let out = null, code = 200; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; }, set: () => res, setHeader: () => { } }; sroutes['POST /api/sessions/:id/stash/dropped-seen']({ params: { id: 'wa' }, headers: auth ? { authorization: auth } : {}, body: {} }, res); return { code, out }; };
  const refused = ['Bearer vsst_wa', 'Bearer jbt_x', 'Bearer vsak_x'].map((a) => hit(a));
  const before = D7.droppedOf(CA) && D7.droppedOf(CA).person && D7.droppedOf(CA).person.n;
  const page = hit(null);
  ok(refused.every((r) => r.code === 403 && r.out && r.out.code === 'agent_forbidden') && before === 1 && page.code === 200 && page.out && page.out.cleared === true && !D7.droppedOf(CA).person,
    'LEG OWED (r10645): the person\'s route refuses a bearer of each kind (vsst_, jbt_, vsak_) and moves nothing — the page\'s own POST marks the count seen', { refused: refused.map((r) => r.code), page });
  if (typeof view.close === 'function') view.close();
}

// LEGS OWED (r10645): THE DROP-ONLY STRIP in a fast suite — its head with and without the cap, its sentence, no parts, in en / zh / ja
{
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const tOf = (dict) => (x, q) => { const s = dict && typeof dict[x] === 'string' ? dict[x] : x; return q ? s.replace(/\{(\w+)\}/g, (_, k) => q[k]) : s; };
  const cases = [{ dropped: 1, droppedCap: 30 }, { dropped: 3, droppedCap: 30 }, { dropped: 1 }, { dropped: 2 }];
  const words = {};
  for (const [lang, dict] of [['en', null], ['zh', ZH], ['ja', JA]]) words[lang] = cases.map((c) => S.stashSummaryWords({ count: 0, items: [], ...c, billed: false, inFlight: false, held: 0, reachable: false }, tOf(dict), { reachable: false }));
  ok(words.en.map((w) => w.head).join(' | ') === '1 older notice was dropped — the list keeps 30 | 3 older notices were dropped — the list keeps 30 | 1 older notice was dropped — the list was full | 2 older notices were dropped — the list was full'
    && words.en.every((w) => w.noButton === 'open Details to mark it seen' && w.parts.length === 0 && /fixed size/.test(w.title)),
    'LEG OWED (r10645): the drop-only strip — its head with the cap and without it (one and many), «open Details to mark it seen», no parts, its title', words.en.map((w) => w.head));
  const KEYS = ['1 older notice was dropped — the list keeps {cap}', '{n} older notices were dropped — the list keeps {cap}', '1 older notice was dropped — the list was full', '{n} older notices were dropped — the list was full', 'open Details to mark it seen',
    'What waits for this agent is a list with a fixed size; when it was full, the oldest notices were dropped — the agent is told in its next turn', 'The dropped notices could not be marked seen: {why}'];
  const missing = KEYS.flatMap((k) => [ZH, JA].filter((d) => typeof d[k] !== 'string' || [...k.matchAll(/\{(\w+)\}/g)].some((m) => !d[k].includes(m[0]))).map((d) => (d === ZH ? 'zh' : 'ja') + ': ' + k));
  ok(missing.length === 0 && ['zh', 'ja'].every((l) => words[l].every((w, i) => w.head !== words.en[i].head && w.noButton !== words.en[i].noButton && /30/.test(w.head) === /30/.test(words.en[i].head))),
    'LEG OWED (r10645): the drop-only strip in zh and ja — every key translated with its placeholders, the cap said where the English says it', { missing, zh: words.zh.map((w) => w.head), ja: words.ja.map((w) => w.head) });
  const strip = fs.readFileSync(path.join(REPO, 'src/lib/stash-strip.js'), 'utf8');
  ok(/if \(det\.open && dropped > 0\) \{ if \(inFront\(\)\) seenDrops\(\); else \{ det\.open = false; drawMore\(\); \} \}/.test(strip) && /if \(!key\) \{ el\.hidden = true; if \(det\.open\) \{ det\.open = false; drawMore\(\); \} return; \}/.test(strip)
    && /document\.visibilityState === 'visible'/.test(strip) && /getComputedStyle\(el\)\.visibility === 'visible'/.test(strip) && /if \(det\.open\) seenDrops\(true\);/.test(strip) && /\(!press && seen\.failedAt === n\)/.test(strip)
    && /if \(r && r\.error\) \{ seen\.failedAt = n; showToast\(t\('The dropped notices could not be marked seen: \{why\}'/.test(strip) && !/stash\/dropped-seen[^\n]*\.catch\(\(\) => \{ \}\)/.test(strip),
    'SMALL (r10645 / r10701): a drop\'s count is never cleared unseen — Details closes with the strip, and with Details open a new drop is marked seen only in front of a person (else Details closes); a clear that fails is said, and the person\'s own press tries again');
}

report();
