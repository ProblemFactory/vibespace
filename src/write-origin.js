/**
 * THE SAME-ORIGIN RULE FOR COOKIE WRITES (lane owner-write-origin, B-6b2b — rel249 verify #7) + THE PRESS SCOPE (lane
 * owner-press-attended r3) — the ONE verdict + the press scope; imports node:async_hooks and node:crypto (r11956 M2: the arrival page's one
 * script's hash, made once at load); stateful per request (the
 * `PRESS_SCOPE` AsyncLocalStorage, the `MINTED` WeakSet, a sequence; `pressOf` enters the press into the caller's chain —
 * call it ONCE per request, at the door: a second mint in one chain replaces the first).
 *
 * The owner's browser holds the instance's authority in a cookie (or, on a local instance with no sign-in, in its
 * network position). A page on ANOTHER site can make that browser send a write — a form POST, a no-cors fetch, a
 * WebSocket handshake — and the cookie rides along whenever SameSite lets it: always on a same-site sibling (the
 * fleet's pods share one registrable domain), never-asked on an instance without sign-in. The browser tells us where
 * the request came from (Fetch Metadata, `Sec-Fetch-Site`; `Origin` on every cross-origin write), and a page cannot
 * forge either. The rule (the standard resource-isolation policy):
 *   - judged: POST / PUT / PATCH / DELETE and a WebSocket handshake (`Upgrade`) — GET / HEAD / OPTIONS never (a read
 *     changes nothing; a link from another site still opens a page)
 *   - not the cookie's authority ⇒ not judged: `Authorization: Bearer …` (the owner's / an agent's vsst_ / a job's jbt_
 *     token — a browser never attaches one by itself, and a cross-site script cannot without a CORS preflight this
 *     server never answers for any cookie door; the paired frontends' pair door answers its own, for its own header and
 *     never Authorization — row B-3dc8 P2 U2b, src/routes/frontend-door.js)
 *   - `Sec-Fetch-Site` present ⇒ it decides: same-origin / none ⇒ allowed; same-site / cross-site ⇒ refused
 *   - else `Origin` present ⇒ allowed only when it IS this request's own origin (`null` never is)
 *   - neither header ⇒ allowed: not a browser (curl, node, the CLIs) — every browser sends one of them on a
 *     cross-origin write
 * The doors that are no cookie's (/hook, /api/agent/, /dav, /svc, …) are the auth layer's list; they never reach this.
 */

const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const HOST_RE = /^(\[[0-9a-fA-F:.]+\]|[A-Za-z0-9][A-Za-z0-9.-]*)(:\d{1,5})?$/;
const first = (v) => String(v == null ? '' : v).split(',')[0].trim();
const UPGRADE_PROTO = Object.freeze({ ws: 'http', wss: 'https' }); // Traefik forwards a WebSocket upgrade's proto as ws / wss

/** `scheme://host[:port]`, lower-cased, the scheme's default port dropped; '' when it is not an http(s) origin. */
function normOrigin(o) {
  const m = /^(https?):\/\/([^/?#\s]+)$/i.exec(String(o == null ? '' : o).trim());
  if (!m || !HOST_RE.test(m[2])) return '';
  const scheme = m[1].toLowerCase();
  let host = m[2].toLowerCase();
  if ((scheme === 'http' && host.endsWith(':80')) || (scheme === 'https' && host.endsWith(':443'))) host = host.replace(/:\d+$/, '');
  return `${scheme}://${host}`;
}

/**
 * THE request's own origin, as the browser addressed it — behind the reverse proxies exactly as they forward it: the
 * first `X-Forwarded-Proto` (else https on a TLS socket — the hub's own https, src/server/tls.js — else http) and the
 * first `X-Forwarded-Host` (else `Host`). Tailscale serve, the fleet's ingress and frp keep Host and add the forwarded
 * pair; plain http on localhost has neither. '' when the host is no host. A WebSocket UPGRADE through Traefik (the
 * fleet's ingress) arrives with `X-Forwarded-Proto: ws` / `wss` — the page's scheme is http / https (2.369.275: a
 * .274 fleet instance refused every /ws handshake of its own page as cross-site, own '').
 */
function ownOriginOf(headers, { encrypted = false } = {}) {
  const h = headers || {};
  const fwd = (first(h['x-forwarded-proto']) || (encrypted ? 'https' : 'http')).toLowerCase();
  const proto = UPGRADE_PROTO[fwd] || fwd; // a WebSocket upgrade's forwarded scheme names the page's
  const host = first(h['x-forwarded-host']) || first(h.host);
  if (!/^https?$/.test(proto) || !host) return '';
  return normOrigin(`${proto}://${host}`);
}

/**
 * The verdict for ONE request: { ok, why, origin?, own? }. `why`: 'read' | 'token' | 'same-origin' | 'none' |
 * 'no-browser' | 'origin' (allowed: Origin is ours) — or, refused: 'cross-site' | 'same-site' | 'origin' (a foreign
 * Origin) | 'null-origin'. `origin` = what the request offered, `own` = ours.
 */
function crossSiteVerdict({ method = 'GET', headers = {} } = {}, own = '') {
  const h = headers || {};
  if (!WRITES.has(String(method).toUpperCase()) && !h.upgrade) return { ok: true, why: 'read' };
  if (/^Bearer\s+\S/i.test(String(h.authorization || ''))) return { ok: true, why: 'token' };
  const offered = h.origin == null ? null : String(h.origin);
  const site = String(h['sec-fetch-site'] || '').toLowerCase();
  if (site === 'same-origin' || site === 'none') return { ok: true, why: site };
  if (site === 'same-site' || site === 'cross-site') return { ok: false, why: site, origin: offered, own: normOrigin(own) || null };
  if (offered === null) return { ok: true, why: 'no-browser' };
  const ours = normOrigin(own);
  if (ours && normOrigin(offered) === ours) return { ok: true, why: 'origin' };
  return { ok: false, why: offered.trim().toLowerCase() === 'null' ? 'null-origin' : 'origin', origin: offered, own: ours || null };
}

/**
 * THE STRICT FORM (lane vault-e2e-password — the vault's person doors): `crossSiteVerdict` lets a browser-less write through
 * (no Origin and no Sec-Fetch-Site — a script on an instance nobody signs in to); a door that must be a PERSON on THIS
 * instance's own page asks this one instead: Sec-Fetch-Site same-origin, or (a browser that sends no Sec-Fetch-Site) an
 * Origin equal to `own`. → `{ ok, why }` — why ∈ same-origin | origin | same-site | cross-site | none | no-browser.
 */
/** r5982 (c): a request that carries NEITHER header (this hub's own page over plain HTTP: no secure context, the browser sends none) —
 *  an Origin header present but unreadable is NOT this; it is foreign */
function noPageHeaders(headers = {}) { const h = headers || {}; return !h['sec-fetch-site'] && h.origin == null; }
function pageVerdict(headers = {}, own = '') {
  const h = headers || {};
  const site = String(h['sec-fetch-site'] || '').toLowerCase();
  if (site) return site === 'same-origin' ? { ok: true, why: 'same-origin' } : { ok: false, why: site };
  const offered = h.origin == null ? '' : normOrigin(String(h.origin));
  const ours = normOrigin(own);
  return ours && offered && offered === ours ? { ok: true, why: 'origin' } : { ok: false, why: offered ? 'origin' : 'no-browser' };
}

/** lane owner-press-attended: A PERSON'S PRESS CARRIES NO BEARER. An ATTENDED door — a press the spend ceiling neither
 *  refuses nor counts (src/spend-authorizer.js `attended`) — refuses EVERY `Authorization: Bearer …` by name: an agent's
 *  vsst_, a Background Work job's jbt_, an automation key's vsak_. The owner's page never sends one (its credential is the
 *  cookie — src/auth.js reads nothing else), so this refuses no person. scripts/test-spend-paths.mjs §2b reads every
 *  attended door for it. */
const PRESS_BEARER_RE = /^Bearer\s+\S/i;
function pressBearer(headers) { return PRESS_BEARER_RE.test(String((headers && headers.authorization) || '')); }

/** lane owner-press-attended r2: THE PRESS — what makes a turn ATTENDED. The acceptance measured a header-less `curl`
 *  (no bearer, no Origin, no Sec-Fetch-Site) pressing «Hand over now» free and unstamped with sign-in OFF: `crossSiteVerdict`
 *  lets a browser-less write through by design. So an attended turn needs a PRESS, and only a door mints one —
 *  `pressOf(req)`: no bearer AND the STRICT page verdict (`pageVerdict`: a person on THIS instance's own page). The door
 *  hands it down with its engine call as `pressed`; every attended site selects its attended reason only on
 *  `isPress(pressed)` (else its gated twin). No JSON can forge one — a body, an agent's payload, a record re-read from
 *  disk never carries one (`toJSON` drops it) — so the ONLY road to an attended turn is a door that minted it.
 *  scripts/test-spend-paths.mjs §2b derives the doors from the `pressOf(` calls, walks every `pressed` hop from each
 *  attended site back to them, and reads each door for its bearer refusal. (A script that FORGES browser headers is a
 *  person to this check — with sign-in OFF anything local can also rewrite the settings; the line this draws is that
 *  nothing makes a free turn by leaving a header OUT.)
 *
 *  r3 (the capability-token law — a token binds to the call AND its target): r2's press was ONE frozen module-level
 *  value, so `pressOf(reqA) === pressOf(reqB)` and any callee holding it could hand it to an unrelated wake (the live
 *  view kept the HANDSHAKE's for every later Hand back on the socket). A press is now minted PER REQUEST — a frozen
 *  `{at, route, reqId}` — and bound to that request's own async chain (`PRESS_SCOPE`, an AsyncLocalStorage the mint
 *  enters; channels-engine's `spender` is the same idiom): `isPress(x)` holds only for a value THIS module minted that
 *  is the press of the chain it is seen in. Every await, `.then`, timer and synchronous listener of the door's request
 *  inherits it — so one request's press wakes the N members one post names (ONE act); a press carried into another
 *  request's chain (door A's press at door B's wake), kept on a long-lived object, or replayed later from a timer some
 *  OTHER chain armed is not a press there. The live view mints one per hand-back MESSAGE (`pressOf(viewer.page)` — the
 *  page the handshake proved), never the handshake's. */
const { AsyncLocalStorage } = require('node:async_hooks');
const PRESS_SCOPE = new AsyncLocalStorage();
const MINTED = new WeakSet();
let pressSeq = 0;
const routeOf = (req, route) => String(route || `${(req && req.method) || 'GET'} ${(req && req.route && req.route.path) || String((req && req.url) || '').split('?')[0]}`).slice(0, 120);
function pressOf(req, route = null) {
  const h = (req && req.headers) || {};
  if (pressBearer(h)) return null;
  if (!pageVerdict(h, ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) })).ok) return null;
  const press = Object.freeze({ at: Date.now(), route: routeOf(req, route), reqId: ++pressSeq, toJSON: () => undefined });
  MINTED.add(press);
  PRESS_SCOPE.enterWith(press);   // the rest of THIS request's chain — never another request's
  return press;
}
/** lane setting-doors: WHO MAY CHANGE A SPENDING ROW (the money gate's limits, the judge's daily dollar cap) — null = the owner's
 *  page (no bearer, and the strict page verdict above), else why not: 'bearer' or the page verdict's own word ('no-browser',
 *  'cross-site', …). The settings routes and the old plugin /config door both ask HERE (no second copy of the rule). */
function ownerPageWhy(req) {
  const h = (req && req.headers) || {};
  if (pressBearer(h)) return 'bearer';
  const v = pageVerdict(h, ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) }));
  return v.ok ? null : v.why;   // null = the owner's page
}
const isPress = (x) => !!x && typeof x === 'object' && MINTED.has(x) && PRESS_SCOPE.getStore() === x;
/** The live view's handshake, kept for its later messages (src/server/browser-stream.js): the headers the page verdict
 *  reads — never a press. Each Hand back message mints its own from it. */
const pageOfUpgrade = (req) => Object.freeze({ headers: Object.freeze({ ...((req && req.headers) || {}) }), socket: Object.freeze({ encrypted: !!(req && req.socket && req.socket.encrypted) }), url: String((req && req.url) || '').split('?')[0], method: 'WS' });

/** B-23e5's remainder (主开发 r1396): IS THIS REQUEST FROM A FOREIGN PAGE? Where the browser states the request's site it must say
 *  same-origin — and that word decides alone, the origin unread (r1733 (3)); only where no site is stated must a stated origin be ours;
 *  where neither is stated (a plain-http LAN address, a same-origin read) nothing says foreign. → null (not foreign) | why: the stated site ('cross-site' / 'same-site' / 'none') or 'origin'. PURE. The files router's
 *  mark of a person's press asks it with the mark's own header — a custom header no other site's page can send without a preflight the
 *  hub never grants for any cookie door (the pair door's own preflight admits only X-VibeSpace-Frontend and Content-Type) — and with no bearer: the strict `pageVerdict` would take every press away from a plain-http address. */
function foreignPageWhy(headers = {}, own = '') {
  const h = headers || {};
  const site = String(h['sec-fetch-site'] || '').toLowerCase();
  if (site === 'same-origin') return null;   // the browser's own word decides (as the owner's verdict): a proxy that hides the scheme never makes our page foreign (r1733 (3))
  if (site) return site;
  if (h.origin != null) { const offered = normOrigin(String(h.origin)), ours = normOrigin(own); if (!ours || !offered || offered !== ours) return 'origin'; }
  return null;
}
/** B-9d93 (主开发 r11764 F3): WHERE A REQUEST LANDS AND WHERE IT CAME FROM, as the browser marks it (Fetch Metadata; a page cannot
 *  forge either) → { marked, document, elsewhere }: `document` = a TOP-LEVEL document (Sec-Fetch-Dest: document — a frame is
 *  «iframe»); `elsewhere` = it came from another origin (Sec-Fetch-Site cross-site or same-site; «none» is the person's own typed
 *  address or bookmark); `marked` = the browser sent the mark at all. A browser that sends none (Safari before 16.4, Firefox before
 *  90) is NOT judged: its road is as at the release (the kb says so). */
function arrivalOf(headers = {}) {
  const dest = String((headers && headers['sec-fetch-dest']) || '').toLowerCase();
  const site = String((headers && headers['sec-fetch-site']) || '').toLowerCase();
  return { marked: !!dest, dest, document: dest === 'document', elsewhere: site === 'cross-site' || site === 'same-site' };
}
/** r11956 W3: the destinations that put a document in a frame of another page (the Fetch standard's names) */
const FRAME_DESTS = new Set(['iframe', 'frame', 'embed', 'object', 'fencedframe']);
/** r11956 M1: a LOOPBACK target (127.0.0.0/8, localhost and its names, the bracketed v6 form, and the all-zero v4 address — r11961) —
 *  in the person's browser it is THEIR OWN device, not the hub's machine. r12059: one trailing dot stripped first (localhost., a name
 *  ending so), the v4-mapped form in both spellings (the dotted one a socket reports, the hex one the address parser hands back for a
 *  target: [::ffff:7f00:1]) and the all-zero v6 address [::]. Whether a browser connects each of these to the person's own device is
 *  NOT measured: the test errs to no press */
const loopbackHost = (h) => { const x = String(h || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, ''); return x === 'localhost' || x.endsWith('.localhost') || x === '::1' || x === '::' || x === '0.0.0.0' || /^127(?:\.\d{1,3}){3}$/.test(x) || /^::ffff:127(?:\.\d{1,3}){3}$/.test(x) || /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/.test(x); };
/** r11956 M1: did THIS request reach the hub at a loopback address — the host the browser addressed is a loopback name AND the
 *  connection came from this machine (then the browser and the hub are one machine and a loopback press is true). A tunnel that
 *  lands on this machine's loopback from elsewhere (an ssh port-forward) looks the same: said, not judged (the kb) */
function reachedAtLoopback(req) {
  const h = (req && req.headers) || {};
  // r12059: a request a proxy on the hub's machine passed on (X-Forwarded-For, X-Forwarded-Host or Forwarded: one that may rewrite Host to
  // the hub's own loopback address) did NOT reach the hub at loopback — no press
  if (h['x-forwarded-for'] != null || h['x-forwarded-host'] != null || h.forwarded != null) return false;
  const hostName = String(h.host || '').replace(/:\d+$/, '');
  const remote = String((req && req.socket && req.socket.remoteAddress) || '');
  return loopbackHost(hostName) && loopbackHost(remote);
}
const ARRIVAL_WORDS = Object.freeze({
  en: {
    proxy: { title: 'This page opens inside VibeSpace\'s Web view only', says: '{target} is a page of another site, shown through VibeSpace\'s embedded browser. It is never opened as a page of VibeSpace itself, in a tab of its own.', press: 'Open {host} itself' },
    local: { title: 'This page opens inside VibeSpace\'s Web view only', says: '{target} is a service on the machine VibeSpace runs on. It opens in VibeSpace\'s Web view; publishing its port in the Ports panel gives it an address of its own.' },
    svc: { title: 'This service opens from VibeSpace itself', says: 'You came here from another site. {path} is a service on your own machine, shown as a page of VibeSpace: it opens from VibeSpace\'s own pages, or from an address you type yourself.', press: 'Open it' },
  },
  zh: {
    proxy: { title: '此页面只在 VibeSpace 的网页视图里打开', says: '{target} 是经 VibeSpace 内置浏览器显示的其他网站页面，不会以 VibeSpace 自身页面的身份在单独的标签页里打开。', press: '直接打开 {host}' },
    local: { title: '此页面只在 VibeSpace 的网页视图里打开', says: '{target} 是 VibeSpace 所在机器上的服务。它在 VibeSpace 的网页视图里打开；在「端口」面板里发布它的端口，它就有自己的地址。' },
    svc: { title: '此服务只从 VibeSpace 自身打开', says: '你是从其他网站来到这里的。{path} 是你自己机器上的服务，以 VibeSpace 页面的身份显示：它只从 VibeSpace 自己的页面、或你亲手输入的地址打开。', press: '打开' },
  },
  ja: {
    proxy: { title: 'このページは VibeSpace のウェブビューの中でのみ開きます', says: '{target} は VibeSpace の内蔵ブラウザを通して表示される他のサイトのページです。VibeSpace 自身のページとして単独のタブで開かれることはありません。', press: '{host} を直接開く' },
    local: { title: 'このページは VibeSpace のウェブビューの中でのみ開きます', says: '{target} は VibeSpace が動いているマシン上のサービスです。VibeSpace のウェブビューで開きます。「ポート」パネルでそのポートを公開すると、それ自身のアドレスを持ちます。' },
    svc: { title: 'このサービスは VibeSpace 自身から開きます', says: '別のサイトからここに来ました。{path} はご自分のマシン上のサービスで、VibeSpace のページとして表示されます。VibeSpace 自身のページ、またはご自分で入力したアドレスからのみ開きます。', press: '開く' },
  },
});
const escArrival = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** r11956 M2: THE PRESS CARRIES THE PAGE's OWN FRAGMENT — a fragment never reaches a server, so the press (an address the hub wrote)
 *  would drop it (a sign-in answering in the fragment would never complete). ONE inline script appends it, admitted by ITS OWN
 *  HASH and nothing wider; it appends to the hub's address, so it changes neither the origin nor the path */
const PRESS_SCRIPT = "(function(){var a=document.getElementById('vs-press');if(a&&location.hash)a.href=a.href.split('#')[0]+location.hash;})();";
const PRESS_SCRIPT_HASH = `sha256-${require('node:crypto').createHash('sha256').update(PRESS_SCRIPT).digest('base64')}`;
/** the arrival page's own enforcing policy: nothing loads or runs but that one script, framed by nobody else (app-csp.js
 *  FRAMED_HERE's rule, F2) */
const ARRIVAL_CSP = `default-src 'none'; script-src '${PRESS_SCRIPT_HASH}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`;
/** the hub's page in words with ONE press (`href`, or none) → HTML */
function arrivalPage({ lang = 'en', kind = 'proxy', target = '', host = '', path = '', href = '' } = {}) {
  const w = (ARRIVAL_WORDS[lang] || ARRIVAL_WORDS.en)[kind] || ARRIVAL_WORDS.en.proxy;
  const fill = (t) => escArrival(t).replace(/\{(target|host|path)\}/g, (m, k) => `<b>${escArrival({ target, host, path }[k])}</b>`);
  const press = href && w.press ? `<p><a id="vs-press" href="${escArrival(href)}" style="display:inline-block;padding:8px 14px;border-radius:6px;background:#2563eb;color:#fff;text-decoration:none">${fill(w.press)}</a></p><script>${PRESS_SCRIPT}</script>` : '';
  return `<!doctype html><html lang="${escArrival(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${escArrival(w.title)}</title></head><body style="font:15px/1.5 system-ui,sans-serif;max-width:640px;margin:12vh auto;padding:0 20px;color:#222"><h1 style="font-size:20px">${escArrival(w.title)}</h1><p style="word-break:break-all">${fill(w.says)}</p>${press}</body></html>`;
}
function sendArrival(res, html) {
  res.status(403).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': ARRIVAL_CSP }).send(html);
}
/** r11956 W3 / W4: a plain 403, no page */
function sendPlain403(res) {
  res.status(403).set({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).send('Forbidden');
}
/** THE PROXY's ARRIVAL DOOR (F3): a /proxy/ address is NEVER answered as a top-level document of the hub's origin — a frame (the
 *  Web view) and every sub-request are served as before. The press opens the site at its OWN address (an http(s) one only).
 *  Mounted at '/proxy/' before the package (server.js); `langOf(acceptLanguage)` = src/landing-lang.js landingLang. */
function proxyArrivalDoor(langOf = () => 'en') {
  return function proxyArrival(req, res, next) {
    const a = arrivalOf(req.headers);
    // r11956 W4: NO PROXIED PAGE INSTALLS A WORKER ON THE HUB's ORIGIN (its scope could reach the app page, past this door, for good)
    if (a.dest === 'serviceworker') return sendPlain403(res);
    // r11956 W3: A FRAME FROM ELSEWHERE is refused (a same-site page's frame carries the Lax sign-in); the Web view's own frame and a
    // proxied page's own frames are same-origin
    if (FRAME_DESTS.has(a.dest) && a.elsewhere) return sendPlain403(res);
    if (!a.document) return next();
    const target = String(req.originalUrl || req.url || '').replace(/^\/proxy\//, '');
    let host = '', hostname = '';
    try { const u = new URL(target); if (u.protocol === 'http:' || u.protocol === 'https:') { host = u.host; hostname = u.hostname; } } catch { }
    const lang = langOf(req.headers['accept-language']);
    // r11956 M1: a LOOPBACK target's press is true only where this request reached the hub at a loopback address; otherwise no
    // press, and the words name the road (the Web view; publishing its port)
    if (host && loopbackHost(hostname) && !reachedAtLoopback(req)) return sendArrival(res, arrivalPage({ lang, kind: 'local', target }));
    return sendArrival(res, arrivalPage({ lang, kind: 'proxy', target, host, href: host ? target : '' }));
  };
}
/** r12059 M-b: THE MOUNT's PRESS LEAVES THROUGH ONE REDIRECT OF THE HUB's OWN. A press to the page's own address, its fragment added by
 *  the one script, would be a move inside the same document (the HTML standard's navigate words): nothing fetched, the press does
 *  nothing. So the press is the page's address with this MARK at the end of its query; the hub answers the marked request (the
 *  person's press: same-origin, or the address typed) with a 302 to the same address without the mark — the browser carries the
 *  fragment over it (the Fetch standard: a Location with no fragment keeps the request's) — and the service is asked exactly the
 *  address the person arrived with. The redirect names the request's own path and query (never another path); nothing wider in the
 *  page's policy (the same one script by its hash) */
const PRESS_MARK = 'vs-arrival-press=1';
const withPressMark = (u) => { const s = String(u || ''); return s + (s.includes('?') ? '&' : '?') + PRESS_MARK; };
/** the address `withPressMark` marked, its mark taken off the END of its query (exactly as it was put) → that address, or null */
function pressMarkedOf(u) {
  const s = String(u || '');
  for (const sep of ['&', '?']) if (s.endsWith(sep + PRESS_MARK)) return s.slice(0, -(sep.length + PRESS_MARK.length));
  return null;
}
/** THE PRIVATE MOUNT's ARRIVAL (F3): a top-level document the browser marks as coming from ANOTHER origin gets the hub's page in
 *  words, its press the same address marked (r12059 M-b: then a same-origin request, the person's own act, answered with the one
 *  redirect back to the address); a frame, a sub-request, the person's own typed address and a public mount are served as before (the
 *  caller asks only for a private one). → true when it answered */
function svcArrivalRefused(req, res, langOf = () => 'en') {
  const a = arrivalOf(req.headers);
  const here = String(req.originalUrl || req.url || '');
  const back = pressMarkedOf(here);
  if (!(a.document && a.elsewhere)) {
    // r12071 K2: the press is a GET (or a HEAD): any other method carrying the mark is served as at the base. The guard on the
    // address (ONE slash, never a second or a backslash after it — a browser reads a backslash as a slash) is a BELT: by routing,
    // the mount's own handler answers only an address beginning with the mount's own path
    if (back == null || (req.method !== 'GET' && req.method !== 'HEAD') || !/^\/(?![\/\\])/.test(back)) return false;
    res.status(302).set({ Location: back, 'Cache-Control': 'no-store' }).end();   // r12059 M-b: the press's one hop, back to the arrival's own address
    return true;
  }
  const base = back == null ? here : back;   // the page's words name the address without its mark
  // r12073 (3): the press marks the address AS IT STANDS — an arrival already marked gets two marks, two hops each taking one off;
  // never the page's own address (with a fragment, a move inside the document: a press that does nothing)
  sendArrival(res, arrivalPage({ lang: langOf(req.headers['accept-language']), kind: 'svc', path: base.split('?')[0], href: withPressMark(here) }));
  return true;
}

module.exports = { arrivalOf, arrivalPage, ARRIVAL_WORDS, ARRIVAL_CSP, PRESS_SCRIPT, PRESS_SCRIPT_HASH, PRESS_MARK, withPressMark, pressMarkedOf, FRAME_DESTS, loopbackHost, reachedAtLoopback, proxyArrivalDoor, svcArrivalRefused, crossSiteVerdict, pageVerdict, noPageHeaders, ownOriginOf, normOrigin, WRITES, pressBearer, pressOf, isPress, pageOfUpgrade, ownerPageWhy, foreignPageWhy };
