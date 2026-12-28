#!/usr/bin/env node
// THE RESTORE's OWN READS BEFORE LISTEN, OFF THE LOOP (lane hub-loop-stalls, unit 2 of (g), 主开发 r6456) — the REAL boot-restore in process
// over scratch folders (test-cache-warmth's harness: a fake fuser says every socket has an owner). Measured first (the boot suite's clock,
// a side file placed slow as a FIFO, no signal): the registration's readFileSync of each survivor's side file and history held the
// restore's turn for the whole read. Now the reads are made BEFORE LISTEN by fs.promises, FOUR AT A TIME beside the probes, each FOLDED
// as it lands; the registration takes those reads in hand; a read still out at the probes' cap is never asked on the loop — the survivor is
// LISTED (its words), registered in full when ITS OWN read lands; the restore's finish SEEDS the pid set from the reads in hand.
//   ① PARITY: the facts each survivor is registered with (mode, history, the read's end, its steps, streaming) are the release's road's
//      for the same files; the registration makes NO synchronous read of the data folder. RED: the release's road (no read before
//      listen) reads every side file and history on the loop.
//   ② FOUR AT A TIME, FOLDED AS EACH LANDS: ten survivors' history reads, never more than four at once; what waits for the
//      registration is the fold (no raw bytes over 1 KB). RED: eight readers hold eight files' bytes at once.
//   ③ PAST THE CAP: a survivor whose side file is a FIFO answered after the probes' cap — LISTED under its socket's name with its
//      reason (files), never attached, nothing of it removed; registered in full, attached once, in a turn of its own when ITS OWN
//      read lands. A RESTART WHILE IT IS LISTED LOSES NOTHING: a second start over the same folders registers it in full.
//   ④ THE SEED: the restore's finish folds the pids from the reads in hand — the set holds every survivor's pids at once and no side
//      file is read again. RED: the finish without the seed asks a pass that reads each side file again.
//   ⑤ ONE CALL, ITS OWN PASS: a reader asking during a storm of passes waits for the passes asked before it, never for one asked
//      after it. RED: a reader that waits for every pass queued.
//   ⑥ THE WORDS: the listed survivor's chip, tip, refused act and stop, in en / zh / ja, picked by its reason.
// THE FOLLOW (主开发 r6695): ③b a Stop while listed (in flight, and done) then its read lands; a read that never lands; a read landing
// between the cap and its batch — each with its RED. ④ a seed made while a pass reads is kept by that pass's swap. ① a survivor with no
// side file and one with no history. THE LATE REGISTRATION ITSELF — its pin, and that it reads nothing synchronously on the running loop —
// is test-restore-reads-late's (row B-434b: one suite was two suites' work); both stand over scripts/lib/restore-reads-world.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { require, REPO, M, BR_REL, BR_SRC, WP, OPS, NP, quiet, within, until, sceneOf, restore, FIFO_SERVER, settleFifo, shortCap } from './lib/restore-reads-world.mjs';
const { ok, report } = checker();

const factsOf = (s) => (s ? { mode: s.mode, buffer: s.buffer, len: s._restoreBuf ? s._restoreBuf.len : null, lineAt: s._restoreBuf ? s._restoreBuf.lineAt : null, todos: s._todos ? JSON.stringify(s._todos) : null, streaming: !!s._isStreaming } : null);
const CHAT_SIDE = { mode: 'chat', pid: NP(101), childPid: NP(102), streaming: false, todos: [{ content: 'one', status: 'completed' }, { content: 'two', status: 'in_progress' }] };
const SURVIVORS = [
  { mode: 'chat', side: CHAT_SIDE, buf: '{"type":"system","subtype":"init"}\n{"type":"result","subtype":"success","result":"ok"}\npartial' },
  { side: { pid: NP(201), childPid: NP(202) }, buf: 'a terminal screen\n$ ' },
  { side: '{ not json', buf: 'an unparsable side file\n' },
];
// r6695 (8): the fold's two «none read» roads beside them — a survivor with NO side file and one with NO history
const PARITY = [...SURVIVORS, { buf: 'a survivor with no side file\n' }, { side: { pid: NP(701), childPid: NP(702) } }];

console.log('① parity with the release\'s road; no synchronous read of the data folder at the registration');
{
  const tip = sceneOf('parity-tip', PARITY), rel = sceneOf('parity-release', PARITY);
  const t = await restore(tip, { countSync: true }), r = await restore(rel, { reads: false, countSync: true });
  const same = tip.ids.every(({ id }, i) => JSON.stringify(factsOf(tip.active.get(id))) === JSON.stringify(factsOf(rel.active.get(rel.ids[i].id))));
  ok(tip.ids.every(({ id }) => tip.active.has(id)) && same, 'every survivor is registered with the release road\'s facts for the same files (mode, history, the read\'s end, its steps, streaming): a chat side file, a terminal one, an unparsable one, NONE, and a survivor with no history', tip.ids.map(({ id }, i) => [factsOf(tip.active.get(id)), factsOf(rel.active.get(rel.ids[i].id))]));
  ok(t.sync === 0, `THE REGISTRATION READS NOTHING of the data folder on the loop: ${t.sync} synchronous reads (its reads were made before listen, off the loop; the attach's catch-up read stays — unit 3's)`);
  ok(r.sync >= 6, `RED (the release's road, no read before listen): ${r.sync} synchronous reads of side files and histories in the registration's turn`);
  ok(tip.attached.length === PARITY.length, `each survivor attached once (${tip.attached.length} of ${PARITY.length})`);
}

console.log('② four at a time, folded as each lands');
{
  const ten = Array.from({ length: 10 }, (_, i) => ({ side: { pid: NP(300 + i), childPid: NP(400 + i) }, buf: 'x'.repeat(4096) + '\n' }));
  const run = async (mod, tag) => {
    const sc = sceneOf(tag, ten, { mod });
    const rf = fs.promises.readFile;
    let now = 0, most = 0;
    fs.promises.readFile = async function (f, ...a) {
      const buf = typeof f === 'string' && f.startsWith(sc.BUF) && f.endsWith('.buf');
      if (buf) { now++; most = Math.max(most, now); }
      try { if (buf) await new Promise((r) => setTimeout(r, 30)); return await rf.call(this, f, ...a); } finally { if (buf) now--; }
    };
    let P = null;
    try { ({ P } = await restore(sc)); } finally { fs.promises.readFile = rf; }
    const big = [];
    const scan = (x, at, depth) => { if (!x || depth > 4) return; if (Buffer.isBuffer(x)) { if (x.length > 1024) big.push(at); return; } if (typeof x === 'object') for (const [k, v] of Object.entries(x)) scan(v, `${at}.${k}`, depth + 1); };
    if (P && P.reads) for (const [s, d] of P.reads) scan(d.R, s, 0);
    return { most, big, registered: sc.ids.filter(({ id }) => sc.active.has(id)).length };
  };
  const tip = await run(path.join(REPO, BR_REL), 'four-tip');
  ok(tip.most <= 4 && tip.most >= 2 && tip.registered === 10, `ten survivors' histories read at most FOUR at once (${tip.most}), every one registered (${tip.registered})`);
  ok(tip.big.length === 0, `what waits for the registration is the FOLD: no raw Buffer over 1 KB is held (${tip.big.join(', ') || 'none'}); each fold keeps its history as TEXT, the bytes the session takes as its buffer (the release's session held the same text after its own read) — a read in flight holds one file's bytes`);
  const rawKept = M.write(BR_REL, anchored(BR_SRC, '  return { sessionMode, wrapperStreaming, wrapperGoal, wrapperGoalStatus, wrapperGoalElapsed, wrapperGoalTokens, bareRemote, restoredRemote, wrapperAgentTasks, wrapperObs, wrapperHeld, wrapperTodos, wrapperFiles, savedBuffer, restoreBuf, wrapperLoading };', '  return { sessionMode, wrapperStreaming, wrapperGoal, wrapperGoalStatus, wrapperGoalElapsed, wrapperGoalTokens, bareRemote, restoredRemote, wrapperAgentTasks, wrapperObs, wrapperHeld, wrapperTodos, wrapperFiles, savedBuffer, restoreBuf, wrapperLoading, raw };', 'a fold that keeps the raw bytes'), 'raw-kept');
  const rk = await run(rawKept, 'four-raw');
  ok(rk.big.length >= 10, `RED (a fold that keeps the raw bytes): ${rk.big.length} raw Buffers over 1 KB wait for the registration`);
  const eight = M.write(BR_REL, anchored(BR_SRC, '    const readsDone = Promise.all([readDrain(), readDrain(), readDrain(), readDrain()]);', '    const readsDone = Promise.all([readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain()]);', 'eight readers'), 'eight');
  const red = await run(eight, 'four-red');
  ok(red.most > 4, `RED (eight readers): ${red.most} histories' bytes in flight at once`);
}

console.log('③ past the cap: listed, registered when its own read lands; a restart while listed loses nothing');
{
  const cap0 = process.env.VIBESPACE_PROBE_CAP_MS, more0 = process.env.VIBESPACE_PROBE_MORE_MS;
  process.env.VIBESPACE_PROBE_CAP_MS = '200'; process.env.VIBESPACE_PROBE_MORE_MS = '50';   // B-6bb9: the pass closes 50 ms past its cap
  try {
    const sv = [{ fifo: true, buf: 'the slow one\n' }, { side: { pid: NP(501), childPid: NP(502) }, buf: 'a fast one\n' }];
    const one = sceneOf('cap-one', sv);
    const fifo = path.join(one.BUF, one.ids[0].id + '.json');
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, held: true, D: 50, text: JSON.stringify({ pid: NP(601), childPid: NP(602) }) } });
    let served = 0; w.on('message', (n) => { served = n; });
    await restore(one);
    const sock = one.ids[0].sock, listed = one.active.get(sock);
    ok(!!listed && !!listed._metaUnread && listed._metaUnread.why === 'files' && listed._remoteState && listed._remoteState.state === 'files-reading' && !one.active.has(one.ids[0].id) && one.active.has(one.ids[1].id),
      'a survivor whose read is still out at the cap is LISTED under its socket\'s name, its reason «files» (the page: «its files are still being read»); the fast one is registered', [...one.active.keys()]);
    ok(listed && listed._metaUnread.id === one.ids[0].id && listed._metaUnread.name === 'cap-one-1' && listed._metaUnread.remote === false, 'its record WAS read: the listing carries the id its own wrapper files are named by, its name and where it ran (r6695 (3) (6))', listed && listed._metaUnread);
    ok(!one.attached.includes(sock) && !one.attached.includes(one.ids[0].id) && one.attached.length === 1, `the listed survivor is NEVER attached while it is read (attaches: ${one.attached.join(', ')})`);
    const kept = () => fs.existsSync(path.join(one.SOCK, sock)) && fs.existsSync(path.join(one.META, sock + '.json')) && fs.existsSync(fifo) && fs.existsSync(path.join(one.BUF, one.ids[0].id + '.buf'));
    ok(kept(), 'NOTHING OF IT REMOVED: its socket, its record, its side file and its history all stay');
    // 主开发 r10918 (lane hub-loop-stalls): ITS ROAD INTO THE LIVE SET IS OPEN while it is listed — a remover that reads the live set judges
    // it by nothing yet; the fast one's is closed (the restore's last batch ran)
    const known = await within(one.api.whenRoadsKnown());
    const roadListed = one.api.roadOf(one.ids[0].id), roadFast = one.api.roadOf(one.ids[1].id), openNow = one.api.openRoads();
    ok(known && known.done === true && roadListed === 'files' && roadFast === null && openNow.ids.has(one.ids[0].id) && !openNow.ids.has(one.ids[1].id),
      `r10918: the roads known once the restore's last batch ran — the listed survivor's road OPEN («${roadListed}»), the registered one's closed`, { known, roadListed, roadFast, open: [...openNow.ids] });
    // THE RESTART while it is listed: a second start (its own boot-restore) over the same folders, the first one's read still out
    const second = M.write(BR_REL, BR_SRC, 'restart', { same: true });
    const two = sceneOf('cap-one', [], { mod: second });   // the same folders (no new survivors written)
    two.ids.push(...one.ids);
    await restore(two);   // it finishes whole, the read of the slow one still out for both
    const listedTwo = !!two.active.get(sock);
    w.postMessage('go');
    const regOne = await until(() => one.active.has(one.ids[0].id) && !one.active.has(sock));
    ok(regOne && one.attached.includes(one.ids[0].id) && one.attached.filter((x) => x === one.ids[0].id).length === 1, `ITS OWN READ LANDED (${served} served): registered in full under its id in a turn of its own, the listing gone, attached once`, [...one.active.keys()]);
    const s1 = one.active.get(one.ids[0].id);
    ok(!!s1 && s1.buffer === 'the slow one\n' && s1._metaUnread === undefined, 'registered with its own history (the fold of its own read), no longer a listing');
    ok(one.api.roadOf(one.ids[0].id) === null && !one.api.openRoads().ids.has(one.ids[0].id), 'r10918: registered under its own id — its road closed (the removers may judge it now)');
    const regTwo = await until(() => two.active.has(one.ids[0].id));
    ok(listedTwo && regTwo && kept(), 'A RESTART WHILE IT WAS LISTED LOSES NOTHING: the second start registers it in full (its files all there)', [...two.active.keys()]);
    w.postMessage('stop');
    await settleFifo(fifo, JSON.stringify({ pid: NP(601), childPid: NP(602) }));
  } finally { for (const [k, v] of [['VIBESPACE_PROBE_CAP_MS', cap0], ['VIBESPACE_PROBE_MORE_MS', more0]]) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}

console.log('③b a Stop while listed; a read that never lands; a read landing between the cap and its batch');
await shortCap(async (restoreCapped) => {
  const servedBy = (w) => { const st = { n: 0 }; w.on('message', (n) => { st.n = n; }); return st; };
  const LR = '    if (activeSessions.get(sockFile) !== listed || listed._exitAsked) return;';
  // A STOP WHILE LISTED, THEN ITS READ LANDS: never registered — its end in flight (the end awaits the process reader before the
  // listing leaves the live map: _exitAsked marked) and its end done (the listing gone)
  const stopScene = async (tag, mod, mark) => {
    const sc = sceneOf(tag, [{ fifo: true, buf: 'stopped while listed\n', meta: { claudeSessionId: 'conv-listed' } }], { mod });
    const fifo = path.join(sc.BUF, sc.ids[0].id + '.json');
    await restoreCapped(sc);
    const sock = sc.ids[0].sock, listed = sc.active.get(sock);
    if (listed) mark(sc, sock, listed);
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: 50, text: JSON.stringify({ pid: NP(801), childPid: NP(802) }) } });
    const st = servedBy(w);
    await until(() => st.n > 0);
    await until(() => sc.lates.n > 0);   // its read landed and its late turn RAN (the step's own count: a fact, never a fixed wait)
    w.postMessage('stop');
    await settleFifo(fifo, JSON.stringify({ pid: NP(801), childPid: NP(802) }));
    return { listedNow: !!listed, registered: sc.active.has(sc.ids[0].id), attached: sc.attached.length, served: st.n, late: sc.lates.n, listing: sc.active.has(sock), place: (OPS.endedPlaceOf(sc.active, 'shell:conv-listed') || {}).hostId || null };
  };
  // 主开发 r17296: its conversation ended on another machine meanwhile, and that was noted; the end of the listing takes that word back (it says which conversation, and no place)
  const elsewhere = (sc) => { const far = { backend: 'shell', claudeSessionId: 'conv-listed', cwd: '/far', host: 'm-2', mode: 'terminal' }; sc.active.set('far', far); OPS.noteRun(sc.active, 'far', far); sc.active.delete('far'); };
  const inFlight = (sc, sock, l) => { elsewhere(sc); OPS.noteRun(sc.active, sock, l); l._exitAsked = { by: 'terminate', at: Date.now() }; };
  const ended = (sc, sock, l) => { l._exitAsked = { by: 'terminate', at: Date.now() }; sc.active.delete(sock); };
  const a1 = await stopScene('stop-flight', path.join(REPO, BR_REL), inFlight);
  ok(a1.listedNow && a1.served > 0 && a1.late === 1 && !a1.registered && a1.attached === 0, `A STOP IN FLIGHT while it was listed (its end awaiting the process reader, the listing still in the map): its read landed (${a1.served} served), its late turn ran (${a1.late}) and it is NOT registered, never attached`, a1);
  const a2 = await stopScene('stop-done', path.join(REPO, BR_REL), ended);
  ok(a2.listedNow && a2.served > 0 && a2.late === 1 && !a2.registered && a2.attached === 0, 'A STOP DONE while it was listed: its late read lands, its late turn runs and nothing comes back', a2);
  const NOBODY = (src) => anchored(src, 'conv: restoredForkPending(meta) ? null : meta.claudeSessionId || meta.backendSessionId || null', 'conv: null', 'the listing names no conversation');
  const r1 = await stopScene('stop-flight-red', M.write(BR_REL, NOBODY(anchored(BR_SRC, LR, '    if (activeSessions.get(sockFile) !== listed) return;', 'the guard without the Stop in flight')), 'stop-flight-red'), inFlight);   // stale-pins: kept — unit 2's guard (the Stop in flight not read), planted back as the RED
  ok(r1.registered, 'RED (unit 2\'s guard, the Stop in flight not read): the stopped survivor is registered when its read lands', r1);
  const r2 = await stopScene('stop-done-red', M.write(BR_REL, anchored(BR_SRC, LR, '    if (false) return;', 'no guard'), 'stop-done-red'), ended);
  ok(r2.registered, 'RED (no guard): a survivor stopped while listed comes back running when its read lands', r2);

  ok(a1.place === null && r1.place === 'm-2', 'r17296: a Stop of the listing ends ITS conversation: the machine where that one ended before is the last word no longer; RED (the listing names no conversation): it still is', { a1: a1.place, r1: r1.place });
  // …and one whose socket is gone when its files are read ended by itself while it was listed
  const gone = (sc, sock) => { elsewhere(sc); fs.unlinkSync(path.join(sc.SOCK, sock)); }, GONE_LINE = "    if (!pre || !pre.sockOk) { try { require('./conversation-ops.js').noteRun(activeSessions, sockFile, listed); } catch { } }";
  const a3 = await stopScene('gone', path.join(REPO, BR_REL), gone), r3 = await stopScene('gone-red', M.write(BR_REL, anchored(BR_SRC, GONE_LINE, '   ', 'an end while listed is not noted'), 'gone-red'), gone);
  ok(a3.listedNow && a3.late === 1 && !a3.listing && !a3.registered && a3.place === null, 'r17296: ENDED BY ITSELF WHILE LISTED: the listing goes, nothing is registered, and the machine of the end before it is said no more', a3);
  ok(r3.late === 1 && !r3.listing && !r3.registered && r3.place === 'm-2', 'RED (that end is not noted): the machine of the end before it is still the last word', r3);

  // r6937 small (3): A SOCKET WHOSE LOOK FAILS WITH ANOTHER ERROR than «not there» (an input-output error of a flaky mount, placed in
  // process on that one path): the listing STAYS, nothing of it removed, and ONE journal line names its socket and the error
  const eioScene = async (tag, mod) => {
    const sc = sceneOf(tag, [{ fifo: true, buf: 'on a flaky mount\n' }], { mod });
    const fifo = path.join(sc.BUF, sc.ids[0].id + '.json'), sock = sc.ids[0].sock, sockPath = path.join(sc.SOCK, sock);
    await restoreCapped(sc);
    const listed = sc.active.get(sock), st0 = fs.promises.stat, l0 = console.log, said = [];
    fs.promises.stat = async function (f, ...a) { if (typeof f === 'string' && f.endsWith(path.sep + sock)) { const e = new Error(`EIO: i/o error, stat '${f}'`); e.code = 'EIO'; throw e; } return st0.call(this, f, ...a); };
    console.log = (...a) => { said.push(a.map(String).join(' ')); };
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: 50, text: JSON.stringify({ pid: NP(851), childPid: NP(852) }) } });
    try { await until(() => sc.lates.n > 0); } finally { fs.promises.stat = st0; console.log = l0; w.postMessage('stop'); }
    await settleFifo(fifo, JSON.stringify({ pid: NP(851), childPid: NP(852) }));
    const lines = said.filter((x) => x.includes(sock) && x.includes('EIO'));
    return { late: sc.lates.n, stays: !!listed && sc.active.get(sock) === listed, registered: sc.active.has(sc.ids[0].id), lines: lines.length, line: lines[0] || null, kept: fs.existsSync(sockPath) && fs.existsSync(path.join(sc.META, sock + '.json')) };
  };
  const e1 = await eioScene('sock-eio', path.join(REPO, BR_REL));
  ok(e1.late === 1 && e1.stays && !e1.registered && e1.kept && e1.lines === 1, `A SOCKET WHOSE LOOK FAILS WITH ANOTHER ERROR (EIO, a flaky mount): its late turn ran and it STAYS LISTED, nothing of it removed, said in ONE journal line («${e1.line && e1.line.trim().slice(0, 140)}»)`, e1);

  // A READ THAT NEVER LANDS (a dead mount): the start and the other survivors finish whole; it stays listed
  {
    const sc = sceneOf('never', [{ fifo: true, buf: 'on a dead mount\n' }, { side: { pid: NP(811), childPid: NP(812) }, buf: 'fast one\n' }, { side: { pid: NP(821), childPid: NP(822) }, buf: 'fast two\n' }]);
    await restore(sc);
    await until(() => sc.attached.length === 2);   // the start finished whole: the other two attached (a fact, never a fixed wait)
    const sock = sc.ids[0].sock, l = sc.active.get(sock);
    ok(!!l && !!l._metaUnread && l._metaUnread.why === 'files' && sc.active.has(sc.ids[1].id) && sc.active.has(sc.ids[2].id) && sc.attached.length === 2 && !sc.attached.includes(sc.ids[0].id),
      'A READ THAT NEVER LANDS: the start finishes whole (the other survivors registered and attached once each, the finish run) and the one on the dead mount stays LISTED, nothing of it removed', { keys: [...sc.active.keys()], attached: sc.attached });
    sc.active.delete(sock);   // the suite frees its reader (the listing taken out first: nothing registers)
    await settleFifo(path.join(sc.BUF, sc.ids[0].id + '.json'), '{}');
  }

  // A READ LANDING BETWEEN THE CAP AND ITS BATCH: out at the cap, in hand at its registration — registered from it, never listed
  {
    const sc = sceneOf('between', [{ fifo: true, buf: 'landed after the cap\n' }]);
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: path.join(sc.BUF, sc.ids[0].id + '.json'), held: true, D: 0, text: JSON.stringify({ pid: NP(831), childPid: NP(832) }) } });
    const p0 = process.env.PATH, l0 = console.log, w0 = console.warn;
    process.env.PATH = sc.bin + ':' + p0;
    try {
      const P = await sc.api.probeSockets();   // it returns at the cap, the read still out
      const out = P.reads && P.reads.get(sc.ids[0].sock), outAtCap = !!out && !out.R; w.postMessage('go');
      await until(() => out && out.R);   // it lands before the registration reaches it
      console.log = console.warn = () => { };
      sc.api.restoreSessions();
      console.log = l0; console.warn = w0;
      const s1 = sc.active.get(sc.ids[0].id);
      ok(outAtCap && !!s1 && !sc.active.has(sc.ids[0].sock) && sc.attached.filter((x) => x === sc.ids[0].id).length === 1 && s1.buffer === 'landed after the cap\n',
        'A READ LANDING BETWEEN THE CAP AND ITS BATCH: out at the cap, in hand at its registration — registered from it, never listed, attached once', { outAtCap, keys: [...sc.active.keys()] });
    } finally { console.log = l0; console.warn = w0; process.env.PATH = p0; w.postMessage('stop'); }
    await settleFifo(path.join(sc.BUF, sc.ids[0].id + '.json'), JSON.stringify({ pid: NP(831), childPid: NP(832) }));
  }
});

console.log('④ the seed: the finish folds the pids in hand, no second read');
{
  const counting = () => { const st = { reads: 0 }; st.fsp = { readFile: async (f, enc) => { st.reads++; return fs.promises.readFile(f, enc); } }; return st; };
  const run = async (tag, seeding) => {
    const st = counting(), set = new Set();
    const sc = sceneOf(tag, SURVIVORS, { seed: { set, fsp: st.fsp, seeding } });
    await restore(sc);
    const at = { has: [NP(102), NP(101), NP(202), NP(201)].every((p) => set.has(p)), reads: st.reads, child: sc.active.get(sc.ids[0].id) && sc.active.get(sc.ids[0].id)._childPid };
    await within(sc.pass.settled());
    return { ...at, readsAfter: st.reads };
  };
  const tip = await run('seed-tip', true);
  ok(tip.has && tip.child === NP(102) && tip.reads === 0 && tip.readsAfter === 0, `THE FINISH SEEDS the set from the reads in hand: every survivor's pids there at once (the child stamped ${tip.child}), ${tip.readsAfter} side files read again`, tip);
  const red = await run('seed-red', false);
  ok(!red.has && red.readsAfter >= 3, `RED (no seed — unit 1's finish): the set is empty at the finish and a pass reads ${red.readsAfter} side files again`, red);
  // r6695 (4): A SEED MADE WHILE A PASS READS is kept by that pass's swap
  const inflight = async (W) => {
    let release = null, reads = null; const gate = new Promise((r) => { release = r; }), reading = new Promise((r) => { reads = r; });
    const active = new Map([['a', { tag: 'a' }]]), set = new Set();
    const fsp = { readFile: async () => { reads(true); await gate; return JSON.stringify({ pid: NP(11), childPid: NP(12) }); } };
    const pass = W.create({ activeSessions: active, buffersDir: '/nowhere', set, fsp, readMs: 60000, log: quiet });
    const p = pass.refresh();   // its snapshot: «a» alone
    const read = await within(reading) === true;   // the pass reads (its first read was asked), so that snapshot is taken
    const x = { tag: 'x' }; active.set('x', x);
    pass.seed([['x', x, { pid: NP(21), childPid: NP(22) }]]);   // the late registration's seed, while the pass reads
    const seededNow = set.has(NP(21)) && set.has(NP(22));
    release(); await within(p);
    return { read, seededNow, kept: set.has(NP(21)) && set.has(NP(22)), a: set.has(NP(11)) && set.has(NP(12)) };
  };
  const t4 = await inflight(WP);
  ok(t4.read && t4.seededNow && t4.kept && t4.a, 'A SEED MADE WHILE A PASS READS is kept by that pass\'s swap: the seeded session\'s pids stay beside the pass\'s own', t4);
  const srcW = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const swapAlone = require(M.write('src/server/webui-pids.js', anchored(srcW, '    for (const [id, pids] of held) if (!inSnap.has(id) && activeSessions.has(id)) folded.held.set(id, pids);\n', '', 'the swap over its snapshot alone'), 'seed-swap'));
  const r4 = await inflight(swapAlone);
  ok(r4.read && r4.seededNow && !r4.kept, 'RED (unit 2\'s swap, its snapshot alone): the seeded session\'s pids leave the set when the pass lands', r4);
}

console.log('⑤ one call, its own pass');
{
  const storm = async (W) => {
    let gate = null, entered = null;
    const open = () => { let o; const p = new Promise((r) => { o = r; }); return { p, o }; };
    gate = open(); entered = open();
    const fsp = { readFile: async () => { const g = gate; entered.o(); await g.p; return JSON.stringify({ pid: NP(1), childPid: NP(2) }); } };
    const pass = W.create({ activeSessions: new Map([['s', {}]]), buffersDir: '/nowhere', set: new Set(), fsp, readMs: 60000, log: quiet });
    pass.refresh();                      // pass 1 reads
    await entered.p; entered = open();
    pass.refresh();                      // asks pass 2 (queued behind pass 1)
    let readerAt = null; pass.settled().then(() => { readerAt = pass.passes(); });
    const g1 = gate; gate = open(); g1.o();      // pass 1 lands; pass 2 reads
    await entered.p; entered = open();
    pass.refresh();                      // asks pass 3 — AFTER the reader's call
    const g2 = gate; gate = open(); g2.o();      // pass 2 lands
    if (await within(entered.p) === 'late') return 'pass 3 never read';
    await new Promise((r) => setImmediate(r));   // pass 3 reads, and whoever pass 2 answered has run: a reader still waiting now waits for pass 3
    const at = readerAt;
    gate.o();
    return at;
  };
  const tip = await storm(WP);
  ok(tip === 2, `a reader asking during a storm waits for the passes asked BEFORE it: it answered after pass ${tip}, not after the pass asked later`);
  const src = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const all = require(M.write('src/server/webui-pids.js', anchored(src, 'settled: () => settledFor(asked),', 'settled: () => inFlight || Promise.resolve(),', 'every pass queued'), 'storm'));   // stale-pins: kept — the release of unit 2's settle (every pass queued), planted back: THE RED of ⑤
  const red = await storm(all);
  ok(red === null, `RED (a reader that waits for every pass queued): still waiting while the later pass reads (${red})`);
}

console.log('⑥ the words, by reason, in en / zh / ja; the icon; what a late survivor gets');
{
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const TIP = 'This conversation keeps running. VibeSpace is still reading its files from the data folder, so it is not opened here yet; it opens by itself once its files are read. Stop ends it.';
  // r6695 (3): the notices name the CONVERSATION with its socket beside; «another machine» only of one that ran there
  const EN = ['its files are still being read', TIP,
    '“{name}” ({sock}) was stopped here while its files were still being read.',
    '“{name}” ({sock}) was stopped here while its files were still being read — it ran on another machine, and its side there may still be running.',
    '“{name}” ({sock}): its files are still being read — this change is refused until it opens. Stop ends the conversation.'];
  const zh = rd('src/lib/i18n-zh.js'), ja = rd('src/lib/i18n-ja.js'), card = rd('src/lib/session-card.js'), wsh = rd('src/ws-handler.js'), life = rd('src/lib/session-lifecycle.js'), br = rd(BR_REL);
  ok(EN.every((k) => zh.includes(JSON.stringify(k).slice(0, -1) + '":') && ja.includes(JSON.stringify(k).slice(0, -1) + '":')), 'the five words of a listed survivor each have a zh row and a ja row');
  ok(card.includes("s.remoteState === 'files-reading'") && card.includes(`tr('${EN[0]}')`) && card.includes(`tr('${EN[1]}')`), 'the card shows its chip and its tip for the reason «files»');
  const chip = card.slice(card.indexOf("s.remoteState === 'files-reading'"), card.indexOf("s.remoteState === 'record-unread'"));
  ok(chip.includes('${UI_ICONS.refresh') && !/[←-⯿]/.test(chip.replace(/\/\/[^\n]*/g, '')), 'its chip\'s icon is one of the page\'s own drawn icons (UI_ICONS.refresh), never a glyph (r6695 (7))');
  ok(/files = s\._metaUnread\.why === 'files', w = files \? filesWords\(FILES_PENDING_ACT, s\._metaUnread\)/.test(wsh) && /files \? filesWords\(s\._metaUnread\.remote \? FILES_PENDING_STOP_REMOTE : FILES_PENDING_STOP, s\._metaUnread\)/.test(wsh)
    && wsh.includes("params: { name: mu.name || mu.sock, sock: mu.sock }"), 'a refused act and a Stop say the words of its reason, naming the conversation with its socket beside; «another machine» only for a survivor of one (an unread record keeps its own words)');
  ok(wsh.includes("code: 'session-meta-unread', why: session._metaUnread.why || null,") && /\(why\) => \(why === 'files'[^\n]*\n\s+\? t\('This conversation keeps running\. VibeSpace is still reading its files/.test(life),
    'OPENING a listed row says the words of its reason: one whose files are still being read opens by itself once they are read — never «after the next start» (r6695 (3), the lane\'s find 1)');
  ok(wsh.includes('if (session._metaUnread && session._metaUnread.id) removeWrapperFiles(BUFFERS_DIR, session._metaUnread.id);'), 'a Stop of a listed survivor removes ITS OWN wrapper files, named by the id its record names (its listing carries only its socket\'s name) (r6695 (6))');
  // r6695 (5) and (8): wiring of what the late road takes — its own seed (the finish's are never taken by it: the late turn is queued
  // behind every registration batch, each queued FIRST, so it runs after the finish; its own seed holds by construction either way)
  // and the finish's one-time arms when it lands after the finish
  ok(br.includes('if (typeof seedWebuiPids === \'function\' && own.length) seedWebuiPids(own); else refreshWebuiPids();') && br.includes('(inHand ? inHand.seeds : seeds).push([id, session, seedOf]);')
    && br.includes('if (finished) lateArms(late._webuiId, sockFile);') && /function lateArms\(id, sockFile\) \{\n\s+if \(pendingProbes\.has\(sockFile\)\) armReprobe\(\);[^\n]*\n\s+setTimeout\(\(\) => rearmSubagentWatchers\(true, id\), 5000\);\n\s+setTimeout\(\(\) => rearmSubagentWatchers\(false, id\), 20000\);\n\s+setTimeout\(\(\) => recaptureIds\(5, id\), 4000\);/.test(br),
    'a late survivor seeds its OWN pids (the seeds in hand are never thrown away) and, landing after the finish, takes the re-probe arm, its sub-conversation watchers and the other harness\'s id recapture (r6695 (5) (8))');
}
report();
