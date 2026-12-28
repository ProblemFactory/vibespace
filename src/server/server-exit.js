'use strict';
/**
 * THIS SERVER'S OWN EXIT, FOUND BY ITSELF — ORCH (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630; PURE rules: src/browser-exit.js). One row for the whole server: the time zone and the country of the place its browsers go
 * out from. A browser without a proxy that nobody set anything for follows it (src/browser-environment.js environmentOf), so an agent's browser in a container says no longer UTC.
 *   · `byItself()` — behind the START of such a browser, never in front of one: at most once in a life of the hub and once a day, an ask without an answer counted, and only once its own mark is on disk; never over what a person typed, confirmed or cleared; not where
 *     the road is not this server's own (a proxy in the environment or in the person's own browser config: the answer would name an exit that road has). It never throws, and nobody waits for it
 *   · `check()` — a person's press: the same one request, and nothing is kept until `keep`
 *   · `inForce(anew, proxied)` — what browsers take now: a place that a service answered rests while they go out through a proxy (src/browser-exit.js inForce); `proxied`: what a conversation's own browser file says of that
 *   · `keep({ timezone, country, how, service })`, `keep({ clear: true })`, `keep({ auto: true })` — a person's: typed, taken from the page or confirmed · cleared (browsers keep the server's clock) · handed back to VibeSpace
 * THE ONE REQUEST: src/server/browser-exit-check.js requestThrough over a forwarder of its own that reaches the service's name alone, straight from this server. The name is looked up once, every answer is judged public
 * (src/address-verdict.js), and the judged address is the one dialled. It says nothing of this server, the person or a profile; the service learns this server's public address and the hour. Of the answer the time zone and the country
 * are read; the address in it is not kept, not logged and not shown.
 */
const net = require('net');
const dns = require('dns');
const X = require('../browser-exit.js');
const EXC = require('./browser-exit-check.js');
const EgressProxy = require('./egress-proxy.js');
const { addressVerdict } = require('../address-verdict.js');

/** `setting(key, default, held)`: a setting, `held` while the settings cannot be read · `state`: { get() → { kept, lastAskAt, last }, put(patch), held(), landed() → is what was put on disk now, waited for a bounded time } in the keeper's own file (while that cannot be read, put refuses by its name) · `direct(proxied)`: is the road of a browser without a proxy this server's own (`proxied`: a conversation's own browser file has the word on that; without it the person's config of today) · `changed()`: the pages hear it */
function create({ setting, state, direct = () => true, changed = () => { }, now = Date.now, log = console, lookup = (n) => dns.promises.lookup(n, { all: true, verbatim: true }), tlsConnect = null, deadlineMs = null, dial = null /* a suite's: where a judged address is dialled (a stand-in on the loopback) */ } = {}) {
  let asked = false;   // …in this life of the hub
  let road = null;   // the road as last looked at: a launch, an ask and the row's own view look anew, a list of profiles does not
  const look = () => (road = direct() === true);
  const kept = () => X.serverExitOf(state.get().kept), service = () => X.serviceOf(setting(X.SERVER_SERVICE_KEY, 'geojs', 'geojs'), setting(X.EXIT_URL_KEY, '', ''));
  const inForce = (anew = true, proxied = undefined) => { const k = kept(); return !k || k.how !== 'service' ? k : X.inForce(k, proxied !== undefined ? direct(proxied) === true : anew || road === null ? look() : road); };   // (what one conversation's file says is that one's alone)
  /** the service's name → where its one request goes: an address that was judged, or nowhere */
  async function wayTo(host) {
    let all; try { all = net.isIP(host) ? [{ address: host }] : await lookup(host); } catch (e) { return { allow: false, why: `the name has no address here (${(e && e.code) || 'error'})` }; }
    all = (Array.isArray(all) ? all : []).map((a) => a && a.address).filter(Boolean);
    return all.length && all.every((a) => addressVerdict(a) === null) ? { allow: true, to: all.find((a) => net.isIP(a) === 4) || all[0] } : { allow: false, why: 'the name has no public address here' };   // (one address is dialled: an IPv4 where there is one, for a server without IPv6 has no way to the other)
  }
  async function ask(s) {
    const host = new URL(s.url).hostname.replace(/^\[|\]$/g, '').toLowerCase();
    const px = EgressProxy.create({ allow: (h) => (String(h || '').toLowerCase() === host ? wayTo(host) : { allow: false, why: 'the exit check reaches its one address only' }), tag: 'exit-check', log: { log() { }, warn() { } }, ...(dial ? { resolve: dial } : {}) });
    try { const port = await px.listen(); return await EXC.requestThrough({ url: s.url, forwarder: `http://127.0.0.1:${port}`, ...(tlsConnect ? { tlsConnect } : {}), ...(deadlineMs ? { deadlineMs } : {}) }); }
    catch (e) { return { ok: false, code: (e && e.code) || 'exit_check_failed', error: 'the exit check failed' }; }
    finally { await px.close({ cut: true }).catch(() => { }); }
  }
  const on = () => setting(X.SERVER_AUTO_KEY, true, false) === true, tell = () => { try { changed(); } catch { /* the pages ask again when they are opened */ } };
  const landed = async () => { try { return typeof state.landed !== 'function' || (await state.landed()) === true; } catch { return false; } };

  async function byItself() {
    try {
      const may = (road) => X.ownAskVerdict({ on: on(), kept: kept(), lastAskAt: Number(state.get().lastAskAt) || 0, asked, direct: road, now: now() });
      let v = may(true); if (v.ask) v = may(look());   // (the road is looked at only where the rest allows an ask)
      if (v.why === 'today' && Number(state.get().lastAskAt) > now()) { state.put({ lastAskAt: now() }); asked = true; }   // a day that lies ahead of the clock is one of today, and tomorrow it is yesterday's; in this life nobody is asked, for the clock may go forward again
      if (!v.ask) return v;
      const s = service(); if (!s.ok) return { ask: false, why: s.code };
      const overtaken = () => { const held = kept(); return !!(held && held.by !== 'itself') || !on(); };   // a person's word that came meanwhile, or the switch
      state.put({ lastAskAt: now() }); asked = true;   // (records that cannot be read refuse the word here, and nobody is asked)
      if (!(await landed())) return { ask: false, why: 'not_landed' };   // ON DISK before it goes out, so that the next life knows of it however this one ends; where it does not land nobody is asked in this life
      if (overtaken()) return { ask: false, why: 'overtaken' };
      const r = await ask(s), f = r.ok ? X.foundOf(r) : r;
      if (overtaken()) return { ask: true, found: false, why: 'overtaken' };
      if (!f.ok) { state.put({ last: { at: now(), service: s.id, code: String(f.code || 'exit_check_failed') } }); log.log?.(`[browser] this server's exit: ${s.id} gave no answer (${f.code || 'an error'}); nothing changes`); tell(); return { ask: true, found: false, why: f.code }; }
      state.put({ kept: { timezone: f.timezone, country: f.country, at: now(), by: 'itself', how: 'service', service: s.id }, last: null }); log.log?.(`[browser] this server's exit found (${s.id}): new browsers without a proxy follow it`); tell(); return { ask: true, found: true };
    } catch (e) { log.warn?.(`[browser] this server's exit was not looked for (${(e && e.code) || 'an error'})`); return { ask: false, why: 'failed' }; }
  }
  /** → { ok: true, read: { timezone, country }, service } | { ok: false, code, … } */
  async function check() {
    if (setting(X.SERVER_SERVICE_KEY, 'geojs', null) === null) return { ok: false, code: 'browser_settings_unread', error: 'VibeSpace\'s settings cannot be read right now; nothing was checked' };
    if (!look()) return { ok: false, code: 'exit_road_not_direct', error: 'browsers without a proxy of their own leave by a proxy here (this server\'s environment or your own browser config names one), so a check could state an exit they do not use' };
    const s = service(); if (!s.ok) return { ok: false, code: s.code, error: s.error };
    const r = await ask(s); if (!r.ok) return { ok: false, code: r.code, error: r.error, ...(r.detail ? { detail: r.detail } : {}) };
    const a = X.readExitAnswer(r); if (!a.ok) return { ok: false, code: 'exit_answer_unreadable', kind: a.kind, ...(a.kind === 'status' ? { status: r.status } : {}), error: a.said };
    const read = { timezone: a.read.timezone, country: X.countryCode(a.read.country) }; if (!read.timezone && !read.country) return { ok: false, code: 'exit_answer_unknown', error: 'the answer names no time zone and no country that are known here' };
    return { ok: true, read, service: s.id };
  }
  function keep(input) {
    const o = input && typeof input === 'object' ? input : {};
    if (o.auto === true) { asked = false; state.put({ kept: null, lastAskAt: 0, last: null }); tell(); return { ok: true, exit: view() }; }
    if (o.clear === true) { state.put({ kept: { none: true, by: 'person', at: now() }, last: null }); tell(); return { ok: true, exit: view() }; }
    const v = X.serverRecordOf(o, { now: now() }); if (!v.ok) return v;
    state.put({ kept: v.value, last: null }); tell(); log.log?.(`[browser] this server's exit kept (${v.value.how})`); return { ok: true, exit: view() };
  }
  /** what the settings' row and its dialog draw */
  function view() {
    const s = service(), st = state.get(), l = st.last && typeof st.last === 'object' ? st.last : null;
    return { ...(state.held && state.held() ? { unread: true } : {}), kept: kept(), auto: on(), service: s.ok ? { id: s.id, name: s.name } : { id: 'own', name: '', code: s.code }, last: l && Number(l.at) > 0 ? { at: Number(l.at), service: X.SERVICE_IDS.includes(l.service) ? l.service : null, code: String(l.code || '').slice(0, 60) } : null, spent: asked || !!(Number(st.lastAskAt) && now() - Number(st.lastAskAt) < X.DAY_MS) /* the ask of this life, or of today, is made */, direct: look(), own: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null } };
  }
  return { kept, inForce, byItself, check, keep, view };
}

module.exports = { create };
