'use strict';
// THE NAMES A VIBESPACE THAT NOBODY SIGNS IN TO ANSWERS TO (row B-e978, lane bl-fleet). PURE: a request's headers and three lists in, a name or null out; it imports nothing.
// A website may point a name of its own at any address, this machine's too. Its script is then «same origin» with this hub for every browser: the hub's other rules compare what a page says of itself
// (Origin, Sec-Fetch-Site) with the Host of the same request, and the two agree. With a sign-in on, the login's cookie belongs to the name it was given at, so such a page has none. With none on, the name
// is the one thing that tells it apart: so there a request passes only by names that no website can point here.
//   passes     an address in figures; localhost and what stands below it; a name without a dot; the ends of LOCAL_ENDS; the machine's own name; the address this VibeSpace was told it has (`set`),
//              and the names of a certificate of the person's own; and a name that PROVED ITSELF (provenBy, below; `proven`), kept by src/server/instance-url.js
//   never      the address made at the relay (`never`), whatever else says: whoever knows it would get in (主开发 r19339)
// EVERY NAME A REQUEST CARRIES IS JUDGED, and one stranger is enough: the Host, each X-Forwarded-Host, each host of Forwarded, and the Origin. A page's script can set the forwarded ones as it likes, so none of
// them may let a request pass (one exception, handedOn: the name that proved itself together with the Host it came with, beside that Host); it can set neither Host nor Origin. The Origin is there for a proxy in front that writes a local Host and says nothing of the name it was asked by: a press and a socket carry it.
// TWO BOUNDS: a plain read through such a proxy carries no name but the local one, and passes (its page is told by the socket: src/lib/ws.js). And whoever runs the network's own name service can point a name of
// the house here (a stranger's Wi-Fi): these names keep a website out, not the network.

/** what stands for names of one house, one machine, one mesh or one cluster: nobody outside it can point a name below them at an address of their choice.
 *  None is an ending of the public list (read 2026-12-29): .lan, .home, .corp, .intranet and .private are the ones houses and offices took for themselves (RFC 6762, appendix G); .box, some routers' own, IS public */
const LOCAL_ENDS = Object.freeze(['localhost', 'local', 'lan', 'home', 'home.arpa', 'corp', 'intranet', 'private', 'internal', 'localdomain', 'ts.net', 'test', 'svc']);
const FIGURES = /^(?:\d{1,3}(?:\.\d{1,3}){3}|\[[0-9a-f:.]+(?:%[^\]\s]*)?\])$/;   // (with the zone a link's own address needs)
const HOST = /^(\[[0-9a-fA-F:.]+(?:%[^\]\s]*)?\]|[^\s:/?#@[\]\\]+)(?::(\d{1,5}))?$/;

/** `Name:443` → { name: 'name', at: 'name', port: null }; a port that is not the web's own stays in `at` and `port`; null: no host at all */
function hostOf(v) {
  const m = HOST.exec(String(v == null ? '' : v).trim());
  if (!m) return null;
  const name = m[1].toLowerCase().replace(/\.$/, '');
  const port = m[2] && m[2] !== '80' && m[2] !== '443' ? m[2] : null;
  return name ? { name, at: port ? `${name}:${port}` : name, port } : null;
}
/** an address as a person or the hub wrote it (`https://name/…`, `name:3456`, a certificate's `*.name`) → as hostOf, or null */
function hostOfUrl(u) { const s = String(u == null ? '' : u).trim(); if (!s.includes('://')) return hostOf(s.split('/')[0]); try { return hostOf(new URL(s).host); } catch { return null; } }
/** does `told`, a name or a certificate's `*.name` (one label), stand for `name`? */
const stands = (told, name) => (told.startsWith('*.') ? name.split('.').slice(1).join('.') === told.slice(2) : told === name);

/** every host this request names, in order: [{ from, name, at } | { from, name: null }] (null: a header that holds no host) */
function namesOf(headers) {
  const h = headers || {}, out = [], add = (from, v) => { const x = hostOf(v); out.push(x ? { from, ...x } : { from, name: null, at: null, port: null }); };
  if (h.host != null) add('host', h.host);
  if (h['x-forwarded-host'] != null) for (const v of String(h['x-forwarded-host']).split(',')) add('x-forwarded-host', v);
  if (h.forwarded != null) for (const m of String(h.forwarded).matchAll(/(?:^|[;,\s])host=(?:"([^"]*)"|([^;,\s]*))/gi)) add('forwarded', m[1] != null ? m[1] : m[2]);
  const o = h.origin == null ? '' : String(h.origin).trim();
  if (/^https?:/i.test(o)) add('origin', o.replace(/^https?:\/\//i, ''));   // «null» and a program's own scheme name no host: the same-origin rule judges them (src/write-origin.js)
  return out;
}

const below = (name, end) => name === end || name.endsWith('.' + end);
/** is it the address made at the relay: by its name, or by the port it was given there, whatever name or figures stand before it */
const relayed = (x, { never = [], port = null } = {}) => never.some((u) => { const n = hostOfUrl(u); return !!n && (n.at === x.at || (!!n.port && n.port === x.port && n.port !== String(port || ''))); });

/** may ONE name stand for this VibeSpace while nobody signs in to it? `x` = hostOf's; `own` = { machine, set, never, port, proven } (a name, two lists of addresses, the port it listens on, provenBy's answer as it was kept) */
function ownName(x, own = {}) {
  const { machine = '', set = [], proven = null } = own;
  if (!x || !x.name || relayed(x, own)) return false;
  if (FIGURES.test(x.name) || !x.name.includes('.') || LOCAL_ENDS.some((e) => below(x.name, e))) return true;
  if (x.name === String(machine || '').toLowerCase().replace(/\.$/, '') || (proven && (proven.host || proven.name) === x.name)) return true;
  return set.some((u) => { const n = hostOfUrl(u); return !!n && stands(n.name, x.name); });
}

/** does it pass by itself: figures, a name of the house, this machine's? (not: because it was told, or proven) */
const byItself = (x, own) => ownName(x, { machine: (own || {}).machine, port: (own || {}).port });
/** is every name of what was proven (provenBy) one this VibeSpace was told by now? */
const isTold = (e, { set = [] } = {}) => [e.name, e.host].every((n) => !n || ownName({ name: n, at: n, port: null }, { set }));

/** THE PAIR that proved itself (provenBy: a proxy in front writes a name of its own into the Host and hands the true one on). Its Host passes as any proven name does (ownName); the name handed on passes BESIDE THAT HOST
 *  ALONE: a script can write any name beside its own Host, and its own Host is all it cannot choose. `l`: the names of this request that do not pass by themselves */
function handedOn(all, l, own) {
  const k = own && own.proven, host = k && k.host && all.find((x) => x.from === 'host');
  return !!host && host.name === k.host && l.every((x) => x.from !== 'host' && x.name === k.name && !relayed(x, own));
}

/** → null, or the stranger's name of this request: { from, name, at (with its port), relay? (the address made at the relay), behind?, host?, told? }. Where more than one is strange it is the one the browser itself
 *  used (the Origin, else a forwarded one, else the Host), for that is the one the person can tell. `behind`: the Host does not say it, a proxy in front wrote another there, and has to pass the true one on; `host`:
 *  that other name, where it is a stranger's too. `told`: the name the browser used passes, for this VibeSpace was told it, and that Host alone is strange */
function strangerIn(headers, own) {
  const all = namesOf(headers), l = all.filter((x) => !ownName(x, own)); if (!l.length || handedOn(all, l, own)) return null;
  const pick = l.find((x) => x.name && relayed(x, own || {})) || ['origin', 'x-forwarded-host', 'forwarded'].map((f) => l.find((x) => x.from === f && x.name)).find(Boolean) || l[0];
  const x = l.find((y) => y.name === pick.name), host = l.find((y) => y.from === 'host'), relay = !!x.name && relayed(x, own || {});
  const told = x === host && x.name && !relay ? all.find((y) => y.from !== 'host' && !l.includes(y) && !byItself(y, own)) : null, by = told || x;
  return { from: x.from, name: by.name || '', at: by.at || '', ...(relay ? { relay: true } : {}), ...(by.name && (x.from === 'origin' || (host && host.name !== by.name)) ? { behind: true } : {}), ...(host && host.name && by.name && host.name !== by.name ? { host: host.name } : {}), ...(told ? { told: true } : {}) };
}

/** THE NAME THIS VERY REQUEST PROVES TO BE NO STRANGER'S, or null (row B-e978, 主开发 r19351: whoever has a sign-in of a company in front, and none here, never meets a closed door).
 *  A name pointed at this machine by a website cannot be opened over https: nothing on this side has a certificate for it. That a page came by https is said by the proxy that opened it
 *  (X-Forwarded-Proto), but a script may write that word on a request to its own name. So the BROWSER has to say its half too: `Sec-Fetch-Mode: navigate` with `Sec-Fetch-Dest: document`, which it sends for a
 *  page that is opened, over https or at localhost alone, and which no script can write (every Sec- header is the browser's own; measured: scripts/test-own-names-chrome.mjs). A browser too old to say it proves
 *  nothing.
 *  ONE FRONT, and nothing beside it → { name }, or { name, host } where that front writes a name of its own into the Host (a proxy's default: the backend as its configuration spells it) and hands the browser's on: the
 *  two are proven together, and the name handed on passes beside that Host alone (handedOn), so one that a program wrote beside the true Host helps no website's page. More than one name handed on proves nothing, nor does any next to the address made at
 *  the relay; a name is letters, figures, dots and hyphens, never a pattern (`*.name` means a certificate's names elsewhere). What passes already because this VibeSpace was told it is not proven: it needs no place */
const PLAIN = /^(?=.{3,253}$)[a-z0-9_](?:[a-z0-9_.-]*[a-z0-9])?$/;
function provenBy({ method = 'GET', headers = {} } = {}, own = {}) {
  const h = headers || {}, word = (k) => String(h[k] == null ? '' : h[k]).split(',')[0].trim().toLowerCase();
  if (method !== 'GET' || h.origin != null || word('sec-fetch-mode') !== 'navigate' || word('sec-fetch-dest') !== 'document' || word('x-forwarded-proto') !== 'https') return null;
  const all = namesOf(h);
  if (all.some((x) => !x.name || relayed(x, own || {}))) return null;
  const pub = all.filter((x) => !byItself(x, own)), host = (pub.find((x) => x.from === 'host') || {}).name || null, on = [...new Set(pub.filter((x) => x.from !== 'host').map((x) => x.name))];
  const name = on[0] || host, e = host && host !== name ? { name, host } : { name };
  return name && on.length < 2 && PLAIN.test(name) && PLAIN.test(host || name) && !isTold(e, own || {}) ? e : null;
}

/** WHAT STANDS AFTER A PAGE PROVED `e`, while `p` stands (both provenBy's answers; null: none) → the entry, or null: `e` is not taken. ALL HANGS ON THE HOST a request came with, for a website's page has its own there: the
 *  Host that stands gives way to no other, whatever name comes beside it, and takes no name beside it either: where a front writes one Host for whatever name it is asked by, that name could be a website's. Only whoever is
 *  signed in (`sure`) changes it, and the very name that stands beside it, once that one comes as a Host of its own: its proxy passes the Host now, as it should. That Host alone is covered already; but then it is
 *  somebody's own name (`alone`), the name beside it may be one that a program wrote there, and does not take over any more */
function provenNext(p, e, sure = false) {
  if (p && p.name === e.name && (p.host || null) === (e.host || null)) return p;
  if (!p || sure) return e;
  if (e.host) return null;
  if (e.name === (p.host || p.name)) return p.host && !p.alone ? { ...p, alone: true } : p;
  return e.name === p.name && !p.alone ? e : null;
}

module.exports = { LOCAL_ENDS, hostOf, hostOfUrl, namesOf, ownName, strangerIn, provenBy, provenNext, isTold };
