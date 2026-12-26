#!/usr/bin/env node
// test-decision-attention — FAST (lane decision-attention, D2 of docs/design-decision-api.zh.md §2.3 / §2.4; in-process,
// ZERO vendor calls). The REAL channels engine (a fake 'im' account, six conversations — two handed to an agent, i.e.
// FACT-tagged) + D1's REAL decision engine (src/server/decision-engine.js) over a FAKE fetch (OpenAI dialect):
//   ① THE SCAN: the first read answers before any judgment (0 calls when it returns — the scale law), then the 4
//     untagged rows ⇒ 4 calls, ONE record each with all 8 rubric questions (D1's probe 2026-10-12), ≤ 3 in flight;
//   ② THE CANDIDATE-SET CENSUS: no request ever names a fact-tagged row (the facts are free and stronger);
//   ③ THE VERDICT PATCHED IN: one partial broadcast per row the judge put over the threshold; the row's `judged`
//     {p, clauses, threshold}; statusTag 'judged'; the first read's attention list carries it; a row below is untagged;
//   ④ THE MEMO: a re-read makes NO call; a restart of both engines on the same data dir makes NO call and keeps the tags;
//   ⑤ THE LABELS: "not" drops the tag at once and is a labeled example in data/decision-examples.json (0600, newest
//     first); the next scan carries it and judges the other rows again (the examples hash is in the memo key);
//     "needs" tags a row the judge put below; a bad label / an unknown row is refused by name;
//   ⑥ NEVER JUDGE: the account's field ⇒ its tags gone and 0 calls; cleared ⇒ back;
//   ⑦ THE SWITCH: the attention feature off ⇒ 0 calls, `judging` false;
//   ⑧ THE DRAFT: the catalogue (20 questions) asked of each labeled example, PROPOSED lines (applied: false); again ⇒ memo;
//   ⑨ CONTROL (scripts/mutant-copy.mjs): the scan's candidate rule bypassed in a scratch copy ⇒ the census of ② is RED; a row handed over
//     while it waits in the queue, placed; and the scene ① stood on till r17872 (the judge begun before the hand-overs), five calls for four.
// (② first caught a real race: a row queued by a read BEFORE its hand-over was judged — each call re-asks the row as it is now.)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { createFakeJudge, createDecisionEngine, createWaits, createFactsWorld } from './lib/attention-facts-world.mjs';   // B-0f37 (主开发 r5208): this suite's harness, shared once

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const DE = require(path.join(REPO, 'src/server/decision-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const REC = require(path.join(REPO, 'src/channel-record.js'));
const FO = require(path.join(REPO, 'src/channel-focus.js'));
const M = require(path.join(REPO, 'src/decision-model.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = { log() { }, warn() { }, error() { } };
const ROOT = scratch('decision-attention');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
let clock = Date.now();
const now = () => clock;
// ── the fake provider (OpenAI dialect): a record whose own part says URGENT needs you (0.86) — scripts/lib/attention-facts-world.mjs
// (B-0f37, 主开发 r5208: shared once with scripts/test-attention-facts.mjs); `J` holds its state: the calls, the holds
const J = createFakeJudge({ sleep });
const got = J.got, recordPart = J.recordPart, fakeFetch = J.fetch;

// ── the world: six conversations of one account, the newest message from Ada inside the hour ──
const TITLES = ['Invoice URGENT', 'Handed one', 'Lunch plans', 'Handed two URGENT', 'Contract URGENT', 'Newsletter'];
const FACT = ['c1', 'c3'];
function worldModule(W) {
  return {
    kind: 'im',
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', olderHistory: 'page', budget: { unit: 'request', default: 100000, settingKey: null, metered: true } },
    create(record) {
      const rec = (id, m) => REC.makeRecord({ adapterId: record.id, convId: id, vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: [], threadKey: id, raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { return { conversations: [...W.values()].map((x) => REC.makeConversation({ id: x.id, title: x.title, kind: 'group', lastAt: x.recs[x.recs.length - 1].at })), cursor: null, complete: true }; },
        async convCaps() { return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(id) { const x = W.get(id); return { records: x.recs.map((m) => rec(id, m)), anchor: x.recs[x.recs.length - 1].vendorId, reachedAnchor: true, complete: true }; },
        async older() { return { records: [], exhausted: true }; },
      };
    },
  };
}
const world = () => new Map(TITLES.map((title, i) => [`c${i}`, { id: `c${i}`, title, recs: [0, 1].map((k) => ({ vendorId: `c${i}-m${k}`, at: clock - (i + 2) * 60e3 + k * 1000, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: k ? `${title}: can you look at this today?` : 'earlier line' })) }]));
const settings = { 'decision.attentionBlock': 'Invoices and contracts matter to me.' };
let plug = { enabled: true, config: { attention: true } };
const decisionEngine = createDecisionEngine({ REPO, fetch: fakeFetch, now, quiet, plug: () => plug });   // the shared harness (B-0f37)
/** `begun` (a wait on a fact): the pass's own broadcast queues its rows and the judge begins KICK_MS later; the hand-overs land behind that fact.
 *  Without it the world is formed with the judge's switch OFF, as ⑩'s content world is (r5012): on the hosted runner the two hand-overs took longer
 *  than those 200 ms, a row still to be handed over was judged, and ①'s wait for exactly four calls stood 120 s before five (red there twice, 主开发 r17872) */
async function engines(name, W, engineMod = ENG, fresh = true, { begun = null } = {}) {
  const dataDir = path.join(ROOT, name);
  if (fresh) {
    fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'im', kind: 'im', label: 'Team chat', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: true, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null }] }));
  }
  const registry = CH.createChannelRegistry();
  registry.register(worldModule(W));
  const events = [];
  const decision = decisionEngine(dataDir);
  const eng = engineMod.create({ dataDir, registry, env: {}, now, broadcast: (m) => events.push(m), serverSetting: (k) => settings[k], liveSessions: () => [], deliver: null, log: quiet, decisionEngine: decision });
  if (fresh) {
    const was = plug;
    if (!begun) plug = { ...was, config: { ...was.config, attention: false } };
    try {
      await eng.pass('im', { force: true });
      if (begun) await begun(eng);
      for (const id of FACT) { const r = await eng.setAssignment('im', id, { principal: { kind: 'agent', id: `cid-${id}`, name: `Agent ${id}` }, mode: 'all' }); if (!r.ok) console.log('    setAssignment', JSON.stringify(r)); }
    } finally { plug = was; }
  }
  return { eng, events, dataDir, decision };
}
// THE WAIT ON THE FACT (r4310: the product's own idle(), a generous bound whose expiry fails by a NAMED HARNESS line) — the shared harness
const { until, idle } = createWaits({ ok, sleep });
const rowOf = (d, id) => (d.conversations || []).find((c) => c.key === `im/${id}`);
const tagOf = (d, id) => { const r = rowOf(d, id); return r ? FO.statusTag(r, clock) : undefined; };
const factNamed = (bodies) => bodies.filter((g) => ['Handed one', 'Handed two'].some((t) => String(g.body.input).includes(t)));

console.log('① the scan: the first read never waits; 4 untagged rows ⇒ 4 calls of one record each, ≤ 3 in flight');
const W = world();
const A = await engines('main', W);
A.events.length = 0;
let openLast = null; J.holdAt = got.length + 4; J.holdP = new Promise((r) => { openLast = r; });   // r2988: the LAST row's call held
const t0 = Date.now();
const d0 = A.eng.digest();
const firstMs = Date.now() - t0;
ok(got.length === 0 && (d0.conversations || []).length === 6 && d0.judging === true, `the first read answered with all 6 rows BEFORE any judgment (0 calls at its return, ${firstMs} ms) and says judging: true`, { got: got.length, n: (d0.conversations || []).length, judging: d0.judging });
ok(FACT.every((id) => (tagOf(d0, id) || {}).code === 'assigned'), 'FIXTURE: the two handed-over rows wear the FACT tag (assigned)');
// r2988 (one UTC sighting in a whole gate, green alone): the poll in 1 ms sleeps had to land inside the last call's 40 ms flight, and
// a loaded run's timers overshot it. The call is HELD now: the wait is on its state (bounded), and the reads' effect is read from
// the queue's own size, at once
await until(() => got.length === 4 && J.inflight > 0, 'the LAST row\'s call is in flight, HELD');   // r4310: on the fact, a named expiry
const midFlight = got.length === 4 && J.inflight > 0;
A.eng.digest(); A.eng.digest();   // reads while the LAST row's call is in flight (dequeued, no verdict yet)
const queuedAfter = A.eng.attention.status().queued;
J.holdP = null; openLast();
ok(await idle(A.eng), 'the queue drains');
ok(midFlight && queuedAfter === 0 && got.length === 4, `two reads while a row's call is in flight queue it NOT again — one call per row (${got.length} calls, ${queuedAfter} queued by the reads; the heavy leg's reload caught the double call)`);
ok(got.length === 4 && got.every((g) => g.body.questions.length === 8 && (String(g.body.input).match(/\[record\]/g) || []).length === 1 && /\/v1\/decisions$/.test(g.url)), 'exactly 4 calls — ONE record each, every one of the 8 rubric questions (needs_now + 7 clauses) in that call', got.map((g) => [g.body.questions.length, (String(g.body.input).match(/\[record\]/g) || []).length]));
ok(J.maxIn === 3, `the queue keeps ≤ 3 calls in flight (measured ${J.maxIn})`);
ok(got.every((g) => /^\n\n\[record\]\nfacts: addressed: no mention of the reader; kind: a group; 0 messages since the reader last read, \d+ min ago\ntitle: /.test(recordPart(g.body.input))) && A.eng.attention.status().scans === 1, 'lane decision-attention-facts: each record opens with its facts line (the backlog of a first walk is read by construction: 0 since the read line); the scan\'s facts built ONCE for the 4 rows', recordPart(got[0].body.input).slice(0, 200));
ok(got.every((g) => String(g.body.input).includes('Invoices and contracts matter to me.') && String(g.body.input).includes('Rubric v2') && !g.raw.includes('SECRET') && g.auth === 'Bearer sk-dummy-SECRET-123456'), 'each input carries the rubric v2 and the person\'s block as written; the key rides the header only, never the body');

console.log('①b r4310 THE WAIT IS ON THE FACT: a drain that outlasts any guess is waited for, and the wait\'s own bound fails by its name');
{
  const S = await engines('settle', world());   // run right after ①: the judge is on and the scan's calls are this world's own
  const n0 = got.length;
  // the scan's FIRST call HELD (its number counted from here, whatever this late world's scan holds): while it is held the drain
  // cannot be idle — the drain outlasts any guess; the wait below is on the hold's OWN fact (the fake vendor sits on it)
  let open1 = null; J.holdAt = n0 + 1; J.holdP = new Promise((r) => { open1 = r; });
  S.eng.digest();
  const w = idle(S.eng, { say: () => { } });
  await until(() => J.heldNow, 'the held call sits on its hold');
  const at = () => new Promise((r) => setImmediate(() => r('pending')));
  const whileHeld = await Promise.race([w.then(() => 'settled'), at()]);
  // the OLD shape, run while the call is held: a fixed count of polls that returns QUIETLY at its end (its count cut to one — the
  // same shape, its fault placed by the hold, never by a clock)
  const oldShape = async (eng) => { for (let i = 0; i < 1; i++) { await sleep(20); if (eng.attention.idle()) return true; } return false; };
  const oldEnded = await oldShape(S.eng), busyAtOldEnd = !S.eng.attention.idle();
  // THE BOUND's EXPIRY is NAMED: a second wait with a short bound, the call still held — it fails by its harness line
  const said = [];
  const expired = await idle(S.eng, { boundMs: 200, say: (c, n) => said.push({ c, n }) });
  J.holdP = null; open1();
  const settled = await w;
  ok(whileHeld === 'pending' && settled === true && got.length > n0 && !J.heldNow && S.eng.attention.idle(), '①b the wait on the fact holds while a call is HELD (the drain outlasts any guess) and ends when the drain does: the hold released, the queue idle', { whileHeld, settled, calls: got.length - n0 });
  ok(oldEnded === false && busyAtOldEnd, '①b RED CONTROL (the old shape: a fixed count of polls, quiet at its end): with the call HELD it ENDS while the drain is still busy — the next leg would read a half-done drain', { oldEnded, busyAtOldEnd });
  ok(expired === false && said.length === 1 && said[0].c === false && /^HARNESS \(r4310\): the attention queue settles \(still \d+ queued, \d+ in flight\) — not within 0 s/.test(said[0].n), '①b the wait\'s own bound, when it expires, FAILS BY ITS NAMED HARNESS LINE (never a quiet return)', said);
  got.splice(n0);   // the block's own calls given back: every later leg reads the calls it always read
}

console.log('② the candidate-set census: a fact-tagged row is never sent, not once');
ok(factNamed(got).length === 0, 'CENSUS: no request body names a fact-tagged row', factNamed(got).map((g) => recordPart(g.body.input).slice(0, 80)));

console.log('③ the verdict is patched in');
const partialKeys = A.events.filter((e) => e.type === 'channels-updated' && e.partial).flatMap((e) => e.changedKeys);
ok(partialKeys.slice().sort().join() === 'im/c0,im/c4', 'ONE partial broadcast per row the judge put over the threshold (c0, c4) — none for the rows below it', partialKeys);
const d1 = A.eng.digest();
const j0 = rowOf(d1, 'c0').judged, t0g = tagOf(d1, 'c0');
ok(t0g && t0g.code === 'judged' && t0g.p === 0.86 && j0.threshold === 0.7 && j0.clauses.join() === 'asks_me,deadline_money' && j0.rubricV === 2, 'the row carries judged {p 0.86, clauses asks_me + deadline_money, threshold 0.70} and statusTag says judged', { j0, t0g });
ok(tagOf(d1, 'c2') === null && tagOf(d1, 'c5') === null && (tagOf(d1, 'c4') || {}).code === 'judged', 'a row judged 0.22 stays untagged; Contract URGENT is judged');
ok(d1.attention.total === 4, `the first read's attention list = the 2 facts + the 2 judged rows (${d1.attention.total})`);
settings['decision.threshold'] = 0.9;
ok(tagOf(A.eng.digest(), 'c0') === null, 'the threshold setting at 0.90 takes the 0.86 row off (the row applies the CURRENT setting)');
delete settings['decision.threshold'];

console.log('④ the memo: a re-read and a restart never re-bill');
let n = got.length;
for (let i = 0; i < 3; i++) A.eng.digest();
await idle(A.eng);
ok(got.length === n, `three re-reads ⇒ 0 new calls (${got.length - n})`);
A.eng.store.index.flush();
const B = await engines('main', W, ENG, false);
const dB = B.eng.digest();
await idle(B.eng);
const dB2 = B.eng.digest();
ok(got.length === n && (tagOf(dB2, 'c0') || {}).code === 'judged' && (tagOf(dB2, 'c4') || {}).code === 'judged', `a restart of both engines on the same data dir ⇒ 0 calls (D1's memo on disk), the judged rows back after the first read (${got.length - n} calls)`, { first: tagOf(dB, 'c0'), after: tagOf(dB2, 'c0') });

console.log('⑤ the labels: a labeled example; "not" drops the tag at once; the next scan carries it');
const lastAt0 = rowOf(dB2, 'c0').lastAt;
B.events.length = 0;
const lb = await B.eng.labelJudged('im/c0', lastAt0, 'not');   // S-channels: answered once the example is on disk
const dL = B.eng.digest();
const exFile = path.join(B.dataDir, 'decision-examples.json');
const ex = JSON.parse(fs.readFileSync(exFile, 'utf8')).examples;
ok(lb.ok && tagOf(dL, 'c0') === null && B.events.some((e) => e.partial && e.changedKeys.includes('im/c0')), '"not" drops the tag at once (one partial broadcast of the row)', lb);
ok((fs.statSync(exFile).mode & 0o777) === 0o600 && ex.length === 1 && ex[0].key === 'im/c0' && ex[0].verdict === 'not' && ex[0].lastAt === lastAt0 && ex[0].snippet.startsWith('Invoice URGENT') && ex[0].clauses.join() === 'asks_me,deadline_money', 'data/decision-examples.json (0600): {key, lastAt, snippet ≤ 200, verdict, clauses, at}', ex[0]);
n = got.length;
await idle(B.eng);
const again = got.slice(n);
ok(again.length === 3 && again.every((g) => String(g.body.input).includes('→ not') && !recordPart(g.body.input).includes('Invoice URGENT')) && factNamed(again).length === 0, 'the examples hash moved the memo keys: the 3 other untagged rows are judged again, each input carrying the example (→ not); the labeled row and the facts are not sent', again.map((g) => recordPart(g.body.input).slice(0, 60)));
const lastAt2 = rowOf(dL, 'c2').lastAt;
const ln = await B.eng.labelJudged('im/c2', lastAt2, 'needs');
const dN = B.eng.digest();
ok(ln.ok && (tagOf(dN, 'c2') || {}).code === 'judged' && tagOf(dN, 'c2').source === 'you' && JSON.parse(fs.readFileSync(exFile, 'utf8')).examples[0].key === 'im/c2', '"needs" on a row the judge put at 0.22 tags it (source you) and is the NEWEST example');
ok((await B.eng.labelJudged('im/c2', lastAt2, 'maybe')).code === 'bad-request' && (await B.eng.labelJudged('im/nope', 1, 'not')).code === 'not-found', 'a label other than needs / not, and an unknown row, are refused by name');
await idle(B.eng);

console.log('⑥ never judge this account');
n = got.length;
const nj = await B.eng.setJudge('im', 'never');
const dV = B.eng.digest();
await B.eng.labelJudged('im/c5', rowOf(dV, 'c5').lastAt, 'not');   // the examples move — a judged account would be judged again
B.eng.digest();
await idle(B.eng);
ok(nj.ok && dV.adapters[0].judge === 'never' && (tagOf(dV, 'c4') === null) && tagOf(dV, 'c2') === null && got.length === n, '"never judge": the account\'s tags are gone (its label too) and NO call is made for its rows, even after the examples moved', { judge: dV.adapters[0].judge, c4: tagOf(dV, 'c4'), calls: got.length - n });
ok((await B.eng.setJudge('im', 'sometimes')).code === 'bad-request' && (await B.eng.setJudge('nope', 'never')).code === 'not-found', 'judge is never | null; an unknown account is not-found');
await B.eng.setJudge('im', null);
B.eng.digest();
await idle(B.eng);
ok(B.eng.digest().adapters[0].judge === null && (tagOf(B.eng.digest(), 'c2') || {}).code === 'judged' && got.length > n, 'cleared: the label is back and the rows are judged again');

console.log('⑦ the attention switch off ⇒ nothing is judged');
plug = { enabled: true, config: { attention: false } };
n = got.length;
await B.eng.labelJudged('im/c4', rowOf(B.eng.digest(), 'c4').lastAt, 'needs');
const dOff = B.eng.digest();
await idle(B.eng);
ok(dOff.judging === false && got.length === n && B.eng.attention.status().on === false, 'the feature off: judging false, 0 calls', { judging: dOff.judging, calls: got.length - n });
plug = { enabled: true, config: { attention: true } };

console.log('⑧ "Draft from my recent decisions"');
n = got.length;
const dr = await B.eng.attention.draft();
const drCalls = got.slice(n);
ok(dr.ok && dr.applied === false && dr.read === 4 && dr.calls === 4 && drCalls.length === 4 && drCalls.every((g) => g.body.questions.length === 20) && dr.lines.length >= 1 && dr.lines.some((l) => l.name === 'money') && typeof dr.text === 'string' && dr.text.length > 0, 'the 20 catalogue questions asked of each of the 4 labeled examples (one call each) ⇒ PROPOSED lines, never applied', { ok: dr.ok, read: dr.read, calls: dr.calls, lines: dr.lines });
n = got.length;
const dr2 = await B.eng.attention.draft();
ok(dr2.ok && dr2.calls === 0 && got.length === n && dr2.text === dr.text, 'pressed again ⇒ the memo answers, 0 calls, the same proposal');
const Cdir = path.join(ROOT, 'onelabel');
fs.mkdirSync(Cdir, { recursive: true });
fs.writeFileSync(path.join(Cdir, 'decision-examples.json'), JSON.stringify({ v: 1, examples: [M.exampleOf({ key: 'im/x', lastAt: 1, title: 'x' }, 'needs')] }));
const lone = require(path.join(REPO, 'src/server/channels-attention.js')).create({ dataDir: Cdir, decision: decisionEngine(Cdir), now, log: quiet, accountsSaid: () => new Map([['im', 0]]) });   // (its one account may be judged)
const dr3 = await lone.draft();
ok(!dr3.ok && dr3.why === 'need-both-labels' && dr3.read === 1, 'one kind of label only ⇒ nothing proposed, the reason named (and no call)');

console.log('⑨ CONTROL: the candidate filter bypassed in a scratch copy ⇒ the census is red');
const MUT = mutantCopies('decision-attention', REPO);
const attSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-attention.js'), 'utf8');
const anchor = "const FO = require('../channel-focus.js');";
ok(attSrc.includes(anchor) && (attSrc.match(/FO\.judgeCandidate\(/g) || []).length === 2, 'ANCHOR: the scan asks judgeCandidate twice — as it queues a row and again right before its call');
const attMut = MUT.write('src/server/channels-attention.js', editAnchor(attSrc, anchor, "const FO = { ...require('../channel-focus.js'), judgeCandidate: () => true };", "src/server/channels-attention.js"), 'no-filter');
const engSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const engMut = MUT.load('src/server/channels-engine.js', editAnchor(engSrc, "require('./channels-attention.js')", `require(${JSON.stringify(attMut)})`, "src/server/channels-engine.js"), 'mut-attention');
n = got.length;
const C = await engines('control', world(), engMut);
C.eng.digest();
await idle(C.eng);
ok(factNamed(got.slice(n)).length >= 1, `CONTROL: with the filter bypassed the fact-tagged rows ARE sent (${factNamed(got.slice(n)).length}) — leg ② would be red`);
const anchor2 = "const v = typeof viewNow === 'function' ? viewNow(queued.key) : queued;";
ok(attSrc.includes(anchor2), 'ANCHOR: each call reads the row as it is now');
const attMut2 = MUT.write('src/server/channels-attention.js', editAnchor(editAnchor(attSrc, anchor2, 'const v = queued;', "src/server/channels-attention.js"), "stands: () => judged(typeof viewNow === 'function' ? viewNow(v.key) : v)", 'stands: null', "src/server/channels-attention.js"), 'stale-row');   // both looks at the row left out: the one before the call and the engine's own behind the booking (r17896)
const engMut2 = MUT.load('src/server/channels-engine.js', editAnchor(engSrc, "require('./channels-attention.js')", `require(${JSON.stringify(attMut2)})`, "src/server/channels-engine.js"), 'mut-stale');
// THE HAND-OVER MEETS A JUDGE THAT HAS BEGUN, PLACED (r17872): the vendor holds the judge's three calls, the three other rows wait in the queue,
// then the two hand-overs land and the hold opens. Which rows wait is the world's order: the handed ones last and oldest, or as they stand in ①
const handedLast = () => { const w = world(); for (const id of FACT) { const x = w.get(id); w.delete(id); for (const r of x.recs) r.at -= 15 * 60e3; w.set(id, x); } return w; };
async function handedMeanwhile(name, W, mod) {
  let open = null, placed = false; const n0 = got.length;
  J.holdAll = new Promise((r) => { open = r; });
  let E = null;
  try {
    E = await engines(name, W, mod, true, { begun: async (eng) => { placed = await until(() => { const st = eng.attention.status(); return J.heldCount === 3 && st.inFlight === 3 && st.queued === 3; },
      () => { const st = eng.attention.status(); return `${name}: three calls held at the vendor, three rows waiting (${J.heldCount} held, ${st.inFlight} in flight, ${st.queued} queued)`; }); } });
  } finally { J.holdAll = null; open(); }
  E.eng.digest();
  await idle(E.eng);
  return { placed, calls: got.length - n0, handed: factNamed(got.splice(n0)).length };   // its calls given back: every later leg reads its own
}
const late = await handedMeanwhile('handed-late', handedLast(), ENG), stale = await handedMeanwhile('control-stale', handedLast(), engMut2), first = await handedMeanwhile('judge-first', world(), ENG);
ok(late.placed && late.calls === 4 && late.handed === 0, "a row handed over while it waits in the queue is never sent: each call asks the row as it is now (4 calls, none names a handed row)", late);
ok(stale.placed && stale.calls === 6 && stale.handed === 2, `CONTROL: judging the QUEUED snapshot (no re-read before the call) sends the rows handed over after they were queued (${stale.handed}) — the race leg ② caught`, stale);
ok(first.placed && first.calls === 5 && first.handed === 1, "RED (the scene ① stood on till r17872: the judge begins, then the rows are handed over): FIVE calls, one of them for a row handed over after its call went out", first);
// r2988: the RED of ①'s in-flight leg, made by a HELD promise (never by load): the scan with the in-flight guard removed in a copy —
// the last row's call held, two reads queue that very row again (the queue's own size, read at once)
const anchor3 = 'queue.has(v.key) || flying.has(v.key) ||';
const attMut3 = MUT.write('src/server/channels-attention.js', editAnchor(attSrc, anchor3, 'queue.has(v.key) ||', "src/server/channels-attention.js"), 'no-flying');
const engMut3 = MUT.load('src/server/channels-engine.js', editAnchor(engSrc, "require('./channels-attention.js')", `require(${JSON.stringify(attMut3)})`, "src/server/channels-engine.js"), 'mut-flying');
{
  const C3 = await engines('control-flying', world(), engMut3);
  let open3 = null; J.holdAt = got.length + 4; J.holdP = new Promise((r) => { open3 = r; });
  const g0 = got.length;
  C3.eng.digest();
  await until(() => got.length === g0 + 4 && J.inflight > 0, 'the last row\'s call is in flight, HELD (the guard removed)');   // r4310
  const held3 = got.length === g0 + 4 && J.inflight > 0;
  C3.eng.digest(); C3.eng.digest();
  const queued3 = C3.eng.attention.status().queued;
  J.holdP = null; open3();
  await idle(C3.eng);
  ok(held3 && queued3 >= 1, `RED CONTROL (r2988: the in-flight guard removed, in a copy): with the last row's call HELD, two reads queue it AGAIN (${queued3} queued) — ①'s leg would read it`, { held3, queued3 });
}
for (const x of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 4 })) ok(x.pass, 'tree: ' + x.name + (x.pass ? '' : ' — ' + x.detail));

console.log('⑩ THE FACTS LINE through the REAL engine (lane decision-attention-facts): @ / reply / DM / unread since the read line / one mail in 2 inboxes / an automated sender / mail trimmed — never a name');
{
  // the world: a chat account (the owner = me1) + TWO mail accounts (caps.glyph 'mail') that both got the same notice 19 min apart
  // the world: a chat account (the owner = me1) + TWO mail accounts (caps.glyph 'mail') that both got the same notice 19 min apart —
  // its fixtures, tables and factsWorld are the shared harness's (scripts/lib/attention-facts-world.mjs, B-0f37 r5208)
  const { CHAT, TITLES10, factsOf, factsTable, exactOnce, asksOf, asksExact, missingLine, factsWorld } = createFactsWorld({ REPO, ROOT, T0: clock, J, now, quiet, settings, setPlug: (p) => { plug = p; }, decisionEngine, until, idle });
  // r5012 (主开发) — THE COUNT IS EXACT, OVER EACH WORLD's WHOLE LIFE (the thing counted is the paid judge's calls, and the judge's
  // ASKS: a memo answer is an ask too — a row asked twice with unchanged facts costs no call, so the asks are counted beside the calls).
  // Each world is fresh (its own data folder and decision engine), so every call after n0, taken BEFORE its first pass, is its own.
  // Each pass's own broadcast queues its rows (channels-engine notify → digest with keys → attention.note) and the drain's kick
  // (KICK_MS) judges them whenever it fires: on a loaded machine before the leg's own digest — the sighting at 35992274a (the UTC
  // zone): 7 rows judged, 4 counted, because the release took its count base after the passes and the mark. TWO PLACED WORLDS:
  //   · THE CONTENT WORLD: the attention switch (the plugin's own setting) is OFF while the passes and the mark land, ON for the
  //     leg's digest — nothing is queued before it, so every row is judged in ONE scan over the whole index (the facts lines read)
  //   · THE EARLY WORLD (the sighting's road, every run): the vendor holds every call while `holdAll` stands; the leg waits on the
  //     FACT that the chat pass's four rows are queued and its first calls sit on the hold; the hold opens after the leg's digest.
  //     Its scan began before the mail passes landed; its late rows' facts lines are read by scripts/test-attention-facts.mjs (B-0f37's
  //     cure: each row judged with the facts of its own moment); its COUNT is read here, and the release's count base, red.
  // WHICH ROW MAY BE ASKED TWICE, AND WHY: only Ops room — the mark moves its read line, so its facts truly change between two asks.
  // In both worlds it is asked ONCE, after the mark (the content world asks nothing before it; the early world holds the three chat
  // rows ahead of it, and the drain asks a row as it is now): each world's exact count is 7 asks, 7 calls, each row once.
  const W = await factsWorld(ENG, 'facts');
  const eng = W.eng, dataDir = W.dataDir, mine = W.mine, T = W.T, F = T.F;
  const judged7 = exactOnce(T, mine) && asksExact(W.asks) && T.missing.length === 0;
  ok(W.placed && exactOnce(T, mine) && asksExact(W.asks), `THE COUNT, EXACT over the content world (r5012): ${TITLES10.length} asks, ${TITLES10.length} calls, each row judged exactly ONCE — nothing queued before the leg's digest; Ops room the one row whose facts change at the mark, asked once, after it (${mine.length} calls; asks ${JSON.stringify(W.asks)})`, T.counts);
  ok(T.missing.length === 0, `every row of the world judged — ${missingLine(T)}`);
  ok(mine.length > 0 && mine.every((g) => factsOf(g) !== null && recordPart(g.body.input).startsWith('\n\n[record]\nfacts: ')), `each record's FIRST line is its facts line (${mine.length} calls)`, mine.map((g) => recordPart(g.body.input).slice(0, 90)));
  {
    const E = await factsWorld(ENG, 'facts-early', { early: true });
    ok(E.placed && exactOnce(E.T, E.mine) && asksExact(E.asks), `THE COUNT, EXACT over the EARLY world (the sighting's road, placed): ${TITLES10.length} asks, ${TITLES10.length} calls, each row once — the chat pass's three rows judged on the drain's own kick (held), Ops room behind them, asked once after the mark (${E.mine.length} calls; asks ${JSON.stringify(E.asks)})`, E.T.counts);
    ok(E.afterBase < TITLES10.length, `RED (the release's count base, after the passes and the mark, in the early world): it counts ${E.afterBase} of the world's ${E.mine.length} calls — the held chat calls are outside it, EVERY run`, { afterBase: E.afterBase, all: E.mine.length });
  }
  const notices = TITLES10.filter((t) => /Action Required/.test(t)).map((t) => T.last(t)).filter(Boolean);
  ok(/^addressed: no mention of the reader; kind: a group; .*20 messages since the reader last read, 3\d min ago$/.test(F['Ops room']), '"Ops room": no mention, a group, 20 messages since the read line (markRead at line 9)', F['Ops room'] || missingLine(T));
  ok(F.Launch.startsWith('addressed: @-mentioned the reader; kind: a group') && F.Review.startsWith('addressed: a reply to the reader\'s message; kind: a group; the reader last spoke here 20 min ago') && F['Ada K'].startsWith('addressed: a direct message; kind: a direct message'), 'an @ of the owner (the at-you rule\'s predicate), a reply to the owner\'s message (+ when they last spoke), a direct message', T.missing.length ? missingLine(T) : F);
  ok(notices.length === 2 && notices.every((g) => factsOf(g).includes('kind: an email thread') && factsOf(g).includes('the same message reached 2 of the reader\'s inboxes')) && notices.filter((g) => factsOf(g).includes('an automated or bulk sender (notification)')).length === 1, 'the notice in BOTH mail accounts (19 min apart, one subject with "Re:"): "the same message reached 2 of the reader\'s inboxes"; the copy whose newest message carries the automated fact says it', T.missing.length ? missingLine(T) : notices.map(factsOf));
  // THE NEVER-CLAUSES (r5012): read only when the product could have acted — the seven rows judged; else each says it was NOT READ
  const NOT_READ = (what) => ok(false, `NOT READ: ${what} — the ${TITLES10.length} rows were not all judged once (${missingLine(T)}; ${mine.length} calls)`);
  const lic = T.last('Re: licensing'), opsCall = T.last('Ops room');
  if (judged7) ok(notices.every((g) => recordPart(g.body.input).includes('You are receiving this') && !recordPart(g.body.input).includes('©') && !recordPart(g.body.input).includes('Unsubscribe')) && !recordPart(lic.body.input).includes('QUOTED-TAIL') && !/wrote:|Partnerships/.test(recordPart(lic.body.input)), 'mail bodies are trimmed before the cut: the notice\'s footer, the thread\'s signature and quoted tail never ride');
  else NOT_READ('the mail bodies carry no footer, signature or quoted tail');
  const ops = judged7 ? recordPart(opsCall.body.input).split('body: ')[1].split('\n') : [];
  if (judged7) ok(ops[0] === 'userR Q: ops line 29: the quota for next week' && ops.filter((l) => /^(userR Q|Kato Y): ops line/.test(l)).length === 12 && ops.includes('(8 earlier unread messages omitted)') && !ops.some((l) => /ops line [0-9]:/.test(l)), 'the body = what the owner has not read: the 12 newest past the read line NEWEST FIRST + "(8 earlier unread messages omitted)" — nothing at or before the read line', ops.slice(0, 4));
  else NOT_READ('Ops room\'s body holds nothing at or before the read line');
  const NAMES = ['userR', 'Kato', 'Will R', 'Ada K', 'Owner Person', 'Workspace Team', 'Ann L', 'me1', 'u2', 'u5', 'mail1', 'mail2', 'workspace-noreply', 'Ops room', 'Launch', 'licensing'];
  const leaked = mine.flatMap((g) => NAMES.filter((x) => (factsOf(g) || '').includes(x)));
  if (judged7) ok(leaked.length === 0, 'CENSUS: no facts line names a person, an account, an id, an address or a title (16 needles over 7 lines)', leaked);
  else NOT_READ('no facts line names a person, an account, an id, an address or a title');
  ok(eng.attention.status().scans === 1, `the scan's facts (the duplicate-inbox map over the live index) were built ONCE for the 7 rows (${eng.attention.status().scans})`);
  ok(mine.length > 0 && mine.every((g) => g.body.questions.length === 8 && String(g.body.input).includes('Rubric v2 — ') && !String(g.body.input).includes(M.RUBRIC.clauses[0].instructions)), 'with the person\'s block: 8 questions; the [rubric] part is one line — no question\'s instructions ride twice');
  const journal = fs.readFileSync(path.join(dataDir, 'decision-journal.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.use === 'attention' && r.outcome === 'ok');
  ok(journal.length === 7 && journal.every((r) => r.p === 0.22 && r.rubric === 2), 'each journal line carries p (needs_now, 2 decimals) and rubric 2 — the next quality check needs no memo join', journal.map((r) => r.p));
  // RED (r5012, the fourth): a copy whose note() queues a row again while it is IN FLIGHT (section ⑨'s copy, the guard removed) judges the
  // three held chat rows TWICE with unchanged facts — the exact count reads red (the paid judge's double calls are seen)
  {
    const D = await factsWorld(engMut3, 'facts-double', { early: true });
    ok(D.placed && !asksExact(D.asks) && D.asks.calls + D.asks.memo > TITLES10.length, `RED (a copy that queues a row again while it flies, the early road): rows asked twice with unchanged facts — the second ask is the memo's (no paid call), and the exact count of ASKS reads ${D.asks.calls + D.asks.memo}, red`, { asks: D.asks, calls: D.T.counts });
  }
  // RED (c): a world where one row never reaches the judge — the planted calls without «Launch»: the table names it, nothing crashes
  {
    let named = null, threw = null;
    try { const P = factsTable(mine.filter((g) => !recordPart(g.body.input).includes('title: Launch\n'))); named = { line: missingLine(P), once: exactOnce(P, mine.filter((g) => !recordPart(g.body.input).includes('title: Launch\n'))), launch: P.F.Launch.startsWith('addressed: @-mentioned') }; } catch (e) { threw = e && e.message; }
    ok(!threw && !!named && named.line === 'the row «Launch» was never judged' && named.once === false && named.launch === false, 'CONTROL: a row with no call is a NAMED red line («the row «Launch» was never judged»), never a crash on its absent facts', { named, threw });
  }
  // an EMPTY block: 7 questions, no `matters`, the [userBlock] part absent; the memo key moved (the block hash) ⇒ judged again
  const blockWas = settings['decision.attentionBlock'];
  settings['decision.attentionBlock'] = '';
  const n1 = got.length;
  eng.digest();
  await idle(eng);
  const empty = got.slice(n1);
  ok(empty.length === 7 && empty.every((g) => g.body.questions.length === 7 && !g.body.questions.some((q) => q.name === 'matters') && !String(g.body.input).includes('[userBlock]')), 'an EMPTY "what matters to me" ⇒ 7 questions, `matters` never asked', empty.map((g) => g.body.questions.length));
  settings['decision.attentionBlock'] = blockWas;
  for (const r of ['at-you', 'replied', 'direct']) delete settings[`channels.attention.rule.${r}`];
}

console.log('⑪ IMPLICIT LABELS (decision.implicitLabels): a reply ⇒ "needs", listed and unopened 24 h ⇒ "not"; the person\'s label wins; OFF writes nothing');
{
  const run = async (name, on) => {
    settings['decision.implicitLabels'] = on;
    const Wd = world();
    const E = await engines(name, Wd);
    // a first walk's backlog is READ by construction: a new ask in "Invoice URGENT" arrives after it (unread — the leg's (b))
    clock += 60e3;   // after the listing instant (the read line of a first walk)
    Wd.get('c0').recs.push({ vendorId: 'c0-new', at: clock - 500, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'Invoice URGENT: second ask' });
    await E.eng.pass('im', { force: true });
    E.eng.digest();
    await idle(E.eng);
    const d = E.eng.digest();
    const judged = ['c0', 'c4'].every((id) => (tagOf(d, id) || {}).code === 'judged') && tagOf(d, 'c2') === null;
    // the owner answers in "Lunch plans" (judged 0.22 — a miss) an hour later; labels "Contract URGENT" themselves
    clock += 60 * 60e3;
    const c2 = Wd.get('c2');
    c2.recs.push({ vendorId: 'c2-me', at: clock - 1000, author: { id: 'me', name: 'Me', isSelf: true, isBot: false }, text: 'yes, noon works' });
    await E.eng.pass('im', { force: true });
    await E.eng.labelJudged('im/c4', rowOf(d, 'c4').lastAt, 'needs');
    clock += 25 * 3600e3;   // a day passes — "Invoice URGENT" (listed) was never opened nor answered
    E.eng.digest();
    await idle(E.eng);
    const file = path.join(E.dataDir, 'decision-examples.json');
    await require(path.join(REPO, 'src/store-writer.js')).storeWriter().durable(file);   // B-574d: the implicit learning is a tick's save, handed to the store writer — read once it landed
    const ex = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).examples : null;
    return { E, Wd, ex, judged, file };
  };
  const OFF = await run('implicit-off', false);
  ok(OFF.judged && OFF.ex.length === 1 && OFF.ex[0].key === 'im/c4' && !OFF.ex.some((x) => x.source === 'implicit') && OFF.E.eng.attention.status().implicit === 0, 'the switch OFF (the default): the reply and the unopened day write NOTHING — only the person\'s own label is in the file', OFF.ex);
  const ON = await run('implicit-on', true);
  const by = Object.fromEntries((ON.ex || []).map((x) => [x.key, x]));
  ok(ON.judged && by['im/c2'] && by['im/c2'].verdict === 'needs' && by['im/c2'].source === 'implicit', '(a) the owner replied in a row the judge put at 0.22 within 24 h of the verdict ⇒ an implicit "needs" example', by['im/c2']);
  ok(by['im/c0'] && by['im/c0'].verdict === 'not' && by['im/c0'].source === 'implicit', '(b) "Invoice URGENT" was listed (0.86) and left unopened and unanswered 24 h ⇒ an implicit "not"', by['im/c0']);
  ok(by['im/c4'] && by['im/c4'].verdict === 'needs' && !by['im/c4'].source && !by['im/c5'] && ON.E.eng.attention.status().implicit === 2, 'the person\'s own "needs" on Contract URGENT is untouched (an implicit one never replaces it); the 0.22 row nobody touched teaches nothing', ON.ex);
  // the next judged row's input: the person's label first, the inferred ones after it, marked
  const c5 = ON.Wd.get('c5');
  c5.recs.push({ vendorId: 'c5-new', at: clock - 1000, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'Newsletter: one more thing' });
  await ON.E.eng.pass('im', { force: true });
  const n2 = got.length;
  ON.E.eng.digest();
  await idle(ON.E.eng);
  const inp = String((got.slice(n2).find((g) => recordPart(g.body.input).includes('Newsletter')) || { body: {} }).body.input || '');
  const iMine = inp.indexOf('Contract URGENT'), iInf = inp.indexOf('(inferred)');
  ok(iMine > 0 && iInf > iMine && (inp.match(/\(inferred\)/g) || []).length === 2, 'the next call carries the person\'s label FIRST and the two inferred examples after it, each marked "(inferred)"', inp.split('———')[0].slice(-400));
  delete settings['decision.implicitLabels'];
}

console.log('⑫ B-dfa4: the judge\'s switch is read ONCE PER WALK — a walk over N rows rebuilt the plugin\'s settings N times (11.6 s in 3 holds on the owner\'s hub)');
{
  const walkRig = (mod) => {
    const dir = path.join(ROOT, `walk-${Math.random().toString(36).slice(2, 8)}`); fs.mkdirSync(dir, { recursive: true });
    const counted = { plug: { enabled: true, config: { attention: true } }, calls: 0 };
    const d = DE.create({ dataDir: dir, integrations: { resolveIntegration: () => ({ values: { provider: 'openai', apiKey: 'sk-dummy-SECRET-123456', model: '' }, source: 'user' }) }, fetchImpl: fakeFetch, now, log: quiet });
    d.attachPlugin({ peek: () => counted.plug, settings: () => { counted.calls++; return counted.plug.config || {}; } });
    const a = mod.create({ dataDir: dir, decision: d, now, log: quiet });
    return { a, counted, d };
  };
  const rows = Array.from({ length: 500 }, (_, i) => ({ key: `im/w${i}`, adapterId: 'im', lastAt: 1000 + i }));
  const walk = (a) => a.walk(() => { for (const en of rows) a.judgedFor(en); });   // a walk is a scope its caller marks (the engine marks digest and rows — ⑬)
  const ATT = require(path.join(REPO, 'src/server/channels-attention.js'));
  const R = walkRig(ATT);
  const k0 = R.counted.calls; R.d.settings(); const perCall = R.counted.calls - k0;   // what ONE settings read costs here
  await Promise.resolve(); await new Promise((r) => setImmediate(r));
  const c0 = R.counted.calls;
  walk(R.a);
  const one = R.counted.calls - c0;
  await Promise.resolve(); await new Promise((r) => setImmediate(r));
  R.counted.plug = { enabled: true, config: { attention: false } };   // a settings write BETWEEN two walks
  const c1 = R.counted.calls;
  walk(R.a);
  const two = R.counted.calls - c1;
  ok(perCall >= 1 && one === perCall && two === perCall && R.a.on() === false, `a walk over ${rows.length} rows reads the plugin's settings ONCE (${one} call${one === 1 ? '' : 's'} — one settings read is ${perCall}); the next walk reads again and sees a write made between them (${two}, switched off)`, JSON.stringify({ one, two }));
  // OUTSIDE a walk every read is fresh: a write and a read in the SAME tick see the write (the first cure kept the
  // switch to the next microtask — this suite's threshold and feature-off legs went red on the test machine)
  R.counted.plug = { enabled: true, config: { attention: true } };
  const sameTick = R.a.on();
  R.counted.plug = { enabled: true, config: { attention: false } };
  const sameTick2 = R.a.on();
  const inWalk = R.a.walk(() => { const x = R.a.on(); R.counted.plug = { enabled: true, config: { attention: true } }; return [x, R.a.on()]; });
  ok(sameTick === true && sameTick2 === false && inWalk[0] === false && inWalk[1] === false && R.a.on() === true, 'outside a walk a settings write and a read in the same tick see the write; inside ONE walk the switch is read once (a write inside it is seen by the next read after the walk)', { sameTick, sameTick2, inWalk });
  // CONTROL: the release's on() (asked per row)
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/channels-attention.js'), 'utf8');
  const ON = '  function on() { return walkRead().on; }\n';
  ok(SRC.split(ON).length === 2, 'control setup: the walk-kept on() is present once');
  const MW = mutantCopies('att-walk', REPO);
  const Pre = MW.load('src/server/channels-attention.js', editAnchor(SRC, ON, '  function on() { return onNow(); }\n', "src/server/channels-attention.js"), 'per-row-on');
  const P = walkRig(Pre);
  const p0 = P.counted.calls;
  walk(P.a);
  ok(P.counted.calls - p0 >= rows.length * perCall, `RED CONTROL: the release's on() rebuilds the plugin's settings per row (${P.counted.calls - p0} for ${rows.length}) — the leg above is red on it`);
  for (const x of copiesCensus(MW.files, MW.dir, REPO, { minCopies: 1, label: '⑫ ' })) ok(x.pass, x.name + (x.pass ? '' : ' — ' + x.detail));
}

console.log('⑬ B-dfa4 (verdict): the law through the engine\'s OWN roads — a digest and a rows read the plugin\'s settings once over every row; a census holds every judge reader to a walk or to one row');
{
  // the judge is read PER ROW on two roads only: digest() (its first read, the needs-me count, the patch of kept rows —
  // all inside digest's walk) and rows() (the focus filter); every other reader reads ONE row
  const N = 80;
  const roadRig = async (mod, tag) => {
    const R = await engines(`roads-${tag}`, world(), mod);
    const ix = R.eng.store.index;
    await ix.update(() => { for (let i = 0; i < N; i++) Object.assign(ix.entry('im', `extra${i}`), { title: `Extra ${i}`, kind: 'group', lastAt: clock - (i + 10) * 60e3, unread: 1, readAt: 0 }); });
    let calls = 0;
    R.decision.attachPlugin({ peek: () => plug, settings: () => { calls++; return plug.config || {}; } });
    await Promise.resolve(); await new Promise((r) => setImmediate(r));
    const count = (fn) => { const c0 = calls; fn(); return calls - c0; };
    const out = { digest: count(() => R.eng.digest()), focus: count(() => R.eng.rows({ view: 'focus' })), all: count(() => R.eng.rows({ view: 'all' })), single: count(() => R.eng.attention.on()) };
    try { R.eng.stop(); } catch { }
    return out;
  };
  const got = await roadRig(ENG, 'real');
  ok(got.digest === got.single && got.focus === got.single && got.all <= got.single && got.single >= 1, `over ${N + 6} rows, ONE digest reads the plugin's settings as often as one read of the switch (${got.digest} = ${got.single}); one rows() of the focus view too (${got.focus}), of every row at most that (${got.all})`, got);
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const MR = mutantCopies('att-roads', REPO);
  const WRAPS = [['digest', "  function digest(...args) { return attention.walk(() => digestWalk(...args)); }", "  function digest(...args) { return digestWalk(...args); }"], ['rows', "  function rows(...args) { return attention.walk(() => rowsWalk(...args)); }", "  function rows(...args) { return rowsWalk(...args); }"]];
  for (const [road, wrap, bare] of WRAPS) {
    ok(ESRC.split(wrap).length === 2, `control setup: ${road}'s walk wrapper is present once`);
    const c = await roadRig(MR.load('src/server/channels-engine.js', editAnchor(ESRC, wrap, bare, "src/server/channels-engine.js"), `no-${road}-walk`), `no-${road}`);
    const n = road === 'digest' ? c.digest : c.focus;
    // B-dfa4 cut 2: a digest's first read is KEPT — it judges the kept candidates and the judge's own rows, never every row —
    // so unwrapped it reads the settings once per row it JUDGES (more than once), where rows() still judges every row
    const need = road === 'digest' ? c.single + 2 : N;
    ok(n >= need, `RED CONTROL: ${road}'s walk wrapper removed — one ${road} reads the plugin's settings ${n} times over ${N + 6} rows (${road === 'digest' ? 'once per row it judges' : 'per row'})`, c);
  }
  // THE CENSUS: every engine function that reads the judge (attention.judgedFor / viewOf / on) or builds a row view
  // (rowView, which reads it) is a row of this table — a walk its road marks, a step reached only inside digest's walk
  // (its callers checked), or one row. A new reader is red until it says which.
  const ROADS = { digestWalk: 'walk', rowsWalk: 'walk', attnCount: 'in-digest', firstRead: 'in-digest', firstReadWalk: 'in-digest', firstReadOf: 'in-digest', attnRederive: 'in-digest', rowView: 'one-row', viewNow: 'one-row', conversationView: 'one-row', labelJudged: 'one-row' };
  // B-dfa4 cut 2: the kept first read and its definition (the walk) share firstReadOf; the gates' parity hook is a walk itself
  const INSIDE = new Set(['digestWalk', 'attnCount', 'attnPatch', 'totalsNow', 'attnRederive', 'firstRead', 'firstReadWalk', 'firstReadParity']);
  const census = (src) => {
    const L = src.split('\n');
    const owner = (i) => { for (let j = i; j >= 0; j--) { const m = /^  (?:async )?function (\w+)\(/.exec(L[j]) || /^    (\w+): (?:async )?\(/.exec(L[j]); if (m) return m[1]; } return '?'; };
    const callers = (name) => { const re = new RegExp(`(?:[^\\w.]|\\.\\.\\.)${name}\\(`);   // a call, a spread call (`...totalsNow(t)`)
    const out = new Set(); L.forEach((l, i) => { if (re.test(l) && !new RegExp(`function ${name}\\(`).test(l)) out.add(owner(i)); }); return [...out]; };
    const readers = new Set(); L.forEach((l, i) => { if (/attention\.(judgedFor|viewOf|on)\(|[^\w.]rowView\(/.test(l) && !/function rowView\(/.test(l)) readers.add(owner(i)); });
    const bad = [];
    for (const r of readers) if (!ROADS[r]) bad.push(`${r}: reads the judge per call and is no row of the census`);
    for (const [name, road] of Object.entries(ROADS)) {
      if (!readers.has(name)) bad.push(`${name}: a census row that reads nothing (dead)`);
      if (road === 'in-digest') for (const c of callers(name)) if (!INSIDE.has(c)) bad.push(`${name}: called from ${c}, outside digest's walk`);
    }
    for (const via of ['attnPatch', 'totalsNow']) for (const c of callers(via)) if (!INSIDE.has(c)) bad.push(`${via}: called from ${c}, outside digest's walk`);
    return { readers: [...readers].sort(), bad };
  };
  const real = census(ESRC);
  ok(!real.bad.length && real.readers.length === Object.keys(ROADS).length, `CENSUS: the ${real.readers.length} engine functions that read the judge are each a walk (digest, rows), a step inside digest's walk, or one row`, real);
  const stray = census(ESRC.replace("  function attentionTail(", "  function strayScan() { for (const en of Object.values(store.index.live())) attention.judgedFor(en, null); }\n  function attentionTail("));
  const leak = census(ESRC.replace("const pol = due.length || sig !== attnKept.sig ? attnRederive(due, t) : attnPolicies();", "const pol = due.length || sig !== attnKept.sig ? attnRederive(due, t) : attnPolicies(); function leakOut() { return firstRead(new Map(), {}, null); } leakOut;").replace("  function attentionTail(", "  function leakOut2() { return firstRead(new Map(), {}, null); }\n  function attentionTail("));
  ok(stray.bad.some((b) => b.startsWith('strayScan:')) && leak.bad.some((b) => b.startsWith('firstRead: called from leakOut2')), 'RED CONTROLS: a new function reading the judge row by row is named; a step of digest\'s walk called from outside it is named', { stray: stray.bad, leak: leak.bad });
  for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 2, label: '⑬ ' })) ok(x.pass, x.name + (x.pass ? '' : ' — ' + x.detail));
}


// ── B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): THE LABELS THROUGH THE STORE WRITER — a person's label is handed
// under its row and lands before its answer — S-channels (B-574d family 4, 主开发 r12121): AWAITED on the writer's reply road (durable(),
// never a synchronous flush); a landing that fails is refused BY NAME (not-durable),
// the label kept in memory and handed again; nothing written on the hub's loop. RED: the release's save (on the loop, no writer)
console.log('⑩ B-574d the labels through the store writer');
{
  const recWriter = ({ landed = true } = {}) => { const calls = []; return { calls, dirty(file, o) { calls.push({ kind: 'dirty', file, name: o.name, mode: o.mode, bytes: o.produce ? o.produce() : null }); }, flushSync(files) { calls.push({ kind: 'flush', files }); return { written: landed ? files : [], left: landed ? [] : files.map((f) => ({ file: f, why: 'the write failed (EIO; 1 attempt)' })) }; }, durable(file, o = {}) { calls.push({ kind: 'durable', file, timeoutMs: o.timeoutMs }); if (o.answer) o.answer(landed); return Promise.resolve(landed); }, pending: () => !landed, forget() { } }; };
  const loopWrites = async (dir, fn) => { const f = path.join(dir, 'decision-examples.json'), o = { writeFileSync: fs.writeFileSync, renameSync: fs.renameSync }, seen = [];
    fs.writeFileSync = function (p0, ...a) { if (String(p0).startsWith(f)) seen.push('write'); return o.writeFileSync.call(this, p0, ...a); };
    fs.renameSync = function (a0, b0, ...a) { if (String(b0) === f) seen.push('rename'); return o.renameSync.call(this, a0, b0, ...a); };
    let value; try { value = await fn(); } finally { Object.assign(fs, o); } return { value, loop: seen.join(' ') }; };
  const labelOf = async (mod, name, w) => { const d = path.join(ROOT, 'w-' + name); fs.mkdirSync(d, { recursive: true });
    const a = mod.create({ dataDir: d, decision: decisionEngine(d), now, log: quiet, writer: w });
    const r = await loopWrites(d, () => a.label('im/w1', 1000, 'needs', { title: 'a made-up row', lastText: 'a made-up line', lastAt: 1000 }));
    return { ...r, calls: w.calls, d }; };
  const AT = require(path.join(REPO, 'src/server/channels-attention.js'));
  const okW = recWriter(), g = await labelOf(AT, 'landed', okW);
  const dirty = g.calls.find((c) => c.kind === 'dirty'), land = g.calls.find((c) => c.kind === 'durable');
  ok(g.value.ok === true && g.loop === '' && !!dirty && dirty.name === 'decision-examples.write' && dirty.mode === 0o600 && JSON.parse(dirty.bytes).examples.some((x) => x.key === 'im/w1') && !!land && land.file === dirty.file && g.calls.indexOf(dirty) < g.calls.indexOf(land) && !g.calls.some((c) => c.kind === 'flush'),
    '⑩ a person\'s label is HANDED to the store writer under its row (0600, the new example in its bytes) and its landing AWAITED before the answer (the writer\'s reply road — never a synchronous flush, S-channels) — nothing written on the hub\'s loop', { value: g.value, calls: g.calls.map((c) => c.kind + ':' + (c.name || c.file || (c.files || []).length)) });
  const badW = recWriter({ landed: false }), b = await labelOf(AT, 'refused', badW);
  ok(b.value.ok === false && b.value.code === 'not-durable' && b.value.status === 503 && b.value.notOnDisk === true && b.value.examples === 1 && b.loop === '' && badW.calls.some((c) => c.kind === 'dirty'),
    '⑩ a label whose landing FAILS is refused BY NAME (not-durable, 503 — the page words it) — the example kept in memory and handed, so the writer writes it again', b.value);
  const MUTW = mutantCopies('decision-attention-writer', REPO);
  const relSave = "  function save() {\n    if (!hold.writable('a label')) return;   // held: nothing written over it\n    const tmp = `${FILE}.${process.pid}.tmp`;\n    fs.writeFileSync(tmp, JSON.stringify({ v: 1, examples }), { mode: 0o600 });\n    fs.renameSync(tmp, FILE);\n  }\n";   // stale-pins: kept (the release's save — this red control's own text)
  const curSave = attSrc.slice(attSrc.indexOf('  function save() {'), attSrc.indexOf('\n  }\n', attSrc.indexOf('  function save() {')) + 5);
  const rel = MUTW.load('src/server/channels-attention.js', editAnchor(attSrc, curSave, relSave, 'src/server/channels-attention.js'), 'release-save');
  const rw = recWriter(), r = await labelOf(rel, 'release', rw);
  ok(/write/.test(r.loop) && /rename/.test(r.loop) && !rw.calls.length, 'RED ⑩ the release\'s save: the label written and renamed ON the hub\'s loop, nothing handed to the writer', { loop: r.loop, calls: rw.calls.length });
}

// ── r12388 (2) / r12387 (主开发's class hunt and full round on S-channels): THE LABELS' FIRST LANDING and «LANDED IS NEVER A DEFAULT» ──
// A start that read data/decision-examples.json «not there» (a storage that answered late) lands its FIRST write as an exclusive create: a file
// that appeared meanwhile — every label the person taught — is never written over by a list of one (the REAL store writer on its thread).
// RED: the release's save (no first-landing mark) writes the list of one over them. And a label the store refuses to write without being
// held (its first write's second name) answers not-durable — RED: the synchronous door's «true» for a save not handed. r12488 (THE MUST of
// the short round): the label whose first landing met the appeared file is answered by the hold's own refusal (labels_unread: nothing
// written over the labels, this label not kept, press again once they are read) — RED: the answer blind to the hold says «kept and
// written again» while the lift drops the label from memory.
console.log('⑪ r12388 (2) / r12387 — the labels\' first landing never writes over an appeared file; a label not written is not landed');
{
  const SWm = require(path.join(REPO, 'src/store-writer.js'));
  const AT = require(path.join(REPO, 'src/server/channels-attention.js'));
  const MUT11 = mutantCopies('decision-attention-first-landing', REPO);
  const firstLanding = async (Mod, name) => {
    const d = path.join(ROOT, 'fl-' + name); fs.mkdirSync(d, { recursive: true });
    const W = SWm.create({ log: quiet });
    try {
      const a = Mod.create({ dataDir: d, decision: decisionEngine(d), now, log: quiet, writer: W });   // its start reads the file «not there»
      const F = path.join(d, 'decision-examples.json');
      fs.writeFileSync(F, JSON.stringify({ v: 1, examples: [{ key: 'im/taught1', lastAt: 1, snippet: 'x', verdict: 'needs', clauses: [], at: 1 }, { key: 'im/taught2', lastAt: 2, snippet: 'y', verdict: 'not', clauses: [], at: 2 }] }));   // it appears meanwhile
      const r = await a.label('im/w9', 9000, 'needs', { title: 'a made-up row', lastText: 'a made-up line', lastAt: 9000 });
      const keys = (() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).examples.map((x) => x.key); } catch { return null; } })();
      return { r, keys };
    } finally { try { W.stop(); } catch { } }
  };
  const fl = await firstLanding(AT, 'law');
  ok(!!fl.keys && fl.keys.includes('im/taught1') && fl.keys.includes('im/taught2') && !fl.keys.includes('im/w9') && fl.r.ok === false,
    '⑪ a start that read the labels «not there», then the file APPEARED: the first label\'s exclusive landing meets it — the taught labels stand (never a list of one over them), the label not ok', { keys: fl.keys, r: fl.r && fl.r.code });
  // r12488: the answer is the hold's own refusal by name, never «kept» (the lift adopts the file: this label leaves memory, nobody writes it)
  const heldSaid = (r) => !!r && r.ok === false && r.code === 'labels_unread' && r.status === 503 && /nothing was written over it/.test(r.error || '') && /this label was not kept: press it again once the labels are read/.test(r.error || '') && !/kept and written again/.test(r.error || '');
  ok(heldSaid(fl.r), '⑪ r12488: that label\'s answer is the hold\'s refusal BY NAME — labels_unread, 503, nothing written over the labels, this label not kept, press again once they are read (never «kept and written again»)', fl.r);
  const blind = await firstLanding(MUT11.load('src/server/channels-attention.js', editAnchor(attSrc, "      if (!landed && hold.held()) say(", "      if (false && !landed && hold.held()) say(", 'src/server/channels-attention.js'), 'hold-blind'), 'blind');
  ok(!heldSaid(blind.r) && !!blind.r && blind.r.code === 'not-durable' && /kept and written again/.test(blind.r.error || ''), 'RED (the answer blind to the hold, in a copy — the 59b3a299e line): the label that met the appeared file is told «kept and written again» while the lift drops it', blind.r);
  const relFirst = MUT11.load('src/server/channels-attention.js', editAnchor(attSrc, "mode: 0o600, ...hold.firstLanding(), produce:", "mode: 0o600, produce:", 'src/server/channels-attention.js'), 'no-first-landing');
  const flr = await firstLanding(relFirst, 'red');
  ok(!!flr.keys && JSON.stringify(flr.keys) === JSON.stringify(['im/w9']), 'RED (the release\'s save, no first-landing mark, in a copy): the first label writes a list of ONE over every label the person taught', { keys: flr.keys });
  // a label the store refuses to write without being held: the switch a copy adds (hold.writable false, the hold not raised)
  const seam = (src) => editAnchor(src, "    if (!hold.writable('a label')) return false;", "    if (globalThis.__labelsUnwritable || !hold.writable('a label')) return false;", 'src/server/channels-attention.js');
  const unwritten = async (Mod, name) => {
    const d = path.join(ROOT, 'nw-' + name); fs.mkdirSync(d, { recursive: true });
    const okW = { dirty() { }, durable: () => Promise.resolve(true), pending: () => false, forget() { } };
    const a = Mod.create({ dataDir: d, decision: decisionEngine(d), now, log: quiet, writer: okW });
    globalThis.__labelsUnwritable = true;
    try { return await a.label('im/w8', 8000, 'needs', { title: 'a made-up row', lastText: 'a made-up line', lastAt: 8000 }); } finally { globalThis.__labelsUnwritable = false; }
  };
  const uw = await unwritten(MUT11.load('src/server/channels-attention.js', seam(attSrc), 'unwritable'), 'law');
  ok(uw.ok === false && uw.code === 'not-durable' && uw.status === 503, '⑪ r12387: a label the store refuses to write without being held is NOT landed — said not-durable (503), never «ok» over nothing written', uw);
  const uwr = await unwritten(MUT11.load('src/server/channels-attention.js', editAnchor(seam(attSrc), "    if (!save()) { end(false); return; }", "    if (!save()) { end(true); return; }", 'src/server/channels-attention.js'), 'unwritable-red'), 'red');
  ok(uwr.ok === true, 'RED (a save not handed answered «landed», in a copy): the label says ok with nothing written', uwr);
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
