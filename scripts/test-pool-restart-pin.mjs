#!/usr/bin/env node
// A PLAIN RESTART OF THE POOL LANDS ON THE ACCOUNT A PERSON PINNED (row B-3fc9, 主开发 r17311; lane lg-store-writes). A pin made where the pool cannot re-point the conversation at once applies «at its next
// restart». A restart that the pool asked for by itself went to the member the link names all the same: it was judged and counted there, and its resume carried that member past the pin.
//   · by a page and by the hub: it lands on the pin, is counted there, and its resume starts there; a pin made, or taken back, while it stands in the hub's line is read at its turn
//   · a pin that cannot take it now changes nothing: spent, billing paid overage while turns nobody typed may not, or refused by the hour's limit; nor one the pool keeps aside because it has not enough back yet, and
//     told the person so: the pass, the members' sweep, and its hold, which parks it. A refused one does not make a restart onto the member the process is with already
//   · a conversation whose process is with its pin already is not restarted
//   · whether a restart is still owed is the link's to say, never a pin's: one that its page missed, and whose process is where the link puts it already, is not asked again for a pin that is fit again, or that was
//     made meanwhile
//   · where its link does not say who it is with, nobody can say whose provider that is, and the pin does not stand in for it: at the door, and at its turn in the hub's line
//   · one that landed on its pin goes off it when that one is spent, and the line of one that was not made names the place it was for
//   · the members' sweep and the confirm of a terminal's «Move now» name the pin where it can serve, and a sweep's restart never lands on the member that was taken out. (Where the guard then refuses the pin, the
//     restart's own line names the place it was made for)
// The world: scripts/pool-never-bill-world.mjs (the real engine, accounts, guard and line; a page's socket and the hub's end and reopen stood in). Run: node scripts/test-pool-restart-pin.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { ledgerHold } from './lib/ledger-hold.mjs';
import { ck, fail, pass, reading, quietSync, LIVE, WALLED, PAYING, ENG_REL, engMod, engText, OPUS, M, holder, cold, conv, target, countOfKey, until, page, pageSaysYes } from './pool-never-bill-world.mjs';

const D3 = { D: LIVE, Q: LIVE, R: LIVE }, E = (from, to, why, name) => M.load(ENG_REL, anchored(engText, from, to, why), name);
const all = (name, ...faults) => M.load(ENG_REL, faults.reduce((text, [from, to, why]) => anchored(text, from, to, why), engText), name), PRESSED = createRequire(import.meta.url)('../src/write-origin.js').pressOf;
let n = 0; const LOW = { u5: 0.9, u7: 0.4 };   // a tenth of its five hours left: it can serve, and is not returned to
/** the guard's refusals of a restart, by member; `full`: the one that is refused ('*': whichever it is), by the hour's limit or by `why` */
const refusals = (w, full, why = 'hour-cap') => { const g = w.eng.spendGuard, real = g.authorize, no = []; g.authorize = (q) => { const mine = !!q && String(q.reason).startsWith('pool-restart') && q.hold !== false, v = mine && full && q.identity && (full === '*' || q.identity.key === w.id[full]) ? { ok: false, why } : real.call(g, q); if (mine && !(v && v.ok)) no.push(w.tagOf(q.identity && q.identity.key)); return v; }; return no; };
const starts = (w, sid) => w.tagOf(w.eng.poolChooserForModel(w.P, { model: OPUS, resumeOf: 'c-' + sid, pin: (w.sessions.get(sid) || {})._poolPin ? w.sessions.get(sid)._poolPin.memberId : null }));   // where its resume starts
const holds = (w, tag) => { const own = w.am.poolMemberOfSession; w.am.poolMemberOfSession = (...a) => (tag ? { id: w.id[tag], held: true, origin: 'stamp' } : own.apply(w.am, a)); };
const pinTo = (w, sid, tag) => quietSync(() => w.eng.setConversationPin(sid, tag ? w.id[tag] : null, { by: 'user' }));
/** where the last restart a page was asked for lands: the place its message names, else the one its resume carries */
const askedFor = (w, pg, conv) => { const m = pg.sent.map((x) => JSON.parse(x)).filter((x) => x.type === 'pool-auto-switched').pop(); return m ? w.tagOf(m.affected[0].to || (w.eng._crossPlacementOwed.get(conv) || {}).to || null) : null; };
/** one restart of the pool's own, of a conversation whose link names D: `by` a page or the hub; `pin` made before it; `inLine` made (or, null, taken back) while it stands in the hub's line; `held` the member its process
 *  holds; `full` the member the hour's limit (or `why`) refuses; `press` a person's; `own` a move that names R and a model; `other` the member of another provider; `unread` its link does not say,
 *  or ('later') says no more by its turn in the hub's line
 *  → where it was asked to land, where its resume starts, the counts by member, whom the guard refused, how many were asked and made, whether a stamp stands, why it waits and its line, and the restart's own line */
const once = async (eng, { by = 'page', scene = D3, pin = 'Q', inLine = undefined, held = null, full = null, why, press = false, own = false, other = null, unread = false } = {}) => {
  const pg = by === 'page' ? page() : null, w = cold(eng, { scene, road: { maxStarts: 1 } }), sid = 'sess-pin-' + (++n), r = { to: null, starts: null }, s = conv(w, sid, { page: pg }), road = holder.road; if (!pg) s.clients = new Map();
  const refused = refusals(w, full, why), of = w.am.memberProviderOf; if (other) w.am.memberProviderOf = function (id) { return id === w.id[other] ? { id: 'pv-other', kind: 'other' } : of.call(this, id); };
  const later = unread === 'later', unsaid = () => { w.am.poolCurrentFor = (p, id, { told = {} } = {}) => { Object.assign(told, { why: 'unread', code: 'EIO', own: true }); return null; }; }; if (unread && !later) unsaid();
  if (held) holds(w, held); const reopen = road.reopen; road.reopen = async (...a) => { r.starts = starts(w, sid); return reopen(...a); };
  if (pin) pinTo(w, sid, pin); let open = null; if (inLine !== undefined || later) { const shut = new Promise((go) => { open = go; }); road.line.submit({ target: 'claude:c-other', by: 'pool-restart', payload: { cwd: '', actBy: 'pool-restart', run: () => shut.then(() => ({ ok: true })) } }); }
  const out = quietSync(() => w.eng.sendColdRestart(w.P, target(sid, own ? { to: w.id.R, model: OPUS } : {}), Date.now(), press ? { pressed: PRESSED({ headers: { 'sec-fetch-site': 'same-origin' } }) } : {})); if (open) { if (later) unsaid(); else pinTo(w, sid, inLine); open(); }
  if (pg) { r.to = askedFor(w, pg, 'c-' + sid); if (r.to) { quietSync(() => pageSaysYes(w, pg)); r.starts = starts(w, sid); } }
  else { await until(() => road.reopened.length || !s._heldRestartAskedAt, 2000); r.to = r.starts; }
  return { ...r, counts: Object.fromEntries(Object.keys(scene).map((k) => [k, countOfKey(w, w.id[k])]).filter(([, c]) => c > 0)), refused: refused.join(''), asked: out.affected.length, made: pg ? pg.sent.length : road.reopened.length, stamp: !!s._heldRestartAskedAt, waits: w.notices.filter((x) => /-waits/.test(x.key)).length, wait: w.notices.filter((x) => /-waits/.test(x.key)).map((x) => x.text).join(' | '), for: out.waits.map((x) => x.why).join(), line: (w.eng._crossLinesOwed.get('c-' + sid) || {}).text || '' };
};
const on = (r, tag) => r.to === tag && r.starts === tag && JSON.stringify(r.counts) === JSON.stringify({ [tag]: 1 }) && r.asked === 1 && r.made === 1;
/** the unit as it was first handed in (round 761 read it): a carry read as the way out of the place it led to; what is owed asked of the pin; a line that names the pin of one that is owed no more; a sign-in that failed, and a
 *  provider nobody knows, passed over; every refusal, a person's press too, judged for a second place; a second place where its process is; a turn in the hub's line that goes by the place decided before it; a sweep that looks for the pin's rest alone */
const OWED = "lands: (told) => (t.model ? t.to : linkMemberOf(s, told) || (linkLost(told, poolId) ? null : t.to)) }).to;   // ", OWED_PIN = OWED.replace('linkMemberOf(s, told)', 'pinLands(poolId, t, s) || linkMemberOf(s, told)'), LANDING = "lands: (told) => (t.model ? t.to : linkMemberOf(s, told) || (linkLost(told, poolId) ? null : t.to)) }).to;   // B-b189: a link";
const FIRST = all('restart-pin-as-first-made',
  [' && !(carry.restart && !carry.model && carry.to === held) ? carry : null;', ' ? carry : null;', 'a carry that led to where it is'],
  [LANDING, LANDING.replace('linkMemberOf(', 'pinLands(poolId, t, s) || linkMemberOf('), 'the landing asked of the pin'], [OWED + '…by the rule', OWED_PIN + '…by the rule', 'what is owed asked of the pin'],
  ['const pin = at && !thereAlready(poolId, { ...t, to: at }, s) ? pinLands(', 'const pin = at ? pinLands(', 'its line, of one that is owed no more'],
  ['at = t.to || linkMemberOf(s), of = ', 'at = t.to || linkMemberOf(s) || heldPoolMemberFor(s, poolId), of = ', 'the member its process holds, for a link that does not say'], ['if (!at || !sameProvider(of(at), of(to)) || memberAuthFailed(to) || ', 'if ((at && !sameProvider(of(at), of(to))) || ', 'a sign-in that failed, a provider nobody knows'],
  ['pinLands(poolId, { ...t, to: null }, s);', 'pinLands(poolId, t, s);', 'a turn in the line that goes by the place decided before it'],
  [' && !(t.again && thereAlready(poolId, { ...t, to }, s)) && ', ' && ', 'a second place where its process is'], ['isPress(pressed) ? null : besidePin(', 'besidePin(', 'a press judged for a second place'],
  [' && asAsked.has(t) && refusesAccount(av)) {', ' && asAsked.has(t)) {', 'any refusal, at the door'], [' && pin && refusesAccount(av) && besidePin(', ' && pin && besidePin(', 'any refusal, at the hub\'s start'],
  ['if (put && put !== to && !isPress(pressed) && pageRests(sid, put, now) && missedSince(sid, poolPinOf(s, poolId).at)) continue;', '', 'a sweep that looks for the pin\'s rest alone']);
const RELEASE = E('  const pin = s && !s.host && plainRestart(t) && !t.model ? poolPinOf(s, poolId) : null; if (!pin || ', '  return null; const pin = null; if (!pin || ', 'a restart that asks no pin', 'restart-asks-no-pin');

console.log('a plain restart of the pool, and an account the person pinned');
{ const pg = await once(engMod), hub = await once(engMod, { by: 'hub' }), none = await once(engMod, { pin: null });
  ck('(主开发 r17311) a pin on Q, the link on D: the restart a page is asked for lands on Q, is counted there and its resume starts there', on(pg, 'Q'), pg);
  ck('…the hub\'s own the same', on(hub, 'Q'), hub);
  ck('…and with no pin it is as before: the link\'s member', on(none, 'D'), none);
  const a = await once(RELEASE), b = await once(RELEASE, { by: 'hub' });
  ck('RED (the release; loaded, run): it lands on D, is counted there, and its resume passes the pin by', on(a, 'D') && on(b, 'D'), { a, b }); }
{ const made = await once(engMod, { by: 'hub', pin: null, inLine: 'Q' }), back = await once(engMod, { by: 'hub', pin: 'Q', inLine: null }), other = await once(engMod, { by: 'hub', pin: 'Q', inLine: 'R' });
  ck('…a pin made while the restart stands in the hub\'s line is read at its turn, one taken back is no pin any more, and of two the newer one holds', on(made, 'Q') && on(back, 'D') && on(other, 'R'), { made, back, other });
  const r = await once(RELEASE, { by: 'hub', pin: null, inLine: 'Q' }); ck('RED (the release; loaded, run): the one made meanwhile is passed by', on(r, 'D'), r); }
{ const spent = await once(engMod, { scene: { ...D3, Q: WALLED } }), pays = await once(engMod, { scene: { ...D3, Q: PAYING } });
  ck('a pin that cannot take it now changes nothing: one that is spent, one that bills paid overage while turns nobody typed may not', on(spent, 'D') && on(pays, 'D') && !spent.refused && !pays.refused, { spent, pays });
  const a = await once(E(' || !memberCanServe(poolId, to, s, s._webuiId, now)) return null;', ') return null;', 'a pin that is not judged', 'pin-not-judged'), { scene: { ...D3, Q: WALLED } }), b = await once(E("  return pinAllPaysOf(to) === 'overage' && serverSetting('spend.allowOverageTurns') !== true ? null : to;", '  return to;', 'what a pin bills not asked', 'pin-bill-not-asked'), { scene: { ...D3, Q: PAYING } });
  ck('CONTROL (loaded, run): engine copies that do not ask take it to the one that is spent, and to the guard for the bill of the other, who refuses it', a.to === 'Q' && b.refused === 'Q', { a, b }); }
{ const pg = await once(engMod, { full: 'Q' }), hub = await once(engMod, { by: 'hub', full: 'Q' });
  ck('…nor does one the hour\'s limit refuses: a page is asked, and the hub restarts it, for the member the pool put it on, and no line says that it waits: the restart\'s own line names that member', on(pg, 'D') && on(hub, 'D') && pg.refused === 'Q' && hub.refused === 'Q' && pg.waits === 0 && hub.waits === 0 && [pg, hub].every((r) => r.line.includes(' was restarted on acct-d ')), { pg, hub });
  const a = await once(E('if ((!av || !av.ok) && asAsked.has(t) && refusesAccount(av)) {', 'if (false) {', 'a refused pin that waits (the door)', 'pin-refused-waits-door'), { full: 'Q' }), b = await once(E('if ((!av || !av.ok) && pin && refusesAccount(av) && besidePin(poolId, { ...t, to: null }, s, pin)) {', 'if (false) {', 'a refused pin that waits (the hub)', 'pin-refused-waits-hub'), { by: 'hub', full: 'Q' });
  ck('CONTROL (loaded, run): engine copies that judge the pin alone leave the conversation where it is, and its line says that it waits', a.made === 0 && a.waits === 1 && b.made === 0 && b.waits === 1, { a, b }); }
{ const stays = (r) => r.made === 0 && r.waits === 1 && !r.stamp && r.refused === 'Q' && !Object.keys(r.counts).length, two = async (eng, o) => ({ pg: await once(eng, { full: 'Q', ...o }), hub: await once(eng, { by: 'hub', full: 'Q', ...o }) });
  const at = await two(engMod, { held: 'D' }), spent = await two(engMod, { scene: { ...D3, D: WALLED } });
  ck('…but not where that is the member its process is with, or one that cannot serve it: it waits for its pin, and its line says so', [at.pg, at.hub, spent.pg, spent.hub].every(stays), { at, spent });
  const a = await two(E(' && to !== heldPoolMemberFor(s, poolId) && ', ' && ', 'a refused pin beside its own process', 'pin-refused-restarts-in-place'), { held: 'D' }), b = await two(E(' && memberCanServe(poolId, to, s, s._webuiId, now) ? to : null;', ' ? to : null;', 'a refused pin and a spent place', 'pin-refused-onto-a-spent-one'), { scene: { ...D3, D: WALLED } });
  ck('CONTROL (loaded, run): engine copies that do not look restart it onto the member it is with, and onto the one that is spent', [a.pg, a.hub, b.pg, b.hub].every((r) => r.made === 1 && r.counts.D === 1) && a.pg.to === 'D' && a.hub.to === 'D' && b.pg.to === 'D', { a, b }); }   // (no resume starts on the one that is spent: the chooser places that one anew)
{ const pg = await once(engMod, { held: 'Q' }), hub = await once(engMod, { by: 'hub', held: 'Q', pin: null, inLine: 'Q' }), none = (r) => r.made === 0 && !r.stamp && !Object.keys(r.counts).length;
  ck('a conversation whose process is with its pin is not restarted: not asked, and one that stands in the line already ends nothing', none(pg) && pg.asked === 0 && none(hub), { pg, hub });
  const a = await once(RELEASE, { held: 'Q' }); ck('RED (the release; loaded, run): it is taken off its pin, onto the link\'s member', on(a, 'D'), a); }

console.log('who names the place');
/** the member D, which its process holds, is spent, and Q, the person's pin, has a tenth of its five hours back: the pool's own pass → what the person is told, and where each restart goes: that pass's own · one a limit
 *  asks for later · (`fork`) one after a pass that met a fork of it, which waited for its first message and showed its id · one of the same conversation when it runs again, in a window of its own, with the pin
 *  it brings along · one after a pass that finds Q fit again */
const aside = async (eng, { fork = false } = {}) => { const pg = page(), w = cold(eng, { scene: { D: WALLED, Q: LOW, R: LIVE } }), sid = 'sess-pin-' + (++n), s = conv(w, sid, { page: pg }), id = 'c-' + sid, to = []; pinTo(w, sid, 'Q'); w.notices.length = 0; holds(w, 'D');
  const pass = () => quietSync(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true })); pass(); to.push(askedFor(w, pg, id)); const said = w.notices.filter((x) => x.key.startsWith('pool-pin-')).map((x) => x.text);
  s._heldRestartAskedAt = 0; w.eng._crossPlacementOwed.clear(); pg.sent.length = 0; quietSync(() => w.eng.requestHeldRestart(s)); to.push(askedFor(w, pg, id));
  if (fork) { const f = 'sess-pin-' + (++n); Object.assign(conv(w, f), { claudeSessionId: id, backendSessionId: id, _forkRequested: true, _forkSourceId: id }); pass(); w.sessions.delete(f); s._heldRestartAskedAt = 0; w.eng._crossPlacementOwed.clear(); pg.sent.length = 0; quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); to.push(askedFor(w, pg, id)); }
  let win = sid; const again = () => { w.sessions.delete(win); const at = win = 'sess-pin-' + (++n), pg2 = page(), s2 = conv(w, at, { page: pg2 }); w.eng._crossPlacementOwed.clear(); s2.claudeSessionId = id; s2._poolPin = { ...s._poolPin }; w.am.ensureSessionPoolLink(w.P, at, w.id.R, { why: 'test' }); holds(w, 'R'); return () => { quietSync(() => w.eng.sendColdRestart(w.P, target(at, { backendSessionId: id }))); to.push(askedFor(w, pg2, id)); }; };
  again()();
  { const ask = again(); fs.writeFileSync(path.join(w.cacheDir, w.id.Q + '.json'), JSON.stringify({ ...reading(LIVE), fetchedAt: Date.now() - 1000 })); pass(); ask(); }
  return { to: to.join(' '), said }; };
const KEY = "const asideKey = (s) => require('../claude-lock-capture.js').addressableId(s);";
{ const r = await aside(engMod), x = await aside(E(' || _pinAside.get(asideKey(s)) === pin.at) return null;', ') return null;', 'a pin that nobody keeps aside', 'pin-not-aside'));
  ck('a pin that has not enough back yet: the pool\'s pass says that the conversation runs on R for now, its restart goes there, and so does one asked for later, before and after that restart', r.to.startsWith('R R R ') && r.said.length === 1 && r.said[0].includes('acct-r'), r);
  ck('…until a pass finds the pin fit again: the next restart lands on it', r.to === 'R R R Q', r);
  ck('CONTROL (loaded, run): an engine copy that does not remember it says R and restarts it onto the pin', x.to[0] === 'Q' && x.said.length === 1 && x.said[0].includes('acct-r'), x);
  const y = await aside(E(KEY, 'const asideKey = (s) => s._webuiId;', 'kept by the window', 'pin-aside-by-window'));
  ck('CONTROL (loaded, run): one that remembers it by the window has forgotten it when the conversation runs again', y.to.startsWith('R R Q '), y);
  const f = await aside(engMod, { fork: true }), g = await aside(E(KEY, 'const asideKey = (s) => convHeld(s);', 'kept by the id a window shows', 'pin-aside-by-shown-id'), { fork: true });
  ck('…and a fork of it that waited meanwhile, with its id and no pin, changes nothing of that', f.to === 'R R R R Q', f);
  ck('CONTROL (loaded, run): one that goes by the id a window shows has the fork\'s turn clear it, and the next restart goes to the pin', g.to.startsWith('R R Q '), g); }
/** a conversation whose program reads its link by itself, on D, which is taken out of the pool; the person's pin, R, is spent: the members' sweep puts it on Q and says so, or (`hold`) has nobody to put it on and parks it on
 *  Q, the first one back, and says that it waits. Then R has a tenth of its five hours back, and a restart comes → what was said, where it lands */
const sweptBeside = (eng, { hold = false } = {}) => { const pg = page(), w = cold(eng, { scene: { D: LIVE, Q: hold ? { u5: 0.99, u7: 0.4 } : LIVE, R: WALLED } }), sid = 'sess-pin-' + (++n), s = conv(w, sid, { page: pg }), now = (tag, o) => fs.writeFileSync(path.join(w.cacheDir, w.id[tag] + '.json'), JSON.stringify({ ...reading(o), fetchedAt: Date.now() - 1000 }));
  pinTo(w, sid, 'R'); w.am.updatePool(w.P, { members: [w.id.Q, w.id.R] }); quietSync(() => w.am.setPoolTarget(w.P, w.id.Q)); w.notices.length = 0; quietSync(() => w.eng.sweepNonMemberLinks()); const said = w.notices.map((x) => x.text).filter((x) => x.includes('acct-d'));
  s._heldRestartAskedAt = 0; w.eng._crossPlacementOwed.clear(); pg.sent.length = 0; now('Q', LIVE); now('R', LOW); quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); return { to: askedFor(w, pg, 'c-' + sid), said }; };
{ const r = sweptBeside(engMod), h = sweptBeside(engMod, { hold: true }), told = (x) => x.said.length === 1 && x.said[0].endsWith(' moved to acct-q.'), waits = (x) => x.said.length === 1 && x.said[0].includes(' waits: ') && !x.said[0].includes('acct-r');
  ck('so does the members\' sweep, of a conversation that reads its link by itself: a restart that comes when the pin has a little back goes where the sweep said it runs, or where its hold parked it', r.to === 'Q' && told(r) && h.to === 'Q' && waits(h), { r, h });
  const x = sweptBeside(E('keepAside(poolId, s, to);   // B-3fc9: the notice below names this one', '', 'a sweep that keeps no note', 'sweep-keeps-no-note')), y = sweptBeside(E('keepAside(poolId, s, to);   // B-3fc9: parked beside its pin', '//', 'a hold that keeps no note', 'hold-keeps-no-note'), { hold: true });
  ck('CONTROL (loaded, run): engine copies that keep no note put it on Q and restart it onto the pin', x.to === 'R' && told(x) && y.to === 'R' && waits(y), { x, y }); }
/** the member D, which its process holds, is taken out of the pool, whose default is Q then; the person pinned R (or nobody did); its own link names `own` → the notice, where it is asked to land, and where its resume starts */
const sweep = async (eng, { pin = null, own = 'D', by = 'page' } = {}) => { const pg = by === 'page' ? page() : null, w = cold(eng, { scene: D3 }), sid = 'sess-pin-' + (++n), s = conv(w, sid, { page: pg }), road = holder.road, r = { to: null, starts: null }; if (!pg) s.clients = new Map(); holds(w, 'D');
  const reopen = road.reopen; road.reopen = async (...a) => { r.to = r.starts = starts(w, sid); return reopen(...a); };
  if (own !== 'D') w.am.ensureSessionPoolLink(w.P, sid, w.id[own], { why: 'test' }); w.am.updatePool(w.P, { members: [w.id.Q, w.id.R] }); quietSync(() => w.am.setPoolTarget(w.P, w.id.Q)); if (pin) pinTo(w, sid, pin); w.notices.length = 0;
  quietSync(() => w.eng.sweepNonMemberLinks()); if (pg) { r.to = askedFor(w, pg, 'c-' + sid); r.starts = starts(w, sid); } else await until(() => road.reopened.length || !s._heldRestartAskedAt, 2000);
  return { ...r, said: w.notices.filter((x) => x.key.startsWith('pool-removed-')).map((x) => x.text) }; };
{ const goes = (r, tag, word = tag) => r.to === tag && r.starts === tag && r.said.length === 1 && r.said[0].endsWith(` moved to acct-${word.toLowerCase()}.`), two = async (eng, o) => ({ pg: await sweep(eng, o), hub: await sweep(eng, { by: 'hub', ...o }) });
  const pin = await two(engMod, { pin: 'R' }), free = await two(engMod), own = await two(engMod, { own: 'R' });
  ck('the members\' sweep, of a conversation whose process holds a member that was taken out: it lands on its pin, and the notice names that one', goes(pin.pg, 'R') && goes(pin.hub, 'R'), pin);
  ck('…with no pin it lands on the pool\'s default, as the notice says, though its own link names the member that was taken out', goes(free.pg, 'Q') && goes(free.hub, 'Q'), free);
  ck('…and where its own link has gone to another member meanwhile, there, and the notice names that one', goes(own.pg, 'R') && goes(own.hub, 'R'), own);
  const x = await sweep(RELEASE, { pin: 'R' }), y = await two(E('if (link && removed.has(link) && put && !removed.has(put)) {', 'if (false) {', 'a sweep that leaves the link', 'sweep-leaves-the-link')), z = await sweep(E('put = link && !removed.has(link) ? link : accounts.poolCurrent(poolId);', 'put = accounts.poolCurrent(poolId);', 'a sweep that reads the default alone', 'sweep-reads-the-default'), { own: 'R' });
  ck('RED (an engine copy that asks no pin; loaded, run): it goes to the pool\'s default past the pin', goes(x, 'Q'), x);
  ck('CONTROL (loaded, run): a sweep that leaves the link as it is says the default; its page is asked for the member that was taken out, and the hub makes none', y.pg.to === 'D' && y.pg.said[0].endsWith(' moved to acct-q.') && y.hub.to === null, y);
  ck('CONTROL (loaded, run): one that reads the default alone says the default and lands where the link names', goes(z, 'R', 'Q'), z); }
/** a terminal on D, which bills paid overage; the person pinned R → the place the confirm of «Move now» names */
const plan = (eng) => { const free = { ...LIVE, refused: true }, w = cold(eng, { scene: { D: PAYING, Q: free, R: free } }), sid = 'sess-pin-' + (++n); conv(w, sid, { mode: 'terminal' }); pinTo(w, sid, 'R'); const p = w.eng.terminalMovePlan('claude:c-' + sid); return { ok: p.ok, code: p.code || null, to: w.tagOf(p.to || null) }; };
{ const r = plan(engMod), x = plan(RELEASE);
  ck('the confirm of a terminal\'s «Move now» names the pin', r.ok === true && r.to === 'R', r);
  ck('RED (the release; loaded, run): it has no place to offer, its link names the member that bills', x.ok === false && x.code === 'no-target', x); }
console.log('what a pin does not decide');
{ const own = await once(engMod, { own: true }), far = await once(engMod, { other: 'Q' }), loose = all('pin-takes-any', ["plainRestart(t) && !t.model ? poolPinOf(s, poolId) : null; if (!pin", "plainRestart(t) ? poolPinOf(s, poolId) : null; if (!pin", 'a move that names a model'], ['if (!at || !sameProvider(of(at), of(to)) || ', 'if (!at || ', 'a pin of another provider']);
  ck('a move that names a place and a model keeps both, and a pin of another provider takes no plain restart: that is a move with a line of its own', on(own, 'R') && on(far, 'D'), { own, far });
  const a = await once(loose, { own: true }), b = await once(loose, { other: 'Q' }); ck('CONTROL (loaded, run): an engine copy that asks neither takes both to the pin, and counts them there', on(a, 'Q') && b.to === 'Q' && b.counts.Q === 1, { a, b }); }
{ const none = (r) => r.made === 0 && r.asked === 0 && r.waits === 1 && !r.stamp && !Object.keys(r.counts).length, r = await once(engMod, { unread: true }), x = await once(FIRST, { unread: true });
  ck('where its link does not say who it is with, nobody can say whose provider that is: the pin does not stand in for it, it waits by that word', none(r) && r.for === 'payer-unknown', r);
  ck('RED (the unit as first handed in; loaded, run): it is asked for on the pin', x.made === 1 && x.to === 'Q', x);
  const h = await once(engMod, { unread: true, held: 'D' }), hx = await once(FIRST, { unread: true, held: 'D' }), l = await once(engMod, { by: 'hub', unread: 'later' }), lx = await once(FIRST, { by: 'hub', unread: 'later' }), turned = (z) => z.made === 0 && z.waits === 1 && !z.stamp && !Object.keys(z.counts).length;
  ck('…nor does the member its process holds; and where the link stops saying it while the restart stands in the hub\'s line, on its way to the pin, nothing is ended or counted at its turn', none(h) && h.for === 'payer-unknown' && l.asked === 1 && turned(l), { h, l });
  ck('RED (the unit as first handed in; loaded, run): the one is asked for on the pin, the other is ended, counted there and started there', hx.made === 1 && hx.to === 'Q' && lx.made === 1 && lx.counts.Q === 1, { hx, lx }); }
{ const waits = (r) => r.made === 0 && r.waits === 1 && !r.stamp && r.refused === 'Q' && !Object.keys(r.counts).length, all3 = async (eng) => ({ pg: await once(eng, { full: '*', why: 'instance-cap' }), hub: await once(eng, { by: 'hub', full: '*', why: 'instance-cap' }), press: await once(eng, { full: 'Q', why: 'identity-cannot-serve', press: true }) }), r = await all3(engMod), x = await all3(FIRST), names = (z) => z.wait.includes(' its move to acct-q was not made: ');
  ck('a refusal that is not about that account (the limit of the whole instance) is no reason for another place, on both roads: it waits for its pin; and under a person\'s press any refusal is said by name, never a restart to a place they did not read', [r.pg, r.hub, r.press].every((z) => waits(z) && names(z)) && r.pg.for === 'instance-cap' && r.press.for === 'identity-cannot-serve', r);
  ck('RED (the unit as first handed in; loaded, run): the limit of the whole instance is asked for the member the pool put it on too, and the line says that it uses that one; the press restarts it there', [x.pg, x.hub].every((y) => y.made === 0 && y.refused === 'QD' && !names(y) && y.wait.includes(' it uses acct-d from its next message on')) && x.press.made === 1 && x.press.to === 'D', x); }

console.log('one that landed on its pin, one that was not made');
const write = (w, tag, o) => fs.writeFileSync(path.join(w.cacheDir, w.id[tag] + '.json'), JSON.stringify({ ...reading(o), fetchedAt: Date.now() - 1000 }));
/** the pool restarts it off D, onto its pin; it runs there, in a window of its own, and the pin is spent, while its link names R → where it landed first, what that restart left for its resume (nobody took it back), and where the restart that the refusal asks for goes */
const spentThere = (eng) => { const pg = page(), w = cold(eng, { scene: D3 }), sid = 'sess-pin-' + (++n), id = 'c-' + sid, s = conv(w, sid, { page: pg }); pinTo(w, sid, 'Q'); holds(w, 'D'); quietSync(() => { w.eng.sendColdRestart(w.P, target(sid)); pageSaysYes(w, pg); }); const first = askedFor(w, pg, id); w.sessions.delete(sid);
  const at = 'sess-pin-' + (++n), pg2 = page(), s2 = conv(w, at, { page: pg2 }); s2.claudeSessionId = id; s2._poolPin = { ...s._poolPin }; w.am.ensureSessionPoolLink(w.P, at, w.id.R, { why: 'test' }); holds(w, 'Q'); write(w, 'Q', WALLED);
  const carry = w.tagOf((w.eng._crossPlacementOwed.get(id) || {}).to || null); quietSync(() => w.eng.requestHeldRestart(s2)); return { first, carry, to: askedFor(w, pg2, id) }; };
{ const r = spentThere(engMod), x = spentThere(FIRST);
  ck('(round 761) one that the pool restarted onto its pin, and the pin is spent a little later: the next restart takes it to the member the link names, though what the first left for its resume names the pin still', r.first === 'Q' && r.carry === 'Q' && r.to === 'R', r);
  ck('RED (the unit as first handed in; loaded, run): that is read as where it goes, which is where it is: nobody is asked, and it stays on the spent one', x.first === 'Q' && x.carry === 'Q' && x.to === null, x); }
/** a guard that answers at once, whatever the hour is: the real one's ledger is written first when eleven minutes have gone by, and the ask comes at that landing; `full`: the member whose hour is used up */
const guardOf = (w, full = null) => Object.assign(w.eng.spendGuard, { authorize: (q) => (full && q.identity && q.identity.key === w.id[full] ? { ok: false, why: 'hour-cap' } : { ok: true }), note() { }, release() { } });
/** a page is asked for it and never makes it; ten minutes later the pool looks at what is still owed. `evict`: it runs on its pin, whose sign-in fails; `later`: the pin is made after the miss; `held`: its process holds D, and its link names R; `turn`: the page
 *  asks when a turn runs, and is told no; `full`: the hour's limit refuses the pin by then → where it was asked to land, what its line says, where it is asked to land then (null: nobody is asked), and what it waits for */
const missed = async (eng, { evict = false, later = false, held = false, turn = false, full = null } = {}) => { const pg = page(), w = cold(eng, { scene: D3, extra: { fallbackLandingMs: turn ? 90e3 : 40 } }), sid = 'sess-pin-' + (++n), id = 'c-' + sid, s = conv(w, sid, { page: pg }), clock = Date.now; guardOf(w);
  if (held) { holds(w, 'D'); w.am.ensureSessionPoolLink(w.P, sid, w.id.R, { why: 'test' }); } if (evict) w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'test' }); if (!later) pinTo(w, sid, 'Q');
  quietSync(() => (evict ? w.eng.notePoolAuthFailure(s, sid, { status: 403, message: 'API Error: 403 permission_error' }) : w.eng.sendColdRestart(w.P, target(sid)))); const first = askedFor(w, pg, id), said = () => w.notices.filter((x) => x.key.startsWith('pool-restart-')).map((x) => x.text);
  if (turn) { Object.assign(s, { _isStreaming: true, _turnState: 'running' }); const yes = quietSync(() => pageSaysYes(w, pg)); Object.assign(s, { _isStreaming: false, _turnState: 'idle' }); if (yes) throw new Error('NOT FORMED: a page is told no while a turn runs'); } else await until(() => said().length, 2000);
  if (later) pinTo(w, sid, 'Q'); const line = said().pop() || ''; pg.sent.length = 0; guardOf(w, full); Date.now = () => clock() + 11 * 60e3; try { quietSync(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true })); } finally { Date.now = clock; }
  return { first, line, again: askedFor(w, pg, id), after: said().slice(line ? 1 : 0).join(' | ') }; };
{ const there = (r) => / was not restarted now, and it need not be: it uses acct-[dr] from its next message on\.$/.test(r.line) && r.again === null && !r.after, all3 = async (eng) => ({ evict: await missed(eng, { evict: true }), later: await missed(eng, { later: true }), pinned: await missed(eng) }), r = await all3(engMod), x = await all3(FIRST);
  ck('(round 761) a page misses the restart of a conversation that reads its link by itself: it need not be, and its line says so. Ten minutes later nobody asks again: not for the pin whose sign-in had failed and that is fit again, nor for one that was made meanwhile', r.evict.first !== 'Q' && there(r.evict) && r.later.first === 'D' && there(r.later), r);
  ck('…and the same where it was asked for the pin: the pin is for the next restart', r.pinned.first === 'Q' && there(r.pinned) && r.pinned.line.includes('acct-d'), r.pinned);
  ck('RED (the unit as first handed in; loaded, run): each is restarted onto the pin, two of them after their line said that it need not be', [x.evict, x.later, x.pinned].every((y) => y.again === 'Q') && x.evict.line.includes('need not be') && x.later.line.includes('need not be'), x); }
{ const r = await missed(engMod, { held: true }), l = await missed(E('to: pin && pin === place.to ? pin : at }', 'to: at }', 'a line that asks no pin', 'missed-line-asks-no-pin'), { held: true }), x = await missed(RELEASE, { held: true });
  ck('…while one whose process holds its member is still owed: its line names the pin, the place it was asked for, and ten minutes later it is asked for there once more', r.first === 'Q' && r.line.includes(' stays on acct-d for now — its move to acct-q was not made: ') && r.again === 'Q', r);
  ck('RED (engine copies; loaded, run): a line that asks no pin names the link\'s member; a door that asks none takes it there', l.first === 'Q' && l.line.includes('its move to acct-r was not made: ') && x.first === 'R' && x.again === 'R', { l, x }); }
{ const r = await missed(engMod, { turn: true }), f = await missed(engMod, { turn: true, full: 'Q' }), x = await missed(RELEASE, { turn: true }), y = await missed(FIRST, { turn: true, full: 'Q' });
  ck('a pool set to restart at every switch, and a restart that gave way to a turn: asked again after it, for the pin; where the guard refuses that one by then, it waits and says so, and is not restarted onto the member its process reads already', r.first === 'Q' && r.again === 'Q' && f.again === null && f.after.includes(' stays on acct-d for now — its move to acct-q was not made: '), { r, f });
  ck('RED (loaded, run): the release asks for the link\'s member; the unit as first handed in restarts it where it is', x.again === 'D' && y.again === 'D' && !y.after, { x, y }); }
/** a restart held for the spend ledger's own write, then that write lands; `back`: its process holds D, which its link names again by then → where the page is asked to restart it */
const atLanding = async (eng, { back = false } = {}) => { const pg = page(), w = cold(eng, { scene: D3 }), sid = 'sess-pin-' + (++n), H = ledgerHold(fs.mkdtempSync(path.join(scratchDir('pool-restart-pin-ledger'), 'l-'))), G = w.eng.spendGuard; conv(w, sid, { page: pg }); pinTo(w, sid, 'Q');
  G.authorize = (o) => H.guard.authorize(o); G.note = (o) => H.guard.note(o); G.release = (o) => H.guard.release(o); G.keepHoldsWhile = (fn) => H.guard.keepHoldsWhile(fn); H.useUp(); const out = quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
  if (back) holds(w, 'D'); quietSync(() => H.land()); const log = console.log; console.log = () => { }; try { for (let i = 0; i < 30; i++) await new Promise((go) => setImmediate(go)); } finally { console.log = log; } H.end(); return { waits: out.waits.map((x) => x.why).join(), to: askedFor(w, pg, 'c-' + sid) }; };
{ const r = await atLanding(engMod), b = await atLanding(engMod, { back: true }), x = await atLanding(RELEASE), y = await atLanding(FIRST, { back: true }), held = (z) => z.waits === 'ledger-unwritten';
  ck('one that waits for the spend ledger\'s own write is asked for on the pin when that lands; and not at all where its link came back to the member its process holds', held(r) && r.to === 'Q' && held(b) && b.to === null, { r, b });
  ck('RED (loaded, run): the release asks for the link\'s member; the unit as first handed in restarts the one that came back, for its pin', held(x) && x.to === 'D' && held(y) && y.to === 'Q', { x, y }); }

console.log('a sign-in that failed, a page that rests');
/** a failed sign-in of the member it runs on. `both`: a pool of two, D's has failed already, and it runs on its pin, Q; else it runs on D, and is pinned to the one that the pool would not take → the notice, where its restart goes, and that restart's own line */
const signIn = (eng, { both = false, pin = null } = {}) => { const pg = page(), w = cold(eng, { scene: both ? { D: LIVE, Q: LIVE } : D3 }), sid = 'sess-pin-' + (++n), s = conv(w, sid, { page: pg }), fails = (x) => quietSync(() => w.eng.notePoolAuthFailure(x, x._webuiId, { status: 403, message: 'API Error: 403 permission_error' }));
  if (both) { fails(conv(w, 'sess-pin-' + (++n))); w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'test' }); } else quietSync(() => w.am.setPoolTarget(w.P, w.id.Q)); if (both || pin) pinTo(w, sid, pin || 'Q'); w.notices.length = 0; fails(s);
  return { to: askedFor(w, pg, 'c-' + sid), said: w.notices.filter((x) => x.key.startsWith('pool-authfail-')).map((x) => x.text.replace(/^.* — /, '')).join(), line: (w.eng._crossLinesOwed.get('c-' + sid) || {}).text || '' }; };
{ const takes = (r, tag, word = tag) => r.to === tag && r.said === `switched to acct-${word.toLowerCase()}.` && r.line.includes(` was restarted on acct-${tag.toLowerCase()} `), b = signIn(engMod, { both: true }), x = signIn(FIRST, { both: true });
  ck('a pin whose sign-in failed just now takes no restart, though the pool gives every member back where all of them failed', takes(b, 'D'), b);
  ck('RED (the unit as first handed in; loaded, run): it says D and restarts it onto the one that has just refused it', takes(x, 'Q', 'D'), x);
  const free = signIn(engMod), rest = free.to === 'Q' ? 'R' : 'Q', own = signIn(engMod, { pin: rest }), y = signIn(RELEASE, { pin: rest });
  ck('a failed sign-in of the member it runs on: the restart that goes with it lands on the pin, and that restart\'s own line names it; the notice names the member its link was moved to, which is where it is until then', /^[QR]$/.test(free.to) && takes(free, free.to) && takes(own, rest, free.to), { free, own });
  ck('RED (the release; loaded, run): it lands on the link\'s member past the pin', takes(y, free.to), y); }
/** D, which its process holds, is taken out; the pool's default is Q, the pin R, which the hour's limit refuses (`later`: it does not, and the pin is made after both misses); the page that has it open misses the restart twice → where each was asked to land, where three sweeps ask it for while that page rests, and what they write. The hub knows its members' past readings from the start here (`basisRaw`): one that learns them in the
 *  middle decides its pool anew, off the loop, and puts the link onto the pin, before a page's miss is said on a quick machine and after the last sweep on a slow one. No round of the pool is out when the next step begins */
const resting = async (eng, { later = false } = {}) => { const pg = page(), w = cold(eng, { scene: D3, extra: { fallbackLandingMs: 40 } }), sid = 'sess-pin-' + (++n), clock = Date.now, asked = [], lines = []; let gone = 0; conv(w, sid, { page: pg }); holds(w, 'D'); guardOf(w, later ? null : 'R'); w.eng.usageEstimator.basisRaw = () => false; w.am.updatePool(w.P, { members: [w.id.Q, w.id.R] }); quietSync(() => w.am.setPoolTarget(w.P, w.id.Q)); if (!later) pinTo(w, sid, 'R');
  const misses = () => w.notices.filter((x) => x.key.includes('-waitsPageGone-')).length, sweeps = () => quietSync(() => w.eng.sweepNonMemberLinks()); Date.now = () => clock() + gone;
  try { for (const min of [0, 11]) { gone = min * 60e3; const was = misses(); pg.sent.length = 0; sweeps(); asked.push(askedFor(w, pg, 'c-' + sid)); await until(() => misses() > was, 2000); for (let i = 0; i < 2; i++) await new Promise((r) => setImmediate(r)); await w.eng._poolRoundsSettled(); }
    gone = 22 * 60e3; if (later) pinTo(w, sid, 'R'); pg.sent.length = 0; const log = console.log; console.log = (...a) => lines.push(a.join(' ')); try { for (let i = 0; i < 3; i++) w.eng.sweepNonMemberLinks(); } finally { console.log = log; } } finally { Date.now = clock; }
  return { asked: asked.join(''), more: pg.sent.length, then: askedFor(w, pg, 'c-' + sid), lines: lines.filter((x) => x.includes(sid)), said: w.notices.filter((x) => x.key.includes('-waitsPageGone-')).map((x) => x.text) }; };
{ const r = await resting(engMod), x = await resting(FIRST);
  ck('the members\' sweep, the pin refused by the hour\'s limit, and a page that missed the restart twice: while it rests no pass writes a line of it; what it said at each miss names the member the page was asked for', r.asked === 'QQ' && r.more === 0 && r.lines.length === 0 && r.said.length === 2 && r.said.every((x) => x.includes(' its move to acct-q was not made: ')), r);
  ck('RED (the unit as first handed in; loaded, run): the sweep\'s line and the door\'s at every pass', x.asked === 'QQ' && x.more === 0 && x.lines.filter((l) => l.includes(' removed-member evict ')).length === 3 && x.lines.filter((l) => l.includes(' a person pinned it to ')).length === 3, x);
  const l = await resting(engMod, { later: true }), y = await resting(E(' && missedSince(sid, poolPinOf(s, poolId).at)) continue;', ') continue;', 'a rest that holds a newer pin back', 'sweep-rest-holds-a-new-pin'), { later: true });
  ck('…but a pin that is made after those misses, and that the guard does not refuse, is asked for at the next pass: that rest is for the other place', l.asked === 'QQ' && l.more === 1 && l.then === 'R', l);
  ck('CONTROL (loaded, run): an engine copy that does not look when the pin was made holds it back for as long as the page rests', y.asked === 'QQ' && y.more === 0, y); }
console.log(fail ? `FAILED: ${fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
