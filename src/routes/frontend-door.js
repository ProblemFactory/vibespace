'use strict';
// THE PAIR DOOR (row B-3dc8 P2 U2b — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, lines 2, 3 and 8):
//   POST|OPTIONS /api/frontend/pair — a frontend of the person's own (an app, a command-line tool, a web page on another origin)
//   asks to be paired, or reads its own request's state. It is a DOOR (src/door.js: method- and shape-exact): the cookie is never
//   read here and the same-origin rule does not judge it; its credential is ITS OWN SIGNATURE in X-VibeSpace-Frontend (never
//   Authorization), so the gate's «token» pass is unreachable from another origin.
// THE ORDER (the webhook door's, src/webhook-auth.js) — EVERY refusal before a byte of the body is read:
//   ① the method (POST; OPTIONS is the preflight, answered from memory) · ② the stranger gate per client address (counted on
//   refusals only) · ③ the request line and the header's shape (bounded patterns, ≤ 400 characters; the pair road's id is «-»)
//   · ④ the store held ⇒ ONE «try again later»; no live word and no live request ⇒ the door is SHUT: one fixed answer, nothing read
//   · ⑤ the stamp within ±60 s (refused with the hub's own time) · ⑥ any Content-Encoding refused · ⑦ a declared length over 2 KB
//   refused — THEN one bounded raw read of at most 2 KB (the door's own: no shared parser touches it, server.js OWN_BODY_RE), the
//   sha256 of THOSE bytes, the key the body names (the pair road's key rides its body), the signature over the seven-line text
//   (src/frontend-key.js), the body's fields, THE STORE's KNOWLEDGE (主开发 r8944 (2): only a key with its own request or row, or one
//   naming a live word, goes further — a stranger's throwaway keys fill no memory), the key's own rate, then the nonce (noted only
//   after the signature verified and the rate allowed it; a full memory refuses). Every refusal from the store's knowledge on is
//   charged to the stranger gate, but a replay's.
// A caller with no word can tell whether pairing is open right now (a shut door answers pairing_closed before the signature; an
// open one judges the signature): the stated design (r8944, named in the kb) — no word, key, name or address is told.
// WHAT IT ANSWERS: {v:1, state} — pending (with the key words the person will compare), pinned (with the hub's own id for it),
// or gone (refused, ended or never: one word) — or {v:1, code}. An unknown, ended or spent word and a shut door are ONE answer.
// CORS on this door only: the asking origin echoed (the answer is the requester's own state), Allow-Methods POST, Allow-Headers
// X-VibeSpace-Frontend and Content-Type, Vary: Origin, and never credentials — a browser sends no cookie with it. An Origin of
// «null» is never pinnable (refused by name); no Origin at all is «not a web page».
// This file never reads the cookie, calls none of the person's verdicts, and hands its request to no shared function.
const crypto = require('crypto');
const FK = require('../frontend-key.js');
const FV = require('../frontend-verbs.js');
const WHO = require('../server/who-acts.js');   // who acts, by its own row: the person, this frontend as the device
const FR = require('../server/frontend-reads.js');   // what a read verb answers: a closed list of fields (U3)
const WA = require('../webhook-auth.js');      // the stranger gate and the client address: PURE, handed strings only
const { normOrigin } = require('../write-origin.js');   // the origin's ONE normal form (the dial facts use it too)

const HEADER = 'x-vibespace-frontend';
const BODY_MAX = 2048;          // the pair road's body: an op, a word, a key and a name
const VERB_BODY_MAX = 4096;     // a read verb's body: a mark and an id (U3)
const RATE_PER_MIN = 60;        // one key's requests at this door a minute (its status reads while it waits)
const STAMPS_MAX = 256;         // keys whose minute is remembered (a full table forgets only ended minutes, else refuses)
const STATUS = Object.freeze({ gone: 200, unknown_frontend: 401, frontend_revoked: 403, limit_unset: 429, not_granted: 403, unknown_verb: 404, bad_args: 400, not_found: 404, vault_locked_by_you: 423, rate: 429, request_line: 400, bad_header: 401, try_again: 503, pairing_closed: 403, clock: 401, encoding: 415, too_large: 413, bad_body: 400, bad_signature: 401, replayed: 401, busy: 503, frontend_limit: 429, origin_null: 403 });
const BODY_KEYS = Object.freeze({ pair: ['op', 'word', 'pub', 'name'], status: ['op', 'pub'] });

function register(app, { store, serverSetting = () => undefined, now = Date.now, getUserTodos = () => null, publicUrl = () => null, version = null, lockedByPerson = () => false } = {}) {
  const ipGate = WA.createIpGate();
  // THE BOOT FLOOR (主开发 r9143 (a)): the nonce memories live in memory only, so a stamp OLDER than this door's own start is refused
  // beside the clock verdict. (A stamp up to a minute AHEAD of the clock can still pass after a restart: the verbs only read.) NOT
  // CHARGED (r9240 (2)): after a backward step of the hub's own clock every good request would meet it — the hub's state, never the
  // caller's, as the store held is
  const bootSec = Math.floor(now() / 1000);
  const nonces = FK.createNonceMemory({ max: FK.nonceMaxFor(RATE_PER_MIN) * FK.WORD_MAX_PENDING });
  const stamps = new Map();   // key → its admitted times this minute
  const stats = { refusals: {}, bodyReads: 0, accepted: 0, last: null };
  const originOf = (req) => req.headers.origin;   // a FACT for the echo and the row (never a rule: the signature decides)
  const addrOf = (req) => WA.clientIp(req.socket && req.socket.remoteAddress, req.headers['x-forwarded-for'], serverSetting('webhook.trustProxyHops'));
  // the asking origin echoed — every origin at the pair door (its answer is the requester's own state); at the verb door only the
  // frontend's OWN stated origin (`only`)
  const echo = (req, res, only = null) => {
    res.set('Vary', 'Origin');
    const o = normOrigin(originOf(req));
    if (o && (!only || only(o))) res.set('Access-Control-Allow-Origin', o);
  };
  const preflightAllow = (res) => res.set({ 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'X-VibeSpace-Frontend, Content-Type', 'Access-Control-Max-Age': '600', 'Cache-Control': 'no-store' });
  const refuse = (res, code, step, extra = {}, headers = {}) => {
    stats.refusals[step] = (stats.refusals[step] || 0) + 1;
    stats.last = { step, code, at: now() };
    res.set({ 'Cache-Control': 'no-store', Connection: 'close', ...headers });   // a body never read is never drained
    res.status(STATUS[code] || 400).json({ v: 1, code, ...extra });
  };
  /** the door's OWN bounded read: at most BODY_MAX bytes, counted (a suite reads `bodyReads`) */
  const readRaw = (req, max = BODY_MAX) => new Promise((resolve) => {
    stats.bodyReads++;
    const chunks = []; let n = 0, done = false;
    const end = (v) => { if (!done) { done = true; resolve(v); } };
    req.on('data', (c) => { if (done) return; n += c.length; if (n > max) { req.pause(); end({ err: 'too_large' }); return; } chunks.push(c); });
    req.on('end', () => end({ body: Buffer.concat(chunks) }));
    req.on('error', () => end({ err: 'bad_body' }));
    req.on('close', () => end({ err: 'bad_body' }));
  });
  const keyRate = (pub, t) => {
    const st = (stamps.get(pub) || []).filter((x) => x > t - 60000);
    const v = FK.rateVerdict(st, t, RATE_PER_MIN);
    if (!v.ok) return v;
    if (!stamps.has(pub) && stamps.size >= STAMPS_MAX) { for (const [k, xs] of stamps) if (!xs.some((x) => x > t - 60000)) stamps.delete(k); if (stamps.size >= STAMPS_MAX) return { ok: false, why: 'busy' }; }
    st.push(t); stamps.set(pub, st);
    return v;
  };

  app.options('/api/frontend/pair', (req, res) => {
    const line = FK.requestLineVerdict('OPTIONS', req.originalUrl);
    echo(req, res);
    preflightAllow(res);
    res.status(line.ok && line.door === 'pair' ? 204 : 400).end();
  });

  app.post('/api/frontend/pair', (req, res) => { door(req, res).catch(() => { if (!res.headersSent) refuse(res, 'bad_body', 'throw'); }); });

  async function door(req, res) {
    const t = now(), addr = addrOf(req);
    echo(req, res);                                                                                          // the requester reads its own answer
    if (ipGate.blocked(addr, t)) return refuse(res, 'rate', 'ip', {}, { 'Retry-After': '60' });             // ②
    const line = FK.requestLineVerdict(req.method, req.originalUrl);                                         // ① ③
    if (!line.ok || line.door !== 'pair') { ipGate.charge(addr, t); return refuse(res, 'request_line', 'line', { why: line.why || 'path' }); }
    const h = FK.headerOf(req.headers[HEADER]);
    if (!h.ok || h.id !== null) { ipGate.charge(addr, t); return refuse(res, 'bad_header', 'header'); }
    if (store.held()) return refuse(res, 'try_again', 'held', {}, { 'Retry-After': '300' });               // ④
    if (!store.doorOpen()) { ipGate.charge(addr, t); return refuse(res, 'pairing_closed', 'shut'); }
    const tv = FK.timeVerdict(h.time, t);                                                                     // ⑤
    if (!tv.ok) { ipGate.charge(addr, t); return refuse(res, 'clock', 'time', { hubTime: tv.hubTime }); }
    if (h.time < bootSec) return refuse(res, 'clock', 'boot', { hubTime: Math.floor(t / 1000), why: 'before_start' });   // not charged (r9240 (2))
    if (req.headers['content-encoding'] !== undefined) return refuse(res, 'encoding', 'encoding');           // ⑥
    const cl = req.headers['content-length'];                                                                // ⑦
    if (cl !== undefined && !(/^[0-9]{1,7}$/.test(cl) && Number(cl) <= BODY_MAX)) return refuse(res, 'too_large', 'length');
    const rb = await readRaw(req);                                                                           // THE READ
    if (rb.err) return refuse(res, rb.err, 'read');
    const bodyHash = FK.bodyHashOf(new Uint8Array(rb.body), crypto);
    let v = null;
    try { v = JSON.parse(rb.body.toString('utf8')); } catch { v = null; }
    if (!v || typeof v !== 'object' || Array.isArray(v) || !FK.isPub(v.pub)) return refuse(res, 'bad_body', 'parse');
    const text = FK.signedText({ label: 'pair', id: null, verb: 'pair', time: h.time, nonce: h.nonce, bodyHash });
    if (!text || !FK.verify({ pub: v.pub, text, sig: h.sig }, crypto)) { ipGate.charge(addr, t); return refuse(res, 'bad_signature', 'signature'); }
    const keys = BODY_KEYS[v.op];
    if (!keys || Object.keys(v).some((k) => !keys.includes(k))) return refuse(res, 'bad_body', 'parse', { why: keys ? 'field' : 'op' });
    if (v.op === 'pair' && (typeof v.word !== 'string' || (v.name != null && typeof v.name !== 'string'))) return refuse(res, 'bad_body', 'parse', { why: 'field' });
    // r8944 (2): A STRANGER FILLS NOTHING. A signature proves only that the caller holds SOME key (anyone can make one): only a key the
    // store knows (its own request or a pinned row) or one naming a live word reaches the per-key memory; the rest is refused and
    // charged to the stranger gate. Then the key's own rate, THEN its nonce — and a refusal of either is charged too
    if (!store.knows(v.pub) && !(v.op === 'pair' && store.wordLive(v.word))) { ipGate.charge(addr, t); return v.op === 'status' ? refuse(res, 'gone', 'unknown', { state: 'gone' }) : refuse(res, 'pairing_closed', 'word'); }
    const rv = keyRate(v.pub, t);
    if (!rv.ok) { ipGate.charge(addr, t); return rv.why === 'busy' ? refuse(res, 'busy', 'rate', {}, { 'Retry-After': '60' }) : refuse(res, 'frontend_limit', 'rate', { freesAt: rv.freesAt }); }
    const nc = nonces.commit(h.nonce, h.time, Math.floor(t / 1000));                                          // after the verify and the rate
    if (nc === 'seen') return refuse(res, 'replayed', 'nonce');
    if (nc === 'full') { ipGate.charge(addr, t); return refuse(res, 'busy', 'nonce', {}, { 'Retry-After': '60' }); }
    let r;
    if (v.op === 'status') r = store.statusOf(v.pub);
    else {
      const stated = originOf(req);
      if (stated === 'null') return refuse(res, 'origin_null', 'origin');
      const origin = stated === undefined ? null : normOrigin(stated);
      if (stated !== undefined && !origin) return refuse(res, 'bad_body', 'origin');
      r = store.fileRequest({ word: v.word, pub: v.pub, name: v.name == null ? null : v.name, origin });
      if (!r.ok) return r.code === 'store_unreadable' ? refuse(res, 'try_again', 'held', {}, { 'Retry-After': '300' }) : refuse(res, r.code === 'pairing_closed' ? 'pairing_closed' : 'bad_body', 'word');
    }
    stats.accepted++;
    res.set('Cache-Control', 'no-store');
    res.json({ v: 1, state: r.state, ...(r.id ? { id: r.id } : {}), ...(r.keyWords ? { keyWords: r.keyWords } : {}), ...(r.endsAt ? { endsAt: r.endsAt } : {}) });
  }

  // ── THE VERB DOOR (U3): POST|OPTIONS /api/frontend/v1/<verb> — a PINNED frontend's signed read; the pair door's order with an id ──
  // frontend id → { m: its nonce memory, lim: its row's limit as THIS request read it } — dropped at its revoke. 主开发 r9143 (3): the
  // memory's bound follows the row's limit AS IT IS NOW (a raise forgets no live nonce; sized once, a raise answered «busy» and
  // charged the frontend's own address until the stranger gate shut it out of both doors)
  const memories = new Map();
  store.onRevoke.push((id) => { memories.delete(id); });
  // r9240 (3): the person LOWERING the limit leaves nonces admitted under the higher one live for up to two windows, so the memory
  // can answer «busy» to a frontend within its new limit — the hub's own state, never charged while that lasts (`loweredAt`)
  const memoryOf = (row, t = now()) => {
    let e = memories.get(row.id);
    if (!e) { const x = { lim: row.limitPerMinute, loweredAt: 0 }; x.m = FK.createNonceMemory({ max: () => FK.nonceMaxFor(x.lim || 1) }); memories.set(row.id, (e = x)); }
    if (Number(row.limitPerMinute) < Number(e.lim)) e.loweredAt = t;
    e.lim = row.limitPerMinute;
    return e;
  };
  const byLowering = (e, t) => !!e.loweredAt && t - e.loweredAt < 2 * FK.WINDOW_SEC * 1000;
  // SWITCH (A) of r8764 / r8980 (1), OFF: true ⇒ every verb refused `vault_locked_by_you` while the PERSON's own Lock stands. Its fact
  // (`lockedByPerson`) is the vault's lock hook (vault-engine onLock with why 'door', onUnlock) — not handed in while the switch is off
  const HOLD_ON_PERSONS_LOCK = false;
  // THE PREFLIGHT (r8980 (2)): the stranger gate first; only an origin some pinned frontend stated gets the allow lines; any other is
  // CHARGED and gets none — the door is no free oracle of which origins are pinned
  app.options('/api/frontend/v1/:verb', (req, res) => {
    const t = now(), addr = addrOf(req);
    if (ipGate.blocked(addr, t)) return refuse(res, 'rate', 'ip', {}, { 'Retry-After': '60' });
    const line = FK.requestLineVerdict('OPTIONS', req.originalUrl);
    const o = normOrigin(originOf(req));
    if (!line.ok || line.door !== 'verb' || !o || !store.pinnedOrigins().has(o)) { ipGate.charge(addr, t); res.set({ Vary: 'Origin', 'Cache-Control': 'no-store' }); return res.status(204).end(); }
    echo(req, res);
    preflightAllow(res);
    res.status(204).end();
  });

  app.post('/api/frontend/v1/:verb', (req, res) => { verbDoor(req, res).catch(() => { if (!res.headersSent) refuse(res, 'bad_body', 'throw'); }); });

  async function verbDoor(req, res) {
    const t = now(), addr = addrOf(req);
    if (ipGate.blocked(addr, t)) return refuse(res, 'rate', 'ip', {}, { 'Retry-After': '60' });
    const line = FK.requestLineVerdict(req.method, req.originalUrl);
    if (!line.ok || line.door !== 'verb') { ipGate.charge(addr, t); return refuse(res, 'request_line', 'line', { why: line.why || 'path' }); }
    const h = FK.headerOf(req.headers[HEADER]);
    if (!h.ok || h.id === null) { ipGate.charge(addr, t); return refuse(res, 'bad_header', 'header'); }
    // the store held is the hub's OWN state, never the caller's: NOT charged (r9143 (g)) — a pinned frontend retrying while it
    // lasts would otherwise shut its own address out of both doors
    if (store.held()) return refuse(res, 'try_again', 'held', {}, { 'Retry-After': '300' });
    const row = store.forDoor(h.id);
    if (!row) { ipGate.charge(addr, t); return refuse(res, 'unknown_frontend', 'unknown'); }
    echo(req, res, (o) => !!row.origin && o === row.origin);   // its OWN stated origin only (a revoked row too, for its one answer)
    if (row.state !== 'pinned') { ipGate.charge(addr, t); return refuse(res, 'frontend_revoked', 'revoked'); }
    const tv = FK.timeVerdict(h.time, t);
    if (!tv.ok) { ipGate.charge(addr, t); return refuse(res, 'clock', 'time', { hubTime: tv.hubTime }); }
    if (h.time < bootSec) return refuse(res, 'clock', 'boot', { hubTime: Math.floor(t / 1000), why: 'before_start' });   // not charged (r9240 (2))
    // r9143 (g): every refusal up to the rate is CHARGED (a pinned frontend never sends these), the store held excepted (above)
    if (req.headers['content-encoding'] !== undefined) { ipGate.charge(addr, t); return refuse(res, 'encoding', 'encoding'); }
    const cl = req.headers['content-length'];
    if (cl !== undefined && !(/^[0-9]{1,7}$/.test(cl) && Number(cl) <= VERB_BODY_MAX)) { ipGate.charge(addr, t); return refuse(res, 'too_large', 'length'); }
    const rb = await readRaw(req, VERB_BODY_MAX);                                                            // THE READ
    if (rb.err) { ipGate.charge(addr, t); return refuse(res, rb.err, 'read'); }
    const bodyHash = FK.bodyHashOf(new Uint8Array(rb.body), crypto);
    const text = FK.signedText({ label: 'verb', id: row.id, verb: line.verb, time: h.time, nonce: h.nonce, bodyHash });
    if (!text || !FK.verify({ pub: row.pub, text, sig: h.sig }, crypto)) { ipGate.charge(addr, t); return refuse(res, 'bad_signature', 'signature'); }
    // r9143 (e): the nonce LOOKED UP before the limit — a replay never spends the frontend's own minute (and is not charged)
    const memE = memoryOf(row, t), mem = memE.m;
    if (mem.seen(h.nonce, Math.floor(t / 1000))) return refuse(res, 'replayed', 'nonce');
    const rv = store.admit(row.id, t);                                                                       // its OWN limit
    if (!rv.ok) { ipGate.charge(addr, t); return refuse(res, rv.why === 'limit_unset' ? 'limit_unset' : 'frontend_limit', 'rate', rv.freesAt ? { freesAt: rv.freesAt } : {}); }
    const nc = mem.commit(h.nonce, h.time, Math.floor(t / 1000));
    if (nc === 'seen') return refuse(res, 'replayed', 'nonce');
    if (nc === 'full') { if (!byLowering(memE, t)) ipGate.charge(addr, t); return refuse(res, 'busy', 'nonce', {}, { 'Retry-After': '60' }); }   // r9240 (3): a busy the person's own lowering caused is not charged
    if (HOLD_ON_PERSONS_LOCK && lockedByPerson()) return refuse(res, 'vault_locked_by_you', 'lock');
    const vr = FV.rowOf(line.verb);
    if (!vr) return refuse(res, 'unknown_verb', 'verb');
    if (!FV.allowed(line.verb, row.scopes)) return refuse(res, 'not_granted', 'scope');
    let raw = null;
    if (rb.body.length) { try { raw = JSON.parse(rb.body.toString('utf8')); } catch { return refuse(res, 'bad_body', 'parse'); } }
    const av = vr.args(raw);
    if (!av.ok) return refuse(res, 'bad_args', 'args', { why: av.why });
    const a = WHO.as(WHO.ofFrontend(row), () => FR.answer(line.verb, av.args, { row, todos: getUserTodos(), publicUrl, version }));
    // A REVOKE MID-REQUEST: the generation read again right before the answer is sent — revoked or changed ⇒ no body
    const again = store.forDoor(row.id);
    if (!again || again.state !== 'pinned' || again.gen !== row.gen) return refuse(res, 'frontend_revoked', 'revoked-late');
    if (!a.ok) return refuse(res, a.code, 'answer', {}, a.code === 'try_again' ? { 'Retry-After': '30' } : {});
    stats.accepted++;
    res.set('Cache-Control', 'no-store');
    res.json(a.body);
  }
  return { stats: () => ({ ...JSON.parse(JSON.stringify(stats)), stamps: stamps.size, nonces: nonces.size }), ipGate, nonces };
}

module.exports = { register, BODY_MAX, VERB_BODY_MAX, RATE_PER_MIN };
