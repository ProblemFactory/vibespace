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
//   ⑦ 主开发 r8543 — THE TREE's NEW SHAPE: only the interactive tree crosses, BUILT from the refs table (PV.treeOf); the plain,
//      compact, scoped and depth forms are refused by name (⑤ and ⑥ judge it). Measured on both pages' interactive replies: does every
//      real line name a ref (the function's own reader, PV.refLine), does the table hold exactly those refs, the NAME the table holds
//      for each kind (an editable region with the role combobox or searchbox, a button input and a select with no label added), the
//      state words the driver prints; JUDGED: what crosses; PRINTED: what an asker loses by the refused forms, measured.
//   ⑧ row B-98ea unit 2d's follow (主开发 r9750 (b), the offer accepted) — A REAL PICTURE on the keeper's HEADED launch: the driver types a
//      name and a secret into the suite's own page; a REAL mediator (src/server/cdp-mediator.js) mints the scope grant for that tab; the
//      PRODUCT's taker (its worker, a real socket, the real cover worker) takes it through that grant; this suite's own read of the
//      fields' boxes on the browser's own endpoint (never the taker's) and the picture's pixels: every pixel of each field's box is the
//      cover's; the calls the scope road let through are said. A picture not taken is RED with its reason (a scene that cannot form).
//   ⑧b UNIT 2e (主开发 r10255 line 10, r10432) — ONE PART through a real scope grant: the real driver's «snapshot -i» read by the
//      owning door's ONE reader, the part found and read back on the taker's session; a part apart TAKEN at its own size, a field's
//      own ref refused (picture_part_field), a part over a field's corner TAKEN with that field's pixels inside the crop the cover's.
//      r10717 (2): a MEASURE line — do the driver's ref numbers repeat for different parts across two snapshots of one tab (one part
//      added first between them)? Its positive control: two snapshots in a row with nothing between (SAME). Printed, never asserted.
// With no named driver it prints DRIVER.skip's sentence (the runner's NO READING), never a green; a scene that cannot form with a
// driver present is RED. Every child the suite starts (its Xvfb, its xclip, its loopback server) is its own and ends through the
// identity end. The lane BUILDS this suite and does not run its real-driver legs (r6912 line 7).
import { scratch, freePort, driverHome, DRIVER, freeDisplay, anchored } from './scratch.mjs';   // FIRST (§113)
import { socketPlaces, driverEnv } from './lib/keeper-record-ends.mjs';   // 主开发 r9818 (B-1279): every keeper of this suite on the run's own short socket folder; r10392: every start through THE ONE SCRUB
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';   // row B-98ea unit 2d (r10117): ④'s red, a copy of the verb table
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

// 主开发 r10392 (B-1279, lane bl-ci's print: a driver start outside the one scrub is counted by no law): EVERY START of this suite —
// the driver's version ask, the keeper's runtime and facts, each driver call, its Xvfb and its xclip — takes its environment from
// THE ONE SCRUB (scripts/lib/keeper-record-ends.mjs driverEnv): a home, a temp folder and a runtime folder of the run's own, the run's
// own socket folder (VIBESPACE_BROWSER_SOCKET_BASE), the runner's names dropped; the session's bus, displays, runtime and temp folder,
// and the caller's home, never handed. The display a start gets is the suite's OWN Xvfb (below), set after the scrub. No debt row.
const ROOT = scratch('peer-driver');
fs.rmSync(ROOT, { recursive: true, force: true });
const KH = path.join(ROOT, 'h'), KXD = path.join(ROOT, 'x'), KD = path.join(ROOT, 'data'), KT = path.join(ROOT, 't');
for (const d of [KH, KXD, KD, KT]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const BASE_ENV = driverEnv({ ...process.env }, { roots: [ROOT], tmp: KT, xdg: KXD, home: KH, runnerNames: false });
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: BASE_ENV }).trim() : null; } catch { }
if (!ver) { console.error(`SKIPPED: ${DRIVER.skip} no agent-browser on PATH (PATH=${BASE_ENV.PATH || ''})`); process.exit(2); }
const onPath = (name) => { for (const d of String(BASE_ENV.PATH || '').split(':')) { const f = path.join(d, name); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch { } } return null; };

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
<label>Mirrored <input id="rm"></label><label>Mirrored masked <input id="rpm" type="password"></label>
<div id="re4" role="combobox" contenteditable="true"></div><div id="re5" role="searchbox" contenteditable="true"></div><input id="rbi" type="button" value="Press here">
<select id="rsn"><option>first</option><option>second</option></select></form>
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
  if (q.url.startsWith('/part')) { r.end('<!doctype html><title>part</title><style>input,textarea{margin:8px;color:#e00;background:#ffe;font:18px sans-serif}button{font:16px sans-serif}</style><p id="qw">The page\'s own words</p><input id="qname" aria-label="Part name"><textarea id="qnote" aria-label="Part note"></textarea><br><button id="qapart">Apart</button><button id="qover" style="position:absolute;margin:0">Over the note</button><script>const t = document.getElementById(\'qnote\').getBoundingClientRect(), o = document.getElementById(\'qover\'); o.style.left = (t.right + scrollX - 24) + \'px\'; o.style.top = (t.bottom + scrollY - 12) + \'px\';</script>'); return; }   // ⑧b (unit 2e)
  if (q.url.startsWith('/picture')) { r.end('<!doctype html><title>picture</title><style>input,textarea,select{margin:8px;color:#e00;background:#ffe;font:18px sans-serif}</style><p id="pw">The page\'s own words</p><input id="pname"><input id="ppw" type="password"><textarea id="pnote"></textarea><select id="psel"><option>one choice</option></select>'); return; }   // ⑧ (unit 2d's follow)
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
const kenv = { ...BASE_ENV, ...(DISP ? { DISPLAY: DISP } : {}), TMPDIR: KT };   // the scrub's home and runtime folder (KH, KXD); the suite's own display; the run's own temp folder named LAST (the scrub judge reads the last setter)
const quiet = { log() { }, warn() { }, error() { } };
const KEY = 'bk-0000be98';
const kk = Kk.create({ ...socketPlaces(), dataDir: KD, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY]),
  runtime: Ff.createBrowserRuntime({ env: kenv, tmpDir: KT }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3 });
const prof = kk.createProfile({ label: 'Peer measure' }, { owner: { kind: 'instance', id: null } });
const L = await keeperLaunch({ kk, profileId: prof.id, browserKey: KEY, base: kenv, home: KH });   // scripts/lib/peer-driver-premise.mjs — read by scripts/test-browser-peer-driver-premise.mjs over the fake driver
const launched = !!(L.v && L.v.state === 'ready'); if (!launched) ok(false, 'THE KEEPER launched the scratch profile (a scene that cannot form with a driver present is red)', L.why);
const rec = launched ? L.rec : null;
const penv = launched ? L.penv : null;   // the DOOR's answer for this agent, laid by the CLI's own rule (主开发 r15556) — never a field of the record (box row 2033), never pairs built here
ok(!!penv, `the keeper's launch stands and the door answers its agent an environment (driver ${ver})`, launched ? (L.why || null) : null);
if (penv) ok(rec.webmcpOff === true && penv.AGENT_BROWSER_NO_WEBMCP === '1', 'row B-4112: the browser was launched with the WebMCP pair (its record says so) and the agent\'s commands carry the same pair — a session whose first call lacks it is attached anew at each change of speaker (box row 3754)', { stamp: rec.webmcpOff ?? null, agent: penv.AGENT_BROWSER_NO_WEBMCP ?? null });
const ab = (args, timeout = 30000) => new Promise((resolve) => execFile(REAL_AB, args, { env: { ...kenv, ...penv, TMPDIR: KT }, encoding: 'utf8', timeout }, (err, out, er) => resolve(driverReply(err, out, er))));   // the reply as both suites read it
// r10808 (part eight b's cross): THE PIXELS COUNTED BY COLOUR, by the picture's OWN channels — a capture of the real driver can decode
// with 3 (an RGB PNG) or 4 (RGBA); grey is the cover's colour in those channels (alpha 255 where there is one). Every other colour counted,
// the top three said; never a picture kept. The rectangle in the picture's device px, (ox, oy) taken off (a crop's own origin); `but` a
// rectangle in the same space left out (the button's own pixels: the crop but the note)
function colourCount(img, x0, y0, x1, y1, grey, ox = 0, oy = 0, but = null) {
  const others = new Map(); let n = 0, g = 0;
  if (img) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (but && x >= but.x0 && x < but.x1 && y >= but.y0 && y < but.y1) continue;
    const px = x - ox, py = y - oy; if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
    n++; const o = (py * img.width + px) * img.channels, a = img.channels === 4 ? img.pixels[o + 3] : 255;
    if (img.pixels[o] === grey[0] && img.pixels[o + 1] === grey[1] && img.pixels[o + 2] === grey[2] && a === 255) g++;
    else { const k = [img.pixels[o], img.pixels[o + 1], img.pixels[o + 2], ...(img.channels === 4 ? [a] : [])].join(','); others.set(k, (others.get(k) || 0) + 1); }
  }
  return { channels: img ? img.channels : 0, n, grey: g, top: [...others.entries()].sort((p, q) => q[1] - p[1]).slice(0, 3) };
}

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
  // row B-98ea unit 2d C4a: «screenshot» is never the DRIVER's verb for a linked asker — the owning door takes the picture on the holder's
  // scoped road (src/server/browser-picture-take.js; its facts measured by F1–F3 on this suite's measure branch), so it has no driver case here
  const untried = rows.filter((x) => !seen.has(x) && !/^dialog (?:accept|dismiss)$/.test(x) && x !== 'screenshot');   // the two dialog rows: their own cases below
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
  const PLACE = [   // «snapshot» back with row B-98ea unit (3) in its interactive form only (主开发 r8543: the scoped form is refused by name)
    ['snapshot -i after the verb', ['snapshot', '-i'], (r) => r.ok],
    ['snapshot -s (refused by name)', ['snapshot', '-i', '-s', '#a'], (r) => scoped(r.out)],
    ['wait --text before the verb', ['--text', 'Ready', 'wait'], (r) => r.ok],
    ['wait --text after the positional', ['wait', '200', '--text', 'Ready'], (r, ms) => r.ok && ms >= 450],
    ['wait --text=', ['wait', '--text=Ready'], (r) => r.ok],
    ['wait --url between', ['wait', '--url', '**/page'], (r) => r.ok],
  ];
  // r7748 (b): the equals forms the driver read otherwise (box row 2236) are refused by the table — «as two words»
  const selEq = PV.peerVerdict(['snapshot', '--selector=#a']);
  ok(['wait --text=Ready', 'wait --url=**/page'].every((c) => { const v = PV.peerVerdict(c.split(' ')); return !v.ok && /two words/.test(v.why); }) && !selEq.ok && selEq.why === PV.TREE_FORM_WHY, '① (b) the equals forms the driver read otherwise (box row 2236: the whole page; a 25 s timeout) are refused by the table, «as two words» — the scoped tree by name since r8543');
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
  // row B-98ea unit 2d (int361's box row 2847 at 47d24ef57, r10107 / r10117, placed by lane lg-vault-file): a row on the PICTURE road
  // (REPLY_RULES «picture» — the screenshot) never crosses as text by its own law: its refusal as text IS that law, not a tree that could
  // not cross — judged so here; a picture crossing as text is a CARRIER; its covered pixels are ⑧'s
  const judgeRow = (Pm, name, argv, v, r) => {
    const pr = v.ok ? Pm.peerReply(argv, r.out) : null, crossing = pr && pr.ok ? String(pr.out) : '';
    const picture = v.ok && Pm.REPLY_RULES[v.sub ? `${v.verb} ${v.sub}` : v.verb] === 'picture';
    const carries = [FM, PM].filter((m) => crossing.includes(m)).map((m) => (m === FM ? 'the text field' : 'the password field'));
    const as = [...carries, ...(crossing.includes('•') ? ['the masked box\'s dots'] : []), ...(picture && pr && pr.ok ? ['a picture crossing as text'] : [])];
    return { pr, picture, carries, stuck: v.ok && r.ok && pr && !pr.ok && !(picture && pr.code === 'peer_verb_refused') ? `${name} (${pr.code}: ${pr.why})` : null, carrier: v.ok && as.length ? `${name} (${as.join(', ')})` : null };
  };
  const carriers = [], stuck = [], pictureRows = [];
  let shot = null;
  for (const [name, argv] of READ_ROWS) {
    const v = PV.peerVerdict(argv), r = v.ok ? await ab(argv) : refusedRow(v);
    const j = judgeRow(PV, name, argv, v, r), pr = j.pr, carries = j.carries;
    if (j.stuck) stuck.push(j.stuck);
    if (j.carrier) carriers.push(j.carrier);
    if (j.picture) { pictureRows.push(name); if (!shot) shot = { name, argv, r }; }
    const raw = [FM, PM].filter((m) => String(r.out || '').includes(m)).map((m) => (m === FM ? 'the text field' : 'the password field'));
    console.log(`  · ④ MEASURE \`${argv.join(' ')}\`: ${!v.ok ? `refused by the table (${v.why})` : `the driver's reply ${raw.length ? `CARRIES ${raw.join(' and ')}` : 'carries no field\'s live value'}; what crosses (rule ${PV.REPLY_RULES[v.sub ? `${v.verb} ${v.sub}` : v.verb]}) ${pr && !pr.ok ? (j.picture && pr.code === 'peer_verb_refused' ? 'NOTHING as text — the picture road\'s own law (its covered pixels: ⑧)' : `NOTHING — ${pr.code}`) : carries.length ? `CARRIES ${carries.join(' and ')}` : 'carries none'}`}`);
  }
  // ITS RED (r10117): a copy of the verb table whose picture road lets the screenshot's reply cross as text — ④ names it a carrier
  const REPO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const PVSRC = fs.readFileSync(path.join(REPO_DIR, 'src/browser-peer-verbs.js'), 'utf8');
  const RED_PIC = mutantCopies('peer-driver-pic', REPO_DIR).load('src/browser-peer-verbs.js', anchored(PVSRC, "  if (rule === 'picture') return { ok: false, code: 'peer_verb_refused', why: PICTURE_TEXT_WHY };", '', 'picture as text'), 'picture-as-text');
  const redJ = shot ? judgeRow(RED_PIC, shot.name, shot.argv, RED_PIC.peerVerdict(shot.argv), shot.r) : null;
  ok(!!redJ && !!redJ.carrier && !redJ.stuck, `④ RED (a copy of the verb table that lets the picture cross as text): the screenshot row is named a CARRIER${redJ && redJ.carrier ? ` — ${redJ.carrier}` : ' — NOT FORMED (no picture row read)'} — ④ reads it`, redJ && { carrier: redJ.carrier, stuck: redJ.stuck });
  ok(carriers.length === 0 && stuck.length === 0, `④ what crosses of every reading row the table admits carries no filled field's live value (nor a masked box's length), and every tree crosses (the picture road's rows judged by its own law — never as text: ${pictureRows.join(', ') || 'none'})${carriers.length ? ` — CARRIERS: ${carriers.join('; ')}` : ''}${stuck.length ? ` — CROSSING NOTHING: ${stuck.join('; ')}` : ''}`, { carriers, stuck });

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
  const CROSS = [], P5 = {};   // row B-98ea unit (3): what crosses of each form; ⑦ reads the plain and the interactive replies again
  for (const f of FORMS) {
    const r = await ab(f);   // the suite's own call (the raw reply, measured); what CROSSES is judged below through peerReply
    if (f.length === 1) P5.plain = r; else if (f.length === 2 && f[1] === '-i') P5.inter = r;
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
    const refsKept = pr.ok && data.refs ? JSON.stringify(Object.keys(JSON.parse(pr.out).data.refs || {}).sort()) === JSON.stringify(Object.keys(data.refs).sort()) : !data.refs;
    const nMarks = crossList.split(PV.VALUE_MARK).length - 1;
    CROSS.push({ form: f.join(' '), interactive: f.length === 2 && f[1] === '-i', ok: pr.ok, code: pr.ok ? null : pr.code, why: pr.ok ? null : pr.why, leaked, dots: crossing.includes('•'), refsKept, marks: nMarks });
    console.log(`  · ⑤ CROSSES \`${f.join(' ')}\` (peerReply): ${pr.ok ? `${leaked.length ? `LEAKS ${leaked.join(', ')}` : 'no value of any node'}${crossing.includes('•') ? ' — a masked box\'s DOTS' : ''}; «${PV.VALUE_MARK}» ${nMarks} times; refs ${refsKept ? 'all kept' : 'NOT kept'}` : `NOTHING — ${pr.code}: ${pr.why}`}`);
  }
  P5.read = await ab(['read']);   // ⑦: what «read» gives of the same page (the road for its text)
  const textEnv = { ...kenv, ...penv, TMPDIR: KT }; delete textEnv.AGENT_BROWSER_JSON;
  const tx = await new Promise((resolve) => execFile(REAL_AB, ['snapshot'], { env: textEnv, encoding: 'utf8', timeout: 30000 }, (err, out, er) => resolve(driverReply(err, out, er))));
  const txLines = String(tx.out || '').split('\n').filter((l) => MARKS.some((m) => l.includes(m))).map(shown);
  console.log(`  · ⑤ MEASURE \`snapshot\` in the TEXT form (no JSON setting): ${tx.ok ? `${String(tx.out).split('\n').length} lines; the marks stand on ${txLines.length}: «${txLines.join('» «')}»` : `no text answered (${String(tx.err).slice(0, 160)})`}`);
  console.log(`  · ⑤ the listing's line shapes across the forms (a name, a bracket and a value each shown as …; ${shapes.size}): ${[...shapes].slice(0, 80).join(' | ')}`);
  console.log(`  · ⑤ a refs entry's keys: ${[...refKeys].join(', ') || '(none)'}`);
  ok(unreadable === 0, `⑤ every form of the measure (${FORMS.length}) read as the driver's JSON with a listing — the lines above are what the function is written from`, unreadable);
  ok(CROSS.length === FORMS.length && CROSS.every((c) => (c.interactive ? c.ok && !c.leaked.length && !c.dots && c.refsKept && c.marks > 0 : !c.ok && c.why === PV.TREE_FORM_WHY)),
    `⑤ THE GATE (row B-98ea unit (3), 主开发 r8543): the interactive tree crosses BUILT from the refs table — no value of the ${NODES.filter((nd) => nd.how !== 'check').length} kinds of field the page fills, no masked box's length, no select's choice, every ref the reply held kept; the other ${FORMS.length - 1} forms (plain, compact, scoped, depth, combined) are refused by name with the road`, CROSS);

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
  // ⑦'s kinds on the same page (主开发 r8543): an editable region with the role combobox and one with the role searchbox (two typed
  // lines each, no label), a button input, a select with no label (its choice made) — what NAME the table holds for each
  const R7 = [{ kind: 'editable region with the role combobox, two typed lines', sel: '#re4', mark: `re4a${T6}\nre4b${T6}` },
    { kind: 'editable region with the role searchbox, two typed lines', sel: '#re5', mark: `re5a${T6}\nre5b${T6}` }];
  for (const nd of R7) await ab(['fill', nd.sel, nd.mark]);
  await ab(['select', '#rsn', 'second']);
  const own7 = await ab(['eval', `JSON.stringify(${JSON.stringify(R7.map((nd) => nd.sel))}.map((s) => { const e = document.querySelector(s); return e ? e.textContent : null; }).concat([document.querySelector('#rsn').value]))`]);
  const held7 = (() => { try { const d = own7.json && own7.json.data; const v = d && (d.result ?? d); return JSON.parse(typeof v === 'string' ? v : JSON.stringify(v)); } catch { return null; } })();
  const unformed7 = R7.filter((nd, i) => !(Array.isArray(held7) && typeof held7[i] === 'string' && nd.mark.split('\n').every((m) => held7[i].includes(m))));
  ok(unformed7.length === 0 && Array.isArray(held7) && held7[R7.length] === 'second', `⑦ the premise: both editable regions with a role hold their two typed lines, «second» chosen in the select with no label (the suite's own read)${unformed7.length ? ` — NOT FORMED for ${unformed7.map((nd) => nd.kind).join('; ')}` : ''}`, { held7 });
  const own6 = await ab(['eval', `JSON.stringify(${JSON.stringify(R6.map((nd) => nd.sel))}.map((s) => { const e = document.querySelector(s); return e ? (e.isContentEditable ? e.textContent : String(e.value)) : null; }).concat([document.querySelector('#rs').value, [...document.querySelector('#rl').selectedOptions].map((o) => o.text).join(',')]))`]);
  const held6 = (() => { try { const d = own6.json && own6.json.data; const v = d && (d.result ?? d); return JSON.parse(typeof v === 'string' ? v : JSON.stringify(v)); } catch { return null; } })();
  const unformed6 = R6.filter((nd, i) => !(Array.isArray(held6) && typeof held6[i] === 'string' && nd.mark.split('\n').every((m) => held6[i].includes(m))));
  ok(unformed6.length === 0 && Array.isArray(held6) && held6[R6.length] === 'o2' && held6[R6.length + 1] === 'green', `⑥ the premise: every node of the reads page holds its mark, «two» chosen, «green» chosen in the list box (the suite's own read)${unformed6.length ? ` — NOT FORMED for ${unformed6.map((nd) => nd.kind).join('; ')}` : ''}`, { held6 });
  const M6 = R6.flatMap((nd) => nd.mark.split('\n')), M7 = R7.flatMap((nd) => nd.mark.split('\n'));
  const show6 = (t) => [...M6, ...M7].reduce((x, m) => x.split(m).join('‹mark›'), String(t));
  // (i) every reading row against every kind — what the driver RETURNS, printed whole (the marks shown as ‹mark›)
  const ROWS6 = [['read'], ['get', 'text', 'body'], ['get', 'html', 'body'], ...R6.flatMap((nd) => [['get', 'text', nd.sel], ['get', 'html', nd.sel], ['get', 'attr', nd.sel, 'value']]),
    ['get', 'text', '#rs'], ['get', 'html', '#rs'], ['get', 'attr', '#rs', 'value'], ['get', 'text', '#rl'], ['get', 'html', '#rl']];
  // r8518 — JUDGED: «get attr … value» and «get html» are refused by the table (R1, R2); what crosses of «read» and «get text» carries no
  // FORM FIELD's value — a text box, a masked box, a text area, mirrored or not (R3: a rich editor's text is page text to them)
  const FORM6 = R6.filter((nd) => !/^#re/.test(nd.sel)), judged6 = [], P6 = {};
  for (const argv of ROWS6) {
    const r = await ab(argv), out = String(r.out || r.err || '').trim();
    if (argv.length === 1 && argv[0] === 'read') P6.read = r;   // ⑦: the road for the page's text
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
    if (f.length === 1) P6.plain = r; else P6.inter = r;
    // r8518 — JUDGED: what crosses of the tree carries no mark of any node (the typed list, the long text, both editable regions, the
    // mirrored boxes), no list's «selected» and no cut name — or the tree is refused BY NAME (a line it cannot place: the plain form)
    const pr6 = PV.peerReply(f, r.out), cross6 = pr6.ok ? String(pr6.out) : '';
    const leak6 = R6.filter((nd) => nd.mark.split('\n').some((m) => cross6.includes(m)) || (nd.sel === '#re3' && cross6.includes(`lmark${T6}`))).map((nd) => nd.kind);
    if (pr6.ok && (leak6.length || /\bselected\b/.test(cross6))) tree6.push(`${f.join(' ')}: ${[...leak6, ...(/\bselected\b/.test(cross6) ? ['a list\'s choice'] : [])].join(', ')}`);
    if (!f.includes('-i') && (pr6.ok || pr6.why !== PV.TREE_FORM_WHY)) tree6.push(`${f.join(' ')}: the plain form is not refused by name (${pr6.ok ? 'it crosses' : pr6.why})`);   // r8543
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
  ok(tree6.length === 0, '⑥ JUDGED: what crosses of the reads page\'s interactive tree carries no mark of any node — a typed list, a long text\'s cut name, both editable regions, the mirrored boxes — and no list\'s choice; the plain form is refused by name with the road (主开发 r8543)', tree6);

  // ── ⑦ 主开发 r8543 — THE TREE's NEW SHAPE: what crosses is BUILT from the refs table (PV.treeOf); a listing line gives only closed
  //    words, and only when it names a ref the table holds with its role. MEASURED on the two pages' interactive replies above (⑤ the
  //    fields page, ⑥ the reads page, every kind filled): (a) does every real line name a ref (PV.refLine, the function's own reader);
  //    (b) does the table hold exactly those refs; (c) the NAME the table holds for each kind; (d) the state words the driver prints;
  //    JUDGED (e) what crosses; PRINTED (f) what an asker loses by the refused forms, measured ──
  console.log('⑦ the interactive tree built from the refs table (主开发 r8543): its premises on the real driver, what crosses, what the refused forms cost');
  const show7 = (t) => [...MARKS, ...M6, ...M7].reduce((x, m) => x.split(m).join('‹mark›'), String(t));
  const dataOf = (r) => (r && r.json && r.json.data && typeof r.json.data === 'object' ? r.json.data : null);
  const PAGES7 = [
    { page: 'the fields page', P: P5, marks: MARKS, nodes: NODES.filter((nd) => nd.how !== 'check').map((nd) => ({ kind: nd.kind, marks: nd.mark.split('\n'), label: nd.label, pageWritten: nd.sel === '#nm' })), choices: ['two'] },
    { page: 'the reads page', P: P6, marks: [...M6, ...M7], nodes: [...R6, ...R7].map((nd) => ({ kind: nd.kind, marks: nd.mark.split('\n'), label: null, pageWritten: false })), choices: ['two', 'second'] },
  ];
  const states7 = new Map(), premise7 = [], cross7 = [];
  for (const { page, P, marks, nodes, choices } of PAGES7) {
    const d = dataOf(P.inter), listing = d && typeof d.snapshot === 'string' ? d.snapshot : null, refs = (d && d.refs && typeof d.refs === 'object') ? d.refs : {};
    if (!listing) { premise7.push(`${page}: no interactive listing`); console.log(`  · ⑦ ${page}: NOT READ — no interactive listing (${String((P.inter && (P.inter.out || P.inter.err)) || '').slice(0, 160)})`); continue; }
    const lines = listing.split('\n'), typed = (l) => marks.some((m) => l.includes(m)), read7 = (l) => PV.refLine(l, refs);
    // (a) / (b)
    const unread = lines.filter((l) => l.trim() && !read7(l) && !typed(l)), named = new Map();
    for (const l of lines) { const x = read7(l); if (x) for (const { ref } of x.named) named.set(ref, (named.get(ref) || 0) + 1); }
    const tableOnly = Object.keys(refs).filter((k) => !named.has(k)), twice = [...named].filter(([, n]) => n > 1).map(([k]) => k);
    console.log(`  · ⑦ (a)(b) ${page} (snapshot -i): ${lines.length} listing lines — ${lines.filter((l) => read7(l)).length} name a ref the table holds with their role, ${lines.filter(typed).length} carry a typed value, ${unread.length} neither${unread.length ? `: ${unread.slice(0, 8).map((l) => JSON.stringify(show7(l))).join(' | ')}` : ''}; the refs table holds ${Object.keys(refs).length} refs, ${tableOnly.length} of them named by no line${tableOnly.length ? ` (${tableOnly.join(', ')})` : ''}; refs named twice: ${twice.length ? twice.join(', ') : 'none'}`);
    if (unread.length) premise7.push(`${page}: ${unread.length} real line(s) name no ref the function reads`);
    if (tableOnly.length) premise7.push(`${page}: the table holds ${tableOnly.length} ref(s) no line names`);
    // (c) the NAME the table holds for each kind
    for (const nd of nodes) {
      const inTable = Object.entries(refs).filter(([, x]) => x && typeof x.name === 'string' && nd.marks.some((m) => x.name.includes(m)));
      const own = lines.find((l) => nd.marks.some((m) => l.includes(m)) && read7(l)) || (nd.label ? lines.find((l) => l.includes(`"${nd.label}"`) && read7(l)) : null);
      const ref = own ? read7(own).named[0].ref : null;
      console.log(`  · ⑦ (c) ${page} — ${nd.kind}: ${ref ? `its ref ${ref}, role ${refs[ref].role}, the table's NAME ${JSON.stringify(show7(refs[ref].name)).slice(0, 140)}` : 'no line carrying its value names a ref'}${inTable.length ? ` — its typed value stands IN THE TABLE: ${inTable.map(([k, x]) => `${k} (${x.role}) ${JSON.stringify(show7(x.name)).slice(0, 100)}`).join('; ')}` : ''}`);
    }
    const noLabel = Object.entries(refs).filter(([, x]) => x && x.role === 'combobox' && choices.includes(x.name));
    if (choices.length) console.log(`  · ⑦ (c) ${page} — the selects' NAMES in the table: ${Object.entries(refs).filter(([, x]) => x && x.role === 'combobox').map(([k, x]) => `${k} ${JSON.stringify(show7(x.name))}`).join('; ') || 'none'}${noLabel.length ? ' — A CHOICE AS A NAME' : ''}; the button input: ${Object.entries(refs).filter(([, x]) => x && x.role === 'button').map(([k, x]) => `${k} ${JSON.stringify(x.name)}`).join('; ') || 'not in the table'}`);
    // (d) the words the driver prints in a line's brackets (ref aside), in the interactive and the plain form
    for (const [form, r] of [['interactive', P.inter], ['plain', P.plain]]) {
      const ls = String((dataOf(r) && dataOf(r).snapshot) || '');
      for (const l of ls.split('\n')) { if (typed(l)) continue; for (const b of l.matchAll(/\[([^\]]*)\]/g)) for (const w of b[1].split(',').map((x) => x.trim()).filter((x) => x && !/^ref=e\d+$/.test(x))) states7.set(w, (states7.get(w) || new Set()).add(form)); }
      for (const l of ls.split('\n')) { if (typed(l)) continue; const x = read7(l); if (x) { const after = l.slice(l.indexOf(`ref=${x.named[0].ref}]`) + `ref=${x.named[0].ref}]`.length).replace(/:.*$/, '').trim(); if (after) states7.set(`after the bracket: ${after}`, (states7.get(`after the bracket: ${after}`) || new Set()).add(form)); } }
    }
    // (e) WHAT CROSSES: built from the table — no typed value of any kind (a label the page writes from what was typed is page text, as
    // ruled), no masked box's dots, no list's choice (no «selected», no select's chosen option as a name), and every ref the listing names
    const pr = PV.peerReply(['snapshot', '-i'], P.inter.out), out = pr.ok ? JSON.parse(pr.out).data : null;
    const crossText = out ? `${out.snapshot}\n${JSON.stringify(out.refs || {})}` : '';
    const leaked = nodes.filter((nd) => !nd.pageWritten && nd.marks.some((m) => crossText.includes(m))).map((nd) => nd.kind);
    if (/\bselected\b/.test(crossText)) leaked.push('a list\'s «selected»');
    if (crossText.includes('•')) leaked.push('a masked box\'s dots');
    for (const c of choices) if (crossText.includes(JSON.stringify(c))) leaked.push(`a select's choice «${c}»`);
    const keptAll = out ? JSON.stringify(Object.keys(out.refs || {}).sort()) === JSON.stringify([...named.keys()].sort()) : false;
    if (!pr.ok || leaked.length || !keptAll) cross7.push(`${page}: ${!pr.ok ? `crosses nothing (${pr.code}: ${pr.why})` : `${leaked.join(', ') || ''}${keptAll ? '' : ' — refs NOT all kept'}`}`);
    console.log(`  · ⑦ (e) ${page} CROSSES (peerReply, snapshot -i): ${pr.ok ? `${out.snapshot.split('\n').length} lines, ${Object.keys(out.refs || {}).length} refs (every ref a line names: ${keptAll ? 'yes' : 'NO'}); «${PV.VALUE_MARK}» ${out.snapshot.split(PV.VALUE_MARK).length - 1} times${leaked.length ? `; LEAKS ${leaked.join(', ')}` : '; no typed value, no choice'} — WHOLE «${show7(out.snapshot).slice(0, 2400)}»` : `NOTHING — ${pr.code}: ${pr.why}`}`);
    // (f) WHAT THE REFUSED FORMS COST, measured: the plain tree against the built one, and what «read» gives of the same page
    const plain = String((dataOf(P.plain) && dataOf(P.plain).snapshot) || ''), plainLines = plain.split('\n').filter((l) => l.trim());
    const roleOf = (l) => (/^ *- ([A-Za-z][\w-]*)/.exec(l) || [])[1] || null;
    const builtRoles = new Set((out ? out.snapshot.split('\n') : []).map(roleOf).filter(Boolean)), lost = new Map();
    for (const l of plainLines) { const r0 = roleOf(l); if (r0 && !builtRoles.has(r0)) lost.set(r0, (lost.get(r0) || 0) + 1); }
    const words = [...new Set(plainLines.filter((l) => !typed(l) && !read7(l)).map((l) => (/^ *- [A-Za-z][\w-]* "((?:[^"\\]|\\.)*)"/.exec(l) || [])[1]).filter((w) => w && w.trim()))];
    const readText = String((dataOf(P.read) && (dataOf(P.read).content ?? dataOf(P.read).text)) || P.read && P.read.out || '').replace(/\s+/g, ' ');
    const unreadWords = words.filter((w) => !readText.includes(w.replace(/\s+/g, ' ').trim()));
    console.log(`  · ⑦ (f) ${page} — WHAT THE REFUSED FORMS COST: the plain tree ${plainLines.length} lines (${Buffer.byteLength(plain)} bytes), the driver's interactive listing ${lines.length} lines (${Buffer.byteLength(listing)} bytes), the tree that crosses ${out ? out.snapshot.split('\n').length : 0} lines (${out ? Buffer.byteLength(out.snapshot) : 0} bytes); roles only the plain tree prints: ${[...lost].map(([r0, n]) => `${r0} ×${n}`).join(', ') || 'none'}; the page's own words on the plain tree's other lines: ${words.length}, of them read by «read»: ${words.length - unreadWords.length}${unreadWords.length ? ` — not read by it: ${unreadWords.slice(0, 20).map((w) => JSON.stringify(w)).join(', ')}` : ''}`);
  }
  console.log(`  · ⑦ (d) the words the driver printed in a line's brackets, and after a ref's bracket (ref aside; T = taken by the function, · = dropped): ${[...states7].map(([w, forms]) => `${PV.TREE_STATES.includes(w) || w === 'after the bracket: editable [contenteditable]' ? 'T' : '·'} ${w} (${[...forms].join(' and ')})`).join('; ') || 'none'}`);
  ok(premise7.length === 0, '⑦ (a)(b) THE PREMISES the function stands on, on the real driver: every real line of the interactive listing names a ref the table holds with its role (read by PV.refLine, the function\'s own reader), and the table holds exactly those refs — both pages', premise7);
  ok(cross7.length === 0, '⑦ (e) JUDGED: what crosses of both pages\' interactive tree, built from the refs table, carries no typed value of any kind (a label the page writes from what was typed is page text, as ruled), no masked box\'s dots, no list\'s choice — and keeps every ref a line names (an ordinary page keeps its tree)', cross7);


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
  // ── ⑧ row B-98ea unit 2d's follow (主开发 r9750 (b)): A REAL PICTURE through a REAL mediator's scope grant, by the product's taker ──
  console.log('⑧ the picture: fields the driver typed into, pictured through a REAL scope grant by the product\'s taker — every pixel of each field\'s box the cover\'s');
  {
    const WS = require('ws').WebSocket, PNGm = require('../src/browser-peer-png.js'), PTm = require('../src/server/browser-picture-take.js');
    const MEDm = require('../src/server/cdp-mediator.js'), Mm = require('../src/browser-mediation.js');
    await ab(['open', `${ORIGIN}/picture`]);
    for (const [sel, v] of [['#pname', 'Typed Person Name'], ['#ppw', 'a-secret-typed'], ['#pnote', 'a typed note']]) await ab(['fill', sel, v]);
    const tl = await ab(['tab', 'list', '--json']);
    const tabs = (tl.json && tl.json.data && Array.isArray(tl.json.data.tabs)) ? tl.json.data.tabs : [];
    const tid = String((tabs.find((t) => t && t.active) || {}).targetId || '');
    ok(!!tid && !!(rec && rec.cdpUrl), `⑧ the premise: the driver's own tab list names the tab it typed in (${tid || 'none'}) and the keeper's record its browser's endpoint`, { tabs: tabs.length });
    const med = MEDm.create({ log: quiet });
    try {
      const g = await med.grantFor({ profileId: prof.id, browserKey: 'bk-0000p1c7', upstream: rec.cdpUrl, targetIds: [tid], mode: Mm.SCOPE_MODE });
      const r = await PTm.createTaker({ log: quiet, noteCapture: () => () => {} }).take({ road: async () => ({ ok: true, url: g.url, targetId: tid }) });
      // this suite's OWN read of the boxes, on the browser's own endpoint (a session of its own, let go after)
      const raw = new WS(rec.cdpUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((res, rej) => { raw.once('open', res); raw.once('error', rej); });
      let n = 0; const pend = new Map();
      raw.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const call = (method, params = {}, sessionId) => new Promise((res) => { const id = ++n; pend.set(id, res); raw.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params })); });
      const sid = ((await call('Target.attachToTarget', { targetId: tid, flatten: true })).result || {}).sessionId;
      const bx = await call('Runtime.evaluate', { expression: `(() => [...document.querySelectorAll('input, textarea, select')].map((e) => { const q = e.getBoundingClientRect(); return { id: e.id, x: q.left, y: q.top, w: q.width, h: q.height }; }).concat((() => { const q = document.getElementById('pw').getBoundingClientRect(); return [{ id: 'words', x: q.left, y: q.top, w: q.width, h: q.height }]; })()))()`, returnByValue: true }, sid);
      const boxes = (bx.result && bx.result.result && bx.result.result.value) || [];
      try { await call('Target.detachFromTarget', { sessionId: sid }); } catch { /* let go */ } raw.close();
      const img = r.ok ? PNGm.decode(r.png) : null;
      const grey = [...PNGm.COVER_RGBA];
      const notGrey = (b) => { let bad = 0, all = 0; const x0 = Math.ceil(b.x * r.ratio), y0 = Math.ceil(b.y * r.ratio), x1 = Math.floor((b.x + b.w) * r.ratio), y1 = Math.floor((b.y + b.h) * r.ratio); for (let y = Math.max(0, y0); y < Math.min(img.height, y1); y++) for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++) { const o = (y * img.width + x) * img.channels; all++; for (let k = 0; k < Math.min(3, img.channels); k++) if (img.pixels[o + k] !== grey[k]) { bad++; break; } } return { bad, all }; };
      console.log(`  · ⑧ MEASURE on the keeper's headed launch (display ${DISP}): the scope grant let the taker through — ${r.ok ? `TAKEN ${r.width}×${r.height}, ratio ${r.ratio}, ${r.painted} pixels painted` : `NOT TAKEN: ${r.code}${r.why ? ' (' + r.why + ')' : ''}`}; ${boxes.length - 1} fields read on the browser's own endpoint`);
      ok(r.ok === true, `⑧ the picture TAKEN through the real scope grant (the attach, the domains and auto-attach, the isolated world, the pierced document, the capture all passed the proxy)`, r.ok ? null : r);
      const fields = boxes.filter((b) => b.id !== 'words'), words = boxes.find((b) => b.id === 'words');
      const rows = img ? fields.map((b) => [b.id, notGrey(b)]) : [];
      ok(!!img && fields.length === 4 && rows.every(([, v]) => v.all > 0 && v.bad === 0), `⑧ every pixel of the four fields' boxes (a typed name, a typed secret, a typed note, a chosen option) is the cover's grey`, rows);
      const wv = img && words ? notGrey(words) : { bad: 0, all: 0 };
      ok(wv.all > 0 && wv.bad > wv.all / 2, `⑧ the page's own words beside them are NOT covered (${wv.bad} of ${wv.all} pixels not grey)`, wv);
      // r10808: THE POSITIVE CONTROL of part eight b's colour count — the same counter over a typed field's box in this whole picture (known grey)
      const f0 = fields[0], cc0 = img && f0 ? colourCount(img, Math.ceil(f0.x * r.ratio), Math.ceil(f0.y * r.ratio), Math.floor((f0.x + f0.w) * r.ratio), Math.floor((f0.y + f0.h) * r.ratio), grey) : null;
      console.log(`  · ⑧ MEASURE (r10808, the CONTROL of eight b's count): the field ${f0 ? f0.id : 'none'}'s box in the whole picture — channels ${cc0 ? cc0.channels : 'none'}, grey ${cc0 ? cc0.grey : 0} of ${cc0 ? cc0.n : 0}${cc0 && cc0.top.length ? `, other colours ${JSON.stringify(cc0.top)}` : ''} — ${cc0 && cc0.n > 0 && cc0.grey === cc0.n ? 'ALL GREY' : 'NOT ALL GREY'}`);
    } finally { try { med.revoke({ profileId: prof.id, browserKey: 'bk-0000p1c7' }); } catch { /* gone */ } }
  }
  // ── ⑧b UNIT 2e (主开发 r10255 line 10, r10301 (2), r10432): ONE PART through the same kind of REAL scope grant — the real driver's own
  // «snapshot -i» read by the owning door's ONE reader (parseSnapshotRefs), the part found and read back on the TAKER's session (the fill's
  // lookup and read-back), the field inside a part's crop covered pixel by pixel; a field's own ref refused ──
  console.log('⑧b unit 2e: one part by its ref — the real driver\'s list, the taker\'s own lookup and read-back through a REAL scope grant; a field\'s ref refused; a field inside a part\'s crop covered pixel by pixel');
  {
    const WS = require('ws').WebSocket, PNGm = require('../src/browser-peer-png.js'), PTm = require('../src/server/browser-picture-take.js'), Vb = require('../src/browser-verbs.js');
    const MEDm = require('../src/server/cdp-mediator.js'), Mm = require('../src/browser-mediation.js');
    await ab(['open', `${ORIGIN}/part`]);
    for (const [sel, v] of [['#qname', 'Typed Part Name'], ['#qnote', 'a typed part note']]) await ab(['fill', sel, v]);
    const sn = await ab(['snapshot', '-i']);
    const refs = Vb.parseSnapshotRefs(String((sn && sn.out) || ''));
    const pick = (role, name) => refs.find((x) => x.role === role && x.name === name) || null;
    const apart = pick('button', 'Apart'), over = pick('button', 'Over the note'), field = pick('textbox', 'Part name');
    console.log(`  · ⑧b the real driver's interactive list, read by the door's one reader: ${refs.map((x) => `${x.ref} «${x.role}» «${x.name.slice(0, 20)}» nth ${x.nth}`).join(' · ') || 'NOTHING'}`);
    ok(!!apart && !!over && !!field, '⑧b the premise: the real driver\'s own list names the three parts (two buttons, a named text field) by the door\'s one reader', { apart, over, field });
    const tl = await ab(['tab', 'list', '--json']);
    const tabs = (tl.json && tl.json.data && Array.isArray(tl.json.data.tabs)) ? tl.json.data.tabs : [];
    const tid = String((tabs.find((t) => t && t.active) || {}).targetId || '');
    const med = MEDm.create({ log: quiet });
    try {
      const g = await med.grantFor({ profileId: prof.id, browserKey: 'bk-0000p2e1', upstream: rec.cdpUrl, targetIds: [tid], mode: Mm.SCOPE_MODE });
      const take = (spec) => PTm.createTaker({ log: quiet, noteCapture: () => () => {} }).take({ road: async () => ({ ok: true, url: g.url, targetId: tid, ...(spec ? { part: { spec } } : {}) }) });
      const rA = apart ? await take(apart) : null, rF = field ? await take(field) : null, rO = over ? await take(over) : null;
      // this suite's OWN read of the boxes, on the browser's own endpoint (a session of its own, let go after)
      const raw = new WS(rec.cdpUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((res, rej) => { raw.once('open', res); raw.once('error', rej); });
      let n = 0; const pend = new Map();
      raw.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const call = (method, params = {}, sessionId) => new Promise((res) => { const id = ++n; pend.set(id, res); raw.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params })); });
      const sid = ((await call('Target.attachToTarget', { targetId: tid, flatten: true })).result || {}).sessionId;
      const bx = await call('Runtime.evaluate', { expression: `(() => Object.fromEntries(['qname', 'qnote', 'qapart', 'qover'].map((id) => { const q = document.getElementById(id).getBoundingClientRect(); return [id, { x: q.left, y: q.top, w: q.width, h: q.height }]; })))()`, returnByValue: true }, sid);
      const B = (bx.result && bx.result.result && bx.result.result.value) || {};
      try { await call('Target.detachFromTarget', { sessionId: sid }); } catch { /* let go */ } raw.close();
      const said = (r) => (!r ? 'not asked' : r.ok ? `TAKEN ${r.width}×${r.height}, ratio ${r.ratio}` : `NOT TAKEN ${r.code}${r.why ? ' (' + r.why + ')' : ''}`);
      console.log(`  · ⑧b MEASURE through the real scope grant: Apart ${said(rA)} (its rect ${B.qapart ? `${B.qapart.w}×${B.qapart.h}` : '?'}) · the text field's own ref ${said(rF)} · Over the note ${said(rO)} (its rect ${B.qover ? `${B.qover.w}×${B.qover.h}` : '?'})`);
      const sizeOf = (r, b) => !!r && r.ok && !!b && Math.abs(r.width - b.w * r.ratio) <= 2 && Math.abs(r.height - b.h * r.ratio) <= 2;
      ok(sizeOf(rA, B.qapart), '⑧b a part apart from every field: TAKEN through the real scope grant — the picture the part\'s own size (its rect × the ratio, the edge rounded outward)', { r: said(rA), rect: B.qapart });
      ok(!!rF && !rF.ok && rF.code === 'picture_part_field', '⑧b a field\'s own ref (the typed text field): NOT TAKEN, by its own name (picture_part_field) — never a picture of a cover alone', said(rF));
      // the part laid over the note's corner: the note's box INSIDE its crop is the cover's grey, pixel by pixel (cover first, then crop)
      const img = rO && rO.ok ? PNGm.decode(rO.png) : null;
      // r10808: COUNTED BY COLOUR in the picture's OWN channels (the leg read four bytes a pixel and an RGB capture's next pixel as its alpha):
      // the note's box inside the crop, and the button's own pixels outside the note counted the same way; the verdict words from the counts
      let ov = null, wh = null;
      if (img && B.qover && B.qnote) {
        const c = B.qover, f = B.qnote, x0 = Math.max(c.x, f.x), y0 = Math.max(c.y, f.y), x1 = Math.min(c.x + c.w, f.x + f.w), y1 = Math.min(c.y + c.h, f.y + f.h);
        const cx = Math.floor(c.x * rO.ratio), cy = Math.floor(c.y * rO.ratio), grey = [...PNGm.COVER_RGBA];
        const note = { x0: Math.ceil(x0 * rO.ratio), y0: Math.ceil(y0 * rO.ratio), x1: Math.floor(x1 * rO.ratio), y1: Math.floor(y1 * rO.ratio) };
        ov = colourCount(img, note.x0, note.y0, note.x1, note.y1, grey, cx, cy);
        wh = colourCount(img, cx, cy, cx + img.width, cy + img.height, grey, cx, cy, note);   // the crop but the note: the button's own pixels
      }
      const ovWord = ov && ov.n > 0 ? (ov.grey === ov.n ? 'ALL GREY' : `NOT ALL GREY (${ov.n - ov.grey} of ${ov.n} not grey)`) : 'NOT COUNTED';
      console.log(`  · ⑧b MEASURE (r10808): the picture's channels ${ov ? ov.channels : 'none'} — the note's box inside the crop: grey ${ov ? ov.grey : 0} of ${ov ? ov.n : 0}${ov && ov.top.length ? `, other colours ${JSON.stringify(ov.top)}` : ''} — ${ovWord}; the button's own pixels outside the note: grey ${wh ? wh.grey : 0} of ${wh ? wh.n : 0}${wh && wh.top.length ? `, its colours ${JSON.stringify(wh.top)}` : ''}`);
      ok(!!img && sizeOf(rO, B.qover) && !!ov && ov.n > 0 && ov.grey === ov.n, `⑧b a part that MEETS a field (a button laid over the note's corner): TAKEN, and every pixel of the note's box inside its crop is the cover's grey by the picture's own channels (${ov ? ov.grey : 0} of ${ov ? ov.n : 0})`, { r: said(rO), ov });
      // r10717 (2): A MEASURE LINE — do the real driver's ref numbers REPEAT for different parts across two snapshots of one tab? Its
      // positive control first (two snapshots in a row, nothing between: every number must name the same part), then the measure (one
      // part added FIRST on the page between two snapshots). Each verdict word is computed from the printed pairs (r10540), never
      // asserted: the fact the second law's sequence (the asker's own snapshot) rests on. Four more calls of the suite's own driver, as above
      const listOf = async () => Vb.parseSnapshotRefs(String(((await ab(['snapshot', '-i'])) || {}).out || ''));
      const pairsOf = (a, b) => a.filter((x) => b.some((y) => y.ref === x.ref)).map((x) => { const y = b.find((z) => z.ref === x.ref); return { ref: x.ref, was: `${x.role} «${x.name.slice(0, 20)}»`, now: `${y.role} «${y.name.slice(0, 20)}»`, same: x.role === y.role && x.name === y.name && x.nth === y.nth }; });
      const sA = await listOf(), sB = await listOf();
      await ab(['eval', "document.body.insertBefore(Object.assign(document.createElement('button'), { id: 'qadded', textContent: 'Added first' }), document.body.firstChild); true"]);
      const sC = await listOf();
      const ctl = pairsOf(sA, sB), mes = pairsOf(sB, sC), shown = (ps) => ps.map((p) => `${p.ref} ${p.was} → ${p.now}`).join(' · ') || 'NONE';
      const ctlSame = ctl.filter((p) => p.same).length, mesOther = mes.filter((p) => !p.same).length, added = (sC.find((x) => x.name === 'Added first') || {}).ref || 'not listed';
      console.log(`  · ⑧b MEASURE (r10717 (2)) — CONTROL, two snapshots in a row, nothing between: ${shown(ctl)} — ${ctl.length && ctlSame === ctl.length ? 'SAME' : 'NOT SAME'} for ${ctlSame} of ${ctl.length} numbers`);
      console.log(`  · ⑧b MEASURE (r10717 (2)) — one part added FIRST between two snapshots: ${shown(mes)} — ${mesOther ? `the numbers REPEAT FOR DIFFERENT PARTS, ${mesOther} of ${mes.length}` : `no number names another part (${mes.length} compared)`}; the added part's ref ${added}`);
      ok(ctl.length > 0 && ctlSame === ctl.length && mes.length > 0, '⑧b the measure formed (r10717 (2)): its positive control reads SAME for every number of two snapshots with nothing between, and the two snapshots around the added part share numbers to compare', { control: ctl.length, same: ctlSame, compared: mes.length });
    } finally { try { med.revoke({ profileId: prof.id, browserKey: 'bk-0000p2e1' }); } catch { /* gone */ } }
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
