#!/usr/bin/env node
// THE FLEET's RELEASE SERVICE — the thin script (row B-079b, unit K4; 主开发 r6839 / r6845; the design memo of round 3).
// ONE holder of the design's only standing right: patch, on the Deployments the owner STAGED for this target, from the owner's
// open to the owner's close (the Role the owner's command renders through src/fleet-release-plan.js rightsOf). It loads the
// wire (src/pod-release-wire.js) and the plan (src/fleet-release-plan.js) from its own folder — the owner's command copies
// the three files into the `releaser-code` ConfigMap — so the pod's call and this check are ONE implementation.
//
// WHAT IT DOES, in order, for each request: ONE route (POST /v1/release; no health route: a probe is the platform's own
// connection check on the port), a per-source limit, the 1 KiB cap, the record read fresh (fail closed: unreadable ⇒ no act),
// the wire's check (the strict shape, the row's key BY THE NAME, the signature — before any field but the name is used), the
// plan's decision, the ONE act (a PATCH over the runtime's https with the mounted token and CA read fresh at each call; 10 s;
// no redirect; the answer's body never read), one closed-word log line AN ACT (a refused or unknown caller is a COUNT a minute).
// WHAT IT NEVER DOES: a child process, helm, kubectl, a read of a Secret, create, delete, scale, get, a queue, a file written,
// a dial of a pod. Nothing a pod said reaches the act's path or body, or a log line.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import nodeCrypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
/** the two PURE modules: beside this script when mounted from the code ConfigMap, else the tree's own src/ */
const load = (name) => require(fs.existsSync(path.join(HERE, name)) ? path.join(HERE, name) : path.join(HERE, '..', '..', 'src', name));
const W = load('pod-release-wire.js');
const P = load('fleet-release-plan.js');

export const DEFAULTS = Object.freeze({
  port: 8080,
  record: `/etc/release-record/${P.RECORD_KEY}`,
  credential: '/var/run/releaser/token',   // the hand-declared projected token's file (read fresh at each act)
  ca: '/var/run/releaser/ca.crt',
  actMs: 10000,              // the act's own limit
  headersMs: 5000,           // a request's headers, then its body: no slow trickle holds the holder
  bodyMs: 5000,
  perSource: Object.freeze({ burst: 5, everyMs: 2000 }),   // a token bucket per remote address
  connectionMs: null,        // ONE absolute deadline a connection (null: headers + body + act + 1 s)
  maxConnections: 64,        // r6930 F3: the server's own bound on open connections
  perSourceSockets: 4,       // r6930 F3: open connections one remote address may hold at once (no pod holds many trickles)
});
/** r6930 F4: values a header can carry — a mounted value or an address that cannot be one is NO act («closed», its count
 *  word), never a send that fails into «maybe» */
const HEADER_VALUE_RE = /^[\x21-\x7e]{1,8192}$/;
/** the platform's address judged whole (r7018's should): an IP the runtime reads as one, or a DNS name with a letter in it */
const hostOk = (h) => net.isIP(h) !== 0 || (/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i.test(h) && /[a-z]/i.test(h) && h.length <= 253);

/** THE DEFAULT TRANSPORT — the runtime's https: the mounted CA, verification on, no redirect followed (https.request follows
 *  none), the answer's body discarded unread. → { status, left }: `status` the platform's answer or null (none: a timeout, a
 *  cut, a refusal); `left` (主开发 r7086 (a)) TRUE once the secure connection stood AND the request was written — false for
 *  every failure before it (a refused connection, a connect timeout, a failed TLS check, a synchronous throw). An answer lost,
 *  cut or late AFTER the request left keeps `left` true. */
function httpsTransport({ host, port, method, path: p, headers, body, ca, timeoutMs }) {
  return new Promise((resolve) => {
    let done = false, connected = false, written = false;
    const end = (status) => { if (!done) { done = true; resolve({ status, left: Number.isInteger(status) || (connected && written) }); } };
    let req;
    try {
      req = https.request({ host, port, method, path: p, headers, ca, rejectUnauthorized: true, agent: false, timeout: timeoutMs }, (res) => { const s = res.statusCode; res.resume(); res.on('end', () => end(s)); res.on('error', () => end(s)); });
    } catch { end(null); return; }
    req.on('socket', (sock) => { sock.once('secureConnect', () => { connected = true; }); });
    req.on('finish', () => { written = true; });
    req.on('timeout', () => { req.destroy(); end(null); });
    req.on('error', () => end(null));
    const cap = setTimeout(() => { req.destroy(); end(null); }, timeoutMs + 1000);
    cap.unref();
    req.end(body);
  });
}

/** THE SERVICE — everything injected, so the heavy suite runs it in process against a stand-in API on the loopback:
 *  env (the platform's address), files (the record, the token, the CA: read fresh), now, transport, log, crypto. */
export function createReleaser({ env = process.env, opts = {}, readFile = (f) => fs.promises.readFile(f), now = () => Date.now(), transport = httpsTransport, log = (line) => process.stdout.write(line + '\n'), crypto = nodeCrypto } = {}) {
  const o = { ...DEFAULTS, ...opts };
  const host = String(env.KUBERNETES_SERVICE_HOST || ''), apiPort = Number(env.KUBERNETES_SERVICE_PORT || 0);
  const addressOk = hostOk(host) && Number.isInteger(apiPort) && apiPort >= 1 && apiPort <= 65535;   // F4: an address that can be one
  const memory = P.memoryOf();
  const inflight = new Set();          // a row whose act is on the wire: a second ask meanwhile is told «maybe»
  const buckets = new Map();           // remote address → { n, at }
  const counts = new Map();            // a closed word → how many this minute (the refused, the unknown, the service's own)
  let minute = 0;
  const say = (word, rest = '') => { if (!P.LOG_WORDS.includes(word)) throw new TypeError('not a log word'); log(`${new Date(now()).toISOString()} ${word}${rest ? ' ' + rest : ''}`); };
  /** a word that must not fill a disk: counted, said once a minute with its count */
  const flush = () => { const m = Math.floor(now() / 60000); if (m === minute) return; for (const [w, n] of counts) say(w === 'refused' ? 'refused a minute' : w, String(n)); counts.clear(); minute = m; };
  const count = (word) => { flush(); counts.set(word, (counts.get(word) || 0) + 1); };
  const flusher = setInterval(flush, 60000);   // a quiet minute still says the last one's counts
  flusher.unref();
  const sourceOk = (addr) => {
    const t = now(), b = buckets.get(addr) || { n: o.perSource.burst, at: t };
    b.n = Math.min(o.perSource.burst, b.n + (t - b.at) / o.perSource.everyMs); b.at = t;
    buckets.set(addr, b);
    if (buckets.size > 10000) for (const k of buckets.keys()) { buckets.delete(k); if (buckets.size <= 5000) break; }
    if (b.n < 1) return false;
    b.n -= 1; return true;
  };
  const reply = (res, text) => { res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text), 'Cache-Control': 'no-store', Connection: 'close' }); res.end(text); };
  const NOT_KNOWN = W.buildReply({ state: 'refused', code: 'not-known' });
  const PAUSED = W.buildReply({ state: 'refused', code: 'paused' });
  const CLOSED = W.buildReply({ state: 'refused', code: 'closed' });
  const MAYBE = W.buildReply({ state: 'maybe' });
  const RELEASED = W.buildReply({ state: 'released' });

  async function handle(req, res, body) {
    // r6845 (a) FAIL CLOSED AT EVERY ASK: the record read fresh — empty, unreadable, no namespace ⇒ no act
    let text = null;
    try { text = String(await readFile(o.record)); } catch { text = null; }
    const rec = text === null ? { ok: false } : P.recordOf(text);
    if (!rec.ok) { count('record unreadable'); return reply(res, PAUSED); }
    const record = rec.record;
    const shaped = W.shapeOf(body);
    if (!shaped) { count('refused'); return reply(res, NOT_KNOWN); }
    const proven = W.verifiedOf(shaped, { pubOf: (who) => { const r = P.rowOf(record, who); return r ? r.pub : null; }, crypto });
    if (!proven.ok) { count('refused'); return reply(res, NOT_KNOWN); }
    const d = P.decide(memory, record, proven, now());
    if (d.reply) {   // r6930 F6: «past the end» only when the reply IS closed by it; «released again» is no refusal
      if (d.reply === CLOSED && record.actUntil !== null && now() > record.actUntil) count('past the end: close me');
      else if (d.reply === RELEASED) count('released again');
      else count('refused');
      return reply(res, d.reply);
    }
    const row = d.act;
    // 主开发 r7086 THE LAW: «A PLACE AT THE CEILING IS HELD FROM THE DECISION, AND IT IS KEPT ONLY IF THE REQUEST LEFT. ONE finally
    // DECIDES IT, FROM THE TRANSPORT's OWN WORD.» Every exit below — the act in flight, no address, no credential, a transport that
    // failed before any byte left, and any exit nobody has named — is the same line: the finally gives the place back (P.unsent).
    let left = false, mine = false;
    try {
      if (inflight.has(row.who)) return reply(res, MAYBE);
      inflight.add(row.who); mine = true;   // (d): the row is IN FLIGHT before any wait (the credential's read included)
      if (!addressOk) { count('no platform address'); return reply(res, CLOSED); }   // r6845 (a): no address ⇒ no act
      let token = null, ca = null;
      try { token = String(await readFile(o.credential)).trim(); ca = await readFile(o.ca); } catch { token = null; }
      if (!token || !ca || !HEADER_VALUE_RE.test(token)) { count('credential unreadable'); return reply(res, CLOSED); }   // F4: a token no header can carry is no act
      const act = P.actOf(record, row);
      let out = null;
      try {
        out = await transport({ host, port: apiPort, method: act.method, path: act.path, body: act.body, ca, timeoutMs: o.actMs,
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': act.contentType, 'Content-Length': Buffer.byteLength(act.body), Accept: 'application/json' } });
      } catch { out = null; }
      left = !!out && out.left === true;
      if (!left) { count('not sent'); return reply(res, CLOSED); }   // (c): it did not leave — answered as a send that could not be made; nothing marked unknown
      const status = Number.isInteger(out.status) ? out.status : null;
      const a = P.afterAnswer(memory, record, row, status, now(), d.sentAt, d.epoch);   // F1 / F2: its own target and opening, its own send
      say(a.log, `${row.who} ${record.id}`);   // ONE line AN ACT: the record row's name (never the request's), the target, the word
      return reply(res, a.reply);
    } finally {
      if (mine) inflight.delete(row.who);
      if (!left) P.unsent(memory, record, row, d.sentAt, d.epoch);
    }
  }

  // the platform's timeouts as the server's OWN options: its check of a slow header runs every `connectionsCheckingInterval` (the
  // runtime's default is 30 s — a trickle would hold a socket that long)
  const server = http.createServer({ headersTimeout: o.headersMs, requestTimeout: o.headersMs + o.bodyMs, connectionsCheckingInterval: Math.min(1000, o.headersMs), maxHeaderSize: 4096 }, (req, res) => {
    if (req.method !== W.METHOD || req.url !== W.PATH) { count('refused'); res.writeHead(404, { 'Content-Length': 0, Connection: 'close' }); res.end(); return; }
    if (!sourceOk(String(req.socket.remoteAddress || ''))) { count('refused'); req.socket.destroy(); return; }   // over the limit: no reply (the pod asks again)
    const len = Number(req.headers['content-length']);
    if (Number.isFinite(len) && len > W.REQUEST_MAX) { count('refused'); req.socket.destroy(); return; }
    const parts = []; let size = 0, over = false;
    const timer = setTimeout(() => { over = true; count('refused'); req.socket.destroy(); }, o.bodyMs);
    timer.unref();
    req.on('data', (c) => { if (over) return; size += c.length; if (size > W.REQUEST_MAX) { over = true; clearTimeout(timer); count('refused'); req.socket.destroy(); return; } parts.push(c); });
    req.on('end', () => { clearTimeout(timer); if (over) return; handle(req, res, Buffer.concat(parts)).catch(() => { if (!res.headersSent) reply(res, MAYBE); }); });
    req.on('error', () => { clearTimeout(timer); });
  });
  server.keepAliveTimeout = 1000;
  // ONE request a connection (every reply closes it), so a connection has ONE absolute deadline: its headers, its body and its
  // act, plus a second — a trickle that keeps sending a byte now and then is cut all the same (the heavy suite's trickled header)
  // r6930 F3: the server's own bound on open connections, and a few at once a remote address
  server.maxConnections = o.maxConnections;
  const open = new Map();   // remote address → its open connections
  server.on('connection', (sock) => {
    const addr = String(sock.remoteAddress || ''), n = (open.get(addr) || 0) + 1;
    if (n > o.perSourceSockets) { count('refused'); sock.destroy(); return; }
    open.set(addr, n);
    const t = setTimeout(() => sock.destroy(), o.connectionMs || (o.headersMs + o.bodyMs + o.actMs + 1000)); t.unref();
    sock.on('close', () => { clearTimeout(t); const m = (open.get(addr) || 1) - 1; if (m > 0) open.set(addr, m); else open.delete(addr); });
  });
  // bytes the runtime's parser refuses (a body past its stated length, a broken header) are CUT with no reply — never the
  // runtime's own 400 text, which is no word of the closed lists
  server.on('clientError', (err, sock) => { count('refused'); sock.destroy(); });
  server.maxHeadersCount = 20;
  server.on('close', () => clearInterval(flusher));
  return { server, memory, startOk: addressOk };
}

/** THE START: fail closed — no platform address in the environment ⇒ said, and the process ends (the owner's status shows it) */
async function main() {
  const r = createReleaser();
  if (!r.startOk) { process.stdout.write(`${new Date().toISOString()} no platform address\n`); process.exit(1); }
  r.server.listen(Number(process.env.RELEASER_PORT || DEFAULTS.port), () => process.stdout.write(`${new Date().toISOString()} started\n`));
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
