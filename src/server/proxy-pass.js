'use strict';
/**
 * THE PUBLIC PASS — row B-9d93, half one of the root cure, P1 (主开发 r11764 / r11771; lane card-door-in-chat).
 * A PAGE OF A TARGET THAT IS NOT ONE OF THE PERSON'S OWN MACHINES IS NOBODY'S PAGE (S1). The embedded browser's proxy stays on the
 * hub's own origin, but a PUBLIC target is answered only under a PASS in its address — /sealed/<pass>/<target> — and EVERY answer
 * under it carries the seal (the sandbox directive without same-origin or top navigation: an opaque origin, in a frame and at top
 * level alike). Measured in a real browser (test-proxy-seal-chrome ①, Chrome 158): the BROWSER's own storage and cookie calls throw in
 * such a page, its requests carry NO cookie, and a Set-Cookie on their answers is not kept — so THE PASS IS THE CREDENTIAL, and /sealed/
 * is a DOOR of src/door.js (never the cookie, never the same-origin rule), as the frame host's folder door is. A served HTML document
 * HAS A STORE all the same: a script put first in it answers those calls from memory, gone with the document (THE STORAGE IN MEMORY,
 * storagePrelude, below); the indexed store is not among them.
 *   · S2 / C1: a pass serves the PUBLIC web, any host — links, pictures and pop-ups to other public sites stay under it (each
 *     document its own opaque origin, so two sites under one pass are strangers) — and NEVER an address of the person's own
 *     machines: judged at EVERY CONNECTION on the resolved address (publicOnlyAgent), so a name that answers a private address,
 *     rebinding included, never passes.
 *   · C2: a pass lives only while its Web view lives. It is kept ONLY by the hub's own page (POST /api/proxy/pass/keep, a cookie
 *     door under the same-origin write rule) every KEEP_EVERY_MS while that view is open; one not kept for DIES_AFTER_MS is gone,
 *     whatever uses it meanwhile — use never keeps it. So it ends within a minute of its view's close, its tab's close, sign-out
 *     (the keep is a cookie door) and the hub's restart (memory only).
 *   · r12270 M1, THE PAGE HOLDS ITS PASS: the pass stands in the sealed page's own address, so a site's script can read it and send
 *     it home. So a pass is BOUND, at its mint, to the network address the mint came from AS THE SIGN-IN LAYER KNOWS THAT CLIENT
 *     (the socket's: src/auth.js reads req.socket.remoteAddress; the hub trusts no front's header for an address), and the door and
 *     the socket answer any other address as a pass that is gone. Where the hub is reached DIRECTLY it holds. Behind ANY front
 *     (Tailscale serve, an ingress, frp) every client shares the front's address and it DOES NOT HOLD: there a site that read a
 *     pass can use the hub's sealed door while the view lives — a named cost of half one, until half two's second origin.
 *     ONE PASS PER VIEW AND ADDRESS (r12346 M-A): a Web view's id is its window's synced id, so one view open on two devices that
 *     reach the hub directly is two passes, each kept by its own client; a mint never ends another address's pass. A browser whose
 *     FRAME reaches the hub from another address than its page (a name's v4 and v6, r12346 S3) meets the gone words in the frame
 *     while the page's keep, from the page's address, stays alive: the view does NOT mint again by itself; the person opens it again.
 *   · C3: the Web view mints by itself (POST /api/proxy/pass, the same-origin write rule) for a public address opened from the
 *     hub's own page — a replay, a restore, a view an agent opened included. The seal is the protection.
 *   · S4: the pass opens that road and nothing else. The page holds it (M1 above); nothing the package sends ONWARD carries it: ONE
 *     package instance per live pass, built with the prefix /sealed/<pass>/, so every address it writes FOR THE BROWSER carries it —
 *     the outgoing address is the target's, the package's referer step strips the prefix, the Origin is the target's own, the
 *     hub's cookies (none ride a sealed page's request; a top-level sealed navigation's could) never leave.
 *   · An own target stays as today (the cookie road /proxy/, until half two — the owner's choice). The judge is HERE (isOwnAddress
 *     / judgeTarget) for both roads; the cookie road's own connection judge lives in tailnet-door's connect().
 */
const crypto = require('crypto');
const dns = require('dns');
const http = require('http');
const https = require('https');
const net = require('net');
const os = require('os');
const { Transform } = require('stream');
const tls = require('tls');
const URLL = require('url');
const { addressVerdict } = require('../address-verdict.js');

const PREFIX = '/sealed/';
const PASS_RE = /^[A-Za-z0-9_-]{24}$/;
const KEEP_EVERY_MS = 20000;   // the Web view's keep, while it is open
const DIES_AFTER_MS = 60000;   // a pass not kept for this long is gone (C2: within a minute)
const MAX_LIVE = 64;           // live passes at once (one per open Web view); the least recently kept goes first
/** the frame's sandbox and the answers' seal: never allow-same-origin, never allow-top-navigation */
const SEALED_SANDBOX = 'allow-scripts allow-forms allow-popups allow-modals allow-downloads';
const SEAL = `sandbox ${SEALED_SANDBOX}`;

/** r12270: the REPLY of every name lookup of both roads is bounded (the mint's judge, the own road's, the dialling agent's). r12346 S5:
 *  the resolver's own work is not — a name that never answers holds one of the shared pool's threads until the resolver gives up */
const LOOKUP_MS = 5000;
/** r12346 W3: a page's socket the site has not answered is ended plainly after this, on both roads */
const SOCKET_ANSWER_MS = 30000;
const CUT_WAIT_MS = 1000;   // how long a connection still being made is waited for once its browser is gone (`cutAsk`)
/** r12346 W2: the package's socket road prints a failed upstream's WHOLE error to the journal (lib/websockets.js onError): the site's
 *  name, its address and port in it. A dialling agent's error reaches the package reduced to its CODE (the roads read nothing else) */
const codeOnly = (e) => {   // its code, and its own frames (r12108 reads them for a failure with no code); never its message
  const x = Object.assign(new Error(e && e.code ? String(e.code) : 'the connection failed'), e && e.code ? { code: String(e.code) } : {});
  const f = framesOf(e); if (f && f.length) x.stack = `Error: ${x.message}\n${f.map((l) => `    at ${l}`).join('\n')}`;
  return x;
};
const quietErrors = (s) => { const emit = s.emit; s.emit = function codeOnlyErrors(ev, ...a) { if (ev === 'error' && a[0]) a[0] = codeOnly(a[0]); return emit.call(this, ev, ...a); }; return s; };
/** the global agent's options the dialling agent takes (r12270), minus proxyEnv: an environment's proxy resolves the target itself, past
 *  the connection's judge */
const AGENT_KEYS = Object.freeze(['keepAlive', 'keepAliveMsecs', 'scheduling', 'timeout', 'maxSockets', 'maxFreeSockets', 'maxTotalSockets', 'noDelay']);
const agentOptionsOf = (global) => { const o = {}; for (const k of AGENT_KEYS) if (global && global.options && global.options[k] !== undefined) o[k] = global.options[k]; return { ...o, keepAlive: true }; };
/** a lookup that answers within ms or fails as LATE (EAI_AGAIN with a mark of its own: its words carry no address) */
function boundedLookup(lookup, ms = LOOKUP_MS) {
  return (h, o, cb) => {
    let done = false; const t = setTimeout(() => { if (done) return; done = true; cb(Object.assign(new Error('the name did not answer in time'), { code: 'EAI_AGAIN', late: true })); }, ms);
    if (t.unref) t.unref();
    try { lookup(h, o, (...a) => { if (done) return; done = true; clearTimeout(t); cb(...a); }); } catch (e) { if (!done) { done = true; clearTimeout(t); cb(e); } }
  };
}
const normIp = (ip) => String(ip || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '').replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/, '');
/** this machine's own addresses (its interfaces): the hub itself is never a public target */
function ownAddresses() {
  const out = [];
  try { for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) out.push(normIp(a.address)); } catch { /* none read: the verdict alone */ }
  return out;
}
/** is a RESOLVED address one of the person's own machines'? Loopback, private, link-local, unique-local, the tailnet's CGNAT and
 *  v6 ranges (src/address-verdict.js: no public destination lives there) and this hub's own addresses. PURE over its inputs. */
function isOwnAddress(ip, hubAddrs = []) {
  const a = normIp(ip);
  return addressVerdict(a) !== null || hubAddrs.map(normIp).includes(a);
}
/** a name that is own BY ITS NAME (never resolved to decide): localhost and its subnames, a tailnet name or a bare label (the seam) */
function isOwnName(host, isTailnetName = () => false) {
  const h = String(host || '').toLowerCase().replace(/\.$/, '');
  return h === 'localhost' || h.endsWith('.localhost') || !!isTailnetName(h);
}
/** THE JUDGE AT THE MINT → Promise<{ ok, own, host, why }>. A name is own only when EVERY answer is own: a public site that also
 *  answers a private address is PUBLIC (served sealed; its private answers refused at the connection). A name that does not
 *  resolve is public too (sealed; its connection fails by its own words). */
async function judgeTarget(url, { lookup = dns.lookup, hubAddrs = ownAddresses(), isTailnetName, lookupMs = LOOKUP_MS } = {}) {
  let u; try { u = new URL(String(url)); } catch { return { ok: false, code: 'not-address', why: 'not an address' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, code: 'scheme', why: 'not an http or https address' };
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) return { ok: true, own: isOwnAddress(host, hubAddrs), host };
  if (isOwnName(host, isTailnetName)) return { ok: true, own: true, host };
  let late = false;
  const addrs = await new Promise((resolve) => { try { boundedLookup(lookup, lookupMs)(host, { all: true }, (e, as) => { if (e && e.late === true) late = true; resolve(e ? [] : (Array.isArray(as) ? as : [{ address: as }]).map((x) => (x && typeof x === 'object' ? x.address : x))); }); } catch { resolve([]); } });
  if (late) return { ok: false, late: true, code: 'late', why: `its name did not answer within ${lookupMs % 1000 ? `${lookupMs} ms` : `${lookupMs / 1000} s`}` };   // r12270: bounded
  return { ok: true, own: addrs.length > 0 && addrs.every((a) => isOwnAddress(a, hubAddrs)), host };
}
/** S2 AT THE CONNECTION: an agent whose connections reach only PUBLIC addresses — the name resolved, every own answer dropped, the
 *  first public one dialled; an own name or address is refused by name. `dial` maps an address (a suite's loopback stand-in). */
function publicOnlyAgent(secure, { lookup = dns.lookup, dial = null, hubAddrs = ownAddresses, isTailnetName, lookupMs = LOOKUP_MS } = {}) {
  const a = new (secure ? https.Agent : http.Agent)(agentOptionsOf(secure ? https.globalAgent : http.globalAgent));   // r12270: the global agent's options
  // r12535 A4: the REQUEST's own errors reduced to their code too (a parse error carries the site's own bytes)
  const addRequest = a.addRequest.bind(a);
  a.addRequest = (req, opts) => { quietErrors(req); return addRequest(req, opts); };
  const look = boundedLookup(lookup, lookupMs);   // r12270: bounded
  a.createConnection = (options, cb) => {
    const host = String(options.host || options.hostname || '').replace(/^\[|\]$/g, '');
    const own = hubAddrs();   // r12270: the machine's own addresses read once a connection
    const refuse = () => { process.nextTick(() => cb(Object.assign(new Error('refused: an address of your own machines'), { code: 'EOWNADDRESS' }))); };   // r12346 W2: no name in it
    const open = (ip) => {
      const o = { ...options, host: dial ? dial(ip) : ip };
      if (!secure) return quietErrors(net.connect(o));   // r12346 W2: its errors by their code only
      return quietErrors(tls.connect({ ...o, servername: options.servername || (net.isIP(host) ? undefined : host) }));
    };
    if (isOwnName(host, isTailnetName)) { refuse('a name of your own machines'); return undefined; }
    if (net.isIP(host)) { if (isOwnAddress(host, own)) { refuse('an address of your own machines'); return undefined; } return open(host); }
    look(host, { all: true }, (e, as) => {
      if (e) return cb(codeOnly(e));   // r12346 W2
      const pub = (Array.isArray(as) ? as : [{ address: as }]).map((x) => (x && typeof x === 'object' ? x.address : x)).filter((ip) => !isOwnAddress(ip, own));
      if (!pub.length) return refuse('an address of your own machines');
      let s; try { s = open(pub[0]); } catch (err) { return cb(codeOnly(err)); }
      return cb(null, s);
    });
    return undefined;
  };
  return a;
}
/** M1 (主开发 r11830): THE CONNECTION IS THE JUDGE, and the package dials outside the judged agent for any scheme that is not
 *  EXACTLY http: or https: (its lib/unblocker.js initData takes a path beginning <prefix>http as a target — «httpx://» included —
 *  and lib/proxy.js / lib/websockets.js give the agent only to http: and https:). So the hub reads a target AS THE PACKAGE READS IT
 *  (its own parser, lib/get-real-url.js, then the legacy url.parse it uses) BEFORE the package is handed the request, on both
 *  roads, plain and socket, and refuses every other first word by name. Outside that branch the package only redirects (a
 *  request whose formatted target differs from its raw one) or adds «http://» itself (its agent). → the scheme the package would
 *  dial, null when it would take no target from the path, '' (refused with the rest) for an address its parser THROWS at: the package
 *  would throw there too, and the hub's upgrade dispatcher, which asks this for a socket, has nothing around it */
function packageScheme(reqUrl, prefix) {
  const u = String(reqUrl || '');
  try {
    if (!String(URLL.parse(u).pathname || '').startsWith(prefix + 'http')) return null;
    return URLL.parse(require('unblocker/lib/get-real-url.js')({ prefix })(u)).protocol || '';
  } catch { return ''; }
}
/** the scheme the package would dial is not exactly http: or https: */
const schemeRefused = (reqUrl, prefix) => { const s = packageScheme(reqUrl, prefix); return s !== null && s !== 'http:' && s !== 'https:'; };
const SCHEME_WORDS = Object.freeze({
  en: 'Only an http or https address opens through VibeSpace\'s embedded browser.',
  zh: '只有 http 或 https 地址可以经 VibeSpace 的内置浏览器打开。',
  ja: 'VibeSpace の内蔵ブラウザで開けるのは http または https のアドレスだけです。',
});
const UNREAD_WORDS = Object.freeze({ en: 'VibeSpace cannot read this address.', zh: 'VibeSpace 无法识别这个地址。', ja: 'VibeSpace はこのアドレスを読み取れません。' });
/** what the browser is told of a refused address: one that names no scheme anybody could read is not told «only http or https» */
const schemeWords = (reqUrl, prefix, lang) => { const w = packageScheme(reqUrl, prefix) ? SCHEME_WORDS : UNREAD_WORDS; return w[lang] || w.en; };
/** M2 (主开发 r11830): UNDER A PASS ONLY NAMED RESPONSE HEADERS PASS — the answer is served FROM THE HUB's ORIGIN, and a header that
 *  acts on the origin or the host (Clear-Site-Data, NEL / Report-To / Reporting-Endpoints, Strict-Transport-Security, Alt-Svc,
 *  Accept-CH, Service-Worker-Allowed, Set-Login, Origin-Agent-Cluster, WWW-Authenticate, Link …) would act on the HUB's. A list
 *  of what to remove is never complete, so this is what a document needs, each for its reason; everything else of the site is
 *  dropped, and the seal's own headers are set by the hub (sealedResponse). */
const PASSED_HEADERS = Object.freeze({
  'content-type': 'the document\'s type, as the package leaves it',
  'content-length': 'its length (the package\'s own step sets it again after a rewrite)',
  'content-encoding': 'its encoding, as the package leaves it',
  'content-language': 'its language',
  'content-disposition': 'a download\'s name',
  'content-range': 'a range answer (media)',
  'accept-ranges': 'that ranges may be asked (media)',
  'cache-control': 'its caching',
  'expires': 'its caching',
  'pragma': 'its caching (old form)',
  'last-modified': 'a validator',
  'etag': 'a validator',
  'age': 'its caching',
  'vary': 'its caching',
  'date': 'its date',
  'location': 'a redirect\'s address, as the package writes it (under the pass)',
  'retry-after': 'a busy answer\'s wait',
  'access-control-allow-headers': 'a preflight\'s answer: the names the site takes (r12263: a page\'s own header needs it)',
  'access-control-allow-methods': 'a preflight\'s answer: the methods the site takes',
  'access-control-max-age': 'a preflight\'s answer, CAPPED below the hub\'s memory of it (PREFLIGHT_CAP_S)',
  'access-control-expose-headers': 'which of the answer\'s headers the page may read',
});
/** M4 (主开发 r11835): THE SEAL COVERS THE SOCKET's HANDSHAKE. The package answers a sealed socket with the SITE's own handshake head,
 *  every header copied (lib/websockets.js: the head built whole, then ONE string write, its first to the browser) — and M2's list
 *  never runs on that road (it runs the request steps only). Under a pass that head carries only what a handshake needs: the status
 *  line, Upgrade, Connection, the accept value, the chosen protocol and extensions; everything else of the site is dropped (a
 *  Set-Cookie there would land on the hub's host). */
const HANDSHAKE_HEADERS = Object.freeze(['upgrade', 'connection', 'sec-websocket-accept', 'sec-websocket-protocol', 'sec-websocket-extensions']);
function sealedHandshake(head) {
  const lines = String(head).split('\r\n'), out = [lines[0]];
  for (const l of lines.slice(1)) { if (l === '') { out.push(l); continue; } const i = l.indexOf(':'); if (i > 0 && HANDSHAKE_HEADERS.includes(l.slice(0, i).trim().toLowerCase())) out.push(l); }
  return out.join('\r\n');
}
/** the socket's first write (that head, one string) goes out through sealedHandshake; every later byte as it comes */
function sealFirstWrite(socket) {
  const write = socket.write;
  socket.write = function firstWrite(chunk, ...rest) { socket.write = write; return write.call(this, typeof chunk === 'string' ? sealedHandshake(chunk) : chunk, ...rest); };
}
/** r12146 (3), THE WALK: what a proxy IN FRONT of the hub adds to a request — the person's own address, the hub's own name, scheme and
 *  port, the proxy's own mark — never goes on to the site (every x-forwarded-* name, and these) */
const FORWARD_HEADERS = Object.freeze(['forwarded', 'via', 'x-real-ip', 'true-client-ip', 'cf-connecting-ip', 'x-client-ip', 'x-cluster-client-ip', 'fastly-client-ip', 'x-original-forwarded-for']);
/** r12151 step one, A FIRST FENCE, NOT THE LAW: what a proxy in front of the hub says about WHO THE PERSON IS never goes on — Tailscale
 *  serve's Tailscale-User-Login / -Name / -Profile-Pic, Cloudflare's cf-* marks (its Access identity and assertion, the person's country),
 *  oauth2-proxy's X-Auth-Request-*, a Remote-User. By these names and prefixes only: THE NEXT PROXY's NAMES ARE NOT ON IT. The law (nothing a
 *  proxy in front added reaches the site, whatever its make) is its own unit, right after this one. */
const IDENTITY_PREFIXES = Object.freeze(['tailscale-', 'cf-', 'x-auth-request-', 'x-webauth-']);
const IDENTITY_HEADERS = Object.freeze(['remote-user', 'x-remote-user']);
/** the package's request step on the sealed road: nothing of the hub's or the person's leaves — no cookie, no authorization, the
 *  Origin the target's own (a sealed page says «null»), never a Referer that names the hub's address */
function sealedRequest(data) {
  const h = data.headers || {};
  delete h.cookie; delete h.authorization; delete h['proxy-authorization']; for (const n of HUB_NAMED) delete h[n];   // r12535 M2
  try { if (h.origin != null) h.origin = new URL(data.url).origin; } catch { delete h.origin; }
  if (h.referer && String(h.referer).includes(PREFIX)) delete h.referer;
  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (l.startsWith('x-forwarded-') || FORWARD_HEADERS.includes(l)) delete h[k]; }   // r12146 (3)
  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (IDENTITY_PREFIXES.some((p) => l.startsWith(p)) || IDENTITY_HEADERS.includes(l)) delete h[k]; }   // r12151: a first fence
}
/** the package's response step: THE SEAL on the site's answer (its own policy, frame refusal and cookies replaced) */
function sealedResponse(data) {
  const h = data.headers || (data.headers = {});
  for (const k of Object.keys(h)) if (!Object.prototype.hasOwnProperty.call(PASSED_HEADERS, k.toLowerCase())) delete h[k];
  h['content-security-policy'] = SEAL;
  h['access-control-allow-origin'] = '*';
  h['referrer-policy'] = 'no-referrer';   // M3: a sealed page's DIRECT requests never carry the hub's address
  h['x-content-type-options'] = 'nosniff';   // r12270: a body is never run as a type it does not say
  if (h['access-control-max-age'] != null) h['access-control-max-age'] = String(Math.max(0, Math.min(Math.floor(Number(h['access-control-max-age']) || 0), PREFLIGHT_CAP_S)));   // r12263 / r12269: below the hub's memory
}
/** the seal on EVERY answer under a pass — the package's own redirects, its error pages and this door's words included */
function sealHeaders(res) {
  try { res.setHeader('Content-Security-Policy', SEAL); res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('X-Content-Type-Options', 'nosniff'); } catch { /* sent */ }
}
function wordsPage(res, status, text) {
  try { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(`<!doctype html><meta charset="utf-8"><p style="font:15px/1.5 system-ui,sans-serif;margin:2em">${esc(text)}</p>`); } catch { /* gone */ }
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GONE_WORDS = Object.freeze({
  en: 'This page\'s pass has ended (its Web view closed, VibeSpace restarted, or the page was opened from another address). Open the page again from VibeSpace.',
  zh: '此页面的通行已结束（它的网页视图已关闭、VibeSpace 已重启，或此页面是从另一个地址打开的）。请从 VibeSpace 重新打开此页面。',
  ja: 'このページのパスは終了しました（ウェブビューが閉じられたか、VibeSpace が再起動したか、ページが別のアドレスから開かれました）。VibeSpace からもう一度開いてください。',
});
function goneWords(req, res, lang = 'en') {
  const w = GONE_WORDS[lang] || GONE_WORDS.en;
  try { res.writeHead(410, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(`<!doctype html><meta charset="utf-8"><p style="font:15px/1.5 system-ui,sans-serif;margin:2em">${esc(w)}</p>`); } catch { /* gone */ }
}

/** THE PROXY's OWN FAILURE REPLY (主开发 r12105): A REFUSAL OR A FAILURE OF EITHER ROAD IS THE HUB's OWN PLAIN REPLY — a status and a
 *  few words. Never the framework's page: Express's default prints the error's STACK while no production mode is set (the tree's
 *  own paths in it, the login name in a home folder's), and a page of another site can read that answer. Never the error's own
 *  message either (an address in it). The kind by the error's CODE: the address refused (the sealed road's own machines, the
 *  cookie road's public answer), a name that does not resolve, a site that refuses or never answers, anything else raised
 *  inside the pass; and a path under a pass that is no target. A failure after the answer began ends the connection. */
const FAILURE_KINDS = Object.freeze({
  refused: { status: 403, codes: ['EOWNADDRESS', 'EPUBLICADDRESS'], words: { en: 'VibeSpace refused this address.', zh: 'VibeSpace 拒绝了这个地址。', ja: 'VibeSpace はこのアドレスを拒否しました。' } },
  unresolved: { status: 502, codes: ['ENOTFOUND', 'EAI_AGAIN', 'EAI_NONAME', 'EAI_FAIL', 'EAI_NODATA'], words: { en: 'The site\'s name does not resolve.', zh: '该网站的名称无法解析。', ja: 'このサイトの名前を解決できません。' } },
  unanswered: { status: 502, codes: ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH', 'EHOSTDOWN', 'EPIPE', 'ECONNABORTED'], words: { en: 'The site did not answer.', zh: '该网站没有应答。', ja: 'このサイトは応答しませんでした。' } },
  broken: { status: 502, codes: ['EANSWER'], words: { en: 'The site\'s answer could not be read.', zh: '无法读取该网站的应答。', ja: 'このサイトの応答を読み取れませんでした。' } },
  failed: { status: 500, codes: [], words: { en: 'This page could not be fetched.', zh: '无法获取此页面。', ja: 'このページを取得できませんでした。' } },
  none: { status: 404, codes: [], words: { en: 'There is no page at this address.', zh: '此地址没有页面。', ja: 'このアドレスにはページがありません。' } },
});
/** → the kind of a failure (none = no error: the package took no target from the path) */
function failureKind(err) {
  if (!err) return 'none';
  const code = String(err.code || '');
  for (const [k, v] of Object.entries(FAILURE_KINDS)) if (v.codes.includes(code)) return k;
  return 'failed';
}
/** r12108: A FAILURE WITH NO CODE (a throw of the tree's own or of the package's) IS THE HUB's OWN FAULT UNTIL READ — it leaves ONE
 *  journal line: its class name and its frames, NEVER its message (an address can stand in it). The same one (its class and first
 *  frame) is said again only after FAILURE_SAY_WINDOW_MS, so a page that can raise it at will cannot fill the journal (tailnet-door's
 *  sayOnce, its window). A failure with a code (a name that does not resolve, a site that does not answer, a certificate) leaves none. */
const FAILURE_SAY_WINDOW_MS = 10 * 60 * 1000;
/** the stack's own frames, read only where its head (the class and the message) is cut off whole — a message that spans lines
 *  never passes for a frame; null when the head is not the stack's start */
function framesOf(err) {
  if (!(err instanceof Error)) return null;
  const st = String(err.stack || ''), msg = String(err.message || '');
  const ctor = err.constructor && err.constructor.name;
  const head = [err.name, ctor, 'Error'].map((n) => (msg ? `${n}: ${msg}` : String(n))).find((h) => st === h || st.startsWith(h + '\n'));
  if (!head) return null;
  return st.slice(head.length).split('\n').map((l) => l.trim()).filter((l) => l.startsWith('at ')).slice(0, 6).map((l) => l.slice(3, 163));
}
function failureSayer({ log = console, now = Date.now, windowMs = FAILURE_SAY_WINDOW_MS } = {}) {
  const said = new Map();
  return function sayFailure(err, met = 'answered 500') {   // `met`: where it was met, the hub's own words (a step of a site's answer: STEP_MET)
    if (failureKind(err) !== 'failed' || (err && err.code)) return false;
    const c = err && err.constructor && err.constructor.name, cls = /^[A-Za-z_$][\w$]{0,40}$/.test(String(c || '')) ? String(c) : 'a thrown value';
    const frames = framesOf(err), key = `${cls}@${(frames && frames[0]) || ''}`, t = now(), at = said.get(key);
    if (at !== undefined && t - at < windowMs) return false;
    if (said.size >= 200) for (const [k, v] of said) if (t - v >= windowMs || said.size >= 200) said.delete(k);
    said.set(key, t);
    const where = frames ? (frames.length ? ` at ${frames.join(' < ')}` : ' (no frames)') : ' (its frames unread: its stack does not begin with its own head)';
    try { (log.warn || log.log).call(log, `[proxy] a failure with no code, ${met}: ${cls}${where}`); } catch { /* none */ }
    return true;
  };
}
/** AN ANSWER THAT HAS BEGUN IS CUT: its connection ends without the answer's own end. Over HTTP/1.1 the missing end says «broken». To a browser of
 *  HTTP/1.0 (a front that asks the hub so among them) an answer with neither a length nor chunks ends where its connection does: an
 *  ordinary close would hand a page or a download that broke in the middle on as a WHOLE one, so there the connection is RESET. Two are closed
 *  without a reset: one over TLS, where Node has none (it closes without TLS's own last word: its reader can tell, if it looks), and one whose own
 *  end is on its way out already (its browser ended its side): asked for a reset then, Node neither resets nor closes it */
function cutOff(res) {
  const s = res.socket;
  try { if (res.req.httpVersionMinor === 0 && s && !(s.writableEnded && !s.writableLength)) { s.resetAndDestroy(); return; } } catch { /* TLS */ }
  try { res.destroy(); } catch { /* gone */ }
}
/** the plain reply: its status, its words and the error's CODE when it is one (capitals, digits, «_») — nothing else of the error */
/** r12346 S6: a hub whose own road reaches the web through its ENVIRONMENT's proxy (Node's proxyEnv on the global agent) — the sealed
 *  road never uses it (it would resolve the target past the connection's judge): a sealed page's network failure says so */
const ENV_PROXY_WORDS = Object.freeze({ en: 'VibeSpace reaches the web through a proxy of its environment; sealed pages do not use it.', zh: 'VibeSpace 经其环境中的代理访问网络；密封页面不使用该代理。', ja: 'VibeSpace は環境のプロキシ経由でウェブに接続しています。封じたページはそれを使いません。' });
const envProxyOn = () => !!((http.globalAgent.options || {}).proxyEnv || (https.globalAgent.options || {}).proxyEnv);
function failureReply(res, err, lang = 'en', say = null, note = '') {
  if (say) { try { say(err); } catch { /* the reply first */ } }
  if (res.headersSent) return void cutOff(res);
  const k = FAILURE_KINDS[failureKind(err)], code = err && /^[A-Z][A-Z0-9_]{1,31}$/.test(String(err.code || '')) ? String(err.code) : '';
  const body = `${k.words[lang] || k.words.en}${code ? ` (${code})` : ''}${note ? ` ${note}` : ''}\n`;
  try { res.writeHead(k.status, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); } catch { cutOff(res); }
}

/** A SITE NEVER ENDS THE HUB, AND NEVER LEAVES A BROWSER WAITING WITHOUT AN END (row B-9d93, 主开发 r15093 / r15108). The package runs its
 *  answer steps in the turn of the site's answer with nothing around them (lib/proxy.js), and joins their streams by bare pipes, which
 *  hand no error on. So three kinds of fault reached server.js's uncaughtException, which ends the hub and locks its vault: a stream's
 *  error nobody heard (a body that says gzip and is not, or is cut), a step that THREW (a cookie whose Expires is no date, a Location Node
 *  cannot read), and a throw INSIDE a stream (a link of the page Node cannot read). EVERY INSTANCE OF THE PACKAGE IS MADE BY `answered`,
 *  the hub's own (server.js) and this file's three; no file of the package changes. What it stands on: the package reads its two lists
 *  of steps anew at each request and each answer, so one step put in the answer list runs the package's own steps itself (siteAnswer) and
 *  writes the browser's answer in the package's place. Each instance has a list of its own (the configuration is copied here: one handed
 *  to two instances never puts one's step in the other's list), and nothing is asked twice: a browser's second ask is a new ask. */
const ANSWER_BOUND_MS = 30000;   // from an answer's BREAK to its connection's end, whatever the browser reads — never a bound on an answer that goes well (an event stream, a long download)
/** the closed words of the journal: the body not what its coding says · its coding ends early · the site's connection ended inside its
 *  answer · a step that threw (its class and frames beside it, as every failure with no code: a step of the hub's own may be the one) · a status, a header or a cookie line that cannot be written · a broken answer the browser did not take in time */
const ANSWER_FAULTS = Object.freeze(['unzip', 'short', 'aborted', 'step', 'head', 'late']);
const STEP_MET = 'in a step of a site\'s answer';
/** one journal line a word and window, with the count since the last — never an address, a cookie's name or an error's own message */
function faultSayer({ log = console, now = Date.now, windowMs = FAILURE_SAY_WINDOW_MS } = {}) {
  const said = new Map();   // word → { at, more }
  return function sayFault(word) {
    const w = ANSWER_FAULTS.includes(word) ? word : 'step', t = now(), s = said.get(w);
    if (s && t - s.at < windowMs) { s.more++; return; }
    said.set(w, { at: t, more: 0 });
    try { (log.warn || log.log).call(log, `[proxy] a fault in a site's answer: ${w}${s && s.more ? ` (${s.more} more since the last such line)` : ''}`); } catch { /* none */ }
  };
}
/** the word of a stream's own error, by its code */
const faultOf = (err) => { const c = String((err && err.code) || ''); return c === 'Z_BUF_ERROR' ? 'short' : c.startsWith('Z_') ? 'unzip' : 'step'; };
/** can this status and these headers be written? Node throws at one it refuses (a site's status 042), and by then the hub's compressor has begun on the answer: asked first */
function headFits(status, headers) {
  if (!(Number.isInteger(status) && status >= 100 && status <= 999)) return false;
  try { for (const [k, v] of Object.entries(headers || {})) { http.validateHeaderName(k); for (const x of Array.isArray(v) ? v : [v]) http.validateHeaderValue(k, x); } return true; } catch { return false; }
}
/** the head as it is written, three things of another party's put right, in an answer handed back and in a request passed on alike. (a) THE NAME OF A DOWNLOAD FIRST: Node writes a Content-Disposition that comes
 *  after a Content-Length by another road (read as UTF-8, then cut to one byte a letter), on which bytes that pass every check become a line's
 *  end, so a site could write header lines of its own into the hub's answer (a Set-Cookie on the hub's address among them); before the length
 *  the site's bytes go out as they came. A page's fetch may write that header too, and the lines were then the page's own in the hub's request:
 *  a whole second request among them. (b) A TRANSFER CODING THAT IS NOT «chunked» frames nothing: the browser would wait for an end that is
 *  never said, so it is dropped and Node frames the answer itself. (c) TRAILERS are never handed on: the promise of them is dropped (Node
 *  throws at one on an answer of a stated length). The two other doors that write another's head read it here too, both ways: a mounted service's
 *  (path-mounts.js) and the hub's forwarder's (egress-proxy.js). (Node's reader refuses a request whose transfer coding is not «chunked», so no
 *  request loses its framing here) */
function headOf(from) {
  const h = 'content-disposition' in from ? { 'content-disposition': from['content-disposition'], ...from } : { ...from };
  if (h['transfer-encoding'] !== undefined && !/(?:^|\W)chunked(?:$|\W)/i.test(String(h['transfer-encoding']))) delete h['transfer-encoding'];
  delete h.trailer;
  return h;
}
/** Node says ONCE a process that an address's port is no number, with the WHOLE address in its line (its older parser, by which the package
 *  reads a site's links and its Location): said here to nobody, before a site's address can be in it */
{ const emit = process.emitWarning; process.emitWarning = () => { }; try { URLL.parse('http://a:b/'); } catch { /* none */ } finally { process.emitWarning = emit; } }
/** the end of an answer that broke after its head went out: all the browser was given is sent, then its connection closes WITHOUT the
 *  answer's own end (no closing chunk, a length not reached), which a browser reads as broken; a browser of HTTP/1.0 is given neither: cutOff,
 *  after the last piece is out. The hub's compressor (server.js
 *  mounts it before these doors) holds back what it has not pressed yet, so it is emptied first; it is found by the one public thing that
 *  names it: asked for the drain of an answer it presses, it answers itself and not the answer. The wait of one turn: Node keeps a turn's
 *  last chunk in the answer until the turn ends */
function endBroken(res) {
  const close = () => setImmediate(() => {
    const s = res.socket; if (!s || typeof s.destroySoon !== 'function') return cutOff(res);
    if (res.req.httpVersionMinor === 0) return s.write('', () => cutOff(res));   // after the last piece is out
    return s.destroySoon();
  });
  const press = res.on('drain', () => { /* only to ask who answers */ });
  if (!press || press === res || typeof press.flush !== 'function') return close();
  const emptied = () => (press.readableLength ? press.once('data', emptied) : close());
  return press.flush(emptied);
}
/** ONE ANSWER OF A SITE, from its head to its end (or its break). The steps run here, each stream they make is heard from its birth, and
 *  what comes out of the last one is written to the browser piece by piece as it comes: nothing is gathered.
 *  A FAULT: the site's answer is ended, what was already read runs out through the steps after the fault, then the browser's answer ends
 *  as broken; where nothing of it had gone out, the browser gets the hub's own plain reply (502) in its place. */
function siteAnswer(data, { res, steps, fitting, lang, say, tell, boundMs }) {
  const site = data.remoteResponse, onto = new Map(), heard = new Set(), spent = new Set();   // onto: a stream → { next, piped }, where its bytes go
  let last = null, broken = false, started = false, done = false, timer = null;
  const plain = () => { done = true; failureReply(res, Object.assign(new Error('a site\'s answer could not be read'), { code: 'EANSWER' }), lang()); };
  const told = (to, ...words) => { try { to(...words); } catch { /* the answer first */ } };
  const fault = (word, err) => {
    if (broken) return;
    broken = true; told(say, word); if (word === 'step') told(tell, err, STEP_MET);
    timer = setTimeout(() => { told(say, 'late'); cutOff(res); }, boundMs); if (timer.unref) timer.unref();
    if (!site.complete && !site.destroyed) site.destroy();
  };
  const refuse = (word, err) => { fault(word, err); if (!done) plain(); };
  const start = () => { if (!started) { started = true; res.writeHead(site.statusCode, data.headers); } };
  const finish = () => {
    if (done) return;
    if (broken && !started) return plain();
    done = true; start();
    if (broken) endBroken(res); else res.end();
  };
  const held = (fn) => (...a) => { try { return fn(...a); } catch (err) { done = true; refuse('step', err); cutOff(res); return undefined; } };   // nothing here is thrown into Node's own loop; `done` first: no plain reply, the answer ends broken
  const failed = held((s, err) => {   // a stream's error, heard once a stream
    if (done || spent.has(s)) return;
    spent.add(s); fault(s === site ? 'aborted' : faultOf(err), err);
    const to = onto.get(s), left = [];
    if (!to || to.piped) for (let c = s.read(); c !== null; c = s.read()) left.push(c);   // what it had read and not handed on yet (a site's answer the unzip step has not opened yet hands on nothing: its bytes are still packed)
    if (!to) { for (const c of left) { start(); res.write(c); } return finish(); }
    if (to.next.destroyed) return;   // that one failed too: its own error carries on from there
    for (const c of left) to.next.write(c);
    to.next.end();
  });
  /** a stream HEARD FROM ITS BIRTH: its error, a throw inside its own work (made its error), and every stream it is piped to, whoever pipes it and whenever */
  const hear = (s) => {
    if (heard.has(s)) return;
    heard.add(s); s.on('error', (err) => failed(s, err));
    const join = s.pipe;
    s.pipe = function heardPipe(next, opts) { onto.set(s, { next, piped: true }); hear(next); return join.call(s, next, opts); };
    for (const k of ['_transform', '_flush']) {
      const work = s[k]; if (typeof work !== 'function') continue;
      s[k] = function heldWork(...a) { try { return work.apply(this, a); } catch (err) { return this.destroy(err instanceof Error ? err : new Error('a step threw')); } };
    }
  };
  const api = {
    /** the request to the site failed after its answer began: the answer is cut there (a whole one stays whole) */
    siteFailed(err) { if (!site.complete && !site.destroyed) site.destroy(err || new Error('the site\'s connection ended')); },
    /** the browser's answer is over, or the browser left: every stream of it ends, and the site's own request with it — but an answer that is already whole is let run out, so its connection is kept as before */
    release() { done = true; clearTimeout(timer); for (const s of heard) { if (s.destroyed) continue; if (s === site && site.complete) { s.unpipe(); s.resume(); } else s.destroy(); } },
  };
  try {
    hear(site);
    delete data.headers.cookie;   // a word of requests, nothing to a browser: where no Set-Cookie stands beside it the package's cookie reader prints a line at every such answer
    const lines = data.headers['set-cookie'];
    if (Array.isArray(lines)) {   // a cookie line the package cannot write is dropped alone, and the page served
      const kept = lines.filter(fitting);
      if (kept.length < lines.length) { told(say, 'head'); if (kept.length) data.headers['set-cookie'] = kept; else delete data.headers['set-cookie']; }
    }
    for (const step of steps) {
      const was = data.stream; step(data);
      if (res.headersSent) { done = true; return api; }   // a step that answered the browser itself
      if (data.stream !== was) { hear(data.stream); if (!onto.has(was)) onto.set(was, { next: data.stream, piped: false }); }   // not joined yet: the unzip step's stand-in waits for the site's first bytes
    }
    data.headers = headOf(data.headers);
  } catch (err) { refuse('step', err); return api; }
  if (!headFits(site.statusCode, data.headers)) { refuse('head'); return api; }
  last = data.stream;
  res.on('drain', () => { if (!last.destroyed) last.resume(); });
  last.on('data', held((c) => { if (done) return; start(); if (res.write(c) === false) last.pause(); }));
  last.once('end', held(finish));
  return api;
}
const ANSWERED = Object.freeze({ headersSent: true });   // what the package finds in the place of the browser's answer once siteAnswer writes it: nothing is left for it to do
/** AN INSTANCE OF THE PACKAGE whose answers are written by siteAnswer → the package's own middleware form, its socket road (both socket doors catch what that throws).
 *  `reached(connection, body)` = told of each one a site is asked on, `body` = an upload goes over it: a port forward's listener cannot hear that one is closed (src/port-forward.js followCaller) */
function answered(Unblocker, config, { langOf = () => 'en', log = console, now = Date.now, say = faultSayer({ log, now }), tell = failureSayer({ log, now }), boundMs = ANSWER_BOUND_MS, socketMs = SOCKET_ANSWER_MS, reached = null } = {}) {
  const own = { ...config }, asks = new WeakMap();   // the browser's answer, or its socket → its ask
  const inst = new Unblocker(own), steps = require('./proxy-text.js').quickSteps(own.responseMiddleware || [], own);   // the package's three text steps: the hub's own (row B-9d93)
  const cookies = Unblocker.cookies({ prefix: own.prefix, processContentTypes: [] }).handleResponse;   // the package's own cookie step, on one line alone
  own.requestMiddleware = [function known(data) { const ask = asks.get(data.clientResponse || data.clientSocket); if (ask) ask.data = data; data.headers = headOf(data.headers); }, ...(own.requestMiddleware || [])];   // a page's lines, put right as a site's are, before any step of the door reads them
  own.responseMiddleware = [function everyStep(data) {
    const res = data.clientResponse, ask = asks.get(res);
    if (ask.gone) { data.clientResponse = ANSWERED; return data.remoteResponse.destroy(); }   // the browser left while the site was answering
    const fitting = (line) => { try { cookies({ url: data.url, clientRequest: data.clientRequest, contentType: '', headers: { 'set-cookie': [line] } }); return true; } catch { return false; } };
    ask.answer = siteAnswer(data, { res, steps, fitting, lang: () => langOf(data.clientRequest.headers['accept-language']), say, tell, boundMs });
    data.clientResponse = ANSWERED;   // only now: a step may answer the browser itself, by the answer it finds here
    return undefined;
  }];
  /** THE BROWSER LEFT and no answer has begun: the site's request ends. On the own road (`reached`) a connection still being made is let stand first, a
   *  second at the most: one dropped before it stood has no address to say, and a forward's listener meets it all the same, as one that only ended its
   *  side. Whom it asks is not known here, so a try at a machine of the network that no forward serves may stand that second longer too. What a
   *  plain request had to say goes out then, as it would have a moment later. (The bound is asked behind a turn of the loop: after a hold of the hub its
   *  clock is over before the connection is heard) */
  const cutAsk = (asked) => {
    const s = asked.socket;
    if (!reached || !s || !s.connecting) return asked.destroy();
    const go = () => asked.destroy(), t = setTimeout(() => setImmediate(go), CUT_WAIT_MS);
    asked.once('close', () => clearTimeout(t)); return s.once('connect', go);
  };
  const proxied = function proxied(req, res, next) {
    if (res.destroyed && String(req.url || '').startsWith(own.prefix)) return undefined;   // the browser left before the door asked (its name was being looked up); any other ask is the package's to hand on: the hub's own instance stands before every later route
    const ask = { data: null, answer: null, gone: false, failed: false }, body = Number(req.headers['content-length']) > 0 || req.headers['transfer-encoding'] !== undefined;
    asks.set(res, ask);
    res.once('close', () => {   // the browser's answer is over, or the browser left: before the site's answer, its request ends here (nobody else ended it)
      ask.gone = true;
      if (ask.answer) ask.answer.release();
      const asked = ask.data && ask.data.remoteRequest, line = req.socket;
      if (!asked || asked.destroyed || (ask.answer && asked.writableFinished)) return;
      const end = () => cutAsk(asked);
      if (!ask.answer || !line || line.destroyed) return end();
      line.once('close', end); asked.once('close', () => line.removeListener('close', end));   // answered whole before the browser's upload was over: the upload runs on, and a browser that leaves inside it ends the site's request (Node says nothing more to an ask whose answer is over)
    });
    const failure = (...a) => { if (ask.answer) return ask.answer.siteFailed(a[0]); if (ask.gone || ask.failed) return undefined; ask.failed = true; return next(...a); };   // said to the door once
    try { inst(req, res, failure); } catch (err) { return failure(err); }   // a throw while the request is made: the door's own reply (the own road's door is async: Express never sees its throw)
    const asked = ask.data && ask.data.remoteRequest;   // a connection that closes with neither an answer nor an error (a site that answers 101 to a request for no socket): Node says nothing of it, and the browser would wait without an end · what the browser still uploads is read to its end by nobody: left unread, it would stand on its connection
    if (asked && reached) asked.once('socket', (s) => reached(s, body));
    if (asked) asked.once('close', () => { req.unpipe(asked); req.resume(); if (!ask.answer) failure(Object.assign(new Error('the site closed with no answer'), { code: 'ECONNRESET' })); });
    return undefined;
  };
  /** THE SOCKET ROAD. The package leaves the browser's socket standing where the site answers its ask plainly, or not at all, and the hub's
   *  sockets are half open: each try of such a page would leave two connections for good (and by the WebSocket standard's rule a browser opens
   *  no second socket to an address while one is still connecting, the hub's own page's among them). Such an ask is over here as soon as the
   *  site said no (the browser is told its status) or failed, or after `socketMs` of nothing; a browser that leaves first ends the site's
   *  request. The same on both roads, the own one and the sealed one.
   *  AN OPEN ONE is two connections: where either is over (its end, its break, a revoked login), the other is ended and has `boundMs` for it. */
  const onUpgrade = function onUpgrade(req, socket, head) {
    const ask = { data: null };
    asks.set(socket, ask);
    try { inst.onUpgrade(req, socket, head); } catch (err) {   // the door's to answer; a request it had made already ends here, heard by nobody
      const made = ask.data && ask.data.remoteRequest;
      if (made) { made.removeAllListeners('error'); made.on('error', () => { }); made.destroy(); }
      throw err;
    }
    const asked = ask.data && ask.data.remoteRequest;
    if (!asked) return overAfter(socket, boundMs);   // an address that names no site: the package has answered
    if (reached) asked.once('socket', (s) => reached(s, false));
    asked.once('upgrade', (site, line) => {
      let late = null, open = 2;
      const other = () => { if (late) return; late = setTimeout(() => { socket.destroy(); line.destroy(); }, boundMs); if (late.unref) late.unref(); };
      for (const s of [socket, line]) s.once('end', other).once('close', () => { if (--open) other(); else clearTimeout(late); });
      socket.once('close', () => line.end());   // the package's pipe ends the site's side at the browser's end alone, never where its socket was destroyed
    });
    let over = false;
    const first = () => { if (over) return false; over = true; clearTimeout(bound); for (const e of ['end', 'close']) socket.removeListener(e, left); return true; };
    const left = () => { if (first()) { cutAsk(asked); socket.destroy(); } };
    const failed = (err) => { if (first()) { asked.destroy(); endSocketPlainly(socket, err, tell, boundMs); } };
    const unanswered = () => failed(Object.assign(new Error('no handshake'), { code: 'ECONNRESET' }));
    const bound = setTimeout(unanswered, socketMs); if (bound.unref) bound.unref();
    for (const e of ['end', 'close']) socket.once(e, left);
    asked.removeAllListeners('error');   // the package's own prints the error whole, the site's address with it, at every try
    asked.on('error', failed).once('close', unanswered);
    asked.once('response', (site) => { if (first()) { site.destroy(); endSocketWith(socket, site.statusCode >= 200 && site.statusCode < 600 ? site.statusCode : 502, boundMs); } });
    asked.once('upgrade', first);
  };
  return Object.assign(proxied, { onUpgrade });
}

const OWN_MEMO_MS = 30000;   // a host's own/public verdict on the cookie road, kept this long
const PUBLIC_WORDS = Object.freeze({
  en: { says: 'This page is another site\'s. VibeSpace opens other sites sealed now, from its own Web view — this page of VibeSpace is older than the update.', press: 'Reload VibeSpace' },
  zh: { says: '此页面属于其他网站。VibeSpace 现在从自己的网页视图以密封方式打开其他网站——当前这个 VibeSpace 页面比更新旧。', press: '重新载入 VibeSpace' },
  ja: { says: 'このページは他のサイトのものです。VibeSpace は他のサイトを自身のウェブビューから封じた形で開くようになりました——この VibeSpace のページは更新より古いものです。', press: 'VibeSpace を再読み込み' },
});
/** r12151 step two (主开发 r12263), THE LAW: ON THE SEALED ROAD A REQUEST HEADER REACHES THE SITE ONLY WHERE THE BROWSER OR THE PAGE
 *  COULD HAVE SET IT — nothing a proxy in front of the hub added goes on, whatever its make.
 *  (1) THE BROWSER's OWN NAMES, a closed list (and the fetch marks' and client hints' families, which no page may set); the road's own
 *      (Host the package's, the Referer the door's allow-list, the Origin the request step's, the cookie and the authorizations dropped)
 *      are listed so that none is ever learned.
 *  (2) WHERE NO PAGE CAN SET A HEADER — a navigation or a tag's load (a fetch mark Sec-Fetch-Dest other than «empty»), the browser's own
 *      preflight (OPTIONS with Access-Control-Request-Method) and a socket's handshake — a name that is not the browser's own was ADDED IN
 *      FRONT: the hub LEARNS it and never passes it on this road, named by a preflight or allowed by a site or not. r12842: A NAME SEEN
 *      WHERE NO PAGE CAN SET ONE NEVER PASSES AGAIN WHILE THIS HUB RUNS — no ageing (an ageing let a page that waited out its bound with
 *      unsigned preflights alone make a front's header its own). ITS COST: a name a front or an extension once added stays dropped on
 *      this road until the hub starts again. r12880 M2: A REQUEST A PAGE'S SCRIPT CAN SHAPE NEVER TEACHES — where a request carries no
 *      fetch mark (see (3)), ONLY THE PASS'S FIRST REQUEST teaches as a load: by construction the frame's own navigation (the hub's own
 *      page mints the pass and sets the frame's address to it; no script of that page exists yet); every later load known only by its
 *      Accept teaches nothing and passes nothing. A marked load, a preflight and a socket teach every name each carries. A pass does not
 *      outlive a hub start (the passes live in this create; a request with a pass the hub does not know is answered as gone before the
 *      law runs, on both doors).
 *      r12542 F1: EVERY name a learning request carries is learned BY THAT REQUEST (a front's names all at its first navigation); the kept
 *      set (LEARNED_MAX) drops older names first, never one the request in hand carried (no page can push a name out: no page teaches); a
 *      request that ALONE carries more than the kept
 *      set holds is refused by name (431, LAW_REFUSED_WORDS), the package never handed it.
 *      A sealed page's document passes the hub before any of its scripts can fetch, so the name is learned before it can be asked for.
 *  (3) A SCRIPT's OWN FETCH (Sec-Fetch-Dest «empty») AND A REQUEST WITH NO FETCH MARK (r12535 A1: a hub reached over plain http gets
 *      none; r12786 B4: one that asks for a document, Accept text/html, is a navigation's — a load, as in (2); a script's fetch over
 *      plain http that asks for text/html is judged so too: it passes nothing, and teaches nothing unless it is the pass's first request, r12880 M2): a header beyond the browser's own passes WHERE THE
 *      BROWSER MAY SEND IT WITHOUT A NEW PREFLIGHT (r12535 M1) — the pass keeps ONE MEMORY AN ADDRESS, holding the methods and names the
 *      page's preflight ASKED and those the SITE's answer ALLOWED (the star too). r12786 B1: an ask joins it only WITH THE SITE's ANSWER
 *      TO IT (a page's ask alone writes and renews nothing); each name, method and star is kept PREFLIGHT_MS from the answer that named
 *      it, on a clock that cannot jump; each list holds LAW_NAMES_MAX, the oldest dropped first — a constant no page moves. A request
 *      inside it (a safelisted method, or one asked or allowed) passes a name asked or allowed that the hub never learned; any other is
 *      dropped THERE and never learned. r12786 B2: A PAGE's OWN HEADER IS ONE A SCRIPT CAN SET — a name of the families a script never
 *      sets (SCRIPT_NEVER: the sec- and proxy- prefixes) never passes by the memory, whatever a site's star says.
 *  (4) The site's preflight answer reaches the page (Access-Control-Allow-Headers / -Methods / -Expose-Headers, and -Max-Age CAPPED at
 *      PREFLIGHT_MS, so the browser asks again before the hub forgets): PASSED_HEADERS.
 *  WHAT IT CANNOT COVER: a proxy that adds a header only on SOME requests (only on a script's fetch, a method, a path) is never seen where
 *  it can be learned — the first fence (IDENTITY_*) stays for the families it knows. r12880 M2's cost: over plain http a front's name
 *  that first appears AFTER a pass's first request is learned only at a preflight, a socket or the next pass's first request; until then
 *  a page that asks for that very name could pass it (over https the marked loads still teach it at once). */
const BROWSER_HEADERS = Object.freeze(new Set([
  'accept', 'accept-language', 'accept-encoding', 'user-agent', 'upgrade-insecure-requests', 'dnt', 'priority', 'range',
  'if-none-match', 'if-modified-since', 'if-match', 'if-unmodified-since', 'if-range', 'cache-control', 'pragma',
  'content-type', 'content-length', 'content-language', 'save-data', 'purpose', 'service-worker', 'service-worker-navigation-preload',
  'last-event-id', 'dpr', 'viewport-width', 'width', 'device-memory', 'downlink', 'ect', 'rtt',   // r12269: an event stream's resume, the older client hints a site may opt into (r12535 M2: Alt-Used OFF — on the sealed road it can only name the hub)
  'upgrade', 'connection', 'keep-alive', 'te', 'transfer-encoding', 'expect',
  'access-control-request-method', 'access-control-request-headers', 'access-control-request-private-network',
  'host', 'referer', 'origin', 'cookie', 'authorization', 'proxy-authorization',
]));
const BROWSER_PREFIXES = Object.freeze(['sec-fetch-', 'sec-ch-', 'sec-websocket-', 'sec-gpc', 'sec-purpose']);
const browserOwn = (n) => BROWSER_HEADERS.has(n) || BROWSER_PREFIXES.some((p) => n.startsWith(p));
const PREFLIGHT_MS = 60000;   // a preflight's memory is kept this long from the site's answer (r12535 A2: on a clock that cannot jump)
const PREFLIGHT_KEEP_MAX = 1024;   // r12535 A2: a pass's memory is bounded by AGE; this is only the ceiling of addresses one pass holds at once
const SAFE_METHODS = Object.freeze(new Set(['GET', 'HEAD', 'POST']));   // what a browser sends with no preflight for its method
/** r12542 F1: a request that alone carries more names beyond the browser's own than the kept set holds — refused by name */
const LAW_REFUSED_WORDS = Object.freeze({ en: 'This request carries more header names than VibeSpace\'s sealed road can keep apart; it was not sent to the site.', zh: '此请求携带的请求头名称多于 VibeSpace 密封通路能区分保存的数量；它没有被发送到该网站。', ja: 'このリクエストには VibeSpace の封じた経路が区別して保持できる数を超えるヘッダー名が含まれているため、サイトには送られませんでした。' });
/** r12535 M1 / r12542 F2: the package's own address of a request (lib/unblocker.js initData: getRealUrl, then url.format of url.parse) —
 *  the law's memory key; the empty word where it cannot be read (no memory then: nothing recorded, nothing covered) */
function lawKey(u, prefix) { try { return URLL.format(URLL.parse(prefix ? require('unblocker/lib/get-real-url.js')({ prefix })(String(u)) : String(u))); } catch { return ''; } }
/** r12535 M2: what the hub's own name can stand in on the sealed road beside the cookie and the authorizations: deleted there and on the
 *  sub-resource instance (an alternative service's authority is the hub's: the only one a browser used to reach it) */
const HUB_NAMED = Object.freeze(['alt-used']);
/** a list header's names, lower-cased; «*» kept as the star */
const namesOf = (v) => new Set(String(v == null ? '' : v).toLowerCase().split(',').map((x) => x.trim()).filter(Boolean));
const PREFLIGHT_CAP_S = PREFLIGHT_MS / 1000 - 10;   // r12269: the max-age passed back, BELOW the hub's memory (the browser's cache starts at the answer's arrival, after the hub's record): it asks again before the hub forgets
const LEARNED_MAX = 256;
/** r12882 s1: the ONE journal line of a hub's run when the sealed road drops a learned name a page asked for and its site allowed — by
 *  its code, never the name (a front's word stays off the journal, as the failure sayer keeps a site's words off) */
const LEARNED_DROP_LINE = '[proxy] sealed-learned-drop: the sealed road dropped a header a page asked for and its site allowed, because that name was seen where no page can set one (added in front); such a name stays dropped on this road until VibeSpace starts again (said once a run)';
const LAW_NAMES_MAX = 64;   // r12786 B1: the names (and the methods) one memory entry holds, each list: a constant no page moves, the oldest dropped first
const SCRIPT_NEVER = Object.freeze(['sec-', 'proxy-']);   // r12786 B2: the families of names a script can never set (the Fetch standard's forbidden prefixes): never passed by the memory
/** which kind of request this is, by the browser's own marks: «preflight», «load» (a navigation or a tag's), «fetch» (a script's), «unmarked» */
function requestKind(req) {
  const h = req.headers || {};
  if (String(req.method || '').toUpperCase() === 'OPTIONS' && h['access-control-request-method'] != null) return 'preflight';
  const d = h['sec-fetch-dest'];
  if (d == null) return /text\/html/i.test(String(h.accept || '')) ? 'load' : 'unmarked';   // r12786 B4: an unmarked request that asks for a document is a navigation's: a load
  return String(d).toLowerCase() === 'empty' ? 'fetch' : 'load';
}
/** r12270 M2 (1): A PUBLIC DOCUMENT NEVER RIDES THE SIGN-IN ROAD, refused WITH TRUE WORDS, chosen by the browser's own mark AND the
 *  Referer (r12285: a link on ANOTHER site carries that site's Referer): with Sec-Fetch-Site same-origin and a Referer under /proxy/ it
 *  was asked from a page of one of the person's own machines, and says so; with that mark and a Referer elsewhere on the hub, an older
 *  page of VibeSpace framed it (PUBLIC_WORDS, the only case they are true of); everything else gets the plain words. The press opens
 *  the site in a tab of its own (never through the hub). */
const ROAD_WORDS = Object.freeze({
  ownPage: {
    en: { says: 'This address is another site\'s. From a page of one of your own machines it does not open here: enter it in the Web view\'s address bar to open it sealed, or open it in a tab of its own.', press: 'Open in a new tab' },
    zh: { says: '此地址属于其他网站。从你自己机器上的页面点开时，它不会在这里打开：在网页视图的地址栏输入它即可以密封方式打开，或在单独的标签页中打开。', press: '在新标签页中打开' },
    ja: { says: 'このアドレスは他のサイトのものです。自分のマシンのページからはここでは開きません。ウェブビューのアドレスバーに入力すると封じた形で開けます。または別のタブで開いてください。', press: '新しいタブで開く' },
  },
  plain: {
    en: { says: 'This address is another site\'s: it does not open on this road. Enter it in the Web view\'s address bar to open it sealed, or open it in a tab of its own.', press: 'Open in a new tab' },
    zh: { says: '此地址属于其他网站：它不会在这条通路上打开。在网页视图的地址栏输入它即可以密封方式打开，或在单独的标签页中打开。', press: '在新标签页中打开' },
    ja: { says: 'このアドレスは他のサイトのものです。この経路では開きません。ウェブビューのアドレスバーに入力すると封じた形で開けます。または別のタブで開いてください。', press: '新しいタブで開く' },
  },
});
/** r12270 M2 (2), r12272: the kinds of a PUBLIC SUB-RESOURCE of an own page served on the sign-in road (each only with the browser's own
 *  same-origin mark): never a document, never a worker (a worker runs as the hub's own origin), never a request with only SOME fetch marks
 *  (one with none at all goes by THE NO-MARK RULE below),
 *  never a navigation's mode, never a prefetch or a prerender (Sec-Purpose / Purpose: the browser keeps such an answer to SHOW it) */
const SUBRESOURCE_DESTS = Object.freeze(new Set(['script', 'style', 'font', 'image', 'audio', 'video', 'track', 'manifest', 'empty']));
const ownPageSubresource = (req) => { const h = req.headers || {}; return String(h['sec-fetch-site'] || '') === 'same-origin' && SUBRESOURCE_DESTS.has(String(h['sec-fetch-dest'] || '')) && String(h['sec-fetch-mode'] || '') !== 'navigate' && h['sec-purpose'] == null && h.purpose == null; };
/** B-9d93 THE NO-MARK RULE (主开发 r13083 / r13088): a browser sends NO fetch mark to a hub that is not a secure context (plain http at
 *  a non-loopback address), so there the marked road above served an own page none of its public sub-resources. A request with NO mark
 *  at all (no Sec-Fetch-Site, -Mode or -Dest) is served as a public sub-resource, by the same kind of second instance, only when it
 *  carries none of the words a browser writes into a navigation: no document in its Accept (a navigation's, a frame's and a form's name
 *  text/html, and no page can change it), no Upgrade-Insecure-Requests, no Sec-Purpose or Purpose (a prefetch or a prerender, kept to
 *  be SHOWN), no Service-Worker. Any method, as on the marked road: a script's POST is never rendered, and a form's POST navigation
 *  names text/html. The Accept proves «a navigation» only, never «safe» (a script writes any Accept), so every such answer leaves with
 *  nosniff and a BARE CSP sandbox (NO_MARK_SEAL, over whatever the site said): a public answer that some road no word catches renders
 *  as a document after all runs in an opaque origin with no script. A request with only SOME marks keeps the marked road's rule. */
const DOCUMENT_ACCEPT = /text\/html|application\/xhtml\+xml/i;
const NO_MARK_SEAL = 'sandbox';
const noMarkSubresource = (req) => { const h = req.headers || {}; return h['sec-fetch-site'] == null && h['sec-fetch-mode'] == null && h['sec-fetch-dest'] == null && !DOCUMENT_ACCEPT.test(String(h.accept || '')) && h['upgrade-insecure-requests'] == null && h['sec-purpose'] == null && h.purpose == null && h['service-worker'] == null; };
/** the second instance's request step: none of the hub's sign-in, none of the person's (no cookie, no authorization, no Referer —
 *  the own page's address stays home — the Origin the target's own), and the fences of the sealed road */
function subresourceRequest(data) {
  const h = data.headers || {};
  delete h.cookie; delete h.authorization; delete h['proxy-authorization']; delete h.referer; for (const n of HUB_NAMED) delete h[n];   // r12535 M2
  try { if (h.origin != null) h.origin = new URL(data.url).origin; } catch { delete h.origin; }
  for (const k of Object.keys(h)) { const l = k.toLowerCase(); if (l.startsWith('x-forwarded-') || FORWARD_HEADERS.includes(l) || IDENTITY_PREFIXES.some((p) => l.startsWith(p)) || IDENTITY_HEADERS.includes(l)) delete h[k]; }
}
/** its response step (r12272): a public site SETS NOTHING under the hub's address (the package would rewrite its Set-Cookie onto the
 *  hub's host, lib/cookies.js); the answer is served FROM THE HUB's ORIGIN, so only the named headers pass (PASSED_HEADERS, as the
 *  sealed road: an origin-acting header never acts on the hub's); a body is never run as a type it does not say; and it is never
 *  STORED (a stored answer can be shown again for a navigation to the same address — a public document unsealed) */
function subresourceResponse(data) {
  const h = data.headers || (data.headers = {});
  for (const name of Object.keys(h)) if (/^set-cookie2?$/i.test(name) || !Object.prototype.hasOwnProperty.call(PASSED_HEADERS, name.toLowerCase())) delete h[name];
  h['x-content-type-options'] = 'nosniff';
  h['cache-control'] = 'no-store';
}
/** THE NO-MARK RULE's response step: the marked road's, then the bare sandbox. The site's own policy never passes the marked road's
 *  step: the hub's own allowlist (PASSED_HEADERS) names no policy header, pinned in test-proxy-follows (15) (r13112 S3). This one is
 *  the last step before the length. */
function noMarkResponse(data) {
  subresourceResponse(data);
  data.headers['content-security-policy'] = NO_MARK_SEAL;
}
/** THE STORAGE IN MEMORY (row B-9d93 half one, the unit behind P1 — 主开发 r11771 C4 (ii), formed again r15039 / r15061). A sealed page's
 *  storage and cookie calls THROW (measured: test-proxy-seal-chrome ①) and a page's script often stops at the first one. A small script
 *  put FIRST in a sealed HTML document gives it a store IN MEMORY: localStorage and sessionStorage (the published pages' own prelude, ONE
 *  implementation — src/server/published-pages.js COMPAT_PRELUDE, its randomUUID belt with it) and document.cookie (its writes kept by
 *  name; a Max-Age of 0 or less, else a past expiry, removes one, read as a browser reads them: a word that is no date or no number says
 *  nothing). Each only where the browser's own throws; gone with the document; nothing of it reaches the hub or the site (the page's
 *  requests still carry no cookie); the indexed store is NOT covered (it still throws). A PAGE THAT RELOADS ITSELF until its store keeps
 *  a mark finds it empty each time and may reload while its view is open: accepted (r15061 (3)), as in a browser with storage blocked. */
const COOKIE_PRELUDE = "<script>(function(){var ok=false;try{document.cookie;ok=true}catch(e){}if(ok)return;var m=Object.create(null);try{Object.defineProperty(document,'cookie',{configurable:true,get:function(){return Object.keys(m).map(function(k){return k+'='+m[k]}).join('; ')},set:function(v){var p=String(v).split(';'),kv=p[0],i=kv.indexOf('=');if(i<1)return;var k=kv.slice(0,i).trim(),age=null,end=null;p.slice(1).forEach(function(a){var e=a.indexOf('='),n=a.slice(0,e<0?a.length:e).trim().toLowerCase(),w=e<0?'':a.slice(e+1).trim();if(n==='max-age'&&/^-?[0-9]+$/.test(w))age=Number(w);if(n==='expires'&&/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(w)){var t=Date.parse(w);if(!isNaN(t))end=t}});if(age!==null?age<=0:end!==null&&end<=Date.now())delete m[k];else m[k]=kv.slice(i+1).trim()}})}catch(e){}})();</script>";
const STORAGE_PRELUDE = () => require('./published-pages.js').COMPAT_PRELUDE + COOKIE_PRELUDE;
const STORAGE_HOLD_MAX = 16 * 1024;   // the most of an answer's start that is read, and held back, while the place is not yet known
/** the first tags that say «this is a document» where no doctype does; an answer that begins as anything else (JSON, words, a fragment) is left alone */
const DOCUMENT_TAGS = Object.freeze(new Set(['html', 'head', 'title', 'meta', 'base', 'link', 'style', 'script', 'noscript', 'body', 'frameset']));
/** WHERE A SCRIPT GOES FIRST IN AN HTML DOCUMENT, read from its start piece by piece in ONE linear walk (never a search over the whole
 *  text: a tag that never closes is read once, and past `max` it answers with what it knows). Only what may stand before a document's content is
 *  walked — a byte-order mark, white space, comments, the doctype, <html …>, <head …> — so a <head> inside a comment, a <header> and a
 *  later <head> are never taken, and what is held back shows nothing in any browser. Comments and tags end where a browser ends them
 *  (a comment at --> and at --!>; a > inside a value only where the value is quoted): read otherwise, the place could fall inside the
 *  page's own script. → undefined (more is needed) · the offset: after its <head …>, else its <html …>, else its doctype, else its very
 *  start (a first tag of DOCUMENT_TAGS) · -1 (not a document: left alone). One character a byte (latin1), so an offset is a byte's. */
const HTML_BOM = '\xEF\xBB\xBF', HTML_SPACE = ' \t\n\f\r';
const IN_NAME = 1, AFTER_NAME = 2, BEFORE_VALUE = 3, IN_VALUE = 4;   // where a tag's walk stands (0: before a name)
function documentStart(max = STORAGE_HOLD_MAX) {
  let text = '', i = 0, start = 0, begun = false, at = -1, seek = 0, quote = '', st = 0;
  const wait = () => (text.length >= max ? at : undefined);
  return function read(more) {
    text += more;
    if (!begun) { if (text.length < 3 && HTML_BOM.startsWith(text)) return wait(); begun = true; if (text.startsWith(HTML_BOM)) i = start = 3; }
    for (;;) {
      while (i < text.length && HTML_SPACE.includes(text[i])) i++;
      if (i >= text.length) return wait();
      if (text[i] !== '<') return at;   // words: the content begins here (or this was never a document)
      const word = text.slice(i, i + 16).toLowerCase();
      if (word.length < 16 && ('<!--'.startsWith(word) || '<!doctype'.startsWith(word) || /^<[a-z]*$/.test(word))) return wait();   // the word itself is cut
      if (word.startsWith('<!--')) {   // it ends at --> (<!--> and <!---> too) or at --!>, but never by its own opening (<!--!> goes on)
        const end = /--!?>/g; end.lastIndex = Math.max(seek, i + 2);
        let m = end.exec(text); if (m && m[0] === '--!>' && m.index < i + 4) m = end.exec(text);
        if (!m) { seek = Math.max(i + 2, text.length - 3); return wait(); }
        i = m.index + m[0].length; seek = 0; continue;
      }
      if (word[1] === '!' || word[1] === '?') {   // the doctype, or what a browser reads as a comment: each ends at its first >
        const e = text.indexOf('>', Math.max(seek, i)); if (e < 0) { seek = text.length; return wait(); }
        i = e + 1; seek = 0; if (word.startsWith('<!doctype')) at = i; continue;
      }
      const m = /^<([a-z]+)[ \t\n\f\r/>]/.exec(word), name = m ? m[1] : '';   // the six signs that end a tag's name in a browser, and no other (a vertical tab, a no-break space belong to the name)
      if (at < 0 && DOCUMENT_TAGS.has(name)) at = start;
      if (name !== 'html' && name !== 'head') return at;
      let j = Math.max(seek, i + 5);   // the tag's own end, as a browser's tokenizer walks its attributes
      for (; j < text.length; j++) {
        const c = text[j], space = HTML_SPACE.includes(c);
        if (quote) { if (c === quote) { quote = ''; st = 0; } continue; }
        if (c === '>') break;
        if (st === BEFORE_VALUE) { if (c === '"' || c === "'") quote = c; else if (!space) st = IN_VALUE; } else if (st === IN_VALUE) { if (space) st = 0; }
        else if (space) { if (st === IN_NAME) st = AFTER_NAME; } else if (c === '/') st = 0; else st = c === '=' && st ? BEFORE_VALUE : IN_NAME;
      }
      if (j >= text.length) { seek = j; return wait(); }
      i = at = j + 1; seek = 0; st = 0;
      if (name === 'head') return at;
    }
  };
}
/** is this request a browser's for a DOCUMENT it will show (a tab's, a frame's)? By its own mark where it sends one; over plain http to a
 *  non-loopback hub it sends none, and there an Accept naming text/html, application/xhtml+xml AND anything at all is what a browser
 *  writes for a navigation; the page libraries that fetch the next page by script name the first two alone, a plain fetch the last. (A page
 *  that writes the browser's own words by hand gets the script in that text.) An image or a script tag answered with HTML shows nothing of it */
const DOCUMENT_DESTS = Object.freeze(new Set(['document', 'iframe', 'frame', 'embed', 'object']));
function documentAsked(req) {
  const h = (req && req.headers) || {}, dest = h['sec-fetch-dest'], accept = String(h.accept || '');
  return dest != null ? DOCUMENT_DESTS.has(String(dest).toLowerCase()) : /text\/html/i.test(accept) && /application\/xhtml\+xml/i.test(accept) && /\*\/\*/.test(accept);
}
/** does the browser SAVE this answer instead of showing it? Any disposition type but «inline» (attachment, or a word no browser knows); a
 *  header that begins with a parameter names no type, and is shown */
function savedNotShown(disposition) { const type = String(disposition || '').split(';')[0].trim().toLowerCase(); return !!type && type !== 'inline' && !type.includes('='); }
/** the package's response step, the LAST on the sealed instance: the script ONCE into an answer that is a document — asked as one
 *  (documentAsked), said to be text/html (never XHTML: the script's text is not well-formed XML), shown and not saved (savedNotShown)
 *  and beginning as one (documentStart). To every other answer this step adds nothing: it goes on as the steps before it left it */
function storagePrelude(data) {
  if (String(data.contentType || '').toLowerCase() !== 'text/html' || !documentAsked(data.clientRequest) || savedNotShown((data.headers || {})['content-disposition'])) return;
  const read = documentStart(); let held = [], placed = false;
  data.stream = data.stream.pipe(new Transform({
    transform(chunk, enc, next) {
      if (placed) return next(null, chunk);
      held.push(chunk);
      const at = read(chunk.toString('latin1', 0, STORAGE_HOLD_MAX));   // a piece past the bound is read only up to it: the walk answers then
      if (at === undefined) return next();
      placed = true; const all = Buffer.concat(held); held = [];
      if (at < 0) return next(null, all);
      return next(null, Buffer.concat([all.subarray(0, at), Buffer.from(STORAGE_PRELUDE()), all.subarray(at)]));
    },
    flush(next) { if (!placed && held.length) this.push(Buffer.concat(held)); held = []; next(); },   // it ended inside its own start: nothing in it to run
  }));
}
/** the package's cookie-copy step (lib/cookies.js: a __proxy_cookies_to query) runs BEFORE the hub's request step and answers a redirect
 *  ITSELF, its Set-Cookie made from the request's cookie header: a road that sends no cookie on hands the package none */
const UNSENT = Object.freeze(['cookie', 'authorization', 'proxy-authorization']);
const handNoCookie = (req) => { if (req && req.headers) for (const k of UNSENT) delete req.headers[k]; };
const clientAddr = (req) => normIp(req && req.socket && req.socket.remoteAddress);
/** P1's follow (the readers' «not verified», read): the hub's slow-request record (server.js → the telemetry ledger) keeps a path's first
 *  three segments, and under /sealed/ the third is the PASS. The ledger's route of a path: a sealed one is «/sealed», never its pass */
const ledgerRouteOf = (p) => { const s = String(p || ''); return s.startsWith(PREFIX) ? PREFIX.slice(0, -1) : (s.split('/').slice(0, 4).join('/') || '/'); };
/** a socket door's failure (a throw of the package's onUpgrade): the plain reply's status by its kind (r12105's table; a throw with no
 *  code is 500) on the socket, no body; the failure's journal line by its sayer (r12108) */
function endSocketPlainly(socket, err, say, boundMs) {
  if (say) { try { say(err); } catch { /* the answer first */ } }
  endSocketWith(socket, FAILURE_KINDS[failureKind(err)].status, boundMs);
}
/** a socket whose answer is written: what the browser goes on writing is read to its end by nobody (left unread, its own end behind it is never
 *  heard, and the connection stands for good); a browser that never ends its side has `boundMs` */
function overAfter(socket, boundMs = ANSWER_BOUND_MS) {
  if (typeof socket.resume === 'function') socket.resume();
  if (typeof socket.once !== 'function' || socket.destroyed) return;
  const late = setTimeout(() => socket.destroy(), boundMs); if (late.unref) late.unref();
  socket.once('close', () => clearTimeout(late));
}
/** a socket's ask answered with a status and no body, its connection over */
function endSocketWith(socket, st, boundMs) {
  try { overAfter(socket, boundMs); socket.end(`HTTP/1.1 ${st} ${http.STATUS_CODES[st] || ''}\r\nContent-Length: 0\r\n\r\n`); } catch { try { socket.destroy(); } catch { /* gone */ } }
}
function create({ Unblocker = require('unblocker'), lookup = dns.lookup, dial = null, hubAddrs = ownAddresses, isTailnetName = () => false, now = Date.now, max = MAX_LIVE, langOf = () => 'en', log = console, lookupMs = LOOKUP_MS, socketAnswerMs = SOCKET_ANSWER_MS, envProxy = envProxyOn, mono = () => performance.now(), keyOf = lawKey } = {}) {
  /** r12346 S6: the clause a sealed page's NETWORK failure (a name, a site) adds where the hub's own road uses its environment's proxy */
  const proxyNote = (err, lang) => (envProxy() && ['unresolved', 'unanswered'].includes(failureKind(err)) ? ENV_PROXY_WORDS[lang] || ENV_PROXY_WORDS.en : '');
  const passes = new Map();   // pass → { view, keptAt, inst, addr }
  const sayFailure = failureSayer({ log, now });   // r12108: a failure with no code, one journal line per window
  const learnedNames = new Map();   // r12263: a header name seen where no page can set one → its last sighting (added in front): the order the cap drops by
  const learned = (n) => learnedNames.has(n);   // r12842: a name seen where no page can set one never passes again while this hub runs (no ageing; the cap kept)
  let saidLearnedDrop = false;   // r12882 s1: one flag, no set — the drop of a learned name is said once a hub run
  /** a memory entry inside its age, else null; the pass's memory swept of the old (bounded by AGE: r12535 A2) */
  const freshOf = (e, key) => { if (!key) return null; const r = e.law && e.law.get(key); return r && mono() - r.at <= PREFLIGHT_MS ? r : null; };   // r12542 F2: no key, no memory
  const sweepLaw = (e) => { if (!e.law) return; const t0 = mono(); for (const [k, r] of e.law) if (t0 - r.at > PREFLIGHT_MS) e.law.delete(k); while (e.law.size > PREFLIGHT_KEEP_MAX) { let old = null; for (const [k, r] of e.law) if (!old || r.at < e.law.get(old).at) old = k; e.law.delete(old); } };
  /** r12786 B1: each name, method and star of an entry keeps the time of the answer that named it; each list holds LAW_NAMES_MAX, the oldest dropped first */
  const freshIn = (m, x) => { const t = m.get(x); return t !== undefined && mono() - t <= PREFLIGHT_MS; };
  const keepIn = (m, xs, t) => { for (const x of xs) { m.delete(x); m.set(x, t); } while (m.size > LAW_NAMES_MAX) m.delete(m.keys().next().value); };
  /** THE PAGE's OWN NAMES at this address: asked or allowed (the star too) and fresh — never one of the families a script cannot set
   *  (r12786 B2). r12786 B5: an asked name counts even where the site's answer refused it — harmless: the browser's preflight then
   *  failed, so the browser sends no such request. covers reads it: it judges PASSING alone (r12880 M2: never what a load teaches) */
  const pageOwn = (r, n) => !!r && !SCRIPT_NEVER.some((p) => n.startsWith(p)) && (freshIn(r.asked, n) || freshIn(r.names, '*') || freshIn(r.names, n));
  /** WHAT THE BROWSER MAY SEND WITHOUT A NEW PREFLIGHT (r12535 M1): a method safelisted, asked or allowed; a name of the page's own */
  const covers = (r, method, n) => !!r && (SAFE_METHODS.has(method) || freshIn(r.methods, '*') || freshIn(r.methods, method)) && pageOwn(r, n);
  /** r12786 B1: an ask and the site's answer to it join the address's memory together, at the answer (a page's ask alone renews nothing) */
  const remember = (e, a, methods, names) => { e.law = e.law || new Map(); sweepLaw(e); const t = mono(), r = freshOf(e, a.key) || { at: 0, asked: new Map(), methods: new Map(), names: new Map() }; keepIn(r.asked, a.asked, t); keepIn(r.methods, [...methods, a.method], t); keepIn(r.names, names, t); r.at = t; e.law.set(a.key, r); sweepLaw(e); };
  const asks = new WeakMap();   // r12786 B1: a preflight's ask, held on its own request until the site's answer to it
  /** the site's answer to a preflight, read in the response step of the pass's own instance: the ask and what it ALLOWED join the memory */
  function lawAnswer(e, data) {
    const a = data.clientRequest && asks.get(data.clientRequest); if (!a) return;   // r12786 B1: only the answer to a preflight the law read (r12542 F2: an address unread asked nothing)
    asks.delete(data.clientRequest);
    const st = Number(data.remoteResponse && data.remoteResponse.statusCode); if (!(st >= 200 && st <= 299)) return;   // r12839 (a should): an answer that is not ok fails the preflight in the browser — nothing of it joins the memory
    const h = data.headers || {}, m = namesOf(h['access-control-allow-methods']), nm = namesOf(h['access-control-allow-headers']);
    remember(e, a, [...m].map((x) => x.toUpperCase()), nm);   // the browser's cache starts at the answer
  }
  /** THE LAW at the door (r12151 step two), on req.headers before the package reads them */
  /** → false where the request is REFUSED (r12542 F1: alone it carries more names than the kept set holds); the door answers it */
  function headerLaw(req, e, key, kind) {
    const h = req.headers || {};
    const first = !e.seen; e.seen = true;   // r12880 M2: the pass's FIRST request (by construction the frame's own navigation, before any script of that page) — one fact of the pass; r12912: spent HERE even where the law then refuses the request, and nothing after this line may move it
    if (kind === 'load' || kind === 'preflight' || kind === 'socket') {   // r12542 F1: EVERY name a learning request carries is learned BY IT
      const carried = [...new Set(Object.keys(h).map((k) => k.toLowerCase()).filter((n) => !browserOwn(n)))];
      if (carried.length > LEARNED_MAX) return false;
      const teach = kind === 'load' && h['sec-fetch-dest'] == null && !first ? [] : carried;   // r12880 M2: where no fetch mark stands, only the pass's first request teaches as a load; a later load known only by its Accept teaches nothing
      for (const n of teach) { learnedNames.delete(n); learnedNames.set(n, mono()); }   // seen again moves to the newest end (the cap drops the oldest first; r12842: never aged)
      if (learnedNames.size > LEARNED_MAX) { const inHand = new Set(carried); for (const n of [...learnedNames.keys()]) { if (learnedNames.size <= LEARNED_MAX) break; if (!inHand.has(n)) learnedNames.delete(n); } }   // older ones first, never one in hand
    }
    if (kind === 'preflight' && key) asks.set(req, { key, asked: namesOf(h['access-control-request-headers']), method: String(h['access-control-request-method']).toUpperCase() });   // r12535 M1: ONE MEMORY AN ADDRESS (r12542 F2: an address unread has none); r12786 B1: the ask waits on its own request for the site's answer
    const page = kind === 'fetch' || kind === 'unmarked';   // r12535 A1: a request with no fetch mark may be the page's own
    const r = page ? freshOf(e, key) : null, method = String(req.method || 'GET').toUpperCase();
    for (const k of Object.keys(h)) {
      const n = k.toLowerCase();
      if (browserOwn(n)) continue;
      const pass = page && !learned(n) && covers(r, method, n);   // the page's own, inside what the browser may send with no new preflight
      if (!pass) delete h[k];
      if (!pass && !saidLearnedDrop && page && learned(n) && covers(r, method, n) && (freshIn(r.asked, n) || freshIn(r.names, n))) { saidLearnedDrop = true; try { (log.warn || log.log).call(log, LEARNED_DROP_LINE); } catch { /* none */ } }   // r12882 s1: said once, by its code; r12912: only where the page ASKED for the name or the site LISTED it by name (under a bare star a front's own name, dropped rightly, would spend the run's one line)
    }
    return true;
  }
  const seams = { lookup, dial, hubAddrs, isTailnetName, lookupMs };
  const agents = { httpAgent: publicOnlyAgent(false, seams), httpsAgent: publicOnlyAgent(true, seams) };
  /** r12272: the SECOND instance on the sign-in road — a public sub-resource of an own page, on the public-only agents (a pool of their
   *  own, every connection judged; never the sign-in road's pool) */
  const sayFault = faultSayer({ log, now }), made = (config) => answered(Unblocker, config, { langOf, say: sayFault, tell: sayFailure, socketMs: socketAnswerMs });   // r15093: every instance of this file is made here (A SITE NEVER ENDS THE HUB)
  let subInst = null;
  const subresourceInst = () => subInst || (subInst = made({ prefix: '/proxy/', ...agents, requestMiddleware: [subresourceRequest], responseMiddleware: [subresourceResponse] }));
  let noMarkInst = null;   // THE NO-MARK RULE's instance: the same agents and request step, its own answer step
  const noMarkInstance = () => noMarkInst || (noMarkInst = made({ prefix: '/proxy/', ...agents, requestMiddleware: [subresourceRequest], responseMiddleware: [noMarkResponse] }));
  const sweep = () => { const t = now(); for (const [p, e] of passes) if (t - e.keptAt > DIES_AFTER_MS) passes.delete(p); };
  /** the pass of THIS Web view, BOUND to the address of its mint (r12270 M1): ONE PER VIEW AND ADDRESS (r12346 M-A) — a mint for the same
   *  view from another address is a pass of its own, and never ends the other's (kept by its own client; gone DIES_AFTER_MS after
   *  its last keep; MAX_LIVE and the sweep bound the map) */
  function mint(view, addr) {
    sweep();
    const v = String(view || ''), a = normIp(addr);
    if (!a) return null;   // no address known (the client gone): no pass
    for (const [p, e] of passes) if (e.view === v && e.addr === a) { e.keptAt = now(); return p; }
    if (passes.size >= max) { let old = null; for (const [p, e] of passes) if (!old || e.keptAt < passes.get(old).keptAt) old = p; passes.delete(old); }
    const p = crypto.randomBytes(18).toString('base64url');
    passes.set(p, { view: v, keptAt: now(), inst: null, addr: a });
    return p;
  }
  /** the hub's own page keeps the passes of its open views, from the address they were minted for → the ones still alive */
  function keep(list, addr) { sweep(); const a = normIp(addr), alive = []; for (const p of Array.isArray(list) ? list : []) { const e = passes.get(String(p)); if (e && e.addr === a) { e.keptAt = now(); alive.push(String(p)); } } return alive; }
  /** a live pass's entry, or null — reading it never keeps it */
  function live(p) { sweep(); return PASS_RE.test(String(p || '')) ? passes.get(String(p)) || null : null; }
  function instOf(p, e) {
    if (!e.inst) e.inst = made({ prefix: `${PREFIX}${p}/`, ...agents, requestMiddleware: [sealedRequest], responseMiddleware: [(data) => lawAnswer(e, data), sealedResponse, storagePrelude] });   // r12535 M1: the site's preflight answer read first · r11771 C4 (ii): the storage in memory, last
    return e.inst;
  }
  /** THE DOOR (HTTP), mounted at /sealed/ */
  function door(req, res, next) {
    const full = String(req.originalUrl || req.url || '');
    const m = /^\/sealed\/([A-Za-z0-9_-]{24})\//.exec(full);
    sealHeaders(res);
    const found = m && live(m[1]);
    const e = found && found.addr === clientAddr(req) ? found : null;   // r12270 M1: another address is answered as a pass that is gone
    const lang = langOf(req.headers && req.headers['accept-language']);
    if (!e) return goneWords(req, res, lang);
    if (schemeRefused(full, `${PREFIX}${m[1]}/`)) return wordsPage(res, 400, schemeWords(full, `${PREFIX}${m[1]}/`, lang));   // M1: before the package
    // r12146 (1): A REFERER GOES ON ONLY UNDER THIS REQUEST's OWN PASS (the package then makes it the site's own address); every other —
    // the hub's own page under whatever name it was reached by, another pass's page (another site's address), anything else — is
    // dropped before the package reads it: an allow-list, nothing to keep true about which hosts are the hub's
    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(`${PREFIX}${m[1]}/`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1)
    handNoCookie(req);   // the follow: the package's cookie-copy step never reads the hub's cookies
    if (!headerLaw(req, e, keyOf(full, `${PREFIX}${m[1]}/`), requestKind(req))) return wordsPage(res, 431, LAW_REFUSED_WORDS[lang] || LAW_REFUSED_WORDS.en);   // r12151 step two: the header law, before the package reads (r12535 M1: the address as the package reads it; r12542 F1: refused by name)
    req.url = full;   // the package reads its prefix from the whole path
    const done = (err) => failureReply(res, err || null, lang, sayFailure, proxyNote(err, lang));   // r12105: every failure of this road is the hub's own plain reply (r12346 S6: its clause)
    try { return instOf(m[1], e)(req, res, done); } catch (err) { return done(err); }
  }
  /** THE DOOR (a socket), from the hub's upgrade dispatcher (held before, as the proxy's road is). It needs no sign-in, and the dispatcher
   *  runs in the turn of the socket's own event with nothing around it: whatever is thrown in here is answered on the socket */
  function upgrade(req, socket, head) { try { return sealedSocket(req, socket, head); } catch (err) { return endSocketPlainly(socket, err, sayFailure); } }
  function sealedSocket(req, socket, head) {
    const m = /^\/sealed\/([A-Za-z0-9_-]{24})\//.exec(String(req.url || ''));
    const found = m && live(m[1]);
    const e = found && found.addr === clientAddr(req) ? found : null;   // r12270 M1, the socket too
    if (!e) return endSocketWith(socket, 410);
    if (schemeRefused(req.url, `${PREFIX}${m[1]}/`)) return endSocketWith(socket, 400);   // M1: before the package
    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(`${PREFIX}${m[1]}/`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1), the socket's road too
    handNoCookie(req);   // the follow, the socket too
    if (!headerLaw(req, e, keyOf(String(req.url || ''), `${PREFIX}${m[1]}/`), 'socket')) return endSocketWith(socket, 431);   // r12151 step two: a handshake carries no page header (r12542 F1: refused by name)
    sealFirstWrite(socket);   // M4: the handshake head under the seal's own list
    // r12346 W3 / r12535 A5: a site that says no to the ask, or nothing: the ask's end on both sides is `answered`'s (its socket road), its bound `socketAnswerMs`
    // r12270: A DOOR THAT NEEDS NO SIGN-IN NEVER ENDS THE HUB. The package's socket road runs every request step with NO response
    // (lib/unblocker.js onUpgrade: initData(req, null, socket)): its cookie-copy step (a __proxy_cookies_to query) calls redirectTo on
    // it and throws, synchronously, out of onUpgrade — the hub's uncaught-error road exits. Answered plainly by the guard of `upgrade` above, its line said once.
    instOf(m[1], e).onUpgrade(req, socket, head);
  }
  /** THE COOKIE ROAD SERVES THE PERSON's OWN MACHINES' DOCUMENTS ONLY (mounted at /proxy/ after the arrival door, before the sign-in road's
   *  wrapper): a PUBLIC document there gets words true of how it came (r12270 M2 (1): from an own page, an older page of the hub, or
   *  neither); a PUBLIC sub-resource of an own page is served by the second instance (M2 (2)). A verdict is kept OWN_MEMO_MS per host
   *  (a page's every sub-request asks the same host); a name that does not answer in LOOKUP_MS gets the plain reply. */
  const memo = new Map();   // host → { own, at }
  async function ownOf(url) {
    let host = ''; try { host = new URL(url).hostname; } catch { /* not an address */ }
    const m = host && memo.get(host);
    if (m && now() - m.at < OWN_MEMO_MS) return { ok: true, own: m.own };
    const j = await judgeTarget(url, { lookup, hubAddrs: hubAddrs(), isTailnetName, lookupMs });
    if (j.ok && host) { memo.set(host, { own: j.own, at: now() }); if (memo.size > 512) memo.delete(memo.keys().next().value); }
    return j;
  }
  function ownRoad(langOfReq = langOf) {
    const road = async function ownRoadDoor(req, res, next) {
      const full = String(req.originalUrl || req.url || '');
      if (schemeRefused(full, '/proxy/')) return wordsPage(res, 400, schemeWords(full, '/proxy/', langOfReq(req.headers && req.headers['accept-language'])));   // M1: before the package
      const target = full.replace(/^\/proxy\//, '');
      let j; try { j = await ownOf(target); } catch { j = { ok: false }; }
      const lang = langOfReq(req.headers && req.headers['accept-language']);
      if (j.late) return failureReply(res, Object.assign(new Error('late'), { code: 'EAI_AGAIN' }), lang, sayFailure);   // r12270: the bound passed (the plain reply: a name that does not resolve)
      if (!j.ok || j.own) return next();   // not an address: the package answers as before · own: the cookie road as today
      if (ownPageSubresource(req)) { req.url = full; handNoCookie(req); return subresourceInst()(req, res, (err) => failureReply(res, err || null, lang, sayFailure, proxyNote(err, lang))); }   // r12272: a public sub-resource of an own page (here BEFORE the sign-in road's wrapper cuts the hub's sign-in: no cookie handed on)
      if (noMarkSubresource(req)) { req.url = full; handNoCookie(req); return noMarkInstance()(req, res, (err) => failureReply(res, err || null, lang, sayFailure, proxyNote(err, lang))); }   // r13088: THE NO-MARK RULE (a hub that is not a secure context gets no fetch mark)
      let ref = null; try { ref = req.headers && req.headers.referer ? new URL(String(req.headers.referer)) : null; } catch { ref = null; }
      const hubAsked = String((req.headers && req.headers['sec-fetch-site']) || '') === 'same-origin';   // r12285: the browser's own mark first
      const fromOwnPage = hubAsked && !!ref && ref.pathname.startsWith('/proxy/');
      const H = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'" };
      if (hubAsked && ref && !ref.pathname.startsWith('/proxy/')) {   // the hub's own page framed it: an older page — the words true of it
        const w = PUBLIC_WORDS[lang] || PUBLIC_WORDS.en;
        try { res.writeHead(403, H); res.end(`<!doctype html><meta charset="utf-8"><div style="font:15px/1.5 system-ui,sans-serif;margin:2em"><p>${esc(w.says)}</p><p><a href="/" target="_top">${esc(w.press)}</a></p></div>`); } catch { /* gone */ }
        return undefined;
      }
      const set = fromOwnPage ? ROAD_WORDS.ownPage : ROAD_WORDS.plain, w = set[lang] || set.en;   // r12270 M2 (1): the true words
      try { res.writeHead(403, H); res.end(`<!doctype html><meta charset="utf-8"><div style="font:15px/1.5 system-ui,sans-serif;margin:2em"><p data-road="${fromOwnPage ? 'own-page' : 'plain'}">${esc(w.says)}</p><p><a href="${esc(target)}" target="_blank" rel="noopener noreferrer">${esc(w.press)}</a></p></div>`); } catch { /* gone */ }
      return undefined;
    };
    return (req, res, next) => road(req, res, next).catch(next);   // Express never hears an async door's throw, and the browser would wait without an end: handed to the failure step
  }
  /** THE ERROR STEP of /proxy/ and /sealed/ (server.js mounts it after the package and its tailnet wrapper): an error a proxied
   *  request raised that no door answered ends in the plain reply (r12105) — four arguments, Express's mark of an error step */
  function failure(err, req, res, next) { return failureReply(res, err, langOf(req.headers && req.headers['accept-language']), sayFailure); }
  /** the two cookie doors of the hub's own page (POST: the same-origin write rule of the auth layer judges them) */
  function registerRoutes(app) {
    app.post('/api/proxy/pass', async (req, res) => {
      const b = req.body || {};
      if (typeof b.view !== 'string' || !b.view || b.view.length > 128) return res.status(400).json({ error: 'the Web view that asks must name itself (1 to 128 characters)', code: 'no-view' });   // small S1 (r11830)
      const j = await judgeTarget(b.url, { lookup, hubAddrs: hubAddrs(), isTailnetName, lookupMs });
      if (!j.ok) return res.status(400).json({ error: `this address cannot be opened through the proxy: ${j.why}`, code: j.code, ...(j.late && envProxy() ? { envProxy: true } : {}) });   // r12346 S1 / S6: the page says the code's sentence in its own language
      if (j.own) return res.json({ own: true });
      const pass = mint(b.view, clientAddr(req));   // r12270 M1: bound to this client's address
      if (!pass) return res.status(400).json({ error: 'this address cannot be opened through the proxy: the address this page reaches VibeSpace from is not known', code: 'no-address' });
      return res.json({ pass, address: `${PREFIX}${pass}/${String(b.url)}`, sandbox: SEALED_SANDBOX, keepEveryMs: KEEP_EVERY_MS });
    });
    app.post('/api/proxy/pass/keep', (req, res) => res.json({ alive: keep((req.body || {}).passes, clientAddr(req)) }));
  }
  return { mint, keep, live, door, upgrade, schemeRefused, ownRoad, failure, registerRoutes, agents, size: () => (sweep(), passes.size), learned: () => [...learnedNames.keys()] };   // schemeRefused too: server.js's upgrade dispatcher asks it of this object for every socket of the own road
}

module.exports = { create, BROWSER_HEADERS, BROWSER_PREFIXES, PREFLIGHT_MS, PREFLIGHT_CAP_S, PREFLIGHT_KEEP_MAX, SAFE_METHODS, LAW_REFUSED_WORDS, LEARNED_DROP_LINE, lawKey, HUB_NAMED, namesOf, LEARNED_MAX, LAW_NAMES_MAX, requestKind, LOOKUP_MS, AGENT_KEYS, agentOptionsOf, boundedLookup, ROAD_WORDS, SUBRESOURCE_DESTS, ownPageSubresource, subresourceRequest, subresourceResponse, UNSENT, handNoCookie, clientAddr, endSocketPlainly, endSocketWith, ledgerRouteOf, SOCKET_ANSWER_MS, codeOnly, quietErrors, ENV_PROXY_WORDS, envProxyOn, FORWARD_HEADERS, IDENTITY_PREFIXES, IDENTITY_HEADERS, FAILURE_KINDS, FAILURE_SAY_WINDOW_MS, failureKind, failureReply, framesOf, failureSayer, answered, faultSayer, headFits, endBroken, cutOff, headOf, ANSWER_FAULTS, ANSWER_BOUND_MS, PUBLIC_WORDS, OWN_MEMO_MS, SCHEME_WORDS, UNREAD_WORDS, PASSED_HEADERS, HANDSHAKE_HEADERS, sealedHandshake, packageScheme, schemeRefused, judgeTarget, isOwnAddress, isOwnName, ownAddresses, publicOnlyAgent, sealedRequest, sealedResponse, sealHeaders, PREFIX, PASS_RE, KEEP_EVERY_MS, DIES_AFTER_MS, MAX_LIVE, SEALED_SANDBOX, SEAL, GONE_WORDS, NO_MARK_SEAL, DOCUMENT_ACCEPT, noMarkSubresource, COOKIE_PRELUDE, STORAGE_PRELUDE, STORAGE_HOLD_MAX, DOCUMENT_TAGS, DOCUMENT_DESTS, documentAsked, documentStart, storagePrelude };
