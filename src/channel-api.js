'use strict';
/**
 * CHANNELS RAW API — THE FENCE (PURE; imports src/channel-acl.js only, PURE → PURE).
 * docs/design-channel-raw-api.md (B-2198). The owner, 2026-10-02: "只需要提供快捷的鉴权透传能力" — VibeSpace keeps NO
 * vendor API mapping. An agent sends a raw call (method + PATH + query/body) through VibeSpace; the server adds the
 * credential's token (never in argv / env / the agent's view), and THIS module is every judgement in between, each a
 * table row with a control (scripts/test-channel-api.mjs):
 *  · THE DECLARED ROW — read through `vendorRowOf(cred)`, the row the credential's OWNER declared and the orchestrator
 *    hands in (an adapter's `api` beside its `apiBearer`, a storage mount's in src/mounts.js; the ONE schema is the
 *    channel registry's `validateApi`): the API hosts (the agent names a PATH, never a URL), the vendor's own API docs,
 *    the TWO tiny lists the design allows (read-by-POST, sensitive) — no path→meaning table beyond them (§4). This
 *    module names NO vendor (test-architecture): adding an integration never edits it.
 *  · the request — method, path, the header allowlist (`Authorization` / `Cookie` / `Host` from the agent refused BY
 *    NAME), the body bound (1 MiB).
 *  · the verdict — tier (channel-acl's `api` field, widen-only) × class (read / write / sensitive) ⇒ run | propose |
 *    refused, and the "always allow this call shape" pattern (never for a sensitive call).
 *  · the response bound (4 MiB, truncation SAID), the response header allowlist.
 *  · the redirect rule (B-fc37): a vendor's 3xx target is a request again, judged by the SAME rows as the call (host,
 *    path, class, sensitive, tier) before anything is sent there — never followed blind, never off the host.
 *  · the budget (per grant per conversation: per-minute + per-day counts) and the audit line (never a body).
 *  · the API log's tail: one credential's lines only, the last n (`logTail`, lane channel-api-log-blank).
 */
const crypto = require('crypto');
const { isUtf8 } = require('buffer');
const { posix } = require('path');
const ACL = require('./channel-acl.js');
const HC = require('./hidden-chars.js');   // PURE: a character that is not drawn as what it does

const METHODS = Object.freeze(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']);
const READ_METHODS = Object.freeze(['GET', 'HEAD']);
const BODY_MAX = 1024 * 1024;              // the agent's request body
const RESPONSE_MAX = 4 * 1024 * 1024;      // the vendor's answer handed on (the rest dropped, the truncation said)
const SENSITIVE_BODY = 256 * 1024;         // a body this large always asks
const PATH_MAX = 2048;
const TIMEOUT_MS = 30e3;
const REDIRECTS_MAX = 5;                   // redirects one call follows, each target judged (B-fc37); one more = api_redirect_loop
const REDIRECT_STATUSES = Object.freeze([301, 302, 303, 307, 308]);   // the statuses whose Location is judged (others answer as is)
const BUDGET_DEFAULT = Object.freeze({ perMin: 30, perDay: 1000 });
const SHOWN_BODY_MAX = 4 * 1024;           // the proposal card shows this much of a body; past it the card says so by number (row B-46db)
const PENDING_MAX = 25;                    // one conversation's proposals waiting on one credential (more = api_budget) — the owner's word (r5735, lane bl-proposals): the card of many's length, and the most one bulk press covers (src/channel-api-group.js PRESS_MAX); was 10

/** THE DECLARED ROW of a credential (`cred.api`): `hosts[0]` is the default, a call may name another of the row
 *  (`--host`), never one outside it; `readByPost` = the vendor's read-by-POST paths; `sensitive` = always a proposal.
 *  A pattern is a RegExp or a string anchored with `^`. A row not of the schema's shape is NO row — the credential has
 *  no raw API (fail closed: a sensitive list that cannot be read never lets a call run unasked). */
const ROWS = new WeakMap();
const asPattern = (p) => (p instanceof RegExp ? p : typeof p === 'string' && p.length > 1 && p.startsWith('^') ? new RegExp(p) : null);
/** B-4e97: the row's `hostScopes` as read — only hosts of the row, each a list of scope strings (a malformed entry is
 *  dropped: that host is then judged reachable, as before the field). */
function hostScopesOf(hs, hosts) {
  const out = {};
  if (hs && typeof hs === 'object' && !Array.isArray(hs)) for (const [h, l] of Object.entries(hs)) if (hosts.includes(h) && Array.isArray(l) && l.length && l.every((x) => typeof x === 'string')) out[h] = Object.freeze(l.slice());
  return Object.freeze(out);
}
/** B-4e97: WHICH DECLARED HOSTS THE HELD TOKEN REACHES — a host its row's `hostScopes` names needs ONE of those scopes;
 *  `held` null (a credential that cannot say its scopes) reaches every host as declared. → {reach, needs: [{host, scopes}]} */
function reachOf(row, held) {
  const hs = (row && row.hostScopes) || {};
  const have = Array.isArray(held) ? new Set(held.map(String)) : null;
  const reach = [], needs = [];
  for (const h of (row && row.hosts) || []) { const want = hs[h]; if (!have || !want || want.some((x) => have.has(x))) reach.push(h); else needs.push({ host: h, scopes: want.slice() }); }
  return { reach, needs };
}
/** B-4e97: a vendor's «your token lacks a scope» answer, read off the STANDARD challenge (RFC 6750 §3: `WWW-Authenticate:
 *  Bearer error="insufficient_scope", scope="a b"`) — never a vendor's body format. → {scopes: [...]} or null; bounded. */
function insufficientScopeOf(challenge) {
  const s = typeof challenge === 'string' ? challenge.slice(0, 4000) : '';
  if (!/\berror\s*=\s*"?insufficient_scope"?/i.test(s)) return null;
  const m = /\bscope\s*=\s*"([^"]{0,2000})"/i.exec(s);
  // a scope NAME only (a URL or a word in the token alphabet, ≤ 200): the vendor's header is peer bytes — anything else is dropped
  return { scopes: m ? m[1].split(/\s+/).filter((x) => /^[A-Za-z0-9._:\/+-]{1,200}$/.test(x)).slice(0, 40) : [] };
}
function vendorRowOf(cred) {
  const a = cred && typeof cred === 'object' ? cred.api : null;
  if (!a || typeof a !== 'object') return null;
  if (ROWS.has(a)) return ROWS.get(a);
  const list = (x) => (Array.isArray(x) ? x : null);
  const hosts = list(a.hosts), docs = list(a.docs), rbp = list(a.readByPost), sen = list(a.sensitive);
  let row = null;
  if (hosts && hosts.length && hosts.every((h) => typeof h === 'string' && /^[a-z0-9.-]+$/.test(h)) && docs && rbp && sen) {
    const r = rbp.map(asPattern), x = sen.map(asPattern);
    if (!r.includes(null) && !x.includes(null)) row = Object.freeze({ label: String(a.label || ''), hosts: Object.freeze([...hosts]), docs: Object.freeze(docs.map(String)), readByPost: Object.freeze(r), methodsInPath: a.methodsInPath === true, sensitive: Object.freeze(x), refresh: typeof a.refresh === 'string' ? a.refresh : null, hostScopes: hostScopesOf(a.hostScopes, hosts) });
  }
  ROWS.set(a, row);
  return row;
}

/** Request headers the agent may set; `Authorization` / `Cookie` / `Host` (and the proxy's) are refused BY NAME —
 *  VibeSpace sets the credential, the agent never does. Anything else unlisted is refused too (named). */
const HEADER_ALLOW = Object.freeze(['content-type', 'accept', 'accept-language', 'if-match', 'if-none-match', 'prefer', 'x-request-id']);
const HEADER_REFUSED = Object.freeze(['authorization', 'cookie', 'host', 'proxy-authorization']);
/** Response headers handed to the agent (never `set-cookie`, never an auth echo). */
const RESPONSE_HEADER_ALLOW = Object.freeze(['content-type', 'content-length', 'etag', 'last-modified', 'retry-after', 'x-request-id', 'link']);

const TIERS = ACL.API_TIERS;
const refuse = (code, error, extra = {}) => ({ ok: false, code, error, ...extra });

/** THE REQUEST. → {ok, req:{method, host, path, query, headers, body(Buffer|null)}} or a named refusal. */
function validateRequest(cred, input = {}) {
  const v = vendorRowOf(cred);
  if (!v) return refuse('api_cred_unsupported', `this credential's kind (${String(cred && cred.kind).slice(0, 40)}) has no raw API in VibeSpace`);
  const method = String(input.method || '').toUpperCase();
  if (!METHODS.includes(method)) return refuse('api_bad_request', `method must be one of ${METHODS.join(' ')}`);
  const host = input.host ? String(input.host).toLowerCase() : v.hosts[0];
  if (!v.hosts.includes(host)) return refuse('api_host_refused', `${host.slice(0, 120)} is not one of this credential's API hosts (${v.hosts.join(', ')}) — give a PATH on one of them`);
  let raw = String(input.path || '');
  if (raw.length > PATH_MAX) return refuse('api_bad_request', `the path is longer than ${PATH_MAX} characters`);
  if (!raw.startsWith('/') || raw.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(raw)) return refuse('api_host_refused', 'give a PATH that starts with one "/" (never a URL — the host is the credential\'s)');
  if (/[\u0000-\u001f\u007f\\@#\s]/.test(raw)) return refuse('api_bad_request', 'the path holds a control character, a space, "\\", "@" or "#"');
  const qi = raw.indexOf('?');
  const query = [];
  if (qi >= 0) { for (const [k, val] of new URLSearchParams(raw.slice(qi + 1))) query.push([k, val]); raw = raw.slice(0, qi); }
  // a dot segment in ANY spelling (`.%2e`, `%2E.`, `%2e` — the URL parser resolves them all): the class is judged on the
  // path as written, so a path the fetch would resolve differently never passes (verify r1 H1)
  if (raw.split('/').some((s) => ['.', '..'].includes(s.replace(/%2e/gi, '.')) || /%2f/i.test(s))) return refuse('api_bad_request', 'the path may not hold "." / ".." segments (encoded or not) or an encoded "/"');
  for (const [k, val] of Array.isArray(input.query) ? input.query : Object.entries(input.query || {})) query.push([String(k), String(val)]);
  const headers = {};
  for (const [k0, val] of Object.entries(input.headers || {})) {
    const k = String(k0).toLowerCase().trim();
    if (HEADER_REFUSED.includes(k)) return refuse('api_header_refused', `the ${k} header is VibeSpace's to set — leave it out (the credential's token is added server-side)`);
    if (!HEADER_ALLOW.includes(k)) return refuse('api_header_refused', `the ${k.slice(0, 60)} header is not passed through (allowed: ${HEADER_ALLOW.join(', ')})`);
    if (/[\r\n]/.test(String(val))) return refuse('api_bad_request', `the ${k} header holds a line break`);
    headers[k] = String(val).slice(0, 512);
  }
  let body = null;
  if (input.body !== undefined && input.body !== null) {
    body = Buffer.isBuffer(input.body) ? input.body : Buffer.from(typeof input.body === 'string' ? input.body : JSON.stringify(input.body), 'utf8');
    if (body.length > BODY_MAX) return refuse('api_body_too_large', `the body is ${body.length} bytes — at most ${BODY_MAX} (1 MiB) passes`);
    if (READ_METHODS.includes(method) && body.length) return refuse('api_bad_request', `${method} carries no body`);
    if (!headers['content-type']) headers['content-type'] = 'application/json';
  }
  return { ok: true, req: { method, host, path: raw, query, headers, body } };
}

/** read | write — GET/HEAD and the vendor's read-by-POST paths read; everything else writes.
 *  B-a2df (主开发 r11624 V1): THE VERB CLASSES A CALL ONLY WHERE THE VENDOR's API IS BUILT SO. A row whose paths NAME METHODS
 *  (`methodsInPath`: a method in the path, its arguments in the query or the body) reads only at the paths its list
 *  names, whatever the verb: a GET or a HEAD of any other path is a WRITE (not known is a write). A row whose API is built on
 *  the verb (REST — its own pages say a GET reads) keeps GET and HEAD as reads. */
function classOf(cred, req) {
  const v = vendorRowOf(cred);
  const listed = () => !!v && v.readByPost.some((re) => re.test(req.path));
  if (READ_METHODS.includes(req.method)) return v && v.methodsInPath && !listed() ? 'write' : 'read';
  if (req.method === 'POST' && listed()) return 'read';
  return 'write';
}
/** r11624 V1: was this call's class judged by its row's LIST (a POST; a GET or a HEAD on a row whose paths name methods)? — then a
 *  refusal or a card of it says where the reads are listed (`readsSay`) */
function listJudged(cred, req) {
  const v = vendorRowOf(cred);
  return !!req && (req.method === 'POST' || (READ_METHODS.includes(req.method) && !!v && v.methodsInPath === true));
}
/** SENSITIVE (always a proposal, never auto, never "always allow"): DELETE, the vendor's path list, a big body, an upload. */
function sensitiveOf(cred, req) {
  const v = vendorRowOf(cred);
  if (req.method === 'DELETE') return 'delete';
  if (v && v.sensitive.some((re) => re.test(req.path))) return 'path';
  if (req.body && req.body.length > SENSITIVE_BODY) return 'large-body';
  if (/^multipart\//i.test(req.headers['content-type'] || '') || /\/upload/i.test(req.path)) return 'upload';
  return null;
}

/** A call SHAPE (for "always allow"): the method + the path with every id-like segment as `*`. An id holds a digit and
 *  no "."; a method name (`chat.postMessage`, `values_batch_update`) is never `*`, and a `:verb` suffix stays (`*:append`
 *  ≠ `*:clear`) — one approved call never stands for another endpoint (verify r1 H2). */
function shapeOf(req) {
  const segs = req.path.split('/').map((s) => { const i = s.indexOf(':'); const head = i >= 0 ? s.slice(0, i) : s; return head && /\d/.test(head) && !head.includes('.') ? `*${i >= 0 ? s.slice(i) : ''}` : s; });
  return `${req.method} ${req.host}${segs.join('/')}`;
}

/**
 * THE VERDICT: tier × class ⇒ `run` | `propose` | a refusal (by name, with the next step).
 * `shapes` = the always-allowed shapes of THIS (credential, conversation) — honoured for a non-sensitive write only.
 * `method` = the agent's own call's, given only where its class was judged by its row's LIST (`listJudged`: a POST; r11624 V1 a GET
 *  or a HEAD on a row whose paths name methods) — its refusal says where the reads are listed (主开发 r11562).
 */
function verdict({ tier, cls, sensitive, shape = null, shapes = [], method = null }) {
  const t = TIERS.includes(tier) ? tier : 'none';
  if (t === 'none') return refuse('api_not_granted', 'this conversation has no API access to that credential — ask the user to grant it in Channels → the account → API access…');
  // 完全信任: a sensitive call RUNS for the principal the owner named (journaled as `write-all`, still under the budget)
  if (sensitive) return t === 'write-all' ? { ok: true, action: 'run', why: 'write-all' } : { ok: true, action: 'propose', why: `sensitive:${sensitive}` };
  if (cls === 'read') return { ok: true, action: 'run', why: 'read' };
  if (t === 'read') return refuse('api_tier_read', `your tier on this credential is ${TIER_SAYS.read} — a write needs the user to widen it to "Read + write" in API access…${method ? ` (${readsSay(method)})` : ''}`);
  if (t === 'write-auto' || t === 'write-all') return { ok: true, action: 'run', why: t };
  if (shape && Array.isArray(shapes) && shapes.includes(shape)) return { ok: true, action: 'run', why: 'always-allowed' };
  return { ok: true, action: 'propose', why: 'write-ask' };
}
/** THE TIER AS AN AGENT READS IT (`api creds` / `api docs` / the refusals) — by name, with what it lets through. */
const TIER_SAYS = Object.freeze({
  read: 'Read (read) — reads run; a write is refused',
  'write-ask': 'Read + write, ask each (write-ask) — every write waits for the user',
  'write-auto': 'Read + write, auto (write-auto) — writes run; a sensitive call (DELETE, a recall, …) still waits for the user',
  'write-all': 'Full trust / 完全信任 (write-all) — writes AND sensitive calls (DELETE, a recall, …) run without asking; still logged, still under the daily cap',
});
/** 主开发 r11562: WHERE A POST READS — said to the agent whose POST was judged a write (refused under Read, or waiting under «ask each»):
 *  the vendor row names each read-by-POST path from the vendor's own page; any other POST is a write (not known is a write) */
const readsSay = (method) => `a ${method} reads only at the paths this credential's API notes list as reads (\`vibespace-channels api docs <cred>\` prints them under fence.readByPost); any other ${method} is a write`;   // r11624 V1: a GET on a row whose paths name methods says the same
const POST_READS_SAY = readsSay('POST');
/** May a card offer "Run and always allow this call shape"? Never for a sensitive call, never for a read. */
const offersAlways = ({ cls, sensitive, method = null }) => method !== 'RCLONE' && cls === 'write' && !sensitive;   // r14130 M2: never for an rclone command in this unit (a shape over a command line swallows words; a person who wants no asking sets «auto»)

/** THE FROZEN REQUEST a proposal carries: what the user approves is what runs (the digest is re-checked at Approve). */
function freeze(req) {
  const f = { method: req.method, host: req.host, path: req.path, query: req.query.map(([k, v]) => [k, v]), headers: { ...req.headers }, body: req.body ? req.body.toString('base64') : null };
  return { ...f, digest: digestOf(f) };
}
function digestOf(f) {
  const canon = JSON.stringify([f.method, f.host, f.path, f.query, Object.keys(f.headers).sort().map((k) => [k, f.headers[k]]), f.body]);
  return crypto.createHash('sha256').update(canon).digest('hex');
}
function thaw(f, kept = null) {
  if (!f) return null;
  // r5729: a body kept in ITS OWN FILE (`bodyFile`, the record holding none) is re-read at the send and checked against the digest
  // the person approved, byte for byte: without its bytes, or with any other, nothing runs
  const g = f.bodyFile ? (Buffer.isBuffer(kept) ? { ...f, body: kept.toString('base64') } : null) : f;
  if (!g || digestOf(g) !== f.digest) return null;   // a record edited after the card was drawn runs NOTHING
  return { method: f.method, host: f.host, path: f.path, query: f.query, headers: { ...f.headers }, body: f.bodyFile ? kept : f.body ? Buffer.from(f.body, 'base64') : null };
}
// r5729 (lane hub-loop-stalls, the owner's incident: a dozen pending upload cards, every Approve lagging): A PROPOSAL's BODY IS NEVER
// DECODED, COPIED OR BELTED BEYOND WHAT A PERSON IS SHOWN. The facts a card draws of it come from these PURE helpers, made once a
// frozen request: its SIZE from the base64's own length (no decode), its KIND (null = text, by the answer belt's own rule — json,
// text, xml, javascript, a form, or no type; else its media type: an upload's multipart, an image … shown as its kind and size,
// never run through a text belt), and the PREFIX that holds the shown text (SHOWN_BODY_MAX UTF-16 units come from at most 3 bytes
// each, + 4 for a character the cut splits: the release's whole-body text, cut to the same length, is the same text)
function bodyKindOf(headers) {
  const ct = String((headers && headers['content-type']) || '');
  if (!ct || /json|text|xml|javascript|x-www-form-urlencoded|yaml|toml|graphql/i.test(ct)) return null;   // r5789 must 1: + yaml, toml, graphql — text a person reads
  return ct.split(';')[0].trim().slice(0, 100) || 'binary';
}
function base64Bytes(b64) { const s = String(b64 || ''); if (!s) return 0; const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0; return Math.floor(s.length / 4) * 3 - pad; }
const SHOWN_PREFIX_BYTES = SHOWN_BODY_MAX * 3 + 4;
/** the base64 PREFIX (whole 4-character groups) that decodes to a body's first SHOWN_PREFIX_BYTES bytes. PURE */
const shownPrefixOf = (b64) => String(b64 || '').slice(0, 4 * Math.ceil(SHOWN_PREFIX_BYTES / 3));
/** row B-46db: THE START OF A TEXT BODY A PERSON IS SHOWN. `prefix` = the body's first SHOWN_PREFIX_BYTES bytes, `bytes` = its whole size.
 *  → `text`: at most SHOWN_BODY_MAX characters, one that is not drawn as what it does standing as its code (src/hidden-chars.js), never
 *  half a character; `cut`: 0 = the whole body stands there, else how many of the body's OWN characters do. PURE */
const BODY_MARKS = Object.freeze({ allowCR: true, allowJoiners: true });   // a text's line ends and an emoji's joiners are what they look like
function shownStartOf(prefix, bytes) {
  const all = prefix.toString('utf8');
  let text = '', n = 0;
  for (const x of HC.revealParts(all.slice(0, SHOWN_BODY_MAX), BODY_MARKS)) {
    const piece = x.code ? `⟦${x.code}⟧` : x.text, room = SHOWN_BODY_MAX - text.length;
    if (x.code && piece.length > room) break;
    text += piece.slice(0, room);
    n += x.code ? (parseInt(x.code.slice(2), 16) > 0xffff ? 2 : 1) : Math.min(piece.length, room);
    if (piece.length > room) break;
  }
  if (n < all.length && /[\ud800-\udbff]$/.test(text)) { text = text.slice(0, -1); n--; }
  return { text, cut: n === all.length && bytes <= prefix.length ? 0 : n };
}
// r5789 must 1 (lane bl-proposals): A BODY IS DRAWN BY WHAT IT IS, PART BY PART. A multipart body (an upload's form) is read ONCE, from its
// bytes, where the hub makes its other facts (its filing, its move — the sha256's own pass, ≤ BODY_MAX): each part's field name, file name,
// declared type and size; a TEXT field (no file name, a text type or none) as its first PART_TEXT_MAX bytes of text — never more decoded,
// and at most SHOWN_BODY_MAX bytes of text over all fields (the card's own bound); a PICTURE by its byte range in the body, its kind
// SNIFFED from its first bytes — PNG, JPEG, GIF or WebP only, never SVG (a picture that can carry script) and never the declared type
// alone; any other part by its kind and size. At most PARTS_MAX parts are listed (the rest counted). PURE (a Buffer in, plain data out).
const PARTS_MAX = 20;
const PART_TEXT_MAX = 1024;
const PART_HEAD_MAX = 4096;   // a part's own header block — longer, and the form is not drawn by its parts
const PICTURE_MAX = 8 * 1024 * 1024;
function pictureKindOf(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0x89 && b.subarray(1, 8).toString('latin1') === 'PNG\r\n\x1a\n') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  const six = b.subarray(0, 6).toString('latin1');
  if (six === 'GIF87a' || six === 'GIF89a') return 'image/gif';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
function boundaryOf(ct) {
  const m = /^\s*multipart\/[a-z0-9.+-]+\s*;(.*)$/i.exec(String(ct || ''));
  const b = m ? /(?:^|;)\s*boundary\s*=\s*(?:"([^"\r\n]{1,70})"|([^\s;"]{1,70}))/i.exec(m[1]) : null;
  return b ? b[1] || b[2] : null;
}
const headField = (head, name) => { const m = new RegExp(`(?:^|\\r\\n)${name}\\s*:\\s*([^\\r\\n]*)`, 'i').exec(head); return m ? m[1].trim() : null; };
const paramOf = (v, name) => { const m = new RegExp(`(?:^|;)\\s*${name}\\s*=\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|([^;\\s]*))`, 'i').exec(String(v || '')); return m ? HC.headAt(m[1] != null ? m[1].replace(/\\(.)/g, '$1') : m[2], 200) : null; };
/** → null (no multipart body, or one whose parts cannot be read as parts) | { parts: [{ n, name, file, kind, size, text?, cut?, m?, signs?, picture?, at? }], more }
 *  (`m` = how many characters of a cut field stand in `text`; `signs`: some of the field's bytes are no text); `ranges` (partTextOf's) is handed each listed part's place in the body */
function bodyPartsOf(headers, buf, ranges = null) {
  const boundary = boundaryOf(headers && headers['content-type']);
  if (!boundary || !Buffer.isBuffer(buf) || !buf.length || buf.length > BODY_MAX) return null;
  const open = Buffer.from(`--${boundary}`, 'latin1'), next = Buffer.from(`\r\n--${boundary}`, 'latin1');
  let at = buf.indexOf(open);
  if (at < 0) return null;
  const parts = []; let more = 0, said = 0, n = 0;
  for (;;) {
    const p = at + open.length;
    if (buf[p] === 0x2d && buf[p + 1] === 0x2d) break;   // the close delimiter
    const lineEnd = buf.indexOf('\r\n', p, 'latin1'), headEnd = lineEnd < 0 ? -1 : buf.indexOf('\r\n\r\n', lineEnd, 'latin1');
    if (headEnd < 0 || headEnd - lineEnd > PART_HEAD_MAX) return null;
    const start = headEnd + 4, end = buf.indexOf(next, headEnd + 2);
    if (end < 0) return null;   // a part with no end: the form is not drawn by its parts
    if (parts.length >= PARTS_MAX) more++;
    else {
      const headRaw = buf.subarray(lineEnd + 2, headEnd), head = `\r\n${headRaw.toString(isUtf8(headRaw) ? 'utf8' : 'latin1')}`, disp = headField(head, 'content-disposition') || '';
      const declared = String(headField(head, 'content-type') || '').split(';')[0].trim().toLowerCase().slice(0, 100) || null;
      const file = paramOf(disp, 'filename') ?? (paramOf(disp, 'filename\\*') != null ? '' : null);
      const size = Math.max(0, end - start), x = { n, name: paramOf(disp, 'name') || '', file, kind: declared, size };
      const isText = file == null && bodyKindOf({ 'content-type': declared || '' }) === null;
      if (ranges) ranges.push({ start, size, isText });
      if (isText) {
        const take = Math.max(0, Math.min(size, PART_TEXT_MAX, SHOWN_BODY_MAX - said));
        x.text = buf.subarray(start, start + take).toString('utf8'); x.cut = take < size; said += take;
        if (x.cut) { x.text = x.text.replace(/\uFFFD+$/, ''); x.m = x.text.length; }   // a character the cut split is not drawn as a broken one
        if (!isUtf8(buf.subarray(start, start + size))) x.signs = true;
      } else {
        const pic = size <= PICTURE_MAX ? pictureKindOf(buf.subarray(start, start + 12)) : null;
        if (pic) { x.picture = pic; x.at = start; }
      }
      parts.push(x);
    }
    n++;
    at = end + 2;
  }
  return parts.length || more ? { parts, more } : null;
}
/** row B-46db: ONE TEXT FIELD of a form, whole — its bytes; null for a picture, a file, a part past PARTS_MAX or one that is not there. PURE */
function partTextOf(headers, buf, n) {
  const ranges = [];
  const x = bodyPartsOf(headers, buf, ranges) ? ranges[n] : null;
  return x && x.isText ? buf.subarray(x.start, x.start + x.size) : null;
}

/** row B-46db: THE CALLS A PERSON'S PAGES AND THE CARDS READ, newest first: the newest OWNER_LIST_MAX, and whatever came after it a call that WAITS or
 *  runs (a press can still run it, and the sweep ends it by its clock) and one that ENDED less than ENDED_LISTED_MS ago: its cards read the list to
 *  tell it (the outcome on its item in For you, the receipt to its agent). `statusOf` = the status its readers are shown while a press lands.
 *  Such a call stays in the RECORD as long (`callStays`: the hub drops the oldest past its newest 200). PURE */
const OWNER_LIST_MAX = 50;
const ENDED_LISTED_MS = 60 * 60 * 1000;
const callStays = (p, now, status = p.status) => status === 'pending' || status === 'running' || now - (Number(p.endedAt || p.decidedAt) || 0) < ENDED_LISTED_MS;
const ownerListed = (list, now, statusOf = (p) => p.status) => [...list].sort((a, b) => b.at - a.at).filter((p, i) => i < OWNER_LIST_MAX || callStays(p, now, statusOf(p)));

/** The URL the ONE fetch site builds — https, the vetted host, the path, the query. */
function urlOf(req) {
  const qs = new URLSearchParams(req.query).toString();
  return `https://${req.host}${req.path}${qs ? `?${qs}` : ''}`;
}

/** A call as the redirect sentences, the card's 技术细节 and the API log name it: method + host + path (never the query —
 *  a vendor's Location may carry a signed one). */
const callText = (req) => `${req.method} ${req.host}${req.path}`.slice(0, 300);
const addressOf = (req) => `${req.method} ${urlOf(req)}`;
/** A body never rides a 303 (it becomes a GET); its content type goes with it. */
const bodyless = (headers) => { const h = { ...headers }; delete h['content-type']; return h; };
/** How much a call can do: a read < a write < a sensitive call. A redirect may never make a call heavier. */
const weightOf = (cls, sensitive) => (sensitive ? 2 : cls === 'write' ? 1 : 0);
/** Why a redirect target was not followed — `resubmit` = a target the user may still choose (重新提交: a new card). */
const REDIRECT_WHY = Object.freeze({
  'off-host': { says: 'it points off the credential\'s host — the credential is never sent to another host', resubmit: false },
  unreadable: { says: 'its address cannot be read', resubmit: false },
  'bad-path': { says: 'its path breaks the fence\'s path rules', resubmit: false },
  tier: { says: 'your tier on this credential does not reach it', resubmit: false },
  approval: { says: 'it would need the user\'s approval', resubmit: true },
  heavier: { says: 'it is a heavier call than the one judged (a read never becomes a write, a write never a sensitive call)', resubmit: true },
});
function unjudged(status, from, to, why, more = '', target = null) {
  const w = REDIRECT_WHY[why];
  const door = w.resubmit ? ` — if it is still wanted, call ${to} yourself (it is judged like any call; on a card the user approved, the user can resubmit it from the card)` : why === 'tier' ? ' — the user widens your tier in Channels → the account → API access…' : '';
  return refuse('api_redirect_unjudged', `the vendor answered ${status} and pointed ${from} at ${to} — not followed: ${w.says}${more ? ` (${more})` : ''}; VibeSpace sent nothing there${door}`, { from, to, why, resubmit: w.resubmit, ...(target ? { target } : {}) });
}

/** THE REDIRECT AS A REQUEST: the Location resolved against the URL that was asked, https on the SAME host, through
 *  validateRequest's own path / header / body rules. 303 makes the call a GET without a body (HEAD stays HEAD); 301 /
 *  302 / 307 / 308 keep the method and the body. → {ok, req} or `api_redirect_unjudged` (nothing is sent there). */
function redirectRequest(cred, req, status, location) {
  const from = callText(req);
  let u;
  try { u = new URL(String(location || '').slice(0, PATH_MAX + 512), urlOf(req)); } catch { return unjudged(status, from, '(an unreadable address)', 'unreadable'); }
  if (u.protocol !== 'https:' || u.host !== req.host || u.username || u.password) return unjudged(status, from, `${u.protocol}//${u.host}${u.pathname}`.slice(0, 300), 'off-host');
  const get = status === 303 && req.method !== 'GET' && req.method !== 'HEAD';
  const v = validateRequest(cred, { method: get ? 'GET' : req.method, host: u.host, path: u.pathname + u.search, headers: get ? bodyless(req.headers) : req.headers, body: get ? null : req.body });
  if (!v.ok) return unjudged(status, from, `${get ? 'GET' : req.method} ${u.host}${u.pathname}`.slice(0, 300), 'bad-path', v.code);
  return { ok: true, req: v.req };
}

/** THE REDIRECT VERDICT (B-fc37) — the SAME judge as the call: the target's class / sensitive / shape through `verdict`
 *  under the tier (+ always-allowed shapes) the caller holds NOW. Followed iff the verdict RUNS it without a card AND it
 *  weighs no more than `call` (the request that was judged, or approved): a redirect never turns a read into a write, a
 *  write into a sensitive call, or one approved request into another. `hops` = redirects followed so far (one more than
 *  REDIRECTS_MAX ⇒ `api_redirect_loop`), `seen` = the chain's addresses (a revisit ⇒ `api_redirect_loop`). A target the
 *  user may still choose rides the refusal as `target` (method, host, path, query, body kept?) for 重新提交. */
function judgeRedirect(cred, { call, req, status, location, tier, shapes = [], hops = 0, seen = [] }) {
  const r = redirectRequest(cred, req, status, location);
  if (!r.ok) return r;
  const to = r.req, from = callText(req), at = callText(to);
  const target = { method: to.method, host: to.host, path: to.path, query: to.query.map(([k, v]) => [k, v]), body: !!to.body };
  const cls = classOf(cred, to), sensitive = sensitiveOf(cred, to);
  const vd = verdict({ tier, cls, sensitive, shape: shapeOf(to), shapes });
  if (!vd.ok) return unjudged(status, from, at, 'tier', vd.code);
  if (vd.action !== 'run') return unjudged(status, from, at, 'approval', sensitive ? `sensitive: ${sensitive}` : 'a write under "ask each"', target);
  const first = call || req;
  if (weightOf(cls, sensitive) > weightOf(classOf(cred, first), sensitiveOf(cred, first))) return unjudged(status, from, at, 'heavier', sensitive ? `sensitive: ${sensitive}` : cls, target);
  if (hops >= REDIRECTS_MAX) return refuse('api_redirect_loop', `the vendor redirected more than ${REDIRECTS_MAX} times (the last: ${from} → ${at}) — stopped; VibeSpace sent nothing more`, { from, to: at, why: 'loop', resubmit: false });
  if (seen.includes(addressOf(to))) return refuse('api_redirect_loop', `the vendor pointed ${from} back at ${at}, already asked in this call — a loop, stopped; VibeSpace sent nothing more`, { from, to: at, why: 'loop', resubmit: false });
  return { ok: true, req: to, why: vd.why };
}
/** 重新提交: the stored redirect `target` of a proposal as a request again (the original's headers and body, or none). */
function retarget(cred, orig, target) {
  const t = target || {};
  return validateRequest(cred, { method: t.method, host: t.host, path: t.path, query: t.query, headers: t.body ? orig.headers : bodyless(orig.headers), body: t.body ? orig.body : null });
}

/** The response bound: ≤ RESPONSE_MAX handed on, the truncation SAID. */
function boundResponse(buf, max = RESPONSE_MAX) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf || ''));
  return b.length > max ? { body: b.subarray(0, max), bytes: b.length, truncated: true } : { body: b, bytes: b.length, truncated: false };
}
function responseHeaders(h) {
  const out = {};
  for (const k of RESPONSE_HEADER_ALLOW) { const val = h && typeof h.get === 'function' ? h.get(k) : h && h[k]; if (val !== null && val !== undefined) out[k] = String(val).slice(0, 1024); }
  return out;
}

/** THE BUDGET of one grant in one conversation: `stamps` = its calls' instants (newest last). */
function budgetCheck(stamps, now, caps = BUDGET_DEFAULT) {
  const perMin = Number(caps && caps.perMin) > 0 ? Number(caps.perMin) : BUDGET_DEFAULT.perMin;
  const perDay = Number(caps && caps.perDay) > 0 ? Number(caps.perDay) : BUDGET_DEFAULT.perDay;
  const list = (Array.isArray(stamps) ? stamps : []).filter((t) => now - t < 86400e3);
  const min = list.filter((t) => now - t < 60e3);
  if (min.length >= perMin) return refuse('api_budget', `this conversation's API budget on the credential is ${perMin} calls a minute and is spent — try again in ${Math.max(1, Math.ceil((min[0] + 60e3 - now) / 1000))} s`, { retryAfterSec: Math.max(1, Math.ceil((min[0] + 60e3 - now) / 1000)) });
  if (list.length >= perDay) return refuse('api_budget', `this conversation's API budget on the credential is ${perDay} calls a day and is spent`, { retryAfterSec: Math.max(1, Math.ceil((list[0] + 86400e3 - now) / 1000)) });
  return { ok: true, left: { minute: perMin - min.length - 1, day: perDay - list.length - 1 }, stamps: list };
}

/** THE AUDIT LINE — who, what, how it went; the query's KEYS only and NEVER a body (a body's size + sha256 at most). */
function auditLine({ at, principal, conv, cred, req, status = null, bytes = 0, ms = 0, verdict: vd, code = null, proposal = null, by = null, bodySha = null, trust = null, sensitive = null, redirect = null }) {
  return {
    at, cred, principal: principal ? { kind: principal.kind, id: String(principal.id || '').slice(0, 256), name: principal.name ? String(principal.name).slice(0, 200) : null } : null,
    conv: conv ? String(conv).slice(0, 128) : null,
    method: req ? req.method : null, host: req ? req.host : null, path: req ? String(req.path).slice(0, PATH_MAX) : null,
    queryKeys: req ? [...new Set((req.query || []).map(([k]) => String(k).slice(0, 80)))] : [],
    status, bytes, ms, verdict: vd, code, proposal, by, bodySha,
    // a sensitive call that ran under 完全信任 says so on its line (the owner sees what ran without a card)
    ...(trust === 'write-all' ? { trust, sensitive: sensitive ? String(sensitive).slice(0, 40) : null } : {}),
    // a redirect the fence did not follow: where the vendor pointed (method + host + path, never a query) and why (B-fc37)
    ...(redirect && redirect.to ? { redirect: { to: String(redirect.to).slice(0, 300), why: String(redirect.why || '').slice(0, 20) } } : {}),
  };
}

/** THE API LOG'S TAIL (lane channel-api-log-blank) — the last `n` lines OF ONE credential, oldest first, over the rows
 *  the ORCH read (a bounded tail of data/channels/<cred>/api.ndjson): a line naming another credential (two ids that
 *  share a file name — `acct:1` and `acct_1` — or a hand-edited file) is never one of them; `principal` = one
 *  conversation's own lines (the agent's `api log`). n is clamped to 1…LOG_TAIL_MAX. */
const LOG_TAIL_MAX = 500;
function logTail(rows, { cred, n = 50, principal = null } = {}) {
  const k = Math.floor(Number(n));
  const want = Math.max(1, Math.min(LOG_TAIL_MAX, Number.isFinite(k) ? k : 50));
  const out = [];
  for (let i = (Array.isArray(rows) ? rows.length : 0) - 1; i >= 0 && out.length < want; i--) {
    const l = rows[i];
    if (!l || typeof l !== 'object' || l.cred !== cred) continue;
    if (principal && !(l.principal && l.principal.id === principal.id)) continue;
    out.push(l);
  }
  return out.reverse();
}

/** ALL AGENTS (principal {kind:'everyone', id:'*'}, the access row's one spelling): the tier under everyone is Read at
 *  most by default — a write tier for every agent needs its own click (`allWrite`, the dialog's "Let every agent write
 *  through this account" tick, said on the dialog next to the All row). */
const EVERYONE_TIER = 'read';
/** THE TIER ROW the API access dialog writes — channel-acl's grant shape with an `api` tier (widen-only, the owner's). */
function apiGrant({ principal, cred, tier, perDay = null, at = null, by = 'user', allWrite = false }) {
  if (/^agent:/.test(String(by))) throw new Error('channel-api.apiGrant: a tier is the user\'s to set — an agent cannot widen its own');
  if (!TIERS.includes(tier)) throw new Error(`channel-api.apiGrant: tier must be ${TIERS.join('|')}`);
  if (tier === ACL.API_NAMED_ONLY && !(principal && principal.kind === 'agent')) throw new Error('channel-api.apiGrant: write_all_named_only — Full trust (write-all) names ONE agent or conversation; a group or All agents go up to Read + write, auto');
  if (principal && principal.kind === 'everyone' && TIERS.indexOf(tier) > TIERS.indexOf(EVERYONE_TIER) && allWrite !== true) throw new Error('channel-api.apiGrant: All agents stay at Read unless you tick "Let every agent write through this account" — a write tier for everyone needs its own click');
  const v = ACL.validateGrant({ principal, scope: { kind: 'adapter', id: cred }, level: 'hidden', origin: 'api', at, by, api: tier });
  if (!v.ok) throw new Error(`channel-api.apiGrant: ${v.error}`);
  return { ...v.grant, ...(Number(perDay) > 0 ? { perDay: Math.min(100000, Math.floor(Number(perDay))) } : {}) };
}

// ── B-3774 (b), lane lg-providers (主开发 r7855): THE STREAMED READ — a READ call whose answer the hub KEEPS as a file (never handed as
//    text toward the model; the agent reads it by the attachment verb's own road), bounded by the person's size for files fetched by
//    themselves (channels.attachmentAutoMB: Off = no streamed read). ONE call an ask: a stream cut, broken or refused keeps nothing and
//    is never asked again by itself. Its deadlines (never a timer that asks again): the vendor's head within the call's own 30 s, and a
//    body that sends nothing for STREAM_IDLE_MS is broken.
const STREAM_IDLE_MS = 30e3;
// B-3774 (b)'s full round, MUST 1 (主开发 r9037): a streamed read's WHOLE time is bounded too — the hub ends it at STREAM_TOTAL_MS and says
// so by name (nothing kept), so the CLI's own budget for the streamed call (data/bin/vibespace-channels STREAM_CALL_MS, larger by a
// margin: test-channel-api-stream pins the two) always meets the hub's answer, never its own expiry
const STREAM_TOTAL_MS = 50 * 60e3;
// r9198 (5): THE MARGIN the CLI's budget keeps over the hub's whole bound (the suite pins STREAM_CALL_MS − STREAM_TOTAL_MS ≥ it). The whole
// bound counts from the ASK's start, so the token, the head (ONE 30 s deadline over every redirect hop) and the conversation's link are
// inside it; what falls in the margin is THE LANDING alone, after the last byte: the file's one sync (bounded by the disk alone — no
// constant can pin it; said, not measured), its rename and its record (one small write each), the index's save and at most ONE entry let go
// (the index grows by one a landing; its own entry never goes)
const STREAM_LAND_MARGIN_MS = 5 * 60e3;
const STREAM_NAME_MAX = 120;
const MB_BYTES = 1048576;
const sizeWords = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(1)} GB` : `${Math.max(1, Math.round(b / MB_BYTES))} MB`);
/** May this call be kept as a file? → null, or the refusal by name (nothing is sent either way). `cls` = classOf; `bound` = bytes
 *  (Infinity = «No limit»; 0 = Off). */
function streamRefusal(cls, bound) {
  if (cls !== 'read') return refuse('api_stream_write', 'only a read (GET or HEAD) is kept as a file — a call that writes never streams; nothing was sent');
  if (!(Number(bound) > 0)) return refuse('api_stream_off', 'fetching files by themselves is Off in Settings (Channels: «Fetch attachments by themselves up to»), and that size is also the most an agent\'s streamed read may keep — nothing was sent; the user can raise it there');
  return null;
}
/** A body past the bound: its words (`stated` = the vendor's own Content-Length, or null when the body itself went past). */
function streamTooLarge(bound, { stated = null, received = null } = {}) {
  const over = `the ${sizeWords(bound)} the user set for files fetched by themselves — nothing was kept; the user can raise that size in Settings`;
  return refuse('api_stream_too_large', Number(stated) > 0 ? `the vendor says the file is ${sizeWords(Number(stated))}, over ${over}` : `the file ran past ${over}`, { bound, ...(Number(received) > 0 ? { received: Number(received) } : {}) });
}
/** B-a64a's third part (lane lg-providers, 主开发 r9196 / r9269): WHILE TASK GROUPS ARE HELD UNREAD, a call that reads no tier is
 *  refused BY NAME — never the revoke's word — and the SAME for any credential id (one that names no credential, one held through no
 *  group, one held through a group: no oracle while the membership cannot be read). A refused act loses nothing: it is judged again by
 *  itself once they read. Past GROUPS_UNREAD_BOUND_MS of one conversation's unread spell (its clock read at its calls only, in memory:
 *  a hub start carries none) the refusal is its own closed code, which tells an agent to stop trying. */
const GROUPS_UNREAD_BOUND_MS = 60e3;
function groupsUnreadNow() {
  return refuse('groups_unreadable', 'Task Groups cannot be read right now, so access that depends on one could not be judged — nothing ran; it is judged again by itself once they read: try again in a minute');
}
function groupsUnreadBound() {
  return refuse('api_groups_unread_bound', `whether this conversation still holds access to that credential could not be read for ${Math.round(GROUPS_UNREAD_BOUND_MS / 1000)} s — the Task Groups' folder could not be read; nothing ran. Stop trying it now: it is judged again by itself once they read, and your always-allowed calls are kept`);
}
/** B-a64a's follow (主开发 r9318 (1)): A CALL THAT ALREADY REACHED THE VENDOR is never told «nothing ran» — where the tier is asked again
 *  AFTER the vendor answered (after the fetch, after the bounded read, on the streamed road, after the run) and Task Groups are held, the
 *  reply keeps its code (groups_unreadable, or the bound's) and says this instead: a repeat could do it twice */
const GROUPS_UNREAD_WITHHELD = 'the call reached the vendor, but its answer is withheld: Task Groups cannot be read right now, so whether this conversation still holds access to that credential could not be judged — do not repeat it blindly: once they read, check first whether it took effect';
/** A body that did not finish within the read's whole bound (`ms`): its words (nothing kept). */
function streamTooSlow(ms, { received = null } = {}) {
  return refuse('api_stream_slow', `the file did not finish coming within ${Math.round(Number(ms) / 60e3)} minutes — nothing was kept; the vendor answered too slowly for one read`, Number(received) > 0 ? { received: Number(received) } : {});
}
/** The kept file's NAME (shown to the agent; the path on disk is the hub's own) and type, from the vendor's answer and the call. */
function keptNameOf(req, headers) {
  const get = (k) => (headers && typeof headers.get === 'function' ? headers.get(k) : headers && headers[k]) || '';
  const cd = String(get('content-disposition'));
  let name = '';
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(cd);
  if (star) { try { name = decodeURIComponent(star[1].trim()); } catch { name = ''; } }
  if (!name) { const plain = /filename\s*=\s*"?([^";]+)"?/.exec(cd); if (plain) name = plain[1].trim(); }
  if (!name) { const seg = String((req && req.path) || '').split('?')[0].split('/').filter(Boolean).pop() || ''; try { name = decodeURIComponent(seg); } catch { name = seg; } }
  name = name.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, '_').replace(/^\.+/, '').trim().slice(0, STREAM_NAME_MAX) || 'body';
  const mime = String(get('content-type')).split(';')[0].trim().toLowerCase().slice(0, 100) || 'application/octet-stream';
  return { name, mime };
}

// ═══ B-1e09 (主开发 r14128 / r14129): A CONNECTED STORAGE USED DIRECTLY — rclone over the storage's own remote ═══
// THE HUB PASSES THE SIGN-IN THROUGH: the agent hands an rclone command as rclone takes it; the hub runs ONE child with the storage's
// own remote in its environment. These lists are the door's whole map of rclone: every command of the pinned version in exactly ONE
// class; every flag passes except a short list refused by name (no allow list: a closed list of flags would stop ordinary uses every
// day and still prove nothing against an agent that means harm).
const RCLONE_VERSION = 'v1.76.1';
const RCLONE_READ = Object.freeze(['about', 'cat', 'check', 'checksum', 'cryptcheck', 'cryptdecode', 'hashsum', 'help', 'listremotes', 'ls', 'lsd', 'lsf', 'lsjson', 'lsl', 'md5sum', 'sha1sum', 'size', 'tree', 'version']);
/** the write class. copy / copyto whose source is on the storage and whose destination is not are a DOWNLOAD (a read by its form, `rcloneClassOf`; the PLACE it lands in is the hub's to judge) */
const RCLONE_CHANGE = Object.freeze(['copy', 'copyto', 'copyurl', 'mkdir', 'move', 'moveto', 'touch']);
/** always asks unless Full trust. settier (r14129 (4)): it can make files unreadable until restored and changes what the person pays;
 *  move / moveto join this class when the storage's copy LEAVES the storage (`rcloneClassOf`) */
const RCLONE_SENSITIVE = Object.freeze(['archive', 'backend', 'bisync', 'cleanup', 'convmv', 'dedupe', 'delete', 'deletefile', 'index', 'link', 'purge', 'rmdir', 'rmdirs', 'settier', 'sync']);   // 主开发 r15229 (3), new since v1.70: archive (it lists, but also creates and extracts: the class goes by the first word), convmv (renames whole folders in place), index (writes pages over what stands there)
const RCLONE_REFUSED = Object.freeze({
  authorize: 'it handles a sign-in: nothing of the storage is used by it (VibeSpace supplies the saved sign-in)',
  config: 'it handles a config: nothing of the storage is used by it (VibeSpace supplies the storage as its remote)',
  obscure: 'it handles a password for a config: nothing of the storage is used by it',
  mount: 'a mount, not one command (the storage\'s folder is its mount)', nfsmount: 'a mount, not one command (the storage\'s folder is its mount)',
  serve: 'a server, not one command', rcd: 'a server, not one command', gui: 'a server, not one command', rc: 'it drives a server, not the storage', ncdu: 'a screen, not one command (size or lsjson answer the same question)',
  selfupdate: 'it replaces the program',
  rcat: 'it reads a stream the door does not hand — write the file to a local path, then copy it',
  completion: 'not a use of the storage', gendocs: 'not a use of the storage', gitannex: 'not a use of the storage', test: 'not a use of the storage',
});
const RCLONE_COMMANDS = Object.freeze([...RCLONE_READ, ...RCLONE_CHANGE, ...RCLONE_SENSITIVE, ...Object.keys(RCLONE_REFUSED)].sort());
const RCLONE_RUNS_A_PROGRAM = 'it runs a program with the storage\'s saved sign-in in its environment';
const RCLONE_RUNS_A_STEP = `${RCLONE_RUNS_A_PROGRAM}: do that step yourself, before or after the command`;   // a program that changes names or metadata; the others are no step
// READ in backend/s3/s3.go at v1.69.3 and v1.76.1: with env_auth and no keys the file goes to the AWS library, which starts the `credential_process` it names
const RCLONE_READS_A_PROGRAM = 'the file it names can name a program, which would run with the storage\'s saved sign-in in its environment';
const RCLONE_OWN_FILES = 'it names a place on this machine for files of rclone\'s own; no command here needs it';
/** flags refused by name, each with its reason; `--rc…`, `--metrics…` and `--dump…` by their heads */
const RCLONE_FLAG_REFUSED = Object.freeze({
  '--config': 'the storage is the remote VibeSpace supplies; a config of yours is not read here',
  '--password-command': 'it would run a program to unlock a config; there is none here',
  '--dump': 'it can print the sign-in', '--s3-sdk-log-mode': 'it can print the sign-in', '--rc': 'it starts a server beside the command', '--metrics': 'it starts a server beside the command',
  // 主开发 r15229 (3), READ in the vendor's source at v1.69.3 and v1.76.1: the flags with which rclone starts another program (its child has the
  // command's whole environment). `--name-transform` (since v1.70) is refused only where it names one (RCLONE_TRANSFORM_RUNS)
  '--metadata-mapper': RCLONE_RUNS_A_STEP, '--webdav-bearer-token-command': RCLONE_RUNS_A_PROGRAM, '--sftp-ssh': RCLONE_RUNS_A_PROGRAM, '--s3-shared-credentials-file': RCLONE_READS_A_PROGRAM,
  '-i': 'it asks on a terminal; this run has none (no input is handed)', '--interactive': 'it asks on a terminal; this run has none (no input is handed)',
  // r14146 R6 (MEASURED by the coordinator on v1.69.3: at -vv rclone logs every value of the environment's remote): the stderr road
  // keeps -v and -vv, filtered; a log written anywhere else is read by no filter
  '--log-file': 'the log of a run comes back as its stderr, filtered: a log file would hold the saved sign-in in plain text at the debug level',
  '--syslog': 'the log of a run comes back as its stderr, filtered: the system log would hold the saved sign-in in plain text at the debug level',
  '--log-systemd': 'the log of a run comes back as its stderr, filtered: the system journal would hold the saved sign-in in plain text at the debug level',
  '--cpuprofile': RCLONE_OWN_FILES, '--memprofile': RCLONE_OWN_FILES, '--cache-dir': RCLONE_OWN_FILES, '--temp-dir': RCLONE_OWN_FILES,   // row B-b9e9, 主开发 r16409
});
/** …and refused where the command READS, a download among them (row B-b9e9, 主开发 r16409): the flags by which it writes a report or its result into a file of
 *  this machine. READ in the vendor's source at v1.76.1 (cmd/hashsum, cmd/tree, fs/operations/logger.go, which check, checksum, cryptcheck, copy and copyto
 *  share): each creates the file it names, or empties the one that stands there. In a report's flag «-» is stdout and is taken; the other two know no such word.
 *  A command that is a change by its FORM keeps them: a person let it run (a download that is one by its place does not: this list is read first). tree's short form is `-o`, alone or at the end of a cluster of its switches (`-ao file`). */
const RCLONE_REPORT_FLAGS = Object.freeze(['--combined', '--dest-after', '--differ', '--error', '--match', '--missing-on-dst', '--missing-on-src']);
const RCLONE_REPORT_WHY = 'it writes a file of its own on this machine, at a place that is not judged: write - for its value and the report comes back on stdout (up to 4 MiB), or leave the flag out';
const RCLONE_RESULT_WHY = 'it writes a file on this machine, at a place that is not judged: leave the flag out, and the result comes back on stdout (up to 4 MiB; for more, ask for one narrower path at a time)';
/** why a copy FROM the storage is no download by its form: what to write instead (the agent would else ask its user for a wider access) */
const RCLONE_FORM = Object.freeze({
  order: 'write the paths right after the command and the flags after them: before them stands a flag that is not read here, and its value could be the next word, so which words are the paths is not told',
  colon: 'its destination holds a colon, so it can be another remote: a download goes to a local path without one',
  backup: 'its --backup-dir holds a colon, so it can be another remote: give it a local path without one',
});
const RCLONE_TREE_WHY = `${RCLONE_RESULT_WHY}. A filter's value that begins like -o is written joined (--exclude=-old)`;
const RCLONE_FILE_FLAG = Object.freeze({ ...Object.fromEntries(RCLONE_REPORT_FLAGS.map((f) => [f, RCLONE_REPORT_WHY])), '--output-file': RCLONE_RESULT_WHY, '--output': RCLONE_RESULT_WHY });
const RCLONE_TREE_OUT = /^-[a-eg-np-zA-Z]*o/;   // every short switch of tree but -o, and every one of rclone's own but -f (a filter), takes no value
/** the settings of a storage that a remote's own word, or an option of `backend`, may not carry: each does what its flag above does */
const RCLONE_SETTING_REFUSED = Object.freeze({ bearer_token_command: RCLONE_RUNS_A_PROGRAM, ssh: RCLONE_RUNS_A_PROGRAM, shared_credentials_file: RCLONE_READS_A_PROGRAM, sdk_log_mode: RCLONE_FLAG_REFUSED['--s3-sdk-log-mode'] });
// ── r15567 / r16159 / r16166: THIS STORAGE's SAVED SIGN-IN GOES TO THIS STORAGE's ADDRESS ──
// READ in the vendor's source at v1.76.1: rclone takes a setting from the remote's own word first, then from a flag, and only then from what the hub hands it
// (kb-file-structure «src/channel-api.js»: the whole order). So what names another place is refused in all three forms it can be written in (a flag, a word,
// an option of `backend`): by the END of its name, and by the names below, whose end does not say it. A mistake's guard, never a wall (the limits say so).
const RCLONE_PLACE_ENDS = Object.freeze(['url', 'host', 'hostname', 'port', 'endpoint', 'server', 'proxy', 'address', 'addr', 'namenode', 'socket']);
const RCLONE_PLACE_END = new RegExp(`(?:^|[-_])(?:${RCLONE_PLACE_ENDS.join('|')})$`, 'i');
const RCLONE_OWN_REMOTE = 'a storage of your own is written in the command as a remote of its own, like :webdav,url="https://…":';
const RCLONE_ELSEWHERE = `it can send this storage's saved sign-in to another address (${RCLONE_OWN_REMOTE})`;
const RCLONE_ANOTHER = `it would put another storage in the place of this one (${RCLONE_OWN_REMOTE})`;
/** settings that move the place and do not end so → why (written in a remote's own word, or as an option of `backend`) */
const RCLONE_PLACE_SETTING = Object.freeze({
  type: `it would hand this storage's saved sign-in to another kind of storage, which has an address of its own (${RCLONE_OWN_REMOTE})`,
  vendor: 'one vendor\'s sign-in is asked for at a page of its own: the saved user and password would go there, not to this storage',
  auth_redirect: 'it keeps the saved sign-in across a redirect: the server would name the address it goes to',
  role_arn: 'the request for a role is signed with the saved keys and goes to Amazon, whoever this storage belongs to',
  remote: RCLONE_ANOTHER, remotes: RCLONE_ANOTHER, upstreams: RCLONE_ANOTHER,   // alias, crypt, union and the like
  auth: RCLONE_ELSEWHERE, site: RCLONE_ELSEWHERE, upload_prefix: RCLONE_ELSEWHERE, connection_string: RCLONE_ELSEWHERE,   // swift, filescom, cloudinary, azureblob and azurefiles
  // jottacloud's two (`tokenURL`, `configVersion`: where the sign-in is renewed), sugarsync's folder (an address), netstorage's (written in front of the host), the two Azure kinds' (this machine)
  tokenurl: RCLONE_ELSEWHERE, configversion: RCLONE_ELSEWHERE, root_id: RCLONE_ELSEWHERE, protocol: RCLONE_ELSEWHERE, use_emulator: RCLONE_ELSEWHERE,
});
const RCLONE_PLACE_FLAG = Object.freeze({
  '--webdav-vendor': RCLONE_PLACE_SETTING.vendor, '--webdav-auth-redirect': RCLONE_PLACE_SETTING.auth_redirect, '--s3-role-arn': RCLONE_PLACE_SETTING.role_arn,
  // rclone's own error text advises this one, so somebody will meet the refusal: it says what to do instead
  '--allow-https-downgrade': 'the saved sign-in would follow a redirect from https to http, readable on the way (rclone\'s own words advise this flag): tell the user, who can save the address this storage answers at over https',
  '--swift-auth': RCLONE_ELSEWHERE, '--filescom-site': RCLONE_ELSEWHERE, '--cloudinary-upload-prefix': RCLONE_ELSEWHERE, '--azureblob-connection-string': RCLONE_ELSEWHERE, '--azurefiles-connection-string': RCLONE_ELSEWHERE,
  '--jottacloud-tokenURL': RCLONE_ELSEWHERE, '--jottacloud-configVersion': RCLONE_ELSEWHERE, '--sugarsync-root-id': RCLONE_ELSEWHERE, '--netstorage-protocol': RCLONE_ELSEWHERE, '--azureblob-use-emulator': RCLONE_ELSEWHERE, '--azurefiles-use-emulator': RCLONE_ELSEWHERE,
  '--koofr-provider': RCLONE_ELSEWHERE,   // another provider's address in the place of the saved one
  '--zoho-region': RCLONE_ELSEWHERE,   // its region is the END of the address (accounts.zoho.<region>), so any word there is another party's
});
const RCLONE_SPELLING = 'a flag of rclone is written in small letters and dashes';
/** rclone's flags are in small letters but these two (jottacloud's settings hold a capital) */
const RCLONE_CAPITAL_FLAGS = Object.freeze(Object.keys(RCLONE_PLACE_FLAG).filter((f) => /[A-Z]/.test(f)));
/** …and the flags that end so and are LET THROUGH → why */
const RCLONE_PLACE_KEPT = Object.freeze({ '--s3-download-url': 'a file is asked for there with no signature at all', '--s3-use-accelerate-endpoint': 'a yes or no: the vendor\'s own address' });
/** a region is one of the vendor's own addresses, and an account of the two Azure kinds is the first piece of one (https://<account>.blob.core.windows.net) — as
 *  long as it is letters, digits and dashes. qingstor's zone is held the same way: its library takes it, and that one is not read here */
const RCLONE_PIECE_FLAG = /^--(?:[a-z0-9]+-region|azure(?:blob|files)-account|qingstor-zone)$/, RCLONE_PIECE = /^[A-Za-z0-9-]*$/;
const RCLONE_PIECE_WHY = 'a region, a zone or an account is letters, digits and dashes here; any other word could name another address';
/** …three of these as settings, and S3's provider (its habits there, another address in koofr): a remote's word does not say its kind, a flag does */
const RCLONE_AS_A_FLAG = Object.freeze({ provider: '--s3-provider', region: '--s3-region or --onedrive-region', download_url: '--s3-download-url', use_accelerate_endpoint: '--s3-use-accelerate-endpoint' });
/** why a flag is refused for the place it names, or null (`value`: what is joined to it, or null) */
function rcloneFlagPlace(name, value) {
  if (Object.hasOwn(RCLONE_PLACE_FLAG, name)) return RCLONE_PLACE_FLAG[name];
  if (RCLONE_PIECE_FLAG.test(name)) return value === null || RCLONE_PIECE.test(value) ? null : RCLONE_PIECE_WHY;
  return name.startsWith('--') && RCLONE_PLACE_END.test(name) && !Object.hasOwn(RCLONE_PLACE_KEPT, name) ? RCLONE_ELSEWHERE : null;
}
/** the same of a setting written in a remote's word or as an option of `backend` */
function rcloneSettingPlace(key, value = '') {
  const k = key.toLowerCase();
  if (k === 'account' || k === 'zone') return RCLONE_PIECE.test(value) ? null : RCLONE_PIECE_WHY;
  if (Object.hasOwn(RCLONE_PLACE_SETTING, k)) return RCLONE_PLACE_SETTING[k];
  if (Object.hasOwn(RCLONE_AS_A_FLAG, k)) return `the kind of storage is not read here, and such a name can be another address in one of them: write it as a flag (${RCLONE_AS_A_FLAG[k]}), where it is judged as one`;
  return RCLONE_PLACE_END.test(k) ? RCLONE_ELSEWHERE : null;
}
/** r14146 R2 (b): the commands whose stdout IS their result — a run of one is ENDED at the output's cut (the answer says what to do);
 *  every other command goes on past it (a long copy that prints its progress is never ended for its output) */
const RCLONE_RESULT_ON_STDOUT = Object.freeze(['cat', 'ls', 'lsd', 'lsf', 'lsjson', 'lsl', 'tree', 'hashsum', 'md5sum', 'sha1sum']);
/** rclone's single-letter switches that take no value: a cluster of only these that holds `i` asks on a terminal (`-vi`) */
const RCLONE_BOOL_SHORT = 'PvqniIcuLlxMR';
const RCLONE_ARGS_MAX = 256, RCLONE_ARG_MAX = 4096, RCLONE_LINE_MAX = 64 * 1024;
/** the listings that recurse by default (measured): with no depth given they get one, and the answer says so */
const RCLONE_DEEP_LISTINGS = Object.freeze(['ls', 'lsl', 'tree']);
const RCLONE_DEPTH_FLAGS = Object.freeze(['--max-depth', '--level', '--recursive', '-R']);   // tree's own depth word is --level
const flagNameOf = (a) => { const i = a.indexOf('='); return i > 0 ? a.slice(0, i) : a; };
/** `--name-transform [file,|dir,|all,]command=<program>`: a program for every name (rclone takes the word in any case) */
const RCLONE_TRANSFORM_RUNS = /(?:^|,)\s*command\s*(?:=|$)/i;
/** THE SETTINGS WRITTEN IN A REMOTE'S OWN WORD, as rclone reads one (fs/fspath Parse): `name,key=value,key="value":path`, a quote inside doubled.
 *  → { name, settings: [[key, value]], path: what stands behind the closing colon, or null }; no settings for a local path (no colon in it), a plain
 *  `name:path` or a web address (a `/` or a `:` before the first comma). */
function readRemote(word) {
  if (!word.includes(':')) return { name: '', settings: [], path: null };
  const out = [], n = word.length;
  let i = word[0] === ':' ? 1 : 0;
  while (i < n && !':,/\\'.includes(word[i])) i++;
  const name = word.slice(0, i);
  while (word[i] === ',') {
    let j = i + 1, key = '', value = '';
    while (j < n && !':,='.includes(word[j])) key += word[j++];
    if (word[j] === '=') {
      const q = word[++j];
      if (q === '"' || q === "'") {
        for (j++; j < n; j++) { if (word[j] !== q) value += word[j]; else if (word[j + 1] === q) { value += q; j++; } else { j++; break; } }
      } else while (j < n && !':,'.includes(word[j])) value += word[j++];
    } else value = 'true';
    out.push([key, value]);
    i = j;
  }
  return { name, settings: out, path: word[i] === ':' ? word.slice(i + 1) : null };
}
// ── r16166's round: A REMOTE THAT STANDS ON ANOTHER ONE ──
// READ at v1.76.1: these kinds join their own path to the remote behind them (crypt and chunker change it first), and what comes out is PARSED AGAIN as a remote
// (fs/fspath JoinRootPath). `:alias,remote=.:VS,url=…:` so opens «VS,url=…:», which stands in no word of the command. THE RULE: the inner remote stands WHOLE in
// the word's own setting, a path from the root or a remote that THE PROGRAM can parse: a name and setting names in its own letters, a closing colon. The join keeps
// such a one letter for letter up to its colon, and makes the path behind it absolute first, so that no `..` in the path climbs out (path.go makeAbsolute):
// nothing opens that was not read here. One it cannot parse it would clean as a plain path. None written = refused too (crypt, hasher and cache would open their
// path alone, archive take it for the remote, a union its old setting `remotes`).
const RCLONE_STANDS_ON = Object.freeze(['alias', 'archive', 'cache', 'chunker', 'compress', 'crypt', 'hasher', 'union']);
const RCLONE_STANDS_ON_WORD = new RegExp(`^:(${RCLONE_STANDS_ON.join('|')})[,:]`, 'i'), RCLONE_STANDS_ON_FLAG = new RegExp(`^--(${RCLONE_STANDS_ON.join('|')})-(?:remote|upstreams)$`);
/** a remote's name (a kind's behind a colon) and a setting's, in the letters rclone parses: path.go configNameRe and isConfigParam. A name that ends in a dash is
 *  refused though it takes some */
const RCLONE_NAME = /^:?[\w\p{L}\p{N}.+@](?:[\w\p{L}\p{N}.+@ -]*[\w\p{L}\p{N}.+@])?$/u, RCLONE_KEY = /^[0-9A-Za-z_.]+$/;
function wholeRemote(w) {
  if (/(?:^|[/:])\.\.(?:[/:]|$)/.test(w)) return false;
  const { name, settings, path: rest } = readRemote(w);
  return w[0] === '/' || (rest !== null && RCLONE_NAME.test(name) && settings.every(([k]) => RCLONE_KEY.test(k)));
}
/** the value of the setting that names what a remote of this kind stands on. archive cuts its own by the length of a CLEANED copy: there it is a
 *  plain one, with no settings and nothing to clean */
function innerWhole(kind, value) {
  if (kind === 'union') { const items = listItems(value); return items.length > 0 && items.every(wholeRemote); }
  return wholeRemote(value) && (kind !== 'archive' || (!readRemote(value).settings.length && posix.normalize(value) === value));
}
/** the kind of a word that stands on another remote and does not name it whole, or null */
function halfInner(word, settings) {
  const kind = ((RCLONE_STANDS_ON_WORD.exec(word) || [])[1] || '').toLowerCase(), given = kind ? settings.filter(([k]) => k === (kind === 'union' ? 'upstreams' : 'remote')) : [];
  return kind && !(given.length > 0 && given.every(([, v]) => innerWhole(kind, v))) ? kind : null;
}
const innerForm = (kind) => (kind === 'union' ? 'upstreams="VS:folder /srv/folder"' : kind === 'archive' ? 'remote="VS:folder/x.zip"' : 'remote="VS:folder"');
const innerWhy = (kind) => `the remote it stands on is not written whole${kind === 'archive' ? ' and plain' : ''}. rclone joins the path to it and reads the two again, so half a remote could come out as another one, with settings of its own. Write it whole in the same word, ${innerForm(kind)}: a name with its colon${kind === 'archive' ? ' and no settings' : ''}, or a path from the root, with no «..» in it${kind === 'archive' ? ', no «//» and no «/./»' : ''}`;
/** a name rclone can read a remote by (its own characters, no colon first): what the hub handed answers to such a name */
const RCLONE_NAMED = /^[\w\p{L}\p{N}.+@ -]+,/u;
/** the flags whose value is a LIST of remotes (a combine's; a union's is refused); every other flag that takes a remote takes one, whole (READ at v1.76.1:
 *  --compare-dest and --copy-dest add each value as it is, registry.go Option.Set; a list of cells only from the environment) */
const RCLONE_LIST_FLAGS = Object.freeze(['--combine-upstreams']);
/** a word, and what stands after its first `=` (`name=remote`, `key=value`): the second is a remote of its own where the word is an entry or an option.
 *  `sure`: rclone reads it so. It cuts a word at its first `=` in an entry of a combine and in an option of `backend` (`cut`), nowhere else: elsewhere the rest
 *  is read for what runs a program (as ever), never for the place, so `:webdav,vendor=other,url="…":` is the caller's own remote and not one named «other» */
const withAfterEquals = (w, cut = false) => [{ w, sure: true }, { w: w.slice(w.indexOf('=') + 1), sure: cut }];
/** AN OPTION OF `backend` (`-o key=value`, `--option`; joined, tight or the next word, `-o` also last in a cluster of switches) → its key, or null.
 *  READ at v1.69.3 and v1.76.1: the s3 backend's `set` takes every key as a setting of the storage; the drive backend's `shortcut` opens the value of `target` as a remote */
const RCLONE_OPTION = new RegExp(`^(?:--option=|-[${RCLONE_BOOL_SHORT}]*o=?)(.+)$`, 's'), RCLONE_OPTION_NEXT = new RegExp(`^(?:--option|-[${RCLONE_BOOL_SHORT}]*o)$`);
const optionOf = (a, prev) => (RCLONE_OPTION_NEXT.test(prev) ? a : (RCLONE_OPTION.exec(a) || [])[1] || '');
function optionKeyOf(a, prev) { const o = optionOf(a, prev); return o ? flagNameOf(o) : null; }
/** the items of a list, as rclone reads one: apart by a space, an item in double quotes whole (a quote inside doubled) */
function listItems(list) {
  const items = [], n = list.length;
  for (let i = 0; i < n; i++) {
    let item = '';
    if (list[i] === '"') for (i++; i < n; i++) { if (list[i] !== '"') item += list[i]; else if (list[i + 1] === '"') { item += '"'; i++; } else { i++; break; } }
    while (i < n && list[i] !== ' ' && list[i] !== '\n') item += list[i++];
    items.push(item);
  }
  return items;
}
/** A LIST OF REMOTES → [{ w, sure }], every word of it that can be read as a remote; an item of a combine is `name=remote`, cut at its first `=`. The plain
 *  split on white space is read beside the items, never `sure`: the items are what rclone reads. `entry`: the list may be a combine's. */
function remotesInList(list, entry = false) {
  const items = listItems(list), out = new Map(), add = (w, sure) => out.set(w, sure || out.get(w) === true);
  add(list, true);
  for (const x of items) for (const { w, sure } of withAfterEquals(x, entry)) add(w, sure);
  for (const x of [list, ...list.split(/\s+/)]) for (const { w } of withAfterEquals(x)) add(w, false);
  return [...out].map(([w, sure]) => ({ w, sure }));
}
/** a setting a remote's word may not carry → its reason, or null. `global.` / `override.` (since v1.76) set rclone's OWN flags from inside the word:
 *  one that is refused as a flag too says that flag's reason, never «write it as a flag» */
function rcloneSettingRefusal(key, value = '', paced = []) {
  const own = /^(?:global|override)\.(.*)$/is.exec(key);
  if (own) {
    const r = rcloneFlagRefusal(`--${own[1].toLowerCase().replace(/_/g, '-')}=${value}`, paced);
    return r ? `it sets rclone's own flag ${r.flag}, and that flag is not taken: ${r.why}` : 'it sets a flag of rclone from inside the remote\'s name: write it as a flag, where it is judged as one';
  }
  return Object.hasOwn(RCLONE_SETTING_REFUSED, key) ? RCLONE_SETTING_REFUSED[key] : null;
}
/** The refusal of ONE word read as a remote (a path, or the value of a flag that takes one), or null. A setting's value may be a remote itself
 *  (`:alias,remote="…":`) or a list of them (a union's, a combine's): each remote in it is read too. THE PLACE (r16166) is judged for every name that
 *  does not begin with a colon: nothing is compared, so no spelling of the storage's name walks round it; a name that does is the caller's own remote,
 *  which is handed nothing of the storage. `sure` false = a reading rclone does not make (`remotesInList`): no place and no inner remote is judged in it.
 *  → { setting, why } | { half: its kind, why } | null */
function rcloneRemoteRefusal(word, paced = [], deep = 0, sure = true) {
  const { settings } = readRemote(word), supplied = sure && RCLONE_NAMED.test(word), entry = word[0] !== ':' || /^:combine,/i.test(word);
  for (const [key, value] of settings) {
    const why = rcloneSettingRefusal(key, value, paced) || (supplied ? rcloneSettingPlace(key, value) : null);
    if (why) return { setting: key, why };
    if (!/[,:]/.test(value)) continue;
    if (deep >= 4) return { setting: key, why: 'remotes written inside one another this deep are not read here' };
    for (const x of remotesInList(value, entry)) { const r = rcloneRemoteRefusal(x.w, paced, deep + 1, sure && x.sure); if (r) return r; }
  }
  const half = sure ? halfInner(word, settings) : null;
  return half ? { half, why: innerWhy(half) } : null;
}
/** a name of the command's own, said back only when it is a plain word (one can hold a line break or a sentence) */
const plainName = (s) => (/^[\w.-]{1,60}$/.test(s) ? s : null);
/** The refusal of ONE argument read as a flag, or null. `paced` = the flags the hub adds for this storage's own pace (refused as the
 *  agent's own copy, r14129 (2): of a flag given twice the LAST wins, so the hub's comes first and the agent's would undo it). */
function rcloneFlagRefusal(a, paced = []) {
  if (typeof a !== 'string' || a.length < 2 || a[0] !== '-' || a === '--') return null;
  const name = flagNameOf(a), plain = name.toLowerCase().replace(/_/g, '-'), head = ['--rc', '--metrics', '--dump'].find((h) => name.startsWith(h));
  // a long flag of rclone's is in small letters and dashes (two are not: named first), and it reads no other spelling (v1.76.1 sets pflag no way to fold a name): said, never let by
  const capital = RCLONE_CAPITAL_FLAGS.find((f) => f.toLowerCase() === plain);
  if (capital) return { flag: capital, why: RCLONE_PLACE_FLAG[capital] };
  if (a.startsWith('--') && plain !== name) return rcloneFlagRefusal(plain + a.slice(name.length), paced) || { flag: plainName(name) || '--…', why: `${RCLONE_SPELLING}${plainName(plain) ? `: ${plain}` : ''}; a file's name that starts like a flag is written with ./ before it` };
  if (RCLONE_FLAG_REFUSED[name]) return { flag: name, why: RCLONE_FLAG_REFUSED[name] };
  if (head) return { flag: plainName(name) || head, why: RCLONE_FLAG_REFUSED[head] };
  if (name === '--name-transform' && RCLONE_TRANSFORM_RUNS.test(a.slice(name.length + 1))) return { flag: `${name} with «command»`, why: RCLONE_RUNS_A_STEP };
  if (/^-[A-Za-z]{2,}$/.test(name) && name.includes('i') && [...name.slice(1)].every((c) => RCLONE_BOOL_SHORT.includes(c))) return { flag: name, why: RCLONE_FLAG_REFUSED['-i'] };   // `-vi=true` too
  const stands = RCLONE_STANDS_ON_FLAG.exec(name);   // --crypt-remote and the like: such a word is taken only with its own setting, so they could do nothing
  if (stands) return { flag: name, why: `a remote of that kind is taken only with the remote it stands on in its own word: :${stands[1]},${innerForm(stands[1])}:` };
  const place = rcloneFlagPlace(name, a.length > name.length ? a.slice(name.length + 1) : null);
  if (place) return { flag: plainName(name) || '--…', why: place };
  if (paced.includes(name)) return { flag: name, why: 'this storage\'s own pace is set by VibeSpace (the folder shares the provider\'s allowance) — run without it' };
  return null;
}
/** The refusal of ONE word of a command that reads, for the file it would write here, or null (`next`: the word after it) */
function rcloneFileRefusal(cmd, a, next) {
  if (typeof a !== 'string' || a[0] !== '-') return null;
  if (cmd === 'tree' && RCLONE_TREE_OUT.test(a)) return { flag: '-o', why: RCLONE_TREE_WHY };
  const name = flagNameOf(a);
  if (!Object.hasOwn(RCLONE_FILE_FLAG, name)) return null;
  return RCLONE_REPORT_FLAGS.includes(name) && (a === name ? next : a.slice(name.length + 1)) === '-' ? null : { flag: name, why: RCLONE_FILE_FLAG[name] };
}
// ── THE ONE READER OF A COMMAND's PATHS ── (主开发 r17035, lane bl-storage) for its class and for what it changes on this machine, so that the two never differ.
// rclone takes its flags anywhere among the paths, and a flag that takes the next word moves every path behind it by one. So only these are read past: a closed
// list, every flag whose shape was READ at v1.76.1 (docs/content/flags.md, fs/config.go, and the commands' own files under cmd/) and that names no place to write on
// this machine but the ones judged below (主开发 r17094: a flag that is not here refuses an upload that ran yesterday). Held to the program's own list (scripts/lib/
// rclone-settings.mjs `FLAG_SHAPES`; the real one: test-channel-api-rclone ⑪c). What was read and is NOT here stands there with its reason (`NOT_READ_PAST`: --suffix,
// --links, --metadata, --inplace, …); of what one kind of storage has of its own only a few are. --name-transform stands here: a name it makes holds no slash
// (lib/transform validateSegment), and one that runs a program is refused before
/** a yes or no, or a count: the next word is not its value */
const RCLONE_TAKES_NONE = Object.freeze(('progress quiet verbose dry-run checksum update ignore-times ignore-existing size-only immutable no-traverse fast-list delete-after delete-excluded track-renames '
  + 'stats-one-line create-empty-src-dirs delete-empty-src-dirs rmdirs leave-root auto-filename s3-no-check-bucket drive-acknowledge-abuse '
  + 'unlink no-clobber print-filename stdout copy-links check-first ignore-checksum ignore-size ignore-errors ignore-case ignore-case-sync fix-case no-check-dest no-check-certificate '
  + 'no-update-modtime no-update-dir-modtime use-server-modtime refresh-times delete-before delete-during server-side-across-configs no-unicode-normalization error-on-no-transfer '
  + 'human-readable use-json-log stats-one-line-date progress-terminal-title no-console ask-password auto-confirm use-mmap use-cookies disable-http2 disable-http-keep-alives '
  + 'no-gzip-encoding allow-https-downgrade drive-shared-with-me drive-skip-gdocs drive-use-trash s3-no-head s3-disable-checksum').split(' ').map((f) => `--${f}`));
/** …joined with «=», else the next word whatever it begins with */
const RCLONE_TAKES_ONE = Object.freeze([...('transfers checkers bwlimit retries low-level-retries retries-sleep timeout contimeout tpslimit stats log-level buffer-size multi-thread-streams multi-thread-cutoff '
  + 'max-depth max-age min-age max-size min-size max-transfer max-delete include exclude filter include-from exclude-from filter-from files-from order-by name-transform backup-dir compare-dest copy-dest expire '
  + 's3-chunk-size s3-upload-cutoff s3-upload-concurrency drive-chunk-size '
  + 'files-from-raw files-from0 exclude-if-present hash-filter max-delete-size max-duration cutoff-mode modify-window max-backlog track-renames-strategy streaming-upload-cutoff '
  + 'multi-thread-chunk-size multi-thread-write-buffer-size max-buffer-memory max-connections tpslimit-burst bwlimit-file expect-continue-timeout header header-upload header-download '
  + 'user-agent stats-unit stats-file-name-length stats-log-level stats-one-line-date-format max-stats-groups color default-time list-cutoff kv-lock-time fs-cache-expire-duration '
  + 'fs-cache-expire-interval drive-export-formats drive-import-formats s3-storage-class s3-acl onedrive-chunk-size dropbox-chunk-size').split(' ').map((f) => `--${f}`), ...RCLONE_REPORT_FLAGS]);
/** their short forms: a cluster of the first kind, and -f, a filter */
const RCLONE_SHORT_NONE = /^-[PqvnucIL]+$/;
/** a switch of the first kind, on or off: alone, or joined with a yes (one it cannot read ends the run) */
const switchedOn = (a, name) => a === name || /^(?:1|t|true)$/i.test(a.slice(name.length + 1));
/** → { paths: those that are told, in their order, stop: the first flag that is not read here (or one with no value behind it), or null,
 *  dry: a trial run is asked (--dry-run, the last one counts), follows: links are followed (--copy-links) } */
function rclonePaths(args) {
  const paths = []; let dry = false, follows = false;
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a[0] !== '-' || a === '-') { paths.push(a); continue; }
    if (RCLONE_SHORT_NONE.test(a)) { dry = dry || a.includes('n'); follows = follows || a.includes('L'); continue; }
    const short = /^-f/.test(a), name = short ? '--filter' : flagNameOf(a), joined = short ? a.length > 2 : a !== name;
    if (name === '--dry-run') dry = switchedOn(a, name); else if (name === '--copy-links') follows = switchedOn(a, name);
    if (RCLONE_TAKES_NONE.includes(name)) continue;
    if (!RCLONE_TAKES_ONE.includes(name) || (!joined && ++i >= args.length)) return { paths, stop: short ? '-f' : name, dry, follows };
  }
  return { paths, stop: null, dry, follows };
}
/** the values of --backup-dir, joined or as the next word (rclone takes the last; every one is judged) */
const backupsOf = (args) => [...new Set(args.flatMap((a, i) => (a === '--backup-dir' ? args.slice(i + 1, i + 2) : a.startsWith('--backup-dir=') ? [a.slice(13)] : [])))];
/** Is this path PLAINLY on the storage — its remote's exact name, then a colon (r14130 M1: the remote also answers to its name in any
 *  case, with settings written in the command, or through a wrapper written in the command; none of those is «plainly») */
const onStorage = (p, remoteName) => typeof p === 'string' && !!remoteName && p.startsWith(`${remoteName}:`);
const RCLONE_PLACE_VALUE = Object.freeze(['--backup-dir', '--compare-dest', '--copy-dest']);   // flags whose value is a place, and no path of the command
/** A copy or copyto that is a change: the words of it that made one FROM the storage no download, or null (a copy into the storage, or within it, is a change by what it does) */
function copyForm(args, remoteName) {
  const { paths: [src, dst], stop } = rclonePaths(args);
  if (dst === undefined && stop) {
    // which words are its paths is not told by the words alone (a flag's value stands like one): the word after a long flag is a path only where it looks like one
    const paths = args.slice(1).filter((a, i) => a[0] !== '-' && !RCLONE_PLACE_VALUE.includes(args[i]) && (!/^--[^=]+$/.test(args[i]) || a.includes('/') || onStorage(a, remoteName)));
    return paths.length > 1 && onStorage(paths[0], remoteName) && !onStorage(paths[1], remoteName) ? RCLONE_FORM.order : null;
  }
  if (typeof dst !== 'string' || !onStorage(src, remoteName) || onStorage(dst, remoteName)) return null;
  return dst.includes(':') ? RCLONE_FORM.colon : RCLONE_FORM.backup;
}
/** THE CLASS of a command: { cls: 'read'|'write', sensitive: null|'command'|'leaves' }. The two-ended commands are read from their
 *  first two paths (`rclonePaths`: a flag before them that is not read there leaves them untold), and judged BY CONSTRUCTION (r14130 M1), failing closed:
 *  - a copy or copyto is a DOWNLOAD (a read) only when its source is plainly on the storage AND its destination holds NO COLON AT
 *    ALL (a local path: rclone reads a local name that holds a colon as a remote unless it starts «./» — that one is a change).
 *    Row B-b9e9 (主开发 r16388): it is WRITTEN ON THIS MACHINE, so the form alone does not make it a read: `lands` hands its
 *    destination to the hub, which judges the place (src/server/channel-download-place.js) and makes any other one a change. So does
 *    `backups` (r16409): the files a download replaces are moved into its --backup-dir, a second place of this machine; one that holds a
 *    colon is a change, as a destination that does. `form` = the words that made a copy FROM the storage a change, where other words would not;
 *  - a move or moveto is a PLAIN change only when its destination is plainly on the storage; every other move is sensitive
 *    (whatever its source is spelled as: the storage's copy may leave it). */
function rcloneClassOf(cmd, args, remoteName) {
  if (RCLONE_READ.includes(cmd)) return { cls: 'read', sensitive: null };
  if (RCLONE_SENSITIVE.includes(cmd)) return { cls: 'write', sensitive: 'command' };
  const [src, dst] = rclonePaths(args).paths, readable = dst !== undefined;
  const backups = backupsOf(args), copies = cmd === 'copy' || cmd === 'copyto';
  if (copies && backups.some((b) => b.includes(':'))) return { cls: 'write', sensitive: null, form: copyForm(args, remoteName) };
  if (copies) return readable && onStorage(src, remoteName) && !dst.includes(':') ? { cls: 'read', sensitive: null, lands: dst, backups } : { cls: 'write', sensitive: null, form: copyForm(args, remoteName) };
  if (cmd === 'move' || cmd === 'moveto') return readable && onStorage(dst, remoteName) ? { cls: 'write', sensitive: null } : { cls: 'write', sensitive: 'leaves' };
  return { cls: 'write', sensitive: null };
}
// ── WHAT DOES A COMMAND CHANGE ON THIS MACHINE? ── for a conversation whose mode changes nothing, or its folder alone (src/mode-reach.js): its reads go on, what the hub would write here for it is asked about
/** which of a command's paths it CHANGES, counted from 1: each has to stand plainly on the storage. [] = none · 'last' = the only path, behind an optional mode word · 'here' = it keeps files
 *  of its own on this machine whatever its paths are (rclone.org/bisync: its listings, read 2026-12-23) · 'unread' = its first word does not say (`backend`'s commands are each storage's own, `archive` creates and extracts).
 *  A command with no row is 'unread' (scripts/test-mode-doors.mjs walks the lists above) */
const RCLONE_CHANGES = Object.freeze({
  ...Object.fromEntries([...RCLONE_READ, 'link'].map((c) => [c, []])),
  copy: [2], copyto: [2], copyurl: [2], move: [1, 2], moveto: [1, 2], sync: [2],
  mkdir: [1], touch: [1], cleanup: [1], convmv: [1], delete: [1], deletefile: [1], index: [1], purge: [1], rmdir: [1], rmdirs: [1], settier: [2], dedupe: 'last',
  bisync: 'here', backend: 'unread', archive: 'unread',
});
/** two kinds a remote's own word can open keep a store in rclone's cache folder on this machine, whatever the command does (rclone.org/cache and rclone.org/hasher, read 2026-12-23) */
const RCLONE_STORES_HERE = /(?:^|[^A-Za-z0-9_-]):(?:cache|hasher)[,:]/i;
/** the commands that write, take away or replace the very name they are given, a link's own too; every other one works in the folder behind it. The source of a `move` is such a name: a whole folder moved on one disk is renamed, link and all */
const RCLONE_BY_NAME = Object.freeze(['copyto', 'moveto', 'copyurl', 'touch', 'deletefile', 'purge', 'rmdir', 'rmdirs']), byName = (cmd, n) => RCLONE_BY_NAME.includes(cmd) || (cmd === 'move' && n === 1);
/** the kinds of storage whose files may be THIS MACHINE's own: a folder of it, and those that stand on another remote, which may be one */
const RCLONE_MAY_STAND_HERE = Object.freeze(['local', 'combine', ...RCLONE_STANDS_ON]);
/** the commands whose trial run is taken at its word: «-n, --dry-run: do a trial run with no permanent changes» (docs/content/flags.md; fs/operations Copy returns before it opens anything). A report's file is written all the same */
const RCLONE_TRIAL = Object.freeze(['copy', 'copyto', 'move', 'moveto', 'sync', 'delete']);
/** how a command is said with the flags that are read. NEVER «leave the flag out»: a filter, --suffix or --unlink left out makes it do more, and that would run with nobody asked (主开发 r17094) */
const RCLONE_SAY_SAME = 'Say the same with the flags that are read: they stand under «flagsRead» in what `vibespace-channels api docs <cred>` prints. A flag that limits or protects something stays: without it the command does more than was meant.';
/** a path of this machine as rclone reads one (READ at v1.76.1, fs/fspath Parse): no colon in it, or a slash before the first one */
const isLocal = (p) => !p.includes(':') || /^[^:,/\\]*\//.test(p);
/** → { here: 'nothing' | 'writes' | 'unread', why, places } : `why` ends the sentence «this command …»; `places` = each path of this machine it changes, { path, file: by its own name },
 *  or null where they are not told. Only what the words say is «nothing»: a flag that is not read here (`rclonePaths`), before the paths or behind them, leaves a command that changes something
 *  untold, for it can move a path, or name a file to write itself. A command that only reads has no such path, and the flags by which one writes a file are refused by name (RCLONE_FILE_FLAG).
 *  A trial run (RCLONE_TRIAL) changes none of its paths. With --copy-links the links INSIDE a folder of this machine are followed (READ at v1.76.1, backend/local List and Remove), so a sync into it, or a move or a delete out of it, reaches
 *  files that no path names: untold. `form` = where the places are not told: how the same is written so that they are, a whole sentence. `kind` = the storage's own (RCLONE_MAY_STAND_HERE): what a command changes on such a one is not told either */
function rcloneChangesHere(args, remoteName, { kind = null } = {}) {
  const cmd = args[0], how = Object.hasOwn(RCLONE_CHANGES, cmd) ? RCLONE_CHANGES[cmd] : 'unread', said = (here, why, places = null, form = '') => ({ here, why, places, form });
  if (how === 'unread') return said('unread', 'does more than its first word says', null, 'Do it in steps whose words say what they change: copy, sync, move, delete.');
  if (how === 'here') return said('writes', 'keeps its own lists on the VibeSpace machine', null, 'Use sync or copy, one way at a time.');
  const { paths, stop, dry, follows } = rclonePaths(args), trial = dry && RCLONE_TRIAL.includes(cmd), places = [], whys = [], changes = (path, file, why) => { places.push({ path, file }); whys.push(why); };
  if (stop && !RCLONE_READ.includes(cmd)) return said('unread', `carries ${plainName(stop) ? `the flag ${stop}` : 'a flag'}, which is not read here`, null, RCLONE_SAY_SAME);
  for (const n of trial ? [] : how === 'last' ? [Math.max(1, Math.min(2, paths.length))] : how) {
    const p = paths[n - 1];
    if (p === undefined) return said('unread', 'names fewer paths than it takes', null, 'Write every path it takes.');
    if (onStorage(p, remoteName) && !RCLONE_MAY_STAND_HERE.includes(kind)) continue;
    if (onStorage(p, remoteName)) return said('unread', 'changes a storage whose files may be the VibeSpace machine\'s own', null, 'Where those files stand on this machine, change them with your own tools.');
    if (!isLocal(p)) return said('unread', `changes ${plainPath(p)}, which is not plainly this storage (its paths begin with ${remoteName}:)`, null, `Write a path of the storage as ${remoteName}:…, and one of this machine that holds a colon as ./name.`);
    changes(p, byName(cmd, n), `changes ${plainPath(p)} on the VibeSpace machine`);
  }
  if (follows && places.length) return said('unread', 'follows the links inside a folder that it changes on the VibeSpace machine (--copy-links)', null, 'Leave --copy-links out there: the links inside that folder then stay as they are. To send what they lead to, use copy with it, and take files away with your own tools.');
  for (const [i, a] of args.entries()) {
    if (!i) continue;
    const file = rcloneFileRefusal(cmd, a, args[i + 1]), says = file && `writes a file on the VibeSpace machine by its flag ${file.flag}`;
    if (file && !RCLONE_REPORT_FLAGS.includes(file.flag)) return said('writes', says, null, 'Leave that flag out: the result comes back on stdout.');
    if (file) changes(a === file.flag ? args[i + 1] : a.slice(file.flag.length + 1), true, says);
    if (RCLONE_STORES_HERE.test(a)) return said('writes', 'opens a remote that keeps a store on the VibeSpace machine', null, `Open the storage by its own remote alone, ${remoteName}:…`);
  }
  for (const b of trial ? [] : backupsOf(args)) {
    if (onStorage(b, remoteName)) continue;
    const says = `moves what it replaces into ${plainPath(b)}`;
    if (!isLocal(b)) return said('writes', says, null, `Name a --backup-dir on this storage (${remoteName}:…), or a folder of this machine whose name holds no colon.`);
    changes(b, false, says);
  }
  return places.length ? said('writes', whys[0], places) : said('nothing', '', []);
}
/** a path said back to the agent that wrote it, bounded, in one line */
const plainPath = (p) => `«${String(p).replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 120)}»`;
/** ONE word as the command line writes it: bare when it is plain, else in single quotes (a quote inside as '\''). Reversible
 *  (`parseCommandLine`): the frozen record's path is the command, so the digest covers every word exactly. */
const quoteWord = (a) => (a !== '' && /^[A-Za-z0-9_@%+=:,./-]+$/.test(a) ? a : `'${String(a).replace(/'/g, `'\\''`)}'`);
const commandLine = (args) => args.map(quoteWord).join(' ');
function parseCommandLine(s) {
  const out = []; let cur = null, i = 0;
  const str = String(s);
  while (i < str.length) {
    const c = str[i];
    if (c === ' ') { if (cur !== null) { out.push(cur); cur = null; } i++; continue; }
    if (c === "'") { const j = str.indexOf("'", i + 1); if (j < 0) return null; cur = (cur || '') + str.slice(i + 1, j); i = j + 1; continue; }
    if (c === '\\') { if (i + 1 >= str.length) return null; cur = (cur || '') + str[i + 1]; i += 2; continue; }
    cur = (cur || '') + c; i++;
  }
  if (cur !== null) out.push(cur);
  return out;
}
/**
 * AN RCLONE COMMAND, judged: `args` = the command and its flags as rclone takes them (the agent's own words, nothing rewritten).
 * `cred.rclone` = { remote, name } (the storage's remote as rclone names it). `paced` = the flags the hub adds for the storage's pace.
 * → { ok, cmd, cls, sensitive, lands (a download's destination, else null) and backups (its --backup-dir's values): places not judged here, form (why a copy from the storage is a change by its words, else null), depthAdded, req: {method:'RCLONE', host: cred.id, path: <the command line>, …} } | a refusal by name.
 */
function validateRclone(cred, args, { paced = [] } = {}) {
  const rc = cred && cred.rclone && typeof cred.rclone === 'object' ? cred.rclone : null;
  if (!rc || !(rc.name || rc.remote)) return refuse('api_rclone_refused', 'this credential has no rclone road (only a connected storage run by rclone has one) — `vibespace-channels api creds` lists each storage\'s roads');
  if (!Array.isArray(args) || !args.length) return refuse('api_rclone_refused', 'name an rclone command after the word rclone (for example: rclone lsf <remote>)');
  if (args.length > RCLONE_ARGS_MAX || args.some((a) => typeof a !== 'string' || a.length > RCLONE_ARG_MAX || a.includes('\0'))) return refuse('api_rclone_refused', `the command is too long (at most ${RCLONE_ARGS_MAX} words of ${RCLONE_ARG_MAX} characters, none holding a NUL)`);
  const cmd = args[0];
  if (Object.hasOwn(RCLONE_REFUSED, cmd)) return refuse('api_rclone_refused', `rclone ${cmd} is not run here: ${RCLONE_REFUSED[cmd]}`, { command: cmd });
  if (!RCLONE_COMMANDS.includes(cmd)) return refuse('api_rclone_refused', `${plainName(cmd) ? `«${cmd}»` : 'the first word'} is not a command of rclone ${RCLONE_VERSION} as this door knows it — \`vibespace-channels api docs <cred>\` lists them`, plainName(cmd) ? { command: cmd } : {});
  const line = commandLine(args);
  if (line.length > RCLONE_LINE_MAX) return refuse('api_rclone_refused', `the command is too long (its line over ${RCLONE_LINE_MAX} characters)`);
  for (const [i, a] of args.entries()) {
    const before = i ? args[i - 1] : '', judged = before === '--name-transform' || RCLONE_PIECE_FLAG.test(before);   // those whose VALUE is judged, as the next word too
    const r = i ? (judged && rcloneFlagRefusal(`${before}=${a}`, paced)) || rcloneFlagRefusal(a, paced) : null;
    if (r) return refuse('api_rclone_refused', `the flag ${r.flag} is not taken here: ${r.why}`, { flag: r.flag.split(' ')[0] });
  }
  for (const [i, a] of args.entries()) {
    if (!i) continue;
    const prev = args[i - 1], flag = a[0] === '-' ? flagNameOf(a) : null, own = !flag ? a : a.includes('=') ? a.slice(flag.length + 1) : '', listed = RCLONE_LIST_FLAGS.includes(prev);
    const option = cmd === 'backend' ? optionKeyOf(a, prev) : null, whyNot = option ? (Object.hasOwn(RCLONE_SETTING_REFUSED, option) ? RCLONE_SETTING_REFUSED[option] : rcloneSettingPlace(option, optionOf(a, prev).slice(option.length + 1))) : null;
    if (whyNot) return refuse('api_rclone_refused', `${plainName(option) ? `the option ${option}` : 'an option'} is not taken here: ${whyNot}`, plainName(option) ? { setting: option } : {});
    // a flag's value, joined, or a word of its own, each also after its first `=` (an option's value); the word after a list's flag is that list
    // whatever it starts with (a combine's name may be a dash)
    for (const { w, sure } of [...(RCLONE_LIST_FLAGS.includes(flag) ? remotesInList(own, true) : withAfterEquals(own, !!option && own[0] !== ':')), ...(listed ? remotesInList(a, true) : [])]) {
      const r = rcloneRemoteRefusal(w, paced, 0, sure);
      if (!r) continue;
      if (r.half) return refuse('api_rclone_refused', `a remote of the kind ${r.half} is not taken like this: ${r.why}`);
      // not every flag takes a remote: a flag's value is said as what it is, and a name only when it is a plain word
      const key = plainName(r.setting), named = key ? `the setting ${key}` : 'a setting', of = flag && !listed ? `value of ${plainName(flag) || 'a flag'}` : prev[0] === '-' && !prev.includes('=') ? `word after ${plainName(prev) || 'a flag'}` : w !== own ? 'part of a word after its «=»' : null;
      return refuse('api_rclone_refused', of ? `the ${of}, read as a remote, carries ${named}, which is not taken here: ${r.why}` : `${named} written in a remote's name is not taken here: ${r.why}`, key ? { setting: key } : {});
    }
  }
  const { cls, sensitive, lands = null, backups = [], form = null } = rcloneClassOf(cmd, args, rc.name || 'VS');
  if (cls === 'read') for (let i = 1; i < args.length; i++) {
    const r = rcloneFileRefusal(cmd, args[i], args[i + 1]);
    if (r) return refuse('api_rclone_refused', `the flag ${r.flag} is not taken here: ${r.why}`, { flag: r.flag });
  }
  const depthAdded = RCLONE_DEEP_LISTINGS.includes(cmd) && !args.slice(1).some((a) => RCLONE_DEPTH_FLAGS.includes(flagNameOf(a)));
  return { ok: true, cmd, cls, sensitive, lands, backups, form, depthAdded, req: { method: 'RCLONE', host: cred.id, path: line, query: [], headers: {}, body: null } };
}
/** The flags the hub writes FIRST, right after the command word, in the joined form (r14129 (2)): the storage's own pace (its rate and
 *  its http form) and a depth of one for a listing that recurses by default. First, never last: a dangling flag of the agent's that
 *  takes a value would swallow a last one, and a bare -- would turn it into a path. → the argv the child is started with. */
function rcloneArgv(args, { pace = [], depthAdded = false } = {}) {
  return [args[0], ...pace, ...(depthAdded ? ['--max-depth=1'] : []), ...args.slice(1)];
}
/** a remote and a name joined as rclone reads them: a slash between unless the remote ends with its colon or a slash (r14130 M9) */
const joinRemote = (remote, name) => (/[:/]$/.test(String(remote)) ? `${remote}${name}` : `${remote}/${name}`);
/** What `api docs` prints for a storage's rclone road (the lists with their reasons, the bounds, two examples, the said limits). */
function rcloneDocs(cred, { paced = [], bound = { totalMs: STREAM_TOTAL_MS, outMax: RESPONSE_MAX }, oneAtATime = false } = {}) {
  const rc = (cred && cred.rclone) || {};
  return {
    road: 'rclone', version: RCLONE_VERSION, remote: rc.remote || null,
    usage: `vibespace-channels api ${cred && cred.id} rclone <command> [paths first, then flags] — the remote as rclone names it: ${rc.remote || '(none)'}`,
    examples: [`vibespace-channels api ${cred && cred.id} rclone lsf ${rc.remote || 'VS:'} --max-depth 2`, `vibespace-channels api ${cred && cred.id} rclone copyto ${joinRemote(rc.remote || 'VS:', 'report.pdf')} ./report.pdf`],   // r14130 M9; copyto: copy takes the destination for a FOLDER
    read: RCLONE_READ, change: RCLONE_CHANGE, sensitive: RCLONE_SENSITIVE, refused: RCLONE_REFUSED,
    readNote: 'a copy or copyto is a download (a read) only when its source starts with this storage\'s remote exactly, its destination holds no colon (a local path; write ./name for one that holds a colon), and it lands under your conversation\'s own folder, the temp folder or ~/Downloads (the real place, links followed; not in a settings, key or .git folder, nor over a whole home folder), and so does each --backup-dir — paths first, flags after (a flag of `flagsRead` may stand before them); anything else is a change: a download to any other place on this machine too',
    sensitiveNote: 'always asks unless Full trust: these commands, and every move or moveto whose destination is not plainly on this storage (its remote\'s exact name)',
    alwaysNote: 'no «always allow» is offered for a command: a person who wants no asking sets «Read + write, auto»',
    stdoutNote: 'stdout is read as TEXT; a file\'s bytes come by a copy or copyto to a local path',
    cutNote: `${RCLONE_RESULT_ON_STDOUT.join(', ')} print their result on stdout: such a run is ENDED at the output's cut (a file's bytes come by a copy to a local path; a listing by a narrower path or depth); every other command goes on past it`,   // r14146 R2 (b)
    logNote: 'the log of a run comes back as its stderr, filtered (-v and -vv are fine); --log-file, --syslog and --log-systemd are refused',   // r14146 R6
    flagsRefused: { ...RCLONE_FLAG_REFUSED, [`${RCLONE_REPORT_FLAGS.join(', ')} (on a command that reads, a download too)`]: RCLONE_REPORT_WHY, '--output-file, and --output or -o of tree': RCLONE_RESULT_WHY, '--rc…': RCLONE_FLAG_REFUSED['--rc'], '--metrics…': RCLONE_FLAG_REFUSED['--metrics'], '--dump…': RCLONE_FLAG_REFUSED['--dump'], '--name-transform command=…': RCLONE_RUNS_A_STEP, ...RCLONE_PLACE_FLAG, [`a flag that ends in ${RCLONE_PLACE_ENDS.join(', ')}`]: RCLONE_ELSEWHERE, '--alias-remote, --crypt-remote, --union-upstreams and the like': 'a remote that stands on another one names it in its own word', 'a flag with a capital or an underscore in its name': RCLONE_SPELLING },
    flagsRead: { flags: [...RCLONE_TAKES_NONE, ...RCLONE_TAKES_ONE].join(' '), why: 'which words of a command are its paths is told only past these flags, a value joined with = or as the next word (-P -q -v -n -u -c -I -L and -f too)' },
    flagsKept: { ...RCLONE_PLACE_KEPT, '--s3-provider': 'a provider\'s habits, no address (koofr\'s is one: refused)', '--<kind>-region, but zoho\'s': 'the vendor\'s own address of that region (letters, digits and dashes)', '--azureblob-account, --azurefiles-account, --qingstor-zone': 'the vendor\'s own address of that account or zone (letters, digits and dashes)' },
    settingsRefused: { 'global.… / override.…': rcloneSettingRefusal('global.x'), ...RCLONE_SETTING_REFUSED, ...RCLONE_PLACE_SETTING, ...Object.fromEntries(Object.keys(RCLONE_AS_A_FLAG).map((k) => [k, rcloneSettingPlace(k)])), 'account and zone, with more than letters, digits and dashes': RCLONE_PIECE_WHY, [`one that ends in ${RCLONE_PLACE_ENDS.join(', ')}`]: RCLONE_ELSEWHERE },   // in a remote's own name (`name,key=value:path`), and as an option of `backend`
    pacedFlags: paced.length ? { flags: paced.map(flagNameOf), why: 'this storage\'s own pace is set by VibeSpace: your copy of these flags is refused' } : null,
    listings: 'ls, lsl and tree recurse by default: with no depth given (--max-depth, --level for tree, -R) they get a depth of one, and the answer says so',
    bounds: { runMs: bound.totalMs, stdoutBytes: bound.outMax, runsAtOnce: oneAtATime ? 1 : 3, out: 'no --out on this road: stdout comes back as text; a file\'s bytes come by a copy to a local path' },
    limits: [
      'A download is judged by where it lands, not by what is in it: a .git or a settings folder inside a downloaded folder lands with the rest. A folder inside the target that is already a link is followed: the files land where it leads.',
      'A granted agent can do on this storage whatever its saved sign-in can do; the tier decides what runs without asking, it does not narrow the sign-in. A command can also name another remote written in the command itself: that is the agent\'s own reach, not the storage\'s.',
      'This storage\'s saved sign-in goes to this storage\'s own address: a flag, a setting in a remote\'s name or an option of backend that names another place is refused by name (a url, a host, a port, an endpoint, a server, a proxy, an address, a socket, and the few that do so under another name). That stops a mistake and a careless command, no more. The names are read from the vendor\'s source: every setting of box, drive, dropbox, onedrive, s3, sftp, smb and webdav, and the settings that make an address in the main file of every other kind. What a kind\'s own library makes of a setting is not read: another kind of storage can have one that is not known here. --no-check-certificate and --ca-cert are taken: with them, whoever stands in between can read what is sent. A remote that stands on another one (alias, crypt, union and the like) is taken only with that remote written whole in its own setting.',
      'The settings that start a program are known from the source of box, drive, dropbox, onedrive, s3, sftp, smb and webdav; another kind of storage can have one of its own, which is not refused. S3 with env_auth or a profile reads the AWS files of the user VibeSpace runs as, and such a file can name a program too.',
      'Agents run as the same user as VibeSpace: one set on it can read the saved sign-in from a running rclone, as it already can from the mounted folder\'s own rclone. VibeSpace keeps the sign-in out of answers, cards and logs: that stops mistakes.',
      'The output is filtered for the saved values; a part of one, or a sign-in renewed during the run, can pass. On a storage set up as a custom rclone remote EVERY saved setting of 8 bytes or more is filtered, the plain ones too (VibeSpace cannot tell which one is the secret): a listing that prints one shows a placeholder.',
      'A run that VibeSpace\'s own stop ends (an update, a restart) leaves no line in your log of calls; a card\'s run is ended in true words at the next start.',
      'Direct runs share the provider\'s request allowance with the folder; a busy agent can make the folder read «limited».',
      'A direct change shows in the mounted folder after the folder\'s own next refresh.',
      `One run ends after ${Math.round(bound.totalMs / 60e3)} minutes; a conversation on another machine is not served yet.`,
    ],
  };
}

module.exports = {
  RCLONE_VERSION, RCLONE_READ, RCLONE_CHANGE, RCLONE_SENSITIVE, RCLONE_REFUSED, RCLONE_COMMANDS, RCLONE_FLAG_REFUSED, RCLONE_RESULT_ON_STDOUT, RCLONE_DEEP_LISTINGS, RCLONE_DEPTH_FLAGS,   // B-1e09
  RCLONE_PLACE_ENDS, RCLONE_PLACE_FLAG, RCLONE_PLACE_SETTING, RCLONE_PLACE_KEPT, RCLONE_AS_A_FLAG, RCLONE_STANDS_ON, rcloneFlagPlace, rcloneSettingPlace, RCLONE_SETTING_REFUSED,   // r15567 / r16166
  RCLONE_CHANGES, RCLONE_MAY_STAND_HERE, rcloneChangesHere, rclonePaths, RCLONE_FORM, RCLONE_TRIAL, RCLONE_TAKES_NONE, RCLONE_TAKES_ONE, RCLONE_SHORT_NONE,   // a conversation whose mode changes nothing, or its folder alone
  RCLONE_FILE_FLAG, RCLONE_REPORT_FLAGS, rcloneFlagRefusal, rcloneRemoteRefusal, readRemote, rcloneClassOf, validateRclone, rcloneArgv, rcloneDocs, commandLine, parseCommandLine, quoteWord, joinRemote,   // B-1e09
  METHODS, READ_METHODS, BODY_MAX, RESPONSE_MAX, SENSITIVE_BODY, PATH_MAX, TIMEOUT_MS, REDIRECTS_MAX, REDIRECT_STATUSES, BUDGET_DEFAULT, SHOWN_BODY_MAX, PENDING_MAX,
  HEADER_ALLOW, HEADER_REFUSED, RESPONSE_HEADER_ALLOW, TIERS, EVERYONE_TIER, TIER_SAYS, POST_READS_SAY, readsSay, listJudged, REDIRECT_WHY,
  vendorRowOf, reachOf, insufficientScopeOf, validateRequest, classOf, sensitiveOf, shapeOf, verdict, offersAlways, freeze, thaw, digestOf, urlOf,
  bodyKindOf, base64Bytes, SHOWN_PREFIX_BYTES, shownPrefixOf, shownStartOf, BODY_MARKS, bodyPartsOf, partTextOf, pictureKindOf, PARTS_MAX, PART_TEXT_MAX, PICTURE_MAX, OWNER_LIST_MAX, ENDED_LISTED_MS, callStays, ownerListed,
  callText, addressOf, redirectRequest, judgeRedirect, retarget, boundResponse, responseHeaders, budgetCheck, auditLine, logTail, LOG_TAIL_MAX, apiGrant,
  STREAM_IDLE_MS, STREAM_TOTAL_MS, STREAM_LAND_MARGIN_MS, STREAM_NAME_MAX, GROUPS_UNREAD_BOUND_MS, groupsUnreadNow, groupsUnreadBound, GROUPS_UNREAD_WITHHELD, streamRefusal, streamTooLarge, streamTooSlow, keptNameOf,   // B-3774 (b): the streamed read
};
