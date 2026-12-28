'use strict';
/**
 * THE ADDRESS VERDICT — PURE (imports nothing). Lifted WORD FOR WORD from src/egress-fence.js (lane webhook-l1-server; it
 * re-exports it) by row B-98ea commit 3 (lane lg-vault-file, 主开发 r7818 (2)): ONE list of the ranges no public destination lives
 * in, for the fence (a resolved address) and for a linked VibeSpace's command table (src/browser-peer-verbs.js — PURE, so it
 * may not require the fence, which loads dns / http / https). `v4n` (dotted IPv4 → number), `v6groups` (IPv6 → 8 groups) and
 * `addressVerdict` (null = public; else the reason). Beside the ranges (主开发 r18608): the few SINGLE addresses that mean the machine
 * itself or its cloud though no range says so (METADATA, TS_SERVICE), one list for the tailnet door (src/tailnet-reach.js) and a
 * machine's network door (src/agentd/socks-door.js); and `carriedV4`, the IPv4s that an IPv6 address carries.
 */
const v4n = (s) => { const p = String(s).split('.').map(Number); return p.length === 4 && p.every((x) => Number.isInteger(x) && x >= 0 && x <= 255) ? ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3] : null; };
const V4_PRIVATE = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]];
/** IPv6 text → 8 groups, or null. */
function v6groups(s) {
  let t = String(s).toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  const m4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(t);
  if (m4) { const n = v4n(m4[1]); if (n == null) return null; t = t.slice(0, -m4[1].length) + `${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`; }
  const parts = t.split('::');
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(':') : [], tail = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const fill = parts.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0 || (parts.length === 1 && head.length !== 8)) return null;
  const g = [...head, ...Array(fill).fill('0'), ...tail].map((x) => (/^[0-9a-f]{1,4}$/.test(x) ? parseInt(x, 16) : NaN));
  return g.length === 8 && g.every((x) => Number.isInteger(x)) ? g : null;
}
/**
 * THE RESOLVED ADDRESS VERDICT (PURE): null = a public address; else the reason. Every private / loopback / link-local
 * / shared / documentation / multicast / reserved range of IPv4 and IPv6, an IPv4-mapped or NAT64 address judged as
 * its IPv4 — and (verify r1 #15, int248 r2) the four other families that embed one: SIIT ::ffff:0:a.b.c.d, 6to4
 * 2002:AABB:CCDD::/48 (its IPv4), Teredo 2001:0::/32 (its server AND its de-obfuscated client IPv4) and the local-use
 * NAT64 prefix 64:ff9b:1::/48 (RFC 8215 — no public destination lives there: refused whole). The fetch connects to exactly the address judged (no second lookup — a rebinding name cannot move it).
 */
function addressVerdict(ip) {
  const s = String(ip || '');
  const n = v4n(s);
  if (n != null) { for (const [b, bits] of V4_PRIVATE) { const m = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0; if (((n & m) >>> 0) === ((v4n(b) & m) >>> 0)) return `${s} is a private or reserved address`; } return null; }
  const g = v6groups(s);
  if (!g) return `${s.slice(0, 60)} is not an address`;
  const embedded = (hi, lo) => `${hi >>> 8}.${hi & 255}.${lo >>> 8}.${lo & 255}`;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return addressVerdict(embedded(g[6], g[7])); // ::ffff:a.b.c.d
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return addressVerdict(embedded(g[6], g[7])); // NAT64
  if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1) return `${s} is a local-use NAT64 address`;                         // RFC 8215 64:ff9b:1::/48
  if (g.slice(0, 4).every((x) => x === 0) && g[4] === 0xffff && g[5] === 0) return addressVerdict(embedded(g[6], g[7])); // SIIT ::ffff:0:0:0/96
  if (g[0] === 0x2002) return addressVerdict(embedded(g[1], g[2]));                                                      // 6to4 2002::/16
  if (g[0] === 0x2001 && g[1] === 0) return addressVerdict(embedded(g[2], g[3])) || addressVerdict(embedded(~g[6] & 0xffff, ~g[7] & 0xffff));   // Teredo
  if (g.every((x) => x === 0) || (g.slice(0, 7).every((x) => x === 0) && g[7] === 1)) return `${s} is a loopback or unspecified address`;
  if ((g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xff00) === 0xff00 || (g[0] === 0x2001 && g[1] === 0x0db8) || (g[0] === 0x0100 && g.slice(1, 4).every((x) => x === 0)) || g.slice(0, 6).every((x) => x === 0)) return `${s} is a private or reserved address`;
  return null;
}

/** where a cloud tells a machine about itself, its credentials among it: the common address, one cloud's IPv6 one, another's inside the shared range, and a third's, which is public by its range */
const METADATA = Object.freeze(['169.254.169.254', 'fd00:ec2::254', '100.100.100.200', '168.63.129.16']);
/** Tailscale's own service on the very machine that asks */
const TS_SERVICE = Object.freeze(['100.100.100.100', 'fd7a:115c:a1e0::53']);

/** every IPv4 an IPv6 address carries, by the families that the verdict above unwraps (mapped, NAT64, SIIT, 6to4, and Teredo's two) → [dotted]; none: [] */
function carriedV4(ip) {
  const g = v4n(ip) == null ? v6groups(ip) : null, at = (hi, lo) => `${hi >>> 8}.${hi & 255}.${lo >>> 8}.${lo & 255}`, none = (from, to) => g.slice(from, to).every((x) => x === 0); if (!g) return [];
  if ((none(0, 5) && g[5] === 0xffff) || (none(0, 4) && g[4] === 0xffff && g[5] === 0) || (g[0] === 0x64 && g[1] === 0xff9b && none(2, 6))) return [at(g[6], g[7])];
  if (g[0] === 0x2002) return [at(g[1], g[2])];
  return g[0] === 0x2001 && g[1] === 0 ? [at(g[2], g[3]), at(~g[6] & 0xffff, ~g[7] & 0xffff)] : [];
}

module.exports = { v4n, v6groups, addressVerdict, carriedV4, V4_PRIVATE, METADATA, TS_SERVICE };
