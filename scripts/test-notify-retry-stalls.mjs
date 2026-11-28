#!/usr/bin/env node
// test-notify-retry-stalls — the HEAVY twin of test-notify-retry (B-7e49, lane bl-chat-b, 主开发 r5680): its §1 legs whose seconds are
// this loop's PLACED STALLS and the kernel's own clock, moved VERBATIM — (c) the incident's mechanism (a 160 ms stall of our loop over a
// 40 ms timer is not a timeout: the queued connect is heard first), its CONTROL (the pre-fix primitive, timer alone, calls that a timeout)
// and (f) a peer that never reads (what such a peer takes is MEASURED by 64 KB writes, each stall confirmed by a second 150 ms; a frame
// twice that + 1 MB times out in the write phase under a 400 ms stall, `late` measured; B-7f97's control over a peer that reads 6 MB
// first). The fast file keeps every other leg and pins (§T) that this file holds these three. The prelude (skip, sleep, stall, the scratch
// folder, the stubs, readLines, peerOf) is copied verbatim; its own parts are the shared checker (the original helper's truthiness,
// exactly) and the closing line. Run: node scripts/test-notify-retry-stalls.mjs
import { scratchDir } from './scratch.mjs';   // FIRST (主开发 r1845 2, test-architecture §113: the scratch import before every other)
import fs from 'node:fs';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHK = checker();   // B-7e49 r3655 (3): a twin takes the shared checker (scripts/lib/check.mjs), never an inline helper of its own
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); return CHK.ok(!!c, n, e); };   // the original helper's truthiness, exactly
let skipped = 0;
const skip = (n) => { skipped++; console.log('  - SKIP ' + n); };   // B-7f97 cure: a skip is NEVER a pass — named, and counted apart in the summary
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** block THIS loop synchronously — the shape of a busy server (load 100+ on the owner's box) */
const stall = (ms) => { const sab = new SharedArrayBuffer(4); Atomics.wait(new Int32Array(sab), 0, 0, ms); };

const dir = scratchDir('ntr');
process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });
const PM = require(path.join(REPO, 'src/peer-messaging.js'));

// ── §1 THE PRIMITIVE: ITS PLACED STALLS AND THE NEVER-READING PEER ──────────
console.log('\n§1 postToPeer over real unix-socket stubs: (c), its CONTROL and (f)');
let seq = 0;
async function stub(kind, handle) {
  const sockPath = path.join(dir, `in${++seq}.sock`);
  const conns = [];
  const server = net.createServer((conn) => { conns.push(conn); handle(conn); });
  if (kind === 'full') {
    // a listener that NEVER accepts (a Node server accepts at the libuv level whatever its JS listeners do, so
    // the stand-in is a python socket: bind + listen(1), two fillers queue, the next connect is refused by the
    // kernel). MEASURED 2026-10-01: EAGAIN at 0 ms — never a hang.
    const py = spawnSync('python3', ['-c', 'print(1)'], { encoding: 'utf-8' });
    if (py.status !== 0) return { sockPath, skip: 'python3 is not on this box (' + (py.error ? py.error.message : 'exit ' + py.status) + ')' };
    const child = spawn('python3', ['-c', `import socket,sys,time\ns=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM); s.bind(${JSON.stringify(sockPath)}); s.listen(1); sys.stdout.write('ok\\n'); sys.stdout.flush(); time.sleep(30)`], { stdio: ['ignore', 'pipe', 'ignore'] });
    await new Promise((r) => { child.stdout.once('data', r); setTimeout(r, 2000); });
    const fillers = []; for (let i = 0; i < 2; i++) fillers.push(net.connect(sockPath).on('error', () => { }));
    await sleep(80);
    return { sockPath, conns, close: () => { for (const f of fillers) f.destroy(); try { child.kill('SIGKILL'); } catch { } } };
  }
  await new Promise((r) => server.listen(sockPath, r));
  return { sockPath, server, conns, close: () => { for (const c of conns) c.destroy(); server.close(); } };
}
const readLines = (conn, into) => { let buf = ''; conn.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { into.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } }); };
const peerOf = (s) => ({ socketPath: s.sockPath, key: 'k'.repeat(64), name: 'stub' });
{
  // (c) THE INCIDENT'S MECHANISM: our loop stalls longer than the timer right after net.connect(); the connect
  // was already complete at the syscall — the verdict must hear it (one loop turn) instead of calling it a timeout
  const frames = []; const s = await stub('swallow', (c) => readLines(c, frames));
  const p = PM.postToPeer(peerOf(s), 'stalled', { timeoutMs: 40 });
  stall(160);
  const r = await p;
  ok(r.ok === true, '(c) a 160 ms stall of OUR loop over a 40 ms timer is NOT a timeout — the queued connect is heard first', JSON.stringify(r));
  await sleep(20);
  ok(frames.length === 2 && frames[1].message.content === 'stalled', '(c) …and the frame reached the inbox');
  s.close();
}
{
  // (f) a socket that accepts but never READS: a frame larger than the socket buffer never flushes — a timeout
  // in the WRITE phase, transient, and `late` measures how far past the timer our loop was when it judged.
  // B-7f97 (lane bl-tests-e): the buffer is the MACHINE's — a fixed 4 MB frame flushed whole on the second test machine. What
  // a never-reading peer takes before a write stalls is MEASURED through such a peer (never read off /proc/sys/net/core: a
  // container may not show it, and a unix stream's limit is the sender's own send buffer): 64 KB writes, each awaited inside
  // its own bound (STALL_MS, judged after the loop's pending phase — a write that completed is never read as a stall). The
  // frame is twice that + 1 MB; a peer that takes CAP without a stall says so and the two legs SKIP by name.
  const CHUNK = 64 * 1024, CAP = 16 * 1024 * 1024, STALL_MS = 150;
  const takesBeforeStall = async (st, cap = CAP) => {
    const c = net.connect(st.sockPath); let err = null; c.on('error', (e) => { err = e; });
    await new Promise((res) => { const t = setTimeout(res, 2000); t.unref(); c.once('connect', () => { clearTimeout(t); res(); }); });
    const buf = Buffer.alloc(CHUNK, 0x79); let took = 0, stalled = false;
    while (!err && !stalled && took < cap) {
      // a stall = no answer within STALL_MS, CONFIRMED by a second STALL_MS (each judged after the loop's pending phase): one slow
      // write on a loaded box is not a stall, so the measure never comes out short of the peer's real take
      const done = await new Promise((res) => {
        let answered = false, t = null;
        const judge = (second) => setImmediate(() => { if (answered) res(true); else if (second) res(false); else t = setTimeout(() => judge(true), STALL_MS); });
        t = setTimeout(() => judge(false), STALL_MS);
        c.write(buf, (e) => { if (e) err = err || e; else { answered = true; clearTimeout(t); res(true); } });
      });
      if (done) took += CHUNK; else stalled = !err;
    }
    c.destroy();
    return { took, stalled, err: err ? err.code || err.message : null };
  };
  const MB = (n) => (n / 1048576).toFixed(1);
  const sm = await stub('noread', (c) => { c.pause(); });
  const m = await takesBeforeStall(sm); sm.close();
  const s = await stub('noread', (c) => { c.pause(); });
  if (m.err) ok(false, `(f) the measuring socket failed (${m.err}) — nothing measured`);
  else if (!m.stalled) {
    skip(`(f) a never-reading peer here took ${MB(CAP)} MB without a stall: no frame this leg builds can stall the write on this machine`);
    skip('(f) …and so no `late` to measure');
  } else {
    const frameBytes = 2 * m.took + (1 << 20);
    const big = 'y'.repeat(frameBytes);
    const p = PM.postToPeer(peerOf(s), big, { timeoutMs: 100 });
    stall(400);
    const r = await p;
    ok(r.ok === false && r.reason === 'timeout' && r.phase === 'write' && r.transient === true, `(f) a never-reading socket: timeout in the write phase, transient (a ${MB(frameBytes)} MB frame over the ${MB(m.took)} MB such a peer takes here)`, JSON.stringify({ ...r, reason: r.reason }));
    ok(Number(r.late) >= 250, '(f) …`late` says our loop was ~300 ms late judging it (the measurement the journal will carry)', String(r.late));
  }
  s.close();
  // B-7f97 CONTROL — a machine with LARGER buffers, imitated here: a peer that reads its first 6 MB, then never again. The fixed
  // 4 MB frame (the leg as it was) is DELIVERED there (red); the frame sized by the same measurement still stalls the write
  const BIG = 6 * 1024 * 1024;
  const lateStub = () => stub('late-pause', (c) => { let got = 0; c.on('data', (d) => { got += d.length; if (got >= BIG) c.pause(); }); });
  const sb = await lateStub();
  const mb = await takesBeforeStall(sb, CAP + BIG); sb.close();   // its OWN bound: that peer takes BIG more than a never-reading one
  const [sf, ss] = [await lateStub(), await lateStub()];
  const [fixed, sized] = await Promise.all([
    PM.postToPeer(peerOf(sf), 'y'.repeat(4 * 1024 * 1024), { timeoutMs: 3000 }),
    mb.stalled ? PM.postToPeer(peerOf(ss), 'y'.repeat(2 * mb.took + (1 << 20)), { timeoutMs: 100 }) : Promise.resolve(null),
  ]);
  sf.close(); ss.close();
  ok(fixed.ok === true, `(f) CONTROL: the fixed 4 MB frame over a peer that takes 6 MB is delivered (${fixed.phase}) — the leg as it was is red where the buffers are larger (red)`, JSON.stringify(fixed));
  // B-7f97 cure (主开发 09:15Z, three readers): the machine the skip exists for skips HERE too — never a red on its buffers
  if (!mb.err && !mb.stalled) skip(`(f) CONTROL — a peer that reads 6 MB here took ${MB(CAP + BIG)} MB without a stall: no sized frame can stall the write on this machine`);
  else ok(mb.stalled && mb.took >= BIG && !!sized && sized.ok === false && sized.reason === 'timeout' && sized.phase === 'write', `(f) CONTROL: …and the frame sized by the measurement there (${MB(2 * mb.took + (1 << 20))} MB over the ${MB(mb.took)} MB that peer takes) still times out in the write phase`, JSON.stringify({ mb, sized }));
}
{
  // CONTROL: the pre-fix primitive (timer alone, 150 ms after the write) calls (c) a timeout
  const src = fs.readFileSync(path.join(REPO, 'src/peer-messaging.js'), 'utf-8');
  const pre = fs.readFileSync(path.join(REPO, 'scripts/fixtures/peer-messaging-prefix.js'), 'utf-8');
  const M = mutantCopies('ntr', REPO);
  const Old = M.load('src/peer-messaging.js', pre, 'prefix');
  const s = await stub('swallow', (c) => readLines(c, []));
  const p = Old.postToPeer(peerOf(s), 'stalled', { timeoutMs: 40 });
  stall(160);
  const r = await p;
  ok(r.ok === false && r.reason === 'timeout', 'CONTROL: the pre-fix primitive reports the stalled-loop post as a timeout (the incident)', JSON.stringify(r));
  ok(!/transient/.test(pre) && /transient/.test(src), 'CONTROL: the pre-fix copy classifies nothing as transient');
  s.close();
}

if (skipped) console.log(`\n(${skipped} skipped, each named above)`);
CHK.report();
