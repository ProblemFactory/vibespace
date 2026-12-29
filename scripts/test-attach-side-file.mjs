#!/usr/bin/env node
// test-attach-side-file.mjs — A PERSON's ATTACH READS NOTHING OF THE DATA FOLDER ON THE LOOP (lane hub-loop-stalls, 主开发 r6050 / r6052;
// the find of r6018's placement: test-codex-attach-off-loop P1's new blocking half saw ONE synchronous file call inside an attach's
// chat status — the conversation's side file data/session-buffers/<id>.json, read by wrapperMeta() with readFileSync). The witness
// throughout is the tree's own: src/server/loop-blame.js's wrapper of every synchronous fs call of this main thread (its one hook).
//   ① THE ATTACH's STATUS (its goal recovery wrapperMeta?.(), its isStreaming, its chatStatus()) after the door (src/attach-read.js
//      readOffLoop) answers from the side file read OFF the loop — codex (P1's road): ZERO synchronous file calls; claude and acp: no
//      synchronous read of the side file. RED: the release's door (this tree's text less the side file's read): ONE, the side file.
//   ② THE READ PLACED SLOW (a FIFO side file whose writer comes SLOW_MS later — the network drive's stand-in, no load): the attach
//      answers, the loop turns meanwhile (a 5 ms timer's ticks counted). RED: the release under the same placed read — its status
//      holds the loop the whole time (the harm, measured and printed).
//   ③ THE BOUND: a side file that does not come within the door's bound — the attach answers as with a missing one (never a hold,
//      never a throw, no synchronous read); the late read lands for the next ask.
//   ④ (c) the streaming backstop's sidecar facts (src/server/wrapper-files.js readSidecarFacts): off the loop, the same pair the
//      synchronous resolver gives (a fake /proc too); the attach reads them in its PENDING window (the wiring).
//      Asked by clocks as well, so ONE LOOK OUT A CONVERSATION and four late at the most (主开发 r18912): the bound ends the wait, never the call.
//   ⑤ (d) the list's sign-in root (routes/sessions.js _sweepOnce) by fs.promises (the wiring).
//   ⑥ (e) the side file HELD IN MEMORY (src/server/side-facts.js) for the synchronous usage readers: none at the first ask, never a
//      disk read in the ask, the read lands for the next; the cap; the stream wall's bounds kept; the wiring. RED: the release's reader
//      (stream-wall.js readWrapperSidecar, kept for its own suite): two synchronous calls in the ask.
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // a control's edit fails by name when its anchor moves
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 1500) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-attach-side-'));
const BUF = path.join(TMP, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true });

// THE WITNESS: the tree's own wrapper of every synchronous fs call of this thread, installed before the product loads
const LB = require(path.join(REPO, 'src/server/loop-blame.js'));
LB.install({ root: REPO });
let inWin = null;
LB.setHook({ before() {}, after(fn, args, ms) { if (inWin) inWin.push({ fn, file: String(LB.pathOf(args[0]) || '?'), ms }); } });
const syncIn = (f) => { const calls = []; inWin = calls; let r; try { r = f(); } finally { inWin = null; } return { r, calls }; };
const syncAcross = async (f) => { const calls = []; inWin = calls; let r; try { r = await f(); } finally { inWin = null; } return { r, calls }; };
const words = (calls) => (calls.length ? calls.map((c) => `${c.fn} ${path.basename(c.file)}`).join(', ') : 'none');
const sideOf = (calls, id) => calls.filter((c) => path.basename(c.file) === id + '.json');

// a small codex rollout in this run's scratch HOME (the codex reader's records come off the loop as on P1's road)
const CID = '019a6e00-0000-7000-8000-0000000c51de';
{ const d = path.join(os.homedir(), '.codex', 'sessions', '2026', '11', '29'); fs.mkdirSync(d, { recursive: true });
  const ts = (i) => new Date(Date.UTC(2026, 10, 29) + i * 1000).toISOString();
  fs.writeFileSync(path.join(d, `rollout-2026-11-29T10-00-00-${CID}.jsonl`), [
    { timestamp: ts(0), type: 'session_meta', payload: { id: CID, timestamp: ts(0), cwd: '/srv/stand-in', originator: 'codex_cli_rs', cli_version: '0.153.0' } },
    { timestamp: ts(1), type: 'turn_context', payload: { turn_id: 't1', cwd: '/srv/stand-in', approval_policy: 'never', model: 'gpt-5-codex', effort: 'high' } },
    { timestamp: ts(1), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'one step' }] } },
    { timestamp: ts(2), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'done' }] } },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n'); }

const AR = require(path.join(REPO, 'src/attach-read.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
require(path.join(REPO, 'src/adapters/codex.js'));
const CS = require(path.join(REPO, 'src/codex-session-store.js'));
const AM = require(path.join(REPO, 'src/acp-message-manager.js'));
const WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
const SF = require(path.join(REPO, 'src/server/side-facts.js'));
const SW = require(path.join(REPO, 'src/server/stream-wall.js'));
const META = { mode: 'chat', streaming: true, goal: 'ship the unit', goalStatus: 'active', model: 'gpt-5-codex' };
const putSide = (id, meta = META) => fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify(meta));
const READER = {
  codex: (id) => new CS.CodexSessionMessages({ backend: 'codex', mode: 'chat', backendSessionId: CID, cwd: '/srv/stand-in', buffer: '', name: 'stand-in' }, id, { buffersDir: BUF }),
  claude: (id) => new SS.SessionMessages({ backend: 'claude', mode: 'chat', claudeSessionId: '00000000-0000-4000-8000-0000000000c1', cwd: TMP, name: 'stand-in' }, id, { buffersDir: BUF }),
  acp: (id) => new AM.AcpSessionMessages({ backend: 'gemini', mode: 'chat', buffer: '' }, id, { buffersDir: BUF }),
};
// the attach's status, as ws-handler asks it once the door has read: the goal recovery, the streaming flag, the chat status
const status = (sm) => { const g = sm.wrapperMeta?.() || {}; const s = sm.isStreaming; let st = null, err = null; try { st = sm.chatStatus(); } catch (e) { err = String((e && e.message) || e); } return { goal: g.goal || null, streaming: s, chat: st, err }; };
// THE RELEASE's DOOR: this tree's text less the side file's read (the depth-one clone carries no older blob)
const relDoor = (() => {
  const A = '    if (hasSide) await readSideFile(sm, { boundMs: sideFileMs, label: readKey });\n', src = read('src/attach-read.js');   // B-ae8c: the read's tag held as readKey
  const m = { exports: {} }; vm.compileFunction(anchored(src, A, '', 'release-door'), ['module', 'exports', 'require'], { filename: 'attach-read-release.js' })(m, m.exports, require); return m.exports;
})();
// the loop's own clock: a 5 ms timer — its ticks counted and its worst lateness
let ticks = 0, worst = 0, last = performance.now();
const iv = setInterval(() => { const n = performance.now(); ticks++; worst = Math.max(worst, n - last - 5); last = n; }, 5);
const fifoSide = (id, afterMs, meta = META) => {
  const f = path.join(BUF, id + '.json'); try { fs.rmSync(f, { force: true }); } catch { } cp.execFileSync('mkfifo', [f]);
  const src = path.join(TMP, id + '.src'); fs.writeFileSync(src, JSON.stringify(meta));
  cp.spawn('sh', ['-c', `sleep ${afterMs / 1000}; cat "$0" > "$1"`, src, f], { stdio: 'ignore' }).unref();
};

console.log('— ① THE ATTACH\'s STATUS after the door: the side file in hand');
for (const kind of ['codex', 'claude', 'acp']) {
  const id = `w-${kind}`; putSide(id);
  const sm = READER[kind](id);
  await AR.readOffLoop(sm, { label: id });
  const { r, calls } = syncIn(() => status(sm));
  const side = sideOf(calls, id);
  const strict = kind === 'codex';
  ok(side.length === 0 && (!strict || calls.length === 0) && r.goal === META.goal && r.streaming === true && !r.err,
    `${kind}: the goal recovery, the streaming flag and the chat status answer from the side file read off the loop — ${strict ? `ZERO synchronous file calls (${words(calls)})` : `no synchronous read of the side file (the status's own calls: ${words(calls)})`}; goal «${r.goal}», streaming ${r.streaming}`, { calls, r: { goal: r.goal, streaming: r.streaming } });
}
if (relDoor) { const id = 'w-rel'; putSide(id); const sm = READER.codex(id); await relDoor.readOffLoop(sm, { label: id }); const { calls } = syncIn(() => status(sm));
  ok(sideOf(calls, id).length === 1 && sideOf(calls, id)[0].fn === 'readFileSync', `RED — the release's door: the status reads the side file synchronously on the loop (${words(calls)})`, calls); }

console.log('— ② THE READ PLACED SLOW (a FIFO side file, its writer SLOW_MS later — no load)');
const SLOW_MS = 400;
{ const id = 'w-slow'; fifoSide(id, SLOW_MS); const sm = READER.codex(id);
  const t0 = ticks; worst = 0; last = performance.now();
  const s0 = performance.now(); await AR.readOffLoop(sm, { label: id }); const waited = performance.now() - s0, turned = ticks - t0, gap = Math.round(worst);
  const { r, calls } = syncIn(() => status(sm));
  ok(r.goal === META.goal && calls.length === 0 && turned >= Math.floor(0.5 * SLOW_MS / 5), `the attach waited ${Math.round(waited)} ms for its side file OFF the loop and answered from it (goal «${r.goal}», ${words(calls)} synchronous calls); the loop turned meanwhile — ${turned} ticks of a 5 ms timer (its worst gap ${gap} ms)`, { turned, gap, calls }); }
if (relDoor) { const id = 'w-slow-rel'; const sm = READER.codex(id); await relDoor.readOffLoop(sm, { label: id }); fifoSide(id, SLOW_MS);   // the side file placed slow AFTER the release's door read (it reads none)
  worst = 0; last = performance.now(); const { r } = syncIn(() => status(sm)); await sleep(20); const held = Math.round(worst);
  ok(held >= 0.8 * SLOW_MS && r.goal === META.goal, `RED — the release under the same placed read: its status read the side file ON THE LOOP and held it ${held} ms (the harm: one such hold per conversation, in a row, at every reconnect)`, { held }); }

console.log('— ③ THE BOUND: a side file that does not come in time');
{ const id = 'w-late'; fifoSide(id, 600); const sm = READER.codex(id);
  const warned = []; const cw = console.warn; console.warn = (...x) => warned.push(x.join(' '));
  let threw = null; try { await AR.readOffLoop(sm, { label: id, sideFileMs: 150 }); } catch (e) { threw = e; } finally { console.warn = cw; }
  const { r, calls } = syncIn(() => status(sm));
  ok(!threw && calls.length === 0 && r.goal === null && r.streaming === false && warned.some((w) => /did not come within 150 ms — answered as a missing one/.test(w)),
    `a side file late past the door's bound: the attach answers as with a missing one (goal ${r.goal}, streaming ${r.streaming}), no synchronous call (${words(calls)}), no throw — said: «${(warned.find((w) => /did not come/.test(w)) || '').slice(0, 120)}»`, { threw: threw && String(threw), calls, warned });
  for (let k = 0; k < 100 && !(sm.wrapperMeta() && sm.wrapperMeta().goal); k++) await sleep(20);
  ok(!!sm.wrapperMeta() && sm.wrapperMeta().goal === META.goal, 'the late read lands for the reader\'s next ask (its goal there)', sm.wrapperMeta()); }

console.log('— ④ (c) the streaming backstop\'s sidecar facts, off the loop');
{ const id = 'w-c'; putSide(id); const SOCK = path.join(TMP, 'cw-c.sock');
  const { r, calls } = await syncAcross(() => WF.readSidecarFacts(BUF, id, SOCK));
  ok(r && r.streaming === true && Number.isFinite(r.mtimeMs) && calls.length === 0, `readSidecarFacts: {streaming ${r && r.streaming}, its mtime} with no synchronous call (${words(calls)})`, { r, calls });
  const proc = path.join(TMP, 'proc'), other = path.join(BUF, 'w-other.buf'); fs.mkdirSync(path.join(proc, '4242'), { recursive: true });
  putSide('w-other', { ...META, streaming: false });
  // B-6bb9: a command line is read of a process the kernel calls dtach alone (its short name, its state: no lock of another's memory)
  const madeUp = (root, pid) => { fs.writeFileSync(path.join(root, pid, 'comm'), 'dtach\n'); fs.writeFileSync(path.join(root, pid, 'stat'), `${pid} (dtach) S 1 ${pid} ${pid} 0`); };
  madeUp(proc, '4242');
  fs.writeFileSync(path.join(proc, '4242', 'cmdline'), ['/usr/bin/dtach', '-c', SOCK, '/usr/bin/node', '/x/chat-wrapper.js', other, path.join(BUF, 'w-other.json')].join('\0'));
  const sync = WF.resolveWrapperFiles(BUF, 'w-gone', SOCK, { procDir: proc }), asy = await WF.resolveWrapperFilesAsync(BUF, 'w-gone', SOCK, { procDir: proc });
  const f2 = await WF.readSidecarFacts(BUF, 'w-gone', SOCK, { procDir: proc });
  ok(JSON.stringify(sync) === JSON.stringify(asy) && asy.sidecar === path.join(BUF, 'w-other.json') && f2 && f2.streaming === false, `the off-loop resolver gives the synchronous one's pair — the expected one, and a counter-collision session's other id through a fake /proc (${path.basename(asy.sidecar)})`, { sync, asy, f2 });
  // THE SOCKET IS A WORD (ci358-reds): a stranger whose command line merely CONTAINS the socket path is never its master — the
  // synchronous resolver's control lives in test-harness-contract; its off-loop twin is held to the same answer here
  const proc2 = path.join(TMP, 'proc2'); fs.mkdirSync(path.join(proc2, '5151'), { recursive: true }); madeUp(proc2, '5151');
  fs.writeFileSync(path.join(proc2, '5151', 'cmdline'), ['/usr/bin/dtach', '-c', '/srv/other.sock', '/usr/bin/node', SOCK + '/chat-wrapper.js', path.join(BUF, 'w-stranger.buf')].join('\0'));
  const s2 = WF.resolveWrapperFiles(BUF, 'w-gone2', SOCK, { procDir: proc2 }), a2 = await WF.resolveWrapperFilesAsync(BUF, 'w-gone2', SOCK, { procDir: proc2 });
  ok(JSON.stringify(s2) === JSON.stringify(a2) && a2.sidecar === path.join(BUF, 'w-gone2.json'), 'a stranger whose command line only CONTAINS the socket path is no master — both resolvers answer the expected pair', { s2, a2 });
  // 主开发 r18912: A DATA FOLDER THAT GIVES NO ANSWER, asked again and again by clocks: one look out a conversation, four late at the most, and who asks a late one hears so at once; it answers, and each is read anew
  const asks = async (Mod) => {
    const ids = [1, 2, 3, 4, 5, 6].map((i) => `w-silent-${i}`), out = []; let calls = 0, away = true; ids.forEach((x) => putSide(x));
    const fsp = { ...fs.promises, access: (p) => { calls++; return away ? new Promise((res) => { out.push(res); }) : fs.promises.access(p); } }, ask = (x, boundMs) => Mod.readSidecarFacts(BUF, x, SOCK, { boundMs, procDir: proc, fsp });
    const said = await Promise.all(ids.map((x) => ask(x, 20))), one = calls; for (let k = 0; k < 3; k++) said.push(...await Promise.all(ids.map((x) => ask(x, 20))));
    let quick = null; const long = ask(ids[0], 600000).then((x) => { quick = x === null; }); await Promise.race([long, sleep(300)]);
    const held = calls, soon = quick; away = false; out.forEach((go) => go());
    const now = await Promise.all(ids.map(async (x) => { for (const till = Date.now() + 10000; ;) { const v = await ask(x, 5000); if (v || Date.now() > till) return v; await sleep(5); } }));   // a look that is still late answers null at once: asked until it is home
    return { none: said.every((x) => x === null), one, held, soon, now: now.filter((x) => x && x.streaming === true).length };
  };
  // …and its folder is only slow: four conversations are looked at beside one another, so a reload that attaches many at once has them inside each one's bound
  const beside = async (Mod) => { const out = [], ids = [1, 2, 3, 4, 5, 6].map((i) => `w-slow-${i}`); ids.forEach((x) => putSide(x)); const fsp = { ...fs.promises, access: (p) => new Promise((res) => { out.push(() => res(fs.promises.access(p))); }) };
    const all = Promise.all(ids.map((x) => Mod.readSidecarFacts(BUF, x, SOCK, { boundMs: 60000, procDir: proc, fsp }))); await sleep(5); const at = out.length; let done = false; all.then(() => { done = true; }); while (!done) { out.splice(0).forEach((go) => go()); await sleep(1); } return `${at} at once, ${(await all).filter((x) => x && x.streaming === true).length} read`; };
  const four = await beside(mutantCopies('attach-side-four', REPO).load('src/server/wrapper-files.js', read('src/server/wrapper-files.js'), 'four', { same: true })), two = await beside(mutantCopies('attach-side-two', REPO).load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), '.looks({ out: 4 });', '.looks();', 'two places'), 'two'));
  ok(four === '4 at once, 6 read' && two === '2 at once, 6 read', 'a slow folder, six conversations asked at one moment: four looks out beside one another, and all six are read (RED: the shelf\'s two places of its own)', { four, two });
  const al = await asks(WF), alRed = await asks(mutantCopies('attach-side-one-look', REPO).load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), "const lookSide = require('./browser-env-line.js').looks({ out: 4 });", 'const lookSide = (file, look) => look();', 'one look'), 'one-look'));
  ok(al.none && al.held === 4 && al.soon === true && al.now === 6, `a data folder that gives no answer, six conversations asked by a clock: ${al.held} calls stand there however often it asks, a late one is answered at once, and once the folder answers all six are read`, al);
  ok(alRed.held === 25 && alRed.soon === null, `RED (the bound ends the wait alone): ${alRed.held} calls stand there after five rounds, one more at each ask`, alRed);
  const WS = read('src/ws-handler.js'), a = WS.indexOf('sidecarFacts = await require(\'./server/wrapper-files.js\').readSidecarFacts(BUFFERS_DIR, data.sessionId'), b = WS.indexOf('const left = activeSessions.get(data.sessionId) !== s0');
  ok(a > 0 && b > a && !WS.includes('fs.statSync(wf.sidecar)') && !WS.includes('fs.readFileSync(wf.sidecar') && /session === waitedFor && sidecarFacts\) \{\s*sidecar = \{ streaming: sidecarFacts\.streaming, ageMs: Date\.now\(\) - sidecarFacts\.mtimeMs \};/.test(WS),
    'the wiring: the attach reads the sidecar\'s facts in its PENDING window (before the join) and reconciles from hand — no stat, no read of the sidecar between the join and the verdict'); }

console.log('— ⑤ (d) the list\'s sign-in root');
{ const R = read('src/routes/sessions.js');
  ok(R.includes("root = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf-8')).childPid") && !R.includes("JSON.parse(fs.readFileSync(path.join(BUFFERS_DIR, id + '.json')"), 'the list\'s rebuild (_sweepOnce) reads a sign-in terminal\'s side file with fs.promises, never synchronously'); }

console.log('— ⑥ (e) the side file held in memory for the synchronous usage readers');
{ const F = SF.createSideFacts({ holdMs: 150 }), file = path.join(BUF, 'w-e.json'); putSide('w-e');
  const a1 = syncIn(() => F.held(file));
  await F.load(file);
  const a2 = syncIn(() => F.held(file));
  ok(a1.r === null && a1.calls.length === 0 && a2.r && a2.r.goal === META.goal && a2.calls.length === 0, `held(): the first ask answers none (as an unreadable side file did) and starts the read off the loop; the next has it — no synchronous call in either ask (${words(a1.calls)} / ${words(a2.calls)})`, { a1, a2 });
  putSide('w-e', { ...META, goal: 'the next goal' }); await sleep(200);
  const a3 = F.held(file); for (let k = 0; k < 50 && !(F.held(file) && F.held(file).goal === 'the next goal'); k++) await sleep(10);
  ok(a3 && a3.goal === META.goal && F.held(file).goal === 'the next goal', 'a held copy older than its hold answers once more and is read again off the loop — the next ask has the new one');
  const big = path.join(BUF, 'w-big.json'); fs.writeFileSync(big, JSON.stringify({ pad: 'x'.repeat(SF.CAP + 10) }));
  ok((await F.load(big)) === null, `a side file over ${SF.CAP} bytes is never read (held as none)`);
  const logs = []; const esc = SW.heldWrapperSidecar(BUF, { _webuiId: '../escape' }, { log: (l) => logs.push(l) });
  putSide('w-agy', { agy: { model: 'gemini-3-pro' } }); const h1 = syncIn(() => SW.heldWrapperSidecar(BUF, { _webuiId: 'w-agy' })); await SF.loadSideFile(path.join(BUF, 'w-agy.json')); const h2 = SW.heldWrapperSidecar(BUF, { _webuiId: 'w-agy' });
  ok(esc === null && logs.some((l) => /resolves outside/.test(l)) && h1.calls.length === 0 && h2 && h2.agy.model === 'gemini-3-pro', 'the stream wall\'s held reader keeps its bounds (an id outside the folder refused, said) and asks no synchronous call; the held copy answers once read');
  const r0 = syncIn(() => SW.readWrapperSidecar(BUF, { _webuiId: 'w-agy' }));
  ok(r0.calls.length === 2, `RED — the release's reader (readWrapperSidecar, kept for its own suite): ${r0.calls.length} synchronous calls in the ask (${words(r0.calls)})`, r0.calls);
  const U = read('src/usage-routes.js'), A = read('src/server/account-usage-routes.js');
  ok(/^const SIDE_FACTS = require\('\.\/server\/side-facts\.js'\);/m.test(U) && /const meta = SIDE_FACTS\.heldSideFile\(path\.join\(BUFFERS_DIR, sessionId \+ '\.json'\)\);/.test(U) && !/JSON\.parse\(fs\.readFileSync\(path\.join\(BUFFERS_DIR, sessionId \+ '\.json'\)/.test(U) && /wrapperMetaOf: \(s\) => require\('\.\/stream-wall\.js'\)\.heldWrapperSidecar\(path\.join\(rootDir, 'data', 'session-buffers'\), s\)/.test(A),
    'the wiring: the usage summary\'s codex rate limits and the stream wall\'s model read the held copy, never the disk'); }

clearInterval(iv);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
