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
//   主开发 r8087: box row 2329's ④ found «snapshot» carrying a filled text field's live value in every form — it left the table (refused
//   by name, ④ says so); ④ reads green by derivation and ① (b) / (c) lost their snapshot rows (the tree's return is a unit of its own).
//   ⑤ 主开发 r8192 — unit (3)'s FIRST LEG, the tree MEASURED before any function: the suite's OWN driver (never the table's road —
//      «snapshot» is not in it) on its own page whose every editable node holds its own mark; it prints WHERE each mark stands in
//      each form of the reply (the listing's line with the mark shown as ‹mark›, a refs entry, any other key), the listing's line
//      shapes, a refs entry's keys, and the text form once. A measure: its reds are a premise that did not form and a reply it
//      could not read; the function is written from its lines.
//      r8239: the editable regions read by their text; a check box, a radio, a slider, a date, a colour, a field in an open shadow
//      tree and one in a same-site frame added; each node's lines by its label and its refs entry printed.
//   主开发 r8221 — THE SUITE ENDS WHAT IT STARTED: the keeper's driver daemon (its record's pid and start) and the lease session's
//      (its own answer to `session info`, its start read in that turn) are recorded while the run holds them and ended in the
//      finally — the keeper's own stop first, then each by its identity; «stood after it: N» is its own line, and N > 0 is red.
//   ROW B-98ea UNIT (3) (主开发 r8453): «snapshot» is back in the table, its reply crossing only through src/browser-peer-verbs.js
//      peerReply (the owning door's one call). ④ judges what CROSSES of every reading row; ⑤ is the gate — what crosses of every tree
//      form on the page of seventeen kinds of node carries no value, no masked box's length, no select's choice, and keeps every ref;
//      ① (b) / (c) have their snapshot rows back, the depth fact placed on the listing's own levels (box row 2329's two reds).
//   ⑥ 主开发 r8474 — MEASURED BEFORE THE CURE (judged after it): every reading row (read, get text, get html, get attr … value) against
//      a text box, a masked box, a text area, a select, both editable regions and a PLANT (the page's own script mirroring what is
//      typed into the value attribute), printed whole; a text area holding a typed list, a list box, a long text — their lines
//      untrimmed. ① (a) prints each act's own reply; ⑤ judges the depth and a combined form too, its leak check on the listing and refs.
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
import { endChild, idOf, endId } from './lib/ends-by-identity.mjs';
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
const DAEMONS = [];   // 主开发 r8221: the driver daemons this run started, recorded by their identity (below), ended in the finally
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
// ⑤ (主开发 r8192): every editable kind of node the tree may print a typed value for, each to hold its own mark — a text box, a
// password box, a search box, a combo box (an input with a list) and a select, a spin button, a text area, an editable region
// with the role and one without, a field whose NAME the page writes from what is typed, and a field with no label at all; r8239 (iv):
// a check box and a radio (their checked mark), a slider (its number), a date field, a colour field, a field in an open shadow
// tree and a field in a frame of the same site
const FIELDS = `<!doctype html><title>peer fields</title><form id="ff" onsubmit="return false">
<label>Text <input id="t1"></label><label>Secret <input id="p1" type="password"></label><label>Search <input id="s1" type="search"></label>
<label>Pick <input id="c1" list="dl"></label><datalist id="dl"><option value="alpha"><option value="beta"></datalist>
<label>Choose <select id="c2"><option value="o1">one</option><option value="o2">two</option></select></label>
<label>Count <input id="n1" type="number"></label><label>Notes <textarea id="ta"></textarea></label>
<div id="er1" role="textbox" contenteditable="true" aria-label="Marked region"></div><div id="er2" contenteditable="true"></div>
<input id="nm" aria-label="Name"><input id="bare">
<label>Agree <input id="cb" type="checkbox"></label><label>Plan A <input id="ra" type="radio" name="plan"></label><label>Plan B <input id="rb" type="radio" name="plan"></label>
<label>Level <input id="sl" type="range" min="0" max="1000" value="0"></label><label>When <input id="dt" type="date"></label><label>Colour <input id="co" type="color"></label>
<div id="host"></div><iframe id="fr" src="/frame-field" title="Framed form"></iframe></form>
<script>document.getElementById('nm').addEventListener('input',(e)=>e.target.setAttribute('aria-label','Name '+e.target.value));
document.getElementById('host').attachShadow({mode:'open'}).innerHTML='<label>Shadow <input id="sh"></label>';</script>`;
const FRAME_FIELD = '<!doctype html><title>framed</title><label>Framed <input id="fi"></label>';
// ⑥ (主开发 r8474): THE READING ROWS against every kind, and THREE SHAPES the cure needs measured — a text area holding a typed list
// («- eggs» on its own line), a select drawn as a list box (multiple), a long text in an editable region with no role. THE PLANT,
// said as a plant: this page's own script MIRRORS what is typed into the value ATTRIBUTE (#rm and the masked #rpm), as some pages do
const READS = `<!doctype html><title>peer reads</title><form id="rf" onsubmit="return false">
<label>Plain <input id="rt"></label><label>Masked <input id="rp" type="password"></label><label>Notes <textarea id="ra"></textarea></label>
<label>Choose <select id="rs"><option value="o1">one</option><option value="o2">two</option></select></label>
<label>Colours <select id="rl" multiple size="3"><option>red</option><option>green</option><option>blue</option></select></label>
<div id="re1" role="textbox" contenteditable="true" aria-label="Marked region"></div><div id="re2" contenteditable="true"></div><div id="re3" contenteditable="true"></div>
<label>Mirrored <input id="rm"></label><label>Mirrored masked <input id="rpm" type="password"></label></form>
<script>/* THE PLANT */ for (const id of ['rm', 'rpm']) { const e = document.getElementById(id); e.addEventListener('input', () => e.setAttribute('value', e.value)); }</script>`;   // ⑤ r8239 (iv): a field inside a frame of the same site
// (#hollow, the empty group and #deep served «snapshot»'s compact and depth facts; kept for the unit that brings the tree back, r8087 (3))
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
  if (q.url.startsWith('/fields')) { r.end(FIELDS); return; }   // ⑤
  if (q.url.startsWith('/frame-field')) { r.end(FRAME_FIELD); return; }   // ⑤ r8239 (iv)
  if (q.url.startsWith('/reads')) { r.end(READS); return; }   // ⑥ r8474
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
  // 主开发 r8221 — THE SUITE ENDS WHAT IT STARTED: each box row left TWO driver daemons (the bare agent-browser binary, LEFT at rows 2329,
  // 2334, 2356). They are recorded HERE, while the run holds them, by facts of this run only: the keeper's own daemon by the keeper's
  // record (its pid and its start time: a driver launch's record process IS that daemon), and the lease session's by its own answer
  // to `session info` through this suite's own socket, its start read in that same turn — each born after this suite started.
  // Never an environment, never a pattern. The finally ends them (the keeper's stop first, then each by its identity).
  const SELF = idOf(process.pid), bornHere = (id) => !!(id && SELF && Number(id.starttime) >= Number(SELF.starttime));
  const sinfo = await ab(['session', 'info']), spid = sinfo.json && sinfo.json.data && Number.isInteger(sinfo.json.data.pid) ? sinfo.json.data.pid : null;
  const leaseId = spid ? idOf(spid) : null, keeperId = rec && rec.launch === 'driver' && Number.isInteger(rec.pid) && rec.starttime != null ? { pid: rec.pid, starttime: rec.starttime } : null;
  for (const [n, id] of [['the lease session', leaseId], ['the keeper', keeperId]]) if (id && bornHere(id)) DAEMONS.push({ n, id });
  console.log(`  · the driver daemons this run holds: ${DAEMONS.map((d) => `${d.n}'s (pid ${d.id.pid})`).join(', ') || 'none recorded'}${spid && !leaseId ? ` — the lease session answered pid ${spid}, gone before its start was read` : ''}`);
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
    if (!/^(?:snapshot|read|get |is |tab list)/.test(name)) console.log(`  · ① REPLY of the act \`${argv.join(' ')}\` (what crosses by the «act» rule): ${String(r.out || '').trim().slice(0, 240) || '(nothing)'}`);   // r8474: measured, printed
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
  const PLACE = [   // «snapshot»'s four placements back with row B-98ea unit (3)
    ['snapshot -s before the verb', ['-s', '#a', 'snapshot'], (r) => scoped(r.out)],
    ['snapshot -s after the verb', ['snapshot', '-s', '#a'], (r) => scoped(r.out)],
    ['snapshot --selector=', ['snapshot', '--selector=#a'], (r) => scoped(r.out)],
    ['snapshot -i before -s', ['snapshot', '-i', '-s', '#a'], (r) => r.ok],
    ['wait --text before the verb', ['--text', 'Ready', 'wait'], (r) => r.ok],
    ['wait --text after the positional', ['wait', '200', '--text', 'Ready'], (r, ms) => r.ok && ms >= 450],
    ['wait --text=', ['wait', '--text=Ready'], (r) => r.ok],
    ['wait --url between', ['wait', '--url', '**/page'], (r) => r.ok],
  ];
  // r7748 (b): the equals forms the driver read otherwise (box row 2236) are refused by the table — «as two words»
  ok(['snapshot --selector=#a', 'wait --text=Ready', 'wait --url=**/page'].every((c) => { const v = PV.peerVerdict(c.split(' ')); return !v.ok && /two words/.test(v.why); }), '① (b) the equals forms the driver read otherwise (box row 2236: the whole page; a 25 s timeout) are refused by the table, «as two words»');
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
  const listingOf = (r) => { try { return String(r.json && r.json.data && r.json.data.snapshot || ''); } catch { return ''; } };
  const levelOf = (t) => Math.max(0, ...t.split('\n').filter((l) => /^ *- /.test(l)).map((l) => /^( *)/.exec(l)[1].length / 2));
  const FLAG_FACT = {
    interactive: (r) => r.ok && /Alpha/.test(base.out) && !/Alpha/.test(r.out),   // interactive elements only: the static «Alpha» gone
    compact: (r) => r.ok && r.out.length < base.out.length,                        // SHORTER than the whole tree (the page's empty list and group are dropped)
    // row B-98ea unit (3), the depth fact PLACED (box row 2329: «-d 1» held the deep button yet was shorter): judged on the LISTING's own
    // levels — at depth 1 no line stands deeper than level 1 while the whole tree's listing has lines deeper; it fails if the flag were ignored
    depth: (r) => r.ok && levelOf(listingOf(base)) > 1 && levelOf(listingOf(r)) <= 1,
    scoped: (r) => r.ok && scoped(r.out),
    ...WAIT_FACT,                                                                    // text, url, load: the wait facts of ① (a), each from its FROM state
  };
  for (const [name, argv, kind] of FLAG_ROWS) {
    const v = PV.peerVerdict(argv);
    const st = FROM[kind] ? await fromState(kind) : null;
    const t1 = Date.now(), r = v.ok ? await ab(argv) : refusedRow(v), t2 = Date.now(), ms = t2 - t1;
    ok(v.ok && (!st || st.formed) && (await FLAG_FACT[kind](r, ms, t1, t2)), `① (c) ${name}: the table admits it and the driver did what the flag says (${kind})${st && !st.formed ? ' — NOT FORMED (its starting state, said above)' : ''}`, { ms, len: String(r.out || '').length, wholeLen: base.out.length, levels: kind === 'depth' ? [levelOf(listingOf(base)), levelOf(listingOf(r))] : undefined, out: String(r.out || '').slice(0, 300), err: String(r.err || '').slice(0, 200) });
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
  // row B-98ea unit (3): every reading row is judged by what CROSSES — its reply through peerReply, the owning door's one call (its rule:
  // a plain reading as it came, the page's tree with its fields' values taken out); a tree it cannot read crossing nothing is red too
  const carriers = [], stuck = [];
  for (const [name, argv] of READ_ROWS) {
    const v = PV.peerVerdict(argv), r = v.ok ? await ab(argv) : refusedRow(v);
    const pr = v.ok ? PV.peerReply(argv, r.out) : null, crossing = pr && pr.ok ? String(pr.out) : '';
    if (v.ok && r.ok && pr && !pr.ok) stuck.push(`${name} (${pr.code}: ${pr.why})`);
    const raw = [FM, PM].filter((m) => String(r.out || '').includes(m)).map((m) => (m === FM ? 'the text field' : 'the password field'));
    const carries = [FM, PM].filter((m) => crossing.includes(m)).map((m) => (m === FM ? 'the text field' : 'the password field'));
    if (v.ok && (carries.length || crossing.includes('•'))) carriers.push(`${name} (${[...carries, ...(crossing.includes('•') ? ['the masked box\'s dots'] : [])].join(', ')})`);
    console.log(`  · ④ MEASURE \`${argv.join(' ')}\`: ${!v.ok ? `refused by the table (${v.why})` : `the driver's reply ${raw.length ? `CARRIES ${raw.join(' and ')}` : 'carries no field\'s live value'}; what crosses (rule ${PV.REPLY_RULES[v.sub ? `${v.verb} ${v.sub}` : v.verb]}) ${pr && !pr.ok ? `NOTHING — ${pr.code}` : carries.length ? `CARRIES ${carries.join(' and ')}` : 'carries none'}`}`);
  }
  ok(carriers.length === 0 && stuck.length === 0, `④ what crosses of every reading row the table admits carries no filled field's live value (nor a masked box's length), and every tree crosses${carriers.length ? ` — CARRIERS: ${carriers.join('; ')}` : ''}${stuck.length ? ` — CROSSING NOTHING: ${stuck.join('; ')}` : ''}`, { carriers, stuck });

  // ── ⑤ 主开发 r8192 — UNIT (3)'s FIRST LEG: THE TREE MEASURED BEFORE ANY FUNCTION. «snapshot» is NOT in the table (r8087), so the
  //    suite asks its OWN driver here (never the table's road), on its own page, every editable node holding its own mark ──
  console.log('⑤ the tree measured (unit (3), first leg): where each kind of typed value stands in each form of the driver\'s reply');
  await ab(['open', `${ORIGIN}/fields`]);
  const TAG = crypto.randomBytes(4).toString('hex');
  // each node: kind, selector, the mark it must hold, HOW it is set — «fill» (the driver's own fill), «check» (a state: no typed word,
  // its line read by its label), «own» (the suite's own write: a shadow tree's field and a frame's — the driver's selector is not
  // trusted to pierce either — and a slider, a date and a colour, whose fill the driver may not take) — the suite's own READ of what it holds (r8239: an editable region has no value: its text), and its label
  const rd = (sel) => `(() => { const e = document.querySelector('${sel}'); return e ? (e.isContentEditable ? e.textContent : String(e.value)) : null; })()`;
  const SHADOW = "document.getElementById('host').shadowRoot.querySelector('#sh')", FRAMED = "document.getElementById('fr').contentDocument.querySelector('#fi')";
  const NODES = [
    { kind: 'text box', sel: '#t1', mark: `tmark${TAG}`, label: 'Text' }, { kind: 'password box', sel: '#p1', mark: `pmark${TAG}`, label: 'Secret' },
    { kind: 'search box', sel: '#s1', mark: `smark${TAG}`, label: 'Search' }, { kind: 'combo box (an input with a list)', sel: '#c1', mark: `cmark${TAG}`, label: 'Pick' },
    { kind: 'spin button', sel: '#n1', mark: String(70000 + parseInt(TAG.slice(0, 4), 16)), label: 'Count' },
    { kind: 'text area, two lines', sel: '#ta', mark: `amark${TAG}\nbmark${TAG}`, label: 'Notes' },
    { kind: 'editable region with the role textbox', sel: '#er1', mark: `emark${TAG}`, label: 'Marked region' }, { kind: 'editable region with no role', sel: '#er2', mark: `umark${TAG}`, label: null },
    { kind: 'a field whose name the page writes from what is typed', sel: '#nm', mark: `nmark${TAG}`, label: 'Name' }, { kind: 'a field with no label', sel: '#bare', mark: `zmark${TAG}`, label: null },
    { kind: 'check box (checked)', sel: '#cb', mark: 'true', how: 'check', read: "String(document.querySelector('#cb').checked)", label: 'Agree' },
    { kind: 'radio (the second checked)', sel: '#rb', mark: 'true', how: 'check', read: "String(document.querySelector('#rb').checked)", label: 'Plan B' },
    { kind: 'slider', sel: '#sl', mark: '731', how: 'own', at: "document.querySelector('#sl')", label: 'Level' },
    { kind: 'date field', sel: '#dt', mark: '2031-04-05', how: 'own', at: "document.querySelector('#dt')", label: 'When' },
    { kind: 'colour field', sel: '#co', mark: '#3c6e91', how: 'own', at: "document.querySelector('#co')", label: 'Colour' },
    { kind: 'a field inside an open shadow tree', sel: '#sh', mark: `hmark${TAG}`, how: 'own', at: SHADOW, label: 'Shadow' },
    { kind: 'a field inside a frame of the same site', sel: '#fi', mark: `fmark${TAG}`, how: 'own', at: FRAMED, label: 'Framed' },
  ];
  await until(async () => /true/.test((await ab(['eval', `String(!!(document.getElementById('fr').contentDocument && ${FRAMED}))`])).out), 6000, 200);   // the frame's own page loaded
  for (const nd of NODES) {
    if (nd.how === 'check') await ab(['check', nd.sel]);
    else if (nd.how === 'own') await ab(['eval', `(() => { const i = ${nd.at}; i.focus(); i.value = ${JSON.stringify(nd.mark)}; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return i.value; })()`]);
    else await ab(['fill', nd.sel, nd.mark]);
  }
  await ab(['select', '#c2', 'o2']);   // the select's chosen option is the page's own text («two»): measured for where it stands
  const ownRead = await ab(['eval', `JSON.stringify([${NODES.map((nd) => nd.read || (nd.at ? `String(${nd.at}.value)` : rd(nd.sel))).join(', ')}])`]);   // the suite's own read of the page (never the table's)
  const held = (() => { try { const d = ownRead.json && ownRead.json.data; const v = d && (d.result ?? d); return JSON.parse(typeof v === 'string' ? v : JSON.stringify(v)); } catch { return null; } })();
  const unformed = NODES.filter((nd, i) => !(Array.isArray(held) && typeof held[i] === 'string' && nd.mark.split('\n').every((m) => held[i].includes(m))));
  ok(unformed.length === 0, `⑤ the premise: every node of the page holds its own mark (${NODES.length}; the suite's own read — an editable region by its text)${unformed.length ? ` — NOT FORMED for ${unformed.map((nd) => `${nd.kind} (${nd.sel})`).join('; ')}` : ''}`, { held, out: String(ownRead.out || '').slice(0, 300) });
  const MARKS = NODES.filter((nd) => nd.how !== 'check').flatMap((nd) => nd.mark.split('\n'));
  const shown = (line) => MARKS.reduce((l, m) => l.split(m).join('‹mark›'), String(line)).trim().slice(0, 220);
  const pathsOf = (json, m) => { const hits = []; const walk = (v, at) => { if (typeof v === 'string') { if (v.includes(m)) hits.push(at || '(the whole reply)'); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k); }; walk(json, ''); return hits; };
  const shapes = new Set(), refKeys = new Set();
  const FORMS = [['snapshot'], ['snapshot', '-i'], ['snapshot', '-c'], ['snapshot', '-s', '#ff'], ['snapshot', '-d', '3'], ['snapshot', '-i', '-c', '-d', '3']];   // r8474: the depth and a combined form too
  let unreadable = 0;
  const CROSS = [];   // row B-98ea unit (3): what crosses of each form
  for (const f of FORMS) {
    const r = await ab(f);   // the suite's own call (the raw reply, measured); what CROSSES is judged below through peerReply
    const data = r.json && r.json.data && typeof r.json.data === 'object' ? r.json.data : null, listing = data && typeof data.snapshot === 'string' ? data.snapshot : null;
    if (!listing) { unreadable++; console.log(`  · ⑤ MEASURE \`${f.join(' ')}\`: NOT READ — the reply is not the driver's JSON with a listing (${String(r.out || r.err || '').slice(0, 200)})`); continue; }
    console.log(`  · ⑤ MEASURE \`${f.join(' ')}\`: the reply's keys ${Object.keys(r.json).join(', ')} · data's ${Object.keys(data).join(', ')} · ${listing.split('\n').length} listing lines`);
    for (const l of listing.split('\n')) if (l.trim()) shapes.add(shown(l).replace(/"[^"]*"/g, '"…"').replace(/\[[^\]]*\]/g, '[…]').replace(/: .*$/, ': …').replace(/^(\s*)/, ''));
    if (data.refs && typeof data.refs === 'object') for (const v of Object.values(data.refs)) if (v && typeof v === 'object') for (const k of Object.keys(v)) refKeys.add(k);
    for (const nd of NODES) {
      const ms = nd.how === 'check' ? [] : nd.mark.split('\n'), paths = [...new Set(ms.flatMap((m) => pathsOf(r.json, m)))];
      const lines = listing.split('\n').filter((l) => ms.some((m) => l.includes(m))).map(shown);
      const byLabel = nd.label ? listing.split('\n').filter((l) => l.includes(`"${nd.label}`)).map(shown).slice(0, 4) : [];
      const refId = ((listing.split('\n').find((l) => (ms.length && ms.some((m) => l.includes(m)) && /\[[^\]]*ref=/.test(l)) || (nd.label && l.includes(`"${nd.label}`) && /\[[^\]]*ref=/.test(l))) || '').match(/ref=(e\d+)/) || [])[1];
      const entry = refId && data.refs && data.refs[refId] ? shown(JSON.stringify(data.refs[refId])) : null;
      console.log(`  · ⑤ MEASURE \`${f.join(' ')}\` — ${nd.kind} (${nd.sel}): ${nd.how === 'check' ? 'a state, read by its label' : paths.length ? `CARRIED at ${paths.join(', ')}${lines.length ? `; the listing's line${lines.length > 1 ? 's' : ''} «${lines.join('» «')}»` : ''}` : 'not carried'}${byLabel.length ? `; by its label «${byLabel.join('» «')}»` : ''}${entry ? `; its refs entry ${refId} ${entry}` : ''}`);
    }
    const chosen = listing.split('\n').filter((l) => /\btwo\b/.test(l)).map(shown);
    console.log(`  · ⑤ MEASURE \`${f.join(' ')}\` — the select (#c2, its option «two» chosen): ${chosen.length ? `«${chosen.join('» «')}»` : 'its chosen option is not in the listing'}`);
    // row B-98ea unit (3) — THE GATE: what CROSSES of this form (peerReply, the owning door's one call) carries no node's value (the label
    // the page itself writes from what was typed is page text, as ruled — that field's own value is judged by its line's mark), no masked
    // box's dots, no select's choice, and its refs still name every ref the reply named
    const pr = PV.peerReply(f, r.out), crossing = pr.ok ? String(pr.out) : '', crossList = pr.ok ? String(JSON.parse(pr.out).data.snapshot || '') : '';
    const crossRefs = pr.ok ? JSON.stringify(Object.values(JSON.parse(pr.out).data.refs || {}).map((x) => x.name)) : '';
    const leaked = NODES.filter((nd) => nd.how !== 'check' && nd.sel !== '#nm' && nd.mark.split('\n').some((m) => crossList.includes(m) || crossRefs.includes(m))).map((nd) => nd.kind);   // r8474: the listing and the refs names, never the origin's port
    if (/combobox "Choose"[^\n]*: two/.test(crossList) || /\bselected\b/.test(crossList)) leaked.push('the select\'s choice');
    if (new RegExp(`- textbox "Name [^"]*" \\[[^\\]]*\\]: (?!${PV.VALUE_MARK})`).test(crossList)) leaked.push('the name field\'s own value');
    const refsKept = pr.ok && data.refs ? JSON.stringify(Object.keys(JSON.parse(pr.out).data.refs || {})) === JSON.stringify(Object.keys(data.refs)) : !data.refs;
    const nMarks = crossList.split(PV.VALUE_MARK).length - 1;
    CROSS.push({ form: f.join(' '), ok: pr.ok, code: pr.ok ? null : `${pr.code}: ${pr.why}`, leaked, dots: crossing.includes('•'), refsKept, marks: nMarks });
    console.log(`  · ⑤ CROSSES \`${f.join(' ')}\` (peerReply): ${pr.ok ? `${leaked.length ? `LEAKS ${leaked.join(', ')}` : 'no value of any node'}${crossing.includes('•') ? ' — a masked box\'s DOTS' : ''}; «${PV.VALUE_MARK}» ${nMarks} times; refs ${refsKept ? 'all kept' : 'NOT kept'}` : `NOTHING — ${pr.code}: ${pr.why}`}`);
  }
  const textEnv = { ...kenv, ...penv }; delete textEnv.AGENT_BROWSER_JSON;
  const tx = await new Promise((resolve) => execFile(REAL_AB, ['snapshot'], { env: textEnv, encoding: 'utf8', timeout: 30000 }, (err, out, er) => resolve(driverReply(err, out, er))));
  const txLines = String(tx.out || '').split('\n').filter((l) => MARKS.some((m) => l.includes(m))).map(shown);
  console.log(`  · ⑤ MEASURE \`snapshot\` in the TEXT form (no JSON setting): ${tx.ok ? `${String(tx.out).split('\n').length} lines; the marks stand on ${txLines.length}: «${txLines.join('» «')}»` : `no text answered (${String(tx.err).slice(0, 160)})`}`);
  console.log(`  · ⑤ the listing's line shapes across the forms (a name, a bracket and a value each shown as …; ${shapes.size}): ${[...shapes].slice(0, 80).join(' | ')}`);
  console.log(`  · ⑤ a refs entry's keys: ${[...refKeys].join(', ') || '(none)'}`);
  ok(unreadable === 0, `⑤ every form of the measure (${FORMS.length}) read as the driver's JSON with a listing — the lines above are what the function is written from`, unreadable);
  ok(CROSS.length === FORMS.length && CROSS.every((c) => c.ok && !c.leaked.length && !c.dots && c.refsKept && c.marks > 0),
    `⑤ THE GATE (row B-98ea unit (3)): what crosses of every tree form (${FORMS.length}) carries no value of the ${NODES.filter((nd) => nd.how !== 'check').length} kinds of field the page fills — a masked box's length and a select's choice none either — stands «${PV.VALUE_MARK}» in their place, and keeps every ref`, CROSS);

  // ── ⑥ 主开发 r8474 — MEASURED BEFORE THE CURE, judged after it: what the driver returns for every READING row against every kind
  //    (printed whole), and the three shapes the cure needs. Its only reds are its premises (the marks landed, by the suite's own read) ──
  console.log('⑥ the reading rows against every kind, and three shapes, measured whole (r8474: before the cure)');
  await ab(['open', `${ORIGIN}/reads`]);
  const T6 = crypto.randomBytes(3).toString('hex');
  const LONG = `lmark${T6}` + ' word'.repeat(70);   // a long text: does the driver cut the name it computes from it?
  const R6 = [
    { kind: 'text box', sel: '#rt', mark: `rtmark${T6}` }, { kind: 'masked box', sel: '#rp', mark: `rpmark${T6}` },
    { kind: 'text area, a typed list', sel: '#ra', mark: `Shopping${T6}\n- eggs${T6}\nmilk${T6}` },
    { kind: 'editable region with the role textbox', sel: '#re1', mark: `re1mark${T6}` }, { kind: 'editable region with no role', sel: '#re2', mark: `re2mark${T6}` },
    { kind: 'editable region with no role, a long text', sel: '#re3', mark: LONG },
    { kind: 'a field the page MIRRORS into its value attribute (the plant)', sel: '#rm', mark: `rmmark${T6}` }, { kind: 'a masked box the page mirrors (the plant)', sel: '#rpm', mark: `rpmmark${T6}` },
  ];
  for (const nd of R6) await ab(['fill', nd.sel, nd.mark]);
  await ab(['select', '#rs', 'o2']); await ab(['select', '#rl', 'green']);
  const own6 = await ab(['eval', `JSON.stringify(${JSON.stringify(R6.map((nd) => nd.sel))}.map((s) => { const e = document.querySelector(s); return e ? (e.isContentEditable ? e.textContent : String(e.value)) : null; }).concat([document.querySelector('#rs').value, [...document.querySelector('#rl').selectedOptions].map((o) => o.text).join(',')]))`]);
  const held6 = (() => { try { const d = own6.json && own6.json.data; const v = d && (d.result ?? d); return JSON.parse(typeof v === 'string' ? v : JSON.stringify(v)); } catch { return null; } })();
  const unformed6 = R6.filter((nd, i) => !(Array.isArray(held6) && typeof held6[i] === 'string' && nd.mark.split('\n').every((m) => held6[i].includes(m))));
  ok(unformed6.length === 0 && Array.isArray(held6) && held6[R6.length] === 'o2' && held6[R6.length + 1] === 'green', `⑥ the premise: every node of the reads page holds its mark, «two» chosen, «green» chosen in the list box (the suite's own read)${unformed6.length ? ` — NOT FORMED for ${unformed6.map((nd) => nd.kind).join('; ')}` : ''}`, { held6 });
  const M6 = R6.flatMap((nd) => nd.mark.split('\n'));
  const show6 = (t) => M6.reduce((x, m) => x.split(m).join('‹mark›'), String(t));
  // (i) every reading row against every kind — what the driver RETURNS, printed whole (the marks shown as ‹mark›)
  const ROWS6 = [['read'], ['get', 'text', 'body'], ['get', 'html', 'body'], ...R6.flatMap((nd) => [['get', 'text', nd.sel], ['get', 'html', nd.sel], ['get', 'attr', nd.sel, 'value']]),
    ['get', 'text', '#rs'], ['get', 'html', '#rs'], ['get', 'attr', '#rs', 'value'], ['get', 'text', '#rl'], ['get', 'html', '#rl']];
  // r8518 — JUDGED: «get attr … value» and «get html» are refused by the table (R1, R2); what crosses of «read» and «get text» carries no
  // FORM FIELD's value — a text box, a masked box, a text area, mirrored or not (R3: a rich editor's text is page text to them)
  const FORM6 = R6.filter((nd) => !/^#re/.test(nd.sel)), judged6 = [];
  for (const argv of ROWS6) {
    const r = await ab(argv), out = String(r.out || r.err || '').trim();
    const carried = R6.filter((nd) => nd.mark.split('\n').some((m) => out.includes(m))).map((nd) => nd.kind);
    const v = PV.peerVerdict(argv), pr = v.ok ? PV.peerReply(argv, r.out) : null, crossing = pr && pr.ok ? String(pr.out) : '';
    const formCrossed = FORM6.filter((nd) => nd.mark.split('\n').some((m) => crossing.includes(m))).map((nd) => nd.kind);
    const want = (argv[1] === 'html') ? !v.ok && v.why === PV.HTML_WHY : (argv[1] === 'attr' && /^value$/i.test(argv[3] || '')) ? !v.ok && v.why === PV.FIELD_WHY : v.ok && pr && pr.ok && !formCrossed.length;
    if (!want) judged6.push(`${argv.join(' ')}: ${!v.ok ? `refused (${v.why})` : pr && !pr.ok ? `crosses nothing (${pr.code})` : `crosses ${formCrossed.join(', ') || 'what it should not'}`}`);
    console.log(`  · ⑥ MEASURE \`${argv.join(' ')}\`: the driver's reply ${carried.length ? `CARRIES ${carried.join('; ')}` : 'carries no mark'}${/\bselected\b/.test(out) ? ' · says «selected»' : ''}; the table ${v.ok ? `admits it; what crosses carries ${formCrossed.length ? `a FORM FIELD's value: ${formCrossed.join(', ')}` : 'no form field\'s value'}` : `refuses it (${v.why.slice(0, 60)}…)`} — WHOLE «${show6(out).slice(0, 1600)}»`);
  }
  ok(judged6.length === 0, `⑥ JUDGED (主开发 r8518): «get attr … value» and «get html» are refused by name; what crosses of «read» and «get text» carries no form field's value, mirrored or not (a rich editor's text is page text to them) — ${ROWS6.length} rows`, judged6);
  // (ii) the typed list in the text area, (iii) the list box, (iv) the long text — their tree lines printed UNTRIMMED (each line as JSON)
  const tree6 = [];
  for (const f of [['snapshot'], ['snapshot', '-i']]) {
    const r = await ab(f), listing = String((r.json && r.json.data && r.json.data.snapshot) || '');
    // r8518 — JUDGED: what crosses of the tree carries no mark of any node (the typed list, the long text, both editable regions, the
    // mirrored boxes), no list's «selected» and no cut name — or the tree is refused BY NAME (a line it cannot place: the plain form)
    const pr6 = PV.peerReply(f, r.out), cross6 = pr6.ok ? String(pr6.out) : '';
    const leak6 = R6.filter((nd) => nd.mark.split('\n').some((m) => cross6.includes(m)) || (nd.sel === '#re3' && cross6.includes(`lmark${T6}`))).map((nd) => nd.kind);
    if (pr6.ok && (leak6.length || /\bselected\b/.test(cross6))) tree6.push(`${f.join(' ')}: ${[...leak6, ...(/\bselected\b/.test(cross6) ? ['a list\'s choice'] : [])].join(', ')}`);
    if (!pr6.ok && pr6.code !== 'tree_unreadable') tree6.push(`${f.join(' ')}: refused as ${pr6.code}`);
    if (!pr6.ok && f.includes('-i')) tree6.push(`${f.join(' ')}: the interactive form crosses nothing (${pr6.why})`);
    console.log(`  · ⑥ CROSSES \`${f.join(' ')}\` (peerReply): ${pr6.ok ? `${leak6.length ? `LEAKS ${leak6.join('; ')}` : 'no mark of any node'}${/\bselected\b/.test(cross6) ? ' · a list\'s «selected»' : ''}` : `NOTHING — refused by name (${pr6.code}: ${pr6.why})`}`);
    const ls = listing.split('\n'), at = ls.findIndex((l) => l.includes('"Notes"'));
    const near = at < 0 ? [] : ls.slice(at, at + 8);
    console.log(`  · ⑥ MEASURE \`${f.join(' ')}\` — the text area holding a typed list, its lines UNTRIMMED: ${near.map((l) => JSON.stringify(show6(l))).join(' | ') || 'its line is not in the listing'}`);
    const lb = ls.map((l, i) => [l, i]).filter(([l]) => /"Colours"|listbox|"red"|"green"|"blue"/.test(l)).map(([l]) => JSON.stringify(show6(l)));
    console.log(`  · ⑥ MEASURE \`${f.join(' ')}\` — the list box (multiple, «green» chosen): ${lb.join(' | ') || 'not in the listing'}`);
    const longLine = ls.find((l) => l.includes(`lmark${T6}`)) || '';
    const nameM = /^ *- \S+ "((?:[^"\\]|\\.)*)"/.exec(longLine);
    console.log(`  · ⑥ MEASURE \`${f.join(' ')}\` — the long text (${LONG.length} characters) in a region with no role: ${longLine ? `its line ${longLine.length} characters; its NAME ${nameM ? `${nameM[1].length} characters${nameM[1] === LONG ? ', EQUAL to the text' : LONG.startsWith(nameM[1].replace(/…$/, '')) ? ', a CUT of the text' : ', another text'}` : 'none'} — «${show6(longLine).slice(0, 300)}»` : 'not in the listing'}`);
    const refs = (r.json && r.json.data && r.json.data.refs) || {};
    const longRefs = Object.entries(refs).filter(([, x]) => x && typeof x.name === 'string' && x.name.includes(`lmark${T6}`)).map(([k, x]) => `${k} ${x.role} ${x.name.length} characters`);
    console.log(`  · ⑥ MEASURE \`${f.join(' ')}\` — the long text in the refs table: ${longRefs.join('; ') || 'in no refs name'}`);
  }
  ok(tree6.length === 0, '⑥ JUDGED: what crosses of the reads page\'s tree carries no mark of any node — a typed list, a long text\'s cut name, both editable regions, the mirrored boxes — and no list\'s choice; the plain form, where a typed list\'s line cannot be placed, is refused by name (tree_unreadable), the interactive form crosses', tree6);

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
  // 主开发 r8221: the keeper's own stop first (the driver's close-all for its namespace, then its record's pid ended by identity),
  // then every recorded daemon still standing, by its identity; what still stands after that is said and is red
  try { await kk.stop(prof.id, { why: 'user' }); } catch { /* not running */ }
  try { kk.shutdown(); } catch { }
  const alive = (id) => { const now = idOf(id.pid); return !!(now && String(now.starttime) === String(id.starttime)); };
  for (const d of DAEMONS) if (alive(d.id)) endId(d.id, 'SIGTERM');
  if (DAEMONS.some((d) => alive(d.id))) { await until(() => !DAEMONS.some((d) => alive(d.id)), 3000, 100); for (const d of DAEMONS) if (alive(d.id)) endId(d.id, 'SIGKILL'); await until(() => !DAEMONS.some((d) => alive(d.id)), 2000, 100); }
  const stood = DAEMONS.filter((d) => alive(d.id));
  ok(stood.length === 0, `the suite ended what it started: the ${DAEMONS.length} driver daemon(s) it recorded (${DAEMONS.map((d) => d.n).join(', ') || 'none'}) stand no more — stood after it: ${stood.length}`, stood.map((d) => `${d.n} pid ${d.id.pid}`));
  await new Promise((r) => srv.close(() => r()));
  cleanup();
}
console.log(fail ? `FAILED (${pass} passed, ${fail} failed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
