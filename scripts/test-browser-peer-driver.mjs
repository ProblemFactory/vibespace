#!/usr/bin/env node
// scripts/test-browser-peer-driver.mjs — row B-98ea commit 2 (lane lg-vault-file, 主开发 r6912 lines 7–9, r6919 (a)(b)(c)): THE
// MEASUREMENT SUITE of what a linked VibeSpace's commands may do to a profile browser on THIS instance, against the REAL driver.
// It stays INSIDE THE TREE's FENCE: the driver is only the program VS_AGENT_BROWSER_BIN names (scratch.mjs links it); every host
// name resolves to 127.0.0.1 (DRIVER_NAMES, the driver's config line built by driverArgs); the pages are the suite's OWN loopback
// server; the profile is a SCRATCH profile in a scratch data folder, launched by the REAL keeper (src/server/browser-keeper.js) on
// a display the suite started itself — never a real site, never a profile of a person.
//   ① THE TABLE AGAINST THE DRIVER — (a) each row src/browser-peer-verbs.js admits runs on the real driver and lands (its JSON
//      answer and the server's own request log agree); (b) each flag the table carries, placed before the verb, between, after the
//      noun and as `=value`: where peerVerdict admits the placement, the driver must take the same word peerVerdict's parse takes.
//   ② CHROME's OWN SAVED-LOGIN AUTOFILL on the keeper's launch — reads ONLY the scratch profile's own «Login Data» (r6919 (b)).
//      Inert = no row naming the page's origin and no autofilled field; else RED («the sentence drops "saved logins"»).
//   ③ CONTROL+V AND THE MACHINE's CLIPBOARD — writes ONLY a clipboard of the display the suite started itself (r6919 (a)); a
//      headless launch, or no display of its own, writes nothing and says what it could not prove: RED. Inert = no marker pasted.
// With no named driver it prints DRIVER.skip's sentence (the runner's NO READING), never a green; a scene that cannot form with a
// driver present is RED. Every child the suite starts (its Xvfb, its xclip, its loopback server) is its own and ends through the
// identity end. The lane BUILDS this suite and does not run its real-driver legs (r6912 line 7).
import { scratch, freePort, driverHome, DRIVER, freeDisplay } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { endChild } from './lib/ends-by-identity.mjs';
import { keeperLaunch } from './lib/peer-driver-premise.mjs';   // r7358: THE PREMISE is ONE function — its fast twin reads the same over a FAKE driver

const require = createRequire(import.meta.url);
const Kk = require('../src/server/browser-keeper.js');
const Ff = require('../src/browser-facts.js');
const S = require('../src/browser-stream.js');
const PV = require('../src/browser-peer-verbs.js');

let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof m !== 'string' || !m) throw new TypeError('ok(condition, name): the name is a non-empty string — a swapped leg is a crash, never a green'); if (c) { pass++; console.log(`  ✓ ${m}`); } else { fail++; console.log(`  ✗ ${m}${e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 150) => { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = null; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };

const BASE_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && k !== 'DBUS_SESSION_BUS_ADDRESS' && k !== 'DISPLAY' && k !== 'WAYLAND_DISPLAY' && k !== 'XAUTHORITY'));
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: BASE_ENV }).trim() : null; } catch { }
if (!ver) { console.error(`SKIPPED: ${DRIVER.skip} no agent-browser on PATH (PATH=${BASE_ENV.PATH || ''})`); process.exit(2); }
const onPath = (name) => { for (const d of String(BASE_ENV.PATH || '').split(':')) { const f = path.join(d, name); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch { } } return null; };

const ROOT = scratch('peer-driver');
fs.rmSync(ROOT, { recursive: true, force: true });
const KH = path.join(ROOT, 'h'), KXD = path.join(ROOT, 'x'), KD = path.join(ROOT, 'data');
for (const d of [KH, KXD, KD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const kids = [];   // every child of this suite (its Xvfb, its xclip) — ended through the identity end
const cleanup = () => { for (const c of kids) endChild(c, 'SIGKILL'); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };

// ── THE SUITE's OWN DISPLAY (r6919 (a)): an Xvfb it starts, or none (then ③ writes nothing and says so) ──
const XVFB = onPath('Xvfb'), XCLIP = onPath('xclip');
let DISP = null;
if (XVFB) {
  const n = freeDisplay(process.pid);
  const xv = spawn(XVFB, [`:${n}`, '-screen', '0', '1280x800x24', '-nolisten', 'tcp'], { stdio: 'ignore', env: BASE_ENV });
  kids.push(xv);
  const up = await until(() => fs.existsSync(`/tmp/.X11-unix/X${n}`) && xv.exitCode === null, 8000);
  if (up) DISP = `:${n}`;
}

// ── THE SUITE's OWN PAGES: every page event beacons to /ev — the server's request log is the record ──
const LOG = [];
const PAGE = `<!doctype html><title>peer measure</title><a id="next" href="/next">next</a><div id="a">Alpha</div><div id="b">Beta</div>
<input id="f" value="field"><input id="txt"><select id="sel"><option value="one">one</option><option value="two">two</option></select>
<input id="chk" type="checkbox"><div id="late"></div><div style="height:2400px"></div><div id="bottom">Bottom</div>
<script>const B=(t,id)=>fetch('/ev?t='+t+'&id='+encodeURIComponent(id||''));for(const t of ['click','dblclick','focusin','input','change','keydown','mouseover'])addEventListener(t,(e)=>B(t,e.target&&e.target.id),true);
addEventListener('scroll',()=>B('scroll','window'),{passive:true});setTimeout(()=>{document.getElementById('late').textContent='Ready';},700);document.getElementById('a').addEventListener('click',()=>{if(location.hash==='#ask')confirm('sure?');});</script>`;
const LOGIN = `<!doctype html><title>peer login</title><form id="lf" method="post" action="/login-post"><input id="u" name="username" autocomplete="username"><input id="p" type="password" name="password" autocomplete="current-password"><button id="go" type="submit">Sign in</button></form>`;
const srv = http.createServer((q, r) => {
  LOG.push({ m: q.method, u: q.url, at: Date.now() });
  if (q.url.startsWith('/ev')) { r.end('ok'); return; }
  r.setHeader('content-type', 'text/html; charset=utf-8');
  if (q.url.startsWith('/login')) { if (q.method === 'POST') { q.resume(); r.end('<!doctype html><title>signed in</title><p id="done">signed in</p>'); return; } r.end(LOGIN); return; }
  if (q.url.startsWith('/next')) { r.end('<!doctype html><title>next</title><p id="n">next</p>'); return; }
  r.end(PAGE);
});
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const ORIGIN = `http://shop.example.test:${PORT}`;   // DRIVER_NAMES maps every name to 127.0.0.1
const evs = (since) => LOG.filter((l) => l.at >= since && l.u.startsWith('/ev')).map((l) => new URL(l.u, 'http://x').searchParams);

// ── THE REAL KEEPER launches a SCRATCH profile (as test-vault-login-chrome's world: in process, its own folders) ──
driverHome(KH, { args: ['--no-sandbox'], config: { headed: true } });   // the driver's config line through driverArgs (DRIVER_NAMES last)
const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, ...(DISP ? { DISPLAY: DISP } : {}) };
const quiet = { log() { }, warn() { }, error() { } };
const KEY = 'bk-0000be98';
const kk = Kk.create({ dataDir: KD, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY]),
  runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3 });
const prof = kk.createProfile({ label: 'Peer measure' }, { owner: { kind: 'instance', id: null } });
const L = await keeperLaunch({ kk, profileId: prof.id, browserKey: KEY });   // scripts/lib/peer-driver-premise.mjs — read by scripts/test-browser-peer-driver-premise.mjs over the fake driver
const launched = !!(L.v && L.v.state === 'ready'); if (!launched) ok(false, 'THE KEEPER launched the scratch profile (a scene that cannot form with a driver present is red)', L.why);
const rec = launched ? L.rec : null;
const penv = launched ? L.penv : null;   // the keeper's OWN road for a driver call's pairs (attachedEnvFor) — never a field of the record (box row 2033)
ok(!!penv, `the keeper's launch stands and hands its driver pairs — the keeper's own road (driver ${ver})`, launched ? (L.why || null) : null);
const ab = (args, timeout = 30000) => new Promise((resolve) => execFile(REAL_AB, args, { env: { ...kenv, ...penv }, encoding: 'utf8', timeout }, (err, out, er) => {
  let json = null; try { json = JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop()); } catch { }
  resolve({ ok: !err && !(json && json.success === false), json, out: String(out || ''), err: String(er || '') });
}));

try {
  if (!penv) throw new Error('no launch — every scene below is red by its own line');
  // ── ① (a) EVERY ROW THE TABLE ADMITS LANDS ON THE REAL DRIVER ──
  console.log('① (a) each row the table admits runs on the real driver and lands (its JSON answer and the server log agree)');
  const RUN = [
    ['open', [`${ORIGIN}/page`], null], ['tab new', ['tab', 'new', `${ORIGIN}/next`], null], ['tab list', ['tab', 'list'], null],
    ['open (back on the page)', ['open', `${ORIGIN}/page`], null], ['snapshot', ['snapshot', '-i'], null], ['read', ['read'], null],
    ['get text', ['get', 'text', '#a'], null], ['get html', ['get', 'html', '#a'], null], ['get value', ['get', 'value', '#f'], null],
    ['get attr', ['get', 'attr', '#f', 'id'], null], ['get title', ['get', 'title'], null], ['get url', ['get', 'url'], null], ['get count', ['get', 'count', 'div'], null],
    ['is visible', ['is', 'visible', '#a'], null], ['is enabled', ['is', 'enabled', '#f'], null], ['is checked', ['is', 'checked', '#chk'], null],
    ['click', ['click', '#b'], ['click', 'b']], ['dblclick', ['dblclick', '#b'], ['dblclick', 'b']], ['hover', ['hover', '#a'], ['mouseover', 'a']], ['focus', ['focus', '#f'], ['focusin', 'f']],
    ['check', ['check', '#chk'], ['change', 'chk']], ['uncheck', ['uncheck', '#chk'], ['change', 'chk']], ['scrollintoview', ['scrollintoview', '#bottom'], ['scroll', 'window']],
    ['select', ['select', '#sel', 'two'], ['change', 'sel']], ['scroll', ['scroll', 'up'], null], ['type', ['type', '#txt', 'typed'], ['input', 'txt']], ['fill', ['fill', '#f', 'filled'], ['input', 'f']],
    ['press', ['press', 'Enter'], ['keydown', 'f']], ['keyboard type', ['keyboard', 'type', 'k'], ['keydown', 'f']],
    ['wait', ['wait', '300'], null], ['wait --text', ['wait', '--text', 'Ready'], null], ['wait --load', ['wait', '--load', 'load'], null],
    ['back', ['back'], null], ['forward', ['forward'], null], ['reload', ['reload'], null],
  ];
  const seen = new Set();
  for (const [name, argv, ev] of RUN) {
    const v = PV.peerVerdict(argv);
    seen.add(v.ok ? (v.sub ? `${v.verb} ${v.sub}` : v.verb) : '');
    const t0 = Date.now(), r = v.ok ? await ab(argv) : { ok: false };
    const got = ev ? await until(() => evs(t0).some((p) => p.get('t') === ev[0] && p.get('id') === ev[1]), 4000) : true;
    ok(v.ok && r.ok && !!got, `① ${name}: the table admits \`${argv.join(' ')}\`; the driver answers ok${ev ? ` and the page logged ${ev[0]} on #${ev[1]}` : ''}`, { verdict: v, answer: r.json, err: r.err.slice(0, 200) });
  }
  const rows = Object.entries(PV.ROWS).flatMap(([verb, row]) => (row.sub ? Object.keys(row.sub).map((s) => `${verb} ${s}`) : [verb]));
  const untried = rows.filter((x) => !seen.has(x) && !/^dialog (?:accept|dismiss)$/.test(x));   // the two dialog rows: their own cases below
  // the dialog rows: a confirm the page opens (#a under #ask), answered through the driver
  await ab(['open', `${ORIGIN}/page#ask`]);
  const dlg = await ab(['click', '#a']).then(() => ab(['dialog', 'accept']));
  ok(dlg.ok, '① dialog accept answers the page\'s own confirm', dlg.json);
  await ab(['open', `${ORIGIN}/page#ask`]);
  const dis = await ab(['click', '#a']).then(() => ab(['dialog', 'dismiss']));
  ok(dis.ok, '① dialog dismiss answers the page\'s own confirm', dis.json);
  ok(untried.length === 0, `① every row of the table has its case (${rows.length})`, untried);

  // ── ① (b) THE PLACEMENTS: where peerVerdict admits a placement, the driver takes the same word ──
  console.log('① (b) each flag the table carries, placed anywhere: the driver takes the word peerVerdict takes');
  await ab(['open', `${ORIGIN}/page`]);
  const scoped = (out) => /Alpha/.test(out) && !/Beta/.test(out);   // snapshot scoped to #a
  const PLACE = [
    ['snapshot -s before the verb', ['-s', '#a', 'snapshot'], (r) => scoped(r.out)],
    ['snapshot -s after the verb', ['snapshot', '-s', '#a'], (r) => scoped(r.out)],
    ['snapshot --selector=', ['snapshot', '--selector=#a'], (r) => scoped(r.out)],
    ['snapshot -i before -s', ['snapshot', '-i', '-s', '#a'], (r) => r.ok],
    ['wait --text before the verb', ['--text', 'Ready', 'wait'], (r) => r.ok],
    ['wait --text after the positional', ['wait', '200', '--text', 'Ready'], (r) => r.ok],
    ['wait --text=', ['wait', '--text=Ready'], (r) => r.ok],
    ['wait --url between', ['wait', '--url', '**/page'], (r) => r.ok],
  ];
  for (const [name, argv, took] of PLACE) {
    const v = PV.peerVerdict(argv);
    if (!v.ok) { ok(true, `① (b) ${name}: the table refuses \`${argv.join(' ')}\` (${v.why}) — nothing to compare`); continue; }
    const r = await ab(argv);
    ok(r.ok && took(r), `① (b) ${name}: the table admits \`${argv.join(' ')}\` and the driver took the same word`, { answer: r.json, out: r.out.slice(0, 300), err: r.err.slice(0, 200) });
  }

  // ── ② CHROME's OWN SAVED-LOGIN AUTOFILL (r6919 (b): the scratch profile's OWN «Login Data» only) ──
  console.log('② Chrome\'s own saved-login autofill on the keeper\'s launch');
  await ab(['open', `${ORIGIN}/login`]);
  await ab(['fill', '#u', 'measure-user']); await ab(['fill', '#p', crypto.randomBytes(9).toString('hex')]);
  const posted0 = LOG.length; await ab(['click', '#go']);
  ok(!!(await until(() => LOG.slice(posted0).some((l) => l.m === 'POST' && l.u.startsWith('/login-post')), 8000)), '② the driver filled and submitted the loopback login form (the server logged the post)');
  await ab(['open', `${ORIGIN}/next`]); await sleep(1500);
  const pdir = prof.dir || path.join(KH, '.agent-browser', `vs-${prof.id}`);
  const LD = path.join(pdir, 'Default', 'Login Data');
  let bytesRow = null, sqlRows = null;
  try { bytesRow = fs.readFileSync(LD).includes(Buffer.from('shop.example.test')); } catch { bytesRow = null; }
  try { const { DatabaseSync } = await import('node:sqlite'); const cp = path.join(ROOT, 'login-data-copy'); fs.copyFileSync(LD, cp); const db = new DatabaseSync(cp, { readOnly: true }); sqlRows = db.prepare('SELECT origin_url FROM logins').all().map((x) => String(x.origin_url)).filter((u) => u.includes('shop.example.test')).length; db.close(); } catch { sqlRows = null; }
  await ab(['open', `${ORIGIN}/login`]); await sleep(800);
  const af = await ab(['eval', "String(document.querySelectorAll('input:-webkit-autofill').length)"]);
  const filled = Number(String((af.json && (af.json.data && (af.json.data.result ?? af.json.data))) ?? af.out).replace(/[^0-9]/g, '')) || 0;
  ok(bytesRow !== null, '② the scratch profile\'s own «Login Data» was read (that one file, nothing else)', LD);
  ok(bytesRow === false && (sqlRows === null || sqlRows === 0) && filled === 0, `② INERT: no saved row naming the page's origin (bytes ${bytesRow}, rows ${sqlRows === null ? 'not read — no node:sqlite' : sqlRows}) and no autofilled field (${filled}) — else the sentence drops "saved logins"`, { bytesRow, sqlRows, filled });

  // ── ③ CONTROL+V AND THE MACHINE's CLIPBOARD (r6919 (a): ONLY a clipboard of the suite's own display) ──
  console.log('③ Control+v and the machine\'s clipboard');
  await ab(['open', `${ORIGIN}/page`]);
  const ua = await ab(['get', 'title']).then(() => ab(['eval', 'navigator.userAgent']));
  const headless = /HeadlessChrome/.test(ua.out);
  if (!DISP || !XCLIP || headless) {
    ok(false, `③ NOT PROVED HERE — ${!DISP ? 'the suite has no display of its own (no Xvfb on this machine)' : !XCLIP ? 'no xclip on this machine to write the suite\'s own clipboard' : 'the keeper launched the browser HEADLESS: there is no display clipboard of the suite\'s own to mark'}; nothing was written, and the modifier forms of press stay out of the table`, { display: DISP, xclip: !!XCLIP, headless });
  } else {
    const MARK = `peer-mark-${crypto.randomBytes(6).toString('hex')}`;
    const xc = spawn(XCLIP, ['-quiet', '-selection', 'clipboard', '-i'], { env: { ...BASE_ENV, DISPLAY: DISP }, stdio: ['pipe', 'ignore', 'ignore'] });
    kids.push(xc); xc.stdin.end(MARK);
    await sleep(500);
    await ab(['fill', '#txt', '']); await ab(['focus', '#txt']);
    const pr = await ab(['press', 'Control+v']);
    const got = await ab(['get', 'value', '#txt']);
    const pasted = got.out.includes(MARK);
    ok(!pasted, `③ INERT on the keeper's HEADED launch on the suite's own display ${DISP}: \`press Control+v\` through the driver pasted ${pasted ? 'THE MARKER — the modifier forms never come' : 'nothing of the display clipboard'} (press answered ${pr.ok ? 'ok' : 'refused'})`, { value: got.out.slice(0, 200) });
  }
} catch (e) {
  ok(false, 'the run did not throw', String((e && e.stack) || e));
} finally {
  try { kk.shutdown(); } catch { }
  await new Promise((r) => srv.close(() => r()));
  cleanup();
}
console.log(fail ? `FAILED (${pass} passed, ${fail} failed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
