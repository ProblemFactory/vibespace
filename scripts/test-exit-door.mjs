#!/usr/bin/env node
// A PAIRED MACHINE AS A BROWSER'S EXIT, THE AGENT'S PART (row B-1c15, 主开发 r18555): how far the machine's network door goes, and what the machine says of its time zone and language.
//   ① which address may be reached, by the word said at the open   ② a name is looked up once and every answer is judged   ③ the address judged is the one connected to, over real sockets
//   ④ what is refused, and the door with no word is the one of before   ⑤ the zone and the language, asked now   ⑥ the hub's half: an older agent is never told the word, an answer that does not say it back is closed
// In-process: the REAL door (src/agentd/socks-door.js) between a SOCKS client and two listeners of this suite's own loopback, its resolver and its rule a stand-in where a scene needs an address nobody may ask. One node is started, for the zone.
// REDS: one guard taken out of a copy by a string-exact edit, judged on what its own leg reads. The real agent: scripts/test-agentd-socks.mjs.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const DOOR = 'src/agentd/socks-door.js', LOCALE = 'src/agentd/locale-facts.js', CLIENT = 'src/agentd/client.js', MC = mutantCopies('exit-door', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const cutOf = (rel, from, to, tag) => MC.load(rel, anchored(read(rel), from, to, `${tag}: ${rel}`), tag);
const D = require('../src/agentd/socks-door.js'), L = require('../src/agentd/locale-facts.js'), { DeviceManager } = require('../src/agentd/client.js'), DA = require('../src/device-acts.js');

console.log('— ① which address may be reached');
{
  const own = [['192.168.7.7', 24], ['fd00::7', 64], ['198.41.0.4', 24], ['2606:4700:1:2::10', 64]].map(([address, w]) => ({ address, cidr: `${address}/${w}` })), may = (ip, reach) => D.reachVerdict(ip, reach, own) === null, row = (l, reach) => l.map((ip) => may(ip, reach));
  const OUT = ['1.1.1.1', '2606:4700::1111', '::ffff:1.1.1.1'], NEAR = ['192.168.7.1', '10.0.0.9', '172.16.3.4', '100.64.0.9', 'fd00::1', '::ffff:192.168.7.1'], SELF = ['127.0.0.1', '127.8.8.8', '0.0.0.0', '169.254.169.254', '::1', '::', 'fe80::1', '::ffff:127.0.0.1', '::ffff:169.254.169.254', '64:ff9b::7f00:1'], MINE = [...own.map((x) => x.address), '::ffff:192.168.7.7', '::ffff:c0a8:707'], BESIDE = ['198.41.0.9', '::ffff:198.41.0.9', '2606:4700:1:2::1', '2606:4700:1:2:aaaa::1'], OFF = ['198.41.1.9', '2606:4700:1:3::1'];
  const all = (n, v) => Array(n).fill(v);
  ok(same(row(OUT, 'public'), all(3, true)) && same(row(NEAR, 'public'), all(6, false)) && same(row(SELF, 'public'), all(10, false)), 'public: public addresses, none of its own network, never the machine or the link', { out: row(OUT, 'public'), near: row(NEAR, 'public'), self: row(SELF, 'public') });
  ok(same(row(OUT, 'network'), all(3, true)) && same(row(NEAR, 'network'), all(6, true)) && same(row(SELF, 'network'), all(10, false)), 'network: its own network too, and still never the machine or the link', { out: row(OUT, 'network'), near: row(NEAR, 'network'), self: row(SELF, 'network') });
  ok(same([...row(MINE, 'public'), ...row(MINE, 'network')], all(12, false)), 'an address of the machine\'s own interfaces is the machine, a public one too, however it is spelled', { public: row(MINE, 'public'), network: row(MINE, 'network') });
  ok(!may('1.1.1.1', 'everything') && !may('1.1.1.1', null) && !may('no address', 'public') && !may('', 'network'), 'a word it does not know, and what is no address, reach nothing');
  ok(same(row(BESIDE, 'public'), all(4, false)) && same(row(BESIDE, 'network'), all(4, true)) && same(row(OFF, 'public'), all(2, true)), 'public: nor a public address inside the network of an interface (at home every device may have one); the wider word reaches it, and the next network is the world', { beside: row(BESIDE, 'public'), off: row(OFF, 'public') });
  ok(D.reachVerdict('1.1.1.1', 'public', [{ address: '9.9.9.9', cidr: '9.9.9.9/0' }, { address: '9.9.9.9', cidr: null }, { address: '2606::1', cidr: '2606::1/3' }]) === null && D.reachVerdict('2606:4700::1111', 'public', [{ address: '2001:db8::1', cidr: '2001:db8::1/0' }]) === null, 'a width that no network of a site has does not shut the world out');
  const R = cutOf(DOOR, '  if (own.some((x) => keyOf(x.address) === key)) return `${ip} is this machine`;\n', '', 'own-forgotten'); ok(R.reachVerdict('198.41.0.4', 'network', own) === null && R.reachVerdict('192.168.7.7', 'network', own) === null, 'RED (its interfaces are not asked): a page comes to a service that a firewall keeps for the machine');
  const N = cutOf(DOOR, "  return reach === 'public' && own.some((x) => within(ip, x.cidr)) ? `${ip} is in this machine's own network` : null;", '  return null;', 'beside-forgotten'); ok(N.reachVerdict('2606:4700:1:2::1', 'public', own) === null, 'RED (their networks are not asked): a page comes to the router by its public address');
}

console.log('— ② a name is looked up once, and every answer is judged');
const A = (address, family = address.includes(':') ? 6 : 4) => ({ address, family }), names = (table) => { const asked = []; return { asked, lookup: async (n) => { asked.push(n); const r = table[n]; if (!r) throw Object.assign(new Error('no'), { code: 'ENOTFOUND' }); return r; } }; };
{
  const T = { 'site.example': [A('1.1.1.1'), A('2606:4700::1111')], 'mixed.example': [A('1.1.1.1'), A('192.168.7.1')], 'router.lan': [A('192.168.7.1')], 2130706433: [A('127.0.0.1')], '0177.0.0.1': [A('127.0.0.1')], 'none.example': [], 'idle.example': [A('172.17.0.1')] }, FAR = async () => '192.0.2.1', ask = async (host, reach, Of = D, from = FAR) => { const n = names(T), v = await Of.judged(host, reach, { lookup: n.lookup, own: () => [], from }); return [v.ok ? v.addresses.map((a) => a.address) : v.code, n.asked.length]; };
  ok(same(await ask('site.example', 'public'), [['1.1.1.1', '2606:4700::1111'], 1]) && same(await ask('1.1.1.1', 'public'), [['1.1.1.1'], 0]) && same(await ask('[2606:4700::1111]', 'public'), [['2606:4700::1111'], 0]), 'a public name: all its answers, asked once; an address is asked of nobody');
  ok(same(await ask('mixed.example', 'public'), [D.REFUSED, 1]) && same(await ask('router.lan', 'public'), [D.REFUSED, 1]) && same(await ask('router.lan', 'network'), [['192.168.7.1'], 1]) && same(await ask('2130706433', 'network'), [D.REFUSED, 1]) && same(await ask('0177.0.0.1', 'public'), [D.REFUSED, 1]), 'one answer inside its network refuses the whole name; a router is reached by the wider word alone; the loopback written as a number or in another base, by neither');
  ok(same(await ask('nobody.example', 'public'), [D.UNKNOWN_HOST, 1]) && same(await ask('none.example', 'public'), [D.UNKNOWN_HOST, 1]) && same(await ask('', 'network'), [D.UNKNOWN_HOST, 0]), 'a name with no address, and no name at all, are unknown (an empty one would mean the machine itself)');
  const R = cutOf(DOOR, '  for (const a of all) { const why', '  for (const a of all.slice(0, 1)) { const why', 'first-alone'); ok(same(await ask('mixed.example', 'public', R), [['1.1.1.1', '192.168.7.1'], 1]), 'RED (the first answer alone is judged): the address inside the network is handed on');
  const SELF = async (a) => a.address, no6 = async (a) => (a.family === 6 ? null : '192.0.2.1'), none = async () => null;
  ok(same(await ask('idle.example', 'network'), [['172.17.0.1'], 1]) && same(await ask('idle.example', 'network', D, SELF), [D.REFUSED, 1]) && same(await ask('172.17.0.1', 'network', D, SELF), [D.REFUSED, 0]), 'an address this machine would speak to FROM that very address is its own, though no interface names it (a bridge without a link)');
  ok(same(await ask('site.example', 'public', D, no6), [['1.1.1.1'], 1]) && same(await ask('site.example', 'public', D, none), [D.UNKNOWN_HOST, 1]), 'an answer there is no way to is not handed on, and does not refuse the others: a machine without IPv6 opens such a site; none left: unknown');
  const Q = cutOf(DOOR, "  if (self) return { ok: false, code: REFUSED, why: `${self.address} is this machine` };\n", '', 'speaks-from-itself'); ok(same(await ask('idle.example', 'network', Q, SELF), [['172.17.0.1'], 1]), 'RED (not asked where it would speak from): the machine is reached by the address of its idle bridge');
  const got = []; D.handsOut([A('1.1.1.1'), A('2606:4700::1111')])('x', { all: true }, (e, l) => got.push(l.length)); D.handsOut([A('1.1.1.1'), A('2606:4700::1111')])('x', { family: 6 }, (e, a, f) => got.push(a, f)); D.handsOut([A('1.1.1.1')])('x', { family: 6 }, (e) => got.push(e.code)); D.handsOut([A('1.1.1.1')])('x', {}, (e, a, f) => got.push(a, f));
  ok(same(got, [2, '2606:4700::1111', 6, 'ENOTFOUND', '1.1.1.1', 4]), 'a connection is handed those answers in each form a runtime asks for', got);
}

/** a listener of this suite that says who it is and gives back what it hears */
const says = (who, host) => new Promise((yes, no) => { const heard = { n: 0 }, s = net.createServer((c) => { heard.n++; c.on('error', () => { }); c.write(`${who}:`); c.on('data', (b) => c.write(b)); }); s.once('error', no); s.listen(0, host, () => yes({ s, heard, port: s.address().port })); });
const listening = (s) => new Promise((yes) => s.listen(0, '127.0.0.1', () => yes(s.address().port)));
const soon = (ms) => new Promise((r) => setTimeout(r, ms));
/** a SOCKS client: asks for `host`, by name or by address → [the reply's code, what it heard then]. `cmd`: another command than CONNECT · `early`: its first words go out with the ask · `held`: they go out behind it, while the
 *  name is still being looked up (`asked`: a promise of that moment, `go`: lets the lookup answer) · `cut`: the ask goes out in two pieces, so many bytes first · one that hears nothing more for 600 ms says so */
const through = (port, host, to, { cmd = 1, early = false, held = null, cut = 0 } = {}) => new Promise((yes) => {
  const c = net.connect(port, '127.0.0.1'), v4 = /^\d+\.\d+\.\d+\.\d+$/.test(host), name = Buffer.from(host, 'utf8'); let got = Buffer.alloc(0), step = 0, code = null, t = null;
  const ask = Buffer.concat([Buffer.from([5, cmd, 0, v4 ? 1 : 3]), v4 ? Buffer.from(host.split('.').map(Number)) : Buffer.concat([Buffer.from([name.length]), name]), Buffer.from([to >> 8, to & 255])]), end = (more = '') => { clearTimeout(t); yes([code, got.toString('latin1') + more]); };
  const asks = async () => { if (cut) { c.write(ask.subarray(0, cut)); await soon(25); c.write(ask.subarray(cut)); return; } c.write(early ? Buffer.concat([ask, Buffer.from('ahoy')]) : ask); if (held) { await held.asked; c.write('ahoy'); await soon(25); held.go(); } }, hush = () => { clearTimeout(t); t = setTimeout(() => { end('(nothing more)'); c.destroy(); }, 600); };
  c.on('connect', () => { c.setNoDelay(true); c.write(Buffer.from([5, 1, 0])); hush(); }); c.on('error', () => end()); c.on('close', () => end());
  c.on('data', (b) => { hush(); got = Buffer.concat([got, b]); if (step === 0 && got.length >= 2) { got = got.subarray(2); step = 1; asks(); } if (step === 1 && got.length >= 10) { code = got[1]; got = got.subarray(10); step = 2; if (code === 0 && !early && !held) c.write('ahoy'); } if (step === 2 && got.toString('utf8').endsWith('ahoy')) c.end(); });
});
const open = async (over, Of = D) => { const s = Of.create(over); return { s, port: await listening(s) }; };

console.log('— ③ the address judged is the one connected to');
// two listeners on ONE port number, at two addresses of the loopback: which one answers says which address was reached. The rule of this scene holds the first for public and the second for the machine's network; where the machine would speak from is really asked (from 127.0.0.1 to either)
const here = await says('here', '127.0.0.1'), one = await says('one', '127.0.0.2').catch(() => null), two = one && await new Promise((yes) => { const heard = { n: 0 }, s = net.createServer((c) => { heard.n++; c.on('error', () => { }); c.write('two:'); c.on('data', (b) => c.write(b)); }); s.once('error', () => yes(null)); s.listen(one.port, '127.0.0.3', () => yes({ s, heard })); });
const RULE = (ip) => (ip === '127.0.0.2' ? null : `${ip} is inside`), turns = () => { const l = [[A('127.0.0.2')], [A('127.0.0.3')]], asked = []; return { asked, lookup: async (n) => { asked.push(n); return l[Math.min(asked.length, 2) - 1]; } }; };
if (!two) console.log('  · SKIP ③: the other addresses of the loopback cannot be listened on here');
else {
  const t = turns(), d = await open({ reach: 'public', lookup: t.lookup, verdict: RULE }), r = await through(d.port, 'turns.example', one.port); d.s.close();
  ok(same(r, [0, 'one:ahoy']) && t.asked.length === 1 && two.heard.n === 0, 'a name that points elsewhere at the second look: it is looked up once, and the first answer is where the bytes go', { r, asked: t.asked.length });
  const t2 = turns(), d2 = await open({ reach: 'public', lookup: t2.lookup, verdict: RULE }), r2 = await through(d2.port, 'turns.example', one.port, { early: true }); d2.s.close();
  /** …and what it sends in a piece of its own while the name is being looked up */
  const holds = async (Of) => { let told, go; const asked = new Promise((y) => { told = y; }), gate = new Promise((y) => { go = y; }), d = await open({ reach: 'public', verdict: RULE, lookup: async () => { told(); await gate; return [A('127.0.0.2')]; } }, Of), r = await through(d.port, 'slow.example', one.port, { held: { asked, go } }); d.s.close(); return r; };
  const h1 = await holds(D), h2 = await holds(cutOf(DOOR, '        c.pause();   // (what', '        // (what', 'reads-on'));
  ok(same(r2, [0, 'one:ahoy']) && same(h1, [0, 'one:ahoy']), 'what the client sent before the way was open is not lost: beside its ask, and behind it while the name is looked up', { r2, h1 });
  ok(same(h2, [0, 'one:(nothing more)']), 'RED (its socket is read on meanwhile): the words are gone', h2);
  const AGAIN = ['dial({ host, port, lookup: handsOut(v.addresses) }, (at) => keys.has(keyOf(at)));', 'const again = seams.lookup; dial({ host, port, lookup: (n, o, cb) => { again(n).then((l) => (o.all ? cb(null, l) : cb(null, l[0].address, l[0].family))); } }, (at) => keys.has(keyOf(at)));'];
  const t3 = turns(), d3 = await open({ reach: 'public', lookup: t3.lookup, verdict: RULE }, cutOf(DOOR, ...AGAIN, 'looks-again')), r3 = await through(d3.port, 'turns.example', one.port); d3.s.close();
  ok(same(r3, [D.REFUSED, '']) && t3.asked.length === 2, 'the other end is held against the answers once more: a runtime that looked the name up again is cut before a byte passes', { r3, asked: t3.asked.length });
  const t4 = turns(), BOTH = MC.load(DOOR, anchored(anchored(read(DOOR), ...AGAIN, 'looks again'), '        if (holds && !holds(up.remoteAddress)) {', '        if (false) {', 'and nobody holds it against them'), 'looks-again-unheld'), d4 = await open({ reach: 'public', lookup: t4.lookup, verdict: RULE }, BOTH), r4 = await through(d4.port, 'turns.example', one.port); d4.s.close();
  ok(same(r4, [0, 'two:ahoy']), 'RED (looked up a second time, and not held against the first): the bytes go to the address inside', r4);
}

console.log('— ④ what is refused, and the door with no word');
{
  const tried = [], connect = (o) => { tried.push(o.host); return net.connect(o); }, n = names({ 'home.example': [A('127.0.0.1')] }), at = async (over, Of, hosts = ['127.0.0.1', 'home.example', 'nobody.example']) => { const d = await open({ connect, lookup: n.lookup, ...over }, Of), l = []; for (const h of hosts) l.push(await through(d.port, h, here.port)); d.s.close(); return l; };
  const shut = [[D.REFUSED, ''], [D.REFUSED, ''], [D.UNKNOWN_HOST, '']], pub = await at({ reach: 'public' }), near = await at({ reach: 'network' });
  ok(same(pub, shut) && same(near, shut) && tried.length === 0, 'by either word the machine itself is refused, by its address and by a name, before anything is connected', { pub, near, tried });
  const own1 = await open({ reach: 'network', lookup: n.lookup, own: () => [], verdict: () => null, connect }), o1 = await through(own1.port, 'home.example', here.port); own1.s.close();
  ok(same(o1, [D.REFUSED, '']) && tried.length === 0, 'the system is really asked where it would speak from: an address that nothing else names as the machine\'s own is refused', o1);
  const wide = await open({}), w = [await through(wide.port, '127.0.0.1', here.port), await through(wide.port, 'localhost', here.port), await through(wide.port, '127.0.0.1', here.port, { cmd: 2 })]; wide.s.close();
  ok(same(w[0], [0, 'here:ahoy']) && w[1][0] === 0 && w[2][0] === 7, 'opened with no word it goes where the machine goes, as ever; and CONNECT alone', w);
  let threw = null; try { D.create({ reach: 'everything' }); } catch (e) { threw = e.code; } ok(threw === 'bad-reach', 'a word it does not know is refused by name, never served as the open door', threw);
  const R = cutOf(DOOR, 'if (reach === null) { dial(', 'if (true) { dial(', 'word-unread'), r = await at({ reach: 'public' }, R, ['127.0.0.1']); ok(same(r[0], [0, 'here:ahoy']), 'RED (the word is not read): a page behind this exit reaches the machine itself', r[0]);
}
{
  // An ask that comes in pieces is waited for, and whatever is thrown in the handling of a lent connection ends that connection, never the agent (主开发 r18565, r18568)
  const d = await open({}), whole = [], N = 4 + 1 + 'localhost'.length + 2; for (let at = 1; at < N; at++) whole.push((await through(d.port, 'localhost', here.port, { cut: at }))[0]); d.s.close(); ok(whole.length === 15 && whole.every((x) => x === 0), 'an ask by name in two pieces, cut at each of its places, is read whole', whole);
  /** a door over connections whose start throws where `host` is asked for → [what each of three asks heard, what its log said, whether this process would have fallen] */
  const BAD = 'throws.example', trips = async (Of, over = {}) => {
    const log = [], falls = []; const hear = (e) => falls.push(e.code || e.name); process.on('uncaughtException', hear);
    const x = await open({ log: (l) => log.push(l), connect: (o) => { if (o.host === BAD) throw Object.assign(new Error('no such thing'), { code: 'EODD' }); return net.connect(o); }, ...over }, Of), heard = [await through(x.port, BAD, here.port), await through(x.port, BAD, here.port), await through(x.port, over.reach ? 'home.example' : '127.0.0.1', here.port)];
    x.s.close(); process.removeListener('uncaughtException', hear); return [heard, log, falls];
  };
  const [h, l, f] = await trips(D), narrow = await trips(D, { reach: 'network', own: () => [], verdict: () => null, from: async () => '', lookup: async () => [A('127.0.0.1')] });
  ok(same(h, [[null, ''], [null, ''], [0, 'here:ahoy']]) && f.length === 0 && l.length === 1 && l[0].includes('(EODD)') && !l[0].includes(BAD), 'one that cannot be handled is closed, the next is served, the process stands; the log says it once, by its code, and names no place', { h, l, f });
  ok(same(narrow[0], [[null, ''], [null, ''], [0, 'here:ahoy']]) && narrow[1].length === 1 && narrow[2].length === 0, 'the same behind a lookup, by either word', narrow);
  const BARE = ['    const safe = (f) => (...a) => { try { return f(...a); } catch (e) { fell(e); } };', '    const safe = (f) => f;'], [, , f2] = await trips(cutOf(DOOR, ...BARE, 'nothing-catches')); ok(f2.length === 2 && f2[0] === 'EODD', 'RED (nothing catches): the process that holds the door falls, at each', f2);
  const B = await open({}, cutOf(DOOR, 'if (buf.length < 5) return; const l = buf[4];', 'const l = buf[4];', 'not-waited')), pieces = []; for (let at = 1; at < N; at++) pieces.push((await through(B.port, 'localhost', here.port, { cut: at }))[0]); B.s.close(); ok(pieces.some((x) => x === null) && pieces.some((x) => x === 0), 'RED (a piece is not waited for): such an ask is not answered', pieces);
  // …and an end that breaks in the middle of its words was followed by an answer of the door
  const breaks = net.createServer((c) => { c.on('error', () => { }); c.write('half'); c.on('data', () => c.resetAndDestroy()); }), to = await listening(breaks), at = async (Of) => { const x = await open({}, Of), r = await through(x.port, '127.0.0.1', to); x.s.close(); return r; };
  const cut1 = await at(D), cut2 = await at(cutOf(DOOR, 'if (stands) { try { c.destroy(); } catch { } } else refuse(0x05);', 'refuse(0x05);', 'answers-late')); breaks.close();
  ok(same(cut1, [0, 'half']) && cut2[0] === 0 && cut2[1].startsWith('half\x05\x05'), 'a connection that breaks is cut, and nothing of the door stands among its words (RED: ten bytes of an answer behind them)', { cut1, cut2 });
}
here.s.close(); if (one) one.s.close(); if (two) two.s.close();

console.log('— ⑤ the time zone and the language, asked now');
{
  const started = [], run = (out) => async (bin, args) => { started.push(bin); return typeof out === 'function' ? out(bin, args) : out; }, none = async () => { throw Object.assign(new Error('none'), { code: 'ENOENT' }); };
  const real = await L.localeNow({ env: { ...process.env, TZ: 'Asia/Tokyo', LANG: 'ja_JP.UTF-8', LC_ALL: '', LC_MESSAGES: '' }, platform: 'linux', read: none }), here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  ok(same(real, { timezone: 'Asia/Tokyo', language: 'ja-JP' }) && here !== 'Asia/Tokyo', 'a program started now says the zone that holds now, whatever this long-running one began with', { real, here });
  const S = cutOf(LOCALE, 'said = JSON.parse(await run(node, [\'-e\', ASK], { env, timeout: ASK_MS })) || {};', 'const o = Intl.DateTimeFormat().resolvedOptions(); said = { z: o.timeZone, l: o.locale };', 'asks-itself'), stale = await S.localeNow({ env: { ...process.env, TZ: 'Asia/Tokyo' }, platform: 'linux', read: none });
  ok(stale.timezone === here, 'RED (asked of the process that runs already): the zone it began with', stale);
  const J1 = J({ z: 'Europe/Berlin', l: 'de-DE' }), mac = await L.localeNow({ env: {}, platform: 'darwin', node: 'node', run: run((bin) => (bin === 'node' ? J1 : '(\n    "zh-Hant-TW",\n    "en-US"\n)\n')) }), win = await L.localeNow({ env: { LANG: 'fr_FR' }, platform: 'win32', node: 'node', run: run(J1) });
  ok(same(mac, { timezone: 'Europe/Berlin', language: 'zh-Hant-TW' }) && same(win, { timezone: 'Europe/Berlin', language: 'de-DE' }), 'a Mac says the first of its languages, Windows the runtime\'s answer', { mac, win });
  const file = (text) => L.localeNow({ env: { LANG: 'C.UTF-8' }, platform: 'linux', node: 'node', run: run(J1), read: async (f) => { if (f === '/etc/default/locale') return text; throw Object.assign(new Error('none'), { code: 'ENOENT' }); } });
  ok((await file('# a comment\nLANG="pt_BR.UTF-8"\n')).language === 'pt-BR' && (await file('LANG=C.UTF-8\n')).language === null, 'a login told nothing: the system\'s own file; «C» is no language');
  const broken = await L.localeNow({ env: {}, platform: 'linux', node: 'node', run: run(''), read: none }), odd = await L.localeNow({ env: {}, platform: 'linux', node: 'node', run: run(J({ z: 'x'.repeat(65) })), read: none });
  ok(same(broken, { timezone: null, language: null }) && odd.timezone === null, 'what is not known is null, never a guess', { broken, odd });
  ok(same(['ja_JP.UTF-8', 'de_DE@euro', 'zh_Hant_TW', 'en', 'C', 'POSIX', 'en_US_POSIX', '', null, 'x y'].map(L.tagOf), ['ja-JP', 'de-DE', 'zh-Hant-TW', 'en', null, null, null, null, null, null]), 'one tag of what a system writes');
}

console.log('— ⑥ the hub\'s half');
{
  /** a link to an agent that names `caps` and answers `gives` */
  const hub = (caps, gives) => { const sent = []; return { sent, connect: async () => ({ info: { capabilities: caps } }), _request: async (p) => { sent.push(p); return p.op === 'unserve-socks' ? { closed: true } : gives(p); }, unserveSocks: DeviceManager.prototype.unserveSocks }; };
  const go = async (h, o, Of = DeviceManager) => Of.prototype.serveSocks.call(h, { by: 'system:test', ...o }).then((r) => r.port, (e) => e.code), ops = (h) => h.sent.map((p) => [p.op, p.reach ?? p.port ?? null]);
  const knows = hub(['socks-reach'], (p) => ({ port: 7, reach: p.reach })), older = hub([], () => ({ port: 7 })), quiet = hub(['socks-reach'], () => ({ port: 7 })), plain = hub([], () => ({ port: 7 }));
  ok(same([await go(knows, { reach: 'public' }), ops(knows)], [7, [['serve-socks', 'public']]]) && same([await go(plain, {}), ops(plain)], [7, [['serve-socks', null]]]), 'an agent that knows the word is told it, and says it back; with no word asked, nothing new is sent to anybody', { knows: ops(knows), plain: ops(plain) });
  ok(same([await go(older, { reach: 'public' }), ops(older)], ['host_needs_daemon', []]), 'an older agent is never told the word (it would drop it, and serve the open door)', ops(older));
  ok(same([await go(quiet, { reach: 'public' }), ops(quiet)], ['host_needs_daemon', [['serve-socks', 'public'], ['unserve-socks', 7]]]), 'one that does not say it back is closed again, and nothing is handed on', ops(quiet));
  const R = cutOf(CLIENT, '    if (reach && r.reach !== reach) {', '    if (false) {', 'echo-unread'), q2 = hub(['socks-reach'], () => ({ port: 7 })); ok(await go(q2, { reach: 'public' }, R.DeviceManager) === 7, 'RED (its answer is not read): an open door is handed on as a narrow one');
  const said = (caps, answer) => { const h = hub(caps, () => answer); return DeviceManager.prototype.localeFacts.call(h).then((r) => [r, h.sent.length], (e) => [e.code, h.sent.length]); };
  ok(same(await said(['locale-facts'], { timezone: 'Asia/Tokyo', language: 'ja-JP', id: 3 }), [{ timezone: 'Asia/Tokyo', language: 'ja-JP' }, 1]) && same(await said(['locale-facts'], { timezone: 5, language: 'x'.repeat(65) }), [{ timezone: null, language: null }, 1]) && same(await said([], {}), ['host_needs_daemon', 0]), 'the zone and the language are taken by their shape; an older agent is not asked');
  const line = (reach) => DA.summaryOf({ op: 'serve-socks', ...(reach ? { reach } : {}) }); ok(line() === 'a SOCKS5 proxy on its loopback' && line('public').endsWith('to public addresses alone') && line('network').endsWith('never to itself') && DA.layerOf({ op: 'locale-facts' }) === 'read', 'the line of the act says how far, and the question is a read', [line(), line('public'), line('network')]);
}
report();
