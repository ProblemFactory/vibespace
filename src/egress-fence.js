'use strict';
/**
 * THE EGRESS FENCE — SHARED (node builtins only: dns / http / https; lane webhook-l1-server, docs/design-webhook.zh.md
 * §7 / §10 fence 5). The ONE client of a request to an address the OWNER configured (a webhook caller's reply URL): the
 * host is no vendor row's, so it is judged by the address it resolves to, never by its name.
 *
 *   · `addressVerdict(ip)` — THE RESOLVED ADDRESS VERDICT (lifted here from src/app-manifest.js; src/app-serve.js reads it
 *     from here): null = a public address; else the reason. Every private / loopback / link-local / shared /
 *     documentation / multicast / reserved range of IPv4 and IPv6, an IPv4-mapped or NAT64 address judged as its IPv4.
 *   · `urlVerdict(url, {allowPrivate})` — https only (http only beside `allowPrivate`), no credentials in the URL. With
 *     `allowPrivate: 'network'` (row B-98ea, a linked VibeSpace) plain http goes only to an address of a site's own network: the
 *     resolved answers are judged for it by a CLOSED list (`siteVerdict`, `resolveOnce`'s `plain`) — any other is asked over https in
 *     every mode (主开发 r12480 M3, r12579 F1).
 *   · `fenceFetch(url, opts)` — the name is resolved ONCE, EVERY answer judged, and the socket connects to exactly the
 *     address judged (a rebinding name cannot move it); a 3xx is an answer, never followed; one deadline (10 s); the
 *     response body is read to `maxBytes` (64 KiB) and no further — or, BY NAME, the `command` set (75 s, 512 KiB: one command a
 *     linked VibeSpace runs, row B-98ea) or the `picture` set (75 s, 4 MiB + 64 KiB: one covered picture, row B-98ea unit 2d); an option
 *     only lowers a set. `as: 'bytes'` (unit 2d) answers the body as its bytes, with the answer's headers — never decoded as text. `sent` says whether the request left: a timeout or a
 *     reset AFTER it did is `lost` (the receiver may have acted — the caller's outcome is unknown), BEFORE it a refusal.
 */
const dns = require('dns');
const http = require('http');
const https = require('https');

// the address verdict (v4n / v6groups / addressVerdict) lives in src/address-verdict.js (PURE — ONE list, row B-98ea commit 3)
const { v4n, v6groups, addressVerdict } = require('./address-verdict.js');

/** row B-98ea (主开发 r7199 (e)): THE LOOPBACK OR THE LINK — loopback, unspecified, link-local (169.254/16, fe80::/10), and the mapped /
 *  NAT64 / SIIT forms judged as their IPv4. Refused even where a private NETWORK is allowed (`allowPrivate: 'network'`: a cluster or a
 *  home network, never the loopback or a metadata address). NAMED LIMIT (主开发 r12480, by design): this machine's own NETWORK address
 *  is a private address like any other, so with the setting on it can be asked (two hubs on one machine link that way — docs/
 *  kb-features.md). PURE: null | the reason */
function machineVerdict(ip) {
  const s = String(ip || '');
  const n = v4n(s);
  if (n != null) { const a = n >>> 24, b = (n >>> 16) & 255; if (a === 127 || a === 0) return `${s} is this machine`; if (a === 169 && b === 254) return `${s} is a link-local address`; return null; }
  const g = v6groups(s);
  if (!g) return `${s.slice(0, 60)} is not an address`;
  const v4 = (hi, lo) => `${hi >>> 8}.${hi & 255}.${lo >>> 8}.${lo & 255}`;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return machineVerdict(v4(g[6], g[7]));
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return machineVerdict(v4(g[6], g[7]));
  if (g.slice(0, 4).every((x) => x === 0) && g[4] === 0xffff && g[5] === 0) return machineVerdict(v4(g[6], g[7]));
  // 主开发 r7306 (1): the SAME families addressVerdict unwraps — the local-use translator's prefix refused whole (RFC 8215), 6to4 by its
  // IPv4, Teredo by its server AND its de-obfuscated client
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1) return `${s} is a local-use NAT64 address`;
  if (g[0] === 0x2002) return machineVerdict(v4(g[1], g[2]));
  if (g[0] === 0x2001 && g[1] === 0) return machineVerdict(v4(g[2], g[3])) || machineVerdict(v4(~g[6] & 0xffff, ~g[7] & 0xffff));
  if (g.every((x) => x === 0) || (g.slice(0, 7).every((x) => x === 0) && g[7] === 1)) return `${s} is this machine`;
  if (g.slice(0, 6).every((x) => x === 0)) return `${s} is an IPv4-compatible address (refused whole, as the ordinary verdict does — 主开发 r7348 (2))`;
  if ((g[0] & 0xffc0) === 0xfe80) return `${s} is a link-local address`;
  return null;
}

/** 主开发 r12579 F1 (M3 to its end): PLAIN HTTP's «PRIVATE» IS A CLOSED LIST — what cannot leave a site, never «whatever is not
 *  public» (a form the address verdict calls non-public can still carry to a public host: Teredo with a private server field, 6to4
 *  and its relay anycast, 192.0.0.9 / .10). The list: the RFC 1918 ranges (10/8, 172.16/12, 192.168/16); 100.64/10 (a tailnet's
 *  addresses — its traffic sealed on every hop; a carrier NAT's reaches no further than that carrier's own subscribers); the
 *  unique-local range fc00::/7; and the mapped or translated forms of EXACTLY those, judged by the IPv4 they hold (::ffff:a.b.c.d,
 *  ::ffff:0:a.b.c.d, 64:ff9b::/96). The local-use translator prefix 64:ff9b:1::/48 never reaches this list: the loopback-or-link
 *  verdict above refuses it whole in the «network» mode (r7306 (1)). Every other form is asked over https only.
 *  PURE: null (an address of a site's own network) | the reason */
const SITE_V4 = Object.freeze([[10, 0, 8], [172, 16, 12], [192, 168, 16], [100, 64, 10]]);
function siteVerdict(ip) {
  const s = String(ip || '');
  const n = v4n(s);
  if (n != null) return SITE_V4.some(([a, b, bits]) => (n >>> (32 - bits)) === ((((a << 24) | (b << 16)) >>> 0) >>> (32 - bits))) ? null : `${s} is not an address of a site's own network`;
  const g = v6groups(s);
  if (!g) return `${s.slice(0, 60)} is not an address`;
  const v4 = (hi, lo) => `${hi >>> 8}.${hi & 255}.${lo >>> 8}.${lo & 255}`;
  const held = (hi, lo) => (siteVerdict(v4(hi, lo)) ? `${s} carries ${v4(hi, lo)}, which is not an address of a site's own network` : null);
  if ((g[0] & 0xfe00) === 0xfc00) return null;                                                                    // fc00::/7
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return held(g[6], g[7]);                             // ::ffff:a.b.c.d
  if (g.slice(0, 4).every((x) => x === 0) && g[4] === 0xffff && g[5] === 0) return held(g[6], g[7]);               // ::ffff:0:a.b.c.d
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return held(g[6], g[7]);            // 64:ff9b::/96
  return `${s} is not an address of a site's own network`;
}

const FENCE_TIMEOUT_MS = 10 * 1000;
const FENCE_MAX_BYTES = 64 * 1024;
const FENCE_BODY_MAX = 256 * 1024;
/** THE NAMED BOUND SETS (row B-98ea, 主开发 r6922 (c)): `reply` is today's (an owner-configured reply); `command` is one command a linked
 *  VibeSpace runs for an agent here — the longest a turn can wait on one ask (75 s) and its answer's most bytes (512 KiB). Chosen BY NAME
 *  (`bounds: 'command'`); an option's timeoutMs / maxBytes only ever LOWERS the set's; an unknown name is refused, nothing sent. The
 *  hub's loop is never held by a wait: the request is a socket and a timer, never a synchronous call. */
const FENCE_BOUNDS = Object.freeze({ reply: Object.freeze({ timeoutMs: FENCE_TIMEOUT_MS, maxBytes: FENCE_MAX_BYTES }), command: Object.freeze({ timeoutMs: 75 * 1000, maxBytes: 512 * 1024 }),
  picture: Object.freeze({ timeoutMs: 75 * 1000, maxBytes: 4 * 1024 * 1024 + 64 * 1024 }) });   // row B-98ea unit 2d: the covered picture's 4 MiB as it leaves, and slack
/** the bounds a request gets: its named set, lowered (never raised) by its own options — PURE */
function boundsOf(o = {}) {
  const b = FENCE_BOUNDS[o.bounds === undefined ? 'reply' : o.bounds];
  if (!b) return null;
  return { maxBytes: Number.isInteger(o.maxBytes) && o.maxBytes > 0 ? Math.min(o.maxBytes, b.maxBytes) : b.maxBytes, timeoutMs: Number(o.timeoutMs) > 0 ? Math.min(Number(o.timeoutMs), b.timeoutMs) : b.timeoutMs };
}

/** `{ok:true, url}` | `{ok:false, code, error}` — the address shape before anything resolves. */
function urlVerdict(raw, { allowPrivate = false } = {}) {
  let u;
  try { u = new URL(String(raw || '')); } catch { return { ok: false, code: 'bad-url', error: 'not an absolute address' }; }
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && allowPrivate)) return { ok: false, code: 'bad-url', error: allowPrivate ? 'only an http(s) address' : 'only an https address (http needs the private-address switch)' };
  if (u.username || u.password) return { ok: false, code: 'bad-url', error: 'an address may not carry a user or a password' };
  if (!u.hostname) return { ok: false, code: 'bad-url', error: 'the address names no host' };
  return { ok: true, url: u };
}
const bareHost = (h) => String(h || '').replace(/^\[|\]$/g, '');
const isLiteral = (h) => v4n(h) != null || v6groups(h) != null;

/** Resolve ONCE → `{ok:true, address, family}` (every answer judged) | `{ok:false, code, error}`. */
// `plain` (主开发 r12480 M3, r12579 F1): the request is plain http — in the «network» mode it goes only to an address of a site's own
// network (siteVerdict's closed list), so every answer must be one (the socket connects to the first; any other refuses the lot by
// name, nothing sent)
async function resolveOnce(host, { allowPrivate = false, lookup = null, plain = false } = {}) {
  const h = bareHost(host);
  let all;
  if (isLiteral(h)) all = [{ address: h, family: v4n(h) != null ? 4 : 6 }];
  else {
    try { all = await (lookup || ((n, o) => dns.promises.lookup(n, o)))(h, { all: true, verbatim: true }); } catch (e) { return { ok: false, code: 'resolve-failed', error: `${h.slice(0, 120)} does not resolve (${(e && e.code) || 'error'})` }; }
    all = (Array.isArray(all) ? all : [all]).filter((a) => a && typeof a.address === 'string');
  }
  if (!all.length) return { ok: false, code: 'resolve-failed', error: `${h.slice(0, 120)} does not resolve` };
  if (allowPrivate === 'network') for (const a of all) { const why = machineVerdict(a.address); if (why) return { ok: false, code: 'private-address', error: `${h.slice(0, 120)} points at the loopback or the link (${why}) — refused, private network or not` }; }
  if (allowPrivate === 'network' && plain) for (const a of all) { const why = siteVerdict(a.address); if (why) return { ok: false, code: 'http-public', error: `${h.slice(0, 120)}: ${why} — plain http goes only to an address of a site's own network; any other is asked over https` }; }
  if (!allowPrivate) for (const a of all) { const why = addressVerdict(a.address); if (why) return { ok: false, code: 'private-address', error: `${h.slice(0, 120)} points at a private address (${why}) — refused` }; }
  const a = all[0];
  return { ok: true, address: a.address, family: Number(a.family) === 6 || (a.address.includes(':') && Number(a.family) !== 4) ? 6 : 4 };
}

/**
 * ONE request through the fence → `{ok, status, body, cut, sent, address}` (ok = a 2xx) | `{ok:false, code, error, sent}`.
 * `opts`: `{method='POST', headers, body, allowPrivate, timeoutMs, maxBytes, lookup}` — `lookup` is the suites' resolver
 * seam (a rebinding resolver proves it is asked once). Codes: bad-url · resolve-failed · private-address · too-large ·
 * refused (nothing left) · lost (it left; the answer did not come) · redirect (a 3xx, not followed).
 */
async function fenceFetch(raw, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const ap = o.allowPrivate === true ? true : o.allowPrivate === 'network' ? 'network' : false;   // row B-98ea (r7199 (e)): «network» = a private network, never this machine
  const uv = urlVerdict(raw, { allowPrivate: ap });
  if (!uv.ok) return { ...uv, sent: false };
  const bd = boundsOf(o);   // row B-98ea: the named set, judged before anything resolves or leaves
  if (!bd) return { ok: false, code: 'bad-bounds', error: `no bound set named «${String(o.bounds).slice(0, 40)}»`, sent: false };
  const u = uv.url;
  const body = o.body === undefined || o.body === null ? null : Buffer.from(String(o.body), 'utf-8');
  if (body && body.length > FENCE_BODY_MAX) return { ok: false, code: 'too-large', error: `a request body over ${FENCE_BODY_MAX} bytes`, sent: false };
  const rv = await resolveOnce(u.hostname, { allowPrivate: ap, lookup: typeof o.lookup === 'function' ? o.lookup : null, plain: u.protocol === 'http:' });
  if (!rv.ok) return { ...rv, sent: false };
  const max = bd.maxBytes, ms = bd.timeoutMs;
  // row B-98ea unit 2d: BYTES MODE — the body as it came (a picture is no text) and the answer's headers; text otherwise, as before
  const bytes = o.as === 'bytes';
  const bodyOf = (b) => (bytes ? b : b.toString('utf-8'));
  const headersOf = (res) => (bytes ? { headers: { ...(res.headers || {}) } } : {});
  const mod = u.protocol === 'https:' ? https : http;
  const pinned = (h, lo, cb) => (lo && lo.all ? cb(null, [{ address: rv.address, family: rv.family }]) : cb(null, rv.address, rv.family));
  return new Promise((resolve) => {
    let sent = false, done = false;
    const fin = (x) => { if (done) return; done = true; clearTimeout(timer); resolve({ ...x, sent, address: rv.address }); };
    const headers = { ...(o.headers && typeof o.headers === 'object' ? o.headers : {}), ...(body ? { 'Content-Length': String(body.length) } : {}) };
    const req = mod.request({ protocol: u.protocol, hostname: bareHost(u.hostname), port: u.port || undefined, path: `${u.pathname}${u.search}`, method: String(o.method || 'POST'), headers, lookup: pinned, agent: false, ...(o.ca ? { ca: o.ca } : {}) }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400) { res.resume(); return fin({ ok: false, code: 'redirect', status, error: `the address answered HTTP ${status} — a redirect is never followed` }); }
      const chunks = []; let n = 0, cut = false;
      res.on('data', (d) => { if (cut) return; const room = max - n; if (d.length > room) { chunks.push(d.subarray(0, room)); n = max; cut = true; fin({ ok: status >= 200 && status < 300, status, body: bodyOf(Buffer.concat(chunks)), ...headersOf(res), cut: true }); res.destroy(); return; } chunks.push(d); n += d.length; });
      res.on('end', () => fin({ ok: status >= 200 && status < 300, status, body: bodyOf(Buffer.concat(chunks)), ...headersOf(res), cut }));
      res.on('error', () => fin({ ok: false, code: 'lost', error: 'the answer broke off' }));
      res.on('aborted', () => fin({ ok: false, code: 'lost', error: 'the answer broke off' }));
    });
    const timer = setTimeout(() => { req.destroy(); fin({ ok: false, code: sent ? 'lost' : 'refused', error: `no answer within ${Math.round(ms / 1000)} s` }); }, ms);
    req.on('finish', () => { sent = true; });
    req.on('error', (e) => fin({ ok: false, code: sent ? 'lost' : 'refused', error: `the address could not be reached (${(e && e.code) || 'error'})` }));
    if (body) req.end(body); else req.end();
  });
}

module.exports = { addressVerdict, machineVerdict, siteVerdict, urlVerdict, resolveOnce, fenceFetch, boundsOf, FENCE_BOUNDS, FENCE_TIMEOUT_MS, FENCE_MAX_BYTES, FENCE_BODY_MAX };
