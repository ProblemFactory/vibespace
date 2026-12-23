#!/usr/bin/env node
// test-slab-device-results.mjs — THE SLAB's RESULTS ON A PAIRED MACHINE (road (B); lane lg-rewind, 主开发 r10681): a paired machine's
// conversation this hub does not run is answered by the machine's agent from its OWN slab (src/agentd/agentd.js gapSlab →
// src/transcript-service.js gapSlabHere). With this unit the agent draws a call whose result lies past the slab's last line WITH that
// result — the same result column (src/transcript-folds.js), run in the agent's own process — as the hub's slab draws it. Its laws, each
// with its leg and its red:
//   §1 THE WORD: the agent names 'gap-results'; the hub asks results only of an agent that names it (an older agent is asked as today)
//   §1b THE PAGE READ DOWNWARD (主开发 r16099): the agent hears the same words the hub's own read hears, and cuts and names its page alike
//   §2 ONE WAIT: the page's own wait handed down to the agent, inside the transcript op's stall bound (30 s, less the way back)
//   §3 CAUSES BY NAME: a refusal of the machine's read comes back as its cause; «device unreachable» only where the machine was not reached
//   §4 THE MACHINE's MEMORY: the column in the agent's folds, under the device's 32 MiB, paged by the device's page; measured bytes
//   §5 NOTHING OF A CONVERSATION's WORDS STAYS RESIDENT in the agent once its ask has settled
// A REAL agent (data/bin/vibespace-agentd.js, started as test-transcript-parity starts it) answers every green road; each red is planted
// in a copy of the module and run in this process on the agent's own code path (its folds in place, as on a machine). Every transcript is
// a made-up one written at run time in this run's scratch HOME (never a real one); no real CLI, no billed turn.
import './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratchDir, endDaemonsAndWait } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, extra) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok(cond, name): the condition of «${n}» is a ${typeof c}, not a boolean`);
  if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 1500)); }
};
// a leg's own throw is that leg's red, never the end of the suite (every later leg still runs, and the agent is ended)
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw — ${(e && (e.code || e.message)) || e}`, e && e.stack ? String(e.stack).split('\n').slice(0, 4) : undefined); } };
const J = (x) => JSON.stringify(x);
const KiB = 1024, MiB = 1024 * 1024;

// ── the scratch HOME, set BEFORE any of the tree's modules (the agent inherits it through its start's env) ──
// B-a2fc slice C (主开发 r11469 / r11642): ONE root, minted by scratchDir under /tmp and STAMPED with this run's record; the HOME, the
// manager's data and any leg's own folder are folders in it (the home holds no record of its own)
const SCR = scratchDir('slabdev');
const home = path.join(SCR, 'home'); fs.mkdirSync(home);
process.env.HOME = home;
const origHomedir = os.homedir;
os.homedir = () => home;
const CWD = '/tmp/vsslabdev', PROJ = path.join(home, '.claude', 'projects', '-tmp-vsslabdev');
fs.mkdirSync(PROJ, { recursive: true });

const TS_PATH = path.join(REPO, 'src/transcript-service.js');
const TS_SRC = fs.readFileSync(TS_PATH, 'utf8'), AG_SRC = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
const CL_SRC = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8'), CX_SRC = fs.readFileSync(path.join(REPO, 'src/adapters/codex.js'), 'utf8');
const TSM = require(TS_PATH), FOLDS = require(path.join(REPO, 'src/transcript-folds.js')), FOLDS_SRC = fs.readFileSync(path.join(REPO, 'src/transcript-folds.js'), 'utf8');
const C = require(path.join(REPO, 'src/adapters/codex.js')), TW = require(path.join(REPO, 'src/transcript-worker.js'));
// THE AGENT's OWN ROAD in this process (the reds): every reader op IN PLACE on this loop, as a machine's agent runs it (its bundle ships
// no worker script: src/adapters/codex.js _transcriptPoolGet) — the device's page and budget
C._setTranscriptPoolForTest({ inPlace: true, call: async (op, payload) => (await TW.runOp(op, payload)).result });
const SS = require(path.join(REPO, 'src/session-store.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const loadAt = (file, src) => { const mod = { exports: {} }; new Function('require', 'module', 'exports', '__filename', '__dirname', src)(createRequire(file), mod, mod.exports, file, path.dirname(file)); return mod.exports; };
const serviceOf = (T, hosts = null) => T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts });

// ── the scenes (made-up ids keep the minted shapes) ──
const T0 = Date.UTC(2026, 11, 9, 9), iso = (k) => new Date(T0 + k * 1000).toISOString();
const U = (n) => `e5e50000-0000-4000-8000-${(0x300000 + n).toString(16).padStart(12, '0')}`;
const SIDS = { a: 'e5e50000-0000-4000-8000-0000000c0001', down: 'e5e50000-0000-4000-8000-0000000c0021', big: 'e5e50000-0000-4000-8000-0000000c0002', red: 'e5e50000-0000-4000-8000-0000000c0003', redg: 'e5e50000-0000-4000-8000-0000000c0004', other: 'e5e50000-0000-4000-8000-0000000c00aa', six: 'e5e50000-0000-4000-8000-0000000c0006', gone: 'e5e50000-0000-4000-8000-0000000c00ff', m1: 'e5e50000-0000-4000-8000-0000000c0011', m2: 'e5e50000-0000-4000-8000-0000000c0012', five: 'e5e50000-0000-4000-8000-0000000c0005' };
const HOST = 'h-slabdev';
const refOf = (sid, host = HOST) => ({ backend: 'claude', sessionId: sid, cwd: CWD, ...(host ? { host } : {}) });
function maker(sid) {
  const recs = [], mark = {};
  let n = 0, m = 0, prev = null;
  const put = (o, name) => { if (name) mark[name] = recs.length; recs.push(o); if (o.uuid) prev = o.uuid; return recs.length - 1; };
  const base = () => ({ parentUuid: prev, isSidechain: false, uuid: U(++n), timestamp: iso(n), sessionId: sid });
  const said = (block, name, mid = `msg_e5${String(++m).padStart(10, '0')}`) => put({ ...base(), type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [block] } }, name);
  return {
    recs, mark,
    person: (t, name) => put({ ...base(), type: 'user', message: { role: 'user', content: t } }, name),
    text: (t, name) => said({ type: 'text', text: t }, name),
    call: (id, cmd, name) => said({ type: 'tool_use', id, name: 'Bash', input: { command: cmd } }, name),
    part: (mid, block, name) => said(block, name, mid),   // one of several records of ONE message
    result: (id, t, name) => put({ ...base(), type: 'user', message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content: t }] } }, name),
  };
}
const NOBODY_ID = 'toolu_01E5i00000000000000000';   // a call no line answers
const FAR = 'toolu_01E5g00000000000000001', NEAR = 'toolu_01E5g00000000000000002', RUN = 'toolu_01E5g00000000000000003';
const fill = (i) => `toolu_01E5h${String(i).padStart(15, '0')}`;
// a call whose result is FAR below it, a call answered beside it, a call still running at the file's end
function sceneA(sid, { fillers = 24, pad = 0 } = {}) {
  const c = maker(sid);
  c.person('first ask: list the files', 'p1');
  c.call(FAR, 'ls -la', 'farCall');
  c.call(NEAR, 'pwd', 'nearCall'); c.result(NEAR, '/home/e5', 'nearResult');
  for (let i = 0; i < fillers; i++) { c.text(`a note ${i} while the listing runs${pad ? ' ' + 'p'.repeat(pad) : ''}`); c.call(fill(i), `echo ${i}`); c.result(fill(i), `${i}`); }
  c.result(FAR, 'total 3\nfile-one\nfile-two', 'farResult');
  c.person('second ask: wait for it', 'p2');
  c.call(RUN, 'sleep 600', 'runCall');
  c.text('waiting for it', 'last');
  return c;
}
const writeScene = (sid, recs) => { const fp = path.join(PROJ, `${sid}.jsonl`); fs.writeFileSync(fp, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); return fp; };
const linesOf = (fp) => { const L = fs.readFileSync(fp, 'utf8').split('\n'); if (L[L.length - 1] === '') L.pop(); return L; };
const wholeOf = (fp, prefix, sid) => { const mm = createMessageManager('claude', prefix, { threadId: sid }); mm.convertHistory(linesOf(fp).map((l) => JSON.parse(l)).filter((r) => !SS.isSubagentMessage(r))); return mm.messages.slice(); };
const cardOf = (msgs, id) => (msgs || []).find((m) => m && typeof m.id === 'string' && m.id.endsWith(`:t:${id}`)) || null;
const toolView = (m) => (m ? { status: m.status, block: m.content && m.content[0] ? (({ type, toolCallId, toolName, input, output, status }) => ({ type, toolCallId, toolName, input, output: output ?? null, status: status ?? null }))(m.content[0]) : null } : null);
const pressOf = async (H, ref, fp, to, opts = {}) => { try { return { slab: await H.gapSlabAt(ref, fp, 0, to, { prefix: 'gap', results: true, ...opts }) }; } catch (e) { return { code: (e && e.code) || String(e) }; } };

// ── THE REAL AGENT ──
const dataDir = path.join(SCR, 'data'); fs.mkdirSync(dataDir);
const AGENT_ROOT = path.join(home, 'agentd-root');
process.env.VIBESPACE_AGENTD_ROOT = AGENT_ROOT;
// the end armed BEFORE the start (B-a2fc slice C): on exit and on SIGTERM, SIGINT and SIGHUP the agent is ended by its own birth
// record (scratch.mjs endDaemonsAndWait), then the root goes; the teardown below ends it first on the ordinary road
process.on('exit', () => { try { endDaemonsAndWait(AGENT_ROOT); } catch { } try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
// the hub's view of the machine: its agent as the hub reaches it (hosts.deviceBounded), the capabilities it says, every slab ask seen
const machine = (caps = null, via = dm) => { const seen = []; return { seen, dm: { connect: async () => (caps ? { info: { capabilities: caps } } : via.connect()), transcriptOp: async (m, r, p, info) => { seen.push({ m, p: { ...(p || {}) } }); return via.transcriptOp(m, r, p, info); } } }; };
const hubOver = (T, mc) => serviceOf(T, { deviceBounded: async () => mc.dm });
// the reds' pages in this process, handed small (the reader's seam): a column of a few MiB takes many pages, its loop turning between
const SMALL_PAGE = { bytes: 64 * KiB, ms: 60000, chunk: 64 * KiB };

try {
const conn = await dm.connect();
const CAPS = (conn && conn.info && Array.isArray(conn.info.capabilities)) ? conn.info.capabilities : [];

console.log('§1 THE WORD (r10681 law 1): the agent names gap-results; the hub asks results only of an agent that names it');
await leg('§1', async () => {
  const c = sceneA(SIDS.a), fp = writeScene(SIDS.a, c.recs), to = c.mark.nearResult + 1, ref = refOf(SIDS.a);
  const ask = async (T, caps) => { const mc = machine(caps), H = hubOver(T, mc), g = await H.gapInfo(ref); const r = await pressOf(H, ref, g.fp, to); return { fp: g.fp, far: r.slab ? toolView(cardOf(r.slab.messages, FAR)) : r.code, asked: mc.seen.filter((x) => x.m === 'gapSlab').map((x) => x.p) }; };
  const now = await ask(TSM, null), older = await ask(TSM, CAPS.filter((x) => x !== 'gap-results')), whole = toolView(cardOf(wholeOf(fp, 'gap', SIDS.a), FAR));
  ok(CAPS.includes('gap-results') && CAPS.includes('gap-snap') && typeof now.fp === 'string' && now.asked.length === 1 && now.asked[0].results === 1 && J(now.far) === J(whole) && now.far.status === 'complete',
    `the machine's agent names 'gap-results' and, asked with it, draws the call whose result lies ${c.mark.farResult - c.mark.farCall} lines below the slab WITH that result, as the whole conversion draws it (${now.far && now.far.status}: «${now.far && now.far.block && String(now.far.block.output).split('\n')[0]}…»)`, { now, whole });
  ok(older.asked.length === 1 && !('results' in older.asked[0]) && !('waitMs' in older.asked[0]) && !!older.far && older.far.status === 'pending',
    `an agent that does not name the word is asked as today (no results, no wait): its slab, the far call «running…» — the older agent's road (${older.far && older.far.status})`, older);
  const red = await ask(loadAt(TS_PATH, anchored(TS_SRC, 'if (capParams && caps.includes(capParams.cap)) {', 'if (capParams) {', 'the word not asked')), CAPS.filter((x) => x !== 'gap-results'));
  ok(red.asked.length === 1 && red.asked[0].results === 1, 'RED CONTROL — the word not asked: an older agent is asked for results its capabilities do not name', red.asked);
  ok(TS_SRC.includes('      if (capParams && caps.includes(capParams.cap)) { params = { ...(params || {}), ...capParams.params }; named = true; }') && TS_SRC.includes("results ? { cap: 'gap-results', params: { results: 1, waitMs: deviceWaitOf(rangeWaitMs) }, late: 'range-not-ready' } : null });")
    && /capabilities: \[[^\]]*'gap-results'/.test(AG_SRC) && AG_SRC.includes("else if (m === 'gapSlab') result = await svc.gapSlabHere(ref, msg.params || {});"),
    'THE CAPABILITY GATE: the hub adds `results` to its slab ask only where the agent\'s hello-ack names gap-results; the agent answers its slab by the shared module (gapSlabHere)');
});

console.log('§1b THE PAGE READ DOWNWARD ON A MACHINE (主开发 r16099): the agent hears the same words as the hub\'s own read');
await leg('§1b', async () => {
  // lines: 0 p · 1 text · 2 p · 3 thinking, 4 call, [5 its result], 6 thinking, 7 text of ONE message · 8 p · 9 text
  const c = maker(SIDS.down), M = 'msg_e5down000001', CALL = 'toolu_01E5d00000000000000001';
  c.person('first ask', 'p1'); c.text('a first answer'); c.person('second ask', 'p2');
  c.part(M, { type: 'thinking', thinking: 'first the folder' }, 'begins'); c.part(M, { type: 'tool_use', id: CALL, name: 'Bash', input: { command: 'pwd' } }); c.result(CALL, '/home/e5');
  c.part(M, { type: 'thinking', thinking: 'now the answer' }); c.part(M, { type: 'text', text: 'the folder is /home/e5' }, 'inside');
  c.person('third ask', 'p3'); c.text('a last answer');
  const fp = writeScene(SIDS.down, c.recs), total = c.recs.length, ref = refOf(SIDS.down), own = serviceOf(TSM), asks = { 'the message begins here': [c.mark.begins, total, true], 'goes on inside it': [c.mark.inside, total, true], 'a jump set down inside it': [c.mark.inside, total, false], 'asked to end inside it': [0, c.mark.inside, false] };
  const view = (r) => ({ from: r.fromLine, to: r.toLine, cards: (r.messages || []).map((x) => ({ id: x.id, role: x.role, content: x.content })) }), ids = (v) => v.cards.map((x) => x.id);
  const read = async (S, r, file, [from, to, follows]) => view(await S.gapSlabAt(r, file, from, to, { prefix: 'gap', snapEnd: true, follows, totalLines: total }));
  const mc = machine(null), H = hubOver(TSM, mc), g = await H.gapInfo(ref), near = {}, there = {};
  for (const [name, x] of Object.entries(asks)) { near[name] = await read(own, refOf(SIDS.down, null), fp, x); there[name] = await read(H, ref, g.fp, x); }
  const sent = mc.seen.filter((x) => x.m === 'gapSlab').map((x) => x.p), begins = near['the message begins here'], inside = near['goes on inside it'], jump = near['a jump set down inside it'], ends = near['asked to end inside it'];
  ok(begins.from === c.mark.begins && ids(begins).includes(`gap:m:${M}`) && inside.from === c.mark.inside && ids(inside)[0] === `gap:m:${M}@L${c.mark.inside}` && jump.from === c.mark.p3 && ends.to === c.mark.inside - 1,
    'the scene stands on the hub\'s own read: a message that begins the page stays under its own ids, the rest of one is kept under the exit\'s id, a jump leaves it to the page above, a page asked to end inside it ends before it', { begins: ids(begins), inside: ids(inside), jump, ends: ends.to });
  ok(J(there) === J(near), 'the machine\'s agent, asked with the downward page\'s three words, answers the same lines, the same ids and the same cards as the hub\'s own read of that file', Object.fromEntries(Object.keys(asks).map((k) => [k, { there: [there[k].from, there[k].to, ...ids(there[k])], near: [near[k].from, near[k].to, ...ids(near[k])] }])));
  ok(sent.length === 4 && sent.every((p) => p.snap === 1 && p.snapEnd === 1 && p.totalLines === total) && sent.map((p) => p.follows ?? 0).join() === '1,1,0,0', 'each ask carried the words to the machine: the end cut at a message, the file\'s length, and «goes on from the page above» only where the page said it', sent);
  // the agent's own answer in this process: as it stands, and one that does not hear the word
  const agent = async (T) => view(await serviceOf(T).gapSlabHere(refOf(SIDS.down, null), sent[1]));
  const hears = await agent(TSM), deaf = await agent(loadAt(TS_PATH, anchored(TS_SRC, 'follows: !!p.follows, ', '', 'an agent that does not hear the word')));
  ok(J(hears) === J(inside) && deaf.from === c.mark.p3 && !ids(deaf).some((id) => id.includes(M)), 'RED CONTROL — an agent that does not hear the word skips the rest of the message: it stands on no page', { hears: ids(hears), deaf: [deaf.from, ...ids(deaf)] });
});

console.log('§2 ONE WAIT (r10681 law 2): the page\'s wait handed down, inside the transcript op\'s stall bound');
await leg('§2', async () => {
  ok(TSM.DEVICE_STALL_MS === 30000 && TSM.DEVICE_WAIT_MAX === TSM.DEVICE_STALL_MS - 5000 && TSM.deviceWaitOf(10000) === 10000 && TSM.deviceWaitOf(60000) === TSM.DEVICE_WAIT_MAX && TSM.deviceWaitOf(0) === 10000
    && CL_SRC.includes("stall = setTimeout(() => { cleanup(); rejectP(Object.assign(new Error('transcript-op stalled'), { code: 'transcript-op-stalled' })); }, 30000); };")
    && TSM.agentWaitOf(10000, 0) === 10000 && TSM.agentWaitOf(10000, 20000) === 5000 && TSM.agentWaitOf(10000, 30000) === 0 && TSM.agentWaitOf(60000, 1000) === 24000
    && TS_SRC.includes('...(named ? { results: true, rangeWaitMs: deviceWaitOf(p.waitMs), resultsSince: t0 } : {})') && TS_SRC.includes('Number.isFinite(resultsSince) ? agentWaitOf(rangeWaitMs, Date.now() - resultsSince) : rangeWaitMs'),
    `the wait handed is the page's own (10 s → ${TSM.deviceWaitOf(10000)} ms), never past the op's stall bound less the answer's way back (60 s → ${TSM.deviceWaitOf(60000)} ms; the bound src/agentd/client.js transcriptOp's 30 s); on the machine it is counted from the ask's receipt (10 s handed, 20 s spent on the slab's read → ${TSM.agentWaitOf(10000, 20000)} ms; 30 s spent → ${TSM.agentWaitOf(10000, 30000)}: refused at once) — the whole answer leaves inside the op's clock`);
  // the machine takes it: a page whose wait is 1 ms over a file whose column takes SEVERAL of the agent's pages (4 MiB of whole-line
  // windows a page: its loop turns between them, so the wait can come due) is refused BY NAME at that wait
  const c = sceneA(SIDS.big, { fillers: 5000, pad: 2800 }), fp = writeScene(SIDS.big, c.recs), to = c.mark.nearResult + 1, ref = refOf(SIDS.big);
  const mc = machine(null), H = hubOver(TSM, mc), g = await H.gapInfo(ref);
  const r = await pressOf(H, ref, g.fp, to, { rangeWaitMs: 1 });
  ok(r.code === 'range-not-ready' && mc.seen.filter((x) => x.m === 'gapSlab').length >= 1 && mc.seen.filter((x) => x.m === 'gapSlab').every((x) => x.p.waitMs === 1),
    `a page with a 1 ms wait over a ${Math.round(fs.statSync(fp).size / MiB)} MiB transcript: the agent takes the handed wait and answers BY NAME (${r.code}), never with its own`, { r: r.code, asked: mc.seen.map((x) => x.p.waitMs) });
  // r10772 R5, A PAIRED CONTROL: one setup on the agent's own code path in this process (twin files, pages handed small — 64 KiB: its
  // loop turns between them, as the agent's does), the green and the red differing ONLY in the wait handed
  const cr = sceneA(SIDS.red, { fillers: 2000, pad: 200 }); writeScene(SIDS.red, cr.recs); writeScene(SIDS.redg, sceneA(SIDS.redg, { fillers: 2000, pad: 200 }).recs);
  const AGR = serviceOf(loadAt(TS_PATH, anchored(TS_SRC, '...(named ? { results: true, rangeWaitMs: deviceWaitOf(p.waitMs), resultsSince: t0 } : {})', '...(named ? { results: true } : {})', 'the wait not handed')));
  const AGG = serviceOf(TSM), ask2 = (S, sid) => S.gapSlabHere(refOf(sid, null), { snap: 1, fromLine: 0, toLine: cr.mark.nearResult + 1, results: 1, waitMs: 1 });
  let rg, rr; C._setPageForTest(SMALL_PAGE);
  try { rg = await ask2(AGG, SIDS.redg); rr = await ask2(AGR, SIDS.red); } finally { C._setPageForTest(null); }
  ok(rg.refused === 'range-not-ready', `the same setup in this process, the wait handed (1 ms): refused BY NAME at it (${rg.refused || 'drawn'})`);
  ok(!rr.refused && !!cardOf(rr.messages, FAR) && cardOf(rr.messages, FAR).status === 'complete', `RED CONTROL (paired, r10772 R5) — the same setup with the wait not handed: the agent waits its own (the route's 10 s) — a second wait behind the page's, the page drawn late (${rr.refused || 'drawn'})`);
});

console.log('§3 CAUSES BY NAME (r10681 law 3): the machine\'s refusal comes back as its cause; «device unreachable» only where the machine was not reached');
await leg('§3', async () => {
  const c = sceneA(SIDS.a), to = c.mark.nearResult + 1;
  const mc = machine(null), H = hubOver(TSM, mc), handle = (await H.gapInfo(refOf(SIDS.a))).fp;
  // (a) not ready inside the handed wait: §2's range-not-ready. (b) no transcript on the machine under this conversation
  const gone = await pressOf(H, refOf(SIDS.gone), handle, 5);
  // (c) the machine not reached (no link: its bounded reach refused)
  const Hx = serviceOf(TSM, { deviceBounded: async () => { throw Object.assign(new Error('no route to the machine'), { code: 'EHOSTUNREACH' }); } });
  const away = await pressOf(Hx, refOf(SIDS.a), handle, to);
  ok(gone.code === 'transcript-unreadable' && away.code === 'device-unreachable',
    `a conversation the machine holds no transcript of: refused BY NAME (${gone.code}: its history not read — never an empty page); the machine not reached: «device unreachable» (${away.code}) — that one case`, { gone, away });
  // RED (the release's handler, its error a failed op): the agent's refusal thrown on the link — the hub can only say «device unreachable»
  const cb = sceneA(SIDS.five, { fillers: 2000, pad: 200 }); writeScene(SIDS.five, cb.recs);
  const AGR = serviceOf(loadAt(TS_PATH, anchored(TS_SRC, '    } catch (e) { if (!named) throw e; return namedRefusal(e); }\n  }\n', '    } catch (e) { throw e; }\n  }\n', 'the agent\'s refusal thrown (the release\'s)')));
  const link = { connect: async () => ({ info: { capabilities: CAPS } }), transcriptOp: async (m, r, p) => { if (m !== 'gapSlab') return dm.transcriptOp(m, r, p); try { return await AGR.gapSlabHere({ ...r }, p); } catch (e) { throw new Error(String((e && (e.code || e.message)) || e)); } } };
  let red; C._setPageForTest(SMALL_PAGE);
  try { red = await pressOf(serviceOf(TSM, { deviceBounded: async () => link }), refOf(SIDS.five), handle, cb.mark.nearResult + 1, { rangeWaitMs: 1 }); } finally { C._setPageForTest(null); }
  ok(red.code === 'device-unreachable', `RED CONTROL — the agent's refusal thrown on the link (the release's handler): a machine that answered is said «device unreachable» (${red.code})`, red);
});

console.log('§3b THE MACHINE\'s WORDS, AN ASK WITHOUT snap, A LATE ANSWER (主开发 r10710 (i)–(iii))');
await leg('§3b', async () => {
  const c = sceneA(SIDS.a), to = c.mark.nearResult + 1, handle = (await hubOver(TSM, machine(null)).gapInfo(refOf(SIDS.a))).fp;
  const answering = (fn) => ({ connect: async () => ({ info: { capabilities: CAPS } }), transcriptOp: async (m, r, p, info) => (m === 'gapSlab' ? fn(p) : dm.transcriptOp(m, r, p, info)) });
  const throwOf = async (T, link) => { try { await serviceOf(T, { deviceBounded: async () => link }).gapSlabAt(refOf(SIDS.a), handle, 0, to, { prefix: 'gap', results: true }); return null; } catch (e) { return e; } };
  // (i) the machine's «why» is its free text: bounded at the hub (plain text, WHY_MAX characters); the reader cause a code word or none
  const LONG = '<b>' + 'x'.repeat(5000) + '\u2028\n\u0007 the end';
  const wild = answering(async () => ({ refused: 'transcript_reader_restarting', why: LONG, readerCause: 'a cause with spaces', retryAt: Date.now() + 3600000 }));
  const e = await throwOf(TSM, wild), body = e ? C.readerRefusedAnswer(e).body : null;
  const plain = (t) => typeof t === 'string' && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(t);
  ok(!!e && e.code === 'transcript_reader_restarting' && plain(e.why) && e.why.length === TSM.WHY_MAX && e.readerCause === null && e.retryAt <= Date.now() + 2000 && !!body && plain(body.error) && body.error.length <= 80 + TSM.WHY_MAX,
    `the machine's words bounded at the hub: ${LONG.length} characters with line separators and controls become ${e && e.why && e.why.length} of plain text; a reader cause that is no code word is none; the retry time the hub's own (the route's 503 body carries ${body && body.error && body.error.length} characters; the page words the refusal by its code and cause, never this text)`, e && { why: e.why && e.why.slice(0, 40), cause: e.readerCause, error: body && body.error && body.error.length });
  const er = await throwOf(loadAt(TS_PATH, anchored(TS_SRC, "const plainWhy = (w) => (typeof w === 'string' && w ?", "const plainWhy = (w) => (typeof w === 'string' && w ? w : null); const plainWhy0 = (w) => (typeof w === 'string' && w ?", 'the machine\'s words unbounded')), wild);
  ok(!!er && typeof er.why === 'string' && er.why.length === LONG.length && C.readerRefusedAnswer(er).body.error.length > LONG.length, `RED CONTROL — the machine's words unbounded: the 503 body carries all ${er && er.why && er.why.length} characters, line separators and controls among them`);
  // (ii) an ask with results and WITHOUT snap (the hub never asks so: its ask carries snap) is refused BY NAME on the agent
  const AG = serviceOf(TSM), ns = await AG.gapSlabHere(refOf(SIDS.a, null), { results: 1, fromLine: 0, toLine: to });
  const nsr = await serviceOf(loadAt(TS_PATH, anchored(TS_SRC, "    if (named && !p.snap) return { refused: 'transcript-unreadable', why: 'results are answered with the run-snapped slab only' };\n", '', 'an ask without snap answered'))).gapSlabHere(refOf(SIDS.a, null), { results: 1, fromLine: 0, toLine: to });
  ok(ns.refused === 'transcript-unreadable' && !ns.messages && TS_SRC.includes("const viaDev = await tryDevice(norm(ref), 'gapSlab', { fromLine, toLine, snap: 1, "),
    `an ask with results and without snap is refused BY NAME on the agent (${ns.refused}: «${ns.why}»), never answered with a slab that looked for none nor a thrown error; the hub's one ask carries snap (pinned)`);
  ok(Array.isArray(nsr.messages) && !nsr.refused, 'RED CONTROL — an ask without snap answered: the plain slab comes back, its calls «running…» though results were asked (and a read error there would be thrown)');
  // (iii) ONE WAIT: the hub's own clocks around the op ended on a machine this ask reached (a stall is said only once its answer came)
  const late = (code) => answering(async () => { throw Object.assign(new Error(code), { code }); });
  const s1 = await throwOf(TSM, late('transcript-op-stalled')), s2 = await throwOf(TSM, late('request-timeout')), s3 = await throwOf(TSM, late('ECONNRESET'));
  const sr = await throwOf(loadAt(TS_PATH, anchored(TS_SRC, "if (named && capParams.late && e && e.code === 'transcript-op-stalled') throw", "if (named && capParams.late && e && false) throw", 'a late answer not said')), late('transcript-op-stalled'));
  const s2r = await throwOf(loadAt(TS_PATH, anchored(TS_SRC, "if (named && capParams.late && e && e.code === 'transcript-op-stalled') throw", "if (named && capParams.late && e && (e.code === 'transcript-op-stalled' || e.code === 'request-timeout')) throw", 'the ack\'s own timeout said «still being read» (this tip)')), late('request-timeout'));
  ok(!!s1 && s1.code === 'range-not-ready' && !!s2 && s2.code === 'device-unreachable' && !!s3 && s3.code === 'device-unreachable',
    `«still being read» only of a machine that acknowledged (r10772 R2): the op's stall, said once the machine's ack came — «still being read» with its Retry (${s1 && s1.code}); no ack in its 60 s — nothing is being read: the release's «device unreachable» (${s2 && s2.code}); a link cut mid-op — «device unreachable» (${s3 && s3.code})`);
  ok(!!s2r && s2r.code === 'range-not-ready', `RED CONTROL — the ack's own timeout said «still being read» (this tip): a Retry goes round on untrue words (${s2r && s2r.code})`);
  ok(!!sr && sr.code === 'device-unreachable', `RED CONTROL — a late answer not said: a machine that answered after the op's clock is said «device unreachable» (${sr && sr.code})`);
});

console.log('§3c A LINK LOST AFTER THE ACK, AND ONE WAIT ON THE SECOND ASK (主开发 r10772 R1, R3)');
await leg('§3c', async () => {
  // R1: the link dies AFTER the ack, while the answer streams (the mux's dead link calls every session's onClose): the op ends AT ONCE
  // by its code — never the stall's thirty seconds then «still being read»
  const CL_PATH = path.join(REPO, 'src/agentd/client.js');
  const linkLoss = async (DM) => {
    const dd = fs.mkdtempSync(path.join(SCR, 'dm-'));
    const d = new DM({ dataDir: dd, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
    const conn = { nextChan: 1, sessions: new Map() };
    d.connect = async () => conn;
    d._request = async () => ({ sending: 64 });   // the ack: 64 bytes on their way
    let out = 'still waiting';
    d.transcriptOp('gapSlab', refOf(SIDS.a, null), {}).then(() => { out = 'answered'; }, (e) => { out = (e && e.code) || String(e); });
    await new Promise((r) => setImmediate(r));
    for (const sess of conn.sessions.values()) sess.onClose?.();   // the dead link, as the mux reports it
    await new Promise((r) => setTimeout(r, 50));
    fs.rmSync(dd, { recursive: true, force: true });
    return out;
  };
  const lost = await linkLoss(DeviceManager);
  const lostRed = await linkLoss(loadAt(CL_PATH, anchored(CL_SRC, "      onClose: () => { cleanup(); rejectP(Object.assign(new Error('the link to the machine was lost while it answered'), { code: 'transcript-op-link-lost' })); },\n", '', 'no end on a lost link (this tip)')).DeviceManager);
  const hubLost = await (async () => { try { await serviceOf(TSM, { deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: CAPS } }), transcriptOp: async (m, r, p, info) => { if (m === 'gapSlab') throw Object.assign(new Error('lost'), { code: 'transcript-op-link-lost' }); return dm.transcriptOp(m, r, p, info); } }) }).gapSlabAt(refOf(SIDS.a), (await hubOver(TSM, machine(null)).gapInfo(refOf(SIDS.a))).fp, 0, 4, { prefix: 'gap', results: true }); return null; } catch (e) { return e.code; } })();
  ok(lost === 'transcript-op-link-lost' && hubLost === 'device-unreachable', `a link lost after the ack ends the op at once by its code (${lost}), and the page reads «device unreachable» (${hubLost})`);
  ok(lostRed === 'still waiting', `RED CONTROL — no end on a lost link (this tip): the op still waits for the stall's thirty seconds (${lostRed})`);
  // R3: THE SENT-ROWS ROAD — the first answer names an id it was not handed (one with rows here, of this machine), the hub asks again:
  // the second ask is handed what is LEFT of the page's wait (the first took a placed 120 ms; the product reads its own clock, on which a timer of
  // 120 ms may stand as 119: that one millisecond is allowed, 主开发 r16099)
  const SPm = require(path.join(REPO, 'src/sent-provenance.js'));
  const handle = (await hubOver(TSM, machine(null)).gapInfo(refOf(SIDS.a))).fp;
  const secondAsk = async (T) => {
    const waits = [];
    const link = { connect: async () => ({ info: { capabilities: CAPS } }), transcriptOp: async (m, r, p, info) => {
      if (m !== 'gapSlab') return dm.transcriptOp(m, r, p, info);
      waits.push(p.waitMs);
      if (waits.length === 1) { if (info) info.unhanded = [SIDS.other]; await new Promise((res) => setTimeout(res, 120)); }
      return { messages: [], fromLine: 0, toLine: 4 };
    } };
    SPm.setSource((c) => (c === SIDS.other ? [{ at: Date.now(), kind: 'person', text: 'a row sent from this hub' }] : null));
    try { await serviceOf(T, { deviceBounded: async () => link }).gapSlabAt(refOf(SIDS.a), handle, 0, 4, { prefix: 'gap', results: true, rangeWaitMs: 5000 }); }
    finally { SPm.setSource(null); }
    return waits;
  };
  const w = await secondAsk(TSM), wr = await secondAsk(loadAt(TS_PATH, anchored(TS_SRC, "      const left = named && Number(params && params.waitMs) > 0 ? { waitMs: Math.max(1, Number(params.waitMs) - (Date.now() - t0)) } : {};\n", "      const left = {};\n", 'the whole wait again (this tip)')));
  ok(w.length === 2 && w[0] === 5000 && w[1] > 0 && w[1] <= 5000 - 119, `on the sent-rows road the second ask is handed what is LEFT of the page's wait (${w.join(' then ')} ms; the first answer took 120)`, w);
  ok(wr.length === 2 && wr[1] === 5000, `RED CONTROL — the whole wait again on the second ask (this tip): two handed waits back to back (${wr.join(' then ')} ms)`, wr);
});

console.log('§4 THE MACHINE\'s MEMORY (r10681 law 4): the column in the agent\'s folds, under the device\'s 32 MiB, paged by the device\'s page');
await leg('§4', async () => {
  const st = await dm.transcriptOp('folds', refOf(SIDS.a), { q: { kind: 'status' } });
  ok(!!st && st.known === true && st.budget === 32 * MiB && !!st.res && st.res.count > 0 && st.res.bytes === 2 * 1024 * 4 + 64 && st.counted >= st.res.bytes,
    `on the machine the column lives in its agent's folds (in place on its own loop), counted under the device's budget (${st && st.budget} bytes) — ${st && st.res && st.res.count} results, ${st && st.res && st.res.bytes} bytes`, st);
  ok(FOLDS.DEVICE_BUDGET === 32 * MiB && FOLDS.DEVICE_PAGE.bytes === 4 * MiB && FOLDS.DEVICE_PAGE.ms === 50 && CX_SRC.includes('pool.inPlace ? FOLDS.DEVICE_PAGE : FOLDS.PAGE'),
    'paged by the device\'s page (4 MiB or 50 ms, its loop turning between pages: src/adapters/codex.js foldedCall), never the hub\'s 64 MiB');
  // MEASURED: the column of the two fixtures' result counts (test-ax-budget's 2136, test-chat-paging §4i (e)'s 135), read in the agent
  const measure = async (sid, n) => {
    const c = maker(sid); c.person('many calls', 'p1'); c.call(RUN, 'sleep 600', 'runCall');   // the page's one open call: nothing answers it
    for (let i = 0; i < n; i++) { c.call(fill(10000 + i), `echo ${i}`); c.result(fill(10000 + i), `${i}`); }
    c.text('the end', 'last');
    writeScene(sid, c.recs);
    const H = hubOver(TSM, machine(null)), ref = refOf(sid), g = await H.gapInfo(ref);
    const r = await pressOf(H, ref, g.fp, 2, { rangeWaitMs: 25000 });   // a page whose open call nothing answers: the column to the file's end
    const s = await dm.transcriptOp('folds', ref, { q: { kind: 'status' } });
    return { drawn: !!r.slab, count: s && s.res ? s.res.count : null, bytes: s && s.res ? s.res.bytes : null };
  };
  const m1 = await measure(SIDS.m1, 2136), m2 = await measure(SIDS.m2, 135);
  ok(m1.drawn && m2.drawn && m1.count === 2136 && m1.bytes === 32832 && m2.count === 135 && m2.bytes === 8256,
    `MEASURED in the agent: ${m1.count} results (test-ax-budget's fixture count) ${m1.bytes} bytes, ${m2.count} (test-chat-paging §4i (e)'s) ${m2.bytes} bytes — under the device's 32 MiB`, { m1, m2 });
});

console.log('§4b A VERY LONG RESULT LINE ON THE MACHINE, AND THE STATUS OF THE STRETCH (主开发 r10772 R4, R6)');
await leg('§4b', () => {
  // R4: in place (this process's main thread, as the agent runs its folds) a candidate line past the device's long-line bound (handed
  // small here, 2048 bytes) is never read back — «not read», as the whole conversion draws such a line; RED: this tip reads and parses it
  const c = maker(SIDS.six); c.person('a long result', 'p1'); c.call(FAR, 'cat big', 'farCall'); c.call(NEAR, 'pwd', 'nearCall'); c.result(NEAR, '/home/e5', 'nearResult');
  c.result(FAR, 'z'.repeat(3000), 'farResult'); c.text('the end', 'last');
  const fp = writeScene(SIDS.six, c.recs);   // its own statement: test-architecture §51 judges a name by its whole declaration
  const FOLDS_RED = loadAt(path.join(REPO, 'src/transcript-folds.js'), anchored(FOLDS_SRC, '(isMainThread ? Math.min(_seam.line, _seam.devLong) : _seam.line)', '_seam.line', 'no device bound on the read-back (this tip)'));
  const ask = (M) => { M._setForTest({ devLong: 2048 }); try { const r = M.create().resLines(fp, [FAR], c.mark.nearResult + 1); return { found: r.found.length, unread: J(r.unread) }; } finally { M._setForTest({ devLong: null }); } };
  const g = ask(FOLDS), r = ask(FOLDS_RED);
  ok(g.found === 0 && g.unread === J([{ id: FAR, lines: [c.mark.farResult] }]), `on the machine a result line past its long-line bound is never read back (unread: line ${c.mark.farResult}), its call drawn as the whole conversion draws a line not read`, g);
  ok(r.found === 1, `RED CONTROL — no device bound on the read-back (this tip): the ${'3000'}-byte line read and parsed on the agent's loop`, r);
  // R6: the column's status counts its stretch before the column while that stretch is scanned (the account already did)
  const c6 = maker(SIDS.six); c6.person('many calls', 'p1'); for (let i = 0; i < 60; i++) { c6.call(fill(500 + i), `echo ${i}`); c6.result(fill(500 + i), `${i}`); } c6.text('the end', 'last');
  const fp6 = path.join(PROJ, 'status-pre.jsonl'); fs.writeFileSync(fp6, c6.recs.map((x) => JSON.stringify(x)).join('\n') + '\n');
  FOLDS._setForTest({ chunk: KiB });
  try {
    const F = FOLDS.create(), n = c6.recs.length; F.index(fp6);
    F.resLines(fp6, [NOBODY_ID], Math.floor(n * 0.75));
    FOLDS.paged(F, { page: { bytes: 1, ms: 3600000 } }, () => ({ result: F.resLines(fp6, [NOBODY_ID], Math.floor(n * 0.25)) }));
    const st = F.status(fp6).res;
    ok(!!st && !!st.pre && st.bytes === 2 * (2 * 1024 * 4 + 64), `the status says the column's bytes WITH the stretch scanned before it (${st && st.bytes}: two arrays of 1024 entries each, their frames)`, st);
  } finally { FOLDS._setForTest({ chunk: null }); }
});

console.log('§5 NOTHING OF A CONVERSATION\'s WORDS STAYS RESIDENT (r10681 law 5): once an ask has settled the agent keeps only the column');
await leg('§5', async () => {
  const run = async (T) => {
    const AG = serviceOf(T), c = sceneA(SIDS.a), r = await AG.gapSlabHere(refOf(SIDS.a, null), { snap: 1, fromLine: 0, toLine: c.mark.nearResult + 1, results: 1, waitMs: 10000 });
    await new Promise((res) => setTimeout(res, 20));
    return { drawn: !r.refused && !!cardOf(r.messages, FAR) && cardOf(r.messages, FAR).status === 'complete', inFlight: T._resAsksForTest().size };
  };
  const g = await run(TSM), r = await run(loadAt(TS_PATH, anchored(TS_SRC, 'if (RES_ASKS.get(fp) === entry) RES_ASKS.delete(fp);', '{ }', 'an ask kept after it settled')));
  ok(g.drawn && g.inFlight === 0 && FOLDS_SRC.includes('+ (s.res ? s.res.hash.byteLength + s.res.line.byteLength + 64 + (s.res.pre ? s.res.pre.hash.byteLength + s.res.pre.line.byteLength + 64 : 0) : 0);'),
    `on the agent's road an answered ask leaves nothing behind (asks in flight: ${g.inFlight}); what stays is the column alone — two typed arrays, 8 bytes an entry, no words (src/transcript-folds.js)`, g);
  ok(r.drawn && r.inFlight === 1, `RED CONTROL — an ask kept after it settled: its answer (the found records, their words) stays in the agent (${r.inFlight})`, r);
});
} finally {
  os.homedir = origHomedir;
  C._setTranscriptPoolForTest(null);
  // the agent ended by its own birth record — SIGTERM, waited for, SIGKILL at its bound (scratch.mjs endDaemonsAndWait; it was endAgent,
  // then a wait on the pid file's number, then endAgent again) — then the scratch removed (state files written while it shuts down: retried)
  try { endDaemonsAndWait(AGENT_ROOT); } catch { }
  fs.rmSync(SCR, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
