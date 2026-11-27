// THE MODELLED SPACE of the pool's walks (B-d74f r5331 / B-87fd item (1) r5472): one model, read by test-pool-walk-pins (the three pins
// against the unit's base, the release side by kind) and test-pool-never-bill (the owner's setting «never»). Pure: no file, no clock, no
// spawn — every account made up. The roads are asked as the engine asks them; `extra` is what a caller adds (the pool's setting).
// ── THE STATES ──
export const NOW = 1800000000, D = 86400, FLOOR = 15;
export const STUB = { startedAgain: { at: (NOW - 600) * 1000, setAside: 'm.json.unreadable', enumerated: false, overage: false, spendControl: false, resetCredits: false } };
export const raw = (spent, days) => ({ fiveHour: { utilization: 0, resetsAt: NOW + 1800 }, sevenDay: { utilization: spent ? 0.99 : 0.4, resetsAt: NOW + days * D }, scopedWeekly: [] });
export const readingOf = (q, days) => (q === 'noread' ? null : q === 'heldsi' ? { held: 'same-instant' } : q === 'heldun' ? { held: 'unread' } : q === 'stub' ? STUB
  : q === 'restart' ? { ...raw(true, days), startedAgain: STUB.startedAgain } : raw(q === 'spent', days));
export const LIVE_LOGIN = { state: 'ok', msLeft: 40 * 86400e3 };
export const NEAR_LOGIN = { state: 'expiring', msLeft: 10 * 60e3 };   // inside the near window: never a voluntary target, a scrap at most
export const DEAD_LOGIN = { state: 'logged-out', msLeft: -1 };        // cannot serve, not lapsed
export const PV_OWN = { id: 'pv-anthropic-subscription', kind: 'anthropic-subscription', label: 'Anthropic subscription' };
export const PV_OTHER = { id: 'pv-other', kind: 'openai-chat', label: 'Other', models: [{ id: 'other-reasoner' }], aliases: { opus: 'other-reasoner' } };
export const QS = ['live', 'spent', 'near', 'dead', 'heldsi', 'heldun', 'stub', 'restart', 'noread', 'excluded'];
export const KINDS = ['o', 'c', 'p'];
export const OWN = KINDS.flatMap((k) => QS.map((q) => ({ g: 'own', k, q }))), OTHER = KINDS.flatMap((k) => QS.map((q) => ({ g: 'other', k, q })));
export const CUR = KINDS.flatMap((k) => ['live', 'spent'].map((q) => ({ g: 'own', k, q })));
export const fmt = (s) => (s ? `${s.g === 'other' ? 'other-provider ' : ''}${{ o: 'ordinary', c: 'credits', p: 'paying' }[s.k]}-${s.q}` : 'nobody');
// WHAT A NAMED MEMBER COSTS — THE SUITE's OWN MODEL, an independent oracle (the product exports no billing predicate): checked below,
// state by state, against the cure's own cost field (soonestUsableMember's row `costs`, read from a copy that hands its rows back).
// An ordinary member bills nothing; a credits member bills past its quota; a paying member bills every turn it
// takes; a sign-in that cannot serve takes no turn; a credits or paying member whose reading is held or started again (the decision's own
// held predicates) cannot be known; no reading is what the decision takes it for (a credits member not past its quota: its dead test
// needs a reading; a paying member still bills each turn)
export const costOf = (s) => {
  if (!s) return 'nobody';
  if (s.k === 'o' || s.q === 'dead') return 'free';
  if (['heldsi', 'heldun', 'stub', 'restart'].includes(s.q)) return 'unknown';
  if (s.k === 'c') return s.q === 'spent' ? 'bills' : 'free';
  return 'bills';
};
export const costly = (s) => ['bills', 'unknown'].includes(costOf(s));

export function poolOf(cur, others, xMode) {
  const all = [cur, ...others], ids = all.map((_, i) => 'm' + i);
  const st = new Map(ids.map((id, i) => [id, all[i]]));
  const reads = new Map(ids.map((id, i) => [id, readingOf(all[i].q, 1 + i)]));
  const login = (id) => { const q = st.get(id).q; return q === 'near' ? NEAR_LOGIN : q === 'dead' ? DEAD_LOGIN : LIVE_LOGIN; };
  const credits = ids.filter((id) => st.get(id).k === 'c'), paying = ids.filter((id) => st.get(id).k === 'p'), exclude = ids.filter((id) => st.get(id).q === 'excluded');
  return { st, ids, others: ids.slice(1).map((id) => ({ id, name: id })), readCache: (id) => reads.get(id) ?? null, readLogin: login,
    creditsIds: credits.length ? credits : null, payingIds: paying.length ? paying : null, exclude: exclude.length ? exclude : null,
    providerOf: (id) => (st.get(id).g === 'other' ? PV_OTHER : PV_OWN), crossProvider: xMode };
}
// the three roads, asked as the engine asks them
export const removedOf = (mod, sp, extra = {}) => mod.decidePoolSwitch({ currentId: 'm0', members: sp.others, membership: sp.others.map((m) => m.id), readCache: sp.readCache, nowSec: NOW, hot: true, proactive: true, readLogin: sp.readLogin, reserveFloorPct: FLOOR, creditsIds: sp.creditsIds, payingIds: sp.payingIds, exclude: sp.exclude, providerOf: sp.providerOf, conversationModel: 'opus', crossProvider: sp.crossProvider, explain: true, ...extra });
export const landing = (d) => (d ? d.to || (d.reason === 'removed-hold' ? d.holdTo || null : null) : null);
export const fallbackOf = (mod, sp, extra = {}) => { const x = mod.soonestUsableMember({ members: sp.others, readCache: sp.readCache, nowSec: NOW, readLogin: sp.readLogin, creditsIds: sp.creditsIds, payingIds: sp.payingIds, providerOf: sp.providerOf, fromProvider: PV_OWN, ...extra }); return x && typeof x === 'object' ? x.id : x || null; };
export const listHead = (mod, sp, extra = {}) => { const l = mod.rankPoolMembers({ members: sp.others, readCache: sp.readCache, nowSec: NOW, readLogin: sp.readLogin, creditsIds: sp.creditsIds, payingIds: sp.payingIds, providerOf: sp.providerOf, fromProvider: PV_OWN, ...extra }); return (l && l[0] && l[0].id) || null; };
// the decision's own refusals as THIS leg models them — compared below with the decision's own fields (the round's should)
export const heldQ = (q) => ['heldsi', 'heldun', 'stub', 'restart'].includes(q);
export const modelBlocked = (sp) => sp.others.filter((m) => { const s = sp.st.get(m.id); return !heldQ(s.q) && s.q !== 'excluded' && (s.q === 'dead' || (s.g === 'other' && s.q === 'near')); }).map((m) => m.id).sort();
export const modelExcluded = (sp) => sp.others.filter((m) => { const s = sp.st.get(m.id); return s.q === 'excluded'; }).length;
// …and the WHOLE set the hold hands the walk (r5441): held, excluded, sign-in blocked, and the guard's spent credits / paying rows beside a billing current
export const modelRefused = (sp) => { const billing = sp.st.get('m0').k !== 'o';
  return sp.others.filter((m) => { const s = sp.st.get(m.id); return heldQ(s.q) || s.q === 'excluded' || s.q === 'dead' || (s.g === 'other' && s.q === 'near') || (billing && s.g === 'own' && s.k !== 'o' && s.q === 'spent'); }).map((m) => m.id).sort(); };

export function* scenes() {
  const sets = [];
  for (let a = 0; a < OWN.length; a++) { sets.push([OWN[a]]); for (let b = a; b < OWN.length; b++) { sets.push([OWN[a], OWN[b]]); for (let c = b; c < OWN.length; c++) sets.push([OWN[a], OWN[b], OWN[c]]); } }
  const small = [[]]; for (let a = 0; a < OWN.length; a++) { small.push([OWN[a]]); for (let b = a; b < OWN.length; b++) small.push([OWN[a], OWN[b]]); }
  const dead = (o) => o.some((s) => s.q === 'dead');
  for (const s of [[], ...sets]) yield { others: s, modes: ['allow'], dead: dead(s), cross: false };   // one provider: «allow» and «never» answer alike (asked once)
  for (const s of small) for (const x of OTHER) yield { others: [...s, x], modes: ['allow', 'never'], dead: dead([...s, x]), cross: true };
}

// THE OTHER ROADS, asked as the engine asks them (r5491: the setting's suites — test-pool-never-bill, -member and -starts — read one form):
// the decision on a member the pool still lists (the current member listed), a start (decideStart, the chooser's one entry; the default
// is the current member), the device's list; where an answer leaves the conversation (a move's member, a hold's or a wait's park, else
// where it was), and whether it bills there by the model
export const withCur = (sp) => [{ id: 'm0', name: 'm0' }, ...sp.others];
export const memberOf = (mod, sp, extra = {}) => mod.decidePoolSwitch({ currentId: 'm0', members: withCur(sp), membership: withCur(sp).map((m) => m.id), readCache: sp.readCache, nowSec: NOW, hot: true, proactive: true, readLogin: sp.readLogin, reserveFloorPct: FLOOR, creditsIds: sp.creditsIds, payingIds: sp.payingIds, exclude: sp.exclude, providerOf: sp.providerOf, conversationModel: 'opus', crossProvider: sp.crossProvider, explain: true, ...extra });
export const startOf = (mod, sp, family, extra = {}) => mod.decideStart({ family, hinted: false, defaultStale: false, baseReadCache: sp.readCache, currentId: 'm0', members: withCur(sp), membership: withCur(sp).map((m) => m.id), readCache: sp.readCache, nowSec: NOW, hot: true, readLogin: sp.readLogin, reserveFloorPct: FLOOR, creditsIds: sp.creditsIds, payingIds: sp.payingIds, providerOf: sp.providerOf, conversationModel: 'opus', crossProvider: sp.crossProvider, explain: true, ...extra });
export const listOf = (mod, sp, extra = {}) => (mod.rankPoolMembers({ members: sp.others, readCache: sp.readCache, nowSec: NOW, readLogin: sp.readLogin, creditsIds: sp.creditsIds, payingIds: sp.payingIds, providerOf: sp.providerOf, fromProvider: PV_OWN, ...extra }) || []).map((r) => r.id);
export const parkOf = (d) => (d ? d.to || (['removed-hold', 'pool-waits'].includes(d.reason) ? d.holdTo || null : null) : null);
export const stays = (d) => !d || (!d.to && !['removed-hold', 'pool-waits'].includes(d.reason));
export const billsOf = (d, sp, cur) => { const at = parkOf(d); return at ? costly(sp.st.get(at)) : costly(cur); };
