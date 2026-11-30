#!/usr/bin/env node
// B-4f57 (主开发 r6599 / r6601, lane bl-ci, 2026-11-30): A CONVERSATION THE HUB STARTED IS REACHABLE THROUGH THE BUILT-IN AGENTS
// ACCOUNT AT ONCE. Its rows used to come only from the discovery walk (a cold cycle: 900 s by default), so an agent's draft to a
// conversation started minutes ago answered «no such conversation». The roster's own change (the engine's membershipChanged,
// which channels-wiring's rosterChanged calls) now lists an account whose module DECLARES `rosterListing` through the walk's
// ONE writer admitListed: births, returns (A1) and departures, under the same reach (msg-acl) as the walk's rows.
// Every LAW has a RED CONTROL on a copy of the engine (the pass cut, births only, an extra conversation, every row taken as
// seen, the stale reset undone, the seen set written before the rows) or of the adapter (a failed read answered as complete).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order: the first import after node's own
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const msgAcl = require(path.join(REPO, 'src/msg-acl.js'));
const ROOT = scratch('agents-roster-rows');
fs.mkdirSync(ROOT, { recursive: true });
const A = 'agents';
const quiet = { log() {}, warn() {}, error() {} };
let seq = 0;
/** one engine over a roster the leg moves by hand (LIVE), in a data folder of its own (or the one handed: a restart) */
function mk(E = ENG, { live = [], dataDir = null } = {}) {
  const LIVE = live.slice();
  const dir = dataDir || path.join(ROOT, `e-${++seq}`);
  fs.mkdirSync(dir, { recursive: true });
  const W = { LIVE, dir, reads: 0, failNext: false };
  W.eng = E.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: quiet,
    liveSessions: () => { W.reads++; if (W.failNext) { W.failNext = false; throw new Error('the roster could not be read'); } return LIVE; } });
  W.row = (cid) => W.eng.store.index.peek(`${A}/${cid}`);
  W.keys = () => Object.keys(W.eng.store.index.rows()).filter((k) => k.startsWith(`${A}/`)).sort();
  W.moved = async () => { W.eng.membershipChanged(); await W.eng.rosterPass(); };   // the hook, then its pass awaited
  return W;
}
/** an agent drafting through the built-in account, judged by msg-acl's OWN rule over the roster (agent-routes channelPrincipal's
 *  shape: a target that is no live endpoint is «none»; the same Task Group is messageable; another one, with no visibility row, none) */
const drafter = (W, groups = ['T-a']) => ({ kind: 'agent', id: 'c-drafter', name: 'Drafter', groups,
  msgLevelFor: (t) => { const ep = W.LIVE.find((s) => s && s.cid === t); return ep ? msgAcl.levelFor({ cid: ep.cid, groups: ep.groups || [] }, groups, () => []) : 'none'; } });
const S1 = { cid: 'c-1', name: 'Quarterly', groups: ['T-a'] };
const SO = { cid: 'c-other', name: 'Other', groups: ['T-b'] };
const factWait = async (fn, ms = 3000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 10)); } return true; };
// a run kept in flight would make the engine's settle loop forever in microtasks (no timer could win a race): the leg asks the
// pass's own promise has SETTLED and then that a fresh pass resolves — both by a bounded fact wait on timers, never the settle itself
const settles = async (eng) => { let done = false; eng.rosterPass().then(() => { done = true; }); return factWait(() => done, 2000); };
const visibleKeys = (W, ctx) => (W.eng.listFor(ctx).conversations || []).filter((c) => c.adapterId === A && c.level !== 'hidden').map((c) => c.key).sort();

const M = mutantCopies('agents-roster-rows', REPO);
const SRC = engineSource(REPO);
const mut = (anchor, to, why, tag) => M.load('src/server/channels-engine.js', anchored(SRC, anchor, to, why), tag);
const ECUT = mut("  async function rosterPassOnce() {\n    if (store.wallHeld('rosterPass')) return 0;",
  "  async function rosterPassOnce() {\n    return 0;", 'the release: no roster pass', 'no-pass');

console.log('\n§1 a birth: listed at once, under msg-acl — the same rows and the same reach as the walk gives');
{
  const W = mk(ENG, { live: [S1, SO, { name: 'a plain shell (no cid)' }] });
  W.eng.membershipChanged();   // the hook ALONE: its pass is awaited as a fact (the row), never by calling it again
  ok(await factWait(() => !!W.row('c-1')), '(i) the roster\'s change (membershipChanged alone) lists the new conversation — the row is there at once');
  const r = W.row('c-1');
  ok(r.title === 'Quarterly' && r.kind === 'dm' && r.vendorId === 'c-1' && Number(r.listedAt) > 0 && !r.unlistedAt && Number(r.readAt) > 0,
    '(i) the walk\'s own fields: title, kind, vendorId, listedAt, readAt = the account\'s link instant', r);
  ok(JSON.stringify(W.keys()) === JSON.stringify([`${A}/c-1`, `${A}/c-other`]), `(ii) the rows are EXACTLY the roster's conversations with a cid — no shell, nothing else (${W.keys().join(', ')})`);
  const pol = await W.eng.setPolicy(A, 'c-1', 'review');
  const p = await W.eng.propose(drafter(W), A, 'c-1', { text: 'the report is ready' });
  ok(pol.ok === true && p.ok === true && !!(p.proposal && p.proposal.id), '(i) an agent of the same Task Group drafts to it at once: a proposal, waiting for review', p);
  const hid = await W.eng.propose(drafter(W, ['T-z']), A, 'c-1', { text: 'hello' });
  ok(hid.code === 'not-found', '(ii) a drafter msg-acl does not let see it (another Task Group, no visibility row): «not found», as for the walk\'s row', hid);
  ok(await settles(W.eng), '(vi) nothing of the pass is left in flight: the engine\'s settle returns (a run kept in flight would never settle)');
  // L2 against the WALK: the release's engine, after its own walk over the same roster, shows each drafter the same rows
  const C = mk(ECUT, { live: [S1, SO] });
  await C.moved();
  const before = C.keys();
  await C.eng.pass(A, { force: true });
  for (const g of [['T-a'], ['T-b'], ['T-z']]) {
    ok(JSON.stringify(visibleKeys(W, drafter(W, g))) === JSON.stringify(visibleKeys(C, drafter(C, g))),
      `L2: a drafter of ${g[0]} sees the same Agents rows after the early row as after the release's walk (${visibleKeys(W, drafter(W, g)).join(', ') || 'none'})`);
  }
  const C2 = mk(ECUT, { live: [S1] });
  await C2.moved();
  const pc = await C2.eng.propose(drafter(C2), A, 'c-1', { text: 'the report is ready' });
  ok(visibleKeys(W, drafter(W, ['T-a'])).includes(`${A}/c-1`) && visibleKeys(W, drafter(W, ['T-b'])).includes(`${A}/c-other`) && !visibleKeys(W, drafter(W, ['T-z'])).length,
    'L2: msg-acl gives the same-group drafters their conversation and the stranger none — the comparison above compares real lists');
  ok(before.length === 0 && pc.code === 'not-found', '(i) RED CONTROL: the release\'s engine has no row before its walk, and the same draft to the same new conversation answers «not found»', { before, pc });
  C2.eng.stop();
  W.eng.stop(); C.eng.stop();
  const X = mk(mut("const listed = (page.conversations || []).filter((c) => c && c.id);",
    "const listed = (page.conversations || []).filter((c) => c && c.id).concat([{ id: 'c-archived', vendorId: 'c-archived', title: 'Archived', kind: 'dm', participants: 'Archived' }]);",
    'an extra conversation listed', 'extra'), { live: [S1] });
  await X.moved();
  ok(X.keys().includes(`${A}/c-archived`), '(ii) RED CONTROL: a pass that lists a conversation not in the roster mints its row — the exact-set leg above would be red', X.keys());
  X.eng.stop();
}

console.log('\n§2 the walk after the early row changes nothing but its own stamp');
{
  const W = mk(ENG, { live: [S1] });
  await W.moved();
  const before = W.row('c-1'), reads0 = W.reads;
  await W.eng.pass(A, { force: true });
  const after = W.row('c-1');
  const fields = ['vendorId', 'kind', 'title', 'participants', 'readAt', 'unlistedAt'];
  ok(W.reads > reads0 && !!after && fields.every((f) => JSON.stringify(before[f]) === JSON.stringify(after[f])) && Number(after.listedAt) >= Number(before.listedAt),
    `(iii) the discovery walk (it read the roster: ${W.reads - reads0} read(s)) finds the pass's row: the same title, kind and read mark — only listedAt may move (L3)`, { before, after });
  W.eng.stop();
}

console.log('\n§3 a departure, a return (A1) and a flicker (A2)');
{
  const W = mk(ENG, { live: [S1, { cid: 'c-4', name: 'Flicker', groups: ['T-a'] }] });
  await W.moved();
  const read4 = W.row('c-4').readAt;
  const pol = await W.eng.setPolicy(A, 'c-4', 'review');   // the draft WAITS for the owner: its state stands still through the flicker
  const draft = await W.eng.propose(drafter(W), A, 'c-4', { text: 'kept through a flicker' });
  const pid = draft && draft.proposal && draft.proposal.id;
  const stateOf = (id) => { const q = (W.eng.outboxView().proposals || []).find((x) => x && x.id === id); return q ? q.state : null; };
  const st0 = stateOf(pid);
  W.LIVE.splice(W.LIVE.indexOf(S1), 1);
  await W.moved();
  const gone = W.row('c-1');
  const refused = await W.eng.propose(drafter(W), A, 'c-1', { text: 'too late' });
  ok(!!gone && Number(gone.unlistedAt) > 0, '(iv) a session that leaves the roster: its row is marked no longer listed at once (as a complete walk marks it)', gone);
  ok(refused.code === 'not-found', '(iv) a draft to it is refused — msg-acl\'s answer for a session that is no live endpoint', refused);
  await W.eng.refreshConvCaps(A, 'c-1').catch(() => {});   // asked while it was away: the answer «not-a-member» is cached on the row
  const cached = (W.row('c-1').convCaps || {});
  W.LIVE.push(S1);
  await W.moved();
  const back = W.row('c-1');
  ok(!!back && !back.unlistedAt && back.readAt === gone.readAt, 'A1: the conversation that comes back is listed again by the same pass at once — the same row, its read mark kept', back);
  ok(cached.why === 'not-a-member' && Number((back.convCaps || {}).at) === 0, 'A1: the «not-a-member» answer cached while it was away is made stale on its return (the next draft asks again)', { cached, now: back.convCaps });
  await W.eng.setPolicy(A, 'c-1', 'review');
  const p = await W.eng.propose(drafter(W), A, 'c-1', { text: 'welcome back' });
  ok(p.ok === true, 'A1: an agent of its Task Group drafts to it at once again — no «send-not-available»', p);
  const F = W.LIVE.splice(W.LIVE.findIndex((s) => s.cid === 'c-4'), 1)[0];
  await W.moved();
  const away = W.row('c-4');
  W.LIVE.push(F);
  await W.moved();
  const f = W.row('c-4');
  ok(Number(away.unlistedAt) > 0 && !!f && !f.unlistedAt && f.readAt === read4 && f.title === 'Flicker' && (f.lastAt || null) === null,
    'A2: a flicker (absent from one roster, back in the next) ends as the same row — the same read mark, nothing unread invented', { away, f });
  ok(pol.ok === true && !!pid && st0 !== null && stateOf(pid) === st0 && !!(f.policy && f.policy.mode === 'review'),
    'A2: the draft waiting toward it keeps its state through the short absence, and the row keeps its own policy', { st0, now: stateOf(pid), policy: f.policy });
  const OUT = fs.readFileSync(path.join(REPO, 'src/server/channels-outbound.js'), 'utf8');
  const notReads = (src) => !/unlistedAt/.test(src);
  ok(notReads(OUT) && !notReads(OUT + '\nif (en.unlistedAt) return endProposal(p);\n'), 'A2: the outbox never reads the mark of no longer listed (CONTROL: a planted reader is found) — a draft keeps through any absence');
  W.eng.stop();
  const C = mk(mut("const admit = listed.filter((c) => { const en = rowOf(String(c.id)); return !en || !!en.unlistedAt; });",
    "const admit = listed.filter((c) => { const en = rowOf(String(c.id)); return !en; });", 'births only', 'births-only'), { live: [S1] });
  await C.moved(); C.LIVE.splice(0, 1); await C.moved(); C.LIVE.push(S1); await C.moved();
  ok(Number((C.row('c-1') || {}).unlistedAt) > 0, 'A1 RED CONTROL: a pass that admits only the conversations the index lacks leaves the returning one unlisted', C.row('c-1'));
  C.eng.stop();
  const K = mk(mut("          if (en && en.convCaps && en.convCaps.why === 'not-a-member') en.convCaps = { ...en.convCaps, at: 0 };\n", '', 'the stale reset undone', 'no-stale'), { live: [S1] });
  await K.moved(); K.LIVE.splice(0, 1); await K.moved();
  await K.eng.refreshConvCaps(A, 'c-1').catch(() => {});
  K.LIVE.push(S1); await K.moved();
  await K.eng.setPolicy(A, 'c-1', 'review');
  const kp = await K.eng.propose(drafter(K), A, 'c-1', { text: 'welcome back' });
  ok(kp.ok !== true && kp.code === 'send-not-available' && /not-a-member/.test(JSON.stringify(kp)), 'A1 RED CONTROL: without the stale reset the returned conversation stays undraftable on its cached «not-a-member»', kp);
  K.eng.stop();
}

console.log('\n§4 a fresh process\'s partial roster, a roster that could not be read, a write that failed');
{
  const SEES_ALL = mut("const d = rosterDiff(listed, rosterSeen.get(rec.id) || null, (cid) => store.index.peek(`${rec.id}/${cid}`));",
    "const d = rosterDiff(listed, new Set([...store.index.keysOf(rec.id)].map((k) => String(k).split('/').slice(1).join('/'))), (cid) => store.index.peek(`${rec.id}/${cid}`));",
    'a fresh process treats every row as seen', 'sees-all');
  const W = mk(ENG, { live: [S1, { cid: 'c-2', name: 'Older', groups: ['T-a'] }] });
  await W.moved();
  W.eng.stop();
  const R2 = mk(ENG, { live: [S1], dataDir: W.dir });   // a restart: the roster fills, c-2 not in it yet
  await R2.moved();
  ok(!!R2.row('c-2') && !R2.row('c-2').unlistedAt, '(iv) after a restart, a row the new process never saw in its roster is left to the walk — not unlisted by a filling roster', R2.row('c-2'));
  // the hook ALONE (no second pass to mask it): does an unlisting appear within the bound after a roster read that failed?
  const failedRead = async (V) => { V.failNext = true; V.eng.membershipChanged(); return factWait(() => Number((V.row('c-1') || {}).unlistedAt) > 0, 500); };
  ok(!(await failedRead(R2)) && !R2.failNext, 'a roster that could not be READ is no listing (the adapter throws, the pass skips it): the hook alone unlists nothing');
  R2.eng.stop();
  const C = mk(SEES_ALL, { live: [S1], dataDir: W.dir });
  await C.moved();
  ok(Number((C.row('c-2') || {}).unlistedAt) > 0, '(iv) RED CONTROL: a pass that treats every row of the account as seen unlists the not-yet-listed conversation at boot', C.row('c-2'));
  C.eng.stop();
  const AG = fs.readFileSync(path.join(REPO, 'src/channels/agents.js'), 'utf8');
  const AGX = M.load('src/channels/agents.js', anchored(AG, "      if (!r.ok) { const { ChannelError } = require('./index.js'); throw new ChannelError('transport', 'the live roster could not be read', { retryable: true, detail: { why: 'roster-read-failed', named: true } }); }\n", "      if (!r.ok) return { conversations: [], cursor: null, complete: true };\n", 'a failed read answered as complete'), 'agents-complete');
  const live = await require(path.join(REPO, 'src/channels/agents.js')).create({}, { liveSessions: () => { throw new Error('x'); } }).listConversations().then(() => 'answered', () => 'threw');
  const bad = (await AGX.create({}, { liveSessions: () => { throw new Error('x'); } }).listConversations());
  ok(live === 'threw' && bad.complete === true, 'RED CONTROL: an adapter that answers a failed roster read as a complete empty listing would hand the pass «everyone left»', { live, bad });
  const G = mk(mut("      catch (err) { log.warn(`[channels] ${rec.id}: the roster's listing failed — the walk lists it later (${(err && err.message) || err})`); continue; }\n",
    "      catch (err) { page = { conversations: [], cursor: null, complete: true }; }\n", 'a failed read taken as an empty listing', 'throw-as-empty'), { live: [S1] });
  await G.moved();
  ok(await failedRead(G), 'RED CONTROL: a pass that takes a failed roster read as an empty complete listing unlists the live conversation (the leg above would be red)', G.row('c-1'));
  const AGP = path.join(REPO, 'src/channels/agents.js');
  ok(fs.readFileSync(AGP, 'utf8').includes("if (!r.ok) { const { ChannelError } = require('./index.js'); throw new ChannelError('transport', 'the live roster could not be read'"), 'the adapter throws on a roster it could not read (the walk and the pass both skip it)');
  G.eng.stop();
  // a write that fails: the departure is kept for the next pass (the seen set moves only once the rows are written)
  const old = mut("      if (!d.admit.length && !d.gone.length) { rosterSeen.set(rec.id, d.ids); continue; }   // the roster's set did not move: no write\n",
    "      rosterSeen.set(rec.id, d.ids); if (!d.admit.length && !d.gone.length) continue;\n", 'the seen set before the write', 'seen-first');
  for (const [E, label] of [[ENG, 'the tree'], [old, 'CONTROL']]) {
    const V = mk(E, { live: [S1] });
    await V.moved();
    V.LIVE.splice(0, 1);
    const ix = V.eng.store.index, upd = ix.update;
    let fail = true;
    ix.update = function (fn) { if (fail) { fail = false; return Promise.reject(new Error('the write failed')); } return upd.call(this, fn); };
    await V.moved();   // its write fails once; the next pass (a change during it, or the next broadcast) writes it
    await V.moved();
    ix.update = upd;
    const u = Number((V.row('c-1') || {}).unlistedAt) > 0;
    if (E === ENG) ok(u, 'a departure whose write failed is written by the next pass — the seen set moves only once the rows are written');
    else ok(!u, 'RED CONTROL: a pass that records the seen set before its write loses the departure until the next walk');
    V.eng.stop();
  }
}

console.log('\n§5 under the store\'s wall, coalescing, no timer');
{
  const W = mk(ENG, { live: [S1] });
  const held = W.eng.store.wallHeld;
  W.eng.store.wallHeld = (w) => w === 'rosterPass' || held.call(W.eng.store, w);
  await W.moved();
  ok(!W.row('c-1'), '(v) while the store\'s wall holds, the pass makes no row');
  W.eng.store.wallHeld = held;
  await W.eng.pass(A, { force: true });
  ok(!!W.row('c-1'), '(v) … and the walk makes it later, as on the release');
  await W.moved();
  const ix = W.eng.store.index, upd = ix.update;
  let writes = 0;
  ix.update = function (fn) { writes++; return upd.call(this, fn); };
  for (let i = 0; i < 10; i++) W.eng.membershipChanged();
  await W.eng.rosterPass();
  const still = writes;
  W.LIVE.push({ cid: 'c-3', name: 'Burst', groups: ['T-a'] });
  for (let i = 0; i < 5; i++) W.eng.membershipChanged();
  await W.eng.rosterPass();
  ix.update = upd;
  ok(still === 0 && writes === 1 && !!W.row('c-3'), `(vi) ten broadcasts over a roster that did not move write nothing (${still}); five over one new session write ONCE (${writes})`);
  ok(await settles(W.eng), '(vi) after the passes nothing is left in flight (the engine\'s settle returns)');
  const body = SRC.slice(SRC.indexOf('  // ── THE ROSTER LISTS ITS OWN ACCOUNT AT ONCE'), SRC.indexOf('  function rosterPass() {') + 900);
  ok(body.length > 900 && !/setTimeout|setInterval|setImmediate/.test(body) && !/fs\.\w+Sync/.test(body), '(vi) the pass\'s text holds no timer and no synchronous file call (L5)');
  W.eng.stop();
}

console.log('\n§6 only a module that declares its listing is the roster');
{
  const IDX = require(path.join(REPO, 'src/channels/index.js'));
  const agents = require(path.join(REPO, 'src/channels/agents.js'));
  const webhook = require(path.join(REPO, 'src/channels/webhook.js'));
  ok(agents.rosterListing === true && webhook.rosterListing !== true, '(vii) the built-in Agents module alone declares rosterListing');
  const refused = (mod) => { try { IDX.validateVendor('zz-planted', { label: 'Planted', ...mod }); return null; } catch (e) { return String(e.message); } };
  ok(/seeded/.test(refused({ rosterListing: true }) || '') && /boolean/.test(refused({ rosterListing: 'yes', seed: true, removable: false }) || '') && refused({ rosterListing: true, seed: true, removable: false }) === null,
    '(vii) the registry refuses rosterListing on a module that is not seeded, and a non-boolean; a seeded module may declare it');
  const W = mk(ENG, { live: [S1] });
  await W.eng.pass(A, { force: true }).catch(() => {});
  const keys0 = new Set(Object.keys(W.eng.store.index.rows()));
  W.LIVE.push({ cid: 'c-5', name: 'Five', groups: ['T-a'] });
  await W.moved();
  const added = Object.keys(W.eng.store.index.rows()).filter((k) => !keys0.has(k));
  ok(added.length === 1 && added[0] === `${A}/c-5`, `(vii) a roster change adds rows to the roster-listed account only (${added.join(', ') || 'none'})`);
  W.eng.stop();
}

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 7 })) ok(c.pass, c.name, c.detail);
report();
