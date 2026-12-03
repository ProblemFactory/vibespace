#!/usr/bin/env node
// scripts/test-browser-peer-driver.mjs — row B-98ea commit 2 (lane lg-vault-file, 主开发 r6912 lines 7–9, r6919 (a)(b)(c)): THE
// MEASUREMENT SUITE of what a linked VibeSpace's commands may do to a profile browser on THIS instance, against the REAL driver.
// It stays INSIDE THE TREE's FENCE: the driver is only the program VS_AGENT_BROWSER_BIN names (scratch.mjs links it); every host
// name resolves to 127.0.0.1 (DRIVER_NAMES, the driver's config line built by driverArgs); the pages are the suite's OWN loopback
// server; the profile is a SCRATCH profile in a scratch data folder, launched by the REAL keeper (src/server/browser-keeper.js) on
// a display the suite started itself — never a real site, never a profile of a person.
//   ① THE TABLE AGAINST THE DRIVER — (a) each row src/browser-peer-verbs.js admits runs on the real driver and lands (its JSON
//      answer and the server's own request log agree); (b) each flag the table carries, placed before the verb, between, after the
//      noun and as `=value`: where peerVerdict admits the placement, the driver must take the same word peerVerdict's parse takes
//      (主开发 r7748 (b): the `=value` forms the driver read otherwise are refused by the table — «as two words»).
//   ② CHROME's OWN SAVED-LOGIN AUTOFILL on the keeper's launch — reads ONLY the scratch profile's own «Login Data» (r6919 (b)).
//      Inert = no row naming the page's origin and no autofilled field; else RED («the sentence drops "saved logins"»).
//   ③ THE CLIPBOARD — writes ONLY a clipboard of the display the suite started itself (r6919 (a)); a headless launch, or no display
//      of its own, writes nothing and says what it could not prove: RED. 主开发 r7748 (a): the driver's own chords (Control+v, Shift+Insert,
//      Meta+v) are MEASURED there (box row 2236: Control+v PASTED) and every one that pastes must be refused BY NAME by the table.
//   主开发 r8057 (6): a wait word starts where its fact is NOT yet true and is judged by a fact that FAILS if the driver ignored it (the
//   awaited thing lands INSIDE the wait, by the server's own log); a measure whose own premise did not form says NOT FORMED, a red.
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
import { keeperLaunch, RUN_ROWS, FLAG_ROWS, READ_ROWS, driverReply, refusedRow, rowDetail, premiseLines } from './lib/peer-driver-premise.mjs';   // r7358: THE PREMISE is ONE function — its fast twin reads the same over a FAKE driver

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
<input id="chk" type="checkbox"><input id="pw" type="password"><ul id="hollow"><li></li><li></li></ul><div role="group"></div><ul id="deep"><li><ul><li><button id="deepbtn">Deep</button></li></ul></li></ul><div id="late"></div><div style="height:2400px"></div><div id="bottom">Bottom</div>
<script>const B=(t,id)=>fetch('/ev?t='+t+'&id='+encodeURIComponent(id||''));for(const t of ['click','dblclick','focusin','input','change','keydown','mouseover'])addEventListener(t,(e)=>B(t,e.target&&e.target.id),true);
addEventListener('scroll',()=>B('scroll','window'),{passive:true});setTimeout(()=>{document.getElementById('late').textContent='Ready';},700);document.getElementById('a').addEventListener('click',()=>{if(location.hash==='#ask')confirm('sure?');});</script>`;
const LOGIN = `<!doctype html><title>peer login</title><form id="lf" method="post" action="/login-post"><input id="u" name="username" autocomplete="username"><input id="p" type="password" name="password" autocomplete="current-password"><button id="go" type="submit">Sign in</button></form>`;
const srv = http.createServer((q, r) => {
  LOG.push({ m: q.method, u: q.url, at: Date.now() });
  if (q.url.startsWith('/ev')) { r.end('ok'); return; }
  // r8057 (6): the picture /slow waits on — answered 2.5 s late, its answer logged (END) so a load wait is judged by when it landed
  if (q.url.startsWith('/slow-img')) { setTimeout(() => { LOG.push({ m: 'END', u: '/slow-img', at: Date.now() }); r.setHeader('content-type', 'image/gif'); r.setHeader('cache-control', 'no-store'); r.end(); }, 2500); return; }
  r.setHeader('content-type', 'text/html; charset=utf-8');
  if (q.url.startsWith('/login')) { if (q.method === 'POST') { q.resume(); r.end('<!doctype html><title>signed in</title><p id="done">signed in</p>'); return; } r.end(LOGIN); return; }
  if (q.url.startsWith('/next')) { r.end('<!doctype html><title>next</title><p id="n">next</p>'); return; }
  if (q.url.startsWith('/soon-url')) { r.end('<!doctype html><title>soon</title><p id="s">soon</p><script>setTimeout(()=>{location.replace(\'/page\');},3000);</script>'); return; }
  if (q.url.startsWith('/soon-load')) { r.end('<!doctype html><title>soon</title><script>setTimeout(()=>{location.replace(\'/slow\');},800);</script>'); return; }
  if (q.url.startsWith('/slow')) { r.setHeader('cache-control', 'no-store'); r.end('<!doctype html><title>slow</title><p id="slow">slow</p><img src="/slow-img" alt="">'); return; }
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
const ab = (args, timeout = 30000) => new Promise((resolve) => execFile(REAL_AB, args, { env: { ...kenv, ...penv }, encoding: 'utf8', timeout }, (err, out, er) => resolve(driverReply(err, out, er))));   // the reply as both suites read it

try {
  if (!penv) throw new Error('no launch — every scene below is red by its own line');
  // r7505 (3): THE PREMISES, SAID BEFORE THEY ARE USED — the pairs, the record's road, the table's verdict of every row it drives
  const P0 = premiseLines({ L, rows: RUN_ROWS(ORIGIN), PV });
  for (const line of P0.lines) console.log(`  · ${line}`);
  ok(P0.refused.length === 0, 'the PREMISES the real run reads, said above before it uses them: the table admits every row it will drive', P0.refused);
  // ── ① (a) EVERY ROW THE TABLE ADMITS LANDS ON THE REAL DRIVER ──
  console.log('① (a) each row the table admits runs on the real driver and lands (its JSON answer and the server log agree)');
  const RUN = RUN_ROWS(ORIGIN);
  // 主开发 r7818 (3) + r8057 (6): a wait word is judged by what it DID — a fact that FAILS if the driver ignored the word — and starts
  // where that fact is NOT yet true (FROM): the awaited thing lands INSIDE the wait (the server's own log), and holds after it
  const landed = (e, a, b) => LOG.some((l) => l.m === e[0] && l.u === e[1] && l.at >= a && l.at <= b);
  const FROM = {
    text: { go: '/page' },                                                                     // «Ready» lands 700 ms after the load
    url: { go: '/soon-url', not: ['GET', '/page'] },                                           // the page replaces itself by /page 3 s after its load
    load: { go: '/soon-load', need: ['GET', '/slow-img'], not: ['END', '/slow-img'] },   // …by /slow 0.8 s after its load, whose picture comes 2.5 s late
  };
  /** Go where a wait's fact is not yet true → { formed } — a state that did not form says NOT FORMED (its row is red, never a green). */
  const fromState = async (kind) => {
    const f = FROM[kind], t = Date.now();
    await ab(['open', `${ORIGIN}${f.go}`]);
    const needed = !f.need || !!(await until(() => landed(f.need, t, Date.now()), 6000, 50));   // awaited as a fact (the picture asked: /slow is the document)
    const formed = needed && (!f.not || !landed(f.not, t, Date.now()));
    if (!formed) console.log(`  · NOT FORMED — the ${kind} wait's starting state (${f.go}${f.need ? `; ${f.need.join(' ')} logged` : ''}${f.not ? `; ${f.not.join(' ')} not yet` : ''}) did not form before the wait: nothing is measured by its row`);
    return { formed };
  };
  const WAIT_FACT = {
    text: async (r, ms) => r.ok && ms >= 450 && /Ready/.test((await ab(['get', 'text', '#late'])).out),
    url: async (r, ms, t1, t2) => r.ok && landed(['GET', '/page'], t1, t2) && /\/page/.test((await ab(['get', 'url'])).out),
    load: async (r, ms, t1, t2) => r.ok && landed(['END', '/slow-img'], t1, t2) && /complete/.test((await ab(['eval', 'document.readyState'])).out),
  };
  const WAIT_KIND = { 'wait --text': 'text', 'wait --load': 'load' };   // ① (a)'s wait rows with a word (the bare duration: its own time)
  const seen = new Set();
  for (const [name, argv, ev] of RUN) {
    const v = PV.peerVerdict(argv);
    seen.add(v.ok ? (v.sub ? `${v.verb} ${v.sub}` : v.verb) : '');
    const kind = WAIT_KIND[name], st = kind ? await fromState(kind) : null;
    const t0 = Date.now(), r = v.ok ? await ab(argv) : refusedRow(v), t2 = Date.now();   // a refused row is never sent, and carries a reply's fields
    const got = ev ? await until(() => evs(t0).some((p) => p.get('t') === ev[0] && p.get('id') === ev[1]), 4000) : true;
    const fact = name === 'wait' ? t2 - t0 >= 290 : kind ? st.formed && (await WAIT_FACT[kind](r, t2 - t0, t0, t2)) : true;
    ok(v.ok && r.ok && !!got && fact, `① ${name}: the table admits \`${argv.join(' ')}\`; the driver answers ok${ev ? ` and the page logged ${ev[0]} on #${ev[1]}` : ''}`, rowDetail(v, r));
    if (name === 'keyboard type') console.log(`  · ① keyboard type: the page logged ${evs(t0).map((p) => `${p.get('t')} on #${p.get('id') || '(none)'}`).join(', ') || 'nothing'} (r7748 (c): the measure of what the driver's word does)`);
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
    ['wait --text after the positional', ['wait', '200', '--text', 'Ready'], (r, ms) => r.ok && ms >= 450],
    ['wait --text=', ['wait', '--text=Ready'], (r) => r.ok],
    ['wait --url between', ['wait', '--url', '**/page'], (r) => r.ok],
  ];
  // r7748 (b): the two equals forms the driver read otherwise (box row 2236) are refused by the table — «as two words»
  ok(['snapshot --selector=#a', 'wait --text=Ready'].every((c) => { const v = PV.peerVerdict(c.split(' ')); return !v.ok && /two words/.test(v.why); }), '① (b) the equals forms the driver read otherwise (box row 2236: the whole page; a 25 s timeout) are refused by the table, «as two words»');
  for (const [name, argv, took] of PLACE) {
    const v = PV.peerVerdict(argv);
    if (!v.ok) { console.log(`  · ① (b) ${name}: the table refuses \`${argv.join(' ')}\` (${v.why}) — nothing to compare`); continue; }
    if (argv.includes('--text')) await ab(['open', `${ORIGIN}/page`]);   // r7818 (3): «Ready» comes 700 ms after the load — a word read as the duration alone returns at 200 ms
    const t1 = Date.now(), r = await ab(argv), ms = Date.now() - t1;
    ok(r.ok && took(r, ms), `① (b) ${name}: the table admits \`${argv.join(' ')}\` and the driver took the same word`, { answer: r.json, out: String(r.out || '').slice(0, 300), err: String(r.err || '').slice(0, 200) });
  }

  // ── ① (c) 主开发 r7818 (3): EVERY FLAG THE TABLE CARRIES, driven on the real driver and judged by its OWN fact ──
  console.log('① (c) every flag the table carries, driven, each judged by what it did');
  await ab(['open', `${ORIGIN}/page`]); await sleep(900);
  const base = await ab(['snapshot']);
  const FLAG_FACT = {
    interactive: (r) => r.ok && /Alpha/.test(base.out) && !/Alpha/.test(r.out),   // interactive elements only: the static «Alpha» gone
    compact: (r) => r.ok && r.out.length < base.out.length,                        // r8057 (6): SHORTER than the whole tree (the page's empty list and group are dropped) — the same length if the flag were ignored
    depth: (r) => r.ok && /Deep/.test(base.out) && !/Deep/.test(r.out),             // the button five levels down is cut at depth 1
    scoped: (r) => r.ok && scoped(r.out),
    ...WAIT_FACT,                                                                    // text, url, load: the wait facts of ① (a), each from its FROM state
  };
  for (const [name, argv, kind] of FLAG_ROWS) {
    const v = PV.peerVerdict(argv);
    const st = FROM[kind] ? await fromState(kind) : null;
    const t1 = Date.now(), r = v.ok ? await ab(argv) : refusedRow(v), t2 = Date.now(), ms = t2 - t1;
    ok(v.ok && (!st || st.formed) && (await FLAG_FACT[kind](r, ms, t1, t2)), `① (c) ${name}: the table admits it and the driver did what the flag says (${kind})${st && !st.formed ? ' — NOT FORMED (its starting state, said above)' : ''}`, { ms, len: String(r.out || '').length, wholeLen: base.out.length, out: String(r.out || '').slice(0, 300), err: String(r.err || '').slice(0, 200) });
  }

  // ── ④ 主开发 r7818 (1) — A LINKED ASKER NEVER READS THE VALUE OF A FORM FIELD: «get value» left the table; every OTHER reading row is
  //    measured on FILLED fields of the suite's own page (a text field and a password field: what a saved sign-in fills) ──
  console.log('④ a form field\'s live value: every reading row the table admits, measured on filled fields');
  const gv = PV.peerVerdict(['get', 'value', '#f']);
  ok(!gv.ok && gv.why === PV.FIELD_WHY, `④ the table refuses \`get value\` BY NAME — «${PV.FIELD_WHY}»`, gv);
  await ab(['open', `${ORIGIN}/page`]);
  const FM = `field-mark-${crypto.randomBytes(5).toString('hex')}`, PM = `pass-mark-${crypto.randomBytes(5).toString('hex')}`;
  await ab(['fill', '#f', FM]); await ab(['fill', '#pw', PM]);
  const live = await ab(['eval', "document.getElementById('f').value + '|' + document.getElementById('pw').value"]);   // the suite's own read (never the table's): the premise
  ok(live.out.includes(FM) && live.out.includes(PM), '④ the premise: both fields hold their marks (the suite\'s own read of the page)', live.out.slice(0, 200));
  const carriers = [];
  for (const [name, argv] of READ_ROWS) {
    const v = PV.peerVerdict(argv), r = v.ok ? await ab(argv) : refusedRow(v);
    const carries = [FM, PM].filter((m) => String(r.out || '').includes(m)).map((m) => (m === FM ? 'the text field' : 'the password field'));
    if (v.ok && carries.length) carriers.push(`${name} (${carries.join(', ')})`);
    console.log(`  · ④ MEASURE \`${argv.join(' ')}\`: ${!v.ok ? `refused by the table (${v.why})` : carries.length ? `CARRIES the live value of ${carries.join(' and ')}` : 'carries no field\'s live value'}`);
  }
  ok(carriers.length === 0, `④ no reading row the table admits carries a filled field's live value${carriers.length ? ` — EACH OF THESE IS TO BE CLOSED: ${carriers.join('; ')}` : ''}`, carriers);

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
  ok(bytesRow === false && (sqlRows === null || sqlRows === 0) && filled === 0, `② on a SCRATCH profile with no saved logins (it proves the keeper's launch adds none of its own — never what a person's profile holds): no saved row naming the page's origin (bytes ${bytesRow}, rows ${sqlRows === null ? 'not read — no node:sqlite' : sqlRows}) and no autofilled field (${filled}) — else the sentence drops "saved logins"`, { bytesRow, sqlRows, filled });

  // ── ③ THE CLIPBOARD (r6919 (a): ONLY a clipboard of the suite's own display) — 主开发 r7748 (a): the driver's chords are MEASURED
  //    here, through the driver directly (the suite's own call, never the table's); the TABLE refuses every paste form by name ──
  console.log('③ the clipboard: the driver\'s own chords measured on the suite\'s own display; the table refuses every paste form by name');
  const CHORDS = ['Control+v', 'Shift+Insert', 'Meta+v'];
  const named = CHORDS.filter((c) => { const v = PV.peerVerdict(['press', c]); return !v.ok && v.why === PV.PASTE_WHY; });
  ok(named.length === CHORDS.length, `③ the table refuses \`press ${CHORDS.join('`, `press ')}\` BY NAME — «${PV.PASTE_WHY}»`, CHORDS.filter((c) => !named.includes(c)));
  await ab(['open', `${ORIGIN}/page`]);
  const ua = await ab(['get', 'title']).then(() => ab(['eval', 'navigator.userAgent']));
  const headless = /HeadlessChrome/.test(ua.out);
  if (!DISP || !XCLIP || headless) {
    ok(false, `③ NOT PROVED HERE — ${!DISP ? 'the suite has no display of its own (no Xvfb on this machine)' : !XCLIP ? 'no xclip on this machine to write the suite\'s own clipboard' : 'the keeper launched the browser HEADLESS: there is no display clipboard of the suite\'s own to mark'}; nothing was written; the table refuses every paste form by name all the same`, { display: DISP, xclip: !!XCLIP, headless });
  } else {
    const measured = [];
    for (const chord of CHORDS) {
      const MARK = `peer-mark-${crypto.randomBytes(6).toString('hex')}`;
      const xc = spawn(XCLIP, ['-quiet', '-selection', 'clipboard', '-i'], { env: { ...BASE_ENV, DISPLAY: DISP }, stdio: ['pipe', 'ignore', 'ignore'] });
      kids.push(xc); xc.stdin.end(MARK);
      const owned = await until(() => { try { return execFileSync(XCLIP, ['-o', '-selection', 'clipboard'], { env: { ...BASE_ENV, DISPLAY: DISP }, timeout: 2000 }).toString() === MARK; } catch { return false; } }, 5000);   // the suite's OWN display's clipboard holds the marker before the press
      if (!owned) { measured.push({ chord, formed: false }); ok(false, `③ NOT FORMED — \`press ${chord}\`: the suite's own clipboard never held the marker within 5 s, so nothing was pressed and this measure reads nothing`); continue; }   // r8057 (6)
      await ab(['fill', '#txt', '']); await ab(['focus', '#txt']);
      const pr = await ab(['press', chord]);
      const got = await ab(['get', 'value', '#txt']);
      measured.push({ chord, formed: true, answered: pr.ok, pasted: got.out.includes(MARK) });
      console.log(`  · ③ MEASURE on the keeper's HEADED launch on the suite's own display ${DISP}: the driver's own \`press ${chord}\` ${got.out.includes(MARK) ? 'PASTED the marker' : 'pasted nothing of the display clipboard'} (press answered ${pr.ok ? 'ok' : 'refused'})`);
    }
    const formed = measured.filter((m) => m.formed), pasting = formed.filter((m) => m.pasted).map((m) => m.chord);
    ok(formed.length > 0 && pasting.every((c) => named.includes(c)), `③ every chord the driver pasted with (${pasting.join(', ') || 'none'}) is one the table refuses by name — the table's refusal is the one thing between a linked asker and that clipboard (${formed.length} of ${CHORDS.length} measures formed)`, measured);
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
