#!/usr/bin/env node
// E1 «THE SEAM TELLS THE TRUTH» — THE HEAVY TWIN (主开发 r7068 / r7081): the REAL 32 MiB tail bound, the REAL route
// (/api/session-history-gap, src/routes/sessions.js) over a ~40 MiB MADE-UP claude transcript written at run time under a scratch
// HOME: loaded (the session store's own parse stamps the resident start), grown by ~2 MiB while open, then paged older by the route
// down to line 0 as the page asks (endLine = the cursor, the answer's fromLine moves it), with the page's `sid`.
//   ① every older card once, none the hub holds, and the resident + the slabs = the whole conversion by id and in order
//   ② RED: the same walk with no `sid` (the release's ceiling at the CURRENT size) offers lines the hub holds
//   ③ r7081 (d): a `sid` of ANOTHER conversation, or of none, is never an error — the release's `gap:` ids, never that session's
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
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
const SS = require(path.join(REPO, 'src/session-store.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const session = { backend: 'claude', claudeSessionId: SID, cwd: CWD };
const other = { backend: 'claude', claudeSessionId: 'ffffffff-1111-4222-8333-444444444444', cwd: CWD, _residentStart: { ino: 1, byte: 0 } };
const sm = new SS.SessionMessages(session, 'hub-1', {});
const resident = sm.raw();
session._residentStart = SS.residentStartOf(resident);   // what rebuildHistory carries (src/normalizers.js)
ok(!!session._residentStart && session._residentStart.byte > 0, `the load stamped its resident start (byte ${session._residentStart && session._residentStart.byte} of ${fs.statSync(FP).size}; ${resident.length} resident records)`);
write(n, n + 20, 'a'); n += 20;   // the conversation grew while open (~2 MiB)

const activeSessions = new Map([['hub-1', session], ['hub-other', other]]);
const routes = require(path.join(REPO, 'src/routes/sessions.js'));
routes.setup({ activeSessions, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), BUFFERS_DIR: path.join(ROOT, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
const express = require('express');
const app = express(); app.use(routes.router);
const server = http.createServer(app); await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/api/session-history-gap?backend=claude&claudeSessionId=${SID}&cwd=${encodeURIComponent(CWD)}`;
const get = async (q) => { const r = await fetch(base + q); return { status: r.status, json: await r.json().catch(() => null) }; };
const walk = async (sidQ) => {
  const info = await get(`&info=1${sidQ}`);
  let cursor = info.json && info.json.gap ? info.json.gap.tailStartLine : 0;
  const slabs = []; let guard = 0;
  while (cursor > 0 && guard++ < 2000) {
    const r = await get(`&endLine=${cursor}&count=2000${sidQ}`);
    if (r.status !== 200 || !r.json) return { slabs, error: r.status };
    slabs.unshift(r.json);
    if (!(r.json.fromLine < cursor)) break;
    cursor = r.json.fromLine;
  }
  return { slabs, ceil: info.json && info.json.gap, error: null };
};
const residentIds = (() => { const mm = new MessageManager('hub-1'); mm.convertHistory(resident); return mm.tail(mm.total).map((m) => m.id); })();
const residentLines = new Set(); { const b = fs.readFileSync(FP); let line = 0; for (let i = 0; i < b.length; i++) { if (i === 0 || b[i - 1] === 10) { if (i >= session._residentStart.byte) residentLines.add(line); line++; } } }
const W = await walk('&sid=hub-1');
const ids = [...W.slabs.flatMap((s) => s.messages.map((m) => m.id))];
const stampLine = Math.min(...residentLines);
const wholeIds = (() => { const recs = fs.readFileSync(FP, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); const mm = new MessageManager('hub-1'); mm.convertHistory(recs.slice(0, stampLine)); return mm.tail(mm.total).map((m) => m.id); })();
const overlap = W.slabs.reduce((a, s) => a + (s.toLine > (W.ceil ? W.ceil.tailStartLine : 0) ? 1 : 0), 0);
ok(!W.error && W.ceil && W.ceil.ceiling === 'stamp' && W.slabs.length > 0 && W.slabs[0].fromLine === 0 && ids.length === new Set(ids).size && overlap === 0,
  `① with the page's sid the walk ends at the stamp (line ${W.ceil && W.ceil.tailStartLine}, ${W.ceil && W.ceil.ceiling}) and reaches line 0 in ${W.slabs.length} slabs: ${ids.length} cards, none twice, none past the stamp`, JSON.stringify({ error: W.error }));
ok(JSON.stringify(ids) === JSON.stringify(wholeIds) && !ids.some((x) => residentIds.includes(x)), `① the slabs = the whole conversion of every line below the stamp, by id and in order (${ids.length} = ${wholeIds.length}); none is a card the hub holds`);
const Rl = await walk('');
const heldLines = Rl.ceil ? Rl.ceil.tailStartLine - (W.ceil ? W.ceil.tailStartLine : 0) : 0;
ok(!!Rl.ceil && Rl.ceil.ceiling === 'current' && heldLines > 0, `② RED (no sid: the release's ceiling at the CURRENT size, line ${Rl.ceil && Rl.ceil.tailStartLine}): ${heldLines} lines the hub holds are offered again`);
const foreign = await get(`&endLine=${W.ceil ? W.ceil.tailStartLine : 1}&count=50&sid=hub-other`), none = await get(`&endLine=${W.ceil ? W.ceil.tailStartLine : 1}&count=50&sid=nobody`);
ok(foreign.status === 200 && none.status === 200 && [foreign, none].every((x) => (x.json.messages || []).every((m) => String(m.id).startsWith('gap:'))) && !(foreign.json.messages || []).some((m) => String(m.id).startsWith('hub-other:')),
  '③ a sid of ANOTHER conversation, or of none, is never an error: the release\'s `gap:` ids — never that session\'s');
// ④ E1: AN UNREADABLE TRANSCRIPT IS A CAUSE, never «no gap» (the page would read it as the conversation's start): a ~40 MiB copy
// under another id, never indexed, made unreadable (a PLANT: its mode 000) — the probe's ask answers 503 `transcript-unreadable`
{
  const SID2 = 'e2e2e2e2-1111-4222-8333-444444444444', FP2 = path.join(PROJ, SID2 + '.jsonl');
  fs.copyFileSync(FP, FP2); fs.chmodSync(FP2, 0o000);
  const base2 = base.replace(SID, SID2);
  const ask = async (b) => { const r = await fetch(b + '&fullturnmap=1'); return { status: r.status, json: await r.json().catch(() => null) }; };
  const quiet = console.warn; console.warn = () => { };
  const u = await ask(base2);
  // RED: the release's road — the same ask through a copy of the route over a copy of the service without the cause
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const M = mutantCopies('history-seam-heavy', REPO);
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
  ok(u.status === 503 && u.json && u.json.code === 'transcript-unreadable' && !JSON.stringify(u.json).includes(PROJ), `④ an unreadable transcript (a planted mode 000): the probe's ask answers 503 \`${u.json && u.json.code}\` — a cause, none of its path`, JSON.stringify(u.json));
  ok(ur.status === 200 && ur.json && ur.json.gap === null, `④ RED (the release's road): the same ask answers ${ur.status} {gap: null} — «no earlier messages» read as the conversation's start`, JSON.stringify(ur.json));
}
server.close();
report();
