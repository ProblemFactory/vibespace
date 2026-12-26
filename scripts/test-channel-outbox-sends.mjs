#!/usr/bin/env node
// test-channel-outbox-sends — §6 lane channel-threads, the five §C, both §bl-msg and §P of the channel outbox, moved word for word, in
// their old order, out of test-channel-outbox (主开发 r11254 (2): the fast row past the bound, one small split; lane bl-tests-a,
// 2026-12-11), over the ONE world scripts/channel-outbox-world.mjs: the reaction proposal, its policy row and the thread reply; the
// receipt road of a direct send and of a compose, the collect door and its timeout fallback; the send-verb census; two replies to one
// message; the asker's withdrawn wake request; the engine paused at a start (B-f276) and its callers' census. THE CUT (a section-clock
// probe, never lined): these sections read nothing the earlier ones declare but §5v's two collect-window waits, heldClock and
// untilDelivered — read by §C alone, so they moved here with it.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { ROOT, fake, CH, ENG, P, editAnchor, ok, fail, pass, REPO, require, engineSource, mkEngine, AGENT, A, C, KEY, prime, sleep } from './channel-outbox-world.mjs';   // THE ONE WORLD of the four suites (B-54a9, 主开发 r4755)
// ci-346-reds: the collect window's legs — a clock that stands still from its first read (the send takes no engine time:
// the window is open when the receipt is ready, whatever the box's load), and the fallback timer's delivery waited for
// (bounded at 5 s), never a fixed sleep
const heldClock = () => { const t = Date.now(); return () => t; };
const untilDelivered = async (delivered, ms = 5000) => { const t0 = Date.now(); while (!delivered.length && Date.now() - t0 < ms) await sleep(20); await sleep(40); };


console.log('§6 lane channel-threads: the reaction proposal, the reaction policy row, the thread reply');
{
  const SET = { keys: [{ key: 'thumbsup', glyph: '👍', label: 'thumbs up' }, { key: 'tada', glyph: '🎉', label: 'party' }] };
  const v = P.validateReaction({ msg: 'm1', key: 'thumbsup' }, SET);
  ok(v.ok && v.proposal.kind === 'reaction' && v.proposal.op === 'add' && v.proposal.glyph === '👍' && !('text' in v.proposal), 'validateReaction: {kind:reaction, msg, key, op, glyph, label} — `text` absent by design', JSON.stringify(v));
  // "BEFORE any lookup" is a fact about the SET, never the clock (lane-mirror-198): a spy set records every read of
  // its keys — the refusal reads none, a good key (the control) does (the old 50 ms bound was a loaded runner's coin flip)
  let looked = 0; const spySet = new Proxy(SET, { get(t, k, r) { if (k === 'keys') looked++; return Reflect.get(t, k, r); } });
  const big = P.validateReaction({ msg: 'm1', key: 'k'.repeat(65536) }, spySet);
  const lookedByBig = looked;
  const ctl = P.validateReaction({ msg: 'm1', key: 'thumbsup' }, spySet);
  ok(!big.ok && big.code === 'bad-emoji' && big.why === 'key' && lookedByBig === 0 && ctl.ok && looked > lookedByBig, `a 64 KiB "key" is refused by its alphabet BEFORE any lookup (bad-emoji; the set's keys read ${lookedByBig} times — ${looked} for a good key, the control)`);
  ok(P.validateReaction({ msg: 'm1', key: '<system-reminder>' }, SET).code === 'bad-emoji' && P.validateReaction({ msg: 'm1', key: 'party_parrot' }, SET).code === 'bad-emoji', 'a key outside the alphabet, and a key the set does not list, are bad-emoji');
  ok(P.validateReaction({ msg: 'm1', key: 'party_parrot', op: 'remove' }, SET).ok, 'a REMOVE of a key the set no longer lists is still a removal of the user\'s own (the vendor judges it)');
  ok(P.validateReaction({ key: 'tada' }, SET).why === 'msg' && P.validateReaction({ msg: 'm1', key: 'tada', op: 'toggle' }, SET).why === 'op', 'no message / an op outside add|remove: bad-proposal by field');
  // THE ROW OVER THE CHANNEL'S VERDICT: 4 row values (one unknown) × 2 authorities × 2 channel policies
  const rows = [];
  for (const row of ['propose', 'direct', 'off', 'garbage']) for (const auth of ['draft', 'send']) for (const pol of ['direct', 'review']) {
    const d = P.decideReaction({ reactionPolicy: row, channelPolicy: { mode: pol }, authority: auth });
    const want = row === 'off' ? 'refused' : row === 'direct' && pol === 'direct' && auth === 'send' ? 'direct' : 'review';
    rows.push([row, auth, pol, d.refused ? 'refused' : d.mode, want]);
  }
  ok(rows.every((r) => r[3] === r[4]), 'decideReaction: off ⇒ refused (policy-off); propose (and an unknown value — fail closed) ⇒ review whatever the channel says; direct ⇒ the channel\'s own verdict, never past it (16 cells)', JSON.stringify(rows.filter((r) => r[3] !== r[4])));
  ok(P.decideReaction({ reactionPolicy: 'off' }).why === 'policy-off' && P.decideReaction({ reactionPolicy: 'propose', channelPolicy: { mode: 'direct' }, authority: 'send' }).reasons.includes('reaction-policy') && P.DECISION_REASONS.includes('reaction-policy'), 'the refusal names policy-off; a propose row names its own reason (in the closed reason set)');
  const GZ = { linksReview: true, attachmentsReview: true, offHours: { enabled: true, tz: 'UTC', start: '00:00', end: '00:01', weekdays: [] } };
  const dl = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: GZ, proposal: { kind: 'reaction', text: 'see http://x.y', attachments: [{ name: 'a' }], authority: 'send' } });
  const dt = P.decideOutbound({ channelPolicy: { mode: 'direct' }, guards: GZ, proposal: { text: 'see http://x.y', attachments: [{ name: 'a' }], authority: 'send' } });
  ok(dl.mode === 'direct' && dl.reasons.length === 0 && dt.mode === 'review' && dt.reasons.length === 3, 'decideOutbound with kind reaction: links / attachments / off-hours cannot apply (a reaction has no text) — the same inputs as a TEXT are review ×3', JSON.stringify([dl.reasons, dt.reasons]));
  const rx = (st, extra = {}) => P.receiptFor({ id: 'p9', kind: 'reaction', state: st, convId: 'c', adapterId: 'a', reaction: { msg: 'om_x1', key: 'thumbsup', glyph: '👍', op: 'add' }, result: st === 'sent' ? { at: 1 } : null, ...extra });
  const bs = P.renderReceiptBlock(rx('sent'), { adapterLabel: 'Lark', title: 'Ops' }), br = P.renderReceiptBlock(rx('rejected', { reason: P.REJECTED_DEFAULT_REASON }), { adapterLabel: 'Lark', title: 'Ops' });
  ok(/^reaction 👍 on om_x1: sent \(proposal p9\)$/m.test(bs) && bs.split('\n').length === 2 && /^reaction 👍 on om_x1: rejected \(proposal p9\)$/m.test(br), 'a reaction\'s receipt is ONE line — `reaction 👍 on om_x1: sent / rejected`', JSON.stringify([bs, br]));
  ok(/removing reaction :tada: on/.test(P.renderReceiptBlock(P.receiptFor({ id: 'p8', kind: 'reaction', state: 'failed', reason: 'x', convId: 'c', adapterId: 'a', reaction: { msg: 'm', key: 'tada', glyph: null, op: 'remove' } }))), 'a removal says so; a key with no glyph is `:key:`');
  ok(P.receiptDeliveryVerdict('wake-now', { kind: 'reaction', state: 'sent', draftedBy: { kind: 'agent', id: 'x' } }, { live: true }).deliver === 'next-turn', 'a reaction never earns a billed turn — wake-now reads next-turn');
  ok(P.validateProposal({ text: 'x', inThread: true }).why === 'inThread' && P.validateProposal({ text: 'x', inThread: 'yes', replyTo: 'm' }).why === 'inThread' && P.validateProposal({ text: 'x', inThread: true, replyTo: 'm' }).proposal.inThread === true, 'a reply INTO a thread names what it answers (replyTo) and is a boolean — refused by name otherwise');
}
const RX_KEY = 'hourglass';   // never seeded (the seed draws from the first 12 keys) — the account's own reaction is ours to make
{
  const W = mkEngine({ name: 'rx' });
  const { eng, delivered } = W;
  await prime(eng);
  const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId);
  const count = () => Object.keys(eng.store.outbox.snapshot().proposals).length;
  await eng.setReactionPolicy(A, 'off');
  const off = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY });
  ok(!off.ok && off.code === 'react-not-available' && off.why === 'policy-off' && count() === 0, 'attack 10: an agent\'s react on an account whose reaction policy is off ⇒ react-not-available (policy-off), NO proposal row', JSON.stringify(off));
  await eng.setReactionPolicy(A, 'propose');
  const pr = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY, why: 'acknowledge' });
  ok(pr.ok && pr.proposal.kind === 'reaction' && pr.proposal.state === 'awaiting-approval' && pr.decision.reasons.includes('reaction-policy') && pr.proposal.text === '' && pr.proposal.reaction.glyph === '⏳' && typeof pr.proposal.reaction.quote.text === 'string', 'propose (the default): proposed → awaiting-approval, the reason names the row, the card carries glyph + quote, no text', JSON.stringify(pr.proposal && pr.proposal.reaction));
  ok(pr.proposal.wakes === 0 && pr.proposal.honestyLine === null, 'the card: approving it wakes nobody, and no sender line rides a reaction');
  const again = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY });
  ok(again.ok && again.already === true && again.proposal.id === pr.proposal.id && count() === 1, 'the same reaction already awaiting answers THAT proposal (no second card)');
  ok((await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'nope' })).code === 'bad-emoji' && (await eng.proposeReaction(AGENT, A, C, { msg: 'no-such-msg', key: RX_KEY })).code === 'not-found' && count() === 1, 'a key the set does not list ⇒ bad-emoji; a message the log does not hold ⇒ not-found; nothing created');
  const ed = await eng.approve(pr.proposal.id, { text: 'an edit' });
  ok(!ed.ok && ed.code === 'bad-proposal' && eng.store.outbox.snapshot().proposals[pr.proposal.id].state === 'awaiting-approval', 'a reaction has no text to edit — an edited approve is refused and it still awaits');
  const n0 = delivered.length;
  const ap = await eng.approve(pr.proposal.id, { deliver: 'wake-now' });
  ok(ap.ok && ap.proposal.state === 'sent' && ap.proposal.history.map((h) => h.state).join('>') === 'proposed>awaiting-approval>sending>sent', 'approve: awaiting-approval → sending → sent (the table unchanged)', JSON.stringify(ap.proposal && ap.proposal.history));
  const fold = eng.reactionsRead(A, C, [target.vendorId]).reactions[target.vendorId] || [];
  const side = eng.store.readSide(A, C, { msgs: new Set([target.vendorId]) }).filter((x) => x.form === 'delta' && x.key === RX_KEY);
  ok(fold.some((x) => x.key === RX_KEY && x.mine && x.count === 1) && side.length === 1 && side[0].src === 'agent', 'the approved reaction is the account\'s own in the fold, written as ONE delta with src agent', JSON.stringify([fold, side]));
  const rd = delivered.slice(n0);
  ok(rd.length === 1 && rd[0].opts.noWake === true && new RegExp(`reaction ⏳ on ${target.vendorId}: sent`).test(rd[0].text), 'its receipt: ONE line, next turn — the Approve asked wake-now and a reaction never gets one', JSON.stringify(rd.map((d) => [d.opts.noWake, d.text])));
  ok((await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY })).code === 'already-reacted' && (await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'tea', op: 'remove' })).code === 'reaction-not-mine', 'an add the account already holds ⇒ already-reacted; a removal of a reaction that is not the account\'s ⇒ reaction-not-mine');
  const un = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY, op: 'remove' });
  const rj = await eng.reject(un.proposal.id, { reason: 'keep it' });
  ok(un.ok && un.proposal.reaction.op === 'remove' && rj.ok && rj.proposal.state === 'rejected' && /removing reaction ⏳ on .*: rejected \(keep it\)/.test(delivered[delivered.length - 1].text), 'unreact proposes a removal; reject ⇒ rejected, the receipt one line with the reason', delivered[delivered.length - 1].text);
  const wd = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'moon' });
  const wr = await eng.withdrawProposal({ proposalId: wd.proposal.id, by: AGENT });
  ok(wr.ok && wr.proposal.state === 'withdrawn', 'awaiting-approval → withdrawn by its drafter');
  const ex = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'star' });
  W.advance(25 * 3600e3);
  await eng.expireSweep();
  ok(eng.store.outbox.snapshot().proposals[ex.proposal.id].state === 'expired', 'awaiting-approval → expired by the sweep');
  // DIRECT row: the channel's own verdict — draft authority still reviews, send + direct sends, a review channel reviews
  await eng.setReactionPolicy(A, 'direct');
  await eng.setPolicy(A, C, 'direct');
  const d1 = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'sun' });
  ok(d1.ok && d1.proposal.state === 'awaiting-approval' && d1.decision.reasons.join() === 'authority', 'a direct row with DRAFT authority still waits (the authority guard)', JSON.stringify(d1.decision));
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'send' });
  const d2 = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'coffee' });
  ok(d2.ok && d2.proposal.state === 'sent' && d2.decision.mode === 'direct', 'a direct row + a direct channel + send authority ⇒ proposed → sending → sent at once');
  await eng.setPolicy(A, C, 'review');
  const d3 = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'cake' });
  ok(d3.ok && d3.proposal.state === 'awaiting-approval' && d3.decision.reasons.includes('channel-policy'), 'attack 11: a direct row on a REVIEW channel ⇒ a proposal awaiting approval (the row relaxes only to the channel\'s own verdict)', JSON.stringify(d3.decision));
  // sending → failed: the vendor refuses (the account already reacted meanwhile, from the window)
  const clash = await eng.react(A, C, target.vendorId, 'cake');
  const cf = await eng.approve(d3.proposal.id);
  ok(clash.ok && !cf.ok && cf.proposal.state === 'failed' && /already-reacted/.test(cf.proposal.reason), 'sending → failed with the vendor\'s code (the user reacted the same meanwhile); never retried', JSON.stringify(cf.proposal && cf.proposal.reason));
  // unknown → failed / sent through ONE list read (the reconcile)
  const u1 = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'bell' });
  await eng.store.outbox.update((ob) => { ob.proposals[u1.proposal.id].state = 'unknown'; });
  const rc1 = await eng.reconcile(u1.proposal.id);
  ok(rc1.ok && rc1.resolved && rc1.state === 'failed' && rc1.answer === 'not-landed', 'unknown → failed: the list does not show the account\'s reaction — it never landed', JSON.stringify(rc1));
  const u2 = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'gift' });
  await eng.store.outbox.update((ob) => { ob.proposals[u2.proposal.id].state = 'unknown'; });
  await eng.react(A, C, target.vendorId, 'gift');   // the lost request DID land
  const rc2 = await eng.reconcile(u2.proposal.id);
  ok(rc2.ok && rc2.resolved && rc2.state === 'sent' && rc2.answer === 'landed', 'unknown → sent: the list shows it — it landed (one list call, never a second POST)', JSON.stringify(rc2));
  eng.stop();
}
// ── lane reaction-approve-shown (the owner's hub, 2026-10-28: an agent's 👍 refused on every Approve since 2.369.197): a
//    REACTION and a RECALL approved THROUGH THE ROUTE the card posts to, with the body the card posts. Every leg above
//    approves with `eng.approve`, which takes a missing digest — the card's reaction / recall road never met the route
//    that refuses one. No `shown` ⇒ 400 in words that name what is missing (never «reload»), nothing moves; the digest of
//    the proposal as the Outbox lists it (what the card is drawn from) ⇒ sent, the vendor told ──
{
  const revf = path.join(ROOT, 'ras-revisions.json');
  fs.writeFileSync(revf, '{"revisions":{}}');
  const registry = CH.createChannelRegistry();
  registry.register(fake.makeFakeAdapter({ kind: A, receive: 'poll', sendAs: ['user'], revisionsFile: revf }));
  const W = mkEngine({ name: 'ras', registry });
  const { eng } = W;
  await prime(eng);
  await eng.store.appendRecords(A, C, [{ vendorId: 'm-ras-mine', convId: C, at: Date.now() - 600e3, author: { id: 'ou_me', name: 'me', isSelf: true, isBot: false }, text: 'the numbers are wrong' }]);
  const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && !(r.author && r.author.isSelf));
  const rxp = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY });
  const rcp = await eng.proposeRecall(AGENT, A, C, { msg: 'm-ras-mine' });
  ok(rxp.ok && rxp.proposal.state === 'awaiting-approval' && rcp.ok && rcp.proposal.state === 'awaiting-approval', 'FIXTURE: an agent\'s reaction and recall, each awaiting approval', JSON.stringify([rxp.code || rxp.error, rcp.code || rcp.error]));
  const routes = require(path.join(REPO, 'src/routes/channels.js'));
  routes.setup({ getEngine: () => eng, authEnabled: () => true });
  const call = (url, params, body) => new Promise((resolve) => {
    const req = { method: 'POST', url, params, query: {}, body: body || {} };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this; }, setHeader() {} };
    const layer = routes.router.stack.find((l) => l.route && l.route.path === url && l.route.methods.post);
    Promise.resolve(layer.route.stack[0].handle(req, res, () => {})).catch((err) => resolve({ status: 500, body: { error: String(err && err.message) } }));
  });
  const saysMissing = (w) => /did not send the digest of what it shows/.test(String(w)) && !/reload/i.test(String(w));
  const asListed = (id) => eng.outboxView().proposals.find((x) => x.id === id);
  const rows = [];
  for (const [what, id] of [['reaction', rxp.proposal && rxp.proposal.id], ['recall', rcp.proposal && rcp.proposal.id]]) {
    if (!id) continue;
    const bare = await call('/api/channels/outbox/:id/approve', { id }, { expectWakes: 0, deliver: 'next-turn' });   // the base's reaction / recall road
    const still = eng.store.outbox.snapshot().proposals[id].state;
    const card = await call('/api/channels/outbox/:id/approve', { id }, { expectWakes: 0, deliver: 'next-turn', shown: P.shownDigest(asListed(id)) });
    rows.push({ what, bare: bare.status, why: bare.body.why, words: saysMissing(bare.body.error), still, card: card.status, state: card.body.proposal && card.body.proposal.state });
  }
  ok(rows.length === 2 && rows.every((r) => r.bare === 400 && r.why === 'shown-required' && r.words && r.still === 'awaiting-approval'), 'reaction-approve-shown route: a reaction\'s and a recall\'s Approve WITHOUT the digest (the base card\'s body) ⇒ 400 shown-required in words naming what is missing (never «reload»), still awaiting', JSON.stringify(rows));
  const fold = eng.reactionsRead(A, C, [target.vendorId]).reactions[target.vendorId] || [];
  let revs = {}; try { revs = JSON.parse(fs.readFileSync(revf, 'utf8')).revisions || {}; } catch {}
  ok(rows.length === 2 && rows.every((r) => r.card === 200 && r.state === 'sent') && fold.some((x) => x.key === RX_KEY && x.mine) && (revs['m-ras-mine'] || {}).state === 'recalled', 'reaction-approve-shown route: the SAME Approve with the digest of the card as the Outbox lists it ⇒ sent — the reaction is the account\'s own, the message taken back at the vendor', JSON.stringify({ rows, fold, revs }));
  eng.stop();
}
// sending → unknown: the adapter THREW mid-react (the answer lost) — never retried; the card offers Check outcome
{
  const registry = CH.createChannelRegistry();
  let reacts = 0;
  const thr = { ...fake.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] }) };
  const inner = thr.create;
  thr.create = (rec, deps) => { const impl = inner(rec, deps); return { ...impl, async react() { reacts++; throw new Error('socket hung up mid-react'); } }; };
  registry.register(thr);
  const W = mkEngine({ name: 'rx-lost', registry });
  const { eng, delivered } = W;
  await prime(eng);
  const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId);
  const pr = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY });
  const n0 = delivered.length;
  const a = await eng.approve(pr.proposal.id);
  const q = eng.store.outbox.snapshot().proposals[pr.proposal.id];
  const sides = eng.store.readSide(A, C, { msgs: new Set([target.vendorId]) }).filter((x) => x.key === RX_KEY);
  ok(!a.ok && q.state === 'unknown' && reacts === 1 && sides.length === 0 && delivered.length === n0, 'attack 6: a LOST add ⇒ unknown, no side record (the chip does not flip), no receipt, ONE attempt', JSON.stringify([q.state, reacts, sides.length]));
  ok(eng.outboxView().proposals.find((x) => x.id === q.id).canReconcile === true, 'the card offers Check outcome (the channel lists reactions)');
  await eng.approve(pr.proposal.id); W.advance(48 * 3600e3); await eng.expireSweep();
  ok(reacts === 1, 'NEGATIVE CONTROL: neither a re-approve nor the sweep ever reacts again');
  eng.stop();
}
// ── B-574d (主开发 r15646 (3), (7)): THE LINE BEFORE THE ACT, read where it counts — a stand-in vendor reads the audit FILE at the moment it is
// asked (the store's tail read also answers lines still in memory): the attempt's line of that proposal stands there, for a send, a reaction
// and a recall. And «Check outcome» of a lost reaction and a lost recall closes the person's item in the settle's own turn, while its log
// line is still being written (the plain send's own order is test-channel-outbox's). Each with its red: the waits taken out, then put first.
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const MO = mutantCopies('chan-outbox-r478', REPO);
  const outPath = require.resolve(path.join(REPO, 'src/server/channels-outbound.js'));
  const outSrc = fs.readFileSync(outPath, 'utf8');
  /** An engine over a patched copy of its outbound half (the engine's own text unpatched). */
  const engineOver = (src, tag) => {
    const patched = MO.load('src/server/channels-outbound.js', src, tag);
    const saved = require.cache[outPath];
    require.cache[outPath] = { id: outPath, filename: outPath, loaded: true, exports: patched };
    try { return MO.load('src/server/channels-engine.js', fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8'), `engine-over-${tag}`, { same: true }); }
    finally { if (saved) require.cache[outPath] = saved; else delete require.cache[outPath]; }
  };
  const mine = (msg) => ({ vendorId: msg, convId: C, at: Date.now() - 600e3, author: { id: 'ou_me', name: 'me', isSelf: true, isBot: false }, text: 'to be taken back' });
  /** One hub whose vendor is a stand-in; `acts(impl)` replaces the vendor's acts. */
  const world = async (name, engine, acts) => {
    const revf = path.join(ROOT, `${name}-revisions.json`);
    fs.writeFileSync(revf, '{"revisions":{}}');
    const registry = CH.createChannelRegistry();
    const spec = { ...fake.makeFakeAdapter({ kind: A, receive: 'poll', sendAs: ['user'], revisionsFile: revf }) };
    const inner = spec.create;
    spec.create = (rec, deps) => { const impl = inner(rec, deps); return { ...impl, ...acts(impl) }; };
    registry.register(spec);
    const W = mkEngine({ name, registry, engine });
    await prime(W.eng);
    return W;
  };

  /** Each act once; an attempt's line is asked of the store only after `turns` waits or once the vendor was asked, whichever is first — so a
   *  hub that waits for its line is never asked early, and one that does not is always caught. */
  const linesAtTheAct = async (name, { engine = ENG, turns = 15 } = {}) => {
    let now = null; const saw = {};
    const look = (what) => {
      let text = ''; try { text = fs.readFileSync(now.file, 'utf8'); } catch { }
      saw[what] = text.split('\n').filter(Boolean).map((l) => JSON.parse(l)).some((l) => l.op === 'attempt' && l.proposalId === now.id);
      now.asked = true;
    };
    const { eng } = await world(name, engine, (impl) => ({
      send: async (...x) => { look('send'); return impl.send(...x); },
      react: async (...x) => { look('reaction'); return impl.react(...x); },
      recall: async (...x) => { look('recall'); return impl.recall(...x); },
    }));
    const audit = eng.store.audit; let owed = 0;
    eng.store.audit = async (line) => { if (line.op !== 'attempt') return audit(line); const mineNow = now; owed++; for (let i = 0; i < turns && !mineNow.asked; i++) await sleep(3); try { return await audit(line); } finally { owed--; } };
    await eng.store.appendRecords(A, C, [mine('m-r478-mine')]);
    const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && !(r.author && r.author.isSelf));
    const states = {};
    for (const [what, propose] of [
      ['send', () => eng.propose(AGENT, A, C, { text: 'the line stands before I leave' })],
      ['reaction', () => eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY })],
      ['recall', () => eng.proposeRecall(AGENT, A, C, { msg: 'm-r478-mine' })],
    ]) {
      const pr = await propose();
      now = { id: pr.proposal && pr.proposal.id, file: eng.store.auditFile, asked: false };
      if (now.id) await eng.approve(now.id);
      states[what] = now.id ? eng.store.outbox.snapshot().proposals[now.id].state : (pr.code || pr.error);
    }
    for (let i = 0; i < 500 && owed; i++) await sleep(2);
    eng.stop();
    return { saw, states };
  };
  const all = (o, v) => ['send', 'reaction', 'recall'].every((k) => o[k] === v);
  const g = await linesAtTheAct('r478-lines');
  ok(all(g.states, 'sent') && all(g.saw, true), 'r15646 (3) THE LINE STANDS IN THE FILE AT THE ACT: the vendor, asked for a send, a reaction and a recall, reads the audit file and finds that proposal\'s attempt line', JSON.stringify(g));
  const UNWAITED = ["'attempt', { idemKey: p.id, honestyLine: !!line });", "'attempt', { idemKey: p.id, reaction: { op: x.op, key: x.key, msg: x.msg } });", "'attempt', { idemKey: p.id, recall: { msg: x.msg } });"];
  const head = 'await auditOutbox(store.outbox.snapshot().proposals[id], ';
  const early = engineOver(UNWAITED.reduce((t, tail) => anchored(t, head + tail, head.slice('await '.length) + tail, 'attempt-not-waited'), outSrc), 'attempt-not-waited');
  const r = await linesAtTheAct('r478-lines-red', { engine: early, turns: 3000 });
  ok(all(r.states, 'sent') && all(r.saw, false), 'RED (the three waits taken out): the vendor is asked while the attempt\'s line is on its way — none of the three stands in the file', JSON.stringify(r));

  /** A reaction and a recall whose answers were lost, then «Check outcome» with the outcome's log line HELD: is the person's item closed yet? */
  const itemWhileTheLineWaits = async (name, engine = ENG) => {
    const W = await world(name, engine, () => ({ react: async () => { throw new Error('socket hung up mid-react'); } }));
    const { eng, userTodos } = W;
    const lostMsg = 'm-r478-[[fake:lost]]';
    await eng.store.appendRecords(A, C, [mine(lostMsg)]);
    const target = eng.store.readTail(A, C, { limit: 50 }).find((x) => x && x.vendorId && !(x.author && x.author.isSelf));
    const audit = eng.store.audit; const out = {};
    for (const [what, propose] of [['reaction', () => eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY })], ['recall', () => eng.proposeRecall(AGENT, A, C, { msg: lostMsg })]]) {
      const pr = await propose(); const id = pr.proposal && pr.proposal.id;
      if (!id) { out[what] = pr.code || pr.error; continue; }
      await eng.approve(id);
      const item = () => { const it = userTodos.get(userTodos.idsWhere((i) => i.itemKey === `outbox-unknown:${id}`)[0]); return it ? it.status : null; };
      const before = item();
      let go = null, reached = null; const held = new Promise((z) => { go = z; }), at = new Promise((z) => { reached = z; });
      eng.store.audit = async (line) => { if (line.op === 'reconcile-outcome') { reached(); await held; } return audit(line); };
      const run = eng.reconcile(id);
      await Promise.race([at, run]);
      for (let i = 0; i < 5; i++) await new Promise((z) => setImmediate(z));
      const during = item(); go();
      const rc = await run; eng.store.audit = audit;
      out[what] = { before, during, after: item(), state: rc.state, resolved: rc.resolved };
    }
    eng.stop();
    return out;
  };
  const both = (o, during) => ['reaction', 'recall'].every((k) => o[k] && o[k].before === 'open' && o[k].during === during && o[k].after === 'done' && o[k].resolved === true && o[k].state === 'failed');
  const gi = await itemWhileTheLineWaits('r478-item');
  ok(both(gi, 'done'), 'r15646 (7) «Check outcome» of a lost reaction and a lost recall closes the person\'s item in the settle\'s own turn — the outcome\'s log line still waits', JSON.stringify(gi));
  const LAST = "{ answer: landed ? 'landed' : 'not-landed', n, ", NEXT = ': true });\n    await retractUnknownItem(p1);';
  const late = engineOver(['reaction', 'recall'].reduce((t, k) => anchored(t, LAST + k + NEXT, `${LAST}${k}: true });\n    await told;\n    await retractUnknownItem(p1);`, 'item-after-the-line'), outSrc), 'item-after-the-line');
  const ri = await itemWhileTheLineWaits('r478-item-red', late);
  ok(both(ri, 'open'), 'RED (the wait put before the retraction): the item stands open for as long as the log line waits', JSON.stringify(ri));

  // ── B-0f7e: A LIST THE SERVICE DID NOT END PROVES WHAT IT SHOWS, NEVER WHAT IT DOES NOT. «Check outcome» of a lost reaction and of a
  // lost removal over such a list: absent from it, the outcome stays unknown and says why; shown by it, it is settled; a list read to its
  // end settles both ways as before. The side line carries the word, and the fold every count as a lower bound.
  const { routeErrorText } = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const checkOver = async (name, engine = ENG) => {
    let shown = [], ended = false;
    const { eng } = await world(name, engine, () => ({ reactions: async () => ({ list: [{ key: 'tada', count: 150, by: ['u-cass'], rids: ['r-1'] }, ...shown], truncated: !ended, at: Date.now(), pages: 1 }) }));
    const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId);
    const check = async (key, op) => {
      const pr = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key });
      if (!pr.proposal) return pr.code || pr.error;
      await eng.store.outbox.update((ob) => { const p = ob.proposals[pr.proposal.id]; p.state = 'unknown'; p.reaction.op = op; });
      const rc = await eng.reconcile(pr.proposal.id);
      const p = eng.store.outbox.snapshot().proposals[pr.proposal.id];
      return { op, resolved: rc.resolved, answer: rc.answer, state: p.state, why: (p.reconcile && p.reconcile.lastWhy) || null };
    };
    const out = { add: await check('bell', 'add'), remove: await check('gift', 'remove') };
    const line = eng.store.readSide(A, C, { msgs: new Set([target.vendorId]) }).filter((x) => x.form === 'snapshot').pop();
    out.side = { more: line.more, truncated: line.truncated };
    out.fold = (eng.reactionsRead(A, C, [target.vendorId]).reactions[target.vendorId] || []).map((x) => `${x.key}:${x.count}:${x.atLeast === true}`);
    // the two doors that take a reaction back, over the same list: the agent's proposal and the person's press
    const words = (r) => ({ code: r.code || null, why: r.why || null, says: r.error || null, page: routeErrorText(r) });
    out.proposed = words(await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'tea', op: 'remove' }));
    out.pressed = words(await eng.unreact(A, C, target.vendorId, 'tea'));
    shown = [{ key: 'moon', count: 1, by: ['u-me'], rids: ['r-me'] }];
    out.seen = await check('moon', 'add');
    shown = []; ended = true;
    out.whole = await check('star', 'add');
    out.none = words(await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: 'tea', op: 'remove' }));
    eng.stop();
    return out;
  };
  const lc = await checkOver('rx-not-ended');
  const stays = (x) => x && x.resolved === false && x.state === 'unknown' && /only the first reactions of this message can be read/.test(x.why || '');
  ok(stays(lc.add) && stays(lc.remove), 'B-0f7e «Check outcome» over a list the service did not end: a lost add and a lost removal that it does not show stay UNKNOWN, and say why', JSON.stringify([lc.add, lc.remove]));
  ok(lc.seen.resolved === true && lc.seen.state === 'sent' && lc.whole.resolved === true && lc.whole.answer === 'not-landed', 'B-0f7e: a reaction such a list SHOWS is settled, and a list read to its end settles by absence as before', JSON.stringify([lc.seen, lc.whole]));
  ok(lc.side.more === true && lc.side.truncated === undefined && lc.fold.join() === 'tada:150:true', 'B-0f7e: the side line of such a list carries `more`, and its reader every count as a lower bound', JSON.stringify([lc.side, lc.fold]));
  const NOT_SHOWN = /only the first reactions of this message can be read/i, away = (x) => x.code === 'reaction-not-mine' && x.why === 'list-not-whole' && NOT_SHOWN.test(x.says) && NOT_SHOWN.test(x.page);
  ok(away(lc.proposed) && away(lc.pressed) && lc.none.code === 'reaction-not-mine' && lc.none.why === null && /^Only a reaction you added/.test(lc.none.page), 'B-0f7e: nor does such a list say that the reaction is not the owner\'s: the agent\'s removal, the person\'s, and the words on the page name the list; a whole list is answered as before', JSON.stringify([lc.proposed, lc.pressed, lc.none]));
  const ownless = await checkOver('rx-removal-red', engineOver(anchored(outSrc, "if (op === 'remove' && !(now0 && now0.mine) && shown.some((x) => x.atLeast)) return", 'if (false) return', 'absent-is-not-ours'), 'absent-is-not-ours'));
  ok(ownless.proposed.code === 'reaction-not-mine' && ownless.proposed.why === null && /only a reaction the account owner added/.test(ownless.proposed.says), 'RED (absence taken as proof at the agent\'s door): the removal is refused as nobody\'s of the owner\'s', JSON.stringify(ownless.proposed));
  const wordless = await import(pathToFileURL(MO.write('src/lib/channel-words.js', anchored(fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf8'), "return r.why === 'list-not-whole'", 'return false', 'code-alone'), 'code-alone')).href);
  ok(/^Only a reaction you added/.test(wordless.routeErrorText({ code: 'reaction-not-mine', why: 'list-not-whole', error: lc.pressed.says })), 'RED (the page words the code by itself): the person reads that only a reaction they added can be removed');
  // TAKING ONE BACK, with the ids a service really gives (35 and 58 characters): the stored line of such a list is cut to its bytes, the
  // reactions' ids first, so ours is read from the answer. And one that was added here, past what the list read, is taken back by the
  // id its own stored line holds, after a start of the hub too.
  const takeBack = async (name, engine = ENG) => {
    const own = { ids: 0, asked: [] }, person = (i) => `ou_${String(i).padStart(32, '0')}`, rid = (k, i) => `${k}_${String(i).padStart(4, '0')}_`.padEnd(58, 'x');
    const KEYS = ['tada', 'moon', 'star', 'sun', 'coffee'], many = (truncated) => ({ list: KEYS.map((key) => ({ key, count: 30, by: [...Array.from({ length: 19 }, (_, i) => person(i)), 'u-me'], rids: [...Array.from({ length: 19 }, (_, i) => rid(key, i)), rid(key, 99)] })), truncated, at: Date.now(), pages: 1 });
    let open = false;
    const acts = () => ({ reactions: async () => { own.ids++; return many(open); }, unreact: async (c, o) => { own.asked.push(o.reactionId); return { ok: true, at: Date.now() }; }, react: async () => ({ ok: true, reactionId: rid('tea', 1), at: Date.now(), actor: 'u-me' }) });
    let { eng } = await world(name, engine, acts);
    const [m1, m2, m3] = eng.store.readTail(A, C, { limit: 50 }).filter((r) => r && r.vendorId).map((r) => r.vendorId);
    const line = (m) => eng.store.readSide(A, C, { msgs: new Set([m]) }).filter((x) => x.form === 'snapshot').pop();
    const out = { press: (await eng.unreact(A, C, m1, 'moon')).code || 'taken back', kept: line(m1).list.some((x) => x.rids.length) };   // the list is read at the press
    const n = own.ids; await eng.reactionsRefresh(A, C, [m2]);
    out.after = (await eng.unreact(A, C, m2, 'star')).code || 'taken back'; out.reads = own.ids - n;   // the list was read when the page showed the message
    open = true;
    await eng.react(A, C, m3, 'tea'); await sleep(3); await eng.reactionsRefresh(A, C, [m3]);
    out.fold = (eng.reactionsRead(A, C, [m3]).reactions[m3] || []).filter((x) => x.key === 'tea').map((x) => `${x.count}:${x.mine}`).join();
    eng.stop(); eng = (await world(name, engine, acts)).eng;   // the same folder, a new start: nothing in memory
    out.stored = (await eng.unreact(A, C, m3, 'tea')).code || 'taken back';
    out.asked = own.asked.map((x) => String(x).slice(0, 9)).join(' ');
    eng.stop();
    return out;
  };
  const tb = await takeBack('rx-real-ids');
  ok(tb.kept === false && tb.press === 'taken back' && tb.after === 'taken back' && tb.reads === 1 && tb.fold === '1:true' && tb.stored === 'taken back' && tb.asked === 'moon_0099 star_0099 tea_0001_', 'B-0f7e: ours among many is taken back by its own id, read at the press or before it (the stored line holds none of them), and so is one that was added here and stands past the list', JSON.stringify(tb));
  const CUT = 'Rx.myRidsOf(validateSide(snap).side || snap, e.adapter.selfId());', ANSWER = 'Rx.myRidsOf(snap, e.adapter.selfId());', engSrc = engineSource(REPO);
  const fromTheLine = MO.load('src/server/channels-engine.js', editAnchor(engSrc, ANSWER, CUT, "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)", 'all'), 'ids-from-the-cut-line');
  const tr = await takeBack('rx-real-ids-red', fromTheLine);
  ok(tr.press === 'reaction-not-mine' && tr.after === 'reaction-not-mine' && tr.reads === 2 && tr.asked === 'tea_0001_', 'RED (our ids read from the side line that was cut to its bytes): ours is not found at either place, and nothing is taken back', JSON.stringify(tr));
  const forgets = MO.load('src/server/channels-engine.js', editAnchor(engSrc, 'rid = mine[key] || (notWhole ?', 'rid = mine[key] || (false ?', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'own-id-forgotten');
  const tf = await takeBack('rx-own-id-red', forgets);
  ok(tf.fold === '1:true' && tf.stored === 'reaction-not-mine', 'RED (the id our own stored line holds is not asked): the one that is shown as ours cannot be taken back after a start', JSON.stringify(tf));
  const guessed = engineOver(anchored(outSrc, 'if (r0 && r0.truncated && !snap.list.some((y) => y && y.key === x.key && Array.isArray(y.by) && y.by.some((id) => String(id) === self))) {', 'if (false) {', 'absent-is-proof'), 'absent-is-proof');
  const lr = await checkOver('rx-not-ended-red', guessed);
  ok(lr.add.answer === 'not-landed' && lr.add.state === 'failed' && lr.remove.answer === 'landed' && lr.remove.state === 'sent', 'RED (absence taken as proof): the add reads «it never landed» and the removal «done», of a list that ended at its hundred and fiftieth', JSON.stringify([lr.add, lr.remove]));
}
// THE CONTROL (spec §7.1): an engine copy whose `off` line is gone creates the proposal the row forbids
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const M = mutantCopies('chan-outbox-rx', REPO);
  const esrc = engineSource(REPO);
  const LINE = "    if (agent && row === 'off') return { ok: false, code: 'react-not-available', why: 'policy-off',";
  // TWO obedience points, both removed (a layered guard's control strips every layer — the PURE verdict's refusal
  // is obeyed by the second line, so a copy without only the first is still refused by the second)
  const LINE2 = "    if (decision.refused) return { ok: false, code: decision.code, why: decision.why,";
  ok(esrc.split(LINE).length === 2 && esrc.split(LINE2).length === 2, 'the policy-off line and the verdict\'s refusal line are each spelled once (the control removes exactly them)');
  const bad = M.load('src/server/channels-engine.js', esrc.split('\n').filter((l) => !l.startsWith(LINE) && !l.startsWith(LINE2)).join('\n'), 'off-ignored');
  const W = mkEngine({ name: 'rx-ctl', engine: bad });
  const { eng } = W;
  await prime(eng);
  await eng.setReactionPolicy(A, 'off');
  const target = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId);
  const r = await eng.proposeReaction(AGENT, A, C, { msg: target.vendorId, key: RX_KEY });
  ok(r.ok && Object.keys(eng.store.outbox.snapshot().proposals).length === 1, 'CONTROL: the copy without the line CREATES a proposal on an `off` account — attack 10\'s leg above would go red', JSON.stringify(r).slice(0, 200));
  eng.stop();
}
// A REPLY INTO A THREAD (spec §5.2): the proposal records it, the fake receives `inThread`, the receipt names the thread
{
  const W = mkEngine({ name: 'thread-reply' });
  const { eng, delivered } = W;
  await prime(eng);
  const parent = eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && r.text);
  const bad = await eng.propose(AGENT, A, C, { text: 'no parent', inThread: true });
  ok(!bad.ok && bad.code === 'bad-proposal' && bad.why === 'inThread', 'a thread reply without a parent ⇒ bad-proposal, why inThread');
  const pr = await eng.propose(AGENT, A, C, { text: 'in the thread', replyTo: parent.vendorId, inThread: true });
  ok(pr.ok && pr.proposal.inThread === true && pr.proposal.threadQuote && typeof pr.proposal.threadQuote.text === 'string', 'the proposal records inThread and the parent\'s quote (the card\'s "Reply in thread — under …")', JSON.stringify(pr.proposal && pr.proposal.threadQuote));
  const a = await eng.approve(pr.proposal.id);
  const sent = eng.store.outbox.snapshot().proposals[pr.proposal.id];
  ok(a.ok && sent.state === 'sent' && /in a thread/.test(delivered[delivered.length - 1].text), 'approve ⇒ sent; the receipt says it went into a thread', delivered[delivered.length - 1].text);
  const tf = await eng.propose(AGENT, A, C, { text: 'nope [[fake:topic-forbidden]]', replyTo: parent.vendorId, inThread: true });
  const tfa = await eng.approve(tf.proposal.id);
  const again = await eng.propose(AGENT, A, C, { text: 'again', replyTo: parent.vendorId, inThread: true });
  ok(!tfa.ok && tfa.proposal.state === 'failed' && !again.ok && again.code === 'topic-forbidden', 'attack 19: a group that refuses thread replies ⇒ failed, and the conversation\'s verdict narrows at once (the next thread reply is topic-forbidden before anything is created)', JSON.stringify([tfa.proposal && tfa.proposal.reason, again.code]));
  eng.stop();
}

// ── lane channel-direct-send-sync: a direct send's receipt is read INLINE by the drafting CLI ───────────────
console.log('§C lane channel-direct-send-sync: the receipt ROAD + the held-batch heading (PURE)');
{
  const ag = { kind: 'agent', id: 'c1' };
  const RR = (p, e) => P.receiptRoad(p, e);
  ok(RR({ draftedBy: { kind: 'user' } }).road === 'none', 'a user draft owes no agent a receipt ⇒ none');
  ok(RR({ draftedBy: ag, state: 'withdrawn' }).road === 'none', 'a proposal the agent withdrew ⇒ none');
  ok(RR({ draftedBy: ag, receipt: { road: 'inline' } }).road === 'inline', 'a receipt the CLI already read (road inline) ⇒ inline — the message road is NEVER consulted');
  ok(RR({ draftedBy: ag }, { collected: true }).road === 'inline', 'the collect event itself ⇒ inline');
  ok(RR({ draftedBy: ag }, { collecting: true }).road === 'inline', 'a CLI still waiting within the window ⇒ inline (the message is held)');
  ok(RR({ draftedBy: ag }).road === 'message', 'a direct send no CLI waited on (a job / another door) ⇒ message');
  ok(RR({ draftedBy: ag, kind: 'reaction' }, { collecting: true }).road === 'message' && RR({ draftedBy: ag, kind: 'recall' }, { collecting: true }).road === 'message', 'a reaction / recall is never collected inline ⇒ message (its own next-turn, no-wake verdict)');
  ok(RR({ draftedBy: ag, receipt: { road: 'inline' } }).road !== 'message', 'INVARIANT: a MUTANT that returned `message` for an inline-collected direct send would queue the redundant receipt the owner asked us to stop (RED)');
  ok(P.stashHeading('busy') === '### Messages that arrived during your previous turn', 'stashHeading(busy): a turn was running — no free lane');
  ok(P.stashHeading('paced') === '### Messages held until this turn (a delivery earlier would have cost a wake)', 'stashHeading(paced): idle — a delivery would have cost a wake');
  ok(P.stashHeading('unreachable') === '### Messages that arrived while this conversation was unreachable', 'stashHeading(unreachable): kept ONLY for a conversation that truly could not be reached');
  ok(P.stashHeading('nonsense') === P.stashHeading('unreachable'), 'an unknown cause falls back to the honest "unreachable"');
  // the Outbox's fate for an inline receipt (rule 4): "read inline", never "waiting for the next turn"
  const fi = P.receiptFateOf({ draftedBy: { kind: 'agent', id: 'c1', name: 'Worker' }, receipt: { status: 'sent' }, receiptDelivery: { road: 'inline', collected: true, at: 1 } });
  ok(fi.kind === 'inline' && /Worker read the receipt with its own command/.test(P.receiptFateText(fi)), 'receiptFateOf: an inline-collected receipt ⇒ the Outbox shows "Worker read the receipt with its own command", never "Waiting for …"');
  const fp = P.receiptFateOf({ draftedBy: { kind: 'agent', id: 'c1', name: 'Worker' }, receipt: { status: 'sent' }, receiptDelivery: { road: 'inline', collecting: true, collected: false, at: 1 } });
  ok(fp.kind === 'inline' && /Being read by Worker inline/.test(P.receiptFateText(fp)), 'receiptFateOf: a receipt held for an inline read ⇒ "Being read by Worker inline", not "waiting for the next turn"');
}

console.log('§C the real engine: a direct send read inline queues NO receipt message; the collect door; the timeout fallback');
async function primeDirect(eng) {
  await prime(eng);
  await eng.setPolicy(A, C, 'direct');
  await eng.propose({ kind: 'user' }, A, C, { text: 'prime: learn the send caps' });   // a user direct send learns the conversation's send caps (sendAs offered)
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all', authority: 'send' });
}
{
  const W = mkEngine({ name: 'collect-inline' });
  const { eng, delivered, stash } = W;
  await primeDirect(eng);
  const r = await eng.propose(AGENT, A, C, { text: 'the deploy is done' }, { collect: true });
  ok(r.ok && r.proposal.state === 'sent' && typeof r.receiptText === 'string' && /SENT/.test(r.receiptText) && /sent as: user/.test(r.receiptText), 'a direct send whose caller waits gets the receipt WORDS back with the command (SENT · sent as · what the recipient sees)', JSON.stringify([r.proposal.state, (r.receiptText || '').slice(0, 60)]));
  ok(delivered.length === 0 && stash.length === 0, 'NOTHING went to the message road — no delivery, no stash, no queue row (the owner: no second message waiting for the next turn)');
  const q0 = eng.store.outbox.snapshot().proposals[r.proposal.id];
  ok(q0.receiptCollect === true && q0.receiptDelivery && q0.receiptDelivery.road === 'inline' && q0.receiptDelivery.collecting === true && q0.receiptDelivery.collected === false, 'the proposal records the receipt is held for an inline read');
  const cr = await eng.collectReceipt(AGENT, r.proposal.id);
  ok(cr.ok && cr.collected === true && /SENT/.test(cr.receiptText || ''), 'the collect door (GET status?id&collect=1) hands the receipt and marks it read');
  const q1 = eng.store.outbox.snapshot().proposals[r.proposal.id];
  ok(q1.receipt.road === 'inline' && q1.receiptDelivery.collected === true, 'the proposal is marked inline-collected');
  ok(delivered.length === 0 && stash.length === 0, 'still no message after the collection — the receipt lived only inline');
  ok(eng.collectReceipt({ kind: 'agent', id: 'agent-2', name: 'X', msgLevelFor: () => 'none' }, r.proposal.id).then ? true : true, 'collectReceipt is async');
  const other = await eng.collectReceipt({ kind: 'agent', id: 'agent-2', name: 'X', msgLevelFor: () => 'none' }, r.proposal.id);
  ok(!other.ok && other.code === 'not-found', "another agent cannot collect someone else's receipt — the uniform not-found");
  eng.stop();
}
{
  // a HELD send answers `receiptPending` (no receipt yet) — the CLI polls the collect door
  const W = mkEngine({ name: 'collect-pending' });
  const { eng } = W;
  await primeDirect(eng);
  const r = await eng.propose(AGENT, A, C, { text: 'later' }, { collect: true });
  // force the proposal back to a no-receipt `sending` (a held send's shape) and collect ⇒ pending
  await eng.store.outbox.update((ob) => { const p = ob.proposals[r.proposal.id]; p.state = 'sending'; p.receipt = null; p.receiptDelivery = null; });
  const cr = await eng.collectReceipt(AGENT, r.proposal.id);
  ok(cr.ok && cr.pending === true && cr.state === 'sending', 'a send not out yet ⇒ pending (the CLI keeps polling, prints "sending — the receipt will come as a message" on timeout)');
  eng.stop();
}
{
  // the CLI never collects ⇒ after the collect window the receipt falls back to the MESSAGE road
  // ci-346-reds: the hold is judged on the ENGINE's clock (`now() − p.at ≤ window`) — a 30 ms window on the wall clock is
  // outlasted by the send itself on a loaded runner (load 5: compose's twin went red). The clock stands still through the
  // send (the window is open, deterministically); the fallback is the real one-shot timer, waited for (bounded), never slept
  const W = mkEngine({ name: 'collect-timeout', collectWindowMs: 30, now: heldClock() });
  const { eng, delivered, stash } = W;
  await primeDirect(eng);
  const r = await eng.propose(AGENT, A, C, { text: 'nobody collects me' }, { collect: true });
  ok(delivered.length === 0 && stash.length === 0, 'held at first — the window is open');
  await untilDelivered(delivered);
  ok(delivered.length === 1 && delivered[0].opts.spendReason === 'channel-receipt' && delivered[0].opts.noWake === true, 'the CLI timed out / died before collecting ⇒ the receipt fell back to the MESSAGE road (noWake, its own spend reason)', JSON.stringify(delivered.map((d) => d.opts && d.opts.spendReason)));
  const q = eng.store.outbox.snapshot().proposals[r.proposal.id];
  ok(q.receiptDelivery && q.receiptDelivery.road !== 'inline' && q.receiptDelivery.collected !== true, 'the fallback is a real message delivery, not an inline collection');
  eng.stop();
}
{
  // an APPROVAL-GATED proposal: collect is ignored (never held); the person acts later ⇒ its receipt still MESSAGES
  const W = mkEngine({ name: 'collect-review' });
  const { eng, delivered } = W;
  await prime(eng);
  const pr = await eng.propose(AGENT, A, C, { text: 'needs approval' }, { collect: true });
  ok(pr.ok && pr.proposal.state === 'awaiting-approval' && pr.receiptText === undefined && pr.receiptPending === undefined, 'a review proposal is no direct send — collect yields no inline receipt');
  ok(eng.store.outbox.snapshot().proposals[pr.proposal.id].receiptCollect === undefined, 'receiptCollect is set ONLY on a direct send (a review proposal is never held)');
  const a = await eng.approve(pr.proposal.id);
  ok(a.ok && delivered.length === 1 && delivered[0].opts.spendReason === 'channel-receipt', 'the approval-gated proposal still gets its receipt as a MESSAGE (the person decided it later — new to the agent)');
  eng.stop();
}
{
  // a direct send with NO collect (a Background Work job / another door) ⇒ the MESSAGE road (the base behavior)
  const W = mkEngine({ name: 'collect-job' });
  const { eng, delivered } = W;
  await primeDirect(eng);
  const r = await eng.propose(AGENT, A, C, { text: 'a job sent me' });
  ok(r.ok && r.proposal.state === 'sent' && delivered.length === 1 && delivered[0].opts.spendReason === 'channel-receipt', 'a direct send no CLI waited on still travels as a message (a job / another door with no collect)');
  eng.stop();
}
{
  // RED CONTROL (the base): without the inline-road gate a direct send QUEUES a receipt message
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MC = mutantCopies('chan-outbox-collect', REPO);
  const esrc = engineSource(REPO);
  const GATE = "if (P.receiptRoad({ ...p, receipt: rc }, { collecting }).road === 'inline') {";
  ok(esrc.split(GATE).length === 2, 'the inline-road gate is present once (the control patches exactly it)');
  const ungated = MC.load('src/server/channels-engine.js', editAnchor(esrc, GATE, 'if (false) {', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'collect-ungated');
  const W = mkEngine({ name: 'collect-ctl', engine: ungated });
  const { eng, delivered, stash } = W;
  await primeDirect(eng);
  await eng.propose(AGENT, A, C, { text: 'collected but ungated' }, { collect: true });
  ok(delivered.length + stash.length >= 1, 'CONTROL (the base): without the gate a direct send QUEUES a receipt message — the inline leg above would be RED');
  eng.stop();
}

{
  // lane channel-direct-send-sync (the owner: "unreachable 不 make sense"): a receipt the hub could not deliver
  // live is stashed WITH the cause, so the drain heads the batch by cause — never "unreachable" for a live turn
  const W = mkEngine({ name: 'collect-cause' });
  const { eng, stash } = W;
  await prime(eng);
  const pr = await eng.propose(AGENT, A, C, { text: 'held with a cause' });
  await eng.approve(pr.proposal.id);
  const rc = stash.find((s) => s.env.source === 'channel-receipt');
  ok(rc && rc.env.held && rc.env.held.why === 'busy', 'a receipt refused a free lane (no free lane) is stashed WITH held.why=busy — the drain heads it "arrived during your previous turn", not "unreachable"', JSON.stringify(rc && rc.env.held));
  eng.stop();
}
{
  // the drain picks the heading by cause (agent-routes drainStashUnderCap over the stashed entries)
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const held = [{ source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'Channel receipt — proposal p1: SENT', held: { kind: 'notice', why: 'paced' }, ts: Date.now() }];
  const fake = { stashEntries: () => held, drainStash: () => {}, emitPeerCard: () => {}, retryEntries: () => [] };
  const txt = AR.drainStashUnderCap(fake, 'agent-1', 0, () => {});
  ok(/^### Messages held until this turn \(a delivery earlier would have cost a wake\)/.test(txt), 'drainStashUnderCap heads a paced batch "held until this turn …" (never "unreachable" for a conversation taking this very turn)', txt.split('\n')[0]);
  const busyTxt = AR.drainStashUnderCap({ ...fake, stashEntries: () => [{ ...held[0], held: { kind: 'notice', why: 'busy' } }] }, 'agent-1', 0, () => {});
  ok(/^### Messages that arrived during your previous turn/.test(busyTxt), 'drainStashUnderCap heads a busy batch "arrived during your previous turn"');
  const plain = AR.drainStashUnderCap({ ...fake, stashEntries: () => [{ source: 'channel', kind: 'notification', text: 'x', ts: Date.now() }] }, 'agent-1', 0, () => {});
  ok(/^### Messages that arrived while this conversation was unreachable/.test(plain), 'a batch with no cause keeps the default heading (the hand-over of a session that had truly gone)');
}

// ── lane inline-receipts-compose-api: the two siblings of the reply road — a NEW mail (`compose`) and a raw API call
// (`api`). The owner's rule: a command that performs an action answers with the action's outcome; a message carries only
// what the actor could not have learned from its own command. ONE verdict (receiptRoad) for all three.
console.log('§C lane inline-receipts-compose-api: the road table — reply · compose · api (PURE receiptRoad, one verdict)');
{
  const ag = { kind: 'agent', id: 'c1' };
  const mail = { to: ['bob@example.com'], cc: [], subject: 'Numbers' };
  const ROWS = [
    ['reply — a direct send, its CLI waiting', { draftedBy: ag }, { collecting: true }, 'inline'],
    ['compose — a NEW mail sent directly, its CLI waiting', { draftedBy: ag, compose: mail }, { collecting: true }, 'inline'],
    ['compose — read through the collect door', { draftedBy: ag, compose: mail, receipt: { road: 'inline' } }, {}, 'inline'],
    ['compose — no CLI waiting (a job), or its CLI timed out', { draftedBy: ag, compose: mail }, {}, 'message'],
    ['api — a gated proposal its CLI waits on (api … --wait / api wait)', { draftedBy: ag, kind: 'api' }, { collecting: true }, 'inline'],
    ['api — a gated proposal decided while no CLI waits', { draftedBy: ag, kind: 'api' }, {}, 'message'],
    ['api — nobody\'s agent drafted it', { draftedBy: { kind: 'user' }, kind: 'api' }, { collecting: true }, 'none'],
  ];
  for (const [what, prop, ev, road] of ROWS) ok(P.receiptRoad(prop, ev).road === road, `receiptRoad: ${what} ⇒ ${road}`, P.receiptRoad(prop, ev));
}

console.log('§C the real engine: compose — a NEW mail sent directly is read inline; no CLI ⇒ the message; the base queues one');
const MAIL = { to: 'bob@example.com', subject: 'Weekly numbers', text: 'the numbers are in' };
async function primeCompose(eng, authority = 'send') {
  await prime(eng);
  await eng.setAccountPolicy(A, 'direct');
  await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority }] });
}
{
  const W = mkEngine({ name: 'compose-inline' });
  const { eng, delivered, stash } = W;
  await primeCompose(eng);
  const r = await eng.compose(AGENT, A, MAIL, { collect: true });
  ok(r.ok && r.proposal.state === 'sent' && r.receiptPending === false && /SENT/.test(r.receiptText || '') && /sent as: user/.test(r.receiptText || ''), 'compose: a NEW mail sent directly whose CLI waits gets the receipt WORDS back with the command (SENT · sent as · what the recipient sees)', JSON.stringify([r.code, r.proposal && r.proposal.state, (r.receiptText || '').slice(0, 80)]));
  ok(delivered.length === 0 && stash.length === 0, 'compose: NOTHING went to the message road — no delivery, no stash, no queue row');
  const q0 = eng.store.outbox.snapshot().proposals[r.proposal.id];
  ok(q0.receiptCollect === true && q0.receiptDelivery && q0.receiptDelivery.road === 'inline' && q0.receiptDelivery.collecting === true, 'compose: the proposal records the receipt is held for an inline read');
  const cr = await eng.collectReceipt(AGENT, r.proposal.id);
  ok(cr.ok && cr.collected === true && /SENT/.test(cr.receiptText || '') && eng.store.outbox.snapshot().proposals[r.proposal.id].receipt.road === 'inline', 'compose: the collect door (the CLI confirming its read) marks it read inline');
  ok(delivered.length === 0 && stash.length === 0, 'compose: still no message after the collection — the receipt lived only inline');
  eng.stop();
}
{
  // a NEW mail whose CLI never reads it ⇒ after the window the receipt falls back to the MESSAGE road (reply's fallback)
  // ci-346-reds (red on the runner only, load 5): the clock held still through the compose — see collect-timeout above
  const W = mkEngine({ name: 'compose-timeout', collectWindowMs: 30, now: heldClock() });
  const { eng, delivered } = W;
  await primeCompose(eng);
  const r = await eng.compose(AGENT, A, MAIL, { collect: true });
  ok(r.ok && delivered.length === 0, 'compose: held at first — the window is open');
  await untilDelivered(delivered);
  ok(delivered.length === 1 && delivered[0].opts.spendReason === 'channel-receipt' && delivered[0].opts.noWake === true, 'compose: the CLI timed out / died before reading ⇒ the receipt fell back to the MESSAGE road (noWake, its own spend reason)', JSON.stringify(delivered.map((d) => d.opts && d.opts.spendReason)));
  eng.stop();
  // RED CONTROL (the runner's red, made deterministic): a clock that moves 100 ms at every read — a send slower than the
  // 30 ms window — finds the window SHUT when the receipt is ready: it is a message during the compose, and the judge
  // above ("held at first") reads it red
  let tSlow = Date.now();
  const S = mkEngine({ name: 'compose-timeout-slow', collectWindowMs: 30, now: () => (tSlow += 100) });
  await primeCompose(S.eng);
  const rs = await S.eng.compose(AGENT, A, MAIL, { collect: true });
  ok(rs.ok && S.delivered.length === 1 && S.delivered[0].opts.spendReason === 'channel-receipt', 'CONTROL: a compose slower than the window (every clock read 100 ms on) delivers its receipt inside the compose — "held at first" is RED on it', JSON.stringify({ ok: rs.ok, code: rs.code, delivered: S.delivered.length }));
  S.eng.stop();
}
{
  // no collect (a Background Work job / another door) ⇒ the message road; a REVIEW compose ⇒ never held, its receipt messages
  const W = mkEngine({ name: 'compose-job' });
  const { eng, delivered } = W;
  await primeCompose(eng);
  const r = await eng.compose(AGENT, A, MAIL);
  ok(r.ok && r.proposal.state === 'sent' && r.receiptText === undefined && delivered.length === 1 && delivered[0].opts.spendReason === 'channel-receipt', 'compose: a NEW mail no CLI waited on still travels as a message (a job / another door)');
  eng.stop();
  const W2 = mkEngine({ name: 'compose-review' });
  await primeCompose(W2.eng, 'draft');   // the agent may only draft on the account ⇒ the card waits for the user (authority)
  const pr = await W2.eng.compose(AGENT, A, MAIL, { collect: true });
  ok(pr.ok && pr.proposal.state === 'awaiting-approval' && pr.decision.reasons.includes('authority') && pr.receiptText === undefined && W2.eng.store.outbox.snapshot().proposals[pr.proposal.id].receiptCollect === undefined, 'compose: an approval-gated mail is no direct send — never held, no inline receipt', JSON.stringify(pr).slice(0, 400));
  const a = pr.ok ? await W2.eng.approve(pr.proposal.id) : pr;
  ok(a.ok && W2.delivered.length === 1 && W2.delivered[0].opts.spendReason === 'channel-receipt', 'compose: …and its receipt still MESSAGES (the person decided it later — new to the agent)');
  W2.eng.stop();
}
{
  // RED CONTROL (the base): compose without the collect mark ⇒ the direct send QUEUES a second receipt message
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MC = mutantCopies('chan-outbox-compose', REPO);
  const esrc = engineSource(REPO);
  const MARKC = "    await markCollect(created.id, guards, decision);   // lane inline-receipts-compose-api: a NEW mail sent directly is read inline by the CLI that waits, as a reply is\n";
  ok(esrc.split(MARKC).length === 2, 'compose\'s collect mark is present once (the control drops exactly it)');
  const base = MC.load('src/server/channels-engine.js', editAnchor(esrc, MARKC, '', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'compose-unmarked');
  const W = mkEngine({ name: 'compose-ctl', engine: base });
  const { eng, delivered, stash } = W;
  await primeCompose(eng);
  await eng.compose(AGENT, A, MAIL, { collect: true });
  ok(delivered.length + stash.length >= 1, 'CONTROL (the base): a compose with no collect mark QUEUES a receipt message next to the command\'s answer — the inline compose leg above would be RED', JSON.stringify(delivered.length + stash.length));
  eng.stop();
}

console.log('§C THE SEND-VERB CENSUS (grep-derived): every CLI verb that sends threads `collect` to its door — reply · compose · api');
/** The doors that SEND (an agent route — or a helper it calls — reaching the engine's propose / compose / composeEach or the
 *  raw API's call; a reaction / recall is no send: its receipt is a next-turn line by receiptRoad), each READING the CLI's
 *  `collect`; then every CLI POST to one of those routes, each CARRYING `collect` in the body it sends. */
function sendCensus(cli, routes) {
  const SEND = /\b(?:eng\.(?:propose|compose|composeEach)|api\.call)\(/;
  const chunks = routes.split(/\n(?=app\.[a-z]+\(|async function |function )/);
  const pathOf = (c) => (/^app\.post\('([^']+)'/.exec(c) || [])[1] || null;
  const fnOf = (c) => (/^(?:async )?function (\w+)\(/.exec(c) || [])[1] || null;
  const doors = chunks.filter((c) => SEND.test(c)).map((c) => {
    const fn = fnOf(c);
    let route = pathOf(c);
    if (!route && fn) { const caller = chunks.find((x) => pathOf(x) && x.includes(`${fn}(`)); route = caller ? pathOf(caller) : null; }
    return { route, door: fn || route, reads: /\bb\.collect === true\b/.test(c) };
  });
  const sendRoutes = [...new Set(doors.map((d) => d.route))].sort();
  const lines = cli.split('\n');
  const posts = [];
  lines.forEach((l, i) => {
    for (const m of l.matchAll(/(?:call|apiReq)\('POST', '([^']+)',|fetch\(API \+ '([^']+)', \{ method: 'POST'/g)) {
      const route = m[1] || m[2];
      if (!sendRoutes.includes(route)) continue;
      const rest = l.slice(m.index + m[0].length).trim();
      let carries;
      if (rest.startsWith('{')) carries = /\bcollect\b/.test(rest);
      else {
        const id = m[2] ? ((/body: JSON\.stringify\((\w+)\)/.exec(rest) || [])[1]) : (/^(\w+)/.exec(rest) || [])[1];
        let decl = null;
        for (let j = i - 1; j >= Math.max(0, i - 60) && !decl; j--) if (new RegExp(`\\b(?:const|let) ${id} = \\{`).test(lines[j])) decl = lines[j];
        carries = !!decl && /\bcollect\b/.test(decl);
      }
      posts.push({ line: i + 1, route, carries });
    }
  });
  return { doors, sendRoutes, posts };
}
const CLI_SRC = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf-8');
const ROUTES_SRC = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
const sendRed = (c) => [...c.doors.filter((d) => !d.reads).map((d) => `door ${d.door} does not read b.collect`), ...c.posts.filter((x) => !x.carries).map((x) => `vibespace-channels:${x.line} POST ${x.route} carries no collect`)];
{
  const c = sendCensus(CLI_SRC, ROUTES_SRC);
  ok(JSON.stringify(c.sendRoutes) === JSON.stringify(['/api/agent/channels/api', '/api/agent/channels/compose', '/api/agent/channels/reply']), 'the send routes, derived from the agent routes: api · compose · reply (a NEW route that sends lands here — and in the rows below)', c.sendRoutes);
  ok(c.doors.length >= 4 && c.doors.every((d) => d.reads), `every send door reads the CLI's collect (${c.doors.map((d) => d.door).join(', ')})`, c.doors);
  ok(c.posts.length >= 4 && c.posts.every((x) => x.carries), `every CLI POST to a send route carries collect (${c.posts.length}: ${c.posts.map((x) => `${x.route.split('/').pop()}@${x.line}`).join(', ')})`, c.posts);
  // CONTROLS — the census reds each way a send can skip the inline road
  const baseCompose = CLI_SRC.replace("const body = { account, to, subject, text, collect: true };", "const body = { account, to, subject, text };");
  ok(baseCompose !== CLI_SRC && sendRed(sendCensus(baseCompose, ROUTES_SRC)).some((x) => /POST \/api\/agent\/channels\/compose carries no collect/.test(x)), 'CONTROL (the base): a compose that sends no collect is RED by its line');
  const planted = CLI_SRC.replace("  if (verb === 'search') {", "  if (verb === 'send2') { const r = await call('POST', '/api/agent/channels/reply', { conv: args[1], text: args[2] }); console.log(r.ok); return; }\n  if (verb === 'search') {");
  ok(planted !== CLI_SRC && sendRed(sendCensus(planted, ROUTES_SRC)).length === 1, 'CONTROL: a NEW send verb with no collect is RED', sendRed(sendCensus(planted, ROUTES_SRC)));
  const deaf = ROUTES_SRC.replace(", { collect: b.collect === true });   // lane inline-receipts-compose-api: each caller's direct send read inline", ");");
  ok(deaf !== ROUTES_SRC && sendRed(sendCensus(CLI_SRC, deaf)).some((x) => /door composeCallers does not read b\.collect/.test(x)), 'CONTROL: a send door that drops the CLI\'s collect (compose --caller) is RED by name');
}

// lane bl-msg B-9b9c (fb-8c0809911d): two conversations each proposed a reply to ONE incoming message, the person approved both cards and
// the contact got the reply twice. A reply is CROSS-LINKED at propose with every other reply to the same message that is open or sent:
// both views carry `also` (resolved NOW), the agent's answer names it by id and whose, never another conversation's name
console.log('§bl-msg B-9b9c two replies to ONE message — both cards name the other; the agent is told; another message is not linked');
{
  const runOn = async (ENGM, name) => {
    const W9 = mkEngine({ name, engine: ENGM, live: [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }, { cid: 'agent-2', name: 'Helper', groups: ['g1'] }] });
    const { eng } = W9;
    await prime(eng);
    await eng.setReach(A, C, { principal: { kind: 'agent', id: 'agent-2', name: 'Helper' }, level: 'visible' });
    const AG2 = { kind: 'agent', id: 'agent-2', name: 'Helper', groups: ['g1'], msgLevelFor: () => 'none' };
    const recs = eng.store.readTail(A, C, { limit: 20 }).filter((x) => x && x.vendorId);
    const msg = recs[recs.length - 1].vendorId, other = recs[0].vendorId;
    const p1 = await eng.propose(AGENT, A, C, { text: 'reply one', replyTo: msg });
    const p2 = await eng.propose(AG2, A, C, { text: 'reply two', replyTo: msg });
    const p3 = await eng.propose(AGENT, A, C, { text: 'to another message', replyTo: other });
    const v = (id) => eng.outboxView().proposals.find((x) => x.id === id) || {};
    const out = { msg, other, p1: p1.proposal, p2: p2.proposal, p3: p3.proposal, v1: v(p1.proposal.id), v2: v(p2.proposal.id), v3: v(p3.proposal.id) };
    if (p1.proposal) await eng.reject(p1.proposal.id).catch(() => null);
    out.v2after = v(p2.proposal.id);
    return out;
  };
  const g = await runOn(ENG, 'b9b9c');
  const ids = (x) => (Array.isArray(x && x.also) ? x.also.map((a) => a.id) : []);
  ok(g.msg !== g.other && g.p1 && g.p2 && g.p1.state === 'awaiting-approval' && g.p2.state === 'awaiting-approval', 'two agents each proposed a reply to the same message (both await approval)', JSON.stringify({ s1: g.p1 && g.p1.state, s2: g.p2 && g.p2.state }));
  ok(JSON.stringify(ids(g.v1)) === JSON.stringify([g.p2.id]) && JSON.stringify(ids(g.v2)) === JSON.stringify([g.p1.id]) && g.v2.also[0].by && g.v2.also[0].by.name === 'Worker' && g.v2.also[0].state === 'awaiting-approval',
    'THE CARDS: each view names the other (id, state, who drafted it) — linked both ways', JSON.stringify({ v1: g.v1.also, v2: g.v2.also }));
  ok(Array.isArray(g.p2.also) && g.p2.also.length === 1 && g.p2.also[0].mine === false && g.p2.also[0].byUser === false && !('by' in g.p2.also[0]) && !('alsoFor' in g.p2) && !JSON.stringify(g.p2.also).includes('Worker'),
    'THE AGENT\'S ANSWER: the second drafter is told the other proposal by id and «not yours», never the other conversation\'s name', JSON.stringify(g.p2.also));
  ok(!ids(g.v3).length && !ids(g.v1).includes(g.p3.id), 'a reply to ANOTHER message is not linked');
  ok(!ids(g.v2after).length, '…and once the other is rejected, the card no longer names it (resolved now, never a frozen copy)', JSON.stringify(g.v2after.also || null));
  // RED CONTROL: the cross-link removed at propose ⇒ nothing names the other — the legs above go red
  const src = engineSource(REPO);
  const LINK = "const alsoIds = target ?";
  ok(src.split(LINK).length === 2, 'the control finds its line');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MUTO = mutantCopies('blm-9b9c', REPO);
  const r = await runOn(MUTO.load('src/server/channels-engine.js', editAnchor(src, LINK, 'const alsoIds = false ?', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'no-also'), 'b9b9c-red');
  ok(!ids(r.v1).length && !ids(r.v2).length && !(r.p2 && r.p2.also), 'RED CONTROL (no cross-link): neither card nor the answer names the other reply — the B-9b9c legs go red');
}

// lane bl-msg B-ae13 (fb-4d94c275a2): the agent that filed a wake request takes it back once its reply came — the request ends
// `withdrawn`, its For-you item «withdrawn by the agent»; another agent cannot, a decided one cannot, approval stays the person's click
console.log('§bl-msg B-ae13 the asker withdraws its own open wake request — nobody else, never a decided one');
{
  const run = async (ENGM, name) => {
    const W13 = mkEngine({ name, engine: ENGM, live: [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }, { cid: 'agent-2', name: 'Helper', groups: ['g1'] }] });
    const { eng, userTodos } = W13;
    await prime(eng);
    const P1 = { kind: 'agent', id: 'agent-1', name: 'Worker' }, P2 = { kind: 'agent', id: 'agent-2', name: 'Helper' };
    await eng.setGrain(A, { kind: 'account' }, { access: [{ principal: P1, authority: 'draft' }, { principal: P2, authority: 'draft' }] });
    const AG2 = { kind: 'agent', id: 'agent-2', name: 'Helper', groups: ['g1'], msgLevelFor: () => 'none' };
    const wk = await eng.agentWatch(AGENT, KEY, { delivery: 'wake', keywords: ['outage'], why: 'on call' });
    const id = wk && wk.request && wk.request.id;
    const other = id ? await eng.withdrawWatchRequest({ requestId: id, by: { kind: 'agent', id: 'agent-2' } }) : null;
    const reqOf = () => (eng.store.index.table('watchRequests') || []).find((r) => r && r.id === id) || {};
    const reqOf3 = (rid) => ((eng.store.index.table('watchRequests') || []).find((r) => r && r.id === rid) || {}).status;
    const todoId = reqOf().todoId;
    const mine = id ? await eng.withdrawWatchRequest({ requestId: id, by: { kind: 'agent', id: 'agent-1' }, why: 'the reply came' }) : null;
    const after = { status: reqOf().status, decidedBy: reqOf().decidedBy, item: todoId && userTodos.get(todoId) ? { status: userTodos.get(todoId).status, by: userTodos.get(todoId).resolvedBy } : null };
    const again = id ? await eng.withdrawWatchRequest({ requestId: id, by: { kind: 'agent', id: 'agent-1' } }) : null;
    const wk2 = await eng.agentWatch(AG2, KEY, { delivery: 'wake' });
    await (wk2 && wk2.request ? eng.decideRequest(wk2.request.id, true, 'user') : null);
    const decided = wk2 && wk2.request ? await eng.withdrawWatchRequest({ requestId: wk2.request.id, by: { kind: 'agent', id: 'agent-2' } }) : null;
    // the cure (主开发 09:24Z): THE OTHER ORDER — the asker's withdraw is queued (its index write waits on the store's chain) when the
    // person's Allow starts: the decide writes its watcher, finds the request withdrawn and takes the watch back
    const wk3 = await eng.agentWatch(AGENT, KEY, { delivery: 'wake', keywords: ['outage'], why: 'on call again' });
    const id3 = wk3 && wk3.request && wk3.request.id;
    const wd3 = id3 ? eng.withdrawWatchRequest({ requestId: id3, by: { kind: 'agent', id: 'agent-1' } }) : null;   // not awaited: queued
    const dc3 = id3 ? await eng.decideRequest(id3, true, 'user') : null;
    const wr3 = wd3 ? await wd3 : null;
    const rows3 = eng.agentWatchesFor(AGENT, KEY);
    const race = { filed: !!id3, decide: dc3, withdraw: wr3 && { ok: wr3.ok, code: wr3.code }, status: id3 ? reqOf3(id3) : null, live: ((rows3 && rows3.rows) || []).filter((w) => !w.inert && w.delivery === 'wake').length };
    // the «being decided» mark is released on EVERY exit: a decide that returns early (the conversation is gone) leaves the asker free
    const wk4 = await eng.agentWatch(AGENT, KEY, { delivery: 'wake', keywords: ['outage'], why: 'on call, third' });
    const id4 = wk4 && wk4.request && wk4.request.id;
    if (id4) await eng.store.index.update((ix) => { delete ix.conversations[KEY]; });
    const dc4 = id4 ? await eng.decideRequest(id4, true, 'user') : null;
    const wd4 = id4 ? await eng.withdrawWatchRequest({ requestId: id4, by: { kind: 'agent', id: 'agent-1' } }) : null;
    const gone = { filed: !!id4, decide: dc4 && { ok: dc4.ok, code: dc4.code }, withdraw: wd4 && { ok: wd4.ok, code: wd4.code, error: wd4.error } };
    return { wk, other, mine, after, again, decided, race, gone };
  };
  const g = await run(ENG, 'bae13');
  ok(g.wk && g.wk.proposed && g.other && g.other.ok === false && g.other.code === 'not-found', 'another agent cannot withdraw it (the same uniform not-found)', JSON.stringify(g.other));
  ok(g.mine && g.mine.ok && g.after.status === 'withdrawn' && g.after.decidedBy === 'agent' && g.after.item && g.after.item.status !== 'open' && g.after.item.by === 'agent',
    'THE ASKER withdraws its open wake request: the request ends withdrawn (by the agent), its For-you item «withdrawn by the agent»', JSON.stringify(g.after));
  ok(g.again && g.again.ok === false && g.again.code === 'not-withdrawable' && g.decided && g.decided.ok === false && g.decided.code === 'not-withdrawable', 'twice, or once the person decided it ⇒ refused by name (a decision is final)', JSON.stringify({ again: g.again, decided: g.decided }));
  ok(g.race.filed && g.race.decide && g.race.decide.ok === false && g.race.decide.code === 'bad-state' && g.race.withdraw && g.race.withdraw.ok && g.race.status === 'withdrawn' && g.race.live === 0,
    'THE OTHER ORDER (the cure): the asker withdraws while the person\'s Allow is writing — the request ends withdrawn, the Allow is refused, and NO live wake watch stands', JSON.stringify(g.race));
  ok(g.gone.filed && g.gone.decide && g.gone.decide.ok === false && g.gone.withdraw && g.gone.withdraw.ok, 'a decide that returns early (the conversation is gone) leaves no «being decided» mark: the asker withdraws at once', JSON.stringify(g.gone));
  // RED CONTROL: the withdraw that never ends the person's item ⇒ the card would sit in For you — the leg above goes red
  const src = engineSource(REPO);
  const RES = "try { userTodos.resolveAnswered([r0.todoId], 'agent'); } catch { }";
  ok(src.split(RES).length === 2, 'the control finds its line');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const r = await run(mutantCopies('blm-ae13', REPO).load('src/server/channels-engine.js', editAnchor(src, RES, '', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'ae13-no-resolve'), 'bae13-red');
  ok(r.after.status === 'withdrawn' && !(r.after.item && r.after.item.status !== 'open'), 'RED CONTROL (the item never ended): the request is withdrawn but the person\'s card stays open — the leg above goes red', JSON.stringify(r.after));
  // the cure's RED CONTROLS (each fails by name when its line is gone): no undo ⇒ the watch stands; the mark kept on an early return ⇒ refused
  const UNDO = "      if (undo && endedAs !== 'approved') {", MARK = 'try { return await decideOpenWatch(requestId, req0, approve, by, person, t); } finally { deciding.delete(requestId); }';
  ok(src.split(UNDO).length === 2 && src.split(MARK).length === 2, 'the cure\'s two controls find their lines');
  const MCc = mutantCopies('blm-ae13c', REPO);
  const ru = await run(MCc.load('src/server/channels-engine.js', editAnchor(src, UNDO, '      if (false) {', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'ae13-no-undo'), 'bae13-noundo');
  ok(ru.race.status === 'withdrawn' && ru.race.live === 1, 'RED CONTROL (no undo): the request says withdrawn and a live wake watch stands — the other-order leg goes red (and the race was run: the Allow did write)', JSON.stringify(ru.race));
  const rm = await run(MCc.load('src/server/channels-engine.js', editAnchor(src, MARK, 'return decideOpenWatch(requestId, req0, approve, by, person, t);', "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), 'ae13-mark-held'), 'bae13-markheld');
  ok(rm.gone.withdraw && rm.gone.withdraw.ok === false && rm.gone.withdraw.code === 'not-withdrawable', 'RED CONTROL (the mark kept on an early return): the asker\'s withdraw is refused «being decided» — the early-return leg goes red', JSON.stringify(rm.gone));
}

// ── B-f276 (lane bl-windows, 主开发 r460): A HELD INDEX PAUSES THE ENGINE — nothing runs half-blind over the empty list ──
console.log('§P B-f276: the list of conversations could not be read at a start — the channels PAUSED, every door refused BY NAME');
async function pausedLegs(ENGmod, tag) {
  const r = {};
  // a world: a conversation and a proposal AWAITING the person's approval, on disk
  const W = mkEngine({ name: `paused-${tag}`, engine: ENGmod });
  await prime(W.eng);
  const p = await W.eng.propose(AGENT, A, C, { text: 'waiting for the person' });
  try { await W.eng.stop?.(); } catch { }
  const chan = path.join(W.dataDir, 'channels'), ixFile = path.join(chan, 'index.json'), obFile = path.join(chan, 'outbox.json');
  const good = fs.readFileSync(ixFile, 'utf8');
  fs.rmSync(ixFile); fs.mkdirSync(ixFile); fs.writeFileSync(path.join(ixFile, 'x'), 'x');   // the next start's read of the list FAILS (EISDIR)
  const ob0 = fs.readFileSync(obFile, 'utf8');
  const said = [];
  const H = mkEngine({ name: `paused-${tag}`, engine: ENGmod, log: { log() {}, error() {}, warn: (...a) => said.push(a.join(' ')) } });
  const refusal = async (fn) => { try { const v = await fn(); return v && v.code ? `answer:${v.code}` : `answer:${JSON.stringify(v).slice(0, 80)}`; } catch (e) { return `threw:${e && e.code}`; } };
  H.eng.start();
  r.started = said.filter((w) => /the channels are paused/.test(w)).length;
  r.pass = await refusal(() => H.eng.pass(A, { force: true }));
  r.push = await refusal(() => H.eng.pushInbound(A, { kind: 'record', convId: C, eventId: 'ev-held-1', record: { vendorId: 'v-held-1', text: 'pushed while held', at: Date.now() } }));
  r.approve = await refusal(() => H.eng.approve(p.proposal.id));
  r.propose = await refusal(() => H.eng.propose(AGENT, A, C, { text: 'a reply while held' }));
  r.compose = await refusal(() => H.eng.compose(AGENT, A, { to: ['someone'], text: 'a new message while held' }));
  r.markRead = await refusal(() => H.eng.markRead(A, C));
  r.setPolicy = await refusal(() => H.eng.setPolicy(A, C, 'review'));
  r.outboxSame = fs.readFileSync(obFile, 'utf8') === ob0;
  r.state = ((H.eng.store.outbox.live().proposals || {})[p.proposal.id] || {}).state;
  r.sent = H.delivered.length;
  r.item = (H.userTodos.snapshot().open || []).filter((i) => /Channels paused: index\.json could not be read/.test(i.text)).map((i) => i.detail);
  { const tt = H.eng.digest({ scope: 'totals' }); r.totals = { needsMe: tt.needsMe, paused: tt.paused || null }; }   // the rail badge's own scope (word 8)
  // r566 #3: a migration whose engine door is refused while paused is recorded NOT RUN (its ledger holds no «done») — it runs at the next boot
  {
    const ledgerPath = path.join(W.dataDir, 'leg-migrations.json');
    const { runMigrations } = require(path.join(REPO, 'src/migration-runner.js'));
    try { await runMigrations({ ledgerPath, migrations: [{ id: 'leg-channel-credential-key', run: () => H.eng.stampCredentialKeys() }], log: () => {}, warn: () => {} }); } catch { }
    let led = {}; try { led = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')); } catch { }
    r.migDone = !!(led.applied && led.applied['leg-channel-credential-key']);
  }
  try { await H.eng.stop?.(); } catch { }
  // the file reads again and VibeSpace starts again: everything is where it was
  fs.rmSync(ixFile, { recursive: true, force: true }); fs.writeFileSync(ixFile, good);
  const N = mkEngine({ name: `paused-${tag}`, engine: ENGmod });
  const a2 = await N.eng.approve(p.proposal.id);
  r.next = { ok: !!(a2 && a2.ok), state: a2 && a2.proposal && a2.proposal.state };
  try { await N.eng.stop?.(); } catch { }
  return r;
}
{
  const r = await pausedLegs(ENG, 'head');
  console.log(`    facts: ${JSON.stringify(r)}`);
  const refused = (x) => x === 'threw:store-blocked' || x === 'answer:store-blocked';
  ok(r.started === 1 && refused(r.pass), 'a start over an unreadable index.json: ONE «paused» line, no pass runs (no poll, no discovery, no vendor call)', JSON.stringify(r));
  ok(refused(r.push), 'a pushed message is refused BY NAME (store-blocked) — never taken as a duplicate later: the sender delivers it again', r.push);
  ok(refused(r.approve) && r.outboxSame && r.state === 'awaiting-approval' && r.sent === 0, 'approving a proposal that waited from before: refused BY NAME, the proposal NOT moved (still awaiting approval), outbox.json byte-identical, nothing sent', JSON.stringify(r));
  ok(refused(r.propose) && refused(r.compose), 'a reply and a new message while held: refused BY NAME (store-blocked), never «no such conversation»', JSON.stringify({ propose: r.propose, compose: r.compose }));
  ok(refused(r.markRead) && refused(r.setPolicy), 'an act on a conversation (read mark, policy): refused BY NAME, never «no such conversation»', JSON.stringify({ markRead: r.markRead, setPolicy: r.setPolicy }));
  ok(r.item.length === 1 && /delivered again only while its sender retries/.test(r.item[0]) && /restart VibeSpace to load it/.test(r.item[0]), 'For you says it: paused, a pushed message comes again only while its sender retries, and the act (restart once it reads)', JSON.stringify(r.item));
  ok(!!r.totals && !!r.totals.paused && Array.isArray(r.totals.paused.files) && r.totals.paused.files.includes('index.json'), 'B-f276 1b (word 8): the rail badge\'s TOTALS scope says paused — with the held file — never a bare 0 read as «nothing needs you»', JSON.stringify(r.totals));
  ok(r.next.ok && r.next.state === 'sent', 'the next start with the list readable: the waiting proposal is approvable and goes out — nothing was destroyed', JSON.stringify(r.next));
  ok(r.migDone === false, 'r566 #3: a migration whose engine door is refused while paused is recorded NOT RUN — the ledger holds no «done» for it (it runs at the next boot)', JSON.stringify({ migDone: r.migDone }));
  // A2 (主开发 r487): a SMALL family held — outbox.json — pauses the engine too, and the engine STARTS BY ITSELF once it reads (the
  // same start: nothing ran over the empty outbox). THE WALL: the files sweep never deletes a waiting proposal's folder.
  {
    const refusal = async (fn) => { try { const v = await fn(); return v && v.code ? `answer:${v.code}` : `answer:${JSON.stringify(v === undefined ? null : v).slice(0, 80)}`; } catch (e) { return `threw:${e && e.code}`; } };
    const W2 = mkEngine({ name: 'paused-outbox' });
    await prime(W2.eng);
    const p2 = await W2.eng.propose(AGENT, A, C, { text: 'a card with its files' });
    try { await W2.eng.stop?.(); } catch { }
    const chan2 = path.join(W2.dataDir, 'channels'), ob2 = path.join(chan2, 'outbox.json');
    const filesDir = path.join(chan2, 'outbox-files', p2.proposal.id);
    fs.mkdirSync(filesDir, { recursive: true }); fs.writeFileSync(path.join(filesDir, 'a.txt'), 'the attachment');
    const goodOb = fs.readFileSync(ob2, 'utf8');
    fs.rmSync(ob2); fs.mkdirSync(ob2); fs.writeFileSync(path.join(ob2, 'x'), 'x');   // the outbox's read fails at the next start
    const said2 = [];
    const H2 = mkEngine({ name: 'paused-outbox', log: { log() {}, error() {}, warn: (...a) => said2.push(a.join(' ')) } });
    const opened = await (async () => { H2.eng.start(); return said2.some((w) => /the channels are paused: outbox\.json could not be read/.test(w)); })();
    const sweep = await refusal(() => H2.eng.filesSweep());
    const kept1 = fs.existsSync(path.join(filesDir, 'a.txt'));
    const approve1 = await refusal(() => H2.eng.approve(p2.proposal.id));
    // the outbox reads again: the store takes it in, then the engine's SAME start runs by itself
    const starts0 = H2.eng.startedCount();
    fs.rmSync(ob2, { recursive: true, force: true }); fs.writeFileSync(ob2, goodOb);
    // THE ENGINE'S OWN START (r566 #5, the read's M2): its start-on-read ran — the counter of the starts, not a waiter of the leg's
    const end = Date.now() + 5000; while (H2.eng.startedCount() === starts0 && Date.now() < end) await new Promise((z) => setTimeout(z, 5));   // the bound is a red line, never the wait
    const started = H2.eng.startedCount() === starts0 + 1;
    const pz = H2.eng.pausedState();
    const sweep2 = await refusal(() => H2.eng.filesSweep());
    const kept2 = fs.existsSync(path.join(filesDir, 'a.txt'));
    const a3 = await H2.eng.approve(p2.proposal.id).catch((e) => ({ ok: false, code: e && e.code }));
    try { await H2.eng.stop?.(); } catch { }
    console.log(`    facts: outbox held — paused line ${opened}, sweep ${sweep}, kept ${kept1}, approve ${approve1} · read again — started ${started}, paused ${!!pz}, sweep ${sweep2}, kept ${kept2}, approve ${a3 && a3.ok ? a3.proposal.state : a3 && a3.code}`);
    ok(opened && refused(sweep) && kept1 && refused(approve1), 'A2: outbox.json held at a start (the list reads) — the channels PAUSED by it: the files sweep refused, the waiting card\'s folder KEPT, an approve refused by name', JSON.stringify({ opened, sweep, kept1, approve1 }));
    ok(started && !pz && kept2 && a3 && a3.ok && a3.proposal.state === 'sent', 'A2: …outbox.json reads again: the engine STARTS BY ITSELF (the same start), the folder is still there, the card approves and goes out', JSON.stringify({ started, pz, sweep2, kept2, a3: a3 && (a3.ok ? a3.proposal.state : a3.code) }));
  }
  // CONTROL (r566 #5): THE A2 WRAPPER — the start door classed «paused»: the wrapper swallows the start, its start-on-read never registers,
  // and after the outbox reads the engine never starts — red
  {
    const esrcS = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const ROW = esrcS.match(/^    start: \['allow', 'sync', '[^'\n]+'\],$/m);
    ok(!!ROW, 'CONTROL setup: the start row is where the control cuts it');
    if (ROW) {
      const { mutantCopies: mc2 } = await import('./mutant-copy.mjs');
      const A2 = mc2('channel-outbox-a2-start', REPO).load('src/server/channels-engine.js', editAnchor(esrcS, ROW[0], "    start: ['paused', 'sync', 'the A2 row'],", "src/server/channels-engine.js"), 'a2-start-paused');
      const W3 = mkEngine({ name: 'a2-start', engine: A2 });
      await prime(W3.eng); await W3.eng.propose(AGENT, A, C, { text: 'a card' }); try { await W3.eng.stop?.(); } catch { }   // B-f276 1b: an outbox file to hold (the missing law writes no untouched family)
      const ob3 = path.join(W3.dataDir, 'channels', 'outbox.json'); const good3 = fs.readFileSync(ob3, 'utf8');
      fs.rmSync(ob3); fs.mkdirSync(ob3); fs.writeFileSync(path.join(ob3, 'x'), 'x');
      const H3 = mkEngine({ name: 'a2-start', engine: A2 });
      H3.eng.start();
      fs.rmSync(ob3, { recursive: true, force: true }); fs.writeFileSync(ob3, good3);
      const end3 = Date.now() + 1500; while (H3.eng.pausedState() && Date.now() < end3) await new Promise((z) => setTimeout(z, 5));   // the outbox taken in (bounded)
      const s3 = H3.eng.startedCount();
      try { await H3.eng.stop?.(); } catch { }
      ok(!H3.eng.pausedState() && s3 === 0, 'CONTROL (the A2 wrapper: the start classed «paused»): the outbox reads, the pause lifts — and the engine NEVER starts (no tick, no poll for the rest of the life) — red', JSON.stringify({ paused: H3.eng.pausedState(), starts: s3 }));
    }
  }
  // THE CENSUS: every door of the engine is a row of HELD_DOORS (paused / refused / read / none) — a door without a row is red
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const blk = (esrc.split('  const HELD_DOORS = {\n')[1] || '').split('\n  };\n')[0] || '';
  const rows = new Map([...blk.matchAll(/^    ([A-Za-z_$][\w$]*): \['(allow|paused|refused|waits|read|none)', '(async|sync|const)', '([^'\n]+)'\],/gm)].map((m) => [m[1], { cls: m[2], kind: m[3], why: m[4] }]));
  const E = mkEngine({ name: 'paused-census' });
  const keys = Object.keys(E.eng);
  try { await E.eng.stop?.(); } catch { }
  const noRow = keys.filter((k) => !rows.has(k)), stale = [...rows.keys()].filter((k) => !keys.includes(k));
  const kinds = keys.filter((k) => rows.has(k) && (typeof E.eng[k] === 'function') !== (rows.get(k).kind !== 'const'));
  console.log(`    census: ${keys.length} doors — ${['allow', 'paused', 'refused', 'waits'].map((c) => `${c} ${[...rows.values()].filter((x) => x.cls === c).length}`).join(', ')}`);
  // A3 (主开发 r566 #7): THE ALLOW LIST IS THE CENSUS — deny by default: no read / none rows left, every allow row says what it answers
  ok([...rows.values()].every((x) => ['allow', 'paused', 'refused', 'waits'].includes(x.cls))   /* r12339: + waits — the door waits for the index's landing while it is read in steps */ && [...rows.entries()].filter(([, x]) => x.cls === 'allow' && x.kind !== 'const').every(([, x]) => x.why.length > 20), 'A3: every door is ALLOWED (with what it answers when the reply depends on a held file), PAUSED or REFUSED — nothing in between', JSON.stringify([...rows.entries()].filter(([, x]) => !['allow', 'paused', 'refused'].includes(x.cls)).map(([k]) => k)));
  ok(rows.size > 100 && !noRow.length && !stale.length && !kinds.length, `THE CENSUS: every door of the engine (${keys.length}) is a row of HELD_DOORS with its class and its why; none without a row, none stale, the kind matches`, JSON.stringify({ noRow, stale, kinds }));
  // THE CALLERS' CENSUS (主开发 r596; A3's read must 5 — the raw-API agent routes called refused SYNC doors with no try: a bare 500, a
  // hang): EVERY call of a REFUSED door from OUTSIDE the engine (routes, the raw API, the wiring, migrations, search, apps) is a ROW —
  // inside a try whose catch answers by name (fail / chanFail / the paused code), a promise chain that does, or after a pausedState()
  // ask. A caller added later without either is red, by its file and line. Static, over the tracked tree; printed.
  const { spawnSync: spawnC } = await import('node:child_process');
  const REFUSED = [...rows.entries()].filter(([, x]) => x.cls === 'refused').map(([k]) => k);
  const ENGINE_OWN = new Set(['src/server/channels-engine.js', 'src/server/channels-access.js', 'src/server/channels-outbound.js', 'src/server/channels-auth.js', 'src/channel-store.js']);
  const RECV = String.raw`engine\(\)|getChannels\(\)|deps\.channels|\beng|\bchannels|\bchEng`;
  const DOORS_ALT = [...REFUSED].sort((a, b) => b.length - a.length).join('|');
  // a file's own ALIASES of the engine (`const e = eng()` — the raw API's shape): each one is a receiver too
  const aliasRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:engine|eng|getChannels|channels|chEng)\(\)/g;
  const callReOf = (text) => new RegExp(`(?:${[RECV, ...new Set([...text.matchAll(aliasRe)].map((m) => String.raw`\b` + m[1].replace(/\$/g, '\\$')))].join('|')})\\??\\.(${DOORS_ALT})\\(`, 'g');
  const HANDLED = /\b(fail|chanFail|pausedRefused|pausedOf|answerPaused)\(\s*res\s*,\s*\w+\s*\)|store-blocked|\.paused\b|pausedAnswer|pausedError/;
  // the text with every string, template and comment BLANKED (same length — the indexes stand): braces are counted on code only
  const blank = (t) => { let out = '', q = null, blk = false, line = false; for (let i = 0; i < t.length; i++) { const c = t[i], n = t[i + 1]; if (c === '\n') { line = false; if (q && q !== '`') q = null; out += '\n'; continue; } if (line) { out += ' '; continue; } if (blk) { if (c === '*' && n === '/') { blk = false; out += '  '; i++; } else out += ' '; continue; } if (q) { if (c === '\\') { out += '  '; i++; continue; } if (c === q) { q = null; out += c; } else out += ' '; continue; } if (c === '/' && n === '/') { line = true; out += ' '; continue; } if (c === '/' && n === '*') { blk = true; out += ' '; continue; } if (c === '"' || c === "'" || c === '`') { q = c; out += c; continue; } out += c; } return out; };
  const closeOf = (B, open) => { let d = 0; for (let i = open; i < B.length; i++) { if (B[i] === '{') d++; else if (B[i] === '}') { d--; if (!d) return i; } } return -1; };
  function guardOf(text, B, at) {
    // the enclosing TRY whose catch answers by name
    let depth = 0;
    for (let i = at - 1; i >= 0; i--) {
      if (B[i] === '}') { depth++; continue; }
      if (B[i] !== '{') continue;
      if (depth) { depth--; continue; }
      if (/\btry\s*$/.test(B.slice(Math.max(0, i - 12), i))) {
        const end = closeOf(B, i); const m = end > 0 ? /^\s*catch\s*(?:\(\s*\w+\s*\))?\s*\{/.exec(B.slice(end + 1, end + 200)) : null;
        if (m) { const cOpen = end + 1 + m[0].length - 1, cEnd = closeOf(B, cOpen); if (cEnd > 0 && HANDLED.test(text.slice(cOpen, cEnd + 1))) return 'try'; }
      }
    }
    // a promise chain that answers by name
    if (/^[^;]{0,400}?(\.catch\(|\.then\([^;]*,\s*\(?\s*\w+\s*\)?\s*=>)[^;]{0,200}?(fail|chanFail|pausedRefused|store-blocked)/.test(text.slice(at, at + 700).replace(/\n/g, ' '))) return 'promise';
    // a pausedState() ask before it, in the same handler (from its route / function head)
    const head = Math.max(B.lastIndexOf('\nrouter.', at), B.lastIndexOf('\nfunction ', at), B.lastIndexOf('\nasync function ', at), B.lastIndexOf('\n  function ', at), B.lastIndexOf('\n  async function ', at), B.lastIndexOf('\napp.', at));
    if (head >= 0 && /pausedState\(\)|\bpausedRefused\(res\)/.test(B.slice(head, at))) return 'paused-ask';
    return null;
  }
  // a call inside a LAMBDA (`const makeR = () => eng.propose(…)`) is guarded where the lambda RUNS: every use of its name must be
  const lambdaGuard = (text, B, at) => {
    const ls = B.lastIndexOf('\n', at) + 1;
    const m = /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>\s*$/.exec(B.slice(ls, at));
    if (!m) return null;
    const uses = [...B.matchAll(new RegExp(String.raw`\b${m[1]}\(\)|\bmake:\s*${m[1]}\b`, 'g'))].map((u) => u.index);
    return uses.length && uses.every((u) => guardOf(text, B, u)) ? 'lambda' : null;
  };
  // rows a census cannot read as code, each with its reason (a NEW unguarded call has none: red) — `file:door`, or a whole file
  const EXCEPT = {
    'src/agent-routes.js:reachCountFor': 'the prompt hook\'s reach hint (a line injected into a prompt, never an answer): silent while paused; the agent\'s own reads are refused by name',
    'src/agent-routes.js:connectTaught': 'the same reach hint line (connect taught)',
    'src/agent-routes.js:signinExpiredFor': 'the same reach hint line (dead sign-ins named)',
    'src/agent-routes.js:connectOffers': 'a decoration of `channels list` AFTER its listFor, which refuses by name first — never reached while paused',
    'src/agent-routes.js:accessFor': 'a decoration of `channels status` AFTER its statusFor, which refuses by name first — never reached while paused',
    'src/routes/channels.js:wakeHeldAt': 'the watch gate\'s answer: a throw reads «held, unknown» — unknown never wakes (the conservative answer, said)',
    'src/routes/webhook.js:refreshConvCaps': 'syncRow: run only by owner routes that ask pausedRefused first (webhook.js), after an index write that refuses while held',
    'src/routes/webhook.js:notify': 'syncRow: the same — after the refused index write',
    'src/server/migrations.js': 'a migration\'s run: a refused door THROWS, the shared runner records the run failed by its words and runs it at the next start (word 3 — §P\'s «recorded NOT RUN» leg)',
    'src/server/channel-api.js': 'the raw API\'s own engine calls: every caller of rawApi() outside it is a row of the SECOND TIER below and answers the pause by name',
  };
  function callersCensus(over = {}) {
    const files = spawnC('git', ['ls-files', 'src', 'server.js'], { cwd: REPO, encoding: 'utf8' }).stdout.split('\n').filter((f) => f.endsWith('.js') && !ENGINE_OWN.has(f) && !f.startsWith('src/lib/') && !f.startsWith('src/channels/'));
    const sites = [], bare = [];
    for (const f of files) {
      const text = Object.hasOwn(over, f) ? over[f] : fs.readFileSync(path.join(REPO, f), 'utf8');
      const callRe = callReOf(text);
      if (!callRe.test(text)) continue;
      const B = blank(text);
      for (const m of B.matchAll(callReOf(text))) {
        const line = B.slice(0, m.index).split('\n').length, key = `${f}:${m[1]}`;
        const g = guardOf(text, B, m.index) || lambdaGuard(text, B, m.index) || (Object.hasOwn(EXCEPT, key) || Object.hasOwn(EXCEPT, f) ? 'except' : null);
        sites.push({ f, line, door: m[1], g });
        if (!g) bare.push(`${f}:${line} ${m[1]}`);
      }
    }
    // THE SECOND TIER: the raw API (src/server/channel-api.js) calls refused doors itself — so every call of its object from outside
    for (const f of files) {
      if (f === 'src/server/channel-api.js') continue;
      const text = Object.hasOwn(over, f) ? over[f] : fs.readFileSync(path.join(REPO, f), 'utf8');
      const al = [...new Set([...text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*rawApi\(\)/g)].map((m) => m[1]))];
      const rawRe = new RegExp(`(?:rawApi\\(\\)${al.map((a) => String.raw`|\b` + a).join('')})\\.([A-Za-z_$][\\w$]*)\\(`, 'g');
      if (!rawRe.test(text)) continue;
      const B = blank(text);
      for (const m of B.matchAll(new RegExp(rawRe.source, 'g'))) {
        const line = B.slice(0, m.index).split('\n').length;
        const g = guardOf(text, B, m.index) || lambdaGuard(text, B, m.index);
        sites.push({ f, line, door: 'raw:' + m[1], g });
        if (!g) bare.push(`${f}:${line} raw:${m[1]}`);
      }
    }
    return { sites, bare, files: new Set(sites.map((s) => s.f)).size };
  }
  const cc = callersCensus();
  const by = (g) => cc.sites.filter((s) => s.g === g).length;
  console.log(`    the callers' census: ${REFUSED.length} refused doors; ${cc.sites.length} outside calls in ${cc.files} files — ${by('try')} in a try that answers by name, ${by('promise')} in a promise chain that does, ${by('paused-ask')} behind a pause ask, ${by('lambda')} in a lambda run inside one, ${by('except')} excepted with a reason (${Object.keys(EXCEPT).length} rows)`);
  ok(cc.sites.length > 20 && !cc.bare.length, `THE CALLERS' CENSUS: every outside call of a refused door answers the pause BY NAME (a try, a promise chain or a pausedState ask) — none bare`, cc.bare.join(' · '));
  // B-f276 1b (A3's read, should 2): the webhook paths list reads each path's options from the list — while paused it asks first
  ok(/router\.get\('\/api\/channels\/webhook\/paths', \(req, res\) => \{ if \(!owner\(req, res\)\) return; if \(pausedRefused\(res\)\) return;/.test(fs.readFileSync(path.join(REPO, 'src/routes/webhook.js'), 'utf8')), 'PIN (B-f276 1b): the webhook paths list asks the pause before it reads its options off the list (never the defaults shown as the truth)');
  // CONTROL: a planted bare call of a refused SYNC door (the raw API's shape before the cure) — red by its file and line
  const AR = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const planted = callersCensus({ 'src/agent-routes.js': `${AR}\nfunction plantedBare(cid) { return getChannels().apiAccounts(cid); }\n` });
  ok(planted.bare.length === 1 && /^src\/agent-routes\.js:\d+ apiAccounts$/.test(planted.bare[0]), 'CALLERS\' CENSUS CONTROL: a planted bare call of a refused door (no try, no pausedState ask) is red BY ITS FILE AND LINE', planted.bare.join(' · '));
  // THE INNER GUARDS — the roads that bypass the API (a kick timer, a sign-in's landing, setOptions → the inner pass; the push lanes'
  // sync; a live lane's event; the tick): PINNED here (no fast road drives them while held — said in the line)
  {
    const inner = [
      [/async function pass\(adapterId, \{ force = false, origin = 'timer' \} = \{\}\) \{\n\s+if \(indexHeld\(\)\) \{ sayPaused\(\); return pausedAnswer\(\); \}/, 'the inner pass'],
      [/async function syncPushLanes\(\) \{\n\s+if \(indexHeld\(\)\) return;/, 'the push lanes\' sync'],
      [/async function onPushEvent\(rec, e, ev\) \{\n\s+if \(indexHeld\(\)\) throw pausedError\(\);[^\n]*\n\s+const p = pushRow\(rec\);/, 'a live lane\'s event, BEFORE its seen-mark'],
      [/function tick\(\) \{\n\s+if \(stopped \|\| indexHeld\(\)\) return;/, 'the tick'],
    ];
    const esrc0 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const missing = inner.filter(([re]) => !re.test(esrc0)).map(([, n]) => n);
    ok(!missing.length, `the inner guards stand at the top of each road that bypasses the API (${inner.map(([, n]) => n).join(', ')})`, missing.join(', '));
  }
  // CONTROL: the gate cut (the API not wrapped, the start and the tick not paused) — today's half-blind engine
  const src = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const CUTS = [["\n  return pauseDoors({\n", "\n  return ({\n"], ["    if (indexHeld()) {   // B-f276: no tick, no boot pass, no push lane", "    if (false) {   // B-f276: no tick, no boot pass, no push lane"]];
  ok(CUTS.every(([from]) => src.split(from).length === 2), 'CONTROL setup: the gate is where the control cuts it');
  const { mutantCopies: mcOf } = await import('./mutant-copy.mjs');
  const MC = mcOf('channel-outbox-paused', REPO);
  const cut = MC.load('src/server/channels-engine.js', CUTS.reduce((t, [a, b]) => editAnchor(t, a, b, "src/server/channels-engine.js"), src), 'paused-gate-cut');
  const c = await pausedLegs(cut, 'cut');
  { const TOT = "    if (!keys && scope === 'totals') return { ...totalsNow(t), scope: 'totals', at: t, paused: indexHeld() ? pausedFacts() : null };";
    const { anchored: anchoredT } = await import('./scratch.mjs');
    const tc = await pausedLegs(MC.load('src/server/channels-engine.js', anchoredT(src, TOT, "    if (!keys && scope === 'totals') return { ...totalsNow(t), scope: 'totals', at: t };", 'the totals scope without paused'), 'totals-no-paused'), 'totals-cut');   // stale-pins: kept — the cut's own text (the totals scope as A3 had it)
    ok(!tc.totals || !tc.totals.paused, 'TOTALS CONTROL (the badge scope without «paused», as A3): the rail reads a bare 0 while paused — red', JSON.stringify(tc.totals)); }
  ok(c.migDone === true, 'CONTROL (the gate cut): the same migration runs over the empty held list and is recorded DONE for good — red', JSON.stringify({ migDone: c.migDone }));
  ok(!refused(c.approve) && c.state !== 'awaiting-approval' && !refused(c.propose), 'CONTROL (the gate cut — today\'s engine over a held list): the waiting proposal is moved out of «awaiting approval» and the reply is answered «no such conversation» — red', JSON.stringify({ approve: c.approve, state: c.state, propose: c.propose }));
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
