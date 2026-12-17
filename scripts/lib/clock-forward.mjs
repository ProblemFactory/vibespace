// THE CLOCK-FORWARD PRELOAD (主开发 r13456 / r13461, lane bl-ci) — the written-days class's finder. A suite that WRITES a time (a day,
// a clock number, a date built by hand, a file time set to one) and hands it to a product road that compares it with the REAL clock
// (an age bound, a time still to come) reads one verdict today and another the day the clock crosses. Taken by node's --import with
// its span in its own URL —   node --import file:///<tree>/scripts/lib/clock-forward.mjs?ms=<n> scripts/<suite>.mjs
// — it moves what this process reads of NOW forward by the span, so each written time meets the product's comparisons as if the
// span had passed, while every time the run itself takes moves with it (the run's world stays one world):
//  - Date.now(), new Date() with no argument and Date() called as a function read NOW + span; Date.parse, Date.UTC and new Date(<a
//    time>) are the times they are (a written time stays written).
//  - a file's times as this process READS them (fs stat / lstat / fstat, sync, callback and promise forms, a file handle's stat; their
//    atime, mtime, ctime, birthtime, in ms, ns and as dates) read + span; a time this process SETS (utimes / lutimes / futimes, every
//    form) is set − span: a file the run writes reads back as written NOW, and a file time a suite writes reads back as written.
//  - every node child the process starts carries the preload: child_process spawn / spawnSync / execFile / execFileSync of node (this
//    node's execPath, or a program named node) get --import of this same URL first in their argv, and fork's execArgv the same — by
//    ARGV, because the suites' scratch re-home drops NODE_OPTIONS on purpose (src/home-verdict.js: «free text that can preload code»).
//    No carry under the `shell` option (the address holds «?», a shell's glob character). EACH WRAPPER KEEPS every own property and
//    symbol of what it wraps (主开发 r13492 M2): node's promisify form among them — a promisified execFile answers {stdout, stderr},
//    moved or not (dropping it made a bare string of every program's answer: false rows at any span).
// WHAT IT CANNOT MOVE (a reading with it says so; r13492's list completed): another program's clock (sqlite's now, git, tar, a shell's
// date, a vendor stand-in); a page's clock in Chrome (moved only by the page's own emulation); a node child started through a shell
// (exec, the `shell` option, a `sh -c` line), by its own first line, or through another program (dtach, setsid, timeout, env, a pty);
// a worker thread's own Date; Intl.DateTimeFormat's format() with no date (it reads the intrinsic clock); performance.timeOrigin;
// node's own HTTP Date header; a watched file's stats (fs.watchFile); process and system uptime; a certificate's validity; the remote
// half of a sharded heavy run; timers (a wait is a wait) and the monotonic clocks. FALSE ROWS: a time stamped by ANOTHER program (git,
// a database, a vendor stand-in) is the REAL now, so a product compare against the moved now reads it as already span-old — a flip
// is read with that in mind. And a run that moved a clock writes no verdict and no record of any tier (scripts/ci.mjs clockMoved).
// NEVER AT A GATE: no gate passes it. A reading with it is the integrator's, at a pick of the train, on the kit's second machine —
// the fast tier read at +15 days and at +400 days against its normal reading, a suite that flips named with its leg (the flips reader
// is scripts/clock-forward-flips.mjs). Its roads and their REDs: scripts/test-clock-forward.mjs.
import fs from 'node:fs';
import cp from 'node:child_process';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';
import { promisify } from 'node:util';

const HERE = new URL(import.meta.url);
const SPAN_TEXT = HERE.searchParams.get('ms');
const SPAN = Number(SPAN_TEXT);
if (!/^[1-9]\d{0,12}$/.test(String(SPAN_TEXT)) || !Number.isSafeInteger(SPAN)) {
  throw new Error(`clock-forward: its span is «?ms=<a whole number of milliseconds above 0>» in its own URL — read «${SPAN_TEXT}»`);
}
const SELF = HERE.href;   // the URL a child is handed, span and all

if (!globalThis.__vsClockForward) {
  globalThis.__vsClockForward = Object.freeze({ span: SPAN, url: SELF });
  const RealDate = Date;
  const movedNow = () => RealDate.now() + SPAN;

  // ── NOW ──
  function MovedDate(...a) {
    if (!new.target) return new RealDate(movedNow()).toString();   // Date() as a function: the string of NOW
    return Reflect.construct(RealDate, a.length ? a : [movedNow()], new.target);
  }
  Object.setPrototypeOf(MovedDate, RealDate);
  MovedDate.prototype = RealDate.prototype;
  Object.defineProperties(MovedDate, {
    now: { value: movedNow, writable: true, configurable: true },
    name: { value: 'Date' },
    length: { value: 7 },
  });
  Object.defineProperty(RealDate.prototype, 'constructor', { value: MovedDate, writable: true, configurable: true });
  globalThis.Date = MovedDate;

  // r13492 M2: a wrapper keeps every own property and symbol of what it wraps (its name and length, node's promisify form — that
  // form itself wrapped by `asCustom`, so a promisified start keeps its answer's shape AND its carry)
  const keepOwn = (wrapper, real, asCustom = null) => {
    // node defines its promisify form NON-configurable: copied first, it could not be redefined below (the gate read «Cannot redefine
    // property»), so where a wrapped form follows, the copy skips it
    for (const k of Reflect.ownKeys(real)) { if (k === 'prototype' || (asCustom && k === promisify.custom)) continue; try { Object.defineProperty(wrapper, k, Object.getOwnPropertyDescriptor(real, k)); } catch { } }
    if (asCustom && typeof real[promisify.custom] === 'function') Object.defineProperty(wrapper, promisify.custom, { value: keepOwn(asCustom(real[promisify.custom]), real[promisify.custom]), writable: true, configurable: true });
    return wrapper;
  };

  // ── A FILE'S TIMES ──
  const NS = BigInt(SPAN) * 1000000n, MSB = BigInt(SPAN);
  const KEYS = ['atime', 'mtime', 'ctime', 'birthtime'];
  const moveStats = (st) => {
    if (!st || typeof st !== 'object') return st;
    for (const k of KEYS) {
      const ms = st[k + 'Ms'];
      if (typeof ms === 'number') {
        const v = ms + SPAN;
        Object.defineProperty(st, k + 'Ms', { value: v, writable: true, enumerable: true, configurable: true });
        Object.defineProperty(st, k, { value: new RealDate(v), writable: true, enumerable: true, configurable: true });
      } else if (typeof ms === 'bigint') {
        const v = ms + MSB;
        Object.defineProperty(st, k + 'Ms', { value: v, writable: true, enumerable: true, configurable: true });
        if (typeof st[k + 'Ns'] === 'bigint') Object.defineProperty(st, k + 'Ns', { value: st[k + 'Ns'] + NS, writable: true, enumerable: true, configurable: true });
        Object.defineProperty(st, k, { value: new RealDate(Number(v)), writable: true, enumerable: true, configurable: true });
      }
    }
    return st;
  };
  const back = (t) => {   // a time this process sets: − span (a Date, a number of seconds, a numeric string)
    if (t instanceof RealDate) return new RealDate(t.getTime() - SPAN);
    if (typeof t === 'number') return t - SPAN / 1000;
    if (typeof t === 'string' && t.trim() !== '' && Number.isFinite(Number(t))) return Number(t) - SPAN / 1000;
    return t;
  };
  for (const name of ['statSync', 'lstatSync', 'fstatSync']) {
    const real = fs[name];
    fs[name] = keepOwn(function (...a) { return moveStats(real.apply(this, a)); }, real);
  }
  for (const name of ['stat', 'lstat', 'fstat']) {
    const real = fs[name];
    fs[name] = keepOwn(function (...a) {
      const cb = typeof a[a.length - 1] === 'function' ? a.pop() : null;
      if (!cb) return real.apply(this, a);
      return real.call(this, ...a, (err, st) => cb(err, err ? st : moveStats(st)));
    }, real);
  }
  for (const name of ['stat', 'lstat']) {
    const real = fs.promises[name];
    fs.promises[name] = keepOwn(async function (...a) { return moveStats(await real.apply(this, a)); }, real);
  }
  for (const name of ['utimesSync', 'lutimesSync', 'futimesSync']) {
    const real = fs[name];
    fs[name] = keepOwn(function (p, at, mt) { return real.call(this, p, back(at), back(mt)); }, real);
  }
  for (const name of ['utimes', 'lutimes', 'futimes']) {
    const real = fs[name];
    fs[name] = keepOwn(function (p, at, mt, cb) { return real.call(this, p, back(at), back(mt), cb); }, real);
  }
  for (const name of ['utimes', 'lutimes']) {
    const real = fs.promises[name];
    fs.promises[name] = keepOwn(function (p, at, mt) { return real.call(this, p, back(at), back(mt)); }, real);
  }
  {   // a file handle (fs.promises.open): its stat and its utimes — its prototype read off a handle to this node's own binary
    const h = await fs.promises.open(process.execPath, 'r');
    const FH = Object.getPrototypeOf(h);
    await h.close();
    const realStat = FH.stat, realUtimes = FH.utimes;
    FH.stat = async function (...a) { return moveStats(await realStat.apply(this, a)); };
    FH.utimes = function (at, mt) { return realUtimes.call(this, back(at), back(mt)); };
  }

  // ── THE CARRY INTO NODE CHILDREN ──
  const isNode = (cmd) => typeof cmd === 'string' && (cmd === process.execPath || /^nodejs?$/.test(path.basename(cmd)));
  const carried = (args) => {
    const list = Array.isArray(args) ? args : [];
    return list.some((x, i) => (x === '--import' && list[i + 1] === SELF) || x === `--import=${SELF}`) ? list : ['--import', SELF, ...list];
  };
  const shellAsked = (xs) => xs.some((x) => x && typeof x === 'object' && !Array.isArray(x) && !!x.shell);   // r13492: no carry under a shell
  const carryCall = (real) => function (cmd, args, ...rest) {
    if (!isNode(cmd) || shellAsked(Array.isArray(args) ? rest : [args, ...rest])) return real.call(this, cmd, args, ...rest);
    if (Array.isArray(args)) return real.call(this, cmd, carried(args), ...rest);
    return real.call(this, cmd, carried([]), ...(args === undefined ? rest : [args, ...rest]));
  };
  for (const name of ['spawn', 'spawnSync', 'execFile', 'execFileSync']) {
    const real = cp[name];
    cp[name] = keepOwn(carryCall(real), real, carryCall);
  }
  {
    const real = cp.fork;
    cp.fork = keepOwn(function (mod, args, opts) {
      if (!Array.isArray(args) && args && typeof args === 'object') { opts = args; args = []; }
      const o = { ...(opts || {}) };
      o.execArgv = carried(o.execArgv || process.execArgv);
      return real.call(this, mod, args || [], o);
    }, real);
  }
  syncBuiltinESMExports();   // the named imports (import { spawn } from 'node:child_process', …) see the same functions
}
