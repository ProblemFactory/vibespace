#!/usr/bin/env node
// test-mount-silent-stream — 主开发 r10014 (5) / r10044 / r10046 / r10050 (lane nl-mounts): WHAT THE PINNED PROGRAM DOES WHEN ITS OWN
// LONG-LIVED CONNECTION STOPS ANSWERING. The hub's record of seven days: while the daemon's own listing hung, a FRESH process reached the
// provider in under three seconds — a NEW connection is served at once; what hangs is the daemon's request on the connection it already
// holds. Why is open (the connection dead on the path, the peer silent on it, the request never sent). This row MEASURES, on the pinned
// program with the hub's own timeout flags, how long a listing waits when the FIRST connection goes deaf, how many tries it makes, on
// WHICH connection each goes, and whether and when that connection is given up — and, beside it, a late reply, a reply withheld, a
// reply's headers then silence, and the exact lines the program writes for a refused sign-in and a refused read.
// THE FENCE (read at its blob before the box row is ordered):
//   · HEAVY, of the class the kit refuses (a host program): a box row only, on the coordinator's word — never a lane's list, never the kit
//   · THE PROGRAM only through VS_STEP0_RCLONE (the environment name the step0 row takes), handed by the coordinator's word from the coordinator's own
//     path file; a value that names no file is refused by name (red, the suite stops); NOT handed ⇒ a counted SKIP — no lookup, no PATH
//   · NO MOUNT: `rclone rcd` (its remote control, rc `operations/list`) and `rclone serve http` (a VFS behind a loopback HTTP port, the
//     refused cells) — nothing is mounted, no FUSE, no mount point — EXCEPT P1, P2 (主开发 r10263) and F1 (r19271): each ONE mount in step zero's form
//     (the handed program, the hub's own argv for a OneDrive storage, its mount point and cache under this run's scratch root, no control
//     socket but F1's, which lies in that root too; nothing under the short shared socket folder), lazily unmounted FIRST on every way out; a mount still standing after its
//     cell is said LOUDLY (red, its path: this run's scratch). P0 mounts nothing. The P cells start NO hub: the product's own calls run as
//     functions in this process over a manager built on the cell's own scratch folder; the owner's mount point is never named
//   · NO VENDOR: every remote this run names points at its stand-in on the loopback (127.0.0.1), in a config file of the run's own under
//     its scratch root (`--config` and RCLONE_CONFIG); HOME is a scratch one; the person's config is never named or read. The refused
//     sign-in cell (R1) names a OneDrive remote whose TOKEN URL is the stand-in's; its API host is the program's own and is NEVER
//     reached: every proxyable request of every cell goes to a dead loopback port (HTTPS_PROXY / HTTP_PROXY — the program's transport
//     reads them; a loopback host is never proxied), and the token the refresh asks for is refused, so no API request is even formed
//   · THE CERTIFICATE PAIR made at run time under the scratch root (openssl, as the tree's suites make theirs) — never a fixture
//   · THE EGRESS READER named: the runner's scripts/egress-sampler.cjs records THIS node process's sockets (the stand-in serves; the rc
//     calls dial 127.0.0.1). rclone is no node child, so its OWN sockets are read by its pid and start time from /proc every 2 s: a
//     remote address past the loopback is a red line naming it
//   · EVERY PROCESS held by number and start: each rclone's pid and start time read at its spawn and read again before its signal; it is
//     ended by its own handle; at the end and on an interrupt anything rooted in the scratch root is ended by root
// THE STAND-IN (scripts/lib/silent-stand-in.mjs; its proof, silentStreamLegs, runs first here and in the fast suite
// test-silent-stand-in, with no program): a TLS front on the loopback (ALPN h2 and http/1.1) that TAPS every byte both ways and hands it to a plaintext h2c or
// HTTP/1.1 server of this process. The tap NUMBERS the connections and RECORDS EVERY FRAME THE CLIENT SENDS with its time (HTTP/2:
// HEADERS, DATA, RST_STREAM with its code, PING, SETTINGS, WINDOW_UPDATE, GOAWAY …; HTTP/1.1: each request line), and how each
// connection ended (the client's FIN, its reset, or nothing). A DEAF connection: from its trigger on, nothing the server says reaches
// the client (dropped at the tap: no header, no byte, no PING ack), the socket left open, nothing closed.
// THE CELLS — each measured call CAPPED at 300 s by a deadline of its own (past it «NOT ENDED AT THE CAP»), each cell ENDED by a deadline
// of its own (its worst + 15 s: what stands is ended by its handles and the cell says NOT ENDED, a red line naming the suite — never a
// hang, r10114 (ii)); before each, one listing of the root answered (the connection made and warm); then THE measured listing (rc
// `operations/list` of `dir1`), its times from its own start; the deaf cells (D) watch their connections 10 s past its end:
//   C0 THE POSITIVE CONTROL: every request answered — the listing returns
//   D1 h2: the stand-in answers at once on any NEW connection; from the measured listing on, NEVER again on the FIRST one
//   D2 h2: as D1, with a further listing every 30 s (the change poll's stand-in: does its traffic on the first connection keep pushing
//      the connection's deadline)
//   D3 h1 (--disable-http2): as D1 — the program's own log at DEBUG for this cell only, so its own lines name what made each try (the
//      first row's second try came at +6 s with the first connection still open: r10114)
//   D4 h1 (--disable-http2): as D1, with a further listing every 30 s (D2's twin)
//   D5 h2: as D1, with ONE further listing every 60 s (the change poll's own cadence at the hub's flags: its argv's --poll-interval,
//      else the program's own default, one minute at v1.76.1)
//   D6 h1: the FIRST connection deaf FOR GOOD — no byte and no close of the stand-in's side reaches the client after the measured
//      listing's start (r10132: in D3 / D4 the stand-in's own HTTP/1.1 server closed its idle side after its 5 s keep-alive bound and the
//      tap passed that close on: the client read EOF and retried at +6 s; D3 stays, as the control with the close let through)
//   D7 h1: as D6, with a further listing every 30 s
//   D8 h2: as D1, with ONE further listing every 45 s (inside the connection's 60 s deadline); D9 h2: every 75 s (past it)
//   K1 h2 with each connection used once (the program's own --disable-http-keep-alives): D2's shape, the connection that takes the
//      measured listing deaf from it on (r10137)
//   M1 h2: D2's shape with the stand-in advertising a stream limit of 8 (SETTINGS_MAX_CONCURRENT_STREAMS): the program's own way out —
//      the first request on a NEW connection, after how many on the deaf one (each unanswered reset counts against that limit)
//   C1 C2 C3 THE COST of each setting (HTTP/2 as today; HTTP/1.1; each connection used once): N listings at once, then N one after
//      another (N = the hub's checkers figure: its argv names none, so the program's default, 8), against a stand-in that answers at
//      once — the connections opened (each a TLS handshake) and the time to the last answer; no deaf connection
//   L1 h2, ONE LATE REPLY: the measured listing's reply (headers and body) sent at +150 s on the same connection; any further try of it
//      withheld
//   W1 h2: the measured listing's reply WITHHELD (no header) wherever it is asked; W2 h2: as W1, a further listing every 10 s answered;
//   W3 h1: as W1
//   S1 h2: its headers sent, then silence; S2 h2: as S1, a further listing every 10 s answered; S3 h2: as S1, each further listing
//      withheld; S4 h1: as S1; S5 h1: as S3
//   R1 A REFUSED SIGN-IN in THE HUB'S OWN SHAPE (主开发 r15850 / r15856): `rclone serve http` of a OneDrive remote whose token has expired,
//      no root folder id (the hub names none: src/mount-providers/onedrive.js); the stand-in REFUSES the refresh (400 invalid_grant). By the
//      program's source it asks for the root first, is refused and ENDS BY ITSELF with the refusal in its log (onedrive.go 1363-1366,
//      cmd/cmd.go 102). FORMED = it ended so, or it listened and the one read had its answer or its cap; standing silent is NOT FORMED
//   R3 THE SAME, OPENED PAST THE ROOT (the scene R1 had until then: a root folder id is named, so the root is not asked for): the first
//      question about changes is refused. Box rows 2842, 2849 (v1.69.3) and 3800 (v1.76.1): the program neither listened nor ended. By the
//      source it never will: the change poll has ended (onedrive.go 3318-3322) and vfs.New hands it the poll interval for ever (vfs.go 256),
//      before a port or a mount is made. So at the bound its OWN STACK is read (SIGQUIT through its own handle, the text under this run's
//      scratch root) and where it waits is SAID, never judged. The hub meets it only when the root answered and the next question failed
//   R2 A REFUSED READ: `rclone serve http` of the WebDAV stand-in; the listing answered, the file's GET answered 401; one read of the
//      file — the daemon's own log lines
//   P0 P1 P2 THE PRESSURE CELLS (主开发 r10257 (d) / r10263): how many requests the hub's OWN walks and checks make, counted by a
//      WebDAV stand-in of a folder tree — P0 the fresh checks alone (no mount); P1 a mount with the OneDrive row's cap (2 a second, its
//      burst 20): a connect, the idle sweeps, the compressed hour, the fall-due; P2 as P1 with the burst at 4. Their block below says
//      the stand-in, the hub's calls, the mount and THE CLOCKS (the folder cache at 60 s standing for the hour; A2's ten minutes moved by
//      its own map); their table names the compression on every line, and what only the OneDrive backend asks as READ FROM THE SOURCE
//   F1 LISTINGS OF A DAY, AND THE HUB'S WORD TO FORGET (主开发 r19271): a mount with its control socket, so that the OneDrive row keeps its listings a day
//      (without one it is an hour, as in P1 and P2: src/mount-argv.js); a second look asks the stand-in nothing; the hub's own function (src/mounts.js _forgets)
//      has the program forget all, then one folder at the top alone; the next look asks again. Every time in it is real; that a listing would be kept for the
//      whole day is the program's own figure (`vfs/stats`), never waited for
// The program's timeout flags are the hub's own (src/mount-argv.js rcloneMountArgs, the cached mount's argv), read here, never typed;
// its Go version is its own (`rclone version`), printed.
// THE RESULT: two tables — the listing cells (the listing's end; every try of the folder: its connection, its time, what the stand-in
// did; the first connection's end; the client's frames on it after the start) and the refused cells (the stand-in's record, what the
// reader got, the way it went, the daemon's log lines) — then every frame of every cell; printed, and WRITTEN AFTER EVERY CELL to the path
// the row hands in VS_SILENT_STREAM_TABLE (not handed ⇒ red by name): a row cut by its bound keeps what it measured (r10114 (i)). Measures are said,
// not judged; a premise that does not form is NOT FORMED (red).
// THE CELLS TO RUN (主开发 r10065): the row hands their list in VS_SILENT_STREAM_CELLS (ids, comma or space between), judged BEFORE
// anything starts — an unknown id refused by name, nothing started; not handed ⇒ all thirty-one, in the order above. HANDED, THEY RUN IN
// THE HANDED ORDER (r10114), each once. The first row ran seven (C0 D1 D2 D3 L1 R1 R2); the second D4 D5 D3 D2 R1 R2 (D2 again as the
// row's control); the third D6 D7 D3 D8 D9 D2 (r10132: D3 the control of the held-back close, D2 the row's); the fourth's cells
// K1 M1 C1 C2 C3 (r10137), ordered after the third is read. The W and S cells answered a wait the coordinator withdrew; they run only on a later word.
// WORST TIME by its own arithmetic: the sum of the handed cells' deadlines — a listing cell 300 s cap + 20 s readiness + 30 s warm
// listing (+ 10 s watch for a deaf cell) + 15 s; a cost cell 2 × 300 s (its two phases) + 20 + 30 + 15; R1 300 + 120 + 5 + 15; R2
// 300 + 20 + 5 + 15; R3 as R1 — the third row's six ≈ 38 min, the fourth's five ≈ 46 min, all twenty-six ≈ 176 min; the P cells' own figures 90 s, 900 s and 900 s (P0, P1, P2: ≈ 32 min with their slack); F1's 700 s; set-up aside. The run prints its own figure for the cells it was handed.
// Run: node scripts/test-mount-silent-stream.mjs   (the box row the coordinator orders; the lane that wrote it ran none)
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, freePort, endRootedProcesses } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { cutStack, silentStreamLegs, stackSays, standIn, wayOf } from './lib/silent-stand-in.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const CAP_S = 300, FEED_S = 10, POLL_S = 30, LATE_S = 150, SAMPLE_MS = 2000, READY_MS = 20000, WARM_MS = 30000;
// 主开发 r10114: a deaf cell keeps watching its connections GRACE_S after the measured listing's end (the first connection's fate);
// R1's and R3's program starts its OneDrive remote through a refused sign-in — its readiness bound is its own, named; every cell ends by a
// DEADLINE of its own (its worst + SLACK_S), whatever stands
const GRACE_S = 10, M1_STREAMS = 8, R1_READY_MS = 120000, SLACK_S = 15;   // M1_STREAMS: the stream limit M1's stand-in advertises (r10137)
const MEASURED = '/dir1/';   // the measured listing's folder: rc operations/list remote 'dir1' ⇒ PROPFIND /dir1/
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// THE EXIT BELT, registered BEFORE the scratch root (whose removal scratch.mjs registers at its making): every rclone by its own handle,
// once its pid and start time read again match; then anything rooted in the scratch root, by root
const held = new Set();
// 主开发 r10263: the P cells' OWN mount points (under the scratch root, never another), each lazily unmounted FIRST on every way out
const mountsOwned = new Set();
let FUSERMOUNT = null;
const unmountQuiet = (mp) => { if (!FUSERMOUNT) return; try { spawnSync(FUSERMOUNT, ['-u', '-z', mp], { timeout: 5000, stdio: 'ignore' }); } catch { } };
let ROOT = null;
const startOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const endHeld = (h) => { if (h.child.exitCode === null && h.child.signalCode === null && (!h.start || startOf(h.pid) === h.start)) { try { h.child.kill('SIGKILL'); } catch { } } held.delete(h); };
const cleanup = () => { for (const mp of mountsOwned) unmountQuiet(mp); for (const h of [...held]) endHeld(h); if (ROOT) { try { endRootedProcesses(ROOT); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

// THE CELLS TO RUN, judged first (主开发 r10065): before the program is looked at, before any directory, certificate or listen
const CELL_IDS = Object.freeze(['C0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'K1', 'M1', 'L1', 'W1', 'W2', 'W3', 'S1', 'S2', 'S3', 'S4', 'S5', 'C1', 'C2', 'C3', 'R1', 'R2', 'R3', 'P0', 'P1', 'P2', 'F1']);
const GRACED = new Set(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'K1', 'M1']);
const COSTED = new Set(['C1', 'C2', 'C3']);
// 主开发 r10263 (the P cells): P0's three fresh processes each bounded by the product (15 s, 20 s, 20 s) and the stand-in's start; a
// mount cell by its phases' own bounds (readiness 20 s, a sweep's two probes 26 s, the checks 55 s twice, two walks and two sync passes
// 120 s each, the wait for the compressed hour 75 s, five idle sweeps); F1 by its readiness, its five walks of 120 s and the bounded asks between them — said as one figure each
const PRESS_WORST_S = { P0: 90, P1: 900, P2: 900, F1: 700 };
// one cell's worst, by its own arithmetic: its cap, its readiness, its warm listing, its grace watch (a served cell: its cap, its readiness,
// the 5 s its log is given); its DEADLINE is that plus SLACK_S, and it ends the cell whatever stands
const worstS = (id) => (PRESS_WORST_S[id] ? PRESS_WORST_S[id] : id === 'R1' || id === 'R3' ? CAP_S + R1_READY_MS / 1000 + 5 : id === 'R2' ? CAP_S + READY_MS / 1000 + 5 : COSTED.has(id) ? 2 * CAP_S + READY_MS / 1000 + WARM_MS / 1000 : CAP_S + READY_MS / 1000 + WARM_MS / 1000 + (GRACED.has(id) ? GRACE_S : 0));
const ASKED = String(process.env.VS_SILENT_STREAM_CELLS || '').split(/[\s,]+/).filter(Boolean);
const UNKNOWN = ASKED.filter((x) => !CELL_IDS.includes(x));
if (UNKNOWN.length) { ok(false, `VS_SILENT_STREAM_CELLS names ${UNKNOWN.length} cell(s) this suite does not have (${UNKNOWN.join(', ')}; it has ${CELL_IDS.join(' ')}) — refused by name, nothing started`); report(); }
// 主开发 r10114: the cells run in the HANDED order (each once); none handed ⇒ all, in the suite's own order
const RUN_IDS = ASKED.length ? [...new Set(ASKED)] : [...CELL_IDS];
const RUN = new Set(RUN_IDS);
const WORST_S = RUN_IDS.reduce((a, id) => a + worstS(id) + SLACK_S, 0);
console.log(`  (the cells to run, in this order: ${RUN_IDS.join(' ')}${ASKED.length ? ' — handed by VS_SILENT_STREAM_CELLS' : ' — all, none handed'}; worst ${WORST_S} s ≈ ${Math.round(WORST_S / 60)} min by its own arithmetic: each cell's deadline, ${RUN_IDS.map((id) => `${id} ${worstS(id) + SLACK_S} s`).join(', ')})`);

// THE PROGRAM, by one environment name only (主开发 r10014 (5))
const HANDED = process.env.VS_STEP0_RCLONE || '';
if (!HANDED) { console.log(`SKIP: the program is handed only through VS_STEP0_RCLONE (the coordinator's word) — ${RUN_IDS.length} cell(s) not run (a counted skip, never a pass)`); report(); }
let handedIs = 'a file';
try { if (!fs.statSync(HANDED).isFile()) handedIs = 'something that is not a file'; } catch { handedIs = 'nothing there'; }
if (handedIs !== 'a file') { ok(false, `VS_STEP0_RCLONE is handed but names ${handedIs} (its value not printed) — refused by name`); report(); }
const OUT = process.env.VS_SILENT_STREAM_TABLE || '';
if (!OUT) { ok(false, 'VS_SILENT_STREAM_TABLE is not handed — the row hands the table\'s path (the result is a table in a file); nothing run'); report(); }
const OPENSSL = (spawnSync('sh', ['-c', 'command -v openssl'], { encoding: 'utf8' }).stdout || '').trim();
if (!OPENSSL) { console.log(`SKIP: no openssl here to make the stand-in's certificate pair at run time — ${RUN_IDS.length} cell(s) not run (a counted skip, never a pass)`); report(); }

ROOT = scratchDir('mount-silent-stream');
const HOME = path.join(ROOT, 'home'), CONF = path.join(ROOT, 'rclone.conf'), TLSD = path.join(ROOT, 'tls'), LOGS = path.join(ROOT, 'logs');
for (const d of [HOME, TLSD, LOGS]) fs.mkdirSync(d, { recursive: true });
// THE PROXY BELT: a loopback port nothing listens on — any request the program would send past the loopback dies at its dial
const DEAD = await freePort();
const ENV = { HOME, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', RCLONE_CONFIG: CONF, HTTPS_PROXY: `http://127.0.0.1:${DEAD}`, HTTP_PROXY: `http://127.0.0.1:${DEAD}` };
const RCLONE = HANDED;
const PIN = require(path.join(REPO, 'src/mounts.js')).MountManager.RCLONE_PIN;
const VOUT = spawnSync(RCLONE, ['version'], { encoding: 'utf8', timeout: 20000, env: ENV, cwd: ROOT }).stdout || '';
const VER = (/^rclone (v\S+)/m.exec(VOUT) || [])[1] || '(no version said)', GOVER = (/go\/?\s*version:\s*(\S+)/i.exec(VOUT) || [])[1] || '(no Go version said)';
const ON_PIN = VER === PIN;
console.log(`  (the program: rclone ${VER}, built with ${GOVER} by its own version call — ${ON_PIN ? `the product's pin ${PIN}` : `NOT the product's pin ${PIN}: the row is PARTIAL, its tables that program's`}; handed by VS_STEP0_RCLONE)`);

// the stand-in's certificate pair, made here
const KEY = path.join(TLSD, 'k.pem'), CERT = path.join(TLSD, 'c.pem');
execFileSync(OPENSSL, ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', KEY, '-out', CERT, '-days', '2', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore', timeout: 30000, env: ENV, cwd: ROOT });

const PAIR = Object.freeze({ key: fs.readFileSync(KEY, 'utf8'), cert: fs.readFileSync(CERT, 'utf8') });
console.log('the stand-in proved first, with no program');
await silentStreamLegs(ok, PAIR);

// THE HUB's OWN FLAGS: the cached mount's argv by the product's builder (nothing is mounted: the argv is only read)
const MA = require(path.join(REPO, 'src/mount-argv.js'));
const hubArgv = MA.rcloneMountArgs({ row: null, remote: 'stand:', mountpoint: path.join(ROOT, 'never-mounted'), cacheDir: path.join(ROOT, 'never-cached'), hasFlag: () => false });
const flagOf = (f) => { const i = hubArgv.indexOf(f); return i > 0 ? hubArgv[i + 1] : null; };
const TIMEOUTS = ['--timeout', '--contimeout', '--low-level-retries', '--retries'].flatMap((f) => (flagOf(f) ? [f, flagOf(f)] : []));
const VFS = ['--vfs-cache-mode', '--dir-cache-time'].flatMap((f) => (flagOf(f) ? [f, flagOf(f)] : []));
console.log(`  (the hub's own flags, from src/mount-argv.js: ${TIMEOUTS.join(' ')}; its VFS: ${VFS.join(' ') || 'none named'})`);
ok(flagOf('--timeout') !== null, `the hub's cached-mount argv names its idle timeout (--timeout ${flagOf('--timeout')})`);

// one rc call to the program's remote control on the loopback, ended by its DEADLINE `ms` (a timer of its own — never the socket's
// idle timer, which bytes now and then would push on: r10114 (ii)); an answer cut before its end ends it too, said so
const rcCall = (port, method, params, ms, bag = null) => new Promise((resolve) => {
  const body = JSON.stringify(params), t0 = Date.now(), s = () => Math.round((Date.now() - t0) / 100) / 10;
  let done = false, q = null;
  const fin = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r); };
  const timer = setTimeout(() => { fin({ ok: false, capped: true, s: s() }); try { q && q.destroy(); } catch { } }, ms);
  q = http.request({ host: '127.0.0.1', port, path: `/${method}`, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
    let out = ''; res.on('data', (d) => { out += d; });
    res.on('end', () => fin({ ok: res.statusCode === 200, status: res.statusCode, out: out.slice(0, 800), s: s() }));
    res.on('error', (e) => fin({ ok: false, error: `its answer broke (${(e && (e.code || e.message)) || e})`, s: s() }));
    res.on('close', () => fin({ ok: false, error: 'its answer was cut before its end', s: s() }));
  });
  q.on('error', (e) => fin({ ok: false, error: String((e && (e.code || e.message)) || e), s: s() }));
  q.on('close', () => setImmediate(() => fin({ ok: false, error: 'its connection closed with no answer', s: s() })));
  if (bag) { bag.add(q); q.on('close', () => bag.delete(q)); }
  q.end(body);
});
// one plain GET of a served path on the loopback, ended by its DEADLINE `ms` (R2's first row waited 38 min on a reply cut mid-body: its
// end was awaited on the reply's end alone, its bound an idle timer — r10114 (ii)); a reply cut before its end is said with its status
const getOnce = (port, p, ms, bag = null) => new Promise((resolve) => {
  const t0 = Date.now(), s = () => Math.round((Date.now() - t0) / 100) / 10;
  let done = false, q = null, status = null, out = '';
  const fin = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r); };
  const timer = setTimeout(() => { fin({ status, capped: true, out: out.slice(0, 300), s: s() }); try { q && q.destroy(); } catch { } }, ms);
  q = http.get({ host: '127.0.0.1', port, path: p }, (res) => {
    status = res.statusCode;
    res.on('data', (d) => { if (out.length < 400) out += d; });
    res.on('end', () => fin({ status, out: out.slice(0, 300), s: s() }));
    res.on('error', (e) => fin({ status, cut: `its body broke (${(e && (e.code || e.message)) || e})`, out: out.slice(0, 300), s: s() }));
    res.on('close', () => fin({ status, cut: 'its body was cut before its end', out: out.slice(0, 300), s: s() }));
  });
  q.on('error', (e) => fin({ status, error: String((e && (e.code || e.message)) || e), s: s() }));
  q.on('close', () => setImmediate(() => fin({ status, error: 'its connection closed with no answer', s: s() })));
  if (bag) { bag.add(q); q.on('close', () => bag.delete(q)); }
});
const listens = (port) => new Promise((resolve) => { const so = net.connect({ host: '127.0.0.1', port }); so.on('connect', () => { so.destroy(); resolve(true); }); so.on('error', () => resolve(false)); });

// the program's OWN sockets: its fds' socket inodes looked up in its namespace's TCP tables; any remote address past the loopback
const LOOP_HEX = new Set(['0100007F', '00000000000000000000000001000000', '0000000000000000FFFF00000100007F']);
function farOf(pid) {
  const inodes = new Set();
  try { for (const fd of fs.readdirSync(`/proc/${pid}/fd`)) { try { const m = /^socket:\[(\d+)\]$/.exec(fs.readlinkSync(`/proc/${pid}/fd/${fd}`)); if (m) inodes.add(m[1]); } catch { } } } catch { return []; }
  const far = [];
  for (const t of ['tcp', 'tcp6']) {
    let txt = ''; try { txt = fs.readFileSync(`/proc/${pid}/net/${t}`, 'latin1'); } catch { continue; }
    for (const line of txt.split('\n').slice(1)) {
      const f = line.trim().split(/\s+/);
      if (f.length < 10 || !inodes.has(f[9]) || f[3] === '0A') continue;   // not its socket, or a listening one
      const addr = f[2].split(':')[0];
      if (!LOOP_HEX.has(addr) && !/^0+$/.test(addr)) far.push(`${t} ${f[2]}`);
    }
  }
  return far;
}
// one program, held by number and start; its readiness bounded at READY_MS (never charged to a cell's cap); its sockets sampled
async function program(args, ready, ctx, readyMs = READY_MS, env = ENV, { errTo = null, sampleMs = SAMPLE_MS } = {}) {
  const errFd = errTo ? fs.openSync(errTo, 'w', 0o600) : null;
  const child = spawn(RCLONE, args, { cwd: ROOT, env, stdio: ['ignore', 'ignore', errFd === null ? 'ignore' : errFd] });
  if (errFd !== null) fs.closeSync(errFd);
  const h = { child, pid: child.pid, start: null, spawnError: null, exited: null, far: new Set(), stop: false, sampler: null };
  h.end = async () => { h.stop = true; await h.sampler; for (const x of farOf(h.pid)) h.far.add(x); endHeld(h); };
  ctx.h = h;
  child.on('error', (e) => { h.spawnError = String((e && (e.code || e.message)) || e); });
  child.on('exit', (code, sig) => { h.exited = sig || `exit ${code}`; });
  held.add(h);
  for (let i = 0; i < 50 && !h.start && !h.spawnError && !h.exited; i++) { h.start = startOf(child.pid); if (!h.start) await sleep(20); }
  const by = Date.now() + readyMs;
  h.ready = false;
  h.sampler = (async () => { while (!h.stop && !h.exited) { for (const x of farOf(h.pid)) h.far.add(x); await sleep(sampleMs); } })();   // from its spawn
  while (!h.ready && !h.stop && !h.spawnError && !h.exited && Date.now() < by) { h.ready = await ready(); if (!h.ready) await sleep(200); }
  h.why = () => (h.spawnError ? `the program did not start (${h.spawnError})` : h.exited ? `the program ended before it answered (${h.exited})` : `no answer in ${readyMs / 1000} s`);
  return h;
}
const textOf = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const logLines = (f) => cutStack(textOf(f)).words.split('\n').map((l) => l.trim()).filter(Boolean);   // the program's own words, never its stack
const webdavConf = (port) => `[stand]\ntype = webdav\nurl = https://127.0.0.1:${port}/\nvendor = other\n`;

// ── THE LISTING CELLS (rclone rcd) ──
async function listingCell(id, { h1 = false, policy, deafRule = null, feedEvery = 0, logLevel = 'NOTICE', forGood = false, maxStreams = 0, extraArgs = [] }, ctx) {
  const S = ctx.S = await standIn(policy, deafRule, { ...PAIR, forGood, maxStreams, lateS: LATE_S });
  fs.writeFileSync(CONF, webdavConf(S.port), { mode: 0o600 });
  const port = await freePort(), log = ctx.log = path.join(LOGS, `${id}.log`);
  const h = await program(['rcd', '--config', CONF, '--rc-addr', `127.0.0.1:${port}`, '--rc-no-auth', '--ca-cert', CERT, ...TIMEOUTS, '--log-level', logLevel, '--log-file', log, ...(h1 ? ['--disable-http2'] : []), ...extraArgs], async () => (await rcCall(port, 'rc/noop', {}, 2000)).ok, ctx);
  const bag = ctx.bag, feeds = [];
  const warm = h.ready ? await rcCall(port, 'operations/list', { fs: 'stand:', remote: '' }, WARM_MS) : { ok: false, error: h.why(), s: 0 };
  let r1 = { ok: false, error: 'not asked (the warm listing did not return)', s: 0 }, stop = false;
  if (warm.ok) {
    S.armed = true; S.armedAt = S.at();
    const t0 = Date.now();
    const first = rcCall(port, 'operations/list', { fs: 'stand:', remote: 'dir1' }, CAP_S * 1000, bag);
    const feeder = feedEvery ? (async () => {
      for (let k = 1; !stop && (Date.now() - t0) / 1000 + feedEvery < CAP_S; k++) { await sleep(feedEvery * 1000); if (stop) break; feeds.push(rcCall(port, 'operations/list', { fs: 'stand:', remote: `p${k}` }, CAP_S * 1000, bag)); }
    })() : null;
    r1 = await first; stop = true;
    if (feeder) await feeder.catch(() => null);
    if (GRACED.has(id)) await sleep(GRACE_S * 1000);   // r10114: the connections watched past the listing's end (the first one's fate)
  }
  S.cellEndAt = S.at();   // what ends after this instant ends with the row's own teardown, never by the program's choice
  await h.end();
  for (const q of bag) { try { q.destroy(); } catch { } }   // what is still in flight ends with the cell, whatever the signal did
  await Promise.all(feeds.map((p) => p.catch(() => null)));
  await S.close();
  return { id, h1, h, warm, r1, S, log: logLines(log) };
}

// ── THE REFUSED CELLS (rclone serve http: a VFS behind a loopback port, no mount) ──
async function servedCell(id, { remote, conf, policy, read, readyMs = READY_MS, stack = false }, ctx) {
  const S = ctx.S = await standIn(policy, null, PAIR);
  fs.writeFileSync(CONF, conf(S.port), { mode: 0o600 });
  const port = await freePort(), log = ctx.log = path.join(LOGS, `${id}.log`), cache = path.join(ROOT, `cache-${id}`), errTo = path.join(LOGS, `${id}.stderr`), t0 = Date.now();
  const h = await program(['serve', 'http', remote, '--addr', `127.0.0.1:${port}`, '--config', CONF, '--ca-cert', CERT, ...TIMEOUTS, ...VFS, '--cache-dir', cache, '--poll-interval', '0', '--log-level', 'NOTICE', '--log-file', log], () => listens(port), ctx, readyMs, ENV, { errTo, sampleMs: 200 });   // a program that ends at once is looked at too
  const ended = h.ready ? null : h.exited, stood = Math.round((Date.now() - t0) / 100) / 10;   // by itself: nothing of this suite has signalled it yet
  const got = h.ready ? await getOnce(port, read, CAP_S * 1000, ctx.bag) : { status: null, error: h.why(), s: 0 };
  await sleep(3000);   // the daemon's last lines reach its log
  // R3: alive and nothing listening at its bound ⇒ its own stack, by its own handle (the Go runtime prints one at SIGQUIT and ends the
  // program), read from a file under this run's scratch root — only its number and start are the ones read at its spawn
  let waits = null;
  if (stack && !h.ready && !h.exited && h.start && startOf(h.pid) === h.start) {
    try { h.child.kill('SIGQUIT'); } catch { }
    for (let i = 0; i < 50 && !h.exited; i++) await sleep(100);
    waits = stackSays([textOf(log), textOf(errTo)], 'github.com/rclone/rclone/vfs.New');
  }
  S.cellEndAt = S.at();
  await h.end();
  await S.close();
  return { id, h, got, S, ended, stood, waits, log: logLines(log) };
}
/** `past` = a root folder id is named, so the program opens the storage without asking for its root (R3); the hub names none (R1) */
const odConf = (past) => (port) => [
  // every value MADE UP and short (the tree's secret scan reads a long one after a key word as a credential; none here is one)
  '[od]', 'type = onedrive', 'client_id = made-up', 'client_secret = made-up',
  `token = ${JSON.stringify({ access_token: 'made-up-a', token_type: 'Bearer', refresh_token: 'made-up-r', expiry: '2026-01-01T00:00:00Z' })}`,
  'drive_id = standin0000000001', 'drive_type = personal', ...(past ? ['root_folder_id = STANDINROOT'] : []),
  `auth_url = https://127.0.0.1:${port}/auth`, `token_url = https://127.0.0.1:${port}/token`, '',
].join('\n');

// ── THE CELLS ──
const isM = (r) => r.method === 'PROPFIND' && r.path.split('?')[0] === MEASURED;
const firstOnly = (S) => (r) => S.rec.filter(isM)[0] === r;
const deafFirst = (c, S) => { const d = S.armed && c.id === 1; if (d) S.deafConn = 1; return d; };   // the FIRST connection, from the measured listing's request on
// K1 (r10137): with each connection used once, the measured listing comes on a NEW connection — the deaf one is the first to take a
// request after its start, whichever that is
const deafNext = (c, S) => { if (!S.armed) return false; if (S.deafConn == null) S.deafConn = c.id; return c.id === S.deafConn; };
// the change poll's own cadence at the hub's flags: its argv's --poll-interval, else the program's own default (one minute at v1.76.1,
// vfs/vfscommon/options.go «poll_interval» Default time.Minute)
const durS = (v) => { const m = /^(\d+(?:\.\d+)?)(ms|s|m|h)$/.exec(String(v || '')); return m ? Number(m[1]) * { ms: 0.001, s: 1, m: 60, h: 3600 }[m[2]] : null; };
const CHANGE_S = durS(flagOf('--poll-interval')) || 60;
const LISTING = new Map([
  ['C0', ['THE POSITIVE CONTROL (h2, every request answered)', {}, () => 'answer']],
  ['D1', ['h2: the FIRST connection deaf from the measured listing on; a NEW connection answered at once', { deafRule: deafFirst }, () => 'answer']],
  ['D2', [`h2: as D1, with a further listing every ${POLL_S} s`, { deafRule: deafFirst, feedEvery: POLL_S }, () => 'answer']],
  ['D3', ['h1 (--disable-http2): as D1 — the program\'s own log at DEBUG for this cell, so its lines name what made each try (r10114)', { deafRule: deafFirst, h1: true, logLevel: 'DEBUG' }, () => 'answer']],
  ['D4', [`h1 (--disable-http2): as D1, with a further listing every ${POLL_S} s (D2's twin)`, { deafRule: deafFirst, h1: true, feedEvery: POLL_S }, () => 'answer']],
  ['D5', [`h2: as D1, with ONE further listing every ${CHANGE_S} s (the change poll's own cadence at the hub's flags)`, { deafRule: deafFirst, feedEvery: CHANGE_S }, () => 'answer']],
  // r10132 (3): an HTTP/1.1 connection deaf FOR GOOD — the stand-in's own close held back (D3 is its control: the close let through)
  ['D6', ['h1 (--disable-http2): the FIRST connection deaf FOR GOOD from the measured listing on — no byte and no close of the stand-in\'s side reaches the client (its server\'s own close held back at the tap)', { deafRule: deafFirst, h1: true, forGood: true }, () => 'answer']],
  ['D7', [`h1 (--disable-http2): as D6, with a further listing every ${POLL_S} s`, { deafRule: deafFirst, h1: true, forGood: true, feedEvery: POLL_S }, () => 'answer']],
  // r10132 (4): HTTP/2, one further listing inside the connection's 60 s deadline and one past it (D5's 60 s came just after it)
  ['D8', ['h2: as D1, with ONE further listing every 45 s (inside the 60 s deadline)', { deafRule: deafFirst, feedEvery: 45 }, () => 'answer']],
  ['D9', ['h2: as D1, with ONE further listing every 75 s (past the 60 s deadline)', { deafRule: deafFirst, feedEvery: 75 }, () => 'answer']],
  // r10137: (K1) D2's shape with each connection used once (the program's own --disable-http-keep-alives); (M1) the program's own way out —
  // the stand-in advertises a small stream limit and the unanswered resets on the deaf connection count against it
  ['K1', [`h2 with each connection used once (--disable-http-keep-alives): the connection that takes the measured listing deaf from it on, a further listing every ${POLL_S} s`, { deafRule: deafNext, feedEvery: POLL_S, extraArgs: ['--disable-http-keep-alives'] }, () => 'answer']],
  ['M1', [`h2: as D2 (a further listing every ${POLL_S} s), the stand-in advertising a stream limit of ${M1_STREAMS} — when the first request goes to a NEW connection, after how many on the deaf one`, { deafRule: deafFirst, feedEvery: POLL_S, maxStreams: M1_STREAMS }, () => 'answer']],
  ['L1', ['h2: ONE LATE REPLY — the measured listing answered at +150 s on its connection, any further try of it withheld', {}, (r, S) => (isM(r) ? (firstOnly(S)(r) ? 'late' : 'withhold') : 'answer')]],
  ['W1', ['h2: the measured listing\'s reply withheld (no header)', {}, (r) => (isM(r) ? 'withhold' : 'answer')]],
  ['W2', ['h2: as W1, a further listing every 10 s answered', { feedEvery: FEED_S }, (r) => (isM(r) ? 'withhold' : 'answer')]],
  ['W3', ['h1 (--disable-http2): as W1', { h1: true }, (r) => (isM(r) ? 'withhold' : 'answer')]],
  ['S1', ['h2: the measured listing\'s headers sent, then silence', {}, (r) => (isM(r) ? 'silent' : 'answer')]],
  ['S2', ['h2: as S1, a further listing every 10 s answered', { feedEvery: FEED_S }, (r) => (isM(r) ? 'silent' : 'answer')]],
  ['S3', ['h2: as S1, each further listing withheld', { feedEvery: FEED_S }, (r, S) => (isM(r) ? 'silent' : S.armed ? 'withhold' : 'answer')]],
  ['S4', ['h1 (--disable-http2): as S1', { h1: true }, (r) => (isM(r) ? 'silent' : 'answer')]],
  ['S5', ['h1 (--disable-http2): as S3', { h1: true, feedEvery: FEED_S }, (r, S) => (isM(r) ? 'silent' : S.armed ? 'withhold' : 'answer')]],
]);
const refuseSignIn = (r) => (r.method === 'POST' && r.path.split('?')[0] === '/token' ? 'refuse-token' : 'withhold');
const REFUSED = new Map([
  ['R1', [`A REFUSED SIGN-IN, the hub's own shape (no root folder id): a OneDrive remote whose token expired, its refresh refused by the stand-in (400 invalid_grant) — the program ends by itself, or listens and one read of the served root is made (its bound ${R1_READY_MS / 1000} s)`, { remote: 'od:', conf: odConf(false), policy: refuseSignIn, read: '/', readyMs: R1_READY_MS }]],
  ['R2', ['A REFUSED READ: the WebDAV stand-in lists the folder and answers the file\'s GET with 401; one read of the file', { remote: 'stand:', conf: webdavConf, policy: (r) => (r.method === 'GET' ? '401' : 'answer'), read: '/a.txt' }]],
  ['R3', [`A REFUSED SIGN-IN, opened past the root (a root folder id is named; the hub names none): the first question about changes is refused — what the program then does within ${R1_READY_MS / 1000} s, and where it waits by its own stack (said, never judged)`, { remote: 'od:', conf: odConf(true), policy: refuseSignIn, read: '/', readyMs: R1_READY_MS, stack: true }]],
]);
// r10137 (C1 to C3): THE COST of each setting — N listings at once, then N one after another, against a stand-in that answers at once
// (no deaf connection): the connections opened (each a TLS handshake) and the time to the last answer. N = the hub's checkers figure: its
// argv's --checkers, else the program's own default (8 at v1.76.1, fs/config.go «checkers» Default 8)
const N_LIST = Number(flagOf('--checkers')) || 8;
const COST = new Map([
  ['C1', ['THE COST, HTTP/2 as today', {}]],
  ['C2', ['THE COST, HTTP/1.1 (--disable-http2)', { h1: true }]],
  ['C3', ['THE COST, each connection used once (--disable-http-keep-alives)', { extraArgs: ['--disable-http-keep-alives'] }]],
]);
// 主开发 r10257 (d) / r10263: THE PRESSURE CELLS — what the hub's OWN walks and checks ask of a storage, counted at a WebDAV stand-in.
// P0 FIRST and alone of a mount: the fresh checks (three processes); P1 / P2 a MOUNT in step zero's form, the cap's burst at 20 / at 4
const PRESS = new Map([
  ['P0', ['THE FRESH CHECKS, no mount: the hub\'s three fresh processes (an lsf of the root; an lsf of its files; one byte of the first) against the stand-in', {}]],
  ['P1', ['A MOUNT in step zero\'s form, the hub\'s own argv for a OneDrive storage (its rate 2 a second, its burst 20): a connect, the idle sweeps, the compressed hour, the fall-due', { burst: 20 }]],
  ['P2', ['as P1 with the cap\'s burst at 4 (the same rate): the fall-due side by side with P1\'s', { burst: 4 }]],
  ['F1', ['A MOUNT WITH ITS CONTROL SOCKET, the hub\'s own argv for a OneDrive storage: listings of a day, a second look, the hub\'s own word to forget, the next look', { forgets: true }]],
]);
// the suite's own cells are the list it judged the handed ids against
ok(JSON.stringify([...LISTING.keys(), ...COST.keys(), ...REFUSED.keys(), ...PRESS.keys()]) === JSON.stringify(CELL_IDS), `the cells defined are the ${CELL_IDS.length} the handed list is judged against (${CELL_IDS.join(' ')})`);

// EVERY CELL ENDS BY A DEADLINE OF ITS OWN (r10114 (ii)): its worst by its own arithmetic plus SLACK_S; at it, what stands is ended by its
// own handles (the calls in flight, the program, the stand-in) and the cell says NOT ENDED — a red line naming the suite, never a hang
async function inDeadline(id, run) {
  const ms = (worstS(id) + SLACK_S) * 1000, ctx = { h: null, S: null, bag: new Set(), log: null };
  let timer = null;
  const work = run(ctx).catch((e) => ({ threw: String((e && e.message) || e) }));
  const r = await Promise.race([work, new Promise((res) => { timer = setTimeout(() => res(null), ms); })]);
  clearTimeout(timer);
  if (r && !r.threw) return r;
  if (ctx.S && ctx.S.cellEndAt === Infinity) ctx.S.cellEndAt = ctx.S.at();
  for (const q of ctx.bag) { try { q.destroy(); } catch { } }
  try { if (ctx.h) await ctx.h.end(); } catch { }
  try { if (ctx.S) await ctx.S.close(); } catch { }
  const late = r ? null : await Promise.race([work, sleep(5000).then(() => null)]);
  return { ...(late && !late.threw ? late : {}), h: ctx.h, S: ctx.S, log: logLines(ctx.log || ''), cut: r ? `the cell threw (${r.threw})` : `NOT ENDED — the cell's own deadline (${ms / 1000} s)` };
}
const blankS = { rec: [], frames: [], conns: [], armedAt: 0, cellEndAt: Infinity, at: () => 0 };
const rows = [], refusedRows = [], costRows = [], frameText = [], done = [];
const rel = (S, t) => (t === null || t === undefined ? null : Math.round((t - S.armedAt) * 10) / 10);
const sayEnd = (r1) => (r1.capped ? `NOT ENDED AT THE CAP (${CAP_S} s)` : r1.ok ? `returned at +${r1.s} s` : `ended at +${r1.s} s: ${(() => { try { return JSON.parse(r1.out).error; } catch { return r1.error || r1.out || 'no answer'; } })()}`);
const OWN = /retry|pacer|timeout|deadline|EOF|reset|closed|broken|refused|error/i;   // the program's own lines on its tries

// THE TABLE IS WRITTEN AFTER EVERY CELL (r10114 (i)): a row cut by its bound keeps what it measured
const esc = (x) => String(x).replace(/\|/g, '/');
const head = `| cell | protocol | the measured listing's end | every try of its folder (connection · time · what the stand-in did) | connections made | the DEAF connection (the first; K1: the first to take a request after the start) | the client's frames on it after the start (DATA aside) | further listings (each: connection · time · what the stand-in did) | the first request on a NEW connection, after how many on the deaf one | the program's own lines on its tries | the program's sockets past the loopback |`;
const line = (r) => `| ${r.id} ${esc(r.what)} | ${r.proto} | ${esc(r.end)} | ${esc(r.tries)} | ${r.conns} | ${esc(r.c1)} | ${esc(r.frames)} | ${esc(r.feeds)} | ${esc(r.leave)} | ${r.own.map((l) => `«${esc(l.slice(0, 240))}»`).join('<br>') || '(none)'} | ${esc(r.far)} |`;
const rhead = `| cell | the stand-in's record | what the reader got | the way it went | the program's sockets past the loopback | the daemon's own log lines (NOTICE) |`;
const rline = (r) => `| ${r.id} ${esc(r.what)} | ${esc(r.rec)} | ${esc(r.got)} | ${esc(r.way)} | ${esc(r.far)} | ${r.log.map((l) => `«${esc(l.slice(0, 300))}»`).join('<br>') || '(nothing logged)'}${r.more ? `<br>… ${r.more} more` : ''} |`;
function writeTable(final) {
  const left = RUN_IDS.filter((x) => !done.includes(x));
  const table = [
    `# test-mount-silent-stream — rclone ${VER} built with ${GOVER} (${ON_PIN ? 'the product\'s pin' : `NOT the pin ${PIN}: PARTIAL`}), the hub's flags ${TIMEOUTS.join(' ')}${VFS.length ? `, its VFS ${VFS.join(' ')}` : ''}, each measured call capped at ${CAP_S} s, each cell ended by its own deadline`, '',
    `cells, in the order run: ${RUN_IDS.join(' ')} · done: ${done.join(' ') || 'none'}${final ? ' · THE RUN REACHED ITS END' : ` · not yet run (written after each cell; a row cut here keeps these): ${left.join(' ') || 'none'}`}${RUN_IDS.length < CELL_IDS.length ? ` · not handed: ${CELL_IDS.filter((x) => !RUN.has(x)).join(' ')}` : ''}`, '',
    '## the listing cells (times from the measured listing\'s start)', '', head, `|${'---|'.repeat(11)}`, ...rows.map(line), '',
    '## the cost cells (no deaf connection; a stand-in that answers at once)', '', chead, `|${'---|'.repeat(5)}`, ...costRows.map(cline), '',
    '## the refused cells', '', rhead, `|${'---|'.repeat(6)}`, ...refusedRows.map(rline), '',
    ...(pressRows.length || RUN_IDS.some((x) => PRESS.has(x)) ? ['## the pressure cells (主开发 r10263): the requests the hub\'s OWN walks and checks make, counted by a WebDAV stand-in', '', ...PRESS_CLOCKS, '', phead, `|${'---|'.repeat(8)}`, ...pressRows.map(pline), '', ...pressNotes, '', ...SOURCE_LINES, ''] : []),
    '## every frame the client sent and the server sent, cell by cell (the stand-in\'s clock; a deaf connection\'s server frames dropped, never parsed)', '', ...frameText,
  ].join('\n');
  try { fs.writeFileSync(OUT, table); } catch (e) { ok(false, `the table could not be written to the handed path (${e.code || e.message})`); }
  return table;
}

async function listingRun(id) {
  const [what, o, policy] = LISTING.get(id);
  console.log(`${id} ${what} — its measured call capped at ${CAP_S} s, the cell's deadline ${worstS(id) + SLACK_S} s`);
  const c = await inDeadline(id, (ctx) => listingCell(id, { ...o, policy }, ctx));
  const S = c.S || blankS, h = c.h || { far: new Set(), ready: false, why: () => 'never started' }, r1 = c.r1 || { ok: false, s: null, error: 'not reached' }, warm = c.warm || { ok: false, error: c.cut || 'not reached' };
  const log = c.log || [];
  const dcid = S.deafConn || 1;   // the deaf connection (the first, or K1's: the first to take a request after the start)
  const tries = S.rec.filter(isM), feeds = S.rec.filter((r) => S.armed && r.at >= S.armedAt && !isM(r)), c1 = S.conns[dcid - 1] || null;
  const did = (r) => (r.deaf ? 'deaf (answered, dropped at the tap)' : r.how === 'late' ? (r.lateSent ? `the late reply sent at +${rel(S, r.lateAt)} s` : r.lateAt !== null ? `the late reply at +${rel(S, r.lateAt)} s found its stream gone` : 'the late reply not yet due') : r.how === 'answer' ? (r.answered ? `answered at +${rel(S, r.headersAt)} s` : 'not answered') : r.how);
  const before = (t) => t !== null && t < S.cellEndAt;   // by the program's own doing (the row's teardown comes after)
  const tryOf = (r) => `conn ${r.conn} at +${rel(S, r.at)} s: ${did(r)}${!r.answered ? (before(r.endAt) ? `, ended +${rel(S, r.endAt)} s (${r.endHow})` : ', open at the cell\'s end') : ''}`;
  const triesSay = tries.map((r, k) => `#${k + 1} ${tryOf(r)}`).join(' · ') || 'none';
  const after = (f) => f.conn === dcid && f.dir === 'in' && f.at >= S.armedAt && f.at < S.cellEndAt;
  const f1 = S.frames.filter(after).filter((f) => f.type !== 'DATA');
  const f1Say = f1.length ? f1.slice(0, 20).map((f) => `${f.type}${f.stream ? ` s${f.stream}` : ''}${f.code !== undefined ? ` ${f.code}` : ''}${f.ack ? ' ack' : ''}${f.inc !== undefined ? ` +${f.inc}` : ''} at +${rel(S, f.at)}`).join(', ') + (f1.length > 20 ? ` … ${f1.length} in all` : '') : 'none';
  const upSay = c1 && before(c1.upClosedAt) ? `; the stand-in's own server closed its side at +${rel(S, c1.upClosedAt)} s — ${o.forGood && c1.deafAt !== null ? 'HELD BACK at the tap (deaf for good)' : 'passed to the client'}` : '';
  const c1Say = !c1 ? 'none made' : `${c1.proto}${c1.deafAt !== null ? `, deaf from +${rel(S, c1.deafAt)} s (${c1.dropped} B dropped)` : ''}${upSay}; ${before(c1.closeAt) ? `given up at +${rel(S, c1.closeAt)} s: ${c1.closedHow}` : `never given up (open at the cell's end, +${rel(S, S.cellEndAt === Infinity ? S.at() : S.cellEndAt)} s)`}`;
  const feedsSay = feeds.length ? `${feeds.length}: ` + feeds.slice(0, 12).map((r) => `${r.path.split('?')[0]} ${tryOf(r)}`).join(' · ') + (feeds.length > 12 ? ` … ${feeds.length} in all` : '') : 'none';
  const own = log.filter((l) => OWN.test(l)).slice(0, 10);
  // r10137 (M1): when the first request after the start went to a NEW connection, and after how many on the deaf one
  const onDeaf = S.rec.filter((r) => r.conn === dcid && r.at >= S.armedAt), firstNew = S.rec.find((r) => r.at >= S.armedAt && r.conn !== dcid);
  const leaveSay = S.deafConn == null ? '(no deaf connection)' : firstNew ? `the first on a NEW connection: conn ${firstNew.conn} ${firstNew.method} ${firstNew.path.split('?')[0]} at +${rel(S, firstNew.at)} s, after ${onDeaf.filter((r) => r.at <= firstNew.at).length} request(s) on the deaf one` : `none: all ${onDeaf.length} request(s) after the start went to the deaf one`;
  rows.push({ id, what, proto: tries[0] ? tries[0].proto : (o.h1 ? 'h1' : 'h2'), end: c.cut || sayEnd(r1), tries: triesSay, conns: S.conns.length, c1: c1Say, frames: f1Say, feeds: feedsSay, leave: leaveSay, own, far: h.far.size ? [...h.far].join(' · ') : 'none' });
  frameText.push(`### ${id} — ${what}`, `(the measured listing started at +${S.armedAt} s of the stand-in's clock; connections: ${S.conns.map((x) => `${x.id} ${x.proto} opened +${x.openAt}${x.deafAt !== null ? ` deaf +${x.deafAt}` : ''}${x.closeAt !== null ? ` ${x.closedHow} +${x.closeAt}` : ''}`).join('; ') || 'none'}; the cell's watch ended at +${S.cellEndAt === Infinity ? '?' : S.cellEndAt})`,
    ...S.frames.slice(0, 600).map((f) => `+${f.at} conn ${f.conn} ${f.dir === 'in' ? 'client→' : '←server'} ${f.type}${f.stream ? ` stream ${f.stream}` : ''}${f.len ? ` ${f.len} B` : ''}${f.code !== undefined ? ` ${f.code}` : ''}${f.ack ? ' ACK' : ''}${f.end ? ' END_STREAM' : ''}${f.inc !== undefined ? ` +${f.inc}` : ''}`),
    ...(S.frames.length > 600 ? [`… ${S.frames.length - 600} more`] : []), ...(o.logLevel === 'DEBUG' ? ['(the program\'s own DEBUG lines on its tries:)', ...log.filter((l) => OWN.test(l)).slice(0, 60)] : []), '');
  console.log(`  the stand-in's record: ${S.rec.slice(0, 10).map((r) => `#${r.n} ${r.proto} conn ${r.conn} ${r.method} ${r.path} at +${r.at} s → ${r.deaf ? 'deaf' : r.how}`).join(' | ')}${S.rec.length > 10 ? ` … ${S.rec.length} in all` : ''}`);
  if (own.length) console.log(`  the program's own lines on its tries:\n${own.map((l) => `    ${l.slice(0, 300)}`).join('\n')}`);
  ok(!c.cut, `${id}: the cell ended by itself, inside its own deadline${c.cut ? ` — ${c.cut}` : ''}`);
  ok(h.ready && warm.ok, `${id}: the program's remote control answered and the warm listing of the root returned (${h.ready ? (warm.ok ? `+${warm.s} s` : warm.error || 'no answer') : h.why()})`);
  ok(h.far.size === 0, `${id}: the program's own sockets reached nothing past the loopback (${h.far.size ? [...h.far].join(', ') : 'none'})`);
  const missed = S.conns.filter((x) => x.reqs < S.rec.filter((r) => r.conn === x.id).length).map((x) => `conn ${x.id}: ${x.reqs} of ${S.rec.filter((r) => r.conn === x.id).length}`);
  ok(missed.length === 0, `${id}: the tap read every request the stand-in's server got (${missed.join(', ') || `${S.rec.length} on ${S.conns.length} connection(s)`})`);   // 主开发 r15850: one it missed never makes a connection deaf
  const t0 = tries[0] || null;
  if (id === 'C0') { ok(!!t0 && t0.answered && r1.ok && /a\.txt/.test(r1.out || ''), `C0 THE POSITIVE CONTROL: the measured listing was asked on conn ${t0 ? t0.conn : '?'}, answered, and returned (+${r1.s} s) — the scene can list`, { r1, rec: S.rec.slice(0, 6) }); return; }
  // each cell's premise, on the stand-in's own record
  let formed = !!t0 && t0.proto === (o.h1 ? 'h1' : 'h2');
  if (/^[DKM]/.test(id)) formed = formed && t0.conn === dcid && t0.deaf && S.rec.filter((r) => r.conn !== dcid).every((r) => r.answered || r.endAt !== null);
  if (id === 'L1') formed = formed && t0.how === 'late' && (t0.headersAt === null || (t0.lateAt !== null && t0.headersAt >= t0.lateAt)) && tries.slice(1).every((r) => r.how === 'withhold');
  if (id.startsWith('W')) formed = formed && tries.every((r) => r.how === 'withhold' && r.headersAt === null);
  if (id.startsWith('S')) formed = formed && tries.every((r) => r.how === 'silent' && r.headersAt !== null && !r.answered);
  // the further listings were asked; under HTTP/2 (but the deaf cells, whose measure that is) they rode the first try's connection
  // (a listing that ended before its first neighbour was due asked none: r10132 — D4's «none» was that)
  const due = r1.s === null || r1.s === undefined || r1.capped ? Math.floor((CAP_S - 1) / o.feedEvery) : Math.floor(r1.s / o.feedEvery);
  if (o.feedEvery) formed = formed && feeds.length >= Math.min(due, 1) && (o.h1 || /^[DKM]/.test(id) || feeds.every((r) => r.conn === t0.conn));
  if (o.logLevel === 'DEBUG') formed = formed && own.length > 0;   // D3: the program's own lines on its tries were written
  ok(formed, `${id}: its premise formed on the stand-in's record — ${what} (tries: ${triesSay}; further: ${feedsSay})${formed ? '' : ' — NOT FORMED'}`);
  console.log(`  MEASURED: the listing ${c.cut || sayEnd(r1)}; tries ${triesSay}; the deaf connection ${c1Say}; the client's frames on it after the start: ${f1Say}; further listings: ${feedsSay}; leaving it: ${leaveSay}`);
}

async function costCell(id, { h1 = false, extraArgs = [] }, ctx) {
  const S = ctx.S = await standIn(() => 'answer', null, PAIR);
  fs.writeFileSync(CONF, webdavConf(S.port), { mode: 0o600 });
  const port = await freePort(), log = ctx.log = path.join(LOGS, `${id}.log`);
  const h = await program(['rcd', '--config', CONF, '--rc-addr', `127.0.0.1:${port}`, '--rc-no-auth', '--ca-cert', CERT, ...TIMEOUTS, '--log-level', 'NOTICE', '--log-file', log, ...(h1 ? ['--disable-http2'] : []), ...extraArgs], async () => (await rcCall(port, 'rc/noop', {}, 2000)).ok, ctx);
  const warm = h.ready ? await rcCall(port, 'operations/list', { fs: 'stand:', remote: '' }, WARM_MS, ctx.bag) : { ok: false, error: h.why(), s: 0 };
  const phase = async (run) => { const c0 = S.conns.length, t0 = Date.now(); const res = await run(); return { conns: S.conns.length - c0, s: Math.round((Date.now() - t0) / 100) / 10, ok: res.filter((r) => r.ok).length, n: res.length, capped: res.some((r) => r.capped) }; };
  let par = null, ser = null;
  if (warm.ok) {
    par = await phase(() => Promise.all(Array.from({ length: N_LIST }, (_, k) => rcCall(port, 'operations/list', { fs: 'stand:', remote: `a${k + 1}` }, CAP_S * 1000, ctx.bag))));
    const t1 = Date.now();
    ser = await phase(async () => {
      const out = [];
      for (let k = 0; k < N_LIST; k++) { const left = CAP_S * 1000 - (Date.now() - t1); if (left <= 0) { out.push({ ok: false, capped: true }); break; } out.push(await rcCall(port, 'operations/list', { fs: 'stand:', remote: `b${k + 1}` }, left, ctx.bag)); }
      return out;
    });
  }
  S.cellEndAt = S.at();
  await h.end();
  for (const q of ctx.bag) { try { q.destroy(); } catch { } }
  await S.close();
  return { id, h, warm, par, ser, S, log: logLines(log) };
}
async function costRun(id) {
  const [what, o] = COST.get(id);
  console.log(`${id} ${what} — ${N_LIST} listings at once, then ${N_LIST} one after another; each phase capped at ${CAP_S} s, the cell's deadline ${worstS(id) + SLACK_S} s`);
  const c = await inDeadline(id, (ctx) => costCell(id, o, ctx));
  const h = c.h || { far: new Set(), ready: false, why: () => 'never started' }, warm = c.warm || { ok: false, error: c.cut || 'not reached' };
  const say = (ph) => (!ph ? 'not run' : `${ph.ok} of ${ph.n} answered${ph.capped ? ' (CAPPED)' : ''}; ${ph.conns} connection(s) opened (each a TLS handshake); the last answer at +${ph.s} s`);
  costRows.push({ id, what, par: say(c.par), ser: say(c.ser), far: h.far.size ? [...h.far].join(' · ') : 'none' });
  console.log(`  MEASURED: at once — ${say(c.par)}; one after another — ${say(c.ser)}`);
  ok(!c.cut, `${id}: the cell ended by itself, inside its own deadline${c.cut ? ` — ${c.cut}` : ''}`);
  ok(h.ready && warm.ok, `${id}: the program's remote control answered and the warm listing of the root returned (${h.ready ? (warm.ok ? `+${warm.s} s` : warm.error || 'no answer') : h.why()})`);
  ok(h.far.size === 0, `${id}: the program's own sockets reached nothing past the loopback (${h.far.size ? [...h.far].join(', ') : 'none'})`);
  const formed = !!c.par && !!c.ser && c.par.ok === N_LIST && c.ser.ok === N_LIST;
  ok(formed, `${id}: its premise formed — every listing of both phases answered (${say(c.par)} · ${say(c.ser)})${formed ? '' : ' — NOT FORMED'}`);
}
const chead = `| cell | ${N_LIST} listings at once | ${N_LIST} listings one after another | the program's sockets past the loopback | the setting |`;
const cline = (r) => `| ${r.id} | ${esc(r.par)} | ${esc(r.ser)} | ${esc(r.far)} | ${esc(r.what)} |`;

async function refusedRun(id) {
  const [what, o] = REFUSED.get(id);
  console.log(`${id} ${what} — its read capped at ${CAP_S} s, the cell's deadline ${worstS(id) + SLACK_S} s`);
  const c = await inDeadline(id, (ctx) => servedCell(id, o, ctx));
  const S = c.S || blankS, h = c.h || { far: new Set(), ready: false, why: () => 'never started' }, got = c.got || { status: null, error: c.cut || 'not reached', s: null }, log = c.log || [];
  const recSay = S.rec.slice(0, 8).map((r) => `#${r.n} ${r.proto} conn ${r.conn} ${r.method} ${r.path}${r.form.length ? ` (form fields: ${r.form.join(', ')})` : ''} → ${r.how}`).join(' | ') || 'nothing asked';
  const gotSay = c.cut ? c.cut : got.capped ? `NOT ENDED AT THE CAP (${CAP_S} s)${got.status !== null ? `, its status ${got.status} came` : ''}` : got.status !== null ? `HTTP ${got.status} at +${got.s} s${got.cut ? ` — ${got.cut}` : ''}` : `no answer: ${got.error}`;
  const way = id === 'R2' || c.cut ? null : wayOf({ ended: c.ended, ready: !!h.ready, got });
  const waySay = id === 'R2' ? '(not this cell\'s question)' : way === 'ended' ? `ENDED BY ITSELF after ${c.stood} s (${c.ended})` : way === 'read' ? 'it listened, the read was made' : way === 'stands' ? `STOOD SILENT for ${c.stood} s: alive, nothing listening${c.waits ? `; ${c.waits}` : ''}` : 'none of the known ways';
  refusedRows.push({ id, what, rec: recSay, got: gotSay, way: waySay, far: h.far.size ? [...h.far].join(' · ') : 'none', log: log.slice(0, 16), more: Math.max(0, log.length - 16) });
  console.log(`  the stand-in's record: ${recSay}\n  the reader got: ${gotSay}\n  MEASURED, the way it went: ${waySay}\n  the daemon's own log (${log.length} line(s)):\n${log.slice(0, 16).map((l) => `    ${l.slice(0, 300)}`).join('\n')}`);
  ok(!c.cut, `${id}: the cell ended by itself, inside its own deadline${c.cut ? ` — ${c.cut}` : ''}`);
  ok(h.far.size === 0, `${id}: the program's own sockets reached nothing past the loopback (${h.far.size ? [...h.far].join(', ') : 'none'})`);
  if (id === 'R2') {
    const formed = S.rec.some((r) => r.method === 'GET' && r.how === '401' && r.answered);
    ok(formed && log.length > 0, `R2: its premise formed on the stand-in's record (${recSay}) and the daemon wrote ${log.length} line(s) at NOTICE${formed && log.length ? '' : ' — NOT FORMED'}`);
    return;
  }
  // the scene: the sign-in asked for and refused, nothing else asked of the stand-in, the refusal in the program's own log. R1 is formed
  // when the program then ENDED BY ITSELF or was READ; standing silent is what a person would meet as a storage that never comes up: red
  const refused = S.rec.some((r) => r.how === 'refuse-token' && r.answered) && S.rec.every((r) => r.path.split('?')[0] === '/token'), told = log.some((l) => l.includes('invalid_grant'));
  const formed = refused && told && (way === 'ended' || way === 'read' || (id === 'R3' && way === 'stands'));
  ok(formed, `${id}: its premise formed on the stand-in's record (${recSay}); the refusal ${told ? 'is' : 'is NOT'} in the program's own log (${log.length} line(s) at NOTICE); ${waySay}${formed ? '' : ' — NOT FORMED'}`);
}

// ── THE PRESSURE CELLS (主开发 r10257 (d) / r10263): HOW MANY REQUESTS THE HUB's OWN WALKS AND CHECKS MAKE ──
// THE STAND-IN: a WebDAV folder tree served from this process's memory on the loopback (plain HTTP/1.1: what is counted here is
// requests, never a transport), EVERY request recorded with its time to the millisecond — a PROPFIND of a folder (Depth 1) lists its
// children, Depth 0 the item alone, a GET a file's bytes (its Range honoured); a write is refused (403) and recorded, nothing is written.
// THE TREE: two files at the root and the told folder `ctx`: 3 folders under it, each 2, each 2, each 1 — four levels (the Context
// walk's own depth), 34 folders with one note each.
// THE HUB's OWN CALLS, made as functions in THIS process — NO hub is started, no data folder but the cell's own scratch one is named:
// a MountManager built over that folder (its record a OneDrive storage, so its row, its checks and their clock are OneDrive's), its
// record's remote RESOLVED to the stand-in by the suite's own `_rcloneFor` (the record's config only — the checks' argv, bounds and
// clock are the product's), its program the handed one (`rcloneBin`); THE STARTER is the suite's own, each child held and bounded.
//   A1 the liveness sweep's two probes: src/mounts.js _probeMountpoint (`ls -d`, then `ls` of the root), at the row's own bounds
//   A2 the fresh checks: src/mounts.js _accessErrorFor (its 10-minute clock) → _probeBackendAccess + _probeBackendRead
//   A5 the Context table's walk of a told folder: the product's SafeFs worker op `contextFiles` (task-groups _readSig's walk)
//   A7 the remote machine's sync pass: src/ctx-sync.js syncGroupCtxOverDevice, its device a stand-in that keeps nothing
// THE MOUNT (P1 / P2), in step zero's form: the handed program, the hub's own argv for a OneDrive storage by the product's builder
// (src/mount-argv.js rcloneMountArgs, the OneDrive row), its mount point and cache in this run's scratch root, no control socket; ended
// by a lazy unmount FIRST on every way out (the exit belt above), and A MOUNT LEFT STANDING IS SAID LOUDLY (red, its path named).
// THE CLOCKS, said on every line of the table: the folder cache at 60 s STANDS FOR THE ROW's HOUR (60× compressed); A2's ten minutes
// are moved by its own map (`_oauthProbeAt`), never waited; every other time is real.
const PROVIDERS_P = require(path.join(REPO, 'src/mount-providers/index.js'));
const ONEDRIVE_ROW = PROVIDERS_P.rowOf('onedrive');
const LIV_P = require(path.join(REPO, 'src/mount-liveness.js'));
const CTX_P = require(path.join(REPO, 'src/ctx-sync.js'));
const { SafeFs: SafeFsP } = require(path.join(REPO, 'src/safe-fs.js'));
const CS_P = require(path.join(REPO, 'src/server/child-starter.js'));
const MM_P = require(path.join(REPO, 'src/mounts.js')).MountManager;
const FAN = [3, 2, 2, 1], DIR_CACHE_STANDS = '60s', DIR_CACHE_FOR = '1h', STANDS_MS = 60000, TEN_MIN_MS = 10 * 60000, IDLE_EVERY_MS = 10000;
const PRESS_CLOCKS = [
  `THE CLOCKS: on P1 and P2 the folder cache is ${DIR_CACHE_STANDS} STANDING FOR THE ROW's ${DIR_CACHE_FOR} (60× compressed: a «+60 s» there is the row's «+1 h»); A2's ten minutes are moved by its own map, never waited; every other time on every line is real.`,
  'THE STAND-IN speaks WebDAV (plain HTTP/1.1, the loopback): a «listing» is a PROPFIND of a folder (Depth 1), a «stat» one of an item alone (Depth 0), a «read» a GET or HEAD; it takes no write.',
];
const pressRows = [], pressNotes = [];
const phead = '| cell | the moment | the product\'s own call | requests: all (listings · stats · reads · other) | first → last, from the moment\'s start | the busiest second | each request\'s time (s from the moment\'s start) | the clock |';
const pline = (r) => `| ${r.id} | ${esc(r.label)} | ${esc(r.call)} | ${r.n} (${r.lists} · ${r.stats} · ${r.gets} · ${r.other}) | ${esc(r.span)} | ${r.busiest} | ${esc(r.times)} | ${esc(r.clock)} |`;
const SOURCE_LINES = [
  '## what only the OneDrive backend asks — READ FROM THE SOURCE at rclone v1.76.1 (backend/onedrive/onedrive.go), NEVER measured here: the stand-in speaks WebDAV',
  '- EVERY rclone process of a OneDrive storage — the daemon, and EACH of the fresh checks\' three — asks the drive\'s ROOT ITEM once at its start: onedrive.go 1364 (NewFs: readMetaDataForPath of ""; the hub hands no root folder id). So a connect adds 1 for the daemon and every turn of the fresh checks adds 3.',
  '- the daemon\'s CHANGE POLL: its first delta request once at its start (onedrive.go 3318), then ONE every --poll-interval (3345-3348, the ticker: the row\'s 1 m, so 60 an hour), one request a page of changes (3424-3469), each through the pacer with its retries (3383-3387; v1.69.3 asked outside it, once), under the cap (fs/fshttp/http.go 651: accounting.LimitTPS in RoundTrip).',
  '- a refused FIRST delta request ends the poll for that daemon\'s life (onedrive.go 3319-3322); a refused later one keeps its token (3349-3356) and the next turn asks from it (v1.69.3 emptied it).',
];
const press = { starter: false, flags: null };
const hasFlagP = (name) => {
  if (press.flags === null) press.flags = spawnSync(RCLONE, ['help', 'flags'], { encoding: 'utf8', timeout: 20000, env: ENV, cwd: ROOT }).stdout || '';
  return new RegExp(`(^|\\s)--${name.replace(/[-]/g, '\\-')}(\\s|=|$)`, 'm').test(press.flags);
};
const mountedAt = (mp) => { try { return fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').some((l) => l.split(' ')[4] === mp); } catch { return false; } };
const ownMounts = () => { try { return fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').filter((l) => String(l.split(' ')[4] || '').startsWith(`${ROOT}${path.sep}`)).length; } catch { return -1; } };
/** THE TREE: path ('/a/' a folder, '/a/b.md' a file) → {dir, kids} | {dir: false, size} */
function pressTree() {
  const T = new Map();
  const add = (parent, name, isDir, size = 12) => { T.get(parent).kids.push(isDir ? `${name}/` : name); T.set(parent + name + (isDir ? '/' : ''), isDir ? { dir: true, kids: [] } : { dir: false, size }); };
  T.set('/', { dir: true, kids: [] });
  add('/', 'a.txt', false, 8); add('/', 'b.txt', false, 8); add('/', 'ctx', true);
  const grow = (p, lvl) => { add(p, 'note.md', false); if (lvl >= FAN.length) return; for (let i = 1; i <= FAN[lvl]; i++) { add(p, `f${lvl + 1}-${i}`, true); grow(`${p}f${lvl + 1}-${i}/`, lvl + 1); } };
  grow('/ctx/', 0);
  return T;
}
const TREE_FOLDERS = [...pressTree().entries()].filter(([k, e]) => e.dir && k.startsWith('/ctx/')).length;   // 34: the told folder and its 33
async function treeStandIn(T) {
  const t0 = Date.now();
  const S = { rec: [], armedAt: 0, cellEndAt: Infinity, at: () => Math.round((Date.now() - t0) / 100) / 10, ms: () => Date.now() - t0 };
  const entry = (href, e) => `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${e.dir ? '<d:resourcetype><d:collection/></d:resourcetype>' : `<d:resourcetype/><d:getcontentlength>${e.size}</d:getcontentlength>`}<d:getlastmodified>Mon, 07 Dec 2026 00:00:00 GMT</d:getlastmodified></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
  const bytesOf = (p, e) => Buffer.from(`${p}\n${'.'.repeat(e.size)}`).subarray(0, e.size);
  const srv = http.createServer((req, res) => {
    let p = '/'; try { p = decodeURIComponent(String(req.url || '/').split('?')[0]); } catch { p = String(req.url || '/'); }
    const depth = String(req.headers.depth === undefined ? 'infinity' : req.headers.depth);
    const r = { n: S.rec.length + 1, ms: S.ms(), method: req.method, path: p, depth, status: 0 };
    S.rec.push(r);
    req.resume();
    const send = (status, headers, body) => { r.status = status; try { res.writeHead(status, headers); res.end(body); } catch { } };
    const key = T.has(p) ? p : T.has(`${p}/`) ? `${p}/` : null, e = key ? T.get(key) : null;
    if (req.method === 'PROPFIND') {
      if (!e) return send(404, { 'content-type': 'text/plain' }, 'not here');
      const kids = e.dir && depth !== '0' ? e.kids.map((k) => entry(key + k, T.get(key + k))).join('') : '';
      return send(207, { 'content-type': 'application/xml; charset=utf-8' }, `<?xml version="1.0" encoding="utf-8"?>\n<d:multistatus xmlns:d="DAV:">${entry(key, e)}${kids}</d:multistatus>\n`);
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (!e || e.dir) return send(404, { 'content-type': 'text/plain' }, 'not here');
      const all = bytesOf(key, e), m = /^bytes=(\d+)-(\d*)$/.exec(String(req.headers.range || ''));
      if (m) {
        const a = Number(m[1]), b = m[2] === '' ? all.length - 1 : Math.min(Number(m[2]), all.length - 1);
        if (a >= all.length) return send(416, { 'content-range': `bytes */${all.length}` }, '');
        return send(206, { 'content-type': 'application/octet-stream', 'content-range': `bytes ${a}-${b}/${all.length}`, 'content-length': b - a + 1 }, req.method === 'HEAD' ? '' : all.subarray(a, b + 1));
      }
      return send(200, { 'content-type': 'application/octet-stream', 'content-length': all.length }, req.method === 'HEAD' ? '' : all);
    }
    send(403, { 'content-type': 'text/plain' }, 'the stand-in takes no write');
  });
  const sockets = new Set();
  srv.on('connection', (so) => { sockets.add(so); so.on('close', () => sockets.delete(so)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  S.port = srv.address().port;
  S.close = async () => { for (const so of sockets) { try { so.destroy(); } catch { } } await new Promise((r) => { try { srv.close(() => r()); } catch { r(); } setTimeout(r, 3000).unref(); }); };
  return S;
}
/** THE STARTER, the suite's own (as step zero's): each child spawned here, held by number and start, ended at its bound */
function pressStarter() {
  if (press.starter) return;
  press.starter = true;
  CS_P.setChildStarter({ run: (cmd, args, o = {}) => new Promise((res) => {
    const env = o.wholeEnv && o.env ? o.env : { ...ENV, ...(o.envAdd || {}) };
    let c = null;
    try { c = spawn(cmd, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { res({ started: false, code: null, error: String((e && e.message) || e) }); return; }
    const h = { child: c, pid: c.pid, start: null };
    held.add(h);
    setImmediate(() => { h.start = startOf(c.pid); });
    const out = [], err = [];
    let size = 0, done = false;
    c.stdout.on('data', (d) => { if (size < (1 << 20)) { out.push(d); size += d.length; } });
    c.stderr.on('data', (d) => { if (err.length < 64) err.push(d); });
    const timer = setTimeout(() => { if (done) return; done = true; if (o.onTimeout) { try { o.onTimeout(c.pid); } catch { } } try { c.kill('SIGKILL'); } catch { } res({ started: true, timedOut: true }); }, o.timeoutMs || 20000);
    c.on('error', (e) => { held.delete(h); if (done) return; done = true; clearTimeout(timer); res({ started: false, code: null, error: String((e && e.message) || e) }); });
    c.on('close', (code) => { held.delete(h); if (done) { if (o.onLateExit) { try { o.onLateExit(code); } catch { } } return; } done = true; clearTimeout(timer); res({ started: true, code, stdout: Buffer.concat(out).toString(), stderr: Buffer.concat(err).toString() }); });
  }) });
}
/** the hub's manager over the cell's own scratch folder: its record a OneDrive storage, its remote resolved to the stand-in */
function pressManager(id, port) {
  const dataDir = path.join(ROOT, `hub-${id}`);
  fs.mkdirSync(dataDir, { recursive: true });
  const mm = new MM_P({ dataDir, broadcast: () => { } });
  mm.maybeUpgradePinnedRclone = () => { }; mm.rcloneAvailable = () => true; mm.rcloneBin = () => RCLONE;
  mm._rcloneFor = () => ({ env: { ...ENV, RCLONE_CONFIG_VS_TYPE: 'webdav', RCLONE_CONFIG_VS_URL: `http://127.0.0.1:${port}/`, RCLONE_CONFIG_VS_VENDOR: 'other' }, remote: 'VS:' });
  const rec = { id: 'od', name: 'od', type: 'onedrive', desired: 'mounted' };
  mm._state.mounts.push(rec);
  return { mm, rec };
}
/** a moment's requests, by kind, with their times from the moment's start */
function statOf(S, ph) {
  const rs = S.rec.slice(ph.from, ph.to);
  const lists = rs.filter((r) => r.method === 'PROPFIND' && r.depth !== '0').length, stats = rs.filter((r) => r.method === 'PROPFIND' && r.depth === '0').length;
  const gets = rs.filter((r) => r.method === 'GET' || r.method === 'HEAD').length, t = rs.map((r) => r.ms - ph.m0);
  let busiest = 0;
  for (let i = 0, j = 0; i < t.length; i++) { while (t[i] - t[j] >= 1000) j++; busiest = Math.max(busiest, i - j + 1); }
  return { n: rs.length, lists, stats, gets, other: rs.length - lists - stats - gets, busiest,
    span: t.length ? `+${(t[0] / 1000).toFixed(2)} → +${(t[t.length - 1] / 1000).toFixed(2)} s (the moment took ${((ph.m1 - ph.m0) / 1000).toFixed(2)} s)` : `none (the moment took ${((ph.m1 - ph.m0) / 1000).toFixed(2)} s)`,
    times: t.length ? t.slice(0, 48).map((x) => (x / 1000).toFixed(2)).join(' ') + (t.length > 48 ? ` … ${t.length} in all` : '') : '—' };
}
/** one moment: its requests are those the stand-in recorded between its start and its end (the moments run one after another) */
function momentOf(S, list) {
  return async (label, call, clock, fn) => {
    const ph = { label, call, clock, from: S.rec.length, m0: S.ms(), said: '' };
    let r;
    try { r = await fn(); } catch (e) { r = `it threw: ${(e && e.message) || e}`; }
    ph.to = S.rec.length; ph.m1 = S.ms(); ph.said = typeof r === 'string' ? r : JSON.stringify(r);
    list.push(ph);
    console.log(`  ${label} — ${ph.said} — ${ph.to - ph.from} request(s)`);
    return r;
  };
}
// P0 — THE FRESH CHECKS, no mount (主开发 r10263: first, and standing alone if the mount scenes are ever refused)
async function checksCell(id, ctx) {
  const T = pressTree(), S = ctx.S = await treeStandIn(T);
  pressStarter();
  const { mm, rec } = pressManager(id, S.port), phases = [], moment = momentOf(S, phases);
  const acc = await moment('the access check: ONE fresh process, an lsf of the root (depth 1)', 'src/mounts.js _probeBackendAccess', 'real', () => mm._probeBackendAccess(rec));
  const rd = await moment('the read check: TWO fresh processes, an lsf of the root\'s files, then one byte of the first', 'src/mounts.js _probeBackendRead', 'real', () => mm._probeBackendRead(rec));
  S.cellEndAt = S.at();
  await S.close();
  return { id, S, phases, acc, rd };
}
// P1 / P2 — A MOUNT in step zero's form
async function mountCell(id, { burst }, ctx) {
  const T = pressTree(), S = ctx.S = await treeStandIn(T);
  pressStarter();
  const mp = path.join(ROOT, `mp-${id}`), cache = path.join(ROOT, `cache-${id}`), log = ctx.log = path.join(LOGS, `${id}.log`);
  for (const d of [mp, cache]) fs.mkdirSync(d, { recursive: true });
  if (!fs.existsSync(CONF)) fs.writeFileSync(CONF, '', { mode: 0o600 });
  // the hub's OWN argv for a OneDrive storage's cached mount (the OneDrive row: its rate, its folder cache), by the product's builder;
  // THREE cells changed and said: the folder cache 60 s for the hour; the change poll off (WebDAV has none to poll); the cap's burst
  const argv = MA.rcloneMountArgs({ row: ONEDRIVE_ROW, remote: 'tree:', mountpoint: mp, cacheDir: cache, hasFlag: hasFlagP });
  const swap = (f, v) => { const i = argv.indexOf(f); if (i > 0) { const was = argv[i + 1]; argv[i + 1] = v; return `${f} ${was} → ${v}`; } return `${f} NOT in the argv`; };
  const swaps = [swap('--dir-cache-time', DIR_CACHE_STANDS), swap('--poll-interval', '0'), swap('--tpslimit-burst', String(burst))];
  const env = { ...ENV, RCLONE_CONFIG_TREE_TYPE: 'webdav', RCLONE_CONFIG_TREE_URL: `http://127.0.0.1:${S.port}/`, RCLONE_CONFIG_TREE_VENDOR: 'other' };
  mountsOwned.add(mp);
  const h = await program([...argv, '--config', CONF, '--log-file', log], async () => mountedAt(mp), ctx, READY_MS, env);
  const end0 = h.end;
  h.end = async () => { unmountQuiet(mp); await end0(); };   // the mount FIRST, then its daemon by its handle
  const phases = [], out = { id, S, h, phases, argv, swaps, burst, mp };
  if (!h.ready) { out.notMounted = h.why(); await h.end(); await S.close(); return out; }
  phases.push({ label: 'CONNECT: the daemon\'s start (its spawn to its mount standing, then 3 s)', call: 'rclone mount with the hub\'s argv', clock: `the folder cache ${DIR_CACHE_STANDS} for ${DIR_CACHE_FOR}`, from: 0, m0: 0, to: 0, m1: 0, said: '' });
  await sleep(3000);
  phases[0].to = S.rec.length; phases[0].m1 = S.ms(); phases[0].said = 'mounted';
  const { mm, rec } = pressManager(id, S.port), moment = momentOf(S, phases), P = LIV_P.probeCell(ONEDRIVE_ROW);
  const pool = new SafeFsP({ poolSize: 1, name: `press-${id}` });
  const dm = { runCmd: async () => ({ stdout: '' }), fsMkdir: async () => { }, fsWrite: async () => { }, fsWriteStream: async () => { }, fsReadRange: async () => null, fsStat: async () => { throw new Error('ENOENT: no such file or directory'); } };
  const hosts = { deviceBounded: async () => dm };
  const CTXD = path.join(mp, 'ctx'), C = `the folder cache ${DIR_CACHE_STANDS} for ${DIR_CACHE_FOR}`;
  const sweep = async () => { const a = await mm._probeMountpoint(mp, P.attrMs, 'attr'); const l = a.health === 'ok' ? await mm._probeMountpoint(mp, P.listMs) : { health: 'skipped' }; return `ls -d ${a.health} (${a.ms} ms) · ls ${l.health}${l.ms !== undefined ? ` (${l.ms} ms)` : ''}`; };
  const checks = async () => { const said = await mm._accessErrorFor(rec, mp, 'ok'); return `its answer ${said === null ? 'null (no error)' : said === undefined ? 'undefined (nothing proven)' : JSON.stringify(String(said).slice(0, 80))}`; };
  const walk = async () => { const r = await pool.call('contextFiles', { path: CTXD, cap: 401 }, { timeoutMs: 120000 }); out.lastWalk = Array.isArray(r) ? r.length : -1; return `${Array.isArray(r) ? r.length : '?'} file(s) named`; };
  const sync = async () => { const r = await CTX_P.syncGroupCtxOverDevice({ hosts, hostId: 'stand-in-machine', group: { id: 'g-press', contextDir: CTXD }, remoteDir: '/stand-in/ctx' }); out.lastPushed = r.pushed; return `${r.pushed} file(s) read and handed to a stand-in device that keeps nothing`; };
  try {
    out.sweep1 = await moment('CONNECT: the first sweep\'s two probes (ls -d, then ls of the root)', 'src/mounts.js _probeMountpoint ×2', C, sweep);
    out.checks1 = await moment('CONNECT: the fresh checks\' first turn (three processes, OUTSIDE the daemon: its cap and pacer do not hold them)', 'src/mounts.js _accessErrorFor → _probeBackendAccess + _probeBackendRead', C, checks);
    out.walk1 = await moment(`CONNECT: the Context table's walk of a told folder (${TREE_FOLDERS} folders, four levels; the folder cache empty)`, 'the SafeFs op contextFiles (task-groups _readSig)', C, walk);
    out.walk1Files = out.lastWalk;
    const walkedAt = S.ms();
    out.sync1 = await moment('CONNECT: the remote machine\'s sync pass (the whole folder walked, every file read)', 'src/ctx-sync.js syncGroupCtxOverDevice', C, sync);
    out.sync1Pushed = out.lastPushed;
    out.walkIn = await moment('INSIDE THE FOLDER CACHE: the same walk again', 'the SafeFs op contextFiles', C, walk);
    // THE IDLE SWEEPS until the compressed hour: each the two probes and the checks' clock (A2 runs only past its ten minutes)
    for (let k = 1; S.ms() - walkedAt < STANDS_MS - IDLE_EVERY_MS && k <= 6; k++) {
      await moment(`IDLE sweep ${k} (+${Math.round((S.ms() - walkedAt) / 1000)} s after the first walk): the two probes and the checks' clock`, '_probeMountpoint ×2 · _accessErrorFor', C, async () => `${await sweep()} · checks: ${await checks()}`);
      await sleep(IDLE_EVERY_MS);
    }
    // A2's TEN MINUTES, by its own map: the clock it reads moved back past its bound — never waited
    out.checks2 = await moment('THE FRESH CHECKS\' next turn: their clock moved past its ten minutes by its own map (_oauthProbeAt)', 'src/mounts.js _accessErrorFor', `A2's ${TEN_MIN_MS / 60000} min moved, not waited`, async () => { (mm._oauthProbeAt ??= new Map()).set(rec.id, Date.now() - TEN_MIN_MS - 1000); return checks(); });
    // THE FALL-DUE: past the compressed hour from the first walk's end (+ 3 s, the kernel's own attribute time aside)
    const left = walkedAt + STANDS_MS + 3000 - S.ms();
    if (left > 0) await sleep(left);
    out.sweepDue = await moment('THE FALL-DUE: the first sweep past the folder cache', 'src/mounts.js _probeMountpoint ×2', C, sweep);
    out.walkDue = await moment('THE FALL-DUE: the Context table\'s walk past the folder cache — every folder it listed fell due together', 'the SafeFs op contextFiles', C, walk);
    out.walkDueFiles = out.lastWalk;
    out.syncDue = await moment('THE FALL-DUE: the remote machine\'s sync pass after it', 'src/ctx-sync.js syncGroupCtxOverDevice', C, sync);
  } finally {
    try { pool.close(); } catch { }
    S.cellEndAt = S.at();
    await h.end();
    await sleep(500);
    out.standing = mountedAt(mp);
    await S.close();
  }
  return out;
}
// F1 — LISTINGS OF A DAY, AND THE HUB'S OWN WORD TO FORGET (主开发 r19271): the socket lies in this run's scratch root, never where the hub's own mounts have theirs
async function forgetCell(id, ctx) {
  const T = pressTree(), S = ctx.S = await treeStandIn(T);
  pressStarter();
  const mp = path.join(ROOT, `mp-${id}`), cache = path.join(ROOT, `cache-${id}`), sock = path.join(ROOT, 'f1.sock'), log = ctx.log = path.join(LOGS, `${id}.log`);
  for (const d of [mp, cache]) fs.mkdirSync(d, { recursive: true });
  if (!fs.existsSync(CONF)) fs.writeFileSync(CONF, '', { mode: 0o600 });
  // ONE cell changed and said: the change poll off (WebDAV has none to poll); the listings' time is the row's own
  const argv = MA.rcloneMountArgs({ row: ONEDRIVE_ROW, remote: 'tree:', mountpoint: mp, cacheDir: cache, hasFlag: hasFlagP, rcSocket: sock });
  const cell = (f) => { const i = argv.indexOf(f); return i > 0 ? argv[i + 1] : null; }, p0 = argv.indexOf('--poll-interval'), swaps = [p0 > 0 ? `--poll-interval ${argv[p0 + 1]} → 0` : '--poll-interval NOT in the argv']; if (p0 > 0) argv[p0 + 1] = '0';
  const env = { ...ENV, RCLONE_CONFIG_TREE_TYPE: 'webdav', RCLONE_CONFIG_TREE_URL: `http://127.0.0.1:${S.port}/`, RCLONE_CONFIG_TREE_VENDOR: 'other' };
  mountsOwned.add(mp);
  const h = await program([...argv, '--config', CONF, '--log-file', log], async () => mountedAt(mp), ctx, READY_MS, env), end0 = h.end;
  h.end = async () => { unmountQuiet(mp); await end0(); };   // the mount FIRST, then its program by its handle
  const phases = [], out = { id, S, h, phases, argv, swaps, mp, ttl: cell('--dir-cache-time'), addr: cell('--rc-addr') === `unix://${sock}`, asks: {} };
  if (!h.ready) { out.notMounted = h.why(); await h.end(); await S.close(); return out; }
  const { mm, rec } = pressManager(id, S.port), moment = momentOf(S, phases), pool = new SafeFsP({ poolSize: 1, name: `forget-${id}` }), CTXD = path.join(mp, 'ctx'), C = `real; the listings kept ${out.ttl} by the row`, warned = [], warn0 = console.warn;
  rec.customPath = mp; rec.driveId = 'd1'; mm._rcSocketPick = () => ({ path: sock, dir: ROOT, via: 'this run\'s scratch root' });
  const asked = (key) => { const p = phases.at(-1), st = statOf(S, p); out.asks[key] = { all: st.n, lists: st.lists }; }, look = (key, label) => moment(label, 'the SafeFs op contextFiles', C, async () => { const r = await pool.call('contextFiles', { path: CTXD, cap: 401 }, { timeoutMs: 120000 }); out[`${key}Files`] = Array.isArray(r) ? r.length : -1; return `${out[`${key}Files`]} file(s) named`; }).then(() => asked(key));
  const top = (key, label) => moment(label, 'src/mounts.js _probeMountpoint', C, async () => { const r = await mm._probeMountpoint(mp, LIV_P.probeCell(ONEDRIVE_ROW).listMs); return `ls ${r.health}`; }).then(() => asked(key));
  const forget = (key, label, listing) => moment(label, 'src/mounts.js _forgets', C, async () => { console.warn = (...a) => { warned.push(a.map(String).join(' ')); }; try { await mm._forgets(rec, listing, false); } finally { console.warn = warn0; } return warned.length ? warned.join(' / ') : 'its program did it'; }).then(() => asked(key));
  try {
    const st = await mm._rcAsk(rec, 'vfs/stats'); try { out.kept = JSON.parse(st.out).opt.DirCacheTime; } catch { out.kept = `no figure (${st.error || 'its answer could not be read'})`; }
    out.isMounted = mm.isMounted(rec);
    await top('root1', 'THE FIRST LOOK at the root'); await look('walk1', `THE FIRST LOOK: a walk of a told folder (${TREE_FOLDERS} folders, four levels)`);
    await look('walk2', 'A SECOND LOOK: the same walk');
    rec.stale = true; await forget('whole', 'THE HUB\'S WORD: every listing (its place among the vendor\'s changes is not trusted)', null); delete rec.stale;
    await look('walk3', 'THE NEXT LOOK: the same walk behind that word'); await look('walk4', '…and once more'); await top('root2', '…and the root');
    await forget('one', 'THE HUB\'S WORD: one folder at the top, which lies on another drive, and all below it', 'd1#1;a.txt\nd1#2;b.txt\nd2#3;ctx/\n');
    await top('root3', 'THE NEXT LOOK at the root: the program marks the folder above a forgotten one old as well'); await look('walk5', 'THE NEXT LOOK at that folder: the same walk');
  } finally {
    console.warn = warn0; try { pool.close(); } catch { }
    out.warned = warned; S.cellEndAt = S.at();
    await h.end();
    await sleep(500);
    out.standing = mountedAt(mp);
    await S.close();
  }
  return out;
}
async function pressRun(id) {
  const [what, o] = PRESS.get(id);
  console.log(`${id} ${what} — the cell's deadline ${worstS(id) + SLACK_S} s`);
  const isMount = id !== 'P0';
  if (isMount) {
    FUSERMOUNT = FUSERMOUNT || (spawnSync('sh', ['-c', 'command -v fusermount3 || command -v fusermount'], { encoding: 'utf8' }).stdout || '').trim().split('\n')[0] || null;
    if (!FUSERMOUNT || !fs.existsSync('/dev/fuse')) {
      pressNotes.push(`- ${id}: NOT RUN — this machine has ${FUSERMOUNT ? 'no /dev/fuse' : 'no fusermount3 or fusermount'}; the mount scenes need both (P0 stands without them)`);
      ok(false, `${id}: NOT RUN — no ${FUSERMOUNT ? '/dev/fuse' : 'fusermount3 / fusermount'} here, a mount scene needs it (never a pass)`);
      return;
    }
  }
  const before = ownMounts();
  const c = await inDeadline(id, (ctx) => (o.forgets ? forgetCell(id, ctx) : isMount ? mountCell(id, o, ctx) : checksCell(id, ctx)));
  const S = c.S || null, phases = c.phases || [];
  for (const ph of phases) { const st = S ? statOf(S, ph) : { n: 0, lists: 0, stats: 0, gets: 0, other: 0, busiest: 0, span: '—', times: '—' }; pressRows.push({ id, label: `${ph.label} → ${ph.said}`, call: ph.call, clock: ph.clock, ...st }); }
  if (isMount) {
    pressNotes.push(`- ${id}: the hub's argv for a OneDrive storage, by the product's builder, ${o.forgets ? 'one cell' : 'three cells'} changed and said: ${(c.swaps || []).join(' · ') || '(not built)'}${c.notMounted ? ` — NOT MOUNTED: ${c.notMounted}` : ''}`);
    if (c.argv) pressNotes.push(`- ${id}: its whole argv (the mount point and cache this run's own): ${c.argv.slice(3).join(' ')}`);
  }
  // a cell cut by its deadline never reached its own unmount: the suite tries once more, then A MOUNT STILL STANDING is said loudly
  const mpOwn = path.join(ROOT, `mp-${id}`);
  if (isMount && mountedAt(mpOwn)) { unmountQuiet(mpOwn); await sleep(500); }
  const after = ownMounts(), standing = isMount && mountedAt(mpOwn);
  console.log(`  (this run's own mounts under its scratch root: ${before} before the cell, ${after} after it)`);
  pressNotes.push(`- ${id}: this run's own mounts under its scratch root — ${before} before the cell, ${after} after it${c.cut ? ` · the cell: ${c.cut}` : ''}`);
  ok(!c.cut, `${id}: the cell ended by itself, inside its own deadline${c.cut ? ` — ${c.cut}` : ''}`);
  if (isMount) ok(!standing, standing ? `${id}: A MOUNT LEFT STANDING at ${mpOwn} — the integrator ends it by identity (its mount point is this run's scratch)` : `${id}: its mount is gone after the cell (unmounted by the suite)`);
  ok(!c.h || c.h.far.size === 0, `${id}: the program's own sockets reached nothing past the loopback (${c.h && c.h.far.size ? [...c.h.far].join(', ') : 'none'})`);
  // each cell's premise, on the stand-in's own record
  const lists = (key) => { const ph = phases.find((x) => x.label.startsWith(key)); return ph && S ? statOf(S, ph) : null; };
  if (!isMount) {
    const a = phases[0] && S ? statOf(S, phases[0]) : null, r = phases[1] && S ? statOf(S, phases[1]) : null;
    const formed = c.acc === 'ok' && c.rd === 'ok' && !!a && a.n >= 1 && !!r && r.n >= 2;
    ok(formed, `P0: its premise formed — the access check said «${c.acc}» (${a ? a.n : 0} request(s)), the read check «${c.rd}» (${r ? r.n : 0} request(s)): the hub's own checks reached the stand-in and were answered${formed ? '' : ' — NOT FORMED'}`);
    return;
  }
  if (o.forgets) {
    const a = c.asks || {}, all = [c.walk1Files, c.walk2Files, c.walk3Files, c.walk4Files, c.walk5Files], fresh = (k) => !!a[k] && a[k].lists >= TREE_FOLDERS, quiet = (k) => !!a[k] && a[k].all === 0;
    ok(!c.notMounted && c.addr === true && c.isMounted === true && (c.swaps || []).every((x) => !/NOT in the argv/.test(x)) && all.every((n) => n === TREE_FOLDERS) && fresh('walk1'), `F1: its premise formed — mounted with its control socket in this run's scratch root, each walk named ${all.join(', ')} of ${TREE_FOLDERS} notes, the first with ${a.walk1 ? a.walk1.lists : '?'} listing(s)`);
    ok(c.ttl === '24h' && c.kept === 24 * 3600e9, `F1: with that socket the hub asks for listings of a day (--dir-cache-time ${c.ttl}), and that is what the program says it keeps them for (${c.kept} ns)`);
    ok(quiet('walk2'), `F1: a second look asks the vendor NOTHING (${a.walk2 ? a.walk2.all : '?'} request(s))`);
    ok(quiet('whole') && fresh('walk3') && quiet('walk4') && quiet('root2') && (c.warned || []).length === 0, `F1: the hub's own word to forget asks the vendor nothing itself (${a.whole ? a.whole.all : '?'}); the next look asks again (${a.walk3 ? a.walk3.lists : '?'} listing(s)), and the one behind it nothing (${a.walk4 ? a.walk4.all : '?'}, at the root ${a.root2 ? a.root2.all : '?'})`);
    ok(quiet('one') && !!a.root3 && a.root3.lists === 1 && a.root3.all === 1 && fresh('walk5') && (c.warned || []).length === 0, `F1: told to forget one folder at the top, the program asks once for the folder above it (the root: ${a.root3 ? a.root3.all : '?'} request(s)) and again for that folder and all below it (${a.walk5 ? a.walk5.lists : '?'} listing(s))`);
    return;
  }
  const w1 = lists('CONNECT: the Context'), wi = lists('INSIDE THE FOLDER CACHE'), wd = lists('THE FALL-DUE: the Context');
  const formed = !c.notMounted && /ls -d ok/.test(String(c.sweep1 || '')) && c.walk1Files === TREE_FOLDERS && c.sync1Pushed === TREE_FOLDERS
    && !!w1 && w1.lists >= TREE_FOLDERS && !!wi && wi.lists === 0 && !!wd && wd.lists >= TREE_FOLDERS && c.walkDueFiles === TREE_FOLDERS
    && (c.swaps || []).every((x) => !/NOT in the argv/.test(x));
  ok(formed, `${id}: its premise formed — mounted, the first walk named ${c.walk1Files} of ${TREE_FOLDERS} notes with ${w1 ? w1.lists : '?'} listing(s), the same walk inside the cache ${wi ? wi.lists : '?'} listing(s) (the cache holds), the fall-due walk ${wd ? wd.lists : '?'} listing(s), the sync pass read ${c.sync1Pushed} file(s); the three cells changed${formed ? '' : ' — NOT FORMED'}`);
}

// THE RUN, in the handed order; the table after every cell
for (const id of RUN_IDS) {
  if (LISTING.has(id)) await listingRun(id); else if (COST.has(id)) await costRun(id); else if (PRESS.has(id)) await pressRun(id); else await refusedRun(id);
  done.push(id);
  writeTable(false);
}
const table = writeTable(true);
console.log(`\n${table.split('\n## every frame')[0]}`);
console.log(`  (the tables and the frames written to the handed path after every cell; at the end ${Buffer.byteLength(table)} bytes)`);
if (!ON_PIN) console.log(`  PARTIAL: the program is not the product's pin (${VER}, the pin ${PIN}) — these tables are that program's`);
report();
