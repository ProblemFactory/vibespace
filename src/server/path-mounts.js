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
const { headOf, headFits, endBroken, cutOff } = require('./proxy-pass.js');

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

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
function create({ getPortForwards, requestAuthed = () => true, holdSocket = () => false }) {   // holdSocket: B-2c22 U1 (L5) — a PRIVATE mount's socket only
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
    if (!t.rec?.pathPublic && !requestAuthed(req)) return res.status(401).json({ error: 'this service requires a VibeSpace login (the mount is not public)' });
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
    let left = false, came = null;   // came: the service's answer, once its head is handed on
    const failed = (why) => { if (left) return; if (!res.headersSent) res.status(502).json({ error: `service at /svc/${p.name} unreachable: ${why}` }); else if (came && !came.complete) cutOff(res); };   // one that has begun is cut by the Web view's own rule: to a caller of HTTP/1.0 an ordinary close says «whole». One that is here whole is handed on to its end, whatever its connection does then (a refusal of an upload's size)
    const up = http.request({ host: '127.0.0.1', port: t.localPort, method: req.method, path: p.rest, headers }, (ur) => {
      const h = headOf(ur.headers);
      // absolute-path redirects come back under the mount (fixes the classic
      // login → "/login" bounce off the prefix)
      if (h.location && /^\//.test(h.location) && !h.location.startsWith('/svc/')) h.location = `/svc/${p.name}${h.location}`;
      // B-9d93 U2 (主开发 r11743): NOTHING FROM ELSEWHERE LANDS AS THE HUB's — a service's cookie bearing a sign-in name is dropped; every
      // other one is kept under ITS OWN mount (its Path under /svc/<name>, its Domain removed), never the whole site
      if (h['set-cookie'] != null) h['set-cookie'] = mountCookies(h['set-cookie'], p.name);
      if (!headFits(ur.statusCode, h)) { ur.destroy(); return failed('its answer cannot be handed on'); }
      res.writeHead(ur.statusCode, h); came = ur;
      ur.on('close', () => { if (!ur.complete) endBroken(res); });   // a service that dies inside its answer: `pipe` never ends the caller's
      ur.pipe(res);
    });
    up.on('error', (e) => failed(e.message));
    up.on('close', () => { if (!res.headersSent) failed('it ended without an answer'); });
    up.on('close', () => { req.unpipe(up); req.resume(); });   // what the caller still uploads is read to its end and thrown away: left unread, it would stand on its connection, and the caller's next ask behind it. Its bound is Node's own for one whole request (requestTimeout, five minutes)
    // A CALLER THAT IS GONE ENDS THE SERVICE'S SIDE TOO (a stream nobody listens to stood for good); a request it handed over whole is written whole first.
    // A service may answer whole before the upload is over (a 413): the upload runs on, and the caller's line is heard till then
    const gone = () => { left = true; if (up.writableEnded && !up.writableFinished) up.once('finish', () => up.destroy()); else up.destroy(); };
    res.on('close', () => {
      const line = req.socket;
      if (up.destroyed || (res.writableFinished && up.writableFinished)) return;
      if (!res.writableFinished || line.destroyed) return gone();
      line.once('close', gone); up.once('close', () => line.removeListener('close', gone));
    });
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
      const lines = [`GET ${p.rest} HTTP/1.1`];
      for (const [k, v] of Object.entries(require('../signin-table.js').dropSignIn({ ...req.headers }))) {   // B-9d93 U1: its socket too
        if (k === 'host') { lines.push(`host: 127.0.0.1:${t.localPort}`); continue; }
        for (const vv of Array.isArray(v) ? v : [v]) lines.push(`${k}: ${vv}`);
      }
      lines.push(`x-forwarded-prefix: /svc/${p.name}`, '', '');
      up.write(lines.join('\r\n'));
      if (head && head.length) up.write(head);
      socket.pipe(up);
      headThrough(up, socket, (h) => require('../signin-table.js').headCookies(h, (v) => mountCookies(v, p.name)));   // B-9d93 U2: its answer's cookies as HTTP's
    });
    up.on('error', () => { try { socket.destroy(); } catch { } });
    socket.on('error', () => { try { up.destroy(); } catch { } });
    socket.on('close', () => { try { up.destroy(); } catch { } });   // B-2c22 U1 (主开发 r10036 (b)): a revoke destroys the client socket, which emits neither end nor error — the service's side ends with it
  }

  return { handler, handleUpgrade, _parse: parse };
}
module.exports = { create, mountCookies };
