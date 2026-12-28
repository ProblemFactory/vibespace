#!/usr/bin/env node
// A BROWSER THAT GOES OUT BY A PAIRED COMPUTER, THE KEEPER'S HALF (row B-1c15, 主开发 r18555): the REAL browser keeper (src/server/browser-keeper.js) over the real lending (src/exit-proxy.js) and the machine's real door (src/agentd/socks-door.js).
//   ① a start: the browser is told of its forwarder, its requests come out at the computer, and a stop gives the network back   ② what does not start, by its name, and nothing is left lent   ③ who may drive it: the profile's list AND the computer's
//   ④ this server starts again over a browser that runs   ⑤ a proxy or a computer, one of the two   ⑥ «Automatic»: the computer's time zone and language   ⑦ what the person's page is told   ⑧ the page's words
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
  fs.mkdirSync(dir, { recursive: true }); const direct = [], told = [], ended = [];
  const k = mod.create({ dataDir: dir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: () => undefined, liveKeys: () => new Set(Object.keys(NAMES)), install: false, tickMs: 3600e3, now: () => Date.now() + later, log: { log() { }, warn() { }, error() { } }, hostKnown: () => false, userTodos: { add: () => ({ id: 'u1' }) },
    conversationKeysForKey: (bk) => ({ keys: NAMES[bk] ? [NAMES[bk]] : [], live: true }), taskIdsForKey: () => ({ ids: [], unreadable: false, live: true }), egressResolve: (name) => { direct.push(name); return '127.0.0.1'; }, exits: () => h.ex, tellEnded: (l) => ended.push(...l.map((d) => d.browserKey)), broadcast: (m) => told.push(m.type) });
  h.ex.onRejudged = () => k.exitsRejudged();
  k.direct = direct; k.dir = dir; k.row = (id) => k.list().profiles.find((x) => x.id === id) || {}; k.heard = told; k.ended = ended; k.over = async () => { k.shutdown(); await k._forwardersClose(); };
  k.shop = (more = {}) => k.createProfile({ label: 'Shop', exitVia: { host: 'mac', reach: 'public' }, ...more }, { owner: { kind: 'instance', id: null } });
  k.told = () => { const c = (fake.launches().at(-1) || {}).config || {}, l = Array.isArray(c.args) ? c.args : String(c.args || '').split(/\s*[,\n]\s*/); return l.filter((a) => a.startsWith('--proxy-')); };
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
  ok(port > 0 && same(k.told(), ['--proxy-bypass-list=<-loopback>', `--proxy-server=http://127.0.0.1:${port}`]) && same(eg.via, { host: 'mac', reach: 'public', by: null }) && !eg.proxy, 'the browser is told of its forwarder alone, for this server\'s own addresses too, and the record says by which computer and how far', { told: k.told(), eg });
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
  const list = (l) => ({ exit: { use: { mode: 'only', who: who(...l) }, run: { mode: 'nobody', ask: false } } });
  // a person started it: it runs, and each conversation that comes is judged by both lists
  const joins = async (mod) => { const m = machine('mac', 'MacBook', list(['c-1'])), h = hub([m]), k = keeper(h, { mod }), p = k.shop(); await k.start(p.id, { why: 'user' }); const r = [await k.takes(p.id, TWO), await k.takes(p.id, ONE), k.drives(p.id)]; await k.stop(p.id, { why: 'user' }); await k.over(); await h.ends(); return r; };
  const j = await joins(K), red = await joins(cutOf('    const vias = own && own.ok ? viasOf(p) : [];', '    const vias = [];', 'the-list-unasked'));
  ok(j[0].code === 'exit_not_allowed' && j[0].says.startsWith('this conversation may use the profile "Shop" and not the network of the paired computer "MacBook", by which it goes out') && j[0].says.includes('the user decides') && j[1] === 'done' && same(j[2], [ONE]), 'the profile is anybody\'s, the computer\'s network one conversation\'s: that one drives the browser, the other is refused by the computer\'s name', j);
  ok(red[0] === 'done' && red[2].includes(TWO), 'RED (the computer\'s list is not asked): whoever may open the profile uses its network', red);
  // a conversation started it, and the computer's list changes under it
  const m = machine('mac', 'MacBook', list(['c-1'])), h = hub([m]), k = keeper(h), p = k.shop(), no = await k.takes(p.id, TWO), none = fake.launches().length, one = await k.takes(p.id, ONE), port = k.port(p.id), o = await opensAt(port), first = await saysOn(o, 'one');
  ok(no.code === 'exit_not_allowed' && m.told.length === 1 && one === 'done' && fake.launches().length === none + 1 && first === 'site:one', 'nothing is started, and no computer asked, for one that may not', { no, one, first, told: m.told });
  await h.gives(m, who('c-2')); const cut = await comes(() => o.gone, 2000), after = k.drives(p.id), then = await goesAt(port), again = await k.takes(p.id, ONE);
  ok(cut && after.length === 0 && same(k.ended, [ONE]) && then === 'exit_taken' && again.code === 'exit_not_allowed' && k.direct.length === 0, 'the computer\'s list changes: whoever drove it is off it at once, its open connection is cut, nothing goes out, it does not come back, and it is told', { cut, after, ended: k.ended, then, again });
  const other = await k.takes(p.id, TWO), goes = await goesAt(k.port(p.id)); ok(other === 'done' && goes === 'site:ahoy' && fake.launches().length === none + 1, 'and whoever may now, drives the browser that runs: its first request goes', { other, goes }); await k.stop(p.id, { why: 'user' }); await k.over(); await h.ends();
}

console.log('— ③b the browser that runs, and what the profile says by now');
{
  const list = (l) => ({ exit: { use: { mode: 'only', who: who(...l) }, run: { mode: 'nobody', ask: false } } }), LINKED = { link: 'pl-1a2b3c4d', key: 'conv-b-0001' };
  /** a person's browser that goes out by the computer; the person then sends the profile out by this server, which holds from its next start → what each that comes meets, and who is left once the computer's list has nobody */
  const moved = async (mod) => {
    const m = machine('mac', 'MacBook', list(['c-1'])), h = hub([m]), k = keeper(h, { mod }), p = k.shop(); await k.start(p.id, { why: 'user' }); k.updateProfile(p.id, { exitVia: null }); const r = { two: await k.takes(p.id, TWO), one: await k.takes(p.id, ONE), out: k.goesOutBy(p.id), refuses: [k.exitRefuses(p.id, { browserKey: TWO }), k.exitRefuses(p.id, { browserKey: ONE })] };
    r.goes = await goesAt(k.port(p.id)); await h.gives(m, who('c-9')); r.left = k.drives(p.id); r.ended = k.ended; await k.stop(p.id, { why: 'user' }); r.then = await k.takes(p.id, TWO); r.outNow = k.goesOutBy(p.id); await k.stop(p.id, { why: 'user' }); await k.over(); await h.ends(); return r;
  };
  const a = await moved(K); ok(a.two.code === 'exit_not_allowed' && a.one === 'done' && a.out === true && same(a.refuses, [true, false]) && a.goes === 'site:ahoy' && a.left.length === 0 && same(a.ended, [ONE]) && a.then === 'done' && a.outNow === false, 'the profile goes out by this server from its next start: until then its browser uses the computer\'s network, and whoever comes is asked for that; from the next start on nobody is', a);
  const b = await moved(cutOf('const viasOf = (p) => { const a = viaOf(p), b = viaLiveOf(p);', 'const viasOf = (p) => { const a = viaOf(p), b = null;', 'the-running-one-forgotten')); ok(b.two === 'done' && b.left.length > 0, 'RED (the running browser is judged by what the profile says now): the other one uses the computer\'s network, and the computer\'s list takes nobody off it', b);
  // a list that changes while the browser of that conversation is being started
  const m = machine('mac', 'MacBook', list(['c-1'])), h = hub([m]), k = keeper(h), p = k.shop(), gate = path.join(AB, `hold-open-vs-${p.id}`); fs.writeFileSync(gate, ''); const comesIn = k.takes(p.id, ONE); await comes(() => m.told.length > 0); await comes(() => (k._reg().browsers[p.id] || {}).state === 'starting', 3000); await h.gives(m, who('c-9')); fs.rmSync(gate); const late = await comesIn;
  ok(late.code === 'exit_not_allowed' && k.drives(p.id).length === 0, 'the right goes while its browser is being started: it is refused by that name, and holds nothing', { late, drives: k.drives(p.id) }); await k.stop(p.id, { why: 'user' }).catch(() => { }); await k.over(); await h.ends();
  // a conversation that does not exist yet, one of another VibeSpace, and what Session Properties lists
  const n = machine('mac', 'MacBook'), h2 = hub([n]), k2 = keeper(h2), q = k2.shop(), all = k2.mayAttachAtCreate(q.id, {}), peer = await code(() => k2.attach({ profileId: q.id, browserKey: 'bk-5eed0c01', peer: LINKED })); await h2.gives(n, who('c-1')); const none = k2.mayAttachAtCreate(q.id, {}), says = (kk, key) => { const x = k2.admitsFor({ browserKey: key, conversationKeys: [NAMES[key]] }).find((y) => y.resource === q.id); return x && (x.ok ? 'ok' : x.code); };
  ok(all.ok === true && none.code === 'exit_not_allowed' && peer !== 'done' && same([says(k2, ONE), says(k2, TWO)], ['ok', 'exit_not_allowed']), 'a new conversation may pick it where the computer lends to all, and not where it names others; one of a linked VibeSpace never; Session Properties says why', { all, none, peer, one: says(k2, ONE), two: says(k2, TWO) }); await k2.over(); await h2.ends();
}

console.log('— ③c whom a computer leaves out, said as it is chosen');
{
  const list = (l) => ({ exit: { use: { mode: 'only', who: who(...l) }, run: { mode: 'nobody', ask: false } } }), talk = (name, i) => ({ name, browserKey: `bk-0000c00${i}`, conversationKeys: [`c-${i}`], taskIds: [], groupsUnreadable: false }), TALKS = [talk('One', 1), talk('Two', 2), ...[3, 4, 5, 6, 7, 8].map((i) => talk(`Nr ${i}`, i))], only = (...ids) => ({ use: { mode: 'only', who: ids.map((i) => ({ kind: 'session', key: `cid:c-${i}` })) }, knownKeys: ids.map((i) => `cid:c-${i}`) });
  const m = machine('mac', 'MacBook', list(['c-1'])), h = hub([m]), k = keeper(h), p = k.createProfile({ label: 'Plain' }, { owner: { kind: 'instance', id: null } }), asks = (o, kk = k) => { const r = kk.exitLeavesOut({ host: 'mac', conversations: TALKS, ...o }); return [r.n, r.names]; }, was = J(h.ex.access('mac'));
  const kept = asks({ profileId: p.id }), fresh = asks({}), two = asks(only(1, 2)), own = asks(only(1)), gone = await code(() => k.exitLeavesOut({ host: 'mac', profileId: 'bp-00000001', conversations: TALKS })), untouched = was.includes('c-1') && J(h.ex.access('mac')) === was && k.drives(p.id).length === 0; await h.gives(m, null); const lent = asks({ profileId: p.id });
  ok(same([kept, fresh, two, own, lent], [[7, ['Two', 'Nr 3', 'Nr 4', 'Nr 5', 'Nr 6']], [7, ['Two', 'Nr 3', 'Nr 4', 'Nr 5', 'Nr 6']], [1, ['Two']], [0, []], [0, []]]) && gone.code === 'not-found' && untouched, 'the ones that may use the profile, one that is there or one that is about to be made, and may not use the computer\'s network: the first few by name, all of them counted; nobody is put on its list for that', { kept, fresh, two, own, lent, gone, untouched }); await k.over(); await h.ends();
  const h3 = hub([machine('mac', 'MacBook', list(['c-1']))]), k3 = keeper(h3, { mod: cutOf('grantUse: use ? rowFromUse(use, { knownKeys }) : {', 'grantUse: false ? null : {', 'the-profile-unasked') }), r3 = asks(only(1, 2), k3); ok(r3[0] === 7, 'RED (the profile\'s own list is not asked): conversations are named that this browser is not for', r3); await k3.over(); await h3.ends();
  // the route: a person's alone; a picked conversation is known by its own id, and gets no browser key for being looked at
  const RB = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), at = RB.indexOf("router.post('/api/browser/exit-computers/left-out'"), body = RB.slice(at, RB.indexOf('// row B-1c15 (the owner 2026-12-28', at)), got = [], sessions = new Map([['w-1', { name: 'One', agentToken: 'a' }], ['w-2', { webuiName: 'Two', name: 'x', agentToken: 'b' }], ['w-3', { name: 'A shell' }], ['w-4', { name: 'Elsewhere', agentToken: 'c', remote: true }]]);
  const mk = (bearer) => { let door = null; new Function('router', 'refuseHost', 'refuseAgentBearer', 'EXIT_VIA_IS_USERS', 'keeperOr503', 'ID_RE', 'require', 'STATUS', 'exceptKeyForPicked', 'ctx', 'sessionFacts', 'agentFactsOf', 'fail', body)({ post: (_, f) => { door = f; } }, () => false, (q, r) => { if (bearer) r.status(403).json({ code: 'agent_forbidden' }); return bearer; }, '', () => ({ exitLeavesOut: (o) => { got.push(o); return { n: 1, names: ['Two'] }; } }), /^bp-[0-9a-f]{8}$/, (x) => require(path.join(REPO, 'src/routes', x)), {}, (id) => ({ ok: true, key: `cid:of-${id}` }), { activeSessions: sessions }, (id) => ({ session: sessions.get(id), sessionId: id, browserKey: null, taskIds: [], remote: !!sessions.get(id).remote, conversationKeys: [id] }), (f) => ({ browserKey: f.browserKey, conversationKeys: f.conversationKeys, taskIds: f.taskIds }), (r, e) => r.status(500).json({ code: String(e && e.message) }));
    return async (b) => { const o = { s: 200, b: null, status(s) { o.s = s; return o; }, json(x) { o.b = x; return o; } }; await door({ body: b }, o); return [o.s, o.b]; }; };
  const ask = mk(false), good = await ask({ host: 'mac', use: { mode: 'only', who: [{ kind: 'session', session: 'w-2' }] } }), plain = await ask({ host: 'mac', profileId: 'bp-0000000a' }), bad = [(await ask({}))[0], (await ask({ host: 'mac', profileId: '../x' }))[0], (await ask({ host: 'mac', use: { mode: 'odd' } }))[0], (await mk(true)({ host: 'mac' }))[0]];
  ok(same(good, [200, { ok: true, n: 1, names: ['Two'] }]) && plain[0] === 200 && got.length === 2 && same(got[0].use.who || got[0].use, [{ kind: 'session', key: 'cid:of-w-2' }]) && same(got[0].conversations.map((c) => c.name), ['One', 'Two']) && got[1].profileId === 'bp-0000000a' && got[1].use === null && same(bad, [400, 400, 400, 403]), 'the route hands over the agents\' conversations of this server by the names a person reads, and a list with its picked ones by their own ids; an agent\'s token is refused', { good, plain, bad, got });
}

console.log('— ④ this server starts again, over a browser that runs');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' }); const port = k.port(p.id), pid = k._reg().browsers[p.id].pid; await k.over(); for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); await comes(() => m.doors.size === 0);
  const again = async (mod, before = () => { }) => { await free(port); before(); const h2 = hub([m]), k2 = keeper(h2, { dir: k.dir, mod }); await k2.adoptAll(); return { h2, k2, rec: k2._reg().browsers[p.id] }; }, soon = async () => { let s = ''; await comes(() => true); for (let i = 0; i < 200 && s !== 'site:ahoy'; i++) { s = await goesAt(port); if (s !== 'site:ahoy') await new Promise((r) => setTimeout(r, 10)); } return s; };
  const a = await again(K), went = await soon(); ok(a.rec.state === 'ready' && a.rec.pid === pid && k.port(p.id) === port && went === 'site:ahoy' && a.k2.direct.length === 0, 'the browser goes on, and the computer\'s network is asked for again by itself', { state: a.rec.state, err: a.rec.lastError, went }); await a.k2.over(); await a.h2.ends();
  const b = await again(K, () => m.sleep()), first = await goesAt(port); await comes(() => false, 50); const second = await goesAt(port); m.wake(); later += 4000; const back = await soon();
  ok(b.rec.state === 'ready' && first !== 'site:ahoy' && second === 'exit_asleep' && back === 'site:ahoy' && b.k2.direct.length === 0, 'the computer sleeps meanwhile: the browser goes on all the same, its requests hear why, and go once it is back', { state: b.rec.state, first, second, back }); await b.k2.over(); await b.h2.ends();
  const c = await again(cutOf("if (e && typeof e === 'object' && !viaOfRecord(e.via) && ", "if (e && typeof e === 'object' && ", 'the-record-unread')); ok(c.rec.state !== 'ready', 'RED (the record\'s way is not read): that browser is ended at the restart', { state: c.rec.state, err: c.rec.lastError }); await c.k2.over(); await c.h2.ends();
}

console.log('— ⑤ a proxy or a computer, one of the two');
{
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), PX = 'http://proxy.example.test:3128', p = k.createProfile({ label: 'Shop', proxy: PX }), row = () => { const x = k.profile(p.id); return [x.proxy || null, x.exitVia || null]; }, VIA = { host: 'mac', reach: 'network' };
  const at = [row()], one = k.updateProfile(p.id, { exitVia: VIA }); at.push(row()); const two = k.updateProfile(p.id, { proxy: PX }); at.push(row()); k.updateProfile(p.id, { exitVia: VIA }); const none = k.updateProfile(p.id, { exitVia: null }); at.push(row());
  ok(same(at, [[PX, null], [null, VIA], [PX, null], [null, null]]) && same(one.changed.exitVia.now, VIA) && one.changed.proxy.now === null && two.changed.exitVia.now === null && same(none.changed.exitVia.was, VIA), 'a computer chosen takes the proxy\'s place, a proxy the computer\'s, and the answer says both', { at, one: one.changed, two: two.changed });
  const no = [await code(() => k.updateProfile(p.id, { exitVia: VIA, proxy: PX })), await code(() => k.createProfile({ label: 'Both', proxy: PX, exitVia: VIA })), await code(() => k.updateProfile(p.id, { exitVia: { host: 'mac', reach: 'all' } })), await code(() => k.createProfile({ label: 'Cloud', provider: 'cloud:browserbase', exitVia: VIA }))].map((x) => x.code); ok(same(no.slice(0, 3), ['exit_and_proxy', 'exit_and_proxy', 'exit_unusable']) && no[3] !== undefined && same(row(), [null, null]), 'both at once, a reach it does not know and a cloud browser are refused, and nothing changes', no);
  const n = k.list().profiles.length, made = await code(() => k.createProfile({ label: 'Its own', exitVia: VIA }, { owner: { kind: 'instance', id: null }, createdBy: ONE, by: 'agent' })); ok(made.code === 'agent_forbidden' && k.list().profiles.length === n, 'which computer is the person\'s choice: a profile that an agent makes names none', made);
  await k.over(); await h.ends();
}

console.log('— ⑥ «Automatic»');
{
  const PARIS = { timezone: 'Europe/Paris', language: 'fr-FR' }, TOKYO = { timezone: 'Asia/Tokyo', language: 'ja-JP' }, m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop();
  /** a start → [the time zone and the language the browser is begun with, what the run's record says of both, whether anything was asked for and not known] */
  const begun = async (kk = k, id = p.id) => { await kk.start(id, { why: 'user' }); const L = fake.launches().at(-1) || {}, c = L.config || {}, l = Array.isArray(c.args) ? c.args : String(c.args || '').split(/\s*[,\n]\s*/), e = kk._reg().browsers[id].environment || {}, a = e.applied || {}, r = [L.tz || null, (l.find((x) => x.startsWith('--lang=')) || '').slice(7) || null, a.timezone || null, (e.unfollowed || []).length > 0]; return r; }, ends = (kk = k, id = p.id) => kk.stop(id, { why: 'user' });
  m.place = PARIS; const one = await begun(); m.place = TOKYO; const runs = k._reg().browsers[p.id].environment.applied.timezone, row = k.row(p.id).exitLive; await ends(); const two = await begun(); await ends();
  ok(same(one, ['Europe/Paris', 'fr-FR', 'Europe/Paris', false]) && runs === 'Europe/Paris' && row.timezone === 'Europe/Paris' && row.state === 'open' && same(two, ['Asia/Tokyo', 'ja-JP', 'Asia/Tokyo', false]), 'nobody set anything: the browser has the time zone and the language of its computer, asked at its start and kept for that run; a computer that travelled is heard at the next start', { one, runs, row, two });
  m.place = null; const quiet = await begun(); await ends(); ok(quiet[0] === null && quiet[2] === null && quiet[3] === true, 'a computer that does not say it keeps no browser from starting, and the run says so', quiet);
  m.place = PARIS; k.setEnvironment(p.id, { environment: { timezone: { mode: 'value', value: 'America/Lima' }, language: { mode: 'auto' } } }); const mine = await begun(); await ends(); k.setEnvironment(p.id, { environment: null }); const none = await begun(); await ends();
  ok(mine[0] === 'America/Lima' && mine[1] === 'fr-FR' && none[0] === null, 'what a person set wins, each by itself, and «this machine\'s» is a person\'s word too', { mine, none });
  const old = k.createProfile({ label: 'Older' }); delete k._reg().profiles.find((x) => x.id === old.id).followsServer; k.updateProfile(old.id, { exitVia: { host: 'mac', reach: 'public' } }); const o = await begun(k, old.id); await ends(k, old.id); ok(o[0] === 'Europe/Paris', 'a profile from before that a person sends out by a computer follows that computer', o); await k.over(); await h.ends();
  const R = cutOf(', viaPlace.get(String((p && p.id) || \'\')) || null);', ');', 'the-computer-unheard'), m2 = machine('mac', 'MacBook'), h2 = hub([m2]), k2 = keeper(h2, { mod: R }), p2 = k2.shop(); m2.place = PARIS; const red = await begun(k2, p2.id); ok(red[0] === null, 'RED (what the computer said is not read): the browser has this server\'s clock', red); await ends(k2, p2.id); await k2.over(); await h2.ends();
}

console.log('— ⑦ what the person\'s page is told');
{
  const m = machine('mac', 'MacBook', { exit: { use: { mode: 'only', who: who('c-1') }, run: { mode: 'nobody', ask: false } } }), pi = machine('pi', 'Pi'), off = machine('off', 'Away'); m.place = { timezone: 'Europe/Paris', language: 'fr-FR' }; pi.caps = []; off.sleep(); const h = hub([m, pi, off]), k = keeper(h), p = k.shop();
  const offers = await k.exitOffers({}); ok(same(offers.map((x) => [x.name, x.state, (x.place || {}).timezone || null, x.use.mode, x.use.n]), [['MacBook', 'ready', 'Europe/Paris', 'only', 1], ['Pi', 'old', null, 'everyone', 0], ['Away', 'away', null, 'everyone', 0]]) && m.told.length === 0, 'the computers it may choose: one that can, one whose agent is too old, one that is away; no network is opened for the list', offers);
  await k.start(p.id, { why: 'user' }); const runs = k.row(p.id), n = k.heard.length; m.sleep(); const moved = k.exitMoved('mac'), asleep = k.row(p.id).exitLive.state, other = k.exitMoved('pi'); await comes(() => k.heard.length > n); m.wake(); k.exitMoved('mac'); const back = k.row(p.id).exitLive.state;
  ok(runs.exitName === 'MacBook' && runs.exitLive.name === 'MacBook' && runs.exitLive.state === 'open' && runs.proxyLive === null && moved && asleep === 'exit_asleep' && !other && back === 'open' && k.heard.length > n, 'the row of a browser that runs names its computer and says when nothing goes out; every page hears it as the computer comes and goes', { runs: runs.exitLive, moved, asleep, other, back });
  await k.stop(p.id, { why: 'user' }); await k.takes(p.id, ONE); const seen = J(k._reg().browsers[p.id].egress.via), row = (k.list().browsers || {})[p.id] || {}; ok(seen.includes(`"by":"${ONE}"`) && same(row.egress.via, { host: 'mac', reach: 'public' }), 'whose start it was stays the keeper\'s own', { seen, via: row.egress && row.egress.via }); await k.stop(p.id, { why: 'user' }); await k.over(); await h.ends();
}

console.log('— ⑧ the page\'s words');
{
  const W = await import('../src/lib/browser-way-words.js'), PM = await import('../src/lib/browser-proxy-model.js'), NM = await import('../src/lib/browser-new-profile-model.js'), EF = await import('../src/lib/browser-environment-form.js'), E = require('../src/exit-reach.js');
  const T = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`)), codes = [...new Set([...E.PROFILE_EXIT_WHY, ...[...fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8').matchAll(/'(exit_[a-z_]+)'/g)].map((x) => x[1]), 'exit_not_allowed', 'exit_external_browser'])];
  ok(codes.length >= 12 && codes.every((c) => W.WAY_REFUSALS.includes(c) && W.wayWords(c, T).length > 30 && PM.PROXY_REFUSALS.includes(c) && PM.proxyWords(c, T, 'ENGLISH') === W.wayWords(c, T)) && W.wayWords('something_new', T) === '', 'every refusal of this way has the page\'s own sentence, on every road that says a proxy\'s', codes.filter((c) => !W.wayWords(c, T)));
  const VIA = { host: 'mac', reach: 'public' }, live = (o) => ({ host: 'mac', reach: 'public', name: 'MacBook', state: 'open', timezone: 'Europe/Paris', language: 'fr-FR', ...o }), chip = (r) => { const c = W.viaChip(r, T); return c && [c.text, c.warn]; };
  ok(same([chip({}), chip({ exitVia: VIA, exitName: 'MacBook' }), chip({ exitVia: VIA, exitName: 'MacBook', exitLive: live() }), chip({ exitVia: VIA, exitName: 'MacBook', exitLive: live({ state: 'exit_asleep' }) }), chip({ exitVia: { ...VIA, reach: 'network' }, exitName: 'MacBook', exitLive: live() }), chip({ exitVia: VIA, exitName: 'MacBook', exitLive: null }), chip({ exitLive: live() })],
    [null, ['goes out by MacBook', false], ['goes out by MacBook · Europe/Paris', false], ['goes out by MacBook', true], ['goes out by MacBook from its next start', false], ['goes out by MacBook from its next start', false], ['another way out from its next start', false]]), 'the card: the computer, the time zone in use, asleep, and what only the next start changes');
  ok(W.wayLine(live(), T) === '' && W.wayLine(null, T) === '' && W.wayLine(live({ state: 'exit_asleep' }), T).startsWith('MacBook is not connected.') && W.wayLine(live({ state: 'exit_failed' }), T) === W.wayWords('exit_failed', T) && W.wayLine(live({ state: 'odd' }), T).includes('(odd)'), 'the live view\'s line while nothing goes out, and none while all is well');
  const line = (state, place = null) => { const l = W.computerLine({ state, place }, T); return [l.pick, l.old]; }; ok(same([line('ready'), line('old'), line('away'), line('unasked')], [[true, false], [false, true], [true, false], [true, false]]) && new Set(['ready', 'old', 'away', 'unasked'].map((x) => W.computerLine({ state: x }, T).text)).size === 4 && new Set([{ mode: 'nobody' }, { mode: 'only', n: 0 }].map((use) => W.computerWho({ use }, T))).size === 1 && W.computerWho({ use: { mode: 'only', n: 2 } }, T).includes('2 entries'), 'a computer that is away may be chosen, one whose agent is too old may not; who may drive is said beside it');
  const names = ['A', 'B', 'C', 'D', 'E'], left = [W.leftOutWords({ n: 0, names: [] }, 'MacBook', T), W.leftOutWords(null, 'MacBook', T), W.leftOutWords({ n: 1, names: ['A'] }, 'MacBook', T), W.leftOutWords({ n: 2, names: ['A', 'B'] }, 'MacBook', T), W.leftOutWords({ n: 9, names }, 'MacBook', T)];
  ok(left[0] === '' && left[1] === '' && left[2] === '«A» may use this profile and not the network of MacBook, by which it goes out. Its first browser command is refused.' && left[3].startsWith('«A», «B» may use this profile') && left[3].endsWith('The first browser command of each is refused.') && left[4].startsWith('«A», «B», «C», «D», «E» and 4 more may use'), 'the field names whom the computer leaves out, a few by name and the rest by number, and nobody where it leaves out none', left);
  const lefts = [[1, ['A']], [2, ['A', 'B']], [9, names]].map(([n, l]) => W.leftOutWords({ n, names: l }, 'MacBook', (s) => s));
  const body = (o) => NM.createBody({ label: 'Shop', ...o }).body || NM.createBody({ label: 'Shop', ...o }); ok(same(body({ exitVia: { host: 'mac', reach: 'network' } }).exitVia, { host: 'mac', reach: 'network' }) && body({ exitVia: VIA, proxy: 'http://proxy.example.test:3128' }).exitVia === undefined && body({ exitVia: VIA, host: 'other' }).exitVia === undefined && body({}).exitVia === undefined, 'a new profile is sent with the computer that was chosen, and never with two ways out');
  const said = (r) => { const a = EF.autoSaidOf(r).timezone; return [a.value, !!a.computer, !!a.silent]; }; ok(same([said({ exitVia: VIA }), said({ exitVia: VIA, exitLive: live() }), said({ exitVia: VIA, exitLive: live({ timezone: null }) }), said({})], [[null, true, false], ['Europe/Paris', true, false], [null, true, true], [null, false, false]]), 'the environment dialog says whom «Automatic» follows'); ok(EF.autoSaidOf({ exitVia: VIA, exitLive: live(), engineTakesNoPlace: true }).timezone.said === 'engine_takes_none', '…and that it means nothing on an engine that takes none');
  const all = [...codes.map((c) => W.wayWords(c, (s) => s)), W.wayLine(live({ state: 'exit_asleep' }), (s) => s), ...lefts], zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8'); ok(all.every((s) => zh.includes(J(s)) && ja.includes(J(s))), 'each of them in Chinese and in Japanese');
}
cdp.close(); target.s.close(); fake.reap();
report();
