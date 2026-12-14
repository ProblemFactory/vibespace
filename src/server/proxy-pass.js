'use strict';
/**
 * THE PUBLIC PASS — row B-9d93, half one of the root cure, P1 (主开发 r11764 / r11771; lane card-door-in-chat).
 * A PAGE OF A TARGET THAT IS NOT ONE OF THE PERSON'S OWN MACHINES IS NOBODY'S PAGE (S1). The embedded browser's proxy stays on the
 * hub's own origin, but a PUBLIC target is answered only under a PASS in its address — /sealed/<pass>/<target> — and EVERY answer
 * under it carries the seal (the sandbox directive without same-origin or top navigation: an opaque origin, in a frame and at top
 * level alike). Measured in a real browser (test-proxy-seal-chrome ①, Chrome 158): such a page's storage and cookie calls throw,
 * its requests carry NO cookie, and a Set-Cookie on their answers is not kept — so THE PASS IS THE CREDENTIAL, and /sealed/ is a
 * DOOR of src/door.js (never the cookie, never the same-origin rule), as the frame host's folder door is.
 *   · S2 / C1: a pass serves the PUBLIC web, any host — links, pictures and pop-ups to other public sites stay under it (each
 *     document its own opaque origin, so two sites under one pass are strangers) — and NEVER an address of the person's own
 *     machines: judged at EVERY CONNECTION on the resolved address (publicOnlyAgent), so a name that answers a private address,
 *     rebinding included, never passes.
 *   · C2: a pass lives only while its Web view lives. It is kept ONLY by the hub's own page (POST /api/proxy/pass/keep, a cookie
 *     door under the same-origin write rule) every KEEP_EVERY_MS while that view is open; one not kept for DIES_AFTER_MS is gone,
 *     whatever uses it meanwhile — use never keeps it. So it ends within a minute of its view's close, its tab's close, sign-out
 *     (the keep is a cookie door) and the hub's restart (memory only). No binding to a network address.
 *   · C3: the Web view mints by itself (POST /api/proxy/pass, the same-origin write rule) for a public address opened from the
 *     hub's own page — a replay, a restore, a view an agent opened included. The seal is the protection.
 *   · S4: the pass opens that road and nothing else; it never leaves the hub: ONE package instance per live pass, built with the
 *     prefix /sealed/<pass>/, so every address the package writes FOR THE BROWSER carries it and nothing it sends ONWARD does —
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
async function judgeTarget(url, { lookup = dns.lookup, hubAddrs = ownAddresses(), isTailnetName } = {}) {
  let u; try { u = new URL(String(url)); } catch { return { ok: false, why: 'not an address' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, why: 'not an http or https address' };
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) return { ok: true, own: isOwnAddress(host, hubAddrs), host };
  if (isOwnName(host, isTailnetName)) return { ok: true, own: true, host };
  const addrs = await new Promise((resolve) => { try { lookup(host, { all: true }, (e, as) => resolve(e ? [] : (Array.isArray(as) ? as : [{ address: as }]).map((x) => (x && typeof x === 'object' ? x.address : x)))); } catch { resolve([]); } });
  return { ok: true, own: addrs.length > 0 && addrs.every((a) => isOwnAddress(a, hubAddrs)), host };
}
/** S2 AT THE CONNECTION: an agent whose connections reach only PUBLIC addresses — the name resolved, every own answer dropped, the
 *  first public one dialled; an own name or address is refused by name. `dial` maps an address (a suite's loopback stand-in). */
function publicOnlyAgent(secure, { lookup = dns.lookup, dial = null, hubAddrs = ownAddresses, isTailnetName } = {}) {
  const a = new (secure ? https.Agent : http.Agent)({ keepAlive: true });
  a.createConnection = (options, cb) => {
    const host = String(options.host || options.hostname || '').replace(/^\[|\]$/g, '');
    const refuse = (why) => { process.nextTick(() => cb(Object.assign(new Error(`refused: ${host} is ${why} — a page of another site never reaches your own machines through VibeSpace`), { code: 'EOWNADDRESS' }))); };
    const open = (ip) => {
      const o = { ...options, host: dial ? dial(ip) : ip };
      if (!secure) return net.connect(o);
      return tls.connect({ ...o, servername: options.servername || (net.isIP(host) ? undefined : host) });
    };
    if (isOwnName(host, isTailnetName)) { refuse('a name of your own machines'); return undefined; }
    if (net.isIP(host)) { if (isOwnAddress(host, hubAddrs())) { refuse('an address of your own machines'); return undefined; } return open(host); }
    lookup(host, { all: true }, (e, as) => {
      if (e) return cb(e);
      const pub = (Array.isArray(as) ? as : [{ address: as }]).map((x) => (x && typeof x === 'object' ? x.address : x)).filter((ip) => !isOwnAddress(ip, hubAddrs()));
      if (!pub.length) return refuse('an address of your own machines');
      let s; try { s = open(pub[0]); } catch (err) { return cb(err); }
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
 *  dial, or null when it would take no target from the path */
function packageScheme(reqUrl, prefix) {
  const u = String(reqUrl || ''), parsed = URLL.parse(u);
  if (!String(parsed.pathname || '').startsWith(prefix + 'http')) return null;
  return URLL.parse(require('unblocker/lib/get-real-url.js')({ prefix })(u)).protocol || '';
}
/** the scheme the package would dial is not exactly http: or https: */
const schemeRefused = (reqUrl, prefix) => { const s = packageScheme(reqUrl, prefix); return s !== null && s !== 'http:' && s !== 'https:'; };
const SCHEME_WORDS = Object.freeze({
  en: 'Only an http or https address opens through VibeSpace\'s embedded browser.',
  zh: '只有 http 或 https 地址可以经 VibeSpace 的内置浏览器打开。',
  ja: 'VibeSpace の内蔵ブラウザで開けるのは http または https のアドレスだけです。',
});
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
  delete h.cookie; delete h.authorization; delete h['proxy-authorization'];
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
}
/** the seal on EVERY answer under a pass — the package's own redirects, its error pages and this door's words included */
function sealHeaders(res) {
  try { res.setHeader('Content-Security-Policy', SEAL); res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Referrer-Policy', 'no-referrer'); } catch { /* sent */ }
}
function wordsPage(res, status, text) {
  try { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(`<!doctype html><meta charset="utf-8"><p style="font:15px/1.5 system-ui,sans-serif;margin:2em">${esc(text)}</p>`); } catch { /* gone */ }
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GONE_WORDS = Object.freeze({
  en: 'This page\'s pass has ended (its Web view closed, or VibeSpace restarted). Open the page again from VibeSpace.',
  zh: '此页面的通行已结束（它的网页视图已关闭，或 VibeSpace 已重启）。请从 VibeSpace 重新打开此页面。',
  ja: 'このページのパスは終了しました（ウェブビューが閉じられたか、VibeSpace が再起動しました）。VibeSpace からもう一度開いてください。',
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
  return function sayFailure(err) {
    if (failureKind(err) !== 'failed' || (err && err.code)) return false;
    const c = err && err.constructor && err.constructor.name, cls = /^[A-Za-z_$][\w$]{0,40}$/.test(String(c || '')) ? String(c) : 'a thrown value';
    const frames = framesOf(err), key = `${cls}@${(frames && frames[0]) || ''}`, t = now(), at = said.get(key);
    if (at !== undefined && t - at < windowMs) return false;
    if (said.size >= 200) for (const [k, v] of said) if (t - v >= windowMs || said.size >= 200) said.delete(k);
    said.set(key, t);
    const where = frames ? (frames.length ? ` at ${frames.join(' < ')}` : ' (no frames)') : ' (its frames unread: its stack does not begin with its own head)';
    try { (log.warn || log.log).call(log, `[proxy] a failure with no code, answered 500: ${cls}${where}`); } catch { /* none */ }
    return true;
  };
}
/** the plain reply: its status, its words and the error's CODE when it is one (capitals, digits, «_») — nothing else of the error */
function failureReply(res, err, lang = 'en', say = null) {
  if (say) { try { say(err); } catch { /* the reply first */ } }
  if (res.headersSent) { try { res.destroy(); } catch { /* gone */ } return; }
  const k = FAILURE_KINDS[failureKind(err)], code = err && /^[A-Z][A-Z0-9_]{1,31}$/.test(String(err.code || '')) ? String(err.code) : '';
  const body = `${k.words[lang] || k.words.en}${code ? ` (${code})` : ''}\n`;
  try { res.writeHead(k.status, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); } catch { try { res.destroy(); } catch { /* gone */ } }
}

const OWN_MEMO_MS = 30000;   // a host's own/public verdict on the cookie road, kept this long
const PUBLIC_WORDS = Object.freeze({
  en: { says: 'This page is another site\'s. VibeSpace opens other sites sealed now, from its own Web view — this page of VibeSpace is older than the update.', press: 'Reload VibeSpace' },
  zh: { says: '此页面属于其他网站。VibeSpace 现在从自己的网页视图以密封方式打开其他网站——当前这个 VibeSpace 页面比更新旧。', press: '重新载入 VibeSpace' },
  ja: { says: 'このページは他のサイトのものです。VibeSpace は他のサイトを自身のウェブビューから封じた形で開くようになりました——この VibeSpace のページは更新より古いものです。', press: 'VibeSpace を再読み込み' },
});
function create({ Unblocker = require('unblocker'), lookup = dns.lookup, dial = null, hubAddrs = ownAddresses, isTailnetName = () => false, now = Date.now, max = MAX_LIVE, langOf = () => 'en', log = console } = {}) {
  const passes = new Map();   // pass → { view, keptAt, inst }
  const sayFailure = failureSayer({ log, now });   // r12108: a failure with no code, one journal line per window
  const seams = { lookup, dial, hubAddrs, isTailnetName };
  const agents = { httpAgent: publicOnlyAgent(false, seams), httpsAgent: publicOnlyAgent(true, seams) };
  const sweep = () => { const t = now(); for (const [p, e] of passes) if (t - e.keptAt > DIES_AFTER_MS) passes.delete(p); };
  /** the pass of THIS Web view (one per open view; a second mint for the same view is the same pass, kept) */
  function mint(view) {
    sweep();
    const v = String(view || '');
    for (const [p, e] of passes) if (e.view === v) { e.keptAt = now(); return p; }
    if (passes.size >= max) { let old = null; for (const [p, e] of passes) if (!old || e.keptAt < passes.get(old).keptAt) old = p; passes.delete(old); }
    const p = crypto.randomBytes(18).toString('base64url');
    passes.set(p, { view: v, keptAt: now(), inst: null });
    return p;
  }
  /** the hub's own page keeps the passes of its open views → the ones still alive */
  function keep(list) { sweep(); const alive = []; for (const p of Array.isArray(list) ? list : []) { const e = passes.get(String(p)); if (e) { e.keptAt = now(); alive.push(String(p)); } } return alive; }
  /** a live pass's entry, or null — reading it never keeps it */
  function live(p) { sweep(); return PASS_RE.test(String(p || '')) ? passes.get(String(p)) || null : null; }
  function instOf(p, e) {
    if (!e.inst) e.inst = new Unblocker({ prefix: `${PREFIX}${p}/`, ...agents, requestMiddleware: [sealedRequest], responseMiddleware: [sealedResponse] });
    return e.inst;
  }
  /** THE DOOR (HTTP), mounted at /sealed/ */
  function door(req, res, next) {
    const full = String(req.originalUrl || req.url || '');
    const m = /^\/sealed\/([A-Za-z0-9_-]{24})\//.exec(full);
    sealHeaders(res);
    const e = m && live(m[1]);
    const lang = langOf(req.headers && req.headers['accept-language']);
    if (!e) return goneWords(req, res, lang);
    if (schemeRefused(full, `${PREFIX}${m[1]}/`)) return wordsPage(res, 400, SCHEME_WORDS[lang] || SCHEME_WORDS.en);   // M1: before the package
    // r12146 (1): A REFERER GOES ON ONLY UNDER THIS REQUEST's OWN PASS (the package then makes it the site's own address); every other —
    // the hub's own page under whatever name it was reached by, another pass's page (another site's address), anything else — is
    // dropped before the package reads it: an allow-list, nothing to keep true about which hosts are the hub's
    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(`${PREFIX}${m[1]}/`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1)
    req.url = full;   // the package reads its prefix from the whole path
    const done = (err) => failureReply(res, err || null, lang, sayFailure);   // r12105: every failure of this road is the hub's own plain reply
    try { return instOf(m[1], e)(req, res, done); } catch (err) { return done(err); }
  }
  /** THE DOOR (a socket), from the hub's upgrade dispatcher (held before, as the proxy's road is) */
  function upgrade(req, socket, head) {
    const m = /^\/sealed\/([A-Za-z0-9_-]{24})\//.exec(String(req.url || ''));
    const e = m && live(m[1]);
    if (!e) { try { socket.end('HTTP/1.1 410 Gone\r\nContent-Length: 0\r\n\r\n'); } catch { /* gone */ } return; }
    if (schemeRefused(req.url, `${PREFIX}${m[1]}/`)) { try { socket.end('HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n'); } catch { /* gone */ } return; }   // M1: before the package
    if (req.headers && req.headers.referer != null) { let own = false; try { own = new URL(String(req.headers.referer)).pathname.startsWith(`${PREFIX}${m[1]}/`); } catch { /* not an address */ } if (!own) delete req.headers.referer; }   // r12146 (1), the socket's road too
    sealFirstWrite(socket);   // M4: the handshake head under the seal's own list
    instOf(m[1], e).onUpgrade(req, socket, head);
  }
  /** THE COOKIE ROAD SERVES THE PERSON's OWN MACHINES ONLY (mounted at /proxy/ after the arrival door): a PUBLIC target there — only
   *  an older page's frame sends one now; the Web view mints — gets words with one press that reloads VibeSpace (top, from a page
   *  of the hub's own in that frame). A verdict is kept OWN_MEMO_MS per host (a page's every sub-request asks the same host). */
  const memo = new Map();   // host → { own, at }
  async function ownOf(url) {
    let host = ''; try { host = new URL(url).hostname; } catch { /* not an address */ }
    const m = host && memo.get(host);
    if (m && now() - m.at < OWN_MEMO_MS) return { ok: true, own: m.own };
    const j = await judgeTarget(url, { lookup, hubAddrs: hubAddrs(), isTailnetName });
    if (j.ok && host) { memo.set(host, { own: j.own, at: now() }); if (memo.size > 512) memo.delete(memo.keys().next().value); }
    return j;
  }
  function ownRoad(langOfReq = langOf) {
    return async function ownRoadDoor(req, res, next) {
      const full = String(req.originalUrl || req.url || '');
      if (schemeRefused(full, '/proxy/')) { const lw = langOfReq(req.headers && req.headers['accept-language']); return wordsPage(res, 400, SCHEME_WORDS[lw] || SCHEME_WORDS.en); }   // M1: before the package
      const target = full.replace(/^\/proxy\//, '');
      let j; try { j = await ownOf(target); } catch { j = { ok: false }; }
      if (!j.ok || j.own) return next();   // not an address: the package answers as before · own: the cookie road as today
      const w = PUBLIC_WORDS[langOfReq(req.headers && req.headers['accept-language'])] || PUBLIC_WORDS.en;
      try { res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'" }); res.end(`<!doctype html><meta charset="utf-8"><div style="font:15px/1.5 system-ui,sans-serif;margin:2em"><p>${esc(w.says)}</p><p><a href="/" target="_top">${esc(w.press)}</a></p></div>`); } catch { /* gone */ }
      return undefined;
    };
  }
  /** THE ERROR STEP of /proxy/ and /sealed/ (server.js mounts it after the package and its tailnet wrapper): an error a proxied
   *  request raised that no door answered ends in the plain reply (r12105) — four arguments, Express's mark of an error step */
  function failure(err, req, res, next) { return failureReply(res, err, langOf(req.headers && req.headers['accept-language']), sayFailure); }
  /** the two cookie doors of the hub's own page (POST: the same-origin write rule of the auth layer judges them) */
  function registerRoutes(app) {
    app.post('/api/proxy/pass', async (req, res) => {
      const b = req.body || {};
      if (typeof b.view !== 'string' || !b.view || b.view.length > 128) return res.status(400).json({ error: 'the Web view that asks must name itself (1 to 128 characters)' });   // small S1 (r11830)
      const j = await judgeTarget(b.url, { lookup, hubAddrs: hubAddrs(), isTailnetName });
      if (!j.ok) return res.status(400).json({ error: `this address cannot be opened through the proxy: ${j.why}` });
      if (j.own) return res.json({ own: true });
      const pass = mint(b.view);
      return res.json({ pass, address: `${PREFIX}${pass}/${String(b.url)}`, sandbox: SEALED_SANDBOX, keepEveryMs: KEEP_EVERY_MS });
    });
    app.post('/api/proxy/pass/keep', (req, res) => res.json({ alive: keep((req.body || {}).passes) }));
  }
  return { mint, keep, live, door, upgrade, ownRoad, failure, registerRoutes, agents, size: () => (sweep(), passes.size) };
}

module.exports = { create, FORWARD_HEADERS, IDENTITY_PREFIXES, IDENTITY_HEADERS, FAILURE_KINDS, FAILURE_SAY_WINDOW_MS, failureKind, failureReply, framesOf, failureSayer, PUBLIC_WORDS, OWN_MEMO_MS, SCHEME_WORDS, PASSED_HEADERS, HANDSHAKE_HEADERS, sealedHandshake, packageScheme, schemeRefused, judgeTarget, isOwnAddress, isOwnName, ownAddresses, publicOnlyAgent, sealedRequest, sealedResponse, sealHeaders, PREFIX, PASS_RE, KEEP_EVERY_MS, DIES_AFTER_MS, MAX_LIVE, SEALED_SANDBOX, SEAL, GONE_WORDS };
