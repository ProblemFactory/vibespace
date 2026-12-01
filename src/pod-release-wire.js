'use strict';
/**
 * THE POD RELEASE WIRE — PURE, requires NOTHING (row B-079b, unit K1; 主开发 r6837 / r6848; the design memo of round 3,
 * «THE WIRE»). The ONE implementation both sides load: the hub's engine (the pod's call) and the fleet's release service
 * (its script loads this same file from its mounted code: one file, so a one-sided edit cannot exist). No file, no socket,
 * no clock of its own: the caller hands `now`, `last` and the runtime's crypto (node:crypto) — this module only shapes,
 * signs and checks.
 *
 *   THE REQUEST   POST /v1/release, a JSON object of EXACTLY six own fields, at most 1 KiB:
 *                 { v: 1, who: the instance name, id: the target's id, t: milliseconds, say: 'go', sig }
 *   THE LINE      signedLine = [TAG, who, id, t, say].join('\n') — the bytes the Ed25519 signature covers
 *   THE OPEN      openRequest: the cap, the strict shape (own fields only, none repeated, none inherited), the row's key BY
 *                 THE NAME, the signature — and only then id, t and say are handed out. ONE refusal, «not-known», for every
 *                 caller it did not prove. NOTHING but the name is read before the signature holds: the shape stage builds
 *                 the line, the check reads the name, the line and the signature only (r6848 (b)).
 *   THE WINDOW    timeVerdict: within 120 s of the service's clock AND newer than the last time it accepted for the row.
 *   THE REPLY     { v: 1, state, code? }, at most 256 bytes, unsigned; parseReply answers null for anything outside the
 *                 closed lists (the pod reads that as «unreached»).
 *   THE KEYS      the pod's signing seed and the row's public key: each the 44-character base64 of 32 raw bytes, taken
 *                 through the fixed Ed25519 PKCS#8 and SPKI prefixes (the runtime's own form is settled by the suite).
 *
 * WHAT A REPLAY CAN DO (r6848 (c)), SAID PLAINLY: inside the 120 s window — and after a restart of the service, whose memory
 * of the last accepted time is gone — a replayed request can only ask AGAIN for the pod that asked: the signature binds the
 * name, the id, the time and the word, and the act is that row's own release, once a target. That is the design, not a gap:
 * no stored file is added to «fix» it (a file of times would be a store the service does not keep).
 *
 * WHAT A CALLER CAN LEARN, SAID PLAINLY (r6866): a caller can TIME which names have a row (a name with no row is refused before
 * any signature check; one with a row costs a verify). An instance's name is no secret here: it is the instance's own host name.
 */

const PATH = '/v1/release';
const METHOD = 'POST';
const TAG = 'vibespace-pod-release/1';
const REQUEST_MAX = 1024;          // bytes
const REPLY_MAX = 256;             // bytes
const WINDOW_MS = 120 * 1000;
const SAYS = Object.freeze(['go']);
const REPLY_STATES = Object.freeze(['released', 'maybe', 'held', 'refused']);
const REPLY_CODES = Object.freeze(['not-known', 'clock', 'not-the-target', 'paused', 'not-staged', 'closed', 'gone']);
const FIELDS = Object.freeze(['v', 'who', 'id', 't', 'say', 'sig']);
const REPLY_FIELDS = Object.freeze(['v', 'state', 'code']);
// the instance name (the chart's VIBESPACE_INSTANCE_NAME = its value `user`): a DNS label of at most 53 characters, so that
// the chart's object names «vibespace-<user>» stay 63-character names (derived from the chart's name helper)
const WHO_RE = /^[a-z0-9](?:[a-z0-9-]{0,51}[a-z0-9])?$/;
// the target's id — EQUAL to src/pod-update-model.js ID_RE (copied: this file requires nothing; its suite holds them equal)
const ID_RE = /^[a-z0-9](?:[a-z0-9.-]{0,38}[a-z0-9])?$/;
// the base64 of a 64-byte Ed25519 signature, in its ONE spelling (r6866 (1)): the 86th character carries only 2 bits, so it is
// one of the canonical four — sixteen spellings of one signature would all decode to the same bytes
const SIG_RE = /^[A-Za-z0-9+/]{85}[AQgw]==$/;
const KEY_RE = /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/;  // the base64 of 32 bytes (a seed or a public key)
const NAME_RE = /^[a-z]{1,8}$/;                            // a field's name: own, plain — never «__proto__», never escaped
const PKCS8_ED25519 = '302e020100300506032b657004220420';  // the fixed DER head of an Ed25519 private key, before its seed
const SPKI_ED25519 = '302a300506032b6570032100';          // the fixed DER head of an Ed25519 public key, before its bytes
const NOT_KNOWN = Object.freeze({ ok: false, code: 'not-known' });

/** bytes (a Buffer / Uint8Array) or a string → the text, or null when over `max` bytes (refused before anything parses) */
function textOf(input, max) {
  if (typeof input === 'string') return input.length > max ? null : input;   // a non-ASCII byte is refused by the parser
  if (input && typeof input.length === 'number' && typeof Buffer !== 'undefined' && (Buffer.isBuffer(input) || input instanceof Uint8Array)) {
    if (input.length > max) return null;
    return Buffer.from(input).toString('latin1');
  }
  return null;
}

/** THE STRICT PARSE of a flat JSON object: own fields only — each name plain lower case (never «__proto__», never an escape),
 *  none repeated; each value a string of printable ASCII with no escape, or a whole number. → a Map, or null. No JSON.parse:
 *  nothing is inherited, nothing collapses (a repeated field is refused, never «the last one wins»). */
function flatPairs(text) {
  const s = String(text), n = s.length;
  let i = 0;
  const ws = () => { while (i < n && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n' || s[i] === '\r')) i++; };
  const str = () => {
    if (s[i] !== '"') return null;
    let j = i + 1;
    for (; j < n && s[j] !== '"'; j++) { const c = s.charCodeAt(j); if (c < 0x20 || c > 0x7e || c === 0x5c) return null; }
    if (j >= n) return null;
    const v = s.slice(i + 1, j); i = j + 1; return v;
  };
  const int = () => { const m = /^(?:0|[1-9][0-9]{0,15})(?![0-9.eE])/.exec(s.slice(i, i + 18)); if (!m) return null; i += m[0].length; return Number(m[0]); };
  ws();
  if (s[i] !== '{') return null;
  i++;
  const pairs = new Map();
  ws();
  if (s[i] === '}') { i++; ws(); return i === n ? pairs : null; }
  for (;;) {
    ws();
    const k = str();
    if (k === null || !NAME_RE.test(k) || pairs.has(k)) return null;
    ws();
    if (s[i] !== ':') return null;
    i++; ws();
    const v = s[i] === '"' ? str() : int();
    if (v === null) return null;
    pairs.set(k, v);
    ws();
    if (s[i] === ',') { i++; continue; }
    if (s[i] === '}') { i++; ws(); return i === n ? pairs : null; }
    return null;
  }
}

/** THE ONE SIGNED LINE: the bytes the signature covers (the patterns allow no newline, so it is unambiguous) */
function signedLine({ who, id, t, say }) { return [TAG, who, id, String(t), say].join('\n'); }

/** the request's fields judged by shape alone (each its pattern) → true | false */
const fieldsOk = (f) => f.v === 1 && typeof f.who === 'string' && WHO_RE.test(f.who) && typeof f.id === 'string' && ID_RE.test(f.id)
  && Number.isSafeInteger(f.t) && f.t >= 0 && typeof f.say === 'string' && SAYS.includes(f.say) && typeof f.sig === 'string' && SIG_RE.test(f.sig);

/** THE SHAPE STAGE: bytes → { who, sig, line, id, t, say } (the line built HERE, so the check reads nothing else) | null */
function shapeOf(input) {
  const s = textOf(input, REQUEST_MAX);
  if (s === null) return null;
  const p = flatPairs(s);
  if (!p || p.size !== FIELDS.length || [...p.keys()].some((k) => !FIELDS.includes(k))) return null;
  const f = { v: p.get('v'), who: p.get('who'), id: p.get('id'), t: p.get('t'), say: p.get('say'), sig: p.get('sig') };
  if (!fieldsOk(f)) return null;
  return Object.freeze({ who: f.who, sig: f.sig, line: signedLine(f), id: f.id, t: f.t, say: f.say });
}

/** THE CHECK STAGE (r6848 (b): the order is a law): the row's key BY THE NAME, the signature over the line — reading the
 *  name, the line and the signature ONLY; id, t and say are read only once the signature holds. → the proven fields | the
 *  one refusal */
function verifiedOf(shaped, opts) {
  const { pubOf, crypto } = opts || {};   // r6866 (3): no options at all, or null in their place: the one refusal, never a throw
  let pub = null;
  try { pub = pubOf(shaped.who); } catch { pub = null; }
  if (typeof pub !== 'string' || !KEY_RE.test(pub)) return NOT_KNOWN;
  let good = false;
  try { good = crypto.verify(null, Buffer.from(shaped.line, 'latin1'), keyOfPublic(pub, crypto), Buffer.from(shaped.sig, 'base64')) === true; } catch { good = false; }
  if (!good) return NOT_KNOWN;
  return Object.freeze({ ok: true, who: shaped.who, id: shaped.id, t: shaped.t, say: shaped.say });
}

/** THE OPEN: the cap, the strict shape, the row's key by the name, the signature — then the fields. One refusal for all. */
function openRequest(input, opts) {
  const shaped = shapeOf(input);
  if (!shaped) return NOT_KNOWN;
  return verifiedOf(shaped, opts);
}

/** THE WINDOW: within WINDOW_MS of the service's clock AND newer than the last time accepted for the row → 'ok' | 'clock' */
function timeVerdict(t, now, last = null) {
  if (!Number.isSafeInteger(t) || !Number.isFinite(now) || Math.abs(now - t) > WINDOW_MS) return 'clock';
  if (last != null && !(t > last)) return 'clock';
  return 'ok';
}

const keyBytes = (b64, name) => { if (typeof b64 !== 'string' || !KEY_RE.test(b64)) throw new TypeError(`not a ${name}: the base64 of 32 bytes`); return Buffer.from(b64, 'base64'); };
/** the pod's signing seed (base64 of 32 bytes) → the runtime's private key, through the fixed PKCS#8 head */
function keyOfSeed(seed, crypto) { return crypto.createPrivateKey({ key: Buffer.concat([Buffer.from(PKCS8_ED25519, 'hex'), keyBytes(seed, 'seed')]), format: 'der', type: 'pkcs8' }); }
/** a row's public key (base64 of 32 bytes) → the runtime's public key, through the fixed SPKI head */
function keyOfPublic(pub, crypto) { return crypto.createPublicKey({ key: Buffer.concat([Buffer.from(SPKI_ED25519, 'hex'), keyBytes(pub, 'public key')]), format: 'der', type: 'spki' }); }
/** the seed's public half, as the owner's record holds it (base64 of 32 bytes) */
function publicOfSeed(seed, crypto) {
  const der = crypto.createPublicKey(keyOfSeed(seed, crypto)).export({ format: 'der', type: 'spki' });
  return Buffer.from(der).subarray(SPKI_ED25519.length / 2).toString('base64');
}

/** THE POD's REQUEST: the six fields, signed with the seed → the body's text. A field of another shape is a programming
 *  error (thrown), never sent. */
function buildRequest({ who, id, t, say = 'go' }, seed, crypto) {
  const f = { v: 1, who, id, t, say, sig: 'A'.repeat(86) + '==' };
  if (!fieldsOk(f)) throw new TypeError('not a pod release request');
  const sig = Buffer.from(crypto.sign(null, Buffer.from(signedLine(f), 'latin1'), keyOfSeed(seed, crypto))).toString('base64');
  const text = JSON.stringify({ v: 1, who, id, t, say, sig });
  if (text.length > REQUEST_MAX) throw new TypeError('the pod release request is over its cap');
  return text;
}

/** THE SERVICE's REPLY → its text; a state or a code outside the lists is a programming error (thrown) */
function buildReply({ state, code } = {}) {
  if (!REPLY_STATES.includes(state) || (state === 'refused') !== (code !== undefined) || (code !== undefined && !REPLY_CODES.includes(code))) throw new TypeError('not a pod release reply');
  const text = JSON.stringify(code === undefined ? { v: 1, state } : { v: 1, state, code });
  if (text.length > REPLY_MAX) throw new TypeError('the pod release reply is over its cap');
  return text;
}
/** THE POD's READ OF A REPLY → { state, code? } | null (over 256 bytes, not the strict shape, a word outside the lists, a
 *  code without «refused» or «refused» without one) — the pod reads null as «unreached» */
function parseReply(input) {
  const s = textOf(input, REPLY_MAX);
  if (s === null) return null;
  const p = flatPairs(s);
  if (!p || [...p.keys()].some((k) => !REPLY_FIELDS.includes(k)) || p.get('v') !== 1) return null;
  const state = p.get('state'), code = p.get('code');
  if (typeof state !== 'string' || !REPLY_STATES.includes(state)) return null;
  if (state === 'refused') return typeof code === 'string' && REPLY_CODES.includes(code) ? Object.freeze({ state, code }) : null;
  return p.has('code') ? null : Object.freeze({ state });
}

module.exports = {
  PATH, METHOD, TAG, REQUEST_MAX, REPLY_MAX, WINDOW_MS, SAYS, REPLY_STATES, REPLY_CODES, FIELDS,
  WHO_RE, ID_RE, SIG_RE, KEY_RE,
  signedLine, buildRequest, flatPairs, shapeOf, verifiedOf, openRequest, timeVerdict, buildReply, parseReply,
  keyOfSeed, keyOfPublic, publicOfSeed,
};
