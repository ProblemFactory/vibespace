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
  // r10717 (1): a picture of one part carries the asker's own snapshot — the slot's sequence as the door handed it (digits); any other
  // shape is no sequence (the door then refuses the part stale by name), never a refusal of the ask itself
  const part = { ...ask, argv: ['screenshot', '@e1'] }, seqOf = (x) => { const r = PL.askVerdict({ body: { ...part, snap: x } }); return r.ok ? (Object.prototype.hasOwnProperty.call(r, 'snap') ? r.snap : 'none') : r.code; };
  const seqs = { good: seqOf('4101'), number: seqOf(4101), zero: seqOf('0'), letters: seqOf('41a'), long: seqOf('1'.repeat(16)), absent: (() => { const r = PL.askVerdict({ body: part }); return r.ok && !Object.prototype.hasOwnProperty.call(r, 'snap') ? 'none' : 'snap'; })() };
  ok(seqs.good === '4101' && seqs.number === 'none' && seqs.zero === 'none' && seqs.letters === 'none' && seqs.long === 'none' && seqs.absent === 'none', 'r10717 (1): the ask carries a snapshot\'s sequence only in the door\'s own shape (a string of 1 to 15 digits, no leading zero); any other is no sequence, and the ask stands', seqs);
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
  ok(keys.length === 44 && bad.length === 0, `${keys.length} words, each in zh and ja with its parameters`, bad);   // unit 2e (r10432): the five part codes; row B-98ea unit 2d: picture_busy, picture_too_large, picture_unreadable; row B-98ea unit (3): tree_unreadable and tree_too_large; unit 2c: browser_interrupted and the paused words with their time; r9069 (4): «just now»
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
  const NEVER_WORDS = ['eval', 'cookies', 'storage', 'upload', 'download', 'pdf', 'batch', 'set', 'network', 'clipboard', 'state'];
  ok(keys(pair) === want('pair') && keys(status) === want('status') && keys(rp) === want('pair') && keys(rs) === want('status'),
    'ONE FIELD LIST each: the pair line\'s maker writes exactly its fields and its reader reads exactly them (a field the other side never wrote is not read); the status line the same', { pair: keys(pair), rp: keys(rp), status: keys(status), rs: keys(rs) });
  ok(pair.verbs.length > 10 && ['get', 'click', 'open', 'read'].every((v) => pair.verbs.includes(v)) && NEVER_WORDS.every((v) => !pair.verbs.includes(v)) && pair.verbs.join() === status.verbs.join() && pair.verbs.join() === PV.offeredVerbs().join() && rp.verbs.join() === pair.verbs.join(),
    `THE VERBS STATED on both lines (${pair.verbs.length}: ${pair.verbs.join(' ')}) — every row of the table, never a verb refused by name; the reader keeps them`, pair.verbs);
  const PS = src('src/routes/peer-link.js'), CS = src('src/server/browser-peer-client.js');
  ok(PS.includes('res.json(PL.pairLine({ link: r.link, name: r.name, limits: LIMITS }))') && PS.includes("if (v.ask === 'status') return res.json(PL.statusLine({ limits: LIMITS }))") && CS.includes('const pl = PL.readPairLine(j);') && !/asks: PL\.ASKS, limits: LIMITS \}/.test(PS),
    'THE ROUTE ANSWERS BY THE MAKERS and the client reads by the reader — no line written by hand on either side');
  // 主开发 r9098 (2): ONE BOUND for a stated list — the reader at the pair and the client's store at its reload keep the same
  const many = Array.from({ length: 50 }, (_, i) => 'verb' + i);
  const kept = PL.readPairLine({ ...pair, verbs: [...many, 'x'.repeat(PL.LINE_WORD_MAX + 1)] }).verbs;
  ok(PL.LINE_LIST_MAX === 40 && kept.length === PL.LINE_LIST_MAX && kept.join() === many.slice(0, 40).join() && PL.lineList(many).join() === kept.join() && pair.verbs.length <= PL.LINE_LIST_MAX
    && CS.includes('verbs: PL.lineList(r.verbs), forms: PL.lineList(r.forms)') && !/LIST_MAX = |const listOf = /.test(CS),
    `ONE BOUND (r9098 (2)): a list of 50 is kept as its first ${PL.LINE_LIST_MAX} at the pair, and the client's store reloads a row by the same lineList (a list kept at the pair is never cut at the next load); every stated verb fits`, { kept: kept.length });
  // 主开发 r9098 (3): THE LIMITS are their named numbers only — at the maker, the reader and the reload
  const RS = PS.match(/const LIMITS = Object\.freeze\(\{([^}]*)\}\)/), routeNames = RS ? [...RS[1].matchAll(/(\w+):/g)].map((m) => m[1]) : [];
  const wild = { outBytes: 2048, commandMs: -1, asksPerMinute: 1.5, leasesPerLink: '8', idleCloseMs: 2 ** 60, secret: 'a word', nested: { a: 1 } };
  const mk = PL.pairLine({ link: 'pl-1a2b3c4d', name: 'Desk A', limits: wild }).limits, rd = PL.readStatusLine({ ...status, limits: wild }).limits;
  ok(JSON.stringify(mk) === '{"outBytes":2048}' && JSON.stringify(rd) === '{"outBytes":2048}' && JSON.stringify(PL.lineLimits(null)) === '{}'
    && routeNames.length === 5 && routeNames.every((n) => PL.LIMIT_NAMES.includes(n)),
    `THE LIMITS (r9098 (3)): only a named number is kept (a safe whole number ≥ 0) by the maker and the reader alike — a negative, a fraction, a string, a number past the safe range and every unnamed key are not; the owning side's ${routeNames.length} limits are each named (${routeNames.join(' ')})`, { mk, rd, routeNames });
  // RED: the MAKER gains a field its reader does not read, and the READER reads a field no maker writes — each a copy of the module
  const census = (P) => { const a = P.pairLine({ link: 'pl-1a2b3c4d', name: 'Desk A' }), b = P.statusLine({}); const w = (f) => [...P.LINE_FIELDS[f]].sort().join(); return keys(a) === w('pair') && keys(b) === w('status') && keys(P.readPairLine(a)) === w('pair') && keys(P.readStatusLine(b)) === w('status'); };
  const M4 = mutantCopies('peer-link-lines', REPO);
  try {
    const PLS = src('src/peer-link.js');
    const makerRed = M4.load('src/peer-link.js', anchored(PLS, "asks: [...ASKS], verbs: PV.offeredVerbs(), forms: [...STATED_FORMS], limits: lineLimits(limits) };\n}\n/** the owning side's answer to a status ask */", "asks: [...ASKS], verbs: PV.offeredVerbs(), forms: [...STATED_FORMS], limits: lineLimits(limits), signedBy: 'a field added on one side alone' };\n}\n/** the owning side's answer to a status ask */", 'r9098-maker'), 'r9098-maker');
    const readerRed = M4.load('src/peer-link.js', anchored(PLS, "verbs: lineList(o.verbs), forms: lineList(o.forms), limits: lineLimits(o.limits) };\n}\n/** the asking side's read of a status line", "verbs: lineList(o.verbs), forms: lineList(o.forms), limits: lineLimits(o.limits), exitCode: o.exitCode };\n}\n/** the asking side's read of a status line", 'r9098-reader'), 'r9098-reader');
    // row B-98ea unit 2d C5 (主开发 r9191 (9)): THE FORMS on both lines at once — the status maker without them is red by the same census
    const formsRed = M4.load('src/peer-link.js', anchored(PLS, "  return { ok: true, v: V, asks: [...ASKS], verbs: PV.offeredVerbs(), forms: [...STATED_FORMS], limits: lineLimits(limits) };", "  return { ok: true, v: V, asks: [...ASKS], verbs: PV.offeredVerbs(), limits: lineLimits(limits) };", 'c5-status-no-forms'), 'c5-status-no-forms');   // stale-pins: kept (the red's replacement — the status line as it stood without forms)
    const pf = PL.pairLine({ link: 'pl-1a2b3c4d', name: 'Desk A' }), sf = PL.statusLine({});
    const kf = PL.readStatusLine({ ...sf, forms: [...Array.from({ length: 45 }, (_, i) => 'form' + i), 'y'.repeat(PL.LINE_WORD_MAX + 1)] }).forms;
    ok(JSON.stringify(pf.forms) === JSON.stringify(PL.STATED_FORMS) && JSON.stringify(sf.forms) === JSON.stringify(PL.STATED_FORMS) && JSON.stringify(PL.PICTURE_FORMS) === JSON.stringify(['viewport', 'ref']) && JSON.stringify(PL.readPairLine(pf).forms) === JSON.stringify(['viewport', 'ref', 'from']) && kf.length === PL.LINE_LIST_MAX && JSON.stringify(PL.readStatusLine({ ...sf, forms: undefined }).forms) === '[]' && !census(formsRed),
      'row B-98ea unit 2d C5: THE FORMS stated on BOTH lines (the viewport, and unit 2e\'s «ref»: one part by its ref); the readers keep them by the one list bound; a line without them reads as none (an older side is never asked a picture); RED: the status maker without them breaks the one field list', { pair: pf.forms, status: sf.forms, census: census(formsRed) });
    ok(census(PL) && !census(makerRed) && !census(readerRed), 'RED (r9098 (4), the module changed, not a planted object): the pair line\'s maker with a field its reader does not read, and its reader with a field no maker writes — each turns the census red', { real: census(PL), maker: census(makerRed), reader: census(readerRed) });
  } finally { try { fs.rmSync(M4.dir, { recursive: true, force: true }); } catch { } }
}
console.log('⑤ the pins — one pattern each; a link admits nothing');
{
  ok(PL.PROFILE_ID_RE.source === BP.PROFILE_ID_RE.source, 'the profile id is src/browser-profiles.js PROFILE_ID_RE, word for word');
  ok(/GM\.PEER_LINK_RE\.test\(/.test(src('src/peer-link.js')) && GM.PEER_LINK_RE.test('pl-1a2b3c4d') && !GM.PEER_LINK_RE.test('pl-1A2B3C4D'), 'the link id is the model\'s PEER_LINK_RE (no second pattern)');
  ok(PL.CODE_TTL_MS === 600000 && PL.PENDING_MAX === 8 && PL.LINK_SECRET_PREFIX === 'vslk_' && PL.LINK_SECRET_RE.test(PL.LINK_SECRET_PREFIX + 'A'.repeat(43)) && !PL.LINK_SECRET_RE.test('vslk_short'), '10 minutes, 8 pending, the link secret\'s shape (its prefix joins the withhold lists in the lanes that mint it)');
  const body = src('src/peer-link.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/\badmits\(|grantsStore|rowsFor\(/.test(body), 'A LINK ADMITS NOTHING: no grant is read by any verdict here (the grant is judged on the profile\'s side, at every ask)');
}

console.log('⑥ row B-98ea unit 3 (主开发 r11081): «from» — the key a conversation had before its CLI replaced it, stated and read');
{
  const base = { v: 1, ask: 'browser.profiles', conversation: { key: 'conv-b-new', name: 'Copy' } };
  const v1 = PL.askVerdict({ body: { ...base, conversation: { ...base.conversation, from: 'conv-b-old' } } });
  const vL = PL.askVerdict({ body: { ...base, conversation: { ...base.conversation, from: ['conv-b-old', 'conv-b-new', 'webui:x', 'conv-b-older', 'conv-b-old'] } } });
  ok(v1.ok && JSON.stringify(v1.conversation.from) === JSON.stringify(['conv-b-old']) && v1.conversation.key === 'conv-b-new' && JSON.stringify(vL.conversation.from) === JSON.stringify(['conv-b-old', 'conv-b-older']), 'an ask\'s «from» is read as the LIST of earlier ids (a single id a list of one; its own key, a webui one and a repeat dropped; newest first kept)', { v1, vL });
  const drops = [['its own key', 'conv-b-new'], ['a webui: key (no lasting id)', 'webui:sess-1-2'], ['a key of another shape', '-x y'], ['not text', 42]].map(([what, from]) => [what, PL.askVerdict({ body: { ...base, conversation: { ...base.conversation, from } } })]);
  ok(drops.every(([, r]) => r.ok && r.conversation.from === undefined), `any other «from» is NO from — dropped, never a refusal (the ask itself stands): ${drops.map(([w]) => w).join(', ')}`, drops);
  const pl = PL.pairLine({ link: 'pl-1a2b3c4d', name: 'A' }), stl = PL.statusLine({});
  ok(pl.forms.includes('from') && stl.forms.includes('from') && PL.PICTURE_FORMS.every((f) => pl.forms.includes(f) && stl.forms.includes(f)), 'both lines STATE the form «from» beside the picture\'s (an asking side sends it only to a side that states it)', { pair: pl.forms, status: stl.forms });
  ok(PL.readPairLine(pl).forms.includes('from') && PL.readStatusLine(stl).forms.includes('from'), 'the asking side\'s readers keep the stated form');
}

console.log('⑦ row B-98ea unit 3\'s follow (主开发 r11207 M3, R1): «from» is COPIES ONLY — src/copied-from.js, kept at each harness\'s id change');
{
  const CF = require(path.join(REPO, 'src/copied-from.js'));
  const copied = {}; CF.noteIdChange(copied, 'id-a'); CF.noteIdChange(copied, 'id-b');
  const forked = { _forkRequested: true }; CF.noteIdChange(forked, 'parent-1', { forkRequested: true }); const forkedFirst = forked.copiedFrom; CF.noteIdChange(forked, 'own-1', { forkRequested: true });
  const storeChain = { forkedFrom: ['grand-1', 'parent-1'] };   // a codex thread read from its store: the WHOLE fork chain (living conversations)
  const many = {}; for (let i = 0; i < 11; i++) CF.noteIdChange(many, `id-${i}`);
  ok(JSON.stringify(CF.copiedFromOf(copied, 'id-c')) === JSON.stringify(['id-b', 'id-a']) && forkedFirst === undefined && JSON.stringify(CF.copiedFromOf(forked, 'own-2')) === JSON.stringify(['own-1']) && CF.copiedFromOf(storeChain, 'id-x').length === 0 && CF.copiedFromOf(copied, 'webui:sess-1').length === 0 && CF.copiedFromOf(many, 'id-z').length === CF.COPIED_MAX && CF.copiedFromOf(many, 'id-z')[0] === 'id-10' && !CF.copiedFromOf(copied, 'id-b').includes('id-b'),
    'R1: the ids a conversation was COPIED from, newest first — a requested fork\'s FIRST change is the fork (its parent never in the list), a later change of the same session a copy; a codex store\'s fork chain (living conversations further up) never read; none for a webui key; the newest eight; never its own key', { copied: copied.copiedFrom, forked: forked.copiedFrom, many: many.copiedFrom });
  // N1 (主开发 r11278): R1's legs are BEHAVIOURAL at every harness — each REAL stream parser driven with a session through three cases
  // (a resume that copies; a fork the person asked for; a fork then a copy), the list read after it. The pin on the call's text that
  // stood here was green over a wrong value (claude passed «not an implicit fork» for «a fork was asked», and a fork asked from the chat
  // is a resume spawn whose first id differs too)
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const engineAny = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const helpersN1 = () => ({ feedLive() {}, broadcastToSession() {}, broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} });
  const sessionN1 = (backend, id, extra = {}) => ({ mode: 'chat', backend, name: 'n1-' + backend, cwd: DIR, host: null, backendSessionId: id, claudeSessionId: backend === 'claude' ? id : null, buffer: '', createdAt: 1, ...extra });
  const recordN1 = { claude: (nid) => ({ type: 'system', subtype: 'init', session_id: nid, cwd: DIR, model: 'fake', tools: [] }), codex: (nid) => ({ type: 'wrapper_meta', payload: { threadId: nid } }), acp: (nid) => ({ type: 'acp', kind: 'session', sessionId: nid }) };
  const driveN1 = (kind, mod, s, ids) => {
    const id = 'w-n1-' + kind, activeSessions = new Map([[id, s]]);
    if (kind === 'claude') s._normalizer = createMessageManager('claude', id);
    const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} };
    const w = console.warn, l = console.log; console.warn = () => {}; console.log = () => {};
    try {
      const made = kind === 'claude'
        ? mod.create({ activeSessions, engine: engineAny({ _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null }), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(DIR, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } })
        : kind === 'codex' ? mod.create({ engine: engineAny(), deliverRef: { current: null }, permissionRulesRef: { current: null } })
          : mod.create({ engine: engineAny(), noteHarnessModels() {}, deliverRef: { current: null }, permissionRulesRef: { current: null } });
      made.attach(s, id, h, helpersN1());
      for (const nid of ids) h.data(JSON.stringify(recordN1[kind](nid)) + '\n');   // each parser adopts the id inside its data callback (synchronous)
    } finally { console.warn = w; console.log = l; }
    return { own: s.backendSessionId, list: CF.copiedFromOf(s, s.backendSessionId), forkedFrom: (s.forkedFrom || []).slice() };
  };
  const PARSERS = { claude: 'src/server/stdout/claude-stream-json.js', codex: 'src/server/stdout/codex-events.js', acp: 'src/server/stdout/acp-events.js' };
  const casesN1 = (kind, mod) => {
    const resume = kind === 'claude' ? { _resumeSpawn: true } : {};
    const copy = driveN1(kind, mod, sessionN1(kind === 'acp' ? 'opencode' : kind, kind + '-old', { ...resume }), [kind + '-new']);
    const forkS = sessionN1(kind === 'acp' ? 'opencode' : kind, kind + '-par', { ...resume, _forkRequested: true });
    const fork = driveN1(kind, mod, forkS, [kind + '-fork']);
    // a fork then a copy: claude vetoes a second change inside one spawn, so its copy is the NEXT resume spawn of the fork; codex and ACP
    // take both in one session (their flag stays set — the first change is the fork, every later one a copy)
    const then = kind === 'claude' ? driveN1(kind, mod, sessionN1('claude', kind + '-fork', { _resumeSpawn: true }), [kind + '-next']) : driveN1(kind, mod, forkS, [kind + '-next']);
    return { copy, fork, then };
  };
  const n1 = Object.fromEntries(Object.entries(PARSERS).map(([kind, f]) => [kind, casesN1(kind, require(path.join(REPO, f)))]));
  const n1ok = (k) => { const r = n1[k]; return r.copy.own === k + '-new' && JSON.stringify(r.copy.list) === JSON.stringify([k + '-old'])
    && r.fork.own === k + '-fork' && r.fork.list.length === 0 && r.fork.forkedFrom.includes(k + '-par')
    && r.then.own === k + '-next' && JSON.stringify(r.then.list) === JSON.stringify([k + '-fork']) && !r.then.list.includes(k + '-par'); };
  for (const k of Object.keys(PARSERS)) ok(n1ok(k), `N1 / R1 (${k}, the REAL parser driven): a resume that copies lists its old id; a fork the person asked for lists NOTHING (its living parent is never «copied from»); a fork then a copy lists only the fork's own id`, n1[k]);
  // the meta keeps the list (the three parsers' writes, the create's) and the local restore reads it back; the ask states it through copiedFromOf
  const site = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const metas = ['src/server/stdout/claude-stream-json.js', 'src/server/stdout/codex-events.js', 'src/server/stdout/acp-events.js', 'src/ws-create.js'].filter((f) => !/copiedFrom: session\.copiedFrom \|\| null/.test(site(f)));
  ok(metas.length === 0 && /copiedFrom: Array\.isArray\(meta\.copiedFrom\)/.test(site('src/server/boot-restore.js')) && /CF\.copiedFromOf\(f\.session, key\)/.test(site('src/routes/browser.js')),
    'R1: the meta keeps the list (the three parsers and the create write it), the local restore reads it back, the ask states it through copiedFromOf', { metas });
  const MN1 = mutantCopies('peer-link-n1', REPO);
  try {
    const csN1 = site(PARSERS.claude);
    const CSR = MN1.load(PARSERS.claude, anchored(csN1, "noteIdChange(session, session.backendSessionId, { forkRequested: !!session._forkRequested, newId: msg.session_id });", "noteIdChange(session, session.backendSessionId, { forkRequested: !implicitFork, newId: msg.session_id });", 'n1-implicit'), 'n1-implicit');   // stale-pins: kept — the red plants the release's line back
    const rr = driveN1('claude', CSR, sessionN1('claude', 'claude-par', { _resumeSpawn: true, _forkRequested: true }), ['claude-fork']);
    ok(rr.own === 'claude-fork' && JSON.stringify(rr.list) === JSON.stringify(['claude-par']), 'RED (the release\'s claude call: «not an implicit fork» for «a fork was asked»): the fork\'s LIVING PARENT is stated as copied from (the owner\'s list would draw it dead) — the claude leg above would be red', rr);
  } finally { try { fs.rmSync(MN1.dir, { recursive: true, force: true }); } catch { } }
  const M7 = mutantCopies('copied-from', REPO);
  try {
    const src7 = fs.readFileSync(path.join(REPO, 'src/copied-from.js'), 'utf8');
    const CFx = M7.load('src/copied-from.js', anchored(src7, "  const copy = !(forkRequested && !session._forkAdopted);\n", "  const copy = true;\n", 'fork-as-copy'), 'fork-as-copy');
    const fx = { _forkRequested: true }; CFx.noteIdChange(fx, 'parent-1', { forkRequested: true });
    ok(JSON.stringify(CFx.copiedFromOf(fx, 'own-1')) === JSON.stringify(['parent-1']), 'RED (a copy that takes a fork for a copy): the fork\'s PARENT — a living conversation — is stated as «from», and the owner\'s list would mark that living conversation «now asks under a new id» untruly; the leg above would be red');
  } finally { try { fs.rmSync(M7.dir, { recursive: true, force: true }); } catch { } }
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
