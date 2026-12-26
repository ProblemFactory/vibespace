#!/usr/bin/env node
// SLACK «SEND DIRECTLY», ONE CONVERSATION AT A TIME (主开发 r11355 + r11359, B-4d19). FAST: the PURE rule, the REAL engine over
// the recorded Slack answers (scripts/fixtures/slack-vendor.cjs) and the real routes over a stand-in engine — no live call,
// no real workspace. The owner's bounds are legs: the default stays review; NOTHING turns direct at the update; a conversation
// shared with another organization stays review, and a send grant made while the audience is not known reads capped until it
// is known and is refused at the write where it is known shared.
//   ① the PURE rule (D2 / D3): direct holds for a DM, a private channel, the workspace; a shared conversation, a missing
//      audience or a kind it does not list reads review with reason `audience` (the guards still add); a row without
//      `directAudiences` is untouched; the picker, the delegation line and the cap say the case's clause; the write keeps a
//      grant while the audience is not known and refuses it where it is known shared; zh and ja carry every new word.
//      REDS: a copy with no audience rule; a copy where a missing audience reads direct
//   ② D1 SHARED WINS OVER «DM»: a direct message carrying the shared flag reads `external` (RED: the old order); r11897 M1: a
//      DM with NO flag whose person is of another team reads `external`, a person not known `unknown`, the own team `dm` (RED: a
//      DM read by the flag alone); S1: an unknown shape is not `public`, an answer naming another conversation is not read (REDS)
//   ③ D4 the account never reads direct: the setter refuses it by name; a hand-written account direct reads review
//   ④ D3 + E7 on the real engine: «send directly» on a conversation whose audience is not known is KEPT and reads review;
//      a send grant there is KEPT and capped; the agent's proposal re-reads the audience once and, the conversation being
//      shared, waits (reason audience) — nothing sent; then the picker offers review alone, the status line and the
//      agent's list say why, a second «direct» and a second grant are refused with the clause. RED: the wiring left out
//   ⑤ r11359 (b): the same grant on a conversation read PRIVATE afterwards holds by itself — no second write — and sends
//   ⑥ M1 (r11837) a direct send is judged on an audience read AT that send: a kept copy an hour old says private, the
//      vendor now says shared ⇒ waits, nothing sent; the read fails ⇒ not known, waits; private again ⇒ sent with exactly one
//      read; after a re-authorize each direct proposal reads once. RED: a copy judging the kept copy sends into the shared one
//   ⑦ E2 a lost answer promises no receipt (inline and at the collect door), and offers no «Check outcome» on Slack.
//      RED: the old promise
//   ⑧ E6 nothing at the update: under the RELEASE row every setter refuses direct and every send grant is refused at every
//      grain; a duplicate and a backup carry no policy. CONTROL: the same rows, where the new row allows them, send at once
//   ⑨ E1 a token caller sets no policy and grants no send (eight doors); reads and draft grants pass. RED: one door open
//   ⑩ E5 the pacing as it is: three sends at once to one conversation on the real adapter — two sent, one refused before
//      any request (one message a second per conversation), none lost
//   ⑪ r11897 M1 on the real engine: a DM with another team's person and no shared flag waits on the propose AND the reaction;
//      a person not known waits; the own team sends. RED: an adapter copy reading the DM by the flag alone sends both through
//   ⑫ r11897 S2: a direct reaction reads the conversation again — shared ⇒ waits, not heard ⇒ waits, after a re-authorize its
//      authority is judged on that read and it goes. RED: a copy judging the kept entry (policy and authority)
//   ⑬ r11897 S5: the read refused by the account's own pace ⇒ waits; where shared, a thread reply and a file wait; where
//      public, the thread reply goes into the thread after one read
//   ⑭ r11934 F1: the DM person's lookup refused by the pace leaves the person not known — a direct send waits, a review DM keeps
//      its reply box (RED: the lookup's refusal failing the whole read); F3: a group DM set to direct waits («group»), the
//      picker says so, the policy door refuses direct (RED: an adapter copy reading the group DM as private sends); r11937 W2: a
//      stale person record whose refresh is refused is not used — waits (RED: the stale record used sends); W1 (in ①): every
//      kind's «Seen by» words and a CENSUS of the audience kind's readers (REDS: a planted sixth kind; a reader lacking one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
// a red control's product edit, its anchor judged BY NAME (B-0d3e): any count but one is a red row of this suite naming the anchor
function editAnchor(text, from, to, file) {
  const t = String(text), n = t.split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return t.replace(from, () => to);
}

const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const STORE = require(path.join(REPO, 'src/server/integration-store.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const slack = require(path.join(REPO, 'src/channels/slack.js'));
const P = require(path.join(REPO, 'src/channel-policy.js'));
const F = require(path.join(REPO, 'src/channel-filter.js'));
const { createSlackVendor, FX, TOKEN } = require(path.join(REPO, 'scripts/fixtures/slack-vendor.cjs'));
const express = require('express');
const ROOT = scratch('chan-slack-direct');
const MC = mutantCopies('slack-direct', REPO);
const engines = [];
const servers = [];
process.on('exit', () => { for (const e of engines) { try { e.stop(); } catch {} } for (const s of servers) { try { s.close(); } catch {} } try { fs.rmSync(ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {} });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => process.exit(143));
const SHIFT = Math.floor(Date.now() / 1000) - 1700000100 - 3600;   // the recorded instants moved to an hour ago (as test-channels-slack-send)
let clock = Date.now();
const now = () => clock;
const FAST_PACE = (() => { let t = 0; return { paceClock: () => t, sleep: (ms) => new Promise((r) => { t += ms; setImmediate(r); }) }; })();
const AGENT = { kind: 'agent', id: 'agent-direct-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
const PRINCIPAL = { kind: 'agent', id: AGENT.id, name: AGENT.name };
const quiet = { log() {}, warn() {}, error() {} };
const SHARED_WORDS = 'it includes people outside your workspace: every message waits for your approval';
const UNKNOWN_WORDS = 'who would see it is not known yet: every message waits for your approval until it is — it is read when the conversation is next opened or written to';
const UNKNOWN_CAP = 'send waits: who would see it is not known yet — it is read when the conversation is next opened or written to';
const GROUP_WORDS = 'a group direct message: its members are not read one by one — the replies an agent drafts here always wait for your approval, whatever its setting';
const GROUP_REASON = 'a group direct message (its members are not read one by one)';
const KEPT_WORDS = 'your “send directly” is kept and applies again if it stops being shared';
const REFUSE_SHARED = 'This conversation includes people outside your workspace: “send directly” is not offered here — every message waits for your approval';
const ROW = slack.caps;   // the NEW row: policyModes review+direct, accountPolicyModes review, directAudiences dm/private/public

const failInfo = { on: false };   // ⑥ (b): conversations.info fails while on (a transport error)
const rate429 = { on: false };   // ⑬: conversations.info answered 429 (Retry-After 30) while on — the adapter's own pace then holds the method
/** The fetch the worlds of ⑥ (b), ⑫ and ⑬ see: conversations.info fails, or is rate-limited, while a flag is on. */
const infoWrap = (f) => (u, init) => {
  const info = String((u && u.url) || u).includes('/conversations.info');
  if (info && failInfo.on) return Promise.reject(new Error('socket hang up'));
  if (info && rate429.on) return Promise.resolve(new Response(JSON.stringify({ ok: false, error: 'ratelimited' }), { status: 429, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '30' } }));
  return f(u, init);
};
const ts = (n) => `${1700000000 + n + SHIFT}.${String(100 + n).padStart(6, '0')}`;   // a recorded #general message's id (as test-channels-slack-send)
const reactionsAdded = (v) => v.state.reactions.filter((r) => r.op === 'add').length;
async function mkEngine(name, { engMod = ENG, registry = undefined, mode = {}, fetchWrap = null } = {}) {
  const v = createSlackVendor({ mode: { tsShift: SHIFT, ...mode } });
  const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true });
  const integrations = STORE.create({ dataDir: path.join(dir, 'store'), env: {}, now, broadcast: () => {}, drivePresets: () => [], log: quiet });
  const eng = engMod.create({ dataDir: path.join(dir, 'eng'), env: {}, now, broadcast: () => {}, integrations, fetch: fetchWrap ? fetchWrap(v.fetchFn) : v.fetchFn, log: quiet, ...(registry ? { registry } : {}), ...FAST_PACE });
  engines.push(eng);
  return { eng, v };
}
async function settle(eng, id) {
  for (let i = 0; i < 200; i++) { if (eng.store.readTail(id, 'C0GENERAL', { limit: 1 }).length) return true; await new Promise((r) => setTimeout(r, 25)); }
  return false;
}
async function connected(name, opts) {
  const m = await mkEngine(name, opts);
  const st = await m.eng.startOAuth({ kind: 'slack' });
  const flowId = st.flowId || (st.flow && st.flow.flowId);
  await m.eng.oauthCallback({ flowId, url: TOKEN });
  const c = await m.eng.connect('slack', { flowId });
  const id = c.adapter.id;
  const settled = await settle(m.eng, id);
  return { ...m, id, settled };
}
const recOf = (eng, id) => eng.adapterRecords().adapters.find((r) => r.id === id);
const infoCalls = (v, convId) => v.calls.filter((c) => c.method === 'conversations.info' && c.params && c.params.channel === convId).length;
/** WHO WOULD SEE IT NOT KNOWN: the conversation's kept caps (read, send) without their audience — a copy kept before the
 *  audience was read, as a re-authorize's re-judged copy is (a never-read conversation offers no send at all: no grant there). */
async function forgetAudience(eng, id, convId) {
  await eng.refreshConvCaps(id, convId);
  await eng.store.index.update(() => { const en = eng.store.index.entry(id, convId, { create: false }); if (en && en.convCaps) { const { audience, ...kept } = en.convCaps; void audience; en.convCaps = kept; } });
}
/** «send directly» chosen while the audience is not known, an agent granted send there — both KEPT (r11359 (a), (b)). */
async function directWhileUnknown(W, convId) {
  const { eng, id } = W;
  await forgetAudience(eng, id, convId);
  await eng.setReach(id, convId, { principal: PRINCIPAL, level: 'visible' });
  const pol = await eng.setPolicy(id, convId, 'direct');
  const acc = await eng.setAccess(id, { kind: 'conversation', convId }, [{ principal: PRINCIPAL, authority: 'send' }]);
  return { pol, acc };
}
/** An engine copy (the engine and its three family files as ONE text) with one product line edited. */
function engineCopy(from, to, tag) { return require(MC.write('src/server/channels-engine.js', editAnchor(engineSource(REPO), from, to, `channels engine (${tag})`), tag)); }

// ── ① the PURE rule ──
console.log('① the pure audience rule, its words and the write\'s cap');
{
  const base = { mode: 'direct', source: 'conversation', declared: 'direct', modes: ['review', 'direct'] };
  const pol = (kind) => P.withAudience(base, ROW, kind === undefined ? null : { audience: kind === null ? null : { kind } });
  const dm = pol('dm'), priv = pol('private'), pub = pol('public'), ext = pol('external'), none = pol(null), odd = pol('somewhere-else');
  ok(dm.mode === 'direct' && priv.mode === 'direct' && pub.mode === 'direct' && pub.source === 'conversation', 'a DM, a private channel, the workspace: «send directly» holds (the listed kinds)');
  ok(ext.mode === 'review' && ext.source === 'audience' && ext.audienceWhy === 'shared' && ext.declared === 'direct' && ext.heldFrom === 'conversation', 'a conversation SHARED with another organization reads review — source audience, why shared, the choice kept as declared', ext);
  ok(none.mode === 'review' && none.audienceWhy === 'unknown' && odd.mode === 'review' && odd.audienceWhy === 'unknown' && pol(undefined).audienceWhy === 'unknown', 'no audience, or a kind the rule does not list: review, why unknown (fail closed)');
  ok(P.withAudience(base, { policyModes: ['review', 'direct'] }, { audience: { kind: 'external' } }).mode === 'direct', 'a row without directAudiences is untouched (another adapter\'s direct stays direct)');
  const d = (channelPolicy, proposal = {}) => P.decideOutbound({ channelPolicy, guards: {}, proposal: { text: 'hello', authority: 'send', ...proposal }, now: Date.parse('2026-12-14T10:00:00Z') });
  const dPub = d(pub), dExt = d(ext), dNone = d({ ...base, directAudiences: ['dm', 'private', 'public'] }), dLink = d(ext, { text: 'see https://example.com' });
  ok(dPub.mode === 'direct' && dPub.reasons.length === 0, 'the verdict: a listed audience with send authority sends directly', dPub);
  ok(dExt.mode === 'review' && dExt.reasons.includes('audience') === true && dExt.detail.audience === 'shared' && dExt.reasons.includes('channel-policy') === false, 'the verdict: shared ⇒ review, reason audience (shared) — the case named, not the plain policy reason', dExt);
  ok(dNone.mode === 'review' && dNone.detail.audience === 'unknown', 'the verdict: a direct handed with no audience at all reads review (unknown) — by construction', dNone);
  ok(dLink.reasons.includes('audience') === true && dLink.reasons.includes('links') === true, 'the guards still add their own reasons beside it (a link)', dLink.reasons);
  const rx = P.decideReaction({ reactionPolicy: 'direct', channelPolicy: ext, authority: 'send' });
  ok(rx.mode === 'review' && rx.reasons.includes('audience') === true, 'the reaction road reads the same object: a direct reaction in a shared conversation waits (reason audience)', rx);
  ok(P.DECISION_REASONS.includes('audience') === true, 'the closed reason set carries audience');
  // the picker, the delegation line (r11359 (a))
  const mShared = P.policyRowModel({ grain: 'conversation', policy: { ...ext, inherits: { mode: 'review', source: 'default' } } });
  ok(mShared.modes.join() === 'review' && mShared.value === 'review' && mShared.offersDirect === false && mShared.sourceText === `${SHARED_WORDS} — ${KEPT_WORDS}` && mShared.delegationText === `Not full delegation — ${SHARED_WORDS}`, 'the picker for a KNOWN-shared conversation lists review alone, its value review, with the sentence and (r11897 S3 (b)) that the kept «send directly» applies again if it stops being shared; the delegation line says it', mShared);
  const mUnknown = P.policyRowModel({ grain: 'conversation', policy: { ...none, inherits: { mode: 'review', source: 'default' } } });
  ok(mUnknown.modes.join() === 'review,direct' && mUnknown.value === 'direct' && mUnknown.mode === 'review' && mUnknown.sourceText === UNKNOWN_WORDS, 'an audience NOT known: the picker still offers direct, the choice kept, reading review with its clause', mUnknown);
  // r11934 F3: a GROUP direct message — its own held case, said truly, offering no direct
  const grp = pol('group'), dGrp = d(grp), mGrp = P.policyRowModel({ grain: 'conversation', policy: { ...grp, inherits: { mode: 'review', source: 'default' } } });
  const capG = F.authorityCapCode({ offersSend: true, sendWhy: null, policyRequiresReview: true, audienceWhy: 'group' });
  ok(grp.mode === 'review' && grp.audienceWhy === 'group' && dGrp.mode === 'review' && dGrp.detail.audience === 'group' && mGrp.modes.join() === 'review' && mGrp.value === 'review' && mGrp.sourceText === GROUP_WORDS && capG.code === 'audience-group' && F.authorityCapText(capG) === GROUP_WORDS && F.writeCapCode({ offersSend: true, sendWhy: null, policyRequiresReview: true, audienceWhy: 'group' }).code === 'audience-group', 'r11934 F3: a GROUP DM reads review (its own case «group»), the picker offers review alone and says truly that the replies always wait, a send grant is refused at the write', { grp: grp.audienceWhy, d: dGrp.detail.audience, src: mGrp.sourceText });
  const mAcct = P.policyRowModel({ grain: 'account', policy: { mode: 'review', source: 'default', modes: P.policyModesOf(ROW, 'account'), convModes: P.policyModesOf(ROW, 'conversation') } });
  ok(mAcct.offersDirect === false && mAcct.perConversation === true && mAcct.choices.map((c) => c.value).join() === 'review,', 'the ACCOUNT picker offers review only and knows its conversations may send directly (its own sentence)', mAcct.choices);
  // the cap: its words, the write, the read
  const capsShared = { offersSend: true, sendWhy: null, policyRequiresReview: true, audienceWhy: 'shared' }, capsUnknown = { ...capsShared, audienceWhy: 'unknown' };
  ok(F.authorityCapText(F.authorityCapCode(capsShared)) === SHARED_WORDS && F.authorityCapText(F.authorityCapCode(capsUnknown)) === UNKNOWN_CAP, 'the cap says the case\'s clause (shared / not known yet)');
  const wU = F.validateAccess([{ principal: PRINCIPAL, authority: 'send' }], capsUnknown), wS = F.validateAccess([{ principal: PRINCIPAL, authority: 'send' }], capsShared);
  ok(wU.ok === true && wS.ok === false && wS.code === 'authority-capped' && String(wS.why) === SHARED_WORDS, 'the WRITE: a send grant while the audience is not known is KEPT; where it is known shared it is refused with the clause', { wU, wS });
  const aU = F.validateAssignment({ principal: PRINCIPAL, authority: 'send' }, capsUnknown), aS = F.validateAssignment({ principal: PRINCIPAL, authority: 'send' }, capsShared);
  ok(aU.ok === true && aS.ok === false && aS.code === 'authority-capped', 'the assignment door reads the same write cap (kept / refused)', { aU: aU.ok, aS });
  const rU = F.effectiveAuthority({ authority: 'send' }, capsUnknown), rK = F.effectiveAuthority({ authority: 'send' }, { offersSend: true, sendWhy: null, policyRequiresReview: false, audienceWhy: null });
  ok(rU.authority === 'draft' && rU.clamped === true && rU.why === UNKNOWN_CAP && rK.authority === 'send', 'the READ: the kept grant reads capped (draft) until the audience is known, then send — no second write', { rU, rK });
  ok(F.writeCapCode({ offersSend: false, sendWhy: 'not-a-member', policyRequiresReview: true, audienceWhy: 'unknown' }).code === 'send-not-offered', 'a not-known audience lifts only its own cap at the write: a conversation that offers no send still refuses');
  // zh and ja carry every word this unit added (the reason's two cases, the clauses, the delegation line, the account's sentence)
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
  const JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const WORDS = [SHARED_WORDS, UNKNOWN_WORDS, UNKNOWN_CAP, 'Not full delegation — {why}', 'it includes people outside your workspace', 'who would see it is not known yet',
    'On this channel, “send directly” is chosen for one conversation at a time (its Reach & policy…); the account always asks first.', KEPT_WORDS, REFUSE_SHARED, GROUP_WORDS, GROUP_REASON, 'the {n} people in this group direct message', 'the people in this group direct message', 'everyone in it — includes people outside your workspace'];
  const missing = WORDS.filter((w) => !(w in ZH) || !(w in JA));
  ok(missing.length === 0, `zh and ja carry every new word (${WORDS.length})`, missing);
  const OUTBOX = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
  const caseLine = OUTBOX.split('\n').find((l) => l.includes("case 'audience':")) || '';
  ok(caseLine.includes("t('it includes people outside your workspace')") === true && caseLine.includes("t('who would see it is not known yet')") === true && caseLine.includes("detail.audience === 'shared'") === true, 'the card\'s reason words (reasonLabel) read the case from the card\'s own verdict', caseLine.trim());
  const WORDS_SRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf-8');
  ok(WORDS_SRC.includes(`if (r.why === 'audience-shared') return t('${REFUSE_SHARED}');`) === true, 'r11897 S3 (c): the policy door\'s «audience shared» refusal is worded in the person\'s language (routeErrorText; zh and ja above)');
  // r11937 W1: WHO WILL SEE IT, in words — every kind of the closed set by name; a kind the reader does not know is no row
  const AW = (a) => P.audienceWords(a);
  const aw = { group3: AW({ kind: 'group', members: 3, title: 'mpdm-x' }), group: AW({ kind: 'group' }), extNone: AW({ kind: 'external', orgs: ['Acme'] }), extNamed: AW({ kind: 'external', orgs: ['Acme', 'Globex'], title: '#partners' }), dm: AW({ kind: 'dm' }), priv: AW({ kind: 'private', members: 4, title: '#ops' }), pub: AW({ kind: 'public', orgs: ['Acme'], members: 40, title: '#general' }), planted: AW({ kind: 'planted' }) };
  ok(aw.group3 === 'the 3 people in this group direct message' && aw.group === 'the people in this group direct message', `W1: a group DM's card says the people in it, with their number where known («${aw.group3}» / «${aw.group}») — never the workspace`);
  ok(aw.extNone === 'everyone in it — includes people outside your workspace' && aw.extNamed === '#partners · everyone in it — includes people from Globex', `W1: an external kind with no other organization named says «people outside your workspace» (${aw.extNone}); a named one names it (${aw.extNamed})`);
  ok(aw.dm === 'only the person in this direct message' && aw.priv === '#ops · its 4 members' && aw.pub === '#general · everyone in Acme (40)' && aw.planted === null, 'W1: the other kinds keep their words; a kind the reader does not know gives NO row (null), never «everyone in the workspace»', aw);
  const OUTBOX_SRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-outbox.js'), 'utf-8');
  ok(OUTBOX_SRC.includes('P.audienceWords(p.audience, { t })') === true && /function audienceText\(/.test(OUTBOX_SRC) === false && OUTBOX_SRC.includes("if (seenBy) card.appendChild(envRow('chan-prop-audience'") === true, 'W1: the approval card draws «Seen by» from that ONE reader, and only when it has words');   // stale-pins: kept — a deliberate absence check (the card's own wording function is gone)
  // THE CENSUS: every reader of an audience kind names every kind of the registry's closed set (src/channels/index.js AUDIENCE_KINDS)
  const READERS = [
    { name: 'the card\'s words (channel-policy audienceWords)', file: 'src/channel-policy.js', from: 'function audienceWords(', to: '\n}\n' },
    { name: 'the policy\'s hold (channel-policy AUDIENCE_HOLD_OF)', file: 'src/channel-policy.js', from: 'const AUDIENCE_HOLD_OF', to: ';\n' },
    { name: 'the adapter\'s rule (slack convCaps kind)', file: 'src/channels/slack.js', from: "const kind = ext ? 'external'", to: ';\n' },
  ];
  const textOf = (r, src = fs.readFileSync(path.join(REPO, r.file), 'utf-8')) => { const i0 = src.indexOf(r.from); return i0 < 0 ? '' : src.slice(i0, src.indexOf(r.to, i0) + r.to.length); };
  // a kind is NAMED as a quoted literal ('dm') or as a table key (dm:)
  const names = (text, k) => text.includes(`'${k}'`) || new RegExp(`\\b${k}\\s*:`).test(text);
  const lacking = (kinds, texts) => texts.flatMap(([name, text]) => (text ? kinds.filter((k) => !names(text, k)).map((k) => `${name} lacks '${k}'`) : [`${name}: NOT FOUND`]));
  const KINDS = CH.AUDIENCE_KINDS.slice(), texts = READERS.map((r) => [r.name, textOf(r)]);
  const miss = lacking(KINDS, texts);
  ok(KINDS.length === 5 && KINDS.includes('group') === true && miss.length === 0, `W1 CENSUS: each of the ${READERS.length} readers of an audience kind names every kind of the registry's set (${KINDS.join(', ')})`, miss);
  const planted = lacking([...KINDS, 'planted'], texts), cardText = texts[0][1];
  const oneLacks = lacking(KINDS, [[texts[0][0], cardText.split('\n').filter((l) => !l.includes("case 'group':")).join('\n')], texts[1], texts[2]]);
  ok(planted.length === READERS.length && planted.every((x) => x.endsWith("lacks 'planted'")) === true && oneLacks.length === 1 && oneLacks[0] === "the card's words (channel-policy audienceWords) lacks 'group'", `NEGATIVE CONTROLS — a sixth kind planted in the set is named lacking in every reader (${planted.length}); a card without the group case is named by reader and kind (${oneLacks.join('; ')})`, { planted, oneLacks });
  // REDS: the rule is what holds
  const PSRC = fs.readFileSync(path.join(REPO, 'src/channel-policy.js'), 'utf-8');
  const noRule = require(MC.write('src/channel-policy.js', editAnchor(PSRC, '  if (!p || !Array.isArray(p.directAudiences)) return null;\n', '  return null;\n', 'src/channel-policy.js'), 'no-audience-rule'));
  const missDirect = require(MC.write('src/channel-policy.js', editAnchor(PSRC, "  if (kind && p.directAudiences.includes(kind)) return null;\n", "  if (!kind || p.directAudiences.includes(kind)) return null;\n", 'src/channel-policy.js'), 'missing-reads-direct'));
  const extRed = noRule.decideOutbound({ channelPolicy: { ...base, audience: { kind: 'external' }, directAudiences: ['dm', 'private', 'public'] }, guards: {}, proposal: { text: 'hello', authority: 'send' }, now: Date.parse('2026-12-14T10:00:00Z') });
  const noneRed = missDirect.withAudience(base, ROW, null);
  ok(extRed.mode === 'direct' && noneRed.mode === 'direct', 'NEGATIVE CONTROLS — a copy with no audience rule sends straight into a shared conversation; a copy where a missing audience passes reads direct (the rule is what holds both)', { extRed: extRed.mode, noneRed: noneRed.mode });
}

// ── ② D1 + r11897 M1 / S1: the conversation's kind, on the real adapter over the recorded vendor ──
console.log('② the kind: shared before DM; a DM is internal only with a person KNOWN of the own workspace; no unknown shape is public');
const NEW_KIND = "const kind = ext ? 'external' : c.is_im ? (imPeer === 'own' ? 'dm' : imPeer === 'other' ? 'external' : 'unknown')";
{
  const tokens = { read: () => ({ token: { access_token: TOKEN, scopes: String(FX.scopesHeader).split(','), team: 'T0ACME001', teamName: 'Acme' }, why: null }), write: async () => {}, clear: async () => {} };
  const ROWS = {
    D0EXTIM01: { id: 'D0EXTIM01', is_im: true, is_ext_shared: true, user: 'U0EXT0001', connected_team_ids: ['T0OTHER01'] },   // the flag set
    D0EXTNOFL: { id: 'D0EXTNOFL', is_im: true, user: 'U0EXT0001' },   // another team's person, NO flag
    D0NOBODY1: { id: 'D0NOBODY1', is_im: true, user: 'U0NOBODY1' },   // a person the vendor does not answer for
    C0ODDSHAP: { id: 'C0ODDSHAP', is_member: true },   // a shape this adapter does not know
    C0WRONGID: { id: 'C0GENERAL', is_channel: true, is_member: true },   // an answer about ANOTHER conversation
    G0MPIMEXT: { id: 'G0MPIMEXT', is_private: true, is_mpim: true, is_member: true, is_ext_shared: true, connected_team_ids: ['T0OTHER01'] },   // a group DM with the flag
  };
  for (const [k, c] of Object.entries(ROWS)) FX['conversations.info'][k] = { ok: true, channel: c };
  const readOf = async (mod, convId) => { const v = createSlackVendor({ mode: { tsShift: SHIFT } }); const a = mod.create({ id: 'd1' }, { fetch: v.fetchFn, now, tokens }); try { const cc = await a.convCaps(convId); return cc && cc.audience ? cc.audience.kind : null; } catch (e) { return `threw ${e && e.code}${e && e.detail && e.detail.why ? ' ' + e.detail.why : ''}`; } };
  const SSRC = fs.readFileSync(path.join(REPO, 'src/channels/slack.js'), 'utf-8');
  const oldOrder = require(MC.write('src/channels/slack.js', editAnchor(SSRC, NEW_KIND, "const kind = c.is_im ? 'dm' : ext ? 'external'", 'src/channels/slack.js'), 'im-first'));   // stale-pins: kept — the RED copy writes the old order back on purpose
  const imByFlag = require(MC.write('src/channels/slack.js', editAnchor(SSRC, NEW_KIND, "const kind = ext ? 'external' : c.is_im ? 'dm'", 'src/channels/slack.js'), 'im-by-flag'));   // stale-pins: kept — the RED copy reads a DM by the flag alone, as a187e36ca did
  const anyPublic = require(MC.write('src/channels/slack.js', editAnchor(SSRC, "c.is_channel === true ? 'public' : 'unknown';", "'public';", 'src/channels/slack.js'), 'any-public'));   // stale-pins: kept — the RED copy reads any shape as public, as before
  const mpimPrivate = require(MC.write('src/channels/slack.js', editAnchor(SSRC, "c.is_mpim ? 'group' : (c.is_private || c.is_group) ? 'private'", "(c.is_private || c.is_mpim || c.is_group) ? 'private'", 'src/channels/slack.js'), 'mpim-private'));   // stale-pins: kept — the RED copy reads a group DM as private, as before
  const anyId = require(MC.write('src/channels/slack.js', editAnchor(SSRC, "      if (typeof c.id === 'string' && c.id !== String(convId)) throw new ChannelError(", "      if (false) throw new ChannelError(", 'src/channels/slack.js'), 'any-id'));
  const got = {};
  try {
    for (const k of ['D0EXTIM01', 'D0EXTNOFL', 'D0NOBODY1', 'D0ALICE01', 'C0ODDSHAP', 'C0WRONGID', 'C0GENERAL', 'G0MPIM001', 'G0MPIMEXT', 'G0PRIVATE']) got[k] = await readOf(slack, k);
    got.redGroup = await readOf(mpimPrivate, 'G0MPIM001');
    got.redOrder = await readOf(oldOrder, 'D0EXTIM01'); got.redFlag = await readOf(imByFlag, 'D0EXTNOFL'); got.redShape = await readOf(anyPublic, 'C0ODDSHAP'); got.redId = await readOf(anyId, 'C0WRONGID');
  } finally { for (const k of Object.keys(ROWS)) delete FX['conversations.info'][k]; }
  ok(got.D0EXTIM01 === 'external', `an IM carrying the shared flag reads external (${got.D0EXTIM01}) — so «send directly» there reads review`);
  ok(got.D0EXTNOFL === 'external' && got.D0NOBODY1 === 'unknown' && got.D0ALICE01 === 'dm', `r11897 M1: an IM with NO shared flag whose person is of another team reads external (${got.D0EXTNOFL}); a person not known reads unknown (${got.D0NOBODY1}); a person of the own workspace reads dm (${got.D0ALICE01})`);
  ok(got.C0ODDSHAP === 'unknown' && got.C0GENERAL === 'public' && got.C0WRONGID === 'threw vendor-error other-conversation', `r11897 S1: a shape the adapter does not know is not public (${got.C0ODDSHAP}); a channel is (${got.C0GENERAL}); an answer naming another conversation is not read (${got.C0WRONGID})`);
  ok(got.G0MPIM001 === 'group' && got.G0MPIMEXT === 'external' && got.G0PRIVATE === 'private' && got.redGroup === 'private', `r11934 F3: a group DM reads group (${got.G0MPIM001}), unless its flag says external (${got.G0MPIMEXT}); a private channel stays private (${got.G0PRIVATE}). NEGATIVE CONTROL — the old shape rule reads the group DM as private (${got.redGroup})`);
  ok(got.redOrder === 'dm' && got.redFlag === 'dm' && got.redShape === 'public' && got.redId === 'public', `NEGATIVE CONTROLS — the old order reads the flagged IM as dm (${got.redOrder}); a DM read by the flag alone sends to another team's person as dm (${got.redFlag}); any shape public (${got.redShape}); any id taken (${got.redId})`);
}

// ── the main world: the real engine, the new row ──
const W = await connected('main');
ok(W.settled === true, 'the main world: Slack connected through the engine, its first pass landed');

// ── ③ D4: the account never reads direct ──
console.log('③ the account always asks first');
{
  const { eng, id } = W;
  const r = await eng.setAccountPolicy(id, 'direct');
  ok(r.ok === false && r.why === 'mode-not-offered' && /one conversation at a time/.test(r.error) === true, 'the account setter refuses direct by name, and says where it is chosen', r);
  await eng.store.adapters.update(() => { recOf(eng, id).policy = { mode: 'direct', by: 'user', at: clock }; });
  const pa = eng.policyFor(recOf(eng, id), null);
  ok(pa.mode === 'review' && pa.source === 'account' && pa.declared === 'direct', 'an account direct written by hand reads review (the account\'s own list)', pa);
  const ac = await eng.setAccess(id, { kind: 'account' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  ok(ac.ok === false && ac.code === 'authority-capped', 'so a send row at the account grain stays refused (policy-review)', ac);
  await eng.store.adapters.update(() => { recOf(eng, id).policy = null; });
  const red = P.policyMode({ mode: 'direct' }, { ...ROW, accountPolicyModes: undefined }, 'account');
  ok(red.mode === 'direct', 'NEGATIVE CONTROL — a row without accountPolicyModes reads an account direct as direct (the row is what withholds it)');
}

// ── ④ D3 + E7 on the real engine ──
console.log('④ a shared conversation: kept, re-read once, held — and every reader says why');
async function sharedLeg(W0) {
  const { eng, v, id } = W0;
  const { pol, acc } = await directWhileUnknown(W0, 'C0SHARED1');
  const before = { posted: v.state.posted.length, info: infoCalls(v, 'C0SHARED1') };
  const p = await eng.propose(AGENT, id, 'C0SHARED1', { text: 'a reply from the agent' });
  return { pol, acc, p, sent: v.state.posted.length - before.posted, reads: infoCalls(v, 'C0SHARED1') - before.info };
}
{
  const { eng, id } = W;
  const L = await sharedLeg(W);
  ok(L.pol.ok === true && L.pol.policy.mode === 'review' && L.pol.policy.source === 'audience' && L.pol.policy.audienceWhy === 'unknown', '«send directly» on a conversation whose audience is not known yet: KEPT, reading review (not known yet)', L.pol);
  ok(L.acc.ok === true, 'a send grant there is KEPT (r11359 (b))', L.acc);
  ok(L.p.ok === true && L.p.decision.mode === 'review' && L.p.decision.reasons.includes('audience') === true && L.p.decision.detail.audience === 'shared' && L.sent === 0 && L.reads === 1, `the agent's proposal re-reads the audience ONCE (${L.reads}), finds it shared and waits for the person (reason audience) — nothing sent (${L.sent})`, L.p.decision);
  const view = eng.conversationView(id, 'C0SHARED1');
  const m = P.policyRowModel({ grain: 'conversation', policy: view.policy });
  ok(view.policy.source === 'audience' && view.policy.audienceWhy === 'shared' && m.modes.join() === 'review' && m.value === 'review' && m.sourceText === `${SHARED_WORDS} — ${KEPT_WORDS}`, 'now KNOWN shared: the picker lists review alone, with the sentence', { policy: view.policy, modes: m.modes });
  const capV = F.authorityCapCode(view.authorityCaps);
  ok(gateOf(capV) && capV.code === 'audience-shared', 'the grant\'s cap now says shared', view.authorityCaps);
  const st = eng.statusFor(AGENT, `${id}/C0SHARED1`);
  ok(gateOf(st) && gateOf(st.conversation) && st.conversation.policy.mode === 'review' && st.conversation.policy.source === 'audience' && st.conversation.policy.audienceWhy === 'shared', 'the status line (vibespace-channels status) says review and why', st && st.conversation);
  const list = eng.listFor(AGENT);
  const row = (list.conversations || []).find((c) => String(c.key).endsWith('C0SHARED1') === true);
  ok(gateOf(row) && row.policy === 'review' && row.policySource === 'audience' && row.policyWhy === 'shared', 'the agent\'s list says review and why (its chip reads «it includes people outside your workspace»)', row && { policy: row.policy, src: row.policySource, why: row.policyWhy });
  // the CLI's words for that row (the same two functions the CLI prints its chip and its status line with)
  const CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf-8');
  const aw = CLI.match(/const audienceWords = (\(why\) => \([^\n]+\));/), pw = CLI.match(/const policyWords = (\(p\) => `[^\n]+`);/);
  const words = aw && pw ? new Function('audienceWords', 'return ' + pw[1])(new Function('return ' + aw[1])()) : null;
  ok(gateOf(words) && gateOf(row) && words({ mode: row.policy, source: row.policySource, why: row.policyWhy }) === 'review (it includes people outside your workspace)' && words({ mode: 'review', source: 'audience', audienceWhy: 'unknown' }) === 'review (who would see it is not known yet)' && verdictOf(/policyWords\(\{ mode: c\.policy, source: c\.policySource, why: c\.policyWhy \}\)/.test(CLI)), 'the CLI says it: «policy: review (it includes people outside your workspace)» on the list row, «… (who would see it is not known yet)» for the other case', aw && pw ? null : 'the CLI\'s two functions were not found');
  const again = await eng.setPolicy(id, 'C0SHARED1', 'direct');
  ok(again.ok === false && again.why === 'audience-shared' && /outside your workspace/.test(again.error) === true, 'a second «direct» on the known-shared conversation is refused with the clause', again);
  await eng.setAccess(id, { kind: 'conversation', convId: 'C0SHARED1' }, []);
  const acc2 = await eng.setAccess(id, { kind: 'conversation', convId: 'C0SHARED1' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  ok(acc2.ok === false && acc2.code === 'authority-capped' && String(acc2.why) === SHARED_WORDS, 'a send grant made where it is known shared is refused at the write, with the clause', acc2);
  // RED (E7): the engine's policy read without the audience step
  const noWire = engineCopy('    return P.withAudience(pol, pc, en ? effectiveConvCaps(rec, en) : null);\n', '    return pol;\n', 'no-audience-wiring');
  const WR = await connected('no-wiring', { engMod: noWire });
  const LR = await sharedLeg(WR);
  ok(LR.p.ok === true && LR.p.decision.mode === 'direct' && LR.sent === 1, `NEGATIVE CONTROL — an engine copy whose policy read leaves the audience out SENDS straight into the shared conversation (${LR.sent} sent): the wiring is what holds it`, LR.p.decision);
}

// ── ⑤ r11359 (b): known private afterwards — the kept grant holds by itself ──
console.log('⑤ the audience read private: the kept grant holds with no second write');
{
  const { eng, v, id } = W;
  const { pol, acc } = await directWhileUnknown(W, 'G0PRIVATE');
  const capsBefore = eng.conversationView(id, 'G0PRIVATE').authorityCaps;
  const rBefore = F.effectiveAuthority({ authority: 'send' }, capsBefore);
  ok(pol.ok === true && acc.ok === true && rBefore.authority === 'draft' && rBefore.why === UNKNOWN_CAP, 'kept and capped while not known (the cap\'s clause)', { pol: pol.ok, acc: acc.ok, rBefore });
  const rowU = (eng.listFor(AGENT).conversations || []).find((c) => String(c.key).endsWith('G0PRIVATE') === true);
  const CLI_SRC = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf-8');
  ok(gateOf(rowU) && rowU.policyReadsAtSend === true && CLI_SRC.includes("c.policyReadsAtSend === true ? 'who would see it is read at your next reply; it may then go at once'") === true, 'r11897 S3 (a): the agent\'s list says the next reply reads who would see it and may then go at once (never «user approves» alone)', rowU && { policy: rowU.policy, why: rowU.policyWhy, readsAtSend: rowU.policyReadsAtSend });
  await eng.refreshConvCaps(id, 'G0PRIVATE');
  const viewAfter = eng.conversationView(id, 'G0PRIVATE');
  const rAfter = F.effectiveAuthority({ authority: 'send' }, viewAfter.authorityCaps);
  ok(viewAfter.policy.mode === 'direct' && viewAfter.policy.source === 'conversation' && rAfter.authority === 'send', 'once read private: the policy reads direct and the same grant reads send — no second act of the person', { policy: viewAfter.policy, rAfter });
  const n0 = v.state.posted.length;
  const p = await eng.propose(AGENT, id, 'G0PRIVATE', { text: 'straight to the private channel' });
  ok(p.ok === true && p.decision.mode === 'direct' && v.state.posted.length === n0 + 1, 'and the agent\'s proposal sends directly', p.decision);
}

// ── ⑥ M1 + E4: a direct send is judged on an audience read AT that send ──
console.log('⑥ a direct send reads the audience at the send (an hour-old copy, a failed read, a re-authorize)');
/** «send directly» on G0PRIVATE with the agent's send grant, its audience read private (the kept copy). */
async function privateDirect(W0) {
  const { eng, id } = W0;
  await eng.setReach(id, 'G0PRIVATE', { principal: PRINCIPAL, level: 'visible' });
  await eng.setPolicy(id, 'G0PRIVATE', 'direct');
  await eng.refreshConvCaps(id, 'G0PRIVATE');
  return eng.setAccess(id, { kind: 'conversation', convId: 'G0PRIVATE' }, [{ principal: PRINCIPAL, authority: 'send' }]);
}
/** The vendor stand-in says G0PRIVATE is now SHARED with another organization while `fn` runs (the fixture restored after). */
async function sharedMeanwhile(fn) {
  const info = FX['conversations.info'].G0PRIVATE.channel, was = { ...info };
  Object.assign(info, { is_ext_shared: true, connected_team_ids: ['T0OTHER01'] });
  try { return await fn(); } finally { for (const k of Object.keys(info)) if (!(k in was)) delete info[k]; Object.assign(info, was); }
}
/** One agent proposal on G0PRIVATE → { p, reads, sent } (the conversation reads and the requests it made). */
async function proposePrivate(W0, text) {
  const { eng, v, id } = W0;
  const i0 = infoCalls(v, 'G0PRIVATE'), n0 = v.state.posted.length;
  const p = await eng.propose(AGENT, id, 'G0PRIVATE', { text });
  return { p, reads: infoCalls(v, 'G0PRIVATE') - i0, sent: v.state.posted.length - n0 };
}
async function reauthLeg(W0) {
  const { eng, v, id } = W0;
  await eng.setReach(id, 'C0GENERAL', { principal: PRINCIPAL, level: 'visible' });
  const pol = await eng.setPolicy(id, 'C0GENERAL', 'direct');
  await eng.refreshConvCaps(id, 'C0GENERAL');
  const acc = await eng.setAccess(id, { kind: 'conversation', convId: 'C0GENERAL' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  clock += 1000;
  await eng.store.adapters.update(() => { recOf(eng, id).lastAuthAt = clock; });   // a Re-authorize: the kept copy is re-judged from the scopes, with no audience
  clock += 1000;
  const held = eng.policyFor(recOf(eng, id), eng.store.index.peek(`${id}/C0GENERAL`));
  const i0 = infoCalls(v, 'C0GENERAL'), n0 = v.state.posted.length;
  const p1 = await eng.propose(AGENT, id, 'C0GENERAL', { text: 'first after the re-authorize' });
  const i1 = infoCalls(v, 'C0GENERAL');
  clock += 2000;
  const p2 = await eng.propose(AGENT, id, 'C0GENERAL', { text: 'second after the re-authorize' });
  return { pol, acc, held, p1, p2, reads1: i1 - i0, reads2: infoCalls(v, 'C0GENERAL') - i1, sent: v.state.posted.length - n0 };
}
const AUDIENCE_READ_LINE = "    const readWanted = (r1, e1, c1) => !own && audienceReadWanted(r1, e1, c1), audienceRead = readWanted(rec, en, ctx);\n";
{
  // (a) the kept copy an HOUR old says private (fresh for six hours); the vendor now says shared ⇒ the direct proposal waits
  const { eng, id } = W;
  clock += 3600e3;
  const kept = eng.conversationView(id, 'G0PRIVATE').policy;
  const A = await sharedMeanwhile(() => proposePrivate(W, 'shared since the last read'));
  ok(kept.mode === 'direct' && A.p.ok === true && A.p.decision.mode === 'review' && A.p.decision.reasons.includes('audience') === true && A.p.decision.detail.audience === 'shared' && A.reads === 1 && A.sent === 0, `M1: a kept copy an hour old says private, the conversation is shared now — the direct proposal reads it at the send (${A.reads} read), waits (reason audience, shared), nothing sent (${A.sent})`, A.p.decision);
  // (c) the read says private again ⇒ sent, with exactly one read
  clock += 2000;
  const C = await proposePrivate(W, 'private again');
  ok(C.p.ok === true && C.p.decision.mode === 'direct' && C.reads === 1 && C.sent === 1, `M1: the read says private again — sent, with exactly one read (${C.reads} read, ${C.sent} sent)`, C.p.decision);
  // E4: after a re-authorize every direct proposal reads it (one read each) and sends
  const R = await reauthLeg(W);
  ok(R.pol.ok === true && R.acc.ok === true && R.held.source === 'audience' && R.held.audienceWhy === 'unknown', 'after the re-authorize the kept copy carries no audience: the direct reads review (not known yet)', R.held);
  ok(R.p1.ok === true && R.p1.decision.mode === 'direct' && R.reads1 === 1 && R.p2.ok === true && R.p2.decision.mode === 'direct' && R.reads2 === 1 && R.sent === 2, `after it, each direct proposal reads the conversation once (${R.reads1}, ${R.reads2}) and sends (${R.sent})`, { p1: R.p1.decision, p2: R.p2.decision });
  // (b) the read FAILS (a transport error on conversations.info) ⇒ not known: waits, nothing sent
  const WF = await connected('read-fails', { fetchWrap: (f) => (u, init) => (failInfo.on && String((u && u.url) || u).includes('/conversations.info') ? Promise.reject(new Error('socket hang up')) : f(u, init)) });
  const accF = await privateDirect(WF);
  clock += 2000;
  failInfo.on = true;
  let B;
  try { B = await proposePrivate(WF, 'the read fails'); } finally { failInfo.on = false; }
  ok(accF.ok === true && B.p.ok === true && B.p.decision.mode === 'review' && B.p.decision.reasons.includes('audience') === true && B.p.decision.detail.audience === 'unknown' && B.sent === 0, `M1: the read fails — not known: the proposal waits (reason audience, unknown), nothing sent (${B.sent}); the kept private copy is never judged`, B.p.decision);
  // RED: the propose judging the KEPT copy (no read at the send) — the a187e36ca road
  const keptJudged = engineCopy(AUDIENCE_READ_LINE, '    const readWanted = () => false, audienceRead = false;\n', 'kept-copy-judged');
  const WK = await connected('kept-copy', { engMod: keptJudged });
  await privateDirect(WK);
  clock += 3600e3;
  const K = await sharedMeanwhile(() => proposePrivate(WK, 'shared since the last read'));
  ok(K.p.ok === true && K.p.decision.mode === 'direct' && K.sent === 1 && K.reads === 0, `NEGATIVE CONTROL — a copy that judges the kept copy SENDS into the conversation shared since its last read (${K.sent} sent, ${K.reads} reads): the read at the send is what holds it`, K.p.decision);
  const RN = await reauthLeg(WK);
  ok(RN.p1.ok === true && RN.p1.decision.mode === 'review' && RN.p1.decision.detail.audience === 'unknown' && RN.reads1 === 0, `NEGATIVE CONTROL — the same copy leaves every proposal waiting (not known yet) after a re-authorize (${RN.reads1} reads)`, RN.p1.decision);
}

// ── ⑦ E2: a lost answer promises no receipt ──
console.log('⑦ a lost answer promises no receipt');
async function lostLeg(W0) {
  const { eng, v, id } = W0;
  await eng.setReach(id, 'C0GENERAL', { principal: PRINCIPAL, level: 'visible' });
  await eng.setPolicy(id, 'C0GENERAL', 'direct');
  await eng.refreshConvCaps(id, 'C0GENERAL');
  await eng.setAccess(id, { kind: 'conversation', convId: 'C0GENERAL' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  const p = await eng.propose(AGENT, id, 'C0GENERAL', { text: 'will be lost' }, { collect: true });
  const q = p.ok ? eng.store.outbox.snapshot().proposals[p.proposal.id] : null;
  const c = p.ok ? await eng.collectReceipt(AGENT, p.proposal.id) : null;
  return { p, q, c, posted: v.state.posted.length };
}
{
  const WL = await connected('lost', { mode: { lose: { 'chat.postMessage': true } } });
  const L = await lostLeg(WL);
  ok(L.p.ok === true && L.p.decision.mode === 'direct' && gateOf(L.q) && L.q.state === 'unknown' && L.posted === 1, 'a direct send whose answer was lost: UNKNOWN, one request', { state: L.q && L.q.state });
  ok(L.p.receiptPending === false && L.p.unknown === true && /outcome unknown/.test(String(L.p.receiptText)) === true, 'the inline answer says not pending, with the unknown words (the CLI never prints «the receipt will come as a message»)', { pending: L.p.receiptPending, text: L.p.receiptText });
  ok(/Check outcome/.test(String(L.p.receiptText)) === false && /check the conversation on the platform/.test(String(L.p.receiptText)) === true, 'Slack cannot look an outcome up: no «press Check outcome», only «check the conversation on the platform»', L.p.receiptText);
  ok(gateOf(L.c) && L.c.ok === true && L.c.pending === false && L.c.unknown === true, 'the collect door says the same (not pending, unknown)', L.c);
  const SRC_LINE = engineSource(REPO).split('\n').find((l) => l.includes("if (fresh && fresh.state === 'unknown' && !fresh.receipt) return {")) || '<missing line>';
  const oldPromise = engineCopy(SRC_LINE + '\n', '', 'unknown-promises-receipt');
  const WO = await connected('lost-old', { engMod: oldPromise, mode: { lose: { 'chat.postMessage': true } } });
  const LO = await lostLeg(WO);
  ok(LO.p.ok === true && LO.p.receiptPending === true, 'NEGATIVE CONTROL — a copy without that answer promises a receipt that will never come (pending)', { pending: LO.p.receiptPending });
}

// ── ⑧ E6: nothing at the update ──
console.log('⑧ under the release row no stored direct and no send row can exist');
{
  const SSRC = fs.readFileSync(path.join(REPO, 'src/channels/slack.js'), 'utf-8');
  const NEW = "  policyModes: Object.freeze(['review', 'direct']),\n  accountPolicyModes: Object.freeze(['review']),\n  directAudiences: Object.freeze(['dm', 'private', 'public']),\n";
  const release = require(MC.write('src/channels/slack.js', editAnchor(SSRC, NEW, "  policyModes: Object.freeze(['review']),\n", 'src/channels/slack.js'), 'release-row'));   // stale-pins: kept — the RED copy writes the release row back on purpose
  const reg = CH.createChannelRegistry(); reg.register(release.adapter);
  const WR = await connected('release', { registry: reg });
  const { eng, id } = WR;
  const sp = await eng.setPolicy(id, 'C0GENERAL', 'direct'), sa = await eng.setAccountPolicy(id, 'direct');
  ok(sp.ok === false && sp.why === 'mode-not-offered' && sa.ok === false && sa.why === 'mode-not-offered', 'the release row: both setters refuse direct (conversation, account)', { sp, sa });
  const send = [{ principal: PRINCIPAL, authority: 'send' }];
  const gA = await eng.setAccess(id, { kind: 'account' }, send);
  const gP = await eng.setGrain(id, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'general' }] }, access: send });
  const gC = await eng.setAccess(id, { kind: 'conversation', convId: 'C0GENERAL' }, send);
  const capped = (g) => g.ok === false && g.code === 'authority-capped' && /requires review/.test(String(g.why)) === true;
  ok(gateOf(capped(gA)) && gateOf(capped(gP)) && verdictOf(capped(gC)), 'the release row: a send grant is refused at EVERY grain (account, rule, conversation — policy-review), so no stored send row can exist', { gA, gP, gC });
  const dup = ENG.DUPLICATE_FIELDS.flatMap((f) => f.paths).filter((p) => /polic/i.test(p));
  ok(ENG.DUPLICATE_FIELDS.length > 0 && dup.length === 0, `an account's duplicate copies no policy (its fields: ${ENG.DUPLICATE_FIELDS.map((f) => f.key).join(', ')})`, dup);
  const PERS = fs.readFileSync(path.join(REPO, 'src/routes/persistence.js'), 'utf-8');
  const sections = [...PERS.matchAll(/\btake\('(\w+)'/g)].map((x) => x[1]);
  ok(sections.length >= 5 && sections.filter((s) => /chan|integr|slack|polic/i.test(s)).length === 0, `a backup carries no channel account and no policy (its sections: ${sections.join(', ')})`);
  // CONTROL: the same rows where the NEW row allows them (a conversation set direct, a send grant) send at once
  clock += 2000;   // past Slack's one-second gap since this conversation's last send (⑥)
  const n0 = W.v.state.posted.length;
  const pc = await W.eng.propose(AGENT, W.id, 'C0GENERAL', { text: 'the control: sent at once' });
  ok(pc.ok === true && pc.decision.mode === 'direct' && W.v.state.posted.length === n0 + 1, 'CONTROL — under the new row a conversation set direct with a send row SENDS at once: the update is quiet only because no road could write them before', pc.decision);
}

// ── ⑨ E1: a token caller sets no policy and grants no send ──
console.log('⑨ a token caller sets no policy and grants no send');
{
  const BEARER = { Authorization: 'Bearer vsst_' + 'a'.repeat(32) }, OWNER = { 'Sec-Fetch-Site': 'same-origin' };
  const SEND = [{ principal: PRINCIPAL, authority: 'send' }], DRAFT = [{ principal: PRINCIPAL, authority: 'draft' }];
  const DOORS = [
    ['the conversation\'s policy', 'PUT', '/api/channels/slack/C0GENERAL/policy', { mode: 'direct' }],
    ['the account\'s access', 'PUT', '/api/channels/adapters/slack/access', { access: SEND }],
    ['a rule\'s access', 'PUT', '/api/channels/adapters/slack/patterns/p1/access', { access: SEND }],
    ['a conversation\'s access', 'PUT', '/api/channels/slack/C0GENERAL/access', { access: SEND }],
    ['the account\'s assignment', 'PUT', '/api/channels/adapters/slack/assignment', { assignment: { principal: PRINCIPAL, authority: 'send' } }],
    ['a conversation\'s assignment', 'PUT', '/api/channels/slack/C0GENERAL/assignment', { assignment: { principal: PRINCIPAL, authority: 'send' } }],
    ['a new rule', 'POST', '/api/channels/adapters/slack/patterns', { pattern: { match: 'any', rules: [{ kind: 'title', value: 'x' }] }, access: SEND }],
    ['a rule\'s edit', 'PUT', '/api/channels/adapters/slack/patterns/p1', { access: SEND }],
  ];
  async function askAll(R) {
    const reached = [];
    // a stand-in engine: every verb answers ok and is RECORDED (the refusal must come before any of them); the wake gate's two
    // reads answer «the account exists, nothing held»
    const FIXED = { adapterRecords: () => ({ adapters: [{ id: 'slack', kind: 'slack' }] }), wakeHeldAt: () => ({ held: false }) };
    const stub = new Proxy({}, { get: (_, k) => (typeof k !== 'string' || k === 'then' ? undefined : (...a) => { reached.push(k); return FIXED[k] ? FIXED[k](...a) : { ok: true }; }) });
    R.setup({ getEngine: () => stub });
    const app = express(); app.use(express.json()); app.use(R.router);
    const s = await new Promise((resolve) => { const x = app.listen(0, '127.0.0.1', () => resolve(x)); });
    servers.push(s);
    // a raw request (the headers sent as written): the owner's own page says same-origin, a token caller carries its bearer
    const one = (method, url, body, headers = {}) => new Promise((resolve) => {
      const n = reached.length, data = JSON.stringify(body);
      const rq = http.request({ host: '127.0.0.1', port: s.address().port, path: url, method, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), ...headers } }, (res) => {
        let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { b += c; });
        res.on('end', () => { let j = {}; try { j = JSON.parse(b); } catch { j = { raw: b.slice(0, 200) }; } resolve({ status: res.statusCode, j, reached: reached.slice(n).filter((k) => !FIXED[k]) }); });
      });
      rq.on('error', (e) => resolve({ status: 0, j: { error: String((e && e.message) || e) }, reached: reached.slice(n) }));
      rq.end(data);
    });
    const out = { agent: [], owner: [] };
    for (const [name, method, url, body] of DOORS) { out.agent.push({ name, ...(await one(method, url, body, BEARER)) }); out.owner.push({ name, ...(await one(method, url, body, OWNER)) }); }
    out.draft = await one('PUT', '/api/channels/slack/C0GENERAL/access', { access: DRAFT }, BEARER);
    s.close();
    return out;
  }
  const routes = require(path.join(REPO, 'src/routes/channels.js'));
  const A = await askAll(routes);
  const open = A.agent.filter((x) => !(x.status === 403 && x.j.code === 'agent-forbidden' && x.reached.length === 0));
  ok(open.length === 0, `a vsst_ caller is refused 403 agent-forbidden at each of the ${DOORS.length} doors, the engine never reached`, open.map((x) => `${x.name}: ${x.status} ${x.j.code} ${x.reached.join()}`));
  const ownerOff = A.owner.filter((x) => x.j.code === 'agent-forbidden' || x.reached.length === 0);
  ok(ownerOff.length === 0, 'the owner\'s own calls pass the same doors (each reaches the engine)', ownerOff.map((x) => `${x.name}: ${x.status} ${x.j.code}`));
  ok(A.draft.j.code !== 'agent-forbidden' && A.draft.reached.length > 0, 'a DRAFT grant by a token caller is unchanged (not this refusal)', A.draft);
  const RSRC = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf-8');
  const R2 = require(MC.write('src/routes/channels.js', editAnchor(RSRC, '    if (refuseAgentBearer(req, res, POLICY_IS_OWNERS)) return;   // E1\n', '', 'src/routes/channels.js'), 'policy-door-open'));
  const B = await askAll(R2);
  routes.setup({ getEngine: () => null });
  const pol = B.agent[0];
  ok(pol.status !== 403 && pol.reached.includes('setPolicy') === true, `NEGATIVE CONTROL — a routes copy without the policy door's refusal lets a token set a sending policy (${pol.status}, the engine reached)`, pol);
}

// ── ⑩ E5: the pacing as it is ──
console.log('⑩ three sends at once to one conversation, on the real adapter');
{
  const v = createSlackVendor({ mode: { tsShift: SHIFT } });
  let c5 = Date.parse('2026-12-14T10:00:00Z');
  const tokens = { read: () => ({ token: { access_token: TOKEN, scopes: String(FX.scopesHeader).split(','), teamName: 'Acme' }, why: null }), write: async () => {}, clear: async () => {} };
  // the adapter's own wait for Slack's one-second gap moves ITS clock when the wait ends (a stand-in clock: exact, instantaneous)
  const a = slack.create({ id: 'pace' }, { fetch: v.fetchFn, now: () => c5, sleep: (ms) => { const until = c5 + ms; return new Promise((r) => setImmediate(() => { if (c5 < until) c5 = until; r(); })); }, tokens });
  const rs = await Promise.allSettled([1, 2, 3].map((i) => a.send('C0GENERAL', { text: `at once ${i}` })));
  const sent = rs.filter((r) => r.status === 'fulfilled' && r.value && r.value.ok === true).length;
  const refused = rs.filter((r) => r.status === 'rejected' && r.reason && r.reason.code === 'rate-limited' && r.reason.detail && r.reason.detail.why === 'send-gap' && r.reason.detail.bucket === true);
  const lost = rs.filter((r) => r.status === 'rejected' && r.reason && (r.reason.code === 'transport' || (r.reason.detail && r.reason.detail.lost === true)));
  ok(sent === 2 && refused.length === 1 && lost.length === 0 && v.state.posted.length === 2, `two sent, one refused BEFORE any request (one message a second per conversation), none lost (${sent} sent, ${refused.length} refused, ${lost.length} lost, ${v.state.posted.length} requests)`, rs.map((r) => (r.status === 'fulfilled' ? 'sent' : `${r.reason && r.reason.code}`)));
}


// ── ⑪ r11897 M1 on the real engine: a one-to-one DM with a person of ANOTHER team, no shared flag ──
console.log('⑪ a DM with another team\'s person (no shared flag) waits, on the propose AND the reaction; one of the own team sends');
/** A world where Alice (the DM D0ALICE01's person) is of ANOTHER team (T0GLOBEX1) and the DM carries no shared flag; the DM
 *  holds one message of Alice's (so a reaction has a target). */
async function dmTeamsWorld(name, opts = {}) {
  // Alice's record in BOTH of the vendor's answers that carry it (users.list — the listing reads it first — and users.info)
  const recs = [FX.users.U0ALICE01, ...(FX['users.list'].members || []).filter((m) => m && m.id === 'U0ALICE01')];
  const was = recs.map((r) => r.team_id);
  for (const r of recs) r.team_id = 'T0GLOBEX1';
  FX.history.D0ALICE01 = { ok: true, has_more: false, messages: [{ type: 'message', user: 'U0ALICE01', text: 'hello from another organization', ts: '1700000050.000150' }], response_metadata: { next_cursor: '' } };
  const restore = () => { recs.forEach((r, i) => { r.team_id = was[i]; }); delete FX.history.D0ALICE01; };
  const W0 = await connected(name, opts);
  await W0.eng.refresh(W0.id, 'D0ALICE01');
  for (let i = 0; i < 200 && !W0.eng.store.readTail(W0.id, 'D0ALICE01', { limit: 1 }).length; i++) await new Promise((r) => setTimeout(r, 25));
  return { ...W0, restore };
}
async function dmLeg(W0) {
  const { eng, v, id } = W0;
  await directWhileUnknown(W0, 'D0ALICE01');
  const i0 = infoCalls(v, 'D0ALICE01'), n0 = v.state.posted.length;
  const p = await eng.propose(AGENT, id, 'D0ALICE01', { text: 'to the person of another organization' });
  const reads = infoCalls(v, 'D0ALICE01') - i0, sent = v.state.posted.length - n0;
  await eng.setReactionPolicy(id, 'direct');
  const target = eng.store.readTail(id, 'D0ALICE01', { limit: 5 }).find((r) => r && r.vendorId) || null;
  const x0 = reactionsAdded(v);
  const rx = target ? await eng.proposeReaction(AGENT, id, 'D0ALICE01', { msg: target.vendorId, key: 'rocket' }) : { ok: false, error: 'no stored message in the DM' };
  return { p, reads, sent, rx, reacted: reactionsAdded(v) - x0 };
}
{
  const WD = await dmTeamsWorld('dm-teams');
  let D, U, O;
  try {
    D = await dmLeg(WD);
    // the person NOT KNOWN (the vendor answers no user for the DM's person): review; then of the OWN team: direct as today
    const { eng, v, id } = WD;
    await directWhileUnknown(WD, 'D0GITHUB1');
    const gh = FX['conversations.info'].D0GITHUB1.channel, ghWas = gh.user;
    gh.user = 'U0NOBODY1';
    try { clock += 2000; U = await eng.propose(AGENT, id, 'D0GITHUB1', { text: 'to a person not known' }); } finally { gh.user = ghWas; }
    const n0 = v.state.posted.length;
    clock += 2000;
    O = await eng.propose(AGENT, id, 'D0GITHUB1', { text: 'to the own workspace' });
    O = { p: O, sent: v.state.posted.length - n0 };
  } finally { WD.restore(); }
  ok(D.p.ok === true && D.p.decision.mode === 'review' && D.p.decision.reasons.includes('audience') === true && D.p.decision.detail.audience === 'shared' && D.reads === 1 && D.sent === 0, `the PROPOSE: a DM with no shared flag whose person is of another team waits (reason audience, shared; ${D.reads} read), nothing sent (${D.sent})`, D.p.decision);
  ok(D.rx.ok === true && gateOf(D.rx.decision) && D.rx.decision.mode === 'review' && D.rx.decision.reasons.includes('audience') === true && D.reacted === 0, `the REACTION there (the account's row direct): waits (reason audience), no reaction added (${D.reacted})`, D.rx);
  ok(U.ok === true && U.decision.mode === 'review' && U.decision.detail.audience === 'unknown', 'a DM whose person is NOT KNOWN (the vendor answers no user): waits, not known', U.decision);
  ok(O.p.ok === true && O.p.decision.mode === 'direct' && O.sent === 1, `a DM with a person of the OWN workspace: sends directly, as before (${O.sent} sent)`, O.p.decision);
  // RED: the adapter reading a DM by the shared flag alone (as a187e36ca) sends the reply AND the reaction through
  const SSRC = fs.readFileSync(path.join(REPO, 'src/channels/slack.js'), 'utf-8');
  const byFlag = require(MC.write('src/channels/slack.js', editAnchor(SSRC, NEW_KIND, "const kind = ext ? 'external' : c.is_im ? 'dm'", 'src/channels/slack.js'), 'im-by-flag-engine'));   // stale-pins: kept — the RED copy reads a DM by the flag alone, as a187e36ca did
  const reg = CH.createChannelRegistry(); reg.register(byFlag.adapter);
  const WR = await dmTeamsWorld('dm-teams-red', { registry: reg });
  let R;
  try { R = await dmLeg(WR); } finally { WR.restore(); }
  ok(R.p.ok === true && R.p.decision.mode === 'direct' && R.sent === 1 && R.rx.ok === true && R.rx.decision.mode === 'direct' && R.reacted === 1, `NEGATIVE CONTROL — an adapter copy reading a DM by the flag alone SENDS the reply (${R.sent}) and the reaction (${R.reacted}) to the person of another organization`, { p: R.p.decision, rx: R.rx.decision });
}

// ── ⑫ r11897 S2: the reaction road judges on what it just read ──
console.log('⑫ a direct reaction reads the conversation again: shared ⇒ waits; not heard ⇒ waits; after a re-authorize it may send');
/** #general set direct, the agent's send grant, the account's reaction row direct — the setting of every leg below. */
async function generalDirect(W0) {
  const { eng, id } = W0;
  await eng.setReach(id, 'C0GENERAL', { principal: PRINCIPAL, level: 'visible' });
  await eng.setPolicy(id, 'C0GENERAL', 'direct');
  await eng.refreshConvCaps(id, 'C0GENERAL');
  await eng.setAccess(id, { kind: 'conversation', convId: 'C0GENERAL' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  await eng.setReactionPolicy(id, 'direct');
}
/** The vendor stand-in says #general is SHARED with another organization while `fn` runs. */
async function generalSharedMeanwhile(fn) {
  const info = FX['conversations.info'].C0GENERAL.channel, was = { ...info };
  Object.assign(info, { is_ext_shared: true, connected_team_ids: ['T0OTHER01'] });
  try { return await fn(); } finally { for (const k of Object.keys(info)) if (!(k in was)) delete info[k]; Object.assign(info, was); }
}
async function reactGeneral(W0, msgN, key) {
  const { eng, v, id } = W0;
  const i0 = infoCalls(v, 'C0GENERAL'), x0 = reactionsAdded(v);
  const rx = await eng.proposeReaction(AGENT, id, 'C0GENERAL', { msg: ts(msgN), key });
  return { rx, reads: infoCalls(v, 'C0GENERAL') - i0, reacted: reactionsAdded(v) - x0 };
}
async function reauth(W0) { clock += 1000; await W0.eng.store.adapters.update(() => { recOf(W0.eng, W0.id).lastAuthAt = clock; }); clock += 1000; }
{
  await generalDirect(W);
  const S = await generalSharedMeanwhile(() => reactGeneral(W, 3, 'tada'));
  ok(S.rx.ok === true && S.rx.decision.mode === 'review' && S.rx.decision.reasons.includes('audience') === true && S.rx.decision.detail.audience === 'shared' && S.reads === 1 && S.reacted === 0, `the read says shared: the direct reaction waits (reason audience, ${S.reads} read), none added (${S.reacted})`, S.rx);
  await reauth(W);
  const A = await reactGeneral(W, 4, 'pray');
  ok(A.rx.ok === true && A.rx.decision.mode === 'direct' && A.rx.decision.reasons.includes('authority') === false && A.reads === 1 && A.reacted === 1, `after a re-authorize the read says public: the authority is judged on that read and the reaction goes (${A.reacted}) — never «may only draft»`, A.rx.decision);
  const WN = await connected('reaction-not-heard', { fetchWrap: infoWrap });
  await generalDirect(WN);
  failInfo.on = true;
  let N;
  try { N = await reactGeneral(WN, 3, 'tada'); } finally { failInfo.on = false; }
  ok(N.rx.ok === true && N.rx.decision.mode === 'review' && N.rx.decision.detail.audience === 'unknown' && N.reacted === 0, 'the read is not heard (a transport failure): the reaction waits, not known, none added', N.rx);
  // RED: a copy whose reaction road judges the KEPT entry (its policy and its authority)
  const kept = require(MC.write('src/server/channels-engine.js', ['channelPolicy: policyFor(rec, enR)', 'const capsA = authorityCapsFor(rec, enR, t);'].reduce((t0, a) => editAnchor(t0, a, a.replace('enR', 'en'), 'channels engine (reaction-kept-judged)'), engineSource(REPO)), 'reaction-kept-judged'));
  const WK = await connected('reaction-kept', { engMod: kept });
  await generalDirect(WK);
  const KS = await generalSharedMeanwhile(() => reactGeneral(WK, 3, 'tada'));
  await reauth(WK);
  const KA = await reactGeneral(WK, 4, 'pray');
  ok(KS.rx.ok === true && KS.rx.decision.mode === 'direct' && KS.reacted === 1 && KA.rx.ok === true && KA.rx.decision.reasons.includes('authority') === true, `NEGATIVE CONTROL — a copy judging the kept entry reacts into the shared conversation (${KS.reacted}) and, after a re-authorize, says «may only draft» (authority)`, { shared: KS.rx.decision, reauth: KA.rx.decision });
}

// ── ⑬ r11897 S5: a read the pace refuses; a thread reply and a file under a direct policy ──
console.log('⑬ the read refused by the account\'s own pace waits; a thread reply and a file wait where shared; a thread reply goes where public');
{
  const WP = await connected('pace-refuses', { fetchWrap: infoWrap });
  const acc = await privateDirect(WP);
  rate429.on = true;
  try { await WP.eng.refreshConvCaps(WP.id, 'G0PRIVATE'); } catch { /* the 429: Slack's own Retry-After now holds the method */ } finally { rate429.on = false; }
  clock += 2000;
  const P5 = await proposePrivate(WP, 'the pace refuses the read');
  ok(acc.ok === true && P5.p.ok === true && P5.p.decision.mode === 'review' && P5.p.decision.detail.audience === 'unknown' && P5.reads === 0 && P5.sent === 0, `the read refused by the account's own pace (Slack's Retry-After still running — no request made, ${P5.reads}): not known, the proposal waits, nothing sent (${P5.sent})`, P5.p.decision);
  const WT = await connected('thread-file', { mode: { scopes: `${FX.scopesHeader},files:write` } });
  const { eng, v, id } = WT;
  await eng.setReach(id, 'C0GENERAL', { principal: PRINCIPAL, level: 'visible' });
  await eng.setPolicy(id, 'C0GENERAL', 'direct');
  await eng.refreshConvCaps(id, 'C0GENERAL');
  await eng.setAccess(id, { kind: 'conversation', convId: 'C0GENERAL' }, [{ principal: PRINCIPAL, authority: 'send' }]);
  const n0 = v.state.posted.length, up0 = v.calls.filter((c) => /^files\./.test(c.method)).length;
  const [TH, FI] = await generalSharedMeanwhile(async () => [
    await eng.propose(AGENT, id, 'C0GENERAL', { text: 'in the thread', replyTo: ts(2), placement: 'thread' }),
    await eng.propose({ kind: 'user' }, id, 'C0GENERAL', { text: 'with a file', attachments: [{ name: 'note.txt', data: Buffer.from('a note').toString('base64') }] }),
  ]);
  ok(TH.ok === true && TH.decision.mode === 'review' && TH.decision.reasons.includes('audience') === true && FI.ok === true && FI.decision.mode === 'review' && FI.decision.reasons.includes('audience') === true && v.state.posted.length === n0 && v.calls.filter((c) => /^files\./.test(c.method)).length === up0, 'where the read says shared, an agent\'s THREAD reply and the person\'s own message with a FILE (not «send it myself») wait (reason audience); nothing posted, no file uploaded', { thread: TH.decision, file: FI.decision });
  clock += 2000;
  const i0 = infoCalls(v, 'C0GENERAL');
  const TP = await eng.propose(AGENT, id, 'C0GENERAL', { text: 'in the thread, public', replyTo: ts(2), placement: 'thread' });
  const last = v.state.posted[v.state.posted.length - 1] || {};
  ok(TP.ok === true && TP.decision.mode === 'direct' && v.state.posted.length === n0 + 1 && typeof last.thread_ts === 'string' && infoCalls(v, 'C0GENERAL') - i0 === 1, 'where it reads public, the thread reply goes directly, into the thread, after one read', { decision: TP.decision, thread_ts: last.thread_ts });
}


// ── ⑭ r11934 F1 + F3 on the real engine ──
console.log('⑭ a refused person lookup leaves the person not known (the read stands); a group DM always waits');
const peopleRate429 = { on: false };   // ⑭: users.info answered 429 while on — the people read refused by the pace
const peopleWrap = (f) => (u, init) => (peopleRate429.on && String((u && u.url) || u).includes('/users.info') ? Promise.resolve(new Response(JSON.stringify({ ok: false, error: 'ratelimited' }), { status: 429, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '30' } })) : f(u, init));
/** The two DMs' persons swapped for persons never read (so the read asks users.info), the lookup refused, their kept copies gone:
 *  (a) the agent's direct send in D0GITHUB1; (b) the review DM D0ALICE01 opened (the window's polite read). */
async function peopleRefusedLeg(W0) {
  const { eng, v, id } = W0;
  await directWhileUnknown(W0, 'D0GITHUB1');
  const gh = FX['conversations.info'].D0GITHUB1.channel, al = FX['conversations.info'].D0ALICE01.channel, was = [gh.user, al.user];
  gh.user = 'U0NEWPER1'; al.user = 'U0NEWPER2';
  peopleRate429.on = true;
  try {
    await eng.store.index.update(() => { for (const c of ['D0GITHUB1', 'D0ALICE01']) { const en = eng.store.index.entry(id, c, { create: false }); if (en) en.convCaps = null; } });
    clock += 2000;
    const n0 = v.state.posted.length;
    const p = await eng.propose(AGENT, id, 'D0GITHUB1', { text: 'while the person lookup is refused' });
    const sent = v.state.posted.length - n0;
    await eng.refreshConvCaps(id, 'D0ALICE01', { polite: true });
    const box = ((eng.conversationView(id, 'D0ALICE01') || {}).offers || {}).sendAsUser || null;   // the reply box: the view's offers.sendAsUser
    return { p, sent, box };
  } finally { peopleRate429.on = false; gh.user = was[0]; al.user = was[1]; }
}
/** A group DM with a direct written before (it can no longer be set): the person's own proposal, the picker, the door. */
async function groupLeg(W0) {
  const { eng, v, id } = W0;
  await eng.refreshConvCaps(id, 'G0MPIM001');
  await eng.store.index.update(() => { const en = eng.store.index.entry(id, 'G0MPIM001', { create: false }); if (en) en.policy = { mode: 'direct', by: 'user', at: clock }; });
  const n0 = v.state.posted.length;
  const p = await eng.propose({ kind: 'user' }, id, 'G0MPIM001', { text: 'to the group' });
  const view = eng.conversationView(id, 'G0MPIM001');
  return { p, sent: v.state.posted.length - n0, m: P.policyRowModel({ grain: 'conversation', policy: view.policy }), door: await eng.setPolicy(id, 'G0MPIM001', 'direct') };
}
{
  const WP1 = await connected('people-refused', { fetchWrap: peopleWrap });
  const A = await peopleRefusedLeg(WP1);
  ok(A.p.ok === true && A.p.decision.mode === 'review' && A.p.decision.reasons.includes('audience') === true && A.p.decision.detail.audience === 'unknown' && A.sent === 0, `F1: a direct send in a DM while the person lookup is refused by the pace: the read stands, the person is not known — the proposal waits (reason audience, unknown), nothing sent (${A.sent})`, A.p.decision || A.p);
  ok(gateOf(A.box) && A.box.offered === true, 'F1: a review DM opened while the lookup is refused keeps its reply box (send as the person offered), as at the release', A.box);
  const SSRC = fs.readFileSync(path.join(REPO, 'src/channels/slack.js'), 'utf-8');
  const failsRead = require(MC.write('src/channels/slack.js', editAnchor(SSRC, "if (peer) { try { await namePeople([peer]); } catch { /* the person not known */ } }", 'if (peer) await namePeople([peer]);', 'src/channels/slack.js'), 'people-refusal-fails-read'));   // stale-pins: kept — the RED copy lets the lookup's refusal fail the read, as 39bf28202 did
  const regF = CH.createChannelRegistry(); regF.register(failsRead.adapter);
  const WP2 = await connected('people-refused-red', { fetchWrap: peopleWrap, registry: regF });
  const AR = await peopleRefusedLeg(WP2);
  ok(AR.p.ok === false && AR.sent === 0 && gateOf(AR.box) && AR.box.offered === false, `NEGATIVE CONTROL — a copy whose lookup refusal fails the read refuses the proposal (${AR.p.code} ${AR.p.why || ''}) and takes the review DM's reply box away (${AR.box && AR.box.why})`, { p: AR.p, box: AR.box });
  // r11937 W2: a kept person record PAST its bound whose refresh is refused is not used — not known; the direct send waits
  const staleLeg = async (W0) => {
    const { eng, v, id } = W0;
    await directWhileUnknown(W0, 'D0GITHUB1');
    clock += 7 * 3600e3;   // past the people road's six hours: the DM person's kept record (from the listing) is stale
    peopleRate429.on = true;
    try { const n0 = v.state.posted.length; const p = await eng.propose(AGENT, id, 'D0GITHUB1', { text: 'the kept record is stale, its refresh refused' }); return { p, sent: v.state.posted.length - n0 }; } finally { peopleRate429.on = false; }
  };
  const WS1 = await connected('stale-person', { fetchWrap: peopleWrap });
  const S1 = await staleLeg(WS1);
  ok(S1.p.ok === true && S1.p.decision.mode === 'review' && S1.p.decision.detail.audience === 'unknown' && S1.sent === 0, `W2: a DM whose person's kept record is past its bound and whose refresh is refused: not known — the direct send waits, nothing sent (${S1.sent})`, S1.p.decision);
  const staleUsed = require(MC.write('src/channels/slack.js', editAnchor(SSRC, 'const freshP = !!(p && now() - p.at < PEOPLE_TTL_MS);', 'const freshP = !!p;', 'src/channels/slack.js'), 'stale-person-used'));
  const regS = CH.createChannelRegistry(); regS.register(staleUsed.adapter);
  const WS2 = await connected('stale-person-red', { fetchWrap: peopleWrap, registry: regS });
  const S2 = await staleLeg(WS2);
  ok(S2.p.ok === true && S2.p.decision.mode === 'direct' && S2.sent === 1, `NEGATIVE CONTROL — a copy that uses the stale record whatever its age SENDS directly (${S2.sent}), on a workspace it did not read`, S2.p.decision);
  const G = await groupLeg(W);
  ok(G.p.ok === true && G.p.decision.mode === 'review' && G.p.decision.reasons.includes('audience') === true && G.p.decision.detail.audience === 'group' && G.sent === 0, `F3: a group DM whose direct was written before: the person's own proposal waits (reason audience, group), nothing sent (${G.sent})`, G.p.decision);
  ok(G.m.modes.join() === 'review' && G.m.value === 'review' && G.m.sourceText === GROUP_WORDS && G.door.ok === false && G.door.why === 'audience-group', 'F3: the picker offers review alone and says truly that the replies always wait; the policy door refuses direct (audience-group)', { modes: G.m.modes, src: G.m.sourceText, door: G.door });
  const mp = require(MC.write('src/channels/slack.js', editAnchor(SSRC, "c.is_mpim ? 'group' : (c.is_private || c.is_group) ? 'private'", "(c.is_private || c.is_mpim || c.is_group) ? 'private'", 'src/channels/slack.js'), 'mpim-private-engine'));   // stale-pins: kept — the RED copy reads a group DM as private, as before
  const regG = CH.createChannelRegistry(); regG.register(mp.adapter);
  const WG = await connected('group-red', { registry: regG });
  const GR0 = await groupLeg(WG);
  ok(GR0.p.ok === true && GR0.p.decision.mode === 'direct' && GR0.sent === 1, `NEGATIVE CONTROL — an adapter copy reading the group DM as private SENDS the message into it (${GR0.sent})`, GR0.p.decision);
}

report();
