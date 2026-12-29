#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// ROW B-3dc8 P2 U2a + U2b (lane bl-tests-chrome, 主开发 r8757 / r8764 / r8782) — THE PAIRED FRONTENDS' STORE, THE OWNER's ROUTES AND THE
// PAIR DOOR, in process:
//   ① the store (src/server/frontends-store.js) over a scratch folder with a stand-in writer: missing ⇒ empty; planted rows read
//      field by field; a revoked row past 30 days dropped; a row of another shape kept aside and written back, never served; a page
//      is told the KEY WORDS and never the public key's bytes. RED: a copy whose page row carries the key
//   ② THE STORE-READ LAW: a store that cannot be read is HELD — the list says so in the hold's own words, every act (a word, a
//      rename, a limit, a revoke, a forget) refused store_unreadable, nothing handed to the writer
//   ③ THE ONE-TIME WORD: shown once by the mint's answer, never on disk, in the mirror or in the list (only its hash, in memory);
//      at most 4 live; none once 32 frontends are pinned
//   ④ rename / limit / revoke / forget: a revoke holds at once (state, a new generation, its request memory dropped, the doors told)
//      and says «not yet saved» when its write has not landed; forget takes a revoked row only; a limit is a whole number 1-600
//   ⑤ U3's hook: admit counts a pinned frontend's requests against its limit and notes lastSeen to the minute (not durable)
//   ⑥ THE ROUTES (src/routes/frontends.js): the person's own page only, the list read included — a bearer, a header-less call and a
//      page of another site refused owner_only; the switch frontends.pairing off (its default) refuses the word frontends_off; the
//      address told is the instance's own record, never a Host. RED: the verdict line out of a copy — the token caller lists
//   ⑦ the Settings row (off by default, its door «Paired frontends…» through the app's opener) and the census rows the store joins
//   ⑧ U2b — THE PRESS (主开发 r8782 (1)): every act refused `no_press` without a press minted at its own door; RED: a copy of the store
//      whose press check is gone acts without one
//   ⑨ U2b — THE PAIRING REQUESTS: a live word spent by a proven key files ONE request (memory only) and ONE For-you pointer; the same
//      key again is the same request; an unknown or spent word is `pairing_closed`; the card's read names no key bytes; the pin (a
//      press, a limit; it reads the For-you list and its items — r8798) makes a row with the hub's own id and retracts the pointer, the request then answers
//      «pinned» with that id; a refusal answers «gone»; an ended request retracts its pointer; a start retracts what an earlier run
//      left; neither the word nor its hash reaches the disk, the item or the journal
//   ⑩ THE PAIR DOOR (src/routes/frontend-door.js) over real HTTP: its line in src/door.js (POST and OPTIONS, the path exactly) and
//      the global parser's skip (server.js OWN_BODY_RE)
//   ⑪ THE ORDER: every refusal before a byte is read (the door's own `bodyReads` stays 0 for a 300 KB body): a request line with a
//      query, no header, a shut door, a held store, a clock off (the hub's time in the answer), a Content-Encoding, a declared length
//      over 2 KB; an undeclared 300 KB body is read to 2 KB and no further; the stranger gate answers 429 after 30 refusals
//   ⑫ THE SIGNATURE: a frontend's own Ed25519 key signs the seven lines — pending with its key words; a wrong key, an altered body or a
//      replayed nonce refused; RED: a copy that notes the nonce before the verify lets a forged request burn the real one
//   ⑬ ITS STATE: the status read answers pending, then pinned with the hub's own id after the card's press, gone after a refusal
//   ⑭ CORS on this door only: the preflight from memory (POST, X-VibeSpace-Frontend and Content-Type, Vary: Origin, never credentials),
//      the asking origin echoed, «null» never echoed and refused for a pairing; no Origin = not a web page
//   ⑮ THE DOOR's FILE: never the cookie, none of the person's verdicts, its request handed to no shared function; the app's bundle
//      holds no call of the card's pin or refuse routes
//   ⑰ 主开发 r8944 (U2b's required follow): the pointer's row declares plain words (RED: the switch cut); a revoke holds at once
//      in the status read; «pinned» only once on disk (a row not landed is «saving», its frontend hears pending); a new request of a
//      key replaces its decided one; the switch off ends a pending request; after its keep, the row answers
//   ⑱ r8944 (2): a flood of signed asks from throwaway keys fills no memory and is charged to the stranger gate, and a real frontend
//      still pairs and reads (RED: the store's knowledge cut — the flood fills the key table and the real frontend is refused); the
//      key's own rate: its 61st ask in a minute is frontend_limit (RED: the rate cut)
//   ⑲ U3 (主开发 r8980) — THE VERB DOOR over real HTTP: an unknown id, a revoked one (its own origin echoed for that answer), a wrong
//      key, a clock off, a length over 4 KB, a replay, the frontend's OWN limit (and none set), an unknown verb, a verb not granted,
//      an unknown argument — each refused by name; its own origin echoed, never another
//   ⑳ THE ANSWERS: hello (the table, its own id, limit, scopes); foryou.list (open items, 50 a page, a plain ask whole with its shown,
//      every other item as its door: title, kind, card address — a vault card only «on the hub»); foryou.read; a MARK ⇒ unchanged.
//      NEVER the vault's lock state or its block (RED: a copy whose view spreads the card page's own read carries the vault block)
//   ㉑ A REVOKE MID-REQUEST: no body (RED: the re-read cut answers the revoked frontend)
//   ㉒ THE PREFLIGHT (r8980 (2)): an origin a pinned frontend stated gets the allow lines; any other none, and is CHARGED
//   ㉓ no verb name means two things across this table and the automation keys'
//   ⑯ 主开发 r8901: the address told is the instance's ONE resolver's (never the raw setting); the switch turned off drops every
//      unspent word at the store's next touch; a revoked row past 30 days leaves at the list's read and the row of another shape is
//      written back beside the rest; the dialog draws through no markup sink
// Run: node scripts/test-frontends-store.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = scratchDir('frontends-store');
const FS = require(path.join(REPO, 'src/server/frontends-store.js'));
const FR = require(path.join(REPO, 'src/routes/frontends.js'));
const WO = require(path.join(REPO, 'src/write-origin.js'));
const FK = require(path.join(REPO, 'src/frontend-key.js'));
/** a press as the owner's route mints it (the page verdict of a same-origin page), for THIS chain — minted right before each act */
const press = () => WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = (x) => JSON.stringify(x);
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
function fakeWriter({ landed = true } = {}) { const calls = []; return { calls, dirty: (file, o) => { calls.push({ file, name: o.name, produce: o.produce, mode: o.mode }); }, durable: () => Promise.resolve(landed) }; }
function fakeWss() { const msgs = []; return { msgs, clients: new Set([{ readyState: 1, send: (m) => msgs.push(String(m)) }]) }; }
const quiet = { warn: () => { } };
const T0 = 1796300000000;
const PUB1 = '11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo', WORDS1 = 'PCMK-G7N7-JP60';   // the published vectors' first key (RFC 8032 test 1)
const PUB2 = 'ebVWLo_mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ';
const PUB3 = FK.b64uOf(new Uint8Array(crypto.generateKeyPairSync('ed25519').publicKey.export({ format: 'der', type: 'spki' }).subarray(12)));
/** a stand-in For-you store: what the pairing pointer is filed with, and its retractions */
function fakeTodos({ held = false } = {}) {
  const items = []; let seq = 0;
  return { items, isHeldUnread: () => held, whenRead: () => { },
    add: (key, o) => { const it = { id: 'ut-' + String(++seq).padStart(4, '0'), sessionKey: key, status: 'open', ...o }; items.push(it); return it; },
    forSession: (keys) => items.filter((i) => keys.includes(i.sessionKey)),
    setStatus: (id, status, by) => { const it = items.find((i) => i.id === id); if (it) { it.status = status; it.resolvedBy = by; } } };
}
const pinned = (id, pub, extra = {}) => ({ id, pub, state: 'pinned', name: 'Notes', origin: 'https://notes.example', pinnedAt: T0 - 3600000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 60, lastSeen: null, ...extra });
const plant = (dir, rows) => fs.writeFileSync(path.join(dir, 'frontends.json'), J({ v: 1, frontends: rows }));

console.log('— ① the store: rows read field by field; the page told the key words, never the key');
{
  const D = dirOf('s1');
  plant(D, [pinned('fe-0123456789ab', PUB1), pinned('fe-ba9876543210', PUB2, { state: 'revoked', revokedAt: T0 - 31 * 24 * 3600000, gen: 1 }), pinned('fe-111111111111', PUB2, { state: 'revoked', revokedAt: T0 - 3600000, gen: 2, name: 'Old‮ app' }), { id: 'fe-zzzz', state: 'pinned' }]);
  const W = fakeWriter(), wss = fakeWss();
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => T0, log: quiet });
  const l = st.list();
  const row = l.frontends.find((r) => r.id === 'fe-0123456789ab'), old = l.frontends.find((r) => r.id === 'fe-111111111111');
  ok(l.frontends.length === 2 && !!row && row.keyWords === WORDS1 && !('pub' in row) && !J(l).includes(PUB1) && row.state === 'pinned' && row.requests && row.requests.limit === 60 && row.requests.count === 0
    && !!old && old.state === 'revoked' && old.name === 'Old app' && l.unreadable === 1 && l.pinned === 1 && l.max === 32,
    '① planted rows read field by field: a pinned row with its key words (never the key\'s bytes), a revoked one kept within 30 days (its name cleaned), one past 30 days dropped, one of another shape kept aside and counted', l);
  const fresh = FS.create({ dataDir: dirOf('s0'), wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet });
  ok(J(fresh.list().frontends) === '[]' && fresh.health().readable === true, '① no file: an empty list, readable');
  const M = mutantCopies('frontends-store', REPO);
  const leaky = M.load('src/server/frontends-store.js', anchored(read('src/server/frontends-store.js'), '      id: row.id, name: row.name, origin: row.origin, keyWords: FK.keyWordsOf(row.pub, cryptoImpl), state: row.state,', '      id: row.id, pub: row.pub, name: row.name, origin: row.origin, keyWords: FK.keyWordsOf(row.pub, cryptoImpl), state: row.state,', 'the page row carries the key'), 'leaky');
  const sl = leaky.create({ dataDir: D, wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet });
  ok(J(sl.list()).includes(PUB1), '① RED: a copy whose page row carries the public key — the leg above can fail');
}

console.log('— ② the store-read law: held');
{
  const D = dirOf('s2'); fs.mkdirSync(path.join(D, 'frontends.json'));
  const W = fakeWriter();
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: W, now: () => T0, log: quiet });
  const acts = [st.mintWord({ pressed: press() }), await st.setName('fe-0123456789ab', 'x', { pressed: press() }), await st.setLimit('fe-0123456789ab', 5, { pressed: press() }), await st.revoke('fe-0123456789ab', { pressed: press() }), await st.forget('fe-0123456789ab', { pressed: press() })];
  ok(st.health().readable === false && typeof st.list().unread === 'string' && acts.every((a) => !a.ok && a.code === 'store_unreadable') && W.calls.length === 0,
    '② a store that cannot be read is HELD: the list says so in the hold\'s own words; a word, a rename, a limit, a revoke and a forget each refused store_unreadable; nothing handed to the writer', acts.map((a) => a.code));
}

console.log('— ③ the one-time word');
{
  const D = dirOf('s3'); const W = fakeWriter(), wss = fakeWss();
  let now = T0;
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => now, log: quiet });
  const a = st.mintWord({ pressed: press() });
  const seen = J(st.list()) + wss.msgs.join('') + W.calls.map((c) => c.produce()).join('');
  const more = [st.mintWord({ pressed: press() }), st.mintWord({ pressed: press() }), st.mintWord({ pressed: press() }), st.mintWord({ pressed: press() })];
  now = T0 + 10 * 60000 + 1;
  const after = st.mintWord({ pressed: press() });
  ok(a.ok && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(a.word) && a.endsAt === T0 + 600000 && !seen.includes(a.word) && !seen.includes(a.word.replace('-', '')) && W.calls.length === 0
    && more.slice(0, 3).every((m) => m.ok) && !more[3].ok && more[3].code === 'too_many_words' && after.ok && st.liveWords() === 1,
    '③ the word is shown once by the mint\'s answer (ten minutes) — never on disk, in the mirror or in the list, nothing written for it; at most 4 live, a fifth refused by name; ended words free their places', { word: a.word, fifth: more[3].code });
  const D2 = dirOf('s3b'); plant(D2, Array.from({ length: 32 }, (_, i) => pinned('fe-' + String(i).padStart(12, '0'), PUB1)));
  const full = FS.create({ dataDir: D2, wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet }).mintWord({ pressed: press() });
  ok(!full.ok && full.code === 'too_many', '③ no word once 32 frontends are pinned', full);
}

console.log('— ④ rename, limit, revoke, forget');
{
  const D = dirOf('s4'); plant(D, [pinned('fe-0123456789ab', PUB1)]);
  const W = fakeWriter(), wss = fakeWss(), told = [];
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => T0, log: quiet });
  st.onRevoke.push((id, gen) => told.push([id, gen]));
  const rn = await st.setName('fe-0123456789ab', '  Phone\u0007  app ', { pressed: press() }), rb = await st.setName('fe-0123456789ab', ' \u200b ', { pressed: press() }), ln = await st.setLimit('fe-0123456789ab', 120, { pressed: press() }), lb = await st.setLimit('fe-0123456789ab', 0, { pressed: press() }), lb2 = await st.setLimit('fe-0123456789ab', 1.5, { pressed: press() });
  st.admit('fe-0123456789ab', T0); st.admit('fe-0123456789ab', T0 + 1000);
  const fp = await st.forget('fe-0123456789ab', { pressed: press() });
  const rv = await st.revoke('fe-0123456789ab', { pressed: press() });
  const after = st.get('fe-0123456789ab');
  const fg = await st.forget('fe-0123456789ab', { pressed: press() });
  ok(rn.ok && rn.row.name === 'Phone app' && !rb.ok && rb.code === 'bad_name' && ln.ok && ln.row.limitPerMinute === 120 && !lb.ok && lb.code === 'bad_limit' && !lb2.ok
    && !fp.ok && fp.code === 'not_revoked' && rv.ok && rv.row.state === 'revoked' && after.gen === 1 && after.revokedAt === T0 && J(told) === '[["fe-0123456789ab",1]]' && rv.row.requests === null
    && fg.ok && st.get('fe-0123456789ab') === null && W.calls.every((c) => c.name === 'frontends.write' && c.mode === 0o600),
    '④ a rename (cleaned; nothing visible refused), a limit (a whole number 1-600), a revoke held at once (a new generation, its request memory dropped, the doors told), forget a revoked row only; every write through the store writer (0600)', { rn: rn.row && rn.row.name, told });
  const D2 = dirOf('s4b'); plant(D2, [pinned('fe-0123456789ab', PUB1)]);
  const stN = FS.create({ dataDir: D2, wss: fakeWss(), writer: fakeWriter({ landed: false }), now: () => T0, log: quiet });
  const rvN = await stN.revoke('fe-0123456789ab', { pressed: press() });
  ok(!rvN.ok && rvN.code === 'not_written' && /stopped now, not yet saved/.test(rvN.error) && stN.get('fe-0123456789ab').state === 'revoked', '④ a revoke whose write has not landed holds in memory and SAYS so («stopped now, not yet saved»)', rvN);
}

console.log('— ⑤ U3\'s hook: the request count and lastSeen');
{
  const D = dirOf('s5'); plant(D, [pinned('fe-0123456789ab', PUB1, { limitPerMinute: 2 }), pinned('fe-ba9876543210', PUB2, { limitPerMinute: null })]);
  const W = fakeWriter();
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: W, now: () => T0 + 30000, log: quiet });
  const a1 = st.admit('fe-0123456789ab', T0 + 10000), a2 = st.admit('fe-0123456789ab', T0 + 20000), a3 = st.admit('fe-0123456789ab', T0 + 30000), un = st.admit('fe-ba9876543210', T0), no = st.admit('fe-000000000000', T0);
  const row = st.list().frontends.find((r) => r.id === 'fe-0123456789ab');
  ok(a1.ok && a2.ok && !a3.ok && a3.why === 'frontend_limit' && a3.freesAt === T0 + 70000 && !un.ok && un.why === 'limit_unset' && !no.ok && no.why === 'unknown'
    && row.lastSeen === Math.floor((T0 + 30000) / 60000) * 60000 && row.requests.count === 2 && row.requests.freesAt === T0 + 70000,
    '⑤ admit: a pinned frontend\'s requests counted against its limit (refused at it, with when it frees); no limit set ⇒ refused by name; an unknown id refused; lastSeen to the minute', { a3, row });
}

console.log('— ⑥ the routes: the person\'s own page only');
function harness(store, { on = true, address = '' } = {}) {
  const handlers = {};
  const app = { get: (p, h) => { handlers['GET ' + p] = h; }, post: (p, h) => { handlers['POST ' + p] = h; } };
  FR.register(app, { store, serverSetting: (k) => (k === 'frontends.pairing' ? on : k === 'agentd.publicUrl' ? 'http://old.lan.example:3456' : undefined), publicUrl: () => address });   // the raw setting says another address: only the resolver's is told
  const call = async (key, headers, body = {}, params = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await handlers[key]({ headers, body, params, socket: {} }, res); return res; };
  return { call, handlers };
}
const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' };
const BEARER = { ...PAGE, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') };
const OTHER = { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example', host: 'hub.example.test' };
{
  const D = dirOf('r1'); plant(D, [pinned('fe-0123456789ab', PUB1)]);
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet });
  const H = harness(st, { address: 'https://hub.example.net/' });
  const g = await H.call('GET /api/frontends', PAGE), gB = await H.call('GET /api/frontends', BEARER), gN = await H.call('GET /api/frontends', {}), gO = await H.call('GET /api/frontends', OTHER);
  const w = await H.call('POST /api/frontends/word', PAGE), wB = await H.call('POST /api/frontends/word', BEARER);
  const acts = await Promise.all([['rename', { name: 'x' }], ['limit', { perMinute: 5 }], ['revoke', {}], ['forget', {}]].map(([v, b]) => H.call(`POST /api/frontends/:id/${v}`, BEARER, b, { id: 'fe-0123456789ab' })));
  const Hoff = harness(st, { on: false });
  const wO = await Hoff.call('POST /api/frontends/word', PAGE), gOff = await Hoff.call('GET /api/frontends', PAGE);
  ok(g.statusCode === 200 && g.body.on === true && g.body.frontends.length === 1 && [gB, gN, gO, wB, ...acts].every((r) => r.statusCode === 403 && r.body.code === 'owner_only'),
    '⑥ the person\'s own page lists; a bearer, a header-less call and a page of another site are refused owner_only — on the list read and on every act', [gB, gN, gO].map((r) => r.statusCode));
  // row B-fa62: over plain http the page's GET is the header-less call (gN); its POST carries an Origin
  const HTTP = { host: 'hub.example.test', origin: 'http://hub.example.test' }, gP = await H.call('POST /api/frontends/read', HTTP), out = await Promise.all([H.call('POST /api/frontends/read', { ...HTTP, authorization: BEARER.authorization }), H.call('POST /api/frontends/read', {}), H.call('POST /api/frontends/read', OTHER), H.call('POST /api/frontends/requests/:id/read', {}, {}, { id: 'fr-000000000000' })]), gone = await H.call('POST /api/frontends/requests/:id/read', HTTP, {}, { id: 'fr-000000000000' });
  ok(gP.statusCode === 200 && J(gP.body) === J(g.body) && out.every((r) => r.statusCode === 403 && r.body.code === 'owner_only') && gone.statusCode === 404 && gone.body.code === 'request_ended', '⑥ the page over plain http reads the same list, and a pairing request, by POST; the same three callers are refused there', [gP.statusCode, out.map((r) => r.statusCode), gone.statusCode]);
  ok(w.statusCode === 200 && w.body.ok && w.body.address === 'https://hub.example.net' && wO.statusCode === 409 && wO.body.code === 'frontends_off' && gOff.body.on === false,
    '⑥ the word: the instance\'s ONE resolver\'s address told beside it (the raw setting says another; never a Host — r8901 (2)); the switch off (its default) refuses it frontends_off and the list says off', { address: w.body.address, off: wO.body.code });
  const M = mutantCopies('frontends-routes', REPO);
  const mut = M.load('src/routes/frontends.js', anchored(read('src/routes/frontends.js'), '    const why = WO.ownerPageWhy(req);\n', '    const why = null;\n', 'the verdict line out'), 'ownerless');
  const handlers = {};
  mut.register({ get: (p, h) => { handlers['GET ' + p] = h; }, post: (p, h) => { handlers['POST ' + p] = h; } }, { store: st, serverSetting: () => true });
  const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json() { return this; } };
  await handlers['GET /api/frontends']({ headers: BEARER, socket: {} }, res);
  ok(res.statusCode === 200, '⑥ RED: with the verdict line out of a copy of the routes, the token caller lists the frontends (the leg above can fail)', res.statusCode);
}

console.log('— ⑧ U2b: the press (主开发 r8782 (1))');
{
  const D = dirOf('s8'); plant(D, [pinned('fe-0123456789ab', PUB1)]);
  const W = fakeWriter();
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: W, now: () => T0, log: quiet });
  const forged = Object.freeze({ at: T0, route: 'POST /api/frontends/word', reqId: 1, toJSON: () => undefined });
  const none = [st.mintWord(), st.mintWord({ pressed: forged }), st.mintWord({ pressed: true }), await st.setName('fe-0123456789ab', 'x'), await st.setLimit('fe-0123456789ab', 5), await st.revoke('fe-0123456789ab'), await st.forget('fe-0123456789ab'), await st.pin('fr-000000000000', { perMinute: 60 }), st.refuse('fr-000000000000')];
  ok(none.every((a) => !a.ok && a.code === 'no_press') && W.calls.length === 0 && st.get('fe-0123456789ab').state === 'pinned' && st.get('fe-0123456789ab').name === 'Notes' && st.liveWords() === 0,
    '⑧ every act — a word, a rename, a limit, a revoke, a forget, a pin, a refusal — refused no_press without a press minted at its door (none, a forged object, a literal true): nothing moved, nothing written', none.map((a) => a.code));
  const M = mutantCopies('frontends-store-press', REPO);
  const loose = M.load('src/server/frontends-store.js', anchored(read('src/server/frontends-store.js'), 'const noPress = (pressed) => (WO.isPress(pressed) ? null :', 'const noPress = (pressed) => (true ? null :', 'the press check gone'), 'pressless');
  const sl = loose.create({ dataDir: dirOf('s8b'), wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet });
  ok(sl.mintWord().ok === true, '⑧ RED: a copy of the store whose press check is gone mints a word with no press (the leg above can fail)');
}

console.log('— ⑨ U2b: the pairing requests, their pointer, the pin and the refusal');
{
  const D = dirOf('s9'); const W = fakeWriter(), wss = fakeWss(), T = fakeTodos(), logs = [];
  let now = T0;
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => now, log: { warn: (l) => logs.push(String(l)) }, getUserTodos: () => T });
  const closed = st.doorOpen();
  const w1 = st.mintWord({ pressed: press() }), w2 = st.mintWord({ pressed: press() });
  const open = st.doorOpen();
  const f1 = st.fileRequest({ word: w1.word.toLowerCase().replace('-', ' '), pub: PUB1, name: 'Notes\u0007 app', origin: 'https://notes.example' });
  const again = st.fileRequest({ word: 'ZZZZZ-ZZZZZ', pub: PUB1, name: 'x' });
  const spent = st.fileRequest({ word: w1.word, pub: PUB2, name: 'Phone' });
  const unknown = st.fileRequest({ word: '00000-00000', pub: PUB2 });
  const L = st.list(), q = L.pairing[0];
  const view = st.requestView(q.id);
  const item = T.items[0];
  ok(!closed && open && f1.ok && f1.state === 'pending' && f1.keyWords === WORDS1 && again.ok && again.state === 'pending' && !spent.ok && spent.code === 'pairing_closed' && !unknown.ok && unknown.code === 'pairing_closed'
    && L.pairing.length === 1 && /^fr-[0-9a-f]{12}$/.test(q.id) && q.name === 'Notes app' && q.origin === 'https://notes.example' && !J(L).includes(PUB1)
    && view.keyWords === WORDS1 && view.state === 'pending' && !J(view).includes(PUB1) && !('scopes' in view) && view.limitProposed === 60
    && T.items.length === 1 && item.action.type === 'frontend-pair' && item.action.requestId === q.id && item.sessionKey === 'frontends' && item.i18n.text.params.name === 'Notes app',
    '⑨ the door SHUT with no live word, open with one; a live word (any case, a space for its dash) spent by a proven key files ONE request and ONE For-you pointer; the same key again is that request; a spent or unknown word is pairing_closed; the list and the card read name it by its key words, never the key', { pairing: L.pairing, items: T.items.length });
  const hidden = [w1.word, w1.word.replace('-', ''), FK.wordHashOf(w1.word, crypto), w2.word];
  const surfaces = J(st.list()) + wss.msgs.join('') + W.calls.map((c) => c.produce()).join('') + J(T.items) + logs.join('');
  ok(hidden.every((h) => !surfaces.includes(h)), '⑨ neither a word nor its hash reaches the disk, the mirror, the list, the For-you item or the journal');
  const pinR = await st.pin(q.id, { perMinute: 30, by: '0123456789ab', pressed: press() });
  const s1 = st.statusOf(PUB1), again2 = await st.pin(q.id, { perMinute: 30, pressed: press() });
  const row = st.get(pinR.row && pinR.row.id);
  ok(pinR.ok && /^fe-[0-9a-f]{12}$/.test(pinR.row.id) && !!row && row.pub === PUB1 && row.limitPerMinute === 30 && J(row.scopes) === '["foryou.list","foryou.read"]' && row.pinnedBy === '0123456789ab' && row.name === 'Notes app'
    && s1.state === 'pinned' && s1.id === row.id && !again2.ok && again2.code === 'request_ended' && item.status === 'done' && st.list().pairing.length === 0 && W.calls.length === 1,
    '⑨ «Pin this key»: a row with the HUB\'s own id, the limit the press set, who pinned, written — it reads the For-you list and its items (no tick: r8798); the pointer retracted; the frontend\'s status read answers pinned with that id; a second press finds the request ended', { row, s1 });
  const w3 = st.mintWord({ pressed: press() });
  const f3 = st.fileRequest({ word: w3.word, pub: PUB2, name: '' });
  const q3 = st.list().pairing[0];
  const rf = st.refuse(q3.id, { pressed: press() });
  ok(f3.ok && q3.name === null && rf.ok && st.statusOf(PUB2).state === 'gone' && T.items[1].status === 'done' && W.calls.length === 1,
    '⑨ «Refuse»: the request answers gone, its pointer retracted, nothing written', rf);
  const w4 = st.mintWord({ pressed: press() });
  st.fileRequest({ word: w4.word, pub: PUB3, name: 'Tablet' });
  const q4 = st.list().pairing[0];
  now = T0 + 10 * 60000 + 1;   // every word above was made at T0: their ten minutes have ended
  const ended = st.list(), pinLate = await st.pin(q4.id, { perMinute: 60, pressed: press() });
  ok(ended.pairing.length === 0 && T.items[2].status === 'done' && !pinLate.ok && pinLate.code === 'request_ended' && st.statusOf(PUB3).state === 'gone' && !st.doorOpen(),
    '⑨ a request ends with its word\'s ten minutes by the hub\'s clock: its pointer retracted, a press then finds it ended, its frontend hears gone, the door shut again', { pin: pinLate.code });
  const T2 = fakeTodos(); T2.items.push({ id: 'ut-old', sessionKey: 'frontends', status: 'open', action: { type: 'frontend-pair', requestId: 'fr-0123456789ab' } });
  FS.create({ dataDir: dirOf('s9b'), wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet, getUserTodos: () => T2 });
  await new Promise((r) => setImmediate(r));
  ok(T2.items[0].status === 'done', '⑨ a start retracts every pointer an earlier run left (no request survives a start)', T2.items[0]);
}

{
  const D = dirOf('r2'); const T = fakeTodos();
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet, getUserTodos: () => T });
  const H = harness(st);
  const w = await H.call('POST /api/frontends/word', PAGE);
  st.fileRequest({ word: w.body.word, pub: PUB1, name: 'Notes' });
  const id = st.list().pairing[0].id;
  const rd = await H.call('GET /api/frontends/requests/:id', PAGE, {}, { id }), rdB = await H.call('GET /api/frontends/requests/:id', BEARER, {}, { id }), gone = await H.call('GET /api/frontends/requests/:id', PAGE, {}, { id: 'fr-000000000000' });
  const pB = await H.call('POST /api/frontends/requests/:id/pin', BEARER, { perMinute: 60 }, { id }), pO = await H.call('POST /api/frontends/requests/:id/pin', OTHER, { perMinute: 60 }, { id }), rB = await H.call('POST /api/frontends/requests/:id/refuse', BEARER, {}, { id });
  const pin = await H.call('POST /api/frontends/requests/:id/pin', PAGE, { perMinute: 60 }, { id });
  ok(w.body.ok && rd.statusCode === 200 && rd.body.request.keyWords === WORDS1 && !J(rd.body).includes(PUB1) && rdB.statusCode === 403 && gone.statusCode === 404 && gone.body.code === 'request_ended'
    && [pB, pO, rB].every((r) => r.statusCode === 403 && r.body.code === 'owner_only') && pin.statusCode === 200 && pin.body.ok && st.statusOf(PUB1).state === 'pinned',
    '⑥ the card page\'s three routes: the read names the key words (never the key) to the person\'s page; a bearer and a page of another site refused owner_only on the read, the pin and the refusal; the page\'s own press pins', { pin: pin.body.ok });
  const M = mutantCopies('frontends-routes-press', REPO);
  const mut = M.load('src/routes/frontends.js', anchored(read('src/routes/frontends.js'), '    const pressed = WO.pressOf(req);\n', '    const pressed = null;\n', 'the press not minted'), 'pressless');
  const hs = {};
  mut.register({ get: (p, h) => { hs['GET ' + p] = h; }, post: (p, h) => { hs['POST ' + p] = h; } }, { store: st, serverSetting: () => true });
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  await hs['POST /api/frontends/word']({ headers: PAGE, body: {}, params: {}, socket: {} }, res);
  ok(res.statusCode === 403 && res.body.code === 'no_press', '⑥ RED: a copy of the routes that mints no press — the store refuses its word no_press (the route\'s own mint is what lets an act through)', res.body);
}

console.log('— ⑩ the pair door: its line and the parser\'s skip');
const FD = require(path.join(REPO, 'src/routes/frontend-door.js'));
const DC = require(path.join(REPO, 'src/door.js'));
{
  const cls = (method, p) => DC.doorClassOf({ method, path: p, headers: { origin: 'https://notes.example', 'sec-fetch-site': 'cross-site' } }).kind;
  const own = (read('server.js').match(/OWN_BODY_RE = (\/.+\/);/) || [])[1] || '/^$/';
  const OWN = new Function(`return ${own};`)();
  ok(cls('POST', '/api/frontend/pair') === 'door' && cls('OPTIONS', '/api/frontend/pair') === 'door' && cls('GET', '/api/frontend/pair') !== 'door' && cls('POST', '/api/frontend/pair/') === 'refused' && cls('POST', '/api/frontend/pairx') === 'refused' && cls('POST', '/api/frontends/word') === 'refused'
    && OWN.test('/api/frontend/pair') && !OWN.test('/api/frontends/word') && !OWN.test('/api/frontend/pair/x')
    // r9143 (d): the verb door's skip is ITS OWN pattern (src/door.js), never the prefix
    && OWN.test('/api/frontend/v1/hello') && OWN.test('/api/frontend/v1/foryou.list') && !OWN.test('/api/frontend/v1/') && !OWN.test('/api/frontend/v1/foryou/list') && !OWN.test('/api/frontend/v1/hello/x') && !OWN.test('/api/frontend/v1/Hello'),
    '⑩ the door line: POST and OPTIONS on /api/frontend/pair exactly (another method, a trailing slash, a longer name and the owner\'s routes stay the same-origin rule\'s); the global parser skips that path alone — and the verb door\'s by its own pattern, never the prefix (r9143 (d))');
}
/** a frontend of its own: an Ed25519 key, its raw public half, and a signer of the pair road's seven lines */
function frontendKey() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pub = FK.b64uOf(new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(12)));
  const sign = (body, { time = Math.floor(Date.now() / 1000), nonce = FK.b64uOf(new Uint8Array(crypto.randomBytes(16))), key = privateKey } = {}) => {
    const raw = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const text = FK.signedText({ label: 'pair', id: null, verb: 'pair', time, nonce, bodyHash: FK.bodyHashOf(new Uint8Array(raw), crypto) });
    return { raw, header: `v1.-.${time}.${nonce}.${FK.b64uOf(new Uint8Array(crypto.sign(null, Buffer.from(text, 'utf8'), key)))}`, nonce };
  };
  return { pub, sign, privateKey };
}
/** a door on a real HTTP server over a scratch store → { store, door, ask, close } */
async function doorServer(name, { held = false, mod = FD, hops = 0, rows = null, todos = null, now = null /* r9240: the door's clock, a leg's own */ } = {}) {
  const D = dirOf(name); if (held) fs.mkdirSync(path.join(D, 'frontends.json')); else if (rows) plant(D, rows);
  const T = fakeTodos();
  const store = FS.create({ dataDir: D, wss: fakeWss(), writer: fakeWriter(), log: quiet, getUserTodos: () => T });
  const express = require(path.join(REPO, 'node_modules/express'));
  const app = express();
  const door = mod.register(app, { ...(now ? { now } : {}), store, serverSetting: (k) => (k === 'webhook.trustProxyHops' ? hops : undefined), getUserTodos: () => todos, publicUrl: () => 'https://hub.example.net', version: '9.9.9' });
  const srv = await new Promise((r) => { const x = app.listen(0, '127.0.0.1', () => r(x)); });
  const ask = (pth, { method = 'POST', headers = {}, body = null, chunked = false } = {}) => new Promise((resolve) => {
    const h = { ...headers }; if (body != null && !chunked && h['content-length'] === undefined) h['content-length'] = String(Buffer.byteLength(body));
    const rq = http.request({ host: '127.0.0.1', port: srv.address().port, path: pth, method, headers: h }, (r) => { const cs = []; r.on('data', (c) => cs.push(c)); r.on('end', () => { let j = null; try { j = JSON.parse(Buffer.concat(cs).toString()); } catch { } resolve({ status: r.statusCode, h: r.headers, j }); }); });
    rq.on('error', () => resolve({ status: 0, h: {}, j: null }));
    if (body != null) { if (chunked) { for (let i = 0; i < body.length; i += 16384) rq.write(body.slice(i, i + 16384)); } else rq.write(body); }
    rq.end();
  });
  return { store, door, T, ask, close: () => new Promise((r) => srv.close(r)) };
}
const BIG = 'x'.repeat(300 * 1024);
const JSONH = { 'content-type': 'application/json' };

console.log('— ⑪ the order: every refusal before a byte is read');
{
  const F = frontendKey();
  const S = await doorServer('d1');
  const good = F.sign({ op: 'status', pub: F.pub });
  const shut = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': good.header }, body: BIG });
  const query = await S.ask('/api/frontend/pair?x=1', { headers: { ...JSONH, 'x-vibespace-frontend': good.header }, body: BIG });
  const noHeader = await S.ask('/api/frontend/pair', { headers: JSONH, body: BIG });
  const auth = await S.ask('/api/frontend/pair', { headers: { ...JSONH, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') }, body: BIG });
  const readsShut = S.door.stats().bodyReads;
  S.store.mintWord({ pressed: press() });
  const clock = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': F.sign({ op: 'status', pub: F.pub }, { time: Math.floor(Date.now() / 1000) - 120 }).header }, body: BIG });
  const enc = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'content-encoding': 'gzip', 'x-vibespace-frontend': F.sign({ op: 'status', pub: F.pub }).header }, body: BIG });
  const long = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': F.sign({ op: 'status', pub: F.pub }).header }, body: BIG });
  const reads0 = S.door.stats().bodyReads;
  const chunked = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': F.sign({ op: 'status', pub: F.pub }).header }, body: BIG, chunked: true });
  const reads1 = S.door.stats().bodyReads;
  ok(shut.status === 403 && shut.j.code === 'pairing_closed' && query.status === 400 && query.j.code === 'request_line' && query.j.why === 'query' && noHeader.status === 401 && noHeader.j.code === 'bad_header' && auth.status === 401 && auth.j.code === 'bad_header'
    && clock.status === 401 && clock.j.code === 'clock' && Math.abs(clock.j.hubTime - Date.now() / 1000) < 5 && enc.status === 415 && enc.j.code === 'encoding' && long.status === 413 && long.j.code === 'too_large'
    && readsShut === 0 && reads0 === 0 && chunked.status === 413 && reads1 === 1,
    '⑪ each refusal before a byte of a 300 KB body is read (bodyReads 0): a shut door, a query, no header (an Authorization is no credential here), a clock off (the hub\'s time said), a Content-Encoding, a declared length over 2 KB; an undeclared body is read to 2 KB and refused there', { shut: shut.j, query: query.j, clock: clock.j, reads: [readsShut, reads0, reads1] });
  await S.close();
  const H = await doorServer('d1h', { held: true });
  const held = await H.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': good.header }, body: BIG });
  ok(held.status === 503 && held.j.code === 'try_again' && held.h['retry-after'] === '300' && H.door.stats().bodyReads === 0, '⑪ a store that cannot be read: ONE «try again later» (503, Retry-After), never unknown — nothing read', held.j);
  await H.close();
  const G = await doorServer('d1g');
  let last = null; for (let i = 0; i < 31; i++) last = await G.ask('/api/frontend/pair', { headers: JSONH, body: '{}' });
  ok(last.status === 429 && last.j.code === 'rate' && G.door.stats().bodyReads === 0, '⑪ the stranger gate: past 30 refusals a minute from one address, 429 before anything else', last.j);
  await G.close();
}

console.log('— ⑫ the signature, the nonce, the body');
{
  const F = frontendKey(), X = frontendKey();
  const S = await doorServer('d2');
  const w = S.store.mintWord({ pressed: press() });
  const body = { op: 'pair', word: w.word, pub: F.pub, name: 'Notes' };
  const forged = X.sign(body);   // another key signs a body naming F's key
  const bad = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': forged.header }, body: forged.raw });
  const real = F.sign(body);
  const altered = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': real.header }, body: Buffer.from(JSON.stringify({ ...body, name: 'Notez' })) });
  const okR = await S.ask('/api/frontend/pair', { headers: { ...JSONH, origin: 'https://notes.example', 'x-vibespace-frontend': real.header }, body: real.raw });
  const replay = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': real.header }, body: real.raw });
  const odd = F.sign({ op: 'pair', word: w.word, pub: F.pub, name: 'Notes', extra: 1 });
  const oddR = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': odd.header }, body: odd.raw });
  const q = S.store.list().pairing;
  ok(bad.status === 401 && bad.j.code === 'bad_signature' && altered.status === 401 && altered.j.code === 'bad_signature' && okR.status === 200 && okR.j.v === 1 && okR.j.state === 'pending' && okR.j.keyWords === FK.keyWordsOf(F.pub, crypto)
    && replay.status === 401 && replay.j.code === 'replayed' && oddR.status === 400 && oddR.j.code === 'bad_body' && q.length === 1 && q[0].name === 'Notes' && q[0].origin === 'https://notes.example' && S.T.items.length === 1,
    '⑫ the frontend\'s own key signs the seven lines: pending, with its key words, its request and ONE pointer filed (the origin as its browser stated it); another key, an altered body, a replayed nonce and an unknown field refused by name', { bad: bad.j, ok: okR.j, replay: replay.j, odd: oddR.j });
  await S.close();
  // RED: a copy that notes the nonce BEFORE the verify — a forged request carrying the real one's nonce burns it
  const M = mutantCopies('frontend-door-nonce', REPO);
  const src = read('src/routes/frontend-door.js');
  const early = M.load('src/routes/frontend-door.js', anchored(anchored(src, "    const nc = nonces.commit(h.nonce, h.time, Math.floor(t / 1000));                                          // after the verify and the rate\n", '', 'the commit moved'),
    "    const text = FK.signedText({ label: 'pair', id: null, verb: 'pair', time: h.time, nonce: h.nonce, bodyHash });\n", "    const nc = nonces.commit(h.nonce, h.time, Math.floor(t / 1000));\n    const text = FK.signedText({ label: 'pair', id: null, verb: 'pair', time: h.time, nonce: h.nonce, bodyHash });\n", 'the commit before the verify'), 'nonce-early');
  const R = await doorServer('d2r', { mod: early });
  const w2 = R.store.mintWord({ pressed: press() });
  const real2 = F.sign({ op: 'pair', word: w2.word, pub: F.pub, name: 'Notes' });
  const nonceOf = real2.header.split('.')[3];
  const forged2 = X.sign({ op: 'pair', word: w2.word, pub: F.pub, name: 'Notes' }, { nonce: nonceOf });
  await R.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': forged2.header }, body: forged2.raw });
  const burnt = await R.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': real2.header }, body: real2.raw });
  ok(burnt.status === 401 && burnt.j && burnt.j.code === 'replayed', '⑫ RED: a copy that notes the nonce before the verify lets a forged request burn the real one\'s nonce (the order above can fail)', burnt.j);
  await R.close();
}

console.log('— ⑬ its state: pending, pinned with the hub\'s own id, gone');
{
  const F = frontendKey(), G2 = frontendKey();
  const S = await doorServer('d3');
  const w = S.store.mintWord({ pressed: press() }), w2 = S.store.mintWord({ pressed: press() });
  const pair = (K, word) => { const x = K.sign({ op: 'pair', word, pub: K.pub, name: 'App' }); return S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': x.header }, body: x.raw }); };
  const status = (K) => { const x = K.sign({ op: 'status', pub: K.pub }); return S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': x.header }, body: x.raw }); };
  await pair(F, w.word); await pair(G2, w2.word);
  const s0 = await status(F);
  const [qF, qG] = ['App', 'App'].map((n, i) => S.store.list().pairing[i]);
  const byPub = (pub) => S.store.list().pairing.find((x) => S.store.requestView(x.id).keyWords === FK.keyWordsOf(pub, crypto));
  const idF = byPub(F.pub).id, idG = byPub(G2.pub).id;
  const pinned = await S.store.pin(idF, { perMinute: 60, pressed: press() });
  S.store.refuse(idG, { pressed: press() });
  const s1 = await status(F), s2 = await status(G2);
  ok(!!qF && !!qG && s0.j.state === 'pending' && pinned.ok && s1.j.state === 'pinned' && s1.j.id === pinned.row.id && /^fe-[0-9a-f]{12}$/.test(s1.j.id) && s2.j.state === 'gone' && !('keyWords' in s2.j),
    '⑬ the status read (the frontend\'s own signature): pending, then pinned with the hub\'s own id after the card\'s press, gone after a refusal', { s0: s0.j, s1: s1.j, s2: s2.j });
  await S.close();
}

console.log('— ⑭ CORS on this door only');
{
  const F = frontendKey();
  const S = await doorServer('d4');
  const pre = await S.ask('/api/frontend/pair', { method: 'OPTIONS', headers: { origin: 'https://notes.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization, x-vibespace-attended, x-vibespace-frontend' } });
  const preNull = await S.ask('/api/frontend/pair', { method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'POST' } });
  const w = S.store.mintWord({ pressed: press() });
  const nul = F.sign({ op: 'pair', word: w.word, pub: F.pub, name: 'Sandboxed' });
  const rNull = await S.ask('/api/frontend/pair', { headers: { ...JSONH, origin: 'null', 'x-vibespace-frontend': nul.header }, body: nul.raw });
  const app = F.sign({ op: 'pair', word: w.word, pub: F.pub, name: 'CLI' });
  const rApp = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': app.header }, body: app.raw });
  const allow = String(pre.h['access-control-allow-headers'] || '').toLowerCase().split(',').map((x) => x.trim());
  ok(pre.status === 204 && pre.h['access-control-allow-origin'] === 'https://notes.example' && pre.h['access-control-allow-methods'] === 'POST' && J(allow) === '["x-vibespace-frontend","content-type"]' && /\bOrigin\b/.test(pre.h.vary || '')
    && !('access-control-allow-credentials' in pre.h) && !('access-control-allow-origin' in preNull.h) && rNull.status === 403 && rNull.j.code === 'origin_null' && !('access-control-allow-origin' in rNull.h)
    && rApp.status === 200 && rApp.j.state === 'pending' && S.store.list().pairing[0].origin === null,
    '⑭ the preflight from memory: the asking origin echoed, POST, only X-VibeSpace-Frontend and Content-Type (never Authorization, never the attended mark), Vary: Origin, never credentials; «null» never echoed and refused for a pairing; no Origin = not a web page', { pre: pre.h, null: rNull.j });
  await S.close();
}

console.log('— ⑮ the door\'s file, and the app\'s bundle');
{
  const src = read('src/routes/frontend-door.js');
  const code = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
  const reqCalls = [...code.matchAll(/(\b[\w.]+)\(req\s*[,)]/g)].map((m) => m[1]);   // the request handed on WHOLE
  const LOCAL = ['originOf', 'addrOf', 'echo', 'readRaw', 'door', 'verbDoor'];
  const libs = fs.readdirSync(path.join(REPO, 'src/lib'), { recursive: true }).filter((n) => /\.(m|c)?js$/.test(n)).map((n) => [n, read('src/lib/' + n)]);
  const callers = libs.filter(([, t]) => t.includes('/api/frontends/requests/')).map(([n]) => n);
  ok(!/cookie/i.test(code) && !/\b(pressOf|ownerPageWhy|personVerdict|pageVerdict|crossSiteVerdict)\b/.test(code) && !/authorization/i.test(code) && reqCalls.every((n) => LOCAL.includes(n)) && callers.length === 0,
    '⑮ the door\'s file reads no cookie, calls none of the person\'s verdicts, reads no Authorization, hands its request to its own helpers only; no file of the app\'s bundle calls the card\'s pin or refuse routes (the pin lives on the card page alone)', { reqCalls, callers });
}

console.log('— ⑰ r8944: the follow — plain words, a revoke held at once, pinned once on disk, the switch, the keep');
{
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const MP = mutantCopies('foryou-actions-plain', REPO);
  const loose = MP.load('src/foryou-actions.js', anchored(read('src/foryou-actions.js'), " plainWords: true /* r8944 (1)", ' plainWords: false /* r8944 (1)', 'the plain words off'), 'plainless');
  ok(FA.plainWordsOf('frontend-pair') === true && loose.plainWordsOf('frontend-pair') === false,
    '⑰ (1) the pairing pointer\'s row declares PLAIN words — the frontend\'s own name and stated origin are never a link toward another site on any surface; RED: the switch cut reads false', { now: FA.plainWordsOf('frontend-pair') });
  let on = true, now = T0;
  const T = fakeTodos(), W = fakeWriter();
  const st = FS.create({ dataDir: dirOf('s17'), wss: fakeWss(), writer: W, now: () => now, log: quiet, getUserTodos: () => T, pairingOn: () => on });
  const w1 = st.mintWord({ pressed: press() });
  st.fileRequest({ word: w1.word, pub: PUB1, name: 'Notes' });
  const q1 = st.list().pairing[0];
  const pinned = await st.pin(q1.id, { perMinute: 60, pressed: press() });
  const before = st.statusOf(PUB1);
  await st.revoke(pinned.row.id, { pressed: press() });
  const after = st.statusOf(PUB1);
  ok(pinned.ok && before.state === 'pinned' && after.state === 'gone', '⑰ (3) a revoke holds AT ONCE in the status read: «pinned» only while its row is pinned, even inside the request\'s two minutes', { before, after });
  const w2 = st.mintWord({ pressed: press() });
  st.fileRequest({ word: w2.word, pub: PUB2, name: 'Phone' });
  st.refuse(st.list().pairing[0].id, { pressed: press() });
  const refused = st.statusOf(PUB2).state;
  const w3 = st.mintWord({ pressed: press() });
  st.fileRequest({ word: w3.word, pub: PUB2, name: 'Phone' });
  const q2 = st.list().pairing[0];
  ok(refused === 'gone' && st.statusOf(PUB2).state === 'pending', '⑰ a new request of a key replaces its decided one: refused, then filed again with a new word, its status read says pending (the round\'s lens two)');
  on = false;
  const offList = st.list(), offPin = await st.pin(q2.id, { perMinute: 60, pressed: press() });
  ok(offList.pairing.length === 0 && T.items.every((i) => i.status === 'done') && st.statusOf(PUB2).state === 'gone' && !offPin.ok && offPin.code === 'request_ended',
    '⑰ the switch turned off ENDS every pending request at the next touch: none listed, every pointer retracted, its frontend hears gone', { pairing: offList.pairing.length, items: T.items.map((i) => i.status) });
  on = true;
  const D2 = dirOf('s17b'), T2 = fakeTodos();
  const sN = FS.create({ dataDir: D2, wss: fakeWss(), writer: fakeWriter({ landed: false }), now: () => now, log: quiet, getUserTodos: () => T2 });
  const w4 = sN.mintWord({ pressed: press() });
  sN.fileRequest({ word: w4.word, pub: PUB3, name: 'Desk' });
  const q4 = sN.list().pairing[0];
  const pN = await sN.pin(q4.id, { perMinute: 30, pressed: press() });
  const view = sN.requestView(q4.id), heard = sN.statusOf(PUB3), again = await sN.pin(q4.id, { perMinute: 30, pressed: press() });
  ok(!pN.ok && pN.code === 'not_written' && /not yet saved/.test(pN.error) && view.state === 'saving' && heard.state === 'pending' && !again.ok && again.code === 'request_ended' && sN.list().frontends.length === 1,
    '⑰ (4) «PINNED» ONLY WHEN IT IS ON DISK: a row whose write has not landed leaves its request «saving» — the card reads saving, the frontend still hears pending, a second press pins nothing more', { pN: pN.code, view: view.state, heard });
  now = T0 + 11 * 60000;   // past the request's keep: the row answers for itself
  ok(sN.statusOf(PUB3).state === 'pinned' && sN.requestView(q4.id) === null, '⑰ once its request is forgotten, the frontend\'s status read answers from the row: pinned (kept in memory, written again by the writer)');
}

console.log('— ⑱ r8944 (2): a stranger fills nothing; the key\'s own rate');
{
  const XA = { 'x-forwarded-for': '198.51.100.7' }, XB = { 'x-forwarded-for': '203.0.113.9' };
  const flood = async (S, n) => { let last = null; for (let i = 0; i < n; i++) { const K = frontendKey(); const x = K.sign(i % 2 ? { op: 'status', pub: K.pub } : { op: 'pair', word: '00000-00000', pub: K.pub, name: 'flood' }); last = await S.ask('/api/frontend/pair', { headers: { ...JSONH, ...XA, 'x-vibespace-frontend': x.header }, body: x.raw }); } return last; };
  const real = async (S, F, word) => { const p1 = F.sign({ op: 'pair', word, pub: F.pub, name: 'Real' }); const a = await S.ask('/api/frontend/pair', { headers: { ...JSONH, ...XB, 'x-vibespace-frontend': p1.header }, body: p1.raw }); const p2 = F.sign({ op: 'status', pub: F.pub }); const b = await S.ask('/api/frontend/pair', { headers: { ...JSONH, ...XB, 'x-vibespace-frontend': p2.header }, body: p2.raw }); return [a, b]; };
  const S = await doorServer('d18', { hops: 1 });
  const w = S.store.mintWord({ pressed: press() });
  const last = await flood(S, 300);
  const st = S.door.stats();
  const [a, b] = await real(S, frontendKey(), w.word);
  ok(last.status === 429 && last.j.code === 'rate' && st.stamps === 0 && st.nonces === 0 && a.status === 200 && a.j.state === 'pending' && b.status === 200 && b.j.state === 'pending',
    '⑱ a flood of 300 signed asks from throwaway keys (no word) fills NO memory (keys 0, nonces 0) and is charged to the stranger gate (429); a real frontend from another address still pairs and reads its state', { last: last.j, stamps: st.stamps, nonces: st.nonces, a: a.j, b: b.j });
  await S.close();
  const M = mutantCopies('frontend-door-knows', REPO);
  const src = read('src/routes/frontend-door.js');
  const line = src.split('\n').find((l) => l.startsWith('    if (!store.knows(v.pub) && '));
  const blind = M.load('src/routes/frontend-door.js', anchored(src, line + '\n', '', 'the store\'s knowledge cut'), 'blind');
  const R = await doorServer('d18r', { hops: 1, mod: blind });
  const wr = R.store.mintWord({ pressed: press() });
  await flood(R, 300);
  const [ar] = await real(R, frontendKey(), wr.word);
  ok(ar.status === 503 && ar.j && ar.j.code === 'busy', '⑱ RED: a copy without the store\'s knowledge lets the throwaway keys fill the key table, and the real frontend is refused busy (the leg above can fail)', ar.j);
  await R.close();
  const rateLeg = async (mod, name) => {
    const D = await doorServer(name, { mod }), F = frontendKey(), w0 = D.store.mintWord({ pressed: press() });
    const p0 = F.sign({ op: 'pair', word: w0.word, pub: F.pub, name: 'Fast poller' });
    await D.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': p0.header }, body: p0.raw });
    const out = []; for (let i = 0; i < 60; i++) { const x = F.sign({ op: 'status', pub: F.pub }); out.push(await D.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': x.header }, body: x.raw })); }
    await D.close(); return out;
  };
  const rl = await rateLeg(FD, 'd18a');
  const firstRefused = rl.findIndex((x) => x.status !== 200);
  ok(firstRefused === 59 && rl[59].status === 429 && rl[59].j.code === 'frontend_limit' && Number.isFinite(rl[59].j.freesAt), '⑱ the key\'s own rate: its 61st ask in a minute (one pair + 59 status reads answered) is frontend_limit, with when it frees', { firstRefused, last: rl[59].j });
  const MR = mutantCopies('frontend-door-rate', REPO);
  const noRate = MR.load('src/routes/frontend-door.js', anchored(src, '    const rv = keyRate(v.pub, t);', '    const rv = { ok: true };', 'the rate cut'), 'norate');
  const rr = await rateLeg(noRate, 'd18b');
  ok(rr.every((x) => x.status === 200), '⑱ RED: with the key\'s rate cut from a copy, all 61 asks are answered (the leg above can fail)');
}

console.log('— ⑲ U3: the verb door — its order with an id, the limits, the gates');
const signVerb = (K, id, verb, body, { time = Math.floor(Date.now() / 1000), nonce = FK.b64uOf(new Uint8Array(crypto.randomBytes(16))) } = {}) => {
  const raw = Buffer.from(body == null ? '' : JSON.stringify(body));
  const text = FK.signedText({ label: 'verb', id, verb, time, nonce, bodyHash: FK.bodyHashOf(new Uint8Array(raw), crypto) });
  return { raw, header: `v1.${id}.${time}.${nonce}.${FK.b64uOf(new Uint8Array(crypto.sign(null, Buffer.from(text, 'utf8'), K.privateKey)))}` };
};
const verbAsk = (S, verb, x, headers = {}) => S.ask('/api/frontend/v1/' + verb, { headers: { ...JSONH, 'x-vibespace-frontend': x.header, ...headers }, body: x.raw });
// For you as the reads see it: its OPEN items (r9143 (c): never the snapshot) and one item by id
const readTodos = (items) => ({ isHeldUnread: () => false, openItems: () => items.filter((i) => i.status === 'open').map((i) => ({ ...i })), get: (id) => items.find((i) => i.id === id) || null });
const ITEMS = [
  { id: 'ut-ask0000001', text: 'Ship it tonight?', detail: 'the notes are ready', status: 'open', via: 'ask', sessionName: 'Builder', createdAt: 5 },
  { id: 'ut-door000001', text: 'New messages awaiting approval on Ops', status: 'open', origin: 'channels', createdAt: 4, i18n: { text: { key: 'New messages awaiting approval on {account}', params: { account: 'Ops', adapterId: 'slack-x' } } }, action: { type: 'open-outbox', adapterId: 'slack-x' } },
  { id: 'ut-vault00001', text: 'An agent asks you to paste a key', status: 'open', createdAt: 3, action: { type: 'secret-request', requestId: 'vp-0123456789' } },
  ...Array.from({ length: 58 }, (_, i) => ({ id: 'ut-more' + String(i).padStart(6, '0'), text: 'Item ' + i, status: 'open', via: 'ask', sessionName: 'Builder', createdAt: 2 })),
];
const VF = frontendKey(), VG = frontendKey(), VH = frontendKey(), VJ = frontendKey();
const VROWS = [
  pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: 'https://notes.example', limitPerMinute: 4, scopes: ['foryou.list', 'foryou.read'] }),
  pinned('fe-0b0b0b0b0b0b', VG.pub, { state: 'revoked', revokedAt: Date.now() - 1000, gen: 1, origin: 'https://old.example' }),
  pinned('fe-0c0c0c0c0c0c', VH.pub, { limitPerMinute: null }),
  pinned('fe-0d0d0d0d0d0d', VJ.pub, { origin: null, limitPerMinute: 60, scopes: [] }),
];
{
  const S = await doorServer('d19', { rows: VROWS, todos: readTodos(ITEMS) });
  const O = { origin: 'https://notes.example' };
  const unknown = await verbAsk(S, 'hello', signVerb(VF, 'fe-0e0e0e0e0e0e', 'hello', {}));
  const revoked = await verbAsk(S, 'hello', signVerb(VG, 'fe-0b0b0b0b0b0b', 'hello', {}), { origin: 'https://old.example' });
  const wrongKey = await verbAsk(S, 'hello', signVerb(VG, 'fe-0a0a0a0a0a0a', 'hello', {}));
  const clock = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}, { time: Math.floor(Date.now() / 1000) - 120 }));
  const reads0 = S.door.stats().bodyReads;
  const long = await S.ask('/api/frontend/v1/hello', { headers: { ...JSONH, 'content-length': '5000', 'x-vibespace-frontend': signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}).header }, body: 'x'.repeat(5000) });
  const longReads = S.door.stats().bodyReads - reads0;   // the over-4 KB ask's OWN reads: none (refused by its length before a byte)
  const h1 = signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {});
  const hello = await verbAsk(S, 'hello', h1, O), replay = await verbAsk(S, 'hello', h1, O);
  const other = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}), { origin: 'https://evil.example' });
  // r9143 (e): the replay is looked up BEFORE the limit and spends no slot — hello, the other origin's, the third and the fourth
  // are the four admitted; the fifth is refused
  const third = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}));
  const lastIn = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}));
  const fourth = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}));
  const unset = await verbAsk(S, 'hello', signVerb(VH, 'fe-0c0c0c0c0c0c', 'hello', {}));
  const notGranted = await verbAsk(S, 'foryou.list', signVerb(VJ, 'fe-0d0d0d0d0d0d', 'foryou.list', {}));
  const unknownVerb = await verbAsk(S, 'foryou.write', signVerb(VJ, 'fe-0d0d0d0d0d0d', 'foryou.write', {}));
  const badArgs = await verbAsk(S, 'hello', signVerb(VJ, 'fe-0d0d0d0d0d0d', 'hello', { x: 1 }));
  ok(unknown.status === 401 && unknown.j.code === 'unknown_frontend' && revoked.status === 403 && revoked.j.code === 'frontend_revoked' && revoked.h['access-control-allow-origin'] === 'https://old.example'
    && wrongKey.status === 401 && wrongKey.j.code === 'bad_signature' && clock.status === 401 && clock.j.code === 'clock' && long.status === 413 && longReads === 0
    && hello.status === 200 && hello.h['access-control-allow-origin'] === 'https://notes.example' && replay.status === 401 && replay.j.code === 'replayed'
    && other.status === 200 && !('access-control-allow-origin' in other.h) && third.status === 200 && lastIn.status === 200 && fourth.status === 429 && fourth.j.code === 'frontend_limit' && Number.isFinite(fourth.j.freesAt)
    && unset.status === 429 && unset.j.code === 'limit_unset' && notGranted.status === 403 && notGranted.j.code === 'not_granted' && unknownVerb.status === 404 && unknownVerb.j.code === 'unknown_verb' && badArgs.status === 400 && badArgs.j.code === 'bad_args',
    '⑲ the verb door: an unknown id, a revoked one (its own origin echoed for that answer), a wrong key, a clock off, a length over 4 KB (read 0), a replay (looked up before the limit: it spends no slot, r9143 (e)), its OWN limit (4: the fifth admitted ask refused, with when it frees) and none set, a verb unknown, one not granted, an unknown argument — each by name; its own origin echoed, another never',
    { unknown: unknown.j, revoked: revoked.j, revokedOrigin: revoked.h['access-control-allow-origin'], wrongKey: wrongKey.status, clock: clock.status, long: long.status, longReads, hello: hello.status, replay: replay.status, other: other.status, third: third.status, lastIn: lastIn.status, fourth: fourth.j, unset: unset.j, notGranted: notGranted.j, unknownVerb: unknownVerb.j, badArgs: badArgs.j });
  await S.close();
}

console.log('— ⑳ the answers: what the card page draws, a closed list, never the lock state');
{
  const S = await doorServer('d20', { rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 60, scopes: ['foryou.list', 'foryou.read'] })], todos: readTodos(ITEMS) });
  const call = (verb, body) => verbAsk(S, verb, signVerb(VF, 'fe-0a0a0a0a0a0a', verb, body));
  const hello = await call('hello', {});
  const l0 = await call('foryou.list', {}), l1 = await call('foryou.list', { page: 1 }), same = await call('foryou.list', { mark: l0.j.mark });
  const ask = l0.j.items.find((i) => i.id === 'ut-ask0000001'), door = l0.j.items.find((i) => i.id === 'ut-door000001'), vault = l0.j.items.find((i) => i.id === 'ut-vault00001');
  const r1 = await call('foryou.read', { id: 'ut-ask0000001' }), r2 = await call('foryou.read', { id: 'ut-ask0000001', mark: r1.j.mark }), r404 = await call('foryou.read', { id: 'ut-nothere0001' });
  const all = JSON.stringify([l0.j, l1.j, r1.j]);
  ok(hello.status === 200 && J(hello.j.verbs.map((v) => v.verb)) === '["hello","foryou.list","foryou.read"]' && hello.j.id === 'fe-0a0a0a0a0a0a' && hello.j.limitPerMinute === 60 && hello.j.version === '9.9.9',
    '⑳ hello: the hub\'s version, this table, the frontend\'s own id, limit and scopes', hello.j);
  ok(l0.j.items.length === 50 && l0.j.pages === 2 && l0.j.total === 61 && l1.j.items.length === 11 && same.j.unchanged === true && same.j.mark === l0.j.mark
    && !!ask && ask.kind === 'ask' && ask.text === 'Ship it tonight?' && ask.detail === 'the notes are ready' && /^q1:[0-9a-f]{16}:\d+$/.test(String(ask.shown)) && ask.who === 'Builder'
    && !!door && door.kind === 'door' && door.title === 'New messages awaiting approval on Ops' && door.titleKey.key === 'New messages awaiting approval on {account}' && J(door.titleKey.params) === J({ account: 'Ops' }) && door.card === 'https://hub.example.net/card.html#foryou/ut-door000001' && !('detail' in door)
    && !!vault && vault.kind === 'vault' && vault.onHub === true && !/"locked"|"vault":\{|"answers"/.test(all)
    && r1.j.item.shown === ask.shown && r2.j.unchanged === true && r404.status === 404 && r404.j.code === 'not_found',
    '⑳ foryou.list: the OPEN items, 50 a page; a plain ask WHOLE with its shown; every other item as its door (title, word key with only the params its words name (r9143 (f)), kind, card address) — a vault card only «on the hub»; nothing of the vault, never its lock state; a mark ⇒ unchanged; foryou.read the same, and an unknown id not_found', { ask, door, vault });
  const M = mutantCopies('frontend-reads-spread', REPO);
  const spread = M.load('src/server/frontend-reads.js', anchored(read('src/server/frontend-reads.js'), "  return { id: item.id, kind: pv.page, title: String(item.text || ''),", "  return { ...pv, id: item.id, kind: pv.page, title: String(item.text || ''),", 'the view spreads the page read'), 'spread');
  const leak = spread.answer('foryou.list', {}, { row: { id: 'fe-0a0a0a0a0a0a', scopes: ['foryou.list'] }, todos: readTodos(ITEMS), publicUrl: () => 'https://hub.example.net' });
  ok(/"vault":\{/.test(JSON.stringify(leak)), '⑳ RED: a copy whose door view spreads the card page\'s own read carries the vault block (the closed list is what keeps it out)');
  await S.close();
}

console.log('— ㉑ a revoke mid-request');
{
  const run = async (mod, name) => {
    let S = null;
    const todos = { ...readTodos(ITEMS), openItems: () => { S.store.revoke('fe-0a0a0a0a0a0a', { pressed: press() }); return ITEMS.slice(0, 3).map((i) => ({ ...i })); } };
    S = await doorServer(name, { mod, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { limitPerMinute: 60, scopes: ['foryou.list'] })], todos });
    const r = await verbAsk(S, 'foryou.list', signVerb(VF, 'fe-0a0a0a0a0a0a', 'foryou.list', {}));
    await S.close(); return r;
  };
  const r = await run(FD, 'd21');
  const src = read('src/routes/frontend-door.js');
  const M = mutantCopies('frontend-door-late', REPO);
  const blind = M.load('src/routes/frontend-door.js', anchored(src, "    if (!again || again.state !== 'pinned' || again.gen !== row.gen) return refuse(res, 'frontend_revoked', 'revoked-late');\n", '', 'the re-read cut'), 'late');
  const rr = await run(blind, 'd21r');
  ok(r.status === 403 && r.j.code === 'frontend_revoked' && !('items' in r.j) && rr.status === 200 && Array.isArray(rr.j.items),
    '㉑ a REVOKE that lands while the verb reads: the generation read again before the answer — frontend_revoked, no body; RED: with the re-read cut, the revoked frontend gets its items', { r: r.j.code, red: rr.status });
}

console.log('— ㉒ the preflight (r8980 (2))');
{
  const S = await doorServer('d22', { rows: VROWS });
  const pre = (origin) => S.ask('/api/frontend/v1/hello', { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'x-vibespace-frontend' } });
  const good = await pre('https://notes.example');
  const first = await pre('https://evil.example');   // r9143 (i): its answer carries NO allow line
  let bad = null; for (let i = 0; i < 30; i++) bad = await pre('https://evil.example');
  const bare = (r) => r.status === 204 && !Object.keys(r.h).some((k) => k.startsWith('access-control-allow-'));
  ok(good.status === 204 && good.h['access-control-allow-origin'] === 'https://notes.example' && /x-vibespace-frontend/i.test(good.h['access-control-allow-headers'] || '') && bad.status === 429 && bad.j.code === 'rate' && bare(first),
    '㉒ the verb door\'s preflight: the origin a pinned frontend stated gets the allow lines; any other gets a bare 204 with NO allow line AND is charged — past 30, the stranger gate answers (no free oracle of which origins are pinned)', { good: good.h['access-control-allow-origin'], bad: bad.j });
  await S.close();
  // RED (r9143 (i)): a copy whose preflight hands the allow lines to every origin — the bare answer is what keeps them in
  const M = mutantCopies('frontend-door-preflight', REPO);
  const src22 = read('src/routes/frontend-door.js');
  const shutLine = src22.split('\n').find((l) => l.includes("if (!line.ok || line.door !== 'verb' || !o || !store.pinnedOrigins().has(o))"));
  const allowAll = M.load('src/routes/frontend-door.js', anchored(src22, shutLine, shutLine.replace('return res.status(204).end();', 'echo(req, res); preflightAllow(res); return res.status(204).end();'), 'the allow lines to every origin'), 'allowall');
  const R = await doorServer('d22r', { mod: allowAll, rows: VROWS });
  const leak = await R.ask('/api/frontend/v1/hello', { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'x-vibespace-frontend' } });
  await R.close();
  ok(!bare(leak) && leak.h['access-control-allow-origin'] === 'https://evil.example', '㉒ RED «the allow lines to every origin»: a copy that answers an unpinned origin\'s preflight with them hands that origin the door', leak.h['access-control-allow-origin']);
}

console.log('— ㉓ one name, one meaning');
{
  const AK = require(path.join(REPO, 'src/automation-keys.js')), FVm = require(path.join(REPO, 'src/frontend-verbs.js'));
  const both = FVm.NAMES.filter((n) => AK.VERBS.includes(n));
  ok(both.length === 0 && FVm.VERBS.every((r) => r.layer === 'read' && r.billed === false), '㉓ no verb name means two things across the frontends\' table and the automation keys\'; every frontend verb READS and bills nothing', both);
  // r9143 (i): hello's table is the rows' own — the names in order, each verb's argument names its spec's, and an argument outside them refused
  const tab = FVm.tableOf();
  ok(J(tab.map((v) => v.verb)) === J(FVm.NAMES) && tab.every((v) => J(v.args) === J(Object.keys(FVm.rowOf(v.verb).spec))) && FVm.VERBS.every((r) => r.args({ zz: 1 }).code === 'bad_args')
    && J(tab) === J([{ verb: 'hello', args: [] }, { verb: 'foryou.list', args: ['mark', 'page'] }, { verb: 'foryou.read', args: ['id', 'mark'] }]),
    '㉓ hello\'s table is DERIVED from the rows (r9143 (i)): its names are the table\'s, each verb\'s argument names the spec its door judges by, and an argument outside them is refused (bad_args) by every verb', tab);
}

console.log('— ㉔ U3 follow (主开发 r9143): the lock\'s own items, the open items only, the raised limit, the boot floor, the charges, the held doors');
{
  const UT = require(path.join(REPO, 'src/user-todos.js')), VHk = require(path.join(REPO, 'src/server/vault-hooks.js')), FR = require(path.join(REPO, 'src/server/frontend-reads.js'));
  // (1) A REAL For you and the vault's REAL hooks over a stand-in vault: an item whose existence follows the lock never reaches a frontend
  const standInVault = () => {
    const hs = { open: [], lock: [], unlock: [], blocked: [], failing: [] }; let state = 'unlocked';
    return { onOpen: (f) => hs.open.push(f), onLock: (f) => hs.lock.push(f), onUnlock: (f) => hs.unlock.push(f), onBlocked: (f) => hs.blocked.push(f), onFailing: (f) => hs.failing.push(f),
      facts: () => ({ state, setUp: true, lockedSince: state === 'locked' ? Date.now() : 0 }), state: () => state, blockedSummary: () => null,
      lock() { state = 'locked'; for (const f of hs.lock) f('door'); }, unlock() { state = 'unlocked'; for (const f of hs.unlock) f(); } };
  };
  const ut = new UT.UserTodoManager({ dataDir: dirOf('t24'), onChange: () => { }, expirySweepMs: 0 });
  const V = standInVault();
  VHk.wireVaultHooks({ vault: V, userTodos: ut, log: quiet });
  const att = VHk.createVaultAttention({ userTodos: ut, log: quiet });
  const a1 = ut.add('claude:x', { text: 'Install WeChat?', origin: 'apps', by: 'agent' });
  const a2 = ut.add('claude:y', { text: 'Pick a plan', origin: 'apps', by: 'agent', urgency: 'urgent' });
  const row = { id: 'fe-0a0a0a0a0a0a', scopes: ['foryou.list', 'foryou.read'] };
  const list = (mod = FR) => mod.answer('foryou.list', {}, { row, todos: ut, publicUrl: () => 'https://hub.example.net' }).body;
  const L0 = list();
  V.lock();
  att.useFailed({ entry: 'apikey:openai', name: 'OpenAI', code: 'vault_locked', who: 'Builder', verb: 'use' });
  const lockOwn = ut.openItems().filter(FR.followsTheLock);
  const L1 = list(), R1 = lockOwn.map((i) => FR.answer('foryou.read', { id: i.id }, { row, todos: ut }));
  const MR = mutantCopies('frontend-reads-lock', REPO);
  const before = MR.load('src/server/frontend-reads.js', anchored(read('src/server/frontend-reads.js'), "const readable = (it) => !!it && it.status === 'open' && !followsTheLock(it);", "const readable = (it) => !!it && it.status === 'open';", "b972464df's reads: the lock's own items read"), 'lock');
  const L1red = list(before);
  V.unlock();
  const L2 = list();
  ok(lockOwn.length === 2 && lockOwn.some((i) => i.action.type === 'vault-unlock') && lockOwn.some((i) => i.action.type === 'vault-use-failed') && L0.total === 2
    && J(L0) === J(L1) && J(L1) === J(L2) && L0.mark === L1.mark && L1.mark === L2.mark && R1.every((r) => !r.ok && r.code === 'not_found'),
    '㉔ (1) THE LOCK STATE IS NOT READ FROM FOR YOU (r9143 must 1): a REAL For you with the vault\'s REAL hooks — lock (its unlock item filed, a use refused «vault_locked» filed), list, unlock, list: the lists and their marks are EQUAL; each of the lock\'s own items is not_found by its id',
    { lockOwn: lockOwn.map((i) => i.action.type), totals: [L0.total, L1.total, L2.total] });
  ok(L1red.total === 4 && /The vault is locked/.test(J(L1red)) && L1red.mark !== L0.mark,
    '㉔ (1) RED «b972464df\'s reads»: the locked list carries the vault\'s own unlock item and the lock\'s refusal — its mark moves at the lock', { total: L1red.total });
  // (b) a read of an item that is not open; (c) the open items only, in For you's own order — the snapshot never read
  ut.setStatus(a1.id, 'done', 'person');
  const gone = FR.answer('foryou.read', { id: a1.id }, { row, todos: ut });
  ut.setStatus(a1.id, 'open', 'person');
  const noSnap = { isHeldUnread: () => false, openItems: () => ut.openItems(), get: (id) => ut.get(id), snapshot: () => { throw new Error('the snapshot read'); } };
  const L3 = FR.answer('foryou.list', {}, { row, todos: noSnap, publicUrl: () => 'https://hub.example.net' });
  const snapOrder = ut.snapshot().open.filter((i) => !FR.followsTheLock(i)).map((i) => i.id);
  ok(!gone.ok && gone.code === 'not_found' && L3.ok && J(L3.body.items.map((i) => i.id)) === J(snapOrder) && L3.body.items[0].id === a2.id,
    '㉔ (b) a read of an item that is not open is not_found; (c) the list reads the OPEN items alone (a For you whose snapshot throws still answers), in For you\'s own order (the urgent one first, as its snapshot sorts)', { gone: gone.code, order: L3.body && L3.body.items.map((i) => i.id), snapOrder });
  ut.stop();
}
{
  // (3) A RAISED LIMIT REACHES THE NONCE MEMORY (r9143 must 3): limit 2, one read, raised to 60, then more than twice the OLD limit
  const run = async (mod, name) => {
    const S = await doorServer(name, { mod, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 2, scopes: ['foryou.list', 'foryou.read'] })], todos: readTodos(ITEMS) });
    const first = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}));
    await S.store.setLimit('fe-0a0a0a0a0a0a', 60, { pressed: press() });
    const after = [];
    for (let i = 0; i < 6; i++) after.push(await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {})));
    await S.close();
    return { first: first.status, after: after.map((r) => (r.status === 200 ? 200 : r.j && r.j.code)) };
  };
  const cure = await run(FD, 'd24l');
  const M = mutantCopies('frontend-door-memory', REPO);
  const once = M.load('src/routes/frontend-door.js', anchored(read('src/routes/frontend-door.js'), 'x.m = FK.createNonceMemory({ max: () => FK.nonceMaxFor(x.lim || 1) });', 'x.m = FK.createNonceMemory({ max: FK.nonceMaxFor(x.lim || 1) });', 'b972464df\'s memory, sized once'), 'once');
  const red = await run(once, 'd24lr');
  ok(cure.first === 200 && cure.after.every((x) => x === 200), '㉔ (3) A RAISED LIMIT REACHES THE NONCE MEMORY: pinned at 2, one read, raised to 60 — six more distinct nonces inside the window are ALL admitted, none «busy»', cure);
  ok(red.after.includes('busy'), '㉔ (3) RED «the memory sized once»: the same raise answers «busy» past twice the old limit (and charges the frontend\'s own address)', red);
}
{
  // (e) the replay looked up BEFORE the limit: it spends no slot
  const run = async (mod, name) => {
    const S = await doorServer(name, { mod, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 3, scopes: [] })] });
    const h1 = signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {});
    const a = await verbAsk(S, 'hello', h1), rp = await verbAsk(S, 'hello', h1), b = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {})), c = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}));
    await S.close();
    return [a.status, rp.j && rp.j.code, b.status, c.status];
  };
  const cure = await run(FD, 'd24e');
  const M = mutantCopies('frontend-door-seen', REPO);
  const late = M.load('src/routes/frontend-door.js', anchored(read('src/routes/frontend-door.js'), "    if (mem.seen(h.nonce, Math.floor(t / 1000))) return refuse(res, 'replayed', 'nonce');\n", '', 'the look-up before the limit cut'), 'seen');
  const red = await run(late, 'd24er');
  ok(J(cure) === J([200, 'replayed', 200, 200]) && J(red) === J([200, 'replayed', 200, 429]),
    '㉔ (e) a replay is looked up before the frontend\'s own limit and spends none of it (limit 3: a read, its replay, two more — all three reads answered); RED with the look-up cut: the replay spent a slot and the third read is refused', { cure, red });
}
{
  // (a) THE BOOT FLOOR: a stamp older than the door's own start, inside the clock's window — refused at both doors, charged
  const run = async (mod, name) => {
    const S = await doorServer(name, { mod, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 60, scopes: [] })] });
    const old = Math.floor(Date.now() / 1000) - 5;
    const verb = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}, { time: old }));
    S.store.mintWord({ pressed: press() });
    const F = frontendKey();
    const pair = await S.ask('/api/frontend/pair', { headers: { ...JSONH, 'x-vibespace-frontend': F.sign({ op: 'status', pub: F.pub }, { time: old }).header }, body: JSON.stringify({ op: 'status', pub: F.pub }) });
    await S.close();
    return { verb: [verb.status, verb.j && verb.j.code, verb.j && verb.j.why], pair: [pair.status, pair.j && pair.j.code, pair.j && pair.j.why] };
  };
  const cure = await run(FD, 'd24a');
  const M = mutantCopies('frontend-door-boot', REPO);
  const line = "    if (h.time < bootSec) return refuse(res, 'clock', 'boot', { hubTime: Math.floor(t / 1000), why: 'before_start' });   // not charged (r9240 (2))\n";
  const noFloor = M.load('src/routes/frontend-door.js', anchored(read('src/routes/frontend-door.js'), line, '', 'the boot floor cut', { count: 2 }), 'boot');
  const red = await run(noFloor, 'd24ar');
  ok(J(cure.verb) === J([401, 'clock', 'before_start']) && J(cure.pair) === J([401, 'clock', 'before_start']) && red.verb[0] === 200,
    '㉔ (a) THE BOOT FLOOR: a request stamped 5 s before the door\'s own start (inside the clock\'s ±60 s) is refused «clock» (before_start) at the verb door and the pair door — no request signed before a restart is answered after it; RED with the floor cut: the verb answers', { cure, red });
}
{
  // (g) every refusal up to the rate CHARGES the stranger gate — the encoding one among them; the store held does NOT
  const S = await doorServer('d24g', { rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 60, scopes: [] })] });
  const enc = [];
  for (let i = 0; i < 31; i++) enc.push(await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}), { 'content-encoding': 'gzip' }));
  await S.close();
  const H = await doorServer('d24gh', { held: true });
  const held = [];
  for (let i = 0; i < 31; i++) held.push(await verbAsk(H, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {})));
  await H.close();
  const T = await doorServer('d24gt', { rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 60, scopes: ['foryou.list', 'foryou.read'] })], todos: { ...readTodos(ITEMS), isHeldUnread: () => true } });
  const fyHeld = await verbAsk(T, 'foryou.list', signVerb(VF, 'fe-0a0a0a0a0a0a', 'foryou.list', {}));
  const fyRead = await verbAsk(T, 'foryou.read', signVerb(VF, 'fe-0a0a0a0a0a0a', 'foryou.read', { id: 'ut-ask0000001' }));
  await T.close();
  ok(enc[0].status === 415 && enc[0].j.code === 'encoding' && enc.slice(0, 30).every((r) => r.status === 415) && enc[30].status === 429 && enc[30].j.code === 'rate',
    '㉔ (g) the encoding refusal (415) at the verb door, CHARGED: the 31st from one address meets the stranger gate (429 rate) — as the declared length, the oversize body and a read error are', { last: enc[30].j });
  ok(held.every((r) => r.status === 503 && r.j.code === 'try_again' && r.h['retry-after'] === '300'),
    '㉔ (i) the frontends store held: every verb answers 503 try_again (Retry-After) and is NOT charged — 31 from one address never meet the stranger gate (the hub\'s own state, never the caller\'s)', held.map((r) => r.status).filter((x, i, a) => a.indexOf(x) === i));
  ok(fyHeld.status === 503 && fyHeld.j.code === 'try_again' && !('items' in fyHeld.j) && fyRead.status === 503 && fyRead.j.code === 'try_again',
    '㉔ (i) For you held: foryou.list and foryou.read answer 503 try_again by name — never an empty list', { list: fyHeld.j, read: fyRead.j });
}

console.log('— ㉕ U3\'s small follow (主开发 r9240): what is the hub\'s own state is never charged; nested words keep only their own params');
{
  // the stranger gate's charges, counted at the door's own gate (the door hands its ipGate out)
  const counting = (S) => { let n = 0; const real = S.door.ipGate.charge.bind(S.door.ipGate); S.door.ipGate.charge = (...a) => { n++; return real(...a); }; return () => n; };
  // (2) THE BOOT FLOOR IS NOT CHARGED: 31 requests stamped before the door's start — each refused «clock» (before_start), none charged
  const boot = async (mod, name) => {
    const S = await doorServer(name, { mod, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 60, scopes: [] })] });
    const charges = counting(S); const old = Math.floor(Date.now() / 1000) - 5, codes = [];
    for (let i = 0; i < 31; i++) { const r = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}, { time: old })); codes.push(r.j && (r.j.why || r.j.code)); }
    await S.close();
    return { charges: charges(), allBoot: codes.every((c) => c === 'before_start') };
  };
  const b0 = await boot(FD, 'd25a');
  const MB = mutantCopies('frontend-door-boot-charged', REPO);
  const chargedBoot = MB.load('src/routes/frontend-door.js', anchored(read('src/routes/frontend-door.js'), "    if (h.time < bootSec) return refuse(res, 'clock', 'boot',", "    if (h.time < bootSec) return ipGate.charge(addr, t), refuse(res, 'clock', 'boot',", 'the boot floor charged', { count: 2 }), 'bootcharged');
  const b1 = await boot(chargedBoot, 'd25ar');
  ok(b0.allBoot && b0.charges === 0, '㉕ (2) the boot floor is NOT charged (r9240 (2)): 31 requests stamped before the door\'s start are each refused «clock» (before_start) and none meets the stranger gate — after a backward step of the hub\'s clock a good frontend is never shut out', b0);
  ok(b1.charges >= 30, '㉕ (2) RED «the floor charged»: the same 31 shut the address out', b1);
  // (3) A BUSY THE PERSON's OWN LOWERING CAUSED IS NOT CHARGED: limit 3, three reads stamped 50 s ahead (kept until +110 s); the person
  // lowers the limit to 1; 61 s on, a read within the new limit meets the memory still holding the three — «busy», not charged
  const lowering = async (mod, name) => {
    let clock = Date.now(); const T0 = Math.floor(clock / 1000);
    const S = await doorServer(name, { mod, now: () => clock, rows: [pinned('fe-0a0a0a0a0a0a', VF.pub, { origin: null, limitPerMinute: 3, scopes: [] })] });
    const charges = counting(S);
    const first = [];
    for (let i = 0; i < 3; i++) first.push((await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}, { time: T0 + 50 }))).status);
    await S.store.setLimit('fe-0a0a0a0a0a0a', 1, { pressed: press() });
    clock += 61000;
    const r = await verbAsk(S, 'hello', signVerb(VF, 'fe-0a0a0a0a0a0a', 'hello', {}, { time: T0 + 61 + 50 }));
    await S.close();
    return { first, busy: r.status === 503 && r.j && r.j.code === 'busy', charges: charges() };
  };
  const l0 = await lowering(FD, 'd25b');
  const ML = mutantCopies('frontend-door-lowering-charged', REPO);
  const chargedLow = ML.load('src/routes/frontend-door.js', anchored(read('src/routes/frontend-door.js'), "if (nc === 'full') { if (!byLowering(memE, t)) ipGate.charge(addr, t);", "if (nc === 'full') { ipGate.charge(addr, t);", 'a lowering\'s busy charged'), 'lowcharged');
  const l1 = await lowering(chargedLow, 'd25br');
  ok(J(l0.first) === J([200, 200, 200]) && l0.busy && l0.charges === 0, '㉕ (3) a «busy» the person\'s own LOWERING of the limit caused (nonces admitted under the higher limit still live) is NOT charged (r9240 (3)): the hub\'s state, never the frontend\'s fault', l0);
  ok(l1.busy && l1.charges >= 1, '㉕ (3) RED «the lowering\'s busy charged»: the frontend\'s own address meets the stranger gate for it', l1);
  // (6) a param that is itself words keeps only the params ITS words name
  const FR25 = require(path.join(REPO, 'src/server/frontend-reads.js'));
  const np = FR25.namedParams('Waiting on {what} for {who}', { what: { key: 'the job {name}', params: { name: 'Nightly', secret: 'x' } }, who: 'Ops', stray: 1 });
  ok(J(np) === J({ what: { key: 'the job {name}', params: { name: 'Nightly' } }, who: 'Ops' }), '㉕ (6) a word key\'s params: only those its words name, and a param that is itself words keeps only the params ITS words name (r9240 (6))', np);
}

console.log('— ⑯ 主开发 r8901: the switch, the aged row at the list, the row kept aside, the dialog\'s sinks');
{
  let on = true, now = T0;
  const D = dirOf('s16'); const W = fakeWriter();
  plant(D, [pinned('fe-0123456789ab', PUB1), pinned('fe-111111111111', PUB2, { state: 'revoked', revokedAt: T0 - 29 * 24 * 3600000, gen: 1 }), { id: 'fe-zz', future: true }]);
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: W, now: () => now, log: quiet, pairingOn: () => on });
  const w1 = st.mintWord({ pressed: press() }), live1 = st.liveWords();
  on = false; const offNow = st.liveWords();
  on = true; const backOn = st.liveWords();
  ok(w1.ok && live1 === 1 && offNow === 0 && backOn === 0, '⑯ the switch turned off drops every unspent word at the store\'s next touch: none is live again when it comes back on (r8901 (3))', { live1, offNow, backOn });
  now = T0 + 2 * 24 * 3600000;   // the revoked row is now 31 days old
  const L = st.list();
  const doc = W.calls.length ? JSON.parse(W.calls[W.calls.length - 1].produce()) : null;
  ok(!L.frontends.some((r) => r.id === 'fe-111111111111') && !!doc && doc.frontends.some((r) => r.id === 'fe-zz' && r.future === true) && !doc.frontends.some((r) => r.id === 'fe-111111111111') && doc.frontends.some((r) => r.id === 'fe-0123456789ab'),
    '⑯ a revoked row past its 30 days leaves at the list\'s read (not only at a start), and the written store keeps the row of another shape as it was', doc);
  const DLG = read('src/lib/frontends-dialog.js').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(DLG), '⑯ the dialog draws every string a frontend supplied through text, never a markup sink (a later innerHTML would be red here)');
}

console.log('— ⑦ the Settings row and the census rows');
{
  const SCHEMA = read('src/lib/settings-schema.js'), UI = read('src/lib/settings-ui.js'), FLOWS = read('src/lib/setup-flows.js');
  ok(/'frontends\.pairing': \{[^\n]*\n\s+type: 'boolean', default: false,/.test(SCHEMA) && /door: 'frontends',/.test(SCHEMA)
    && /frontends: \{ label: \(\) => t\('Paired frontends…'\), when: \(app\) => typeof app\._openFrontends === 'function', run: \(app\) => app\._openFrontends\(\) \}/.test(UI) && /_openFrontends\(\) \{ return openFrontendsDialog\(\); \}/.test(FLOWS),
    '⑦ the Settings row frontends.pairing (off by default) carries the door «Paired frontends…», opened through the app\'s own opener');
  const rows = [['scripts/test-data-store-census.mjs', "store: 'frontends.json', module: 'src/server/frontends-store.js'"], ['scripts/test-store-write-census.mjs', "SITES['src/server/frontends-store.js'] = 1;"], ['scripts/test-store-write-census.mjs', "{ file: 'src/server/frontends-store.js', store: 'frontends.json', state: 'answer'"], ['scripts/test-held-lists.mjs', "'src/server/frontends-store.js': ['frontends.json']"], ['src/lib/held-lists-words.js', "'frontends.json': i18nKey('your paired frontends')"], ['scripts/test-held-words.mjs', 'frontends_unread:'], ['src/timed-sync.js', "'frontends.write': row('write', 'frontends', 'src/server/frontends-store.js', ['land'])"], ['scripts/mount-reader-census.mjs', "['src/server/frontends-store.js', 'own-tree', 1, null, DATA]"], ['src/loop-census.js', '|connections?|frontends?'], ['scripts/test-needs-doors.mjs', "frontends: 'Paired frontends…'"]];
  const missing = rows.filter(([f, s]) => !read(f).includes(s));
  ok(missing.length === 0, `⑦ the store's rows in every census it joins (${rows.length}): data-store, store-write ×2, held lists and words, held words, timed-sync, mount reader, loop, doors`, missing);
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
