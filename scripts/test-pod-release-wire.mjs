#!/usr/bin/env node
// test-pod-release-wire — row B-079b, unit K1 (主开发 r6837 / r6848): THE WIRE between a pod and the fleet's release service,
// src/pod-release-wire.js (PURE, requires nothing; the ONE file both sides load). FAST, in-process; every seed, key and
// signature is MADE AT RUN TIME (node:crypto), never a literal.
// §1 THE RUNTIME FACT (settled before the contract line): the runtime takes a raw 32-byte Ed25519 seed through the fixed PKCS#8
//    head, verifies through the fixed SPKI head, and its own derived public half equals publicOfSeed.
// §2 THE ROUND TRIP and the signed line's exact bytes; every field's pattern edge; the id pattern EQUAL to U1's.
// §3 THE OPEN's refusals, ONE «not-known» each, with a red each: a FORGED signature; a NEIGHBOUR's name under the caller's seed;
//    an OVERSIZED body (nothing parsed, no key asked, nothing verified); an UNKNOWN field; an UNKNOWN word; (r6848 (a)) a field
//    named like the prototype slot and a REPEATED field.
// §4 THE ORDER IS A LAW (r6848 (b)): with a valid shape and a bad signature, id, t and say are NEVER READ (a counter on each
//    getter) — the check reads the name, the line and the signature only. RED: a check that rebuilds the line from the fields.
// §5 THE WINDOW: a stale time and a replayed time answer «clock»; the edges. RED: a window without «newer than the last».
// §6 THE REPLY: the closed lists, the 256-byte cap, a code only with «refused»; anything else parses to null (the pod's
//    «unreached»). RED: a reply parser that passes an unknown word.
// §7 PURE: no require, import, process, clock, timer or socket in the module's code.
// §8 r6866: the signature's ONE spelling (its 86th character from the canonical four); each of the parser's own refusals at the
//    parse itself with exact bytes and a red that removes exactly it (an escape in a name or a value; the number forms; a byte
//    order mark; a trailing comma; a nested value; the name pattern; the byte road's cap); the open fails CLOSED with no options
//    or null; the shaped result frozen.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const REL = 'src/pod-release-wire.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const W = require(path.join(REPO, REL));
const M = mutantCopies('prw', REPO);
const mutant = (from, to, tag) => M.load(REL, anchored(SRC, from, to, tag), tag);

// made-up names; seeds made at run time
const seedOf = () => crypto.randomBytes(32).toString('base64');
const ADA = seedOf(), BOB = seedOf();
const PUB = { ada: W.publicOfSeed(ADA, crypto), bob: W.publicOfSeed(BOB, crypto) };
const pubOf = (who) => PUB[who] || null;
const NOW = 1796000000000;
const REQ = { who: 'ada', id: '2026-12-a', t: NOW, say: 'go' };
const NOT_KNOWN = { ok: false, code: 'not-known' };

// ═══ §1 THE RUNTIME FACT ═════════════════════════════════════════════════
console.log('§1 the runtime takes the raw 32-byte seed (the contract\'s key form)');
{
  const priv = W.keyOfSeed(ADA, crypto), line = Buffer.from(W.signedLine(REQ), 'latin1');
  const sig = crypto.sign(null, line, priv);
  const derived = Buffer.from(crypto.createPublicKey(priv).export({ format: 'der', type: 'spki' })).subarray(12).toString('base64');
  ok(priv.asymmetricKeyType === 'ed25519' && sig.length === 64 && crypto.verify(null, line, W.keyOfPublic(PUB.ada, crypto), sig) === true && derived === PUB.ada && W.KEY_RE.test(PUB.ada),
    `the runtime (node ${process.version}) builds an Ed25519 key from the RAW 32-byte seed (PKCS#8 head), signs 64 bytes, verifies through the raw public key (SPKI head), and its own derived public half equals publicOfSeed: the key field stays the seed`);
  let threw = 0; for (const bad of ['', 'x', ADA.slice(1), ADA + '=', 7, null]) { try { W.keyOfSeed(bad, crypto); } catch (e) { if (e instanceof TypeError) threw++; } }
  ok(threw === 6, 'a seed of another shape is refused by name (a TypeError), never taken');
}

// ═══ §2 THE ROUND TRIP ═══════════════════════════════════════════════════
console.log('§2 the round trip, the signed line\'s bytes, the patterns');
{
  const text = W.buildRequest(REQ, ADA, crypto);
  const o = W.openRequest(text, { pubOf, crypto }), ob = W.openRequest(Buffer.from(text), { pubOf, crypto });
  ok(same(o, { ok: true, who: 'ada', id: '2026-12-a', t: NOW, say: 'go' }) && same(ob, o) && Object.isFrozen(o) && text.length <= W.REQUEST_MAX, 'build → open answers the same four fields (a string or bytes), frozen, under the cap', { o, len: text.length });
  ok(W.signedLine(REQ) === 'vibespace-pod-release/1\nada\n2026-12-a\n1796000000000\ngo', 'THE SIGNED LINE\'s exact bytes, pinned: a one-sided change of the line breaks both sides', W.signedLine(REQ));
  ok(same(Object.keys(JSON.parse(text)), W.FIELDS) && W.PATH === '/v1/release' && W.METHOD === 'POST' && W.WINDOW_MS === 120000 && W.REQUEST_MAX === 1024 && W.REPLY_MAX === 256, 'exactly the six fields; the path, the method, the window and the caps');
  const U1 = require(path.join(REPO, 'src/pod-update-model.js'));
  ok(W.ID_RE.source === U1.ID_RE.source && W.ID_RE.flags === U1.ID_RE.flags, 'the target id\'s pattern is EQUAL to U1\'s (src/pod-update-model.js ID_RE) — copied because this file requires nothing');
  const goodWho = ['a', 'ada', 'a-b', 'a1', 'x'.repeat(53)], badWho = ['', '-a', 'a-', 'A', 'a_b', 'a.b', 'x'.repeat(54), 'ä'];
  ok(goodWho.every((who) => W.WHO_RE.test(who)) && badWho.every((who) => !W.WHO_RE.test(who)), 'who: a DNS label of 1 to 53 characters (vibespace-<who> within 63)', badWho.filter((x) => W.WHO_RE.test(x)));
  let threw = 0;
  for (const bad of [{ ...REQ, who: 'A' }, { ...REQ, id: 'Release_A' }, { ...REQ, t: -1 }, { ...REQ, t: 1.5 }, { ...REQ, t: 2 ** 53 }, { ...REQ, say: 'stop' }]) { try { W.buildRequest(bad, ADA, crypto); } catch (e) { if (e instanceof TypeError) threw++; } }
  ok(threw === 6, 'buildRequest refuses a field of another shape (a programming error, never sent)');
}

// ═══ §3 THE OPEN's REFUSALS ══════════════════════════════════════════════
console.log('§3 the open: ONE refusal for every caller it did not prove — each with its red');
const NOVERIFY = mutant('  if (!good) return NOT_KNOWN;\n', '', 'no-verify');
{
  const text = W.buildRequest(REQ, ADA, crypto), body = JSON.parse(text);
  const flip = (s) => { const b = Buffer.from(s, 'base64'); b[7] ^= 1; return b.toString('base64'); };
  const forged = JSON.stringify({ ...body, sig: flip(body.sig) });
  const otherSeed = JSON.stringify({ ...body, sig: JSON.parse(W.buildRequest(REQ, seedOf(), crypto)).sig });
  ok(same(W.openRequest(forged, { pubOf, crypto }), NOT_KNOWN) && same(W.openRequest(otherSeed, { pubOf, crypto }), NOT_KNOWN), 'a FORGED signature (one byte flipped; one made by another seed) ⇒ not-known');
  ok(NOVERIFY.openRequest(forged, { pubOf, crypto }).ok === true, 'RED control: an open without its verify step accepts the forged signature');
  // a pod (ada) naming its NEIGHBOUR (bob) under its own seed: the key is bob's row's, the signature ada's
  const neighbour = W.buildRequest({ ...REQ, who: 'bob' }, ADA, crypto);
  ok(same(W.openRequest(neighbour, { pubOf, crypto }), NOT_KNOWN) && W.openRequest(W.buildRequest({ ...REQ, who: 'bob' }, BOB, crypto), { pubOf, crypto }).ok === true, 'a NEIGHBOUR\'s name under the caller\'s seed ⇒ not-known (the key is the NAMED row\'s); the neighbour\'s own seed opens it');
  ok(NOVERIFY.openRequest(neighbour, { pubOf, crypto }).ok === true, 'RED control: the same open without its verify step releases the neighbour by the caller\'s ask');
  ok(same(W.openRequest(W.buildRequest({ ...REQ, who: 'carol' }, ADA, crypto), { pubOf, crypto }), NOT_KNOWN), 'a name with no row ⇒ the same not-known');
  // OVERSIZED: refused before anything is parsed — no key asked, nothing verified
  let asked = 0, verified = 0;
  const spyPub = (who) => { asked++; return pubOf(who); };
  const spyCrypto = { ...crypto, createPublicKey: crypto.createPublicKey, verify: (...a) => { verified++; return crypto.verify(...a); } };
  const big = text.slice(0, -1) + ' '.repeat(W.REQUEST_MAX + 1 - text.length) + '}';
  ok(big.length === W.REQUEST_MAX + 1 && same(W.openRequest(big, { pubOf: spyPub, crypto: spyCrypto }), NOT_KNOWN) && asked === 0 && verified === 0, `an OVERSIZED body (${big.length} bytes, a valid request padded) ⇒ not-known, no key asked, nothing verified`, { asked, verified });
  const atCap = text.slice(0, -1) + ' '.repeat(W.REQUEST_MAX - text.length) + '}';
  ok(atCap.length === W.REQUEST_MAX && W.openRequest(atCap, { pubOf, crypto }).ok === true, 'the same body at exactly 1 024 bytes opens (the cap\'s edge)');
  const noCap = mutant('  if (typeof input === \'string\') return input.length > max ? null : input;', '  if (typeof input === \'string\') return input;', 'no-cap');
  ok(noCap.openRequest(big, { pubOf, crypto }).ok === true, 'RED control: an open without the cap takes the oversized body');
  // an UNKNOWN field, an UNKNOWN word
  const seventh = text.slice(0, -1) + ',"why":"x"}';
  ok(same(W.openRequest(seventh, { pubOf, crypto }), NOT_KNOWN) && same(W.openRequest(text.replace(/,"sig"/, ',"zz":1,"sig"'), { pubOf, crypto }), NOT_KNOWN), 'an UNKNOWN field (a seventh) ⇒ not-known');
  const anyKeys = mutant("  if (!p || p.size !== FIELDS.length || [...p.keys()].some((k) => !FIELDS.includes(k))) return null;", '  if (!p) return null;', 'any-field');
  ok(anyKeys.openRequest(seventh, { pubOf, crypto }).ok === true, 'RED control: a shape check that ignores extra fields takes the seventh');
  const stop = JSON.stringify({ ...body, say: 'stop' });
  ok(same(W.openRequest(stop, { pubOf, crypto }), NOT_KNOWN), 'an UNKNOWN word (say: stop) ⇒ not-known');
  const anyWord = mutant(' && typeof f.say === \'string\' && SAYS.includes(f.say) &&', ' && typeof f.say === \'string\' &&', 'any-word');
  const stopSigned = JSON.stringify({ ...body, say: 'stop', sig: Buffer.from(crypto.sign(null, Buffer.from(W.signedLine({ ...REQ, say: 'stop' }), 'latin1'), W.keyOfSeed(ADA, crypto))).toString('base64') });
  ok(same(W.openRequest(stopSigned, { pubOf, crypto }), NOT_KNOWN) && anyWord.openRequest(stopSigned, { pubOf, crypto }).ok === true, 'even SIGNED, the unknown word ⇒ not-known; RED control: a shape without the closed word list takes it');
  // r6848 (a): OWN FIELDS ONLY — the prototype slot and a repeated field
  const protoSlot = text.slice(0, -1) + ',"__proto__":{"who":"bob"}}';
  const repeated = text.replace('"who":"ada"', '"who":"ada","who":"bob"');
  const repeatedLast = text.slice(0, -1) + ',"who":"ada"}';
  ok(same(W.openRequest(protoSlot, { pubOf, crypto }), NOT_KNOWN) && same(W.openRequest(repeated, { pubOf, crypto }), NOT_KNOWN) && same(W.openRequest(repeatedLast, { pubOf, crypto }), NOT_KNOWN) && same(W.openRequest(text.replace('"v":1', '"constructor":1'), { pubOf, crypto }), NOT_KNOWN),
    'r6848 (a): a field named like the prototype slot, a REPEATED field (another value, or the same one again) and a field named like an inherited one ⇒ the same not-known (own fields only, nothing inherited)');
  const naive = mutant('  const p = flatPairs(s);\n  if (!p || p.size', "  const p = (() => { try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? new Map(Object.entries(o)) : null; } catch { return null; } })();\n  if (!p || p.size", 'naive-parse');
  ok(naive.openRequest(repeatedLast, { pubOf, crypto }).ok === true, 'RED control: a parse by JSON.parse lets the repeated field collapse into «the last one wins» and opens it');
}

// ═══ §4 THE ORDER IS A LAW ═══════════════════════════════════════════════
console.log('§4 nothing but the name is read before the signature holds (r6848 (b))');
{
  const shaped = W.shapeOf(W.buildRequest(REQ, ADA, crypto));
  const reads = { id: 0, t: 0, say: 0 };
  const trap = (bad) => ({ who: shaped.who, line: shaped.line, sig: bad ? JSON.parse(W.buildRequest(REQ, BOB, crypto)).sig : shaped.sig,
    get id() { reads.id++; return shaped.id; }, get t() { reads.t++; return shaped.t; }, get say() { reads.say++; return shaped.say; } });
  const r = W.verifiedOf(trap(true), { pubOf, crypto });
  ok(same(r, NOT_KNOWN) && reads.id === 0 && reads.t === 0 && reads.say === 0, 'a valid shape with a BAD signature: id, t and say are NEVER READ (a counter on each getter: 0, 0, 0) — the check reads the name, the line and the signature only', reads);
  const g = W.verifiedOf(trap(false), { pubOf, crypto });
  ok(g.ok === true && g.id === REQ.id && reads.id === 1 && reads.t === 1 && reads.say === 1, 'a GOOD signature: each is read once — when the proven fields are handed out', reads);
  const rebuild = mutant('  try { good = crypto.verify(null, Buffer.from(shaped.line, \'latin1\'),', '  try { good = crypto.verify(null, Buffer.from(signedLine(shaped), \'latin1\'),', 'line-from-fields');
  const reads2 = { id: 0, t: 0, say: 0 };
  const trap2 = { who: shaped.who, line: shaped.line, sig: JSON.parse(W.buildRequest(REQ, BOB, crypto)).sig, get id() { reads2.id++; return shaped.id; }, get t() { reads2.t++; return shaped.t; }, get say() { reads2.say++; return shaped.say; } };
  rebuild.verifiedOf(trap2, { pubOf, crypto });
  ok(reads2.id === 1 && reads2.t === 1 && reads2.say === 1, 'RED control: a check that rebuilds the line from the fields reads id, t and say before the signature holds', reads2);
}

// ═══ §5 THE WINDOW ═══════════════════════════════════════════════════════
console.log('§5 the window: 120 s of the service\'s clock AND newer than the last accepted');
{
  const rows = [[NOW, NOW, null, 'ok'], [NOW - 120000, NOW, null, 'ok'], [NOW + 120000, NOW, null, 'ok'], [NOW - 120001, NOW, null, 'clock'], [NOW + 120001, NOW, null, 'clock'],
    [NOW, NOW, NOW, 'clock'], [NOW, NOW, NOW - 1, 'ok'], [NOW - 5, NOW, NOW, 'clock'], [1.5, NOW, null, 'clock'], [NOW, NaN, null, 'clock']];
  const bad = rows.filter(([t, now, last, want]) => W.timeVerdict(t, now, last) !== want);
  ok(bad.length === 0, 'a STALE time (120 001 ms either way) and a REPLAYED time (equal to or older than the last accepted) ⇒ clock; the edges hold (120 000 ms; one ms newer)', bad);
  const noNewer = mutant('  if (last != null && !(t > last)) return \'clock\';\n', '', 'no-newer');
  ok(noNewer.timeVerdict(NOW, NOW, NOW) === 'ok', 'RED control: a window without «newer than the last accepted» lets the replay through');
}

// ═══ §6 THE REPLY ════════════════════════════════════════════════════════
console.log('§6 the reply: closed lists, 256 bytes, a code only with refused');
{
  const all = [...W.REPLY_STATES.filter((s) => s !== 'refused').map((state) => ({ state })), ...W.REPLY_CODES.map((code) => ({ state: 'refused', code }))];
  ok(all.every((r) => same(W.parseReply(W.buildReply(r)), r) && W.buildReply(r).length <= W.REPLY_MAX), `every state and every code round-trips (${all.length} replies), each under 256 bytes`);
  const nulls = ['{"v":1,"state":"restarted"}', '{"v":1,"state":"refused"}', '{"v":1,"state":"released","code":"clock"}', '{"v":1,"state":"refused","code":"exploded"}', '{"v":2,"state":"held"}', '{"v":1,"state":"held","x":1}',
    '{"v":1,"state":"held","state":"held"}', 'not json', '', '{"v":1,"state":"held"' + ' '.repeat(240) + '}', '[1]', '{"v":1,"state":"Held"}'].filter((t) => W.parseReply(t) !== null);
  ok(nulls.length === 0, 'an unknown word, refused without a code, a code without refused, an unknown code, v 2, an extra or repeated key, not JSON, empty, over 256 bytes, an array, a word in another case ⇒ null (the pod\'s «unreached»)', nulls);
  let threw = 0; for (const bad of [{ state: 'x' }, { state: 'refused' }, { state: 'held', code: 'clock' }, { state: 'refused', code: 'x' }]) { try { W.buildReply(bad); } catch (e) { if (e instanceof TypeError) threw++; } }
  ok(threw === 4, 'buildReply refuses a reply outside the lists (a programming error)');
  const anyState = mutant('  if (typeof state !== \'string\' || !REPLY_STATES.includes(state)) return null;\n', '', 'any-state');
  ok(anyState.parseReply('{"v":1,"state":"restarted"}') !== null, 'RED control: a reply parser without the closed state list passes «restarted»');
}

// ═══ §7 PURE ═════════════════════════════════════════════════════════════
console.log('§7 PURE: the module requires nothing and has no clock, timer or socket');
{
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
  const found = [['require', /\brequire\s*\(/], ['import', /\bimport\b/], ['process', /\bprocess\./], ['a clock', /\bDate\.now\b|\bnew Date\s*\(\s*\)|\bperformance\.now\b/], ['a timer', /\bset(?:Timeout|Interval|Immediate)\b/], ['a socket', /\bfetch\s*\(|\bhttps?\.request\b|\bWebSocket\b/]].filter(([, re]) => re.test(code)).map(([w]) => w);
  ok(found.length === 0, 'no require, import, process, clock, timer or socket in the module\'s code', found);
  const arch = fs.readFileSync(path.join(REPO, 'scripts/test-architecture.mjs'), 'utf8');
  ok(/\n\s*'src\/pod-release-wire\.js', \/\/ /.test(arch), 'it stands in test-architecture\'s PURE list');
}

// ═══ §8 r6866: ONE SPELLING, THE PARSER's OWN REFUSALS, FAIL CLOSED, FROZEN ═══
console.log('§8 r6866: the signature\'s one spelling; each of the parser\'s own refusals at the parse itself; fail closed; frozen');
{
  const BS = String.fromCharCode(92), BOM = String.fromCharCode(0xfeff);
  const text = W.buildRequest(REQ, ADA, crypto), body = JSON.parse(text);
  // (1) THE SIGNATURE's ONE SPELLING: the 86th character carries 2 bits — a sibling spelling decodes to the SAME bytes
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const last = body.sig[85], sibling = body.sig.slice(0, 85) + B64[B64.indexOf(last) + 1] + '==';
  ok(['A', 'Q', 'g', 'w'].includes(last) && Buffer.from(sibling, 'base64').equals(Buffer.from(body.sig, 'base64')), 'the runtime writes the canonical spelling, and a sibling spelling decodes to the same 64 bytes (the premise)', { last, sibling: sibling.slice(-3) });
  const siblingBody = JSON.stringify({ ...body, sig: sibling });
  ok(same(W.openRequest(siblingBody, { pubOf, crypto }), NOT_KNOWN) && W.openRequest(text, { pubOf, crypto }).ok === true, 'r6866 (1): ONE text a request — the sibling spelling of a valid signature ⇒ not-known; the canonical one opens');
  const anySpelling = mutant('const SIG_RE = /^[A-Za-z0-9+/]{85}[AQgw]==$/;', 'const SIG_RE = /^[A-Za-z0-9+/]{86}==$/;', 'sig-any-spelling');
  ok(anySpelling.openRequest(siblingBody, { pubOf, crypto }).ok === true, 'RED control: the pattern without the canonical four opens a second text of the same request');
  // (2) THE PARSER's OWN REFUSALS, each at the parse itself (W.flatPairs), each with a red that removes exactly that refusal
  const P = W.flatPairs;
  ok(P('{"v":1,"t":0,"who":"ada"}') instanceof Map && P('{ "v" : 1 ,\n"t":2 }') instanceof Map && P('{}') instanceof Map, 'the controls: a plain object, one with spaces and a newline, the empty object — each parses');
  const ESC_NAME = '{"' + BS + 'u0076":1}', ESC_VALUE = '{"who":"a' + BS + 'u0064a"}';
  ok(P(ESC_NAME) === null && P(ESC_VALUE) === null, 'a field NAME written with an escape and an escape INSIDE a value ⇒ refused (the bytes are read as written, never decoded)');
  const strBody = SRC.split('\n').find((l) => l.includes("const c = s.charCodeAt(j); if (c < 0x20 || c > 0x7e || c === 0x5c) return null;"));
  const decodes = M.load(REL, anchored(anchored(SRC, strBody, '    for (; j < n && s[j] !== \'"\'; j++) { if (s[j] === String.fromCharCode(92)) j++; }', 'decode-escapes'), '    const v = s.slice(i + 1, j); i = j + 1; return v;', '    let v; try { v = JSON.parse(s.slice(i, j + 1)); } catch { return null; } i = j + 1; return v;', 'decode-escapes'), 'decode-escapes');
  ok(decodes.flatPairs(ESC_NAME) instanceof Map && decodes.flatPairs(ESC_NAME).get('v') === 1 && decodes.flatPairs(ESC_VALUE).get('who') === 'ada', 'RED control: a parse that DECODES escapes reads «v» and «ada» from bytes that name neither');
  const NUMS = ['{"t":01}', '{"t":1.0}', '{"t":1e3}', '{"t":-0}', '{"t":12345678901234567}'];
  ok(NUMS.every((b) => P(b) === null), 'the number forms ⇒ refused: a leading zero, a decimal point, an exponent, minus zero, seventeen digits', NUMS.filter((b) => P(b) !== null));
  const intLine = SRC.split('\n').find((l) => l.includes('const int = () =>'));
  const loose = M.load(REL, anchored(SRC, intLine, '  const int = () => { const m = /^-?[0-9][0-9.eE+-]*/.exec(s.slice(i, i + 40)); if (!m) return null; i += m[0].length; const x = Number(m[0]); return Number.isNaN(x) ? null : x; };', 'loose-number'), 'loose-number');
  ok(NUMS.every((b) => loose.flatPairs(b) instanceof Map), 'RED control: a loose number reader takes all five (01 → 1, 1.0 → 1, 1e3 → 1000, -0, a seventeen-digit value rounded)');
  ok(P(BOM + '{"v":1}') === null, 'a BYTE ORDER MARK before the brace ⇒ refused');
  const wsLine = SRC.split('\n').find((l) => l.includes('const ws = () =>'));
  const bomOk = M.load(REL, anchored(SRC, wsLine, wsLine.replace("(s[i] === ' ' ||", '(s.charCodeAt(i) === 0xfeff || s[i] === \' \' ||'), 'bom-skipped'), 'bom-skipped');
  ok(bomOk.flatPairs(BOM + '{"v":1}') instanceof Map, 'RED control: a parse that skips the mark takes the body');
  ok(P('{"v":1,}') === null && P('{,}') === null, 'a TRAILING comma (and a lone one) ⇒ refused');
  const trailing = mutant("    if (s[i] === ',') { i++; continue; }", "    if (s[i] === ',') { i++; ws(); if (s[i] === '}') { i++; ws(); return i === n ? pairs : null; } continue; }", 'trailing-comma');
  ok(trailing.flatPairs('{"v":1,}') instanceof Map, 'RED control: a parse that lets a comma close the object takes it');
  ok(P('{"v":{"x":1}}') === null && P('{"v":[1]}') === null && P('{"v":true}') === null && P('{"v":null}') === null, 'a NESTED value (an object, an array) and the words true / null ⇒ refused');
  const nested = mutant("    const v = s[i] === '\"' ? str() : int();", "    const v = s[i] === '\"' ? str() : s[i] === '{' ? (() => { let d = 0; for (; i < n; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && --d === 0) { i++; return {}; } } return null; })() : int();", 'nested-value');
  ok(nested.flatPairs('{"v":{"x":1}}') instanceof Map, 'RED control: a parse that skips a nested object takes the body');
  const NAMES = ['{"V":1}', '{"__proto__":1}', '{"verylongname":1}', '{"a1":1}', '{"":1}'];
  ok(NAMES.every((b) => P(b) === null), 'THE NAME PATTERN\'s own refusal, at the parse: an upper-case name, the prototype slot, nine letters, a digit, an empty name', NAMES.filter((b) => P(b) !== null));
  const anyName = mutant('const NAME_RE = /^[a-z]{1,8}$/;', 'const NAME_RE = /^[^"]*$/;', 'name-any');
  ok(NAMES.every((b) => anyName.flatPairs(b) instanceof Map), 'RED control: without the name pattern the parse takes all five');
  // THE BYTE ROAD's CAP: a body handed as BYTES over the cap ⇒ refused, nothing parsed (no key asked)
  let asked = 0;
  const big = Buffer.from(text.slice(0, -1) + ' '.repeat(W.REQUEST_MAX + 1 - text.length) + '}');
  ok(big.length === W.REQUEST_MAX + 1 && same(W.openRequest(big, { pubOf: (w) => { asked++; return pubOf(w); }, crypto }), NOT_KNOWN) && asked === 0, `a body handed as BYTES over the cap (${big.length}) ⇒ not-known, no key asked`);
  const noByteCap = mutant('    if (input.length > max) return null;\n', '', 'no-byte-cap');
  ok(noByteCap.openRequest(big, { pubOf, crypto }).ok === true, 'RED control: the byte road without its cap opens the oversized bytes');
  // (3) FAIL CLOSED: no options at all, or nothing in their place
  const thrown = (f) => { try { return f(); } catch (e) { return 'threw ' + (e && e.name); } };
  ok(same(thrown(() => W.openRequest(text)), NOT_KNOWN) && same(thrown(() => W.openRequest(text, null)), NOT_KNOWN) && same(thrown(() => W.openRequest(text, undefined)), NOT_KNOWN) && same(thrown(() => W.verifiedOf(W.shapeOf(text), null)), NOT_KNOWN),
    'r6866 (3): the open (and the check) with no second argument, undefined or null in its place ⇒ the one refusal, never a throw');
  const throwsOnNull = mutant('function openRequest(input, opts) {\n  const shaped = shapeOf(input);', 'function openRequest(input, { pubOf, crypto } = {}) {\n  const opts = { pubOf, crypto };\n  const shaped = shapeOf(input);', 'open-destructures');
  ok(String(thrown(() => throwsOnNull.openRequest(text, null))).startsWith('threw'), 'RED control: the open that destructures its options throws on null');
  // (4) THE SHAPED RESULT FROZEN
  ok(Object.isFrozen(W.shapeOf(text)), 'r6866 (4): the shaped result is frozen like the others');
  const unfrozen = mutant('  return Object.freeze({ who: f.who, sig: f.sig, line: signedLine(f), id: f.id, t: f.t, say: f.say });', '  return { who: f.who, sig: f.sig, line: signedLine(f), id: f.id, t: f.t, say: f.say };', 'shape-unfrozen');
  ok(!Object.isFrozen(unfrozen.shapeOf(text)), 'RED control: a shape stage that hands out a plain object');
}

for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 18 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
