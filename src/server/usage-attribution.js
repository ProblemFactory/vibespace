/**
 * THE USAGE ATTRIBUTION LOG — which account (and pool) a conversation bills, recorded by time into the
 * usage history (usageHistory.recordAttribution). MOVED VERBATIM out of server.js (lane
 * dc-seams-server, decoupling wave 2b, review rv-server-core M9 "usage/billing → src/server/usage-*");
 * the three stores it reads arrive once through create() (one server per process). Callers:
 * session-stdout's writeSessionMeta, ws-create's pool re-point, account-usage-routes — all through
 * server.js's lazy `(...a) => recordUsageAttribution(...a)` wrappers.
 */
let activeSessions, accounts, usageHistory; // wired once by create()
const { isLedgerHeld } = require('../slot-transitions.js');
const { capsOf } = require('../backend-caps.js');
/** B-87fd (3), THE COST STAGE's CURE (主开发 r6485): the account a pooled conversation's line names is THE ONE ANSWER — the slot ledger's
 *  own reply for this conversation (its link, its held row, or the default it follows), found or not found; never a resolution of
 *  the writer's own. NO line where the record cannot answer (no key to ask it by, the ledger held or unread), for a conversation
 *  with NO member (an unplaced one: the line in force stays — what a process running before the unplacing still bills), and for a
 *  pool whose harness holds its login while the conversation's own held row is not in the record yet (its next write writes it).
 *  → { write: true, id } or { write: false, why } */
function oneAnswerFor(pool, sessKey, { shown = false, known = false } = {}) {
  if (!sessKey) return { write: false, why: 'no-key' };
  const st = accounts.slotTransitions;
  let one = null;
  // r6570 4.: asked from the record's latest-row index (kept as rows land) — the same answer as slotAt now, no row walked a write
  try { one = typeof st.latestAt === 'function' ? st.latestAt(sessKey, { poolId: pool }) : st.slotAt(sessKey, Date.now(), { poolId: pool }); } catch (e) { return { write: false, why: isLedgerHeld(e) ? 'ledger-held' : 'ledger-unread' }; }
  // r6570 1.: THE RECORD LAGS THE LINK — the write of this conversation's row (or of the pool default's) FAILED later than the row it
  // would answer with: the link may have moved where the record did not. No line (as for a record that cannot be read), said once
  const lag = laggingWrite(st, pool, sessKey, one);
  if (lag) { lagSaid(pool, sessKey, lag); return { write: false, why: 'record-lagging' }; }
  if (!one) {
    // r6570 2.: A DEFAULT FOLLOWER IN A POOL WHOSE DEFAULT HAS NO ROW (a pool older than the record, never moved): the default member's
    // answer, as the release wrote it — never «no line», which the usage history reads as the machine's own login. An unplaced one has none
    if (shown) { const d = accounts.linkShown(pool, sessKey).id; return d ? { write: true, id: d, why: 'no-row-default' } : { write: false, why: accounts.unplacedShown(pool, sessKey) ? 'no-member' : 'no-row' }; }   // B-54e3 U1c: a list's ask — the same member from memory, no link of the disk; nobody, beside a removal's mark: «no member», as below
    const k = known && typeof accounts.linkWithin === 'function' ? accounts.linkWithin(pool, sessKey) : undefined;   // row B-e5ba: asked at every answer, so of memory alone (src/accounts.js linkWithin, with its bound)
    if (k !== undefined) return k && k.id ? { write: true, id: k.id, why: 'no-row-default' } : { write: false, why: k ? 'no-member' : 'link-not-known' };
    let unplaced = false; try { unplaced = !!(accounts.unplacedOf(pool, sessKey) || accounts.unplacedOf(pool, null)); } catch { unplaced = true; }
    if (unplaced) return { write: false, why: 'no-member' };
    let d = null; try { d = accounts.poolCurrentFor(pool, sessKey) || null; } catch { d = null; }
    return d ? { write: true, id: d, why: 'no-row-default' } : { write: false, why: 'no-row' };
  }
  if (one.unplaced || !one.id) return { write: false, why: 'no-member' };
  let held = false; try { const a = accounts.get(pool); held = capsOf((a && a.backend) || 'claude').hotSwitch !== 'verified'; } catch { held = false; }
  if (held && one.scope !== 'session') return { write: false, why: 'no-held-row' };
  return { write: true, id: one.id };
}

/** r6570 1., r6627: THE RECORD LAGS a name whose row was not WRITTEN (its line could not be queued) and has no row of that name since (failedFor keeps it until one is).
 *  A CONVERSATION's OWN failed write stands against EVERY reply of the record that is not a landed row of that same conversation — the pool
 *  default's row, however late, never answers for a conversation whose own move did not land. A POOL DEFAULT's failed write stands ONLY
 *  against an answer taken from the default (or none at all), never against a conversation that answers from its own landed row. */
function laggingWrite(st, pool, sessKey, one) {
  if (!st || typeof st.failedFor !== 'function') return null;
  const mine = (f) => f && (!f.poolId || f.poolId === pool);
  const own = st.failedFor(sessKey, pool);
  if (mine(own) && (!one || one.scope !== 'session' || Number(own.at) > (Number(one.at) || 0))) return own;
  const dflt = st.failedFor(null, pool);
  if (mine(dflt) && (!one || one.scope === 'default') && Number(dflt.at) > (one ? Number(one.at) || 0 : 0)) return dflt;
  return null;
}
const _lagSaid = new Set();
function lagSaid(pool, sessKey, f) {
  const k = `${f.sessionId || 'default'}|${f.poolId || pool}|${f.at}`;
  if (_lagSaid.has(k)) return;
  if (_lagSaid.size > 2000) _lagSaid.delete(_lagSaid.values().next().value);
  _lagSaid.add(k);
  const whose = f.sessionId ? `conversation ${String(f.sessionId).slice(0, 80)}` : 'the pool\'s default';
  console.log(`[usage] a move's row for ${whose} (pool ${String(f.poolId || pool).slice(0, 80)}) did not land in the slot record (${f.code}) — no attribution line is written from the record for it until a row of it lands (the line in force stays). This is kept in memory only: a restart's link check writes the link's row where it differs from the record (r6642)`);   // r6627 / r6642: true words of the restart
}

/** 主开发 r6511: THE WRITER's ORDER IS THE ONE REPLY's OWN ORDER — THE PROCESS's HOLD FIRST, then the record (oneAnswerFor), else no
 *  line. `stamp` = the hold of the conversation's process: its live stamp when the process is found, the held field of the session's
 *  own record the writer is handed when it is not. A PROVIDER member is held whatever the harness (its key rides the process's
 *  environment: the release's r1516, as accounts.poolMemberOfSession reads it); an account member is held on a harness that holds its
 *  login (a hot one's process follows its link: the record answers). A hold that names a member which no longer exists writes NO
 *  line (never a deleted name), said once. → { id } (the hold) · { gone: true } · null (no hold: the record answers) */
function holdOf(pool, stamp) {
  if (!stamp || typeof stamp !== 'string') return null;
  let acct = null, prov = null;
  try { acct = accounts.get(stamp) || null; prov = acct ? null : ((typeof accounts.memberProviderOf === 'function' && accounts.memberProviderOf(stamp)) || null); } catch { acct = null; prov = null; }
  if (prov && prov.known === false) prov = null;   // a provider id the store no longer holds: no member exists by it
  if (!acct && !prov) return { gone: true };
  if (prov) return { id: stamp };
  let hot = true; try { const a = accounts.get(pool); hot = capsOf((a && a.backend) || 'claude').hotSwitch === 'verified'; } catch { hot = true; }
  return hot ? null : { id: stamp };
}
const _holdGoneSaid = new Set();
function holdGoneSaid(sid, stamp) {
  const k = `${sid}|${stamp}`;
  if (_holdGoneSaid.has(k)) return;
  if (_holdGoneSaid.size > 2000) _holdGoneSaid.delete(_holdGoneSaid.values().next().value);
  _holdGoneSaid.add(k);
  console.log(`[usage] ${String(sid).slice(0, 80)}: its process holds ${String(stamp).slice(0, 80)}, a member that no longer exists — no attribution line written (never a deleted name): in the Usage window its requests count under the line in force (a removed account's row: «history kept»), or, with none, under «Claude CLI login» / «Codex CLI login», the machine's own login`);   // r6570 3.: where that cost shows
}

/** B-87fd (3), THE READINGS STAGE's CURE (主开发 r6701 (b), r9206): THE ONE ANSWER for a live conversation, in the writer's own order —
 *  the process's HOLD first (holdOf on its live stamp), then the slot record (oneAnswerFor). The engine asks it for the member a
 *  conversation's last request went to (noteModelRequest's stamp) and the member its next one goes to (cacheFactsOf's «lost» side),
 *  handed by the hub's wiring (server.js). → a member id, or null where the record cannot say (no key, a held or unread ledger, a
 *  lagging write, no member) and for a hold that names a member that no longer exists */
function memberAnswerFor(session, { shown = false, known = false } = {}) {   // `shown`: a list's ask (B-54e3 U1c); `known`: an answer's (row B-e5ba)
  try {
    const pool = session && session._accountId;
    if (!pool || accounts.get(pool)?.type !== 'pooled') return null;
    const hold = holdOf(pool, session._heldPoolMember || null);
    if (hold) return hold.gone ? null : hold.id;
    const one = oneAnswerFor(pool, session._webuiId || null, { shown, known });
    return one.write ? one.id : null;
  } catch { return null; }
}

// Attribution log: dedup'd per (sid,acct) so a resume under a DIFFERENT account
// is captured with its timestamp (per-request-by-time attribution). Called from
// writeSessionMeta whenever a session has both a claudeSessionId and account.
const _lastAttrib = new Map();   // a conversation's own id → its line in force: { key, ts }
function recordUsageAttribution(meta, { sockName = null, at = null } = {}) {   // `at`: the instant of the rename a pool's move landed with (B-f8f8): from it on the program may read the new account
  const sid = meta && (meta.claudeSessionId || meta.backendSessionId);
  if (!sid) return;
  let acct = meta.accountId || null;
  if (!acct && meta.valuesNotKnown) return;   // B-a69b: it went into a run whose login nobody has read. The log only appends, and a line with no account IS that machine's own login: the line in force stays
  let pool = null;
  // r3044 (5): THE LIST UNREAD — a session that names an account is NOT recorded (the journal only appends: a line under a key
  // no account owns, a pool's own id, would bill its requests there for good); the next meta write after the read records it
  if (acct && (() => { try { return typeof accounts.held === 'function' ? (accounts.held() || null) : null; } catch { return { code: 'held-unknown' }; } })()) return;
  // A POOLED session bills whatever the pool currently points at — attribute
  // the ledger to the REAL target at record time (attribution is by-time, so
  // a later re-point + re-record moves subsequent requests to the new target).
  // Keep the pool id as a SEPARATE tag (#4): acct stays the real target so
  // per-account and the global sum are correct with NO double-count, while pool
  // lets the Usage window show the total that flowed through each pool.
  // An unresolvable pool target (broken symlink / logged-out member) falls to
  // GLOBAL, never to the pool id itself — else a `type:'pooled'` pseudo-account
  // would surface as a spender in the account dimension (review low-confidence
  // finding). The pool tag is still recorded (pool captured above).
  try {
    if (acct && accounts.get(acct)?.type === 'pooled') {
      pool = acct;
      // Plan C: a session with its OWN link bills that link's target — the
      // live session is looked up by conversation id (the attribution key we
      // were handed) so the per-session choice lands in the ledger; a non-hot pool process (codex) bills the member it HOLDS (reset credits r3 — accounts.poolMemberOfSession).
      let sessKey = null, live = null;
      try { for (const [wid, s2] of activeSessions) if ((s2.claudeSessionId || s2.backendSessionId) === sid && s2._accountId === acct) { sessKey = wid; live = s2; break; } } catch { }
      // B-87fd (3), the cost stage's cure (主开发 r6485): a process not found is asked by its record's key (its sockName names it)
      if (!sessKey && typeof sockName === 'string' && sockName.startsWith('cw-')) sessKey = 'sess-' + sockName.slice('cw-'.length);
      // r6511: THE PROCESS's HOLD FIRST (its live stamp; the session record's held field when the process is not found), then the record
      const stamp = live ? (live._heldPoolMember || null) : ((meta && meta.heldPoolMember) || null);
      const hold = holdOf(acct, stamp);
      if (hold && hold.gone) { holdGoneSaid(sid, stamp); return; }
      const one = hold ? { write: true, id: hold.id } : oneAnswerFor(acct, sessKey);
      if (!one.write) return;   // no line: the one in force stays (the record cannot answer, or the conversation has no member)
      acct = one.id;
    }
  } catch {}
  const attribKey = (acct || '') + '|' + (pool || '');
  const was = _lastAttrib.get(sid); if (was && was.key === attribKey) return;
  const ts = at ? Math.max(at, was ? was.ts + 1 : 0) : Date.now();   // the log goes by time: a line written between a move's rename and its landing would stand for good over one dated before it
  _lastAttrib.set(sid, { key: attribKey, ts });
  // Cap only — never delete-on-kill: kill→resume of the same sid (terminate/
  // resume, billing switch) would re-append a duplicate attribution line.
  if (_lastAttrib.size > 4096) _lastAttrib.delete(_lastAttrib.keys().next().value);
  usageHistory.recordAttribution({ sid, acct, pool, ts });
}

function create(deps) {
  ({ activeSessions, accounts, usageHistory } = deps);
  return { recordUsageAttribution, memberAnswerFor };
}

module.exports = { create };
