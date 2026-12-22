#!/usr/bin/env node
// test-store-writer-dropped-doors — r12547 F1 (主开发 r12594 / r12596 (2) / r12608): THE SERVER DOORS' HOOKS read EDROPPED as OWED AGAIN
// only. FAST, in process: each door's own write DROPPED BY THE REAL STORE WRITER on a stand-in thread — the answer lane held by another
// store's write, the door's write made by a synchronous flush that gives up at its bound (NOT POSTED), the writer's own journal line its
// witness; the lane freed, the re-made write lands and what waits on it hears TRUE, read in the FILE.
//   B6 the list of messages waiting for conversations (never «stash persist failed», no last error; a hand-over's claim waiting on the
//   landing hears TRUE at the re-made landing) · B7 the retry park (no failing spell; a wait on the park's landing hears TRUE) · B8 the agent
//   tools (never «did not land») and the hooks opt-out mark (never undone). RED each: the door with its EDROPPED line taken away.
// The writer's roads and the census: test-store-writer-dropped; the stores' hooks: test-store-writer-dropped-hooks.
// door-budget: none — its subject is a write the writer DROPS at a bound of its own world (scripts/lib/store-dropped-world.mjs); no door waits here.
// Run: node scripts/test-store-writer-dropped-doors.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, STAND, T, sleep, waitFor, onDisk, writers, writerOf, inflight, kindOne, heldLane, asShared, srcOf, droppedSaid, cutLine, close } = world('store-dropped-doors');
const { ok, report } = checker();
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };

console.log('B6 the list of messages waiting for conversations (src/server/conversation-deliver.js stashWritten): a drop is owed, never «could not be saved to disk»');
const CDm = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const CID = 'c0ffee00-0000-4000-8000-0000000000d1';
const sceneStash = async (Cmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const logs = [];
  const D = Cmod.create({ dataDir: dir, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) }, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => { }, log: (...a) => logs.push(a.join(' ')), writer: W });
  const file = path.join(dir, 'msg-stash.json');
  const L = await heldLane(ctx, { answers: true });
  D.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Ada', text: 'a message waiting for the drop leg' });
  const claim = D.whenStashOnDisk({ timeoutMs: 5000 });   // a hand-over's claim waiting on the list's landing (stash-handover claimLanded)
  if (W.pending(file)) L.drop(file);
  const at = { dropped: droppedSaid(ctx, 'msg-stash.write'), failed: logs.filter((l) => /stash persist failed/.test(l)), error: D.stashHealth().error };
  await L.release();
  const claimEnd = await claim;
  let has = false; try { has = (JSON.parse(onDisk(file))[CID] || []).some((x) => /the drop leg/.test(x.text)); } catch { }
  // 主开发 r15110: a door's flush is BOUNDED (this writer's sync bound), and its write may still be in flight when it returns — then the health
  // says «owed», truly (27cc60ddf: red once, read there on a busy box). PLACED here: the storage holds that write past the bound, then lets it
  // go, and the health is read again at the write's own LANDING
  ctx.S.holdUntil('msg-stash.json');
  let atBound = null, landed = false;
  try { D.flush(); atBound = D.stashHealth().error; } finally { ctx.S.unhold('msg-stash.json'); }
  landed = await D.whenStashOnDisk({ timeoutMs: 5000 });
  return { at, after: { claimEnd, has, atBound, landed, error: D.stashHealth().error } };
};
{ const r = await sceneStash(CDm, 'b6');
  ok(r.at.dropped === true && r.at.failed.length === 0 && !/not posted|could not/.test(String(r.at.error)) && r.after.claimEnd === true && r.after.has === true && r.after.error === null && /a write is owed/.test(String(r.after.atBound)) && r.after.landed === true,
    'B6 the list\'s write DROPPED: no «stash persist failed», no last error (the health says a write is owed); a claim waiting on its landing is NOT answered at the drop — it hears TRUE at the re-made landing, the entry in the FILE; a later flush left in flight at its bound says «a write is owed», and nothing once it landed', r);
  const RED = cutLine('src/server/conversation-deliver.js', "    if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — owed, never «could not be saved to disk» (no last error)\n", 'b6-red');
  const q = await sceneStash(RED, 'b6r');
  ok(q.at.dropped === true && q.at.failed.length >= 1 && /not posted/.test(String(q.at.error)), 'B6 RED — without its line the drop is said «stash persist failed» and stands as the list\'s LAST ERROR (its health: not durable)', q.at); }

console.log('B7 the retry park (src/server/conversation-deliver.js retryWritten): a drop opens no failing spell, never «could not be saved to disk»');
const RHW = await import('./lib/msg-retry-held-world.mjs');
const scenePark = async (Cmod, tag) => { const ctx = writerOf(SWm, tag); const { W } = ctx;
  const w = RHW.world(Cmod, { writer: W, landings: false });
  const L = await heldLane(ctx, { answers: true });
  w.park(RHW.A, 'k-drop');
  const onDiskP = w.d.whenRetryOnDisk({ timeoutMs: 5000 });
  if (W.pending(w.file)) L.drop(w.file);
  const at = { dropped: droppedSaid(ctx, 'msg-retry.write'), failing: w.logs.filter((l) => /retry park could not be saved to disk/.test(l)) };
  await L.release();
  const landed = await onDiskP;
  return { at, after: { landed, has: /k-drop/.test(w.onDisk() || ''), failing: w.logs.filter((l) => /retry park could not be saved to disk/.test(l)) } };
};
{ const r = await scenePark(CDm, 'b7');
  ok(r.at.dropped === true && r.at.failing.length === 0 && r.after.landed === true && r.after.has === true && r.after.failing.length === 0,
    'B7 the park\'s write DROPPED: no failing spell, never «could not be saved to disk — held in memory only»; a wait on the park\'s landing hears TRUE at the re-made landing, the parked wake in the FILE', r);
  const RED = cutLine('src/server/conversation-deliver.js', "    if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — no failing spell, never «could not be saved to disk — held in memory only» (a stamp put back meanwhile posts at the re-made landing)\n", 'b7-red');
  const q = await scenePark(RED, 'b7r');
  ok(q.at.dropped === true && q.at.failing.length === 1, 'B7 RED — without its line the drop opens the failing spell: «the retry park could not be saved to disk … held in memory only»', q.at); }

console.log('B8 the agent tools and the hooks opt-out mark (src/server/agent-tool-generators.js): a drop is never «did not land», never undone');
const ATG = require(path.join(REPO, 'src/server/agent-tool-generators.js'));
const sceneTools = async (Gmod, tag) => { const ctx = writerOf(SWm, tag); const { W, dir } = ctx;
  const HOME0 = process.env.HOME, FORCE0 = process.env.VIBESPACE_FORCE_AGENT_HOOKS;
  const home = path.join(dir, 'home'); fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  process.env.HOME = home; process.env.VIBESPACE_FORCE_AGENT_HOOKS = '1';
  const warns = []; const cw = console.warn; console.warn = (m) => warns.push(String(m));
  try { return await asShared(W, async () => {
    const rr = path.join(dir, 'root'); fs.mkdirSync(path.join(rr, 'src'), { recursive: true });
    for (const f of ['browser-verbs.js', 'browser-stuck.js', 'browser-passkey.js', 'browser-read-back.js', 'agent-cli-text.js', 'cli-call.js', 'fd-close.js', 'local-index.js']) fs.copyFileSync(path.join(REPO, 'src', f), path.join(rr, 'src', f));   // as test-agent-tools-landing's root()
    let L = await heldLane(ctx, { answers: true });
    const G = Gmod.create({ rootDir: rr, port: 41090, markBoundMs: 8000, applyThisMachine: () => Promise.resolve({ ok: true, receipts: [], created: [], after: {} }), homeRead: (fn) => Promise.resolve().then(fn).then((value) => ({ value }), (error) => ({ error })) });
    if (typeof G.rootFactsNow === 'function') await G.rootFactsNow();
    await waitFor(() => W.stats().some((x) => x.name === 'agent-tools.write' && x.dirty), 5000, 'an agent tool owed');
    const tools = W.stats().filter((x) => x.name === 'agent-tools.write' && x.dirty).map((x) => x.file);
    W.flushSync(tools, { budgetMs: 80 });   // (1) the tools' writes DROPPED
    const toolsAt = { dropped: droppedSaid(ctx, 'agent-tools.write'), notLanded: warns.filter((w) => /did not land/.test(w)) };
    await L.release();
    const tl = await G.toolsLanded();
    const toolsAfter = { ok: !!(tl && tl.ok), onDisk: tools.every((f) => fs.existsSync(f)), notLanded: warns.filter((w) => /did not land/.test(w)) };
    L = await heldLane(ctx, { answers: true });
    const press = G.removeAgentHooks();   // (2) the opt-out mark's write DROPPED
    await waitFor(() => W.pending(G.HOOK_OPTOUT_FILE), 5000, 'the opt-out mark owed');
    W.flushSync([G.HOOK_OPTOUT_FILE], { budgetMs: 80 });
    await L.release();
    const rm = await press;
    return { toolsAt, toolsAfter, mark: { dropped: droppedSaid(ctx, 'agent-hooks-optout.write'), ok: !!(rm && rm.ok !== false), why: (rm && rm.why) || null, onDisk: fs.existsSync(G.HOOK_OPTOUT_FILE) } };
  }); } finally { console.warn = cw; process.env.HOME = HOME0; if (FORCE0 == null) delete process.env.VIBESPACE_FORCE_AGENT_HOOKS; else process.env.VIBESPACE_FORCE_AGENT_HOOKS = FORCE0; }
};
{ const r = await sceneTools(ATG, 'b8');
  ok(r.toolsAt.dropped === true && r.toolsAt.notLanded.length === 0 && r.toolsAfter.ok === true && r.toolsAfter.onDisk === true && r.toolsAfter.notLanded.length === 0,
    'B8 agent tools whose writes were DROPPED: never «did not land» — the re-made writes land and the landing answers (every tool on disk)', r);
  ok(r.mark.dropped === true && r.mark.ok === true && r.mark.onDisk === true, 'B8 the opt-out mark\'s write DROPPED: the press is NOT undone — the re-made write lands and the strip runs on it (the mark on disk)', r.mark);
  const GEN = 'src/server/agent-tool-generators.js';
  const RED1 = cutLine(GEN, "          if (!ok && err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — never answered «did not land»: the re-made write's landing answers\n", 'b8-red-tools');
  const q1 = await sceneTools(RED1, 'b8r1');
  ok(q1.toolsAt.dropped === true && q1.toolsAt.notLanded.length >= 1 && /EDROPPED/.test(q1.toolsAt.notLanded[0]), 'B8 RED (the tools\' line taken away) — a dropped tool is answered «did not land (EDROPPED)»', q1.toolsAt);
  const RED2 = cutLine(GEN, "          if (!ok && err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — never undone: the re-made write's landing strips the press\n", 'b8-red-mark');
  const q2 = await sceneTools(RED2, 'b8r2');
  ok(q2.mark.dropped === true && q2.mark.ok === false && /could not be written \(EDROPPED\)/.test(String(q2.mark.why)) && q2.mark.onDisk === false, 'B8 RED (the mark\'s line taken away) — the press is UNDONE: «the opt-out mark could not be written (EDROPPED)», no mark, the hooks kept', q2.mark); }

partSaid('B6 to B8 (the server doors\' hooks)');

close(ok, { minCopies: 4 });
report();
