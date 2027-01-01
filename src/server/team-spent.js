'use strict';
/**
 * WHAT A TEAM SPENT (piece 5 of the owner's word of 2026-12-31 on spending; the design of it, section 1) — ORCH: `vibespace-team spent [<member>] [--since …] [--by …] [--turns]`. The sums are the turn log's over the usage ledger
 * (src/server/turn-log.js `spent`): each request once, under whoever began the first of the turns it goes back to. Nobody is asked for it, and nothing is kept.
 *   · WHO SEES WHAT (主开发 r19801): whoever leads the team all of it; another member itself, and whom it opened. The name of an account is the lead's to read, as in `room`; another one reads that it is one.
 *   · ONLY WHAT WAS DONE IN THE TEAM COUNTS: from when a member came into it, and where that is not known from when the team was made. What it did before it was cleared is its own still, under the id it goes on with.
 *   · WHO BEGAN A TURN is told by its kind; a member by its name, a conversation outside the team as one of those. Who wrote into a turn that ran stands under that turn (`--turns`) and pays nothing for it.
 *   · WHAT IS NOT KNOWN IS SAID: turns from before the log, turns nobody saw begin, a model without a price, a member that had turns and no tokens.
 *   · WHOEVER LEFT IT (archived, taken out) COUNTS UP TO THEN, and is told as one that is in it no more: a lead archives whoever is done, and the sum was smaller by all of that one's part without a word. Where nobody can say when it left, it is named and not counted.
 * LABELS, `under` and `pay` have no column yet: src/turn-lines.js CUTS has them, and they are empty until the team by labels stands.
 */
const { sameConversation, leftMarks, leftNamesOf } = require('../task-membership.js');

const HOUR = 3600e3, DAY = 24 * HOUR, USUAL = 7 * DAY, LONGEST = 92 * DAY, WAIT_MS = 25e3;
/** what the sums may be cut by, in a word of the command; `starter` is told in every answer */
const BY = Object.freeze(['member', 'task', 'account', 'model', 'day', 'starter']);
const ROWS_MAX = 40, TURNS_USUAL = 30, TURNS_MAX = 200;
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });

/** `--since` → { ok, at } | a refusal: a stretch back from now, or a day, or a moment, on the owner's clock */
function sinceOf(word, { now, zoneMin = 0, belt = (t) => t }) {
  const t = String(word == null ? '' : word).trim(); if (!t) return { ok: true, at: now - USUAL };
  const back = /^(\d{1,4}(?:\.\d+)?)\s*(h|d|w)$/i.exec(t), day = /^\d{4}-\d{2}-\d{2}$/.test(t) ? Date.parse(`${t}T00:00:00Z`) - zoneMin * 60e3 : NaN;
  let at = back ? now - Number(back[1]) * { h: HOUR, d: DAY, w: 7 * DAY }[back[2].toLowerCase()] : day;
  if (Number.isNaN(at) && /^\d{4}-\d{2}-\d{2}T/.test(t)) at = /(?:Z|[+-]\d{2}:?\d{2})$/.test(t) ? Date.parse(t) : Date.parse(`${t}Z`) - zoneMin * 60e3;
  if (Number.isNaN(at)) return no('bad_since', `--since ${belt(t, 60)}: say a stretch (24h, 7d, 2w), a day (2027-01-05) or a moment (2027-01-05T09:00): nothing was counted`);
  if (at >= now) return no('bad_since', `--since ${belt(t, 60)}: that is not past yet: nothing was counted`);
  return at < now - LONGEST ? no('bad_since', `--since ${belt(t, 60)}: at most ${LONGEST / DAY} days back: nothing was counted`) : { ok: true, at };
}

/**
 * @param {object} o
 * @param {(caller: object, T?: string) => object} o.where      which team, who asks (src/server/team-acts.js)
 * @param {(w: object, word: string) => object} o.memberOf      whom a word means
 * @param {(key: string) => string} o.nameOf                     a member as another one reads it
 * @param {() => object|null} o.logOf                            the turn log (src/server/turn-log.js installed)
 * @param {(id: string) => object} o.accountWord                 an account in words, as `room` says it (src/server/spend-room-read.js)
 * @param {(ms: number) => string} o.when                        a time on the owner's clock
 */
function create({ where, memberOf, nameOf, conversationOf, logOf, accountWord = (id) => ({ id }), belt, when, zoneMin = () => 0, now = () => Date.now(), waitMs = WAIT_MS, log = () => { } }) {
  let line = Promise.resolve(); const asked = new Map();   // one sum at a time: each walks the ledger · the same question again while it is out: the same answer
  const inLine = (id, run) => { if (asked.has(id)) return asked.get(id); const p = line.then(run); line = p.catch(() => { }); asked.set(id, p); p.then(() => asked.delete(id), () => asked.delete(id)); return p; };

  /** the members of the team, each with every id that it had in it, and from when on it counts → { keyOf(cid), came(key) } · `left`: who was of it and is no more → key → when it left, 0 = nobody can say */
  function peopleOf(w) {
    const goes = new Map(w.team.members.filter((m) => m.goneOn).map((m) => [conversationOf(m.key), m.goneOn])), end = (key) => { let k = key; for (let i = 0; i < 20 && goes.has(conversationOf(k)); i++) k = goes.get(conversationOf(k)); return k; }, here = (k) => w.here.find((x) => sameConversation(x, k)) || null;
    const marks = leftMarks(w.raw.left), left = new Map(), out = (key) => { const k = [...left.keys()].find((x) => sameConversation(x, key)) || key; if (!left.has(k)) { const m = marks.find((x) => leftNamesOf(x).some((y) => sameConversation(y, k))); left.set(k, m ? Number(m.at) || 0 : 0); } return k; }, last = (key) => { const k = end(key); return here(k) || out(k); };
    for (const m of marks) if (!m.k.startsWith('webui:')) last(m.k);
    const of = new Map([...w.here, ...left.keys()].map((k) => [conversationOf(k), k])), came = new Map(), opener = new Map(), made = Number(w.raw.createdAt) || 0;
    for (const m of w.team.members) { const k = last(m.key); of.set(conversationOf(k), k); of.set(conversationOf(m.key), k); if (m.at) came.set(k, Math.min(came.get(k) || Infinity, m.at)); if (m.by && !opener.has(k)) opener.set(k, m.by); }
    return { keyOf: (cid) => of.get(String(cid)) || null, left, came: (k) => came.get(k) || made, sure: (k) => came.has(k), openedBy: (k, me) => { const by = opener.get(k); return !!by && sameConversation(last(by) || by, me); } };
  }

  async function spent({ member = null, since = null, by = null, turns = false, limit = null } = {}, caller) {
    const w0 = where(caller); if (!w0.ok) return w0; const t0 = now(), s = sinceOf(since, { now: t0, zoneMin: zoneMin(), belt }); if (!s.ok) return s;
    const cuts = [...new Set(String(by || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean))], odd = cuts.find((c) => !BY.includes(c)); if (odd) return no('bad_args', `--by ${belt(odd, 40)}: one of ${BY.join(', ')}, or several with a comma between them: nothing was counted`);
    const n = limit === null ? TURNS_USUAL : Number(limit); if (!Number.isInteger(n) || n < 1 || n > TURNS_MAX) return no('bad_args', `--limit is a whole number from 1 to ${TURNS_MAX}: nothing was counted`);
    if (limit !== null && !turns) return no('bad_args', '--limit is of the turns: say --turns with it. Nothing was counted');
    const seesIn = (w, P) => (k) => w.me === w.team.lead || k === w.me || P.openedBy(k, w.me), P0 = peopleOf(w0), sees0 = seesIn(w0, P0), one = member ? memberOf(w0, member) : null; if (one && !one.ok) return one;
    if (one && !sees0(one.key)) return no('no_right', `what ${nameOf(one.key)} spent is for whoever leads the team, and for whoever opened that member: nothing was counted`);
    if (turns && !one) return no('member_missing', 'say whose turns: vibespace-team spent <member> --turns. Nothing was counted');
    const L = logOf(); if (!L) return no('not_ready', 'the usage ledger is not up yet: nothing was counted, ask again in a moment');
    const were = one ? [] : [...P0.left].filter(([k, till]) => sees0(k) && (!till || till > s.at)), unsure = were.filter(([, till]) => !till).map(([k]) => k), chosen = new Set((one ? [one.key] : [...w0.here, ...were.filter(([, till]) => till).map(([k]) => k)]).filter(sees0)), from = new Map([...chosen].map((k) => [k, Math.max(s.at, P0.came(k))])), seen = new Set(); let book = null;
    const only = (row, p, B) => { book = B; const at = Number(row.ts) || 0, k = P0.keyOf(B.memberOf(row.sid, p.turn ? p.turn.at : at)) || P0.keyOf(row.sid); if (!k || !chosen.has(k) || at < from.get(k) || at > (P0.left.get(k) || Infinity)) return false; seen.add(k); return true; };
    const all = [...new Set(['member', 'starter', ...cuts, ...(turns ? ['turn'] : [])])], id = JSON.stringify([w0.T, w0.me, [...chosen], since, all]); let bell = null, r = null;
    try {
      r = await Promise.race([inLine(id, async () => { const got = await L.spent({ since: Math.min(...from.values()), until: t0, by: all, only, zoneMin: zoneMin() }); return { ...got, quiet: book ? [...chosen].filter((k) => !seen.has(k) && [...book.bySid].some(([sid, l]) => P0.keyOf(sid) === k && l.some((x) => x.at >= from.get(k) && x.at <= t0))) : [] }; }), new Promise((_, late) => { bell = setTimeout(() => late(Object.assign(new Error('late'), { code: 'ETIMEDOUT' })), waitMs); if (bell.unref) bell.unref(); })]);
    } catch (e) { const code = (e && (e.code || e.name)) || 'an error'; log(`${w0.T}: what it spent could not be counted (${code})`); return no('not_ready', code === 'ETIMEDOUT' ? 'the usage ledger is still being read: ask again in a moment' : 'the usage ledger or the turn log could not be read now, so nothing is told: ask again in a moment'); } finally { clearTimeout(bell); }
    const w = where(caller, w0.T); if (!w.ok) return w; const P = peopleOf(w), sees = seesIn(w, P), leads = w.me === w.team.lead; if ([...chosen].some((k) => !(w.here.includes(k) || (P0.left.has(k) && P.left.get(k) === P0.left.get(k))) || !sees(k))) return no('team_changed', 'the team changed while this was counted: ask again');   // (behind the wait: whom it may read of is asked anew)
    const round = (x) => Math.round(x * 1e4) / 1e4, sum = (b) => ({ usd: round(b.usd), tokens: b.tokens, requests: b.requests, ...(b.unpriced.requests ? { unpriced: { requests: b.unpriced.requests, tokens: b.unpriced.tokens } } : {}) }), iso = (ms) => (Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null), time = (ms) => (iso(ms) ? { at: iso(ms), said: when(ms) } : null);
    const mine = (k) => (k === w.me ? { you: true } : P.left.has(k) ? { left: true } : {}), who = (b) => {   // whoever began a turn, or wrote into one
      if (b.kind === 'person') return { who: 'user' }; const its = b.id ? P.keyOf(b.id) : null;
      if (b.kind === 'member' || (b.kind === 'outside' && its)) return !its || (P.left.has(its) && !sees(its)) ? { who: 'gone' } : sees(its) || leads ? { who: 'member', name: nameOf(its), ...mine(its) } : { who: 'other' };
      return { who: b.kind, ...(['job', 'timer', 'key'].includes(b.kind) && b.name ? { name: belt(b.name, 80) } : {}), ...(b.why ? { why: b.why } : {}) };
    };
    const task = (x) => (!x || !x.key ? { none: true } : x.key === 'several' ? { several: true } : { id: String(x.key), ...(x.name ? { name: belt(x.name, 120) } : {}) });
    const rowsOf = { member: () => r.by.member.map((b) => { const k = P.keyOf(b.key); return { key: k, name: nameOf(k), ...mine(k), turns: b.turns, ...sum(b) }; }), task: () => r.by.task.map((b) => ({ ...task(b), turns: b.turns, ...sum(b) })), model: () => r.by.model.map((b) => ({ model: b.key ? belt(b.key, 80) : null, turns: b.turns, ...sum(b) })), day: () => r.by.day.map((b) => ({ day: b.key, turns: b.turns, ...sum(b) })),
      account: () => r.by.account.map((b) => ({ ...(b.key ? (leads ? wordSaid(accountWord(b.key)) : { hidden: true }) : { none: true }), turns: b.turns, ...sum(b) })), starter: () => started };
    const wordSaid = (x) => ({ id: x.id, ...(x.name ? { name: belt(x.name, 80) } : x.unknown ? { unknown: true } : { program: x.program, ...(x.plan ? { plan: belt(x.plan, 40) } : {}), ...(x.on ? { on: belt(x.on, 80) } : {}), ...(x.own ? { own: true } : {}) }) });
    // …the starters in one row each as they are told: two outside the team are one row, and so are the others that the asker may not read of
    const heap = new Map(); for (const b of r.by.starter) { const x = who({ kind: b.kind, id: b.id, name: b.name, why: b.why }), k = JSON.stringify(x), had = heap.get(k); if (!had) heap.set(k, { ...x, turns: b.turns, usd: b.usd, tokens: b.tokens, requests: b.requests, unpriced: { ...b.unpriced } }); else { for (const f of ['turns', 'usd', 'tokens', 'requests']) had[f] += b[f]; had.unpriced.requests += b.unpriced.requests; had.unpriced.tokens += b.unpriced.tokens; } }
    const started = [...heap.values()].sort((a, b) => b.usd - a.usd || b.tokens - a.tokens).map(({ who: x, name, you, left, why, turns: t, ...b }) => ({ who: x, ...(name ? { name } : {}), ...(you ? { you } : {}), ...(left ? { left } : {}), ...(why ? { why } : {}), turns: t, ...sum(b) })), cut = (l) => ({ rows: l.slice(0, ROWS_MAX), ...(l.length > ROWS_MAX ? { more: l.length - ROWS_MAX } : {}) });
    const its = turns ? r.by.turn.filter((x) => x.key).reverse() : [];
    return { ok: true, since: time(s.at), until: iso(t0), booked: r.bookedUpTo ? time(r.bookedUpTo) : null, ...(one ? { member: { key: one.key, name: nameOf(one.key), ...mine(one.key) } } : {}), all: leads && !one, count: chosen.size,
      // (from when on, where that is later than what was asked for; `made`: when it came in is not known, so it is from when the team was made)
      later: [...chosen].filter((k) => from.get(k) > s.at).map((k) => ({ name: nameOf(k), ...mine(k), from: time(from.get(k)), ...(P0.sure(k) ? {} : { made: true }) })), total: { turns: r.total.turns, ...sum(r.total) }, afterLimit: sum(r.afterLimit), notKnown: Object.fromEntries(Object.entries(r.notKnown).filter(([, b]) => b.requests).map(([k, b]) => [k, sum(b)])),
      members: rowsOf.member(), started, by: Object.fromEntries(cuts.filter((c) => !['member', 'starter'].includes(c)).map((c) => [c, cut(rowsOf[c]())])), ...(cuts.includes('starter') ? { starters: true } : {}), ...(r.quiet.length ? { quiet: r.quiet.map(nameOf) } : {}), ...(unsure.length ? { leftAt: unsure.map(nameOf) } : {}),
      ...(turns ? { turns: its.slice(0, n).map((x) => ({ at: time(x.at), ...(x.till ? { till: time(x.till) } : {}), end: x.end || null, began: who({ ...x.by, why: null }), ...(['helper', 'continue', 'goal'].includes(x.by.kind) ? { first: who(x.first) } : {}), ...(x.task && x.task.id ? { task: task({ key: x.task.id, name: x.task.name }) } : {}), ...sum(x), ...(x.joined ? { joined: x.joined.map((j) => ({ ...who(j.by), at: time(j.at) })) } : {}) })), ...(its.length > n ? { moreTurns: its.length - n } : {}) } : {}) };
  }
  return { spent };
}

module.exports = { create, sinceOf, BY, LONGEST, TURNS_MAX };
