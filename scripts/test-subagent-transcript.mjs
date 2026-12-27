#!/usr/bin/env node
// test-subagent-transcript — A FINISHED AGENT'S TRANSCRIPT, FOUND AND READ OFF THE HUB'S LOOP (lane lg-recovery, 主开发 r2350 / r2374;
// B-299b's law: no byte of a harness transcript is listed, read or split on the hub's main thread). ONE helper
// (src/server/subagent-transcript.js) serves the sub-agent viewer's WebSocket attach of `sub-agent-<id>` (src/ws-handler.js — what a
// person meets, at every open and every re-attach) and GET /api/subagent-messages (src/routes/sessions.js). Over a stand-in home
// (300 project folders), the REAL ws-handler on a fake socket and the REAL route, the transcript pool's REAL workers:
//   ① THE ATTACH of a 5 MB agent answers the release's cards and makes ZERO synchronous listings and ZERO whole-file reads on the
//      loop (counted at the fs calls of the main thread, never timed); RED: a copy whose attach walks and reads as the release did
//   ② THE PLACE KEPT: an agent found by the walk is asked next with no listing at all; RED: a copy that keeps nothing
//   ③ TEN WINDOWS RE-ATTACHED AT ONCE: each acked first, each answered with its own agent; ONE read at a time, asks of one file
//      sharing its read; RED: a copy that reads them all at once
//   ④ THE POOL REFUSING (its heap bound): the window is told by name (`loadRefused`), nothing read on the loop; RED: a copy that
//      falls back to a read on the loop
//   ⑤ THE ROUTE'S SAME: the release's cards, zero listings / whole reads on the loop, a refusal 503 by name; RED: a copy of the
//      release's route
//   ⑦ THE LIVE WATCHER'S FINDER (src/server/stdout/claude-stream-json.js, the unit's commit 2): a helper's file in another project
//      folder is found with ZERO synchronous listings of the projects root (the kept place and the cwd's folder one stat each),
//      the watcher armed when the walk answers; five watchers whose files are not written yet share ONE listing; a file at the
//      cwd's folder still starts its watch at once (its first read synchronous, as before); RED: a copy of the release's finder
//   ⑨ THE CUT (主开发 r2874 (1)): a transcript cut and written again (placed between two looks), another file renamed over the
//      name, and a cut grown past the old size before the next look — every record told ONCE, in order, all off the loop, the
//      watch armed again on the replaced file; RED: the release's read (synchronous, from the old offset)
//   ⑩ THE FIND'S BOUND (主开发 r2881): the projects folder's listing STALLED by placement — the route and the attach answer BY NAME
//      at the bound, the next ask while it is out starts no second look (refused by name at once), the first ask after it returned
//      is served; RED: today's finder (no bound, no count of its looks)
//   ⑪ A PROJECT FOLDER THAT IS ITSELF A LINK (r2991, the round's must): its own sub-agent shows on the route, the attach, the walked
//      road and the live watcher; a link inside its subagents folder that points out, and another conversation's file reached
//      through the linked folder's parent, answer as missing; RED: the judge against the real projects root (05d3d860d), and a copy
//      with no judge. Also (r2991 (b)) the attach's words fit a parent of another harness and a conversation not named, and (lens 3)
//      an aimed conversation id with a remote parent asks no remote pull (RED: the pull unguarded)
//   ⑫ THE REFUSALS' WORDS (r3103 (4)): every code the hub sends has its row in the page's table (src/lib/chat-view.js
//      SUBAGENT_REFUSED), every row's words have zh and ja; the attach and the route send the code beside the words; CONTROL: a
//      code planted in the hub with no row is caught by name
//   ⑬ THE CONVERSATION → PROJECT FOLDER INDEX (主开发 r2446 / r2736): a workflow's sibling agents in another project folder — the first
//      found by the walk, the next by the index with no listing; the hub's workflow look notes every conversation folder it lists
//      anyway, so a sibling never asked is found at the one known place; a stale entry costs one look, the walk follows and corrects
//      it; RED: a copy that never asks the index walks again
//   §T THE HEAVY TWIN (主开发 r3142): ⑥ (the 37 MB whole read) and ⑩b (the placed slow walks, with r3103 (1)'s kept miss) moved
//      VERBATIM to scripts/test-subagent-transcript-heavy.mjs — the pin that it holds them, once each, and reads the helper
//   ⑧ THE READ CANNOT BE AIMED (主开发 r2865, lane bl-machines-a's find): on the route and the attach, an id climbing into another
//      conversation or out of the projects folder, and a conversation id with a parent step, are refused by name before any file
//      call; an aimed ask tells nothing of whether a file exists; a link that leads out answers as a missing agent; a linked meta is
//      not read; a path handed straight to the reader is refused; the honest asks answer as today; RED: a copy without the law
//   ⑭ THE HELPER WATCH (incident hotfix H3, 主开发 r6977 / r6980): a restore re-arms a running helper FROM ITS END — its earlier
//      records counted off the loop and told in ONE frame before its first live record (partial past the bound), never re-told; a
//      re-armed helper keeps ≤ 2000 records; its view reads the earlier part from disk joined by uuid (records kept during that
//      read fed before the view stands) or SAYS how many it does not show; the page's count and words; each with its red
//   ⑮ THE WHOLE READ IN BYTE PAGES (B-12e0, 主开发 r7937): NO STEP OF THE VIEWER's READ HOLDS MORE THAN A PAGE OF TEXT — the file read
//      from its end a page at a time (the seams: a 4 KiB page, a 16 KiB long line) answers the release's records in file order; a line
//      longer than a page is read ALONE up to the long bound, a longer one is never decoded and SAID (`loadPart.skipped`); past the
//      reader's bound (a 64 KiB seam) or the worker's soft heap check after the first page, THE NEWEST PART is answered and said (the
//      attach's `loadPart`, the route's `part`), never «no messages»; the soft check AT the first page stays the refusal by name; never
//      a one-shot (the one-shot op refuses a whole read by name); a file replaced between pages is read again whole. Each with its RED:
//      the release's one-string read (one step holding the whole file), a reader with no bound, a reader that refuses at the soft check
//      after its first page, a reader whose whole read falls to the one-shot. The 400 MiB «✓» scene itself is the heavy row
//      test-subagent-whole-heavy (machine 1 only, alone)
// Run: node scripts/test-subagent-transcript.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored, scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n}, not a string — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e === undefined ? '' : ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700))); } };
const J = (x) => JSON.stringify(x);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REAL = { log: console.log, warn: console.warn, error: console.error };
const quiet = () => { console.warn = () => {}; console.error = () => {}; };
const loud = () => { console.warn = REAL.warn; console.error = REAL.error; };

// ── the stand-in home: a scratch home (HOME pointed at it: every road reads the home at its call) with 300 project folders ──
const HOME0 = scratch('subagent-transcript-home'); fs.mkdirSync(HOME0, { recursive: true });
const HOME = fs.realpathSync(HOME0);   // its real path: the helper answers real paths (r2865)
process.env.HOME = HOME;
const PROJ = path.join(HOME, '.claude', 'projects');
const { cwdToProjectDir } = require(path.join(REPO, 'src/session-store.js'));
const CWD = '/home/userL/work/app', OTHER_CWD = '/home/userL/work/elsewhere';
const SID = '0b5e7c1a-1111-4222-8333-944455556666';
fs.rmSync(PROJ, { recursive: true, force: true });
for (let i = 0; i < 298; i++) fs.mkdirSync(path.join(PROJ, `-home-userL-proj-${String(i).padStart(4, '0')}`), { recursive: true });
const SUB = path.join(PROJ, cwdToProjectDir(CWD), SID, 'subagents'), SUB_OTHER = path.join(PROJ, cwdToProjectDir(OTHER_CWD), SID, 'subagents');
fs.mkdirSync(SUB, { recursive: true }); fs.mkdirSync(SUB_OTHER, { recursive: true });
const rec = (i, pad) => {
  const ts = new Date(Date.UTC(2026, 10, 22, 10, 0, i % 60)).toISOString();
  if (i % 3 === 0) return { type: 'user', uuid: `u-${i}`, timestamp: ts, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `t-${i - 1}`, content: 'a line of a file '.repeat(pad) }] } };
  if (i % 3 === 1) return { type: 'assistant', uuid: `a-${i}`, timestamp: ts, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'the agent reasons about its next step. '.repeat(pad) }, { type: 'tool_use', id: `t-${i}`, name: 'Read', input: { file_path: `/home/userL/work/app/src/f${i}.js` } }] } };
  return { type: 'assistant', uuid: `b-${i}`, timestamp: ts, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a short answer. '.repeat(pad) }] } };
};
/** an agent's transcript of about `mb` MB (records of about `pad` × 40 bytes) + its meta; → { fp, lines } */
const agent = (dir, id, mb, pad = 40) => {
  const fp = path.join(dir, `agent-${id}.jsonl`), out = []; let size = 0, i = 0;
  while (size < mb * 1e6) { const l = J(rec(i++, pad)) + '\n'; out.push(l); size += l.length; }
  fs.writeFileSync(fp, out.join('')); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: `stand-in ${id}` }));
  return { fp, lines: i };
};
const A5 = 'a5000000000000a5', BW = 'b0000000000000b1';
const a5 = agent(SUB, A5, 5);
agent(SUB_OTHER, BW, 0.3);   // found only by the walk (the viewer names the conversation's own cwd)
const STORM = Array.from({ length: 7 }, (_, k) => `c0000000000000${String(k).padStart(2, '0')}`);
for (const id of STORM) agent(SUB, id, 0.4);

// ── counting the main thread's fs calls under the projects root (never a clock) ──
let counting = false;
const SYNC = [], ASYNC = [];
for (const fn of ['readdirSync', 'readFileSync', 'existsSync', 'statSync', 'lstatSync', 'openSync']) {
  const real = fs[fn];
  fs[fn] = function (p, ...a) { if (counting && typeof p === 'string' && p.startsWith(PROJ)) SYNC.push([fn, p]); return real.call(this, p, ...a); };
}
for (const fn of ['readdir', 'stat']) {
  const real = fs.promises[fn];
  fs.promises[fn] = function (p, ...a) { if (counting && typeof p === 'string' && p.startsWith(PROJ)) ASYNC.push([fn, p]); return real.call(this, p, ...a); };
}
const counted = async (fn) => { SYNC.length = 0; ASYNC.length = 0; counting = true; try { return await fn(); } finally { counting = false; } };
const syncOf = (fn) => SYNC.filter(([f]) => f === fn).length;
const wholeReads = () => SYNC.filter(([f, p]) => f === 'readFileSync' && p.endsWith('.jsonl')).length;

// ── the REAL ws-handler on a fake wss (test-layout-stopped-window's harness) ──
const WSH_PATH = path.join(REPO, 'src/ws-handler.js');
const T = require(path.join(REPO, 'src/server/subagent-transcript.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
function hub(WSH, extra = {}) {
  // ws-handler takes path / fs / os from its ctx: the hub's own modules (this fs is the counted one)
  const ctx = new Proxy({ path, fs, os, hosts: null, ...extra, telemetry: { record() {} }, activeSessionsPayload: () => [], serverNotice: () => {}, activeSessions: extra.activeSessions || new Map(), WS_OPEN: 1, readLayouts: () => ({}), writeLayouts: () => {} }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {};
  const wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  WSH.registerWsHandler(wss, ctx);
  const connect = () => {
    const h = {}, frames = [];
    const sock = { readyState: 1, send: (s) => frames.push(JSON.parse(s)), on: (ev, fn) => { h[ev] = fn; } };
    wss.clients.add(sock); quiet(); try { on.connection(sock); } finally { loud(); }
    return { frames, send: (m) => { quiet(); try { return h.message(J(m)); } finally { loud(); } } };
  };
  return { connect };
}
const attachOf = async (H, agentId, { cwd = CWD, sock = null, sid = SID, more = {} } = {}) => {
  const s = sock || H.connect();
  const sessionId = `sub-agent-${agentId}`, before = s.frames.length;   // the frames this attach caused (a connection may say things first)
  s.send({ type: 'attach', sessionId, parentSessionId: null, claudeSessionId: sid, cwd, ...more });
  const mine = () => s.frames.slice(before).filter((x) => x.sessionId === sessionId);
  for (let i = 0; i < 600; i++) { const f = mine().find((x) => x.type === 'attached' || x.type === 'error'); if (f) return { frame: f.type === 'attached' ? f : null, frames: mine() }; await sleep(25); }   // an error ends the wait (a red, never 15 s)
  return { frame: null, frames: mine() };
};
/** the RELEASE's cards for an agent: its read, split and parse (the attach kept user / assistant / result) and the same conversion */
const releaseCards = async (fp, { attach = true, id = 'ref' } = {}) => {
  const raw = [];
  for (const line of fs.readFileSync(fp, 'utf-8').split('\n')) { try { const m = JSON.parse(line.trim()); if (!attach || m.type === 'user' || m.type === 'assistant' || m.type === 'result') raw.push(m); } catch { } }
  const mm = new MessageManager(id); await mm.convertHistoryAsync(raw); return { messages: mm.messages, total: mm.total };
};
const MUT = mutantCopies('subagent-transcript', REPO);
const WSH_SRC = fs.readFileSync(WSH_PATH, 'utf-8');
const HELPER_CALL = (() => { const a = WSH_SRC.indexOf("              const got = aimed ? { fp: null, refused: aimedWords, said: aimedSaid } : await require('./server/subagent-transcript').agentTranscript("); if (a < 0) return 'THE HELPER CALL'; const b = WSH_SRC.indexOf('\n', WSH_SRC.indexOf('              else if (got.fp) {', a)); return WSH_SRC.slice(a, b + 1); })();

console.log('① THE ATTACH — a 5 MB agent, 300 project folders: the release\'s cards, nothing listed or read whole on the loop');
{
  T._resetForTest();
  const H = hub(require(WSH_PATH));
  const ref = await releaseCards(a5.fp, { id: `sub-agent-${A5}` });
  const r = await counted(() => attachOf(H, A5));
  const f = r.frame || {};
  ok(r.frames[0] && r.frames[0].type === 'attach-ack', 'the attach is acked first (the window waits, it never concludes the session is gone)', r.frames.slice(0, 2).map((x) => x.type));
  ok(f.messages && J(f.messages) === J(ref.messages) && f.totalCount === ref.total && f.meta && f.meta.description === `stand-in ${A5}`, `the window gets the release's cards for it (${(f.messages || []).length} of ${ref.messages.length}) and its meta`);
  ok(syncOf('readdirSync') === 0 && wholeReads() === 0 && SYNC.length === 0, `ZERO synchronous listings and ZERO whole-file reads on the loop (${SYNC.length} sync call(s) under the projects root: ${J(SYNC.slice(0, 3))})`);
  ok(T.stats().reads === 1 && T.stats().exact === 1 && CX.pagedReadStats().pages >= 1, `read once, through the transcript pool's pages (${J(T.stats())})`);
  // RED: the release's road, planted in a copy (the attach walks and reads on the loop)
  const RELEASE = `              const subDirs = [path.join(projectsDir, cwdToProjectDir(cwd), claudeId, 'subagents')]; /* stale-pins: kept — the release's attach road, planted as this leg's RED control */
              try { for (const dir of fs.readdirSync(projectsDir)) { const fp = path.join(projectsDir, dir, claudeId, 'subagents'); if (!subDirs.includes(fp)) subDirs.push(fp); } } catch {}
              const fileCandidates = [...pulled];
              for (const subDir of subDirs) { fileCandidates.push(path.join(subDir, \`agent-\${agentId}.jsonl\`)); let wfRuns = []; try { wfRuns = fs.readdirSync(path.join(subDir, 'workflows')); } catch {} for (const wf of wfRuns) fileCandidates.push(path.join(subDir, 'workflows', wf, \`agent-\${agentId}.jsonl\`)); }
              for (const fp of fileCandidates) { try { if (!fs.existsSync(fp)) continue; for (const line of fs.readFileSync(fp, 'utf-8').split('\\n')) { try { const m = JSON.parse(line.trim()); if (m.type === 'user' || m.type === 'assistant' || m.type === 'result') rawMsgs.push(m); } catch {} } try { meta = JSON.parse(fs.readFileSync(fp.replace('.jsonl', '.meta.json'), 'utf-8')); } catch {} break; } catch {} }
`;
  const red = MUT.load('src/ws-handler.js', anchored(WSH_SRC, HELPER_CALL, RELEASE, 'the attach through the helper'), 'release-attach');
  const R = await counted(() => attachOf(hub(red), A5));
  ok(R.frame && J(R.frame.messages) === J(ref.messages) && syncOf('readdirSync') >= 290 && wholeReads() === 1,
    `RED CONTROL: the release's attach answers the same cards with ${syncOf('readdirSync')} synchronous listings and ${wholeReads()} whole read on the loop — the leg above would be RED`);
}

console.log('② THE PLACE KEPT — found by the walk once, asked next with no listing');
{
  T._resetForTest();
  const H = hub(require(WSH_PATH));
  const first = await counted(() => attachOf(H, BW));
  const walked = ASYNC.filter(([f]) => f === 'readdir').length;
  const second = await counted(() => attachOf(H, BW));
  const again = ASYNC.filter(([f]) => f === 'readdir').length, stats2 = ASYNC.filter(([f]) => f === 'stat').length;
  ok(first.frame && first.frame.messages.length > 0 && walked >= 1 && SYNC.length === 0 && T.stats().walked === 1, `an agent outside the cwd's folder is found by the walk — asynchronous (${walked} listings off the loop until it was found, none synchronous: ${SYNC.length})`);
  ok(second.frame && J(second.frame.messages) === J(first.frame.messages) && again === 0 && stats2 === 1 && T.stats().kept === 1, `the next ask is ONE stat of the kept place (${stats2} stat, ${again} listings)`);
  // r2594 (4): a kept place whose file is gone — the next ask walks again and finds the new place
  const movedDir = path.join(PROJ, '-home-userL-proj-0003', SID, 'subagents'); fs.mkdirSync(movedDir, { recursive: true });
  const from = path.join(SUB_OTHER, `agent-${BW}.jsonl`), to = path.join(movedDir, `agent-${BW}.jsonl`);
  fs.renameSync(from, to); fs.renameSync(from.replace('.jsonl', '.meta.json'), to.replace('.jsonl', '.meta.json'));
  const third = await counted(() => attachOf(H, BW));
  ok(third.frame && J(third.frame.messages) === J(first.frame.messages) && T.keptPlace(SID, BW) === to && ASYNC.filter(([f]) => f === 'readdir').length >= 1, `a kept place whose file is gone: the next ask walks again and keeps the new place (${path.relative(PROJ, T.keptPlace(SID, BW) || '')})`);
  fs.renameSync(to, from); fs.renameSync(to.replace('.jsonl', '.meta.json'), from.replace('.jsonl', '.meta.json'));
  // (the copy keeps no place AND no conversation's folder — r2446's index would otherwise find the agent with no walk either)
  const noKeep = MUT.load('src/server/subagent-transcript.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8'), 'const keep = (key, fp) => { _places.delete(key); _places.set(key, fp);', 'const keep = (key, fp) => { _places.delete(key);', 'the place kept'), '  const known = _convFolders.get(sid);\n', '  const known = null;\n', 'the index asked'), 'no-keep');
  const look = async () => counted(() => noKeep.findAgentTranscript({ claudeSessionId: SID, agentId: BW, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ }));
  await look(); const lookAgain = await look(); const twice = ASYNC.filter(([f]) => f === 'readdir').length;
  ok(lookAgain.fp && twice >= 1, `RED CONTROL: a copy that keeps nothing walks again at the next ask (${twice} listings) — the leg above would be RED`);
}

console.log('③ TEN WINDOWS RE-ATTACHED AT ONCE — each acked first and answered with its own agent; one read at a time, one file read once');
{
  T._resetForTest();
  const H = hub(require(WSH_PATH));
  const ids = [...STORM, STORM[0], STORM[1], STORM[2]];   // seven agents, three of them in two windows
  const socks = ids.map(() => H.connect());
  // r2594 (2): the sharing FORCED, never timed — the hub's first read is held by this leg's stand-in until the three duplicate
  // windows have asked (each joins the read of its file still waiting in the one queue)
  const realRead = CX.readJsonlBoundedParsedPagedAsync;
  let heldFirst = false;
  CX.readJsonlBoundedParsedPagedAsync = async (...a) => { if (!heldFirst) { heldFirst = true; for (let i = 0; i < 500 && T.stats().shared < 3; i++) await sleep(10); } return realRead(...a); };
  let outs;
  try { outs = await counted(() => Promise.all(ids.map((id, k) => attachOf(H, id, { sock: socks[k] })))); } finally { CX.readJsonlBoundedParsedPagedAsync = realRead; }
  const refs = await Promise.all(STORM.map(async (id) => [id, await releaseCards(path.join(SUB, `agent-${id}.jsonl`), { id: `sub-agent-${id}` })]));
  const refOf = new Map(refs);
  const st = T.stats();
  ok(outs.every((o) => o.frames[0] && o.frames[0].type === 'attach-ack'), 'every window is acked at once (its first frame), whatever its place in the queue');
  ok(outs.every((o, k) => o.frame && J(o.frame.messages) === J(refOf.get(ids[k]).messages)), 'every window is answered with ITS agent\'s cards');
  ok(st.maxInFlight === 1 && st.shared === 3 && st.reads === STORM.length, `ONE read at a time (at most ${st.maxInFlight} in flight, ${st.maxWaiting} waiting), ${st.reads} reads for ${ids.length} windows — the three duplicates shared their file's read (${st.shared})`);
  ok(SYNC.length === 0, `nothing listed or read whole on the loop through the storm (${SYNC.length})`);
  const allAtOnce = MUT.load('src/server/subagent-transcript.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8'), 'const p = _chain.then(run, run);', 'const p = run();', 'one read at a time'), 'all-at-once');
  await Promise.all(STORM.map((id) => allAtOnce.agentTranscript({ claudeSessionId: SID, agentId: id, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ })));
  ok(allAtOnce.stats().maxInFlight > 1, `RED CONTROL: a copy without the one-at-a-time chain had ${allAtOnce.stats().maxInFlight} reads in flight at once — the leg above would be RED`);
  // RED: a copy without the sharing, its first read held the same way (until all ten have asked)
  const noShare = MUT.load('src/server/subagent-transcript.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8'), '  const same = _sharing.get(fp);', '  const same = null;', 'one read a file'), 'no-share');
  let held2 = false;
  const reader = async (...a) => { if (!held2) { held2 = true; for (let i = 0; i < 500 && noShare.stats().waiting < ids.length - 1; i++) await sleep(10); } return realRead(...a); };
  await Promise.all(ids.map((id) => noShare.agentTranscript({ claudeSessionId: SID, agentId: id, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ, reader })));
  ok(noShare.stats().shared === 0 && noShare.stats().reads === ids.length, `RED CONTROL: a copy without the sharing read the same files ${noShare.stats().reads} times for ${ids.length} windows — the leg above would be RED`);
}

console.log('④ THE POOL REFUSING — said by name in the window, nothing read on the loop');
{
  T._resetForTest();
  const H = hub(require(WSH_PATH));
  CX._setHistoryHeapMbForTest(1);
  let r;
  try { r = await counted(() => attachOf(H, STORM[3])); } finally { CX._setHistoryHeapMbForTest(768); }
  const f = r.frame || {};
  ok(f.loadRefused && /heap bound/.test(f.loadRefused) && (f.messages || []).length === 0, `the window is told by name — «${String(f.loadRefused || '').slice(0, 90)}»`);
  ok(wholeReads() === 0 && syncOf('readdirSync') === 0 && T.stats().refused === 1, `nothing read on the loop instead (${wholeReads()} whole reads, ${syncOf('readdirSync')} listings)`);
  const src = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
  const fallback = MUT.load('src/server/subagent-transcript.js', anchored(src, "if (!Array.isArray(records)) { _stats.refused++; return { refused: why || 'the transcript pool did not answer' }; }", "if (!Array.isArray(records)) { const fsx = require('fs'); return { records: fsx.readFileSync(fp, 'utf-8').split('\\n').filter(Boolean).map((l) => JSON.parse(l)), meta: {} }; }", 'the refusal'), 'loop-fallback');
  CX._setHistoryHeapMbForTest(1);
  try { await counted(() => fallback.agentTranscript({ claudeSessionId: SID, agentId: STORM[3], exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ })); } finally { CX._setHistoryHeapMbForTest(768); }
  ok(wholeReads() === 1, `RED CONTROL: a copy that falls back when the pool refuses reads the whole file on the loop (${wholeReads()}) — the leg above would be RED`);
}

console.log('④b THE META READ\'S BOUND — a meta file that never answers is refused by name, and the one queue goes on');
{
  T._resetForTest();
  const never = () => new Promise(() => {});
  // the reader reads only a path the helper judged (r2865): each module finds its two agents first
  const judge = async (M, id) => (await M.findAgentTranscript({ claudeSessionId: SID, agentId: id, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ })).fp;
  const fp1 = await judge(T, STORM[4]), fp2 = await judge(T, STORM[5]);
  const first = T.readAgentTranscript(fp1, { metaRead: never, metaBoundMs: 150 });
  const next = T.readAgentTranscript(fp2);
  const within = (p, ms) => Promise.race([p, sleep(ms).then(() => ({ late: true }))]);
  const [a, b] = await Promise.all([within(first, 3000), within(next, 3000)]);
  ok(a.refused && /meta file \(agent-c\d+\.meta\.json\) did not answer within 0\.15 s/.test(a.refused), `a meta file that never answers: refused by name — «${String(a.refused || '').slice(0, 80)}»`);
  ok(Array.isArray(b.records) && b.records.length > 0, `…and the next read in the queue is answered (${(b.records || []).length} records), never held behind it`);
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
  const unbounded = MUT.load('src/server/subagent-transcript.js', anchored(SRC, '        new Promise((res) => { timer = setTimeout(() => res(LATE), metaBoundMs); }),\n', '', 'the meta read\'s bound'), 'meta-unbounded');
  const u1 = await judge(unbounded, STORM[4]), u2 = await judge(unbounded, STORM[5]);
  const f1 = unbounded.readAgentTranscript(u1, { metaRead: never, metaBoundMs: 150 });
  const f2 = unbounded.readAgentTranscript(u2);
  const [ra, rb] = await Promise.all([within(f1, 800), within(f2, 800)]);
  ok(ra.late && rb.late, 'RED CONTROL: a copy whose meta read has no bound holds that read and every read after it (neither answered in 0.8 s) — the leg above would be RED');
}

let ROUTE = null, ASK = null;   // ⑤'s mounted route, asked again by ⑧
console.log('⑤ THE ROUTE\'S SAME — GET /api/subagent-messages through the helper');
{
  T._resetForTest();
  const ctx = { activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => {}, createSessionMessages: () => null, BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => null };
  const routeOf = (S) => { S.setup(ctx); const l = S.router.stack.find((x) => x.route && x.route.path === '/api/subagent-messages'); return l.route.stack[0].handle; };
  const ask = (h, q) => new Promise((resolve) => { const res = { code: 200 }; res.status = (c) => { res.code = c; return res; }; res.json = (o) => { res.body = o; resolve(res); return res; }; Promise.resolve(h({ query: q }, res)).catch((e) => resolve({ code: 'threw', body: String(e) })); });
  const S = require(path.join(REPO, 'src/routes/sessions.js'));
  const route = routeOf(S);
  ROUTE = route; ASK = ask;
  const ref = await releaseCards(a5.fp, { attach: false, id: `sub-agent-${A5}` });
  const r = await counted(() => ask(route, { claudeSessionId: SID, cwd: CWD, agentId: A5 }));
  ok(r.code === 200 && J(r.body.messages) === J(ref.messages) && r.body.total === ref.total, `the route answers the release's cards (${(r.body.messages || []).length})`);
  ok(SYNC.length === 0, `ZERO synchronous listings and whole-file reads on the loop (${SYNC.length})`);
  CX._setHistoryHeapMbForTest(1);
  let ref2;
  try { T._resetForTest(); ref2 = await counted(() => ask(route, { claudeSessionId: SID, cwd: CWD, agentId: A5 })); } finally { CX._setHistoryHeapMbForTest(768); }
  ok(ref2.code === 503 && /heap bound/.test(ref2.body.refused || '') && /could not be read here/.test(ref2.body.error || '') && wholeReads() === 0, `a pool that refuses: 503 by name, nothing read on the loop («${String(ref2.body.error || '').slice(0, 80)}»)`);
  // RED: the release's route, planted in a copy of the module
  const SRC = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf-8');
  // the body ends at its answer line (B-12e0 added the part's facts to that line: its head is the anchor, the line taken whole)
  const a = SRC.indexOf("      const got = await require('../server/subagent-transcript').agentTranscript("), b = SRC.indexOf("      return res.json({ messages: mm.messages, total: mm.total, meta: got.meta || {}", a), e = b > a ? SRC.indexOf('\n', b) : -1;
  const NEW_BODY = a >= 0 && b > a && e > b ? SRC.slice(a, e) : 'THE ROUTE THROUGH THE HELPER';
  const OLD_BODY = `      const fsx = require('fs'); const subDirs = []; if (cwd) subDirs.push(path.join(projectsDir, cwdToProjectDir(String(cwd)), claudeSessionId, 'subagents')); /* stale-pins: kept — the release's route, planted as this leg's RED control */
      try { for (const dir of fsx.readdirSync(projectsDir)) { const sd = path.join(projectsDir, dir, claudeSessionId, 'subagents'); if (!subDirs.includes(sd)) subDirs.push(sd); } } catch {}
      const candidates = []; for (const sd of subDirs) { candidates.push(path.join(sd, \`agent-\${agentId}.jsonl\`)); let wfRuns = []; try { wfRuns = fsx.readdirSync(path.join(sd, 'workflows')); } catch {} for (const wf of wfRuns) candidates.push(path.join(sd, 'workflows', wf, \`agent-\${agentId}.jsonl\`)); }
      for (const filePath of candidates) { if (!fsx.existsSync(filePath)) continue; const rawMsgs = []; for (const line of fsx.readFileSync(filePath, 'utf-8').split('\\n')) { const t = line.trim(); if (!t) continue; try { rawMsgs.push(JSON.parse(t)); } catch {} } const mm = createMessageManager('claude', \`sub-agent-\${agentId}\`); mm.convertHistory(rawMsgs); return res.json({ messages: mm.messages, total: mm.total, meta: {} }); }
      return res.json({ messages: [], total: 0, meta: {} });`;
  const redS = MUT.load('src/routes/sessions.js', anchored(SRC, NEW_BODY, OLD_BODY, 'the route through the helper'), 'release-route');
  const rr = await counted(() => ask(routeOf(redS), { claudeSessionId: SID, cwd: CWD, agentId: A5 }));
  ok(rr.code === 200 && J(rr.body.messages) === J(ref.messages) && syncOf('readdirSync') >= 290 && wholeReads() === 1, `RED CONTROL: the release's route answers the same cards with ${syncOf('readdirSync')} synchronous listings and ${wholeReads()} whole read on the loop — the leg above would be RED`);
}

console.log('⑦ THE LIVE WATCHER\'S FINDER — the kept place and the cwd\'s folder one stat each, the rest through the hub\'s ONE listing');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const CS_PATH = path.join(REPO, 'src/server/stdout/claude-stream-json.js');
  const harness = (consumer) => {
    const csSrc = fs.readFileSync(CS_PATH, 'utf-8');
    const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
    for (const part of (/const \{([^}]*)\} = engine;/.exec(csSrc) || ['', ''])[1].split(',')) { const name = part.split(':')[0].replace(/\/\/.*$/, '').trim(); if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = () => {}; }
    const activeSessions = new Map();
    const { attach } = consumer.create({ activeSessions, engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'control_cancel_request']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(HOME, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } });
    const bcast = [];
    const helpers = { feedLive: N.feedLive, broadcastToSession: (x, id, m) => bcast.push(m), broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} };
    const session = (k) => { const id = `sess-w${k}`; const s = { mode: 'chat', backend: 'claude', name: 'w', cwd: CWD, host: null, claudeSessionId: SID, backendSessionId: SID, sockName: `cw-w${k}`, buffer: '', createdAt: Date.now(), _webuiId: id, _taskRecords: {} }; s._normalizer = new MessageManager(id); activeSessions.set(id, s); const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} }; quiet(); try { attach(s, id, h, helpers); } finally { loud(); } s.__feed = (rec) => { quiet(); try { h.data(JSON.stringify(rec) + '\n'); } finally { loud(); } }; return s; };
    const told = (agentId) => bcast.filter((m) => m.type === 'subagent-message' && m.parentToolUseId === `tu-${agentId}`).length;
    const close = () => { for (const s of activeSessions.values()) for (const w of (s.subagentWatchers || new Map()).values()) { try { if (w && w.retry) clearTimeout(w.retry); if (w && w.watcher && w.watcher.close) w.watcher.close(); } catch { } } activeSessions.clear(); };
    const said = (agentId) => bcast.filter((m) => m.type === 'subagent-message' && m.parentToolUseId === `tu-${agentId}`).map((m) => m.message && m.message.uuid);
    return { session, told, said, close };
  };
  const EW = 'e0000000000000e1';
  agent(SUB_OTHER, EW, 0.05);
  T._resetForTest();
  const H = harness(require(CS_PATH));
  const s1 = H.session(1);
  await counted(async () => { s1._startSubagentWatcher(`tu-${EW}`, EW); for (let i = 0; i < 200 && !H.told(EW); i++) await sleep(10); });
  ok(H.told(EW) > 0 && SYNC.length === 0 && T.stats().listings === 1, `a helper's file in another project folder: watched (${H.told(EW)} records told) with ZERO synchronous file calls under the projects root (${SYNC.length}: r2874 (2) — no existence check, no stat, no open, no read on the loop), ${syncOf('existsSync')} existence checks (the kept place, the cwd's folder), the root listed once off the loop`);
  // five watchers of five helpers whose files are not written yet, started in the same moment: ONE listing for the hub
  T._resetForTest();
  const WAIT = Array.from({ length: 5 }, (_, k) => `f00000000000000${k}`);
  const s2 = H.session(2);
  await counted(async () => { for (const id of WAIT) s2._startSubagentWatcher(`tu-${id}`, id); await sleep(150); });
  const st = T.stats();
  ok(st.listings === 1 && st.listingsShared === WAIT.length - 1 && syncOf('readdirSync') === 0, `five watchers whose files are not there yet: the hub listed the projects root ONCE (${st.listings}, ${st.listingsShared} shared), nothing synchronous (${syncOf('readdirSync')})`);
  // a file at the cwd's folder: found by the helper's one look (the exact place, no listing) and read OFF THE LOOP (r2874 (2))
  const AW = 'a00000000000000e'; agent(SUB, AW, 0.05);
  const s3 = H.session(3), exact0 = T.stats().exact;
  await counted(async () => { s3._startSubagentWatcher(`tu-${AW}`, AW); for (let i = 0; i < 200 && !H.told(AW); i++) await sleep(10); });
  ok(H.told(AW) > 0 && SYNC.length === 0 && T.stats().exact > exact0 && s3.subagentWatchers.get(`tu-${AW}`) && s3.subagentWatchers.get(`tu-${AW}`).watcher, `a file at the cwd's folder: found at its exact place by the helper's look and read off the loop — ${H.told(AW)} records told, ${SYNC.length} synchronous file calls`);
  // r2594 (1): the helper ends INSIDE the look (its task notification lands before the walk answers) — its lines are still told once
  const EL = 'e0000000000000e2'; agent(SUB_OTHER, EL, 0.05);
  const stopInLook = async (HH, k) => { const s = HH.session(k); s._startSubagentWatcher(`tu-${EL}`, EL); s.__feed({ type: 'system', subtype: 'task_notification', task_id: EL, tool_use_id: `tu-${EL}`, status: 'completed', summary: 'x' }); for (let i = 0; i < 150 && !HH.told(EL); i++) await sleep(10); return s; };
  const s6 = await stopInLook(H, 6);
  ok(H.told(EL) > 0 && !s6.subagentWatchers.has(`tu-${EL}`), `a stop that lands while the look runs: the helper's lines are read ONCE when the look returns (${H.told(EL)} told), no watch left armed`);
  // r2594 (4): the shared listing is read again after its age (no red today)
  // r4362 (row B-3dbd's family; SEEN red once in a gate): the listing's age is the real Date.now (src/server/subagent-transcript.js),
  // so «two looks inside 100 ms» was a race a loaded machine could lose (the second look came after the age and listed again). The
  // clock is PLACED: held still for the two looks, then stepped 150 ms past the age — the leg judges the age, never a machine's speed.
  // CONTROL (主开发 r4340 law 3): the old leg's loss made at will — 150 ms placed BETWEEN the two looks: the second lists again.
  T._resetForTest(); T._setListingMaxAgeForTest(100);
  const look = () => T.findAgentTranscript({ claudeSessionId: SID, agentId: 'ffffffffffffff01', exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ, workflows: false, shared: true });
  const realNow = Date.now; let placedAt = realNow();
  try {
    Date.now = () => placedAt;
    await look(); await look(); const once = T.stats().listings; placedAt += 150; await look();
    ok(once === 1 && T.stats().listings === 2 && T.stats().listingsShared === 1, `the hub's listing is read again after its age (${once} listing for two looks inside it, ${T.stats().listings} after it — the clock placed, never the machine's)`);
    T._resetForTest(); T._setListingMaxAgeForTest(100);
    await look(); placedAt += 150; await look();
    ok(T.stats().listings === 2 && T.stats().listingsShared === 0, `CONTROL (r4340 law 3): 150 ms placed between the two looks — as a loaded machine could — the second lists again (${T.stats().listings} listings): the leg on the real clock could lose; on the placed clock it cannot`);
  } finally { Date.now = realNow; }
  T._resetForTest();
  H.close();
  // RED: the release's finder, planted in a copy of the parser module
  const CS = fs.readFileSync(CS_PATH, 'utf-8');
  // the replaced region starts AFTER the product's own projects-root line (the plant never spells a home of its own)
  const a = CS.indexOf("      const T = require('../subagent-transcript');"), b = CS.indexOf('      if (!watchFile) {', a);
  const NEW_FINDER = a >= 0 && b > a ? CS.slice(a, b) : 'THE FINDER';
  const OLD_FINDER = `      const candidates = [];
      if (session.claudeSessionId) {
        candidates.push(path.join(projectsDir, cwdToProjectDir(session.cwd || ''), session.claudeSessionId, 'subagents', \`agent-\${agentId}.jsonl\`));
        try { for (const dir of fs.readdirSync(projectsDir)) { const fp = path.join(projectsDir, dir, session.claudeSessionId, 'subagents', \`agent-\${agentId}.jsonl\`); if (!candidates.includes(fp)) candidates.push(fp); } } catch {}
      }
      const watchFile = candidates.find((f) => { try { return fs.existsSync(f); } catch { return false; } });
`;
  const red = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, NEW_FINDER, OLD_FINDER, 'the watcher\'s finder'), 'release-finder');
  const la = CS.indexOf('              if (session.subagentWatchers.get(toolUseId) !== looking) {\n'), lb = CS.indexOf('                return;\n              }\n', la);
  const LAST_READ = la >= 0 && lb > la ? CS.slice(la, lb + '                return;\n              }\n'.length) : 'THE LAST READ';
  const dropped = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, LAST_READ, '              if (session.subagentWatchers.get(toolUseId) !== looking) return;\n', 'the last read after a stop in the look'), 'no-last-read');
  const HD = harness(dropped);
  T._resetForTest();
  const sd = HD.session(7); sd._startSubagentWatcher(`tu-${EL}`, EL); sd.__feed({ type: 'system', subtype: 'task_notification', task_id: EL, tool_use_id: `tu-${EL}`, status: 'completed', summary: 'x' });
  await sleep(500);
  ok(HD.told(EL) === 0, `RED CONTROL: a copy that drops the look's answer when the stop landed meanwhile tells none of the helper's lines (${HD.told(EL)}) — the leg above would be RED`);
  HD.close();
  const HR = harness(red);
  const r1 = HR.session(4);
  await counted(async () => { r1._startSubagentWatcher(`tu-${EW}`, EW); for (let i = 0; i < 100 && !HR.told(EW); i++) await sleep(10); });
  ok(HR.told(EW) > 0 && syncOf('readdirSync') === 1 && syncOf('existsSync') >= 2, `RED CONTROL: the release's finder watches the same file after ${syncOf('readdirSync')} synchronous listing of the projects root and ${syncOf('existsSync')} stats on the loop — the leg above would be RED`);
  HR.close();
}

console.log('⑨ THE CUT (主开发 r2874 (1)) — a transcript cut and written again, or replaced, is read again from its start: every record once, in order, off the loop');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const CS_PATH = path.join(REPO, 'src/server/stdout/claude-stream-json.js');
  const CS = fs.readFileSync(CS_PATH, 'utf-8');
  const harness = (consumer) => {
    const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
    for (const part of (/const \{([^}]*)\} = engine;/.exec(CS) || ['', ''])[1].split(',')) { const name = part.split(':')[0].replace(/\/\/.*$/, '').trim(); if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = () => {}; }
    const activeSessions = new Map(), bcast = [];
    const { attach } = consumer.create({ activeSessions, engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(HOME, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } });
    const helpers = { feedLive: N.feedLive, broadcastToSession: (x, id, m) => bcast.push(m), broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} };
    const s = { mode: 'chat', backend: 'claude', name: 'cut', cwd: CWD, host: null, claudeSessionId: SID, backendSessionId: SID, sockName: 'cw-cut', buffer: '', createdAt: Date.now(), _webuiId: 'sess-cut', _taskRecords: {} };
    s._normalizer = new MessageManager('sess-cut'); activeSessions.set('sess-cut', s);
    const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} };
    quiet(); try { attach(s, 'sess-cut', h, helpers); } finally { loud(); }
    const said = () => bcast.filter((m) => m.type === 'subagent-message').map((m) => m.message && m.message.uuid);
    const close = () => { for (const w of (s.subagentWatchers || new Map()).values()) { try { if (w && w.retry) clearTimeout(w.retry); if (w && w.watcher && w.watcher.close) w.watcher.close(); } catch { } } activeSessions.clear(); };
    return { s, said, close };
  };
  const CUT = 'c1000000000000c1', fp = path.join(SUB, `agent-${CUT}.jsonl`);
  const w = (a, b, word = 'record') => Array.from({ length: b - a + 1 }, (_, k) => J({ type: 'assistant', uuid: `w-${String(a + k).padStart(2, '0')}`, message: { role: 'assistant', content: [{ type: 'text', text: `${word} ${a + k} `.repeat(6) }] } }) + '\n').join('');
  const want = (n) => Array.from({ length: n }, (_, k) => `w-${String(k + 1).padStart(2, '0')}`);
  // one look = the watcher's own read, asked by hand (a cut PLACED between two looks), then the count waited for (bounded)
  const scene = async (HH, maxMs) => {
    const look = async (n) => { const e = HH.s.subagentWatchers.get(`tu-${CUT}`); if (e && e.read) await e.read(); for (let i = 0; i * 10 < maxMs && HH.said().length < n; i++) await sleep(10); };
    fs.writeFileSync(fp, w(1, 3));
    quiet(); try { HH.s._startSubagentWatcher(`tu-${CUT}`, CUT); } finally { loud(); }
    for (let i = 0; i * 10 < maxMs && !(HH.s.subagentWatchers.get(`tu-${CUT}`) || {}).read; i++) await sleep(10);
    quiet();
    try {
      await look(3);
      fs.appendFileSync(fp, w(4, 6)); await look(6);
      fs.writeFileSync(fp, w(7, 8)); await look(8);                                   // CUT and written again: shorter than what was read
      fs.appendFileSync(fp, w(9, 20)); await look(20);
      const tmp = fp + '.next'; fs.writeFileSync(tmp, w(1, 20, 'a longer record') + w(21, 23)); fs.renameSync(tmp, fp); await look(23);   // REPLACED: another file renamed over the name
      fs.appendFileSync(fp, w(24, 24));                                                // …written after: told by the watch armed again on the new file (no hand look)
      for (let i = 0; i * 10 < maxMs && HH.said().length < 24; i++) await sleep(10);
      const byWatch = HH.said().includes('w-24');
      fs.writeFileSync(fp, w(25, 90)); await look(90);                                 // CUT AND GROWN PAST the old size before the next look
      return { said: HH.said(), byWatch };
    } finally { loud(); }
  };
  T._resetForTest();
  const H = harness(require(CS_PATH));
  let r;
  try { r = await counted(() => scene(H, 2000)); } finally { H.close(); }
  const firstGap = want(90).find((u, k) => r.said[k] !== u) || 'none';
  ok(J(r.said) === J(want(90)) && SYNC.length === 0, `every record ONCE, in order, across a cut (placed between two looks), a file renamed over the name and a cut grown past the old size — ${r.said.length} told of 90 (first gap: ${firstGap}), ${SYNC.length} synchronous file calls`);
  ok(r.byWatch, 'a record written after the replacement is told by the watch armed again on the new file (no look by hand)');
  // RED: the release's read — synchronous, and from the old offset whatever the file became — planted in a copy
  const redTail = MUT.write('src/server/transcript-tail.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'src/server/transcript-tail.js'), 'utf8'),
    "      fh = await fs.promises.open(file, 'r');\n",
    "      fh = { stat: async () => fs.statSync(file), read: async (b, o, l, p) => { const fd = fs.openSync(file, 'r'); try { return { bytesRead: fs.readSync(fd, b, o, l, p) }; } finally { fs.closeSync(fd); } }, close: async () => { } };\n",   // stale-pins: kept — the release's synchronous read, planted as ⑨'s RED control
    'the read off the loop'),
    '      if (await cutUnder(fh, stat)) {\n', '      if (false) {\n', 'the cut'), 'release-read-tail', { esm: false });
  const red = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, "require('../transcript-tail.js')", `require(${JSON.stringify(redTail)})`, 'the watch\'s reader'), 'release-read');
  fs.rmSync(fp, { force: true });
  const HR = harness(red);
  let rr;
  try { rr = await counted(() => scene(HR, 100)); } finally { HR.close(); }   // (each look is read by hand, awaited: 0.1 s more is plenty for a red that cannot tell)
  ok(rr.said.length < 90 && syncOf('statSync') + syncOf('openSync') > 0, `RED CONTROL: the release's read tells ${rr.said.length} of 90 (from the old offset after the cut) with ${syncOf('statSync') + syncOf('openSync')} synchronous calls on the loop — the legs above would be RED`);
}

console.log('⑩ THE FIND\'S BOUND (主开发 r2881) — a projects folder that stops answering: answered by name at the bound, no second look, the next ask served');
{
  const hooked = fs.promises.readdir;
  let gate = null, rootLooks = 0, order = null;
  // THE STALL, PLACED: the projects folder's listing held until released (never made by load)
  fs.promises.readdir = function (p, ...a) { if (p === PROJ) { rootLooks++; if (gate) { const g = gate, lp = g.p.then(() => hooked.call(fs.promises, p, ...a)); g.looks.push(lp); return lp; } if (order) return hooked.call(fs.promises, p, ...a).then(order); } return hooked.call(this, p, ...a); };
  const stall = () => { let release; const p = new Promise((r) => { release = r; }); gate = { p, release, looks: [] }; };
  // THE LOOK'S RETURN AS THE PRODUCT STATES IT (B-3dbd, 主开发 r5212 / r5222; it was a count of 300 × 10 ms that went on silently, and
  // under load the leg asked with the look still out): the held listing released, ITS OWN promise awaited (10 s, the bound's end a red),
  // and its folder's mark read right after it — the mark clears when its look returns (markUnanswered), never later
  const lateOf = (pr, ms) => { let t = null; return Promise.race([pr.then(() => false, () => false), new Promise((r) => { t = setTimeout(() => r(true), ms); })]).finally(() => clearTimeout(t)); };
  const returned = async (TT, g) => { const t0 = Date.now(); g.release(); const late = await lateOf(Promise.allSettled(g.looks), 10000); await new Promise((r) => setImmediate(r)); return { settled: !late, looks: g.looks.length, ms: Date.now() - t0, marked: TT.stats().marked }; };
  // an ask of the route that reads the helper's walk count AT THE HELPER's OWN ANSWER (round w31efc5a5's should, r6027: it was read
  // inside res.json, one await hop after the helper returned — a walk ending in that gap read 0 and judged a true «unfinished» refused).
  // The route asks the helper through its module's export (src/routes/sessions.js), so the count is read as the helper's promise
  // settles — the same module the route requires; the export is put back at the answer
  const askAt = (q, TT) => new Promise((resolve) => {
    const own = TT.agentTranscript; let atAnswer = -1;
    TT.agentTranscript = function (...x) { return Promise.resolve(own.apply(this, x)).then((r) => { atAnswer = TT.stats().walking; return r; }); };
    const res = { code: 200 }; res.status = (c) => { res.code = c; return res; };
    res.json = (o) => { TT.agentTranscript = own; res.body = o; res.walking = atAnswer; resolve(res); return res; };
    Promise.resolve(ROUTE({ query: q }, res)).catch((e) => { TT.agentTranscript = own; resolve({ code: 'threw', body: { refused: String(e) }, walking: -1 }); });
  });
  // THE FIRST ASK AFTER THE LOOK RETURNED, on the product's own word: served; or «walk-unfinished» ONLY while its own walk truly goes
  // (the walk count above zero at its answer: the witness) — then that walk's end waited for (10 s, its end a red) and the next ask
  // served from the place the walk kept (the kept count up by one). A refusal by the mark, or any other code: red. No bound widened
  // (the suite's 0.2 s stays: a fresh walk of the 300 project folders is about 50 ms, and under load it may not finish inside it).
  const firstAfter = async (TT, askOnce) => {
    const a = await askOnce(), code = ((a.body || {}).refusedCode || {}).code || null, cards = ((a.body || {}).messages || []).length;
    if (a.code === 200 && cards > 0) return { ok: true, road: 'served', said: `served at once (200, ${cards} cards)` };
    if (a.code === 503 && code === 'walk-unfinished' && a.walking > 0) {
      const end = Date.now() + 10000; while (TT.stats().walking > 0 && Date.now() < end) await sleep(10);
      const ended = TT.stats().walking === 0, k0 = TT.stats().kept, b = ended ? await askOnce() : null, k1 = TT.stats().kept, bCards = b ? ((b.body || {}).messages || []).length : 0;
      return { ok: ended && b.code === 200 && bCards > 0 && k1 === k0 + 1, road: 'unfinished', said: `told «unfinished» while its own walk went (${a.walking} walking at its answer); ${ended ? `at that walk's end the next ask ${b.code}, ${bCards} cards, by the kept place ${k1 - k0}` : 'its walk did not end within 10 s'}` };
    }
    return { ok: false, road: 'refused', said: `${a.code} ${code || '-'} «${(a.body || {}).refused || ''}» (${a.walking} walking at its answer)` };
  };
  const within = (p, ms) => Promise.race([p, sleep(ms).then(() => ({ late: true }))]);
  try {
    T._resetForTest(); T._setFindBoundForTest(200);
    stall();
    let t0 = Date.now();
    const r1 = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: BW });
    const ms1 = Date.now() - t0;
    t0 = Date.now();
    const r2 = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: BW });
    const ms2 = Date.now() - t0;
    const H = hub(require(WSH_PATH));
    const at = await attachOf(H, BW);
    const looks = rootLooks;
    const back = await returned(T, gate); gate = null;
    const first = await firstAfter(T, () => askAt({ claudeSessionId: SID, cwd: CWD, agentId: BW }, T));
    ok(r1.code === 503 && /the projects folder did not answer within 0\.2 s/.test(r1.body.refused || ''), `a stalled listing of the projects folder: the route answers BY NAME at the bound (${r1.code}, «${r1.body.refused}», ${ms1} ms)`);
    // «at once» by the census, never a clock: the mark's own refusal (not the bound's) and one listing of the folder in all
    ok(r2.code === 503 && /did not answer \(a look there is still out\)/.test(r2.body.refused || '') && looks === 1, `…the next ask while that look is out starts NO second one (${looks} listing of the projects folder in all) and is refused by name at once, by the mark («${r2.body.refused}», ${ms2} ms)`);
    ok(!!at.frame && /did not answer/.test(at.frame.loadRefused || ''), `…the attach too, by name: «${(at.frame || {}).loadRefused}»`);
    ok(back.settled && back.looks === 1 && back.marked === 0, `the stalled look's return clears its mark: its own listing settled ${back.ms} ms after the release and its folder's mark was gone right after it (${back.marked} marked) — read as the product states it, never a count`, back);
    ok(first.ok, `the first ask after the look returned is never refused by the mark: served, or told «unfinished» only while its own walk truly goes and then served at that walk's end from the place it kept (${first.road}: ${first.said})`, first);
    // RED: today's finder — no bound, no count of its looks — planted in a copy
    const HSRC = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
    const unbounded = MUT.load('src/server/subagent-transcript.js', anchored(anchored(anchored(HSRC,
      '  const got = await Promise.race([walk.p, late]);\n', '  const got = await walk.p;\n', 'the find\'s bound'),
      '  let walk = _walks.get(ask);\n', '  let walk = null;\n', 'an ask joins the walk going on'),
      '  ctx.look = (p, fn) => {\n', '  ctx.look = (p, fn) => Promise.resolve().then(fn);\n  ctx.counted = (p, fn) => {\n', 'the counted looks'), 'find-unbounded');
    rootLooks = 0; stall();
    const u1 = unbounded.agentTranscript({ claudeSessionId: SID, agentId: BW, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ });
    const u2 = unbounded.agentTranscript({ claudeSessionId: SID, agentId: BW, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ });
    const [a1, a2] = await Promise.all([within(u1, 600), within(u2, 600)]);
    const stacked = rootLooks;
    gate.release(); gate = null;
    await Promise.all([u1, u2]);
    ok(a1.late && a2.late && stacked === 2, `RED CONTROL: today's finder never answers while the folder is stalled (neither ask in 0.6 s) and stacks a second look on it (${stacked}) — the legs above would be RED`);
    // PLACED (r5222): the first ask after the look returned is told «unfinished» at will — the listing ordered with the agent's folder
    // LAST and each look of a project folder 1 ms slower, so its own walk (about 300 looks) goes past the suite's 0.2 s bound — the
    // road taken only on the product's word, its witness the walk count at its answer; served at that walk's end from its kept place.
    // THE WALK's ONE-AFTER-ANOTHER DEPENDENCY (round w31efc5a5's should, r6027): this placement rests on the product's walk looking at the
    // project folders ONE AFTER ANOTHER (src/server/subagent-transcript.js findWithin awaits each look) — 300 looks × 1 ms pass 0.2 s only
    // so. A walk made concurrent would answer «served» here: a red BY NAME (the leg says the road it took), never a silent green.
    // THE SLOWDOWN's WITNESS (same round, r6027): the slowed looks are COUNTED; a placement that reached no look of the walk did not
    // form — a counted named skip, never judged
    T._resetForTest(); T._setFindBoundForTest(200); rootLooks = 0; stall();
    await askAt({ claudeSessionId: SID, cwd: CWD, agentId: BW }, T);
    const backP = await returned(T, gate); gate = null;
    const farDir = cwdToProjectDir(OTHER_CWD), rp0 = fs.promises.realpath;
    let slowed = 0;
    order = (dirs) => [...dirs.filter((d) => String(d) !== farDir), ...dirs.filter((d) => String(d) === farDir)];
    fs.promises.realpath = function (q, ...a) { if (String(q).startsWith(PROJ + path.sep)) { slowed++; return sleep(1).then(() => rp0.call(fs.promises, q, ...a)); } return rp0.call(this, q, ...a); };
    let placed; try { placed = await firstAfter(T, () => askAt({ claudeSessionId: SID, cwd: CWD, agentId: BW }, T)); } finally { fs.promises.realpath = rp0; order = null; }
    if (slowed === 0) console.log(`  ⊘ SKIP ⑩ PLACED: the slowdown reached no look of the walk (0 slowed looks of the project folders) — the placement did not form, so the «unfinished» road is not judged here (${placed.said})`);
    else ok(backP.marked === 0 && placed.ok && placed.road === 'unfinished', `PLACED (each look 1 ms slower — ${slowed} slowed looks of the walk —, the agent's folder listed last): the first ask after the look returned is told «unfinished» while its own walk goes, and is served at that walk's end from the place it kept (${placed.said})`, { placed, slowed });
    // RED CONTROL (r5222, the mark's law): a copy whose mark never clears when its look returns — its first ask after the return is
    // refused by the mark, and the return's own leg reads it marked
    const stays = MUT.load('src/server/subagent-transcript.js', anchored(HSRC, ' out.lp.then(clear, clear); };\n', ' };\n', 'the mark clears when its look returns'), 'find-mark-stays');
    stays._resetForTest(); stays._setFindBoundForTest(200); rootLooks = 0; stall();
    const askS = async () => { const r = await stays.agentTranscript({ claudeSessionId: SID, agentId: BW, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ }); return { code: r.fp ? 200 : 503, body: { messages: r.records || [], refused: r.refused, refusedCode: r.said }, walking: stays.stats().walking }; };
    await askS();
    const backS = await returned(stays, gate); gate = null;
    const firstS = await firstAfter(stays, askS);
    ok(backS.settled && backS.marked === 1 && !firstS.ok && firstS.road === 'refused' && /a look there is still out/.test(firstS.said), `RED CONTROL: a copy whose mark never clears — its look settled ${backS.ms} ms after the release, its folder still marked (${backS.marked}), and the first ask after it is refused by the mark (${firstS.said}) — the two legs above would be RED`, { backS, firstS });
    stays._resetForTest();
  } finally { if (gate) gate.release(); fs.promises.readdir = hooked; T._resetForTest(); }
}

console.log('⑫ THE REFUSALS\' WORDS (主开发 r3103 (4)) — every code the hub sends is worded by the page, with zh and ja');
{
  const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
  const HELPER = read('src/server/subagent-transcript.js'), WSH = read('src/ws-handler.js'), CV = read('src/lib/chat-view.js');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const codesOf = (src) => [...new Set([...src.matchAll(/\bcode: '([a-z-]+)'/g)].map((m) => m[1]))];
  const tableOf = (src) => { const a = src.indexOf('const SUBAGENT_REFUSED = {'), b = src.indexOf('\n};', a); return a < 0 || b < 0 ? {} : Object.fromEntries([...src.slice(a, b).matchAll(/^  '([a-z-]+)': \([^)]*\) => t\('((?:[^'\\]|\\.)*)'/gm)].map((m) => [m[1], m[2]])); };
  const census = (hubSrcs, cv) => {
    const sent = [...new Set(hubSrcs.flatMap(codesOf))], table = tableOf(cv);
    const noRow = sent.filter((c) => !(c in table));
    const noWords = Object.entries(table).filter(([, key]) => !ZH.includes(JSON.stringify(key) + ':') || !JA.includes(JSON.stringify(key) + ':')).map(([c]) => c);
    return { sent, rows: Object.keys(table).length, noRow, noWords };
  };
  // the attach's own block only (the rest of ws-handler sends codes of its own frames)
  const WSH_SUB = (() => { const a = WSH.indexOf("const aimedOf = require('./server/subagent-transcript')"), b = WSH.indexOf('loadRefusedCode', a); return a >= 0 && b > a ? WSH.slice(a, b) : 'THE SUB-AGENT BLOCK'; })();
  const c = census([HELPER, WSH_SUB], CV);
  ok(c.sent.length >= 10 && !c.noRow.length && !c.noWords.length, `every refusal code the hub sends (${c.sent.length}: ${c.sent.join(', ')}) has its row in the page's table (${c.rows}) and its words in zh and ja${c.noRow.length ? ' — NO ROW: ' + c.noRow.join(', ') : ''}${c.noWords.length ? ' — NO zh/ja: ' + c.noWords.join(', ') : ''}`);
  const planted = census([HELPER + "\nconst zz = { code: 'zz-planted' };", WSH_SUB], CV);
  ok(planted.noRow.length === 1 && planted.noRow[0] === 'zz-planted', `CONTROL: a code planted in the hub with no row in the page's table is caught by name (${planted.noRow.join(', ')})`);
  // the doors send the code beside the words
  T._resetForTest();
  const H = hub(require(WSH_PATH));
  const aimedA = await attachOf(H, '/../../x', {}), otherA = await attachOf(H, 'abc125', { sid: 'thread-of-a-codex-parent', more: { backend: 'codex' } }), noneA = await attachOf(H, 'abc126', { sid: '' });
  const codeOf = (r) => ((r && r.frame && r.frame.loadRefusedCode) || {});
  const aimedR = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: '/../../x' });
  ok(codeOf(aimedA).code === 'agent-shape' && codeOf(otherA).code === 'other-harness' && (codeOf(otherA).vars || {}).harness === 'Codex' && codeOf(noneA).code === 'no-conversation' && (aimedR.body.refusedCode || {}).code === 'agent-shape',
    `the attach sends the code beside the words (${codeOf(aimedA).code}, ${codeOf(otherA).code} ${J(codeOf(otherA).vars)}, ${codeOf(noneA).code}); the route too (${J(aimedR.body.refusedCode)})`);
}

console.log('⑬ THE CONVERSATION → PROJECT FOLDER INDEX (主开发 r2446 / r2736) — one known place before any walk: the look\'s by-product and the finds\' own');
{
  T._resetForTest();
  const realRd = fs.promises.readdir;
  let rootLists = 0;
  fs.promises.readdir = function (p, ...a) { if (p === PROJ) rootLists++; return realRd.call(fs.promises, p, ...a); };
  try {
    // a workflow's sibling agents in ANOTHER project folder (the conversation began elsewhere; the viewer names the cwd's folder)
    const SID_W = '0b5e7c1a-5555-4666-8777-988899990000', WFOLDER = cwdToProjectDir('/home/userL/work/wf-elsewhere');
    const WRUN = path.join(PROJ, WFOLDER, SID_W, 'subagents', 'workflows', 'wf_run9');
    fs.mkdirSync(WRUN, { recursive: true });
    const SIB = ['a00000000000aa01', 'a00000000000aa02', 'a00000000000aa03', 'a00000000000aa04'];
    for (const id of SIB) agent(WRUN, id, 0.02);
    const served = (r) => r && r.code === 200 && (r.body.messages || []).length > 0;
    const first = await ASK(ROUTE, { claudeSessionId: SID_W, cwd: CWD, agentId: SIB[0] });
    const l1 = rootLists;
    const second = await ASK(ROUTE, { claudeSessionId: SID_W, cwd: CWD, agentId: SIB[1] });
    const l2 = rootLists - l1;
    ok(served(first) && l1 === 1 && served(second) && l2 === 0 && T.stats().indexHit === 1 && T.conversationFolderOf(SID_W) === WFOLDER,
      `a workflow's sibling agents in another project folder: the first found by the walk (${l1} listing of the projects root), the next at the ONE known place the index kept (${l2} listings)`);
    // RED: a copy that never asks the index walks the projects root again for the next sibling
    const HSRC = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
    const noIndex = MUT.load('src/server/subagent-transcript.js', anchored(HSRC, '  const known = _convFolders.get(sid);\n', '  const known = null;\n', 'the index asked'), 'no-index');
    const nopts = (id) => ({ claudeSessionId: SID_W, agentId: id, exactDir: path.join(PROJ, cwdToProjectDir(CWD)), root: PROJ });
    await noIndex.agentTranscript(nopts(SIB[0]));
    const n0 = rootLists;
    await noIndex.agentTranscript(nopts(SIB[1]));
    ok(rootLists - n0 >= 1, `RED CONTROL: a copy that never asks the index walks the projects root again for the next sibling (${rootLists - n0}) — the leg above would be RED`);
    // the hub's workflow look notes every conversation folder it lists anyway (a poll of a run it cannot place starts it)
    T._resetForTest();
    const Smod = require(path.join(REPO, 'src/routes/sessions.js'));
    const wfLayer = Smod.router.stack.find((x) => x.route && x.route.path === '/api/workflow');
    const WF = wfLayer.route.stack[0].handle;
    await ASK(WF, { runId: 'wf_nowhere13', claudeSessionId: SID, cwd: CWD });
    for (let i = 0; i < 300 && T.conversationFolderOf(SID_W) === null; i++) await sleep(10);   // (a count: until the look has listed the project folders)
    const learned = T.conversationFolderOf(SID_W), indexed = T.stats().conversations;
    rootLists = 0;
    const third = await ASK(ROUTE, { claudeSessionId: SID_W, cwd: CWD, agentId: SIB[2] });
    ok(learned === WFOLDER && indexed >= 1 && served(third) && rootLists === 0,
      `the hub's workflow look notes the conversation folders it lists anyway (${indexed} known, ${SID_W.slice(0, 8)}… in ${learned}), so a sibling never asked before is found at the one known place (${rootLists} listings of the projects root)`);
    // a STALE entry costs that one look: the walk follows, finds it, and corrects the index
    T.noteConversationFolder(SID_W, '-home-userL-proj-0007');
    const m0 = T.stats().indexMiss;
    const fourth = await ASK(ROUTE, { claudeSessionId: SID_W, cwd: CWD, agentId: SIB[3] });
    ok(served(fourth) && T.stats().indexMiss === m0 + 1 && T.conversationFolderOf(SID_W) === WFOLDER, `a stale entry costs one look: the walk follows, finds the agent (${fourth.code}) and corrects the index (${T.conversationFolderOf(SID_W)})`);
    ok(!T.noteConversationFolder('not-a-uuid', WFOLDER) && !T.noteConversationFolder(SID_W, '../x') && T.conversationFolderOf(SID_W) === WFOLDER, 'the index takes only a conversation id of the CLI\'s shape and one folder name');
  } finally { fs.promises.readdir = realRd; T._resetForTest(); }
}

console.log('§T THE HEAVY TWIN HOLDS ⑥ AND ⑩b (主开发 r3142) — the 37 MB whole read and the placed slow walks, moved verbatim');
{
  const twinRel = 'scripts/test-subagent-transcript-heavy.mjs';
  const twin = fs.existsSync(path.join(REPO, twinRel)) ? fs.readFileSync(path.join(REPO, twinRel), 'utf-8') : '';
  const here = fs.readFileSync(fileURLToPath(import.meta.url), 'utf-8');
  const MOVED = ["console.log('⑥ WHOLE", "console.log('⑩b THE BOUND"];
  ok(MOVED.every((h) => twin.split(h).length === 2) && MOVED.every((h) => here.split(h).length === 2), `§T the heavy twin holds the ${MOVED.length} moved legs (⑥, ⑩b), once each, and this file runs neither`);
  const ciSrc = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  ok(twin.includes("require(path.join(REPO, 'src/server/subagent-transcript.js'))") && twin.includes("require(path.join(REPO, 'src/routes/sessions.js'))") && /\{ name: 'test-subagent-transcript-heavy', tier: 'heavy'/.test(ciSrc),
    '§T the twin reads the helper and the route (its heavy row in scripts/ci.mjs, selected by the helper\'s file and its own)');
}

console.log('⑧ THE READ CANNOT BE AIMED (主开发 r2865) — whatever a caller sends, only a transcript inside that conversation\'s own subagents folder');
{
  T._resetForTest();
  const said = (w, i) => ({ type: i % 2 ? 'assistant' : 'user', uuid: `${w}-${i}`, timestamp: new Date(Date.UTC(2026, 10, 23, 3, 0, i)).toISOString(), message: { role: i % 2 ? 'assistant' : 'user', content: [{ type: 'text', text: `${w} line ${i}` }] } });
  const write = (fp, w) => { fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, [0, 1, 2, 3].map((i) => J(said(w, i)) + '\n').join('')); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: `${w} meta` })); return fp; };
  const SID_B = '0b5e7c1a-2222-4333-8444-955566667777', B9 = 'b0000000000000b9', OWN = 'e00000000000000e', WF = 'f0000000000000f1', LINKED = 'e0000000000000e7', META_LINKED = 'e0000000000000e8';   // ids no other leg wrote (⑦'s e1 / e2 sit in another folder: the walk would find them)
  const DIR = path.join(PROJ, cwdToProjectDir(CWD));
  write(path.join(DIR, SID_B, 'subagents', `agent-${B9}.jsonl`), 'WORDS-OF-CONVERSATION-B');
  const OUT = write(path.join(HOME, 'outside', 'secret.jsonl'), 'WORDS-OUTSIDE-EVERY-CONVERSATION');
  write(path.join(SUB, `agent-${OWN}.jsonl`), 'plum-own-words-of-A');
  write(path.join(SUB, 'workflows', 'wf_run1', `agent-${WF}.jsonl`), 'plum-workflow-words-of-A');
  fs.symlinkSync(OUT, path.join(SUB, `agent-${LINKED}.jsonl`));   // a link inside A's subagents folder that leads out
  write(path.join(SUB, `agent-${META_LINKED}.jsonl`), 'plum-meta-linked-of-A');
  fs.rmSync(path.join(SUB, `agent-${META_LINKED}.meta.json`)); fs.symlinkSync(OUT.replace('.jsonl', '.meta.json'), path.join(SUB, `agent-${META_LINKED}.meta.json`));
  const text = (r) => J(r && r.body);
  // the verifier's table (its geometry: the cwd's folder sits right under the projects root)
  const toB = '/' + '../'.repeat(3) + `${SID_B}/subagents/agent-${B9}`, toOut = '/' + '../'.repeat(6) + 'outside/secret', toNone = '/' + '../'.repeat(6) + 'outside/nothing-here';
  const own = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: OWN });
  const wf = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: WF });
  const walked = await ASK(ROUTE, { claudeSessionId: SID, agentId: OWN });
  ok(own.code === 200 && text(own).includes('plum-own-words-of-A') && wf.code === 200 && text(wf).includes('plum-workflow-words-of-A') && walked.code === 200 && text(walked).includes('plum-own-words-of-A'), `the honest asks answer as today: a plain sub-agent, a workflow run's agent, the walked road with no working directory (${own.code} / ${wf.code} / ${walked.code})`);
  for (const [name, q, w] of [
    ['an agent id climbing into conversation B', { claudeSessionId: SID, cwd: CWD, agentId: toB }, 'WORDS-OF-CONVERSATION-B'],
    ['an agent id climbing out of the projects folder', { claudeSessionId: SID, cwd: CWD, agentId: toOut }, 'WORDS-OUTSIDE'],
    ['the same on the walked road (no cwd)', { claudeSessionId: SID, agentId: toOut }, 'WORDS-OUTSIDE'],
    ['a conversation id with a parent step («A/../B»)', { claudeSessionId: `${SID}/../${SID_B}`, cwd: CWD, agentId: B9 }, 'WORDS-OF-CONVERSATION-B'],
  ]) {
    const r = await counted(() => ASK(ROUTE, q));
    ok(r.code === 400 && !!r.body.refused && !text(r).includes(w) && ASYNC.length + SYNC.length === 0, `the route, ${name}: refused by name before any file call (${r.code}, «${String(r.body.refused || '').slice(0, 64)}», ${ASYNC.length + SYNC.length} file calls)`);
  }
  const rOut = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: toOut }), rNone = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: toNone });
  ok(rOut.code === rNone.code && text(rOut).length === text(rNone).length, `an aimed ask tells nothing of whether a file exists (outside / missing: ${rOut.code} / ${rNone.code}, ${text(rOut).length} / ${text(rNone).length} bytes)`);
  const rLink = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: LINKED }), rMissing = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: 'e0000000000000e9' });
  ok(rLink.code === 200 && !text(rLink).includes('WORDS-OUTSIDE') && text(rLink) === text(rMissing) && T.stats().outside >= 1, `a link inside A's subagents folder that leads out is no place: answered as a missing agent (${rLink.code}, ${(rLink.body.messages || []).length} messages; judged outside ${T.stats().outside})`);
  const rMeta = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: META_LINKED });
  ok(rMeta.code === 200 && text(rMeta).includes('plum-meta-linked-of-A') && !text(rMeta).includes('WORDS-OUTSIDE') && J(rMeta.body.meta) === '{}', `a meta file that is a link leading out is not read: the transcript answers, its meta empty (${J(rMeta.body.meta)})`);
  const H = hub(require(WSH_PATH));
  const at = await counted(() => attachOf(H, toOut));
  ok(!!at.frame && /agent id is not one the CLI gives/.test(at.frame.loadRefused || '') && !J(at.frame).includes('WORDS-OUTSIDE') && ASYNC.length + SYNC.length === 0, `the attach of «sub-agent-/../…/outside/secret»: refused by name, nothing read (${ASYNC.length + SYNC.length} file calls, «${String((at.frame || {}).loadRefused || '').slice(0, 64)}»)`);
  const atLink = await attachOf(H, LINKED), atOwn = await attachOf(H, OWN);
  ok(!!atLink.frame && (atLink.frame.messages || []).length === 0 && !J(atLink.frame).includes('WORDS-OUTSIDE') && !!atOwn.frame && J(atOwn.frame.messages).includes('plum-own-words-of-A'), 'the attach: a link that leads out answers as a missing agent; A\'s own agent answers as today');
  const third = await T.readAgentTranscript(OUT);
  ok(!!third.refused && !third.records, `the reader reads only a path the helper judged: a path handed straight in is refused («${third.refused}»)`);
  // RED: the helper before r2865 (no shape test, no real-path judge, the meta read as found), planted in a copy
  const HSRC = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
  const lawless = MUT.load('src/server/subagent-transcript.js',
    anchored(anchored(anchored(HSRC,
      '  const shape = idsRefusalOf(opts.claudeSessionId, opts.agentId);\n', '  const shape = null;   /* stale-pins: kept — the helper before r2865, planted as leg ⑧\'s RED control */\n', 'the shape test'),
      '  if (!inside) { _stats.outside++; return null; }\n', '', 'the real-path judge'),
      "fsp.realpath(metaPath).then((r) => (r === metaPath ? (metaRead || readJudged)(metaPath) : null))", "Promise.resolve().then(() => (metaRead || ((p) => fsp.readFile(p, 'utf-8')))(metaPath))", 'the meta judge'), 'lawless');   // stale-pins: kept — the helper's meta read before r2865, planted as leg ⑧'s RED control
  const lB = await lawless.agentTranscript({ claudeSessionId: SID, agentId: toB, exactDir: DIR, root: PROJ });
  const lOut = await lawless.agentTranscript({ claudeSessionId: SID, agentId: toOut, root: PROJ });
  const lLink = await lawless.agentTranscript({ claudeSessionId: SID, agentId: LINKED, exactDir: DIR, root: PROJ });
  const lMeta = await lawless.agentTranscript({ claudeSessionId: SID, agentId: META_LINKED, exactDir: DIR, root: PROJ });
  ok(J(lB.records).includes('WORDS-OF-CONVERSATION-B') && J(lOut.records).includes('WORDS-OUTSIDE') && J(lLink.records).includes('WORDS-OUTSIDE') && J(lMeta.meta).includes('WORDS-OUTSIDE'), 'RED CONTROL: a copy without the shape test and the real-path judge returns conversation B\'s words, the outside file\'s (on the walked road too, and through the link) and the linked meta — the legs above would be RED');
}

console.log('⑪ A PROJECT FOLDER THAT IS ITSELF A LINK (主开发 r2991) — judged below its own real path: its own sub-agent shows, a way out of it does not');
{
  T._resetForTest();
  const said = (w, i) => ({ type: i % 2 ? 'assistant' : 'user', uuid: `${w}-${i}`, timestamp: new Date(Date.UTC(2026, 10, 23, 7, 0, i)).toISOString(), message: { role: i % 2 ? 'assistant' : 'user', content: [{ type: 'text', text: `${w} line ${i}` }] } });
  const write = (fp, w) => { fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, [0, 1, 2, 3].map((i) => J(said(w, i)) + '\n').join('')); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: `${w} meta` })); return fp; };
  const LCWD = '/home/userL/work/linked', SID_L = '0b5e7c1a-3333-4444-8555-966677778888', SID_O = '0b5e7c1a-4444-4555-8666-977788889999';
  const DISK = path.join(HOME, 'other-disk'), REALP = path.join(DISK, 'proj'), LINKP = path.join(PROJ, cwdToProjectDir(LCWD));
  fs.mkdirSync(REALP, { recursive: true }); fs.symlinkSync(REALP, LINKP);   // the project folder on other storage: a link under the projects root
  const L1 = 'f1000000000000a1', L2 = 'f1000000000000a2', L3 = 'f1000000000000a3';
  write(path.join(REALP, SID_L, 'subagents', `agent-${L1}.jsonl`), 'plum-linked-folder-own-words');
  const OUT = write(path.join(DISK, 'secret.jsonl'), 'WORDS-OUT-OF-THE-LINKED-FOLDER');
  fs.symlinkSync(OUT, path.join(REALP, SID_L, 'subagents', `agent-${L2}.jsonl`));   // a link inside its subagents folder that points out
  write(path.join(DISK, 'other-proj', SID_O, 'subagents', `agent-${L3}.jsonl`), 'WORDS-OF-ANOTHER-CONVERSATION');
  fs.symlinkSync(path.join('..', '..', '..', 'other-proj', SID_O, 'subagents', `agent-${L3}.jsonl`), path.join(REALP, SID_L, 'subagents', `agent-${L3}.jsonl`));   // another conversation's file, through the linked folder's parent
  const text = (r) => J(r && r.body);
  const ownR = await ASK(ROUTE, { claudeSessionId: SID_L, cwd: LCWD, agentId: L1 });
  const walkR = await ASK(ROUTE, { claudeSessionId: SID_L, agentId: L1 });
  const H = hub(require(WSH_PATH));
  const ownA = await attachOf(H, L1, { sid: SID_L, cwd: LCWD });
  // the live watcher on the same conversation (its finder: the helper's, shared, no workflows)
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const CSM = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js'));
  const CS = fs.readFileSync(path.join(REPO, 'src/server/stdout/claude-stream-json.js'), 'utf-8');
  const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
  for (const part of (/const \{([^}]*)\} = engine;/.exec(CS) || ['', ''])[1].split(',')) { const name = part.split(':')[0].replace(/\/\/.*$/, '').trim(); if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = () => {}; }
  const active = new Map(), bcast = [];
  const { attach } = CSM.create({ activeSessions: active, engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(HOME, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } });
  const ws = { mode: 'chat', backend: 'claude', name: 'linked', cwd: LCWD, host: null, claudeSessionId: SID_L, backendSessionId: SID_L, sockName: 'cw-linked', buffer: '', createdAt: Date.now(), _webuiId: 'sess-linked', _taskRecords: {} };
  ws._normalizer = new MessageManager('sess-linked'); active.set('sess-linked', ws);
  quiet(); try { attach(ws, 'sess-linked', { data: null, onData() {}, onExit() {} }, { feedLive: N.feedLive, broadcastToSession: (x, id, m) => bcast.push(m), broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} }); ws._startSubagentWatcher(`tu-${L1}`, L1); } finally { loud(); }
  const watched = () => bcast.filter((m) => m.type === 'subagent-message' && m.parentToolUseId === `tu-${L1}`).length;
  for (let i = 0; i < 300 && !watched(); i++) await sleep(10);
  const told = watched();
  for (const w of (ws.subagentWatchers || new Map()).values()) { try { if (w && w.retry) clearTimeout(w.retry); if (w && w.watcher && w.watcher.close) w.watcher.close(); } catch { } }
  active.clear();
  ok(ownR.code === 200 && text(ownR).includes('plum-linked-folder-own-words') && walkR.code === 200 && text(walkR).includes('plum-linked-folder-own-words') && !!ownA.frame && J(ownA.frame.messages).includes('plum-linked-folder-own-words') && told > 0,
    `a project folder that is a link to other storage still shows its own sub-agent: the route (${ownR.code}), the walked road (${walkR.code}), the attach (${ownA.frame ? (ownA.frame.messages || []).length : 'none'} cards) and the live watcher (${told} told)`);
  const outR = await ASK(ROUTE, { claudeSessionId: SID_L, cwd: LCWD, agentId: L2 }), othR = await ASK(ROUTE, { claudeSessionId: SID_L, cwd: LCWD, agentId: L3 }), noneR = await ASK(ROUTE, { claudeSessionId: SID_L, cwd: LCWD, agentId: 'f1000000000000a9' });
  ok(outR.code === 200 && !text(outR).includes('WORDS-OUT') && text(outR) === text(noneR), `…a link inside its subagents folder that points out answers as a missing agent (${outR.code}, ${(outR.body.messages || []).length} messages)`);
  ok(othR.code === 200 && !text(othR).includes('WORDS-OF-ANOTHER') && text(othR) === text(noneR), `…another conversation's file reached through the linked folder's parent answers as a missing agent (${othR.code}, ${(othR.body.messages || []).length} messages)`);
  // RED 1: the judge against the real PROJECTS ROOT (05d3d860d), planted in a copy: the linked folder's own agent is no place
  const HSRC = fs.readFileSync(path.join(REPO, 'src/server/subagent-transcript.js'), 'utf-8');
  const rootJudge = MUT.load('src/server/subagent-transcript.js', anchored(HSRC, '  const inside = await insideOwn(p, real, sid, want, L, ctx);\n',
    "  const realRoot = await fsp.realpath(projectsRoot()).catch(() => null), rel = realRoot ? path.relative(realRoot, real) : '', parts = rel && !path.isAbsolute(rel) ? rel.split(path.sep) : [];\n  const inside = parts.length > 0 && parts[0] !== '..' && parts[1] === sid && parts[2] === 'subagents' && ((parts.length === 4 && parts[3] === want) || (parts.length === 6 && parts[3] === 'workflows' && parts[5] === want));\n",   // stale-pins: kept — the 05d3d860d judge, planted as ⑪'s RED control
    'the judge below the project folder'), 'root-judge');
  const rj = await rootJudge.agentTranscript({ claudeSessionId: SID_L, agentId: L1, exactDir: LINKP, root: PROJ });
  ok(!rj.fp, `RED CONTROL: the judge against the real projects root answers the linked folder's own agent as no place (found ${rj.fp}) — the leg above would be RED`);
  // RED 2: no judge at all — the link out and the other conversation's file are read
  const noJudge = MUT.load('src/server/subagent-transcript.js', anchored(HSRC, '  if (!inside) { _stats.outside++; return null; }\n', '', 'the judge'), 'no-judge');
  const n2 = await noJudge.agentTranscript({ claudeSessionId: SID_L, agentId: L2, exactDir: LINKP, root: PROJ }), n3 = await noJudge.agentTranscript({ claudeSessionId: SID_L, agentId: L3, exactDir: LINKP, root: PROJ });
  ok(J(n2.records).includes('WORDS-OUT-OF-THE-LINKED-FOLDER') && J(n3.records).includes('WORDS-OF-ANOTHER-CONVERSATION'), 'RED CONTROL: a copy with no judge reads the link out and the other conversation\'s file — the two legs above would be RED');
  // r2991 (b): the attach's words fit the cause
  const codexA = await attachOf(H, 'abc123', { sid: 'thread-of-a-codex-parent', more: { backend: 'codex' } });
  const noSidA = await attachOf(H, 'abc124', { sid: '' });
  ok(/its parent is a Codex conversation/.test((codexA.frame || {}).loadRefused || '') && /no conversation was named/.test((noSidA.frame || {}).loadRefused || ''), `the attach's words fit the cause: a parent of another harness («${(codexA.frame || {}).loadRefused}»), no conversation named («${(noSidA.frame || {}).loadRefused}»)`);
  // lens 3: an aimed conversation id with a REMOTE parent asks no remote pull (the release pulled with the id unchecked)
  let pulls = 0;
  const hostsStub = { fetchAgentJsonl: async () => { pulls++; return null; } };
  const HR = hub(require(WSH_PATH), { hosts: hostsStub });
  await attachOf(HR, 'b1', { sid: `${SID}/../${SID_L}`, more: { hostId: 'machine-x' } });
  const okPulls = pulls;
  const WSRC = fs.readFileSync(WSH_PATH, 'utf-8');
  const unguarded = MUT.load('src/ws-handler.js', anchored(WSRC, 'if (!aimed && subHost && hosts && /^[\\w-]+$/.test(agentId)) {', 'if (subHost && hosts && /^[\\w-]+$/.test(agentId)) {', 'the pull asks the shape first'), 'pull-unguarded');   // stale-pins: kept — the release's unguarded pull, planted as ⑪'s RED control
  await attachOf(hub(unguarded, { hosts: hostsStub }), 'b1', { sid: `${SID}/../${SID_L}`, more: { hostId: 'machine-x' } });
  ok(okPulls === 0 && pulls === 1, `an aimed conversation id with a remote parent asks NO remote pull (${okPulls}); RED CONTROL: the pull unguarded asks it (${pulls - okPulls})`);
  T._resetForTest();
}

console.log('⑭ THE HELPER WATCH (incident hotfix H3, 主开发 r6977 / r6980): a restore re-arms a running helper FROM ITS END — its earlier records counted, never re-told');
{
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const CS_PATH = path.join(REPO, 'src/server/stdout/claude-stream-json.js');
  const CS = fs.readFileSync(CS_PATH, 'utf-8');
  const harness = (consumer) => {
    const csSrc = fs.readFileSync(CS_PATH, 'utf-8');
    const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
    for (const part of (/const \{([^}]*)\} = engine;/.exec(csSrc) || ['', ''])[1].split(',')) { const name = part.split(':')[0].replace(/\/\/.*$/, '').trim(); if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = () => {}; }
    const activeSessions = new Map();
    const { attach } = consumer.create({ activeSessions, engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'control_cancel_request']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(HOME, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } });
    const bcast = [];
    const helpers = { feedLive: N.feedLive, broadcastToSession: (x, id, m) => bcast.push(m), broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} };
    const session = (k, extra = {}) => { const id = `sess-w${k}`; const s = { ...extra, mode: 'chat', backend: 'claude', name: 'w', cwd: CWD, host: null, claudeSessionId: SID, backendSessionId: SID, sockName: `cw-w${k}`, buffer: '', createdAt: Date.now(), _webuiId: id, _taskRecords: {} }; s._normalizer = new MessageManager(id); activeSessions.set(id, s); const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} }; quiet(); try { attach(s, id, h, helpers); } finally { loud(); } s.__feed = (rec) => { quiet(); try { h.data(JSON.stringify(rec) + '\n'); } finally { loud(); } }; return s; };
    const told = (agentId) => bcast.filter((m) => m.type === 'subagent-message' && m.parentToolUseId === `tu-${agentId}`).length;
    const close = () => { for (const s of activeSessions.values()) for (const w of (s.subagentWatchers || new Map()).values()) { try { if (w && w.retry) clearTimeout(w.retry); if (w && w.watcher && w.watcher.close) w.watcher.close(); } catch { } } activeSessions.clear(); };
    const said = (agentId) => bcast.filter((m) => m.type === 'subagent-message' && m.parentToolUseId === `tu-${agentId}`).map((m) => m.message && m.message.uuid);
    return { session, told, said, close, frames: () => bcast };
  };
  const HW = 'f0000000000000f2', hw = agent(SUB, HW, 0.4);
  const RECS = fs.readFileSync(hw.fp, 'utf-8').split('\n').filter(Boolean).length;   // every line a user / assistant record
  const TU = `tu-${HW}`, SUBV = `sub-${TU}`;
  const append = (k0, n) => { const out = []; for (let k = 0; k < n; k++) out.push(J({ type: 'assistant', uuid: `n-${k0 + k}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `a new step ${k0 + k}` }] } }) + '\n'); fs.appendFileSync(hw.fp, out.join('')); };
  let k = 40;
  const arm = async (consumer, wait = (H) => H.frames().some((m) => m.type === 'subagent-count')) => {
    const H = harness(consumer), sess = H.session(k++);
    sess._startSubagentWatcher(TU, HW, 0, undefined, { fromEnd: true });
    for (let i = 0; i < 400 && !wait(H); i++) await sleep(10);
    return { H, sess };
  };
  const sizeAt = fs.statSync(hw.fp).size;
  // (1) NO RE-TELLING, NO HEAP: the earlier records are COUNTED and told as ONE frame; no record frame, no sub-view op, nothing kept
  const a1 = await arm(require(CS_PATH));
  const cnt = a1.H.frames().find((m) => m.type === 'subagent-count');
  const recFrames = a1.H.told(HW), opFrames = a1.H.frames().filter((m) => m.type === 'msg' && m.sessionId === SUBV).length;
  ok(!!cnt && cnt.earlier === RECS && cnt.partial === false && recFrames === 0 && opFrames === 0 && !(a1.sess.subagentBuffers.get(TU) || []).length,
    `a re-armed helper of ${RECS} records: ONE count frame (earlier ${cnt && cnt.earlier}), ZERO record frames (${recFrames}), ZERO sub-view ops (${opFrames}), nothing kept`);
  // (2) THE COUNT FIRST, THEN LIVE: a record written after the watch stands is told ONCE, after the count
  append(0, 1);
  for (let i = 0; i < 300 && a1.H.told(HW) < 1; i++) await sleep(10);
  const fr = a1.H.frames(), iCount = fr.findIndex((m) => m.type === 'subagent-count'), iRec = fr.findIndex((m) => m.type === 'subagent-message' && m.parentToolUseId === TU);
  ok(a1.H.told(HW) === 1 && iCount >= 0 && iRec > iCount && (a1.sess.subagentBuffers.get(TU) || []).length === 1, `a live record after the re-arm: told once (${a1.H.told(HW)}), AFTER the count (frames ${iCount} → ${iRec}), kept alone`);
  const liveF = fr[iRec] || {};
  ok(liveF.total === RECS + 1 && liveF.partial === false, `its frame carries the running total (${liveF.total} = the ${RECS} earlier + 1): a page opened after the count frame draws the whole number too`);
  // THE OTHER ROAD (the helper's record on the parent's stdout): the same bound and total, and no view built for nobody
  a1.sess.__feed({ type: 'assistant', parent_tool_use_id: TU, uuid: 's-1', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a step on the parent stream' }] } });
  const sF = a1.H.frames().filter((m) => m.type === 'subagent-message' && m.parentToolUseId === TU).pop() || {};
  ok(sF.total === RECS + 2 && (a1.sess.subagentBuffers.get(TU) || []).length === 2 && !(a1.sess._subNormalizers && a1.sess._subNormalizers.has(TU)),
    `a re-armed helper's record on the parent's stream: total ${sF.total}, kept with the bound's count (${(a1.sess.subagentBuffers.get(TU) || []).length}), no view built until one is opened`);
  a1.H.close();
  // RED, BY THE SEAM (主开发 r7000: setHelperRearm(false) = VIBESPACE_HELPER_REARM=off, the release's re-arm — from offset 0, every
  // record told, and its sub-view's ops, to every page of the parent)
  const CSM = require(CS_PATH);
  CSM.setHelperRearm(false);
  let r1;
  try { r1 = await arm(CSM, (H) => H.told(HW) >= RECS); } finally { CSM.setHelperRearm(true); }
  const relRec = r1.H.told(HW), relOps = r1.H.frames().filter((m) => m.type === 'msg' && m.sessionId === SUBV).length;
  ok(relRec >= RECS && relOps > 0 && !r1.H.frames().some((m) => m.type === 'subagent-message' && 'total' in m), `RED CONTROL (the seam off): the release's re-arm tells every earlier record (${relRec}) and their sub-view ops (${relOps}) to every page, with no total`);
  r1.H.close();
  // THE SEAM's ENVIRONMENT FORM, read once at the hub's start: a hub started with VIBESPACE_HELPER_REARM=off re-arms the release's way
  const envWas = process.env.VIBESPACE_HELPER_REARM;
  process.env.VIBESPACE_HELPER_REARM = 'off';
  let envCS;
  try { envCS = MUT.load('src/server/stdout/claude-stream-json.js', CS, 'env-off', { same: true }); } finally { if (envWas === undefined) delete process.env.VIBESPACE_HELPER_REARM; else process.env.VIBESPACE_HELPER_REARM = envWas; }
  const e1 = await arm(envCS, (H) => H.told(HW) >= RECS);
  const e2 = await arm(envCS, (H) => H.told(HW) >= RECS);   // the word was read at the start: the environment changed since, the road did not
  ok(e1.H.told(HW) >= RECS && !e1.H.frames().some((m) => m.type === 'subagent-count') && e2.H.told(HW) >= RECS, `a hub started with VIBESPACE_HELPER_REARM=off re-arms the release's way (${e1.H.told(HW)} records told, no count frame), and keeps that road after its environment changed`);
  e1.H.close(); e2.H.close();
  // (3) PARTIAL: a count the hub cannot have whole (past its bound) is SAID partial — the card then draws a «+»
  const smallCS = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, 'COUNT_MAX_BYTES = 256 * 1024 * 1024', 'COUNT_MAX_BYTES = 4096', 'the count\'s bound'), 'count-bound');
  const p1 = await arm(smallCS);
  const pc = p1.H.frames().find((m) => m.type === 'subagent-count');
  ok(!!pc && pc.partial === true && pc.earlier < RECS, `a transcript past the count's bound: the count is told PARTIAL (${pc && pc.earlier} of ${RECS}, partial ${pc && pc.partial})`);
  p1.H.close();
  // (4) THE BOUND: a re-armed helper keeps at most 2000 records — the oldest dropped and counted
  const b1 = await arm(require(CS_PATH));
  append(100, 2001);
  for (let i = 0; i < 600 && b1.H.told(HW) < 2001; i++) await sleep(10);
  const kept = (b1.sess.subagentBuffers.get(TU) || []).length, rq = b1.sess._helperRearm && b1.sess._helperRearm.get(TU);
  ok(kept === 2000 && !!rq && rq.trimmed >= 1, `2001 records after the re-arm: ${kept} kept, ${rq && rq.trimmed} dropped and counted (the bound: 2000 records / 8 MiB)`);
  b1.H.close();
  CSM.setHelperRearm(false);   // RED, BY THE SEAM: the release's re-arm keeps every record, the earlier ones too — no bound
  let b2;
  try { b2 = await arm(CSM, (H) => H.told(HW) >= 1); } finally { CSM.setHelperRearm(true); }
  const before = b2.H.told(HW);
  append(3000, 2001);
  for (let i = 0; i < 600 && b2.H.told(HW) < before + 2001; i++) await sleep(10);
  ok((b2.sess.subagentBuffers.get(TU) || []).length >= 2001, `RED CONTROL (the seam off): the release's re-arm keeps every record (${(b2.sess.subagentBuffers.get(TU) || []).length})`);
  b2.H.close();
  // (5) THE VIEWER (the sub-view branch of src/ws-handler.js): a re-armed helper's view answers its WHOLE log — the earlier part from
  // disk joined with the kept records by uuid — and, when the disk cannot be read, SAYS how many earlier records it does not show
  const viewerOf = async (WSH, agentIdOnDisk) => {
    const amap = new Map();
    const parent = { mode: 'chat', backend: 'claude', cwd: CWD, claudeSessionId: SID, backendSessionId: SID, clients: new Map(), subagentBuffers: new Map([[TU, [{ type: 'assistant', uuid: 'n-0', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a new step 0' }] } }]]]), _helperRearm: new Map([[TU, { agentId: agentIdOnDisk, earlier: RECS, partial: false, trimmed: 0, bytes: 0, sizes: [] }]]) };
    amap.set('sess-hw', parent);
    const H = hub(WSH, { activeSessions: amap }), sock = H.connect();
    sock.send({ type: 'attach', sessionId: SUBV, parentSessionId: 'sess-hw', claudeSessionId: SID, cwd: CWD });
    for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV); i++) await sleep(25);
    return sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV) || null;
  };
  T._resetForTest();
  const whole = await viewerOf(require(WSH_PATH), HW);
  const WSRC = fs.readFileSync(WSH_PATH, 'utf-8');
  const bufOnly = MUT.load('src/ws-handler.js', anchored(WSRC, '                    if (rq) {\n                      let disk = null;', '                    if (false) {\n                      let disk = null;', 'the re-armed view\'s disk join'), 'buffers-only-view');
  T._resetForTest();
  const shortV = await viewerOf(bufOnly, HW);
  ok(!!whole && !!shortV && whole.totalCount > shortV.totalCount && !whole.earlierNotShown, `the re-armed helper's view answers its whole log (${whole && whole.totalCount} cards: the disk's ${RECS} records joined with the kept one); RED CONTROL: the buffers alone answer ${shortV && shortV.totalCount} — a short log as if whole`);
  T._resetForTest();
  const unread = await viewerOf(require(WSH_PATH), 'f0000000000000ff');   // its transcript is not on disk
  ok(!!unread && unread.earlierNotShown && unread.earlierNotShown.n === RECS, `the disk cannot give the earlier part: the view SAYS ${unread && unread.earlierNotShown && unread.earlierNotShown.n} earlier records are not shown (never a short log as the whole)`);
  // (7) A RECORD KEPT WHILE THE VIEW IS READ: the helper had kept nothing yet; during the view's disk read the watcher keeps one (as it
  // would: a re-armed helper has no view to feed) — the view, once it stands, holds it (RED: the view built without that catch-up)
  const STM = require(path.join(REPO, 'src/server/subagent-transcript.js')), realRead = STM.agentTranscript;
  const lateRec = { type: 'assistant', uuid: 'late-1', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a step kept during the read' }] } };
  const lateView = async (WSH) => {
    const amap = new Map();
    const parent = { mode: 'chat', backend: 'claude', cwd: CWD, claudeSessionId: SID, backendSessionId: SID, clients: new Map(), subagentBuffers: new Map(), _helperRearm: new Map([[TU, { agentId: HW, earlier: RECS, partial: false, trimmed: 0, bytes: 0, sizes: [] }]]) };
    amap.set('sess-late', parent);
    STM.agentTranscript = async (o) => { const r = await realRead(o); parent.subagentBuffers.set(TU, [lateRec]); return r; };
    try {
      const told = [];   // the hub's broadcast (the release's attach never fed a record here: its stand-in had none — the catch-up does)
      const H = hub(WSH, { activeSessions: amap, broadcastToSession: (x, id, m) => told.push(m) }), sock = H.connect();
      sock.send({ type: 'attach', sessionId: SUBV, parentSessionId: 'sess-late', claudeSessionId: SID, cwd: CWD });
      for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV); i++) await sleep(25);
      const at = sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV) || null;
      return { at, held: !!at && JSON.stringify(at.messages || []).includes('a step kept during the read'), set: parent._subNormalizers && parent._subNormalizers.has(TU) };
    } finally { STM.agentTranscript = realRead; }
  };
  T._resetForTest();
  const late = await lateView(require(WSH_PATH));
  const noCatch = MUT.load('src/ws-handler.js', anchored(WSRC, 'if (rq) { const had = new Set(history)', 'if (false) { const had = new Set(history)', 'the catch-up of records kept during the read'), 'no-catch-up');
  T._resetForTest();
  const lateRed = await lateView(noCatch);
  ok(late.held && late.set && !!lateRed.at && !lateRed.held && late.at.totalCount === lateRed.at.totalCount + 1,
    `a record kept while the view read the disk is IN the view (${late.at && late.at.totalCount} cards, the view kept for live records); RED CONTROL: without the catch-up it is lost (${lateRed.at && lateRed.at.totalCount} cards, held ${lateRed.held})`);
  // (8) THE GAP BEFORE THE COUNT (主开发 r7108 MUST 1): the restore marks the helper (PENDING) at the parent's attach — its record on the
  // parent's stream BEFORE the count: kept under the bound, no view built for nobody, its frame drawn «N+»; the viewer opened then reads the
  // disk (the whole log); the count fills the mark in and every record is in the number ONCE (the stream's record, its copy also in the file
  // before the count's end, passed over by its uuid). RED: the tip's road (no mark before the re-arm): a view built for nobody, a short log
  const diskRecs = () => fs.readFileSync(hw.fp, 'utf-8').split('\n').filter(Boolean).length;
  const gapRec = { type: 'assistant', uuid: 'gap-1', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a step on the stream before the count' }] } };
  fs.appendFileSync(hw.fp, J(gapRec) + '\n');   // its copy in the transcript, before the count's end
  const gapBefore = diskRecs();
  const gap = async (consumer, WSH) => {
    const H = harness(consumer), sess = H.session(k++, { _restoreAgentTasks: [{ tuid: TU, agentId: HW }], clients: new Map() });
    sess.__feed({ ...gapRec, parent_tool_use_id: TU });
    const f0 = H.frames().filter((m) => m.type === 'subagent-message' && m.parentToolUseId === TU).pop() || {};
    const pre = { total: f0.total, partial: f0.partial, view: !!(sess._subNormalizers && sess._subNormalizers.has(TU)), kept: (sess.subagentBuffers.get(TU) || []).length };
    const Hh = hub(WSH, { activeSessions: new Map([['sess-gap', sess]]), broadcastToSession: () => { } }), sock = Hh.connect();
    sock.send({ type: 'attach', sessionId: SUBV, parentSessionId: 'sess-gap', claudeSessionId: SID, cwd: CWD });
    for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV); i++) await sleep(25);
    const at = sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV) || null;
    sess._startSubagentWatcher(TU, HW, 0, undefined, { fromEnd: true });
    for (let i = 0; i < 400 && !H.frames().some((m) => m.type === 'subagent-count'); i++) await sleep(10);
    const cnt = H.frames().find((m) => m.type === 'subagent-count') || null;
    H.close();
    return { pre, cards: at && at.totalCount, ens: at && at.earlierNotShown, cnt };
  };
  T._resetForTest();
  const g1 = await gap(require(CS_PATH), require(WSH_PATH));
  const tipCS = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, "    for (const t of (Array.isArray(session._restoreAgentTasks) ? session._restoreAgentTasks : [])) if (t && t.tuid) markRearm(session, t.tuid, t.agentId);\n", '', 'the restore\'s pending mark'), 'no-pending-mark');
  T._resetForTest();
  const g0 = await gap(tipCS, require(WSH_PATH));
  ok(!g1.pre.view && g1.pre.kept === 1 && g1.pre.total === 1 && g1.pre.partial === true && g1.cards > 100 && !g1.ens && g1.cnt && g1.cnt.earlier === gapBefore && g1.cnt.partial === false
    && g0.pre.view && g0.cards < g1.cards && !g0.ens,
    `a record on the parent's stream before the count: no view built (${g1.pre.view}), its frame «${g1.pre.total}+»; the viewer then reads the disk (${g1.cards} cards); the count's number ${g1.cnt && g1.cnt.earlier} = every record once (${gapBefore}); RED CONTROL (no mark before the re-arm): a view built for nobody (${g0.pre.view}), the viewer's short log (${g0.cards} cards) with no sentence`);
  // (9) A FAILED READ's SHORT VIEW (r7108 MUST 2): the read fails — the view says how many it does not show; opened AGAIN, the read still
  // failing, it says it again; the transcript readable now, the next open reads it and answers the whole log; two viewers at once, the first
  // failing, the second reading — the stored view is the whole one. RED: the tip's stored short view served again with no sentence
  const parentOf = () => ({ mode: 'chat', backend: 'claude', cwd: CWD, claudeSessionId: SID, backendSessionId: SID, clients: new Map(), subagentBuffers: new Map([[TU, [{ type: 'assistant', uuid: 'n-0', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a new step 0' }] } }]]]), _helperRearm: new Map([[TU, { agentId: 'f0000000000000ff', earlier: RECS, partial: false, pending: false, told: 1, trimmed: 0, bytes: 0, sizes: [], notShown: null }]]) });
  const openOn = async (WSH, parent) => {
    const Hh = hub(WSH, { activeSessions: new Map([['sess-fr', parent]]), broadcastToSession: () => { } }), sock = Hh.connect();
    sock.send({ type: 'attach', sessionId: SUBV, parentSessionId: 'sess-fr', claudeSessionId: SID, cwd: CWD });
    for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV); i++) await sleep(25);
    return sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBV) || null;
  };
  const reopen = async (WSH) => { const P = parentOf(); const a1 = await openOn(WSH, P); const a2 = await openOn(WSH, P); P._helperRearm.get(TU).agentId = HW; T._resetForTest(); const a3 = await openOn(WSH, P); return { a1, a2, a3 }; };
  T._resetForTest();
  const fread = await reopen(require(WSH_PATH));
  const shortKept = MUT.load('src/ws-handler.js', anchored(anchored(WSRC, "                  let notShown = rq && rq.notShown ? rq.notShown : null;\n", "                  let notShown = null;\n", 'the mark\'s count not shown'), '                  if (!subMM || notShown) {\n', '                  if (!subMM) {\n', 'the short view built again'), 'short-view-kept');
  T._resetForTest();
  const frR = await reopen(shortKept);
  const n0 = (a) => (a && a.earlierNotShown ? a.earlierNotShown.n : null);
  ok(n0(fread.a1) === RECS && n0(fread.a2) === RECS && fread.a3 && !fread.a3.earlierNotShown && fread.a3.totalCount > fread.a1.totalCount && n0(frR.a1) === RECS && frR.a2 && !frR.a2.earlierNotShown && frR.a3 && frR.a3.totalCount === frR.a1.totalCount,
    `a failed read: said at the first open (${n0(fread.a1)}) and AGAIN at the second (${n0(fread.a2)}); readable now, the next open reads it (${fread.a3 && fread.a3.totalCount} cards, no sentence); RED CONTROL (the tip's stored short view): the second open says nothing (${n0(frR.a2)}) and the readable one stays short (${frR.a3 && frR.a3.totalCount} cards)`);
  // two viewers at once: the first's read fails (at once), the second's reads (the real one) — the stored view is the WHOLE one
  {
    const P = parentOf(); P._helperRearm.get(TU).agentId = HW;
    let calls = 0; const realAT = STM.agentTranscript;
    STM.agentTranscript = async (o) => (++calls === 1 ? { fp: null } : realAT(o));
    let both;
    try { T._resetForTest(); both = await Promise.all([openOn(require(WSH_PATH), P), openOn(require(WSH_PATH), P)]); } finally { STM.agentTranscript = realAT; }
    T._resetForTest();
    const after = await openOn(require(WSH_PATH), P);
    ok(calls === 2 && both[0] && n0(both[0]) === RECS && both[1] && !both[1].earlierNotShown && after && !after.earlierNotShown && after.totalCount === both[1].totalCount && !P._helperRearm.get(TU).notShown,
      `two viewers at once, the first's read failing: it is told (${n0(both[0])}); the second reads the disk (${both[1] && both[1].totalCount} cards, no sentence) and its WHOLE view is the one kept (the next open: ${after && after.totalCount} cards, no sentence)`);
  }
  // (10) A LINE STILL BEING WRITTEN WHEN THE WATCH STARTS (r7108 MUST 3): a transcript whose ONLY line has no newline yet — the re-arm holds
  // it (count 0) and the line, once whole, is told ONCE; a last line LONGER than the look still being written after 3 whole records — the
  // watch starts at its first byte (found by reading back), the count 3, the line told once when whole. RED: the tip's look (its end at the
  // file's size, nothing held): the line is never told
  const writing = async (consumer, id, head, bodyLen) => {
    const fp = path.join(SUB, `agent-${id}.jsonl`), tu = `tu-${id}`;
    const line = J({ type: 'assistant', uuid: `w-${id}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'w'.repeat(bodyLen) }] } });
    const half = Math.floor(line.length / 2);
    fs.writeFileSync(fp, head + line.slice(0, half)); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: `stand-in ${id}` }));
    const H = harness(consumer), sess = H.session(k++);
    sess._startSubagentWatcher(tu, id, 0, undefined, { fromEnd: true });
    for (let i = 0; i < 400 && !H.frames().some((m) => m.type === 'subagent-count'); i++) await sleep(10);
    const cnt = H.frames().find((m) => m.type === 'subagent-count') || null;
    // the line completed, then ONE whole marker record after it: the watch's read of both is a FACT to wait on (the marker told) — a red
    // copy that drops the line still tells the marker, so neither road polls to a clock's limit (r7140 page, X6)
    const mark = J({ type: 'assistant', uuid: `m-${id}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'marker' }] } });
    fs.appendFileSync(fp, line.slice(half) + '\n' + mark + '\n');
    for (let i = 0; i < 400 && !H.frames().some((m) => m.type === 'subagent-message' && m.parentToolUseId === tu && m.message && m.message.uuid === `m-${id}`); i++) await sleep(10);
    const told = H.frames().filter((m) => m.type === 'subagent-message' && m.parentToolUseId === tu && m.message && m.message.uuid === `w-${id}`).length;
    H.close(); fs.rmSync(fp, { force: true });
    return { earlier: cnt && cnt.earlier, told };
  };
  const head3 = [0, 1, 2].map((i) => J({ type: 'assistant', uuid: `h-${i}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `head ${i}` }] } }) + '\n').join('');
  const w1 = await writing(require(CS_PATH), 'e00000000000000a', '', 200), w2 = await writing(require(CS_PATH), 'e00000000000000b', head3, 150 * 1024);
  const tipLook = MUT.load('src/server/stdout/claude-stream-json.js', anchored(anchored(CS, "          else if (got >= stat.size) { end = 0; part = got ? Buffer.from(look) : null; }", "          else if (true) { end = stat.size; }", 'the first line held'), '            if (at >= 0 || pos === 0) { end = Math.max(0, at); fromLine = true; } else { end = stat.size; longCut = true; }', '            end = stat.size;', 'the long line read back'), 'tip-look');
  const w1r = await writing(tipLook, 'e00000000000000c', '', 200), w2r = await writing(tipLook, 'e00000000000000d', head3, 150 * 1024);
  ok(w1.earlier === 0 && w1.told === 1 && w2.earlier === 3 && w2.told === 1 && w1r.told === 0 && w2r.told === 0,
    `a line still being written when the watch starts is held and told ONCE when whole — the file's only line (count ${w1.earlier}, told ${w1.told}) and a last line longer than the look (count ${w2.earlier}, told ${w2.told}); RED CONTROL (the tip's look: its end at the file's size): never told (${w1r.told}, ${w2r.told})`);
  // (11) THE COUNT's LONG LINE (the round's should): one line past COUNT_LINE_MAX is not gathered whole — skipped, the count said partial
  // (planted small: slices of 256 bytes, a cap of 600 characters, one 2000-character line among two short ones)
  {
    const id = 'e00000000000000e', fp = path.join(SUB, `agent-${id}.jsonl`), tu = `tu-${id}`;
    const r = (i, n) => J({ type: 'assistant', uuid: `c-${i}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'c'.repeat(n) }] } }) + '\n';
    fs.writeFileSync(fp, r(0, 20) + r(1, 2000) + r(2, 20)); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: 'stand-in' }));
    const capped = MUT.load('src/server/stdout/claude-stream-json.js', anchored(anchored(CS, 'COUNT_SLICE_BYTES = 1024 * 1024', 'COUNT_SLICE_BYTES = 256', 'the slice'), 'const COUNT_LINE_MAX = 8 * 1024 * 1024;', 'const COUNT_LINE_MAX = 600;', 'the line cap'), 'count-line-cap');
    const H = harness(capped), sess = H.session(k++);
    sess._startSubagentWatcher(tu, id, 0, undefined, { fromEnd: true });
    for (let i = 0; i < 400 && !H.frames().some((m) => m.type === 'subagent-count'); i++) await sleep(10);
    const cnt = H.frames().find((m) => m.type === 'subagent-count') || null;
    H.close(); fs.rmSync(fp, { force: true });
    ok(!!cnt && cnt.earlier === 2 && cnt.partial === true, `a line past the count's cap is not gathered whole: the count ${cnt && cnt.earlier} of 3, said partial (${cnt && cnt.partial})`);
  }
  // (12) A HELPER LISTED RUNNING WHOSE TRANSCRIPT IS NEVER FOUND (主开发 r7140): its watch gives up at its last try — a mark still
  // pending is DROPPED, and its viewer gets the release's answer (nothing found), never «earlier records not shown» for a log that does
  // not exist. RED: the tip bc71e435b (the mark kept pending for the conversation's life)
  const gone = async (consumer) => {
    const tu = 'tu-gone', id = 'f00000000000dead';
    const H = harness(consumer), sess = H.session(k++, { _restoreAgentTasks: [{ tuid: tu, agentId: id }], clients: new Map() });
    const marked = !!(sess._helperRearm && sess._helperRearm.get(tu) && sess._helperRearm.get(tu).pending);
    sess._startSubagentWatcher(tu, id, 30, undefined, { fromEnd: true });   // its tries driven to their cap: the last one
    for (let i = 0; i < 400 && sess.subagentWatchers.has(tu); i++) await sleep(10);
    const left = !!(sess._helperRearm && sess._helperRearm.has(tu));
    const Hh = hub(require(WSH_PATH), { activeSessions: new Map([['sess-gone', sess]]), broadcastToSession: () => { } }), sock = Hh.connect();
    sock.send({ type: 'attach', sessionId: `sub-${tu}`, parentSessionId: 'sess-gone', claudeSessionId: SID, cwd: CWD });
    for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === `sub-${tu}`); i++) await sleep(25);
    const at = sock.frames.find((x) => x.type === 'attached' && x.sessionId === `sub-${tu}`) || null;
    H.close();
    return { marked, gaveUp: !sess.subagentWatchers.has(tu), left, total: at && at.totalCount, ens: at && at.earlierNotShown };
  };
  T._resetForTest();
  const x1 = await gone(require(CS_PATH));
  const tipGone = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, "          if (session._helperRearm?.get(toolUseId)?.pending) session._helperRearm.delete(toolUseId);\n", '', 'the pending mark dropped at the give-up'), 'pending-kept');
  T._resetForTest();
  const x0 = await gone(tipGone);
  ok(x1.marked && x1.gaveUp && !x1.left && x1.total === 0 && !x1.ens && x0.gaveUp && x0.left && !!x0.ens,
    `a helper listed running with no transcript: marked at the attach (${x1.marked}), its watch gave up at its last try (${x1.gaveUp}), the pending mark dropped (left ${x1.left}); its viewer gets the release's answer (${x1.total} records, no sentence); RED CONTROL (the tip): the mark kept (${x0.left}) and the viewer told «earlier records not shown» about a log that does not exist`);
  // (6) THE PAGE: the card adds the count; a partial count is drawn with a «+»; the viewer says the records not shown — in three languages
  const CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf-8');
  ok(/msg\.type === 'subagent-count' && msg\.sessionId === sessionId\) \{\n\s*this\._onSubagentCount\(msg\.parentToolUseId, msg\.earlier, msg\.partial\);/.test(CV) && CV.includes('const count = (this._subagentCounts.get(parentToolUseId) || 0) + (early ? early.n : 0);') && CV.includes("const countText = early && early.partial ? `${count}+` : count;"),
    'the page: the count frame read; the card adds the earlier count; a partial one drawn with «+»');
  ok(CV.includes('this._onSubagentMessage(msg.parentToolUseId, msg.message, msg.total, msg.partial);') && CV.includes('if (this._subagentCounts) this._subagentCounts.set(parentToolUseId, 0);   // the frame counts EVERY record up to it')
    && /if \(msg && total != null && Number\.isFinite\(Number\(total\)\)\) \{[\s\S]{0,200}this\._subagentCounts\.set\(parentToolUseId, 0\);/.test(CV),
    'the page: a record\'s running total is the number drawn; the count frame restarts the live count (a page open across the restart never counts a record twice)');
  const KEY = "The first {n} records of this helper's log are not shown — open it again after it finishes.";
  const dictOf = async (f) => (await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)).default || {};
  const zh = (await dictOf('i18n-zh.js'))[KEY], ja = (await dictOf('i18n-ja.js'))[KEY];
  ok(CV.includes(`t("${KEY}"`) && typeof zh === 'string' && zh.includes('{n}') && typeof ja === 'string' && ja.includes('{n}'), `the viewer's sentence and its zh / ja rows (${zh} | ${ja})`);
  const KEY0 = "Earlier records of this helper's log are not shown — open it again after it finishes.";
  const zh0 = (await dictOf('i18n-zh.js'))[KEY0], ja0 = (await dictOf('i18n-ja.js'))[KEY0];
  ok(CV.includes(`t("${KEY0}")`) && typeof zh0 === 'string' && typeof ja0 === 'string', `a helper not counted yet: its viewer says it without a number, with zh / ja rows (${zh0} | ${ja0})`);
  // (14) A VIEWER OPENED BETWEEN THE LOOK AND THE ARM (主开发 r7140 page, X3): the watch's look found its end; records written after
  // that look and before the arm are read by the viewer from disk; at the arm the watch tells them (from its end) and feeds them to the
  // stored view — the view holds each ONCE. Placed: the arm held just after its look by a planted hold (released by the leg)
  {
    const heldCS = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CS, '        const mark = session._helperRearm?.get(toolUseId);\n', '        globalThis.__hwAtHold = true; await globalThis.__hwHold;\n        const mark = session._helperRearm?.get(toolUseId);\n', 'the arm held after its look'), 'arm-held');
    let release = () => { };
    globalThis.__hwHold = new Promise((r) => { release = r; }); globalThis.__hwAtHold = false;
    const id = 'e000000000000014', fp = path.join(SUB, `agent-${id}.jsonl`), tu = `tu-${id}`;
    const rr = (n) => J({ type: 'assistant', uuid: `v-${n}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `step ${n}` }] } }) + '\n';
    fs.writeFileSync(fp, rr(0) + rr(1) + rr(2)); fs.writeFileSync(fp.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: 'stand-in' }));
    const H = harness(heldCS), sess = H.session(k++, { _restoreAgentTasks: [{ tuid: tu, agentId: id }], clients: new Map() });
    const openOnce = async () => {
      const Hh = hub(require(WSH_PATH), { activeSessions: new Map([['sess-la', sess]]), broadcastToSession: () => { } }), sock = Hh.connect();
      sock.send({ type: 'attach', sessionId: `sub-${tu}`, parentSessionId: 'sess-la', claudeSessionId: SID, cwd: CWD });
      for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === `sub-${tu}`); i++) await sleep(25);
      return sock.frames.find((x) => x.type === 'attached' && x.sessionId === `sub-${tu}`) || null;
    };
    let a1 = null, a2 = null, toldNew = 0;
    try {
      sess._startSubagentWatcher(tu, id, 0, undefined, { fromEnd: true });
      for (let i = 0; i < 400 && !globalThis.__hwAtHold; i++) await sleep(10);
      fs.appendFileSync(fp, rr(3) + rr(4));   // written after the look, before the arm
      T._resetForTest();
      a1 = await openOnce();                  // the viewer: the disk's five records
      release();                              // the arm: the watch reads from its end (records 3 and 4) and feeds the stored view
      for (let i = 0; i < 400 && !H.frames().some((m) => m.type === 'subagent-message' && m.parentToolUseId === tu && m.message && m.message.uuid === 'v-4'); i++) await sleep(10);
      toldNew = H.frames().filter((m) => m.type === 'subagent-message' && m.parentToolUseId === tu && m.message && /^v-[34]$/.test(m.message.uuid || '')).length;
      a2 = await openOnce();                  // the stored view, as it stands now
    } finally { release(); delete globalThis.__hwHold; delete globalThis.__hwAtHold; H.close(); fs.rmSync(fp, { force: true }); }
    ok(!!a1 && !!a2 && toldNew === 2 && a2.totalCount === a1.totalCount,
      `a viewer opened between the look and the arm: it read the disk (${a1 && a1.totalCount} cards); at the arm the two records written in between were told (${toldNew}) and fed to the stored view, which holds each once (${a2 && a2.totalCount} cards)`);
  }
  // (13) THE SENTENCE IS THE LOG's HEAD LINE (主开发 r7174, the coordinator's pictures 06b): drawn ABOVE every record and kept there — records that
  // arrive later never land above it, a second attach of the open viewer keeps ONE line at the head, an attach that answers the whole log
  // clears it; and EVERY road draws it (the view's own attached handler: the first open, a restored window, a re-attach after a restart).
  // The view's own setHeadNote, lifted from the shipped source, over a stand-in DOM. RED: the tip's place — the line inside the record list
  {
    const lift = (src) => { const a = src.indexOf('  setHeadNote(text) {'), b = src.indexOf('\n  }\n', a); return a > 0 && b > a ? new Function('document', `return function (text) {${src.slice(src.indexOf('{', a) + 1, b)}\n}`) : null; };
    const node = (cls = '') => { const el = { className: cls, children: [], parentNode: null, attrs: {}, text: '' };
      el.setAttribute = (k, v) => { el.attrs[k] = v; };
      Object.defineProperty(el, 'innerHTML', { set() { const c = node('chat-system'); c.parentNode = el; el.children = [c]; } });
      Object.defineProperty(el, 'firstChild', { get() { return el.children[0]; } });
      Object.defineProperty(el, 'textContent', { get() { return el.text; }, set(v) { el.text = String(v); } });
      el.remove = () => { const p = el.parentNode; if (p) { p.children = p.children.filter((c) => c !== el); el.parentNode = null; } };
      el.appendChild = (c) => { c.parentNode = el; el.children.push(c); return c; };
      el.insertBefore = (c, ref) => { c.parentNode = el; const i = el.children.indexOf(ref); el.children.splice(i < 0 ? el.children.length : i, 0, c); return c; };
      return el; };
    const doc = { createElement: () => node() };
    const scene = (fn) => {
      const box = node('chat-view'), list = node('chat-message-list'); box.appendChild(list);
      const view = { _messageList: list, setHeadNote: fn ? fn(doc) : () => { } };
      const S = 'The first 205 records of this helper\'s log are not shown — open it again after it finishes.';
      list.appendChild(node('rec-86'));
      view.setHeadNote(S);                       // the first attach
      list.appendChild(node('rec-87'));          // a record that arrives later
      view.setHeadNote(S);                       // a second attach of the open viewer
      const order = [...box.children.map((c) => c.className), ...list.children.map((c) => c.className)];
      const heads = box.children.filter((c) => /chat-head-note/.test(c.className)).length + list.children.filter((c) => /chat-head-note/.test(c.className)).length;
      const atHead = box.children[0] && /chat-head-note/.test(box.children[0].className) && box.children[1] === list;
      const said = box.children[0] && box.children[0].firstChild && box.children[0].firstChild.textContent === S;
      view.setHeadNote('');                      // an attach that answers the whole log
      const cleared = !box.children.some((c) => /chat-head-note/.test(c.className)) && !list.children.some((c) => /chat-head-note/.test(c.className));
      return { order: order.join(' > '), heads, atHead: !!atHead, said: !!said, cleared };
    };
    const cur = scene(lift(CV));
    const tipPlace = lift(anchored(CV, '      list.parentNode.insertBefore(el, list);\n', '      list.appendChild(el);\n', 'the head line\'s place'));
    const red = scene(tipPlace);
    ok(cur.atHead && cur.said && cur.heads === 1 && cur.cleared && !red.atHead,
      `the sentence is the log's HEAD line: above every record and kept there (${cur.order}), one line after a second attach (${cur.heads}), cleared by a whole answer (${cur.cleared}); RED CONTROL (inside the record list): ${red.order} — a record that arrives later lands BELOW it`);
    // …and THE READ-ONLY VIEW's handler (a helper's viewer registers THAT one, never the live one): found by the pictures — the hub
    // sent the field, the viewer drew no head line. RED: the read-only handler without its attached branch (the tip before the find)
    const roHandler = (src) => { const a = src.indexOf('    if (this._readOnly) {'), b = a >= 0 ? src.indexOf('      this.ws.onGlobal(this._handler);', a) : -1; return a >= 0 && b > a ? src.slice(a, b) : ''; };
    const RO_BRANCH = "        } else if (msg.type === 'attached' && msg.sessionId === sessionId) {";
    const roDraws = (src) => { const h = roHandler(src); return h.includes(RO_BRANCH) && /\} else if \(msg\.type === 'attached' && msg\.sessionId === sessionId\) \{\n(?:\s*\/\/[^\n]*\n)*\s*this\.setHeadNote\(headLineText\(msg\)\);/.test(h); };
    const roRed = anchored(CV, /        \} else if \(msg\.type === 'attached' && msg\.sessionId === sessionId\) \{\n(?:\s*\/\/[^\n]*\n)*\s*this\.setHeadNote\(headLineText\(msg\)\);\n/, '', 'the read-only view without its head line');
    ok(/this\._lastAttachedAt = Date\.now\(\);[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*this\.setHeadNote\(headLineText\(msg\)\);/.test(CV) && roDraws(CV) && !roDraws(roRed) && !CV.includes('view._renderers.appendSystem(notShown)'),   // stale-pins: kept — the absence check of the tip's append
      'every road draws it: the view\'s OWN attached handler sets the head line from every attach (the first open, a restored window, a re-attach after a restart), the LIVE handler and the READ-ONLY one a helper\'s viewer registers — nothing appends it into the list; RED: a read-only handler without its attached branch');
  }
  // ── B-54e3 unit 2 (主开发 r13917 / r13944, lane hub-loop-stalls): EVERY HELPER ON THE RE-ARMED ROAD — a helper watched from its START
  // keeps the bound (the oldest dropped and counted), builds no view until one is opened, its frames carry the running total, and its
  // viewer reads the earlier part from disk. THE MEASURE (r13944 (d)): a running helper of thousands of records, the hub's own census
  // (historyCensus counts a helper's view) and its kept records, the release's road beside it. RED: the copy without the mark at the
  // watcher's start — the release's growth (every record kept, the view built at once). And r13944 (a): a record the parent's stream told
  // before the helper's file holds it is never dropped (RED: the bound that does not wait for the file).
  {
    const HC = require(path.join(REPO, 'src/history-weight.js'));
    const CSRC = fs.readFileSync(CS_PATH, 'utf-8');
    const UW = 'f0000000000000f7', TUw = `tu-${UW}`, SUBVw = `sub-${TUw}`, uw = agent(SUB, UW, 0.1), NW = 5000;
    const out = []; for (let j = 0; j < NW; j++) out.push(J({ type: 'assistant', uuid: `w-${j}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `a step of the run ${j} ` + 'x'.repeat(200) }] } }) + '\n');
    fs.appendFileSync(uw.fp, out.join(''));
    const TOLD = uw.lines + NW;
    const markOf = (consumer, s, tu) => (typeof consumer.markOf === 'function' ? consumer.markOf(s, tu) : (s._helperRearm && s._helperRearm.get(tu))) || null;   // the module's own read (a watched mark lives in its WeakMap)
    const watchRun = async (consumer) => {
      const H = harness(consumer), sess = H.session(k++);
      sess._startSubagentWatcher(TUw, UW);   // FROM ITS START: no restore, the watcher reads every record of the running helper
      for (let i = 0; i < 1500 && H.told(UW) < TOLD; i++) await sleep(10);
      const rq = markOf(consumer, sess, TUw), last = H.frames().filter((m) => m.type === 'subagent-message' && m.parentToolUseId === TUw).pop() || {};
      return { H, sess, told: H.told(UW), kept: (sess.subagentBuffers.get(TUw) || []).length, trimmed: rq ? rq.trimmed : 0, inRearm: !!(sess._helperRearm && sess._helperRearm.has(TUw)),
        view: !!(sess._subNormalizers && sess._subNormalizers.has(TUw)), census: HC.historyCensus([sess]).chars, total: last.total };
    };
    const W = await watchRun(require(CS_PATH));
    const noMark = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CSRC, "      else if (attempt === 0 && found === undefined) markWatched(session, toolUseId, agentId);   // B-54e3 unit 2: a helper watched from its start\n", '', "the mark at the watcher's start (the release's road)"), 'no-watched-mark');
    const R = await watchRun(noMark);
    const fig = (x) => ({ told: x.told, kept: x.kept, trimmed: x.trimmed, inRearm: x.inRearm, view: x.view, census: x.census, total: x.total });
    ok(W.told === TOLD && W.kept === 2000 && W.trimmed === TOLD - 2000 && W.inRearm && !W.view && W.total === TOLD && W.census < R.census
      && R.told === TOLD && R.kept === TOLD && R.view && R.census > 0,
      `B-54e3 unit 2 (r13944): a helper watched from its START told ${W.told} records while it runs, no viewer — THE MEASURE, the hub's own census: ${R.census} characters resident on the release's road (RED: every record kept, ${R.kept}; its view built at once, ${R.view}) → ${W.census} with the mark (${W.kept} kept, ${W.trimmed} dropped and counted, no view until one is opened; its frames carry the total ${W.total}; the mark joined the re-armed map at its first drop, ${W.inRearm})`,
      JSON.stringify({ W: fig(W), R: fig(R) }));
    // THE VIEWER opened mid-run (the page handler's mark road, unchanged): the earlier part read from disk, joined with the kept records
    const openW = async (WSH, parent) => {
      if (!(parent.clients instanceof Map)) parent.clients = new Map();   // the page handler writes the viewer's entry there (the harness's session carries none)
      const Hh = hub(WSH, { activeSessions: new Map([['sess-ww', parent]]), broadcastToSession: () => { } }), sock = Hh.connect();
      sock.send({ type: 'attach', sessionId: SUBVw, parentSessionId: 'sess-ww', claudeSessionId: SID, cwd: CWD });
      for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBVw); i++) await sleep(25);
      return sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBVw) || null;
    };
    // cards are no records (a run of assistant records with no message id is one card): the kept records' own view is the measure
    const keptView = new (require(path.join(REPO, 'src/message-manager.js')).MessageManager)('kept-only'); keptView.convertHistory((W.sess.subagentBuffers.get(TUw) || []).slice());
    const keptCards = keptView.total;
    T._resetForTest();
    const atW = await openW(require(WSH_PATH), W.sess);
    ok(!!atW && atW.totalCount > keptCards && !atW.earlierNotShown, `…opened mid-run, its view reads the earlier part from disk and answers its whole log (${atW && atW.totalCount} cards, where the ${W.kept} kept records alone draw ${keptCards}; nothing said missing)`, atW && JSON.stringify({ n: atW.totalCount, keptCards, ens: atW.earlierNotShown || null }));
    W.H.close(); R.H.close();
    // r13944 (a): THE FILE BEHIND THE STREAM — records the parent's stream tells before the helper's file holds them are NEVER dropped; once
    // the file holds them (the watcher reads them) the bound drops the oldest again, every one a record the viewer's disk read gives back
    const sceneA = async (consumer, UA) => {
      const TUa = `tu-${UA}`, ua = agent(SUB, UA, 0.01), H = harness(consumer), sess = H.session(k++), N2 = 2100;
      sess._startSubagentWatcher(TUa, UA);
      for (let i = 0; i < 300 && H.told(UA) < ua.lines; i++) await sleep(10);
      const recs = []; for (let j = 0; j < N2; j++) recs.push({ type: 'assistant', parent_tool_use_id: TUa, uuid: `${UA}-ahead-${j}`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: `told first on the parent's stream ${j}` }] } });
      for (const r of recs) sess.__feed(r);
      const rqA = markOf(consumer, sess, TUa), now = () => ({ kept: (sess.subagentBuffers.get(TUa) || []).length, trimmed: rqA ? rqA.trimmed : -1, ahead: rqA && rqA.ahead ? rqA.ahead.size : 0 });
      const behind = now();
      fs.appendFileSync(ua.fp, recs.map((r) => J({ type: r.type, uuid: r.uuid, message: r.message }) + '\n').join(''));   // the file catches up
      for (let i = 0; i < 600 && rqA && rqA.ahead && rqA.ahead.size > 0; i++) await sleep(10);
      sess.__feed({ type: 'assistant', parent_tool_use_id: TUa, uuid: `${UA}-next`, message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'one more on the stream' }] } });
      const caught = now();
      H.close();
      return { lines: ua.lines, N2, behind, caught };
    };
    const A = await sceneA(require(CS_PATH), 'f0000000000000f8');
    const noWait = MUT.load('src/server/stdout/claude-stream-json.js', anchored(CSRC, " && !(rq.ahead && b[0] && rq.ahead.has(b[0].uuid))) {", ") {", 'the bound that waits for the file'), 'no-ahead-wait');
    const AR = await sceneA(noWait, 'f0000000000000f9');
    // the file's own records stand first and are dropped (the disk holds them); NOT ONE record ahead of the file is
    ok(A.behind.trimmed === A.lines && A.behind.kept === A.N2 && A.behind.ahead === A.N2 && A.caught.ahead <= 1 && A.caught.kept === 2000 && A.caught.trimmed === A.lines + A.N2 + 1 - 2000
      && AR.behind.trimmed > AR.lines && AR.behind.kept === 2000,
      `r13944 (a): THE FILE BEHIND THE STREAM — ${A.N2} records told on the parent's stream before the helper's file holds them: NONE of them dropped (${A.behind.kept} kept past the bound, ${A.behind.ahead} ahead of the file; only the file's own ${A.behind.trimmed} dropped, the disk holds those); the file caught up, the bound drops the oldest again (${A.caught.kept} kept, ${A.caught.trimmed} dropped — each one the disk gives back); RED CONTROL (the bound that does not wait for the file): ${AR.behind.trimmed - AR.lines} dropped while the file did not hold them — gone unsaid`,
      JSON.stringify({ A, AR }));
  }
  T._resetForTest();
}

console.log('⑮ THE WHOLE READ IN BYTE PAGES (B-12e0, 主开发 r7937) — no step holds more than a page; a transcript it cannot hold is answered in part, said');
{
  T._resetForTest();
  const TW_PATH = path.join(REPO, 'src/transcript-worker.js'), TW = require(TW_PATH), CX_SRC = fs.readFileSync(path.join(REPO, 'src/adapters/codex.js'), 'utf-8');
  const PAGE = 4096, LONG = 16384;
  // a transcript of 2000 records of about 240 bytes, one of about 10 KB (longer than a page, under the long bound: read alone) and one of
  // about 40 KB (past it: never decoded, said)
  const W1 = 'e12e0000000000a1', fpW = path.join(SUB, `agent-${W1}.jsonl`);
  const lines = Array.from({ length: 2000 }, (_, i) => J(rec(i, i === 120 ? 250 : i === 200 ? 2000 : 6)));   // record 200 (a short answer's 16 characters × 2000): past the 16 KiB long bound
  fs.writeFileSync(fpW, lines.join('\n') + '\n'); fs.writeFileSync(fpW.replace('.jsonl', '.meta.json'), J({ agentType: 'general-purpose', description: 'stand-in paged' }));
  const longest = Buffer.byteLength(lines[200]) + 1, size = fs.statSync(fpW).size;
  ok(Buffer.byteLength(lines[120]) > PAGE && Buffer.byteLength(lines[120]) < LONG && longest > LONG, `the stand-in: 2000 records (${size} bytes), one of ${Buffer.byteLength(lines[120])} bytes (over the ${PAGE}-byte page, under the ${LONG}-byte long bound) and one of ${longest - 1} (past it)`);
  const parsed = (ls) => ls.map((l) => JSON.parse(l));
  const read = async (C, fp, extra = {}) => { let part = null, why = null; const recs = await C.readJsonlBoundedParsedPagedAsync(fp, { tailOnly: false, whole: true, slot: 'subagent', note: false, onFail: (w) => { why = w; }, onPart: (x) => { part = x; }, ...extra }); return { recs, part, why }; };
  CX._setWholePagesForTest({ page: PAGE, long: LONG });
  try {
    // (1) the reader, the REAL pool's workers: every record but the one past the long bound, in file order; the skipped one said
    const s0 = CX.pagedReadStats(), a = await read(CX, fpW), s1 = CX.pagedReadStats();
    const want = parsed(lines.filter((_, i) => i !== 200));
    ok(Array.isArray(a.recs) && J(a.recs) === J(want) && s1.pages - s0.pages >= Math.floor((size - longest - Buffer.byteLength(lines[120])) / PAGE) && s1.oneShot === s0.oneShot,
      `the whole read answers the release's records in file order but the one past the long bound (${(a.recs || []).length} of 2000) in ${s1.pages - s0.pages} pages of ${PAGE} bytes, no one-shot`);
    ok(!!a.part && a.part.why === null && a.part.skipped && a.part.skipped.n === 1 && a.part.skipped.bytes === longest && a.part.totalBytes === size,
      `the record past the long bound is never decoded and SAID: ${J(a.part)} (its ${longest} bytes)`);
    // (2) THE LAW, counted: the largest text one step decoded (the worker's op run in place here, every decode of a buffer and every whole-file read seen)
    const decodes = [], callBytes = [];
    const realToString = Buffer.prototype.toString, realRFS = fs.readFileSync, realRS = fs.readSync;
    const watch = (W) => async (fp) => {
      decodes.length = 0; callBytes.length = 0;
      fs.readSync = function (...a) { const n = realRS.apply(this, a); if (callBytes.length) callBytes[callBytes.length - 1] += n > 0 ? n : 0; return n; };
      Buffer.prototype.toString = function (enc, ...r) { const out = realToString.call(this, enc, ...r); if (typeof out === 'string' && out.length > 512) decodes.push(out.length); return out; };
      fs.readFileSync = function (f, ...r) { const out = realRFS.call(this, f, ...r); if (typeof out === 'string' && String(f).endsWith('.jsonl')) { decodes.push(out.length); if (callBytes.length) callBytes[callBytes.length - 1] += Buffer.byteLength(out); } return out; };
      const got = []; let token = null, start = 0, total = Infinity;
      try {
        for (let k = 0; k < 10000 && start < total; k++) {
          callBytes.push(0);
          const r = W.runOp('boundedParsedPage', { fp, whole: true, tailOnly: false, start, count: 8192, maxBytes: 4 * 1048576, slot: 'subagent', wholePage: PAGE, wholeLong: LONG, ...(token ? { token } : {}) }).result;
          if (!r || r.gone) break;
          token = r.token; total = r.total; got.push(r.records); start = r.next > start ? r.next : Infinity;
        }
      } finally { Buffer.prototype.toString = realToString; fs.readFileSync = realRFS; fs.readSync = realRS; }
      return { max: decodes.length ? Math.max(...decodes) : 0, over: decodes.filter((n) => n > PAGE).length, n: got.flat().length, maxCall: callBytes.length ? Math.max(...callBytes) : 0, calls: callBytes.length };
    };
    const inPlace = await watch(TW)(fpW);
    ok(inPlace.max <= LONG && inPlace.over === 1 && inPlace.max >= Buffer.byteLength(lines[120]),
      `no step decodes more than a page — but the one long line read alone (the largest text one step held: ${inPlace.max} characters; ${inPlace.over} step over the ${PAGE}-byte page, the long line's own); the file is ${size} bytes`);
    const callCap = (Math.ceil(LONG / PAGE) + 2) * PAGE + LONG;
    ok(inPlace.maxCall > 0 && inPlace.maxCall <= callCap, `no call reads more than a page, the long line's search (at most ${Math.ceil(LONG / PAGE) + 1} pages a call, r8284) and one line read alone — the most one call read: ${inPlace.maxCall} bytes of ${callCap} (${inPlace.calls} calls)`);
    const TWrel = MUT.load('src/transcript-worker.js', anchored(fs.readFileSync(TW_PATH, 'utf-8'), '          if (payload.whole) snap = { token, fp: payload.fp, slot, whole: wholeOpen(payload.fp), timer: null };', "          if (payload.whole) snap = { token, fp: payload.fp, slot, lines: require('fs').readFileSync(payload.fp, 'utf-8').split('\\n'), timer: null };", 'the release one-string read'), 'one-string');
    const rel = await watch(TWrel)(fpW);
    ok(rel.max >= size - 1 && rel.n >= 1999 && rel.maxCall >= size, `RED CONTROL: the release's whole read holds the WHOLE file in one step (${rel.max} characters of ${size} bytes; ${rel.maxCall} bytes read in one call) — the legs above would be RED`);
    // (3) the doors: the attach and the route say the record not shown; the cards are the release's for every other record
    const fpRef = path.join(HOME, 'paged-ref.jsonl'); fs.writeFileSync(fpRef, lines.filter((_, i) => i !== 200).join('\n') + '\n');
    const refA = await releaseCards(fpRef, { id: `sub-agent-${W1}` }), refR = await releaseCards(fpRef, { attach: false, id: `sub-agent-${W1}` });   // the cards' ids carry their view's id
    const H = hub(require(WSH_PATH)), at = await attachOf(H, W1), rr = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: W1 });
    ok(!!at.frame && J(at.frame.messages) === J(refA.messages) && at.frame.loadPart && at.frame.loadPart.why === null && J(at.frame.loadPart.skipped) === J({ n: 1, mb: 1 }) && !at.frame.loadRefused,
      `the attach answers the release's cards of every other record and says the one not shown (${J(at.frame && at.frame.loadPart)})`);
    ok(rr.code === 200 && J(rr.body.messages) === J(refR.messages) && rr.body.part && J(rr.body.part.skipped) === J({ n: 1, mb: 1 }), `the route the same (${rr.code}, ${J(rr.body.part)})`);
    ok(CX.WHOLE_MAX_BYTES === 32 * 1048576, `the hub's bound on one viewer's read is 32 MiB (主开发 r8284 (1): one frame in one step within the loop's bound; its rate read by test-subagent-whole-heavy (3)): ${CX.WHOLE_MAX_BYTES}`);
    // (4r) THE READER's RECORDS BOUND (主开发 r9020: the frame's one step grows with its records too — a dense log's step read 255 ms on the
    // hosted runner): past it the NEWEST part is answered and said, whatever its bytes. RED: a reader without the records check reads them all
    ok(CX.WHOLE_MAX_RECORDS === 80000, `the hub's records bound on one viewer's read is ${CX.WHOLE_MAX_RECORDS} (r9020: a dense 32 MiB of 123 054 records stepped 162 ms on test machine 1, 255–264 ms on the hosted runner)`);
    CX._setWholePagesForTest({ page: PAGE, long: LONG, records: 300 });
    T._resetForTest();
    const rb = await read(CX, fpW), RK = (rb.recs || []).length;
    CX._setWholePagesForTest({ page: PAGE, long: LONG });
    ok(RK >= 300 && RK < 1999 && J(rb.recs) === J(parsed(lines.slice(2000 - RK))) && !!rb.part && rb.part.why === 'too-large' && rb.part.shownBytes < size && rb.part.totalBytes === size,
      `past the records bound (300 here) the NEWEST ${RK} records are answered, in file order, and said: ${J(rb.part)}`);
    const MCnr = MUT.load('src/adapters/codex.js', anchored(CX_SRC, "        if (held >= maxRecords) { ended = 'too-large'; break; }   // r9020: the records the frame's one step walks — a dense log's bound\n", '', 'the reader with no records bound'), 'no-records-bound');
    MCnr._setTranscriptPoolForTest(CX.transcriptPool()); MCnr._setWholePagesForTest({ page: PAGE, long: LONG, records: 300 });
    const nr = await read(MCnr, fpW);
    ok(Array.isArray(nr.recs) && nr.recs.length === 1999 && (!nr.part || nr.part.why !== 'too-large'), `RED CONTROL: a reader without the records bound hands the loop all ${(nr.recs || []).length} records, no part said too large — the leg above would be RED`);
    MCnr._setWholePagesForTest({});
    // (4) THE READER's BOUND (a 64 KiB seam): the NEWEST part answered and said — on the reader, the attach and the route
    CX._setWholePagesForTest({ page: PAGE, long: LONG, max: 65536 });
    T._resetForTest();
    const b = await read(CX, fpW), K = (b.recs || []).length;
    ok(K > 100 && K < 2000 && J(b.recs) === J(parsed(lines.slice(2000 - K))) && b.part && b.part.why === 'too-large' && b.part.shownBytes >= 65536 && b.part.shownBytes < size && b.part.totalBytes === size && !b.part.skipped,
      `past the reader's bound the NEWEST ${K} records are answered, in file order, and said: ${J(b.part)}`);
    const fpNew = path.join(HOME, 'paged-newest.jsonl'); fs.writeFileSync(fpNew, lines.slice(2000 - K).join('\n') + '\n');
    const refN = await releaseCards(fpNew, { id: `sub-agent-${W1}` });
    T._resetForTest();
    const atB = await attachOf(H, W1), rrB = await ASK(ROUTE, { claudeSessionId: SID, cwd: CWD, agentId: W1 });
    ok(!!atB.frame && atB.frame.messages.length > 0 && J(atB.frame.messages) === J(refN.messages) && atB.frame.loadPart && atB.frame.loadPart.why === 'too-large' && atB.frame.loadPart.totalMb >= atB.frame.loadPart.shownMb
      && rrB.code === 200 && rrB.body.part && rrB.body.part.why === 'too-large' && rrB.body.messages.length > 0,
      `the attach shows the newest part's cards and says the rest is too large (${J(atB.frame && atB.frame.loadPart)}); the route the same (${J(rrB.body.part)})`,
      { cards: atB.frame && atB.frame.messages.length, want: refN.messages.length, K, same: !!atB.frame && J(atB.frame.messages) === J(refN.messages), firstGot: J((atB.frame && atB.frame.messages[0]) || null).slice(0, 200), firstWant: J(refN.messages[0] || null).slice(0, 200) });
    const MCnb = MUT.load('src/adapters/codex.js', anchored(CX_SRC, "        if (covered >= max) { ended = 'too-large'; break; }\n", '', 'the reader with no bound'), 'no-bound');
    MCnb._setTranscriptPoolForTest(CX.transcriptPool()); MCnb._setWholePagesForTest({ page: PAGE, long: LONG, max: 65536 });
    const nb = await read(MCnb, fpW);
    ok(Array.isArray(nb.recs) && nb.recs.length === 1999 && (!nb.part || nb.part.why !== 'too-large'), `RED CONTROL: a reader with no bound hands the loop all ${(nb.recs || []).length} records, nothing said of a part — the leg above would be RED`);
    // (5) THE WORKER's SOFT CHECK after the first page (placed: the third page refused by name, heap_bound): the newest part, said; AT the first page: the refusal by name
    CX._setWholePagesForTest({ page: PAGE, long: LONG });
    const real = CX.transcriptPool();
    const placed = (at3, C = CX) => { let n = 0; const calls = []; C._setTranscriptPoolForTest({ inPlace: false, call: (op, pl, o) => { calls.push(op); if (op === 'boundedParsedPage' && pl.whole && ++n === at3) return Promise.reject(Object.assign(new Error("this history needs more memory than the history worker's 768 MB bound (801 MB after a page)"), { code: 'heap_bound' })); return real.call(op, pl, o); } }); return calls; };
    try {
      placed(3);
      const c3 = await read(CX, fpW), K3 = (c3.recs || []).length;
      ok(K3 > 0 && K3 < 100 && J(c3.recs) === J(parsed(lines.slice(2000 - K3))) && c3.part && c3.part.why === 'bound' && c3.part.shownBytes > 0,
        `the soft heap check refusing at the third page: the NEWEST ${K3} records (the two pages read) answered and said (${J(c3.part)})`);
      placed(1);
      const c1 = await read(CX, fpW);
      ok(c1.recs === null && /heap bound/.test(c1.why || '') && !c1.part, `…refusing AT the first page: the refusal by name, as before («${String(c1.why).slice(0, 90)}»)`);
      const MCrf = MUT.load('src/adapters/codex.js', anchored(CX_SRC, "      if (code === 'heap_bound' && pages.length) ended = 'bound';   // the newest part is held: answered, said\n", "      if (false) ended = 'bound';\n", 'the reader refusing at the soft check'), 'refuses');
      MCrf._setWholePagesForTest({ page: PAGE, long: LONG });
      placed(3, MCrf);
      const rf = await read(MCrf, fpW);
      ok(rf.recs === null, `RED CONTROL: a reader that refuses at the soft check after its first page answers nothing (${rf.recs}) — an empty viewer: the leg above would be RED`);
      // (6) NEVER A ONE-SHOT: every page failing (the worker failed): said by name, no one-shot asked; the one-shot op refuses a whole read by name
      const failing = (C) => { const calls = []; C._setTranscriptPoolForTest({ inPlace: false, call: (op, pl, o) => { calls.push(op); if (op === 'boundedParsedPage') return Promise.reject(new Error('the worker ended (placed)')); return real.call(op, pl, o); } }); return calls; };
      const calls6 = failing(CX);
      const f6 = await read(CX, fpW);
      let oneShotWord = null; try { TW.runOp('boundedParsed', { fp: fpW, tailOnly: false, whole: true }); } catch (e) { oneShotWord = e && e.code; }
      ok(f6.recs === null && /history worker failed/.test(f6.why || '') && !calls6.includes('boundedParsed') && oneShotWord === 'whole_in_pages',
        `a whole read whose pages fail is said by name («${String(f6.why).slice(0, 70)}»), no one-shot asked (${calls6.join(',')}); the one-shot op refuses a whole read by name (${oneShotWord})`);
      const MCos = MUT.load('src/adapters/codex.js', anchored(CX_SRC, '  if (whole) return wholePagedAsync(pool, fp, { slot, dropSubagent, seen, said, onPart });', '', 'the whole read on the release road'), 'one-shot');
      MCos._setWholePagesForTest({ page: PAGE, long: LONG });
      const callsR = failing(MCos);
      await read(MCos, fpW);
      ok(callsR.includes('boundedParsed'), `RED CONTROL: the release's road falls to the one-shot read (${callsR.join(',')}) — the leg above would be RED`);
      // (7) A FILE REPLACED between two pages: its snapshot gone, the read asked again from its end — the new file whole
      const fpG = path.join(SUB, 'agent-e12e0000000000a2.jsonl'), linesG = lines.slice(300, 600);   // no long line among them (record 200 is past the long bound: skipped)
      fs.writeFileSync(fpG, lines.join('\n') + '\n');
      let m = 0; CX._setTranscriptPoolForTest({ inPlace: false, call: (op, pl, o) => { if (op === 'boundedParsedPage' && pl.whole && ++m === 2) { const tmp = fpG + '.new'; fs.writeFileSync(tmp, linesG.join('\n') + '\n'); fs.renameSync(tmp, fpG); } return real.call(op, pl, o); } });
      const g = await read(CX, fpG);
      ok(J(g.recs) === J(parsed(linesG)) && !g.part, `a file replaced between two pages is read again from its end: the new file's ${(g.recs || []).length} records, whole`);
    } finally { CX._setTranscriptPoolForTest(real); }
    // (9) THE HELPER WATCH's ROAD (主开发 r8284, the round's MUST): a restore-re-armed helper whose disk part is read IN PART (the reader's
    // bound, a 64 KiB seam) — its view is the newest part joined with the kept records, the part SAID on the frame, and every later attach of
    // that stored view says it too. RED: the road as bc27d5437 left it (the part not carried — a part stored and served as the whole log)
    {
      const TUp = `tu-${W1}`, SUBp = `sub-${TUp}`, WSRC9 = fs.readFileSync(WSH_PATH, 'utf-8');
      const parentP = () => ({ mode: 'chat', backend: 'claude', cwd: CWD, claudeSessionId: SID, backendSessionId: SID, clients: new Map(), subagentBuffers: new Map([[TUp, [{ type: 'assistant', uuid: 'p-0', message: { role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: 'a new step after the restore' }] } }]]]), _helperRearm: new Map([[TUp, { agentId: W1, earlier: 2000, partial: false, pending: false, told: 1, trimmed: 0, bytes: 0, sizes: [], notShown: null }]]) });
      const openP = async (WSH, parent) => {
        const Hp = hub(WSH, { activeSessions: new Map([['sess-pt', parent]]), broadcastToSession: () => { } }), sock = Hp.connect();
        sock.send({ type: 'attach', sessionId: SUBp, parentSessionId: 'sess-pt', claudeSessionId: SID, cwd: CWD });
        for (let i = 0; i < 400 && !sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBp); i++) await sleep(25);
        return sock.frames.find((x) => x.type === 'attached' && x.sessionId === SUBp) || null;
      };
      const twice = async (WSH) => { const P = parentP(); T._resetForTest(); const a1 = await openP(WSH, P); const a2 = await openP(WSH, P); return { a1, a2, mark: P._helperRearm.get(TUp) }; };
      CX._setWholePagesForTest({ page: PAGE, long: LONG, max: 65536 });
      const hw = await twice(require(WSH_PATH));
      const lp = (f) => (f && f.loadPart) || {};
      ok(!!hw.a1 && hw.a1.totalCount > 1 && lp(hw.a1).why === 'too-large' && !hw.a1.earlierNotShown && !!hw.a2 && lp(hw.a2).why === 'too-large' && hw.a2.totalCount === hw.a1.totalCount && hw.mark && hw.mark.part && hw.mark.part.why === 'too-large',
        `a re-armed helper's view read IN PART from disk: the newest part joined with its kept record (${hw.a1 && hw.a1.totalCount} cards), the part SAID (${J(lp(hw.a1))}); the next attach of the stored view says it too (${J(lp(hw.a2))})`);
      const blind = MUT.load('src/ws-handler.js', anchored(WSRC9, ", ...(rq && rq.part ? { loadPart: rq.part } : {}) }));", ' }));', 'the helper road blind to the part'), 'helper-part-blind');
      const hb = await twice(blind);
      ok(!!hb.a1 && !hb.a1.loadPart && !hb.a1.earlierNotShown && !!hb.a2 && !hb.a2.loadPart, `RED CONTROL (bc27d5437's road): the same part stored and served as the WHOLE log, nothing said at either attach — the leg above would be RED`);
      CX._setWholePagesForTest({ page: PAGE, long: LONG });
    }
    // (8) THE PAGE: the two sentences with zh / ja; a part whose newest records show no card is still said, never «no transcript»
    const CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf-8');
    const dictOf = async (f) => (await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)).default || {};
    const ZHd = await dictOf('i18n-zh.js'), JAd = await dictOf('i18n-ja.js');
    const KEYS = ['Only the newest part of this agent’s log is shown ({shown} MB of {total} MB) — the rest is too large to show here.', 'Records of this agent’s log not shown, each too large to show here: {n} ({mb} MB).'];
    const missing = KEYS.filter((k) => !CV.includes(`t('${k}'`) || typeof ZHd[k] !== 'string' || typeof JAd[k] !== 'string');
    // …said in the log's ONE head line (主开发 r8917, the train's law of record 2993): the view's headLineText, lifted from the shipped source
    // with the words it calls, gives the part's words where the head line says what is not shown — never a record row, never a second line.
    // RED: a head line without the part (the train's line as it stood before this unit)
    const liftHead = (src) => {
      const body = ['function subagentPartWords(', 'function earlierNotShownText(', 'function headLineText('].map((f) => { const a = src.indexOf(f), b = a >= 0 ? src.indexOf('\n}\n', a) : -1; return a >= 0 && b > a ? src.slice(a, b + 2) : null; });
      return body.every(Boolean) ? new Function('t', `${body.join('\n')}\nreturn headLineText;`)((s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? String(v[k]) : m))) : null;
    };
    const headOf = (src) => { const f = liftHead(src); return f ? { part: f({ loadPart: { why: 'too-large', shownMb: 32, totalMb: 48 } }), whole: f({}), ens: f({ earlierNotShown: { n: 3 } }) } : null; };
    const hd = headOf(CV), hdRed = headOf(anchored(CV, ', subagentPartWords(msg && msg.loadPart)]', ']', 'the head line without the part'));
    const PART_SAID = /^Only the newest part of this agent’s log is shown \(32 MB of 48 MB\)/;
    ok(!missing.length && !!hd && PART_SAID.test(hd.part) && hd.whole === '' && /^The first 3 records of this helper's log are not shown/.test(hd.ens)
      && !!hdRed && !PART_SAID.test(hdRed.part) && /\} else if \(headLineText\(msg\)\) \{/.test(CV) && !CV.includes('appendSystem(partWords)'),
      `the page's two sentences with zh / ja rows (${KEYS.map((k) => ZHd[k]).join(' | ')}), said in the log's one head line (${hd && hd.part.slice(0, 60)}…); a part with no card is said, never «no transcript»; RED CONTROL (a head line without the part): «${hdRed && hdRed.part}»${missing.length ? ' — MISSING: ' + missing.join(' / ') : ''}`);
  } finally { CX._setWholePagesForTest({}); T._resetForTest(); }
}

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
