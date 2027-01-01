// WHAT THE PAGE HAS READ OF EACH SUBSCRIPTION, as the facts of src/lib/account-lines.js (row B-6631, 主开发 r19518): which table of the page holds an account's usage, which sign-ins this computer's programs
// have by themselves, and the facts of all of them at once. The cards of the programs say them (src/lib/program-cards.js) and the money goes by the same names. It asks the hub nothing.
import { t } from './i18n.js';
import { estDisplayPair } from './utils.js';
import { accountUsageStore, billingRow, getBackendMeta } from './agent-meta.js';
import { accountLines } from './account-lines.js';

/** what the page has read of an account, out of the table its program's usage goes into (agent-meta's billing row); a program without one keeps a typed set of limits (`home`) */
export function usageOn(app, a) {
  if (a.host) { const its = (app._hostOwnUsage || {})[a.host] || null, own = getBackendMeta(a.backend).ownSignIn || {}; return { u: !own.there ? null : own.part ? (its && its[own.part]) || null : its, est: null }; }   // (another machine's own sign-in: read there, each program's for itself: r19564)
  const bill = billingRow(a.backend), store = accountUsageStore(app, a.backend), ests = app._usageEstimates || {}, key = a.own ? bill.globalUsageKey || '__global__' : a.id;
  if (a.own && bill.machineUsage) return { u: app._rateLimit || null, est: ests.__global__ || null };
  return bill.usage ? { u: (store && store[key]) || null, est: ests[key] || null } : { u: (app._homeAccountUsage || {})[key] || null, est: null, home: true };
}
/** the sign-ins that this computer's programs have by themselves, where no account of the list is the same one: a subscription too */
const OWN = [['claude', '_usageGlobal', '__global__'], ['codex', '_usageCodexGlobal', '__codex_global__']];   // program · where the page has what its sign-in is · the name of its line
/** …and those of every other machine (`app._machineOwn`, from the page's last look at each: { host, name, backend }), that machine being named: a subscription is one, wherever somebody signed in */
export const ownSignIns = (app) => [...OWN.filter(([, at]) => { const x = app[at] || {}; return x.loggedIn && !x.accountId; }).map(([backend, , id]) => ({ id, own: true, name: t(billingRow(backend).cliLogin), type: 'subscription', backend, loggedIn: true })),
  ...(app._machineOwn || []).map((x) => ({ id: `${x.host}:${x.backend}`, own: true, host: x.host, name: x.name, type: 'subscription', backend: x.backend, loggedIn: true }))];
/** on whose allowance a program of this computer runs that was given no account: the account of the list that its own sign-in is, or that sign-in by itself (`ownSignIns`) → its id | null: it has none, or the page does not know */
export const ownIdOf = (app, backend) => { const [, at, id] = OWN.find(([b]) => b === backend) || [], x = (at && app[at]) || {}; return x.loggedIn ? x.accountId || id : null; };
export const linesOf = (app, now, unread, held) => accountLines({ accounts: [...ownSignIns(app), ...(((app._accounts || {}).accounts) || [])], usageOf: (a) => usageOn(app, a), unread, held, now, pair: estDisplayPair });
