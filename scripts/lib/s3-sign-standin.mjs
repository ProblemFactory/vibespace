// s3-sign-standin — B-b8a3 unit 1 (lane bl-storage): AN S3 STORAGE ON THE LOOPBACK THAT CHECKS THE V4 SIGNATURE WITH ITS OWN CODE, behind a
// proxy that may rewrite a header on its way. One module for the box row that hands it real rclone programs
// (test-mount-s3-proxy-sign) and for the fast suite that proves it with no program at all (test-s3-sign-standin).
//
// THE CHECK IS NOT THE PRODUCT's (src/mounts.js signs one call of its own; nothing here reads it): the canonical request is rebuilt from the
// request AS IT ARRIVED, by the published rules, and compared with the signature the program sent. It knows nothing of why one differs; so
// for a refusal behind the rewriting proxy it checks once more with the ONE rewritten header put back as the program sent it
// (`headerAlone`): true = that header alone broke the signature.
// WHAT PROVES IT (signProofLegs, run by both suites): the vendor's OWN published answers — three rows of its signing test suite and the one
// of the very library rclone signs with, a session token among its signed headers — accepted, and each refused with one thing moved.
// V2 TOO (主开发 r15106: the signing questions): the product's fallback for permanent keys, checked by its own published rule (`expectedV2`),
// proved by the vendor's own examples and one row of the library rclone's V2 signer was taken from (VENDOR_V2). V2 holds no Accept-Encoding.
// THE PROXY is one step between the socket and the storage, in this process: `dropToken` takes the session token off; `rewrite` applies the
// rule the vendor publishes for its CDN: toward the origin Accept-Encoding «will always be set to» «br, gzip», no exception named
// (developers.cloudflare.com/fundamentals/reference/http-headers/, its page of 2026-12-08, read 2026-12-22) — so to EVERY request here, put
// there where none was. Our own record of a real one (2026-07-04, release 2.27.1) says requests with a query passed it untouched: a second
// rule, not applied; `query` on each record lets the table be read by it too. NO REAL PROXY IS MEASURED by this file.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex');
/** RFC 3986: every byte but the unreserved ones as %XX */
const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const xml = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

export const AE = 'accept-encoding', TOKEN_HEADER = 'x-amz-security-token';
export const REWRITTEN = 'br, gzip';   // what the rewriting proxy puts in Accept-Encoding's place (the vendor's page, above)
const EMPTY = Buffer.alloc(0);
/** node's flat rawHeaders → [[name, value]] */
export const pairsOf = (raw) => { const out = []; for (let i = 0; i + 1 < raw.length; i += 2) out.push([raw[i], raw[i + 1]]); return out; };
const isName = (n) => ([k]) => String(k).toLowerCase() === n;
/** a header's value (several of one name joined by a comma), null when it is not there */
export const headerOf = (headers, name) => { const v = headers.filter(isName(name)).map(([, x]) => x); return v.length ? v.join(',') : null; };
const withHeader = (headers, name, value) => { const rest = headers.filter((h) => !isName(name)(h)); return value === null ? rest : [...rest, [name, value]]; };

/** the Authorization header's parts; null for anything that is no V4 header signature */
export function v4Parts(text) {
  const m = /^AWS4-HMAC-SHA256 +Credential=([^/,\s]+)\/(\d{8})\/([^/,\s]*)\/([^/,\s]+)\/aws4_request, *SignedHeaders=([^,\s]+), *Signature=([0-9a-f]{64})$/.exec(String(text || '').trim());
  return m ? { id: m[1], day: m[2], region: m[3], service: m[4], signed: m[5].split(';'), signature: m[6] } : null;
}
/** the canonical request, from the request as it arrived: `url` = the raw path and query of its request line */
export function canonicalOf({ method, url, headers, body = EMPTY }, signed) {
  const cut = url.indexOf('?'), rawPath = cut < 0 ? url : url.slice(0, cut), rawQuery = cut < 0 ? '' : url.slice(cut + 1);
  const p = rawPath.split('/').map((s) => enc(dec(s))).join('/') || '/';
  const query = rawQuery.split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return i < 0 ? [enc(dec(kv)), ''] : [enc(dec(kv.slice(0, i))), enc(dec(kv.slice(i + 1)))]; })
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('&');
  const lines = signed.map((n) => `${n}:${headers.filter(isName(n)).map(([, v]) => String(v).trim().replace(/ +/g, ' ')).join(',')}\n`).join('');
  return [method, p, query, lines, signed.join(';'), headerOf(headers, 'x-amz-content-sha256') || sha256(body)].join('\n');
}
/** the signature the storage expects for that request under `key` */
export function expectedSignature(req, key, { day, region, service, signed }) {
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', headerOf(req.headers, 'x-amz-date') || '', scope, sha256(canonicalOf(req, signed))].join('\n');
  return hmac([day, region, service, 'aws4_request'].reduce((k, part) => hmac(k, part), 'AWS4' + key), toSign).toString('hex');
}
/** V2's Authorization header, «AWS <id>:<signature>»; null for anything else */
export function v2Parts(text) { const m = /^AWS ([^:\s]+):([A-Za-z0-9+/]{27}=)$/.exec(String(text || '').trim()); return m ? { id: m[1], signature: m[2] } : null; }
/** the query names V2 signs (the vendor's list); every other one is left out of the signature */
const V2_SIGNS = new Set(['acl', 'cors', 'delete', 'lifecycle', 'location', 'logging', 'notification', 'partNumber', 'policy', 'requestPayment', 'tagging', 'torrent', 'uploadId', 'uploads', 'versionId', 'versioning', 'versions', 'website',
  'response-cache-control', 'response-content-disposition', 'response-content-encoding', 'response-content-language', 'response-content-type', 'response-expires']);
/** the signature V2 expects for the request as it arrived; `at` = «/bucket» for a request that names its bucket by its host, '' when its path does */
export function expectedV2({ method, url, headers }, key, at = '') {
  const cut = url.indexOf('?'), rawPath = cut < 0 ? url : url.slice(0, cut), rawQuery = cut < 0 ? '' : url.slice(cut + 1), one = (n) => (headerOf(headers, n) || '').trim();
  const vendor = [...new Set(headers.map(([k]) => String(k).toLowerCase()).filter((k) => k.startsWith('x-amz-')))].sort().map((k) => `${k}:${one(k)}\n`).join('');
  const query = rawQuery.split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return i < 0 ? [kv, ''] : [kv.slice(0, i), dec(kv.slice(i + 1))]; }).filter(([k]) => V2_SIGNS.has(k)).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => (v ? `${k}=${v}` : k)).join('&');
  const date = headerOf(headers, 'x-amz-date') === null ? one('date') : '';   // the vendor's rule: with x-amz-date there, the Date line is empty
  return crypto.createHmac('sha1', key).update([method, one('content-md5'), one('content-type'), date, `${vendor}${at}${rawPath}${query ? `?${query}` : ''}`].join('\n')).digest('base64');
}
/** THE VERDICT of one request against `keys` {id, key, token}: { code: 'ok' | the S3 error code, why, form: 'V4' | 'V2' | null, signed (V4's header list), region } */
export function judge(req, keys) {
  const auth = v4Parts(headerOf(req.headers, 'authorization')), two = auth ? null : v2Parts(headerOf(req.headers, 'authorization'));
  const no = (code, why) => ({ code, why, form: auth ? 'V4' : two ? 'V2' : null, signed: auth ? auth.signed : [], region: auth ? auth.region : null });
  if (!auth && !two) return no('AccessDenied', 'no V4 and no V2 signature in its Authorization header');
  if ((auth || two).id !== keys.id) return no('InvalidAccessKeyId', 'another access key id');
  if (keys.token && headerOf(req.headers, TOKEN_HEADER) !== keys.token) return no('InvalidToken', headerOf(req.headers, TOKEN_HEADER) === null ? 'no session token arrived' : 'another session token');
  const bare = auth ? req.headers.map(([k]) => String(k).toLowerCase()).filter((k) => (k === 'host' || k.startsWith('x-amz-')) && !auth.signed.includes(k)) : [];   // V2 signs every x-amz- header there is
  if (bare.length) return no('AccessDenied', `headers present and not signed: ${bare.join(', ')}`);
  if ((auth ? expectedSignature(req, keys.key, auth) : expectedV2(req, keys.key, keys.at || '')) !== (auth || two).signature) return no('SignatureDoesNotMatch', 'the signature is not the one of the request as it arrived');
  const said = headerOf(req.headers, 'x-amz-content-sha256');
  if (/^[0-9a-f]{64}$/.test(said || '') && said !== sha256(req.body || EMPTY)) return no('XAmzContentSHA256Mismatch', 'the body is not the one its hash names');
  return no('ok', '');
}
/** a request signed by the same rules (the suites' own requests to the stand-in: its road, never a proof of the rules) */
export function signedRequest({ method, url, headers, body = EMPTY }, keys, { signed, stamp = '20261221T000000Z', region = 'us-east-1' }) {
  const all = [...headers, ['x-amz-date', stamp], ['x-amz-content-sha256', sha256(body)], ...(keys.token ? [[TOKEN_HEADER, keys.token]] : [])];
  const names = [...new Set([...signed, 'host', 'x-amz-date', 'x-amz-content-sha256', ...(keys.token ? [TOKEN_HEADER] : [])])].sort();
  const scope = { day: stamp.slice(0, 8), region, service: 's3', signed: names }, req = { method, url, headers: all, body };
  return { ...req, headers: [...all, ['Authorization', `AWS4-HMAC-SHA256 Credential=${keys.id}/${scope.day}/${region}/s3/aws4_request, SignedHeaders=${names.join(';')}, Signature=${expectedSignature(req, keys.key, scope)}`]] };
}

/** …and one signed by V2 */
export function signedV2({ method, url, headers, body = EMPTY }, keys) {
  const all = [...headers, ['Date', 'Mon, 21 Dec 2026 00:00:00 UTC']];
  return { method, url, body, headers: [...all, ['Authorization', `AWS ${keys.id}:${expectedV2({ method, url, headers: all }, keys.key)}`]] };
}
/** IS THE FILE HANDED UNDER A NAME THE PROGRAM THAT NAME IS FOR — by its bytes, before anything starts it (主开发 r15106): null = yes; else what
 *  the name names instead (the value itself is never in the words) */
export function notTheProgram(file, sum) {
  try { if (!fs.statSync(file).isFile()) return 'something that is not a file'; } catch { return 'nothing there'; }
  try { return sha256(fs.readFileSync(file)) === sum ? null : 'a file whose SHA-256 is not that program\'s'; } catch { return 'a file that cannot be read'; }
}

/** a body sent in the vendor's chunked form (`aws-chunked`: a size line, the bytes, …, then trailers) → its bytes; null when it does not parse */
export function unchunk(body) {
  const out = []; let at = 0;
  for (;;) {
    const nl = body.indexOf('\r\n', at); if (nl < 0) return null;
    const m = /^([0-9a-f]+)(?:;.*)?$/i.exec(body.subarray(at, nl).toString('latin1')); if (!m) return null;
    const n = parseInt(m[1], 16); at = nl + 2;
    if (n === 0) return Buffer.concat(out);
    if (at + n + 2 > body.length) return null;
    out.push(body.subarray(at, at + n)); at += n + 2;
  }
}

function listing(bucket, objects, q) {
  const prefix = q.get('prefix') || '', delim = q.get('delimiter') || '', urlForm = q.get('encoding-type') === 'url', two = q.get('list-type') === '2';
  const say = (s) => xml(urlForm ? enc(s).replace(/%2F/g, '/') : s), files = [], folders = new Set();
  for (const k of [...objects.keys()].filter((x) => x.startsWith(prefix)).sort()) {
    const i = delim ? k.indexOf(delim, prefix.length) : -1;
    if (i >= 0) folders.add(k.slice(0, i + delim.length)); else files.push(k);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<ListBucketResult><Name>${xml(bucket)}</Name><Prefix>${say(prefix)}</Prefix>${two ? `<KeyCount>${files.length + folders.size}</KeyCount>` : '<Marker></Marker>'}<MaxKeys>1000</MaxKeys>${delim ? `<Delimiter>${say(delim)}</Delimiter>` : ''}${urlForm ? '<EncodingType>url</EncodingType>' : ''}<IsTruncated>false</IsTruncated>`
    + files.map((k) => { const o = objects.get(k); return `<Contents><Key>${say(k)}</Key><LastModified>${o.at.toISOString()}</LastModified><ETag>&quot;${md5(o.body)}&quot;</ETag><Size>${o.body.length}</Size><StorageClass>STANDARD</StorageClass></Contents>`; }).join('')
    + [...folders].map((f) => `<CommonPrefixes><Prefix>${say(f)}</Prefix></CommonPrefixes>`).join('') + '</ListBucketResult>\n';
}

/** THE STAND-IN: `keys` {id, key, token: '' | a session token}, one bucket, `objects` {name: text}; `proxy` {rewrite, dropToken}.
 *  `answer(req)` is its whole road in process; `listen({cert, pem} | null)` puts it behind a loopback port (TLS with a pair).
 *  `rec` = every request: what it was, the header as sent and as arrived, what was signed, the verdict. */
export function s3StandIn({ keys, bucket = 'shelf', objects = {}, proxy = {}, onRequest = () => { } }) {
  const S = { rec: [], objects: new Map(Object.entries(objects).map(([k, v]) => [k, { body: Buffer.from(v), meta: [], at: new Date() }])), port: null };
  S.answer = ({ method, url, headers, body = EMPTY }) => {
    let arrived = headers;
    if (proxy.dropToken) arrived = withHeader(arrived, TOKEN_HEADER, null);
    if (proxy.rewrite) arrived = withHeader(arrived, AE, REWRITTEN);
    const u = new URL(url, 'http://stand-in.invalid'), parts = u.pathname.split('/').slice(1).map(dec), name = parts.slice(1).join('/'), q = u.searchParams;
    const plain = ![...q.keys()].some((k) => ['uploads', 'uploadId', 'partNumber', 'location', 'versioning', 'acl', 'policy'].includes(k));
    const kind = parts[0] !== bucket || !plain ? 'other' : name ? ({ GET: 'get', HEAD: 'head', PUT: 'put' }[method] || 'other') : method === 'GET' ? 'list' : 'other';
    const req = { method, url, headers: arrived, body }, v = judge(req, keys), sent = headerOf(headers, AE), came = headerOf(arrived, AE);
    const r = { n: S.rec.length + 1, kind, method, url, query: url.includes('?'), sent, came, form: v.form, signed: v.signed, region: v.region, aeSigned: v.signed.includes(AE), tokenCame: headerOf(arrived, TOKEN_HEADER) !== null, tokenSigned: v.signed.includes(TOKEN_HEADER), code: v.code, why: v.why, headerAlone: null, bodyForm: null, status: 0 };
    S.rec.push(r);
    if (v.code === 'SignatureDoesNotMatch' && sent !== came) r.headerAlone = judge({ ...req, headers: withHeader(arrived, AE, sent) }, keys).code === 'ok';
    const reply = (status, h, out = '') => { r.status = status; const b = Buffer.from(out); return { status, headers: { 'Content-Length': b.length, 'x-amz-request-id': `R${r.n}`, ...h }, body: method === 'HEAD' ? EMPTY : b }; };
    const refuse = (status, code, why) => reply(status, { 'Content-Type': 'application/xml' }, `<?xml version="1.0" encoding="UTF-8"?>\n<Error><Code>${code}</Code><Message>${xml(why)}</Message><RequestId>R${r.n}</RequestId></Error>\n`);
    if (v.code !== 'ok') return refuse(403, v.code, v.why);
    if (kind === 'other') return refuse(501, 'NotImplemented', 'the stand-in does not speak this request');
    if (kind === 'list') return reply(200, { 'Content-Type': 'application/xml' }, listing(bucket, S.objects, q));
    if (kind === 'put') {
      const said = headerOf(arrived, 'x-amz-content-sha256') || '', chunked = said.startsWith('STREAMING-');
      const bytes = chunked ? unchunk(body) : body;
      r.bodyForm = said.startsWith('STREAMING-') || said === 'UNSIGNED-PAYLOAD' ? said : 'its hash';
      if (!bytes) return refuse(400, 'IncompleteBody', 'a chunked body that does not parse');
      S.objects.set(name, { body: Buffer.from(bytes), meta: arrived.filter(([k]) => /^x-amz-meta-/i.test(k)), at: new Date() });
      return reply(200, { ETag: `"${md5(bytes)}"` });
    }
    const o = S.objects.get(name);
    if (!o) return refuse(404, 'NoSuchKey', 'no such object');
    const h = { 'Content-Type': 'application/octet-stream', ETag: `"${md5(o.body)}"`, 'Last-Modified': o.at.toUTCString(), 'Accept-Ranges': 'bytes', ...Object.fromEntries(o.meta.map(([k, x]) => [k.toLowerCase(), x])) };
    const out = reply(200, h, o.body);
    out.headers['Content-Length'] = o.body.length;   // a HEAD says the object's size
    return out;
  };
  S.listen = async (pair = null) => {
    const on = (q, res) => {
      const chunks = []; onRequest();
      q.on('data', (d) => chunks.push(d)); q.on('error', () => { });
      q.on('end', () => { const a = S.answer({ method: q.method, url: q.url, headers: pairsOf(q.rawHeaders), body: Buffer.concat(chunks) }); res.writeHead(a.status, a.headers); res.end(a.body); });
    };
    S.server = pair ? https.createServer({ cert: pair.cert, key: pair.pem }, on) : http.createServer(on);
    await new Promise((r, no) => { S.server.on('error', no); S.server.listen(0, '127.0.0.1', r); });
    S.port = S.server.address().port;
    return S;
  };
  S.close = () => new Promise((r) => { if (!S.server) { r(); return; } S.server.close(() => r()); S.server.closeAllConnections(); });
  return S;
}

// THE ADDRESS READER: a process's own sockets (its fds' inodes looked up in its TCP tables) with the remote end of each
const LOOP_HEX = new Set(['0100007F', '00000000000000000000000001000000', '0000000000000000FFFF00000100007F']);
/** PURE over one TCP table's text: the remote ends of the rows whose inode is one of `inodes` (a listening row has none) → {near, far} */
export function remotesIn(table, inodes, name = 'tcp') {
  const out = { near: [], far: [] };
  for (const line of String(table).split('\n').slice(1)) {
    const f = line.trim().split(/\s+/);
    if (f.length < 10 || !inodes.has(f[9]) || f[3] === '0A') continue;
    const addr = f[2].split(':')[0];
    if (/^0+$/.test(addr)) continue;
    (LOOP_HEX.has(addr) ? out.near : out.far).push(`${name} ${f[2]}`);
  }
  return out;
}
export const startOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
/** the same for a process WE started, named by its number AND its start time (another start = another process: nothing read) */
export function remotesOf(pid, start) {
  const out = { near: [], far: [] }, inodes = new Set();
  if (!start || startOf(pid) !== start) return out;
  try { for (const fd of fs.readdirSync(`/proc/${pid}/fd`)) { try { const m = /^socket:\[(\d+)\]$/.exec(fs.readlinkSync(`/proc/${pid}/fd/${fd}`)); if (m) inodes.add(m[1]); } catch { } } } catch { return out; }
  for (const t of ['tcp', 'tcp6']) { try { const x = remotesIn(fs.readFileSync(`/proc/${pid}/net/${t}`, 'latin1'), inodes, t); out.near.push(...x.near); out.far.push(...x.far); } catch { } }
  return out;
}

// ── THE PROOF OF THE STAND-IN, with no program ──
// The vendor's published rows, both pages read on 2026-12-22, each at its repository's main branch. Every value is the page's own made-up
// one; the longer key is built here from its pieces.
//   · the signing test suite: github.com/awslabs/aws-c-auth, tests/aws-signing-test-suite/v4/<the row's name>/header-signed-request.txt,
//     its keys in the context.json beside get-vanilla-query-order-key-case
//   · the Go library's own test: github.com/aws/aws-sdk-go-v2, aws/signer/v4/v4_test.go, TestSignRequest
const SUITE_KEYS = { id: 'AKIDEXAMPLE', key: ['wJalrXUtnFEMI/K7MD', 'ENG+bPxRfiCY', 'EXAMPLEKEY'].join(''), token: '' };
const SUITE_AUTH = (signed, signature) => ['Authorization', `AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=${signed}, Signature=${signature}`];
const SUITE_HEAD = [['Host', 'example.amazonaws.com'], ['X-Amz-Date', '20150830T123600Z']];
const META = 'some-value=!@#$%^&* (+)';
export const VENDOR_ROWS = Object.freeze([
  { name: 'the signing test suite, get-vanilla-query-order-key-case', keys: SUITE_KEYS,
    req: { method: 'GET', url: '/?Param2=value2&Param1=value1', body: EMPTY, headers: [...SUITE_HEAD, SUITE_AUTH('host;x-amz-date', 'b97d918cfa904a5beff61c982a1b6f458b799221646efd99d3219ec94cdf2500')] } },
  { name: 'the signing test suite, get-header-value-trim', keys: SUITE_KEYS,
    req: { method: 'GET', url: '/', body: EMPTY, headers: [...SUITE_HEAD, ['My-Header1', ' value1'], ['My-Header2', ' "a   b   c"'], SUITE_AUTH('host;my-header1;my-header2;x-amz-date', 'acc3ed3afb60bb290fc8d2dd0098b9911fcaa05412b367055dee359757a9c736')] } },
  { name: 'the signing test suite, post-x-www-form-urlencoded (its body by its hash)', keys: SUITE_KEYS,
    req: { method: 'POST', url: '/', body: Buffer.from('Param1=value1'), headers: [...SUITE_HEAD, ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', '13'], ['x-amz-content-sha256', '9095672bbd1f56dfc5b65f3e153adc8731a4a654192329106275f4c7b24d0b6e'],
      SUITE_AUTH('content-length;content-type;host;x-amz-content-sha256;x-amz-date', 'd3875051da38690788ef43de4db0d8f280229d82040bfac253562e56c3f20e0b')] } },
  { name: 'the Go library rclone signs with, its own TestSignRequest (a session token signed)', keys: { id: 'AKID', key: 'SECRET', token: 'SESSION' },
    req: { method: 'POST', url: '/bucket/key-._~%2C%21%40%23%24%25%5E%26%2A%28%29', body: Buffer.from('{}'), headers: [['Host', 'dynamodb.us-east-1.amazonaws.com'], ['Content-Length', '2'], ['Content-Type', 'application/x-amz-json-1.0'], ['X-Amz-Date', '19700101T000000Z'],
      ['X-Amz-Meta-Other-Header', META], ['X-Amz-Meta-Other-Header_With_Underscore', META], ['X-Amz-Meta-Other-Header_With_Underscore', META], ['X-Amz-Security-Token', 'SESSION'], ['X-Amz-Target', 'prefix.Operation'],
      ['Authorization', 'AWS4-HMAC-SHA256 Credential=AKID/19700101/us-east-1/dynamodb/aws4_request, SignedHeaders=content-length;content-type;host;x-amz-date;x-amz-meta-other-header;x-amz-meta-other-header_with_underscore;x-amz-security-token;x-amz-target, Signature=a518299330494908a70222cec6899f6f32f297f8595f6df1776d998936652ad9']] } },
]);

// V2's published rows. The vendor's: its S3 guide, «Signing and authenticating REST requests», the examples Object GET, Object PUT, List and
// Fetch (github.com/awsdocs/amazon-s3-developer-guide, doc_source/RESTAuthentication.md, read 2026-12-22): each names its bucket by its
// host, so `at` puts it back. The last: the Go library rclone's own V2 signer says it was taken from (github.com/mitchellh/goamz,
// s3/sign_test.go, TestSignWithIAMToken, read the same day), the one with an x-amz- header in its signature. Every key is made up by its
// page and built here from its pieces.
const V2_KEYS = { id: ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join(''), key: ['wJalrXUtnFEMI/K7MD', 'ENG/bPxRfiCY', 'EXAMPLEKEY'].join(''), token: '', at: '/awsexamplebucket1' };
const v2Row = (name, method, url, date, signature, more = []) => ({ name: `the S3 guide, ${name}`, keys: V2_KEYS, req: { method, url, body: EMPTY, headers: [['Host', 'awsexamplebucket1.us-west-1.s3.amazonaws.com'], ['Date', date], ...more, ['Authorization', `AWS ${V2_KEYS.id}:${signature}`]] } });
const GO_KEYS = { id: ['0PN5J17HBG', 'ZHT7JJ3X82'].join(''), key: ['uV3F3YluFJax1c', 'knvbcGwgjvx4Qp', 'vB+leU8dUj2o'].join(''), token: 'totallysecret' };
export const VENDOR_V2 = Object.freeze([
  v2Row('Object GET', 'GET', '/photos/puppy.jpg', 'Tue, 27 Mar 2007 19:36:42 +0000', 'qgk2+6Sv9/oM7G3qLEjTH1a1l1g='),
  v2Row('Object PUT', 'PUT', '/photos/puppy.jpg', 'Tue, 27 Mar 2007 21:15:45 +0000', 'iqRzw+ileNPu1fhspnRs8nOjjIA=', [['Content-Type', 'image/jpeg'], ['Content-Length', '94328']]),
  v2Row('List', 'GET', '/?prefix=photos&max-keys=50&marker=puppy', 'Tue, 27 Mar 2007 19:42:41 +0000', 'm0WP8eCtspQl5Ahe6L1SozdX9YA='),
  v2Row('Fetch (a signed query name)', 'GET', '/?acl', 'Tue, 27 Mar 2007 19:44:46 +0000', '82ZHiFIjc+WbcwFKGUVEQspPn+0='),
  { name: 'the library rclone\'s V2 signer was taken from, its TestSignWithIAMToken (an x-amz- header signed)', keys: GO_KEYS,
    req: { method: 'GET', url: '/', body: EMPTY, headers: [['Host', 's3.amazonaws.com'], ['Date', 'Wed, 28 Mar 2007 01:29:59 +0000'], [TOKEN_HEADER, 'totallysecret'], ['Authorization', `AWS ${GO_KEYS.id}:SJ0yQO7NpHyXJ7zkxY+/fGQ6aUw=`]] } },
]);

/** the legs both suites run: ok(cond, name, detail) */
export function signProofLegs(ok) {
  const code = (row, req = {}, keys = {}) => judge({ ...row.req, ...req }, { ...row.keys, ...keys }).code, NOT = 'SignatureDoesNotMatch';
  for (const row of VENDOR_ROWS) {
    const h = row.req.headers, moved = (name) => h.map(([k, v]) => (k.toLowerCase() === name ? [k, v + '0'] : [k, v]));
    ok(code(row) === 'ok', `the vendor's published signature is accepted: ${row.name}`, judge(row.req, row.keys));
    const reds = { 'another key': code(row, {}, { key: row.keys.key + '0' }), 'its host moved': code(row, { headers: moved('host') }), 'its date moved': code(row, { headers: moved('x-amz-date') }), 'its path moved': code(row, { url: row.req.url.replace('/', '/0') }), 'a query added': code(row, { url: row.req.url + (row.req.url.includes('?') ? '&' : '?') + 'z=1' }), 'another method': code(row, { method: 'PUT' }) };
    ok(Object.values(reds).every((c) => c === NOT), `RED: refused with one thing moved (${Object.keys(reds).join(', ')}): ${row.name}`, reds);
  }
  const last = VENDOR_ROWS[VENDOR_ROWS.length - 1], noToken = last.req.headers.filter(([k]) => k !== 'X-Amz-Security-Token');
  ok(code(last, { headers: noToken }) === 'InvalidToken' && code(last, {}, { token: 'ANOTHER' }) === 'InvalidToken', 'RED: the row with a session token is refused without it, and with another one');
  ok(code(VENDOR_ROWS[2], { body: Buffer.from('Param1=value2') }) === 'XAmzContentSHA256Mismatch', 'RED: a body that is not the one its signed hash names is refused');
  for (const row of VENDOR_V2) {
    const moved = (name) => row.req.headers.map(([k, v]) => (k.toLowerCase() === name ? [k, v + '0'] : [k, v]));
    ok(code(row) === 'ok' && judge(row.req, row.keys).form === 'V2', `V2, the published signature is accepted: ${row.name}`, judge(row.req, row.keys));
    const reds = { 'another key': code(row, {}, { key: row.keys.key + '0' }), 'its date moved': code(row, { headers: moved('date') }), 'its path moved': code(row, { url: row.req.url.replace('/', '/0') }), 'another method': code(row, { method: 'HEAD' }), 'a signed query name added': code(row, { url: row.req.url + (row.req.url.includes('?') ? '&' : '?') + 'uploads' }), 'an x-amz- header added': code(row, { headers: [...row.req.headers, ['x-amz-meta-a', '1']] }) };
    ok(Object.values(reds).every((c) => c === NOT), `V2, RED: refused with one thing moved (${Object.keys(reds).join(', ')}): ${row.name}`, reds);
  }

  // the programs' own fence: a file is taken by its bytes alone. This module's own file stands for one
  const here = fileURLToPath(import.meta.url), sum = sha256(fs.readFileSync(here)), fence = [notTheProgram(here, sum), notTheProgram(here, sha256('other bytes')), notTheProgram(path.dirname(here), sum), notTheProgram(here + '.none', sum)];
  ok(fence[0] === null && fence.slice(1).every((x) => typeof x === 'string') && new Set(fence).size === 4 && !fence.some((x) => String(x).includes(path.sep)), 'a program is taken by the SHA-256 of its bytes; other bytes, a folder and nothing there are each refused by name, no path in the words', fence);

  // the storage's own road, by requests signed here: what a rewritten header does to a signature that holds it, and to one that does not
  const keys = { id: 'STANDIN', key: crypto.randomBytes(12).toString('hex'), token: '' }, temp = { ...keys, token: crypto.randomBytes(9).toString('hex') };
  const ask = (k, signed, o = {}) => signedRequest({ method: 'GET', url: '/shelf/a.txt?x-id=GetObject', headers: [['Host', 'stand-in.invalid'], ['Accept-Encoding', 'identity']], ...o }, k, { signed });
  const run = (k, proxy, req) => { const S = s3StandIn({ keys: k, objects: { 'a.txt': 'hello\n', 'sub/b.txt': 'b' }, proxy }), a = S.answer(req); return { S, a, r: S.rec[0] }; };
  for (const [what, k] of [['permanent', keys], ['temporary', temp]]) {
    const plain = run(k, {}, ask(k, [AE])), left = run(k, { rewrite: true }, ask(k, [AE])), out = run(k, { rewrite: true }, ask(k, []));
    ok(plain.a.status === 200 && plain.a.body.toString() === 'hello\n' && plain.r.aeSigned, `${what} keys, the header signed, the proxy passing it: the object is served`, plain.r);
    ok(left.a.status === 403 && left.r.code === NOT && left.r.aeSigned && left.r.headerAlone === true && left.a.body.includes(`<Code>${NOT}</Code>`), `${what} keys, the header SIGNED and rewritten: refused with ${NOT}, and that header alone is the cause`, left.r);
    ok(out.a.status === 200 && !out.r.aeSigned && out.r.came === REWRITTEN, `${what} keys, RED: the same rewriting proxy, the header NOT signed: served`, out.r);
  }
  const byV2 = (o = {}) => signedV2({ method: 'GET', url: '/shelf/a.txt?x-id=GetObject', headers: [['Host', 'stand-in.invalid'], ['Accept-Encoding', 'identity'], ['x-amz-meta-a', 'one']], ...o }, keys);
  const v2 = run(keys, { rewrite: true }, byV2()), v2Other = run({ ...keys, key: keys.key + '0' }, { rewrite: true }, byV2());
  ok(v2.a.status === 200 && v2.r.form === 'V2' && !v2.r.aeSigned && v2.r.came === REWRITTEN, 'permanent keys by V2, the same rewriting proxy: served (V2 holds no such header)', v2.r);
  ok(v2Other.r.code === NOT && v2Other.r.headerAlone === false, 'V2, RED: a storage holding another key refuses, and does not lay it on the rewritten header', v2Other.r);
  const other = run({ ...keys, key: keys.key + '0' }, { rewrite: true }, ask(keys, [AE]));
  ok(other.r.code === NOT && other.r.headerAlone === false, 'RED: a storage holding another key refuses too, and does NOT lay it on the rewritten header', other.r);
  ok(run(temp, { dropToken: true }, ask(temp, [])).r.code === 'InvalidToken', 'temporary keys, the token taken off on its way: refused by its own name');
  const bare = ask(keys, []); bare.headers.push([TOKEN_HEADER, 'unsigned']);
  ok(run(keys, {}, bare).r.code === 'AccessDenied', 'a session token present and not signed: refused by its own name');
  ok(run(keys, {}, { method: 'GET', url: '/shelf/a.txt', headers: [['Host', 'stand-in.invalid']] }).r.code === 'AccessDenied', 'a request with no signature: refused');

  // its answers, as an S3 program reads them
  const list = run(keys, {}, ask(keys, [], { url: '/shelf?delimiter=%2F&encoding-type=url&prefix=' }));
  ok(list.r.kind === 'list' && list.a.body.includes('<Key>a.txt</Key>') && list.a.body.includes('<CommonPrefixes><Prefix>sub/</Prefix></CommonPrefixes>') && !list.a.body.includes('b.txt'), 'a listing names the root\'s file and its folder, not the folder\'s own file', list.a.body.toString());
  const head = run(keys, {}, ask(keys, [], { method: 'HEAD', url: '/shelf/a.txt' }));
  ok(head.r.kind === 'head' && head.a.headers['Content-Length'] === 6 && head.a.body.length === 0, 'a stat says the size and sends no body', head.a.headers);
  ok(run(keys, {}, ask(keys, [], { url: '/shelf/none.txt' })).a.status === 404 && run(keys, {}, ask(keys, [], { url: '/shelf?location' })).a.status === 501, 'an object that is not there is a 404; a request it does not speak is a 501, never an answer made up');
  const put = run(keys, {}, ask(keys, [], { method: 'PUT', url: '/shelf/w.txt', body: Buffer.from('written') }));
  ok(put.a.status === 200 && put.S.objects.get('w.txt').body.toString() === 'written', 'a write is kept', put.r);
  const framed = unchunk(Buffer.from('4;chunk-signature=0\r\nabcd\r\n2\r\nef\r\n0\r\nx-amz-checksum-crc32:AAAA\r\n\r\n'));
  ok(!!framed && framed.toString() === 'abcdef' && unchunk(Buffer.from('4\r\nab')) === null, 'a body in the vendor\'s chunked form is read to its bytes; a cut one is refused');

  // the address reader
  const row = (remote, inode, state = '01') => `   0: 0100007F:9C40 ${remote} ${state} 00000000:00000000 00:00000000 00000000  1000        0 ${inode} 1`;
  const table = ['  sl  local_address rem_address   st', row('0100007F:1F90', 11), row('010200C0:01BB', 12), row('010200C0:01BB', 13), row('00000000:0000', 14, '0A')].join('\n');
  const own = remotesIn(table, new Set(['11', '12', '14']));
  ok(own.near.length === 1 && own.far.length === 1 && own.far[0].includes('010200C0'), 'the address reader: a planted remote address of the process is named, its loopback socket is near, another process\'s row and a listening one are not read', own);
}
