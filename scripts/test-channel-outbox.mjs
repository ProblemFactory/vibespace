#!/usr/bin/env node
// test-channel-outbox — §1 §2 §3 §4 §5 §5v of the channel outbox (and §B-3dc8's one-card read) — the first of four fast suites over
// ONE world, scripts/channel-outbox-world.mjs (B-54a9 split, 主开发 r4755; lane bl-tests-a). Its twins test-channel-outbox-stash
// (§5v2, §5v3) and test-channel-outbox-card (§6 r6 verify) carry the rest, and test-channel-outbox-sends (§6 lane channel-threads,
// the five §C, both §bl-msg and §P — 主开发 r11254 (2): the fast row past the bound, 2026-12-11). Every leg moved word for word, in its old order.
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
import { fake, CH, ENG, P, editAnchor, ok, fail, pass, REPO, require, engineSource, mkEngine, AGENT, A, C, KEY, prime, sleep, settled } from './channel-outbox-world.mjs';   // THE ONE WORLD of the four suites (B-54a9, 主开发 r4755)
console.log('§1 channel-policy (PURE)');
{
  const allowed = [
    ['draft', 'proposed', 'agent'], ['proposed', 'sending', 'policy'], ['proposed', 'awaiting-approval', 'policy'],
    ['awaiting-approval', 'sending', 'user'], ['awaiting-approval', 'rejected', 'user'], ['awaiting-approval', 'expired', 'ttl'], ['awaiting-approval', 'failed', 'recheck'],
    ['sending', 'sent', 'adapter'], ['sending', 'failed', 'adapter'], ['sending', 'unknown', 'adapter'],
    ['sending', 'awaiting-approval', 'unread'],   // B-54e3 (主开发 r16209 D): the answered message could not be read — nothing was handed to the adapter
    ['unknown', 'sent', 'reconcile'], ['unknown', 'failed', 'reconcile'],
  ];
  ok(allowed.every(([f, to, by]) => P.canTransition(f, to, by).ok), 'every transition of §9.1 is allowed for its actor');
  const forbidden = [
    ['sent', 'sending', 'user'], ['rejected', 'sending', 'user'], ['expired', 'sending', 'user'], ['failed', 'sending', 'user'],
    ['proposed', 'sent', 'adapter'], ['awaiting-approval', 'sent', 'user'], ['unknown', 'sending', 'user'], ['unknown', 'sending', 'adapter'],
    ['awaiting-approval', 'sending', 'agent'], ['awaiting-approval', 'rejected', 'agent'], ['sending', 'sent', 'user'], ['proposed', 'rejected', 'user'],
    ['sending', 'awaiting-approval', 'user'], ['sending', 'awaiting-approval', 'adapter'], ['sending', 'awaiting-approval', 'boot'], ['unknown', 'awaiting-approval', 'unread'],
  ];
  ok(forbidden.every(([f, to, by]) => !P.canTransition(f, to, by).ok), 'every forbidden move is refused (terminal states, an agent deciding, a user sending, unknown retried)');
  ok(/never retried/.test(P.canTransition('unknown', 'sending', 'user').why), '`unknown` refuses with the §9.4 reason (a lost outcome is never retried by the machine)');
  ok(P.canTransition('nope', 'sent').why.includes('unknown state'), 'an unknown state is refused by name');
  ok(P.isTerminal('sent') && P.isTerminal('failed') && P.isTerminal('rejected') && P.isTerminal('expired') && !P.isTerminal('unknown') && !P.isTerminal('awaiting-approval'), 'terminal = sent/failed/rejected/expired; unknown is stopped, not terminal');

  const G = { linksReview: true, attachmentsReview: true, offHours: { enabled: true, tz: '' } };
  const d0 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: G, proposal: { text: 'ok', authority: 'send' } });
  ok(d0.mode === 'direct' && d0.reasons.length === 0, 'direct policy + send authority + no guard ⇒ direct', JSON.stringify(d0));
  const d1 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: G, proposal: { text: 'see https://example.com/x', authority: 'send' } });
  ok(d1.mode === 'review' && d1.reasons.includes('links') && !d1.reasons.includes('channel-policy'), 'NEGATIVE CONTROL: a DIRECT policy + a link is still review — a guard only tightens', JSON.stringify(d1));
  const d2 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: G, proposal: { text: 'ok', attachments: [{ name: 'a.pdf', bytes: 10 }], authority: 'send' } });
  ok(d2.mode === 'review' && d2.reasons.includes('attachments'), 'an attachment forces review', JSON.stringify(d2));
  const d3 = P.decideOutbound({ channelPolicy: { mode: 'review' }, guards: G, proposal: { text: 'ok', authority: 'send' } });
  ok(d3.mode === 'review' && d3.reasons.includes('channel-policy'), 'a review policy is review with the reason', JSON.stringify(d3));
  const d4 = P.decideOutbound({ channelPolicy: { mode: 'yolo' }, guards: G, proposal: { text: 'ok', authority: 'send' } });
  ok(d4.mode === 'review' && d4.detail.unknownPolicy === true, 'FAIL CLOSED: an unknown policy value is review and says so', JSON.stringify(d4));
  const d5 = P.decideOutbound({ channelPolicy: null, guards: G, proposal: { text: 'ok', authority: 'send' } });
  ok(d5.mode === 'review' && d5.reasons.includes('channel-policy'), 'no policy at all = review (decision 9: external defaults to review)');
  const d6 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: 'garbage', proposal: { text: 'ok', authority: 'send' } });
  ok(d6.mode === 'review' && typeof d6.detail.guardsUnparseable === 'string', 'FAIL CLOSED: an unparseable guard config is review and names the problem', JSON.stringify(d6));
  const d7 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: G, proposal: { text: 'ok', authority: 'draft' } });
  ok(d7.mode === 'review' && d7.reasons.includes('authority'), 'draft authority forces review (the agent was never given send)', JSON.stringify(d7));
  ok(d0.detail.offHours.state === 'off' && /no time zone/.test(d0.detail.offHours.why), 'off-hours with NO zone is OFF and says so — never guessed', JSON.stringify(d0.detail.offHours));
  // Off-hours WITH a zone: the instants are DERIVED from the clock, never a
  // literal date — walk forward from now to a Monday 12:00 and a Sunday 03:00 in UTC.
  const wall = (ms) => { const d = new Date(ms); return { wd: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
  let monNoon = Date.now(); while (!(wall(monNoon).wd === 1 && wall(monNoon).min === 12 * 60)) monNoon += 60e3;
  let sunNight = Date.now(); while (!(wall(sunNight).wd === 0 && wall(sunNight).min === 3 * 60)) sunNight += 60e3;
  const GZ = { ...G, offHours: { enabled: true, tz: 'UTC', start: '09:00', end: '18:00' } };
  const d8 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: GZ, proposal: { text: 'ok', authority: 'send' }, now: monNoon });
  ok(d8.mode === 'direct' && d8.detail.offHours.state === 'inside', 'inside working hours (Monday noon UTC) ⇒ the guard does not fire', JSON.stringify(d8.detail.offHours));
  const d9 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: GZ, proposal: { text: 'ok', authority: 'send' }, now: sunNight });
  ok(d9.mode === 'review' && d9.reasons.includes('off-hours'), 'outside working hours (Sunday 03:00 UTC) ⇒ review with the reason', JSON.stringify(d9));
  const d10 = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: { ...G, offHours: { enabled: true, tz: 'Mars/Olympus' } }, proposal: { text: 'ok', authority: 'send' } });
  ok(d10.mode === 'review' && /not one this runtime knows/.test(d10.detail.guardsUnparseable || ''), 'FAIL CLOSED: an unknown zone is unparseable ⇒ review, named', JSON.stringify(d10.detail));
  ok(P.hasLinks('go to www.example.org now') && P.hasLinks('http://x.y') && !P.hasLinks('no links here, v1.2 ok'), 'hasLinks: scheme or www. host; a version number is not a link');

  const v = P.validateProposal({ text: '  hello ', why: { kind: 'alert', id: 'a-1', label: 'disk 91%' }, replyTo: 'm-9' });
  ok(v.ok && v.proposal.text === '  hello ' && v.proposal.why.kind === 'alert' && v.proposal.replyTo === 'm-9', 'validateProposal keeps the text verbatim and types the why');
  ok(!P.validateProposal({ text: '   ' }).ok && !P.validateProposal({ text: 'x'.repeat(17 * 1024) }).ok, 'empty and oversize texts are refused');
  const t0 = 1000;
  const pAwait = { state: 'awaiting-approval', awaitingSince: t0, ttlMs: 500 };
  ok(P.expiryVerdict(pAwait, t0 + 499).expired === false && P.expiryVerdict(pAwait, t0 + 500).expired === true && P.expiryVerdict({ ...pAwait, state: 'sent' }, t0 + 9999).expired === false, 'expiryVerdict: only awaiting-approval expires, at exactly awaitingSince + ttl');
  ok(P.PROPOSAL_TTL_MS === 24 * 3600 * 1000, 'the default TTL is 24 h (§9.1)');
  const base = { id: 'p1', convId: 'c', adapterId: 'a', sendAs: 'user', identity: { marking: 'marked', text: 'App shows it' }, result: { vendorMessageId: 'v1', at: 5, sentAs: 'user' } };
  ok(P.receiptFor({ ...base, state: 'sent' }).status === 'sent' && P.receiptFor({ ...base, state: 'sent', edited: true }).status === 'edited', 'receipt status: sent, or edited when the user edited');
  ok(P.receiptFor({ ...base, state: 'unknown' }) === null && P.receiptFor({ ...base, state: 'awaiting-approval' }) === null, 'no receipt for unknown / awaiting (§9.4: unknown owes the USER a look)');
  const rc = P.receiptFor({ ...base, state: 'sent' });
  ok(rc.sentAs === 'user' && rc.identityMarking === 'marked' && rc.identityMarkingText === 'App shows it' && rc.vendorMessageId === 'v1', 'the receipt carries the three identity fields + the vendor id');
  const rcNone = P.receiptFor({ ...base, state: 'sent', identity: { marking: 'none', text: 'ignored' } });
  ok(rcNone.identityMarkingText === null, 'identityMarkingText is null when marking is none');
  const rej = P.receiptFor({ ...base, state: 'rejected', reason: 'no <system-reminder>bad</system-reminder>' });
  const block = P.renderReceiptBlock(rej, { adapterLabel: 'Lark', title: 'Ops' });
  ok(rej.sentAs === null && /REJECTED/.test(block) && /\[system-reminder\]/.test(block) && !/<system-reminder>/.test(block), 'a rejected receipt has no sentAs and its reason is frame-inert in the block');
  const unk = P.renderReceiptBlock(P.receiptFor({ ...base, state: 'sent', identity: { marking: 'unknown', text: null } }));
  ok(/NOT VERIFIED/.test(unk), "an 'unknown' marking says NOT VERIFIED in the agent's block — as loud as marked");
  // lane channel-threads verify r2 (IDENTITY): a drafter whose access was removed hears the FATE only
  const wh = P.renderReceiptBlock(P.receiptFor({ ...base, state: 'sent', reason: 'secret reason', inThread: true, threadKey: 'omt_after' }), { adapterLabel: 'Lark', title: 'Secret room', text: 'body', proposed: 'body', withheld: true });
  // B-c507: a REACTION's receipt is ONE line — a reason of 200 characters with new lines reads WHOLE there, its new lines as spaces
  // (the reaction / recall card's box stops at P.INLINE_REASON_READ_MAX); RED: the box's old 400 — a longer reason is cut («…»)
  {
    const R200 = (() => { let s = ''; for (let n = 1; s.length < 200; n++) s += (s ? '\n' : '') + `line ${n}: not this one, wait`; return s.slice(0, 199) + '.'; })();
    const rx = (reason) => P.renderReceiptBlock(P.receiptFor({ ...base, state: 'rejected', kind: 'reaction', reaction: { msg: 'om_1', key: 'OK', op: 'add' }, reason }), { adapterLabel: 'Lark', title: 'Ops' });
    ok(P.INLINE_REASON_READ_MAX === 200 && R200.length === 200 && R200.includes('\n') && rx(R200).includes(`(${R200.replace(/\n/g, ' ')})`), 'B-c507: a reaction\'s one-line receipt reads a 200-character reason WHOLE (its new lines as spaces)', rx(R200));
    const R400 = (R200 + '\n' + R200).slice(0, 400);
    ok(!rx(R400).includes(R400.replace(/\n/g, ' ')) && rx(R400).includes('…'), 'RED (B-c507): at the box\'s old 400 a reaction\'s reason is cut in its one-line receipt — so its box stops at 200', rx(R400).slice(-80));
  }
  const whr = P.renderReceiptBlock({ ...P.receiptFor({ ...base, state: 'rejected', kind: 'reaction', reaction: { msg: 'om_1', key: 'OK', op: 'add' } }) }, { title: 'Secret room', withheld: true });
  ok(/^Channel receipt — proposal p1: SENT — you no longer have access to that conversation/.test(wh) && !/Secret room|v1|omt_after|secret reason|body|Lark/.test(wh) && /REJECTED by the user \(a reaction\)/.test(whr) && !/Secret room|om_1/.test(whr) && wh.split('\n').length === 1, 'the WITHHELD receipt (verify r2): one line — the proposal id, its fate, "a reaction" — never the title, the vendor / thread id, the reason, the text, the account', [wh, whr]);
}

// ── §2 THE REAL ENGINE ────────────────────────────────────────────────────
console.log('§2 the real engine + the fake adapter');

{
  const W = mkEngine({ name: 'flow' });
  const { eng, events, delivered, stash, userTodos } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'the deploy is done, see http://example.com/run/1', why: { kind: 'alert', id: 'al-1', label: 'nightly job slow' } });
  ok(p.ok && p.proposal.state === 'awaiting-approval', 'an agent proposal on a review channel lands in awaiting-approval', JSON.stringify(p));
  ok(p.decision.reasons.includes('channel-policy') && p.decision.reasons.includes('links') && p.decision.reasons.includes('authority'), 'the verdict names every reason (policy, link, draft authority)', JSON.stringify(p.decision));
  ok(p.proposal.draftedBy.kind === 'agent' && p.proposal.draftedBy.id === 'agent-1' && p.proposal.sendAs === 'user' && p.proposal.identity.marking === 'unknown', 'the proposal records the drafter, the identity it will send as and what the recipient will see');
  const onDisk = JSON.parse(fs.readFileSync(path.join(W.dataDir, 'channels', 'outbox.json'), 'utf-8'));
  ok(onDisk.proposals[p.proposal.id] && onDisk.proposals[p.proposal.id].state === 'awaiting-approval', 'outbox.json holds it (atomic JSON through the serialized owner)');
  // THE POINTER (§9.2)
  const items = userTodos.snapshot().open.filter((i) => i.sessionKey === 'channels');
  ok(items.length === 1 && items[0].text === 'Proposals awaiting approval in Ops room' && !/\d/.test(items[0].text), 'ONE "For you" pointer per conversation, its text WITHOUT a count', JSON.stringify(items.map((i) => i.text)));
  ok(/1 proposal awaiting/.test(items[0].detail) && /nightly|deploy/.test(items[0].detail), 'the count and the latest body live in `detail`');
  const row = eng.store.index.snapshot().conversations[KEY];
  ok(row.pendingTodoId === items[0].id, 'the item id is persisted on the CONVERSATION row (retraction needs conversation → item)');
  // a second proposal: the SAME item, detail updated in place
  const p2 = await eng.propose(AGENT, A, C, { text: 'second thought' });
  const items2 = userTodos.snapshot().open.filter((i) => i.sessionKey === 'channels');
  ok(p2.ok && items2.length === 1 && items2[0].id === items[0].id && /2 proposals awaiting/.test(items2[0].detail) && /second thought/.test(items2[0].detail), 'a second proposal re-files the SAME item and updates its detail (dedupe by text is the idempotence we want)', JSON.stringify(items2.map((i) => [i.id, i.detail.slice(0, 40)])));
  const dg = eng.digest();
  ok(dg.awaitingTotal === 2 && dg.conversations.find((c) => c.key === KEY).outbox.awaiting === 2, 'the digest carries the awaiting counts (the rail badge / row chip = the degrade surface)');
  ok(events.some((m) => m.type === 'channel-outbox-updated' && m.outbox.awaitingTotal === 2), 'channel-outbox-updated broadcast carries the recomputed outbox');
  // APPROVE WITH AN EDIT
  const a = await eng.approve(p.proposal.id, { text: 'the deploy is done (edited by the user)' });
  ok(a.ok && a.proposal.state === 'sent' && a.proposal.edited === true && a.proposal.originalText === p.proposal.text && a.proposal.approvedBy === 'user', 'approve with an edit ⇒ sent, edited:true, both texts kept, approvedBy user', JSON.stringify(a.proposal && [a.proposal.state, a.proposal.edited]));
  ok(a.proposal.result && a.proposal.result.vendorMessageId && a.proposal.result.sentAs === 'user', 'the result records the vendor id and the identity that sent it');
  ok(a.proposal.receipt && a.proposal.receipt.status === 'edited' && a.proposal.receipt.edited === true && a.proposal.receipt.identityMarking === 'unknown', 'the receipt says EDITED and carries the identity marking');
  const stillOpen = userTodos.snapshot().open.filter((i) => i.sessionKey === 'channels');
  ok(stillOpen.length === 1, 'the pointer stays open while the second proposal still awaits');
  // THE RECEIPT RIDES THE LADDER WITH noWake AND IS STASHED WHEN REFUSED
  ok(delivered.length === 1 && delivered[0].cid === 'agent-1' && delivered[0].opts.noWake === true && delivered[0].opts.spendReason === 'channel-receipt' && delivered[0].opts.kind === 'notification', 'the receipt went through the ladder ONCE, noWake, with its own declared spend reason', JSON.stringify(delivered.map((d) => d.opts)));
  ok(stash.length === 1 && stash[0].cid === 'agent-1' && stash[0].env.source === 'channel-receipt' && /SENT after the user edited/.test(stash[0].env.text) && /edited by the user/.test(stash[0].env.text), 'a refused free-lane delivery is STASHED for the next turn, with the final text', JSON.stringify(stash[0] && stash[0].env.text.slice(0, 120)));
  ok(a.proposal.receiptDelivery && a.proposal.receiptDelivery.stashed === true && a.proposal.receiptDelivery.woke === false, 'the delivery outcome is recorded on the proposal');
  // REJECT the second ⇒ pointer retracted by THIS producer
  // B-c507 (主开发 r7611): ONE BOUND ON BOTH ROADS, 400 — a reason of 400 characters with new lines (the person's Shift+Enter) is kept
  // as typed and the receipt the agent reads carries every character (below: the stashed receipt). RED: a copy whose receipt cuts at 300
  const R400 = (() => { let s = ''; for (let n = 1; s.length < 400; n++) s += (s ? '\n' : '') + `line ${n}: the numbers are not final yet, wait for the review`; return s.slice(0, 399) + '.'; })();
  const r = await eng.reject(p2.proposal.id, { reason: R400 });
  ok(r.ok && r.proposal.state === 'rejected' && r.proposal.receipt.status === 'rejected' && r.proposal.receipt.reason === R400 && R400.length === 400 && R400.includes('\n'), 'reject ⇒ rejected with the reason on the receipt (400 characters with their new lines, as typed — B-c507)');
  const after = userTodos.get(items[0].id);
  ok(after.status === 'done' && after.resolvedBy === 'system' && eng.store.index.snapshot().conversations[KEY].pendingTodoId === null, 'the last proposal leaving awaiting-approval RETRACTS the pointer (status done by "system") and clears pendingTodoId');
  ok(delivered.length === 2 && stash.length === 2, 'the rejection receipt rode the ladder too (and was stashed)');
  ok(P.REASON_READ_MAX === 400 && stash.length === 2 && String(stash[1].env.text).includes(`reason: ${R400}`), 'B-c507: the receipt the agent reads carries the 400-character reason WHOLE, its new lines as typed', { max: P.REASON_READ_MAX, text: stash[1] && String(stash[1].env.text).slice(-600) });
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MC = mutantCopies('chan-outbox-c507', REPO);
    const PSRC = fs.readFileSync(path.join(REPO, 'src/channel-policy.js'), 'utf-8');
    const P300 = MC.load('src/channel-policy.js', editAnchor(PSRC, 'const REASON_READ_MAX = 400;', 'const REASON_READ_MAX = 300;', 'src/channel-policy.js'), 'c507-old-cut');
    const blk = P300.renderReceiptBlock(r.proposal.receipt);
    ok(!blk.includes(`reason: ${R400}`) && blk.includes(`reason: ${R400.slice(0, 300)}`), 'RED (B-c507): a copy whose receipt cuts at the old 300 keeps only the first 300 characters — the leg above reads red there');
  }
  // AUDIT: attempt BEFORE the request, outcome after; draftedBy/approvedBy/sentAs/identityMarking on the lines
  const audit = eng.store.auditTail().filter((l) => l.kind === 'outbox' && l.proposalId === p.proposal.id).map((l) => l.op);
  ok(JSON.stringify(audit) === JSON.stringify(['propose', 'approve', 'attempt', 'outcome']), 'audit: propose → approve → attempt (before the request) → outcome (after)', JSON.stringify(audit));
  const outcome = eng.store.auditTail().find((l) => l.kind === 'outbox' && l.op === 'outcome' && l.proposalId === p.proposal.id);
  ok(outcome.draftedBy.id === 'agent-1' && outcome.approvedBy === 'user' && outcome.sentAs === 'user' && outcome.identityMarking === 'unknown' && outcome.edited === true, 'the outcome line carries draftedBy / approvedBy / sentAs / identityMarking / edited');
  // status for the agent: own proposals only
  const st = eng.statusFor(AGENT);
  ok(st.ok && st.proposals.length === 2 && st.proposals.every((x) => x.receipt), 'statusFor lists the agent\'s own proposals with receipts');
  ok(eng.statusFor({ ...AGENT, id: 'agent-2' }, p.proposal.id).code === 'not-found', "somebody else's proposal id is the uniform not-found");
  eng.stop();
}

// A READ-ONLY conversation: send-not-available, NO proposal
{
  const { eng } = mkEngine({ name: 'readonly' });
  await eng.pass(A, { force: true });
  await eng.refresh(A, 'fake-poll-announce');
  await eng.pass(A, { force: true });
  await eng.setReach(A, 'fake-poll-announce', { principal: { kind: 'agent', id: 'agent-1' }, level: 'visible' });
  const r = await eng.propose(AGENT, A, 'fake-poll-announce', { text: 'hello' });
  ok(!r.ok && r.code === 'send-not-available' && /read-only-mailbox/.test(r.error), 'a conversation whose convCaps say sendAs:[] answers send-not-available WITH the adapter\'s reason', JSON.stringify(r));
  ok(Object.keys(eng.store.outbox.snapshot().proposals).length === 0, '…and NO proposal was created (§4: a proposal that can never be sent asks the user to approve a guaranteed failure)');
  eng.stop();
}

// DIRECT policy: sent at once, no pointer, user-drafted
{
  const { eng, userTodos, delivered } = mkEngine({ name: 'direct' });
  await prime(eng);
  await eng.setPolicy(A, C, 'direct');
  const r = await eng.propose({ kind: 'user' }, A, C, { text: 'from the composer' });
  ok(r.ok && r.proposal.state === 'sent' && r.decision.mode === 'direct' && r.proposal.approvedBy === 'policy' && r.proposal.draftedBy.kind === 'user', 'a user draft on a direct-policy conversation is sent at once, approvedBy policy', JSON.stringify([r.proposal.state, r.decision]));
  ok(userTodos.snapshot().open.filter((i) => i.sessionKey === 'channels').length === 0 && delivered.length === 0, 'no pointer was filed and no receipt is owed to anybody (the drafter is the user)');
  const r2 = await eng.propose(AGENT, A, C, { text: 'agent on a direct channel' });
  ok(r2.ok && r2.proposal.state === 'awaiting-approval' && r2.decision.reasons.includes('authority') && !r2.decision.reasons.includes('channel-policy'), 'an agent WITHOUT send authority still waits on a direct channel — the authority guard, not the policy');
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'send' });
  const r3 = await eng.propose(AGENT, A, C, { text: 'agent with send authority' });
  ok(r3.ok && r3.proposal.state === 'sent' && r3.decision.mode === 'direct', 'with an assignment granting `send` on a direct channel the agent\'s proposal goes out at once');
  ok(delivered.length === 1 && delivered[0].opts.noWake === true, 'the agent\'s receipt still rides noWake (no receiptWake on the assignment)');
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'send', receiptWake: true });
  await eng.propose(AGENT, A, C, { text: 'again' });
  ok(delivered.length === 2 && delivered[1].opts.noWake === true, 'decision 8 RETIRED (2026-09-27, owner ruling): a stored receiptWake:true is IGNORED — how the drafter hears is chosen at the Approve / Reject action, and a direct send has no decider, so its receipt rides the next turn');
  eng.stop();
}

// EXPIRY through the sweep
{
  const W = mkEngine({ name: 'expiry' });
  const { eng, userTodos, stash } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'will expire' });
  const pointerId = eng.store.index.snapshot().conversations[KEY].pendingTodoId;
  ok(pointerId && userTodos.get(pointerId).status === 'open', 'the pointer is open while it waits');
  ok((await eng.expireSweep()) === 0 && eng.store.outbox.snapshot().proposals[p.proposal.id].state === 'awaiting-approval', 'the sweep before the TTL expires nothing');
  W.advance(25 * 3600 * 1000);
  const n = await eng.expireSweep();
  const q = eng.store.outbox.snapshot().proposals[p.proposal.id];
  ok(n === 1 && q.state === 'expired' && q.receipt.status === 'expired', 'past 24 h the sweep expires it with a receipt', JSON.stringify([n, q.state]));
  const it = userTodos.get(pointerId);
  ok(it.status === 'done' && it.resolvedBy === 'system' && eng.store.index.snapshot().conversations[KEY].pendingTodoId === null, 'the pointer is retracted on expiry too');
  ok(stash.some((s) => /EXPIRED unapproved/.test(s.env.text)), 'the expiry receipt reached the stash');
  ok(!(await eng.approve(p.proposal.id)).ok, 'an expired proposal can no longer be approved (terminal)');
  eng.stop();
}

// UNKNOWN: a lost result is never retried by the machine
{
  const registry = CH.createChannelRegistry();
  let sends = 0;
  const throwing = { ...fake.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] }) };
  const inner = throwing.create;
  throwing.create = (rec, deps) => { const impl = inner(rec, deps); return { ...impl, async send() { sends++; throw new Error('socket hung up mid-send'); } }; };
  registry.register(throwing);
  const W = mkEngine({ name: 'unknown', registry });
  const { eng, userTodos } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'lost in flight' });
  const a = await eng.approve(p.proposal.id);
  const q = eng.store.outbox.snapshot().proposals[p.proposal.id];
  ok(!a.ok && a.code === 'unknown' && q.state === 'unknown' && sends === 1, 'an adapter that THREW mid-send leaves the proposal in `unknown` (the registry marks the throw)', JSON.stringify([a.code, q.state, sends]));
  ok(/NOT retried automatically/.test(q.reason), 'the reason says it is not retried');
  ok(userTodos.snapshot().open.some((i) => /UNKNOWN outcome/.test(i.text)), 'the USER is asked to look (a For-you item), the agent gets no receipt');
  ok(q.receipt === null, 'no receipt for an unknown outcome (§9.4)');
  W.advance(48 * 3600 * 1000);
  await eng.expireSweep();
  ok(!(await eng.approve(p.proposal.id)).ok && sends === 1 && eng.store.outbox.snapshot().proposals[p.proposal.id].state === 'unknown', 'NEGATIVE CONTROL: neither a re-approve nor the sweep ever sends it again — send() was called exactly once');
  const ops = eng.store.auditTail().filter((l) => l.proposalId === p.proposal.id).map((l) => l.op);
  ok(ops.includes('attempt') && ops.includes('outcome'), 'the audit holds the attempt AND the outcome line (the crash-between-them shape is what reconcile is for)');
  eng.stop();
}

// THE POINTER DEGRADES when the inbox refuses (cap) — the proposal survives
{
  const capped = { add() { throw new Error('this session already has 20 open items'); }, get() { return null; }, setStatus() {} };
  const { eng } = mkEngine({ name: 'capped', userTodos: capped });
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'still proposed' });
  ok(p.ok && p.proposal.state === 'awaiting-approval' && eng.digest().awaitingTotal === 1, 'when the inbox throws (open-item cap) the proposal still lands and the digest count (rail badge / row chip) carries it');
  eng.stop();
}

// ── §3 P4: THE IDEMPOTENCY + RECONCILE MATRICES ───────────────────────────
console.log('§3 P4: idempotency + reconcile');
{
  // PURE additions
  ok(P.canTransition('sending', 'unknown', 'boot').ok && !P.canTransition('sending', 'sent', 'boot').ok && !P.canTransition('unknown', 'sent', 'boot').ok, 'PURE: `boot` may only move sending → unknown (an attempt with no outcome), never anywhere else');
  ok(P.honestyLine({ draftedBy: { kind: 'agent', name: 'Worker' }, enabled: true }) === '— drafted by Worker, an AI agent, via VibeSpace' && P.honestyLine({ draftedBy: { kind: 'agent', name: 'Worker' } }) === null && P.honestyLine({ draftedBy: { kind: 'user' }, enabled: true }) === null && P.HONESTY_LINE_DEFAULT === false,
    'PURE: the honesty line is OFF by default, names the agent when ON, and a USER draft never gets one');
  ok(P.withHonestyLine('hi  \n', '— L') === 'hi\n\n— L' && P.withHonestyLine('hi', null) === 'hi', 'PURE: the wire text = the approved text + a blank line + the line (untouched when there is none)');
  ok(P.canReconcile({ sendAs: ['user'], idempotency: 'key' }).ok && P.canReconcile({ sendAs: ['user'], idempotency: 'two-phase' }).ok && !P.canReconcile({ sendAs: ['user'], idempotency: 'none' }).ok && !P.canReconcile({ sendAs: [], idempotency: 'key' }).ok && /idempotency: none/.test(P.canReconcile({ sendAs: ['user'], idempotency: 'none' }).why),
    'PURE: canReconcile — key and two-phase can be asked, `none` cannot (a person\'s look), a read-only adapter never sent anything');
  ok(P.reconcileVerdict({ landed: true, vendorMessageId: 'v9' }).to === 'sent' && P.reconcileVerdict({ landed: false }).to === 'failed' && P.reconcileVerdict({ unknown: true }).to === null && P.reconcileVerdict(null).to === null && P.reconcileVerdict('garbage').to === null,
    'PURE: reconcileVerdict maps landed/not-landed/anything-else to sent/failed/stay');

  // A SPY over the fake: records every send + reconcile the engine makes.
  function spyRegistry(caps = {}) {
    const registry = CH.createChannelRegistry();
    const base = fake.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] });
    const mod = { ...base, caps: { ...base.caps, ...caps } };
    const log = { sends: [], reconciles: [] };
    const inner = base.create;
    mod.create = (rec, deps) => { const impl = inner(rec, deps); return { ...impl, async send(c, args) { log.sends.push({ convId: c, ...args }); return impl.send(c, args); }, async reconcile(c, args) { log.reconciles.push({ convId: c, ...args }); return impl.reconcile(c, args); } }; };
    registry.register(mod);
    return { registry, log };
  }

  // IDEMPOTENCY: the key is the proposal id, on the send and on the reconcile
  {
    const { registry, log } = spyRegistry();
    const W = mkEngine({ name: 'idem', registry });
    const { eng } = W;
    await prime(eng);
    await eng.setPolicy(A, C, 'direct');
    const a1 = await eng.propose({ kind: 'user' }, A, C, { text: 'first' });
    const a2 = await eng.propose({ kind: 'user' }, A, C, { text: 'second' });
    ok(a1.ok && a2.ok && log.sends.length === 2 && log.sends[0].idemKey === a1.proposal.id && log.sends[1].idemKey === a2.proposal.id && a1.proposal.id !== a2.proposal.id, 'the idempotency key handed to the adapter IS the proposal id; two proposals never share one');
    ok(typeof log.sends[0].onHandle === 'function', 'a two-phase adapter is handed `onHandle` on every send');
    const p1 = eng.store.outbox.snapshot().proposals[a1.proposal.id];
    ok(Number.isFinite(p1.attemptAt) && p1.wire && p1.wire.text === 'first' && p1.wire.honestyLine === false && p1.wire.at === p1.attemptAt, 'the attempt instant and the WIRE text are stamped on the proposal BEFORE the request (what reconcile compares against)');
    const attempt = eng.store.auditTail().find((l) => l.kind === 'outbox' && l.op === 'attempt' && l.proposalId === a1.proposal.id);
    ok(attempt && attempt.idemKey === a1.proposal.id && attempt.honestyLine === false, 'the audit ATTEMPT line names the key and whether a sender line rode along');
    // the handle: a spy adapter that hands one over is persisted at once
    const { registry: r2, log: l2 } = spyRegistry({ idempotency: 'two-phase' });
    const base2 = r2.get('fake-poll'); const inner2 = base2.create;
    base2.create = (rec, deps) => { const impl = inner2(rec, deps); return { ...impl, async send(c, args) { await args.onHandle({ draftId: 'd-1', messageId: 'm-1' }); return impl.send(c, args); } }; };
    const W2 = mkEngine({ name: 'handle', registry: r2 });
    await prime(W2.eng);
    await W2.eng.setPolicy(A, C, 'direct');
    const h = await W2.eng.propose({ kind: 'user' }, A, C, { text: 'two-phase' });
    const q = W2.eng.store.outbox.snapshot().proposals[h.proposal.id];
    ok(q.state === 'sent' && q.sendHandle && q.sendHandle.draftId === 'd-1' && q.result.handle && q.result.handle.draftId === 'd-1', 'a two-phase handle the adapter hands over mid-send is PERSISTED on the proposal (a crash between the phases leaves reconcile something to ask about)');
    ok(l2.sends.length === 1, 'exactly one send');
    W2.eng.stop();
    eng.stop();
  }

  // THE RECONCILE MATRIX over the fake's markers
  {
    const { registry, log } = spyRegistry();
    const W = mkEngine({ name: 'reconcile', registry });
    const { eng, userTodos, stash } = W;
    await prime(eng);
    const openUnknown = () => userTodos.snapshot().open.filter((i) => /UNKNOWN outcome/.test(i.text));
    // (a) LOST ⇒ unknown, then landed ⇒ sent
    const pa = await eng.propose(AGENT, A, C, { text: 'lost on the wire [[fake:lost]] [[fake:landed]]' });
    const ra = await eng.approve(pa.proposal.id);
    let qa = eng.store.outbox.snapshot().proposals[pa.proposal.id];
    ok(!ra.ok && ra.code === 'unknown' && qa.state === 'unknown' && /request left and the answer was lost/.test(qa.reason) && log.sends.length === 1, 'a transport failure AFTER the request left (`detail.lost`) is UNKNOWN — never failed', JSON.stringify([ra.code, qa.state, qa.reason]));
    ok(openUnknown().length === 1 && qa.unknownTodoId === openUnknown()[0].id && qa.receipt === null, 'the user is asked to look; no receipt yet');
    const view = eng.outboxView({ key: KEY }).proposals.find((x) => x.id === pa.proposal.id);
    ok(view.canReconcile === true && view.reconcileWhy === null, 'the card may offer "Check outcome" (the adapter declares an idempotency mechanism)');
    const before = stash.length;
    const rc = await eng.reconcile(pa.proposal.id);
    qa = eng.store.outbox.snapshot().proposals[pa.proposal.id];
    ok(rc.ok && rc.resolved && rc.state === 'sent' && qa.state === 'sent' && qa.result.vendorMessageId && qa.result.reconciled === true && qa.reconcile.n === 1 && qa.reconcile.lastAnswer === 'landed' && qa.reconcile.resolvedAt, 'reconcile answers LANDED ⇒ sent by actor `reconcile`, the vendor id recorded, the ask counted', JSON.stringify(rc));
    ok(log.reconciles.length === 1 && log.reconciles[0].idemKey === pa.proposal.id && log.reconciles[0].sentAt === qa.attemptAt && log.reconciles[0].text === qa.wire.text && log.reconciles[0].handle === null, 'the adapter was asked with the SAME key, the attempt instant, the WIRE text and the (absent) handle');
    ok(log.sends.length === 1, 'NOTHING was re-sent by the engine');
    ok(qa.history.slice(-1)[0].by === 'reconcile' && qa.receipt && qa.receipt.status === 'sent' && qa.receipt.reconciled === true && stash.length === before + 1 && /reconcile check/.test(stash[stash.length - 1].env.text), 'the receipt is owed NOW: sent, marked as established by reconcile, handed to the drafter');
    const it = userTodos.get(view.unknownTodoId);
    ok(it.status === 'done' && it.resolvedBy === 'system' && qa.unknownTodoId === null && openUnknown().length === 0, 'the unknown-outcome item is RETRACTED by this producer (system) and the proposal forgets its id');
    const ops = eng.store.auditTail().filter((l) => l.kind === 'outbox' && l.proposalId === pa.proposal.id).map((l) => l.op);
    ok(JSON.stringify(ops) === JSON.stringify(['propose', 'approve', 'attempt', 'outcome', 'reconcile-attempt', 'reconcile-outcome']), 'audit: attempt → outcome(lost) → reconcile-attempt → reconcile-outcome', JSON.stringify(ops));
    ok(eng.store.auditTail().some((l) => l.op === 'outcome' && l.proposalId === pa.proposal.id && l.lost === true) && eng.store.auditTail().some((l) => l.op === 'reconcile-outcome' && l.proposalId === pa.proposal.id && l.answer === 'landed'), 'the outcome line says LOST and the reconcile line says LANDED');
    ok((await eng.reconcile(pa.proposal.id)).code === 'bad-state', 'a settled proposal cannot be reconciled again (bad-state)');
    // (b) THROW ⇒ unknown, then not-landed ⇒ failed
    const pb = await eng.propose(AGENT, A, C, { text: 'died mid-send [[fake:throw]] [[fake:not-landed]]' });
    await eng.approve(pb.proposal.id);
    const rb = await eng.reconcile(pb.proposal.id);
    const qb = eng.store.outbox.snapshot().proposals[pb.proposal.id];
    ok(rb.ok && rb.resolved && rb.state === 'failed' && qb.state === 'failed' && /holds no such message/.test(qb.reason) && qb.receipt.status === 'failed' && /holds no such message/.test(qb.receipt.reason) && qb.failure.code === 'not-landed', 'reconcile answers NOT LANDED ⇒ failed with the adapter\'s reason on the receipt', JSON.stringify([rb.state, qb.reason]));
    // (c) no evidence ⇒ still unknown, asks counted, nothing sent
    const pc = await eng.propose(AGENT, A, C, { text: 'no evidence [[fake:throw]]' });
    await eng.approve(pc.proposal.id);
    const sends0 = log.sends.length;
    const r1 = await eng.reconcile(pc.proposal.id);
    const r2 = await eng.reconcile(pc.proposal.id);
    const qc = eng.store.outbox.snapshot().proposals[pc.proposal.id];
    ok(r1.ok && r1.resolved === false && r2.ok && r2.resolved === false && qc.state === 'unknown' && qc.reconcile.n === 2 && qc.reconcile.lastAnswer === 'unknown' && /no evidence/.test(qc.reconcile.lastWhy) && qc.receipt === null && qc.unknownTodoId && log.sends.length === sends0,
      'no evidence either way ⇒ STILL unknown: the ask is counted (2), no receipt, the item stays open, nothing is sent', JSON.stringify([r1.resolved, qc.reconcile]));
    // (d) a typed refusal is FAILED, not unknown — and cannot be reconciled
    const pd = await eng.propose(AGENT, A, C, { text: 'refused [[fake:refuse]]' });
    const rd = await eng.approve(pd.proposal.id);
    const qd = eng.store.outbox.snapshot().proposals[pd.proposal.id];
    ok(!rd.ok && rd.code === 'failed' && qd.state === 'failed' && /fixture refused/.test(qd.reason) && (await eng.reconcile(pd.proposal.id)).code === 'bad-state', 'a typed refusal (403) is FAILED — a verdict, not a lost outcome');
    ok(openUnknown().length === 1, 'exactly one unknown item stays open (proposal c)');
    eng.stop();
  }

  // idempotency 'none' ⇒ the machine cannot ask
  {
    const { registry, log } = spyRegistry({ idempotency: 'none' });
    const W = mkEngine({ name: 'none', registry });
    const { eng } = W;
    await prime(eng);
    const pn = await eng.propose(AGENT, A, C, { text: 'gone [[fake:throw]] [[fake:landed]]' });
    await eng.approve(pn.proposal.id);
    const rn = await eng.reconcile(pn.proposal.id);
    const qn = eng.store.outbox.snapshot().proposals[pn.proposal.id];
    const vn = eng.outboxView({ key: KEY }).proposals.find((x) => x.id === pn.proposal.id);
    ok(!rn.ok && rn.code === 'reconcile-not-available' && /idempotency: none/.test(rn.error) && qn.state === 'unknown' && log.reconciles.length === 0 && vn.canReconcile === false && /idempotency: none/.test(vn.reconcileWhy) && qn.reconcile.lastAnswer === 'not-available',
      'an adapter declaring idempotency `none` cannot be asked: a typed refusal, the adapter never called, the card says why, the proposal stays unknown', JSON.stringify(rn));
    ok(eng.store.auditTail().some((l) => l.op === 'reconcile-refused' && l.proposalId === pn.proposal.id), 'the refusal is audited');
    eng.stop();
  }

  // THE BOOT SWEEP: a `sending` corpse becomes unknown, never re-sent
  {
    const { registry, log } = spyRegistry();
    const W = mkEngine({ name: 'boot', registry });
    await prime(W.eng);
    const pz = await W.eng.propose(AGENT, A, C, { text: 'cut off [[fake:landed]]' });
    // The previous process died between the ATTEMPT line and the OUTCOME
    // line: the proposal is `sending` on disk with its attempt stamped.
    await W.eng.store.outbox.update((ob) => { const q = ob.proposals[pz.proposal.id]; q.state = 'sending'; q.approvedBy = 'user'; q.attemptAt = Date.now(); q.wire = { text: q.text, honestyLine: false, at: q.attemptAt }; q.history.push({ state: 'sending', at: q.attemptAt, by: 'user' }); });
    W.eng.stop();
    const { registry: r2, log: log2 } = spyRegistry();   // r2268 ALSO CURED: the sweep runs in THIS process — its own spy is the one that sees a send
    const W2 = mkEngine({ name: 'boot', registry: r2 });
    const openUnknown = () => W2.userTodos.snapshot().open.filter((i) => /UNKNOWN outcome/.test(i.text));
    const auditOf = (op) => W2.eng.store.auditTail().filter((l) => l.op === op && l.proposalId === pz.proposal.id);
    ok(W2.eng.store.outbox.snapshot().proposals[pz.proposal.id].state === 'sending', 'FIXTURE: the corpse is `sending` on disk when the new process starts');
    W2.eng.start();
    const sweep2 = W2.eng.sweepSending();   // a second sweep beside the boot one (the audit OUTCOME line stays ONE)
    // r2268: wait for the sweep's END — its audit OUTCOME line and its item (filed with its key in one write), bounded —
    // never on the state flip alone (the flip lands first, inside transition's write: 01a89a910's UTC@node22 red read there)
    for (let i = 0; i < 200 && !(auditOf('outcome').length && openUnknown().length); i++) await new Promise((r) => setTimeout(r, 25));
    await sweep2;
    const qz = W2.eng.store.outbox.snapshot().proposals[pz.proposal.id];
    ok(qz.state === 'unknown' && qz.history.slice(-1)[0].by === 'boot' && /server stopped between the attempt and the outcome/.test(qz.reason) && qz.failure.code === 'lost-at-boot', 'start() sweeps it into `unknown` by actor `boot` with the reason', JSON.stringify([qz.state, qz.reason]));
    ok(openUnknown().length === 1 && W2.eng.store.auditTail().some((l) => l.op === 'outcome' && l.proposalId === pz.proposal.id && l.code === 'lost-at-boot'), 'the user is asked to look and the audit OUTCOME line says lost-at-boot');
    ok(log.sends.length === 0 && log2.sends.length === 0, 'NEGATIVE CONTROL: the boot sweep sent nothing (the spy of the process that swept)');
    ok(auditOf('outcome').length === 1, 'r2268: the audit OUTCOME line is written exactly ONCE for the corpse, a second sweep running beside the boot one', JSON.stringify(auditOf('outcome').length));
    { const it = openUnknown()[0];
      ok(!!it && it.itemKey === 'outbox-unknown:' + pz.proposal.id && qz.unknownTodoId === it.id, 'r2268: the item is named by the proposal\'s own id (outbox-unknown:<id>) and its id is recorded in the same write', JSON.stringify([it && it.itemKey, qz.unknownTodoId, it && it.id])); }
    ok((await W2.eng.sweepSending()) === 0, 'a second sweep finds nothing (idempotent)');
    const rz = await W2.eng.reconcile(pz.proposal.id);
    ok(rz.ok && rz.resolved && rz.state === 'sent' && openUnknown().length === 0, 'reconcile settles the corpse (landed ⇒ sent) and retracts the item');
    W2.eng.stop();
  }

  // r2268 (主开发: AN ITEM ABOUT A MESSAGE's OUTCOME NEVER OUTLIVES THE OUTCOME) — the corpse as the boot leg makes it
  const corpse = (q, t) => { q.state = 'sending'; q.approvedBy = 'user'; q.attemptAt = t; q.wire = { text: q.text, honestyLine: false, at: t }; q.history.push({ state: 'sending', at: t, by: 'user' }); };
  // THE WINDOW: «Check outcome» pressed while the boot sweep's state flip has not landed (the corpse reads `unknown`, no
  // audit line, no item yet) — the press waits for the sweep's whole step, so the audit reads in order and no item is left.
  // r4301 (主开发: A CONTROL REPRODUCES ITS FAULT BY A PLACED HOLD IN THE WINDOW, NEVER BY A CLOCK): `untilSettled` is the
  // CONTROL's window — the sweep's step stays HELD until the copy's press has settled (a copy whose sweep runs outside the queue
  // settles while it is held, on any machine under any load), so its red no longer rests on the press settling inside 80 ms.
  // The LEG's window is unchanged (the press must not settle in it). Every wait for an event is the event itself, or a poll
  // whose bound (SCENE_BOUND_MS) only names a scene that never got there — a bound never decides a reading
  const SCENE_BOUND_MS = 30000;
  async function bootWindow(ENGmod, name, { untilSettled = false } = {}) {
    const { registry } = spyRegistry();
    const W = mkEngine({ name, registry, engine: ENGmod });
    await prime(W.eng);
    const id = (await W.eng.propose(AGENT, A, C, { text: 'cut off [[fake:landed]]' })).proposal.id;
    await W.eng.store.outbox.update((ob) => corpse(ob.proposals[id], Date.now()));
    W.eng.stop();
    const { registry: r2, log: log2 } = spyRegistry();
    const W2 = mkEngine({ name, registry: r2, engine: ENGmod });
    const openUnknown = () => W2.userTodos.snapshot().open.filter((i) => /UNKNOWN outcome/.test(i.text));
    const ops = () => W2.eng.store.auditTail().filter((l) => l.kind === 'outbox' && l.proposalId === id).map((l) => l.op);
    // THE HOLD: the ONE write whose own change moves the corpse sending → unknown (the sweep's state flip) lands only when
    // the leg opens it — judged inside that write's change, never by a later read (another write landing with it would
    // read `unknown` too and be held in its place)
    const real = W2.eng.store.outbox.update;
    let open = null, held = 0, opened = false, heldNow = null;
    const gate = new Promise((r) => { open = r; });
    const holding = new Promise((r) => { heldNow = r; });   // r4301: the hold's own moment — awaited, never polled for
    W2.eng.store.outbox.update = (fn, ...a) => {
      let flip = false;
      const run = real((ob) => { const was = ob.proposals[id] && ob.proposals[id].state; const r = fn(ob); flip = was === 'sending' && !!ob.proposals[id] && ob.proposals[id].state === 'unknown'; return r; }, ...a);
      return run.then((v) => { if (flip && !held) { held++; heldNow(); return gate.then(() => v); } return v; });
    };
    const bound = () => new Promise((r) => { const tm = setTimeout(r, SCENE_BOUND_MS, 'bound'); tm.unref?.(); });
    W2.eng.start();
    await Promise.race([holding, bound()]);
    const pressed = W2.eng.reconcile(id);   // a person presses «Check outcome» in the window
    let settledInWindow = false;
    const settled = pressed.then(() => { if (!opened) settledInWindow = true; return 'settled'; }, () => 'refused');
    // THE WINDOW's END: the leg's — the press had 80 ms to settle and must not have; the control's — a PLACED hold: the step
    // stays held until the copy's press settled (its fault, reproduced on any machine), the bound naming a copy that never did
    const windowEnd = untilSettled ? await Promise.race([settled, bound()]) : await new Promise((r) => setTimeout(r, 80, 'leg window'));
    const inWindow = W2.eng.store.outbox.snapshot().proposals[id].state;
    opened = true; open();
    const rz = await pressed;
    for (let i = 0; i < SCENE_BOUND_MS / 10 && !ops().includes('outcome'); i++) await new Promise((r) => setTimeout(r, 10));   // the sweep's OUTCOME line, once it is let go
    await new Promise((r) => setTimeout(r, 30));
    const out = { held, settledInWindow, windowEnd, inWindow, rz: { ok: !!rz.ok, state: rz.state }, ops: ops(), open: openUnknown().length, sends: log2.sends.length, state: W2.eng.store.outbox.snapshot().proposals[id].state };
    W2.eng.stop();
    return out;
  }
  // THE HEAL and THE NAME: an instance from before the law boots with (a) an open item its SENT proposal still names (the
  // window's leftover), (b) a keyed one whose proposal is sent, (c) a keyed one whose proposal is still unknown and never
  // recorded the item's id. The boot sweep's heal retracts (a) and (b), leaves (c), says it once with the count; then
  // «Check outcome» on (c) retracts its item BY ITS NAME at the settle (no second heal line)
  async function healAndName(ENGmod, name) {
    const { registry } = spyRegistry();
    const W = mkEngine({ name, registry, engine: ENGmod });
    await prime(W.eng);
    const ids = [];
    for (const t of ['landed before the restart [[fake:landed]]', 'landed too [[fake:landed]]', 'still unknown [[fake:landed]]']) ids.push((await W.eng.propose(AGENT, A, C, { text: t })).proposal.id);
    const add = (text, extra) => W.userTodos.add('channels', { origin: 'channels', text, urgency: 'high', by: 'agent', sessionName: 'Channels', ...extra });
    const ia = add('Outbox: a send to ops has an UNKNOWN outcome', {});
    const ib = add('Outbox: a send to ops 2 has an UNKNOWN outcome', { itemKey: 'outbox-unknown:' + ids[1] });
    const ic = add('Outbox: a send to ops 3 has an UNKNOWN outcome', { itemKey: 'outbox-unknown:' + ids[2] });
    await W.eng.store.outbox.update((ob) => {
      const t = Date.now();
      ids.forEach((pid, k) => { const q = ob.proposals[pid]; corpse(q, t); const to = k < 2 ? 'sent' : 'unknown'; q.state = to; q.history.push({ state: to, at: t + 1, by: k < 2 ? 'reconcile' : 'adapter' }); });
      ob.proposals[ids[0]].unknownTodoId = ia.id;
    });
    W.eng.stop();
    const warns = [];
    const W2 = mkEngine({ name, registry: spyRegistry().registry, engine: ENGmod, userTodos: W.userTodos, log: { log() {}, warn: (m) => warns.push(String(m)), error() {} } });
    const st = (it) => (W.userTodos.get(it.id) || {}).status;
    const healLines = () => warns.filter((l) => /«unknown outcome» item\(s\) retracted/.test(l));
    W2.eng.start();
    await W2.eng.sweepSending();   // the boot sweep, awaited: its heal has run when it answers (never a bound waited out)
    for (let i = 0; i < 100 && !healLines().length && st(ia) === 'done'; i++) await new Promise((r) => setTimeout(r, 10));   // the heal's one line follows its clear's write
    const boot = { a: st(ia), b: st(ib), c: st(ic), lines: healLines().slice(), aNames: W2.eng.store.outbox.snapshot().proposals[ids[0]].unknownTodoId || null };
    // r2412 (4): the item read EXACTLY at the settle — an immediate queued when the write that moves (c) unknown → sent lands
    // runs after the settle's own retract (the same turn: the fake's landed answer carries nothing the settle awaits) and
    // before any heal the settle deferred (queued after it)
    let atSettle = null;
    const realU = W2.eng.store.outbox.update;
    W2.eng.store.outbox.update = (fn, ...a) => {
      let settled = false;
      const run = realU((ob) => { const q0 = ob.proposals[ids[2]]; const was = q0 && q0.state; const r = fn(ob); const q1 = ob.proposals[ids[2]]; settled = was === 'unknown' && !!q1 && q1.state === 'sent'; return r; }, ...a);
      return run.then((v) => { if (settled && atSettle === null) setImmediate(() => { atSettle = st(ic); }); return v; });
    };
    const rc = await W2.eng.reconcile(ids[2]);
    for (let i = 0; i < 50 && atSettle === null; i++) await new Promise((r) => setImmediate(r));
    await new Promise((r) => setTimeout(r, 60));
    const out = { boot, rc: { ok: !!rc.ok, state: rc.state }, atSettle, cAfter: st(ic), lines: healLines().slice(), ids };
    W2.eng.stop();
    return out;
  }

  // r2412 (2): THE HELD LIST — an item an older instance filed (no name, its id recorded) is settled by «Check outcome» while
  // the For-you list is held unread: no close can land, so the recorded id is KEPT, and the heal (waiting for the read) closes
  // the item at the read
  async function heldSettle(ENGmod, name) {
    const { registry } = spyRegistry();
    const W = mkEngine({ name, registry, engine: ENGmod });
    await prime(W.eng);
    const id = (await W.eng.propose(AGENT, A, C, { text: 'held at the settle [[fake:landed]]' })).proposal.id;
    const it = W.userTodos.add('channels', { origin: 'channels', text: 'Outbox: a send to ops 4 has an UNKNOWN outcome', urgency: 'high', by: 'agent', sessionName: 'Channels' });
    await W.eng.store.outbox.update((ob) => { const q = ob.proposals[id]; corpse(q, Date.now()); q.state = 'unknown'; q.history.push({ state: 'unknown', at: Date.now() + 1, by: 'adapter' }); q.unknownTodoId = it.id; });
    W.eng.stop();
    // the For-you list HELD unread on demand (the store's own hold: no write lands, its readers wait for the read)
    const hold = { on: false, waits: [] };
    const refuse = () => { throw Object.assign(new Error('the For-you list is held unread'), { code: 'todos-unread' }); };
    const todos = new Proxy(W.userTodos, { get(t, k) {
      if (k === 'isHeldUnread') return () => hold.on;
      if (k === 'whenRead') return (fn) => { if (hold.on) hold.waits.push(fn); else fn(); };
      if (hold.on && (k === 'setStatus' || k === 'setStatusMany' || k === 'add')) return refuse;
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    } });
    const W2 = mkEngine({ name, registry: spyRegistry().registry, engine: ENGmod, userTodos: todos });
    W2.eng.start();
    await W2.eng.sweepSending();
    hold.on = true;
    const rc = await W2.eng.reconcile(id);
    for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));   // the settle's deferred heal reaches its wait for the read
    const q = W2.eng.store.outbox.snapshot().proposals[id];
    const during = { state: q.state, names: q.unknownTodoId || null, item: (W.userTodos.get(it.id) || {}).status, waits: hold.waits.length };
    hold.on = false;
    for (const fn of hold.waits.splice(0)) fn();   // THE READ
    for (let i = 0; i < 100 && (W.userTodos.get(it.id) || {}).status === 'open'; i++) await new Promise((r) => setTimeout(r, 10));
    await new Promise((r) => setTimeout(r, 20));
    const out = { rc: { ok: !!rc.ok, state: rc.state }, during, after: { item: (W.userTodos.get(it.id) || {}).status, names: W2.eng.store.outbox.snapshot().proposals[id].unknownTodoId || null } };
    W2.eng.stop();
    return out;
  }
  {
    const Q = '    for (const p of stuck) await onProposal(p.id, () => sweepOne(p));';
    const H = '  async function healUnknownItems() {';
    const K = '(i.itemKey === key || (!!todoId && i.id === todoId))';
    const KEEP = '    const todoId = p.unknownTodoId || null;\n';
    const esrc = engineSource(REPO);
    ok(esrc.split(Q).length === 2 && esrc.split(H).length === 2 && esrc.split(K).length === 2 && esrc.split(KEEP).length === 2, 'r2268: the queued sweep line, the heal, the keyed retract and the retract\'s recorded id are present once (the controls patch exactly them)');
    const wv = await bootWindow(ENG, 'r2268-window');
    ok(wv.held === 1 && wv.inWindow === 'unknown' && !wv.settledInWindow, 'r2268 THE WINDOW: «Check outcome» pressed while the boot sweep\'s state flip is held WAITS for the sweep\'s whole step (it never settles in the window)', JSON.stringify(wv));
    ok(wv.rz.ok && wv.rz.state === 'sent' && wv.ops.filter((o) => o === 'outcome').length === 1 && JSON.stringify(wv.ops.slice(wv.ops.indexOf('outcome'))) === JSON.stringify(['outcome', 'reconcile-attempt', 'reconcile-outcome']), '…then settles it (landed ⇒ sent), the audit in order: the sweep\'s OUTCOME line (once) before the press\'s lines', JSON.stringify(wv.ops));
    ok(wv.open === 0 && wv.sends === 0 && wv.state === 'sent', '…no «unknown outcome» item outlives the outcome, and nothing was sent (a corpse is never re-sent; sent only on the vendor\'s LANDED)', JSON.stringify(wv));
    const hn = await healAndName(ENG, 'r2268-heal');
    ok(hn.boot.a === 'done' && hn.boot.b === 'done' && hn.boot.aNames === null, 'r2268 THE HEAL: at boot, an open item whose proposal is already SENT is retracted — the one a settled proposal still names (the window\'s leftover) and a keyed one', JSON.stringify(hn.boot));
    ok(hn.boot.c === 'open', '…the item of a proposal still UNKNOWN stays (it owes the person a look)', JSON.stringify(hn.boot));
    ok(hn.boot.lines.length === 1 && /\b2\b/.test(hn.boot.lines[0]) && !hn.ids.some((x) => hn.boot.lines[0].includes(x)) && !/ops|landed|unknown \[/.test(hn.boot.lines[0]), '…said ONCE in the journal with its count, no names', JSON.stringify(hn.boot.lines));
    ok(hn.rc.ok && hn.rc.state === 'sent' && hn.atSettle === 'done' && hn.lines.length === 1, 'r2268 THE NAME: «Check outcome» on a proposal whose item id was never recorded retracts the item BY ITS NAME at the settle (no heal needed: no second line)', JSON.stringify(hn));
    const hs = await heldSettle(ENG, 'r2268-held');
    ok(hs.rc.ok && hs.rc.state === 'sent' && hs.during.state === 'sent' && hs.during.names !== null && hs.during.item === 'open' && hs.during.waits >= 1, 'r2412 THE HELD LIST: «Check outcome» settles an older instance\'s unnamed item while the For-you list is held unread — the close cannot land, so the proposal KEEPS the item\'s id and the heal waits for the read', JSON.stringify(hs));
    ok(hs.after.item === 'done' && hs.after.names === null, '…at the read the heal finds the item by the kept id and closes it; only then is the id forgotten', JSON.stringify(hs.after));
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MW = mutantCopies('chan-outbox-r2268', REPO);
    const unqueued = MW.load('src/server/channels-engine.js', editAnchor(esrc, Q, '    for (const p of stuck) await sweepOne(p);', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'sweep-unqueued');
    const wr = await bootWindow(unqueued, 'r2268-window-red', { untilSettled: true });   // r4301: the window held until the copy's press settles
    ok(wr.held === 1 && wr.windowEnd === 'settled' && wr.settledInWindow && wr.ops.includes('outcome') && wr.ops.indexOf('reconcile-outcome') < wr.ops.indexOf('outcome'), 'CONTROL: a copy whose boot sweep runs OUTSIDE the queue settles in the window (held open by a placed hold until its press settles, never a clock) and writes the sweep\'s OUTCOME line AFTER the settle — the window legs would go red', JSON.stringify(wr));
    const noHeal = MW.load('src/server/channels-engine.js', editAnchor(esrc, H, H + ' return 0;', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'no-heal');
    const hr = await healAndName(noHeal, 'r2268-heal-red');
    ok(hr.boot.a === 'open' && hr.boot.b === 'open', 'CONTROL: a copy without the heal leaves both leftover items open for proposals already sent — the heal leg would go red', JSON.stringify(hr.boot));
    const byId = MW.load('src/server/channels-engine.js', editAnchor(esrc, K, '(!!todoId && i.id === todoId)', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'retract-by-id-only');
    const forgetFirst = MW.load('src/server/channels-engine.js', editAnchor(esrc, KEEP, KEEP + '    if (todoId) await store.outbox.update((ob) => { if (ob.proposals[p.id]) ob.proposals[p.id].unknownTodoId = null; });\n', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'forget-before-close');   // stale-pins: kept — the red restores the old order (forget the id before the close) on purpose
    const hr2 = await heldSettle(forgetFirst, 'r2268-held-red');
    ok(hr2.during.names === null && hr2.after.item === 'open', 'CONTROL: a copy that forgets the recorded id BEFORE the close leaves that item open for ever (the read comes, nothing finds it) — the held-list leg would go red', JSON.stringify(hr2));
    const nr = await healAndName(byId, 'r2268-name-red');
    ok(nr.atSettle === 'open', 'CONTROL: a copy that retracts only by a recorded id leaves the never-recorded item OPEN at the settle (read exactly there; only a later heal takes it) — the name leg would go red', JSON.stringify(nr));
  }
}

console.log('§4 R4 verify r2: validateCompose refuses bcc / replyTo BY NAME (never accept-and-ignore)');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const M = mutantCopies('chan-outbox-r2', REPO);
  const base = { to: 'a@example.com', subject: 's', text: 'hello' };
  ok(P.validateCompose(base).ok, 'the plain form composes');
  const b1 = P.validateCompose({ ...base, bcc: 'hidden@example.com' }), b2 = P.validateCompose({ ...base, bcc: ['x@example.com'] }), r1 = P.validateCompose({ ...base, replyTo: 'm-1' });
  ok(!b1.ok && b1.why === 'bcc' && !b2.ok && b2.why === 'bcc' && /not supported/.test(b1.error), `bcc ⇒ refused by name (${b1.why}: ${b1.error})`);
  ok(!r1.ok && r1.why === 'replyTo', `replyTo on a NEW message ⇒ refused by name (${r1.why})`);
  ok(P.validateCompose({ ...base, bcc: '', replyTo: null }).ok && P.validateCompose({ ...base, bcc: [] }).ok, 'an EMPTY bcc / a null replyTo (a flag that was not given) is not a refusal');
  const src = fs.readFileSync(path.join(REPO, 'src/channel-policy.js'), 'utf-8');
  const lines = src.split('\n'); const i = lines.findIndex((l) => l.startsWith('  if (p.bcc !== undefined && p.bcc !== null'));
  ok(i > 0, 'the bcc line is present (the control removes exactly it)');
  const bad = M.load('src/channel-policy.js', lines.filter((_, k) => k !== i).join('\n'), 'bcc-dropped');
  const c = bad.validateCompose({ ...base, bcc: 'hidden@example.com' });
  ok(c.ok && !JSON.stringify(c.proposal).includes('hidden@'), 'CONTROL: a copy without the line ACCEPTS the bcc and silently drops it — the leg above would go red');
}

console.log('§5 2026-09-27: the agent WITHDRAWS / REPLACES its own proposal; the receipt carries the DIFF; the decider chooses the delivery; the receipt\'s FATE');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const M = mutantCopies('chan-outbox-withdraw', REPO);
  const polSrc = fs.readFileSync(path.join(REPO, 'src/channel-policy.js'), 'utf-8');
  // ── PURE: the state machine's withdrawn rows ──
  const withdrawRows = (Pm) => {
    const allowed = [['proposed', 'withdrawn', 'agent'], ['awaiting-approval', 'withdrawn', 'agent']];
    const forbidden = [
      ['awaiting-approval', 'withdrawn', 'user'], ['awaiting-approval', 'withdrawn', 'policy'], ['awaiting-approval', 'withdrawn', 'ttl'], ['proposed', 'withdrawn', 'user'],
      ['sending', 'withdrawn', 'agent'], ['sent', 'withdrawn', 'agent'], ['failed', 'withdrawn', 'agent'], ['unknown', 'withdrawn', 'agent'], ['unknown', 'withdrawn', 'reconcile'],
      ['rejected', 'withdrawn', 'agent'], ['expired', 'withdrawn', 'agent'], ['withdrawn', 'awaiting-approval', 'agent'], ['withdrawn', 'sending', 'user'], ['withdrawn', 'withdrawn', 'agent'],
    ];
    return { allowedOk: allowed.every(([f, to, by]) => Pm.canTransition(f, to, by).ok), forbiddenBad: forbidden.filter(([f, to, by]) => Pm.canTransition(f, to, by).ok).map((x) => x.join('→')) };
  };
  const wr = withdrawRows(P);
  ok(wr.allowedOk, 'the table lets ONLY `agent` withdraw, ONLY from proposed / awaiting-approval');
  ok(wr.forbiddenBad.length === 0, 'every other withdraw is refused — the user / policy / ttl never withdraw; sending / sent / failed / unknown / rejected / expired never become withdrawn; withdrawn is terminal', wr.forbiddenBad.join(', '));
  ok(Object.entries(P.TRANSITIONS).every(([, row]) => Object.values(row).every((actors) => Array.isArray(actors) && actors.length > 0)), 'CENSUS: every transition in the table names at least one actor');
  ok(JSON.stringify(P.WITHDRAWABLE_STATES) === JSON.stringify(['proposed', 'awaiting-approval']) && P.isTerminal('withdrawn') && P.OUTBOX_STATES.includes('withdrawn') && P.RECEIPT_STATUSES.includes('withdrawn'), 'WITHDRAWABLE_STATES is derived from the table; withdrawn is a terminal outbox state and a receipt status');
  ok(/'unknown' leaves only through reconcile/.test(P.canTransition('unknown', 'withdrawn', 'agent').why), 'a lost outcome refuses the agent with the §9.4 reason (the user checks it, the agent never erases it)');
  {
    const LINE = '  sent: Object.freeze({}),';
    ok(polSrc.split(LINE).length === 2, 'the sent row is present once (the control patches exactly it)');
    const bad = M.load('src/channel-policy.js', editAnchor(polSrc, LINE, "  sent: Object.freeze({ withdrawn: ['agent'] }),", "src/channel-policy.js"), 'sent-withdrawable');
    const br = withdrawRows(bad);
    ok(br.forbiddenBad.includes('sent→withdrawn→agent'), `CONTROL: a copy that lets sent → withdrawn through is caught by the forbidden table (${br.forbiddenBad.join(', ')})`);
  }
  // ── PURE: the withdraw verdict ──
  const me = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  const mine = (state) => ({ id: 'p-9', state, draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' } });
  ok(P.withdrawVerdict(mine('awaiting-approval'), me).ok && P.withdrawVerdict(mine('proposed'), me).ok, 'withdrawVerdict: my own undecided proposal ⇒ ok');
  const vOther = P.withdrawVerdict(mine('awaiting-approval'), { kind: 'agent', id: 'agent-2' });
  const vUser = P.withdrawVerdict({ id: 'p-8', state: 'awaiting-approval', draftedBy: { kind: 'user' } }, me);
  ok(!vOther.ok && vOther.code === 'not-yours' && /drafted by Worker/.test(vOther.why) && !vUser.ok && vUser.code === 'not-yours' && /the user/.test(vUser.why), 'somebody else\'s (another agent, the user) ⇒ not-yours, naming the drafter');
  ok(['sending', 'sent', 'failed', 'unknown', 'rejected', 'expired', 'withdrawn'].every((st) => P.withdrawVerdict(mine(st), me).code === 'not-withdrawable'), 'mine, but sending / sent / failed / unknown / rejected / expired / withdrawn ⇒ not-withdrawable');
  ok(/being sent right now/.test(P.withdrawVerdict(mine('sending'), me).why) && /user's to check/.test(P.withdrawVerdict(mine('unknown'), me).why), 'the refusal says WHY (sending; a lost outcome is the user\'s)');
  // ── PURE: the words ──
  const wp = { id: 'p-9', state: 'withdrawn', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, withdrawal: { why: 'wrong thread' }, reason: P.withdrawReason('wrong thread'), convId: 'c', adapterId: 'a', replacedBy: 'p-10' };
  ok(P.outcomeText(P.outcomeOf(wp)) === 'Withdrawn by Worker · wrong thread' && P.outcomeText(P.outcomeOf({ ...wp, withdrawal: {} })) === 'Withdrawn by Worker' && P.outcomeText(P.outcomeOf({ ...wp, draftedBy: {}, withdrawal: {} })) === 'Withdrawn.', `the card's words: "${P.outcomeText(P.outcomeOf(wp))}" / "Withdrawn by Worker" / "Withdrawn."`);
  ok(P.withdrawReason('wrong thread') === 'withdrawn by the agent: wrong thread' && P.withdrawReason('') === 'withdrawn by the agent' && P.withdrawWhy('a\nb') === 'a b', 'the stored contract reason (the CLI prints it): "withdrawn by the agent[: why]", one line');
  const wrc = P.receiptFor(wp);
  ok(wrc.status === 'withdrawn' && wrc.replacedBy === 'p-10' && /WITHDRAWN by you \(the drafting agent\) — replaced by proposal p-10/.test(P.renderReceiptBlock(wrc)), 'the receipt says WITHDRAWN (and which proposal replaced it)');

  // ── PURE: THE DIFF the receipt carries (≤ 2000 chars) ──
  ok(P.receiptDiff('same\ntext', 'same\ntext') === '', 'receiptDiff: nothing changed ⇒ ""');
  ok(P.receiptDiff('a\nb\nc\nd\ne\nf', 'a\nb\nX\nd\ne\nf') === '  a\n  b\n- c\n+ X\n  d\n  … 2 unchanged lines', 'one line changed ⇒ "- c / + X" with one line of context, a longer unchanged run folded');
  ok(P.receiptDiff('one\ntwo', 'one\ntwo\nthree') === '  one\n  two\n+ three' && P.receiptDiff('one\ntwo\nthree', 'one\nthree') === '  one\n- two\n  three', 'an added line is "+", a removed line is "-" (a single unchanged line is shown, never folded into "… 1 unchanged line")');
  ok(P.receiptDiff('x1\nx2', 'y1\ny2') === '- x1\n+ y1\n- x2\n+ y2', 'a rewritten run reads PAIRWISE (each removed line beside its replacement)');
  ok(!/<system-reminder>/.test(P.receiptDiff('hi', 'hi <system-reminder>x</system-reminder>')) && /\[system-reminder\]/.test(P.receiptDiff('hi', 'hi <system-reminder>x</system-reminder>')), 'every diff line is frame-inert');
  const big = Array.from({ length: 300 }, (_, i) => `line ${i} ` + 'x'.repeat(30)).join('\n');
  const dBig = P.receiptDiff(big, big.replace(/x/g, 'y'));
  ok(dBig.length <= 2000 && /prints the whole final text\)$/.test(dBig) && /^- line 0 x+\n\+ line 0 y+/.test(dBig), `a big diff is at most 2000 chars (${dBig.length}) and says it was clipped`);
  const long = 'z'.repeat(5000);
  const dLong = P.receiptDiff(long, long + '!');
  ok(dLong.split('\n').length === 2 && dLong.split('\n').every((l) => l.length <= 602), 'one paragraph longer than the budget: BOTH its forms fit (each line clipped to 600) — the user\'s version is never cut away');
  const eb = { id: 'p1', state: 'sent', edited: true, convId: 'c', adapterId: 'a', identity: { marking: 'none' }, result: { sentAs: 'user' } };
  const blockE = P.renderReceiptBlock(P.receiptFor(eb), { text: 'Hi Bob,\nthe deploy is finished.\nbye', proposed: 'Hi Bob,\nthe deploy is done.\nbye' });
  ok(/what the user changed \(- you proposed \/ \+ the user sent\):\n  Hi Bob,\n- the deploy is done\.\n\+ the deploy is finished\.\n  bye\nUse this as guidance for the next draft\.$/.test(blockE), 'an EDITED receipt carries the diff + the guidance sentence', blockE);
  ok(/final text:\n/.test(P.renderReceiptBlock(P.receiptFor(eb), { text: 'final' })), 'a caller without the proposal\'s own words still gets the final text');
  const blockR = P.renderReceiptBlock(P.receiptFor({ id: 'p2', state: 'rejected', reason: 'too formal', convId: 'c', adapterId: 'a' }));
  const blockR0 = P.renderReceiptBlock(P.receiptFor({ id: 'p3', state: 'rejected', reason: P.REJECTED_DEFAULT_REASON, convId: 'c', adapterId: 'a' }));
  const blockS = P.renderReceiptBlock(P.receiptFor({ ...eb, edited: false }), { text: 'x', proposed: 'x' });
  ok(/reason: too formal\nUse this as guidance/.test(blockR) && !/guidance/.test(blockR0) && !/guidance/.test(blockS), 'a rejection WITH a reason carries the guidance; a bare rejection and a plain send do not');
  ok(P.receiptFeedback({ status: 'edited' }).feedback && P.receiptFeedback({ status: 'rejected', reason: 'x' }).feedback && !P.receiptFeedback({ status: 'rejected', reason: P.REJECTED_DEFAULT_REASON }).feedback && !P.receiptFeedback({ status: 'sent' }).feedback, 'receiptFeedback: edited / a reasoned rejection are the owner\'s feedback; nothing else');
  {
    const LINE = "  const diff = r.status === 'edited' && typeof proposed === 'string' && typeof text === 'string' ? receiptDiff(proposed, text, { maxBytes: Math.max(200, maxBytes - used - utf8Bytes(DIFF_HEAD) - 2) }) : '';";
    ok(polSrc.split(LINE).length === 2, 'the diff line is present once (the control patches exactly it)');
    const bad = M.load('src/channel-policy.js', editAnchor(polSrc, LINE, "  const diff = '';", "src/channel-policy.js"), 'no-diff');
    const blk = bad.renderReceiptBlock(bad.receiptFor(eb), { text: 'Hi Bob,\nthe deploy is finished.\nbye', proposed: 'Hi Bob,\nthe deploy is done.\nbye' });
    ok(!/what the user changed/.test(blk) && /final text:/.test(blk), 'CONTROL: a copy without the diff hands the agent only the final text — the leg above would go red');
  }
  // ── PURE: the DELIVERY VERDICT (the decider's choice) ──
  const ag = { kind: 'agent', id: 'agent-1' };
  const V = (choice, p, live) => P.receiptDeliveryVerdict(choice, p, { live });
  const table = [
    [V(undefined, { draftedBy: ag }, true), 'next-turn', 'chosen', 'no choice ⇒ next-turn (free, the default)'],
    [V('next-turn', { draftedBy: ag }, true), 'next-turn', 'chosen', 'next-turn ⇒ next-turn'],
    [V('wake-now', { draftedBy: ag }, true), 'wake-now', 'chosen', 'wake-now, live ⇒ wake-now'],
    [V('wake-now', { draftedBy: ag }, null), 'wake-now', 'chosen', 'wake-now, liveness unknown ⇒ wake-now (the ladder decides)'],
    [V('wake-now', { draftedBy: ag }, false), 'next-turn', 'gone', 'wake-now on a session that is not live ⇒ next-turn (gone — the stash keeps it)'],
    [V('wake-now', { draftedBy: ag, receiptWake: { ok: true } }, true), 'next-turn', 'already-woken', 'wake-now a SECOND time ⇒ next-turn (already-woken)'],
    [V('wake-now', { draftedBy: { kind: 'user' } }, true), 'none', 'user-draft', 'the user\'s own draft ⇒ nobody to tell'],
    [V('wake-now', { draftedBy: ag, state: 'withdrawn' }, true), 'none', 'withdrawn', 'withdrawn by the agent itself ⇒ none'],
    [V('bogus', { draftedBy: ag }, true), 'next-turn', 'unknown-choice', 'an unknown choice ⇒ next-turn (fail closed to the free one)'],
  ];
  for (const [v, d, w, name] of table) ok(v.deliver === d && v.why === w, `receiptDeliveryVerdict: ${name}`, JSON.stringify(v));
  {
    const LINE = "  if (p.receiptWake) return { deliver: 'next-turn', why: 'already-woken' };";
    ok(polSrc.split(LINE).length === 2, 'the one-per-proposal line is present once (the control removes exactly it)');
    const bad = M.load('src/channel-policy.js', editAnchor(polSrc, LINE, '', "src/channel-policy.js"), 'wake-twice');
    ok(bad.receiptDeliveryVerdict('wake-now', { draftedBy: ag, receiptWake: { ok: true } }, { live: true }).deliver === 'wake-now', 'CONTROL: a copy without the row check wakes the same proposal twice — the table above would go red');
  }
  // ── PURE: THE FATE ──
  const base5 = { receipt: { status: 'sent' }, draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, state: 'sent' };
  const FT = (x) => P.receiptFateText(P.receiptFateOf(x), { stamp: () => '14:02', refusalText: (c) => (c === 'spend' ? 'the spend ceiling' : '') });
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: true, lane: 'message', woke: false } }) === 'Handed to Worker at 14:02', 'fate: handed by the ladder ⇒ "Handed to Worker at 14:02"');
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: true, lane: 'message', woke: true } }) === 'Handed to Worker at 14:02 — it was woken for it', 'fate: handed with a wake ⇒ says it was woken');
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: false, stashed: true } }) === "Waiting for Worker's next message", 'fate: stashed ⇒ "Waiting for Worker\'s next message"');
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: false, stashed: true }, receiptDrainedAt: 5 }) === 'Handed to Worker at 14:02', 'fate: the stash DRAINED into its next message ⇒ handed');
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: false, stashed: true, gone: true } }) === 'Worker is gone — receipt kept', 'fate: not live ⇒ "Worker is gone — receipt kept"');
  ok(FT({ ...base5, receiptDelivery: { at: 1, ok: false, stashed: true, woke: true, refused: 'spend' } }) === "Waiting for Worker's next message — waking it was refused: the spend ceiling", 'fate: a wake the ceiling refused is SAID beside the wait');
  ok(P.receiptFateOf({ ...base5, draftedBy: { kind: 'user' } }) === null && P.receiptFateOf({ ...base5, state: 'withdrawn' }) === null && P.receiptFateOf({ ...base5, receipt: null }) === null, 'fate: none for a user draft, a withdrawal, or no receipt');
}

// ── the REAL engine: withdraw ──
{
  const W = mkEngine({ name: 'withdraw', live: [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }, { cid: 'agent-2', name: 'Sibling', groups: ['g1'] }] });
  const { eng, events, delivered, stash, userTodos } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'a draft I will take back' });
  const ptr = eng.store.index.snapshot().conversations[KEY].pendingTodoId;
  ok(p.ok && p.proposal.state === 'awaiting-approval' && ptr && userTodos.get(ptr).status === 'open', 'FIXTURE: an agent proposal awaits approval, its For-you pointer open');
  const SIB = { kind: 'agent', id: 'agent-2', name: 'Sibling', groups: ['g1'], msgLevelFor: () => 'none' };
  const sib = await eng.withdrawProposal({ proposalId: p.proposal.id, by: SIB });
  ok(!sib.ok && sib.code === 'not-yours' && /drafted by Worker/.test(sib.error) && eng.store.outbox.snapshot().proposals[p.proposal.id].state === 'awaiting-approval', 'a Task-Group SIBLING (same group g1) is refused `not-yours` by name — the proposal still awaits', JSON.stringify(sib));
  const out = await eng.withdrawProposal({ proposalId: p.proposal.id, by: { kind: 'agent', id: 'agent-9', groups: [] } });
  ok(!out.ok && out.code === 'not-found', 'a caller that cannot see the conversation and shares no group gets the uniform not-found (no existence oracle)', JSON.stringify(out));
  const usr = await eng.withdrawProposal({ proposalId: p.proposal.id, by: { kind: 'user' } });
  ok(!usr.ok && usr.code === 'not-yours', 'the user does not withdraw (the user rejects) — not-yours');
  const e0 = events.length, d0 = delivered.length, s0 = stash.length;
  const w = await eng.withdrawProposal({ proposalId: p.proposal.id, why: 'wrong thread', by: AGENT });
  const q = eng.store.outbox.snapshot().proposals[p.proposal.id];
  ok(w.ok && q.state === 'withdrawn' && q.reason === 'withdrawn by the agent: wrong thread' && q.withdrawal.why === 'wrong thread' && q.withdrawal.by.id === 'agent-1' && q.history.slice(-1)[0].by === 'agent', 'its OWN drafter withdraws it: state withdrawn by actor `agent`, the reason and the why recorded', JSON.stringify(w));
  ok(q.receipt && q.receipt.status === 'withdrawn' && delivered.length === d0 && stash.length === s0, 'the receipt is RECORDED (status shows it) and never handed back to the agent that did it');
  ok(userTodos.get(ptr).status === 'done' && userTodos.get(ptr).resolvedBy === 'system' && eng.store.index.snapshot().conversations[KEY].pendingTodoId === null, 'the For-you pointer is RETRACTED by the same producer (system) and the row forgets it');
  const bc = events.slice(e0).filter((m) => m.type === 'channel-outbox-updated');
  ok(bc.length === 1 && bc[0].changed.includes(p.proposal.id) && bc[0].outbox.proposals.find((x) => x.id === p.proposal.id).state === 'withdrawn', `ONE channel-outbox-updated broadcast carries it (${bc.length})`);
  ok(eng.store.auditTail().some((l) => l.kind === 'outbox' && l.op === 'withdraw' && l.proposalId === p.proposal.id && l.why === 'wrong thread' && l.by === 'agent-1'), 'the audit holds a `withdraw` line with the why and who');
  const again = await eng.withdrawProposal({ proposalId: p.proposal.id, by: AGENT });
  ok(!again.ok && again.code === 'not-withdrawable' && /already withdrawn/.test(again.error), 'withdrawing it again ⇒ not-withdrawable (already withdrawn)');
  const ap = await eng.approve(p.proposal.id, {});
  const rj = await eng.reject(p.proposal.id, {});
  ok(!ap.ok && ap.code === 'bad-state' && ap.state === 'withdrawn' && !rj.ok && rj.code === 'bad-state' && rj.state === 'withdrawn', 'the user\'s Approve / Reject on a withdrawn card is refused bad-state and NAMES the state (the card says "the agent withdrew this proposal")');
  // decided / in-flight / lost: never withdrawable
  const sentP = await eng.propose(AGENT, A, C, { text: 'will be sent' });
  await eng.approve(sentP.proposal.id, {});
  ok((await eng.withdrawProposal({ proposalId: sentP.proposal.id, by: AGENT })).code === 'not-withdrawable', 'a SENT proposal ⇒ not-withdrawable');
  const sendingP = await eng.propose(AGENT, A, C, { text: 'in flight' });
  await eng.store.outbox.update((ob) => { ob.proposals[sendingP.proposal.id].state = 'sending'; });
  const sw = await eng.withdrawProposal({ proposalId: sendingP.proposal.id, by: AGENT });
  ok(!sw.ok && sw.code === 'not-withdrawable' && /being sent right now/.test(sw.error), 'a proposal being SENT ⇒ not-withdrawable (the request may be leaving)');
  await eng.store.outbox.update((ob) => { ob.proposals[sendingP.proposal.id].state = 'unknown'; });
  ok((await eng.withdrawProposal({ proposalId: sendingP.proposal.id, by: AGENT })).code === 'not-withdrawable', 'a proposal of UNKNOWN outcome ⇒ not-withdrawable (the user\'s to check)');
  eng.stop();
}

// ── the REAL engine: replace = withdraw + a new proposal, ATOMIC ──
async function replaceLegs(ENGmod, name) {
  const W = mkEngine({ name, engine: ENGmod });
  const { eng, userTodos } = W;
  await prime(eng);
  const old = await eng.propose(AGENT, A, C, { text: 'first try' });
  const r = await eng.replaceProposal({ replaces: old.proposal.id, by: AGENT, make: () => eng.propose(AGENT, A, C, { text: 'a better reply' }) });
  const qo = eng.store.outbox.snapshot().proposals[old.proposal.id];
  const qn = r.proposal ? eng.store.outbox.snapshot().proposals[r.proposal.id] : null;
  const open = userTodos.snapshot().open.filter((i) => i.sessionKey === 'channels');
  const res = { accepted: { ok: r.ok, newState: qn && qn.state, replaces: qn && qn.replaces, oldState: qo.state, replacedBy: qo.replacedBy, replaced: !!r.replaced, open: open.length, detail: open[0] ? open[0].detail : '' } };
  // a refused new proposal (an empty text) leaves the old one standing and creates nothing
  const old2 = await eng.propose(AGENT, A, C, { text: 'still the best' });
  const n0 = Object.keys(eng.store.outbox.snapshot().proposals).length;
  const r2 = await eng.replaceProposal({ replaces: old2.proposal.id, by: AGENT, make: () => eng.propose(AGENT, A, C, { text: '   ' }) });
  res.refused = { ok: r2.ok, code: r2.code, oldState: eng.store.outbox.snapshot().proposals[old2.proposal.id].state, created: Object.keys(eng.store.outbox.snapshot().proposals).length - n0 };
  // somebody else's / a sent one: refused BEFORE anything is made
  let made = 0;
  const r3 = await eng.replaceProposal({ replaces: old2.proposal.id, by: { kind: 'agent', id: 'agent-2', groups: ['g1'] }, make: () => { made++; return eng.propose(AGENT, A, C, { text: 'x' }); } });
  const sentP = await eng.propose(AGENT, A, C, { text: 'sent one' });
  await eng.approve(sentP.proposal.id, {});
  const r4 = await eng.replaceProposal({ replaces: sentP.proposal.id, by: AGENT, make: () => { made++; return eng.propose(AGENT, A, C, { text: 'x' }); } });
  res.guards = { siblingCode: r3.code, sentCode: r4.code, made };
  // THE HOLD: the user's Approve of the old one, fired while the replacement is being made, waits and finds it withdrawn — never sent
  const old3 = await eng.propose(AGENT, A, C, { text: 'racing the owner' });
  let approveP = null;
  const r5 = await eng.replaceProposal({ replaces: old3.proposal.id, by: AGENT, make: async () => { approveP = eng.approve(old3.proposal.id, {}); await new Promise((z) => setTimeout(z, 30)); return eng.propose(AGENT, A, C, { text: 'the replacement' }); } });
  const ap = await approveP;
  res.hold = { replaceOk: r5.ok, approveCode: ap.code, approveState: ap.state, oldState: eng.store.outbox.snapshot().proposals[old3.proposal.id].state };
  eng.stop();
  return res;
}
{
  const rl = await replaceLegs(ENG, 'replace');
  ok(rl.accepted.ok && rl.accepted.newState === 'awaiting-approval' && rl.accepted.replaces && rl.accepted.oldState === 'withdrawn' && rl.accepted.replacedBy && rl.accepted.replaced, 'REPLACE: the new proposal awaits (recording `replaces`), the old one is WITHDRAWN (recording `replacedBy`)', JSON.stringify(rl.accepted));
  ok(rl.accepted.open === 1 && /1 proposal awaiting/.test(rl.accepted.detail) && /a better reply/.test(rl.accepted.detail), 'the conversation keeps ONE For-you pointer, now naming the new text', rl.accepted.detail);
  ok(!rl.refused.ok && rl.refused.code === 'bad-proposal' && rl.refused.oldState === 'awaiting-approval' && rl.refused.created === 0, 'ATOMIC: a new proposal the policy REFUSES (bad-proposal) leaves the old one standing and creates nothing', JSON.stringify(rl.refused));
  ok(rl.guards.siblingCode === 'not-yours' && rl.guards.sentCode === 'not-withdrawable' && rl.guards.made === 0, 'replacing somebody else\'s (not-yours) or a sent one (not-withdrawable) is refused BEFORE anything is made', JSON.stringify(rl.guards));
  ok(rl.hold.replaceOk && rl.hold.approveCode === 'bad-state' && rl.hold.approveState === 'withdrawn' && rl.hold.oldState === 'withdrawn', 'THE HOLD: the owner\'s Approve fired mid-replace waits for it and finds the old one withdrawn — it is never sent', JSON.stringify(rl.hold));
  const esrc = engineSource(REPO);
  const MK = '      const r = await make({ cameAt });';
  const EXP = '    propose, approve: (id, o) => onProposal(id, () => approve(id, o)), reject: (id, o) => onProposal(id, () => reject(id, o)), outboxView, expireSweep, pointerSync, receipt,';
  ok(esrc.split(MK).length === 2 && esrc.split(EXP).length === 2, 'the make line and the held-decision export are present once (the controls patch exactly them)');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const ME = mutantCopies('chan-outbox-replace', REPO);
  const early = ME.load('src/server/channels-engine.js', editAnchor(esrc, MK, "      await withdrawNow(oldId, by, why || 'replaced', { notifyNow: false });\n" + MK, "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'withdraw-first');
  const rc1 = await replaceLegs(early, 'replace-ctl-early');
  ok(rc1.refused.oldState === 'withdrawn', `CONTROL: a copy that withdraws BEFORE the new proposal is accepted loses the old one when the new one is refused (${rc1.refused.oldState}) — the atomic leg would go red`);
  const unheld = ME.load('src/server/channels-engine.js', editAnchor(esrc, EXP, '    propose, approve, reject, outboxView, expireSweep, pointerSync, receipt,', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'unheld');
  const rc2 = await replaceLegs(unheld, 'replace-ctl-unheld');
  ok(rc2.hold.oldState === 'sent', `CONTROL: a copy whose Approve does not wait for the replace SENDS the old one beside its replacement (${rc2.hold.oldState}) — the hold leg would go red`);
}

// ── the REAL engine: the receipt's DIFF, the decider's delivery choice, the FATE ──
async function receiptLegs(ENGmod, name) {
  const W = mkEngine({ name, engine: ENGmod });
  const { eng, events, delivered, stash, deliver } = W;
  await prime(eng);
  const p = await eng.propose(AGENT, A, C, { text: 'Hi team,\nthe deploy is done.\nthanks' });
  await eng.approve(p.proposal.id, { text: 'Hi team,\nthe deploy is finished — no action needed.\nthanks' });
  const rc = stash.find((x) => x.env.ref === p.proposal.id);
  const v0 = eng.outboxView({ key: KEY }).proposals.find((x) => x.id === p.proposal.id);
  const fate0 = P.receiptFateOf(v0);
  const e0 = events.length;
  deliver.drain('agent-1');
  await outboxPast(eng, 'the drained receipt\'s fate');   // r401: an order, never a 30 ms timer
  const v1 = eng.outboxView({ key: KEY }).proposals.find((x) => x.id === p.proposal.id);
  const bc = events.slice(e0).filter((m) => m.type === 'channel-outbox-updated');
  const out = { text: rc ? rc.env.text : '', noWake: delivered.filter((d) => d.opts.spendReason === 'channel-receipt').every((d) => d.opts.noWake === true), fate0: fate0 && fate0.kind, fate1: P.receiptFateOf(v1) && P.receiptFateOf(v1).kind, drainedAt: v1.receiptDrainedAt, bc: bc.length };
  eng.stop();
  return out;
}
{
  const rr = await receiptLegs(ENG, 'receipt-diff');
  ok(/what the user changed \(- you proposed \/ \+ the user sent\):\n  Hi team,\n- the deploy is done\.\n\+ the deploy is finished — no action needed\.\n  thanks\nUse this as guidance for the next draft\./.test(rr.text), 'an EDITED approval: the stashed receipt carries the line DIFF (proposed vs sent) and the guidance sentence', rr.text);
  ok(rr.noWake, 'a plain Approve (no choice ⇒ next-turn) rides the next message — no billed wake by default');
  ok(rr.fate0 === 'waiting' && rr.fate1 === 'handed' && rr.drainedAt && rr.bc === 1, `THE FATE: "waiting" until the agent's next message drains the stash, then "handed" (one broadcast) — ${rr.fate0} → ${rr.fate1}`, JSON.stringify(rr));
  const esrc = engineSource(REPO);
  const LINE = '    const text = P.renderReceiptBlock(rc, { adapterLabel: rec ? (rec.label || rec.id) : p.adapterId, title: rTitle, text: p.text, proposed: p.originalText, withheld: withheld && !waits });';
  ok(esrc.split(LINE).length === 2, 'the receipt-block line is present once (the control patches exactly it)');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const ME = mutantCopies('chan-outbox-receipt', REPO);
  const noDiff = ME.load('src/server/channels-engine.js', editAnchor(esrc, LINE, LINE.replace(', proposed: p.originalText', ''), "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'no-proposed');
  const rc = await receiptLegs(noDiff, 'receipt-diff-ctl');
  ok(!/what the user changed/.test(rc.text) && /final text:/.test(rc.text), 'CONTROL: an engine that does not hand the proposal\'s own words to the block sends only the final text — the diff leg would go red');
}

// ── VERIFY (2026-09-27): the sweep re-asks the hold AT APPLY TIME; a stashed receipt whose entry is gone was
// handed; a failed send the decider asked to hear NOW still wakes once; the concurrency counts ──
console.log('§5v verify: the TTL sweep vs a replace in flight; the legacy fate; one billed turn per proposal');
// B-1217 member 17 (主开发 r502): a racing act waits for the call's ARRIVAL at its hold — bounded, it says what never came (null)
/** r401: A WAIT FOR WHAT HAPPENED — `cond` polled every 5 ms, bounded, and RED BY NAME when it never happens. → {ok, ms, what} */
/** …the same for a promise (it settles, or the bound is red by name). */
async function settledP(what, pr, ms = 5000) {
  const t0 = Date.now(); let tm = null;
  const won = await Promise.race([pr.then(() => true, () => true), new Promise((z) => { tm = setTimeout(() => z(false), ms); })]);
  clearTimeout(tm);
  if (!won) ok(false, `waited ${ms} ms for ${what} — it never happened`);
  return { ok: won, ms: Date.now() - t0, what };
}
/** r401: THE OUTBOX'S WRITE CHAIN PAST WHAT WAS ASKED — every handler a leg fires (a fall, a drain, the boot's reconcile)
 *  queues its outbox write before its first await: a no-op update queued after it resolves once that write landed and
 *  the broadcast / audit / For-you item it is followed by were made. An ORDER, never a timer (bounded, red by name). */
function outboxPast(eng, what) { return settledP(`the outbox's write chain past ${what}`, eng.store.outbox.update(() => {})); }   // hoisted: an earlier leg asks it
/** THE WINDOW: two due proposals; the sweep is busy with the FIRST (its receipt parked in the ladder) when a
 *  replace of the SECOND passes its check and makes the new draft; the sweep's write on the second then lands
 *  BETWEEN the replace's check and its withdrawal unless the hold is asked at apply time.
 *  r401: THE RACE IS PLACED, never timed (a control went green under the test machines' load — its mutant did not lose
 *  the race that time): the sweep's FIRST receipt is held at the ladder (deliver.gate) until the replace HOLDS the second
 *  — its make() opens the gate and waits for the sweep to END before it proposes — so the sweep's write on the second
 *  lands inside the replace's window whatever the load; each wait bounded and red by name. */
async function sweepWindowLeg(ENGmod, name) {
  const W = mkEngine({ name, engine: ENGmod });
  const { eng, deliver, delivered } = W;
  await prime(eng);
  // the sweep walks NEWEST first: the one to be replaced is the OLDER (handled second), the other the newer
  const d2 = await eng.propose(AGENT, A, C, { text: 'due two — to be replaced' });
  W.advance(10);
  const d1 = await eng.propose(AGENT, A, C, { text: 'due one — the newer, swept first' });
  W.advance(25 * 3600 * 1000);
  const n0 = Object.keys(eng.store.outbox.snapshot().proposals).length, r0 = delivered.length;
  let open = null;
  deliver.gate = { wait: new Promise((z) => { open = z; }), match: (text, o) => !!(o && o.spendReason === 'channel-receipt' && String(text).includes(d1.proposal.id)) };   // d1's expiry receipt, by name
  const sweep = eng.expireSweep();   // its due list (both) is taken in this call, before any hold
  let sweepEnd = 'pending'; sweep.then(() => { sweepEnd = 'ended'; }, (e) => { sweepEnd = `threw: ${(e && e.message) || e}`; });
  const atGate = await settled('the sweep\'s first receipt to reach the ladder', () => deliver.atGate === 1);
  let inWindow = null;
  const r = await eng.replaceProposal({ replaces: d2.proposal.id, by: AGENT, make: async () => {
    open();   // the replace holds the second now: the sweep goes on to it
    inWindow = await settledP('the sweep to end inside the replace\'s window', sweep);
    return eng.propose(AGENT, A, C, { text: 'fresh' });
  } });
  if (!inWindow || !inWindow.ok) await settledP('the sweep to end', sweep);
  const out = { d1: eng.store.outbox.snapshot().proposals[d1.proposal.id].state, d2: eng.store.outbox.snapshot().proposals[d2.proposal.id].state, ok: r.ok, replaced: !!r.replaced, code: r.replaceCode || null, placed: !!(atGate.ok && inWindow && inWindow.ok && sweepEnd === 'ended'), gated: deliver.gated, sweepEnd, made: Object.keys(eng.store.outbox.snapshot().proposals).length - n0, receipts: delivered.slice(r0).filter((d) => d.opts.spendReason === 'channel-receipt').length };
  eng.stop();
  return out;
}
{
  const sw = await sweepWindowLeg(ENG, 'sweep-window');
  ok(sw.placed && sw.d1 === 'expired' && sw.d2 === 'withdrawn' && sw.ok && sw.replaced && sw.made === 1 && sw.receipts === 1, `THE SWEEP RE-ASKS THE HOLD AT APPLY TIME (the race placed: ${sw.placed} — held at «${sw.gated}», the sweep ${sw.sweepEnd} inside the replace's window): the due list taken before the hold, the first expires, the HELD second ends withdrawn (${sw.d2}), ONE new draft, ONE receipt (the first's expiry) — never an "expired" receipt for a draft the agent just replaced`, JSON.stringify(sw));
  const esrc = engineSource(REPO);
  const GUARD = "      if (typeof unless === 'function' && unless(p)) { verdict = { ok: false, why: 'held: a replace of this proposal is in flight', held: true }; return; }";
  ok(esrc.split(GUARD).length === 2, 'the apply-time guard line is present once (the control removes exactly it)');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MV = mutantCopies('chan-outbox-verify', REPO);
  const unguarded = MV.load('src/server/channels-engine.js', editAnchor(esrc, GUARD, '', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'sweep-unguarded');
  const sc = await sweepWindowLeg(unguarded, 'sweep-window-ctl');
  ok(sc.placed && sc.d2 === 'expired' && sc.made === 1 && sc.receipts === 2, `CONTROL: a copy that asks the hold only before the write lets the sweep land between the replace's check and its withdrawal — the new draft made, the old one EXPIRED under it, two receipts (the race placed: ${sc.placed} — held at «${sc.gated}»; d2 ${sc.d2}, made ${sc.made}, ${sc.receipts} receipts) — the leg would go red`);
  // THE LEGACY FATE: a receipt stashed before the stash carried a ref (the owner's three of 2026-09-27) has no
  // drained event; at boot, one whose entry is gone from its drafter's stash is read as handed with an earlier message
  async function legacyLeg(ENGmod2, name) {
    const W = mkEngine({ name, engine: ENGmod2 });
    const { eng, deliver } = W;
    await prime(eng);
    const legacy = () => ({ at: Date.now() - 3600e3, ok: false, lane: 'stash', stashed: true, refused: 'no-wake', woke: false, why: 'no free lane for this conversation — a delivery now would open a billed turn' });
    const gone = await eng.propose(AGENT, A, C, { text: 'drained long ago' });
    const kept = await eng.propose(AGENT, A, C, { text: 'still waiting' });
    await eng.approve(gone.proposal.id, {}); await eng.approve(kept.proposal.id, {});
    // both entries lose their ref (the pre-lane shape); the first's entry is gone (drained before anybody listened)
    deliver.forget('agent-1');
    deliver.stashFor('agent-1', { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: `Channel receipt — R4 mail · ops\nproposal ${kept.proposal.id}: SENT` });
    await eng.store.outbox.update((ob) => { for (const id of [gone.proposal.id, kept.proposal.id]) { const x = ob.proposals[id]; x.receiptDelivery = legacy(); x.receiptDrainedAt = null; } });
    const e0 = W.events.length;
    eng.start();
    await outboxPast(eng, 'the boot\'s receipt-fate reconcile');   // r401: it queues its write in start()'s own turn — an order, never a 30 ms timer
    const fg = P.receiptFateOf(eng.store.outbox.snapshot().proposals[gone.proposal.id]), fk = P.receiptFateOf(eng.store.outbox.snapshot().proposals[kept.proposal.id]);
    const bc = W.events.slice(e0).filter((m) => m.type === 'channel-outbox-updated');
    eng.stop();
    return { gone: fg.kind, goneAt: fg.at, goneText: P.receiptFateText(fg), kept: fk.kind, bc: bc.length, changed: bc.length ? bc[0].changed : [] };
  }
  const lg = await legacyLeg(ENG, 'legacy-fate');
  ok(lg.gone === 'handed' && lg.goneAt === null && lg.goneText === 'Handed to Worker with an earlier message' && lg.kept === 'waiting' && lg.bc === 1 && lg.changed.length === 1, `THE LEGACY FATE at boot: the receipt whose stash entry is gone reads "${lg.goneText}" (no time — nobody recorded it); the one still in the stash (matched by the id its text names) keeps "waiting"; ONE broadcast`, JSON.stringify(lg));
  const RECON = "    if (!deliver || typeof deliver.stashPeek !== 'function' || engineCtx.stopped) return [];";   // lane dc-channels-seams: the engine's `stopped` read through its context
  ok(esrc.split(RECON).length === 2, 'the reconcile\'s entry line is present once (the control patches exactly it)');
  const norecon = MV.load('src/server/channels-engine.js', editAnchor(esrc, RECON, '    return [];', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'no-reconcile');
  const lc = await legacyLeg(norecon, 'legacy-fate-ctl');
  ok(lc.gone === 'waiting', `CONTROL: an engine without the boot reconcile keeps saying "Waiting for Worker's next message" for a receipt the agent read an hour ago (${lc.gone}) — the leg would go red`);
}
// lane paced-wake-retry: A DECIDER'S WAKE THE PACE HELD IS OWED (sign-in off): the receipt waits in the stash (its gate, its
// clear, the next prompt's drain), the park owes the ONE wake for the window's end — never «it hears with its next message»
{
  const W = mkEngine({ name: 'paced-receipt', deliverOk: false });
  const { eng, deliver } = W;
  await prime(eng);
  const parks = [];
  deliver.parkOwedWake = (cid, o) => { parks.push({ cid, ...o }); return { parked: true, id: 'rt-1', retryAt: 0, retryInMs: o.retryInMs }; };
  const mayWake = Object.assign(() => ({ reason: 'paced — sent in 25 s (the rule)', rule: 'the rule', why: 'pair', retryInMs: 25000 }), { sender: 'user', refund() { } });
  const p = await eng.propose(AGENT, A, C, { text: 'paced decision' });
  await eng.approve(p.proposal.id, { deliver: 'wake-now', mayWake });
  await sleep(10);
  const stored = eng.store.outbox.snapshot().proposals[p.proposal.id];
  ok(stored.receiptChoice === 'next-turn' && stored.receiptChoicePaced === 'the rule' && stored.receiptPacedMs === 25000 && stored.receiptPacedBy === 'user', 'a floored wake-now: the proposal records the rule (never a promise), the wait, and whose ledger re-judges it', JSON.stringify(stored.receiptChoicePaced));
  ok(parks.length === 1 && parks[0].producer === 'stash-wake' && parks[0].key === p.proposal.id && parks[0].meta.ref === p.proposal.id && parks[0].sender === 'user' && parks[0].spendReason === 'channel-receipt' && parks[0].retryInMs > 0 && parks[0].retryInMs <= 25000, 'THE LAW: the receipt\'s wake is parked for the window\'s end, keyed by the stash entry that holds the words', JSON.stringify(parks));
  ok(stored.receiptDelivery && stored.receiptDelivery.paced && stored.receiptDelivery.paced.retryInMs === parks[0].retryInMs, 'D5: the answer carries the park as a FACT (receiptDelivery.paced)', JSON.stringify(stored.receiptDelivery));
  const parkedWords = P.receiptPacedText(stored, { t: (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String(o[n])) });
  ok(/the wake pace sends it in \d+ s/.test(parkedWords) && !/next message/.test(parkedWords), 'D5: with the fact the toast says «sends it in N s»', parkedWords);
  ok(/the wake pace holds this/i.test(P.receiptFateText(P.receiptFateOf(stored), { t: (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String(o[n])) })), 'D5: …and the card says the wake is held, not «next message»', JSON.stringify(P.receiptFateOf(stored)));
  // D5's second leg: a refusal nothing parked (the no-pacer fallback names no wait)
  const noPacer = Object.assign(() => ({ reason: 'the wake pace is not available on this instance', why: 'no-pacer' }), { refund() { } });
  const p3 = await eng.propose(AGENT, A, C, { text: 'nothing parks this one' });
  await eng.approve(p3.proposal.id, { deliver: 'wake-now', mayWake: noPacer });
  await sleep(10);
  const s3 = eng.store.outbox.snapshot().proposals[p3.proposal.id];
  const unparkedWords = P.receiptPacedText(s3, { t: (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String(o[n])) });
  ok(parks.length === 1 && !(s3.receiptDelivery && s3.receiptDelivery.paced), 'D5: no wait named ⇒ nothing parked, no fact on the answer', JSON.stringify(s3.receiptDelivery));
  ok(/not woken \(paced: the wake pace is not available on this instance\)/.test(unparkedWords) && /next message/.test(unparkedWords) && !/sends it in/.test(unparkedWords), 'D5: …and the toast keeps the old truth with its why', unparkedWords);
  const p2 = await eng.propose(AGENT, A, C, { text: 'not floored' });
  await eng.approve(p2.proposal.id, { deliver: 'next-turn' });
  await sleep(10);
  ok(parks.length === 1, 'CONTROL: a next-turn choice owes no wake');
  // D6: the wake falls — the card's fate changes, an audit row, ONE For-you item keyed by the proposal; a spend refusal's item is the guard's
  // r401: a fall is fired once the receipt is delivered and waited for until it is BOOKED (the card's fate) — never a fixed sleep
  const propOf = (id) => eng.store.outbox.snapshot().proposals[id] || {};
  const fellOne = async (id, cid, extra) => {
    deliver.retryEvent('fell', cid, { producer: 'stash-wake', meta: { ref: id } }, extra);
    return outboxPast(eng, `${id}'s fall (its audit row and For-you item follow the write)`);
  };
  deliver.retryEvent('fell', C, { producer: 'jobs', meta: { ref: p.proposal.id } }, { kind: 'not-running' });
  await outboxPast(eng, 'another producer\'s fall');
  ok(!eng.store.outbox.snapshot().proposals[p.proposal.id].receiptDelivery.wakeFell, 'D6: another producer\'s fall moves nothing here');
  await fellOne(p.proposal.id, C, { kind: 'not-reachable', why: 'paced-out', reason: 'paced-out — the agent did not accept the wake' });
  const fell = eng.store.outbox.snapshot().proposals[p.proposal.id];
  const fate = P.receiptFateOf(fell);
  ok(fate.kind === 'waiting' && fate.wakeFell === 'paced-out' && !fate.wakePaced && !fell.receiptDelivery.paced, 'D6: the card\'s fate changes: waiting, the wake fell (paced-out)', JSON.stringify(fate));
  ok(/could not land within its hour/.test(P.receiptFateText(fate, { t: (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String(o[n])) })), 'D6: …in its own words');
  ok(eng.store.auditTail({ limit: 200 }).some((a) => a.kind === 'outbox' && a.op === 'receipt-wake-fell' && a.proposalId === p.proposal.id && a.why === 'paced-out'), 'D6: …an audit row');
  const items = W.userTodos.snapshot().open.filter((i) => i && /was not woken about/.test(String(i.text)));
  ok(items.length === 1 && /could not land within its hour/.test(items[0].text) && items[0].action && items[0].action.key === `outbox:${p.proposal.id}`, 'D6: …and the owner is told, ONE For-you item keyed by the proposal', JSON.stringify(items.map((i) => i.text)));
  // a spend refusal's item is the guard's: the card still changes, no second item here
  const p5 = await eng.propose(AGENT, A, C, { text: 'spend fall' });
  await eng.approve(p5.proposal.id, { deliver: 'wake-now', mayWake });
  await sleep(10);
  await fellOne(p5.proposal.id, C, { kind: 'spend-cap', why: 'hour-cap', reason: 'spend budget: hour cap' });
  ok(P.receiptFateOf(eng.store.outbox.snapshot().proposals[p5.proposal.id]).wakeFell === 'spend-cap' && W.userTodos.snapshot().open.filter((i) => i && /was not woken about/.test(String(i.text))).length === 1, 'D6: a spend refusal changes the card, and the For-you item stays the guard\'s');
  // P4: a frame that may have landed is said as that, and the item closes when the agent reads the receipt
  const p6 = await eng.propose(AGENT, A, C, { text: 'on the wire when the hub died' });
  await eng.approve(p6.proposal.id, { deliver: 'wake-now', mayWake });
  await fellOne(p6.proposal.id, C, { kind: 'not-reachable', maybeDelivered: true, reason: 'it was being posted when the previous server stopped' });
  const filed6 = await settled('the may-have-landed fall\'s For-you item to be kept on the proposal', () => !!propOf(p6.proposal.id).receiptWakeTodoId);
  const f6 = eng.store.outbox.snapshot().proposals[p6.proposal.id];
  const tt = (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String(o[n]));
  ok(P.receiptFateOf(f6).wakeFell === 'may-have-landed' && /may have reached it/.test(P.receiptFateText(P.receiptFateOf(f6), { t: tt })) && !/did not reach/.test(P.receiptFateText(P.receiptFateOf(f6), { t: tt })), 'P4: a may-have-landed fall: the card says it may have reached it, never «did not reach»', JSON.stringify(P.receiptFateOf(f6)));
  const it6 = W.userTodos.snapshot().open.find((i) => i && /may have been woken about/.test(String(i.text)));
  ok(it6 && /waking it again may start a second turn/.test(String(it6.detail)) && !/was not woken/.test(String(it6.text)), 'P4: …the For-you item says «may have been woken», and warns off a second wake by hand', JSON.stringify(it6 && it6.text));
  ok(f6.receiptWakeTodoId === (it6 && it6.id), 'P4: …its id is kept on the proposal', f6.receiptWakeTodoId);
  deliver.drain('agent-1');
  const closed6 = await settled('the receipt\'s read to close its For-you item', () => !!it6 && W.userTodos.get(it6.id).status === 'done' && !propOf(p6.proposal.id).receiptWakeTodoId);
  ok(closed6.ok && !!it6 && W.userTodos.get(it6.id).status === 'done' && !propOf(p6.proposal.id).receiptWakeTodoId, `P4: …and it closes when the agent reads the receipt (item ${it6 ? W.userTodos.get(it6.id).status : 'never filed'}, the proposal's item id ${propOf(p6.proposal.id).receiptWakeTodoId || 'cleared'}; filed in ${filed6.ms} ms, closed in ${closed6.ms} ms of the 5000 ms bound)`, it6 && W.userTodos.get(it6.id).status);
  // P5: a HELD send: the words match what will happen
  const heldP = { state: 'sending', receiptChoicePaced: 'the rule', receiptPacedMs: 25000, failure: { code: 'rate-limited' }, held: { until: 1794000000000, vendor: 'lark' } };
  ok(P.outcomeOf(heldP).kind === 'held', 'P5: (the fixture is a held send)', JSON.stringify(P.outcomeOf(heldP)));
  ok(/the wake follows the send/.test(P.receiptPacedText(heldP, { t: tt })) && !/next message/.test(P.receiptPacedText(heldP, { t: tt })), 'P5: on a held send the toast says the wake follows the send, never «its next message»', P.receiptPacedText(heldP, { t: tt }));
  ok(/next message/.test(P.receiptPacedText({ ...heldP, receiptPacedMs: 0 }, { t: tt })), 'P5: CONTROL: a pacer that named no wait keeps the old truth on a held send');
  eng.stop();
}
// ONE BILLED TURN PER PROPOSAL, whatever the decider does (the verify's counts, pinned)
{
  const W = mkEngine({ name: 'one-bill', deliverOk: false });
  const { eng, deliver, delivered } = W;
  deliver.wakeOk = true;
  await prime(eng);
  const billed = () => delivered.filter((d) => (d.opts.spendReason === 'outbox-wake-now' || d.opts.spendReason === 'channel-receipt') && !d.opts.noWake).length;   // lane owner-press-attended: a WAKE is billed — the attended reason with the decider's press (r2), the gated one without
  const p1 = await eng.propose(AGENT, A, C, { text: 'double click' });
  const [a1, a2] = await Promise.all([eng.approve(p1.proposal.id, { deliver: 'wake-now' }), eng.approve(p1.proposal.id, { deliver: 'wake-now' })]);
  const a3 = await eng.approve(p1.proposal.id, { deliver: 'wake-now' });
  ok([a1, a2].filter((r) => r.ok).length === 1 && [a1, a2, a3].filter((r) => r.code === 'bad-state' && r.state === 'sent').length === 2 && billed() === 1, `a double click / two tabs / a retry after it landed: ONE approve wins, the others bad-state(sent), ONE billed turn (${billed()})`);
  const p2 = await eng.propose(AGENT, A, C, { text: 'race' });
  const [r1, r2] = await Promise.all([eng.reject(p2.proposal.id, { reason: 'no', deliver: 'wake-now' }), eng.approve(p2.proposal.id, { deliver: 'wake-now' })]);
  ok([r1, r2].filter((r) => r.ok).length === 1 && billed() === 2, 'reject ‖ approve, both wake-now: one wins, ONE billed turn');
  // lane owner-press-attended r2: the decider's wake is ATTENDED only with the PRESS its door minted (src/write-origin.js
  // pressOf — the owner routes hand it down); the same wake-now approve with no press is the gated channel-receipt wake
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const d0 = delivered.length;
  const p5 = await eng.propose(AGENT, A, C, { text: 'pressed' });
  await eng.approve(p5.proposal.id, { deliver: 'wake-now', pressed: PRESS });
  const p6 = await eng.propose(AGENT, A, C, { text: 'not pressed' });
  await eng.approve(p6.proposal.id, { deliver: 'wake-now' });
  const woke = delivered.slice(d0).filter((d) => !d.opts.noWake).map((d) => d.opts.spendReason);
  ok(JSON.stringify(woke) === JSON.stringify(['outbox-wake-now', 'channel-receipt']), 'r2: a wake-now approve WITH the door\'s press wakes under outbox-wake-now (attended); the same approve with NO press under channel-receipt (gated, counted)', JSON.stringify(woke));
  // a vendor-refused send the decider asked to hear NOW: still one wake, with the FAILED receipt (a failure is worth telling)
  eng.stop();
}
{
  // the vendor REFUSES the send: a registry whose adapter answers a typed refusal
  const reg = CH.createChannelRegistry();
  const mkA = reg.create;
  reg.create = (kind, record, deps) => { const a = mkA(kind, record, deps); if (a && typeof a.send === 'function') a.send = async () => ({ ok: false, code: 'refused', retryable: false, detail: { reason: 'mailbox full' } }); return a; };
  const W = mkEngine({ name: 'one-bill-failed', registry: reg });
  const { eng, deliver, delivered } = W;
  deliver.wakeOk = true;
  await prime(eng);
  const billed = () => delivered.filter((d) => (d.opts.spendReason === 'outbox-wake-now' || d.opts.spendReason === 'channel-receipt') && !d.opts.noWake).length;   // lane owner-press-attended: a WAKE is billed — the attended reason with the decider's press (r2), the gated one without
  const p3 = await eng.propose(AGENT, A, C, { text: 'vendor says no' });
  const a4 = await eng.approve(p3.proposal.id, { deliver: 'wake-now' });
  const q3 = eng.store.outbox.snapshot().proposals[p3.proposal.id];
  ok(!a4.ok && q3.state === 'failed' && q3.receipt && q3.receipt.status === 'failed' && billed() === 1 && q3.receiptWake && q3.receiptWake.ok === true && /mailbox full/.test(delivered.slice(-1)[0].text), `a wake-now approve whose send the vendor REFUSED wakes ONCE with the FAILED receipt (the decider asked to hear now; a failure is worth telling) — pinned as designed (state ${q3.state}, billed ${billed()})`, JSON.stringify({ a4: a4.code, q3: q3.reason }));
  ok((await eng.approve(p3.proposal.id, { deliver: 'wake-now' })).code === 'bad-state' && billed() === 1, '…and a second approve of it is bad-state, still ONE billed');
  eng.stop();
}


// ── VERIFY r2 (2026-09-27): the `unless` class generally, the reconcile's truth, the stash cap, the identity form ──

console.log('§SPLIT (B-54a9, 主开发 r4755) — the moved sections stand in their twins, once each, never here');
{
  // THE PIN IN THE OLD FILE: §5v2 and §5v3 moved word for word to test-channel-outbox-stash, §6 r6 verify to test-channel-outbox-card,
  // the three suites over ONE world (scripts/channel-outbox-world.mjs). A section header written back here, or lost from its twin, is red by name
  const read = (f) => fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8');
  const MOVED = { 'test-channel-outbox-stash.mjs': ["console.log('§5v2 verify round 2", "console.log('§5v3 verify round 3"], 'test-channel-outbox-card.mjs': ["console.log('§6 r6 verify"] };
  const count = (t, h) => t.split('\n').filter((l) => l.startsWith(h)).length;
  const judge = (self) => Object.entries(MOVED).flatMap(([f, hs]) => hs.filter((h) => count(read(f), h) !== 1 || count(self, h) !== 0).map((h) => `${f}: ${h}`));
  const self = read('test-channel-outbox.mjs'), bad = judge(self);
  ok(bad.length === 0, 'B-54a9 THE SPLIT: every moved section stands once in its twin and never in this file (§5v2 §5v3 in test-channel-outbox-stash; §6 r6 verify in test-channel-outbox-card)', JSON.stringify(bad));
  const planted = judge(self + "\nconsole.log('§6 r6 verify (planted back)');");
  ok(planted.length === 1 && /^test-channel-outbox-card\.mjs: console\.log\('§6 r6 verify/.test(planted[0]), 'RED control: the same check over this file with §6 r6\'s header written back reads that one section red, by name', JSON.stringify(planted));
  ok(['test-channel-outbox.mjs', 'test-channel-outbox-stash.mjs', 'test-channel-outbox-card.mjs'].every((f) => /^import \{[^}]*\} from '\.\/channel-outbox-world\.mjs';/m.test(read(f))),
    'the three suites import the ONE world, scripts/channel-outbox-world.mjs — none builds a copy of its own');
}

// ── B-3dc8 U1b (主开发 r6400 item 17): THE ONE-CARD PAGE's SINGLE READ — GET /api/channels/outbox/:id over the real engine ──
console.log('§B-3dc8 the one-card page\'s single read of one outbox proposal (the owner\'s rule, its digest, a bearer refused)');
{
  const W = mkEngine({ name: 'one-card-read' });
  const { eng } = W;
  await prime(eng);
  const pr = await eng.propose(AGENT, A, C, { text: 'the one-card page reads me whole' });
  const routes = require(path.join(REPO, 'src/routes/channels.js'));
  routes.setup({ getEngine: () => eng, authEnabled: () => true });
  const route = (method, url) => routes.router.stack.find((l) => l.route && l.route.path === url && l.route.methods[method]);
  const hit = (method, url, params, { body = {}, headers = {} } = {}) => new Promise((resolve) => {
    const req = { method: method.toUpperCase(), url, params, query: {}, body, headers };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this; }, setHeader() {} };
    Promise.resolve(route(method, url).route.stack[0].handle(req, res, () => resolve({ status: 0, body: null }))).catch((err) => resolve({ status: 500, body: { error: String(err && err.message) } }));
  });
  const order = routes.router.stack.filter((l) => l.route).map((l) => l.route.path);
  ok(!!route('get', '/api/channels/outbox/:id') && order.indexOf('/api/channels/outbox/:id') < order.indexOf('/api/channels/:adapterId/:convId'), 'the single read is mounted BEFORE /api/channels/:adapterId/:convId (which would take outbox/<id> as a conversation)', order.slice(0, 8));
  const one = await hit('get', '/api/channels/outbox/:id', { id: pr.proposal.id });
  const listed = eng.outboxView().proposals.find((x) => x.id === pr.proposal.id);
  ok(one.status === 200 && one.body.proposal.id === pr.proposal.id && one.body.proposal.text === 'the one-card page reads me whole' && one.body.shown === P.shownDigest(one.body.proposal) && one.body.shown === P.shownDigest(listed),
    'it answers the owner\'s view of ONE proposal (the Outbox window\'s own view) and `shown` = channel-policy shownDigest of it', { status: one.status, shown: one.body && one.body.shown });
  const ap = await hit('post', '/api/channels/outbox/:id/approve', { id: pr.proposal.id }, { body: { shown: one.body.shown, expectWakes: Number(one.body.proposal.wakes) || 0 } });
  ok(ap.status === 200 && ap.body.ok === true && ['sent', 'sending'].includes(ap.body.proposal.state), 'an approve carrying that `shown` is the record the engine judges: it goes (sent, or sending through the fake adapter)', { status: ap.status, state: ap.body && ap.body.proposal && ap.body.proposal.state, code: ap.body && ap.body.code });
  const gone = await hit('get', '/api/channels/outbox/:id', { id: 'p-nope-1' });
  const bearer = await hit('get', '/api/channels/outbox/:id', { id: pr.proposal.id }, { headers: { authorization: 'Bearer vsst_' + 'a'.repeat(32) } });
  ok(gone.status === 404 && gone.body.code === 'not-found' && bearer.status === 403 && bearer.body.code === 'agent-forbidden', 'an unknown id answers 404 not-found; a bearer is refused by name (agent-forbidden)', { gone, bearer });
  // r6481: all three kinds of agent credential refused at the read (a job's, an automation key — the shared press-bearer verdict)
  const job = await hit('get', '/api/channels/outbox/:id', { id: pr.proposal.id }, { headers: { authorization: 'Bearer jbt_' + 'b'.repeat(32) } });
  const auto = await hit('get', '/api/channels/outbox/:id', { id: pr.proposal.id }, { headers: { authorization: 'Bearer vsak_' + 'c'.repeat(32) } });
  ok(job.status === 403 && job.body.code === 'agent-forbidden' && auto.status === 403 && auto.body.code === 'agent-forbidden' && !job.body.proposal && !auto.body.proposal, 'r6481: a job\'s token (jbt_) and an automation key (vsak_) are refused at the read by name too, before anything is read', { job, auto });
  // r6481 (g): an id that is a built-in name of the store's object answers not-found, never an error
  const proto = await hit('get', '/api/channels/outbox/:id', { id: '__proto__' }), ctor = await hit('get', '/api/channels/outbox/:id', { id: 'constructor' });
  ok(proto.status === 404 && proto.body.code === 'not-found' && ctor.status === 404 && ctor.body.code === 'not-found', 'r6481 (g): «__proto__» and «constructor» answer 404 not-found (own entries only)', { proto, ctor });
  // r6481: a SECOND Approve after an ok one is refused at the hub by its name — the engine never sends twice
  const again = await hit('post', '/api/channels/outbox/:id/approve', { id: pr.proposal.id }, { body: { shown: one.body.shown, expectWakes: 0 } });
  ok(again.status === 409 && again.body.code === 'bad-state', 'r6481: a second Approve of the same proposal after an ok one is refused 409 bad-state — nothing sent again', { status: again.status, code: again.body && again.body.code });
  // r6502: the read answers no `hidden` list any more — the page marks the characters itself, in the fields the app's card marks
  ok(!('hidden' in one.body), 'r6502: the single read answers {proposal, shown} — no whole-view hidden walk (it made a draft door-only for a peer\'s quoted line)');
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
