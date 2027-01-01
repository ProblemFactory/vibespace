'use strict';
/**
 * WHO USED WHAT OF A TEAM, FOR ITS PAGE (`GET /api/teams/:id/spent`; the cuts are PURE src/team-used.js) — ORCH. The sums are the turn log's over the usage ledger, as `vibespace-team spent` has them (src/server/team-spent.js): each request once, under the turn it goes back to, whoever's it was in this team at that time.
 * ONE WALK OF THE LEDGER FOR ALL THE LAYERS of a stretch of days: what it gave is kept for a minute, for a page goes up and down in it. Nobody is asked for anything.
 * The size of an account's week is what VibeSpace learned of it; where it learned none, no per cent is said, and of a stretch longer than a week none either.
 */
const USED = require('../team-used.js'), LAB = require('../team-labels.js'), PEOPLE = require('../team-people.js'), TEAMS = require('../usage-teams.js');
const { teamsNow } = require('./usage-teams.js'), { daysOf } = require('../zone-days.js'), { sameConversation } = require('../task-membership.js');

const KEEP_MS = 60e3, WAIT_MS = 25e3, SPANS = Object.freeze([1, 7, 30]), ROWS_MAX = 60;
const no = (code, why) => ({ ok: false, code, why });

/**
 * @param {() => object|null} o.tasks   the Task Group store · `logOf`: the turn log · `zone()`: of the person's clock
 * @param {(id: string) => boolean} o.byUse      is that account paid by use (src/server/spend-room-read.js)
 * @param {(id: string) => Promise<number|null>} o.weekOf   what its week holds, in list dollars; null: not learned
 * @param {(id: string) => object} o.accountWord   it in words · `nameOf(key)`: a conversation by its name
 */
function create({ tasks, logOf = () => null, byUse = () => false, weekOf = async () => null, accountWord = (id) => ({ id }), nameOf = () => null, belt = (t, n) => String(t).slice(0, n), zone = () => 'UTC', now = () => Date.now(), waitMs = WAIT_MS, onKnown = () => { }, log = () => { } }) {
  const kept = new Map(); let line = Promise.resolve();   // «team days» → { at, cells: a promise } · one walk at a time
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  function cellsOf(tk, T, days) {
    const id = `${T} ${days}`, t = now(), had = kept.get(id); if (had && t - had.at < KEEP_MS) return had.cells; for (const [k, x] of kept) if (t - x.at >= KEEP_MS) kept.delete(k);
    const one = { at: t, cells: line.then(() => walk(tk, T, days)) }; line = one.cells.catch(() => { }); one.cells.catch(() => { if (kept.get(id) === one) kept.delete(id); }); kept.set(id, one); return one.cells;
  }
  /** days as the page counts them: today, and so many days before it, from their midnights */
  const sinceOf = (days) => { const Z = daysOf(zone()); return Z.startOf(Z.dayPlus(Z.at(now()).day, 1 - days)); };
  async function walk(tk, T, days) {
    const L = logOf(); if (!L) throw Object.assign(new Error('no ledger'), { code: 'not_ready' }); const team = tk.ledOf(T), raw = tk.get(T), P = PEOPLE.peopleOf({ members: team.members, here: raw.sessions || [], left: raw.left, createdAt: raw.createdAt }), whose = TEAMS.compile(teamsNow({ tasks: tk })), mine = TEAMS.rowOf(T);
    const keyAt = (row) => { const x = whose.at(String(row.sid), Number(row.ts) || 0); return x && x.row === mine ? P.keyOf(x.key) : null; };
    const got = await L.spent({ since: sinceOf(days), until: now(), by: ['cell'], only: (row) => !!keyAt(row), zone: zone(), cell: (row, p) => ({ key: JSON.stringify([keyAt(row), (p.label && p.label.id) || null, (p.task && p.task.id) || null, row.acct || null]), name: (p.task && p.task.name) || null }) });
    return { booked: got.bookedUpTo || null, cells: got.by.cell.map((c) => { const [who, lid, task, acct] = JSON.parse(c.key), paid = !!acct && byUse(acct); return { who, lid, task: task === 'several' ? null : task, name: c.name ? belt(c.name, 120) : '', acct, usd: paid ? 0 : c.usd, paid: paid ? c.usd : 0, n: c.turns, odd: c.unpriced.requests }; }) };
  }
  const named = (id) => { const w = accountWord(id) || {}; return belt(w.name || [w.program, w.plan].filter(Boolean).join(' ') || id, 80); };
  /** → { ok, days, share, paid, accounts: [{ id, name, points: per cent of its week | null }], rows: [{ kind: 'label' | 'one' | 'lead' | 'task' | 'none', id, name, key?, share, paid, n, unpriced? }], more?, turns: [{ task, name, account, points, paid, unpriced? }], unpriced?, booked }. `unpriced`: so many requests whose price nobody knows, in neither measure */
  async function used(T, { by = 'label', days = 7, path = '' } = {}) {
    const tk = store(); if (!tk) return no('not_ready', 'the Task Groups are not read yet: ask again in a moment'); if (!tk.ledOf(T)) return no('no_team', 'that Task Group is no team'); const span = SPANS.includes(Number(days)) ? Number(days) : null, at = USED.pathFrom(path), cut = by || 'label'; if (!span || !at || !USED.CUTS.includes(cut)) return no('bad_args', `days is one of ${SPANS.join(', ')}, by one of ${USED.CUTS.join(', ')}, and path what was pressed on the way down`);
    let bell = null, r; try { r = await Promise.race([cellsOf(tk, T, span), new Promise((_, late) => { bell = setTimeout(() => late(Object.assign(new Error('late'), { code: 'ETIMEDOUT' })), waitMs); bell.unref?.(); })]); } catch (e) { const code = (e && (e.code || e.name)) || 'an error'; if (!['not_ready', 'ETIMEDOUT'].includes(code)) log(`${T}: what it used could not be counted (${code})`); return no('not_ready', 'what was used is still being counted: ask again in a moment'); } finally { clearTimeout(bell); }
    const is = store(), team = is && is.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const here = is.get(T).sessions || [], tree = LAB.treeOf(team, here, sameConversation), x = USED.usedBy(tree, r.cells, { by: cut, path: at }), size = new Map(); for (const a of new Set([...x.accounts.map((y) => y.id), ...x.turns.map((y) => y.acct)].filter(Boolean))) size.set(a, span > 7 || byUse(a) ? null : await weekOf(a).catch(() => null));
    const points = (id, usd) => { const s = size.get(id); return s > 0 ? Math.round((1e4 * usd) / s) / 100 : null; }, cents = (v) => Math.round(v * 1e4) / 1e4, labels = team.labels || [], nameFor = (y) => (y.kind === 'label' ? (labels.find((l) => l.id === y.id) || {}).name || '' : y.kind === 'task' ? y.name || '' : y.kind === 'none' ? '' : nameOf(y.id) || '');
    const odd = (n) => (n > 0 ? { unpriced: n } : {}); return { ok: true, days: span, share: x.share, paid: cents(x.paid), ...odd(x.unpriced), accounts: x.accounts.map((y) => ({ id: y.id, name: named(y.id), points: points(y.id, y.usd) })), rows: x.rows.slice(0, ROWS_MAX).map((y) => ({ kind: y.kind, id: y.id, name: belt(nameFor(y), 120), ...(['one', 'lead'].includes(y.kind) ? { key: y.id, ...(here.some((k) => sameConversation(k, y.id)) ? {} : { left: true }) } : {}), share: y.share, paid: cents(y.paid), n: y.n, ...odd(y.unpriced) })), ...(x.rows.length > ROWS_MAX ? { more: x.rows.length - ROWS_MAX } : {}), turns: x.turns.slice(0, ROWS_MAX).map((y) => ({ task: y.task, name: y.name, account: y.acct ? named(y.acct) : '', points: y.acct ? points(y.acct, y.usd) : null, paid: cents(y.paid), ...odd(y.unpriced) })), booked: r.booked };
  }
  /** what of it an account list needs (src/server/team-accounts.js): which accounts were used in these seven days, and what was paid on each that is billed by use → { ids, paid: Map(id → dollars) } */
  async function usedIn(T) { const tk = store(); if (!tk || !tk.ledOf(T)) return { ids: [], paid: new Map() }; const { cells } = await cellsOf(tk, T, 7), paid = new Map(); for (const c of cells) if (c.acct && c.paid > 0) paid.set(c.acct, (paid.get(c.acct) || 0) + c.paid); return { ids: [...new Set(cells.map((c) => c.acct).filter(Boolean))], paid }; }
  /** …and the list dollars of this team on each of these accounts since its own moment: `since`: Map(id → ms) → Map(id → dollars) */
  async function partOf(T, since) {
    const tk = store(), L = logOf(), out = new Map(); if (!tk || !L || !tk.ledOf(T) || !since.size) return out; const whose = TEAMS.compile(teamsNow({ tasks: tk })), mine = TEAMS.rowOf(T), of = (row) => { const x = whose.at(String(row.sid), Number(row.ts) || 0); return !!x && x.row === mine; };
    const got = await L.spent({ since: Math.min(...since.values()), until: now(), by: ['cell'], only: (row) => since.has(row.acct) && Number(row.ts) >= since.get(row.acct) && of(row), cell: (row) => ({ key: row.acct, name: null }) }); for (const c of got.by.cell) out.set(c.key, c.usd); return out;
  }
  /** each one's share of what the team used in these seven days, for its chart, which waits for nothing → { ones: { <key>: share }, labels: { <id>: share, with all below it } } | null: not counted yet, and `onKnown(T)` tells once it is */
  const last = new Map();   // team → { at, cells }
  function shares(T) {
    const tk = store(), team = tk && tk.ledOf(T); if (!team) return null; const had = last.get(T); if (!had || now() - had.at >= KEEP_MS) { last.set(T, { at: now(), cells: had ? had.cells : null }); cellsOf(tk, T, 7).then(({ cells }) => { const first = !(last.get(T) || {}).cells; last.set(T, { at: now(), cells }); if (first) onKnown(T); }, () => { }); }
    const cells = had && had.cells; if (!cells) return null; const tree = LAB.treeOf(team, tk.get(T).sessions || [], sameConversation), of = (by, path) => USED.usedBy(tree, cells, { by, path }), ones = Object.fromEntries(of('one', []).rows.map((r) => [r.id, r.share]));
    return { ones, labels: Object.fromEntries((team.labels || []).filter((l) => !l.away).map((l) => [l.id, of('label', [{ kind: 'label', id: l.id }]).share])) };
  }
  return { used, usedIn, partOf, shares };
}
module.exports = { create, KEEP_MS };
