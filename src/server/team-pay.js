'use strict';
/**
 * WHO OF A TEAM SPENDS BY USE: COUNTED, AND STOPPED AT ONCE (PURE src/team-pay.js has the rules and the owner's words). ORCH: the one keeper of what was spent under each right, and the hand on the stop.
 *   · THE SUMS are the usage ledger's: each request that an account billed by use was charged, by the list price, to the right that its conversation had at the time. Nobody is asked. While somebody spends on a right with an amount or an end the ledger is looked at every twenty seconds, and every five once what is left does not
 *     last a minute; nobody spending, no clock. So a stop comes some seconds behind, and what was spent in them, with the step that was under way, is over the amount.
 *   · THE STOP is an interrupt of the turn that runs there, unless the person typed it: that one goes on, and is counted. What is half done stays in the chat. A conversation that spends on behind it, by helpers that no interrupt reaches, is ended: nothing in it is lost.
 *   · THE GATE asks `heldNow` of each turn that nobody typed (`team-pay`). What nobody can count yet (a hub that just began, a model without a price) begins nothing where there is an amount.
 *   · THE LIFT is the person's: more, another end, another account. What waited goes in; whoever was stopped is told to go on where it stopped.
 * NOBODY IS EVER PUT ON ANOTHER ACCOUNT HERE, neither as the money ends nor as it is given.
 */
const TRAIL = require('./trail.js');
const PAY = require('../team-pay.js'), PEOPLE = require('../team-people.js'), TEAMS = require('../usage-teams.js');
const { teamsNow } = require('./usage-teams.js'), { sameConversation } = require('../task-membership.js');

const PLACE = 'pay:', ACT = 'what was stopped as the money for an account billed by use was over', LATE_MS = 10 * 60e3, WHOLE_MS = 30 * 60e3, WALK_MS = 10e3, AGAIN_CUT_MS = 10e3, SHOWN_MS = 60e3, HELPERS_MS = 30e3, CUTS_MAX = 3, CUTS_MS = 10 * 60e3, WHOSE_MS = 20e3, STALE_MS = 3 * 60e3, DARK_MS = 10 * 60e3, GAP_MS = 3 * 60e3, BLIND_MS = 60e3;
/** for what a turn is stopped, and the card or the page says so: `uncounted`, for ten minutes nobody could count what was spent · `none`, the person lets that one spend nothing (src/team-pay.js heldBy) */
const STOPS = Object.freeze(['used', 'over', 'none', 'unpriced', 'uncounted']), WHY_STOPPED = Object.freeze({ none: 'the user lets you spend nothing more on an account billed by use', uncounted: 'for ten minutes nobody could count what is spent on accounts billed by use, and the user gave an amount', used: 'the money for an account billed by use is used up', over: 'the time for which you may use an account billed by use is over', unpriced: 'nobody knows a price of the model you run on, or of one that a helper of yours used, so what you spend cannot be held to the amount that the user gave' }), UNTIL = Object.freeze({ used: 'the user gives more; the user has been told', over: 'the user gives more; the user has been told', none: 'the user lets you spend again, or puts you on another account', unpriced: 'the user sets no limit, or you run on another model and the user says once more how much; the user has been told', uncounted: 'it can be counted again; the user has been told' });
/** …and why it goes on: for what it was stopped, and what is so now. Another account may have been the user's word or a pool's own move, so that says no more than what is so */
const WAS = Object.freeze({ used: ['the money for an account billed by use was used up', 'The user lets you go on'], over: ['the time for which you might use an account billed by use was over', 'The user lets you go on'], none: ['the user let you spend nothing on an account billed by use', 'The user lets you spend again'], unpriced: ['nobody knew a price of a model you used', 'That is over'], uncounted: ['nobody could count what was spent on accounts billed by use', 'It can be counted again'] }), OTHER_ACCOUNT = 'You run on another account now';
/** what a request can use. A line of none is no request that cost: the program writes one where its maker refused, or a command was typed there */
const USED = Object.freeze(['i', 'o', 'cw5', 'cw1', 'cr']);
const keyOfPlace = (p) => (String(p).startsWith(PLACE) ? String(p).slice(PLACE.length) : null);
const no = (code, why) => ({ ok: false, code, why });

/**
 * @param {object} o
 * @param {() => object|null} o.tasks      the Task Group store · `sessions()`: Map(id → live session) · `keyOf(s)`
 * @param {() => object|null} o.ledger     the usage ledger (src/usage-history.js): scan, scanSettled, bookedUpTo, eachRow, _priced, priceUnknown
 * @param {(id: string) => boolean} o.byUse      is that account paid by use · `paysByUse(s)`: …and the one that the next request of this conversation is billed to
 * @param {(s: object) => string|null} o.modelOf   on which model it runs · `savedModel(key)`, `savedAcct(key)`: …and is to start on, and by which account, of one that does not run
 * @param {(s: object) => boolean} o.runs        does a turn run there, or may one · `typed(s)`: did the person type it → true | false | null: nobody has said yet who began it. Such a one is not stopped for some seconds, or the person's own turn would be as it begins
 * @param {(frame: object) => Promise<object>} o.press   the hub's own press (an interrupt) · `end(id)`: …and the end of a conversation
 * @param {object|null} o.roads            { waits(key, text|null), wakes(key, text) }: a line for the next turn of one, and the turn that says it goes on
 * @param {(T: string) => void} o.onState  something that is shown changed: the sums, who was stopped, who may go on
 */
function create({ tasks, sessions = () => new Map(), keyOf = () => null, ledger = () => null, byUse = () => false, paysByUse = () => false, modelOf = (s) => s._model || null, savedModel = () => null, savedAcct = () => null, runs = () => false, typed = () => false, press = async () => no('not_ready', ''), end = async () => no('not_ready', ''), roads = null, onState = () => { },
  now = () => Date.now(), pace = null, log = () => { }, gateFree = (places) => require('./spend-guard.js').noteGateFree(['team-pay'], Date.now(), places) }) {
  const sums = new Map(), waiting = new Set(), cuts = new Map(), whose = new Map(); let line = Promise.resolve(), closed = false;   // team → what was counted · who waits at the gate · key → { at, n } of a stop that was pressed · key → since when nobody can say who began its turn
  const clocks = new Map(), is = sameConversation;
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; }, names = (s, cid) => [cid, s && keyOf(s), s && s._webuiId ? `webui:${s._webuiId}` : null].filter(Boolean).map(String), agentOf = (key) => key.slice(0, key.indexOf(':'));
  const mine = (tk, T) => tk.ledOf(T) || { pays: [], limits: null }, any = (team) => !!team && ((team.pays || []).length > 0 || PAY.oldOf(team.limits).length > 0);
  const counted = (T) => { const s = sums.get(T); return s && s.by && !s.stale ? s : null; }, spentOf = (T) => (r) => (r.old ? 0 : ((x) => (x ? x.by.get(PAY.idOf(r)) || 0 : null))(counted(T)));
  const liveIn = (tk, T) => { const here = tk.get(T).sessions || [], out = []; for (const [id, s] of sessions()) guarded(`${T}: whose the run ${id} is could not be asked`, () => { const k = s && !s.isTmuxView && keyOf(s), key = k && here.find((x) => is(x, k)); if (key) out.push({ key, id, s }); }); return out; };
  /** which team, and who of it, is meant */
  function teamOf(all) { const tk = store(); if (!tk || !all.length) return null; for (const T of new Set(all.flatMap((k) => tk.teamsWith(k)))) { const team = mine(tk, T); if (!any(team)) continue; const key = (tk.get(T).sessions || []).find((x) => all.some((k) => is(x, k))); if (key) return { T, key, team }; } return null; }
  /** a model of which nobody knows a price cannot be held to an amount */
  const asked = new Map();   // key → the account it was to begin on as it was refused: one that does not run has no other word of it
  const unpriced = (r, s, key, acct) => { const L = ledger(); if (!r || r.most === PAY.NONE || !L || typeof L.priceUnknown !== 'function') return false; const model = (s ? modelOf(s) : savedModel(key)) || ''; return !!model && L.priceUnknown(model, (s && s._accountId) || acct || asked.get(key) || savedAcct(key) || null) === true; };
  /** …and a request of one that was counted without a price, a helper's or the small model's beside it, leaves that one's sum open: until the person says anew how much (`at`), or that there is no limit */
  const blindOf = (T, r, key) => { const s = sums.get(T); return !!r && r.most !== PAY.NONE && !!s && !!s.noPrice && (s.noPrice.get(`${PAY.idOf(r)} ${key}`) || 0) >= r.at; };
  const heldOf = (T, team, key, s = null, acct = null) => { const o = { agent: agentOf(key), is }, h = PAY.heldBy(team, key, { ...o, spentOf: spentOf(T), now: now() }); if (h) return h.is === 'unknown' && darkLong(T) ? { ...h, is: 'uncounted' } : h; const r = PAY.coverOf(team, key, o); return unpriced(r, s, key, acct) || blindOf(T, r, key) ? { row: r, is: 'unpriced' } : null; };

  /** MAY A TURN THAT NOBODY TYPED BEGIN THERE → null, or { place, is, most, spent, until } */
  function heldNow(session, cid, acct = null) {   // (`acct`: whom the gate would bill; one that does not run has no other word of it)
    if (acct ? !byUse(acct) : !session || !paysByUse(session)) return null; const t = teamOf(names(session, cid)); if (!t) return null; const h = heldOf(t.T, t.team, t.key, session, acct); if (!h) { asked.delete(t.key); return null; } if (acct) asked.set(t.key, acct); if (['unknown', 'uncounted'].includes(h.is)) soon(t.T, 0); told(t.T, h, t.key);
    return { place: `${PLACE}${t.key}`, is: h.is, most: h.row.most, all: h.row.to === PAY.TEAM, gone: !!h.row.off };
  }
  /** THE GATE COULD NOT ASK (an error on the way): what is billed by use, or nobody can say whether it is, waits as what is not counted yet → as `heldNow`, or null: it is not, or no right of a team is about it. It is asked again by and by (`look`), and goes as soon as that can be answered */
  const unsure = new Set(); let again1 = null;
  function notAsked(session, cid, acct = null) {
    let pays = null, t; try { pays = acct ? byUse(acct) === true : session ? paysByUse(session) === true : null; } catch { } if (pays === false) return null; try { t = teamOf(names(session, cid)); } catch { t = undefined; } if (t === null) return null;
    let key = t ? t.key : null; if (!key) try { key = session && keyOf(session); } catch { } key = key || `claude:${cid || ''}`; unsure.add(key); askAgain(); return { place: `${PLACE}${key}`, is: 'unknown', most: null, all: false, gone: false };
  }
  function askAgain() { if (again1 || closed || !unsure.size) return; again1 = setTimeout(() => { again1 = null; look(); askAgain(); }, pace ? pace(null) : PAY.AGAIN_MS); again1.unref?.(); }
  /** → may it go now: what is asked of everybody else, and for one of no team that has such a right, yes */
  const sureNow = (k) => { try { return !teamOf([k]) || free(k); } catch { return false; } }, freeNow = (k) => { try { return free(k); } catch { unsure.add(k); askAgain(); return false; } };
  /** THE PERSON HEARS OF IT as something is refused, also where nobody works and no clock runs: once for each state of a right */
  const toldOf = new Map(); function told(T, h, key) { const k = `${T} ${PAY.idOf(h.row)}${h.is === 'unpriced' ? ` ${key}` : ''}`, is1 = `${h.is} ${h.row.at}`; if (!['used', 'over', 'uncounted', 'unpriced'].includes(h.is) || toldOf.get(k) === is1) return; toldOf.set(k, is1); setImmediate(() => { if (!closed && store()) onState(T); }); }
  function waits(places) { for (const p of [].concat(places || [])) { const k = keyOfPlace(p); if (k !== null && !closed) waiting.add(k); } look(); }
  const liveOf = (key) => { for (const [id, s] of sessions()) { const k = s && !s.isTmuxView && keyOf(s); if (k && is(k, key)) return { id, s }; } return null; };
  const free = (key) => { const t = teamOf([key]); if (!t) return true; const hit = liveOf(key); return hit && !paysByUse(hit.s) ? true : !heldOf(t.T, t.team, t.key, hit && hit.s); };

  /** (one that is of the team no more is passed over and not dropped: nobody let it go on, so it is told nothing of the kind and what waits there is not begun for that; back in the team it waits for the same lift. What was left for its next turn says «until the user gives more», which is not so out there, and is taken away once) */
  const outOf = new Set();
  /** WHOEVER IS HELD NO MORE GOES ON: what waited at the gate, and one whose turn was stopped is told that it may */
  function look() { guarded('who waits for it could not be looked at', look1); }
  function look1() {
    const tk = store(); if (closed || !tk) return; const go = [], of = new Set(); for (const k of unsure) if (sureNow(k)) { unsure.delete(k); if (!tk.teamsWith(k).length && waiting.delete(k)) go.push(`${PLACE}${k}`); } for (const k of waiting) { const in1 = tk.teamsWith(k);   // (each by itself: one that cannot be asked keeps nobody behind it)
      if (in1.length && freeNow(k)) { waiting.delete(k); if (asked.delete(k)) for (const T of in1) of.add(T); go.push(`${PLACE}${k}`); } } for (const T of of) onState(T);
    for (const T of tk.teams()) guarded(`${T}: who may go on there could not be looked at`, () => { const team = mine(tk, T), here = tk.get(T).sessions || [], all = [...new Set((team.pays || []).flatMap((r) => r.cut || []))], on = all.filter((k) => here.some((x) => is(x, k)) && freeNow(k)); for (const k of all) if (here.some((x) => is(x, k))) outOf.delete(k); else if (!outOf.has(k)) { outOf.add(k); if (roads) roads.waits(k, null); } if (on.length) goesOn(tk, T, on); });
    if (go.length) gateFree(go);
  }
  function goesOn(tk, T, keys) {
    const as = Object.assign({}, ...(mine(tk, T).pays || []).map((r) => r.cutAs || {})); tk.writeLed(T, ACT, (led) => PAY.cutOff(led, keys, is)); for (const key of keys) guarded(`${T}: that ${key} goes on could not be told`, () => { cuts.delete(key); lost.delete(key); if (!roads) return; roads.waits(key, null); const hit = liveOf(key), [was, now1] = WAS[as[key]] || ['you might not go on with an account billed by use then', 'You may now'], other = ((s) => { try { return !!s && !paysByUse(s); } catch { return false; } })(hit && hit.s), words = `You were stopped because ${was}. ${other ? OTHER_ACCOUNT : now1}: go on where you stopped.`;
      if (hit) Promise.resolve(roads.wakes(key, words)).catch((e) => log(`${T}: that it goes on could not be told (${(e && (e.code || e.name)) || 'an error'})`)); else roads.waits(key, words); }); onState(T);
  }

  // ── the sums ──
  /** SINCE WHEN NOBODY CAN COUNT what a team spends: the ledger is not read any more, or not at all. For ten minutes nothing new begins and a turn that runs goes on; then it is as used up, and the person hears of it. Ten minutes of counts that failed, one behind the other: a machine that slept an hour was not without a count for an hour, and neither was a team of which nobody asked for one meanwhile */
  const dark = new Map(), darkLong = (T) => { const d = dark.get(T); return !!d && d.last - d.since >= DARK_MS; }; function light(T, ok) { if (ok) dark.delete(T); else { const d = dark.get(T); dark.set(T, { since: d && now() - d.last <= GAP_MS ? d.since : now(), last: now() }); } }
  /** whom a request of this team is of → a key | null: it is none of it */
  function whoseIn(tk, T) { const raw = tk.get(T), P = PEOPLE.peopleOf({ members: tk.ledOf(T).members, here: raw.sessions || [], left: raw.left, createdAt: raw.createdAt }), at = TEAMS.compile(teamsNow({ tasks: tk })), row = TEAMS.rowOf(T); return (sid, ts) => { const x = at.at(String(sid), Number(ts) || 0); return x && x.row === row ? P.keyOf(x.key) : null; }; }
  async function count(T, every = null) {
    const tk = store(), L = ledger(); if (!tk || !tk.get(T)) { sums.delete(T); return; } let pays = mine(tk, T).pays || []; if (!pays.length) { sums.delete(T); return; } if (!L) { sums.set(T, { failed: true, at: now() }); light(T, false); return; }
    // (whoever left had a right of its own until then: the store has no clock, so its end is written down here)
    if (pays.some((r) => r.off === true)) { tk.writeLed(T, ACT, (led) => PAY.stamped(led, now())); pays = mine(tk, T).pays || []; }
    // (HOW OLD THE LEDGER IS, IT SAYS ITSELF: read long ago, or not once in this life of the hub, it is walked first; where that does not end well nobody can say what was spent, and the sum counts as not made)
    const old1 = () => { const at1 = typeof L.bookedUpTo === 'function' ? L.bookedUpTo() : now(); return at1 === null || now() - at1 > STALE_MS; }; if (every !== null || old1()) { L.scan(false, every === null ? PAY.CLOSE_MS : every); await L.scanSettled(WALK_MS); if (closed) return; } const stale = old1(); light(T, !stale);
    const sign = JSON.stringify(pays.map((r) => [r.to, r.from, r.off || 0])), had = sums.get(T), goes = had && had.by && had.sign === sign && had.prices === L._pricing && now() - had.whole < WHOLE_MS ? had : null, until = now(), cut = until - LATE_MS, since = goes ? goes.base.upTo : Math.min(...pays.map((r) => r.from)), at = whoseIn(tk, T), paidOn = new Set(pays.flatMap((r) => r.accts || [])), onRow = new Map(); let old, fresh, last, noPrice;
    // (what came long ago is added once; a machine that was away hands over what is some minutes old, and every half hour all of it is added anew)
    await L.eachRow(since, until, { begin: () => { old = new Map(goes ? goes.base.by : []); fresh = new Map(); last = new Map(goes ? goes.last : []); noPrice = new Map(goes ? goes.noPrice : []); }, row: (r) => {
      if (!r.acct || !(paidOn.has(r.acct) || byUse(r.acct))) return; const ts = Number(r.ts) || 0, key = at(r.sid, ts), to = key && PAY.rowFor(pays, key, ts, is); if (!key) return; last.set(key, Math.max(last.get(key) || 0, ts)); if (!to) return; const usd = L._priced(r), id = PAY.idOf(to); if (usd === null && USED.some((f) => Number(r[f]) > 0)) { const k = `${id} ${key}`; noPrice.set(k, Math.max(noPrice.get(k) || 0, ts)); } if (!(usd > 0)) return; const m = ts < cut ? old : fresh; m.set(id, (m.get(id) || 0) + usd); if (!(to.accts || []).includes(r.acct)) onRow.set(`${id} ${r.acct}`, [to, r.acct]);
    } });
    if (closed || !store()) return; if (onRow.size) tk.writeLed(T, ACT, (led) => [...onRow.values()].reduce((l, [r, acct]) => PAY.onAcct(l, r, acct), led)); const by = new Map(old); for (const [id, usd] of fresh) by.set(id, (by.get(id) || 0) + usd); const steps = [...(goes ? goes.steps : []), { at: until, by }].filter((x) => until - x.at <= 3 * 60e3);
    sums.set(T, { by, sign, prices: L._pricing, last, noPrice, steps, ...(stale ? { stale: true } : {}), at: until, whole: goes ? goes.whole : until, base: { upTo: Math.max(since, cut), by: cut > since ? old : new Map(goes ? goes.base.by : []) } }); const is1 = JSON.stringify([stale, [...noPrice.keys()], ...[...by].map(([k, v]) => [k, Math.round(v * 100)])]); if (!goes || had.said !== is1) onState(T); sums.get(T).said = is1;   // (the pages hear of a sum that moved by a cent, and of no other)
  }
  /** dollars a minute, of the last minutes */
  const perMinute = (T, r) => { const s = counted(T), a = s && s.steps[0]; if (!a || s.at - a.at < 1000) return 0; const id = PAY.idOf(r); return (((s.by.get(id) || 0) - (a.by.get(id) || 0)) / (s.at - a.at)) * 60e3; };

  /** a count, `ms` from now; one that is asked for sooner stands in the place of the later one. One walk at a time */
  function soon(T, ms, every = null) {
    if (closed) return; const c = clocks.get(T) || { t: null, due: 0, on: false, more: null }; clocks.set(T, c); if (c.on) { c.more = Math.min(c.more === null ? Infinity : c.more, ms); return; } const due = now() + ms; if (c.t && c.due <= due) return; if (c.t) clearTimeout(c.t); c.due = due;
    c.t = setTimeout(() => { c.t = null; c.on = true; let was = false; line = line.then(() => { was = darkLong(T); return count(T, every); }).catch((e) => { log(`${T}: what was spent by use could not be counted (${(e && (e.code || e.name)) || 'an error'})`); const s = sums.get(T); if (!s || !s.by) sums.set(T, { failed: true, at: now() }); else s.stale = true; light(T, false); }).then(() => { c.on = false; const more = c.more; c.more = null; if (closed) return; enforce(T); look(); if (darkLong(T) !== was) onState(T); if (more !== null) soon(T, more, every); watch(T); }); }, ms); c.t.unref?.();
  }
  /** who of a team spends now on a right that can end → its rows */
  function spending(tk, T) { const team = mine(tk, T); return liveIn(tk, T).filter((m) => { try { if (!runs(m.s)) return false; } catch { return false; } try { return paysByUse(m.s); } catch { return true; } }).map((m) => PAY.coverOf(team, m.key, { agent: agentOf(m.key), is })).filter((r) => r && !r.off && (r.most !== PAY.NONE || r.till !== PAY.NEVER)); }
  /** THE CLOCK, while somebody spends, or was stopped and may spend on by a helper, or waits for a count that fails */
  function watch(T) { guarded('who spends by use could not be looked at', () => watch1(T), () => soon(T, pace ? pace(null) : PAY.AGAIN_MS, PAY.CLOSE_MS)); }   // (the clock goes on behind a look that failed)
  function watch1(T) {
    const tk = store(); if (closed || !tk || !tk.get(T)) return; const on = spending(tk, T), behind = [...cuts].some(([k, c]) => c.T === T && now() - c.at < 4 * HELPERS_MS), blind = dark.has(T) && [...waiting].some((k) => tk.teamsWith(k).includes(T)); if (!on.length && !behind && !blind) return;
    const ms = Math.min(...on.map((r) => (pace ? pace(r) : PAY.again(r, spentOf(T)(r), perMinute(T, r)))), behind && !pace ? PAY.AGAIN_MS : Infinity, blind && !pace ? BLIND_MS : Infinity, ...on.filter((r) => r.till !== PAY.NEVER && r.till > now()).map((r) => r.till - now() + 50)); soon(T, Number.isFinite(ms) ? ms : pace ? pace(null) : PAY.AGAIN_MS, PAY.CLOSE_MS);
  }

  // ── the stop ──
  function enforce(T) { guarded('who spends by use could not be looked at', () => enforce1(T)); }
  /** (one look that fails is said, once a minute at most, and the next one goes on: what is thrown in it would end the hub, or the press that it came with) */
  const saidAt = new Map(), sayOnce = (what, e) => { if (now() - (saidAt.get(what) || 0) < 60e3) return; if (saidAt.size > 500) saidAt.clear(); saidAt.set(what, now()); log(`${what} (${(e && (e.code || e.name)) || 'an error'})`); }; function guarded(what, run, behind = null) { try { run(); } catch (e) { if (behind) behind(); sayOnce(what, e); } }
  /** OF ONE THAT CANNOT BE ASKED (who pays for it, its model): it is as one whose spending nobody can count. For ten minutes of looks that failed its turn goes on, then it is stopped and the person hears of it. Each is looked at by itself, or one such would keep everybody behind it from being stopped */
  const lost = new Map(), lostLong = (key) => { const d = lost.get(key); return !!d && d.last - d.since >= DARK_MS; };
  function ofOne(T, team, m) {
    try { const h = paysByUse(m.s) ? heldOf(T, team, m.key, m.s) : null; if (lost.has(m.key)) { const was = lostLong(m.key); lost.delete(m.key); if (was) onState(T); } return h; }
    catch (e) { sayOnce(`${T}: what ${m.key} spends could not be asked`, e); const o = { agent: agentOf(m.key), is }, r = PAY.coverOf(team, m.key, o), d = lost.get(m.key), was = lostLong(m.key); if (!r || (r.most === PAY.NONE && r.till === PAY.NEVER && !PAY.heldBy(team, m.key, { ...o, now: now() }))) return null; lost.set(m.key, { T, since: d && now() - d.last <= GAP_MS ? d.since : now(), last: now() }); if (!lostLong(m.key)) return null; if (!was) onState(T); return { row: r, is: 'uncounted' }; }
  }
  function enforce1(T) {
    const tk = store(); if (closed || !tk || !tk.get(T)) return; const team = mine(tk, T); if (!any(team)) return;
    const on1 = liveIn(tk, T); for (const [k, d] of lost) if (d.T === T && !on1.some((m) => m.key === k)) { const was = lostLong(k); lost.delete(k); if (was) onState(T); }
    for (const m of on1) guarded(`${T}: ${m.key} could not be looked at`, () => enforceOne(tk, T, team, m));
  }
  function enforceOne(tk, T, team, m) {
    const h = ofOne(T, team, m); if (!h || !STOPS.includes(h.is)) { whose.delete(m.key); return; } const c = cuts.get(m.key), run = runs(m.s), by = run ? typed(m.s) : false;
      // (a turn that the person typed goes on behind a stop, and costs: that is nobody's spending on by itself, so the time of the stop goes along with it, up to its end)
      if (c && (by === true || (!run && c.typed))) { c.at = now(); c.typed = by === true; }
      if (by !== null) whose.delete(m.key); else { if (!whose.has(m.key)) whose.set(m.key, now()); if (now() - whose.get(m.key) < WHOSE_MS) { soon(T, pace ? 8 : 2000); return; } }
      if (run && by !== true) { if (!c || now() - c.at >= (pace ? 0 : AGAIN_CUT_MS)) stop(tk, T, m, h, c); } else if (c && !run && !c.ended && (counted(T) ? counted(T).last.get(m.key) || 0 : 0) > c.at + HELPERS_MS) over(T, m, c);
  }
  /** the turn that runs there is stopped; one that begins again and again by itself, or spends on, is ended */
  function stop(tk, T, m, h, had) {
    const c = { T, at: now(), n: (had && now() - had.at < CUTS_MS ? had.n : 0) + 1 }; cuts.set(m.key, c); if (c.n > CUTS_MAX) { over(T, m, c); return; } const first = !(h.row.cut || []).some((k) => is(k, m.key));
    Promise.resolve(press({ type: 'interrupt', sessionId: m.id })).then((r) => { if (!r || !r.ok) log(`${T}: ${m.key} could not be stopped as its money was over (${(r && r.code) || 'no answer'})`); }).catch((e) => log(`${T}: ${m.key} could not be stopped as its money was over (${(e && (e.code || e.name)) || 'an error'})`));
    if (first) { tk.writeLed(T, ACT, (led) => PAY.cutAt(led, h.row, m.key, h.is)); if (roads) roads.waits(m.key, `You were stopped: ${WHY_STOPPED[h.is]}. What you were at stands as it is. Nothing begins here by itself until ${UNTIL[h.is]}.`); log(`${T}: ${m.key} was stopped: its right to spend by use is «${h.is}»`); onState(T); }
  }
  function over(T, m, c) { c.ended = true; log(`${T}: ${m.key} spent on behind its stop, and is ended`); Promise.resolve(end(m.id, T)).then((r) => { if (!r || !r.ok) log(`${T}: ${m.key} could not be ended (${(r && r.code) || 'no answer'})`); }).catch((e) => log(`${T}: ${m.key} could not be ended (${(e && (e.code || e.name)) || 'an error'})`)); }

  // ── the person's press ──
  /** whom a right that is taken back goes on holding: that one; of the team's, everybody who has none of its own, whether it runs now or not. Whoever pays with a subscription is never asked, so one too many does no harm */
  const on = (tk, T, to) => { const team = mine(tk, T), own = (k) => (team.pays || []).some((r) => PAY.stands(r) && r.to !== PAY.TEAM && is(r.to, k)); return (tk.get(T).sessions || []).filter((k) => (to === PAY.TEAM ? !own(k) : is(k, to))); };
  /** it gives it, another amount or end, or takes it back → { ok, pays } | a refusal. Of one conversation there are three, and each takes the place of the one before: an amount of its own · `off`: the team's, as everybody · `none`: nothing at all, and it is stopped at once */
  async function act(T, { to = null, most, till, why = '', off = false, none = false } = {}) {
    const tk = store(); if (!tk) return no('not_ready', 'the Task Groups are not read yet: nothing was changed'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const here = tk.get(T).sessions || [], key = to === PAY.TEAM ? to : here.find((k) => is(k, to)) || null; if (!key) return no('no_member', 'that conversation is not in this team');
    if (off || none) { const o = { held: on(tk, T, key), now: now() }, next = (led) => (none && key !== PAY.TEAM ? PAY.leftOut(led, key, o, is) : key === PAY.TEAM ? PAY.taken(led, key, o, is) : PAY.asTeam(led, key, o, is)), raw = tk.get(T).led; if (none && key === PAY.TEAM) return no('bad_args', 'that is said of one conversation: of the whole team it is taken back'); if (next(raw) === raw) return no('nothing_given', none ? 'it may spend nothing there as it is' : 'nobody gave it that');
      TRAIL.saying(why ? { why: String(why).slice(0, PAY.WHY_MAX) } : {}, () => tk.writeLed(T, 'who may spend by use', next)); }
    else { const p = PAY.plan(team, here, { to: key, most, till, why, now: now() }, is), again = !p.ok && p.code === 'set_already' ? (team.pays || []).find((r) => PAY.stands(r) && (key === PAY.TEAM ? r.to === key : r.to !== PAY.TEAM && is(r.to, key))) : null, open = again && here.some((k) => blindOf(T, again, k)); if (!p.ok && !open) return p; tk.writeLed(T, 'who may spend by use', (led) => PAY.given(led, p.ok ? p.row : { ...again, at: now() }, is)); }   // (the same amount once more is a word too, where a sum stands open)
    soon(T, 0); enforce(T); look(); watch(T); onState(T); const disk = await tk.persisted(); return { ok: true, pays: shown(T), ...(disk ? {} : { notOnDisk: true }) };
  }
  /** WHAT IS GIVEN, AS THE PAGE HAS IT → [{ to, most, till, from, at, why, by: 'you', is, paid, cut, old?, ended?, held? }], the last one of each (`held`: who of this team is still kept from it by a right that ended). `paid`: null, not counted yet */
  function shown(T) {
    const tk = store(), team = tk && tk.ledOf(T); if (!team) return []; if ((team.pays || []).length && (!counted(T) || now() - counted(T).at > SHOWN_MS)) soon(T, 0, PAY.CLOSE_MS);   // (whoever looks at it has it anew: where nobody spends under a limit no clock runs)
    const rows = (team.pays || []).filter((r) => !(r.free > 0 && r.from === r.off)), last = rows.filter((r, i) => PAY.stands(r) || !rows.slice(i + 1).some((x) => x.to === r.to)), s = counted(T);
    const here = tk.get(T).sessions || [], outs = (r) => (r.to === PAY.TEAM ? [...PAY.outs(r), ...here.map((k) => PAY.shutOf(rows, k, is)).filter((x) => x && !PAY.outs(r).some((e) => is(e.key, x.to))).map((x) => ({ key: x.to, at: x.off === true ? now() : x.off, ...(x.shut === 'left' ? { left: true } : {}) }))] : []), cuts1 = rows.flatMap((r) => r.cut || []), stoppedSo = rows.flatMap((r) => (r.cut || []).filter((k) => (r.cutAs || {})[k] === 'uncounted')) /* (whoever was stopped so is said until it goes on: where nobody works no clock runs, and the next look begins its ten minutes anew) */, open = (r) => (PAY.stands(r) && r.most !== PAY.NONE ? here.filter((k) => { if (![...cuts1, ...waiting, ...asked.keys()].some((x) => is(x, k))) return false; try { const hit = liveOf(k), h = hit && !paysByUse(hit.s) ? null : heldOf(T, team, k, hit && hit.s); return !!h && h.is === 'unpriced' && PAY.idOf(h.row) === PAY.idOf(r); } catch { return false; } }) : []);
    const one = (r) => ({ to: r.to, most: r.most, till: r.till, from: r.from, at: r.at, ...(r.why ? { why: r.why } : {}), by: 'you', ...((l) => (l.length ? { except: l } : {}))(outs(r)), ...((l) => (l.length ? { unpriced: l } : {}))(open(r)), ...((l) => (l.length ? { uncounted: l } : {}))(PAY.stands(r) ? here.filter((k) => (lostLong(k) || stoppedSo.some((x) => is(x, k))) && ((c) => !!c && PAY.idOf(c) === PAY.idOf(r))(PAY.coverOf(team, k, { agent: agentOf(k), is }))) : []), is: ((x) => (x === 'unknown' && darkLong(T) ? 'uncounted' : x))(PAY.standsAt(r, s ? s.by.get(PAY.idOf(r)) || 0 : null, now())), paid: s ? Math.round((s.by.get(PAY.idOf(r)) || 0) * 100) / 100 : null, cut: r.cut || [], ...(r.off ? { ended: r.off === true ? r.at : r.off, ...((l) => (l.length ? { held: l } : {}))(here.filter((k) => { const h = PAY.heldBy(team, k, { agent: agentOf(k), is, now: now() }); return !!h && !!h.row.off && h.row.to === r.to; })) } : {}) }), old = PAY.oldOf(team.limits);
    return [...last.map(one), ...(old.length && !rows.some((r) => PAY.stands(r) && r.to === PAY.TEAM) ? [{ to: PAY.TEAM, most: PAY.NONE, till: PAY.NEVER, by: 'you', is: 'open', paid: null, cut: [], old: true, agents: old }] : [])];
  }
  /** by which right whoever opens one there puts it on such an account → null, none | how it stands (src/team-pay.js opens). `by`: who opens it; whom the person lets spend nothing puts nobody else there */
  const mayOpen = (T, agent, by = null) => { const tk = store(), team = tk && tk.ledOf(T), h = team && by ? PAY.heldBy(team, by, { agent, is, now: now() }) : null; return h && h.is === 'none' ? { is: 'none', most: 0 } : team ? PAY.opens(team, { agent, spentOf: spentOf(T), now: now() }) : null; };

  /** the sessions, a turn, or the team changed */
  function moved(T = null) { const tk = store(); if (closed || !tk) return; for (const k of sums.keys()) if (!tk.get(k)) sums.delete(k); for (const id of T ? [T] : tk.teams()) guarded(`${id}: who spends by use there could not be looked at`, () => { const team = mine(tk, id); if (!(team.pays || []).length) { sums.delete(id); return; } if (!sums.has(id) || team.pays.some((r) => r.off === true)) soon(id, 0); enforce(id); watch(id); }); look(); }
  /** the person gave a model a price, or changed one: all of it is counted anew, also where nobody works */
  function priced() { const tk = store(); if (!closed && tk) for (const T of tk.teams()) if ((mine(tk, T).pays || []).length) soon(T, 0); }
  function ended(session) { guarded('whose turn ended could not be looked at', () => ended1(session)); }
  function ended1(session) { const t = teamOf(names(session, null)); let pays = true; try { pays = paysByUse(session); } catch { } if (t && pays && (t.team.pays || []).length) soon(t.T, pace ? 0 : 1000, PAY.CLOSE_MS); }
  function shut() { closed = true; if (again1) clearTimeout(again1); again1 = null; for (const c of clocks.values()) clearTimeout(c.t); clocks.clear(); waiting.clear(); sums.clear(); }
  return { heldNow, notAsked, waits, moved, priced, ended, look, act, shown, mayOpen, stop: shut, settled: () => line, lineOf: (T) => { const tk = store(), t = tk && tk.get(T); return t && waiting.size ? [...waiting].map((k) => (t.sessions || []).find((x) => is(x, k))).filter(Boolean) : []; } };
}
/** the roads of its lines, over the delivery ladder: one place in what waits for the next turn there, and the one turn that says it goes on, behind the gate */
const SLOT = 'team-pay', cidIn = (key) => key.slice(key.indexOf(':') + 1), belted = (text) => require('../peer-text.js').toAgentText(text);
const roadsOver = (deliver) => ({
  waits: (key, text) => { deliver.stashSlot(cidIn(key), SLOT, text === null ? null : { source: 'agent', fromName: 'VibeSpace teams', text: belted(text) }, { forget: text === null }); },
  wakes: (key, text) => deliver.deliverToConversation(cidIn(key), belted(text), { fromName: 'VibeSpace teams', kind: 'notification', spendReason: 'team-goes-on' }),
});
let installed = null;
const install = (one) => { installed = one || null; require('./spend-guard.js').teamPayKept(installed); return installed; }, current = () => installed;
module.exports = { create, roadsOver, install, current, SLOT };
