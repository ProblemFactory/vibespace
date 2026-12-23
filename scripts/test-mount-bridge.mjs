#!/usr/bin/env node
// test-mount-bridge — 主开发 r15990 B (lane bl-tests-chrome): THE HUB'S OWN BRIDGE UNDER A PULLED FOLDER. The mount program reads a paired
//   machine's folder at a port of the hub's loopback; for each of its connections the hub makes a forward to that machine, which takes a while.
//   ① a caller broken off before its forward stands: nothing is asked of the machine for it, and the forward is closed; RED: its whole read
//      is fetched for nobody, in bytes. One that closed in good order by then is asked for, and let go once a write finds nobody
//   ② as before: one that leaves in the middle ends its forward (RED: nobody hears it), and one that has only said its last word (curl, and
//      any program that ends its writing side behind a request) has its whole answer
//   ③ A REFUSED FORWARD SAYS WHY: the machine's reason stands in the words of the mount that failed, behind the program's own, which tell
//      only that the connection ended; and once in the hub's journal, by the machine's id and a code of a closed set, never a word of the reason's text;
//      once a machine, served port and code (RED: another folder of that machine has it said again), again after one that stood; RED: nobody is told
//   (How much the bridge holds for a caller that rests: test-browser-slow-reader ③, «a mounted folder».)
// The real deviceFolderMount; the machine's end, the mount program and the wait's listing are stand-ins of this process. Bounded on what happened.
// Run: node scripts/test-mount-bridge.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const net = require('node:net');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 15000, LOOK_MS = 400;   // LOOK_MS: how long a red is looked at
const until = async (fn, ms = WAIT_MS) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(5); } };
const T = scratchDir('mount-bridge'), mounts = [];
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });

const REL = 'src/device-mount.js', src = fs.readFileSync(path.join(REPO, REL), 'utf8'), MUT = mutantCopies('mount-bridge', REPO);
/** the module with one line of its cure taken out (or as it was), or null where that line does not stand (said, and red) */
const copyOf = (line, tag, to = '') => { const n = src.split(line).length - 1; if (n !== 1) { ok(false, `NOT APPLIED (${n} places): the copy «${tag}»`); return null; } return MUT.load(REL, src.replace(line, () => to), tag); };
const NOW = require(path.join(REPO, REL));

// every connection the bridge took, as the hub holds it (a caller's leaving is waited for, never guessed)
const taken = [], make = net.createServer;
net.createServer = (...a) => { const s = make.apply(net, a); s.on('connection', (c) => taken.push(c)); return s; };

// ── the stand-ins ──
const PIECE = Buffer.alloc(65536, 'x'), ALL = 8 * 1024 * 1024;
/** the machine: a forward is made when the suite says so; asked for anything it answers ALL bytes, a piece a turn, until it is closed */
const machine = (port = 7) => {
  const m = { asked: 0, sent: 0, closed: 0, waits: [], unserved: 0 };
  const handle = () => {
    let flows = false; const h = { onData: null, onClose: null };
    const flow = () => { if (h.over) return; if (m.sent >= ALL) { h.over = true; h.onClose?.(); return; } m.sent += PIECE.length; h.onData?.(PIECE); setImmediate(flow); };
    h.write = (b) => { m.asked += b.length; if (!flows) { flows = true; flow(); } return true; };
    h.close = () => { h.over = true; m.closed++; };
    return h;
  };
  m.device = { serveFolder: async () => ({ port }), unserveFolder: async () => { m.unserved++; }, tcpForward: () => new Promise((res, rej) => m.waits.push({ stand: () => res(handle()), refuse: rej })) };
  return m;
};
const STAYS = path.join(T, 'stays'), DIES = path.join(T, 'dies'), JS = path.join(T, 'dies.cjs');
fs.writeFileSync(STAYS, '#!/bin/sh\nexec /bin/sleep 30\n', { mode: 0o755 });
// …one that lists the folder at the hub's port, as the real one does first, says in its own words what came of it, and ends
fs.writeFileSync(JS, `const net = require('node:net'), fs = require('node:fs'), mp = process.argv[4];
const end = (w) => process.stderr.write('list the folder: ' + w + '\\n', () => { fs.writeFileSync(mp + '.part', String(process.pid)); fs.renameSync(mp + '.part', mp + '.died'); process.exit(3); });
const s = net.connect(Number(new URL(process.env.RCLONE_CONFIG_VSDEV_URL).port), '127.0.0.1', () => s.write('PROPFIND / HTTP/1.1\\r\\nHost: 127.0.0.1\\r\\n\\r\\n'));
s.once('error', (e) => end(e.code)); s.once('end', () => end('EOF'));\n`);
fs.writeFileSync(DIES, `#!/bin/sh\nexec '${process.execPath}' '${JS}' "$@"\n`, { mode: 0o755 });
const lives = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const pidIn = (f) => { try { return Number(fs.readFileSync(f, 'utf8')); } catch { return 0; } };
// the wait for a mount asks for a listing: of a program that dies it answers when this process has taken its end
require('../src/server/child-starter.js').setChildStarter({ run: async (_cmd, [mp] = []) => { if (/mp-dies/.test(String(mp))) { const pid = await until(() => pidIn(`${mp}.died`)); await until(() => !lives(pid)); await sleep(20); } return { started: true, code: 0 }; } });
let seq = 0;
const mount = async (mod, m, { bin = STAYS, id = 'dev-1', log = () => { } } = {}) => {
  const mountpoint = path.join(T, `mp-${bin === DIES ? 'dies' : 'stays'}-${++seq}`);
  const h = await mod.deviceFolderMount({ device: m.device, machineId: id, remotePath: '/made-up', mountpoint, rcloneBin: bin, preCleaned: true, canRelease: () => false, log }); mounts.push(h);
  return h;
};
/** a caller of the bridge with its request out, and the hub's end of its line; its forward is asked and does not stand yet */
const caller = async (h, m, more) => {
  const n = taken.length, w = m.waits.length, c = { n: 0, ended: false, sock: net.connect(h.bridgePort, '127.0.0.1') };
  c.sock.on('error', () => { }); c.sock.on('data', (d) => { c.n += d.length; more?.(c); }); c.sock.on('close', () => { c.ended = true; });
  c.sock.write('GET /big.bin HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n'); await until(() => taken.length > n && m.waits.length > w && taken[n].bytesRead > 0);
  return Object.assign(c, { hub: taken[n], forward: m.waits[w] });
};

try {
  console.log('① A CALLER THAT HAS LEFT BEFORE ITS FORWARD STANDS');
  {
    const gone = async (mod) => { const m = machine(), c = await caller(await mount(mod, m), m); c.sock.resetAndDestroy(); const heard = !!(await until(() => c.hub.destroyed)); c.forward.stand(); await until(() => m.closed || m.sent >= ALL); await sleep(20); return { heard, asked: m.asked, sent: m.sent, closed: m.closed }; };
    const g = await gone(NOW);
    ok(g.heard && g.asked === 0 && g.sent === 0 && g.closed === 1, `nothing is asked of the machine for it: ${g.sent} bytes fetched, and the forward is closed`, g);
    const red = copyOf('if (left) { over(); return; }', 'fetches-on'), r = red && await gone(red);
    if (r) ok(r.heard && r.asked > 0 && r.sent === ALL && r.closed === 0, `RED: ${r.sent} bytes are fetched for nobody, and the forward is closed by nobody`, r);
    const m = machine(), c = await caller(await mount(NOW, m), m); c.sock.destroy(); await until(() => c.hub.readableEnded || c.hub.destroyed); const order = c.hub.readableEnded && !c.hub.destroyed; c.forward.stand(); await until(() => m.closed || m.sent >= ALL);
    ok(order && m.asked > 0 && m.closed === 1 && m.sent < ALL, `one that closed in good order by then looks like one that reads on: it is asked for, and let go once a write finds nobody (${m.sent} of ${ALL} had come)`, { order, asked: m.asked, sent: m.sent, closed: m.closed });
  }

  console.log('② AS BEFORE');
  {
    const middle = async (mod) => { const m = machine(), c = await caller(await mount(mod, m), m, (x) => { if (x.n > 0) x.sock.resetAndDestroy(); }); c.forward.stand(); await until(() => m.closed || m.sent >= ALL); return { closed: m.closed, sent: m.sent }; };
    const g = await middle(NOW);
    ok(g.closed === 1 && g.sent < ALL, `a caller that leaves in the middle ends its forward (${g.sent} of ${ALL} bytes had come)`, g);
    const red = copyOf("sock.once('close', () => { left = true; over(); });", 'unheard'), r = red && await middle(red);
    if (r) ok(r.closed === 0 && r.sent === ALL, 'RED: nobody hears it', r);
    const m = machine(), c = await caller(await mount(NOW, m), m); c.sock.end(); await until(() => c.hub.readableEnded); c.forward.stand(); await until(() => c.ended);
    ok(c.n === ALL && m.closed === 1, 'one that ended its writing side behind its request, before the forward stood, has its whole answer', { n: c.n, closed: m.closed });
  }

  console.log('③ A REFUSED FORWARD SAYS WHY');
  {
    const WHY = 'the machine made-up.example is not dialed in', refusal = () => Object.assign(new Error(WHY), { code: 'link-gone' });
    const fails = async (mod, id, log, err = refusal()) => { const m = machine(), t = mount(mod, m, { bin: DIES, id, log: (l) => log.push(String(l)) }).then(() => null, (e) => e); await until(() => m.waits.length); for (const w of m.waits) w.refuse(err); return { e: await t, unserved: m.unserved }; };
    const said = (log) => log.filter((l) => /refused/.test(l)), log = [], log2 = [];
    const a = await fails(NOW, 'dev-7', log), text = String(a.e?.message || '');
    ok(a.e?.code === 'webdav_mount_exited' && text.includes('list the folder: ') && text.includes(WHY) && a.unserved === 1, 'the mount\'s own failure words: the program\'s, that its connection ended, and the reason behind them', text);
    ok(said(log).length === 1 && /\bdev-7\b/.test(said(log)[0]) && /link-gone/.test(said(log)[0]) && !log.some((l) => l.includes('made-up.example')), 'the hub\'s journal: one line, the machine\'s id and the reason\'s code, not its text', log);
    await Promise.all([fails(NOW, 'dev-7', log), fails(NOW, 'dev-8', log2)]); const still = said(log).length;
    ok(still === 1 && said(log2).length === 1, 'the same reason of the same machine and served port is not said again at the next try; another machine\'s is', { still, log2 });
    const m = machine(), up = await mount(NOW, m, { id: 'dev-7' }), c = await caller(up, m); c.forward.stand(); await until(() => c.ended); await fails(NOW, 'dev-7', log);
    ok(said(log).length === 2, 'once a forward to it has stood, the next refusal is said', log);
    const bare = []; const b = await fails(NOW, 'dev-9', bare, new Error('connect ECONNREFUSED 192.0.2.7:7'));
    ok(said(bare).length === 1 && /\(ECONNREFUSED\)/.test(said(bare)[0]) && !bare.some((l) => l.includes('192.0.2.7')) && String(b.e?.message).includes('192.0.2.7'), 'an agent\'s failed connect says no code of its own: the one it begins with is the journal\'s, the rest is the person\'s', bare);
    // a reason whose text, or whose code, holds a name: neither is the journal's
    const NAMED = () => [new Error('the machine EDGE is asleep'), Object.assign(new Error('not now'), { code: 'EDGE' })], names = async (mod, id) => { const l = [], words = await Promise.all(NAMED().map(async (e, i) => String((await fails(mod, `${id}-${i}`, l, e)).e?.message).includes(e.message))); return { l: said(l), words: words.every(Boolean) }; };
    const was = copyOf("|| 'no code';", 'text-word', "|| (/\\bE[A-Z]{3,}\\b/.exec(String((e && e.message) || '')) || ['no code'])[0];"), [g1, r1] = await Promise.all([names(NOW, 'dev-10'), was && names(was, 'dev-10')]);
    ok(g1.l.length === 2 && g1.l.every((l) => /\(no code\)/.test(l) && !/EDGE/.test(l)) && g1.words, 'any other reason: «no code», and no word of it; its text is the person\'s', g1);
    if (r1) ok(r1.l.some((l) => /EDGE/.test(l)), 'RED (the first capital word of its text): a name is in the journal', r1.l);
    // two folders of one machine, one refused again and again while the other is read
    const two = async (mod, id) => {
      const l = [], a = machine(8), z = machine(9), log = (x) => l.push(String(x)), [ha, hz] = await Promise.all([a, z].map((x) => mount(mod, x, { id, log })));
      const no = async (code) => { const c = await caller(ha, a); c.forward.refuse(Object.assign(new Error('no'), { code })); await until(() => c.ended); return said(l).length; };
      const first = await no('link-lost'), c = await caller(hz, z); c.forward.stand(); await until(() => c.ended); return [first, await no('link-lost'), await no('request-timeout'), await no('link-lost')];
    };
    const g2 = await two(NOW, 'dev-11'), one = copyOf(" ${port}`;", 'by-machine', '`;'), r2 = one && await two(one, 'dev-11');
    ok(g2.join() === '1,1,2,2', 'two folders of one machine: the refused one is said once a code, though the other is read between', g2);
    if (r2) ok(r2.join() === '1,2,3,3', 'RED (once a machine): it is said again', r2);
    const red = copyOf('refusedBy(e);', 'mute'), logR = [], r = red && await fails(red, 'dev-7', logR), textR = String(r?.e?.message || '');
    if (r) ok(textR.includes('list the folder: ') && !textR.includes(WHY) && said(logR).length === 0, 'RED: the program\'s own words alone, and nobody is told why', { textR, logR });
  }
} catch (e) {
  ok(false, `the suite threw: ${String((e && e.stack) || e).slice(0, 1200)}`);
} finally {
  net.createServer = make;
  await Promise.all(mounts.map((h) => h.teardown().catch(() => { })));
  await sleep(600);   // the teardown ends its program 300 ms, its bridge 500 ms after it
}
report();
