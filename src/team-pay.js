'use strict';
// WHO OF A TEAM MAY SPEND BY USE, HOW MUCH, AND TILL WHEN. PURE (CJS): over a team's record and the dollars handed in, no clock and no store of its own.
//   The owner's words of 2026-12-31: whoever leads may have that right, and only they give it, by a press of their own; the amount and the end can each be «no limit» and «never ends»; used up, the turn that runs is stopped at once and goes on when they give more; a turn that they typed is not stopped.
//   IN THE RECORD (src/team-record.js, the group's `led`): `pays`: [{ to, most, till, from, at, why, off?, held?, cut? }]. `to`: 'team', all of it, and whoever leads says who uses it; or one conversation by its key, which alone spends it. `most`: dollars, or 'none', no limit. `till`: an instant, or 'never'. `from`: since when it is
//     counted; another amount goes on counting from there. `off`: when the person took it back; such a row stays, for what was spent under it is not the team's; `held`: whom it still holds: they start nothing on such an account by themselves until it is given anew, whoever left with a right of its own and came back among them. `shut`: such a row holds that one also where the team's stands, until the person says one of the three of it: `left`, it went out of the team with an amount of its own, which a walk out and in would lift else; `none`, the person lets it spend nothing where the team had no right to leave it out of. `free`: since when it holds no more. `accts`: the accounts that were billed for it, for one that is removed later took real money all the same. `cut`: whose turn was stopped as it was over, and who goes on once it may; `cutAs`: { that one: for what, as `heldBy` says it }. `except`, of the team's: [{ key, at, till? }], whom the person lets spend nothing of it, and since when; let in again, it keeps the time it had (`till`), for what was spent outside of the team's stays outside («to» and «except», as src/grant-model.js has them: an exception takes from its own row alone, and a list that cannot be read voids the row). A team without any has no such field, and reads as before.
//   OF ONE CONVERSATION THE LAST WORD OF THE PERSON HOLDS, and there are three (主开发 r20063): an amount of its own, the team's (nothing of its own), or none at all (`except`).
//   ONE ROW HOLDS: a conversation's own, also once that is used up; else the team's. The two are never added, and each dollar is counted to one of them (`rowFor`).
//   WHAT CANNOT BE READ COUNTS FOR LESS: an amount that is none is 0, an end that is none is over. What nobody can count (`spent` null) begins nothing where there is an amount: this is real money.
//   BEFORE THERE WAS SUCH A RIGHT the person could say for a program «also the accounts billed by use» (`limits.agents[x].accounts`): that reads as the whole team, without limit or end (`old`), until it is given here or taken back.
const TR_BILLED = 'billed', TEAM = 'team', NONE = 'none', NEVER = 'never', MOST_MAX = 1e6, WHY_MAX = 200, ROWS_MAX = 200, ACCTS_MAX = 40;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), keyOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200, words = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, WHY_MAX);
const amountOk = (v) => v === NONE || (typeof v === 'number' && Number.isFinite(v) && v >= 0.01 && v <= MOST_MAX), cents = (v) => Math.round(v * 100) / 100, no = (code, why) => ({ ok: false, code, why });

/** a row as it holds, or null: it names nobody */
function row(r) {
  if (!isObj(r) || !keyOk(r.to)) return null; const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const ex = r.to === TEAM ? exceptOf(r.except) : []; return { to: r.to, most: ex && amountOk(r.most) ? r.most : 0, till: r.till === NEVER ? NEVER : n(r.till), from: n(r.from), at: n(r.at), why: words(r.why), ...(r.off ? { off: r.off === true ? true : n(r.off) || true, held: Array.isArray(r.held) ? r.held.filter(keyOk) : [], ...(r.shut ? { shut: r.shut === 'none' ? 'none' : 'left', ...(typeof r.free === 'number' && r.free > 0 ? { free: r.free } : {}) } : {}) } : {}), ...(Array.isArray(r.accts) && r.accts.length ? { accts: r.accts.filter(keyOk).slice(-ACCTS_MAX) } : {}), ...(Array.isArray(r.cut) && r.cut.length ? { cut: r.cut.filter(keyOk), ...(isObj(r.cutAs) ? { cutAs: r.cutAs } : {}) } : {}), ...(ex && ex.length ? { except: ex } : {}) };
}
const rows = (list) => (Array.isArray(list) ? list.map(row).filter(Boolean) : []);
/** whom the team's leaves out → the list as it stands; null: one that cannot be read, and then the row lets nobody spend, for who was left out is not known */
const exceptOf = (v) => (v === undefined ? [] : Array.isArray(v) && v.every((x) => isObj(x) && keyOk(x.key)) ? v.map((x) => ({ key: x.key, at: Number(x.at) || 0, ...(ended(x) ? { till: x.till } : {}) })) : null);
const ended = (x) => typeof x.till === 'number' && x.till > 0, outs = (r) => (r.except || []).filter((x) => !ended(x));   // (an end that is none is no end: that one stays out)
const isOut = (r, key, is) => outs(r).some((x) => is(x.key, key));
/** one more, or one that ended. Over the most of them the oldest that ended go, never one that stands */
const capped = (list, over1 = ended) => { let many = list.length - ROWS_MAX; return many > 0 ? list.filter((x, i) => !(many > 0 && isObj(x) && over1(x, i) && many--)) : list; };
/** …and of the rights: none that stands, and of what ended never the last one of somebody, for that one may hold them still */
const few = (list) => capped(list, (x, i) => !!x.off && !shuts(x) && list.slice(i + 1).some((y) => isObj(y) && y.to === x.to));
const shuts = (r) => !!r.off && !!r.shut && !(r.free > 0), shutOf = (list, key, is) => (list || []).filter((r) => shuts(r) && is(r.to, key)).pop() || null;
const stands = (r) => !r.off, over = (raw) => (isObj(raw) ? raw : {}), listOf = (raw) => (Array.isArray(over(raw).pays) ? raw.pays : []);
/** the programs of which it was said before there was such a right → [their names] */
const oldOf = (limits) => Object.entries((limits && limits.agents) || {}).filter(([, r]) => r && r.accounts === TR_BILLED).map(([a]) => a);

/** BY WHICH ROW ONE MAY SPEND BY USE → the row | null: nobody gave it. Whoever the team's leaves out has it none the less for its row, and one that is `shut` the row that ended: `heldBy` says what they may. `team`: src/team-record.js read · `agent`: its program, for what was said before · `is(a, b)`: are these one conversation */
function coverOf(team, key, { agent = null, is = (a, b) => a === b } = {}) {
  const open = (team.pays || []).filter(stands), own = open.find((r) => r.to !== TEAM && is(r.to, key)), all = own || shutOf(team.pays, key, is) || open.find((r) => r.to === TEAM); if (all) return all;
  return agent && oldOf(team.limits).includes(agent) ? { to: TEAM, most: NONE, till: NEVER, from: 0, at: 0, why: '', old: true } : null;
}
/** HOW IT STANDS → 'open' | 'used' | 'over', its end has come | 'unknown', nobody can say what was spent · `spent`: dollars, null: not counted yet */
const standsAt = (r, spent, now) => (!stands(r) || (r.till !== NEVER && now >= r.till) ? 'over' : r.most === NONE ? 'open' : spent === null || spent === undefined ? 'unknown' : spent >= r.most ? 'used' : 'open');
/**
 * MAY A TURN BEGIN ON AN ACCOUNT BILLED BY USE that the person did not type → null: nothing of this holds it | { row, is }. `spentOf(row)`: dollars so far | null.
 *   Whoever no row names goes as it always did (an opening is asked before: `opens`): the person put it there, or a pool went over to a paid account as that pool is set. But whom a right held that was taken back stays held by it (`held`).
 */
function heldBy(team, key, { agent = null, spentOf = () => null, now = 0, is = (a, b) => a === b } = {}) {
  const r = coverOf(team, key, { agent, is }); if (r) { if (isOut(r, key, is) || (r.off && r.shut === 'none')) return { row: r, is: 'none' }; const how = standsAt(r, spentOf(r), now); return how === 'open' ? null : { row: r, is: how }; }
  const last = (team.pays || []).filter((x) => x.to === TEAM).pop(); if (last && isOut(last, key, is)) return { row: last, is: 'none' };   // (the team's was taken back, and whom it left out is still one that the person lets spend nothing)
  const gone = (team.pays || []).filter((x) => x.off && !(x.free > 0 && x.from === x.off) && x.held.some((k) => is(k, key))).pop(); return gone ? { row: gone, is: 'over' } : null;
}
/** …and the right by which whoever opens one puts it on such an account: the team's alone, for one that is opened has none of its own → null, nobody gave it | { is: as `standsAt`, most, old? } */
function opens(team, { agent = null, spentOf = () => null, now = 0 } = {}) { const r = coverOf({ ...team, pays: (team.pays || []).filter((x) => x.to === TEAM) }, '', { agent }); return r ? { is: standsAt(r, spentOf(r), now), most: r.most, ...(r.old ? { old: true } : {}) } : null; }

/** TO WHICH ROW A REQUEST IS COUNTED: the conversation's own where that stood at the time, else the team's that did → the row | null */
function rowFor(pays, key, ts, is = (a, b) => a === b) { const then = (r) => ts >= r.from && (stands(r) || r.off === true || ts < r.off); return pays.find((r) => r.to !== TEAM && is(r.to, key) && then(r)) || (pays.some((r) => r.shut && typeof r.off === 'number' && is(r.to, key) && ts >= r.off && !(r.free > 0 && ts >= r.free)) ? null : pays.find((r) => r.to === TEAM && then(r) && !(r.except || []).some((x) => is(x.key, key) && ts >= x.at && !(ended(x) && ts >= x.till)))) || null; }
const idOf = (r) => `${r.to} ${r.from}`;
/** how soon it is counted again while somebody spends: what is left does not last a minute → every five seconds. `perMinute`: dollars, of the last while */
const AGAIN_MS = 20e3, CLOSE_MS = 5e3;
const again = (r, spent, perMinute) => (r.most !== NONE && spent !== null && r.most - spent <= perMinute ? CLOSE_MS : AGAIN_MS);

// ── the record, changed ──
/** THE PERSON GIVES IT, or another amount or end → { ok, row } | a refusal. Both are said: neither is taken for granted */
function plan(team, here, { to, most, till, why = '', now = 0 } = {}, is = (a, b) => a === b) {
  const key = to === TEAM ? TEAM : here.find((k) => is(k, to)) || null; if (!key) return no('no_member', 'that conversation is not in this team');
  if (most === undefined || most === null || most === '') return no('amount_missing', 'say how much at most, or no limit'); if (!amountOk(most)) return no('bad_amount', `an amount is dollars, a cent at least and at most ${MOST_MAX}, or none for no limit`);
  if (till === undefined || till === null || till === '') return no('end_missing', 'say till when, or never'); if (till !== NEVER && !(typeof till === 'number' && till > now)) return no('bad_end', 'an end is a moment to come, or never');
  const had = (team.pays || []).find((r) => stands(r) && (r.to === TEAM ? key === TEAM : key !== TEAM && is(r.to, key))), before = key === TEAM ? had || (team.pays || []).filter((r) => r.to === TEAM).pop() : null, next = { to: key, most: most === NONE ? NONE : cents(most), till, from: had ? had.from : now, at: now, why: words(why), ...(had && had.accts ? { accts: had.accts } : {}), ...(had && had.cut ? { cut: had.cut, ...(had.cutAs ? { cutAs: had.cutAs } : {}) } : {}), ...((l) => (l.length ? { except: l } : {}))(had ? had.except || [] : before ? outs(before) : []) };   // (whom it leaves out stays left out, also where it was taken back and is given anew: only the person lets that one spend again)
  return had && had.most === next.most && had.till === next.till ? no('set_already', 'it is so already') : { ok: true, row: next, had: had || null };
}
/** …laid in. What was said before there was such a right is over with the team's row: that one stands in its place */
function given(raw, r, is = (a, b) => a === b) {
  const list = r.to === TEAM ? listOf(raw) : freed(letIn(listOf(raw), r.to, is, r.at), r.to, is, r.at), i = list.findIndex((x) => isObj(x) && !x.off && x.to === r.to), next = i < 0 ? [...list, r] : list.map((x, j) => (j === i ? r : x)); return { ...(r.to === TEAM ? noOld(raw) : over(raw)), pays: few(next) };
}
/** what ended holds one no more: the person said of it what it may */
const freed = (list, key, is, now) => list.map((x) => (isObj(x) && shuts(x) && is(x.to, key) ? { ...x, free: now } : x));
/** one is left out of the team's no more: from now on, and not for the time it was */
const letIn = (list, key, is, now) => { const its = (e) => isObj(e) && !ended(e) && is(e.key, key); return list.map((x) => (isObj(x) && Array.isArray(x.except) && x.except.some(its) ? { ...x, except: x.except.map((e) => (its(e) ? { ...e, till: now } : e)) } : x)); };
/** THE PERSON LETS ONE SPEND NO MORE: its own is taken back, and the team's leaves it out → the record, or the same one where there was nothing to keep it from */
function leftOut(raw, key, { now = 0 } = {}, is = (a, b) => a === b) {
  const own = taken(raw, key, { held: [key], now }, is), old = !listOf(own).some((x) => isObj(x) && !x.off && x.to === TEAM) && oldOf(over(own).limits).length > 0, base = old ? given(own, { to: TEAM, most: NONE, till: NEVER, from: now, at: now, why: '' }, is) : own;   // (what was said before there was such a right has no row to leave one out of: it gets one, as wide as it was)
  const list = listOf(base), hit = list.some((x) => isObj(x) && !x.off && x.to === TEAM && !isOut({ except: exceptOf(x.except) || [] }, key, is)); if (!hit && !list.some((x) => isObj(x) && !x.off && x.to === TEAM)) return shutNone(own, key, now, is);   // (the team has no right to leave one out of: it is written down of that one itself, and holds also as the team is given one later)
  return hit ? { ...base, pays: freed(list, key, is, now).map((x) => (isObj(x) && !x.off && x.to === TEAM ? { ...x, except: capped([...(Array.isArray(x.except) ? x.except : []), { key, at: now }]) } : x)) } : own;
}
function shutNone(raw, key, now, is) {
  const list = listOf(raw), its = (x) => isObj(x) && !!x.off && x.to !== TEAM && is(x.to, key) && !(x.free > 0), at = list.reduce((n, x, i) => (its(x) && (x.shut || x.off === now) ? i : n), -1); if (at >= 0) return list[at].shut === 'none' ? raw : { ...raw, pays: list.map((x, i) => (i === at ? { ...x, shut: 'none' } : x)) };
  return { ...over(raw), pays: few([...list, { to: key, most: NONE, till: NEVER, from: now, at: now, why: '', off: now, held: [key], shut: 'none' }]) };
}
/** …AND LETS IT USE THE TEAM'S AGAIN: nothing of its own, and it is left out no more */
function asTeam(raw, key, { now = 0 } = {}, is = (a, b) => a === b) { const own = taken(raw, key, { held: [key], now }, is), list = listOf(own), next = freed(letIn(list, key, is, now), key, is, now); return next.some((x, i) => x !== list[i]) ? { ...own, pays: next } : own; }
function noOld(raw) { const agents = (over(raw).limits || {}).agents; if (!oldOf(over(raw).limits).length) return over(raw); return { ...raw, limits: { ...raw.limits, agents: Object.fromEntries(Object.entries(agents).map(([a, r]) => [a, r && r.accounts === TR_BILLED ? { ...r, accounts: 'subscription' } : r])) } }; }   // (the old word without its paid part: whoever leads names any subscription, as before)
/** THE PERSON TAKES IT BACK, at once. `held`: whom it goes on holding → the record, or the same one where there was nothing */
function taken(raw, to, { held = [], now = 0 } = {}, is = (a, b) => a === b) {
  const list = listOf(raw), mine = (x) => isObj(x) && !x.off && (to === TEAM ? x.to === TEAM : x.to !== TEAM && is(x.to, to)), old = to === TEAM && oldOf(over(raw).limits).length > 0, hit = list.some(mine); if (!hit && !old) return raw;
  const gone = hit ? list.map((x) => (mine(x) ? { ...x, off: now, held } : x)) : [...list, { to: TEAM, most: NONE, till: NEVER, from: now, at: 0, why: '', off: now, held }]; return { ...(to === TEAM ? noOld(raw) : raw), pays: few(gone) };
}
/** AT EVERY WRITE OF THE GROUPS: whoever is here no more has no right of its own, and coming back brings none: what ended goes on holding it, or an amount that is used up would be gone with a walk out and in, which whoever leads can do, and it would spend the team's (`shut`; `off` true: src/server/team-pay.js writes down when) */
function kept(raw, here, is = (a, b) => a === b) { const list = listOf(raw), out = (x) => isObj(x) && !x.off && x.to !== TEAM && keyOk(x.to) && !here.some((k) => is(k, x.to)); return list.some(out) ? { ...raw, pays: list.map((x) => (out(x) ? { ...x, off: true, held: [x.to], shut: 'left' } : x)) } : raw; }

const sameRow = (x, r) => isObj(x) && x.to === r.to && (Number(x.from) || 0) === r.from && !!x.off === !!r.off;
/** whose turn was stopped under it, and for what */
function cutAt(raw, r, key, as = '') { const list = listOf(raw); return list.some((x) => sameRow(x, r)) ? { ...raw, pays: list.map((x) => (sameRow(x, r) && !(Array.isArray(x.cut) && x.cut.includes(key)) ? { ...x, cut: [...(Array.isArray(x.cut) ? x.cut : []), key], ...(as ? { cutAs: { ...(isObj(x.cutAs) ? x.cutAs : {}), [key]: as } } : {}) } : x)) } : raw; }
/** an account was billed for it */
function onAcct(raw, r, acct) { const list = listOf(raw), has = (x) => Array.isArray(x.accts) && x.accts.includes(acct); return list.some((x) => sameRow(x, r) && !has(x)) ? { ...raw, pays: list.map((x) => (sameRow(x, r) && !has(x) ? { ...x, accts: [...(Array.isArray(x.accts) ? x.accts : []), acct].slice(-ACCTS_MAX) } : x)) } : raw; }
/** …and who goes on */
function cutOff(raw, keys, is = (a, b) => a === b) { const list = listOf(raw), out = (k) => keys.some((x) => is(x, k)); return list.some((x) => isObj(x) && Array.isArray(x.cut) && x.cut.some(out)) ? { ...raw, pays: list.map((x) => { if (!isObj(x) || !Array.isArray(x.cut) || !x.cut.some(out)) return x; const { cut, cutAs, ...rest } = x, left = cut.filter((k) => !out(k)), as = Object.fromEntries(Object.entries(isObj(cutAs) ? cutAs : {}).filter(([k]) => !out(k))); return left.length ? { ...rest, cut: left, ...(Object.keys(as).length ? { cutAs: as } : {}) } : rest; }) } : raw; }
/** an id changed: where a row names it inside of something (src/team-record.js renamed has the plain places) */
const renamedIn = (r, from, to) => (!isObj(r) ? r : { ...r, ...(Array.isArray(r.except) ? { except: r.except.map((x) => (isObj(x) && x.key === from ? { ...x, key: to } : x)) } : {}), ...(isObj(r.cutAs) && from in r.cutAs ? { cutAs: Object.fromEntries(Object.entries(r.cutAs).map(([k, v]) => [k === from ? to : k, v])) } : {}) });
/** the end of one whose conversation left, written down */
const stamped = (raw, now) => (listOf(raw).some((x) => isObj(x) && x.off === true) ? { ...raw, pays: raw.pays.map((x) => (isObj(x) && x.off === true ? { ...x, off: now } : x)) } : raw);

const dollars = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** one row in words, for an agent and for the book */
const said = (r, when = (ms) => new Date(ms).toISOString()) => `${r.most === NONE ? 'no limit' : `at most ${dollars(r.most)}`}, ${r.till === NEVER ? 'no end' : `until ${when(r.till)}`}`;
module.exports = { shutOf, outs, noOld, isOut, leftOut, asTeam, renamedIn, TEAM, NONE, NEVER, MOST_MAX, WHY_MAX, AGAIN_MS, CLOSE_MS, rows, stands, oldOf, coverOf, standsAt, heldBy, opens, rowFor, idOf, again, plan, given, taken, kept, onAcct, cutAt, cutOff, stamped, said, dollars };
