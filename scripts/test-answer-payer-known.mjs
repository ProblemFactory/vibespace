#!/usr/bin/env node
// test-answer-payer-known — row B-e5ba, cure 2 (主开发 r18768 / r18781), lane hub-loop-stalls: WHO PAYS AN ANSWER IS TOLD FROM MEMORY.
// Every answer of a running conversation of a pool asks whom its link names: for the turn's own list of who was asked for which model, for the account that holds
// the prompt's cache, for the live cost. Nobody pressed and nothing is decided. Asked of the disk, it stood on the hub's own thread at each answer, and a drive that
// does not answer held every page. It is asked of what the hub keeps of its pools' links now (src/accounts.js linkWithin), and here each writer of a link is made
// and the very next answer read, with every call on a disk written down:
//   ① an answer asks the disk nothing, with a link of its own and as a follower of the pool's default; RED CONTROL: a copy that asks the link reads it at each answer
//   ② each writer that writes in its own step: a start or a pin, the pool's new default, that with its sweep over every link, a member that was removed, an end of a
//     conversation, a place taken away for want of a member: the next answer names whom the link names then, no beat between
//   ③ a request that was out as its link was moved stays the account's before
//   ④ a move that has left the loop: the account before until its landing, the new one behind it; RED CONTROL: a copy that knows no move on its way
//   ⑤ THE BOUND, one: a link moved by another hand is known after one beat; what is asked in between is told the account before
//   ⑥ a paired machine's word that it moved a link: nobody is named until the read it asks for has landed, then the new one
//   ⑦ THE BOUND, two: older than two minutes it is not known: the answer is booked on nobody here, and the usage ledger books it by its time; RED CONTROL: a copy without the bound
//   ⑧ where the record has no row of the pool: from memory as well
//   ⑨ a store whose links no beat reads (a suite's, a command's): of the link itself, as before
//   ⑩ a link that nobody has read yet (the hub just started, a conversation taken up between two beats): nobody is named once, and that answer has it read, beside the loop, for the next
// Every account, sign-in and folder is made up; the clocks are handed in; no leg waits for a tick of the beat.
import { scratchDir, anchored, landedFile } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('answer-payer');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex

// ANOTHER HAND: the runtime's own calls, taken before the product wraps the writes of its folders (src/run-reads.js forgets what this process writes)
const raw = { symlink: fs.symlinkSync, rename: fs.renameSync, readlink: fs.readlinkSync, pRename: fs.promises.rename };
let hands = 0;
const byHand = (link, dir) => { const t = `${link}.hand-${++hands}`; raw.symlink.call(fs, dir, t); raw.rename.call(fs, t, link); };
// a move's rename off the loop waits in the leg's hand
const held = new Map(), asked = [];
fs.promises.rename = async function (from, to, ...a) { const p = String(to); if (held.has(p)) { asked.push(p); await held.get(p).p; } return raw.pRename.call(this, from, to, ...a); };
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };

const AMF = 'src/accounts.js', ENGF = 'src/server/usage-pool-engine.js', read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { AccountManager } = require(path.join(REPO, AMF)), { waitEverySave } = require('./lib/accounts-landed.cjs');
waitEverySave(AccountManager);
const BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js')), ENG = require(path.join(REPO, ENGF)), UA = require(path.join(REPO, 'src/server/usage-attribution.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const MU = mutantCopies('answer-payer', REPO);
const amWith = (from, to, tag) => waitEverySave(MU.load(AMF, anchored(read(AMF), from, to, tag), tag).AccountManager);
const J = JSON.stringify;
const quietly = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };

/** every call of the runtime on the loop, whatever its name, that names a path under `dir`, from now to `end()` */
function onTheLoop(dir) {
  const was = {}, calls = [];
  for (const n of Object.keys(fs)) if (n.endsWith('Sync') && typeof fs[n] === 'function') {
    was[n] = fs[n]; fs[n] = Object.assign(function (...a) { if (a.some((x) => String(x).startsWith(dir))) calls.push(`${n} ${path.relative(dir, String(a.find((x) => String(x).startsWith(dir)))).split(path.sep).slice(0, 2).join('/')}`); return was[n].apply(fs, a); }, was[n]);
  }
  return () => { for (const n of Object.keys(was)) fs[n] = was[n]; return calls; };
}

// ── THE WORLD: accounts A, B, C and a pool of the three, A its default; the hub's engine and its slot record over them; its links read by a beat made by hand ──
const CREDS = (id) => J({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const handClocks = () => { const c = { s: 1e9, w: 2e12, steady: () => c.s, wall: () => c.w, go: (ms) => { c.s += ms; c.w += ms; } }; return c; };
let worlds = 0;
async function world({ AMC = AccountManager, E = ENG, clocks = null, beats = true, unread = null, asks = false } = {}) {   // `asks`: the twin whose answers ask the link itself, as the release's do   // `unread`: a conversation whose link this life of the hub has not read
  const root = path.join(ROOT, 'w' + (++worlds)), dataDir = path.join(root, 'data'), id = {}, sessions = new Map();
  fs.mkdirSync(path.join(dataDir, 'usage-cache'), { recursive: true });
  const store = () => quietly(() => new AMC({ dataDir, ...(clocks ? { linkClocks: clocks } : {}) }));
  let am = store();
  for (const t of ['A', 'B', 'C']) { id[t] = am.createSubscription({ name: 'acct-' + t }).id; fs.writeFileSync(path.join(am.subDir(id[t]), '.credentials.json'), CREDS(id[t]), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-made-up', backend: 'claude', members: [id.A, id.B, id.C] }).id; quietly(() => am.setPoolTarget(P, id.A));
  if (unread) { quietly(() => am.ensureSessionPoolLink(P, unread, id.B, { why: 'spawn' })); await am.slotTransitions.whenWritten(); await diskAnswered(); am = store(); }   // …the hub started again
  if (asks) am.linkWithin = undefined;
  const beat = !beats ? null : BEAT.create({ accounts: am, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => [...sessions.keys()].map((sessKey) => ({ poolId: P, sessKey })), log() { }, warn() { }, set: () => ({ unref() { } }), clear() { } });
  const eng = quietly(() => E.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: path.join(dataDir, 'usage-cache'), activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am, getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null }), getQuotaProbe: () => null, getSessionMetaStore: () => null,
    memberAnswerFor: (s, o) => UA.create({ activeSessions: sessions, accounts: am, usageHistory: { recordAttribution() { } } }).memberAnswerFor(s, o),   // as the hub wires it (server.js)
  }));
  const name = (x) => ['A', 'B', 'C'].find((k) => id[k] === x) || (x == null ? 'nobody' : String(x)), link = (sid) => (sid == null ? am._poolLinkDir(am.get(P)) : am.sessionPoolLinkPath(P, sid));
  const w = { root, dataDir, am, id, P, eng, sessions, name, link,
    beat: async () => { await quietly(() => beat.beat()); await diskAnswered(); },
    dir: (m) => am.subDir(id[m]), on: (sid) => { try { return name(path.basename(raw.readlink.call(fs, link(sid)))); } catch (e) { return e.code; } },
    /** a running conversation of the pool; `m`: it has a link of its own, to that member */
    talk: (sid, m = null) => { if (m) quietly(() => am.ensureSessionPoolLink(P, sid, id[m], { why: 'spawn' })); const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, _accountId: P, pty: {}, name: 'Made Up Talk', createdAt: Date.now() - 60e3 }; sessions.set(sid, s); return s; } };
  if (beat && !unread) await w.beat();
  return w;
}
let lines = 0;
/** ONE ANSWER OF THE MODEL, as the hub's reader of its lines hands it on: who was asked, who holds the cache, whom its cost is noted on, and every call on a disk that stood on the loop.
 *  `out`: when its request went out (now: behind every write that was made) */
function answer(w, s, { out = Date.now(), before = null } = {}) {   // `before`: the member of its last request, as an earlier answer left it
  Object.assign(s, { _lastRequestOutAt: out, _turnAsks: {}, _lastRequestMember: before });
  const rec = { type: 'assistant', uuid: `bbbbbbbb-0000-4000-8000-${String(++lines).padStart(12, '0')}`, timestamp: new Date().toISOString(), parent_tool_use_id: null, message: { model: 'claude-fable-5', usage: { input_tokens: 12, output_tokens: 240 } } };
  let cost = null; const end = onTheLoop(w.root); let disk;
  try { quietly(() => { w.eng.noteModelRequest(s, rec); cost = w.eng.liveCostKeyFor(s); }); } finally { disk = end(); }
  const who = [Object.keys(s._turnAsks).map(w.name).join('+') || 'nobody', w.name(s._lastRequestMember), w.name(cost)];
  return { who: who.every((x) => x === who[0]) ? who[0] : who.join(' / '), disk, came: s._lastRequestAt > 0 };
}
const said = (r) => `${r.who}, ${r.disk.length ? r.disk.join(', ') : 'no call'}`;

console.log('① AN ANSWER ASKS THE DISK NOTHING');
{
  const w = await world(), own = w.talk('s-own', 'B'), follows = w.talk('s-follows');
  const r = [answer(w, own), answer(w, own), answer(w, follows)];
  ok(J(r.map(said)) === J(['B, no call', 'B, no call', 'A, no call']) && r.every((x) => x.came), 'a conversation with a link of its own, twice, and one that follows the pool\'s default: the member each bills, and no call on a disk', r);
  const KNOWN = "const known = login || typeof accounts.linkWithin !== 'function' ? undefined : accounts.linkWithin(poolId, sid);";
  const old = await world({ E: MU.load(ENGF, anchored(read(ENGF), KNOWN, 'const known = undefined;', 'asks-the-link'), 'asks-the-link') }), s = old.talk('s-own', 'B'), one = answer(old, s);
  await diskAnswered(); const two = answer(old, s);
  ok(one.who === 'B' && two.who === 'B' && one.disk.some((c) => /pool-links/.test(c)) && two.disk.some((c) => /pool-links/.test(c)), 'RED CONTROL: a copy that asks the link itself names the same one, and its call stands on the loop at each answer', [one, two]);
}

console.log('② EACH WRITER THAT WRITES IN ITS OWN STEP: the next answer has it, and no beat was between');
{
  /** the writers, one after another; after each, whom each of the three conversations is told, what that asked of a disk, and whom its link on the disk names */
  const writers = async (asks) => {
    const w = await world({ asks }), a = w.talk('s-a', 'B'), b = w.talk('s-b', 'C'), f = w.talk('s-f'), steps = [], on = (sid) => (w.on(sid) === 'ENOENT' ? w.on(null) : w.on(sid));
    const step = (fn) => { quietly(fn); const r = [a, b, f].map((s) => answer(w, s)); steps.push({ who: r.map((x) => x.who), disk: r.flatMap((x) => x.disk), on: ['s-a', 's-b', 's-f'].map(on) }); };
    step(() => { });                                                                                 // nothing yet
    step(() => w.am.ensureSessionPoolLink(w.P, 's-a', w.id.C, { why: 'pin' }));                      // a pin
    step(() => w.am.setPoolTarget(w.P, w.id.B));                                                     // the pool's new default
    step(() => w.am.setPoolTarget(w.P, w.id.A, { sweepSessionLinks: true, skipSessKeys: new Set(['s-a']) }));   // a new default and every link with it, one of them pinned
    step(() => w.am.remove(w.id.C));                                                                 // a member is removed
    step(() => w.am.ensureSessionPoolLink(w.P, 's-f', w.id.B, { why: 'spawn' }));                    // a start gives it a link
    // a conversation's end takes its link away off the loop, as the hub does it: nobody is named for it from the ask to the landing
    const g = gate(); quietly(() => w.am.dropSessionPoolLink(w.P, 's-f', async (at) => { await g.p; await fs.promises.unlink(at); })); const ending = answer(w, f); g.open(); await diskAnswered();
    step(() => { });                                                                                 // behind its landing
    step(() => { w.am.remove(w.id.B); w.am.remove(w.id.A); });                                       // the last member that may carry a conversation goes
    return { steps, ending };
  };
  const g = await writers(false), twin = await writers(true), WANT = ['BCA', 'CCA', 'CCB', 'CAA', 'AAA', 'AAB'].map((x) => [...x]);
  ok(WANT.every((m, i) => J(g.steps[i].who) === J(m) && J(g.steps[i].on) === J(m)), 'a pin, a new default, one with every link, a member removed, a start: the next answer names whom the link on the disk names', g.steps);
  ok(g.ending.disk.length === 0 && g.ending.who.startsWith('nobody / ') && g.ending.who.endsWith(' / nobody'), 'while the link of a conversation that ends is on its way off the disk, nobody is named, and no disk is asked', g.ending);
  ok(g.steps.length === 8 && J(g.steps.map((s) => s.who)) === J(twin.steps.map((s) => s.who)) && g.steps.every((s) => !s.disk.length), 'behind that landing, and with no member left, the slot record has its say too: at each of the eight steps the three answers are those of a twin that asks the link itself, and no disk is asked', { known: g.steps.map((s) => s.who), asks: twin.steps.map((s) => s.who), disk: g.steps.map((s) => s.disk) });
  ok(twin.steps[0].disk.some((c) => /pool-links/.test(c)), '…whose calls do stand on the loop', twin.steps[0]);
}

console.log('③ A REQUEST THAT WAS OUT AS ITS LINK WAS MOVED');
{
  const w = await world(), s = w.talk('s1', 'B'), sent = Date.now(); await untilFact(() => Date.now() > sent + 1, 'the next milliseconds');
  quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.C, { why: 'pin' }));
  const before = answer(w, s, { out: sent }), after = answer(w, s);
  ok(before.who.startsWith('B / ') && before.who.endsWith(' / B') && before.disk.length === 0, 'its answer is the account\'s before: the one asked, and the one its cost is noted on', before);
  ok(said(after) === 'C, no call', 'the next request\'s is the new one\'s', after);
}

console.log('④ A MOVE THAT HAS LEFT THE LOOP');
const moves = async (AMC) => {
  const w = await world({ AMC }), s = w.talk('s1', 'B'), f = w.talk('s-f');
  const run = async (sid, talk) => {
    const at = w.link(sid), g = gate(); held.set(at, g);
    const p = w.am.moveLink(w.P, sid, w.id.C, { why: 'per-session-switch', landed() { }, failed() { } });
    await untilFact(() => asked.includes(at), 'the rename to be asked of the disk');
    const out = said(answer(w, talk)), on = w.on(sid); held.delete(at); g.open(); await p; await diskAnswered();
    return [out, on, said(answer(w, talk)), w.on(sid)];
  };
  return { own: await run('s1', s), dflt: await run(null, f) };
};
{
  const r = await moves(AccountManager);
  ok(J(r.own) === J(['B, no call', 'B', 'C, no call', 'C']), 'a conversation\'s own: the account before while its rename is with the disk, the new one behind its landing', r.own);
  ok(J(r.dflt) === J(['A, no call', 'A', 'C, no call', 'C']), 'the pool\'s default, for a conversation that follows it: the same', r.dflt);
  const red = await moves(amWith("    if (sessKey != null && this.linkMoving(poolId, sessKey)) return still();\n", '', 'no-move'));
  ok(red.own[0].startsWith('nobody') && red.own[2] === 'C, no call', 'RED CONTROL: a copy that knows no move on its way names nobody until the landing', red.own);
}

console.log('⑤ ANOTHER HAND: known after one beat');
{
  const w = await world(), s = w.talk('s1', 'B'); await w.beat();
  byHand(w.link('s1'), w.dir('C')); const between = said(answer(w, s)); await w.beat(); const after = said(answer(w, s));
  ok(between === 'B, no call' && w.on('s1') === 'C' && after === 'C, no call', 'what is asked between the hand and the beat is told the account before; behind the beat the new one', { between, after });
}

console.log('⑥ A PAIRED MACHINE SAYS THAT IT MOVED A LINK');
{
  const w = await world(), s = w.talk('s1', 'B'); await w.beat();
  byHand(w.link('s1'), w.dir('C')); quietly(() => w.am.noteDeviceRepoint({ link: w.link('s1'), poolId: w.P, from: w.dir('B'), to: w.id.C, at: Date.now() }));
  const word = answer(w, s); await diskAnswered(); await untilFact(() => !w.am.linkKnown(w.P, 's1').unknown, 'the read its word asks for'); const landed = said(answer(w, s));
  ok(word.disk.length === 0 && word.who.startsWith('nobody / ') && word.who.endsWith(' / nobody') && landed === 'C, no call', 'until the read it asks for has landed nobody is named for an answer\'s request and cost; then the new one, and no answer asked the disk', { word, landed });
}

console.log('⑦ OLDER THAN TWO MINUTES IT IS NOT KNOWN');
const old = async (AMC) => {
  const clocks = handClocks(), w = await world({ AMC, clocks }), s = w.talk('s1', 'B'); await w.beat();
  clocks.go(120e3); const at = said(answer(w, s)); clocks.go(1); const past = answer(w, s); await w.beat(); return { at, past, again: said(answer(w, s)) };
};
{
  const r = await old(AccountManager);
  ok(r.at === 'B, no call' && r.past.who.startsWith('nobody / ') && r.past.who.endsWith(' / nobody') && r.past.disk.length === 0 && r.again === 'B, no call', 'at two minutes it is known, one step past them nobody is named and no disk is asked for it; the next beat brings it back', r);
  const red = await old(amWith('    if (k.unknown || !(k.age <= mostMs)) {', '    if (k.unknown) {', 'no-bound'));
  ok(said(red.past) === 'B, no call', 'RED CONTROL: a copy without the bound goes on naming what nobody has read for so long', red.past);
}

console.log('⑧ THE RECORD HAS NO ROW OF THE POOL');
{
  const w = await world(), f = w.talk('s-f'), st = w.am.slotTransitions; await w.beat(); await st.whenWritten();
  fs.writeFileSync(landedFile(st.file), ''); st._st.q.changed(); st._cache = null;   // behind the beat, which writes the row that is missing
  const rows = st.all().length, r = answer(w, f), own = w.am.linkWithin(w.P, 's-f');
  ok(rows === 0 && r.who === 'A' && !r.disk.some((c) => /pool-links|subs/.test(c)) && own.id === w.id.A, 'the default\'s member, from memory', { rows, r });
  // …and past the two minutes its link is not known either: who holds the prompt's cache stays the member that was known last, for «not known» is no word that it went
  const past = async (E) => {
    const clocks = handClocks(), x = await world({ E, clocks }), s = x.talk('s-f'), rec = x.am.slotTransitions; await x.beat(); await rec.whenWritten(); fs.writeFileSync(landedFile(rec.file), ''); rec._st.q.changed(); rec._cache = null;
    answer(x, s); const known = x.name(s._lastRequestMember); clocks.go(120e3 + 1); answer(x, s, { before: s._lastRequestMember }); return `${known}, ${x.name(s._lastRequestMember)}`;
  };
  const keeps = await past(ENG), drops = await past(MU.load(ENGF, anchored(read(ENGF), 'if (servedBy || !linkNotKnown(session)) session._lastRequestMember = servedBy;', 'session._lastRequestMember = servedBy;', 'drops-the-cache'), 'drops-the-cache'));
  ok(keeps === 'A, A' && drops === 'A, nobody', 'who holds the prompt\'s cache stays the member known last while its link is not known (RED: a copy that writes «not known» over it)', { keeps, drops });
}

console.log('⑨ A STORE WHOSE LINKS NO BEAT READS');
{
  const w = await world({ beats: false }), s = w.talk('s1', 'B'), r = answer(w, s);
  ok(r.who === 'B' && r.disk.some((c) => /pool-links/.test(c)) && w.am.linkWithin(w.P, 's1') === undefined, 'the link itself is asked, as before: what nobody reads again is no memory to answer from', r);
}

console.log('⑩ A LINK THAT NOBODY HAS READ YET');
{
  const w = await world({ unread: 's1' }), s = w.talk('s1'), first = answer(w, s); await untilFact(() => !w.am.linkKnown(w.P, 's1').unknown, 'the read that the answer asks for'); const next = said(answer(w, s));
  ok(first.disk.length === 0 && first.who.startsWith('nobody / ') && first.who.endsWith(' / nobody') && next === 'B, no call', 'the first answer behind a start names nobody and asks no disk on the loop; it has the link read, and the next one names its member, no beat between', { first, next });
}

fs.promises.rename = raw.pRename;
report();
