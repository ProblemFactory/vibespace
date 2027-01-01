'use strict';
/**
 * THE ACCOUNTS OF A TEAM, EACH BY ITSELF, FOR THE HEAD OF ITS PAGE (`accounts` in `GET /api/teams/:id/tasks`) — ORCH: how much of its own week each has used, when that begins anew, whether it lasts until then, and how much of it this team used; and apart from them, in dollars, what was paid on accounts billed by use.
 * The readings and the pace are src/server/spend-room-read.js `eachOf`, the team's part the usage ledger's, what was given to be paid src/server/team-pay.js. NOBODY IS ASKED FOR ANYTHING, and no page waits for it: an answer has what was worked out last, a newer one is made behind it where that is older than a minute, and the page hears once it says something else.
 */
const PAY = require('../team-pay.js'), { sameConversation } = require('../task-membership.js');

const OLD_MS = 60e3, WEEK = 7 * 864e5;

/**
 * @param {() => object|null} o.tasks   the Task Group store · `sessions()`: Map(id → live session) · `keyOf(s)`
 * @param {(team: object[], used: string[]) => Promise<object[]|null>} o.eachOf   src/server/spend-room-read.js
 * @param {(T: string) => Promise<{ids: string[], paid: Map<string, number>}>} o.usedIn   which accounts it used of late, and what was paid on each: src/server/team-used.js
 * @param {(T: string, since: Map<string, number>) => Promise<Map<string, number>>} o.partOf   list dollars of this team on each of these accounts since its own moment
 * @param {() => object|null} o.pays    src/server/team-pay.js · `onChange(T)`: it says something else
 */
function create({ tasks, sessions = () => new Map(), keyOf = () => null, eachOf, usedIn, partOf, pays = () => null, belt = (t, n) => String(t).slice(0, n), onChange = () => { }, now = () => Date.now(), log = () => { } }) {
  const kept = new Map(); let line = Promise.resolve(), closed = false;   // team → { at, list, on }
  const pct = (n) => Math.round(n * 100) / 100;
  async function make(T) {
    const tk = tasks(), raw = tk && !tk.isHeldUnread() ? tk.get(T) : null; if (!raw || !tk.ledOf(T)) return null; const here = raw.sessions || [], live = []; for (const s of sessions().values()) { const k = s && !s.isTmuxView && keyOf(s), key = k && here.find((x) => sameConversation(x, k)); if (key) live.push({ key, s }); }
    const used = await usedIn(T), each = await eachOf(live, used.ids); if (!each) return null; const weeks = each.filter((a) => !a.billed), part = await partOf(T, new Map(weeks.map((a) => [a.id, a.began || now() - WEEK]))), nameOf = (a) => belt(a.word.name || [a.word.program, a.word.plan].filter(Boolean).join(' ') || a.id, 80);
    const list = weeks.map((a) => ({ id: a.id, name: nameOf(a), agent: a.agent, used: a.used, resets: a.resets, read: a.read, five: a.five, ...(a.out ? { out: true } : {}), mine: a.size > 0 ? pct((100 * (part.get(a.id) || 0)) / a.size) : null, lasts: a.lasts === 'anew' || a.lasts === null ? a.lasts : Math.round(a.lasts / 60e3) * 60e3 }));
    // ONE LINE FOR REAL MONEY, however many accounts it goes over: there is one amount, and it is shared
    const paid = each.filter((a) => a.billed), r = ((P) => (P ? P.shown(T) : []))(pays()).find((x) => x.to === PAY.TEAM && !x.ended) || null; if (paid.length || (r && !r.old)) { const most = [...paid].sort((a, b) => (used.paid.get(b.id) || 0) - (used.paid.get(a.id) || 0))[0] || null; list.push({ name: most ? nameOf(most) : '', agent: most ? most.agent : null, ...(paid.length > 1 ? { more: paid.length - 1 } : {}), billed: true, paid: pct(r && !r.old && r.paid !== null ? r.paid : [...used.paid.values()].reduce((n, x) => n + x, 0)), most: r ? r.most : null, ...(r ? { till: r.till } : {}) }); }
    return list;
  }
  /** → the list, null: it is not known yet, and the page hears once it is */
  function of(T) {
    const x = kept.get(T) || { at: 0, list: null, on: false }; kept.set(T, x);
    if (!closed && !x.on && now() - x.at >= OLD_MS) { x.on = true; line = line.then(() => make(T)).catch((e) => { log(`${T}: how its accounts stand could not be worked out (${(e && (e.code || e.name)) || 'an error'})`); return null; }).then((list) => { x.on = false; x.at = now(); if (closed) return; const moved = list !== null && JSON.stringify(list) !== JSON.stringify(x.list); if (list !== null) x.list = list; if (moved) onChange(T); }); }
    return x.list;
  }
  return { of, settled: () => line, forget: (T) => { const x = kept.get(T); if (x) x.at = 0; }, stop: () => { closed = true; kept.clear(); } };
}
module.exports = { create };
