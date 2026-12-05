#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE LINK BETWEEN TWO VIBESPACES (row B-98ea unit 1 commit 1, lane lg-vault-file, 主开发 r6912 / r6919) — src/peer-link.js, PURE. Fast:
//   ① THE CODE: `vsil_` + base64url {v:1,u,n,e,m}; 10 minutes; only the nonce's hash kept; at most 8 pending; the paste only DECODES
//      (v ≠ 1, an expired code, an address with a user part, a non-web address and garbage each refused by name)
//   ② THE PAIR, its verdict BEFORE the one write: a known, unspent, unexpired nonce; a 64-hex proof; a name; a link id of the model's
//      pattern — every refusal by name and carrying NO row to write; the pending list never changed by the verdict.
//      RED: a mutant that spends the code before judging the proof (the pending list changes on a refusal)
//   ③ THE ASK: v, an ask this side states, the asking conversation's key, a profile id, the argv through the peer verb table
//   ④ CODE_WORDS: every code in zh and ja with its parameters; an unknown code said AS a code, never as the other side's sentence
//   ⑤ the pins: the profile id is browser-profiles' pattern, the link id the model's, 10 minutes, 8 pending; a link admits NOTHING
//      (no grant is read here)
// Run: node scripts/test-peer-link.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('peer-link');
const PL = require(path.join(REPO, 'src/peer-link.js'));
const GM = require(path.join(REPO, 'src/grant-model.js'));
const BP = require(path.join(REPO, 'src/browser-profiles.js'));
const DICT = { zh: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default };
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const H = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const T = 1_800_000_000_000, NONCE = 'a'.repeat(31) + '1', PROOF = H('a link secret, made up');
const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');

console.log('① THE CODE — minted by A, only decoded by B');
const minted = PL.mintCode({ u: 'https://main.example.test/vs', m: 'Main  office\u0007', now: T, nonce: NONCE, hash: H });
{
  ok(minted.ok && minted.code.startsWith('vsil_') && PL.CODE_RE.test(minted.code) && JSON.stringify(Object.keys(minted.keep).sort()) === '["e","nonceHash"]' && minted.keep.nonceHash === H(NONCE) && minted.keep.e === T + 600000,
    'a code: `vsil_` + base64url; A keeps the nonce\'s HASH and the expiry only (10 minutes)', minted);
  const d = PL.decodeCode(minted.code, { now: T + 1 });
  ok(d.ok && d.u === 'https://main.example.test' && d.host === 'main.example.test' && d.n === NONCE && d.m === 'Main office' && d.v === 1, 'the paste DECODES it: A\'s address (its origin), A\'s cleaned name, the nonce', d);
  ok(PL.decodeCode(minted.code, { now: T + 600000 }).code === 'expired', 'at 10 minutes it is expired, by name');
  ok(PL.decodeCode(minted.code).code === 'bad_time' && PL.decodeCode(minted.code, { now: NaN }).code === 'bad_time' && PL.mintCode({ u: 'https://a.example.test', m: 'A', nonce: NONCE, hash: H }).code === 'bad_time' && PL.pendingVerdict([], undefined).code === 'bad_time'
    && PL.pairVerdict({ body: { v: 1, nonce: NONCE, proof: PROOF, name: 'B' }, pending: [{ nonceHash: H(NONCE), e: T + 600000 }], hash: H, linkId: 'pl-1a2b3c4d' }).code === 'bad_time',
    'r6970 (c): a missing or not-finite time is REFUSED by every verdict (it never reads as «not expired»)');
  ok(PL.decodeCode('vsil_' + b64({ v: 2, u: 'https://a.example.test', n: NONCE, e: T + 9, m: 'A' }), { now: T }).code === 'v_unknown', 'a code of another version is refused by name (v_unknown)');
  ok(PL.decodeCode('vsil_' + b64({ v: 1, u: 'https://someone@a.example.test', n: NONCE, e: T + 9, m: 'A' }), { now: T }).code === 'bad_address' && PL.decodeCode('vsil_' + b64({ v: 1, u: 'ftp://a.example.test', n: NONCE, e: T + 9, m: 'A' }), { now: T }).code === 'bad_address',
    'an address with a user part, or not http(s), is refused (bad_address)');
  ok(['', 'hello', 'vsil_!!!', 'vsil_' + b64([1, 2]), 'vsil_' + b64({ v: 1, u: 'https://a.example.test', n: 'xyz', e: T + 9, m: 'A' })].every((s) => PL.decodeCode(s, { now: T }).code === 'not_a_code'), 'garbage, a list and a bad nonce are not a code');
  ok(PL.mintCode({ u: 'ftp://x', m: 'A', now: T, nonce: NONCE, hash: H }).code === 'no_address' && PL.mintCode({ u: '', m: 'A', now: T, nonce: NONCE, hash: H }).code === 'no_address' && PL.mintCode({ u: 'https://a.example.test', m: '  ', now: T, nonce: NONCE, hash: H }).code === 'bad_name' && PL.mintCode({ u: 'https://a.example.test', m: 'A', now: T, nonce: 'x', hash: H }).code === 'bad_nonce',
    'the mint refuses by name: no address others can reach, no name, a bad nonce');
  const live = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ nonceHash: H(String(i)), e: T + 1000, ...extra }));
  ok(!PL.pendingVerdict(live(8), T).ok && PL.pendingVerdict(live(8), T).code === 'too_many_codes' && PL.pendingVerdict(live(7), T).ok && PL.pendingVerdict([...live(7), ...live(5, { spent: true }), ...live(5, { e: T - 1 })], T).ok,
    'at most 8 codes live: an eighth refuses the next mint (too_many_codes); spent and expired ones do not count');
}

console.log('② THE PAIR — A\'s verdict before its one write');
{
  const pending = [{ nonceHash: H(NONCE), e: T + 600000 }];
  const body = { v: 1, nonce: NONCE, proof: PROOF, name: 'Branch office' };
  const snap = JSON.stringify(pending);
  const v = PL.pairVerdict({ body, pending, now: T + 5, hash: H, linkId: 'pl-1a2b3c4d', from: 'branch.example.test' });
  ok(v.ok && v.write.id === 'pl-1a2b3c4d' && v.write.proof === PROOF && v.write.name === 'Branch office' && v.write.at === T + 5 && v.spend === H(NONCE) && JSON.stringify(pending) === snap, 'a good pair: the row to write (id, the proof — a hash —, the stated name, from where, when) and the code to spend; the pending list is not touched by the verdict', v);
  const cases = [
    [{ ...body, v: 2 }, pending, 'v_unknown'], [{ ...body, nonce: 'b'.repeat(32) }, pending, 'code_unknown'], [body, [{ ...pending[0], spent: true }], 'code_used'], [body, [{ ...pending[0], e: T }], 'code_expired'],
    [{ ...body, proof: 'nope' }, pending, 'bad_proof'], [{ ...body, name: ' \u0007 ' }, pending, 'bad_name'], [null, pending, 'bad_request'], [{ ...body, nonce: 'short' }, pending, 'bad_request']];
  const wrong = cases.map(([b, p, code]) => { const before = JSON.stringify(p); const r = PL.pairVerdict({ body: b, pending: p, now: T + 5, hash: H, linkId: 'pl-1a2b3c4d' }); return [code, r, JSON.stringify(p) === before]; }).filter(([code, r, same]) => r.ok || r.code !== code || r.write || !same);
  ok(wrong.length === 0, `${cases.length} refusals, each by name, none carrying a row to write, the pending list unchanged`, wrong);
  ok(PL.pairVerdict({ body, pending, now: T + 5, hash: H, linkId: 'pl-XYZ' }).code === 'bad_link_id', 'a link id outside the model\'s pattern is refused');
  const M = mutantCopies('peer-link', REPO);
  try {
    const cut = anchored(src('src/peer-link.js'), "  if (!PROOF_RE.test(String(b.proof || ''))) return { ok: false, code: 'bad_proof' };", "  p.spent = true;   // MUTANT: the code spent before the proof is judged\n  if (!PROOF_RE.test(String(b.proof || ''))) return { ok: false, code: 'bad_proof' };", 'spend-first');
    const MP = M.load('src/peer-link.js', cut, 'spend-first');
    const p2 = [{ nonceHash: H(NONCE), e: T + 600000 }], before = JSON.stringify(p2);
    const r = MP.pairVerdict({ body: { ...body, proof: 'nope' }, pending: p2, now: T + 5, hash: H, linkId: 'pl-1a2b3c4d' });
    ok(!r.ok && JSON.stringify(p2) !== before, 'RED: a verdict that spends the code before judging the proof changes the pending list on a refusal (a stranger burns the code)');
  } finally { try { fs.rmSync(M.dir, { recursive: true, force: true }); } catch { } }
}

console.log('③ THE ASK — one command of a linked conversation');
{
  const ask = { v: 1, ask: 'browser.run', conversation: { key: 'conv-b-1', name: 'Lane W' }, profile: 'bp-0000000a', argv: ['click', '@e1'] };
  const v = PL.askVerdict({ body: ask });
  ok(v.ok && v.ask === 'browser.run' && v.conversation.key === 'conv-b-1' && v.conversation.name === 'Lane W' && v.profile === 'bp-0000000a' && JSON.stringify(v.argv) === '["click","@e1"]', 'a good ask: its conversation as that side states it, the profile, the words', v);
  const r = PL.askVerdict({ body: { ...ask, argv: ['eval', 'document.cookie'] } });
  ok(!r.ok && r.code === 'peer_verb_refused' && /script/.test(r.why), 'the words go through the peer verb table again here (eval refused by name)', r);
  ok(PL.askVerdict({ body: { ...ask, v: 2 } }).code === 'v_unknown' && PL.askVerdict({ body: { ...ask, ask: 'browser.eval' } }).code === 'ask_unknown' && PL.askVerdict({ body: ask, offered: ['status'] }).code === 'ask_unknown'
    && PL.askVerdict({ body: { ...ask, conversation: { key: '' } } }).code === 'bad_request' && PL.askVerdict({ body: { ...ask, profile: 'bp-XYZ' } }).code === 'bad_request' && PL.askVerdict({ body: 'x' }).code === 'bad_request',
    'another version, an ask nobody stated, a conversation with no key, a bad profile id and a non-object are refused by name');
  ok(PL.askVerdict({ body: { v: 1, ask: 'browser.profiles', conversation: { key: 'conv-b-1' } } }).ok && PL.askVerdict({ body: { v: 1, ask: 'status', conversation: { key: 'conv-b-1' } } }).ok, 'the list and the status asks need no profile and no words');
}

console.log('④b row B-98ea unit 2c: the paused words with their time (PURE pausedWords)');
{
  const T0 = Date.UTC(2026, 11, 5, 9, 0, 0);
  const a = PL.pausedWords({ name: 'Desk A', since: T0, at: T0 + 12 * 60000 }), b = PL.pausedWords({ name: 'Desk A', since: T0, at: T0 + 10000 });
  const none = [PL.pausedWords({ name: 'Desk A', since: T0 }), PL.pausedWords({ name: 'Desk A', since: T0, at: T0 - 1 }), PL.pausedWords({ name: 'Desk A', since: 'x', at: T0 }), PL.pausedWords({})];
  ok(a.key === PL.PAUSED_WORDS && a.params.n === 12 && a.params.name === 'Desk A' && b.key === PL.PAUSED_NOW_WORDS && !('n' in b.params) && none.every((x) => x.key === PL.CODE_WORDS.browser_paused && !x.params)
    && PL.wordsOf('browser_interrupted').key === PL.CODE_WORDS.browser_interrupted && PL.CODE_WORDS.browser_interrupted !== PL.UNKNOWN_CODE_WORDS,
    'the paused words name who drives and the minutes from the other side\'s two instants; under a minute «just now», never «1 min» (r9069 (4)); without both, or a time running backwards, the table\'s sentence; browser_interrupted has its own row', { a, b, none });
}
console.log('④ CODE_WORDS — this side\'s own words, in zh and ja');
{
  const keys = [...new Set([...Object.values(PL.CODE_WORDS), PL.UNKNOWN_CODE_WORDS, PL.PAUSED_WORDS, PL.PAUSED_NOW_WORDS])];   // row B-98ea unit 2c: the paused sentence with its time
  const ps = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const bad = keys.filter((k) => !(k in DICT.zh) || !(k in DICT.ja) || ps(DICT.zh[k]) !== ps(k) || ps(DICT.ja[k]) !== ps(k));
  ok(keys.length === 35 && bad.length === 0, `${keys.length} words, each in zh and ja with its parameters`, bad);   // row B-98ea unit (3): tree_unreadable and tree_too_large; unit 2c: browser_interrupted and the paused words with their time; r9069 (4): «just now»
  // r6970 THE MUST: WHAT A PERSON IS TOLD IS TRUE — every code a verdict of THIS module returns has its OWN words (the census read from
  // the code); the fallback «Refused by the linked VibeSpace» is said only of a code the OTHER side sent
  const ours = [...new Set([...src('src/peer-link.js').matchAll(/code: '([a-z_]+)'/g)].map((m) => m[1]))];
  const unworded = ours.filter((c) => !Object.prototype.hasOwnProperty.call(PL.CODE_WORDS, c));
  ok(ours.length >= 15 && unworded.length === 0 && ['not_a_code', 'bad_address', 'expired'].every((c) => PL.wordsOf(c).key !== PL.UNKNOWN_CODE_WORDS) && PL.wordsOf('expired').key === PL.CODE_WORDS.code_expired,
    `every code this module's verdicts return (${ours.length}) has its own words — the paste's «not a code», «bad address» and «expired» among them (expired shares the expired code's words); none falls to the other side's fallback`, unworded);
  const u = PL.wordsOf('zz_new_code'), x = PL.wordsOf('<b>not ours</b>');
  ok(PL.wordsOf('grant_ended').key === PL.CODE_WORDS.grant_ended && u.key === PL.UNKNOWN_CODE_WORDS && u.params.code === 'zz_new_code' && x.params.code === 'bnotoursb', 'a known code → its words; an unknown one is said AS a code (cleaned), never as the other side\'s sentence', [u, x]);
}

console.log('④c 主开发 r9071: THE LINES BOTH SIDES READ — one maker for each, its reader beside it, one field list; the verbs stated');
{
  const PV = require(path.join(REPO, 'src/browser-peer-verbs.js'));
  const keys = (o) => Object.keys(o).sort().join();
  const pair = PL.pairLine({ link: 'pl-1a2b3c4d', name: 'Desk A', limits: { outBytes: 1 } }), status = PL.statusLine({ limits: { outBytes: 1 } });
  const rp = PL.readPairLine({ ...pair, extra: 'a field nobody wrote' }), rs = PL.readStatusLine({ ...status, extra: 1 });
  const want = (f) => [...PL.LINE_FIELDS[f]].sort().join();
  const NEVER_WORDS = ['eval', 'cookies', 'storage', 'screenshot', 'upload', 'download', 'pdf', 'batch', 'set', 'network', 'clipboard', 'state'];
  ok(keys(pair) === want('pair') && keys(status) === want('status') && keys(rp) === want('pair') && keys(rs) === want('status'),
    'ONE FIELD LIST each: the pair line\'s maker writes exactly its fields and its reader reads exactly them (a field the other side never wrote is not read); the status line the same', { pair: keys(pair), rp: keys(rp), status: keys(status), rs: keys(rs) });
  ok(pair.verbs.length > 10 && ['get', 'click', 'open', 'read'].every((v) => pair.verbs.includes(v)) && NEVER_WORDS.every((v) => !pair.verbs.includes(v)) && pair.verbs.join() === status.verbs.join() && pair.verbs.join() === PV.offeredVerbs().join() && rp.verbs.join() === pair.verbs.join(),
    `THE VERBS STATED on both lines (${pair.verbs.length}: ${pair.verbs.join(' ')}) — every row of the table, never a verb refused by name; the reader keeps them`, pair.verbs);
  const PS = src('src/routes/peer-link.js'), CS = src('src/server/browser-peer-client.js');
  ok(PS.includes('res.json(PL.pairLine({ link: r.link, name: r.name, limits: LIMITS }))') && PS.includes("if (v.ask === 'status') return res.json(PL.statusLine({ limits: LIMITS }))") && CS.includes('const pl = PL.readPairLine(j);') && !/asks: PL\.ASKS, limits: LIMITS \}/.test(PS),
    'THE ROUTE ANSWERS BY THE MAKERS and the client reads by the reader — no line written by hand on either side');
  // RED: a maker that gains a field its reader does not read (planted), and a reader that reads a field no maker writes
  const plantedPair = { ...pair, signedBy: 'a field added on one side alone' };
  const plantedReader = (j) => ({ ...PL.readPairLine(j), exitCode: j.exitCode });
  ok(keys(plantedPair) !== want('pair') && keys(plantedReader(pair)) !== want('pair'), 'RED as it must be: a field added to the maker alone, or read by the reader alone, is named by the census');
}
console.log('⑤ the pins — one pattern each; a link admits nothing');
{
  ok(PL.PROFILE_ID_RE.source === BP.PROFILE_ID_RE.source, 'the profile id is src/browser-profiles.js PROFILE_ID_RE, word for word');
  ok(/GM\.PEER_LINK_RE\.test\(/.test(src('src/peer-link.js')) && GM.PEER_LINK_RE.test('pl-1a2b3c4d') && !GM.PEER_LINK_RE.test('pl-1A2B3C4D'), 'the link id is the model\'s PEER_LINK_RE (no second pattern)');
  ok(PL.CODE_TTL_MS === 600000 && PL.PENDING_MAX === 8 && PL.LINK_SECRET_PREFIX === 'vslk_' && PL.LINK_SECRET_RE.test(PL.LINK_SECRET_PREFIX + 'A'.repeat(43)) && !PL.LINK_SECRET_RE.test('vslk_short'), '10 minutes, 8 pending, the link secret\'s shape (its prefix joins the withhold lists in the lanes that mint it)');
  const body = src('src/peer-link.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/\badmits\(|grantsStore|rowsFor\(/.test(body), 'A LINK ADMITS NOTHING: no grant is read by any verdict here (the grant is judged on the profile\'s side, at every ask)');
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
