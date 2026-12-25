#!/usr/bin/env node
// B-4f57 (主开发 r6599 / r6601, lane bl-ci, 2026-11-30): A CONVERSATION THE HUB STARTED IS REACHABLE THROUGH THE BUILT-IN AGENTS
// ACCOUNT AT ONCE. Its rows used to come only from the discovery walk (a cold cycle: 900 s by default), so an agent's draft to a
// conversation started minutes ago answered «no such conversation». The roster's own change (the engine's membershipChanged,
// which channels-wiring's rosterChanged calls) now lists an account whose module DECLARES `rosterListing` through the walk's
// ONE writer admitListed: births, returns (A1) and departures, under the same reach (msg-acl) as the walk's rows.
// Every LAW has a RED CONTROL on a copy of the engine (the pass cut, births only, an extra conversation, every row taken as
// seen, the stale reset undone, the seen set written before the rows) or of the adapter (a failed read answered as complete).
// The round's follow (主开发 r6712): F1 the failed-read legs settle on the pass's own run, never a window; F2 the engine's settle
// (settleWakes) is driven in a CHILD process under a bound this process holds (a run left in flight starves its own loop), red
// = the in-flight entry deleted by the variable; F3 L3 judges the hook's row against the RELEASE walk's row over the same
// roster, red = a pass writing the row its own way; and two cheap reds — a change arriving during a pass (red: no coalesced
// second turn) and (vii) (red: every account taken as roster-listed).
// B-f37d A3's last item (主开发 r6712), §7: a row of the roster-listed account that never carried anything LEAVES the index when
// its conversation departs (one journal line, no whole touch) and is born again if it returns; a row that carries something (a
// draft pointing at it, a person's policy, a grants row, a message) is marked as before. Reds: the B-4f57 form (every departure a
// mark); the bare test blind to the outbox; blind to the grants rows; the walk's own stamp taken as carried (its rows are walked
// first). §8, the fresh read's MUSTs: a held channel family keeps every row (red: blind to it); a walk in flight never makes a
// removed row again (red: the walk creating on first touch). A young flicker has no whole touch.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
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
/** a departure as the pass makes it: the row marked no longer listed, or — a row that never carried anything (§7) — gone */
const departed = (r) => !r || Number(r.unlistedAt) > 0;
const factWait = async (fn, ms = 3000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 10)); } return true; };
// a LATER pass resolves (the coalesced run ended, a fresh one ran) — a bounded fact wait on timers. It is NOT the engine's settle:
// a finished run left in the engine's in-flight set resolves a later pass too; §5 drives the settle itself in a child process
const laterPassResolves = async (eng) => { let done = false; eng.rosterPass().then(() => { done = true; }); return factWait(() => done, 2000); };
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
  ok(await laterPassResolves(W.eng), '(vi) a later pass resolves once the coalesced run ended (the settle itself: §5, in a child process)');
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

console.log('\n§2 the early row IS the row the release\'s walk bears, and the walk after it changes nothing but its own stamp');
// L3 (主开发 r6712 F3): the hook's row against the row the RELEASE's engine (the pass cut) bears after its own walk over the same
// roster — EVERY FIELD THE HOOK'S ROW HOLDS but the instants each engine stamps itself (listedAt, createdAt) and the read mark,
// which is each account's own link instant (linkedAt); the fields the walk's own poll adds after its listing are named, not
// judged (the hook's row gets them at its first walk). RED: a pass that writes the row its own way (a title of its own)
const linkedAt = (W) => Number(((W.eng.store.adapters.live().adapters || []).find((r) => r.id === A) || {}).linkedAt) || 0;
const STAMPS = ['listedAt', 'createdAt', 'readAt'];
const diff = (a, b) => Object.keys(a || {}).filter((k) => !STAMPS.includes(k) && JSON.stringify(a[k]) !== JSON.stringify((b || {})[k]));
const sameRow = (a, b) => !!a && !!b && diff(a, b).length === 0;
const walkRow = async (E) => { const V = mk(E, { live: [S1] }); await V.moved(); await V.eng.pass(A, { force: true }); const r = { row: V.row('c-1'), linked: linkedAt(V) }; V.eng.stop(); return r; };
{
  const rel = await walkRow(ECUT);   // the release's engine: the row only by its walk
  const H = mk(ENG, { live: [S1] });
  H.eng.membershipChanged();
  ok(await factWait(() => !!H.row('c-1')), 'L3: the hook alone made the row');
  await H.eng.rosterPass();
  const hook = H.row('c-1'), hl = linkedAt(H);
  H.eng.stop();
  const added = Object.keys(rel.row || {}).filter((k) => !(k in (hook || {})));
  ok(sameRow(hook, rel.row) && hl > 0 && hook.readAt === hl && rel.row.readAt === rel.linked,
    `L3: the hook's row IS the release walk's row over the same roster — every field it holds but the stamps (differing: ${diff(hook, rel.row).join(', ') || 'none'}; the walk's poll adds: ${added.join(', ') || 'none'}); its read mark = the account's link instant (${hook && hook.readAt} = ${hl})`, { hook, walk: rel.row });
  const OWN = mut("          admitListed(rec, c, t);\n          // A1: a RETURN",
    "          admitListed(rec, { ...c, title: `${c.title || ''} ` }, t);\n          // A1: a RETURN", 'the pass writes the row its own way', 'own-row');
  const O = mk(OWN, { live: [S1] });
  await O.moved();
  const own = O.row('c-1');
  O.eng.stop();
  ok(!sameRow(own, rel.row) && diff(own, rel.row).includes('title'), 'L3 RED CONTROL: a pass that writes the row its own way (a title of its own) — the comparison above would be red', { own });
}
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
  await W.eng.setPolicy(A, 'c-1', 'review');   // a person's setting: the row carries it, so its departure is a MARK (a bare row leaves: §7)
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
  await C.moved(); await C.eng.setPolicy(A, 'c-1', 'review'); C.LIVE.splice(0, 1); await C.moved(); C.LIVE.push(S1); await C.moved();
  ok(Number((C.row('c-1') || {}).unlistedAt) > 0, 'A1 RED CONTROL: a pass that admits only the conversations the index lacks leaves the returning one unlisted', C.row('c-1'));
  C.eng.stop();
  const K = mk(mut("          if (en && en.convCaps && en.convCaps.why === 'not-a-member') en.convCaps = { ...en.convCaps, at: 0 };\n", '', 'the stale reset undone', 'no-stale'), { live: [S1] });
  await K.moved(); await K.eng.setPolicy(A, 'c-1', 'review'); K.LIVE.splice(0, 1); await K.moved();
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
  // ONE pass over a roster read that fails, settled on that run itself (its own promise — never a window; no second pass to mask
  // it: the roster read again would list the conversation again): is the conversation unlisted after it?
  const failedRead = async (V) => { const had = !!V.row('c-1'); V.failNext = true; await V.eng.rosterPass(); return { had, departed: departed(V.row('c-1')) }; };
  const fr = await failedRead(R2);
  ok(fr.had && !fr.departed && !R2.failNext, 'a roster that could not be READ is no listing (the adapter throws, the pass skips it): the pass over it unlists nothing');
  R2.eng.stop();
  const C = mk(SEES_ALL, { live: [S1], dataDir: W.dir });
  const hadC = !!C.row('c-2');   // the premise: the row stands at the restart (a row never born would read «departed» too)
  await C.moved();
  ok(hadC && departed(C.row('c-2')), '(iv) RED CONTROL: a pass that treats every row of the account as seen takes the not-yet-listed conversation as departed at boot (its bare row removed)', C.row('c-2'));
  C.eng.stop();
  const AG = fs.readFileSync(path.join(REPO, 'src/channels/agents.js'), 'utf8');
  const AGX = M.load('src/channels/agents.js', anchored(AG, "      if (!r.ok) { const { ChannelError } = require('./index.js'); throw new ChannelError('transport', 'the live roster could not be read', { retryable: true, detail: { why: 'roster-read-failed', named: true } }); }\n", "      if (!r.ok) return { conversations: [], cursor: null, complete: true };\n", 'a failed read answered as complete'), 'agents-complete');
  const live = await require(path.join(REPO, 'src/channels/agents.js')).create({}, { liveSessions: () => { throw new Error('x'); } }).listConversations().then(() => 'answered', () => 'threw');
  const bad = (await AGX.create({}, { liveSessions: () => { throw new Error('x'); } }).listConversations());
  ok(live === 'threw' && bad.complete === true, 'RED CONTROL: an adapter that answers a failed roster read as a complete empty listing would hand the pass «everyone left»', { live, bad });
  const G = mk(mut("      catch (err) { log.warn(`[channels] ${rec.id}: the roster's listing failed — the walk lists it later (${(err && err.message) || err})`); continue; }\n",
    "      catch (err) { page = { conversations: [], cursor: null, complete: true }; }\n", 'a failed read taken as an empty listing', 'throw-as-empty'), { live: [S1] });
  await G.moved();
  const fg = await failedRead(G);
  ok(fg.had && fg.departed, 'RED CONTROL: a pass that takes a failed roster read as an empty complete listing unlists the live conversation (the leg above would be red)', G.row('c-1'));
  const AGP = path.join(REPO, 'src/channels/agents.js');
  ok(fs.readFileSync(AGP, 'utf8').includes("if (!r.ok) { const { ChannelError } = require('./index.js'); throw new ChannelError('transport', 'the live roster could not be read'"), 'the adapter throws on a roster it could not read (the walk and the pass both skip it)');
  G.eng.stop();
  // a write that fails: the departure is kept for the next pass (the seen set moves only once the rows are written)
  const old = mut("      if (!d.admit.length && !d.gone.length) { rosterSeen.set(rec.id, d.ids); continue; }   // the roster's set did not move: no write\n",
    "      rosterSeen.set(rec.id, d.ids); if (!d.admit.length && !d.gone.length) continue;\n", 'the seen set before the write', 'seen-first');
  for (const [E, label] of [[ENG, 'the tree'], [old, 'CONTROL']]) {
    const V = mk(E, { live: [S1] });
    await V.moved();
    const stood = !!V.row('c-1');   // the premise: the row stands before its departure
    V.LIVE.splice(0, 1);
    const ix = V.eng.store.index, upd = ix.update;
    let fail = true;
    ix.update = function (fn) { if (fail) { fail = false; return Promise.reject(new Error('the write failed')); } return upd.call(this, fn); };
    await V.moved();   // its write fails once; the next pass (a change during it, or the next broadcast) writes it
    await V.moved();
    ix.update = upd;
    const u = stood && departed(V.row('c-1'));
    if (E === ENG) ok(u, 'a departure whose write failed is written by the next pass — the seen set moves only once the rows are written');
    else ok(stood && !u, 'RED CONTROL: a pass that records the seen set before its write loses the departure until the next walk');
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
  // a change DURING a pass: the hook reads the roster in its own call (the adapter's listing reads it before its first await), so
  // a session added after that read and announced while the pass is in flight is listed by the pass's ONE more turn
  const during = async (V) => { const r0 = V.reads; V.eng.membershipChanged(); const readNow = V.reads > r0; V.LIVE.push({ cid: 'c-6', name: 'During', groups: ['T-a'] }); V.eng.membershipChanged(); await V.eng.rosterPass(); return { readNow, listed: !!V.row('c-6') }; };
  const dw = await during(W);
  ok(dw.readNow && dw.listed, '(vi) a session announced while a pass is in flight (after its roster read) is listed by the pass\'s one more turn', dw);
  const NOAGAIN = mut("    if (rosterRun) { rosterAgain = true; return rosterRun; }", "    if (rosterRun) { return rosterRun; }", 'no coalesced second turn', 'no-again');
  const NA = mk(NOAGAIN, { live: [S1] });
  await NA.moved();
  const na = await during(NA);
  NA.eng.stop();
  ok(na.readNow && !na.listed, '(vi) RED CONTROL: a pass that drops a change arriving during it (no coalesced second turn) leaves the new session unlisted until the next change', na);
  ok(await laterPassResolves(W.eng), '(vi) after the passes a later pass resolves (the settle itself: below, in a child process)');
  const body = SRC.slice(SRC.indexOf('  // ── THE ROSTER LISTS ITS OWN ACCOUNT AT ONCE'), SRC.indexOf('  function rosterPass() {') + 900);
  ok(body.length > 900 && !/setTimeout|setInterval|setImmediate/.test(body) && !/fs\.\w+Sync/.test(body), '(vi) the pass\'s text holds no timer and no synchronous file call (L5)');
  W.eng.stop();
}
// THE SETTLE ITSELF (主开发 r6712 F2; the first read's MUST): a finished roster run left in the engine's in-flight set makes its
// settle (settleWakes) loop for ever in microtasks — a loop that starves every timer of its own process, so no in-process bound
// can judge it. A CHILD process runs the hook, awaits the pass, then the settle; this process holds the bound on its own loop
// and ends the child at it. RED: the release-of-the-fix form (the in-flight entry deleted by the variable, null by then).
{
  const CHILD = path.join(ROOT, 'settle-child.cjs');
  fs.writeFileSync(CHILD, `'use strict';
const [enginePath, dir] = process.argv.slice(2);
const E = require(enginePath), quiet = { log() {}, warn() {}, error() {} };
const LIVE = [{ cid: 'c-1', name: 'Quarterly', groups: ['T-a'] }];
const eng = E.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() {}, log: quiet, liveSessions: () => LIVE });
(async () => {
  eng.membershipChanged();
  await eng.rosterPass();
  process.stdout.write('SETTLING\\n');
  await eng.settleWakes();
  process.stdout.write('SETTLED\\n');
  try { eng.stop(); } catch {}
  process.exit(0);
})().catch((e) => { process.stdout.write('THREW ' + String(e && e.message || e) + '\\n'); process.exit(3); });
`);
  // the bound: 8 s from the child's SETTLING line (a settle with nothing in flight returns in its own turn); 60 s for it to get there
  const settleIn = (enginePath, tag) => new Promise((done) => {
    const dir = path.join(ROOT, `settle-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const ch = spawn(process.execPath, [CHILD, enginePath, dir], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '', settling = false, timer = null, killed = false;
    const end = (why) => { if (timer) clearTimeout(timer); timer = null; if (why === 'bound') { killed = true; try { ch.kill('SIGKILL'); } catch { } } };
    timer = setTimeout(() => end('bound'), 60e3);
    ch.stdout.on('data', (b) => { out += b; if (!settling && out.includes('SETTLING')) { settling = true; clearTimeout(timer); timer = setTimeout(() => end('bound'), 8e3); } });
    ch.stderr.on('data', (b) => { err += b; });
    ch.on('exit', (code, sig) => { end('exit'); done({ settling, settled: out.includes('SETTLED'), code, sig, killed, err: err.slice(-400) }); });
  });
  const real = await settleIn(path.join(REPO, 'src/server/channels-engine.js'), 'tree');
  ok(real.settling && real.settled && real.code === 0, '(vi) THE SETTLE: after the hook\'s pass the engine\'s settleWakes returns — nothing of the pass is left in flight (a child process, bounded from outside its loop)', real);
  const VAR = M.write('src/server/channels-engine.js', anchored(SRC, "    rosterRun = run;\n    inflight.add(run); run.finally(() => inflight.delete(run));",
    "    rosterRun = run;\n    inflight.add(rosterRun); run.finally(() => inflight.delete(rosterRun));", 'the in-flight entry deleted by the variable'), 'by-variable');
  const red = await settleIn(VAR, 'red');
  ok(red.settling && !red.settled && red.killed, '(vi) RED CONTROL: the in-flight entry deleted by the variable (null once the run ended) — the settle never returns, the child is ended at the bound', red);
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
  const ALL = mut("  const rosterListed = (rec) => { try { return !!rec && rec.enabled !== false && registry.has(rec.kind) && registry.get(rec.kind).rosterListing === true; } catch { return false; } };",
    "  const rosterListed = (rec) => !!rec && rec.enabled !== false;", 'every account taken as roster-listed', 'all-listed');
  const V = mk(ALL, { live: [S1] });
  await V.eng.pass(A, { force: true }).catch(() => {});
  const k1 = new Set(Object.keys(V.eng.store.index.rows()));
  V.LIVE.push({ cid: 'c-5', name: 'Five', groups: ['T-a'] });
  await V.moved();
  const added1 = Object.keys(V.eng.store.index.rows()).filter((k) => !k1.has(k));
  V.eng.stop();
  ok(added1.some((k) => !k.startsWith(`${A}/`)), `(vii) RED CONTROL: a pass that takes every account as roster-listed adds a vendor account's rows (${added1.filter((k) => !k.startsWith(`${A}/`)).slice(0, 3).join(', ') || 'none'})`, added1);
}

console.log('\n§7 B-f37d A3\'s last item: a row that never carried anything leaves the index when its conversation departs');
// 主开发 r6712: the index is rows in the hub's memory, and the roster lists every session the hub starts, however brief. A row
// of the roster-listed account that never carried anything (no message, no draft or proposal pointing at it, no grant, no policy
// a person set) leaves by the store's own removal of one row — one journal line "key":null, no whole touch; a conversation that
// returns is born again; a row that carries something is MARKED, as before (the outbox never reads the mark: a waiting draft
// keeps its row). REDS: the B-4f57 form (every departure a mark); the bare test blind to the outbox; blind to the grants rows.
const BIRTH_KEYS = new Set(['key', 'id', 'adapterId', 'vendorId', 'title', 'kind', 'participants', 'lane', 'readAt', 'createdAt', 'listedAt', 'unlistedAt', 'convCaps', 'named', 'app', 'tracked', 'lastAt', 'unread', 'anchor', 'access', 'watchers', 'filterId', 'policy', 'pendingTodoId', 'reachEntries', 'stats']);
const CARRY = [{ cid: 'c-d', name: 'Drafted', groups: ['T-a'] }, { cid: 'c-p', name: 'Policy', groups: ['T-a'] }, { cid: 'c-g', name: 'Granted', groups: ['T-a'] }, { cid: 'c-m', name: 'Message', groups: ['T-a'] }];
async function bareLeg(E) {
  const W = mk(E, { live: [S1, SO, ...CARRY] });
  await W.moved();
  const ix = W.eng.store.index, named = [];
  ix.onWholeTouch((why) => named.push(why));
  // c-d: a draft points at it (the ACCOUNT's policy asks review: the row itself carries no policy)
  const ap = await W.eng.setAccountPolicy(A, 'review').catch((e) => ({ threw: String(e && e.message || e) }));
  const dr = await W.eng.propose(drafter(W), A, 'c-d', { text: 'waiting for the owner' });
  const drafted = Object.values(W.eng.store.outbox.live().proposals || {}).filter((q) => q && q.key === `${A}/c-d`).map((q) => q.state);
  // c-p: a person's policy; c-m: a message (its last instant and one unread)
  await W.eng.setPolicy(A, 'c-p', 'review');
  await ix.update(() => { const r = ix.rows()[`${A}/c-m`]; r.lastAt = Date.now(); r.unread = 1; ix.touch(`${A}/c-m`); });
  // c-g: a grants row names it — and the index row carries no copy of it (each field at its birth value): the grants store alone
  const gr = await W.eng.setGrain(A, { kind: 'conversation', convId: 'c-g' }, { access: [{ principal: { kind: 'agent', id: 'c-drafter', name: 'Drafter' }, authority: 'draft' }] }, { by: 'user' });
  await ix.update(() => { const r = ix.rows()[`${A}/c-g`]; for (const k of Object.keys(r)) if (!BIRTH_KEYS.has(k)) delete r[k]; for (const f of ['access', 'watchers', 'reachEntries']) r[f] = []; r.filterId = null; r.policy = null; r.pendingTodoId = null; r.anchor = null; r.lastAt = null; r.unread = 0; r.stats = { hits7d: 0, msgs7d: 0 }; ix.touch(`${A}/c-g`); });
  // the read's MUST 2: every row WALKED first, as a hub's tick walks a new row within seconds (an empty history: walkedAt stamped)
  await W.eng.pass(A, { force: true }).catch(() => {});
  const walked = ['c-1', 'c-other'].every((c) => Number((W.row(c) || {}).walkedAt) > 0);
  await ix.fold(); await ix.journalDurable();   // index.json written whole: the departure below is judged on journal lines alone
  const n0 = named.length, f0 = ix.flushStats();
  W.LIVE.splice(0, W.LIVE.length);   // every conversation departs
  await W.moved();
  await ix.journalDurable();
  const f1 = ix.flushStats();
  const acts = (() => { try { return fs.readFileSync(path.join(W.dir, 'channels', 'index-acts.ndjson'), 'utf8'); } catch { return ''; } })();
  const out = { walked, ap: ap && ap.ok !== false, drafted, dr: dr && (dr.ok === true || !!(dr.proposal && dr.proposal.id)), grant: !!(gr && gr.ok !== false), whole: named.slice(n0), laidOut: f1.full - f0.full,
    bare: ['c-1', 'c-other'].map((c) => W.row(c)), kept: Object.fromEntries(CARRY.map((s) => [s.cid, W.row(s.cid)])), nullLine: acts.includes(`"${A}/c-1":null`) && acts.includes(`"${A}/c-other":null`) };
  W.LIVE.push(S1);   // c-1 comes back: born again
  await W.moved();
  const back = W.row('c-1'), linked = Number(((W.eng.store.adapters.live().adapters || []).find((r) => r.id === A) || {}).linkedAt) || 0;
  out.back = back; out.bornAgain = !!back && !back.unlistedAt && back.readAt === linked;
  W.eng.stop();
  return out;
}
{
  const b = await bareLeg(ENG);
  ok(b.walked && b.bare.every((r) => r === null) && b.nullLine && b.whole.length === 0 && b.laidOut === 0,
    `A3: the two conversations that never carried anything — WALKED first, as a hub walks them — left the index at their departure: one journal line "key":null each, ${b.whole.length} whole touch(es), index.json laid out ${b.laidOut} time(s)`, b);
  ok(b.dr && b.drafted.length >= 1 && Object.values(b.kept).every((r) => !!r && Number(r.unlistedAt) > 0),
    `A3: a row that carries something is MARKED and kept — a draft points at it (${b.drafted.join(', ')}), a person's policy, a grants row, a message`, b.kept);
  ok(b.grant, 'A3: the grants row on c-g was written (the leg\'s premise)', b);
  ok(b.bornAgain, 'A3: a conversation that returns is born again — a fresh row, its read mark the account\'s link instant', b.back);
  const bareAnchor = "          if (rosterBare(rec, k, en)) { store.index.touch(k); delete store.index.rows()[k]; }   // A3: one journal line \"key\":null — born again if it returns\n";
  const MARK = mut(bareAnchor, "          if (false) { }\n", 'every departure a mark (the B-4f57 form)', 'mark-only');
  const mk1 = await bareLeg(MARK);
  ok(mk1.bare.every((r) => !!r && Number(r.unlistedAt) > 0), 'A3 RED CONTROL: the B-4f57 form (every departure a mark) keeps the rows that carried nothing — the leg above would be red', mk1.bare);
  const NO_OUTBOX = mut("    for (const p of Object.values(store.outbox.live().proposals || {})) if (p && (p.key === key || (p.adapterId === rec.id && String(p.convId) === cid))) return false;\n", '', 'the bare test blind to the outbox', 'no-outbox');
  const no1 = await bareLeg(NO_OUTBOX);
  ok(no1.kept['c-d'] === null, 'A3 RED CONTROL: a bare test blind to the outbox removes the row a draft points at — the leg above would be red', no1.kept);
  const NO_WALKED = mut("  const ROSTER_OWN = new Set(['key', 'id', 'adapterId', 'vendorId', 'title', 'kind', 'participants', 'lane', 'readAt', 'createdAt', 'listedAt', 'unlistedAt', 'convCaps', 'named', 'app', 'tracked', 'walkedAt', 'looked', ...Object.keys(ROSTER_BIRTH)]);",
    "  const ROSTER_OWN = new Set(['key', 'id', 'adapterId', 'vendorId', 'title', 'kind', 'participants', 'lane', 'readAt', 'createdAt', 'listedAt', 'unlistedAt', 'convCaps', 'named', 'app', 'tracked', 'looked', ...Object.keys(ROSTER_BIRTH)]);", 'a walked row taken as carrying something', 'no-walked');   // stale-pins: kept — the release's own text, restored in a red copy
  const nw1 = await bareLeg(NO_WALKED);
  ok(nw1.walked && nw1.bare.every((r) => !!r), 'A3 RED CONTROL (the read\'s MUST 2): a bare test that takes the walk\'s own stamp as carried keeps every walked row — the leg above would be red', nw1.bare);
  const NO_GRANTS = mut("        if (CG.resourcesOf(door, base).some((r) => r === base || r.startsWith(`${base}#`))) return false;\n", '', 'the bare test blind to the grants rows', 'no-grants');
  const ng1 = await bareLeg(NO_GRANTS);
  ok(ng1.kept['c-g'] === null, 'A3 RED CONTROL: a bare test blind to the grants rows removes the row a grant names — the leg above would be red', ng1.kept);
  // THE FLICKER: a bare row born since the index's last whole write leaves and is born again with NO whole touch (the law); one whose
  // place index.json still holds is born again through the store's own rule for a re-born key («a row re-born before its old place
  // was rewritten»: a whole touch) — SAID, not judged here: the store's file is lane lg-providers' (A1)
  const flicker = async (foldFirst) => {
    const F = mk(ENG, { live: [] });
    await F.eng.store.index.fold();   // index.json exists: an act rides the journal (a missing index makes every act whole)
    F.LIVE.push(S1); await F.moved();
    if (foldFirst) await F.eng.store.index.fold();
    const fn = []; F.eng.store.index.onWholeTouch((why) => fn.push(why));
    F.LIVE.splice(0, 1); await F.moved();
    const gone = F.row('c-1') === null;
    F.LIVE.push(S1); await F.moved();
    const back = !!F.row('c-1');
    F.eng.stop();
    return { gone, back, whole: fn };
  };
  const young = await flicker(false), old = await flicker(true);
  ok(young.gone && young.back && young.whole.length === 0, `A3: a flicker of a bare row born since the last whole write — removed, born again, ${young.whole.length} whole touch(es)`, young);
  console.log(`   (said) a flicker of a bare row index.json holds: removed (${old.gone}), born again (${old.back}) — ${old.whole.length} whole touch(es) at the rebirth${old.whole.length ? ` (${old.whole.join(' | ')})` : ''}: the store's rule for a re-born key, named to lane lg-providers (A1)`);
}

console.log('\n§8 the read\'s two other MUSTs: a channel family not read keeps every row; a walk in flight never makes a removed row again');
{
  // MUST 1: the outbox HELD (its drafts unseen) while a pass is in flight — the door's pause asked before it: every row is MARKED
  const heldLeg = async (E) => {
    const W = mk(E, { live: [S1] }); await W.moved();
    const st = W.eng.store, h0 = st.heldOf;
    W.LIVE.splice(0, 1);
    const run = W.eng.rosterPass();   // the pass has read the roster in this call (its listing reads it before its first await)
    st.heldOf = (names) => (Array.isArray(names) && names.includes('outbox.json') ? ['outbox.json'] : h0.call(st, names));
    await run;
    st.heldOf = h0;
    const r = W.row('c-1'); W.eng.stop(); return r;
  };
  const hr = await heldLeg(ENG);
  ok(!!hr && Number(hr.unlistedAt) > 0, 'MUST 1: while a channel family is held (the outbox: a draft it holds is unseen) a departing bare row is MARKED, never removed', hr);
  const NO_HELD = mut("    if (indexHeld()) return false;   // the read's MUST 1: a channel family not read (outbox.json above all — its drafts unseen) keeps every row\n", '', 'the bare test blind to a held family', 'no-held');
  const hrr = await heldLeg(NO_HELD);
  ok(hrr === null, 'RED CONTROL: a bare test blind to a held outbox removes the row a draft it cannot see may point at', hrr);
  // MUST 3: the row's first walk in flight (its index update not yet run) when the roster removes it: the walk never makes it again
  const raceLeg = async (E) => {
    const W = mk(E, { live: [S1] }); await W.moved();
    const ix = W.eng.store.index, upd = ix.update;
    let fired = false;
    ix.update = function (fn, o) {
      if (!fired && /en\.walkedAt = now\(\)/.test(String(fn))) {   // ingest's own update (it stamps the walk) — the conversation departs first
        fired = true;
        return (async () => { W.LIVE.splice(0, W.LIVE.length); await W.eng.rosterPass(); return upd.call(ix, fn, o); })();
      }
      return upd.call(ix, fn, o);
    };
    await W.eng.pass(A, { force: true }).catch(() => {});
    ix.update = upd;
    const r = W.row('c-1'); W.eng.stop(); return { fired, r };
  };
  const rc = await raceLeg(ENG);
  ok(rc.fired && rc.r === null, 'MUST 3: a walk in flight when the roster removed the bare row never makes it again (no row without a listing, polled for ever)', rc);
  const CREATES = mut("      const en = store.index.entry(rec.id, convId, rosterListed(rec) ? { create: false } : {});\n      if (!en) { rowGone = true; return; }\n",
    "      const en = store.index.entry(rec.id, convId);\n", 'the walk creates on first touch for every account', 'walk-creates');   // stale-pins: kept — the release's own text, restored in a red copy
  // r6874 (5): A GRANTS ROW THAT CANNOT BE READ (its door's rows judged unreadable — the file itself readable) keeps every row: marked
  const unreadLeg = async (E) => {
    const dir = path.join(ROOT, `e-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'grants.json'), JSON.stringify({ v: 1, rows: [{ door: 'channel-reach', resource: `conversation:${A}/c-zz`, to: null }], syncVersion: 0 }));
    const W = mk(E, { live: [S1], dataDir: dir }); await W.moved();
    const had = !!W.row('c-1');
    W.LIVE.splice(0, 1); await W.moved();
    const r = W.row('c-1'); W.eng.stop(); return { had, r };
  };
  const ur = await unreadLeg(ENG);
  ok(ur.had && !!ur.r && Number(ur.r.unlistedAt) > 0, 'r6874 (5): a grants row that cannot be read (its door judged unreadable) keeps a departing bare row — marked, never removed', ur.r);
  const NO_UNREAD = mut("        if (CG.rowOf(door, base).unreadable) return false;\n", '', 'the bare test blind to an unreadable grants row', 'no-unread');
  const urr = await unreadLeg(NO_UNREAD);
  ok(urr.had && urr.r === null, 'RED CONTROL: a bare test blind to an unreadable grants row removes the row a grant it cannot read may name', urr.r);
  const rcr = await raceLeg(CREATES);
  ok(rcr.fired && !!rcr.r && !rcr.r.listedAt, 'RED CONTROL: a walk that creates on first touch makes the removed row again — with no listedAt, no departure or walk ever takes it', rcr);
}

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 18 })) ok(c.pass, c.name, c.detail);
report();
