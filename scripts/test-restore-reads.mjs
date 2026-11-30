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
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const M = mutantCopies('restore-reads', REPO);
const DIR = scratchDir('restore-reads');
const BR_REL = 'src/server/boot-restore.js', BR_SRC = fs.readFileSync(path.join(REPO, BR_REL), 'utf8');
const WP = require(path.join(REPO, 'src/server/webui-pids.js'));
const quiet = { warn() { }, log() { } };
// a bound that HOLDS the loop (a ref'd timer, cleared once the race is decided): an unref'd one beside a top-level await is exit 13
const within = (p, ms, late = 'late') => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(late), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
const until = async (fn, ms) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, 10)); } };

/** a scene: N survivors (socket files the fake fuser owns, each one's record, side file and history) and a REAL boot-restore over the folders */
const sceneOf = (tag, survivors, { mod = path.join(REPO, BR_REL), seed = null } = {}) => {
  const d = path.join(DIR, tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
  const ids = [];
  survivors.forEach((sv, i) => {
    const n = i + 1, sock = `cw-${n}-${1793300000000 + n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793300000000, cwd: d, backend: 'shell', mode: sv.mode || 'terminal', name: `${tag}-${n}` }));
    if (sv.side !== undefined && !sv.fifo) fs.writeFileSync(path.join(BUF, id + '.json'), typeof sv.side === 'string' ? sv.side : JSON.stringify(sv.side));
    if (sv.fifo) spawnSync('mkfifo', [path.join(BUF, id + '.json')]);
    if (sv.buf !== undefined) fs.writeFileSync(path.join(BUF, id + '.buf'), sv.buf);
    ids.push({ id, sock });
  });
  const active = new Map(), attached = [];
  const readMeta = (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } };
  const pass = seed ? WP.create({ activeSessions: active, buffersDir: BUF, set: seed.set, fsp: seed.fsp, readMs: 60000, log: quiet }) : null;
  const api = require(mod).create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: (id) => { attached.push(id); }, setupSessionPty: () => { },
    readSessionMeta: readMeta, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { },
    refreshWebuiPids: pass ? () => pass.refresh() : () => { }, ...(pass && seed.seeding !== false ? { seedWebuiPids: (e) => pass.seed(e) } : {}) });
  return { api, bin, BUF, SOCK, META, ids, active, attached, pass };
};
/** probes (optional) and the restore with the fake fuser on PATH and the restore's own lines quiet; `reads` = false: the release's road */
const restore = async (sc, { probes = true, reads = true, countSync = false } = {}) => {
  const p0 = process.env.PATH, l0 = console.log, w0 = console.warn;
  process.env.PATH = sc.bin + ':' + p0;
  let P = null, sync = 0;
  const rfs = fs.readFileSync;
  try {
    if (probes) P = await sc.api.probeSockets();
    if (P && !reads) P.reads = null;   // the release's road: no read before listen
    console.log = console.warn = () => { };
    if (countSync) fs.readFileSync = function (f, ...a) { if (typeof f === 'string' && f.startsWith(sc.BUF)) sync++; return rfs.call(this, f, ...a); };
    sc.api.restoreSessions();
  } finally { fs.readFileSync = rfs; console.log = l0; console.warn = w0; process.env.PATH = p0; }
  return { P, sync };
};
const factsOf = (s) => (s ? { mode: s.mode, buffer: s.buffer, len: s._restoreBuf ? s._restoreBuf.len : null, lineAt: s._restoreBuf ? s._restoreBuf.lineAt : null, todos: s._todos ? JSON.stringify(s._todos) : null, streaming: !!s._isStreaming } : null);
const CHAT_SIDE = { mode: 'chat', pid: 101, childPid: 102, streaming: false, todos: [{ content: 'one', status: 'completed' }, { content: 'two', status: 'in_progress' }] };
const SURVIVORS = [
  { mode: 'chat', side: CHAT_SIDE, buf: '{"type":"system","subtype":"init"}\n{"type":"result","subtype":"success","result":"ok"}\npartial' },
  { side: { pid: 201, childPid: 202 }, buf: 'a terminal screen\n$ ' },
  { side: '{ not json', buf: 'an unparsable side file\n' },
];

console.log('① parity with the release\'s road; no synchronous read of the data folder at the registration');
{
  const tip = sceneOf('parity-tip', SURVIVORS), rel = sceneOf('parity-release', SURVIVORS);
  const t = await restore(tip, { countSync: true }), r = await restore(rel, { reads: false, countSync: true });
  const same = tip.ids.every(({ id }, i) => JSON.stringify(factsOf(tip.active.get(id))) === JSON.stringify(factsOf(rel.active.get(rel.ids[i].id))));
  ok(tip.ids.every(({ id }) => tip.active.has(id)) && same, 'every survivor is registered with the release road\'s facts for the same files (mode, history, the read\'s end, its steps, streaming)', tip.ids.map(({ id }, i) => [factsOf(tip.active.get(id)), factsOf(rel.active.get(rel.ids[i].id))]));
  ok(t.sync === 0, `THE REGISTRATION READS NOTHING of the data folder on the loop: ${t.sync} synchronous reads (its reads were made before listen, off the loop; the attach's catch-up read stays — unit 3's)`);
  ok(r.sync >= 6, `RED (the release's road, no read before listen): ${r.sync} synchronous reads of side files and histories in the registration's turn`);
  ok(tip.attached.length === 3, `each survivor attached once (${tip.attached.length})`);
}

console.log('② four at a time, folded as each lands');
{
  const ten = Array.from({ length: 10 }, (_, i) => ({ side: { pid: 300 + i, childPid: 400 + i }, buf: 'x'.repeat(4096) + '\n' }));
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
  ok(tip.big.length === 0, `what waits for the registration is the FOLD: no raw bytes over 1 KB held (${tip.big.join(', ') || 'none'}) — a read in flight holds one file's bytes`);
  const eight = M.write(BR_REL, anchored(BR_SRC, '    const readsDone = Promise.all([readDrain(), readDrain(), readDrain(), readDrain()]);', '    const readsDone = Promise.all([readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain(), readDrain()]);', 'eight readers'), 'eight');
  const red = await run(eight, 'four-red');
  ok(red.most > 4, `RED (eight readers): ${red.most} histories' bytes in flight at once`);
}

console.log('③ past the cap: listed, registered when its own read lands; a restart while listed loses nothing');
{
  const FIFO_SERVER = "const { workerData, parentPort } = require('worker_threads'); const fs = require('fs'); let busy = false, rest = 0, served = 0;"
    + " const t = setInterval(() => { if (busy || Date.now() < rest) return; let fd; try { fd = fs.openSync(workerData.file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; }"
    + " busy = true; setTimeout(() => { try { fs.writeSync(fd, workerData.text); } catch { } try { fs.closeSync(fd); } catch { } busy = false; rest = Date.now() + 100; served++; parentPort.postMessage(served); }, workerData.D); }, 5);"
    + " parentPort.on('message', (m) => { if (m === 'stop') { clearInterval(t); parentPort.close(); } });";
  const cap0 = process.env.VIBESPACE_PROBE_CAP_MS;
  process.env.VIBESPACE_PROBE_CAP_MS = '200';
  const SLOW_MS = 700;   // the FIFO's hold, past the cap
  try {
    const sv = [{ fifo: true, buf: 'the slow one\n' }, { side: { pid: 501, childPid: 502 }, buf: 'a fast one\n' }];
    const one = sceneOf('cap-one', sv);
    const fifo = path.join(one.BUF, one.ids[0].id + '.json');
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: SLOW_MS, text: JSON.stringify({ pid: 601, childPid: 602 }) } });
    let served = 0; w.on('message', (n) => { served = n; });
    await restore(one);
    const sock = one.ids[0].sock, listed = one.active.get(sock);
    ok(!!listed && !!listed._metaUnread && listed._metaUnread.why === 'files' && listed._remoteState && listed._remoteState.state === 'files-reading' && !one.active.has(one.ids[0].id) && one.active.has(one.ids[1].id),
      'a survivor whose read is still out at the cap is LISTED under its socket\'s name, its reason «files» (the page: «its files are still being read»); the fast one is registered', [...one.active.keys()]);
    ok(!one.attached.includes(sock) && !one.attached.includes(one.ids[0].id) && one.attached.length === 1, `the listed survivor is NEVER attached while it is read (attaches: ${one.attached.join(', ')})`);
    const kept = () => fs.existsSync(path.join(one.SOCK, sock)) && fs.existsSync(path.join(one.META, sock + '.json')) && fs.existsSync(fifo) && fs.existsSync(path.join(one.BUF, one.ids[0].id + '.buf'));
    ok(kept(), 'NOTHING OF IT REMOVED: its socket, its record, its side file and its history all stay');
    // THE RESTART while it is listed: a second start (its own boot-restore) over the same folders, the first one's read still out
    const second = M.write(BR_REL, BR_SRC, 'restart', { same: true });
    const two = sceneOf('cap-one', [], { mod: second });   // the same folders (no new survivors written)
    two.ids.push(...one.ids);
    const r2 = restore(two);
    const regOne = await until(() => one.active.has(one.ids[0].id) && !one.active.has(sock), 5000);
    ok(regOne && one.attached.includes(one.ids[0].id) && one.attached.filter((x) => x === one.ids[0].id).length === 1, `ITS OWN READ LANDED (${served} served): registered in full under its id in a turn of its own, the listing gone, attached once`, [...one.active.keys()]);
    const s1 = one.active.get(one.ids[0].id);
    ok(!!s1 && s1.buffer === 'the slow one\n' && s1._metaUnread === undefined, 'registered with its own history (the fold of its own read), no longer a listing');
    await r2;
    const regTwo = await until(() => two.active.has(one.ids[0].id), 5000);
    ok(regTwo && kept(), 'A RESTART WHILE IT WAS LISTED LOSES NOTHING: the second start registers it in full (its files all there)', [...two.active.keys()]);
    w.postMessage('stop');
  } finally { if (cap0 === undefined) delete process.env.VIBESPACE_PROBE_CAP_MS; else process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
}

console.log('④ the seed: the finish folds the pids in hand, no second read');
{
  const counting = () => { const st = { reads: 0 }; st.fsp = { readFile: async (f, enc) => { st.reads++; return fs.promises.readFile(f, enc); } }; return st; };
  const run = async (tag, seeding) => {
    const st = counting(), set = new Set();
    const sc = sceneOf(tag, SURVIVORS, { seed: { set, fsp: st.fsp, seeding } });
    await restore(sc);
    const at = { has: [102, 101, 202, 201].every((p) => set.has(p)), reads: st.reads, child: sc.active.get(sc.ids[0].id) && sc.active.get(sc.ids[0].id)._childPid };
    await within(sc.pass.settled(), 3000);
    return { ...at, readsAfter: st.reads };
  };
  const tip = await run('seed-tip', true);
  ok(tip.has && tip.child === 102 && tip.reads === 0 && tip.readsAfter === 0, `THE FINISH SEEDS the set from the reads in hand: every survivor's pids there at once (the child stamped ${tip.child}), ${tip.readsAfter} side files read again`, tip);
  const red = await run('seed-red', false);
  ok(!red.has && red.readsAfter >= 3, `RED (no seed — unit 1's finish): the set is empty at the finish and a pass reads ${red.readsAfter} side files again`, red);
}

console.log('⑤ one call, its own pass');
{
  const storm = async (W) => {
    let gate = null, entered = null;
    const open = () => { let o; const p = new Promise((r) => { o = r; }); return { p, o }; };
    gate = open(); entered = open();
    const fsp = { readFile: async () => { const g = gate; entered.o(); await g.p; return JSON.stringify({ pid: 1, childPid: 2 }); } };
    const pass = W.create({ activeSessions: new Map([['s', {}]]), buffersDir: '/nowhere', set: new Set(), fsp, readMs: 60000, log: quiet });
    pass.refresh();                      // pass 1 reads
    await entered.p; entered = open();
    pass.refresh();                      // asks pass 2 (queued behind pass 1)
    let readerAt = null; const reader = pass.settled().then(() => { readerAt = pass.passes(); });
    const g1 = gate; gate = open(); g1.o();      // pass 1 lands; pass 2 reads
    await entered.p; entered = open();
    pass.refresh();                      // asks pass 3 — AFTER the reader's call
    const g2 = gate; gate = open(); g2.o();      // pass 2 lands
    await within(reader, 1000);
    const at = readerAt;
    gate.o();
    return at;
  };
  const tip = await storm(WP);
  ok(tip === 2, `a reader asking during a storm waits for the passes asked BEFORE it: it answered after pass ${tip}, not after the pass asked later`);
  const src = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const all = require(M.write('src/server/webui-pids.js', anchored(src, 'settled: () => settledFor(asked),', 'settled: () => inFlight || Promise.resolve(),', 'every pass queued'), 'storm'));   // stale-pins: kept — the release of unit 2's settle (every pass queued), planted back: THE RED of ⑤
  const red = await storm(all);
  ok(red === null, `RED (a reader that waits for every pass queued): still waiting at the bound while the later pass reads (${red})`);
}

console.log('⑥ the words, by reason, in en / zh / ja');
{
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const EN = ['its files are still being read', 'This conversation keeps running. VibeSpace is still reading its files from the data folder, so it is not opened here yet; it opens by itself once its files are read. Stop ends it.',
    '“{name}” was stopped here while its files were still being read — if it ran on another machine, its side there may still be running.', '“{name}”: its files are still being read — this change is refused until it opens. Stop ends the conversation.'];
  const zh = rd('src/lib/i18n-zh.js'), ja = rd('src/lib/i18n-ja.js'), card = rd('src/lib/session-card.js'), wsh = rd('src/ws-handler.js');
  ok(EN.every((k) => zh.includes(JSON.stringify(k).slice(0, -1) + '":') && ja.includes(JSON.stringify(k).slice(0, -1) + '":')), 'the four words of a listed survivor each have a zh row and a ja row');
  ok(card.includes("s.remoteState === 'files-reading'") && card.includes(`tr('${EN[0]}')`) && card.includes(`tr('${EN[1]}')`), 'the card shows its chip and its tip for the reason «files»');
  ok(/files = s\._metaUnread\.why === 'files', ACT = files \? FILES_PENDING_ACT : META_UNREAD_ACT/.test(wsh) && /k = s\._metaUnread\.why === 'files' \? FILES_PENDING_STOP : META_UNREAD_STOP/.test(wsh), 'a refused act and a Stop say the words of its reason (an unread record keeps its own)');
}
report();
