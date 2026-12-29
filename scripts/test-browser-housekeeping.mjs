#!/usr/bin/env node
// AGENT BROWSER P5 — THE ACTION TRACE, THE PER-PROFILE SCREENCAST AND THE
// HOUSEKEEPING (docs/design-agent-browser-v2.md §4.5 / §6.4 / §7.1 / §8 step 3,
// D7 / D8 / D35). FAST.
//
//   ① PURE (src/browser-trace.js): the action table (an observation — get /
//      snapshot / launch — is never traced), the redaction (a fill's value and
//      a type's text become «N chars»), the command text, the position kinds,
//      the after-frame pick matrix (settled / latest / same / wait), the
//      retention PLAN (by SIZE only since 2026-09-27: the oldest sessions' frames first, every list kept),
//      the recording gate refusing BY NAME (off / not ours / not local / floor),
//      the sweep SCOPE = exactly the provider rows with `ownsDir: true` with
//      the cloud:* / local-window / cdp / remote records refused `not_ours` as
//      the negative control, the housekeeping verdict that never answers
//      "delete" and names the in-flight grace with its age, forget refused while
//      leased or running, the orphan candidates and the path verdict, the
//      overlay geometry, the tool card's window + command gate.
//   ② THE REAL RECORDER (src/server/browser-trace.js) over a fake bridge and a
//      stub keeper: boot arms one tap per live lease; a traced `command` takes
//      the LAST frame as the before-picture; the after-frame is the first
//      settled one (or the latest by the deadline, or the before-frame itself
//      when nothing repainted); the element box is asked through the runtime
//      as `get box <selector>` under the lease's own session; the entry lands
//      as 0600 files + an index line + a broadcast + a live-view record; the
//      fill's value is absent from EVERY byte on disk; tap-end finalizes what
//      is pending; the lease seam arms and disarms; the setting gates; the
//      sweep removes the oldest sessions' frames by size and keeps every index line; recording
//      starts/stops through the lease's session and is refused below the floor.
//   ③ HOUSEKEEPING on real directories: the panel's rows with their state and
//      why (a cloud row is not-ours), the orphans (a marker dir listed, a
//      registered one and a marker-less one not), forget = RENAME beside +
//      ledger row BEFORE the record goes (refused while leased), orphans
//      adopted / forgotten, the ONE permanent deletion refusing anything that is
//      not a `.forgotten-` directory under the base.
//   ④ THE ROUTES in-process: session-id OR browser-key match, the frame served
//      image/jpeg + nosniff, PATCH's editable fields (an unknown one refused by
//      name), housekeeping / sweep / forget / forgotten-delete, host refused.
//   ⑤ THE REAL KEEPER'S SEAM over the fake `agent-browser`: attach ⇒ the
//      recorder's tap is armed through `onLease`; updateProfile ⇒
//      `profile-updated` with was/now; detach ⇒ the tap is gone; the digest
//      hook is merged into `list()`.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { scratch, deadPort, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // mutant-copy imports scratch.mjs already: no new side effect
import { verdictOf, gateOf } from './lib/check.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const require = createRequire(import.meta.url);
const T = require('../src/browser-trace.js');
const B = require('../src/browser-profiles.js');
const R = require('../src/server/browser-trace.js');
const K = require('../src/server/browser-keeper.js');
const F = require('../src/browser-facts.js');
const express = require('express');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + extra : '')); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 4000, every = 20) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(every); } return pred(); };
const quiet = { log() { }, warn() { }, error() { } };

// ── scratch world ──
const ROOT = scratch('browser-housekeeping');
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const BORN = suiteBirths(ROOT, (c, n, d) => ok(c, n, d && JSON.stringify(d)));   // the stand-in writes the birth of what it starts there; the end of the suite reads them all
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
// The fake agent-browser (the takeover suite's: a daemon that is a real `sleep`).
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + ns); s = { pid: c.pid, profile: process.env.AGENT_BROWSER_PROFILE || null }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'get' && b === 'box') { out({ success: true, data: { x: 10, y: 20, width: 100, height: 30 } }); process.exit(0); }
if (a === 'record') { fs.appendFileSync(path.join(st, 'records.log'), JSON.stringify({ argv, ns, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n'); out({ success: true, data: {} }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && signalBorn(s.pid, 'SIGKILL')) closed = 1; try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const servers = [];
let realKeeper = null;
function cleanup() { try { realKeeper?.shutdown?.(); } catch { } for (const s of servers) { try { s.close(); } catch { } } fs.rmSync(ROOT, { recursive: true, force: true }); }
BORN.arm(cleanup);   // every road out (an exit, a throw, a signal): what still runs is ended by its birth first, then the folder goes

const KEY_A = 'bk-0000000a', KEY_B = 'bk-0000000b';
let clock = Date.now(); // the injected clock starts at the real one: the directories the suite creates carry REAL mtimes, and their age is measured against this clock (no calendar date is pinned)
const now = () => clock;
const jpeg = (tag) => Buffer.from('JPEG-BYTES-' + tag).toString('base64');

// ═══ ① PURE ═══════════════════════════════════════════════════════════════
console.log('— ① the trace model, the retention plan, the recording gate, the sweep scope (PURE)');
{
  ok(T.classifyAction('click') === 'target' && T.classifyAction('press') === 'keys' && T.classifyAction('mousemove') === 'point' && T.classifyAction('scroll') === 'scroll' && T.classifyAction('navigate') === 'navigation', 'the action table names the kind of position each traced action records');
  ok(T.classifyAction('get') === null && T.classifyAction('snapshot') === null && T.classifyAction('launch') === null && T.classifyAction('boundingbox') === null && T.classifyAction('screenshot') === null, 'an OBSERVATION (get / snapshot / launch / boundingbox / screenshot) is never traced');
  ok(gateOf(T.isTracedCommand({ type: 'command', id: 'c1', action: 'click' })) && !T.isTracedCommand({ type: 'command', id: 'c2', action: 'launch' }) && !T.isTracedCommand({ type: 'result', id: 'c1', action: 'click' }) && !T.isTracedCommand({ type: 'command', action: 'click' }), 'a traced command is a `command` record with an id and a traced action');
  const rf = T.redactParams('fill', { selector: '#pw', value: 'hunter2', id: 'x', action: 'fill' });
  ok(rf.value === '«7 chars»' && rf.selector === '#pw' && rf.id === undefined && rf.action === undefined, "a fill's value is replaced by its length (the §3.7 audit rule applies to the trace)");
  ok(T.redactParams('type', { text: 'こんにちは' }).text === '«5 chars»', "a type's text too — counted in code points");
  ok(T.redactParams('upload', { files: ['/home/u/secret-dir/report.pdf'] }).files[0] === 'report.pdf', 'an upload keeps the file NAME, never its path');
  // 2026-09-21 (the verifier's finding): a secret typed key-by-key or chosen from a list was stored verbatim
  ok(T.redactParams('press', { key: 'h' }).key === '«1 key»' && T.redactParams('keydown', { key: 'ü' }).key === '«1 key»' && T.redactParams('keyup', { key: '7' }).key === '«1 key»', 'a single-character press / keydown / keyup is «1 key» — a secret typed one key at a time leaves no characters behind');
  ok(T.redactParams('press', { key: 'Enter' }).key === 'Enter' && T.redactParams('press', { key: 'Control+a' }).key === 'Control+a', 'a NAMED key or chord stays (a gesture, not content)');
  ok(T.redactParams('select', { selector: '#plan', value: 'gold-tier' }).value === '«9 chars»' && T.redactParams('select', { selector: '#plan', values: ['a', 'b'] }).values === '«2 values»' && T.redactParams('select', { selector: '#plan', label: 'Secret option' }).label === '«13 chars»' && T.redactParams('select', { selector: '#plan', value: 'x' }).selector === '#plan', 'a select\'s value / values / label are lengths; its selector stays');
  ok(T.commandText('press', T.redactParams('press', { key: 'h' })) === 'agent-browser press «1 key»' || verdictOf(/«1 key»/.test(T.commandText('press', T.redactParams('press', { key: 'h' })))), 'the command text is rebuilt from the REDACTED params');
  ok(T.commandText('fill', rf) === 'agent-browser fill #pw «7 chars»' && T.commandText('click', { selector: '@e1' }) === 'agent-browser click @e1' && T.commandText('mouseclick', { x: 12, y: 34 }) === 'agent-browser mouseclick 12 34', 'the command text is rebuilt from the REDACTED params');
  ok(T.positionOf({ kind: 'point', params: { x: 3, y: 4 } }).kind === 'point' && T.positionOf({ kind: 'point', params: {} }).kind === 'input', 'a point needs coordinates; without them the position says so');
  const pb = T.positionOf({ kind: 'target', params: { selector: '#go' }, box: { x: 1, y: 2, width: 3, height: 4 } });
  ok(pb.kind === 'box' && pb.selector === '#go' && pb.box.width === 3, 'a target with a resolved box is a box');
  ok(T.positionOf({ kind: 'target', params: { selector: '#go' }, boxWhy: 'timed out' }).why === 'timed out' && T.positionOf({ kind: 'target', params: { selector: '#go' } }).box === null, 'a target without one says why');
  ok(T.positionOf({ kind: 'keys', params: { key: 'Enter' } }).keys === 'Enter' && T.positionOf({ kind: 'navigation', params: { url: 'https://x.test' } }).url === 'https://x.test' && T.positionOf({ kind: 'scroll', params: { direction: 'up', amount: 300 } }).amount === 300, 'keys / navigation / scroll positions');
  ok(T.resultOk({ success: false, data: { ok: true } }) === true && T.resultOk({ success: true, error: 'boom' }) === false && T.resultError({ error: { message: 'x' } }) === 'x' && T.resultOk(null) === null, 'a result is judged by its ERROR, never by `success` (false on every 0.32.0 result)');
  // the after-frame pick
  const frames = [{ at: 1100, seq: 2 }, { at: 1450, seq: 3 }];
  ok(T.afterFramePick({ resultAt: 1000, frames, beforeSeq: 1, now: 1460 }).pick === 'frame' && T.afterFramePick({ resultAt: 1000, frames, beforeSeq: 1, now: 1460 }).index === 1, 'the after-frame is the first one ≥ settle after the result');
  ok(T.afterFramePick({ resultAt: 1000, frames: [frames[0]], beforeSeq: 1, now: 1300 }).pick === 'wait', '…before the deadline with no settled frame: wait');
  const late = T.afterFramePick({ resultAt: 1000, frames: [frames[0]], beforeSeq: 1, now: 2600 });
  ok(late.pick === 'latest' && late.index === 0 && late.same === false, '…past the deadline: the latest frame seen');
  const same = T.afterFramePick({ resultAt: 1000, frames: [{ at: 1100, seq: 1 }], beforeSeq: 1, now: 2600 });
  ok(same.pick === 'latest' && same.same === true && T.afterFramePick({ resultAt: 1000, frames: [], now: 2600 }).same === true, '…and a page that did not repaint is marked `same`');
  const e = T.entryFor({ id: 'tr-0123456789ab', at: 5, sessionId: 's1', browserKey: KEY_A, profileId: 'bp-00000001', command: { action: 'fill', params: { selector: '#pw', value: 'hunter2' } }, result: { duration_ms: 12 }, position: pb });
  ok(e.scope === 'bp-00000001' && e.kind === 'target' && e.params.value === '«7 chars»' && !JSON.stringify(e).includes('hunter2') && e.durationMs === 12 && e.ok === true, 'the entry never carries the fill value; it carries the scope, the kind, the duration');
  ok(T.entryFor({ id: 'tr-0123456789ab', at: 5, command: { action: 'click', params: {} } }).scope === T.EPHEMERAL_SCOPE, 'no profile ⇒ the ephemeral scope');
  ok(gateOf(T.isEntryId('tr-0123456789ab')) && !T.isEntryId('tr-01') && !T.isEntryId('../x') && T.mintEntryId('ABCDEF0123456789') === 'tr-abcdef012345', 'entry ids are a closed shape');
  ok(T.timelineLabel(e) === 'fill #pw' && T.timelineLabel({ action: 'press', position: { kind: 'keys', keys: 'Enter' } }) === 'press Enter' && T.timelineLabel({ action: 'click', ok: false, position: { kind: 'point', x: 1, y: 2 } }) === 'click 1,2 ✗', 'the one-line label');
  ok(gateOf(T.commandDrivesBrowser('agent-browser click #go')) && gateOf(T.commandDrivesBrowser('cd /x && vibespace-browser -- fill #a b')) && !T.commandDrivesBrowser('ls -la') && !T.commandDrivesBrowser('cat agent-browser.log'), 'the tool card gates its entry on a command that DRIVES the browser');
  const w = T.traceWindowFor({ ts: 10000, nextTs: 15000, now: 99999 });
  ok(w.from === 8000 && w.to === 17000 && T.traceWindowFor({ ts: 10000, now: 11000 }).to === 12000 && T.traceWindowFor({ ts: 10000, now: 50000 }).to === 50000, "the card's window: 2 s before the call, to the next message + 2 s (or now)");
  ok(T.entriesInWindow([{ sessionId: 's1', at: 5, profileId: null }, { sessionId: 's2', at: 6 }], { sessionId: 's1', from: 0, to: 10 }).length === 1 && T.entriesInWindow([{ sessionId: 's1', at: 5, profileId: 'bp-1' }], { profileId: null }).length === 0, 'entriesInWindow filters by session / window / scope');
  const g = T.overlayGeometry({ position: { kind: 'point', x: 100, y: 50 }, frame: { w: 1000, h: 500, scale: 1, scrollX: 0, scrollY: 0 }, drawn: { left: 0, top: 0, width: 500, height: 250 } });
  ok(gateOf(g) && g.shape === 'dot' && g.left === 50 && g.top === 25, 'the overlay maps a CSS-px point into the drawn picture');
  const gr = T.overlayGeometry({ position: { kind: 'box', box: { x: 10, y: 10, width: 100, height: 20 } }, frame: { w: 1000, h: 500, scale: 2 }, drawn: { left: 0, top: 0, width: 1000, height: 500 } });
  ok(gateOf(gr) && gr.shape === 'rect' && gr.left === 20 && gr.width === 200 && T.overlayGeometry({ position: { kind: 'keys' }, frame: { w: 1, h: 1 }, drawn: { width: 1, height: 1 } }) === null, '…a box scales by the page scale factor; keys draw nothing');
  // retention BY SIZE ONLY (2026-09-27, the owner): the oldest sessions' FRAMES first, every list kept, no age rule —
  // the session / plan / control legs live in test-browser-sessions; this is the digest the panel relies on
  const MB = 1048576, DAY = 86400000;
  const plan = T.traceSizePlan({ scopes: [{ key: 'bp-00000001', sessions: [{ id: 'bs-00000001', startAt: 0, open: false, entries: [{ id: 'tr-000000000001', at: 0, frameBytes: 10, listBytes: 600 }] }, { id: 'bs-00000002', startAt: 2, open: false, entries: [{ id: 'tr-000000000002', at: 2, frameBytes: 150 * MB, listBytes: 600 }, { id: 'tr-000000000003', at: 3, frameBytes: 100 * MB, listBytes: 600 }] }] }, { key: T.EPHEMERAL_SCOPE, sessions: [] }], bytesPerScope: 64 * MB });
  ok(plan.removeFrames.length === 3 && plan.removeFrames.map((r) => r.id).join() === 'tr-000000000001,tr-000000000002,tr-000000000003' && verdictOf(plan.removeFrames.every((r) => /over 64 MB for this profile — the oldest session's frames go first; its action list is kept/.test(r.why))), 'over 64 MB: the oldest session\'s frames first, then the next session\'s — every removal names its rule');
  ok(plan.kept.length === 2 && plan.kept[0].used === 1800 && plan.kept[0].listBytes === 1800 && plan.kept[1].used === 0 && plan.bytesRemoved === 10 + 250 * MB && !('remove' in plan), 'every scope says what it holds; only FRAMES are ever planned away (the lists stay: 1800 B)');
  ok(T.traceSizePlan({ scopes: [{ key: 'x', sessions: [{ id: 'bs-00000003', startAt: 0, open: false, entries: [{ id: 'a', at: 0, frameBytes: 1, listBytes: 1 }] }] }] }).removeFrames.length === 0 && T.TRACE_BYTES_PER_PROFILE === 1073741824, 'nothing within the 1 GiB default is ever removed, however old');
  // recording (D7): refused BY NAME
  const chrom = { id: 'bp-00000001', label: 'Work', provider: 'chromium', dir: '/d', record: true, host: null };
  ok(T.recordingVerdict({ version: '0.38.0', profile: { ...chrom, record: false } }).code === 'recording_off', 'recording is a per-profile OPT-IN');
  ok(T.recordingVerdict({ version: '0.38.0', profile: { ...chrom, provider: 'cdp' } }).code === 'recording_not_ours', 'a browser nobody of ours starts cannot be recorded');
  ok(T.recordingVerdict({ version: '0.38.0', profile: { ...chrom, host: 'h1' } }).code === 'recording_not_local', 'a paired-machine profile: local-only in this release');
  ok(T.recordingVerdict({ version: '0.32.0', profile: chrom }).code === 'recording_floor' && gateOf(/0\.37\.0/.test(T.recordingVerdict({ version: '0.32.0', profile: chrom }).error)) && T.recordingVerdict({ version: undefined, profile: chrom }).code === 'recording_floor', 'below 0.37.0 (record start) the refusal names the floor; unknown version too');
  ok(verdictOf(T.recordingVerdict({ version: '0.38.0', profile: chrom }).ok), '…and 0.38.0 with record on is ok');
  ok(gateOf(T.isRecordingFile('sess-1-1700000000000.webm')) && !T.isRecordingFile('../x.webm') && !T.isRecordingFile('a.txt') && T.recordingFileFor({ profileId: 'bp-00000001', sessionId: 'sess/1', at: 5 }) === 'bp-00000001/sess_1-5.webm', 'recording file names are a closed shape');
  // the sweep scope (§7.1): EXACTLY the ownsDir rows — negative control the cloud:* / local-window / cdp / remote records
  const onePerRow = B.providerRows().map((r) => ({ id: 'bp-' + r.id.replace(/[^a-z]/g, '').padEnd(8, '0').slice(0, 8), label: r.id, provider: r.id, dir: '/d/' + r.id, host: null }));
  const expected = B.providerRows().filter((r) => r.ownsDir).map((r) => r.id).sort();
  const got = T.sweepScope(onePerRow).map((p) => p.provider).sort();
  ok(JSON.stringify(got) === JSON.stringify(expected) && gateOf(expected.includes('chromium')) && !expected.includes('cloak') && !expected.includes('cdp') && !expected.includes('local-window') && !expected.some((x) => x.startsWith('cloud:')), `the sweep's scope IS the ownsDir rows: ${expected.join(', ')}`);
  ok(T.sweepScope([{ ...chrom, host: 'h1' }]).length === 0, 'a chromium profile on a paired machine is not in scope either — that directory is that machine\'s');
  for (const prov of ['cloud:browserbase', 'local-window', 'cdp']) { const v = T.queueVerdict({ ...chrom, provider: prov }); ok(!v.ok && v.code === 'not_ours' && verdictOf(/not a directory we own|ownsDir/.test(v.error)), `queuing a ${prov} record for the sweep is refused not_ours (negative control)`); }
  ok(T.queueVerdict({ ...chrom, provider: 'nope' }).code === 'not_ours' && T.queueVerdict({ ...chrom, host: 'h1' }).code === 'not_ours' && T.queueVerdict({ ...chrom, dir: '' }).code === 'not_ours' && verdictOf(T.queueVerdict(chrom).ok), 'unknown provider / remote / no dir refused; a local chromium is ours');
  // the housekeeping verdict never answers "delete"
  const t0 = 100 * DAY;
  const rows = T.housekeepingVerdict({ profiles: [chrom, { ...chrom, id: 'bp-00000002', label: 'Held' }, { ...chrom, id: 'bp-00000003', label: 'Live' }, { ...chrom, id: 'bp-00000004', label: 'Fresh', lastUsedAt: t0 - 60000 }, { ...chrom, id: 'bp-00000005', label: 'Old', lastUsedAt: t0 - 40 * DAY }, { ...chrom, id: 'bp-00000006', label: 'Cloud', provider: 'cloud:browserbase' }], leases: [{ profileId: 'bp-00000002', browserKey: KEY_A }], browsers: { 'bp-00000003': { state: 'ready', pid: 1 } }, dirFacts: { 'bp-00000001': { bytes: 4096, mtime: t0 - 3 * 3600000 } }, now: t0 });
  const by = Object.fromEntries(rows.map((r) => [r.label, r]));
  ok(verdictOf(rows.every((r) => r.state !== 'delete' && !/delete/.test(r.state))), 'no row is ever "delete" (D8: deletion is a human act)');
  // r14992 (the owner: «after pressing Stop the row still shows running»): «Held» is a LEASE with NO live browser — a person's Stop
  // leaves the conversations' leases — so it says 'held' (its browser stopped), never 'in-use' («1 conversation uses it»); a lease
  // beside a LIVE browser stays 'in-use' (the census below and ③'s Work row); neither may be forgotten
  ok(by.Held.state === 'held' && by.Held.canForget === false && gateOf(/its browser is stopped; held by 1 session/.test(by.Held.why)) && by.Live.state === 'live' && by.Live.canForget === false, 'held / live rows say so and cannot be forgotten — a lease with no live browser is «held», its browser stopped');
  {   // RED CONTROL (r14992): the release's verdict line (the lease decides first, live or not) put back on a copy — the same «Held» row reads 'in-use'
    const REPO_HK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const TR = mutantCopies('hk-held-first', REPO_HK).load('src/browser-trace.js', anchored(fs.readFileSync(path.join(REPO_HK, 'src/browser-trace.js'), 'utf8'), "    if (held && live) return { ...base, state: 'in-use',", "    if (held) return { ...base, state: 'in-use',", 'r14992 red: the lease first'), 'held-first');
    const redHeld = TR.housekeepingVerdict({ profiles: [{ ...chrom, id: 'bp-00000002', label: 'Held' }], leases: [{ profileId: 'bp-00000002', browserKey: KEY_A }], browsers: {}, now: t0 })[0];
    ok(!!redHeld && redHeld.state === 'in-use' && /attached by 1 session/.test(redHeld.why), `RED CONTROL (r14992): the release's line (the lease first) says the same stopped «Held» row is 'in-use' — «${redHeld ? redHeld.why : 'no row'}»`);
  }
  // r15335 (the whole-train review): …and never over a record that says itself that the browser may still run. The row says what the record
  // says, the lease alone («in use»); the press's answer and its toast follow the same judge. (The real keeper's records: test-browser-paired-running)
  {
    const HP = 'bp-00000002';
    const REPO_MR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const read = (f) => fs.readFileSync(path.join(REPO_MR, f), 'utf8'), src = read('src/browser-trace.js');
    const TV = await import(new URL('../src/lib/browser-trace-view.js', import.meta.url).href);
    const MAY = {
      'its machine could not be asked': { state: 'stopped', stoppedBy: 'user', lastError: 'h1 could not be asked to stop it (no answer) — the browser may still run there' },
      'its stop failed there': { state: 'stopped', stoppedBy: 'user', lastError: 'h1: its stop failed (close --all failed) — the browser may still run there' },
      'it survived the stop there': { state: 'stopped', stoppedBy: 'user', lastError: 'h1: its browser is still running there after the stop (pid 7) — nothing was freed' },
      'its machine was silent at a start of VibeSpace': { state: 'stopped', lastError: 'h1 could not be asked (no answer)' },
      'whether it runs was not read (2.369.454\'s words, kept on disk)': { state: 'stopped', lastError: 'h1 could not read whether its browser runs (its browser tool did not answer)' },
      'the answer at a start of VibeSpace was not read (r15371)': { state: 'stopped', lastError: 'whether its browser still runs on h1 could not be read — its next start finds it again if it does' },
      'a Stop left its process standing': { state: 'failed', standing: true, stoppedBy: 'user', lastError: 'daemon pid 7 survived SIGKILL' },
      'its start there was cut at our own bound (r15352)': { state: 'failed', openLeft: { what: 'late', kind: 'named' }, lastError: 'h1: the browser did not start in time: its driver gave no answer within 60 seconds of the start, and VibeSpace waits no longer' },
      'a start was refused over it': { state: 'failed', joinRefused: 'no_cdp', lastError: 'h1: its browser runs on this machine and did not state its address' },
    };
    const ENDED = {
      'no record': null, 'stopped by the person': { state: 'stopped', stoppedBy: 'user', lastError: null }, 'the idle clock': { state: 'stopped', stoppedBy: 'idle', lastError: 'stopped after 30 min with no lease (idle timeout)' },
      'a start here whose driver was ended': { state: 'failed', openLeft: { what: 'ended', kind: 'named' }, lastError: 'the browser did not start: Chrome not found' },
      'a start that failed': { state: 'failed', lastError: 'the browser did not start: Chrome not found' }, 'its machine says it is gone': { state: 'stopped', lastError: 'h1 reports the browser daemon gone' },
    };
    const rowOf = (Mod, rec) => Mod.housekeepingVerdict({ profiles: [{ ...chrom, id: HP, label: 'There', host: 'h1', dir: null }], leases: [{ profileId: HP, browserKey: KEY_A }], browsers: rec ? { [HP]: rec } : {}, now: t0 })[0];
    const said = (rec) => { const r = rowOf(T, rec); return `${r.state} · ${TV.rowWhyText(r)} · ${TV.stopToastOf({ browser: rec }, 'There').text}`; };
    const may = Object.entries(MAY).filter(([, rec]) => { const r = rowOf(T, rec); return !(r.state === 'in-use' && r.live === false && r.mayRun === true && r.canForget === false && r.why === `attached by 1 session(s) — ${rec.lastError}` && TV.rowWhyText(r) === '1 conversation uses it · its browser may still be running' && !/^Stopped /.test(TV.stopToastOf({ browser: rec }, 'There').text)); });
    ok(may.length === 0, `r15335: a held row whose record says that the browser may still run says what the record says, never «stopped» (${Object.keys(MAY).length} such records; the toast too)`, may.map(([k, rec]) => `${k}: ${said(rec)}`).join('\n    '));
    const ended = Object.entries(ENDED).filter(([, rec]) => { const r = rowOf(T, rec); return !(r.state === 'held' && r.mayRun === undefined && /^its browser is stopped; held by 1 session/.test(r.why)); });
    ok(ended.length === 0, `…and one with nothing against it keeps «its browser is stopped» (${Object.keys(ENDED).length} records)`, ended.map(([k, rec]) => `${k}: ${said(rec)}`).join('\n    '));
    const TS = mutantCopies('hk-may-run', REPO_MR).load('src/browser-trace.js', anchored(src, '    const mayRun = held ? mayRunText(br) : null;', '    const mayRun = null;', 'r15335 red: the record not read'), 'record-not-read');
    const redMay = Object.values(MAY).map((rec) => rowOf(TS, rec));
    ok(redMay.every((r) => r.state === 'held' && /^its browser is stopped/.test(r.why)), 'r15335 RED (the record not read, a copy): each of them reads «its browser is stopped»', redMay.map((r) => r.why).join('\n    '));
    const TW = mutantCopies('hk-may-run-word', REPO_MR).load('src/browser-trace.js', anchored(src, "'whether its browser still runs', ", '', 'r15396 red: the tenth word not known'), 'tenth-word');
    const redWord = Object.entries(MAY).filter(([, rec]) => rowOf(TW, rec).mayRun !== true).map(([k]) => k);
    ok(redWord.length === 1 && /was not read \(r15371\)$/.test(redWord[0]), 'r15396 RED (that word not known, a copy): the record whose machine\'s answer was not read is the one that reads «its browser is stopped»', redWord.join(', '));
    // THE PRESS's OWN ANSWER (the view's function, cut out of its source): the row is patched only by a record that reads stopped and says nothing against it
    const vsrc = read('src/lib/browser-trace-view.js'), at = vsrc.indexOf('  function stoppedNow(id, res) {'), fnText = vsrc.slice(at, vsrc.indexOf('\n  }\n', at) + 5);
    const press = (text, rec) => { const row = { id: HP, live: true, state: 'in-use', held: 1 }; let drawn = 0; new Function('st', 'render', 'mayRunText', `${text}\nreturn stoppedNow;`)({ view: { profiles: [row] } }, () => { drawn++; }, T.mayRunText)(HP, { browser: rec }); return `${row.state}/${row.live}/${drawn}`; };
    const answers = { stopped: press(fnText, ENDED['stopped by the person']), idle: press(fnText, ENDED['the idle clock']), notAsked: press(fnText, MAY['its machine could not be asked']), failed: press(fnText, MAY['a Stop left its process standing']), starting: press(fnText, { state: 'starting', lastError: null }), none: press(fnText, null) };
    const WAS = 'in-use/true/0', PATCHED = 'held/false/1';
    ok(at > 0 && JSON.stringify(answers) === JSON.stringify({ stopped: PATCHED, idle: PATCHED, notAsked: WAS, failed: WAS, starting: WAS, none: WAS }), 'r15335: the press\'s own answer moves its row only where the replied record reads stopped; the others leave it to the re-read', JSON.stringify(answers));
    const wasText = anchored(fnText, "if (!b || b.state !== 'stopped' || mayRunText(b)) return;", "if (!b || b.state === 'failed') return;", 'r15335 red: the answer as it was read');
    ok(press(wasText, MAY['its machine could not be asked']) === PATCHED && press(wasText, { state: 'starting', lastError: null }) === PATCHED, 'r15335 RED (the condition as it was, a copy): a Stop its machine never got reads «stopped · held by a conversation» at once');
    // the judge reads the keeper's own sentences: one written anew there with other words is red here
    const code = [read('src/server/browser-keeper.js'), read('src/browser-serve.js')].join('\n').split('\n').filter((l) => !/^\s*(\*|\/\*|\/\/)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, ''));
    const lost = T.MAY_RUN_WORDS.filter((x) => !code.some((l) => l.includes(x)));
    const KEPT = ['could not read whether'];   // no sentence of today: 2.369.454 wrote it, and a stopped browser's record still says it after the update
    ok(T.MAY_RUN_WORDS.length === 10 && JSON.stringify(lost) === JSON.stringify(KEPT), `r15335: each of the ${T.MAY_RUN_WORDS.length} words the judge looks for stands in a sentence of the keeper or of the machine's op, or is one 2.369.454 left on disk (${KEPT.join(', ')})`, lost.join(', '));
    const TK = mutantCopies('hk-kept-word', REPO_MR).load('src/browser-trace.js', anchored(src, "'could not read whether', ", '', 'the kept word dropped'), 'kept-word');
    const redKept = Object.entries(MAY).filter(([, rec]) => rowOf(TK, rec).mayRun !== true).map(([k]) => k);
    ok(redKept.length === 1 && /kept on disk/.test(redKept[0]), 'RED (the kept word dropped, a copy): the record 2.369.454 wrote is the one that reads «its browser is stopped»', redKept.join(', '));
  }
  ok(by.Fresh.state === 'recent' && verdictOf(/written 1 min ago — may be in flight \(grace 10 min\)/.test(by.Fresh.why)), 'a directory written inside the grace window is spared WITH its age');
  ok(by.Old.state === 'stale' && gateOf(/unused for 40 d/.test(by.Old.why)) && verdictOf(/never deleted by itself/.test(by.Old.why)), 'a stale row is listed, never deleted by itself');
  ok(by.Work.state === 'kept' && by.Work.bytes === 4096 && verdictOf(/last used 3 h ago/.test(by.Work.why)), 'a kept row carries its size and its age');
  ok(by.Cloud.state === 'not-ours' && by.Cloud.canForget === false && by.Cloud.bytes === null, 'a cloud row is not ours — no size, no forget');
  // 2026-09-28 (the naive-user verifier): the PANEL words each row from its structure in the device's language — the
  // server's `why` ("attached by 1 session(s)", "last used 3 h ago") is the agent's / the CLI's and never reaches the row
  {
    const TV = await import(new URL('../src/lib/browser-trace-view.js', import.meta.url).href);
    const w = Object.fromEntries(rows.map((r) => [r.label, TV.rowWhyText(r)]));
    const unstable = TV.rowWhyText({ state: 'live', held: 0, browserClosed: 'browser_unstable', closedHow: 'failing', ageMs: 0 });
    // r14992: «Held» is a lease with NO live browser ⇒ its why says STOPPED and who holds it; a lease beside a LIVE browser keeps the old words
    ok(w.Held === 'its browser is stopped; 1 conversation holds it — its next command starts it again' && TV.rowWhyText({ state: 'held', held: 3, live: false }) === 'its browser is stopped; 3 conversations hold it — their next command starts it again' && TV.rowWhyText({ state: 'in-use', held: 1, live: true }) === '1 conversation uses it' && w.Live === 'its browser is running' && w.Fresh === 'written 1 min ago; it may still be in use' && w.Old === 'unused for 40 days; listed, never deleted by itself' && w.Work === 'last used 3 h ago' && gateOf(/only listed/.test(w.Cloud)) && gateOf(/could not be started/.test(unstable)) && verdictOf(rows.every((r) => !/SERVER SENTENCE/.test(TV.rowWhyText({ ...r, why: 'SERVER SENTENCE' })))),
      'the panel\'s row words come from the row\'s STRUCTURE (held, live, age, the unstable kind) — never the server\'s English why', w);
    // row B-e523: a closed browser whose program is older than its profile: never «the next command starts it again»
    const shut = T.housekeepingVerdict({ profiles: [chrom], browsers: { [chrom.id]: { profileId: chrom.id, state: 'ready', pid: 1, browser: null, closed: { code: 'browser_engine_older', at: 1 } } }, leases: [], dirFacts: {}, now: t0 })[0];
    ok(shut.browserClosed === 'browser_engine_older' && [shut.why, TV.rowWhyText({ ...shut, held: 0 })].every((s) => /too old for the profile|is older than the one that last opened the profile/.test(s) && !/next command/.test(s)), 'a closed browser whose program is too old for its profile says so, to its agent and on its row', [shut.why, TV.rowWhyText({ ...shut, held: 0 })]);
    const waits = T.housekeepingVerdict({ profiles: [{ ...chrom, buildMissing: { code: 'browser_engine_older' } }], browsers: {}, leases: [{ profileId: chrom.id }], dirFacts: {}, now: t0 })[0];
    ok(waits.state === 'held' && [waits.why, TV.rowWhyText({ ...waits, buildMissing: { code: 'browser_engine_older' } })].every((s) => /another build/.test(s) && !/next command/.test(s)), '…and so does one that is stopped and held by a conversation: its next command starts nothing', [waits.why, TV.rowWhyText({ ...waits, buildMissing: { code: 'browser_engine_older' } })]);
    // B-346d law 2: an ephemeral browser whose daemon ended BEFORE its idle timeout (the keeper's `endedEarly` on its row) is never
    // «idled out» on its chip; one quiet past its idle timeout still is
    const early = TV.ephemeralStateText({ state: 'stopped', stoppedBy: 'idle', endedEarly: { withinMs: 65000, idleMs: 900000 } });
    const idled = TV.ephemeralStateText({ state: 'stopped', stoppedBy: 'idle', endedEarly: null });
    ok(early === 'found gone early' && idled === 'idled out', `B-346d law 2: the Housekeeping chip of a daemon found gone before its idle timeout says «${early}», never «idled out»; a real idle-out still says «${idled}»`);
  }
  ok(T.forgetVerdict({ profile: chrom, leases: [{ profileId: 'bp-00000001', browserKey: KEY_A }] }).code === 'leased' && T.forgetVerdict({ profile: chrom, browsers: { 'bp-00000001': { state: 'ready', pid: 2 } } }).code === 'running' && T.forgetVerdict({ profile: { ...chrom, provider: 'cdp' } }).code === 'not_ours' && verdictOf(T.forgetVerdict({ profile: chrom }).ok), 'forget is refused while leased / running / not ours');
  ok(T.forgottenDirName('/h/.agent-browser/x', 5) === '/h/.agent-browser/x.forgotten-5' && gateOf(T.isForgottenName('/h/.agent-browser/x.forgotten-5')) && !T.isForgottenName('/h/.agent-browser/x'), 'a forgotten directory is renamed beside itself');
  const cands = T.orphanCandidates({ base: '/h/.agent-browser', registeredDirs: ['/h/.agent-browser/known'], now: t0, names: [{ name: 'known', isDir: true, markers: ['Default'], mtime: 1 }, { name: 'orphan', isDir: true, markers: ['Local State'], mtime: t0 - DAY }, { name: 'plain', isDir: true, markers: [], mtime: 1 }, { name: 'x.forgotten-1', isDir: true, markers: ['Default'], mtime: 1 }, { name: 'file', isDir: false, markers: ['Default'], mtime: 1 }] });
  ok(cands.length === 1 && cands[0].name === 'orphan' && cands[0].dir === '/h/.agent-browser/orphan' && cands[0].ageMs === DAY, 'an orphan is a marker-carrying dir no record names — registered / marker-less / forgotten / files are not');
  ok(gateOf(T.orphanPathVerdict({ dir: '/h/.agent-browser/o', base: '/h/.agent-browser' }).ok) && T.orphanPathVerdict({ dir: '/h/.agent-browser/../etc', base: '/h/.agent-browser' }).code === 'not_ours' && T.orphanPathVerdict({ dir: '/h/.agent-browser/a/b', base: '/h/.agent-browser' }).code === 'not_ours' && T.orphanPathVerdict({ dir: '/etc', base: '/h/.agent-browser' }).code === 'not_ours' && T.orphanPathVerdict({ dir: '/h/.agent-browser/o.forgotten-1', base: '/h/.agent-browser' }).code === 'bad-request', 'only a top-level directory under the base may be adopted or forgotten');
  ok(T.scopeDigest([{ at: 5, before: { bytes: 10 }, after: { bytes: 20 } }, { at: 9, before: { bytes: 1 } }]).bytes === 31 && T.scopeDigest([]).n === 0, 'the per-scope digest sums the frames');
}

// ═══ ② THE REAL RECORDER over a fake bridge + a stub keeper ═══════════════
console.log('— ② the recorder: before/after frames, the box probe, the files, the seam, the sweep, the recording');
const P1 = 'bp-00000001', P2 = 'bp-00000002', P3 = 'bp-00000003';
const AB = path.join(HOME, '.agent-browser');
const dirOf = (n) => path.join(AB, n);
const profiles = [
  { id: P1, label: 'Work', provider: 'chromium', dir: dirOf('work'), record: false, lastUsedAt: clock - 3600000, host: null, notes: '' },
  { id: P2, label: 'Cloud', provider: 'cloud:browserbase', dir: null, record: false, lastUsedAt: 0, host: null, notes: '' },
  { id: P3, label: 'Idle', provider: 'chromium', dir: dirOf('idle'), record: false, lastUsedAt: clock - 40 * 86400000, host: null, notes: '' },
];
for (const d of ['work', 'idle', 'orphan-one', 'plain']) fs.mkdirSync(dirOf(d), { recursive: true });
fs.writeFileSync(path.join(dirOf('work'), 'Local State'), '{}'); fs.mkdirSync(path.join(dirOf('idle'), 'Default'));
fs.utimesSync(dirOf('idle'), (clock - 40 * 86400000) / 1000, (clock - 40 * 86400000) / 1000); // the Idle profile's directory was last written 40 days ago
fs.writeFileSync(path.join(dirOf('orphan-one'), 'Local State'), '{}'); fs.writeFileSync(path.join(dirOf('orphan-one'), 'cookie'), 'x'.repeat(100));
fs.writeFileSync(path.join(dirOf('plain'), 'readme'), 'not a profile');
const reg = { profiles, leases: [{ profileId: P1, browserKey: KEY_A, sessionId: 'sess-1' }], browsers: { [P1]: { state: 'ready', pid: 1 } }, pins: {} };
const leaseFns = new Set(), digestFns = new Set();
const execLog = [];
let version = '0.38.0';
let recordAnswer = { ok: true, json: { success: true } };
const stubKeeper = {
  profile: (id) => profiles.find((p) => p.id === id) || null,
  browserOf: (id) => reg.browsers[id] || null,
  leasesOn: (id) => reg.leases.filter((l) => l.profileId === id),
  _reg: () => reg,
  onLease: (fn) => { leaseFns.add(fn); return () => leaseFns.delete(fn); },
  addDigest: (fn) => { digestFns.add(fn); return () => digestFns.delete(fn); },
  list: () => ({ profiles: profiles.slice(), ...Object.assign({}, ...[...digestFns].map((f) => f())) }),
  removeProfile: (id) => { const i = profiles.findIndex((p) => p.id === id); if (i < 0) throw Object.assign(new Error('no profile'), { code: 'not-found' }); const p = profiles[i]; profiles.splice(i, 1); return { removed: id, dir: p.dir }; },
  adoptDirectory: ({ label, dir }) => { const p = { id: 'bp-0000000a', label, provider: 'chromium', dir, record: false, lastUsedAt: 0, host: null, notes: '' }; profiles.push(p); return { profile: p }; },
  updateProfile: (id, patch) => { const p = profiles.find((x) => x.id === id); if (!p) throw Object.assign(new Error('no profile'), { code: 'not-found' }); const bad = Object.keys(patch).filter((k) => !['record', 'label', 'notes'].includes(k)); if (bad.length) throw Object.assign(new Error(`these fields cannot be changed here: ${bad.join(', ')}`), { code: 'bad-request' }); const changed = {}; if ('record' in patch) { changed.record = { was: !!p.record, now: !!patch.record }; p.record = !!patch.record; } for (const fn of leaseFns) fn({ kind: 'profile-updated', profileId: id, changed }); return { profile: { ...p }, changed }; },
  _facts: { lastVersion: () => version },
  // naive study 2: the ONE way a call under a lease's session reaches the keeper's browser — its CDP url, never the directory
  leaseCliOpts: async (pid, bk) => (reg.browsers[pid] && reg.browsers[pid].state === 'ready' ? { session: 'vs-' + bk, extraEnv: { AGENT_BROWSER_CDP: 'ws://127.0.0.1:19555/devtools/browser/' + pid } } : null),
  _runtime: { exec: async (ns, argv, opts) => { execLog.push({ ns, argv: argv.slice(), opts: { ...opts } }); if (argv[0] === 'get' && argv[1] === 'box') return argv[2] === '#nobox' ? { ok: false, json: null, error: 'fake: element not found', stderr: '' } : { ok: true, json: { success: true, data: { x: 10, y: 20, width: 100, height: 30 } } }; if (argv[0] === 'record') return recordAnswer; return { ok: true, json: {} }; } },
};
const pushed = [], bcast = [];
function fakeBridge() {
  const taps = new Map();
  const b = {
    taps, _relays: new Map(),
    async tap(sessionId, profileRef, fn) {
      const key = `${sessionId}|${profileRef || T.EPHEMERAL_SCOPE}`;
      taps.set(key, fn);
      const target = profileRef ? { kind: 'attachment', profileId: profileRef, ns: 'vs-' + profileRef, sessionName: 'vs-' + (sessionId === 'sess-1' ? KEY_A : KEY_B), dir: dirOf('work') } : { kind: 'ephemeral', profileId: null, ns: 'vs-' + KEY_A, sessionName: 'vs-' + KEY_A, envPairs: [['AGENT_BROWSER_SESSION', KEY_A]] };
      b._relays.set(key, { key, sessionId, browserKey: sessionId === 'sess-1' ? KEY_A : KEY_B, target });
      return { ok: true, key, untap: () => { taps.delete(key); }, target: { kind: target.kind, profileId: target.profileId } };
    },
    push(key, msg) { const fn = taps.get(key); if (!fn) throw new Error('no tap ' + key); fn(msg, JSON.stringify(msg), b._relays.get(key)); },
    broadcastTo(sessionId, profileId, obj) { pushed.push({ sessionId, profileId, obj }); return 1; },
  };
  return b;
}
const bridge = fakeBridge();
const settings = { 'browser.actionTrace': true };
const fakeDu = (cmd, args, opts, cb) => { const dirs = args.slice(args.indexOf('--') + 1); setTimeout(() => cb(null, dirs.map((d) => `4096\t${d}`).join('\n'), ''), 1); };
const trace = R.create({ dataDir: DATA, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: (m) => bcast.push(m), log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
const K1 = `sess-1|${P1}`;
{
  const b = await trace.boot();
  ok(b.armed === 1 && gateOf(bridge.taps.has(K1)) && trace._taps.size === 1, 'boot arms ONE tap per persisted lease whose browser is live');
  ok(leaseFns.size === 1 && digestFns.size === 1, '…and hangs on the keeper\'s lease seam + digest hook (install is idempotent)');
  trace.install();
  ok(leaseFns.size === 1 && digestFns.size === 1, 'install() after boot adds no second listener');
  // frames arrive; a launch pair and an observation are never traced
  bridge.push(K1, { type: 'url', url: 'https://example.test/login' });
  bridge.push(K1, { type: 'frame', seq: 1, data: jpeg('f1'), metadata: { deviceWidth: 1280, deviceHeight: 720, pageScaleFactor: 1, scrollOffsetX: 0, scrollOffsetY: 0 } });
  bridge.push(K1, { type: 'command', id: 'l0', action: 'launch', params: {} }); bridge.push(K1, { type: 'result', id: 'l0', action: 'launch', success: false, data: { reused: true } });
  bridge.push(K1, { type: 'command', id: 'g0', action: 'get', params: { what: 'text' } }); bridge.push(K1, { type: 'result', id: 'g0', action: 'get', success: false, data: 'hi' });
  ok(trace._taps.get(K1).pending.size === 0, 'a launch pair and a `get` leave nothing pending');
  // a click: before = the last frame; result; a settled frame ⇒ after; the box through the runtime
  bridge.push(K1, { type: 'command', id: 'c1', action: 'click', params: { action: 'click', selector: '#go' }, timestamp: clock });
  ok(trace._taps.get(K1).pending.get('c1').before.seq === 1, 'a traced command snapshots the LAST frame as its before-picture');
  clock += 50;
  bridge.push(K1, { type: 'result', id: 'c1', action: 'click', success: false, data: { clicked: true }, duration_ms: 42, timestamp: clock });
  clock += 100;
  bridge.push(K1, { type: 'frame', seq: 2, data: jpeg('f2'), metadata: { deviceWidth: 1280, deviceHeight: 720 } });
  ok(trace._taps.get(K1).pending.get('c1').afterDone === false, 'a frame 100 ms after the result is not yet the after-picture (settle 400 ms)');
  clock += 400;
  bridge.push(K1, { type: 'frame', seq: 3, data: jpeg('f3'), metadata: { deviceWidth: 1280, deviceHeight: 720 } });
  await until(() => trace.list({ sessionId: 'sess-1', profileId: P1 }).length === 1);
  const [e1] = trace.list({ sessionId: 'sess-1', profileId: P1 });
  ok(!!e1 && e1.action === 'click' && e1.kind === 'target' && e1.ok === true && e1.durationMs === 42 && e1.url === 'https://example.test/login' && e1.browserKey === KEY_A && e1.profileId === P1, 'the entry: click, ok, its duration, the URL at the time, the key, the profile');
  ok(e1.position.kind === 'box' && e1.position.selector === '#go' && e1.position.box.width === 100, 'the position is the element BOX the runtime answered');
  const probe = execLog.find((x) => x.argv[0] === 'get' && x.argv[1] === 'box');
  ok(!!probe && probe.argv[2] === '#go' && probe.ns === 'vs-' + P1 && probe.opts.session === 'vs-' + KEY_A && !('dir' in probe.opts) && gateOf(probe.opts.extraEnv) && probe.opts.extraEnv.AGENT_BROWSER_CDP === 'ws://127.0.0.1:19555/devtools/browser/' + P1 && probe.opts.timeout === T.BOX_PROBE_TIMEOUT_MS, 'the box is asked as `get box <selector>` under the LEASE\'s own session, in the profile\'s namespace, over the keeper browser\'s CDP url (never its directory — naive study 2), bounded');
  ok(gateOf(e1.before) && e1.before.file === e1.id + '-before.jpg' && gateOf(e1.after) && e1.after.file === e1.id + '-after.jpg' && e1.after.seq === 3 && e1.afterSame === false, 'before = seq 1, after = the first SETTLED frame (seq 3), two files');
  await trace.whenWritten();   // B-574d: the recorder's lane writes off the loop
  const sdir = path.join(trace.traceRoot, P1);
  const mode = (f) => (fs.statSync(path.join(sdir, f)).mode & 0o777);
  ok(fs.readFileSync(path.join(sdir, e1.before.file)).toString() === 'JPEG-BYTES-f1' && fs.readFileSync(path.join(sdir, e1.after.file)).toString() === 'JPEG-BYTES-f3' && mode(e1.before.file) === 0o600 && mode(e1.id + '.json') === 0o600 && (fs.statSync(sdir).mode & 0o777) === 0o700, 'the frames are the bytes the stream carried, 0600, in a 0700 scope dir');
  ok(fs.readFileSync(path.join(sdir, R.INDEX_FILE), 'utf8').trim().split('\n').length === 1 && JSON.parse(fs.readFileSync(path.join(sdir, e1.id + '.json'), 'utf8')).id === e1.id, 'one index line + the entry file');
  ok(bcast.filter((m) => m.type === 'browser-trace-appended').length === 1 && bcast.find((m) => m.type === 'browser-trace-appended').entry.id === e1.id && !('before' in bcast.find((m) => m.type === 'browser-trace-appended').entry), 'every client is told an entry was appended — without the bytes');
  ok(pushed.length === 1 && pushed[0].sessionId === 'sess-1' && pushed[0].profileId === P1 && pushed[0].obj.type === 'trace' && pushed[0].obj.entry.id === e1.id, 'the live view\'s viewers get the `trace` record');
  // a fill whose value must never reach the disk; no repaint ⇒ afterSame (the
  // real deadline timer fires — no frame may arrive before it, so the press waits)
  bridge.push(K1, { type: 'command', id: 'c2', action: 'fill', params: { action: 'fill', selector: '#pw', value: 'hunter2' } });
  clock += 10;
  bridge.push(K1, { type: 'result', id: 'c2', action: 'fill', success: false, data: {} });
  await until(() => trace.list({ sessionId: 'sess-1', profileId: P1 }).length === 2, 4000);
  // a press with ONE early frame ⇒ latest by the deadline
  bridge.push(K1, { type: 'command', id: 'c3', action: 'press', params: { action: 'press', key: 'Enter' } });
  clock += 10;
  bridge.push(K1, { type: 'result', id: 'c3', action: 'press', success: false, data: {} });
  clock += 100;
  bridge.push(K1, { type: 'frame', seq: 4, data: jpeg('f4'), metadata: { deviceWidth: 1280, deviceHeight: 720 } });
  await until(() => trace.list({ sessionId: 'sess-1', profileId: P1 }).length === 3, 4000);
  const all = trace.list({ sessionId: 'sess-1', profileId: P1 });
  const eFill = all.find((x) => x.action === 'fill'), ePress = all.find((x) => x.action === 'press');
  ok(!!eFill && eFill.params.value === '«7 chars»' && eFill.text === 'agent-browser fill #pw «7 chars»', 'the fill entry keeps «7 chars»');
  await trace.whenWritten();
  const everyByte = fs.readdirSync(sdir).map((f) => fs.readFileSync(path.join(sdir, f), 'latin1')).join('\n');
  ok(!everyByte.includes('hunter2'), 'the fill\'s value is absent from EVERY byte under the scope directory (files + index)');
  ok(eFill.afterSame === true && gateOf(eFill.after) && eFill.after.file === eFill.before.file && !fs.existsSync(path.join(sdir, eFill.id + '-after.jpg')), 'a page that did not repaint: after IS the before-frame (no second file)');
  ok(!!ePress && ePress.position.kind === 'keys' && ePress.position.keys === 'Enter' && gateOf(ePress.after) && ePress.after.seq === 4 && ePress.afterSame === false, 'the press: keys position, the LATEST frame by the deadline');
  // a target whose box is not answered says why; then tap-end finalizes what is pending
  bridge.push(K1, { type: 'command', id: 'c4', action: 'hover', params: { action: 'hover', selector: '#nobox' } });
  bridge.push(K1, { type: 'result', id: 'c4', action: 'hover', success: false, data: {} });
  await until(() => trace.list({ sessionId: 'sess-1', profileId: P1 }).length === 4, 4000); // the probe answers, the deadline passes
  bridge.push(K1, { type: 'command', id: 'c5', action: 'type', params: { action: 'type', text: 'secret words' } });
  bridge.push(K1, { type: 'tap-end', code: 1000 });
  await until(() => trace.list({ sessionId: 'sess-1', profileId: P1 }).length === 5, 4000);
  const eH = trace.list({ sessionId: 'sess-1', profileId: P1 }).find((x) => x.action === 'hover'), eT = trace.list({ sessionId: 'sess-1', profileId: P1 }).find((x) => x.action === 'type');
  ok(!!eH && eH.position.kind === 'target' && eH.position.box === null && verdictOf(/element not found/.test(eH.position.why)), 'a box the daemon could not answer: the position says why');
  ok(!!eT && eT.params.text === '«12 chars»' && eT.ok === null && gateOf(/the stream ended/.test(eT.position.why || '')) && trace._taps.size === 0, 'tap-end finalizes the pending type (no result ⇒ ok null, why = the stream ended) and forgets the tap');
  // the lease seam
  reg.leases.push({ profileId: P1, browserKey: KEY_B, sessionId: 'sess-2' });
  for (const fn of leaseFns) fn({ kind: 'attach', browserKey: KEY_B, profileId: P1, sessionId: 'sess-2', created: true });
  await until(() => bridge.taps.has(`sess-2|${P1}`));
  ok(gateOf(bridge.taps.has(`sess-2|${P1}`)) && trace._taps.size === 1, 'an attach arms a tap for that session on that profile');
  for (const fn of leaseFns) fn({ kind: 'detach', browserKey: KEY_B, profileId: P1, sessionId: 'sess-2' });
  ok(!bridge.taps.has(`sess-2|${P1}`) && trace._taps.size === 0, 'a detach disarms it');
  for (const fn of leaseFns) fn({ kind: 'browser-ready', profileId: P1, why: 'attach', local: true });
  await until(() => bridge.taps.has(K1) && bridge.taps.has(`sess-2|${P1}`));
  ok(gateOf(bridge.taps.has(K1)) && verdictOf(bridge.taps.has(`sess-2|${P1}`)), 'browser-ready arms a tap for EVERY lease on the profile');
  for (const fn of leaseFns) fn({ kind: 'browser-stopped', profileId: P1, why: 'idle' });
  ok(trace._taps.size === 0 && !bridge.taps.has(K1), 'browser-stopped disarms every tap on the profile');
  reg.browsers[P3] = { state: 'starting', pid: 2 };
  ok((await trace.watch({ sessionId: 'sess-9', profileId: P3 })).code === 'not-live', 'a tap never STARTS a browser: a profile whose browser is not ready is refused not-live');
  delete reg.browsers[P3];
  settings['browser.actionTrace'] = false;
  ok((await trace.watch({ sessionId: 'sess-1', profileId: P1 })).code === 'trace_off' && trace.enabled() === false, 'the setting gates the whole thing (browser.actionTrace)');
  settings['browser.actionTrace'] = true;
  ok(gateOf((await trace.watch({ sessionId: 'sess-1', profileId: P1 })).ok) && trace._taps.size === 1, '…and on again, a watch arms');
  // the sweep BY SIZE (the setting): the oldest sessions' frames go, EVERY action list stays
  const old = T.entryFor({ id: 'tr-0000000000aa', at: clock - 8 * 86400000, sessionId: 'sess-old', profileId: P1, command: { action: 'click', params: {} }, position: { kind: 'input' }, before: { file: 'tr-0000000000aa-before.jpg', bytes: 5 } });
  fs.writeFileSync(path.join(sdir, 'tr-0000000000aa-before.jpg'), 'old');
  const big = T.entryFor({ id: 'tr-0000000000bb', at: clock - 3600000, sessionId: 'sess-big', profileId: P1, command: { action: 'click', params: {} }, position: { kind: 'input' }, before: { file: 'tr-0000000000bb-before.jpg', bytes: 250 * 1048576 } });
  await trace.whenWritten();
  fs.appendFileSync(path.join(sdir, R.INDEX_FILE), JSON.stringify(old) + '\n' + JSON.stringify(big) + '\n');
  trace.unwatch({ sessionId: 'sess-1', profileId: P1 });
  const fresh = R.create({ dataDir: DATA, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: (m) => bcast.push(m), log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
  const sw0 = await fresh.sweep();   // r4522 (B-360d): the sweep is off the loop
  ok(sw0.removed === 0 && verdictOf(fs.existsSync(path.join(sdir, 'tr-0000000000aa-before.jpg'))), 'under the 1 GiB default the sweep removes nothing — an 8-day-old frame stays (no age rule)');
  settings['browser.traceBytesPerProfile'] = 64; // MB — the floor
  const sw = await fresh.sweep();
  ok(sw.removed === 2 && sw.plan.removeFrames.map((r) => r.id).join() === 'tr-0000000000aa,tr-0000000000bb' && gateOf(sw.plan.removeFrames.every((r) => /over 64 MB/.test(r.why))) && sw.limit === 64 * 1048576, 'over the setting\'s 64 MB: the two OLDEST sessions\' frames go (the old one first, then the 250 MB one), each naming its rule');
  ok(!fs.existsSync(path.join(sdir, 'tr-0000000000aa-before.jpg')) && fresh.list({ profileId: P1 }).length === 7 && fs.readFileSync(path.join(sdir, R.INDEX_FILE), 'utf8').trim().split('\n').length === 7, 'its frame files are gone and EVERY action list stays — 7 index lines before, 7 after');
  ok(gateOf(fresh.entry('tr-0000000000aa').framesRemoved) && fresh.entry('tr-0000000000aa').framesRemoved.why === 'size' && fresh.entry('tr-0000000000aa').before === null, '…the entry says its frames went to the size limit');
  ok(verdictOf(bcast.some((m) => m.type === 'browser-housekeeping-updated' && m.sweep && m.sweep.removed === 2)), 'the sweep result is broadcast');
  ok(gateOf(fresh.entry(e1.id)) && fresh.entry(e1.id).id === e1.id && fresh.framePath(e1.id, 'before') === path.join(sdir, e1.before.file) && fresh.framePath('tr-0000000000aa', 'before') === null, 'a fresh recorder reads the index back; the newest session keeps its frames, a swept entry has none');
  delete settings['browser.traceBytesPerProfile'];
  // recording (D7): through the lease's session, refused below the floor
  const r0 = await fresh.maybeStartRecording(P1, KEY_A, 'sess-1');
  ok(r0.code === 'recording_off' && fresh._recordings.size === 0, 'a profile with record off is not recorded');
  profiles[0].record = true;
  reg.browsers[P1] = { state: 'ready', pid: 1 };
  execLog.length = 0;
  const r1 = await fresh.maybeStartRecording(P1, KEY_A, 'sess-1');
  const rs = execLog.find((x) => x.argv[0] === 'record' && x.argv[1] === 'start');
  ok(gateOf(r1.ok) && !!rs && rs.ns === 'vs-' + P1 && rs.opts.session === 'vs-' + KEY_A && !('dir' in rs.opts) && gateOf(rs.opts.extraEnv) && rs.opts.extraEnv.AGENT_BROWSER_CDP === 'ws://127.0.0.1:19555/devtools/browser/' + P1 && gateOf(rs.argv[2].startsWith(path.join(fresh.recRoot, P1) + '/')) && verdictOf(/^sess-1-\d+\.webm$/.test(path.basename(rs.argv[2]))), 'record start <file> runs under the LEASE\'s session in the profile\'s namespace over the keeper browser\'s CDP url (never its directory), into data/browser-recordings/<profile>/<session>-<ts>.webm');
  ok(fresh._recordings.size === 1 && gateOf(fresh.digest().recording[P1]) && fresh.digest().recording[P1].browserKey === KEY_A && (await fresh.maybeStartRecording(P1, KEY_A, 'sess-1')).already === true, 'the digest names the recording; starting again is idempotent');
  const r2 = await fresh.stopRecording(P1, KEY_A, 'detach');
  ok(gateOf(r2.ok) && gateOf(r2.stopped) && gateOf(execLog.some((x) => x.argv[0] === 'record' && x.argv[1] === 'stop')) && fresh._recordings.size === 0, 'record stop runs the same way and the digest forgets it');
  version = '0.32.0';
  const r3 = await fresh.maybeStartRecording(P1, KEY_A, 'sess-1');
  ok(r3.code === 'recording_floor' && gateOf(fresh.digest().recordingRefused[P1]) && fresh.digest().recordingRefused[P1].code === 'recording_floor', 'below the floor the refusal is recorded so the panel can say why');
  version = '0.38.0';
  ok((await fresh.maybeStartRecording(P2, KEY_A, 'sess-1')).code === 'recording_off' && (await fresh.maybeStartRecording(P2 + '', KEY_A)).code === 'recording_off', 'a cloud profile with record off: off first (the gate\'s order)');
  profiles[0].record = false;
  fresh.shutdown();
}

// ═══ ③ HOUSEKEEPING on real directories ════════════════════════════════════
console.log('— ③ housekeeping: the rows, the orphans, forget = rename + ledger, the one deletion');
const hk = R.create({ dataDir: DATA, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: (m) => bcast.push(m), log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
{
  const v = await hk.housekeeping();
  const by = Object.fromEntries(v.profiles.map((r) => [r.id, r]));
  ok(by[P1].state === 'in-use' && by[P1].bytes === 4096 && by[P1].trace.n === 7 && by[P1].canForget === false, 'the Work row: in use, its size measured in a child, its trace digest (the 7 action lists — the sweep took frames, never a list)');
  ok(by[P2].state === 'not-ours' && by[P2].bytes === null && verdictOf(/ownsDir/.test(by[P2].why)), 'the Cloud row: not ours (never measured, never swept)');
  ok(by[P3].state === 'stale' && by[P3].canForget === true, 'the Idle row: stale, may be forgotten by a human');
  ok(v.orphans.length === 1 && v.orphans[0].name === 'orphan-one' && v.orphans[0].bytes === 4096 && v.orphansBase === AB, 'the orphans: the marker dir nobody names — not the registered ones, not the marker-less one');
  ok(v.ephemeral.scope === T.EPHEMERAL_SCOPE && !('retentionMs' in v.limits) && v.limits.bytesPerProfile === T.TRACE_BYTES_PER_PROFILE && v.limits.bytesFloor === T.TRACE_BYTES_FLOOR && v.limits.recordingRetentionMs === 7 * 86400000 && v.traceOn === true && verdictOf(Array.isArray(v.forgotten)), 'the panel also gets the ephemeral digest, the limits (by size; the recordings\' own bound beside), the setting and the ledger');
  ok(by[P1].trace.limit === T.TRACE_BYTES_PER_PROFILE && by[P1].trace.used > 0 && by[P1].trace.listBytes > 0 && v.ephemeral.trace.limit === T.TRACE_BYTES_PER_PROFILE, 'each profile row says what its records use against its limit (the panel\'s "{used} of {size}")');
  // takeover C3: the managed ephemeral browsers ride their OWN rows (the keeper's), never a profile row
  ok(gateOf(Array.isArray(v.ephemeralBrowsers)) && v.ephemeralBrowsers.length === 0, 'a keeper without ephemeral rows answers an empty `ephemeralBrowsers` list');
  stubKeeper.ephemerals = () => [{ profileId: 'bp-000000e1', label: '(ephemeral) fix the bug', browserKey: KEY_A, child: false, sessionId: 'sess-1', state: 'ready', live: true, pid: 42, startedAt: clock }];
  const ve = await hk.housekeeping();
  ok(ve.ephemeralBrowsers.length === 1 && ve.ephemeralBrowsers[0].browserKey === KEY_A && ve.ephemeralBrowsers[0].state === 'ready' && !ve.profiles.some((r) => r.id === 'bp-000000e1'), '…and passes the keeper\'s rows through as `ephemeralBrowsers` (the panel\'s "Ephemeral browsers" section) — none of them a profile row');
  delete stubKeeper.ephemerals;
  let err = null; try { await hk.forgetProfile(P1); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'leased' && verdictOf(fs.existsSync(dirOf('work'))), 'forget refuses a leased profile — the directory is untouched');
  reg.browsers[P3] = { state: 'ended', pid: null };
  const f = await hk.forgetProfile(P3);
  ok(gateOf(f.ok) && f.removed === P3 && f.to === dirOf('idle') + T.FORGOTTEN_SUFFIX + clock && gateOf(fs.existsSync(f.to)) && !fs.existsSync(dirOf('idle')) && !profiles.some((p) => p.id === P3), 'forget = the directory RENAMED beside itself, then the record removed');
  const ledger = JSON.parse(fs.readFileSync(hk.forgottenFile, 'utf8'));
  ok(ledger.forgotten.length === 1 && ledger.forgotten[0].id === f.ledger.id && ledger.forgotten[0].from === dirOf('idle') && ledger.forgotten[0].dir === f.to && ledger.forgotten[0].deletedAt === null, 'the ledger row was filed (from → to, not deleted)');
  const o = await hk.forgetOrphan(dirOf('orphan-one'));
  ok(gateOf(o.ok) && gateOf(fs.existsSync(o.to)) && !fs.existsSync(dirOf('orphan-one')) && JSON.parse(fs.readFileSync(hk.forgottenFile, 'utf8')).forgotten.length === 2, 'an orphan is forgotten the same way');
  err = null; try { await hk.forgetOrphan('/etc'); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'not_ours', 'a path outside ~/.agent-browser is refused not_ours');
  err = null; try { await hk.forgetOrphan(dirOf('work')); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'leased' && verdictOf(fs.existsSync(dirOf('work'))), 'a registered directory cannot be forgotten as an orphan');
  fs.mkdirSync(dirOf('adopt-me')); fs.mkdirSync(path.join(dirOf('adopt-me'), 'Default'));
  const a = hk.adoptOrphan({ dir: dirOf('adopt-me'), label: 'Adopted' });
  ok(gateOf(a.profile) && a.profile.label === 'Adopted' && gateOf(profiles.some((p) => p.dir === dirOf('adopt-me'))) && (await hk.orphans()).orphans.length === 0, 'adopting an orphan registers it in place (it stops being an orphan)');
  const d = await hk.deleteForgotten(f.ledger.id);
  ok(gateOf(d.ok) && !fs.existsSync(f.to) && d.row.deletedAt === clock && JSON.parse(fs.readFileSync(hk.forgottenFile, 'utf8')).forgotten.find((r) => r.id === f.ledger.id).deletedAt === clock, 'the ONE permanent deletion removes a forgotten directory and stamps the row');
  ok((await hk.deleteForgotten(f.ledger.id)).already === true, '…idempotent');
  const rows = JSON.parse(fs.readFileSync(hk.forgottenFile, 'utf8')); rows.forgotten.push({ id: 'fg-deadbeef', profileId: null, label: 'x', from: dirOf('work'), dir: dirOf('work'), bytes: null, at: clock, why: 'planted', deletedAt: null });
  fs.writeFileSync(hk.forgottenFile, JSON.stringify(rows));
  const hk2 = R.create({ dataDir: DATA, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
  err = null; try { await hk2.deleteForgotten('fg-deadbeef'); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'not_ours' && verdictOf(fs.existsSync(dirOf('work'))), 'a ledger row that does not name a `.forgotten-` directory can NEVER delete (a planted row is refused)');
  err = null; try { await hk2.deleteForgotten('fg-00000000'); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'not-found', 'an unknown ledger id is not-found');
}

// ═══ ③b THE FORGOTTEN LEDGER THROUGH A FAILED READ (主开发 r3008) ═════════
// lane bl-machines-b's census of the stores (batch 3): browser-forgotten.json is read once, and ANY failed read was taken as an EMPTY
// ledger — the next Forget then wrote that over the file, and the rows naming the moved-aside `.forgotten-` folders (with their
// sign-ins) were gone: nothing could find or delete those folders again. THE LAW (the store-read law, src/store-read-hold.js): a read
// that fails for any reason but «no file» is never an empty ledger — a Forget meanwhile is refused BY NAME before anything moves (or,
// on a tree without the law, keeps its own row), the file is never written over; an UNREADABLE file, once it reads again (the hold's
// read again — asked here, never a clock), answers the SAME rows; TORN bytes are kept aside byte for byte beside the store before it
// starts empty (no remover reads this store's silence: an empty start is safe here); afterwards a Forget works as before. Placed
// refusals only, in the leg's own folders (never a mount): a ledger that does not parse, and one this process may not read (a run
// that reads through mode 0000 says so and does not judge that placement).
console.log('— ③b the forgotten ledger through a failed read: never emptied, never written over');
{
  const placements = [
    { name: 'a ledger that does not parse', torn: true, place: (f, good) => fs.writeFileSync(f, good.slice(0, Math.floor(good.length / 2))), holds: () => true },
    { name: 'a ledger this process may not read', torn: false, place: (f) => fs.chmodSync(f, 0o000), holds: (f) => { try { fs.readFileSync(f); return false; } catch (e) { return e.code === 'EACCES'; } } },
  ];
  let n = 0;
  for (const pl of placements) {
    n += 1;
    const LH = path.join(ROOT, `fg-held-${n}`), LD = path.join(LH, 'data'), LAB = path.join(LH, 'home', '.agent-browser');
    fs.mkdirSync(LD, { recursive: true }); fs.mkdirSync(LAB, { recursive: true });
    const moved = path.join(LAB, 'old' + T.FORGOTTEN_SUFFIX + (clock - 86400000));
    fs.mkdirSync(moved); fs.writeFileSync(path.join(moved, 'Cookies'), 'the sign-ins of a forgotten browser');
    const seededId = `fg-0a0a0a0${n}`;
    const good = JSON.stringify({ version: 1, forgotten: [{ id: seededId, profileId: null, label: 'Old', from: path.join(LAB, 'old'), dir: moved, bytes: null, at: clock - 86400000, why: 'forgotten by the user', deletedAt: null }] });
    const h = R.create({ dataDir: LD, homeDir: path.join(LH, 'home'), keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
    fs.mkdirSync(path.dirname(h.forgottenFile), { recursive: true }); fs.writeFileSync(h.forgottenFile, good);
    pl.place(h.forgottenFile, good);
    if (!pl.holds(h.forgottenFile)) { fs.chmodSync(h.forgottenFile, 0o600); console.log(`  (${pl.name}: this run reads a mode-0000 file, so the placed refusal does not hold here — SAID, not judged)`); h.shutdown(); continue; }
    const st0 = fs.statSync(h.forgottenFile);
    const bytes0 = pl.torn ? fs.readFileSync(h.forgottenFile) : null;
    const later = path.join(LAB, 'later'); fs.mkdirSync(later); fs.writeFileSync(path.join(later, 'Local State'), '{}');
    let fr = null, ferr = null; try { fr = await h.forgetOrphan(later); } catch (e) { ferr = e; }
    const st1 = fs.statSync(h.forgottenFile);
    const notOver = st1.ino === st0.ino && (st1.mode & 0o777) === (st0.mode & 0o777) && (bytes0 === null || fs.readFileSync(h.forgottenFile).equals(bytes0));
    ok(verdictOf(notOver), `${pl.name}: a Forget during the failed read never writes the ledger over (the same file, its bytes and mode as placed)`, JSON.stringify({ ino: [st0.ino, st1.ino], mode: [(st0.mode & 0o777).toString(8), (st1.mode & 0o777).toString(8)], forget: fr ? { ok: fr.ok, to: fr.to } : { code: ferr && ferr.code } }));
    ok(ferr ? (ferr.code === 'forgotten_unread' && gateOf(fs.existsSync(later)) && verdictOf(/could not be read/.test(ferr.message))) : (!!fr && gateOf(fr.ok) && verdictOf(JSON.parse(fs.readFileSync(h.forgottenFile, 'utf8').replace(/^﻿/, '') || '{}').forgotten?.some?.((r) => r.id === fr.ledger.id))),
      `${pl.name}: the Forget during the failed read is refused BY NAME (forgotten_unread, the folder untouched) — never a folder moved aside with no row`, JSON.stringify(ferr ? { code: ferr.code, folderStill: fs.existsSync(later), message: String(ferr.message).slice(0, 160) } : { to: fr && fr.to }));
    const hv = await h.housekeeping();
    ok(!pl.torn ? (!!hv.forgottenUnread && hv.forgottenUnread.file === 'browser-forgotten.json') : true, `${pl.name}: while held the panel's answer says so (forgottenUnread) — never «Nothing set aside»`, JSON.stringify(hv.forgottenUnread || null));
    const hold = h._forgottenHold || null;
    if (!pl.torn) {
      fs.chmodSync(h.forgottenFile, 0o600);   // the file reads again (the disk answered)
      if (hold) await hold.again();            // the hold's read again (its ladder's try, asked now — never a clock)
      await until(() => !hold || !hold.held(), 4000);
      const rows = (await h.housekeeping()).forgotten || [];
      ok(verdictOf(rows.some((r) => r.id === seededId && r.dir === moved)), `${pl.name}: once the file reads again the SAME ledger answers the row it held (the moved-aside folder with its sign-ins can still be found and deleted)`, JSON.stringify(rows.map((r) => r.id)));
    } else {
      await until(() => !hold || !hold.held(), 4000);   // torn: the helper keeps the bytes aside off the loop, then starts empty
      // …and the new list is ON DISK. The lift asks its write in the turn that ends the hold (onLift); the bytes land later, off the loop,
      // so a read right after the hold can still meet the torn ones. The live file read here and the file a restart reads below both wait
      // for that landing, by the store writer's own answer
      ok(await require('../src/store-writer.js').storeWriter().durable(h.forgottenFile) === true, `${pl.name}: the write the lift asked has landed (the live file and a restart are read after it, never after the hold alone)`);
      const copies = fs.readdirSync(path.dirname(h.forgottenFile)).filter((x) => x.startsWith(path.basename(h.forgottenFile) + '.corrupt-'));
      const same = copies.some((x) => fs.readFileSync(path.join(path.dirname(h.forgottenFile), x)).equals(bytes0));
      let live = null; try { live = JSON.parse(fs.readFileSync(h.forgottenFile, 'utf8')); } catch (e) { live = { unread: e.code || String(e) }; }
      ok(gateOf(same) && !!live && gateOf(Array.isArray(live.forgotten)) && live.forgotten.length === 0 && !!live.damaged && verdictOf(copies.includes(live.damaged.copy)), `${pl.name}: its torn bytes are kept aside BYTE FOR BYTE beside the store before it starts empty (no remover reads this store's silence); the live file is now the NEW empty list, its damaged mark naming that copy (r3185)`, JSON.stringify({ copies, live }));
      const hvD = await h.housekeeping();
      ok(!!hvD.forgottenDamaged && gateOf(copies.includes(hvD.forgottenDamaged.copy)) && !hvD.forgottenUnread, `${pl.name}: the panel's answer says the list was DAMAGED and names where its bytes are kept (the copy's base name) — the person is told in place, never «Nothing set aside»`, JSON.stringify(hvD.forgottenDamaged || null));
      // r3185: THE MARK SURVIVES A RESTART — a new instance over the same data folder (a restart) still says DAMAGED with the copy's name
      const restart = (Mod) => Mod.create({ dataDir: LD, homeDir: path.join(LH, 'home'), keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
      const h2 = restart(R); const hvR = await h2.housekeeping(); h2.shutdown();
      ok(!!hvR.forgottenDamaged && hvR.forgottenDamaged.copy === hvD.forgottenDamaged.copy && !hvR.forgottenUnread, `${pl.name}: after a RESTART the panel still says the list was damaged, with the copy's name — the mark lives in the new list's own file, never in memory only`, JSON.stringify({ after: hvR.forgottenDamaged || null, file: (() => { try { return JSON.parse(fs.readFileSync(h.forgottenFile, 'utf8')).damaged || null; } catch (e) { return 'unread'; } })() }));
      // CONTROL (RED): the note in memory only (a copy whose lift and save never write the mark) — after a restart it says nothing
      {
        const REPO_FG = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
        const RS = fs.readFileSync(path.join(REPO_FG, 'src/server/browser-trace.js'), 'utf8');
        let cut = null;
        try { cut = anchored(anchored(RS, ' if (!v && fgDamaged) saveForgotten();', '', 'fg-mark-no-lift-write'), ", ...(fgDamaged ? { damaged: { ...fgDamaged } } : {})", '', 'fg-mark-no-save'); } catch { cut = null; }
        if (!cut) console.log('  (the control cuts the mark\'s own lines — not in this tree: no control here)');
        else {
          const LDc = path.join(LH, 'data-ctl'); fs.mkdirSync(LDc, { recursive: true });
          const Rm = mutantCopies('hk-fg-mark', REPO_FG).load('src/server/browser-trace.js', cut, 'fg-mark-memory-only');
          const mk = () => Rm.create({ dataDir: LDc, homeDir: path.join(LH, 'home'), keeper: stubKeeper, bridge, serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
          const hc = mk(); fs.mkdirSync(path.dirname(hc.forgottenFile), { recursive: true }); fs.writeFileSync(hc.forgottenFile, bytes0);
          await hc.housekeeping(); await until(() => !hc._forgottenHold || !hc._forgottenHold.held(), 4000); const before = (await hc.housekeeping()).forgottenDamaged || null;
          const co = path.join(LAB, 'ctl-orphan'); fs.mkdirSync(co); fs.writeFileSync(path.join(co, 'Local State'), '{}');
          let cf = null; try { cf = await hc.forgetOrphan(co); } catch (e) { cf = { error: e && e.code }; }   // a save after the lift writes the new list
          hc.shutdown();
          const hc2 = mk(); const after = (await hc2.housekeeping()).forgottenDamaged || null; hc2.shutdown();
          ok(!!before && !!cf && cf.ok === true && !after, 'CONTROL (RED): with the note in MEMORY ONLY (a copy whose lift and save never write the mark), a Forget after the lift then a restart says nothing — the folders the old list named are seen by no list', JSON.stringify({ before, forget: cf && (cf.error || cf.to), after }));
        }
      }
      // …and every SAVE carries it: a Forget after the lift, then a restart — still damaged with the same copy's name
      {
        const mid = path.join(LAB, 'mid'); fs.mkdirSync(mid); fs.writeFileSync(path.join(mid, 'Local State'), '{}');
        let fm = null; try { fm = await h.forgetOrphan(mid); } catch (e) { fm = { error: e && e.code }; }
        const h4 = restart(R); const hv4 = await h4.housekeeping(); h4.shutdown();
        ok(!!fm && fm.ok === true && !!hv4.forgottenDamaged && hv4.forgottenDamaged.copy === hvD.forgottenDamaged.copy && verdictOf((hv4.forgotten || []).some((r) => r.id === fm.ledger.id)), `${pl.name}: a Forget after the lift, then a restart: the mark is still there (every save carries it) beside the new row`, JSON.stringify({ forget: fm && (fm.error || fm.to), damaged: hv4.forgottenDamaged || null }));
      }
      // …and the mark is GONE once a list without it is read (the person mended the file by hand, then restarted). B-574d «browser-trace»
      // follow: these scenes share ONE browser home across two data folders (hc's set-aside folder sits unnamed beside this ledger), so a
      // listing files it again here — the mend is written once the process's store writer has landed this file (never under a pending write)
      await require('../src/store-writer.js').storeWriter().durable(h.forgottenFile);
      fs.writeFileSync(h.forgottenFile, good);
      const h3 = restart(R); const hvM = await h3.housekeeping(); h3.shutdown();
      ok(!hvM.forgottenDamaged && verdictOf((hvM.forgotten || []).some((r) => r.id === seededId)), `${pl.name}: a mended list (no mark) read at a start clears the note and answers its rows`, JSON.stringify({ damaged: hvM.forgottenDamaged || null, rows: (hvM.forgotten || []).map((r) => r.id) }));
    }
    // afterwards the ledger behaves as before: a Forget works, its row kept beside what the ledger answers
    const after = path.join(LAB, 'after'); fs.mkdirSync(after); fs.writeFileSync(path.join(after, 'Local State'), '{}');
    let fa = null; try { fa = await h.forgetOrphan(after); } catch (e) { fa = { error: e && e.code }; }
    const rowsA = (await h.housekeeping()).forgotten || [];
    ok(!!fa && fa.ok === true && gateOf(rowsA.some((r) => r.id === fa.ledger.id)) && (verdictOf(pl.torn) || verdictOf(rowsA.some((r) => r.id === seededId))), `${pl.name}: afterwards a Forget works as before — its row filed${pl.torn ? '' : ' beside the row the ledger held'}`, JSON.stringify({ fa: fa && (fa.error || fa.to), rows: rowsA.map((r) => r.id) }));
    h.shutdown();
  }
}

// ═══ ③c THE LEDGER THROUGH THE STORE WRITER (B-574d «browser-trace», lane lg-store-writes, 主开发 r14072 / r14078) ═══
// The ledger of the browsers set aside lands through THE STORE WRITER (its thread syncs the temp before the rename); each of the three
// presses AWAITS its row's landing. On a stand-in writer thread (scripts/fixtures/store-stand-writer.cjs) whose write of
// browser-forgotten.json is HELD until released (a fact, never a clock), with a grace of 600 ms (the writer's sync bound 200 ms):
//   (1) THE ORDER stays the release's — the folder moved (a Forget) or removed (the permanent Delete) FIRST, the row's landing after:
//       read at the moment the writer holds the row's write;
//   (2) A LANDING THAT DOES NOT COME (the bound passes, the write held): the press answers by its code — set-aside-not-on-disk (a
//       Forget: the folder set aside, its row listed here, not on disk: a restart before the landing leaves the folder with no row
//       naming it) or delete-not-on-disk (the folder gone, the file's row still undeleted: a restart shows it again for a folder that
//       is gone) — never «done» alone; released, the row lands by itself. Landed inside the bound: no code, the row on disk at the answer.
//   RED (each press): a press that does not await its row's landing — answered done while its row is not on disk
console.log('— ③c the ledger through the store writer: the order, and a landing that does not come');
{
  const SWRc = require('../src/store-writer.js'), STANDc = require('./fixtures/store-stand-writer.cjs');
  const FG = 'browser-forgotten.json';
  const REPOC = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const SRCC = fs.readFileSync(path.join(REPOC, 'src/server/browser-trace.js'), 'utf8');
  const MC = mutantCopies('hk-ledger-landing', REPOC);
  const RNA = MC.load('src/server/browser-trace.js', anchored(anchored(anchored(SRCC,
    '    const rowLanded = rowLanding ? await (r0 ? rowLanding : within(rowLanding, replyMs - (tick() - pressed))) : true;\n', '    const rowLanded = true;\n', 'hk-forget-no-wait'),
    '    const landed = await within(landing, replyMs - (tick() - pressed));\n    return { ok: true, from: dir, to, ledger: row, ...(landed ? {} : SET_ASIDE_NOT_ON_DISK) };', '    const landed = true;\n    return { ok: true, from: dir, to, ledger: row, ...(landed ? {} : SET_ASIDE_NOT_ON_DISK) };', 'hk-orphan-no-wait'),
    '    const landed = await landing;\n    return { ok: true, row, ...(landed ? {} : DELETE_NOT_ON_DISK) };', '    const landed = true;\n    return { ok: true, row, ...(landed ? {} : DELETE_NOT_ON_DISK) };', 'hk-delete-no-wait'), 'ledger-no-wait');
  const fileRows = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')).forgotten || []; } catch { return []; } };
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error(`waited ${ms} ms for ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
  let k = 0;
  // one world: its own data folder (its own ledger), a stale profile to Forget and an orphan folder, both under the suite's browser base
  const scene = async (Mod, held) => {
    const tag = `c${++k}`, D = path.join(ROOT, 'ledger-' + tag);
    fs.mkdirSync(D, { recursive: true });
    const pid = 'bp-0000c' + String(k).padStart(3, '0'), pdir = dirOf('spare-' + tag), odir = dirOf('loose-' + tag);
    for (const d of [pdir, odir]) { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'Local State'), '{}'); }
    profiles.push({ id: pid, label: 'Spare ' + tag, provider: 'chromium', dir: pdir, record: false, lastUsedAt: clock - 40 * 86400000, host: null, notes: '' });
    reg.browsers[pid] = { state: 'ended', pid: null };
    // held: grace 600 (the bound 200 ms — its expiry IS the leg, the hold makes it certain); landed: 15 s (a bound a loaded box never reaches)
    const S = STANDc.make(path.join(D, 'stand')), W = SWRc.create({ log: quiet, workerPath: S.path, durableMs: 60000, graceMs: held ? 600 : 15000 });
    const tr = Mod.create({ dataDir: D, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (x) => settings[x], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0, storeWriter: W });
    const F = path.join(D, FG), out = { tag };
    const press = async (name, fn, folder) => {
      if (held) { S.clearApplied(FG); S.holdUntil(FG); }
      let atHold = null; const p = fn();
      if (held) { await until(() => S.applied(FG).includes('hold'), `${name}: the row's write held on the writer's thread`); atHold = { folderAtFrom: fs.existsSync(folder) }; }
      const r = await p;
      const atAnswer = { inFile: fileRows(F).some((x) => x.id === (r.ledger || r.row || {}).id && (name !== 'delete' || x.deletedAt)), listed: (await tr.housekeeping()).forgotten.some((x) => x.id === (r.ledger || r.row || {}).id) };
      if (held) { S.unhold(FG); await until(() => fileRows(F).some((x) => x.id === (r.ledger || r.row || {}).id && (name !== 'delete' || x.deletedAt)), `${name}: the row landing by itself`); }
      return { code: r.code || null, notOnDisk: r.notOnDisk === true, atHold, atAnswer, r };
    };
    try {
      const f = await press('forget', () => tr.forgetProfile(pid, held ? {} : { replyMs: 20000 }), pdir);
      out.forget = { ...f, moved: !fs.existsSync(pdir) && !!f.r.to && fs.existsSync(f.r.to) };
      const o = await press('orphan', () => tr.forgetOrphan(odir, held ? {} : { replyMs: 20000 }), odir);
      out.orphan = { ...o, moved: !fs.existsSync(odir) && !!o.r.to && fs.existsSync(o.r.to) };
      const d = await press('delete', () => tr.deleteForgotten(f.r.ledger.id), f.r.to);
      out.delete = { ...d, removed: !fs.existsSync(f.r.to) };
    } finally { S.unhold(FG); try { tr.shutdown(); } catch { } try { W.stop(); } catch { } }
    return out;
  };
  const h = await scene(R, true);
  const goneFirst = (x) => !!x.atHold && x.atHold.folderAtFrom === false;   // (1): at the writer's hold of the row, the folder is moved / removed already
  ok(goneFirst(h.forget) && goneFirst(h.orphan) && goneFirst(h.delete),
    '③c (1) THE ORDER stays the release\'s: at the moment the writer holds the row\'s write, the folder is already moved aside (Forget a browser, Forget a folder) or removed (Delete permanently) — the row lands after it', { forget: h.forget.atHold, orphan: h.orphan.atHold, delete: h.delete.atHold });
  ok(h.forget.notOnDisk && h.forget.code === 'set-aside-not-on-disk' && h.forget.moved && h.forget.atAnswer.listed && !h.forget.atAnswer.inFile,
    '③c (2) Forget a browser, its row\'s landing NOT come inside the bound: answered set-aside-not-on-disk — the folder set aside, its row listed here, not on disk (a restart before the landing leaves the folder with no row naming it); released, the row lands by itself', h.forget);
  ok(h.orphan.notOnDisk && h.orphan.code === 'set-aside-not-on-disk' && h.orphan.moved && h.orphan.atAnswer.listed && !h.orphan.atAnswer.inFile,
    '③c (2) Forget an orphan folder, the same: set-aside-not-on-disk — moved aside, listed, its row not on disk yet; released, it lands', h.orphan);
  ok(h.delete.notOnDisk && h.delete.code === 'delete-not-on-disk' && h.delete.removed && !h.delete.atAnswer.inFile,
    '③c (2) Delete permanently, its record\'s landing NOT come: answered delete-not-on-disk — the folder gone, the file\'s row still undeleted (a restart shows it again for a folder that is gone); released, the mark lands', h.delete);
  const l = await scene(R, false);
  ok([l.forget, l.orphan, l.delete].every((x) => x.code === null && !x.notOnDisk && x.atAnswer.inFile) && l.forget.moved && l.orphan.moved && l.delete.removed,
    '③c (2) landed inside the bound: each press answers with no code, its row (its deletion mark) on disk at the answer', { forget: l.forget.code, orphan: l.orphan.code, delete: l.delete.code });
  const x = await scene(RNA, true);
  ok([x.forget, x.orphan, x.delete].every((y) => y.code === null && !y.notOnDisk && !y.atAnswer.inFile),
    'CONTROL ③c: presses that do not await their row\'s landing — each answered done (no code) while its row is not on disk — RED', { forget: x.forget.atAnswer, orphan: x.orphan.atAnswer, delete: x.delete.atAnswer });
}

// ═══ ③d A SET-ASIDE FOLDER NO ROW NAMES IS LISTED AGAIN (B-574d «browser-trace» follow, 主开发 r14083 (2)) ═══
// A crash between a Forget's move aside and its row's landing leaves a `.forgotten-` folder the ledger never names, and the orphan list
// skips that name: at the release nothing listed it again. Now the listing files it AGAIN as a ledger row (its origin and set-aside time
// from its own name), once; its Delete permanently is the person's press; never while the ledger is HELD. RED: the release's skip — the
// folder in neither list (no orphan row, no ledger row)
console.log('— ③d a set-aside folder no row names is listed again');
{
  const SWRd = require('../src/store-writer.js'), STANDd = require('./fixtures/store-stand-writer.cjs');
  const REPOD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const SRCD = fs.readFileSync(path.join(REPOD, 'src/server/browser-trace.js'), 'utf8');
  const RSKIP = mutantCopies('hk-unnamed-skip', REPOD).load('src/server/browser-trace.js', anchored(SRCD,
    "    refileUnnamed(names);   // B-574d «browser-trace» follow: a set-aside folder no row names — filed again in the ledger (its Delete the person's)\n", '', 'hk-unnamed-skip'), 'unnamed-skipped');
  const until = async (fn, what, ms = 15000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error(`waited ${ms} ms for ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
  let k = 0;
  const lost = async (Mod, { held = false } = {}) => {
    const tag = `d${++k}`, D = path.join(ROOT, 'unnamed-' + tag); fs.mkdirSync(D, { recursive: true });
    const at = clock - 3 * 86400000, from = dirOf('lost-' + tag), to = from + T.FORGOTTEN_SUFFIX + at;   // what the crash left: moved aside, no row
    fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, 'Local State'), '{}');
    const F = path.join(D, 'browser-forgotten.json'); fs.writeFileSync(F, JSON.stringify({ version: 1, forgotten: [] }));
    if (held) fs.chmodSync(F, 0o000);   // a ledger this process may not read: its emptiness is no evidence
    const S = STANDd.make(path.join(D, 'stand')), W = SWRd.create({ log: quiet, workerPath: S.path, durableMs: 60000, graceMs: 15000 });
    const tr = Mod.create({ dataDir: D, homeDir: HOME, keeper: stubKeeper, bridge, serverSetting: (x) => settings[x], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0, storeWriter: W });
    const out = { tag };
    try {
      const v = await tr.housekeeping();
      const rows = (v.forgotten || []).filter((r) => r.dir === to);
      out.listed = rows.length; out.asOrphan = (v.orphans || []).some((o) => o.dir === to);
      out.row = rows[0] ? { from: rows[0].from, at: rows[0].at, label: rows[0].label, why: rows[0].why } : null;
      out.unread = !!v.forgottenUnread;
      if (!held && rows[0]) {
        await until(() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).forgotten.some((r) => r.dir === to); } catch { return false; } }, 'the filed-again row on disk');
        out.onDisk = true;
        const again = await tr.housekeeping(); out.once = again.forgotten.filter((r) => r.dir === to).length === 1;
        const d = await tr.deleteForgotten(rows[0].id); out.deleted = d.ok === true && !fs.existsSync(to);
      }
    } finally { try { fs.chmodSync(F, 0o600); } catch { } try { tr.shutdown(); } catch { } try { W.stop(); } catch { } try { fs.rmSync(to, { recursive: true, force: true }); } catch { } }
    return out;
  };
  const a = await lost(R);
  ok(a.listed === 1 && !a.asOrphan && !!a.row && a.row.from === dirOf('lost-' + a.tag) && a.row.at === clock - 3 * 86400000 && a.row.label === 'lost-' + a.tag && /listed again/.test(a.row.why) && a.onDisk && a.once && a.deleted,
    '③d a set-aside folder no row names (what a crash between the move and the row\'s landing leaves) is listed AGAIN — filed as a ledger row with its origin and its set-aside time read from its own name, on disk, once; never shown as an orphan; the person\'s Delete permanently removes it', a);
  const h = await lost(R, { held: true });
  ok(h.unread && h.listed === 0, '③d …never while the ledger is HELD (unreadable): its emptiness is no evidence — nothing filed, the hold said', h);
  const x = await lost(RSKIP);
  ok(x.listed === 0 && !x.asOrphan, 'CONTROL ③d: the release\'s skip — the set-aside folder is in NEITHER list (no orphan row, no ledger row): nothing a person can act on — RED', x);
}

// ═══ ④ THE ROUTES in-process ════════════════════════════════════════════════
console.log('— ④ the routes: the session-or-key match, the frame, PATCH, housekeeping, host refused');
{
  const { router, setup } = require('../src/routes/browser-trace.js');
  const activeSessions = new Map([['sess-1', { _browserKey: KEY_A }], ['sess-resumed', { _browserKey: KEY_A }]]);
  // the bindings READER (P0 r5/r7's store, stubbed): a STOPPED conversation has no live record — its key is looked up by the CLI's own id
  const bindings = { lookup: (c) => (c === 'conv-a' ? KEY_A : '') };
  setup({ keeper: stubKeeper, trace: hk, activeSessions, bindings });
  const app = express(); app.use(express.json()); app.use(router);
  const srv = http.createServer(app); servers.push(srv);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, p, body) => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const ct = r.headers.get('content-type') || ''; return { status: r.status, headers: r.headers, body: ct.includes('json') ? await r.json() : await r.arrayBuffer() }; };
  const l1 = await call('GET', `/api/browser/actions?sessionId=sess-1`);
  ok(l1.status === 200 && l1.body.entries.length === 5 && l1.body.browserKey === KEY_A && l1.body.traceOn === true, 'GET /api/browser/actions?sessionId= answers that session\'s entries (all scopes)');
  const l2 = await call('GET', `/api/browser/actions?sessionId=sess-resumed`);
  ok(l2.status === 200 && l2.body.entries.length === 5, 'a RESUMED session (new webui id, same browser key) finds the same entries — the key matches, not the id');
  const l3 = await call('GET', `/api/browser/actions?sessionId=sess-unknown`);
  ok(l3.status === 200 && l3.body.entries.length === 0 && l3.body.browserKey === null, 'a session that is not live and recorded nothing: empty, honestly');
  // the client half (P5): a STOPPED conversation's cards ask by the CLI's conversation id — the bindings store answers the key
  const lc = await call('GET', `/api/browser/actions?conversation=conv-a`);
  ok(lc.status === 200 && lc.body.entries.length === 5 && lc.body.browserKey === KEY_A && lc.body.keyFrom === 'conversation' && lc.body.sessionId === null, 'GET …/trace?conversation= finds a STOPPED conversation\'s actions through the bindings store (keyFrom: conversation)');
  ok((await call('GET', `/api/browser/actions?conversation=conv-unknown`)).body.entries.length === 0 && (await call('GET', `/api/browser/actions?conversation=conv-unknown`)).body.browserKey === null, 'an unbound conversation: empty, key null');
  const lk = await call('GET', `/api/browser/actions?browserKey=${KEY_A}`);
  ok(lk.status === 200 && lk.body.entries.length === 5 && lk.body.keyFrom === 'given', 'a browserKey given outright matches too (keyFrom: given)');
  ok((await call('GET', `/api/browser/actions?browserKey=nope`)).status === 400 && (await call('GET', `/api/browser/actions?sessionId=sess-1&browserKey=nope`)).status === 400, 'a malformed browserKey is 400 even beside a good sessionId');
  const lp = await call('GET', `/api/browser/actions?sessionId=sess-1&conversation=conv-a`);
  ok(lp.status === 200 && lp.body.keyFrom === 'session' && lp.body.entries.length === 5, 'a LIVE session\'s own key wins over the conversation lookup (keyFrom: session)');
  const first = l1.body.entries[0];
  const l4 = await call('GET', `/api/browser/actions?sessionId=sess-1&from=${first.at}&to=${first.at}&limit=1`);
  ok(l4.status === 200 && l4.body.entries.length === 1 && l4.body.entries[0].id === first.id, 'the window and the limit apply');
  ok((await call('GET', `/api/browser/actions?sessionId=sess-1&profile=${T.EPHEMERAL_SCOPE}`)).body.entries.length === 0 && (await call('GET', `/api/browser/actions?sessionId=sess-1&profile=nope`)).status === 400 && (await call('GET', `/api/browser/actions`)).status === 400, 'profile = ephemeral | id | empty; a bad one and a missing sessionId are 400');
  ok((await call('GET', `/api/browser/actions?sessionId=sess-1&host=h1`)).status === 400 && (await call('GET', `/api/browser/actions?sessionId=sess-1&host=h1`)).body.code === 'unsupported-host', 'host is refused by name');
  const one = await call('GET', `/api/browser/actions/${first.id}`);
  ok(one.status === 200 && one.body.entry.id === first.id && (await call('GET', `/api/browser/actions/tr-000000000000`)).status === 404 && (await call('GET', `/api/browser/actions/x`)).status === 400, 'one entry; unknown 404; a bad id 400');
  const fr = await call('GET', `/api/browser/actions/${first.id}/frame/before`);
  ok(fr.status === 200 && fr.headers.get('content-type') === 'image/jpeg' && fr.headers.get('x-content-type-options') === 'nosniff' && Buffer.from(fr.body).toString() === 'JPEG-BYTES-f1', 'the before frame is served image/jpeg + nosniff — the bytes the stream carried');
  ok((await call('GET', `/api/browser/actions/${first.id}/frame/middle`)).status === 400 && (await call('GET', `/api/browser/actions/tr-000000000000/frame/after`)).status === 404, 'which ∈ {before, after}; a gone entry is 404');
  const pt = await call('PATCH', `/api/browser/profiles/${P1}`, { record: true });
  ok(pt.status === 200 && gateOf(pt.body.changed.record) && pt.body.changed.record.now === true && profiles[0].record === true, 'PATCH edits `record` through the keeper');
  await call('PATCH', `/api/browser/profiles/${P1}`, { record: false });
  const bad = await call('PATCH', `/api/browser/profiles/${P1}`, { dir: '/etc' });
  ok(bad.status === 400 && verdictOf(/dir/.test(bad.body.error)), 'an unknown field is refused BY NAME');
  ok((await call('PATCH', `/api/browser/profiles/bp-00000099`, { record: true })).status === 404 && (await call('PATCH', `/api/browser/profiles/x`, {})).status === 400, 'unknown profile 404; bad id 400');
  const h = await call('GET', `/api/browser/housekeeping`);
  ok(h.status === 200 && gateOf(Array.isArray(h.body.profiles)) && gateOf(Array.isArray(h.body.orphans)) && gateOf(Array.isArray(h.body.forgotten)) && h.body.limits.staleDays === T.STALE_PROFILE_DAYS, 'GET /api/browser/housekeeping is the panel\'s view');
  const sw = await call('POST', `/api/browser/housekeeping/sweep`);
  ok(sw.status === 200 && gateOf(sw.body.ok) && sw.body.removed === 0 && verdictOf(Array.isArray(sw.body.plan.kept)), 'POST …/sweep runs it now and answers the plan');
  const fg = await call('POST', `/api/browser/profiles/${P1}/forget`);
  ok(fg.status === 409 && fg.body.code === 'leased', 'forget on a leased profile is 409 leased');
  ok((await call('POST', `/api/browser/forgotten/fg-00000000/delete`)).status === 404 && (await call('POST', `/api/browser/forgotten/nope/delete`)).status === 400, 'forgotten delete: unknown 404, bad id 400');
  ok((await call('POST', `/api/browser/orphans/adopt`, { dir: dirOf('x') })).status === 400 && (await call('POST', `/api/browser/orphans/forget`, { dir: '/etc' })).status === 400 && (await call('POST', `/api/browser/orphans/forget`, { dir: '/etc' })).body.code === 'not_ours', 'adopt needs a label; forgetting /etc is not_ours');
  const rl = await call('GET', `/api/browser/recordings/${P1}`);
  ok(rl.status === 200 && gateOf(Array.isArray(rl.body.recordings)) && rl.body.live === null && (await call('GET', `/api/browser/recordings/${P1}/../x.webm`)).status !== 200 && (await call('GET', `/api/browser/recordings/${P1}/nope-1.webm`)).status === 404, 'the recordings list; a bad name never resolves; a missing file is 404');
  srv.close();
}

// ═══ ⑤ THE REAL KEEPER'S SEAM over the fake agent-browser ═══════════════════
console.log('— ⑤ the real keeper: onLease + addDigest + updateProfile');
{
  const rtEnv = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME };
  const DATA2 = path.join(ROOT, 'data2'); fs.mkdirSync(DATA2, { recursive: true });
  const keeper = K.create({
    dataDir: DATA2, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([KEY_A, KEY_B]), runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }),
    log: quiet, now, install: false,
  });
  realKeeper = keeper;
  const events = [];
  keeper.onLease((ev) => events.push(ev));
  const rb = fakeBridge();
  const rec = R.create({ dataDir: DATA2, homeDir: HOME, keeper, bridge: rb, serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
  rec.install();
  const p = keeper.createProfile({ label: 'Seam' }, { owner: { kind: 'session', id: KEY_A } });
  await keeper.attach({ profileId: p.id, browserKey: KEY_A, sessionId: 'sess-1' });
  ok(gateOf(events.some((e) => e.kind === 'browser-ready' && e.profileId === p.id)) && verdictOf(events.some((e) => e.kind === 'attach' && e.profileId === p.id && e.browserKey === KEY_A && e.sessionId === 'sess-1' && e.created === true)), 'attach emits browser-ready (from the start) and attach (created)');
  ok(events.findIndex((e) => e.kind === 'browser-ready') < events.findIndex((e) => e.kind === 'attach'), '…in that order: the browser is up before the lease is announced');
  await until(() => rb.taps.has(`sess-1|${p.id}`));
  ok(gateOf(rb.taps.has(`sess-1|${p.id}`)) && rec._taps.size === 1, 'the recorder\'s tap is armed through the seam');
  const u = keeper.updateProfile(p.id, { record: true });
  ok(gateOf(u.changed.record) && u.changed.record.was === false && u.changed.record.now === true && keeper.profile(p.id).record === true && verdictOf(events.some((e) => e.kind === 'profile-updated' && e.changed.record)), 'updateProfile flips record and announces was → now');
  let err = null; try { keeper.updateProfile(p.id, { dir: '/etc', provider: 'cdp' }); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'bad-request' && verdictOf(/dir, provider/.test(err.message)), 'anything but record / label / notes is refused by name');
  ok(keeper.updateProfile(p.id, { label: 'Seam' }).changed.label === undefined && keeper.updateProfile(p.id, { label: 'Seam 2' }).changed.label.now === 'Seam 2', 'the label validates like a create; the same label changes nothing');
  const dirBefore = keeper.profile(p.id).dir;
  const pl = keeper.updateProfile(p.id, { label: '/etc/passwd' });
  ok(gateOf(pl.changed.label) && keeper.profile(p.id).dir === dirBefore && keeper.profile(p.id).dir !== '/etc/passwd', 'a label is free text and NEVER reaches the directory (the dir derives from the id — the registry\'s own rule)');
  ok(gateOf(keeper.list().recording) && keeper.list().traceOn === true && typeof keeper.list().traceTaps === 'number', 'the recorder\'s digest is merged into list() (recording / traceOn / traceTaps)');
  keeper.detach({ profileId: p.id, browserKey: KEY_A });
  ok(gateOf(events.some((e) => e.kind === 'detach' && e.profileId === p.id)) && !rb.taps.has(`sess-1|${p.id}`) && rec._taps.size === 0, 'detach emits detach and the tap is gone');
  await keeper.stop(p.id, { why: 'test' });
  ok(verdictOf(events.some((e) => e.kind === 'browser-stopped' && e.profileId === p.id)), 'stop emits browser-stopped');
  rec.shutdown();
  keeper.shutdown();
  realKeeper = null;
}

// ═══ ⑥ THE CLIENT HALF: the PURE helpers the tool card / the timeline / the panel draw with, and the WIRING PINS ═══
console.log('— ⑤b the moved line\'s must 3: a Forget\'s four steps carry the lineage to the new name (the real keeper + browser-trace)');
{
  // 主开发 2026-11-19 22:38Z (must 3): the census cure (finding 6) put the record's landing BEFORE the rename — and the removal's own
  // retire remember then found the folder still at its old path, read its marker's token, found the entry under the new name (whose
  // folder did not exist yet), judged it «moved» and RE-KEYED THE LINEAGE BACK to the old path; the rename then emptied that path
  // (the next boot prunes it; the folder adopted back has no lineage — test-browser-share-model S75b's very red). The four steps of
  // a Forget of a launched local profile, the lineage's key read after each: the remember (old path) → the move (the new name) →
  // the removal (STILL the new name) → the rename (the new name) — and the registry on disk names the new name. RED (anchored, in a
  // copy): the removal's skip cut — its remember re-keys the entry back, and the disk names the gone path.
  const REPO3 = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const KSRC3 = fs.readFileSync(path.join(REPO3, 'src/server/browser-keeper.js'), 'utf8');
  const SKIP = "    if (lineageMoved && p.dir) lineageLedger('retire-skipped-forget', { dir: dirKeyOf(p.dir), id });\n    else {\n";
  ok(KSRC3.split(SKIP).length === 2, 'control setup: the removal\'s skip of a Forget\'s lineage is found once in browser-keeper.js');
  const walk = async (Kmod, name, { Rmod = R, refuses = false } = {}) => {   // `refuses`: the storage takes no rename of that folder
    const D3 = path.join(ROOT, name), H3 = path.join(ROOT, name + '-home'), AB3 = path.join(H3, '.agent-browser'), FD = path.join(AB3, 'vs-forget-walk');
    fs.mkdirSync(D3, { recursive: true }); fs.mkdirSync(path.join(FD, 'Default'), { recursive: true, mode: 0o700 });
    const rtEnv3 = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME: H3 };
    const kb = Kmod.create({ dataDir: D3, homeDir: H3, env: () => rtEnv3, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: rtEnv3 }), facts: F.createBrowserFacts({ env: rtEnv3 }), log: quiet, now, install: false });
    const p = kb.adoptDirectory({ label: 'to-forget', dir: FD }).profile;
    kb._reg().browsers[p.id] = { state: 'ended', pid: null, host: 'pod-prev', hosts: ['pod-prev'] };   // launched here once, ended: its retire remembers
    const keys = () => Object.keys(kb._reg().dirHosts || {}).filter((k) => k === FD || k.startsWith(FD + '.')).map((k) => (k === FD ? 'old' : 'new')).join('|') || '-';
    const steps = [];
    for (const nm of ['lineageKeyOf', 'moveDirLineage', 'removeProfile']) { const f = kb[nm]; kb[nm] = (...a) => { const r = f(...a); steps.push(`${nm}:${keys()}`); return r; }; }
    const rs = fs.renameSync;
    fs.renameSync = function (a, b, ...x) { if (refuses && String(a) === FD) { steps.push('refused'); throw Object.assign(new Error('a placed refusal'), { code: 'EACCES' }); } const r = rs.call(this, a, b, ...x); if (String(a) === FD) steps.push(`rename:${keys()}`); return r; };
    const bt = Rmod.create({ dataDir: D3, homeDir: H3, keeper: kb, bridge: fakeBridge(), serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
    let fr = null, err = null; try { fr = await bt.forgetProfile(p.id, { replyMs: 20000 }); } catch (e) { err = e && e.message; } finally { fs.renameSync = rs; }
    require(path.join(REPO3, 'src/store-writer.js')).storeWriter().flushSync();   // the registry's write is the store writer's: landed before the file is read
    const disk = JSON.parse(fs.readFileSync(path.join(D3, 'browser-profiles.json'), 'utf8'));
    const onDisk = Object.keys(disk.dirHosts || {}).filter((k) => k === FD || k.startsWith(FD + '.')).map((k) => (k === FD ? 'old' : 'new')).join('|') || '-';
    const listed = refuses ? (await bt.orphans()).orphans.some((o) => o.dir === FD) : null;
    try { kb.shutdown(); } catch { }
    return { ...(refuses ? { left: (fr && fr.left) || null, listed } : {}), err, moved: !!(fr && fr.to) && fs.existsSync(fr.to) && !fs.existsSync(FD), steps: steps.join(' → '), onDisk };
  };
  const w = await walk(K, 'forget-walk');
  ok(!w.err && gateOf(w.moved) && w.steps === 'lineageKeyOf:old → moveDirLineage:new → removeProfile:new → rename:new' && w.onDisk === 'new', 'must 3: a Forget\'s four steps — the remember (old path), the move (new name), the removal (STILL the new name), the rename (the new name) — and the registry ON DISK names the new name', w);
  const KX = mutantCopies('hk-forget-walk', REPO3).load('src/server/browser-keeper.js', anchored(KSRC3, SKIP, '    {\n', 'hk-no-forget-skip'), 'no-forget-skip');
  const wx = await walk(KX, 'forget-walk-mut');
  ok(gateOf(wx.steps.includes('removeProfile:old')) && wx.onDisk === 'old', 'CONTROL (the removal\'s skip cut, in a copy): its retire remember re-keys the lineage BACK to the old path, and the disk names a path the rename emptied — RED', wx);
  // row B-10dd: THE HUB STOPS RIGHT BEHIND THE REMOVAL. Its last write (the writer's flush, in that very step) lands the removal, and nothing runs any more behind an await: the folder is aside by then, under the name its lineage has
  const stops = async (Rmod, name) => {
    const D4 = path.join(ROOT, name), H4 = path.join(ROOT, name + '-home'), FD = path.join(H4, '.agent-browser', 'vs-forget-stop'); fs.mkdirSync(D4, { recursive: true }); fs.mkdirSync(FD, { recursive: true, mode: 0o700 });
    const env4 = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME: H4 }, writer = require(path.join(REPO3, 'src/store-writer.js')).storeWriter();
    const kb = K.create({ dataDir: D4, homeDir: H4, env: () => env4, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: env4 }), facts: F.createBrowserFacts({ env: env4 }), log: quiet, now, install: false });
    const file = path.join(D4, 'browser-profiles.json'), disk = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')).profiles; } catch (e) { return e.code; } }, p = kb.adoptDirectory({ label: 'to-forget', dir: FD }).profile, own = kb.removeProfile; let at = null;
    writer.flushSync(); const first = Array.isArray(disk()) && disk().length;   // the folder's record is on the disk before it is forgotten
    kb.removeProfile = (...a) => { const r = own(...a), w = writer.flushSync(), now4 = disk(); at = { first, left: w.left.length, record: !Array.isArray(now4) || now4.some((x) => x.id === p.id), old: fs.existsSync(FD), aside: fs.readdirSync(path.dirname(FD)).filter((n) => /\.forgotten-/.test(n)).length }; return r; };
    const bt = Rmod.create({ dataDir: D4, homeDir: H4, keeper: kb, bridge: fakeBridge(), serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 });
    const fr = await bt.forgetProfile(p.id, { replyMs: 20000 }); try { kb.shutdown(); } catch { } return { at, to: !!(fr && fr.to) && fs.existsSync(fr.to), left: fr && fr.left || null };
  };
  const stopped = await stops(R, 'forget-stop');
  const TSRC3 = fs.readFileSync(path.join(REPO3, 'src/server/browser-trace.js'), 'utf8');
  const stoppedX = await stops(mutantCopies('hk-forget-stop', REPO3).load('src/server/browser-trace.js', anchored(TSRC3, 'lineageMoved: exists, aside: moveAside });', 'lineageMoved: exists });', 'the folder behind an await'), 'behind-an-await'), 'forget-stop-mut');
  ok(!!stopped.at && stopped.at.first === 1 && !stopped.at.record && !stopped.at.old && stopped.at.aside === 1 && stopped.to, 'the hub stops right behind a Forget\'s removal: the record is gone from the disk, and the folder stands aside in the same step', stopped);
  ok(!!stoppedX.at && !stoppedX.at.record && stoppedX.at.old && stoppedX.at.aside === 0 && stoppedX.to, 'RED (the folder moved behind an await): the record is gone and the folder stands at its old path, named by nobody', stoppedX);
  // 主开发 r18701: the storage refuses the folder's rename IN THE STEP OF THE LANDING (inside the writer's own settle): its lineage goes back to the name the folder has, there and on the disk, and Housekeeping lists it
  const PUT_BACK = 'putBack(); lost = ', no = await walk(K, 'forget-refused', { refuses: true });
  const noX = await walk(K, 'forget-refused-mut', { refuses: true, Rmod: mutantCopies('hk-forget-refused', REPO3).load('src/server/browser-trace.js', anchored(TSRC3, PUT_BACK, 'lost = ', 'the lineage stays under the new name'), 'lineage-not-back') });
  ok(!no.err && !no.moved && /it stays at /.test(no.left || '') && no.steps === 'lineageKeyOf:old → moveDirLineage:new → removeProfile:new → refused → moveDirLineage:old' && no.onDisk === 'old' && no.listed, 'the folder cannot be moved at the landing: it is said to stay, its lineage is back under the name it has, on the disk too, and Housekeeping lists it', no);
  ok(noX.onDisk === 'new' && noX.listed, 'RED (the lineage is not put back): the registry names a folder that is not there, and the one that is there has none', noX);
  // …and WHILE THE REMOVAL WAITS FOR THE DISK (its landing in the scene's hand) the folder is no leftover: not listed, not set aside, not adopted; its record has left memory, and nothing else names it
  const goes = async (name, { Kmod = K, Rmod = R } = {}) => {
    const D5 = path.join(ROOT, name), H5 = path.join(ROOT, name + '-home'), FD = path.join(H5, '.agent-browser', 'vs-forget-late'); fs.mkdirSync(D5, { recursive: true }); fs.mkdirSync(path.join(FD, 'Default'), { recursive: true, mode: 0o700 });
    const env5 = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME: H5 }, writer = require(path.join(REPO3, 'src/store-writer.js')).storeWriter(), own = writer.afterLanding, waits = [];
    const kb = Kmod.create({ dataDir: D5, homeDir: H5, env: () => env5, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: env5 }), facts: F.createBrowserFacts({ env: env5 }), log: quiet, now, install: false });
    const p = kb.adoptDirectory({ label: 'to-forget', dir: FD }).profile, bt = Rmod.create({ dataDir: D5, homeDir: H5, keeper: kb, bridge: fakeBridge(), serverSetting: (k) => settings[k], broadcast: () => { }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 }); writer.flushSync();
    const said = async (fn) => { try { await fn(); return 'done'; } catch (e) { return e.code || e.message; } }, listed = async () => (await bt.orphans()).orphans.some((o) => o.dir === FD);
    writer.afterLanding = function (file, ...a) { return /browser-profiles\.json$/.test(String(file)) ? new Promise((r) => { waits.push(() => r(own.call(writer, file, ...a))); }) : own.call(writer, file, ...a); };
    const out = {}; let fr = null;
    try {
      const f = bt.forgetProfile(p.id, { replyMs: 20000 }); for (let i = 0; i < 400 && !waits.length; i++) await new Promise((r) => setTimeout(r, 5));
      const going = async () => (await bt.housekeeping()).going.map((g) => [g.kind, g.label, g.dir === FD, g.why, Number.isFinite(g.since)].join(' ')).join();
      Object.assign(out, { waits: waits.length, record: !!kb.profile(p.id), going: await going(), listed: await listed(), set: await said(() => bt.forgetOrphan(FD)), adopt: await said(() => bt.adoptOrphan({ dir: FD, label: 'kept after all' })), byAgent: kb.adoptDirectory({ label: 'kept by an agent', dir: FD }).profile ? 'done' : 'refused', taken: kb.profileDirRegistered(FD) && kb.registeredDirs().includes(FD) });
      writer.afterLanding = own; for (const go of waits) go(); fr = await f; out.goingAfter = await going(); out.takenAfter = kb.profileDirRegistered(FD);
    } finally { writer.afterLanding = own; }
    out.then = { left: (fr && fr.left) || null, aside: !!(fr && fr.to) && fs.existsSync(fr.to), old: fs.existsSync(FD), named: kb._reg().profiles.filter((x) => x.dir === FD).length, listed: await listed() }; try { kb.shutdown(); } catch { }
    return out;
  };
  const TM = mutantCopies('hk-forget-going', REPO3), late = await goes('forget-late');
  ok(late.waits > 0 && !late.record && !late.listed && late.set === 'leased' && late.adopt === 'adopt_failed' && late.byAgent === 'refused' && late.going === '' && late.goingAfter === '' && late.taken && !late.takenAfter, 'the removal is not on the disk yet, and the press waits for it still: no list says that it is on its way (an ordinary removal is told once, as done); Housekeeping lists no leftover, and the folder is neither set aside nor adopted, by a person or by an agent, nor free for another browser or a sweep (it counts as a named one\'s until then)', late);
  ok(late.then.aside && !late.then.old && !late.then.left && late.then.named === 0 && !late.then.listed, '…and once it is, the folder goes aside as every other', late.then);
  const lx = await goes('forget-late-list', { Rmod: TM.load('src/server/browser-trace.js', anchored(TSRC3, '.filter((c) => !isGoing(c.dir));', ';', 'listed while it goes'), 'listed-while-it-goes') });
  ok(lx.listed, 'RED (the list does not ask): the folder stands there as nobody\'s', lx);
  const sx = await goes('forget-late-set', { Rmod: TM.load('src/server/browser-trace.js', anchored(TSRC3, '    if (isGoing(real)) throw namedError(', '    if (false) throw namedError(', 'set aside while it goes'), 'set-aside-while-it-goes') });
  ok(sx.set === 'done' && !sx.then.left && !sx.then.aside && !sx.then.old, 'RED (its set-aside does not ask): the folder is moved from under the Forget, which finds nothing left to move', sx);
  const ax = await goes('forget-late-adopt', { Kmod: TM.load('src/server/browser-keeper.js', anchored(KSRC3, '    if (goesAside(dir)) return { profile: null,', '    if (false) return { profile: null,', 'adopted while it goes'), 'adopted-while-it-goes') });
  ok(ax.adopt === 'done' && ax.then.named === 1 && !ax.then.old, 'RED (its adoption does not ask): the folder is carried away from under its new record', ax);
  const nx = await goes('forget-late-free', { Kmod: TM.load('src/server/browser-keeper.js', anchored(KSRC3, ', ...[...goingAside].map(([dir, g]) => ({ dir, label: g.label }))]', ']', 'free while it goes'), 'free-while-it-goes') });
  ok(nx.taken === false && nx.then.aside, 'RED (it is named by nobody while it goes): another browser may start on it, a sweep may take it', nx);
  // 主开发 r18896: THE PRESS IS ANSWERED WHILE THE DRIVE IS NOT. A profile's folder, and a leftover one that no record names (its lineage alone does): the reply goes out at its bound, nothing has moved, the panel is told; the landing
  // moves it, by itself, and the panel is told again. Whoever opened the folder in that time keeps it (`held`): asked again at the landing
  // these scenes run side by side: `inHand` = the registries whose landing is in a scene's hand, by file
  const ZH_WORDS = (await import('../src/lib/i18n-zh.js')).default, inHand = new Map(), lands = require(path.join(REPO3, 'src/store-writer.js')).storeWriter(), landsOwn = lands.afterLanding;
  lands.afterLanding = (f, step, o = {}) => { const by = inHand.get(path.resolve(String(f))); return by ? by(step, o) : landsOwn.call(lands, f, step, o); };
  const pressed = async (name, kind, { Kmod = K, Rmod = R, held = false, refused = false, gone = false, lost = false, inTime = false, plain = false, noLineage = false, turnedDown = false } = {}) => {
    const D6 = path.join(ROOT, name), H6 = path.join(ROOT, name + '-home'), base = path.join(H6, '.agent-browser'); fs.mkdirSync(D6, { recursive: true }); fs.mkdirSync(path.join(base, 'vs-pressed', 'Default'), { recursive: true, mode: 0o700 });
    const FD = path.join(fs.realpathSync(base), 'vs-pressed'), env6 = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME: H6 }, waits = [], told = [], notices = [], hears = [], bounds = [];
    const kb = Kmod.create({ dataDir: D6, homeDir: H6, env: () => env6, broadcast: (m) => { if (m.type === 'browser-housekeeping-updated') hears.push(kb.goingAsideRows().map((g) => g.why + ' ' + (g.code || '')).join()); }, serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: env6 }), facts: F.createBrowserFacts({ env: env6 }), log: quiet, now, install: false });
    const p = kind === 'profile' ? kb.adoptDirectory({ label: 'vs-pressed', dir: FD }).profile : (kb.list(), null), file = path.join(D6, 'browser-profiles.json');
    kb._reg().dirHosts = noLineage ? {} : { ...(kb._reg().dirHosts || {}), [FD]: { hosts: ['host-late'], at: 1 } };
    const bt = Rmod.create({ dataDir: D6, homeDir: H6, keeper: kb, bridge: fakeBridge(), serverSetting: (k) => settings[k], serverNotice: (key, text, o) => { notices.push([key.split(':').slice(0, 2).map((x) => (p && x === p.id ? 'ID' : x)).join(':'), text === o.i18n.key.replace('{label}', o.i18n.params.label).replace('{path}', FD), o.i18n.key.startsWith('Deleted'), !!ZH_WORDS[o.i18n.key]].join(' ')); return 1; }, broadcast: (m) => { if (m.type === 'browser-housekeeping-updated') told.push(m.forgotten ? 'row' : 'look'); }, log: quiet, now, execFileImpl: fakeDu, sweepEveryMs: 0 }); lands.flushSync([file]);
    if (gone) fs.rmSync(FD, { recursive: true });
    // the drive in the scene's hand: the reply's own bound runs, the step waits for `waits`
    inHand.set(path.resolve(file), (step, o) => new Promise((res) => { let said = false; const say = (r) => { if (!said) { said = true; res(r); } }; waits.push(() => landsOwn.call(lands, file, step, { ...o, timeoutMs: 20000 }).then(say)); if (Number.isFinite(o.timeoutMs)) { bounds.push(o.timeoutMs); setTimeout(() => say({ landed: false }), Math.min(o.timeoutMs, plain ? 60 : Infinity)); } }));
    const lying = () => ({ there: fs.existsSync(FD), aside: fs.readdirSync(base).filter((n) => /^vs-pressed\.forgotten-/.test(n)).length }), going = async () => (await bt.housekeeping()).going.map((g) => [g.kind, g.label, g.dir === FD, g.why].join(' ')).join();
    let out = null;
    try {
      const press = (o) => (p ? bt.forgetProfile(p.id, o) : bt.forgetOrphan(FD, o)), keysNow = () => Object.keys(kb._reg().dirHosts || {}).map((k) => (k === FD ? 'old' : 'new')).join();
      if (turnedDown) { kb.removeProfile = () => { throw Object.assign(new Error('somebody uses it'), { code: 'leased' }); }; let code = null; try { await press({ replyMs: 60 }); } catch (e) { code = e.code; } return { code, ...lying(), named: keysNow() }; }
      if (inTime) {   // the landing comes inside the bound, and a browser opened the folder just before it
        const going1 = press({ replyMs: 20000 }).then((x) => ({ left: x.left || null }), (e) => ({ left: e.message })); for (let i = 0; i < 1000 && !waits.length; i++) await new Promise((r2) => setTimeout(r2, 5));
        kb.folderHeld = () => ({ pid: 0 }); inHand.delete(path.resolve(file)); await Promise.all(waits.map((go) => go())); return { stays: /a browser that runs uses it by now/.test((await going1).left || ''), ...lying(), named: keysNow(), notices: notices.length };
      }
      const r = await press(plain ? {} : { replyMs: 60 });
      out = { code: r.code || null, to: r.to, ...lying(), going: await going(), told: told.join() };
      if (refused) { fs.chmodSync(D6, 0o500); kb.moveDirLineage(Object.keys(kb._reg().dirHosts)[0], FD + '-x'); for (let i = 0; i < 1000 && !lands.stats().some((s) => s.file === path.resolve(file) && s.failures > 0); i++) await new Promise((r2) => setTimeout(r2, 5)); fs.chmodSync(D6, 0o700); return { ...out, hears: hears.slice() }; }   // whoever hears it heard it in the step of that failure
      if (plain) out.bounds = bounds.slice(0, 1).join();
      if (held) kb.folderHeld = () => ({ pid: 0 }); if (lost) fs.rmSync(FD, { recursive: true }); told.length = 0; inHand.delete(path.resolve(file)); await Promise.all(waits.map((go) => go())); await new Promise((r2) => setImmediate(r2));
      delete out.then; out.then = { ...lying(), going: await going(), told: told.length > 0, notices: notices.join() }; lands.flushSync([file]); const keys = fs.existsSync(file) ? Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).dirHosts || {}) : []; out.then.named = keys.length === 1 && (keys[0] === FD ? 'old' : /\.forgotten-/.test(keys[0]) ? 'new' : keys[0]);
    } catch (e) { out = { threw: e && (e.code || e.message), ...lying() }; } finally { inHand.delete(path.resolve(file)); try { kb.shutdown(); } catch { } }
    return out;
  };
  const answered = (kind) => ({ code: 'removal-not-on-disk', to: null, there: true, aside: 0, going: `${kind} vs-pressed true no answer`, told: 'look' }), AWAY = { there: false, aside: 1, going: '', told: true, notices: '', named: 'new' }, STAYS = { there: true, aside: 0, going: '', told: true, named: 'old' };
  const cutOf = (f, text, a, b, why, tag) => TM.load(f, anchored(text, a, b, why), tag), T3 = (a, b, why, tag) => ({ Rmod: cutOf('src/server/browser-trace.js', TSRC3, a, b, why, tag) }), K3 = (a, b, why, tag) => ({ Kmod: cutOf('src/server/browser-keeper.js', KSRC3, a, b, why, tag) }), IN_USE = "throw new Error('a browser that runs uses it by now');", root = !!process.getuid && process.getuid() === 0;   // (root writes into a folder that refuses)
  // the ledger of what lies aside is written by the same store writer: its landing in the scene's hand too, by the scene's folder
  const slow = new Set(), durOwn = lands.durable; lands.durable = (f, ...a) => (slow.has(path.dirname(path.resolve(String(f)))) ? new Promise((r) => setTimeout(() => r(true), 400)) : durOwn.call(lands, f, ...a));
  slow.add(path.join(ROOT, 'pressed-plain-folder')); slow.add(path.join(ROOT, 'pressed-plain-folder-mut'));
  let pressedAll = [], more = []; try { pressedAll = await Promise.all([
    pressed('pressed-profile', 'profile'), pressed('pressed-folder', 'folder'), pressed('pressed-profile-held', 'profile', { held: true }), pressed('pressed-folder-held', 'folder', { held: true }),
    pressed('pressed-folder-mut', 'folder', T3('await keeper.setsAside(dir, goAside, { label: path.basename(dir), replyMs })', '{ landed: true, value: goAside() }', 'moved at once', 'moved-at-once')),
    pressed('pressed-folder-held-mut', 'folder', { held: true, ...T3(`(keeper.folderHeld(real) || keeper.folderHeld(dir))) ${IN_USE}`, `false) ${IN_USE}`, 'not asked again', 'folder-not-asked-again') }),
    pressed('pressed-profile-held-mut', 'profile', { held: true, ...T3(`keeper.folderHeld(p.dir)) ${IN_USE}`, `false) ${IN_USE}`, 'not asked again', 'profile-not-asked-again') }),
    pressed('pressed-gone', 'profile', { gone: true }), pressed('pressed-gone-mut', 'profile', { gone: true, ...K3('if (aside && p.dir && lineageMoved) goingAside.set(', 'if (aside && p.dir) goingAside.set(', 'a row for a folder that is gone', 'row-for-a-gone-folder') }),
    ...(root ? [] : [pressed('pressed-refused', 'folder', { refused: true }), pressed('pressed-refused-mut', 'folder', { refused: true, ...K3('if (refusedAs !== was && goingAsideRows().length) {', 'if (false) {', 'a refusal told to nobody', 'refusal-told-to-nobody') })]),
  ]); more = await Promise.all([
    pressed('pressed-bound-profile', 'profile', { plain: true }), pressed('pressed-bound-folder', 'folder', { plain: true }),
    pressed('pressed-lost-profile', 'profile', { lost: true }), pressed('pressed-lost-folder', 'folder', { lost: true }),
    pressed('pressed-in-time-profile', 'profile', { inTime: true }), pressed('pressed-in-time-folder', 'folder', { inTime: true }),
    pressed('pressed-in-time-profile-mut', 'profile', { inTime: true, ...T3("if (typeof keeper.folderHeld === 'function' && keeper.folderHeld(p.dir)) throw", "if (late && typeof keeper.folderHeld === 'function' && keeper.folderHeld(p.dir)) throw", 'asked when it is late alone', 'profile-asked-late-alone') }),
    pressed('pressed-in-time-folder-mut', 'folder', { inTime: true, ...T3("if (keeper && typeof keeper.folderHeld === 'function' && (keeper", "if (late && typeof keeper.folderHeld === 'function' && (keeper", 'asked when it is late alone', 'folder-asked-late-alone') }),
    pressed('pressed-plain-folder', 'folder', { noLineage: true }), pressed('pressed-plain-folder-mut', 'folder', { noLineage: true, ...T3('const landed = await within(landing, replyMs - (tick() - pressed));', 'const landed = await landing;', 'the list of what lies aside waited for whole', 'ledger-waited-whole') }),
    pressed('pressed-turned-down', 'profile', { turnedDown: true }), pressed('pressed-turned-down-mut', 'profile', { turnedDown: true, ...T3('catch (e) { putBack(); throw e; }', 'catch (e) { throw e; }', 'the lineage stays under the new name', 'turned-down-not-back') }),
  ]); } finally { lands.afterLanding = landsOwn; lands.durable = durOwn; }
  const [pp, po, hp, ho, ox, hx, hy, pg, gx, pr, rx] = pressedAll, stays = (notices) => { const { named, ...s } = STAYS; return { ...s, notices, named }; };
  ok(JSON.stringify(pp) === JSON.stringify({ ...answered('profile'), then: AWAY }) && JSON.stringify(po) === JSON.stringify({ ...answered('folder'), then: AWAY }), 'a Forget and a leftover folder set aside while the drive does not answer: replied to at the bound, nothing moved, the panel told; at the landing the folder goes aside by itself, under its lineage\'s new name', JSON.stringify({ pp, po }));
  ok(JSON.stringify(hp) === JSON.stringify({ ...answered('profile'), then: stays('browser-folder-stays:ID true true true') }) && JSON.stringify(ho) === JSON.stringify({ ...answered('folder'), then: stays('browser-folder-stays:leftover true false true') }), '…a browser opened on it in that time: it stays, its lineage back under the name it has, the panel is told, and the person by the hub\'s own notice, whichever window is open by then', JSON.stringify({ hp, ho }));
  ok(ox.there === false && ox.aside === 1 && ox.code !== 'removal-not-on-disk', 'RED (the leftover folder does not wait for the landing): it is moved while the disk names its old path', JSON.stringify(ox));
  ok(!!hx.then && !hx.then.there && !!hy.then && !hy.then.there, 'RED (not asked again at the landing): the folder is moved from under the browser that runs on it', JSON.stringify({ hx, hy }));
  ok(pg.code === 'removal-not-on-disk' && pg.going === '' && !!pg.then && pg.then.notices === '' && gx.going === 'profile vs-pressed true no answer', 'a profile whose folder is gone already: its removal is answered the same, no row says that a folder stays where it is. RED: the row is there', JSON.stringify({ pg, gx }));
  const [bp, bf, lp, lf, ip, itf, ipx, ifx, pl, plx, td, tdx] = more, S = JSON.stringify;
  ok(bp.bounds === '2000' && bf.bounds === '2000' && bp.code === 'removal-not-on-disk' && bf.code === 'removal-not-on-disk', 'the press waits two seconds at the most where its caller says nothing (the two routes do not)', S({ bp, bf }));
  ok(!!lp.then && lp.then.notices === 'browser-folder-stays:ID true false true' && lp.then.aside === 0 && !!lf.then && lf.then.notices === 'browser-folder-stays:leftover true false true' && lf.then.aside === 0, 'the folder was gone by the time it was to be moved: the notice says that, never that it stays', S({ lp, lf }));
  ok(S(ip) === S({ stays: true, there: true, aside: 0, named: 'old', notices: 0 }) && S(itf) === S(ip), 'a browser that opened it a moment before a landing in time keeps it too: said in the answer, its lineage back', S({ ip, itf }));
  ok(!ipx.there && ipx.aside === 1 && !ifx.there && ifx.aside === 1, 'RED (asked only behind a late landing): the folder is moved from under it', S({ ipx, ifx }));
  ok(pl.code === 'set-aside-not-on-disk' && pl.there === false && pl.aside === 1 && plx.code === null, 'a leftover folder without a lineage goes aside at once, and its row in the list is waited for no longer than the press; RED: for as long as the drive takes', S({ pl, plx }));
  ok(td.code === 'leased' && td.there && td.named === 'old' && tdx.code === 'leased' && tdx.named === 'new', 'the removal is refused after all: the lineage is back under the name the folder has; RED: it names a folder that is not there', S({ td, tdx }));
  if (!root) ok(pr.hears && pr.hears[0] === 'refused EACCES' && rx.hears && rx.hears.length === 0, 'the drive refuses while the folder is on its way: the panels are told at once, with the drive\'s own code. RED: they go on saying that it has not answered', JSON.stringify({ pr, rx }));
}
BORN.sceneEnd('⑤ the real keeper and ⑤b the walk of a Forget', { last: true });

console.log('— ⑥ the client half: the PURE card helpers, the wiring pins, the i18n census');
{
  ok(T.bytesText(0) === '0 B' && T.bytesText(1536) === '1.5 KB' && T.bytesText(3 * 1048576) === '3.0 MB' && T.bytesText(2.5 * 1073741824) === '2.50 GB' && T.bytesText(null) === '—' && T.bytesText(-1) === '—', 'bytesText: units, and — for an unmeasured size');
  ok(T.toolCommandText({ command: 'agent-browser click #go' }) === 'agent-browser click #go' && T.toolCommandText({ command: ['bash', '-lc', 'vibespace-browser click @e1'] }) === 'bash -lc vibespace-browser click @e1' && T.toolCommandText({ cmd: 'x' }) === 'x' && T.toolCommandText({}) === '' && T.toolCommandText(null) === '', "toolCommandText: claude's string, codex's argv array, nothing for a non-shell tool");
  ok(gateOf(T.commandDrivesBrowser(T.toolCommandText({ command: ['bash', '-lc', 'cd /w && agent-browser open https://x'] }))) && !T.commandDrivesBrowser(T.toolCommandText({ command: 'ls -la' })) && !T.commandDrivesBrowser('echo agent-browsers'), 'the card gate over both shapes; a word that merely contains the name is not a drive');
  const s1 = T.traceSummary([{ id: 'tr-1', at: 10, ok: true }, { id: 'tr-2', at: 30, ok: false }, { id: 'tr-3', at: 20, ok: null }]);
  ok(s1.n === 3 && s1.failed === 1 && s1.first === 10 && s1.last === 30 && T.traceSummary([]).n === 0 && T.traceSummary(null).n === 0, 'traceSummary: count, failures, first/last');
  ok(JSON.stringify(T.unionWindow([{ from: 5, to: 9 }, { from: 1, to: 3 }, null])) === '{"from":1,"to":9}' && T.unionWindow([]) === null, 'unionWindow: ONE fetch window over many cards');
  // the distribution: adjacent cards' windows overlap by their pads — an entry lands on exactly one card, the one RUNNING when it happened
  const W = [{ id: 'a', ts: 2000, ...T.traceWindowFor({ ts: 2000, nextTs: 5000 }) }, { id: 'b', ts: 5000, ...T.traceWindowFor({ ts: 5000, nextTs: 9000 }) }, { id: 'c', ts: 9000, ...T.traceWindowFor({ ts: 9000, now: 12000 }) }];
  const E = [{ id: 'tr-1', at: 2500 }, { id: 'tr-2', at: 4400 }, { id: 'tr-3', at: 5100 }, { id: 'tr-4', at: 6500 }, { id: 'tr-5', at: 9200 }, { id: 'tr-6', at: 12500 }, { id: 'tr-7', at: 100 }];
  const D = T.assignEntriesToWindows(W, E);
  ok(D.a.map((e) => e.id).join() === 'tr-7,tr-1,tr-2' && D.b.map((e) => e.id).join() === 'tr-3,tr-4' && D.c.map((e) => e.id).join() === 'tr-5', 'each entry on exactly one card: 4400 belongs to the call at 2000 (the one at 5000 was not running yet — 600 ms is beyond skew), 5100 to the call at 5000, 100 to the first card\'s pad, nothing twice');
  ok(!Object.values(D).flat().some((e) => e.id === 'tr-6') && Object.keys(D).length === 3 && Object.values(D).flat().length === 6, 'an entry outside every window lands nowhere; every card is present (an empty list is an answer)');
  const skew = T.assignEntriesToWindows([{ id: 'a', ts: 2000, from: 0, to: 7000 }, { id: 'b', ts: 5000, from: 3000, to: 9000 }], [{ id: 'tr-1', at: 4700 }]);
  ok(skew.b.length === 1 && skew.a.length === 0, 'clock skew: an action 300 ms before a card\'s own ts still belongs to that card (skew 500 ms)');
  const only = T.assignEntriesToWindows([{ id: 'b', ts: 5000, from: 3000, to: 9000 }], [{ id: 'tr-1', at: 3500 }]);
  ok(only.b.length === 1, 'an entry only LATER cards can hold goes to the earliest of them (a card whose ts lags the daemon clock)');
  ok(T.positionText({ kind: 'point', x: 12, y: 34 }) === '12,34' && T.positionText({ kind: 'box', selector: '#go', box: { x: 10.4, y: 20, width: 100, height: 30 } }) === '#go 100×30 @ 10,20' && T.positionText({ kind: 'target', selector: '@e1', why: 'timed out' }) === '@e1 (timed out)' && T.positionText({ kind: 'keys', keys: 'Enter' }) === 'Enter' && T.positionText({ kind: 'scroll', direction: 'down', amount: 300 }) === 'down 300' && T.positionText({ kind: 'navigation', url: 'https://x' }) === 'https://x' && T.positionText({ kind: 'input', why: 'no coordinates' }) === 'no coordinates' && T.positionText(null) === '', 'positionText: one line per kind');
  ok(T.frameUrl('tr-0123456789ab', 'before') === '/api/browser/actions/tr-0123456789ab/frame/before' && T.frameUrl('tr-0123456789ab', 'middle') === '' && T.frameUrl('../x', 'after') === '', 'frameUrl: only an entry id, only before|after (drawn through .src, never markup)');
  ok(gateOf(Array.isArray(T.HOUSEKEEPING_STATES)) && T.HOUSEKEEPING_STATES.length === 7 && verdictOf(Object.isFrozen(T.HOUSEKEEPING_STATES)), 'HOUSEKEEPING_STATES is a closed frozen set of 7 (r14992: + held — a lease with no live browser)');
  // every state housekeepingVerdict can answer is in the closed set (the panel's phrase table is pinned to it)
  const NOW = 100 * 86400000;
  const states = new Set(T.housekeepingVerdict({ profiles: [{ id: 'bp-00000001', label: 'a', provider: 'cloud:x', dir: '/d' }, { id: 'bp-00000002', label: 'b', provider: 'chromium', dir: '/d2', lastUsedAt: 1000 }, { id: 'bp-00000003', label: 'c', provider: 'chromium', dir: '/d3' }, { id: 'bp-00000004', label: 'd', provider: 'chromium', dir: '/d4', lastUsedAt: NOW - 1000 }, { id: 'bp-00000005', label: 'e', provider: 'chromium', dir: '/d5', lastUsedAt: NOW - 3 * 86400000 }, { id: 'bp-00000006', label: 'f', provider: 'chromium', dir: '/d6', lastUsedAt: NOW - 40 * 86400000 }, { id: 'bp-00000007', label: 'g', provider: 'chromium', dir: '/d7' }], leases: [{ profileId: 'bp-00000002' }, { profileId: 'bp-00000007' }], browsers: { 'bp-00000003': { state: 'ready', pid: process.pid }, 'bp-00000007': { state: 'ready', pid: process.pid } }, now: NOW }).map((r) => r.state));
  ok(gateOf([...states].every((st) => T.HOUSEKEEPING_STATES.includes(st))) && states.size === 7, `every verdict state is in the closed set (saw ${[...states].join(', ')})`);

  // ── WIRING PINS (the 2.355.0 lesson: a PURE fix with an unstaged caller is dead code with a green suite) ──
  const read = (f) => fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', f), 'utf8');
  ok(verdictOf(/browserTrace = require\('\.\/browser-trace'\)\.create\(\{[^\n]*\bserverNotice,[^\n]*\}\);/.test(read('src/server/mounts-plugins-wiring.js'))), 'the hub\'s own notice is handed to the module that says «it stays after all» (主开发 r19063: without it that word is silent)');
  const renderers = read('src/lib/chat-renderers.js');
  ok(gateOf(/import \{ commandDrivesBrowser, toolCommandText \} from '\.\.\/browser-trace\.js'/.test(renderers)) && verdictOf(/export function browserTraceHolderHtml\(block, msg\)/.test(renderers)), 'chat-renderers imports the PURE gate and exports the holder builder');
  ok((renderers.match(/\$\{browserTraceHolderHtml\(block, msg\)\}/g) || []).length === 3, 'the holder is on all THREE card shapes (pending / error / generic)');
  ok(gateOf(/class="chat-browser-trace" data-trace-ts=/.test(renderers)) && gateOf(/chat-browser-trace-btn/.test(renderers)) && gateOf(/chat-browser-trace-strip/.test(renderers)) && verdictOf(/chat-browser-trace-list/.test(renderers)), 'the holder carries its ts, the button, the strip and the list');
  const view = read('src/lib/chat-view.js');
  ok(gateOf(/this\._browserTrace = createCardTraceLoader\(this\)/.test(view)) && gateOf(/this\._browserTrace\?\.observe\(el\)/.test(view)) && (view.match(/browser-trace-appended/g) || []).length >= 2 && verdictOf(/this\._browserTrace\?\.dispose\(\)/.test(view)), 'chat-view: ONE loader per view, observe() inside _applyElementMarks (the hook every element-making path calls), the broadcast on BOTH handlers, dispose');
  const marks = view.slice(view.indexOf('  _applyElementMarks(el, msg) {'), view.indexOf('  _markRewoundEl(el, kind) {'));
  ok(verdictOf(/this\._browserTrace\?\.observe\(el\)/.test(marks)), 'observe() lives in _applyElementMarks itself (create / swap / gap all pass through it)');
  const tv = read('src/lib/browser-trace-view.js');
  ok(gateOf(/export function createCardTraceLoader\(view\)/.test(tv)) && gateOf(/export function createTraceTimeline\(app/.test(tv)) && gateOf(/export function openTraceEntryDialog\(app, entry, list/.test(tv)) && verdictOf(/export function renderTraceStrip\(container, entries/.test(tv)), 'the client module exports the loader, the timeline, the dialog and the strip');
  ok(gateOf(/img\.src = frameUrl\(/.test(tv)) && !/innerHTML\s*=/.test(tv), 'frames are drawn through .src (never markup) and the module never assigns innerHTML');
  ok(verdictOf(/overlayGeometry\(\{ position: entry\.position, frame, drawn:/.test(tv)), 'the overlay geometry comes from the PURE rule, in the drawn picture\'s px');
  ok(gateOf(/from '\.\.\/browser-trace\.js'/.test(tv)) && gateOf(/assignEntriesToWindows\(windows\.map/.test(tv)) && verdictOf(/unionWindow\(windows\.map/.test(tv)), 'the loader distributes with the PURE assignment over ONE union fetch');
  ok(gateOf(/q\.set\('conversation'/.test(tv)) && verdictOf(/startsWith\('view-'\)/.test(tv)), 'a view-only (stopped) conversation asks by its conversation id, never by its `view-…` window id');
  // the i18n census: every t('…') literal in the client module has a zh AND a ja entry (the a3 rule — no Latin-only chrome in zh/ja)
  const lits = [...tv.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const dict = (f) => new Set([...read(f).matchAll(/^  (?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'): /gm)].map((m) => (m[1] !== undefined ? m[1] : m[2]).replace(/\\'/g, "'").replace(/\\"/g, '"')));
  const zh = dict('src/lib/i18n-zh.js'), ja = dict('src/lib/i18n-ja.js');
  const missing = lits.filter((k) => !zh.has(k) || !ja.has(k));
  ok(lits.length >= 30 && missing.length === 0, `every t() literal in browser-trace-view.js has zh + ja entries (${lits.length} literals)`, missing.join(' | '));
  // the live view (P5 part 2): the Actions pane + the recording indicator
  const lw = read('src/lib/browser-live-window.js');
  ok(gateOf(/import \{ createTraceTimeline \} from '\.\/browser-trace-view\.js'/.test(lw)) && gateOf(/const timeline = createTraceTimeline\(app, \{ sessionId, browserKey: H \? H\.key : LK \? LK\.key : null, reload: \(\) => syncTrace\(\) \}\)/.test(lw)) && gateOf(/traceBtn\.dataset\.pane = 'trace'/.test(lw)) && verdictOf(/side\.append\(tabsPane, consPane, tracePane\)/.test(lw)), 'the live view mounts the timeline as its third pane');
  ok(gateOf(/case 'trace': if \(m\.entry && timeline\.push\(m\.entry\)\)/.test(lw)) && gateOf(/renderRec\(\); syncTrace\(\);/.test(lw)) && verdictOf(/timeline\.clear\(\); renderTraceBtn\(\);/.test(lw)), "the stream's `trace` record grows it, every hello re-seeds the pane's scope, a pane switch clears it");
  ok(gateOf(/d\.recording \? d\.recording\[pid\]/.test(lw)) && gateOf(/d\.recordingRefused \? d\.recordingRefused\[pid\]/.test(lw)) && gateOf(/app\.openBrowserProfiles\(\{ focus: pid \}\)/.test(lw)) && !/fetchJson\([^)]*recordings/.test(lw), 'the recording indicator reads the DIGEST (recording / recordingRefused), never fetches, and its click opens the Browser profiles panel');
  // the profiles panel (P5 part 3): the closed state set is WORDED in full, the window type + the ⚙ row + the install are wired, every action goes through a confirm dialog (never a native one)
  ok(verdictOf(T.HOUSEKEEPING_STATES.every((st) => new RegExp(`case '${st}': return t\\(`).test(tv))), `stateText words every HOUSEKEEPING_STATES entry (${T.HOUSEKEEPING_STATES.join(', ')})`);
  ok(gateOf(/registerWindowType\(\{\s*type: 'browser-profiles', label: 'Agent browser', singleton: true/.test(tv)) && gateOf(/const PANEL_TYPE = 'browser-profiles'/.test(tv)) && verdictOf(/action: 'openBrowserProfiles'/.test(tv)), 'the panel is a singleton window type with a replayable openSpec action (label Agent browser — design-browser-faces direction B; id + action unchanged)');
  ok(gateOf(/app\.wm\.createWindow\(\{ title: t\('Agent browser'\), type: PANEL_TYPE, syncId, openSpec: \{ action: 'openBrowserProfiles' \}/.test(tv)) && !/t\('Browser profiles'\)/.test(tv), "the window's title is t('Agent browser') (the agent's face, named for who drives it); the old 'Browser profiles' title is gone");
  ok(gateOf(/registerMenuItem\(\{ menu: 'gear', parent: 'tools', order: 35/.test(tv)) && gateOf(/label: \(\) => t\('Agent browser…'\)/.test(tv)) && gateOf(/icon: UI_ICONS\.browserLive\b/.test(tv)) && verdictOf(/when: \(c\) => !!c\.app\._browserProfiles/.test(tv)), 'the ⚙ row (Agent browser…, the browser-live glyph) files under Tools at 35 (between Desktop apps 30 and Plugins 40), gated on the profile digest');
  ok(gateOf(/export function installBrowserTrace\(App\)/.test(tv)) && gateOf(/App\.prototype\.openBrowserProfiles = function/.test(tv)) && gateOf(/installBrowserTrace\(App\);/.test(read('src/lib/app.js'))) && verdictOf(/import \{ installBrowserTrace \} from '\.\/browser-trace-view\.js'/.test(read('src/lib/app.js'))), 'app.openBrowserProfiles is installed from app.js (the mixin tail)');
  // takeover C3 (design-browser-takeover §5.3): the «Temporary browsers» section — the record, whose conversation, its state, Stop
  ok(gateOf(/const ephs = section\(t\('Temporary browsers'\)/.test(tv)) && gateOf(/v\.ephemeralBrowsers/.test(tv)) && verdictOf(/ephs\.appendChild\(ephemeralRow\(e\)\)/.test(tv)), 'the panel renders a «Temporary browsers» section from `ephemeralBrowsers`, one row each');
  const erow = tv.slice(tv.indexOf('  function ephemeralRow(e) {'), tv.indexOf('  function orphanRow(o) {'));
  ok(gateOf(/bprof-ephemeral-browser/.test(erow)) && gateOf(/e\.browserKey/.test(erow)) && gateOf(/ephemeralStateText\(e\)/.test(erow)) && gateOf(/\/api\/browser\/profiles\/\$\{encodeURIComponent\(String\(e\.profileId \|\| ''\)\)\}\/stop/.test(erow)) && verdictOf(/const so = ephemeralStopOf\(e\);[\s\S]*stop\.disabled = !so\.enabled;/.test(erow)) && verdictOf(/if \(!e\.live && e\.silent\) return \{ enabled: true,/.test(tv)), 'each row: the record, the conversation (its key), the state in words, and Stop through the profile stop route (disabled when not running — offered for a browser whose own daemon stands silent, B-346d r9766)');
  ok(!/innerHTML/.test(erow) && verdictOf(/bprof-row\.bprof-ephemeral-browser \{ grid-template-columns/.test(read('public/style.css'))), 'the row is built with textContent only, its grid has its own style rule');
  for (const [lang, d] of [['zh', zh], ['ja', ja]]) ok(verdictOf(['Temporary browsers', 'idled out', 'found gone early', 'it was found gone before its idle timeout', 'running (adopted)', 'Could not stop the browser', 'None — no conversation has browsed without a profile since its start.'].every((k2) => d.has(k2))), `the section's words have ${lang} entries`);
  ok(!/\b(?:window\.)?(?:confirm|prompt|alert)\(/.test(tv) && (tv.match(/showConfirmDialog\(/g) || []).length >= 3 && verdictOf(/showInputDialog\(/.test(tv)), 'set aside / delete / adopt each go through the in-app dialogs — never a native confirm/prompt');
  ok(gateOf(/danger: true/.test(tv)) && gateOf(/forgotten\/\$\{encodeURIComponent\(f\.id\)\}\/delete/.test(tv)) && !/orphans\/delete|profiles\/[^`]*\/delete/.test(tv), 'the ONE permanent deletion is the forgotten row\'s click (danger-styled confirm); no other route here deletes');
  ok(gateOf(/'browser-housekeeping-updated' \|\| m\.type === 'browser-profiles-updated' \|\| m\.type === 'browser-trace-appended'/.test(tv)) && verdictOf(/app\.ws\?\.offGlobal\?\.\(onGlobal\)/.test(tv)), 'the panel re-renders from the three broadcasts and removes its ws handler on close');
  ok(gateOf(/record: \(r\) => patchSwitch\(r, \{ record: !r\.record \}\)/.test(tv)) && verdictOf(/method: 'PATCH'|jsonInit\('PATCH'/.test(tv)), 'the per-profile screencast opt-in (design 015: the ⋯ menu\'s check row) is the PATCH the keeper answers (D7)');
  const llits = [...lw.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const lmissing = llits.filter((k) => !zh.has(k) || !ja.has(k));
  ok(llits.length >= 40 && lmissing.length === 0, `every t() literal in browser-live-window.js has zh + ja entries (${llits.length} literals)`, lmissing.join(' | '));
  const rlits = [...renderers.slice(renderers.indexOf('export function browserTraceHolderHtml'), renderers.indexOf('export function browserTraceHolderHtml') + 1400).matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  ok(rlits.length >= 3 && verdictOf(rlits.every((k) => zh.has(k) && ja.has(k))), `the holder's own strings too (${rlits.length})`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
