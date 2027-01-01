'use strict';
// PATH MOUNTS (2.358.0, owner request: services under the MAIN domain by
// path instead of one random frp subdomain each): /svc/<name>/* reverse-
// proxies to a forward's server-loopback port — which means it works for
// REMOTE machines' services through the tunnel too, and it sits behind
// VibeSpace's own auth (cookie/Clerk), unlike the public frp URL.
//
// HONEST LIMITATION (inherent to path-prefix proxying, documented in the UI
// hint): apps that emit ABSOLUTE paths (/assets/…) must support a base
// path (vite `base`, jupyter base_url, code-server does natively). We strip
// the prefix, rewrite Location redirects back under it, and send
// X-Forwarded-Prefix so prefix-aware apps self-configure; we deliberately do
// NOT rewrite HTML bodies (that's the embedded browser proxy's job).
// ORCH tier. create(deps) factory (拆分 discipline).
const http = require('http');
const net = require('net');
const { headOf, headFits, endBroken } = require('./proxy-pass.js');
const { READS_NOTHING_MS } = require('../slow-reader.js');
const { forwardWord } = require('../port-forward.js');

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
/** THE END OF A CONNECTION WHOSE PAGE IS GONE. An orderly end loses nothing of what was handed on, but a service may never answer it, and one on
 *  another machine stands behind a forward's listener (src/port-forward.js), which takes it for half a conversation: so the connection is closed
 *  this long after it, PLAINLY: behind a plain close the machine goes on handing over what the service has not taken yet, a reset would drop it. Two
 *  are not closed by this clock: a forward's connection, by the forward itself (`takes`), its link may need far longer; a whole upload's to a service
 *  of this machine, by the service (`stays`) */
const LEFT_MS = 30 * 1000;
const later = (fn, ms, conn) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); conn.once('close', () => clearTimeout(t)); return t; };

// AUTH MODEL (2.359.0): /svc/* is EXEMPT from the global cookie middleware
// (auth.js) so that per-mount `pathPublic` can work — which makes the checks
// HERE the only gate for private mounts. requestAuthed is injected; both the
// HTTP handler and the ws upgrade enforce it, pinned by test-path-mounts.
/** B-9d93 U2: a service's Set-Cookie lines kept under its own mount → the lines (sign-in names dropped; no Domain). EVERY line gets a
 *  Path under /svc/<name>: one already under the mount stays (a prefix-aware app's own); «/», NONE, or one a browser ignores (not
 *  starting with «/») becomes the mount's own address WITHOUT the closing slash — by the path-match rule (RFC 6265 5.1.4) that covers
 *  /svc/<name> and all under it and no sibling mount (/svc/<name>2); any other path goes under the mount. A line with no Path is given
 *  one because the browser's own default, for an answer to /svc/<name> (no slash), would be /svc: every mount's.
 *  r11905 F4: an attribute is named as a browser names it — the text before its «=», TRIMMED («Path =/», «Domain =x» are Path and
 *  Domain). r11905 F2: WHAT AN OLDER VERSION LET A SERVICE PLANT AT THE ROOT DOES NOT OUTLIVE THE SERVICE's OWN WORD — for every name
 *  the answer sets or deletes (a sign-in's name never: dropped before; nor the hub's own root cookie, vs_ground of src/launch-ground.js,
 *  the launch page's ground), ONE more line removes the root-path copy of that name (empty,
 *  expired, Path=/, no Domain; Secure for a __Secure- / __Host- name, which a browser takes only so): a sign-out pressed after the
 *  update reaches the copy an older version let the service set at «/», and a new sign-in leaves ONE copy, under the mount.
 *  r12041 (M): A MOUNTED SERVICE THAT WORKED AT THE RELEASE STILL WORKS — a name with the «__Host-» prefix (read without case) is one a
 *  browser takes ONLY at Path=/ (with Secure, no Domain): under a mount it would be refused in silence. Its line passes as it came,
 *  its Domain removed, and NO root removal is added for its name (one after the set would delete it): it rides at the root as at
 *  the release, until the second origin */
const attrName = (x) => String(x).split('=')[0].trim().toLowerCase();
const rootGone = (n) => `${n}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${/^__(?:Secure|Host)-/.test(n) ? '; Secure' : ''}`;
const hostOnly = (n) => /^__host-/i.test(String(n).trim());
const cookieName = (l) => String(l).split(';')[0].split('=')[0].trim();
function mountCookies(lines, name) {
  const base = `/svc/${name}`;
  const kept = require('../signin-table.js').setCookiesWithoutSignIn(lines).map((l) => String(l).split(';').map((x) => x.trim()).filter((x, i) => i === 0 || attrName(x) !== 'domain')).map((parts) => (hostOnly(cookieName(parts[0])) ? parts.join('; ') : parts.map((x, i) => {   // r12041 (M): a «__Host-» line keeps the Path it came with
    if (i === 0 || attrName(x) !== 'path') return x;
    const v = x.slice(x.indexOf('=') + 1).trim();
    if (v === base || v.startsWith(`${base}/`)) return `Path=${v}`;
    return v === '/' || !v.startsWith('/') ? `Path=${base}` : `Path=${base}${v}`;
  }).join('; '))).map((l) => (hostOnly(cookieName(l)) || l.split(';').slice(1).some((x) => attrName(x) === 'path') ? l : `${l}; Path=${base}`));
  const own = require('../launch-ground.js').COOKIE;
  const names = [...new Set(kept.map(cookieName).filter((n) => n && n !== own && !hostOnly(n)))];
  return [...kept, ...names.map(rootGone)];
}
/** B-9d93 U2: a service's SOCKET answer reaches the browser with its head put through `fix` (the head read whole first, up to 64 KiB —
 *  a longer one is no answer: both ends close); every byte after the head passes as it came. r12041: the head ends at its first blank
 *  line as a browser reads one — a lone line feed is a line's end (CRLF CRLF, LF LF, CRLF LF, LF CRLF) */
function headThrough(from, to, fix) {
  let buf = Buffer.alloc(0);
  const early = () => { try { to.end(); } catch { } };
  const onData = (d) => {
    buf = Buffer.concat([buf, d]);
    const s = buf.toString('latin1'), m = /\r?\n\r?\n/.exec(s);
    if (!m) { if (buf.length > 65536) { from.removeListener('data', onData); from.destroy(); to.destroy(); } return; }
    const end = m.index + m[0].length;
    from.removeListener('data', onData); from.removeListener('end', early);
    to.write(Buffer.concat([Buffer.from(fix(s.slice(0, end)), 'latin1'), buf.subarray(end)]));
    from.pipe(to);
  };
  from.on('data', onData); from.once('end', early);
}
/** WHAT ACTS ON A WHOLE ADDRESS IS THE HUB'S TO SAY: the address is ours, a service has its mount. What clears the data of a site, holds it to https, moves it to
 *  another server, names who hears of its failures, binds or tells its sign-in, or asks for more of every request is left out of a service's answer, its socket's head too. Its own sign-out goes by its cookies, as before */
const WHOLE_ADDRESS = ['clear-site-data', 'strict-transport-security', 'alt-svc', 'nel', 'report-to', 'reporting-endpoints',
  'secure-session-registration', 'sec-session-registration', 'set-login', 'accept-ch', 'critical-ch', 'origin-agent-cluster'], WHOLE_ADDRESS_LINES = new RegExp(`^(?:${WHOLE_ADDRESS.join('|')})[ \\t]*:.*(?:(?:\\r\\n|\\r|\\n)[ \\t].*)*(?:\\r\\n|\\r|\\n)`, 'gim');   // (a line ends as signin-table headCookies reads one)
/** …and a worker that a service installs answers for ITS OWN mount at most, whatever reach the service names: on both roads, for behind a front that puts «Upgrade» on every
 *  request a plain one comes by the socket's */
const reachOf = (name) => `/svc/${name}/`, REACH_LINES = /^(service-worker-allowed)[ \t]*:.*(?:(?:\r\n|\r|\n)[ \t].*)*/gim;
function create({ getPortForwards, requestAuthed = () => true, holdSocket = () => false, leftMs = LEFT_MS, stillMs = READS_NOTHING_MS, log = (line) => console.log(line) }) {   // holdSocket: B-2c22 U1 (L5) — a PRIVATE mount's socket only
  /** A CLOSE OF OUR OWN CONNECTION TO A FORWARD's LISTENER IS SAID BY WORD: behind an end it has read, that listener hears nothing more, not even a
   *  reset (`callerClosed`). Every close, whoever made it, also that of a connection kept for the next request; once a connection. `to` = the
   *  listener's port: a forward opened anew under the same id is another one */
  const told = new WeakSet();
  const tells = (sock, id, to) => {
    if (told.has(sock)) return;
    told.add(sock); let port = sock.localPort;
    sock.once('connect', () => { port = sock.localPort; });
    sock.once('close', () => { if (port) getPortForwards()?.callerClosed?.(id, to, port); });
  };
  /** THE WORD COMES FIRST. True: a forward's listener holds this connection and closes it itself, once all that was
   *  handed on is taken, or nothing of it moves any more. A close of ours would drop what still stands on this side of that listener, which reads no
   *  faster than its link takes (row B-54e3, src/slow-reader.js): the end of an upload over a slow link. Ours follows that close: every connection
   *  whose page is gone is read on, so it hears it. False: a service of this machine, the close is ours */
  const takes = (sock, t) => !!(sock && sock.localPort) && getPortForwards()?.callerClosed?.(t.rec?.id, t.localPort, sock.localPort, { stands: true }) === true;
  /** parse /svc/<name>[/rest] → {name, rest} or null */
  function parse(url) {
    const m = /^\/svc\/([^/?#]+)(\/[^?#]*)?([?#].*)?$/.exec(url || '');
    if (!m || !NAME_RE.test(m[1])) return null;
    return { name: m[1], rest: (m[2] || '/') + (m[3] || '') };
  }

  function resolve(name) {
    try { return getPortForwards()?.pathMountTarget(name) || null; } catch { return null; }
  }

  /** Express handler mounted at /svc (AFTER auth — that ordering is the
   *  security model: a mount is a logged-in surface). */
  function handler(req, res) {
    const p = parse(req.originalUrl || req.url);
    if (!p) return res.status(404).json({ error: 'unknown service path' });
    // /svc/<name> without the trailing slash: relative asset URLs in the app
    // would resolve against /svc/ — redirect once to the canonical form
    if (!/^\/svc\/[^/?#]+\//.test(req.originalUrl || req.url)) return res.redirect(302, `/svc/${p.name}/`);
    // r3104 (a): while port-forwards.json is held its list reads EMPTY — the hold's words, never «no service mounted»
    const heldW = (() => { try { return getPortForwards()?.heldWords?.() || null; } catch { return null; } })();
    if (heldW) return res.status(503).json(requestAuthed(req) ? { error: heldW, code: 'ports_unread' } : { error: 'unavailable' });   // r3174: a caller not signed in reads a plain 503
    const t = resolve(p.name);
    if (!t) return res.status(404).json({ error: `no service mounted at /svc/${p.name} — mount one from the Ports panel` });
    if (!t.rec?.pathPublic && !requestAuthed(req)) return req.app?.locals?.refuseStranger?.(req, res) ? undefined : res.status(401).json({ error: 'this service requires a VibeSpace login (the mount is not public)' });   // row B-e978: with no sign-in on it was the name, and the answer says so
    if (!t.rec?.pathPublic && require('../write-origin.js').svcArrivalRefused(req, res, require('../landing-lang.js').landingLang)) return;   // B-9d93 (主开发 r11764 F3): a private mount, arrived at from elsewhere as a page
    if (!t.localPort) return res.status(502).json({ error: `/svc/${p.name} is mounted but its forward is not active (machine offline?)` });
    if (req.socket.destroyed) return;   // the caller left before anything was asked of the service: nobody would hear it leave again
    const headers = headOf(req.headers);   // framed as its caller framed it, its length or its chunks (nobody reads the body before this door: server.js OWN_BODY_RE). A GET's or a DELETE's body sent with neither is read by the service as the next request of that connection
    require('../signin-table.js').dropSignIn(headers);   // B-9d93 U1 (主开发 r11743): the hub's own sign-in never rides to the service (read above)
    headers.host = `127.0.0.1:${t.localPort}`;
    headers['x-forwarded-prefix'] = `/svc/${p.name}`;
    headers['x-forwarded-proto'] = req.protocol || 'http';
    headers['x-forwarded-host'] = req.headers.host || '';
    // ANOTHER'S HEAD NEVER ENDS THE HUB: Node throws at a line or a status it refuses to write, and thrown inside a request's or an answer's own event it is heard
    // by nobody (server.js then ends the process). A caller's head is written as a page's is at the Web view, a service's as a site's (proxy-pass.js headOf /
    // headFits); one that cannot be written, or no answer at all (a 101 nobody asked for), is this door's own 502
    let came = null, gone = false;   // came: the service's answer, once its head is handed on
    const failed = (why) => { if (gone) return; if (!res.headersSent) res.status(502).json({ error: `service at /svc/${p.name} unreachable: ${why}` }); else if (came && !came.complete) { came.unpipe(res); endBroken(res); } };   // one that has begun ends as broken, behind what came of it (framed by its connection's end alone, Node's reader calls it complete right after this, and `pipe` would end the page's as a whole one). One that is here whole is handed on to its end, whatever its connection does then (a refusal of an upload's size)
    const up = http.request({ host: '127.0.0.1', port: t.localPort, method: req.method, path: p.rest, headers }, (ur) => {
      if (gone) { if (body) ur.resume(); else cut(); return; }   // to nobody: the service has read the request by now (an upload's end may still be on its way: `later`)
      const h = headOf(ur.headers);
      // absolute-path redirects come back under the mount (fixes the classic
      // login → "/login" bounce off the prefix)
      if (h.location && /^\//.test(h.location) && !h.location.startsWith('/svc/')) h.location = `/svc/${p.name}${h.location}`;
      // B-9d93 U2 (主开发 r11743): NOTHING FROM ELSEWHERE LANDS AS THE HUB's — a service's cookie bearing a sign-in name is dropped; every
      // other one is kept under ITS OWN mount (its Path under /svc/<name>, its Domain removed), never the whole site
      if (h['set-cookie'] != null) h['set-cookie'] = mountCookies(h['set-cookie'], p.name);
      for (const n of WHOLE_ADDRESS) delete h[n];
      if (h['service-worker-allowed'] != null) h['service-worker-allowed'] = reachOf(p.name);
      if (!headFits(ur.statusCode, h)) { ur.destroy(); return failed('its answer cannot be handed on'); }
      if (/^text\/event-stream/i.test(String(h['content-type'] || '')) && !/no-transform/i.test(String(h['cache-control'] || ''))) h['cache-control'] = [h['cache-control'], 'no-transform'].filter(Boolean).join(', ');   // the hub's compressor (server.js) holds small pieces back until it has enough of them: an event would wait for the next ones
      res.writeHead(ur.statusCode, h); came = ur;
      ur.on('close', () => { if (!ur.complete) endBroken(res); });   // a service that dies inside its answer: `pipe` never ends the caller's
      ur.pipe(res);
    });
    up.on('error', (e) => failed(e.message));
    up.on('close', () => { if (!res.headersSent) failed('it ended without an answer'); });
    up.on('close', () => { req.unpipe(up); req.resume(); });   // what the caller still uploads is read to its end and thrown away: left unread, it would stand on its connection, and the caller's next ask behind it. Its bound is Node's own for one whole request (requestTimeout, five minutes)
    up.once('socket', (s) => tells(s, t.rec?.id, t.localPort));
    // THE ONE WHO ASKED LEFT before the end (主开发 r15957's class): the service's own connection ends too (`pipe` only pauses its source: a page's
    // event stream left one behind at every reload). Heard at the page's LINE: a service may answer before an upload is whole, and Node 22 says
    // nothing to a reply that waits its turn. The service meets what it would have met from the page itself: a cut request is cut, one handed on
    // whole (its connection has every byte) ARRIVES whole. A RESET where nothing can be lost by it (a cut request; one with no body whose answer has
    // begun, so it was read), else an orderly end, told to a forward's listener at once; where none holds it the plain close LEFT_MS later of one with
    // no body (`closes`), or the reset at the first byte of its answer; a whole upload's connection stays (`stays`)
    const body = Number(req.headers['content-length']) > 0 || req.headers['transfer-encoding'] !== undefined;
    const cut = () => { if (up.socket) up.socket.resetAndDestroy(); else up.destroy(); };
    const closes = () => { if (!takes(up.socket, t)) up.destroy(); };
    // THE HUB'S SIDE OF A WHOLE UPLOAD STAYS until the service closes its own (主开发 r16378): a service of this machine that is busy or slow loses the end of it
    // by any close of ours, as soon as it writes a line to the page while it still reads, or rests for some minutes. Its bound is as long as anyone may read
    // nothing (`stillMs`): first for a last piece still in the hub, the machine's buffers being full (they take more only a third of them at a time: a service
    // that reads less than about 2 KB a second is cut here though it reads), then for the whole; what the service takes of those buffers the hub cannot see.
    // Not the pool's connection any more, which closes it with the answer. One close of Node's is left: an answer whole, with «Connection: close», before
    // that last piece is out closes behind it
    const stays = (s) => {
      s.emit('agentRemove'); s.on('error', () => { /* its close follows */ });
      const givesUp = () => {
        if (takes(s, t)) return;
        log(`[ports] an upload to the service of the forward ${forwardWord(t.rec)} was given up, its page gone: ${up.writableFinished ? 'the service had not closed its side after ten minutes; what it had not read by then may be lost' : 'its last piece could not leave the hub for ten minutes, so it is cut'}`);
        if (up.writableFinished) s.destroy(); else s.resetAndDestroy();
      };
      later(() => takes(s, t), leftMs, s);   // asked once more: a listener may not have met this connection yet
      const first = later(givesUp, stillMs, s);
      if (!up.writableFinished) up.once('finish', () => { clearTimeout(first); later(givesUp, stillMs, s); });
    };
    const left = () => {
      if (up.destroyed) return;   // answered whole: its connection is another request's by now
      gone = true;
      // ALL OF IT IS HERE, its end still in the request's own memory: so ends an upload whose last piece meets a service's connection that is full. Node
      // drops that behind this close (so it is heard before Node's own listener): handed on by hand
      if (req.complete && !up.writableEnded) { req.unpipe(up); for (let b; (b = req.read()) !== null;) up.write(b); up.end(); }
      const whole = up.writableEnded === true;
      if (!whole || (came && !body)) return cut();
      if (came) { came.unpipe(res); came.resume(); }   // read away: a service that answers as it reads takes no more of an upload while nobody reads it
      const end = () => { if (up.socket) up.socket.end(); };
      if (up.writableFinished) end(); else up.once('finish', end);
      if (!takes(up.socket, t)) { if (!body) later(closes, leftMs, up); else if (up.socket) stays(up.socket); else up.once('socket', stays); }
    };
    req.socket.prependOnceListener('close', left); up.once('close', () => req.socket.removeListener('close', left));
    req.pipe(up);
  }

  /** WebSocket upgrade proxy for /svc/<name>/… — wired into server.js's
   *  single upgrade dispatcher (auth is checked THERE, same as /ws). */
  function handleUpgrade(req, socket, head) {
    const p = parse(req.url);
    const t = p && resolve(p.name);
    if (!t) { socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
    if (!t.rec?.pathPublic && !requestAuthed(req)) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); socket.destroy(); return; }
    if (!t.rec?.pathPublic) holdSocket(req, socket);   // B-2c22 U1 (L1 / L5): a PRIVATE mount's socket is kept under its login, in its judge's turn; a public one never
    if (!t.localPort) { socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n'); socket.destroy(); return; }
    const up = net.connect(t.localPort, '127.0.0.1', () => {
      const lines = [`${req.method} ${p.rest} HTTP/1.1`];
      for (const [k, v] of Object.entries(require('../signin-table.js').dropSignIn({ ...req.headers }))) {   // B-9d93 U1: its socket too
        if (k === 'host') { lines.push(`host: 127.0.0.1:${t.localPort}`); continue; }
        for (const vv of Array.isArray(v) ? v : [v]) lines.push(`${k}: ${vv}`);
      }
      lines.push(`x-forwarded-prefix: /svc/${p.name}`, '', '');
      up.write(lines.join('\r\n'));
      if (head && head.length) up.write(head);
      socket.pipe(up);
      headThrough(up, socket, (h) => require('../signin-table.js').headCookies(h.replace(WHOLE_ADDRESS_LINES, '').replace(REACH_LINES, `$1: ${reachOf(p.name)}`), (v) => mountCookies(v, p.name)));   // B-9d93 U2: its answer's cookies as HTTP's
    });
    tells(up, t.rec?.id, t.localPort);
    up.on('error', () => { try { socket.destroy(); } catch { } });
    socket.on('error', () => { /* its close follows, and says it */ });
    // B-2c22 U1 (主开发 r10036 (b)): a revoke destroys the client socket, which emits neither end nor error — the service's side ends with it: at once by an
    // orderly end (the page's last words arrive), and closed LEFT_MS later. So does that of a WebSocket's page that says its end and no more; another
    // protocol's caller may end its writing side and read on (a container's console): that one is served to its end
    let gone = false;
    const left = () => { if (gone || up.destroyed) return; gone = true; if (up.connecting) { up.resetAndDestroy(); socket.destroy(); return; } later(() => { if (!takes(up, t)) up.destroy(); socket.destroy(); }, leftMs, up); up.end(); };
    socket.on('close', left); if (/\bwebsocket\b/i.test(String(req.headers.upgrade || ''))) socket.once('end', left);
    socket.once('close', () => setImmediate(() => up.resume()));   // what the service still says is read away (`pipe` pauses it), so its own end is heard
  }

  return { handler, handleUpgrade, _parse: parse, _bounds: { leftMs, stillMs } };
}
module.exports = { create, mountCookies };
