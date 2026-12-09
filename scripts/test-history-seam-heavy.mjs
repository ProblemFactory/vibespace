#!/usr/bin/env node
// E1 «THE SEAM TELLS THE TRUTH» — THE HEAVY TWIN (主开发 r7068 / r7081 / r8097): the REAL 32 MiB tail bound, the REAL route
// (/api/session-history-gap, src/routes/sessions.js) over a ~40 MiB MADE-UP claude transcript written at run time under a scratch
// HOME, its tail made to begin INSIDE a message (the resident hands that message's leading records to the slab below).
//   ① 主开发 r8097: PARITY TO LINE NOUGHT ON EVERY ROAD, each with NO growth and with growth (~2 MiB appended after the loads):
//      a LIVE window by the page's own asks (the probe first, with its id — src/lib/chat-view.js _gapSidQ), a HISTORY window
//      (its own stamp, kept at its attach), a HOST ask, THE DEVICE's ROAD (a paired machine's agent of THIS unit — it names 'gap-snap' —
//      answering the hub's transcript ops by its own dispatch), THE RELEASE's AGENT (no 'gap-snap': never asked the gap, 主开发 r8119 —
//      the hub's own road on its own copy; red: the tip 4b2e44171 asked it — a hole), an OLDER page's ask with no id: resident + slabs = the whole conversion, by id and by what each card
//      draws. With growth a reader that carries NO stamp (host, device, older page) loses nothing; it repeats only the lines between
//      its resident's start and the current ceiling (the release's overlap: it cannot name its start). RED: d1c14f8f1's first
//      ceiling (the line after size − TAIL, no run rule) — the records the resident handed on are in no slab
//   ② r7081 (d): a `sid` of ANOTHER conversation, or of none, is never an error — the release's `gap:` ids, never that session's
//   ③ an unreadable transcript (a planted mode 000; NOT FORMED said on a runner that reads every mode) is a cause, never «no gap»
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, counts } = checker();
const skipped = [];   // 主开发 r10682 R1: a leg not formed is COUNTED and named in the closing line, never a silent green
const ROOT = scratch('history-seam-heavy');
const home = path.join(ROOT, 'home');
fs.mkdirSync(home, { recursive: true });
process.env.HOME = home; os.homedir = () => home;   // BEFORE any src require (the projects folder binds at load)
const SID = 'e1e1e1e1-1111-4222-8333-444444444444', CWD = '/tmp/seamproj';
const PROJ = path.join(home, '.claude', 'projects', '-tmp-seamproj');
fs.mkdirSync(PROJ, { recursive: true });
const FP = path.join(PROJ, SID + '.jsonl');

let uN = 1000, tN = 1788550000000;
const uid = () => `5e000000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const ts = () => new Date(tN += 1000).toISOString();
const turn = (i) => {
  const mid = `msg_${i}`, lines = [{ type: 'user', uuid: uid(), timestamp: ts(), cwd: CWD, sessionId: SID, message: { role: 'user', content: `heavy question ${i} ${'q'.repeat(900)}` } }];
  for (let k = 0; k < 4; k++) {
    const block = k === 3 ? { type: 'text', text: `answer ${i} ${'a'.repeat(1800)}` } : k === 1 ? { type: 'tool_use', id: `toolu_${i}`, name: 'Bash', input: { command: `ls ${i}` } } : { type: 'thinking', thinking: `thinking ${i}/${k} ${'t'.repeat(1800)}` };
    lines.push({ type: 'assistant', uuid: uid(), timestamp: ts(), cwd: CWD, sessionId: SID, message: { id: mid, role: 'assistant', model: 'claude-x', content: [block] } });
  }
  lines.push({ type: 'user', uuid: uid(), timestamp: ts(), cwd: CWD, sessionId: SID, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${i}`, content: `out ${i} ${'o'.repeat(600)}` }] } });
  return lines;
};
const write = (from, to, flag) => { const fd = fs.openSync(FP, flag); try { for (let i = from; i < to; i++) fs.writeSync(fd, turn(i).map((r) => JSON.stringify(r)).join('\n') + '\n'); } finally { fs.closeSync(fd); } };
let n = 0; write(0, 1, 'w'); n = 1;
while (fs.statSync(FP).size < 40 * 1048576) { write(n, n + 200, 'a'); n += 200; }
// THE TAIL BEGINS INSIDE A MESSAGE: short system lines appended until the tail's first line (after size − TAIL's first '\n') is an
// assistant record — its message's leading records then go to the slab below (src/history-seam.js leadCut)
const TAILB = 32 * 1048576;
const firstTailRec = () => { const size = fs.statSync(FP).size, fd = fs.openSync(FP, 'r'); try { const buf = Buffer.alloc(65536); const nr = fs.readSync(fd, buf, 0, buf.length, size - TAILB); const t = buf.toString('utf8', 0, nr); const nl = t.indexOf('\n'); return JSON.parse(t.slice(nl + 1, t.indexOf('\n', nl + 1))); } finally { fs.closeSync(fd); } };
for (let k = 0; k < 400 && firstTailRec().type !== 'assistant'; k++) fs.appendFileSync(FP, JSON.stringify({ type: 'system', subtype: 'informational', uuid: uid(), timestamp: ts(), content: 'pad' }) + '\n');
const SS = require(path.join(REPO, 'src/session-store.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
const { rebuildHistory } = require(path.join(REPO, 'src/normalizers.js'));
const { mutantCopies } = await import('./mutant-copy.mjs');
const M = mutantCopies('history-seam-heavy', REPO);
const readable = () => fs.readFileSync(FP, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }).filter((r) => !(r.parent_tool_use_id || r.isSidechain));
const cardsOf = (prefix, recs) => { const mm = new MessageManager(prefix); mm.convertHistory(recs); return mm.tail(mm.total); };
const keyOf = (id) => { const t = String(id); return t.slice(t.indexOf(':') + 1); };   // the id without the minting reader's prefix
// what a card DRAWS, never a pairing state (E4's): a call's card whose result arrived holds a «tool_result» block in place of its «tool_call»
// (message-manager.js, the result's merge) — read as the call it was, so a slab whose edge parts a call from its result draws the same call
const drawn = (m) => JSON.stringify({ role: m.role, content: (m.content || []).map((b) => (b && (b.type === 'tool_call' || b.type === 'tool_result') ? { type: 'call', name: b.toolName, input: b.input } : { type: b && b.type, text: b && b.text, name: b && b.name, input: b && b.input })) });
// a record-shape drift card is minted ONCE A CONVERSION (message-manager.js _shapeDrift): the whole draws one, every slab holding that shape its
// own — per-conversion state, E4's (the plan check's finds 3 / 22); no side counts one (test-history-seam §12 the same)
const notDrift = (m) => m.noticeKind !== 'unknown-fields';
// THE LOADS (before any growth): the live window's (its rebuild carries the stamp), a history window's (its stamp kept as the hub's
// view attach keeps it), a host conversation's (the hub's copy), the device's own (the agent's transcript service)
const session = { backend: 'claude', claudeSessionId: SID, cwd: CWD, buffer: '' };
const other = { backend: 'claude', claudeSessionId: 'ffffffff-1111-4222-8333-444444444444', cwd: CWD, _residentStart: { ino: 1, byte: 0 } };
const liveRecs = new SS.SessionMessages(session, 'hub-1', {}).raw();
{ let p = null; try { p = rebuildHistory(session, 'hub-1', liveRecs); } catch (e) { console.log(`  (the live rebuild threw: ${e && e.message})`); } if (p && typeof p.catch === 'function') await p.catch(() => { }); }   // the stamp rides the REAL rebuild (src/normalizers.js)
const VIEW = `view-${SID}`, smV = new SS.SessionMessages({ backend: 'claude', backendSessionId: SID, claudeSessionId: SID, cwd: CWD, buffer: '' }, undefined, {}), viewRecs = smV.raw();
SS.noteViewStamp(VIEW, SID, smV._residentStart || null);
const hostRecs = new SS.SessionMessages({ backend: 'claude', backendSessionId: SID, claudeSessionId: SID, cwd: CWD, host: 'box', buffer: '' }, undefined, {}).raw();
const devSvc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
const devCards = await (async () => { const v = await devSvc.view({ backend: 'claude', sessionId: SID, cwd: CWD }); return v.mm.tail(v.mm.total); })();
const stamp = session._residentStart;
ok(!!stamp && stamp.byte > 0 && stamp.skipped > 0 && !!smV._residentStart && smV._residentStart.byte === stamp.byte, `the loads stamped their resident start inside a message (byte ${stamp && stamp.byte} of ${fs.statSync(FP).size}; ${stamp && stamp.skipped} records handed to the slab below; the live rebuild's stamp = the history window's)`, JSON.stringify(stamp));
const WHOLE0 = readable();   // the conversion every road must make whole (the file as loaded)
const wholeKeys = cardsOf('W', WHOLE0).filter(notDrift).map((m) => keyOf(m.id)), wholeDrawn = cardsOf('W', WHOLE0).filter(notDrift).map(drawn);
const RES = { live: cardsOf('hub-1', liveRecs), view: cardsOf(VIEW, viewRecs), host: cardsOf('host', hostRecs), device: devCards, oldAgent: cardsOf('host', hostRecs), older: cardsOf('hub-1', liveRecs) };   // the release's agent: a history window's resident is the hub's own copy, cut by the new rule

const activeSessions = new Map([['hub-1', session], ['hub-other', other]]);
const routes = require(path.join(REPO, 'src/routes/sessions.js'));
routes.setup({ activeSessions, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
// THE DEVICE's ROAD: a second route whose hub reaches a paired machine — the agent answers the hub's transcript ops by its OWN dispatch
// (src/agentd/agentd.js `transcript-op`: gapInfo, gapSlab — the run-snapped slab when the hub asks `snap` — fullTurnmap), over its own
// transcript service
const AGENT = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
const agentOp = async (method, dref, params = {}) => {
  const ref = { backend: dref.backend, sessionId: dref.sessionId, cwd: dref.cwd };
  if (method === 'gapInfo') { const g = await devSvc.gapInfo(ref); return { gap: g.gap, hasFile: !!g.fp }; }
  if (method === 'gapSlab') { const g = await devSvc.gapInfo(ref); if (!g.fp) return { messages: [] };
    if (params.snap) { const sl = await devSvc.gapSlabAt(ref, g.fp, Number(params.fromLine) || 0, Number(params.toLine) || 0, { prefix: 'gap', snapEnd: !!params.snapEnd, totalLines: Number(params.totalLines) || Infinity, cutKey: typeof params.cutKey === 'string' ? params.cutKey : null }); return { messages: sl.messages, fromLine: sl.fromLine, toLine: sl.toLine, runCut: sl.runCut }; }
    return { messages: await devSvc.gapSlab(ref, g.fp, Number(params.fromLine) || 0, Number(params.toLine) || 0) }; }
  if (method === 'fullTurnmap') { const g = await devSvc.gapInfo(ref); return { turns: g.fp ? await devSvc.fullTurnmap(ref, g.fp) : [], ...(g.gap || {}) }; }
  throw new Error(`the agent answers no op ${method} here`);
};
ok(AGENT.includes("else if (msg.params?.snap) { const sl = await svc.gapSlabAt(ref, g.fp, Number(msg.params?.fromLine) || 0, Number(msg.params?.toLine) || 0, { prefix: 'gap', snapEnd: !!msg.params?.snapEnd, totalLines: Number(msg.params?.totalLines) || Infinity, cutKey: typeof msg.params?.cutKey === 'string' ? msg.params.cutKey : null }); result = { messages: sl.messages, fromLine: sl.fromLine, toLine: sl.toLine, runCut: sl.runCut }; }"),
  'the device road\'s agent here answers as src/agentd/agentd.js answers a hub that asks the run-snapped slab (its arm, word for word)');
const devHosts = { fetchTranscript: async () => FP, deviceBounded: async () => ({ transcriptOp: agentOp, connect: async () => ({ info: { capabilities: ['transcript-op', 'gap-snap'] } }) }) };   // an agent of THIS unit
// THE RELEASE's AGENT (主开发 r8119): no 'gap-snap' — its ceiling the line after size − TAIL (no run rule), its slab the release's (it
// knows no `snap`); the hub must never ask it the gap: its own road on its own copy (here the same bytes: FP)
const unsnappedLine = () => { const size = fs.statSync(FP).size, buf = fs.readFileSync(FP); let line = 0; for (let i = 0; i < buf.length; i++) if (i === 0 || buf[i - 1] === 10) { if (i > size - TAILB) return line; line++; } return line; };
const oldAgent = { asked: [] };
const oldOp = async (method, dref, params = {}) => { oldAgent.asked.push(method); const ref = { backend: dref.backend, sessionId: dref.sessionId, cwd: dref.cwd };
  if (method === 'gapInfo') { const g = await devSvc.gapInfo(ref); const gap = g.gap ? { ...g.gap, tailStartLine: unsnappedLine() } : null; if (gap) delete gap.runCut; return { gap, hasFile: !!g.fp }; }
  if (method === 'gapSlab') { const g = await devSvc.gapInfo(ref); return { messages: g.fp ? await devSvc.gapSlab(ref, g.fp, Number(params.fromLine) || 0, Number(params.toLine) || 0) : [] }; }
  if (method === 'fullTurnmap') { const g = await devSvc.gapInfo(ref); return { turns: g.fp ? await devSvc.fullTurnmap(ref, g.fp) : [], ...(g.gap ? { ...g.gap, tailStartLine: unsnappedLine() } : {}) }; }
  throw new Error(`the release's agent answers no op ${method} here`); };
const oldHosts = { fetchTranscript: async () => FP, deviceBounded: async () => ({ transcriptOp: oldOp, connect: async () => ({ info: { capabilities: ['transcript-op'] } }) }) };
// two UNPATCHED copies of the route, one a road: each its own module (its own setup's hosts), deliberately the file's bytes ({ same: true })
const routesD = require(M.write('src/routes/sessions.js', fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8'), 'device-road', { same: true }));
routesD.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers-d'), PERMISSION_MODES: [], hosts: devHosts, serverSetting: () => undefined });
const routesO = require(M.write('src/routes/sessions.js', fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8'), 'old-agent-road', { same: true }));
routesO.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers-o'), PERMISSION_MODES: [], hosts: oldHosts, serverSetting: () => undefined });
// …and its RED: the tip 4b2e44171's hub, which asked every agent the gap (a route over a copy of the service without the word's gate)
const TSX = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
const tsTip = M.write('src/transcript-service.js', anchored(TSX, "      if ((method === 'gapInfo' || method === 'gapSlab') && !caps.includes('gap-snap')) return undefined;\n", '', 'the tip: every agent asked the gap'), 'tip-asks-old');
const routesT = require(M.write('src/routes/sessions.js', anchored(fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8'), "require('../transcript-service')", `require(${JSON.stringify(tsTip)})`, 'the route over the tip\'s service'), 'tip-old-agent-road'));
routesT.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers-t'), PERMISSION_MODES: [], hosts: oldHosts, serverSetting: () => undefined });
const express = require('express');
const app = express(); app.use(routes.router);
const server = http.createServer(app); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const appD = express(); appD.use(routesD.router);
const serverD = http.createServer(appD); await new Promise((r) => serverD.listen(0, '127.0.0.1', r));
const appO = express(); appO.use(routesO.router);
const serverO = http.createServer(appO); await new Promise((r) => serverO.listen(0, '127.0.0.1', r));
const appT = express(); appT.use(routesT.router);
const serverT = http.createServer(appT); await new Promise((r) => serverT.listen(0, '127.0.0.1', r));
const baseOf = (srv) => `http://127.0.0.1:${srv.address().port}/api/session-history-gap?backend=claude&backendSessionId=${SID}&cwd=${encodeURIComponent(CWD)}`;
const base = baseOf(server), baseD = baseOf(serverD), baseO = baseOf(serverO), baseT = baseOf(serverT);
const get = async (q, b = base) => { const r = await fetch(b + q); return { status: r.status, json: await r.json().catch(() => null) }; };
/** THE PAGE's WALK: its probe first (fullturnmap, with the road's own query — the id rides it), the cursor at the answer's ceiling,
 *  then endLine = the cursor until line 0 (the answer's fromLine moves it). `first` overrides the first ceiling (the RED). */
const walk = async (q, b = base, first = null) => {
  const probe = await get(`&fullturnmap=1${q}`, b);
  const ceil = probe.json && Number.isFinite(probe.json.tailStartLine) ? probe.json : null;
  let cursor = first != null ? first : ceil ? ceil.tailStartLine : 0;
  const slabs = []; let guard = 0;
  while (cursor > 0 && guard++ < 2000) {
    const r = await get(`&endLine=${cursor}&count=2000${q}`, b);
    if (r.status !== 200 || !r.json) return { slabs, ceil, error: r.status };
    slabs.unshift(r.json);
    if (!(r.json.fromLine < cursor)) break;
    cursor = r.json.fromLine;
  }
  return { slabs, ceil, error: null };
};
const ROADS = [['a live window (its id on every ask, the probe first)', 'live', '&sid=hub-1', base, true], ['a history window (its own stamp)', 'view', `&sid=${VIEW}`, base, true], ['a host ask', 'host', '&host=box', base, false], ['the device\'s road (an agent of this unit: it names gap-snap)', 'device', '&host=box', baseD, false], ['the release\'s agent (no gap-snap: the hub\'s own road on its own copy)', 'oldAgent', '&host=box', baseO, false], ['an older page (no id)', 'older', '', base, false]];
const judge = async (grown) => {
  for (const [name, key, q, b, stamped] of ROADS) {
    const W = await walk(q, b);
    const cards = [...W.slabs.flatMap((sl) => sl.messages || []), ...RES[key]].filter(notDrift);
    const keys = cards.map((m) => keyOf(m.id)), dr = cards.map(drawn);
    if (!grown || stamped) {
      ok(!W.error && W.slabs.length > 0 && W.slabs[0].fromLine === 0 && JSON.stringify(keys) === JSON.stringify(wholeKeys) && JSON.stringify(dr) === JSON.stringify(wholeDrawn),
        `① ${grown ? 'GROWN' : 'no growth'} — ${name}: resident + ${W.slabs.length} slabs to line 0 = the whole conversion (${wholeKeys.length} cards) by id and by what each card draws (ceiling line ${W.ceil && W.ceil.tailStartLine}, ${W.ceil && W.ceil.ceiling})`, JSON.stringify({ error: W.error, cards: keys.length, whole: wholeKeys.length }));
    } else {
      const seen = new Map(); for (const k of keys) seen.set(k, (seen.get(k) || 0) + 1);
      const lost = wholeKeys.filter((k) => !seen.has(k)), twice = [...seen].filter(([, n]) => n > 1).map(([k]) => k);
      const resKeys = new Set(RES[key].filter(notDrift).map((m) => keyOf(m.id))), slabKeys = W.slabs.flatMap((sl) => (sl.messages || []).filter(notDrift).map((m) => keyOf(m.id)));
      ok(!W.error && W.slabs.length > 0 && W.slabs[0].fromLine === 0 && lost.length === 0 && twice.every((k) => resKeys.has(k) && slabKeys.includes(k)) && W.ceil && W.ceil.ceiling === 'current',
        `① GROWN — ${name} (no stamp): to line 0 NOTHING is lost (${wholeKeys.length} cards all drawn); it repeats only ${twice.length} cards of its own resident, the lines between its resident's start and the current ceiling (line ${W.ceil && W.ceil.tailStartLine}) — the release's overlap: it cannot name its start`, JSON.stringify({ lost: lost.slice(0, 5), twice: twice.length, error: W.error }));
    }
  }
};
await judge(false);
ok(oldAgent.asked.filter((m) => m === 'gapInfo' || m === 'gapSlab').length === 0, `① the release's agent was asked nothing of the gap (${oldAgent.asked.join(',') || 'none'}): an agent is never asked what its capabilities say it cannot do (主开发 r8119)`);
{ // RED: the tip 4b2e44171's hub asked the release's agent anyway — its unsnapped ceiling and unsnapped slab met the hub's cut resident
  const T = await walk('&host=box', baseT);
  const cards = [...T.slabs.flatMap((sl) => sl.messages || []), ...RES.oldAgent].filter(notDrift);
  ok(oldAgent.asked.includes('gapInfo') && cards.length < wholeKeys.length, `① RED (the tip 4b2e44171: the release's agent asked the gap): ${wholeKeys.length - cards.length} of the ${stamp.skipped} records the hub's resident handed on are in NO slab — ${cards.length} of ${wholeKeys.length} cards`);
}
// RED: d1c14f8f1's FIRST CEILING — the line after size − TAIL with no run rule (what an unstamped first ask answered then)
{
  const size = fs.statSync(FP).size, buf = fs.readFileSync(FP); let line = 0, firstAfter = null;
  for (let i = 0; i < buf.length; i++) if (i === 0 || buf[i - 1] === 10) { if (i > size - TAILB && firstAfter == null) { firstAfter = line; break; } line++; }
  const R = await walk(`&sid=${VIEW}`, base, firstAfter);
  const cards = [...R.slabs.flatMap((sl) => sl.messages || []), ...RES.view].filter(notDrift);
  ok(cards.length === wholeKeys.length - stamp.skipped, `① RED (d1c14f8f1's first ceiling, line ${firstAfter}: the line after size − TAIL, no run rule): ${wholeKeys.length - cards.length} of the ${stamp.skipped} records the resident handed on are in NO slab — ${cards.length} of ${wholeKeys.length} cards`);
}
write(n, n + 20, 'a'); n += 20;   // the conversation GREW after the loads (~2 MiB)
await judge(true);
const foreign = await get(`&endLine=50&count=50&sid=hub-other`), none = await get(`&endLine=50&count=50&sid=nobody`);
ok(foreign.status === 200 && none.status === 200 && [foreign, none].every((x) => (x.json.messages || []).every((m) => String(m.id).startsWith('gap:'))) && !(foreign.json.messages || []).some((m) => String(m.id).startsWith('hub-other:')),
  '② a sid of ANOTHER conversation, or of none, is never an error: the release\'s `gap:` ids — never that session\'s');
// ③ E1: AN UNREADABLE TRANSCRIPT IS A CAUSE, never «no gap» (the page would read it as the conversation's start): a ~40 MiB copy
// under another id, never indexed, made unreadable (a PLANT: its mode 000) — the probe's ask answers 503 `transcript-unreadable`
{
  const SID2 = 'e2e2e2e2-1111-4222-8333-444444444444', FP2 = path.join(PROJ, SID2 + '.jsonl');
  fs.copyFileSync(FP, FP2); fs.chmodSync(FP2, 0o000);
  let formed = false; try { fs.closeSync(fs.openSync(FP2, 'r')); } catch (e) { formed = e.code === 'EACCES'; }   // 主开发 r8097 (4): a plant that cannot form is SAID
  if (!formed) { skipped.push('③ NOT FORMED (this runner reads every mode)'); console.log('  ⊘ SKIP ③ the unreadable transcript: NOT FORMED — this runner reads every mode; ③ is not judged'); }
  if (formed) {
  const base2 = base.replace(SID, SID2);
  const ask = async (b) => { const r = await fetch(b + '&fullturnmap=1'); return { status: r.status, json: await r.json().catch(() => null) }; };
  const quiet = console.warn; console.warn = () => { };
  const u = await ask(base2);
  // RED: the release's road — the same ask through a copy of the route over a copy of the service without the cause
  const TS = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
  const tsCopy = M.write('src/transcript-service.js', anchored(TS, " else unreadable = readRefusal(e); }", ' }', 'the release\'s read with no cause'), 'no-unreadable');
  const RS = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8');
  const rsCopy = M.write('src/routes/sessions.js', anchored(RS, "require('../transcript-service')", `require(${JSON.stringify(tsCopy)})`, 'the route over the copied service'), 'no-unreadable-route');
  const routesR = require(rsCopy);
  routesR.setup({ activeSessions, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers2'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  const appR = express(); appR.use(routesR.router);
  const serverR = http.createServer(appR); await new Promise((r) => serverR.listen(0, '127.0.0.1', r));
  const ur = await ask(base2.replace(/127\.0\.0\.1:\d+/, `127.0.0.1:${serverR.address().port}`));
  console.warn = quiet;
  fs.chmodSync(FP2, 0o600); serverR.close();
  ok(u.status === 503 && u.json && u.json.code === 'transcript-unreadable' && !JSON.stringify(u.json).includes(PROJ), `③ an unreadable transcript (a planted mode 000): the probe's ask answers 503 \`${u.json && u.json.code}\` — a cause, none of its path`, JSON.stringify(u.json));
  ok(ur.status === 200 && ur.json && ur.json.gap === null, `③ RED (the release's road): the same ask answers ${ur.status} {gap: null} — «no earlier messages» read as the conversation's start`, JSON.stringify(ur.json));
  }
  fs.chmodSync(FP2, 0o600);
}
server.close(); serverD.close(); serverO.close(); serverT.close();
const skipTail = skipped.length ? `, ${skipped.length} skipped: ${skipped.join('; ')}` : '';   // R1: the closing line names every leg not formed
console.log(counts.fail ? `\n${counts.fail} FAILED (${counts.pass} passed${skipTail})` : `\nALL PASS (${counts.pass}${skipTail})`);
process.exit(counts.fail ? 1 : 0);
