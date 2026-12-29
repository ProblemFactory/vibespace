#!/usr/bin/env node
// THIS SERVER'S OWN EXIT, FOUND BY ITSELF (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630). Stand-ins only: a loopback service behind the TLS seam, a lookup of its own, the fake agent-browser under the REAL keeper. No service is asked.
//   ① THE RULES (src/browser-exit.js): both services' answers read; may it ask by itself; an answer without a known zone AND country is none; what is kept judged again at every read
//   ② WHO FOLLOWS (src/browser-environment.js): a conversation's own browser and a profile made since then, without a proxy; never one that existed, with a proxy, elsewhere, or set by a person
//   ③ THE ASKER (src/server/server-exit.js): one request, straight, to a judged address; once a life, once a day, an ask without an answer counted; never over a person's word; nothing kept by a check
//   ④ THE REAL KEEPER: asked BEHIND the first start (the start is home while the service is still silent), the next start carries the zone and the language; a keeper that nobody told to ask asks nothing; a copy goes on as its source, a folder that is taken in follows nothing
//   ⑤ THE CONVERSATION'S OWN CONFIG FILE (src/server/browser-env.js) carries the language; a pinned folder, and a language of the person's own, stay as they are; its road is the one that file names; an engine has its place by the hand-over alone; one that is kept as a profile goes on showing what it showed
//   (⑤ runs as scripts/test-server-exit-conversation.mjs)
//   ⑥ THE ROUTES: a person's alone · ⑦ THE WORDS: every answer has the page's sentence, in three languages · ⑧ THE WIRING: the hub says yes, a throwaway hub no
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored, driverArgs } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { checker } from './lib/check.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';   // every keeper here on the run's own short socket folder
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), J = JSON.stringify;
const X = require('../src/browser-exit.js'), ENV = require('../src/browser-environment.js'), SE = require('../src/server/server-exit.js'), B = require('../src/browser-profiles.js');
const ROOT = scratch('server-exit'); fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(path.join(ROOT, 'home'), { recursive: true });
const MUT = mutantCopies('server-exit', REPO), DAY = X.DAY_MS, T0 = 1_800_000_000_000;
const until = async (f, ms = 5000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await new Promise((r) => setTimeout(r, 5)); return !!f(); };

// Its sections run in two processes, each a fast row of its own (under ten seconds in a full pool): this file, and scripts/test-server-exit-conversation.mjs, which names its part IN ITS OWN PROCESS before it loads this one. One table, met whole by each
const SECTIONS = { '①': 'main', '②': 'main', '③': 'main', '④': 'main', '④b': 'main', '⑤': 'conversation', '⑥': 'main', '⑦': 'main', '⑧': 'main' }, PART = globalThis.__VS_SERVER_EXIT_PART || 'main', met = [], here = (s) => { met.push(s); return SECTIONS[s] === PART; };

console.log('① THE RULES');
const GEOJS = { ip: '203.0.113.9', country: 'Japan', country_code: 'JP', timezone: 'Asia/Tokyo', latitude: '0', longitude: '0' }, WHOIS = { ip: '203.0.113.9', success: true, country: 'Germany', country_code: 'DE', timezone: { id: 'Europe/Berlin', utc: '+01:00' } };
if (here('①')) {
  const ans = (b, status = 200) => ({ status, contentType: 'application/json', body: J(b) }), f = (b, s) => X.foundOf(ans(b, s));
  ok(J([f(GEOJS), f(WHOIS)]) === J([{ ok: true, timezone: 'Asia/Tokyo', country: 'JP' }, { ok: true, timezone: 'Europe/Berlin', country: 'DE' }]), 'both services\' answers: the zone and the two letters of the country, and nothing else of them', [f(GEOJS), f(WHOIS)]);
  const none = [f({ ...GEOJS, timezone: 'Mars/Olympus' }), f({ ...GEOJS, country_code: 'ZZ' }), f({ timezone: 'Asia/Tokyo' }), f({ country_code: 'JP' }), f({ ...GEOJS, country_code: 'Japan' }), f(GEOJS, 429)];
  ok(none.every((r) => r.ok === false) && none.slice(0, 5).every((r) => r.code === 'exit_answer_unknown') && none[5].kind === 'status', 'an unknown zone, an unknown country, one of the two alone, a refusal by its status: no answer', none);
  const v = (o) => { const r = X.ownAskVerdict({ on: true, direct: true, now: T0, ...o }); return r.ask ? 'ask' : r.why; }, itself = { timezone: 'Asia/Tokyo', by: 'itself' };
  ok(J([v({}), v({ on: false }), v({ on: undefined }), v({ kept: itself }), v({ kept: { timezone: 'Asia/Tokyo', by: 'person' } }), v({ kept: { none: true, by: 'person' } }), v({ asked: true }), v({ lastAskAt: T0 - DAY + 1 }), v({ lastAskAt: T0 - DAY }), v({ lastAskAt: T0 + 60000 }), v({ lastAskAt: T0 + 3 * DAY }), v({ direct: false })])
    === J(['ask', 'off', 'off', 'ask', 'by_hand', 'by_hand', 'asked', 'today', 'ask', 'today', 'today', 'not_direct']), 'may it ask by itself: only switched on, never over a person\'s word (a clear is one), once a life, once a day (a clock that went back, by days too), never by a road that is not direct');
  const s = X.serverExitOf, kept = { timezone: 'asia/tokyo', country: 'jp', at: T0, by: 'itself', how: 'service', service: 'geojs' };
  ok(J(s(kept)) === J({ timezone: 'Asia/Tokyo', country: 'JP', at: T0, by: 'itself', how: 'service', service: 'geojs' }) && s(null) === null && s([]) === null && s('x') === null && s({ timezone: '+05:00', country: 'Japan' }) === null
    && s({ timezone: 'Asia/Tokyo', by: 'itself', how: 'typed' }).by === 'person' && s({ timezone: 'Asia/Tokyo', how: 'service', service: 'elsewhere' }).service === null && J(s({ none: true, at: T0, timezone: 'Asia/Tokyo' })) === J({ none: true, by: 'person', at: T0 }),
    'what is kept is judged at every read of the file: canonical, a foreign shape is nothing, «by itself» only what a service answered, a clear keeps no place');
  const r = (o) => { const x = X.serverRecordOf(o, { now: T0 }); return x.ok ? [x.value.timezone, x.value.country, x.value.by, x.value.how] : x.code; };
  ok(J([r({ timezone: 'Asia/Tokyo' }), r({ country: 'jp', how: 'page' }), r({}), r({ timezone: 'JST' }), r({ country: 'Japan' }), r({ timezone: 'Asia/Tokyo', by: 'itself' })])
    === J([['Asia/Tokyo', '', 'person', 'typed'], ['', 'JP', 'person', 'page'], 'exit_empty', 'exit_timezone_invalid', 'exit_country_code_invalid', ['Asia/Tokyo', '', 'person', 'typed']]), 'a person\'s word: either field, refused by name, and never «by itself»');
  ok(X.serviceOf('geojs').url === 'https://get.geojs.io/v1/ip/geo.json' && X.serviceOf('ipwhois').url === 'https://ipwho.is/' && X.serviceOf('no-such').id === 'geojs' && X.serviceOf('own', '').code === 'exit_url_unset' && X.serviceOf('own', 'http://a.example').code === 'exit_url_invalid' && X.serviceOf('own', 'https://check.example.org/json').name === 'check.example.org'
    && Object.values(X.SERVICES).every((x) => X.checkUrlVerdict(x.url).ok), 'the service that is asked: one of the two built in, or the owner\'s own address, which must be there and be one that may be asked');
}

console.log('② WHO FOLLOWS');
if (here('②')) {
  const srv = { timezone: 'Asia/Tokyo', country: 'JP', at: T0, by: 'itself', how: 'service', service: 'geojs' }, EPH = { ephemeral: true }, NEW = { followsServer: true }, OLD = {}, SET = { environment: { timezone: { mode: 'value', value: 'Europe/Paris' } }, followsServer: true };
  const of = (m, p, s = srv) => { const e = m.environmentOf(p), r = m.resolveEnvironment(e.environment, m.keptExitOf(p, s)); return `${e.byDefault ? 'default' : 'own'}:${(r.told && r.told.timezone) || '-'}/${(r.told && r.told.language) || '-'}`; };
  const rows = [['a conversation\'s own browser', EPH, 'default:Asia/Tokyo/ja-JP'], ['a profile made since then', NEW, 'default:Asia/Tokyo/ja-JP'], ['one that existed', OLD, 'own:-/-'], ['a person\'s zone', SET, 'own:Europe/Paris/-'],
    ['with a proxy', { ...NEW, proxy: 'http://p.example:1' }, 'own:-/-'], ['on a paired machine', { ...NEW, host: 'h-1' }, 'own:-/-'], ['by a paired computer: that one, and nothing of this server', { ...NEW, exitVia: { host: 'h-1', reach: 'public' } }, 'default:-/-'], ['a conversation\'s that a person set back', { ephemeral: true, followsServer: false }, 'own:-/-'],
    ['«Automatic» by a person, no proxy', { environment: { timezone: { mode: 'auto' } } }, 'own:Asia/Tokyo/-'], ['«Automatic» with a proxy', { proxy: 'http://p.example:1', environment: { timezone: { mode: 'auto' } } }, 'own:-/-']];
  const got = rows.map(([w, p]) => [w, of(ENV, p)]), want = rows.map(([w, , r]) => [w, r]);
  ok(J(got) === J(want), 'who follows this server\'s exit, and who does not', got);
  ok(of(ENV, EPH, null) === 'default:-/-' && of(ENV, EPH, { none: true, by: 'person', at: T0 }) === 'default:-/-' && of(ENV, EPH, { ...srv, country: '' }) === 'default:Asia/Tokyo/-', 'nothing known, or cleared by a person: nothing told; a zone alone: no language');
  ok([{ timezone: { mode: 'auto' }, language: { mode: 'auto' } }, { timezone: { mode: 'auto' }, language: { mode: 'auto' }, location: null }].every(ENV.isFollows) && [null, {}, { timezone: { mode: 'auto' } }, { timezone: { mode: 'auto' }, language: { mode: 'value', value: 'ja' } }, { timezone: { mode: 'auto' }, language: { mode: 'auto' }, location: { mode: 'block' } }].every((e) => !ENV.isFollows(e)), 'the dialog\'s own «Automatic» for both, and no word on the place, is no change; anything else is');
  const own = { proxy: 'http://p.example:1', egress: { timezone: 'Europe/Berlin', country: 'DE' }, environment: { timezone: { mode: 'auto' }, language: { mode: 'auto' } } };
  ok(of(ENV, own) === 'own:Europe/Berlin/de-DE', 'a profile\'s own kept exit is its own, whatever this server\'s is');
  const red = MUT.load('src/browser-environment.js', anchored(read('src/browser-environment.js'), '!!p && typeof p === \'object\' && !p.proxy && !p.host &&', '!!p && typeof p === \'object\' && !p.host &&', '② RED'), 'env-proxy');
  ok(of(red, rows[4][1]) === 'default:Asia/Tokyo/ja-JP', 'RED: a rule that forgets the proxy gives a profile behind one the place of this server');
}

// ── the stand-in service, and the asker over it ──
const seen = []; let answer = GEOJS, gate = null, status = 200;
const service = http.createServer(async (q, s) => { seen.push({ url: q.url, raw: q.rawHeaders.slice() }); if (gate) await gate; s.statusCode = status; s.setHeader('Content-Type', 'application/json'); s.end(J(answer)); });
await new Promise((r) => service.listen(0, '127.0.0.1', r));
process.on('exit', () => { try { service.close(); } catch { /* over */ } });
/** the seams: names are looked up here, a judged address is «dialled» at the stand-in */
const net = require('net'), looked = [], dialled = [];
const REAL_CONNECT = net.connect; const PLAIN = (o) => o.socket;
let addresses = [{ address: '8.8.8.8' }];
const seams = () => ({ lookup: async (n) => { looked.push(n); return addresses; }, dial: (h) => { dialled.push(h); return '127.0.0.1'; }, tlsConnect: PLAIN, deadlineMs: 3000 });
net.connect = function (...a) { const o = a[0]; return o && typeof o === 'object' && o.port === 443 && o.host === '127.0.0.1' ? REAL_CONNECT.call(net, { host: '127.0.0.1', port: service.address().port }) : REAL_CONNECT.apply(net, a); };   // (443 on the loopback is nobody's here: the stand-in's own port)
const reset = () => { seen.length = 0; looked.length = 0; dialled.length = 0; answer = GEOJS; gate = null; status = 200; addresses = [{ address: '8.8.8.8' }]; };
const asker = (mod = SE, o = {}) => {
  const w = { state: o.state || {}, set: { ...(o.set || {}) }, at: T0, lines: [], told: 0, held: false, direct: o.direct !== false };
  const x = mod.create({ setting: (k, d, safe) => (w.held ? (safe === undefined ? d : safe) : w.set[k] === undefined ? d : w.set[k]), state: { get: () => w.state, held: () => !!w.unread, put: (p) => { if (w.unread) throw Object.assign(new Error('held'), { code: 'store_unread' }); w.state = { ...w.state, ...p }; }, ...(o.landed ? { landed: () => o.landed(w) } : {}) }, direct: (proxied) => (proxied === undefined ? w.direct : !proxied), changed: () => { w.told++; }, now: () => w.at,
    log: { log: (l) => w.lines.push(l), warn: (l) => w.lines.push(l) }, ...seams(), ...(o.seams || {}) });
  return Object.assign(w, { x });
};

console.log('③ THE ASKER');
if (here('③')) {
  reset(); const w = asker(), r = await w.x.byItself();
  const names = seen[0] ? seen[0].raw.filter((_, i) => i % 2 === 0) : [];
  ok(r.found === true && seen.length === 1 && seen[0].url === '/v1/ip/geo.json' && J(looked) === J(['get.geojs.io']) && J(dialled) === J(['8.8.8.8']) && J(names) === J(['Host', 'Accept', 'User-Agent', 'Connection']) && seen[0].raw[5] === 'exit-check',
    'ONE request, straight from this server: the name looked up once, the judged address dialled, the four short header lines and nothing of this server', { r, looked, dialled, raw: seen[0] && seen[0].raw });
  ok(J(w.state) === J({ lastAskAt: T0, kept: { timezone: 'Asia/Tokyo', country: 'JP', at: T0, by: 'itself', how: 'service', service: 'geojs' }, last: null }) && w.told === 1 && w.lines.length === 1 && !/203\.0\.113|Tokyo|JP/.test(J([w.state.last, w.lines])) && !J(w.state).includes('203.0.113'),
    'kept: the zone, the country, the day, by whom and by which service; the pages hear it; the address stands neither in the record nor in the journal', { state: w.state, lines: w.lines });
  w.at += 3 * DAY; const again = await w.x.byItself(); const next = asker(SE, { state: w.state }); next.at = T0 + DAY - 1; const today = await next.x.byItself(); next.at = T0 + DAY; answer = WHOIS; const later = await next.x.byItself();
  ok(again.why === 'asked' && today.why === 'today' && later.found === true && next.state.kept.timezone === 'Europe/Berlin' && seen.length === 2, 'once in a life of the hub, however long; in the next life not on the same day; then once more, and its own finding is renewed', { again, today, later });

  reset(); status = 503; const f = asker(), rf = await f.x.byItself(); f.at += 5; const rf2 = await f.x.byItself(), f2 = asker(SE, { state: f.state }); f2.at = T0 + 1000; const rf3 = await f2.x.byItself();
  ok(rf.found === false && rf2.why === 'asked' && rf3.why === 'today' && seen.length === 1 && !f.state.kept && f.state.last.code === 'exit_answer_unreadable' && f.told === 1, 'no answer changes nothing and is not asked again in a row: not in this life, not in the next one on the same day; the row learns why', { state: f.state, rf2, rf3 });

  reset(); const q = [];
  for (const [why, o] of [['off', { set: { [X.SERVER_AUTO_KEY]: false } }], ['by_hand', { state: { kept: { timezone: 'Europe/Paris', by: 'person', how: 'typed', at: 1 } } }], ['by_hand', { state: { kept: { none: true, by: 'person', at: 1 } } }], ['not_direct', { direct: false }], ['exit_url_unset', { set: { [X.SERVER_SERVICE_KEY]: 'own' } }]]) { const a = asker(SE, o), before = J(a.state), v = await a.x.byItself(); q.push([v.why === why, J(a.state) === before]); }
  const h = asker(); h.held = true; const rh = await h.x.byItself();
  ok(q.every(([a, b]) => a && b) && rh.why === 'off' && seen.length === 0 && looked.length === 0, 'switched off, a person\'s word (a clear too), a road by a proxy, an own service without its address, settings that cannot be read: nobody is asked, no name looked up, nothing written', { q, rh });

  reset(); const priv = []; for (const a of [[{ address: '10.0.0.7' }], [{ address: '8.8.8.8' }, { address: '169.254.169.254' }], [{ address: '::1' }], []]) { addresses = a; const p = asker(); await p.x.byItself(); priv.push([p.state.kept || null, p.state.last && p.state.last.code]); }
  ok(priv.every(([k, c]) => k === null && c === 'exit_check_refused') && dialled.length === 0 && seen.length === 0, 'a name that answers with an address inside a network, even one beside a public one: nothing is dialled', { priv, dialled });
  addresses = [{ address: '10.0.0.7' }]; const Rp = asker(MUT.load('src/server/server-exit.js', anchored(read('src/server/server-exit.js'), 'all.length && all.every((a) => addressVerdict(a) === null)', 'all.length', '③ RED address'), 'se-private')); await Rp.x.byItself();
  ok(J(dialled) === J(['10.0.0.7']), 'RED: an asker that does not judge the answers dials an address inside the network', dialled);

  // its mark is on disk before anybody is asked
  { reset(); const never = asker(SE, { landed: async () => false }), n1 = await never.x.byItself(), n2 = await never.x.byItself(), quiet = [seen.length, looked.length];
    let home; const slow = asker(SE, { landed: () => new Promise((r) => { home = r; }) }), going = slow.x.byItself(); await until(() => !!home); const waits = [seen.length, looked.length, slow.state.lastAskAt], second = await slow.x.byItself(); slow.x.keep({ timezone: 'Europe/Paris' }); home(true); const s1 = await going;
    const off = asker(SE, { landed: async (w) => { w.set[X.SERVER_AUTO_KEY] = false; return true; } }), o1 = await off.x.byItself(), still = [seen.length, looked.length];
    const rl = asker(MUT.load('src/server/server-exit.js', anchored(read('src/server/server-exit.js'), "if (!(await landed())) return { ask: false, why: 'not_landed' };", '', '③ RED landing'), 'se-landing'), { landed: async () => false }); await rl.x.byItself();
    ok(n1.why === 'not_landed' && n2.why === 'asked' && J(quiet) === '[0,0]' && J(waits) === J([0, 0, T0]) && second.why === 'asked' && s1.why === 'overtaken' && slow.state.kept.timezone === 'Europe/Paris' && o1.why === 'overtaken' && J(still) === '[0,0]' && seen.length === 1,
      'the mark of an ask is on disk before anybody is asked: where it does not land nobody is, in this life; a person\'s word and the switch are looked at once more behind that wait. RED: without it the request goes out all the same', { n1, n2, quiet, waits, second, s1, o1, still, red: seen.length }); }
  { reset(); const back = async (mod) => { const a = asker(mod, { state: { lastAskAt: T0 + 3 * DAY } }), ra = await a.x.byItself(), at = a.state.lastAskAt; a.at = T0 + 3 * DAY + 60000; const on = await a.x.byItself(); return { a, ra, at, on }; }, { a, ra, at, on } = await back(SE), none = seen.length, b = asker(SE, { state: a.state }); b.at = T0 + DAY; const rb = await b.x.byItself(), one = seen.length;
    const r = await back(MUT.load('src/server/server-exit.js', anchored(read('src/server/server-exit.js'), 'state.put({ lastAskAt: now() }); asked = true; }   // a day', 'state.put({ lastAskAt: now() }); }   // a day', '③ RED clock'), 'se-clock'));
    ok(ra.why === 'today' && at === T0 && on.why === 'asked' && none === 0 && rb.found === true && one === 1 && r.on.found === true, 'a last ask that lies ahead of the clock is one of today, and a day later it is over; the clock set forward again asks nobody in that life. RED: without the mark of this life, the second ask of one day goes out', { ra, at, on, rb, red: r.on }); }

  // the road is not this server's own any more: what a service answered rests, a person's own word stands
  { const w = asker(SE, { state: { kept: { timezone: 'Asia/Tokyo', country: 'JP', at: T0, by: 'itself', how: 'service', service: 'geojs' } } }), one = [w.x.inForce(true, true), w.x.inForce(false)], a = w.x.inForce(); w.direct = false; const b = w.x.inForce(), c0 = w.x.view(), listed = w.x.inForce(false); w.x.keep({ timezone: 'Europe/Paris' }); const d = w.x.inForce(); w.x.keep({ clear: true }); const e = w.x.inForce(); w.direct = true; w.x.keep({ auto: true });
    ok(one[0] === null && one[1].timezone === 'Asia/Tokyo' && a.timezone === 'Asia/Tokyo' && b === null && listed === null && c0.kept.timezone === 'Asia/Tokyo' && c0.direct === false && d.timezone === 'Europe/Paris' && e.none === true && w.x.inForce() === null, 'browsers that go out through a proxy now do not show the place this server was found at: it rests, and is still said; a typed one stands for whichever road they take', { a, b, d, e }); }

  // a person's word that comes while the service is still thinking
  const race = async (mod) => { reset(); let open; gate = new Promise((r) => { open = r; }); const p = asker(mod), going = p.x.byItself(); await until(() => seen.length === 1); const k = p.x.keep({ timezone: 'Europe/Paris', country: 'FR' }); open(); const r = await going; return { k: k.ok, why: r.why || null, zone: p.state.kept.timezone, by: p.state.kept.by }; };
  const r1 = await race(SE), r2 = await race(MUT.load('src/server/server-exit.js', anchored(read('src/server/server-exit.js'), "if (overtaken()) return { ask: true, found: false, why: 'overtaken' };", '', '③ RED race'), 'se-race'));
  ok(J(r1) === J({ k: true, why: 'overtaken', zone: 'Europe/Paris', by: 'person' }) && r2.zone === 'Asia/Tokyo', 'a person\'s word that comes while the service still thinks stands. RED: without the second look the answer writes over it', { r1, r2 });

  reset(); const c = asker(), rc = await c.x.check(), empty = J(c.state); answer = { hello: 1 }; const rc2 = await c.x.check(); answer = { timezone: 'Mars/Olympus', country: 'Olympia', ip: '203.0.113.9' }; const rc3 = await c.x.check(); c.direct = false; const rc4 = await c.x.check(); c.direct = true; c.held = true; const rc5 = await c.x.check();
  ok(J(rc) === J({ ok: true, read: { timezone: 'Asia/Tokyo', country: 'JP' }, service: 'geojs' }) && empty === '{}' && J(c.state) === '{}' && J([rc2.code, rc2.kind, rc3.code, rc4.code, rc5.code]) === J(['exit_answer_unreadable', 'json', 'exit_answer_unknown', 'exit_road_not_direct', 'browser_settings_unread']) && seen.length === 3,
    'a person\'s check reads and keeps nothing; what it cannot read is said by its name; a road by a proxy and settings that cannot be read ask nobody', [rc, rc2.code, rc3.code, rc4.code, rc5.code]);
  const kp = c.x.keep({ ...rc.read, how: 'service', service: rc.service }), v1 = c.x.view(), cl = c.x.keep({ clear: true }), after = await c.x.byItself(), au = c.x.keep({ auto: true }), bad = c.x.keep({ timezone: 'JST' });
  c.held = false; const found = await c.x.byItself();
  ok(kp.ok && v1.kept.by === 'person' && v1.kept.how === 'service' && v1.service.name === 'GeoJS' && cl.exit.kept.none === true && after.ask === false && au.exit.kept === null && bad.code === 'exit_timezone_invalid' && found.ask === true, 'Keep is a person\'s word; Clear keeps this server\'s own clock and is not filled again; «Let VibeSpace find it» gives the row back at once', { kp, cl, after, au, found });
}

console.log('④ THE REAL KEEPER');
const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), path.join(ROOT, 'ab-state')), keepers = [];
process.on('exit', () => { for (const k of keepers) { try { k.shutdown?.(); } catch { /* over */ } } fake.reap(); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* the suite's own */ } });
const cdp = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(J({ Browser: 'Chrome/149.0.1.1' })); });
const CDP = await new Promise((r) => cdp.listen(0, '127.0.0.1', () => r(cdp.address().port)));
process.on('exit', () => { try { cdp.close(); } catch { /* over */ } });
// (no /usr/bin on the PATH: a machine with a desktop and a Chrome would start those, and nothing here is about them; the stand-in's `sleep` alone is taken along)
const SYS = path.join(ROOT, 'sys'); fs.mkdirSync(SYS, { recursive: true }); for (const d of ['/usr/bin', '/bin']) { try { if (fs.statSync(path.join(d, 'sleep')).isFile()) { fs.symlinkSync(path.join(d, 'sleep'), path.join(SYS, 'sleep')); break; } } catch { /* the next one */ } }
const HOME = path.join(ROOT, 'home'), KENV = { PATH: `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:${SYS}`, HOME, FAKE_AB_STATE: path.join(ROOT, 'ab-state'), FAKE_AB_CDP_PORT: String(CDP) };
const K = require('../src/server/browser-keeper.js');
const mkK = (tag, o = {}, mod = K) => { const said = [], k = mod.create({ ...socketPlaces(), dataDir: path.join(ROOT, `data-${tag}`), homeDir: HOME, env: () => ({ ...KENV, ...(o.env || {}) }), serverSetting: (x) => (o.settings || {})[x], liveKeys: () => new Set(o.live || []), install: false, tickMs: 3600e3, log: { log() { }, warn() { }, error() { } }, hostKnown: () => false, userTodos: { add: () => ({ id: 'u1' }) },
  broadcast: (m) => said.push(m.type), serverExitSeams: seams(), ...(o.asks === false ? {} : { serverExitBySelf: true }) }); keepers.push(k); return Object.assign(k, { said }); };
const launchOf = (ns) => fake.launches().filter((l) => l.ns === ns).at(-1) || {}, argsOf = (l) => { const a = l && l.config && l.config.args; return Array.isArray(a) ? a.map(String) : String(a || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean); };
const told = (l) => ({ tz: l.tz || null, lang: argsOf(l).filter((a) => /^--(accept-)?lang=/.test(a)) }), JA = { tz: 'Asia/Tokyo', lang: ['--lang=ja-JP', '--accept-lang=ja-JP'] }, NONE = { tz: null, lang: [] };
const recOf = (k, id) => k._reg().profiles.find((x) => x && x.id === id);
if (here('④')) {
  reset(); let open; gate = new Promise((r) => { open = r; });
  const k = mkK('a'), p = k.createProfile({ label: 'New' }), pOld = k.createProfile({ label: 'Existed' }), pSet = k.createProfile({ label: 'Set by a person' });
  delete recOf(k, pOld.id).followsServer; const sv = await k.setEnvironment(pSet.id, { environment: { timezone: null, language: null } });
  await k.start(p.id, { why: 'user' });
  const asked = await until(() => seen.length === 1), whileSilent = k.serverExit.kept(), first = told(launchOf('vs-' + p.id)), marked = Number(JSON.parse(read0(path.join(ROOT, 'data-a', 'browser-profiles.json'))).serverExit?.lastAskAt) || 0;
  ok(recOf(k, p.id).followsServer === true && asked && marked > 0 && whileSilent === null && J(first) === J(NONE), 'the first browser without a proxy is home while the service has not answered yet: it waited for nothing, and shows this machine\'s own clock; the ask stands on disk when the service hears it', { asked, marked, whileSilent, first });
  open(); const home = await until(() => k.serverExit.kept()), at = J(k.serverExit.kept());
  ok(home && k.serverExit.kept().by === 'itself' && k.said.includes('browser-server-exit') && J(told(launchOf('vs-' + p.id))) === J(NONE), 'then it is known, the pages hear it, and the browser that runs is not touched');
  await k.stop(p.id, { why: 'user' }); await k.start(p.id, { why: 'user' }); const second = told(launchOf('vs-' + p.id)), rec = k._reg().browsers[p.id];
  await k.start(pOld.id, { why: 'user' }); await k.start(pSet.id, { why: 'user' });
  ok(J(second) === J(JA) && rec.environment && rec.environment.byDefault === true && rec.environment.applied.timezone === 'Asia/Tokyo' && J(rec.environment.unfollowed) === '[]' && sv.ok && recOf(k, pSet.id).followsServer === false && J([told(launchOf('vs-' + pOld.id)), told(launchOf('vs-' + pSet.id))]) === J([NONE, NONE]) && seen.length === 1,
    'its next start has the zone and the language; a profile that existed, and one a person set to «this machine\'s», start as before; three more starts ask nobody', { second, old: told(launchOf('vs-' + pOld.id)), set: told(launchOf('vs-' + pSet.id)), n: seen.length });
  require('../src/store-writer.js').storeWriter().flushSync();
  const disk = JSON.parse(read0(path.join(ROOT, 'data-a', 'browser-profiles.json'))), row = B.normalizeRegistry(disk).serverExit;
  ok(J(row.kept) === at && !J(disk.serverExit).includes('203.0.113') && !('serverExit' in B.normalizeRegistry({})), 'it is kept in the browsers\' own file, without the address, and a file from before has no such row', row);
  const view = k.list().profiles.find((x) => x.id === p.id), ag = B.agentProfileView(view, {});
  ok(view.followsServer === true && view.serverExit.timezone === 'Asia/Tokyo' && !('serverExit' in ag) && !('followsServer' in ag), 'the person\'s row says what it follows; an agent\'s view names neither');
  for (const x of [p, pOld, pSet]) await k.stop(x.id, { why: 'user' });

  // the dialog opened and saved as it stood: it goes on following
  const same = await k.setEnvironment(p.id, { environment: { timezone: { mode: 'auto' }, language: { mode: 'auto' }, location: null } }), still = recOf(k, p.id).followsServer;
  const kSame = mkK('same', {}, MUT.load('src/server/browser-keeper.js', anchored(read('src/server/browser-keeper.js'), "if (wasDefault && ENV.isFollows(next)) return { ok: true, changed: false, restartNeeded: false, profile: pview(p) };", '', '④ RED same'), 'k-same')), pSame = kSame.createProfile({ label: 'Same' }); await kSame.setEnvironment(pSame.id, { environment: { timezone: { mode: 'auto' }, language: { mode: 'auto' }, location: null } });
  ok(same.ok && same.changed === false && still === true && !recOf(k, p.id).environment && !recOf(kSame, pSame.id).followsServer && !!recOf(kSame, pSame.id).environment, 'its «Environment…» saved as it stood changes nothing. RED: without that look the default has become a person\'s own setting', { same, still });
  // a new life of the hub over the same records, the same day; and a proxy that the person's own browser config names since then
  k.shutdown?.(); require('../src/store-writer.js').storeWriter().flushSync(); reset(); const kb = mkK('a');
  const run = async () => { await kb.start(p.id, { why: 'user' }); const l = told(launchOf('vs-' + p.id)); await kb.stop(p.id, { why: 'user' }); return l; }, r1 = await run();
  const uc = path.join(HOME, '.agent-browser', 'config.json'); fs.mkdirSync(path.dirname(uc), { recursive: true }); fs.writeFileSync(uc, J({ args: driverArgs(), proxy: 'http://127.0.0.1:9' }));
  const r2 = await run(), v2 = kb.serverExit.view(), listed = kb.list().profiles.find((x) => x.id === p.id).serverExit; fs.rmSync(uc); const r3 = await run();
  ok(J(r1) === J(JA) && r2.tz === null && !r2.lang.includes('--lang=ja-JP') && v2.direct === false && v2.kept.timezone === 'Asia/Tokyo' && listed === null && J(r3) === J(JA) && seen.length === 0, 'the next life of the hub on the same day has it still and asks nobody; while the person\'s own browser config names a proxy, a browser does not show the place this server was found at', { r1, r2, r3, n: seen.length });

  // a profile with a proxy: its start asks nobody, and it gets nothing
  reset(); const kp = mkK('proxy'), pp = kp.createProfile({ label: 'Proxied', proxy: 'http://127.0.0.1:9' }); await kp.start(pp.id, { why: 'user' }); await new Promise((r) => setImmediate(r));
  ok(seen.length === 0 && looked.length === 0 && !kp._reg().serverExit, 'the start of a profile with a proxy looks for nothing (the word of 2026-11-17)'); await kp.stop(pp.id, { why: 'user' });
  // a browser that is only attached to, and a vendor's own, do not leave by this server, whatever their record says
  const kv = mkK('others'), pa = kv.createProfile({ label: 'Attached', provider: 'cdp', cdpPort: 9 }), pc = kv.createProfile({ label: 'Theirs' }); recOf(kv, pc.id).provider = 'cloud:kernel'; kv.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
  kv.createProfile({ label: 'Mine' }); const rows = Object.fromEntries(kv.list().profiles.map((x) => [x.label, 'serverExit' in x]));
  ok(!recOf(kv, pa.id).followsServer && rows.Attached === false && rows.Theirs === false && rows.Mine === true, 'a browser that is only attached to and a vendor\'s own are given no place of this server', rows);
  // «not on disk yet» is the keeper's own answer: a data folder that holds its writes asks nobody
  { const W = require('../src/store-writer.js').storeWriter(), real = W.afterLanding, held = async (tag, mod) => { reset(); const kh = mkK(tag, {}, mod), ph = kh.createProfile({ label: 'Held' }); W.afterLanding = function (f, s, o) { return o && o.what === 'a reply waiting on the registry' && String(f).includes(`data-${tag}`) ? Promise.resolve({ landed: false }) : real.call(this, f, s, o); };
      try { await kh.start(ph.id, { why: 'user' }); await until(() => seen.length > 0, 400); } finally { W.afterLanding = real; } await kh.stop(ph.id, { why: 'user' }); return [seen.length, !!(kh._reg().serverExit && kh._reg().serverExit.lastAskAt)]; };
    const h1 = await held('landing'), KS4 = read('src/server/browser-keeper.js'), h2 = await held('landing-red', MUT.load('src/server/browser-keeper.js', anchored(KS4, 'return !!(L && L.landed); } },', 'return true; } },', '④ RED landing'), 'k-landing'));
    ok(J(h1) === J([0, true]) && h2[0] === 1, 'the mark of an ask that does not reach the disk: the keeper says so, and the service hears nothing. RED: a keeper that says yes all the same', { h1, h2 }); }
  // a proxy in the environment: the road is not this server's own
  reset();   // (the red copy above did ask)
  const ke = mkK('envproxy', { env: { HTTPS_PROXY: 'http://127.0.0.1:9' } }), pe = ke.createProfile({ label: 'Env' }); await ke.start(pe.id, { why: 'user' }); const ce = await ke.serverExit.check();
  ok(seen.length === 0 && ce.code === 'exit_road_not_direct' && ke.serverExit.view().direct === false, 'a proxy in this server\'s environment: nobody is asked, by itself or by a press', ce); await ke.stop(pe.id, { why: 'user' });
  // nobody told it to ask
  const kn = mkK('quiet', { asks: false }), pn = kn.createProfile({ label: 'Quiet' }); await kn.start(pn.id, { why: 'user' }); await new Promise((r) => setImmediate(r));
  ok(seen.length === 0 && kn.serverExit.kept() === null, 'a keeper that nobody told to look asks nobody'); await kn.stop(pn.id, { why: 'user' });
}
function read0(f) { return fs.readFileSync(f, 'utf8'); }
const flush = () => require('../src/store-writer.js').storeWriter().flushSync(), MINE = [`--lang=${ENV.machineLanguageTag()}`, `--accept-lang=${ENV.machineLanguageTag()}`], OWN = { tz: null, lang: MINE };
/** one start of a profile → what its browser was told */
const startOf = async (k, id) => { await k.start(id, { why: 'user' }); const l = told(launchOf('vs-' + id)); await k.stop(id, { why: 'user' }); return l; };
if (here('④b')) {
  // A FOLDER THAT BRINGS ITS LOGINS IS NO NEW PROFILE
  const copies = async (tag, mod) => {
    const k = mkK(tag, { asks: false }, mod), old = k.createProfile({ label: 'Old' }), now = k.createProfile({ label: 'Now' }), out = {}, mk = (n) => { const d = path.join(HOME, 'brought', `${tag}-${n}`); fs.mkdirSync(d, { recursive: true }); return d; };
    delete recOf(k, old.id).followsServer; k.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
    out.oldCopy = await startOf(k, (await k.cloneProfile({ label: 'Copy of old', cloneFrom: old.id })).id); out.taken = await startOf(k, k.adoptDirectory({ label: 'Taken in', dir: mk('a') }).profile.id); if (mod) return out;   // (a red copy: the two that must not move)
    out.now = await startOf(k, now.id); const c = await k.cloneProfile({ label: 'Copy of now', cloneFrom: now.id }); out.nowCopy = await startOf(k, c.id);
    await k.setEnvironment(now.id, { environment: { timezone: null, language: null } }); const m = await k.cloneProfile({ label: 'Copy of a person\'s', cloneFrom: now.id }); out.setCopy = await startOf(k, m.id);
    out.takenLater = await startOf(k, k.adoptDirectory({ label: 'Taken in later', dir: mk('b') }).profile.id); return out;
  };
  const want = { oldCopy: NONE, taken: NONE, now: JA, nowCopy: JA, setCopy: OWN, takenLater: NONE }, got = await copies('copies'), KSRC = read('src/server/browser-keeper.js');
  ok(J(got) === J(want), 'a copy goes on as its source: of one that existed, as before; of one that follows, with this server\'s place; of one a person set back, with this machine\'s language said over the one its folder was told. A folder that nobody knows follows nothing and is told nothing, whatever a browser here was told before', got);
  const red = await copies('copies-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, '!legacy && (dir == null || follows === true) && leavesHere(', '!legacy && leavesHere(', '④ RED copies'), 'k-copies'));
  ok(J(red) === J({ oldCopy: JA, taken: JA }), 'RED: a create that does not look whether the folder is new moves the logins of an old profile to another place at once', red);

  // the folder of a conversation's own browser, taken in as a profile: whose it is from then on (主开发 r18748)
  const whose = async (tag, mod, elsewhere = false) => {
    const key = 'bk-00000d51', kt = mkK(tag, { live: [key], asks: false }, mod), own = path.join(ROOT, `data-${tag}`, 'browser-profiles', key), cfg = path.join(ROOT, `${tag}.json`), out = {}; fs.mkdirSync(own, { recursive: true }); fs.writeFileSync(cfg, J({ profile: own }));
    const go = async () => { try { return await kt.ensureEphemeral({ browserKey: key, sessionId: 's-w', envPairs: [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), `AGENT_BROWSER_CONFIG=${cfg}`], sessionName: 'W', variant: 'N' }); } catch (e) { return { code: e.code, says: String(e.message) }; } };
    const x = await go(); out.folder = recOf(kt, x.profile.id).dir === own; const a = kt.adoptDirectory({ label: 'Taken', dir: own }); out.made = a.created === true; const n = fake.launches().length; out.runs = ((await go()).profile || {}).id === x.profile.id && fake.launches().length === n;
    if (elsewhere) {   // a person kept it to somebody else: this conversation has its own browser alone, and no folder for it
      recOf(kt, a.profile.id).grantUse = B.useOfRows([{ door: 'browser-profile', resource: a.profile.id, to: [{ kind: 'conversation', key: 'c-9' }], except: [] }]); await kt.stop(x.profile.id, { why: 'user' });
      if (elsewhere === 'leaving') {   // …and then a person removed that profile, and the drive has not answered yet: the folder is on its way aside, and nothing starts beside it, on it or without it
        const W = require('../src/store-writer.js').storeWriter(), real = W.afterLanding; W.afterLanding = () => new Promise(() => { }); try { kt.setsAside(own, () => { }); const n1 = fake.launches().length; out.leaving = (await go()).code || 'started'; out.begun = fake.launches().length - n1; } finally { W.afterLanding = real; } return out;
      }
      const y = await go(); out.next = y.code || y.startNote || 'started'; out.dir = y.code ? null : recOf(kt, x.profile.id).dir || null; out.named = JSON.parse(read0(cfg)).profile || null; if (y.code) return out; await kt.stop(x.profile.id, { why: 'user' }); const z = await go(); out.again = z.code || z.startNote || 'started'; await kt.stop(x.profile.id, { why: 'user' }); return out;
    }
    await kt.stop(x.profile.id, { why: 'user' }); const m = fake.launches().length, no = await go(); out.next = no.code || 'started'; out.says = String(no.says || '').includes('vibespace-browser use "Taken"'); out.begun = fake.launches().length - m; if (!no.code) { await kt.stop(x.profile.id, { why: 'user' }); return out; }
    await kt.start(a.profile.id, { why: 'user' }); out.its = kt._reg().browsers[a.profile.id].state; await kt.stop(a.profile.id, { why: 'user' });
    // 主开发 r18896: a person removed it and the drive has not answered yet (its landing held): neither its start nor a Resume opens the folder, and nobody is sent to a profile that is going
    const W = require('../src/store-writer.js').storeWriter(), real = W.afterLanding; W.afterLanding = () => new Promise(() => { });
    // somebody else's folder on its way: this start asks nothing of it on the disk (its name is another one)
    const others = path.join(ROOT, `data-${tag}`, 'browser-profiles', 'bk-0000ffff'), rn = fs.realpathSync.native; let looks = 0;   // (the very call by which src/browser-facts.js knows a folder)
    fs.mkdirSync(others, { recursive: true });
    try { kt.setsAside(others, () => { }); fs.realpathSync.native = (x, ...a) => { if (String(x) === others) looks++; return rn(x, ...a); }; try { await go(); } finally { fs.realpathSync.native = rn; } out.looks = looks;
      kt.setsAside(own, () => { }); out.leaving = (await go()).code || 'started'; try { await kt.resumeFor({ browserKey: key, sessionId: 's-w' }); out.resume = 'resumed'; } catch (e) { out.resume = e.code; } } finally { W.afterLanding = real; } return out;
  };
  const wh = await whose('whose'), whRed = await whose('whose-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, "const taken = !B.isLiveBrowser(rec0) && !starting.has(p.id) && onKeptDir(p) ? folderTakenBy(bk) : null,", 'const taken = null,', '④ RED whose folder'), 'k-whose'));
  ok(J(wh) === J({ folder: true, made: true, runs: true, next: 'resume_adopted', says: true, begun: 0, its: 'ready', looks: 0, leaving: 'folder_leaving', resume: 'folder_leaving' }) && whRed.next === 'started' && whRed.begun === 1, 'the conversation\'s own browser goes on while it runs; its next start is refused by name and says which profile to use, and that profile starts on the folder. RED: a second browser on the same logins', { wh, whRed });
  const lvRed = await whose('leaving-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, 'if ([...goingAside.keys()].some((x) => path.basename(x) === path.basename(d) && (B.sameDir(x, d) || F.sameRealDir(x, d) === true))) throw', 'if (goesAside(d) && false) throw', '④ RED a folder that goes'), 'k-leaving'));
  ok(lvRed.leaving === 'resume_adopted' && lvRed.resume === 'resume_adopted' && lvRed.looks > 0, 'RED (not asked whether the folder is on its way aside): both are sent to the profile that is being removed; and by real paths first, somebody else\'s folder is looked at', lvRed);
  const ot = await whose('whose-others', undefined, true), otRed = await whose('whose-others-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, 'without = !!taken && shutOutOf(taken, bk);', 'without = false;', '④ RED no browser left'), 'k-others'), true), KB = require('../src/browser-kept.js');
  ok(J(ot) === J({ folder: true, made: true, runs: true, next: 'kept_folder_taken', dir: null, named: null, again: 'started' }) && otRed.next === 'resume_adopted' && KB.startNoteAnswer('kept_folder_taken').notKept.text.includes('NOT KEPT: the folder it kept its sign-ins in became a browser profile'), 'a person keeps that profile to somebody else: the conversation still has a browser, on no kept folder, and hears that once. RED: refused at its own and at the profile', { ot, otRed });
  const gone = await whose('whose-leaving', undefined, 'leaving'), goneRed = await whose('whose-leaving-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, 'if (!B.isLiveBrowser(rec0) && !starting.has(p.id) && onKeptDir(p)) refuseLeaving(bk);', '', '④ RED not asked first'), 'k-gone'), 'leaving');
  ok(gone.leaving === 'folder_leaving' && gone.begun === 0 && goneRed.leaving !== 'folder_leaving', '…and where that folder is on its way aside, that is asked before whose it is: this conversation too is told that it is leaving, and nothing starts. RED (whose it is, first): another answer', { gone, goneRed });

  // «This machine's», saved on a profile that has a proxy, lasts
  const saved = async (tag, mod) => { const k = mkK(tag, { asks: false }, mod), p = k.createProfile({ label: 'Behind a proxy', proxy: 'http://127.0.0.1:9' }); flush(); const r = await k.setEnvironment(p.id, { environment: { timezone: null, language: null } }); flush(); const d = JSON.parse(read0(path.join(ROOT, `data-${tag}`, 'browser-profiles.json'))).profiles.find((x) => x.id === p.id); return [r.ok, r.changed, d.followsServer === true]; };
  const sv = await saved('proxied-save'), svRed = await saved('proxied-save-red', MUT.load('src/server/browser-keeper.js', anchored(KSRC, 'if (moved) commit(); return { ok: true, changed: moved,', 'return { ok: true, changed: moved,', '④ RED proxied save'), 'k-proxied'));
  ok(J(sv) === J([true, true, false]) && svRed[2] === true, 'a person\'s «this machine\'s» on a profile with a proxy is on disk, so it stands when the proxy goes. RED: without its save the next life of the hub has the old word', { sv, svRed });
}

console.log('⑤ A CONVERSATION\'S OWN BROWSER');
if (here('⑤')) {
  const KEY = 'bk-00000d01', KEY0 = 'bk-00000d00';
  { reset(); let open; gate = new Promise((r) => { open = r; }); const k0 = mkK('conv0', { live: [KEY0] }), pairs0 = B.browserEnvFor({ browserKey: KEY0, variant: B.VARIANTS.N, idleMs: 600000 }), go = () => k0.ensureEphemeral({ browserKey: KEY0, sessionId: 's-0', envPairs: pairs0, sessionName: 'First', variant: 'N' });
    const e0 = await go(), asked = await until(() => seen.length === 1), l0 = told(launchOf(`vs-${KEY0}`)), none = k0.spawnEnvArgs(KEY0); open(); await until(() => k0.serverExit.kept());
    const file = () => argsOf({ config: JSON.parse(read0(k0.configFileFor({ ephemeral: true, pairs: pairs0 }))) }).filter((x) => /lang=/.test(x));
    ok(asked && J(l0) === J(NONE) && none.length === 0 && file().length === 0 && k0.spawnEnvArgs(KEY0).length === 0 && J(k0.spawnEnvArgs('bk-00000d08')) === J(JA.lang), 'a conversation\'s first browser is home while the service is silent; what is found then leaves the running one as it was started, its files too, and the next conversation has it', { l0, file: file() });
    await k0.stop(e0.profile.id, { why: 'user' }); const e1 = await go(), l1 = told(launchOf(`vs-${KEY0}`)), n1 = fake.launches().length;
    k0.shutdown?.(); require('../src/store-writer.js').storeWriter().flushSync(); const k9 = mkK('conv0', { live: [KEY0] }), e2 = await k9.ensureEphemeral({ browserKey: KEY0, sessionId: 's-0', envPairs: pairs0, sessionName: 'First', variant: 'N' }), rec2 = k9._reg().browsers[e2.profile.id], f2 = argsOf({ config: JSON.parse(read0(k9.configFileFor({ ephemeral: true, pairs: pairs0 }))) }).filter((x) => /lang=/.test(x));
    ok(J(l1) === J(JA) && fake.launches().length === n1 && J(f2) === J(JA.lang) && rec2.environment && rec2.environment.applied.timezone === 'Asia/Tokyo' && J(k9.spawnEnvArgs(KEY0)) === J(JA.lang) && seen.length === 1, 'its next start has both; a hub that starts again takes the running one over with the very view it was started with, and starts none', { l1, f2, env: rec2.environment, n: [fake.launches().length, n1] });
    await k9.stop(e2.profile.id, { why: 'user' }).catch(() => { }); }
  reset(); const k = mkK('conv', { live: [KEY] }); k.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
  const bare = B.browserEnvFor({ browserKey: KEY, variant: B.VARIANTS.N, idleMs: 600000 });
  const e = await k.ensureEphemeral({ browserKey: KEY, sessionId: 's-1', envPairs: bare, sessionName: 'Talk', variant: 'N' }), l1 = told(launchOf(`vs-${KEY}`)), r1 = k._reg().browsers[e.profile.id];
  ok(J(l1) === J(JA) && r1.environment && r1.environment.applied.language === 'ja-JP', 'a conversation\'s browser whose spawn named no config: the zone in its environment, the language in the keeper\'s file for it', { l1, env: r1.environment });
  await k.stop(e.profile.id, { why: 'user' }).catch(() => { });
  const BE = require('../src/server/browser-env.js'), be = (mod = BE, o = {}) => mod.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'be-' + (o.tag || 'a')), homeDir: o.home || HOME, serverSetting: () => undefined, log: { log() { }, warn() { }, error() { } }, env: {}, facts: { floor: async () => ({ state: 'ok' }) }, spawnEnvArgs: (key, x) => k.spawnEnvArgs(key, x), ...(o.with || {}) });
  const cfgOf = async (b, key, o = {}) => { const r = await b.envFor({ browserKey: key, ...o }), f = (r.pairs.find((x) => x.startsWith('AGENT_BROWSER_CONFIG=')) || '').slice(21); return { r, args: argsOf({ config: JSON.parse(read0(f)) }) }; }, langs = (a) => a.filter((x) => /lang=/.test(x));
  const KEY2 = 'bk-00000d02', c1 = await cfgOf(be(), KEY2);
  ok(J(langs(c1.args)) === J(JA.lang) && c1.args.at(-1).startsWith('--vibespace-') === true && c1.args.indexOf('--lang=ja-JP') < c1.args.length - 1, 'the config file made at a conversation\'s start carries the language, before the launch\'s own tail', c1.args);
  const k2 = mkK('conv2', { live: [KEY2] }); k2.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
  const e2 = await k2.ensureEphemeral({ browserKey: KEY2, sessionId: 's-2', envPairs: c1.r.pairs, sessionName: 'Talk 2', variant: c1.r.variant }), r2 = k2._reg().browsers[e2.profile.id];
  ok(J(told(launchOf(`vs-${KEY2}`))) === J(JA) && r2.environment.applied.language === 'ja-JP' && !r2.envArgs, 'its browser: the zone in the environment, the language by that file and said as what the file names', { l: told(launchOf(`vs-${KEY2}`)), env: r2.environment });
  const sv = await k2.setEnvironment(e2.profile.id, { environment: { timezone: null, language: null } }), runs = k2.spawnEnvArgs(KEY2); await k2.stop(e2.profile.id, { why: 'user' });
  ok(sv.ok && recOf(k2, e2.profile.id).followsServer === false && J(runs) === J(JA.lang) && J(k2.spawnEnvArgs(KEY2)) === J(MINE) && J(k2.spawnEnvArgs('bk-00000d09')) === J(JA.lang), 'a person who sets that browser back to «this machine\'s» ends it for that conversation alone: from its next start the machine\'s own language is said, for its kept folder was told another', { sv, runs });
  k.serverExit.keep({ clear: true }); const cleared = k.spawnEnvArgs('bk-00000d03'); k.serverExit.keep({ timezone: 'Asia/Tokyo' }); const zoneOnly = k.spawnEnvArgs('bk-00000d03'); k.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP', how: 'service', service: 'geojs' }); const byProxy = k.spawnEnvArgs('bk-00000d03', { user: { proxy: 'http://127.0.0.1:9' } }), straight = k.spawnEnvArgs('bk-00000d03', { user: {} }); k.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
  const kz = mkK('zone'); kz.serverExit.keep({ timezone: 'Asia/Tokyo' });
  ok([cleared, zoneOnly, byProxy].every((a) => J(a) === J(MINE)) && J(straight) === J(JA.lang) && kz.spawnEnvArgs('bk-00000d03').length === 0, 'cleared, a zone alone, or a start whose own config names a proxy: the machine\'s own language is said once another was told here (a kept folder would go on with the old one), and nothing where none ever was', { cleared, zoneOnly, byProxy });
  // the person's own browser config names a language
  fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true }); const uf = path.join(HOME, '.agent-browser', 'config.json'); fs.writeFileSync(uf, J({ args: driverArgs('--accept-lang=fr-FR') }));
  const c3 = await cfgOf(be(BE, { tag: 'user' }), 'bk-00000d04'); fs.rmSync(uf);
  ok(J(langs(c3.args)) === J(['--accept-lang=fr-FR']), 'a language in the person\'s own browser config stands alone', c3.args);
  // the road of a conversation's browser is the one its own file names: a proxy that the person's config had when the conversation started goes on being used
  const roadOf = async (tag, mod, { then = null, today = null, key }) => { const put = (u) => (u ? fs.writeFileSync(uf, J(u)) : fs.rmSync(uf, { force: true })), kr = mkK(tag, { live: [key], asks: false }, mod); kr.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP', how: 'service', service: 'geojs' });
    put(then); const c = await cfgOf(be(BE, { tag, with: { spawnEnvArgs: (x, y) => kr.spawnEnvArgs(x, y) } }), key); put(today); const er = await kr.ensureEphemeral({ browserKey: key, sessionId: 's-r', envPairs: c.r.pairs, sessionName: tag, variant: c.r.variant }), l = told(launchOf(`vs-${key}`)); fs.rmSync(uf, { force: true }); await kr.stop(er.profile.id, { why: 'user' }).catch(() => { }); return { tz: l.tz, lang: langs(c.args) }; };
  const PX = { proxy: 'http://127.0.0.1:9' }, inFile = await roadOf('road-file', undefined, { then: PX, key: 'bk-00000d11' }), straight1 = await roadOf('road-today', undefined, { today: PX, key: 'bk-00000d12' });
  const roadRed = await roadOf('road-red', MUT.load('src/server/browser-keeper.js', anchored(read('src/server/browser-keeper.js'), 'stockEnvFor(p, { proxied: facts.proxied })', 'stockEnvFor(p)', '⑤ RED road'), 'k-road'), { then: PX, key: 'bk-00000d13' });
  ok(J(inFile) === J({ tz: null, lang: [] }) && J(straight1) === J(JA) && roadRed.tz === 'Asia/Tokyo', 'a conversation whose own file still names a proxy shows no place of this server, though the person\'s config names none any more; and one whose file names none does, though that config names one now. RED: judged by the config of today, a browser behind a proxy says this server\'s zone', { inFile, straight1, roadRed });
  // the machine's own language is said only once a browser here was started with another
  { const kt = mkK('told', { live: ['bk-00000d14'], asks: false }); kt.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' }); kt.serverExit.keep({ clear: true }); const never = kt.spawnEnvArgs('bk-00000d15'); kt.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
    const go = async () => { const x = await kt.ensureEphemeral({ browserKey: 'bk-00000d14', sessionId: 's-t', envPairs: B.browserEnvFor({ browserKey: 'bk-00000d14', variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: 'Told', variant: 'N' }), l = told(launchOf('vs-bk-00000d14')); await kt.stop(x.profile.id, { why: 'user' }).catch(() => { }); return l; };
    const had = await go(); kt.serverExit.keep({ clear: true }); const later = kt.spawnEnvArgs('bk-00000d15'); fs.writeFileSync(uf, J({ args: driverArgs('--accept-lang=fr-FR') })); const theirs = await go(); fs.rmSync(uf);
    ok(never.length === 0 && J(had) === J(JA) && J(later) === J(MINE) && J(theirs) === J({ tz: null, lang: ['--accept-lang=fr-FR'] }), 'a country typed and cleared again, with no browser started between, is said to nobody; after one was, the machine\'s own language is, but never over one that the person\'s own browser config names', { never, had, later, theirs }); }
  // …and a language that the person's own browser config names, with both switches, is no word of VibeSpace's: it marks nothing, and it stands for a browser whose time zone alone a person set
  { const FR = ['--lang=fr-FR', '--accept-lang=fr-FR'], own = async (tag, mod) => { const ko = mkK(tag, { live: ['bk-00000d31', 'bk-00000d32'], asks: false }, mod); fs.writeFileSync(uf, J({ args: driverArgs(...FR) }));
      const talks = async (key) => { const c = await cfgOf(be(BE, { tag: `${tag}-${key}`, with: { spawnEnvArgs: (x, y) => ko.spawnEnvArgs(x, y) } }), key), x = await ko.ensureEphemeral({ browserKey: key, sessionId: 's-' + key, envPairs: c.r.pairs, sessionName: key, variant: c.r.variant }), l = told(launchOf(`vs-${key}`)); await ko.stop(x.profile.id, { why: 'user' }).catch(() => { }); return { l, id: x.profile.id }; };
      const one = await talks('bk-00000d31'), marked = !!(ko._reg().serverExit || {}).told; ko._reg().serverExit = { kept: null, lastAskAt: 0, last: null, told: true }; await ko.setEnvironment(one.id, { environment: { timezone: { mode: 'value', value: 'Europe/Paris' }, language: null } });
      const file = langs((await cfgOf(be(BE, { tag: tag + '-again', with: { spawnEnvArgs: (x, y) => ko.spawnEnvArgs(x, y) } }), 'bk-00000d31')).args), q = ko.createProfile({ label: 'Zone alone' }); recOf(ko, q.id).languageTold = true; await ko.setEnvironment(q.id, { environment: { timezone: { mode: 'value', value: 'Europe/Paris' }, language: null } }); const named = await startOf(ko, q.id); fs.rmSync(uf); return { first: one.l, marked, file, named }; };
    const KS5 = read('src/server/browser-keeper.js'), o = await own('own-pair'), rm = await own('own-pair-red1', MUT.load('src/server/browser-keeper.js', anchored(KS5, ' && facts.pair !== ownLanguagePair()) { p.languageTold', ') { p.languageTold', '⑤ RED own pair'), 'k-own-pair')), rl = await own('own-pair-red2', MUT.load('src/server/browser-keeper.js', anchored(KS5, 'const namesNoLanguage = (set, envR) => set.byDefault || !(envR.told && envR.told.language);', 'const namesNoLanguage = (set) => set.byDefault;', '⑤ RED default alone'), 'k-default-alone'));
    ok(J(o) === J({ first: { tz: null, lang: FR }, marked: false, file: FR, named: { tz: 'Europe/Paris', lang: FR } }) && rm.marked === true && rl.file.length === 4 && rl.named.lang.length === 4, 'the person\'s own pair in the browser config is not taken for a word of VibeSpace\'s, and stands wherever the browser itself is set to no language, in a conversation\'s file and at a profile\'s start. RED twice: read as told, and looked for at a default alone (this machine\'s is said behind it, and wins)', { o, marked: rm.marked, file: rl.file, named: rl.named }); }
  // a browser engine has its place by the hand-over alone: the file names the language for the Chrome that may start from it, whatever the default is (主开发 r18976), and the engine's view leaves it out
  { const set = {}, kp = mkK('policy', { settings: set, asks: false }); kp.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' }); const chrome = kp.spawnEnvArgs('bk-00000d16'); set['browser.defaultEngine'] = 'plugin:acme.engine'; const engine = kp.spawnEnvArgs('bk-00000d16'), kr = mkK('policy-red', { settings: set, asks: false }, MUT.load('src/server/browser-keeper.js', anchored(read('src/server/browser-keeper.js'), 'if (view && view.languageOut !== true) return [];', "if (runs ? view : ((p.id ? p.browser : policyChoice()) || {}).kind === 'plugin') return [];", '⑤ RED engine'), 'k-engine-file')); kr.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' }); const engineRed = kr.spawnEnvArgs('bk-00000d16');
    const DC = require('../src/server/browser-display-config.js'), dc = DC.create({ dir: path.join(ROOT, 'dc'), writeJson: (f, o) => fs.writeFileSync(f, J(o)), log: { log() { }, warn() { } } }), base = path.join(ROOT, 'dc-base.json'); fs.writeFileSync(base, J({ args: driverArgs('--accept-lang=fr-FR', ...JA.lang, '--x=1') }));
    const seenBy = (view) => argsOf({ config: JSON.parse(read0(dc.engineFileFor(base, { executablePath: '/opt/engine', ...view }))) }), at = (view) => seenBy(view).filter((x) => /lang=|--x/.test(x));
    ok(J(chrome) === J(JA.lang) && J(engine) === J(JA.lang) && engineRed.length === 0 && J(at({ args: ['--e=1'], languageOut: true })) === J(['--accept-lang=fr-FR', '--x=1']) && J(at({ args: [], languageOut: true })) === J(['--accept-lang=fr-FR', '--x=1']) && at({ args: ['--e=1'] }).includes('--lang=ja-JP'), 'a conversation\'s file names this server\'s language whatever the default engine is, and an engine\'s view of that file leaves VibeSpace\'s two switches out and the person\'s own in. RED: a file that goes by the default of the day names none', { chrome, engine, out: at({ args: ['--e=1'], languageOut: true }), bare: at({ args: [], languageOut: true }), today: at({ args: ['--e=1'] }) }); }
  // …and a conversation's browser that is kept as a profile goes on showing what it showed
  const keptAs = async (tag, mod) => { const ks = ['a', 'b', 'c'].map((x, i) => `bk-00000d2${i}`), kk = mkK(tag, { live: ks, asks: false }, mod), out = {}; kk.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
    for (const [i, [name, env]] of [['follows', undefined], ['setBack', { timezone: null, language: null }], ['own', { timezone: { mode: 'value', value: 'Europe/Paris' } }]].slice(0, mod ? 1 : 3).entries()) {
      const key = ks[i], x = await kk.ensureEphemeral({ browserKey: key, sessionId: 's-' + i, envPairs: B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: name, variant: 'N' }); if (env) await kk.setEnvironment(x.profile.id, { environment: env }); await kk.stop(x.profile.id, { why: 'user' }).catch(() => { });
      const dir = path.join(HOME, '.agent-browser', `kept-${tag}-${i}`); fs.mkdirSync(dir, { recursive: true }); const a = kk.adoptScratch({ label: `Kept ${name}`, scratchDir: dir, createdBy: key }); await a.landing; out[name] = await startOf(kk, a.id); }
    return out; };
  const kept = await keptAs('kept'), keptRed = await keptAs('kept-red', MUT.load('src/server/browser-keeper.js', anchored(read('src/server/browser-keeper.js'), 'createdBy, followsServer: on.follows });', 'createdBy });', '⑤ RED kept'), 'k-kept'));
  ok(J(kept) === J({ follows: JA, setBack: OWN, own: { tz: 'Europe/Paris', lang: MINE } }) && J(keptRed.follows) === J(OWN), 'a conversation\'s browser kept as a profile goes on with this server\'s place, with a person\'s «this machine\'s», or with the zone a person set for it. RED: a record that forgets it moves the sites it has just signed in to back to this machine\'s clock', { kept, keptRed });
  // …and so does the folder that its own agent takes in, in its place: a profile is made for it, and one of a conversation goes on as that browser did
  { const kt = mkK('own-folder', { live: ['bk-00000d41', 'bk-00000d42'], asks: false }); kt.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' }); const out = [];
    for (const [key, env] of [['bk-00000d41', null], ['bk-00000d42', { timezone: { mode: 'value', value: 'Europe/Paris' } }]]) { const x = await kt.ensureEphemeral({ browserKey: key, sessionId: 's-' + key, envPairs: B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: key, variant: 'N' }); if (env) await kt.setEnvironment(x.profile.id, { environment: env }); await kt.stop(x.profile.id, { why: 'user' }).catch(() => { });
      const dir = path.join(HOME, 'own-folder', key); fs.mkdirSync(dir, { recursive: true }); recOf(kt, x.profile.id).dir = dir; const a = kt.adoptDirectory({ label: `Taken ${key}`, dir, createdBy: key }), again = kt.adoptDirectory({ label: 'Once more', dir, createdBy: key }); out.push([a.created, a.profile.id !== x.profile.id, again.created === false && again.profile.id === a.profile.id, await startOf(kt, a.profile.id)]); }
    ok(J(out) === J([[true, true, true, JA], [true, true, true, { tz: 'Europe/Paris', lang: MINE }]]), 'the folder of a conversation\'s own browser, taken in where it lies: a profile of its own, once, with this server\'s place or with what a person set for that conversation', out); }
  const none = await cfgOf(be(BE, { tag: 'none', with: { spawnEnvArgs: () => { throw new Error('planted'); } } }), 'bk-00000d05');
  ok(langs(none.args).length === 0 && none.args.length > 0, 'what cannot be asked names no language, and the conversation has its file all the same');
}

console.log('⑥ THE ROUTES');
if (here('⑥')) {
  const RB = read('src/routes/browser.js'), at = RB.indexOf('const SERVER_EXIT_IS_USERS'), body = RB.slice(at, RB.indexOf('// B-9584 U3 — A PROFILE', at));
  const mk = (bearer) => { const routes = {}, res = () => { const o = { code: 200, body: null, status(c) { o.code = c; return o; }, json(b) { o.body = b; return o; } }; return o; };
    const w = asker(); const tbl = /const EXIT_STATUS = Object\.freeze\((\{[\s\S]*?\})\);/.exec(RB)[1];
    new Function('router', 'refuseHost', 'refuseAgentBearer', 'keeperOr503', 'EXIT_STATUS', 'landedOf', 'FINISHES', 'STATUS', 'fail', body)({ get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } }, () => false, (q, r, e) => { if (!bearer) return false; r.status(403).json({ error: e, code: 'agent_forbidden' }); return true; }, () => ({ serverExit: w.x }), new Function(`return ${tbl}`)(), async () => ({ landed: true }), {}, { store_unread: 503 }, (r, e) => r.status(503).json({ error: e.message, code: e.code }));
    return { w, call: async (n, b) => { const r = res(); await routes[n]({ body: b }, r); return { code: r.code, body: r.body }; }, names: Object.keys(routes) }; };
  reset(); const a = mk(true), refused = []; for (const n of a.names) refused.push((await a.call(n, { timezone: 'Asia/Tokyo' })).code);
  ok(a.names.length === 3 && refused.every((c) => c === 403) && J(a.w.state) === '{}' && seen.length === 0, 'an agent\'s token is refused at all three, and nothing is asked or written', { names: a.names, refused });
  const p = mk(false), U = '/api/browser/server-exit', g = await p.call('GET ' + U), c = await p.call(`POST ${U}/check`), kp = await p.call(`POST ${U}/keep`, { ...c.body.read, how: 'service', service: c.body.service }), bad = await p.call(`POST ${U}/keep`, { country: 'Japan' }), none = await p.call(`POST ${U}/keep`, null);
  p.w.direct = false; const nd = await p.call(`POST ${U}/check`); p.w.unread = true; const hk = await p.call(`POST ${U}/keep`, { country: 'JP' }), hg = await p.call('GET ' + U); p.w.unread = false; p.w.direct = true;
  const u = asker(); u.unread = true; reset(); const ru = await u.x.byItself(); u.unread = false; const ru2 = await u.x.byItself();
  ok(hk.code === 503 && hk.body.code === 'store_unread' && hg.body.exit.unread === true && ru.why === 'failed' && ru2.found === true && seen.length === 1, 'while the browsers\' records cannot be read: a word is refused by that name, the row says so, and nobody is asked by itself; once they read, it is asked', { hk, ru, ru2, n: seen.length });
  ok(g.code === 200 && g.body.exit.kept === null && c.code === 200 && c.body.read.timezone === 'Asia/Tokyo' && kp.body.exit.kept.by === 'person' && J([bad.code, bad.body.code, none.code, none.body.code, nd.code]) === J([400, 'exit_country_code_invalid', 400, 'exit_empty', 409]), 'a person looks, checks and keeps; each refusal by its name and its status', { g: g.code, c: c.code, bad, none, nd: nd.code });
}

console.log('⑦ THE WORDS');
if (here('⑦')) {
  const W = await import(new URL('../src/lib/server-exit-words.js', import.meta.url).href), F = await import(new URL('../src/lib/browser-environment-form.js', import.meta.url).href), EW = await import(new URL('../src/lib/browser-environment-words.js', import.meta.url).href);
  const used = new Set(), T = (k, v) => { used.add(k); return String(k).replace(/\{(\w+)\}/g, (_, n) => (v && v[n] !== undefined ? String(v[n]) : `{${n}}`)); };
  const codes = [...new Set([...read('src/server/server-exit.js').matchAll(/code: '([a-z_]+)'/g), ...read('src/server/browser-exit-check.js').matchAll(/code: '([a-z_]+)'/g), ...read('src/browser-exit.js').matchAll(/code: '(exit_(?:url|answer|country_code|timezone|empty)[a-z_]*)'/g)].map((m) => m[1]).concat('agent_forbidden', 'unavailable', 'error', 'bad-request', 'store_unread', 'store_in_use'))];
  const said = codes.map((c) => [c, W.serverExitWords(c, T, { kind: 'html', detail: 'the far side' })]), unknown = said.filter(([, w]) => !w.known).map(([c]) => c), proxy = said.filter(([, w]) => /profile's (?:own )?proxy|Type the exit by hand/.test(w.text)).map(([c]) => c);
  ok(codes.length >= 16 && !unknown.length && !proxy.length && said.every(([, w]) => !w.text.includes('the far side')), `each of the ${codes.length} codes has the page's own sentence, and none speaks of a profile's proxy`, { unknown, proxy });
  const KS1 = { timezone: 'Asia/Tokyo', country: 'JP', at: T0 - 3 * 3600e3, by: 'itself', how: 'service', service: 'geojs' }; const V = (o) => ({ kept: null, auto: true, service: { id: 'geojs', name: 'GeoJS' }, last: null, direct: true, own: { timezone: 'UTC' }, ...o }), kept = { timezone: 'Asia/Tokyo', country: 'JP', at: T0 - 3 * 3600e3 }, L = (o) => W.serverExitLine(V(o), T, { now: T0, lang: 'en' });
  const lines = { itself: L({ kept: { ...kept, by: 'itself', how: 'service', service: 'geojs' } }), checked: L({ kept: { ...kept, by: 'person', how: 'service', service: 'ipwhois' } }), page: L({ kept: { ...kept, by: 'person', how: 'page' } }), typed: L({ kept: { ...kept, by: 'person', how: 'typed' } }), cleared: L({ kept: { none: true, by: 'person', at: T0 } }), off: L({ auto: false }), road: L({ direct: false }), own: L({ service: { id: 'own', name: '', code: 'exit_url_unset' } }), silent: L({ last: { at: T0 - 60000, service: 'geojs', code: 'exit_check_timeout' } }), waits: L({}), spent: L({ spent: true }), unread: W.serverExitLine(null, T), rests: L({ kept: KS1, direct: false }) };
  ok(new Set(Object.values(lines).map((l) => l.text)).size === 13 && /^Not known yet\. VibeSpace asks again after its own next start/.test(lines.spent.text) && lines.itself.text === 'Japan · Asia/Tokyo. VibeSpace found this by itself: it asked GeoJS, 3 h ago.' && ['itself', 'checked', 'page', 'typed'].every((n) => lines[n].found) && ['cleared', 'off', 'road', 'own', 'silent', 'waits', 'spent', 'unread', 'rests'].every((n) => !lines[n].found) && /^Japan · Asia\/Tokyo\. Found 3 h ago, and not used now/.test(lines.rests.text) && ['off', 'road', 'own', 'silent', 'waits', 'cleared', 'rests'].every((n) => /this server's own clock \(UTC\)/.test(lines[n].text)),
    'the row says what is known, since when and whose word it is; where nothing is known, what browsers show meanwhile and why', lines);
  const srv = { timezone: 'Asia/Tokyo', country: 'JP', at: T0, by: 'itself', how: 'service', service: 'geojs' }, row = { id: 'bp-1', followsServer: true, serverExit: srv }, au = F.autoSaidOf(row), f = F.fieldsOf(row);
  ok(f.timezone.mode === 'auto' && f.language.mode === 'auto' && au.timezone.value === 'Asia/Tokyo' && au.language.value === 'ja-JP' && F.changedFrom(row, f) === false && /this server's exit/.test(EW.autoWords(au.timezone, T)) && /acts as this machine's/.test(EW.autoWords(F.autoSaidOf({ ...row, serverExit: null }).timezone, T)) && F.fieldsOf({ id: 'bp-2' }).timezone.mode === 'machine'
    && !F.autoSaidOf({ proxy: 'http://p.example:1', serverExit: srv }).timezone.value, 'the «Environment…» dialog shows a profile that follows as «Automatic» and says from where; one that existed as this machine\'s; one with a proxy never this server\'s place', { f, au });
  const eng = F.autoSaidOf({ ...row, engineTakesNoPlace: true }); ok([eng.timezone, eng.language].every((x) => !x.value && /takes no time zone or language/.test(EW.autoWords(x, T))), 'a profile on an engine that takes no time zone is promised none', eng);
  // Keep, and the door back to VibeSpace
  const NOW = { timezone: 'Asia/Tokyo', country: 'JP' }, mine = { ...srv, by: 'person' }, answer1 = { ...NOW, service: 'ipwhois' }, sent = [W.keepOf({ now: NOW, kept: srv }), W.keepOf({ now: NOW, kept: srv, read: answer1, how: 'service' }), W.keepOf({ now: NOW, kept: mine }), W.keepOf({ now: NOW, kept: { ...mine, how: 'typed', service: null } }), W.keepOf({ now: { ...NOW, country: 'KR' }, kept: srv, read: answer1, how: 'service' }), W.keepOf({ now: NOW, how: 'page' }), W.keepOf({ now: { timezone: '', country: '' }, kept: { none: true, by: 'person' } })];
  ok(J(sent) === J([{ ...NOW, how: 'service', service: 'geojs' }, { ...NOW, how: 'service', service: 'ipwhois' }, null, null, { timezone: 'Asia/Tokyo', country: 'KR', how: 'typed' }, { ...NOW, how: 'page' }, { timezone: '', country: '', how: 'typed' }]), 'Keep on a place VibeSpace found is sent, with a check or without one, as that service\'s answer; only a person\'s own word, unchanged, is not sent again', sent);
  const WR = await import(new URL('file://' + MUT.write('src/lib/server-exit-words.js', anchored(read('src/lib/server-exit-words.js'), "if (k && k.by === 'person') return null;", 'if (k) return null;', '⑦ RED keep'), 'words-keep')).href); ok(WR.keepOf({ now: NOW, kept: srv }) === null && WR.keepOf({ now: NOW, kept: srv, read: answer1, how: 'service' }) === null, 'RED: closed wherever nothing was changed, a found place that a person keeps is told to nobody');
  const kp2 = asker(SE, { state: { kept: { ...srv }, lastAskAt: 1 } }), kr2 = kp2.x.keep(W.keepOf({ now: NOW, kept: kp2.x.view().kept })), later2 = await kp2.x.byItself();
  ok(kr2.ok && L({ kept: kr2.exit.kept }).text.startsWith('Japan · Asia/Tokyo. Kept by you after a check with GeoJS') && later2.why === 'by_hand', '…and then the row says so, and nothing writes over it by itself', { kr2, later2 });
  // …which row an ask is in: made in this life, made on this day by the one before, or to come
  { const s1 = asker(SE, { landed: async () => false }); const before = s1.x.view().spent; await s1.x.byItself(); const in1 = s1.x.view().spent, s2 = asker(SE, { state: { lastAskAt: T0 - 60000 } }), s3 = asker(SE, { state: { lastAskAt: T0 - DAY } }); ok(J([before, in1, s2.x.view().spent, s3.x.view().spent]) === J([false, true, true, false]), 'the row is told that this day\'s ask is made, whoever heard it: it promises none after the next browser then'); }
  // the settings row: read once a change made here is saved, and at once when it comes from another page
  { const UI = read('src/lib/settings-ui.js'), cut = (s) => { const i = s.indexOf('  _renderServerExitFact(info) {'); return s.slice(i, s.indexOf('\n  }\n', i) + 4); }, rows = Object.freeze(['browser.serverExitAuto', 'browser.serverExitService', 'browser.exitCheckUrl']);
    const drive = async (src) => { let reads = 0; const at = [], state = {}, on = new Map(), saves = new Set(), line = { isConnected: true, style: {} }, st = { on: (p, f) => { if (!on.has(p)) on.set(p, new Set()); on.get(p).add(f); }, off: (p, f) => on.get(p)?.delete(f), onSaveState: (f) => { saves.add(f); return () => saves.delete(f); }, saveStateOf: (p) => state[p] || 'idle' };
      const row = new Function('document', 't', 'deviceLocale', 'readServerExit', 'serverExitLine', 'needDoorButton', 'openServerExitDialog', 'SERVER_EXIT_ROWS', `return ({ ${src} });`)({ createElement: () => line }, (x) => x, () => 'en', async () => { reads++; return { ok: true, exit: {} }; }, () => ({ text: 'said' }), () => ({}), () => { }, rows); row.app = null; row.settings = st; row._renderServerExitFact({ append() { } });
      const tick = async () => { await new Promise((r) => setImmediate(r)); at.push(reads); }, tell = (p) => { for (const f of [...(on.get(p) || [])]) f(); }; await tick();
      tell(rows[0]); state[rows[0]] = 'pending'; await tick(); state[rows[0]] = 'saving'; await tick(); state[rows[0]] = 'saved'; for (const f of [...saves]) f(rows[0], 'saved'); await tick();   // this page's own change
      tell(rows[1]); await tick(); tell(rows[2]); await tick(); line.isConnected = false; tell(rows[1]); await tick(); return [...at, saves.size, [...on.values()].reduce((n, s) => n + s.size, 0)]; };
    const d1 = await drive(cut(UI)), d2 = await drive(anchored(cut(UI), 'for (const p of SERVER_EXIT_ROWS) this.settings.on?.(p, heard);', '', '⑦ RED other page'));
    ok(J(d1) === J([1, 1, 1, 2, 3, 4, 4, 0, 0]) && J(d2.slice(0, 7)) === J([1, 1, 1, 2, 2, 2, 2]), 'the settings row reads again behind its own save, and at once at a change from another page, of the switch, the service and its address; a row that is gone listens no more. RED: a row that hears its own page alone', { d1, d2 }); }
  const off = (o) => W.offersOwnAsk(V({ kept: mine, ...o })); ok(J([off({}), off({ auto: false }), off({ direct: false }), off({ service: { id: 'own', code: 'exit_url_unset' } }), off({ kept: srv }), off({ kept: null }), W.offersOwnAsk(null)]) === J([true, false, false, false, false, false, false]), '«Let VibeSpace find it» is offered over a person\'s word, and only where it would ask');
  const DLG = read('src/lib/server-exit-dialog.js'); ok(/keepOf\(\{ now: now\(\), kept: view && view\.kept, read, how \}\)/.test(DLG) && /onGlobal\?\.\(onMsg\)/.test(DLG) && /offGlobal\?\.\(onMsg\)/.test(DLG) && !/setTimeout\(read/.test(read('src/lib/settings-ui.js')), 'the dialog asks these two, and hears what is kept meanwhile; the settings row waits on no clock'); for (const m of DLG.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) used.add(m[1].replace(/\\'/g, "'"));
  const missing = []; for (const l of ['zh', 'ja']) { const d = read(`src/lib/i18n-${l}.js`); for (const k of used) if (!d.includes(`  ${J(k)}:`)) missing.push(`${l}: ${k}`); }
  ok(used.size > 45 && !missing.length, `each of the ${used.size} sentences used here stands in Chinese and in Japanese`, missing);
}

console.log('⑧ THE WIRING');
if (here('⑧')) {
  const WI = read('src/server/mounts-plugins-wiring.js'), KS = read('src/server/browser-keeper.js'), SC = read('src/lib/settings-schema.js');
  ok(/\n      serverExitBySelf: !process\.env\.VIBESPACE_SKIP_AGENT_HOOKS,/.test(WI) && /serverExitBySelf = false/.test(KS) && (KS.match(/serverExit\.byItself\(\)/g) || []).length === 1, 'the hub\'s own wiring says yes, a throwaway hub and every other keeper no; one place begins it');
  ok(/'browser\.serverExitAuto': \{\n    type: 'boolean', default: true,/.test(SC) && /'browser\.serverExitService': \{\n    type: 'enum', default: 'geojs',/.test(SC) && X.SERVICE_IDS.every((id) => SC.includes(`{ value: '${id}', label:`)), 'the switch is on and the service is named in the settings, each with the very values the rules know');
}
ok(J(met) === J(Object.keys(SECTIONS)) && new Set(Object.values(SECTIONS)).size === 2 && Object.values(SECTIONS).includes(PART), `the two halves of this suite cover its sections, each in one of them (this one: ${PART})`, { met, PART });
for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { label: 'controls: ' })) ok(c.pass, c.name, c.detail);
report();
process.exit(process.exitCode || 0);
