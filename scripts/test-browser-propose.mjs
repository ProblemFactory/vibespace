#!/usr/bin/env node
// LANE BROWSER-PROPOSE step 3 — A REFUSAL THE AGENT MEETS BECOMES ONE PROPOSAL (the owner, 2026-09-30: the agent PROPOSES,
// the user decides; D31 stands — nothing switches by itself). lane engine-spi-egress L3 (主开发's D1 / D5): the anti-bot
// backend left the core, and with it every plan that switched a browser (install it, add a site to its list, switch in
// place, a new profile on it) — a tier-2 claim is now ONE proposal that offers nothing, its card and its For-you notice
// saying the one sentence that is true with or without a browser plugin (D5). L4 brings plan kinds over an engine.
// In-process, on a scratch world: the REAL keeper over a fake agent-browser (tests' fixture) on the SHIPPED provider table,
// the REAL routes on port 0, the REAL proposal runner (src/server/browser-propose.js), the REAL handback announcer over a
// fake ladder, a REAL For-you store, a REAL normalizer per conversation (the card's ops), the shipped CLI.
//
//   ① an ephemeral conversation's tier-2 claim (the route): ONE proposal — state unavailable, plan none — ONE card op at
//      the claim's position, ONE For-you NOTICE (no Approve) carrying the card's words line for line (the claim + D5's
//      sentence); a second claim on the host: the SAME card (no op, no item); the agent's answer says why, never a workaround
//   ② the owner-only doors: an agent's bearer on Approve / Reject / GET ⇒ 403 agent_forbidden, nothing moved; no
//      /api/agent twin exists; the user's Approve ⇒ 409 proposal_unavailable (no `shown` ⇒ 400), Reject ⇒ 409
//      proposal_state; the PURE step still refuses an agent and a changed card (the site-reset proposals ride it)
//   ③ (verify r1 V1) a site the browser's site list refused reaches THIS agent by name (never another conversation's);
//      its claim names the site in the card's claim line
//   ⑥ a proposal the user REJECTED before the update (a record from the previous version): the agent hears it ONCE, at
//      its next navigation to the host; a claim while it is untold answers the rejection; after it, a NEW proposal
//   ⑧ a conversation on another machine: the proposal says why (remote); the plan's three whys (PURE)
//   ⑧b (verify r1) another conversation's 50+ cheap claims never evict a standing proposal (the bound drops what nobody waits on)
//   ⑨ a REBUILD places the card by time from the keeper's record, with its latest state, under the SAME id
//   ⑩ the shipped CLI: `blocked` prints the proposal; `open` of a sign-in refusal page prints the may-need-anti-bot hint
//      (step 2 end to end); the rejection note once; ⑩c the baseline intro line; ⑩b what the card draws
//   ⑪ SIX patched-copy controls (scripts/mutant-copy.mjs): no digest check, no actor check, every claim new, the Approve
//      route without the agent-bearer refusal, the audit answer without the lease check (V1), the plain newest-50 bound —
//      each makes a row above red
// Scratch dirs only (/tmp/vs-bprop-<pid>), port 0, no real browser, no vendor call, no real sign-in page.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const B = require('../src/browser-profiles.js');
const SW = require('../src/browser-switch.js');
const K = require('../src/server/browser-keeper.js');
const PR = require('../src/server/browser-propose.js');
const HB = require('../src/server/browser-handback.js');
const N = require('../src/normalizers.js');
const RT = require('../src/routes/browser.js');
const { UserTodoManager } = require('../src/user-todos.js');
const express = require('express');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quiet = { log() {}, warn() {}, error() {} };

// ── the scratch world ──
// the fake's daemons are reaped from its launch log at exit — by a hook registered BEFORE scratch()'s own, which removes
// the directory (and that log) at exit: registered after it, the reap read nothing and the conversations' fake browsers
// outlived the suite (measured: two `sleep 600`s per run, on the base too)
let fake = null;
process.on('exit', () => { try { if (fake) fake.reap(); } catch { /* the reap is best-effort */ } });
const ROOT = scratch('bprop');
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin');
const AB = path.join(ROOT, 'ab-state');
fake = writeFakeAgentBrowser(BIN, AB);
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
const servers = new Set();
process.on('exit', () => { for (const s of servers) { try { s.close(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
const cdpSrv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Chrome/146.0.7000.1' })); });
servers.add(cdpSrv);
const CDP_PORT = await new Promise((r) => cdpSrv.listen(0, '127.0.0.1', () => r(cdpSrv.address().port)));

const keeper = K.create({ dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: () => undefined, liveKeys: () => new Set([...active.values()].map((s) => s._browserKey)), install: false, log: quiet, hostKnown: () => false });

// ── the conversations: a REAL normalizer each (the card's ops), a stable conversation id ──
const active = new Map();
const opsOf = new Map();
function mkSession(id, bk, name, extra = {}) {
  const mm = N.createMessageManager('claude', id);
  const ops = [];
  mm.onOp((op) => ops.push(op));
  opsOf.set(id, ops);
  const s = { agentToken: 'vsst_' + id.replace(/[^a-z0-9]/g, '').padEnd(24, 'x').slice(0, 24), _browserKey: bk, name, webuiName: name, mode: 'chat', claudeSessionId: 'c0ffee00-0000-4000-8000-' + bk.slice(3).padStart(12, '0'), _normalizer: mm, _historyLoaded: true, backend: 'claude', ...extra };
  active.set(id, s);
  return s;
}
const sA = mkSession('sess-a', 'bk-0000a0a0', 'Portal work');
const sB = mkSession('sess-b', 'bk-0000b0b0', 'Mail triage');
const sR = mkSession('sess-r', 'bk-0000c0c0', 'Remote one', { hostId: 'dev-1' });
const cardOps = (sid, id) => opsOf.get(sid).filter((o) => (o.op === 'create' && o.message && o.message.id === `${sid}:bp:${id}`) || (o.op === 'edit' && o.id === `${sid}:bp:${id}`));

// the For-you store, the fake ladder, the REAL handback announcer, the REAL runner
const todos = new UserTodoManager({ dataDir: DATA, expirySweepMs: 0 });
const sessionKeyFor = (s) => 'claude:' + s.claudeSessionId;
const deliver = {
  async deliverToConversation(cid, text, opts) { return opts && opts.noWake ? { ok: false, refused: 'no-wake', reason: 'no free lane' } : { ok: true, lane: 'message' }; },
  stashFor() { return { stored: true, why: null }; },
};
const hb = HB.create({ keeper, deliver, activeSessions: active, userTodos: todos, sessionKeyFor: (s) => sessionKeyFor(s), log: quiet });
const broadcasts = [], tells = [], notices = [];
let clears = async () => ({ ok: true, cookies: 3, origins: [] });   // (⑧c: one site's stored login, cleared)
const runner = PR.create({
  keeper, activeSessions: active, userTodos: todos, sessionKeyFor: (s) => sessionKeyFor(s),
  feedCard: (session, block, how) => N.feedProposalCard(session, block, how), tell: (o) => { tells.push(o); return hb.tellProposal(o); }, broadcast: (m) => broadcasts.push(m), log: quiet,
  clearSite: (...a) => clears(...a), notice: (...a) => { notices.push(a); },
});
N.setProposalCardSource(({ session = null } = {}) => (session && session._browserKey ? runner.cardsFor(session._browserKey) : []));
const app = express(); app.use(express.json());
RT.setup({ keeper, activeSessions: active, browserEnv: () => null, forwards: () => [], notice: () => {}, persistPin: () => {}, tasksForSession: () => [],
  proposals: { filed: (r) => runner.filed(r), approve: (id, o) => runner.approve(id, o), reject: (id, o) => runner.reject(id, o), rejectionFor: (q) => runner.rejectionFor(q) } });
app.use(RT.router);
const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
servers.add(srv);
const API = `http://127.0.0.1:${srv.address().port}`;
const j = async (method, p, body, headers = {}) => { const res = await fetch(API + p, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
const as = (s) => ({ Authorization: 'Bearer ' + s.agentToken });
const WHY_NONE = /no switch can be offered \(this version of VibeSpace offers no one-click switch of browser\)/;
/** a record of the PREVIOUS version: the user rejected this proposal before the update, the agent not told yet */
const rejectedBefore = (id) => keeper.reshapeStore((reg) => { const e = reg.blocked.find((b) => b.id === id); e.proposal = { ...e.proposal, state: 'rejected', told: false, decided: { action: 'reject', by: 'user', at: 1 } }; e.proposal.digest = SW.proposalDigest(e.proposal); });

// ═══ ① the claim ══════════════════════════════════════════════════════════════
console.log('— ① a tier-2 claim is ONE proposal that offers nothing: one card at the claim\'s position, one For-you notice');
const SIGNIN = 'https://accounts.google.com/v3/signin/identifier?TL=AInv3nt3d0b';
let r = await j('POST', '/api/agent/browser/blocked', { url: SIGNIN, why: 'sign-in-refused', evidence: 'the page says: This browser or app may not be secure', tier: 2 }, as(sB));
const idB = r.json && r.json.claim && r.json.claim.id;
const eB = idB ? keeper.proposalEntry(idB) : null;
ok(r.status === 200 && gateOf(eB) && eB.proposal.state === 'unavailable' && eB.proposal.plan.kind === 'none' && eB.proposal.plan.why === 'unavailable' && eB.proposal.backend === null && eB.proposal.site === 'accounts.google.com' && eB.proposal.digest === SW.proposalDigest(eB.proposal),
  'the claim files ONE proposal: unavailable from birth (no plan kind switches a browser in this version), the site = the claim\'s host, a digest over the frozen fields', eB && eB.proposal);
ok(gateOf(r.json.proposal) && r.json.proposal.id === idB && r.json.proposal.state === 'unavailable' && gateOf(WHY_NONE.test(r.json.next)) && gateOf(/Do not work around it/.test(r.json.next)) && gateOf(/tell them in ONE sentence which page refused you/.test(r.json.next)) && !('digest' in r.json.proposal), 'the agent\'s answer: nothing can be offered and why — tell the user in one sentence, do not work around it (no digest handed to the agent)', r.json);
const opsB0 = cardOps('sess-b', idB);
const card0 = opsB0[0] && opsB0[0].message;
ok(opsB0.length === 1 && opsB0[0].op === 'create' && card0.role === 'system' && card0.noticeKind === 'browser-proposal' && card0.content[0].type === 'browser_proposal' && card0.content[0].digest === eB.proposal.digest && card0.content[0].state === 'unavailable', 'ONE card op: a VibeSpace notice keyed by the claim id, carrying the frozen block (structure, never markup)', opsB0);
const itemB = todos.get(eB.proposal.itemId || '');
const L = SW.proposalLines(SW.proposalCardBlock(eB));
const Lnone = L.none || {}; // (a build whose lines have no `none` row reads as a named ✗ below, never a TypeError)
ok(gateOf(itemB) && itemB.origin === 'browser' && itemB.kind === 'notice' && !itemB.action && itemB.i18n.detail.length === 2 && itemB.i18n.detail[0].key === L.claim.key && itemB.i18n.detail[1].key === Lnone.key && Lnone.key === (SW.NO_SWITCH_WORDS || {}).unavailable && itemB.detail.split('\n').length === 2,
  'ONE For-you NOTICE (origin browser, no Approve): its words are the card\'s claim + the one sentence, line for line', itemB);
ok(gateOf(/refused to sign in this browser/.test(L.claim.key)) && gateOf(/^No switch can be offered: this version of VibeSpace cannot switch the agent’s browser yet\. A browser plugin can be installed, then chosen for this profile with Change build…\.$/.test(Lnone.key)) && L.plan.length === 0, 'the card\'s words (D5): the claim, then the sentence true with or without a plugin — no plan line', { claim: L.claim.key, none: Lnone.key });
r = await j('POST', '/api/agent/browser/blocked', { url: SIGNIN, why: 'sign-in-refused', tier: 2 }, as(sB));
ok(r.status === 200 && r.json.claim.id === idB && r.json.duplicate === true && cardOps('sess-b', idB).length === 1 && todos.snapshot().open.filter((i) => i.origin === 'browser' && /refused its browser/.test(i.text)).length === 1 && verdictOf(WHY_NONE.test(r.json.next)), 'a second claim on the host while the proposal stands ⇒ the SAME card: no op, no second item, the same answer', r.json);

// ═══ ② the owner-only doors ════════════════════════════════════════════════════
console.log('— ② owner-only: an agent never decides; the user\'s Approve of a proposal that offers nothing is refused by name');
const launches0 = fake.launches().length;
for (const [m, p] of [['POST', `/api/browser/proposals/${idB}/approve`], ['POST', `/api/browser/proposals/${idB}/reject`], ['GET', `/api/browser/proposals/${idB}`]]) {
  const x = await j(m, p, m === 'POST' ? { shown: eB.proposal.digest } : undefined, as(sB));
  ok(x.status === 403 && x.json.code === 'agent_forbidden', `${m} ${p.replace(idB, ':id')} with the agent's bearer ⇒ 403 agent_forbidden`, x);
}
const rsrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
const propRoutes = [...rsrc.matchAll(/router\.(get|post)\('(\/api\/browser\/proposals\/[^']*)', [^\n]*\n([^\n]*)\n/g)];
ok(propRoutes.length === 3 && gateOf(propRoutes.every((m) => /refuseHost/.test(m[3]))) && gateOf(propRoutes.every((m) => rsrc.slice(m.index, m.index + 400).includes('refuseAgentBearer(req, res, PROPOSAL_IS_USERS)'))) && !/\/api\/agent\/browser\/proposal/.test(rsrc), 'CENSUS: every proposal route refuses an agent\'s bearer by name, and no /api/agent twin exists', propRoutes.map((m) => m[2]));
r = await j('POST', `/api/browser/proposals/${idB}/approve`, { shown: eB.proposal.digest });
ok(r.status === 409 && r.json.code === 'proposal_unavailable' && keeper.proposalEntry(idB).proposal.state === 'unavailable' && runner.running().length === 0, 'the user\'s Approve naming the card ⇒ 409 proposal_unavailable: nothing ran', r.json);
r = await j('POST', `/api/browser/proposals/${idB}/approve`, {});
ok(r.status === 400 && r.json.code === 'shown_required', 'an Approve naming no card ⇒ 400 shown_required');
r = await j('POST', `/api/browser/proposals/${idB}/reject`, {});
ok(r.status === 409 && r.json.code === 'proposal_state' && keeper.proposalEntry(idB).proposal.state === 'unavailable', 'a Reject of it ⇒ 409 proposal_state (there is nothing to decide)', r.json);
r = await j('GET', `/api/browser/proposals/${idB}`);
ok(r.status === 200 && gateOf(r.json.proposal) && r.json.proposal.id === idB && r.json.proposal.state === 'unavailable', 'the user reads the card (GET)', r.json);
ok(fake.launches().length === launches0 && keeper.list().profiles.length === 0, '…and nothing moved: no browser launched, no profile made');
// the PURE step still guards the proposals that DO run (a site reset rides the same record, card and routes)
const openP = { ...eB.proposal, state: 'open' };
ok(SW.proposalStep(openP, { event: 'approve', by: 'user', shown: 'pd-00000000' }).code === 'proposal_changed' && SW.proposalStep(openP, { event: 'approve', by: 'agent', shown: openP.digest }).code === 'agent_forbidden' && SW.proposalStep(openP, { event: 'approve', by: 'user', shown: openP.digest }).ok === true, 'the PURE step on an OPEN proposal: another card ⇒ proposal_changed, an agent ⇒ agent_forbidden, the user on this card ⇒ a transition');

// ═══ ③ verify r1 V1: what the browser's site list refused reaches THE agent by name ═══
console.log('— ③ a site the page was refused reaches the agent by name (its own browser only); its claim names that site');
{
  // the keeper's answer is stubbed for one profile (an engine's proxy refusing a host is test-browser-builds'): the ROUTE's rule
  // is under test — the refusals of a profile this conversation holds a lease on, since its verb began
  const pE = keeper.createProfile({ label: 'Wrapped' }, { owner: { kind: 'instance', id: null } });
  const u = await j('POST', '/api/agent/browser/use', { profile: pE.id }, as(sB));
  ok(u.status === 200, 'the conversation attaches the profile', u.json);
  const realRefusals = keeper.egressRefusals;
  keeper.egressRefusals = (pid, since) => (pid === pE.id && since > 0 ? ['cdn.unknown-vendor.example'] : []);
  try {
    let au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, profile: pE.id, since: Date.now() - 1 }, as(sB));
    ok(au.status === 200 && gateOf(au.json.egressRefused) && JSON.stringify(au.json.egressRefused.hosts) === '["cdn.unknown-vendor.example"]' && gateOf(/^this browser's site list refused cdn\.unknown-vendor\.example while this page loaded/.test(au.json.egressRefused.text)) && verdictOf(/Do not work around it/.test(au.json.egressRefused.text)), 'the agent\'s next verb answer names the refused site, and says not to work around it', au.json);
    au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, profile: pE.id, since: Date.now() - 1 }, as(sA));
    ok(au.status === 200 && !au.json.egressRefused, 'another conversation (no lease on that browser) is never told its refusals', au.json);
  } finally { keeper.egressRefusals = realRefusals; }
  r = await j('POST', '/api/agent/browser/blocked', { url: 'https://cdn.unknown-vendor.example/', why: 'egress-refused', tier: 2, profile: pE.id }, as(sB));
  const eS = keeper.proposalEntry(r.json.claim.id);
  const LS = SW.proposalLines(SW.proposalCardBlock(eS));
  ok(gateOf(eS) && eS.proposal.state === 'unavailable' && LS.claim.key === 'The agent says its page needs {host}, which its browser\'s site list refused.' && LS.claim.params.host === 'cdn.unknown-vendor.example' && verdictOf(WHY_NONE.test(r.json.next)), 'its claim is ONE card naming the site in its claim line (it offers nothing: the site list is the engine\'s own, ⚙ → Plugins)', { p: eS && eS.proposal, next: r.json.next });
  globalThis.__pE = pE;
}

// ═══ ⑥ a rejection from the previous version ═══════════════════════════════════
console.log('— ⑥ a proposal rejected before the update: the agent hears it ONCE, at its next navigation to the host');
const sN = mkSession('sess-n', 'bk-0000d0d0', 'Shopper');
r = await j('POST', '/api/agent/browser/blocked', { url: 'https://shop.example/checkout', why: 'captcha', tier: 2 }, as(sN));
const idN = r.json.claim.id;
rejectedBefore(idN);
let au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, url: 'https://shop.example/cart', nav: { url: 'https://shop.example/cart', title: 'Cart' } }, as(sN));
ok(au.status === 200 && gateOf(au.json.proposalRejected) && au.json.proposalRejected.site === 'shop.example' && gateOf(/^the user rejected your proposal for shop\.example — do not work around the refusal/.test(au.json.proposalRejected.text)) && keeper.proposalEntry(idN).proposal.told === true, 'the agent\'s next navigation to shop.example carries the rejection (told now)', au.json);
au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, url: 'https://shop.example/cart', nav: { url: 'https://shop.example/cart', title: 'Cart' } }, as(sN));
ok(au.status === 200 && !au.json.proposalRejected, '…ONCE: the next navigation carries nothing');
r = await j('POST', '/api/agent/browser/blocked', { url: 'https://shop.example/checkout', why: 'captcha', tier: 2 }, as(sN));
ok(r.json.claim.id !== idN && keeper.proposalEntry(r.json.claim.id).proposal.state === 'unavailable' && cardOps('sess-n', r.json.claim.id).length === 1, 'a claim after the told rejection opens a NEW proposal (a new card)', r.json);
const idN2 = r.json.claim.id;
rejectedBefore(idN2);
r = await j('POST', '/api/agent/browser/blocked', { url: 'https://shop.example/checkout', why: 'captcha', tier: 2 }, as(sN));
ok(r.json.rejected === true && r.json.claim.id === idN2 && gateOf(/the user REJECTED your proposal for shop\.example/.test(r.json.next)) && keeper.proposalEntry(idN2).proposal.told === true, 'a claim while a rejection is untold ⇒ the agent is told the rejection instead (no new card)', r.json);

// ═══ ⑧ nothing to offer, and why ════════════════════════════════════════════════
console.log('— ⑧ a conversation on another machine: the proposal says why; the plan\'s three whys');
r = await j('POST', '/api/agent/browser/blocked', { url: 'https://x.example/a', why: 'captcha', tier: 2 }, as(sR));
const eR = r.status === 200 ? keeper.proposalEntry(r.json.claim.id) : null;
const itR = eR ? todos.get(eR.proposal.itemId || '') : null;
ok(gateOf(eR) && eR.proposal.state === 'unavailable' && eR.proposal.plan.why === 'remote' && gateOf(itR) && itR.kind === 'notice' && !itR.action && gateOf(/no switch can be offered \(this conversation runs on another machine\)/.test(r.json.next)) && verdictOf(/runs on another machine, and its browser is that machine's/.test((SW.proposalLines(SW.proposalCardBlock(eR)).none || {}).key)), 'plan none (remote): state unavailable, a NOTICE item without buttons, the agent and the card told why', { p: eR && eR.proposal, next: r.json && r.json.next });
r = await j('POST', `/api/browser/proposals/${eR.id}/approve`, { shown: eR.proposal.digest });
ok(r.status === 409 && r.json.code === 'proposal_unavailable', 'an Approve of it is refused by name (409 proposal_unavailable)');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok(gateOf(same(SW.proposalPlan({ remote: true }), { kind: 'none', why: 'remote' })) && gateOf(same(SW.proposalPlan({ target: { kind: 'profile', host: 'dev-1', label: 'Box' } }), { kind: 'none', why: 'other-machine', profileLabel: 'Box' })) && gateOf(same(SW.proposalPlan({ target: { kind: 'profile', host: null, label: 'Here' } }), { kind: 'none', why: 'unavailable' })) && gateOf(same(SW.proposalPlan({}), { kind: 'none', why: 'unavailable' })) && verdictOf(same(SW.PROPOSAL_PLANS, ['none'])), 'proposalPlan: remote / a paired machine\'s profile (named) / everything else unavailable — the one plan kind left is none');

// ═══ ⑧b verify r1: the claim store's bound never evicts another conversation's standing proposal ═══════════
console.log('— ⑧b a conversation\'s 50 cheap claims never evict ANOTHER conversation\'s standing proposal (the store drops what nobody waits on first)');
{
  const sY = mkSession('sess-y', 'bk-0000f1f1', 'Payroll');
  r = await j('POST', '/api/agent/browser/blocked', { url: 'https://payroll.example/in', why: 'captcha', tier: 2 }, as(sY));
  const idY = r.json.claim.id;
  rejectedBefore(idY); // a rejection not told yet: somebody (the agent) still waits on it — rank 3
  const sX = mkSession('sess-x', 'bk-0000f2f2', 'Crawler');
  for (let i = 0; i < 60; i++) await j('POST', '/api/agent/browser/blocked', { url: `https://h${i}.example/`, why: 'http-403', tier: 1 }, as(sX));
  const eY = keeper.proposalEntry(idY);
  ok(gateOf(eY) && eY.proposal.state === 'rejected' && eY.proposal.told === false && verdictOf(runner.cardsFor(sY._browserKey).some((c) => c.id === idY)), 'after 60 tier-1 claims by another conversation the untold rejection is still there: its card, the agent still to be told', eY && eY.proposal.state);
  const x = await j('GET', `/api/browser/proposals/${idY}`);
  ok(x.status === 200, '…and it can still be read (no 404)', x);
}

// ═══ ⑧c row B-8656: the conversation that asked is left ════════════════════════════════
console.log('— ⑧c the conversation that asked is left in its window (a clear), and the browser goes on with the next one: a card nobody had answered is over, nobody is told of it, and the next one never meets it');
{
  const K1 = 'bk-0000a8a8', K2 = 'bk-0000b8b8', s1 = mkSession('sess-one', K1, 'Bank'), s2 = mkSession('sess-two', K2, 'Mail'), pS = keeper.createProfile({ label: 'Shared bank' }, { owner: { kind: 'instance', id: null } });
  const sid = (k) => (k === K1 ? 'sess-one' : 'sess-two'), asks = (host, k = K1) => keeper.proposeSiteReset({ profileId: pS.id, host, browserKey: k, sessionId: sid(k) }), P = (id) => keeper.proposalEntry(id).proposal, item = (id) => todos.get(P(id).itemId), last = (k, id) => { const o = cardOps(sid(k), id).at(-1); return o && (o.message || { content: o.fields.content }).content[0]; };
  const until = async (is) => { const end = Date.now() + 60000; while (!is() && Date.now() < end) await new Promise((z) => { setTimeout(z, 3); }); return !!is(); };
  const open = asks('bank.example').entry.id, theirs = asks('bank.example', K2).entry.id;
  const running = asks('shop.example').entry.id; let ends = null; clears = () => new Promise((z) => { ends = z; }); runner.approve(running, { shown: P(running).digest }); await until(() => !!ends);
  const no = asks('news.example').entry.id; runner.reject(no); const claimed = (await j('POST', '/api/agent/browser/blocked', { url: 'https://wall.example/', why: 'captcha', tier: 2 }, as(s1))).json.claim.id;
  ok(P(open).state === 'open' && item(open).status === 'open' && P(running).state === 'approved' && P(no).state === 'rejected' && P(claimed).state === 'unavailable' && last(K1, open).state === 'open', 'PREMISE: one that waits for an answer, one that runs, one that was turned down (the agent not told yet), one that offers nothing');
  const early = keeper.conversationLeft(K1, { before: 5 }), n = keeper.conversationLeft(K1), atOnce = P(open).state; await until(() => item(open).status === 'done' && last(K1, open).state === 'over');   // (over at once; the card and the item are told behind the landing of that one write)
  ok(early === 0 && n === 4 && atOnce === 'over' && item(open).status === 'done' && item(open).resolvedBy === 'went-on' && last(K1, open).state === 'over', 'the one that waited is over, its card in the chat says so, and the For-you item with it', { n, p: P(open), item: item(open).resolvedBy, card: last(K1, open) });
  ok(runner.approve(open, { shown: P(open).digest }).code === 'proposal_state' && P(theirs).state === 'open' && item(theirs).status === 'open', 'a press of Approve on it is refused, and another conversation\'s card waits on', P(theirs).state);
  const t0 = tells.length; ends({ ok: true, cookies: 2, origins: [] }); await until(() => P(running).state === 'done');
  ok(P(running).outcome.told === 'left' && tells.length === t0, 'what the person had approved goes on to its end, and no agent is told: the next one never asked', { outcome: P(running).outcome, tells: tells.slice(t0) });
  ok(runner.rejectionFor({ browserKey: K1, host: 'news.example' }) === null, 'the next one is not told that something it never asked for was turned down');
  const again = asks('bank.example'), anew = await j('POST', '/api/agent/browser/blocked', { url: 'https://wall.example/', why: 'captcha', tier: 2 }, as(s1));
  ok(!again.duplicate && again.entry.id !== open && !anew.json.duplicate && anew.json.claim.id !== claimed, 'and what it asks itself is a card of its own', { again: again.entry.id, anew: anew.json.claim && anew.json.claim.id });
  // approved before the clear, and it fails behind it: nobody approves it again (`S`, `PRM`: a copy that does not ask the mark)
  const others = [], said = (list, id) => list.filter((x) => x[0] === `browser-proposal-failed:${id}`);
  const fails = async (host, S = SW, PRM = null, stays = false) => {
    const by = PRM ? PRM.create({ keeper, activeSessions: active, userTodos: todos, sessionKeyFor: (s) => sessionKeyFor(s), log: quiet, notice: (...a) => { others.push(a); } }) : null;
    try {
      const id = asks(host).entry.id; await until(() => !!item(id)); let over = null; clears = () => new Promise((z) => { over = z; }); runner.approve(id, { shown: P(id).digest }); await until(() => !!over);
      if (!stays) keeper.conversationLeft(K1); const runs = P(id).state; over({ ok: false, error: 'the browser did not answer' }); const told = () => broadcasts.some((m) => m.type === 'browser-proposal-updated' && m.id === id && m.state === 'failed'); await until(() => P(id).state === 'failed' && told()); const block = SW.proposalCardBlock(keeper.proposalEntry(id));
      const press = ['approve', 'reject'].map((event) => S.proposalStep(P(id), { event, by: 'user', shown: P(id).digest }).ok); return Object.assign([runs, item(id).status, S.mayDecide(block), ...press, broadcasts.some((m) => m.type === 'browser-proposal-updated' && m.id === id && m.state === 'failed' && !!m.left === !stays)], { id });
    } finally { by?.shutdown(); }
  };
  const swSrc = fs.readFileSync(path.join(REPO, 'src/browser-switch.js'), 'utf8'), prSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-propose.js'), 'utf8'), LM = mutantCopies('bprop-left-fails', REPO);
  const failed = await fails('lost.example'), asBefore = LM.load('src/browser-switch.js', editAnchor(editAnchor(swSrc, '  if (human && p.left) return refuse(', '  if (false) return refuse(', 'src/browser-switch.js'), "b.state === 'failed') && !b.left;", "b.state === 'failed');", 'src/browser-switch.js'), 'left-decides');
  const reopens = LM.load('src/server/browser-propose.js', editAnchor(prSrc, "p.state === 'failed' && !p.left && it.status", "p.state === 'failed' && it.status", 'src/server/browser-propose.js'), 'left-reopens');
  ok(same(failed, ['approved', 'done', false, false, false, true]), 'one that was approved before the clear and fails behind it: the page that pressed hears so, its item in For you stays answered, no button stands on its card, and neither press does anything', failed);
  const red2 = await fails('lost2.example', asBefore), red3 = await fails('lost3.example', SW, reopens); ok(same(red2, ['approved', 'done', true, true, true, true]) && red3[1] === 'open', 'RED (the mark not asked by the step and the card; by the item): it can be approved again for a conversation that is gone from the window, and For you asks for that', { red2, red3 });
  // …and the person hears of it, wherever it was pressed (a For-you row, a phone): its item stays answered, so nothing else would say it
  const heard = said(notices, failed.id), silent = await fails('lost4.example', SW, LM.load('src/server/browser-propose.js', editAnchor(prSrc, '    lost(entry);\n', '', 'src/server/browser-propose.js'), 'left-silent')), here = await fails('here.example', SW, null, true);
  ok(heard.length === 1 && heard[0][1] === "Clearing the site's login failed: the browser did not answer" && same(heard[0][2], { level: 'warn', i18n: { key: "Clearing the site's login failed: {error}", params: { error: 'the browser did not answer' } } }) && said(others, red3.id).length === 1 && said(others, silent.id).length === 0, 'every open page is told once that it failed, and why (RED, not told: nobody hears that the login still stands)', { heard, silent: said(others, silent.id) });
  ok(same(here, ['approved', 'open', true, true, true, true]) && said(notices, here.id).length === 0, 'one whose conversation still stands is told as before: its item in For you asks again, and no notice', { here, said: said(notices, here.id) });
  ok(fs.readFileSync(path.join(REPO, 'src/lib/browser-proposal-card.js'), 'utf8').includes("    if (m.state === 'failed' && m.left) pressed.delete(m.id);") && fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8').includes("notice: (key, text, o) => (typeof serverNotice === 'function' ? serverNotice(key, text, o) : 0),   // row B-8656"), 'WIRING: the hub tells it, and the page that pressed does not say it a second time');
  // the window's list is the next one's by now: a later word on a card of the one before draws none there
  const late = asks('late.example').entry.id; opsOf.get('sess-one').length = 0; s1._normalizer.messageIndex.delete(`sess-one:bp:${late}`); keeper.conversationLeft(K1); const drawn = cardOps('sess-one', late).length;
  const placed = N.feedProposalCard(s1, SW.proposalCardBlock(keeper.proposalEntry(late))), red = cardOps('sess-one', late).length; ok(P(late).state === 'over' && drawn === 0 && placed === true && red === 1, 'a card that is not in the list is not laid into it by that (RED, as any other card is fed: it stands in the next one\'s chat)', { drawn, placed, red });
  const bare = mutantCopies('bprop-left', REPO).load('src/browser-switch.js', editAnchor(editAnchor(fs.readFileSync(path.join(REPO, 'src/browser-switch.js'), 'utf8'), "  if (!p || p.left) return 'new';\n", "  if (!p) return 'new';\n", 'src/browser-switch.js'), "  if (!p || p.left) return 'new';   //", "  if (!p) return 'new';   //", 'src/browser-switch.js'), 'left-not-asked'), e = keeper.proposalEntry(claimed);
  ok(SW.claimVerdict({ existing: e, tier: 2 }) === 'new' && bare.claimVerdict({ existing: e, tier: 2 }) === 'same' && SW.siteResetClaimVerdict({ existing: { proposal: { state: 'approved', left: 5 } } }) === 'new' && bare.siteResetClaimVerdict({ existing: { proposal: { state: 'approved', left: 5 } } }) === 'same', 'RED (its mark not asked): the next one\'s ask is answered with a card of the one before, which stands in no chat it can show');
}

// ═══ ⑨ a rebuild places the card ═══════════════════════════════════════════════
console.log('— ⑨ a REBUILD places the card by time, with its latest state, under the same id');
await N.rebuildHistory(sB, 'sess-b', [], {});
const rebuilt = sB._normalizer.messages.find((m) => m.id === `sess-b:bp:${idB}`);
ok(gateOf(rebuilt) && rebuilt.noticeKind === 'browser-proposal' && rebuilt.content[0].state === 'unavailable' && rebuilt.ts === keeper.proposalEntry(idB).at, 'the rebuilt conversation draws the proposal card from the keeper\'s record (state unavailable), at the claim\'s instant', rebuilt && rebuilt.content[0]);
ok(N.browserCardsFor({ session: sB }).filter((c) => c.type === 'browser_proposal' && c.id === idB).length === 1, 'the card source names it once');

// ═══ ⑩ the shipped CLI ══════════════════════════════════════════════════════════
console.log('— ⑩ the shipped CLI: blocked prints the proposal, a sign-in refusal page prints the hint, the rejection once');
{
  const pw = path.join(ROOT, 'passwd.cjs'); fs.writeFileSync(pw, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(HOME)} });\n`);
  const cliEnv = { TMPDIR: cliTmpOf(ROOT), PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(CDP_PORT), VIBESPACE_API: API };
  const cli = (s, args) => new Promise((resolve) => execFile(process.execPath, ['--require', pw, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: { ...cliEnv, VIBESPACE_SESSION_TOKEN: s.agentToken }, encoding: 'utf8', timeout: 30000, cwd: ROOT }, (err, so, se) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: String(so || ''), err: String(se || '') })));
  const sC = mkSession('sess-c', 'bk-0000e0e0', 'Calendar');
  const bl = await cli(sC, ['blocked', '--url', 'https://calendar.example/in', '--why', 'captcha', '--tier', '2']);
  ok(bl.status === 0 && gateOf(/recorded your claim/.test(bl.out)) && gateOf(/no switch can be offered/.test(bl.out)) && verdictOf(/^proposal bl-[0-9a-f]{8}: nothing can be offered here$/m.test(bl.out)), 'vibespace-browser blocked --tier 2 prints the next step and the proposal (nothing to offer)', bl.out + bl.err);
  // the sign-in HINT end to end: the conversation attached to a profile, `open` of a page whose final url + title are Google's refusal
  keeper.createProfile({ label: 'Cal' }, { owner: { kind: 'instance', id: null } });
  const u = await cli(sC, ['use', 'Cal']);
  ok(u.status === 0, 'the conversation attaches a profile', u.out + u.err);
  const REFUSED = 'https://accounts.google.com/v3/signin/rejected?TL=AInv3nt3d0c';
  fs.writeFileSync(path.join(AB, 'titles.json'), JSON.stringify({ [REFUSED]: 'Couldn\'t sign you in', 'https://calendar.example/in': 'Calendar' }));
  const op = await cli(sC, ['open', REFUSED]);
  ok(op.status === 0 && gateOf(/^hint: may-need-anti-bot — Google's sign-in page says this browser may not be secure — a hint from the page, not a detection/m.test(op.err)) && gateOf(/--why sign-in-refused --tier 2/.test(op.err)) && !/may-need-cloak/.test(op.err), 'step 2 END TO END: `open` of the refusal page ⇒ the may-need-anti-bot hint on stderr, printed like the 403/429 one (D3: the server\'s word, the CLI echoes it)', op.out + op.err);
  const op2 = await cli(sC, ['open', 'https://calendar.example/in']);
  ok(op2.status === 0 && !/hint:/.test(op2.err), 'an ordinary page carries no hint', op2.err);
  rejectedBefore(bl.out.match(/proposal (bl-[0-9a-f]{8})/)[1]);
  const op3 = await cli(sC, ['open', 'https://calendar.example/in']);
  const op4 = await cli(sC, ['open', 'https://calendar.example/in']);
  ok(gateOf(/note: the user rejected your proposal for calendar\.example .*\[proposal_rejected\]/.test(op3.err)) && !/proposal_rejected/.test(op4.err), 'a rejection untold: the next `open` of the host prints the rejection note ONCE, the one after nothing', op3.err + ' ||| ' + op4.err);
}

// ═══ ⑩c verify r1 V7: the agent's baseline intro teaches the claim (one clause) ═══════════════
console.log('— ⑩c the baseline browser intro line names the ONE command a refused site takes (never a workaround)');
{
  const AR = require('../src/agent-routes.js');
  const iso = [...B.ISOLATED_VARIANTS].map((v) => { try { return AR.browserIntroLine(v); } catch { return ''; } }).find((l) => /THIS conversation's own browser/.test(l)) || '';
  ok(verdictOf(/a site that refuses the browser ⇒ `vibespace-browser blocked --url <u> --tier 2` \(the user approves the switch — never a workaround\)/.test(iso)), 'the intro line (the isolated variant) carries the one clause: a refused site ⇒ `blocked --url <u> --tier 2`, never a workaround', iso.slice(0, 600));
}

// ═══ ⑩b what the card draws ════════════════════════════════════════════════════
console.log('— ⑩b the card draws no character that is not drawn: the URL parsed (ASCII), the agent\'s words cleaned — what shows is what runs');
{
  const dH = path.join(ROOT, 'data-hidden'); fs.mkdirSync(dH, { recursive: true });
  const kH = K.create({ dataDir: dH, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB }), serverSetting: () => undefined, liveKeys: () => new Set(['bk-000d1dd0']), install: false, log: quiet, hostKnown: () => false });
  const RLO = String.fromCodePoint(0x202e), ZWSP = String.fromCodePoint(0x200b);
  const out = kH.blocked({ url: `https://hidden.example/a${RLO}gnp.exe?q=${ZWSP}1`, why: `sign${ZWSP}-in-refused`, evidence: `it said ${RLO}olleh`, sessionName: `Ops${RLO} desk`, tier: 2, browserKey: 'bk-000d1dd0', sessionId: 's' });
  const e = kH.proposalEntry(out.claim.id), b = SW.proposalCardBlock(e);
  const L2 = SW.proposalLines(b);
  const drawn = JSON.stringify([b.url, b.why, b.evidence, SW.lineText(L2.claim), L2.none ? SW.lineText(L2.none) : '']);
  ok(e.proposal.url === 'https://hidden.example/a%E2%80%AEgnp.exe?q=%E2%80%8B1' && b.url === e.proposal.url && b.why === 'sign-in-refused' && b.evidence === 'it said olleh' && !/[​‮]/.test(drawn) && e.proposal.digest === SW.proposalDigest(e.proposal),
    'a bidi override / zero-width character the agent sent: the card\'s URL is the parsed one (percent-encoded, the page that reopens), its code and evidence carry none', { url: e.proposal.url, why: b.why, evidence: b.evidence });
  const odd = SW.proposalFor({ claim: { id: 'bl-0000abcd', host: 'odd.example', url: 'https://odd.example:99999/x' }, plan: { kind: 'none', why: 'unavailable' } });
  ok(SW.proposalUrlOf('accounts.google.com/x') === 'https://accounts.google.com/x' && SW.proposalUrlOf('http://[') === '' && odd.url === 'https://odd.example/' && odd.state === 'unavailable', 'proposalUrlOf: a bare host gets https://; a URL that does not parse reopens the site\'s root (never an empty page)', odd);
}

// ═══ ⑩d round 2 (主开发's law E): every word the card says has a zh AND a ja entry ═══════════════════════
console.log('— ⑩d every key the proposal card says (proposalStateText\'s state lines included) is an entry in BOTH dictionaries');
{
  const { dictHasEntry } = await import('./i18n-check.mjs');
  const card = fs.readFileSync(path.join(REPO, 'src/lib/browser-proposal-card.js'), 'utf8');
  const keys = [...new Set([...card.matchAll(/i18nKey\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'")))];
  const dicts = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8'));
  const has = (d, k) => dictHasEntry(d, k) || d.includes(`  ${JSON.stringify(k)}:`); // a key with a double quote sits escaped (dictHasEntry matches raw)
  const missing = keys.filter((k) => !dicts.every((d) => has(d, k)));
  const state = card.slice(card.indexOf('export function proposalStateText'), card.indexOf('/** lane site-reset: a site-reset proposal'));
  ok(keys.length >= 10 && gateOf(keys.includes('Done.')) && gateOf(/tt\(i18nKey\('Done\.'\)\)/.test(state)) && missing.length === 0, `the card's ${keys.length} keys — every state line proposalStateText answers among them («Done.» too) — are entries in zh AND ja`, missing);
}

// ═══ ⑪ controls ═════════════════════════════════════════════════════════════════
console.log('— ⑪ six patched-copy controls, each judged by a row above');
const M = mutantCopies('bprop-propose', REPO);
const swSrc = fs.readFileSync(path.join(REPO, 'src/browser-switch.js'), 'utf8');
{ // c1 — no digest check
  const cut = "    if (shown !== p.digest) return refuse('proposal_changed', 'the card you pressed is not this proposal as it stands — nothing ran; read it again');\n";
  ok(verdictOf(swSrc.includes(cut)), 'c1: the digest check is where the control cuts it');
  const m = M.load('src/browser-switch.js', editAnchor(swSrc, cut, '', "src/browser-switch.js"), 'no-digest');
  const v = m.proposalStep(openP, { event: 'approve', by: 'user', shown: 'pd-00000000' });
  ok(v.ok === true, 'CONTROL c1: without the digest check an Approve naming another card RUNS — ② "proposal_changed" would be red');
}
{ // c2 — no actor check
  const cut = "  if (human && by !== 'user') return refuse('agent_forbidden', 'approving or rejecting a proposal is the user\\'s act — an agent cannot decide its own proposal');\n";
  ok(verdictOf(swSrc.includes(cut)), 'c2: the actor check is where the control cuts it');
  const m = M.load('src/browser-switch.js', editAnchor(swSrc, cut, '', "src/browser-switch.js"), 'no-actor');
  const v = m.proposalStep(openP, { event: 'approve', by: 'agent', shown: openP.digest });
  ok(v.ok === true, 'CONTROL c2: without the actor check an AGENT\'s approve is a transition — the PURE refusal behind ② would be gone');
}
{ // c3 — every claim a new proposal (the keeper without claimVerdict's `same`)
  const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const cut = "    const cv = SW.claimVerdict({ existing: prior, tier: v.value.tier });";
  ok(verdictOf(kSrc.includes(cut)), 'c3: the keeper asks claimVerdict where the control cuts it');
  const Km = M.load('src/server/browser-keeper.js', editAnchor(kSrc, cut, "    const cv = v.value.tier === 2 ? 'new' : 'claim-only';", "src/server/browser-keeper.js"), 'always-new');
  const d3 = path.join(ROOT, 'data-c3'); fs.mkdirSync(d3, { recursive: true });
  const k3 = Km.create({ dataDir: d3, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB }), serverSetting: () => undefined, liveKeys: () => new Set(['bk-000c3c30']), install: false, log: quiet, hostKnown: () => false });
  k3.blocked({ url: 'https://dup.example/x', tier: 2, browserKey: 'bk-000c3c30', sessionId: 's' });
  k3.blocked({ url: 'https://dup.example/x', tier: 2, browserKey: 'bk-000c3c30', sessionId: 's' });
  ok(k3.proposalsFor('bk-000c3c30').length === 2, 'CONTROL c3: without the SAME-card rule a second claim makes a SECOND proposal (a second card) — ① "the SAME card" would be red');
}
{ // c6 — the Approve route without the agent-bearer refusal
  const cut = "  if (refuseAgentBearer(req, res, PROPOSAL_IS_USERS)) return;\n  const pr = proposalsOr503(res); if (!pr) return;\n  if (!PROPOSAL_ID_RE.test(String(req.params.id || ''))) return res.status(400).json({ error: 'bad id', code: 'bad-request' });\n  const shown";
  ok(verdictOf(rsrc.includes(cut)), 'c6: the Approve route refuses an agent\'s bearer where the control cuts it');
  const Rm = M.load('src/routes/browser.js', editAnchor(rsrc, cut, "  const pr = proposalsOr503(res); if (!pr) return;\n  if (!PROPOSAL_ID_RE.test(String(req.params.id || ''))) return res.status(400).json({ error: 'bad id', code: 'bad-request' });\n  const shown", "src/routes/browser.js"), 'no-bearer-refusal');
  const app6 = express(); app6.use(express.json());
  Rm.setup({ keeper, activeSessions: active, proposals: { approve: () => ({ ok: true, started: true }) } });
  app6.use(Rm.router);
  const s6 = await new Promise((rr) => { const s = app6.listen(0, '127.0.0.1', () => rr(s)); });
  servers.add(s6);
  const x6 = await fetch(`http://127.0.0.1:${s6.address().port}/api/browser/proposals/${idB}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...as(sB) }, body: JSON.stringify({ shown: 'pd-x' }) });
  ok(x6.status === 200, 'CONTROL c6: a route without the refusal lets an AGENT\'s bearer approve — ② "403 agent_forbidden" would be red', x6.status);
}
{ // c8 — verify r1 V1: the audit answer without the lease check tells ANOTHER conversation what this browser was refused
  const cut = " && typeof k.leasesFor === 'function' && k.leasesFor(f.browserKey).some((l) => l.profileId === profileId)";
  ok(verdictOf(rsrc.includes(cut)), 'c8: the audit answer asks for a lease where the control cuts it');
  const Rm = M.load('src/routes/browser.js', editAnchor(rsrc, cut, '', "src/routes/browser.js"), 'no-lease-check');
  const app8 = express(); app8.use(express.json());
  const pE = globalThis.__pE;
  const k8 = Object.assign(Object.create(keeper), keeper, { egressRefusals: (pid) => (pid === pE.id ? ['cdn.unknown-vendor.example'] : []) }); // the same stubbed answer as ③
  Rm.setup({ keeper: k8, activeSessions: active, proposals: { rejectionFor: () => null } });
  app8.use(Rm.router);
  const s8 = await new Promise((rr) => { const s = app8.listen(0, '127.0.0.1', () => rr(s)); });
  servers.add(s8);
  const x8 = await (await fetch(`http://127.0.0.1:${s8.address().port}/api/agent/browser/audit`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...as(sA) }, body: JSON.stringify({ verb: 'open', ok: true, profile: pE.id, since: 1 }) })).json();
  ok(!!(x8 && x8.egressRefused), 'CONTROL c8: without the lease check another conversation reads this browser\'s refusals — ③ "never told its refusals" would be red', x8);
}
{ // c11 — verify r1: the keeper's store with the plain newest-50 bound evicts a standing proposal of another conversation
  const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const cut = "    const kept = SW.blockedKeep([...reg.blocked.filter((b) => !(mineOn(b) && !b.proposal)), entry]);";
  ok(verdictOf(kSrc.includes(cut)), 'c11: the keeper bounds its claims through blockedKeep where the control cuts it');
  const Km = M.load('src/server/browser-keeper.js', editAnchor(kSrc, cut, "    const kept = { keep: [...reg.blocked.filter((b) => !(mineOn(b) && !b.proposal)), entry].slice(-50), dropped: [] };", "src/server/browser-keeper.js"), 'slice-50');
  const d11 = path.join(ROOT, 'data-c11'); fs.mkdirSync(d11, { recursive: true });
  const k11 = Km.create({ dataDir: d11, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB }), serverSetting: () => undefined, liveKeys: () => new Set(['bk-000c1111', 'bk-000c2222']), install: false, log: quiet, hostKnown: () => false });
  const y = k11.blocked({ url: 'https://payroll.example/in', tier: 2, browserKey: 'bk-000c1111', sessionId: 'y' });
  k11.reshapeStore((reg) => { const e = reg.blocked.find((b) => b.id === y.claim.id); e.proposal = { ...e.proposal, state: 'rejected', told: false }; });
  for (let i = 0; i < 60; i++) k11.blocked({ url: `https://h${i}.example/`, tier: 1, browserKey: 'bk-000c2222', sessionId: 'x' });
  ok(!k11.proposalEntry(y.claim.id), 'CONTROL c11: the plain newest-50 bound drops the other conversation\'s untold rejection — ⑧b would be red');
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 6 })) ok(verdictOf(c.pass), c.name, c.detail);

todos.stop();
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? ` passed, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
