// WHAT EACH SUBSCRIPTION CAN DO NOW (row B-6631, 主开发 r19518, the owner's wish: usage first on Manage agents). A person decides by usage which account to use, when to add one, when to use a
// stored reset. PURE: the page's own tables in, facts out; src/lib/program-cards.js draws them (the marks and the figure of a pool, «13/17» beside a program, the heads of the menus), account-lines-view.js gathers them.
//
//   WHAT IS SAID IS WHAT WAS READ. Nothing here forecasts, says «enough» or advises to buy. A limit nobody read is «not read», never 0 %; one whose reset has come with nothing read since is
//   drawn as reset (usage-source.js bucketView: the one rule of every surface). Where conversations of this hub used it since, the choice, the colour and the figure all go by what it stands at by now.
//   ANOTHER ACCOUNT'S FIGURES ARE NEVER SHOWN AS THIS ONE'S: a reading that the hub holds in doubt is said so, and where its week is another account's to the second it is no reading (B-6a92).
//   WHO CAN SERVE is the pool's own verdict (pool-priority-model.js memberState), asked WITHOUT the limits that concern one family of models alone: a conversation on another model runs on. Google's
//   accounts have no such verdict: they are full where each of their groups of models is. An account whose sign-in is over and that lives on its long-lived token serves.
//   THE MARK of an account carries the FULLEST limit of the whole account; of one that cannot serve, the one that comes back LAST among those that hold it, for before that nothing starts there.
import * as quotaModel from '../quota-model.js';
import { THRESH } from '../account-pool-auto.js';
import { familyOfScopedBucket } from '../model-family.js';
import { bucketView, readingCaps, windowNotStarted } from './usage-source.js';
import { memberState, boundMemberState } from './pool-priority-model.js';
import { t } from './i18n.js';

const OUT_OF = new Set(['signed-out', 'login-expired', 'signin-refused', 'lapsed', 'oat-no-type']);
const rawOf = (b) => { const n = Number(b.usedPercent ?? (b.utilization == null ? NaN : b.utilization * 100)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null; };
const hardAt = (k) => 100 - THRESH[k].hard;   // the pool's own bar of «spent»: over it

/** the limits of one account that somebody read → [{ kind: '5h' | '7d' | 'cap', group, name, part, pct, spent, est, resetAt, over, readAt }] · `pct` as read, `spent`: over the pool's bar; `est` where it stands by
 *  now, by what ran here since (null: nothing to add); `part`: it concerns some models alone; `resetAt` null where the reset has come (`over`: and nothing was read since), where it has not begun (`idle`: wholly unused, it starts on first use) or none was stated.
 *  `pair` = utils' estDisplayPair. `home`: a typed set of limits, one group of models each (Google) */
export function limitsRead(u, est, now, { home = false, pair }) {
  const out = [];
  const put = (kind, bucket, estimate, { name = null, group = null, part = false, hard = 99.5, readAt = null } = {}) => {
    if (!bucket || typeof bucket !== 'object') return;
    const idle = windowNotStarted(bucket), v = bucketView(quotaModel, bucket, estimate || null, now, { readAt }); if (!idle && v.display.state === 'unread') return;
    const raw = rawOf(v.reading) ?? (idle ? 0 : null); if (raw === null) return;
    const pct = Math.round(raw), e = pair(v.reading, v.est).estPct;
    out.push({ kind, group, name, part, pct, spent: raw > hard, est: e !== null && e > pct ? e : null, resetAt: idle || v.unconfirmed || v.served ? null : v.display.resetAt, idle, over: !!v.unconfirmed, readAt: readAt || v.display.readAt || null });
  };
  if (!u || typeof u !== 'object') return out;
  if (home) {
    const groups = Array.isArray(u.limits) ? u.limits : [];
    for (const l of groups) for (const w of Array.isArray(l && l.windows) ? l.windows : [])
      if (w && w.usedPct != null && w.usedPct !== '') put(w.kind === '5h' ? '5h' : '7d', { usedPercent: Number(w.usedPct), resetsAt: w.resetsAt, state: w.state === 'unknown' ? undefined : w.state }, null, { group: String(l.name || l.limitId || ''), part: groups.length > 1, readAt: u.fetchedAt });
    return out;
  }
  // each limit is dated by itself: a five-hour figure just read says nothing of a week that was read yesterday (quota-model lanesOfReading; `lanesReadAt`: when it was last stated)
  const lanes = new Map(quotaModel.lanesOfReading(u).map((x) => [x.lane, Math.max(Number(x.at) || 0, Number(u.lanesReadAt && u.lanesReadAt[x.lane]) || 0)])), read = (lane, else_) => (lane && lanes.get(lane)) || else_ || null;
  put('5h', u.fiveHour, est && est.fiveHour, { hard: hardAt('fiveHour'), readAt: read('plan:5h', u.fetchedAt) });
  put('7d', u.sevenDay, est && est.sevenDay, { hard: hardAt('weekly'), readAt: read('plan:7d', u.fetchedAt) });
  for (const c of readingCaps(u, est)) put('cap', c.bucket, c.est, { name: c.name, part: !!familyOfScopedBucket(c.name), hard: hardAt('weekly'), readAt: read(quotaModel.laneOfBucket(u, 'scoped', c.name), u.scopedFetchedAt || u.fetchedAt) });
  return out;
}
export const stands = (l) => l.est ?? (l.over ? 0 : l.pct);   // (its reset has come and nothing was read since: it starts from nothing, «≈0%»)
/** can this account take a conversation now, as far as the page knows: read and with room, or signed in and not read yet (nothing speaks against it: a new account that counted as «cannot» read as one that does not work) */
export const canServe = (l) => l.state === 'serves' || (l.state === 'unread' && !l.doubt);
/** OLD is a figure that may have moved a good way since it was read: over an hour for a limit of five hours, over a day for one of a week. (One look at the page: «≈64%» is an estimate or an old figure, and nothing else says so in the row) */
export const isOld = (kind, readAt, now) => !!readAt && now - readAt > (kind === '5h' ? 3600e3 : 86400e3);
/** «64%», and «≈64%» where that is an estimate or old */
export const pctWords = (pct, about = false) => `${about ? '≈' : ''}${pct}%`;
export const figureWords = (l, now) => pctWords(stands(l), l.est !== null || l.over || isOld(l.kind, l.readAt, now));
const fullest = (ls) => ls.reduce((a, l) => (!a || stands(l) > stands(a) ? l : a), null);
const lastBack = (ls) => ls.reduce((a, l) => (!a || (l.resetAt || 0) > (a.resetAt || 0) ? l : a), null);

/** ONE SUBSCRIPTION (`held(u, now)`: the five-hour figure that the hub keeps apart from this account's, while its window runs: manage-agents.js heldFiveHourOf) → { id, name, backend, all: every limit that was read of it,
 *  state: 'full' | 'serves' | 'unread' | 'signin', limit: the one that is drawn (null: none), room: the one that bounds the whole account, doubt: null | 'part' | 'whole', code: the pool's own word } */
export function accountLine(a, { u: read = null, est = null, home = false, signedIn = null, held = (r) => (r && r.heldFiveHour) || null, now, pair }) {
  const wu = read && read.windowUnknown, whole = !!(wu && wu.by === 'same-instant'), u = whole ? null : read;
  const token = !!(a.loginState && a.loginState.state === 'oat-only' && !a.loginState.oatFile);
  const there = signedIn === null && !(a.loggedIn || a.oat || a.reloginAsk) && Object.keys(a.hostLogins || {}).length > 0;   // (signed in on another machine alone: it serves there, and asks nobody to sign in)
  const plain = u && !home && Array.isArray(u.scopedWeekly) ? { ...u, scopedWeekly: u.scopedWeekly.filter((b) => !familyOfScopedBucket(b && b.name)) } : u;
  const st = (home ? boundMemberState : memberState)({ loggedIn: token || there || (signedIn === null ? !!(a.loggedIn || a.oat) : signedIn), loginState: token || there ? null : a.loginState || null, usage: plain, serve: a.serve || null, refused: !!a.signInRefused, nowSec: now / 1000 });
  const all = limitsRead(u, est, now, { home, pair }), groups = home ? [...new Set(all.map((l) => l.group))].map((g) => all.filter((l) => l.group === g)) : [], heldBy = groups.map((g) => lastBack(g.filter((l) => l.spent)));
  const shut = home ? groups.length > 0 && heldBy.every(Boolean) : st.code === 'out', soonest = heldBy.filter(Boolean).sort((x, y) => (x.resetAt || Infinity) - (y.resetAt || Infinity))[0];   // Google: one group is enough to start again
  const state = OUT_OF.has(st.code) ? 'signin' : shut ? 'full' : all.length ? 'serves' : 'unread';
  const limit = state === 'full' ? (home ? soonest : lastBack(all.filter((l) => l.spent && !l.part))) || fullest(all) : state === 'serves' ? fullest(all) : null;
  return { id: a.id, name: a.name || '', backend: a.backend || 'claude', state, limit, all, code: st.code, doubt: whole ? 'whole' : wu || held(u, now) ? 'part' : null,
    room: state !== 'serves' ? null : home ? groups.map(fullest).sort((x, y) => stands(x) - stands(y))[0] || null : fullest(all.filter((l) => !l.part)) };
}

/** THE MEMBERS OF A POOL: the hub's list holds those that can be placed now (signed in), the person's own list all that were put there (null: every subscription of that program). One whose sign-in is over stays a member and is said to be one */
export function memberIdsOf(p, accounts = []) {
  const idOf = (m) => (m && typeof m === 'object' ? m.id : m), own = Array.isArray(p.members) ? p.members.map(idOf) : p.members === null ? accounts.filter((a) => a && a.type === 'subscription' && !a.pooled && (a.backend || 'claude') === (p.backend || 'claude')).map((a) => a.id) : [];
  return [...new Set([...(Array.isArray(p.memberOptions) ? p.memberOptions.map(idOf) : []), ...own])];
}
/** …OF EACH. `usageOf(a)` → { u, est, home }: what the page has read of an account */
export const accountLines = ({ accounts = [], usageOf, unread = () => false, held, now = Date.now(), pair }) => accounts.filter((a) => a && a.type === 'subscription' && !a.pooled).map((a) => accountLine(a, { ...(usageOf(a) || {}), signedIn: unread(a) ? true : null, held, now, pair }));

/** «7 days», «5 hours», a model's name; a group of models before it */
export const limitWords = (l) => { const w = l.kind === '5h' ? t('5 hours') : l.kind === '7d' ? t('7 days') : l.name || t('one model'); return l.group ? `${l.group} · ${w}` : w; };
