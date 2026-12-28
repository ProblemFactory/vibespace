'use strict';
/**
 * THE MACHINE'S NETWORK DOOR — DEVICE (node's net / dns / os, and the two shared address rules). The SOCKS5 server an agent opens on its
 * own loopback for a hub that borrows this machine's network (`serve-socks`, src/agentd/agentd.js; the hub's half: src/exit-proxy.js).
 * CONNECT alone, no login (the hub's own listener asks for one), a name is looked up HERE.
 *
 * HOW FAR IT GOES (row B-1c15, 主开发 r18555) — `reach`, one word for the whole server, said by the hub at the open and said back by the agent:
 *   · none said — as ever: whatever this machine reaches. The road of `vibespace-exit use`, by the machine's own list.
 *   · 'public'  — public addresses alone. For a browser whose exit is this machine: any page it opens may name an address, and behind an
 *                 exit the browser itself cannot see what stands behind a name, as one on this machine would.
 *   · 'network' — its own network too (a printer, a router, a company's pages), by a person's tick.
 * In both of these this machine ITSELF is never reached: not its loopback, not the link (a metadata address), and no address of its own, by
 * which a page would come to a service that a firewall keeps for this machine. Its own are the ones its interfaces name, and any address that
 * it would speak to FROM that very address: an interface without a link (a bridge no container uses) is not named by the runtime, and is
 * answered here all the same; and a handful of single addresses that no range names (a cloud's word to its machine, Tailscale's service on it:
 * src/address-verdict.js METADATA, TS_SERVICE). And by 'public' no address inside the network of an interface: at home every device may have a
 * public IPv6 one. A LIST OF INTERFACES THAT CANNOT BE READ, or is empty, says nothing of what is this machine's: such a door is not opened, and
 * one that stands refuses until it reads again (主开发 r18608).
 *
 * THE ADDRESS JUDGED IS THE ADDRESS CONNECTED TO. A name is looked up once, EVERY answer is judged, one that may not be reached refuses the
 * whole name (a name that mixes both is the trick this is for), and the connection is handed those answers in place of a lookup of its own:
 * it still tries one after another, as Node does. When it stands, the address on its other end is held against the same answers once more,
 * before a byte passes. A refusal is SOCKS' own «not allowed by the ruleset» (2), a name without an address «host unreachable» (4).
 */
const net = require('net');
const dgram = require('dgram');
const dns = require('dns');
const os = require('os');
const { v4n, v6groups, addressVerdict, carriedV4, METADATA, TS_SERVICE } = require('../address-verdict.js');
const { machineVerdict } = require('../egress-fence.js');

const REACHES = Object.freeze(['public', 'network']);
const REFUSED = 0x02, UNKNOWN_HOST = 0x04;
/** so many answers of a name are asked about and handed on, though all are judged: a far site's name may carry thousands, and each question is a socket of the machine that carries every session */
const WAYS_MAX = 16;

/** an address as [its bits, its number], an IPv4 written as an IPv6 one («mapped») as the IPv4 it is; null: no address */
function bitsOf(ip) {
  const n = v4n(ip); if (n != null) return [32, BigInt(n)];
  const g = v6groups(ip); if (!g) return null;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return [32, BigInt(g[6]) * 65536n + BigInt(g[7])];
  return [128, g.reduce((a, x) => a * 65536n + BigInt(x), 0n)];
}
/** one spelling for one address */
const keyOf = (ip) => { const b = bitsOf(ip); return b ? b.join(':') : null; };
/** the network of an interface, as the runtime names one («192.168.7.7/24») → [its bits, the bits to leave off, what is left], or null: a width no network of a site has says nothing. An IPv6 link is 64 bits wide whatever
 *  the address says: one that a router gave out (DHCPv6) is named with 128, and its neighbours stand beside it all the same */
function netOf(cidr) {
  const [at, width] = String(cidr || '').split('/'), b = bitsOf(at), w = Number(width);
  if (!b || !(w >= (b[0] === 32 ? 8 : 32) && w <= b[0])) return null;
  const off = BigInt(b[0] - (b[0] === 32 ? w : Math.min(w, 64))); return [b[0], off, b[1] >> off];
}
/** this machine's own addresses with their networks, read at each ask: an interface comes and goes → [{ address, cidr }] */
const ownNow = () => Object.values(os.networkInterfaces()).flat().filter(Boolean);
/** …or it throws, by one name: a list that cannot be read, or that is empty (a machine has its loopback at least), is no answer */
function ownOf(read) {
  let l = null, why = 'the list is empty'; try { l = read(); } catch (e) { why = (e && e.code) || 'an error'; }
  if (!Array.isArray(l) || !l.length) throw Object.assign(new Error(`this machine's own addresses cannot be read (${why})`), { code: 'no-interfaces' });
  return l;
}
/** …as the verdict asks them, made once a list: a name may have thousands of answers → { keys, nets } */
const facts = new WeakMap();
const factsOf = (own) => { let f = facts.get(own); if (!f) facts.set(own, f = { keys: new Set(own.map((x) => keyOf(x.address))), nets: own.map((x) => netOf(x.cidr)).filter(Boolean) }); return f; };
const INSIDE = new Set([...METADATA, ...TS_SERVICE].map(keyOf));
/** the address this machine would speak from to that one, or null: no way there. A datagram socket that is told its other end sends nothing.
 *  On Windows it is not asked ('': not known), for a program that binds one may bring up the firewall's question there; the runtime names every adapter that is up */
const speaksFrom = ({ address, family }, { platform = process.platform, socket = dgram.createSocket } = {}) => (platform === 'win32' ? Promise.resolve('') : new Promise((yes) => {
  const s = socket(family === 6 ? 'udp6' : 'udp4'), end = (v) => { try { s.close(); } catch { } yes(v); };
  s.once('error', () => end(null));
  s.connect(9, address, (e) => { let from = null; try { from = e ? null : s.address().address; } catch { } end(from); });
}));
/** MAY THIS ADDRESS BE REACHED → null, or why not. In each of its forms: an IPv4 that an IPv6 address carries (a translator's, a tunnel's) is asked like the address itself */
function reachVerdict(ip, reach, own = []) {
  if (!REACHES.includes(reach)) return `«${String(reach).slice(0, 20)}» is no reach this machine knows`;
  if (!keyOf(ip)) return `${String(ip).slice(0, 60)} is not an address`;
  const forms = [ip, ...carriedV4(ip)].map(bitsOf), keys = forms.map((b) => b.join(':')), { keys: mine, nets } = factsOf(own);
  if (keys.some((k) => INSIDE.has(k))) return `${ip} is a service of this machine or of its cloud`;
  const why = reach === 'public' ? addressVerdict(ip) : machineVerdict(ip); if (why) return why;
  if (keys.some((k) => mine.has(k))) return `${ip} is this machine`;
  return reach === 'public' && nets.some(([bits, off, net]) => forms.some((f) => f[0] === bits && f[1] >> off === net)) ? `${ip} is in this machine's own network` : null;
}

/** A NAME OR AN ADDRESS, LOOKED UP ONCE AND JUDGED → { ok, addresses: [{ address, family }] } | { ok: false, code, why } */
async function judged(host, reach, { lookup = (n) => dns.promises.lookup(n, { all: true, verbatim: true }), own = ownNow, verdict = reachVerdict, from = speaksFrom } = {}) {
  const h = String(host || '').replace(/^\[|\]$/g, '');
  if (!h) return { ok: false, code: UNKNOWN_HOST, why: 'no host was named' };
  let all;
  if (net.isIP(h)) all = [{ address: h, family: net.isIP(h) }];   // (an address as the runtime reads one: «0177.0.0.1» is a name to it, and the system's lookup says which address it means)
  else { try { all = await lookup(h); } catch (e) { return { ok: false, code: UNKNOWN_HOST, why: `the name has no address here (${(e && e.code) || 'error'})` }; } }
  all = (Array.isArray(all) ? all : []).filter((a) => a && typeof a.address === 'string' && a.address).map((a) => ({ address: a.address, family: Number(a.family) === 6 ? 6 : 4 }));
  if (!all.length) return { ok: false, code: UNKNOWN_HOST, why: 'the name has no address here' };
  const mine = ownOf(own);
  for (const a of all) { const why = verdict(a.address, reach, mine); if (why) return { ok: false, code: REFUSED, why }; }
  const some = all.slice(0, WAYS_MAX), at = await Promise.all(some.map((a) => from(a))), self = some.find((a, i) => at[i] !== null && keyOf(at[i]) === keyOf(a.address));
  if (self) return { ok: false, code: REFUSED, why: `${self.address} is this machine` };
  const ways = some.filter((_, i) => at[i] !== null);   // (one there is no way to is not handed on: nothing could be said of it, and a machine without IPv6 has such an answer for most names)
  return ways.length ? { ok: true, addresses: ways } : { ok: false, code: UNKNOWN_HOST, why: 'this machine has no way to that address' };
}
/** the lookup a connection is given: the judged answers, whatever it asks and however often */
const handsOut = (addresses) => (_host, opts, cb) => {
  const f = Number(opts && opts.family) || 0, l = f === 4 || f === 6 ? addresses.filter((a) => a.family === f) : addresses;
  if (!l.length) { cb(Object.assign(new Error('no judged address of that family'), { code: 'ENOTFOUND' })); return; }
  if (opts && opts.all) cb(null, l.map((a) => ({ ...a }))); else cb(null, l[0].address, l[0].family);
};

const REPLY = (code) => Buffer.from([0x05, code, 0x00, 0x01, 0, 0, 0, 0, 0, 0]);

/** The server (not listening yet). `reach`: above, or null · `log`: the agent's own. The rest are a suite's stand-ins.
 *  WHATEVER IS THROWN IN THE HANDLING OF A LENT CONNECTION ENDS THAT ONE CONNECTION (主开发 r18565 / r18568), never the agent, which carries every session of
 *  its machine and catches nothing by itself: `safe`, round every handler of a connection. The log says it once for a door, whoever knocks and however often */
function create({ reach = null, log = () => { }, lookup, own, verdict, from, connect = (o) => net.connect(o) } = {}) { // nagle: ok — the exit SOCKS egress, never a picture
  if (reach !== null && !REACHES.includes(reach)) throw Object.assign(new Error(`«${String(reach).slice(0, 20)}» is no reach this machine knows`), { code: 'bad-reach' });
  if (reach !== null) ownOf(own || ownNow);   // (what is this machine's cannot be said: no such door is opened, and the hub hears why by its name)
  const seams = { ...(lookup ? { lookup } : {}), ...(own ? { own } : {}), ...(verdict ? { verdict } : {}), ...(from ? { from } : {}) }, told = new Set();
  const say = (what, e) => { if (told.has(what)) return; told.add(what); log(`serve-socks: a connection was ${what} (${(e && e.code) || 'an error'}); said once for this door`); };
  return net.createServer((c) => { // nagle: ok — the exit SOCKS egress, never a picture
    c.on('error', () => { try { c.destroy(); } catch { } });
    let stage = 0; let buf = Buffer.alloc(0); let up = null;
    const fell = (e) => { say('closed, for its handling failed', e); for (const s of [up, c]) { try { if (s) s.destroy(); } catch { } } };
    const safe = (f) => (...a) => { try { return f(...a); } catch (e) { fell(e); } };
    const refuse = (code) => { try { c.write(REPLY(code)); } catch { } try { c.destroy(); } catch { } };
    const dial = (opts, holds) => {
      up = connect(opts); // nagle: ok — the exit SOCKS egress, never a picture
      let stands = false;
      up.on('connect', safe(() => {
        if (holds && !holds(up.remoteAddress)) { try { up.destroy(); } catch { } refuse(REFUSED); return; }   // (whatever a runtime does with the lookup it was given)
        stands = true;
        try { c.write(REPLY(0x00)); } catch { }
        if (buf.length) { try { up.write(buf); } catch { } buf = Buffer.alloc(0); }
        c.pipe(up); up.pipe(c);
      }));
      up.on('error', () => { if (stands) { try { c.destroy(); } catch { } } else refuse(0x05); }); // connection refused (one that stood is cut: an answer of this door in the middle of what the other end sent would be read as its words)
    };
    const onData = safe((chunk) => {
      buf = Buffer.concat([buf, chunk]);
      // ── greeting: 05 NMETHODS METHODS… → reply no-auth ──
      if (stage === 0) {
        if (buf.length < 2) return;
        if (buf[0] !== 0x05) { try { c.destroy(); } catch { } return; }
        const n = buf[1];
        if (buf.length < 2 + n) return;
        try { c.write(Buffer.from([0x05, 0x00])); } catch { return; }
        buf = buf.subarray(2 + n); stage = 1;
      }
      // ── request: 05 CMD 00 ATYP ADDR PORT ──
      if (stage === 1) {
        if (buf.length < 4) return;
        const cmd = buf[1], atyp = buf[3];
        let host, portOff;
        if (atyp === 0x01) { if (buf.length < 10) return; host = `${buf[4]}.${buf[5]}.${buf[6]}.${buf[7]}`; portOff = 8; }
        else if (atyp === 0x03) { if (buf.length < 5) return; const l = buf[4]; if (buf.length < 7 + l) return; host = buf.subarray(5, 5 + l).toString('utf8'); portOff = 5 + l; }
        else if (atyp === 0x04) { if (buf.length < 22) return; const p = []; for (let i = 0; i < 16; i += 2) p.push(buf.readUInt16BE(4 + i).toString(16)); host = p.join(':'); portOff = 20; }
        else { refuse(0x08); return; } // atyp not supported
        const port = buf.readUInt16BE(portOff);
        buf = buf.subarray(portOff + 2);
        if (cmd !== 0x01) { refuse(0x07); return; } // only CONNECT
        stage = 2;
        c.removeListener('data', onData);
        c.on('close', () => { try { if (up) up.destroy(); } catch { } });
        // connect to host:port ON THIS DEVICE — the egress. A domain resolves
        // via the device's own resolver (socks5h semantics).
        c.pause();   // (what the client sends meanwhile waits in its socket: nothing reads it until the way is open)
        if (reach === null) { dial({ host, port }); return; }
        judged(host, reach, seams).then(safe((v) => {
          if (c.destroyed) return;
          if (!v.ok) { refuse(v.code); return; }
          const keys = new Set(v.addresses.map((a) => keyOf(a.address)));
          dial({ host, port, lookup: handsOut(v.addresses) }, (at) => keys.has(keyOf(at)));
        }), (e) => { say('refused, for where it may go could not be judged', e); refuse(0x01); });
      }
    });
    c.on('data', onData);
  });
}

module.exports = { create, judged, reachVerdict, handsOut, speaksFrom, keyOf, REACHES, REFUSED, UNKNOWN_HOST, WAYS_MAX };
