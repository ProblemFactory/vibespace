'use strict';
/**
 * THE OUTBOUND FAMILY of the Channels engine (lane dc-channels-seams, 2026-10-05 — rv-channels-core C11): moved
 * VERBATIM out of channels-engine.js's one `create()` closure. The outbox: the policy driver (propose / compose /
 * proposeReaction, the guards from settings, the honesty line), the decision (approve / reject / withdraw /
 * replace), THE SEND (sendNow / sendReactionNow — an attempt line BEFORE the request, an outcome line after),
 * the receipts and their fate, reconcile, sweepSending / sweepReplaces / expireSweep, the outbox's attachments
 * and the pointer sync. The R4 wake it bills goes through the engine's ONE door (`billedWake`, in `engineCtx`).
 */

const caps = require('../channel-caps.js');
const F = require('../channel-filter.js');
const CR = require('../channel-ref.js');
const P = require('../channel-policy.js');
const { owedOutcome, LIVE_FALLS, fallWhy } = require('../channel-groups.js');   // lane paced-wake-retry: a fall's cause and its words, from the ONE list
const { isPress } = require('../write-origin.js');   // lane owner-press-attended r2: an attended receipt / send rides the door's PRESS (`pressed`)
const ACL = require('../channel-acl.js');
const GM = require('../grant-model.js');   // B-96a4: who shares a Task Group is the grant model's answer
const SB = require('./stored-by.js');   // row B-8e40: a draft's one doer, by what its conversation is called now
// r2268: an «unknown outcome» item's name is derived from its proposal's id (whoever settles the outcome retracts it by it);
// the heal retracts at most HEAL_BOUND items a pass
const UNKNOWN_ITEM_PREFIX = 'outbox-unknown:';
const HEAL_BOUND = 200;
const Drain = require('../channel-drain.js');
const OF = require('../channel-outbox-files.js');
const Plan = require('../channel-upload-plan.js');   // lane channel-upload-retry r2 (F3): the budget a send brings to its adapter (PURE)
const Thr = require('../channel-thread.js');
const Rev = require('../channel-revisions.js');   // lane channels-proposals-recall: a message the store already shows recalled
const { toAgentText: agentText } = require('../peer-text.js');
const { reactionsOf: reactionsRow, threadsOf: threadsRow, ChannelError } = require('../channels/index.js');
const { HOLD_MAX_SEC } = require('../channels/vendor-hold.js');   // lane lark-send-hold: the longest wait a vendor hold can name

/** THE FAMILY'S FACTORY — `engineCtx` is the engine's ONE context object (channels-engine.js, the composition root): every
 *  field this family reads is named in the destructure below (test-architecture §79 pins the list), and what it answers
 *  is merged back into the same object for the engine and the families created after it. */
function create(engineCtx) {
  const {
    agentTitle, agentId, agentEnvelope, INBOX_KEY, i18nKey, INBOX_SOURCE, RESOLVED_BY, serverSetting, registry, now, log, liveSessions, broadcast,
    userTodos, deliver, store, agentsWanted, live, BOOT_ID, adapterRecords, adapterFor, affordable, vendor, effectiveConvCaps, humanNameOf,
    accountsBrief, conversationName, notify, kick, budgetRefusal, outlived, reactionsPerMin, places, markPlaces, vocabularyOf, reactionsFor, offerNow, readWithin,
    threadRefresh, rxBackedOff, rxBackoffRefusal, notePages, noteRxRateLimit, appendSides, react, unreact, refreshConvCaps, track, policyFor,
    policyRequiresReview, authorityCapsFor, healP2, effectiveFor, billedWake, reachFor, groupsOfSession, inheritedOfSession, ownNow = null, readsHere = null, namesNow = null, convFor, stillSees, effectiveForAccount,
    accountScopeGrants, recallMessage, collectWindowMs, CG,
  } = engineCtx;

  // ══════════════════════════════════════════════════════════════════════════
  // P3: OUTBOX · POLICY · AGENT REACH (design §8, §9, §11, §12.3)
  //
  // ONE STORE, TWO SURFACES (§9.2): the inline card in a conversation window
  // and the Outbox window both render `outboxView()`, so they cannot disagree.
  // The "For you" pointer is PER CONVERSATION, without a count in its text
  // (the inbox dedupes by text — that is the idempotence we want), its id
  // persisted on the conversation row (`pendingTodoId`) and retracted by THIS
  // producer the moment the last proposal leaves `awaiting-approval`.
  //
  // MONEY: an approved send to the built-in Agents adapter rides the ladder
  // inside the adapter (peer-message); the RECEIPT rides the ladder from here
  // with `noWake` unless the assignment opted in (decision 8). The audit line
  // carries draftedBy / approvedBy / sentAs / identityMarking and NEVER leaves
  // this instance — the message body carries none of it (§9.5).
  //
  // P4 (§9.4 / §9.5, 2026-09-16) — REAL EXTERNAL SEND, EXACTLY ONCE OR
  // HONESTLY UNKNOWN: `sendNow` stamps `attemptAt` + the WIRE text on the
  // proposal BEFORE the request, hands a two-phase adapter's durable handle
  // (`onHandle`) to the store the moment it exists, and reads a transport
  // failure AFTER the request left (`detail.lost`) as `unknown` — never as
  // `failed`. `reconcile()` is the ONLY way out of `unknown`, asked by a
  // PERSON, gated on the adapter's declared idempotency (`none` cannot be
  // asked). `sweepSending()` turns a `sending` proposal the previous process
  // died on into `unknown` at boot (actor `boot`). THE SENDER HONESTY LINE
  // is OFF by default (`channels.senderHonestyLine`, overridable per adapter
  // record) and appended at send time ONLY for an agent-drafted proposal —
  // the card says so before the approval. A send's `observed` identity
  // (the vendor's own sender_type) is recorded on the adapter row as the
  // §21-item-3 proof, and logged when the declaration is still `unknown`.
  // ══════════════════════════════════════════════════════════════════════════
  const OUTBOX_LIST_CAP = 200;

  /** The guard config from settings — unparseable ⇒ the PURE decision fails closed. */
  function guardsFromSettings() {
    const read = (k) => { try { return serverSetting(k); } catch { return undefined; } };
    const tz = read('channels.offHoursTz');
    return {
      linksReview: read('channels.guardLinksReview') !== false,
      attachmentsReview: read('channels.guardAttachmentsReview') !== false,
      offHours: { enabled: read('channels.guardOffHours') !== false, tz: typeof tz === 'string' ? tz.trim() : '', start: read('channels.offHoursStart') || '09:00', end: read('channels.offHoursEnd') || '18:00' },
    };
  }
  /** THE SENDER HONESTY LINE SWITCH (§9.5, decision 17 as overruled): OFF by
   *  default. The instance setting `channels.senderHonestyLine` is the
   *  default and the adapter record's own `senderHonestyLine` (true / false /
   *  null = follow the instance) overrides it — a per-channel option. */
  function honestyLineFor(rec) {
    // lane webhook-l1-server: `caps.honestyLine: 'never'` — the other side may never learn an agent drafted it (no switch)
    try { if (rec && registry.capsOf(rec.kind).honestyLine === 'never') return false; } catch { }
    if (rec && rec.senderHonestyLine === true) return true;
    if (rec && rec.senderHonestyLine === false) return false;
    let v; try { v = serverSetting('channels.senderHonestyLine'); } catch { v = undefined; }
    return v === true;
  }
  /** THE IDENTITY PROOF (§21 item 3): a real send's `observed` identity —
   *  the vendor's own sender_type — is recorded on the adapter row (the
   *  panel shows it) and, while the declaration is still `unknown`, LOGGED
   *  with the flip it licenses. The declaration itself stays code. */
  async function noteIdentityObserved(rec, as, observed, vendorMessageId = null) {
    if (!rec || !observed || !observed.senderType) return null;
    const c = registry.capsOf(rec.kind);
    const entry = { as: as || null, senderType: String(observed.senderType), at: now(), vendorMessageId: vendorMessageId || null, declared: c.identityMarking };
    await store.adapters.update(() => { rec.identityObserved = entry; });
    if (c.identityMarking === 'unknown') log.log(`[channels] ${rec.id}: IDENTITY PROOF — a real send as '${entry.as}' came back with sender_type='${entry.senderType}' while caps.identityMarking is 'unknown': flip the declaration in src/channels/${rec.kind}.js to ${entry.senderType === 'user' ? "'none'" : "'marked' (recipient-ui)"} with its identityMarkingText`);
    return entry;
  }
  /** What the recipient will see, as STRUCTURE (§9.5) — the card says the words. */
  function identityFor(rec, sendAs) {
    const c = registry.capsOf(rec.kind);
    return { sentAs: sendAs, marking: c.identityMarking, where: c.identityMarkingWhere || null, text: c.identityMarkingText || null };
  }
  /** Which identity a proposal would send as RIGHT NOW: user first, bot as
   *  the fallback (decision 2), or null with the reason when neither is
   *  offered — and then NO proposal is created. */
  function sendIdentityFor(rec, en, t) {
    const c = registry.capsOf(rec.kind);
    const u = caps.offers(c, effectiveConvCaps(rec, en), 'send-as-user', t);
    if (u.offered) return { as: 'user', why: null, userWhy: null };
    const b = caps.offers(c, effectiveConvCaps(rec, en), 'send-as-bot', t);
    if (b.offered) return { as: 'bot', why: null, userWhy: u.why || 'unknown' };
    return { as: null, why: u.why || b.why || 'unknown', userWhy: u.why || 'unknown' };
  }
  function proposalsFor(key = null) {
    const all = Object.values(store.outbox.snapshot().proposals);
    return (key ? all.filter((p) => p.key === key) : all).sort((a, b) => (b.at || 0) - (a.at || 0));
  }
  // ── WHOSE A DRAFT IS NOW (row B-8e40, 主开发 r16934) ──
  // A draft keeps the id its conversation had when it was filed (`draftedBy.id`): the audit, the honesty line and the card's name say who filed it. A resume may give that conversation another id, and the
  // earlier one may be opened again as a conversation of its own. Who may read a draft back, take it back, replace it, have its rest sent or be told what the person decided is asked HERE, of the Task Groups'
  // list of those changes (src/server/stored-by.js doersNow): the conversation that went on, and that one alone. Nothing of the answer is stored, so a change needs no walk over the drafts
  const agentDrafted = (p) => !!(p && p.draftedBy && p.draftedBy.kind === 'agent' && p.draftedBy.id), filedBy = (p) => ({ id: p.draftedBy.id, at: p.at });
  /** each agent's draft of `list` → its drafter now, as doersNow says it. One ask of the list, whatever their number */
  let namesOwed = false;   // somebody was answered «not known just now» (a view told meanwhile names no drafter of now): said when the list reads (draftersKnown)
  function draftersNow(list) { const mine = list.filter(agentDrafted), now = SB.doersNow(namesNow, mine.map(filedBy)); if (now.some((w) => w.unread)) namesOwed = true; return new Map(mine.map((p, i) => [p, now[i]])); }
  const drafterNow = (p) => draftersNow([p]).get(p) || null;
  const drafterIdOf = (p) => { const who = drafterNow(p); return (who && who.id) || null; };
  /** …the drafts of `list` that are the asking conversation's own → { own: [p], unread, unshown: [p] }: `unread` = the list cannot be asked just now, `unshown` = drafts that may be its own, and nothing shows it.
   *  `at`: since when the caller has the id it came with (a verb that waited on the way says when it came in: a change may have landed meanwhile) */
  function ownDrafts(ctx, list, at = now()) {
    if (!ctx || ctx.kind !== 'agent' || !ctx.id) return { own: [], unread: false, unshown: [] };
    return SB.doneBy(namesNow, String(ctx.id), at, list.filter(agentDrafted), filedBy, (p) => stillSees(ctx, p.adapterId, scopeConvOf(p)));
  }
  /** …of one draft, or of an id no draft stands under (null) → 'own' | 'unread' (said of such an id too: whether something stands there is told to nobody) | 'unshown' | '' */
  const whoseDraft = (ctx, p, at = now()) => SB.doneByOne(ownDrafts(ctx, p ? [p] : [], at)), notShownOwn = SB.notShownOwn;
  /** what an agent's list of its own proposals leaves out, in one line; '' = nothing */
  const draftsNoteOf = (w) => (w.unread ? `your proposals are not listed: ${SB.DONE_UNREAD} — ask again then` : w.unshown.length ? `not listed: ${w.unshown.length} proposal(s) that may be yours — ${SB.DONE_UNSHOWN}` : '');
  /** `p` as its drafter now holds it, for a rule that compares ids (channel-policy withdrawVerdict): nobody's where that is not known */
  const asNow = (p) => { if (!agentDrafted(p)) return p; const id = drafterIdOf(p); return id === String(p.draftedBy.id) ? p : { ...p, draftedBy: { ...p.draftedBy, id } }; };
  /** …and a list of them for a rule that only COUNTS (what one drafter's files hold): where it is not known, by the id it was filed under */
  const countedNow = (list) => { const by = draftersNow(list); return list.map((p) => { const who = by.get(p); return who && who.id && who.id !== String(p.draftedBy.id) ? { ...p, draftedBy: { ...p.draftedBy, id: who.id } } : p; }); };
  /** A proposal as the two surfaces read it — plus the identity warning
   *  STRUCTURE for its adapter and its expiry instant. */
  // lane bl-msg B-9b9c (fb-8c0809911d: two conversations each proposed a reply to ONE message, both cards were approved, the contact
  // got it twice): a reply proposal is CROSS-LINKED at propose with every other reply to the same message that is waiting, in flight
  // or sent (`alsoFor`: ids, both ways, at most ALSO_MAX); the view resolves each id's state NOW (`also`), so a card says it, the
  // agent's answer names it, and the card's Approve asks once more while another is still open
  const ALSO_STATES = new Set(['proposed', 'awaiting-approval', 'sending', 'unknown', 'sent']);
  const ALSO_MAX = 8;
  /** lane bl-msg B-da74: «THE REST» of a SENT proposal — the attachment parts that did not land (the vendor refused a file, the
   *  chain stopped), each aligned with its stored file by position; a file the owner approved WITHOUT (`left-out`: the account
   *  carries none) is not the rest. → [{ n, name }] */
  const REST_NEVER = new Set(['left-out', 'too-large']);   // r3: a refused scope or permission can land once granted — only an account that carries no file, or a file over its limit, is no rest
  /** the shoulds (主开发 11:18Z): the rest that HOLDS a proposal's «once» — none when the stamped rest is gone or still 'proposed'. A
   *  rest leaves 'proposed' in the write after its create; every press runs inside onProposal, so no press of this process sits between
   *  those two writes: a 'proposed' rest seen here is one a stop left (it never left, it never sends) → its id | null */
  function restHeldBy(p) { if (!p || !p.restSentAs) return null; const r = store.outbox.snapshot().proposals[p.restSentAs]; return r && r.state !== 'proposed' ? r.id : null; }
  function restOf(p) {
    if (!p || p.state !== 'sent' || p.kind) return [];
    const parts = (p.result && Array.isArray(p.result.parts) ? p.result.parts : []).filter((x) => x && x.part === 'attachment');
    const atts = Array.isArray(p.attachments) ? p.attachments : [];
    const out = [];
    parts.forEach((x, k) => { if (!x.ok && !x.lost && !REST_NEVER.has(x.code) && atts[k] && (!x.name || x.name === atts[k].name)) out.push({ n: k, name: atts[k].name }); });   // r2: a LOST part may have landed (never resent unchecked); a code no retry can cure is no rest
    return out;
  }
  function alsoView(p) {
    if (!Array.isArray(p.alsoFor) || !p.alsoFor.length) return null;
    const all = store.outbox.snapshot().proposals || {};
    const out = p.alsoFor.map((sid) => all[sid]).filter((q) => q && q.id !== p.id && ALSO_STATES.has(q.state))
      .map((q) => ({ id: q.id, state: q.state, at: q.at || null, by: q.draftedBy ? { kind: q.draftedBy.kind, id: q.draftedBy.id || null, name: q.draftedBy.name || null } : null }));
    return out.length ? out : null;
  }
  function proposalView(p, who = null) {   // `who` (row B-8e40) = its drafter now, where a list asked for all of them at once: the page's chip and filter count a draft for the conversation that went on
    const rec = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    const c = rec ? registry.capsOf(rec.kind) : null;
    const { ttlAt } = P.expiryVerdict(p, now());
    // P4: the honesty line the card must show BEFORE the approval (live off
    // the switch while the proposal is pending; the recorded fact after), and
    // whether a lost outcome can be reconciled by the machine at all.
    const pending = p.state === 'proposed' || p.state === 'awaiting-approval' || p.state === 'sending';
    const reactionKind = p.kind === 'reaction';
    const recallKind = p.kind === 'recall';   // lane channels-proposals-recall: no text either; a lost one is checked by ONE read of the message by its id
    // a reaction carries no text, so no sender line; its lost outcome is checked by ONE list call where reactions are listed
    const honestyLine = reactionKind || recallKind ? null : pending ? P.honestyLine({ draftedBy: p.draftedBy, enabled: honestyLineFor(rec) }) : (p.result && p.result.honestyLine ? P.honestyLine({ draftedBy: p.draftedBy, enabled: true }) : null);
    const can = p.state === 'unknown' ? (!c ? { ok: false, code: 'no-adapter', why: 'the adapter no longer exists' } : recallKind ? (caps.recallRowOf(c) ? { ok: true } : { ok: false, code: 'no-idempotency', why: 'this channel no longer declares a recall — only a person can check the platform' }) : reactionKind ? (reactionsRow(c).read === 'list' ? { ok: true } : { ok: false, code: 'no-idempotency', why: 'this channel does not list reactions — only a person can check the platform' }) : P.canReconcile(c)) : null;
    const also = alsoView(p);   // lane bl-msg B-9b9c
    return {
      ...p, ...(p.convId && conversationName(p.adapterId, p.convId) ? { title: conversationName(p.adapterId, p.convId) } : {}),   // B-c127: the conversation's name NOW (a proposal froze its title — or the raw id — when it was drafted)
      ...Object.fromEntries(['drafterGroups', 'drafterInherited'].filter((k) => Array.isArray(p[k])).map((k) => [k, GM.livingOf(p[k])])),   // row B-96a4: a mark (an archived group that only leaves out) is no group to a reader of the card
      ...(also ? { also } : {}),   // lane bl-msg B-9b9c: the other replies to this message, resolved now
      ...(!restHeldBy(p) && !p.attachmentsGoneAt && restOf(p).length ? { restLeft: restOf(p).length } : {}),   // lane bl-msg B-da74: «Send the rest» is offered
      ...(who && who.id && agentDrafted(p) && who.id !== String(p.draftedBy.id) ? { drafterNow: who.id } : who && !who.id && agentDrafted(p) ? { drafterUnsaid: who.unread ? 'unread' : 'not-shown' } : {}),
      adapterLabel: rec ? (rec.label || rec.id) : p.adapterId, identityWarning: c ? caps.identityWarning(c) : null, ttlAt, canDecide: p.state === 'awaiting-approval',
      // lane bl-mail (fb-5c2d190c69, 主开发 r6017): a channel whose ROW says its text goes plain, and a text holding Markdown marks —
      // the marks, for the agent's answer and the approval card (they reach the reader as typed); never by an adapter's name
      ...(() => { const pt = c && !reactionKind && !recallKind ? caps.plainTextNote(c, p.text) : null; return pt ? { plainText: pt } : {}; })(),
      convKind: (p.key && store.index.live()[p.key] && store.index.live()[p.key].kind) || null,
      // lane lark-upload-preflight: an awaiting card whose files this account cannot carry WARNS on the chip and its
      // Approve says "Send without the file" (the digest covers it — a card drawn before the change approves nothing)
      ...(() => {
        const fb = rec && p.state === 'awaiting-approval' && P.storedAttachments(p).length ? filesBlockedOf(filesOfferFor(rec, p.key && store.index.live()[p.key] ? effectiveConvCaps(rec, store.index.live()[p.key]) : null)) : null;
        if (fb) return { filesBlocked: fb };
        // B-09d2 follow-up (verdict 05:26Z, as if a must): a proposal stored BEFORE the submit check — files with a placement
        // the row's files may not take — wears the same door («Send without the file»), its own words on the card
        const c1 = rec && p.state === 'awaiting-approval' && P.storedAttachments(p).length ? registry.capsOf(rec.kind) : null, pl = c1 ? P.placementOf(p) : null;
        return c1 && pl && !P.filePlacementsOf(c1).includes(pl) ? { filesBlocked: { why: 'with-files', requiredScopes: [] } } : {};
      })(),   // B-f467: the Outbox row draws the conversation's own avatar (a mail thread = the mail glyph)
      // r3: how many agents approving this WAKES (a billed turn each) — the
      // card says it and echoes it with the Approve (`expectWakes`)
      wakes: !reactionKind && !recallKind && sendStartsTurn(rec) ? 1 : 0,
      honestyLine, canReconcile: !!(can && can.ok), reconcileWhy: can && !can.ok ? can.why : null, reconcileWhyCode: can && !can.ok ? (can.code || null) : null,
      // THE OUTCOME AS STRUCTURE (a3 i18n): `p.reason` stays the English
      // contract string agents read; the card words `outcome` in its language.
      outcome: P.outcomeOf(p),
      // 2026-09-28: WHERE A REPLY LANDS — the placement read through its alias (a proposal stored before the enum
      // carries `inThread` / `replyTo` only), and its words for the agent's CLI (the card words it in its language)
      ...(P.placementOf(p) ? { placement: P.placementOf(p), placementText: P.placementWords(P.placementOf(p)) } : {}),
    };
  }
  /**
   * THE DRAFTER'S VIEW OF ITS OWN PROPOSAL (lane channel-threads verify r2, IDENTITY). While the agent still sees the
   * proposal's conversation (the ACCOUNT, for a composed message) = `proposalView`; once the owner removed its access =
   * the FATE only — id, kind, state, when, the ids it named itself — and nothing the conversation produced: no title,
   * no quote, no vendor message / thread id minted after the revoke, no reason's words, no receipt facts. `status`,
   * `withdraw` / `--replaces` and the draft verbs answer through it; the receipt's ladder block says the same
   * (`P.withheldReceiptLine`). A user caller sees everything.
   */
  const scopeConvOf = (p) => (p && !p.compose && p.convId ? p.convId : null);
  function agentProposalView(ctx, p) {
    if (!p) return p;
    const v = agentProposalViewRaw(ctx, p);
    return ctx && ctx.kind === 'agent' ? agentIdsOf(v) : v;   // verify r3 F6: an AGENT's view carries its ids as line pieces (the user's window keeps them as they are)
  }
  /** the drafter's view (whole while it still sees, else the fate) — its two lines are test-channels-engine's control pins, kept verbatim */
  function agentProposalViewRaw(ctx, p) {
    if (!ctx || ctx.kind !== 'agent' || stillSees(ctx, p.adapterId, scopeConvOf(p))) return proposalView(p);
    return withheldProposal(p);
  }
  /** verify r3 F6: the ids a proposal's AGENT view carries — the target conversation, its thread, the answered message, the
   *  sent message's vendor id (the receipt), a reaction's message + its quote's author (a name, else an id) — as line pieces */
  /** B-82c2: a proposal's mention decision as the DRAFTER reads it — per name, notified, plain words, or not looked up and why; every name
   *  a member's (text a peer wrote) through the belt as a line piece; the vendor's ids never leave the engine. */
  const agentPrepared = (pr) => { const names = (v) => (Array.isArray(v) ? v : []).slice(0, 50).map((n) => agentText(String(n == null ? '' : n), { kind: 'line', max: 100 })); return { notifies: names(pr.notifies), plain: names(pr.plain), open: names(pr.open), over: names(pr.over), unchecked: names(pr.unchecked), everyone: pr.everyone === true, openWhy: typeof pr.openWhy === 'string' ? pr.openWhy : null, uncheckedWhy: typeof pr.uncheckedWhy === 'string' ? pr.uncheckedWhy : null, unread: Number.isInteger(pr.unread) ? pr.unread : 0 }; };
  function agentIdsOf(v) {
    if (!v || typeof v !== 'object') return v;
    const out = { ...v, convId: agentId(v.convId), threadKey: agentId(v.threadKey), replyTo: agentId(v.replyTo) };
    // lane bl-msg B-9b9c: an agent reads the other replies to its message by id and state — whether one has its proposal's own drafter
    // (`mine`) or the person (`byUser`), never another conversation's name; the raw ids list stays the engine's
    delete out.alsoFor;
    if (Array.isArray(v.also)) { const all = store.outbox.snapshot().proposals, by = draftersNow([v, ...v.also.map((a) => all[a.id]).filter(Boolean)]), me = by.get(v), mineOf = (q) => (!q || !me ? false : q.id && me.id ? q.id === me.id : null); out.also = v.also.map((a) => ({ id: a.id, state: a.state, mine: mineOf(by.get(all[a.id])), byUser: !!(a.by && a.by.kind === 'user') })); }   // row B-8e40: by what both are called now; null = that is not known
    if (v.replyEnvelope && typeof v.replyEnvelope === 'object') out.replyEnvelope = agentEnvelope(v.replyEnvelope);   // B-a085: the recipients the agent's CLI prints
    if (v.receipt && typeof v.receipt === 'object') out.receipt = { ...v.receipt, vendorMessageId: agentId(v.receipt.vendorMessageId) };
    if (v.prepared && typeof v.prepared === 'object') out.prepared = agentPrepared(v.prepared);   // B-82c2: who it notifies, per name — the names through the belt, no id
    if (v.reaction && typeof v.reaction === 'object') out.reaction = { ...v.reaction, msg: agentId(v.reaction.msg), ...(v.reaction.quote && typeof v.reaction.quote === 'object' ? { quote: { ...v.reaction.quote, author: agentText(v.reaction.quote.author, { kind: 'line', max: 200 }) } } : {}) };
    // lane channels-proposals-recall: the message a recall takes back, and its quote (the user's own words — still through the belt)
    if (v.recall && typeof v.recall === 'object') out.recall = { ...v.recall, msg: agentId(v.recall.msg), ...(v.recall.quote && typeof v.recall.quote === 'object' ? { quote: { author: agentText(v.recall.quote.author, { kind: 'line', max: 200 }), text: agentText(v.recall.quote.text, { kind: 'line', max: 200 }) } } : {}) };
    return out;
  }
  const ACCESS_UNREAD_NOTE = `whether you still have access there is not known yet: ${GM.READING_WORDS}`;   // row B-96a4
  function withheldProposal(p) {
    const unread = receiptWaits(p);   // row B-96a4: a read still to come decides whether its drafter sees it: «not known yet», never «no longer»
    return {
      id: p.id, kind: p.kind || 'message', state: p.state, at: p.at || null, updatedAt: p.updatedAt || null,
      adapterId: p.adapterId, convId: p.convId || null, title: null, draftedBy: p.draftedBy || null,
      ...(unread ? { accessUnread: true, note: ACCESS_UNREAD_NOTE } : { accessRemoved: true, note: P.ACCESS_REMOVED_NOTE }),
      receipt: p.receipt ? { proposalId: p.id, status: p.receipt.status, ...(p.kind === 'reaction' || p.kind === 'recall' ? { kind: p.kind } : {}), withheld: true } : null,
      ...(p.kind === 'reaction' && p.reaction ? { reaction: { msg: p.reaction.msg, key: p.reaction.key, op: p.reaction.op, glyph: p.reaction.glyph || null } } : {}),
      ...(p.kind === 'recall' && p.recall ? { recall: { msg: p.recall.msg } } : {}),   // lane channels-proposals-recall: the id it named itself, never the quote
    };
  }
  /** The drafter's Task Groups AT DRAFT TIME (`drafterGroups`, beside `draftedBy` — whose shape the audit and the
   *  withdraw verdicts read): what a receipt judges reach by when the drafter's session is not live at the decision. */
  // …and ITS OWN MARK when they were read while Task Groups were held (`drafterGroupsUnreadable`): unknown for good, never «no
  // group» once the store reads (the follow-owed read's MUST)
  // row B-96a4: OVER THE BOUND A LIST IS UNKNOWN, never cut: the group past the cut could be the one a grant leaves out. The road above is
  // kept beside it, cut as before: nobody judges by it (GM.groupsAsNow walks it again)
  const GROUPS_KEPT_MAX = 200;   // the archived groups that leave the conversation out stand in it too, and nobody tidies those away
  const drafterGroupsOf = (ctx) => (ctx && ctx.kind === 'agent' && Array.isArray(ctx.groups) ? { ...(ctx.groups.length ? { drafterGroups: ctx.groups.map(String).slice(0, GROUPS_KEPT_MAX) } : {}), ...(Array.isArray(ctx.inheritedGroups) && ctx.inheritedGroups.length ? { drafterInherited: ctx.inheritedGroups.map(String).slice(0, GROUPS_KEPT_MAX) } : {}), ...(ctx.groupsUnreadable === true || ctx.groups.length > GROUPS_KEPT_MAX ? { drafterGroupsUnreadable: true } : {}) } : {});   // lane lg-group-parents U3c: + the drafter's lineage at draft time
  /** Does the DRAFTER of `p` still see where it drafted? — the receipt's question (no route principal at hand: the
   *  agent's own grants + its groups' — the LIVE session's, else the ones recorded at draft time: a group-granted
   *  drafter whose session ended before the decision still sees, and hears its receipt whole). A built-in Agents
   *  conversation's reach is msg-acl, which only the agent route can judge (`msgLevelFor`) — not withheld here. */
  function drafterSees(p, who = drafterNow(p)) {
    const d = p && p.draftedBy;
    if (!d || d.kind !== 'agent' || !d.id) return true;
    const cid = String((who && who.id) || d.id);   // row B-8e40: by the rows of the id it has now, for they moved there with it
    const rec = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    try { if (rec && registry.get(rec.kind).reach === 'msg-acl') return true; } catch { }   // lane webhook-l1-server: the declared reach source
    let live = null;
    try { live = (liveSessions() || []).find((x) => x && x.cid === cid) || null; } catch { live = null; }
    // a list recorded while Task Groups were held keeps its mark while the drafter is STOPPED (a stopped conversation's membership cannot
    // be read through the live rule — groupsOfSession answers [] for it); live, its live groups judge
    const kept = live ? null : GM.groupsAsNow(ownNow, p.drafterGroups, p.drafterInherited || [], cid);   // row B-96a4: the recorded own groups as they are NOW (one archived since then only leaves out)
    const groups = live ? (Array.isArray(live.groups) ? live.groups.slice() : []) : kept.ids;
    const inheritedGroups = live ? (Array.isArray(live.inherited) ? live.inherited.slice() : []) : kept.inherited;   // lane lg-group-parents U3c
    return stillSees({ kind: 'agent', id: cid, name: d.name || null, groups, inheritedGroups, ...((!live && (p.drafterGroupsUnreadable === true || kept.unreadable)) || (live && (live.inherited === null || live.groupsUnread === true)) ? { groupsUnreadable: true } : {}), ...require('./groups-hold.js').fact(), msgLevelFor: () => 'none' }, p.adapterId, scopeConvOf(p));   // the hold rides EVERY group list — read now or recorded (主开发 05:42Z (3): an ended drafter's recorded groups were refused while held at the base)
  }
  /**
   * WHAT WAITS IN AN AGENT'S NEXT-TURN STASH IS RE-JUDGED WHEN IT IS READ (lane channel-threads verify r3, IDENTITY —
   * reproduced over this engine, the real stash (conversation-deliver) and the real injection (agent-routes
   * drainStashUnderCap)): a watcher's held wake — the message text —, a proposal's receipt — the title, the vendor id —
   * and a reaction digest were filed for the agent's next turn while it had access; the owner removed its access; `read`
   * answered the uniform not-found and the agent's next prompt drained all three WHOLE. Every entry this engine files
   * carries `about` = {keys: [the conversations its words came from], account: <adapterId> for a composed message's
   * receipt, groups: [the recipient's Task Groups when it was filed]}, and the ladder asks THIS gate at every read of the
   * queue (`registerStashGate`): the recipient still sees every key (its own grants + its groups' — the LIVE session's,
   * else the recorded ones, the `drafterSees` rule; a built-in Agents conversation is msg-acl's, judged at the route) ⇒
   * kept; otherwise a receipt keeps its FATE (`P.withheldReceiptLine` — its card still tracks it by `ref`) and anything
   * else is withheld whole (dropped, never delivered, said in the log). An unreadable `about` withholds (fail closed).
   */
  const STASH_ABOUT_KEYS_MAX = 64;
  const HELD_STASH_TEXT = 'A VibeSpace notification waiting for this conversation was held back — Task Groups could not be read, so whether it still reaches you was unknown.';
  const msgAclAccount = (adapterId) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null; try { return !!(rec && registry.get(rec.kind).reach === 'msg-acl'); } catch { return false; } };
  // `wake` (lane owner-press-attended r2): the entry IS a refused wake's block — the one a hand-over may answer the
  // conversation's «last wake held» with (a recall note or a judged-skip line about the same key is not)
  // `handed` (主开发 r15483 (3) / r15673): the conversations of `keys` whose MESSAGES stand in the entry's text — taken, it marks those read and no
  // other (a digest counts the ones past its bound; a block may say only «N older elided»). The gate judges `keys` whole. Filed as `shows`, PLACES in
  // `keys`, never a second list of ids: `about` has a byte bound, and one past it withholds the words themselves. The keys are cut at
  // STASH_ABOUT_KEYS_MAX and the shown ones are looked for inside that cut: one past it carries no mark. Absent: no mark
  // `groups` read here while Task Groups are held (or handed with `groupsUnreadable`: a drafter's list recorded then) carry the
  // mark — the gate judges them UNKNOWN, never «in no group» (the follow-owed read's MUST)
  const stashAbout = ({ keys = [], account = null, cid = null, groups = null, inherited = null, groupsUnreadable = false, wake = false, handed = null } = {}) => {
    let g = groups;
    const unread = groupsUnreadable === true || (!Array.isArray(g) && require('./groups-hold.js').held());
    if (!Array.isArray(g)) g = cid ? groupsOfSession(String(cid)) : [];
    let ih = inherited;   // lane lg-group-parents U3c: the recipient's lineage when it was filed (beside its groups)
    if (!Array.isArray(ih)) ih = (cid && typeof inheritedOfSession === 'function' ? inheritedOfSession(String(cid)) : null) || [];   // row B-96a4: null = the groups above could not be read; the judgment walks them again (groupsAsNow)
    const named = [...new Set((keys || []).filter(Boolean).map(String))].slice(0, STASH_ABOUT_KEYS_MAX);
    const places = [...new Set((handed || []).map((k) => named.indexOf(String(k))))].filter((i) => i >= 0);
    return { ...(unread || g.length > GROUPS_KEPT_MAX ? { groupsUnreadable: true } : {}), keys: named, ...(account ? { account: String(account) } : {}), groups: g.map(String).slice(0, GROUPS_KEPT_MAX), ...(ih.length ? { inherited: ih.map(String).slice(0, GROUPS_KEPT_MAX) } : {}), ...(wake === true ? { wake: true } : {}), ...(places.length ? { shows: places } : {}) };
  };
  // `memo` = ONE read of one queue (the ladder hands a fresh Map per pass): the live session is looked up once, and a
  // (groups, key) verdict is asked once — a 30-entry stash read is one roster lookup + one reach per distinct key
  function stashGate(cid, entry, memo = null) {
    if (!entry || (entry.source !== 'channel' && entry.source !== 'channel-receipt')) return null;
    if (store.wallHeld && store.wallHeld('stashGate')) return { keep: true };   // B-f276 wall (主开发 r520): its reach cannot be judged now — kept, neither delivered nor changed
    if (CG && typeof CG.unread === 'function' && CG.unread()) return { keep: true };   // r3059 wall: the grants unread — the reach is unknown, never «it no longer reaches the channel»: kept, neither delivered nor changed
    const a = entry.about;
    if (!a || typeof a !== 'object') return null;
    const M = memo instanceof Map ? memo : new Map();
    let sees = !a.oversize && ((Array.isArray(a.keys) && a.keys.length > 0) || !!a.account) && !(Array.isArray(a.keys) && a.keys.length > STASH_ABOUT_KEYS_MAX);
    if (sees) {
      if (!M.has('live')) { let live = null; try { live = (liveSessions() || []).find((x) => x && x.cid === String(cid)) || null; } catch { live = null; } M.set('live', live); }
      const live = M.get('live');
      // a list recorded while held keeps its mark while the recipient is STOPPED (no live membership to read); live, its live groups judge
      const kept = live ? null : GM.groupsAsNow(ownNow, a.groups, a.inherited || [], cid);   // row B-96a4: as `drafterSees`
      const groups = live ? (Array.isArray(live.groups) ? live.groups.slice() : []) : kept.ids;
      const inheritedGroups = live ? (Array.isArray(live.inherited) ? live.inherited.slice() : []) : kept.inherited;   // lane lg-group-parents U3c
      const ctx = { kind: 'agent', id: String(cid), name: null, groups, inheritedGroups, ...((!live && (a.groupsUnreadable === true || kept.unreadable)) || (live && (live.inherited === null || live.groupsUnread === true)) ? { groupsUnreadable: true } : {}), ...require('./groups-hold.js').fact(), msgLevelFor: () => 'none' };   // the hold rides EVERY group list — read now or recorded (主开发 05:42Z (3))
      const gkOf = (c) => `${c.groupsUnreadable === true ? '?' : ''}${c.groups.join('\u0000')}` + '\u0002' + c.inheritedGroups.join('\u0000');   // the mark is part of the answer (the delta read: a marked and an unmarked entry shared a verdict)
      const seesKey = (c, adapterId, convId) => {
        const mk = `${gkOf(c)}\u0001${adapterId}\u0001${convId === null ? '' : convId}`;
        if (!M.has(mk)) M.set(mk, msgAclAccount(adapterId) || stillSees(c, adapterId, convId));
        return M.get(mk);
      };
      const seesAll = (c) => {
        for (const k of Array.isArray(a.keys) ? a.keys.map(String) : []) { const i = k.indexOf('/'); if (i <= 0 || !seesKey(c, k.slice(0, i), k.slice(i + 1))) return false; }
        return !a.account || seesKey(c, String(a.account), null);
      };
      sees = seesAll(ctx);
      // UNKNOWN, never a drop (the follow-owed read: B-55dc's law): refused only because the groups are unknown (held now, or
      // recorded while held) ⇒ the entry is said as HELD BACK — its words withheld, the reason true — never deleted in silence
      // (the delta read: «refused only by the unknown» tested one way missed access that comes THROUGH a group — with the groups
      // unknown, any refusal is unknown: said as held back, its words withheld)
      // row B-96a4: …and where a read is still to come (the live list's, or one group's folder where the refusal waits on it: without it the conversation would
      // see it) the entry is KEPT as it is, its words with it, and judged again at the next read of the stash; the words that say «held back» take its own away for good
      const receipt = entry.source === 'channel-receipt' && entry.ref, toCome = !!live && (live.groupsUnread === true || live.inherited === null) && require('./groups-hold.js').fact().groupsUnreadable !== true, ends = toCome || ctx.groupsUnreadable === true || ![groups, inheritedGroups].some(GM.stillReading) ? [] : GM.readEnds(groups, inheritedGroups, readsHere);
      // (GM.readEnds: a group that lets it in counts as one that leaves it out does); a receipt as well: its withheld line, «you no longer have access», would be untrue and take the place of the real one
      if (!sees && (toCome || !ends || ends.some((end) => seesAll({ ...ctx, groups: end.own, inheritedGroups: end.above })))) return { keep: true, reading: true };
      if (!sees && !receipt && ctx.groupsUnreadable === true) return { text: HELD_STASH_TEXT };
    }
    if (sees) return null;
    if (entry.source === 'channel-receipt' && entry.ref) {
      const p = store.outbox.snapshot().proposals[String(entry.ref)] || null;
      const rc = p && p.receipt ? { ...p.receipt, proposalId: p.id } : { proposalId: String(entry.ref).slice(0, 80), status: (p && p.state) || 'decided', ...(p && p.kind === 'reaction' ? { kind: 'reaction' } : {}) };
      return { text: P.withheldReceiptLine(rc), fromName: 'Channels · Outbox' };
    }
    return { drop: true };
  }
  /** What a proposal's receipt says it is about, for its drafter. */
  const receiptAbout = (cur, cid, live) => stashAbout({ keys: cur.convId ? [`${cur.adapterId}/${cur.convId}`] : [], account: cur.convId ? null : cur.adapterId, cid, groups: live ? null : (Array.isArray(cur.drafterGroups) ? cur.drafterGroups : []), inherited: live ? null : (Array.isArray(cur.drafterInherited) ? cur.drafterInherited : []), groupsUnreadable: !live && cur.drafterGroupsUnreadable === true });
  /** row B-96a4: does a read still to come decide whether the drafter still sees where it drafted? The one gate its receipt waits behind says so. While it
   *  does, neither the receipt's words nor «you no longer have access» can be said: the receipt waits whole, and nobody is woken for it. */
  function receiptWaits(p) {
    if (!agentDrafted(p)) return false;
    const who = drafterNow(p); if (who.unread) return true;   // row B-8e40: whose rows say it is not known either
    const cid = who.id || String(p.draftedBy.id);
    let live = false;
    try { live = (liveSessions() || []).some((x) => x && x.cid === cid); } catch { live = false; }
    const v = stashGate(cid, { source: 'channel-receipt', ref: p.id, about: receiptAbout(p, cid, live) });
    return !!v && v.reading === true;
  }
  /** lane chat-proposal-card: THE CHAT'S READ (`ids` = the proposals its call rows filed, the witness's touches) — each
   *  only while its DRAFTER still sees where it was filed (`drafterSees`, the receipt's rule): a conversation whose agent
   *  is no longer admitted to the channel never draws the card. ONE record, three places: the same `proposalView`. */
  const CHAT_IDS_MAX = 100;
  function outboxView({ key = null, limit = OUTBOX_LIST_CAP, ids = null, id = null } = {}) {
    // B-3dc8 U1b (主开发 r6400 item 17): ONE proposal by its id, by the OWNER's rule — the view the Outbox window draws (no drafterSees:
    // the owner may approve a draft whose drafter lost the conversation), for the one-card page's single read
    // r6481 (g): own entries only (an id that is a built-in name answers not-found)
    if (id !== null && id !== undefined) { const byId = store.outbox.snapshot().proposals, one = Object.prototype.hasOwnProperty.call(byId, String(id)) ? byId[String(id)] : null; return { proposals: one ? [proposalView(one, drafterNow(one))] : [], at: now() }; }
    const snap = Array.isArray(ids) ? store.outbox.snapshot().proposals : null;
    const asked = snap ? [...new Set(ids.map(String))].slice(0, CHAT_IDS_MAX).map((id) => snap[id]).filter(Boolean) : proposalsFor(key).slice(0, Math.max(1, limit)), who = draftersNow(asked);
    const list = (snap ? asked.filter((p) => drafterSees(p, who.get(p) || null)) : asked).map((p) => proposalView(p, who.get(p)));
    const all = proposalsFor();
    return {
      proposals: list,
      accounts: accountsBrief(),   // B-f467: the rows' account badges (a hue is a function of the whole list — B-5fe1)
      awaitingTotal: all.filter((p) => p.state === 'awaiting-approval').length,
      unknownTotal: all.filter((p) => p.state === 'unknown').length,
      at: now(),
    };
  }
  function notifyOutbox(changed = []) {
    try { broadcast({ type: 'channel-outbox-updated', changed, outbox: outboxView() }); } catch (err) { console.warn('[channels] outbox broadcast failed:', err && err.message); }
  }
  /** ONE state change, through the PURE table. Mutates the LIVE proposal
   *  inside the outbox's serialized door; refuses (never throws) with the
   *  table's own reason. */
  /** `unless(p)` (2026-09-27 verify): a guard asked INSIDE the store's
   *  serialized write, at apply time — the TTL sweep's "is a replace holding
   *  this id" question. Asked before the write it raced the hold: the sweep
   *  took its due list, a replace of one of them passed its own check and
   *  made the new draft while the sweep was busy with an earlier proposal,
   *  and the sweep's write then landed BETWEEN the replace's check and its
   *  withdrawal — an "EXPIRED unapproved" receipt for a draft the agent had
   *  just replaced. The hold is set synchronously when the replace is called,
   *  so at apply time it is either visible (skip) or the replace's check will
   *  read this write (refused before anything is made). */
  async function transition(id, to, by, patch = null, { unless = null, unlessWhy = null } = {}) {
    let verdict = { ok: false, why: 'no such proposal' }, linkedOf = null;
    await store.outbox.update((ob) => {
      const p = ob.proposals[id];
      if (!p) return;
      if (typeof unless === 'function' && unlessWhy && unless(p)) { verdict = { ok: false, why: unlessWhy, changed: true }; return; }   // round wke4s5jp9 (4): the press that waited, refused by its own words
      if (typeof unless === 'function' && unless(p)) { verdict = { ok: false, why: 'held: a replace of this proposal is in flight', held: true }; return; }
      verdict = P.canTransition(p.state, to, by);
      if (!verdict.ok) return;
      const t = now();
      p.state = to; p.updatedAt = t;
      if (to === 'awaiting-approval') p.awaitingSince = t;
      if (!Array.isArray(p.history)) p.history = [];
      p.history.push({ state: to, at: t, by });
      if (Array.isArray(p.alsoFor) && p.alsoFor.length) linkedOf = p.alsoFor.slice();
      if (p.restOf && (OF.UNSENT_ENDS.includes(to) || to === 'failed')) { const q0 = ob.proposals[p.restOf]; if (q0 && q0.restSentAs === id) { delete q0.restSentAs; linkedOf = [...(linkedOf || []), q0.id]; } }   // lane bl-msg B-da74 r2: the rest did not land — its original offers it again   // lane bl-msg B-9b9c r2 (B4): its linked cards redraw on every move
      if (patch) patch(p, t);
      if (OF.UNSENT_ENDS.includes(to) && P.storedAttachments(p).length) p.attachmentsGoneAt = t;
    });
    // design 005 §2.B retention: an UNSENT end (rejected / withdrawn / expired) takes the proposal's files at once
    if (verdict.ok && linkedOf) { try { notifyOutbox(linkedOf); } catch { } }
    if (verdict.ok && OF.UNSENT_ENDS.includes(to) && !(await OF.remove(store.dir, id))) log.warn(`[channels] ${id}: its attachments could not be removed now — the sweep tries again`);
    return verdict;
  }
  /** One audit line of a proposal's step, taken as the proposal stands at the ask. B-574d (主开发 r15483): WAITED for — written before the
   *  step is said, and an ATTEMPT line before its request leaves; `waited: false` = what the system does by itself (a hold, a 24-hour end, a
   *  receipt's wake that could not go): its place in the file's order, nobody waits. A line the disk refuses is owed, the step goes on: the
   *  proposal's own state, on disk before it, is what lets anything leave. */
  async function auditOutbox(p, op, extra = {}, { waited = true } = {}) {
    let line;
    try {
      line = {
        kind: 'outbox', op, proposalId: p.id, adapterId: p.adapterId, convId: p.convId, state: p.state,
        draftedBy: p.draftedBy, approvedBy: p.approvedBy || null, sentAs: (p.result && p.result.sentAs) || p.sendAs || null,
        identityMarking: p.identity ? p.identity.marking : null, edited: !!p.edited, ...extra,
      };
    } catch (err) { log.warn(`[channels] outbox audit failed: ${(err && err.message) || err}`); return; }
    if (waited) await store.audit(line); else store.auditLater(line);
  }
  /**
   * PROPOSE (§9.1). `ctx` is the caller's principal — an agent's
   * `{kind:'agent', id, name, groups, msgLevelFor}` resolved by the route
   * BEFORE this is asked, or `{kind:'user'}` from the composer. On a
   * conversation where no identity is offered the answer is the typed
   * `send-not-available` and NOTHING is created (§4).
   *
   * THE OWNER'S OWN MESSAGE (design §22, 2.369.159 — "an IM, not a feed"):
   * `input.direct === true` from the USER (the composer's Send, `POST …/send`)
   * skips the policy and its guards — the owner's own words go out at once,
   * AS THE OWNER, the way a message typed into the platform's own client
   * would. It still rides the whole outbox machinery (the record, the audit
   * attempt/outcome, the lost-answer `unknown` that is never re-sent); only
   * `sendAs:'user'` qualifies (a bot identity is not the owner speaking — that
   * conversation answers `send-not-available` with the send-as-user reason,
   * and the composer offers the proposal path instead). An AGENT's `direct`
   * is ignored: agent drafts are what the policy exists for.
   */
  /** Does a send on this record START A BILLED TURN? The adapter MODULE
   *  declares it (`sendStartsTurn` — the built-in Agents adapter's send is a
   *  wake through the delivery ladder), never its id (r3). */
  function sendStartsTurn(rec) { try { return !!(rec && registry.get(rec.kind).sendStartsTurn); } catch { return false; } }
  /**
   * THE WAKE GATE of a send that starts a turn (r3 — the side doors r2 left
   * beside the group routes). `n` = the wakes the act causes NOW (0 or 1).
   * `consent(n)` first (the owner's echo: a caller that never saw the
   * preview cannot wake — `wake-count-mismatch`, with `wakes`), then
   * `mayWake(convId)` (THE groups engine's pacer — one ledger for every owner
   * route, handed in only when auth is off; an agent route hands its own):
   * a floored send is `rate-floor` and NOTHING moves. `{ok:true, granted}`
   * — a granted slot is refunded when the send did not go out.
   */
  function wakeGate(convId, n, { consent = null, mayWake = null } = {}) {
    if (!n) return { ok: true, granted: false };
    if (typeof consent === 'function') {
      const v = consent(n);
      if (!(v === true || (v && v.ok === true))) return { ok: false, code: (v && v.code) || 'wake-count-mismatch', error: (v && v.error) || 'the wake was not confirmed', wakes: n };
    }
    if (typeof mayWake !== 'function') return { ok: true, granted: false };
    const pace = mayWake(convId);
    if (pace !== true) {
      const reason = String((pace && (pace.rule || pace.reason)) || 'rate floor');   // the rule alone: this send moved nothing, so no wake is owed — «send again»
      return { ok: false, code: 'rate-floor', error: `${reason} — nothing was sent (send again once the floor passes, or post in a group: that reaches them on their next turn, free)`, why: (pace && pace.why) || null, wakes: n };
    }
    return { ok: true, granted: true };
  }
  /** The proposals whose adapter send was CALLED (r4): set right before
   *  `adapter.send`, cleared when sendNow returns — an entry that survives
   *  is a sendNow that THREW after the request may have left. */
  const sendLeft = new Set();
  /**
   * Give a granted wake slot back when the send did not go out. `threw`
   * (r4): the act threw between the grant and its outcome (a blocked store's
   * 503, an EACCES/ENOSPC write) — a proposal that never reached its adapter
   * returns the PAIR and the sender's minute (nothing reached the
   * authorizer, so it was not an attempt: the retry is sent, never a 429
   * blaming a wake that never happened); one whose request may have LEFT
   * keeps the whole slot. Without a throw: `sent`/`unknown` keep the slot,
   * anything else (a refusal) returns the pair and keeps the attempt.
   */
  function wakeRefundIfUnsent(gate, guards, convId, id, { threw = false } = {}) {
    const left = id ? sendLeft.has(id) : false;
    if (threw && id) sendLeft.delete(id);
    if (!gate || !gate.granted || !guards || typeof guards.mayWake !== 'function' || typeof guards.mayWake.refund !== 'function') return;
    const p = id ? store.outbox.snapshot().proposals[id] : null;
    // `unknown` keeps the slot: the request LEFT, the turn may be running
    if (p && (p.state === 'sent' || p.state === 'unknown')) return;
    if (threw && left && !(p && p.state === 'failed')) return;
    const attempted = !threw || left;
    try { guards.mayWake.refund(convId, { attempted }); } catch { }
  }

  // ── WHAT A REPLY ANSWERS AND WHO RECEIVES IT (r6 verify F1 / F3, 2026-09-28) ──────────────────────────
  // A Lark reply is POSTed to `/messages/<replyTo>/reply` — the request names the MESSAGE, never the chat — so an
  // agent proposing in conversation A with a message id of chat B posted into B while the card showed A (and on a
  // direct-policy A it went out with no card at all, past B's own policy and reach). A reply answers ONLY a
  // message this engine STORED for that very conversation (`store.findRecord` in A's own log), judged at propose
  // and again at approval / send. An adapter whose reply's RECIPIENTS follow from the message it answers
  // (`caps.replyEnvelope` — Gmail) resolves them NOW, for the anchor the engine picked (the one named, else the
  // conversation's newest STORED message) — never at send time from whatever the thread's newest message is then.
  //
  // B-54e3 (主开发 r16209 C + D): A SEND READS THE SAVED MESSAGES OFF THE LOOP, AND ALL ITS READS TOGETHER HAVE ONE BUDGET
  // (places.LIMITS.sendMs, spent by the reads alone: a vendor's slow answer on the road is no slow disk). Past it, or where
  // the files cannot be read, the answer is `saved-messages-unread`: nothing is created, nothing is handed to the adapter,
  // the card still waits — and a read that comes back late is dropped, never continued into a send.
  function savedRoad(adapterId, convId) {
    let left = places.LIMITS.sendMs;
    return async (start) => {
      if (left <= 0) throw Object.assign(new Error('the reads of this road took their whole time'), { code: 'ETIMEDOUT' });
      const t0 = performance.now();
      try { return await readWithin(`message ${adapterId}/${convId}`, start, left, left); } finally { left -= performance.now() - t0; }
    };
  }
  const savedUnread = (why, nothing = 'nothing was created') => ({ ok: false, code: 'saved-messages-unread', why, retryAfterSec: Math.ceil(places.LIMITS.sendMs / 1000), error: `the saved messages of this conversation could not be read just now (${why}) — ${nothing}; try again in a moment` });
  /** A STORED MESSAGE BY ITS ID, THREE ANSWERS: { record } · { record: null } = this conversation holds none of that id · { record: null,
   *  unread } = its files could not be read. `road` = the budget of the whole road (savedRoad). */
  async function storedRecord(adapterId, convId, vendorId, road) {
    if (!store.index.live()[`${adapterId}/${convId}`]) return { record: null };   // the .197 integration: a KNOWN conversation's log only (the clear census)
    if (vendorId === null || vendorId === undefined || vendorId === '') return { record: null };
    try { const r = await road(() => store.lookUpRecord(adapterId, convId, String(vendorId))); return r.unread ? { record: null, unread: r.unread } : { record: r.record }; }   // the chain follow (r6748 (4)): awaited — at any depth
    catch (e) { return { record: null, unread: (e && e.code) || 'error' }; }
  }
  /** …asked by an act on ONE message (a reaction, a taking back), whose road is this one read. */
  const savedMessage = (adapterId, convId, vendorId) => storedRecord(adapterId, convId, vendorId, savedRoad(adapterId, convId));
  /** …and the conversation's newest one, in the same three answers. */
  async function newestStored(adapterId, convId, road) {
    if (!store.index.live()[`${adapterId}/${convId}`]) return { record: null };   // the .197 integration: a KNOWN conversation's log only (the clear census)
    try {
      const r = await road(() => store.readTailSettled(adapterId, convId, { limit: 1 })), unread = r.stale ? 'ECHANGED' : r.sidesUnread;
      return unread ? { record: null, unread } : { record: (r.records || []).at(-1) || null };
    } catch (e) { return { record: null, unread: (e && e.code) || 'error' }; }
  }
  /** THE TOPIC THE ANSWERED MESSAGE SITS IN: { topic: its key | null } | { unread }. A SEND WAITS FOR NO BUILD: the index where its entry stands
   *  and holds the message, and the message its thread is named by where it is named by one (Slack: a thread is known by its root's own
   *  record; a root older than the entry stands in none); else the message's own record through the one classifier, that root beside it. The
   *  price: a message that heads a topic only through its children reads as outside one — the vendor's own answer puts the thread right
   *  after the send (`observed.threadKey`). */
  async function topicOfAnswered(rec, convId, record, road) {
    if (!record || threadsRow(registry.capsOf(rec.kind)).read === 'none') return { topic: null };
    const id = String(record.vendorId), { ix } = await places.placesFor(rec.id, convId, { by: 'send', standing: true, waitMs: places.LIMITS.ixMs });
    const key = record.threadKey ? String(record.threadKey) : null, named = !!key && key !== id && [record.root, record.replyTo].some((x) => x && String(x) === key);
    if (ix && ix.byId.has(id) && (!named || ix.byId.has(key))) return { topic: Thr.placeKindOf(id, ix).topic };
    const near = [record];
    if (named) {
      const r = await storedRecord(rec.id, convId, key, road);
      if (r.unread) return { unread: r.unread };
      if (r.record) near.push(r.record);
    }
    return { topic: Thr.placeKindOf(id, Thr.threadIndex(near, { convId })).topic };
  }
  /** `{ok:true, anchor, envelope, record}` (null for a plain message; `record` = the answered message as it is stored) or
   *  `{ok:false, answer}` — the refusal as propose returns it. */
  async function replyTargetFor(rec, adapterId, convId, replyTo, { all = false, cc = null, road } = {}) {
    const c = registry.capsOf(rec.kind);
    const wantsEnvelope = c.replyEnvelope === true;
    // B-a085: reply-all / an added Cc exist only where a reply's recipients follow from the message it answers (mail)
    const addCc = Array.isArray(cc) && cc.length ? cc : null;
    if ((all === true || addCc) && !wantsEnvelope) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: all === true ? 'replyAll' : 'cc', error: `${all === true ? 'reply-all' : 'an added Cc'} is offered only on mail (a channel whose reply goes to the people on the message it answers) — nothing was created` } };
    let record = null;
    if (replyTo !== null && replyTo !== undefined) {
      const got = await storedRecord(adapterId, convId, replyTo, road);
      if (got.unread) return { ok: false, answer: savedUnread(got.unread) };
      record = got.record;
      const av = P.replyAnchorVerdict({ replyTo, convId, record });
      if (!av.ok) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: av.code, error: av.why } };
    } else if (wantsEnvelope) {
      const got = await newestStored(adapterId, convId, road);
      if (got.unread) return { ok: false, answer: savedUnread(got.unread) };
      record = got.record;
      if (!record) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'reply-anchor', error: 'this conversation holds no stored message to reply to yet — refresh it, then propose again' } };
    }
    if (!record) return { ok: true, anchor: null, envelope: null, record: null };
    const anchor = P.anchorView(record);
    if (!wantsEnvelope) return { ok: true, anchor, envelope: null, record };
    let env = null;
    // lane webhook-l1-server: `implicit` = no --to (the engine chose the newest record) — a path of several callers refuses it
    try { env = await adapterFor(rec).adapter.replyEnvelope(convId, { anchorId: String(record.vendorId), stored: record, ...(all === true ? { all: true } : {}), ...(replyTo === null || replyTo === undefined ? { implicit: true } : {}) }); }
    catch (err) {
      const why = (err && err.detail && err.detail.why) || (err && err.code) || 'unknown';
      // lane webhook-l1-server: a refusal the adapter NAMES (`detail.named`: ambiguous-caller, caller-revoked, …) is said by its name
      if (err && err.detail && err.detail.named === true && why !== 'reply-anchor-elsewhere') return { ok: false, answer: { ok: false, code: why === 'ambiguous-caller' ? 'bad-proposal' : (err.code || 'send-not-available'), why, error: `${(err && err.message) || why} — nothing was created`, ...(Array.isArray(err.detail.callers) ? { callers: err.detail.callers.slice(0, 50).map(callerRow) } : {}) } };
      if (why === 'reply-anchor-elsewhere' || why === 'reply-anchor-draft') return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'reply-anchor', error: why === 'reply-anchor-draft' ? `the message this reply answers is an unsent draft — nothing was created (${(err && err.message) || why})` : `the message this reply answers is not in this conversation on the platform (${(err && err.message) || why})` } };
      return { ok: false, answer: { ok: false, code: 'send-not-available', why: 'reply-envelope', error: `who this reply would go to could not be resolved (${(err && err.message) || why}) — nothing was created; propose it again` } };
    }
    let ev = P.envelopeVerdict(env, String(record.vendorId), { all: all === true });
    // the drafter's added Cc joins the envelope the card shows (and the header bound is judged again over it)
    if (ev.ok && addCc) ev = P.envelopeVerdict(P.withAddedCc(ev.envelope, addCc), String(record.vendorId), { all: all === true });
    if (!ev.ok) return { ok: false, answer: { ok: false, code: 'send-not-available', why: 'reply-envelope', error: `${ev.why} — nothing was created` } };
    return { ok: true, anchor, envelope: ev.envelope, record };
  }
  /** THE REPLY'S TARGET AS IT STANDS NOW (at an approval, at a send, at a lost send's check), ONE read: { why: null, facts } — still what the
   *  card showed, and what the adapter is handed about it: the STORED record's facts, its own `raw` and id (null: it answers no message) ·
   *  { why } — no longer that · { unread } — not to be read: nothing is handed to anybody. */
  async function replyRecheck(p, rec, road) {
    if (!p || p.compose || !p.convId) return { why: null, facts: null };
    const c = rec ? registry.capsOf(rec.kind) : {};
    if (c.replyEnvelope === true && !(p.replyEnvelope && p.replyEnvelope.to && (p.replyEnvelope.anchorId || p.replyEnvelope.pinned === true))) return { why: 'reply-envelope-missing', facts: null };
    const anchorId = p.replyTo || (p.replyEnvelope && p.replyEnvelope.anchorId) || null;
    if (!anchorId) return { why: null, facts: null };
    const { record, unread } = await storedRecord(p.adapterId, p.convId, anchorId, road);
    if (unread) return { why: null, facts: null, unread };
    if (!P.replyAnchorVerdict({ replyTo: anchorId, convId: p.convId, record }).ok) return { why: 'reply-anchor-gone', facts: null };
    return { why: null, facts: { vendorId: String(record.vendorId), convId: String(record.convId || p.convId), raw: record.raw || null, id: record.id || null } };
  }

  /**
   * design 005 §2.B (B-fd1f): AN AGENT'S FILES, before anything exists — decoded, hashed and sniffed IN MEMORY, then
   * judged against the adapter's `caps.sendAttachments` row (absent / null ⇒ `attachments-not-offered`, in the
   * channel's name, with `sendAttachmentsWhy`). A refusal is `bad-proposal` with its name in `why`; nothing on disk.
   */
  /** lane lark-upload-preflight (userW inc-muxsy69b-mjg1): CAN THIS ACCOUNT CARRY A FILE — the `send-attachment` offer over
   *  the files row judged from the HELD scopes (the module's `capsOfScopes`: an account-level fact, never a stale cache),
   *  else the conversation's cached row (`cc`). Answers the offer `{offered, why, requiredScopes}`. */
  function filesOfferFor(rec, cc = null, t = now()) {
    const c = registry.capsOf(rec.kind) || {};
    let judged = null;
    try { const mod = registry.get(rec.kind); judged = mod && typeof mod.capsOfScopes === 'function' ? mod.capsOfScopes(((rec.auth && rec.auth.scopes) || []).map(String)) : null; } catch { judged = null; }
    const files = (judged && judged.files) || (cc && cc.files) || null;
    return caps.offers(c, { read: 'yes', sendAs: [], at: t, ...(files ? { files } : {}) }, 'send-attachment', t);
  }
  const filesBlockedOf = (o) => (o && !o.offered && o.why === 'attachments-not-sendable' ? { why: o.why, requiredScopes: (o.requiredScopes || []).slice(0, 8) } : null);
  function attachPrepare(rec, proposal, ctx = null, cc = null) {
    const list = proposal && Array.isArray(proposal.attachments) ? proposal.attachments : [];
    if (!list.length) return { ok: true, files: [] };
    const c = registry.capsOf(rec.kind) || {};
    const files = OF.prepare(list);
    const av = P.attachVerdict(c.sendAttachments || null, files, { hasText: !!String(proposal.text || '').trim(), channel: rec.label || rec.id, why: c.sendAttachmentsWhy || null });
    if (!av.ok) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: av.why, error: av.error } };
    // lane lark-upload-preflight: a file this ACCOUNT cannot carry is refused HERE, by name (the scopes + the owner's
    // re-authorize step) — the agent never tells anyone "I attached it" for a file the send would drop
    const fb = filesBlockedOf(filesOfferFor(rec, cc));
    if (fb) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'attachments-not-sendable', requiredScopes: fb.requiredScopes, error: `${rec.label || rec.id} cannot send files: this account's sign-in lacks ${fb.requiredScopes.join(' or ') || 'the upload permission'} — the owner re-authorizes the account (Channels → the account → Re-authorize) before a file can go; send the text alone, or ask the owner to send the file — nothing was created` } };
    // verify r1 (C4): what this drafter's undecided proposals already keep on disk bounds the new one
    const full = attachNoRoom(ctx, files);
    return full ? { ok: false, answer: full } : { ok: true, files };
  }
  /** what this drafter's undecided proposals hold by now leaves no room for these files: the refusal, else null. Asked before the bytes
   *  are written and again behind the write (B-574d), for another proposal of the same drafter may have got its record meanwhile */
  function attachNoRoom(ctx, files) {
    const hv = P.attachHeldVerdict(files.length ? countedNow(proposalsFor()) : [], !ctx || ctx.kind === 'user' ? { kind: 'user', id: null } : { kind: 'agent', id: ctx.id }, files);
    return hv.ok ? null : { ok: false, code: 'bad-proposal', why: hv.why, error: hv.error };
  }
  /** design 005 §2.B: a proposal's stored file for the OWNER's card (thumbnail / download) — no agent route reaches it.
   *  verify r1 (C2): the bytes are RE-HASHED against the record before they are shown — a file rewritten on disk is
   *  refused (`attachment-changed`), so the card never draws bytes other than the ones an Approve would send */
  async function outboxAttachment(id, n) {
    const p = store.outbox.snapshot().proposals[String(id)];
    const m = p ? P.storedAttachments(p).find((a) => String(a.n) === String(n)) : null;
    if (!m) return { ok: false, code: 'not-found', error: 'no such attachment' };
    if (!(await OF.fileOf(store.dir, p.id, m.n))) return { ok: false, code: 'not-found', error: 'the file is no longer kept' };
    const v = await OF.verify(store.dir, p.id, [m]);
    if (!v.ok) return { ok: false, code: 'attachment-changed', error: `${v.why} — it is not shown, and an Approve would refuse to send it` };
    return { ok: true, data: v.files[0].data, meta: m };
  }
  /** design 005 §2.B retention (once a minute, beside the expiry sweep): a sent / failed proposal's files 7 days after
   *  it ended, a folder whose record is gone, a stage a crash left; the record keeps name, size and sha256.
   *  ONE AT A TIME (row B-e5ba, 主开发 r18763): the drive may hold its first call for as long as it is away. The clock asks every minute; while one is out the next is none, so it costs one call of
   *  the hub's pool and never one a minute */
  let sweepOut = false;
  async function filesSweep() {
    if (sweepOut) return [];
    sweepOut = true;
    try { return await OF.sweep(store.dir, { records: sweptRecords, ends: markFilesGone, now }); } finally { sweepOut = false; }
  }
  /** the proposals as they stand now, asked in the step before anything goes; null = nobody can say */
  function sweptRecords() {
    if (store.wallHeld && store.wallHeld('filesSweep')) return null;   // B-f276 wall: a held outbox reads as no proposal — no folder is an orphan then
    return store.outbox.snapshot().proposals;
  }
  /** …and those whose files go now say so first, on the disk → which of them: judged again in the write */
  async function markFilesGone(ids) {
    const all = sweptRecords(); if (!all) return [];
    const said = ids.filter((id) => all[id] && all[id].attachmentsGoneAt && OF.isOver(all[id], now())), fresh = ids.filter((id) => !said.includes(id)), done = [...said];
    if (fresh.length) await store.outbox.update((ob) => { const t = now(); for (const id of fresh) { const q = ob.proposals[id]; if (OF.isOver(q, t)) { q.attachmentsGoneAt = q.attachmentsGoneAt || t; done.push(id); } } });
    return done;
  }

  /** Slack «send directly» (主开发 r11837 M1): does this proposal ask for the AUDIENCE READ AT THE SEND? — the adapter's row names
   *  the audience rule (`directAudiences`), the conversation's policy is a direct (obeyed, or held by the rule on the kept copy),
   *  and the drafter could send under it (the person, or an agent holding a send row here). The read is the propose's SAME
   *  polite read (refreshConvCaps, inside the account's vendor back-off): ONE conversation read a direct send. */
  function audienceReadWanted(rec, en, ctx) {
    let pf0 = null;
    try { pf0 = policyFor(rec, en); } catch { return false; }
    if (!pf0 || !Array.isArray(pf0.directAudiences) || !(pf0.mode === 'direct' || pf0.source === 'audience')) return false;
    if (!ctx || ctx.kind === 'user') return true;
    const eff = effectiveFor(en);
    return !!(eff && eff.access.some((x) => F.rowNames(x.row, ctx) && x.row.authority === 'send'));
  }
  /** The kept caps without their audience: who would see it NOT KNOWN (the policy then reads review, reason audience). */
  const dropAudience = (cc) => { if (!cc || typeof cc !== 'object') return cc; const { audience, ...kept } = cc; void audience; return kept; };

  /** the caller as it stands NOW (B-574d): an agent's Task Groups are asked again behind a wait, the ones it came with are a copy; a caller that brings nothing to ask stands as it came */
  const callerNow = (ctx) => { if (!ctx || typeof ctx.groupsNow !== 'function') return ctx; const { groupsUnreadable, ...as } = ctx; void groupsUnreadable; return { ...as, ...ctx.groupsNow() }; };
  const readAt = (cc) => Number(cc && cc.at) || 0;   // when who may send there, and who would see it, was read (a row changed by anything else keeps its time, or loses it; one judged anew by its sign-in alone names no audience)
  const noThreads = (cc) => !!(cc && cc.threads && cc.threads.replyInto === false && cc.threads.why === 'topic-forbidden');   // …but one change without a reading is a fact as well: the group refused somebody's reply into a thread (sendNow)
  /** B-574d: THE FILES OF A PROPOSAL ARE WRITTEN OFF THE LOOP BEFORE WHO MAY SEND IS DECIDED (`staged.dir`, the folder they lie in until the
   *  record exists), so a proposal can be refused with its files on the disk: every way out but the record's own takes them away here */
  async function propose(ctx, adapterId, convId, input, guards = {}) {
    const staged = { dir: null };
    try { return await proposeStaged(ctx, adapterId, convId, input, guards, staged); } finally { await OF.discard(staged.dir); }
  }
  async function proposeStaged(ctx, adapterId, convId, input, guards, staged) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec) return ACL.notFound();
    const t = now(), road = savedRoad(adapterId, convId);
    if (ctx && ctx.kind === 'agent' && !ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    if (rec.enabled === false) return { ok: false, code: 'send-not-available', error: `${rec.label || rec.id} is disabled` };
    let who = sendIdentityFor(rec, en, t), judgedAt = t, seenAt = readAt(en.convCaps), readAnew = false;
    // the entry AS THIS PROPOSAL KNOWS IT: with the caps it resolved below
    // (R4 verify — the authority clamp read the snapshot taken BEFORE the
    // refresh, so the first direct send on a never-resolved conversation was
    // downgraded to review with reason `authority`, the second went direct)
    let enNow = en;
    // Slack «send directly» (主开发 r11837 M1): A DIRECT SEND IS JUDGED ON AN AUDIENCE READ AT THAT SEND — where the policy would
    // send directly under the audience rule, the conversation is read again BEFORE the verdict, whatever the kept copy's age
    const own = !!(input && input.direct === true) && (!ctx || ctx.kind === 'user');
    const readWanted = (r1, e1, c1) => !own && audienceReadWanted(r1, e1, c1), audienceRead = readWanted(rec, en, ctx);
    if ((!who.as && (who.why === 'unknown' || who.why === 'stale' || caps.CONV_CAPS_FAIL_WHYS.includes(who.why))) || audienceRead) {
      // A proposal is a better refresh trigger than a render (§4's second
      // trigger, applied where the answer decides a real message): resolve
      // ONCE, then re-ask. A conversation whose caps were never resolved has none cached.
      let fresh = null;
      try { fresh = await refreshConvCaps(adapterId, convId, { polite: true }); } catch (err) { log.warn(`[channels] convCaps refresh at propose failed: ${(err && err.message) || err}`); }
      const heard = !!(fresh && fresh.read !== 'unknown');
      if (heard) seenAt = readAt(fresh);
      if (fresh && (heard || !who.as)) { enNow = { ...en, convCaps: fresh }; judgedAt = now(); who = sendIdentityFor(rec, enNow, judgedAt); }
      else if (audienceRead) enNow = { ...en, convCaps: dropAudience(en.convCaps) };   // M1: a read that failed or the back-off refused is NOT KNOWN — the proposal waits (reason audience), the kept copy is never judged
    }
    const unsendable = () => {
      const askAt = caps.CONV_CAPS_FAIL_WHYS.includes(who.why) ? Number(((enNow && enNow.convCaps) || {}).retryAt) || null : null;   // lane gmail-reply-known
      if (!who.as) return { ok: false, code: 'send-not-available', error: `sending is not available on this conversation (${who.why}${askAt ? `; asked again at ${new Date(askAt).toISOString()}` : ''})`, why: who.why, ...(askAt ? { retryAt: askAt } : {}) };
      if (own && who.as !== 'user') return { ok: false, code: 'send-not-available', error: `sending as you is not available on this conversation (${who.userWhy || 'unknown'})`, why: who.userWhy || 'unknown' };
      return null;
    };
    { const no = unsendable(); if (no) return no; }
    // lane composer-file-only-send (B-dce6): a file alone is a message where THIS adapter's capability row carries one
    const v = P.validateProposal(input, { sendAttachments: (registry.capsOf(rec.kind) || {}).sendAttachments || null });
    if (!v.ok) return { ok: false, code: 'bad-proposal', error: v.error, ...(v.why ? { why: v.why } : {}) };
    const att = attachPrepare(rec, v.proposal, ctx, enNow ? effectiveConvCaps(rec, enNow) : null);
    if (!att.ok) return att.answer;
    // r6 verify F1 + F3 (2026-09-28, "what you approve is what runs"): WHAT THIS REPLY ANSWERS and WHO RECEIVES
    // it are decided HERE, from this engine's own store, before anything is created or any wake is granted —
    // stored on the proposal, shown on the card, re-judged at approval and handed to the adapter verbatim
    // verify r1 (B-a085): an agent's ADDED Cc puts people the thread never had on the owner's mail — compose's power,
    // so compose's gates: reach over the WHOLE account (a conversation grant reached anybody: direct, no card), and
    // below, direct only when compose's own verdict (the account's policy + its rows' authority) would be direct too
    const ccByAgent = !!(v.proposal.cc && ctx && ctx.kind === 'agent');
    const ccRefused = (c1) => (!ccByAgent || ACL.canSee(ACL.effective(c1, { key: '', adapterId: rec.id }, accountScopeGrants(rec.id)).level) ? null : { ok: false, code: 'bad-proposal', why: 'cc', error: 'adding people to a mail (--cc) is composing to them — it needs access to the whole account, like compose; yours covers this conversation — nothing was created (reply without --cc, or ask the user)' });
    { const no = ccRefused(ctx); if (no) return no; }
    // lane webhook-l1-server: A PINNED RECIPIENT (compose --caller: one proposal per caller) — judged by the adapter's own
    // prepareSend now (a recipient it does not answer for is refused by name), carried as the envelope, no anchor
    const pin = typeof input.recipient === 'string' && input.recipient && !v.proposal.replyTo ? input.recipient : null;
    let ra;
    if (pin) {
      const c1 = registry.capsOf(rec.kind);
      if (!(c1.replyEnvelope === true && c1.prepareSend === true)) return { ok: false, code: 'bad-proposal', why: 'recipient', error: `${rec.label || rec.id} has no per-recipient sends — reply in the conversation` };
      let pr = null;
      try { pr = await adapterFor(rec).adapter.prepareSend(convId, { text: v.proposal.text, recipients: [pin] }); }
      catch (err) { const why = (err && err.detail && err.detail.why) || (err && err.code) || 'unknown'; return { ok: false, code: err && err.code === 'not-found' ? 'not-found' : 'send-not-available', why, error: `${(err && err.message) || why} — nothing was created` }; }
      if (!(pr && Array.isArray(pr.recipients) && pr.recipients.length === 1 && pr.recipients[0] === pin)) return { ok: false, code: 'send-not-available', why: 'recipient', error: `${pin.slice(0, 40)} cannot receive from here — nothing was created` };
      ra = { ok: true, anchor: null, record: null, envelope: { anchorId: '', to: pin, cc: null, subject: '', inReplyTo: null, references: null, pinned: true } };
    } else ra = await replyTargetFor(rec, adapterId, convId, v.proposal.replyTo, { all: v.proposal.replyAll === true, cc: v.proposal.cc || null, road });
    if (!ra.ok) return ra.answer;
    // THE PLACEMENT (2026-09-28, the owner: "the boolean is Lark-shaped") — decided HERE, before anything exists:
    // the PURE verdict over the adapter's DECLARED placements (its `threads` cap row) and ONE fact about the message
    // answered — does it sit in a VENDOR thread (topicOfAnswered, local, no vendor call) — so `--to` alone follows the
    // vendor's norm (in a thread ⇒ thread; outside one ⇒ the row's `rootReply`) and an undeclared placement is
    // `placement-not-offered`, worded, with nothing created. A reply INTO a thread (`thread` / `thread+chat`) then
    // needs `thread-reply` offered on THIS conversation (spec §5.2): the group refused it (230071 remembered) ⇒
    // `topic-forbidden`. The thread it lands in is recorded; `inThread` rides beside `placement` as the READ ALIAS.
    const c0 = registry.capsOf(rec.kind);
    let parentKey = null, parentFacts = null;
    if (v.proposal.replyTo) {
      // quote-vs-topic (2026-09-28): "is the parent inside a thread" is THE classifier's answer (a reply chain — a
      // quote — is not a thread) — the window's tag reads the same one, so the card's placement and the list's tag
      // can never disagree; a thread reply to a message outside any topic records no key (the vendor mints it)
      const at = await topicOfAnswered(rec, convId, ra.record, road);
      if (at.unread) return savedUnread(at.unread);
      parentKey = at.topic;
      parentFacts = { inThread: parentKey !== null };
    }
    const pv = P.placementVerdict({ requested: v.proposal.placement || null, replyTo: v.proposal.replyTo, caps: c0, parent: parentFacts, alias: !!v.proposal.placementAlias, files: att.files.length });   // B-09d2: with its files
    if (!pv.ok) return { ok: false, code: pv.code, why: pv.why, error: pv.error, ...(pv.placement !== undefined ? { placement: pv.placement } : {}), ...(pv.offered ? { offered: pv.offered } : {}) };
    const placement = pv.placement;
    const intoThread = P.isThreadPlacement(placement);
    let threadKey = null;
    const threadRefused = () => {
      const th = caps.offers(c0, effectiveConvCaps(rec, enNow), 'thread-reply', now());
      return th.offered ? null : th.why === 'topic-forbidden' ? { ok: false, code: 'topic-forbidden', why: 'topic-forbidden', error: 'this group does not allow replies in threads' } : { ok: false, code: 'send-not-available', why: th.why, error: `replying in a thread is not available here (${th.why})` };
    };
    if (intoThread) { const no = threadRefused(); if (no) return no; threadKey = parentKey; }
    // the card's "Reply in thread — under {author}: "{quote}"" / "Quoted reply — to {author}: …" (spec §5.2): the
    // answered message's own text, one line, ≤ 120 (`threadQuote` kept beside it for a thread reply — the alias)
    const replyQuote = placement !== 'chat' && ra.record ? P.reactionQuote(ra.record) : null;   // the record in hand
    // design 012 (Slack S1, D21): WHAT THIS TEXT WILL DO, decided ONCE — an adapter that declares `prepareSend` resolves
    // each @Name to the vendor's id NOW (two people answering one name ⇒ refused, nothing created; a name nobody answers
    // stays words and notifies nobody); stored on the proposal, shown on the card, handed to the send verbatim. And WHO
    // WILL SEE it (`convCaps.audience`, D20), as the card's line
    let prepared = null;
    if (c0.prepareSend === true) {
      const kp = await knownPeopleOf(adapterId, convId, road);
      if (kp.unread) return savedUnread(kp.unread);
      try { prepared = await adapterFor(rec).adapter.prepareSend(convId, { text: v.proposal.text, known: kp.people }); }   // B-82c2: the conversation's own people first
      catch (err) { return { ok: false, code: 'send-not-available', why: 'prepare-send', error: `who this message would notify could not be resolved (${(err && err.code) || 'unknown'}) — nothing was created; propose it again` }; }
      if (prepared.tooLong) return { ok: false, code: 'bad-proposal', why: 'too-long', error: `this message is longer than ${prepared.sendMax || 4000} characters — nothing was created; split it` };
      if (prepared.unresolved.length) return { ok: false, code: 'bad-proposal', why: 'mention-ambiguous', ambiguous: prepared.unresolved.slice(0, 10), error: `${sharedNameWords(prepared.unresolved)} — nothing was created` };
    }
    // B-574d: WHO MAY SEND IS ASKED AGAIN BEHIND EVERY WAIT THAT COMES BEFORE THE RECORD: the files' write (off the loop, up to 25 MB) and the look at the message answered. By then: the caller's Task Groups and
    // its access, the account, who may send and who would see it where somebody read that meanwhile, the policy, the authority → null | the refusal, nothing created. What the message IS (its target, its
    // placement, its people, its files) stays as it was judged above
    let by = ctx, authority = 'draft', decision = null;
    const asItStands = () => {
      by = callerNow(ctx);
      const { en: enBy, rec: recBy } = convFor(adapterId, convId);
      if (!enBy || !recBy || (by && by.kind === 'agent' && !ACL.canSee(reachFor(by, recBy, enBy).level))) return ACL.notFound();
      if (recBy.enabled === false) return { ok: false, code: 'send-not-available', error: `${rec.label || rec.id} is disabled` };
      const cc = ccRefused(by);
      if (cc) return cc;
      const newer = readAt(enBy.convCaps) > seenAt;   // somebody read it since: that reading is the one judged, now and at the next asking
      if (newer) { seenAt = readAt(enBy.convCaps); judgedAt = now(); readAnew = true; }
      // M1: a policy that became direct only meanwhile had no audience read for this send: NOT KNOWN, and the proposal waits
      const unread = !readAnew && !audienceRead && readWanted(recBy, enBy, by);
      const keptCaps = unread ? dropAudience(enNow.convCaps) : enNow.convCaps, shut = noThreads(enBy.convCaps);
      enNow = { ...enBy, convCaps: newer ? enBy.convCaps : shut && keptCaps ? { ...keptCaps, threads: enBy.convCaps.threads } : keptCaps };
      who = sendIdentityFor(recBy, enNow, judgedAt);
      const no = unsendable() || ((newer || shut) && intoThread ? threadRefused() : null);
      if (no) return no;
      // The authority the drafter holds HERE: the user's own is `send`; an
      // agent's is its assignment's EFFECTIVE authority (clamped), else draft.
      authority = 'draft';
      if (!by || by.kind === 'user') authority = 'send';
      else {
        // R4: the authority of the caller's OWN access rows in effect here (the
        // agent's, or a group of its) — the widest one, clamped by both caps
        const effA = effectiveFor(enNow);
        const capsA = authorityCapsFor(recBy, enNow, t);
        if (effA && effA.access.some((x) => F.rowNames(x.row, by) && F.effectiveAuthority(x.row, capsA).authority === 'send')) authority = 'send';
      }
      decision = own
        ? { mode: 'direct', reasons: [], detail: { ownMessage: true } }
        : P.decideOutbound({ channelPolicy: policyFor(recBy, enNow), guards: guardsFromSettings(), proposal: { ...v.proposal, authority }, now: now() });   // D2: the REFRESHED entry (its audience); off-hours by the hour it is asked, not the one the request came
      if (guards && guards.forceReview && !own && decision.mode === 'direct') decision = { ...decision, mode: 'review', reasons: [...new Set([...(decision.reasons || []), 'attachments'])] };   // lane bl-msg B-da74 r2: an agent's «rest» is the user's to approve
      if (ccByAgent && decision.mode === 'direct') {
        const effC = effectiveForAccount(recBy.id);
        const capsC = { offersSend: true, sendWhy: null, policyRequiresReview: policyRequiresReview(recBy, null) };
        const authC = effC && effC.access.some((x) => F.rowNames(x.row, by) && F.effectiveAuthority(x.row, capsC).authority === 'send') ? 'send' : 'draft';
        const dC = P.decideOutbound({ channelPolicy: policyFor(recBy, null), guards: guardsFromSettings(), proposal: { ...v.proposal, authority: authC }, now: now() });
        if (dC.mode !== 'direct') decision = dC;
      }
      return null;
    };
    if (!stillSees(callerNow(ctx), adapterId, convId)) return ACL.notFound();   // …and before it: a drafter whose access ended while the vendor was asked has nothing written
    staged.dir = await OF.stage(store.dir, att.files);
    { const no = asItStands(); if (no) return no; }
    // B-54e3 (主开发 r16209 D): A SEND THAT GOES OUT NOW HAS ITS TARGET JUDGED AGAIN HERE, the last thing it waits for before its row
    // exists — sendNow is handed what this read said. Not to be read: refused with nothing created, and the words stay where they were typed
    let target = null;
    if (decision.mode === 'direct') {
      target = await replyRecheck({ adapterId, convId, replyTo: v.proposal.replyTo, replyEnvelope: ra.envelope }, rec, road);
      if (target.unread) return savedUnread(target.unread);
      const no = asItStands();
      if (no) return no;
    }
    const audience = ((effectiveConvCaps(rec, enNow) || {}).audience) || null;   // who would see it, as the verdict above read it
    const full = attachNoRoom(ctx, att.files);
    if (full) return full;
    // r3: a direct send on a channel whose send starts a turn IS a wake —
    // consented and paced BEFORE anything is written
    const gate = wakeGate(convId, decision.mode === 'direct' && sendStartsTurn(rec) ? 1 : 0, guards || {});
    if (!gate.ok) return gate;
    const drafter = !ctx || ctx.kind === 'user' ? { kind: 'user', id: null, name: null } : { kind: 'agent', id: ctx.id, name: ctx.name || null };
    let created = null;
    // r4: a THROW after the grant (a blocked / full store) gives the slot back
    try {
      await store.outbox.update((ob) => {
        const id = store.outbox.nextId();
        // lane bl-msg B-9b9c: every other reply to THIS message still open or sent (read in the same update that writes this one)
        // r2 (the read's B3): the message a reply answers = its replyTo, else its envelope's anchor (a mail reply with no --to anchors the newest)
        const answers = (x) => (x && (x.replyTo || (x.replyEnvelope && x.replyEnvelope.anchorId))) || null;
        const target = v.proposal.replyTo || (ra && ra.envelope && ra.envelope.anchorId) || null;
        const alsoIds = target ? Object.values(ob.proposals || {}).filter((q) => q && q.id !== id && q.id !== (guards && guards.restOf) && !q.kind && !q.compose && q.adapterId === adapterId && q.convId === convId && answers(q) != null && String(answers(q)) === String(target) && ALSO_STATES.has(q.state)).map((q) => q.id).slice(-ALSO_MAX) : [];
        created = ob.proposals[id] = {
          id, adapterId, convId, key: en.key, title: agentTitle(en, convId),   // verify r1 F2: the proposal's title is printed by `vibespace-channels status`
          text: v.proposal.text, originalText: v.proposal.text, replyTo: v.proposal.replyTo, why: v.proposal.why, attachments: OF.metaOf(att.files),
          replyAnchor: ra.anchor, replyEnvelope: ra.envelope,
          ...(prepared ? { prepared: storedPrepared(prepared) } : {}), ...(audience ? { audience } : {}),
          placement, ...(placement !== 'chat' ? { replyQuote } : {}), ...(pv.defaulted && placement !== 'chat' ? { placementDefaulted: pv.rule } : {}),
          ...(intoThread ? { inThread: true, threadKey, threadQuote: replyQuote } : {}),
          draftedBy: drafter, ...drafterGroupsOf(by), authority, at: Number(guards && guards.cameAt) || t, updatedAt: t, state: 'proposed',   // row B-8e40: `cameAt` = when the verb came in that waited before it asked this one (a replace, the rest of a draft, each of several recipients)
          policy: { mode: decision.mode, reasons: decision.reasons, detail: decision.detail },
          sendAs: who.as, identity: identityFor(rec, who.as),
          ttlMs: P.PROPOSAL_TTL_MS, awaitingSince: null, edited: false, approvedBy: null, reason: null, result: null, receipt: null, receiptDelivery: null,
          history: [{ state: 'proposed', at: t, by: drafter.kind }],
          ...(alsoIds.length ? { alsoFor: alsoIds } : {}),
        };
        for (const sid of alsoIds) { const q = ob.proposals[sid]; if (q) q.alsoFor = [...(Array.isArray(q.alsoFor) ? q.alsoFor.filter((x) => x !== id) : []), id].slice(-ALSO_MAX); }   // both ways: the earlier card says it too
        // lane bl-msg B-da74 cure (主开发 09:24Z): «Send the rest» is ONCE across a restart — the rest's back-link and its original's
        // once-stamp are written IN THE SAME UPDATE that creates the rest, before anything is uploaded (a stop inside the upload leaves
        // both on disk); transition() frees the stamp when the rest ends unsent or failed
        if (guards && guards.restOf) { created.restOf = guards.restOf; const q0 = ob.proposals[guards.restOf]; if (q0) q0.restSentAs = id; }
      });
      await OF.commit(store.dir, staged.dir, created.id);
      staged.dir = null;
      if (guards && guards.restOf) notifyOutbox([guards.restOf, created.id]);   // the shoulds: every open page stops offering the rest NOW, not after the upload
      await auditOutbox(created, 'propose', { mode: decision.mode, reasons: decision.reasons });
      await markCollect(created.id, guards, decision);   // lane channel-direct-send-sync: a DIRECT send whose caller waits to read the receipt inline (a review proposal is never held)
      if (decision.mode === 'direct') {
        await transition(created.id, 'sending', 'policy', (p) => { p.approvedBy = 'policy'; });
        await sendNow(created.id, { pressed: input && input.pressed, deadline: commandDeadline(ctx, guards, decision, t), target });   // r2: the owner's own send carries its door's press
        wakeRefundIfUnsent(gate, guards, convId, created.id);
      }
    } catch (err) {
      wakeRefundIfUnsent(gate, guards, convId, created && created.id, { threw: true });
      // the cure: a rest that threw before it was sending frees its original (one that reached `sending` may have landed — it holds)
      if (created && guards && guards.restOf) await store.outbox.update((ob) => { const q = ob.proposals[created.id], q0 = ob.proposals[guards.restOf]; if (q && q.state === 'proposed' && q0 && q0.restSentAs === created.id) delete q0.restSentAs; }).catch((e2) => log.warn(`[channels] ${guards.restOf}: its «Send the rest» stamp could not be freed after the rest threw (${(e2 && e2.message) || e2}) — a press answers rest-already until its rest ends`));
      throw err;
    }
    if (decision.mode !== 'direct') {
      await transition(created.id, 'awaiting-approval', 'policy');
      await pointerSync(en.key);
      notifyOutbox([created.id, ...(Array.isArray(created.alsoFor) ? created.alsoFor : [])]);   // lane bl-msg B-9b9c: the linked cards redraw too
      notify([convId]);
    }
    const fresh = store.outbox.snapshot().proposals[created.id];
    return { ok: true, proposal: agentProposalView(ctx, fresh), decision, ...inlineReceiptOf(fresh, guards, decision) };
  }
  // lane channel-direct-send-sync (+ inline-receipts-compose-api: `compose` takes the same pair): a DIRECT send whose
  // caller waits (`collect`) is marked BEFORE the send — `receipt()` then holds the message road — and gets the receipt
  // WORDS back with the command, to print INLINE: ready now, or `receiptPending` (a held send; the CLI polls the collect
  // door). The CLI then CONFIRMS it read them (GET status?id&collect=1 → collectReceipt), which is what keeps the message
  // road from firing; a CLI that never confirms is covered by armCollect's fallback (the message road after the window).
  const collectsInline = (guards, decision) => !!(guards && guards.collect && decision && decision.mode === 'direct');
  async function markCollect(id, guards, decision) {
    if (collectsInline(guards, decision)) await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.receiptCollect = true; });
  }
  // lane channel-upload-retry r2 (F3): A RETRY NEVER COSTS THE CALLER MORE THAN THE BUDGET IT BROUGHT. An agent's command
  // that waits on its DIRECT send (a reply, a new message) sets the send's deadline at the proposal's own instant: the
  // CLI's write budget, or the collect window when the command reads the receipt inline (Plan.commandBudgetMs). Every
  // other send (the owner's Approve or own send, a held send's release) brings the outbox's own (sendNow's default).
  const commandDeadline = (ctx, guards, decision, at) => (ctx && ctx.kind === 'agent' ? at + Plan.commandBudgetMs({ collectWindowMs: collectsInline(guards, decision) ? collectWindow() : null }) : null);
  function inlineReceiptOf(fresh, guards, decision) {
    if (!collectsInline(guards, decision)) return {};
    // Slack «send directly» (主开发 r11355 E2): A LOST ANSWER PROMISES NO RECEIPT — once the proposal is `unknown` (the request left
    // and its answer was lost; never resent) nothing more comes by itself: «not pending», with the unknown words
    if (fresh && fresh.state === 'unknown' && !fresh.receipt) return { receiptText: String(fresh.reason || 'outcome unknown — check the conversation on the platform').slice(0, 600), receiptPending: false, unknown: true };
    if (!fresh || !fresh.receipt || receiptWaits(fresh)) return { receiptText: null, receiptPending: true, collectWindowMs: collectWindow() };   // the CLI polls as long as the hold lasts
    let receiptText = null;
    try { receiptText = renderReceiptText(fresh, fresh.receipt); } catch { receiptText = null; }
    if (receiptText && collectTimers.has(String(fresh.id))) receiptHanded.set(String(fresh.id), String(fresh.draftedBy.id));
    return { receiptText, receiptPending: false };
  }

  /** «THERE IS ONE ALREADY» (row B-8e40): of the standing ones like it (`like`), the asker's own → { pending } (the person's: any). Whose they are not known just now, or one that may be its own and is not
   *  shown to be → { no }, a refusal by name with nothing filed: a second card for one act is the person's to sort out, and one of the two would be nobody's. `at`: when the asker came in (ownDrafts) */
  function standingOne(ctx, like, at) {
    if (!ctx || ctx.kind !== 'agent') return { pending: like[0] || null };
    const w = ownDrafts(ctx, like, at); if (w.own.length) return { pending: w.own[0] };
    const no = w.unread ? notShownOwn('unread', 'nothing was proposed') : w.unshown.length ? { ok: false, code: SB.REFUSED.unshown, error: `the same is proposed already, and it may be yours: ${SB.DONE_UNSHOWN}; nothing was proposed` } : null;
    return { pending: null, ...(no ? { no } : {}) };
  }
  /**
   * AN AGENT'S REACTION = A PROPOSAL OF KIND `reaction` (lane channel-threads, spec §5.3). Reach first (a hidden
   * conversation is the uniform not-found); the ACCOUNT's reaction row (`off` ⇒ `react-not-available` why
   * `policy-off`, NO proposal row); the control offered here (`react` / `unreact` — the conversation's resolved
   * row, one lookup when unknown); a message the log holds; a key the adapter's set lists (`bad-emoji`); the local
   * fold (an add already there ⇒ `already-reacted`, a removal of a reaction that is not the account's ⇒
   * `reaction-not-mine`); then `decideReaction` — the row over the channel's verdict (review by default; `direct`
   * only where the channel itself would send directly). No text, no edit, no wake: its receipt is one line in the
   * next turn. The same (message, key, op) already awaiting answers that proposal (`already: true`).
   */
  async function proposeReaction(ctx, adapterId, convId, input = {}) {
    const cameAt = now();   // row B-8e40: `ctx.id` is the id its conversation has NOW: a change may land in any wait below, and the draft is filed by this time
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec) return ACL.notFound();
    const agent = !!(ctx && ctx.kind === 'agent');
    if (agent && !ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    if (rec.enabled === false) return { ok: false, code: 'react-not-available', why: 'disabled', error: `${rec.label || rec.id} is disabled` };
    const row = P.reactionPolicyOf(rec.reactionPolicy);
    if (agent && row === 'off') return { ok: false, code: 'react-not-available', why: 'policy-off', error: 'reactions are not offered here (policy-off): the user turned agent reactions off for this account' };
    const op = input && input.op === 'remove' ? 'remove' : 'add';
    const c = registry.capsOf(rec.kind);
    const rr = reactionsRow(c);
    if (op === 'add' ? !rr.add : rr.remove !== 'own') return { ok: false, code: 'react-not-available', why: (c.sendAs || []).length ? 'react-not-declared' : 'read-only-adapter', error: `reactions are not offered here (${(c.sendAs || []).length ? 'react-not-declared' : 'read-only-adapter'})` };
    const offer = await offerNow(rec, adapterId, convId, op === 'add' ? 'react' : 'unreact');
    if (!offer.offered) return { ok: false, code: 'react-not-available', why: offer.why, error: `reactions are not offered here (${offer.why})` };
    const e = adapterFor(rec);
    let set = vocabularyOf(rec, e);
    if (!set && e.rxSetFlight) { try { await e.rxSetFlight; } catch { } set = e.rxSet && e.rxSet.set; }
    const v = P.validateReaction({ ...input, op }, set || { keys: [] });
    if (!v.ok) return { ok: false, code: v.code, why: v.why, error: v.error };
    const { record: target, unread } = await storedRecord(adapterId, convId, v.proposal.msg, savedRoad(adapterId, convId));
    if (unread) return savedUnread(unread, 'nothing was proposed');
    if (!target) return { ok: false, code: 'not-found', error: 'no such message in this conversation (read it first — the id is the one `read` prints)' };
    const shown = reactionsFor(rec, convId, [v.proposal.msg], { e }).get(v.proposal.msg) || [], now0 = shown.find((x) => x.key === v.proposal.key);
    if (op === 'add' && now0 && now0.mine) return { ok: false, code: 'already-reacted', error: 'the account owner already reacted with that' };
    // B-0f7e: a list the service did not end does not say that there is none of the owner's
    if (op === 'remove' && !(now0 && now0.mine) && shown.some((x) => x.atLeast)) return { ok: false, code: 'reaction-not-mine', why: 'list-not-whole', error: 'only the first reactions of this message can be read and the account owner\'s is not among them — the user can remove it in the app itself' };
    if (op === 'remove' && !(now0 && now0.mine)) return { ok: false, code: 'reaction-not-mine', error: 'only a reaction the account owner added can be removed' };
    const { pending, no } = standingOne(ctx, proposalsFor(en.key).filter((q) => q.kind === 'reaction' && q.reaction && (q.state === 'awaiting-approval' || q.state === 'proposed' || q.state === 'sending') && q.reaction.msg === v.proposal.msg && q.reaction.key === v.proposal.key && q.reaction.op === op), cameAt);
    if (no) return no;
    if (pending) return { ok: true, already: true, proposal: agentProposalView(ctx, pending), decision: pending.policy || null };
    // M1 (主开发 r11837): a DIRECT reaction is a direct send — the same audience read before its verdict (not heard ⇒ not known);
    // r11897 S2: the drafter's authority is judged on what was just read, as the propose's is (never the kept entry beside it)
    let enR = en;
    if (agent && row === 'direct' && audienceReadWanted(rec, en, ctx)) {
      let fresh = null;
      try { fresh = await refreshConvCaps(adapterId, convId, { polite: true }); } catch (err) { log.warn(`[channels] convCaps refresh at a reaction failed: ${(err && err.message) || err}`); }
      enR = fresh && fresh.read !== 'unknown' ? { ...en, convCaps: fresh } : { ...en, convCaps: dropAudience(en.convCaps) };
    }
    const t = now();
    let authority = 'draft';
    if (!agent) authority = 'send';
    else {
      const effA = effectiveFor(en);
      const capsA = authorityCapsFor(rec, enR, t);
      if (effA && effA.access.some((x) => F.rowNames(x.row, ctx) && F.effectiveAuthority(x.row, capsA).authority === 'send')) authority = 'send';
    }
    const decision = agent ? P.decideReaction({ reactionPolicy: row, channelPolicy: policyFor(rec, enR), authority, now: t }) : { mode: 'direct', reasons: [], detail: { ownMessage: true } };
    if (decision.refused) return { ok: false, code: decision.code, why: decision.why, error: `reactions are not offered here (${decision.why})` };
    const drafter = agent ? { kind: 'agent', id: ctx.id, name: ctx.name || null } : { kind: 'user', id: null, name: null };
    // verify r2 (IDENTITY): offerNow / the vocabulary were awaits — a revoke that landed meanwhile creates NOTHING
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();
    let created = null;
    await store.outbox.update((ob) => {
      const id = store.outbox.nextId();
      created = ob.proposals[id] = {
        id, kind: 'reaction', adapterId, convId, key: en.key, title: agentTitle(en, convId),   // verify r1 F2: the same for a reaction proposal
        reaction: { msg: v.proposal.msg, key: v.proposal.key, op, glyph: v.proposal.glyph, label: v.proposal.label, quote: P.reactionQuote(target) },
        text: '', originalText: '', replyTo: v.proposal.msg, why: v.proposal.why, attachments: [],
        draftedBy: drafter, ...drafterGroupsOf(ctx), authority, at: cameAt, updatedAt: t, state: 'proposed',
        policy: { mode: decision.mode, reasons: decision.reasons, detail: decision.detail },
        sendAs: 'user', identity: identityFor(rec, 'user'),
        ttlMs: P.PROPOSAL_TTL_MS, awaitingSince: null, edited: false, approvedBy: null, reason: null, result: null, receipt: null, receiptDelivery: null,
        history: [{ state: 'proposed', at: t, by: drafter.kind }],
      };
    });
    await auditOutbox(created, 'propose', { mode: decision.mode, reasons: decision.reasons, reaction: { op, key: v.proposal.key, msg: v.proposal.msg } });
    if (decision.mode === 'direct') {
      await transition(created.id, 'sending', 'policy', (q) => { q.approvedBy = 'policy'; });
      await sendNow(created.id);
    } else {
      await transition(created.id, 'awaiting-approval', 'policy');
      await pointerSync(en.key);
      notifyOutbox([created.id]);
      notify([convId]);
    }
    const fresh = store.outbox.snapshot().proposals[created.id];
    return { ok: true, proposal: agentProposalView(ctx, fresh), decision };
  }
  /**
   * lane channels-proposals-recall (agent feedback fb-1b79b2d9d4; the owner: 「注意看一下 agent 给的 CLI 反馈」): PROPOSE
   * TAKING BACK a message the USER sent — a proposal of kind `recall`, NEVER direct (`P.decideRecall`: the user approves
   * it whatever the channel's policy or the drafter's authority); the card quotes the message it takes back (the belt).
   * Refused BY NAME before anything is created: `not-visible` (the uniform answer for a conversation outside the
   * caller's reach and one that does not exist — the sentence names the user's door), `unsupported` (the adapter
   * declares no `canRecall`), `recall-not-available` (this conversation does not resolve the user's send identity now),
   * then `P.recallVerdict`'s `not-found` / `not-yours` / `already-recalled` / `window-passed`. The same recall already
   * waiting answers that proposal again (`already`). The send re-judges all of it (a window passes while a card waits).
   */
  async function proposeRecall(ctx, adapterId, convId, input = {}) {
    const cameAt = now();   // row B-8e40, as a reaction's
    const { en, rec } = convFor(adapterId, convId);
    const agent = !!(ctx && ctx.kind === 'agent');
    if (!en || !rec || (agent && !ACL.canSee(reachFor(ctx, rec, en).level))) return ACL.notVisible();
    const row = caps.recallRowOf(registry.capsOf(rec.kind));
    if (!row) return { ok: false, code: 'unsupported', error: `${rec.label || rec.id} cannot take a message back (its channel declares no recall) — nothing was proposed` };
    const msg = String((input && input.msg) || '').slice(0, 512);
    const { record: target, unread } = await storedRecord(adapterId, convId, msg, savedRoad(adapterId, convId));
    if (unread) return savedUnread(unread, 'nothing was proposed');
    const recalledAt = target ? Rev.recalledAtOf(store.readSide(adapterId, convId, { msgs: new Set([msg]) }).filter((x) => x && x.k === 'fx')) : null;
    const v = P.recallVerdict({ record: target, row, recalledAt, now: now() });
    if (!v.ok) return { ...v, error: `${v.error} — nothing was proposed` };
    const offer = await offerNow(rec, adapterId, convId, 'recall');
    if (!offer.offered) return { ok: false, code: 'recall-not-available', why: offer.why, error: `a message cannot be taken back here now (${offer.why}) — nothing was proposed` };
    const { pending, no } = standingOne(ctx, proposalsFor(en.key).filter((q) => q.kind === 'recall' && q.recall && q.recall.msg === msg && (q.state === 'awaiting-approval' || q.state === 'proposed' || q.state === 'sending')), cameAt);
    if (no) return no;
    if (pending) return { ok: true, already: true, proposal: agentProposalView(ctx, pending), decision: pending.policy || null };
    // the verify-r2 rule (IDENTITY): the offer was an await — a revoke that landed meanwhile creates NOTHING
    if (!stillSees(ctx, adapterId, convId)) return ACL.notVisible();
    const t = now();
    const decision = P.decideRecall();
    const drafter = agent ? { kind: 'agent', id: ctx.id, name: ctx.name || null } : { kind: 'user', id: null, name: null };
    const w = input && input.why;
    const why = typeof w === 'string' && w.trim() ? { kind: 'text', id: null, label: w.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 300) } : null;
    let created = null;
    await store.outbox.update((ob) => {
      const id = store.outbox.nextId();
      created = ob.proposals[id] = {
        id, kind: 'recall', adapterId, convId, key: en.key, title: agentTitle(en, convId),
        recall: { msg, quote: P.reactionQuote(target), sentAt: Number(target.at) || null },
        text: '', originalText: '', replyTo: msg, why, attachments: [],
        draftedBy: drafter, ...drafterGroupsOf(ctx), authority: 'draft', at: cameAt, updatedAt: t, state: 'proposed',
        policy: { mode: decision.mode, reasons: decision.reasons, detail: decision.detail },
        sendAs: 'user', identity: identityFor(rec, 'user'),
        ttlMs: P.PROPOSAL_TTL_MS, awaitingSince: null, edited: false, approvedBy: null, reason: null, result: null, receipt: null, receiptDelivery: null,
        history: [{ state: 'proposed', at: t, by: drafter.kind }],
      };
    });
    await auditOutbox(created, 'propose', { mode: decision.mode, reasons: decision.reasons, recall: { msg } });
    await transition(created.id, 'awaiting-approval', 'policy');
    await pointerSync(en.key);
    notifyOutbox([created.id]);
    notify([convId]);
    return { ok: true, proposal: agentProposalView(ctx, store.outbox.snapshot().proposals[created.id]), decision };
  }
  const COMPOSE_NOT_FOUND = 'no such account (not found, or you have no access to the whole account) — `vibespace-channels status` shows your access';
  /**
   * COMPOSE A NEW MESSAGE (B-6acc, the owner 2026-09-26: "给我一个agent使用
   * 我的 gmail 的能力，让它能读取和发送邮件"). A NEW conversation, where
   * `reply` only answers inside one. Everything a reply rides applies:
   * REACH FIRST — an agent needs access to the WHOLE account (an account
   * access row, or a hand-written account-scope grant), else the uniform
   * not-found; the adapter must DECLARE `caps.compose` (Lark does not —
   * `compose-not-available`, by name); the account's send identity is asked
   * NOW (`composeCaps` — Gmail without a sending scope answers
   * `send-scope-not-granted` and NOTHING is created); the SAME outbox policy
   * (the account's, else the adapter's default — review; direct only when it
   * says so AND the caller's account access holds `send` AND no guard fires:
   * links, attachments, off-hours), the same honesty line, the same audit,
   * the same receipt. The proposal is keyed `<account>/~compose/<id>` until
   * the vendor answers with the new thread's id.
   */
  /**
   * lane webhook-l1-server: COMPOSE TO NAMED RECIPIENTS of one conversation (`compose --caller <id>[,<id>]|all` on a webhook
   * path) — the adapter's prepareSend expands and judges the list ONCE (unknown / revoked / delivery none refused by name,
   * COMPOSE_MAX_RECIPIENTS the ceiling), then ONE proposal per recipient through `propose` (each its own policy, card,
   * receipt). `{ok, proposals: [{recipient, ...answer}], skipped}`.
   */
  // lane webhook-l3-cli-pair: a caller row a refusal names reaches the agent through the belt (a paired peer's name is ITS words)
  const callerRow = (c) => ({ id: agentId(String((c && c.id) || ''), 40), name: agentId(String((c && c.name) || ''), 80), delivery: c && c.delivery });
  async function composeEach(ctx, adapterId, convId, input = {}, guards = {}) {
    const cameAt = now();   // row B-8e40: each draft is filed by the time the verb came in, however long the ones before it took
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec) return ACL.notFound();
    if (ctx && ctx.kind === 'agent' && !ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    const c = registry.capsOf(rec.kind);
    if (!(c.prepareSend === true && c.replyEnvelope === true)) return { ok: false, code: 'compose-not-available', error: `${rec.label || rec.id} has no per-recipient sends` };
    let pr;
    try { pr = await adapterFor(rec).adapter.prepareSend(convId, { text: String((input && input.text) || ''), recipients: input && input.recipients }); }
    catch (err) { const why = (err && err.detail && err.detail.why) || (err && err.code) || 'unknown'; return { ok: false, code: err && err.code === 'not-found' ? 'not-found' : 'send-not-available', why, error: (err && err.message) || why, ...(err && err.detail && Array.isArray(err.detail.callers) ? { callers: err.detail.callers.slice(0, 50).map(callerRow) } : {}) }; }
    const ids = Array.isArray(pr && pr.recipients) ? pr.recipients : [];
    if (!ids.length) return { ok: false, code: 'send-not-available', why: 'no-recipient', error: 'nobody to send to — nothing was created' };
    const proposals = [];
    for (const id of ids) proposals.push({ recipient: id, ...(await propose(ctx, adapterId, convId, { ...input, recipient: id, replyTo: null }, { ...guards, cameAt })) });
    return { ok: proposals.every((x) => x.ok), proposals, skipped: Array.isArray(pr.skipped) ? pr.skipped : [] };
  }
  async function compose(ctx, adapterId, input, guards = {}) {
    const staged = { dir: null };   // B-574d, as propose's
    try { return await composeStaged(ctx, adapterId, input, guards, staged); } finally { await OF.discard(staged.dir); }
  }
  async function composeStaged(ctx, adapterId, input, guards, staged) {
    const cameAt = Number(guards && guards.cameAt) || now();   // row B-8e40, as a reaction's; of a replace, when that came in
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    const agent = !!(ctx && ctx.kind === 'agent');
    if (!rec) return agent ? { ok: false, code: 'not-found', error: COMPOSE_NOT_FOUND } : { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    if (agent && !ACL.canSee(ACL.effective(ctx, { key: '', adapterId: rec.id }, accountScopeGrants(rec.id)).level)) return { ok: false, code: 'not-found', error: COMPOSE_NOT_FOUND };
    if (rec.enabled === false) return { ok: false, code: 'send-not-available', error: `${rec.label || rec.id} is disabled`, why: 'disabled' };
    const c = registry.capsOf(rec.kind);
    if (!(c.compose === true && (c.sendAs || []).length)) return { ok: false, code: 'compose-not-available', error: `${rec.label || rec.id} cannot start a new conversation from here — its adapter declares no compose; reply inside an existing conversation instead` };
    const v = P.validateCompose(input);
    if (!v.ok) return { ok: false, code: 'bad-proposal', error: v.error, ...(v.why ? { why: v.why } : {}) };
    const att = attachPrepare(rec, v.proposal, ctx);
    if (!att.ok) return att.answer;
    let who = null;
    try {
      const cc = await adapterFor(rec).adapter.composeCaps();
      const as = Array.isArray(cc.sendAs) ? cc.sendAs : [];
      who = as.includes('user') ? { as: 'user', why: null } : as.includes('bot') ? { as: 'bot', why: null } : { as: null, why: cc.why || 'unknown' };
    } catch (err) { who = { as: null, why: (err && err.detail && err.detail.why) || (err && err.code) || 'unknown' }; }
    if (!who.as) return { ok: false, code: 'send-not-available', error: `sending is not available on this account (${who.why})`, why: who.why };
    const t = now();
    // B-574d: the files are written now, off the loop, and who may send is asked behind the write, as in propose
    if (agent && !stillSees(callerNow(ctx), adapterId, null)) return { ok: false, code: 'not-found', error: COMPOSE_NOT_FOUND };
    staged.dir = await OF.stage(store.dir, att.files);
    const by = callerNow(ctx), recBy = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    if (!recBy || (agent && !stillSees(by, adapterId, null))) return { ok: false, code: 'not-found', error: agent ? COMPOSE_NOT_FOUND : `no such account '${adapterId}'` };
    if (recBy.enabled === false) return { ok: false, code: 'send-not-available', error: `${rec.label || rec.id} is disabled`, why: 'disabled' };
    // the authority the drafter holds ON THE ACCOUNT: the user's own is
    // `send`; an agent's is its account access rows' (itself or a group of
    // its), clamped by the account's two caps — else draft
    let authority = 'draft';
    if (!agent) authority = 'send';
    else {
      const effA = effectiveForAccount(recBy.id);
      const capsA = { offersSend: true, sendWhy: null, policyRequiresReview: policyRequiresReview(recBy, null) };
      if (effA && effA.access.some((x) => F.rowNames(x.row, by) && F.effectiveAuthority(x.row, capsA).authority === 'send')) authority = 'send';
    }
    const decision = P.decideOutbound({ channelPolicy: policyFor(recBy, null), guards: guardsFromSettings(), proposal: { ...v.proposal, authority }, now: now() });
    const drafter = agent ? { kind: 'agent', id: ctx.id, name: ctx.name || null } : { kind: 'user', id: null, name: null };
    const full = attachNoRoom(ctx, att.files);
    if (full) return full;
    let created = null;
    await store.outbox.update((ob) => {
      const id = store.outbox.nextId();
      const cp = v.proposal.compose;
      created = ob.proposals[id] = {
        id, adapterId, convId: null, key: `${adapterId}/~compose/${id}`, title: cp.subject,
        compose: { to: cp.to.slice(), cc: cp.cc.slice(), subject: cp.subject },
        text: v.proposal.text, originalText: v.proposal.text, replyTo: null, why: v.proposal.why, attachments: OF.metaOf(att.files),
        draftedBy: drafter, ...drafterGroupsOf(by), authority, at: cameAt, updatedAt: t, state: 'proposed',
        policy: { mode: decision.mode, reasons: decision.reasons, detail: decision.detail },
        sendAs: who.as, identity: identityFor(rec, who.as),
        ttlMs: P.PROPOSAL_TTL_MS, awaitingSince: null, edited: false, approvedBy: null, reason: null, result: null, receipt: null, receiptDelivery: null,
        history: [{ state: 'proposed', at: t, by: drafter.kind }],
      };
    });
    await OF.commit(store.dir, staged.dir, created.id);
    staged.dir = null;
    await auditOutbox(created, 'propose', { mode: decision.mode, reasons: decision.reasons, compose: true });
    await markCollect(created.id, guards, decision);   // lane inline-receipts-compose-api: a NEW mail sent directly is read inline by the CLI that waits, as a reply is
    if (decision.mode === 'direct') {
      await transition(created.id, 'sending', 'policy', (p) => { p.approvedBy = 'policy'; });
      await sendNow(created.id, { deadline: commandDeadline(ctx, guards, decision, t) });
    } else {
      await transition(created.id, 'awaiting-approval', 'policy');
      await composePointerSync(adapterId);
      notifyOutbox([created.id]);
    }
    const fresh = store.outbox.snapshot().proposals[created.id];
    return { ok: true, proposal: agentProposalView(ctx, fresh), decision, ...inlineReceiptOf(fresh, guards, decision) };
  }
  /** The For-you pointer for COMPOSED messages awaiting approval — one per
   *  account (a composed message has no conversation to hang one on), its
   *  id on the account record, retracted by this producer when the last one
   *  leaves `awaiting-approval`. */
  // B-44f3 (For you held unread): a pointer's sync WAITS for the read — while held its file cannot be written, and the retract below
  // forgets the item's id before it closes it (the close refused ⇒ an orphan pointer, open for good); one deferred sync a key
  const syncAtRead = new Set();
  const waitRead = (key, fn) => {
    if (!userTodos || typeof userTodos.isHeldUnread !== 'function' || !userTodos.isHeldUnread()) return false;
    if (!syncAtRead.has(key)) { syncAtRead.add(key); userTodos.whenRead(() => { syncAtRead.delete(key); fn().catch((e) => log.warn(`[channels] ${key}: the pointer's sync at the read failed: ${(e && e.message) || e}`)); }, 'a channels pointer'); }
    return true;
  };
  async function composePointerSync(adapterId) {
    if (waitRead(`~compose:${adapterId}`, () => composePointerSync(adapterId))) return;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return;
    const awaiting = proposalsFor().filter((p) => p.adapterId === adapterId && p.compose && p.state === 'awaiting-approval');
    const label = rec.label || rec.id;
    if (awaiting.length) {
      if (rec.composeTodoId || !userTodos || typeof userTodos.add !== 'function') return;
      const latest = awaiting[0];
      const who = latest.draftedBy && latest.draftedBy.kind === 'agent' ? (latest.draftedBy.name || latest.draftedBy.id) : null;
      const subject = String((latest.compose && latest.compose.subject) || '').slice(0, 160);
      const to = ((latest.compose && latest.compose.to) || []).join(', ').slice(0, 200);
      try {
        const item = userTodos.add(INBOX_KEY, {
          origin: 'channels', urgency: 'normal', by: 'agent', sessionName: 'Channels',
          action: { type: 'open-outbox', adapterId },   // lane ui-needs-a-button pick 6: its door opens THE Outbox (src/foryou-actions.js) — one pointer per account
          text: `New messages awaiting approval on ${label}`,
          detail: `${awaiting.length} new message(s) awaiting your approval on ${label}.\nLatest${who ? ` (${who})` : ''}: to ${to} — "${subject}"\n\nOpen the Outbox to approve, edit or reject.`,
          i18n: {
            text: { key: i18nKey('New messages awaiting approval on {account}'), params: { account: label } },
            detail: [
              { key: i18nKey('{n} new message(s) awaiting your approval on {account}.'), params: { n: awaiting.length, account: label } },
              { key: i18nKey('Latest: to {to} — "{subject}"'), params: { to, subject } },
              { key: i18nKey('Open the Outbox to approve, edit or reject.') },
            ],
            source: INBOX_SOURCE,
          },
        });
        if (item && item.id) await store.adapters.update(() => { rec.composeTodoId = item.id; });
      } catch (e) { log.warn(`[channels] ${adapterId}: could not file the compose approval pointer (${(e && e.message) || e}) — the Outbox badge still shows it`); }
      return;
    }
    if (!rec.composeTodoId) return;
    const id = rec.composeTodoId;
    await store.adapters.update(() => { rec.composeTodoId = null; });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try { const it = userTodos.get(id); if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(id, 'done', RESOLVED_BY); } catch {}
  }

  /**
   * APPROVE (maybe edited). THE UNCONDITIONAL RE-RESOLUTION (§9.2 r4): a
   * proposal may have waited 24 h; the conversation may have kicked the user
   * out, turned read-only or been dissolved. `convCaps` is refreshed here,
   * before the send, every time — and a "cannot send" answer stops with the
   * typed `send-not-available` plus the adapter's own reason, the proposal
   * lands in `failed`, and the receipt carries that reason verbatim.
   */
  /** slack-core verify r1 (F2): the decision an owner's edit carries (see approve) — `{ok, prepared}` or a refusal. */
  /** B-82c2: THE PEOPLE A CONVERSATION'S OWN RECORDS HOLD — its authors (a person, never an application) and the members
   *  its messages mention (`record.mentions`: the vendor's id + the name) — the first place a proposal's @name is looked up
   *  (an adapter reads the vendor only for a name not found here). The newest LOOK_BACK_PEOPLE records, newest name wins. */
  const LOOK_BACK_PEOPLE = 500;
  /** round wfgpbe038 (a small): the refusal for a name two people here bear names a way out that works even when the FULL name
   *  itself is shared — the @ dropped (the name goes as words), or which one said in words. */
  const sharedNameWords = (names) => `more than one person who is, or may be, in this conversation bears the name after @ (${names.slice(0, 5).join(', ')}): write a longer name if one tells them apart; if the full name itself is shared, drop the @ (the name goes as words) or say in words which one`;
  /** THE DECISION AS STORED on a proposal (the proposal's and the edit's, one shape): the mentions with their notify names (one to
   *  one), the plain words, the OPEN words with the read's reason (round wn462wr7s: their own list to the card), the overflow. */
  const storedPrepared = (d) => ({ mentions: d.mentions, notifies: d.notifies, plain: d.plain, ...(Array.isArray(d.open) && d.open.length ? { open: d.open.slice(), ...(d.openWhy ? { openWhy: d.openWhy } : {}) } : {}), ...(Array.isArray(d.over) && d.over.length ? { over: d.over.slice() } : {}), ...(d.everyone ? { everyone: true } : {}),
    // round wfgpbe038: the decided PLACES (rule D: the wire tags only these), the names decided WITHOUT the whole member list
    // (rule B: said on the card, with the read's reason), the at-words past the bounds (said), the proposal's member read's key
    ...(Array.isArray(d.places) && d.places.length ? { places: d.places.slice() } : {}), ...(Array.isArray(d.unchecked) && d.unchecked.length ? { unchecked: d.unchecked.slice(), ...(d.uncheckedWhy ? { uncheckedWhy: d.uncheckedWhy } : {}) } : {}),
    ...(Number.isInteger(d.unread) && d.unread > 0 ? { unread: d.unread } : {}), ...(typeof d.readKey === 'string' ? { readKey: d.readKey } : {}), at: d.at });
  /** → { people } | { unread }: who a message notifies is never decided without them (a name only they answer would notify nobody, unsaid).
   *  People alone: a user group of Slack's is nobody who may be meant by an @Name (B-0f7e). */
  async function knownPeopleOf(adapterId, convId, road) {
    let recs = [];
    try { recs = (await road(() => store.readTailSettled(adapterId, convId, { limit: LOOK_BACK_PEOPLE, cold: true }))).records; } catch (e) { return { unread: (e && e.code) || 'error' }; }   // B-54e3 (主开发 r16209 A): off the loop; no place is asked
    const byId = new Map();
    for (const r of Array.isArray(recs) ? recs : []) {
      const a = r && r.author;
      if (a && typeof a.id === 'string' && a.id && !a.isBot && typeof a.name === 'string' && a.name) byId.set(a.id, a.name);
      for (const m of Array.isArray(r && r.mentions) ? r.mentions : []) if (m && typeof m.id === 'string' && m.id && m.kind !== 'broadcast' && m.kind !== 'group' && typeof m.name === 'string' && m.name) byId.set(m.id, m.name);
    }
    return { people: [...byId].map(([id, name]) => ({ id, name })) };
  }
  /** THE EDIT'S DECISION (round wn462wr7s): the edited text decided FRESH by the adapter's one decision, kept as it comes — the
   *  edit keeps NOTHING of the earlier decision by itself. The earlier decision's mentions join the people the records hold as
   *  name+id pairs (`known`), so a name decided before
   *  is decided again only where the edited text still names it and nothing after it could continue a longer name. */
  const pairsOf = (pr) => (pr && Array.isArray(pr.mentions) ? pr.mentions : []).filter((m) => m && !m.raw && typeof m.id === 'string' && m.id !== 'all' && typeof m.name === 'string' && m.name).slice(0, 50).map((m) => ({ id: m.id, name: m.name }));
  async function prepareEdit(p0, text, road) {
    const rec = adapterRecords().adapters.find((r) => r.id === p0.adapterId) || null;
    if (!rec) return { ok: true, prepared: null };   // the approval's recheck refuses it by name
    let fresh;
    const kp = await knownPeopleOf(p0.adapterId, p0.convId, road);
    if (kp.unread) return savedUnread(kp.unread, 'nothing was sent');
    try { fresh = await adapterFor(rec).adapter.prepareSend(p0.convId, { text, known: [...pairsOf(p0.prepared), ...kp.people], ...(p0.prepared && typeof p0.prepared.readKey === 'string' ? { readKey: p0.prepared.readKey } : {}) }); }   // B-82c2: the edit decides as the proposal did (its one member read kept)
    catch (err) { return { ok: false, code: 'send-not-available', why: 'prepare-send', error: `who the edited message would notify could not be resolved (${(err && err.code) || 'unknown'}) — nothing was sent; approve it again` }; }
    if (fresh.tooLong) return { ok: false, code: 'bad-proposal', why: 'too-long', error: 'the edited message is longer than one message may be here — nothing was sent; shorten it' };
    if (fresh.unresolved.length) return { ok: false, code: 'bad-proposal', why: 'mention-ambiguous', ambiguous: fresh.unresolved.slice(0, 10), error: `${sharedNameWords(fresh.unresolved)} — nothing was sent` };
    return { ok: true, prepared: storedPrepared(fresh) };
  }
  async function approve(id, { text = null, by = 'user', consent = null, mayWake = null, deliver = null, shown = null, withoutFiles = false, pressed = null } = {}) {
    const p0 = store.outbox.snapshot().proposals[id];
    if (!p0) return { ok: false, code: 'not-found', error: 'no such proposal' };
    if (p0.state !== 'awaiting-approval') return { ok: false, code: 'bad-state', error: `proposal is ${p0.state}, not awaiting approval`, state: p0.state };
    const road = savedRoad(p0.adapterId, p0.convId);
    // r6 verify F6: the approval names WHAT THE CARD SHOWED (`shown` = the PURE digest of the record it was drawn
    // from); a proposal that no longer is that record — the text, the conversation, the answered message, the
    // recipients, the identity, the sender line — is refused by name, nothing moves and nothing is sent
    if (shown !== null && shown !== undefined) {
      const v0 = proposalView(p0), now0 = P.shownDigest(v0);
      // B-82c2 the second follow (主开发 r1403 (3)): a press from a PAGE OPENED BEFORE THE UPDATE — its bundle's digest has no
      // decision field, so it is this record's digest without it — is told the ONE act that ends it (reload this page), by a
      // code that page does not know: it shows these words as they are, never «read the card again», which no read ends
      if (String(shown) !== now0 && v0.prepared && typeof v0.prepared === 'object' && String(shown) === P.shownDigest(v0, { decision: false })) return { ok: false, code: 'page-outdated', error: 'this page was opened before an update and does not show who this message notifies — nothing was sent; copy any edit you typed, reload this page, then decide', proposal: v0 };
      if (String(shown) !== now0) return { ok: false, code: 'changed-since-shown', error: 'this proposal is not what the card you approved showed — nothing was sent; read the card again, then decide', proposal: proposalView(p0) };
    }
    // r3: approving a send that starts a turn is a wake — the echo first
    // (nothing moves on a refusal: the proposal still awaits). 2026-09-27: a
    // receipt the decider chose to deliver NOW is a wake too — in the same echo
    const reactionKind = p0.kind === 'reaction';
    // lane channels-proposals-recall: a recall has no text to edit either (Approve takes the message back; Reject keeps it)
    if (p0.kind === 'recall' && typeof text === 'string' && text.trim()) return { ok: false, code: 'bad-proposal', error: 'a recall has no text to edit — approve or reject it', why: 'recall' };
    // lane channel-threads: a reaction has no text to edit and never starts a turn (spec §5.3)
    if (reactionKind && typeof text === 'string' && text.trim()) return { ok: false, code: 'bad-proposal', error: 'a reaction has no text to edit — approve or reject it', why: 'reaction' };
    const wakeN = !reactionKind && p0.kind !== 'recall' && sendStartsTurn(adapterRecords().adapters.find((r) => r.id === p0.adapterId) || null) ? 1 : 0;
    const rch = receiptChoiceFor(p0, deliver);
    const echo = wakeGate(p0.convId, wakeN + rch.n, { consent });
    if (!echo.ok) return { ...echo, proposal: proposalView(p0) };
    const edited = !reactionKind && typeof text === 'string' && text.trim() && text !== p0.text;
    if (edited) {
      // verify r1 (C1): the STORED files are records (their bytes on disk, bound by sha256) — the edit re-judges the text
      const v = P.validateProposal({ ...p0, text, attachments: undefined });
      if (!v.ok) return { ok: false, code: 'bad-proposal', error: v.error };
    }
    // slack-core verify r1 (F2): an OWNER'S EDIT on an adapter that declared `prepareSend` is decided like the proposal
    // was — B-82c2 round wn462wr7s: FRESH, by the adapter's one decision (the earlier mentions only join the known people as
    // pairs): a name two people answer ⇒ refused by name, nothing sent; a name the edit dropped notifies nobody; stored with the edit
    // round wfgpbe038 RULE C — THE PRESS SENDS ONLY WHAT THE CARD SHOWED FOR EXACTLY THIS TEXT: an edit (or a proposal stored
    // before its adapter decided mentions) is decided here; when its decision is not the one the card showed (who is notified,
    // everyone, the open words, the words that are no member, the names not checked, the words past the bounds), the text and
    // its decision are stored in ONE step, NOTHING is sent, and the answer is `mentions-changed` — the card redraws with the new
    // rows and one line saying the decision changed; the next press sends what it shows
    let prepared = null;
    const recD = !p0.compose && !reactionKind && p0.kind !== 'recall' ? (adapterRecords().adapters.find((r) => r.id === p0.adapterId) || null) : null;
    if (recD && (registry.capsOf(recD.kind) || {}).prepareSend === true && (edited || !p0.prepared)) {
      const pe = await prepareEdit(p0, edited ? text : p0.text, road);
      if (!pe.ok) return { ...pe, proposal: proposalView(p0) };
      prepared = pe.prepared;
      if (prepared && P.decisionSummary(prepared) !== P.decisionSummary(p0.prepared)) {
        await store.outbox.update((ob) => {
          const p = ob.proposals[id];
          if (!p || p.state !== 'awaiting-approval' || p.text !== p0.text) return;   // moved meanwhile: nothing stored here
          if (edited) { p.text = text; p.edited = true; }
          p.prepared = prepared; p.decisionChanged = { at: now(), by }; p.updatedAt = now();
        });
        const p1 = store.outbox.snapshot().proposals[id];
        notifyOutbox([id]);
        return { ok: false, code: 'mentions-changed', why: 'mentions-changed', error: edited ? 'the edit changes who this message notifies — nothing was sent; the card now shows it: read it, then approve again' : 'who this message notifies was decided now — nothing was sent; the card now shows it: read it, then approve again', proposal: proposalView(p1) };
      }
    }
    const composing = !!p0.compose && !p0.result;
    const cf0 = composing ? { en: null, rec: adapterRecords().adapters.find((r) => r.id === p0.adapterId) || null } : convFor(p0.adapterId, p0.convId);
    const { en, rec } = cf0;
    const t = now();
    let cc = null, ccErr = null;
    // a COMPOSED message re-asks the ACCOUNT (`composeCaps`), a reply its conversation
    if (rec) { try { cc = composing ? await adapterFor(rec).adapter.composeCaps() : await refreshConvCaps(p0.adapterId, p0.convId, { join: false }); } catch (err) { ccErr = (err && err.message) || String(err); } }
    const c = rec ? registry.capsOf(rec.kind) : null;
    const stillOffered = composing
      ? !!(rec && cc && Array.isArray(cc.sendAs) && cc.sendAs.includes(p0.sendAs))
      : reactionKind
        ? !!(rec && en && cc && c && caps.offers(c, cc, p0.reaction && p0.reaction.op === 'remove' ? 'unreact' : 'react', t).offered)
        : !!(rec && en && cc && c && caps.offers(c, cc, p0.sendAs === 'bot' ? 'send-as-bot' : 'send-as-user', t).offered);
    // r6 verify F1 / F3: the reply's target re-judged — the answered message must still be a STORED message of this
    // conversation, and an envelope adapter's recipients must be the ones resolved (and shown) at propose
    // B-54e3 (主开发 r16209 D): not to be read = not judged — the card waits as it is; and what this read says is what the send hands on
    const target = stillOffered && !composing ? await replyRecheck(p0, rec, road) : null;
    if (target && target.unread) return { ...savedUnread(target.unread, 'nothing was sent'), proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    const targetWhy = target ? target.why : null;
    if (!stillOffered || targetWhy) {
      const why = targetWhy || (!rec ? 'adapter no longer exists' : ccErr ? `convCaps could not be resolved (${ccErr})` : (cc && cc.why) || 'not-offered');
      const receiptChoice = receiptPaceFor(p0, rch, mayWake);
      await transition(id, 'failed', 'recheck', (p) => {
        p.approvedBy = by; if (edited) { p.text = text; p.edited = true; } if (prepared) p.prepared = prepared; delete p.decisionChanged;
        stampReceiptChoice(p, receiptChoice);
        p.reason = `send-not-available: ${why}`; p.failure = { code: 'send-not-available', why, at: now() };
      });
      const p1 = store.outbox.snapshot().proposals[id];
      await auditOutbox(p1, 'refused-at-approval', { code: 'send-not-available', why });
      await receipt(id, { pressed });
      await pointerSync(p1.key);
      notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
      log.log(`[channels] outbox ${id}: approval refused — ${why}`);
      return { ok: false, code: 'send-not-available', why, error: `cannot send now: ${why}`, proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    }
    // lane lark-upload-preflight (userW inc-muxsy69b-mjg1): WHAT THE CARD SHOWS IS WHAT LANDS — files this account cannot
    // carry leave only as the owner's "Send without the file" (`withoutFiles`); a plain Approve is refused, nothing sent
    const stored0 = reactionKind ? [] : P.storedAttachments(p0);
    // B-09d2 r1 (the lane's adversarial read): a proposal stored BEFORE the submit check — files with a placement the row's
    // files may not take — is refused at Approve by the same rule: nothing sent, it still waits (reject it, or send it
    // without the files)
    const plNow = composing ? null : P.placementOf(p0);
    if (stored0.length && !withoutFiles && plNow && c && !P.filePlacementsOf(c).includes(plNow)) return { ok: false, code: 'placement-not-offered', why: 'with-files', placement: plNow, offered: P.filePlacementsOf(c), error: `files cannot go with ${P.PLACEMENT_NOUNS[plNow]} on this channel — nothing was sent; send it without the files, or reject it and propose it again` };
    const fb = stored0.length && rec ? filesBlockedOf(filesOfferFor(rec, cc, t)) : null;
    if (stored0.length && withoutFiles && !String((edited ? text : p0.text) || '').trim()) return { ok: false, code: 'bad-proposal', why: 'nothing-without-files', error: 'this proposal is only its files — without them nothing is left to send; reject it, or re-authorize the account and approve again', proposal: proposalView(p0) };
    if (fb && !withoutFiles) return { ok: false, code: 'attachments-not-sendable', why: 'attachments-not-sendable', requiredScopes: fb.requiredScopes, error: `this account's sign-in cannot send files (needs ${fb.requiredScopes.join(' or ')}) — nothing was sent; re-authorize the account, or approve it as "Send without the file"`, proposal: proposalView(p0) };
    const leftOut = stored0.length && withoutFiles ? { at: t, why: fb ? fb.why : 'owner', requiredScopes: fb ? fb.requiredScopes : [] } : null;
    // …then the pace, only once the send is still offered (a refusal above
    // spends no slot); a floored approve leaves the proposal AWAITING
    const gate = wakeGate(p0.convId, wakeN, { mayWake });
    if (!gate.ok) return { ...gate, proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    const receiptChoice = receiptPaceFor(p0, rch, mayWake);   // the drafter's own pace too: only once the decision is made (B-54e3: a file that could not be read refused above, and its press again was paced)
    // r4: a THROW after the grant (the transition's or the send's store
    // write refused) gives the slot back unless the request may have left
    try {
      // round wke4s5jp9 (4) — THE PRESS THAT WAITS: this press checked p0 (its text, its decision) before the awaits above; an edit
      // from another device that landed meanwhile changed the record — the step that moves it to sending refuses, nothing is sent
      const tr = await transition(id, 'sending', by, (p) => { if (leftOut) p.filesLeftOut = leftOut; p.approvedBy = by; if (edited) { p.text = text; p.edited = true; } if (prepared) p.prepared = prepared; delete p.decisionChanged; if (p.failure) { p.failure = null; p.reason = null; } stampReceiptChoice(p, receiptChoice); },
        { unless: (p) => p.text !== p0.text || P.decisionSummary(p.prepared) !== P.decisionSummary(p0.prepared), unlessWhy: 'this proposal changed while the press waited — nothing was sent; read it again, then decide' });
      if (!tr.ok) { wakeRefundIfUnsent(gate, { mayWake }, p0.convId, id); return tr.changed ? { ok: false, code: 'changed-since-shown', error: tr.why, proposal: proposalView(store.outbox.snapshot().proposals[id]) } : { ok: false, code: 'bad-state', error: tr.why }; }
      await auditOutbox(store.outbox.snapshot().proposals[id], 'approve');
      await sendNow(id, { pressed, target });
    } catch (err) {
      wakeRefundIfUnsent(gate, { mayWake }, p0.convId, id, { threw: true });
      throw err;
    }
    wakeRefundIfUnsent(gate, { mayWake }, p0.convId, id);
    const fresh = store.outbox.snapshot().proposals[id];
    if (fresh.state === 'awaiting-approval' && fresh.failure && fresh.failure.code === 'saved-messages-unread') return { ...savedUnread(fresh.failure.why, 'nothing was sent'), proposal: proposalView(fresh) };   // B-54e3: it waits for the person again (backToAwaiting)
    // lane lark-send-hold: a send HELD for the vendor's reset is an approval that landed — its wait is the answer, never an error
    const went = fresh.state === 'sent' || (fresh.state === 'sending' && !!fresh.held);
    return { ok: went, code: went ? null : fresh.state, error: went ? null : (fresh.reason || fresh.state), ...(fresh.held && fresh.state === 'sending' ? { held: true } : {}), proposal: proposalView(fresh) };
  }

  // ── HOW THE DRAFTER HEARS OF A DECISION IS CHOSEN AT THE DECISION (2026-09-27, owner ruling) ──
  /** The decider's delivery choice, normalized (`next-turn` unless `wake-now`
   *  was asked), and how many wakes it would cause (0 | 1 — only an agent's
   *  draft has somebody to wake). */
  function receiptChoiceFor(p0, deliver) {
    // a reaction never earns a billed turn (spec §5.3): its receipt rides the next one, whatever was asked
    if (p0 && p0.kind === 'reaction') return { choice: 'next-turn', n: 0 };
    if (p0 && p0.kind === 'recall') return { choice: 'next-turn', n: 0 };   // lane channels-proposals-recall: the same
    const choice = deliver === 'wake-now' ? 'wake-now' : 'next-turn';
    return { choice, n: choice === 'wake-now' && p0 && p0.draftedBy && p0.draftedBy.kind === 'agent' && p0.draftedBy.id ? 1 : 0 };
  }
  /** With sign-in OFF the owner's routes are paced like an agent (`mayWake`,
   *  the groups engine's persisted ledger, keyed by the drafter): a floored
   *  wake-now is DOWNGRADED to the next message and says so — the decision
   *  itself is never refused for it — and the wake is OWED (lane paced-wake-retry:
   *  `receiptNow` parks it beside the stashed receipt). `{choice, paced, pacedMs, pacedBy}`. */
  function receiptPaceFor(p0, rch, mayWake) {
    if (!rch.n || typeof mayWake !== 'function') return { choice: rch.choice, paced: null };
    const cid = drafterIdOf(p0); if (!cid) return { choice: 'next-turn', paced: 'which conversation it is now is not known', pacedMs: 0, pacedBy: mayWake.sender || null };   // row B-8e40: no pace to ask it by, so no wake is owed
    let pace = null;
    try { pace = mayWake(cid); } catch (err) { pace = { reason: `the wake pace failed (${(err && err.message) || err})` }; }
    if (pace === true) return { choice: rch.choice, paced: null };
    // THE SAME GATE AS EVERY PARK, asked before anything is promised (acceptance r6, P22, measured: a live agy drafter was told «sends it in N s» and later «its conversation is not running»): a drafter no wake could reach is answered with its own reason
    let blocked = null;
    try { blocked = deliver && typeof deliver.wakeBlock === 'function' ? deliver.wakeBlock(cid) : null; } catch { blocked = null; }
    return { choice: 'next-turn', paced: String((pace && (pace.rule || pace.reason)) || 'rate floor').slice(0, 200), pacedMs: !blocked && Number(pace && pace.retryInMs) > 0 ? Number(pace.retryInMs) : 0, ...(blocked ? { blocked: blocked.cause } : {}), pacedBy: mayWake.sender || null };
  }
  function stampReceiptChoice(p, rc) {
    p.receiptChoice = rc.choice;
    if (rc.paced) p.receiptChoicePaced = rc.paced;
    if (rc.blocked) p.receiptChoiceBlocked = rc.blocked;
    if (rc.pacedMs) { p.receiptPacedMs = rc.pacedMs; p.receiptPacedAt = now(); p.receiptPacedBy = rc.pacedBy; }
  }

  async function reject(id, { reason = null, by = 'user', deliver = null, consent = null, mayWake = null, pressed = null } = {}) {
    const p00 = store.outbox.snapshot().proposals[id];
    const rch = receiptChoiceFor(p00, deliver);
    // a rejection the decider wants the agent to hear NOW is a wake — its echo first (nothing moves on a refusal)
    if (p00 && p00.state === 'awaiting-approval') {
      const echo = wakeGate(p00.convId, rch.n, { consent });
      if (!echo.ok) return { ...echo, proposal: proposalView(p00) };
    }
    const receiptChoice = p00 && p00.state === 'awaiting-approval' ? receiptPaceFor(p00, rch, mayWake) : { choice: rch.choice, paced: null };
    const tr = await transition(id, 'rejected', by, (p) => { p.reason = reason ? String(reason).slice(0, 500) : P.REJECTED_DEFAULT_REASON; p.approvedBy = null; stampReceiptChoice(p, receiptChoice); });
    if (!tr.ok) return { ok: false, code: 'bad-state', error: tr.why, state: (store.outbox.snapshot().proposals[id] || {}).state || null };
    const p = store.outbox.snapshot().proposals[id];
    await auditOutbox(p, 'reject', { reason: p.reason });
    await receipt(id, { pressed });
    await pointerSync(p.key);
    notifyOutbox([id]); notify(p.convId ? [p.convId] : []);
    return { ok: true, proposal: proposalView(store.outbox.snapshot().proposals[id]) };
  }

  // ── THE AGENT TAKES ITS OWN PROPOSAL BACK (2026-09-27, the owner: "agent
  // 似乎没有撤回之前制作的 draft 的能力，必须要我手动 reject 是吗？") ──────────
  // `withdrawn` is a terminal state the PURE table lets ONLY `agent` enter,
  // ONLY from `proposed` / `awaiting-approval` (never from `sending`, never
  // from a lost outcome). The drafter is the proposal's own conversation id —
  // a Task-Group sibling is `not-yours`, never a silent no-op. Withdrawing
  // retracts the conversation's For-you pointer through the SAME producer
  // (`pointerSync`) the moment no proposal awaits there, audits one line and
  // broadcasts ONCE. The receipt is recorded (`status` shows it) and never
  // handed back to the agent that did it.
  //
  // REPLACE = withdraw + a new proposal, ATOMIC: the old one is checked
  // (yours, still withdrawable) BEFORE anything is created; the new one is
  // proposed; the old one is withdrawn ONLY if the policy accepted the new one
  // (created — awaiting approval or sent). A refusal of the new one leaves the
  // old one standing. While a replace runs, the old id is HELD: an approve /
  // reject of it waits for the replace to settle (and then finds it withdrawn),
  // the TTL sweep skips it — no decision can land between the check and the
  // withdrawal.
  const proposalHolds = new Map();   // proposal id → the tail of the work queued on it
  function onProposal(id, fn) {
    const prev = proposalHolds.get(id) || Promise.resolve();
    const run = prev.then(() => fn(), () => fn());
    const tail = run.then(() => {}, () => {}).then(() => { if (proposalHolds.get(id) === tail) proposalHolds.delete(id); });
    proposalHolds.set(id, tail);
    return run;
  }
  /** Who is asking, and may they see this proposal at all? A caller that
   *  cannot see its conversation (or its account, for a composed one) and
   *  shares no Task Group with its drafter gets the uniform not-found (no
   *  existence oracle); one that can is told `not-yours`. */
  function withdrawRefusal(p, by, verdict) {
    if (verdict.code !== 'not-yours') return { ok: false, code: verdict.code, error: verdict.why, state: p.state };
    const ctx = by || {};
    const d = p.draftedBy || {};
    let visible = false;
    try {
      if (p.convId) { const { en, rec } = convFor(p.adapterId, p.convId); visible = !!(en && rec && ACL.canSee(reachFor(ctx, rec, en).level)); }
      else visible = ACL.canSee(ACL.effective(ctx, { key: '', adapterId: p.adapterId }, accountScopeGrants(p.adapterId)).level);
    } catch { visible = false; }
    const sibling = d.kind === 'agent' && d.id ? GM.sharesGroup(groupsOfSession(d.id), ctx.groups) : false;   // B-96a4: by living groups: an archived one joins nobody
    if (!visible && !sibling) return { ok: false, code: 'not-found', error: 'no such proposal (not found, or not yours)' };
    return { ok: false, code: 'not-yours', error: verdict.why, state: p.state };
  }
  /** a draft as its drafter `by` holds it, where that was SHOWN already: a replace asks it before the new draft is filed, and writes `replaces` on that one only then (row B-8e40) */
  const heldBy = (p, by) => (agentDrafted(p) ? { ...p, draftedBy: { ...p.draftedBy, id: String(by.id) } } : p);
  /** `shown`: the second half of a replace. Whose the draft is was asked before the new one was filed, and is not asked again: a change of the id or a hold that came since would leave both to approve */
  async function withdrawNow(id, by, why, { replacedBy = null, notifyNow = true, shown = false, cameAt = now() } = {}) {
    const p0 = store.outbox.snapshot().proposals[id], whose = shown ? 'own' : whoseDraft(by, p0, cameAt), no = notShownOwn(whose);   // row B-8e40: by the time the verb came in (it waited for what was under way on the draft)
    if (no) return no;
    if (!p0) return { ok: false, code: 'not-found', error: 'no such proposal (not found, or not yours)' };
    const mine = whose === 'own' ? heldBy(p0, by) : asNow(p0), v = P.withdrawVerdict(mine, by);
    if (!v.ok) return withdrawRefusal(mine, by, v);
    const w = P.withdrawWhy(why);
    const tr = await transition(id, 'withdrawn', 'agent', (p, t) => {
      p.reason = P.withdrawReason(w);
      p.withdrawal = { by: { kind: 'agent', id: by.id, name: by.name || (p.draftedBy && p.draftedBy.name) || null }, why: w, at: t };
      if (replacedBy) p.replacedBy = replacedBy;
      p.approvedBy = null;
    });
    if (!tr.ok) {
      // the table refused between the read and the write (a decision landed first)
      const p1 = store.outbox.snapshot().proposals[id] || p0;
      return { ok: false, code: 'not-withdrawable', error: `proposal ${id} cannot be withdrawn: ${tr.why}`, state: p1.state };
    }
    const p = store.outbox.snapshot().proposals[id];
    await auditOutbox(p, 'withdraw', { why: w, by: by.id, ...(replacedBy ? { replacedBy } : {}) });
    // the receipt is RECORDED (`status` shows it) — never handed back to the agent that did it
    const rc = P.receiptFor(p);
    if (rc) await store.outbox.update((ob) => { if (ob.proposals[id]) ob.proposals[id].receipt = rc; });
    await pointerSync(p.key);
    if (notifyNow) { notifyOutbox([id]); notify(p.convId ? [p.convId] : []); }
    log.log(`[channels] outbox ${id}: withdrawn by its drafter ${by.id}${replacedBy ? ` (replaced by ${replacedBy})` : ''}`);
    return { ok: true, proposal: agentProposalView(by, store.outbox.snapshot().proposals[id]) };
  }
  /** WITHDRAW (the agent's own verb). `by` = the caller's principal as the
   *  route resolved it (`{kind:'agent', id, name, groups}`). */
  /** lane bl-msg B-da74 («Send the rest», userW inc-mw35tppf-jrvo follow-up): a SENT proposal whose files did not all land is sent
   *  again for ONLY those files — a NEW proposal built from the kept bytes (sent ones are kept KEEP_MS), answering the same message,
   *  no new draft. The OWNER's door is an own send (the press is the approval); the DRAFTING agent's (`vibespace-channels resend`)
   *  proposes it for the owner's review. Once per proposal (`restSentAs`). → propose()'s answer | a refusal by name */
  function resendRest(id, opts = {}) { const cameAt = now(); return onProposal(String(id || ''), () => resendRestNow(String(id || ''), opts, cameAt)); }   // r2: ONE press at a time per proposal (a double press, the agent's resend beside the owner's)
  async function resendRestNow(id, { ctx = null, pressed = null, guards = {} } = {}, cameAt = now()) {
    const p = store.outbox.snapshot().proposals[id];
    const agent = !!(ctx && ctx.kind === 'agent'), whose = agent ? whoseDraft(ctx, p, cameAt) : 'own', no = notShownOwn(whose, 'nothing was sent');   // row B-8e40
    if (no) return no;
    if (!p || whose !== 'own') return { ok: false, code: 'not-found', error: 'no such proposal of yours' };
    if (agent && !stillSees(ctx, p.adapterId, scopeConvOf(p))) return ACL.notFound();   // r2: reach first, before any answer about it
    if (p.state !== 'sent') return { ok: false, code: 'rest-not-sent', error: `proposal ${p.id} is ${p.state} — only a sent one has a rest to send`, state: p.state };
    if (restHeldBy(p)) return { ok: false, code: 'rest-already', error: `the rest of ${p.id} is on its way already — proposal ${p.restSentAs}`, proposalId: p.restSentAs };   // the shoulds: a stamp a stop left on a 'proposed' rest is no «once»
    const rest = restOf(p);
    if (!rest.length) return { ok: false, code: 'rest-nothing-left', error: `nothing of proposal ${p.id} is left to send (it landed whole, or what did not land cannot be sent again)` };
    if (p.attachmentsGoneAt) return { ok: false, code: 'rest-files-gone', error: `the files of ${p.id} are no longer kept — attach them again in a new reply` };
    const metas = rest.map((r) => ({ ...(p.attachments[r.n] || {}), n: Number.isInteger((p.attachments[r.n] || {}).n) ? p.attachments[r.n].n : r.n }));
    const vr = await OF.verify(store.dir, p.id, metas);   // r2: the bytes that leave are the bytes the person saw (sha256 + size), read off the loop
    if (!vr || !vr.ok) return { ok: false, code: 'rest-files-gone', error: `${(vr && vr.why) || 'a file is no longer stored'} — attach it again in a new reply` };
    const files = (vr.files || []).map((f) => ({ name: f.name, data: Buffer.from(f.data).toString('base64') }));
    // restack-411 (the release's law, test-spend-paths §2b r3: THE PRESS IS NEVER KEPT — it rides ONE request's chain as a call's
    // argument): the rest's input is built IN the propose call, never held in a variable
    const r = await propose(agent ? ctx : { kind: 'user' }, p.adapterId, p.convId, { text: '', attachments: files, ...(p.replyTo ? { replyTo: p.replyTo } : {}), ...(p.placement && p.placement !== 'chat' ? { placement: p.placement } : {}), ...(p.why ? { why: p.why } : {}), ...(!agent ? { direct: true, ...(pressed ? { pressed } : {}) } : {}) }, { ...guards, restOf: p.id, ...(agent ? { forceReview: true, cameAt } : {}) });   // r2: the agent's rest is always the user's to approve
    if (r && r.ok && r.proposal && r.proposal.id) notifyOutbox([p.id, r.proposal.id]);   // the cure: the stamp and the back-link were written with the rest (propose's create update)
    return r;
  }
  function withdrawProposal({ proposalId, why = null, by = null } = {}) {
    const id = String(proposalId || '');
    if (!id) return Promise.resolve({ ok: false, code: 'bad-request', error: 'a proposal id is required' });
    if (!by || by.kind !== 'agent' || !by.id) return Promise.resolve({ ok: false, code: 'not-yours', error: 'only the agent that proposed it can withdraw a proposal (the user rejects it)' });
    const cameAt = now(); return onProposal(id, () => withdrawNow(id, by, why, { cameAt }));
  }
  /**
   * REPLACE: `make()` proposes the new one (the route's own `propose` /
   * `compose` call, with its guards); the old one is withdrawn only if that
   * was accepted. `{ok, proposal, decision, replaced}` — the NEW proposal's
   * answer, plus the old one's withdrawn view; a refusal of either names it
   * and leaves the old one as it was. `make` is handed `{ cameAt }`, when this verb came in: the new draft is filed by it (row B-8e40).
   */
  function replaceProposal({ replaces, why = null, by = null, make } = {}) {
    const oldId = String(replaces || '');
    if (!oldId) return Promise.resolve({ ok: false, code: 'bad-request', error: 'replaces needs a proposal id' });
    if (typeof make !== 'function') return Promise.resolve({ ok: false, code: 'bad-request', error: 'nothing to replace it with' });
    if (!by || by.kind !== 'agent' || !by.id) return Promise.resolve({ ok: false, code: 'not-yours', error: 'only the agent that proposed it can replace a proposal' });
    const cameAt = now(); return onProposal(oldId, async () => {
      const p0 = store.outbox.snapshot().proposals[oldId], whose = whoseDraft(by, p0, cameAt), no = notShownOwn(whose, 'nothing was created');   // row B-8e40
      if (no) return { ...no, replaces: oldId };
      // verify r3: the SAME sentence `withdrawRefusal` gives a stranger for an existing draft — a different one told an outsider whether the id exists
      if (!p0) return { ok: false, code: 'not-found', error: 'no such proposal (not found, or not yours)', replaces: oldId };
      const mine = whose === 'own' ? heldBy(p0, by) : asNow(p0), v = P.withdrawVerdict(mine, by);
      if (!v.ok) return { ...withdrawRefusal(mine, by, v), replaces: oldId };
      const r = await make({ cameAt });
      if (!r || !r.ok || !r.proposal) return { ...(r || { ok: false, code: 'error', error: 'the new proposal was not created' }), replaces: oldId, replaced: null, note: `proposal ${oldId} was left as it was` };
      const newId = r.proposal.id;
      await store.outbox.update((ob) => { if (ob.proposals[newId]) ob.proposals[newId].replaces = oldId; });
      const w = await withdrawNow(oldId, by, why || `replaced by ${newId}`, { replacedBy: newId, notifyNow: false, shown: true });
      notifyOutbox([newId, oldId]);
      notify([...new Set([p0.convId, r.proposal.convId].filter(Boolean))]);
      const fresh = store.outbox.snapshot().proposals[newId];
      return { ...r, proposal: agentProposalView(by, fresh), replaces: oldId, replaced: w.ok ? w.proposal : null, ...(w.ok ? {} : { replaceError: w.error, replaceCode: w.code }) };
    });
  }

  // THE RECEIPT'S FATE (2026-09-27, the owner: "我在界面里完全看不到有消息在
  // queue"): a receipt the ladder STASHED rides the drafting agent's next
  // message; the ladder tells us when that stash drains (or hands an entry
  // back), and the card says "Handed to <agent> at …" instead of "Waiting".
  // Verify r2 (2026-09-27): THREE events, the latest wins — `drained` (read
  // with the next message: `receiptDrainedAt`, `receiptDrainedHow:'drained'` —
  // a real drain after a boot reconcile's guess records its time), `stashed`
  // (held again: both cleared), `evicted` (the cap dropped it UNREAD:
  // `receiptEvictedAt` + `receiptEvictedHeld`; the card says "not delivered —
  // the queue was full", never "waiting", never "handed").
  /** the id a proposal's receipt was handed to the ladder under, so where it may still wait: the drafter's then (`receiptTo`, row B-8e40, kept where it was not the one the draft was filed under) */
  const toldAt = (q) => String(q.receiptTo || q.draftedBy.id);
  async function noteReceiptStash(ev, cid, entries, extra = {}) {
    const ids = (entries || []).filter((e) => e && e.source === 'channel-receipt' && e.ref).map((e) => String(e.ref));
    if (!ids.length || engineCtx.stopped) return;
    const t = now();
    const changed = [];
    await store.outbox.update((ob) => {
      for (const id of ids) {
        const q = ob.proposals[id];
        if (!q || !q.draftedBy || (toldAt(q) !== String(cid) && drafterIdOf(q) !== String(cid))) continue;   // …or the id it has now (row B-8e40): the ladder's word may come before that id is written here
        // r4023 (D)(ii): A DOOR's OWN RECORD TAKES A LOST MARK AWAY — an entry that left by a door (drained, evicted) or came back (stashed) was never lost
        if (ev === 'drained') { q.receiptDrainedAt = t; q.receiptDrainedHow = 'drained'; q.receiptEvictedAt = null; q.receiptEvictedHeld = null; q.receiptEvictedHow = null; q.receiptLostAt = null; q.receiptLostHow = null; changed.push(id); }
        else if (ev === 'stashed' && (q.receiptDrainedAt || q.receiptEvictedAt || q.receiptLostAt)) { q.receiptDrainedAt = null; q.receiptDrainedHow = null; q.receiptEvictedAt = null; q.receiptEvictedHeld = null; q.receiptEvictedHow = null; q.receiptLostAt = null; q.receiptLostHow = null; changed.push(id); }
        else if (ev === 'evicted') { q.receiptEvictedAt = t; q.receiptEvictedHeld = Number(extra && extra.held) || null; q.receiptEvictedHow = extra && extra.by === 'person' ? 'put-away' : null; q.receiptDrainedAt = null; q.receiptDrainedHow = null; q.receiptLostAt = null; q.receiptLostHow = null; changed.push(id); }
      }
    });
    if (changed.length) notifyOutbox(changed);
    if (ev === 'drained') for (const id of changed) await retractReceiptWakeItem(id);   // lane paced-wake-retry (P4)
    if (ev === 'evicted' && changed.length && extra && extra.by === 'person') log.log?.(`[channels] receipt(s) for ${changed.join(', ').slice(0, 300)} put away by a person, read by no agent: the card says so`);
    else if (ev === 'evicted' && changed.length) log.warn(`[channels] receipt(s) for ${changed.join(', ').slice(0, 300)} fell off ${cid}'s stash cap UNREAD (${Number(extra && extra.held) || '?'} held) — the card says so; the receipt stays on the proposal`);
  }
  /**
   * A STASHED RECEIPT WHOSE ENTRY IS GONE WAS HANDED (2026-09-27 verify, the
   * owner's three receipts of that day): a receipt stashed BEFORE the stash
   * carried a `ref` (or drained while nobody listened) has no `drained`
   * event to flip its fate — its card said "Waiting for <agent>'s next
   * message" for good, though the agent read it with its next prompt. At
   * boot, every stashed-and-not-drained receipt is looked for in its
   * drafter's stash (by `ref`, or — a legacy entry — by the proposal id its
   * text names); one that is no longer there was drained by an earlier
   * message, at a time nobody recorded (`receiptDrainedHow: 'reconciled'`,
   * the card says "with an earlier message"). Read-only on the stash; the
   * ladder's `stashPeek` is optional (a ladder without it: nothing changes).
   */
  // round wozyl97qk (e): the reconcile decided nothing while the stash was held (its peek refused): it runs again at the stash's lift
  try { if (deliver && typeof deliver.onStashLift === 'function') deliver.onStashLift(() => { reconcileReceiptFates().catch((err) => log.warn(`[channels] the receipt-fate reconcile at the stash's lift failed: ${(err && err.message) || err}`)); }); } catch { }
  // r3988 (A): …and when a write of the list LANDS after none did (the lift's own, or its retry's): the one clearer of the mark asks the stash's word
  try { if (deliver && typeof deliver.onStashLanded === 'function') deliver.onStashLanded(() => reconcileReceiptFates().catch((err) => log.warn(`[channels] the receipt-fate reconcile at a landed write failed: ${(err && err.message) || err}`))); } catch { }   // r4037: the listener returns the reconcile's own promise — its end is a fact a caller may wait on
  async function reconcileReceiptFates() {
    if (!deliver || typeof deliver.stashPeek !== 'function' || engineCtx.stopped) return [];
    const ob = store.outbox.snapshot();
    const gone = [];
    // r3003 (a) + r3019 (the remover law): the stash's silence is «handed» ONLY for what it could have held. Torn bytes of msg-stash.json
    // were kept aside at `tornAt` (the stash remembers the instant across restarts): a receipt stashed before it is UNKNOWN — never
    // read as handed; it stays as it is until a person decides (the card keeps «waiting»)
    let tornAt = null; try { tornAt = typeof deliver.stashTornAt === 'function' ? deliver.stashTornAt() : null; } catch { tornAt = null; }
    const tornIds = [], onDisk = [], lostIds = [];
    for (const q of Object.values(ob.proposals || {})) {
      const d = q.receiptDelivery;
      if (!d || !d.stashed || q.receiptDrainedAt || q.receiptEvictedAt || q.receiptLostAt || !q.draftedBy || q.draftedBy.kind !== 'agent' || !q.draftedBy.id) continue;   // an eviction was recorded when it happened: never "handed"
      let held = null;
      try { held = deliver.stashPeek(toldAt(q), { filed: true }) || []; } catch { continue; }   // an unreadable stash decides nothing · `filed`: also where it waits under the id that conversation has since (row B-8893)
      const still = held.some((e) => e && (String(e.ref || '') === String(q.id) || (!e.ref && e.source === 'channel-receipt' && String(e.text || '').includes(`proposal ${q.id}:`))));
      if (!still && d.notOnDisk) { lostIds.push(q.id); continue; }   // r3988 (C) ONE END: the list READS (the peek answered) and the receipt taken in memory only is not in it — it was LOST (not on disk when VibeSpace stopped): said by name, never «handed», never «waiting» for good
      if (still) { if (d.notOnDisk && typeof deliver.stashOnDisk === 'function' && deliver.stashOnDisk(toldAt(q), q.id)) onDisk.push(q.id); continue; }   // r3988 (A) ONE CLEARER: the mark leaves only on the stash's own word that the entry is IN THE FILE (a write that landed holding it) — a lift whose write failed clears nothing   // r3663 (the round's should): a receipt the stash still holds WAITS, whatever a torn instant says (a torn copy beside the list never ends what the list still holds); r3919: the peek ANSWERED (the list reads) and holds it — on disk now: its mark leaves
      if (tornAt != null && !(Number(d.at) > tornAt)) { if (d.at != null && Number.isFinite(Number(d.at))) tornIds.push(q.id); continue; }   // stashed before torn bytes and gone: «torn», never «handed»; a legacy row with no instant: unknown, as before (never «torn», never «handed»)   // stashed before the torn bytes: never «handed» — round wozyl97qk (g): it ENDS «torn» (its entry was in the damaged list, kept aside)
      gone.push(q.id);
    }
    if (lostIds.length) {   // r3988 (C): its fate by name — not on disk when VibeSpace stopped; the agent did not get it
      const tl = now();
      const wrote = [];   // r4037: only what the update REALLY wrote (its own re-check of the doors' fields) is said — never an id a door took meanwhile
      await store.outbox.update((ob2) => { for (const id of lostIds) { const q = ob2.proposals[id]; if (q && !q.receiptDrainedAt && !q.receiptEvictedAt && !q.receiptLostAt) { q.receiptLostAt = tl; q.receiptLostHow = 'not-on-disk'; wrote.push(id); } } });
      if (wrote.length) {
        notifyOutbox(wrote);
        log.log(`[channels] ${wrote.length} receipt(s) taken while the list of waiting messages was unread are not in it now that it reads — LOST (not on disk when VibeSpace stopped), said on their cards: ${wrote.join(', ').slice(0, 400)}`);
      }
    }
    if (onDisk.length) {   // r3919 must 1 / r3988 (A): the stash's word — the entry is in the file: the card's «not on disk» leaves
      const cleared = [];   // r4037: the same — only the marks the update really took away are said
      await store.outbox.update((ob2) => { for (const id of onDisk) { const q = ob2.proposals[id]; if (q && q.receiptDelivery && q.receiptDelivery.notOnDisk) { delete q.receiptDelivery.notOnDisk; cleared.push(id); } } });
      if (cleared.length) { notifyOutbox(cleared); log.log(`[channels] ${cleared.length} stashed receipt(s) taken while the list of waiting messages was unread are on disk now (the list read) — their cards no longer say «not on disk»`); }
    }
    if (tornIds.length) {
      const t0 = now();
      await store.outbox.update((ob2) => { for (const id of tornIds) { const q = ob2.proposals[id]; if (q && !q.receiptDrainedAt && !q.receiptEvictedAt) { q.receiptEvictedAt = t0; q.receiptEvictedHow = 'torn'; } } });
      notifyOutbox(tornIds);
      log.log(`[channels] ${tornIds.length} stashed receipt(s) were in the list of waiting messages when its bytes were damaged (kept aside) — said «not delivered», kept on their cards: ${tornIds.join(', ').slice(0, 400)}`);
    }
    if (!gone.length) return [];
    const t = now();
    await store.outbox.update((ob2) => { for (const id of gone) { const q = ob2.proposals[id]; if (q && !q.receiptDrainedAt) { q.receiptDrainedAt = t; q.receiptDrainedHow = 'reconciled'; } } });
    notifyOutbox(gone);
    log.log(`[channels] ${gone.length} stashed receipt(s) no longer in their drafter's stash — read as handed with an earlier message: ${gone.join(', ').slice(0, 400)}`);
    return gone;
  }

  /**
   * THE SEND (§9.4). An attempt line goes to the audit log BEFORE the request,
   * an outcome line after — a crash between the two leaves exactly the record
   * `reconcile()` exists for, and the one that must never be read as "not
   * sent". A typed refusal is `failed`; a LOST result (the adapter threw
   * mid-flight — the registry marks it `detail.threw`) is `unknown`, which
   * this engine NEVER retries by itself.
   * `target` = the reply's target as its caller has just read it (propose's direct send, Approve: before their row moved); a
   * held send at its release reads it here, before the attempt is stamped.
   */
  async function sendNow(id, { pressed = null, deadline = null, target = null } = {}) {
    const p = store.outbox.snapshot().proposals[id];
    if (!p || p.state !== 'sending') return { ok: false, why: p ? `state ${p.state}` : 'no such proposal' };
    if (p.kind === 'reaction') return sendReactionNow(id, p);
    if (p.kind === 'recall') return sendRecallNow(id, p);   // lane channels-proposals-recall
    const rec = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    if (!target) target = rec ? await replyRecheck(p, rec, savedRoad(p.adapterId, p.convId)) : { why: null, facts: null };
    if (target.unread) return backToAwaiting(id, target.unread);
    // THE WIRE TEXT (§9.5): the approved text — plus the sender honesty line
    // ONLY when the channel's switch is on AND the drafter is an agent. The
    // proposal's own `text` stays what the user approved; the wire form and
    // the attempt instant are stamped BEFORE the request so a lost outcome
    // can be reconciled against exactly what went out (§9.4).
    const line = P.honestyLine({ draftedBy: p.draftedBy, enabled: honestyLineFor(rec) });
    const wire = P.withHonestyLine(p.text, line);
    const t0 = now();
    // lane lark-send-hold: a REAL attempt ends a held wait in the same write — a `sending` proposal still carrying `held`
    // at a restart therefore never left (sweepSending re-arms it); one without it may have (unknown)
    await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) { q.attemptAt = t0; q.wire = { text: wire, honestyLine: !!line, at: t0 }; if (q.held) delete q.held; } });
    await auditOutbox(store.outbox.snapshot().proposals[id], 'attempt', { idemKey: p.id, honestyLine: !!line });
    let r = null, threw = false;
    if (!rec) r = { ok: false, code: 'not-found', retryable: false, detail: { reason: 'adapter no longer exists' } };
    else {
      const e = adapterFor(rec);
      // A TWO-PHASE adapter hands back its durable handle BEFORE its send;
      // it is persisted the moment it exists, so a crash between the phases
      // leaves `reconcile()` something to ask about (§9.4).
      const onHandle = async (h) => { await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.sendHandle = h; }); };
      // r6 verify F1 (the belt at the send itself): a reply whose answered message is not a stored message of
      // this conversation any more is refused here too, before the adapter is called
      const targetWhy = target.why, anchor = target.facts;
      // B-6acc: a COMPOSED message starts a NEW conversation through the
      // adapter's declared `compose` (the same idempotency key, the same
      // handle / lost-answer rules as a reply)
      // design 005 §2.B: THE BYTES THAT LEAVE ARE THE BYTES THE PERSON SAW — each stored file re-read and re-hashed here;
      // the adapter is handed these buffers, a changed or missing file refuses the send by name (nothing sent)
      const stored = p.filesLeftOut ? [] : P.storedAttachments(p);   // lane lark-upload-preflight: the owner's "Send without the file"
      const fv = !targetWhy && stored.length ? await OF.verify(store.dir, p.id, stored) : null;
      const files = fv && fv.ok ? { attachments: fv.files } : {};
      if (targetWhy) r = { ok: false, code: 'not-found', retryable: false, detail: { reason: `the reply's target is not what was approved (${targetWhy}) — nothing was sent` } };
      else if (fv && !fv.ok) r = { ok: false, code: 'attachment-changed', retryable: false, detail: { reason: `${fv.why} — nothing was sent` } };
      else {
        sendLeft.add(id);   // only a request that is really handed to the adapter may have LEFT (r4's refund rule)
        const budgetMs = Plan.sendBudgetMs(deadline, now());   // lane channel-upload-retry r2 (F3): what the caller has left (an upload retry stays inside it)
        try { r = p.compose ? await e.adapter.compose({ to: p.compose.to, cc: p.compose.cc, subject: p.compose.subject, text: wire, idemKey: p.id, as: p.sendAs, onHandle, ...files, budgetMs }) : await e.adapter.send(p.convId, { text: wire, replyTo: p.replyTo, idemKey: p.id, as: p.sendAs, onHandle, placement: P.placementOf(p), ...(anchor ? { replyAnchor: anchor } : {}), ...files, byUser: P.userDecidedSend(p), pressed, budgetMs, ...(p.prepared ? { prepared: p.prepared } : {}), ...(p.replyEnvelope ? { envelope: p.replyEnvelope } : {}) }); }
        catch (err) {
          r = err && typeof err.toJSON === 'function' ? err.toJSON() : { ok: false, code: (err && err.code) || 'vendor-error', retryable: false, detail: { threw: true, message: (err && err.message) || String(err) } };
          if (err && err.message && !r.message) r.message = err.message;
          threw = !!(r.detail && r.detail.threw);
        }
      }
    }
    const t = now();
    // LOST = the adapter THREW mid-flight (the registry marks it) OR reported
    // a transport failure AFTER the request left (`detail.lost`): the vendor
    // may have processed it, so it is `unknown`, never `failed` (§9.4).
    const lost = threw || !!(r && !r.ok && r.detail && r.detail.lost);
    // lane slack-file-send-key r2: the share may have been INGESTED while this proposal was still sending (a record is fresh
    // once, and learnSentFiles skips a proposal that is not yet sent) — the conversation's STORED self-authored records since
    // the send began re-key a file-keyed result IN this transition (one write; a local read, never a vendor call)
    const shared = r && r.ok && Array.isArray(r.parts) && r.parts.some((x) => x && x.ok === true && x.part === 'attachment') ? sharedSince(p.adapterId, p.convId, t0) : null;
    // lane lark-send-hold (B-efa0): the adapter refused BEFORE any request because the vendor's own reset is still
    // running (`rate-limited` + `held`) — nothing left and nothing failed: the proposal stays `sending`, its wait SAID
    const heldUntil = lost ? null : heldUntilOf(r, t);
    if (heldUntil) return holdSend(id, rec, r, heldUntil, t);
    let to, patch;
    if (r && r.ok) {
      to = 'sent';
      patch = (q) => {
        q.result = { vendorMessageId: r.vendorMessageId || null, at: r.at || t, sentAs: r.sentAs || q.sendAs, lane: r.lane || null, honestyLine: !!line, observed: r.observed || null, handle: r.handle || q.sendHandle || null, ...(q.compose ? { threadId: r.threadId || null } : {}), ...(P.sendParts(r.parts) ? { parts: P.sendParts(r.parts) } : {}), ...(Number.isInteger(r.mentionsTaken) && r.mentionsTaken >= 0 ? { mentionsTaken: Math.min(r.mentionsTaken, 100) } : {}), ...(Number.isInteger(r.mentionsUnplaced) && r.mentionsUnplaced > 0 ? { mentionsUnplaced: Math.min(r.mentionsUnplaced, 100) } : {}) };   // B-82c2: the mentions the channel's answer took
        // lane channel-threads: the thread the reply LANDED in (the vendor's word, e.g. Lark's `thread_id`) — the receipt names it
        if (q.inThread && r.observed && r.observed.threadKey) q.threadKey = String(r.observed.threadKey);
        q.reason = null;
        // lane channel-send-files: a message sent in PARTS (Lark's text + one message per file, Slack's chain per file)
        // whose later part was refused is SENT — and its reason says, by name, what did not land
        // lane lark-upload-preflight: the files the owner approved WITHOUT ("Send without the file") are parts that did not land
        if (q.filesLeftOut) q.result.parts = P.sendParts([...(q.result.parts || [{ part: 'text', ok: true, vendorMessageId: q.result.vendorMessageId }]), ...P.storedAttachments(q).map((a) => ({ part: 'attachment', name: a.name, ok: false, code: 'left-out', why: 'approved without the file — this account\'s sign-in cannot send files' }))]);
        const miss = (q.result.parts || []).filter((x) => !x.ok);
        if (miss.length) q.reason = `partly sent — ${P.partsWords(q.result.parts)}`;
        // the NEW conversation's id (the thread the vendor answered with) —
        // the card's link, the receipt; the index row arrives with the next pass
        if (q.compose && r.threadId && !q.convId) q.convId = String(r.threadId);
        const k = shared && shared.size ? P.rekeyByFiles(q.result, shared) : null;
        if (k) q.result = k;
      };
    } else if (lost) {
      to = 'unknown';
      // E2: «press Check outcome» only where the channel can look an outcome up (an adapter with no idempotency key cannot)
      const canLook = (() => { try { return !!(rec && P.canReconcile(registry.capsOf(rec.kind)).ok); } catch { return false; } })();
      patch = (q) => { q.reason = `outcome unknown: ${threw ? 'the adapter threw mid-send' : 'the request left and the answer was lost'} (${(r.detail && r.detail.message) || r.message || r.code}); NOT retried automatically — check the conversation on the platform${canLook ? ', or press Check outcome' : ''}`; q.failure = { code: r.code || 'vendor-error', detail: r.detail || null, at: t }; };
    } else {
      to = 'failed';
      const why = (r && r.detail && (r.detail.reason || r.detail.message)) || (r && r.message) || (r && r.code) || 'refused';
      patch = (q) => { q.reason = `${(r && r.code) || 'failed'}: ${why}`; q.failure = { code: (r && r.code) || 'failed', retryable: !!(r && r.retryable), detail: r && r.detail ? r.detail : null, at: t }; };
    }
    await transition(id, to, 'adapter', patch);
    const p1 = store.outbox.snapshot().proposals[id];
    await auditOutbox(p1, 'outcome', { code: r && r.ok ? null : (r && r.code) || null, vendorMessageId: (p1.result && p1.result.vendorMessageId) || null, lost: to === 'unknown' });
    // lane channel-threads: a group that refused a reply INTO a thread narrows `threads.replyInto` on the
    // conversation's cached verdict at once (the composer flips to the read-only line on the next broadcast — attack 19)
    if (to === 'failed' && p1.inThread && r && r.detail && r.detail.why === 'topic-forbidden') {
      try { await store.index.update(() => { const en = store.index.entry(p1.adapterId, p1.convId, { create: false }); if (en && en.convCaps) en.convCaps = { ...en.convCaps, threads: { ...(en.convCaps.threads || {}), replyInto: false, why: 'topic-forbidden' } }; }); } catch (err) { log.warn(`[channels] ${p1.key}: could not narrow the thread reply: ${(err && err.message) || err}`); }
    }
    // a reply sent INTO a thread whose replies are not in the listing: ONE walk of that thread (its floor applies) so the
    // reply shows up in the pane the way the vendor holds it; a listing that carries replies brings it with the next page.
    if (to === 'sent' && p1.inThread && p1.threadKey && rec && threadsRow(registry.capsOf(rec.kind)).listing === 'separate') track(walkReplied(p1));
    // lane reaction-hover: a QUOTED reply (the window's Quote) is a reply the listing carries too — the same one kick, so
    // it shows under what it quotes as promptly as a thread reply does (a plain message still waits for its pass)
    else if (to === 'sent' && (p1.inThread || P.placementOf(p1) === 'quote') && rec) { const e2 = live.get(rec.id); if (e2) kick(rec, e2, p1.convId); }
    if (to === 'sent' && rec && r.observed) { try { await noteIdentityObserved(rec, p1.result.sentAs, r.observed, p1.result.vendorMessageId); } catch (err) { log.warn(`[channels] identity observation not recorded: ${(err && err.message) || err}`); } }
    if (to === 'sent' && shared && shared.size && p1.result && Array.isArray(p1.result.fileIds)) sayFilesLearned(rec ? rec.kind : p1.adapterId, id, p1.result);
    if (to === 'sent') await noteSentBy(p1);
    if (to === 'sent') await speakPartial(p1);
    if (to === 'unknown') await speakUnknown(p1);
    else await receipt(id, { pressed });
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    log.log(`[channels] outbox ${id} → ${p1.adapterId}/${p1.convId || (p1.compose ? `(new: ${(p1.compose.to || []).join(', ')})` : '')}: ${to}${p1.reason ? ` — ${p1.reason}` : ''}`);
    sendLeft.delete(id);
    return { ok: to === 'sent', state: to };
  }
  /** THE WALK AFTER A REPLY INTO A THREAD (B-54e3). It starts from the newest reply held, so with the places not known it would read the newest page
   *  alone and leave what lies between for good: it waits for them. Where they do not stand yet the thread is OWED its walk before that wait, as a
   *  widened place is — late, not to be read, or the hub stopped in that wait: the timer makes it; a whole walk pays it. A conversation the owner paused
   *  is walked once the pause ends, and one that is off the list is owed nothing (`markPlaces`). A hub that stops while the index of places that DO stand
   *  is laid again loses that one walk; so does a refusal of it, by the vendor or by the disk, as before. */
  async function walkReplied(p) {
    const owe = () => markPlaces(p.adapterId, p.convId, [p]), { ix } = await places.placesFor(p.adapterId, p.convId, { by: 'walk', standing: true });
    if (!ix) await owe();
    const w = await threadRefresh(p.adapterId, p.convId, p.threadKey, { vendorNamed: true });
    if (ix && w && w.code === 'places-unread') await owe();   // gone from memory between the two
  }
  /** AN APPROVED ACT WHOSE MESSAGE COULD NOT BE READ (B-54e3, 主开发 r16209 D — a held send at its release, a reaction, a taking back): nothing
   *  is handed to the adapter, never with a missing anchor, and nothing failed — the card waits for the person again and says why. What the
   *  approval had decided goes with it («send without the file» too): the next press decides anew. */
  async function backToAwaiting(id, why) {
    const said = savedUnread(why, 'nothing was sent');
    await transition(id, 'awaiting-approval', 'unread', (q, t) => { delete q.held; delete q.filesLeftOut; q.approvedBy = null; q.reason = `the saved messages of this conversation could not be read just now (${why}) — nothing was sent; it waits for approval again`; q.failure = { code: said.code, why, at: t }; });
    const p = store.outbox.snapshot().proposals[id];
    await auditOutbox(p, 'back-to-awaiting', { code: said.code, why });
    await pointerSync(p.key);
    notifyOutbox([id]); notify([p.convId]);
    log.log(`[channels] outbox ${id} → ${p.adapterId}/${p.convId}: not sent, it waits for approval again — the saved messages could not be read (${why})`);
    return { ok: false, state: p.state };
  }
  // ── lane lark-send-hold (B-efa0): A HELD SEND WAITS THE VENDOR'S RESET, NEVER FAILS ──────────────────────────────
  // An adapter whose vendor answered a send 429 holds the ACCOUNT's later sends (Lark: src/channels/lark.js `sendHold`)
  // and refuses each one before any request with `rate-limited` + `held: true` + `heldUntil`. Here that refusal is no
  // outcome: the proposal stays `sending` with `held = {until, at, vendor}` (the card says "Lark asked to slow down —
  // sends after HH:MM:SS", the agent reads `reason`), and ONE timer per account sends the held ones, oldest first, at
  // the reset (each through `sendNow` again — the adapter judges anew; a fresh 429 holds the rest anew). The stamp is
  // persisted, so a restart re-arms the wait (sweepSending) instead of calling a send that never left "unknown".
  const HELD_SLACK_MS = 250;   // the timer fires this long after the reset (a timer a hair early would be held again)
  const heldTimers = new Map();      // adapterId → { timer, at } — the account's ONE release timer (its earliest reset)
  const heldReleasing = new Map();   // adapterId → the release running now (a second ask joins it — never two sends of one id)
  /** The instant a HELD refusal names (bounded by the vendor hold's ceiling), or null for any other answer. */
  function heldUntilOf(r, t) {
    if (!r || r.ok || r.code !== 'rate-limited' || !r.detail || r.detail.held !== true) return null;
    const named = Number(r.detail.heldUntil) || (t + Math.max(1, Number(r.detail.retryAfterSec) || 0) * 1000);
    return Math.min(Math.max(named, t + 1000), t + HOLD_MAX_SEC * 1000);
  }
  async function holdSend(id, rec, r, until, t) {
    const vendor = (typeof r.detail.vendor === 'string' && r.detail.vendor.trim() ? r.detail.vendor.trim().slice(0, 40) : null) || (rec ? rec.kind : null) || 'the platform';
    await store.outbox.update((ob) => {
      const q = ob.proposals[id];
      if (!q || q.state !== 'sending') return;
      q.held = { until, at: t, vendor };
      q.reason = `held: ${vendor} asked to slow down (rate-limited) — nothing was sent yet; it goes out by itself after ${new Date(until).toISOString()}`;
    });
    const p1 = store.outbox.snapshot().proposals[id];
    auditOutbox(p1, 'held', { until, vendor }, { waited: false });
    armHeld(p1.adapterId, until);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    log.log(`[channels] outbox ${id} → ${p1.adapterId}/${p1.convId || ''}: held — ${vendor} asked to slow down; it goes out after ${new Date(until).toISOString()}`);
    sendLeft.delete(id);
    return { ok: false, state: 'sending', held: true, until };
  }
  /** Arm (or keep) the account's ONE release timer at its earliest held reset. */
  function armHeld(adapterId, until) {
    const k = String(adapterId);
    const cur = heldTimers.get(k);
    if (cur && cur.at <= until) return;
    if (cur) clearTimeout(cur.timer);
    const timer = setTimeout(() => { heldTimers.delete(k); track(releaseHeld(k)); }, Math.max(0, until - now()) + HELD_SLACK_MS);
    if (timer.unref) timer.unref();
    heldTimers.set(k, { timer, at: until });
  }
  /** The account's held sends whose reset has passed go out, oldest first, ONE at a time; a reset still running re-arms
   *  the timer. Answers how many were handed to the send. */
  function releaseHeld(adapterId) {
    const k = String(adapterId);
    if (heldReleasing.has(k)) return heldReleasing.get(k);
    const cur = heldTimers.get(k);
    if (cur) { clearTimeout(cur.timer); heldTimers.delete(k); }
    const run = (async () => {
      const held = proposalsFor().filter((p) => p.adapterId === k && p.state === 'sending' && p.held)
        .sort((a, b) => (Number(a.held.at) - Number(b.held.at)) || String(a.id).localeCompare(String(b.id)));
      let n = 0;
      for (const p of held) {
        const q = store.outbox.snapshot().proposals[p.id];
        if (!q || q.state !== 'sending' || !q.held) continue;
        if (Number(q.held.until) > now()) { armHeld(k, Number(q.held.until)); continue; }
        await onProposal(p.id, () => sendNow(p.id));
        n++;
      }
      return n;
    })();
    heldReleasing.set(k, run);
    run.then(() => { heldReleasing.delete(k); rearmHeld(k, 1000); }, () => { heldReleasing.delete(k); rearmHeld(k, 60e3); });
    return run;
  }
  /** A send held AGAIN while a release ran: its own timer may have fallen inside that run (it joined the run and did nothing). Whatever the
   *  account still holds has a timer when a release ends — after one that threw, a minute later. */
  function rearmHeld(k, restMs) {
    if (engineCtx.stopped || heldTimers.has(k)) return;
    const next = Math.min(...proposalsFor().filter((p) => p.adapterId === k && p.state === 'sending' && p.held).map((p) => Number(p.held.until) || 0));
    if (Number.isFinite(next)) armHeld(k, Math.max(next, now() + restMs));
  }
  /** The engine stops: no release timer outlives it (the stamps stay — the next boot re-arms them). */
  function stopHeld() { for (const w of heldTimers.values()) clearTimeout(w.timer); heldTimers.clear(); }

  /**
   * AN APPROVED (or direct) REACTION PROPOSAL GOES OUT (spec §5.3 / §3.4): the SAME act the window's click is —
   * `react` / `unreact` as the user, `by:'agent'` (the side record's `src:'agent'`), ONE vendor call, never retried.
   * The attempt / outcome audit lines as a send's; a refusal is `failed` with its code; a LOST answer (the request
   * left, the answer did not come back) is `unknown` — reconciled by ONE list call, never a second POST (attack 6).
   */
  async function sendReactionNow(id, p) {
    const x = p.reaction || {};
    const t0 = now();
    await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.attemptAt = t0; });
    await auditOutbox(store.outbox.snapshot().proposals[id], 'attempt', { idemKey: p.id, reaction: { op: x.op, key: x.key, msg: x.msg } });
    let r;
    try { r = x.op === 'remove' ? await unreact(p.adapterId, p.convId, x.msg, x.key, { by: 'agent' }) : await react(p.adapterId, p.convId, x.msg, x.key, { by: 'agent' }); }
    catch (err) { r = { ok: false, code: 'vendor-error', error: String((err && err.message) || err), lost: true }; }
    if (r && r.code === 'saved-messages-unread') return backToAwaiting(id, r.why);
    const t = now();
    let to, patch;
    if (r && r.ok) {
      to = 'sent';
      patch = (q) => { q.result = { vendorMessageId: null, at: t, sentAs: 'user', lane: null, honestyLine: false, observed: null, handle: null, reaction: { op: x.op, key: x.key, msg: x.msg } }; q.reason = null; };
    } else if (r && r.lost) {
      to = 'unknown';
      patch = (q) => { q.reason = `outcome unknown: the reaction request left and the answer was lost (${r.error || r.code}); NOT retried automatically — press Check outcome (one reaction list read)`; q.failure = { code: r.code || 'vendor-error', detail: { lost: true, message: r.error || null }, at: t }; };
    } else {
      to = 'failed';
      patch = (q) => { q.reason = `${(r && r.code) || 'failed'}: ${(r && r.error) || 'refused'}`; q.failure = { code: (r && r.code) || 'failed', retryable: false, detail: { reason: (r && r.error) || null, why: (r && r.why) || null }, at: t }; };
    }
    await transition(id, to, 'adapter', patch);
    const p1 = store.outbox.snapshot().proposals[id];
    await auditOutbox(p1, 'outcome', { code: r && r.ok ? null : (r && r.code) || null, lost: to === 'unknown', reaction: true });
    if (to === 'unknown') await speakUnknown(p1);
    else await receipt(id);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    log.log(`[channels] outbox ${id} → ${p1.adapterId}/${p1.convId}: reaction ${x.op} ${x.key} on ${x.msg}: ${to}${p1.reason ? ` — ${p1.reason}` : ''}`);
    return { ok: to === 'sent', state: to };
  }
  /**
   * lane channels-proposals-recall: THE RECALL an approval sends — ONE call through the engine's door (`recallMessage`:
   * the row, the offer, `P.recallVerdict` again, the budget, the vendor, then the record marked recalled); an attempt
   * line BEFORE, an outcome line after. A lost answer is `unknown` (Check outcome = ONE read of the message by its id) —
   * never retried; a refusal (the window passed while the card waited) is `failed` with its code, and no vendor call.
   */
  async function sendRecallNow(id, p) {
    const x = p.recall || {};
    const t0 = now();
    await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.attemptAt = t0; });
    await auditOutbox(store.outbox.snapshot().proposals[id], 'attempt', { idemKey: p.id, recall: { msg: x.msg } });
    let r;
    try { r = await recallMessage(p.adapterId, p.convId, x.msg, { by: p.draftedBy && p.draftedBy.kind === 'agent' ? 'agent' : 'user' }); }
    catch (err) { r = { ok: false, code: 'vendor-error', error: String((err && err.message) || err), lost: true }; }
    if (r && r.code === 'saved-messages-unread') return backToAwaiting(id, r.why);
    const t = now();
    let to, patch;
    if (r && r.ok) {
      to = 'sent';
      patch = (q) => { q.result = { vendorMessageId: null, at: t, sentAs: 'user', lane: null, honestyLine: false, observed: null, handle: null, recall: { msg: x.msg } }; q.reason = null; };
    } else if (r && r.lost) {
      to = 'unknown';
      patch = (q) => { q.reason = `outcome unknown: the recall request left and the answer was lost (${r.error || r.code}); NOT retried automatically — press Check outcome (one read of the message by its id)`; q.failure = { code: r.code || 'vendor-error', detail: { lost: true, message: r.error || null }, at: t }; };
    } else {
      to = 'failed';
      patch = (q) => { q.reason = `${(r && r.code) || 'failed'}: ${(r && r.error) || 'refused'}`; q.failure = { code: (r && r.code) || 'failed', retryable: false, detail: { reason: (r && r.error) || null, why: (r && r.why) || null }, at: t }; };
    }
    await transition(id, to, 'adapter', patch);
    const p1 = store.outbox.snapshot().proposals[id];
    await auditOutbox(p1, 'outcome', { code: r && r.ok ? null : (r && r.code) || null, lost: to === 'unknown', recall: true });
    if (to === 'unknown') await speakUnknown(p1);
    else await receipt(id);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    log.log(`[channels] outbox ${id} → ${p1.adapterId}/${p1.convId}: recall of ${x.msg}: ${to}${p1.reason ? ` — ${p1.reason}` : ''}`);
    return { ok: to === 'sent', state: to };
  }
  /** WHAT AN AGENT SENT FROM HERE (spec §5.4): the conversation's bounded per-drafter set of vendor ids — the
   *  `reply-to-mine` / `in-thread-with-me` rules and the reaction digest read it. A failed write costs one rule
   *  hit, is SAID, and never the send. */
  const SENT_BY_MAX = 200;
  async function noteSentBy(p) {
    const d = p && p.draftedBy;
    const ids = P.sentIdsOf(p && p.result);   // lane channel-reply-real: every landed part's id (a quote of a file part)
    if (!d || d.kind !== 'agent' || !d.id || !ids.length || !p.convId || p.kind === 'reaction') return;
    const pk = `agent:${d.id}`;
    try {
      await store.index.update(() => {
        const en = store.index.entry(p.adapterId, p.convId, { create: false });
        if (!en) return;
        const sb = en.sentBy && typeof en.sentBy === 'object' ? { ...en.sentBy } : {};
        const list = (Array.isArray(sb[pk]) ? sb[pk] : []).filter((x) => !ids.includes(x));
        list.push(...ids);
        sb[pk] = list.slice(-SENT_BY_MAX);
        const keys = Object.keys(sb);
        if (keys.length > 64) for (const k of keys.slice(0, keys.length - 64)) delete sb[k];
        en.sentBy = sb;
      }, { durable: true });
    } catch (err) { log.warn(`[channels] ${p.adapterId}/${p.convId}: what ${d.id} sent could not be recorded (the reply-to-mine rule will miss it): ${(err && err.message) || err}`); }
  }
  /** lane slack-file-send-key (B-2840): A FILE SEND LEARNS ITS MESSAGE AT INGEST — an adapter that keys a file send by the
   *  FILE id (Slack: completeUploadExternal answers no message) has the proposal re-keyed by the self-authored share the
   *  moment that record is ingested: ONE outbox write (state unchanged; a replay moves nothing), the `sentBy` ledger gains
   *  the message id, ONE journal line per proposal. No vendor call. */
  async function learnSentFiles(rec, convId, records) {
    const byFile = P.sharedFilesOf(records);
    if (!byFile.size) return [];
    const since = now() - F.SENT_WINDOW_MS;
    const mine = (q) => !!(q && q.state === 'sent' && q.adapterId === rec.id && q.convId === convId && q.kind !== 'reaction' && q.result && Number(q.result.at || q.at) >= since);
    if (!Object.values(store.outbox.snapshot().proposals || {}).some((q) => mine(q) && P.rekeyByFiles(q.result, byFile))) return [];
    const moved = [];
    await store.outbox.update((ob) => { for (const [id, q] of Object.entries(ob.proposals)) { const r1 = mine(q) ? P.rekeyByFiles(q.result, byFile) : null; if (r1) { q.result = r1; moved.push(id); } } });
    for (const id of moved) {
      const p1 = store.outbox.snapshot().proposals[id];
      await noteSentBy(p1);
      sayFilesLearned(rec.kind, id, p1.result);
    }
    if (moved.length) notifyOutbox(moved);
    return moved;
  }
  /** ONE journal line per re-keyed proposal: `<kind>: sent file <fid> = message <ts> (outbox <id>)`. */
  function sayFilesLearned(kind, id, result) {
    const pairs = [result, ...(result.parts || [])].filter((x) => x && x.fileId).map((x) => `file ${x.fileId} = message ${x.vendorMessageId}`);
    log.log(`[channels] ${kind}: sent ${pairs.length ? pairs.join(', ') : `file ${(result.fileIds || []).join(', ')} = message ${result.vendorMessageId}`} (outbox ${id})`);
  }
  /** lane slack-file-send-key r2: the files this account's OWN stored records shared in the conversation since `sinceAt` (a
   *  minute of clock skew allowed) — the newest LOOK_BACK_MAX records of the local log, never a vendor call; only the log of
   *  a conversation with an index row (the record-clear census gate); an unreadable log is an empty one. */
  const LOOK_BACK_MAX = 200;
  function sharedSince(adapterId, convId, sinceAt) {
    if (!store.index.peek(`${adapterId}/${convId}`)) return new Map();
    let recs = [];
    try { recs = store.readTail(adapterId, convId, { limit: LOOK_BACK_MAX }); } catch { recs = []; }
    return P.sharedFilesOf(recs.filter((x) => x && Number(x.at) >= Number(sinceAt) - 60e3));
  }
  /** lane lark-upload-preflight (userW inc-muxsy69b-mjg1): A PARTIAL SEND REACHES THE OWNER — beside the agent's receipt,
   *  ONE For-you item per proposal (its action keyed by the proposal) naming what did NOT land and why, with the step that
   *  fixes it; its click opens the conversation. A file the owner left out himself ("Send without the file") is no news. */
  async function speakPartial(p) {
    const miss = ((p && p.result && p.result.parts) || []).filter((x) => !x.ok && x.code !== 'left-out');
    if (!miss.length || !userTodos || typeof userTodos.add !== 'function') return;
    try {
      const recU = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
      const adapterLabel = recU ? (recU.label || recU.id) : p.adapterId;
      const title = String(conversationName(p.adapterId, p.convId) || p.title || p.convId || '').slice(0, 120);
      const files = miss.map((x) => (x.part === 'text' ? 'the text' : String(x.name || 'a file').slice(0, 80))).join(', ');
      const scopes = [...new Set(miss.flatMap((x) => (Array.isArray(x.requiredScopes) ? x.requiredScopes : [])))].slice(0, 8);
      const why = miss.map((x) => String(x.code || 'refused')).join(', ') + (scopes.length ? ` — the sign-in lacks ${scopes.join(' or ')}` : '');
      const fix = scopes.length || miss.some((x) => x.code === 'forbidden') ? `Re-authorize ${adapterLabel} (Channels → the account → Re-authorize) so it can send files, then send the file again.` : 'Send the file again, or tell the recipient it is missing.';
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels',
        text: `Sent to ${title} WITHOUT the file ${files}: ${why}`,
        ...(p.convId ? { action: { type: 'open-channel', adapterId: p.adapterId, convId: p.convId, key: `outbox:${p.id}` } } : {}),   // keyed by the PROPOSAL (never merged with the conversation's approval pointer)
        detail: `A send in ${adapterLabel} · ${title} landed only in part: ${p.reason || ''}\n\n${fix}`,
        urgency: 'high', by: 'agent', sessionName: 'Channels',
        i18n: {
          text: { key: i18nKey('Sent to {title} WITHOUT the file {files}: {why}'), params: { title, files, why } },
          detail: [
            { key: i18nKey('A send in {adapter} · {title} landed only in part — the recipient did not get {files}.'), params: { adapter: adapterLabel, title, files } },
            scopes.length || miss.some((x) => x.code === 'forbidden') ? { key: i18nKey('Re-authorize {adapter} (Channels → the account → Re-authorize) so it can send files, then send the file again.'), params: { adapter: adapterLabel } } : { key: i18nKey('Send the file again, or tell the recipient it is missing.') },
          ],
          source: INBOX_SOURCE,
        },
      });
      if (item && item.id) await store.outbox.update((ob) => { if (ob.proposals[p.id]) ob.proposals[p.id].partialTodoId = item.id; });
    } catch (e) { log.warn(`[channels] outbox ${p.id}: could not file the partly-sent item: ${(e && e.message) || e}`); }
  }
  /** A DECIDER'S WAKE THE PACE HELD FELL (lane paced-wake-retry, D6): on the receipt road the owner IS the sender. The card's
   *  fate changes, an audit row, ONE For-you item keyed by the proposal; a spend refusal's item is the guard's own. The
   *  receipt itself still waits in the stash for the agent's next message. */
  async function noteReceiptWakeFell(id, cid, extra = {}) {
    if (!id || engineCtx.stopped) return;
    // a frame that may have landed is said as that (acceptance r2, P4): never «not woken», never an invitation to a second wake by hand
    const why = owedOutcome(extra);
    const live = LIVE_FALLS.includes(why);   // running, and no lane reaches it: its own words, never «not running» (acceptance r6, P23)
    let moved = false;
    await store.outbox.update((ob) => {
      const q = ob.proposals[id];
      if (!q || !q.receiptDelivery || q.receiptDrainedAt) return;
      const { paced, ...rest } = q.receiptDelivery;
      q.receiptDelivery = { ...rest, wakeFell: { at: now(), why } };
      moved = true;
    });
    if (!moved) return;
    const p = store.outbox.snapshot().proposals[id];
    auditOutbox(p, 'receipt-wake-fell', { why, reason: String(extra.reason || '').slice(0, 200) }, { waited: false });
    try { notify([p.convId]); } catch { }
    if (why === 'spend-cap' || !userTodos || typeof userTodos.add !== 'function') return;
    try {
      const title = String(conversationName(p.adapterId, p.convId) || p.title || p.convId || '').slice(0, 120);
      const agent = String((p.draftedBy && p.draftedBy.name) || 'The agent').slice(0, 120);
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels',
        text: live ? `${agent} was not woken about ${title}: ${fallWhy(why)}` : why === 'may-have-landed' ? `${agent} may have been woken about ${title}: the wake was on its way and no answer came back` : why === 'paced-out' ? `${agent} was not woken about ${title}: it could not land within its hour` : why === 'not-running' ? `${agent} was not woken about ${title}: its conversation is not running` : `${agent} was not woken about ${title}: it did not reach the agent`,
        ...(p.convId ? { action: { type: 'open-channel', adapterId: p.adapterId, convId: p.convId, key: `outbox:${p.id}` } } : {}),
        detail: why === 'may-have-landed' ? 'The wake may already have reached the agent, so waking it again may start a second turn. The receipt also waits for its next message, and this item closes when it reads it.' : 'You asked to wake the agent now and the wake pace held it; the wake could not be sent later. The receipt waits for its next message, and this item closes when it reads it.',
        urgency: 'normal', by: 'agent', sessionName: 'Channels',
        i18n: {
          text: live ? { key: i18nKey('{agent} was not woken about {title}: {why}'), params: { agent, title, why: { key: fallWhy(why) } } } : { key: why === 'may-have-landed' ? i18nKey('{agent} may have been woken about {title}: the wake was on its way and no answer came back') : why === 'paced-out' ? i18nKey('{agent} was not woken about {title}: it could not land within its hour') : why === 'not-running' ? i18nKey('{agent} was not woken about {title}: its conversation is not running') : i18nKey('{agent} was not woken about {title}: it did not reach the agent'), params: { agent, title } },
          detail: [{ key: why === 'may-have-landed' ? i18nKey('The wake may already have reached the agent, so waking it again may start a second turn. The receipt also waits for its next message, and this item closes when it reads it.') : i18nKey('You asked to wake the agent now and the wake pace held it; the wake could not be sent later. The receipt waits for its next message, and this item closes when it reads it.'), params: {} }],
          source: INBOX_SOURCE,
        },
      });
      if (item && item.id) await store.outbox.update((ob) => { if (ob.proposals[id]) ob.proposals[id].receiptWakeTodoId = item.id; });
    } catch (e) { log.warn(`[channels] outbox ${id}: could not file the fallen wake's item: ${(e && e.message) || e}`); }
  }
  /** The fallen wake's item is retracted by THIS producer, only its own still-open id, the moment the agent read the receipt (P4). */
  async function retractReceiptWakeItem(id) {
    const p = store.outbox.snapshot().proposals[id];
    if (!p || !p.receiptWakeTodoId) return;
    const todoId = p.receiptWakeTodoId;
    await store.outbox.update((ob) => { if (ob.proposals[id]) ob.proposals[id].receiptWakeTodoId = null; });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try { const it = userTodos.get(todoId); if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(todoId, 'done', RESOLVED_BY); }
    catch (e) { log.warn(`[channels] outbox ${id}: could not close the fallen wake's item: ${(e && e.message) || e}`); }
  }
  /** An unknown outcome owes the USER a look (§9.4), not the agent a verdict.
   *  r2268 (主开发, THE LAW: an item about a message's outcome never outlives the outcome): the item is keyed by a name
   *  derived from the proposal's own id (UNKNOWN_ITEM_PREFIX + id), so whoever settles the outcome retracts it by that name
   *  whether or not its id was recorded; it is filed INSIDE the outbox write that records its id, and only while the
   *  proposal is still `unknown` — a settle that came first files nothing, a settle after it finds the item. */
  async function speakUnknown(p) {
    if (!userTodos || typeof userTodos.add !== 'function') return;
    try {
      const recU = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
      const adapterLabel = recU ? (recU.label || recU.id) : p.adapterId;
      const title = String(conversationName(p.adapterId, p.convId) || p.title || p.convId || '').slice(0, 120);   // B-c127: the ladder (a compose: its subject)
      await store.outbox.update((ob) => {
        const q = ob.proposals[p.id];
        if (!q || q.state !== 'unknown') return;   // r2268: the outcome was settled first — no item about it
        const item = userTodos.add(INBOX_KEY, {
          origin: 'channels', // B-328d
          itemKey: UNKNOWN_ITEM_PREFIX + p.id,   // r2268: the item's name, derived from the proposal's id
          text: `Outbox: a send to ${title} has an UNKNOWN outcome`,
          ...(p.convId ? { action: { type: 'open-channel', adapterId: p.adapterId, convId: p.convId, key: `${p.adapterId}/${p.convId}` } } : {}),   // B-c127: a click opens the conversation
          detail: `A send in ${adapterLabel} · ${title}: the adapter did not answer whether the message landed. It is NOT retried automatically — a duplicate in somebody else's room is worse than asking. Check the conversation on the platform; the Outbox window shows the proposal.\n\n${p.reason || ''}`,
          urgency: 'high', by: 'agent', sessionName: 'Channels',
          i18n: {
            text: { key: i18nKey('Outbox: a send to {title} has an UNKNOWN outcome'), params: { title } },
            detail: [
              { key: i18nKey('A send in {adapter} · {title}: the adapter did not answer whether the message landed. It is NOT retried automatically — a duplicate in somebody else\'s room is worse than asking.'), params: { adapter: adapterLabel, title } },
              { key: i18nKey('Check the conversation on the platform; the Outbox window shows the proposal.') },
            ],
            source: INBOX_SOURCE,
          },
        });
        if (item && item.id) q.unknownTodoId = item.id;
      });
    } catch (e) { log.warn(`[channels] outbox ${p.id}: could not file the unknown-outcome item: ${(e && e.message) || e}`); }
  }

  /** The unknown-outcome item is retracted by THIS producer the moment the outcome is settled: found by the name derived
   *  from the proposal's id (r2268 — never only by a recorded id, which a settle can outrun), and by the id an older
   *  filing recorded; then the heal runs once, off the call (an item an earlier instance left behind). */
  async function retractUnknownItem(p) {
    if (!p) return;
    const todoId = p.unknownTodoId || null;
    // r2412 (2): the recorded id is forgotten only AFTER its close landed. While the For-you list is held unread no close
    // can land: the id stays, and the heal (which waits for the read) finds an older instance's unnamed item by it
    const held = !!userTodos && typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread();
    let closed = !held;
    if (!held && userTodos && typeof userTodos.get === 'function') {
      try {
        const key = UNKNOWN_ITEM_PREFIX + p.id;
        const ids = typeof userTodos.idsWhere === 'function'
          ? userTodos.idsWhere((i) => i.sessionKey === INBOX_KEY && i.status === 'open' && (i.itemKey === key || (!!todoId && i.id === todoId)))
          : (todoId ? [todoId] : []);
        for (const id of ids) { const it = userTodos.get(id); if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(id, 'done', RESOLVED_BY); }
      } catch (e) { closed = false; log.warn(`[channels] outbox ${p.id}: could not retract the unknown-outcome item: ${(e && e.message) || e}`); }
    }
    if (todoId && closed) await store.outbox.update((ob) => { if (ob.proposals[p.id]) ob.proposals[p.id].unknownTodoId = null; });
    healUnknownSoon();
  }
  /** THE HEAL (r2268): an OPEN «unknown outcome» item whose proposal is already settled (any state but `unknown`) is
   *  retracted — an item an instance from before the law kept (the settle outran the write of its id: the settled proposal
   *  still names it), or a keyed one whose settle it missed. Bounded (HEAL_BOUND a pass), run at the boot sweep and after
   *  each settle (deferred: never on the settle's own path), said once a pass in the journal with its count, no names. An
   *  item whose proposal is gone from the outbox is left (nothing says its outcome). */
  let healQueued = false;
  function healUnknownSoon() {
    if (healQueued) return;
    healQueued = true;
    const t = setImmediate(() => { healQueued = false; healUnknownItems().catch((err) => log.warn(`[channels] outbox: the unknown-outcome heal failed: ${(err && err.message) || err}`)); });
    if (t && typeof t.unref === 'function') t.unref();
  }
  async function healUnknownItems() {
    if (!userTodos || typeof userTodos.idsWhere !== 'function' || typeof userTodos.setStatusMany !== 'function') return 0;
    if (waitRead('~unknown-heal', () => healUnknownItems())) return 0;   // the For-you list held unread: the heal runs at its read
    const props = (store.outbox.snapshot() || {}).proposals || {};
    const settledHolds = new Map();   // an item id a SETTLED proposal still names → that proposal
    for (const q of Object.values(props)) if (q && q.unknownTodoId && q.state !== 'unknown') settledHolds.set(q.unknownTodoId, q.id);
    const settledKey = (k) => { if (typeof k !== 'string' || !k.startsWith(UNKNOWN_ITEM_PREFIX)) return false; const q = props[k.slice(UNKNOWN_ITEM_PREFIX.length)]; return !!q && q.state !== 'unknown'; };
    const all = userTodos.idsWhere((i) => i.sessionKey === INBOX_KEY && i.status === 'open' && (settledHolds.has(i.id) || settledKey(i.itemKey)));
    const ids = all.slice(0, HEAL_BOUND);
    const stillOpen = new Set(all.slice(HEAL_BOUND));   // past the bound: the next pass
    let n = 0, failed = 0;
    if (ids.length) {
      // r2412 (1): ONE save and ONE tell for the whole pass (the list's own many-at-once verb), never a snapshot an item
      try { n = userTodos.setStatusMany(ids, 'done', RESOLVED_BY).changed.length; }
      catch (e) { failed = ids.length; for (const id of ids) stillOpen.add(id); }
    }
    if (failed) log.warn(`[channels] outbox: ${failed} «unknown outcome» item(s) could not be retracted now — the next settle or boot tries again`);
    // a settled proposal forgets an item id only once that item is closed (or gone): a refused close keeps its link for the next pass
    const clear = [...settledHolds].filter(([tid]) => !stillOpen.has(tid)).map(([, pid]) => pid).slice(0, HEAL_BOUND);
    if (clear.length) await store.outbox.update((ob) => { for (const id of clear) { const q = ob.proposals[id]; if (q && q.state !== 'unknown') q.unknownTodoId = null; } });
    if (n) log.warn(`[channels] outbox: ${n} «unknown outcome» item(s) retracted — their outcome was already settled`);
    return n;
  }

  /**
   * RECONCILE (§9.4): THE ONLY WAY OUT OF `unknown`, asked by a PERSON (the
   * card's button / the route) — never by a timer. The adapter is asked
   * whether the lost send landed: `{landed:true}` ⇒ sent (with the vendor
   * id), `{landed:false}` ⇒ failed, anything else ⇒ still unknown, the count
   * of asks stamped. An adapter declaring `idempotency:'none'` cannot be
   * asked at all — the answer is a person's look at the platform — and the
   * refusal says so. Nothing here ever re-sends; a Lark reconcile may
   * re-issue its OWN uuid inside the vendor's dedup hour, which is the
   * adapter's exactly-once guarantee, not a retry.
   */
  async function reconcile(id, { by = 'user' } = {}) {
    const p = store.outbox.snapshot().proposals[id];
    if (!p) return { ok: false, code: 'not-found', error: 'no such proposal' };
    if (p.state !== 'unknown') return { ok: false, code: 'bad-state', error: `proposal is ${p.state}, not unknown — only a lost outcome can be reconciled` };
    const rec = adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    if (!rec) return { ok: false, code: 'reconcile-not-available', error: 'the adapter no longer exists — the outcome cannot be checked from here', proposal: proposalView(p) };
    const c = registry.capsOf(rec.kind);
    if (p.kind === 'reaction') return reconcileReaction(id, p, rec, c, by);
    if (p.kind === 'recall') return reconcileRecall(id, p, rec, c, by);   // lane channels-proposals-recall
    const can = P.canReconcile(c);
    const t = now();
    if (!can.ok) {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.reconcile = { n: (q.reconcile && q.reconcile.n) || 0, lastAt: t, lastBy: by, lastAnswer: 'not-available', lastWhy: can.why, detail: null, resolvedAt: null }; });
      const p0 = store.outbox.snapshot().proposals[id];
      await auditOutbox(p0, 'reconcile-refused', { why: can.why });
      notifyOutbox([id]);
      return { ok: false, code: 'reconcile-not-available', error: can.why, proposal: proposalView(p0) };
    }
    // B-54e3 (主开发 r16209 D): a check that may send again (Lark's own uuid) never goes without the message it answers
    const { facts: anchorR, unread } = await replyRecheck(p, rec, savedRoad(p.adapterId, p.convId));
    if (unread) return { ...savedUnread(unread, 'nothing was asked'), proposal: proposalView(p) };
    const n = ((p.reconcile && p.reconcile.n) || 0) + 1;
    await auditOutbox(p, 'reconcile-attempt', { by, n });
    let answer;
    try {
      const e = adapterFor(rec);
      answer = await e.adapter.reconcile(p.convId, { idemKey: p.id, sentAt: p.attemptAt || p.updatedAt || p.at, text: (p.wire && p.wire.text) || p.text, replyTo: p.replyTo, as: p.sendAs, handle: p.sendHandle || null, ...(p.compose ? { compose: p.compose } : {}), ...(anchorR ? { replyAnchor: anchorR } : {}), ...(p.replyEnvelope ? { envelope: p.replyEnvelope } : {}), ...(p.inThread ? { inThread: true, threadKey: p.threadKey || null } : {}), ...(p.prepared ? { prepared: p.prepared } : {}) });   // B-82c2 round wwb543hm7: the decided mentions ride the reconcile (its re-issue, its scan)
    } catch (err) {
      // verify r3: a RATE refusal inside the reconcile is thrown by the adapter now (never an `unknown` that invited the next
      // press into the vendor's stop) — the answer names the wait the vendor gave, so the owner's next look can say it
      answer = { unknown: true, reason: `reconcile threw: ${(err && err.message) || err}`, detail: { threw: true, code: (err && err.code) || null, ...(err && err.detail && Number(err.detail.retryAfterSec) > 0 ? { retryAfterSec: Number(err.detail.retryAfterSec) } : {}) } };
    }
    const v = P.reconcileVerdict(answer);
    const stamp = (q) => { q.reconcile = { n, lastAt: t, lastBy: by, lastAnswer: v.answer, lastWhy: v.reason || null, detail: v.detail || null, resolvedAt: v.to ? t : null }; };
    if (!v.to) {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) stamp(q); });
      const p1 = store.outbox.snapshot().proposals[id];
      await auditOutbox(p1, 'reconcile-outcome', { answer: 'unknown', why: v.reason || null, n });
      notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
      log.log(`[channels] outbox ${id}: reconcile #${n} — still unknown${v.reason ? ` (${v.reason})` : ''}`);
      return { ok: true, resolved: false, state: 'unknown', answer: 'unknown', reason: v.reason || null, proposal: proposalView(p1) };
    }
    // verify r1 (F1): a send in PARTS lost before anything landed (Lark's text first) — the reconcile settles the lost part
    // only; the files after it never left, and the receipt says so by name (never "SENT with 2 attachments")
    const rp = v.to === 'sent' ? P.reconciledParts(p.failure && p.failure.detail && p.failure.detail.parts, v.vendorMessageId) : null;
    const tr = await transition(id, v.to, 'reconcile', (q) => {
      stamp(q);
      if (v.to === 'sent') { q.result = { vendorMessageId: v.vendorMessageId, at: v.at || t, sentAs: q.sendAs, lane: null, honestyLine: !!(q.wire && q.wire.honestyLine), observed: (v.detail && v.detail.observed) || null, handle: q.sendHandle || null, reconciled: true, ...(rp ? { parts: rp } : {}) }; q.reason = rp && rp.some((x) => !x.ok) ? `partly sent — ${P.partsWords(rp)}` : null; q.failure = null; }
      else { q.reason = v.reason; q.failure = { code: 'not-landed', detail: v.detail || null, at: t }; }
    });
    if (!tr.ok) return { ok: false, code: 'bad-state', error: tr.why };
    const p1 = store.outbox.snapshot().proposals[id];
    const told = auditOutbox(p1, 'reconcile-outcome', { answer: v.answer, vendorMessageId: v.vendorMessageId || null, n });
    if (v.to === 'sent' && v.detail && v.detail.observed) { try { await noteIdentityObserved(rec, p1.result.sentAs, v.detail.observed, v.vendorMessageId); } catch {} }
    await retractUnknownItem(p1);   // in the settle's own turn: the person's «unknown outcome» item never waits for the log line (r2268)
    await told;
    await receipt(id);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    log.log(`[channels] outbox ${id}: reconcile #${n} → ${v.to}${v.reason ? ` — ${v.reason}` : ''}`);
    return { ok: true, resolved: true, state: v.to, answer: v.answer, proposal: proposalView(p1) };
  }

  /** A LOST REACTION'S OUTCOME (spec §5.3): ONE reaction list read (paced, metered, inside the minute's ceiling),
   *  matched on (key, the account's user): present ⇒ an add landed / a removal did not; absent ⇒ the reverse — of a list read
   *  to its end alone (B-0f7e). */
  async function reconcileReaction(id, p, rec, c, by) {
    const x = p.reaction || {};
    const t = now();
    const n = ((p.reconcile && p.reconcile.n) || 0) + 1;
    const stampR = (q, answer, why, resolved) => { q.reconcile = { n, lastAt: t, lastBy: by, lastAnswer: answer, lastWhy: why || null, detail: null, resolvedAt: resolved ? t : null }; };
    if (reactionsRow(c).read !== 'list') {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) stampR(q, 'not-available', 'this channel does not list reactions — only a person can check the platform', false); });
      notifyOutbox([id]);
      return { ok: false, code: 'reconcile-not-available', error: 'this channel does not list reactions — only a person can check the platform', proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    }
    const e = adapterFor(rec);
    const minute = Drain.rxMinuteAt(e.rxMinute, now());
    if (minute.n >= reactionsPerMin()) return { ok: false, code: 'vendor-budget', error: 'the reaction list budget of this minute is spent — try again in a moment', retryAfterSec: Math.max(1, Math.ceil((minute.at + 60e3 - now()) / 1000)), proposal: proposalView(p) };
    if (rxBackedOff(e)) return { ...rxBackoffRefusal(rec, e), proposal: proposalView(p) };
    if (!affordable(rec, e)) return { ...budgetRefusal(rec, e), proposal: proposalView(p) };
    e.rxMinute = Drain.rxReserve(minute, now());
    await auditOutbox(p, 'reconcile-attempt', { by, n, reaction: true });
    let list = null, why = null;
    const prevBy = e.chargeBy; e.chargeBy = 'owner';
    try {
      const r0 = await vendor(rec, e, () => e.adapter.reactions(p.convId, { messageId: x.msg })).catch((err) => { if (err instanceof ChannelError && err.code === 'rate-limited' && !outlived(rec, e)) noteRxRateLimit(e, err); throw err; });
      notePages(e, r0);
      const snap = { k: 'rx', msg: x.msg, at: Number(r0 && r0.at) || now(), form: 'snapshot', src: 'list', list: (r0 && r0.list) || [], ...(r0 && r0.truncated ? { more: true } : {}) };
      await appendSides(rec, p.convId, [snap]);
      list = reactionsFor(rec, p.convId, [x.msg], { e }).get(x.msg) || [];
      // B-0f7e: a list the service did not end proves what it SHOWS, never what it does not — absent from it, the outcome stays
      // unknown (before: an add past the 150th reaction read «it never landed», a removal «done»). Judged on the answer itself: the
      // fold keeps a reaction that was added here (F8), whether or not the lost removal took it back
      const self = String(e.adapter.selfId() || '');
      if (r0 && r0.truncated && !snap.list.some((y) => y && y.key === x.key && Array.isArray(y.by) && y.by.some((id) => String(id) === self))) { list = null; why = 'only the first reactions of this message can be read and yours is not among them — only a person can check the platform'; }
    } catch (err) { why = `the reaction list could not be read: ${(err && err.message) || err}`; }
    finally { e.chargeBy = prevBy; }
    if (!list) {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) stampR(q, 'unknown', why, false); });
      notifyOutbox([id]);
      return { ok: true, resolved: false, state: 'unknown', answer: 'unknown', reason: why, proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    }
    const mine = list.some((y) => y.key === x.key && y.mine);
    const landed = x.op === 'remove' ? !mine : mine;
    const to = landed ? 'sent' : 'failed';
    const tr = await transition(id, to, 'reconcile', (q) => {
      stampR(q, landed ? 'landed' : 'not-landed', null, true);
      if (landed) { q.result = { vendorMessageId: null, at: t, sentAs: 'user', lane: null, honestyLine: false, observed: null, handle: null, reconciled: true, reaction: { op: x.op, key: x.key, msg: x.msg } }; q.reason = null; q.failure = null; }
      else { q.reason = 'reconcile: the reaction list does not show it — it never landed'; q.failure = { code: 'not-landed', detail: null, at: t }; }
    });
    if (!tr.ok) return { ok: false, code: 'bad-state', error: tr.why };
    const p1 = store.outbox.snapshot().proposals[id];
    const told = auditOutbox(p1, 'reconcile-outcome', { answer: landed ? 'landed' : 'not-landed', n, reaction: true });
    await retractUnknownItem(p1);   // in the settle's own turn: the person's «unknown outcome» item never waits for the log line (r2268)
    await told;
    await receipt(id);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    return { ok: true, resolved: true, state: to, answer: landed ? 'landed' : 'not-landed', proposal: proposalView(p1) };
  }

  /** lane channels-proposals-recall: a LOST recall settled by ONE read of the message by its id (`revisionOf` — the row
   *  `canRecall` stands beside `revisions.recall`, so it is declared): recalled ⇒ `sent` (and the record shows it),
   *  still there ⇒ `failed` (`not-landed`), no answer ⇒ still `unknown`. Never a second recall. */
  async function reconcileRecall(id, p, rec, c, by) {
    const x = p.recall || {};
    const t = now();
    const n = ((p.reconcile && p.reconcile.n) || 0) + 1;
    const stampR = (q, answer, why, resolved) => { q.reconcile = { n, lastAt: t, lastBy: by, lastAnswer: answer, lastWhy: why || null, detail: null, resolvedAt: resolved ? t : null }; };
    if (!caps.recallRowOf(c)) {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) stampR(q, 'not-available', 'this channel no longer declares a recall — only a person can check the platform', false); });
      notifyOutbox([id]);
      return { ok: false, code: 'reconcile-not-available', error: 'this channel no longer declares a recall — only a person can check the platform', proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    }
    const e = adapterFor(rec);
    if (!affordable(rec, e)) return { ...budgetRefusal(rec, e), proposal: proposalView(p) };
    await auditOutbox(p, 'reconcile-attempt', { by, n, recall: true });
    let st = null, why = null;
    const prevBy = e.chargeBy; e.chargeBy = 'owner';
    try { const a = await vendor(rec, e, () => e.adapter.revisionOf(p.convId, { messageId: x.msg })); st = (a && a.state) || 'unknown'; }
    catch (err) { why = `the message could not be read by its id: ${(err && err.message) || err}`; }
    finally { e.chargeBy = prevBy; }
    if (!st || st === 'unknown') {
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) stampR(q, 'unknown', why || 'the channel did not say', false); });
      notifyOutbox([id]);
      return { ok: true, resolved: false, state: 'unknown', answer: 'unknown', reason: why, proposal: proposalView(store.outbox.snapshot().proposals[id]) };
    }
    const landed = st === 'recalled';
    if (landed && !Rev.recalledAtOf(store.readSide(p.adapterId, p.convId, { msgs: new Set([String(x.msg)]) }).filter((y) => y && y.k === 'fx'))) await appendSides(rec, p.convId, [{ k: 'fx', msg: String(x.msg), at: t, src: 'byid', facts: Rev.recallFacts() }]);
    const tr = await transition(id, landed ? 'sent' : 'failed', 'reconcile', (q) => {
      stampR(q, landed ? 'landed' : 'not-landed', null, true);
      if (landed) { q.result = { vendorMessageId: null, at: t, sentAs: 'user', lane: null, honestyLine: false, observed: null, handle: null, reconciled: true, recall: { msg: x.msg } }; q.reason = null; q.failure = null; }
      else { q.reason = 'reconcile: the message is still there — the recall never landed'; q.failure = { code: 'not-landed', detail: null, at: t }; }
    });
    if (!tr.ok) return { ok: false, code: 'bad-state', error: tr.why };
    const p1 = store.outbox.snapshot().proposals[id];
    const told = auditOutbox(p1, 'reconcile-outcome', { answer: landed ? 'landed' : 'not-landed', n, recall: true });
    await retractUnknownItem(p1);   // in the settle's own turn: the person's «unknown outcome» item never waits for the log line (r2268)
    await told;
    await receipt(id);
    await pointerSync(p1.key);
    notifyOutbox([id]); notify(p1.convId ? [p1.convId] : []);
    return { ok: true, resolved: true, state: landed ? 'sent' : 'failed', answer: landed ? 'landed' : 'not-landed', proposal: proposalView(p1) };
  }

  /**
   * THE BOOT SWEEP (§9.4): a proposal still in `sending` was cut off between
   * the audit ATTEMPT line and the OUTCOME line by the previous process —
   * the one state that must never read as "not sent". It becomes `unknown`
   * (actor `boot`), the user is asked to look, and reconcile is the only way
   * on. Never a re-send.
   */
  async function sweepSending() {
    // lane lark-send-hold: a HELD send never left (`held` is deleted the moment a real attempt starts) — its wait is
    // re-armed from the stamp (a reset already past ⇒ it goes out at once), never called unknown
    for (const p of proposalsFor().filter((x) => x.state === 'sending' && x.held)) armHeld(p.adapterId, Number(p.held.until) || now());
    const stuck = proposalsFor().filter((p) => p.state === 'sending' && !p.held);
    // r2268: each corpse's WHOLE step (the state, the audit OUTCOME line, the item and its key, the pointer) runs inside
    // the per-proposal queue every press already waits in — a «Check outcome» pressed meanwhile settles after it
    for (const p of stuck) await onProposal(p.id, () => sweepOne(p));
    await healUnknownItems().catch((err) => log.warn(`[channels] outbox: the unknown-outcome heal failed: ${(err && err.message) || err}`));
    return stuck.length;
  }
  async function sweepOne(p) {
    {
      const tr = await transition(p.id, 'unknown', 'boot', (q) => { q.reason = 'outcome unknown: the server stopped between the attempt and the outcome; NOT retried automatically — check the conversation on the platform, or press Check outcome'; q.failure = { code: 'lost-at-boot', detail: null, at: now() }; });
      if (!tr.ok) return;
      const p1 = store.outbox.snapshot().proposals[p.id];
      await auditOutbox(p1, 'outcome', { code: 'lost-at-boot', vendorMessageId: null, lost: true });
      await speakUnknown(p1);
      await pointerSync(p1.key);
      notifyOutbox([p.id]); notify(p1.convId ? [p1.convId] : []);
      log.warn(`[channels] outbox ${p.id}: was 'sending' when the previous process stopped — now unknown (Check outcome settles it)`);
    }
  }

  /**
   * THE BOOT SWEEP OF A REPLACE CUT IN HALF (verify r2, 2026-09-27): a
   * replace stamps `replaces` on the NEW draft and then withdraws the old one
   * in a second write — a process that dies between the two leaves TWO
   * approvable copies of one message (the design's named worst case: a
   * duplicate in somebody else's room). At boot, every draft whose `replaces`
   * names a proposal its own drafter may still withdraw is finished: the old
   * one goes `withdrawn` (`replacedBy` the new), its pointer retracted, the
   * agent's receipt recorded and never handed back. A decision that landed
   * on the old one meanwhile (the table refuses) leaves it as it is.
   */
  async function sweepReplaces() {
    const ob = store.outbox.snapshot();
    // verify r3: EVERY hold is taken SYNCHRONOUSLY, before the first await — a half replace whose old draft is
    // also due (24 h old at the boot) was expired by the TTL sweep while this loop awaited an earlier one, and
    // the agent got an "EXPIRED unapproved" receipt for a draft it had replaced (2 of 4 in the construction)
    const runs = [];
    for (const q of Object.values(ob.proposals || {})) {
      if (!q || !q.replaces || !q.draftedBy || q.draftedBy.kind !== 'agent' || !q.draftedBy.id) continue;
      const old = ob.proposals[q.replaces];
      if (!old || old.state === 'withdrawn') continue;
      // row B-8e40: `replaces` stands on a draft only where its drafter was shown to be the old one's, so nothing is asked of the list, which is never read yet at a start
      const by = { kind: 'agent', id: q.draftedBy.id, name: q.draftedBy.name || null };
      if (!P.withdrawVerdict(heldBy(old, by), by).ok) continue;
      runs.push(onProposal(old.id, () => withdrawNow(old.id, by, `replaced by ${q.id}`, { replacedBy: q.id, shown: true })).then((w) => {
        if (w && w.ok) { log.warn(`[channels] outbox ${old.id}: a replace by ${q.id} was cut in half by the previous process — finished at boot (withdrawn)`); return 1; }
        return 0;
      }, (err) => { log.warn(`[channels] outbox ${old.id}: the boot replace sweep could not finish it: ${(err && err.message) || err}`); return 0; }));
    }
    let n = 0;
    for (const r of await Promise.all(runs)) n += r;
    return n;
  }

  /**
   * THE RECEIPT (§9.3). Built by the PURE module, stored on the proposal,
   * and handed to the drafting AGENT through the ladder. A refusal is stashed
   * through the ladder's own durable stash (with the proposal id as its
   * `ref`, so the card learns when the agent's next message drained it).
   *
   * HOW IT IS DELIVERED IS THE DECIDER'S CHOICE, AT THE ACTION (2026-09-27,
   * the owner: "收件箱里的 approve 动作需要在账号-level 的通知配置里控制行为有点
   * 反直觉"): the Approve / Reject split button records `receiptChoice` on the
   * proposal — `next-turn` (free: it rides the agent's next message, the
   * default) or `wake-now` (a billed turn through THE ONE DOOR, spendReason
   * `channel-receipt`, the spend ceiling inside the ladder). PURE
   * `receiptDeliveryVerdict` decides: ONE wake per proposal (the row lives on
   * the proposal, reserved atomically before the ladder), never for a session
   * that is not live (the stash keeps it — "gone"), never for a proposal the
   * agent withdrew itself. The per-watcher `receiptWake` opt-in (decision 8)
   * is DEPRECATED: the engine no longer reads it (a stored `true` is ignored;
   * `start()` logs how many watchers still carry it).
   */
  // ── lane channel-direct-send-sync: a direct send's receipt read INLINE by the drafting CLI ────────────────
  // The owner 2026-10-21: an agent allowed to send directly should learn the outcome from its OWN command, not
  // from a second message queued for its next turn. `receiptCollect` (set when the caller passed `collect`) makes
  // `receipt()` HOLD the message road; the CLI reads the receipt from the reply response or by polling the collect
  // door (GET status?id&collect=1), and `collectReceipt` marks `receipt.road:'inline'`. A CLI that times out or
  // dies before collecting: `armCollect`'s one-shot timer (bounded by the send window) delivers the message after all.
  const collectTimers = new Map();   // proposalId → the fallback timer
  const receiptHanded = new Map();   // row B-96a4: proposals whose receipt's words went out with the command's own answer, → the id that asked; until it confirms, or the timer ends
  const COLLECT_SLACK_MS = 50;
  // B-eca3: the window is channel-policy's CONSTANT (the api-card road and the CLI's budget read the same one); it was read as
  // a setting no schema row ever had — a suite's seam, now the engine's `collectWindowMs` option (null ⇒ the constant)
  function collectWindow() { const v = Number(collectWindowMs); return Number.isFinite(v) && v > 0 ? v : P.COLLECT_WINDOW_MS; }
  function armCollect(id) {
    const k = String(id);
    if (collectTimers.has(k) || engineCtx.stopped) return;
    const timer = setTimeout(() => { collectTimers.delete(k); receiptHanded.delete(k); track(collectExpire(k)); }, collectWindow() + COLLECT_SLACK_MS);
    if (timer.unref) timer.unref();
    collectTimers.set(k, timer);
  }
  function disarmCollect(id) { const k = String(id); const t = collectTimers.get(k); receiptHanded.delete(k); if (t) { clearTimeout(t); collectTimers.delete(k); } }
  function stopCollect() { for (const t of collectTimers.values()) clearTimeout(t); collectTimers.clear(); receiptHanded.clear(); }
  /** The drafting CLI never read the receipt (it timed out or died) — the outcome is NEW to the agent now: deliver
   *  it as a message after all (the road the base always took). */
  async function collectExpire(id) {
    if (engineCtx.stopped) return;
    const p = store.outbox.snapshot().proposals[id];
    if (!p || !p.receipt || !p.draftedBy || p.draftedBy.kind !== 'agent' || !p.draftedBy.id) return;
    if (!p.receiptDelivery || p.receiptDelivery.road !== 'inline' || p.receiptDelivery.collected) return;   // collected inline, or already a message
    const cid = drafterIdOf(p);
    const cf = p.convId ? convFor(p.adapterId, p.convId) : { en: null, rec: null };
    const rec = cf.rec || adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    const key = p.convId ? `${p.adapterId}/${p.convId}` : null;
    log.log(`[channels] receipt ${id} → ${cid || 'its drafter'}: the drafting CLI did not read it inline — delivering as a message`);
    return billedWake({ conv: key || `proposal:${id}`, scopeOf: null }, () => receiptNow(id, p, p.receipt, cid, rec, key));
  }
  /** THE RECEIPT BLOCK an agent reads — the SAME words the message road carries (so inline and message agree). */
  function renderReceiptText(p, rc) {
    const cf = p.convId ? convFor(p.adapterId, p.convId) : { en: null, rec: null };
    const rec = cf.rec || adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    const withheld = !drafterSees(p);
    const rTitle = conversationName(p.adapterId, p.convId) || p.title || p.convId || '';
    return P.renderReceiptBlock(rc, { adapterLabel: rec ? (rec.label || rec.id) : p.adapterId, title: rTitle, text: p.text, proposed: p.originalText, withheld });
  }
  /** THE COLLECT DOOR (GET /api/agent/channels/status?id=<id>&collect=1, and propose's own inline read): the
   *  drafting agent reads its direct send's receipt. No receipt yet ⇒ `pending` (keep polling). A receipt that has
   *  not already gone as a message is marked `receipt.road:'inline'` — the message road never fires for it. */
  async function collectReceipt(ctx, id) {
    const p = store.outbox.snapshot().proposals[id];
    // only the drafter, as it is called now (row B-8e40) — uniform not-found. Not known just now: `pending`, and why, to whoever asks and for any id: the command that waits asks again, and past its window the receipt comes as a message
    const whose = whoseDraft(ctx, p);
    // row B-96a4: its words went out with the command's own answer: taken all the same, or it would be told twice. Asked FIRST: also where whose the draft is cannot be said at this moment, of the very id they went out to (`handed`), and then nothing more is said of the draft
    const had = receiptHanded.has(String(id));
    const handed = had && !!p && (whose === 'unread' || whose === 'unshown') && receiptHanded.get(String(id)) === String(ctx.id);
    if (whose === 'unread' && !handed) return { ok: true, pending: true, note: SB.DONE_UNREAD };
    if (whose !== 'own' && !handed) return notShownOwn(whose) || ACL.notFound();
    if (!p.receipt && p.state === 'unknown') return { ok: true, pending: false, unknown: true, state: p.state, receiptText: String(p.reason || 'outcome unknown — check the conversation on the platform').slice(0, 600), proposal: agentProposalView(ctx, p) };   // E2: the collect door says it too
    // row B-96a4: not «no longer has access» while that is being read: `pending`, and why; past the window it waits for the agent's next turn (collectExpire)
    if (!p.receipt || (receiptWaits(p) && !had)) return { ok: true, pending: true, state: p.state, ...(p.receipt ? { note: ACCESS_UNREAD_NOTE } : {}), proposal: agentProposalView(ctx, p) };
    const already = !!(p.receiptDelivery && p.receiptDelivery.road && p.receiptDelivery.road !== 'inline');   // the message road already took it
    let told = null;   // row B-96a4: its words, made in the step that asked: a read that begins while the stamp is written does not turn them into «no longer has access»
    if (!already && p.receipt.road !== 'inline') {
      const t = now(); told = receiptWaits(p) ? null : renderReceiptText(p, p.receipt);
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q && q.receipt) { q.receipt = { ...q.receipt, road: 'inline', collectedAt: t }; q.receiptDelivery = { at: t, road: 'inline', collecting: false, collected: true, choice: q.receiptChoice || 'next-turn' }; } });
      disarmCollect(id);
      notifyOutbox([id]);
    }
    if (handed) return { ok: true, collected: !already, messaged: already, receiptText: null };
    const fresh = store.outbox.snapshot().proposals[id];
    return { ok: true, collected: !already, messaged: already, receiptText: receiptWaits(fresh) ? told : renderReceiptText(fresh, fresh.receipt), proposal: agentProposalView(ctx, fresh) };
  }
  async function receipt(id, { pressed = null } = {}) {
    const p = store.outbox.snapshot().proposals[id];
    if (!p) return null;
    const rc = P.receiptFor(p);
    if (!rc) return null;
    await store.outbox.update((ob) => { if (ob.proposals[id]) ob.proposals[id].receipt = rc; });
    if (!p.draftedBy || p.draftedBy.kind !== 'agent' || !p.draftedBy.id) return rc;
    const cid = drafterIdOf(p);   // row B-8e40: null where it is not known: receiptNow asks again, and keeps the receipt here
    const cf = p.convId ? convFor(p.adapterId, p.convId) : { en: null, rec: null };
    const rec = cf.rec || adapterRecords().adapters.find((r) => r.id === p.adapterId) || null;
    // the conversation's chain (a composed message has none yet: its own)
    const key = p.convId ? `${p.adapterId}/${p.convId}` : null;
    // lane channel-direct-send-sync: a DIRECT send whose CLI is waiting reads this receipt INLINE from its own
    // command — the message road is NOT consulted. Hold it for the collect window; the CLI's collect door marks it
    // read, or armCollect's fallback delivers the message if it never collects. The window counts from when THIS draft was written, never from when its verb
    // came in (`at`): one for each of several recipients, the later ones would go as a message too, and be told twice (row B-8e40).
    const written = Number(p.history && p.history[0] && p.history[0].at) || Number(p.at) || 0, collecting = !!p.receiptCollect && !(p.receipt && p.receipt.road) && (now() - written <= collectWindow());
    if (P.receiptRoad({ ...p, receipt: rc }, { collecting }).road === 'inline') {
      const t = now();
      await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.receiptDelivery = { at: t, road: 'inline', collecting: true, collected: false, choice: q.receiptChoice || 'next-turn' }; });
      notifyOutbox([id]);
      armCollect(id);
      log.log(`[channels] receipt ${id} → ${cid || 'its drafter'}: held for the drafting CLI to read inline (${Math.round(collectWindow() / 1000)}s window)`);
      return rc;
    }
    return billedWake({ conv: key || `proposal:${id}`, scopeOf: null }, () => receiptNow(id, p, rc, cid, rec, key, { pressed }));
  }
  /** row B-8e40: WHOSE THE DRAFT IS NOW IS NOT KNOWN, so its receipt is told to nobody: the id it was filed under may be another conversation's by now. It stays where it is written, on the proposal in the Outbox's
   *  own store, as long as the proposal does, and the card says so (channel-policy receiptFateOf `kept`). `unread`: the list cannot be asked just now: handed over by this same road once it can (draftersKnown),
   *  after a restart too. `not-shown`: the list reads and does not show it: nothing is sent on a guess, and the person, who sees the card, can tell the agent */
  async function receiptKept(id, rc, who) {
    const kept = who.unread ? 'unread' : 'not-shown';
    await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q) q.receiptDelivery = { at: now(), ok: false, lane: 'none', stashed: false, refused: null, woke: false, why: null, choice: q.receiptChoice || 'next-turn', verdict: null, kept }; });
    notifyOutbox([id]);
    log.log(`[channels] receipt ${id}: kept on its card — which conversation filed it ${who.unread ? 'is not known yet (the Task Group list is being read)' : 'is not shown by the ids VibeSpace keeps'}`);
    return rc;
  }
  /** row B-8e40: the list of the ids that changed may answer otherwise by now (at a start once it is known, then at each change of the Task Group store: a change of an id, the lift of a hold). What waited for it goes
   *  on, ONE run at a time: the receipts kept while it was unread, by their one road (`receipt`); and an open page hears which drafts are another conversation's now, and of the end of a time in which nobody
   *  could say it (a page told meanwhile was told none) */
  let namesRun = false, namesAgain = false, namesSaid = '';
  function draftersKnown() {
    if (engineCtx.stopped) return;
    if (namesRun) { namesAgain = true; return; }
    const all = proposalsFor().filter(agentDrafted), by = draftersNow(all);
    if (all.some((p) => by.get(p).unread)) return;
    const moved = all.filter((p) => by.get(p).id && by.get(p).id !== String(p.draftedBy.id)), said = moved.map((p) => `${p.id} ${by.get(p).id}`).join();
    if (said !== namesSaid || (namesOwed && all.length)) notifyOutbox(moved.map((p) => p.id));   // (a page told meanwhile has every agent's draft as «not known»)
    namesSaid = said; namesOwed = false;
    const kept = all.filter((p) => p.receiptDelivery && p.receiptDelivery.kept === 'unread').map((p) => p.id);
    if (!kept.length) return;
    namesRun = true; namesAgain = false;
    track((async () => {
      for (const id of kept) { if (engineCtx.stopped) return; const d = (store.outbox.snapshot().proposals[id] || {}).receiptDelivery; if (d && d.kept === 'unread') { await receipt(id); notifyOutbox([id]); } }   // (its command may have read it meanwhile) …and an open page hears that it went out
    })().catch((err) => log.warn(`[channels] what waited to know whose a draft is could not go on (${(err && err.code) || 'an error'}) — asked again at the next change of the Task Group list`)).finally(() => { namesRun = false; if (namesAgain) draftersKnown(); }));
  }
  /** The receipt's delivery, inside its serial section: the verdict, the ONE
   *  wake row reserved on the proposal before the ladder, the outcome after. */
  async function receiptNow(id, p, rc, cid, rec, key, { pressed = null } = {}) {
    const who = drafterNow(p); if (!who.id) return receiptKept(id, rc, who);   // row B-8e40: asked in the conversation's own section, as late as may be; it may have waited there
    cid = who.id;
    const en = key ? store.index.peek(key) : null;
    const tR = now();
    let live = null;
    if (agentsWanted) { try { live = (liveSessions() || []).some((x) => x && x.cid === cid); } catch { live = null; } }
    const cur = store.outbox.snapshot().proposals[id] || p;
    let verdict = P.receiptDeliveryVerdict(cur.receiptChoice, cur, { live });
    let waits = receiptWaits(cur);
    if (waits) verdict = { deliver: 'next-turn', why: 'still-reading' };
    let wake = verdict.deliver === 'wake-now' && !engineCtx.stopped;
    // THE ROW BEFORE THE BILL: the proposal takes its ONE wake row inside the
    // outbox's serialized door — a second receipt of it finds the row and rides
    // the next turn; a row that cannot be written is no wake
    if (wake) {
      // verify r3: `got` is the WRITE's answer, not the callback's — the callback ran on the live store and then
      // the file write threw (ENOSPC), and the wake went out under a log line saying "delivered without a wake"
      let took = false, got = false;
      try { await store.outbox.update((ob) => { const q = ob.proposals[id]; if (q && !q.receiptWake) { q.receiptWake = { at: tR, reserved: true, bootId: BOOT_ID, pid: process.pid }; took = true; } }); got = took; } catch (err) { log.warn(`[channels] receipt ${id}: the proposal could not take its wake row (${took ? 'the write failed after the row was taken in memory' : 'the store refused'}) — delivered without a wake: ${(err && err.message) || err}`); }
      if (!got) { wake = false; verdict = { deliver: 'next-turn', why: took ? 'row-unwritten' : 'already-woken' }; }
    }
    const follow = () => { const again = drafterIdOf(p); if (!again || again === cid) return; cid = again; if (agentsWanted) { try { live = (liveSessions() || []).some((x) => x && x.cid === cid); } catch { live = null; } } };   // row B-8e40: its id changed in a wait of this section
    follow();
    if (!waits && receiptWaits(cur)) { waits = true; wake = false; verdict = { deliver: 'next-turn', why: 'still-reading' }; }   // row B-96a4: asked again after the write, however that went: the read began meanwhile. Nobody is woken, and the row is given back below
    // verify r2 (IDENTITY): a drafter whose access to the conversation was removed hears the FATE only
    const withheld = !drafterSees(cur);
    // B-c127: the receipt names the conversation by the ladder (never `proposal p-…`), and its card opens it
    const rTitle = conversationName(p.adapterId, p.convId) || p.title || p.convId || '';
    const text = P.renderReceiptBlock(rc, { adapterLabel: rec ? (rec.label || rec.id) : p.adapterId, title: rTitle, text: p.text, proposed: p.originalText, withheld: withheld && !waits });
    const fromName = 'Channels · Outbox';
    const cardText = withheld && !waits ? `Receipt: your proposal — ${rc.status} (access removed)` : `${CR.nameOf([rTitle], p.convId || p.id)}: receipt — ${rc.status}${rc.reason ? ` — ${String(rc.reason).slice(0, 160)}` : ''}`;
    const channel = (!withheld || waits) && p.convId ? CR.refOf({ adapterId: p.adapterId, convId: p.convId, name: rTitle, account: rec ? (rec.label || rec.id) : null, vendor: rec ? rec.kind : null }) : null;
    let r = null, stashed = false, stashErr = null, notOnDisk = false;   // r3720: the list of waiting messages held ⇒ the receipt is TAKEN for the next turn in memory only — its card says so, and the reconcile reads it as unknown if a restart loses it
    if (!deliver || typeof deliver.deliverToConversation !== 'function') r = { ok: false, reason: 'no delivery ladder wired', refused: 'unwired' };
    else {
      // lane owner-press-attended: the decider's «… and wake the agent now» is its OWN, attended reason (one per proposal,
      // the row above reserved it) — r2: only on its door's PRESS (`pressed`); a wake nobody pressed now (a receipt fired
      // later) is the gated `channel-receipt` wake; the next-turn receipt keeps `channel-receipt` (its free-lane prediction may fail)
      if (waits) r = { ok: false, reason: 'a Task Group it may be in is still being read', refused: 'still-reading' };
      else try { r = await deliver.deliverToConversation(cid, text, { kind: 'notification', ...(wake && isPress(pressed) ? { noWake: false, spendReason: 'outbox-wake-now' } : { noWake: !wake, spendReason: 'channel-receipt' }), fromName, cardText, ...(channel ? { channel } : {}), owesLift: true }); }   // `owesLift` (主开发 r18187): a person's press waits for this answer, and stands behind it on the conversation's one chain: a turn to wait for is owed to its lift, never waited for here
      catch (err) { r = { ok: false, reason: `ladder threw: ${(err && err.message) || err}`, refused: 'error' }; }
      if (!(r && r.ok) && typeof deliver.stashFor === 'function') {
        // lane channel-direct-send-sync: WHY the hub held it (for the drain's heading, not "unreachable") — a turn
        // was running (`no free lane`) ⇒ busy; the conversation was idle and a delivery would open a billed turn ⇒ paced
        const stashWhy = (r && r.refused === 'no-wake') ? (/no free lane|running one|after the running/.test(String(r.reason || '')) ? 'busy' : 'paced') : null;
        follow();   // …or in the ladder's: the words wait where its conversation reads them
        // verify r4: a stash whose disk write failed THROWS (the entry is not stored) — the card says that, never "waiting"
        try { const st0 = deliver.stashFor(cid, { source: 'channel-receipt', kind: 'notification', fromName, text, ref: id, ...(stashWhy ? { held: { kind: 'notice', why: stashWhy } } : {}), about: receiptAbout(cur, cid, live) }); stashed = true; notOnDisk = !!(st0 && st0.stored === false); } catch (err) { stashErr = String((err && err.message) || err).slice(0, 200); log.warn(`[channels] receipt ${id} stash failed — the receipt stays on the proposal, not stored for the next turn: ${stashErr}`); }
      }
    }
    // a stashed receipt for a drafter whose session is not live is KEPT for when it comes back — the card says so
    const gone = stashed && live === false;
    // lane paced-wake-retry: the decider's wake the pace held is OWED — the stash keeps the words (its gate, its clear, the next
    // prompt's drain all stand), the park fires the ONE wake when the window ends; a turn that drains it first cancels it
    let owed = null;
    if (stashed && !gone && Number(cur.receiptPacedMs) > 0 && deliver && typeof deliver.parkOwedWake === 'function') {
      try { owed = deliver.parkOwedWake(cid, { producer: 'stash-wake', key: id, retryInMs: Math.max(0, Number(cur.receiptPacedAt) + Number(cur.receiptPacedMs) - now()), spendReason: 'channel-receipt', kind: 'notification', fromName, sender: cur.receiptPacedBy || null, reason: String(cur.receiptChoicePaced || 'paced'), meta: { ref: id } }); }
      catch (err) { log.warn(`[channels] receipt ${id}: the wake the pace held could not be parked (${(err && err.message) || err}) — it rides the next turn`); }
    }
    // a wake no lane could carry is SAID on the card as what the drafter is (P22): the park's own answer, or the gate read again for a decision that promised nothing
    let blocked = owed && owed.blocked ? owed.blocked : null;
    if (!blocked && stashed && !gone && cur.receiptChoiceBlocked && deliver && typeof deliver.wakeBlock === 'function') { try { blocked = deliver.wakeBlock(cid); } catch { blocked = null; } }
    const delivery = {
      at: now(), ok: !!(r && r.ok), lane: r && r.ok ? (r.lane || 'message') : (stashed ? 'stash' : 'none'), stashed, ...(r && r.ok && r.queued ? { queued: true } : {}), refused: stashErr ? 'stash-failed' : require('../spend-words.js').wakeRefusedCode(r), ...(notOnDisk ? { notOnDisk: true } : {}),   /* r3919 must 1: the mark in its OWN field — the wake's own refusal keeps its place */ woke: wake, why: r && r.ok ? null : String(stashErr ? `the receipt could not be stored: ${stashErr}` : (r && r.reason) || 'refused').slice(0, 200),
      choice: cur.receiptChoice || 'next-turn', verdict: verdict.why || null, ...(gone ? { gone: true } : {}),
      ...(owed && owed.parked ? { paced: { retryAt: owed.retryAt, retryInMs: owed.retryInMs } } : {}),   // the park as a FACT (D5): the toast and the card promise only this
      ...(blocked ? { blocked: blocked.cause } : {}),
    };
    await store.outbox.update((ob) => {
      const q = ob.proposals[id];
      if (!q) return;
      q.receiptDelivery = delivery; if (cid === String(p.draftedBy.id)) delete q.receiptTo; else q.receiptTo = cid;
      if (wake && q.receiptWake) q.receiptWake = { ...q.receiptWake, reserved: false, ok: delivery.ok, lane: delivery.lane, refused: delivery.refused, why: delivery.why };
      else if (waits && q.receiptWake && q.receiptWake.reserved && q.receiptWake.at === tR) delete q.receiptWake;   // taken above and not used: the proposal keeps its one wake
    });
    if (wake && delivery.ok && en) {
      // the conversation's wake history takes the receipt wake (the panel's count), like every wake
      try { await store.index.update(() => { const e2 = store.index.entry(p.adapterId, p.convId, { create: false }); if (e2) { healP2(e2); e2.stats.wakes = F.pruneLedger([...e2.stats.wakes, { at: tR, n: 1, cid, ok: true, lane: delivery.lane, why: null, refused: null, whys: [], digest: false, grain: 'receipt', receipt: id, id: `${tR}-receipt-${id}` }], tR); } }, { durable: true }); } catch (err) { log.warn(`[channels] receipt ${id}: the conversation's wake history could not take the row: ${(err && err.message) || err}`); }
      notify([p.convId]);
    }
    log.log(`[channels] receipt ${id} → ${cid}: ${delivery.ok ? `delivered via ${delivery.lane}${wake ? ' (woke it, the decider\'s choice)' : ''}` : (stashed ? `stashed for the next turn${gone ? ' (its session is not live)' : ''}` : 'not delivered')}${delivery.why ? ` (${delivery.why})` : ''}`);
    return rc;
  }

  /** The TTL sweep (§9.1): a proposal left in `awaiting-approval` past its
   *  TTL expires, with a receipt. Cheap; runs from the tick once a minute. */
  async function expireSweep() {
    const t = now();
    const due = proposalsFor().filter((p) => P.expiryVerdict(p, t).expired && !proposalHolds.has(p.id));   // a proposal a replace holds is judged next minute
    for (const p of due) {
      // …and asked AGAIN at apply time (verify: a hold taken after this list was made)
      const tr = await transition(p.id, 'expired', 'ttl', (q) => { q.reason = 'expired: not approved within 24 h'; }, { unless: () => proposalHolds.has(p.id) });
      if (!tr.ok) continue;
      auditOutbox(store.outbox.snapshot().proposals[p.id], 'expire', {}, { waited: false });
      await receipt(p.id);
      await pointerSync(p.key);
      notifyOutbox([p.id]); notify(p.convId ? [p.convId] : []);
    }
    return due.length;
  }

  /**
   * THE PER-CONVERSATION "FOR YOU" POINTER (§9.2). One item per conversation,
   * text WITHOUT a count (dedupe-by-text is the idempotence we want), count +
   * latest body in `detail` (updated in place on re-file), the id persisted on
   * the conversation row, retracted by THIS producer — only its own id, only
   * while open — when the last proposal leaves awaiting-approval. A throw from
   * the open-item cap is caught, logged and DEGRADES to the rail badge and
   * the Outbox window; it never takes the proposal down with it.
   */
  async function pointerSync(key) {
    if (typeof key === 'string' && key.includes('/~compose/')) return composePointerSync(key.slice(0, key.indexOf('/~compose/')));
    if (waitRead(key, () => pointerSync(key))) return;
    const en = store.index.peek(key);
    if (!en) return;
    const awaiting = proposalsFor(key).filter((p) => p.state === 'awaiting-approval');
    const rec = adapterRecords().adapters.find((r) => r.id === en.adapterId) || null;
    if (awaiting.length) {
      if (!userTodos || typeof userTodos.add !== 'function') return;
      const title = String((rec && humanNameOf(rec, en)) || en.id).slice(0, 120);   // B-c127: the ladder
      const text = `Proposals awaiting approval in ${title}`;
      const latest = awaiting[0];
      const agentName = latest.draftedBy && latest.draftedBy.kind === 'agent' ? (latest.draftedBy.name || latest.draftedBy.id) : null;
      const who = agentName || 'you';
      const adapterLabel = rec ? (rec.label || rec.id) : en.adapterId;
      const latestText = String(latest.text).slice(0, 300);
      const detail = `${awaiting.length} proposal${awaiting.length === 1 ? '' : 's'} awaiting your approval in ${adapterLabel} · ${title}.\nLatest (${who}): "${latestText}"\n\nApprove, edit or reject in the conversation window (this item opens it) or in the Outbox. This item is retracted by the channels engine when the last proposal leaves awaiting-approval.`;
      // the same sentences as STRUCTURE — the client words them (a3 i18n)
      const i18n = {
        text: { key: i18nKey('Proposals awaiting approval in {title}'), params: { title } },
        detail: [
          { key: i18nKey('{n} proposal(s) awaiting your approval in {adapter} · {title}.'), params: { n: awaiting.length, adapter: adapterLabel, title } },
          agentName ? { key: i18nKey('Latest ({who}): "{text}"'), params: { who: agentName, text: latestText } } : { key: i18nKey('Latest (your own draft): "{text}"'), params: { text: latestText } },
          { key: i18nKey('Approve, edit or reject in the conversation window (this item opens it) or in the Outbox. This item is retracted by the channels engine when the last proposal leaves awaiting-approval.') },
        ],
        source: INBOX_SOURCE,
      };
      try {
        const prevId = en.pendingTodoId || null;
        const item = userTodos.add(INBOX_KEY, { origin: 'channels', text, detail, urgency: 'normal', by: 'agent', sessionName: 'Channels', i18n, action: { type: 'open-channel', adapterId: en.adapterId, convId: en.id, key: en.key } });   // B-c127: a click opens the conversation; verify r1 F2: `key` = the item's identity
        if (item && item.id) await store.index.update(() => { const e2 = store.index.entry(en.adapterId, en.id, { create: false }); if (e2) e2.pendingTodoId = item.id; }, { durable: true });
        // B-c127: a pointer filed before it carried its action (or under an older name) is a DIFFERENT item now — retract it, never orphan it
        if (item && item.id && prevId && prevId !== item.id && typeof userTodos.get === 'function') { try { const it = userTodos.get(prevId); if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(prevId, 'done', RESOLVED_BY); } catch { /* the new pointer stands */ } }
      } catch (e) {
        // DEGRADE, never fail the proposal: the rail badge and the Outbox
        // window are the recorded surfaces; the pointer is a convenience.
        log.warn(`[channels] ${key}: could not file the approval pointer (${(e && e.message) || e}) — the Outbox badge still shows it`);
      }
      return;
    }
    if (!en.pendingTodoId) return;
    const id = en.pendingTodoId;
    await store.index.update(() => { const e2 = store.index.entry(en.adapterId, en.id, { create: false }); if (e2) e2.pendingTodoId = null; }, { durable: true });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try {
      const it = userTodos.get(id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(id, 'done', RESOLVED_BY);
    } catch (e) { log.warn(`[channels] ${key}: could not retract the approval pointer: ${(e && e.message) || e}`); }
  }

  return {
    honestyLineFor, sendIdentityFor, proposalsFor, agentProposalView, stashAbout, stashGate, outboxView, notifyOutbox, sendStartsTurn,
    savedMessage, savedUnread,   // B-54e3: a reaction, a taking back and an adapter's own look read the message they act on by the same rule
    outboxAttachment, filesSweep, propose, proposeReaction, proposeRecall, compose, composeEach, approve, reject, onProposal, withdrawProposal, resendRest, replaceProposal,
    noteReceiptStash, noteReceiptWakeFell, reconcileReceiptFates, reconcile, sweepSending, sweepReplaces, receipt, expireSweep, pointerSync, learnSentFiles,
    filesOfferFor,   // lane owner-composer-attach: the owner's composer judges its chips by the same offer the send reads
    releaseHeld, stopHeld,   // lane lark-send-hold: the held sends of an account go out at its reset; stop drops the timers
    ownDrafts, whoseDraft, notShownOwn, draftsNoteOf, draftersKnown,   // row B-8e40: whose a draft is now (channels-access asks them at call time; the engine's start and each change of the list the last)
    collectReceipt, stopCollect,   // lane channel-direct-send-sync: the drafting CLI reads a direct send's receipt inline; stop drops the collect timers
  };
}

module.exports = { create };
