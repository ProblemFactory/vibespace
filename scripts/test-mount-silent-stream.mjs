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
//     refused cells) — nothing is mounted, no FUSE, no mount point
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
// THE STAND-IN: a TLS front on the loopback (ALPN h2 and http/1.1) that TAPS every byte both ways and hands it to a plaintext h2c or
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
//      else the program's own default, one minute at v1.69.3)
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
//   R1 A REFUSED SIGN-IN: `rclone serve http` of a OneDrive remote whose token has expired; the stand-in REFUSES the refresh (400
//      invalid_grant); one read of the served root once it listens (its readiness bound 120 s: it starts through the refused sign-in;
//      the first row's never listened in 20 s) — the daemon's own log lines at the hub's level (NOTICE)
//   R2 A REFUSED READ: `rclone serve http` of the WebDAV stand-in; the listing answered, the file's GET answered 401; one read of the
//      file — the daemon's own log lines
// The program's timeout flags are the hub's own (src/mount-argv.js rcloneMountArgs, the cached mount's argv), read here, never typed;
// its Go version is its own (`rclone version`), printed.
// THE RESULT: two tables — the listing cells (the listing's end; every try of the folder: its connection, its time, what the stand-in
// did; the first connection's end; the client's frames on it after the start) and the refused cells (the stand-in's record, what the
// reader got, the daemon's log lines) — then every frame of every cell; printed, and WRITTEN AFTER EVERY CELL to the path the row hands in
// VS_SILENT_STREAM_TABLE (not handed ⇒ red by name): a row cut by its bound keeps what it measured (r10114 (i)). Measures are said,
// not judged; a premise that does not form is NOT FORMED (red).
// THE CELLS TO RUN (主开发 r10065): the row hands their list in VS_SILENT_STREAM_CELLS (ids, comma or space between), judged BEFORE
// anything starts — an unknown id refused by name, nothing started; not handed ⇒ all twenty-six, in the order above. HANDED, THEY RUN IN
// THE HANDED ORDER (r10114), each once. The first row ran seven (C0 D1 D2 D3 L1 R1 R2); the second D4 D5 D3 D2 R1 R2 (D2 again as the
// row's control); the third D6 D7 D3 D8 D9 D2 (r10132: D3 the control of the held-back close, D2 the row's); the fourth's cells
// K1 M1 C1 C2 C3 (r10137), ordered after the third is read. The W and S cells answered a wait the coordinator withdrew; they run only on a later word.
// WORST TIME by its own arithmetic: the sum of the handed cells' deadlines — a listing cell 300 s cap + 20 s readiness + 30 s warm
// listing (+ 10 s watch for a deaf cell) + 15 s; a cost cell 2 × 300 s (its two phases) + 20 + 30 + 15; R1 300 + 120 + 5 + 15; R2
// 300 + 20 + 5 + 15 — the third row's six ≈ 38 min, the fourth's five ≈ 46 min, all twenty-six ≈ 176 min; set-up aside. The run prints its own figure for the cells it was handed.
// Run: node scripts/test-mount-silent-stream.mjs   (the box row the coordinator orders; the lane that wrote it ran none)
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import tls from 'node:tls';
import http from 'node:http';
import http2 from 'node:http2';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, freePort, endRootedProcesses } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const CAP_S = 300, FEED_S = 10, POLL_S = 30, LATE_S = 150, SAMPLE_MS = 2000, READY_MS = 20000, WARM_MS = 30000;
// 主开发 r10114: a deaf cell keeps watching its connections GRACE_S after the measured listing's end (the first connection's fate);
// R1's program starts its OneDrive remote through a refused sign-in — its readiness bound is its own, named; every cell ends by a
// DEADLINE of its own (its worst + SLACK_S), whatever stands
const GRACE_S = 10, M1_STREAMS = 8, R1_READY_MS = 120000, SLACK_S = 15;   // M1_STREAMS: the stream limit M1's stand-in advertises (r10137)
const MEASURED = '/dir1/';   // the measured listing's folder: rc operations/list remote 'dir1' ⇒ PROPFIND /dir1/
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// THE EXIT BELT, registered BEFORE the scratch root (whose removal scratch.mjs registers at its making): every rclone by its own handle,
// once its pid and start time read again match; then anything rooted in the scratch root, by root
const held = new Set();
let ROOT = null;
const startOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const endHeld = (h) => { if (h.child.exitCode === null && h.child.signalCode === null && (!h.start || startOf(h.pid) === h.start)) { try { h.child.kill('SIGKILL'); } catch { } } held.delete(h); };
const cleanup = () => { for (const h of [...held]) endHeld(h); if (ROOT) { try { endRootedProcesses(ROOT); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

// THE CELLS TO RUN, judged first (主开发 r10065): before the program is looked at, before any directory, certificate or listen
const CELL_IDS = Object.freeze(['C0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'K1', 'M1', 'L1', 'W1', 'W2', 'W3', 'S1', 'S2', 'S3', 'S4', 'S5', 'C1', 'C2', 'C3', 'R1', 'R2']);
const GRACED = new Set(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'K1', 'M1']);
const COSTED = new Set(['C1', 'C2', 'C3']);
// one cell's worst, by its own arithmetic: its cap, its readiness, its warm listing, its grace watch (a served cell: its cap, its readiness,
// the 5 s its log is given); its DEADLINE is that plus SLACK_S, and it ends the cell whatever stands
const worstS = (id) => (id === 'R1' ? CAP_S + R1_READY_MS / 1000 + 5 : id === 'R2' ? CAP_S + READY_MS / 1000 + 5 : COSTED.has(id) ? 2 * CAP_S + READY_MS / 1000 + WARM_MS / 1000 : CAP_S + READY_MS / 1000 + WARM_MS / 1000 + (GRACED.has(id) ? GRACE_S : 0));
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

// THE HUB's OWN FLAGS: the cached mount's argv by the product's builder (nothing is mounted: the argv is only read)
const MA = require(path.join(REPO, 'src/mount-argv.js'));
const hubArgv = MA.rcloneMountArgs({ row: null, remote: 'stand:', mountpoint: path.join(ROOT, 'never-mounted'), cacheDir: path.join(ROOT, 'never-cached'), hasFlag: () => false });
const flagOf = (f) => { const i = hubArgv.indexOf(f); return i > 0 ? hubArgv[i + 1] : null; };
const TIMEOUTS = ['--timeout', '--contimeout', '--low-level-retries', '--retries'].flatMap((f) => (flagOf(f) ? [f, flagOf(f)] : []));
const VFS = ['--vfs-cache-mode', '--dir-cache-time'].flatMap((f) => (flagOf(f) ? [f, flagOf(f)] : []));
console.log(`  (the hub's own flags, from src/mount-argv.js: ${TIMEOUTS.join(' ')}; its VFS: ${VFS.join(' ') || 'none named'})`);
ok(flagOf('--timeout') !== null, `the hub's cached-mount argv names its idle timeout (--timeout ${flagOf('--timeout')})`);

// ── THE STAND-IN ──
const FRAME = ['DATA', 'HEADERS', 'PRIORITY', 'RST_STREAM', 'SETTINGS', 'PUSH_PROMISE', 'PING', 'GOAWAY', 'WINDOW_UPDATE', 'CONTINUATION'];
const H2_ERR = ['NO_ERROR', 'PROTOCOL_ERROR', 'INTERNAL_ERROR', 'FLOW_CONTROL_ERROR', 'SETTINGS_TIMEOUT', 'STREAM_CLOSED', 'FRAME_SIZE_ERROR', 'REFUSED_STREAM', 'CANCEL', 'COMPRESSION_ERROR', 'CONNECT_ERROR', 'ENHANCE_YOUR_CALM', 'INADEQUATE_SECURITY', 'HTTP_1_1_REQUIRED'];
const xmlFor = (p) => {
  const base = (String(p).split('?')[0] || '/').replace(/[<>&"]/g, '').replace(/\/?$/, '/');
  const entry = (href, dir) => `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${dir ? '<d:resourcetype><d:collection/></d:resourcetype>' : '<d:resourcetype/><d:getcontentlength>5</d:getcontentlength>'}<d:getlastmodified>Mon, 07 Dec 2026 00:00:00 GMT</d:getlastmodified></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
  return `<?xml version="1.0" encoding="utf-8"?>\n<d:multistatus xmlns:d="DAV:">${entry(base, true)}${entry(`${base}a.txt`, false)}</d:multistatus>\n`;
};
// the client's HTTP/2 frames (after its 24-byte preface) or the server's, parsed off the tapped bytes
function h2Frames(S, c, dir, onRequest) {
  let buf = Buffer.alloc(0), skip = dir === 'in' ? 24 : 0;
  const streams = new Set();
  return (d) => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    if (skip) { const n = Math.min(skip, buf.length); buf = buf.subarray(n); skip -= n; }
    while (buf.length >= 9) {
      const len = buf.readUIntBE(0, 3), type = buf[3], flags = buf[4], stream = buf.readUInt32BE(5) & 0x7fffffff;
      if (buf.length < 9 + len) break;
      const p = buf.subarray(9, 9 + len), f = { conn: c.id, dir, at: S.at(), type: FRAME[type] || `type ${type}`, stream, len };
      if (type === 3 && len >= 4) f.code = H2_ERR[p.readUInt32BE(0)] || p.readUInt32BE(0);
      if (type === 7 && len >= 8) { f.last = p.readUInt32BE(0) & 0x7fffffff; f.code = H2_ERR[p.readUInt32BE(4)] || p.readUInt32BE(4); }
      if (type === 6 || type === 4) f.ack = !!(flags & 1);
      if (type === 8 && len >= 4) f.inc = p.readUInt32BE(0) & 0x7fffffff;
      if (type === 0 || type === 1) f.end = !!(flags & 1);
      S.frames.push(f);
      if (dir === 'in' && type === 1 && !streams.has(stream)) { streams.add(stream); onRequest(); }
      buf = buf.subarray(9 + len);
    }
  };
}
// the client's HTTP/1.1 request lines, off the tapped bytes
function h1Lines(S, c, onRequest) {
  let carry = '';
  return (d) => {
    const lines = (carry + d.toString('latin1')).split('\r\n'); carry = lines.pop();
    if (carry.length > 65536) carry = carry.slice(-1024);
    for (const l of lines) { const m = /^([A-Z]+) (\S+) HTTP\/1\.[01]$/.exec(l); if (m) { S.frames.push({ conn: c.id, dir: 'in', at: S.at(), type: `${m[1]} ${m[2]}`, stream: 0, len: 0 }); onRequest(); } }
  };
}
// one request at the plaintext server: recorded, then answered by the cell's policy
function handle(req, res, h2, S) {
  const so = h2 ? req.stream.session.socket : req.socket, conn = S.byPort.get(so.remotePort) || 0, c = S.conns[conn - 1] || null;
  const r = { n: S.rec.length + 1, proto: h2 ? 'h2' : 'h1', conn, stream: h2 ? req.stream.id : null, method: req.method, path: String(req.url || ''), at: S.at(), deaf: !!(c && c.deafAt !== null), how: null, headersAt: null, answered: false, endAt: null, endHow: null, lateAt: null, lateSent: null, form: [] };
  S.rec.push(r);
  const chunks = []; req.on('data', (d) => { if (chunks.length < 16) chunks.push(d); });
  req.on('end', () => { if (r.method === 'POST') { try { r.form = [...new URLSearchParams(Buffer.concat(chunks).toString('utf8')).keys()]; } catch { } } });   // a form's field NAMES only
  const end = (how) => { if (r.endAt === null) { r.endAt = S.at(); r.endHow = how; } };
  if (h2) req.stream.on('close', () => end(r.answered ? 'answered' : `its stream closed (RST_STREAM ${H2_ERR[req.stream.rstCode] || req.stream.rstCode})`));
  else { res.on('finish', () => end(r.answered ? 'answered' : 'finished')); req.socket.on('close', () => end(r.answered ? 'answered' : 'its connection closed')); }
  const send = (status, headers, text) => {
    if (res.writableEnded || res.destroyed || (h2 && (req.stream.destroyed || req.stream.closed))) return false;
    try { res.writeHead(status, headers); res.end(text); } catch { return false; }
    r.answered = true; r.headersAt = S.at(); return true;
  };
  const listing = () => send(207, { 'content-type': 'application/xml; charset=utf-8' }, xmlFor(r.path));
  const how = r.how = S.policy(r, S);
  if (how === 'answer') { if (r.method === 'GET') send(200, { 'content-type': 'text/plain' }, 'hello'); else listing(); return; }
  if (how === 'refuse-token') { send(400, { 'content-type': 'application/json' }, JSON.stringify({ error: 'invalid_grant', error_description: 'AADSTS70000: the stand-in refuses this grant (a measure, no provider)' })); return; }
  if (how === '401') { send(401, { 'www-authenticate': 'Basic realm="stand-in"', 'content-type': 'text/plain' }, 'Unauthorized'); return; }
  if (how === 'late') { const t = setTimeout(() => { S.timers.delete(t); r.lateAt = S.at(); r.lateSent = listing(); }, LATE_S * 1000); S.timers.add(t); return; }
  if (how === 'silent') {   // the headers leave, then nothing more on this request
    try { if (h2) req.stream.respond({ ':status': 207, 'content-type': 'application/xml; charset=utf-8' }); else { res.writeHead(207, { 'content-type': 'application/xml; charset=utf-8' }); res.flushHeaders(); } r.headersAt = S.at(); } catch { }
    return;
  }
  // 'withhold': recorded, never a header nor a byte
}
async function standIn(policy, deafRule = null, { forGood = false, maxStreams = 0 } = {}) {
  const t0 = Date.now();
  const S = { rec: [], frames: [], conns: [], timers: new Set(), byPort: new Map(), armed: false, armedAt: 0, cellEndAt: Infinity, policy, at: () => Math.round((Date.now() - t0) / 100) / 10 };
  const sockets = new Set(), sessions = new Set();
  // M1 (r10137): the HTTP/2 server may advertise a stream limit in its SETTINGS (SETTINGS_MAX_CONCURRENT_STREAMS); else Node's own default
  const h2c = http2.createServer(maxStreams ? { settings: { maxConcurrentStreams: maxStreams } } : {}), h1s = http.createServer();
  h2c.on('session', (s) => { sessions.add(s); s.on('close', () => sessions.delete(s)); });
  h2c.on('request', (q, s) => handle(q, s, true, S)); h1s.on('request', (q, s) => handle(q, s, false, S));
  for (const srv of [h2c, h1s]) { srv.on('connection', (so) => { sockets.add(so); so.on('close', () => sockets.delete(so)); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); }
  const front = tls.createServer({ key: fs.readFileSync(KEY), cert: fs.readFileSync(CERT), ALPNProtocols: ['h2', 'http/1.1'] }, (ts) => {
    const c = { id: S.conns.length + 1, proto: ts.alpnProtocol === 'h2' ? 'h2' : 'h1', openAt: S.at(), reqs: 0, deafAt: null, dropped: 0, closeAt: null, closedHow: null, upClosedAt: null };
    S.conns.push(c); sockets.add(ts); ts.on('close', () => sockets.delete(ts));
    const up = net.connect({ host: '127.0.0.1', port: (c.proto === 'h2' ? h2c : h1s).address().port });
    sockets.add(up); up.on('close', () => sockets.delete(up));
    up.on('connect', () => S.byPort.set(up.localPort, c.id));
    const onRequest = () => { c.reqs++; if (deafRule && c.deafAt === null && deafRule(c, S)) c.deafAt = S.at(); };
    const fin = c.proto === 'h2' ? h2Frames(S, c, 'in', onRequest) : h1Lines(S, c, onRequest);
    const fout = c.proto === 'h2' ? h2Frames(S, c, 'out', () => { }) : null;
    // the order: the client's bytes are PARSED before they are handed on, so a deaf trigger stands before the server sees the request
    ts.on('data', (d) => { try { fin(d); } catch { } up.write(d); });
    up.on('data', (d) => { if (c.deafAt !== null) { c.dropped += d.length; return; } try { if (fout) fout(d); } catch { } ts.write(d); });
    const closed = (how) => { if (c.closedHow === null) { c.closedHow = how; c.closeAt = S.at(); } };
    ts.on('end', () => { closed('the client ended it (FIN)'); up.end(); });
    ts.on('error', (e) => closed(`the client reset it (${(e && e.code) || 'error'})`));
    ts.on('close', () => { closed('closed'); up.destroy(); });
    // the stand-in's own server closing its side (Node's HTTP/1.1 server ends an idle kept-alive socket after its keepAliveTimeout, 5 s by
    // its documented default): passed to the client — but NEVER for a connection deaf FOR GOOD (r10132: no byte, no close after its start)
    up.on('error', () => { }); up.on('close', () => { c.upClosedAt = S.at(); if (forGood && c.deafAt !== null) return; if (!ts.destroyed) ts.destroy(); });
  });
  front.on('connection', (so) => { sockets.add(so); so.on('close', () => sockets.delete(so)); });
  await new Promise((r) => front.listen(0, '127.0.0.1', r));
  S.port = front.address().port;
  S.close = async () => {
    for (const t of S.timers) clearTimeout(t); S.timers.clear();
    for (const s of sessions) { try { s.destroy(); } catch { } }
    for (const so of sockets) { try { so.destroy(); } catch { } }
    await Promise.all([front, h2c, h1s].map((srv) => new Promise((r) => { try { srv.close(() => r()); } catch { r(); } setTimeout(r, 3000).unref(); })));
  };
  return S;
}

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
async function program(args, ready, ctx, readyMs = READY_MS) {
  const child = spawn(RCLONE, args, { cwd: ROOT, env: ENV, stdio: ['ignore', 'ignore', 'ignore'] });
  const h = { child, pid: child.pid, start: null, spawnError: null, exited: null, far: new Set(), stop: false, sampler: null };
  h.end = async () => { h.stop = true; await h.sampler; for (const x of farOf(h.pid)) h.far.add(x); endHeld(h); };
  ctx.h = h;
  child.on('error', (e) => { h.spawnError = String((e && (e.code || e.message)) || e); });
  child.on('exit', (code, sig) => { h.exited = sig || `exit ${code}`; });
  held.add(h);
  for (let i = 0; i < 50 && !h.start && !h.spawnError && !h.exited; i++) { h.start = startOf(child.pid); if (!h.start) await sleep(20); }
  const by = Date.now() + readyMs;
  h.ready = false;
  h.sampler = (async () => { while (!h.stop) { for (const x of farOf(h.pid)) h.far.add(x); await sleep(SAMPLE_MS); } })();   // from its spawn
  while (!h.ready && !h.stop && !h.spawnError && !h.exited && Date.now() < by) { h.ready = await ready(); if (!h.ready) await sleep(200); }
  h.why = () => (h.spawnError ? `the program did not start (${h.spawnError})` : h.exited ? `the program ended before it answered (${h.exited})` : `no answer in ${readyMs / 1000} s`);
  return h;
}
const logLines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean); } catch { return []; } };
const webdavConf = (port) => `[stand]\ntype = webdav\nurl = https://127.0.0.1:${port}/\nvendor = other\n`;

// ── THE LISTING CELLS (rclone rcd) ──
async function listingCell(id, { h1 = false, policy, deafRule = null, feedEvery = 0, logLevel = 'NOTICE', forGood = false, maxStreams = 0, extraArgs = [] }, ctx) {
  const S = ctx.S = await standIn(policy, deafRule, { forGood, maxStreams });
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
async function servedCell(id, { remote, conf, policy, read, readyMs = READY_MS }, ctx) {
  const S = ctx.S = await standIn(policy);
  fs.writeFileSync(CONF, conf(S.port), { mode: 0o600 });
  const port = await freePort(), log = ctx.log = path.join(LOGS, `${id}.log`), cache = path.join(ROOT, `cache-${id}`);
  const h = await program(['serve', 'http', remote, '--addr', `127.0.0.1:${port}`, '--config', CONF, '--ca-cert', CERT, ...TIMEOUTS, ...VFS, '--cache-dir', cache, '--poll-interval', '0', '--log-level', 'NOTICE', '--log-file', log], () => listens(port), ctx, readyMs);
  const got = h.ready ? await getOnce(port, read, CAP_S * 1000, ctx.bag) : { status: null, error: h.why(), s: 0 };
  await sleep(3000);   // the daemon's last lines reach its log
  S.cellEndAt = S.at();
  await h.end();
  await S.close();
  return { id, h, got, S, log: logLines(log) };
}
const odConf = (port) => [
  // every value MADE UP and short (the tree's secret scan reads a long one after a key word as a credential; none here is one)
  '[od]', 'type = onedrive', 'client_id = made-up', 'client_secret = made-up',
  `token = ${JSON.stringify({ access_token: 'made-up-a', token_type: 'Bearer', refresh_token: 'made-up-r', expiry: '2026-01-01T00:00:00Z' })}`,
  'drive_id = standin0000000001', 'drive_type = personal', 'root_folder_id = STANDINROOT',
  `auth_url = https://127.0.0.1:${port}/auth`, `token_url = https://127.0.0.1:${port}/token`, '',
].join('\n');

// ── THE CELLS ──
const isM = (r) => r.method === 'PROPFIND' && r.path.split('?')[0] === MEASURED;
const firstOnly = (S) => (r) => S.rec.filter(isM)[0] === r;
const deafFirst = (c, S) => { const d = S.armed && c.id === 1; if (d) S.deafConn = 1; return d; };   // the FIRST connection, from the measured listing's request on
// K1 (r10137): with each connection used once, the measured listing comes on a NEW connection — the deaf one is the first to take a
// request after its start, whichever that is
const deafNext = (c, S) => { if (!S.armed) return false; if (S.deafConn == null) S.deafConn = c.id; return c.id === S.deafConn; };
// the change poll's own cadence at the hub's flags: its argv's --poll-interval, else the program's own default (one minute at v1.69.3,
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
const REFUSED = new Map([
  ['R1', [`A REFUSED SIGN-IN: a OneDrive remote whose token expired, its refresh refused by the stand-in (400 invalid_grant); one read of the served root once it listens (its readiness bound ${R1_READY_MS / 1000} s: it starts through the refused sign-in)`, { remote: 'od:', conf: odConf, policy: (r) => (r.method === 'POST' && r.path.split('?')[0] === '/token' ? 'refuse-token' : 'withhold'), read: '/', readyMs: R1_READY_MS }]],
  ['R2', ['A REFUSED READ: the WebDAV stand-in lists the folder and answers the file\'s GET with 401; one read of the file', { remote: 'stand:', conf: webdavConf, policy: (r) => (r.method === 'GET' ? '401' : 'answer'), read: '/a.txt' }]],
]);
// r10137 (C1 to C3): THE COST of each setting — N listings at once, then N one after another, against a stand-in that answers at once
// (no deaf connection): the connections opened (each a TLS handshake) and the time to the last answer. N = the hub's checkers figure: its
// argv's --checkers, else the program's own default (8 at v1.69.3, fs/config.go «checkers» Default 8)
const N_LIST = Number(flagOf('--checkers')) || 8;
const COST = new Map([
  ['C1', ['THE COST, HTTP/2 as today', {}]],
  ['C2', ['THE COST, HTTP/1.1 (--disable-http2)', { h1: true }]],
  ['C3', ['THE COST, each connection used once (--disable-http-keep-alives)', { extraArgs: ['--disable-http-keep-alives'] }]],
]);
// the suite's own cells are the list it judged the handed ids against
ok(JSON.stringify([...LISTING.keys(), ...COST.keys(), ...REFUSED.keys()]) === JSON.stringify(CELL_IDS), `the cells defined are the ${CELL_IDS.length} the handed list is judged against (${CELL_IDS.join(' ')})`);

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
const rhead = `| cell | the stand-in's record | what the reader got | the program's sockets past the loopback | the daemon's own log lines (NOTICE) |`;
const rline = (r) => `| ${r.id} ${esc(r.what)} | ${esc(r.rec)} | ${esc(r.got)} | ${esc(r.far)} | ${r.log.map((l) => `«${esc(l.slice(0, 300))}»`).join('<br>') || '(nothing logged)'}${r.more ? `<br>… ${r.more} more` : ''} |`;
function writeTable(final) {
  const left = RUN_IDS.filter((x) => !done.includes(x));
  const table = [
    `# test-mount-silent-stream — rclone ${VER} built with ${GOVER} (${ON_PIN ? 'the product\'s pin' : `NOT the pin ${PIN}: PARTIAL`}), the hub's flags ${TIMEOUTS.join(' ')}${VFS.length ? `, its VFS ${VFS.join(' ')}` : ''}, each measured call capped at ${CAP_S} s, each cell ended by its own deadline`, '',
    `cells, in the order run: ${RUN_IDS.join(' ')} · done: ${done.join(' ') || 'none'}${final ? ' · THE RUN REACHED ITS END' : ` · not yet run (written after each cell; a row cut here keeps these): ${left.join(' ') || 'none'}`}${RUN_IDS.length < CELL_IDS.length ? ` · not handed: ${CELL_IDS.filter((x) => !RUN.has(x)).join(' ')}` : ''}`, '',
    '## the listing cells (times from the measured listing\'s start)', '', head, `|${'---|'.repeat(11)}`, ...rows.map(line), '',
    '## the cost cells (no deaf connection; a stand-in that answers at once)', '', chead, `|${'---|'.repeat(5)}`, ...costRows.map(cline), '',
    '## the refused cells', '', rhead, `|${'---|'.repeat(5)}`, ...refusedRows.map(rline), '',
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
  const upSay = c1 && before(c1.upClosedAt) ? `; the stand-in's own server closed its side at +${rel(S, c1.upClosedAt)} s — ${o.forGood ? 'HELD BACK at the tap (deaf for good)' : 'passed to the client'}` : '';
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
  const S = ctx.S = await standIn(() => 'answer');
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
  refusedRows.push({ id, what, rec: recSay, got: gotSay, far: h.far.size ? [...h.far].join(' · ') : 'none', log: log.slice(0, 16), more: Math.max(0, log.length - 16) });
  console.log(`  the stand-in's record: ${recSay}\n  the reader got: ${gotSay}\n  the daemon's own log (${log.length} line(s)):\n${log.slice(0, 16).map((l) => `    ${l.slice(0, 300)}`).join('\n')}`);
  ok(!c.cut, `${id}: the cell ended by itself, inside its own deadline${c.cut ? ` — ${c.cut}` : ''}`);
  ok(h.far.size === 0, `${id}: the program's own sockets reached nothing past the loopback (${h.far.size ? [...h.far].join(', ') : 'none'})`);
  // R1 (r10114): the read MADE — the program listened inside its readiness and the read had its answer or its cap
  const formed = id === 'R1' ? S.rec.some((r) => r.how === 'refuse-token' && r.answered) && S.rec.every((r) => r.path.split('?')[0] === '/token') && h.ready && (got.status !== null || !!got.capped)
    : S.rec.some((r) => r.method === 'GET' && r.how === '401' && r.answered);
  ok(formed && log.length > 0, `${id}: its premise formed on the stand-in's record (${recSay}${id === 'R1' ? `; the read ${h.ready ? 'made' : `NOT made: ${h.why()}`}` : ''}) and the daemon wrote ${log.length} line(s) at NOTICE${formed && log.length ? '' : ' — NOT FORMED'}`);
}

// THE RUN, in the handed order; the table after every cell
for (const id of RUN_IDS) {
  if (LISTING.has(id)) await listingRun(id); else if (COST.has(id)) await costRun(id); else await refusedRun(id);
  done.push(id);
  writeTable(false);
}
const table = writeTable(true);
console.log(`\n${table.split('\n## every frame')[0]}`);
console.log(`  (the tables and the frames written to the handed path after every cell; at the end ${Buffer.byteLength(table)} bytes)`);
if (!ON_PIN) console.log(`  PARTIAL: the program is not the product's pin (${VER}, the pin ${PIN}) — these tables are that program's`);
report();
