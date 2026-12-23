// silent-stand-in — THE STAND-IN OF test-mount-silent-stream, its own file since 主开发 r15850 (lane bl-storage; written for nl-mounts' rows,
// r10014 to r10263): a TLS front on the loopback that taps every byte both ways and hands it to a plaintext HTTP/2 or HTTP/1.1 server of
// this process. It numbers the connections, records every frame the client sends, and can go DEAF on a connection: from its trigger on,
// nothing the server says reaches the client. One module for the box row that hands it a real rclone and for the fast suite that proves it
// with no program (test-silent-stand-in): silentStreamLegs = its proof, run by both. Beside it the reader of a Go program's own stack.
import http from 'node:http';
import http2 from 'node:http2';
import net from 'node:net';
import tls from 'node:tls';

const FRAME = ['DATA', 'HEADERS', 'PRIORITY', 'RST_STREAM', 'SETTINGS', 'PUSH_PROMISE', 'PING', 'GOAWAY', 'WINDOW_UPDATE', 'CONTINUATION'];
const H2_ERR = ['NO_ERROR', 'PROTOCOL_ERROR', 'INTERNAL_ERROR', 'FLOW_CONTROL_ERROR', 'SETTINGS_TIMEOUT', 'STREAM_CLOSED', 'FRAME_SIZE_ERROR', 'REFUSED_STREAM', 'CANCEL', 'COMPRESSION_ERROR', 'CONNECT_ERROR', 'ENHANCE_YOUR_CALM', 'INADEQUATE_SECURITY', 'HTTP_1_1_REQUIRED'];
export const xmlFor = (p) => {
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
/** THE CLIENT'S HTTP/1.1 REQUESTS off the tapped bytes, each read WHOLE: its head to the blank line, then its body by its own length or its
 *  chunks, so the next request line is looked for only where a request can begin. (Before 主开发 r15850 the tap split everything at line
 *  ends. rclone v1.76.1 sends 171 bytes with a listing and no line end after them: the next request line hung on that body, was not known,
 *  and the connection never went deaf — box row 3800, cell D7.) A head it cannot read is a frame of its own, never a silence. */
export function h1Requests(S, c, onRequest) {
  let buf = Buffer.alloc(0), at = 'head', left = 0;
  const frame = (type, len) => S.frames.push({ conn: c.id, dir: 'in', at: S.at(), type, stream: 0, len });
  const line = () => { const i = buf.indexOf('\r\n'); if (i < 0) return null; const l = buf.subarray(0, i).toString('latin1'); buf = buf.subarray(i + 2); return l; };
  return (d) => {
    if (at === 'lost') return;
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    for (;;) {
      if (at === 'head') {
        while (buf.length >= 2 && buf[0] === 13 && buf[1] === 10) buf = buf.subarray(2);   // blank lines before a request are allowed
        const end = buf.indexOf('\r\n\r\n');
        if (end < 0) { if (buf.length > 65536) { at = 'lost'; frame('A HEAD THE TAP COULD NOT READ', 0); } return; }
        const [first, ...rest] = buf.subarray(0, end).toString('latin1').split('\r\n'); buf = buf.subarray(end + 4);
        const m = /^([A-Z]+) (\S+) HTTP\/1\.[01]$/.exec(first), of = (name) => { const h = rest.find((l) => l.slice(0, l.indexOf(':')).trim().toLowerCase() === name); return h ? h.slice(h.indexOf(':') + 1).trim() : ''; };
        const chunked = /(?:^|,)\s*chunked$/i.test(of('transfer-encoding')), length = of('content-length');
        if (!m || (!chunked && !/^\d*$/.test(length))) { at = 'lost'; frame('A HEAD THE TAP COULD NOT READ', 0); return; }
        left = chunked ? 0 : Number(length || 0); at = chunked ? 'size' : 'body';
        frame(`${m[1]} ${m[2]}${chunked ? ' (its body in chunks)' : ''}`, left); onRequest();
      } else if (at === 'body' || at === 'chunk') {
        const n = Math.min(left, buf.length); left -= n; buf = buf.subarray(n);
        if (left) return;
        at = at === 'chunk' ? 'size' : 'head';
      } else {
        const l = line();
        if (l === null) return;
        if (at === 'size') { const n = parseInt(l, 16); if (n > 0) { left = n + 2; at = 'chunk'; } else at = 'trailer'; } else if (l === '') at = 'head';   // a chunk's bytes and its line end; after the last one lines to a blank one
      }
    }
  };
}
// one request at the plaintext server: recorded, then answered by the cell's policy
function handle(req, res, h2, S, lateS) {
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
  if (how === 'late') { const t = setTimeout(() => { S.timers.delete(t); r.lateAt = S.at(); r.lateSent = listing(); }, lateS * 1000); S.timers.add(t); return; }
  if (how === 'silent') {   // the headers leave, then nothing more on this request
    try { if (h2) req.stream.respond({ ':status': 207, 'content-type': 'application/xml; charset=utf-8' }); else { res.writeHead(207, { 'content-type': 'application/xml; charset=utf-8' }); res.flushHeaders(); } r.headersAt = S.at(); } catch { }
    return;
  }
  // 'withhold': recorded, never a header nor a byte
}
/** one stand-in: `key`/`cert` its certificate pair's text, `lateS` when a 'late' reply is sent, `h1Tap` the reader of the
 *  client's HTTP/1.1 side. `S.idleBound(ms)` moves its own HTTP/1.1 server's bound on an idle connection (Node's own, 5 s by its documented default) */
export async function standIn(policy, deafRule, { key, cert, forGood = false, maxStreams = 0, lateS = 150, h1Tap = h1Requests }) {
  const t0 = Date.now();
  const S = { rec: [], frames: [], conns: [], timers: new Set(), byPort: new Map(), armed: false, armedAt: 0, cellEndAt: Infinity, policy, at: () => Math.round((Date.now() - t0) / 100) / 10 };
  const sockets = new Set(), sessions = new Set();
  // M1 (r10137): the HTTP/2 server may advertise a stream limit in its SETTINGS (SETTINGS_MAX_CONCURRENT_STREAMS); else Node's own default
  const h2c = http2.createServer(maxStreams ? { settings: { maxConcurrentStreams: maxStreams } } : {}), h1s = http.createServer(); S.idleBound = (ms) => { h1s.keepAliveTimeout = ms; };
  h2c.on('session', (s) => { sessions.add(s); s.on('close', () => sessions.delete(s)); });
  h2c.on('request', (q, s) => handle(q, s, true, S, lateS)); h1s.on('request', (q, s) => handle(q, s, false, S, lateS));
  for (const srv of [h2c, h1s]) { srv.on('connection', (so) => { sockets.add(so); so.on('close', () => sockets.delete(so)); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); }
  const front = tls.createServer({ key, cert, ALPNProtocols: ['h2', 'http/1.1'] }, (ts) => {
    const c = { id: S.conns.length + 1, proto: ts.alpnProtocol === 'h2' ? 'h2' : 'h1', openAt: S.at(), reqs: 0, deafAt: null, dropped: 0, closeAt: null, closedHow: null, upClosedAt: null };
    S.conns.push(c); sockets.add(ts); ts.on('close', () => sockets.delete(ts));
    const up = net.connect({ host: '127.0.0.1', port: (c.proto === 'h2' ? h2c : h1s).address().port });
    sockets.add(up); up.on('close', () => sockets.delete(up));
    up.on('connect', () => S.byPort.set(up.localPort, c.id));
    const onRequest = () => { c.reqs++; if (deafRule && c.deafAt === null && deafRule(c, S)) c.deafAt = S.at(); };
    const fin = c.proto === 'h2' ? h2Frames(S, c, 'in', onRequest) : h1Tap(S, c, onRequest);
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

/** WHERE A GO PROGRAM STANDS, by its own stack (the runtime prints one at SIGQUIT, a block a goroutine): the wait word of the goroutine that is
 *  inside `fn`, null when none is («chan send, 2 minutes» = it hands a value to a reader that does not come) */
export function waitsIn(text, fn) {
  for (const block of String(text).split(/\n\s*\n/)) {
    const m = /^goroutine \d+[^\n[]*\[([^\]\n]*)\]:$/m.exec(block);
    if (m && block.slice(m.index + m[0].length).split('\n').some((l) => l.startsWith(`${fn}(`))) return m[1];
  }
  return null;
}
/** What a Go program wrote in a file, cut in two: its own words, and the stack the runtime printed at SIGQUIT (from that line on). */
export function cutStack(text) {
  const t = String(text), at = t.search(/^SIGQUIT: quit$/m);
  return at < 0 ? { words: t, stack: '' } : { words: t.slice(0, at), stack: t.slice(at) };
}
/** WHERE IT WAITS, in one sentence, from every file the stack may stand in: rclone with --log-file sends its own error output INTO that log
 *  (fs/log, redirectStderr), so the stack stands there and the file its starter gave it stays empty (box row 3819). */
export function stackSays(texts, fn) {
  const stack = texts.map((t) => cutStack(t).stack).find(Boolean) || '', at = waitsIn(stack, fn), name = fn.split('/').pop();
  return at ? `its own stack: the start waits inside ${name} [${at}]` : stack ? `its own stack (${stack.length} characters) names no goroutine waiting inside ${name}` : 'its own stack did not come';
}
/** what a program did with a refused sign-in: 'ended' by itself, listened and the one read had its answer or its cap ('read'), 'stands'
 *  (alive past its bound, nothing listening); null = none of them */
export const wayOf = ({ ended, ready, got }) => (ended ? 'ended' : !ready ? 'stands' : got && (got.status !== null || got.capped) ? 'read' : null);

// ── THE PROOF (主开发 r15850 (b)): the scene of the deaf HTTP/1.1 cells formed with no program, and each cure red without it ──
/** the tap as it was until r15850: everything split at line ends */
function lineTap(S, c, onRequest) {
  let carry = '';
  return (d) => {
    const lines = (carry + d.toString('latin1')).split('\r\n'); carry = lines.pop();
    for (const l of lines) { const m = /^([A-Z]+) (\S+) HTTP\/1\.[01]$/.exec(l); if (m) { S.frames.push({ conn: c.id, dir: 'in', at: S.at(), type: `${m[1]} ${m[2]}`, stream: 0, len: 0 }); onRequest(); } }
  };
}
/** the body rclone v1.76.1 sends with a listing of a plain WebDAV storage (backend/webdav/webdav.go, standardProps): 171 bytes, no \r\n */
export const LISTING_BODY = '<?xml version="1.0"?>\n<d:propfind xmlns:d="DAV:">\n <d:prop>\n  <d:displayname/>\n  <d:getlastmodified/>\n  <d:getcontentlength/>\n  <d:resourcetype/>\n </d:prop>\n</d:propfind>\n';
const ask = (path, body = '') => `PROPFIND ${path} HTTP/1.1\r\nHost: 127.0.0.1\r\nDepth: 1\r\n${body ? `Content-Length: ${Buffer.byteLength(body)}\r\n` : ''}\r\n${body}`;
const until = async (cond) => { for (let i = 0; i < 1500 && !cond(); i++) await new Promise((r) => setTimeout(r, 10)); return !!cond(); };
/** the deaf HTTP/1.1 scene with a plain client in the program's place: one listing answered, then the measured one on the same connection */
async function scene(pair, body, h1Tap) {
  const deafFirst = (c, S) => S.armed && c.id === 1;
  const S = await standIn(() => 'answer', deafFirst, { ...pair, forGood: true, ...(h1Tap ? { h1Tap } : {}) });
  const open = () => new Promise((resolve, no) => {
    const so = tls.connect({ host: '127.0.0.1', port: S.port, ca: pair.cert, ALPNProtocols: ['http/1.1'] }, () => resolve(k)), k = { so, got: '', gone: false, answers: () => k.got.split('</d:multistatus>').length - 1 };
    so.on('data', (d) => { k.got += d; }); so.on('error', no); so.on('close', () => { k.gone = true; });
  });
  try {
    const one = await open(); one.so.write(ask('/', body));
    await until(() => one.answers() === 1);
    S.armed = true; S.idleBound(50); one.so.write(ask('/dir1/', body));   // its close comes soon after this answer, never before the ask
    await until(() => S.rec.length === 2 && S.rec[1].answered && (S.conns[0].dropped > 0 || one.answers() === 2));
    const answers = one.answers(), two = await open(); two.so.write(ask('/p1/', body));
    await until(() => two.answers() === 1);
    await until(() => S.conns[0].upClosedAt !== null);   // the stand-in's own server closes its idle side
    const gone = await (async () => { for (let i = 0; i < 20 && !one.gone; i++) await new Promise((r) => setTimeout(r, 10)); return one.gone; })();
    one.so.destroy(); two.so.destroy();
    return { answers, next: two.answers(), gone, seen: S.frames.filter((f) => f.conn === 1).map((f) => `${f.type} ${f.len}`), rec: S.rec.map((r) => `${r.conn} ${r.path} ${r.deaf ? 'deaf' : r.how}`), deaf: S.conns[0].deafAt !== null, reqs: S.conns[0].reqs };
  } finally { await S.close(); }
}
/** the legs that prove the stand-in with no program; `pair` = a certificate pair's text for 127.0.0.1 */
export async function silentStreamLegs(ok, pair) {
  const bytes = Buffer.from([ask('/', LISTING_BODY), ask('/dir1/', LISTING_BODY), ask('/none/'), 'POST /token HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n5;x=1\r\nab\r\nc\r\n3\r\ndef\r\n0\r\nA-Trailer: 1\r\n\r\n',
    ask('/body/', 'x\r\nGET /inside HTTP/1.1\r\n\r\n'), 'GET /last HTTP/1.1\r\n\r\n'].join(''), 'latin1');
  const readBy = (tap, step) => { const S = { frames: [], at: () => 0 }, feed = tap(S, { id: 1 }, () => { }); for (let i = 0; i < bytes.length; i += step) feed(bytes.subarray(i, i + step)); return S.frames.map((f) => f.type).join(', '); };
  const six = 'PROPFIND /, PROPFIND /dir1/, PROPFIND /none/, POST /token (its body in chunks), PROPFIND /body/, GET /last';
  ok(Buffer.byteLength(LISTING_BODY) === 171 && !LISTING_BODY.includes('\r'), 'the listing\'s body is the 171 bytes box row 3800 recorded, no line end of HTTP in them');
  ok([bytes.length, 7, 1].every((step) => readBy(h1Requests, step) === six), 'the tap reads six requests one after another — a body with no line end, none, chunks, one that holds a request line — whole, in sevens and byte by byte', [bytes.length, 7, 1].map((step) => readBy(h1Requests, step)));
  ok(!readBy(lineTap, bytes.length).includes('/dir1/') && readBy(lineTap, bytes.length).includes('/inside'), 'RED: the tap split at line ends misses the request behind such a body and takes a body\'s line for one', readBy(lineTap, bytes.length));
  const lost = { frames: [], at: () => 0 }; h1Requests(lost, { id: 1 }, () => { })(Buffer.from('not a request\r\n\r\nGET / HTTP/1.1\r\n\r\n'));
  ok(lost.frames.length === 1 && lost.frames[0].type === 'A HEAD THE TAP COULD NOT READ', 'a head it cannot read is said in the record', lost.frames);
  const [formed, red, old] = await Promise.all([scene(pair, LISTING_BODY), scene(pair, LISTING_BODY, lineTap), scene(pair, '', lineTap)]);
  const isFormed = (r) => r.deaf && r.answers === 1 && r.next === 1 && !r.gone && r.reqs === 2 && r.rec.join() === '1 / answer,1 /dir1/ deaf,2 /p1/ answer';
  ok(isFormed(formed) && formed.seen.join() === 'PROPFIND / 171,PROPFIND /dir1/ 171', 'THE DEAF HTTP/1.1 CELL FORMS with the 171 bytes on each listing: the measured one is answered and dropped, a new connection is served, the server\'s own close is held back', formed);
  ok(!red.deaf && red.answers === 2 && red.gone && red.reqs === 1 && red.rec.join() === '1 / answer,1 /dir1/ answer,2 /p1/ answer', 'RED, box row 3800: with the tap split at line ends the connection never goes deaf, the listing is answered and the server\'s close reaches the client', red);
  ok(isFormed(old), 'why the older rows formed: with no body on the listings the old tap saw them too', old);
  // a Go program's stack, its form as the runtime prints it (box row 3819's heads; made by hand here: no program is started)
  const stack = 'SIGQUIT: quit\nPC=0x47b2c1 m=0 sigcode=0\n\ngoroutine 0 gp=0x54cfc00 m=0 mp=0x54d1cc0 [idle]:\nruntime.futex(0x1)\n\ngoroutine 1 gp=0xc000002380 m=nil [chan send, 2 minutes]:\ngithub.com/rclone/rclone/vfs.New({0x1, 0x2}, 0xc0001)\n\tgithub.com/rclone/rclone/vfs/vfs.go:256 +0x8a5\nmain.main()\n\tgithub.com/rclone/rclone/rclone.go:14 +0xf\n\ngoroutine 33 [IO wait]:\nnet/http.(*Server).Serve(0xc0002)\n\tnet/http/server.go:3300 +0x30\ncreated by github.com/rclone/rclone/vfs.New in goroutine 1\n';
  ok(waitsIn(stack, 'github.com/rclone/rclone/vfs.New') === 'chan send, 2 minutes' && waitsIn(stack, 'net/http.(*Server).Serve') === 'IO wait' && waitsIn(stack, 'github.com/rclone/rclone/vfs.Ne') === null && waitsIn('', 'main.main') === null, 'the stack\'s reader names where the goroutine inside a function waits, never one that function only started');
  const NEW = 'github.com/rclone/rclone/vfs.New', log = `2026/12/22 17:00:19 ERROR : the change watcher was refused\n${stack}`;   // the program's log file, its error output turned into it
  ok(stackSays([log, ''], NEW) === 'its own stack: the start waits inside vfs.New [chan send, 2 minutes]' && stackSays(['', stack], NEW) === stackSays([log, ''], NEW) && /names no goroutine/.test(stackSays([log], 'main.none')) && cutStack(log).words === '2026/12/22 17:00:19 ERROR : the change watcher was refused\n' && cutStack('no stack').words === 'no stack',
    'the stack is found in the program\'s own log, where rclone writes it, and is no part of that log\'s words');
  ok(stackSays([''], NEW) === 'its own stack did not come', 'RED, box row 3819: looked for only in the file its starter gave it, the same stack «did not come»');
  ok(wayOf({ ended: 'exit 1', ready: false, got: null }) === 'ended' && wayOf({ ended: null, ready: false, got: null }) === 'stands' && wayOf({ ended: null, ready: true, got: { status: 500 } }) === 'read' && wayOf({ ended: null, ready: true, got: { status: null, capped: true } }) === 'read' && wayOf({ ended: null, ready: true, got: { status: null } }) === null, 'what a refused sign-in led to has one word each: ended, stands, read; a listener whose read never came has none');
}
