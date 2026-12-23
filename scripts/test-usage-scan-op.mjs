#!/usr/bin/env node
// R4 step 1 — the daemon's `usage-scan` op, end to end against a REAL daemon
// (docs/design-three-tier.md `usage.scan`).
//
// WHAT IT PINS: (1) the op's events match the shipped scanner run directly
// over the same fixture (the walker module is behavior-identical through the
// bundle + child re-exec + count-gated stream); (2) the daemon NEVER persists
// the cursor — the two-phase commit is the server's move after the transfer
// fully landed (the loss-window fix: a link death mid-transfer leaves the
// cursor put, re-emit + rid-dedup absorb); (3) the committed cursor makes the
// next op incremental; (4) an append is picked up.
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };

const home = scratchDir('uscan');   // B-a2fc slice A1: stamped; removed by the end armed below
process.env.HOME = home; // the daemon child inherits this
const proj = path.join(home, '.claude', 'projects', '-home-u-work');
const SID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
let n = 0;
const rec = () => JSON.stringify({
  type: 'assistant', requestId: 'req_' + (++n), timestamp: new Date().toISOString(),
  message: { id: 'msg_' + n, model: 'claude-fable-5', usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 5, cache_creation: { ephemeral_5m_input_tokens: 7 } } },
}) + '\n';
const write = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
write(path.join(proj, SID + '.jsonl'), rec() + rec());
write(path.join(proj, SID, 'subagents', 'workflows', 'wf_r1', 'agent-a.jsonl'), rec());
// codex rollout (walker v2 — the op must serve it too; dir also exercises the
// daemon's codex fs.watch below)
const TID = 'bbbbbbbb-cccc-dddd-eeee-ffffffffffff';
const cxDir = path.join(home, '.codex', 'sessions', '2026', '08', '11');
write(path.join(cxDir, `rollout-2026-08-11T00-00-00-${TID}.jsonl`),
  JSON.stringify({ timestamp: new Date().toISOString(), type: 'turn_context', payload: { model: 'gpt-5.6-sol', cwd: '/tmp/cx' } }) + '\n'
  + JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50 }, total_token_usage: { total_tokens: 1050 } } } }) + '\n');

// reference: the shipped scanner, its own throwaway cursor
const refCursor = path.join(home, 'ref-cursor.json');
const refOut = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
  encoding: 'utf8', env: { ...process.env, HOME: home, VIBESPACE_USAGE_CURSOR: refCursor }, timeout: 30000,
});
const refLines = refOut.split('\n').filter(Boolean);

// real daemon
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record and WAITS until it is gone (endDaemonsAndWait, as the other eight: 主开发 r14600 (B)), then the
// roots; the suite's own end at its last lines still ends its agents first, the same way
const dataDir = scratchDir('uscan-data');
process.env.VIBESPACE_AGENTD_ROOT = path.join(home, 'agentd-root');
process.on('exit', () => { try { endDaemonsAndWait(path.join(home, 'agentd-root')); } catch { } for (const d of [home, dataDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const { DeviceManager } = require(REPO + '/src/agentd/client.js');
// the agent as it is built, with a head that only its walk child runs: while REFUSE stands, a read of the main transcript is refused as a failing disk refuses it (B-41bc; no right can place that: it is asked at the open)
const REFUSE = path.join(home, 'refuse-the-read'), OWN = path.join(proj, SID + '.jsonl'), AGENT = path.join(home, 'agentd-with-a-refused-read.js');
{
  const built = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-agentd.js'), 'utf8'), at = built.startsWith('#!') ? built.indexOf('\n') + 1 : 0, strict = /^\s*['"]use strict['"]/.test(built.slice(at)) ? "'use strict';\n" : '';
  const head = `if (process.argv.includes('--usage-scan-child')) (() => { const fs = require('fs'), open = fs.openSync, read = fs.readSync, of = new Map();
fs.openSync = function (p) { const fd = open.apply(this, arguments); of.set(fd, String(p)); return fd; };
fs.readSync = function (fd) { if (of.get(fd) === ${JSON.stringify(OWN)} && fs.existsSync(${JSON.stringify(REFUSE)})) throw Object.assign(new Error('EIO: placed by the suite'), { code: 'EIO' }); return read.apply(this, arguments); }; })();\n`;
  fs.writeFileSync(AGENT, built.slice(0, at) + strict + head + built.slice(at));
}
const dm = new DeviceManager({ dataDir, bundlePath: AGENT, version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
await dm.connect();

const opCursor = path.join(home, 'op-cursor.json');
const r1 = await dm.usageScan({ cursorFile: opCursor });
const opLines = r1.ndjson.split('\n').filter(Boolean);
ok(opLines.length === 4, `op streamed all 4 events incl. the codex rollout (${opLines.length})`);
ok(verdictOf(opLines.some((l) => { const e = JSON.parse(l); return e.be === 'codex' && e.rid === 'cx:' + TID + ':1050'; })), 'codex event served through the op');
ok(JSON.stringify(opLines) === JSON.stringify(refLines), 'op events BYTE-IDENTICAL to the shipped scanner over the same fixture');
ok(gateOf(r1.cursors) && Object.keys(r1.cursors).length === 3, 'cursor manifest covers all walked files (claude + codex)');
ok(r1.cursorFile === opCursor, 'manifest names the cursor file');
ok(!fs.existsSync(opCursor), 'daemon did NOT persist the cursor (two-phase: commit is the server’s move)');
ok(r1.unread === false, 'the op says it read everything (B-41bc unit 3)');

// server-style commit over the device link, then incremental
await dm.fsWrite(opCursor + '.tmp', JSON.stringify(r1.cursors), { by: 'system:test' });
await dm.fsRename(opCursor + '.tmp', opCursor, { by: 'system:test' });
ok(verdictOf(fs.existsSync(opCursor)), 'commit landed via fsWrite+fsRename');
const r2 = await dm.usageScan({ cursorFile: opCursor });
ok(r2.ndjson === '', 'committed cursor makes the next op incremental (nothing re-emitted)');

// append → only the new event
fs.appendFileSync(path.join(proj, SID + '.jsonl'), rec());
const r3 = await dm.usageScan({ cursorFile: opCursor });
ok(r3.ndjson.split('\n').filter(Boolean).length === 1, 'append picked up past the committed cursor');
// commit r3's cursor too — an UNCOMMITTED cursor re-emits by design (that IS
// the two-phase guarantee), and the next section asserts exact deltas
await dm.fsWrite(opCursor + '.tmp', JSON.stringify(r3.cursors), { by: 'system:test' });
await dm.fsRename(opCursor + '.tmp', opCursor, { by: 'system:test' });

// ── dirty push (R4): the daemon fs.watches transcript dirs and pushes one
// debounced discovery-dirty per change burst — the server's harvest kick +
// discovery invalidation both ride it. Assert claude AND codex dirs push. ──
let dirtyCount = 0;
await dm.watchDiscovery(() => { dirtyCount++; });
await new Promise((r) => setTimeout(r, 800)); // let any startup churn drain
const dirtyBase = dirtyCount;
fs.appendFileSync(path.join(proj, SID + '.jsonl'), rec());
await new Promise((r) => setTimeout(r, 1800));
ok(dirtyCount > dirtyBase, `claude transcript growth pushes discovery-dirty (${dirtyCount - dirtyBase})`);
const dirtyBase2 = dirtyCount;
fs.appendFileSync(path.join(cxDir, `rollout-2026-08-11T00-00-00-${TID}.jsonl`),
  JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 5 }, total_token_usage: { total_tokens: 1155 } } } }) + '\n');
await new Promise((r) => setTimeout(r, 1800));
ok(dirtyCount > dirtyBase2, `codex rollout growth pushes discovery-dirty too (${dirtyCount - dirtyBase2})`);
const r4 = await dm.usageScan({ cursorFile: opCursor });
const r4l = r4.ndjson.split('\n').filter(Boolean);
ok(r4l.length === 2 && verdictOf(r4l.some((l) => JSON.parse(l).be === 'codex')), 'post-dirty harvest returns exactly the two appended events (claude + codex)');

// ── lane ledger-dedup-law F2: THE HUB KEEPS THE CURSOR. The real daemon walks from the cursor map the hub hands it (stdin),
// never reads or writes its own cursor file, and says so in the manifest; a daemon without the capability walks from its
// own file and the answer says `unsupported` (the hub then keeps none of the re-read twice — F1) ──
{
  const hubFile = path.join(home, 'hub-never-written.json');
  const conn0 = await dm.connect();
  ok(verdictOf(conn0.info.capabilities.includes('usage-scan-hub-cursor')), 'the daemon advertises usage-scan-hub-cursor');
  const h1 = await dm.usageScan({ cursorFile: hubFile, hubCursor: r4.cursors });
  ok(h1.since === 'hub' && h1.ndjson === '' && !fs.existsSync(hubFile), 'walked from the HUB\'s cursor (r4\'s): nothing new, since hub, the device cursor file neither read nor written');
  fs.appendFileSync(path.join(proj, SID + '.jsonl'), rec());
  const h2 = await dm.usageScan({ cursorFile: hubFile, hubCursor: r4.cursors });
  ok(h2.since === 'hub' && h2.ndjson.split('\n').filter(Boolean).length === 1 && !fs.existsSync(hubFile), 'one append past the hub\'s cursor ⇒ exactly that event, still no device-side write');
  const h3 = await dm.usageScan({ cursorFile: hubFile, hubCursor: h2.cursors });
  ok(h3.ndjson === '' && h3.since === 'hub', 'the hub advances its own copy (h2\'s map) ⇒ the next walk brings 0 events — no commit on the device at all');
  const caps0 = conn0.info.capabilities;
  conn0.info.capabilities = caps0.filter((c) => c !== 'usage-scan-hub-cursor');
  const h4 = await dm.usageScan({ cursorFile: opCursor, hubCursor: h2.cursors });
  conn0.info.capabilities = caps0;
  ok(h4.since === 'unsupported' && h4.ndjson.split('\n').filter(Boolean).length === 3, 'an older daemon (no capability): it walks from its OWN cursor file (r3\'s — the 3 events since) — the answer says unsupported (the hub says since-unsupported once)', h4.ndjson.split('\n').filter(Boolean).length);
  // 主开发 r16603 (f): one read refused, over the real link: a hub that hears it, a hub put back to an older release (it asks without `saysUnread`), then the newer one again — one agent, each ask answered as it was asked
  {
    const TOTAL = 1400, cxFile = path.join(cxDir, `rollout-2026-08-11T00-00-00-${TID}.jsonl`), from = (await dm.usageScan({ cursorFile: hubFile, hubCursor: h2.cursors })).cursors, rowsOf = (t) => t.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.rid);
    const older = async (cursors) => { const got = []; const r = await dm._streamOp({ op: 'usage-scan', cursorFile: hubFile, hubCursor: true, stdin64: Buffer.from(JSON.stringify(cursors)).toString('base64') }, { onData: (b) => got.push(b), timeoutMs: 60000 }); const lines = Buffer.concat(got).toString('utf8').split('\n').filter(Boolean); let man = null; try { man = JSON.parse(lines[lines.length - 1]); } catch { } return { code: r.code, man: man && man.__cursors__ ? man : null, rows: rowsOf(lines.join('\n')).length }; };
    fs.appendFileSync(OWN, rec()); fs.appendFileSync(cxFile, JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 5 }, total_token_usage: { total_tokens: TOTAL } } } }) + '\n');
    fs.writeFileSync(REFUSE, ''); let u1 = null, o1 = null, u2 = null; try { u1 = await dm.usageScan({ cursorFile: hubFile, hubCursor: from }); o1 = await older(from); u2 = await dm.usageScan({ cursorFile: hubFile, hubCursor: u1.cursors }); } finally { fs.rmSync(REFUSE, { force: true }); }
    const r1 = rowsOf(u1.ndjson), saidOwn = (u) => !!u && u.code === 'EIO' && u.place === OWN && u.more === undefined;
    ok(saidOwn(u1.unread) && r1.length === 1 && r1[0].be === 'codex' && saidOwn(u2.unread) && u2.ndjson === '', `one transcript's read refused, a hub that hears it: named (${JSON.stringify(u1.unread)}), the other agent's new row in, and so at each ask`);
    ok(o1.code === 1 && o1.man === null, `…a hub put back asks the same agent: its walk ends by the refused read (exit ${o1.code}), as an older agent's did, and hands over no cursors`);
    const o2 = await older(u1.cursors), u3 = await dm.usageScan({ cursorFile: hubFile, hubCursor: u1.cursors });
    ok(o2.code === 0 && !!o2.man && !('__unread__' in o2.man) && o2.rows === 1 && u3.unread === false && rowsOf(u3.ndjson).length === 1, `…the disk mended: that file's row comes once to either, the older hub is told nothing of it, the newer one «everything was read»`);
    h2.cursors = u3.cursors;
  }
  // B-41bc unit 3 (主开发 r16491): a storage that refuses, asked of the real daemon: what it could not list is named, the rest is in
  const cxRoot = path.join(home, '.codex', 'sessions');
  if (process.getuid && process.getuid() === 0) console.log('  - SKIP the refused folder: root lists any folder');
  else {
    fs.appendFileSync(path.join(proj, SID + '.jsonl'), rec()); fs.chmodSync(cxRoot, 0); let hx = null; try { hx = await dm.usageScan({ cursorFile: hubFile, hubCursor: h2.cursors }); } finally { fs.chmodSync(cxRoot, 0o755); }
    ok(gateOf(hx.unread) && hx.unread.n === 1 && hx.unread.code === 'EACCES' && hx.unread.place === cxRoot && hx.ndjson.split('\n').filter(Boolean).length === 1, `a sessions folder it may no longer list: named (${JSON.stringify(hx.unread)}), the other agent\'s new row in`);
    const hy = await dm.usageScan({ cursorFile: hubFile, hubCursor: hx.cursors }); ok(hy.unread === false && hy.ndjson === '', 'given back: everything read, no row twice');
  }
}

// capability gate: an old daemon (no usage-scan capability in its hello-ack)
// must throw FAST pre-wire — unknown ops get no reply and would hang the
// request until its timeout. Simulate by masking the live conn's caps.
const conn = await dm.connect();
const realCaps = conn.info.capabilities;
conn.info.capabilities = [];
let gateErr = null;
try { await dm.usageScan(); } catch (e) { gateErr = e; }
conn.info.capabilities = realCaps;
ok(gateOf(gateErr) && verdictOf(/lacks usage-scan/.test(gateErr.message)), 'pre-op capability gate throws fast for old daemons (unknown ops would hang)');

// ── R5 step 1: discovery snapshot runs in a CHILD process — pin that the
// child-served snapshot equals the inline computation over the same fixture
// (forceInline = the fallback lane, exercised so it can't rot). ──
// a realistic tail: the resumed-session id mention extractTailIds looks for
fs.appendFileSync(path.join(proj, SID + '.jsonl'),
  JSON.stringify({ type: 'user', sessionId: SID, timestamp: new Date().toISOString(), message: { role: 'user', content: 'tail marker' } }) + '\n');
const snapChild = await dm.discoverySnapshot();
const snapInline = await dm._request({ op: 'discovery-snapshot', forceInline: true });
ok(snapChild.platform === process.platform && snapInline.platform === process.platform, `the reply says which system answers (${snapChild.platform}): the hub reads ps's text as a proof on a Mac alone`);
ok(!snapChild.error && snapChild.jsonls?.length === 1 && snapChild.jsonls[0].file === SID + '.jsonl',
  `snapshot lists exactly the TOP-LEVEL transcript (subagent files are not resumable sessions) (${snapChild.jsonls?.length})`);
ok(gateOf(Array.isArray(snapChild.codexRollouts)) && snapChild.codexRollouts.length === 1, 'snapshot (child) sees the codex rollout');
const strip = (r) => JSON.stringify({ locks: r.locks, jsonls: r.jsonls, codexRollouts: r.codexRollouts });
ok(strip(snapChild) === strip(snapInline), 'child-served snapshot BYTE-IDENTICAL to the inline fallback (same function, two isolation modes)');
ok(verdictOf(snapChild.jsonls[0].tailIds?.includes(SID)), 'tail-id enrichment survives the child hop');

// ── R5 step 3: discovery.v2 — the DEVICE interprets its own snapshot into
// session cards. Byte-identical to the server doing it (same three shared
// functions), which is what makes the later switchover a transport swap. ──
{
  const { interpretDiscoveryLines, synthesizeDiscoveryLines } = require(REPO + '/src/discovery-facts.js');
  const { claimJsonls } = require(REPO + '/src/session-store.js');
  const viaDevice = await dm.discoveryClaims({ hostId: 'host-t', hostName: 'BoxT' });
  const serverSide = interpretDiscoveryLines(synthesizeDiscoveryLines(snapChild), { hostId: 'host-t', hostName: 'BoxT', claimJsonls });
  ok(!viaDevice.error && verdictOf(Array.isArray(viaDevice.sessions)), 'device answers discovery-claims');
  ok(JSON.stringify(viaDevice.sessions) === JSON.stringify(serverSide),
    `device-computed claims BYTE-IDENTICAL to server-side interpretation (${viaDevice.sessions?.length} cards)`);
  ok(verdictOf(viaDevice.sessions.some((x) => x.sessionId === SID)), 'the fixture transcript appears as a card');
  ok(verdictOf(viaDevice.sessions.some((x) => x.backend === 'codex')), 'the codex rollout appears as a card');
  const caps = (await dm.connect()).info.capabilities;
  const saved = caps.slice();
  (await dm.connect()).info.capabilities = [];
  let gate = null;
  try { await dm.discoveryClaims({}); } catch (e) { gate = e; }
  (await dm.connect()).info.capabilities = saved;
  ok(gateOf(gate) && verdictOf(/lacks discovery-claims/.test(gate.message)), 'discovery-claims is capability-gated (fast fail on old daemons)');
}

// ── B-55ac (主开发 r16325): A FINISHED CARD SAYS WHEN ITS PROCESS STARTED, over the wire. The page's Terminate hands number AND start back,
// so a card without one can end nothing. Two living locks: one states no start (a Mac's: the agent reads it), one states its own;
// and one that a CLI which has ended left, its number another claude's by now ──
{
  const PI = require(REPO + '/src/proc-identity.js'), { isCliProcess } = require(REPO + '/src/cli-identity.js');
  const { endOwn } = heldEnds((name) => ok(false, name));
  const cli = path.join(home, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js');   // an npm-installed claude, as the identity reads it
  write(cli, 'setTimeout(() => {}, 120000);\n');
  const stand = [0, 1, 2].map(() => spawn(process.execPath, [cli], { cwd: home, stdio: 'ignore' }));
  const endBoth = () => { for (const c of stand) endOwn(c, 'a living lock\'s stand-in'); };
  process.on('exit', endBoth);
  for (const end = Date.now() + 15000; Date.now() < end && !stand.every((c) => isCliProcess(c.pid, 'claude'));) await new Promise((r) => setTimeout(r, 20));
  const starts = stand.map((c) => PI.startToken(c.pid)), lock = (c, sid, more) => write(path.join(home, '.claude', 'sessions', `${c.pid}.json`), JSON.stringify({ pid: c.pid, sessionId: sid, cwd: '/w/listed', startedAt: Date.now(), ...more }));
  lock(stand[0], 'conv-bare', {}); lock(stand[1], 'conv-own', { procStart: starts[1].slice(1) });
  lock(stand[2], 'conv-left', { procStart: String(Number(starts[2].slice(1)) - 1) });   // …and one a CLI that has ended left: its number is another claude's now
  const cards = (await dm.discoveryClaims({ hostId: 'host-t', hostName: 'BoxT' })).sessions, of = (sid) => cards.find((s) => s.sessionId === sid) || {};
  ok(/^l\d+$/.test(starts[0]) && of('conv-bare').pid === stand[0].pid && of('conv-bare').pidStart === starts[0] && of('conv-own').pid === stand[1].pid && of('conv-own').pidStart === starts[1], 'each finished card carries its process\'s number and start, whether the lock states one or not');
  ok(of('conv-left').pid === undefined && !cards.some((s) => s.pid === stand[2].pid), 'a lock that states another start than the process under its number: no card of a running conversation');
  ok((await dm.connect()).info.capabilities.includes('discovery-pid-start'), 'the agent says so in its hello (discovery-pid-start): a hub asks an older one for its snapshot');
  endBoth();
  for (const c of stand) if (c.exitCode === null && c.signalCode === null) await new Promise((r) => c.once('exit', r));
  for (const c of stand) fs.rmSync(path.join(home, '.claude', 'sessions', `${c.pid}.json`), { force: true });
}

// ── forced-fallback smoke (design law: fallbacks rot unless exercised) —
// the script-SHIP lane hosts.harvestUsage degrades to when the op is
// unavailable: fsWrite the scanner + runStream it, default cursor. ──
{
  const scannerSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-usage-scan'), 'utf8');
  const scanPath = path.join(home, '.vibespace', 'bin', 'vibespace-usage-scan');
  await dm.fsWrite(scanPath, scannerSrc, { by: 'system:test' });
  const chunks2 = [];
  const r5 = await dm.runStream(process.execPath, [scanPath], { by: 'system:test', onData: (b) => chunks2.push(b) });
  ok(r5.code === 0 && !r5.error, 'ship-lane fallback: scanner runs via fsWrite+runStream');
  const shipEvs = Buffer.concat(chunks2).toString('utf8').split('\n').filter(Boolean);
  ok(shipEvs.length >= 5 && verdictOf(shipEvs.some((l) => JSON.parse(l).be === 'codex')), `ship-lane emits the full fixture incl. codex (${shipEvs.length} events, own default cursor)`);
}

endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
fs.rmSync(home, { recursive: true, force: true });
fs.rmSync(dataDir, { recursive: true, force: true });
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
