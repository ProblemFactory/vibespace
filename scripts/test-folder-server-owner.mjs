#!/usr/bin/env node
// test-folder-server-owner — 主开发 r15982 (1) (lane bl-tests-chrome): A FOLDER SERVER WHOSE HUB IS GONE IS CLOSED.
//   A mount's folder is served by the device agent on a port of its machine's loopback. That server stood until somebody let it go or the
//   agent ended: a hub that restarts asks a new one for each of its mounts and knows nothing of the old, and a mount torn down because its
//   machine's link dropped cannot say so over that link. Now a served folder is held by the links that use it; with none left it waits as
//   long as a reverse listener does, then the agent closes it.
//   ① a REAL agent (the built bundle, the hub's own DeviceManager on its socket): a hub that restarts serves its folder anew; the old
//      server answers during the wait and is closed after it, the new one stands. The clock is an EVENT: the agent's copy asks a file of
//      this suite whether the wait is over, and a reverse listener of the same link says that the agent's look was made
//   ② a mount goes on by its old port over the hub's next link: a server that link opened a connection to stands, one nobody asked again is
//      closed; RED: a copy in which a connection holds nothing. When that link has left too, the one it used is closed
//   ③ two hubs on one server: the one that leaves takes nothing from the one that stays, though that one asks nothing; RED: a copy in which
//      any link that leaves lets go. When both have left it is closed
//   ④ THE WAIT ITSELF: a copy whose ten minutes are one second closes it no sooner than that, and by itself
//   ⑤ THE HUB'S STEPS BEHIND THE SERVE (the real deviceFolderMount): the bridge's port, the mount's own folder, the program's start: one that
//      fails lets the folder and its bridge go; RED: copies of the module, one a step
//   ⑥ A LINK THAT HAS DIED AND IS STILL READ: the agent's heartbeat gave it up, its socket stands, and what the hub had sent comes after: it
//      holds neither the folder nor a reverse listener; RED: a copy without the look at such links holds both for good
//   No leg covers a machine or a hub that sleeps, a clock that jumps, or a stuck release before the program's start (the one caller has released by then).
// Every wait is bounded on what happened. The daemons are this suite's own, ended by their identity.
// Run: node scripts/test-folder-server-owner.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 20000;
const until = async (fn, ms = WAIT_MS, step = 20) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const T = scratchDir('folder-owner');
const kids = [], managers = [];
const endAll = () => {
  for (const m of managers) m.leave();
  for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } }
  try { endDaemonsAndWait(T); } catch { }
};
process.on('exit', () => { endAll(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(128 + os.constants.signals[sig]));

// ── the agent as it is built, in copies whose wait this suite can end, and their reds ──
const VERSION = require('../package.json').version;
const bundle = await agentdBundle({ version: VERSION, outfile: path.join(T, 'agentd.js') });
const bsrc = fs.readFileSync(bundle, 'utf8');
const edits = [];   // every edit of every copy stands at exactly the places it names
const copyOf = (name, ...rows) => rows.reduce((src, [what, from, to, places = 1]) => {
  const n = src.split(from).length - 1; edits.push({ is: n === places, say: `${name}/${what} ${n === places ? 'applied' : `NOT APPLIED (${n} places)`}` });
  return n ? src.replaceAll(from, () => to) : src;
}, bsrc);
const LOOK = ['the look each 50 ms', /(?<=reaped stale reverse listener on (?:[^;]*;){1,2}[^;]*\}, )(?:60000|6e4)(?=\);)/g, '50'];
const OVER = (f) => ['the wait ends when a file stands', /now - (?:L\.disownedAt|s\.aloneAt) < REVERSE_REAP_MS/g, `!require("fs").existsSync(${JSON.stringify(f)})`, 2];
const HOLDS = ['a connection holds nothing', 'if (host === "127.0.0.1") holdFolder(port, mux);', ''];
const DIES = (f) => [['a heartbeat each 50 ms', /PING_INTERVAL = (?:10000|1e4);/g, 'PING_INTERVAL = 50;'], ['a link is given up when a file stands', /\+\+this\._missedPongs > PING_DEAD_MISSES/g, `require("fs").existsSync(${JSON.stringify(f)}) && (require("fs").writeFileSync(${JSON.stringify(`${f}.died`)}, ""), true)`]];
const DEAD = [['a dead link holds a folder', /for \(const mux of \[\.\.\.s\.links\]\)\s*if \(mux\._dead\)\s*leaveFolder\(s, mux, now\);/g, ''], ['…and a listener', /if \(L\.owner && L\.owner\._dead\) \{\s*L\.owner = null;\s*L\.disownedAt = now;\s*\}/g, '']];
const LEAVES = ['any link that leaves lets go', 's.links.delete(mux) && !s.links.size', 's.links.delete(mux)'];
const overOf = (name) => path.join(T, `${name}.over`);
const copies = {
  held: copyOf('held', LOOK, OVER(overOf('held'))),
  holdsNothing: copyOf('holdsNothing', LOOK, OVER(overOf('holdsNothing')), HOLDS),
  anyLeaves: copyOf('anyLeaves', LOOK, OVER(overOf('anyLeaves')), LEAVES),
  dies: copyOf('dies', LOOK, OVER(overOf('dies')), ...DIES(path.join(T, 'dies.dead'))),
  deadHolds: copyOf('deadHolds', LOOK, OVER(overOf('deadHolds')), ...DIES(path.join(T, 'deadHolds.dead')), ...DEAD),
  soon: copyOf('soon', LOOK, ['ten minutes are one second', /REVERSE_REAP_MS = 10 \* 60 \* (?:1000|1e3);/g, 'REVERSE_REAP_MS = 1000;']),
};
ok(edits.every((e) => e.is), `(the base: ${Object.keys(copies).length} copies of the built agent ${VERSION}: ${edits.map((e) => e.say).join(', ')})`);

const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });
const install = (name) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), copies[name]); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  return { name, root, state, token, over: overOf(name) };
};
const { DeviceManager } = require('../src/agentd/client.js');
const hubLog = [];
let hubs = 0;
/** one hub's manager of the agent: `drop` ends its link (its next ask dials again), `leave` ends the manager with it (a hub that stops) */
const hubOn = async (d) => {
  const at = await until(() => { try { const p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  if (!at) throw new Error(`the agent ${d.name} opened no socket in ${WAIT_MS / 1000} s`);
  const dataDir = path.join(T, 'hub', String(++hubs)); fs.mkdirSync(dataDir, { recursive: true });
  let sock = null, dials = 0;
  const dm = new DeviceManager({ dataDir, bundlePath: bundle, version: VERSION, log: (...a) => hubLog.push(a.join(' ')), onAct: () => { }, transport: { kind: 'stream', hostToken: d.token, getStream: () => { dials++; sock = net.connect(at); return sock; } } });
  const hub = { dm, dials: () => dials, drop: async () => { try { sock.destroy(); } catch { } await until(() => !dm._conn); }, leave: () => { try { dm.stop(); } catch { } try { sock.destroy(); } catch { } } };
  managers.push(hub); await dm.connect();
  return hub;
};

const share = path.join(T, 'share'); fs.mkdirSync(share, { recursive: true });
const CONTENT = 'a file of the shared folder\n';
fs.writeFileSync(path.join(share, 'hello.txt'), CONTENT);
const serve = async (hub, secret = crypto.randomBytes(32).toString('base64url')) => ({ port: (await hub.dm.serveFolder(share, { by: 'system:test', ...(secret ? { secret } : {}) })).port, secret });
/** a request from this machine's loopback, the hub's links left out of it → 'whole', a status, 'closed' (nobody listens there) or how it failed */
const knock = ({ port, secret = null }) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, path: '/hello.txt', headers: secret ? { Authorization: `Bearer ${secret}` } : {}, agent: false, timeout: WAIT_MS }, (res) => {
    let body = ''; res.on('data', (b) => { body += b; }); res.on('error', () => resolve('cut')); res.on('end', () => resolve(res.statusCode === 200 && body === CONTENT ? 'whole' : res.statusCode));
  });
  req.on('timeout', () => req.destroy()); req.on('error', (e) => resolve(e.code === 'ECONNREFUSED' ? 'closed' : String(e.code || e))); req.end();
});
/** the same file, asked by the hub through its link, as a mount's bridge asks */
const ask = async (hub, { port, secret = null }) => {
  const f = await hub.dm.tcpForward(port); let got = '', closed = false;
  f.onData = (b) => { got += b.toString('latin1'); }; f.onClose = () => { closed = true; };
  f.write(Buffer.from(`GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1\r\n${secret ? `Authorization: Bearer ${secret}\r\n` : ''}Connection: close\r\n\r\n`));
  await until(() => closed); try { f.close(); } catch { }
  return got.startsWith('HTTP/1.1 200 ') && got.endsWith(CONTENT) ? 'whole' : got.slice(0, 40);
};
const closed = (f, ms) => until(async () => (await knock(f)) === 'closed', ms);
/** a few looks of the agent more: what still stands after them was not let go */
const looksOn = async (d, hub) => { const l = await hub.dm.reverseForward({ port: 0, connectLocal: () => { throw new Error('nobody'); } }); hub.leave(); return closed(l); };
const wait = { over: (d) => fs.writeFileSync(d.over, ''), on: (d) => fs.rmSync(d.over, { force: true }) };

try {
  const [dH, dN, dA, dS, dD, dDR] = ['held', 'holdsNothing', 'anyLeaves', 'soon', 'dies', 'deadHolds'].map(install);

  console.log('① A HUB THAT RESTARTS — a real agent');
  {
    const h1 = await hubOn(dH), old = await serve(h1), older = await serve(h1, null);
    const lis = await h1.dm.reverseForward({ port: 0, connectLocal: () => { throw new Error('nobody'); } });
    h1.leave();
    const h2 = await hubOn(dH), now = await serve(h2);
    ok(old.port !== now.port && (await ask(h2, now)) === 'whole', 'the hub is back and serves the folder anew, at a port of its own', { old: old.port, now: now.port });
    const during = [await knock(old), await knock(older)];
    ok(during.every((x) => x === 'whole'), 'while the wait lasts the old servers answer (a link that dropped is back in seconds)', during);
    wait.over(dH);
    ok(await closed(lis), '(the wait is over: the agent closed the reverse listener of that link, as it always did)');
    const after = [await closed(old), await closed(older)];
    ok(after.every(Boolean), 'the old servers are closed: the one with a secret, and the one an older hub asked with none', [await knock(old), await knock(older)]);
    ok((await knock(now)) === 'whole' && (await ask(h2, now)) === 'whole', 'the new one stands: its link does', await knock(now));
    wait.on(dH); h2.leave();
  }

  console.log('② THE HUB\'S NEXT LINK — a mount goes on by its old port');
  for (const [d, red] of [[dH, false], [dN, true]]) {
    const hub = await hubOn(d), used = await serve(hub), unused = await serve(hub), dials = hub.dials();
    await hub.drop();
    const first = await ask(hub, used);
    ok(first === 'whole' && hub.dials() === dials + 1, `${red ? '(RED\'s own base) ' : ''}the link dropped; the next one asks by the port it knew and has the file whole`, { first, dials: hub.dials() - dials });
    wait.over(d);
    ok(await closed(unused), `${red ? '(RED\'s own base) ' : ''}the wait is over: the server nobody asked again is closed`, await knock(unused));
    const looked = await looksOn(d, await hubOn(d)), then = await knock(used);
    ok(looked && (red ? then === 'closed' : then === 'whole' && (await ask(hub, used)) === 'whole'), red ? 'RED: a copy in which a connection holds nothing closes the one the mount stands on' : 'the one that link uses stands', { looked, then });
    hub.leave(); if (!red) ok(await closed(used), 'and when that link has left too, it is closed', await knock(used));
    wait.on(d);
  }

  console.log('③ TWO HUBS ON ONE SERVER');
  for (const [d, red] of [[dH, false], [dA, true]]) {
    const a = await hubOn(d), b = await hubOn(d), of = await serve(a), own = await serve(b);
    const both = await ask(b, of);
    b.leave(); wait.over(d);
    ok(both === 'whole' && await closed(own), `${red ? '(RED\'s own base) ' : ''}the second hub read the first one's folder and left: its own server is closed`, { both, own: await knock(own) });
    const looked = await looksOn(d, await hubOn(d)), then = await knock(of);
    ok(looked && then === (red ? 'closed' : 'whole'), red ? 'RED: a copy in which any link that leaves lets go closes the folder of the hub that stayed' : 'the first one\'s stands, its link quiet the whole time', { looked, then });
    a.leave(); if (!red) ok(await closed(of), 'and when the first one has left too, it is closed', await knock(of));
    wait.on(d);
  }

  console.log('④ THE WAIT ITSELF');
  {
    const hub = await hubOn(dS), f = await serve(hub), at = Date.now();
    hub.leave();
    const gone = await closed(f), ms = Date.now() - at;
    ok(gone && ms >= 1000, 'a copy whose ten minutes are one second closes it by itself, and no sooner', { gone, ms });
  }

  console.log('⑤ THE HUB\'S STEPS BEHIND THE SERVE — the real mount module, a device that writes down what it is asked');
  {
    const DM_REL = 'src/device-mount.js', DM_SRC = fs.readFileSync(path.join(REPO, DM_REL), 'utf8'), MUT = mutantCopies('folder-owner', REPO);
    const file = path.join(T, 'a-file'); fs.writeFileSync(file, '');
    const NET = require('node:net'), createServer = NET.createServer;
    const run = async (mod, { deaf = false, bin = path.join(T, 'never-started') } = {}) => {
      const let_go = [], servers = [];
      NET.createServer = (...a) => { const s = createServer(...a); servers.push(s); if (deaf) s.listen = () => { setImmediate(() => s.emit('error', Object.assign(new Error('no place for a listener'), { code: 'EMFILE' }))); return s; }; return s; };
      const device = { serveFolder: async () => ({ port: 4, fenced: true }), unserveFolder: async (p) => { let_go.push(p); }, tcpForward: async () => { throw new Error('nobody'); } };
      let why = null;
      try { await mod.deviceFolderMount({ device, machineId: 'm-one', remotePath: '/x', mountpoint: path.join(deaf || bin.startsWith(file) ? T : file, 'mnt'), rcloneBin: bin, preCleaned: true, log: (l) => hubLog.push(String(l)) }); } catch (e) { why = String(e && e.code); } finally { NET.createServer = createServer; }
      await until(() => let_go.length && servers.every((s) => !s.listening), mod === DMOUNT ? WAIT_MS : 200);   // a yes is waited for; a red copy's no is read after the short one
      const r = { why, let_go, bridges: servers.length, listening: servers.filter((s) => s.listening).length };
      for (const s of servers) { try { s.close(); } catch { } }
      return r;
    };
    const DMOUNT = require(path.join(REPO, DM_REL));
    const STEPS = [
      ['the mount\'s own folder cannot be made', {}, 'ENOTDIR', 'await orLetGo(fs.promises.mkdir(mountpoint, { recursive: true }));', 'await fs.promises.mkdir(mountpoint, { recursive: true });'],
      ['the bridge gets no port', { deaf: true }, 'EMFILE', 'const bridgePort = await orLetGo(new Promise(', 'const bridgePort = await ((p) => p)(new Promise('],
      ['the mount program cannot be started at all', { bin: path.join(file, 'program') }, 'ENOTDIR', 'catch (e) { await orLetGo(Promise.reject(e)); }', 'catch (e) { throw e; }'],
    ];
    for (const [i, [what, o, code, from, to]] of STEPS.entries()) {
      const r = await run(DMOUNT, o);
      ok(r.why === code && r.let_go.join() === '4' && r.bridges === 1 && r.listening === 0, `${what}: the failure is said, the device is asked to let the folder go, once, and no bridge is left`, r);
      if (DM_SRC.split(from).length !== 2) ok(false, `ANCHOR: the one step «${what}»`, DM_SRC.split(from).length - 1);
      else { const b = await run(MUT.load(DM_REL, DM_SRC.replace(from, () => to), `step-${i}`), o); ok(b.why === code && b.let_go.length === 0, 'RED: a copy without it leaves the folder served', b); }
    }
  }

  console.log('⑥ A LINK THAT HAS DIED AND IS STILL READ');
  for (const [d, red] of [[dD, false], [dDR, true]]) {
    const hub = await hubOn(d), f = await serve(hub), lis = await hub.dm.reverseForward({ port: 0, connectLocal: () => { throw new Error('nobody'); } }), mux = hub.dm._conn.mux;
    const dead = path.join(T, `${d.name}.dead`); let came = false; const mine = net.createServer((c) => { came = true; c.on('error', () => { }); }); await new Promise((r) => mine.listen(0, '127.0.0.1', r));
    fs.writeFileSync(dead, ''); const died = !!(await until(() => fs.existsSync(`${dead}.died`))); fs.rmSync(dead, { force: true });
    // what a hub sends before it has seen that end: a mount's connection, its listener asked again, and one to this suite, which says that the agent has read them
    mux.control({ op: 'tcp-listen', id: 'late-1', port: lis.port }); mux.control({ op: 'tcp-connect', id: 'late-2', port: f.port, chan: 901 }); mux.control({ op: 'tcp-connect', id: 'late-3', port: mine.address().port, chan: 903 });
    const read = !!(await until(() => came)); hub.leave(); mine.close();
    wait.over(d); const looked = await looksOn(d, await hubOn(d)), then = red ? [await knock(f), await knock(lis)] : [await closed(f), await closed(lis)];
    ok(died && read && looked && (red ? then[0] === 'whole' && then[1] !== 'closed' : then.every(Boolean)), red ? 'RED: without the look at such links the folder is served and the listener stands for good' : 'the agent gave the link up and read on: the wait over, the folder and the listener are closed', { died, read, looked, then });
    wait.on(d);
  }
} catch (e) {
  ok(false, `the suite threw: ${String((e && e.stack) || e).slice(0, 1200)}`);
}
report();
