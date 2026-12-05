'use strict';
/**
 * ROW B-3dc8, THE DECOUPLED FRONTEND's SECOND PART, U1 (主开发 r8757 / r8764 — the second ten lines, lines 1-3): A PAIRED
 * FRONTEND's PURE RULES. A frontend (an app, a command-line tool, or a web page on another origin) makes its OWN Ed25519 key; the
 * person pins its public half by a press on the hub's own card page after comparing the KEY WORDS on both screens; every later
 * request is signed by that key over ONE spelled text. This module holds every rule of that road that needs no I/O:
 *   · the ONE-TIME WORD (10 symbols of a 32-symbol alphabet with no look-alikes: 50 bits; ten minutes; single use) and its hash;
 *   · the frontend's id — the HUB's own random mint (fe-<12hex>), never a function of the key (one key at two hubs signs two ids);
 *   · the request line's verdict (POST or OPTIONS, two shapes only; a query, an escape, a doubled or trailing slash refused by name);
 *   · the credential header's shape (bounded before anything is read) and THE SIGNED TEXT, field by field;
 *   · the time window, the body's digest, the KEY WORDS (60 bits of a labelled sha256 of the raw key, 12 symbols in three groups);
 *   · the verify (its OWN: node's crypto handed in, pinned to Ed25519 by RFC 8032's vector and the published vectors);
 *   · the nonce memory (noted only AFTER a signature verified; kept until its request's OWN stamp leaves the window by the hub's
 *     clock; a full memory refuses, never evicts) and the request rate (a limit that is no number refuses by name).
 * PURE: imports nothing; node's crypto (createHash, randomBytes, createPublicKey, verify) is handed in where one is needed; bytes are
 * Uint8Array (no Buffer), so the module is safe in any process. NOTHING here is imported from, or exported to, a file the device
 * agent bundles: src/mutual-auth.js is the dial road's, untouched. Gate: scripts/test-frontend-key.mjs (fast; its vectors in
 * scripts/fixtures/frontend-key-vectors.json, the file a frontend runs its own code against — docs/frontend-protocol.md).
 */

const LABEL = 'vibespace-frontend/v1';
const KEY_LABEL = 'vibespace-frontend-key/v1';
const WORD_LABEL = 'vibespace-frontend-word/v1';
/** Crockford's base-32: 0-9 and A-Z without I, L, O, U — no look-alikes; read back with O→0 and I, L→1 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const WORD_LEN = 10;                 // 50 bits
const WORD_TTL_MS = 10 * 60 * 1000;  // ten minutes
const WORD_MAX_PENDING = 4;          // live words (and so pending requests) at once
const WINDOW_SEC = 60;               // a request's stamp within ±60 s of the hub's clock
const HEADER_MAX = 400;              // the credential header, refused past this before anything else is read
const LIMIT_MAX = 600;               // the request limit a person may set, a minute
const NAME_MAX = 40;                 // a frontend's name as it calls itself
const ID_RE = /^fe-[0-9a-f]{12}$/;
const VERB_RE = /^[a-z]{2,16}(?:\.[a-z]{2,16})?$/;
const NONCE_RE = /^[A-Za-z0-9_-]{22}$/;   // 16 bytes, base64url
const SIG_RE = /^[A-Za-z0-9_-]{86}$/;     // 64 bytes, base64url
const PUB_RE = /^[A-Za-z0-9_-]{43}$/;     // 32 bytes, base64url
const TIME_RE = /^[0-9]{10}$/;            // whole seconds
const HASH_RE = /^[0-9a-f]{64}$/;
const SPKI_ED25519 = Uint8Array.from([0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00]); // the DER head of a raw ed25519 public key

const need = (crypto, ...names) => { if (!crypto || names.some((n) => typeof crypto[n] !== 'function')) throw new Error(`frontend-key: hand in node crypto (${names.join(', ')})`); return crypto; };
const utf8 = (s) => new TextEncoder().encode(String(s));
const concat = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; };
const hex = (bytes) => Array.from(bytes, (x) => x.toString(16).padStart(2, '0')).join('');

const B64U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** bytes → base64url, no padding */
function b64uOf(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    const k = Math.min(3, bytes.length - i);
    out += B64U[(n >> 18) & 63] + B64U[(n >> 12) & 63] + (k > 1 ? B64U[(n >> 6) & 63] : '') + (k > 2 ? B64U[n & 63] : '');
  }
  return out;
}
/** base64url (no padding) → bytes of exactly `n`, or null */
function bytesOf(s, n) {
  if (typeof s !== 'string' || s.length !== Math.ceil((n * 4) / 3) || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  const out = new Uint8Array(n); let bits = 0, acc = 0, j = 0;
  for (const c of s) { acc = (acc << 6) | B64U.indexOf(c); bits += 6; if (bits >= 8) { bits -= 8; if (j < n) out[j++] = (acc >> bits) & 255; } }
  if (j !== n || (acc & ((1 << bits) - 1)) !== 0) return null; // the padding bits are zero: one spelling a value
  return out;
}

/** THE ONE-TIME WORD: 10 symbols (each byte's low five bits: 256 is a multiple of 32, so uniform), shown as two groups of five */
function mintWord(crypto) {
  const r = need(crypto, 'randomBytes').randomBytes(WORD_LEN);
  let w = ''; for (let i = 0; i < WORD_LEN; i++) w += ALPHABET[r[i] & 31];
  return `${w.slice(0, 5)}-${w.slice(5)}`;
}
/** a typed word → its 10 symbols (case, spaces and dashes ignored; O→0, I and L→1), or null */
function normWord(s) {
  if (typeof s !== 'string' || s.length > 32) return null;
  const w = s.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return w.length === WORD_LEN && [...w].every((c) => ALPHABET.includes(c)) ? w : null;
}
/** the word's hash, the only form the hub keeps (in memory, for its ten minutes) — or null for a word of no shape */
function wordHashOf(word, crypto) {
  const w = normWord(word);
  return w ? hex(need(crypto, 'createHash').createHash('sha256').update(utf8(`${WORD_LABEL}\n${w}\n`)).digest()) : null;
}
/** THE FRONTEND's ID: the hub's own random mint, handed to the frontend at the pin */
const mintId = (crypto) => 'fe-' + hex(need(crypto, 'randomBytes').randomBytes(6));
const isId = (v) => typeof v === 'string' && ID_RE.test(v);

/** THE REQUEST LINE: → {ok, door:'pair'|'verb', verb, preflight} or {ok:false, why} — two shapes only, nothing normalised */
function requestLineVerdict(method, url) {
  const m = String(method || '');
  if (m !== 'POST' && m !== 'OPTIONS') return { ok: false, why: 'method' };
  const u = typeof url === 'string' ? url : '';
  if (!u || u.length > 80) return { ok: false, why: 'path' };
  if (u.includes('?') || u.includes('#')) return { ok: false, why: 'query' };
  if (u.includes('%') || u.includes('\\')) return { ok: false, why: 'escape' };
  if (u.includes('//') || u.endsWith('/')) return { ok: false, why: 'slash' };
  const preflight = m === 'OPTIONS';
  if (u === '/api/frontend/pair') return { ok: true, door: 'pair', verb: 'pair', preflight };
  const v = u.startsWith('/api/frontend/v1/') ? u.slice('/api/frontend/v1/'.length) : null;
  if (v === null) return { ok: false, why: 'path' };
  return VERB_RE.test(v) && v !== 'pair' ? { ok: true, door: 'verb', verb: v, preflight } : { ok: false, why: 'verb' };
}

/** THE CREDENTIAL HEADER `X-VibeSpace-Frontend: v1.<id or ->.<time>.<nonce>.<sig>` — its shape, bounded, before anything is read */
function headerOf(value) {
  if (typeof value !== 'string' || value.length > HEADER_MAX) return { ok: false, why: 'shape' };
  const p = value.split('.');
  if (p.length !== 5 || p[0] !== 'v1') return { ok: false, why: 'shape' };
  const [, id, time, nonce, sig] = p;
  if (!(id === '-' || ID_RE.test(id)) || !TIME_RE.test(time) || !NONCE_RE.test(nonce) || !SIG_RE.test(sig)) return { ok: false, why: 'shape' };
  return { ok: true, id: id === '-' ? null : id, time: Number(time), nonce, sig };
}

/** THE SIGNED TEXT — seven lines, each field matched first, a newline after each (→ null when any field is off):
 *    vibespace-frontend/v1 · pair|verb · the frontend's id (`-` on the pair road) · the verb's NAME (`pair` there) · the time
 *    (whole seconds) · the nonce · the sha256 hex of the RAW body bytes */
function signedText({ label, id = null, verb, time, nonce, bodyHash } = {}) {
  if (label !== 'pair' && label !== 'verb') return null;
  const idPart = label === 'pair' ? '-' : id;
  if (label === 'pair' ? verb !== 'pair' || id !== null : !ID_RE.test(String(idPart)) || !VERB_RE.test(String(verb)) || verb === 'pair') return null;
  if (!Number.isInteger(time) || !TIME_RE.test(String(time)) || !NONCE_RE.test(String(nonce)) || !HASH_RE.test(String(bodyHash))) return null;
  return `${LABEL}\n${label}\n${idPart}\n${verb}\n${time}\n${nonce}\n${bodyHash}\n`;
}
/** the sha256 hex of the raw body bytes the door read (never of a parsed object) — anything but bytes is null, so the signed text
 *  refuses it: never the empty body's hash in its place (a string handed in would let any body ride one signature) */
const bodyHashOf = (bytes, crypto) => (bytes instanceof Uint8Array ? hex(need(crypto, 'createHash').createHash('sha256').update(bytes).digest()) : null);

/** the stamp within the window of the hub's clock — else `clock`, with the hub's own time for the frontend to correct by */
function timeVerdict(time, nowMs, windowSec = WINDOW_SEC) {
  const now = Math.floor(Number(nowMs) / 1000);
  return Number.isInteger(time) && Math.abs(now - time) <= windowSec ? { ok: true } : { ok: false, why: 'clock', hubTime: now };
}

/** THE KEY WORDS a person compares: 60 bits of sha256(`vibespace-frontend-key/v1\n` + the raw 32-byte key), 12 symbols, three
 *  groups of four — ONE function both sides ship; never shown cut (a public key of no shape → null) */
function keyWordsOf(pub, crypto) {
  const raw = bytesOf(pub, 32);
  if (!raw) return null;
  const d = need(crypto, 'createHash').createHash('sha256').update(concat(utf8(`${KEY_LABEL}\n`), raw)).digest();
  let w = '';
  for (let i = 0; i < 12; i++) { // symbol i = bits [5i, 5i+5) of the digest, from its first byte's high bit
    const bit = 5 * i, byte = bit >> 3, off = bit & 7;
    const two = (d[byte] << 8) | d[byte + 1];
    w += ALPHABET[(two >> (11 - off)) & 31];
  }
  return `${w.slice(0, 4)}-${w.slice(4, 8)}-${w.slice(8)}`;
}
const isPub = (v) => typeof v === 'string' && PUB_RE.test(v) && !!bytesOf(v, 32);

/** THE VERIFY — this module's own: Ed25519 over the text's UTF-8 bytes with the raw public key; any shape off → false */
function verify({ pub, text, sig } = {}, crypto) {
  const c = need(crypto, 'createPublicKey', 'verify');
  const raw = bytesOf(pub, 32), s = bytesOf(sig, 64);
  if (!raw || !s || typeof text !== 'string' || !text) return false;
  try { return c.verify(null, utf8(text), c.createPublicKey({ key: concat(SPKI_ED25519, raw), format: 'der', type: 'spki' }), s) === true; } catch { return false; }
}

/** THE NONCE MEMORY of one frontend: `seen` before, `commit` only AFTER the signature verified; a nonce is kept until its
 *  request's OWN stamp leaves the window by the hub's clock; a full memory refuses (fails closed), never evicts. `max` is a
 *  number or a function read at each commit (主开发 r9143 (3): a frontend's memory follows its limit AS IT IS NOW — a raise
 *  forgets no live nonce, a lowered limit refuses until enough leave). */
function createNonceMemory({ max = 64, windowSec = WINDOW_SEC } = {}) {
  const until = new Map(); // nonce → the second its stamp leaves the window
  const cap = () => { const m = typeof max === 'function' ? Number(max()) : max; return Number.isFinite(m) && m >= 1 ? m : 1; };
  const sweep = (nowSec) => { for (const [n, t] of until) if (t < nowSec) until.delete(n); };
  return {
    seen(nonce, nowSec) { sweep(nowSec); return until.has(nonce); },
    /** → 'kept' | 'seen' | 'full' */
    commit(nonce, time, nowSec) {
      sweep(nowSec);
      if (until.has(nonce)) return 'seen';
      if (until.size >= cap()) return 'full';
      until.set(nonce, time + windowSec);
      return 'kept';
    },
    clear() { until.clear(); },
    get size() { return until.size; },
  };
}
/** the memory's size for a request limit: every request the limit admits within the window's two sides */
const nonceMaxFor = (limitPerMinute) => Math.max(1, Math.min(LIMIT_MAX, Number(limitPerMinute) || 0) * 2 * Math.ceil(WINDOW_SEC / 60));

/** THE REQUEST RATE of one frontend: `stamps` = its admitted requests' times (ms, oldest first) → {ok, count, freesAt}. A limit
 *  that is no whole number in [1, LIMIT_MAX] refuses by name — there is no silent default. */
function rateVerdict(stamps, nowMs, limitPerMinute) {
  const lim = Number(limitPerMinute);
  if (!Number.isInteger(lim) || lim < 1 || lim > LIMIT_MAX) return { ok: false, why: 'limit_unset', count: 0, freesAt: null };
  const live = (Array.isArray(stamps) ? stamps : []).filter((t) => Number(t) > nowMs - 60000);
  if (live.length < lim) return { ok: true, count: live.length, freesAt: null };
  return { ok: false, why: 'frontend_limit', count: live.length, freesAt: Number(live[live.length - lim]) + 60000 };
}

/** A FRONTEND's NAME as it calls itself: control and direction characters folded, spaces run together, at most 40 code points;
 *  nothing left → null (the page then says «a frontend with no name») */
function frontendNameOf(s) {
  const t = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? Array.from(t).slice(0, NAME_MAX).join('') : null;
}

module.exports = {
  LABEL, KEY_LABEL, WORD_LABEL, ALPHABET, WORD_LEN, WORD_TTL_MS, WORD_MAX_PENDING, WINDOW_SEC, HEADER_MAX, LIMIT_MAX, NAME_MAX,
  b64uOf, bytesOf, mintWord, normWord, wordHashOf, mintId, isId, requestLineVerdict, headerOf, signedText, bodyHashOf, timeVerdict,
  keyWordsOf, isPub, verify, createNonceMemory, nonceMaxFor, rateVerdict, frontendNameOf,
};
