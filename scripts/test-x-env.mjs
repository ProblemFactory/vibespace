#!/usr/bin/env node
// THE DISPLAY PROBE NEVER HOLDS THE HUB's LOOP (主开发 r7294 / r7303, lane hub-loop-stalls) — src/x-env.js over the hub's REAL
// starter (src/server/child-starter.js) with STAND-IN programs for xset and xauth (sh scripts in this suite's own scratch bin,
// each call appended to a log), a socket folder of its own (sockets this suite binds itself: dead ones left by a child it ends,
// live ones it listens on), its own home and sign-in folder. No real display; no fixed path under the temp folder.
//  ① many dead sockets and none alive: NO child is started; the loop is never held, COUNTED: no synchronous child starts and the loop
//     turns while the probe runs. RED by the same counts: the release's probe over the same folder, 80 synchronous children in one turn
//  ② displays that accept and never reply: the probe ends at its ONE deadline, no synchronous child while it waits; its journal line
//     names them and says no sign-in file's bytes. RED: a deadline per pair outlives the one deadline
//     (主开发 r15134: the loop's longest turn is PRINTED beside ① and ②, judged by nobody — on a shared runner it reads the machine)
//  ③ the first replying pair wins (the second display with the second sign-in file) and the merge runs as before: X_ENV holds the
//     stable ~/.Xauthority. RED: a probe that skips the merge
//  ④ a start before the first landing: X_ENV holds the inherited pair until then, ready() settles with the probed pair — or, with
//     a hung display, at the deadline with the fallback; src/ws-create.js's local start awaits it (an anchor). RED: a start
//     without the wait reads the inherited pair; a ws-create without its line is named
//  ⑤ two refreshes at once are ONE probe. RED: a refresh that starts its own
//  ⑥ NO CHILD FROM THE HUB, EVER: a starter on its old direct road is never asked — the fallback pair, said ONCE, the next refresh
//     tries again. RED: a probe that asks the starter on that road
//  ⑦ the named lines: files.js awaits the refresh; server.js's start line says «probing» before the landing; cli-env wires x-env
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only through what proves it its own
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const M = mutantCopies('x-env', REPO);
// every synchronous child this process starts, counted — the tap stands before the module is loaded, so a name it took from
// child_process at its load is the counted one too
const CP = require('child_process'), KIDS = { n: 0 };
for (const k of ['execFileSync', 'execSync', 'spawnSync']) { const real = CP[k]; CP[k] = function (...a) { KIDS.n++; return real.apply(this, a); }; }
const XE =require(path.join(REPO, 'src/x-env.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/x-env.js'), 'utf8');
const { createChildStarter } = require(path.join(REPO, 'src/server/child-starter.js'));
const quiet = { log() { }, warn() { }, error() { } };
const ROOT = scratch('x-env');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
const LOG = path.join(ROOT, 'calls.log');
const servers = [];
const S = createChildStarter({ log: quiet });   // the hub's own starter road, a starter of this suite's
function cleanup() { for (const s of servers) { try { s.close(); } catch { } } try { S.closePipe(); } catch { } fs.rmSync(ROOT, { recursive: true, force: true }); }
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const COOKIE = 'COOKIE-BYTES-NEVER-SAID';

/** a world: its socket folder, sign-in folder, home; the stand-ins answer the pairs in `reply` and sleep on the displays in `hang` */
let worldN = 0;
function world({ reply = [], hang = [] } = {}) {
  const w = path.join(ROOT, 'w' + (++worldN));
  const x = { dir: w, sock: path.join(w, 'x11'), auth: path.join(w, 'run'), home: path.join(w, 'home') };
  for (const d of [x.sock, x.auth, x.home]) fs.mkdirSync(d, { recursive: true });
  const pairs = reply.map(([d, a]) => `"${d}|${a}") exit 0 ;;`).join('\n  ');
  const hung = hang.length ? `case "$DISPLAY" in ${hang.map((d) => `"${d}"`).join('|')}) exec sleep 30 ;; esac` : '';
  fs.writeFileSync(path.join(BIN, `xset-${worldN}`), `#!/bin/sh\necho "xset $* D=$DISPLAY A=$XAUTHORITY" >> "${LOG}.${worldN}"\ncase "$DISPLAY|$XAUTHORITY" in\n  ${pairs || '"never|never") exit 0 ;;'}\nesac\n${hung}\nexit 1\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(BIN, `xauth-${worldN}`), `#!/bin/sh\necho "xauth $* A=$XAUTHORITY" >> "${LOG}.${worldN}"\nexit 0\n`, { mode: 0o755 });
  const n = worldN;
  x.calls = () => { try { return fs.readFileSync(`${LOG}.${n}`, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  x.tool = (name) => Promise.resolve(path.join(BIN, `${name}-${n}`));
  x.xset = path.join(BIN, `xset-${n}`);
  return x;
}
/** a socket that accepts and never replies (this suite listens on it) */
async function live(x, num) {
  const srv = net.createServer(() => { /* accepts; says nothing */ });
  await new Promise((r, j) => { srv.once('error', j); srv.listen(path.join(x.sock, 'X' + num), r); });
  servers.push(srv);
  return srv;
}
/** sockets nobody listens on: a child of this suite binds them and is ended by its own handle — the files stay, no listener */
async function dead(x, nums) {
  const c = spawn(process.execPath, ['-e', `const net = require('net'); let n = 0; const want = ${JSON.stringify(nums.map((k) => path.join(x.sock, 'X' + k)))}; for (const p of want) net.createServer().listen(p, () => { if (++n === want.length) process.stdout.write('ready\\n'); }); setInterval(() => { }, 1000);`], { stdio: ['ignore', 'pipe', 'ignore'] });
  await new Promise((resolve) => { c.stdout.on('data', (b) => { if (String(b).includes('ready')) resolve(); }); c.on('exit', resolve); });
  const gone = new Promise((r) => c.on('exit', r));
  endChild(c, 'SIGKILL');
  await gone;
}
/** WHAT `fn` DOES TO THE LOOP, COUNTED: `kids` — the synchronous children it started; `turned` — a turn queued before it ran before it
 *  ended (false: all of it was ONE turn). `max` — the longest gap between two ticks of 2 ms, PRINTED, judged by nobody */
async function loopOf(fn) {
  let last = performance.now(), max = 0, turned = false; const kids0 = KIDS.n;
  const iv = setInterval(() => { const t = performance.now(); max = Math.max(max, t - last); last = t; }, 2);
  setImmediate(() => { turned = true; });
  const out = await fn(), at = { kids: KIDS.n - kids0, turned };
  clearInterval(iv); max = Math.max(max, performance.now() - last);
  return { out, max, ...at };
}
const mk = (x, o = {}, Mod = XE) => Mod.createXEnv({ platform: 'linux', inherited: { DISPLAY: '', XAUTHORITY: '' }, socketDir: x.sock, authDirs: () => [x.auth], home: () => x.home, resolveTool: x.tool, starter: () => S, log: quiet, ...o });
/** THE RELEASE's SYNCHRONOUS PROBE (src/server/cli-env.js detectXDisplay at 2.369.428, its loop kept as the RED): xset q per display
 *  × candidate, each a synchronous child — the same folder, the same candidates, the same stand-in */
function releaseProbe(x, candidates) {
  const displays = [];
  for (const f of fs.readdirSync(x.sock)) if (/^X\d+$/.test(f)) displays.push(':' + f.slice(1));
  for (const d of displays) for (const xa of candidates) {
    try { CP.execFileSync(x.xset, ['q'], { env: { ...process.env, DISPLAY: d, ...(xa ? { XAUTHORITY: xa } : {}) }, timeout: 1500, stdio: 'ignore' }); return d; } catch { }
  }
  return null;
}

console.log('① many dead sockets and none alive: no child; the loop never held (against the release\'s synchronous probe)');
{
  const x = world();
  fs.writeFileSync(path.join(x.home, '.Xauthority'), COOKIE);   // two candidates: none, ~/.Xauthority
  await dead(x, Array.from({ length: 40 }, (_, i) => 100 + i));
  const socks = fs.readdirSync(x.sock).filter((f) => /^X\d+$/.test(f));
  const reqs0 = S.stats().requests;
  const a = await loopOf(() => mk(x).X_ENV.ready());
  const reqs = S.stats().requests - reqs0, calls = x.calls().length;
  ok(socks.length === 40 && calls === 0 && reqs === 0 && a.out.probed === false, `40 dead sockets, none alive: NO child started (the starter asked ${reqs} times, the stand-in called ${calls} times) — the inherited pair stands`, { socks: socks.length, calls, reqs, out: a.out });
  const rel = await loopOf(async () => releaseProbe(x, ['', path.join(x.home, '.Xauthority')]));
  const syncCalls = x.calls().length;
  ok(rel.out === null && syncCalls === 80 && rel.kids === 80 && !rel.turned, `RED (the release's synchronous probe over the same folder): ${syncCalls} children, ${rel.kids} of them synchronous, all in ONE turn (a turn queued before it ran in it: ${rel.turned})`, { rel, syncCalls });
  ok(a.kids === 0 && a.turned, `the probe never holds the loop, by the same counts: ${a.kids} synchronous children, and the loop turned while it ran (${a.turned}). Printed, judged by nobody: its longest turn ${a.max.toFixed(1)} ms, the release's one turn ${Math.round(rel.max)} ms`, { a: { kids: a.kids, turned: a.turned, max: a.max }, rel: rel.max });
  const NOTEST = anchored(SRC, '    const asked = displays.filter((d) => d === inh.DISPLAY || !socketOf(d, socketDir) || verdict.get(d));\n', '    const asked = displays;\n', 'the connect test');
  const before = x.calls().length;
  await mk(x, {}, M.load('src/x-env.js', NOTEST, 'no-connect-test')).X_ENV.ready();
  ok(x.calls().length - before > 0, `RED (a probe without its connect test): the dead sockets cost children again (${x.calls().length - before})`);
}

console.log('② displays that accept and never reply: ONE deadline, the loop never held');
{
  const x = world({ hang: [':201', ':202', ':203'] });
  for (const k of [201, 202, 203]) await live(x, k);
  fs.writeFileSync(path.join(x.home, '.Xauthority'), COOKIE);
  const lines = [], DL = 600;
  const o = { deadlineMs: DL, xsetMs: 500, log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) } };
  const t0 = performance.now(), reqs0 = S.stats().requests;
  const a = await loopOf(() => mk(x, o).X_ENV.ready());
  const took = performance.now() - t0, asked = S.stats().requests - reqs0;
  ok(a.out.probed === false && took < DL * 1.5 && took >= DL * 0.8, `three hung displays: the probe answers the fallback at its ONE deadline (${Math.round(took)} ms for a ${DL} ms deadline)`, { took, out: a.out });
  ok(asked >= 1 && a.kids === 0 && a.turned, `the loop is never held while it waits: the starter was asked (${asked}), ${a.kids} synchronous children (① holds the red of this count). Printed, judged by nobody: its longest turn ${a.max.toFixed(1)} ms of ${Math.round(took)} ms`, { asked, kids: a.kids, turned: a.turned, max: a.max });
  const said = lines.filter((l) => l.startsWith('[x-env] X display:'));
  ok(said.length === 1 && /— not reached within the probe's [\d.]+ s: :201/.test(said[0]) && !lines.some((l) => l.includes(COOKIE)), `ONE journal line names what it did not reach, and no sign-in file's bytes: «${said[0] || ''}»`, lines);
  const perHung = (xx) => xx.calls().filter((l) => l.startsWith('xset q D=:201') || l.startsWith('xset q D=:221')).length;
  ok(perHung(x) === 1, `A HUNG DISPLAY is asked ONCE in a probe: its other sign-in files are not tried (${perHung(x)} call on :201, two candidates)`, x.calls());
  const NOHUNG = anchored(SRC, '        if (r.timedOut) { ctx.notReached.push(d); break; }', '        if (r.timedOut) { ctx.notReached.push(d); }', 'the hung rule');
  const xh = world({ hang: [':221', ':222', ':223'] }); for (const k of [221, 222, 223]) await live(xh, k);
  fs.writeFileSync(path.join(xh.home, '.Xauthority'), COOKIE);
  const oh = { ...o, deadlineMs: DL * 3 };   // room for a second ask on the same display (the red's own premise, not a bound judged)
  await mk(xh, oh, M.load('src/x-env.js', NOHUNG, 'no-hung')).X_ENV.ready();
  ok(perHung(xh) > 1, `RED (no hung rule): the hung display is asked again with its other sign-in file (${perHung(xh)} calls)`, xh.calls());
  const per = anchored(anchored(SRC, 'const t0 = performance.now(), left = () => deadlineMs - (performance.now() - t0);', 'const t0 = performance.now(), left = () => xsetMs;', 'one deadline'), 'inflight = Promise.race([detect(ctx), cut])', 'inflight = detect(ctx)', 'the cut');
  const xr = world({ hang: [':211', ':212', ':213'] });
  for (const k of [211, 212, 213]) await live(xr, k);
  const t1 = performance.now(); await mk(xr, o, M.load('src/x-env.js', per, 'per-pair')).X_ENV.ready(); const tookR = performance.now() - t1;
  ok(tookR >= DL * 1.5, `RED (a deadline per pair, no one deadline): the probe outlives its deadline — ${Math.round(tookR)} ms for three hung displays`, { tookR });
}

console.log('③ the first replying pair wins; the merge as before');
{
  const x0 = { n: worldN + 1 };
  const homeAuth = (w) => path.join(w, 'home', '.Xauthority');
  const wdir = path.join(ROOT, 'w' + x0.n);
  const A = path.join(wdir, 'run', 'Xauthority-a');
  const x = world({ reply: [[':302', A], [':302', homeAuth(wdir)]] });
  fs.writeFileSync(A, COOKIE); fs.writeFileSync(homeAuth(wdir), COOKIE);
  for (const k of [301, 302]) await live(x, k);
  const X = mk(x).X_ENV; await X.ready();
  const calls = x.calls();
  const merge = calls.find((l) => l.startsWith('xauth merge'));
  ok(X.probed === true && X.DISPLAY === ':302' && X.XAUTHORITY === homeAuth(wdir), `the second display with the second sign-in file wins, then the stable file: ${X.DISPLAY} (${X.XAUTHORITY})`, { X, calls });
  ok(!!merge && merge === `xauth merge ${A} A=${homeAuth(wdir)}` && calls.indexOf(merge) === calls.length - 2 && calls[calls.length - 1] === `xset q D=:302 A=${homeAuth(wdir)}`, `the merge as before: «${merge}», then xset q on the stable file`, calls);
  ok(calls.filter((l) => l.includes('D=:301')).length === 3 && calls.indexOf(`xset q D=:302 A=${A}`) > calls.findIndex((l) => l.includes('D=:301')), 'the order kept: the first display with all three candidates, then the second (none first, then the sign-in file)', calls);
  const noMerge = anchored(SRC, 'return stabilize(found, left, ctx); }', 'return found; }', 'the merge');
  const xr = world({ reply: [[':312', path.join(ROOT, 'w' + (worldN + 1), 'run', 'Xauthority-a')]] });
  fs.writeFileSync(path.join(xr.auth, 'Xauthority-a'), COOKIE); fs.writeFileSync(homeAuth(xr.dir), COOKIE);
  for (const k of [311, 312]) await live(xr, k);
  const R = mk(xr, {}, M.load('src/x-env.js', noMerge, 'no-merge')).X_ENV; await R.ready();
  ok(R.XAUTHORITY !== homeAuth(xr.dir) && !xr.calls().some((l) => l.startsWith('xauth')), `RED (a probe that skips the merge): X_ENV keeps the rotating file (${R.XAUTHORITY})`, xr.calls());
}

console.log('④ a start before the first landing');
{
  const H4 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const x = world({ reply: [[':401', H4]] });
  fs.writeFileSync(H4, COOKIE);
  await live(x, 401);
  const X = mk(x).X_ENV;
  const before = { DISPLAY: X.DISPLAY, probed: X.probed, landed: X.landed() };
  ok(before.DISPLAY === '' && before.probed === false && before.landed === false, 'before the landing X_ENV holds the inherited pair (what a start without the wait would read; the ws-create anchor below is the red)', before);
  await X.ready();
  ok(X.probed === true && X.DISPLAY === ':401' && X.landed() === true && Object.keys(X).join() === 'DISPLAY,XAUTHORITY,probed' && JSON.stringify({ ...X }) === JSON.stringify({ DISPLAY: ':401', XAUTHORITY: H4, probed: true }), `a start that awaits ready() gets the probed pair (${X.DISPLAY}); ready and landed are not carried by a spread`, { ...X });
  const xh = world({ hang: [':411'] }); await live(xh, 411);
  const DL4 = 500;   // the probe's ONE deadline here (a seam), judged with a stated slack of half of it
  const t0 = performance.now(); const H = mk(xh, { deadlineMs: DL4, xsetMs: DL4 - 100 }).X_ENV; await H.ready(); const took = performance.now() - t0;
  ok(H.probed === false && took < DL4 * 1.5, `a hung display: ready() settles by the deadline (${Math.round(took)} ms) with the fallback`, { H: { ...H }, took });
  const WSC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const LINE = '          if (!data.hostId) await X_ENV?.ready?.();';
  const order = (t) => { const i = t.indexOf(LINE), j = t.indexOf('await spawnFor(null)[sessionMode]'), k = t.indexOf('`DISPLAY=${X_ENV?.DISPLAY'); return t.split(LINE).length === 2 && i > 0 && i < j && j < k; };
  ok(order(WSC), 'src/ws-create.js: the local start awaits the first probe ONCE, before its spawn ladder and before it writes DISPLAY / XAUTHORITY');
  ok(!order(WSC.split('\n').filter((l) => !l.startsWith(LINE)).join('\n')), 'RED (a ws-create without its line): the anchor names it');
}

console.log('⑤ two refreshes at once are one probe');
{
  const H5 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const x = world({ reply: [[':501', H5]] }); fs.writeFileSync(H5, COOKIE); await live(x, 501);
  const E = mk(x); await E.X_ENV.ready();
  const per = x.calls().length, p1 = E.refresh(), p2 = E.refresh();
  await Promise.all([p1, p2]);
  const n = x.calls().length - per;
  ok(per > 0 && p1 === p2 && n === per, `two refreshes at once: one promise, one probe (${n} children, as one probe asks ${per})`, x.calls());
  const two = anchored(SRC, '    if (inflight) return inflight;\n', '', 'one at a time');
  const E2 = mk(x, {}, M.load('src/x-env.js', two, 'two-probes')); await E2.X_ENV.ready();
  const m0 = x.calls().length; await Promise.all([E2.refresh(), E2.refresh()]);
  ok(x.calls().length - m0 === 2 * per, `RED (a refresh that starts its own): two probes, ${x.calls().length - m0} children`);
}

console.log('⑥ no child from the hub, ever: a starter on its old road is never asked');
{
  const H6 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const x = world({ reply: [[':601', H6]] }); fs.writeFileSync(H6, COOKIE); await live(x, 601);
  let runs = 0, road = 'direct';
  const fake = { run: async (...a) => { runs++; return S.run(...a); }, stats: () => ({ ...S.stats(), direct: road === 'direct' }) };
  const lines = [];
  const E = mk(x, { starter: () => fake, log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) } });
  await E.X_ENV.ready(); await E.refresh();
  const said = lines.filter((l) => /did not reach the hub's starter/.test(l));
  ok(runs === 0 && E.X_ENV.probed === false && said.length === 1, `the starter on its old road: never asked (${runs} runs), the inherited pair stands, said ONCE over two probes`, lines);
  road = 'own'; await E.refresh();
  ok(runs > 0 && E.X_ENV.probed === true && E.X_ENV.DISPLAY === ':601', 'the next refresh with the starter on its own road probes again: the pair is had', { runs, X: { ...E.X_ENV } });
  const asks = anchored(SRC, "    if (st && st.direct) return { ok: false, why: 'the starter is on its old road (a start from the hub)' };\n", '', 'the old road refused');
  let runsR = 0; const fakeR = { run: async (...a) => { runsR++; return S.run(...a); }, stats: () => ({ ...S.stats(), direct: true }) };
  const R = mk(x, { starter: () => fakeR }, M.load('src/x-env.js', asks, 'old-road')); await R.X_ENV.ready();
  ok(runsR > 0, `RED (a probe that asks the starter on its old road — a child started from the hub): ${runsR} run(s)`);
  ok(!/execFileSync|execSync|spawnSync|\bchild_process\b/.test(SRC), 'src/x-env.js holds no child of its own: no synchronous child, no child_process at all, in any spelling (the starter starts each)');
}

console.log('⑧ the round\'s cure (主开发 r7352): the inherited display asked as on the release; the lookup reached on the starter\'s road; one merge at a time; a rejected probe');
{
  // (1) an inherited display whose socket FILE is gone (its server answers on the abstract socket): asked directly, as the release did
  const H8 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const x = world({ reply: [[':701', H8]] }); fs.writeFileSync(H8, COOKIE);
  const X = mk(x, { inherited: { DISPLAY: ':701', XAUTHORITY: '' } }).X_ENV; await X.ready();
  ok(!fs.existsSync(path.join(x.sock, 'X701')) && X.probed === true && X.DISPLAY === ':701', `the INHERITED display with no socket file is asked directly (one child) and found: ${X.DISPLAY} probed`, { ...X });
  const OLD = anchored(anchored(SRC, '    const queue = displays.filter((d) => d !== inh.DISPLAY && socketOf(d, socketDir));\n', '    const queue = displays.filter((d) => socketOf(d, socketDir));\n', 'the inherited display tested'), '    const asked = displays.filter((d) => d === inh.DISPLAY || !socketOf(d, socketDir) || verdict.get(d));\n', '    const asked = displays.filter((d) => !socketOf(d, socketDir) || verdict.get(d));\n', 'the inherited display filtered');   // stale-pins: kept (the round's own text planted back as the RED)
  const R1 = mk(x, { inherited: { DISPLAY: ':701', XAUTHORITY: '' } }, M.load('src/x-env.js', OLD, 'inherited-tested')).X_ENV; await R1.ready();
  ok(R1.probed === false, 'RED (the connect test on the inherited display too): its server is never asked — paste would stop working there');
  // (2) the tools' lookup is a child too: a starter that falls to its old road between the probe's first look and the lookup
  const H9 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const y = world({ reply: [[':711', H9]] }); fs.writeFileSync(H9, COOKIE); await live(y, 711);
  const flip = () => { let n = 0; return { run: (...a) => S.run(...a), stats: () => ({ ...S.stats(), direct: n++ >= 1 }) }; };
  let looked = 0; const tool = (name) => { looked++; return y.tool(name); };
  const Y = mk(y, { starter: (() => { const f = flip(); return () => f; })(), resolveTool: tool }).X_ENV; await Y.ready();
  ok(looked === 0 && Y.probed === false, `a starter on its old road by the time of the lookup: the lookup is NOT asked (${looked}) — no child from the hub, in the lookup too`);
  const NOREACH = anchored(SRC, '    const r0 = reach();\n    if (!r0.ok) { if (ctx) ctx.unreachable = r0.why; return resolve(null); }\n', '', 'the lookup\'s reach');
  let lookedR = 0; const toolR = (name) => { lookedR++; return y.tool(name); };
  await mk(y, { starter: (() => { const f = flip(); return () => f; })(), resolveTool: toolR }, M.load('src/x-env.js', NOREACH, 'lookup-unreached')).X_ENV.ready();
  ok(lookedR > 0, `RED (a lookup that skips the reach test): the starter's which is asked on its old road (${lookedR})`);
  // (3) ONE MERGE AT A TIME: a probe cut at its deadline while its merge still runs; the refresh after it merges nothing beside it
  const mergeWorld = async () => {
    const wd = path.join(ROOT, 'w' + (worldN + 1)), A = path.join(wd, 'run', 'Xauthority-m'), HM = path.join(wd, 'home', '.Xauthority');
    const z = world({ reply: [[':801', A], [':801', HM]] }); fs.writeFileSync(A, COOKIE); fs.writeFileSync(HM, COOKIE); await live(z, 801);
    let release = null; const held = new Promise((r) => { release = r; }); let merges = 0;
    const st = { run: (cmd, args, o) => { if (/xauth/.test(String(cmd))) { merges++; return held; } return S.run(cmd, args, o); }, stats: () => S.stats() };
    return { z, st, release, count: () => merges };
  };
  const mw = await mergeWorld();
  const E = mk(mw.z, { starter: () => mw.st, deadlineMs: 600, xsetMs: 500 }); await E.X_ENV.ready();
  await E.refresh();
  ok(mw.count() === 1 && E.X_ENV.probed === true, `a probe cut while its merge ran, then a refresh: ONE merge into the stable file (${mw.count()})`);
  mw.release({ code: 0 });
  const NOGUARD = anchored(SRC, ' || merging) return found;', ') return found;', 'one merge at a time');
  const mr = await mergeWorld();
  const ER = mk(mr.z, { starter: () => mr.st, deadlineMs: 600, xsetMs: 500 }, M.load('src/x-env.js', NOGUARD, 'two-merges')); await ER.X_ENV.ready();
  await ER.refresh();
  ok(mr.count() === 2, `RED (no guard): a second merge beside the first (${mr.count()})`);
  mr.release({ code: 0 });
  // a REJECTED probe: ready() still settles (the fallback), and the next refresh starts a new probe
  const H10 = path.join(ROOT, 'w' + (worldN + 1), 'home', '.Xauthority');
  const r = world({ reply: [[':721', H10]] }); fs.writeFileSync(H10, COOKIE); await live(r, 721);
  let first = true; const dirs = () => { if (first) { first = false; throw new Error('the auth folder ask threw'); } return [r.auth]; };
  const Q = mk(r, { authDirs: dirs }); await Q.X_ENV.ready();
  const was = Q.X_ENV.probed; await Q.refresh();
  ok(was === false && Q.X_ENV.probed === true, 'a probe that THREW: ready() settles with the fallback, and the next refresh starts a new probe that finds the pair');
  const STUCK = anchored(SRC, '.finally(() => { inflight = null; });', ';', 'the probe let go');
  let first2 = true; const dirs2 = () => { if (first2) { first2 = false; throw new Error('the auth folder ask threw'); } return [r.auth]; };
  const QR = mk(r, { authDirs: dirs2 }, M.load('src/x-env.js', STUCK, 'stuck')); await QR.X_ENV.ready(); await QR.refresh();
  ok(QR.X_ENV.probed === false, 'RED (a probe never let go): the refresh after a thrown probe hands the old one back — the fallback for good');
}

console.log('⑦ the named lines');
{
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  ok(rd('src/routes/files.js').split('await req.app.locals.refreshXEnv();').length === 2, 'src/routes/files.js: the paste route\'s re-probe is awaited (one line)');
  ok(rd('server.js').split("X_ENV.landed && !X_ENV.landed() ? '  X display: probing").length === 2, 'server.js: the start line says «probing» before the first landing (one line)');
  const ce = rd('src/server/cli-env.js');
  ok(ce.split("require('../x-env.js').createXEnv(").length === 2 && !/detectXDisplay\(\)|execFileSync\(xsetCmd|execFileSync\(resolveCmd\('x/.test(ce), 'src/server/cli-env.js wires src/x-env.js; the synchronous probe is gone');   // stale-pins: kept (a deliberate absence check of the release's synchronous probe)
}

report();
