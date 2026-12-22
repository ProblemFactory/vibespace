#!/usr/bin/env node
// Incident-capture contract smoke (2.238.0): POST /api/incident writes a
// bundle with client rings + server state, append attaches a follow-up,
// /api/incidents lists, and pruning keeps the newest 30.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, stillPresser, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K6): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-incident'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = await freePort(), CDP_PORT = await freePort(), wt = scratch('incident-smoke'); // per-process (scripts/scratch.mjs)
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? ' — ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// NO_AUTO_UPDATE is dropped so the boot takes the path every scratch server takes
const { NO_AUTO_UPDATE: _nau, ...bootEnv } = process.env;
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(bootEnv), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let bootLog = '';
srv.stdout.on('data', (d) => { bootLog += d; }); srv.stderr.on('data', (d) => { bootLog += d; });
process.on('exit', () => { endsOf([wt]); try { srv.kill('SIGKILL'); } catch {}; try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {} });
const bootStart = Date.now();
let up = false;
for (let i = 0; i < 240 && !up; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); up = true; } catch { await sleep(250); } }
if (!up) { console.error(`  ✗ the scratch server never answered /api/home in 60 s — its boot log:\n${bootLog.slice(-3000)}`); process.exit(1); }
// 2026-09-24 (the 2.369.163 heavy RED): every scratch server ran the boot
// auto-update's `git pull` — a network fetch into the SHARED .git before
// listen, 2.5-15 s — and this suite's old 10 s window fell through to
// ECONNREFUSED. Since 2.369.397 (lane hub-sync-holds rank 12a) NO boot pulls — a throwaway root or not.
check('the boot runs no update — no `git pull` into the shared .git before listen (no boot pulls since 2.369.397)',
  !/git pull|pull --ff-only|\[auto-update\]/.test(bootLog), bootLog.split('\n').filter((l) => /auto-update|git pull/.test(l)).join(' | ') || '(no update line)');
console.log(`    (scratch server up in ${Date.now() - bootStart} ms)`);

const post = async (url, body) => (await fetch(`http://127.0.0.1:${PORT}${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
const r = await post('/api/incident', { note: 'test note 现场', version: '0.0.0', rings: { action: [{ t: 1, k: 'ptr', el: 'div#x' }], ws: [], console: [{ t: 1, l: 'error', m: 'boom' }] }, snapshot: { windows: [], sessions: [] } });
check('capture returns an inc- id', verdictOf(/^inc-[a-z0-9-]+$/.test(r.id || '')), JSON.stringify(r));
const bundle = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'incidents', r.id, 'bundle.json'), 'utf8'));
check('bundle holds note + client rings', bundle.note === 'test note 现场' && bundle.client.rings.action[0].el === 'div#x');
check('bundle holds server state (sessions + console ring + uptime)', gateOf(Array.isArray(bundle.server.sessions)) && gateOf(Array.isArray(bundle.server.console)) && bundle.server.uptimeS >= 0);
// B-ae8c (主开发 r15041): the journal's line of a capture says its id and the note's SIZE — the person's words stay in the bundle alone (the
// ring copies every console line into each later bundle). The line itself is asked for, so a line that never came is no pass; the
// release's line is this leg's red in scripts/test-journal-names.mjs (r15041), counted as a person's own sentence
for (let i = 0; i < 100 && !bootLog.includes(`[incident] captured ${r.id}`); i++) await sleep(50);
const capLine = (bootLog.split('\n').find((l) => l.includes(`[incident] captured ${r.id}`)) || '').trim();
check('the journal\'s capture line says the id and the note\'s size', capLine.endsWith(`[incident] captured ${r.id} (a note of ${'test note 现场'.length} characters)`), capLine || '(no such line)');
check('no line of the server\'s journal holds the note\'s words — the bundle does', capLine !== '' && !bootLog.includes('test note') && !bootLog.includes('现场') && bundle.note.includes('test note'), bootLog.split('\n').filter((l) => l.includes('test note')).join(' | '));
const a = await post(`/api/incident/${r.id}/append`, { rings: { action: [] }, snapshot: {} });
check('follow-up append ok', a.ok === true && verdictOf(fs.existsSync(path.join(wt, 'data', 'incidents', r.id, 'followup.json'))));
const bad = await post('/api/incident/inc-../../etc/append', {});
check('append rejects a traversal id', bad.error != null);
// prune: fabricate 35 old incidents → capture → ≤30 remain
for (let i = 0; i < 35; i++) {
  const d = path.join(wt, 'data', 'incidents', `inc-0aaa${String(i).padStart(2, '0')}-test`);
  fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'bundle.json'), '{"id":"x","at":"","note":""}');
}
await post('/api/incident', { note: 'prune trigger', rings: {}, snapshot: {} });
const left = fs.readdirSync(path.join(wt, 'data', 'incidents')).filter((d) => d.startsWith('inc-'));
check(`prune keeps ≤30 (${left.length})`, left.length <= 30);
const list = await (await fetch(`http://127.0.0.1:${PORT}/api/incidents`)).json();
check('list returns newest incidents with notes', gateOf(Array.isArray(list.incidents)) && list.incidents.length > 0 && 'note' in list.incidents[0]);

// ── FREEZE THE SCENE (2.239.0): the volatile facts a user's own
// troubleshooting would destroy must be copied out, asynchronously, and the
// pending marker must clear when the freeze completes.
const dir = path.join(wt, 'data', 'incidents', r.id);
// plant a session meta + a fake transcript so the freeze has something to grab
const metaDir = path.join(wt, 'data', 'session-meta');
fs.mkdirSync(metaDir, { recursive: true });
fs.writeFileSync(path.join(metaDir, 'cw-99-test.json'), JSON.stringify({ sessionId: 'sess-99-test', name: 'frozen probe' }));
// inc-mudv05ja-n5rv: session-meta carries taskRecords since 2.369.140 — a meta of a
// session with workflows is ~100 KB and the 64 KiB byte cap froze it UNPARSEABLE.
// SYNTHETIC shapes only: 40 task records of ~2.4 KB (≈100 KB) and a 3 MB one.
const taskRec = (i, pad) => ({ type: 'system', subtype: 'task_progress', task_id: `t${i}`, description: `synthetic step ${i}`, pad: 'x'.repeat(pad) });
const midMeta = { sessionId: 'sess-98-wf', name: 'workflow meta', taskRecords: Array.from({ length: 40 }, (_, i) => taskRec(i, 2400)) };
fs.writeFileSync(path.join(metaDir, 'cw-98-wf.json'), JSON.stringify(midMeta));
const bigMeta = { sessionId: 'sess-97-wf', name: 'huge workflow meta', taskRecords: Array.from({ length: 1200 }, (_, i) => taskRec(i, 2500)) };
fs.writeFileSync(path.join(metaDir, 'cw-97-wf.json'), JSON.stringify(bigMeta));
const midBytes = fs.statSync(path.join(metaDir, 'cw-98-wf.json')).size, bigBytes = fs.statSync(path.join(metaDir, 'cw-97-wf.json')).size;
const CID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const cacheDir = path.join(wt, 'data', 'remote-jsonl', 'host-test');
fs.mkdirSync(cacheDir, { recursive: true });
fs.writeFileSync(path.join(cacheDir, CID + '.jsonl'), '{"type":"user","uuid":"u1"}\n{"type":"assistant","uuid":"u2"}\n');
const r2 = await post('/api/incident', { note: 'freeze test', rings: {}, snapshot: { sessions: [{ id: CID, host: 'host-test' }] } });
const dir2 = path.join(wt, 'data', 'incidents', r2.id);
check('pending marker written immediately', verdictOf(fs.existsSync(path.join(dir2, 'env.json.pending'))) || verdictOf(fs.existsSync(path.join(dir2, 'env.json'))));
for (let i = 0; i < 60 && !fs.existsSync(path.join(dir2, 'env.json')); i++) await sleep(500);
check('env.json produced by the async freeze', verdictOf(fs.existsSync(path.join(dir2, 'env.json'))));
const env = JSON.parse(fs.readFileSync(path.join(dir2, 'env.json'), 'utf8'));
check('process table captured (the kill-erases-it evidence)', gateOf(Array.isArray(env.local.processes)) && env.local.processes.length > 0);
check('session metas frozen as real copies', gateOf(fs.existsSync(path.join(dir2, 'frozen', 'session-meta', 'cw-99-test.json')))
  && JSON.parse(fs.readFileSync(path.join(dir2, 'frozen', 'session-meta', 'cw-99-test.json'), 'utf8')).name === 'frozen probe');
{
  const readFrozen = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dir2, 'frozen', 'session-meta', f), 'utf8')); } catch (e) { return { __parseError: e.message }; } };
  const mid = readFrozen('cw-98-wf.json');
  check(`a ${Math.round(midBytes / 1024)} KB meta with 40 taskRecords freezes WHOLE and parseable (inc-mudv05ja-n5rv)`, midBytes > 64 * 1024 && mid.name === 'workflow meta' && mid.taskRecords?.length === 40 && !mid._frozenTrimmed, JSON.stringify(mid).slice(0, 200));
  const big = readFrozen('cw-97-wf.json');
  const bigSize = (() => { try { return fs.statSync(path.join(dir2, 'frozen', 'session-meta', 'cw-97-wf.json')).size; } catch { return -1; } })();
  check(`a ${(bigBytes / 1048576).toFixed(1)} MB meta freezes to VALID JSON ≤ 2 MiB, trimmed as data with a marker naming the field and the original size`,
    bigBytes > 2 * 1048576 && big.name === 'huge workflow meta' && bigSize > 0 && bigSize <= 2 * 1048576
    && big._frozenTrimmed?.originalBytes === bigBytes && big._frozenTrimmed.dropped?.[0]?.field === 'taskRecords'
    && big._frozenTrimmed.dropped[0].from === 1200 && big.taskRecords.length === big._frozenTrimmed.dropped[0].kept && big.taskRecords.length > 0
    && big.taskRecords[big.taskRecords.length - 1].task_id === 't1199', JSON.stringify(big._frozenTrimmed || big).slice(0, 300));
}
const tr = env.local.transcripts?.[CID];
check('transcript fingerprinted (sha256 + size) for the referenced conversation', gateOf(Array.isArray(tr)) && tr.length > 0 && verdictOf(/^[0-9a-f]{64}$/.test(tr[0].sha256 || '')), JSON.stringify(tr));
check('transcript tail frozen to disk', verdictOf(fs.readdirSync(path.join(dir2, 'frozen', 'transcripts')).some((f) => f.startsWith(CID))));
check('targets include the referenced host', verdictOf((env.targets?.hostIds || []).includes('host-test')));
// TERMINAL TAILS + DESKTOP SCENE (2.369.118, userW's two reports arrived with the
// wrapper sidecar only and nothing about the picture server): the last 64 KB of a
// terminal-mode session's raw PTY buffer the reporter had open is frozen; the
// server section carries the desktop singleton / apps / bridge counters.
const bufDir = path.join(wt, 'data', 'session-buffers');
fs.mkdirSync(bufDir, { recursive: true });
fs.writeFileSync(path.join(bufDir, 'sess-77-term'), Buffer.concat([Buffer.alloc(100 * 1024, 0x41), Buffer.from('\\x1b[2J LOGIN URL https://example.invalid/oauth?code=abc TAIL-MARK')]));
const rT = await post('/api/incident', { note: 'terminal tail', rings: {}, snapshot: { windows: [{ id: 'w1', type: 'terminal', spec: { action: 'attachSession', backendSessionId: 'sess-77-term', hostId: null } }, { id: 'w2', type: 'terminal', spec: { backendSessionId: '../../etc/passwd' } }] } });
const dirT = path.join(wt, 'data', 'incidents', rT.id);
for (let i = 0; i < 60 && !fs.existsSync(path.join(dirT, 'env.json')); i++) await sleep(500);
const envT = JSON.parse(fs.readFileSync(path.join(dirT, 'env.json'), 'utf8'));
const tailFile = path.join(dirT, 'frozen', 'buffers', 'sess-77-term.tail');
check('the reporter\'s open terminal is a freeze target', verdictOf((envT.targets?.terminalIds || []).includes('sess-77-term')), envT.targets);
check('its raw buffer TAIL is frozen (last 64 KB, truncatedFrom recorded)', gateOf(fs.existsSync(tailFile)) && fs.statSync(tailFile).size === 64 * 1024 && gateOf(fs.readFileSync(tailFile, 'latin1').endsWith('TAIL-MARK')) && envT.local.terminalTails?.['sess-77-term']?.bytes === 64 * 1024 && envT.local.terminalTails['sess-77-term'].truncatedFrom > 64 * 1024, envT.local.terminalTails);
check('a traversal-shaped session id is never a target', !(envT.targets?.terminalIds || []).some((x) => x.includes('..')) && !fs.existsSync(path.join(dirT, 'frozen', 'buffers', 'passwd.tail')));
const bundleT = JSON.parse(fs.readFileSync(path.join(dirT, 'bundle.json'), 'utf8'));
check('the server section carries the desktop scene (singleton + apps + bridge stats)', gateOf(bundleT.server.desktop) && typeof bundleT.server.desktop === 'object' && 'singleton' in bundleT.server.desktop && gateOf(Array.isArray(bundleT.server.desktop.apps)) && typeof bundleT.server.desktop.streams === 'object', bundleT.server.desktop);
// the meta a later kill would clobber: prove the frozen copy is independent
fs.writeFileSync(path.join(metaDir, 'cw-99-test.json'), JSON.stringify({ sessionId: null, name: 'CLOBBERED' }));
check('frozen copy survives the original being clobbered',
  JSON.parse(fs.readFileSync(path.join(dir2, 'frozen', 'session-meta', 'cw-99-test.json'), 'utf8')).name === 'frozen probe');
check('pending marker cleared after freeze', !fs.existsSync(path.join(dir2, 'env.json.pending')));

// ── B-8ebb (last row): the freeze reaches CODEX rollouts too — through the
// harness registry's store.locate (never a codex ternary in incident.js).
// A codex thread id referenced by the report, its rollout in the remote-jsonl
// cache (the local ~/.codex tree is the real user's — untouched), must land in
// env.local.transcripts with identity + a frozen tail, tagged with its harness.
const TID = '01a07000-0000-7000-8000-0000000000ee';
const cxCache = path.join(wt, 'data', 'remote-jsonl', 'host-test', 'codex');
fs.mkdirSync(cxCache, { recursive: true });
fs.writeFileSync(path.join(cxCache, TID + '.jsonl'), '{"timestamp":"2026-09-05T10:00:00.000Z","ordinal":0,"type":"session_meta","payload":{"id":"' + TID + '","cwd":"/w","cli_version":"0.153.4"}}\n{"timestamp":"2026-09-05T10:00:01.000Z","ordinal":1,"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"frozen codex probe"}]}}\n');
const r3 = await post('/api/incident', { note: 'codex freeze', rings: {}, snapshot: { sessions: [{ id: TID, backend: 'codex', host: 'host-test' }, { id: CID, host: 'host-test' }] } });
const dir3 = path.join(wt, 'data', 'incidents', r3.id);
for (let i = 0; i < 60 && !fs.existsSync(path.join(dir3, 'env.json')); i++) await sleep(500);
const env3 = JSON.parse(fs.readFileSync(path.join(dir3, 'env.json'), 'utf8'));
const cx = env3.local.transcripts?.[TID];
check('codex rollout fingerprinted through the harness store (sha256 + size + harness tag)', gateOf(Array.isArray(cx)) && cx.length === 1 && gateOf(/^[0-9a-f]{64}$/.test(cx[0].sha256 || '')) && cx[0].harness === 'codex' && cx[0].size > 0, JSON.stringify(cx));
check('codex rollout tail frozen to disk (.tail.jsonl named by its cache dir)', verdictOf(fs.readdirSync(path.join(dir3, 'frozen', 'transcripts')).some((f) => f.startsWith(TID) && f.endsWith('.tail.jsonl'))));
check('the frozen codex tail is the real bytes', verdictOf(fs.readFileSync(path.join(dir3, 'frozen', 'transcripts', fs.readdirSync(path.join(dir3, 'frozen', 'transcripts')).find((f) => f.startsWith(TID))), 'utf8').includes('frozen codex probe')));
check('the claude conversation in the same report still freezes exactly once (locate dedups against the scan)', gateOf(Array.isArray(env3.local.transcripts?.[CID])) && env3.local.transcripts[CID].length === 1);
// the remote probe is built from every harness's store.remoteFind — claude's line unchanged, codex's added
const inc = (await import(path.join(repo, 'src', 'incident.js'))).default || (await import('node:module')).createRequire(import.meta.url)(path.join(repo, 'src', 'incident.js'));
// the copier itself (inc-mudv05ja-n5rv): a frozen file is truncated as DATA, never as bytes
{
  const cj = inc.copyJsonWhole;
  const d = scratch('inc-copyjson'); fs.mkdirSync(d, { recursive: true });
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} });
  const src = path.join(d, 'src.json'), dst = path.join(d, 'dst.json');
  fs.writeFileSync(src, JSON.stringify({ a: 1, taskRecords: Array.from({ length: 100 }, (_, i) => ({ i, p: 'y'.repeat(1000) })), small: [1, 2] }));
  const r0 = typeof cj === 'function' ? cj(src, dst, 20 * 1024) : null;
  const o = (() => { try { return JSON.parse(fs.readFileSync(dst, 'utf8')); } catch { return null; } })();
  check('copyJsonWhole: over the ceiling ⇒ valid JSON under it, the largest array keeps its NEWEST records, marker names field/from/kept + original size',
    gateOf(r0) && gateOf(o) && fs.statSync(dst).size <= 20 * 1024 && o.a === 1 && o.small.length === 2 && o._frozenTrimmed?.originalBytes === fs.statSync(src).size
    && o._frozenTrimmed.dropped[0].field === 'taskRecords' && o._frozenTrimmed.dropped[0].from === 100 && o.taskRecords.at(-1).i === 99 && r0.trimmed === true, JSON.stringify(r0));
  fs.writeFileSync(src, '{"not json' + 'z'.repeat(50 * 1024));
  const r1 = typeof cj === 'function' ? cj(src, dst, 20 * 1024) : null;
  const o1 = (() => { try { return JSON.parse(fs.readFileSync(dst, 'utf8')); } catch { return null; } })();
  check('copyJsonWhole: an unparseable file over the ceiling still freezes to VALID JSON (marker + the raw tail as a string)', gateOf(r1) && gateOf(o1) && o1._frozenTrimmed?.unparseable === true && typeof o1.rawTail === 'string' && fs.statSync(dst).size <= 20 * 1024, JSON.stringify(r1));
  fs.writeFileSync(src, '{"x":1}');
  const r2c = typeof cj === 'function' ? cj(src, dst, 20 * 1024) : null;
  check('copyJsonWhole: under the ceiling ⇒ the bytes verbatim', gateOf(r2c) && fs.readFileSync(dst, 'utf8') === '{"x":1}' && !r2c.trimmed);
}
// r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): a frozen copy never holds zeros for bytes it did
// not read — copyTail read SHORT writes NO file and says `short-read` (env.json carries it); copyJsonWhole's raw tail read short is ''
// with its marker (`rawTailUnread`). Placed by a stand-in read on the source's descriptor (10 bytes, then 0). RED: the release's read
{
  const d = scratch('inc-short-read'); fs.mkdirSync(d, { recursive: true });
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} });
  const shortOn = (file, fn) => {
    const ro = fs.openSync, rr = fs.readSync, fds = new Set(); let k = 0;
    fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === file) fds.add(fd); return fd; };
    fs.readSync = function (fd, b, off, len, pos, ...a) { if (fds.has(fd)) { const c = k++ === 0 ? Math.min(10, len) : 0; return c > 0 ? rr.call(this, fd, b, off, c, pos) : 0; } return rr.call(this, fd, b, off, len, pos, ...a); };
    try { return fn(); } finally { fs.openSync = ro; fs.readSync = rr; }
  };
  const src = path.join(d, 'term.buf'), dst = path.join(d, 'term.tail'); fs.writeFileSync(src, 'the screen\'s last lines\n'.repeat(40));
  const tailRun = (M) => { try { fs.rmSync(dst); } catch {} const r = shortOn(src, () => M.copyTail(src, dst, 64 * 1024)); return { r, file: fs.existsSync(dst) ? fs.readFileSync(dst) : null }; };
  const g = tailRun(inc);
  check('r7308 copyTail read short: NO frozen file, said by name (short-read) — never zeros for the screen', !!g.r && g.r.error === 'short-read' && g.file === null, JSON.stringify(g.r));
  const jsrc = path.join(d, 'big.json'), jdst = path.join(d, 'big-frozen.json'); fs.writeFileSync(jsrc, '{"not json' + 'z'.repeat(50 * 1024));
  const gj = (() => { shortOn(jsrc, () => inc.copyJsonWhole(jsrc, jdst, 20 * 1024)); try { return JSON.parse(fs.readFileSync(jdst, 'utf8')); } catch { return null; } })();
  check('r7308 copyJsonWhole\'s raw tail read short: rawTail \'\' and the marker says it (valid JSON still)', !!gj && gj.rawTail === '' && !!(gj._frozenTrimmed && gj._frozenTrimmed.rawTailUnread), JSON.stringify(gj && gj._frozenTrimmed));
  const { mutantCopies } = await import('./mutant-copy.mjs'), { anchored } = await import('./scratch.mjs');
  const ISRC = fs.readFileSync(path.join(repo, 'src', 'incident.js'), 'utf8');
  const NOW_CT = "      let got = 0;\n      while (got < n) { const k = fs.readSync(fd, buf, got, n - got, st.size - n + got); if (!(k > 0)) break; got += k; }\n      if (got < n) return { error: 'short-read', read: got, asked: n };\n";
  const OLD_CT = "      fs.readSync(fd, buf, 0, n, st.size - n);\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
  const Rel = mutantCopies('incident-short-read', repo).load('src/incident.js', anchored(ISRC, NOW_CT, OLD_CT, 'r7308 the release copyTail'), 'release-copytail');
  const rr = tailRun(Rel);
  check('r7308 RED CONTROL (the release\'s copyTail): the frozen copy holds zeros for the screen it did not read', !!rr.file && rr.file.includes(0), JSON.stringify(rr.r));
  // r7522 (4): copyCapped (a transcript's frozen tail) read short writes NO file and says it by name — never a short copy with no mark
  const cdst = path.join(d, 'cap.tail');
  const capRun = (M) => { try { fs.rmSync(cdst); } catch {} const r = shortOn(src, () => M.copyCapped(src, cdst, 64 * 1024)); return { r, file: fs.existsSync(cdst) ? fs.readFileSync(cdst) : null }; };
  const gc = capRun(inc);
  check('r7522 (4) copyCapped read short: NO file, said by name (short-read) — the bundle tells a short copy from a whole one', !!gc.r && gc.r.error === 'short-read' && gc.file === null, JSON.stringify(gc.r));
  const NOW_CC = "      let n = 0;\n      while (n < buf.length) { const k = fs.readSync(fd, buf, n, buf.length - n, start + n); if (!(k > 0)) break; n += k; }\n      if (n < buf.length) return { error: 'short-read', read: n, asked: buf.length };\n      fs.writeFileSync(dest, buf);\n";
  const OLD_CC = "      const n = fs.readSync(fd, buf, 0, buf.length, start);\n      fs.writeFileSync(dest, buf.subarray(0, n));\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
  const RelC = mutantCopies('incident-capped-short', repo).load('src/incident.js', anchored(ISRC, NOW_CC, OLD_CC, 'r7522 the release copyCapped'), 'release-capped');
  const rc = capRun(RelC);
  check('r7522 RED CONTROL (the release\'s copyCapped): a SHORT copy written with no mark (' + (rc.file && rc.file.length) + ' bytes, its answer ' + JSON.stringify(rc.r) + ')', !!rc.file && rc.file.length === 10 && !rc.r.error, JSON.stringify(rc.r));
}
const probe = inc.buildRemoteTranscriptProbe([CID, TID]);
check('remote probe: claude find line = the pre-B-8ebb expression', verdictOf(probe.includes(`find "$HOME"/.claude/projects -maxdepth 2 -name "${CID}.jsonl" 2>/dev/null | head -3); do probe_transcript "$f" "claude"; done`)), probe.slice(0, 300));
check('remote probe: codex rollouts (.jsonl and .jsonl.zst) probed under $HOME/.codex/sessions', gateOf(probe.includes(`rollout-*${TID}.jsonl.zst`)) && gateOf(probe.includes('"$HOME"/.codex/sessions')) && verdictOf(probe.includes('probe_transcript "$f" "codex"')), probe.slice(-400));
check('REMOTE_SCRIPT defines probe_transcript once and embeds the per-harness lines', verdictOf((() => { const s = inc.REMOTE_SCRIPT([CID]); return s.includes('probe_transcript() {') && s.includes('probe_transcript "$f" "claude"') && !s.includes('$HOME/.claude/projects -maxdepth 2 -name "$cid.jsonl"'); })()));
// dc-twins M4: a harness is captured by its declared `store.scene` row — a FAKE harness added through ONE registration
// line shows up in the remote script (process word, locks, listing, --version) and in the local process filter; the
// script names no harness of its own
{
  const reg = (await import('node:module')).createRequire(import.meta.url)(path.join(repo, 'src', 'harnesses', 'index.js'));
  const base = reg.get('shell');
  reg.register({ ...base, id: 'acme-cli', store: { scene: { process: 'acme-cli', locks: '.acme/locks', listings: [['acme threads', '.acme/threads', 7]], version: 'acme-cli' } } });
  try {
    const s = inc.REMOTE_SCRIPT([CID]);
    check('scene rows: a fake harness (one register() line) is in the remote scene — ps words, its locks, its listing, its --version', gateOf(/grep -E "[^"]*\bacme-cli\b/.test(s)) && gateOf(s.includes('echo "== acme-cli locks"\nfor f in $HOME/.acme/locks/*.json')) && gateOf(s.includes('echo "== acme threads"; ls $HOME/.acme/threads 2>/dev/null | head -7')) && verdictOf(s.includes('(acme-cli --version 2>/dev/null || echo "acme-cli: not on PATH")')));
  } finally { reg.unregister('acme-cli'); }
  // (the scene rows' source pin of src/incident.js: MOVED to the fast scripts/test-incident-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)
}
// (the no-backend-branch pin of src/incident.js: MOVED to the fast scripts/test-incident-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)

// ── 2.239.1: the dialog must actually render its submit button (the boss's
// "怎么提交" screenshot — shell.footer was undefined, appendChild threw, no
// button). Drive the REAL dialog in headless chrome and click through it.
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (CHROME) {
  const { spawn: sp } = await import('node:child_process');
  const { createRequire } = await import('node:module');
  const WebSocket = createRequire(import.meta.url)('ws');
  const chrome = sp(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', `--user-data-dir=${scratch('inc-chrome')}`, 'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch {}; try { fs.rmSync(scratch('inc-chrome'), { recursive: true, force: true }); } catch {} });
  let target = null;
  target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250 }); // B-fcae: the one waiter (a miss always waits)
  const cws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => cws.on('open', r));
  let seq = 0; const pend = new Map();
  cws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cws.send(JSON.stringify({ id, method, params })); });
  const evaljs = async (expr) => {
    const rr = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (rr.result?.exceptionDetails) throw new Error(JSON.stringify(rr.result.exceptionDetails).slice(0, 300));
    return rr.result?.result?.value;
  };
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  for (let i = 0; i < 60; i++) { if (await evaljs('!!(window.app && window.app.captureIncident)').catch(() => false)) break; await sleep(400); }
  // ── lane window-close-stall: THE PAGE NEVER ASKS FOR A FRAME IT DOES NOT PAINT (the owner's own recording: the compositor-stall
  // watch's rAF loop asked one at every vsync — ≈ 190 ms of main thread a second at 98 Hz with nobody acting). The REAL page, 5 s
  // with nothing moving and nobody acting: every requestAnimationFrame counted (the watch's one probe a second + whatever else
  // asks) ≤ 8; the long-animation-frame observer is what the watch reads. RED on 5c77612ef (one a vsync).
  const idleRaf = await evaljs(`(async () => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); await new Promise((r) => setTimeout(r, 1500)); let n = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (cb) { n++; return raf.call(window, cb); }; await new Promise((r) => setTimeout(r, 5000)); window.requestAnimationFrame = raf; return { n, loaf: typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('long-animation-frame') }; })()`).catch((e) => ({ error: String(e.message || e) }));
  check(`frames: 5 s with nobody acting asks for ${idleRaf && idleRaf.n} frames (≤ 8: the stall watch's one probe a second — no per-vsync loop; the long-animation-frame observer present)`, !!idleRaf && idleRaf.n <= 8 && idleRaf.loaf === true, JSON.stringify(idleRaf));
  // ── lane window-close-stall: THE RECORDER TELLS AFTER A DOC WINDOW OPENED. The owner's 14 newest «renderer freeze» bundles
  // all had snapshot.longTasks EMPTY: the lazy doc editor bundle (public/doc-editor.js) evaluates a SECOND copy of
  // telemetry-client.js whose installers never run, and it re-pointed every window.__vs* ring accessor at its own empty rings.
  // A REAL Doc window is opened (the bundle imported and mounted), then a REAL click and key (CDP Input — the window-capture
  // stamps): the accessors are still the first copy's and the rings hold the click and the key; the bundle below carries them.
  // RED on e74fabc6b (the accessors re-pointed, the inputs ring empty).
  const DOC = path.join(wt, 'rings-note.md');
  fs.writeFileSync(DOC, '# Rings\n\nA doc window opened before the capture.\n');
  const before = await evaljs(`(() => { window.__ringRefs = ['__vsInputs', '__vsLongTasks', '__vsFrameGaps', '__vsTickLags', '__vsFetchTimings', '__vsScreenEvents'].map((k) => [k, window[k]]); return window.__ringRefs.filter(([, f]) => typeof f === 'function').length; })()`);
  await evaljs(`(() => { window.app.openDoc({ host: '', path: ${JSON.stringify(DOC)} }); return true; })()`);
  let mounted = null;
  for (let i = 0; i < 80; i++) {
    mounted = await evaljs(`(() => { const r = [...document.querySelectorAll('.doc-window')]; const loaded = performance.getEntriesByType('resource').some((e) => String(e.name).includes('/doc-editor.js')); return { loaded, mounted: r.some((x) => x.firstElementChild || !/Loading/.test(x.textContent)) }; })()`).catch(() => null);
    if (mounted && mounted.loaded && mounted.mounted) break;
    await sleep(250);
  }
  check('rings: a REAL Doc window opened — public/doc-editor.js imported and its editor mounted', !!(mounted && mounted.loaded && mounted.mounted), JSON.stringify(mounted));
  const t0 = await evaljs('Date.now()');
  // the click through THE still door (scripts/scratch.mjs stillPresser): the Doc window's title, still and on top
  const bar = await stillPresser({ evalJs: evaljs, cdp })(`JS:([...document.querySelectorAll('.window')].find((x) => x.querySelector('.doc-window')) || document.body).querySelector('.window-title')`);
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
  await sleep(200);
  const rings = await evaljs(`(() => ({ same: window.__ringRefs.filter(([k, f]) => window[k] !== f).map(([k]) => k), inputs: (window.__vsInputs ? window.__vsInputs() : []).filter((t) => t >= ${t0} - 5).length }))()`);
  check('rings: every window.__vs* ring accessor is still the first copy\'s after the Doc window (the doc editor\'s copy re-points none)', before === 6 && gateOf(rings) && rings.same.length === 0, JSON.stringify({ before, rings }));
  check('rings: the REAL click and key after the Doc window are in the inputs ring', !!bar && gateOf(rings) && rings.inputs >= 2, JSON.stringify({ bar, rings }));
  const ui = await evaljs(`(async () => {
    window.app.captureIncident();
    await new Promise((r) => setTimeout(r, 300));
    // scope to the NEWEST overlay — a fresh instance also shows the
    // onboarding dialog, and document-order querySelector grabs that one
    // lane dialog-yield: the capture dialog is a FORM window on the desktop (.dialog-form), never an overlay — and the static
    // #dialog-overlay (hidden) holds textareas of its own: the dialog is the one whose actions carry the Capture button
    const ovs = [...document.querySelectorAll('.dialog-overlay:not(.hidden), .dialog-form')].filter((o) => o.querySelector('.dialog-actions .btn-create'));
    const ov = ovs[ovs.length - 1];
    const btn = ov?.querySelector('.dialog-actions .btn-create');
    const ta = ov?.querySelector('.dialog-body textarea');
    if (!btn || !ta) return { ok: false, btn: !!btn, ta: !!ta };
    ta.value = 'ui e2e note';
    btn.click();
    // A BOUNDED POLL, 30 s (2026-09-16): the capture freezes transcripts and
    // fingerprints them server-side, and under the heavy tier's parallel lanes
    // that took longer than the 10 s this leg used to allow — the tier paid a
    // retry for a render the box's load made late (the 2b49b4a7 class). The
    // assertion is unchanged; only WHEN the leg looks is bounded differently.
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const idEl = ov?.querySelector('.dialog-body .mono');
      if (idEl && /^inc-/.test(idEl.textContent.trim())) return { ok: true, id: idEl.textContent.trim() };
    }
    // say what the overlay we CLICKED shows, not the first dialog in the document
    return { ok: false, stuck: ov?.querySelector('.dialog-body')?.textContent?.slice(0, 120) };
  })()`);
  check('dialog renders the Capture button AND click-through yields an inc- id', ui?.ok === true, JSON.stringify(ui));
  if (ui?.ok) {
    const b2 = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'incidents', ui.id, 'bundle.json'), 'utf8'));
    check('UI-driven capture wrote the note from the textarea', b2.note === 'ui e2e note');
    const inputs = b2.client?.snapshot?.inputs;
    check('rings: the bundle captured after the Doc window carries the click and the key (snapshot.inputs)', gateOf(Array.isArray(inputs)) && inputs.filter((x) => x >= t0 - 5).length >= 2, JSON.stringify(inputs));
  }
  cws.close();
} else console.log('  (chrome absent — dialog render check skipped)');

{ // B-1279 / B-442c (主开发 r12768, slice K6): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt]), again = endsOf([wt]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing${again.length ? ' (' + JSON.stringify({ first, again }) + ')' : ''}`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
