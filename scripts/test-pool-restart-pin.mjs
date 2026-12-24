#!/usr/bin/env node
// A PLAIN RESTART OF THE POOL LANDS ON THE ACCOUNT A PERSON PINNED (row B-3fc9, 主开发 r17311; lane lg-store-writes). A pin made where the pool cannot re-point the conversation at once applies «at its next
// restart». A restart that the pool asked for by itself went to the member the link names all the same: it was judged and counted there, and its resume carried that member past the pin.
//   · by a page and by the hub: it lands on the pin, is counted there, and its resume starts there; a pin made, or taken back, while it stands in the hub's line is read at its turn
//   · a pin that cannot take it now changes nothing: spent, billing paid overage while turns nobody typed may not, or refused by the hour's limit; nor one the pool keeps aside because it has not enough back yet, and
//     told the person so: the pass, the members' sweep, and its hold, which parks it. A refused one does not make a restart onto the member the process is with already
//   · a conversation whose process is with its pin already is not restarted
//   · the members' sweep and the confirm of a terminal's «Move now» name the pin where it can serve, and a sweep's restart never lands on the member that was taken out. (Where the guard then refuses the pin, the
//     restart's own line names the place it was made for)
// The world: scripts/pool-never-bill-world.mjs (the real engine, accounts, guard and line; a page's socket and the hub's end and reopen stood in). Run: node scripts/test-pool-restart-pin.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import fs from 'node:fs';
import path from 'node:path';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { ck, fail, pass, reading, quietSync, LIVE, WALLED, PAYING, ENG_REL, engMod, engText, OPUS, M, holder, cold, conv, target, countOfKey, until, page, pageSaysYes } from './pool-never-bill-world.mjs';

const D3 = { D: LIVE, Q: LIVE, R: LIVE }, E = (from, to, why, name) => M.load(ENG_REL, anchored(engText, from, to, why), name);
let n = 0; const LOW = { u5: 0.9, u7: 0.4 };   // a tenth of its five hours left: it can serve, and is not returned to
/** the guard's refusals of a restart, by member; `full`: the one the hour's limit refuses */
const refusals = (w, full) => { const g = w.eng.spendGuard, real = g.authorize, no = []; g.authorize = (q) => { const mine = !!q && q.reason === 'pool-restart' && q.hold !== false, v = mine && full && q.identity && q.identity.key === w.id[full] ? { ok: false, why: 'hour-cap' } : real.call(g, q); if (mine && !(v && v.ok)) no.push(w.tagOf(q.identity && q.identity.key)); return v; }; return no; };
const starts = (w, sid) => w.tagOf(w.eng.poolChooserForModel(w.P, { model: OPUS, resumeOf: 'c-' + sid, pin: (w.sessions.get(sid) || {})._poolPin ? w.sessions.get(sid)._poolPin.memberId : null }));   // where its resume starts
const holds = (w, tag) => { const own = w.am.poolMemberOfSession; w.am.poolMemberOfSession = (...a) => (tag ? { id: w.id[tag], held: true, origin: 'stamp' } : own.apply(w.am, a)); };
const pinTo = (w, sid, tag) => quietSync(() => w.eng.setConversationPin(sid, tag ? w.id[tag] : null, { by: 'user' }));
/** where the last restart a page was asked for lands: the place its message names, else the one its resume carries */
const askedFor = (w, pg, conv) => { const m = pg.sent.map((x) => JSON.parse(x)).filter((x) => x.type === 'pool-auto-switched').pop(); return m ? w.tagOf(m.affected[0].to || (w.eng._crossPlacementOwed.get(conv) || {}).to || null) : null; };
/** one restart of the pool's own, of a conversation whose link names D: `by` a page or the hub; `pin` made before it; `inLine` made (or, null, taken back) while it stands in the hub's line; `held` the member its process
 *  holds; `full` the member the hour's limit refuses → where it was asked to land, where its resume starts, the counts by member, whom the guard refused, how many were asked and made, and whether a stamp stands */
const once = async (eng, { by = 'page', scene = D3, pin = 'Q', inLine = undefined, held = null, full = null } = {}) => {
  const pg = by === 'page' ? page() : null, w = cold(eng, { scene, road: { maxStarts: 1 } }), sid = 'sess-pin-' + (++n), r = { to: null, starts: null }, s = conv(w, sid, { page: pg }), road = holder.road; if (!pg) s.clients = new Map();
  const refused = refusals(w, full);
  if (held) holds(w, held); const reopen = road.reopen; road.reopen = async (...a) => { r.starts = starts(w, sid); return reopen(...a); };
  if (pin) pinTo(w, sid, pin); let open = null; if (inLine !== undefined) { const shut = new Promise((go) => { open = go; }); road.line.submit({ target: 'claude:c-other', by: 'pool-restart', payload: { cwd: '', actBy: 'pool-restart', run: () => shut.then(() => ({ ok: true })) } }); }
  const out = quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); if (open) { pinTo(w, sid, inLine); open(); }
  if (pg) { r.to = askedFor(w, pg, 'c-' + sid); if (r.to) { quietSync(() => pageSaysYes(w, pg)); r.starts = starts(w, sid); } }
  else { await until(() => road.reopened.length || !s._heldRestartAskedAt, 2000); r.to = r.starts; }
  return { ...r, counts: Object.fromEntries(Object.keys(scene).map((k) => [k, countOfKey(w, w.id[k])]).filter(([, c]) => c > 0)), refused: refused.join(''), asked: out.affected.length, made: pg ? pg.sent.length : road.reopened.length, stamp: !!s._heldRestartAskedAt, waits: w.notices.filter((x) => /-waits/.test(x.key)).length };
};
const on = (r, tag) => r.to === tag && r.starts === tag && JSON.stringify(r.counts) === JSON.stringify({ [tag]: 1 }) && r.asked === 1 && r.made === 1;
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
  ck('…nor does one the hour\'s limit refuses: a page is asked, and the hub restarts it, for the member the pool put it on, and no line says that it waits', on(pg, 'D') && on(hub, 'D') && pg.refused === 'Q' && hub.refused === 'Q' && pg.waits === 0 && hub.waits === 0, { pg, hub });
  const a = await once(E('if ((!av || !av.ok) && asAsked.has(t)) {', 'if (false) {', 'a refused pin that waits (the door)', 'pin-refused-waits-door'), { full: 'Q' }), b = await once(E('if ((!av || !av.ok) && pin && besidePin(poolId, { ...t, to: null }, s, pin)) {', 'if (false) {', 'a refused pin that waits (the hub)', 'pin-refused-waits-hub'), { by: 'hub', full: 'Q' });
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
console.log(fail ? `FAILED: ${fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
