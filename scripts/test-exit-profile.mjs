#!/usr/bin/env node
// A BROWSER PROFILE GOES OUT BY A PAIRED COMPUTER, THE LENDING (row B-1c15, 主开发 r18555, r18607): the network of a machine lent to a browser profile, over the real pieces of the road:
//   the profile's forwarder (src/server/egress-proxy.js) → this hub's end with a pair of the profile's own (src/exit-proxy.js) → the machine's door (src/agentd/socks-door.js) → a listener of this suite.
//   ① the road stands, and the machine is told how far   ② two profiles by one machine   ③ the right is taken away   ④ the machine sleeps and comes back, for a browser and for a conversation   ⑤ what is refused, by its name   ⑥ who may   ⑦ the profile's own word
// In-process: loopback sockets alone; the machine, its link and its name lookups are stand-ins. REDS: one guard taken out of a copy by a string-exact edit, judged on what its own leg reads.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { comes, hub, machine, target } from './lib/exit-world.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const EXITS = 'src/exit-proxy.js', MC = mutantCopies('exit-profile', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), cutOf = (from, to, tag) => MC.load(EXITS, anchored(read(EXITS), from, to, `${tag}: ${EXITS}`), tag).ExitProxyManager;
const { ExitProxyManager } = require('../src/exit-proxy.js'), E = require('../src/exit-reach.js');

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
  // one profile asked for twice at once (an attach, and a page's request behind a restart): one pair, and it goes
  const twice = async (Of) => { const m3 = machine('mac', 'MacBook'), h3 = hub([m3], { Of }); let go; m3.gate = new Promise((y) => { go = y; }); const l = Promise.all([h3.lend('shop', m3), h3.lend('shop', m3)]); await comes(() => m3.told.length > 0); go(); const r = await l, g = [await h3.goes('shop')]; g.push(await h3.lend('shop', m3), await h3.goes('shop')); const n = m3.doors.size; await h3.ends(); return [...r, ...g, n]; };
  const w1 = await twice(), w2 = await twice(cutOf(`      { const l = lent(); if (l) return l; }   // (asked twice at once: the other one was first, and its connections stand)\n      this.endProfile(id);`, '      way.waits--; this.endProfile(id); way.waits++;', 'the-first-taken-down')); ok(same(w1, ['public', 'public', 'site:ahoy', 'public', 'site:ahoy', 1]) && w2[2] !== 'site:ahoy', 'one profile lent twice at the same moment: it goes, by one door (RED, the second takes the first one\'s down and stands at a closed door)', { w1, w2 });
  // two ask at once, and one of them has lost the right by the time the door stands
  const race = async (Of) => { const m2 = machine('mac', 'MacBook'), h2 = hub([m2], { Of }); let go; m2.gate = new Promise((y) => { go = y; }); let n = 0; const l = Promise.all([h2.lend('late', m2, { stands: () => n++ === 0 }), h2.lend('wiki', m2)]); await comes(() => m2.told.length > 0); go(); const r = await l, w = await h2.goes('wiki'); await h2.ends(); return [...r, w]; };
  const r1 = await race(), r2 = await race(cutOf('way.creds.size || way.waits || !way.server', 'way.creds.size || !way.server', 'closed-under-the-other')); ok(same(r1, ['exit_taken', 'public', 'site:ahoy']) && r2[2] !== 'site:ahoy', 'the right was taken while the door was opened: that one is refused, and the other goes (RED, the door closed with the first: the other stands at a closed one)', { r1, r2 });
}

console.log('— ③ the right is taken away');
{
  const taken = async (Of, how) => { const m = machine('mac', 'MacBook'), h = hub([m], { Of }); let may = true; await h.lend('shop', m, { stands: () => may }); const o = await h.opens('shop'), first = await h.says(o, 'one'); may = false; const out = how === 'rejudge' ? h.ex.rejudgeAll('task-groups') : null, next = await h.goes('shop'), cut = o.gone || await comes(() => o.gone, 300); may = true; const later = await h.goes('shop'), back = await h.lend('shop', m), then = await h.goes('shop'); await h.ends(); return { first, next, cut, later, back, then, out: out && out.profiles }; };
  const t1 = await taken(ExitProxyManager, 'rejudge'), t2 = await taken(ExitProxyManager, 'request');
  ok(same(t1, { first: 'site:one', next: 'exit_taken', cut: true, later: 'exit_taken', back: 'public', then: 'site:ahoy', out: [{ profileId: 'shop', hostId: 'mac', why: 'exit_taken' }] }), 'as a list or a Task Group changes: the open connection is cut at once, the next request hears why, it does not come back by itself, and lent anew it goes', t1);
  ok(t2.next !== 'site:ahoy' && t2.cut && t2.later === 'exit_taken' && t2.then === 'site:ahoy', 'and nobody has to say so: the next connection asks', t2);
  // nobody with the right is there at all: a page asks again and again, and that machine's journal hears nothing of it
  const asks = async (Of) => { const m0 = machine('mac', 'MacBook'), h0 = hub([m0], { Of }), r = [await h0.lend('shop', m0, { stands: () => false }), await h0.lend('shop', m0, { stands: () => false }), m0.told.length]; await h0.ends(); return r; }, a1 = await asks(), a2 = await asks(cutOf("      if (stands() !== true) throw no('exit_taken');", '', 'a-door-each-time'));
  ok(same(a1, ['exit_taken', 'exit_taken', 0]) && same(a2, ['exit_taken', 'exit_taken', 2]), 'while nobody may, no door is opened there (RED, asked behind the door: one is opened and closed each time)', { a1, a2 });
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

console.log('— ④b a computer that is reached over SSH');
{
  const m = machine('box', 'Box', { ssh: true }), moved = [], h = hub([m]); h.ex.onReached = (id) => moved.push([id, h.ex.asleep(id)]); await h.lend('shop', m); const up = [await h.goes('shop'), h.ex.asleep('box')];
  m.sleep(); const met = await h.goes('shop'), next = await h.goes('shop'), says = h.ex.asleep('box'), start = await h.lend('wiki', m); m.wake(); const back = await h.goes('shop');
  ok(same(up, ['site:ahoy', false]) && met !== 'site:ahoy' && next === 'exit_asleep' && says === true && start === 'exit_asleep' && back === 'site:ahoy' && h.ex.asleep('box') === false && same(moved, [['box', true], ['box', false]]), 'nothing says that it sleeps but a try: the first request meets it, from then on it is said by that name and whoever shows it hears it once; it goes again as it is back', { up, met, next, says, start, back, moved }); await h.ends();
}

console.log('— ⑤ what is refused, by its name');
{
  const no = async (fails) => { const m = machine('mac', 'MacBook', { fails }), h = hub([m]), r = [await h.lend('shop', m), h.ex._ways.size, h.ex._lent.size]; m.fails = null; r.push(await h.lend('shop', m)); await h.ends(); return r; };
  const r = { old: await no('host_needs_daemon'), unsure: await no('no-interfaces'), off: await no('op-not-allowed'), broke: await no('EPIPE') };
  ok(same(r, { old: ['exit_old_agent', 0, 0, 'public'], unsure: ['exit_unsure', 0, 0, 'public'], off: ['op_not_allowed', 0, 0, 'public'], broke: ['exit_failed', 0, 0, 'public'] }), 'an agent too old for the word, one that cannot say what is its own, one whose person forbade it, a link that broke: each by its name, nothing is left of it, and the next try goes', r);
  ok(E.PROFILE_EXIT_WHY.every((c) => { const t = E.profileExitText(c, { machine: 'MacBook' }); return t.length > 40 && (c === 'exit_unpaired' || t.includes('"MacBook"')); }) && new Set(E.PROFILE_EXIT_WHY.map((c) => E.profileExitText(c, { machine: 'MacBook' }))).size === E.PROFILE_EXIT_WHY.length, 'a sentence for each, that names the computer');
}

console.log('— ⑤b in whose words');
{
  // what the page reads where the way itself breaks, or that computer refuses: a stand-in for this hub's end that answers as told
  // (the time that a site has is no clock's here: the forwarder's own timer is kept, and runs out as soon as the stand-in has heard the site's name)
  const TIME = 600000, real = globalThis.setTimeout; let runsOut = null; const page = async (answers, host = 'shop.example', Egress = require('../src/server/egress-proxy.js')) => {
    const s = net.createServer((c) => { let step = 0; c.on('error', () => { }); c.on('data', () => { const a = answers[step++]; if (a === undefined) c.destroy(); else if (a) c.write(Buffer.from(a)); else runsOut?.(); }); }), port = await new Promise((yes) => s.listen(0, '127.0.0.1', () => yes(s.address().port)));
    if (!answers.length) await new Promise((r) => s.close(r)); const px = Egress.create({ allow: () => ({ allow: true }), upstream: () => ({ scheme: 'socks5', host: '127.0.0.1', port, auth: { user: 'b', pass: 'p' }, computer: 'MacBook' }), connectTimeoutMs: TIME, log: { log() { }, warn() { } } }); await px.listen({ port: 0 });
    globalThis.setTimeout = (g, ms, ...a) => (ms === TIME ? (runsOut = g, { unref() { }, ref() { } }) : real(g, ms, ...a));
    try { return await new Promise((yes) => { let t = ''; const c = net.connect(px.port(), '127.0.0.1', () => c.write(`CONNECT ${host}:443 HTTP/1.1\r\nHost: ${host}:443\r\n\r\n`)); c.on('data', (b) => { t += b; }); c.on('close', () => yes(t)); c.on('error', () => yes(t)); }); }
    finally { globalThis.setTimeout = real; runsOut = null; await px.close({ cut: true }).catch(() => { }); s.close(); }
  }, reply = (n) => [[5, 2], [1, 0], [5, n, 0, 1, 0, 0, 0, 0, 0, 0]];
  const gone = await page([]), cut = await page([[5, 2]]), stranger = await page([[5, 2], [1, 1]]), own = await page(reply(2), 'router.example'), none = await page(reply(4)), late = await page([[5, 2], [1, 0], null]);
  ok([gone, cut, stranger].every((t) => t.includes('"MacBook"') && t.includes('(exit_failed)') && !t.includes('127.0.0.1') && !t.includes('proxy')), 'the way to that computer breaks, or was lent anew in that very moment: said of the computer, never of a proxy that nobody set', { gone, cut, stranger });
  ok(own.includes('does not open router.example') && own.includes('Its own network too') && none.includes('finds no address for shop.example') && [own, none].every((t) => t.includes('"MacBook"') && t.includes('(proxy_refused)')), 'an address inside its own network, a name it does not know: each in its own words, the first with where the user opens it', { own, none });
  const EP = 'src/server/egress-proxy.js', clock = await page([[5, 2], [1, 0], null], 'shop.example', MC.load(EP, anchored(anchored(read(EP), 'let asked = false, late = false;', 'const t0 = Date.now(); let asked = false, late = false;', 'the clock beside it'), 'throw asked && late ? viaLate(', 'throw asked && Date.now() - t0 >= timeoutMs ? viaLate(', 'the clock beside it'), 'clock-beside-it'));
  ok(late.includes('"MacBook" did not reach shop.example:443 within 600 s') && !late.includes('broke') && clock.includes('broke'), 'a site that does not answer is no way that broke: the forwarder\'s own timer says so, whatever a clock reads beside it (RED, a clock read beside it: the way broke)', { late, clock });
  { const px = require('../src/server/egress-proxy.js').create({ allow: () => ({ allow: true }), upstream: () => ({ scheme: 'socks5', host: '127.0.0.1', port: 1, computer: 'MacBook' }), log: { log() { }, warn() { } } }); await px.listen({ port: 0 }); const t = await new Promise((yes) => { let got = ''; const c = net.connect(px.port(), '127.0.0.1', () => c.write('GET http://shop.example/ HTTP/1.1\r\nHost: shop.example\r\nConnection: close\r\n\r\n')); c.on('data', (b) => { got += b; }); c.on('close', () => yes(got)); c.on('error', () => yes(got)); }); await px.close({ cut: true }).catch(() => { });
    ok(/^HTTP\/1\.1 502/.test(t) && t.includes('"MacBook"') && t.includes('(exit_failed)') && !t.includes('127.0.0.1'), 'a page without encryption reads the same sentence', t); }
  // this hub's own line of a lend says whose start it was, by an id
  const m = machine('mac', 'MacBook'), h = hub([m]), lines = []; h.ex.audit = (l) => lines.push(l); await h.lend('shop', m, { starter: 'c-1' }); await h.lend('wiki', m, { starter: null }); await h.lend('healed', m, { starter: 'system' }); await h.lend('odd', m); ok(same(lines.map((l) => [l.profile, l.verb, l.startedBy || null]), [['shop', 'use', { sessionKey: 'c-1' }], ['wiki', 'use', 'person'], ['healed', 'use', 'system'], ['odd', 'use', null]]), 'the hub\'s own line of a lend names who started the browser, a person, a conversation or nobody', lines); await h.ends();
}

console.log('— ⑥ who may');
{
  const m = machine('mac', 'MacBook', { exit: { use: { mode: 'only', who: [{ kind: 'session', id: 'claude:c-1' }, { kind: 'group', id: 'G' }] }, run: { mode: 'nobody', ask: false } } }), h = hub([m]), v = (f) => { const x = h.ex.useVerdictFor('mac', f); return x.ok ? x.via : x.code; }, door = (s, id = 'w') => { const x = E.exitVerdict(h.ex.access('mac'), 'use', h.ex.ctxFor(s, id)); return x.ok ? x.via : x.code; };
  const said = [v({ conversationKeys: ['c-1'] }), v({ conversationKeys: ['c-2'], groupIds: ['G'] }), v({ conversationKeys: ['c-2'] }), v({ conversationKeys: ['c-2'], groupsUnreadable: true })];
  ok(same(said, ['session', 'group', 'not_granted', 'groups_unreadable']) && door({ mode: 'chat', backend: 'claude', claudeSessionId: 'c-1' }) === said[0] && door({ mode: 'chat', backend: 'claude', claudeSessionId: 'c-2' }) === said[2], 'the machine\'s own list decides, by the verdict that vibespace-exit asks', said);
  h.held = true; const unread = [v({ conversationKeys: ['c-1'] }), (await h.goes('shop'))]; h.held = false; const none = h.ex.useVerdictFor('nobody', { conversationKeys: ['c-1'] }); ok(same(unread, ['exit_unread', 'exit_not_open']) && none.code === 'exit_unpaired' && /no longer paired/.test(none.error), 'a list of machines that cannot be read, and a machine that has no row, are no «not on its list»', { unread, none }); await h.ends();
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
