#!/usr/bin/env node
// A BROWSER PROFILE GOES OUT BY A PAIRED COMPUTER, THE LENDING (row B-1c15, 主开发 r18555, r18607): the network of a machine lent to a browser profile, over the real pieces of the road:
//   the profile's forwarder (src/server/egress-proxy.js) → this hub's end with a pair of the profile's own (src/exit-proxy.js) → the machine's door (src/agentd/socks-door.js) → a listener of this suite.
//   ① the road stands, and the machine is told how far   ② two profiles by one machine   ③ the right is taken away   ④ the machine sleeps and comes back, for a browser and for a conversation   ⑤ what is refused, by its name   ⑥ who may   ⑦ the profile's own word
// In-process: loopback sockets alone; the machine, its link and its name lookups are stand-ins. REDS: one guard taken out of a copy by a string-exact edit, judged on what its own leg reads.
import { anchored, scratch } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const EXITS = 'src/exit-proxy.js', MC = mutantCopies('exit-profile', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), cutOf = (from, to, tag) => MC.load(EXITS, anchored(read(EXITS), from, to, `${tag}: ${EXITS}`), tag).ExitProxyManager;
const { ExitProxyManager } = require('../src/exit-proxy.js'), E = require('../src/exit-reach.js'), D = require('../src/agentd/socks-door.js'), Egress = require('../src/server/egress-proxy.js'), GM = require('../src/grant-model.js'), GS = require('../src/server/grants-store.js');
const turn = () => new Promise((r) => setImmediate(r)), comes = async (is, ms = 10000) => { const end = Date.now() + ms; while (!is() && Date.now() < end) await turn(); return !!is(); };

const target = await new Promise((yes) => { const s = net.createServer((c) => { c.on('error', () => { }); c.on('data', (b) => c.write(Buffer.concat([Buffer.from('site:'), b]))); }); s.listen(0, '127.0.0.1', () => yes({ s, port: s.address().port })); });
const ELSE = [{ address: '192.0.2.9', cidr: '192.0.2.9/24' }], EVERYONE = { use: { mode: 'everyone' }, run: { mode: 'nobody', ask: false } };

/** A PAIRED MACHINE: its agent opens the real door, and closes what a link had as that link ends (src/agentd/agentd.js). `sleep` / `wake`: the link goes, another one comes · `fails`: what its agent answers in place of a door */
function machine(id, name, { exit = EVERYONE, fails = null } = {}) {
  const m = { id, name, deviceId: `dev-${id}`, transport: 'dial', online: true, exit, link: { n: 1 }, doors: new Map(), told: [], closed: [], asked: 0, fails, gate: null };
  const device = () => ({
    async connect() { return m.link; },
    async serveSocks({ reach = null, by } = {}) {
      m.told.push([reach, by && by.kind ? by.kind : String(by || '')]); if (m.gate) await m.gate; if (m.fails) throw Object.assign(new Error('no door'), { code: m.fails });
      const s = D.create({ reach, lookup: async () => [{ address: '127.0.0.1', family: 4 }], ...(reach === null ? {} : { own: () => ELSE, verdict: () => null, from: async () => '' }), connect: () => net.connect(target.port, '127.0.0.1') }), socks = new Set(); s.on('connection', (c) => { socks.add(c); c.on('close', () => socks.delete(c)); });
      const port = await new Promise((yes) => s.listen(0, '127.0.0.1', () => yes(s.address().port))); m.doors.set(port, { s, socks, link: m.link, reach }); return { port, ...(reach === null ? {} : { reach }) };
    },
    async unserveSocks(port) { m.closed.push(m.doors.has(port)); const d = m.doors.get(port); if (d) { d.s.close(); m.doors.delete(port); } return { closed: true }; },
    async tcpForward(port) {
      m.asked++; if (!m.doors.has(port)) throw new Error('connect ECONNREFUSED');
      const sock = net.connect(port, '127.0.0.1'), h = { onData: null, onClose: null, write: (b) => sock.write(b), close: () => sock.destroy() }; sock.on('data', (b) => h.onData?.(b)); sock.on('close', () => h.onClose?.()); sock.on('error', () => { }); return h;
    },
  });
  m.device = async () => { if (!m.online) throw new Error(`device "${name}" is offline`); return device(); };
  m.drop = () => { for (const [p, d] of m.doors) { d.s.close(); for (const c of d.socks) c.destroy(); m.doors.delete(p); } };
  m.sleep = () => { m.online = false; m.drop(); }; m.wake = () => { m.link = { n: m.link.n + 1 }; m.online = true; };
  return m;
}
let hubs = 0;
/** A HUB with these machines → the manager, its lists in the real store, and a profile's browser: `goes(id)` sends one request of it through its forwarder → what the site said, or how the forwarder refused */
function hub(machines, { Of = ExitProxyManager, sessions = new Map() } = {}) {
  const dir = scratch(`exit-profile-${++hubs}`); fs.mkdirSync(dir, { recursive: true }); const grants = GS.create({ dataDir: dir }); grants.seed(GM.rowsOfHosts(machines).rows);
  const h = { machines, held: false, lines: [], outs: new Map() }, rec = (id) => { const m = machines.find((x) => x.id === id); if (!m) throw new Error('host not found'); return m; };
  const hosts = { list: () => machines.map((m) => ({ id: m.id, name: m.name, transport: m.transport, deviceId: m.deviceId, online: m.online })), get: (id) => { if (h.held) throw Object.assign(new Error('unread'), { code: 'hosts-unread' }); return rec(id); }, held: () => h.held, unreadWords: () => 'the machines cannot be read', dialOnline: (dev) => machines.some((m) => m.deviceId === dev && m.online), deviceBounded: (id) => rec(id).device() };
  h.ex = new Of({ hosts, grants, log: (l) => h.lines.push(l), sessionsMap: () => sessions, dataDir: dir }); h.grants = grants;
  h.lend = (id, m, o = {}) => h.ex.lendProfile(id, { hostId: m.id, reach: 'public', by: 'system:test', ...o }).then((r) => r.reach, (e) => e.code);
  h.out = async (id) => { if (!h.outs.has(id)) { const px = Egress.create({ allow: () => ({ allow: true }), upstream: () => h.ex.profileUpstream(id), log: { log() { }, warn() { } } }); await px.listen({ port: 0 }); h.outs.set(id, px); } return h.outs.get(id); };
  h.opens = async (id) => { const px = await h.out(id), c = net.connect(px.port(), '127.0.0.1'), o = { c, got: '', gone: false }; c.on('data', (b) => { o.got += b.toString('latin1'); }); c.on('error', () => { }); c.on('close', () => { o.gone = true; }); c.write(`CONNECT shop.example:443 HTTP/1.1\r\nHost: shop.example:443\r\n\r\n`); await comes(() => o.got.includes('\r\n\r\n') || o.gone); o.stands = o.got.startsWith('HTTP/1.1 200'); return o; };
  h.says = async (o, word) => { if (!o.stands) return ''; o.c.write(word); await comes(() => o.got.endsWith(`site:${word}`) || o.gone); return o.got.endsWith(`site:${word}`) ? `site:${word}` : ''; };
  h.goes = async (id, word = 'ahoy') => { const o = await h.opens(id), r = o.stands ? await h.says(o, word) : (/\((\w+)\)\s*$/.exec(o.got) || [])[1] || o.got.split('\r\n')[0]; o.c.destroy(); return r; };
  h.ends = async () => { for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); for (const px of h.outs.values()) await px.close({ cut: true }).catch(() => { }); for (const m of machines) m.drop(); };
  return h;
}

console.log('— ① the road stands, and the machine is told how far it goes');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), before = await h.goes('shop'), lent = await h.lend('shop', m), r = [await h.goes('shop'), await h.goes('shop', 'again')];
  ok(before === 'exit_not_open' && lent === 'public' && same(r, ['site:ahoy', 'site:again']) && same(m.told, [['public', 'system:test']]) && m.doors.size === 1, 'a request of the browser comes out at the machine, through a door that was asked for public addresses alone; before it was lent, nowhere', { before, lent, r, told: m.told });
  const up = h.ex.profileUpstream('shop'), bare = await new Promise((yes) => { const c = net.connect(up.port, '127.0.0.1', () => c.write(Buffer.from([5, 1, 0]))); c.once('data', (b) => { yes([...b]); c.destroy(); }); c.on('error', () => yes('gone')); });
  ok(same(bare, [5, 255]) && up.auth.user.startsWith('b') && up.auth.pass.length === 36, 'its loopback port takes nobody without the pair', bare);
  const odd = [await h.lend('other', m, { reach: null }), await h.lend('other', m, { reach: '' }), await h.lend('other', m, { reach: 'everything' })]; ok(same(odd, ['bad-reach', 'bad-reach', 'bad-reach']) && m.told.length === 1, 'without one of the two words nothing is lent, and no machine is asked: none said would be the open door', odd);
  const wide = await h.lend('shop', m, { reach: 'network' }); await comes(() => m.closed.length === 1); ok(wide === 'network' && same(m.told.map((x) => x[0]), ['public', 'network']) && same(m.closed, [true]) && m.doors.size === 1 && await h.goes('shop') === 'site:ahoy', 'the other word is another door, and the first one is closed on the machine', { told: m.told, closed: m.closed });
  const again = await h.lend('shop', m, { reach: 'network' }); ok(again === 'network' && m.told.length === 2, 'lent already: nothing is asked again');
  h.ex.endProfile('shop'); await comes(() => m.closed.length === 2); ok(m.doors.size === 0 && await h.goes('shop') === 'exit_not_open' && h.ex.profilesBy('mac').length === 0, 'its browser ends: the door goes, and nothing goes out'); await h.ends();
}

console.log('— ② two profiles by one machine');
{
  const m = machine('mac', 'MacBook'), h = hub([m]); await Promise.all([h.lend('shop', m), h.lend('wiki', m)]); const a = await h.opens('shop'), b = await h.opens('wiki'), both = [await h.says(a, 'one'), await h.says(b, 'two')];
  ok(same(both, ['site:one', 'site:two']) && m.told.length === 1 && h.ex.profileUpstream('shop').auth.user !== h.ex.profileUpstream('wiki').auth.user && same(h.ex.profilesBy('mac'), [{ profileId: 'shop', reach: 'public' }, { profileId: 'wiki', reach: 'public' }]), 'one door for both, a pair for each', { both, told: m.told });
  h.ex.endProfile('shop'); await comes(() => a.gone); ok(a.gone && !b.gone && await h.says(b, 'still') === 'site:still' && m.doors.size === 1, 'one ends: its connections are cut, the other\'s stand and the door too'); await h.ends();
  // two ask at once, and one of them has lost the right by the time the door stands
  const race = async (Of) => { const m2 = machine('mac', 'MacBook'), h2 = hub([m2], { Of }); let go; m2.gate = new Promise((y) => { go = y; }); const l = Promise.all([h2.lend('late', m2, { stands: () => false }), h2.lend('wiki', m2)]); await comes(() => m2.told.length > 0); go(); const r = await l, w = await h2.goes('wiki'); await h2.ends(); return [...r, w]; };
  const r1 = await race(), r2 = await race(cutOf('way.creds.size || way.waits || !way.server', 'way.creds.size || !way.server', 'closed-under-the-other')); ok(same(r1, ['exit_taken', 'public', 'site:ahoy']) && r2[2] !== 'site:ahoy', 'the right was taken while the door was opened: that one is refused, and the other goes (RED, the door closed with the first: the other stands at a closed one)', { r1, r2 });
}

console.log('— ③ the right is taken away');
{
  const taken = async (Of, how) => { const m = machine('mac', 'MacBook'), h = hub([m], { Of }); let may = true; await h.lend('shop', m, { stands: () => may }); const o = await h.opens('shop'), first = await h.says(o, 'one'); may = false; const out = how === 'rejudge' ? h.ex.rejudgeAll('task-groups') : null, next = await h.goes('shop'), cut = o.gone || await comes(() => o.gone, 300); may = true; const later = await h.goes('shop'), back = await h.lend('shop', m), then = await h.goes('shop'); await h.ends(); return { first, next, cut, later, back, then, out: out && out.profiles }; };
  const t1 = await taken(ExitProxyManager, 'rejudge'), t2 = await taken(ExitProxyManager, 'request');
  ok(same(t1, { first: 'site:one', next: 'exit_taken', cut: true, later: 'exit_taken', back: 'public', then: 'site:ahoy', out: [{ profileId: 'shop', hostId: 'mac', why: 'exit_taken' }] }), 'as a list or a Task Group changes: the open connection is cut at once, the next request hears why, it does not come back by itself, and lent anew it goes', t1);
  ok(t2.next !== 'site:ahoy' && t2.cut && t2.later === 'exit_taken' && t2.then === 'site:ahoy', 'and nobody has to say so: the next connection asks', t2);
  const t3 = await taken(cutOf("if (!may) this.endProfile(c.profileId, 'exit_taken'); return may; };", 'return true; };', 'asked-once'), 'request'); ok(t3.next === 'site:ahoy' && !t3.cut, 'RED (asked at the start alone): it goes on after the right is gone', t3);
  const m = machine('mac', 'MacBook'), n = machine('pi', 'Pi'), h = hub([m, n]); await h.lend('shop', m); await h.lend('wiki', n); h.held = true; const quiet = h.ex.rejudgeAll('hosts'); h.held = false; const goes = await h.goes('shop'); h.ex.onMachineUnpaired('mac'); const gone = await h.goes('shop'), other = await h.goes('wiki'); h.machines.splice(0, 1);
  ok(quiet.profiles === undefined && goes === 'site:ahoy' && gone === 'exit_unpaired' && other === 'site:ahoy' && await h.lend('shop', m) === 'exit_unpaired', 'a machine that is unpaired: said so; a list of machines that cannot be read takes nothing away', { quiet, goes, gone, other }); await h.ends();
}

console.log('— ④ the machine sleeps, and comes back');
{
  const LINK = ['        if (await linkOf(d) !== door.link) await opens();\n', ''], m = machine('mac', 'MacBook'), h = hub([m]); await h.lend('shop', m); const o = await h.opens('shop'); m.sleep(); const asleep = await h.goes('shop'), start = await h.lend('wiki', m), cut = await comes(() => o.gone);
  m.wake(); const three = await Promise.all([h.goes('shop', 'a'), h.goes('shop', 'b'), h.goes('shop', 'c')]);
  ok(asleep === 'exit_asleep' && start === 'exit_asleep' && cut && same(three, ['site:a', 'site:b', 'site:c']) && m.told.length === 2, 'asleep: a request hears so, and so does a start; back again, the next requests go with no press, and its door is opened once for all of them', { asleep, start, three, told: m.told }); await h.ends();
  const slept = async (Of) => { const m2 = machine('mac', 'MacBook'), h2 = hub([m2], { Of }); await h2.lend('shop', m2); m2.sleep(); m2.wake(); const r = await h2.goes('shop'); await h2.ends(); return r; }, red = await slept(cutOf(...LINK, 'the-door-of-before')); ok(red !== 'site:ahoy', 'RED (the door of the link before is asked for): nothing goes, though the machine is back', red);
  // the same road for a conversation (vibespace-exit use)
  const S = { name: 'agent', backend: 'claude', claudeSessionId: 'c-1' }, used = async (Of) => { const m3 = machine('mac', 'MacBook'), h3 = hub([m3], { Of, sessions: new Map([['w1', S]]) }), u = new URL((await h3.ex.use(S, 'w1', 'mac')).url.replace('socks5h:', 'http:')); h3.ex.profileUpstream = () => ({ scheme: 'socks5', host: '127.0.0.1', port: Number(u.port), auth: { user: u.username, pass: u.password } }); const r = [await h3.goes('x')]; m3.sleep(); m3.wake(); r.push(await h3.goes('x')); await h3.ex.stop('mac'); await h3.ends(); return [r, m3.told.map((x) => x[0])]; };
  const u1 = await used(ExitProxyManager), u2 = await used(cutOf(...LINK, 'the-door-of-before-lent')); ok(same(u1, [['site:ahoy', 'site:ahoy'], [null, null]]) && u2[0][0] === 'site:ahoy' && u2[0][1] !== 'site:ahoy', 'a network that a conversation borrowed goes on as well, with no word said to the machine, as ever (RED: dead until every borrower had let go)', { u1, u2 });
}

console.log('— ⑤ what is refused, by its name');
{
  const no = async (fails) => { const m = machine('mac', 'MacBook', { fails }), h = hub([m]), r = [await h.lend('shop', m), h.ex._ways.size, h.ex._lent.size]; m.fails = null; r.push(await h.lend('shop', m)); await h.ends(); return r; };
  const r = { old: await no('host_needs_daemon'), unsure: await no('no-interfaces'), off: await no('op-not-allowed'), broke: await no('EPIPE') };
  ok(same(r, { old: ['exit_old_agent', 0, 0, 'public'], unsure: ['exit_unsure', 0, 0, 'public'], off: ['op_not_allowed', 0, 0, 'public'], broke: ['exit_failed', 0, 0, 'public'] }), 'an agent too old for the word, one that cannot say what is its own, one whose person forbade it, a link that broke: each by its name, nothing is left of it, and the next try goes', r);
  ok(E.PROFILE_EXIT_WHY.every((c) => { const t = E.profileExitText(c, { machine: 'MacBook' }); return t.length > 40 && (c === 'exit_unpaired' || t.includes('"MacBook"')); }) && new Set(E.PROFILE_EXIT_WHY.map((c) => E.profileExitText(c, { machine: 'MacBook' }))).size === E.PROFILE_EXIT_WHY.length, 'a sentence for each, that names the computer');
}

console.log('— ⑥ who may');
{
  const m = machine('mac', 'MacBook', { exit: { use: { mode: 'only', who: [{ kind: 'session', id: 'claude:c-1' }, { kind: 'group', id: 'G' }] }, run: { mode: 'nobody', ask: false } } }), h = hub([m]), v = (f) => { const x = h.ex.useVerdictFor('mac', f); return x.ok ? x.via : x.code; }, door = (s, id = 'w') => { const x = E.exitVerdict(h.ex.access('mac'), 'use', h.ex.ctxFor(s, id)); return x.ok ? x.via : x.code; };
  const said = [v({ conversationKeys: ['c-1'] }), v({ conversationKeys: ['c-2'], groupIds: ['G'] }), v({ conversationKeys: ['c-2'] }), v({ conversationKeys: ['c-2'], groupsUnreadable: true })];
  ok(same(said, ['session', 'group', 'not_granted', 'groups_unreadable']) && door({ mode: 'chat', backend: 'claude', claudeSessionId: 'c-1' }) === said[0] && door({ mode: 'chat', backend: 'claude', claudeSessionId: 'c-2' }) === said[2], 'the machine\'s own list decides, by the verdict that vibespace-exit asks', said); await h.ends();
}
console.log('— ⑦ the profile\'s own word: never «no proxy» for one that names a computer');
{
  const B = require('../src/browser-profiles.js'), N = (v) => { const r = B.normalizeExitVia(v); return r.ok ? r.value : r.code; }, V = (p, o) => { const r = B.proxyLaunchVerdict({ label: 'Shop', provider: 'chromium', ...p }, o); return r.ok ? r.via || r.proxy : r.code; }, VIA = { host: 'mac', reach: 'public' };
  ok(same([N(null), N(undefined), N(''), N({ host: 'mac' }), N({ host: 'mac', reach: 'network', more: 1 })], [null, null, null, VIA, { host: 'mac', reach: 'network' }]) && ['mac', [], {}, { host: '' }, { host: 'local' }, { host: 'a b' }, { host: 'mac', reach: '' }, { host: 'mac', reach: null }, { host: 'mac', reach: 'all' }].every((v) => N(v) === 'exit_unusable'), 'a computer by its id and how far, public alone where nothing is said of it; anything else is refused, never read as none');
  const seen = [V({ exitVia: VIA }, { via: true }), V({ exitVia: VIA }), V({ exitVia: VIA, proxy: 'http://proxy.example.test:3128' }, { via: true }), V({ exitVia: VIA, host: 'm-1' }, { via: true }), V({ exitVia: VIA, provider: 'cloud:browserbase' }, { via: true }), V({ exitVia: 'mac' }, { via: true }), V({ exitVia: { host: 'mac', reach: 'all' } }, { via: true }), V({ exitVia: false }, { via: true }), V({ exitVia: null }), V({})];
  ok(same(seen, [VIA, 'exit_by_computer', 'exit_unusable', 'exit_off_machine', 'exit_cloud_browser', 'exit_unusable', 'exit_unusable', 'exit_unusable', null, null]), 'the start\'s verdict: whoever does not know this road is refused, and so are a value that cannot be read and one beside a proxy: none of them starts a browser that goes out by this machine', seen);
  const F = 'src/browser-profiles.js', R = MC.load(F, anchored(read(F), '  if (p && p.exitVia !== undefined && p.exitVia !== null) return exitViaVerdict(p, via);', '  ', 'the exit unread'), 'exit-unread'); ok(R.proxyLaunchVerdict({ exitVia: VIA }).ok === true && R.proxyLaunchVerdict({ exitVia: VIA }).proxy === null, 'RED (its exit is not read): «no proxy», and the browser would go out by this machine');
}
target.s.close();
report();
