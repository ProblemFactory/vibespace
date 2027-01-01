'use strict';
/**
 * WHAT ROOM THE ACCOUNTS OF A TEAM HAVE LEFT, GATHERED (the owner's word of 2026-12-31 on spending; the design of it, section 2). ORCH: the readings the hub keeps, the ledger's own sums, the engine's answer whether an account can
 * serve; the numbers and the bands are PURE src/spend-room.js. src/server/team-acts.js `room` says who may hear what of it.
 *
 *   NOBODY IS ASKED. Every figure came with a turn, and is told with its age. No request to a maker and no read of a usage page is started by this question (scripts/test-spend-room-read.mjs ⑤ counts them: 0).
 *   ONE ROW AN ACCOUNT, and a pool is one row. The rows are the ones that the members which run now are billed to. Whether an account can serve is asked for each model in use, by the verdict that the pool and every wake go by
 *     (usage-pool-engine.js quotaVerdictFor): what that one refuses, VibeSpace starts nothing on. `null` is its «not known», and is told as that. An account that is refused for a reason which no reset heals has nothing left for anybody.
 *   A ROW THAT CANNOT SERVE says who stands there and until when, and no pace: nobody uses anything on it. Back within five hours it is at its limit, whichever of its limits that is.
 *   WHO USED IT is the ledger's: the list dollars of the same 24 hours without the same busiest hour, a member's with those of the conversations it went on from (`cids`), one sum for whatever else ran here.
 *     Whoever of the team is stopped or put away leaves the pace at once (PURE `less`), of every week of the row.
 *   NOT READ IS SAID SO, by row and by cause. No figure stands in for one that is missing.
 */
const ROOM = require('../spend-room.js');
const Q = require('../quota-model.js');
const { familyOfModel } = require('../model-family.js');
const { unplaceableSaid, enOfSaid } = require('../account-pool-auto.js');

/** how long the ledger is waited for, by one question and not by each of its rows: one that still loads after a start takes longer, and then every row says that nobody can be named yet */
const LEDGER_MS = 8000;
/** «some hours»: the five of the shortest limit, and the minutes that the engine lets pass behind a reset */
const SOME_HOURS = 5 * ROOM.HOUR + ROOM.STEP;
const breath = () => new Promise((r) => setImmediate(r));
const uniq = (l) => [...new Set(l)];
/** one reading in ten minutes is as fine as the week's rise is kept: a busy chat leaves one every few seconds, and fourteen accounts of those would hold the loop */
const thinned = (lines) => lines.filter((l, i) => i === lines.length - 1 || Math.floor(l.fetchedAt / ROOM.STEP) !== Math.floor(lines[i + 1].fetchedAt / ROOM.STEP));

/** the weeks of a reading that bind a turn on this model → [{ lane, name, used, reset, at, length }]: the plan's, and the model's own. Of a model that is not known the plan's alone: which other one binds it nobody can say, and the row says that */
function weeksIn(reading, model) {
  return Q.applicableLimits(reading, model ? { model, family: familyOfModel(model) } : {}).flatMap((l) => {
    const plan = l.scope === 'plan', long = Q.windowsOf(l).filter((w) => w && Q.isBudgetKind(w.kind)), w = long.find((x) => x.kind === '7d') || long[0]; if (!w || !Q.windowStatesSpend(w) || (!plan && !model)) return [];
    const at = Number(w.measuredAt) || Number(l.fetchedAt) || Number(reading.fetchedAt) || 0;
    return [{ lane: plan ? ROOM.PLAN : ROOM.laneOf(l.name || l.limitId), name: plan ? null : l.name || l.limitId, used: Number(w.usedPct), reset: w.state === 'running' && Number(w.resetsAt) > 0 ? Number(w.resetsAt) * 1000 : 0, at, length: Number(w.minutes) > 0 ? Number(w.minutes) * 60e3 : ROOM.WEEK }];
  });
}

/**
 * @param {object} o
 * @param {() => object|null} o.seams   what the usage engine lends (usage-pool-engine.js `app.locals.roomSeams`), null while it is not up: { ahead(fn), verdictFor(scope, { model, only }), rosterOf(scope): [{ id, why? }], afterOf(scope), labelOf(key), readingOf(id), poolOf(s), usageCacheKeyFor(s), modelOf(s),
 *   anchors, estimator, sumsOf(o): the ledger's sums (src/usage-history.js aggregateAsync), darkOf(ids) }
 * @param {() => object} o.accounts     the accounts (src/accounts.js): get, list
 * @param {(agent: string) => string} o.programName
 */
function create({ seams, accounts, programName = (a) => a, clock = () => Date.now(), ledgerMs = LEDGER_MS, log = () => { } }) {
  /** an account in words: the name that the hub's own notices call it by; where that is none (it holds an address, or it is a program's own sign-in) its program, with its plan, or with the machine whose sign-in it is */
  function wordOf(E, id) {
    const a = accounts().get(id), there = a ? null : /^host-([\w-]+)(?:\.([a-z][a-z0-9-]*))?$/.exec(id); if (there) return { id, program: programName(there[2] || 'claude'), on: E.labelOf(`host-${there[1]}`) };
    const own = /^__global(?:_(.+))?__$/.exec(id); if (own) return { id, program: programName(own[1] || 'claude'), own: true };
    const name = String(E.labelOf(id) || '').trim(); if (name && name !== id && !name.includes('@')) return { id, name }; if (!a) return { id, unknown: true };
    let plan = null; try { plan = ((accounts().list().accounts || []).find((x) => x.id === id) || {}).subscriptionType || null; } catch { plan = null; } return { id, program: programName(a.backend || 'claude'), ...(plan ? { plan: String(plan) } : {}) };
  }

  /** everything that is read of files, in one run that has them read off the loop: it is run again where one was missing, so it writes nothing → [row] */
  function look(E, scopes, nowSec) {
    const readingOf = E.readingOf();
    return [...scopes].map(([scope, { pool, members }]) => {
      const models = uniq(members.map((m) => m.model)), a = accounts().get(scope), byUse = !pool && (/^pv-/.test(scope) || (!!a && a.type !== 'subscription' && a.type !== 'pooled')); if (byUse) return { scope, pool, members, models, rows: [], byUse };
      const rows = E.rosterOf(scope).map((r) => {
        const raw = readingOf(r.id), reading = raw && typeof raw === 'object' && typeof raw.held !== 'string' ? raw : null, ident = E.estimator.resolveIdentity(r.id), said = models.map((model) => { const v = E.verdictFor(scope, { model, ...(pool ? { only: r.id } : {}), now: nowSec * 1000 }) || {}; return { serves: typeof v.usable === 'boolean' ? v.usable : null, until: v.blockedUntil || 0 }; });
        const why = r.why && !(r.why.code === 'auth-failed' && said.some((v) => v.serves)) ? r.why : null;   // (a refusal of the last ten minutes, by which the engine itself does not go where every account has one)
        return { id: r.id, identity: (ident && ident.identityKey) || null, out: why ? enOfSaid(unplaceableSaid(why)) : null, models: why ? models.map(() => ({ serves: false, until: 0 })) : said, weeks: reading ? models.map((model) => weeksIn(reading, model)) : [], unread: !!raw && !reading };
      });
      return { scope, pool, members, models, rows, byUse, after: E.afterOf(scope) };
    });
  }

  /** the list dollars of these accounts between two times, by conversation, of one model's family where the week is a model's → Map(conversation id → dollars) */
  async function booked(E, ids, from, to, week) {
    const out = new Map(); if (!(to > from)) return out; const r = await E.sumsOf({ from, to, accounts: new Set(ids), pivots: [['session', 'model']] }), fam = week.lane === ROOM.PLAN ? null : familyOfModel(week.name), named = String(week.name || '').toLowerCase();
    for (const row of ((r && r.pivots) || {})['session:model'] || []) for (const [model, c] of Object.entries(row.cells || {})) if (week.lane === ROOM.PLAN || (fam ? familyOfModel(model) === fam : model.toLowerCase().includes(named))) out.set(row.key, (out.get(row.key) || 0) + (Number(c.cost) || 0));
    return out;
  }

  /** WHOSE A WEEK'S USE IS, in the hours that `used` counts, and the week without the part of those of the team that use nothing any more → { week, by, elsewhere? | parts } */
  async function usersOf(E, ids, week, { whose, idle, now, inTime }) {
    const [a, h, b] = await inTime(() => Promise.all([[now - ROOM.DAY, week.hour[0]], week.hour, [week.hour[1], now]].map(([from, to]) => booked(E, ids, from, to, week)))), used = new Map(), whole = new Map(), add = (sums, part) => { for (const [cid, usd] of part) { const k = whose.get(cid) || ''; sums.set(k, (sums.get(k) || 0) + usd); } };
    for (const part of [a, b]) { add(used, part); add(whole, part); } add(whole, h);
    const s = ROOM.sharesOf([...used], week), all = ROOM.sharesOf([...whole], { used: week.whole, full: week.full }), part = (l) => l.reduce((n, [k, x]) => n + (idle.has(k) ? x : 0), 0), by = (s.shares || s.parts).map(([key, n]) => ({ key: key || null, n })).sort((x, y) => y.n - x.n);
    return s.shares ? { week: ROOM.less(week, { used: part(s.shares), whole: part(all.shares) }, now), by, elsewhere: s.elsewhere } : { week: { ...week, ...(part(s.parts) > 0 ? { stoppedIn: true } : {}) }, by, parts: true };
  }

  /** ONE ROW. `past`: identity → its kept readings, null where they could not be read; `rates`: identity → what was learned of its size */
  async function rowOf(E, r, { now, past, rates, inTime }) {
    const word = (id) => wordOf(E, id), alone = new Map(); for (const x of r.rows) { const k = x.identity || x.id, had = alone.get(k); if (!had || (had.out && !x.out)) alone.set(k, x); }   // (two sign-ins of one account are one week, and the one that serves tells of it)
    const rows = [...alone.values()], can = rows.filter((x) => x.models.some((m) => m.serves !== false)), says = r.models.map((model, i) => { const all = rows.map((x) => x.models[i]), back = all.map((m) => m.until).filter(Boolean); return all.some((m) => m.serves) ? { serves: true } : all.some((m) => m.serves === null) ? { serves: null } : { serves: false, until: back.length ? Math.min(...back) : null }; });
    const head = { id: r.scope, word: word(r.scope), pool: r.pool, members: r.members.map((m) => m.key), each: Object.fromEntries(r.members.map((m) => [m.key, r.byUse ? { serves: true } : says[r.models.indexOf(m.model)]])) }; if (r.byUse) return { ...head, state: 'by_use', out: [], weeks: [] };
    const stuck = r.models.flatMap((model, i) => (says[i].serves === false ? [{ model, until: says[i].until, on: r.members.filter((m) => m.model === model).map((m) => m.key) }] : [])), untils = stuck.map((s) => s.until).filter(Boolean), until = untils.length ? Math.min(...untils) : null, ends = !can.length;
    const ids = uniq(rows.flatMap((x) => (x.identity ? E.estimator.accountIdsFor(x.identity, [x.id]) : [x.id]))), away = E.darkOf(ids), blind = r.members.filter((m) => !m.model).map((m) => m.key);
    Object.assign(head, { accounts: rows.length, serve: can.length, identities: rows.map((x) => x.identity).filter(Boolean), out: rows.filter((x) => x.out).map((x) => ({ word: word(x.id), why: x.out })), ...(ends && until ? { until } : {}), ...(!ends && stuck.length ? { stuck } : {}), ...(away.length ? { away } : {}), ...(r.after ? { after: { ...r.after, ...(r.after.id ? { word: word(r.after.id) } : {}) } } : {}),
      ...(rows.some((x) => x.unread || (r.pool && past.get(x.identity) === null)) ? { heldUnread: true } : {}) });
    // THE WEEKS: each account's, by its lanes; one that binds a model beside another is handed that other one too
    const lanes = new Map(), stands = (key) => stuck.some((s) => s.on.includes(key)); for (const x of rows) x.weeks.forEach((l, i) => l.forEach((w) => { const on = lanes.get(w.lane) || { lane: w.lane, name: w.name, on: new Set(), models: new Set() }; if (ends || says[i].serves !== false) on.models.add(i); for (const m of r.members) if (m.model === r.models[i]) on.on.add(m.key); lanes.set(w.lane, on); }));
    const of = [], curves = new Map(); for (const x of rows) {
      await breath(); const kept = x.identity ? past.get(x.identity) : [], rate = rates.get(x.identity) || {}, why = !x.identity ? 'not_kept' : kept === null ? 'past_not_read' : null, mine = new Map(); of.push(mine);
      for (const lane of lanes.keys()) { const w = { id: x.id, out: !!x.out, stands: x.weeks.flat().find((y) => y.lane === lane) || null, readings: ROOM.readingsOf(kept || [], lane), size: ROOM.sizeOf(rate[lane === ROOM.PLAN ? 'sevenDay' : lane]), ...(why ? { kept: why } : {}) }; mine.set(lane, w); curves.set(w, ROOM.curveFor(w, now)); }
      for (const [lane, w] of mine) w.with = [...lanes.get(lane).models].filter((i) => (x.weeks[i] || []).some((y) => y.lane === lane)).map((i) => x.weeks[i].filter((y) => y.lane !== lane).map((y) => mine.get(y.lane)));
    }
    const named = (w, k) => (w[k] ? { [k]: w[k].map(word) } : {}), whose = new Map(r.team.flatMap((m) => m.cids.map((c) => [c, m.key]))), idle = new Set(r.team.filter((m) => !m.s || m.held).map((m) => m.key));   // (one that is on hold uses nothing either, though it runs)
    let weeks = [], users = new Map();
    for (const L of lanes.values()) {
      await breath(); let w = { ...ROOM.weekOf(of.map((mine) => mine.get(L.lane)), { now, curves }), lane: L.lane, name: L.name, on: [...L.on] };
      if (!ends && w.known === true && w.on.some((k) => !stands(k))) try { const u = await usersOf(E, ids, w, { whose, idle, now, inTime }); w = u.week; users.set(L.lane, u); } catch (e) { log(`who used what could not be read (${(e && e.code) || (e && e.name) || 'an error'})`); if (idle.size) w = { ...w, stoppedIn: true }; }
      weeks.push(w);
    }
    // …the one that presses first: of a row that serves, among those that somebody who can go on draws on; of one that does not, the emptiest
    const live = weeks.filter((w) => w.on.some((k) => !stands(k))), week = ends ? [...weeks].sort((a, b) => (a.left ?? 101) - (b.left ?? 101))[0] : ROOM.binding(live.length ? live : weeks);
    const goesOn = r.after && ['by_use', 'extra'].includes(r.after.how), state = ends ? (goesOn ? 'paid' : until && until - now <= SOME_HOURS ? 'limit' : 'gone') : !week ? 'unknown' : week.band === 'tight' ? 'tight' : (live.length ? live : weeks).every((w) => ROOM.suffices(w, now)) ? 'wide' : 'unknown';
    const out = { ...head, state, ...(blind.length ? { blind } : {}), weeks: (week ? [week, ...weeks.filter((w) => w !== week)] : []).map((w) => ({ ...w, ...(ends || !live.length || !live.includes(w) ? { shut: true } : {}), ...named(w, 'counted'), ...named(w, 'unread'), ...named(w, 'undated'), ...(w.old ? { old: w.old.map((o) => ({ ...o, word: word(o.id) })) } : {}) })) };
    if (ends || !week || week.known !== true) return out; const u = users.get(week.lane); if (!u) return { ...out, by: null };
    return { ...out, by: u.by, ...(u.parts ? { parts: true } : { elsewhere: u.elsewhere }) };
  }

  /** @param {{ key: string, cids: string[], s: object|null }[]} team   everybody of it, the lead too; `s`: the live conversation, null for one that does not run
   *  → { ok: true, at, rows: [row, the one that presses most first], unpaid: [keys of whom nobody can say who pays] } | a refusal */
  async function roomFor(team) {
    const E = seams(); if (!E) return { ok: false, code: 'not_ready', why: 'the accounts are not up yet: ask again in a moment' };
    const now = clock(), scopes = new Map(), unpaid = []; for (const m of team) if (m.s) { const pool = E.poolOf(m.s), scope = pool || E.usageCacheKeyFor(m.s); if (!scope) { unpaid.push(m.key); continue; } const at = scopes.get(scope) || { pool: !!pool, members: [] }; at.members.push({ key: m.key, model: E.modelOf(m.s) || null }); scopes.set(scope, at); }
    const seen = await E.ahead(() => look(E, scopes, Math.floor(now / 1000))); if (!seen || !seen.ran) return { ok: false, code: 'not_ready', why: 'the files of the accounts did not answer in time: ask again in a moment' };
    const past = new Map(), rates = new Map();
    for (const ident of uniq(seen.value.flatMap((r) => r.rows.map((x) => x.identity)).filter(Boolean))) {
      try { past.set(ident, thinned(await E.anchors.since(ident, now - ROOM.SPAN - ROOM.DAY))); } catch (e) { past.set(ident, null); log(`past readings could not be read (${(e && e.code) || 'an error'})`); }   // (none of it is taken: the row says that it is not known)
      let r = null; try { r = E.estimator.ratesFor(ident); } catch { r = null; } rates.set(ident, r || {}); await breath();
    }
    // ONE WAIT FOR THE LEDGER, whatever the number of rows: once it is over, nothing more is asked of it for this question
    let bell = null, over = null; const late = () => Object.assign(new Error('the ledger did not answer in time'), { code: 'ETIMEDOUT' }), inTime = (ask) => { if (over === true) return Promise.reject(late()); if (!over) { over = new Promise((r, no) => { bell = setTimeout(() => { over = true; no(late()); }, ledgerMs); if (bell.unref) bell.unref(); }); over.catch(() => { }); } return Promise.race([ask(), over]); };
    const rows = []; try { for (const r of seen.value) rows.push(await rowOf(E, { ...r, team }, { now, past, rates, inTime })); } finally { clearTimeout(bell); }
    const ORDER = ['gone', 'paid', 'limit', 'tight', 'unknown', 'wide', 'by_use']; rows.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
    for (const [i, x] of rows.entries()) { const first = rows.slice(0, i).find((y) => (y.identities || []).some((k) => (x.identities || []).includes(k))); if (first) x.also = first.id; }   // (an account of a pool that somebody runs on by itself too: the same points in two rows)
    return { ok: true, at: now, rows, unpaid };
  }
  /** is that account paid by use, and not by a subscription's week */
  const byUse = (id) => { if (/^pv-/.test(id)) return true; const a = accounts().get(id); return !!a && a.type !== 'subscription' && a.type !== 'pooled'; };
  /** WHAT A FULL WEEK OF ALL THE ACCOUNTS OF A TEAM HOLDS, in list dollars (src/server/team-day.js): of those that its members run on now, each account of a pool, and of those in `used` · `team`: as roomFor has it. An account whose size is not learned yet counts like the smallest that is, as in a pool (PURE weekOf) → { ok, full: null where
   *  none is learned, accounts: how many, counted: how many of them like the smallest } */
  async function weekFor(team, used = []) {
    const E = seams(); if (!E) return { ok: false, code: 'not_ready' }; const scopes = uniq(team.filter((m) => m.s).map((m) => E.poolOf(m.s) || E.usageCacheKeyFor(m.s)).filter((x) => x && !byUse(x)));
    const seen = await E.ahead(() => uniq([...scopes.flatMap((s) => E.rosterOf(s).map((r) => r.id)), ...used]).filter((id) => !byUse(id)).map((id) => (E.estimator.resolveIdentity(id) || {}).identityKey || `id:${id}`)); if (!seen || !seen.ran) return { ok: false, code: 'not_ready' };
    const sizes = uniq(seen.value).map((ident) => { let r = null; try { r = ident.startsWith('id:') ? null : E.estimator.ratesFor(ident); } catch { r = null; } return ROOM.sizeOf((r || {}).sevenDay); }), known = sizes.filter((x) => x > 0), least = known.length ? Math.min(...known) : null;
    return { ok: true, full: least === null ? null : sizes.reduce((n, x) => n + (x > 0 ? x : least), 0), accounts: sizes.length, counted: sizes.length - known.length };
  }
  /** …and of one account alone, in list dollars → null: not learned */
  async function weekOf(id) { const E = seams(); if (!E || byUse(id)) return null; const seen = await E.ahead(() => (E.estimator.resolveIdentity(id) || {}).identityKey || null); if (!seen || !seen.ran || !seen.value) return null; const n = ROOM.sizeOf((E.estimator.ratesFor(seen.value) || {}).sevenDay); return n > 0 ? n : null; }
  /** …does this conversation run on one that is paid by use */
  function paysByUse(s) { const E = seams(); if (!E || !s) return false; const scope = E.poolOf(s) || E.usageCacheKeyFor(s); return !!scope && byUse(scope); }
  /** …and is its next request billed by use: on a pool that is the account it stands on now */
  function paidNow(s) { const E = seams(), at = E && s ? E.usageCacheKeyFor(s) : null; return !!at && byUse(at); }
  /** EACH ACCOUNT BY ITSELF, as the page of a team shows it (src/server/team-accounts.js): those that the running ones of `team` are billed to, each one of a pool, and the ones in `used` (ids). Per cent are of ITS OWN week, and two are never added. Nobody is asked for anything
   *  → [{ id, word, agent, billed: true } | { id, word, agent, used: per cent of its week | null: nobody read it, resets, began: since when this week runs, read, five: { used, resets } | null, size, out?: no reset heals it, lasts: till when, by what was used of late | 'anew': past its reset | null: nobody can say }] | null: not up, or the files did not answer */
  async function eachOf(team, used = []) {
    const E = seams(); if (!E) return null; const now = clock(), scopes = uniq([...team.filter((m) => m.s).map((m) => E.poolOf(m.s) || E.usageCacheKeyFor(m.s)), ...used].filter(Boolean)), programOf = (id) => { const a = accounts().get(id), own = /^(?:__global(?:_(.+))?__|host-[\w-]+?(?:\.([a-z][a-z0-9-]*))?)$/.exec(id); return a ? a.backend || 'claude' : (own && (own[1] || own[2])) || 'claude'; };
    const seen = await E.ahead(() => { const readingOf = E.readingOf(), rows = new Map(); for (const scope of scopes) for (const r of byUse(scope) ? [{ id: scope, billed: true }] : E.rosterOf(scope).length ? E.rosterOf(scope) : [{ id: scope }]) { if (rows.has(r.id)) continue; if (r.billed || byUse(r.id)) { rows.set(r.id, { id: r.id, billed: true }); continue; }
      const raw = readingOf(r.id), x = raw && typeof raw === 'object' && typeof raw.held !== 'string' ? raw : null, plan = x ? weeksIn(x, null)[0] || null : null, five = x ? Q.applicableLimits(x, {}).filter((l) => l.scope === 'plan').flatMap((l) => Q.windowsOf(l)).find((w) => w && w.kind === '5h' && Number.isFinite(Number(w.usedPct))) || null : null, who = E.estimator.resolveIdentity(r.id);
      rows.set(r.id, { id: r.id, identity: (who && who.identityKey) || null, why: !!r.why, plan, five: five && five.state !== 'over' ? { used: Number(five.usedPct), resets: Number(five.resetsAt) > 0 ? Number(five.resetsAt) * 1000 : null } : null }); } return [...rows.values()]; });
    if (!seen || !seen.ran) return null; const out = [], had = new Set();
    for (const r of seen.value) {
      const head = { id: r.id, word: wordOf(E, r.id), agent: programOf(r.id) }; if (r.billed) { out.push({ ...head, billed: true }); continue; } if (r.identity && had.has(r.identity)) continue; if (r.identity) had.add(r.identity); await breath();
      let kept = null, size = null; try { kept = r.identity ? thinned(await E.anchors.since(r.identity, now - ROOM.SPAN - ROOM.DAY)) : []; } catch { kept = null; } try { size = ROOM.sizeOf((E.estimator.ratesFor(r.identity) || {}).sevenDay); } catch { size = null; }
      const w = r.plan ? ROOM.weekOf([{ id: r.id, out: false, stands: r.plan, readings: ROOM.readingsOf(kept || [], ROOM.PLAN), size, ...(kept === null ? { kept: 'past_not_read' } : {}) }], { now }) : null, left = w && typeof w.left === 'number' ? w.left : null, over = r.plan && r.plan.reset && r.plan.reset <= now;
      // (a week that began anew since the last reading: what was used of it nobody read)
      out.push({ ...head, used: !r.plan || over || !Number.isFinite(r.plan.used) ? null : r.plan.used, resets: r.plan && !over ? r.plan.reset || null : null, began: r.plan && !over && r.plan.reset ? r.plan.reset - r.plan.length : null, read: r.plan ? r.plan.at || null : null, five: r.five && !(r.five.resets && r.five.resets <= now) ? r.five : null, size, ...(r.why ? { out: true } : {}), lasts: !w || w.known !== true || left === null || over ? null : w.lasts === null || w.used <= w.lasts ? 'anew' : now + (left / w.used) * ROOM.DAY });
    }
    return out;
  }
  Object.assign(roomFor, { weekFor, weekOf, paysByUse, paidNow, byUse, eachOf });
  /** an account in words for another reader (src/server/team-spent.js); while the engine is not up its id alone */
  roomFor.accountWord = (id) => { const E = seams(); return E ? wordOf(E, id) : { id }; };
  return roomFor;
}

module.exports = { create, weeksIn, LEDGER_MS };
