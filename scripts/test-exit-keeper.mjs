#!/usr/bin/env node
// A BROWSER THAT GOES OUT BY A PAIRED COMPUTER, THE KEEPER'S HALF (row B-1c15, 主开发 r18555): the REAL browser keeper (src/server/browser-keeper.js) over the real lending (src/exit-proxy.js) and the machine's real door (src/agentd/socks-door.js).
//   ① a start: the browser is told of its forwarder, its requests come out at the computer, and a stop gives the network back   ② what does not start, by its name, and nothing is left lent   ③ who may drive it: the profile's list AND the computer's
//   ④ this server starts again over a browser that runs   ⑤ a proxy or a computer, one of the two
// In-process: loopback sockets, the stand-in browser of the browser suites (scripts/fixtures/fake-agent-browser.mjs), stand-in machines. No real browser, no name looked up: whatever would leave by this server itself is counted by a stand-in lookup.
// REDS: one guard taken out of a copy by a string-exact edit, judged on what its own leg reads.
import { anchored, scratch } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { checker } from './lib/check.mjs';
import { comes, goesAt, hub, machine, opensAt, saysOn, target } from './lib/exit-world.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const KEEPER = 'src/server/browser-keeper.js', MC = mutantCopies('exit-keeper', REPO), SRC = fs.readFileSync(path.join(REPO, KEEPER), 'utf8'), cutOf = (from, to, tag) => MC.load(KEEPER, anchored(SRC, from, to, `${tag}: ${KEEPER}`), tag);
const K = require('../src/server/browser-keeper.js');
const ROOT = scratch('exit-keeper'), HOME = path.join(ROOT, 'home'), AB = path.join(ROOT, 'ab-state'); fs.mkdirSync(HOME, { recursive: true });
const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), AB), PATH_ENV = `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
const cdp = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(J({ Browser: 'Chrome/149.0.1.1' })); }), CDP_PORT = await new Promise((r) => cdp.listen(0, '127.0.0.1', () => r(cdp.address().port)));
const ONE = 'bk-0000c001', TWO = 'bk-0000c002', NAMES = { [ONE]: 'c-1', [TWO]: 'c-2' }, who = (...l) => l.map((id) => ({ kind: 'session', id: `claude:${id}` }));
const code = async (f) => { try { await f(); return 'done'; } catch (e) { return { code: e.code, says: String(e.message) }; } };
let nth = 0, later = 0;   // `later`: how far this suite has put the keeper's clock on
/** the KEEPER of this hub over a data folder; `direct`: how often something was about to leave by this server itself */
function keeper(h, { dir = path.join(ROOT, `data-${++nth}`), mod = K } = {}) {
  fs.mkdirSync(dir, { recursive: true }); const direct = [];
  const k = mod.create({ dataDir: dir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: () => undefined, liveKeys: () => new Set(Object.keys(NAMES)), install: false, tickMs: 3600e3, now: () => Date.now() + later, log: { log() { }, warn() { }, error() { } }, hostKnown: () => false, userTodos: { add: () => ({ id: 'u1' }) },
    conversationKeysForKey: (bk) => ({ keys: NAMES[bk] ? [NAMES[bk]] : [], live: true }), taskIdsForKey: () => ({ ids: [], unreadable: false, live: true }), egressResolve: async (name) => { direct.push(name); return []; }, exits: () => h.ex });
  h.ex.onRejudged = () => k.exitsRejudged();
  k.direct = direct; k.dir = dir; k.over = async () => { k.shutdown(); await k._forwardersClose(); };
  k.shop = (more = {}) => k.createProfile({ label: 'Shop', exitVia: { host: 'mac', reach: 'public' }, ...more }, { owner: { kind: 'instance', id: null } });
  k.told = () => { const c = (fake.launches().at(-1) || {}).config || {}, l = Array.isArray(c.args) ? c.args : String(c.args || '').split(/\s*[,\n]\s*/); return l.filter((a) => a.startsWith('--proxy-server=')); };
  k.port = (id) => ((k._reg().browsers[id] || {}).egress || {}).port || 0;
  k.takes = (id, browserKey) => code(() => k.attach({ profileId: id, browserKey, sessionId: `s-${browserKey}` }));
  k.drives = (id) => k._reg().leases.filter((l) => l.profileId === id).map((l) => l.browserKey);
  return k;
}
const free = async (port) => { const once = () => new Promise((yes) => { const s = net.createServer(); s.once('error', () => yes(false)); s.listen(port, '127.0.0.1', () => s.close(() => yes(true))); }); for (let i = 0; i < 500; i++) { if (await once()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };

console.log('— ① a start, and a stop');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' });
  const port = k.port(p.id), eg = k._reg().browsers[p.id].egress, went = port ? await goesAt(port) : 'no port';
  ok(port > 0 && same(k.told(), [`--proxy-server=http://127.0.0.1:${port}`]) && same(eg.via, { host: 'mac', reach: 'public', by: null }) && !eg.proxy, 'the browser is told of its forwarder alone, and the record says by which computer and how far', { told: k.told(), eg });
  ok(went === 'site:ahoy' && same(m.told, [['public', 'system:browser']]) && k.direct.length === 0, 'its request comes out at that computer, through a door for public addresses; nothing leaves by this server', { went, told: m.told, direct: k.direct });
  await k.stop(p.id, { why: 'user' }); await comes(() => m.doors.size === 0); ok(h.ex.profilesBy('mac').length === 0 && m.doors.size === 0, 'stopped: the network is given back, and the door on the computer is closed', m.closed); await k.over(); await h.ends();
  const R = cutOf('    if (of && of.via) return viaUpstreamOf(profileId, of.via);\n', '', 'the-way-unread'), m2 = machine('mac', 'MacBook'), h2 = hub([m2]), k2 = keeper(h2, { mod: R }), p2 = k2.shop(); await k2.start(p2.id, { why: 'user' }); const r2 = await goesAt(k2.port(p2.id));
  ok(r2 !== 'site:ahoy' && k2.direct.length > 0, 'RED (its forwarder does not read the way): the request leaves by this server', { r2, direct: k2.direct }); await k2.stop(p2.id, { why: 'user' }); await k2.over(); await h2.ends();
}

console.log('— ② what does not start');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(), n = fake.launches().length, start = () => code(() => k.start(p.id, { why: 'user' }));
  m.sleep(); const asleep = await start(); m.wake(); m.fails = 'host_needs_daemon'; const old = await start(); m.fails = null;
  ok(asleep.code === 'exit_asleep' && asleep.says.startsWith('"Shop" was not started — ') && asleep.says.includes('"MacBook"') && old.code === 'exit_old_agent' && fake.launches().length === n, 'a computer that sleeps, or whose agent is too old: refused by its name, and no browser is started', { asleep, old });
  fs.writeFileSync(path.join(AB, 'fail-plain'), '1'); const broke = await start(), held = h.ex.profilesBy('mac').length; fs.rmSync(path.join(AB, 'fail-plain')); await comes(() => m.doors.size === 0);
  ok(broke !== 'done' && !String(broke.code).startsWith('exit_') && held === 0 && m.doors.size === 0 && m.told.length === 2, 'a browser that does not come up for another reason: the network that was lent for it is given back', { broke, held, told: m.told });
  const gone = k.createProfile({ label: 'Gone', exitVia: { host: 'nobody', reach: 'public' } }), g = await code(() => k.start(gone.id, { why: 'user' })); ok(g.code === 'exit_unpaired' && fake.launches().length === n, 'a computer that is not paired any more: refused by its name', g);
  const q = k.shop({ label: 'Odd' }); k._reg().profiles.find((x) => x.id === q.id).exitVia = { host: 'mac', reach: 'all' }; const odd = await code(() => k.start(q.id, { why: 'user' })); ok(odd.code === 'exit_unusable' && fake.launches().length === n, 'a way out that cannot be read is no «goes out by this server»', odd);
  await k.over(); await h.ends();
}

console.log('— ③ who may drive it');
{
  const both = async (mod) => {
    const m = machine('mac', 'MacBook', { exit: { use: { mode: 'only', who: who('c-1') }, run: { mode: 'nobody', ask: false } } }), h = hub([m]), k = keeper(h, { mod }), p = k.shop(), r = { two: await k.takes(p.id, TWO), one: await k.takes(p.id, ONE) };
    const port = k.port(p.id), o = port ? await opensAt(port) : null; r.first = o ? await saysOn(o, 'one') : ''; r.may = k.drives(p.id);
    await h.gives(m, who('c-2')); r.cut = !!o && await comes(() => o.gone, 2000); r.after = k.drives(p.id); r.then = port ? await goesAt(port) : ''; r.again = await k.takes(p.id, ONE);
    r.other = await k.takes(p.id, TWO); const at = k.port(p.id); r.goes = at ? await goesAt(at) : ''; r.direct = k.direct.length; await k.stop(p.id, { why: 'user' }).catch(() => { }); await k.over(); await h.ends(); return r;
  };
  const r = await both(K);
  ok(r.two.code === 'exit_not_allowed' && r.two.says.includes('"MacBook"') && r.two.says.includes('the user decides') && r.one === 'done' && r.first === 'site:one' && same(r.may, [ONE]), 'the profile is anybody\'s, the computer\'s network one conversation\'s: that one drives it, the other is refused by the computer\'s name', { two: r.two, one: r.one, first: r.first, may: r.may });
  ok(r.cut && r.after.length === 0 && r.then !== 'site:ahoy' && r.again.code === 'exit_not_allowed' && r.direct === 0, 'the computer\'s list changes: whoever drove it is off it at once, its open connection is cut, nothing goes out, and it does not come back', { cut: r.cut, after: r.after, then: r.then, again: r.again });
  ok(r.other === 'done' && r.goes === 'site:ahoy', 'and whoever may now, drives it', { other: r.other, goes: r.goes });
  const red = await both(cutOf('    const via = own && own.ok ? viaOf(p) : null; if (!via) return own;', '    return own; const via = null;', 'the-list-unasked')); ok(red.two === 'done', 'RED (the computer\'s list is not asked): whoever may open the profile uses its network', red.two);
}

console.log('— ④ this server starts again, over a browser that runs');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' }); const port = k.port(p.id), pid = k._reg().browsers[p.id].pid; await k.over(); for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); await comes(() => m.doors.size === 0);
  const again = async (mod, before = () => { }) => { await free(port); before(); const h2 = hub([m]), k2 = keeper(h2, { dir: k.dir, mod }); await k2.adoptAll(); return { h2, k2, rec: k2._reg().browsers[p.id] }; }, soon = async () => { let s = ''; await comes(() => true); for (let i = 0; i < 200 && s !== 'site:ahoy'; i++) { s = await goesAt(port); if (s !== 'site:ahoy') await new Promise((r) => setTimeout(r, 10)); } return s; };
  const a = await again(K), went = await soon(); ok(a.rec.state === 'ready' && a.rec.pid === pid && k.port(p.id) === port && went === 'site:ahoy' && a.k2.direct.length === 0, 'the browser goes on, and the computer\'s network is asked for again by itself', { state: a.rec.state, err: a.rec.lastError, went }); await a.k2.over(); await a.h2.ends();
  const b = await again(K, () => m.sleep()), first = await goesAt(port); await comes(() => false, 50); const second = await goesAt(port); m.wake(); later += 4000; const back = await soon();
  ok(b.rec.state === 'ready' && first !== 'site:ahoy' && second === 'exit_asleep' && back === 'site:ahoy' && b.k2.direct.length === 0, 'the computer sleeps meanwhile: the browser goes on all the same, its requests hear why, and go once it is back', { state: b.rec.state, first, second, back }); await b.k2.over(); await b.h2.ends();
  const c = await again(cutOf(' && !proxyOfRecord(e.proxy) && !viaOfRecord(e.via)) return', ' && !proxyOfRecord(e.proxy)) return', 'the-record-unread')); ok(c.rec.state !== 'ready', 'RED (the record\'s way is not read): that browser is ended at the restart', { state: c.rec.state, err: c.rec.lastError }); await c.k2.over(); await c.h2.ends();
}

console.log('— ⑤ a proxy or a computer, one of the two');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), PX = 'http://proxy.example.test:3128', p = k.createProfile({ label: 'Shop', proxy: PX }), row = () => { const x = k.profile(p.id); return [x.proxy || null, x.exitVia || null]; }, VIA = { host: 'mac', reach: 'network' };
  const at = [row()], one = k.updateProfile(p.id, { exitVia: VIA }); at.push(row()); const two = k.updateProfile(p.id, { proxy: PX }); at.push(row()); k.updateProfile(p.id, { exitVia: VIA }); const none = k.updateProfile(p.id, { exitVia: null }); at.push(row());
  ok(same(at, [[PX, null], [null, VIA], [PX, null], [null, null]]) && same(one.changed.exitVia.now, VIA) && one.changed.proxy.now === null && two.changed.exitVia.now === null && same(none.changed.exitVia.was, VIA), 'a computer chosen takes the proxy\'s place, a proxy the computer\'s, and the answer says both', { at, one: one.changed, two: two.changed });
  const no = [await code(() => k.updateProfile(p.id, { exitVia: VIA, proxy: PX })), await code(() => k.createProfile({ label: 'Both', proxy: PX, exitVia: VIA })), await code(() => k.updateProfile(p.id, { exitVia: { host: 'mac', reach: 'all' } })), await code(() => k.createProfile({ label: 'Cloud', provider: 'cloud:browserbase', exitVia: VIA }))].map((x) => x.code); ok(same(no.slice(0, 3), ['exit_and_proxy', 'exit_and_proxy', 'exit_unusable']) && no[3] !== undefined && same(row(), [null, null]), 'both at once, a reach it does not know and a cloud browser are refused, and nothing changes', no);
  await k.over(); await h.ends();
}
cdp.close(); target.s.close(); fake.reap();
report();
