// THE WORLD OF A NETWORK THAT IS LENT (row B-1c15), shared by test-exit-profile (the lending alone) and test-exit-keeper (the real browser keeper over it): a site that answers, paired machines whose agents open the real door
// (src/agentd/socks-door.js), and a hub that holds their lists in the real store. In-process: loopback sockets alone; the machine, its link and its name lookups are stand-ins.
import { scratch } from '../scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import net from 'node:net';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), D = require('../../src/agentd/socks-door.js'), Egress = require('../../src/server/egress-proxy.js'), GM = require('../../src/grant-model.js'), GS = require('../../src/server/grants-store.js'), { ExitProxyManager } = require('../../src/exit-proxy.js'), E = require('../../src/exit-reach.js');
export const turn = () => new Promise((r) => setImmediate(r)), comes = async (is, ms = 10000) => { const end = Date.now() + ms; while (!is() && Date.now() < end) await turn(); return !!is(); };

/** the site: gives back what it hears, behind «site:» */
export const target = await new Promise((yes) => { const s = net.createServer((c) => { c.on('error', () => { }); c.on('data', (b) => c.write(Buffer.concat([Buffer.from('site:'), b]))); }); s.listen(0, '127.0.0.1', () => yes({ s, port: s.address().port })); });
export const ELSE = [{ address: '192.0.2.9', cidr: '192.0.2.9/24' }], EVERYONE = { use: { mode: 'everyone' }, run: { mode: 'nobody', ask: false } };

/** A PAIRED MACHINE: its agent opens the real door, and closes what a link had as that link ends (src/agentd/agentd.js). `sleep` / `wake`: the link goes, another one comes · `place`: the time zone and the language it says (null: an agent that does not know the question) · `fails`: what its agent answers in place of a door · `ssh`: one that is reached over SSH, whose link is found out by asking (`unlinked`: it could be reached and nobody has linked it yet) */
export function machine(id, name, { exit = EVERYONE, fails = null, ssh = false } = {}) {
  const m = { id, name, deviceId: `dev-${id}`, transport: ssh ? 'ssh' : 'dial', online: true, exit, link: { n: 1 }, doors: new Map(), told: [], closed: [], asked: 0, fails, gate: null, place: null, caps: ['socks-reach', 'locale-facts'] };
  const device = () => ({
    async connect() { return m.link; }, async localeFacts() { if (!m.place) throw Object.assign(new Error('it does not know the question'), { code: 'host_needs_daemon' }); return { ...m.place }; },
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
/** A BROWSER'S REQUEST at a forwarder's port, for a public site's name → its connection (`stands`: it was let through) · a word on it → what the site gave back · both at once, or how the forwarder refused */
export const opensAt = async (port) => { const c = net.connect(port, '127.0.0.1'), o = { c, got: '', gone: false }; c.on('data', (b) => { o.got += b.toString('latin1'); }); c.on('error', () => { }); c.on('close', () => { o.gone = true; }); c.write('CONNECT shop.example:443 HTTP/1.1\r\nHost: shop.example:443\r\n\r\n'); await comes(() => o.got.includes('\r\n\r\n') || o.gone); o.stands = o.got.startsWith('HTTP/1.1 200'); return o; };
export const saysOn = async (o, word) => { if (!o.stands) return ''; o.c.write(word); await comes(() => o.got.endsWith(`site:${word}`) || o.gone); return o.got.endsWith(`site:${word}`) ? `site:${word}` : ''; };
export const goesAt = async (port, word = 'ahoy') => { const o = await opensAt(port), r = o.stands ? await saysOn(o, word) : (/\((\w+)\)\s*$/.exec(o.got) || [])[1] || o.got.split('\r\n')[0]; o.c.destroy(); return r; };

let hubs = 0;
/** A HUB with these machines → the manager, its lists in the real store, and a profile's browser: `goes(id)` sends one request of it through its forwarder → what the site said, or how the forwarder refused */
export function hub(machines, { Of = ExitProxyManager, sessions = new Map() } = {}) {
  const dir = scratch(`exit-profile-${++hubs}`); fs.mkdirSync(dir, { recursive: true }); const grants = GS.create({ dataDir: dir }); grants.seed(GM.rowsOfHosts(machines).rows);
  const h = { machines, held: false, lines: [], outs: new Map() }, rec = (id) => { const m = machines.find((x) => x.id === id); if (!m) throw new Error('host not found'); return m; };
  const hosts = { list: () => machines.map((m) => ({ id: m.id, name: m.name, transport: m.transport, deviceId: m.deviceId, online: m.online })), get: (id) => { if (h.held) throw Object.assign(new Error('unread'), { code: 'hosts-unread' }); return rec(id); }, held: () => h.held, unreadWords: () => 'the machines cannot be read', dialOnline: (dev) => machines.some((m) => m.deviceId === dev && m.online), deviceBounded: (id) => rec(id).device(), setExitAccess: (id, v) => { rec(id).exit = v; }, connectedDevice: (id) => { const m = rec(id); return m.online && !m.unlinked ? { status: () => ({ info: { capabilities: m.caps } }) } : null; } };
  h.ex = new Of({ hosts, grants, log: (l) => h.lines.push(l), sessionsMap: () => sessions, dataDir: dir }); h.grants = grants;
  h.gives = (m, who) => h.ex.setAccess(m.id, { use: who ? { mode: 'only', who } : { mode: 'everyone' }, base: E.exitStamp(h.ex.access(m.id)) });   // the person's own change of «who can use it»
  h.lend = (id, m, o = {}) => h.ex.lendProfile(id, { hostId: m.id, reach: 'public', by: 'system:test', ...o }).then((r) => r.reach, (e) => e.code);
  h.out = async (id) => { if (!h.outs.has(id)) { const px = Egress.create({ allow: () => ({ allow: true }), upstream: () => h.ex.profileUpstream(id), log: { log() { }, warn() { } } }); await px.listen({ port: 0 }); h.outs.set(id, px); } return h.outs.get(id); };
  h.opens = async (id) => opensAt((await h.out(id)).port()); h.says = saysOn; h.goes = async (id, word) => goesAt((await h.out(id)).port(), word);
  h.ends = async () => { for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); for (const px of h.outs.values()) await px.close({ cut: true }).catch(() => { }); for (const m of machines) m.drop(); };
  return h;
}
