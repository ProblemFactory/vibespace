#!/usr/bin/env node
// test-billing-slot-parity — B-87fd U5, THE ROOT FIX'S PROGRAMME (lane bl-accounts, 2026-11-18): ONE answer to «which account
// is this conversation billing» over the transition record (src/slot-transitions.js), retiring the pile of resolvers one
// consumer at a time — the way the three-tier table asks for facts about a machine: a census that makes a one-sided edit red.
//
// (a) THE CENSUS (this leg; the lane's census file lists every line). Every call of the resolvers (64 names at B-87fd's product unit; 55 at the census cure 2)
//     below in the tracked source (src/ + server.js, git ls-files) is a DECLARED ROW — (resolver, file, enclosing function,
//     stage, count). A call the table does not name is red BY NAME (a new consumer of a resolver the programme retires must
//     say its stage); a row the tree no longer has is red (a dead row: the census shrinks as stages land). The stages, money
//     first: spend → cost → readings → pool → routes; `pile` = a resolver calling a resolver (retired last).
// (b) THE DIFFERENTIAL (with stage 1): seeded transition histories through the real accounts + engine — every resolver still
//     standing answers what the ONE answer answers at that instant: scripts/test-billing-slot-differential.mjs, for the SPEND stage
//     first (主开发 r5792); it reads this table's spend rows.
// RED CONTROL: a call planted in an in-memory copy of a tracked file is red by name; a removed call is a dead row.
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { trackedFiles } from './tracked-files.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof m !== 'string') throw new TypeError('ok(): the leg name is not a string — a swapped call (scripts/lib/check.mjs, B-1747)'); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (extra !== undefined ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } };

export const RESOLVERS = Object.freeze(['fireIdentityFor', 'sessionBillingMember', 'resolveUsageKey', 'validateBillingSlot', 'wallSlotFor', 'rejectionSlotFor', 'requestSlotFor', 'readingSlotFor', 'poolCurrentFor', 'poolMemberOfSession',
  // the census cure (主开发 2026-11-19 04:09Z, round w02ucwmzf): the list was not whole — the held member, whose credit, the engine's
  // wrappers, the provider models' own, and the pool's current member (the default a spawn and a fallback read)
  'heldPoolMemberFor', 'creditIdentityFor', 'wallKeyFor', 'poolMemberOfSessionFor', 'liveQuotaKeyFor', 'usageCacheKeyFor', 'linkMemberOf', 'accountOfSession', 'poolCurrent',
  'servedMemberOf',   // B-87fd (3), the readings stage's cure (主开发 r9206): the cost writer's one answer as the engine asks it
  'liveCostKeyFor',   // B-87fd's remainder (主开发 r12929 (a)): the live cost's ONE key — the record's one answer at the request's instant
  // the census cure 2 (主开发 2026-11-19 05:27Z / 05:43Z (a)): every function whose return its callers USE as the billing account (the member,
  // slot or identity a spend, a reading or a spawn is filed under), found by THE NET below and followed up until only consumers call
  // them — a spawn's member, the default's fallback, the spend identity through the guard (its verdict) and auto-resume, the credit's
  // identity, the reading's slot, the billing chip. «name@file» = a generic name read in that file only; «spendGuard.authorize» = the
  // guard's verdict called through its own handle (another handle is the alias gap)
  'poolDefaultOf', '_resolveHomeSpawn', '_resolveMemberBoundSpawn', 'resolveForSpawn', 'resolveForStart', 'poolChooserForModel', 'fallbackDefaultTarget', 'fallbackBackTarget', 'fallbackBackVerdict', '_wallScope', 'cliTarget', 'identityOf@src/server/spend-guard.js',
  'pinLands', 'besidePin',   // B-3fc9: the member a plain restart lands on and is counted on: a person's pin, or the one the pool put it on where the guard refuses that
  'identityFor@src/server/spend-guard.js', 'fireIdentity@src/server/auto-resume.js', 'identityFor@src/server/auto-resume.js', 'setConversationPin', 'resetCreditOffer',
  'writeResetCredit', 'writeCodexReading', 'demoteWalledAccount', 'refreshCodexForPerson', 'resetCreditPreview', 'projectionBillingIndex', 'claudeBillingIdentity',
  'codexBillingIdentity', 'poolAuth@src/harnesses/claude.js', 'poolAuth@src/harnesses/codex.js', 'billingIdentity@server.js', 'sessionAuth@server.js', 'sessionAuth@src/routes/sessions.js',
  // the census cure 3 (主开发 2026-11-19 09:12Z): a resolver HANDED ON under another name is declared where it is received — the
  // engine's chooser as server.js's poolChooser → ws-create's chooseMember → accounts' opts.chooseMember (the member a new pooled
  // start bills); and a dependency row or closure that hands the answer on in ITS file (the net reads a caller by name AND file)
  'poolChooser@src/ws-create.js', 'chooseMember@src/ws-create.js', 'chooseMember@src/accounts.js', 'chooseDefault@src/server/account-usage-routes.js',
  'fireIdentity@server.js', 'identityOf@src/server/usage-pool-engine.js', 'poolAuth@server.js',
  // B-87fd's product cure (the pooled codex reading): the account a codex reading is FILED under — a pool's member through the shared rule
  'codexKeyOf@src/usage-routes.js', 'spendGuard.authorize',
  'authorizeSpend', 'spendGuard.authorizeBatch', 'authorizeSpendBatch', 'stoppedRows', 'stoppedPlan', 'writeSnap@src/server/usage-pool-engine.js', 'billingIndex@src/server/auto-cli-loop.js',
  'chooseDefault@src/accounts.js', 'authorize@src/server/spend-guard.js', 'authorizeBatch@src/server/spend-guard.js',
  // B-54e3 c3a (主开发 r16118 M2): WHO PAYS, asked once by whoever sends a turn nobody typed, and its answer handed on — the engine's payerOf (two other files have a payerOf of
  // their own), as auto-resume receives it, its two forms there, the reset credit's, and the account a charge is booked under
  'payerOf@src/server/usage-pool-engine.js', 'payerOf@server.js', 'payerOf@src/server/auto-resume.js', 'payerFor@src/server/auto-resume.js', 'billsOn@src/server/auto-resume.js', 'creditAsk', 'chargedOn@src/server/spend-guard.js']);
export const STAGES = Object.freeze(['spend', 'cost', 'readings', 'pool', 'routes', 'pile']);
// [resolver, file, enclosing function, stage, calls] — derived by THIS suite's own scan (231 calls in 204 rows: the ten 66, the census cure's nine 80, the cure 2's net 72, the cure 3's handed-on names 7, the product cure's codexKeyOf 4, piece 7's delivery start 2); the census file names each line
export const ROWS = Object.freeze([
  // B-87fd (3), the cost stage's cure (主开发 r6485): recordUsageAttribution reads the slot ledger's one answer (no resolver of its own) — its two rows left the table
  ['poolCurrentFor', 'src/server/usage-attribution.js', 'oneAnswerFor', 'cost', 1],   // the cure's follow (r6570 2.): a default follower of a pool whose default has NO row (older than the record) — the default member's answer, as the release wrote it
  ['poolCurrentFor', 'src/accounts.js', 'link', 'pile', 1],   // inside poolMemberOfSession: a resolver calling a resolver
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'sessionBillingMember', 'pile', 1],
  ['requestSlotFor', 'src/server/usage-pool-engine.js', 'readingSlotFor', 'pile', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'resolveUsageKey', 'pile', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'wallSlotFor', 'pile', 1],
  ['validateBillingSlot', 'src/server/usage-pool-engine.js', 'readingSlotFor', 'pile', 1],
  ['validateBillingSlot', 'src/server/usage-pool-engine.js', 'requestSlotFor', 'pile', 1],
  ['validateBillingSlot', 'src/server/usage-pool-engine.js', 'sessionBillingMember', 'pile', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'readingSlotFor', 'pile', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'rejectionSlotFor', 'pile', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'requestSlotFor', 'pile', 3],
  ['poolCurrentFor', 'src/accounts.js', 'ensureSessionPoolLink', 'pool', 1],
  ['poolCurrentFor', 'src/accounts.js', 'setPoolTarget', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'crossVerdictNow', 'pool', 1],   // B-d578 F2: crossMoveNow's verdict, shared with the fallback queue's re-judgement
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'gatherPlan', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'pinAllRoadOf', 'pool', 1],   // B-2083 unit B (lane lg-recovery): the member row's one press — the conversation's member now, for the provider check
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'pinAllRoadOf', 'pool', 1],
  ['setConversationPin', 'src/server/usage-pool-engine.js', 'pinAll', 'pool', 1],   // B-2083 unit B: one pin a conversation through the one writer
  ['setConversationPin', 'src/server/usage-pool-engine.js', 'clearPinsTo', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'linkMemberOf', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'refreshCodexForPerson', 'readings', 1],
  // row B-f8f8: the pools' pass is cut in two (poolFacts asks, decidePool decides), and what stands behind a removal is told at its landing (conversations, off, parked)
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'poolFacts', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'decidePool', 'pool', 2],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'notePoolAuthFailure', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'conversations', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'sweepNonMemberLinks', 'pool', 1],
  ['poolMemberOfSession', 'src/server/usage-pool-engine.js', 'poolMemberOfSessionFor', 'pool', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'crossVerdictNow', 'pool', 1],   // B-d578 F2: crossMoveNow's verdict, shared with the fallback queue's re-judgement
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'gatherPlan', 'pool', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'markProofAtWall', 'pool', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'pinRides', 'pool', 1],   // 主开发 r8256 (i): whether a pinned conversation rides off its used-up pin (its link is not its pin)
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'markProofStartBind', 'pool', 1],   // 主开发 r7397 (3): a new conversation's link names the member its start reserved the proof on   // 主开发 r6978: the reset mark's proof at a wall skips the member the conversation is on
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'markProofPlace', 'pool', 1],   // r8256 (i) + r8865 (5): the member a rider's try, or a person's Continue placed as the wall's proof, moves FROM (its link goes back there if the try ends unsent)
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'markProofEnded', 'pool', 1],   // r7999 (3): an unsent try's link goes back only while it still names the marked member
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'claimPressTest', 'pool', 1],   // the owner's ruling of 2026-12-03: the press's try remembers the member its pick's link named, to put it back if the try does not go
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'markTryAnswered', 'pool', 1],   // …and its answer asks whether the link still names the marked member at the turn's end (r8810 (a): served on that member)   // 主开发 r6978: the reset mark's proof at a wall skips the member the conversation is on
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'poolFacts', 'pool', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'decidePool', 'pool', 2],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'payerUnknownNow', 'spend', 1],   // B-b189: does the conversation's link say who pays — asked before a turn nobody typed; never a member
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'payerAnswers', 'spend', 1],   // B-b189: …and does a place a refusal waits for say it again
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'quotaVerdictFor', 'spend', 1],   // the verdict that authorises a billed continue (its own comment: «authorises money»)
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'projectionBillingIndex', 'pool', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'liveQuotaKeyFor', 'readings', 1],   // the key a live quota probe reads (B-b189: the slot's own answer — nobody where the link did not say who pays; it asked the link, else the default, else the pool's own id)
  ['readingSlotFor', 'src/server/usage-pool-engine.js', 'markLimitBannerNow', 'readings', 1],
  ['readingSlotFor', 'src/server/usage-pool-engine.js', 'recordRateLimitEventNow', 'readings', 1],
  ['readingSlotFor', 'src/server/usage-pool-engine.js', 'writeCodexReading', 'readings', 1],
  ['rejectionSlotFor', 'src/server/usage-pool-engine.js', 'markLimitBannerNow', 'readings', 1],
  ['rejectionSlotFor', 'src/server/usage-pool-engine.js', 'recordRateLimitEventNow', 'readings', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'guardReadingTarget', 'readings', 1],   // r8298 (B) / 主开发 r8302 (r8387 MUST 2): the link NOW, once per moved reading — written to the member the link moved to only when its window is that member's
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'rejectionStampFor', 'readings', 1],   // L2 (r8387 MUST 2): a process that holds its member has nothing to judge — the refusal's stamp stands
  ['requestSlotFor', 'src/server/usage-pool-engine.js', 'noteTurnAsk', 'readings', 1],
  ['requestSlotFor', 'src/server/usage-pool-engine.js', 'turnAskedFamily', 'readings', 1],
  ['resolveUsageKey', 'src/server/usage-pool-engine.js', 'probeUsageForAccountKey', 'readings', 1],
  ['resolveUsageKey', 'src/server/usage-pool-engine.js', 'logControlProbe', 'readings', 1],
  // B-87fd's remainder (主开发 r12929 (a)): THE LIVE COST's three pricing sites ask ONE key, liveCostKeyFor (a resolver by §b's law:
  // it reads as an answer and asks resolvers) — the record's one answer at the request's instant. Its three calls ARE the cost stage's
  // rows that were resolveUsageKey's; its own three calls are the pile's (a resolver calling a resolver)
  ['liveCostKeyFor', 'src/server/usage-pool-engine.js', 'onRecord', 'cost', 1],   // the workflow tailer prices each record (its own stamp the request's instant)
  ['liveCostKeyFor', 'src/server/session-brain.js', 'claudeSideEffects', 'cost', 1],   // the live cost of each message (the device feed)
  ['liveCostKeyFor', 'src/server/stdout/claude-stream-json.js', 'attach', 'cost', 1],   // the live cost of each message (the parse)
  ['resolveUsageKey', 'src/server/usage-pool-engine.js', 'liveCostKeyFor', 'pile', 1],   // a conversation that is no pool's: its own key (its account, or the machine's login)
  ['requestSlotFor', 'src/server/usage-pool-engine.js', 'liveCostKeyFor', 'pile', 1],   // a pooled one moved after its request went out: the member it went out on (the record's first move after it)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'liveCostKeyFor', 'pile', 1],   // …else the cost writer's one answer (the process's hold first, then the record)
  ['resolveUsageKey', 'src/server/usage-pool-engine.js', 'probeUsageViaSession', 'readings', 2],
  ['resolveUsageKey', 'src/server/usage-pool-engine.js', 'usageCacheKeyFor', 'readings', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'demoteWalledAccount', 'readings', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'linkHold', 'readings', 1],
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'ladderTargetOf', 'readings', 1],   // r5806: the ladder's target, one ladder an account
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'noteOatFileGen', 'readings', 1],
  ['wallSlotFor', 'src/server/usage-pool-engine.js', 'wallKeyFor', 'readings', 1],
  ['poolMemberOfSession', 'server.js', 'poolAuth', 'routes', 1],
  ['poolMemberOfSession', 'src/routes/provider-models.js', 'accountOfSession', 'routes', 1],
  ['poolMemberOfSession', 'src/server/account-usage-routes.js', '(module)', 'routes', 1],
  ['fireIdentityFor', 'server.js', 'fireIdentity', 'spend', 1],   // auto-resume's dependency row on server.js's wiring line
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'identityOf', 'spend', 1],
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'onMemberReadingFresh', 'spend', 1],
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'wakeWaiting', 'spend', 1],
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'lands', 'spend', 3],   // B-9a24 U1: the press's gate and its one test ask where a conversation's continue lands; + 主开发 r6978: the reset mark's proof's own gate (markProofGate) asks the same; + 主开发 r9062 (2): that gate's landing asked again after its spent fact's write (markProofLandsStill)
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'noteTurnEnd', 'pool', 1],   // B-87fd (1) r5584 (s5): a standing pool-waits stop is kept while the gate's fact of now holds — asked of the gate's own member
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'offerWalk', 'spend', 1],   // B-9a24 U2: an offered reading goes only to the conversations whose continue lands on its account
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'askQueued', 'spend', 1],   // B-9a24 U2b: a queued wake is dropped at its turn when its continue would land on another account; B-54e3 c3a: not known is no other account
  ['sessionBillingMember', 'src/server/usage-pool-engine.js', 'beforeAutoResumeFire', 'spend', 2],
  // ── the census cure (主开发 2026-11-19 04:09Z): the nine names the list lacked, every call a row (derived by this suite's scan) ──
  ['accountOfSession', 'src/routes/provider-models.js', 'cliTarget', 'routes', 1],
  ['accountOfSession', 'src/routes/provider-models.js', 'registerProviderModelRoutes', 'routes', 1],
  ['accountOfSession', 'src/server/channels-engine.js', 'pathBudgetVerdict', 'routes', 1],   // names the account in a refusal's words (its dep is optional)
  ['creditIdentityFor', 'src/server/usage-pool-engine.js', 'recordCodexQuotaSignal', 'readings', 1],
  ['creditIdentityFor', 'src/server/usage-pool-engine.js', 'resetCreditOffer', 'spend', 1],
  ['creditIdentityFor', 'src/server/usage-pool-engine.js', 'lands', 'spend', 1],   // B-54e3 c3a: creditAsk's question to payerOf
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'creditAsk', 'pile', 1],
  ['creditAsk', 'src/server/usage-pool-engine.js', 'resetCreditRung', 'spend', 2],   // B-574d: read again at the spend ledger's landing — the credit's account is still the one whose limit asked
  ['creditIdentityFor', 'src/server/usage-pool-engine.js', 'writeResetCredit', 'spend', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'creditIdentityFor', 'pile', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'holdRemoved', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'off', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'leavingTo', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'noMemberNow', 'spend', 1],   // B-87fd (3) (A) follow (主开发 r6464 3.): the one no-member fact asks the held member first
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'liveQuotaKeyFor', 'pile', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'decidePool', 'pool', 2],   // …and row B-bdfd: does the process hold another member than the one its link is put on (what is told of the move, never where it goes)
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'conversations', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'payerAnswers', 'spend', 1],   // 主开发 r18003: a program that holds a member says who pays, whatever its pool's link does: its wait is over
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'quotaVerdictFor', 'spend', 1],   // the verdict that authorises a billed continue
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'requestHeldRestart', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'requestSlotFor', 'pile', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'sessionBillingMember', 'pile', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'sweepNonMemberLinks', 'pool', 1],
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'cacheFactsOf', 'readings', 1],   // B-87fd (3) r9206: where the next request goes — the one answer
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'noteModelRequest', 'readings', 1],   // …and the member the last request went to
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'noteSignInRefused', 'pool', 1],   // row B-8764: the account a turn ended on
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'goAlong', 'pool', 1],   // …and who else still runs on it where the default came to rest
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'noteSignInServed', 'pool', 1],   // …and the one a turn was served on
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'notePoolAuthFailure', 'pool', 1],   // B-87fd (3), the pool stage's cure (主开发 r9265 / r9268): the member a sign-in failure is booked on
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'poolAlternativeFor', 'pool', 1],   // …the member at the wall the reset credit's verdict asks about (nobody ⇒ unknown)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'setConversationPin', 'pool', 1],   // …and a pin's «current» (a provider's member ⇒ the pin is a cross move)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'terminalPayingItem', 'pool', 1],   // B-ca30 unit 1: the member a terminal conversation stays on (its For-you item when it bills)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'closeTerminalPayingItems', 'pool', 1],   // …and the item's end (it moved: the one answer names another)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'terminalMovePlan', 'pool', 1],   // B-ca30 unit 2: the press plan — the member it stays on (nobody: no move)
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'terminalMovePlan', 'pool', 1],   // …and the target when the wait wanted none: its link's member (the same one it stays on: no target)
  ['servedMemberOf', 'src/server/usage-pool-engine.js', 'terminalWarnHolds', 'pool', 1],   // B-ca30 unit 2 (r9539 (5)): a failed filing's mark holds while the one answer names the same member
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'servedMemberOf', 'readings', 1],   // an engine made without the hub's wire only (a test world; the wiring is pinned)
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'creditIdentityFor', 'pile', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'handleResetCreditResult', 'spend', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'onResetCreditSentRecord', 'spend', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'pickLiveProbeSession', 'readings', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'recordCodexQuotaSignal', 'readings', 3],   // B-f276 r5188: + the held codex wall's own signal (keyed as the release's road keys it; its ring mark is not made)
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'refreshCodexForPerson', 'readings', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'resetCreditCarriers', 'spend', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'unknownHolderOn', 'readings', 1],   // B-87fd follow: the conversation a key's carrier skipped (its held member unknown) — named, never read
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'walkLadderAfterCredit', 'spend', 1],
  ['liveQuotaKeyFor', 'src/server/usage-pool-engine.js', 'writeCodexReading', 'readings', 1],
  ['poolMemberOfSessionFor', 'src/server/usage-pool-engine.js', 'heldPoolMemberFor', 'pile', 1],
  ['poolMemberOfSessionFor', 'src/server/usage-pool-engine.js', 'heldPoolUnknown', 'spend', 1],   // an unknown held member refuses a credit spend — and (B-87fd) files no reading
  ['usageCacheKeyFor', 'src/server/usage-pool-engine.js', 'cacheFactsOf', 'readings', 1],
  ['usageCacheKeyFor', 'src/server/usage-pool-engine.js', 'markLimitBannerNow', 'readings', 1],
  ['usageCacheKeyFor', 'src/server/usage-pool-engine.js', 'noteLateFact', 'readings', 1],
  ['usageCacheKeyFor', 'src/server/usage-pool-engine.js', 'recordRateLimitEventNow', 'readings', 2],
  ['usageCacheKeyFor', 'src/server/usage-pool-engine.js', 'wallSlotFor', 'pile', 1],
  ['usageCacheKeyFor', 'src/server/spend-room-read.js', 'weekFor', 'readings', 1],   // a team's share of the day (src/server/team-day.js): whose week's size a member that runs on no pool counts with
  ['usageCacheKeyFor', 'src/server/spend-room-read.js', 'eachOf', 'readings', 1],   // which accounts the members of a team draw on, for the head of its page
  ['usageCacheKeyFor', 'src/server/spend-room-read.js', 'paidNow', 'readings', 1],   // is the next request of a member billed by use: what its team's right to that is asked of (src/server/team-pay.js)
  ['usageCacheKeyFor', 'src/server/spend-room-read.js', 'paysByUse', 'readings', 1],   // …and whether it runs on one paid by use, which that share does not hold
  ['usageCacheKeyFor', 'src/server/spend-room-read.js', 'roomFor', 'readings', 1],   // `vibespace-team room`: which account a member that runs on no pool is billed to — the row its week is read from
  ['usageCacheKeyFor', 'src/server/delivery-wake.js', 'startOne', 'readings', 1],   // piece 7 (deliveries resume): the account's limit scope for the quota verdict — met my census at .413 checkpoint 2
  ['wallKeyFor', 'src/server/usage-pool-engine.js', '_wallScope', 'readings', 1],
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'creditIdentityFor', 'pile', 1],
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'demoteWalledAccount', 'readings', 1],
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'fireIdentityFor', 'pile', 1],
  ['poolCurrent', 'server.js', 'poolDefault', 'routes', 1],
  ['poolCurrent', 'src/accounts.js', '_healPoolsAfterRemoval', 'pool', 1],
  ['poolCurrent', 'src/accounts.js', '_poolLoginCandidates', 'pool', 1],
  ['poolCurrent', 'src/accounts.js', 'cliHomes', 'pool', 1],   // B-0444: the home a NEW conversation of a pool would run under (its current member's) — the menu's list, never a bill
  ['poolCurrent', 'src/accounts.js', '_resolveHomeSpawn', 'spend', 1],   // the member a home spawn bills
  ['poolCurrent', 'src/accounts.js', 'evaluateOnHost', 'pool', 1],
  // (B-360d, lane chrome-157: list()'s poolCurrent row LEFT — the roster's pool row reads the KEPT link target, read off the loop)
  ['poolCurrent', 'src/accounts.js', 'migrateManualPools', 'pool', 1],
  ['poolCurrent', 'src/accounts.js', 'poolCurrentFor', 'pile', 1],
  ['poolCurrent', 'src/accounts.js', 'poolMemberOfSession', 'pile', 1],
  ['poolCurrent', 'src/accounts.js', 'resolveForSpawn', 'spend', 1],   // the member a NEW spawn bills
  ['poolCurrent', 'src/accounts.js', 'setPoolTarget', 'pool', 1],
  ['poolCurrent', 'src/accounts.js', 'unplacedOf', 'pool', 1],
  ['poolCurrent', 'src/accounts.js', 'updatePool', 'pool', 1],
  ['poolCurrent', 'src/server/account-usage-routes.js', '(module)', 'routes', 3],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'creditIdentityFor', 'pile', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'fallbackDefaultTarget', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'holdRemoved', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'leavingTo', 'pool', 2],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'poolFacts', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'startFacts', 'pool', 1],   // B-04b2: what a start's chooser will ask, asked for the files' names (run-reads wouldAsk): the answer goes nowhere
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'decidePool', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'memberRemoved', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'conversations', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'notePoolAuthFailure', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'ownLanded', 'pool', 1],   // row B-f8f8: …and asked again where the conversation's own link has landed
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'noteSignInRefused', 'pool', 1],   // row B-8764: the default a refused sign-in moves (its member is the one answer, below)
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'poolChooserForModel', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'poolDefaultOf', 'pool', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'sealedOrdersFor', 'pool', 2],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'refreshCodexForPerson', 'readings', 1],
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'requestHeldRestart', 'pool', 1],   // the held road's target with no cross carry: the conversation's link now (B-87fd r5961 (b))
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'resetCreditPreview', 'spend', 1],
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'sweepNonMemberLinks', 'pool', 1],
  ['poolCurrent', 'src/ws-create.js', 'createBody', 'spend', 1],   // the account a created conversation is bound to
  // ── the census cure 2 (主开发 2026-11-19 05:27Z / 05:43Z): the answers' own calls, every one a row ──
  ['_resolveHomeSpawn', 'src/accounts.js', 'resolveForSpawn', 'pile', 1],
  ['_wallScope', 'src/server/usage-pool-engine.js', 'beforeAutoResumeFire', 'spend', 1],
  ['_wallScope', 'src/server/usage-pool-engine.js', 'beforeClaimFire', 'spend', 1],   // B-9a24 U1: the press's own gate
  ['_wallScope', 'src/server/usage-pool-engine.js', 'gateOnFiled', 'spend', 1],   // r5798: the offer road's gate on the filed reading (no read)
  ['_wallScope', 'src/server/usage-pool-engine.js', 'armOwed', 'pool', 1],
  ['_wallScope', 'src/server/usage-pool-engine.js', 'onWalledTurn', 'readings', 1],
  ['_wallScope', 'src/server/usage-pool-engine.js', 'sessionWallVerdict', 'readings', 1],
  ['authorizeSpendBatch', 'src/server/auto-resume.js', 'resumeBatch', 'spend', 2],
  ['authorizeSpendBatch', 'src/server/auto-resume.js', 'pressSpend', 'spend', 1],   // B-9a24 U1: the press's one test asks the bulk resume's attended door
  ['authorizeSpend', 'src/server/auto-resume.js', 'spendOk', 'spend', 1],   // auto-resume charges the continue to the verdict's identity
  ['authorizeSpend', 'src/server/conversation-deliver.js', 'attemptRetry', 'spend', 1],
  ['authorizeSpend', 'src/server/conversation-deliver.js', 'deliverToConversation', 'spend', 1],
  ['authorizeSpend', 'src/server/conversation-deliver.js', 'whenItsTurn', 'spend', 1],   // B-54e3 c3a (主开发 r16118 (A)): a listed wake asks whether its turn on the account has come (nothing held)
  ['authorizeSpend', 'src/server/worker-dispatch.js', 'dispatch', 'spend', 1],
  ['authorizeSpend', 'src/server/worker-dispatch.js', 'askOwedCompaction', 'spend', 1],   // B-ef83 unit 1 (i): the owed compaction's one ask at the gate's lift
  ['billingIdentity@server.js', 'server.js', 'sessionAuth', 'pile', 1],
  ['billingIndex@src/server/auto-cli-loop.js', 'src/server/auto-cli-loop.js', 'tick', 'readings', 1],
  ['chooseDefault@src/accounts.js', 'src/accounts.js', '_healPoolsAfterRemoval', 'pool', 1],
  ['cliTarget', 'src/routes/provider-models.js', 'cliDoor', 'routes', 1],
  ['demoteWalledAccount', 'src/server/usage-pool-engine.js', 'onWalledTurn', 'readings', 1],
  ['fallbackDefaultTarget', 'src/server/account-usage-routes.js', '(module)', 'routes', 1],
  ['fallbackDefaultTarget', 'src/server/account-usage-routes.js', 'chooseDefault', 'pile', 3],   // B-e381 (r4680): + the kept folder's wipe door — the DELETE route's own chooser, for the same heal; .468: + the answer about a new sign-in taken back (the row that was made is removed), the same chooser again
  ['fallbackDefaultTarget', 'src/server/usage-pool-engine.js', 'memberRemoved', 'pool', 1],
  ['fallbackDefaultTarget', 'src/server/usage-pool-engine.js', 'poolChooserForModel', 'pile', 5],   // B-87fd (1) r5525: + the two answers for the DEFAULT under «never» (a lapsed one, a signed-out one) — the fallback's park or the refusal
  ['poolChooserForModel', 'src/server/usage-pool-engine.js', 'startTakesTry', 'pool', 1],   // 主开发 r8033 L3: the press's promise asks the start's own decision (proofAsk) — one call, in a loop over no model and each seed family
  ['poolChooserForModel', 'src/server/usage-pool-engine.js', 'fallbackBackVerdict', 'pool', 1],   // B-d578 F3a: the new-conversation verdict of the first model (verdictOnly)
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'fallbackBackVerdict', 'pool', 1],   // B-d578 F3a small (r3338 (2)): the pool's default — a lapsed one is said, never a silent stay
  ['fallbackBackVerdict', 'src/server/usage-pool-engine.js', 'fallbackBackTarget', 'pool', 1],   // the target is the verdict's `to`
  ['fallbackBackVerdict', 'src/server/usage-pool-engine.js', 'judgeFallbackReturns', 'pool', 1],   // B-d578 F3a: each pass judges coming back
  ['fallbackBackTarget', 'src/server/usage-pool-engine.js', 'executeFallbackBack', 'pool', 2],   // B-d578 F3a: re-judged at the move, and again after its record landed
  ['fallbackBackVerdict', 'src/server/usage-pool-engine.js', 'fallbackMoveBack', 'pool', 1],   // B-d578 F3a: the person's press (F3b's page)
  ['fallbackBackVerdict', 'src/server/usage-pool-engine.js', 'fallbackStatus', 'pool', 1],   // B-d578 F3a: the pool row's count of those that can come back
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'judgeFallbackReturns', 'pool', 1],   // B-d578 F3a: a conversation held by a fallback provider
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'executeFallbackBack', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'fallbackMoveBack', 'pool', 1],
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'fallbackStatus', 'pool', 1],
  ['poolMemberOfSession', 'src/server/usage-pool-engine.js', 'fallbackFactOf', 'pool', 1],   // B-54e3 U1c: the same, for a list (from memory)
  ['poolMemberOfSession', 'src/server/usage-pool-engine.js', 'shownCacheFactsOf', 'readings', 1],   // B-54e3 U1c: whose billing state a row's cache time is inferred from (from memory)
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'fallbackFactOf', 'pool', 1],   // B-d578 r3918: the conversation's own strip — is it held by a fallback provider
  ['fallbackBackVerdict', 'src/server/usage-pool-engine.js', 'fallbackFactOf', 'pool', 1],   // B-d578 r3918: the member that can take it back NOW (the pool row's verdict)
  ['fireIdentity@src/server/auto-resume.js', 'src/server/auto-resume.js', 'identityFor', 'pile', 1],
  ['billsOn@src/server/auto-resume.js', 'src/server/auto-resume.js', 'attemptFire', 'spend', 1],
  ['billsOn@src/server/auto-resume.js', 'src/server/auto-resume.js', 'deliver', 'spend', 2],   // B-54e3 c3a: …and asked again where nothing was sent because its payer was not known any more: whose lift it waits for
  ['identityFor@src/server/auto-resume.js', 'src/server/auto-resume.js', 'fireNowOnClaim', 'spend', 1],   // B-9a24 U1 follow (r5474): the press's test asks the breaker its own reason on the identity it lands on
  ['payerFor@src/server/auto-resume.js', 'src/server/auto-resume.js', 'breakerSays', 'spend', 1],   // B-9a24 U2b: the queue asks the breaker its word on the identity a continue lands on before it queues it
  ['identityFor@src/server/auto-resume.js', 'src/server/auto-resume.js', 'resumeBatch', 'spend', 3],   // r11645: + the look on the record's yes (the account the batch authorized moved ⇒ not delivered)
  ['billsOn@src/server/auto-resume.js', 'src/server/auto-resume.js', 'notNow', 'spend', 1],   // r11646: the delivery's re-check on its record's yes — the account the spend was authorized on, asked again
  ['identityFor@src/server/auto-resume.js', 'src/server/auto-resume.js', 'stoppedRows', 'pile', 1],
  ['identityFor@src/server/auto-resume.js', 'src/server/auto-resume.js', 'payerFor', 'pile', 1],   // B-54e3 c3a: a hub that hands no payerOf
  ['payerOf@src/server/auto-resume.js', 'src/server/auto-resume.js', 'payerFor', 'pile', 1],
  ['payerOf@server.js', 'server.js', 'payerOf', 'pile', 1],
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'factsOf', 'pile', 1],   // B-54e3 c3a: authorize's facts, asked in one look on what the hub knows
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'yesStands', 'spend', 1],   // B-54e3 c3a: may a parked message still go on the yes of its first try — only while it is the newest of the account it would bill now
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'authorizeBatch', 'pile', 1],
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'running', 'spend', 2],   // B-574d U2b: whom each turn that runs now bills, for the line on an account not proven yet
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'linesUp', 'spend', 1],   // …and whom one of many that a person's press wakes would bill: does it have to wait there
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'chargedOn', 'pile', 1],   // B-54e3 c3a: whom a charge is booked under — the one handed with it, else the one its hold was given for
  ['chargedOn@src/server/spend-guard.js', 'src/server/spend-guard.js', 'note', 'spend', 1],
  ['identityFor@src/server/spend-guard.js', 'src/server/spend-guard.js', 'previewBatch', 'spend', 1],
  ['identityOf@src/server/spend-guard.js', 'src/server/spend-guard.js', 'identityFor', 'pile', 1],
  ['poolAuth@src/harnesses/claude.js', 'src/harnesses/claude.js', 'claudeBillingIdentity', 'pile', 1],
  ['poolAuth@src/harnesses/codex.js', 'src/harnesses/codex.js', 'codexBillingIdentity', 'pile', 1],
  ['poolDefaultOf', 'src/server/usage-pool-engine.js', 'behindSwitch', 'readings', 2],
  ['projectionBillingIndex', 'src/server/auto-cli-loop.js', 'billingIndex', 'pile', 1],
  ['projectionBillingIndex', 'src/server/usage-pool-engine.js', 'projectionRereadFor', 'readings', 1],
  ['refreshCodexForPerson', 'src/routes/reset-credit.js', 'registerResetCreditRoutes', 'routes', 1],
  ['resetCreditOffer', 'server.js', 'resetCreditOffer', 'pile', 1],
  ['resetCreditOffer', 'src/server/auto-resume.js', 'armIfEnabled', 'spend', 1],
  ['resetCreditPreview', 'src/routes/reset-credit.js', 'registerResetCreditRoutes', 'routes', 1],
  ['resetCreditPreview', 'src/server/usage-pool-engine.js', 'consumeResetCreditFor', 'spend', 1],
  ['resolveForSpawn', 'src/accounts.js', 'step', 'spend', 1],   // B-04b2: resolveForStart's one step
  ['poolCurrent', 'src/accounts.js', '_startAsks', 'pool', 1],   // B-04b2: asked for the file's name alone (run-reads wouldAsk): nothing is answered
  ['poolCurrentFor', 'src/accounts.js', '_startAsks', 'pool', 1],
  ['resolveForStart', 'src/server/cli-models-door.js', 'listOnce', 'readings', 1],
  ['resolveForStart', 'src/server/cli-usage-door.js', 'readOnce', 'readings', 1],
  ['resolveForStart', 'src/server/permission-rules.js', 'runOracle', 'spend', 1],
  ['resolveForStart', 'src/ws-create.js', 'createBody', 'spend', 1],
  ['resolveForSpawn', 'src/server/cli-models-door.js', 'listOnce', 'readings', 1],   // a model-list probe spawned under the account
  ['resolveForSpawn', 'src/server/cli-usage-door.js', 'readOnce', 'readings', 1],   // a usage probe spawned under the account
  ['resolveForSpawn', 'src/server/permission-rules.js', 'runOracle', 'spend', 1],   // the account the permission oracle's billed check runs under
  ['resolveForSpawn', 'src/ws-create.js', 'createBody', 'spend', 1],   // the account a created conversation spawns under
  ['resolveForSpawn', 'src/ws-create.js', 'canStart', 'spend', 1],   // r15131: a restart nobody pressed asks whether the account picked for the conversation can start here
  ['sessionAuth@server.js', 'server.js', 'activeSessionsPayload', 'routes', 1],
  ['sessionAuth@src/routes/sessions.js', 'src/routes/sessions.js', 'setup', 'routes', 1],
  ['setConversationPin', 'src/server/account-usage-routes.js', '(module)', 'routes', 1],
  ['setConversationPin', 'src/server/account-usage-routes.js', 'pinRoad', 'routes', 1],   // B-2083 unit A: the pin road handed to the automation verb conversations.pin
  ['spendGuard.authorizeBatch', 'server.js', 'authorizeSpendBatch', 'pile', 1],
  ['spendGuard.authorize', 'server.js', 'authorizeSpend', 'pile', 2],
  ['spendGuard.authorize', 'src/server/delivery-wake.js', 'askGuard', 'spend', 1],   // piece 7: the guard's probe before a delivery starts (hold: false); B-b189: the one probe, a name of its own — also asked where who pays cannot be told
  // B-87fd, the server-side restart (r5804): the door counts each restart on the member it lands on (its link's member now), and its
  // own line names both members — the hub's road names the member it restarted on
  ['spendGuard.authorize', 'src/server/usage-pool-engine.js', 'sendColdRestart', 'spend', 2],   // the page's count; B-54e3 c3a: …and a restart whose payer the hub does not know, refused by that
  // B-54e3 c3a (主开发 r16118 M2): where it lands and whom that bills are one question, asked once of what the hub knows; «lands» is what each hands to it
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'sendColdRestart', 'spend', 1],
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'hubStart', 'spend', 1],   // …read again at its start in the line
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'askRestartsAtLanding', 'pool', 1],   // B-574d: a restart held for the spend ledger, or for what the hub knows of who pays, asked again at its landing
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'askRestartsOwed', 'pool', 1],   // B-4b27: a plain restart that gave way to a turn, or that its page never made, asked again — where it lands now
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'lands', 'spend', 4],
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'ask', 'pile', 1],
  ['fireIdentityFor', 'src/server/usage-pool-engine.js', 'ask', 'pile', 1],
  ['spendGuard.authorize', 'src/server/usage-pool-engine.js', 'hubStart', 'spend', 1],   // the hub's count, at its own start in the line
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'pinLands', 'pool', 1],   // B-3fc9: a person's pin takes a plain restart, but for one of another provider than the link's member
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'besidePin', 'pool', 1],   // …and where the pool put it, for a pin the guard refuses
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'besidePin', 'pool', 1],   // …which is no place for a restart where its process is with that one
  ['pinLands', 'src/server/usage-pool-engine.js', 'sendColdRestart', 'spend', 1],   // B-3fc9: …and each asks it: the restart is judged and counted on the pin it lands on
  ['besidePin', 'src/server/usage-pool-engine.js', 'sendColdRestart', 'spend', 1],   // …or, where the guard refuses the pin, on the member the pool put it on
  ['pinLands', 'src/server/usage-pool-engine.js', 'hubStart', 'spend', 1],   // …the same two, read again at its start in the line
  ['besidePin', 'src/server/usage-pool-engine.js', 'hubStart', 'spend', 1],   // …
  ['pinLands', 'src/server/usage-pool-engine.js', 'requestHeldRestart', 'pool', 1],   // …the held road's target
  ['pinLands', 'src/server/usage-pool-engine.js', 'notMade', 'pool', 1],   // …the place its line names
  ['pinLands', 'src/server/usage-pool-engine.js', 'wayNow', 'pool', 1],   // …the place the door's words name
  ['pinLands', 'src/server/usage-pool-engine.js', 'terminalMovePlan', 'pool', 1],   // …the place a terminal's confirm names
  ['pinLands', 'src/server/usage-pool-engine.js', 'conversations', 'pool', 1],   // …of one off a member that was taken out
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'sendColdRestart', 'pool', 1],   // …and none is asked where its process is with its pin
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'hubStart', 'pool', 1],   // …the same at its start in the line
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'conversations', 'pool', 1],   // B-3fc9: does the own link of a conversation whose process holds a member that was taken out name one too
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'askRestartsOwed', 'pool', 1],   // …and whether that still differs from the member it holds
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'thereAlready', 'pool', 1],   // B-4b27: is a plain restart's process with the member it is to land on already: the one it holds
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'thereAlready', 'pool', 1],   // …else the link it reads
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'passAsks', 'pool', 1],   // B-4b27 (主开发 r17021): does a pass decide this restart anew: is the member its process holds one the pool lists no more
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'asksAgain', 'pool', 1],   // …who asks again, for a wait's line: how long a page's misses of the place it lands on rest
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'asksAgain', 'pool', 1],   // …and whether the pool asks it again at a limit: only of a member it knows the process to hold
  ['poolCurrent', 'src/server/usage-pool-engine.js', 'claimColdRestarts', 'pool', 4],   // B-4b27: where a restart the person's own page was handed lands: the pool's default, for the line where it was not made; row B-0848: …and for the line of one an open terminal holds up; B-8c35: and of one whose window went on, which is not handed out
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'notMade', 'pool', 1],   // …and where that link goes when a page's time to restart it is over, for the line
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'askRestartsAtLanding', 'pool', 1],   // …and whether that still differs from the member it holds
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'restartLine', 'pool', 1],
  ['linkMemberOf', 'src/server/usage-pool-engine.js', 'wayNow', 'pool', 1],   // B-574d (主开发 r16801): where a restart ahead of a person's press takes the conversation, for the door's words
  ['heldPoolMemberFor', 'src/server/usage-pool-engine.js', 'restartLine', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'applyCrossMove', 'pool', 1],   // B-87fd r6039 (2): where the link points before the move (its undo's target)
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'waited', 'pool', 1],
  ['poolCurrentFor', 'src/server/usage-pool-engine.js', 'go', 'pool', 1],   // r6083 (d): the go asks the link still names what it named when the move was made   // …and the undo puts it back only while it still names the move's member
  // B-4373 step 2 (r13915): a member-bound pool's own move at a limit — counted on the account it lands on (its identity, named once)
  ['spendGuard.authorize', 'src/server/usage-pool-engine.js', 'boundMoveByPool', 'spend', 1],
  ['payerOf@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'boundMoveByPool', 'spend', 1],
  // B-4373 the move a hub stop cut (r14145): the start's road — the cut move's one note, counted on the account it landed on
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'resumeCutMoves', 'spend', 1],
  // r14190 (B) 2: an earlier pool move's note still owed (it landed, its note threw), noted before a later move writes over its field
  ['wallKeyFor', 'src/server/usage-pool-engine.js', 'notePriorField', 'spend', 1],
  ['spendGuard.authorize', 'src/agent-routes.js', 'dispatcher', 'spend', 1],
  ['spendGuard.authorize', 'src/agent-routes.js', 'askSpend', 'spend', 1],   // B-574d: the stop nudge's one ask, asked again by the spend ledger's landing
  ['spendGuard.authorize', 'src/server/name-ask.js', 'askSpend', 'spend', 1],   // row B-333c: Claude is asked once for the name of a new chat
  ['spendGuard.authorize', 'src/server/conversation-ops.js', 'askSpend', 'spend', 1],   // B-574d: an automation key's open, the same
  ['spendGuard.authorize', 'src/server/stash-handover.js', 'handOverGroups', 'spend', 1],
  ['spendGuard.authorize', 'src/server/usage-pool-engine.js', 'writeResetCredit', 'pile', 1],
  ['spendGuard.authorize', 'src/server/usage-pool-engine.js', 'writeResetCreditViaHelper', 'spend', 1],
  ['stoppedPlan', 'src/server/auto-resume.js', 'resumeBatch', 'spend', 1],
  ['stoppedPlan', 'src/server/bulk-resume-routes.js', 'stopped', 'routes', 1],   // the bulk dialog's plan for the page
  ['stoppedRows', 'src/server/auto-resume.js', 'stoppedPlan', 'pile', 1],
  ['writeCodexReading', 'src/server/usage-pool-engine.js', 'onResetCreditHelperDone', 'readings', 1],
  ['writeCodexReading', 'src/server/usage-pool-engine.js', 'writeResetCreditViaHelper', 'spend', 1],
  ['writeCodexReading', 'src/server/usage-pool-engine.js', 'writeSnap', 'pile', 1],
  ['writeResetCredit', 'src/server/usage-pool-engine.js', 'consumeResetCreditFor', 'spend', 1],
  ['writeResetCredit', 'src/server/usage-pool-engine.js', 'resetCreditRung', 'spend', 1],
  ['writeSnap@src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js', 'recordCodexQuotaSignal', 'readings', 2],
  // ── the census cure 3 (主开发 2026-11-19 09:12Z): the chooser handed on, its received names' calls ──
  ['poolChooser@src/ws-create.js', 'src/ws-create.js', 'chooseMember', 'pile', 1],   // ws-create's chooseMember arrow calls the engine's chooser it received
  ['poolChooser@src/ws-create.js', 'src/ws-create.js', 'createBody', 'pile', 1],   // B-d578 F2 cure (r2939 (1)): the create asks the engine's chooser for the fallback move's RECORD (carryRecord) — no member is chosen there
  ['chooseMember@src/accounts.js', 'src/accounts.js', 'resolveForSpawn', 'pile', 4],   // the member a new pooled start bills (+1, B-d578 F2: the PEEK before the self-heal — the fallback a conversation was moved to, nothing else)
  ['chooseMember@src/accounts.js', 'src/accounts.js', '_resolveHomeSpawn', 'pile', 1],
  ['chooseMember@src/accounts.js', 'src/accounts.js', '_resolveMemberBoundSpawn', 'pile', 1],   // B-4373 unit A: a member-bound pool's start — the pick (decideBoundStart) IS the real account the spawn binds
  ['_resolveMemberBoundSpawn', 'src/accounts.js', '_resolveHomeSpawn', 'pile', 1],   // B-4373 unit A: its answer is the home spawn's (the member as the account, the pool a mark)
  ['chooseMember@src/accounts.js', 'src/accounts.js', 'activeAlt', 'pile', 1],   // resolveForSpawn's own closure (INNER)
  ['chooseMember@src/accounts.js', 'src/accounts.js', 'updatePool', 'pool', 1],   // the pool's default pointed at the chooser's pick
  // ── B-87fd's product cure: the pooled codex reading filed under the member its process holds ──
  ['poolMemberOfSession', 'src/usage-routes.js', 'codexKeyOf', 'pile', 1],
  ['codexKeyOf@src/usage-routes.js', 'src/usage-routes.js', 'summarizeCodexRateLimits', 'readings', 3],   // the live wrapper's limits; a rollout line its live process made, else the thread's recorded account
]);

// THE HOMES (主开发 2026-11-19 09:12Z: the net reads a caller by name AND file): the file(s) where each resolver not scoped by «@file»
// is DEFINED — a function, a method, an arrow, a dependency row. A same-named function in another file is another function.
export const HOME = Object.freeze({
  "fireIdentityFor": ["src/server/usage-pool-engine.js"],
  "sessionBillingMember": ["src/server/usage-pool-engine.js"],
  "resolveUsageKey": ["src/server/usage-pool-engine.js"],
  "validateBillingSlot": ["src/server/usage-pool-engine.js"],
  "wallSlotFor": ["src/server/usage-pool-engine.js"],
  "rejectionSlotFor": ["src/server/usage-pool-engine.js"],
  "requestSlotFor": ["src/server/usage-pool-engine.js"],
  "readingSlotFor": ["src/server/usage-pool-engine.js"],
  "poolCurrentFor": ["src/accounts.js"],
  "poolMemberOfSession": ["src/accounts.js"],
  "heldPoolMemberFor": ["src/server/usage-pool-engine.js"],
  "creditIdentityFor": ["src/server/usage-pool-engine.js"],
  "creditAsk": ["src/server/usage-pool-engine.js"],   // B-54e3 c3a
  "wallKeyFor": ["src/server/usage-pool-engine.js"],
  "poolMemberOfSessionFor": ["src/server/usage-pool-engine.js"],
  "liveQuotaKeyFor": ["src/server/usage-pool-engine.js"],
  "usageCacheKeyFor": ["src/server/usage-pool-engine.js"],
  "linkMemberOf": ["src/server/usage-pool-engine.js"],
  "servedMemberOf": ["src/server/usage-pool-engine.js"],
  "liveCostKeyFor": ["src/server/usage-pool-engine.js"],   // B-87fd's remainder (主开发 r12929 (a))
  "accountOfSession": ["src/routes/provider-models.js"],
  "poolCurrent": ["src/accounts.js"],
  "poolDefaultOf": ["src/server/usage-pool-engine.js"],
  "_resolveHomeSpawn": ["src/accounts.js"],
  "_resolveMemberBoundSpawn": ["src/accounts.js"],
  "resolveForSpawn": ["src/accounts.js"],
  "resolveForStart": ["src/accounts.js"],   // B-04b2: the same choice for a start that can wait, its files read beside the loop
  "poolChooserForModel": ["src/server/usage-pool-engine.js"],
  "fallbackDefaultTarget": ["src/server/usage-pool-engine.js"],
  "fallbackBackVerdict": ["src/server/usage-pool-engine.js"],   // B-d578 F3a small (r3338 (2)): the way back's verdict WITH its reason (no first model, family unknown, the default lapsed, no member)
  "fallbackBackTarget": ["src/server/usage-pool-engine.js"],   // B-d578 F3a: the member a conversation on the fallback comes BACK to (the chooser's new-conversation verdict, then memberCanServe)
  "_wallScope": ["src/server/usage-pool-engine.js"],
  "pinLands": ["src/server/usage-pool-engine.js"],   // B-3fc9
  "besidePin": ["src/server/usage-pool-engine.js"],
  "cliTarget": ["src/routes/provider-models.js"],
  "setConversationPin": ["src/server/usage-pool-engine.js"],
  "resetCreditOffer": ["server.js", "src/server/usage-pool-engine.js"],
  "writeResetCredit": ["src/server/usage-pool-engine.js"],
  "writeCodexReading": ["src/server/usage-pool-engine.js"],
  "demoteWalledAccount": ["src/server/usage-pool-engine.js"],
  "refreshCodexForPerson": ["src/server/usage-pool-engine.js"],
  "resetCreditPreview": ["src/server/usage-pool-engine.js"],
  "projectionBillingIndex": ["src/server/usage-pool-engine.js"],
  "claudeBillingIdentity": ["src/harnesses/claude.js"],
  "codexBillingIdentity": ["src/harnesses/codex.js"],
  "authorizeSpend": ["server.js"],
  "authorizeSpendBatch": ["server.js"],
  "stoppedRows": ["src/server/auto-resume.js"],
  "stoppedPlan": ["src/server/auto-resume.js"],
});
const isAnswerAt = (name, file) => RESOLVERS.includes(`${name}@${file}`) || (Object.prototype.hasOwnProperty.call(HOME, name) && HOME[name].includes(file));

const KW = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'else', 'try']);
const FN = /^\s*(?:async\s+)?function\s+(\w+)\s*\(|^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>|^\s*(\w+)\s*\([^)]*\)\s*\{\s*(?:\/\/.*)?$|^\s{2,}(\w+)\s*:\s*(?:async\s*)?\(/;
const HEAD = /^\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{/;   // a one-line method's head, read on the call's own line only
const DEP = /(\w+)\s*:\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>/g;   // a dependency row on a wiring line («fireIdentity: (id, s2) => …»)
/** the function that encloses the call at line `i` (its text before the call = `before`): the call's OWN line first — the last
 *  dependency row before it (a wiring line hands many), a one-line function or a same-line arrow encloses its call (the
 *  adversarial read: the scan began a line above, so those were filed under the function before them) — then upward */
// WALKING UP from the call (the confirming read: a one-line function, an inner arrow or an `if` block closed or open between
// the call and its function named the wrong caller): each `}` met waits for its `{`; a `{` with none waiting opens a block that
// is still open at the call. The caller is the nearest FUNCTION HEAD whose own brace is such a block (a multi-line head: the
// `) {` line's brace, claimed by the head above it); an `if` / a callback / an object literal is passed by. Strings, template
// text and a line comment are set aside first — a census's approximation.
const STR = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
function openersOf(text, st) {
  const t = String(text).replace(STR, '""').replace(/\/\/.*$/, '');
  let opened = 0;
  for (let k = t.length - 1; k >= 0; k--) {
    const c = t[k];
    if (c === '}') st.depth++;
    else if (c === '{') { if (st.depth > 0) st.depth--; else opened++; }
  }
  return opened;
}
function enclosing(L, i, before) {
  const deps = [...before.matchAll(DEP)];
  if (deps.length) return deps[deps.length - 1][1];
  const st = { depth: 0 };
  const openHere = openersOf(before, st);
  const fn = FN.exec(before), own = fn || HEAD.exec(before);
  const arrow = !!(fn && fn[2]);   // a same-line arrow encloses its expression body; a function only while its brace is open
  if (own) { const g = own.slice(1).find(Boolean); if (!KW.has(g) && (arrow || openHere > 0)) return g; }
  let headPending = false;   // a `) {` line's open brace, waiting for the head above it
  for (let j = i - 1; j >= 0; j--) {
    const opened = openersOf(L[j], st);
    const m = FN.exec(L[j]);
    const g = m ? m.slice(1).find(Boolean) : null;
    if (m && !KW.has(g) && (opened > 0 || headPending)) return g;
    if (opened > 0) headPending = /^\s*\)/.test(L[j]) && !(m && KW.has(g));
  }
  return '(module)';
}
/** THE CENSUS over `files` (repo-relative) read through `readOf` → Map key «resolver|file|caller» → count */
// THE FORMS A CALL TAKES (主开发 2026-11-19 05:27Z): a plain call, an optional call, call / apply, and a bind (the bound function
// is the resolver's answer handed on) are each a call of the name. A resolver given as «name@file» is a GENERIC name read only in
// that file (its own module's closure or dependency, e.g. the spend guard's identityFor).
export const CALL_FORMS = Object.freeze(['(', '?.(', '.call(', '.apply(', '.bind(']);
// THE GAPS, said (a call the scan cannot see — each is found by reading, not here):
//   · an ALIAS in a variable — `const f = poolCurrentFor; f(x)`: the alias's calls are no row (the name's own reference is no call);
//   · an arrow whose body starts on the NEXT line — `const pick = (s) =>\n  poolCurrent(s)`: the call is a row, filed under the
//     function around the arrow (a head without a brace on its line is no enclosing head);
//   · an arrow assigned to a FIELD — `o.pick = (s) => poolCurrent(s)`: the same, filed under the function around it.
export const GAPS = Object.freeze(['a handed-on name declared in another file than the one that receives it (§f reads the name)', 'an alias of a resolver in a variable (account-usage-routes\' «decide», handed on as chooseMember: its receiver is declared)', 'an arrow whose body starts on the next line (filed under the function around it)', 'an arrow assigned to a field (filed under the function around it)', 'an arrow inside a conditional expression (filed under the function around it — account-usage-routes\' decide, under (module))', 'a resolver handed on through a variable, not its own name (the handed-on leg reads a resolver\'s own name only)']);
// ONE regex pass per file says which names it holds (a substring search per name and form, per file, cost seconds)
const NAMES_RE = new Map();
export function namesIn(text, names) {
  let re = NAMES_RE.get(names);
  if (!re) {
    const alt = [...new Set(names.map((e) => String(e).split('@')[0]))].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.$]/g, '\\$&')).join('|');
    re = new RegExp(`(?<![\\w$])(${alt})(?:\\(|\\?\\.\\(|\\.call\\(|\\.apply\\(|\\.bind\\()`, 'g');
    NAMES_RE.set(names, re);
  }
  const out = new Set();
  for (const m of String(text).matchAll(re)) out.add(m[1]);
  return out;
}
export function census(files, readOf, names = RESOLVERS) {
  const out = new Map();
  for (const f of files) {
    let text = ''; try { text = readOf(f); } catch { continue; }
    const here = names.map((e) => [String(e).split('@')[0], e, String(e).includes('@') ? String(e).slice(String(e).indexOf('@') + 1) : null]).filter(([, , only]) => !only || only === f);
    // only the names this file holds, in only the forms it holds (a file with one name is read for that one — the scan's cost)
    const found = namesIn(text, names);
    const present = here.filter(([n]) => found.has(n)).map(([n, e]) => [n, e, CALL_FORMS.filter((form) => text.includes(n + form))]).filter(([, , forms]) => forms.length);
    if (!present.length) continue;
    const L = text.split('\n');
    L.forEach((line, i) => {
      const t = line.trimStart();
      if (t.startsWith('//') || t.startsWith('*')) return;
      for (const [n, e, forms] of present) {
        if (!line.includes(n)) continue;
        for (const form of forms) {
          let at = line.indexOf(n + form);
          while (at >= 0) {
            const before = line.slice(0, at);
            const isDef = form === '(' && (/function\s+$/.test(before) || (new RegExp('^\\s*(?:async\\s+)?' + n.replace(/[$]/g, '\\$') + '\\s*\\([^)]*\\)\\s*\\{').test(line) && /^\s*(?:async\s+)?$/.test(before)));
            const word = at > 0 && /[\w$]/.test(line[at - 1]);
            if (!isDef && !word) {
              const k = `${e}|${f}|${enclosing(L, i, before)}`;
              out.set(k, (out.get(k) || 0) + 1);
            }
            at = line.indexOf(n + form, at + 1);
          }
        }
      }
    });
  }
  return out;
}
const declared = () => { const m = new Map(); for (const [n, f, enc, , c] of ROWS) m.set(`${n}|${f}|${enc}`, (m.get(`${n}|${f}|${enc}`) || 0) + c); return m; };
const diff = (have, want) => ({ fresh: [...have].filter(([k, c]) => (want.get(k) || 0) < c).map(([k, c]) => `${k} ×${c - (want.get(k) || 0)}`), dead: [...want].filter(([k, c]) => (have.get(k) || 0) < c).map(([k, c]) => `${k} ×${c - (have.get(k) || 0)}`) });

console.log(`§a THE BILLING-SLOT CENSUS — every call of the ${RESOLVERS.length} resolvers is a declared row with its stage (the forms: ${CALL_FORMS.map((f) => 'name' + f).join(' ')}; the gaps: ${GAPS.join(' · ')})`);
const files = [...trackedFiles(ROOT, 'src'), 'server.js'].filter((f) => f.endsWith('.js'));
const TEXT = new Map();   // one read per file: the controls below re-read nothing
const read = (f) => { if (!TEXT.has(f)) TEXT.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); return TEXT.get(f); };
const have = census(files, read);
// a control's copy changes ONE file; every other file without a call adds none, so a control scans the callers + that file
const callers = [...new Set([...have.keys()].map((k) => k.split('|')[1]))];
const scope = (f) => [...new Set([...callers, f])];
const want = declared();
const total = [...have.values()].reduce((a, b) => a + b, 0);
const byStage = {}; for (const [, , , st, c] of ROWS) byStage[st] = (byStage[st] || 0) + c;
console.log(`    ${total} calls in ${new Set([...have.keys()].map((k) => k.split('|')[1])).size} files · by stage: ${STAGES.map((s) => `${s} ${byStage[s] || 0}`).join(' · ')}`);
const d = diff(have, want);
ok(d.fresh.length === 0, 'every call of a resolver is a declared row (a new consumer must name its stage)', d.fresh);
ok(d.dead.length === 0, 'no declared row is dead (the table shrinks with the stages that land)', d.dead);
ok(ROWS.every(([n, f, enc, st, c]) => RESOLVERS.includes(n) && STAGES.includes(st) && c > 0 && f && enc), 'every row names a resolver, a file, a caller, a known stage and a count');
ok(total >= 60, `the census reads the tree, not nothing (${total} calls)`);
// RED CONTROLS — on in-memory copies of the tree
{
  // three consumers on their own line — a one-line function, a same-line arrow, a wiring line's dependency row (the shapes the
  // first scan filed under the function above them): each is red BY NAME
  const ENG = 'src/server/usage-pool-engine.js';
  const plant = '\nfunction plantedConsumer(s) { return wallSlotFor(s); }\nconst plantedArrow = (s) => sessionBillingMember(s, null);\nconst plantedWiring = { log: () => null, plantedDep: (s) => fireIdentityFor(s) };\n'
    // (the confirming read) a call inside an `if`, below a one-line arrow already closed, inside a function: the FUNCTION is its caller
    + 'function plantedOuter(s) {\n  const helper = (x) => { return x; };\n  if (s) {\n    return requestSlotFor(helper(s));\n  }\n}\n';
  const planted = (f) => (f === ENG ? read(f) + plant : read(f));
  const dp = diff(census(scope(ENG), planted), want);
  const wantFresh = [`wallSlotFor|${ENG}|plantedConsumer ×1`, `sessionBillingMember|${ENG}|plantedArrow ×1`, `fireIdentityFor|${ENG}|plantedDep ×1`, `requestSlotFor|${ENG}|plantedOuter ×1`];
  ok(dp.fresh.length === 4 && wantFresh.every((x) => dp.fresh.includes(x)) && dp.dead.length === 0, 'CONTROL: planted consumers (a one-line function, a same-line arrow, a wiring row, a call under a closed one-liner and an `if`) are red BY NAME (resolver, file, caller)', dp);
  // (B-87fd (3) cost cure, r6485: the cost record's own call left for good — the control's consumer is now the permission oracle's one call)
  const removed = (f) => (f === 'src/server/permission-rules.js' ? read(f).replace('accounts?.resolveForSpawn?.(', 'accounts?.resolveForSpawnGone?.(') : read(f));
  const dr = diff(census(scope('src/server/permission-rules.js'), removed), want);
  ok(dr.dead.length === 1 && /^resolveForSpawn\|src\/server\/permission-rules\.js\|runOracle ×1$/.test(dr.dead[0]), 'CONTROL: a consumer that left (the oracle\'s billed check moved off the spawn resolver) shows as a dead row until the table says so', dr);
  // the forms a call takes (主开发 05:27Z): an optional call, call / apply and a bind of a resolver are each a row — red by name
  const formsPlant = '\nfunction plantedForms(s) {\n  const a = wallSlotFor?.(s);\n  const b = poolCurrent.call(null, s._accountId);\n  const c = sessionBillingMember.bind(null, s);\n  return [a, b, c];\n}\n';
  const df = diff(census(scope(ENG), (f) => (f === ENG ? read(f) + formsPlant : read(f))), want);
  const wantForms = [`wallSlotFor|${ENG}|plantedForms ×1`, `poolCurrent|${ENG}|plantedForms ×1`, `sessionBillingMember|${ENG}|plantedForms ×1`];
  ok(df.fresh.length === 3 && wantForms.every((x) => df.fresh.includes(x)), 'CONTROL: an optional call, a call() and a bind() of a resolver are each a fresh row, red by name', df.fresh);
}

console.log('§b THE RESOLVERS ARE WHOLE — a function that reads as an answer and asks a resolver IS one (主开发 2026-11-19 04:09Z)');
// A census of NAMES cannot see a new wrapper: a lane that writes «the held member, else the pool's current» in a new function stays
// green. So, found mechanically: every function DEFINED in the tracked source whose name reads as «which slot / member / identity /
// key / account» and whose body calls a declared resolver is itself declared — a resolver (its calls are rows above) or a
// NOT_RESOLVERS row with its reason; and every name the pool engine EXPORTS (create()'s returned object) that reads so is declared.
// A helper named plainly is not read here — but its call of a resolver is a fresh row of §a, by name.
export const ANSWER_NAME = /^(?:\w*(?:Slot|Member|Identity|Key)For|\w*MemberOf\w*|accountOf\w*|poolCurrent\w*|\w*BillingMember|validateBillingSlot|resolveUsageKey)$/;
export const NOT_RESOLVERS = Object.freeze({});   // name → why (none today: every such function that asks a resolver answers the account)
const declaredName = (n) => RESOLVERS.some((e) => String(e).split('@')[0] === n) || Object.prototype.hasOwnProperty.call(NOT_RESOLVERS, n);
const strip = (t) => String(t).replace(STR, '""').replace(/\/\/.*$/, '');
function bodyOf(L, i) {   // a definition's body: its line through the matching close brace (an expression arrow: its own line)
  let depth = 0, started = false; const out = [];
  for (let j = i; j < L.length; j++) {
    const t = strip(L[j]); out.push(L[j]);
    for (const c of t) { if (c === '{') { depth++; started = true; } else if (c === '}') depth--; }
    if (started && depth <= 0) break;
    if (!started && j === i && t.includes('=>') && !t.split('=>').slice(1).join('=>').includes('{')) break;
  }
  return out.join('\n');
}
export function answerDefs(files, readOf, resolvers = [...new Set(RESOLVERS.map((e) => String(e).split('@')[0]).filter((n) => /^[\w$]+$/.test(n)))]) {
  const out = [];
  for (const f of files) {
    let text = ''; try { text = readOf(f); } catch { continue; }
    const L = text.split('\n');
    L.forEach((line, i) => {
      const m = FN.exec(line); if (!m) return;
      const n = m.slice(1).find(Boolean); if (!n || !ANSWER_NAME.test(n)) return;
      const b = bodyOf(L, i);
      const calls = resolvers.filter((r) => r !== n && new RegExp(`(?<![\\w$])${r}\\(`).test(b));
      if (calls.length) out.push({ name: n, file: f, line: i + 1, calls });
    });
  }
  return out;
}
export function engineExports(text) {   // the names create()'s returned object lists (the engine's last `  return {` … `  };`)
  const i = String(text).lastIndexOf('\n  return {\n'), j = i < 0 ? -1 : String(text).indexOf('\n  };\n', i);
  if (i < 0 || j < 0) return [];
  return String(text).slice(i + 12, j).split('\n').flatMap((l) => strip(l).split(/[\s,]+/)).filter((w) => /^[A-Za-z_$][\w$]*$/.test(w));
}
{
  const ENGF = 'src/server/usage-pool-engine.js';
  const undeclaredDefs = (ds) => ds.filter((d) => !declaredName(d.name)).map((d) => `${d.name} (${d.file}:${d.line}, asks ${d.calls.join(', ')})`);
  const defs = answerDefs(files, read);
  ok(undeclaredDefs(defs).length === 0, `every function that reads as an answer and asks a resolver is declared (${defs.length} found, ${new Set(defs.map((d) => d.name)).size} names)`, undeclaredDefs(defs));
  ok(['heldPoolMemberFor', 'creditIdentityFor', 'wallKeyFor', 'poolMemberOfSessionFor', 'liveQuotaKeyFor', 'usageCacheKeyFor', 'linkMemberOf', 'accountOfSession'].every((n) => defs.some((d) => d.name === n)),
    'the mechanical read finds every declared wrapper itself (a resolver that asks a resolver)', RESOLVERS.filter((n) => !defs.some((d) => d.name === n)));
  const ex = engineExports(read(ENGF)), exAns = ex.filter((n) => ANSWER_NAME.test(n));
  ok(ex.length > 100 && exAns.length >= 8 && exAns.every(declaredName), `every name the pool engine exports that reads as an answer is declared (${exAns.length} of ${ex.length} exports)`, exAns.filter((n) => !declaredName(n)));
  ok(Object.entries(NOT_RESOLVERS).every(([n, w]) => typeof w === 'string' && w.length > 20 && defs.some((d) => d.name === n)), 'every NOT_RESOLVERS row names its reason and a function the tree still defines (no dead reason)');
  // RED CONTROLS: a planted wrapper (the held member, else the pool's current) and a planted export — each red BY NAME
  const plantDef = '\nfunction plantedMemberFor(s) { return heldPoolMemberFor(s) || poolCurrentFor(s._accountId, s._webuiId); }\n';
  const pd = undeclaredDefs(answerDefs([ENGF], (f) => read(f) + plantDef));
  ok(pd.length === 1 && /^plantedMemberFor \(src\/server\/usage-pool-engine\.js:\d+, asks /.test(pd[0]) && /poolCurrentFor/.test(pd[0]) && /heldPoolMemberFor/.test(pd[0]), 'CONTROL: a planted wrapper («the held member, else the pool\'s current») is RED by name', pd);
  const { anchored } = await import('./scratch.mjs');
  const exPlanted = engineExports(anchored(read(ENGF), '\n  return {\n    _vsuPending,', '\n  return {\n    plantedSlotFor, _vsuPending,', 'census cure: a planted export'));
  ok(exPlanted.includes('plantedSlotFor') && exPlanted.filter((n) => ANSWER_NAME.test(n)).filter((n) => !declaredName(n)).join() === 'plantedSlotFor', 'CONTROL: a planted export that reads as an answer is RED by name', exPlanted.filter((n) => ANSWER_NAME.test(n) && !declaredName(n)));
}

console.log('§c THE RAW KEYS AT READING SITES — a reading filed under an account id read straight off the conversation (主开发 2026-11-19 05:27Z)');
// They call no resolver, so no census sees them: each such site is a DECLARED ROW — its file, its anchor (the line's own text, found
// exactly once), its stage and its reason. A row whose anchor moved or left is red (the table follows the tree).
export const RAW_KEYS = Object.freeze([
  ['src/usage-routes.js', "if (x.backend === 'codex' && x.backendSessionId) threadAcct[x.backendSessionId] = x.accountId;", 'readings', 'the codex thread → account map, from the conversations\' records as stored, through their one index (src/server/session-records.js; not read yet = filed nowhere, 主开发 r15710) (a pooled one stores the pool id): B-87fd\'s product cure judges it through codexKeyOf — a rollout line the LIVE process made goes by the live conversation\'s own account (a pooled one: the member it holds); any other line by this recorded account, a pool\'s nowhere'],
  ['src/server/stream-wall.js', 'const key = session._accountId || null;', 'readings', 'a usage wall the stream named is written under the conversation\'s own account id — harmless today: that harness has no pool'],
  ['src/usage-history.js', 'map[sid] = { acct: m.accountId || m._accountId || null,', 'cost', 'the history\'s session → account map from the meta files (whose records a session\'s cost is filed under): the account id as stored — not yet followed to its end'],
]);
{
  const count = (text, a) => String(text).split(a).length - 1;
  const rawOf = (rows, readOf) => rows.map(([f, a]) => ({ f, a, n: count(readOf(f), a) }));
  const r = rawOf(RAW_KEYS, read);
  ok(r.every((x) => x.n === 1) && RAW_KEYS.every(([, , st, why]) => STAGES.includes(st) && typeof why === 'string' && why.length > 40), `every raw-key row's anchor is in its file exactly once, with a known stage and its reason (${RAW_KEYS.length} rows)`, r.filter((x) => x.n !== 1).map((x) => `${x.f} ×${x.n}: ${x.a.slice(0, 60)}`));
  const { anchored } = await import('./scratch.mjs');
  const moved = rawOf(RAW_KEYS, (f) => (f === 'src/server/stream-wall.js' ? anchored(read(f), 'const key = session._accountId || null;', 'const key = (session && session._accountId) || null;', 'raw keys: a rewritten line') : read(f)));
  ok(moved.filter((x) => x.n !== 1).length === 1 && moved.find((x) => x.n !== 1).f === 'src/server/stream-wall.js', 'CONTROL: a raw-key line rewritten (its anchor gone) is red by its file — the row follows the tree', moved.filter((x) => x.n !== 1));
}

console.log('§d THE NET — every function that calls a resolver is classified ONCE: it answers (a resolver), it only consumes, or it is a resolver\'s own inner closure (主开发 2026-11-19 05:27Z / 05:43Z)');
// No name matching: the enclosing function §a prints for every row is looked up in the three lists; one in none is red BY NAME. A
// function whose return its callers USE as the billing account is a resolver (its calls rows, and so on up); a report, a verdict or a
// roster that only ECHOES it is a CONSUMER with its reason and the fields of its return that carry an account (checked in §e); a
// resolver's own inner closure (its answer leaves only through that resolver) is INNER. The name filter of §b stays as a second look.
export const INNER = Object.freeze({
  "step": {"of": "resolveForStart", "file": "src/accounts.js", "why": "resolveForStart's own closure (B-04b2): the one step its choice runs in, on the files read for it — its answer leaves only through resolveForStart"},
  "activeAlt": {"of": "resolveForSpawn", "file": "src/accounts.js", "why": "resolveForSpawn's own closure: the live member a spawn bills when the current one lapsed — its answer leaves only through resolveForSpawn"},
  "factsOf": {"of": "authorize", "file": "src/server/spend-guard.js", "why": "authorize's own question (B-54e3 c3a), put to what the hub knows and asked again at a lift: whom the turn bills, and that account's facts — its answer leaves only through authorize"},
  "ask": {"of": "payerOf", "file": "src/server/usage-pool-engine.js", "why": "payerOf's own question (B-54e3 c3a), put to what the hub knows and asked again at a lift: its answer leaves only through payerOf"},
  "leavingTo": {"of": "resetCreditPreview", "file": "src/server/usage-pool-engine.js", "why": "Closure inside resetCreditPreview (a resolver): returns {to, inFlight} with to = poolCurrent, feeding the preview's restartPending row."},
  "link": {"of": "poolMemberOfSession", "file": "src/accounts.js", "why": "Already decided INNER: closure in poolMemberOfSession returning poolCurrentFor(poolId, key), the member the session's link names."},
  "poolDefault": {"of": "sessionAuth", "file": "server.js", "why": "Already decided INNER: property IIFE inside poolAuth returning the name of poolCurrent(a.id), the pool's current member."},
});
export const CONSUMERS = Object.freeze({
  // B-87fd, the server-side restart (r5804): the door charges one 'pool-restart' to the member a conversation lands on (its link's member
  // now) and returns which road each restart took — no account leaves it; its line and the hub's road only NAME the members in words
  // B-574d (主开发 r15568 (1)): a turn held for the spend ledger's own write is asked again by that landing — the ask is a closure of its own
  "askSpend@src/agent-routes.js": {"file": "src/agent-routes.js", "fields": ["identity"], "why": "the stop-nudge route's one ask of the guard before it nudges (asked again at the landing): the verdict, which echoes the identity the charge hands back"},
  "askSpend@src/server/name-ask.js": {"file": "src/server/name-ask.js", "fields": ["identity"], "why": "the one ask of the guard before Claude is asked for a new chat's name (asked again at the landing): the verdict, which echoes the identity the charge hands back"},
  "askSpend@src/server/conversation-ops.js": {"file": "src/server/conversation-ops.js", "fields": ["identity"], "why": "an automation's open asks the guard (asked again at the landing): the verdict, which echoes its identity to the opener's words"},
  "claimColdRestarts": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: the conversations a person's page restarts itself, marked and handed back as they came — the pool's default only names, in a line, where such a restart was to land"},
  "thereAlready": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: a yes or a no — is the process of a plain restart that waits with the member it is to land on already (its line says so, and nobody asks again)"},
  "notMade": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: a page's time to make a plain restart is over — linkMemberOf only names, in the conversation's line, where its link goes; returns nothing"},
  "passAsks": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: a yes or a no — does a pass of the pool decide this restart anew (its process holds a member the pool lists no more: the members' sweep takes it off that one at every pass)"},
  "asksAgain": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: the sentence behind a wait's line, who asks again — where it lands only finds how long a page's misses of that place rest, and the member it holds only says whether the pool asks again at a limit"},
  "askRestartsOwed": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4b27: the pool's plain restarts that were not made, handed to sendColdRestart again: payerOf and heldPoolMemberFor only say where each lands now and that it still differs from the member it holds; returns nothing"},
  "askRestartsAtLanding": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "the pool's restarts held for the spend ledger, or for what the hub knows of who pays, read again (B-54e3 c3a), handed to sendColdRestart again at the landing: payerOf and heldPoolMemberFor only say where each lands now and that it still differs from the member it holds; returns nothing"},
  "sendColdRestart": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r5804 the restart's door: payerOf names the slot its one count is charged to (spendGuard.authorize); returns {sent, affected, page, hub, waits} — conversations and roads, no account"},
  "wayNow": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-574d (主开发 r16801): the place a move or a restart on its way takes the conversation to — linkMemberOf names the member a plain restart lands on; answered to the press's door as a place (its id and label), never a spend's account"},
  "applyCrossMove": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r6039 (2) the cross move: poolCurrentFor reads where the conversation's link points BEFORE the move, only to put it back on a wait; returns {moved, why, pending?} — no account leaves it"},
  "go": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r6083 (d) the cross move's go (a closure in applyCrossMove): poolCurrentFor asks whether the link still names what it named when the move was made — a person's pin since is never written over; returns true or the reason it was not made"},
  "waited": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r6039 (2) the cross move's undo (a closure in applyCrossMove): poolCurrentFor asks whether the link still names the move's member before it is put back; returns nothing"},
  "restartLine": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r5810 the door's own line: linkMemberOf / heldPoolMemberFor only NAME the two members in the conversation's words; returns true where that line stands already, else nothing"},
  "hubStart": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd r5913 the hub's restart inside its place in the resume line: its count (spendGuard.authorize on the identity the door handed, where it lands), then end and resume; payerOf only names the member by its code in the journal; returns {ok, why?} — no account"},
  "(module)": {"file": "src/server/account-usage-routes.js", "fields": [], "why": "module-level route code: poolCurrent before / after, setConversationPin and the default's decide arrow (a conditional arrow the scan files here: it answers, handed to updatePool as chooseMember) go into HTTP answers or the store; nothing returned"},
  "_healPoolsAfterRemoval": {"file": "src/accounts.js", "fields": [], "why": "Re-points pool defaults and session links off a deleted member; poolCurrent only picks a link's fallback target; returns nothing."},
  "_startAsks": {"file": "src/accounts.js", "fields": [], "why": "B-04b2: names the files a start's choice will ask (run-reads wouldAsk answers none of its questions); returns nothing"},
  "_poolLoginCandidates": {"file": "src/accounts.js", "fields": ["id", "name"], "why": "Returns the pool's login candidates [{id, name}] (members plus poolCurrent's target), a membership set for login and token checks."},
  "activeSessionsPayload": {"file": "server.js", "fields": ["accountId", "accountName", "accountTail", "auth", "poolPin"], "why": "Builds the session list rows for the page (an array); sessionAuth's billing chip rides each row's auth field as display, never a spend's account."},
  "armIfEnabled": {"file": "src/server/auto-resume.js", "fields": ["cause"], "why": "Arms an auto-resume wait; resetCreditOffer only decorates the arm card's notice, and the arm record returned echoes the caller's cause."},
  "attach": {"file": "src/server/stdout/claude-stream-json.js", "fields": [], "why": "Stream parser: prices each assistant usage record under liveCostKeyFor (the record's one answer at the request's instant, r12929 (a)) and notes it live — a key of nothing notes nothing; the function itself returns nothing."},
  "attemptFire": {"file": "src/server/auto-resume.js", "fields": [], "why": "Fires one auto-resume continue on identityFor's slot (check, authorize and charge happen inside); returns only a boolean fired/not."},
  "attemptRetry": {"file": "src/server/conversation-deliver.js", "fields": [], "why": "retries a held delivery through the spend authorizer; returns nothing — the identity stays inside the retry"},
  "beforeClaimFire": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-9a24 U1: the press's own gate: _wallScope names the scope of the marked account's own verdict; it returns only a boolean go/no-go."},
  "lands": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-9a24 U1: the press's gate and its one test ask fireIdentityFor where a conversation's continue lands, only to compare it with the marked account. B-54e3 c3a: the closure of the same name a restart and a reset credit hand to payerOf, whose answer leaves only through it."},
  "offerWalk": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-9a24 U2: the offer's walk asks fireIdentityFor where each armed conversation's continue lands, only to compare it with the account the reading is of; it queues ids, never returns an account."},
  "askQueued": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-9a24 U2b: a queued wake asks payerOf where its continue lands at its turn, only to compare it with the account it was queued for; it starts or drops the entry, never returns an account."},
  "pressSpend": {"file": "src/server/auto-resume.js", "fields": [], "why": "B-9a24 U1: the press's one test asks the bulk resume's attended door (authorizeSpendBatch) for one conversation; it returns only a boolean and the door's refusal code for the reply."},
  "beforeAutoResumeFire": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Pre-fire gate: sessionBillingMember and _wallScope pick the probe target and the verdict scope; it returns only a boolean go/no-go."},
  "gateOnFiled": {"file": "src/server/usage-pool-engine.js", "fields": ["why"], "why": "r5798: the pre-fire gate's judgement on the FILED reading for the offer road (no read, no schedule); _wallScope names the verdict scope; it returns ok and the verdict's reason words (`why`), which may name a member as the verdict does."},
  "shownCacheFactsOf": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-54e3 U1c: cacheFactsOf for a list: the pooled conversation's member as its row shows it only reads overage state; returns prompt-cache facts, no account."},
  "cacheFactsOf": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns prompt-cache facts (TTL, lost, inFlight); usageCacheKeyFor only reads overage state and servedMemberOf (the one answer) only yields the lost boolean."},
  "claudeSideEffects": {"file": "src/server/session-brain.js", "fields": [], "why": "Device-feed twin of the stream parser: prices each usage record under liveCostKeyFor (the record's one answer at the request's instant, r12929 (a)) and notes it live — a key of nothing notes nothing; returns nothing."},
  "cliHomes": {"file": "src/accounts.js", "fields": ["key", "dir"], "why": "B-0444: returns a harness's CLI homes [{key, dir}]; poolCurrent names the home a NEW conversation of a pool would run under (its current member's) — the path a model menu reads, never a billing answer"},
  "cliDoor": {"file": "src/routes/provider-models.js", "fields": null, "why": "Builds the CLI-models door handler; cliTarget's account keys the listing request inside it, and the factory hands back only the handler.", "gap": "Returns an Express request handler (a closure); its outcome is an HTTP response, not a value any caller reads."},
  "consumeResetCreditFor": {"file": "src/server/usage-pool-engine.js", "fields": ["preview"], "why": "The manual reset-credit use: spends via writeResetCredit on resetCreditPreview's key inside; its return echoes that preview for the route."},
  "canStart": {"file": "src/ws-create.js", "fields": [], "why": "r15131 a restart nobody pressed: resolveForSpawn is asked only whether the account picked for the conversation can start here (a login signed out cannot); the arrow answers true or false — no account leaves it"},
  "createBody": {"file": "src/ws-create.js", "fields": [], "why": "The create path spawns on resolveForSpawn's account and stamps the held member on the session; the async body returns nothing."},
  "executeFallbackBack": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-d578 F3a: a move BACK made — heldPoolMemberFor names the fallback it leaves, fallbackBackTarget the member (re-judged after the record landed); it restarts there and returns {moved, why} only."},
  "fallbackMoveBack": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-d578 F3a: the person's press — queues each conversation held by a fallback (heldPoolMemberFor) whose way back fallbackBackTarget names; returns {queued} only."},
  "fallbackStatus": {"file": "src/server/usage-pool-engine.js", "fields": ["provider"], "why": "B-d578 F3a: the pool row's counts per fallback provider: provider = the member heldPoolMemberFor names (a provider id), canReturn counted by fallbackBackTarget."},
  "fallbackFactOf": {"file": "src/server/usage-pool-engine.js", "fields": ["provider", "back"], "why": "B-d578 r3918: the conversation's own strip fact: provider = the member heldPoolMemberFor names (a provider id), back = the member fallbackBackVerdict names now; reads only, moves nothing."},
  "crossVerdictNow": {"file": "src/server/usage-pool-engine.js", "fields": ["curFor"], "why": "B-d578 F2: the ONE re-judgement under allow of a conversation (the cross card's answer through crossMoveNow, the fallback queue's move through fallbackJudge): sessionBillingMember/poolCurrentFor give its currentId, returned as curFor beside the verdict so the caller moves FROM that member."},
  "deliver": {"file": "src/server/auto-resume.js", "fields": [], "why": "attemptFire's post-gate closure: re-resolves identityFor, authorizes and charges the continue inside; returns a boolean when it settled at once, else a promise of it while its record is out (r11645)."},
  "notNow": {"file": "src/server/auto-resume.js", "fields": [], "why": "r11646: deliver's re-check on its record's landing yes — resolves identityFor only to compare the key the spend was authorized on (a moved account is not delivered); returns a code word or null."},
  "fireNowOnClaim": {"file": "src/server/auto-resume.js", "fields": [], "why": "B-9a24 U1 follow: the press's one test; resolves identityFor only to ask the loop breaker (canFire) its own reason before attemptFire, and returns sent / why / the breaker's reason word, never an account."},
  "breakerSays": {"file": "src/server/auto-resume.js", "fields": [], "why": "B-9a24 U2b: resolves payerFor only to ask the loop breaker (canFire) its word on an immediate continue now, so the one queue never holds a continue the breaker refuses; returns the breaker's answer, never an account."},
  "deliverToConversation": {"file": "src/server/conversation-deliver.js", "fields": ["identity"], "why": "delivers a message after the spend check; a refusal's object echoes the verdict's identity for the refusal's words and the stash"},
  "whenItsTurn": {"file": "src/server/conversation-deliver.js", "fields": [], "why": "waits until the guard lets this conversation's next turn nobody typed go (one at a time on one account, B-54e3 c3a): it reads only why the answer is no; returns nothing — the delivery behind it asks anew and is charged"},
  "dispatch": {"file": "src/server/worker-dispatch.js", "fields": [], "why": "the worker dispatch's spend check before it sends; returns {ok, code, error} — no account in its return"},
  "askOwedCompaction": {"file": "src/server/worker-dispatch.js", "fields": [], "why": "B-ef83 unit 1 (i): the compaction a held gate refused, asked ONCE at that hold's lift — the same peer-compact check before it compacts; returns nothing (its end is the ledger's row and the journal)"},
  "dispatcher": {"file": "src/agent-routes.js", "fields": null, "why": "the agent routes' dispatcher: its sends ask the guard; it returns the dispatcher itself", "gap": "it returns the dispatcher object (its methods close over the authorizer), not a value whose fields can be named"},
  "ensureSessionPoolLink": {"file": "src/accounts.js", "fields": [], "why": "Re-points a session's pool link; poolCurrentFor only feeds the slot ledger's from field, and it returns the link's file path."},
  "evaluateOnHost": {"file": "src/accounts.js", "fields": ["dirEmail"], "why": "Usability verdict for an account on a machine; poolCurrent only checks a pool has a target; dirEmail names a mismatched dir login in a refusal."},
  "noteTurnEnd": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd (1) r5584 (s5): the turn end keeps a standing pool-waits stop while the money gate's fact of now holds (poolWaitsNow, handed fireIdentityFor's member — the gate's own); it returns nothing, and the account it asked is not kept"},
  "claimPressTest": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "the owner's ruling of 2026-12-03 (主开发 r8808): the press's try reads the billing member its pick's link names only to put the link back there when the try does not go; returns no account."},
  "markTryAnswered": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r8810 (a): the try's answer compares the billing member at the turn's end with the marked member (the link unmoved: served on that member); returns no account."},
  "markProofAtWall": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r6978, the reset mark's proof at a wall: the billing member only names the member this walled conversation is on (never its own proof); returns the marked member to place it on, chosen from the pool's healthy members — no resolver answer leaves it."},
  "startTakesTry": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r8033 L3, the press's promise: the chooser asked with proofAsk answers { proofTo } — only whether a new conversation started now would take the reset mark's one try (compared with the member); no member it names is placed, billed or kept."},
  "pinRides": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r8256 (i): the billing member is only compared with the conversation's pin — a pinned conversation whose link is not its pin rides off a used-up pin and counts for the reset mark's one try; nothing of the resolver's answer leaves it but that boolean."},
  "markProofStartBind": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r7397 (3): the start's proof bound at the created frame — the billing member only names the member the new conversation's link went to, to match its reservation; it returns that member's name for the page's line, never an account the spawn bills"},
  "markProofPlace": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r8256 (i) + r8865 (5): the billing member BEFORE the try is read once — for a rider of a used-up pin, and for a person's Continue placed as the wall's proof — only to put the link back there if the try ends unsent; returns no account."},
  "markProofEnded": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "主开发 r7999 (3), one rule at the proof's end: the billing member only asks whether an unsent person's try still holds the link on the marked member before it is put back on `prev` — no resolver answer leaves it."},
  "gatherPlan": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Plans which conversations may move onto a member; the billing member only gates the provider check; returns sids and skip reasons."},
  "pinAllRoadOf": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-2083 unit B: how the member row's one press would treat one conversation; the billing member only gates the provider check; returns a kind, a why and whether it was pinned elsewhere — no account."},
  "pinAll": {"file": "src/server/usage-pool-engine.js", "fields": ["member"], "why": "B-2083 unit B: the member row's one press — setConversationPin once a conversation (the one writer decides and places); returns counts and the member the person pressed, echoed to the page only."},
  "clearPinsTo": {"file": "src/server/usage-pool-engine.js", "fields": ["member"], "why": "B-2083 unit B: «Back to automatic» — clears every pin to the member through the one writer; returns how many and the member the person pressed, echoed to the page only."},
  "handOverGroups": {"file": "src/server/stash-handover.js", "fields": [], "why": "the group hand-over's spend check per group; returns {ok, code, error} and counts — the verdict's identity is said in words only"},
  "handleResetCreditResult": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Settles a reset-credit answer; liveQuotaKeyFor names the attempt's key for the lookup and the ladder walk; returns nothing."},
  "noMemberNow": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-87fd (3) (A) follow (r6464 3.): the one no-member fact the guard, the drop sites, auto-resume and the wake ask — heldPoolMemberFor only says the process HOLDS a member (then there is no fact); returns {since, by, pool} or null, never a member"},
  "payerUnknownNow": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-b189: the one «who pays cannot be told» fact the guard, auto-resume and the wake ask — sessionBillingMember's own answer read for its `unknown` alone; returns {cause, code, own, poolId, pool} or null, never a member"},
  "payerAnswers": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-b189: the lift's look — whether the place a refusal waits for (a conversation of a pool, or the pool's default) names a member again; returns a boolean, never the member"},
  "heldPoolUnknown": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns a boolean (the held member's origin is unknown): a gate that refuses money moves and (B-87fd) files no reading, never the member itself."},
  "judgeFallbackReturns": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-d578 F3a: after a pass, each conversation held by a fallback (heldPoolMemberFor) is judged for coming back (fallbackBackTarget): said or queued; returns nothing."},
  "holdRemoved": {"file": "src/server/usage-pool-engine.js", "fields": ["to"], "why": "Parks a removed member's conversation; heldPoolMemberFor/poolCurrent/_wallScope only gate the act; to is the verdict's parking target."},
  "linkHold": {"file": "src/server/usage-pool-engine.js", "fields": ["on", "linked", "held", "via", "viaId", "soonest", "rejector"], "why": "Returns the link member's own quotaVerdictFor verdict when blocked; its callers read only usable/blockedUntil/reason to re-arm or hold."},
  "listOnce": {"file": "src/server/cli-models-door.js", "fields": [], "why": "Lists a CLI's models under resolveForSpawn's spawn env for the account; returns only the store's save promise, no account."},
  "logControlProbe": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Appends one probe-log line whose sessionKey field is resolveUsageKey(session), a journal write; returns nothing."},
  "markLimitBannerNow": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "The slot resolvers pick which cache file a limit banner's wall mark is written on and the wall signal's key; returns nothing."},
  "decidePool": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Decides and applies a pool's per-conversation and default switches from the resolved current members; returns nothing."},
  "startFacts": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-04b2: asks what the chooser of a start will ask, for the names of the files alone (run-reads wouldAsk); returns nothing."},
  "poolFacts": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: asks what decidePool will ask, in one look on what the hub keeps, so that a missing fact is written down; returns nothing."},
  "ownLanded": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: notePoolAuthFailure's second half, run where the conversation's own link has landed: is the default still on the member whose sign-in failed; returns nothing."},
  "conversations": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: memberRemoved's own second half, run where the default has landed: evicts the conversations off the removed members into its report; returns nothing."},
  "off": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: holdRemoved's restart onto the parked default, asked at its landing; heldPoolMemberFor only says that the process still holds the member it left; returns nothing."},
  "armOwed": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: the one continue holdRemoved owes a conversation that ran, armed where the parking has landed or another move took its place; _wallScope only names whose limit the armed continue waits for; returns nothing."},
  "wakeWaiting": {"file": "src/server/usage-pool-engine.js", "fields": ["member", "pools", "skipped"], "why": "Half two of the member wake (row B-f8f8: behind a decision that was owed): fireIdentityFor decides which armed continues fire; it fills and hands back onMemberReadingFresh's own report."},
  "behindSwitch": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-f8f8: the credit rung behind the pool's switch; poolDefaultOf is only compared before and after it; returns nothing."},
  "memberRemoved": {"file": "src/server/usage-pool-engine.js", "fields": ["pool", "removed", "moved", "stayed", "held", "defaultMoved"], "why": "Evicts conversations off removed members; its report echoes each one's member (moved[].from, stayed[].on, held[].on) for the route and suites."},
  "migrateManualPools": {"file": "src/accounts.js", "fields": ["id", "name", "priority"], "why": "One-shot reshape: returns [{id, name, priority}] with poolCurrent seeded first in each new priority order, an ordering not a spend's account."},
  "oneAnswerFor": {"file": "src/server/usage-attribution.js", "fields": ["id"], "why": "The attribution writer's answer from the slot record (B-87fd (3), the cost stage): where the record has no row of the pool's default, it answers the default member (poolCurrentFor) as {write, id}; recordUsageAttribution writes that id into the attribution ledger."},
  "note": {"file": "src/server/spend-guard.js", "fields": ["identity"], "why": "Records a spend under chargedOn's account in the ledger; returns only the budget warning, which echoes that identity for the notice."},
  "noteLateFact": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Stores usageCacheKeyFor(session) on a held late fact so its replay can compare readings, a write; returns nothing."},
  "noteModelRequest": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Writes servedMemberOf(session) (the one answer) to session._lastRequestMember (where the prompt cache lives), a write; returns nothing."},
  "noteOatFileGen": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Stamps session._oatFileGen with wallSlotFor(session).key and the token file's generation, a write; returns nothing."},
  "terminalPayingItem": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-ca30 unit 1: files a For-you notice when a terminal conversation waits on a member billing paid overage (the one answer names the member; nobody ⇒ none); returns the item or null."},
  "closeTerminalPayingItems": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-ca30 unit 1: closes those items when the conversation moved (the one answer names another member), ended, or its member stopped billing; returns a count."},
  "terminalMovePlan": {"file": "src/server/usage-pool-engine.js", "fields": ["member", "memberName", "to", "toName"], "why": "B-ca30 unit 2: the press plan names the member the conversation stays on (the confirm says it; nobody refuses the press by name) and the target the pool chose."},
  "terminalWarnHolds": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-ca30 unit 2 (r9539 (5)): answers whether a failed filing's mark still holds (true/false); no account leaves it."},
  "noteSignInRefused": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-8764: acts on a turn that ended on its sign-in (Codex): the member the cost writer's one answer names is set aside, the pool's default moves off it once, and the conversations that same answer places on it are asked to start anew; nobody named ⇒ nothing. Returns what it did, a word for the suites."},
  "goAlong": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-8764: behind a refused sign-in's move of the pool's default, the conversations that the cost writer's one answer still places on the refused account are asked to start anew. Returns nothing."},
  "noteSignInServed": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Row B-8764: a turn that was served ends the row of refusals; the member it ran on is the cost writer's one answer. Returns nothing."},
  "notePoolAuthFailure": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Acts on an auth failure of the member the cost writer's one answer names (servedMemberOf: marks it, may move the conversation, logs; nobody ⇒ no mark, only its own link moved — B-87fd (3) r9268); its link (poolCurrentFor) is what a move re-points; returns nothing."},
  "noteTurnAsk": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Records the model family under requestSlotFor(session).key in session._turnAsks, a write; returns nothing."},
  "onMemberReadingFresh": {"file": "src/server/usage-pool-engine.js", "fields": ["member", "pools", "skipped"], "why": "Member-wake pass: fireIdentityFor decides which armed continues fire; its report echoes skipped[].landsOn and the member for the journal."},
  "onRecord": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Workflow tailer callback: prices a sub-agent usage record under liveCostKeyFor(session, its own stamp) (r12929 (a)) and notes it live — a key of nothing leaves first; returns nothing."},
  "onResetCreditHelperDone": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Helper answer: writes the post-consume reading through writeCodexReading and settles the attempt by its key; returns nothing."},
  "onResetCreditSentRecord": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "liveQuotaKeyFor finds the reset-credit attempt to mark as sent, a write that starts the cooldown; returns nothing."},
  "onWalledTurn": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Walled-turn handler: demotes the walled account, arms auto-resume from the verdict on _wallScope, runs the pool switch; returns nothing."},
  "pathBudgetVerdict": {"file": "src/server/channels-engine.js", "fields": [], "why": "Returns {ok, used, lim, why}; accountOfSession's answer appears only as words inside the refusal sentence (display)."},
  "pickLiveProbeSession": {"file": "src/server/usage-pool-engine.js", "fields": null, "why": "Picks a live session to probe through; liveQuotaKeyFor only matches sessions to the target's identity group; callers re-resolve its key.", "gap": "Returns a live session object (the whole mutable session record), not an answer object; no fixed field carries the resolver's answer."},
  "pinRoad": {"file": "src/server/account-usage-routes.js", "fields": null, "why": "B-2083 unit A: the pin route's own two calls (setConversationPin, then the session list's broadcast) handed to the automation verb conversations.pin; its answer reaches src/server/conversation-ops.js pinConversation and the verb's reply (`member`, `current` told to the calling agent), never a spend, a reading's file name or a spawn's account.", "gap": "Returns the road itself (a closure handed through conversation-ops' provide as `pin`), not an answer object; the answer's fields are read only in the verb's reply."},
  "poolAlternativeFor": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns a boolean (can the pool move this conversation now), or null where the one answer names nobody (B-87fd (3) r9268: unknown ⇒ the verdict switches first); the current member is only the decision's input."},
  "yesStands": {"file": "src/server/spend-guard.js", "fields": [], "why": "B-54e3 c3a: a yes or a no — may a parked message still go on the yes its first try was given; identityFor is only compared with the account of that yes"},
  "running": {"file": "src/server/spend-guard.js", "fields": [], "why": "B-574d U2b: which turns run now on an account not proven yet, or in its sign-in's line; each identity is only compared with that line — the conversations' names, and what is not known of them"},
  "linesUp": {"file": "src/server/spend-guard.js", "fields": [], "why": "B-574d U2b: a yes or a no — would this one of a press that wakes many have to wait in its account's line"},
  "previewBatch": {"file": "src/server/spend-guard.js", "fields": ["refusedSlots", "overageBilled"], "why": "Previews a bulk resume: identityFor groups items by slot; refusedSlots/overageBilled name accounts for the dialog and plan skips, no charge."},
  "probeUsageForAccountKey": {"file": "src/server/usage-pool-engine.js", "fields": ["target"], "why": "resolveUsageKey only selects which live session to ask; the detail's target is the window guard's write target from guardReadingTarget."},
  "probeUsageViaSession": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns the parsed get_usage reply or null; resolveUsageKey only labels the timeout/unparsed probe-log lines."},
  "projectionRereadFor": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns a burn projection (inMs, label, band, fam); the billing index only names which conversations' families to project."},
  "sealedOrdersFor": {"file": "src/server/usage-pool-engine.js", "fields": ["currentId", "ranked"], "why": "The pool's ranked sealed orders (currentId = poolCurrent) as pushSealedOrders hands them to the device daemon; read by nothing else."},
  "quotaVerdictFor": {"file": "src/server/usage-pool-engine.js", "fields": ["on", "linked", "held", "via", "viaId", "soonest", "rejector"], "why": "The quota verdict: on/linked/held echo sessionBillingMember for the journal and tests; callers decide on usable/blockedUntil, never file a spend."},
  "readOnce": {"file": "src/server/cli-usage-door.js", "fields": ["key"], "why": "Runs one on-demand usage read in resolveForSpawn's spawn env; returns {ok, key, ...} where key echoes its input account id."},
  "recordCodexQuotaSignal": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Writes codex readings, notes walls and asks the pools to decide (the credit rung stands behind their switch: behindSwitch); returns nothing."},
  "recordRateLimitEventNow": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "The slot resolvers pick where a reading or rejection is written and stamp session._turnReadingSlot; returns nothing."},
  "guardReadingTarget": {"file": "src/server/usage-pool-engine.js", "fields": null, "why": "r8298 (B) / 主开发 r8302 (the turn-wall unit): its one read of the link (wallSlotFor) is a CHECK — the link moved to the very member the reading's window names; it hands back the key it was given or that WINDOW's member (readingLag.decideReadingTarget), never the link's answer", "gap": "it returns a cache key (a string) or null, not an object: no field to follow"},
  "rejectionStampFor": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "L2 (主开发 r8287 / r8297 (1), the turn-wall unit): heldPoolMemberFor only says a process holds its member (nothing to judge); returns null or {unknown: <why>} — a verdict on the stamp, never an account"},
  "registerProviderModelRoutes": {"file": "src/routes/provider-models.js", "fields": [], "why": "Registers routes whose handlers send accountOfSession's account in the HTTP menu answer (display); the registrar returns nothing."},
  "registerResetCreditRoutes": {"file": "src/routes/reset-credit.js", "fields": [], "why": "Registers the reset-credit routes; resetCreditPreview's and refreshCodexForPerson's answers go out as HTTP JSON; returns nothing."},
  "requestHeldRestart": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns a boolean (a cold restart was asked); heldPoolMemberFor versus the link's member (linkMemberOf) only decides whether to send it."},
  "resetCreditCarriers": {"file": "src/server/usage-pool-engine.js", "fields": null, "why": "Lists live sessions able to carry a reset credit for key; liveQuotaKeyFor only filters them by the key's identity group.", "gap": "Returns an array of live session objects (whole mutable records); callers take a carrier's _webuiId, so no fixed answer field exists."},
  "resetCreditRung": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns an outcome word (consumed, asked, skipped, switch-first); creditAsk only names the credit, and whose it is, for the act."},
  "resumeBatch": {"file": "src/server/auto-resume.js", "fields": ["refused", "skipped"], "why": "Bulk resume: charges each continue on identityFor's slot inside; returns the batch status, whose refused/skipped rows name accounts in words."},
  "runOracle": {"file": "src/server/permission-rules.js", "fields": [], "why": "Runs a local oracle CLI in resolveForSpawn's spawn env; its result (exit code, streams, json) names the oracle, not an account."},
  "ladderTargetOf": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Names the account a wall ladder reads and is keyed by: for a pool the member sessionBillingMember bills the conversation on (its id only), else the conversation's own account; it arms nothing."},
  "sessionWallVerdict": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns {usable, blockedUntil, reason, held} trimmed from quotaVerdictFor on _wallScope; the verdict's account fields are dropped (held: 主开发 r7761 — the press's off count asks this one reader for the Continue branch's predicate, never a second resolver call)."},
  "setPoolTarget": {"file": "src/accounts.js", "fields": ["id", "current", "name"], "why": "Re-points the pool default; poolCurrent/poolCurrentFor only feed the ledger's from rows; it returns its input target echoed as current."},
  "setup": {"file": "src/routes/sessions.js", "fields": [], "why": "Registers the session routes; /api/active puts sessionAuth's billing chip in each row (display); setup itself returns nothing."},
  "spendOk": {"file": "src/server/auto-resume.js", "fields": [], "why": "auto-resume's spend check before a continue: asks the guard and returns true / false — the charge is noted inside, nothing handed on"},
  "roomFor": {"file": "src/server/spend-room-read.js", "fields": [], "why": "`vibespace-team room`: usageCacheKeyFor says from which account's kept reading a member's row is made; it answers rows of figures, told by the rights of whoever asks (src/server/team-acts.js room), and nothing is billed or booked by it."},
  "weekFor": {"file": "src/server/spend-room-read.js", "fields": [], "why": "A team's share of the day (src/server/team-day.js): usageCacheKeyFor says which account a member without a pool draws on, for the size of its week alone; it answers a sum of list dollars, never an account, and nothing is billed or booked by it."},
  "eachOf": {"file": "src/server/spend-room-read.js", "fields": [], "why": "The accounts of a team, each by itself, for the head of its page: usageCacheKeyFor says on which one a member runs now; the answer is the readings of each, and nothing is billed or booked by it."},
  "paidNow": {"file": "src/server/spend-room-read.js", "fields": [], "why": "A team's right to spend by use: usageCacheKeyFor says which account the next request of a member is billed to; it answers yes or no, whether that one is paid by use, and nothing is billed or booked by it."},
  "paysByUse": {"file": "src/server/spend-room-read.js", "fields": [], "why": "A team's share of the day: usageCacheKeyFor says which account a member runs on now; it answers yes or no, whether that one is paid by use, and nothing is billed or booked by it."},
  "startOne": {"file": "src/server/delivery-wake.js", "fields": [], "why": "Piece 7 (deliveries resume): the delivery's start judge — usageCacheKeyFor scopes the account's quota verdict, askGuard probes the guard (hold: false); returns the outcome and the session id, never an account."},
  "askGuard": {"file": "src/server/delivery-wake.js", "fields": [], "why": "Piece 7 / B-b189: startOne's one probe of the guard (spendGuard.authorize, hold: false): returns the guard's verdict to startOne alone, which reads its ok, its words and its place."},
  "stopped": {"file": "src/server/bulk-resume-routes.js", "fields": null, "why": "the bulk resume's GET route: hands the stopped plan to the page — the rows' identities are the page's words", "gap": "a route handler: the plan (its rows carry each identity) goes into the HTTP response, not a return"},
  "summarizeCodexRateLimits": {"file": "src/usage-routes.js", "fields": ["byAccount", "overall"], "why": "the codex usage summary for the page and the cache: each reading filed under codexKeyOf's account — a map keyed BY account and the newest reading, not an answer of which account a conversation bills"},
  "sweepNonMemberLinks": {"file": "src/server/usage-pool-engine.js", "fields": ["pool", "removed", "moved", "stayed", "held", "defaultMoved"], "why": "Runs memberRemoved for each pool with stale links; returns the array of those reports, which echo members for the journal and suites."},
  "tick": {"file": "src/server/auto-cli-loop.js", "fields": [], "why": "the auto-cli loop's tick reads the member → sessions index to choose due reads; returns nothing"},
  "turnAskedFamily": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Returns a boolean (did this turn ask key for the family); requestSlotFor's key is only compared against it."},
  "unknownHolderOn": {"file": "src/server/usage-pool-engine.js", "fields": null, "why": "B-87fd follow: finds a running codex conversation that MIGHT hold a key (its pool lists it, or liveQuotaKeyFor matches) but whose held member cannot be named — only so the person's ⟳ names that reason; nothing is read through it and nothing is filed by its answer.", "gap": "Returns a live session object (the whole mutable session record), not an answer object; no fixed field carries the resolver's answer."},
  "unplacedOf": {"file": "src/accounts.js", "fields": ["member", "name"], "why": "Returns the UNPLACED mark (the deleted member; the conversation bills nobody); poolCurrent, and for a conversation its own link, only tell whether it was placed again."},
  "updatePool": {"file": "src/accounts.js", "fields": ["members"], "why": "writes a pool's members and points its default at the chooser's pick (setPoolTarget); returns the pool record — its members are the accounts it may bill on, watched by §e"},
  "walkLadderAfterCredit": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "Runs the switch rung and notes a wall signal keyed by liveQuotaKeyFor(s), a decision and a write; returns nothing."},
  "writeResetCreditViaHelper": {"file": "src/server/usage-pool-engine.js", "fields": ["identity"], "why": "Helper-path credit spend: writeCodexReading files the read-first reading; the returned identity is the guard's echo of the input key."},
  "boundMoveByPool": {"file": "src/server/usage-pool-engine.js", "fields": ["from", "to", "restartOn"], "why": "B-4373 step 2 (r13915): a member-bound pool's OWN move at a limit — payerOf names the account it lands on, whose hourly limit counts the move (spendGuard.authorize 'pool-restart'); returns the mover's answer (from, to, restartOn name accounts), which its one caller never reads (a .catch only)"},
  "resumeCutMoves": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4373 the move a hub stop cut (r14145): the hub's start finishes a pool's own move a stop cut — wallKeyFor names the account the cut move LANDED on, whose hourly limit its one note counts (spendGuard.note 'pool-restart', by the hold the row kept: B-574d, a turn the start counted as left open is that one); returns the rows it finished (their keys and outcomes, no account field), which its one caller never reads (a .catch only)"},
  "notePriorField": {"file": "src/server/usage-pool-engine.js", "fields": [], "why": "B-4373 r14190 (B) 2: before the pool's next own move of a conversation writes its holder row, an earlier move that LANDED and whose note threw is noted — wallKeyFor names the account that move landed on (the field's restartOn), whose hourly limit the note counts (spendGuard.note 'pool-restart', by the hold the field kept); returns { ok, mark } (noted now or nothing owed, with the mark's write / threw again) — no account field"},
});
{
  const ENGF = 'src/server/usage-pool-engine.js';
  const base = new Set(RESOLVERS.map((e) => String(e).split('@')[0]));
  const rowAt = (T, name, file) => { const r = T[`${name}@${file}`] || T[name]; return r && r.file === file ? r : null; };
  const isListed = (name, file) => isAnswerAt(name, file) || !!rowAt(CONSUMERS, name, file) || !!rowAt(INNER, name, file);
  const pairsOf = (m) => [...new Set([...m.keys()].map((k) => { const [, f, e] = k.split('|'); return `${e}|${f}`; }))].map((x) => x.split('|'));
  const enclosingOf = (m) => [...new Set(pairsOf(m).map(([e]) => e))];
  const unclassified = (m) => pairsOf(m).filter(([e, f]) => !isListed(e, f)).map(([e, f]) => `${e} (${f})`);
  ok(unclassified(have).length === 0, `every function that calls a resolver is classified once, by name AND file — ${pairsOf(have).length} functions: ${pairsOf(have).filter(([e, f]) => isAnswerAt(e, f)).length} answer, ${pairsOf(have).filter(([e, f]) => rowAt(CONSUMERS, e, f)).length} consume, ${pairsOf(have).filter(([e, f]) => rowAt(INNER, e, f)).length} inner`, unclassified(have));
  const twice = [...Object.keys(CONSUMERS), ...Object.keys(INNER)].filter((n, i, a) => base.has(n) || a.indexOf(n) !== i);
  ok(twice.length === 0, 'no function is in two lists', twice);
  const callersNow = new Set(pairsOf(have).map(([e, f]) => `${e}|${f}`));
  const dead = [...Object.entries(CONSUMERS), ...Object.entries(INNER)].filter(([n, r]) => !callersNow.has(`${n.split('@')[0]}|${r.file}`)).map(([n]) => n);
  ok(dead.length === 0, 'every consumer and inner row still calls a resolver (no dead reason)', dead);
  ok(Object.values(CONSUMERS).every((c) => typeof c.why === 'string' && c.why.length > 40 && (Array.isArray(c.fields) || (c.fields === null && typeof c.gap === 'string' && c.gap.length > 20))) && Object.values(INNER).every((x) => base.has(x.of) && typeof x.why === 'string'),
    'every consumer names its reason and the fields of its return that carry an account (or says why that search is not mechanical); every inner closure names its resolver');
  // CONTROLS
  const pickPlant = '\nfunction pick(s) { return poolCurrent(s._accountId); }\n';
  const pm = unclassified(census(scope(ENGF), (f) => (f === ENGF ? read(f) + pickPlant : read(f))));
  ok(pm.length === 1 && pm[0] === `pick (${ENGF})`, 'CONTROL: a planted plainly named wrapper («pick», returning the pool\'s current) is red by name', pm);
  // a same-named function in ANOTHER file is another function (主开发 09:12Z): a consumer's name planted in a file that is not its own
  const twinPlant = '\nfunction setup(s) { return poolCurrent(s._accountId) ? 1 : 0; }\n';
  const tw = unclassified(census(scope(ENGF), (f) => (f === ENGF ? read(f) + twinPlant : read(f))));
  ok(CONSUMERS.setup && CONSUMERS.setup.file !== ENGF && tw.length === 1 && tw[0] === `setup (${ENGF})`, 'CONTROL: a consumer\'s name («setup») defined in another file is red by name and file', tw);
  // every unscoped resolver has its home, and each home still defines it
  const defines = (file, name) => read(file).split('\n').some((l) => { const m = FN.exec(l); if ((m && m.slice(1).find(Boolean) === name) || l.startsWith(`  async ${name}(`)) return true; for (const d of l.matchAll(DEP)) if (d[1] === name) return true; return false; });
  const unscoped = RESOLVERS.filter((e) => !String(e).includes('@') && !String(e).includes('.'));
  const homeless = unscoped.filter((n) => !HOME[n] || !HOME[n].length || !HOME[n].every((f) => defines(f, n)));
  ok(homeless.length === 0 && Object.keys(HOME).every((n) => unscoped.includes(n)), `every resolver not scoped to a file has its HOME, and each home still defines it (${unscoped.length} names)`, homeless);
  const moved = 'gatherPlan';   // a consumer moved to answering, without its callers' rows
  const dm = diff(census(files, read, [...RESOLVERS, moved]), want);
  ok(!!CONSUMERS[moved] && dm.fresh.length > 0 && dm.fresh.every((x) => x.startsWith(moved + '|')), 'CONTROL: a consumer moved to answering without its callers\' rows is red (its calls are fresh rows, by name)', dm.fresh);
}

console.log('§e THE ECHO LEG — a consumer\'s reason is CHECKED: no field of its return that carries an account is read into a spend, a reading\'s file name or a spawn\'s account (主开发 2026-11-19 05:43Z)');
// For each consumer with fields: each call of it, the variable its result is bound to on that line, and the next 40 lines — a read of
// one of those fields (off the variable, or off the call itself) on a line that names a SINK is red BY NAME («an echo used as the
// billing account»). The sinks are the stage words in code: a spend (the guard's authorize / noteSpend / a credit's consume / the cost
// record), a reading's file name (the usage cache's writer, its cacheDir), a spawn's account (resolveForSpawn, setPoolTarget, an
// _accountId assignment; the guard's own note and release, through its handle or its noteSpend / releaseSpend). ONE HOP is followed:
// a field renamed into a variable (`const k = r.current`) and that variable read into a sink. THE GAPS, said: a consumer whose return
// is not a plain object (fields null: its row says why); a read in another function than the call's, or past 40 lines; a
// destructured field; a second rename.
export const SINK = /\b(?:authorize|authorizeBatch|authorizeSpend|authorizeSpendBatch|writeCacheObject|writeUsageCacheForKey|setPoolTarget|resolveForSpawn|consumeResetCreditFor|recordUsageAttribution|noteSpend|releaseSpend)\s*\(|\bspendGuard\.(?:note|release)\s*\(|\b_accountId\s*=[^=]|\bcacheDir\s*:/;
export function echoHits(files, readOf, consumers = CONSUMERS) {
  const hits = [];
  const withF = Object.keys(consumers).filter((k) => Array.isArray(consumers[k].fields) && consumers[k].fields.length);
  const esc = (x) => String(x).replace(/[$]/g, '\\$');
  for (const f of files) {
    let text = ''; try { text = readOf(f); } catch { continue; }
    const L = text.split('\n');
    const found = namesIn(text, withF);
    for (const [name, c] of Object.entries(consumers)) {
      const n = name.split('@')[0];
      if (!found.has(n) || !Array.isArray(c.fields) || !c.fields.length) continue;
      if (name !== n && f !== c.file && consumers[`${n}@${f}`]) continue;   // B-574d: a name scoped to its file: in the home of its namesake the calls are the namesake's, judged there by its own row
      L.forEach((line, i) => {
        if (!line.includes(n + '(')) return;
        const at = line.indexOf(n + '('); if (at < 0 || (at > 0 && /[\w$]/.test(line[at - 1]))) return;
        const v = (line.match(new RegExp(`(?:const|let|var)\\s+(\\w+)\\s*=[^;]*\\b${esc(n)}\\(`)) || [])[1];
        const hop = new Set();   // one hop: a field renamed into a variable, then that variable into a sink
        const reads = (l) => c.fields.some((fl) => (v && new RegExp(`\\b${v}\\??\\.${fl}\\b`).test(l)) || new RegExp(`${esc(n)}\\([^)]*\\)\\??\\.${fl}\\b`).test(l))
          || [...hop].some((x) => new RegExp(`\\b${x}\\b`).test(l) && !new RegExp(`(?:const|let|var)\\s+${x}\\b`).test(l));
        for (let j = i; j < Math.min(L.length, i + 40); j++) {
          if (v) for (const fl of c.fields) { const h = L[j].match(new RegExp(`(?:const|let|var)\\s+(\\w+)\\s*=\\s*${v}\\??\\.${fl}\\b`)); if (h) hop.add(h[1]); }
          if (reads(L[j]) && SINK.test(L[j])) { hits.push(`${name} (${f}:${j + 1}): ${L[j].trim().slice(0, 90)}`); break; }
        }
      });
    }
  }
  return hits;
}
{
  const withFields = Object.entries(CONSUMERS).filter(([, c]) => Array.isArray(c.fields) && c.fields.length);
  const eh = echoHits(files, read);
  ok(eh.length === 0, `no consumer's account field is read into a spend, a reading's file name or a spawn's account («an echo used as the billing account») — ${withFields.length} consumers with fields, ${Object.values(CONSUMERS).filter((c) => c.fields === null).length} stated gaps`, eh);
  const [cn, cc] = withFields.find(([, c]) => files.includes(c.file));
  const plantE = `\nfunction plantedEcho(s) { const r = ${cn.split('@')[0]}(s); usageWrite.writeCacheObject({ cacheDir: 'x', key: r.${cc.fields[0]} }); }\n`;
  const ep = echoHits([cc.file], (f) => read(f) + plantE);
  ok(ep.length === 1 && ep[0].startsWith(cn + ' ('), `CONTROL: a planted read of ${cn}()'s «${cc.fields[0]}» into a reading's file name is red by name`, ep);
  const plantH = `\nfunction plantedHop(s) { const r = ${cn.split('@')[0]}(s); const k = r.${cc.fields[0]}; spendGuard.note({ reason: 'x', identity: { key: k } }); }\n`;
  const eh2 = echoHits([cc.file], (f) => read(f) + plantH);
  ok(eh2.length === 1 && eh2[0].startsWith(cn + ' ('), `CONTROL: the same field renamed into a variable, then into the guard's own note, is red by name (one hop)`, eh2);
}

console.log('§f THE HANDED-ON NAMES — a resolver passed BY REFERENCE under another property name is red unless the receiving name is a declared resolver (主开发 2026-11-19 09:12Z)');
// `poolChooser: poolChooserForModel` hands the engine's chooser to the create; ws-create receives it as poolChooser, hands it on as
// chooseMember, and accounts calls opts.chooseMember: every received name is declared where it is called. A reference is a
// property value that ENDS there (`key: name,` / `key: x.name }`), never a call or a test (`x.name ? …`). WHY decideDefaultTarget IS
// NO RESOLVER: it DECIDES the pool default's next member from the readings and calls no resolver; its answer bills only after the
// write it feeds (updatePool / setPoolTarget), which poolCurrent then reads — the chooser it is handed through (chooseDefault,
// chooseMember) is declared. WHY removalTargetFor IS NO RESOLVER (主开发 09:40Z): it DECIDES where a removed member's conversations go
// (the soonest usable member) from the readings and calls no resolver; it is handed on as chooseLink, whose answer bills only after
// the link write it feeds — which poolCurrentFor then reads. THE RECEIVER'S FILE, said: §f checks that the receiving NAME is a
// declared resolver somewhere, not that it is declared in the very file that receives it (a gap by name).
export function handedOn(files, readOf, names = RESOLVERS) {
  const out = [];
  const ents = names.map((e) => { const full = String(e).split('@')[0]; return { full, last: full.split('.').pop(), only: String(e).includes('@') ? String(e).slice(String(e).indexOf('@') + 1) : null }; });
  const alt = [...new Set(ents.map((x) => x.last))].sort((a, b) => b.length - a.length).map((n) => n.replace(/[$]/g, '\\$')).join('|');
  const re = new RegExp(`(?<![\\w$.])([A-Za-z_$][\\w$]*)\\s*:\\s*((?:[A-Za-z_$][\\w$]*\\.)*(?:${alt}))\\s*(?=[,}]|$)`, 'gm');
  const declared = new Set(ents.map((x) => x.last));
  for (const f of files) {
    let text = ''; try { text = readOf(f); } catch { continue; }
    for (const m of text.matchAll(re)) {
      const [, key, ref] = m;
      const last = ref.split('.').pop();
      if (key === last) continue;   // shorthand-like `name: name` hands on the same name
      if (!ents.some((x) => x.last === last && (!x.only || x.only === f) && (ref === x.full || ref.endsWith('.' + x.full) || ref === x.last || ref.endsWith('.' + x.last)))) continue;   // that name is no resolver in this file
      const ls = text.lastIndexOf('\n', m.index) + 1, lineText = text.slice(ls, text.indexOf('\n', m.index) < 0 ? text.length : text.indexOf('\n', m.index));
      const t = lineText.trimStart(); if (t.startsWith('//') || t.startsWith('*') || lineText.slice(0, m.index - ls).includes('//')) continue;
      if (!declared.has(key)) out.push(`${f}:${text.slice(0, m.index).split('\n').length} ${key}: ${ref}`);
    }
  }
  return out;
}
{
  const ho = handedOn(files, read);
  ok(ho.length === 0, 'every resolver handed on under another property name is received under a declared name (its calls are rows where it is received)', ho);
  const ENGF = 'src/server/usage-pool-engine.js';
  const hp = handedOn([ENGF], (f) => read(f) + '\nconst plantedDeps = { pickMember: poolCurrentFor, other: 1 };\n');
  ok(hp.length === 1 && hp[0].endsWith(' pickMember: poolCurrentFor'), 'CONTROL: a resolver planted under another property name («pickMember: poolCurrentFor») is red by name', hp);
  const hd = handedOn(['server.js'], (f) => read(f), RESOLVERS.filter((e) => e !== 'poolChooser@src/ws-create.js'));
  ok(hd.some((x) => / poolChooser: poolChooserForModel$/.test(x)), 'CONTROL: the receiving name taken out of the list, server.js\'s poolChooser hand-off is red by name', hd);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
