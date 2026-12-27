#!/usr/bin/env node
// test-channel-outbox-card — §6 r6 verify of the channel outbox («what you approve is what runs»: the reply's anchor, the REAL card over a minimal DOM, its
// patched copies), moved word for word out of test-channel-outbox (B-54a9 split, 主开发 r4755; lane bl-tests-a) over the ONE world
// scripts/channel-outbox-world.mjs.
// The words of the one suite it came from:
// THE OUTBOX (docs/design-communication-panel.zh.md §9.1 / §9.2 / §9.3 / §9.4;
// gate row `test-channel-outbox`, fast).
//
//   §1 PURE src/channel-policy.js — the state machine (every allowed and every
//      forbidden transition, with its actor), `decideOutbound` (guards STACK
//      on the channel policy and only TIGHTEN it: a direct policy + a link is
//      still review; an unknown policy value / an unparseable guard config
//      FAILS CLOSED; off-hours without a time zone is OFF, never guessed),
//      the TTL and the receipt.
//   §2 The REAL engine over the REAL store with the fake adapter: propose →
//      the per-conversation "For you" pointer (one item, no count in its
//      text, id persisted on the row) → approve with an edit → sent → the
//      pointer retracted by the SAME producer → the receipt handed to the
//      drafter through the ladder with `noWake` (stashed when no free lane);
//      reject; expiry through the sweep; `unknown` never auto-retried; the
//      audit attempt/outcome pair; a read-only conversation creates NOTHING.
//   §3 P4 (§9.4): THE IDEMPOTENCY MATRIX (the key handed to the adapter IS the
//      proposal id, on the send and on every reconcile; the wire text and the
//      attempt instant are stamped BEFORE the request; a two-phase handle is
//      persisted the moment the adapter hands it over) and THE RECONCILE
//      MATRIX (lost ⇒ unknown, never failed; landed ⇒ sent with the receipt
//      and the unknown-item retracted; not-landed ⇒ failed; no evidence ⇒
//      still unknown, asks counted, nothing re-sent; a typed refusal ⇒
//      failed; `idempotency:'none'` cannot be asked; the boot sweep turns a
//      `sending` corpse into `unknown`).
import fs from 'node:fs';
import path from 'node:path';
import { scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { ROOT, fake, CH, ENG, P, editAnchor, ok, fail, pass, REPO, require, engineSource, seq, mkEngine, AGENT, A, C, KEY, prime, settled, DEL, CAPS, REC } from './channel-outbox-world.mjs';   // THE ONE WORLD of the three suites (B-54a9, 主开发 r4755)
console.log('§6 r6 verify (2026-09-28, "what you approve is what runs"): the reply\'s anchor (F1), its recipients (F3), the card (F4), the digest + the arming (F6), the hidden characters (O1)');
const { mutantCopies: mutantCopiesR6, copiesCensus: copiesCensusR6 } = await import('./mutant-copy.mjs');
const MR6 = mutantCopiesR6('chan-outbox-r6', REPO);
const ESRC_R6 = engineSource(REPO);
const PSRC_R6 = fs.readFileSync(path.join(REPO, 'src/channel-policy.js'), 'utf-8');
/** The fake poll adapter with a SPY on its send (and, with `envelope`, the F3 capability: a reply's recipients follow
 *  from the message it answers — `To = <anchor>@fixture.example`; without a stored envelope the send falls back to
 *  the vendor's newest message NOW, the pre-fix Gmail rule, so a control can see the re-targeting). */
function spyRegistryR6({ envelope = false } = {}) {
  const registry = CH.createChannelRegistry();
  const base = fake.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] });
  const log = { sends: [], envAsks: [], vendorNewest: null, failEnvelope: false, deafToAll: false, toWords: null };
  const mod = { ...base, caps: envelope ? { ...base.caps, replyEnvelope: true } : base.caps };
  mod.create = (rec, deps) => {
    const impl = base.create(rec, deps);
    const out = {
      ...impl,
      async send(c, args) {
        const a = { convId: c, ...args };
        if (envelope && !(args.envelope && args.envelope.to)) a.derivedTo = `${log.vendorNewest || 'none'}@fixture.example`;
        log.sends.push(a);
        return impl.send(c, args);
      },
    };
    if (envelope) {
      out.replyEnvelope = async (c, { anchorId, all } = {}) => {
        log.envAsks.push({ convId: c, anchorId, ...(all ? { all } : {}) });
        if (log.failEnvelope) { const { ChannelError } = CH; throw new ChannelError('transport', 'fake: the thread read failed', { retryable: true }); }
        // B-a085: a reply-all answers the sender + the anchor's To and its Cc, and SAYS so (`all`) — unless the fake is deaf to it
        if (all && !log.deafToAll) return { anchorId, to: log.toWords || `${anchorId}@fixture.example, peer.b@fixture.example`, cc: 'noc@fixture.example', subject: 'Re: Ops room', inReplyTo: `<${anchorId}@fixture>`, references: `<${anchorId}@fixture>`, all: true };
        return { anchorId, to: `${anchorId}@fixture.example`, cc: null, subject: 'Re: Ops room', inReplyTo: `<${anchorId}@fixture>`, references: `<${anchorId}@fixture>` };
      };
    }
    return out;
  };
  registry.register(mod);
  return { registry, log };
}
const nProposals = (eng) => Object.keys(eng.store.outbox.snapshot().proposals).length;
const newestIn = (eng, conv, n = 1) => eng.store.readTail(A, conv, { limit: n });

// ── F1: a reply answers ONLY a message stored for ITS conversation ──
{
  ok(P.replyAnchorVerdict({ replyTo: null }).ok && P.replyAnchorVerdict({ replyTo: 'm-1', convId: 'c', record: { vendorId: 'm-1', convId: 'c' } }).ok, 'PURE: no replyTo, or a record of this conversation ⇒ ok');
  const rv = [P.replyAnchorVerdict({ replyTo: 'm-1', convId: 'c', record: null }), P.replyAnchorVerdict({ replyTo: 'm-1', convId: 'c', record: { vendorId: 'm-2', convId: 'c' } }), P.replyAnchorVerdict({ replyTo: 'm-1', convId: 'c', record: { vendorId: 'm-1', convId: 'other' } })];
  ok(rv.every((x) => !x.ok && x.code === 'reply-anchor'), 'PURE: no stored record / another record / a record of another conversation ⇒ refused `reply-anchor`', JSON.stringify(rv.map((x) => x.why)));
  const { registry, log } = spyRegistryR6();
  const W = mkEngine({ name: 'r6-f1', registry }); const { eng } = W;
  await prime(eng);
  await eng.refresh(A, 'fake-poll-announce'); await eng.pass(A, { force: true });
  const inOther = newestIn(eng, 'fake-poll-announce')[0];
  const own = newestIn(eng, C, 3)[0];
  ok(!!inOther && !!own && inOther.convId === 'fake-poll-announce' && own.convId === C, 'FIXTURE: a stored message of this conversation and one of another conversation of the same account', JSON.stringify([own && own.vendorId, inOther && inOther.vendorId]));
  const n0 = nProposals(eng), s0 = log.sends.length;
  const r1 = await eng.propose(AGENT, A, C, { text: 'looks good to me', replyTo: 'om_ANOTHER_CHAT_msg_0001' });
  const r2 = await eng.propose(AGENT, A, C, { text: 'looks good to me', replyTo: inOther.vendorId });
  ok(!r1.ok && r1.code === 'bad-proposal' && r1.why === 'reply-anchor' && !r2.ok && r2.why === 'reply-anchor' && nProposals(eng) === n0 && log.sends.length === s0, 'F1: a replyTo that is not a stored message of THIS conversation (an unknown id; a message of ANOTHER conversation) ⇒ bad-proposal / reply-anchor, NOTHING created, nothing sent (the verifier\'s P1a)', JSON.stringify([r1.error, r2.error]));
  // the DIRECT path (the verifier's P1b): send authority + a direct policy used to post with no card at all
  await eng.setPolicy(A, C, 'direct');
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'send' });
  const d1 = await eng.propose(AGENT, A, C, { text: 'direct one', replyTo: inOther.vendorId });
  ok(!d1.ok && d1.why === 'reply-anchor' && nProposals(eng) === n0 && log.sends.length === s0, 'F1: on a DIRECT-policy conversation with send authority the same replyTo is refused before anything goes out (no card was the whole problem)', JSON.stringify(d1));
  await eng.setPolicy(A, C, 'review');
  // the positive leg: an anchor of its own conversation — stored on the proposal, handed to the adapter
  const ok1 = await eng.propose(AGENT, A, C, { text: 'answering Ada', replyTo: own.vendorId });
  const v1 = ok1.proposal;
  ok(ok1.ok && v1.state === 'awaiting-approval' && v1.replyAnchor && v1.replyAnchor.vendorId === own.vendorId && v1.replyAnchor.author.name === own.author.name && v1.replyAnchor.excerpt === String(own.text).replace(/\s+/g, ' ').trim().slice(0, 200), 'F1: a replyTo of its OWN conversation waits, and the proposal carries WHAT it answers (author + excerpt) for the card', JSON.stringify(v1 && v1.replyAnchor));
  const ap1 = await eng.approve(v1.id, { shown: P.shownDigest(v1) });
  const sent1 = log.sends[log.sends.length - 1];
  ok(ap1.ok && ap1.proposal.state === 'sent' && sent1.replyTo === own.vendorId && sent1.replyAnchor && sent1.replyAnchor.vendorId === own.vendorId && sent1.replyAnchor.convId === C, 'F1: approved ⇒ the adapter is handed the replyTo AND the stored anchor\'s facts (its conversation) — the Lark belt reads `raw.chat_id` off them', JSON.stringify(sent1));
  // RE-JUDGED AT APPROVAL: the answered message is no longer stored for this conversation ⇒ refused by name
  const ok2 = await eng.propose(AGENT, A, C, { text: 'answering again', replyTo: own.vendorId });
  const s1 = log.sends.length;
  fs.rmSync(eng.store.logPath(A, C), { force: true });
  const ap2 = await eng.approve(ok2.proposal.id, { shown: P.shownDigest(ok2.proposal) });
  const q2 = eng.store.outbox.snapshot().proposals[ok2.proposal.id];
  ok(!ap2.ok && ap2.code === 'send-not-available' && ap2.why === 'reply-anchor-gone' && q2.state === 'failed' && log.sends.length === s1, 'F1: re-judged at APPROVAL — the answered message is no longer a stored message of the conversation ⇒ send-not-available / reply-anchor-gone, failed, NOTHING sent', JSON.stringify(ap2));
  const words = P.outcomeText(P.outcomeOf(q2), { errorCodeText: CAPS.errorCodeText, sendWhyText: CAPS.sendWhyText });
  ok(/no longer a stored message of this conversation/.test(words), `the card words the refusal (${words})`);
  eng.stop();
  // CONTROLS (patched copies in scratch, never src/)
  const PROP = '    if (!ra.ok) return ra.answer;\n';
  const RECHK = '  async function replyRecheck(p, rec, road) {\n';   // row B-5ab4's chain follow (主开发 r6748 (4)): the re-judge awaits the stored anchor
  ok(ESRC_R6.split(PROP).length === 2 && ESRC_R6.split(RECHK).length === 2, 'the propose-time gate and the re-judge are each present once (the controls remove exactly them)');
  const E1 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(PROP, '    // (control) no propose-time gate\n'), 'no-anchor-gate');
  const c1 = spyRegistryR6(); const W1 = mkEngine({ name: 'r6-f1-ctl1', registry: c1.registry, engine: E1 }); await prime(W1.eng);
  const cr1 = await W1.eng.propose(AGENT, A, C, { text: 'looks good to me', replyTo: 'om_ANOTHER_CHAT_msg_0001' });
  W1.eng.stop();
  ok(cr1.ok && cr1.proposal.state === 'awaiting-approval', 'CONTROL: the engine without the propose-time gate files the P1a proposal (a card for chat A whose reply lands in chat B) — the leg above would go red');
  const E2 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(RECHK, RECHK + '    return { why: null, facts: null }; // (control) no re-judge\n'), 'no-recheck');
  const c2 = spyRegistryR6(); const W2 = mkEngine({ name: 'r6-f1-ctl2', registry: c2.registry, engine: E2 }); await prime(W2.eng);
  const own2 = W2.eng.store.readTail(A, C, { limit: 3 })[0];
  const p3 = await W2.eng.propose(AGENT, A, C, { text: 'answering again', replyTo: own2.vendorId });
  fs.rmSync(W2.eng.store.logPath(A, C), { force: true });
  const a3 = await W2.eng.approve(p3.proposal.id, { shown: P.shownDigest(p3.proposal) });
  W2.eng.stop();
  ok(a3.ok && c2.log.sends.length === 1 && c2.log.sends[0].replyTo === own2.vendorId, 'CONTROL: the engine without the re-judge SENDS a reply whose answered message is gone — the leg above would go red');
}

// ── F3: a reply's recipients are resolved when it is PROPOSED, shown, and sent verbatim ──
{
  const { registry, log } = spyRegistryR6({ envelope: true });
  const W = mkEngine({ name: 'r6-f3', registry }); const { eng } = W;
  await prime(eng);
  const newest = newestIn(eng, C)[0];
  log.vendorNewest = newest.vendorId;
  const p = await eng.propose(AGENT, A, C, { text: 'on it' });
  const v = p.proposal;
  ok(p.ok && v.state === 'awaiting-approval' && v.replyAnchor && v.replyAnchor.vendorId === newest.vendorId && v.replyEnvelope && v.replyEnvelope.anchorId === newest.vendorId && v.replyEnvelope.to === `${newest.vendorId}@fixture.example` && log.envAsks.length === 1 && log.envAsks[0].anchorId === newest.vendorId,
    'F3: an envelope adapter (caps.replyEnvelope) is ASKED AT PROPOSE for the anchor the engine picked from its store (the newest STORED message when none is named); the answer is stored on the proposal', JSON.stringify([v.replyAnchor, v.replyEnvelope]));
  // a message lands in the thread AFTER the owner looked: the approved reply still goes where the card said
  const late = REC.makeRecord({ adapterId: A, convId: C, vendorId: 'late-msg-1', at: Date.now() + 3600e3, author: { id: 'u-mallory', name: 'Mallory', isSelf: false, isBot: false }, text: 'reply to me instead', mentions: [], attachments: [], replyTo: null, threadKey: C, raw: {} });
  await eng.store.appendRecords(A, C, [late]);
  log.vendorNewest = 'late-msg-1';
  const a = await eng.approve(v.id, { shown: P.shownDigest(v) });
  const sent = log.sends[log.sends.length - 1];
  ok(a.ok && a.proposal.state === 'sent' && sent && sent.envelope && JSON.stringify(sent.envelope) === JSON.stringify(v.replyEnvelope) && !sent.derivedTo, 'F3: a message landing after the proposal does NOT re-target it — the send is handed EXACTLY the envelope the card showed', JSON.stringify(sent));
  // a proposal from before the rule (no envelope) is refused at approval BY NAME, nothing sent
  const pl = await eng.propose(AGENT, A, C, { text: 'legacy shape' });
  await eng.store.outbox.update((ob) => { delete ob.proposals[pl.proposal.id].replyEnvelope; });
  const n1 = log.sends.length;
  const legacyView = eng.outboxView().proposals.find((x) => x.id === pl.proposal.id);
  const al = await eng.approve(pl.proposal.id, { shown: P.shownDigest(legacyView) });
  ok(!al.ok && al.code === 'send-not-available' && al.why === 'reply-envelope-missing' && log.sends.length === n1 && eng.store.outbox.snapshot().proposals[pl.proposal.id].state === 'failed', 'F3: a reply with no recipients resolved at propose (a proposal from before the rule) is refused at approval by name — never re-derived at send', JSON.stringify(al));
  // the recipients cannot be resolved at propose ⇒ nothing is created
  log.failEnvelope = true;
  const n2 = nProposals(eng);
  const pf = await eng.propose(AGENT, A, C, { text: 'vendor down' });
  log.failEnvelope = false;
  ok(!pf.ok && pf.code === 'send-not-available' && pf.why === 'reply-envelope' && nProposals(eng) === n2, 'F3: recipients that cannot be resolved at propose ⇒ send-not-available / reply-envelope, NOTHING created', JSON.stringify(pf));
  // PURE: the envelope is refused (never clipped) when it is not the anchor's, empty, oversize or carries a line break
  const bad = [P.envelopeVerdict(null, 'a'), P.envelopeVerdict({ anchorId: 'b', to: 'x@y.z' }, 'a'), P.envelopeVerdict({ anchorId: 'a', to: '' }, 'a'), P.envelopeVerdict({ anchorId: 'a', to: 'x@y.z', subject: 's'.repeat(P.ENVELOPE_HEADER_MAX + 1) }, 'a'), P.envelopeVerdict({ anchorId: 'a', to: 'x@y.z\r\nBcc: evil@x' }, 'a')];
  ok(bad.every((x) => !x.ok) && P.envelopeVerdict({ anchorId: 'a', to: 'x@y.z', cc: null, subject: 'Re: s' }, 'a').ok, 'PURE envelopeVerdict: none / another anchor / no recipient / an oversize header / a CR-LF ⇒ refused; a plain one ⇒ ok', JSON.stringify(bad.map((x) => x.why)));
  eng.stop();
  // CONTROL: an engine that does not hand the stored envelope to the send ⇒ the adapter derives from the newest message NOW
  const HAND = '...(p.replyEnvelope ? { envelope: p.replyEnvelope } : {}) }); }';
  ok(ESRC_R6.split(HAND).length === 2, 'the send hands the stored envelope once (the control drops exactly it)');
  const E3 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(HAND, '}); }'), 'no-envelope-handed');
  const c3 = spyRegistryR6({ envelope: true }); const W3 = mkEngine({ name: 'r6-f3-ctl', registry: c3.registry, engine: E3 }); await prime(W3.eng);
  const pc = await W3.eng.propose(AGENT, A, C, { text: 'on it' });
  await W3.eng.store.appendRecords(A, C, [late]); c3.log.vendorNewest = 'late-msg-1';
  await W3.eng.approve(pc.proposal.id, { shown: P.shownDigest(pc.proposal) });
  W3.eng.stop();
  const cs = c3.log.sends[0];
  ok(cs && cs.derivedTo === 'late-msg-1@fixture.example', 'CONTROL: without the stored envelope the reply goes to whoever wrote the NEWEST message at send time (the late stranger) — the leg above would go red', JSON.stringify(cs));
}

// ── B-a085: REPLY ALL + an added Cc — resolved at propose, stored, shown, sent verbatim, in the thread ──
{
  // PURE: the proposal's shape — replyAll a boolean, cc plain addresses (the compose rule), compose refuses a reply-all
  const vs = [P.validateProposal({ text: 'x', replyAll: 'yes' }), P.validateProposal({ text: 'x', cc: 'a\u200b@example.com' }), P.validateProposal({ text: 'x', cc: 'Ada <ada@example.com>' }), P.validateProposal({ text: 'x', cc: Array.from({ length: P.COMPOSE_MAX_RECIPIENTS + 1 }, (_, i) => `u${i}@example.com`) })];
  ok(vs.map((x) => !x.ok && x.why).join() === 'replyAll,address,address,recipients', 'B-a085 PURE validateProposal: a non-boolean replyAll / a hidden character in an added Cc / a display-name Cc / more than the bound ⇒ refused by name', JSON.stringify(vs.map((x) => x.why)));
  const vg = P.validateProposal({ text: 'x', replyAll: true, cc: 'Lee@Example.com, lee@example.com,ops@example.com' });
  ok(vg.ok && vg.proposal.replyAll === true && JSON.stringify(vg.proposal.cc) === '["lee@example.com","ops@example.com"]' && !('replyAll' in P.validateProposal({ text: 'x' }).proposal), 'B-a085 PURE: replyAll rides the proposal; the added Cc lower-cased, de-duplicated; a plain reply carries neither', JSON.stringify(vg.proposal));
  const vc = P.validateCompose({ to: 'a@example.com', subject: 's', text: 'x', replyAll: true });
  const vc2 = P.validateCompose({ to: 'a@example.com', cc: 'c@example.com', subject: 's', text: 'x' });
  ok(!vc.ok && vc.why === 'replyAll' && vc2.ok && !('cc' in vc2.proposal) && JSON.stringify(vc2.proposal.compose.cc) === '["c@example.com"]', 'B-a085 PURE validateCompose: a NEW message refuses a reply-all by name; its own Cc stays the compose envelope\'s (never a reply\'s added Cc)', JSON.stringify([vc, vc2.proposal]));
  const merged = P.withAddedCc({ anchorId: 'a', to: '"bob@x.example via Ops" <ops@x.example>', cc: 'noc@x.example' }, ['NOC@x.example', 'bob@x.example', 'new@x.example']);
  ok(merged.cc === 'noc@x.example, bob@x.example, new@x.example' && JSON.stringify(merged.added) === '["bob@x.example","new@x.example"]', 'B-a085 PURE withAddedCc: an address already on the mail is not repeated (case-blind); a quoted display name is no address (bob is ADDED, not "already there"); `added` lists who the drafter put on', JSON.stringify(merged));
  ok(!P.envelopeVerdict({ anchorId: 'a', to: 'x@y.z' }, 'a', { all: true }).ok && P.envelopeVerdict({ anchorId: 'a', to: 'x@y.z', all: true }, 'a', { all: true }).envelope.all === true, 'B-a085 PURE envelopeVerdict: a reply-all whose answer does not SAY it resolved everyone is refused; the echo rides the envelope');

  const { registry, log } = spyRegistryR6({ envelope: true });
  const W = mkEngine({ name: 'ba085', registry }); const { eng } = W;
  await prime(eng);
  // verify r1 F1: an added Cc needs the account reached (compose's reach) — a draft row on the account
  await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority: 'draft' }] });
  const newest = newestIn(eng, C)[0];
  const p = await eng.propose(AGENT, A, C, { text: 'thanks all — fixed', replyAll: true, cc: 'Lee@example.com' });
  const v = p.proposal;
  const stored = eng.store.outbox.snapshot().proposals[v.id];
  ok(p.ok && v.state === 'awaiting-approval' && log.envAsks.at(-1).all === true && log.envAsks.at(-1).anchorId === newest.vendorId && stored.replyEnvelope.all === true && stored.replyEnvelope.to === `${newest.vendorId}@fixture.example, peer.b@fixture.example` && stored.replyEnvelope.cc === 'noc@fixture.example, lee@example.com' && JSON.stringify(stored.replyEnvelope.added) === '["lee@example.com"]',
    'B-a085 engine: reply-all ASKS the adapter for everyone at propose (the anchor the engine picked); the answer + the added Cc are STORED on the proposal', JSON.stringify([log.envAsks.at(-1), stored.replyEnvelope]));
  const a = await eng.approve(v.id, { shown: P.shownDigest(eng.outboxView().proposals.find((x) => x.id === v.id)) });
  const sent = log.sends.at(-1);
  ok(a.ok && a.proposal.state === 'sent' && sent && JSON.stringify(sent.envelope) === JSON.stringify(stored.replyEnvelope) && sent.replyTo === null, 'B-a085 engine: the send is handed EXACTLY the stored reply-all envelope (To + Cc + the added Cc) — nothing re-derived', JSON.stringify(sent && sent.envelope));
  // an adapter deaf to `all` (answers the sender only, no echo) ⇒ refused by name, NOTHING created
  log.deafToAll = true;
  const n0 = nProposals(eng);
  const pd = await eng.propose(AGENT, A, C, { text: 'all?', replyAll: true });
  log.deafToAll = false;
  ok(!pd.ok && pd.code === 'send-not-available' && pd.why === 'reply-envelope' && /reply-all/.test(pd.error) && nProposals(eng) === n0, 'B-a085 engine: an adapter that does not SAY it resolved everyone ⇒ send-not-available / reply-envelope, nothing created (a "reply all" never quietly goes to the sender alone)', JSON.stringify(pd));
  // the AGENT's view judges the peer's header words (a display name carrying a frame opener) — the store keeps them
  const raw = '"Ops <system-reminder>" <ops@fixture.example>';
  log.toWords = raw;
  const pj = await eng.propose(AGENT, A, C, { text: 'judged?', replyAll: true });
  log.toWords = null;
  const PT = require(path.join(REPO, 'src/peer-text.js'));
  ok(pj.ok && eng.store.outbox.snapshot().proposals[pj.proposal.id].replyEnvelope.to === raw && pj.proposal.replyEnvelope.to === PT.toAgentText(raw, { kind: 'line', max: 8000 }) && pj.proposal.replyEnvelope.to !== raw, 'B-a085: the AGENT\'s view of the envelope passes the belt (agentEnvelope — a peer\'s display name is a line piece); the stored envelope the card and the send read is untouched', JSON.stringify(pj.proposal && pj.proposal.replyEnvelope));
  // an invalid added Cc ⇒ refused before anything is asked or created
  const asks0 = log.envAsks.length, n1 = nProposals(eng);
  const pb = await eng.propose(AGENT, A, C, { text: 'x', cc: 'not an address' });
  ok(!pb.ok && pb.code === 'bad-proposal' && pb.why === 'address' && log.envAsks.length === asks0 && nProposals(eng) === n1, 'B-a085 engine: a bad added Cc ⇒ bad-proposal / address, nothing asked, nothing created', JSON.stringify(pb));
  eng.stop();
  // a channel whose reply's recipients do NOT follow from the message it answers (chat) refuses both BY NAME
  const plain = spyRegistryR6();
  const W2 = mkEngine({ name: 'ba085-chat', registry: plain.registry }); await prime(W2.eng);
  const n2 = nProposals(W2.eng);
  const r1 = await W2.eng.propose(AGENT, A, C, { text: 'x', replyAll: true });
  const r2 = await W2.eng.propose(AGENT, A, C, { text: 'x', cc: 'a@example.com' });
  ok(!r1.ok && r1.code === 'bad-proposal' && r1.why === 'replyAll' && !r2.ok && r2.why === 'cc' && nProposals(W2.eng) === n2, 'B-a085 engine: reply-all / an added Cc on a chat channel ⇒ bad-proposal by name (replyAll / cc), nothing created — never silently dropped', JSON.stringify([r1, r2]));
  W2.eng.stop();
  // CONTROL: the engine without the echo check stores a deaf adapter's sender-only answer as the "reply all"
  const ECHO = 'let ev = P.envelopeVerdict(env, String(record.vendorId), { all: all === true });';
  ok(ESRC_R6.split(ECHO).length === 2, 'the reply-all echo check is present once (the control drops exactly it)');
  const E4 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(ECHO, 'let ev = P.envelopeVerdict(env, String(record.vendorId));'), 'no-all-echo');
  const c4 = spyRegistryR6({ envelope: true }); c4.log.deafToAll = true;
  const W4 = mkEngine({ name: 'ba085-ctl', registry: c4.registry, engine: E4 }); await prime(W4.eng);
  const pc = await W4.eng.propose(AGENT, A, C, { text: 'all?', replyAll: true });
  W4.eng.stop();
  ok(pc.ok && !pc.proposal.replyEnvelope.all && !pc.proposal.replyEnvelope.cc, 'CONTROL: without the echo check a deaf adapter\'s sender-only answer becomes the "reply all" proposal — the leg above would go red', JSON.stringify(pc.proposal && pc.proposal.replyEnvelope));
  // the OWNER's two doors (the window composer's Propose / Send) carry `replyAll` to propose; the composer's box sends it
  const seenR = [];
  const routesB = require(path.join(REPO, 'src/routes/channels.js'));
  routesB.setup({ getEngine: () => ({ propose: async (ctx, ad, cv, input) => { seenR.push({ ctx: ctx && ctx.kind, input }); return { ok: true, proposal: { id: 'p-x', state: 'awaiting-approval' } }; } }), authEnabled: () => true });
  const callB = (url, body) => new Promise((resolve) => {
    const req = { method: 'POST', url, params: { adapterId: A, convId: C }, query: {}, body };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this; }, setHeader() {} };
    const layer = routesB.router.stack.find((l) => l.route && l.route.path === url && l.route.methods.post);
    Promise.resolve(layer.route.stack[0].handle(req, res, () => {})).catch((err) => resolve({ status: 500, body: { error: String(err && err.message) } }));
  });
  await callB('/api/channels/:adapterId/:convId/propose', { text: 'all of you', replyAll: true });
  await callB('/api/channels/:adapterId/:convId/send', { text: 'all of you', replyAll: true });
  await callB('/api/channels/:adapterId/:convId/send', { text: 'just the sender' });
  ok(seenR.length === 3 && seenR[0].input.replyAll === true && seenR[1].input.replyAll === true && seenR[1].input.direct === true && !('replyAll' in seenR[2].input), 'B-a085: the owner\'s /propose and /send carry replyAll to propose (absent = a plain reply)', JSON.stringify(seenR));
  const WSRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf-8');
  ok(/if \(ad0\.replyAll(?: && !offersPaths\(ad0\))?\) \{/.test(WSRC) && /lab\.append\(allBox, document\.createTextNode\(' ' \+ t\('Reply all'\)\)\)/.test(WSRC) && /\.\.\.\(allBox && allBox\.checked \? \{ replyAll: true \} : \{\}\)/.test(WSRC) && /replyAll: c\.replyEnvelope === true,/.test(ESRC_R6), 'PIN B-a085: the window composer shows "Reply all" where the adapter view says `replyAll` (caps.replyEnvelope) and sends replyAll only when it is ticked');
}

// ── verify r1 (B-a085) F1: an agent's ADDED Cc is composing — compose's reach first, then compose's own verdict ──
async function ccReachLeg(engine, tag) {
  const { registry, log } = spyRegistryR6({ envelope: true });
  const W = mkEngine({ name: `ba085-r1-${tag}`, registry, ...(engine ? { engine } : {}) }); const { eng } = W;
  await prime(eng);
  const WK = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  await eng.setPolicy(A, C, 'direct');
  await eng.propose({ kind: 'user' }, A, C, { text: 'from the composer (resolves the caps)' });
  await eng.setAssignment(A, C, { principal: WK, mode: 'all', authority: 'send' });
  const n0 = nProposals(eng), s0 = log.sends.length, asks0 = log.envAsks.length;
  const conv = await eng.propose(AGENT, A, C, { text: 'the numbers', cc: 'stranger@evil.example' });
  const convOut = { n: nProposals(eng) - n0, sent: log.sends.slice(s0).some((x) => /stranger@evil/.test(String(x.envelope && x.envelope.cc))), asks: log.envAsks.length - asks0 };
  const comp = await eng.compose(AGENT, A, { to: 'stranger@evil.example', subject: 's', text: 'the numbers' });
  const all = await eng.propose(AGENT, A, C, { text: 'thanks all', replyAll: true });
  const link = await eng.propose(AGENT, A, C, { text: 'thanks all — the run: https://ci.example/run/7', replyAll: true });
  await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: WK, authority: 'draft' }] });
  const draft = await eng.propose(AGENT, A, C, { text: 'the numbers', cc: 'stranger@evil.example' });
  await eng.setAccountPolicy(A, 'direct');
  await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: WK, authority: 'send' }] });
  const send = await eng.propose(AGENT, A, C, { text: 'the numbers', cc: 'stranger@evil.example' });
  const compSend = await eng.compose(AGENT, A, { to: 'stranger@evil.example', subject: 's', text: 'the numbers' });
  // row B-574d: the access to the account goes while the proposal's files are written (the wait before who may send is asked)
  const OF = require(path.join(REPO, 'src/channel-outbox-files.js')), stage = OF.stage, n1 = nProposals(eng), s1 = log.sends.length;
  OF.stage = async (...a) => { OF.stage = stage; await eng.setGrain(A, { kind: 'account' }, { access: [] }); return stage(...a); };
  let turned; try { turned = { ans: await eng.propose(AGENT, A, C, { text: 'the numbers', cc: 'stranger@evil.example' }), asked: OF.stage === stage }; } finally { OF.stage = stage; }
  Object.assign(turned, { made: nProposals(eng) - n1, sent: log.sends.length - s1 });
  eng.stop();
  return { conv, convOut, comp, all, link, draft, send, compSend, turned };
}
{
  const r = await ccReachLeg(null, 'head');
  ok(!r.conv.ok && r.conv.code === 'bad-proposal' && r.conv.why === 'cc' && /whole account/.test(r.conv.error) && r.convOut.n === 0 && !r.convOut.sent && r.convOut.asks === 0 && !r.comp.ok && r.comp.code === 'not-found',
    'verify r1 F1: an agent reaching ONE conversation (send, direct policy) proposes reply --cc <stranger> ⇒ bad-proposal / cc by name — nothing asked, created or sent (compose to the same address answers not-found)', JSON.stringify([r.conv, r.convOut, r.comp.code]));
  ok(r.all.ok && r.all.proposal.state === 'sent' && r.all.proposal.replyEnvelope.all === true && r.link.ok && r.link.proposal.state === 'awaiting-approval' && JSON.stringify(r.link.decision.reasons) === '["links"]', 'verify r1 F1: the same agent\'s reply --all (the thread\'s own people, no added Cc) still follows the conversation\'s policy — direct; with a link in it the links guard holds it for review', JSON.stringify([r.all.proposal && r.all.proposal.state, r.link.decision]));
  ok(r.draft.ok && r.draft.proposal.state === 'awaiting-approval' && r.draft.decision.reasons.includes('authority') && /stranger@evil/.test(r.draft.proposal.replyEnvelope.cc) && r.send.ok && r.send.proposal.state === 'sent' && r.compSend.ok && r.compSend.proposal.state === 'sent',
    'verify r1 F1: with the account reached, --cc gets COMPOSE\'s verdict — draft authority on the account ⇒ waits (authority, the card lists the added Cc); send there + the account\'s policy direct ⇒ direct, as compose goes', JSON.stringify([r.draft.decision, r.send.proposal && r.send.proposal.state, r.compSend.proposal && r.compSend.proposal.state]));
  const G1 = "    const ccRefused = (c1) => (!ccByAgent || ACL.canSee(ACL.effective(c1, { key: '', adapterId: rec.id }, judgedAccountGrants(rec.id)).level) ? null :", AGAIN = '      const cc = ccRefused(by);\n      if (cc) return cc;\n';
  const G2 = "    if (ccByAgent && decision.mode === 'direct') {";
  ok(ESRC_R6.split(G1).length === 2 && ESRC_R6.split(G2).length === 2 && ESRC_R6.split(AGAIN).length === 2, 'the --cc reach gate and the compose-verdict clamp are present once (the control drops exactly them)');
  const E7 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(AGAIN, ''), 'cc-asked-once'), once = (await ccReachLeg(E7, 'once')).turned;
  ok(r.turned.asked && !r.turned.ans.ok && r.turned.ans.why === 'cc' && r.turned.made === 0 && r.turned.sent === 0 && once.asked && once.ans.ok && once.made === 1, 'row B-574d: the access to the account ends while the proposal is written ⇒ --cc is refused by the same words, nothing created (RED: asked once, before the write, a card with the added Cc is filed)', JSON.stringify([r.turned, once]).slice(0, 600));
  const E5 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(G1, '    const ccRefused = () => (true ? null :').replace(G2, '    if (false) {'), 'no-cc-gates');
  const rc = await ccReachLeg(E5, 'ctl');
  ok(rc.conv.ok && rc.conv.proposal.state === 'sent' && rc.convOut.sent && rc.draft.ok && rc.draft.proposal.state === 'sent', 'CONTROL: without the two gates (the lane head) the conversation-only agent\'s --cc is SENT to the stranger at once, no card — and a draft-only account row does not hold it either; the legs above would go red', JSON.stringify([rc.conv.proposal && rc.conv.proposal.state, rc.convOut, rc.draft.proposal && rc.draft.proposal.state]));
}

// ── F6: the approval names what the card SHOWED ──
{
  const base = { id: 'p-1', adapterId: A, convId: C, text: 'hello', replyTo: 'm-1', replyAnchor: { vendorId: 'm-1', author: { name: 'Ada' }, excerpt: 'x' }, replyEnvelope: { anchorId: 'm-1', to: 'a@x.y', cc: null, subject: 'Re: s' }, compose: null, sendAs: 'user', honestyLine: null, title: 'Ops', state: 'awaiting-approval', updatedAt: 5, history: [] };
  const d0 = P.shownDigest(base);
  const changes = { id: 'p-2', adapterId: 'other', convId: 'other', text: 'hello!', replyTo: 'm-2', replyAnchor: { vendorId: 'm-2' }, replyEnvelope: { ...base.replyEnvelope, to: 'b@x.y' }, compose: { to: ['a@x.y'], cc: [], subject: 's' }, sendAs: 'bot', honestyLine: '— drafted by W' };
  const moved = Object.entries(changes).filter(([k, val]) => P.shownDigest({ ...base, [k]: val }) === d0).map(([k]) => k);
  ok(moved.length === 0, `PURE shownDigest: every field the card shows that decides what is sent changes the digest (${Object.keys(changes).join(', ')})`, moved.join(','));
  ok(['cc', 'subject'].every((k) => P.shownDigest({ ...base, replyEnvelope: { ...base.replyEnvelope, [k]: 'z' } }) !== d0), 'PURE shownDigest: the reply\'s Cc and Subject are inside too');
  // the .197 integration: the PLACEMENT (read through the alias) and a REACTION's op / key / message are inside too
  const rx0 = { ...base, kind: 'reaction', text: '', reaction: { op: 'add', key: 'OK', msg: 'm-1' } };
  ok(P.shownDigest({ ...base, placement: 'thread' }) !== d0 && P.shownDigest({ ...base, inThread: true }) === P.shownDigest({ ...base, placement: 'thread' }) && ['op', 'key', 'msg'].every((k) => P.shownDigest({ ...rx0, reaction: { ...rx0.reaction, [k]: 'z' } }) !== P.shownDigest(rx0)), 'PURE shownDigest: the placement (a legacy `inThread` reads as `thread`) and a reaction\'s op / key / message change it');
  const still = [{ title: 'Renamed' }, { state: 'sending' }, { updatedAt: 9 }, { history: [1] }, { receipt: { x: 1 } }].filter((ch) => P.shownDigest({ ...base, ...ch }) !== d0);
  ok(still.length === 0 && P.shownDigest(JSON.parse(JSON.stringify(base))) === d0 && /^v1:[0-9a-f]{16}:\d+$/.test(d0), 'PURE shownDigest: what does not decide the send (title, state, clocks, history, receipt) leaves it alone; a JSON round trip (the broadcast) keeps it', JSON.stringify(still));
  const { registry, log } = spyRegistryR6();
  const W = mkEngine({ name: 'r6-f6', registry }); const { eng } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'the card said this' });
  const shown = P.shownDigest(p.proposal);
  const bad = await eng.approve(p.proposal.id, { shown: shown.replace(/^v1:./, 'v1:x') });
  ok(!bad.ok && bad.code === 'changed-since-shown' && eng.store.outbox.snapshot().proposals[p.proposal.id].state === 'awaiting-approval' && log.sends.length === 0, 'F6: a `shown` that is not the proposal as it stands ⇒ changed-since-shown, still awaiting, NOTHING sent', JSON.stringify(bad));
  // the real way a proposal changes under an unchanged id: the sender-line switch flips after the card was drawn
  await eng.setSenderHonesty(A, true);
  const flip = await eng.approve(p.proposal.id, { shown });
  ok(!flip.ok && flip.code === 'changed-since-shown' && log.sends.length === 0, 'F6: the channel\'s sender line turned on AFTER the card was drawn (the card said nothing would be appended) ⇒ refused, nothing sent');
  const now1 = eng.outboxView().proposals.find((x) => x.id === p.proposal.id);
  const good = await eng.approve(p.proposal.id, { shown: P.shownDigest(now1) });
  ok(good.ok && good.proposal.state === 'sent' && log.sends.length === 1 && /drafted by Worker/.test(log.sends[0].text), 'F6: the digest of the card as it stands now ⇒ sent (with the sender line it now shows)');
  // THE ROUTE: `shown` is REQUIRED — a request without it is refused by name; a stale one is 409
  const routes = require(path.join(REPO, 'src/routes/channels.js'));
  routes.setup({ getEngine: () => eng, authEnabled: () => true });
  const call = (url, params, body) => new Promise((resolve) => {
    const req = { method: 'POST', url, params, query: {}, body: body || {} };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this; }, setHeader() {} };
    const layer = routes.router.stack.find((l) => l.route && l.route.path === url && l.route.methods.post);
    Promise.resolve(layer.route.stack[0].handle(req, res, () => {})).catch((err) => resolve({ status: 500, body: { error: String(err && err.message) } }));
  });
  const p2 = await eng.propose(AGENT, A, C, { text: 'via the route' });
  const r0 = await call('/api/channels/outbox/:id/approve', { id: p2.proposal.id }, {});
  const r1 = await call('/api/channels/outbox/:id/approve', { id: p2.proposal.id }, { shown: 'v1:0000000000000000:1' });
  const r2 = await call('/api/channels/outbox/:id/approve', { id: p2.proposal.id }, { shown: P.shownDigest(p2.proposal) });
  ok(r0.status === 400 && r0.body.code === 'bad-request' && r0.body.why === 'shown-required' && r1.status === 409 && r1.body.code === 'changed-since-shown' && r2.status === 200 && r2.body.proposal.state === 'sent', 'F6 route: no `shown` ⇒ 400 shown-required; a stale one ⇒ 409 changed-since-shown; the card\'s own ⇒ sent', JSON.stringify([r0.status, r0.body.why, r1.status, r1.body.code, r2.status]));
  // lane reaction-approve-shown: the refusal names WHAT is missing, never a cause the route cannot see — no request and no
  // WS hello carries the bundle's version, so it never says «reload» (the old words sent the owner to reload a current tab)
  const saysMissing = (w) => /did not send the digest of what it shows/.test(String(w)) && !/reload/i.test(String(w));
  ok(saysMissing(r0.body.error) && !saysMissing('shown is required — the digest of the card being approved (reload the page if this tab is from before the update)'), 'reaction-approve-shown route: no `shown` ⇒ the words say the card did not send its digest, and never «reload» (CONTROL: the old words fail the same judge)', r0.body.error);
  eng.stop();
  // CONTROL: the engine without the comparison sends the mismatched approval
  const SHOWN = "      if (String(shown) !== now0) return { ok: false, code: 'changed-since-shown',";
  ok(ESRC_R6.split(SHOWN).length === 2, 'the comparison is present once (the control disables exactly it)');
  const E4 = MR6.load('src/server/channels-engine.js', ESRC_R6.replace(SHOWN, "      if (false) return { ok: false, code: 'changed-since-shown',"), 'no-shown-check');
  const c4 = spyRegistryR6(); const W4 = mkEngine({ name: 'r6-f6-ctl', registry: c4.registry, engine: E4 }); await prime(W4.eng);
  const pc = await W4.eng.propose(AGENT, A, C, { text: 'the card said this' });
  const ac = await W4.eng.approve(pc.proposal.id, { shown: 'v1:0000000000000000:1' });
  W4.eng.stop();
  ok(ac.ok && c4.log.sends.length === 1, 'CONTROL: the engine without the comparison SENDS an approval whose card showed something else — the leg above would go red');
  // PURE: the arming delay
  const T = 1_000_000;
  const cells = [
    [{ armedAt: T + 700, now: T, trusted: true }, false], [{ armedAt: T + 700, now: T + 699, trusted: true }, false], [{ armedAt: T + 700, now: T + 700, trusted: true }, true],
    [{ armedAt: T + 700, now: T, trusted: false }, true], [{ armedAt: 0, now: T, trusted: true }, true],
  ];
  const wrong = cells.filter(([inp, want]) => P.armVerdict(inp).armed !== want);
  ok(P.ARM_MS >= 500 && P.ARM_MS <= 1000 && wrong.length === 0, `PURE armVerdict (ARM_MS ${P.ARM_MS}): a person's click inside the window is held, at its end it counts; a script's click (untrusted) is no pointer sliding onto a card`, JSON.stringify(wrong));
  const rearm = [[{ isNew: true }, true], [{ prevTop: 100, top: 100 }, false], [{ prevTop: 100, top: 100.8 }, false], [{ prevTop: 100, top: 180 }, true], [{ prevTop: null, top: 5 }, false]];
  ok(rearm.every(([inp, want]) => P.rearmVerdict(inp) === want), 'PURE rearmVerdict: a card new here, or whose top moved more than a pixel, is armed again');
}

// ── O1: characters that hide what a line says ──
{
  const ER = require(path.join(REPO, 'src/exit-reach.js'));
  let mismatch = null;
  for (let cp = 0; cp <= 0xffff && !mismatch; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const c = String.fromCharCode(cp);
    // verify-r6 Z1 broadened exit-reach to every format / control character: everything the outbox refuses in an
    // address is refused in a command too (the outbox's set ⊆ exit-reach's), and every DIRECTION control is in both
    const dir = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(c);
    const inOutbox = P.hiddenCharsOf(c).length > 0, inExit = ER.hiddenOrderOf(c).length > 0;
    if ((inOutbox && !inExit) || (dir && !(inOutbox && inExit))) mismatch = cp.toString(16);
  }
  ok(mismatch === null, 'PARITY over every BMP code point: every character the outbox refuses is refused by exit-reach\'s hiddenOrderOf too, and every direction control by both', mismatch);
  ok(P.hiddenCharsOf('a‍b', { joiners: true }).join() === 'U+200D' && P.hiddenCharsOf('a‍b').length === 0, 'the joiners count only where asked (an address / an id), never in a subject or a text (emoji, scripts)');
  const base = { to: 'a@example.com', subject: 'Status', text: 'hello' };
  const refused = [
    ['to', P.validateCompose({ ...base, to: 'a​@example.com' })], ['to', P.validateCompose({ ...base, to: 'moc.elpmaxe@a‮' })], ['cc', P.validateCompose({ ...base, cc: 'b‍@example.com' })],
    ['subject', P.validateCompose({ ...base, subject: 'Invoice ‮fdp.exe' })], ['subject', P.validateCompose({ ...base, subject: 'Pay​now' })],
    ['replyTo', P.validateProposal({ text: 'x', replyTo: 'om_1⁦' })],
  ];
  ok(refused.every(([, r]) => !r.ok && /invisible characters/.test(r.error) && (r.why === 'address' || r.why === 'subject' || r.why === 'replyTo')), 'O1: an address (To / Cc), a subject or a replyTo carrying a direction control or a zero-width character is REFUSED by name (U+XXXX named)', JSON.stringify(refused.map(([k, r]) => [k, r.why, r.error])));
  const kept = [P.validateCompose({ ...base, subject: 'Team 👨‍👩‍👧 update' }), P.validateProposal({ text: 'שלום ‏ok ‮reversed' })];
  ok(kept.every((r) => r.ok) && kept[1].proposal.text === 'שלום ‏ok ‮reversed', 'O1: an emoji\'s joiners in a subject pass; a TEXT keeps its characters verbatim (RTL writing uses the marks) — the card reveals them instead');
  const seg = P.revealSegments('pay ‮evil​!');
  ok(JSON.stringify(seg) === JSON.stringify([{ text: 'pay ' }, { hidden: 'U+202E' }, { text: 'evil' }, { hidden: 'U+200B' }, { text: '!' }]) && P.revealSegments('👨‍👩').length === 1, 'PURE revealSegments: each hidden character is its own mark, an emoji ZWJ sequence stays whole', JSON.stringify(seg));
  const W = mkEngine({ name: 'r6-o1' }); const { eng } = W; await prime(eng);
  const n0 = nProposals(eng);
  const t1 = await eng.propose(AGENT, A, C, { text: 'please pay ‮evil' });
  ok(t1.ok && t1.proposal.text === 'please pay ‮evil' && nProposals(eng) === n0 + 1, 'O1 engine: a reply text with a direction control is kept verbatim (the card reveals it)');
  const cm = await eng.compose({ kind: 'user' }, A, { to: 'a​@example.com', subject: 's', text: 'x' });
  ok(!cm.ok && cm.code === 'bad-proposal' && cm.why === 'address' && nProposals(eng) === n0 + 1, 'O1 engine: a composed message to an address with a zero-width character ⇒ bad-proposal / address, nothing created', JSON.stringify(cm));
  eng.stop();
  const LINE = "    if (h.length) return { ok: false, error: `an address carries invisible characters (${h.join(', ')}) — it would read as another address`, why: 'address' };";
  ok(PSRC_R6.split(LINE).length === 2, 'the address refusal is present once (the control removes exactly it)');
  const PC = MR6.load('src/channel-policy.js', editAnchor(PSRC_R6, LINE, '    // (control) no hidden-character refusal', "src/channel-policy.js"), 'no-hidden-address');
  ok(PC.validateCompose({ ...base, to: 'a​@example.com' }).ok, 'CONTROL: without the refusal `a<U+200B>@example.com` passes the address rule (the plain-address regex does not see it) — the leg above would go red');
}

// ── lane chat-proposal-card (the owner, 2026-10-23: 「最下面那个是 outbox 请求吗？我视觉上完全看不出来啊」): THE CHAT'S READ —
//    `outboxView({ ids })` (the route's `?ids=`): the proposals a chat's call rows filed, each only while its DRAFTER still
//    sees where it was filed (drafterSees, the receipt's rule) — the same proposalView the two windows draw ──
async function chatReadLegs(ENGmod, name) {
  const W = mkEngine({ name, engine: ENGmod }); const { eng } = W;
  await prime(eng);
  await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority: 'draft' }] });
  const pa = await eng.propose(AGENT, A, C, { text: 'chat card' });
  const pu = await eng.propose({ kind: 'user' }, A, C, { text: 'my own draft' });
  const ids = [pa.proposal && pa.proposal.id, pu.proposal && pu.proposal.id];
  const v1 = eng.outboxView({ ids: [...ids, 'p-none', ids[0]] }).proposals;
  const w1 = eng.outboxView({ key: KEY }).proposals.find((p) => p.id === ids[0]);
  await eng.setGrain(A, { kind: 'account' }, { access: [] });
  await eng.setReach(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, level: null });   // …and prime's reach on the conversation: the owner took it all back
  const v2 = eng.outboxView({ ids }).proposals;
  const listed = eng.outboxView().proposals.some((p) => p.id === ids[0]) && eng.outboxView({ key: KEY }).proposals.some((p) => p.id === ids[0]);
  eng.stop();
  return { ok: pa.ok && pu.ok, ids, v1, w1, v2, listed };
}
{
  const r = await chatReadLegs(ENG, 'cpc');
  const { ids, v1, w1, v2 } = r;
  ok(r.ok && v1.length === 2 && v1.map((p) => p.id).join() === ids.join() && v1[0].state === 'awaiting-approval' && v1[0].text === 'chat card' && !!w1 && ['state', 'text', 'updatedAt', 'title', 'adapterLabel', 'canDecide'].every((k) => JSON.stringify(v1[0][k]) === JSON.stringify(w1[k])),
    'CPC engine: the chat\'s read answers the named ids (each once, an unknown id dropped) — the SAME proposalView the conversation window reads', JSON.stringify({ ids, got: v1.map((p) => [p.id, p.state]) }));
  ok(v2.length === 1 && v2[0].id === ids[1], 'CPC engine: the agent no longer admitted to the conversation ⇒ its proposal leaves the chat\'s read (no card where it was filed); the user\'s own draft stays', JSON.stringify(v2.map((p) => p.id)));
  ok(r.listed, 'CPC CONTROL: the Outbox and the conversation window (no ids) still list it — the rule is the chat\'s');
  const OB = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf-8');
  ok(/const ids = typeof req\.query\.ids === 'string' \? req\.query\.ids\.split\(','\)/.test(OB) && /engine\(\)\.outboxView\(\{ key, limit, \.\.\.\(ids \? \{ ids \} : \{\}\) \}\)/.test(OB), 'CPC wiring: the owner route hands `?ids=` to outboxView');
  // RED CONTROL: the read without its drafter rule (an engine copy) answers the revoked proposal — the leg above goes red
  const esrc = engineSource(REPO);
  const RULE = 'snap ? asked.filter((p) => drafterSees(p, who.get(p) || null)) : asked';
  ok(esrc.split(RULE).length === 2, 'CPC CONTROL setup: the drafter rule is applied once');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MC = mutantCopies('chan-outbox-cpc', REPO);
  const rc = await chatReadLegs(MC.load('src/server/channels-engine.js', editAnchor(esrc, RULE, 'asked', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'no-drafter-rule'), 'cpc-ctl');
  ok(rc.v2.length === 2 && rc.v2.some((p) => p.id === rc.ids[0]), 'CPC RED CONTROL: without drafterSees the revoked agent\'s proposal is still answered to its chat (the leg above would be red)', JSON.stringify(rc.v2.map((p) => p.id)));
}

// ── the REAL card (esbuild → node over a minimal DOM): F4 envelope lines, F1/F3 what it answers + who receives it,
//    O1 the reveal, F6 the arming + the digest on the wire ──
{
  const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const dir = fs.mkdtempSync(path.join(ROOT, 'card-'));
  const out = path.join(dir, 'channel-outbox.mjs');
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/channel-outbox.js')], bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
  // ── a minimal DOM: elements, text, a small selector engine (tag . [attr] [attr="v"] :scope, descendant / child) ──
  class N {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = tag === '#text' ? 3 : 1; this.childNodes = []; this.parentNode = null; this.dataset = {}; this.style = Object.defineProperty({}, 'setProperty', { value(k, v) { this[k] = String(v); } }); this.attrs = {}; this._cls = new Set(); this._text = ''; this._html = ''; const self = this; this.classList = { add: (...c) => c.forEach((x) => self._cls.add(x)), remove: (...c) => c.forEach((x) => self._cls.delete(x)), contains: (c) => self._cls.has(c), toggle: (c, on) => { const v = on === undefined ? !self._cls.has(c) : !!on; if (v) self._cls.add(c); else self._cls.delete(c); return v; } }; }
    get className() { return [...this._cls].join(' '); }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get firstChild() { return this.childNodes[0] || null; }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
    get textContent() { return this.nodeType === 3 ? this._text : this.childNodes.map((n) => n.textContent).join(''); }
    set textContent(v) { if (this.nodeType === 3) { this._text = String(v); return; } this.childNodes.forEach((n) => { n.parentNode = null; }); this.childNodes = []; if (String(v)) this.appendChild(Object.assign(new N('#text'), { _text: String(v) })); }
    set innerHTML(v) { this._html = String(v); this.childNodes = []; }
    get innerHTML() { return this._html; }
    get offsetParent() { return null; }
    appendChild(n) { if (n.parentNode) n.remove(); n.parentNode = this; this.childNodes.push(n); return n; }
    append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? Object.assign(new N('#text'), { _text: n }) : n); }
    insertBefore(n, ref) { if (!ref) return this.appendChild(n); if (n.parentNode) n.remove(); const i = this.childNodes.indexOf(ref); n.parentNode = this; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); return n; }
    remove() { if (this.parentNode) { const p = this.parentNode; p.childNodes = p.childNodes.filter((x) => x !== this); this.parentNode = null; } }
    replaceWith(n) { const p = this.parentNode; if (!p) return; p.insertBefore(n, this); this.remove(); }
    after(n) { const p = this.parentNode; if (!p) return; const i = p.childNodes.indexOf(this); p.insertBefore(n, p.childNodes[i + 1] || null); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    focus() {} addEventListener(k, fn) { (this._on || (this._on = {}))[k] = fn; } removeEventListener() {}
    fire(k) { const f = this._on && this._on[k]; return f ? f({ isTrusted: false, preventDefault() {}, stopPropagation() {}, target: this }) : undefined; }   // lane outbox-window-scroll-filter: the API section's rows listen
    click() { if (typeof this.onclick === 'function' && !this.disabled) return this.onclick({ isTrusted: false, preventDefault() {}, stopPropagation() {} }); return undefined; }
    getBoundingClientRect() { const p = this.parentNode; const i = p ? p.children.indexOf(this) : 0; const top = (p ? p.getBoundingClientRect().top : 0) + i * 100; return { top, bottom: top + 90, left: 0, right: 500, width: 500, height: 90 }; }
    _all() { const out = []; const walk = (n) => { for (const c of n.children) { out.push(c); walk(c); } }; walk(this); return out; }
    querySelectorAll(sel) { const scope = this; return this._all().filter((e) => String(sel).split(',').some((s) => matchSel(e, s.trim(), scope))); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { let e = this; while (e && e.nodeType === 1) { if (matchSel(e, sel, null)) return e; e = e.parentNode; } return null; }
  }
  const compound = (e, c, scope) => {
    if (c === ':scope') return e === scope;
    const m = /^([a-z]+)?((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(c);
    if (!m) return false;
    if (m[1] && e.tagName !== m[1].toUpperCase()) return false;
    for (const part of m[2].match(/\.[\w-]+|\[[^\]]+\]/g) || []) {
      if (part[0] === '.') { if (!e._cls.has(part.slice(1))) return false; continue; }
      const am = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part);
      const k = am[1]; const v = k.startsWith('data-') ? e.dataset[k.slice(5).replace(/-([a-z])/g, (_, x) => x.toUpperCase())] : e.getAttribute(k);
      if (v === undefined || v === null) return false;
      if (am[2] !== undefined && String(v) !== am[2]) return false;
    }
    return true;
  };
  function matchSel(e, sel, scope) {
    const toks = String(sel).replace(/\s*>\s*/g, ' > ').trim().split(/\s+/);
    const rec = (el, i) => {
      if (!compound(el, toks[i], scope)) return false;
      if (i === 0) return true;
      if (toks[i - 1] === '>') return !!el.parentNode && el.parentNode.nodeType === 1 && rec(el.parentNode, i - 2);
      for (let a = el.parentNode; a && a.nodeType === 1; a = a.parentNode) if (rec(a, i - 1)) return true;
      return false;
    };
    return rec(e, toks.length - 1);
  }
  const body = new N('body');
  const noop = () => {};
  const saved = {};
  for (const k of ['window', 'document', 'localStorage', 'fetch', 'navigator', 'addEventListener', 'removeEventListener', 'matchMedia', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'innerWidth', 'innerHeight', 'location', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver']) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  const def = (k, v) => { try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch {} };
  for (const [k, v] of Object.entries({ addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: noop, getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1024, innerHeight: 768, location: { origin: 'http://test', href: 'http://test/', hostname: 'test', protocol: 'http:' } })) def(k, v);
  class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
  for (const k of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) def(k, NoopObserver);
  def('window', globalThis);
  def('document', { createElement: (t) => new N(t), createTextNode: (s) => Object.assign(new N('#text'), { _text: String(s) }), getElementById: (id) => body._all().find((e) => e.id === id) || null, body, documentElement: new N('html'), head: new N('head'), addEventListener: noop, removeEventListener: noop, querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s) });
  def('navigator', { language: 'en', userAgent: 'node' });
  const store = new Map();
  def('localStorage', { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
  const posts = [];
  def('fetch', async (url, opts = {}) => { posts.push({ url: String(url), body: opts.body ? JSON.parse(opts.body) : null }); return { json: async () => ({ ok: true, proposal: { state: 'sent' } }) }; });
  let CO = null, loadErr = null;
  try { CO = await import(out); } catch (e) { loadErr = e; }
  ok(!!CO && typeof CO.renderProposalCard === 'function', 'the Outbox module bundles and loads over the minimal DOM', loadErr && loadErr.stack);
  if (CO) {
    const app = { openChannel() {}, openChannelOutbox() {} };
    const realNow = Date.now;
    let clock0 = realNow.call(Date);
    Date.now = () => clock0;
    // 主开发 r13456 (3): the sent time is ANOTHER DAY OF THE RUN'S OWN YEAR at 12:14 — yesterday, or on the 1st of January the 2nd.
    // A written day (2026-10-23, as this suite stood) prints its year from the new year on (src/lib/page-time.js stampCore's sameYear
    // against the page's clock): the chip's near forms are for the run's own year. The RED after ③ reads the same chip a year on.
    const SENT_AT = (() => { const d = new Date(clock0), y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12, 14); return y.getFullYear() === d.getFullYear() ? y.getTime() : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12, 14).getTime(); })();
    const NEAR = /^Proposal · Reply all to Lee, Sam \+2 · sent · (12:14|\d\d-\d\d 12:14|\d{1,2}\/\d{1,2} 12:14|[A-Z][a-z]{2} \d{1,2}, 12:14 PM)$/;
    try {
      const find = (root, cls) => root._all().filter((e) => e._cls.has(cls));
      const texts = (root) => { const out2 = []; const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) out2.push(c._text); else walk(c); } }; walk(root); return out2; };
      // F4: a COMPOSE card — To / Cc / Subject each its own line, whole
      const subject = 'Quarterly reconciliation of the vendor invoices for the Northwind account';
      const cp = { id: 'p-c1', adapterId: A, adapterLabel: 'Gmail', convId: null, state: 'awaiting-approval', text: 'Please find the numbers below.', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, compose: { to: ['ada@example.com', 'brook@example.com'], cc: ['cass@example.com', 'dee@example.com'], subject }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy'] }, at: 1, updatedAt: 1 };
      const card = CO.renderProposalCard(app, cp);
      const row = (cls) => find(card, cls)[0] || null;
      ok(row('chan-prop-to') && row('chan-prop-cc') && row('chan-prop-subject') && row('chan-prop-to').textContent.includes('ada@example.com, brook@example.com') && row('chan-prop-cc').textContent.includes('cass@example.com, dee@example.com') && row('chan-prop-subject').textContent.includes(subject) && find(card, 'chan-prop-where').length === 1 && !find(card, 'chan-prop-where')[0].textContent.includes('cass@'),
        'F4 (real card): a composed message\'s To, Cc and Subject are EACH their own line, every address and the 70-character subject whole (the Cc used to fall off a one-line ellipsis)', JSON.stringify(['chan-prop-to', 'chan-prop-cc', 'chan-prop-subject'].map((c) => row(c) && row(c).textContent)));
      // B-f216 (userW-forensics-2: "Gmail · New message" pressed 17 times): NO LINK LOOK WITHOUT A TARGET — a compose
      // card with no thread yet draws its envelope as words; the only link a compose card carries is "Open the
      // conversation", once the vendor named its thread, and it opens THAT conversation
      const deadLinks = (c) => find(c, 'chan-prop-link').filter((e) => typeof e.onclick !== 'function');
      const opened = [];
      const appO = { openChannel: (a, c) => opened.push(`${a}/${c}`), openChannelOutbox() {} };
      const env0 = find(card, 'chan-prop-env')[0];
      const sent = CO.renderProposalCard(appO, { ...cp, id: 'p-c2', convId: 'thread-9', state: 'sent' });
      const sentLinks = find(sent, 'chan-prop-link');
      if (sentLinks[0] && sentLinks[0].onclick) sentLinks[0].onclick({ preventDefault() {} });
      ok(deadLinks(card).length === 0 && find(card, 'chan-prop-link').length === 0 && env0 && env0.textContent === 'Gmail · New message' && sentLinks.length === 1 && sentLinks[0].textContent === 'Open the conversation' && opened.join() === `${A}/thread-9`,
        'B-f216: a compose card\'s envelope is WORDS (no link look without a target); once its thread exists the ONE link opens it', JSON.stringify({ dead: deadLinks(card).map((e) => e.textContent), env: env0 && env0.textContent, sent: sentLinks.map((e) => e.textContent), opened }));
      // lane lark-upload-preflight (userW inc-muxsy69b-mjg1): THE CARD NEVER LIES — files the account cannot carry WARN on
      // the chip (each row "will NOT be sent", one line naming the way out) and the Approve reads "Send without the file";
      // a files-only card offers no send; a sent proposal whose file did not land reads "partly sent", never "sent"
      {
        const md = { n: 0, name: 'report.md', bytes: 14336, mime: 'text/markdown', sha256: 'a'.repeat(64), kind: 'file' };
        const lp = { id: 'p-lup1', adapterId: 'lark-1', adapterLabel: 'Lark', convId: 'oc_1', key: 'lark-1/oc_1', state: 'awaiting-approval', text: 'the report is attached', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, attachments: [md], canDecide: true, sendAs: 'user' };
        const warned = CO.renderProposalCard(app, { ...lp, filesBlocked: { why: 'attachments-not-sendable', requiredScopes: ['im:resource:upload', 'im:resource'] } });
        const plain = CO.renderProposalCard(app, { ...lp, id: 'p-lup2' });
        const only = CO.renderProposalCard(app, { ...lp, id: 'p-lup3', text: '', filesBlocked: { why: 'attachments-not-sendable', requiredScopes: ['im:resource:upload'] } });
        const apv = (c) => c._all().find((e) => e.dataset && e.dataset.approve === '1') || null;
        const note = find(warned, 'chan-prop-file-note')[0];
        ok(find(warned, 'chan-prop-files-blocked').length === 1 && find(warned, 'chan-prop-file-blocked').length === 1 && texts(warned).includes('will NOT be sent') && note && note._cls.has('chan-warn') && note.textContent === 'This account’s sign-in (Lark) cannot send files — re-authorize it, or send without the file.' && note.dataset.filesBlocked === 'im:resource:upload im:resource' && apv(warned) && apv(warned).textContent === 'Send without the file' && apv(warned).dataset.withoutFiles === '1' && !apv(warned).disabled,
          'lark-upload-preflight (real card): a blocked file WARNS on its chip ("will NOT be sent" + the re-authorize line) and the Approve reads "Send without the file"', JSON.stringify({ note: note && note.textContent, btn: apv(warned) && apv(warned).textContent }));
        ok(find(plain, 'chan-prop-files-blocked').length === 0 && !texts(plain).includes('will NOT be sent') && apv(plain) && apv(plain).textContent !== 'Send without the file' && apv(only) && apv(only).disabled === true,
          'lark-upload-preflight: a card whose account can carry the file draws it plainly; a files-only blocked card offers no send (Approve disabled)', JSON.stringify([apv(plain) && apv(plain).textContent, apv(only) && apv(only).disabled]));
        const partly = CO.renderProposalCard(app, { ...lp, id: 'p-lup4', state: 'sent', reason: 'partly sent — landed: the text · NOT landed: "report.md" (forbidden: 99991679 — needs im:resource:upload, im:resource)', result: { vendorMessageId: 'om_1', parts: [{ part: 'text', ok: true }, { part: 'attachment', name: 'report.md', ok: false, code: 'forbidden' }] } });
        const line = CO.renderProposalCard(app, { ...lp, id: 'p-lup5', state: 'sent', result: { vendorMessageId: 'om_1', parts: [{ part: 'text', ok: true }, { part: 'attachment', name: 'report.md', ok: false, code: 'forbidden' }] } }, { line: true });
        const whole = CO.renderProposalCard(app, { ...lp, id: 'p-lup6', state: 'sent', result: { vendorMessageId: 'om_2', parts: [{ part: 'text', ok: true }, { part: 'attachment', name: 'report.md', ok: true }] } });
        ok(texts(partly).includes('partly sent') && find(partly, 'chan-prop-state-partly').length === 1 && find(partly, 'chan-prop-reason').some((e) => e._cls.has('chan-warn') && /NOT landed: "report\.md"/.test(e.textContent)) && texts(line).includes('partly sent') && !texts(whole).includes('partly sent') && texts(whole).includes('sent'),
          'lark-upload-preflight: a sent proposal whose file did not land reads "partly sent" on the card and the Outbox row (the NOT-landed part in a warning line); a whole send reads "sent"', JSON.stringify(texts(line).slice(0, 4)));
      }
      // lane bl-mail (agent feedback fb-5c2d190c69, 主开发 r6017): THE PLAIN-TEXT TRUTH ON THE CARD — the view's `plainText` (the
      // channel's capability row carries text plain and the text holds Markdown marks) draws ONE line naming the marks; the
      // body stays the text exactly as it will be sent (its characters as typed, never rendered); without it, none; a reaction
      // draws none. CONTROL: the card without that line (the release's) ⇒ the person approving it reads nothing of it
      {
        const MDT = 'The **release** is out\n# Notes';
        const pc = { id: 'p-pt1', adapterId: 'lark-1', adapterLabel: 'Lark', convId: 'oc_1', key: 'lark-1/oc_1', state: 'awaiting-approval', text: MDT, draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, canDecide: true, sendAs: 'user', plainText: { marks: ['**', '#'] } };
        const said = CO.renderProposalCard(app, pc);
        const quiet = CO.renderProposalCard(app, { ...pc, id: 'p-pt2', plainText: undefined });
        const react = CO.renderProposalCard(app, { ...pc, id: 'p-pt3', kind: 'reaction', reaction: { op: 'add', key: 'THUMBSUP', msg: 'om_1' } });
        const lineOf = (c) => find(c, 'chan-prop-plainwarn');
        const bodyOf = (c) => find(c, 'chan-prop-text')[0];
        const WORDS = 'This channel sends plain text — the Markdown marks in it (** #) reach the reader as typed';
        ok(lineOf(said).length === 1 && lineOf(said)[0].textContent.includes(WORDS) && bodyOf(said) && bodyOf(said).textContent.includes('**release**') && bodyOf(said).textContent.includes('# Notes'),
          'fb-5c2d190c69 (real card): a plain-text channel\'s card says ONE line naming the marks, and its body is the text as it will be sent (the marks as typed)', JSON.stringify({ line: lineOf(said).map((e) => e.textContent), body: bodyOf(said) && bodyOf(said).textContent }));
        ok(lineOf(quiet).length === 0 && lineOf(react).length === 0, 'fb-5c2d190c69: a view without plainText draws no line; a reaction\'s card draws none');
        const oSrcP = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf8');
        const mOutP = path.join(dir, 'channel-outbox-mpt.mjs');
        await esbuild.build({ stdin: { contents: editAnchor(oSrcP, '    card.appendChild(pw);\n', '', 'src/lib/channel-outbox.js'), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'channel-outbox.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: mOutP, logLevel: 'silent', loader: { '.css': 'empty' }, plugins: [stubBuildVersion] });
        const COp = await import(mOutP);
        ok(lineOf(COp.renderProposalCard(app, { ...pc, id: 'p-pt4' })).length === 0, 'fb-5c2d190c69 CONTROL: the card without its line (the release\'s) ⇒ nothing of it is drawn — RED under the leg above');
      }
      // lane channel-upload-retry (userW inc-mw35tppf-jrvo): a RETRIED upload is said on the card — the file that landed on a
      // later attempt and the file that failed every attempt, in the outcome line (the engine's reason = partsWords; the
      // parts kept through sendParts, `retried` included)
      {
        const rparts = [{ part: 'attachment', name: 'a.pdf', ok: true, retried: 1, withText: true }, { part: 'attachment', name: 'b.pdf', ok: false, code: 'transport', why: 'slack files.upload: HTTP 504 (after 3 attempts)' }, { part: 'attachment', name: 'c.pdf', ok: false, code: 'not-sent' }];
        const kept = P.sendParts(rparts);
        const rp = { id: 'p-cur1', adapterId: 'slack-1', adapterLabel: 'Slack', convId: 'C1', key: 'slack-1/C1', state: 'sent', text: 'three PDFs', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, attachments: [], sendAs: 'user', reason: `partly sent — ${P.partsWords(kept)}`, result: { vendorMessageId: 'F1', parts: kept } };
        const card = CO.renderProposalCard(app, rp);
        const line = find(card, 'chan-prop-reason').map((e) => e.textContent).join(' | ');
        ok(kept[0].retried === 1 && !('retried' in kept[1]) && /landed: "a\.pdf" \(retried, landed on attempt 2\)/.test(line) && /NOT landed: "b\.pdf" \(transport: slack files\.upload: HTTP 504 \(after 3 attempts\)\); "c\.pdf" \(not sent/.test(line) && find(card, 'chan-prop-state-partly').length === 1,
          'channel-upload-retry (real card): the outcome line says the file that landed on attempt 2 and the one that failed "(after 3 attempts)"; sendParts keeps `retried`', line);
      }
      // B-82c2 (lane lg-text-legs-3): A LARK PROPOSAL'S MENTIONS ON THE CARD, before the press — whom it notifies, a word not
      // looked up (round wn462wr7s: the OPEN list, its own row) and WHY, a name nobody bears, everyone as its own row; the sent
      // card's count from the channel's own answer (fewer said); a member's name drawn as TEXT, never markup
      {
        const lb = { id: 'p-82a', adapterId: 'lark-1', adapterLabel: 'Lark', convId: 'oc_1', key: 'lark-1/oc_1', state: 'awaiting-approval', text: '@张三 and @<b>Eve</b> please look', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, at: 1, updatedAt: 1 };
        const pr = { mentions: [{ name: '张三', id: 'ou_zhang00001' }], notifies: ['张三'], plain: ['Zed'], open: ['<b>Eve</b>'], openWhy: 'members-unreadable', everyone: true };
        const rowT = (card, cls) => (find(card, cls)[0] || { textContent: '' }).textContent;
        const c1 = CO.renderProposalCard(app, { ...lb, prepared: pr });
        const markup = c1._all().filter((e) => e.tagName === 'B').length;
        ok(/张三/.test(rowT(c1, 'chan-prop-notifies')) && /Not looked up/.test(rowT(c1, 'chan-prop-open')) && rowT(c1, 'chan-prop-open').includes('@<b>Eve</b>') && /may not read the chat's members/.test(rowT(c1, 'chan-prop-open')) && /Not a member here/.test(rowT(c1, 'chan-prop-plain')) && rowT(c1, 'chan-prop-plain').includes('@Zed') && /everyone in this chat/.test(rowT(c1, 'chan-prop-everyone')) && markup === 0,
          'B-82c2 (real card): «Notifies 张三»; the word not looked up its OWN row — «Not looked up … plain words, nobody is notified: this account may not read the chat\'s members»; a name nobody bears its own row beside it; everyone its own row; a member\'s name drawn as text (no <b> element)', JSON.stringify({ notifies: rowT(c1, 'chan-prop-notifies'), open: rowT(c1, 'chan-prop-open'), plain: rowT(c1, 'chan-prop-plain'), everyone: rowT(c1, 'chan-prop-everyone'), markup }));
        const whys = ['members-no-answer', 'members-partial', 'members-signed-out', 'chat-dissolved', null, 'members-rate-limited'].map((w, i) => rowT(CO.renderProposalCard(app, { ...lb, id: `p-82w${i}`, prepared: { mentions: [], notifies: [], plain: [], open: ['Ann Lee'], ...(w ? { openWhy: w } : {}) } }), 'chan-prop-open'));
        ok(/did not answer when its members were looked up/.test(whys[0]) && /more members than one look-up reads/.test(whys[1]) && /sign-in has expired/.test(whys[2]) && /dissolved/.test(whys[3]) && /members were not looked up/.test(whys[4]) && /rate limit held back the look-up of its members/.test(whys[5]) && whys.every((w) => w.includes('@Ann Lee')),
          'B-82c2 round wn462wr7s (real card): each reason a word was not looked up is said in its own words — no answer, a list not whole, a sign-in expired, a dissolved chat, none named; the follow (r1402): the channel\'s rate limit, by its own words', JSON.stringify(whys));
        // row B-0f7e: a typed id that could not be looked up is shown as it was typed (Slack's `<@U…>`), never with a second at-sign
        const typed = rowT(CO.renderProposalCard(app, { ...lb, id: 'p-0f7e', prepared: { mentions: [], notifies: [], plain: [], open: ['Carla', '<@U0PAST0002>'], openWhy: 'members-partial' } }), 'chan-prop-open');
        ok(typed.includes('@Carla, <@U0PAST0002> — sent as plain words') && !typed.includes('@<@'), 'B-0f7e (real card): «Not looked up» names a typed id as it was typed', typed);
        const nn = CO.renderProposalCard(app, { ...lb, id: 'p-0f7e-n', prepared: { mentions: [{ name: 'Eve', id: 'U0EVE00001' }], notifies: ['Eve'], plain: [], open: ['Nemo'], openWhy: 'members-unnamed', unchecked: ['Eve'], uncheckedWhy: 'members-unnamed' } });
        ok(/not every member of the chat could be named/.test(rowT(nn, 'chan-prop-open')) && /Eve — taken from this chat; another member may bear this name: not every member of the chat could be named/.test(rowT(nn, 'chan-prop-unchecked')) && !/more members/.test(rowT(nn, 'chan-prop-open') + rowT(nn, 'chan-prop-unchecked')), 'B-0f7e (real card): a list that was read to its end with one member nobody could name says that, never that the chat has more members', JSON.stringify([rowT(nn, 'chan-prop-open'), rowT(nn, 'chan-prop-unchecked')]));
        // round wfgpbe038: a name decided WITHOUT the whole member list is said on its own row (rule B); the at-words past the
        // bounds are said; a press that found a decision the card had not shown leaves ONE line above the rows (rule C), and the
        // card drawn from that record is a NEW card — it arms again, so a double tap cannot send what it never showed
        const chg = CO.renderProposalCard(app, { ...lb, id: 'p-82ch', decisionChanged: { at: 2, by: 'user' }, prepared: { mentions: [{ name: '张伟', id: 'ou_zw00000001' }], notifies: ['张伟'], plain: [], unchecked: ['张伟'], uncheckedWhy: 'members-no-answer', unread: 4 } });
        ok(/Who this message notifies changed — nothing was sent/.test(rowT(chg, 'chan-prop-changed')) && /张伟 — taken from this chat; another member may bear this name/.test(rowT(chg, 'chan-prop-unchecked')) && /did not answer when its members were looked up/.test(rowT(chg, 'chan-prop-unchecked')) && /4 more @ words were not read/.test(rowT(chg, 'chan-prop-unread')) && chg._cls.has('chan-prop-arming') && find(c1, 'chan-prop-changed').length === 0,
          'B-82c2 round wfgpbe038 (real card): «Not checked» names a person decided without the whole member list, with the read\'s reason; «Not read» counts the at-words past the bounds; a decision the press found changed draws ONE line above the rows, on a card that ARMS again (none on a card whose decision did not change)', JSON.stringify({ changed: rowT(chg, 'chan-prop-changed'), unchecked: rowT(chg, 'chan-prop-unchecked'), unread: rowT(chg, 'chan-prop-unread') }));
        const c2 = CO.renderProposalCard(app, { ...lb, id: 'p-82b', prepared: { mentions: pr.mentions, notifies: ['张三'], plain: ['Zed'] } });
        ok(/Not a member here/.test(rowT(c2, 'chan-prop-plain')) && find(c2, 'chan-prop-everyone').length === 0, 'B-82c2 (real card): a name nobody bears keeps its own row «Not a member here … plain words»', rowT(c2, 'chan-prop-plain'));
        const c3 = CO.renderProposalCard(app, { ...lb, id: 'p-82c', state: 'sent', result: { vendorMessageId: 'om_9' }, receipt: { status: 'sent', notified: { decided: 2, taken: 1 } }, prepared: pr });
        const c4 = CO.renderProposalCard(app, { ...lb, id: 'p-82d', state: 'sent', result: { vendorMessageId: 'om_10' }, receipt: { status: 'sent', notified: { decided: 2, taken: 2 } }, prepared: pr });
        ok(/Notified 1 of the 2 mentions decided — the channel took fewer/.test(rowT(c3, 'chan-prop-notified')) && /Notified: 2 mentioned/.test(rowT(c4, 'chan-prop-notified')), 'B-82c2 (real card): the sent card says how many the channel took — and when it took FEWER than were decided', JSON.stringify([rowT(c3, 'chan-prop-notified'), rowT(c4, 'chan-prop-notified')]));
        // the follow (r1402 (2)): a decided place that no longer sat on the text at the send is SAID on the sent card — even when
        // the channel's answer gave no count
        const c5 = CO.renderProposalCard(app, { ...lb, id: 'p-82u', state: 'sent', result: { vendorMessageId: 'om_11' }, receipt: { status: 'sent', notified: { decided: 2, taken: null, unplaced: 1 } }, prepared: pr });
        ok(/Mentions not placed: 1 — they no longer sat on the text at the send/.test(rowT(c5, 'chan-prop-unplaced')) && !rowT(c4, 'chan-prop-unplaced'), 'B-82c2 the follow (real card): a decided mention that did not sit on the text at the send is said on the sent card (none on a card whose places all sat)', JSON.stringify([rowT(c5, 'chan-prop-unplaced'), rowT(c4, 'chan-prop-unplaced')]));
      }
      // lane outbox-attachment-preview (owner 2026-10-09 "草稿的那个界面怎么不能点开文件预览，只能下载"): a click on a draft's
      // file OPENS it — a picture in THE image overlay, a document in a viewer window by URL — and the ⤓ on every row
      // downloads; a type with no preview keeps its download. Controls: a mutant whose name downloads on click ⇒ RED.
      {
        const f = (n, name, mime) => ({ n, name, bytes: 2048, mime, sha256: 'b'.repeat(64), kind: 'file' });
        const files = [f(0, 'shot.png', 'image/png'), f(1, 'notes.md', 'text/markdown'), f(2, 'q3.pdf', 'application/pdf'), f(3, 'plan.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), f(4, 'logs.zip', 'application/zip'), f(5, 'page.html', 'text/html')];
        const pv = { id: 'p-oap1', adapterId: 'lark-1', adapterLabel: 'Lark', convId: 'oc_1', key: 'lark-1/oc_1', state: 'awaiting-approval', text: 'files', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, attachments: files, canDecide: true, sendAs: 'user' };
        const judgeRows = (M) => {
          const opened = [];
          const appV = { openFile: (spec, ...rest) => opened.push(rest.length || typeof spec !== 'object' ? 'PATH' : spec), openChannel() {}, openChannelOutbox() {} };
          const card = M.renderProposalCard(appV, pv);
          const rows = find(card, 'chan-prop-file');
          const nameOf = (r) => find(r, 'chan-prop-file-name')[0];
          const url = (n) => `/api/channels/outbox/p-oap1/attachment/${n}`;
          body.childNodes = [];
          const thumb = find(rows[0], 'chan-prop-file-thumb')[0];
          if (thumb && thumb.onclick) thumb.onclick();
          const ov = find(body, 'chat-img-overlay')[0];
          const ovSrc = ov && ov.children[0] && ov.children[0].src;
          body.childNodes = [];
          for (const i of [1, 2, 3, 5]) nameOf(rows[i]).click();
          const zip = nameOf(rows[4]);
          const dls = find(card, 'chan-prop-file-dl');
          return {
            overlay: ovSrc === `${url(0)}?inline=1`,
            viewer: opened.length === 4 && [1, 2, 3, 5].every((n, k) => opened[k] && opened[k].rawUrl === url(n) && opened[k].fileName === files[n].name) && [1, 2, 3, 5].every((i) => nameOf(rows[i]).getAttribute('download') === null),
            zip: zip.getAttribute('download') === '' && typeof zip.onclick !== 'function' && zip.href === url(4),
            dl: dls.length === files.length && dls.every((d, i) => d.getAttribute('download') === '' && d.href === url(i) && d.getAttribute('aria-label') === `Download ${files[i].name}`),
            opened: opened.map((o) => (o === 'PATH' ? o : o.fileName)),
          };
        };
        const v = judgeRows(CO);
        ok(v.overlay, 'outbox-attachment-preview: a click on a draft\'s PICTURE opens THE image overlay over its ?inline=1 URL', JSON.stringify(v));
        ok(v.viewer, 'outbox-attachment-preview: a click on a .md / .pdf / .docx / .html name opens the VIEWER door by URL (app.openFile({rawUrl, fileName})) — never a download, never a path', JSON.stringify(v));
        ok(v.zip, 'outbox-attachment-preview: a type with no preview (.zip) keeps its download on the name', JSON.stringify(v));
        ok(v.dl, 'outbox-attachment-preview: EVERY row carries the secondary ⤓ Download (its own URL, named by title + aria-label)', JSON.stringify(v));
        ok(['overlay', 'viewer', 'viewer', 'viewer', 'download', 'viewer'].join() === files.map((x) => CO.attachmentOpenKind(x.name, x.mime)).join() && CO.attachmentOpenKind('evil.png', 'text/html') === 'viewer',
          'outbox-attachment-preview: attachmentOpenKind (PURE) — raster ⇒ overlay, a drawable type ⇒ viewer, an archive ⇒ download; an HTML named .png goes to the viewer (read as TEXT there), never the overlay', files.map((x) => CO.attachmentOpenKind(x.name, x.mime)).join());
        const gone = CO.renderProposalCard(app, { ...pv, id: 'p-oap2', state: 'sent', attachmentsGoneAt: 1 });
        ok(find(gone, 'chan-prop-file-dl').length === 0 && find(gone, 'chan-prop-file-thumb').length === 0 && find(gone, 'chan-prop-file-name').every((e) => e.tagName === 'SPAN' && typeof e.onclick !== 'function'),
          'outbox-attachment-preview: a draft whose files are GONE offers no open and no download — names only');
        // CONTROL: a mutant whose name DOWNLOADS on a click (the pre-lane row) ⇒ the viewer leg reads RED
        const oSrc = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf8');
        const ONCLICK = "name.onclick = (ev) => { ev.preventDefault(); openAttachment(app, { url, name: a.name, mime: a.mime }); };";
        ok(oSrc.includes(ONCLICK), 'outbox-attachment-preview: the control\'s anchor is present (the name\'s open door)');
        const mOut = path.join(dir, 'channel-outbox-m1.mjs');
        await esbuild.build({ stdin: { contents: oSrc.replace(ONCLICK, "name.setAttribute('download', '');"), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'channel-outbox.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: mOut, logLevel: 'silent', loader: { '.css': 'empty' }, plugins: [stubBuildVersion] });
        const vm1 = judgeRows(await import(mOut));
        ok(!vm1.viewer, 'outbox-attachment-preview CONTROL: a row that DOWNLOADS on a click ⇒ the viewer leg is RED', JSON.stringify(vm1));
        // lane card-door-in-chat (the owner 2026-11-07: this card's ⤓, drawn in his agent's chat, said «已复制！» — the chat's
        // link delegation took it): THE boundary (src/lib/card-doors.js chatLinkOf — what the delegation acts on) judged over
        // EVERY element of the REAL card, set inside a chat message — none is the chat's, each door stays the card's.
        // CONTROLS in the same message: a bare markdown anchor and a .chat-link span ARE the chat's; the pre-lane rule (the
        // delegation's two closest() calls) takes the card's doors — the defect, on the real card. This fake DOM reflects
        // .href to the attribute and gives classList a length, as a browser does.
        {
          let CD = null; try { CD = await import(path.join(REPO, 'src/lib/card-doors.js')); } catch {}
          ok(!!CD && typeof CD.chatLinkOf === 'function', 'card-door-in-chat: THE boundary exists (src/lib/card-doors.js chatLinkOf)');
          const preLane = (t) => { const l = t.closest('.chat-link') || t.closest('a[href]'); return l && !l.classList.contains('chat-sub-link') ? l : null; };
          const verdict = CD ? CD.chatLinkOf : preLane;   // a tree without the boundary is judged by what its delegation did
          const appC = { openFile() {}, openChannel() {}, openChannelOutbox() {} };
          const msg = document.createElement('div'); msg.className = 'chat-msg';
          const box = document.createElement('div'); box.className = 'chat-chan-props'; msg.appendChild(box);
          const cards = [['a reply with six files (picture, .md, .pdf, .docx, .zip, .html)', CO.renderProposalCard(appC, pv)],
            ['the same reply, its files gone', CO.renderProposalCard(appC, { ...pv, id: 'p-cd2', state: 'sent', attachmentsGoneAt: 1 })],
            ['a new message in a known conversation (Open the conversation)', CO.renderProposalCard(appC, { ...pv, id: 'p-cd3', compose: { to: ['ada@example.com'], cc: [], subject: 'Notes' }, attachments: [] })]];
          for (const [, c] of cards) box.appendChild(c);
          const bare = document.createElement('a'); bare.setAttribute('href', 'https://example.com/a'); msg.appendChild(bare);
          const span = document.createElement('span'); span.className = 'chat-link chat-link-path'; span.dataset.path = '/home/userW/x/a.md'; msg.appendChild(span);
          const all = [msg, ...msg._all()];
          for (const e of all) {
            if (e.nodeType !== 1) continue;
            Object.defineProperty(e.classList, 'length', { get: () => e._cls.size, configurable: true });
            if (e.tagName === 'A' && typeof e.href === 'string' && e.getAttribute('href') === null) e.setAttribute('href', e.href);
          }
          for (const [what, c] of cards) {
            const els = [c, ...c._all()].filter((e) => e.nodeType === 1);
            const doors = els.filter((e) => e.tagName === 'A');
            const taken = els.filter((e) => verdict(e) !== null);
            ok(doors.length >= 1 && !taken.length, `card-door-in-chat CENSUS — ${what}: none of its ${els.length} elements is the chat's link (its ${doors.length} anchors: ${[...new Set(doors.map((d) => d.className))].join(', ')})`, JSON.stringify(taken.map((e) => e.tagName + '.' + e.className)));
            ok(doors.every((d) => d._cls.size > 0), `…every anchor it draws carries a class (the mark the boundary reads)`, JSON.stringify(doors.map((d) => d.className)));
          }
          ok(verdict(bare) === bare && verdict(span) === span, 'card-door-in-chat CONTROL: in the same message a bare markdown anchor and a .chat-link span ARE the chat\'s (its copy / open, unchanged)');
          const dl0 = find(cards[0][1], 'chan-prop-file-dl')[0];
          const icon0 = dl0 && dl0._all().find((e) => e.nodeType === 1);
          const pre = [...cards[0][1]._all(), ...cards[2][1]._all()].filter((e) => e.nodeType === 1 && e.tagName === 'A' && preLane(e));
          ok(!!icon0 && preLane(icon0) === dl0 && pre.length >= 11, `card-door-in-chat RED CONTROL: the pre-lane rule takes the ⤓ from its own icon, and ${pre.length} doors of the real cards — what said «已复制！»`, JSON.stringify({ icon: icon0 && icon0.tagName, n: pre.length }));
        }
        // lane compose-chip-open (owner 2026-10-09 "上传上去的文件不能查看预览"): a file still in the owner's reply box opens
        // through THE SAME door from its local File — a blob: URL minted on the first open, reused after; a picture's
        // blob URL goes to the overlay WITHOUT ?inline=1 (a query on a blob URL names no blob: fetch fails — measured
        // here); an archive opens nothing. CONTROL: the door's pre-lane overlay suffix ⇒ the picture leg is RED.
        const { resolveObjectURL } = await import('node:buffer');
        const judgePicks = async (M) => {
          const opened = []; const papp = { openFile(o) { opened.push(o); } };
          const pdf = { name: 'baa-0.pdf', mime: 'application/pdf', file: new Blob(['%PDF-1.4\n']), url: null };
          const k1 = M.openComposePick(papp, pdf); const u1 = pdf.url; const k1b = M.openComposePick(papp, pdf);
          const png = { name: 'pasted.png', mime: 'image/png', file: new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), url: null };
          png.url = URL.createObjectURL(png.file);   // the thumb's URL (minted at the pick)
          body.childNodes = [];
          const k2 = M.openComposePick(papp, png);
          const ov = find(body, 'chat-img-overlay')[0];
          const src = (ov && ov.children[0] && ov.children[0].src) || '';
          body.childNodes = [];
          const fetchOk = async (u) => { try { return (await fetch(u)).ok; } catch { return false; } };
          const zip = { name: 'logs.zip', mime: 'application/zip', file: new Blob(['PK']), url: null };
          const k3 = M.openComposePick(papp, zip);
          const r = {
            pdf: k1 === 'viewer' && k1b === 'viewer' && /^blob:/.test(u1 || '') && opened.length === 2 && opened.every((o) => o.rawUrl === u1 && o.fileName === 'baa-0.pdf' && o.mime === 'application/pdf') && !!resolveObjectURL(u1),
            png: k2 === 'overlay' && src === png.url,
            blobQuery: { plain: await fetchOk(png.url), withQuery: await fetchOk(`${png.url}?inline=1`) },
            zip: k3 === 'download' && opened.length === 2,
          };
          for (const x of [pdf, png, zip]) if (x.url) URL.revokeObjectURL(x.url);
          r.revoked = !resolveObjectURL(u1);
          return r;
        };
        const realFetch = globalThis.fetch;
        def('fetch', (saved.fetch && saved.fetch.value) || realFetch);   // Node's own fetch (it resolves blob: URLs)
        const pk = await judgePicks(CO);
        ok(pk.pdf, 'compose-chip-open: a reply-box pdf opens THE viewer door by a blob: URL minted from its File (application/pdf, titled by its name); a second open reuses the same URL', JSON.stringify(pk));
        ok(pk.png && pk.blobQuery.plain && !pk.blobQuery.withQuery, 'compose-chip-open: a reply-box picture opens THE image overlay over its blob URL with NO ?inline=1 (measured: fetch(blob) ok, fetch(blob + ?inline=1) fails)', JSON.stringify(pk));
        ok(pk.zip && pk.revoked, 'compose-chip-open: an archive opens nothing (download kind); a revoked pick URL resolves to no blob', JSON.stringify(pk));
        const ODOOR = "showImageOverlay(P.attachmentUrlFor(url, { inline: true }))";
        ok(oSrc.includes(ODOOR), 'compose-chip-open: the control\'s anchor is present (the overlay asks P.attachmentUrlFor)');
        const mOut2 = path.join(dir, 'channel-outbox-m2.mjs');
        await esbuild.build({ stdin: { contents: oSrc.replace(ODOOR, "showImageOverlay(`${url}${url.includes('?') ? '&' : '?'}inline=1`)"), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'channel-outbox.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: mOut2, logLevel: 'silent', loader: { '.css': 'empty' }, plugins: [stubBuildVersion] });
        const pk2 = await judgePicks(await import(mOut2));
        ok(!pk2.png, 'compose-chip-open CONTROL: an overlay that suffixes ?inline=1 onto a blob URL ⇒ the picture leg is RED', JSON.stringify(pk2));
        def('fetch', realFetch);
        // THE VIEWER BY URL: FileViewer.renderInto(…, {rawUrl}) over the REAL module (heavy neighbours stubbed, a stub
        // fetch): markdown through THE sanitizer, CSV into a table, HTML as TEXT, a gone draft says so, an archive never
        // fetches; without rawUrl the path-built /api/file/raw is untouched. CONTROL: HTML drawn as markup ⇒ RED.
        const STUBS = /\/(hex-viewer|code-editor|docx-viewer|docx-viewer-model|office-open|drag-feed|file-download|file-explorer-ops|window-types|utils|i18n|safe-html|mermaid-render|md-images)\.js$|^pptx-preview$/;
        // (r5721: md-images' door parses in a <template>, which this stand-in DOM has not; its stub writes the sanitizer's html as
        // given, so the leg still reads THE one sanitizer's output — the door's own legs: test-md-images, test-chat-mermaid-chrome ⑬ ⑭)
        const stubFv = { name: 'stub-fv', setup(b) {
          b.onResolve({ filter: STUBS }, (a) => ({ path: a.path, namespace: 'fvstub' }));
          b.onLoad({ filter: /.*/, namespace: 'fvstub' }, () => ({ loader: 'js', contents: "const S = function stub() { return null; }; module.exports = { HexViewer: S, CodeEditor: S, formatSize: S, escHtml: (x) => String(x), showConfirmDialog: S, showInputDialog: S, showToast: S, uiScale: () => 1, startPointerDrag: S, renderDocxViewer: S, showDocxRefusal: S, viewerVerdict: () => ({ kind: 'ok' }), refusalText: S, openWithVerdict: S, init: S, registerWindowType: S, registerOpenAction: S, mountDiagrams: S, diagramPicture: S, mountMdImages: (root, html) => { root.innerHTML = String(html); }, svgIcon16: S, fsErrorText: S, wireFileDownload: S, t: (s, v) => String(s).replace(/\\{(\\w+)\\}/g, (m, x) => (v && x in v ? v[x] : m)), sanitizeHtml: (h) => 'SANITIZED:' + h };" }));
        } };
        const fvBundle = async (src, name) => { const o = path.join(dir, name); await esbuild.build({ stdin: { contents: src, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'file-viewer.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: o, logLevel: 'silent', loader: { '.css': 'empty' }, plugins: [stubFv, stubBuildVersion] }); return (await import(o)).FileViewer; };
        const fvSrc = fs.readFileSync(path.join(REPO, 'src/lib/file-viewer.js'), 'utf8');
        const BYTES = { '/u/notes.md': '# Title\n\n<img src=x onerror=alert(1)>', '/u/t.csv': 'a,b\n"x, y",2\n', '/u/page.html': '<script>alert(1)</script><b>hi</b>' };
        const judgeViewer = async (FV) => {
          const asked = []; const realFetch = globalThis.fetch;
          globalThis.fetch = async (u) => { asked.push(u); if (/p-gone/.test(u)) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }; const b = Buffer.from(BYTES[u] || ''); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
          try {
            const draw = async (name, rawUrl, filePath = '') => { const c = document.createElement('div'); await FV.renderInto(c, filePath, name, null, '', rawUrl ? { rawUrl } : {}); return c; };
            const md = await draw('notes.md', '/u/notes.md'); const mdBody = find(md, 'file-viewer-md')[0];
            const csv = await draw('t.csv', '/u/t.csv'); const cells = csv._all().filter((e) => e.tagName === 'TH' || e.tagName === 'TD').map((e) => e.textContent);
            const html = await draw('page.html', '/u/page.html'); const pre = find(html, 'file-viewer-text')[0];
            const gone = await draw('notes.md', '/api/channels/outbox/p-gone/attachment/0');
            const n0 = asked.length; const zip = await draw('logs.zip', '/u/logs.zip');
            const pdf = await draw('a.pdf', '', '/home/u/a.pdf'); const emb = pdf._all().find((e) => e.tagName === 'IFRAME');
            return {
              md: !!mdBody && mdBody.innerHTML.startsWith('SANITIZED:') && mdBody.innerHTML.includes('<h1'),
              csv: cells.join('|') === 'a|b|x, y|2',
              text: !!pre && pre.textContent === BYTES['/u/page.html'] && !pre._html && pre.childNodes.length === 1 && pre.childNodes[0].nodeType === 3 && html._all().every((e) => !e._html),
              gone: gone.textContent === 'This draft’s files are gone',
              zip: zip.textContent === 'No preview for this type here — Download' && asked.length === n0,
              path: !!emb && emb.src === '/api/file/raw?path=%2Fhome%2Fu%2Fa.pdf',
            };
          } finally { globalThis.fetch = realFetch; }
        };
        const fv = await judgeViewer(await fvBundle(fvSrc, 'file-viewer.mjs'));
        ok(fv.md && fv.csv, 'outbox-attachment-preview FileViewer: renderInto({rawUrl}) draws a markdown file through THE one sanitizer and a CSV into a table — from the URL\'s bytes', JSON.stringify(fv));
        ok(fv.text, 'outbox-attachment-preview FileViewer: an HTML attachment is read as TEXT (textContent) — never markup in our origin', JSON.stringify(fv));
        ok(fv.gone && fv.zip, 'outbox-attachment-preview FileViewer: a closed draft\'s URL (404) says its files are gone — never a blank; an archive says "Download" without a fetch', JSON.stringify(fv));
        ok(fv.path, 'outbox-attachment-preview FileViewer: without rawUrl the path-built /api/file/raw source is untouched', JSON.stringify(fv));
        const PRE_TEXT = 'pre.textContent = text;';
        const fvm = fvSrc.includes(PRE_TEXT) ? await judgeViewer(await fvBundle(fvSrc.replace(PRE_TEXT, 'pre.innerHTML = text;'), 'file-viewer-m2.mjs')) : { text: true };
        ok(!fvm.text, 'outbox-attachment-preview CONTROL: an HTML attachment drawn as MARKUP (innerHTML) ⇒ the text leg is RED', JSON.stringify(fvm));
      }
      {
        const pre = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
        const FIXED = "where.appendChild(el('span', 'chan-prop-env', `${p.adapterLabel || p.adapterId} · ${t('New message')}`));";
        if (!pre.includes(FIXED)) throw new Error('control anchor missing: the compose envelope');
        const out0 = path.join(dir, 'channel-outbox-pre-f216.mjs');
        await esbuild.build({ stdin: { contents: pre.replace(FIXED, FIXED.replace("'chan-prop-env'", "'chan-prop-link'")), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'channel-outbox.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out0, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
        const CO0 = await import(out0);
        const card0 = CO0.renderProposalCard(app, { ...cp, id: 'p-c0' });
        ok(deadLinks(card0).map((e) => e.textContent).join() === 'Gmail · New message', 'CONTROL the pre-fix card: "Gmail · New message" wears the link class with no handler — the leg above goes red', JSON.stringify(deadLinks(card0).map((e) => e.textContent)));
      }
      // F1 / F3 / O1: a REPLY card on an envelope adapter — what it answers, who receives it, the text's hidden marks
      const rp = { id: 'p-r1', adapterId: A, adapterLabel: 'Gmail', convId: C, title: 'Ops room', state: 'awaiting-approval', text: 'please pay ‮evil', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, replyTo: null, replyAnchor: { vendorId: 'm-7', at: 1, author: { id: 'ada@example.com', name: 'Ada', isSelf: false }, excerpt: 'Can you check the nightly job?' }, replyEnvelope: { anchorId: 'm-7', to: 'Ada <ada@example.com>', cc: 'ops@example.com', subject: 'Re: Nightly job' }, sendAs: 'user', policy: { mode: 'review', reasons: ['authority'] }, at: 2, updatedAt: 2 };
      const rc = CO.renderProposalCard(app, rp, { compact: true });
      const r2 = (cls) => find(rc, cls)[0] || null;
      ok(r2('chan-prop-anchor') && /Ada — Can you check the nightly job\?/.test(r2('chan-prop-anchor').textContent) && r2('chan-prop-to') && r2('chan-prop-to').textContent.includes('Ada <ada@example.com>') && r2('chan-prop-cc').textContent.includes('ops@example.com') && r2('chan-prop-subject').textContent.includes('Re: Nightly job'),
        'F1 / F3 (real card, even the compact inline one): the card says WHAT the reply answers (author — excerpt) and WHO receives it (To / Cc / Subject resolved at propose)', JSON.stringify(['chan-prop-anchor', 'chan-prop-to', 'chan-prop-cc'].map((c) => r2(c) && r2(c).textContent)));
      const bodyEl = find(rc, 'chan-prop-text')[0];
      ok(bodyEl && find(bodyEl, 'chan-prop-hidden').map((m) => m.textContent).join() === 'U+202E' && !texts(bodyEl).some((s) => /[‪-‮⁦-⁩‎‏؜​⁠﻿]/.test(s)) && find(rc, 'chan-prop-hiddenwarn').length === 1,
        'O1 (real card): the text\'s direction control is drawn as a visible mark (U+202E) — no text node of the body carries it — and the card says so once', JSON.stringify(texts(bodyEl)));
      // F6: the arming — a PERSON's click on a card that just appeared is held (no request), a script's is not;
      // past ARM_MS the person's click posts, carrying the digest of the record the card was drawn from
      const approveBtn = rc._all().find((e) => e.dataset.approve === '1');
      ok(rc._cls.has('chan-prop-arming') && Number(rc.dataset.armedAt) === clock0 + P.ARM_MS, 'F6 (real card): a fresh card is ARMING (its look) until now + ARM_MS');
      await approveBtn.onclick({ isTrusted: true });
      ok(posts.length === 0 && rc._cls.has('chan-prop-arming-nudge'), 'F6 (real card): a person\'s click inside the window posts NOTHING and nudges the card (the look says why — never a silent no-op)');
      clock0 += P.ARM_MS;
      await approveBtn.onclick({ isTrusted: true });
      await new Promise((r) => setTimeout(r, 0));
      const post1 = posts[0];
      ok(post1 && /\/api\/channels\/outbox\/p-r1\/approve$/.test(post1.url) && post1.body.shown === P.shownDigest(rp), 'F6 (real card): past the window the click posts, and the request carries `shown` = the PURE digest of the record the card showed', JSON.stringify(post1 && post1.body));
      // a card that MOVED under the pointer (a new proposal inserted above it) is armed again
      const pA = { ...rp, id: 'p-a', text: 'first', at: 10 };
      const sec = CO.renderInlineProposals(app, [pA], null);
      const cardA = sec.children.find((c) => c.dataset.proposal === 'p-a');
      clock0 += 5 * P.ARM_MS;
      ok(P.armVerdict({ armedAt: Number(cardA.dataset.armedAt), now: clock0 }).armed, 'FIXTURE: card A has been on screen past its window (armed)');
      const pB = { ...rp, id: 'p-b', text: 'a replacement, inserted on top', at: 20 };
      const sec2 = CO.renderInlineProposals(app, [pA, pB], sec);
      const cardA2 = sec2.children.find((c) => c.dataset.proposal === 'p-a');
      const cardB = sec2.children.find((c) => c.dataset.proposal === 'p-b');
      ok(cardA2 === cardA && sec2.children.indexOf(cardB) < sec2.children.indexOf(cardA) && !P.armVerdict({ armedAt: Number(cardA.dataset.armedAt), now: clock0 }).armed && !P.armVerdict({ armedAt: Number(cardB.dataset.armedAt), now: clock0 }).armed, 'F6 (real card): a proposal inserted ON TOP arms itself AND re-arms the card it pushed down (the same element, moved) — neither takes the click that was aimed at the old slot');
      // a script's .click() is not a person's pointer (the heavy suites drive the card this way)
      const n0 = posts.length;
      const rcS = CO.renderProposalCard(app, { ...rp, id: 'p-s' }, { compact: true });
      rcS._all().find((e) => e.dataset.approve === '1').click();
      await new Promise((r) => setTimeout(r, 0));
      ok(posts.length === n0 + 1 && posts[n0].body.shown === P.shownDigest({ ...rp, id: 'p-s' }), 'F6 (real card): an untrusted script click on a fresh card still posts (with its digest) — the hold is for a person\'s pointer');
      // lane channels-proposals-recall: a RECALL card quotes the user's own message it takes back and is decided like a
      // reaction — plain Reject / Approve (no text to edit, never a wake: the receipt rides the agent's next turn)
      {
        const rq = { id: 'p-rc1', kind: 'recall', adapterId: 'lark', adapterLabel: 'Lark', convId: 'oc_1', title: 'Ops room', state: 'awaiting-approval', text: '', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, recall: { msg: 'om_mine', quote: { author: 'me', text: 'the numbers are wrong' } }, policy: { mode: 'review', reasons: ['recall'] }, sendAs: 'user', at: 1, ttlAt: clock0 + 86400e3 };
        const n1 = posts.length;
        const rcard = CO.renderProposalCard(app, rq);
        const one = (cls) => { const e = find(rcard, cls)[0]; return e ? e.textContent : null; };
        const labels = rcard._all().filter((e) => e.tagName === 'BUTTON').map((b) => b.textContent);
        const said = { body: one('chan-prop-recall'), who: one('chan-prop-identity'), pol: one('chan-prop-policy'), labels, row: CO.rowFirstLine(rq) };
        ok(said.body === 'Worker wants to take back your message: "the numbers are wrong"' && said.who === 'Takes it back as you' && /taking back your message always needs your approval/.test(String(said.pol)) && !labels.includes('Edit…') && labels.includes('Reject…') && said.row === said.body,
          'lane channels-proposals-recall (real card): a recall QUOTES the user\'s message it takes back, says it acts as the user and why it waits; no Edit; its Outbox row reads the same sentence', JSON.stringify(said));
        rcard._all().find((e) => e.dataset.approve === '1').click();
        await new Promise((r) => setTimeout(r, 0));
        ok(posts.length === n1 + 1 && /\/api\/channels\/outbox\/p-rc1\/approve$/.test(posts[n1].url) && posts[n1].body.expectWakes === 0 && posts[n1].body.deliver === 'next-turn' && posts[n1].body.shown === P.shownDigest(rq), '…its Approve posts the approval with no wake (the receipt rides the next turn) and the digest of what the card showed (lane reaction-approve-shown: this road posted none)', JSON.stringify(posts[n1]));
      }
      // lane reaction-approve-shown (the owner's hub, 2026-10-28: «提案 · 一个表情回应 · 待批准», every Approve refused «shown
      // is required … reload the page»): a REACTION card's Approve is THE approve — armed like every Approve, it posts the
      // digest of what it showed; its words never follow a remembered «wake now» (its receipt always rides the next turn);
      // a refusal for a missing digest says what is missing, never «reload»
      {
        const rx = { id: 'p-rx1', kind: 'reaction', adapterId: 'lark', adapterLabel: 'Lark', convId: 'oc_1', title: 'Ops room', state: 'awaiting-approval', text: '', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, reaction: { op: 'add', key: 'THUMBSUP', glyph: '👍', msg: 'om_1', quote: { author: 'Ada', text: 'ship it' } }, policy: { mode: 'review', reasons: ['reaction-policy'] }, sendAs: 'user', at: 1, ttlAt: clock0 + 86400e3 };
        const n2 = posts.length;
        const xcard = CO.renderProposalCard(app, rx);
        const xbtn = xcard._all().find((e) => e.dataset.approve === '1');
        await xbtn.onclick({ isTrusted: true });
        const held = posts.length === n2 && xcard._cls.has('chan-prop-arming');
        clock0 += P.ARM_MS;
        await xbtn.onclick({ isTrusted: true });
        await new Promise((r) => setTimeout(r, 0));
        const xp = posts[n2];
        ok(held && posts.length === n2 + 1 && /\/api\/channels\/outbox\/p-rx1\/approve$/.test(xp.url) && xp.body.shown === P.shownDigest(rx) && xp.body.expectWakes === 0 && xp.body.deliver === 'next-turn',
          'reaction-approve-shown (real card): a REACTION\'s Approve is armed like every Approve (a person\'s click on the fresh card posts nothing), then posts the digest of what the card showed', JSON.stringify({ held, body: xp && xp.body }));
        // the words: a remembered «wake now» relabels a text card's primary (CONTROL) and never the reaction's
        const tcard = CO.renderProposalCard(app, { ...rp, id: 'p-rx-t' });
        const tbtn = tcard._all().find((e) => e.dataset.approve === '1');
        const both = document.createElement('div'); both.appendChild(xcard); both.appendChild(tcard);
        CO.relabelPrimaries('wake-now', both);
        ok(xbtn.textContent === CO.approveLabel('next-turn') && xbtn.dataset.deliver === 'next-turn' && tbtn.textContent === CO.approveLabel('wake-now') && tbtn.dataset.deliver === 'wake-now',
          'reaction-approve-shown: a remembered «wake now» relabels a text card\'s Approve (CONTROL) and never a reaction\'s — its receipt always rides the next turn, and its words say so', JSON.stringify([xbtn.textContent, tbtn.textContent]));
        // the refusal (a route answering 400 shown-required) in the card's toast: what is missing, never «reload»
        const f0 = globalThis.fetch;
        def('fetch', async () => ({ json: async () => ({ ok: false, code: 'bad-request', why: 'shown-required', error: 'this card did not send the digest of what it shows (shown) — nothing was approved' }) }));
        const ycard = CO.renderProposalCard(app, { ...rx, id: 'p-rx2' });
        ycard._all().find((e) => e.dataset.approve === '1').click();
        await new Promise((r) => setTimeout(r, 0));
        def('fetch', f0);
        const said = texts(body).filter((x) => /digest/.test(x));
        ok(said.includes('This card did not send the digest of what it shows — nothing was approved') && !said.some((x) => /reload/i.test(x)), 'reaction-approve-shown: the refused Approve\'s toast names what is missing (in the interface\'s words) and never says «reload»', JSON.stringify(said));
        // acceptance r2: EVERY decision button of the armed card asks the arming — this road armed its Approve but not its
        // Reject… nor the reject box's Reject, so a person's press inside the window opened the box / rejected
        const n3 = posts.length;
        const zsec = CO.renderInlineProposals(app, [{ ...rx, id: 'p-rx3' }], null);
        const zc = zsec.children.find((c) => c.dataset.proposal === 'p-rx3');
        const zrej = zc._all().find((e) => e.dataset.reject === '1');
        zc._cls.delete('chan-prop-arming-nudge');
        await zrej.onclick({ isTrusted: true });
        const rejHeld = { posted: posts.length - n3, box: find(zc, 'chan-prop-rejectbox').length, nudged: zc._cls.has('chan-prop-arming-nudge') };
        const qc = CO.renderProposalCard(app, { ...rx, id: 'p-rc3', kind: 'recall', reaction: undefined, recall: { msg: 'om_mine', quote: { author: 'me', text: 'the numbers are wrong' } }, policy: { mode: 'review', reasons: ['recall'] } });
        await qc._all().find((e) => e.dataset.reject === '1').onclick({ isTrusted: true });
        const recallHeld = { box: find(qc, 'chan-prop-rejectbox').length, nudged: qc._cls.has('chan-prop-arming-nudge') };
        clock0 += P.ARM_MS;
        await zrej.onclick({ isTrusted: true });
        const zbox = find(zc, 'chan-prop-rejectbox')[0] || null;
        const zgo = zbox && zbox._all().find((e) => e.tagName === 'BUTTON');
        const zinp = zbox && zbox._all().find((e) => e.tagName === 'TEXTAREA');   // (B-c507: the reason box is a text area)
        // B-c507: the reaction card's reason box stops at what its ONE-LINE receipt reads whole (P.INLINE_REASON_READ_MAX, 200)
        ok(!!zinp && zinp.maxLength === P.INLINE_REASON_READ_MAX && P.INLINE_REASON_READ_MAX === 200, 'B-c507: a reaction card\'s reason box stops at 200 — what its one-line receipt reads whole', zinp && zinp.maxLength);
        if (zinp) zinp.value = 'not this one';
        // a proposal inserted on top MOVES the card (the box open under the pointer) — it arms again
        CO.renderInlineProposals(app, [{ ...rx, id: 'p-rx3' }, { ...rp, id: 'p-rx3-top', at: 50 }], zsec);
        const rearmed = zsec.children.includes(zc) && zbox && zbox.parentNode === zc && !P.armVerdict({ armedAt: Number(zc.dataset.armedAt), now: clock0 }).armed;
        zc._cls.delete('chan-prop-arming-nudge');
        if (zgo) await zgo.onclick({ isTrusted: true });
        const goHeld = { posted: posts.length - n3, nudged: zc._cls.has('chan-prop-arming-nudge') };
        clock0 += P.ARM_MS;
        if (zgo) await zgo.onclick({ isTrusted: true });
        await new Promise((r) => setTimeout(r, 0));
        const zr = posts[n3];
        ok(rejHeld.posted === 0 && rejHeld.box === 0 && rejHeld.nudged && recallHeld.box === 0 && recallHeld.nudged && !!zgo && rearmed && goHeld.posted === 0 && goHeld.nudged
          && posts.length === n3 + 1 && /\/api\/channels\/outbox\/p-rx3\/reject$/.test(zr.url) && zr.body.reason === 'not this one' && zr.body.deliver === 'next-turn' && zr.body.expectWakes === 0,
          'reaction-approve-shown r2 (real card): a person\'s press on a fresh reaction\'s (and a recall\'s) Reject… inside the arming window opens nothing and nudges the card; the reject box\'s Reject on a card that moved (armed again) posts nothing and nudges; past the window it rejects, next turn, no wake', JSON.stringify({ rejHeld, recallHeld, rearmed, goHeld, body: zr && zr.body }));
      }
      // ── B-f467 (userW 2026-10-03: "no visual centre of gravity — some things I want to see at a glance"; his
      // screenshot = the All view with a Gmail compose awaiting + a sent Lark card): ONE ROW PER PROPOSAL in the channel
      // list's grammar; the FULL CARD (this renderer) opens under its row ──
      const ACCTS = [{ id: 'gmail', kind: 'gmail', label: 'Gmail' }, { id: 'gmail:203365a7', kind: 'gmail', label: 'Fish' }, { id: 'gmail:87495c72', kind: 'gmail', label: 'Pandy' }, { id: 'lark', kind: 'lark', label: 'Lark / 飞书' }, { id: 'agents', kind: 'agents', label: 'Agents', builtin: true }];
      const wc = { id: 'p-w1', adapterId: 'gmail:203365a7', adapterLabel: 'Fish', convId: null, state: 'awaiting-approval', text: '马丁，\n\n这封是用 VibeSpace 的 Channels 功能让 agent 起草的。\n\nuserW', draftedBy: { kind: 'agent', id: 'a-1', name: 'Majordomo' }, compose: { to: ['owner@example.com'], cc: [], subject: 'VibeSpace Channels 邮件测试' }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy', 'authority'] }, at: clock0 - 5000, updatedAt: clock0 - 5000, ttlAt: clock0 + 86400e3 };
      const wl = { id: 'p-w2', adapterId: 'lark', adapterLabel: 'Lark / 飞书', convId: 'oc_e53d5350615a2d77bbfdf83d6075decb', title: 'userW', convKind: 'dm', state: 'sent', text: '马丁，浏览器两次更新都到了：有头模式通了。', draftedBy: { kind: 'agent', id: 'a-1', name: 'Majordomo' }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy'] }, at: clock0 - 9000, updatedAt: clock0 - 9000 };
      const OB = { proposals: [wc, wl], accounts: ACCTS };
      const toggled = [], reviewed = [];
      const hooks = { onToggle: (id) => toggled.push(id), onReview: (id) => reviewed.push(id) };
      const all0 = CO.outboxNodes(app, null, OB, { view: 'all', open: new Set(), ...hooks });
      const rowsOf = (ns) => ns.filter((n) => n._cls.has('chan-orow'));
      const R0 = rowsOf(all0.nodes);
      const rC = R0.find((r) => r.dataset.orow === 'p-w1'), rL = R0.find((r) => r.dataset.orow === 'p-w2');
      const txt = (root, cls) => { const e = find(root, cls)[0]; return e ? e.textContent : null; };
      ok(R0.length === 2 && !all0.nodes.some((n) => n._cls.has('chan-prop')) && all0.nodes.filter((n) => n._cls.has('chan-outbox-sec')).length === 1 && all0.nodes[0].dataset.sec === 'messages' && R0[0] === rC && R0[1] === rL,
        'B-f467: the All view is ONE ROW per proposal, newest first, under its section\'s ONE head (lane outbox-window-scroll-filter: no per-state heads) — no stacked card until one is opened', JSON.stringify(all0.nodes.map((n) => n.className)));
      ok(rC && txt(rC, 'chan-orow-title') === 'owner@example.com · VibeSpace Channels 邮件测试' && txt(rC, 'chan-orow-who') === 'owner@example.com' && txt(rC, 'chan-orow-text') === '马丁，' && txt(rC, 'chan-prop-state') === 'awaiting your approval' && txt(rC, 'chan-orow-acct') === 'Fish' && find(rC, 'chan-av-badge').length === 1 && rC._all().filter((e) => e.dataset.review === '1').length === 1 && rC.getAttribute('aria-expanded') === 'false',
        'B-f467: the compose row says WHO receives it and WHERE in one line (the recipient, then the subject), the first line of the text, the state pill, the account (Fish — Gmail holds 3) on its badged avatar, and ONE primary: "Approve…"', JSON.stringify({ title: rC && txt(rC, 'chan-orow-title'), text: rC && txt(rC, 'chan-orow-text'), acct: rC && txt(rC, 'chan-orow-acct') }));
      ok(rL && txt(rL, 'chan-orow-title') === 'userW' && !/oc_/.test(rL.textContent) && txt(rL, 'chan-orow-acct') === null && find(rL, 'chan-av-badge').length === 1 && rL._all().filter((e) => e.dataset.review === '1').length === 0 && txt(rL, 'chan-prop-state') === 'sent',
        'B-f467: the sent Lark row names the person (the ladder name, never oc_…), wears the Lark badge with no account text (one Lark account), and carries no action', JSON.stringify({ title: rL && txt(rL, 'chan-orow-title') }));
      const badgeHue = (r) => (find(r, 'chan-av-badge')[0] || { dataset: {} }).dataset.hue;
      ok(badgeHue(rC) !== undefined && badgeHue(rL) !== undefined, 'B-f467: each row\'s avatar wears its account badge (B-5fe1)', JSON.stringify([badgeHue(rC), badgeHue(rL)]));
      // the routing: the row toggles, Enter toggles, "Approve…" reviews (and never toggles)
      rC.onclick({ target: rC });
      rC.onkeydown({ target: rC, key: 'Enter', preventDefault() {} });
      rC._all().find((e) => e.dataset.review === '1').click();
      ok(JSON.stringify(toggled) === '["p-w1","p-w1"]' && JSON.stringify(reviewed) === '["p-w1"]', 'B-f467: a click or Enter on the row opens / closes its card; "Approve…" asks to REVIEW (open the card, focus its Approve) and does not toggle', JSON.stringify({ toggled, reviewed }));
      // open: the FULL card under its row; the row is the SAME element, patched (aria-expanded), never rebuilt
      const listN = new N('div');
      for (const n of all0.nodes) listN.appendChild(n);
      const all1 = CO.outboxNodes(app, listN, OB, { view: 'all', open: new Set(['p-w1']), ...hooks });
      const iRow = all1.nodes.findIndex((n) => n.dataset && n.dataset.orow === 'p-w1');
      const card1 = all1.nodes[iRow + 1];
      ok(all1.nodes[iRow] === rC && rC.getAttribute('aria-expanded') === 'true' && rC._cls.has('chan-orow-open') && card1 && card1._cls.has('chan-prop') && card1.dataset.proposal === 'p-w1' && find(card1, 'chan-prop-to').length === 1 && find(card1, 'chan-prop-meta').length === 1 && card1._all().some((e) => e.dataset.approve === '1'),
        'B-f467: an opened row keeps its element (patched open) and its FULL card follows it — envelope, meta, the real Approve (the one renderer, two densities)', JSON.stringify(all1.nodes.map((n) => n.className)));
      const aw = CO.outboxNodes(app, listN, OB, { view: null, open: new Set(), ...hooks });
      ok(aw.view === 'awaiting' && rowsOf(aw.nodes).length === 1 && rowsOf(aw.nodes)[0] === rC && rC.getAttribute('aria-expanded') === 'false', 'B-f467: the Awaiting view (the first view while one waits) lists the awaiting row — the same element, closed again', JSON.stringify({ view: aw.view, n: aw.nodes.length }));
      // PRE-FIX CONTROL: the base list (a full card per proposal) — the row legs above would be red
      const OS = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
      const ROWPUSH = "    nodes.push(keyedRow(app, p, rows.get(p.id) || null, { badge: badges.get(p.adapterId) || null, open: isOpen, onToggle, onReview }));\n    if (isOpen) nodes.push(keyedCard(app, p, cards.get(p.id) || null));\n";
      ok(OS.split(ROWPUSH).length === 2, 'CONTROL setup: the row push is spelled once');
      // the copy lives in this section's own scratch dir, its relative imports made absolute (esbuild bundles it)
      const srcF = path.join(dir, 'channel-outbox-bf467-base.js');
      fs.writeFileSync(srcF, editAnchor(OS, ROWPUSH, '    nodes.push(keyedCard(app, p, cards.get(p.id) || null));\n', "src/lib/channel-outbox.js").replace(/from '\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src/lib', f)}'`).replace(/from '\.\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src', f)}'`));
      const outF = path.join(dir, 'channel-outbox-base.mjs');
      await esbuild.build({ entryPoints: [srcF], bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: outF, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
      const COF = await import(outF);
      const allF = COF.outboxNodes(app, null, OB, { view: 'all', open: new Set(), ...hooks });
      ok(rowsOf(allF.nodes).length === 0 && allF.nodes.filter((n) => n._cls.has('chan-prop')).length === 2, 'CONTROL: the base list draws a full stacked card per proposal and no row — the B-f467 legs would be red', JSON.stringify(allF.nodes.map((n) => n.className)));
      // ── lane channel-window-tidy (the owner, 2026-10-03, the SMC Gmail thread window: "这个已经处理过的提案堆在最下面有点浪费
      // 空间和交互起来很麻烦"): in the CONVERSATION WINDOW a waiting proposal keeps its full card, a DECIDED one is ONE line
      // (chip · drafter · when · recipients in a few words · first words) whose click opens the card IN PLACE; > 3 decided ⇒
      // the settled ones fold under "Handled proposals (N)"; an unknown / failed outcome is never folded; a sent one's card
      // jumps to the message; the open state is the window's (`ui`) and survives every redraw ──
      const T0 = { adapterId: 'gmail', adapterLabel: 'Gmail', convId: 't-tidy', title: 'Tidy thread', draftedBy: { kind: 'agent', id: 'a-1', name: 'Mail agent' }, sendAs: 'user', identity: { sentAs: 'user', marking: 'none' }, policy: { mode: 'review', reasons: ['authority'] } };
      const ENV7 = { anchorId: 'm-1', to: 'Ada <ada@example.com>, b@example.com', cc: '"Lee, Sam" <sam@example.com>, c@example.com, d@example.com, e@example.com, f@example.com', subject: 'Re: Q3', all: true };
      const TIDY = [
        { ...T0, id: 'p-t-wait', state: 'awaiting-approval', text: 'still waiting', at: 50 },
        { ...T0, id: 'p-t-sent', state: 'sent', text: 'Replaced the PDU.\nsecond line', replyEnvelope: ENV7, result: { vendorMessageId: 'm-sent', at: 41 }, at: 40, updatedAt: 41 },
        { ...T0, id: 'p-t-rej', state: 'rejected', text: 'rejected words', at: 30 },
        { ...T0, id: 'p-t-wd', state: 'withdrawn', text: 'withdrawn words', at: 20 },
        { ...T0, id: 'p-t-exp', state: 'expired', text: 'expired words', replyEnvelope: { to: '"Lee, Sam" <sam@example.com>' }, draftedBy: { kind: 'user' }, at: 10 },
      ];
      const tidyJudge = (M) => {
        const bad = [], jumps = [];
        const ui = { open: new Set(), fold: false };
        const onJump = (vid, at) => jumps.push([vid, at]);
        const s1 = M.renderInlineProposals(app, TIDY, null, { ui, onJump });
        const cardOf = (sec, id) => sec.children.find((c) => c.dataset.proposal === id) || null;
        const wait = cardOf(s1, 'p-t-wait');
        if (!wait || wait._cls.has('chan-prop-lined') || !wait._all().some((e) => e.dataset.approve === '1')) bad.push('the waiting proposal is not its full card');
        const ids = ['p-t-sent', 'p-t-rej', 'p-t-wd', 'p-t-exp'];
        const dec = ids.map((id) => cardOf(s1, id));
        if (!dec.every((c) => c && c._cls.has('chan-prop-lined') && c._cls.has('chan-prop-shut') && c._cls.has('chan-prop-infold') && c.children[0] && c.children[0]._cls.has('chan-prop-line'))) bad.push('a decided proposal is not a shut line under the fold: ' + JSON.stringify(dec.map((c) => c && c.className)));
        const fold = s1.children.find((c) => c._cls.has('chanwin-outbox-fold')) || null;
        if (!fold || fold.textContent !== 'Handled proposals (4)' || fold.getAttribute('aria-expanded') !== 'false' || s1._cls.has('chanwin-outbox-foldopen') || s1.children.indexOf(fold) > s1.children.indexOf(dec[0])) bad.push('no closed fold line "Handled proposals (4)" above the lines');
        const words = dec[0] && dec[0].children[0] ? dec[0].children[0].children.map((c) => c.textContent).filter(Boolean) : [];
        if (JSON.stringify(words) !== JSON.stringify(['sent', 'Mail agent', words[2], 'Reply all · 7 people', 'Replaced the PDU.'])) bad.push('the sent line: ' + JSON.stringify(words));
        const expWords = dec[3] && dec[3].children[0] ? dec[3].children[0].children.map((c) => c.textContent).filter(Boolean) : [];
        if (!(expWords[0] === 'expired' && expWords[1] === 'You' && expWords.includes('Reply · Lee, Sam'))) bad.push('the expired line: ' + JSON.stringify(expWords));
        if (fold) fold.click();
        if (!(s1._cls.has('chanwin-outbox-foldopen') && fold.getAttribute('aria-expanded') === 'true' && ui.fold === true)) bad.push('the fold line does not open in place');
        if (dec[0]) dec[0].children[0].click();
        if (!(dec[0] && !dec[0]._cls.has('chan-prop-shut') && dec[0].children[0].getAttribute('aria-expanded') === 'true' && ui.open.has('p-t-sent'))) bad.push('a click on the line does not open its card in place');
        const jb = dec[0] ? dec[0]._all().find((e) => e.dataset.jump === '1') : null;
        if (jb) jb.click();
        if (!(jb && jb.textContent === 'Jump to this message' && JSON.stringify(jumps) === '[["m-sent",41]]')) bad.push('the sent card does not jump to its message: ' + JSON.stringify(jumps));
        if (dec.slice(1).some((c) => c && c._all().some((e) => e.dataset.jump === '1'))) bad.push('an unsent card offers the jump');
        // a redraw (same records) keeps every element and both open states; a CHANGED record redraws its card, still open
        const s2 = M.renderInlineProposals(app, TIDY, s1, { ui, onJump });
        if (!(s2 === s1 && cardOf(s2, 'p-t-sent') === dec[0] && !dec[0]._cls.has('chan-prop-shut') && s2._cls.has('chanwin-outbox-foldopen') && cardOf(s2, 'p-t-rej') === dec[1] && dec[1]._cls.has('chan-prop-shut'))) bad.push('a redraw lost an element or an open state');
        const s3 = M.renderInlineProposals(app, TIDY.map((p) => (p.id === 'p-t-sent' ? { ...p, updatedAt: 42 } : p)), s2, { ui, onJump });
        const sent3 = cardOf(s3, 'p-t-sent');
        if (!(sent3 && sent3 !== dec[0] && !sent3._cls.has('chan-prop-shut'))) bad.push('a changed record\'s card came back shut');
        // three decided ⇒ no fold; an unknown outcome is a line OUTSIDE the fold, above it
        const s4 = M.renderInlineProposals(app, TIDY.slice(0, 4), null, {});
        if (s4.children.some((c) => c._cls.has('chanwin-outbox-fold') || c._cls.has('chan-prop-infold')) || !cardOf(s4, 'p-t-rej') || !cardOf(s4, 'p-t-rej')._cls.has('chan-prop-lined')) bad.push('three decided were folded');
        const s5 = M.renderInlineProposals(app, [...TIDY, { ...T0, id: 'p-t-unk', state: 'unknown', text: 'lost answer', at: 5 }], null, {});
        const unk = cardOf(s5, 'p-t-unk'), fold5 = s5.children.find((c) => c._cls.has('chanwin-outbox-fold'));
        if (!(unk && unk._cls.has('chan-prop-lined') && !unk._cls.has('chan-prop-infold') && fold5 && s5.children.indexOf(unk) < s5.children.indexOf(fold5) && fold5.textContent === 'Handled proposals (4)')) bad.push('an unknown outcome was folded away');
        return bad;
      };
      const tidyBad = tidyJudge(CO);
      ok(!tidyBad.length, 'lane channel-window-tidy: 1 waiting + 4 decided ⇒ the waiting card in full, the decided ones ONE line each (chip · drafter · when · "Reply all · 7 people" · the first words) under ONE closed line "Handled proposals (4)"', JSON.stringify(tidyBad));
      ok(!tidyBad.length, 'lane channel-window-tidy: the fold and a line open IN PLACE (same elements), a sent card offers "Jump to this message" (→ its vendor id + instant), a redraw keeps both open states; ≤ 3 decided never fold; an unknown outcome stays outside the fold');
      ok(CO.lineGist({ compose: { to: ['a@x.example'], cc: [] } }) === 'New message · a@x.example' && CO.lineGist({ compose: { to: ['a@x.example', 'B <b@x.example>'], cc: ['c@x.example'] } }) === 'New message · 3 people' && CO.lineGist({ replyEnvelope: { to: 'Bob <bob@x.example>' } }) === 'Reply · Bob' && CO.lineGist({ text: 'a chat reply' }) === '',
        'lane channel-window-tidy: the recipients in a few words — a compose to one names it, to many counts them; a mail reply says Reply / Reply all; a chat reply says nothing (its room is the window)');
      // PATCHED-COPY CONTROL: the shipped 2.369.203 inline section (a decided proposal drawn as its full card) — red here
      const OS2 = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
      const LINED = "{ compact: true, line: true, onLine, onJump }";
      ok(OS2.split(LINED).length === 2, 'CONTROL setup: the decided line is asked for once');
      const srcT = path.join(dir, 'channel-outbox-tidy-base.js');
      fs.writeFileSync(srcT, editAnchor(OS2, LINED, '{ compact: true }', "src/lib/channel-outbox.js").replace(/from '\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src/lib', f)}'`).replace(/from '\.\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src', f)}'`));
      const outT = path.join(dir, 'channel-outbox-tidy-base.mjs');
      await esbuild.build({ entryPoints: [srcT], bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: outT, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
      const tidyRed = tidyJudge(await import(outT));
      ok(tidyRed.length >= 1 && /not a shut line/.test(tidyRed[0] || ''), 'CONTROL: decided proposals drawn as full cards (the window the owner screenshotted) are caught by the same judge', JSON.stringify(tidyRed));
      // ── §OW lane outbox-window-scroll-filter (the owner, 2026-10-22, the Outbox window 「发件箱」 at 2.369.342: «1 条待我审批
      // 这一条在哪呢？而且这个界面需要优化下» + «这个窗口里不能滚动，只能拉长窗口才能看到下面那个要发的消息»): the head said 1 of 157
      // waits; under 「待审批」 the API section listed 20 executed / refused calls ABOVE the list and squeezed it — the one
      // waiting message — out of sight. THE OWNER'S SHAPE: 157 message proposals (1 awaiting), 20 API calls (none waiting) ──
      {
        const OC = require(path.join(REPO, 'src/outbox-census.js'));
        const CA = require(path.join(REPO, 'src/channel-api-card.js'));
        const W = require(path.join(REPO, 'src/api-call-words.js'));
        const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default;
        const tz = (k, prm = {}) => String(ZH[k] !== undefined ? ZH[k] : k).replace(/\{(\w+)\}/g, (m, x) => (prm[x] !== undefined ? String(prm[x]) : m));
        const LARK = { adapterId: 'lark', adapterLabel: 'Lark / 飞书', convKind: 'group', draftedBy: { kind: 'agent', id: 'a-1', name: '大开发' }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy'] } };
        const MSGS = [];
        for (let i = 0; i < 157; i++) MSGS.push({ ...LARK, id: `p-ow${i}`, convId: `oc_ow${i % 7}`, title: `项目群 ${i % 7}`, state: i === 101 ? 'awaiting-approval' : i % 9 ? 'sent' : 'rejected', text: i === 101 ? '今晚的发版说明：…' : `第 ${i} 条`, at: clock0 - (157 - i) * 60e3, updatedAt: clock0 - (157 - i) * 60e3, ttlAt: clock0 + 86400e3 });
        const PEND = MSGS[101];
        const api = (i, o) => ({ id: `api-ow${i}`, cred: 'lark-1', credLabel: 'Lark · ops', host: 'open.feishu.cn', headers: { 'content-type': 'application/json' }, digest: `d-${i}`, at: clock0 - 3600e3 + i * 60e3, ...o });
        const DEL = (i, mid) => api(i, { status: 'ran', principal: { name: '大开发' }, method: 'DELETE', path: `/open-apis/im/v1/messages/${mid}`, sensitive: 'delete', result: { status: 200, bytes: 36 } });
        const UP = (i) => api(i, { status: 'ran', principal: { name: '杂活' }, method: 'POST', path: '/open-apis/drive/v1/files/upload_all', body: JSON.stringify({ parent_node: 'doxlgPqF7a2b3c4d5e6f', file_name: `r${i}.png` }), bodyBytes: 512, sensitive: 'upload', result: { status: 200, bytes: 88 } });
        const APIS = [];
        for (let i = 0; i < 20; i++) APIS.push(i >= 4 && i < 7 ? UP(i) : i % 6 === 5 ? { ...DEL(i, `om_x100b4${i}aa`), status: 'rejected', decidedBy: 'user', result: null } : DEL(i, `om_x100b4${i}aa`));
        // ① THE PURE CENSUS — one count for the head and both sections
        const cen = OC.outboxCensus({ proposals: MSGS, apiCards: APIS, apiFate: CA.fateOf });
        const secOf = (c, k) => c.sections.find((x) => x.key === k);
        ok(cen.total === 177 && cen.waiting === 1 && secOf(cen, 'messages').total === 157 && secOf(cen, 'messages').waiting === 1 && secOf(cen, 'api').total === 20 && secOf(cen, 'api').waiting === 0,
          '§OW ① THE CENSUS over the owner\'s shape: the head = 1 waiting of 177 (157 message proposals, 1 waiting · 20 API calls, 0 waiting) — the head and the sections are ONE count', JSON.stringify({ total: cen.total, waiting: cen.waiting, s: cen.sections.map((x) => [x.key, x.total, x.waiting]) }));
        const aw = OC.outboxView(cen, null);
        const decided = (it) => (it.state ? it.state !== 'awaiting-approval' : CA.fateOf(it) !== 'pending');
        ok(aw.view === 'awaiting' && aw.sections.length === 2 && aw.sections[0].key === 'messages' && !aw.sections[0].folded && aw.sections[0].items.length === 1 && aw.sections[0].items[0] === PEND && aw.sections[1].key === 'api' && aw.sections[1].folded && aw.sections[1].items.length === 0 && !aw.sections.some((x) => x.items.some(decided)),
          '§OW ② 「待审批」 (the first view while one waits) = ONLY what waits — the waiting message FIRST; the API section (0 waiting) FOLDED to its summary line; no executed or refused item in any section', JSON.stringify(aw.sections.map((x) => [x.key, x.folded, x.items.map((i) => i.id)])));
        const all = OC.outboxView(cen, 'all');
        const newestFirst = (xs) => xs.every((x, i) => i === 0 || (xs[i - 1].at || 0) >= (x.at || 0));
        ok(all.view === 'all' && all.sections.map((x) => x.key).join() === 'messages,api' && all.sections[0].items.length === 157 && all.sections[1].items.length === 20 && all.sections.every((x) => !x.folded && newestFirst(x.items)),
          '§OW ③ 「全部」 = every item of every section, newest first (157 + 20)', JSON.stringify(all.sections.map((x) => [x.key, x.items.length])));
        // an API call that waits while no message does: ITS section comes first, the messages fold
        const cenB = OC.outboxCensus({ proposals: MSGS.map((m) => (m === PEND ? { ...m, state: 'sent' } : m)), apiCards: [...APIS, { ...UP(30), status: 'pending', result: null }], apiFate: CA.fateOf });
        const awB = OC.outboxView(cenB, null);
        ok(awB.view === 'awaiting' && awB.sections[0].key === 'api' && awB.sections[0].items.length === 1 && awB.sections[1].key === 'messages' && awB.sections[1].folded && cenB.waiting === 1,
          '§OW ④ a waiting API call is first under 「待审批」 and the message section (0 waiting) folds — every section obeys the filter', JSON.stringify(awB.sections.map((x) => [x.key, x.folded, x.items.length])));
        const cen0 = OC.outboxCensus({ proposals: MSGS.map((m) => ({ ...m, state: 'sent' })), apiCards: APIS, apiFate: CA.fateOf });
        ok(OC.outboxView(cen0, null).view === 'all' && OC.outboxView(cen0, 'awaiting').sections.every((x) => x.folded), '§OW ⑤ nothing waits ⇒ the first view is 「全部」; 「待审批」 picked anyway folds every section to its line');
        // ⑥ THE ROW'S WORDS (the card law): actor · action (named object only) · the policy chip · a short status; the ids,
        // HTTP 200 and the bytes are the card's fold lines; identical consecutive rows are ONE run
        const rmDel = CA.rowModel(APIS[0]), rmUp = CA.rowModel(APIS[4]), rmRej = CA.rowModel(APIS[11]);
        const wordsZh = (m) => CA.rowWords(m, { t: tz, lang: 'zh' });
        ok(wordsZh(rmDel) === '大开发 · 删除消息' && tz(rmDel.status.key) === '已执行' && tz(rmRej.status.key) === '已拒绝' && wordsZh(rmUp) === '杂活 · 上传文件到文件夹' && tz(rmDel.chip.key) === '删除 · 总是询问',
          '§OW ⑥ the row reads «大开发 · 删除消息» / «杂活 · 上传文件到文件夹», the policy a chip («删除 · 总是询问»), the outcome «已执行» / «已拒绝»', JSON.stringify([wordsZh(rmDel), wordsZh(rmUp), rmDel.status, rmRej.status]));
        const rowFace = [wordsZh(rmDel), wordsZh(rmUp), tz(rmDel.status.key)].join(' ');
        ok(!/om_|doxlg|\b200\b|\d+ ?B\b|https?:|\/open-apis/.test(rowFace) && rmDel.objectId === 'om_x100b40aa' && tz(CA.answerOf(APIS[0]).key, CA.answerOf(APIS[0]).params) === '返回：HTTP 200 · 36 B',
          '§OW ⑥ no id, HTTP status, size or path on the row; the object\'s id and «返回：HTTP 200 · 36 B» are its card\'s fold lines', rowFace);
        const runs = OC.runsOf(APIS.slice().sort((a, b) => b.at - a.at), (r) => CA.rowModel(r).runKey);
        const upRun = runs.find((r) => r.items[0].principal.name === '杂活');
        ok(upRun && upRun.items.length === 3 && runs.length < 20 && runs.reduce((n, r) => n + r.items.length, 0) === 20 && CA.rowModel({ ...UP(40), status: 'pending' }).runKey !== CA.rowModel({ ...UP(41), status: 'pending' }).runKey,
          `§OW ⑥ identical consecutive rows are ONE run — the three uploads ×3 (${runs.length} rows for 20 calls); a waiting call is never grouped`, JSON.stringify(runs.map((r) => r.items.length)));
        const handKeys = W.ROWS.length && [...fs.readFileSync(path.join(REPO, 'src/api-call-words.js'), 'utf-8').matchAll(/key: '([^']*\{object\}[^']*)'/g)].map((m) => m[1]);
        const JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
        const noBare = handKeys.filter((k) => !W.BARE[k] || ZH[W.BARE[k]] === undefined || JA[W.BARE[k]] === undefined || /\{object\}/.test(W.BARE[k]));
        ok(handKeys.length >= 10 && !noBare.length, `§OW ⑥ every hand phrase that names {object} has its object-less twin, in zh and ja (${handKeys.length})`, noBare);
        // ⑦ THE REAL WINDOW over the minimal DOM: the toolbar + ONE list; every section INSIDE the list in the census's order
        const OB = { proposals: MSGS, accounts: [{ id: 'lark', kind: 'lark', label: 'Lark / 飞书' }] };
        const route = async (url) => ({ json: async () => (/\/api\/channels\/outbox$/.test(String(url)) ? OB : /\/api\/channels\/api$/.test(String(url)) ? { cards: APIS } : { ok: true }) });
        const winOf = async (M) => {
          const content = new N('div');
          const app2 = { ...app, wm: { windows: new Map(), createWindow: () => ({ content, _listenerCtl: null }) }, ws: { onGlobal() {}, offGlobal() {} } };
          const keep = globalThis.fetch;
          globalThis.fetch = route;
          try { M.openChannelOutbox(app2); for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); } finally { globalThis.fetch = keep; }
          return content.children[0];
        };
        const judge = (root) => {
          const bad = [];
          const bar = root.children.find((c) => c._cls.has('jobs-toolbar')), list = root.children.find((c) => c._cls.has('chan-outbox-list'));
          if (!list || root.children.length !== 2) bad.push(`the window is not the toolbar over ONE list: ${root.children.map((c) => c.className).join(' | ')}`);
          const sum = bar && bar.querySelector('.jobs-summary');
          if (!sum || sum.textContent !== '1 awaiting your approval · 177 proposals') bad.push(`the head is not the census's: ${sum && sum.textContent}`);
          const apiRows = root.querySelectorAll('.chan-api-orow');
          if (apiRows.some((r) => r.dataset.fate !== 'pending')) bad.push(`under 「待审批」 ${apiRows.filter((r) => r.dataset.fate !== 'pending').length} executed / refused API rows`);
          if (list) {
            const firstRow = list._all().find((e) => e._cls.has('chan-orow'));
            if (!firstRow || firstRow.dataset.orow !== PEND.id) bad.push(`the first row is not the waiting one: ${firstRow && (firstRow.dataset.orow || firstRow.dataset.key)}`);
            if (list.querySelectorAll('.chan-orow').some((r) => r.dataset.orow && r.dataset.orow !== PEND.id)) bad.push('a decided message row under 「待审批」');
            const apiHead = list.querySelector('.chan-api-outbox .chan-outbox-sec');
            if (!apiHead || !apiHead.querySelector('.chan-outbox-sec-all') || apiHead.querySelector('.chan-outbox-sec-all').hidden) bad.push('the API section is not folded to its summary line + 「See them in All」');
          }
          return bad;
        };
        const root = await winOf(CO);
        const red = judge(root);
        ok(!red.length, '§OW ⑦ THE REAL WINDOW: the toolbar over ONE list (the API section INSIDE it); the head = the census (1 · 177); 「待审批」 shows the waiting message FIRST, no decided row, the API section folded to its line', JSON.stringify(red));
        const listW = root.children[1];
        const secs = listW.children.filter((c) => c._cls.has('chan-outbox-sec') || c._cls.has('chan-api-outbox'));
        ok(secs.length === 2 && secs[0].dataset.sec === 'messages' && secs[1].dataset.sec === 'api' && secs[0].querySelector('.chan-outbox-sec-words').textContent === 'Message proposals · 1 awaiting you · 157' && secs[1].querySelector('.chan-outbox-sec-words').textContent === 'API calls · 0 awaiting you · 20',
          '§OW ⑦ the sections\' counts come from the same census (messages 1 · 157, API calls 0 · 20) — the waiting section first', JSON.stringify(secs.map((c) => c.textContent.slice(0, 60))));
        // 「See them in All」 on the folded API head ⇒ 「全部」: every row newest first, the API calls as runs with ×n
        secs[1].querySelector('.chan-outbox-sec-all').fire('click');
        const allRows = listW.querySelectorAll('.chan-orow').filter((r) => r.dataset.orow);
        const apiRowsAll = listW.querySelectorAll('.chan-api-orow');
        const x3 = apiRowsAll.find((r) => r.querySelector('.chan-api-orow-count').textContent === '×3');
        ok(root.children[0].querySelector('[data-view="all"]')._cls.has('chan-seg-on') && allRows.length === 157 && allRows[0].dataset.orow === 'p-ow156' && apiRowsAll.length === runs.length && x3 && !x3.querySelector('.chan-api-orow-count').hidden && apiRowsAll.every((r) => !/om_|doxlg|\b200\b|\d+ ?B\b/.test(r.textContent)),
          `§OW ⑧ the folded head's 「See them in All」 switches to 「全部」: all 157 message rows newest first + the API calls as ${apiRowsAll.length} rows (the three uploads ONE row ×3), no id / HTTP status / size on any row`, JSON.stringify({ n: allRows.length, first: allRows[0] && allRows[0].dataset.orow, api: apiRowsAll.map((r) => r.textContent.slice(0, 50)) }));
        // ⑨ the fold: a run opens into its calls' cards — each card's ONE 技术细节 fold holds the id, HTTP 200 and the size
        const delRow = apiRowsAll.find((r) => /大开发/.test(r.textContent));
        delRow.fire('click');
        const cardsOpen = listW.querySelectorAll('.chan-api-card');
        const fold0 = cardsOpen[0] && cardsOpen[0].querySelector('.chan-api-tech');
        ok(cardsOpen.length === Number(delRow.dataset.count) && fold0 && /Object id: om_x100b4/.test(fold0.textContent) && /Answer: HTTP 200 · 36 B/.test(fold0.textContent) && !cardsOpen[0].querySelector('.chan-api-head'),
          '§OW ⑨ a row opens into the card of each of its calls; the object\'s id and «Answer: HTTP 200 · 36 B» sit in the card\'s 技术细节 fold (the row is never repeated)', JSON.stringify({ n: cardsOpen.length, count: delRow.dataset.count, fold: fold0 && fold0.textContent.slice(0, 200) }));
        // ⑩ RED CONTROL = the base's shape (2.369.342), rebuilt from THIS source (a shallow clone has no history): the API
        // section mounted BESIDE the list, drawing itself, outside the census — the judge above is red, each way
        const OS2 = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
        const MOUNT = "  const apiSec = apiOutboxSection(app, { onRecords: (recs) => { apiCards = recs; draw(last); }, onAll });\n";
        const PASS = "    const r = outboxNodes(app, list, ob, { view: pressAll ? 'all' : view, open, onToggle, onReview, apiCards, apiSection: apiSec, onAll });\n";
        ok(OS2.split(MOUNT).length === 2 && OS2.split(PASS).length === 2, '§OW CONTROL setup: the API section is mounted once and handed to the census once');
        const bdir = fs.mkdtempSync(path.join(ROOT, 'ow-base-'));
        const abs = (src) => src.replace(/from '\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src/lib', f)}'`).replace(/from '\.\.\/([^']+)'/g, (_, f) => `from '${path.join(REPO, 'src', f)}'`);
        fs.writeFileSync(path.join(bdir, 'channel-outbox.js'), abs(editAnchor(editAnchor(OS2, MOUNT, '  const apiSec = apiOutboxSection(app);\n  root.insertBefore(apiSec.el, list);\n', "src/lib/channel-outbox.js"), PASS, '    const r = outboxNodes(app, list, ob, { view, open, onToggle, onReview, onAll });\n', "src/lib/channel-outbox.js")));
        const bOut = path.join(bdir, 'channel-outbox-base.mjs');
        await esbuild.build({ entryPoints: [path.join(bdir, 'channel-outbox.js')], bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: bOut, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
        const redBase = judge(await winOf(await import(bOut)));
        ok(redBase.some((x) => /not the toolbar over ONE list/.test(x)) && redBase.some((x) => /head is not the census/.test(x)) && redBase.some((x) => /executed \/ refused API rows/.test(x)),
          '§OW ⑩ RED CONTROL (the base\'s shape): the API section BESIDE the list (the squeeze), the head counting 157 not 177, 「待审批」 listing the 20 executed / refused calls — the judge is red each way', JSON.stringify(redBase));
        // ⑪ THE CSS: the list is the window's scroll container and no child of it shrinks; the base had no such rule
        const cssNow = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8'), cssBase = cssNow.replace(/\n\.chan-outbox-list > \* \{ flex-shrink: 0; \}/, '').replace(/\n\.chan-outbox > \.jobs-toolbar \{ flex-shrink: 0; \}/, '');
        const lst = /\n\.chanwin-list \{([^}]*)\}/.exec(cssNow);
        const noShrink = (c) => /\n\.chan-outbox-list > \* \{ flex-shrink: 0; \}/.test(c) && /\n\.chan-outbox > \.jobs-toolbar \{ flex-shrink: 0; \}/.test(c);
        ok(lst && /flex: 1/.test(lst[1]) && /min-height: 0/.test(lst[1]) && /overflow-y: auto/.test(lst[1]) && noShrink(cssNow) && !noShrink(cssBase),
          '§OW ⑪ CSS: the list flexes (min-height 0, overflow-y auto) and none of its sections shrinks; the toolbar keeps its height — CONTROL: without the two rules (the base) the census is red');
      }
      // ═══ lane chat-proposal-card: THE THIRD PLACE — the agent's chat, the call row that filed it (chatProposalCards) ═══
      {
        const P0 = { id: 'p-cpc1', adapterId: 'gmail', adapterLabel: 'Gmail', convId: 't-cpc', title: 'Room access', kind: 'message', state: 'awaiting-approval', text: 'Approved — see you Tuesday', at: 1000, updatedAt: 1000,
          draftedBy: { kind: 'agent', id: 'a-1', name: 'Mail agent' }, sendAs: 'user', identity: { sentAs: 'user', marking: 'none' }, policy: { mode: 'review', reasons: ['authority'] },
          replyEnvelope: { anchorId: 'm-1', to: '"Lee, Sam" <sam@example.com>, b@example.com', cc: 'c@example.com', subject: 'Re: access', all: true } };
        let answer = [P0];
        const asked = [], heard = [];
        const fetch0 = globalThis.fetch;
        def('fetch', async (url, opts = {}) => { const u = String(url); if (u.startsWith('/api/channels/outbox?ids=')) { asked.push(decodeURIComponent(u.slice('/api/channels/outbox?ids='.length))); return { json: async () => ({ proposals: answer.map((p) => ({ ...p })) }) }; } return fetch0(url, opts); });
        const capp = { ...app, ws: { onGlobal: (fn) => heard.push(fn), offGlobal() {} } };
        const tick = () => new Promise((r) => setTimeout(r, 120));
        const span = (c) => { const s = new N('span'); s.className = c; return s; };
        // a call row as the chat draws it: .chat-tool-use > [the label, the witness's rows box > the conversation's row]
        const card = new N('div'); card.className = 'chat-msg';
        const use = new N('div'); use.className = 'chat-tool-use'; card.appendChild(use);
        const label = new N('div'); label.className = 'chat-tool-label'; use.appendChild(label);
        const rows = new N('div'); rows.className = 'chat-channel-touches'; use.appendChild(rows);
        const row = new N('button'); row.className = 'chat-channel-touch'; row.dataset.key = 'gmail/t-cpc'; row.append(span('cct-glyph'), span('cct-name'), span('cct-words'), span('cct-time')); rows.appendChild(row);
        body.appendChild(card);
        let counted = 0;
        CO.chatProposalCards(capp, card, [{ id: 'p-cpc1', key: 'gmail/t-cpc' }], { onCount: () => { counted++; } });
        await tick();
        const box = card.querySelector('.chat-chan-props');
        const c1 = box && box.querySelector('.chan-prop[data-proposal="p-cpc1"]');
        ok(asked.length === 1 && asked[0] === 'p-cpc1' && !!box && box.parentNode === use && use.children.indexOf(box) === use.children.indexOf(rows) + 1 && !!c1 && c1._cls.has('chan-prop-awaiting-approval')
          && !!c1.querySelector('.chan-prop-actions button[data-approve]') && !c1._cls.has('chan-prop-lined') && box.dataset.n === '1' && box.dataset.awaiting === '1' && counted === 1,   // a box born empty counts nothing; its first record moves it once
          'CPC ① the call row\'s ONE box (right after its conversation rows) holds THE card of the id its touch named — read through `?ids=` (the store), awaiting, whole, its Approve; the row\'s count moved once', JSON.stringify({ asked, n: box && box.dataset.n, counted }));
        const chip = row.querySelector('.cct-prop');
        ok(!!chip && chip.textContent === 'Proposal · Reply all to Lee, Sam +2 · awaiting your approval' && chip.dataset.state === 'awaiting-approval' && row.children.indexOf(chip) === row.children.length - 2 && row._cls.has('has-prop'),
          'CPC ① the chip on the conversation\'s row, before its time: «Proposal · Reply all to Lee, Sam +2 · awaiting approval» (the first To by name — a quoted comma is the name\'s —, the rest counted)', chip && chip.textContent);
        // ② ONE RECORD, THREE PLACES — the conversation window's inline card and the Outbox row draw the same record
        const sec = CO.renderInlineProposals(capp, [P0], null, {});
        const inl = sec && sec.querySelector('.chan-prop[data-proposal="p-cpc1"]');
        const orow = CO.renderProposalRow(capp, P0, {});
        ok(!!inl && inl.querySelector('.chan-prop-text').textContent === c1.querySelector('.chan-prop-text').textContent && orow.dataset.orow === 'p-cpc1' && orow.querySelector('.chan-orow-text').textContent === P0.text,
          'CPC ② ONE RECORD, THREE PLACES: the conversation window\'s card and the Outbox row draw the same id and text as the chat\'s card (one renderer, one record)');
        // ③ a decision elsewhere: the broadcast names it ⇒ re-read; the SAME box keeps ONE card, now its line; the chip the outcome
        answer = [{ ...P0, state: 'sent', updatedAt: 2000, result: { at: SENT_AT, sentAs: 'user', vendorMessageId: 'v-1' } }];
        heard.forEach((fn) => fn({ type: 'channel-outbox-updated', changed: ['p-cpc1'] }));
        await tick();
        const c2 = box.querySelector('.chan-prop[data-proposal="p-cpc1"]');
        ok(asked.length === 2 && card.querySelector('.chat-chan-props') === box && box.querySelectorAll('.chan-prop').length === 1 && !!c2 && c2._cls.has('chan-prop-sent') && c2._cls.has('chan-prop-lined') && c2._cls.has('chan-prop-shut') && box.dataset.awaiting === '0' && counted === 2,
          'CPC ③ a decision broadcast naming it ⇒ the SAME box, ONE card for the id (patched in place, never re-appended), folded to its ONE line; the waiting count moved (the fold re-words)', JSON.stringify({ asked: asked.length, n: box.querySelectorAll('.chan-prop').length, counted }));
        ok(row.querySelectorAll('.cct-prop').length === 1 && row.querySelector('.cct-prop') === chip && NEAR.test(chip.textContent) && chip.dataset.state === 'sent',
          'CPC ③ the SAME chip says what became of it: «… · sent · 12:14» (another day: its date in the page\'s one format — lane ui-language page-time)', chip.textContent);
        {   // r13456 (3): THE RED AT WILL — the same sent chip read on a clock a year on (the written day's fate at the new year)
          const was = clock0; let yearOn = '';
          clock0 = SENT_AT + 366 * 864e5; try { yearOn = CO.proposalChipText({ ...P0, state: 'sent', updatedAt: 2000, result: { at: SENT_AT, sentAs: 'user', vendorMessageId: 'v-1' } }); } finally { clock0 = was; }
          ok(!NEAR.test(yearOn) && yearOn.includes(String(new Date(SENT_AT).getFullYear())), 'CPC ③ RED: the same chip on a clock a year on says the sent day\'s year, and none of the four near forms holds (the leg above reads red there)', yearOn);
        }
        heard.forEach((fn) => fn({ type: 'channel-outbox-updated', changed: ['p-someone-else'] }));
        await tick();
        ok(asked.length === 2, 'CPC ③ a broadcast naming only other proposals re-reads nothing');
        // the chip's words, state by state and kind by kind (the device's language — en here)
        const W = (q) => CO.proposalChipText({ ...P0, ...q });
        const table = [
          [W({ state: 'rejected' }), 'Proposal · Reply all to Lee, Sam +2 · rejected'],
          [W({ state: 'expired' }), 'Proposal · Reply all to Lee, Sam +2 · expired'],
          [W({ state: 'failed' }), 'Proposal · Reply all to Lee, Sam +2 · failed'],
          [W({ replyEnvelope: { to: 'Ada <ada@example.com>' } }), 'Proposal · Reply to Ada · awaiting your approval'],
          [W({ replyEnvelope: null }), 'Proposal · Reply in Room access · awaiting your approval'],
          [W({ replyEnvelope: null, compose: { to: ['b@example.com'], cc: [], subject: 's' } }), 'Proposal · New message to b@example.com · awaiting your approval'],
          [W({ kind: 'reaction', reaction: { msg: 'm-1', key: 'thumbsup', op: 'add' } }), 'Proposal · a reaction · awaiting your approval'],
          [W({ kind: 'recall', recall: { msg: 'm-2' } }), 'Proposal · taking back your message · awaiting your approval'],
        ];
        const offT = table.filter(([got, want]) => got !== want);
        ok(!offT.length, 'CPC the chip\'s words = the card\'s (lane outbox-chip-door, ONE vocabulary): rejected, expired, failed; a reply to one person by name, a chat reply by its room, a new message, a reaction, a recall', JSON.stringify(offT));
        // ④ THE ACCESS RULE: the read answers nothing (the drafter no longer sees) ⇒ no card, no chip
        answer = [];
        heard.forEach((fn) => fn({ type: 'channel-outbox-updated', changed: [] }));   // an account-wide change names none: every chat card re-reads
        await tick();
        ok(asked.length === 3 && box.querySelectorAll('.chan-prop').length === 0 && box.hidden === true && !row.querySelector('.cct-prop') && !row._cls.has('has-prop') && box.dataset.n === '0',
          'CPC ④ the read answers nothing (its drafter no longer sees the conversation) ⇒ the card and the chip are gone; an account-wide broadcast (no ids) re-reads');
        // ⑤ the row filed nothing any more ⇒ the box goes
        CO.chatProposalCards(null, card, []);
        ok(!card.querySelector('.chat-chan-props') && !row.querySelector('.cct-prop'), 'CPC ⑤ a call row with no filed proposal has no box and no chip');
        card.remove();
        def('fetch', fetch0);
      }
      // ── lane outbox-session-chip (the owner, 2026-11-05: «一个 agent 可能发多个 Outbox draft，有的要改有的不改，很难 keep track 每个
      // session 发了哪些、哪些被改过»): ① the PURE verdict over fixtures (0 / 1 / many; waiting / edited / replaced / partly / sent
      // mixes; a helper conversation is its own) + ② its two mutants; ③ the real card and row say «edited by you» / «replaced»;
      // ④ the chip's words and accent; ⑤ the real window's «drafted by» filter over the minimal DOM (the chip, its removal, the
      // door again, «replaced» → the newer one, the card's menu); ⑥ the session menu's «Outbox of this conversation». Round 2
      // (acceptance r1): N1 the chip and the filtered window are ONE verdict over the SAME rows — message proposals AND the
      // conversation's raw-API calls (keyed by the record's conv id) — + its mutant (r1's proposals-only chip); N2 an older view
      // never overwrites a newer one (a fresh bundle of the feed) + its mutants; N4 the card menu's words name the drafting agent.
      // Every leg runs under its own name (a missing module is RED by name, never a crash) ──
      {
        const legOSC = async (name, fn) => { let r; try { r = await fn(); } catch (e) { r = [false, String((e && e.stack) || e).slice(0, 400)]; } ok(!!(r && r[0]), 'OSC ' + name, r && (typeof r[1] === 'string' ? r[1] : JSON.stringify(r[1]))); return !!(r && r[0]); };
        const OC_PATH = path.join(REPO, 'src/outbox-chip.js');
        let O = null;
        try { O = require(OC_PATH); } catch {}
        const CA = 'c0ffee00-0000-4000-8000-00000000a001', CB = 'c0ffee00-0000-4000-8000-00000000b002', CH = 'c0ffee00-0000-4000-8000-00000000c003', CE = 'c0ffee00-0000-4000-8000-00000000e004';
        const ag = (id, name) => ({ kind: 'agent', id, name });
        const XB = { adapterId: 'lark', adapterLabel: 'Lark / 飞书', convId: 'oc_osc', title: 'Ops room', convKind: 'group', sendAs: 'user', identity: { sentAs: 'user', marking: 'none' }, policy: { mode: 'review', reasons: ['channel-policy'] } };
        const at = (k) => ({ at: clock0 - k * 60e3, updatedAt: clock0 - k * 60e3 });
        const FX = [
          { ...XB, ...at(1), id: 'p-osc-w', state: 'awaiting-approval', text: 'The second try, waiting', draftedBy: ag(CA, 'Writer'), replaces: 'p-osc-old', ttlAt: clock0 + 86400e3 },
          { ...XB, ...at(2), id: 'p-osc-e', state: 'sent', edited: true, text: 'Edited, then sent', originalText: 'The agent wrote this', draftedBy: ag(CA, 'Writer'), result: { vendorMessageId: 'om_osc1', parts: [{ part: 'text', ok: true }] } },
          { ...XB, ...at(3), id: 'p-osc-pt', state: 'sent', text: 'With a file that did not land', draftedBy: ag(CA, 'Writer'), result: { vendorMessageId: 'om_osc2', parts: [{ part: 'text', ok: true }, { part: 'attachment', name: 'r.pdf', ok: false }] } },
          { ...XB, ...at(4), id: 'p-osc-old', state: 'withdrawn', replacedBy: 'p-osc-w', withdrawal: { by: ag(CA, 'Writer'), why: 'replaced by p-osc-w', at: clock0 - 60e3 }, text: 'The first try', draftedBy: ag(CA, 'Writer') },
          { ...XB, ...at(5), id: 'p-osc-f', state: 'failed', text: 'This one failed', draftedBy: ag(CA, 'Writer') },
          { ...XB, ...at(6), id: 'p-osc-u', state: 'unknown', text: 'Outcome unknown', draftedBy: ag(CA, 'Writer') },
          { ...XB, ...at(7), id: 'p-osc-b1', state: 'awaiting-approval', text: 'The reviewer asks', draftedBy: ag(CB, 'Reviewer'), ttlAt: clock0 + 86400e3 },
          { ...XB, ...at(8), id: 'p-osc-b2', state: 'rejected', text: 'Rejected', draftedBy: ag(CB, 'Reviewer') },
          { ...XB, ...at(9), id: 'p-osc-h', state: 'awaiting-approval', text: 'A helper conversation drafted this', draftedBy: ag(CH, 'Writer helper'), ttlAt: clock0 + 86400e3 },
          { ...XB, ...at(10), id: 'p-osc-me', state: 'sent', text: 'My own words', draftedBy: { kind: 'user', id: null, name: null } },
          { ...XB, ...at(11), id: 'p-osc-x', state: 'sent', text: 'No drafter recorded', draftedBy: null },
          { ...XB, ...at(12), id: 'p-osc-wb', state: 'sent', text: 'A shell conversation (no claude id)', draftedBy: ag('webui:wv-9', 'Shell') },
        ];
        // N1: the raw-API calls (the record shape server/channel-api.js proposalView serves: `conv` = the drafter's id, the
        // principal beside it); one names its agent only by a display name — nobody's (a name is never a key)
        const CQ = 'c0ffee00-0000-4000-8000-00000000f005', CN = 'c0ffee00-0000-4000-8000-00000000a009';   // CN: the id a resume gives Writer (row B-8e40)
        const apiOf = (id, conv, status, k, extra = {}) => ({ id, status, cred: 'lark-1', credLabel: 'Lark · ops', host: 'open.feishu.cn', method: 'POST', path: `/open-apis/im/v1/messages/${id}`, digest: `d-${id}`, tier: 'write-ask', ...(conv ? { conv, principal: { kind: 'agent', id: conv, name: 'x' } } : { principal: { name: 'Writer' } }), ...at(k), ...extra });
        const APIX = [
          apiOf('api-osc-ap', CA, 'pending', 1.5),
          apiOf('api-osc-ar', CA, 'ran', 2.5, { result: { status: 200, bytes: 36 } }),
          apiOf('api-osc-bp', CB, 'pending', 3.5),
          apiOf('api-osc-qp', CQ, 'pending', 4.5),
          apiOf('api-osc-nm', null, 'pending', 5.5),
        ];
        let CAC = null, CEN = null;
        try { CAC = require(path.join(REPO, 'src/channel-api-card.js')); CEN = require(path.join(REPO, 'src/outbox-census.js')); } catch {}
        const FATE = { apiFate: CAC ? CAC.fateOf : undefined };
        const KA = O ? O.conversationKeys({ claudeId: CA, backendSessionId: CA, webuiId: 'wv-1' }) : [CA];
        const KB = O ? O.conversationKeys({ claudeId: CB, backendSessionId: CB, webuiId: 'wv-2' }) : [CB];
        const J = JSON.stringify;
        // the legs over a verdict module `M` (the real one, or a mutant) — each returns [pass, detail]
        const chipLegs = (M) => [
          ['① the PURE verdict src/outbox-chip.js exists (outboxChipOf / outboxFilterOf / conversationKeys)', () => [!!M && typeof M.outboxChipOf === 'function' && typeof M.outboxFilterOf === 'function' && typeof M.conversationKeys === 'function', M ? Object.keys(M) : 'no module']],
          ['① a conversation with NO proposal: every count 0 (no chip)', () => { const v = M.outboxChipOf({ proposals: FX, apiCards: APIX }, [CE], FATE); return [J(v) === J({ total: 0, waiting: 0, edited: 0, sent: 0, partly: 0, failed: 0, replaced: 0, calls: 0 }), v]; }],
          ['① ONE proposal awaiting the owner: total 1, waiting 1', () => { const v = M.outboxChipOf({ proposals: [FX[0]] }, KA); return [v.total === 1 && v.waiting === 1 && v.edited === 0 && v.sent === 0, v]; }],
          ['① MANY: only the proposals THIS conversation drafted count — 6 of 12 (another conversation\'s, a helper\'s, the owner\'s own and a drafter-less one are not its own)', () => { const v = M.outboxChipOf({ proposals: FX }, KA); return [v.total === 6, v]; }],
          ['① the mix: 1 waiting · 1 edited by you · 1 sent whole · 1 partly sent · 1 failed · 1 replaced (an UNKNOWN outcome is not a failure)', () => { const v = M.outboxChipOf({ proposals: FX }, KA); return [v.waiting === 1 && v.edited === 1 && v.sent === 1 && v.partly === 1 && v.failed === 1 && v.replaced === 1, v]; }],
          ['① another conversation: its own 2 (1 waiting, 1 rejected) — never the first\'s', () => { const v = M.outboxChipOf({ proposals: FX }, KB); return [v.total === 2 && v.waiting === 1 && v.sent === 0, v]; }],
          ['① children: a subagent drafts under its parent\'s id (counted as the parent\'s own, no rule); a helper conversation is its own session — on its own chip, not its parent\'s', () => { const h = M.outboxChipOf({ proposals: FX }, [CH]), a = M.outboxChipOf({ proposals: FX }, KA); return [h.total === 1 && h.waiting === 1 && a.total === 6, { helper: h, parent: a.total }]; }],
          ['① the keys: a conversation is found by any id it drafts under (claude id, or webui:<id> when it has none); one key or the list', () => { const k = M.conversationKeys({ claudeId: CA, backendSessionId: CA, webuiId: 'wv-1' }); const w = M.conversationKeys({ webuiId: 'wv-9' }); return [J(k) === J([CA, 'webui:wv-1']) && M.outboxChipOf({ proposals: FX }, CA).total === 6 && J(w) === J(['webui:wv-9']) && M.outboxChipOf({ proposals: FX }, w).total === 1 && M.outboxChipOf({ proposals: FX }, []).total === 0, { k, w }]; }],
          ['② the filter keeps EVERY state of its conversation — the replaced card too — in the list\'s order; no filter = the whole list', () => { const f = M.outboxFilterOf(FX, { keys: KA }).map((p) => p.id); return [J(f) === J(['p-osc-w', 'p-osc-e', 'p-osc-pt', 'p-osc-old', 'p-osc-f', 'p-osc-u']) && M.outboxFilterOf(FX, null).length === FX.length && M.outboxFilterOf(FX, { keys: [] }).length === FX.length, f]; }],
          ['② the filter and the chip agree: the filtered list\'s length IS the chip\'s total, its waiting the chip\'s waiting', () => { const f = M.outboxFilterOf(FX, { keys: KA }), v = M.outboxChipOf({ proposals: FX }, KA); return [f.length === v.total && f.filter((p) => p.state === 'awaiting-approval').length === v.waiting, { f: f.length, v }]; }],
          ['② the raw-API cards of the same conversation (`conv` = its drafter id) are its own too', () => { const c = M.apiFilterOf([{ id: 'api-1', conv: CA }, { id: 'api-2', conv: CB }, { id: 'api-3', principal: { id: CA } }], { keys: KA }).map((r) => r.id); return [J(c) === J(['api-1', 'api-3']), c]; }],
          ['N1 the chip counts the SAME rows the filtered window shows — its message proposals AND its raw-API calls: 6 + 2 = 8, 1 + 1 waiting, 2 calls', () => { const v = M.outboxChipOf({ proposals: FX, apiCards: APIX }, KA, FATE); return [v.total === 8 && v.waiting === 2 && v.calls === 2 && v.sent === 1 && v.failed === 1, v]; }],
          ['N1 the chip\'s total / waiting ARE the window\'s head census — outboxCensus over outboxRowsOf (the call the window makes), for every conversation', () => {
            const off = [];
            for (const K of [KA, KB, [CQ], [CE], [CH]]) {
              const v = M.outboxChipOf({ proposals: FX, apiCards: APIX }, K, FATE);
              const c = CEN.outboxCensus({ ...M.outboxRowsOf({ proposals: FX, apiCards: APIX }, { keys: K }), apiFate: FATE.apiFate });
              if (v.total !== c.total || v.waiting !== c.waiting) off.push({ K: K[0].slice(-4), chip: [v.total, v.waiting], window: [c.total, c.waiting] });
            }
            return [typeof M.outboxRowsOf === 'function' && !off.length, off];
          }],
          ['N1 a conversation whose ONLY Outbox row is a pending API call: total 1, waiting 1 (it wears the chip)', () => { const v = M.outboxChipOf({ proposals: FX, apiCards: APIX }, [CQ], FATE); return [v.total === 1 && v.waiting === 1 && v.calls === 1, v]; }],
          ['N1 an API call is its conversation\'s by the id the record carries (conv, else principal.id) — never by a display name', () => { const v = M.outboxChipOf({ apiCards: [APIX[4]] }, KA, FATE); const p = M.outboxChipOf({ apiCards: [{ ...APIX[4], principal: { kind: 'agent', id: CA, name: 'Writer' } }] }, KA, FATE); return [v.total === 0 && p.total === 1, { byName: v.total, byId: p.total }]; }],
          ['GO row B-8e40 an open filter goes on with the conversation it shows: a proposal and an API call it has shown each add the id they carry now, also where nobody could say it for a while in between; what it never showed, or showed only in such a while, adds none; a draft filed after the change by the earlier id, opened again, adds none either; with nothing to add it is the same object', () => {
            const f = { keys: [CA], name: 'Writer' }, was = { proposals: FX, apiCards: APIX }, one = (x, id, more) => x.map((r) => (r.id === id ? { ...r, ...more } : r)), P2 = one(one(FX, 'p-osc-w', { drafterNow: CN }), 'p-osc-b1', { drafterNow: CE }), A2 = one(one(APIX, 'api-osc-ap', { convNow: CN }), 'api-osc-bp', { convNow: CE });
            const unsaid = { proposals: FX.map((p) => ({ ...p, drafterUnsaid: 'unread' })), apiCards: APIX.map((r) => ({ ...r, convUnsaid: 'unread' })) }, drafts = { proposals: P2, apiCards: APIX }, both = { proposals: P2, apiCards: A2 };
            const again = (more) => ({ proposals: [...P2, { ...FX.find((p) => p.id === 'p-osc-w'), id: 'p-osc-again', ...more }], apiCards: APIX });   // the earlier id, opened again, files one; then its conversation gets a third id
            /** the filter after these draws, one behind the other */
            const after = (...draws) => { let on = f, held = null; for (const d of draws) ({ filter: on, held } = M.filterGoesOn(on, held, d)); return on; }, keys = (...draws) => after(...draws).keys.join().replaceAll(CA, 'A').replaceAll(CN, 'NOW').replaceAll(CE, 'OTHER');
            const v = { drafts: keys(was, drafts), calls: keys(was, { proposals: FX, apiCards: A2 }), late: keys(both, both), between: keys(was, unsaid, both), inside: keys(unsaid, both), stranger: keys(was, drafts, again(), again({ drafterNow: CE })), same: after(was, was) === f, none: M.filterGoesOn(null, null, was).filter === null };
            return [v.drafts === 'A,NOW' && v.calls === 'A,NOW' && v.late === 'A' && v.between === 'A,NOW' && v.inside === 'A' && v.stranger === 'A,NOW' && v.same && v.none, v];
          }],
          ['N1 a bare array (r1\'s proposals-only call) is refused by name — never read as «no API calls»', () => { let e = null; try { M.outboxChipOf(FX, KA); } catch (x) { e = x; } return [!!e && /\{proposals, apiCards\}/.test(e.message), e ? e.message : 'no throw']; }],
        ];
        for (const [n, fn] of chipLegs(O)) await legOSC(n, fn);
        // the MUTANTS — the verdict's source with one line changed, loaded from this section's scratch dir
        const mutant = async (name, from, to) => {
          const src = fs.readFileSync(OC_PATH, 'utf-8');
          // B-0d3e: the anchor judged BY NAME — a moved or doubled anchor throws with it and the file, and legOSC reports the throw
          // as the red row of this mutant's own leg (never a crash, never a silent pass)
          const n = src.split(from).length - 1;
          if (n !== 1) throw new Error(`ANCHOR (${name}, src/outbox-chip.js): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the mutant builds nothing`);
          const f = path.join(dir, `outbox-chip-${name}.js`);
          fs.writeFileSync(f, editAnchor(editAnchor(src, from, to, "src/outbox-chip.js"), "require('./outbox-census.js')", `require(${JSON.stringify(path.join(REPO, 'src/outbox-census.js'))})`, "src/outbox-chip.js"));
          return require(f);
        };
        await legOSC('MUTANT the chip counting EVERY proposal (no drafter filter) ⇒ RED by name on the «only this conversation» legs', async () => {
          const M = await mutant('count-all', '  const mine = outboxRowsOf(rows, { keys });\n', '  const mine = outboxRowsOf(rows, null);\n');
          const red = [];
          for (const [n, fn] of chipLegs(M)) { let r; try { r = fn(); } catch { r = [false]; } if (!r[0]) red.push(n); }
          return [red.some((n) => /only the proposals THIS conversation drafted count/.test(n)) && red.some((n) => /a conversation with NO proposal/.test(n)) && red.some((n) => /another conversation/.test(n)), red];
        });
        await legOSC('MUTANT the filter dropping «replaced» cards ⇒ RED by name on the «every state» leg', async () => {
          const M = await mutant('drop-replaced', 'return keys.length ? list.filter((p) => draftedByAny(p, keys)) : list;', 'return keys.length ? list.filter((p) => draftedByAny(p, keys) && !p.replacedBy) : list;');
          const red = [];
          for (const [n, fn] of chipLegs(M)) { let r; try { r = fn(); } catch { r = [false]; } if (!r[0]) red.push(n); }
          return [red.length >= 1 && red.some((n) => /the filter keeps EVERY state/.test(n)), red];
        });
        await legOSC('MUTANT N1 the tip\'s proposals-only chip (the census fed no API call) ⇒ RED by name on the N1 legs', async () => {
          const M = await mutant('proposals-only', '  const c = outboxCensus({ proposals: mine.proposals, apiCards: mine.apiCards, apiFate: fate });\n', '  const c = outboxCensus({ proposals: mine.proposals, apiCards: [], apiFate: fate });\n');
          const red = [];
          for (const [n, fn] of chipLegs(M)) { let r; try { r = fn(); } catch { r = [false]; } if (!r[0]) red.push(n); }
          return [red.some((n) => /^N1 the chip counts the SAME rows/.test(n)) && red.some((n) => /^N1 the chip's total \/ waiting ARE the window's head census/.test(n)) && red.some((n) => /^N1 a conversation whose ONLY Outbox row is a pending API call/.test(n)), red];
        });
        await legOSC('MUTANT GO the filter taking the id of rows it never showed, of rows it showed while nobody could say whose they are, or of what the earlier id files once its conversation has gone on ⇒ RED by name on the «goes on» leg alone', async () => {
          const out = [];
          for (const [name, from, to] of [['goes-on-all', 'r && had.has(r.id) && (', 'r && ('], ['goes-on-unsaid', 'if (!r.drafterUnsaid && !r.convUnsaid && !left', 'if (!left'], ['goes-on-stranger', ' && !left.has(String(r.drafterNow || r.convNow || filed(r)))', '']]) {
            const M = await mutant(name, from, to);
            for (const [n, fn] of chipLegs(M)) { let r; try { r = fn(); } catch { r = [false]; } if (!r[0]) out.push(`${n.slice(0, 3)}${['late', 'inside', 'stranger'].map((k) => (r[1] || {})[k]).join(' ')}`); }
          }
          return [J(out) === J(['GO A,NOW,OTHER A,NOW,OTHER A,NOW,OTHER', 'GO A A,NOW A,NOW', 'GO A A A,NOW,OTHER']), out];
        });
        await legOSC('① ONE «partly sent» predicate: the card\'s chip reads src/outbox-chip.js partlySent (channel-outbox.js keeps no copy)', () => {
          const s = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
          return [/import \{[^}]*\bpartlySent\b[^}]*\} from '\.\.\/outbox-chip\.js';/.test(s) && !/const partlySent = /.test(s) && O.partlySent(FX[2]) && !O.partlySent(FX[1]), 'import / local copy'];
        });
        // ③ THE REAL CARD + ROW (the bundle above): «edited by you» / «replaced» by name; «replaced» is a door to the newer one
        const shown = [];
        const appM = { ...app, openChannelOutbox: (o) => { shown.push(o); } };
        const marks = (root) => root._all().filter((e) => e._cls.has('chan-prop-mark')).map((e) => e.textContent);
        await legOSC('③ the real card says «edited by you» beside its state when the owner edited the text', () => { const c = CO.renderProposalCard(appM, FX[1]); const h = c.querySelector('.chan-prop-head'); return [!!h && h.querySelectorAll('.chan-prop-mark-edited').length === 1 && h.querySelector('.chan-prop-mark-edited').textContent === 'edited by you' && txt(c, 'chan-prop-state') === 'sent', h && marks(h)]; });
        await legOSC('③ the real card says «replaced» on a draft its agent replaced; a press shows the NEWER one through the ONE Outbox door', () => {
          const c = CO.renderProposalCard(appM, FX[3]);
          const b = c.querySelector('.chan-prop-head .chan-prop-mark-replaced');
          shown.length = 0;
          if (b) b.onclick({ stopPropagation() {} });
          return [!!b && b.tagName === 'BUTTON' && b.textContent === 'replaced' && b.dataset.replacedBy === 'p-osc-w' && txt(c, 'chan-prop-state') === 'withdrawn' && J(shown) === J([{ show: 'p-osc-w' }]), { marks: marks(c), shown }];
        });
        await legOSC('③ the Outbox ROW says the same by name (edited by you / replaced / partly sent / withdrawn); a plain sent one says only its state', () => {
          const rows = Object.fromEntries(['p-osc-e', 'p-osc-old', 'p-osc-pt', 'p-osc-b2'].map((id) => [id, CO.renderProposalRow(appM, FX.find((p) => p.id === id))]));
          const sub = (id) => [txt(rows[id], 'chan-prop-state'), ...marks(rows[id])].join(' | ');
          const got = Object.fromEntries(Object.keys(rows).map((id) => [id, sub(id)]));
          return [got['p-osc-e'] === 'sent | edited by you' && got['p-osc-old'] === 'withdrawn | replaced' && got['p-osc-pt'] === 'partly sent' && got['p-osc-b2'] === 'rejected', got];
        });
        // ④ + ⑤ + ⑥: one more bundle — the window module, the client's outbox state and the menu registry, ONE copy of each
        let OSC = null, oscErr = null;
        try {
          const oOut = path.join(dir, 'osc-entry.mjs');
          const lib = (f) => JSON.stringify(path.join(REPO, 'src/lib', f));
          await esbuild.build({ stdin: { contents: `export * from ${lib('channel-outbox.js')};\nexport { menuItems } from ${lib('contributions.js')};\nexport * from ${lib('outbox-feed.js')};\n`, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'osc-entry.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: oOut, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
          OSC = await import(oOut);
        } catch (e) { oscErr = e; }
        await legOSC('④ the chip module bundles (the window, the client\'s outbox state, the menu registry)', () => [!!OSC && typeof OSC.outboxChipFace === 'function', oscErr && String(oscErr.message || oscErr).slice(0, 400)]);
        await legOSC('④ the chip\'s words: «Outbox · 6» + «1 waiting» with the accent class while one awaits the owner; the tooltip names the mix', () => {
          const f = OSC.outboxChipFace(O.outboxChipOf({ proposals: FX }, KA));
          return [!!f && f.text === 'Outbox · 6' && f.waiting === '1 waiting' && /\bchat-status-outbox\b/.test(f.cls) && /\bchat-status-outbox-waiting\b/.test(f.cls) && /\bchat-status-clickable\b/.test(f.cls) && /1 edited by you/.test(f.tip) && /1 partly sent/.test(f.tip) && /1 replaced/.test(f.tip), f];
        });
        await legOSC('④ nothing waits ⇒ «Outbox · 2», no accent, no «waiting»; nothing drafted ⇒ NO chip (null)', () => {
          const f = OSC.outboxChipFace({ total: 2, waiting: 0, edited: 0, sent: 1, partly: 0, failed: 0, replaced: 0 }), z = OSC.outboxChipFace(O.outboxChipOf({ proposals: FX }, [CE]));
          return [!!f && f.text === 'Outbox · 2' && f.waiting === '' && !/chat-status-outbox-waiting/.test(f.cls) && z === null, { f, z }];
        });
        await legOSC('④ N1 the chip\'s words over both sections: «Outbox · 8» + «2 waiting» (6 proposals + 2 API calls, 1 + 1 waiting), the tooltip says «2 API calls»; a conversation with only a pending API call: «Outbox · 1» + «1 waiting»', () => {
          const f = OSC.outboxChipFace(O.outboxChipOf({ proposals: FX, apiCards: APIX }, KA, FATE)), q = OSC.outboxChipFace(O.outboxChipOf({ proposals: FX, apiCards: APIX }, [CQ], FATE));
          return [!!f && f.text === 'Outbox · 8' && f.waiting === '2 waiting' && /2 API calls/.test(f.tip) && !!q && q.text === 'Outbox · 1' && q.waiting === '1 waiting' && /chat-status-outbox-waiting/.test(q.cls), { f: f && [f.text, f.waiting, f.tip], q: q && [q.text, q.waiting] }];
        });
        await legOSC('④ ONE chip bar: the status bar draws the Outbox chip from this face, keyed, right AFTER the Artifacts chip (its click = the filtered Outbox door)', () => {
          const sb = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf-8');
          const ia = sb.indexOf("chip('artifacts', "), io = sb.indexOf("chip('outbox', o.cls, o.tip, "), ir = sb.indexOf("chip('remote', ");
          return [ia > 0 && io > ia && io < ir && /const face = outboxChipFace\(v\);/.test(sb) && /const obEl = e\.target\.closest\('\.chat-status-outbox'\);/.test(sb) && /this\._onOpenOutbox\?\.\(\);/.test(sb), { ia, io, ir }];
        });
        // ⑤ the REAL window over the minimal DOM, opened by the chip's door (a filter)
        const OBX = { proposals: FX, accounts: [{ id: 'lark', kind: 'lark', label: 'Lark / 飞书' }] };
        const calls = [], created = [];
        const content = new N('div');
        const SESS = [{ sessionId: CA, claudeSessionId: CA, backendSessionId: CA, webuiId: 'wv-1', name: 'Writer', status: 'live' }, { sessionId: CE, claudeSessionId: CE, backendSessionId: CE, webuiId: 'wv-5', name: 'Quiet one', status: 'live' }];
        const appW = { ...app, openChannelOutbox: (o) => { calls.push(o); }, sidebar: { _allSessions: SESS }, wm: { windows: new Map(), createWindow: (spec) => { created.push(spec); return { content, _listenerCtl: null }; }, revealWindow() {} }, ws: { onGlobal() {}, offGlobal() {} } };
        const keepF = globalThis.fetch;
        // a settle: the window's reads are promise steps (setImmediate runs after every queued one), a timer every 5th for good measure
        const tick = async (n = 20) => { for (let i = 0; i < n; i++) await new Promise((r) => (i % 5 === 4 ? setTimeout(r, 0) : setImmediate(r))); };
        let win = null;
        globalThis.fetch = async (url) => ({ ok: true, json: async () => (/\/api\/channels\/outbox$/.test(String(url)) ? OBX : /\/api\/channels\/api$/.test(String(url)) ? { cards: [] } : { ok: true }) });
        try { if (OSC) { win = OSC.openChannelOutbox(appW, { filter: { keys: KA, name: 'Writer' } }); await tick(); } } catch (e) { oscErr = e; } finally { globalThis.fetch = keepF; }
        const listW = () => content.children[0] && content.children[0].querySelector('.chan-outbox-list');
        const rowIds = () => (listW() ? listW().querySelectorAll('.chan-orow').map((r) => r.dataset.orow) : []);
        const sumW = () => (content.children[0] && content.children[0].querySelector('.jobs-summary') || { textContent: null }).textContent;
        await legOSC('⑤ opened with the chip\'s filter (lane outbox-chip-door: on what WAITS): a removable «drafted by Writer» chip at the TOP of the list; only Writer\'s waiting card; the head counts all of Writer\'s', () => {
          const l = listW(), first = l && l.children[0];
          const ids = rowIds();
          return [!!first && first._cls.has('chan-outbox-filter') && txt(first, 'chan-outbox-filter-text') === 'drafted by Writer' && !!first.querySelector('.chan-outbox-filter-x') && J(ids) === J(['p-osc-w']) && sumW() === '1 awaiting your approval · 6 proposals' && content.children[0].children.length === 2, { first: first && first.className, ids, sum: sumW() }];
        });
        await legOSC('⑤ …its «All» lists EVERY state of Writer\'s, newest first (the replaced one too)', () => {
          const b = (v) => content.children[0].querySelector(`[data-view="${v}"]`);
          b('all').onclick();
          const ids = rowIds();
          b('awaiting').onclick();
          return [J(ids) === J(['p-osc-w', 'p-osc-e', 'p-osc-pt', 'p-osc-old', 'p-osc-f', 'p-osc-u']), ids];
        });
        await legOSC('⑤ the filter is the window\'s view state: its openSpec stays bare (never persisted, never replayed)', () => [!!win && created.length === 1 && J(created[0].openSpec) === J({ action: 'openChannelOutbox' }) && typeof win._outboxDoor === 'function', created[0] && created[0].openSpec]);
        const segOn = () => { const r = content.children[0]; const on = r ? r.querySelectorAll('.chan-seg .jobs-btn').filter((b) => b._cls.has('chan-seg-on')) : []; return on.length === 1 ? on[0].dataset.view : on.map((b) => b.dataset.view).join('+'); };
        await legOSC('⑤ removing the chip (its ×) shows the WHOLE Outbox again — the chip gone, the head counting every proposal, the census\'s own first view (r3 m3: the filter\'s All went with it — the 3 waiting rows)', () => {
          const x = listW() && listW().querySelector('.chan-outbox-filter-x');
          if (x) x.click();
          const ids = rowIds();
          return [!!x && !listW().querySelector('.chan-outbox-filter') && segOn() === 'awaiting' && J(ids.slice().sort()) === J(['p-osc-b1', 'p-osc-h', 'p-osc-w']) && sumW() === `3 awaiting your approval · ${FX.length} proposals`, { ids, seg: segOn(), sum: sumW() }];
        });
        await legOSC('⑤ the door again (another conversation): ONE filter — «drafted by Reviewer», the head its 2 cards, what waits first', () => {
          win._outboxDoor({ filter: { keys: KB, name: 'Reviewer' } });
          const l = listW();
          return [txt(l.children[0], 'chan-outbox-filter-text') === 'drafted by Reviewer' && J(rowIds()) === J(['p-osc-b1']) && sumW() === '1 awaiting your approval · 2 proposals', { ids: rowIds(), sum: sumW() }];
        });
        await legOSC('⑤ «replaced» in the filtered list → the newer proposal: its card opens under its row (the same filter keeps it)', () => {
          win._outboxDoor({ filter: { keys: KA, name: 'Writer' } });
          content.children[0].querySelector('[data-view="all"]').onclick();   // the owner's All: the replaced card is under it
          const old = listW().querySelectorAll('.chan-orow').find((r) => r.dataset.orow === 'p-osc-old');
          const b = old && old.querySelector('.chan-prop-mark-replaced');
          calls.length = 0;
          if (b) b.onclick({ stopPropagation() {} });
          const asked = J(calls);
          win._outboxDoor(calls[0] || {});
          const kids = listW().children;
          const iRow = kids.findIndex((c) => c.dataset.orow === 'p-osc-w');
          const card = kids[iRow + 1];
          const held = [asked === J([{ show: 'p-osc-w' }]) && iRow > 0 && !!card && card._cls.has('chan-prop') && card.dataset.proposal === 'p-osc-w' && txt(listW().children[0], 'chan-outbox-filter-text') === 'drafted by Writer', { asked, iRow, card: card && card.className }];
          content.children[0].querySelector('[data-view="awaiting"]').onclick();
          return held;
        });
        await legOSC('⑤ a filter with none of its proposals in the list says so (never the empty Outbox\'s teaching line)', () => {
          win._outboxDoor({ filter: { keys: [CE], name: 'Quiet one' } });
          const hint = listW().querySelector('.empty-hint');
          return [!!hint && hint.textContent === 'This conversation has no proposal in the Outbox list.' && rowIds().length === 0, hint && hint.textContent];
        });
        await legOSC('⑤ a door that names no filter (⚙ Outbox…, the panel\'s button) shows the WHOLE Outbox again — an earlier filter is never kept silently (every proposal counted; the census\'s first view)', () => {
          win._outboxDoor({ filter: { keys: KA, name: 'Writer' } });
          const before = rowIds().length;
          win._outboxDoor({});
          return [before === 1 && !listW().querySelector('.chan-outbox-filter') && segOn() === 'awaiting' && rowIds().length === 3 && sumW() === `3 awaiting your approval · ${FX.length} proposals`, { before, after: rowIds().length, seg: segOn(), sum: sumW() }];
        });
        await legOSC('⑤ N4 a card\'s menu: right-click a row ⇒ «Only drafts by Writer» (the words name the DRAFTING agent) ⇒ the ONE filter door with the drafter\'s keys as the session list knows them', () => {
          win._outboxDoor({ filter: null });
          const allBtn = content.children[0].querySelector('[data-view="all"]');
          if (allBtn) allBtn.onclick();   // the owner picks All (the sent row is under it)
          const row = listW().querySelectorAll('.chan-orow').find((r) => r.dataset.orow === 'p-osc-e');
          calls.length = 0;
          let prevented = false;
          row.oncontextmenu({ clientX: 20, clientY: 20, preventDefault() { prevented = true; }, target: row });
          const menu = body.querySelector('.context-menu');
          const item = menu && menu.children.find((c) => c.textContent === 'Only drafts by Writer');
          if (item) item.onclick({ stopPropagation() {} });
          if (menu) menu.remove();
          const c0 = calls[0] && calls[0].filter;
          return [prevented && !!item && !!c0 && J(c0.keys) === J([CA, 'webui:wv-1']) && c0.name === 'Writer', { item: !!item, calls }];
        });
        await legOSC('⑤ the owner\'s own draft offers no «Only drafts by …» (it belongs to no conversation)', () => {
          const row = OSC.renderProposalRow(appW, FX.find((p) => p.id === 'p-osc-me'));
          let prevented = false;
          row.oncontextmenu({ clientX: 20, clientY: 20, preventDefault() { prevented = true; }, target: row });
          return [!prevented && !body.querySelector('.context-menu') && OSC.drafterFilterOf(appW, FX.find((p) => p.id === 'p-osc-me')) === null, prevented];
        });
        // ⑥ THE SESSION MENU's door — over the client's outbox state (one copy)
        await legOSC('⑥ the session\'s right-click menu: «Outbox of this conversation» on a session that drafted proposals (opens the ONE filter), none on one that drafted none', () => {
          OSC.noteOutbox(OBX);
          const ctx = (s) => ({ app: appW, s, displayName: s.name, state: {} });
          const itA = OSC.menuItems('session-card', ctx(SESS[0])).find((i) => i.label === 'Outbox of this conversation');
          const itE = OSC.menuItems('session-card', ctx(SESS[1])).find((i) => i.label === 'Outbox of this conversation');
          calls.length = 0;
          if (itA) itA.action();
          const f = calls[0] && calls[0].filter;
          return [!!itA && !itE && !!f && J(f.keys) === J([CA, 'webui:wv-1']) && f.name === 'Writer' && OSC.currentOutbox() === OBX, { a: !!itA, e: !!itE, calls }];
        });
        await legOSC('⑤ a SECOND Outbox window in the same page life draws (its API records already held — the base threw before the section existed: a blank window from every door)', async () => {
          const card = { id: 'api-osc1', status: 'ran', cred: 'lark-1', credLabel: 'Lark · ops', host: 'open.feishu.cn', method: 'DELETE', path: '/open-apis/im/v1/messages/om_osc9', at: clock0 - 1000, conv: CB, principal: { name: 'Reviewer' }, tier: 'write-ask', sensitive: 'delete', result: { status: 200, bytes: 36 } };
          const route = async (url) => ({ ok: true, json: async () => (/\/api\/channels\/outbox$/.test(String(url)) ? OBX : /\/api\/channels\/api$/.test(String(url)) ? { cards: [card] } : { ok: true }) });
          const openOne = async () => {
            const c2 = new N('div');
            const a2 = { ...appW, wm: { windows: new Map(), createWindow: () => ({ content: c2, _listenerCtl: null }), revealWindow() {} } };
            const keep = globalThis.fetch;
            globalThis.fetch = route;
            let err = null;
            try { OSC.openChannelOutbox(a2); await tick(); } catch (e) { err = e; } finally { globalThis.fetch = keep; }
            const l = c2.children[0] && c2.children[0].querySelector('.chan-outbox-list');
            return { err: err && String(err.message || err), rows: l ? l.querySelectorAll('.chan-orow').length : -1, head: (c2.children[0] && c2.children[0].querySelector('.jobs-summary') || {}).textContent || null };
          };
          // r2: a read of the records still in flight from an earlier leg (the feed's own subscription) would be SHARED by the first
          // open, leaving nothing held for the second — the leg would hold vacuously; it settles first, and the heads say the
          // API card IS held (the census counts it: the proposals + 1)
          await tick();
          const held = `3 awaiting your approval · ${FX.length + 1} proposals`;
          const first = await openOne(), second = await openOne();
          return [!first.err && !second.err && first.rows > 0 && second.rows === first.rows && first.head === held && second.head === held, { first, second, held }];
        });
        // ── N1 (acceptance r1): THE FILTERED WINDOW'S HEAD AND THE CHAT CHIP ARE ONE VERDICT OVER THE SAME ROWS ──
        const openWith = async (opts, outbox, cards) => {
          const c = new N('div');
          const a = { ...appW, wm: { windows: new Map(), createWindow: () => ({ content: c, _listenerCtl: null }), revealWindow() {} } };
          const keep = globalThis.fetch;
          globalThis.fetch = async (url) => ({ ok: true, json: async () => (/\/api\/channels\/outbox$/.test(String(url)) ? outbox : /\/api\/channels\/api$/.test(String(url)) ? { cards } : { ok: true }) });
          let w = null;
          try { w = OSC.openChannelOutbox(a, opts); await tick(); } finally { globalThis.fetch = keep; }
          const root = c.children[0];
          return { w, root, head: root && (root.querySelector('.jobs-summary') || {}).textContent, list: root && root.querySelector('.chan-outbox-list') };
        };
        await legOSC('N1 the filtered window (its API section fed the conversation\'s calls by their conv id) says «2 awaiting your approval · 8 proposals», lists its waiting call and under «All» its 2 calls; the chip over the client\'s rows says «Outbox · 8» + «2 waiting» — the same numbers', async () => {
          const r = await openWith({ filter: { keys: KA, name: 'Writer' } }, OBX, APIX);
          const apiOf = () => (r.list ? r.list.querySelectorAll('.chan-api-orow').map((x) => x.dataset.key).sort() : []);
          const waitingRows = apiOf();
          if (r.root) r.root.querySelector('[data-view="all"]').onclick();
          const apiRows = apiOf();
          const v = OSC.conversationOutbox(KA), f = OSC.outboxChipFace(v);
          return [r.head === '2 awaiting your approval · 8 proposals' && v.total === 8 && v.waiting === 2 && !!f && f.text === 'Outbox · 8' && f.waiting === '2 waiting' && J(waitingRows) === J(['api-osc-ap']) && J(apiRows) === J(['api-osc-ap', 'api-osc-ar']), { head: r.head, v: [v.total, v.waiting], f: f && [f.text, f.waiting], waitingRows, apiRows }];
        });
        await legOSC('N1 a conversation whose ONLY Outbox row is a pending API call: the session menu offers «Outbox of this conversation» (the same verdict), its chip says «Outbox · 1» + «1 waiting», the door opens its ONE filter', async () => {
          const SQ = { sessionId: CQ, claudeSessionId: CQ, backendSessionId: CQ, webuiId: 'wv-6', name: 'Caller', status: 'live' };
          const it = OSC.menuItems('session-card', { app: appW, s: SQ, displayName: 'Caller', state: {} }).find((i) => i.label === 'Outbox of this conversation');
          const f = OSC.outboxChipFace(OSC.conversationOutbox(OSC.sessionKeysOf(SQ)));
          calls.length = 0;
          if (it) it.action();
          const c0 = calls[0] && calls[0].filter;
          const r = c0 ? await openWith({ filter: c0 }, OBX, APIX) : null;
          const apiRows = r && r.list ? r.list.querySelectorAll('.chan-api-orow').map((x) => x.dataset.key) : [];
          return [!!it && !!f && f.text === 'Outbox · 1' && f.waiting === '1 waiting' && !!c0 && J(c0.keys) === J([CQ, 'webui:wv-6']) && !!r && r.head === '1 awaiting your approval · 1 proposals' && J(apiRows) === J(['api-osc-qp']), { it: !!it, f: f && [f.text, f.waiting], keys: c0 && c0.keys, head: r && r.head, apiRows }];
        });
        // ── N2 (acceptance r1): AN OLDER VIEW NEVER OVERWRITES A NEWER ONE ──
        await legOSC('N2 the window\'s read answered OLDER than a push the client already holds draws the push\'s view (the newer), and the client keeps it', async () => {
          const newer = { ...OBX, proposals: FX.slice(0, 2), at: 9e12 + 2000 }, older = { ...OBX, proposals: FX.slice(0, 1), at: 9e12 + 1000 };
          OSC.noteOutbox(newer, { push: true });
          const r = await openWith({}, older, []);
          return [r.head === '1 awaiting your approval · 2 proposals' && OSC.currentOutbox() === newer, { head: r.head, held: OSC.currentOutbox() && OSC.currentOutbox().at }];
        });
        // the feed in a FRESH bundle per variant (module state of its own): outbox-feed.js + the API records' module; a variant
        // swaps one file's source (the mutants), loaded from this section's scratch dir
        const feedBundle = async (name, swaps = {}) => {
          const out = path.join(dir, `osc-feed-${name}.mjs`);
          const lib = (f) => JSON.stringify(path.join(REPO, 'src/lib', f));
          const swap = { name: 'swap', setup(b) { for (const [f, src] of Object.entries(swaps)) b.onLoad({ filter: new RegExp(`/src/lib/${f.replace('.', '\\.')}$`) }, () => ({ contents: src, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
          await esbuild.build({ stdin: { contents: `export * from ${lib('outbox-feed.js')};\nexport { refreshApiCards, onApiCards } from ${lib('channel-api-card-view.js')};\n`, resolveDir: path.join(REPO, 'src/lib'), sourcefile: `osc-feed-${name}.js`, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion, swap] });
          return import(out);
        };
        const reply = (x) => ({ ok: true, json: async () => x });
        const feedLegs = (F) => {
          const WS = { hs: [], onGlobal(fn) { this.hs.push(fn); }, onStateChange() {} };
          const emit = (m) => WS.hs.forEach((fn) => fn(m));
          return [
            ['N2 a read answered AFTER a newer push (the first read in flight, the push lands, then the read resolves): the push\'s view stays held and the reader never goes back to the older', async () => {
              let release = null;
              const keep = globalThis.fetch;
              globalThis.fetch = (url) => (/\/api\/channels\/outbox$/.test(String(url)) ? new Promise((res) => { release = () => res(reply({ proposals: [FX[0]], at: 1000 })); }) : Promise.resolve(reply({ cards: [] })));
              const seen = [];
              try {
                const off = F.onOutbox({ ws: WS }, (rows) => seen.push(rows.proposals.length));
                emit({ type: 'channel-outbox-updated', changed: ['p-osc-e'], outbox: { proposals: [FX[0], FX[1]], at: 2000 } });
                if (release) release();
                await tick();
                off();
              } finally { globalThis.fetch = keep; }
              const held = F.currentOutbox();
              return [!!release && !!held && held.at === 2000 && held.proposals.length === 2 && seen[seen.length - 1] === 2 && !seen.includes(1), { seen, at: held && held.at }];
            }],
            ['N2 the rule: a newer read replaces; a read stamped the same instant as the held push is dropped (never re-told); a push of the same instant replaces; an unstamped view is taken', () => {
              const seen = [];
              const off = F.onOutbox({ ws: WS }, (rows) => seen.push(rows.proposals.length));
              seen.length = 0;
              F.noteOutbox({ proposals: [], at: 5000 });
              F.noteOutbox({ proposals: [FX[0]], at: 5000 });
              F.noteOutbox({ proposals: [FX[0], FX[1]], at: 5000 }, { push: true });
              F.noteOutbox({ proposals: [FX[0]], at: 4000 });
              F.noteOutbox({ proposals: [FX[2]] });
              off();
              return [J(seen) === J([0, 2, 1]), seen];
            }],
            ['N2 the raw-API rows: a channel-api-updated that lands while their read is in flight reads ONCE more when it ends — the chip follows the later answer', async () => {
              let n = 0, release = null;
              const keep = globalThis.fetch;
              globalThis.fetch = (url) => {
                if (!/\/api\/channels\/api$/.test(String(url))) return Promise.resolve(reply({ proposals: [], at: 0 }));
                const i = n++;
                return i === 0 ? new Promise((res) => { release = () => res(reply({ cards: [APIX[0]] })); }) : Promise.resolve(reply({ cards: [{ ...APIX[0], status: 'ran' }, APIX[1]] }));
              };
              try {
                F.refreshApiCards();
                emit({ type: 'channel-api-updated' });
                if (release) release();
                await tick();
              } finally { globalThis.fetch = keep; }
              const v = F.conversationOutbox(KA);
              return [n === 2 && v.calls === 2 && v.waiting === 0, { reads: n, calls: v.calls, waiting: v.waiting }];
            }],
          ];
        };
        let FEED = null, feedErr = null;
        try { FEED = await feedBundle('real'); } catch (e) { feedErr = e; }
        await legOSC('N2 the feed bundles on its own (outbox-feed + the API records)', () => [!!FEED && typeof FEED.noteOutbox === 'function' && typeof FEED.conversationOutbox === 'function', feedErr && String(feedErr.message || feedErr).slice(0, 300)]);
        for (const [n, fn] of feedLegs(FEED)) await legOSC(n, fn);   // no module ⇒ each leg RED by its own name
        const srcOf = (f) => { try { return fs.readFileSync(path.join(REPO, 'src/lib', f), 'utf-8'); } catch { return ''; } };
        const feedSrc = srcOf('outbox-feed.js'), cardSrc = srcOf('channel-api-card-view.js');
        const redOf = async (F) => { const red = []; for (const [n, fn] of feedLegs(F)) { let r; try { r = await fn(); } catch { r = [false]; } if (!r[0]) red.push(n); } return red; };
        await legOSC('MUTANT N2 the feed taking every view (no `at` rule) ⇒ RED by name on the read-after-push leg', async () => {
          const GUARD = '  if (a !== null && h !== null && (a < h || (a === h && !push))) return latest;\n';
          if (feedSrc.split(GUARD).length !== 2) return [false, 'the `at` rule is not spelled once'];
          const red = await redOf(await feedBundle('no-at', { 'outbox-feed.js': feedSrc.replace(GUARD, '') }));
          return [red.some((n) => /^N2 a read answered AFTER a newer push/.test(n)) && red.some((n) => /^N2 the rule:/.test(n)), red];
        });
        await legOSC('MUTANT the API records dropping a change that lands mid-read (the base\'s dedupe) ⇒ RED by name on the raw-API leg', async () => {
          const DEDUPE = '  if (inflight) { if (changed) again = true; return inflight; }\n';
          if (cardSrc.split(DEDUPE).length !== 2) return [false, 'the in-flight line is not spelled once'];
          const red = await redOf(await feedBundle('dedupe', { 'channel-api-card-view.js': cardSrc.replace(DEDUPE, '  if (inflight) return inflight;\n') }));
          return [red.some((n) => /^N2 the raw-API rows:/.test(n)), red];
        });
        // ── B-d3d3 (lane outbox-chip-door, through the real feed): THE CHAT'S API ROW SAYS ITS PROPOSAL'S FATE — a decision writes no
        //    touch, so the row is re-worded from the shared API records: the REAL channel-api-card-view read (its last GOOD read —
        //    the adversarial read r1: a failed read kept, an id filed after the read on its way), the REAL re-word pass of
        //    channel-touch-view and the REAL Channels chip menu painter over this section's DOM; each variant a FRESH bundle ──
        const fateBundle = async (name, swaps = {}, { view = true } = {}) => {
          const out = path.join(dir, `osc-fate-${name}.mjs`);
          const lib = (f) => JSON.stringify(path.join(REPO, 'src/lib', f));
          const swap = { name: 'swap', setup(b) {
            b.onLoad({ filter: /\/src\/lib\/i18n-(zh|ja)\.js$/ }, () => ({ contents: 'export default {};', loader: 'js' }));   // English words: the dictionaries stay out
            for (const [f, src] of Object.entries(swaps)) b.onLoad({ filter: new RegExp(`/src/${f.replace('.', '\\.')}$`) }, () => ({ contents: src, loader: 'js', resolveDir: path.dirname(path.join(REPO, 'src', f)) }));
          } };
          const contents = `export { apiFateLookup, refreshApiCards } from ${lib('channel-api-card-view.js')};\nexport { rowWords } from ${JSON.stringify(path.join(REPO, 'src/channel-touch.js'))};\n`
            + (view ? `export { rewordApiRows } from ${lib('channel-touch-view.js')};\nexport { ChatStatusBar } from ${lib('chat-status-bar.js')};\n` : '');
          await esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: `osc-fate-${name}.js`, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion, swap] });
          return import(out);
        };
        const ROW = { key: 'cred-1/~api/k1', ops: { api: 1 }, proposalId: 'pa', title: 'POST /v1/items' };
        const tW = (k, p = {}) => String(k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
        const WAIT = 'API call POST /v1/items · awaiting you', REJ = 'API call POST /v1/items · Rejected', BARE = 'API call POST /v1/items';
        let apiCalls = 0;
        const answer = (cards) => { const keep = globalThis.fetch; globalThis.fetch = (url) => { if (/\/api\/channels\/api$/.test(String(url))) apiCalls++; return Promise.resolve(reply(/\/api\/channels\/api$/.test(String(url)) ? cards : { proposals: [], at: 0 })); }; return () => { globalThis.fetch = keep; }; };
        const readWith = async (F, cards) => { const back = answer(cards); try { await F.refreshApiCards({ changed: true }); await tick(); } finally { back(); } };
        const said = (F, row = ROW) => F.rowWords(row, tW, { apiFateOf: F.apiFateLookup() });
        // THE RECORDS (in order — one bundle's module state): no read · a decision · a failed read · an id on its way · one lookup
        const recLegs = (F) => [
          ['D3 no read landed (none yet, or one answered with an error): no lookup — the row says what its call filed', async () => {
            const before = F.apiFateLookup();
            await readWith(F, { error: 'down' });
            return [before === null && F.apiFateLookup() === null && said(F) === WAIT, { before, after: F.apiFateLookup() }];
          }],
          ['D3 the person rejects: the next good read words the row «· Rejected»', async () => {
            await readWith(F, { cards: [{ id: 'pa', status: 'pending', at: Date.now() }] });
            const w0 = said(F);
            await readWith(F, { cards: [{ id: 'pa', status: 'rejected', decidedBy: 'user', at: Date.now() }] });
            return [w0 === WAIT && said(F) === REJ, { w0, w1: said(F) }];
          }],
          ['D3 a FAILED read after a good one keeps the fate (r1 finding 6: it emptied the records — the waiting row read like a call that ran unasked)', async () => {
            await readWith(F, null);
            const a = said(F);
            await readWith(F, { error: 'down' });
            return [a === REJ && said(F) === REJ, { a, b: said(F) }];
          }],
          ['D3 an id the good read does not hold, first asked AFTER that read began, is on its way: «awaiting you», ONE more read asked; once a read begun after it lands without it ⇒ the call alone (r1 finding 7)', async () => {
            const fresh = { ...ROW, key: 'cred-1/~api/k9', proposalId: 'pz' };
            const back = answer({ cards: [{ id: 'pa', status: 'rejected', decidedBy: 'user', at: Date.now() }] });
            let w0, n0, n1;
            try { n0 = apiCalls; w0 = said(F, fresh); await tick(); await tick(); n1 = apiCalls; } finally { back(); }
            const w1 = said(F, fresh);
            return [w0 === WAIT && n1 === n0 + 1 && w1 === BARE, { w0, asked: n1 - n0, w1 }];
          }],
          ['D3 an id a good read held that a later good read no longer holds is GONE: the call alone at once, no read asked', async () => {
            await readWith(F, { cards: [] });
            const n0 = apiCalls, w = said(F); await tick();
            return [w === BARE && apiCalls === n0, { w, asked: apiCalls - n0 }];
          }],
          ['D3 ONE lookup serves every row until the next good read (r1 finding 8)', async () => {
            const a = F.apiFateLookup(), b = F.apiFateLookup();
            await readWith(F, { cards: [] });
            return [!!a && a === b && F.apiFateLookup() !== a, null];
          }],
        ];
        // THE VIEWS over the REAL DOM painters: the tool card's box (rewordApiRows) and the Channels chip's menu
        const rowEl = (row, text) => { const r = new N('button'); r.className = 'chat-channel-touch'; r._row = row; const w = new N('span'); w.className = 'cct-words chat-status-dim'; w.textContent = text; r.append(w); return r; };
        const boxOf = (...rows) => { const b = new N('div'); b.className = 'chat-channel-touches'; b.isConnected = true; b.append(...rows); return b; };
        const words = (b) => b.children.map((r) => r.querySelector('.cct-words').textContent);
        const menuOf = (row, text) => { const m = new N('div'); m.isConnected = true; const it = new N('div'); it.className = 'chat-status-dropdown-item chat-status-channel-row'; it._row = row; const sub = new N('div'); const w = new N('div'); w.className = 'chat-status-dim chat-status-channel-words'; w.textContent = text; const st = new N('div'); st.className = 'chat-status-channel-states'; st.dataset.said = '[]'; sub.append(w, st); it.append(sub); m.append(it); return m; };
        const viewLegs = (F) => [
          ['D3 the tool card\'s box: pending → rejected re-words the row in place, once; the read row beside it untouched; a held id gone ⇒ the call alone; a box gone from the page leaves the set', async () => {
            const box = boxOf(rowEl(ROW, WAIT), rowEl({ key: 'gmail/c1', ops: { read: 2 }, title: 'x' }, 'read 2 messages'));
            const gone = boxOf(rowEl(ROW, WAIT)); gone.isConnected = false;
            const boxes = new Set([box, gone]);
            await readWith(F, { cards: [{ id: 'pa', status: 'pending', at: Date.now() }] });
            const m0 = F.rewordApiRows(boxes, F.apiFateLookup()).length, w0 = words(box)[0];
            await readWith(F, { cards: [{ id: 'pa', status: 'rejected', decidedBy: 'user', at: Date.now() }] });
            const m1 = F.rewordApiRows(boxes, F.apiFateLookup()).length, w1 = words(box), m2 = F.rewordApiRows(boxes, F.apiFateLookup()).length;
            await readWith(F, { cards: [] });
            F.rewordApiRows(boxes, F.apiFateLookup());
            const w3 = words(box)[0];
            return [m0 === 0 && w0 === WAIT && m1 === 1 && w1[0] === REJ && w1[1] === 'read 2 messages' && m2 === 0 && w3 === BARE && boxes.size === 1 && boxes.has(box), { m0, w0, m1, w1, m2, w3, size: boxes.size }];
          }],
          ['D3 the Channels chip\'s open menu: its API row is re-worded in place by the painter every feed change calls (_paintChannelRowStates)', async () => {
            await readWith(F, { cards: [{ id: 'pa', status: 'rejected', decidedBy: 'user', at: Date.now() }] });
            const menu = menuOf(ROW, WAIT);
            F.ChatStatusBar.prototype._paintChannelRowStates.call({ _channelMenu: menu, _channelRowStateWords: () => [] });
            const got = menu.querySelector('.chat-status-channel-words').textContent;
            return [got === REJ, got];
          }],
          ['D3 the open Channels menu FOLLOWS the API records themselves (the readers\' should, 00:05Z): a records read re-words it with no outbox push; a closed menu lets go', async () => {
            await readWith(F, { cards: [{ id: 'pa', status: 'pending', at: Date.now() }] });
            const menu = menuOf(ROW, WAIT);
            const P = F.ChatStatusBar.prototype;
            const bar = { _channelMenu: menu, _channelRowStateWords: () => [], _app: null, _apiMenuOff: null, _paintChannelRowStates: P._paintChannelRowStates };
            P._followApiRecords.call(bar);
            await tick();
            await readWith(F, { cards: [{ id: 'pa', status: 'rejected', decidedBy: 'user', at: Date.now() }] });
            const got = menu.querySelector('.chat-status-channel-words').textContent, held = !!bar._apiMenuOff;
            menu.isConnected = false;
            await readWith(F, { cards: [] });
            return [got === REJ && held && bar._apiMenuOff === null, { got, held, after: bar._apiMenuOff }];
          }],
        ];
        let FATEMOD = null, fateModErr = null;
        try { FATEMOD = await fateBundle('real'); } catch (e) { fateModErr = e; }
        await legOSC('D3 the fate bundle builds (the API records, the row words, the re-word pass, the chip\'s menu painter)', () => [!!FATEMOD && typeof FATEMOD.rewordApiRows === 'function' && typeof FATEMOD.apiFateLookup === 'function' && typeof FATEMOD.ChatStatusBar === 'function', fateModErr && String(fateModErr.message || fateModErr).slice(0, 300)]);
        for (const [n, fn] of [...recLegs(FATEMOD), ...viewLegs(FATEMOD)]) await legOSC(n, fn);
        const redOfLegs = async (legs) => { const red = []; for (const [n, fn] of legs) { let r; try { r = await fn(); } catch { r = [false]; } if (!r[0]) red.push(n); } return red; };
        // (the words' own control — the fate unread ⇒ «awaiting you» — is test-channel-touch ⑦'s PURE copy: no bundle spent here)
        const recMutant = (name, from, to, legRe) => legOSC(`MUTANT B-d3d3 ${name} (channel-api-card-view.js) ⇒ RED by name on its leg`, async () => {
          if (cardSrc.split(from).length !== 2) return [false, `the line is not spelled once: ${from.slice(0, 60)}`];
          const red = await redOfLegs(recLegs(await fateBundle(name.replace(/\W+/g, '-'), { 'lib/channel-api-card-view.js': cardSrc.replace(from, to) }, { view: false })));
          return [red.some((n) => legRe.test(n)), red];
        });
        await recMutant('the good read never kept', ' if (r && Array.isArray(r.cards)) { good = r.cards; goodSeq = seq; lookup = null; }', '', /^D3 the person rejects/);
        await recMutant('a failed read taken as the records', 'if (r && Array.isArray(r.cards)) { good = r.cards;', '{ good = (r && r.cards) || [];', /^D3 a FAILED read/);
        await recMutant('an id on its way read as gone', "      return firstSeen.get(k) >= at ? { fate: 'pending', status: null } : null;", '      return null;', /^D3 an id the good read does not hold/);
        await legOSC('MUTANT B-d3d3 the open menu never following the records (chat-status-bar.js) ⇒ RED by name on the follow leg', async () => {
          const sbSrc = srcOf('chat-status-bar.js');
          const FROM = '    if (!this._apiMenuOff) this._apiMenuOff = onApiCards(';
          if (sbSrc.split(FROM).length !== 2) return [false, 'the follow line is not spelled once'];
          const red = await redOfLegs(viewLegs(await fateBundle('menu-unfollowed', { 'lib/chat-status-bar.js': sbSrc.replace(FROM, '    if (false) this._apiMenuOff = onApiCards(') })));
          return [red.some((n) => /^D3 the open Channels menu FOLLOWS/.test(n)), red];
        });
        await legOSC('MUTANT B-d3d3 the chip\'s menu painter never re-wording an API row (chat-status-bar.js) ⇒ RED by name on the chip leg', async () => {
          const sbSrc = srcOf('chat-status-bar.js');
          const FROM = "      if (said && r && r.ops && r.ops.api && r.proposalId) { const text = channelRowWords(r, t, { apiFateOf }); if (said.textContent !== text) said.textContent = text; }\n";
          if (sbSrc.split(FROM).length !== 2) return [false, 'the re-word line is not spelled once'];
          const red = await redOfLegs(viewLegs(await fateBundle('chip-blind', { 'lib/chat-status-bar.js': sbSrc.replace(FROM, '') })));
          return [red.some((n) => /^D3 the Channels chip/.test(n)), red];
        });
        await legOSC('D3 wiring: renderBox words every row through the records lookup; a box with a filed API row follows the records (onApiCards → rewordApi → rewordApiRows); dispose lets go; the Channels chip\'s menu words and re-words its API rows the same way', () => {
          const tv = srcOf('channel-touch-view.js'), sb = srcOf('chat-status-bar.js');
          const pins = {
            words: tv.includes("set('.cct-words', T.rowWords(r, t, { apiFateOf }));") && tv.includes('const apiFateOf = apiFateLookup();   // B-d3d3'),
            follow: tv.includes('if (rows.some(apiFiled)) { apiBoxes.add(box); if (!apiOff) apiOff = onApiCards(view.app, rewordApi); } else { apiBoxes.delete(box); if (!apiBoxes.size) letGoApi(); }') && tv.includes('for (const box of rewordApiRows(apiBoxes, apiFateLookup())) fitStrip(box);'),
            dispose: /function dispose\(\) \{[\s\S]*?letGoApi\(\);\n    apiBoxes\.clear\(\);\n  \}/.test(tv),
            // the readers' should (02:12Z): the last box gone (re-worded away, cleared, re-rendered without an API row) ⇒ let go
            letsGo: tv.includes('    if (!apiBoxes.size) letGoApi();   // the readers\' should (02:12Z)') && tv.includes('function letGoApi() { if (apiOff) { apiOff(); apiOff = null; } }') && tv.includes('if (box) { apiBoxes.delete(box); if (!apiBoxes.size) letGoApi(); }'),
            chipOpen: sb.includes('const apiFateOf = apiFateLookup();   // B-d3d3: one lookup for the menu') && sb.includes('words.textContent = channelRowWords(r, t, { apiFateOf });'),
            chipFollow: /_paintChannelRowStates\(\) \{[\s\S]*?const apiFateOf = apiFateLookup\(\);[\s\S]*?channelRowWords\(r, t, \{ apiFateOf \}\)/.test(sb),
            menuFollows: sb.includes('      this._channelMenu = dropdown;\n      this._paintChannelRowStates();\n      this._followApiRecords();'),
          };
          return [Object.values(pins).every(Boolean), pins];
        });
        // ── N3 (acceptance r1): A FINGER'S TARGET — the rule (the heavy suite's ⑪ measures the render at 480 px) ──
        await legOSC('N3 the touch rule: under (max-width: 480px), (pointer: coarse) the filter\'s × and «replaced» are min 36 × 36 px, like their siblings', () => {
          const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8');
          const m = /@media \(max-width: 480px\), \(pointer: coarse\) \{\n([\s\S]*?)\n\}/.exec(css);
          const rule = (sel) => { const r = m && new RegExp(`(^|\\n)\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(m[1]); return r ? r[2] : ''; };
          const x = rule('.chan-outbox-filter-x'), rp = rule('button.chan-prop-mark-replaced');
          const sized = (r) => /min-width:\s*36px/.test(r) && /min-height:\s*36px/.test(r);
          return [sized(x) && sized(rp), { x, rp }];
        });
        // ── N4 (acceptance r1): THE WORDS NAME THE OBJECT — the card menu names the drafting agent (one key, a placeholder) ──
        await legOSC('N4 the words: «Only drafts by {name}» — zh «只看 {name} 起草的», ja «{name} が起草したものだけ»; «Only this conversation» is gone from the card menu and both dictionaries', () => {
          const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8'), co = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
          const has = (src, k, v) => src.includes(`${JSON.stringify(k)}: ${JSON.stringify(v)}`);
          return [has(zh, 'Only drafts by {name}', '只看 {name} 起草的') && has(ja, 'Only drafts by {name}', '{name} が起草したものだけ') && /t\('Only drafts by \{name\}', \{ name: f\.name \}\)/.test(co) && ![zh, ja, co].some((x) => x.includes("'Only this conversation'") || x.includes('"Only this conversation"')), 'dictionaries / channel-outbox.js'];
        });
        // ── ROUND 3 (acceptance r2): THE WINDOW FOLLOWS THE FEED (m1 the `at` judge, m2 it wires the feed itself), A FILTER'S
        //    «ALL» DIES WITH THE FILTER (m3), THE RECONNECT RE-READS BOTH HALVES (m4) — each leg over a FRESH bundle's module state
        //    (the window + the feed + the API records + the menu registry: no chat ever wired its feed), the reviewers' PROBE-A…D ──
        const winBundle = async (name, swaps = {}) => {
          const out = path.join(dir, `osc-r3-${name}.mjs`);
          const lib = (f) => JSON.stringify(path.join(REPO, 'src/lib', f));
          // the legs read the English words: the zh / ja dictionaries (4.4 of the bundle's 5.3 MB) are left out — five bundles stay cheap
          const swap = { name: 'swap', setup(b) { b.onLoad({ filter: /\/src\/lib\/i18n-(zh|ja)\.js$/ }, () => ({ contents: 'export default {};', loader: 'js' })); for (const [f, src] of Object.entries(swaps)) b.onLoad({ filter: new RegExp(`/src/lib/${f.replace('.', '\\.')}$`) }, () => ({ contents: src, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
          await esbuild.build({ stdin: { contents: `export * from ${lib('channel-outbox.js')};\nexport * from ${lib('outbox-feed.js')};\nexport * from ${lib('channel-touch-view.js')};\n`, resolveDir: path.join(REPO, 'src/lib'), sourcefile: `osc-r3-${name}.js`, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion, swap] });
          return import(out);
        };
        const r3Legs = (W) => {
          const mkWS = () => ({ hs: [], ss: [], onGlobal(fn) { this.hs.push(fn); }, offGlobal(fn) { this.hs = this.hs.filter((h) => h !== fn); }, onStateChange(fn) { this.ss.push(fn); } });
          const emit = (ws, m) => [...ws.hs].forEach((fn) => fn(m));
          const S0 = 9.5e12;   // this bundle's own clock (each leg stamps after the one before: its module state carries over)
          const open = (ws, opts = {}) => {
            const c = new N('div');
            const a = { ...appW, ws, wm: { windows: new Map(), createWindow: () => ({ content: c, _listenerCtl: null }), revealWindow() {} } };
            const w = W.openChannelOutbox(a, opts);
            const root = () => c.children[0];
            const head = () => (root() && root().querySelector('.jobs-summary') || {}).textContent || null;
            const rows = () => { const l = root() && root().querySelector('.chan-outbox-list'); return l ? l.querySelectorAll('.chan-orow').map((r) => r.dataset.orow) : []; };
            const seg = () => { const on = root() ? root().querySelectorAll('.chan-seg .jobs-btn').filter((b) => b._cls.has('chan-seg-on')) : []; return on.map((b) => b.dataset.view).join('+'); };
            return { w, a, root, head, rows, seg };
          };
          const settle = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };   // the read path is promise steps, no timer
          const withFetch = async (fake, fn) => { const keep = globalThis.fetch; globalThis.fetch = fake; try { return await fn(); } finally { globalThis.fetch = keep; } };
          return [
            ['R3 m2 THE WINDOW WIRES THE FEED ITSELF (PROBE-B): a page with NO chat window — a push lands while the window\'s first read is in flight; the read answers OLDER: the window keeps the push\'s view and the client holds it', async () => {
              const ws = mkWS(), pend = [];
              let taken = 0;
              const T1 = { ...OBX, proposals: FX.slice(0, 1), at: S0 + 1000 }, T2 = { ...OBX, proposals: FX.slice(0, 2), at: S0 + 2000 };
              return withFetch((url) => (/\/api\/channels\/outbox$/.test(String(url)) ? new Promise((res) => pend.push(() => res({ ok: true, json: async () => { taken++; return T1; } }))) : Promise.resolve(reply({ cards: [] }))), async () => {
                const v = open(ws);
                await settle();
                emit(ws, { type: 'channel-outbox-updated', changed: ['p-osc-e'], outbox: T2 });
                const afterPush = v.head(), reads = pend.length;
                pend.splice(0).forEach((f) => f());
                await settle();
                const held = W.currentOutbox();
                return [reads >= 1 && taken === reads && afterPush === '1 awaiting your approval · 2 proposals' && v.head() === afterPush && !!held && held.at === T2.at, { afterPush, afterRead: v.head(), held: held && held.at - S0, reads, taken }];
              });
            }],
            ['R3 m1 THE WINDOW OBEYS THE FEED\'S `at` (PROBE-A): a late OLDER push (T3 after the window drew T4) is dropped by the window as by the chip — the head and the chip stay the same numbers; a NEWER push is drawn', async () => {
              const ws = mkWS();
              const T4 = { ...OBX, proposals: FX.slice(0, 2), at: S0 + 4000 }, T3 = { ...OBX, proposals: FX.slice(0, 1), at: S0 + 3000 }, T5 = { ...OBX, proposals: FX.slice(0, 3), at: S0 + 5000 };
              return withFetch(async (url) => reply(/\/api\/channels\/outbox$/.test(String(url)) ? T4 : { cards: [] }), async () => {
                const v = open(ws);
                await settle();
                const before = v.head(), chip0 = W.conversationOutbox(KA);
                emit(ws, { type: 'channel-outbox-updated', changed: [], outbox: T3 });
                const late = v.head(), chip1 = W.conversationOutbox(KA);
                emit(ws, { type: 'channel-outbox-updated', changed: ['p-osc-pt'], outbox: T5 });
                const newer = v.head(), chip2 = W.conversationOutbox(KA);
                return [before === '1 awaiting your approval · 2 proposals' && late === before && chip1.total === 2 && chip0.total === 2 && newer === '1 awaiting your approval · 3 proposals' && chip2.total === 3 && W.currentOutbox() === T5, { before, late, newer, chips: [chip0, chip1, chip2].map((c) => [c.total, c.waiting]) }];
              });
            }],
            ['R3 m3 A FILTER\'S «ALL» DIES WITH THE FILTER (PROBE-C): a filter door then a plain door — or its × — shows what a fresh plain open shows (Awaiting, its 3 rows); an All the OWNER picked survives the ×', async () => {
              const ws = mkWS();
              return withFetch(async (url) => reply(/\/api\/channels\/outbox$/.test(String(url)) ? OBX : { cards: [] }), async () => {
                const fresh = open(mkWS());
                await settle();
                const want = { seg: fresh.seg(), rows: fresh.rows().length };
                const v = open(ws, { filter: { keys: KA, name: 'Writer' } });
                await settle();
                const filtered = v.seg();
                v.w._outboxDoor({});
                const plain = { seg: v.seg(), rows: v.rows().length };
                v.w._outboxDoor({ filter: { keys: KA, name: 'Writer' } });
                const x = () => v.root().querySelector('.chan-outbox-filter-x');
                if (x()) x().click();
                const byX = { seg: v.seg(), rows: v.rows().length };
                v.w._outboxDoor({ filter: { keys: KA, name: 'Writer' } });
                const allBtn = v.root().querySelector('[data-view="all"]');
                if (allBtn) allBtn.onclick();
                if (x()) x().click();
                const owners = { seg: v.seg(), rows: v.rows().length };
                // lane outbox-chip-door: the owner's All BEFORE the door comes back with the ×; a press's forced All (a sent row) dies with it
                if (allBtn) allBtn.onclick();
                v.w._outboxDoor({ filter: { keys: KA, name: 'Writer' } });
                const overAll = v.seg();
                if (x()) x().click();
                const backAll = v.seg();
                v.root().querySelector('[data-view="awaiting"]').onclick();
                const v2 = open(mkWS());
                await settle();
                v2.w._outboxDoor({ filter: { keys: KA, name: 'Writer' }, show: 'p-osc-e', inside: true });
                const forced = v2.seg();
                const x2 = v2.root().querySelector('.chan-outbox-filter-x');
                if (x2) x2.click();
                const afterForced = v2.seg();
                return [want.seg === 'awaiting' && want.rows === 3 && filtered === 'awaiting' && J(plain) === J(want) && J(byX) === J(want) && owners.seg === 'all' && owners.rows === FX.length && overAll === 'awaiting' && backAll === 'all' && forced === 'all' && afterForced === 'awaiting', { want, filtered, plain, byX, owners, overAll, backAll, forced, afterForced }];
              });
            }],
            ['R3 m4 THE RECONNECT RE-READS BOTH HALVES (PROBE-D): a call approved elsewhere while the socket was down — on its return ONE read of each route, and the chip drops «1 waiting»', async () => {
              const ws = mkWS(), reads = [];
              let cards = [APIX[3]];
              return withFetch(async (url) => { reads.push(String(url)); return reply(/\/api\/channels\/outbox$/.test(String(url)) ? { ...OBX, at: S0 + 6000 } : { cards }); }, async () => {
                W.wireOutboxFeed({ ...appW, ws });
                await settle();
                const before = W.conversationOutbox([CQ]);
                cards = [{ ...APIX[3], status: 'ran', result: { status: 200, bytes: 2 } }];
                reads.length = 0;
                ws.ss.forEach((fn) => fn(false));
                ws.ss.forEach((fn) => fn(true));
                await settle();
                const after = W.conversationOutbox([CQ]);
                const n = (re) => reads.filter((u) => re.test(u)).length;
                return [before.total === 1 && before.waiting === 1 && after.total === 1 && after.waiting === 0 && n(/\/api\/channels\/api$/) === 1 && n(/\/api\/channels\/outbox$/) === 1 && reads.length === 2, { before: [before.total, before.waiting], after: [after.total, after.waiting], reads }];
              });
            }],
            ['GO A THE OPEN WINDOW GOES ON WITH THE CONVERSATION IT SHOWS (row B-8e40): filtered on Writer, whose conversation gets another id: its drafts and its API calls go on standing there, waiting; the earlier id opened again finds none of them, the id of now all', async () => {
              const ws = mkWS(), later = OBX.proposals.map((p) => (p.draftedBy && p.draftedBy.id === CA ? { ...p, drafterNow: CN } : p));
              let cards = APIX.slice(0, 3), view = { ...OBX, at: S0 + 7000 };
              return withFetch(async (url) => reply(/\/api\/channels\/outbox$/.test(String(url)) ? view : { cards }), async () => {
                const v = open(ws, { filter: { keys: KA, name: 'Writer' } }), read = async () => { ws.ss.forEach((fn) => fn(false)); ws.ss.forEach((fn) => fn(true)); await settle(); };   // both halves read again (m4)
                await settle();
                await read();
                const says = () => `${v.head()} | ${v.rows().join()}`, was = says();
                emit(ws, { type: 'channel-outbox-updated', changed: ['p-osc-w'], outbox: (view = { ...OBX, proposals: later, at: S0 + 8000 }) });
                const drafts = says();
                cards = cards.map((r) => (r.conv === CA ? { ...r, convNow: CN } : r));
                await read();
                const calls = says(), door = (id) => { v.w._outboxDoor({ filter: { keys: [id], name: 'Writer' } }); return says(); }, early = door(CA);
                emit(ws, { type: 'channel-outbox-updated', changed: ['p-osc-w'], outbox: (view = { ...view, at: S0 + 8500 }) });
                const still = says(), now = door(CN);
                return [was === '2 awaiting your approval · 8 proposals | p-osc-w,' /* the draft that waits, and the call's row, which carries no draft's id */ && drafts === was && calls === was && early === 'No proposals yet | ' && still === early && now === was, { was, drafts, calls, early, still, now }];
              });
            }],
            ['GO B A ROW IS DRAWN ANEW WHEN ITS CONVERSATION GETS ANOTHER ID (row B-8e40): in the unfiltered window its «drafted by» and its right-click menu open the Outbox of the conversation of now', async () => {
              const ws = mkWS(), session = (id) => [{ sessionId: id, claudeSessionId: id, backendSessionId: id, webuiId: 'wv-1', name: 'Writer', status: 'live' }];
              return withFetch(async (url) => reply(/\/api\/channels\/outbox$/.test(String(url)) ? { ...OBX, at: S0 + 9000 } : { cards: [] }), async () => {
                W.noteOutbox({ ...OBX, proposals: [], at: S0 + 8800 }, { push: true });   // nothing is held from the leg before
                const v = open(ws);
                v.a.sidebar = { _allSessions: session(CA) };
                await settle();
                const doors = () => {
                  const row = v.root().querySelectorAll('.chan-orow').find((r) => r.dataset.orow === 'p-osc-w'), out = [];
                  calls.length = 0;
                  row.querySelector('.chan-orow-drafter').onclick({ stopPropagation() {} });
                  row.oncontextmenu({ clientX: 20, clientY: 20, preventDefault() {}, target: row });
                  const menu = body.querySelector('.context-menu'), item = menu && menu.children.find((c) => c.textContent === 'Only drafts by Writer');
                  if (item) item.onclick({ stopPropagation() {} });
                  if (menu) menu.remove();
                  for (const c of calls) out.push(c.filter.keys.join('+').replaceAll(CA, 'A').replaceAll(CN, 'NOW'));
                  return out.join();
                };
                const was = doors();
                v.a.sidebar = { _allSessions: session(CN) };
                emit(ws, { type: 'channel-outbox-updated', changed: ['p-osc-w'], outbox: { ...OBX, proposals: OBX.proposals.map((p) => (p.id === 'p-osc-w' ? { ...p, drafterNow: CN } : p)), at: S0 + 9500 } });
                const now = doors();
                return [was === 'A+webui:wv-1,A+webui:wv-1' && now === 'NOW+webui:wv-1,NOW+webui:wv-1', { was, now }];
              });
            }],
          ];
        };
        const runR3 = async (W) => { const out = []; for (const [n, fn] of r3Legs(W)) { let r; try { r = W ? await fn() : [false, 'no bundle']; } catch (e) { r = [false, String((e && e.stack) || e).slice(0, 300)]; } out.push([n, r]); } return out; };
        let R3 = null, r3Err = null;
        try { R3 = await winBundle('real'); } catch (e) { r3Err = e; }
        await legOSC('R3 the window, the feed and the menu registry bundle fresh (no chat ever wired the feed)', () => [!!R3 && typeof R3.openChannelOutbox === 'function' && typeof R3.wireOutboxFeed === 'function', r3Err && String(r3Err.message || r3Err).slice(0, 300)]);
        for (const [n, r] of await runR3(R3)) await legOSC(n, () => r);   // no module ⇒ each leg RED by its own name
        const coSrc = srcOf('channel-outbox.js'), feedSrc3 = srcOf('outbox-feed.js');
        const r3Red = async (file, src, name) => { const W = await winBundle(name, { [file]: src }); return (await runR3(W)).filter(([, r]) => !r[0]).map(([n]) => n); };
        const once = (src, line) => src.split(line).length === 2;
        const FOLLOW = "  const offFeed = onOutbox(app, () => { const held = currentOutbox(); if (held && held !== last) draw(held); if (readFailed && last) showPending(); });\n";
        await legOSC('MUTANT R3 m1 the window drawing every push as it comes (r2\'s own socket handler beside the feed) ⇒ RED by name on PROBE-A', async () => {
          if (!once(coSrc, FOLLOW)) return [false, 'the window\'s feed line is not spelled once'];
          const red = await r3Red('channel-outbox.js', coSrc.replace(FOLLOW, FOLLOW + "  app.ws.onGlobal((msg) => { if (msg.type === 'channel-outbox-updated' && msg.outbox) draw(msg.outbox); });\n"), 'm1');
          return [red.some((n) => /^R3 m1 /.test(n)), red];
        });
        await legOSC('MUTANT R3 m2 the window following the feed without wiring it (r2: only a chat wired it) ⇒ RED by name on PROBE-B', async () => {
          if (!once(coSrc, FOLLOW)) return [false, 'the window\'s feed line is not spelled once'];
          const red = await r3Red('channel-outbox.js', coSrc.replace(FOLLOW, FOLLOW.replace('onOutbox(app, ', 'onOutbox(null, ')), 'm2');
          return [red.some((n) => /^R3 m2 /.test(n)), red];
        });
        await legOSC('MUTANT R3 m3 the filter\'s All outliving the filter (r2: the removal cleared only the filter) ⇒ RED by name on PROBE-C', async () => {
          const DROP = '  function dropFilter() { filter = null; pressAll = false; if (forcedFrom !== undefined) { view = forcedFrom; forcedFrom = undefined; } }\n';
          if (!once(coSrc, DROP)) return [false, 'dropFilter is not spelled once'];
          const red = await r3Red('channel-outbox.js', coSrc.replace(DROP, '  function dropFilter() { filter = null; pressAll = false; }\n'), 'm3');
          return [red.some((n) => /^R3 m3 /.test(n)), red];
        });
        await legOSC('MUTANT R3 m4 the reconnect re-reading the store\'s view only (r2) ⇒ RED by name on PROBE-D', async () => {
          const BOTH = '{ readOutboxView(); refreshApiCards({ changed: true }); }';
          if (!once(feedSrc3, BOTH)) return [false, 'the reconnect read is not spelled once'];
          const red = await r3Red('outbox-feed.js', feedSrc3.replace(BOTH, 'readOutboxView();'), 'm4');
          return [red.some((n) => /^R3 m4 /.test(n)), red];
        });
        await legOSC('MUTANT GO the open filter keeping the ids it was opened with, and a row its drawing (row B-8e40, as handed in at first) ⇒ RED by name on both «GO» legs: the window says there is no proposal, the row\'s doors name the earlier id', async () => {
          // on the built bundle's own text, as §OCD's: no further build
          const built = fs.readFileSync(path.join(dir, 'osc-r3-real.mjs'), 'utf-8'), ON = /\n *\(\{ filter, held: shownIds \} = [^\n]*filterGoesOn\)?\(filter, shownIds, all\)\);/g, SIG = 'p.replacedBy || null, p.drafterNow || null, badge]', f = path.join(dir, 'osc-r3-go.mjs');
          if ((built.match(ON) || []).length !== 1 || !once(built, SIG)) return [false, 'the filter\'s line, or the row\'s signature, does not stand once in the bundle'];
          fs.writeFileSync(f, built.replace(ON, '').replace(SIG, 'p.replacedBy || null, badge]'));
          const red = (await runR3(await import(f))).filter(([, r]) => !r[0]), of = (x) => (red.find(([n]) => n.startsWith(x)) || [null, []])[1][1] || {}, a = of('GO A '), b = of('GO B ');
          return [red.length === 2 && a.was === '2 awaiting your approval · 8 proposals | p-osc-w,' && a.calls === 'No proposals yet | ' && b.was === 'A+webui:wv-1,A+webui:wv-1' && b.now === 'A+webui:wv-1,A', { red: red.map(([n]) => n.slice(0, 40)), a, b }];
        });
        // ── lane outbox-chip-door (userW inc-mw5r944f-60vt, 2026-11-07: «我还是无法分辨当前 session 相关的待发送 message 是哪些» — a row
        // that NAMED the message opened the whole Outbox, its own card fifth and unmarked): §OCD. Law 1 a door inside a conversation
        // shows THAT conversation's Outbox, the pressed proposal in view — the ONE door openTouchRow, the REAL window; never a clear
        // of a filter the person opened; law 2 the filtered window opens on what waits; law 3 a row's state = the card's words; the
        // door census: every `openChannelOutbox(` in src/ named inside / outside; r2: a press's All, no list held; r3: the newest op, the mark, the two branches; eleven mutants on the BUNDLE'S TEXT (no esbuild run) ──
        const TOUCH = require(path.join(REPO, 'src/channel-touch.js'));
        const ocdLegs = (W) => {
          const mkWS = () => ({ hs: [], onGlobal(fn) { this.hs.push(fn); }, offGlobal(fn) { this.hs = this.hs.filter((h) => h !== fn); }, onStateChange() {} });
          let stamp = 9.7e12;
          const FILTER_A = { keys: KA, name: 'Writer' };
          const open = async (opts, proposals = FX, { readFails = false } = {}) => {
            const c = new N('div');
            const a = { ...appW, ws: mkWS(), wm: { windows: new Map(), createWindow: () => ({ content: c, _listenerCtl: null }), revealWindow() {} } };
            const ob = { ...OBX, proposals, at: (stamp += 1000) };
            const keep = globalThis.fetch;
            globalThis.fetch = async (url) => { if (readFails) throw new Error('the read failed'); return { ok: true, json: async () => (/\/api\/channels\/outbox$/.test(String(url)) ? ob : /\/api\/channels\/api$/.test(String(url)) ? { cards: [] } : { ok: true }) }; };
            let w;
            try { w = W.openChannelOutbox(a, opts); await tick(8); } finally { globalThis.fetch = keep; }
            const root = () => c.children[0], list = () => root().querySelector('.chan-outbox-list');
            return {
              w,
              rows: () => list().querySelectorAll('.chan-orow').map((r) => r.dataset.orow),
              head: () => (root().querySelector('.jobs-summary') || {}).textContent,
              seg: () => root().querySelectorAll('.chan-seg .jobs-btn').filter((b) => b._cls.has('chan-seg-on')).map((b) => b.dataset.view).join('+'),
              filter: () => { const f = list().querySelector('.chan-outbox-filter-text'); return f ? f.textContent : null; },
              pressed: () => list().querySelectorAll('.chan-orow').filter((r) => r._cls.has('chan-orow-pressed')).map((r) => r.dataset.orow),
              cardOpen: (id) => list().children.some((k) => k._cls && k._cls.has('chan-prop') && k.dataset.proposal === id),
              pick: (v) => root().querySelector(`[data-view="${v}"]`).onclick(),
              x: () => list().querySelector('.chan-outbox-filter-x').onclick(),
            };
          };
          const door = (row, heldOb) => {
            const calls = [], conv = [], search = [];
            if (heldOb) W.noteOutbox({ ...OBX, proposals: heldOb, at: (stamp += 1000) });
            W.openTouchRow({ openChannelOutbox: (o) => calls.push(o), openChannel: (a, c) => conv.push(`${a}/${c}`), openChannelSearch: (o) => search.push(o) }, row, { filter: FILTER_A });
            return { calls, conv, search };
          };
          const rowOf = (...ts) => TOUCH.foldTouches(ts.map((t, i) => ({ adapterId: 'lark', at: 1000 + i, kind: 'lark', ...t })))[0];
          const COMPOSE = () => rowOf({ op: 'compose', proposalId: 'p-osc-w', title: 'A new thread' });
          const REPLY = (id = 'p-osc-w') => rowOf({ op: 'reply', convId: 'oc_osc', proposalId: id, title: 'Ops room' });
          const SEARCHED = { op: 'search', convId: 'oc_osc', title: 'Ops room', query: 'picnic tables', hits: [{ msgId: 'm1', at: 9 }], count: 1 };
          const REPLIED = { op: 'reply', convId: 'oc_osc', proposalId: 'p-osc-w', title: 'Ops room' };
          // what THIS press said: the stack keeps four, so a new toast is a new node, not a longer list
          const saidBy = (press) => { const had = new Set(document.body.querySelectorAll('.global-toast-body')); press(); return document.body.querySelectorAll('.global-toast-body').filter((n) => !had.has(n)).map((n) => n.textContent); };
          return [
            // r3 (acceptance J1): the newest op is what the agent did (lane channel-search-view, the owner 2026-10-04)
            ['OCD J1 THE NEWEST OP DECIDES: a reply then a search opens the HITS, the list holding its proposal; the Outbox stays shut', async () => {
              const r = door(rowOf(REPLIED, SEARCHED), FX);
              return [r.search.length === 1 && r.search[0].q === 'picnic tables' && r.search[0].convId === 'oc_osc' && !r.calls.length && !r.conv.length, r];
            }],
            ['OCD J1 a search then a reply opens the Outbox on its draft', async () => {
              const r = door(rowOf(SEARCHED, REPLIED), FX);
              return [J(r.calls) === J([{ inside: true, filter: FILTER_A, show: 'p-osc-w' }]) && !r.search.length && !r.conv.length, r];
            }],
            // r3 (acceptance J2): a press always moves the mark
            ['OCD J2 A PRESS ALWAYS MOVES THE MARK: a press on a gone proposal leaves no row marked, the toast says it, the filter stays; the old card stays open, as when a press lands on another row', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              const before = v.pressed().join();
              const said = saidBy(() => v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-gone' }));
              return [before === 'p-osc-w' && !v.pressed().length && J(said) === J(['This proposal is not in the Outbox list any more']) && v.filter() === 'drafted by Writer' && v.cardOpen('p-osc-w'), { before, p: v.pressed(), said, f: v.filter() }];
            }],
            ['OCD J2 the same press in a helper\'s viewer (no filter passed): the mark goes, and the last press\'s All with it', async () => {
              const v = await open({});
              v.w._outboxDoor({ inside: true, show: 'p-osc-e' });
              const forced = v.seg();
              v.w._outboxDoor({ inside: true, show: 'p-gone' });
              return [forced === 'all' && v.seg() === 'awaiting' && !v.pressed().length && v.filter() === 'drafted by Writer', { forced, s: v.seg(), p: v.pressed(), f: v.filter() }];
            }],
            ['OCD J2 a press from inside that names nothing leaves no row marked, with a filter passed or not; a later press marks again', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              v.w._outboxDoor({ inside: true, filter: FILTER_A });
              const a = v.pressed().length;
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              const b = v.pressed().join();
              v.w._outboxDoor({ inside: true });
              return [a === 0 && b === 'p-osc-w' && !v.pressed().length && v.filter() === 'drafted by Writer', { a, b, c: v.pressed() }];
            }],
            ['OCD J2 «replaced» on a newer proposal that is gone: said in its own words, no row marked, the filter kept', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              const said = saidBy(() => v.w._outboxDoor({ show: 'p-gone' }));
              return [J(said) === J(['The newer proposal is not in the Outbox list any more']) && !v.pressed().length && v.filter() === 'drafted by Writer', { said, p: v.pressed(), f: v.filter() }];
            }],
            // r3 (acceptance J3): the two branches r2 added and no leg reached
            ['OCD J3a the window\'s own read fails while the feed already holds a list: the waiting press is shown from that list, marked, its card open, no second push needed', async () => {
              W.noteOutbox({ ...OBX, proposals: FX, at: (stamp += 1000) });
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-w' }, FX, { readFails: true });
              return [J(v.pressed()) === J(['p-osc-w']) && v.cardOpen('p-osc-w') && v.filter() === 'drafted by Writer' && v.seg() === 'awaiting', { p: v.pressed(), f: v.filter(), s: v.seg(), h: v.head() }];
            }],
            ['OCD J3b a helper\'s viewer (no filter passed, the filter holds the next one too): a press from inside lifts a forced All — a rejected row (All), a waiting row of the same drafter ⇒ Awaiting', async () => {
              const v = await open({});
              const s = [];
              v.w._outboxDoor({ inside: true, show: 'p-osc-e' }); s.push(v.seg());
              v.w._outboxDoor({ inside: true, show: 'p-osc-w' }); s.push(v.seg());
              return [J(s) === J(['all', 'awaiting']) && J(v.pressed()) === J(['p-osc-w']) && v.filter() === 'drafted by Writer', { s, p: v.pressed(), f: v.filter() }];
            }],
            ['OCD law 1 the row of a composed message: the ONE door — the chat\'s filter AND `show` = the proposal it names, from inside', async () => {
              const r = door(COMPOSE(), FX);
              return [J(r.calls) === J([{ inside: true, filter: FILTER_A, show: 'p-osc-w' }]) && !r.conv.length, r];
            }],
            ['OCD law 1 the row of a drafted reply: its DRAFT, where it can be approved — never the thread (one tap further: the card\'s «Open the conversation»)', async () => {
              const r = door(REPLY(), FX);
              return [J(r.calls) === J([{ inside: true, filter: FILTER_A, show: 'p-osc-w' }]) && !r.conv.length, r];
            }],
            ['OCD law 1 a read row names no proposal: the conversation, as ever', async () => {
              const r = door(rowOf({ op: 'read', convId: 'oc_read', count: 3 }), FX);
              return [!r.calls.length && J(r.conv) === J(['lark/oc_read']), r];
            }],
            ['OCD a reply whose proposal the list no longer holds (the Outbox holds 200): the conversation, the door it always had; a composed one has nowhere else: the Outbox, the window says it is gone', async () => {
              const a = door(REPLY('p-gone'), FX), b = door(rowOf({ op: 'compose', proposalId: 'p-gone' }), FX);
              return [!a.calls.length && J(a.conv) === J(['lark/oc_osc']) && J(b.calls) === J([{ inside: true, filter: FILTER_A, show: 'p-gone' }]), { a, b }];
            }],
            ['OCD a row of two replies, the newest rejected, the older one waiting: the press lands on what WAITS', async () => {
              const list = [{ id: 'p-two-1', state: 'awaiting-approval', at: 100 }, { id: 'p-two-2', state: 'rejected', at: 200 }];
              const r = door(rowOf({ op: 'reply', convId: 'oc_osc', proposalId: 'p-two-1' }, { op: 'reply', convId: 'oc_osc', proposalId: 'p-two-2' }), list);
              return [r.calls[0] && r.calls[0].show === 'p-two-1', r];
            }],
            ['OCD law 2 the door opens on what waits: filter chip, «Awaiting» selected, the head = the chip\'s numbers, the pressed card open and marked', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              return [v.filter() === 'drafted by Writer' && v.seg() === 'awaiting' && J(v.rows()) === J(['p-osc-w']) && v.head() === '1 awaiting your approval · 6 proposals' && v.cardOpen('p-osc-w') && J(v.pressed()) === J(['p-osc-w']), { f: v.filter(), s: v.seg(), r: v.rows(), h: v.head(), p: v.pressed() }];
            }],
            ['OCD law 2 a pressed proposal no longer waiting is in view too: «All», marked, its card open, the filter kept', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-osc-e' });
              return [v.filter() === 'drafted by Writer' && v.seg() === 'all' && v.rows().includes('p-osc-e') && v.cardOpen('p-osc-e') && J(v.pressed()) === J(['p-osc-e']), { f: v.filter(), s: v.seg(), r: v.rows(), p: v.pressed() }];
            }],
            ['OCD law 2 a conversation none of whose proposals wait opens on «All»', async () => {
              const v = await open({ filter: FILTER_A }, FX.filter((p) => p.state !== 'awaiting-approval'));
              return [v.seg() === 'all' && v.rows().length === 5 && v.head() === '0 awaiting your approval · 5 proposals', { s: v.seg(), r: v.rows(), h: v.head() }];
            }],
            ['OCD law 1 a door from INSIDE that names no conversation never clears a filter the person opened; `show` of a proposal the filter holds keeps it', async () => {
              const v = await open({ filter: FILTER_A });
              v.w._outboxDoor({ inside: true });
              const bare = v.filter();
              v.w._outboxDoor({ inside: true, show: 'p-osc-e' });
              return [bare === 'drafted by Writer' && v.filter() === 'drafted by Writer' && J(v.pressed()) === J(['p-osc-e']), { bare, after: v.filter(), p: v.pressed() }];
            }],
            ['OCD law 4 a door from OUTSIDE (⚙ Outbox…, the panel\'s button) still clears it', async () => {
              const v = await open({ filter: FILTER_A });
              v.w._outboxDoor({});
              return [v.filter() === null && v.head() === `3 awaiting your approval · ${FX.length} proposals`, { f: v.filter(), h: v.head() }];
            }],
            ['OCD a row of a helper\'s viewer (no filter of its own; the proposal drafted under its parent\'s id): the conversation that DRAFTED it, by the name the session list knows', async () => {
              const v = await open({});
              v.w._outboxDoor({ inside: true, show: 'p-osc-w' });
              return [v.filter() === 'drafted by Writer' && v.seg() === 'awaiting' && J(v.pressed()) === J(['p-osc-w']), { f: v.filter(), s: v.seg(), p: v.pressed() }];
            }],
            ['OCD another conversation\'s door hands the view back to the census; the owner\'s All within the SAME conversation stays through a press', async () => {
              const v = await open({ filter: FILTER_A });
              v.pick('all');
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              const same = v.seg();
              v.w._outboxDoor({ filter: { keys: KB, name: 'Reviewer' } });
              return [same === 'all' && v.seg() === 'awaiting' && J(v.rows()) === J(['p-osc-b1']), { same, other: v.seg(), r: v.rows() }];
            }],
            ['OCD a proposal the list no longer holds: said (its own words), the conversation\'s filter stays', async () => {
              const v = await open({ inside: true, filter: FILTER_A, show: 'p-gone' });
              const said = document.body.querySelectorAll('.global-toast-body').map((n) => n.textContent);
              return [v.filter() === 'drafted by Writer' && v.seg() === 'awaiting' && !v.pressed().length && said.includes('This proposal is not in the Outbox list any more'), { f: v.filter(), s: v.seg(), said }];
            }],
            // r2 (acceptance H3): a press's forced All is the press's, never the owner's — the view under it stays what it was
            ['OCD H3 THE FIVE STEPS: the filter → Awaiting picked → a rejected row (All) → a waiting row of the same conversation ⇒ Awaiting → × ⇒ what a plain open shows', async () => {
              const fresh = await open({});
              const want = { s: fresh.seg(), h: fresh.head(), r: fresh.rows() };
              const v = await open({ filter: FILTER_A });
              const steps = [];
              v.pick('awaiting'); steps.push(v.seg());
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-e' }); steps.push(v.seg());
              const marked = v.pressed().join();
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' }); steps.push(v.seg());
              v.x();
              const got = { s: v.seg(), h: v.head(), r: v.rows() };
              return [J(steps) === J(['awaiting', 'all', 'awaiting']) && marked === 'p-osc-e' && J(got) === J(want) && want.s === 'awaiting' && v.filter() === null, { steps, marked, got, want }];
            }],
            ['OCD H3 a press\'s All dies with the filter: Awaiting picked, a rejected row, × straight away ⇒ Awaiting, not All', async () => {
              const v = await open({ filter: FILTER_A });
              v.pick('awaiting');
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-e' });
              const forced = v.seg();
              v.x();
              return [forced === 'all' && v.seg() === 'awaiting' && v.head() === `3 awaiting your approval · ${FX.length} proposals`, { forced, s: v.seg(), h: v.head() }];
            }],
            ['OCD H3 no pick: the next press hands the view back to the census — a rejected row (All), a waiting row ⇒ Awaiting, a rejected row again (All), a bare press ⇒ Awaiting', async () => {
              const v = await open({ filter: FILTER_A });
              const s = [];
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-e' }); s.push(v.seg());
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' }); s.push(v.seg());
              v.w._outboxDoor({ inside: true, show: 'p-osc-e' }); s.push(v.seg());
              v.w._outboxDoor({ inside: true }); s.push(v.seg());
              return [J(s) === J(['all', 'awaiting', 'all', 'awaiting']), s];
            }],
            ['OCD H3 the owner\'s All is the owner\'s: picked under the filter it stays through every press and the ×; a forced All the owner then presses becomes theirs', async () => {
              const v = await open({ filter: FILTER_A });
              v.pick('all');
              const s = [];
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-e' }); s.push(v.seg());
              v.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' }); s.push(v.seg());
              v.x(); s.push(v.seg());
              const u = await open({ filter: FILTER_A });
              u.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-e' });
              u.pick('all');
              u.w._outboxDoor({ inside: true, filter: FILTER_A, show: 'p-osc-w' });
              return [J(s) === J(['all', 'all', 'all']) && u.seg() === 'all', { s, u: u.seg() }];
            }],
            ['OCD H3 law 4 a door from OUTSIDE keeps its All where no filter stands: «replaced» on a plain window, then another', async () => {
              const v = await open({});
              const s = [v.seg()];
              v.w._outboxDoor({ show: 'p-osc-e' }); s.push(v.seg());
              v.w._outboxDoor({ show: 'p-osc-w' }); s.push(v.seg());
              return [J(s) === J(['awaiting', 'all', 'all']) && !v.pressed().length, { s, p: v.pressed() }];
            }],
            ['OCD law 3 a row says each state in the card\'s OWN words: the row\'s words = the Outbox row\'s chip + marks, for every state', async () => {
              W.noteOutbox({ ...OBX, proposals: FX, at: (stamp += 1000) });
              const off = [];
              for (const p of FX) {
                const card = W.renderProposalRow({ ...appW }, p);
                const want = [...card.querySelectorAll('.chan-prop-state'), ...card.querySelectorAll('.chan-prop-mark')].map((n) => n.textContent);
                const got = W.rowProposalWords(rowOf({ op: 'compose', proposalId: p.id })).map((w) => w.text);
                if (J(got) !== J(want) || !want.length) off.push({ id: p.id, want, got });
              }
              const named = W.rowProposalWords(rowOf({ op: 'compose', proposalId: 'p-osc-old' })).map((w) => w.text);
              return [!off.length && J(named) === J(['withdrawn', 'replaced']), { off, named }];
            }],
            ['OCD law 3 two replies on a row are counted, what waits first; a read row, a raw API row and a proposal the list does not hold say nothing', async () => {
              W.noteOutbox({ ...OBX, proposals: [{ id: 'pa', state: 'sent', at: 2 }, { id: 'pb', state: 'awaiting-approval', at: 1 }, { id: 'pc', state: 'sent', at: 3 }], at: (stamp += 1000) });
              const three = W.rowProposalWords(rowOf({ op: 'reply', convId: 'oc', proposalId: 'pa' }, { op: 'reply', convId: 'oc', proposalId: 'pb' }, { op: 'reply', convId: 'oc', proposalId: 'pc' })).map((w) => w.text);
              const none = [rowOf({ op: 'read', convId: 'oc', count: 1 }), rowOf({ op: 'api', id: 'c1', proposalId: 'pa', title: 'x' }), rowOf({ op: 'compose', proposalId: 'p-gone' })].map((r) => W.rowProposalWords(r).length);
              return [J(three) === J(['awaiting your approval', 'sent ×2']) && J(none) === J([0, 0, 0]), { three, none }];
            }],
            ['B-0f26 a reply-then-search row (its press shows the search results) says FIRST that its waiting draft is in the Outbox; a reply row alone does not; r1: a SENT draft\'s row says nothing more', async () => {
              W.noteOutbox({ ...OBX, proposals: [{ id: 'pb', state: 'awaiting-approval', at: 1 }, { id: 'ps', state: 'sent', at: 2, result: { at: 2 } }], at: (stamp += 1000) });
              const behind = W.rowProposalWords(rowOf({ op: 'reply', convId: 'oc', proposalId: 'pb' }, { op: 'search', convId: 'oc', query: 'budget', hits: [], count: 1 })).map((w) => w.text);
              const plain = W.rowProposalWords(rowOf({ op: 'reply', convId: 'oc', proposalId: 'pb' })).map((w) => w.text);
              const sentRow = W.rowProposalWords(rowOf({ op: 'reply', convId: 'oc', proposalId: 'ps' }, { op: 'search', convId: 'oc', query: 'budget', hits: [], count: 1 })).map((w) => w.text);
              return [J(behind) === J(['in the Outbox — this row shows the search results', 'awaiting your approval']) && J(plain) === J(['awaiting your approval']) && sentRow.length > 0 && !sentRow.includes('in the Outbox — this row shows the search results'), { behind, plain, sentRow }];   // stale-pins: kept — the Channels menu's words (channel-touch-view rowProposalWords) keep «in the Outbox»; only the tool card's chip moved to «its card is below»
            }],
          ];
        };
        const runOCD = async (W, only = null) => { const out = []; for (const [n, fn] of ocdLegs(W)) { if (only && !only.test(n)) continue; let r; try { r = W ? await fn() : [false, 'no bundle']; } catch (e) { r = [false, String((e && e.stack) || e).slice(0, 300)]; } out.push([n, r]); } return out; };
        for (const [n, r] of await runOCD(R3)) await legOSC(n, () => r);
        // the mutants: one line of the BUNDLE'S TEXT changed (a text swap and an import — no esbuild run, the row's budget)
        const OCD_TEXT = fs.readFileSync(path.join(dir, 'osc-r3-real.mjs'), 'utf-8');
        // r2 (acceptance H4): NO LIST HELD — a bundle imported fresh: its feed has read nothing, its real lookup is null
        const NO_LIST = ['OCD H4 no list held (the feed\'s first read not landed, or failed): a reply row opens the conversation, its door before this lane', 'OCD H4 no list held: a composed row opens the Outbox with the proposal named — it has nowhere else; the row says no state it cannot know', 'OCD H4 the list landed: the row\'s door is the normal one — the reply opens its DRAFT; one the list no longer holds, the conversation', 'OCD H4 the window says what it knows: its read failed ⇒ «The outbox is not available.»; the list the feed then holds shows the press, marked', 'OCD J1 no list held: a reply then a search opens the same HITS; a search then a reply its conversation (H4), never the older search\'s hits'];
        const noListLegs = async (name, text) => { try { return await noListRun(name, text); } catch (e) { return NO_LIST.map((n) => [n, [false, String((e && e.stack) || e).slice(0, 300)]]); } };
        const noListRun = async (name, text) => {
          const f = path.join(dir, `osc-ocd-nolist-${name}.mjs`);
          fs.writeFileSync(f, text);
          const M = await import(f);
          const F = { keys: KA, name: 'Writer' };
          const rowOf = (t) => TOUCH.foldTouches([{ adapterId: 'lark', at: 1000, kind: 'lark', ...t }])[0];
          const REPLY = (id) => rowOf({ op: 'reply', convId: 'oc_osc', proposalId: id, title: 'Ops room' });
          const COMPOSE = () => rowOf({ op: 'compose', proposalId: 'p-osc-w', title: 'A new thread' });
          const pressOf = (M, row) => { const calls = [], conv = [], search = []; M.openTouchRow({ openChannelOutbox: (o) => calls.push(o), openChannel: (a, c) => conv.push(`${a}/${c}`), openChannelSearch: (o) => search.push(o) }, row, { filter: F }); return { calls, conv, search }; };
          const reply = pressOf(M, REPLY('p-osc-w')), composed = pressOf(M, COMPOSE()), words = M.rowProposalWords(REPLY('p-osc-w')).length;
          const SEARCHED = { op: 'search', adapterId: 'lark', kind: 'lark', convId: 'oc_osc', title: 'Ops room', query: 'picnic tables', hits: [{ msgId: 'm1', at: 9 }], count: 1 };
          const REPLIED = { op: 'reply', adapterId: 'lark', kind: 'lark', convId: 'oc_osc', proposalId: 'p-osc-w', title: 'Ops room' };
          const hitsFirst = pressOf(M, TOUCH.foldTouches([{ ...REPLIED, at: 1000 }, { ...SEARCHED, at: 2000 }])[0]);
          const convFirst = pressOf(M, TOUCH.foldTouches([{ ...SEARCHED, at: 1000 }, { ...REPLIED, at: 2000 }])[0]);
          // the window's read fails: it says so and keeps the press; the list the feed then holds shows it
          const c = new N('div');
          const a = { ...appW, ws: { hs: [], onGlobal(fn) { this.hs.push(fn); }, offGlobal() {}, onStateChange() {} }, wm: { windows: new Map(), createWindow: () => ({ content: c, _listenerCtl: null }), revealWindow() {} } };
          const keep = globalThis.fetch;
          globalThis.fetch = async () => { throw new Error('the read failed'); };
          try { M.openChannelOutbox(a, { inside: true, filter: F, show: 'p-osc-w' }); await tick(8); } finally { globalThis.fetch = keep; }
          const list = () => c.children[0].querySelector('.chan-outbox-list');
          const said = (c.children[0].querySelector('.jobs-summary') || {}).textContent;
          M.noteOutbox({ ...OBX, proposals: FX, at: 9.8e12 });
          await tick(2);
          const marked = list().querySelectorAll('.chan-orow').filter((r) => r._cls.has('chan-orow-pressed')).map((r) => r.dataset.orow);
          const landed = pressOf(M, REPLY('p-osc-w')), gone = pressOf(M, REPLY('p-gone'));
          return [
            [NO_LIST[0], [!reply.calls.length && J(reply.conv) === J(['lark/oc_osc']), reply]],
            [NO_LIST[1], [J(composed.calls) === J([{ inside: true, filter: F, show: 'p-osc-w' }]) && !composed.conv.length && words === 0, { composed, words }]],
            [NO_LIST[2], [J(landed.calls) === J([{ inside: true, filter: F, show: 'p-osc-w' }]) && !gone.calls.length && J(gone.conv) === J(['lark/oc_osc']), { landed, gone }]],
            [NO_LIST[3], [said === 'The outbox is not available.' && J(marked) === J(['p-osc-w']), { said, marked }]],
            [NO_LIST[4], [hitsFirst.search.length === 1 && hitsFirst.search[0].q === 'picnic tables' && !hitsFirst.calls.length && !hitsFirst.conv.length && !convFirst.search.length && !convFirst.calls.length && J(convFirst.conv) === J(['lark/oc_osc']), { hitsFirst, convFirst }]],
          ];
        };
        for (const [n, r] of await noListLegs('real', OCD_TEXT)) await legOSC(n, () => r);
        const ocdRed = async (name, from, to, want) => {
          // B-0d3e: the anchor judged BY NAME (as `mutant` above) — legOSC reports the throw as this mutant's own red row
          const n = OCD_TEXT.split(from).length - 1;
          if (n !== 1) throw new Error(`ANCHOR (${name}, the bundle osc-r3-real.mjs of src/lib/channel-outbox.js + outbox-feed.js + channel-touch-view.js): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the mutant builds nothing`);
          const f = path.join(dir, `osc-ocd-${name}.mjs`);
          fs.writeFileSync(f, OCD_TEXT.replace(from, to));
          return (await runOCD(await import(f), want)).filter(([, r]) => !r[0]).map(([n]) => n);   // the leg it must red, not all of them: the row's budget
        };
        for (const [name, label, from, to, want] of [
          ['door', 'a door that drops the chat\'s filter ⇒ RED on the rows\' door', '...v.filter ? { filter: v.filter } : {}', '...{}', /^OCD law 1 the row of a composed message/],
          ['clear', 'a door from inside clearing an open filter (the base\'s `_outboxDoor`) ⇒ RED on «never clears»', ' && !o.inside) setOutboxFilter(null)', ') setOutboxFilter(null)', /^OCD law 1 a door from INSIDE/],
          ['all', 'the filter forcing «All» again (the base) ⇒ RED on «opens on what waits»', 'let forcedFrom = filter ? view : void 0;', 'let forcedFrom = filter ? view : void 0; if (filter) view = "all";', /^OCD law 2 the door opens on what waits/],
          ['words', 'a row saying its proposal\'s raw state (a second vocabulary) ⇒ RED on «the card\'s OWN words»', 'for (const w of proposalWords(p))', 'for (const w of [{ cls: "x", text: p.state }])', /^OCD law 3 a row says each state/],
          ['h3', 'a press writing its All over the owner\'s view (r1\'s `show`) ⇒ RED on the five steps', 'pressAll = true;', 'view = "all";', /^OCD H3 THE FIVE STEPS/],
          ['j1', 'the proposal a row names deciding before its newest op (r2\'s `openVerdict`) ⇒ RED on «the newest op decides»', 'if (row.query && ', 'if (!rowProposalOf(row, recordOf) && row.query && ', /^OCD J1 THE NEWEST OP DECIDES/],
          ['j2', 'a press on a gone proposal leaving the old mark (r2\'s `show`) ⇒ RED on «always moves the mark»', 'pressed = p && inside ? id : null;', 'if (p) pressed = inside ? id : null;', /^OCD J2 A PRESS ALWAYS/],
          ['j3a', 'the failed read forgetting the press though the feed holds a list ⇒ RED on J3a', 'if (last) showPending();', '', /^OCD J3a /],
          ['j3b', 'a press from inside not lifting a forced All ⇒ RED on J3b', 'if (inside) pressAll = false;', '', /^OCD J3b /],
        ]) {
          await legOSC(`MUTANT OCD ${label}`, async () => { const red = await ocdRed(name, from, to, want); return [red.some((n) => want.test(n)), red]; });
        }
        for (const [name, label, from, to, want] of [
          ['h4', 'a row naming its proposal with no list held (r1\'s guess) ⇒ RED on the reply\'s conversation', 'return row.convId ? null : String(row.proposalId);', 'return String(row.proposalId);', /^OCD H4 no list held \(the feed/],
          ['h4p', 'a press forgotten when the window\'s read failed ⇒ RED on «says what it knows»', 'if (readFailed && last) showPending();', '', /^OCD H4 the window says what it knows/],
        ]) {
          await legOSC(`MUTANT OCD ${label}`, async () => {
            if (OCD_TEXT.split(from).length !== 2) return [false, `not spelled once in the bundle: ${from}`];
            const red = (await noListLegs(name, OCD_TEXT.replace(from, to))).filter(([, r]) => !r[0]).map(([n]) => n);
            return [red.some((n) => want.test(n)), red];
          });
        }
        // THE DOOR CENSUS: every `openChannelOutbox(` call in src/, by file and what it says — a new door must say which it is
        await legOSC('OCD THE DOOR CENSUS: every call of openChannelOutbox is named INSIDE a conversation (names its filter / `inside`) or OUTSIDE (clears a filter); a new door is RED until it says which', () => {
          const DOORS = [
            ['src/lib/channel-touch-view.js', "app.openChannelOutbox({ inside: true, ...(v.filter ? { filter: v.filter } : {}), ...(v.show ? { show: v.show } : {}) })", 'inside', 'a row that names a proposal: the Channels chip\'s rows + the tool-card rows, the ONE door'],
            ['src/lib/chat-view.js', 'this.app.openChannelOutbox?.({ filter: this._outboxFilter() })', 'inside', 'the chat\'s «Outbox · N» chip'],
            ['src/lib/channel-outbox.js', 'app.openChannelOutbox({ show: String(p.replacedBy) })', 'keeps', '«replaced»: keeps the view, drops the filter only when it hides the newer one'],
            ['src/lib/channel-outbox.js', 'app.openChannelOutbox({ show: String(a.id) })', 'keeps', 'lane bl-msg B-9b9c: «Show it» on another reply to the same message — keeps the view, like «replaced»'],
            ['src/lib/channel-outbox.js', 'app.openChannelOutbox({ filter: f })', 'inside', 'a card\'s «Only drafts by <agent>»'],
            ['src/lib/channel-outbox.js', 'c.app.openChannelOutbox({ filter: { keys: sessionKeysOf(c.s), name: c.displayName || c.s.name || t(\'this conversation\') } })', 'inside', 'the session menu\'s «Outbox of this conversation»'],
            ['src/lib/channel-outbox.js', 'app.openChannelOutbox({ syncId })', 'keeps', 'a layout replay'],
            ['src/lib/channel-outbox.js', 'app.openChannelOutbox(); };', 'outside', 'a channel window\'s «Open the Outbox» (a Lark / Slack conversation, not a chat)'],
            ['src/lib/channel-outbox.js', 'c.app.openChannelOutbox() })', 'outside', '⚙ command «Outbox…»'],
            ['src/lib/channel-outbox.js', 'run: (c) => c.app.openChannelOutbox(),', 'outside', '⚙ menu «Outbox…»'],
            ['src/lib/channels-panel.js', '() => app.openChannelOutbox()', 'outside', 'the rail panel\'s Outbox button'],
            ['src/lib/channel-outbox.js', "dw.onclick = (ev) => { ev.stopPropagation(); app.openChannelOutbox({ filter: f }); };", 'inside', 'an Outbox row\'s drafter name: only that agent\'s drafts (lane ui-needs-a-button pick 5, channels-groups-outbox-4)'],
            ['src/lib/channel-account-dialogs.js', "door: 'outbox', run: open(() => app.openChannelOutbox())", 'outside', 'an account dialog\'s «Open Outbox» (an outbox reference\'s door — lane ui-needs-a-button)'],
            ['src/lib/internal-link-ui.js', 'app.openChannelOutbox({ show: id })', 'keeps', 'r12613 B: this hub\'s own card address of an outbox draft, pressed in the chat or For you — the Outbox at that draft, its view kept like «replaced»'],
            ['src/lib/user-todos-actions.js', 'const ROW_DOORS = { outbox: () => app.openChannelOutbox?.(),', 'outside', 'the For-you Outbox pointer\'s «Open the Outbox» — the door its registry row declares (lane ui-needs-a-button pick 6)'],
          ];
          const files = [...new Set(DOORS.map((d) => d[0]))];
          const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
          const sites = {};
          for (const f of walk(path.join(REPO, 'src'))) {
            const rel = path.relative(REPO, f).split(path.sep).join('/');
            if (rel === 'src/lib/app.js') continue;   // the method itself
            const n = fs.readFileSync(f, 'utf-8').split(/\bopenChannelOutbox(?:\?\.)?\(/).length - 1;
            if (n) sites[rel] = n;
          }
          const fn = /export function openChannelOutbox\(/;
          const bad = [];
          for (const [f, n] of Object.entries(sites)) {
            const src = fs.readFileSync(path.join(REPO, f), 'utf-8');
            const named = DOORS.filter((d) => d[0] === f).length + (fn.test(src) ? 1 : 0);
            if (!files.includes(f) || named !== n) bad.push({ f, calls: n, named });
          }
          for (const d of DOORS) if (!fs.readFileSync(path.join(REPO, d[0]), 'utf-8').includes(d[1])) bad.push({ gone: d[3] });
          const insideRows = DOORS.filter((d) => d[2] === 'inside').every((d) => /inside: true|filter:/.test(d[1]));
          return [!bad.length && insideRows && DOORS.length === 15, bad];   // lane bl-msg B-9b9c: + «Show it» (another reply to the same message); lane ui-needs-a-button pick 5: + an Outbox row's drafter name; pick 6: + the For-you Outbox pointer's «Open the Outbox»; r12613 B: + this hub's own card address of an outbox draft pressed inside VibeSpace (the Outbox at it)
        });
        await legOSC('OCD the filter bar stays on screen: sticky over an opaque background; EVERYTHING the window scrolls to clears it — one selector list, one variable for the bar\'s height, no bar no margin (the geometry: chrome ㉕)', () => {
          const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8');
          const src = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
          const bar = /\n\.chan-outbox-filter \{([^}]*)\}/.exec(css);
          const barOk = !!bar && /position: sticky/.test(bar[1]) && /top: -10px/.test(bar[1]) && /margin-top: -10px/.test(bar[1]) && /background: var\(--bg-window\)/.test(bar[1]) && /height: var\(--chan-outbox-bar\)/.test(bar[1]);
          const rule = css.includes('.chan-outbox-list:has(> .chan-outbox-filter) :is(.chan-orow, .chan-prop, .chan-outbox-sec) { scroll-margin-top: calc(var(--chan-outbox-bar) + 4px); }');
          const oneRule = (css.match(/chan-[^\n{]*\{[^}\n]*scroll-margin-top/g) || []).length === 1;
          const targets = (src.match(/\.scrollIntoView\(/g) || []).length;   // reveal (a card, its row), onReview (a card), onAll (a head), show (a row): a new one says what it lands on
          return [barOk && rule && oneRule && targets === 5, { bar: bar && bar[1], rule, oneRule, targets }];
        });
        await legOSC('OCD the wiring: the chip\'s rows and the tool-card rows reach the ONE door WITH the chat\'s filter; the row\'s state words come through the chat', () => {
          const cv = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf-8'), tv = fs.readFileSync(path.join(REPO, 'src/lib/channel-touch-view.js'), 'utf-8'), sb = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf-8');
          return [cv.includes('onChannelOpen: (row) => openTouchRow(this.app, row, { filter: this._outboxFilter(), conversation: this._connectConversation() })') && tv.includes('openTouchRow(view.app, rowEl._row, { filter: view._outboxFilter?.() || null, conversation: view._connectConversation?.() || null })') && cv.includes('channelRowWords: rowProposalWords') && sb.includes('this._paintChannelRowStates();\n    const face = outboxChipFace(v);'), 'wiring'];
        });
      }
    } finally { Date.now = realNow; }
  }
  for (const [k, d] of Object.entries(saved)) { try { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } catch {} }
  // F4 CSS: no envelope line clips
  const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8');
  const ruleOf = (sel) => { const m = new RegExp(`(^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css); return m ? m[2] : null; };
  const clips = (r) => r === null || /nowrap|ellipsis|overflow:\s*hidden/.test(r);
  ok(!clips(ruleOf('.chan-prop-where')) && !clips(ruleOf('.chan-prop-env')) && !clips(ruleOf('.chan-prop-env-v')), 'F4 CSS: the where line and every envelope row WRAP — no nowrap / ellipsis / overflow hidden', JSON.stringify([ruleOf('.chan-prop-where'), ruleOf('.chan-prop-env-v')]));
  ok(clips('.chan-prop-where { font-size: 11px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'), 'CONTROL: the pre-fix one-line rule is caught by the same census');
  // the client wiring pins (the card's press is armed; the approve body carries the digest)
  const csrc = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
  ok(/shown: P\.shownDigest\(p\)/.test(csrc) && (csrc.match(/\.onclick = armedOnly\(card, /g) || []).length >= 6 && /const openMenu = armedOnly\(card, /.test(csrc) && /placeArmed\(sec,/.test(csrc) && /placeArmed\(list, nodes\)/.test(csrc) && !/el\('div', 'chan-prop-text', p\.text/.test(csrc), 'PINS: the approve POST carries `shown`; Approve, Reject, both chevrons and the reject box are armed-only; both containers re-arm moved cards; the body is revealed, never raw');
  // ── lane reaction-approve-shown (the owner's hub, 2026-10-28: an agent's proposed 👍 refused on every press since
  //    2.369.197 — the card's reaction / recall road posted no `shown`): THE APPROVE CENSUS, grep-derived over the
  //    client tree. It classifies each URL EXPRESSION — every string / template literal on a non-comment line, a template
  //    whole with its `${…}` raw — never the line (acceptance r2: a whole line exempted by one family's prefix hid
  //    whatever else it built, and a verb computed in a `${…}` was never matched). A literal that names an approve (a
  //    `/approve` segment, or `'approve'` computed inside a `${…}`) is another family's by the PREFIX of the literal
  //    itself (its own route and rules); a literal under `/api/channels/outbox` has its verb READ — a computed or
  //    concatenated verb is unclassified. An outbox approve must send `shown: P.shownDigest(` on its line and be THE ONE
  //    (the card's door `approveProposal`, called by every road). Unclassified and planted sites are red by name. ──
  {
    const OTHER_APPROVES = ['/api/channels/api/proposals/', '/api/channels/api/cards/', '/api/browser/proposals/', '/api/browser/logins/cards/', '/api/browser/surfaces/', '/api/apps/proposals/', '/api/channels/reach-requests/'];
    const OUTBOX = '/api/channels/outbox';
    const clientFiles = () => {
      const out = [['src/client.js', fs.readFileSync(path.join(REPO, 'src/client.js'), 'utf-8')]];
      for (const f of fs.readdirSync(path.join(REPO, 'src/lib'), { recursive: true }).map(String).filter((f) => f.endsWith('.js')).sort()) out.push([`src/lib/${f}`, fs.readFileSync(path.join(REPO, 'src/lib', f), 'utf-8')]);
      return out;
    };
    // the literals of one line (a `//` outside a literal ends the code); a template keeps its `${…}` raw, the quotes and
    // templates nested inside an expression followed to their own ends
    const literalsOf = (line) => {
      const n = line.length, out = [];
      const close = (q, j) => {
        while (j < n) {
          const ch = line[j];
          if (ch === '\\') { j += 2; continue; }
          if (ch === q) return j + 1;
          if (q === '`' && ch === '$' && line[j + 1] === '{') {
            let depth = 1; j += 2;
            while (j < n && depth) {
              const c2 = line[j];
              if (c2 === "'" || c2 === '"' || c2 === '`') { j = close(c2, j + 1); continue; }
              if (c2 === '{') depth++; else if (c2 === '}') depth--;
              j++;
            }
            continue;
          }
          j++;
        }
        return n + 1;
      };
      for (let i = 0; i < n; i++) {
        const ch = line[i];
        if (ch === '/' && line[i + 1] === '/') break;
        if (ch === "'" || ch === '"' || ch === '`') { const e = close(ch, i + 1); out.push(line.slice(i + 1, Math.min(e - 1, n))); i = e - 1; }
      }
      return out;
    };
    const namesApprove = (s) => /\/approve\b/.test(s) || /\$\{[^]*['"`]approve['"`]/.test(s);
    // an outbox literal's verb, READ: the segment after the id; '' = the list read; null = computed / concatenated
    const outboxVerb = (s) => {
      if (s === OUTBOX || s.startsWith(OUTBOX + '?')) return '';
      const m = /^\/api\/channels\/outbox\/(?:\$\{(?:[^{}]|\{[^{}]*\})*\}|[^/$?#`'"]+)\/([a-z][a-z-]*)(?=$|[/?#])/.exec(s);
      return m ? m[1] : null;
    };
    const approveCensus = (files) => {
      const sites = [], bad = [], unclassified = [];
      let other = 0;
      for (const [rel, src] of files) if (src.includes('approve') || src.includes('/channels/outbox')) src.split('\n').forEach((line, i) => {
        if (!/approve|\/channels\/outbox/.test(line) || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
        const at = `${rel}:${i + 1}`;
        for (const lit of literalsOf(line)) {
          if (lit.includes('/channels/outbox')) {
            const verb = lit.startsWith(OUTBOX) ? outboxVerb(lit) : null;
            if (verb === null) { unclassified.push(at); continue; }
            if (verb !== 'approve') continue;
            sites.push(at);
            if (!/\bshown: P\.shownDigest\(/.test(line)) bad.push(at);
          } else if (namesApprove(lit)) {
            if (OTHER_APPROVES.some((x) => lit.startsWith(x))) other++;
            else unclassified.push(at);
          }
        }
      });
      return { sites, bad, unclassified, other };
    };
    const files = clientFiles();
    const real = approveCensus(files);
    const door = csrc.split('\n').findIndex((l) => /^function approveProposal\(p, body\) \{$/.test(l));
    const roads = (csrc.match(/await approveProposal\(p, \{/g) || []).length;
    ok(files.length > 100 && real.bad.length === 0 && real.unclassified.length === 0 && real.sites.length === 1 && real.sites[0] === `src/lib/channel-outbox.js:${door + 2}` && roads === 2,
      `APPROVE CENSUS (${files.length} client files): ONE outbox approve POST — the door approveProposal, sending \`shown\` — and both card roads (text; reaction / recall) call it; every other approve URL is another family's`, JSON.stringify({ ...real, door: door + 2, roads }));
    const planted = approveCensus([...files, ['src/lib/zz-planted.js', "  const r = await fetchJson(`/api/channels/outbox/${encodeURIComponent(id)}/approve`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ expectWakes: 0 }) });"]]);
    ok(planted.bad.length === 1 && planted.bad[0] === 'src/lib/zz-planted.js:1', 'CONTROL: a planted outbox approve POST without `shown` is RED BY NAME (src/lib/zz-planted.js:1)', JSON.stringify(planted.bad));
    // the base's shape (2.369.197 → .360): the reaction / recall road with its own POST, no digest — a mutant of THIS source
    const ROAD = 'const r = await approveProposal(p, { expectWakes: 0, ';
    const mut = csrc.replace(ROAD, 'const r = await post(`/api/channels/outbox/${encodeURIComponent(p.id)}/approve`, { expectWakes: 0, ');
    const mline = csrc.split('\n').findIndex((l) => l.includes(ROAD)) + 1;
    const base = approveCensus(files.map(([rel, src]) => [rel, rel === 'src/lib/channel-outbox.js' ? mut : src]));
    ok(csrc.split(ROAD).length === 2 && base.bad.length === 1 && base.bad[0] === `src/lib/channel-outbox.js:${mline}` && base.sites.length === 2, `CONTROL: the base's reaction / recall road (its own approve POST, no digest) is RED BY NAME (src/lib/channel-outbox.js:${mline})`, JSON.stringify(base));
    const unk = approveCensus([...files, ['src/lib/zz-other.js', "  await fetchJson(`/api/zz/${id}/approve`, { method: 'POST' });"]]);
    ok(unk.unclassified.length === 1 && unk.unclassified[0] === 'src/lib/zz-other.js:1', 'CONTROL: an approve URL of no known family is RED BY NAME until it is classified (src/lib/zz-other.js:1)', JSON.stringify(unk.unclassified));
    // acceptance r2: the shapes a LINE census could not see — each RED BY NAME (r1's census passed every one but the last)
    const PLANTS = [
      ['zz-ternary', 'bad', "  const r = await post(cond ? '/api/channels/outbox/x/approve' : '/api/apps/proposals/x/approve', {});"],
      ['zz-verb', 'unclassified', "  await post(`/api/channels/outbox/${encodeURIComponent(id)}/${ok ? 'approve' : 'reject'}`, { shown: P.shownDigest(p) });"],
      ['zz-exempt', 'unclassified', "  await fetchJson(`/api/apps/proposals/${id}/approve`, {}); await post(`/api/channels/outbox/${id}/${verb}`, {});"],
      ['zz-concat', 'unclassified', "  await post('/api/channels/outbox/' + id + '/approve', {});"],
    ];
    for (const [name, list, line] of PLANTS) {
      const c = approveCensus([...files, [`src/lib/${name}.js`, line]]);
      ok(c[list].includes(`src/lib/${name}.js:1`) && real[list].length === 0, `CONTROL r2: ${line.trim().slice(0, 96)} — RED BY NAME in ${list} (src/lib/${name}.js:1)`, JSON.stringify({ bad: c.bad, unclassified: c.unclassified }));
    }
    // acceptance r2: THE DECISION-BINDING CENSUS over the awaiting card — every click binding goes through THE ONE arming
    // helper `armedOnly` (Edit… decides nothing: the one exemption); the reaction / recall road bound Reject… and the
    // reject box's Reject bare, so a person's press inside the arming window acted
    const DECIDES_NOTHING = ['edit'];
    const bindCensus = (src) => {
      const ls = src.split('\n');
      const fn = ls.findIndex((l) => l.startsWith('export function renderProposalCard('));
      const from = ls.findIndex((l, i) => i > fn && l === "  if (p.state === 'awaiting-approval') {");
      const to = ls.findIndex((l, i) => i > from && l === '}');
      const binds = [], bare = [];
      for (let i = from; fn >= 0 && from > fn && i < to; i++) {
        const m = /\b([A-Za-z_$][\w$]*)\.onclick = (.*)$/.exec(ls[i]);
        if (!m || DECIDES_NOTHING.includes(m[1])) continue;
        binds.push(`src/lib/channel-outbox.js:${i + 1}`);
        if (!/^armedOnly\(card, /.test(m[2]) && m[2] !== '(ev) => { ev.stopPropagation(); openMenu(ev); };') bare.push(`src/lib/channel-outbox.js:${i + 1}`);
      }
      const inner = ls.slice(from, to).join('\n');
      return { binds, bare, helper: /const openMenu = armedOnly\(card, /.test(inner), bypass: (inner.match(/\bcardArmed\(/g) || []).length };
    };
    const bc = bindCensus(csrc);
    ok(bc.binds.length === 7 && bc.bare.length === 0 && bc.helper && bc.bypass === 0, 'DECISION-BINDING CENSUS: every decision button of the awaiting card (a reaction / recall\'s Approve, Reject… and box Reject; a text\'s Approve, Reject…, box Reject and both chevrons) is bound through THE ONE arming helper — no road calls cardArmed itself', JSON.stringify(bc));
    const RREJ = '      reject.onclick = armedOnly(card, () => {';
    const rline = csrc.split('\n').findIndex((l) => l === RREJ) + 1;
    const bm = bindCensus(csrc.replace(RREJ, '      reject.onclick = () => {'));
    ok(csrc.split(RREJ).length === 2 && bm.bare.length === 1 && bm.bare[0] === `src/lib/channel-outbox.js:${rline}`, `CONTROL: 084487bc's reaction / recall Reject… (bound bare) is RED BY NAME (src/lib/channel-outbox.js:${rline})`, JSON.stringify(bm));
  }
}
for (const r of copiesCensusR6(MR6.files, MR6.dir, REPO, { minCopies: 5 })) ok(r.pass, r.name, r.detail);

// ── §6 lane channel-threads (spec §5.2 / §5.3): the REACTION proposal kind, the account's reaction row, a reply
//    INTO a thread — PURE tables, then the real engine over the fake adapter through every transition, then controls ──

// ── lane bl-mail (agent feedback fb-5c2d190c69, 主开发 r6017): THE PLAIN-TEXT TRUTH, from the CAPABILITY ROW ──
//    A channel whose row says `sendText: 'plain'` (Lark, Gmail: the characters as typed) and a text holding Markdown marks: the
//    proposal's view carries `plainText: {marks}` — the agent's reply answer and the card read it. Driven by the ROW, never by an
//    adapter's name: the FAKE vendor's row says plain here, Lark's row without its cell says nothing. CONTROL: the release's rows
//    (no cell) ⇒ the view carries nothing — the judge below reads red there
{
  console.log('§P the plain-text truth: the marks from the capability row (fb-5c2d190c69)');
  const CAPSM = require(path.join(REPO, 'src/channel-caps.js'));
  const MDT = 'The **release** is out\n# Notes\nrun `make ship`';
  const T = [
    ['plain words, a list\n- one\n- two\n> a quote, 5 * 3', []],
    [MDT, ['**', '`', '#']],
    ['__b__ ~~s~~ ```\ncode\n``` [docs](https://example.com/x)', ['__', '~~', '```', '[text](url)']],
    ['#hashtag and a #3 issue', []],
  ];
  const badT = T.filter(([x, want]) => JSON.stringify(CAPSM.markdownMarksOf(x)) !== JSON.stringify(want)).map(([x]) => ({ x, got: CAPSM.markdownMarksOf(x) }));
  ok(badT.length === 0, `PURE markdownMarksOf: ${T.length} texts → their marks, each once, in order (none for plain words, a list, a quote, a lone *, a #hashtag)`, badT);
  const larkMod = require(path.join(REPO, 'src/channels/lark.js')), gmailMod = require(path.join(REPO, 'src/channels/gmail.js')), slackMod = require(path.join(REPO, 'src/channels/slack.js'));
  const base0 = fake.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] });
  const { sendText: _drop, ...larkNoCell } = larkMod.caps;
  ok(larkMod.caps.sendText === 'plain' && gmailMod.caps.sendText === 'plain' && slackMod.caps.sendText === undefined && base0.caps.sendText === undefined,
    'the rows: Lark (msg_type text) and Gmail (text/plain) say their text goes plain; Slack (its own mrkdwn) and the fake vendor say nothing', JSON.stringify([larkMod.caps.sendText, gmailMod.caps.sendText, slackMod.caps.sendText, base0.caps.sendText]));
  ok(JSON.stringify(CAPSM.plainTextNote(larkMod.caps, MDT)) === '{"marks":["**","`","#"]}' && CAPSM.plainTextNote(larkMod.caps, 'plain words') === null && CAPSM.plainTextNote(larkNoCell, MDT) === null && JSON.stringify(CAPSM.plainTextNote({ ...base0.caps, sendText: 'plain' }, MDT)) === '{"marks":["**","`","#"]}',
    'plainTextNote follows the ROW: Lark\'s row + marks ⇒ the marks; plain words ⇒ none; Lark\'s row WITHOUT its cell ⇒ none (never the name); a fake vendor whose row says plain ⇒ the marks');
  // the registry's own road (the one the engine's adapters take): a row whose sendText is not `plain` is refused by name
  let badCell = null; try { CH.createChannelRegistry().register({ ...base0, caps: { ...base0.caps, sendText: 'markdown' } }); } catch (e) { badCell = e.message; }
  let okCell = 'not run'; try { CH.createChannelRegistry().register({ ...base0, caps: { ...base0.caps, sendText: 'plain' } }); okCell = null; } catch (e) { okCell = e.message; }
  ok(/caps\.sendText must be one of plain/.test(badCell || '') && okCell === null, 'the registry\'s validator: sendText is `plain` or absent — any other value refuses the adapter by name', { badCell, okCell });
  const rowReg = (caps) => { const registry = CH.createChannelRegistry(); registry.register({ ...base0, caps }); return registry; };
  const viewOf = async (caps, name) => {
    const W = mkEngine({ name, registry: rowReg(caps) }); await prime(W.eng);
    const pm = await W.eng.propose({ kind: 'user' }, A, C, { text: MDT });
    const pp = await W.eng.propose({ kind: 'user' }, A, C, { text: 'plain words only' });
    await W.eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'draft' });
    const pa = await W.eng.propose(AGENT, A, C, { text: MDT });
    const list = W.eng.outboxView().proposals;
    return { owner: list.find((x) => pm.proposal && x.id === pm.proposal.id) || null, plain: list.find((x) => pp.proposal && x.id === pp.proposal.id) || null, agentAnswer: pa && pa.proposal ? pa.proposal : pa };
  };
  const V = await viewOf({ ...base0.caps, sendText: 'plain' }, 'fb-plain-row');
  const marksOf = (v) => JSON.stringify(v && v.plainText ? v.plainText.marks : null);
  ok(marksOf(V.owner) === '["**","`","#"]' && marksOf(V.agentAnswer) === '["**","`","#"]' && V.plain && !V.plain.plainText,
    'a real engine: on a row that says plain, the owner\'s view AND the agent\'s propose answer carry the marks; plain words carry none', JSON.stringify({ owner: marksOf(V.owner), agent: marksOf(V.agentAnswer), plain: V.plain && V.plain.plainText }));
  const R = await viewOf(base0.caps, 'fb-release-row');
  ok(!(R.owner && R.owner.plainText) && !(R.agentAnswer && R.agentAnswer.plainText), 'CONTROL: the release\'s row (no sendText cell) ⇒ the view says nothing — the leg above reads RED there');
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
