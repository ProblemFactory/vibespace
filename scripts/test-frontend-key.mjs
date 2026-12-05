#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// ROW B-3dc8, THE DECOUPLED FRONTEND's SECOND PART, U1 (主开发 r8757 / r8764) — src/frontend-key.js, PURE. Fast:
//   ① THE ONE-TIME WORD: 10 symbols of Crockford's base-32 (50 bits), two groups of five, every symbol reachable; read back with
//      case, spaces and dashes ignored, O→0, I and L→1; U and a wrong length refused; only its hash is kept (never the word)
//   ② THE ID: the hub's own random mint fe-<12hex>, never a function of the key (one key, two hubs: two ids, two texts)
//   ③ THE REQUEST LINE: POST and OPTIONS on two shapes only; a query, an escape, a doubled or trailing slash refused by name
//   ④ THE HEADER: v1.<id|->.<time>.<nonce>.<sig>, bounded (400) and matched before anything is read
//   ⑤ THE SIGNED TEXT, seven lines, spelled; every field off ⇒ null
//   ⑥ THE KEY WORDS and THE VERIFY: pinned to node's Ed25519 (a key made from its seed signs, this module verifies) and to RFC 8032
//      test 1 (its seed gives its public key); a flipped bit anywhere ⇒ false; nothing of a shape off is verified
//   ⑦ THE NONCE MEMORY: noted after a verify only (seen / commit), kept until the request's OWN stamp leaves the window by the hub's
//      clock, a full memory refuses and never evicts. RED: a copy that keeps a nonce from its ARRIVAL replays a fast clock's request
//   ⑧ THE RATE: a limit that is no number refuses by name (no silent default); at the limit refused with when it frees
//   ⑨ THE NAME: control and direction characters folded, 40 code points
//   ⑩ THE PUBLISHED VECTORS (scripts/fixtures/frontend-key-vectors.json): every value equal to what this module and node compute
//   ⑪ THE PINS: the module imports nothing and touches no Buffer (safe in any process); nothing of the device agent's files
// Run: node scripts/test-frontend-key.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('frontend-key');
const FK = require(path.join(REPO, 'src/frontend-key.js'));
const J = (x) => JSON.stringify(x);
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PKCS8_ED25519 = Buffer.from('302e020100300506032b657004220420', 'hex'); // the DER head of an Ed25519 private key before its 32-byte seed
const keyOf = (seedHex) => { const k = crypto.createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, Buffer.from(seedHex, 'hex')]), format: 'der', type: 'pkcs8' }); const jwk = crypto.createPublicKey(k).export({ format: 'jwk' }); return { priv: k, pub: jwk.x }; };
const signB64u = (priv, text) => FK.b64uOf(crypto.sign(null, Buffer.from(text, 'utf8'), priv));

console.log('— ① the one-time word');
{
  const words = Array.from({ length: 400 }, () => FK.mintWord(crypto));
  const symbols = new Set(words.join('').replace(/-/g, ''));
  ok(words.every((w) => /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(w)) && symbols.size === 32 && FK.ALPHABET.length === 32 && !/[ILOU]/.test(FK.ALPHABET),
    '① a word is 10 symbols of Crockford\'s base-32 in two groups of five; every one of the 32 symbols is reachable; no I, L, O or U', { first: words.slice(0, 3), symbols: symbols.size });
  ok(FK.normWord('abcde-fgh12') === 'ABCDEFGH12' && FK.normWord(' ab cd e fg hO1 ') === 'ABCDEFGH01' && FK.normWord('ABCDE FGHIO') === 'ABCDEFGH10' && FK.normWord('abcdefghlo') === 'ABCDEFGH10'
    && FK.normWord('ABCDE-FGHUU') === null && FK.normWord('ABCDE-FGH1') === null && FK.normWord('ABCDE-FGH123') === null && FK.normWord(null) === null && FK.normWord('x'.repeat(40)) === null,
    '① a typed word is read back with case, spaces and dashes ignored, O as 0, I and L as 1; U, a wrong length or a long string refused');
  const h = FK.wordHashOf('ABCDE-FGH12', crypto);
  ok(/^[0-9a-f]{64}$/.test(h) && h === FK.wordHashOf('abcde fgh12', crypto) && h !== FK.wordHashOf('ABCDE-FGH13', crypto) && !h.includes('ABCDE') && FK.wordHashOf('nope', crypto) === null
    && FK.WORD_TTL_MS === 600000 && FK.WORD_MAX_PENDING === 4,
    '① only the word\'s labelled hash is kept (the same for every spelling of one word, another for another word); ten minutes; at most 4 live', { h });
}

console.log('— ② the id: the hub\'s own mint');
{
  const ids = new Set(Array.from({ length: 50 }, () => FK.mintId(crypto)));
  ok(ids.size === 50 && [...ids].every((i) => /^fe-[0-9a-f]{12}$/.test(i) && FK.isId(i)) && !FK.isId('fe-0123456789AB') && !FK.isId('fe-0123') && FK.mintId.length === 1,
    '② an id is fe- and 12 lower hex, from the hub\'s random bytes alone (the mint takes no key): one key paired at two hubs holds two ids');
}

console.log('— ③ the request line');
{
  const t = (m, u) => J(FK.requestLineVerdict(m, u));
  const cases = [
    ['POST', '/api/frontend/pair', '{"ok":true,"door":"pair","verb":"pair","preflight":false}'],
    ['OPTIONS', '/api/frontend/pair', '{"ok":true,"door":"pair","verb":"pair","preflight":true}'],
    ['POST', '/api/frontend/v1/foryou.list', '{"ok":true,"door":"verb","verb":"foryou.list","preflight":false}'],
    ['POST', '/api/frontend/v1/hello', '{"ok":true,"door":"verb","verb":"hello","preflight":false}'],
    ['GET', '/api/frontend/v1/hello', '{"ok":false,"why":"method"}'],
    ['post', '/api/frontend/v1/hello', '{"ok":false,"why":"method"}'],
    ['POST', '/api/frontend/v1/hello?x=1', '{"ok":false,"why":"query"}'],
    ['POST', '/api/frontend/v1/foryou%2Elist', '{"ok":false,"why":"escape"}'],
    ['POST', '/api/frontend//v1/hello', '{"ok":false,"why":"slash"}'],
    ['POST', '/api/frontend/v1/hello/', '{"ok":false,"why":"slash"}'],
    ['POST', '/api/frontend/v1/pair', '{"ok":false,"why":"verb"}'],
    ['POST', '/api/frontend/v1/Hello', '{"ok":false,"why":"verb"}'],
    ['POST', '/api/frontend/v1/a.b.c', '{"ok":false,"why":"verb"}'],
    ['POST', '/api/frontend/v2/hello', '{"ok":false,"why":"path"}'],
    ['POST', '/api/frontends', '{"ok":false,"why":"path"}'],
  ];
  const bad = cases.filter(([m, u, w]) => t(m, u) !== w);
  ok(bad.length === 0, `③ the request line: POST and OPTIONS on /api/frontend/pair and /api/frontend/v1/<verb> only; a query, an escape, a doubled or trailing slash, another version and a verb of no shape (or «pair» as a verb) refused by name (${cases.length} cases)`, bad.map(([m, u, w]) => ({ m, u, want: w, got: t(m, u) })));
}

console.log('— ④ the header');
{
  const sig = 'A'.repeat(86), nonce = 'B'.repeat(22);
  const good = FK.headerOf(`v1.fe-0123456789ab.1796300000.${nonce}.${sig}`), pair = FK.headerOf(`v1.-.1796300000.${nonce}.${sig}`);
  const bads = [`v2.fe-0123456789ab.1796300000.${nonce}.${sig}`, `v1.fe-0123456789ab.179630000.${nonce}.${sig}`, `v1.fe-0123456789AB.1796300000.${nonce}.${sig}`, `v1.fe-0123456789ab.1796300000.${nonce}`, `v1.fe-0123456789ab.1796300000.${nonce}.${sig}.x`, `v1.fe-0123456789ab.1796300000.${'B'.repeat(23)}.${sig}`, `v1.fe-0123456789ab.1796300000.${nonce}.${sig}A`, 'v1.' + 'x'.repeat(400), null];
  ok(good.ok && good.id === 'fe-0123456789ab' && good.time === 1796300000 && pair.ok && pair.id === null && bads.every((b) => J(FK.headerOf(b)) === '{"ok":false,"why":"shape"}') && FK.HEADER_MAX === 400,
    '④ the header v1.<id|->.<time>.<nonce>.<sig> is matched field by field (at most 400 characters) before anything else is read; every other shape is one refusal');
}

console.log('— ⑤ the signed text');
{
  const H = 'a'.repeat(64), N = 'C'.repeat(22);
  const pairT = FK.signedText({ label: 'pair', id: null, verb: 'pair', time: 1796300000, nonce: N, bodyHash: H });
  const verbT = FK.signedText({ label: 'verb', id: 'fe-0123456789ab', verb: 'foryou.list', time: 1796300000, nonce: N, bodyHash: H });
  ok(pairT === `vibespace-frontend/v1\npair\n-\npair\n1796300000\n${N}\n${H}\n` && verbT === `vibespace-frontend/v1\nverb\nfe-0123456789ab\nforyou.list\n1796300000\n${N}\n${H}\n`,
    '⑤ the signed text is seven lines, each ended by a newline: the label line, pair|verb, the id (- on the pair road), the verb\'s NAME, the time, the nonce, the body\'s sha256', { pairT, verbT });
  const offs = [{ label: 'other' }, { label: 'pair', id: 'fe-0123456789ab' }, { label: 'pair', verb: 'hello' }, { label: 'verb', id: null }, { label: 'verb', verb: 'pair' }, { label: 'verb', verb: 'For.you' }, { time: 1796300000.5 }, { time: 179630000 }, { nonce: 'short' }, { bodyHash: 'A'.repeat(64) }, { verb: 'foryou.list\nhello' }];
  const base = { label: 'verb', id: 'fe-0123456789ab', verb: 'foryou.list', time: 1796300000, nonce: N, bodyHash: H };
  ok(offs.every((o) => FK.signedText({ ...base, ...o }) === null) && FK.signedText() === null, '⑤ every field off (a label, the id on the wrong road, a verb of no shape or a newline in it, a fractional or short time, a nonce, a digest) gives NO text');
}

console.log('— ⑥ the key words and the verify, pinned to node\'s Ed25519 and RFC 8032');
{
  const rfc = keyOf('9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60');
  ok(Buffer.from(FK.bytesOf(rfc.pub, 32)).toString('hex') === 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a', '⑥ RFC 8032 test 1: its seed gives its public key (the vectors\' keys are made by the standard\'s rule)', rfc.pub);
  const k = keyOf('0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20');
  const text = FK.signedText({ label: 'verb', id: 'fe-0123456789ab', verb: 'hello', time: 1796300000, nonce: 'D'.repeat(22), bodyHash: FK.bodyHashOf(new TextEncoder().encode('{}'), crypto) });
  const sig = signB64u(k.priv, text);
  const flip = (s, i) => s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1);
  ok(FK.verify({ pub: k.pub, text, sig }, crypto) === true && FK.verify({ pub: k.pub, text: text.replace('hello', 'helln'), sig }, crypto) === false && FK.verify({ pub: k.pub, text, sig: flip(sig, 10) }, crypto) === false
    && FK.verify({ pub: rfc.pub, text, sig }, crypto) === false && FK.verify({ pub: k.pub, text, sig: sig + 'A' }, crypto) === false && FK.verify({ pub: 'x', text, sig }, crypto) === false && FK.verify({ pub: k.pub, text: '', sig }, crypto) === false,
    '⑥ node signs, this module verifies: the true text verifies; a changed text, a flipped signature, another key, a signature or key of no shape, an empty text never');
  const w1 = FK.keyWordsOf(k.pub, crypto), w2 = FK.keyWordsOf(rfc.pub, crypto);
  const d = crypto.createHash('sha256').update(Buffer.concat([Buffer.from('vibespace-frontend-key/v1\n'), Buffer.from(FK.bytesOf(k.pub, 32))])).digest();
  let bits = ''; for (const b of d.subarray(0, 8)) bits += b.toString(2).padStart(8, '0');
  const byHand = Array.from({ length: 12 }, (_, i) => FK.ALPHABET[parseInt(bits.slice(5 * i, 5 * i + 5), 2)]).join('');
  ok(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/.test(w1) && w1 !== w2 && w1.replace(/-/g, '') === byHand && FK.keyWordsOf('nope', crypto) === null,
    '⑥ the key words: the first 60 bits of the labelled sha256 of the raw key, 12 symbols in three groups of four, the same as by hand; another key, other words', { w1, w2, byHand });
}

console.log('— ⑦ the nonce memory');
{
  const T = 1796300000;
  const m = FK.createNonceMemory({ max: 3 });
  const a = m.commit('n1', T + 50, T), seenLate = m.seen('n1', T + 100), seenGone = m.seen('n1', T + 111);
  const m2 = FK.createNonceMemory({ max: 2 });
  m2.commit('a', T, T); m2.commit('b', T, T);
  const full = m2.commit('c', T, T), stillA = m2.seen('a', T), again = m2.commit('a', T, T);
  ok(a === 'kept' && seenLate === true && seenGone === false && full === 'full' && stillA === true && again === 'seen' && m2.size === 2 && FK.nonceMaxFor(60) === 120 && FK.nonceMaxFor(0) === 1,
    '⑦ a nonce stamped T+50 (a clock 50 s fast) is kept until T+110 by the hub\'s clock, gone after; a full memory refuses («full») and never evicts a live nonce; a nonce seen is «seen»', { a, seenLate, seenGone, full, again });
  const M = mutantCopies('frontend-key', REPO);
  const FKm = M.load('src/frontend-key.js', anchored(src('src/frontend-key.js'), '      until.set(nonce, time + windowSec);', '      until.set(nonce, nowSec + windowSec);   // MUTANT: kept from its ARRIVAL', 'the nonce kept from its arrival'), 'nonce-arrival');
  const mm = FKm.createNonceMemory({ max: 3 });
  mm.commit('n1', T + 50, T);
  const m3 = FK.createNonceMemory({ max: 3 }); m3.commit('n1', T + 50, T);
  ok(mm.seen('n1', T + 70) === false && m3.seen('n1', T + 70) === true, '⑦ RED: a copy that keeps a nonce from its ARRIVAL forgets it at T+60, so a fast clock\'s request stamped T+50 replays from T+61 to T+110; the module keeps it');
}

console.log('— ⑧ the request rate');
{
  const now = 1796300000000;
  const st = Array.from({ length: 5 }, (_, i) => now - 50000 + i * 1000);
  const unset = [undefined, null, 0, 601, 1.5, -5, NaN].map((l) => FK.rateVerdict(st, now, l).why);
  const under = FK.rateVerdict(st, now, 6), at = FK.rateVerdict(st, now, 5), aged = FK.rateVerdict(st.concat([now - 70000]), now, 6);
  ok(unset.every((w) => w === 'limit_unset') && under.ok && under.count === 5 && !at.ok && at.why === 'frontend_limit' && at.freesAt === st[0] + 60000 && aged.ok && aged.count === 5 && FK.LIMIT_MAX === 600,
    '⑧ a limit that is no whole number in [1, 600] refuses by name (no silent default); under it admitted; at it refused with when it frees (the oldest request\'s minute); a request older than the minute is not counted', { unset, at });
}

console.log('— ⑨ the name');
{
  ok(FK.frontendNameOf('Notes‮ppa\u0007 app') === 'Notes ppa app' && FK.frontendNameOf('x'.repeat(60)).length === 40 && Array.from(FK.frontendNameOf('🙂'.repeat(50))).length === 40 && FK.frontendNameOf('  ​ ') === null && FK.frontendNameOf(null) === null,
    '⑨ a frontend\'s name: control and direction characters folded, spaces run together, at most 40 code points; nothing left ⇒ none');
}

console.log('— ⑩ the published vectors');
{
  const file = JSON.parse(src('scripts/fixtures/frontend-key-vectors.json'));
  const computed = file.vectors.map((v) => {
    const k = keyOf(v.seedHex);
    const bodyHash = FK.bodyHashOf(new TextEncoder().encode(v.body), crypto);
    const text = FK.signedText({ label: v.label, id: v.id, verb: v.verb, time: v.time, nonce: v.nonce, bodyHash });
    const sig = text ? signB64u(k.priv, text) : null;
    return { ...v, pub: k.pub, keyWords: FK.keyWordsOf(k.pub, crypto), bodyHash, text, sig, header: `v1.${v.id || '-'}.${v.time}.${v.nonce}.${sig}`, verified: !!text && FK.verify({ pub: k.pub, text, sig }, crypto) };
  });
  const differs = computed.filter((c, i) => ['pub', 'keyWords', 'bodyHash', 'text', 'sig', 'header'].some((f) => file.vectors[i][f] !== c[f]));
  ok(computed.length === 3 && computed.every((c) => c.verified && FK.headerOf(c.header).ok) && differs.length === 0,
    `⑩ the published vectors (${computed.length}): each key from its seed, its key words, its body's digest, its SIGNED TEXT (the round's should: a frontend diffs its own), its signature and header equal to what this module and node compute, and each verifies`,
    differs.length ? { theFileMustRead: { ...file, vectors: computed.map(({ verified, ...c }) => c) } } : undefined);
  if (differs.length) console.log('  [vectors] THE FILE MUST READ:\n' + JSON.stringify({ ...file, vectors: computed.map(({ verified, ...c }) => c) }, null, 2));
}

console.log('— ⑫ the clock window and the body\'s digest (the U0–U2a round, lens three)');
{
  const now = 1796300000 * 1000;
  const v = [FK.timeVerdict(1796300000 - 60, now), FK.timeVerdict(1796300000 + 60, now), FK.timeVerdict(1796300000 - 61, now), FK.timeVerdict(1796300000 + 61, now), FK.timeVerdict(1796300000.5, now)];
  ok(v[0].ok && v[1].ok && !v[2].ok && v[2].why === 'clock' && v[2].hubTime === 1796300000 && !v[3].ok && !v[4].ok, '⑫ the stamp within ±60 s of the hub\'s clock passes; 61 s either way, or a fraction, is refused by name with the hub\'s own time', v);
  const M = mutantCopies('frontend-key-clock', REPO);
  const flipped = M.load('src/frontend-key.js', anchored(src('src/frontend-key.js'), 'Math.abs(now - time) <= windowSec', 'Math.abs(now - time) >= windowSec', 'the window flipped'), 'clock');
  ok(flipped.timeVerdict(1796300000 + 61, now).ok === true, '⑫ RED: a copy with the window flipped admits a stamp 61 s off (the leg above can fail)');
  ok(FK.bodyHashOf('{"op":"pair"}', crypto) === null && FK.bodyHashOf(undefined, crypto) === null && FK.signedText({ label: 'pair', id: null, verb: 'pair', time: 1796300000, nonce: 'C'.repeat(22), bodyHash: FK.bodyHashOf('x', crypto) }) === null && FK.bodyHashOf(new Uint8Array(0), crypto) === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    '⑫ the body\'s digest is of BYTES only: a string or nothing is null and the signed text then refuses it — never the empty body\'s hash in its place');
}
console.log('— ⑪ the pins');
{
  const s = src('src/frontend-key.js');
  const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(!/\brequire\s*\(|\bimport\s/.test(code) && !/\bBuffer\b/.test(code) && !/mutual-auth|agentd/.test(code),
    '⑪ the module imports nothing and uses no Buffer (safe in any process); it names no file of the device agent (its verify is its own)');
  const cfg = src('scripts/ci.mjs');
  ok(/name: 'test-frontend-key', tier: 'fast'/.test(cfg), '⑪ the suite has its fast row in scripts/ci.mjs');
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
