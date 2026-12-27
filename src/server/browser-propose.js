'use strict';
/**
 * THE PROPOSAL RUNNER — ORCH (lane browser-propose step 3; the owner, 2026-09-30: the agent PROPOSES the backend
 * switch and the user only presses Approve — D31 stands: nothing switches by itself, a failure is a SUGGESTION and the
 * switch is the user's announced act).
 *
 * A tier-2 `vibespace-browser blocked` claim files ONE proposal on the keeper's claim record (browser-keeper `blocked`);
 * PURE src/browser-switch.js decides its plan, its digest, its words and every transition. THIS module acts:
 *   · SHOWS it — ONE chat card at the claim's position (normalizers.feedProposalCard: a VibeSpace notice keyed by the
 *     claim id, PATCHED IN PLACE on every change, never re-created; a rebuild places it by time from the keeper's record)
 *     and ONE For-you item (origin `browser`) carrying the card's words line for line and the same Approve;
 *   · RUNS APPROVE — exactly the proposal's FROZEN fields, by id + digest (never re-derived from text). lane engine-spi-egress
 *     L3 (主开发's D1): the backend-switch plans (install the anti-bot backend, add the site to its list, switch in place,
 *     a new profile on it) left the core with that backend — such a proposal is `unavailable` from birth (its card says why;
 *     Approve answers 409 proposal_unavailable). L4 brings plan kinds over an engine. What still runs is a site reset (below);
 *   · RUNS REJECT — the card says so; the agent hears it ONCE, at its next navigation to that host (the audit route).
 * Owner-only: the routes refuse an agent's bearer (agent_forbidden) and the PURE step refuses any actor but `user`.
 *
 * LANE SITE-RESET (2026-09-30): the SAME record, card, For-you item and routes carry a second kind — `site-reset` (`sr-…`,
 * the keeper's `proposeSiteReset`): the agent asked to clear ONE site's stored login in a SHARED profile. Its Approve
 * runs exactly the frozen (profile, host) — the profile's browser started if it does not run, the cookies that reach the
 * host and the stored data of its origins cleared through the dialog watch's own socket (`clearSite`), the holders' live
 * views told in one line (`browser-site-reset`), the agent told for free — and nothing else.
 */
const SW = require('../browser-switch.js');
const GO = require('../browser-goes-on.js');
const { partsOf } = require('./browser-goes-on.js');

function create({ keeper, feedCard = null, userTodos = null, sessionKeyFor = null, activeSessions = null,
  tell = null, broadcast = null,
  // lane site-reset: clear ONE site's stored login in a profile's browser (the wiring: the dialog watch's clearSite, the
  // browser started first when it does not run — `onStart` is said on the card) → {ok, cookies, cookieDomains, origins}
  clearSite = null,
  notice = null,   // (key, text, { level, i18n }) → one line on every open page (row B-8656, `lost`)
  log = console, now = () => Date.now() } = {}) {
  if (!keeper) throw new Error('browser-propose: keeper is required');
  /** The live session carrying this claim (its webui id first, else its conversation key). */
  function sessionFor(entry) {
    if (!activeSessions || !entry) return null;
    const sid = entry.sessionId ? String(entry.sessionId) : null;
    if (sid && activeSessions.get(sid)) return { id: sid, s: activeSessions.get(sid) };
    const k = String(entry.browserKey || '').replace(/\.\d+$/, '');
    if (k) for (const [id, s] of activeSessions) if (s && s._browserKey === k) return { id, s };
    return null;
  }
  // ── the card + the For-you item follow every change ──
  function show(entry) {
    // verify r1: a proposal the full claim store had to drop — its For-you item stops offering an Approve that can no
    // longer run (dismissed, said in the journal); the chat card keeps its last words until the next rebuild
    if (entry && entry.dropped) { try { const it = entry.proposal && entry.proposal.itemId && userTodos && typeof userTodos.get === 'function' ? userTodos.get(entry.proposal.itemId) : null; if (it && it.status === 'open') userTodos.setStatus(it.id, 'dismissed', 'browser'); } catch (e) { log.warn?.(`[browser-propose] a dropped proposal's item was not closed — ${e && e.message}`); } return; }
    const block = SW.proposalCardBlock(entry);
    if (!block) return;
    const sess = sessionFor(entry);
    if (sess && typeof feedCard === 'function') { try { feedCard(sess.s, block, { place: !entry.proposal.left }); } catch (e) { log.warn?.(`[browser-propose] card not shown — ${e && e.message}`); } }
    followItem(entry, sess);
    if (typeof broadcast === 'function') { try { broadcast({ type: 'browser-proposal-updated', id: entry.id, state: block.state, outcome: block.outcome, site: block.site, ...(block.left ? { left: true } : {}) }); } catch { /* optional */ } }
    lost(entry);
  }
  /** row B-8656: approved, its conversation left meanwhile, and it failed: no card of it stands in the window any more, and its For-you item stays answered. Every open page is told, once */
  const lostSaid = new Set();
  function lost({ id, proposal: p }) {
    if (p.state !== 'failed' || !p.left || lostSaid.has(id) || typeof notice !== 'function') return; lostSaid.add(id);
    const key = p.kind === 'site-reset' ? "Clearing the site's login failed: {error}" : 'The proposal failed: {error}', error = String((p.outcome && p.outcome.error) || 'failed');
    try { notice(`browser-proposal-failed:${id}`, key.replace('{error}', () => error), { level: 'warn', i18n: { key, params: { error } } }); } catch (e) { const cause = (e && e.code) || 'an error'; log.warn?.(`[browser-propose] ${id}: its failure was not told to the pages (${cause})`); }
  }
  function followItem(entry, sess) {
    const p = entry.proposal;
    if (!userTodos) return;
    try {
      if (!p.itemId) {
        if (!['open', 'unavailable'].includes(p.state)) return;
        const item = SW.proposalInboxItem(entry);
        const key = sess && typeof sessionKeyFor === 'function' ? sessionKeyFor(sess.s, sess.id) : null;
        if (!item || !key) return;
        const r = userTodos.add(key, { ...item, origin: 'browser', by: 'agent', sessionName: sess.s.name || sess.s.webuiName || null });
        if (r && r.id) keeper.noteProposal(entry.id, { itemId: r.id });
        return;
      }
      const it = typeof userTodos.get === 'function' ? userTodos.get(p.itemId) : null;
      if (!it) return;
      // decided ⇒ the item is answered (by the user — the press was theirs); a FAILED run re-opens it (Approve again), but where its conversation was left meanwhile (`lost` says so)
      if ((p.state === 'approved' || p.state === 'rejected' || p.state === 'done') && it.status === 'open') userTodos.setStatus(p.itemId, 'done', 'user');
      else if (p.state === 'over') { if (it.status === 'open') userTodos.setStatus(p.itemId, 'done', 'went-on'); }   // row B-8656: its conversation was left before a person answered
      else if (p.state === 'failed' && !p.left && it.status !== 'open') userTodos.setStatus(p.itemId, 'open', 'user');
    } catch (e) { log.warn?.(`[browser-propose] For-you item not kept in step — ${e && e.message}`); }
  }
  const unsub = typeof keeper.onProposal === 'function' ? keeper.onProposal((entry) => show(entry)) : null;

  const APPROVE_LAND_MS = 20000;   // the census cure: how long an approve's run waits for its approval to land
  // ── the runner ──
  const running = new Map(); // proposal id → the run in flight (ONE per proposal)
  /** THE USER's Approve: the PURE step (actor, state, the digest of the card that was pressed), then the run. */
  function approve(id, { shown = null, by = 'user', pressed = null, act = null } = {}) {   // lane owner-press-attended r3: + the Approve door's PRESS (the tell is attended on it)
    if (running.has(String(id))) return { ok: false, code: 'proposal_state', error: 'this proposal is already running' };
    const st = keeper.stepProposal(id, { event: 'approve', by, shown });
    if (!st.ok) return st;
    // lane lg-store-writes, the census cure ((b)): the run (it clears a site — it cannot be undone) starts over an approval ON DISK —
    // not landed at the bound ⇒ it waits for the landing (bounded); still not on disk ⇒ the proposal fails by name, nothing cleared
    const notYet = () => keeper.stepProposal(id, { event: 'fail', outcome: { code: 'not-on-disk', step: 'starting', error: `the approval is not on disk yet (the storage has not written it) — nothing was cleared${((keeper.proposalEntry?.(id) || {}).proposal || {}).left ? '' : '; approve again once it answers'}` } });
    const go = st.landed === false
      ? (typeof keeper.whenLanded === 'function' ? keeper.whenLanded({ timeoutMs: APPROVE_LAND_MS }) : Promise.resolve({ landed: false })).then((L) => (L && L.landed ? run(st.entry, { pressed, act }) : notYet()))
      : run(st.entry, { pressed, act });   // landed: the run starts in this run, as before
    const job = go.catch((e) => log.warn?.(`[browser-propose] ${id}: the run threw — ${e && e.message}`)).finally(() => running.delete(String(id)));
    running.set(String(id), job);
    return { ok: true, started: true, proposal: SW.proposalCardBlock(st.entry) };
  }
  function reject(id, { by = 'user' } = {}) {
    const st = keeper.stepProposal(id, { event: 'reject', by });
    if (!st.ok) return st;
    log.log?.(`[browser-propose] ${id}: rejected by the user — the agent is told at its next navigation to that site`);
    return { ok: true, proposal: SW.proposalCardBlock(st.entry) };
  }
  async function run(entry, { pressed = null, act = null } = {}) {
    if (entry && entry.proposal && entry.proposal.kind === 'site-reset') return runSiteReset(entry, { pressed, act }); // lane site-reset
    // lane engine-spi-egress L3: no backend-switch plan runs in this version (the step refuses an unavailable proposal first;
    // this is the belt for one that reached here anyway)
    log.warn?.(`[browser-propose] ${entry && entry.id}: this proposal offers nothing to run`);
    return keeper.stepProposal(entry.id, { event: 'fail', outcome: { code: 'proposal_unavailable', step: 'starting', error: 'this proposal offers nothing to run in this version of VibeSpace' } });
  }
  /** lane site-reset: THE USER's Approve of a site-reset proposal — exactly the frozen (profile, host), nothing else. */
  async function runSiteReset(entry, { pressed = null, act = null } = {}) {
    const id = entry.id;
    const p = entry.proposal;
    let step = 'starting';
    const progress = (s) => { step = s; keeper.stepProposal(id, { event: 'progress', progress: { step: s, percent: null } }); };
    const fail = (error, code = 'failed') => {
      log.warn?.(`[browser-propose] ${id}: failed while ${step} — ${error}`);
      return keeper.stepProposal(id, { event: 'fail', outcome: { code, step, error: String(error || 'failed').slice(0, 400) } });
    };
    const label = p.profileLabel || p.profileId;
    try {
      let prof = null; try { prof = typeof keeper.profile === 'function' ? keeper.profile(p.profileId) : null; } catch { prof = null; }
      if (!prof) return fail(`the profile "${label}" is gone — nothing was cleared`, 'profile_gone');
      // the card named how many conversations use the profile — more of them now ⇒ nothing runs (they were not on the card)
      const who = typeof keeper.siteResetHolders === 'function' ? keeper.siteResetHolders(p.profileId) : { holders: p.holders };
      if (Number(who.holders) > Number(p.holders)) return fail(`${who.holders} conversations use "${label}" now — this card said ${p.holders}; nothing was cleared. Ask the agent to ask again for a card that says so, or clear it yourself in the live view`, 'proposal_stale');
      if (typeof clearSite !== 'function') return fail('clearing a site is not wired on this server — nothing was cleared', 'unavailable');
      progress('clear');
      let r;
      try { r = await clearSite(p.profileId, p.site, { onStart: () => progress('start'), act }); } catch (e) { return fail(e && e.message ? e.message : String(e), (e && e.code) || 'clear_failed'); }
      if (!r || !r.ok) return fail(r && r.error ? r.error : 'the browser did not clear it', (r && r.code) || 'clear_failed');
      // the holders' live views: ONE notice line each (the user's own tab, every conversation's view of this profile)
      if (typeof broadcast === 'function') { try { broadcast({ type: 'browser-site-reset', profileId: p.profileId, host: p.site, cookies: r.cookies || 0, at: now() }); } catch { /* optional */ } }
      progress('tell');
      const outcome = { code: 'cleared', cookies: Number(r.cookies) || 0 };
      let told = 'failed';
      const text = SW.approvedText({ ...p, outcome }), left = !!((keeper.proposalEntry(id) || {}).proposal || {}).left;   // (row B-8656: the conversation that asked was left meanwhile: the next one never asked, and is told nothing)
      if (left) told = 'left';
      else if (typeof tell === 'function' && sessionFor(entry)) { try { const t = await tell({ sessionId: entry.sessionId, browserKey: entry.browserKey, text, pressed }); told = (t && t.told) || 'failed'; } catch (e) { log.warn?.(`[browser-propose] ${id}: the agent was not told — ${e && e.message}`); } }
      const done = keeper.stepProposal(id, { event: 'done', outcome: { ...outcome, told } });
      log.log?.(`[browser-propose] ${id}: done — a site's stored login cleared in ${p.profileId} (${outcome.cookies} cookie(s), storage of ${(r.origins || []).length} origin(s)), the agent ${told}`);
      return done;
    } catch (e) { return fail(e && e.message ? e.message : String(e)); }
  }
  /** The agent's navigation to `host`: a proposal of ITS conversation the user REJECTED and it was not told yet ⇒ the one
   *  sentence, and it is told (never again). */
  function rejectionFor({ browserKey, host }) {
    const h = SW.normalizeHost(host);
    if (!h || !browserKey || typeof keeper.proposalsFor !== 'function') return null;
    const hit = keeper.proposalsFor(browserKey).reverse().find((e) => e.proposal.state === 'rejected' && !e.proposal.told && !e.proposal.left && e.proposal.site === h);
    if (!hit) return null;
    const st = keeper.stepProposal(hit.id, { event: 'told' });
    return st.ok ? { id: hit.id, site: h, text: SW.rejectionText(hit.proposal) } : null;
  }
  /** The chat's card source: the conversation's proposals as card blocks. */
  function cardsFor(browserKey) { return typeof keeper.proposalsFor === 'function' ? keeper.proposalsFor(browserKey).map(SW.proposalCardBlock).filter(Boolean) : []; }
  /** A just-filed / repeated claim: its card + For-you item now (the keeper's listener shows a CHANGE; a `same` claim
   *  changed nothing, so it is shown here — the card stays the one card). */
  function filed(result) { if (result && result.proposal && result.claim) { const e = keeper.proposalEntry(result.claim.id); if (e) show(e); } }
  /** lane site-reset step 3: the agent's `site-reset <host>` on a SHARED profile — ONE proposal filed through the keeper
   *  (its card + For-you item follow its change; a duplicate ask shows the same card again). → the agent's answer. */
  function fileSiteReset({ profileId, host, url = '', browserKey = null, sessionId = null } = {}) {
    if (typeof keeper.proposeSiteReset !== 'function') return { ok: false, code: 'shared_profile', error: 'this profile is shared — its site data is cleared only by the user\'s Approve, and no proposal can be filed on this server' };
    const r = keeper.proposeSiteReset({ profileId, host, url, browserKey, sessionId });
    if (!r.ok) return r;
    if (r.duplicate) { const e = keeper.proposalEntry(r.entry.id); if (e) show(e); }
    const p = r.entry.proposal;
    return { ok: true, proposal: { id: r.entry.id, state: p.state, site: p.site, profile: p.profileLabel || p.profileId, holders: p.holders, human: p.human }, duplicate: !!r.duplicate, rejected: !!r.rejected, text: SW.siteResetProposalNext(r) };
  }
  function shutdown() { try { unsub?.(); } catch { /* */ } }
  return { approve, reject, run, rejectionFor, cardsFor, filed, show, fileSiteReset, running: () => [...running.keys()], shutdown };
}

/** lane site-reset: THE clearer a site-reset Approve runs (the wiring and the suites share it): the dialog watch's own socket
 *  on the profile's browser — started first when it does not run (a profile's cookies live in its running Chrome's store;
 *  `onStart` puts that step on the card). → the watch's `clearSite` answer. */
function siteResetClearer({ dialogs, keeper }) {
  return async (profileId, host, { onStart = null, act = null } = {}) => {
    if (!dialogs) return { ok: false, code: 'unavailable', error: 'the page watch is not running on this server' };
    let a = await dialogs.arm(profileId, { budgetMs: 3000 });
    if (!a.ok) {
      try { onStart?.(); } catch { /* the card's step only */ }
      await keeper.start(profileId, { why: 'site reset (the user approved)', act });
      a = await dialogs.arm(profileId, { budgetMs: 5000 });
      if (!a.ok) return { ok: false, code: 'not_watched', error: `the browser started but VibeSpace could not attach to it (${a.error || 'no CDP endpoint'}) — nothing was cleared` };
    }
    return dialogs.clearSite(profileId, { host });
  };
}

/** THE CHAT'S PROPOSAL CARD SOURCE (normalizers.setProposalCardSource: a rebuild / a view-only history places each card by
 *  time) — the keeper's proposal cards (bl- / sr-) and, since int258, the dialog watch's passkey cards (pk-) of the
 *  conversation's browser key; the bindings name a stopped conversation's key. */
function cardSource({ proposals = null, dialogs = null, bindings = null } = {}) {
  return ({ session = null, conversationId = null } = {}) => {
    const { parts } = partsOf({ session, conversationId, bindings });   // (row B-8656: what the one before this one in the window was asked is in that one's chat)
    return parts.flatMap((p) => [...(proposals && typeof proposals.cardsFor === 'function' ? proposals.cardsFor(p.key) : []), ...(dialogs && typeof dialogs.passkeyCards === 'function' ? dialogs.passkeyCards(p.key) : [])].filter((c) => GO.inParts([p], p.key, Number(c.at) || 0)));
  };
}

module.exports = { create, siteResetClearer, cardSource };
