#!/usr/bin/env node
// B-1279 (主开发 r10356 (D) / r10391 (1)): THE HAND-RUN BROWSER MEASURES START THEIR DRIVER THROUGH THE ONE SCRUB — read with a STAND-IN
// driver, never the real one. Each measure script (measure-browser-windows, measure-dialog-hold, measure-hidden-window-cpu; r10391's
// measure-held-enable, measure-navigation-loop, measure-shared-profile-freeze) runs here with a
// stand-in `agent-browser` first on its PATH and a PLANTED CALLER's env (its own home, display, X authority, session bus, Wayland display,
// runtime and temp folders), to its FIRST PRINTED READING (or its SKIP for a tool this machine lacks — after the driver's version ask);
// then it is ended (SIGTERM: its own end removes its root). The stand-in records every env it was handed: none holds the caller's home,
// display, X authority, session bus, Wayland display, runtime or temp folder, nor a VibeSpace session's token or API; each holds a temp
// folder of the measure's own (under the
// root it prints) and the run's own socket folder (VIBESPACE_BROWSER_SOCKET_BASE, record 3461's law). Its RED: the same reading over a
// planted call that carries the caller's home and display.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { ownRoot } from './lib/measure-end.mjs';   // 主开发 r10665: the law for a measure's end

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 900)}`); } };

const S = scratch('measure-scrub'); fs.mkdirSync(S, { recursive: true });
const BIN = path.join(S, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const CALLS = path.join(S, 'calls.jsonl');
// the stand-in: every call recorded (its argv and the env it was handed), a version for --version, an empty success for anything else
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nconst fs = require('fs');\nfs.appendFileSync(${JSON.stringify(CALLS)}, JSON.stringify({ argv: process.argv.slice(2), env: process.env }) + '\\n');\nif (process.argv[2] === '--version') { console.log('0.0.0-standin'); process.exit(0); }\nconsole.log(JSON.stringify({ success: true, data: {} }));\n`, { mode: 0o755 });
// THE PLANTED CALLER: a person's own session, every name of it pointing at folders of this run (nothing real is reached)
const CH = path.join(S, 'caller-home'), CX = path.join(S, 'caller-xdg'), CT = path.join(S, 'caller-tmp');
for (const d of [CH, CX, CT]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const CALLER = { PATH: `${BIN}:${process.env.PATH || ''}`, HOME: CH, DISPLAY: ':91', WAYLAND_DISPLAY: 'wayland-91', XAUTHORITY: path.join(S, 'caller-xauth'), DBUS_SESSION_BUS_ADDRESS: `unix:path=${path.join(S, 'caller-bus')}`, XDG_RUNTIME_DIR: CX, TMPDIR: CT, LANG: 'C.UTF-8', VIBESPACE_SESSION_TOKEN: 'vsst_planted_caller', VIBESPACE_API: 'http://127.0.0.1:9' };
const SESSION_NAMES = ['DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'DBUS_SESSION_BUS_ADDRESS', 'VIBESPACE_SESSION_TOKEN', 'VIBESPACE_API'];
const under = (v, d) => { const s = String(v == null ? '' : v); return !!d && (s === d || s.startsWith(d + '/')); };

/** one call's env, judged: → the faults (none = the law holds) */
const faultsOf = (env, root) => [
  ...SESSION_NAMES.filter((k) => k in env).map((k) => `the caller's ${k} reached it`),
  env.HOME === CALLER.HOME && 'the caller\'s HOME reached it',
  env.XDG_RUNTIME_DIR === CALLER.XDG_RUNTIME_DIR && 'the caller\'s XDG_RUNTIME_DIR reached it',
  !(env.TMPDIR && under(env.TMPDIR, root)) && `its TMPDIR ${env.TMPDIR || '(none)'} is not under the measure's own root ${root || '(unread)'}`,
  !env.VIBESPACE_BROWSER_SOCKET_BASE && 'no socket folder of the run\'s own (VIBESPACE_BROWSER_SOCKET_BASE)',
].filter(Boolean);

/** one measure script to its first printed reading (or its SKIP), then ended → { line, root, code, calls } */
const runTo = (file, extra = {}) => new Promise((resolve) => {
  try { fs.rmSync(CALLS, { force: true }); } catch { }
  const c = spawn(process.execPath, [path.join(REPO, 'scripts', file)], { env: { ...CALLER, ...extra }, cwd: S, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', line = null, ended = false;
  const finish = () => { if (ended) return; ended = true; clearTimeout(wall); try { c.kill('SIGTERM'); } catch { } };
  c.stdout.on('data', (d) => { out += d; const m = /^(agent-browser .*|driver .*|SKIP: .*)$/m.exec(out); if (m && !line) { line = m[1]; finish(); } });
  c.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
  const wall = setTimeout(finish, 60000);
  c.on('exit', (code, sig) => {
    clearTimeout(wall);
    let calls = []; try { calls = fs.readFileSync(CALLS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { }
    const root = (/; root ([^\s;]+)/.exec(line || '') || [])[1] || null;
    const said = (err.match(/\[[^\]]+\] ITS ROOT STILL STANDS[^\n]*/) || [])[0] || null;   // r10665: the measure's own word, by name
    resolve({ line, root, code: code ?? sig, calls, said, err: err.trim().split('\n').slice(-3).join(' | ') });
  });
});

const MEASURES = [
  ['measure-browser-windows.mjs', 'a window per holder: two lease sessions on one profile browser — the daemons they run, where each tab lands, frames per window state', { MODE: 'headless' }],
  ['measure-dialog-hold.mjs', 'a dialog held: a lease session drives a page whose alert and beforeunload dialogs hold the browser — what the CLI says and when', {}],
  ['measure-hidden-window-cpu.mjs', 'the hidden window\'s cost: the CPU of a headed Chrome on the CLI\'s own invisible Xvfb, by switch set', { SECS: '2' }],
  // 主开发 r10391 (1): three more (measure-anchor-grace and measure-input-receipts launch a REAL Chrome of their own before any driver call: not run here)
  ['measure-held-enable.mjs', 'a fresh watch\'s Page.enable on a loaded browser: how long it takes (the held-not-hung road)', {}],
  ['measure-navigation-loop.mjs', 'a tab that never settles: a page that sends the browser back and forth — what each verb does meanwhile', {}],
  ['measure-shared-profile-freeze.mjs', 'a shared profile\'s freeze: one named profile held by three conversations, a fourth on its own — which calls time out, and when', {}],
];
for (const [file, what, extra] of MEASURES) {
  console.log(`\n${file} — ${what}`);
  const r = await runTo(file, extra);
  const ver = r.calls.find((x) => x.argv[0] === '--version');
  ok(!!r.line && !!ver, `${file} runs under the scrub to its FIRST PRINTED READING with the stand-in driver: «${String(r.line || '(none)').slice(0, 140)}» — after the driver's version ask`, { line: r.line, code: r.code, err: r.err, calls: r.calls.length });
  const bad = r.calls.map((x) => ({ argv: x.argv.slice(0, 3).join(' '), faults: faultsOf(x.env, r.root || (ver && ver.env.TMPDIR && path.dirname(ver.env.TMPDIR))) })).filter((x) => x.faults.length);
  ok(r.calls.length > 0 && bad.length === 0, `${file}: every one of the ${r.calls.length} driver call(s) it made holds nothing of the caller's home, display, X authority, session bus, VibeSpace session, runtime or temp folder, and carries a temp folder of its own and the run's own socket folder`, bad.slice(0, 3));
  ok(!r.root || !fs.existsSync(r.root), `${file}: its own end removed its root (${r.root || 'no root printed'})`, { root: r.root, said: r.said });   // r10665: a cross carries the measure's own line
}

// 主开发 r10665 — THE CONTROL BY PLACEMENT for the law of a measure's end: a stand-in measure (the six's shape: a root of its own, a
// first printed line, ended by SIGTERM) that starts ONE WRITER of its own under its root — a child whose argv, cwd and env never name
// the root (it reads the root on its stdin, so no rooted end finds it) and which writes under the root once its parent is gone (its
// stdin's END: the stand-in holds that pipe's other end, so the end comes only with the stand-in's death); it holds the stand-in's
// stdout, so this reader waits for that pipe's close (the writer gone too) before it looks. TODAY's end (the
// rooted ends, then a silent removal) leaves the root standing; the CURED end (measureEnd: its writer stopped first, by its handle)
// removes it and says nothing. Placed, never loaded: the write comes after the removal by construction.
const CTL_WALL_MS = 30000;
const CTL_WRITER = path.join(S, 'ctl-writer.cjs'), CTL_MEASURE = path.join(S, 'ctl-measure.mjs');
fs.writeFileSync(CTL_WRITER, [
  "const fs = require('fs'), path = require('path');",
  "let root = '';",
  "process.stdin.on('data', (d) => { root += d; });",
  "process.stdin.on('end', () => { try { if (root.trim()) { fs.mkdirSync(root.trim(), { recursive: true }); fs.writeFileSync(path.join(root.trim(), 'a-late-write'), 'x'); } } catch { } process.exit(0); });",
  `setTimeout(() => process.exit(0), ${CTL_WALL_MS});`,
].join('\n'));
fs.writeFileSync(CTL_MEASURE, [
  "import fs from 'node:fs'; import { spawn } from 'node:child_process';",
  `import { scratch, endRootedProcesses } from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'scratch.mjs')).href)};`,
  `import { measureEnd } from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'measure-end.mjs')).href)};`,
  `import { endChild } from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href)};`,
  "const ROOT = scratch('mendctl'); fs.mkdirSync(ROOT, { recursive: true });",
  `const w = spawn(process.execPath, [${JSON.stringify(CTL_WRITER)}], { cwd: '/', stdio: ['pipe', 'inherit', 'ignore'], env: { PATH: process.env.PATH || '' } });`,
  "w.stdin.write(ROOT + '\\n');   // the pipe stays open: its end is the stand-in's death",
  "const end = process.argv[2] === 'cured' ? measureEnd(ROOT, { name: 'the control', started: { stops: [['its planted writer', () => endChild(w, 'SIGKILL')]] } }) : () => { try { endRootedProcesses(ROOT); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };",
  "process.on('SIGTERM', () => { end(); process.exit(130); });",
  "console.log('a stand-in measure; root ' + ROOT);",
  "setInterval(() => { }, 1000);",
].join('\n'));
const ctlRun = (mode) => new Promise((resolve) => {
  const c = spawn(process.execPath, [CTL_MEASURE, mode], { cwd: S, env: { PATH: process.env.PATH || '', HOME: CH, LANG: 'C.UTF-8' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', root = null, sent = false;
  const wall = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, CTL_WALL_MS);
  c.stdout.on('data', (d) => { out += d; const m = /; root (\S+)/.exec(out); if (m && !sent) { sent = true; root = m[1]; try { c.kill('SIGTERM'); } catch { } } });
  c.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
  c.on('close', () => {
    clearTimeout(wall);
    const stands = !!root && fs.existsSync(root);
    if (root && ownRoot(root)) { try { fs.rmSync(root, { recursive: true, force: true }); } catch { } }   // what the control left: the run's own root, removed here
    resolve({ root, stands, said: (err.match(/\[[^\]]+\] ITS ROOT STILL STANDS[^\n]*/) || [])[0] || null });
  });
});
{
  console.log('\nthe end of a measure (主开发 r10665): a writer of its own under its root, placed between its print and its end');
  const co = await ctlRun('old'), cc = await ctlRun('cured');
  ok(!!co.root && co.stands === true && !!cc.root && cc.stands === false && !cc.said,
    `r10665 CONTROL: TODAY's end (the rooted ends, then a silent removal) leaves the root standing (${co.root || 'no root'}: ${co.stands ? 'STANDS' : 'gone'}); the CURED end (its writer stopped first, by its handle) removes it (${cc.root || 'no root'}: ${cc.stands ? 'STANDS' : 'gone'}) and says nothing`, { co, cc });
}

// THE RED: the same judgement over a planted call that carries the caller's home and display (and no folder of the run's own)
const planted = faultsOf({ ...CALLER }, path.join(S, 'a-root'));
ok(planted.includes('the caller\'s HOME reached it') && planted.includes('the caller\'s DISPLAY reached it') && planted.some((f) => /is not under the measure's own root/.test(f)) && planted.some((f) => /socket folder/.test(f)), 'RED: a call that carries the caller\'s home, display and temp folder, and no socket folder of the run\'s own, is judged faulty on each', planted);

try { fs.rmSync(S, { recursive: true, force: true }); } catch { }
if (fail) { console.log(`\n${fail} FAILED (${pass} passed)`); process.exit(1); }
console.log(`\nALL PASS (${pass})`);
process.exit(0);
