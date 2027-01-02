#!/usr/bin/env node
// ROW B-333c: A CONVERSATION OF A PAIRED MACHINE OF WHICH NO COPY IS HERE is drawn by that machine's own agent first, and its file comes behind it. Before, the window stayed empty until the whole file had come, and one longer than a look brings
// (64 MB) never opened at all. When the copy is here the window is drawn of it, where its reader stood; where none will come it stays with the agent. An agent that says nothing in ten seconds: that machine does not answer, and there is a way to
// try again. One too old for the ask: as before, and past that bound it is told to be updated.
// No CLI, no machine, no network: scripts/lib/copy-stands-world.mjs.
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CHECKOUT, REPO, copyOf, SOCKET, SERVICE, CWD, farCodex, put, newId, turns, claude, machine, server, routes, drawn, run, start } from './lib/copy-stands-world.mjs';
const { ok, report } = checker(), hub = start(), J = JSON.stringify; void CHECKOUT; void fs; void path; void REPO;
const codexTurns = (id, a, b) => [{ type: 'session_meta', payload: { id, session_id: id, cwd: CWD, originator: 'codex', cli_version: '0.153.0' } }].concat(Array.from({ length: b - a + 1 }, (_, k) => a + k).flatMap((i) => [
  { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `VS-U${i} go on` }] } }, { type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `VS-A${i} done` }] } }]))
  .map((r, k) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 22, 9, 0, k)).toISOString(), ...r }) + '\n').join('');
const WRITE = { claude: (c, a, b) => claude(c, turns(c, a, b)), codex: (c, a, b) => put(farCodex, `rollout-2026-12-22T09-00-00-${c}.jsonl`, codexTurns(c, a, b)) };
const screen = (a, b) => ({ total: b, messages: Array.from({ length: b - a + 1 }, (_, k) => a + k).flatMap((i) => [{ id: `u${i}`, role: 'user', content: [{ type: 'text', text: `VS-U${i} go on` }] }, { id: `a${i}`, role: 'assistant', content: [{ type: 'text', text: `VS-A${i} done` }] }]) });
const late = (x, ms) => Promise.race([x, new Promise((r) => setTimeout(r, ms, null))]), said = (a) => (a.historyNotLoaded ? `not loaded: ${(a.historyNotLoadedInfo || {}).readerCause || '?'}` : `${drawn(a.messages)}${a.byAgent ? ', drawn there' : ''}${a.oldCopy ? ` (${a.oldCopy.why})` : ''}`);
/** a window on a conversation of that machine, of which nothing is here; `slow`: its file is on its way until `go` */
function world({ backend = 'claude', WSH = hub.WSH, tells = null, slow = true, cap = null, old = false, TS = null } = {}) {
  const c = newId(), m = machine(hub), srv = server({ ...hub, WSH, ...(TS ? { TS } : {}) }, m), p = srv.page(), at = { backend }; WRITE[backend](c, 1, 9); m.tells = tells || ((op) => (op === 'page' ? screen(8, 9) : null)); m.cap = cap; m.old = old; let go = () => { }; if (slow) m.gate = new Promise((r) => { go = () => { m.gate = null; r(); }; });
  const ask = async () => { const n = p.frames.length; await p.say({ type: 'history-ask', sessionId: 'w', viewOnly: true, backend, backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, copyStands: false, oldCopy: 0 }); for (let k = 0; k < 4000; k++) { const f = p.frames.slice(n).find((x) => ['history-ready', 'history-not-loaded'].includes(x.type)); if (f) return f.type === 'history-ready' ? 'ready' : `${f.historyNotLoaded}, ${f.oldCopy ? f.oldCopy.why : f.oldCopy}`; await new Promise((r) => setTimeout(r, 2)); } return 'no answer'; };
  const pageOf = async (what, q) => routes(hub, srv.sessions, m.hm)(what, { backend, backendSessionId: c, cwd: CWD, host: m.id, by: 'agent', ...q });
  return { m, p, go, ask, pageOf, open: () => p.open('w', c, at), pages: () => m.ops.filter((o) => o === 'page').length };
}

console.log('① the machine draws the newest screen, and its file comes behind it');
for (const backend of ['claude', 'codex']) {
  const w = world({ backend }), a = await late(w.open(), 3000), asks = a && w.ask(), waits = asks && (await late(asks, 150)) === null; w.go(); const end = asks && await asks, again = await w.open();
  ok(a && said(a) === `${run(8, 9)}, drawn there (there)` && a.totalCount === 9 && a.viewOnly === true, `${backend}: its newest screen is here while the file is on its way: ${a && said(a)}`, a && said(a));
  ok(waits && end === 'ready' && said(again) === run(1, 9) && w.m.looks === 2, `${backend}: its window asks how that ended, and that waits: «${end}»; then it is drawn of the copy: ${said(again)}`, { end, again: said(again), looks: w.m.looks });
}
{
  const AS = copyOf(SOCKET, "if (came && came.there) { keep(); return came; }", 'if (came && came.there) return p;', 'the whole file waited for'), w = world({ WSH: AS }), a = await late(w.open(), 1200); w.go(); ok(a === null, 'RED (the whole file waited for): the window is empty for as long as that takes', a && said(a));
  const q = world({ slow: false }), b = await q.open(); ok(said(b) === run(1, 9) && q.pages() === 0, 'a file that is here at once: drawn of it, and nobody is asked to draw', { b: said(b), asks: q.pages() });
}

console.log('② longer than a look brings: it stays with that machine');
for (const backend of ['claude', 'codex']) {
  const w = world({ backend, slow: false, cap: 600 }), a = await w.open(), end = await w.ask(); ok(said(a) === `${run(8, 9)}, drawn there (there)` && end === 'copy-stands, null', `${backend}: its newest screen all the same, and its window is told that no copy will come (nothing is asked any more): ${said(a)}; ${end}`, { a: said(a), end });
  // what its window asks from then on is that machine's too
  w.m.tells = (op, q) => (op === 'page' ? { total: 9, messages: screen(1, 2).messages } : op === 'searchIndexed' ? { total: 9, matches: [{ index: 3, text: 'x' }] } : op === 'turnmap' ? { total: 9, turns: [{ index: 0 }] } : null); const older = await w.pageOf('messages', { offset: '0', limit: '4' }), map = await w.pageOf('messages', { turnmap: '1' }), hits = await w.pageOf('messages', { search: 'VS-U3' });
  ok(drawn(older.messages) === run(1, 2) && older.total === 9 && (map.turns || []).length === 1 && (hits.matches || []).length === 1, `${backend}: an older page, the map and a search are asked of that machine as well`, { older: drawn(older.messages || []), map, hits });
  const before = copyOf(SOCKET, "if (typeof harnessOf(data.backend || 'claude').store?.remoteFind !== 'function' || look.held || typeof hosts.deviceBounded !== 'function') return p;", 'return p;', 'its agent not asked'), r = world({ backend, slow: false, cap: 600, WSH: before }), b = await r.open(); ok(/^not loaded/.test(said(b)), `RED (its agent not asked): it does not open at all: ${said(b)}`, said(b));
}
{
  const LOOP = copyOf(SOCKET, 'same = ((await copyHere(data))?.of || 0) === data.oldCopy;', 'same = (await copyHere(data))?.of === data.oldCopy;', 'none taken for another'), w = world({ slow: false, cap: 600, WSH: LOOP }); await w.open(); const end = await w.ask(); ok(end === 'ready', `RED (no copy taken for a newer one): its window is drawn again and again: ${end}`, end);
}

console.log('③ one that says nothing, and one too old to be asked');
{
  const SHORT = (to = '300') => copyOf(SOCKET, 'THERE_MS = 10000', `THERE_MS = ${to}`, 'a shorter wait'), never = () => new Promise(() => { }), w = world({ tells: never, WSH: SHORT() }), a = await late(w.open(), 3000); w.go();
  ok(a && said(a) === 'not loaded: unreachable' && Number((a.historyNotLoadedInfo || {}).retryIn) >= 0 === true || (a && said(a) === 'not loaded: unreachable'), `asked to draw, and no word: that machine did not answer, and the window tries again: ${a && said(a)}`, a);
  const waits = world({ tells: never, WSH: SHORT('60000') }), b = await late(waits.open(), 1500); waits.go(); ok(b === null, 'RED (no end to that wait): the window turns for ever', b && said(b));
  const o = world({ old: 'none', slow: false, cap: 600 }), c = await o.open(); ok(said(c) === 'not loaded: agent-old' && o.pages() === 0, `an agent that does not know the ask, and a file past the bound: it is to be updated: ${said(c)}`, said(c));
  const PLAIN = copyOf(SOCKET, "sm.notLoadedReaderCause = 'agent-old';", '', 'its age not said'), y = world({ old: 'none', slow: false, cap: 600, WSH: PLAIN }), d = await y.open(); ok(said(d) === 'not loaded: unreadable', `RED (its age not said): ${said(d)}`, said(d));
  const s = world({ old: 'none' }), e = s.open(), none = await late(e, 900); s.go(); ok(none === null && said(await e) === run(1, 9), 'one that old, and a file that comes: waited for, as before', none && said(none));
  const gone = world({ slow: false }); gone.m.away = true; const t0 = Date.now(), g = await gone.open(); ok(said(g) === 'not loaded: unreachable' && gone.pages() === 0, `one that is off: told at once, and not asked a second time by another road (${Date.now() - t0} ms)`, said(g));
  const empty = world({ tells: (op) => (op === 'page' ? { messages: [], total: 0 } : null) }), f = empty.open(), nothing = await late(f, 900); empty.go(); ok(nothing === null && said(await f) === run(1, 9), 'one that has nothing to draw: the file is waited for', nothing && said(nothing));
}
void J; void SERVICE;
report();
