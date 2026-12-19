#!/usr/bin/env node
// test-accounts-store-writer's H1, MOVED TO THE HEAVY TIER (主开发 r13940, lane lg-store-writes): THE KILL IS REAL — a child process
// (scripts/fixtures/accounts-relogin-kill.cjs) runs the relogin's resolve over this suite's stand-in writer thread HELD and is
// SIGKILLed at the move into the hold; this process then starts FRESH over the same data, as the hub's next start would, and reads
// whether the row asks. RED CONTROL: a copy with the question's save off the loop (line 832 as taken) — the same kill leaves a row
// that does not ask. A child process is no in-process work: the fast row's law (in-process under ten seconds) made it this twin's.
// Everything below is test-accounts-store-writer.mjs's own text for H1 and the prelude it reads, but this head and the child's start:
// spawnSync with its own timeout became spawn with the handle this suite holds, ended by that handle (scripts/lib/ends-by-identity.mjs
// endChild) only if it outlives 30 s — the kill law: never a number. The fast file pins that this one holds H1, and keeps a text twin
// of H1's assertion (§T there).
// Run: node scripts/test-accounts-store-writer-kill.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));

const { ok, report } = checker();
const ROOT = scratch('sw-accounts-kill');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() { }, warn() { }, error() { } };
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const lives = [];
const mkW = (o = {}) => { const W = SW.create({ log: quiet, workerPath: SAND.path, durableMs: 1500, ...o }); lives.push(W); return W; };
let dn = 0;
const dirOf = (n) => { const d = path.join(ROOT, `${n}-${++dn}`); fs.mkdirSync(d, { recursive: true }); return d; };
const MUT = mutantCopies('sw-accounts-kill', REPO);

console.log('H1 the relogin\'s question (r2734, on the 2.369.418 train; 主开发 r4048) — a KILL between its save and its move, then a fresh start');
{
  const ASRC3 = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  // H1: THE KILL IS REAL — a child process (scripts/fixtures/accounts-relogin-kill.cjs) runs the resolve over this suite's stand-in
  // writer thread HELD and is SIGKILLed at the move into the hold; this process then starts FRESH over the same data, as the hub's
  // next start would, and reads whether the row asks
  const KILL = path.join(REPO, 'scripts/fixtures/accounts-relogin-kill.cjs');
  /** the child, started with the handle this suite holds: its own end (the SIGKILL it places), or — past 30 s — ended by that handle */
  const runChild = (args) => new Promise((resolve) => {
    const ch = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    ch.stdout.setEncoding('utf8'); ch.stderr.setEncoding('utf8');
    ch.stdout.on('data', (d) => { stdout += d; }); ch.stderr.on('data', (d) => { stderr += d; });
    const tm = setTimeout(() => { endChild(ch, 'SIGKILL'); }, 30000);
    ch.on('close', (status, signal) => { clearTimeout(tm); resolve({ status, signal, stdout, stderr }); });
  });
  const killRun = async (modPath) => {
    const d = dirOf('h1'), W = mkW(), am = hush(() => new AccountManager({ dataDir: d, storeWriter: W }));
    const sid = hush(() => am.createSubscription({ name: 'Member' })).id; await am.persisted();
    SAND.hold('accounts.json', 300);   // the child's writer thread is this suite's stand-in: its write waits 300 ms
    let r = null;
    try { r = await runChild([KILL, modPath, d, SAND.path, sid]); } finally { SAND.unhold('accounts.json'); }
    const fresh = hush(() => new AccountManager({ dataDir: d, storeWriter: mkW() })), row = fresh.get(sid) || {};
    return { signal: r && r.signal, out: String((r && r.stdout) || '').trim().slice(0, 160), err: String((r && r.stderr) || '').trim().slice(-240), asks: !!row.reloginAsk, resolve: row.reloginAsk ? hush(() => fresh.reloginResolve(sid)).outcome : null };
  };
  const h1 = await killRun(path.join(REPO, 'src/accounts.js'));
  ok(h1.signal === 'SIGKILL' && h1.asks === true && h1.resolve === 'ask', 'H1 a KILL between the question\'s save and the move into the hold: the fresh start reads a row that ASKS (its question can be answered)', h1);
  const offLoop = MUT.write('src/accounts.js', anchored(ASRC3, "try { this._save({ now: true, why: 'the question about the new sign-in' }); }", 'try { this._save(); }', 'ask off the loop'), 'ask-off-loop');
  const h1x = await killRun(offLoop);
  ok(h1x.signal === 'SIGKILL' && h1x.asks === false, 'RED CONTROL (the question\'s save off the loop, line 832 as taken): the same kill leaves a fresh start whose row does NOT ask while the sign-in was going into the hold — red', h1x);
}

for (const W of lives) { try { W.stop(); } catch { } }
report();
