'use strict';
/**
 * THE WATCH INSIDE A QUIET HUB (row B-e5ba, 主开发 r18763 / r18781): loaded before the hub's first line (`node -r`, scripts/test-quiet-hub.mjs), in its
 * main thread and in every thread it makes. It changes nothing of the hub's; it writes down, and it holds what the suite asks it to hold.
 *
 *   EVERY SYNCHRONOUS CALL OF THE MAIN THREAD on the hub's own data folder, while armed: the call, the hub's function that made it (the first of the hub's
 *     own frames that is no helper around a call), the file it asked, and WHAT STARTED IT: the repeating clock or the timer, by the line that made it, kept
 *     through every wait (an AsyncLocalStorage). A call through a descriptor is one of the file it stands for. Files of the install itself are told apart.
 *     Four more hold the thread without a call of fs: a program started in that folder or from it (the thread waits until it has gone there and begun), a
 *     program waited for, a module read from there, and Atomics.wait (the last write at an end). NOT SEEN: node-pty's own start of a terminal's program, the
 *     dial of a socket that lies there, a thread that is started without the hub's own arguments (the usage history's): its calls are not counted in ③.
 *   THE CLOCK, moved on from outside: the wall clock, the steady one and the process's own go on together, and every interval and every timer of fifteen
 *     longer than fifteen seconds whose time has come by then is run, each in a turn of its own. A shorter timer is the bound of a call that is out: it keeps
 *     real time while the folder answers. WHILE IT DOES NOT, every timer of a second and more goes with the clock: such a bound ends its asker's wait, never the
 *     call, and the asker may come again: that is what takes a thread more each time. (To the hub a jump looks like its thread held that long; it says so.)
 *   THE DRIVE GONE AWAY: a call beside the loop on that folder is taken and does not answer, as one of the hub's thirty-two threads would stand in it. Who
 *     asked is written down; in the hub's other threads too, for the threads that make such calls are the process's own, whoever asks.
 *     WITH `threads` a thread of the hub's that asks that folder a synchronous call stands in it as well, as it would there (the store writer's thread, the readers'):
 *     it hears no message while it stands, so a file beside the suite's door says that the folder is away.
 *   A NETWORK DRIVE (QUIET_HUB_DRIVE): the gate in front of a drive (src/server/drive-gate.js) reads in the table of mounts that the whole tree lies on one; nobody else does.
 *
 * Asked over a socket of the suite's, a line of JSON each way.
 */
const { isMainThread, BroadcastChannel } = require('worker_threads');
const fs = require('fs'), path = require('path'), net = require('net');
const DATA = process.env.QUIET_HUB_DATA, TREE = process.env.QUIET_HUB_TREE, DOOR = process.env.QUIET_HUB_DOOR;
const HELPERS = /\/src\/(?:server\/(?:loop-blame|sync-fs-witness)|run-reads|module-guard|read-exact|fd-close|timed-sync|kept-age)\.js$/;   // round a call, never its asker
const real = { readlinkSync: fs.readlinkSync, existsSync: fs.existsSync, readFileSync: fs.readFileSync, writeFileSync: fs.writeFileSync, rmSync: fs.rmSync, now: Date.now.bind(Date) }, FLAG = `${DOOR}.away`;

const pathOf = (a) => {
  if (typeof a === 'string') return path.resolve(a);
  if (Buffer.isBuffer(a)) return path.resolve(a.toString());
  if (a instanceof URL) return a.pathname;
  const fd = typeof a === 'number' ? a : a && typeof a === 'object' && typeof a.fd === 'number' ? a.fd : -1;
  if (fd < 0) return null;
  try { return real.readlinkSync(`/proc/self/fd/${fd}`).replace(/ \(deleted\)$/, ''); } catch { return null; }
};
const under = (p, dir) => !!p && (p === dir || p.startsWith(dir + '/'));
/** which argument names a file: both of a rename, the second of a symlink (its first is a link's text) */
const FILES = (name) => (/^(?:rename|link|copyFile|cp)/.test(name) ? [0, 1] : /^symlink/.test(name) ? [1] : [0]);
const filesOf = (name, args) => FILES(name).map((i) => pathOf(args[i])).filter(Boolean);

/** the hub's own frames of this moment, the nearest first → [{ file, fn, line }] */
function frames(most = 60) {
  const was = Error.stackTraceLimit; Error.stackTraceLimit = most; const s = new Error().stack; Error.stackTraceLimit = was;
  const out = [];
  for (const l of s.split('\n').slice(1)) {
    const m = /\(?((?:\/)[^():]+):(\d+):\d+\)?\s*$/.exec(l);
    if (!m || HELPERS.test(m[1]) || !(under(m[1], path.join(TREE, 'src')) || m[1] === path.join(TREE, 'server.js'))) continue;
    const f = /^\s*at\s+(?:async\s+)?(?:new\s+)?(.+?)\s+\(/.exec(l), fn = f ? f[1].replace(/ \[as [^\]]+\]$/, '').split('.').pop().replace(/^<anonymous>$/, '') : '';
    out.push({ file: path.relative(TREE, m[1]), fn: fn && fn !== '_onTimeout' && fn !== '_onImmediate' ? fn : '', line: Number(m[2]) });
  }
  return out;
}
/** its asker by name: the nearest frame's file, and the nearest function of that file that has a name */
const askerOf = (fr) => { const at = fr[0]; if (!at) return null; const named = fr.find((x) => x.file === at.file && x.fn); return { file: at.file, fn: named ? named.fn : '(its own body)', line: at.line }; };
const key = (a, name) => `${a.file} › ${a.fn} › ${name}`;
const chain = (fr) => fr.slice(0, 7).map((x) => `${x.file.split('/').pop()}:${x.line}${x.fn ? ' ' + x.fn : ''}`).join(' < ');

const bc = new BroadcastChannel('the quiet hub'); bc.unref();
const held = [];   // the calls that stand in the folder that is away: { key, files, by, go }
let away = false, gone1 = DATA, afar = [], stood = [];   // `afar`: the other threads' held calls, by name; `stood`: the calls such a thread stood in itself
const origins = isMainThread ? new (require('async_hooks').AsyncLocalStorage)() : null;
const origin = () => { const o = origins && origins.getStore(); return o ? o.words : 'an event'; };
function hold(name, args, go) {
  const fr = frames(), a = askerOf(fr) || { file: isMainThread ? 'node' : 'a thread of the hub', fn: '?', line: 0 }, row = { key: key(a, name), at: chain(fr), files: filesOf(name, args).map((p) => path.relative(DATA, p)), by: origin(), go };
  held.push(row); if (!isMainThread) bc.postMessage({ held: row.key, at: row.at, files: row.files });
}
const letGo = () => { for (const h of held.splice(0)) { try { h.go(); } catch { /* its asker is gone */ } } };
const gone = (name, args) => away && filesOf(name, args).some((p) => under(p, gone1));   // the data folder, or the whole install with it (its program and its page lie on one drive with it, as a rule)

// ── the calls beside the loop: held while the folder is away ──
const carry = (w, f) => { for (const k of Reflect.ownKeys(f)) if (!Object.prototype.hasOwnProperty.call(w, k)) Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(f, k)); return w; };
const promised = (name, f) => carry(function (...args) { return gone(name, args) ? new Promise((res, rej) => hold(name, args, () => f.apply(this, args).then(res, rej))) : f.apply(this, args); }, f);
for (const k of Object.keys(fs.promises)) if (typeof fs.promises[k] === 'function' && k !== 'watch') fs.promises[k] = promised(k, fs.promises[k]);
for (const k of Object.keys(fs)) {
  if (typeof fs[k] !== 'function' || !/^[a-z]/.test(k) || /Sync$|^(?:watch|unwatch|create)/.test(k) || k === 'promises' || typeof fs[k + 'Sync'] !== 'function') continue;
  const f = fs[k]; fs[k] = carry(function (...args) { return gone(k, args) ? void hold(k, args, () => f.apply(this, args)) : f.apply(this, args); }, f);
}
setImmediate(() => fs.promises.open(__filename, 'r').then((h) => {   // …and what is asked of an open file (behind the hub's first turn: the first call beside the loop fixes how many threads there are, and the hub's own first lines say how many)
  const P = Object.getPrototypeOf(h);
  for (const k of ['read', 'write', 'readv', 'writev', 'stat', 'sync', 'datasync', 'truncate', 'readFile', 'writeFile', 'appendFile', 'close']) if (typeof P[k] === 'function') {
    const f = P[k]; P[k] = function (...args) { return away && under(pathOf(this), gone1) ? new Promise((res, rej) => hold(`${k} of an open file`, [this], () => f.apply(this, args).then(res, rej))) : f.apply(this, args); };
  }
  return h.close();
}).catch(() => { }));
bc.onmessage = (e) => {
  const m = e.data || {};
  if (isMainThread) { if (m.stood) stood.push({ key: m.stood, files: m.files }); if (m.held) afar.push({ key: m.held, at: m.at, files: m.files, by: 'a thread of the hub' }); return; }
  if ('away' in m) { away = m.away; gone1 = m.whole ? TREE : DATA; if (!away) letGo(); }
};

if (!isMainThread) {   // ── a thread of the hub's stands in the folder that is away ──
  const cell = new Int32Array(new SharedArrayBuffer(4)), nap = Atomics.wait;
  const stand = (name, args) => {
    let whole; try { if (!real.existsSync(FLAG)) return; whole = real.readFileSync(FLAG, 'utf8') === 'whole'; } catch { return; }
    const files = filesOf(name, args).filter((p) => under(p, whole ? TREE : DATA)); if (!files.length) return;
    bc.postMessage({ stood: key(askerOf(frames()) || { file: 'a thread of the hub', fn: '?' }, name), files: files.map((p) => path.relative(DATA, p)) });
    while (real.existsSync(FLAG)) nap(cell, 0, 0, 40);
  };
  for (const k of Object.keys(fs)) { if (typeof fs[k] !== 'function' || !/^[a-z]\w*Sync$/.test(k)) continue; const f = fs[k], over = (g) => carry(function (...args) { stand(k, args); return g.apply(this, args); }, g); fs[k] = over(f); if (typeof f.native === 'function') fs[k].native = over(f.native); }
}

if (isMainThread && process.env.QUIET_HUB_DRIVE) {
  const read = fs.readFileSync; fs.readFileSync = carry(function (p, ...a) { const t = read.call(this, p, ...a); if (p !== '/proc/self/mountinfo') return t; const by = askerOf(frames()); return by && by.file === 'src/server/drive-gate.js' ? `${t}9999 1 0:9999 / ${TREE} rw,relatime - nfs4 made:/up rw\n` : t; }, read);
}
if (isMainThread) {
  // ── the calls on the loop, written down ──
  const calls = new Map(), own = new Map();
  let armed = false, depth = 0;
  const note = (name, args, files = filesOf(name, args)) => {
    const data = files.find((p) => under(p, DATA)), inst = data ? null : files.find((p) => under(p, TREE));
    if (!data && !inst) return;
    const fr = frames(), a = askerOf(fr) || { file: 'node', fn: '?', line: 0 }, k = key(a, name), M = data ? calls : own;
    const c = M.get(k) || { key: k, n: 0, line: a.line, files: [], by: [], at: chain(fr) }; M.set(k, c); c.n++;
    const f = path.relative(data ? DATA : TREE, data || inst), by = origin();
    if (c.files.length < 4 && !c.files.includes(f)) c.files.push(f);
    if (c.by.length < 24 && !c.by.includes(by)) c.by.push(by);
  };
  /** `f`, and before it a note of the files that `of` names in its arguments: a call inside a call is the outer one's */
  const noted = (name, f, of) => carry(function (...args) { if (armed && depth === 0) { depth++; try { note(name, args, of ? of.call(this, args) : undefined); } finally { depth--; } } depth++; try { return f.apply(this, args); } finally { depth--; } }, f);
  for (const k of Object.keys(fs)) {
    if (typeof fs[k] !== 'function' || !(/^[a-z]\w*Sync$/.test(k) || k === 'watch')) continue;
    const f = fs[k], w = noted(k, f); if (typeof f.native === 'function') w.native = noted(k, f.native); fs[k] = w;
  }
  const cp = require('child_process'), M = require('module'), abs = (l) => l.flat().filter((x) => typeof x === 'string' && x.startsWith('/')).map((x) => path.resolve(x));
  cp.ChildProcess.prototype.spawn = noted('the start of a program', cp.ChildProcess.prototype.spawn, ([o]) => abs([o && o.cwd, o && o.file]));
  for (const k of ['execSync', 'execFileSync', 'spawnSync']) cp[k] = noted(k, cp[k], (args) => abs(args.map((a) => (a && typeof a === 'object' && !Array.isArray(a) ? a.cwd : a))));
  const load = M.prototype.load; M.prototype.load = function (f) { if (armed && depth === 0 && under(f, DATA)) note('require', [], [f]); return load.call(this, f); };   // (what its body asks is its own)
  Atomics.wait = noted('Atomics.wait', Atomics.wait, () => [DATA]);

  // ── the clock ──
  let off = 0;
  const RD = Date, now = () => real.now() + off;
  globalThis.Date = new Proxy(RD, { construct: (T, a, nt) => Reflect.construct(T, a.length ? a : [now()], nt === globalThis.Date ? T : nt), apply: () => new RD(now()).toString(), get: (T, k, r) => (k === 'now' ? now : Reflect.get(T, k, r === globalThis.Date ? T : r)) });
  const perf = performance.now.bind(performance); Object.defineProperty(performance, 'now', { value: () => perf() + off, configurable: true, writable: true });
  const hr = process.hrtime.bind(process), big = process.hrtime.bigint.bind(process.hrtime);
  process.hrtime = Object.assign((since) => { const t = hr(), ms = t[0] * 1e3 + off, at = [Math.floor(ms / 1e3), t[1] + Math.round((ms % 1e3) * 1e6)]; if (at[1] >= 1e9) { at[0]++; at[1] -= 1e9; } if (!since) return at; let s = at[0] - since[0], n = at[1] - since[1]; if (n < 0) { s--; n += 1e9; } return [s, n]; }, { bigint: () => big() + BigInt(Math.round(off * 1e6)) });
  const LONG = 15e3, SHORT = 1e3, clocks = new Map(), known = new WeakMap(), set = { setInterval, setTimeout }, clear = { clearInterval, clearTimeout };   // `known`: a timer's row, also when its run is already asked
  const words = (kind, ms) => { const a = askerOf(frames(14)); return `${kind} of ${ms >= 1000 ? ms / 1000 + ' s' : ms + ' ms'}, ${a ? `${a.file}:${a.line}` : 'node'}`; };
  const put = (name, make) => { const f = carry(make, set[name]); globalThis[name] = f; require('timers')[name] = f; };
  put('setInterval', function (cb, ms, ...args) {
    const every = Math.max(1, Number(ms) || 1), o = { words: words('a clock', every) }, rec = { every, next: now() + every, words: o.words, ran: 0 };
    rec.run = () => { rec.next = now() + every; rec.ran++; origins.run(o, () => cb.call(h, ...args)); };
    const h = set.setInterval(() => rec.run(), ms); clocks.set(h, rec); known.set(h, rec); return h;
  });
  put('setTimeout', function (cb, ms, ...args) {
    const wait = Math.max(1, Number(ms) || 1), up = origins.getStore(), o = up || { words: words('a timer', wait) };
    let h = null; const run = () => { clocks.delete(h); return origins.run(o, () => cb.call(h, ...args)); };
    h = set.setTimeout(run, ms); if (wait < SHORT) return h;
    const rec = { once: true, short: wait <= LONG, next: now() + wait, words: o.words, run }, again = h.refresh; clocks.set(h, rec); known.set(h, rec);
    h.refresh = function () { if (!rec.dead) { rec.next = now() + wait; clocks.set(h, rec); } return again.call(h); }; return h;
  });
  for (const name of ['clearInterval', 'clearTimeout']) { const f = (h) => { const rec = h && typeof h === 'object' ? known.get(h) : null; if (rec) rec.dead = true; clocks.delete(h); return clear[name](h); }; globalThis[name] = f; require('timers')[name] = f; }
  /** the time goes on by `ms`; whatever has come due runs, a turn each → how many */
  const jump = (ms) => { off += ms; const due = [...clocks].filter(([, r]) => r.next <= now() && (away || !r.short)); for (const [h, r] of due) { if (r.once) { clocks.delete(h); clear.clearTimeout(h); } setImmediate(() => { if (!r.dead) r.run(); }); } return due.length; };

  // ── the suite's door ──
  const answer = (m) => {
    if (m.do === 'arm') { armed = !!m.on; if (m.fresh) { calls.clear(); own.clear(); for (const r of clocks.values()) { r.ran = 0; r.stood = true; } } return { armed }; }
    if (m.do === 'jump') return { ran: jump(Number(m.ms) || 0) };
    if (m.do === 'away') { away = !!m.on; gone1 = m.whole ? TREE : DATA; bc.postMessage({ away, whole: !!m.whole }); if (away) { afar = []; stood = []; if (m.threads) real.writeFileSync(FLAG, m.whole ? 'whole' : 'data'); } else { real.rmSync(FLAG, { force: true }); letGo(); } return { away }; }
    if (m.do === 'read') return { calls: [...calls.values()], own: [...own.values()], held: [...held.map(({ go, ...h }) => h), ...afar], stood, clocks: [...clocks.values()].filter((r) => !r.once).map(({ words: w, ran, stood }) => ({ words: w, ran, stood: !!stood })) };
    return { error: 'no such ask' };
  };
  const srv = net.createServer((c) => { let b = ''; c.unref(); c.on('error', () => { }); c.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let r; try { r = answer(JSON.parse(l)); } catch (e) { r = { error: String((e && e.stack) || e).slice(0, 600) }; } c.write(JSON.stringify(r) + '\n'); } }); });
  srv.on('error', (e) => { console.error(`[quiet-hub] its door did not open: ${e.message}`); }); try { fs.unlinkSync(DOOR); } catch { /* none was left */ } srv.listen(DOOR); srv.unref();   // (a hub started a second time in one root finds the first one's name)
}
