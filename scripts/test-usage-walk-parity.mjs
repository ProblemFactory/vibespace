#!/usr/bin/env node
// LOCAL ↔ REMOTE usage-walk PARITY (2.275.0, campaign Phase 4).
//
// The remote ledger scanner (data/bin/vibespace-usage-scan, shipped to hosts
// over ssh stdin as ONE self-contained file) is a REIMPLEMENTATION of the
// local UsageHistory walk. It has silently lagged its twin twice:
//   • 2.265.0 taught the LOCAL walk to mine <sid>/subagents/** and
//     subagents/workflows/wf_*/agent-*.jsonl (workflow-agent spend exists
//     ONLY there) — the remote copy kept scanning top-level transcripts only,
//     so every remote machine under-reported its workflow spend for 6 weeks.
//   • The fix was ported by hand in 2.271.0 — which is exactly the mechanism
//     that produced the divergence in the first place.
// The scanner cannot `require` a shared module (it must stay one file on a
// machine that has no VibeSpace checkout), so the structural guard is this
// BEHAVIOURAL parity test: run BOTH walkers over one fixture tree and demand
// the same coverage. Any future one-sided fix fails here immediately.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { onShardAppend } from './lib/shard-append.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { UsageHistory: LedgerOf } = require(path.join(REPO, 'src/usage-history.js'));
// B-9428: the walkers' parity reads the fixed-date fixture rows as the resident array — an unbounded window here
// (the window's own parity against the unbounded cache: test-cache-bounds-walks §2)
class UsageHistory extends LedgerOf { constructor(o) { super(o); this.ledgerWindowMs = this.ledgerHotMaxBytes = 1e15; } }

let pass = 0, fail = 0;
const ok = (c, n, why) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (why ? ' — ' + why : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-'));
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-data-'));
const proj = path.join(home, '.claude', 'projects', '-home-u-work');
const SID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

// One assistant record carrying usage — the only shape either walker counts.
let n = 0;
const rec = (model = 'claude-fable-5') => JSON.stringify({
  type: 'assistant', requestId: 'req_' + (++n), timestamp: new Date().toISOString(),
  message: { id: 'msg_' + n, model, usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 5, cache_creation: { ephemeral_5m_input_tokens: 7 } } },
}) + '\n';

const write = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
// (a) top-level session transcript — both walkers always covered this
write(path.join(proj, SID + '.jsonl'), rec());
// (b) plain subagent transcript (2.265.0)
write(path.join(proj, SID, 'subagents', 'agent-plain1.jsonl'), rec());
// (c) WORKFLOW agent transcript — the one the remote twin missed for 6 weeks
write(path.join(proj, SID, 'subagents', 'workflows', 'wf_run1', 'agent-wfa.jsonl'), rec());
write(path.join(proj, SID, 'subagents', 'workflows', 'wf_run1', 'agent-wfb.jsonl'), rec());
// (d) noise that NEITHER may count (journal is bookkeeping, not usage)
write(path.join(proj, SID, 'subagents', 'workflows', 'wf_run1', 'journal.jsonl'),
  JSON.stringify({ type: 'result', key: 'x' }) + '\n');

// ── LOCAL walk ──
const uh = new UsageHistory({ dataDir, homeDir: home });
await uh.scan({ force: true });
const localEvents = uh._loadEvents ? uh._loadEvents() : null;
const localRids = new Set((localEvents?.events || localEvents || []).map((e) => e.rid).filter(Boolean));

// ── REMOTE walk (the shipped scanner, exactly as a host runs it) ──
const cursor = path.join(dataDir, 'remote-cursor.json');
const stdout = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
  encoding: 'utf8', env: { ...process.env, HOME: home, VIBESPACE_USAGE_CURSOR: cursor }, timeout: 30000,
});
const remoteRids = new Set(stdout.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l).rid; } catch { return null; } }).filter(Boolean));

console.log(`  local rids: ${localRids.size} | remote rids: ${remoteRids.size}`);
ok(localRids.size === 4, 'local walk counts all 4 usage records (top-level + subagent + 2 workflow agents)');
ok(remoteRids.size === 4, 'remote walk counts all 4 — the 2.265.0/2.271.0 workflow lag would fail HERE');
const onlyLocal = [...localRids].filter((r) => !remoteRids.has(r));
const onlyRemote = [...remoteRids].filter((r) => !localRids.has(r));
ok(onlyLocal.length === 0, 'nothing counted locally is missed remotely' + (onlyLocal.length ? ` (missed: ${onlyLocal})` : ''));
ok(onlyRemote.length === 0, 'nothing counted remotely is missed locally' + (onlyRemote.length ? ` (extra: ${onlyRemote})` : ''));

// mid field parity (the 2.267.3 join rule): live stdout records lack a
// requestId, so per-message billing lookups join on message.id — BOTH walkers
// must carry it or remote replies can never attribute in the popup.
const remoteEvs = stdout.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
ok(verdictOf(remoteEvs.every((e) => e.mid && e.mid.startsWith('msg_'))), 'remote walker emits the mid join field on every event');
const localEvsAll = (localEvents?.events || localEvents || []);
ok(verdictOf(localEvsAll.every((e) => e.mid && String(e.mid).startsWith('msg_'))), 'local walker bakes mid on every event');

// Cursor semantics: a second run must emit NOTHING new (both sides are
// incremental; a re-emitting scanner would double-count on every harvest).
const stdout2 = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
  encoding: 'utf8', env: { ...process.env, HOME: home, VIBESPACE_USAGE_CURSOR: cursor }, timeout: 30000,
});
ok(stdout2.split('\n').filter(Boolean).length === 0, 'remote cursor is incremental (re-run emits nothing)');

// Growth is picked up on BOTH sides from the same append.
fs.appendFileSync(path.join(proj, SID, 'subagents', 'workflows', 'wf_run1', 'agent-wfa.jsonl'), rec());
const stdout3 = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
  encoding: 'utf8', env: { ...process.env, HOME: home, VIBESPACE_USAGE_CURSOR: cursor }, timeout: 30000,
});
ok(stdout3.split('\n').filter(Boolean).length === 1, 'remote walk picks up an append inside a workflow agent file');
await uh.scan({ force: true });
const after = uh._loadEvents ? uh._loadEvents() : null;
const afterRids = new Set((after?.events || after || []).map((e) => e.rid).filter(Boolean));
ok(afterRids.size === 5, 'local walk picks up the same append');

// ── THIRD walker (R4, 2.286.0): src/usage-walker.js — the MODULE the device
// daemon bundles and runs as its `usage-scan` op. Same fixture, same events
// as the shipped scanner, byte for byte — plus the module's deliberate
// difference: it NEVER persists the cursor (the caller two-phase-commits). ──
{
  const { runUsageWalk } = require(path.join(REPO, 'src/usage-walker.js'));
  const modCursor = path.join(dataDir, 'module-cursor.json');
  const r1 = runUsageWalk({ home, cursorFile: modCursor });
  const modRids = new Set(r1.events.map((l) => { try { return JSON.parse(l).rid; } catch { return null; } }).filter(Boolean));
  ok(modRids.size === 5, `walker MODULE counts everything the scanner does (${modRids.size}/5)`);
  ok(verdictOf([...afterRids].every((r) => modRids.has(r))), 'module coverage identical to the local walk');
  ok(verdictOf(r1.events.every((l) => { const e = JSON.parse(l); return e.mid && e.mid.startsWith('msg_'); })), 'module emits the mid join field on every event');
  ok(!fs.existsSync(modCursor), 'module NEVER persists the cursor itself (two-phase commit is the caller)');
  // caller-committed cursor → next walk emits nothing (incremental holds)
  fs.writeFileSync(modCursor, JSON.stringify(r1.cursors));
  const r2 = runUsageWalk({ home, cursorFile: modCursor });
  ok(r2.events.length === 0, 'committed cursor makes the module incremental (re-run emits nothing)');
  // an append after commit is picked up
  fs.appendFileSync(path.join(proj, SID + '.jsonl'), rec());
  const r3 = runUsageWalk({ home, cursorFile: modCursor });
  ok(r3.events.length === 1, 'module picks up an append past the committed cursor');
}

// ── CODEX rollouts (walker v2, R4 step 2): all three walkers must count the
// same rollout events — synthetic rid = cumulative total, model/cwd from the
// preceding turn_context, input-minus-cached split, heartbeats skipped. ──
{
  const TID = 'bbbbbbbb-cccc-dddd-eeee-ffffffffffff';
  const cxDir = path.join(home, '.codex', 'sessions', '2026', '08', '11');
  const cxts = (i) => new Date(Date.UTC(2026, 7, 11, 0, 0, i)).toISOString();
  // walker v3 (per-message meta work): the 0.153 token_usage_record that
  // PRECEDES a token_count names the vendor response id → `mid`; the
  // turn_context effort → `effort`. rid is UNCHANGED (the dedup key already
  // baked into permanent ledgers — changing it would double-count every
  // scanned rollout). The second response has no record (pre-0.153 shape) —
  // no mid may be invented for it.
  const rollout = [
    { timestamp: cxts(0), type: 'session_meta', payload: { id: TID, cwd: '/tmp/cx', cli_version: '0.153.4' } },
    { timestamp: cxts(0), type: 'turn_context', payload: { turn_id: 't1', model: 'gpt-5.6-sol', cwd: '/tmp/cx', effort: 'high' } },
    { timestamp: cxts(1), type: 'response_item', payload: { type: 'message', id: 'msg_a1', role: 'assistant', content: [{ type: 'output_text', text: 'first reply' }] } },
    { timestamp: cxts(1), type: 'token_usage_record', payload: { thread_id: TID, turn_id: 't1', response_id: 'resp_p1', usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50, total_tokens: 1050 }, thread_token_usage: { total_tokens: 1050 } } },
    { timestamp: cxts(1), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50, total_tokens: 1050 }, total_token_usage: { total_tokens: 1050 } } } },
    { timestamp: cxts(2), type: 'event_msg', payload: { type: 'token_count', info: null } }, // rate-limit heartbeat — skip
    { timestamp: cxts(3), type: 'response_item', payload: { type: 'message', id: 'msg_a2', role: 'assistant', content: [{ type: 'output_text', text: 'second reply' }] } },
    { timestamp: cxts(3), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 1200, cached_input_tokens: 1100, output_tokens: 80 }, total_token_usage: { total_tokens: 2330 } } } },
  ];
  fs.mkdirSync(cxDir, { recursive: true });
  const rolloutFile = path.join(cxDir, `rollout-2026-08-11T00-00-00-${TID}.jsonl`);
  fs.writeFileSync(rolloutFile, rollout.map((r) => JSON.stringify(r)).join('\n') + '\n');

  const runScanner = (cursorEnv) => execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
    encoding: 'utf8', env: { ...process.env, HOME: home, CODEX_HOME: path.join(home, '.codex'), VIBESPACE_USAGE_CURSOR: cursorEnv }, timeout: 30000,
  });
  const scCursor = path.join(dataDir, 'cx-scan-cursor.json');
  const scOut = runScanner(scCursor);
  const scEvs = scOut.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const scCx = scEvs.filter((e) => e.be === 'codex');
  ok(scCx.length === 2, `scanner emits 2 codex events, heartbeat skipped (${scCx.length})`);
  ok(scCx[0].rid === 'cx:' + TID + ':1050' && scCx[1].rid === 'cx:' + TID + ':2330', 'codex rids = cumulative totals (replay-dedupable) — UNCHANGED by the mid/effort fields');
  ok(scCx[0].model === 'gpt-5.6-sol' && scCx[0].cwd === '/tmp/cx', 'model/cwd carried from the preceding turn_context');
  ok(scCx[0].i === 200 && scCx[0].cr === 800 && scCx[0].o === 50, 'input-minus-cached split (i=fresh, cr=cached)');
  ok(scCx[0].mid === 'resp_p1' && scCx[0].effort === 'high', 'scanner bakes mid = the preceding token_usage_record response_id + effort from turn_context');
  ok(!('mid' in scCx[1]) && scCx[1].effort === 'high', 'a token_count with no token_usage_record (pre-0.153) gets NO invented mid; effort persists');

  const { runUsageWalk: walk2 } = require(path.join(REPO, 'src/usage-walker.js'));
  const prevCodexHome = process.env.CODEX_HOME;
  process.env.CODEX_HOME = path.join(home, '.codex');
  const modCursor = path.join(dataDir, 'cx-mod-cursor.json');
  const mod = walk2({ home, cursorFile: modCursor });
  if (prevCodexHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCodexHome;
  const modCx = mod.events.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex');
  ok(JSON.stringify(modCx) === JSON.stringify(scCx), 'module codex events BYTE-IDENTICAL to the scanner (mid + effort included)');

  process.env.CODEX_HOME = path.join(home, '.codex');
  const uh3 = new UsageHistory({ dataDir: path.join(dataDir, 'cx2'), homeDir: home }); // under dataDir: removed with it (the per-run mkdtemp here leaked one dir per run)
  await uh3.scan({ force: true });
  if (prevCodexHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCodexHome;
  const l3 = uh3._loadEvents();
  const localCx = (l3?.events || l3 || []).filter((e) => e.be === 'codex');
  ok(localCx.length === 2 && verdictOf(localCx.every((e, i) => e.rid === scCx[i].rid)), 'LOCAL walk counts the same codex rids (three-walker parity)');
  ok(localCx[0].mid === 'resp_p1' && localCx[0].effort === 'high' && !('mid' in localCx[1]), 'LOCAL ledger bakes the same mid/effort (scan enrichment passes them through)');
  // the rid-info route's two lookups (rid first, mid fallback) resolve a codex event
  ok((await uh3.eventForRid('cx:' + TID + ':1050'))?.mid === 'resp_p1', 'eventForRid finds the codex event by its ledger key');
  ok((await uh3.eventForMid('resp_p1'))?.rid === 'cx:' + TID + ':1050', 'eventForMid finds the codex event by its response id');

  // THE JOIN the popup depends on: the codex normalizer must derive the SAME
  // requestId the ledger minted for this rollout, and the same msgId.
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const msgs = new CodexMessageManager('cx-join').convertHistory(rollout).filter((m) => m.role === 'assistant');
  ok(msgs.length === 2 && msgs[0].meta?.requestId === scCx[0].rid && msgs[0].meta.msgId === scCx[0].mid && msgs[1].meta?.requestId === scCx[1].rid && msgs[1].meta.msgId === null, `normalizer meta.requestId === ledger rid / meta.msgId === ledger mid for the same rollout (${msgs.map((m) => m.meta?.requestId + '/' + m.meta?.msgId).join(', ')})`);
  ok(msgs[0].meta.usage.input_tokens === scCx[0].i && msgs[0].meta.usage.cache_read_input_tokens === scCx[0].cr && msgs[0].meta.usage.output_tokens === scCx[0].o && msgs[0].meta.effort === scCx[0].effort, 'normalizer usage split + effort equal the ledger fields');

  // SCAN BOUNDARY between the pair: the pending response id is parked in the
  // cursor, so a harvest that lands between token_usage_record and its
  // token_count still yields the mid on the next run (both walkers).
  fs.appendFileSync(rolloutFile, JSON.stringify({ timestamp: cxts(4), type: 'token_usage_record', payload: { thread_id: TID, turn_id: 't1', response_id: 'resp_p3', usage: { input_tokens: 500, cached_input_tokens: 0, output_tokens: 100, total_tokens: 600 } } }) + '\n');
  ok(runScanner(scCursor).split('\n').filter(Boolean).length === 0, 'scanner: a trailing token_usage_record alone emits nothing');
  fs.writeFileSync(modCursor, JSON.stringify(mod.cursors));
  process.env.CODEX_HOME = path.join(home, '.codex');
  const modMid = walk2({ home, cursorFile: modCursor });
  ok(modMid.events.length === 0 && modMid.cursors[rolloutFile]?.pendMid === 'resp_p3', 'module: the pending response id rides the returned cursor (two-phase commit keeps it)');
  fs.writeFileSync(modCursor, JSON.stringify(modMid.cursors));
  fs.appendFileSync(rolloutFile, JSON.stringify({ timestamp: cxts(5), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 500, cached_input_tokens: 0, output_tokens: 100, total_tokens: 600 }, total_token_usage: { total_tokens: 2930 } } } }) + '\n');
  const scLate = runScanner(scCursor).split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const modLate = walk2({ home, cursorFile: modCursor }).events.map((l) => JSON.parse(l));
  if (prevCodexHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCodexHome;
  ok(scLate.length === 1 && scLate[0].rid === 'cx:' + TID + ':2930' && scLate[0].mid === 'resp_p3', 'scanner: the token_count in the NEXT run still pairs with the parked record');
  ok(JSON.stringify(modLate) === JSON.stringify(scLate), 'module: identical late event (parity across the boundary)');
}

// ── CODEX FORK REPLAY (2.369.203): a forked rollout opens by replaying its
// ancestors' token_counts, all stamped at the fork instant — the same requests,
// already counted from the parent under ITS thread id. All three walkers skip
// them (a token_count within 2 s of a fork's session_meta) and keep the fork's
// own requests; the fork instant persists in the cursor, so a scan that stops
// mid-replay still skips the rest. CONTROL: the scanner with the skip removed
// counts the replay. ──
{
  const fkHome = path.join(dataDir, 'fk-home');
  const PID = 'aaaaaaaa-1111-4222-8333-444444444444', FID = 'aaaaaaaa-1111-4222-8333-555555555555';
  const at = (s, ms = 0) => new Date(Date.UTC(2026, 7, 24, 4, 0, s, ms)).toISOString();
  const tc = (ts, tot, inp, cached, out) => ({ timestamp: ts, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: inp, cached_input_tokens: cached, output_tokens: out }, total_token_usage: { total_tokens: tot } } } });
  const dir = path.join(fkHome, '.codex', 'sessions', '2026', '08', '24');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(fkHome, '.claude', 'projects'), { recursive: true });
  const parent = [
    { timestamp: at(0), type: 'session_meta', payload: { id: PID, cwd: '/tmp/fk', cli_version: '0.149.1' } },
    { timestamp: at(0), type: 'turn_context', payload: { model: 'gpt-5.6-sol', cwd: '/tmp/fk' } },
    tc(at(5), 1050, 1000, 800, 50), tc(at(9), 2330, 1200, 1100, 80),
  ];
  fs.writeFileSync(path.join(dir, `rollout-2026-08-24T04-00-00-${PID}.jsonl`), parent.map((r) => JSON.stringify(r)).join('\n') + '\n');
  // the fork, written in TWO appends: the first ends mid-replay
  const forkA = [
    { timestamp: at(30), type: 'session_meta', payload: { id: FID, forked_from_id: PID, timestamp: at(30), cwd: '/tmp/fk', cli_version: '0.149.1' } },
    tc(at(30, 25), 1050, 1000, 800, 50),
  ];
  const forkB = [
    { timestamp: at(30, 26), type: 'turn_context', payload: { model: 'gpt-5.6-sol', cwd: '/tmp/fk' } }, // the replay carries the parent's turn_contexts too
    tc(at(30, 27), 2330, 1200, 1100, 80),
    { timestamp: at(30, 28), type: 'event_msg', payload: { type: 'thread_settings_applied' } },
    { timestamp: at(41), type: 'turn_context', payload: { model: 'gpt-5.6-sol', cwd: '/tmp/fk' } },
    tc(at(44), 2700, 300, 0, 70), // the fork's OWN request
  ];
  const forkFile = path.join(dir, `rollout-2026-08-24T04-00-30-${FID}.jsonl`);
  fs.writeFileSync(forkFile, forkA.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const env = { ...process.env, HOME: fkHome, CODEX_HOME: path.join(fkHome, '.codex') };
  const scan = (bin, cur) => execFileSync(process.execPath, [bin], { encoding: 'utf8', env: { ...env, VIBESPACE_USAGE_CURSOR: cur }, timeout: 30000 }).split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.be === 'codex');
  const scBin = path.join(REPO, 'data/bin/vibespace-usage-scan');
  const sc1 = scan(scBin, path.join(dataDir, 'fk-scan-cursor.json'));
  fs.appendFileSync(forkFile, forkB.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const sc2 = scan(scBin, path.join(dataDir, 'fk-scan-cursor.json'));
  const scAll = [...sc1, ...sc2];
  const rids = (evs) => evs.map((e) => e.rid).sort().join(' ');
  const WANT = ['cx:' + PID + ':1050', 'cx:' + PID + ':2330', 'cx:' + FID + ':2700'].sort().join(' ');
  ok(rids(scAll) === WANT, `scanner: the parent's 2 requests + the fork's own 1 — the replay (2 rows, one across a scan boundary) is skipped (${rids(scAll)})`);
  ok(scAll.find((e) => e.sid === FID)?.model === 'gpt-5.6-sol', 'the fork\'s own request carries its model (no null-model replay row)');

  const { runUsageWalk: walkF } = require(path.join(REPO, 'src/usage-walker.js'));
  const prev = process.env.CODEX_HOME; process.env.CODEX_HOME = env.CODEX_HOME;
  const modEvs = walkF({ home: fkHome, cursorFile: path.join(dataDir, 'fk-mod-cursor.json') }).events.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex');
  const uhF = new UsageHistory({ dataDir: path.join(dataDir, 'fk-uh'), homeDir: fkHome });
  await uhF.scan({ force: true });
  if (prev === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prev;
  const lf = uhF._loadEvents(); const localF = (lf?.events || lf || []).filter((e) => e.be === 'codex');
  const strip = (evs) => JSON.stringify(evs.map(({ rid, sid, model, i, cr, o, ts }) => ({ rid, sid, model, i, cr, o, ts })).sort((a, b) => a.rid < b.rid ? -1 : 1));
  ok(strip(modEvs) === strip(scAll), 'module walk = the scanner over the whole fork (three-walker parity)');
  ok(rids(localF) === WANT, 'LOCAL ledger walk: the same three rows');

  const ctl = path.join(dataDir, 'scan-no-fork-skip');
  const src = fs.readFileSync(scBin, 'utf8');
  const cut = "if (cur.forkTs && ts <= cur.forkTs + 2000) return;";
  fs.writeFileSync(ctl, src.replace(cut, ''));
  const ctlEvs = scan(ctl, path.join(dataDir, 'fk-ctl-cursor.json'));
  ok(gateOf(src.includes(cut)) && ctlEvs.length === 5 && ctlEvs.filter((e) => e.sid === FID).length === 3, `CONTROL: without the skip the scanner counts the 2 replayed requests again under the fork's thread (${ctlEvs.length} rows)`);
}

// ── FORK REPLAY ENDS BY IDENTITY (verify r1): the 2 s window alone drops a
// fork's OWN first request when it completes inside the window (a thread/fork
// followed at once by a short turn). Codex mints thread and turn ids as UUIDv7:
// the fork's own task_started carries a turn id minted AFTER the fork's thread
// id, a replayed (ancestor) turn one minted BEFORE it — that line ends the
// replay, in all three walkers, across a scan boundary. CONTROLS: the scanner
// without the identity end drops the fast request; the scanner that lets ANY
// turn id end the replay counts the replayed request again. ──
{
  const fkHome = path.join(dataDir, 'fk7-home');
  const v7 = (ms, tail) => { const h = ms.toString(16).padStart(12, '0'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-7${tail}`; };
  const T0 = Date.UTC(2026, 7, 24, 5, 0, 0);
  const PID = v7(T0, '000-8000-000000000001'), FID = v7(T0 + 30000, '000-8000-000000000002');
  const PT = v7(T0 + 1000, '000-8000-0000000000a1'), OT = v7(T0 + 30010, '000-8000-0000000000b1');
  const iso = (ms) => new Date(ms).toISOString();
  const tc = (ms, tot, inp, cached, out) => ({ timestamp: iso(ms), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: inp, cached_input_tokens: cached, output_tokens: out }, total_token_usage: { total_tokens: tot } } } });
  const dir = path.join(fkHome, '.codex', 'sessions', '2026', '08', '24');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(fkHome, '.claude', 'projects'), { recursive: true });
  const parent = [
    { timestamp: iso(T0), type: 'session_meta', payload: { id: PID, cwd: '/tmp/fk7', cli_version: '0.153.0' } },
    { timestamp: iso(T0 + 1000), type: 'event_msg', payload: { type: 'task_started', turn_id: PT } },
    { timestamp: iso(T0 + 1000), type: 'turn_context', payload: { turn_id: PT, model: 'gpt-5.6-sol', cwd: '/tmp/fk7' } },
    tc(T0 + 5000, 1050, 1000, 800, 50),
  ];
  fs.writeFileSync(path.join(dir, `rollout-2026-08-24T05-00-00-${PID}.jsonl`), parent.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const forkA = [
    { timestamp: iso(T0 + 30000), type: 'session_meta', payload: { id: FID, forked_from_id: PID, timestamp: iso(T0 + 30000), cwd: '/tmp/fk7', cli_version: '0.153.0' } },
    { timestamp: iso(T0 + 30001), type: 'event_msg', payload: { type: 'task_started', turn_id: PT } }, // replayed: the ANCESTOR's turn id (older) does not end it
    { timestamp: iso(T0 + 30001), type: 'turn_context', payload: { turn_id: PT, model: 'gpt-5.6-sol', cwd: '/tmp/fk7' } },
    tc(T0 + 30002, 1050, 1000, 800, 50), // the replayed request
  ];
  const forkB = [
    { timestamp: iso(T0 + 30010), type: 'event_msg', payload: { type: 'task_started', turn_id: OT } }, // the fork's OWN first turn
    { timestamp: iso(T0 + 30020), type: 'turn_context', payload: { turn_id: OT, model: 'gpt-5.6-luna', cwd: '/tmp/fk7' } },
    tc(T0 + 31500, 1400, 300, 0, 50), // its first request, 1.5 s after the fork — INSIDE the window
  ];
  const forkFile = path.join(dir, `rollout-2026-08-24T05-00-30-${FID}.jsonl`);
  fs.writeFileSync(forkFile, forkA.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const env = { ...process.env, HOME: fkHome, CODEX_HOME: path.join(fkHome, '.codex') };
  const scan = (bin, cur) => execFileSync(process.execPath, [bin], { encoding: 'utf8', env: { ...env, VIBESPACE_USAGE_CURSOR: cur }, timeout: 30000 }).split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.be === 'codex');
  const scBin = path.join(REPO, 'data/bin/vibespace-usage-scan');
  const sc1 = scan(scBin, path.join(dataDir, 'fk7-scan-cursor.json'));
  fs.appendFileSync(forkFile, forkB.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const sc2 = scan(scBin, path.join(dataDir, 'fk7-scan-cursor.json'));
  const scAll = [...sc1, ...sc2];
  const rids = (evs) => evs.map((e) => e.rid).sort().join(' ');
  const WANT = ['cx:' + PID + ':1050', 'cx:' + FID + ':1400'].sort().join(' ');
  ok(rids(scAll) === WANT, `scanner: the fork's own request 1.5 s after the fork counts, the replay does not, across a scan boundary (${rids(scAll)})`);
  ok(scAll.find((e) => e.sid === FID)?.model === 'gpt-5.6-luna', "the fast request carries the fork's own model");

  const { runUsageWalk: walkF } = require(path.join(REPO, 'src/usage-walker.js'));
  const prev = process.env.CODEX_HOME; process.env.CODEX_HOME = env.CODEX_HOME;
  const modEvs = walkF({ home: fkHome, cursorFile: path.join(dataDir, 'fk7-mod-cursor.json') }).events.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex');
  const uhF = new UsageHistory({ dataDir: path.join(dataDir, 'fk7-uh'), homeDir: fkHome });
  await uhF.scan({ force: true });
  if (prev === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prev;
  const lf = uhF._loadEvents(); const localF = (lf?.events || lf || []).filter((e) => e.be === 'codex');
  const strip = (evs) => JSON.stringify(evs.map(({ rid, sid, model, i, cr, o, ts }) => ({ rid, sid, model, i, cr, o, ts })).sort((a, b) => a.rid < b.rid ? -1 : 1));
  ok(strip(modEvs) === strip(scAll), 'module walk = the scanner over the fast-turn fork (three-walker parity)');
  ok(rids(localF) === WANT, 'LOCAL ledger walk: the same two rows');

  const src = fs.readFileSync(scBin, 'utf8');
  const end = "if (tid != null && tid >= cur.forkOwn && (r.type === 'turn_context' || p.type === 'task_started')) cur.forkTs = 0;";
  const ctlScan = (name, text) => { const f = path.join(dataDir, name); fs.writeFileSync(f, text); return scan(f, path.join(dataDir, name + '-cursor.json')); };
  const noEnd = ctlScan('scan-no-identity-end', src.replace(end, ''));
  ok(gateOf(src.includes(end)) && rids(noEnd) === 'cx:' + PID + ':1050', `CONTROL: the window alone drops the fork's own fast request (${rids(noEnd)})`);
  const anyId = ctlScan('scan-any-turn-ends', src.replace('tid >= cur.forkOwn &&', 'true &&'));
  ok(anyId.filter((e) => e.sid === FID).length === 2, `CONTROL: if an ancestor's (older) turn id ended the replay, the replayed request would count again (${anyId.filter((e) => e.sid === FID).length} fork rows)`);
}

// ── ORIGIN, BOTH SPELLINGS (2026-09-10) ──────────────────────────────────
// Every event says WHICH kind of transcript produced it, an agent event is
// attributed to the PARENT project's cwd, and the agent's own directory rides
// along as `wcwd` only when it differs (the git-worktree case, which is what
// made "By project" list a throwaway worktree as its own project). Three file
// kinds, one fixture, both walkers — a one-sided edit fails HERE.
{
  const oHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-org-'));
  const OSID = 'cccccccc-dddd-4eee-8fff-aaaaaaaaaaaa';
  const OREPO = '/home/u/repo';
  const OTREE = '/home/u/repo/.claude/worktrees/agent-wt';
  const oProj = path.join(oHome, '.claude', 'projects', OREPO.replace(/[/._]/g, '-'));
  const orec = (rid, cwd) => JSON.stringify({
    type: 'assistant', requestId: rid, timestamp: '2026-08-09T08:00:00.000Z', cwd,
    message: { id: 'msg_' + rid, model: 'claude-fable-5', usage: { input_tokens: 100, output_tokens: 20 } },
  }) + '\n';
  write(path.join(oProj, OSID + '.jsonl'), orec('req_o_main', OREPO));
  write(path.join(oProj, OSID, 'subagents', 'agent-sub1.jsonl'), orec('req_o_sub', OREPO));
  // the workflow agent ran in a git worktree — the whole reason `wcwd` exists
  write(path.join(oProj, OSID, 'subagents', 'workflows', 'wf_run9', 'agent-wt.jsonl'), orec('req_o_wf', OTREE));
  // a SECOND session whose own transcript is gone: the project cwd must still
  // resolve, from a sibling top-level transcript (every transcript in a project
  // dir shares one cwd by construction — the dir name IS the encoded cwd)
  const OSID2 = 'dddddddd-eeee-4fff-8aaa-bbbbbbbbbbbb';
  write(path.join(oProj, OSID2, 'subagents', 'agent-orphan.jsonl'), orec('req_o_orphan', OTREE));

  const { runUsageWalk: walkOrg } = require(path.join(REPO, 'src/usage-walker.js'));
  const modOrg = walkOrg({ home: oHome, cursorFile: path.join(dataDir, 'org-mod-cursor.json') }).events.map((l) => JSON.parse(l));
  const scanOrg = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
    encoding: 'utf8', env: { ...process.env, HOME: oHome, CODEX_HOME: path.join(oHome, '.codex'), VIBESPACE_USAGE_CURSOR: path.join(dataDir, 'org-scan-cursor.json') }, timeout: 30000,
  }).split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const byRid = (evs) => Object.fromEntries(evs.map((e) => [e.rid, e]));
  const mo = byRid(modOrg), so = byRid(scanOrg);

  ok(modOrg.length === 4 && scanOrg.length === 4, `both walkers count all four requests (${modOrg.length}/${scanOrg.length})`);
  ok(mo.req_o_main?.origin === 'main' && !('wf' in mo.req_o_main) && !('agent' in mo.req_o_main) && !('wcwd' in mo.req_o_main) && mo.req_o_main.cwd === OREPO,
    'a top-level transcript is origin "main" and carries no agent fields (a main row must not grow four keys for nothing)');
  ok(mo.req_o_sub?.origin === 'subagent' && mo.req_o_sub.agent === 'agent-sub1' && !('wf' in mo.req_o_sub)
    && mo.req_o_sub.cwd === OREPO && !('wcwd' in mo.req_o_sub),
    'a subagent event names its agent file; same cwd as its parent ⇒ NO wcwd (an equal copy is bytes with no information)');
  ok(mo.req_o_wf?.origin === 'workflow' && mo.req_o_wf.wf === 'wf_run9' && mo.req_o_wf.agent === 'agent-wt'
    && mo.req_o_wf.cwd === OREPO && mo.req_o_wf.wcwd === OTREE,
    `a workflow agent in a worktree is attributed to the PARENT project and keeps its own dir as wcwd (${mo.req_o_wf?.cwd} / ${mo.req_o_wf?.wcwd})`);
  ok(mo.req_o_orphan?.cwd === OREPO && mo.req_o_orphan?.wcwd === OTREE,
    'the project cwd resolves from a SIBLING transcript when the parent\'s own file is gone (never decoded from the directory name)');
  ok(JSON.stringify(modOrg) === JSON.stringify(scanOrg),
    'module and shipped scanner events are BYTE-IDENTICAL over all three file kinds (origin/wf/agent/wcwd included)');

  // A CONVERSATION'S cwd IS NOT CONSTANT. Measured on this instance: 3 of 782
  // top-level transcripts state more than one, and one of them is the biggest
  // spender here — a directory rename left its FIRST record saying
  // `…/claude-code-webui` while its latest records and its project directory
  // both say `…/vibespace`, so "the first cwd" filed $7,828 of one
  // conversation's agent spend under a path that no longer exists, in a SECOND
  // "By project" row beside that same conversation's own main spend. The
  // project DIRECTORY NAME is the forward ENCODING of the cwd, so a candidate
  // can be verified; and when nothing matches, the conversation's MOST RECENT
  // cwd wins. Both spellings, one fixture — a one-sided edit fails here.
  {
    const OLD = '/home/u/old-name';
    const RSID = 'eeeeeeee-ffff-4aaa-8bbb-cccccccccccc';
    // (a) both cwds inside the head window ⇒ the encode match decides
    write(path.join(oProj, RSID + '.jsonl'), orec('req_o_ren0', OLD) + orec('req_o_ren1', OREPO));
    write(path.join(oProj, RSID, 'subagents', 'agent-ren.jsonl'), orec('req_o_ren_sub', OTREE));
    // (b) the CURRENT cwd only in the TAIL (the head window is 128 KiB, and a
    //     long conversation's early records are the stale ones)
    const TSID = 'ffffffff-aaaa-4bbb-8ccc-dddddddddddd';
    const filler = JSON.stringify({ type: 'user', cwd: OLD, message: { role: 'user', content: 'x'.repeat(400) } }) + '\n';
    write(path.join(oProj, TSID + '.jsonl'), orec('req_o_tail0', OLD) + filler.repeat(400) + orec('req_o_tail1', OREPO));
    write(path.join(oProj, TSID, 'subagents', 'agent-tail.jsonl'), orec('req_o_tail_sub', OTREE));

    const modR = byRid(walkOrg({ home: oHome, cursorFile: path.join(dataDir, 'org-mod-cursor2.json') }).events.map((l) => JSON.parse(l)));
    const scanR = byRid(execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
      encoding: 'utf8', env: { ...process.env, HOME: oHome, CODEX_HOME: path.join(oHome, '.codex'), VIBESPACE_USAGE_CURSOR: path.join(dataDir, 'org-scan-cursor2.json') }, timeout: 30000,
    }).split('\n').filter(Boolean).map((l) => JSON.parse(l)));

    ok(modR.req_o_ren_sub?.cwd === OREPO && modR.req_o_ren_sub?.wcwd === OTREE,
      `a RENAMED conversation's agent follows the cwd that encodes to the project dir, not the first record's (${modR.req_o_ren_sub?.cwd})`);
    ok(modR.req_o_tail_sub?.cwd === OREPO,
      `…and the head window holding only the stale path is not the end of the ladder — the TAIL answers (${modR.req_o_tail_sub?.cwd})`);
    ok(scanR.req_o_ren_sub?.cwd === OREPO && scanR.req_o_tail_sub?.cwd === OREPO,
      'the shipped scanner resolves both shapes identically (the mirror is behavioural, not textual)');
    ok(modR.req_o_ren0?.cwd === OLD && modR.req_o_ren1?.cwd === OREPO,
      'NEGATIVE CONTROL: a MAIN row still carries its own record\'s cwd — only agent rows are re-attributed');
  }
  ok(verdictOf(scanOrg.every((e) => typeof e.origin === 'string' && e.origin)),
    'the shipped scanner stamps an origin on EVERY event (a remote host that runs workflows is exactly where the split matters)');
  ok(so.req_o_wf?.wf === 'wf_run9' && so.req_o_wf?.agent === 'agent-wt' && so.req_o_wf?.wcwd === OTREE,
    'the shipped scanner carries wf/agent/wcwd too — the 2.265.0/2.271.0 one-sided-port class');

  // …and the LOCAL ledger passes them through the scan enrichment unchanged.
  const uhOrg = new UsageHistory({ dataDir: path.join(dataDir, 'org-data'), homeDir: oHome }); // under dataDir: removed with it
  await uhOrg.scan({ force: true });
  const lo = byRid([...uhOrg._events(0, Date.now() + 1e9)]);
  ok(lo.req_o_wf?.origin === 'workflow' && lo.req_o_wf.wf === 'wf_run9' && lo.req_o_wf.agent === 'agent-wt'
    && lo.req_o_wf.cwd === OREPO && lo.req_o_wf.wcwd === OTREE && lo.req_o_main?.origin === 'main',
    'the LOCAL ledger bakes origin/wf/agent/wcwd (three-walker parity)');


  fs.rmSync(oHome, { recursive: true, force: true });
}

// ── THE FIXTURE GUARD, BOTH SPELLINGS (2026-09-09) ───────────────────────
// A suite's SYNTHETIC transcript is not usage. The module requires
// src/fixture-guard.js; the shipped scanner carries an INLINE COPY because a
// checkout-less ssh host cannot require src/ (the same documented exception as
// the walk itself). Two spellings of one rule = the twin class, so both are
// driven over the same table, on the same fixture tree, in one run.
{
  const fxHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-fx-'));
  const FX_SID = 'e2e00000-0000-4000-8000-000000000001';
  const REAL_SID = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
  const rec2 = (mid) => JSON.stringify({
    type: 'assistant', requestId: mid, timestamp: new Date().toISOString(),
    message: { id: mid, model: 'claude-fable-5', usage: { input_tokens: 100, output_tokens: 20 } },
  }) + '\n';
  const enc = (cwd) => cwd.replace(/[/._]/g, '-');
  // (1) a fixture cwd holding a REAL-looking conversation id — the project-dir
  //     rung (this is the wire probe / chat-e2e shape: a real CLI turn in a
  //     throwaway cwd)
  write(path.join(fxHome, '.claude', 'projects', enc('/tmp/vs-chatpage-test-1234'), REAL_SID + '.jsonl'), rec2('req_fx_dir'));
  // (2) the SYNTHETIC sid in an ordinary project dir — the sid rung, which is
  //     the ONLY evidence that survives when the fixture carries no cwd (a
  //     hand-written assistant record has none)
  write(path.join(fxHome, '.claude', 'projects', enc('/home/u/work'), FX_SID + '.jsonl'), rec2('req_fx_sid'));
  // (3) NEGATIVE CONTROL: an ordinary conversation in an ordinary dir. Without
  //     it, "0 events" below could just mean the fixture tree is broken.
  write(path.join(fxHome, '.claude', 'projects', enc('/home/u/work'), REAL_SID + '.jsonl'), rec2('req_real'));

  const { runUsageWalk: walkFx } = require(path.join(REPO, 'src/usage-walker.js'));
  const modEvs = walkFx({ home: fxHome, cursorFile: path.join(dataDir, 'fx-mod-cursor.json') })
    .events.map((l) => JSON.parse(l));
  const scanOut = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
    encoding: 'utf8', env: { ...process.env, HOME: fxHome, CODEX_HOME: path.join(fxHome, '.codex'), VIBESPACE_USAGE_CURSOR: path.join(dataDir, 'fx-scan-cursor.json') }, timeout: 30000,
  });
  const scanEvs = scanOut.split('\n').filter(Boolean).map((l) => JSON.parse(l));

  ok(modEvs.length === 1 && modEvs[0].rid === 'req_real',
    `module: only the REAL conversation walks — the fixture cwd and the synthetic sid are refused (${modEvs.map((e) => e.rid).join(',') || 'none'})`);
  ok(scanEvs.length === 1 && scanEvs[0].rid === 'req_real',
    `shipped scanner: identical refusal (${scanEvs.map((e) => e.rid).join(',') || 'none'})`);
  ok(JSON.stringify(modEvs) === JSON.stringify(scanEvs), 'module and scanner events are BYTE-IDENTICAL over the fixture tree');

  // The PREDICATES themselves, same table, both spellings. The scanner's copy
  // is extracted from its own SOURCE and evaluated, so a one-sided edit to
  // either fails here rather than at the next incident.
  const G = require(path.join(REPO, 'src/fixture-guard.js'));
  const scanSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-usage-scan'), 'utf-8');
  const a = scanSrc.indexOf('const FIXTURE_CWD_PREFIX');
  const b = scanSrc.indexOf('const isFixtureSid');
  const bEnd = scanSrc.indexOf('\n', b);
  ok(a > 0 && b > a, 'the scanner carries the inline copy where this test can read it');
  const block = scanSrc.slice(a, bEnd + 1);
  // eslint-disable-next-line no-new-func
  const mirror = new Function(block + '\nreturn { isFixtureProjectDir, isFixtureSid, FIXTURE_SID_PREFIX, FIXTURE_CWD_PREFIX, TMP_ROOTS };')();
  ok(mirror.FIXTURE_SID_PREFIX === G.FIXTURE_SID_PREFIX && mirror.FIXTURE_CWD_PREFIX === G.FIXTURE_CWD_PREFIX
    && JSON.stringify(mirror.TMP_ROOTS) === JSON.stringify(G.TMP_ROOTS),
    'the inline copy declares the SAME constants as src/fixture-guard.js');
  const TABLE_DIRS = [
    '-tmp-vs-chatpage-test-1234', '-tmp-vs-chat-e2e-cwd-Q9oyO8', '-tmp-vs-wire-probe-abc',
    '-var-tmp-vs-mmjump-test-9', '-tmp-vs-', '-tmp-vsv-probe', '-home-u-workspace-vibespace',
    '-tmp-otel-cap-cwd-Q9oyO8', '-tmp', '', 'vs-chatpage-test-1',
  ];
  const TABLE_SIDS = [
    'e2e00000-0000-4000-8000-000000000001', 'E2E00000-0000-4000-8000-00000000000A',
    'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff', 'e2e00000-0000-4000-8000', '', 'agent-plain1',
  ];
  const dirsDiff = TABLE_DIRS.filter((d) => !!G.isFixtureProjectDir(d) !== !!mirror.isFixtureProjectDir(d));
  const sidsDiff = TABLE_SIDS.filter((d) => !!G.isFixtureSid(d) !== !!mirror.isFixtureSid(d));
  ok(dirsDiff.length === 0, `both spellings agree on ${TABLE_DIRS.length} project-dir names`, JSON.stringify(dirsDiff));
  ok(sidsDiff.length === 0, `both spellings agree on ${TABLE_SIDS.length} session ids`, JSON.stringify(sidsDiff));
  // The table must be non-vacuous in BOTH directions, or "they agree" would be
  // satisfied by two predicates that always say no.
  ok(gateOf(TABLE_DIRS.some((d) => G.isFixtureProjectDir(d))) && gateOf(TABLE_DIRS.some((d) => !G.isFixtureProjectDir(d)))
    && gateOf(TABLE_SIDS.some((d) => G.isFixtureSid(d))) && verdictOf(TABLE_SIDS.some((d) => !G.isFixtureSid(d))),
    'the parity table exercises both answers (an all-no table would agree vacuously)');

  fs.rmSync(fxHome, { recursive: true, force: true });
}

// ── THE PER-TICK BYTE BUDGET (2.369.167, perf lane ⑥) ─────────────────────
// UsageHistory.scan() runs ON the server's event loop, and a ledger scan over
// hundreds of MB of new transcript bytes held that loop for the whole walk.
// The walk now yields to an `onBudget` hook every `budgetBytes` of consumed
// bytes — a HOOK INSIDE THE ONE WALK (2.297.0), never a second walker — so the
// PARITY LAW gains a third spelling: the budgeted yielding walk must equal the
// sync module walk AND the shipped scanner (events, cursors, filesTouched) over
// one multi-MiB fixture that spans all four file kinds (main / subagent /
// workflow / codex rollout, plus a zst rollout when this runtime reads zstd).
{
  const MiB = 1 << 20;
  const { runUsageWalk: walkB, ZSTD_OK } = require(path.join(REPO, 'src/usage-walker.js'));
  const bHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-budget-'));
  const bData = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-budget-data-'));
  const BPROJ = path.join(bHome, '.claude', 'projects', '-home-u-budget');
  const BSID = '11111111-2222-4333-8444-555555555555';
  const BTID = '22222222-3333-4444-8555-666666666666';
  const ZTID = '33333333-4444-4555-8666-777777777777';
  const cxDirB = path.join(bHome, '.codex', 'sessions', '2026', '09', '24');
  const tsAt = (i) => new Date(Date.UTC(2026, 8, 24, 0, 0, 0) + i * 1000).toISOString();
  let bn = 0;
  // a usage record + a ~2 KB filler record (the filler is what a real transcript
  // is mostly made of — bytes the walk must consume and NOT count)
  const brec = () => { bn++; return JSON.stringify({ type: 'assistant', requestId: 'req_b' + bn, timestamp: tsAt(bn), cwd: '/home/u/budget',
    message: { id: 'msg_b' + bn, model: 'claude-fable-5-1', usage: { input_tokens: 10 + bn, output_tokens: 3, cache_read_input_tokens: 100, cache_creation: { ephemeral_5m_input_tokens: 2 } } } }) + '\n'; };
  const filler = (k) => JSON.stringify({ type: 'user', timestamp: tsAt(k), cwd: '/home/u/budget', message: { role: 'user', content: 'y'.repeat(2000) } }) + '\n';
  const transcript = (bytes) => { let out = ''; while (out.length < bytes) out += brec() + filler(bn) + filler(bn); return out; };
  const rollout = (tid, bytes) => {
    const lines = [{ timestamp: tsAt(0), type: 'session_meta', payload: { id: tid, cwd: '/tmp/cxb' } },
      { timestamp: tsAt(0), type: 'turn_context', payload: { turn_id: 't1', model: 'gpt-5.6-sol', cwd: '/tmp/cxb', effort: 'high' } }];
    let total = 0, k = 0, len = 0;
    while (len < bytes) {
      k++; total += 1100;
      const add = [
        { timestamp: tsAt(k), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'z'.repeat(2500) }] } },
        { timestamp: tsAt(k), type: 'token_usage_record', payload: { thread_id: tid, turn_id: 't1', response_id: 'resp_' + tid.slice(0, 4) + k, usage: { input_tokens: 1000, cached_input_tokens: 700, output_tokens: 100, total_tokens: 1100 } } },
        { timestamp: tsAt(k), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 1000, cached_input_tokens: 700, output_tokens: 100, total_tokens: 1100 }, total_token_usage: { total_tokens: total } } } },
      ];
      for (const a of add) { const l = JSON.stringify(a); lines.push(a); len += l.length + 1; }
    }
    return lines.map((l) => JSON.stringify(l)).join('\n') + '\n';
  };
  write(path.join(BPROJ, BSID + '.jsonl'), transcript(3 * MiB + 12345));
  write(path.join(BPROJ, BSID, 'subagents', 'agent-bsub.jsonl'), transcript(1.2 * MiB));
  write(path.join(BPROJ, BSID, 'subagents', 'workflows', 'wf_budget', 'agent-bwf.jsonl'), transcript(0.6 * MiB));
  write(path.join(cxDirB, `rollout-2026-09-24T00-00-00-${BTID}.jsonl`), rollout(BTID, 1.5 * MiB));
  if (ZSTD_OK) write(path.join(cxDirB, `rollout-2026-09-24T01-00-00-${ZTID}.jsonl.zst`), require('node:zlib').zstdCompressSync(Buffer.from(rollout(ZTID, 1.1 * MiB))));
  // an INCOMPLETE trailing line stays unconsumed in every spelling
  fs.appendFileSync(path.join(BPROJ, BSID + '.jsonl'), '{"type":"assistant","requestId":"req_cut"');
  // the bytes the walk CONSUMES (the zst file's plain bytes are what it reads)
  let fixtureBytes = 0;
  for (const f of fs.readdirSync(bHome, { recursive: true })) {
    const fp = path.join(bHome, String(f)); const st = fs.statSync(fp);
    if (!st.isFile()) continue;
    fixtureBytes += fp.endsWith('.zst') ? require('node:zlib').zstdDecompressSync(fs.readFileSync(fp)).length : st.size;
  }
  const cxRoot = path.join(bHome, '.codex', 'sessions');
  const syncW = walkB({ home: bHome, codexSessionsDir: cxRoot, cursors: {} });
  let yields = 0;
  const hooked = walkB({ home: bHome, codexSessionsDir: cxRoot, cursors: {}, budgetBytes: MiB,
    onBudget: () => { yields++; return new Promise(setImmediate); } });
  ok(!!hooked && typeof hooked.then === 'function', 'the hooked walk answers a PROMISE (async only when a hook is given)');
  ok(!!syncW && typeof syncW.then !== 'function' && verdictOf(Array.isArray(syncW.events)), 'without a hook the walk stays SYNCHRONOUS (the daemon child + the shipped scanner form)');
  const yW = await hooked;
  const scanCur = path.join(bData, 'budget-scan-cursor.json');
  const scanEvB = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], {
    encoding: 'utf8', env: { ...process.env, HOME: bHome, CODEX_HOME: path.join(bHome, '.codex'), VIBESPACE_USAGE_CURSOR: scanCur }, timeout: 60000, maxBuffer: 64 * MiB,
  }).split('\n').filter(Boolean);
  const scanCurB = JSON.parse(fs.readFileSync(scanCur, 'utf-8'));
  console.log(`  budget fixture: ${(fixtureBytes / MiB).toFixed(2)} MiB consumed, ${syncW.events.length} events, ${yields} yields at 1 MiB (zstd ${ZSTD_OK ? 'on' : 'off'})`);
  ok(syncW.events.length > 1000 && verdictOf(syncW.events.some((l) => l.includes('"be":"codex"'))), `the budget fixture is non-vacuous (${syncW.events.length} events, codex included)`);
  ok(JSON.stringify(yW.events) === JSON.stringify(syncW.events), 'EVENTS: the budgeted yielding walk ≡ the sync module walk');
  ok(JSON.stringify(scanEvB) === JSON.stringify(syncW.events), 'EVENTS: ≡ the shipped scanner (byte-identical NDJSON)');
  ok(JSON.stringify(yW.cursors) === JSON.stringify(syncW.cursors), 'CURSORS: the yielding walk ≡ the sync walk (whole lines only, the cut tail unconsumed)');
  ok(JSON.stringify(scanCurB) === JSON.stringify(syncW.cursors), 'CURSORS: ≡ the shipped scanner\'s persisted cursor file');
  ok(yW.filesTouched === syncW.filesTouched && syncW.filesTouched >= 4, `FILESTOUCHED: ${yW.filesTouched} ≡ ${syncW.filesTouched}`);
  const cutFp = path.join(BPROJ, BSID + '.jsonl');
  ok(syncW.cursors[cutFp].offset === fs.statSync(cutFp).size - Buffer.byteLength('{"type":"assistant","requestId":"req_cut"'), 'the incomplete trailing line stays unconsumed (offset stops at the last newline)');
  // (b) the hook actually fires — at least once per budget of consumed bytes
  // one yield per WHOLE budget of consumed bytes (a yield never splits a line):
  // consumed = every cursor's offset (a zst cursor counts PLAIN bytes) — the
  // cut tail is not consumed, so it is not counted either
  const consumed = Object.values(syncW.cursors).reduce((a, c) => a + (c.offset || 0), 0);
  ok(consumed > 7 * MiB && yields >= Math.floor(consumed / MiB) && yields <= Math.ceil(consumed / MiB),
    `the walk yielded ${yields} times for ${(consumed / MiB).toFixed(2)} MiB consumed — one per whole 1 MiB budget (⌊⌋ = ${Math.floor(consumed / MiB)})`);
  // …and a second hooked walk from the committed cursors consumes nothing new
  let yields2 = 0;
  const y2 = await walkB({ home: bHome, codexSessionsDir: cxRoot, cursors: JSON.parse(JSON.stringify(yW.cursors)), budgetBytes: MiB, onBudget: () => { yields2++; return new Promise(setImmediate); } });
  const s2w = walkB({ home: bHome, codexSessionsDir: cxRoot, cursors: JSON.parse(JSON.stringify(syncW.cursors)) });
  ok(y2.events.length === 0 && yields2 === 0 && JSON.stringify(y2.cursors) === JSON.stringify(s2w.cursors) && y2.filesTouched === s2w.filesTouched,
    'a hooked re-walk from its own cursors emits nothing, never yields, and leaves the cursors exactly as a sync re-walk does', JSON.stringify({ ev: y2.events.length, yields2 }));
  // a REJECTED hook fails the walk, closes the file it was suspended in, and ends the walk there
  {
    // judged by the files of THIS walk that are open, by name: the count of the whole process moved by a descriptor of another's that closed meanwhile
    const openHere = () => fs.readdirSync('/proc/self/fd').filter((n) => { try { return fs.readlinkSync('/proc/self/fd/' + n).startsWith(fs.realpathSync(bHome) + path.sep); } catch { return false; } }).length;
    // `told` = the requests told in all, `toldAt` = those told when the hook was asked
    const cut = async (walk) => {
      let threw = null, atHook = null, told = 0, toldAt = null;
      try { await walk({ home: bHome, codexSessionsDir: cxRoot, cursors: {}, budgetBytes: MiB, onEvent: () => { told++; }, onBudget: () => { atHook = openHere(); toldAt = told; return Promise.reject(new Error('hook down')); } }); } catch (e) { threw = e; }
      return { threw: threw && threw.message, atHook, left: openHere(), toldAt, told };
    };
    const shut = await cut(walkB);
    ok(shut.threw === 'hook down' && shut.atHook === 1 && shut.left === 0, 'a rejected hook rejects the walk and leaks no descriptor (the suspended file is closed)', JSON.stringify(shut));
    // …and not one request more is told behind the refusal. RED: a copy that answers the close with `next`, as it was since that call is a step (主开发 r16843): that ends the file's reader alone, and the walk goes on through every file behind it
    const { runUsageWalk: walkOn } = mutantCopies('walkpar-refused', REPO).load('src/usage-walker.js', editAnchor(fs.readFileSync(path.join(REPO, 'src/usage-walker.js'), 'utf-8'),
      'for (let x = steps.return(); !x.done; x = steps.return()) { const { verb, args } = x.value, shut = () => OFF_THE_LOOP[verb](...args); try { await (around ? around(verb, shut) : shut()); } catch { } }', 'let x = steps.return(); while (!x.done) x = await answer(x.value, () => { });', 'src/usage-walker.js'), 'goes-on');
    const on = await cut(walkOn);
    ok(shut.toldAt > 0 && shut.told === shut.toldAt, 'a refused walk ends where it stands: no request is told behind the refusal', JSON.stringify(shut));
    ok(on.threw === 'hook down' && on.left === 0 && on.toldAt === shut.toldAt && on.told > on.toldAt && on.told < syncW.events.length, 'RED CONTROL (a copy that answers the close with a plain next): the refused walk leaves the file it stood in and reads every one behind it', JSON.stringify(on));
  }

  // NEGATIVE CONTROL (a scratch-dir patched copy): the plausible one-sided bug
  // in writing a budget point — the line AT the budget point is consumed into
  // the cursor but never handed to the line handler (the yield placed where the
  // handler call was). The sync walk never reaches a budget point, so ONLY the
  // yielding spelling diverges — and the parity legs above must see it.
  {
    // the copy goes through scripts/mutant-copy.mjs (test-architecture §51):
    // the process's scratch dir, its relative requires re-bound to the real file
    const M = mutantCopies('walkpar', REPO);
    const src0 = fs.readFileSync(path.join(REPO, 'src/usage-walker.js'), 'utf-8');
    const mutated = editAnchor(src0, "          onLine(line);\n          // the budget point: only here, after a WHOLE line is in the cursor\n          if ((meter.spent += nb) >= meter.budget) { meter.spent %= meter.budget; yield; }",
      "          // the budget point: only here, after a WHOLE line is in the cursor\n          if ((meter.spent += nb) >= meter.budget) { meter.spent %= meter.budget; yield; continue; }\n          onLine(line);", "src/usage-walker.js");
    ok(mutated !== src0, 'the control mutation applies to the shipped source (the budget point is where this suite expects it)');
    const { runUsageWalk: walkCtl } = M.load('src/usage-walker.js', mutated, 'budget-swallow');
    const cy = await walkCtl({ home: bHome, codexSessionsDir: cxRoot, cursors: {}, budgetBytes: 64 * 1024, onBudget: () => new Promise(setImmediate) });
    const cs = walkCtl({ home: bHome, codexSessionsDir: cxRoot, cursors: {} });
    ok(JSON.stringify(cs.events) === JSON.stringify(syncW.events) && JSON.stringify(cy.events) !== JSON.stringify(syncW.events),
      `NEGATIVE CONTROL: a budget point that swallows its line leaves the sync spelling intact and FAILS the yielding ≡ sync event parity (${cy.events.length} vs ${syncW.events.length} events)`);
  }

  // (c) ROTATION MID-WALK: a file truncated between two yields resets on the
  // next run EXACTLY as the sync walk resets after the same truncation.
  {
    const rHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-rot-'));
    const RFP = path.join(rHome, '.claude', 'projects', '-home-u-rot', '44444444-5555-4666-8777-888888888888.jsonl');
    const bigBody = transcript(10 * MiB); // > the walk's 8 MiB read chunk, so a truncation really cuts the read short
    const rotated = brec();
    const noCodex = path.join(rHome, 'no-codex');
    // the SYNC story: walk the whole file, then it is rotated, then the next run
    write(RFP, bigBody);
    const s1 = walkB({ home: rHome, codexSessionsDir: noCodex, cursors: {} });
    fs.writeFileSync(RFP, rotated);
    const s2 = walkB({ home: rHome, codexSessionsDir: noCodex, cursors: JSON.parse(JSON.stringify(s1.cursors)) });
    // the YIELDING story: the rotation lands at the walk's first yield
    write(RFP, bigBody);
    let rotatedAt = -1, calls = 0;
    const y1 = await walkB({ home: rHome, codexSessionsDir: noCodex, cursors: {}, budgetBytes: MiB,
      onBudget: () => { if (calls++ === 0) { fs.writeFileSync(RFP, rotated); rotatedAt = calls; } return new Promise(setImmediate); } });
    const y1off = y1.cursors[RFP]?.offset || 0;
    ok(rotatedAt === 1 && y1off > 0 && y1off < Buffer.byteLength(bigBody), `the rotation really cut the yielding walk short (offset ${y1off} of ${Buffer.byteLength(bigBody)})`);
    const y2r = walkB({ home: rHome, codexSessionsDir: noCodex, cursors: JSON.parse(JSON.stringify(y1.cursors)) });
    ok(s2.events.length === 1 && JSON.parse(s2.events[0]).rid === JSON.parse(rotated).requestId, 'sync: the next run after a rotation resets and reads the new file from byte 0');
    ok(JSON.stringify(y2r.events) === JSON.stringify(s2.events) && JSON.stringify(y2r.cursors) === JSON.stringify(s2.cursors),
      'yielding: the next run resets EXACTLY as the sync walk does (same events, same cursors)');
    fs.rmSync(rHome, { recursive: true, force: true });
  }

  // (d) NO HALF LEDGER VISIBLE: UsageHistory.scan() runs the yielding walk; a
  // reader awaits scanSettled(), and the /api/usage-stats route answers only
  // after it. The yield is a GATE this leg holds shut — the clock of the walk
  // is the test's, not setImmediate's.
  {
    const prevCx = process.env.CODEX_HOME;
    process.env.CODEX_HOME = path.join(bHome, '.codex');
    const gates = []; let open = false;
    const gate = () => (open ? Promise.resolve() : new Promise((r) => gates.push(r)));
    const uhB = new UsageHistory({ dataDir: bData, homeDir: bHome, scanBudgetBytes: MiB, scanYield: gate });
    if (prevCx === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCx;
    let r0 = null, threw = null;
    try { r0 = uhB.scan(true); } catch (e) { threw = e; }
    ok(!threw && gateOf(r0) && typeof r0.then === 'function' && typeof uhB.scanSettled === 'function', 'UsageHistory.scan() runs the yielding walk (a promise) and exposes scanSettled()');
    if (r0 && typeof r0.then === 'function' && typeof uhB.scanSettled === 'function') {
      for (const end = Date.now() + 15000; !gates.length && Date.now() < end;) await new Promise(setImmediate);   // 主开发 r15710: the walk's disk answers off the loop, so its first point is waited for, never one turn counted
      ok(gates.length === 1, `the walk is parked at its first budget point (${gates.length} gate)`);
      const again = uhB.scan(true);
      ok(gateOf(again) && again.skipped === true && typeof again.then !== 'function', 'a scan while one is in flight keeps the SYNC {skipped} answer (single-flight)');
      const shardEvs = () => { const l = uhB._loadEvents(); return (l?.events || l || []).length; };
      ok(shardEvs() === 0, 'nothing of the walk is visible yet — the ledger is appended once, at the end (no half ledger)');
      // the route, through the real registration, on a fake app
      const handlers = {};
      const fakeApp = new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } });
      let routeErr = null;
      try {
        require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app: fakeApp, rootDir: REPO, engine: {}, serverSetting: () => undefined,
          getUsageHistory: () => uhB, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
      } catch (e) { routeErr = e; }
      const h = handlers['GET /api/usage-stats'];
      ok(!routeErr && typeof h === 'function', 'the usage-stats route registers on a fake app' + (routeErr ? ` (${routeErr.message})` : ''));
      let answered = null, settledAt = -1;
      const res = { json: (b) => { answered = b; }, status() { return this; } };
      const pRoute = h ? Promise.resolve(h({ query: {} }, res)) : Promise.resolve();
      uhB.scanSettled().then(() => { settledAt = shardEvs(); });
      await new Promise(setImmediate); await new Promise(setImmediate);
      ok(answered === null, 'the route does NOT answer while the walk is parked (it awaits scanSettled())');
      // release the walk one gate at a time until it settles
      open = true; while (gates.length) gates.shift()();
      const done = await uhB.scanSettled();
      await pRoute;
      ok(settledAt === syncW.events.length, `scanSettled() resolves after the LAST event is in the ledger (${settledAt}/${syncW.events.length})`);
      ok(gateOf(done) && done.added === syncW.events.length && done.filesTouched === syncW.filesTouched, 'scanSettled() carries the scan\'s own answer {added, filesTouched}');
      const post = uhB.aggregate({});
      const COST12 = (k, v) => (k === 'cost' && typeof v === 'number' ? Number(v.toPrecision(12)) : v);   // B-360d unit 1: a cost to 12 significant digits (law 2's 1e-9)
      ok(gateOf(answered) && JSON.stringify(answered.totals, COST12) === JSON.stringify(post.totals, COST12) && gateOf(answered.totals) && gateOf(post.totals) && JSON.stringify(post.totals) !== JSON.stringify(new UsageHistory({ dataDir: path.join(bData, 'empty'), homeDir: path.join(bHome, 'nowhere') }).aggregate({}).totals),
        'the route\'s totals EQUAL the post-walk totals (and are non-empty) — never a partial answer');
      uhB.flushCursors();   // lane hub-loop-stalls: the cursors go through the store writer — on disk now for the read
      const cur2 = JSON.parse(fs.readFileSync(path.join(bData, 'usage-history', '_cursors.json'), 'utf-8'));
      ok(JSON.stringify(cur2) === JSON.stringify(syncW.cursors), 'the persisted cursor store equals the sync walk\'s cursors');
      ok(uhB.scan().skipped === true, 'the 15 s throttle keeps its meaning (an unforced scan right after answers {skipped})');
      // the popup lookups await the settled walk too
      const evR = await uhB.eventForRid('req_b1');
      ok(gateOf(evR) && evR.rid === 'req_b1' && (await uhB.eventForMid('msg_b2'))?.rid === 'req_b2', 'eventForRid / eventForMid answer from the settled ledger');
    }
  }
  fs.rmSync(bHome, { recursive: true, force: true });
  fs.rmSync(bData, { recursive: true, force: true });
}

// ── B-6ded: A WALK THAT DOES NOT REACH ITS COMMIT POINT LEAVES THE CURSOR MAP AS IT FOUND IT ──────────────────────
// The hub walks IN-PROCESS over its own cursor store, and the mount gate (UsageHistory's `paused` hook) stops a timed
// walk at a budget point. The release advanced that store's entries IN PLACE: the rows of the bytes a stopped walk had
// consumed were never appended and never read again (the acceptance's driver: 7 of 22 requests gone for good). Per
// spelling — the MODULE never writes a map handed to it, nor any entry of it (a stopped walk, a whole one); the HUB
// installs the walk's map only once every row is in its shard (paused, thrown, or an append that failed ⇒ `_cursors`
// exactly as it was, every request in the ledger after the next walk); the SHIPPED SCANNER's commit point is a flushed
// stdout (a dead pipe leaves its cursor file byte for byte). The hub's scenes are the acceptance's three pause drivers.
{
  const b6Root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-b6ded-'));
  const S1 = '11111111-2222-4333-8444-555555555555', S2 = '66666666-7777-4888-8999-aaaaaaaaaaaa';
  const line6 = (k, month = 10) => JSON.stringify({ type: 'assistant', requestId: `req_${k}`, timestamp: new Date(Date.UTC(2026, month, 12, 10, 0, 0) + k * 1000).toISOString(), cwd: '/srv/proj/a',
    message: { id: `msg_${k}`, model: 'claude-fable-5', usage: { input_tokens: 100 + k, output_tokens: 20 } } }) + '\n';
  const { runUsageWalk: walk6 } = require(path.join(REPO, 'src/usage-walker.js'));
  const noCx = path.join(b6Root, 'no-codex');

  // (a) THE MODULE: a map handed in is the caller's — a stopped walk and a whole walk leave it as they found it
  const modLegs = async (walkFn, tag) => {
    const mh = path.join(b6Root, 'mod-' + tag), mA = path.join(mh, '.claude', 'projects', '-srv-proj-a');
    fs.mkdirSync(mA, { recursive: true });
    let k = 0; const addM = (sid, c) => { for (let i = 0; i < c; i++) fs.appendFileSync(path.join(mA, sid + '.jsonl'), line6(++k)); };
    addM(S1, 2);
    const handed = walkFn({ home: mh, codexSessionsDir: noCx, cursors: {} }).cursors;   // the committed map of a first walk
    const entry = handed[path.join(mA, S1 + '.jsonl')], before = JSON.stringify(handed);
    addM(S1, 20); addM(S2, 15);
    let calls = 0, threw = null;
    try { await walkFn({ home: mh, codexSessionsDir: noCx, cursors: handed, budgetBytes: 300, onBudget: () => (++calls === 2 ? Promise.reject(Object.assign(new Error('paused'), { paused: true })) : new Promise(setImmediate)) }); } catch (e) { threw = e; }
    const stopped = !!(threw && threw.paused) && calls === 2 && JSON.stringify(handed) === before && handed[path.join(mA, S1 + '.jsonl')] === entry;
    const whole = walkFn({ home: mh, codexSessionsDir: noCx, cursors: handed });
    const wholeOk = JSON.stringify(handed) === before && whole.cursors !== handed && whole.events.length === 35 && whole.cursors[path.join(mA, S1 + '.jsonl')].offset === fs.statSync(path.join(mA, S1 + '.jsonl')).size;
    return { stopped, wholeOk, calls, after: JSON.stringify(handed) === before ? 'as found' : 'ADVANCED' };
  };
  const m = await modLegs(walk6, 'real');
  ok(verdictOf(m.stopped), `B-6ded MODULE: a walk stopped at its 2nd budget point leaves the map handed to it exactly as it found it — every key, every entry the same object, the same offset (${m.after})`);
  ok(verdictOf(m.wholeOk), 'B-6ded MODULE: a whole walk RETURNS its advanced cursors as a map of its own — the one handed in is unchanged (the caller commits)');

  // (b) THE HUB, through UsageHistory: the readers' scenes, the mount gate tripping at a chosen yield of ONE walk
  let sceneNo = 0;
  const hubScene = (budget, UH = UsageHistory) => {
    const root = path.join(b6Root, 'hub-' + (++sceneNo)), hh = path.join(root, 'home'), hd = path.join(root, 'data');
    const PJ = path.join(hh, '.claude', 'projects'), A = path.join(PJ, '-srv-proj-a');
    fs.mkdirSync(A, { recursive: true }); fs.mkdirSync(hd, { recursive: true });
    let k = 0, yields = 0, pauseAt = 0;
    const prevCx = process.env.CODEX_HOME; process.env.CODEX_HOME = path.join(hh, '.codex');
    const h = new UH({ dataDir: hd, homeDir: hh, scanBudgetBytes: budget, scanYield: () => { yields++; return new Promise(setImmediate); }, paused: () => pauseAt > 0 && yields >= pauseAt });
    if (prevCx === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCx;
    const sc = {
      h, PJ, A, home: hh,
      add(dir, sid, c, month = 10) { for (let i = 0; i < c; i++) fs.appendFileSync(path.join(dir, sid + '.jsonl'), line6(++k, month)); },
      // one timed walk; `at` = the yield at which the mount gate trips (0 = open); `kept` = `_cursors` as the walk found it
      async walk(at = 0) { h._lastScanAt = 0; yields = 0; pauseAt = at; const before = JSON.stringify(h._cursors); const r = await h.scan(false); pauseAt = 0; return { r, yields, kept: JSON.stringify(h._cursors) === before }; },
      rows() { const ids = []; for (const f of fs.readdirSync(h.dir)) if (/^events-\d{4}-\d{2}\.ndjson$/.test(f) && fs.statSync(path.join(h.dir, f)).isFile()) for (const l of fs.readFileSync(path.join(h.dir, f), 'utf8').split('\n')) if (l) ids.push(JSON.parse(l).rid); return ids; },
      missing() { const have = new Set(sc.rows()); return Array.from({ length: k }, (_, i) => `req_${i + 1}`).filter((r) => !have.has(r)); },
      get k() { return k; },
    };
    return sc;
  };
  const verdict = (sc, cut, once) => {
    const rows = sc.rows(), miss = sc.missing();
    return { good: cut.r && cut.r.paused === true && cut.kept && miss.length === 0 && (!once || rows.length === new Set(rows).size), why: `paused ${!!(cut.r && cut.r.paused)} at yield ${cut.yields}, map ${cut.kept ? 'as found' : 'ADVANCED'}, ${sc.k} requests, ${rows.length} rows, missing ${JSON.stringify(miss)}` };
  };
  const SCENES = [
    // uw1 parity/drivers/pause.js: one name, then the same with an alias — the 2nd yield of the 2nd walk, then two clean walks
    ['pause.js «one name»: a prior cursor, the file grows by 20, cut at yield 2', 600, true, async (sc) => { sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 20); const c = await sc.walk(2); await sc.walk(); await sc.walk(); return c; }],
    ['pause.js «two names» (an alias beside the folder)', 600, false, async (sc) => { fs.symlinkSync('-srv-proj-a', path.join(sc.PJ, '-w-alias')); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 20); const c = await sc.walk(2); await sc.walk(); await sc.walk(); return c; }],
    // uw1 refute-parity-1/drv/pause.mjs: four scenes at a 300-byte budget
    ['pause.mjs «prior»: a file with a cursor already in the map, cut mid-file', 300, true, async (sc) => { sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 20); const c = await sc.walk(2); await sc.walk(); return c; }],
    ['pause.mjs «alias-prior»: two names, prior cursors, cut mid-file', 300, false, async (sc) => { fs.symlinkSync(sc.A, path.join(sc.PJ, '-srv-proj-b')); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 20); const c = await sc.walk(2); await sc.walk(); return c; }],
    ['pause.mjs «alias-finished»: the two-named file FINISHES, a later one-named file is cut', 300, false, async (sc) => { fs.symlinkSync(sc.A, path.join(sc.PJ, '-srv-proj-b')); const C = path.join(sc.PJ, '-srv-proj-c'); fs.mkdirSync(C); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 5); sc.add(C, S2, 15); const c = await sc.walk(8); await sc.walk(); return c; }],
    ['pause.mjs «two files»: no prior cursor, the first file finishes, the second is cut', 300, true, async (sc) => { sc.add(sc.A, S1, 5); sc.add(sc.A, S2, 15); const c = await sc.walk(8); await sc.walk(); return c; }],
    // uw2 redrive/drv/pause2.mjs: a link beside the folder, the gate at the walk's FIRST yield (at its 1 MiB default a
    // 7-request walk has no budget point at all — the release cannot be cut there; at 300 bytes it can)
    ['pause2.mjs «link-after» (a relinkLegacy-style link that sorts after the folder), gate at the first yield', 300, false, async (sc) => { fs.symlinkSync('-srv-proj-a', path.join(sc.PJ, '-srv-proj-z')); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 5); const c = await sc.walk(1); await sc.walk(); return c; }],
    ['pause2.mjs «link-before» (the link sorts before the folder)', 300, false, async (sc) => { fs.symlinkSync('-srv-proj-a', path.join(sc.PJ, '-srv-proj-0')); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 5); const c = await sc.walk(1); await sc.walk(); return c; }],
    ['pause2.mjs «other-link-after» (the link names ANOTHER folder)', 300, true, async (sc) => { const B = path.join(sc.PJ, '-srv-proj-b'); fs.mkdirSync(B); fs.writeFileSync(path.join(B, S2 + '.jsonl'), ''); fs.symlinkSync('-srv-proj-b', path.join(sc.PJ, '-srv-proj-z')); sc.add(sc.A, S1, 2); await sc.walk(); sc.add(sc.A, S1, 5); const c = await sc.walk(1); await sc.walk(); return c; }],
  ];
  for (const [label, budget, once, run] of SCENES) {
    const sc = hubScene(budget);
    const v = verdict(sc, await run(sc), once);
    ok(verdictOf(v.good), `B-6ded HUB ${label}: the stopped walk leaves \`_cursors\` as it found it; after the next walk every request is in the ledger${once ? ', once' : ''}`, v.why);
  }
  // the commit's own failure: an append that throws (December's shard refused AT its append: a stand-in ENOSPC on that path only)
  // after November's rows landed — the map as the walk found it; the fault cleared, the next walk appends December and refuses
  // November's re-read. r7308 (lane card-door-in-chat): the fault was a directory at December's path — the cold road reads each
  // shard's tail BEFORE the commit, and a tail it cannot read (EISDIR) is «not read» now: that walk is dropped before any append
  // (the r7308 leg below), so the directory never reached the commit; the fault moved to the append itself
  {
    const sc = hubScene(300);
    sc.add(sc.A, S1, 2); await sc.walk();
    sc.add(sc.A, S1, 3, 10); sc.add(sc.A, S1, 3, 11);
    const dec = path.join(sc.h.dir, 'events-2026-12.ndjson');
    let refused = 0;
    const undo = onShardAppend((f, text, write) => { if (f === dec) { refused++; throw Object.assign(new Error('ENOSPC: no space left on device, write (a stand-in)'), { code: 'ENOSPC' }); } return write(text); });   // B-574d: the append is off the loop
    let failed; try { failed = await sc.walk(); } finally { undo(); }
    const midRows = sc.rows().length;
    const after = await sc.walk();
    const rows = sc.rows(), miss = sc.missing();
    ok(refused === 1 && failed.r && failed.r.error && failed.kept && midRows === 5 && miss.length === 0 && rows.length === new Set(rows).size && after.r.added === 3 && after.r.reWalked === 3,
      'B-6ded HUB an append that fails AT the commit (one shard written, the next refused): `_cursors` as the walk found it; once the fault clears every request is in the ledger once — the re-read rows refused by the ledger\'s id filter',
      `December's append refused ${refused}×, error ${failed.r && failed.r.error}, map ${failed.kept ? 'as found' : 'ADVANCED'}, ${midRows} rows mid-way, then added ${after.r.added} reWalked ${after.r.reWalked}, missing ${JSON.stringify(miss)}, ${rows.length} rows / ${new Set(rows).size}`);
  }

  // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): ON A COLD LEDGER the commit reads each shard's
  // tail for the request ids a killed walk already appended (its cursor write lost). A tail read that answers short is «not read»:
  // the walk appends NOTHING, is dropped by name (`tail-unread`) and leaves `_cursors` as it found it; the next walk refuses the
  // re-read rows. Placed by a stand-in FileHandle read on the shard (0 bytes). RED CONTROL: the release's read (its count unread)
  {
    const tailLeg = async (UH, { dropMark = false } = {}) => {
      const sc = hubScene(300, UH);
      const before = JSON.parse(JSON.stringify(sc.h._cursors));
      sc.add(sc.A, S1, 2); await sc.walk();            // the killed walk's rows landed …
      sc.h._cursors = before;                          // … and its cursor write was lost
      const cold = !sc.h._evCache;                     // the premise: the ledger is cold (the tail road is the one walked)
      // the plant: every shard the killed walk wrote (read off the ledger's folder, never a month typed here), its reads counted
      const shards = new Set(fs.readdirSync(sc.h.dir).filter((f) => /^events-\d{4}-\d{2}\.ndjson$/.test(f)).map((f) => path.join(sc.h.dir, f))), realOpen = fs.promises.open;
      let planted = 0;
      fs.promises.open = async function (f, ...a) { const fh = await realOpen.call(this, f, ...a); if (shards.has(String(f))) fh.read = async (b) => { planted++; return { bytesRead: 0, buffer: b }; }; return fh; };
      // r10737 R1: a stopped commit's MARK, when the killed walk left one, refuses those rows by itself — the RED's copy runs without it
      // (removed before its cut walk), as the release had none: the release's tail read alone decides there
      if (dropMark) { try { fs.unlinkSync(path.join(sc.h.dir, 'commit-unlanded.json')); } catch { } }
      let cut; try { cut = await sc.walk(); } finally { fs.promises.open = realOpen; }
      const mid = sc.rows(), after = await sc.walk(), rows = sc.rows();
      return { cold, planted, cut, mid, after, rows, say: `premise cold ${cold}, ${shards.size} shard(s), ${planted} planted read(s); the cut walk ${JSON.stringify(cut.r && { added: cut.r.added, dropped: cut.r.dropped })}, map ${cut.kept ? 'as found' : 'ADVANCED'}, ${mid.length} rows then; the next walk added ${after.r && after.r.added} reWalked ${after.r && after.r.reWalked}; ${rows.length} rows / ${new Set(rows).size}` };
    };
    const t = await tailLeg(UsageHistory);
    ok(t.cold && t.planted > 0 && t.cut.r && t.cut.r.dropped === 'tail-unread' && t.cut.r.added === 0 && t.cut.kept && t.mid.length === 2 && t.rows.length === 2 && new Set(t.rows).size === 2 && t.after.r.added === 0 && t.after.r.reWalked === 2,
      'r7308 THE COLD LEDGER\'s TAIL READ SHORT: «not read» — the walk appends nothing (dropped `tail-unread`), `_cursors` as it found it; the next walk refuses the two re-read rows: every request once', t.say);
    const src0 = fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf-8');
    const NOW_TAIL = "            const b = Buffer.alloc(n); let got = 0;\n            while (got < n) { const { bytesRead } = await fh.read(b, got, n - got, st.size - n + got); if (!(bytesRead > 0)) break; got += bytesRead; }\n            if (got < n) { tailUnread = `${path.basename(shard)}: ${got} of ${n} bytes`; tailCause = `${path.basename(shard)}|short`; break; }\n";
    const OLD_TAIL = "            const b = Buffer.alloc(n); await fh.read(b, 0, n, st.size - n);\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
    const { UsageHistory: Rel } = mutantCopies('walkpar-short-read', REPO).load('src/usage-history.js', editAnchor(src0, NOW_TAIL, OLD_TAIL, 'r7308 the release tail read'), 'release-tail-read');
    // the red's copy runs with the ledger's window and hot bound wide open (1e15): the release's knobs at that tip would warm the ledger at
    // once and skip the cold road this red is about — said, as the round asked (r7436)
    class RelLedger extends Rel { constructor(o) { super(o); this.ledgerWindowMs = this.ledgerHotMaxBytes = 1e15; } }
    const r = await tailLeg(RelLedger, { dropMark: true });
    ok(r.planted > 0 && r.cut.r && !r.cut.r.dropped && r.rows.length > new Set(r.rows).size,
      'r7308 RED CONTROL: the release\'s tail read (its count unread) finds no request id in the bytes it did not read — the killed walk\'s rows are appended AGAIN (a request counted twice)', r.say);
    // any error of the tail read but «no shard yet» is «not read» too: a directory at December's shard path (EISDIR, the fault
    // the B-6ded leg above used) — the walk appends nothing, the map as found; the fault cleared, every request once
    {
      const sc = hubScene(300);
      sc.add(sc.A, S1, 2); await sc.walk();
      sc.add(sc.A, S1, 3, 11);
      const dec = path.join(sc.h.dir, 'events-2026-12.ndjson');
      fs.mkdirSync(dec);
      const warns = [], wo = console.warn; console.warn = (...a) => warns.push(a.join(' '));
      let cut, cut2; try { cut = await sc.walk(); cut2 = await sc.walk(); } finally { console.warn = wo; }
      const mid = sc.rows().length, said = warns.filter((l) => /tail was not read/.test(l)).length;
      fs.rmdirSync(dec);
      const after = await sc.walk(), rows = sc.rows();
      ok(cut.r && cut.r.dropped === 'tail-unread' && cut.r.added === 0 && cut.kept && cut2.r && cut2.r.dropped === 'tail-unread' && said === 1 && mid === 2 && after.r.added === 3 && rows.length === 5 && new Set(rows).size === 5,
        'r7308 a shard\'s tail read that answers an error other than «no shard yet» (a directory at the path: EISDIR) is «not read» too: the walk appends nothing, `_cursors` as it found it; r7436 (2): two walks over the lasting fault, said ONCE; the fault cleared, every request once',
        `said ${said}×; the cut walk ${JSON.stringify(cut.r && { added: cut.r.added, dropped: cut.r.dropped, error: cut.r.error })}, map ${cut.kept ? 'as found' : 'ADVANCED'}, ${mid} rows then; the next walk added ${after.r && after.r.added}; ${rows.length} rows / ${new Set(rows).size}`);
    }
  }

  // (c) THE SHIPPED SCANNER: its commit point is a flushed stdout — a dead pipe (the ssh link gone) leaves its cursor file
  // byte for byte, and the next live run emits every event of those bytes. Node calls the write's callback FIRST, with
  // EPIPE, and emits 'error' after it: the release wrote the cursor in that callback.
  {
    const sh = path.join(b6Root, 'scan-home'), sA = path.join(sh, '.claude', 'projects', '-srv-proj-a'), scCur = path.join(b6Root, 'scan-cursor.json');
    fs.mkdirSync(sA, { recursive: true });
    const SCANNER = path.join(REPO, 'data/bin/vibespace-usage-scan');
    const scEnv = { ...process.env, HOME: sh, CODEX_HOME: path.join(sh, '.codex'), VIBESPACE_USAGE_CURSOR: scCur };
    const live = () => execFileSync(process.execPath, [SCANNER], { encoding: 'utf8', env: scEnv, timeout: 30000, maxBuffer: 64 << 20 }).split('\n').filter(Boolean);
    let k = 0; const addS = (c) => { for (let i = 0; i < c; i++) fs.appendFileSync(path.join(sA, S1 + '.jsonl'), line6(++k)); };
    addS(2);
    const first = live();
    const before = fs.readFileSync(scCur);
    addS(400);   // > a pipe's 64 KiB of NDJSON: the write meets the dead pipe whatever the timing
    const dead = await new Promise((resolve) => {
      const c = spawn(process.execPath, [SCANNER], { env: scEnv, stdio: ['ignore', 'pipe', 'ignore'] });
      c.stdout.destroy();   // the reader is gone before the scanner writes
      const t = setTimeout(() => c.kill('SIGKILL'), 30000);
      c.on('exit', (code, sig) => { clearTimeout(t); resolve({ code, sig }); });
    });
    const kept = Buffer.compare(before, fs.readFileSync(scCur)) === 0;
    const next = live();
    ok(first.length === 2 && dead.code === 1 && gateOf(kept) && next.length === 400 && JSON.parse(next[0]).rid === 'req_3',
      'B-6ded SCANNER a dead stdout pipe (EPIPE) leaves the scanner\'s cursor file byte for byte; the next live run emits all 400 events of those bytes',
      `first ${first.length}, dead run exit ${dead.code}/${dead.sig}, cursor ${kept ? 'as found' : 'WRITTEN'}, next run ${next.length} events`);
  }

  // ── THE READERS' LIST (B-6ded, 主开发 09:13Z) ──
  // (2) THE CODEX HALF: the same law on a rollout — a map handed to the module, and the hub's paused walk over a grown rollout
  const TID = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b';
  const rolloutOf = (cxRoot) => { const d = path.join(cxRoot, 'sessions', '2026', '11', '12'); fs.mkdirSync(d, { recursive: true }); return path.join(d, `rollout-2026-11-12T10-00-00-${TID}.jsonl`); };
  const cxWriter = (fp) => { let n = 0, total = 0; return {
    open: () => fs.writeFileSync(fp, JSON.stringify({ timestamp: '2026-11-12T10:00:00.000Z', type: 'turn_context', payload: { model: 'gpt-x', cwd: '/srv/p' } }) + '\n'),
    add: (c) => { let s = ''; for (let i = 0; i < c; i++) { n++; total += 11; s += JSON.stringify({ timestamp: new Date(Date.UTC(2026, 10, 12, 10) + n * 1000).toISOString(), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 10, output_tokens: 1 }, total_token_usage: { total_tokens: total } } } }) + '\n'; } fs.appendFileSync(fp, s); },
    get n() { return n; } }; };
  const codexModLeg = async (walkFn, tag) => {
    const ch = path.join(b6Root, 'cxmod-' + tag), cxRoot = path.join(ch, '.codex'), fp = rolloutOf(cxRoot), w = cxWriter(fp);
    w.open(); w.add(2);
    const handed = walkFn({ home: ch, codexSessionsDir: path.join(cxRoot, 'sessions'), cursors: {} }).cursors;
    const entry = handed[fp], before = JSON.stringify(handed);
    w.add(20);
    let calls = 0, threw = null;
    try { await walkFn({ home: ch, codexSessionsDir: path.join(cxRoot, 'sessions'), cursors: handed, budgetBytes: 300, onBudget: () => (++calls === 2 ? Promise.reject(Object.assign(new Error('paused'), { paused: true })) : new Promise(setImmediate)) }); } catch (e) { threw = e; }
    return { stopped: !!(threw && threw.paused) && JSON.stringify(handed) === before && handed[fp] === entry, after: JSON.stringify(handed) === before ? 'as found' : 'ADVANCED' };
  };
  const cm = await codexModLeg(walk6, 'real');
  ok(verdictOf(cm.stopped), `B-6ded CODEX MODULE: a walk over a grown rollout stopped at its 2nd budget point leaves the handed map as it found it — the rollout's entry the same object (${cm.after})`);
  for (const at of [1, 3, 6]) {
    const sc = hubScene(300), cxRoot = path.join(sc.home, '.codex'), w = cxWriter(rolloutOf(cxRoot));
    w.open(); w.add(2); await sc.walk();
    w.add(20);
    const cut = await sc.walk(at); await sc.walk(); await sc.walk();
    const rows = sc.rows(), distinct = new Set(rows).size;
    ok(gateOf(cut.r) && cut.r.paused === true && gateOf(cut.kept) && distinct === w.n && rows.length === distinct,
      `B-6ded CODEX HUB a paused walk over a grown rollout (the gate at yield ${at}): \`_cursors\` as it found it; after the next walk all ${w.n} requests in the ledger, once`,
      `paused ${!!(cut.r && cut.r.paused)} at yield ${cut.yields}, map ${cut.kept ? 'as found' : 'MOVED'}, ${rows.length} rows / ${distinct} distinct of ${w.n}`);
  }

  // (4) THE ID FILTER ON A WARM LEDGER: the commit's sentence «the ledger's id filter refuses what a shard already holds» —
  // after a commit that wrote one shard and failed on the next, the warm cache has not loaded what landed; the next walk
  // must refuse it all the same (the cold road reads the shards' tails — the leg above)
  {
    const sc = hubScene(300);
    sc.add(sc.A, S1, 2); await sc.walk(); sc.h.warm();
    sc.add(sc.A, S1, 3, 10); sc.add(sc.A, S1, 3, 11);
    const dec = path.join(sc.h.dir, 'events-2026-12.ndjson');
    fs.mkdirSync(dec);
    const failed = await sc.walk();
    fs.rmdirSync(dec);
    const after = await sc.walk();
    const rows = sc.rows(), miss = sc.missing();
    ok(gateOf(failed.r) && gateOf(failed.r.error) && gateOf(failed.kept) && miss.length === 0 && rows.length === new Set(rows).size && after.r.added === 3 && after.r.reWalked === 3,
      'B-6ded HUB a WARM ledger, an append that fails at the commit after one shard landed: the next walk refuses what landed (the filter knows a half-done commit\'s rows) — every request once',
      `map ${failed.kept ? 'as found' : 'ADVANCED'}, then added ${after.r.added} reWalked ${after.r.reWalked}, ${rows.length} rows / ${new Set(rows).size}, missing ${JSON.stringify(miss)}`);
  }

  // (1) A HARVEST THAT CANNOT FINISH MAKES PROGRESS EVERY RUN. The ssh road, through the hub's own harvestUsage: its limits
  // (scaled here) give the scanner its bound in the command; the ssh stand-in relays the remote command's output through a
  // pipe (sshd's shape). A backlog over the hub's limits lands over several harvests, spend made after it lands too, and a
  // failed harvest backs off. (Before: every harvest over the limits failed the same way — the cursor rightly kept — and
  // was retried at the next kick, for ever.)
  {
    const hostsMod = require(path.join(REPO, 'src/hosts.js')), { HostManager } = hostsMod;
    const LIM = hostsMod.USAGE_HARVEST_LIMITS || null, usageScanBound = hostsMod.usageScanBound || null;   // absent before the list: the legs say so, never a crash
    const SCANNER = path.join(REPO, 'data/bin/vibespace-usage-scan');
    const rh = path.join(b6Root, 'remote-home'), rA = path.join(rh, '.claude', 'projects', '-srv-proj-a');
    fs.mkdirSync(rA, { recursive: true });
    const okBin = path.join(b6Root, 'ssh-ok'), badBin = path.join(b6Root, 'ssh-down'), CALLS = path.join(b6Root, 'ssh-calls.log');
    fs.mkdirSync(okBin); fs.mkdirSync(badBin);
    fs.writeFileSync(path.join(okBin, 'ssh'), `#!/bin/sh\nfor a; do last="$a"; done\nprintf '%s\\n' "$last" >> '${CALLS}'\nunset CODEX_HOME VIBESPACE_USAGE_CURSOR\nHOME='${rh}' /bin/sh -c "$last" | cat\n`, { mode: 0o755 });
    fs.writeFileSync(path.join(badBin, 'ssh'), `#!/bin/sh\nprintf 'down\\n' >> '${CALLS}'\ncat >/dev/null\necho "ssh: connect to host box.example.test port 22: Connection refused" >&2\nexit 255\n`, { mode: 0o755 });
    const calls = () => { try { return fs.readFileSync(CALLS, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
    const PATH0 = process.env.PATH, onPath = (bin) => { process.env.PATH = `${bin}:${PATH0}`; };
    const hm = new HostManager({ dataDir: path.join(b6Root, 'hub-hosts') });
    hm._state.hosts.push({ id: 'h-ssh', name: 'box-b', host: 'box.example.test', user: 'u', port: 22, transport: 'ssh' });
    hm.usageHarvestLimits = { maxBuffer: 30000, timeoutMs: 60000 };   // the hub's limits, scaled to the fixture
    const prevCx = process.env.CODEX_HOME; process.env.CODEX_HOME = path.join(b6Root, 'hub-home', '.codex');
    const uh = new UsageHistory({ dataDir: path.join(b6Root, 'hub-data'), homeDir: path.join(b6Root, 'hub-home') });
    if (prevCx === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevCx;
    let k = 0; const addR = (c) => { let s = ''; for (let i = 0; i < c; i++) s += line6(++k); fs.appendFileSync(path.join(rA, S1 + '.jsonl'), s); };
    const missingR = () => { const have = new Set(); for (const f of fs.readdirSync(uh.dir)) if (/^events-\d{4}-\d{2}\.ndjson$/.test(f)) for (const l of fs.readFileSync(path.join(uh.dir, f), 'utf8').split('\n')) if (l) have.add(JSON.parse(l).rid); let m = 0; for (let i = 1; i <= k; i++) if (!have.has(`h:h-ssh:req_${i}`)) m++; return m; };
    const harvest = async (opts = { force: true }) => { try { return await hm.harvestUsage('h-ssh', { scannerPath: SCANNER, ledger: uh, ...opts }); } catch (e) { return { err: String((e && (e.code || e.message)) || e).slice(0, 80) }; } };
    const D = usageScanBound && LIM ? usageScanBound(LIM) : null, B = usageScanBound ? usageScanBound(hm.usageHarvestLimits) : { maxBytes: 15000, maxMs: 20000 };
    ok(!!D && D.maxBytes < LIM.maxBuffer && D.maxMs < LIM.timeoutMs && B.maxBytes === 15000,
      `B-6ded HARVEST the bound a run is held to is BELOW what the hub takes: ${D ? `${D.maxBytes} of ${LIM.maxBuffer} bytes, ${D.maxMs} of ${LIM.timeoutMs} ms` : 'the hub states no limits and passes no bound'}`);
    onPath(okBin);
    addR(2); const first = await harvest();
    addR(200);
    const rounds = [];
    for (let i = 1; i <= 12 && (i <= 3 || missingR() > 0); i++) { if (i === 2 || i === 3) addR(20); const r = await harvest(); rounds.push(r.err ? 'ERR ' + r.err : r.appended); }
    const said = calls().filter((l) => l !== 'down');
    ok(first.appended === 2 && rounds.length >= 3 && gateOf(rounds.every((x) => typeof x === 'number' && x > 0 && x <= Math.ceil(B.maxBytes / 190)))   /* an event line is ≥ 190 bytes here: a run stops at the line that crosses the bound */ && missingR() === 0 && verdictOf(said.every((l) => l.includes(`VIBESPACE_USAGE_SCAN_MAX_BYTES=${B.maxBytes} VIBESPACE_USAGE_SCAN_MAX_MS=${B.maxMs} node `))),
      `B-6ded HARVEST a backlog over the hub's limits (240 requests, a ${hm.usageHarvestLimits.maxBuffer}-byte buffer) lands over ${rounds.length} harvests, each one within the bound the command carries, the spend made meanwhile with it — none missing`,
      `rounds ${JSON.stringify(rounds)}, missing ${missingR()} of ${k}, command ${said.length ? said[said.length - 1].slice(-110) : '—'}`);
    // a failed harvest backs off: the next kick does not walk the machine again at once
    onPath(badBin); hm._usageHarvestAt.set('h-ssh', 0);
    const n0 = calls().length;
    const f1 = await harvest({ minIntervalMs: 60000 }), f2 = await harvest({ minIntervalMs: 60000 });
    const b1 = hm._usageHarvestFail && hm._usageHarvestFail.get('h-ssh');
    if (b1) b1.until = 0;   // the clock past the first pause
    const f3 = await harvest({ minIntervalMs: 60000 });
    const b2 = hm._usageHarvestFail && hm._usageHarvestFail.get('h-ssh'), wait2 = b2 ? b2.until - Date.now() : 0;
    ok(gateOf(f1.err) && gateOf(f2.throttled) && gateOf(f2.backoff) && f2.backoff.failures === 1 && calls().length - n0 === 2 && gateOf(f3.err) && gateOf(b2) && b2.n === 2 && wait2 > 110000 && wait2 <= 120000,
      'B-6ded HARVEST a failed harvest BACKS OFF: the kick right after it walks nothing (1 min), the next failure doubles the pause (2 min)',
      `f1 ${JSON.stringify(f1)}, f2 ${JSON.stringify(f2)}, ssh runs ${calls().length - n0}, then ${b2 ? b2.n : '—'} failures, ${Math.round(wait2 / 1000)} s`);
    onPath(okBin); if (b2) b2.until = 0; addR(3);
    const back = await harvest({ minIntervalMs: 60000 });
    ok(back.appended === 3 && !(hm._usageHarvestFail && hm._usageHarvestFail.has('h-ssh')), 'B-6ded HARVEST the link back: the next harvest lands what was made meanwhile and the pause is gone', JSON.stringify(back));
    process.env.PATH = PATH0;
  }

  // (1) …the scanner's side, both spellings: runs held to a small bound — in bytes, then in milliseconds — emit, run after
  // run, exactly the events one unbounded walk emits, in its order, and end at the cursors a walk ends at (a rollout read
  // part-way, compressed or not, is read on from where the run stopped)
  {
    const SCANNER = path.join(REPO, 'data/bin/vibespace-usage-scan');
    const { ZSTD_OK: zOK } = require(path.join(REPO, 'src/usage-walker.js'));
    const ph = path.join(b6Root, 'bound-home'), pA = path.join(ph, '.claude', 'projects', '-srv-proj-a'), pCx = path.join(ph, '.codex');
    fs.mkdirSync(path.join(pA, S1, 'subagents'), { recursive: true });
    let k = 0; const addP = (fp, c) => { let s = ''; for (let i = 0; i < c; i++) s += line6(++k); fs.appendFileSync(fp, s); };
    addP(path.join(pA, S1 + '.jsonl'), 25); addP(path.join(pA, S1, 'subagents', 'agent-b1.jsonl'), 10); addP(path.join(pA, S2 + '.jsonl'), 15);
    const w = cxWriter(rolloutOf(pCx)); w.open(); w.add(20);
    if (zOK) { const zfp = path.join(pCx, 'sessions', '2026', '11', '12', 'rollout-2026-11-12T11-00-00-0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c.jsonl.zst'); let s = JSON.stringify({ timestamp: '2026-11-12T11:00:00.000Z', type: 'turn_context', payload: { model: 'gpt-z', cwd: '/srv/z' } }) + '\n'; for (let i = 1; i <= 20; i++) s += JSON.stringify({ timestamp: new Date(Date.UTC(2026, 10, 12, 11) + i * 1000).toISOString(), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 7, output_tokens: 2 }, total_token_usage: { total_tokens: 9 * i } } } }) + '\n'; fs.writeFileSync(zfp, require('node:zlib').zstdCompressSync(Buffer.from(s))); }
    const w1 = walk6({ home: ph, codexSessionsDir: path.join(pCx, 'sessions'), cursors: {} });
    const w2 = walk6({ home: ph, codexSessionsDir: path.join(pCx, 'sessions'), cursors: JSON.parse(JSON.stringify(w1.cursors)) });   // the walk's own end state (an unchanged file keeps its sid)
    // the shipped scanner IN-PROCESS: its env read at load, stdout stubbed (the write succeeds), re-required per run
    const runIn = (cur, env, tick = false) => {
      const keep = {}; for (const k2 of ['HOME', 'CODEX_HOME', 'VIBESPACE_USAGE_CURSOR', 'VIBESPACE_USAGE_SCAN_MAX_BYTES', 'VIBESPACE_USAGE_SCAN_MAX_MS']) keep[k2] = process.env[k2];
      Object.assign(process.env, { HOME: ph, CODEX_HOME: pCx, VIBESPACE_USAGE_CURSOR: cur }, env);
      const w0 = process.stdout.write, errs = process.stdout.listeners('error'), now0 = Date.now; let text = '';
      if (tick) { let t = now0(); Date.now = () => (t += 1); }   // a clock that moves 1 ms per look: the time bound cuts at a fixed line
      process.stdout.write = (s, cb) => { text += s; if (typeof cb === 'function') cb(); return true; };
      try { delete require.cache[require.resolve(SCANNER)]; require(SCANNER); } finally {
        process.stdout.write = w0; Date.now = now0;
        for (const l of process.stdout.listeners('error')) if (!errs.includes(l)) process.stdout.removeListener('error', l);
        for (const [k2, v] of Object.entries(keep)) if (v === undefined) delete process.env[k2]; else process.env[k2] = v;
      }
      return text.split('\n').filter(Boolean);
    };
    for (const [label, env, tick] of [['bytes', { VIBESPACE_USAGE_SCAN_MAX_BYTES: '1500' }, false], ['milliseconds', { VIBESPACE_USAGE_SCAN_MAX_MS: '12', VIBESPACE_USAGE_SCAN_MAX_BYTES: '' }, true]]) {
      const cur = path.join(b6Root, 'bound-cursor-' + label + '.json'); fs.rmSync(cur, { force: true });
      const all = [], sizes = []; let sawPart = false;
      for (let i = 0; i < 400; i++) { const evs = runIn(cur, env, tick); sizes.push(evs.length); all.push(...evs); try { if (Object.values(JSON.parse(fs.readFileSync(cur, 'utf8'))).some((c) => c.zpart)) sawPart = true; } catch { } if (!evs.length) break; }
      const endCur = fs.readFileSync(cur, 'utf8');
      ok(sizes.length > 3 && JSON.stringify(all) === JSON.stringify(w1.events) && endCur === JSON.stringify(w2.cursors) && (!zOK || label !== 'bytes' || verdictOf(sawPart)),
        `B-6ded SCANNER runs held to a small bound in ${label} emit, over ${sizes.length - 1} runs, exactly the ${w1.events.length} events of one walk in its order, and end at the walk's cursors${zOK && label === 'bytes' ? ' (a compressed rollout read part-way, then on)' : ''}`,
        `runs ${sizes.length}, events ${all.length} vs ${w1.events.length}, cursor ${endCur === JSON.stringify(w2.cursors) ? 'equal' : 'DIFFERS'}, zpart seen ${sawPart}`);
    }
  }

  // NEGATIVE CONTROL (a scratch-dir patched copy): the walker that hands the CALLER'S entry to the walk again (the copy
  // removed at the transcript road) — the module leg must see it
  {
    const M = mutantCopies('walkpar-b6ded', REPO);
    const src0 = fs.readFileSync(path.join(REPO, 'src/usage-walker.js'), 'utf-8');
    const mutated = editAnchor(src0, "      const cur = Object.assign({}, cursors[fp] || { offset: 0, lastRid: null }); // a copy: never the caller's entry (B-6ded)\n", "      const cur = cursors[fp] || { offset: 0, lastRid: null };\n", "src/usage-walker.js");
    ok(mutated !== src0, 'the control mutation applies to the shipped source (the entry copy is where this suite expects it)');
    const { runUsageWalk: walkCtl } = M.load('src/usage-walker.js', mutated, 'b6ded-in-place');
    const mc = await modLegs(walkCtl, 'ctl');
    ok(!mc.stopped, `NEGATIVE CONTROL: the walker advancing the caller's own entry FAILS the module leg (the handed map ${mc.after})`);
    // …and the CODEX half's copy (the readers' list 2): reverted, the codex module leg must see it
    const mutCx = editAnchor(src0, "    const cur = Object.assign({}, cursors[fp] || { offset: 0, lastRid: null }); // a copy: never the caller's entry (B-6ded)\n    if (zst)", "    const cur = cursors[fp] || { offset: 0, lastRid: null };\n    if (zst)", "src/usage-walker.js");
    ok(mutCx !== src0, 'the codex control mutation applies to the shipped source');
    const { runUsageWalk: walkCx } = M.load('src/usage-walker.js', mutCx, 'b6ded-codex-in-place');
    const cc = await codexModLeg(walkCx, 'ctl');
    ok(!cc.stopped, `NEGATIVE CONTROL: the walker advancing the caller's own ROLLOUT entry FAILS the codex module leg (the handed map ${cc.after})`);
  }
  fs.rmSync(b6Root, { recursive: true, force: true });
}

// usage-cpu U2: THE WALK YIELDS BY WORK, AND THE SCAN'S METAS A SLICE A TURN. A walk over UNCHANGED transcripts reads no byte, so
// the byte budget never handed the loop back: every readdir + stat of every transcript ever written in ONE turn (11.8 s held on
// the hub). Now every 256 directory reads / stats count as a budget point — at 1 000 and 10 000 unchanged transcripts the work
// between two yields is ≤ 256 (a count), and the walk ends where the sync walk ends. The scan's session metas (2.0 s held at a
// cold memo) are read off the loop and parsed 16 a turn, the same map. Controls: the release's byte-only yield (a planted
// copy) ⇒ every stat in one turn; the sync map ⇒ every meta in one run.
{
  const { runUsageWalk: walkU } = require(path.join(REPO, 'src/usage-walker.js'));
  const uRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-ops-'));
  const hexU = (k, w) => (k * 2654435761 >>> 0).toString(16).padStart(8, '0').slice(0, w);
  const sidU = (k) => `${hexU(k, 8)}-${hexU(k + 1, 4)}-4${hexU(k + 2, 3)}-8${hexU(k + 3, 3)}-${hexU(k + 4, 8)}${hexU(k + 5, 4)}`;
  const homeOf = (n) => {
    const h = path.join(uRoot, 'h' + n), cursors = {};
    for (let k = 0; k < n; k++) {
      const d = path.join(h, '.claude', 'projects', '-srv-work-p' + (k % 10)); if (k < 10) fs.mkdirSync(d, { recursive: true });
      const fp = path.join(d, sidU(k + 1) + '.jsonl'), body = JSON.stringify({ type: 'user', timestamp: '2026-09-24T00:00:00.000Z', cwd: '/srv/work' }) + '\n';
      fs.writeFileSync(fp, body); cursors[fp] = { offset: Buffer.byteLength(body), lastRid: null };
    }
    return { h, cursors, noCx: path.join(h, 'no-codex') };
  };
  const opsBetween = async (walkFn, n) => {
    const { h, cursors, noCx } = homeOf(n);
    let ops = 0, max = 0, yields = 0;
    const P = fs.promises, st0 = P.stat, rd0 = P.readdir;   // r15710 H1: the hooked walk's calls are made off the loop — counted there
    P.stat = function (...a) { ops++; return st0.apply(this, a); };
    P.readdir = function (...a) { ops++; return rd0.apply(this, a); };
    let w;
    try { w = await walkFn({ home: h, codexSessionsDir: noCx, cursors: JSON.parse(JSON.stringify(cursors)), budgetBytes: 1 << 20, onBudget: () => { yields++; max = Math.max(max, ops); ops = 0; return new Promise(setImmediate); } }); }
    finally { P.stat = st0; P.readdir = rd0; }
    max = Math.max(max, ops);
    const s = walkU({ home: h, codexSessionsDir: noCx, cursors: JSON.parse(JSON.stringify(cursors)) });
    return { n, max, yields, same: w.events.length === 0 && JSON.stringify(w.cursors) === JSON.stringify(s.cursors) && w.filesTouched === s.filesTouched };
  };
  for (const n of [1000, 10000]) {
    const r = await opsBetween(walkU, n);
    ok(r.max > 0 && r.max <= 256 + 2 && r.yields >= Math.floor(n / 256) && verdictOf(r.same), `U2 ${n} unchanged transcripts: at most ${r.max} directory reads + stats between two yields (${r.yields} yields), the cursors = the sync walk's`);
  }
  { // the op yields among CHANGED files too (a small budget): the same events and cursors as the sync walk
    const h = path.join(uRoot, 'changed'), d = path.join(h, '.claude', 'projects', '-srv-work-c'); fs.mkdirSync(d, { recursive: true });
    for (let k = 0; k < 20; k++) fs.writeFileSync(path.join(d, sidU(900 + k) + '.jsonl'), JSON.stringify({ type: 'assistant', requestId: 'req_c' + k, timestamp: '2026-09-24T00:00:0' + (k % 10) + '.000Z', cwd: '/srv/work', message: { id: 'msg_c' + k, model: 'claude-fable-5-1', usage: { input_tokens: 10 + k, output_tokens: 3 } } }) + '\n');
    let y = 0; const w = await walkU({ home: h, codexSessionsDir: path.join(h, 'no-codex'), cursors: {}, budgetBytes: 1 << 20, budgetOps: 3, onBudget: () => { y++; return new Promise(setImmediate); } });
    const sw = walkU({ home: h, codexSessionsDir: path.join(h, 'no-codex'), cursors: {} });
    ok(y >= 6 && w.events.length === 20 && JSON.stringify(w.events) === JSON.stringify(sw.events) && JSON.stringify(w.cursors) === JSON.stringify(sw.cursors), `U2 among 20 changed transcripts a 3-op budget yields ${y} times: the same 20 events and cursors as the sync walk`);
    // the folder's mount is asked again before each call: blocked meanwhile ⇒ the walk leaves it (no read into it)
    const DOOR = require(path.join(REPO, 'src/mount-door.js')), b0 = DOOR.blocked; let rd = 0; const P = fs.promises, st0 = P.stat;
    DOOR.blocked = (p0) => (String(p0) === d ? rd >= 3 : b0(p0));
    P.stat = function (p0, ...a) { if (String(p0).startsWith(d + path.sep)) rd++; return st0.call(this, p0, ...a); };
    let wb; try { wb = await walkU({ home: h, codexSessionsDir: path.join(h, 'no-codex'), cursors: {}, budgetBytes: 1 << 20, budgetOps: 3, onBudget: () => new Promise(setImmediate) }); } finally { DOOR.blocked = b0; P.stat = st0; }
    ok(gateOf(wb) && wb.events.length === 2 && rd === 3, `U2 a folder whose mount is blocked mid-walk is left there and then: ${rd} of its 20 files statted, ${wb && wb.events.length} events (the next walk reads on from the cursors)`);
  }
  const uSrc = fs.readFileSync(path.join(REPO, 'src/usage-walker.js'), 'utf-8');
  const byteOnly = editAnchor(uSrc, 'if (++meter.ops >= meter.opsBudget) { meter.ops = 0; yield; }', 'if (++meter.ops < 0) { meter.ops = 0; yield; }', "src/usage-walker.js");
  const { runUsageWalk: walkBytes } = mutantCopies('walkpar-ops', REPO).load('src/usage-walker.js', byteOnly, 'byte-only');
  const rc = await opsBetween(walkBytes, 1000);
  ok(byteOnly !== uSrc && rc.max > 1000 && rc.yields === 0, `control (the release's byte-only yield): ${rc.max} directory reads + stats in ONE turn, ${rc.yields} yields ⇒ RED`);
  // the scan's metas: the same map, 16 parsed between two of the scan's yields
  const mData = path.join(uRoot, 'data'), mDir = path.join(mData, 'session-meta'); fs.mkdirSync(mDir, { recursive: true });
  for (let k = 0; k < 1000; k++) fs.writeFileSync(path.join(mDir, `m${k}.json`), JSON.stringify({ claudeSessionId: sidU(k + 1), accountId: k % 3 ? 'acc-' + (k % 7) : null, mode: k % 2 ? 'plan' : null, host: k % 5 ? null : 'H1', name: 'n' + k }));
  fs.writeFileSync(path.join(mDir, 'bad.json'), '{not json');
  let parsed = 0, maxRun = 0;
  const mu = new UsageHistory({ dataDir: mData, homeDir: uRoot, scanYield: () => { maxRun = Math.max(maxRun, parsed); parsed = 0; return new Promise(setImmediate); } });
  const row0 = mu._metaRow.bind(mu); mu._metaRow = (map, m) => { parsed++; return row0(map, m); };
  const asyncMap = await mu._metaMapAsync(); maxRun = Math.max(maxRun, parsed);
  const runAsync = maxRun; mu._metaMapCache = null; parsed = 0; maxRun = 0;
  const syncMap = mu._metaMap(); const runSync = Math.max(maxRun, parsed);
  ok(JSON.stringify(asyncMap) === JSON.stringify(syncMap) && Object.keys(syncMap).length === 1000 && runAsync <= 16, `U2 the scan's session metas: the same ${Object.keys(asyncMap).length}-row map, at most ${runAsync} parsed between two of the scan's yields`);
  ok(runSync === 1000, `control (the sync map, the release's scan road): ${runSync} metas parsed in one run ⇒ RED`);
  ok(verdictOf(/const meta = await this\._metaMapAsync\(\);/.test(fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8'))), 'U2 the scan (_walkAndAppend) takes the metas on their own road');
  fs.rmSync(uRoot, { recursive: true, force: true });
}

// B-54e3 (主开发 r15710, H1 — the hub that stood still with its disk): THE HOOKED WALK MAKES NO CALL ON THE DISK ON THE LOOP. Every list, stat,
// open, read and close is a step the walk asks by name; a hub's driver answers it off the loop, a child's here and now. One tree of every
// kind of file (a transcript, a subagent's whose project is read from its parent, a workflow agent's whose parent is gone, rollouts in
// several day folders, one behind a link): the hooked walk ≡ the sync walk, no synchronous call — RED (answered as the child's); a storage
// that stands holds the walk, never the loop; an open that is refused leaves that file as the sync walk does; a hook that rejects mid-file
// closes the file it had open — RED; the rollouts' folders in the sync listing's order — RED
{
  const { runUsageWalk: walkO } = require(path.join(REPO, 'src/usage-walker.js'));
  const h = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-off-')), d = path.join(h, '.claude', 'projects', '-srv-work-off'), cx = path.join(h, 'sessions'), J = JSON.stringify;
  const sidO = (k) => `4f0e0d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0${k}`, tidO = (k) => `0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1b0${k}`, at0 = '2026-12-22T00:00:00.000Z';
  const recO = (k, cwd) => J({ type: 'assistant', requestId: 'req_off' + k, timestamp: at0, cwd, message: { id: 'msg_off' + k, model: 'claude-fable-5-1', usage: { input_tokens: 10 + k, output_tokens: 3 } } }) + '\n';
  const main1 = path.join(d, sidO(1) + '.jsonl');
  write(main1, recO(1, '/srv/work/off') + recO(4, '/srv/work/off'));
  write(path.join(d, sidO(1), 'subagents', 'agent-o1.jsonl'), recO(2, '/srv/else'));
  write(path.join(d, sidO(2), 'subagents', 'workflows', 'wf_o', 'agent-o2.jsonl'), recO(3, '/srv/else'));
  const rollO = (k) => J({ timestamp: at0, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10, total_tokens: 110 }, total_token_usage: { total_tokens: 110 * k } } } }) + '\n';
  for (const [k, day] of [[1, '2026/11/30'], [2, '2026/12/01'], [3, '2026/12/02'], [4, 'other/01']]) write(path.join(cx, day, `rollout-2026-12-01T00-00-0${k}-${tidO(k)}.jsonl`), rollO(k));
  fs.symlinkSync(path.join(cx, 'other'), path.join(cx, '2026', '13'));
  const optsO = (o = {}) => ({ home: h, codexSessionsDir: cx, cursors: {}, budgetBytes: 1 << 20, onBudget: () => new Promise(setImmediate), ...o });
  const syncOf = () => walkO({ home: h, codexSessionsDir: cx, cursors: {} }), said = (w) => J({ e: w.events, c: w.cursors, n: w.filesTouched });
  // every synchronous call under the tree — by its path, or by a descriptor (主开发 r15941 (5): a read put back on the loop names none) — and
  // every file opened off the loop, while a walk runs. `place(verb, path)` runs before each call of either form: it refuses it (a throw), or
  // does to the tree what another process would. `calls`: the walk's own calls off the loop, in order
  const mineO = (p) => typeof p === 'string' && p.startsWith(h), refusal = (code) => Object.assign(new Error(`${code}: placed by the suite`), { code });
  const watched = async (walkFn, o = {}, place = null) => {
    const sync = [], calls = [], P = fs.promises, real = {}, P0 = { open: P.open, stat: P.stat, readdir: P.readdir, readFile: P.readFile }, handles = [], ofFd = new Map();
    const at = (verb, p, off) => { if (!mineO(p)) return; if (off) calls.push(verb); if (place) place(verb, p, off); };
    const verbOf = (n, a) => ({ openSync: 'open', statSync: 'stat', readdirSync: a[0] && a[0].recursive ? 'tree' : 'list', readSync: 'read' })[n] || n;
    for (const n of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) { real[n] = fs[n]; fs[n] = Object.assign(function (p, ...a) {
      const fd = typeof p === 'number'; if (mineO(p)) sync.push(n); else if (fd) sync.push(n + ' by descriptor');
      raw(() => at(verbOf(n, a), fd ? ofFd.get(p) : p, false));
      const r = real[n].call(this, p, ...a); if (n === 'openSync') ofFd.set(r, p); return r; }, real[n]); }
    const kept = {}; for (const n of Object.keys(real)) kept[n] = fs[n];
    const raw = (fn) => { Object.assign(fs, real); try { return fn(); } finally { Object.assign(fs, kept); } };   // `place` acts by the real calls
    P.open = async function (p, ...a) { raw(() => at('open', p, true)); const fh = await P0.open.call(P, p, ...a); if (mineO(p)) { const x = { closed: 0 }, c = fh.close.bind(fh), rd = fh.read.bind(fh), st = fh.stat.bind(fh); fh.close = () => { x.closed++; return c(); }; fh.read = async (...q) => { raw(() => at('read', p, true)); return rd(...q); }; fh.stat = async (...q) => { raw(() => at('size', p, true)); return st(...q); }; x.end = c; handles.push(x); } return fh; };
    P.stat = async function (p, ...a) { raw(() => at('stat', p, true)); return P0.stat.call(P, p, ...a); };
    P.readdir = async function (p, ...a) { raw(() => at('list', p, true)); return P0.readdir.call(P, p, ...a); };
    P.readFile = async function (p, ...a) { raw(() => at('whole', p, true)); return P0.readFile.call(P, p, ...a); };
    let w = null, err = null;
    try { w = await walkFn(optsO(o)); } catch (e) { err = e; } finally { for (const n of Object.keys(real)) fs[n] = real[n]; Object.assign(P, P0); }
    const left = handles.filter((x) => x.closed !== 1).length; for (const x of handles) if (!x.closed) await x.end();
    return { w, err, sync, calls, opened: handles.length, left };
  };
  const base = syncOf(), M = mutantCopies('walkpar-off', REPO), srcO = fs.readFileSync(path.join(REPO, 'src/usage-walker.js'), 'utf-8');
  const redO = (from, to, tag) => M.load('src/usage-walker.js', editAnchor(srcO, from, to, 'src/usage-walker.js'), tag).runUsageWalk;
  const evs = base.events.map((l) => JSON.parse(l));
  ok(evs.length === 9 && evs.filter((e) => e.be === 'codex').length === 5 && evs.filter((e) => e.origin !== 'main').length === 2 && evs.filter((e) => e.origin !== 'main').every((e) => e.cwd === '/srv/work/off'), `H1 the tree is read whole by the sync walk (${evs.length} events: both agents' project by their parent's or a sibling's record, one rollout again through the link)`);
  const o1 = await watched(walkO);
  ok(gateOf(o1.w) && said(o1.w) === said(base) && o1.sync.length === 0 && o1.opened > 0 && o1.left === 0, `H1 the hooked walk ≡ the sync walk, ${o1.sync.length} synchronous calls on the tree, ${o1.opened} files opened off the loop, each closed once`, o1.err);
  const r1 = await watched(redO('const call = () => OFF_THE_LOOP[ask.verb](...ask.args);', 'const call = () => HERE[ask.verb](...ask.args);', 'answered-on-the-loop'));
  ok(gateOf(r1.w) && said(r1.w) === said(base) && r1.sync.length > 10, `RED (the hub's walk answered as the child's): the same events, ${r1.sync.length} synchronous calls`);
  const r1b = await watched(redO('  read: (fh, buf, len, pos) => readExact(fh, buf, 0, len, pos),', '  read: (fh, buf, len, pos) => readExactSync(fh.fd, buf, 0, len, pos),', 'reads-in-place'));
  ok(gateOf(r1b.w) && said(r1b.w) === said(base) && r1b.sync.length > 0 && r1b.sync.every((n) => n === 'readSync by descriptor'), `RED (the reads alone made in place, by a descriptor that names no path): the same events, ${r1b.sync.length} synchronous reads seen`);
  // a storage that stands: one file's stat does not answer
  {
    const P = fs.promises, st0 = P.stat; let go = null, asked = false, ended = false, turns = 0; const gate = new Promise((r) => { go = r; });
    P.stat = async function (p, ...a) { if (p === main1) { asked = true; await gate; } return st0.call(P, p, ...a); };
    let w = null;
    try {
      const flying = walkO(optsO()).then((x) => { ended = true; return x; });
      for (let i = 0; i < 4000 && turns < 50; i++) { await new Promise((r) => setTimeout(r, 1)); if (asked) turns++; }
      const stood = asked && turns === 50 && !ended; go(); w = await flying;
      ok(stood && said(w) === said(base), 'H1 a storage that stands holds the walk, never the loop: 50 turns of it went by while one file\'s stat did not answer; answered, the walk ends as the sync one');
    } finally { go(); P.stat = st0; }
  }
  // an open that is refused: the failure reaches the walk at its own step, in both forms
  {
    const refuse = (verb, at, code = 'EACCES') => (v, p) => { if (v === verb && p === at) throw refusal(code); };
    const both = async (place) => ({ off: await watched(walkO, {}, place), here: await watched(async (o) => { const { onBudget, budgetBytes, ...rest } = o; return walkO(rest); }, {}, place) });
    const { off, here } = await both(refuse('open', main1));
    ok(gateOf(off.w) && gateOf(here.w) && said(off.w) === said(here.w) && off.w.events.length === 7, `H1 a transcript that cannot be opened: left where its cursor stood, the rest counted, as by the sync walk (${off.w && off.w.events.length} events)`, off.err || here.err);
    // 主开发 r15941 (5): every other call refused, each at its own step, in both forms
    const flowDir = path.join(d, sidO(2), 'subagents', 'workflows'), rows = [
      ['the project folder\'s listing', refuse('list', d), 5], ['a conversation\'s agents\' listing', refuse('list', path.join(d, sidO(1), 'subagents')), 8],
      ['a workflow\'s listing', refuse('list', path.join(flowDir, 'wf_o')), 8], ['a transcript\'s stat', refuse('stat', main1), 7],
      ['the rollouts\' folder', (v, p) => { if ((v === 'tree' || v === 'list') && p === cx) throw refusal('EIO'); }, 4], ['one day folder of the rollouts', refuse('list', path.join(cx, '2026', '12', '02')), 8]];
    for (const [what, place, n] of rows) { const x = await both(place); ok(gateOf(x.off.w) && gateOf(x.here.w) && said(x.off.w) === said(x.here.w) && x.off.w.events.length === n && x.off.left === 0, `H1 ${what} refused: the same ${n} events and cursors from both forms`, { off: x.off.err && x.off.err.message, here: x.here.err && x.here.err.message, n: x.off.w && x.off.w.events.length }); }
    // 主开发 r16603 (b): a day folder of the rollouts, or a linked one, refused for its rights: named where an earlier walk read it (its cursors stand), by both forms alike
    const dayR = path.join(cx, '2026', '12', '02'), rightsOf = async (walkFn, verb, at, cursors) => { const off = await watched(walkFn, { cursors }, refuse(verb, at)), here = await watched(async (o) => { const { onBudget, budgetBytes, ...rest } = o; return walkFn(rest); }, { cursors }, refuse(verb, at)); return [off, here].map((x) => (x.w ? J(x.w.unread || null) : x.err && x.err.message)); };
    const linkR = path.join(cx, '2026', '13'), namedR = (p) => J({ n: 1, code: 'EACCES', places: [p], more: 0 });
    const rr = [await rightsOf(walkO, 'list', dayR, base.cursors), await rightsOf(walkO, 'stat', linkR, base.cursors), await rightsOf(walkO, 'list', dayR, {}), await rightsOf(redO(' lostUnder(rollouts.missed || [], codexDir);', '', 'rights-silent'), 'list', dayR, base.cursors)];
    ok(J(rr) === J([[namedR(dayR), namedR(dayR)], [namedR(linkR), namedR(linkR)], ['null', 'null'], ['null', 'null']]), 'H1 a folder of the rollouts refused for its rights: named by both forms where it was read before, by neither where it never was — RED (not asked): by neither', rr);
    const io = await both(refuse('read', main1, 'EIO'));
    // B-41bc: in the hub's form it costs its own file alone, as an open refused does, and is said; a walk with no hook ends by the disk's word, but for one whose caller is told what it left (`goesOn`: a device's child, B-41bc unit 3)
    const unread = (w) => (w && w.unread ? w.unread.code : null), told = { off: io.off.err && io.off.err.message, here: io.here.err && io.here.err.message, left: io.off.left, n: io.off.w && io.off.w.events.length, unread: unread(io.off.w) };
    ok(io.off.err === null && told.n === 5 && unread(io.off.w) === 'EIO' && io.off.left === 0 && !io.off.w.cursors[main1].offset, `H1 a read that fails in the middle of a file, in the hub's form: that file is left where its cursor stood and said, the rest counted (${told.n} events), the open file closed`, told);
    ok(io.here.err && io.here.err.code === 'EIO', 'H1 …and in the form with no hook it ends the walk by the disk\'s own word (its caller keeps the older cursors)', told);
    const goes = await watched(async (o) => { const { onBudget, budgetBytes, ...rest } = o; return walkO({ ...rest, goesOn: true }); }, {}, refuse('read', main1, 'EIO'));
    ok(goes.err === null && said(goes.w) === said(io.off.w) && J(goes.w.unread) === J(io.off.w.unread), 'H1 …and where that caller asks to be told (`goesOn`) it goes on as the hub\'s: the same events, cursors and places left', goes.err && goes.err.message);
    // …and the agents whose project that file alone could tell wait with it, refused at its open or at its read: their rows come once, under their project
    const shut = await both(refuse('open', main1, 'EIO')), folders = (w) => w.events.map((l) => JSON.parse(l)).filter((e) => e.origin !== 'main').map((e) => e.cwd).join(), read = (w) => walkO({ home: h, codexSessionsDir: cx, cursors: w.cursors });
    const mendedO = [io.off.w, shut.off.w, shut.here.w].map((w) => { const x = read(w); return `${folders(w)}|${w.events.length + x.events.length}|${folders(x)}`; }), atOnce = await watched(redO('if (dark) { unread(dark.code, dark.place); continue; }', '', 'agents-at-once'), {}, refuse('read', main1, 'EIO'));
    ok(said(shut.off.w) === said(shut.here.w) && said(shut.off.w) === said(io.off.w) && mendedO.every((x) => x === '|9|/srv/work/off,/srv/work/off'), 'H1 …the agents whose project only that file tells wait with it, in both forms; read again, all nine events once, the agents\' under their project', mendedO);
    ok(folders(atOnce.w) === '/srv/else,/srv/else', 'RED (they are booked at once): under their own folder, for good', folders(atOnce.w));
    // …and no agent waits where another transcript of the folder tells the project, a folder whose name does not prove it (a space) too: both conversations' agents are in
    const hs = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-told-')), ds = path.join(hs, '.claude', 'projects', '-srv-my-app'), beside = async (walkFn, ds, hs) => {
      const P = fs.promises, open0 = P.open; P.open = async (p, ...a) => { if (p === path.join(ds, sidO(1) + '.jsonl')) throw refusal('EIO'); return open0.call(P, p, ...a); };
      let w; try { w = await walkFn({ home: hs, codexSessionsDir: path.join(hs, 'none'), cursors: {}, budgetBytes: 1 << 20, onBudget: () => new Promise(setImmediate) }); } finally { P.open = open0; } return `${w.events.length}|${folders(w)}`;
    };
    const two = (ds, cwd) => { for (const k of [1, 2]) { write(path.join(ds, sidO(k) + '.jsonl'), recO(k, cwd)); write(path.join(ds, sidO(k), 'subagents', `agent-s${k}.jsonl`), recO(k + 2, '/srv/else')); } };
    two(ds, '/srv/my app'); const PROVES = 'const asked = !out ? [own, ...mains] : nameProves(out, pdName) ? [] : [own];';
    const told2 = await beside(walkO, ds, hs), told2R = await beside(redO(PROVES, 'const asked = [own, ...mains];', 'told-and-waits'), ds, hs), told2S = await beside(redO('nameProves(out, pdName)', 'encodeCwd(out) === pdName', 'the-ladder-s-three'), ds, hs);
    ok(told2 === '3|/srv/my app,/srv/my app', 'H1 …a second conversation of that folder tells the project: the agents of both are in, under it', told2); ok(told2R === '1|', 'RED (every refused transcript of the folder holds its agents): none is in', told2R);
    ok(told2S === '2|/srv/my app', 'RED (the name asked by the ladder\'s three characters alone): the first conversation\'s agent waits though the folder\'s name is that path\'s', told2S);
    const hw = path.join(hs, 'long'), wide = '/srv/' + 'n'.repeat(215), dw = path.join(hw, '.claude', 'projects', wide.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 200) + '-1a2b3c'); two(dw, wide); const told3 = await beside(walkO, dw, hw);
    ok(told3 === `3|${wide},${wide}`, 'H1 …and so is a folder whose name was cut short (a path past 200 characters)', told3);
    fs.rmSync(hs, { recursive: true, force: true });
    // 主开发 r16562 (a), (b): HALF THE EVIDENCE — the conversation's head says an older path, not the folder's; its tail, which says the newer one, is refused or comes back short:
    // its agent waits, said (a row goes in once, and would stand under the older path for good); read again, it comes under the folder's own
    const hh = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-half-')), dh = path.join(hh, '.claude', 'projects', '-srv-renamed'), ownH = path.join(dh, sidO(1) + '.jsonl'), tailOf = '    } catch (e) { missed(e, fp); out.dark = (fd == null ? unansweredOf : systemOf)(e); }';
    write(ownH, recO(1, '/srv/old-name') + J({ type: 'user', pad: 'x'.repeat(300 << 10) }) + '\n' + recO(2, '/srv/renamed')); write(path.join(dh, sidO(1), 'subagents', 'agent-h1.jsonl'), recO(3, '/srv/renamed/.worktrees/h'));
    const half = async (walkFn, how) => {
      const P = fs.promises, open0 = P.open, o = { home: hh, codexSessionsDir: path.join(hh, 'none'), budgetBytes: 1 << 20, onBudget: () => new Promise(setImmediate) };
      P.open = async (p, ...a) => { const fh = await open0.call(P, p, ...a); if (p === ownH) { const rd = fh.read.bind(fh); fh.read = async (...q) => { if (!(q[3] > 0)) return rd(...q); if (how === 'short') return { bytesRead: 0, buffer: q[0] }; throw refusal('EIO'); }; } return fh; };
      let w; try { w = await walkFn({ ...o, cursors: {} }); } finally { P.open = open0; } return `${w.events.length}|${unread(w)}|${folders(w)}|${folders(walkO({ home: hh, codexSessionsDir: o.codexSessionsDir, cursors: w.cursors }))}`;
    };
    const hr = [await half(walkO, 'refused'), await half(walkO, 'short'), await half(redO(PROVES, 'const asked = !out ? [own, ...mains] : [];', 'half-told'), 'refused'), await half(redO(tailOf, tailOf.replace('fd == null', "fd == null || (e && e.code === 'ESHORTREAD')"), 'short-told'), 'short')];
    ok(hr[0] === '2|EIO||/srv/renamed' && hr[1] === '2|ESHORTREAD||/srv/renamed', 'H1 …the conversation\'s head read, its tail refused, or short: its agent waits, said; read again, it is in under the folder\'s own path', hr);
    ok(hr[2] === '3|EIO|/srv/old-name|' && hr[3] === '3|null|/srv/old-name|', 'RED (the older path taken; a short window no reason to wait): booked under it, for good', hr);
    fs.rmSync(hh, { recursive: true, force: true });
    const barred = await watched(walkO, {}, refuse('read', main1)), barredR = await watched(redO('meter.goesOn ? systemOf(e) : null', 'meter.goesOn ? unansweredOf(e) : null', 'lasting-ends-it'), {}, refuse('read', main1));
    ok(barred.err === null && said(barred.w) === said(io.off.w) && unread(barred.w) === 'EACCES', 'H1 a read refused for its rights, the file open already: the same', barred.err && barred.err.message); ok(!!barredR.err && barredR.err.code === 'EACCES', 'RED (only a storage that does not answer passes): the walk ends by it');
    const fault = await both(refuse('read', main1, 'ERR_MADE_UP'));
    ok(fault.off.err && fault.here.err && fault.off.err.code === 'ERR_MADE_UP' && fault.here.err.code === 'ERR_MADE_UP' && fault.off.left === 0, 'H1 a fault of the program at that step ends the walk in both forms', { off: fault.off.err && fault.off.err.message, here: fault.here.err && fault.here.err.message });
    // a day folder that goes away while the rollouts are being listed: that one is passed by, the others are read (r16419; one of them twice, behind its link); the next walk reads it
    const day = path.join(cx, '2026', '12', '02'), aside = path.join(h, 'aside'); let moved = false;
    const gone = await watched(walkO, {}, (v, p) => { if (v === 'list' && !moved && p === day) { moved = true; fs.renameSync(day, aside); } });
    fs.renameSync(aside, day); const next = walkO({ home: h, codexSessionsDir: cx, cursors: gone.w ? gone.w.cursors : {} });
    ok(moved && gateOf(gone.w) && gone.w.events.length === 8 && next.events.length === 1 && J([...gone.w.events, ...next.events].sort()) === J([...base.events].sort()), `H1 a day folder gone in the middle of the listing: ${gone.w && gone.w.events.length} events now, that folder's ${next.events.length} at the next walk, none twice`, gone.err);
  }
  // 主开发 r15941 (5): WHO RUNS BETWEEN TWO CALLS — a transcript cut, or replaced by a longer one, between its stat and its open (the call before
  // it no longer holds the hub): what is read ends at the size the stat gave, and two walks tell each request of the file once
  for (const [what, body, want] of [['cut', recO(1, '/srv/work/off'), ['req_off1']], ['replaced by a longer one', [5, 6, 7].map((k) => recO(k, '/srv/work/off')).join(''), ['req_off5', 'req_off6', 'req_off7']]]) {
    const was = fs.readFileSync(main1); let done = false, asked = false;   // its agent's project is read from it first: that open is not the one
    const w1 = await watched(walkO, {}, (v, p) => { if (v === 'stat' && p === main1) asked = true; if (v === 'open' && p === main1 && asked && !done) { done = true; fs.writeFileSync(main1, body); } });
    const w2 = walkO({ home: h, codexSessionsDir: cx, cursors: w1.w ? w1.w.cursors : {} }), rids = (w) => (w ? w.events : []).map((l) => JSON.parse(l)).filter((e) => e.sid === sidO(1) && e.origin === 'main').map((e) => e.rid);
    ok(done && w1.err === null && J([...rids(w1.w), ...rids(w2)]) === J(want), `H1 a transcript ${what} between its stat and its open: ${rids(w1.w).length} of its requests in this walk, ${rids(w2).length} in the next, each once`, { one: rids(w1.w), two: rids(w2) });
    fs.writeFileSync(main1, was);
  }
  // 主开发 r15941 (5): the rollouts' listing over a link that ends nowhere and a link to its own ancestor (the system's own bound on links ends it)
  // HOW DEEP is the system's word and not one number: a look-up that has to begin anew (somebody moved a folder meanwhile) goes on counting the links of its first try, so on a busy machine the deepest copy is refused early (red first once: 44
  // rows for 45). Both forms are held to each other as far as thirty links, and each one's requests are the same ones
  {
    const cl = path.join(h, 'linked'); write(path.join(cl, '2026', '12', '01', `rollout-2026-12-01T00-00-05-${tidO(5)}.jsonl`), rollO(5));
    fs.symlinkSync(path.join(cl, 'nowhere'), path.join(cl, '2026', 'dead')); fs.symlinkSync(cl, path.join(cl, '2026', 'up'));
    const o = await watched(walkO, { codexSessionsDir: cl }), s = walkO({ home: h, codexSessionsDir: cl, cursors: {} });
    const ups = (p) => p.split(`${path.sep}up${path.sep}`).length - 1, near = (w) => { const k = Object.keys(w.cursors).filter((p) => ups(p) <= 30).sort(); return J({ k, c: k.map((p) => w.cursors[p]), e: [...new Set(w.events)].sort() }); }, deep = (w) => Object.keys(w.cursors).filter((p) => p.startsWith(cl)).length;
    ok(gateOf(o.w) && near(o.w) === near(s) && [o.w, s].every((w) => deep(w) > 30 && deep(w) < 60), `H1 a dead link and a link to an ancestor among the rollouts: both forms list the same copies as far as thirty links, and end (${deep(s)} of them)`, o.err || { off: o.w && deep(o.w), here: deep(s) });
    fs.rmSync(cl, { recursive: true, force: true });
  }
  // 主开发 r15941 (5): a whole read (a cursor file; a compressed rollout, where the runtime can) is asked off the loop too — the older budget leg
  // above compares a compressed rollout's events, this one counts the calls
  {
    const { ZSTD_OK: zOK } = require(path.join(REPO, 'src/usage-walker.js'));
    const curFile = path.join(h, 'cursors.json'), cz = path.join(h, 'packed');
    write(curFile, J(base.cursors)); fs.mkdirSync(cz, { recursive: true });
    if (zOK) write(path.join(cz, `rollout-2026-12-01T00-00-06-${tidO(6)}.jsonl.zst`), require('node:zlib').zstdCompressSync(Buffer.from(rollO(6))));
    const o = await watched(walkO, { cursors: null, cursorFile: curFile, codexSessionsDir: cz }), n = zOK ? 1 : 0, r = await watched(redO('  whole: (fp) => fs.promises.readFile(fp),', '  whole: (fp) => fs.readFileSync(fp),', 'whole-in-place'), { cursors: null, cursorFile: curFile, codexSessionsDir: cz });
    const inPlace = r.sync.filter((c) => c === 'readFileSync').length;   // the runtime's whole read asks its own open, reads and close through the same table: the whole reads are counted, not their parts
    ok(gateOf(o.w) && o.sync.length === 0 && o.calls.filter((c) => c === 'whole').length === 1 + n && o.w.events.length === n && gateOf(r.w) && inPlace === 1 + n, `H1 a whole read (the cursor file${zOK ? ', a compressed rollout' : ''}) is made off the loop, ${o.w && o.w.events.length} events from the kept cursors — RED (made in place): ${inPlace} synchronous`, o.err || r.err);
  }
  // 主开发 r15941 (2): A STORAGE THE HUB ALREADY KNOWS IS DEAD IS LEFT AT ONCE — the hub's word («blocked») falls while the walk's k-th call is
  // out, for every k: after it no listing, no stat, no open, no whole read and no further chunk is asked (only what closes the one file
  // open then), the walk ends with its answer, and it and the next walk tell every request once
  {
    const DOOR = require(path.join(REPO, 'src/mount-door.js')), b0 = DOOR.blocked, warn0 = console.warn;
    const blockedAt = async (walkFn, k) => {
      let n = 0, on = false, at = -1; const seen = [];
      DOOR.blocked = (p) => (on && mineO(p) ? h : false); console.warn = () => { };
      let x; try { x = await watched(walkFn, {}, (v) => { n++; seen.push(v); if (n === k) { on = true; at = seen.length; } }); } finally { DOOR.blocked = b0; console.warn = warn0; }
      const after = at < 0 ? [] : seen.slice(at), next = x.w ? walkO({ home: h, codexSessionsDir: cx, cursors: x.w.cursors }) : null;
      const mayFollow = { open: ['', 'size read'], size: ['read'] }[seen[at - 1]] || [''];   // the one window of a project's folder, once its file is open
      return { reached: at > 0, call: seen[at - 1], after, asked: !mayFollow.includes(after.join(' ')), whole: !!next && J([...x.w.events, ...next.events].sort()) === J([...base.events].sort()), left: x.left, err: x.err };
    };
    const every = async (walkFn, first = false) => { const bad = []; let k = 1; for (; k < 400 && !(first && bad.length); k++) { const x = await blockedAt(walkFn, k); if (!x.reached) break; if (x.asked || !x.whole || x.left || x.err) bad.push({ k, call: x.call, asked: x.asked, after: x.after.join(' ').slice(0, 60), whole: x.whole, left: x.left, err: x.err && x.err.message }); } return { calls: k - 1, bad }; };
    const good = await every(walkO);
    ok(good.calls > 20 && good.bad.length === 0, `H1 a storage blocked while any one of the walk's ${good.calls} calls is out: nothing more is asked of it, and with the next walk every request is told once`, good.bad.slice(0, 4));
    // 主开发 r16052 (c): left in the middle of the rollouts' listing it says so, as at every other place — RED: the refusal swallowed
    const midList = async (walkFn) => {
      let on = false; const says = []; DOOR.blocked = (p) => (on && mineO(p) ? h : false); console.warn = (l) => { says.push(String(l)); };
      let x; try { x = await watched(walkFn, {}, (v, p) => { if (v === 'list' && p.startsWith(cx)) on = true; }); } finally { DOOR.blocked = b0; console.warn = warn0; }
      return { on, err: x.err, lines: says.filter((l) => l.includes('walk left ' + cx)).length };
    };
    const ml = await midList(walkO), mr = await midList(redO('codexRead = !rollouts.missed; } catch (e) { missed(e, codexDir); lost(e, codexDir); leave(codexDir); } }', 'codexRead = true; } catch { } }', 'left-unsaid'));
    ok(ml.on && ml.err === null && ml.lines === 1, 'H1 a storage blocked while the rollouts are listed: the walk says once that it left them', ml);
    ok(mr.on && mr.err === null && mr.lines === 0, 'RED (the listing\'s refusal swallowed): left, and no line says so', mr);
    for (const [i, [tag, from, to]] of [
      ['asked at the budget points alone', '    if (++meter.ops >= meter.opsBudget) { meter.ops = 0; yield; }\n    return leave(dir);\n', '    if (++meter.ops < meter.opsBudget) return false;\n    meter.ops = 0; yield;\n    return leave(dir);\n'],
      ['not asked before an open', '    if (leave(dir)) return;\n    try { fd = ', '    try { fd = '],
      ['not asked by the reader of the project folder', 'makeProjectCwdReader(leave, missed);', 'makeProjectCwdReader(null, missed);'],
      ['not asked while the rollouts are listed', '{ if (DOOR.blocked(root)) throw DOOR.refusal(root); };', '{ };']].entries()) {
      const r = await every(redO(from, to, 'unasked-' + i), true); ok(r.bad.length === 1 && r.bad[0].asked, `RED (the hub's word ${tag}): blocked at call ${r.calls} (${r.bad[0] && r.bad[0].call}), it went on with «${r.bad[0] && r.bad[0].after}»`, r);
    }
    // …and between two chunks of one long file: the walk stops after the last whole line it holds, and reads on from there next time
    const hl = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-long-')), long = path.join(hl, '.claude', 'projects', '-srv-work-off', sidO(1) + '.jsonl'), pad = J({ type: 'user', pad: 'x'.repeat(1 << 20) }) + '\n';
    write(long, recO(1, '/srv/work/off') + pad.repeat(9) + recO(2, '/srv/work/off'));
    const twoReads = async (walkFn, bad = 0) => {
      const P = fs.promises, open0 = P.open; let reads = 0; DOOR.blocked = (p) => (!bad && reads > 0 && String(p).startsWith(hl) ? hl : false); console.warn = () => { };
      P.open = async (p, ...a) => { const fh = await open0.call(P, p, ...a); if (p === long) { const rd = fh.read.bind(fh); fh.read = (...q) => { reads++; if (reads === bad) throw refusal('EIO'); return rd(...q); }; } return fh; };
      let w; try { w = await walkFn({ home: hl, codexSessionsDir: path.join(hl, 'none'), cursors: {}, budgetBytes: 1 << 20, onBudget: () => new Promise(setImmediate) }); } finally { P.open = open0; DOOR.blocked = b0; console.warn = warn0; }
      return { reads, first: w.events.length, unread: w.unread ? w.unread.code : null, next: walkO({ home: hl, codexSessionsDir: path.join(hl, 'none'), cursors: w.cursors }).events.length };
    };
    const lg = await twoReads(walkO), rl = await twoReads(redO('while (pos < size && !leave(dir)) {', 'while (pos < size) {', 'chunks-unasked'));
    ok(lg.reads === 1 && lg.first === 1 && lg.next === 1 && rl.reads > 1 && rl.first === 2, `H1 a storage blocked between two chunks of one file: ${lg.reads} read, its first request now and its last at the next walk — RED (not asked between chunks): ${rl.reads} reads`, { lg, rl });
    const mid = await twoReads(walkO, 2);   // B-41bc: the same place, the storage's refusal
    ok(mid.reads === 2 && mid.first === 1 && mid.unread === 'EIO' && mid.next === 1, 'H1 the second piece of one long file refused: its first request now, said as left unread, its last at the next walk', mid);
    // 主开发 r16562 (d): …and its cursor stands after the last WHOLE line of the piece before, so a request the pieces' edge runs through is read whole; a log cut short, or made
    // anew and shorter, meanwhile is read from its start (the ledger refuses a request it holds); a Codex rollout the same, its model and folder kept in its cursor
    const EDGE = 8 << 20, upTo = (head) => { const line = (k) => J({ type: 'user', pad: 'x'.repeat(k) }) + '\n', room = EDGE - 60 - Buffer.byteLength(head) - 7 * pad.length; return head + pad.repeat(7) + line(room - line(0).length); };
    const edge = async (walkFn, file, o, then = () => { }) => {
      const P = fs.promises, open0 = P.open; let reads = 0;
      P.open = async (p, ...a) => { const fh = await open0.call(P, p, ...a); if (p === file) { const rd = fh.read.bind(fh); fh.read = async (...q) => { if (++reads === 2) throw refusal('EIO'); return rd(...q); }; } return fh; };
      let w; try { w = await walkFn({ ...o, cursors: {}, budgetBytes: 1 << 20, onBudget: () => new Promise(setImmediate) }); } finally { P.open = open0; }
      then(); const x = walkO({ ...o, cursors: w.cursors }), ids = (v) => v.events.map((l) => JSON.parse(l).rid.split(/[:_]/).pop()).join();
      return `${ids(w)}|${w.unread ? w.unread.code : null}|${ids(x)}|${[...new Set(x.events.map((l) => { const e = JSON.parse(l); return `${e.model} ${e.cwd}`; }))].join()}`;
    };
    const oc = { home: hl, codexSessionsDir: path.join(hl, 'none') }, W0 = '/srv/work/off', FABLE = 'claude-fable-5-1 ' + W0, whole = upTo(recO(1, W0)) + recO(2, W0) + recO(3, W0), again = () => write(long, whole); again();
    const eg = await edge(walkO, long, oc), er = await edge(redO('unread(code, fp); break; }', 'unread(code, fp); cur.offset = pos; break; }', 'at-the-piece-s-end'), long, oc);
    const cut = await edge(walkO, long, oc, () => fs.truncateSync(long, Buffer.byteLength(recO(1, W0)))); again(); const anew = await edge(walkO, long, oc, () => fs.writeFileSync(long, recO(5, W0) + recO(6, W0)));
    ok(eg === `off1|EIO|off2,off3|${FABLE}` && er === `off1|EIO|off3|${FABLE}`, 'H1 …the request that runs over the pieces\' edge comes whole at the next walk — RED (the cursor at the piece\'s end): lost', { eg, er });
    ok(cut === `off1|EIO|off1|${FABLE}` && anew === `off1|EIO|off5,off6|${FABLE}`, 'H1 …that log cut short, or made anew and shorter, after the refusal: read from its start', { cut, anew });
    const cxl = path.join(hl, 'sessions', '2026', '12', '01', `rollout-2026-12-01T00-00-07-${tidO(7)}.jsonl`), CTX = J({ timestamp: at0, type: 'turn_context', payload: { model: 'gpt-x', cwd: '/srv/cx' } }) + '\n';
    fs.rmSync(path.join(hl, '.claude'), { recursive: true, force: true }); write(cxl, upTo(CTX + rollO(1)) + rollO(2) + rollO(3)); const ex = await edge(walkO, cxl, { home: hl, codexSessionsDir: path.join(hl, 'sessions') });
    ok(ex === '110|EIO|220,330|gpt-x /srv/cx', 'H1 …a Codex rollout refused in the middle: the same, the rest under its model and folder', ex);
    fs.rmSync(hl, { recursive: true, force: true });
  }
  // a hook that rejects at the first line of an open file (a scan paused): that file is closed
  {
    const stop = { budgetBytes: 1, onBudget: () => Promise.reject(new Error('paused')) };
    const p = await watched(walkO, stop), rp = await watched(redO('for (let x = steps.return(); !x.done; x = steps.return()) { const { verb, args } = x.value, shut = () => OFF_THE_LOOP[verb](...args); try { await (around ? around(verb, shut) : shut()); } catch { } }', 'steps.return();', 'left-open'), stop);
    ok(p.err && p.err.message === 'paused' && p.opened > 0 && p.left === 0, `H1 a hook that rejects mid-file: the walk ends with its word, each of its ${p.opened} opened files closed`);
    ok(rp.err && rp.err.message === 'paused' && rp.left === 1, `RED (the walk's last steps not driven): ${rp.left} file left open`);
  }
  const ro = await watched(redO('if (kind && kind.isDirectory()) dirs.push(rel);', 'if (kind && kind.isDirectory()) dirs.splice(i + 1, 0, rel);', 'deep-first'));
  ok(gateOf(ro.w) && ro.w.events.length === base.events.length && said(ro.w) !== said(base), 'RED (the rollouts\' folders walked deep first): the same requests in another order — the parity above sees it');
  fs.rmSync(h, { recursive: true, force: true });
}

// B-54e3 (主开发 r15941, round 510's must): THE ACCOUNT OF A REQUEST IS ASKED WHEN ITS LINE IS READ. The hub lives on while a call of the walk stands:
// a pool moves a conversation, the conversation spends on the new account, the call answers and the walk reads those lines. A move told to the
// ledger while the first stat is out (a conversation with an entry before, and one with none), then the same by a log REWRITTEN meanwhile (a
// repair's: the map is read again) — RED: the map taken once before the walk books the second scene's requests on the account before, for good
// (the first scene record 4747 closes too, by its push into the kept map). And while the walk stands: its wait is said once, by the call it
// waits for; one message's cost waits for its bound and answers «not there yet»
{
  const J = JSON.stringify, T = Date.parse('2026-12-22T00:00:00.000Z'), sidM = (k) => `5f0e0d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0${k}`;
  const recM = (k, n, at) => J({ type: 'assistant', requestId: `req_mv${k}_${n}`, timestamp: new Date(at).toISOString(), cwd: '/srv/work/moved', message: { id: `msg_mv${k}_${n}`, model: 'claude-fable-5-1', usage: { input_tokens: 10, output_tokens: 3 } } }) + '\n';
  const moved = async (UH, rewritten) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-moved-')), file = (k) => path.join(root, '.claude', 'projects', '-srv-work-moved', sidM(k) + '.jsonl');
    write(file(1), recM(1, 1, T + 1000)); write(file(2), recM(2, 1, T + 1000)); write(file(3), J({ type: 'user', cwd: '/srv/work/moved' }) + '\n');
    const u = new UH({ dataDir: path.join(root, 'data'), homeDir: root }); u.ledgerWindowMs = u.ledgerHotMaxBytes = 1e15; u.codexSessionsDir = path.join(root, 'none'); u.walkWaitMs = 20; u.askWalkMs = 20;
    const old = [1, 2].map((k) => J({ sid: sidM(k), acct: 'acc-old', pool: null, ts: T }) + '\n').join(''), after = [2, 3].map((k) => ({ sid: sidM(k), acct: 'acc-new', pool: 'pool-1', ts: T + 10e3 })); write(u.attribFile, old);
    const P = fs.promises, st0 = P.stat, warn0 = console.warn, lines = []; let go = null, held = null, cost, stands; const gate = new Promise((r) => { go = r; });
    P.stat = async function (p, ...a) { if (!held && String(p).startsWith(root) && String(p).endsWith('.jsonl')) { held = p; await gate; } return st0.call(P, p, ...a); };
    console.warn = (...a) => { lines.push(a.join(' ')); };
    const alive = setInterval(() => { }, 1000);   // the waits' timers hold no process
    try {
      u.scan(true);
      for (const end = Date.now() + 10000; !(held && lines.some((l) => /walk-waits/.test(l))) && Date.now() < end;) await new Promise((r) => setTimeout(r, 5));
      if (rewritten) { fs.writeFileSync(u.attribFile, old + after.map((e) => J(e) + '\n').join('')); u._attribQueue().changed(); } else for (const e of after) u.recordAttribution(e);
      for (const k of [2, 3]) fs.appendFileSync(file(k), recM(k, 2, T + 20e3));
      cost = await u.eventForRid('req_mv1_1');
      stands = await Promise.race([u.scanSettled().then(() => false), new Promise((r) => setTimeout(() => r(true), 40))]);
      go(); await u.scanSettled();
    } finally { go(); clearInterval(alive); P.stat = st0; console.warn = warn0; }
    const l = u._loadEvents(), rows = l && l.events || l || [], by = Object.fromEntries(rows.map((e) => [e.rid.slice(6), `${e.acct}/${e.pool || '-'}`])), found = !!(await u.eventForRid('req_mv1_1'));
    await u._attribQueue().whenWritten(); u.flushCursors(); fs.rmSync(root, { recursive: true, force: true });
    return { first: held === file(1), by, waits: lines.filter((x) => /walk-waits/.test(x)), cost, stands, found };
  };
  const want = J({ '1_1': 'acc-old/-', '2_1': 'acc-old/-', '2_2': 'acc-new/pool-1', '3_2': 'acc-new/pool-1' }), inOrder = (o) => J(Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : 1))));
  const m1 = await moved(LedgerOf, false), m2 = await moved(LedgerOf, true);
  ok(m1.first && inOrder(m1.by) === want, 'r15941 a conversation moved while one stat stands: its requests after the move are the new account\'s, a conversation with no entry before gets its account and pool', m1);
  ok(m2.first && inOrder(m2.by) === want, 'r15941 the log of the moves rewritten while one stat stands: the lines read after it are booked by the log as it is', m2);
  ok(m1.waits.length === 1 && /\((?:list|tree|stat)\)/.test(m1.waits[0]) && m1.waits[0].includes('the conversations\' folders'), 'r15941 the walk\'s wait for the conversations\' own disk is said once, by the call it waits for', m1.waits);
  ok(m1.stands === true && !m1.cost && m1.found, 'r15941 one message\'s cost asked while the walk stands answers past its bound («not there yet»), and is found once the walk ended', { stands: m1.stands, cost: m1.cost, found: m1.found });
  const uhSrc = fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8'), M2 = mutantCopies('walkpar-moved', REPO);
  const once = editAnchor(editAnchor(uhSrc, "      this._lastMetaMap = meta; // reused by aggregate() for session-name labels\n", "      this._lastMetaMap = meta; const attribAtStart = this._attribMap();\n", 'src/usage-history.js'), "          const attrib = this._attribMap();\n          const minfo", "          const attrib = attribAtStart;\n          const minfo", 'src/usage-history.js');
  const r = await moved(M2.load('src/usage-history.js', once, 'map-at-the-start').UsageHistory, true);
  // 主开发 r16052 (a): ONE PRESS, ONE BOUND — the popup asks by both ids; behind a walk that does not end the two look-ups together wait what one
  // may (what each asked of the wait is counted, no clock is judged) — RED: the second look-up given a bound of its own
  const press = async (UH) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-walkpar-press-')), u = new UH({ dataDir: path.join(root, 'data'), homeDir: root }), asked = [], ASK = 60, settled = u.scanSettled, handlers = {};
    u.askWalkMs = ASK; u.scan = () => ({ skipped: true }); u._scanPromise = new Promise(() => { }); u.scanSettled = function (ms) { asked.push(ms); return settled.call(this, ms); };
    const app = new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } });
    require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app, rootDir: REPO, engine: {}, serverSetting: () => undefined, getUsageHistory: () => u,
      getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
    const alive = setInterval(() => { }, 1000); let said = null;
    try { await handlers['GET /api/usage-stats/rid-info']({ query: { rid: 'req_none', mid: 'msg_none' } }, { json: (b) => { said = b; }, status() { return this; } }); } finally { clearInterval(alive); }
    fs.rmSync(root, { recursive: true, force: true });
    return { said: J(said), waits: asked.length, all: asked.reduce((n, ms) => n + ms, 0), ASK };
  };
  const p1 = await press(LedgerOf), p2 = await press(M2.load('src/usage-history.js', editAnchor(uhSrc, 'this.eventForMid(mid, until);', 'this.eventForMid(mid);', 'src/usage-history.js'), 'a-bound-each').UsageHistory);
  ok(p1.said === J({ found: false }) && p1.waits >= 1 && p1.all <= p1.ASK + 5, `r16052 one message asked by both its ids behind a walk that does not end: both look-ups together wait one bound (${Math.round(p1.all)} of ${p1.ASK} ms), then «not there yet»`, p1);
  ok(p2.said === J({ found: false }) && p2.waits === 2 && p2.all > p2.ASK + 5, `RED (a bound for each look-up): ${Math.round(p2.all)} ms asked for one press`, p2);
  ok(r.first && r.by['2_2'] === 'acc-old/-' && r.by['3_2'] === 'null/-', `RED (the map taken once before the walk): the moved conversation's request stays on ${r.by['2_2']}, the new one's on ${r.by['3_2']}`, r);
}

// row B-54e3 (主开发 r9237 (b)): THE MIRROR's COPY OF THE LINE BOUND — the shipped scanner requires nothing of the tree, so it carries the
// number as a literal; it is pinned EQUAL to the leaf's (src/line-bound.js), and the pin is RED for a copy with another number
{
  const LEAF = require(path.join(REPO, 'src/line-bound.js')).LINE_BOUND;
  const SCAN_SRC = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-usage-scan'), 'utf8');
  // the literal's value, read as written (a product of integers — never evaluated as code)
  const mirrorBound = (text) => {
    const m = /\nconst LINE_BOUND = ([0-9 *]+);/.exec(text);
    if (!m || text.split('\nconst LINE_BOUND = ').length !== 2) return null;
    return m[1].split('*').map((x) => Number(x.trim())).reduce((a, b) => a * b, 1);
  };
  const red = SCAN_SRC.replace(/\nconst LINE_BOUND = ([0-9 *]+);/, '\nconst LINE_BOUND = 32 * 1024 * 1024;');
  ok(mirrorBound(SCAN_SRC) === LEAF && /src\/line-bound\.js/.test(SCAN_SRC.split('\nconst LINE_BOUND = ')[0].slice(-600)) && red !== SCAN_SRC && mirrorBound(red) !== LEAF,
    `B-54e3: the shipped scanner's LINE_BOUND (${mirrorBound(SCAN_SRC)}) equals the leaf's (${LEAF}), its comment naming the leaf — RED (a copy with another number): ${mirrorBound(red)} is refused`);
}

fs.rmSync(home, { recursive: true, force: true });
fs.rmSync(dataDir, { recursive: true, force: true });
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
