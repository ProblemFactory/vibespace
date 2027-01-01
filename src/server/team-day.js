'use strict';
/**
 * A DAY'S SHARE OF A TEAM, AND WHO WAITS FOR THE NEXT DAY (PURE src/team-day.js). ORCH: the one keeper of what the layers of the teams used today.
 *   · THE SUMS are the turn log's over the usage ledger (src/server/turn-log.js `spent`), from the midnight of the person's clock on, by the label that each turn was begun under, and the size of a week is what VibeSpace learned of each account (src/server/spend-room-read.js weekFor). No maker is asked. Only a team in
 *     which a layer says a share is summed: behind the end of a turn of its members, at most every two minutes, one team at a time.
 *   · THE GATE asks `heldNow` and reads the last sum: what came since is added at the next one, so a day may end a turn or two over its share. Refused by the name `team-day`, with the hour at which the next day begins and a place of that conversation's own.
 *   · NOT KNOWN HOLDS NOBODY: no size learned yet, a ledger that is still read, the first sum behind a start. What waited over a start goes on waiting until the first sum is there.
 *   · THE LIFT: the next day, a larger share, another label, a size that was learned. Said for those alone whom nothing holds any more.
 */
const DAY = require('../team-day.js');
const LAB = require('../team-labels.js');
const TREE = require('../team-tree.js');
const { sameConversation } = require('../task-membership.js');
const TEAMS = require('../usage-teams.js'), { teamsNow } = require('./usage-teams.js'), { daysOf } = require('../zone-days.js');

const AGAIN_MS = 2 * 60e3, OLD_MS = 10 * 60e3, PLACE = 'day:';
const keyOfPlace = (p) => (String(p).startsWith(PLACE) ? String(p).slice(PLACE.length) : null);

/**
 * @param {object} o
 * @param {() => object|null} o.tasks     the Task Group store
 * @param {(s: object) => string|null} o.keyOf
 * @param {() => object|null} o.logOf     the turn log
 * @param {(keys: string[], used: string[]) => Promise<{ok: boolean, full?: number|null}>} o.weekFor   what a week of all the accounts of these conversations holds, in list dollars
 * @param {(id: string) => boolean} o.byUse   is that account paid by use
 * @param {(s: object) => boolean} o.paysByUse   …and the one that this conversation runs on now
 * @param {() => string} o.zone   the zone of the person's clock
 */
function create({ tasks, keyOf = () => null, logOf = () => null, weekFor = async () => ({ ok: false }), byUse = () => false, paysByUse = () => false, zone = () => 'UTC', now = () => Date.now(), againMs = AGAIN_MS, log = () => { }, gateFree = (places) => require('./spend-guard.js').noteGateFree(['team-day'], Date.now(), places), onSum = () => { } }) {
  let days = null; const Z = () => { const z = zone() || 'UTC'; if (!days || days.of !== z) days = { of: z, its: daysOf(z) }; return days.its; }, dayOf = (ms) => Z().at(ms).day;
  const sums = new Map(), waiting = new Set(), asked = new Map(); let line = Promise.resolve(), clock = null, closed = false;   // team → { day, till, used, full, at } · who waits · team → { on, again, t }
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  const names = (s, cid) => [cid, s && keyOf(s), s && s._webuiId ? `webui:${s._webuiId}` : null].filter(Boolean).map(String);
  function teamOf(mine) { const tk = store(); if (!tk || !mine.length) return null; for (const T of new Set(mine.flatMap((k) => tk.teamsWith(k)))) { const t = tk.get(T); if (!DAY.bounds(t.led)) continue; const key = (t.sessions || []).find((x) => mine.some((k) => sameConversation(x, k))); if (key) return { T, key, tree: LAB.treeOf(tk.ledOf(T), t.sessions || [], sameConversation) }; } return null; }
  /** the sum of today, or null: none yet */
  const today = (T) => { const s = sums.get(T); return s && s.day === dayOf(now()) ? s : null; };

  /** MAY A TURN THAT NOBODY TYPED BEGIN THERE TODAY → null, or { place, until, n, used, where } */
  function heldNow(session, cid) {
    const t = teamOf(names(session, cid)); if (!t) return null; if (session && paysByUse(session)) return null; const s = today(t.T); if (!s || now() - s.at > OLD_MS) soon(t.T); if (!s) return null;
    const x = DAY.fullAt(t.tree, (t.tree.ones.find((m) => m.key === t.key) || {}).lid || null, s); return x ? { place: `${PLACE}${t.key}`, until: s.till, n: x.n, used: x.used, where: x.id === TREE.TOP ? 'its team' : `the label "${(TREE.byId(t.tree, x.id) || {}).name || ''}"` } : null;
  }
  function waits(places) { for (const p of [].concat(places || [])) { const k = keyOfPlace(p); if (k !== null && !closed) waiting.add(k); } if (waiting.size) { look(); arm(); } }

  /** WHO WAITS FOR NOTHING ANY MORE goes. One whose team has no sum yet waits for that */
  function look() {
    if (closed || !waiting.size || !store()) return; const go = [];
    for (const k of waiting) { const t = teamOf([k]); if (t && !today(t.T) && !(sums.get(t.T) || {}).failed && !(sums.get(t.T) || {}).day) { soon(t.T); continue; } if (!heldNow(null, k)) { waiting.delete(k); go.push(`${PLACE}${k}`); } }
    if (go.length) gateFree(go);
  }
  /** the clock of the next midnight, while somebody waits */
  function arm() { if (clock) clearTimeout(clock); clock = null; if (closed || !waiting.size) return; const till = DAY.dayAround(now(), Z()).till; clock = setTimeout(() => { clock = null; look(); arm(); }, Math.min(6 * 3600e3, Math.max(1000, till - now() + 1000))); clock.unref?.(); }

  /** A NEW SUM of a team, a moment later: once for all that ended meanwhile, and not more often than every two minutes */
  function soon(T) {
    if (closed) return; const a = asked.get(T) || { on: false, again: false, t: null }; asked.set(T, a); if (a.on) { a.again = true; return; } if (a.t) return; const s = sums.get(T);
    a.t = setTimeout(() => { a.t = null; a.on = true; line = line.then(() => sum(T)).catch((e) => { log(`${T}: what it used today could not be summed (${(e && (e.code || e.name)) || 'an error'})`); sums.set(T, { failed: true, at: now() }); }).then(() => { a.on = false; if (closed) return; look(); if (a.again) { a.again = false; soon(T); } }); }, s ? Math.max(0, s.at + againMs - now()) : 0); a.t.unref?.();
  }
  async function sum(T) {
    const tk = store(), L = logOf(), t = tk && tk.get(T); if (!t || !DAY.bounds(t.led)) { sums.delete(T); return; } if (!L) { sums.set(T, { failed: true, at: now() }); return; }
    // WHOSE A REQUEST IS: by its conversation and its time, the one rule of `vibespace-team spent` and of the Usage window (src/usage-teams.js)
    const at = now(), d = DAY.dayAround(at, Z()), here = [...(t.sessions || [])], whose = TEAMS.compile(teamsNow({ tasks: tk })), mine = TEAMS.rowOf(T), ids = new Set();
    const only = (row) => { const x = whose.at(String(row.sid), Number(row.ts) || 0); if (!x || x.row !== mine || !row.acct || byUse(row.acct)) return false; ids.add(row.acct); return true; };
    const got = await L.spent({ since: d.from, until: at, by: ['label'], only }), w = await weekFor(here, [...ids]); if (closed) return; const now1 = store(); if (!now1 || !now1.get(T)) return;
    sums.set(T, { day: d.day, till: d.till, used: DAY.usedIn(LAB.treeOf(now1.ledOf(T), now1.get(T).sessions || [], sameConversation), got.by.label), full: w.ok && w.full > 0 ? w.full : null, at }); onSum(T);
  }

  /** a turn of a member ended */
  function ended(session) { const t = teamOf(names(session, null)); if (t) soon(t.T); }
  /** the team, or what a layer says, changed */
  function moved() { const tk = store(); if (!tk || closed) return; for (const T of sums.keys()) if (!tk.get(T) || !DAY.bounds(tk.get(T).led)) sums.delete(T); for (const T of tk.teams()) if (DAY.bounds(tk.get(T).led) && !sums.has(T)) soon(T); look(); }
  /** WHAT WAS USED TODAY, for whoever shows it → null: no layer says a share · { unknown: true }: no sum, or no size of a week yet · { till, used: { <layer's id>: percent } } */
  function shown(T) { const tk = store(), t = tk && tk.get(T); if (!t || !DAY.bounds(t.led)) return null; const s = today(T); return !s || !s.full ? { unknown: true } : { till: s.till, used: Object.fromEntries([[TREE.TOP, 0], ...s.used].map(([id, usd]) => [id, Math.round(DAY.percent(usd, s.full) * 100) / 100])) }; }
  /** who of a team waits for the next day */
  const lineOf = (T) => { const tk = store(), t = tk && tk.get(T); return t && waiting.size ? [...waiting].map((k) => (t.sessions || []).find((x) => sameConversation(x, k))).filter(Boolean) : []; };
  function stop() { closed = true; if (clock) clearTimeout(clock); for (const a of asked.values()) clearTimeout(a.t); waiting.clear(); sums.clear(); }
  return { heldNow, waits, ended, moved, look, shown, lineOf, stop, settled: () => line };
}
let installed = null;
const install = (one) => { installed = one || null; return installed; }, current = () => installed;
module.exports = { create, install, current };
