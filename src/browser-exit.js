'use strict';
/**
 * THE EXIT CHECK — PURE (lane cli-update-needs-nothing; the owner 2026-11-17 «A就行»). A person checks a browser profile's proxy EXIT
 * — its public address, country and time zone — ONLY by pressing a button; the check goes THROUGH that profile's proxy (the keeper's
 * forwarder, src/server/egress-proxy.js) to ONE check address the owner sets (`browser.exitCheckUrl` — empty by default; the tree
 * names no third-party address); nothing is kept until the person confirms; never on a timer, never at a launch. The kept answer is
 * handed to an engine plugin at its launch (resolve-launch's optional `egress` object — the names settled with the plugin's
 * conversation: publicIp, country, timezone, checkedAt, source).
 *   · checkUrlVerdict — the address: https only, no login in it, no address literal of a private / loopback / link-local range
 *   · readExitAnswer  — the owner's address answers in ITS shape: a JSON object read TOLERANTLY by a short stated list of key names
 *     (top level, or ONE nested object `location` / `geo`); anything else is said for what it is, never guessed
 *   · zoneVerdict     — a real IANA zone name, judged by the runtime's own date formatter; an offset or an abbreviation refused
 *   · egressRecordOf  — what is kept on the profile, under the hand-over's own names (no mapping to get wrong)
 *
 * …AND THIS SERVER'S OWN EXIT (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630) — for the browsers WITHOUT a proxy, one row for the whole
 * server. The word of 2026-11-17 above stands for every profile with a proxy: by a press alone. This one VibeSpace finds BY ITSELF: once, behind
 * the first start of a browser without a proxy while the row is empty; after that only in a new life of the hub, and once a day at most (an ask
 * that nobody answered counts). No start waits for it, no answer changes nothing, one switch turns it off (`browser.serverExitAuto`).
 *   · SERVICES        — who may be asked: two built in, by their public names, or the owner's own check address; one is chosen in the settings
 *   · ownAskVerdict   — may it ask by itself now, or why not
 *   · foundOf         — the answer of an ask by itself → a time zone AND a country that are known, or it is no answer. The address is never kept
 *   · serverExitOf    — what is kept, judged again at every read of the file · serverRecordOf: what a person types or confirms
 */
const EXIT_URL_KEY = 'browser.exitCheckUrl';
const DEADLINE_MS = 8000;
const BODY_CAP = 64 * 1024;
// the request: one GET, a fixed short header list, a generic client name — nothing names the instance, the person, the profile or a version
const REQUEST_HEADERS = Object.freeze({ Accept: 'application/json', 'User-Agent': 'exit-check', Connection: 'close' });
// THE SHORT STATED LIST — the key names common services use for each fact (no vendor's name, no per-vendor code)
const KEYS = Object.freeze({
  publicIp: Object.freeze(['ip', 'query', 'address', 'origin']),
  country: Object.freeze(['country_code', 'countryCode', 'country', 'country_name']),
  timezone: Object.freeze(['timezone', 'time_zone', 'timeZone', 'tz']),
});
const NESTED = Object.freeze(['location', 'geo']);
const str = (v) => (v == null ? '' : String(v));

function privateHost(h) {
  const x = str(h).toLowerCase().replace(/^\[|\]$/g, '');
  if (x === 'localhost' || x.endsWith('.localhost')) return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(x);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  if (x.includes(':')) return x === '::1' || x === '::' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^::ffff:/.test(x);
  return false;
}
/** The check address → { ok: true, value } (the URL as stored) | { ok: false, code, error }; empty → { ok: true, value: '' }. */
function checkUrlVerdict(v) {
  const s = str(v).trim();
  if (!s) return { ok: true, value: '' };
  let u;
  try { u = new URL(s); } catch { return { ok: false, code: 'exit_url_invalid', error: 'the exit check address must be an https address, like https://check.example.org/json' }; }
  if (u.protocol !== 'https:') return { ok: false, code: 'exit_url_invalid', error: 'the exit check address must be an https address' };
  if (u.username || u.password) return { ok: false, code: 'exit_url_invalid', error: 'the exit check address carries no user name or password' };
  if (privateHost(u.hostname)) return { ok: false, code: 'exit_url_invalid', error: 'the exit check address must be a public one — not this machine or a private network' };
  return { ok: true, value: u.href };
}
const scalar = (v) => {
  if (typeof v === 'string' || typeof v === 'number') return str(v).trim();
  // a time zone answered as an object ({ id } / { name }) — the one nested form the list reads
  if (v && typeof v === 'object' && !Array.isArray(v)) { const z = v.id != null ? v.id : v.name; return typeof z === 'string' ? z.trim() : ''; }
  return '';
};
function pick(obj, fact) {
  for (const k of KEYS[fact]) if (obj && Object.prototype.hasOwnProperty.call(obj, k)) { const x = scalar(obj[k]); if (x) return x; }
  for (const n of NESTED) { const o = obj && obj[n]; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of KEYS[fact]) if (Object.prototype.hasOwnProperty.call(o, k)) { const x = scalar(o[k]); if (x) return x; } }
  return '';
}
/** The answer → { ok: true, read: { publicIp, country, timezone } } (at least one fact read) | { ok: false, kind, said }. */
function readExitAnswer({ status = 0, contentType = '', body = '' } = {}) {
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : str(body);
  const ct = str(contentType).toLowerCase();
  if (status >= 300 && status < 400) return { ok: false, kind: 'redirect', said: `the address answered a redirect (${status}) — a redirect is never followed` };
  if (status && (status < 200 || status >= 300)) return { ok: false, kind: 'status', said: `the address answered ${status}` };
  if (!text.trim()) return { ok: false, kind: 'empty', said: 'the address answered nothing' };
  let j;
  try { j = JSON.parse(text); } catch { j = undefined; }
  if (j === undefined) {
    const html = /html/.test(ct) || /^\s*</.test(text);
    return { ok: false, kind: html ? 'html' : 'text', said: html ? 'the address answered a web page, not JSON' : `the address answered plain text, not JSON${ct ? ` (${ct.slice(0, 60)})` : ''}` };
  }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { ok: false, kind: 'json', said: 'the address answered JSON that is not an object' };
  const ip0 = pick(j, 'publicIp').split(',')[0].trim(), z0 = zoneVerdict(pick(j, 'timezone'));
  const read = { publicIp: ipLiteral(ip0) ? ip0 : '', country: pick(j, 'country'), timezone: z0.ok ? z0.value : '' };   // an address literal or empty; the zone canonical (or empty)
  if (!read.publicIp && !read.country && !read.timezone) return { ok: false, kind: 'json', said: 'the address answered JSON without an address, a country or a time zone in it' };
  return { ok: true, read };
}
/** An IP address literal (v4 dotted, or v6) — PURE (no runtime module): the public address is one, or empty. */
function ipLiteral(v) {
  const s = str(v).trim();
  if (/^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(s)) return true;
  if (!s.includes(':') || /[^0-9a-fA-F:.]/.test(s)) return false;
  try { return new URL(`http://[${s}]/`).hostname.length > 2; } catch { return false; }
}
/** A real IANA zone name (the runtime's own formatter decides; an offset or an abbreviation refused, with one example). */
function zoneVerdict(v) {
  const z = str(v).trim();
  const say = (why) => ({ ok: false, code: 'exit_timezone_invalid', error: `${why} — give a zone name like Asia/Shanghai` });
  if (!z) return { ok: true, value: '' };
  if (/^[+\-−]\d|^(?:utc|gmt)\s*[+\-−]\s*\d/i.test(z) || /^etc\/gmt[+\-]\d/i.test(z)) return say(`«${z.slice(0, 40)}» is an offset, not a time zone`);
  if (z.toUpperCase() !== 'UTC' && !z.includes('/')) return say(`«${z.slice(0, 40)}» is an abbreviation, not a time zone`);   // UTC in any case (B-9584 U1 r617: the runtime spells it UTC)
  let canon = '';
  try { canon = new Intl.DateTimeFormat('en-US', { timeZone: z }).resolvedOptions().timeZone; } catch { return say(`«${z.slice(0, 40)}» is not a time zone`); }
  return { ok: true, value: canon || z };   // kept in its CANONICAL spelling (asia/tokyo ⇒ Asia/Tokyo)
}
/** What is kept on the profile (and handed to an engine plugin at its launch), under the hand-over's own names. */
function egressRecordOf({ publicIp = '', country = '', timezone = '', source = 'typed' } = {}, { now = 0 } = {}) {
  const tz = zoneVerdict(timezone);
  if (!tz.ok) return tz;
  const ip = str(publicIp).trim(), c = str(country).trim();
  if (ip && !ipLiteral(ip)) return { ok: false, code: 'exit_ip_invalid', error: 'the public address is one IP address, like 203.0.113.7 or 2001:db8::1' };
  if (c.length > 64) return { ok: false, code: 'exit_country_invalid', error: 'the country is at most 64 characters' };
  if (!ip && !c && !tz.value) return { ok: false, code: 'exit_empty', error: 'give at least one of the public address, the country or the time zone' };
  return { ok: true, value: { publicIp: ip, country: c, timezone: tz.value, checkedAt: Number(now) || 0, source: source === 'measured' ? 'measured' : 'typed' } };
}
// ── THIS SERVER'S OWN EXIT ──
const SERVER_AUTO_KEY = 'browser.serverExitAuto', SERVER_SERVICE_KEY = 'browser.serverExitService', DAY_MS = 24 * 3600 * 1000;
/** who is asked: one GET of its address, with the headers above and nothing else. `own`: the owner's check address (EXIT_URL_KEY) */
const SERVICES = Object.freeze({
  geojs: Object.freeze({ name: 'GeoJS', url: 'https://get.geojs.io/v1/ip/geo.json' }),
  ipwhois: Object.freeze({ name: 'ipwho.is', url: 'https://ipwho.is/' }),
});
const SERVICE_IDS = Object.freeze([...Object.keys(SERVICES), 'own']);
/** the service the settings name → { ok: true, id, name, url } | { ok: false, code } — an unknown word is the first one */
function serviceOf(id, ownUrl = '') {
  if (id !== 'own') { const k = Object.prototype.hasOwnProperty.call(SERVICES, id) ? id : 'geojs'; return { ok: true, id: k, ...SERVICES[k] }; }
  const u = checkUrlVerdict(ownUrl); if (!u.ok) return { ok: false, code: u.code, error: u.error };
  return u.value ? { ok: true, id: 'own', name: new URL(u.value).hostname, url: u.value } : { ok: false, code: 'exit_url_unset', error: 'no exit check address is set' };
}
/** a country by its ISO code (two letters that the runtime has a name for) → 'JP', or '' */
function countryCode(v) {
  const c = str(v).trim().toUpperCase(); if (!/^[A-Z]{2}$/.test(c)) return '';
  try { const n = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }).of(c); return n && n !== c && c !== 'ZZ' ? c : ''; } catch { return ''; }
}
/** MAY VIBESPACE ASK BY ITSELF NOW → { ask: true } | { ask: false, why }. `kept`: serverExitOf's row or null · `lastAskAt`: the last ask by itself, answered or not · `asked`: one was made in this life of the hub · `direct`: the road of
 *  a browser without a proxy is this server's own (no proxy in its environment, none in the person's own browser config) */
function ownAskVerdict({ on = false, kept = null, lastAskAt = 0, asked = false, direct = false, now = 0 } = {}) {
  if (on !== true) return { ask: false, why: 'off' };
  if (kept && kept.by !== 'itself') return { ask: false, why: 'by_hand' };   // typed, checked or cleared by a person: that stands
  if (asked) return { ask: false, why: 'asked' };
  if (lastAskAt && now - lastAskAt < DAY_MS) return { ask: false, why: 'today' };   // (one that lies ahead of the clock too: the clock was set back since)
  return direct === true ? { ask: true } : { ask: false, why: 'not_direct' };
}
/** the answer of an ask by itself → { ok: true, timezone, country } | { ok: false, code } */
function foundOf(answer) {
  const a = readExitAnswer(answer || {}); if (!a.ok) return { ok: false, code: 'exit_answer_unreadable', kind: a.kind };
  const country = countryCode(a.read.country); return a.read.timezone && country ? { ok: true, timezone: a.read.timezone, country } : { ok: false, code: 'exit_answer_unknown' };
}
/** WHAT IS KEPT, from the file or from anybody → the row, or null (nothing kept, or not to be read): { timezone, country, at, by: 'itself' | 'person', how: 'service' | 'typed' | 'page', service }, or { none: true, by: 'person', at }: a
 *  person cleared it, so browsers keep this server's own clock and it is not filled again by itself */
function serverExitOf(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : null; if (!o) return null; const at = Number(o.at) > 0 ? Number(o.at) : 0;
  if (o.none === true) return { none: true, by: 'person', at };
  const z = zoneVerdict(o.timezone), timezone = z.ok ? z.value : '', country = countryCode(o.country); if (!timezone && !country) return null;
  const how = ['service', 'typed', 'page'].includes(o.how) ? o.how : 'typed';
  return { timezone, country, at, by: o.by === 'itself' && how === 'service' ? 'itself' : 'person', how, service: how === 'service' && SERVICE_IDS.includes(o.service) ? o.service : null };
}
/** …AS BROWSERS TAKE IT NOW: what a service answered is the place of this server's OWN road. Where browsers without a proxy go out through one (`direct` false) that is not their place, and it rests until the road is this server's again;
 *  a person's own word (typed, taken from the page) stands for whichever road they take */
const inForce = (kept, direct) => (kept && !kept.none && kept.how === 'service' && direct === false ? null : kept || null);
/** what a person types, takes from the page or confirms behind a check → { ok: true, value } | refused by name */
function serverRecordOf({ timezone = '', country = '', how = 'typed', service = null } = {}, { now = 0 } = {}) {
  const z = zoneVerdict(timezone); if (!z.ok) return z;
  const c = countryCode(country); if (str(country).trim() && !c) return { ok: false, code: 'exit_country_code_invalid', error: `«${str(country).trim().slice(0, 40)}» is not a country code — give two letters like JP` };
  if (!z.value && !c) return { ok: false, code: 'exit_empty', error: 'give at least one of the country or the time zone' };
  return { ok: true, value: serverExitOf({ timezone: z.value, country: c, at: Number(now) || 0, by: 'person', how, service }) };
}
module.exports = { inForce, SERVER_AUTO_KEY, SERVER_SERVICE_KEY, SERVICES, SERVICE_IDS, DAY_MS, serviceOf, countryCode, ownAskVerdict, foundOf, serverExitOf, serverRecordOf, EXIT_URL_KEY, DEADLINE_MS, BODY_CAP, REQUEST_HEADERS, KEYS, NESTED, checkUrlVerdict, readExitAnswer, zoneVerdict, egressRecordOf, privateHost, ipLiteral };
