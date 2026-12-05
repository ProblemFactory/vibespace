#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// ROW B-3dc8 P2 U2a (lane bl-tests-chrome, 主开发 r8757 / r8764) — THE PAIRED FRONTENDS' STORE AND THE OWNER's ROUTES, in process:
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
//   ⑧ 主开发 r8901: the address told is the instance's ONE resolver's (never the raw setting); the switch turned off drops every
//      unspent word at the store's next touch; a revoked row past 30 days leaves at the list's read and the row of another shape is
//      written back beside the rest; the dialog draws through no markup sink
// Run: node scripts/test-frontends-store.mjs
import fs from 'node:fs';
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
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = (x) => JSON.stringify(x);
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
function fakeWriter({ landed = true } = {}) { const calls = []; return { calls, dirty: (file, o) => { calls.push({ file, name: o.name, produce: o.produce, mode: o.mode }); }, durable: () => Promise.resolve(landed) }; }
function fakeWss() { const msgs = []; return { msgs, clients: new Set([{ readyState: 1, send: (m) => msgs.push(String(m)) }]) }; }
const quiet = { warn: () => { } };
const T0 = 1796300000000;
const PUB1 = '11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo', WORDS1 = 'PCMK-G7N7-JP60';   // the published vectors' first key (RFC 8032 test 1)
const PUB2 = 'ebVWLo_mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ';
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
  const acts = [st.mintWord(), await st.setName('fe-0123456789ab', 'x'), await st.setLimit('fe-0123456789ab', 5), await st.revoke('fe-0123456789ab'), await st.forget('fe-0123456789ab')];
  ok(st.health().readable === false && typeof st.list().unread === 'string' && acts.every((a) => !a.ok && a.code === 'store_unreadable') && W.calls.length === 0,
    '② a store that cannot be read is HELD: the list says so in the hold\'s own words; a word, a rename, a limit, a revoke and a forget each refused store_unreadable; nothing handed to the writer', acts.map((a) => a.code));
}

console.log('— ③ the one-time word');
{
  const D = dirOf('s3'); const W = fakeWriter(), wss = fakeWss();
  let now = T0;
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => now, log: quiet });
  const a = st.mintWord();
  const seen = J(st.list()) + wss.msgs.join('') + W.calls.map((c) => c.produce()).join('');
  const more = [st.mintWord(), st.mintWord(), st.mintWord(), st.mintWord()];
  now = T0 + 10 * 60000 + 1;
  const after = st.mintWord();
  ok(a.ok && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(a.word) && a.endsAt === T0 + 600000 && !seen.includes(a.word) && !seen.includes(a.word.replace('-', '')) && W.calls.length === 0
    && more.slice(0, 3).every((m) => m.ok) && !more[3].ok && more[3].code === 'too_many_words' && after.ok && st.liveWords() === 1,
    '③ the word is shown once by the mint\'s answer (ten minutes) — never on disk, in the mirror or in the list, nothing written for it; at most 4 live, a fifth refused by name; ended words free their places', { word: a.word, fifth: more[3].code });
  const D2 = dirOf('s3b'); plant(D2, Array.from({ length: 32 }, (_, i) => pinned('fe-' + String(i).padStart(12, '0'), PUB1)));
  const full = FS.create({ dataDir: D2, wss: fakeWss(), writer: fakeWriter(), now: () => T0, log: quiet }).mintWord();
  ok(!full.ok && full.code === 'too_many', '③ no word once 32 frontends are pinned', full);
}

console.log('— ④ rename, limit, revoke, forget');
{
  const D = dirOf('s4'); plant(D, [pinned('fe-0123456789ab', PUB1)]);
  const W = fakeWriter(), wss = fakeWss(), told = [];
  const st = FS.create({ dataDir: D, wss, writer: W, now: () => T0, log: quiet });
  st.onRevoke.push((id, gen) => told.push([id, gen]));
  const rn = await st.setName('fe-0123456789ab', '  Phone\u0007  app '), rb = await st.setName('fe-0123456789ab', ' ​ '), ln = await st.setLimit('fe-0123456789ab', 120), lb = await st.setLimit('fe-0123456789ab', 0), lb2 = await st.setLimit('fe-0123456789ab', 1.5);
  st.admit('fe-0123456789ab', T0); st.admit('fe-0123456789ab', T0 + 1000);
  const fp = await st.forget('fe-0123456789ab');
  const rv = await st.revoke('fe-0123456789ab');
  const after = st.get('fe-0123456789ab');
  const fg = await st.forget('fe-0123456789ab');
  ok(rn.ok && rn.row.name === 'Phone app' && !rb.ok && rb.code === 'bad_name' && ln.ok && ln.row.limitPerMinute === 120 && !lb.ok && lb.code === 'bad_limit' && !lb2.ok
    && !fp.ok && fp.code === 'not_revoked' && rv.ok && rv.row.state === 'revoked' && after.gen === 1 && after.revokedAt === T0 && J(told) === '[["fe-0123456789ab",1]]' && rv.row.requests === null
    && fg.ok && st.get('fe-0123456789ab') === null && W.calls.every((c) => c.name === 'frontends.write' && c.mode === 0o600),
    '④ a rename (cleaned; nothing visible refused), a limit (a whole number 1-600), a revoke held at once (a new generation, its request memory dropped, the doors told), forget a revoked row only; every write through the store writer (0600)', { rn: rn.row && rn.row.name, told });
  const D2 = dirOf('s4b'); plant(D2, [pinned('fe-0123456789ab', PUB1)]);
  const stN = FS.create({ dataDir: D2, wss: fakeWss(), writer: fakeWriter({ landed: false }), now: () => T0, log: quiet });
  const rvN = await stN.revoke('fe-0123456789ab');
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

console.log('— ⑧ 主开发 r8901: the switch, the aged row at the list, the row kept aside, the dialog\'s sinks');
{
  let on = true, now = T0;
  const D = dirOf('s8'); const W = fakeWriter();
  plant(D, [pinned('fe-0123456789ab', PUB1), pinned('fe-111111111111', PUB2, { state: 'revoked', revokedAt: T0 - 29 * 24 * 3600000, gen: 1 }), { id: 'fe-zz', future: true }]);
  const st = FS.create({ dataDir: D, wss: fakeWss(), writer: W, now: () => now, log: quiet, pairingOn: () => on });
  const w1 = st.mintWord(), live1 = st.liveWords();
  on = false; const offNow = st.liveWords();
  on = true; const backOn = st.liveWords();
  ok(w1.ok && live1 === 1 && offNow === 0 && backOn === 0, '⑧ the switch turned off drops every unspent word at the store\'s next touch: none is live again when it comes back on (r8901 (3))', { live1, offNow, backOn });
  now = T0 + 2 * 24 * 3600000;   // the revoked row is now 31 days old
  const L = st.list();
  const doc = W.calls.length ? JSON.parse(W.calls[W.calls.length - 1].produce()) : null;
  ok(!L.frontends.some((r) => r.id === 'fe-111111111111') && !!doc && doc.frontends.some((r) => r.id === 'fe-zz' && r.future === true) && !doc.frontends.some((r) => r.id === 'fe-111111111111') && doc.frontends.some((r) => r.id === 'fe-0123456789ab'),
    '⑧ a revoked row past its 30 days leaves at the list\'s read (not only at a start), and the written store keeps the row of another shape as it was', doc);
  const DLG = read('src/lib/frontends-dialog.js').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(DLG), '⑧ the dialog draws every string a frontend supplied through text, never a markup sink (a later innerHTML would be red here)');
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
