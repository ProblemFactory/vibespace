#!/usr/bin/env node
// test-spend-looks-owed — B-54e3 c3a's cure (主开发 r18187), lane hub-loop-stalls: WHOM THE LINE OF AN ACCOUNT HOLDS, AND WHAT A WAKE THAT WAITS IN IT COUNTS.
// Over the one world of the suites of the look (scripts/lib/looks-world.mjs): the real guard, deliverer and hand-over, and (②b, ③) the real channels engine over one made-up account.
//   ① a turn nobody typed is no person's press because its sender uses the WORD «press» (a draft that policy sent): it waits like the others; a person's press goes
//   ② who may not be held by somebody else's turn: a delivery that may wake nobody (a receipt), and a channel's wake, whose conversation chain a person's press stands on
//   ③ a channel's wake that waits for its account counts against the owner's cap and against a webhook path's hour from the moment it is owed; not where a prompt took its words
//   ④ a parked frame whose yes is given back twice waits: two wakes in one frame ask no faster than one
//   ⑤ whoever keeps a turn for its lift tells the guard so: a timed continue, a restart and a dispatch's compaction hear a lift that comes after three of its looks (it looks for a
//      turn that nobody keeps no longer than two), and one said while the refused ask is still being put away
//   ⑥ words filed for a lift while another hand-over of their conversation is on its way are no part of it: the lift hands them over
//   ⑦ what the page, a channel's card and the agent's own notices say of such a wait: one turn at a time on one account, in three languages, never a code
// Every account, sign-in, link, reading, room and message is made up; the guard's timers are in the leg's hand. Run: node scripts/test-spend-looks-owed.mjs
import { anchored, scratch } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, until, quietly, GUARD, AR, SH, scene, guardOf, timedRig, wakeRig, diskBack } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { talks, MU, guardWith, engineOf, ENGINE, engText, AR_REL, NEVER, awake, handed, restarts, later, now } from './lib/looks-world.mjs';   // …and the ONE world of the suites of the look
import { engineSource } from './channels-engine-src.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('spend-looks-owed'), J = (x) => JSON.stringify(x);
const DL = 'src/server/conversation-deliver.js', ENGF = 'src/server/channels-engine.js', ESRC = engineSource(REPO);
const deliverWith = (from, to, tag) => MU.load(DL, anchored(read(DL), from, to, tag), tag.replace(/\W+/g, '-'));
const engineWith = (from, to, tag) => MU.load(ENGF, anchored(ESRC, from, to, tag), tag.replace(/\W+/g, '-'));
/** what `p` came to within `n` short waits: { v }, or null while it still waits (a delivery that waits for an account holds its call ten seconds: LEDGER_WAIT_MS) */
const soon = async (p, n = 1500) => { let got = null; p.then((v) => { got = { v }; }, (e) => { got = { v: { threw: String((e && e.message) || e) } }; }); for (let i = 0; i < n && !got; i++) await sleep(2); return got; };
const shortly = async (fn) => { const was = GUARD.LEDGER_WAIT_MS; GUARD.LEDGER_WAIT_MS = 25; try { return await fn(); } finally { GUARD.LEDGER_WAIT_MS = was; } };

console.log('① the word «press» presses nothing');
{
  const DRAFT = { kind: 'peer', spendReason: 'peer-message', fromName: 'Tester', heldMeans: 'press' };   // src/channels/agents.js hands it on every send, a draft that policy sent among them
  const sent = async (G, opts = DRAFT) => { const t = await talks(2, { G }), [a, b] = t.all, R = wakeRig(a, t.H, { live: true }); t.yes(b); const r = await shortly(() => R.deliver.deliverToConversation(R.cid, 'a made-up draft', opts)); t.h.off(); return { says: r.ok ? 'goes' : r.why, posts: R.posts.length, paid: t.paid() }; };
  const WORD = guardWith('owed = false, byHand = false, now = Date.now() } = {}) {', "owed = false, byHand = owed === 'press', now = Date.now() } = {}) {", 'the word is a press');
  const g = await sent(GUARD), x = await sent(WORD), p = await sent(GUARD, { kind: 'peer', spendReason: 'owner-channel-send', fromName: 'You', heldMeans: 'press' });
  ok(g.says === 'picture-next' && g.posts === 0 && g.paid === 'B 1', 'a draft an agent wrote and policy sent, while another automatic turn is out on that account: it waits for that turn, and fails by that name where the wait outlasts its call', g);
  ok(x.says === 'goes' && x.posts === 1, 'RED (the word taken for a press): it goes beside the other turn, on the same look', x);
  ok(p.says === 'goes' && p.posts === 1, 'a person\'s own send, by its reason, goes at once', p);
  const old = async () => { const sc = await scene('plain', { backend: 'codex' }); sc.s.createdAt = 1000; return sc; };   // its program started on an account nobody wrote down
  const says = async (G, o = {}) => { const sc = await old(), g2 = guardOf(sc, { G }), v = quietly(() => g2.g.authorize({ reason: 'peer-message', session: sc.s, sessionId: sc.sid, sessionName: sc.s.name, hold: false, owed: 'press', ...o })); return v.ok ? 'goes' : `${v.why} ${v.payerCause || ''}`; };
  const c = { word: await says(GUARD), red: await says(WORD), press: await says(GUARD, { byHand: true }) };
  ok(c.word === 'payer-unknown held' && c.press === 'goes', 'to a running program nobody can name the account of: that draft waits for its restart, a person\'s press (`byHand`) goes', c);
  ok(c.red === 'goes', 'RED (the word taken for a press): it goes, and nobody knows whom it bills', c);
}

console.log('② who is not held by somebody else\'s turn');
/** one made-up account, its rooms in the leg's hand, watched by the conversation of the rig; the real channels engine over the rig's own deliverer */
let folders = 0;
async function panel(R, { ENGM = require(path.join(REPO, ENGF)), cap = 1, perHour = 0 } = {}) {
  const CH = require(path.join(REPO, 'src/channels/index.js')), REC = require(path.join(REPO, 'src/channel-record.js')), fake = require(path.join(REPO, 'src/channels/fake.js')), F = require(path.join(REPO, 'src/channel-filter.js'));
  const dataDir = path.join(ROOT, `w${++folders}`), quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } }, W = { clock: Date.now(), n: 0, lines: [] };
  const recs = [{ vendorId: 'room-m0', at: W.clock - 60e3, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'hello' }];
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), J({ v: 1, adapters: [{ id: 'im', kind: 'im', label: 'im', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null }, scan: null }] }));
  const registry = CH.createChannelRegistry(), rec = (m) => REC.makeRecord({ adapterId: 'im', convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: [], threadKey: null, replyTo: null, root: null, raw: {} });
  registry.register({ kind: 'im', caps: { ...fake.fakePoll.caps, receive: 'poll', olderHistory: 'page', budget: { unit: 'request', default: 100000, settingKey: null, metered: true } }, create: () => ({
    auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
    async listConversations() { return { conversations: [REC.makeConversation({ id: 'room', title: 'A made-up room', kind: 'group', lastAt: recs[recs.length - 1].at })], cursor: null, complete: true }; },
    async convCaps() { return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
    async history(id, { anchor = null, limit = 50 } = {}) { const from = anchor ? recs.findIndex((m) => m.vendorId === anchor) + 1 : 0, page = recs.slice(from, from + limit); return { records: page.map(rec), anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: from + limit >= recs.length, complete: from + limit >= recs.length }; },
    async older() { return { records: [], exhausted: true }; },
  }) });
  const eng = ENGM.create({ dataDir, registry, env: {}, now: () => W.clock, broadcast: () => { }, serverSetting: () => undefined, liveSessions: () => [{ cid: R.cid, name: 'Worker', groups: [] }], deliver: R.deliver, log: { ...quiet, log: (...a) => W.lines.push(a.join(' ')) } });
  await eng.pass('im', { force: true });
  const principal = { kind: 'agent', id: R.cid, name: 'Worker' }, set = await eng.setGrain('im', { kind: 'conversation', convId: 'room' }, { access: [{ principal, authority: 'draft' }], watchers: [{ principal, mode: 'all', delivery: 'wake', notify: 'wake', dailyWakeCap: cap }] });
  if (!set.ok) throw new Error(`FIXTURE: the room is not watched — ${J(set)}`);
  const entry = () => eng.store.index.entry('im', 'room', { create: false });
  if (perHour) await eng.store.index.update(() => { const e = entry(); e.options = { ...(e.options || {}), wakesPerHour: perHour }; });
  /** a message arrives in the room, `ms` after the last one → the engine's pass over it, its wakes ended */
  const news = async (ms = 61e3) => { W.clock += ms; W.n++; recs.push({ vendorId: `room-n${W.n}`, at: W.clock - 500, author: { id: 'u2', name: 'Brook', isSelf: false, isBot: false }, text: `made-up news ${W.n}` }); await eng.refresh('im', 'room'); await eng.settleWakes(); };
  const rows = () => { const e = entry(), w = (e.watchers || [])[0]; return ((w && w.stats && w.stats.wakes) || []); }, written = async () => { await eng.store.index.update(() => { }); await sleep(1); };
  return { eng, W, news, rows, written, counts: () => rows().filter(F.wakeCounts).length, of: () => (((entry().stats || {}).wakes) || []).filter(F.wakeCounts).length, stop: async () => { try { await eng.stop(); } catch { } } };
}
/** `b` has a turn out on the account that `a`, the watcher, is billed to */
async function busy({ Dl = null, Sh = null } = {}) { const t = await talks(2), [a, b] = t.all, at = { eng: null }, R = wakeRig(a, t.H, { live: true, channels: () => at.eng, ...(Dl ? { Dl } : {}), ...(Sh ? { Sh } : {}) }); t.yes(b); return { t, a, b, R, at, lift: async () => { await t.spoke(b); await t.again(); }, handed: async (n) => { for (let i = 0; i < 60 && R.posts.length < n; i++) { await R.run(50); await sleep(2); } await R.run(50); } }; }
{
  const receipt = async (Dl, opts, n) => {
    const s = await busy({ Dl }), p = s.R.deliver.deliverToConversation(s.R.cid, 'your draft was turned down', { kind: 'notification', fromName: 'Channels', ...opts }), got = await soon(p, n); await s.lift(); if (!got) await p; s.t.h.off();
    return got ? `${got.v.ok ? 'goes' : got.v.why} ${s.R.posts.length}` : 'waits';
  };
  const QUIET = { noWake: true, spendReason: 'channel-receipt' }, WAKES = { spendReason: 'channel-receipt' };
  const g = await receipt(null, QUIET), o = await receipt(null, { ...WAKES, owesLift: true }), w = await receipt(null, WAKES, 60), x = await receipt(deliverWith('!owesLift && opts.noWake !== true)', '!owesLift)', 'a receipt that waits for a turn'), QUIET, 60);
  ok(g === 'picture-next 0' && o === 'picture-next 0', 'a receipt that may wake nobody is answered at once while another turn is out on its account (a person\'s Approve or Reject waits for that answer), and so is one that may, whose caller owes it to the lift', { g, o });
  ok(w === 'waits' && x === 'waits', 'a sender with nobody behind it waits in its call, as before; RED (a receipt that waits for a turn): the person\'s press stands behind somebody else\'s turn', { w, x });
}
{
  const chain = async (ENGM, n) => { const s = await busy(), P = await panel(s.R, { ...(ENGM ? { ENGM } : {}), cap: 50 }), p = P.news(), got = await soon(p, n), rows = P.rows().map((r) => `${r.lane} ${r.ok} ${!!r.owed}`).join(), lines = P.W.lines.filter((l) => /handed over by itself once/.test(l)).length; await s.lift(); if (!got) await p; await s.handed(1); s.t.h.off(); await P.stop(); return { over: !!got, rows, lines, posts: s.R.posts.length }; };
  const g = await chain(null), x = await chain(engineWith('cardText, channel, owesLift: true }); }', 'cardText, channel }); }', 'a wake that waits on the chain'), 60);
  ok(g.over && g.rows === 'stash false true' && g.lines === 1 && g.posts === 1, 'a channel\'s message for a watcher whose account another turn is out on: its conversation\'s one chain is free at once, its words are owed to that lift, which hands them over by itself', g);
  ok(!x.over, 'RED (the wake waits on the chain): the other watchers of that conversation, and a person\'s press on its Outbox, stand behind it', x);
  const src = read('src/server/channels-outbound.js'), at = src.indexOf("spendReason: 'channel-receipt' }), fromName, cardText"); ok(at > 0 && src.slice(at, at + 160).includes('owesLift: true'), 'the receipt of a person\'s press is sent the same way', { at });
}

console.log('③ what a wake that waits counts');
{
  const scene3 = async ({ ENGM = null, cap = 1, perHour = 0, prompt = false } = {}) => {
    const s = await busy(), P = await panel(s.R, { ...(ENGM ? { ENGM } : {}), cap, perHour }); s.at.eng = P.eng; const o = {};
    await P.news(); o.owed = `${P.counts()} ${P.of()}`;
    if (prompt) { s.R.deliver.drainStash(s.R.cid); await P.written(); o.taken = `${P.counts()} ${P.of()}`; await s.lift(); } else { await s.lift(); await s.handed(1); await P.written(); o.handed = `${s.R.posts.length} ${P.counts()}`; }
    later(61e3); await s.t.again(); await P.news(); await s.handed(prompt ? 1 : 2); now(); s.t.h.off(); await P.written(); await P.stop(); return { ...o, posts: s.R.posts.length, counts: P.counts() };
  };
  const NOTHING = engineWith("refused: words.refused, ...(stashSt && stashSt.lift ? { owed: stashSt.lift } : {}) };   // `owed`: a billed", 'refused: words.refused };   // `owed`: a billed', 'an owed wake counts nothing');
  const g = await scene3(), x = await scene3({ ENGM: NOTHING });
  ok(g.owed === '1 1' && g.handed === '1 1' && g.posts === 1 && g.counts === 1, 'at most once a day: the message that waited for its account counts from the moment it is owed, its hand-over is that one turn, and the next message is held by the cap', g);
  ok(x.owed === '0 0' && x.posts === 2, 'RED (an owed wake counts nothing): a second billed turn goes past «at most once a day»', x);
  const h = await scene3({ cap: 50, perHour: 1 }), hx = await scene3({ cap: 50, perHour: 1, ENGM: NOTHING });
  ok(h.owed === '1 1' && h.posts === 1 && h.counts === 1, 'at most once an hour for a webhook\'s path: the same', h);
  ok(hx.posts === 2, 'RED (it counts nothing): a second one goes in that hour', hx);
  const KEPT = engineWith('settleOwed(ix, entries, false)', 'settleOwed(ix, entries, true)', 'a prompt that bills the cap');
  const p = await scene3({ prompt: true }), px = await scene3({ prompt: true, ENGM: KEPT });
  ok(p.owed === '1 1' && p.taken === '0 0' && p.posts === 1 && p.counts === 1, 'a prompt took its words before the lift: that turn is a person\'s, no wake was made, and the next message still has the day\'s one', p);
  ok(px.taken === '1 1' && px.posts === 0, 'RED (the mark stays): the day\'s one wake is spent on a turn nobody was woken for', px);
}

console.log('④ a yes given back twice waits');
{
  const twice = async (Dl, paced = true) => {
    const t = await talks(1), [a] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }), own = t.H.g.yesStands; let n = 0; t.H.g.yesStands = (q) => (q.fresh ? ++n > 40 : own(q));   // the account it would bill now is never the one that was judged
    if (paced) R.hook.gate = { ok: true, identity: { key: 'made-up-account', name: 'Made-up account' }, hold: 'made-up-yes' };   // …and the line in front of the sweep says yes at once: the sweep's own pace is on trial
    R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
    for (const [key, ms] of [['k1', 1000], ['k2', 9000]]) R.deliver.parkOwedWake(R.cid, { producer: 'test', key, retryInMs: ms, reason: 'paced', meta: { name: 'Made-up worker' } });
    await R.run(2000); t.h.off(); return { n, posts: R.posts.length };
  };
  const l = await twice(null, false), g = await twice(null), x = await twice(deliverWith('      if (putBackNow.delete(cid)) for (const e of retry[cid] || []) wasDue.add(e);', '', 'the one it carried along goes on'));
  ok(l.n === 1 && l.posts === 0, 'a yes given back since another account would pay: the next one is asked behind a newer look at the account, as after every yes', l);
  ok(g.n === 2 && g.posts === 0, 'two wakes in one frame, and who pays is another account each time it is asked behind the claim: asked twice, then half a minute later', g);
  ok(x.n > 4, 'RED (only the wake that was due is paced): the two take turns, and ask without a pause', x);
}

console.log('⑤ who keeps a turn for its lift says so, and hears it however late it comes');
{
  const WDF = 'src/server/worker-dispatch.js', cut = (file, line) => MU.load(file, anchored(read(file), line, '', 'who keeps it does not say so'), 'unsaid-' + path.basename(file, '.js'));
  /** the looks of a guard that was made with the runtime's own timers (the pool engine's): in the leg's hand while it stands */
  const beats = () => { const own = globalThis.setTimeout, due = []; globalThis.setTimeout = (fn, ms, ...a) => { if (ms !== 5000 || !/lookAtPictures\(true\)/.test(String(fn))) return own(fn, ms, ...a); due.push(fn); return { unref() { } }; }; return { next: async () => { for (const fn of due.splice(0)) quietly(fn); await sleep(3); }, end: () => { globalThis.setTimeout = own; } }; };
  const continues = async (ARm) => {
    const sc = await awake(), H = handed(sc), T5 = timedRig(sc, H, { ARm }); sc.quiet.set('signIn', NEVER); T5.arm(); quietly(() => T5.ar.fireNow(sc.sid, 'the pool moved it')); await until(() => H.says.length > 0); await sleep(5);
    for (let i = 0; i < 3; i++) await H.next(); const held = `${H.says.join()} ${T5.sent.length}`; await H.land('signIn'); await until(() => T5.sent.length > 0, 40); await sleep(5); if (typeof T5.ar.stop === 'function') T5.ar.stop(); return { held, goes: T5.sent.length };
  };
  const restarted = async (E) => {
    const b = beats(); try {
      const sc = await restarts({ onPage: true, E }); sc.quiet.set('link', NEVER); const w = quietly(() => sc.go()); await sleep(3); for (let i = 0; i < 3; i++) await b.next(); const held = `${w.waits.map((x) => x.why).join()} ${sc.pg.sent.length}`;
      sc.quiet.clear(); await b.next(); await until(() => sc.pg.sent.length > 0, 40); await sleep(5); return { held, goes: sc.pg.sent.length };
    } finally { b.end(); }
  };
  const compacts = async (Wd) => {
    const sc = await awake(), H = handed(sc), typed = [], woken = [], cid = 'dddddddd-0000-4000-8000-000000000001', pair = { id: 'g-1', members: [{ member: cid, reportedUpTo: 0 }] }; Object.assign(sc.s, { claudeSessionId: cid, backendSessionId: cid, _turnState: 'idle' });
    const ge = { reach: () => 'messageable', sharesGroup: () => true, findPair: () => pair, get: () => pair, sendToAgent: async () => ({ ok: true, group: { id: 'g-1' }, message: { id: 'rec-1', at: 1000 }, woke: [], refused: [], queued: [] }), wake: async (g, m, r) => { woken.push(r.id); return { ok: true }; } };
    const D = Wd.create({ activeSessions: sc.sessions, getGroups: () => ge, getSendUserInput: () => (id, text) => { typed.push(text); return { ok: true }; }, authorizeSpend: (q) => H.g.authorize(q), noteSpend: (r) => H.g.note(r), releaseSpend: (r) => H.g.release(r), log: () => { }, waitMs: 50, awaitEnd: async () => ({ ended: true, result: 'success', ms: 5 }) });
    sc.quiet.set('signIn', NEVER); await D.dispatch({ from: 'aaaaaaaa-0000-4000-8000-0000000000a1', target: { cid, name: 'Worker' }, text: 'the brief' }); await sleep(3); for (let i = 0; i < 3; i++) await H.next(); const held = `${H.says.join()} ${typed.length}`;
    await H.land('signIn'); await until(() => woken.length > 0, 40); D.close(); return { held, goes: `${typed.join()} ${woken.join()}` };
  };
  const g = { a: await continues(AR), b: await restarted(ENGINE), c: await compacts(require(path.join(REPO, WDF))) };
  ok(g.a.held === 'picture-old 0' && g.a.goes === 1 && g.b.held === 'picture-old 0' && g.b.goes === 1 && g.c.held === 'picture-old 0' && g.c.goes === '/compact rec-1', 'a timed continue, a restart of a pool and the compaction a dispatch owes, each refused while what the hub knows is too old, and three looks of the guard pass: each goes at that lift, once', g);
  const x = { a: await continues(cut(AR_REL, "    if (picture) require('./spend-guard.js').noteGateWait(lift, fire.places);")), b: await restarted(engineOf(anchored(engText, "  if (isPictureWhy(why)) require('./spend-guard.js').noteGateWait(why, places);", '', 'a restart kept in silence'), 'restart-in-silence')),
    c: await compacts(cut(WDF, "    if (SA.isPictureWhy(rec.why)) require('./spend-guard.js').noteGateWait(rec.why, rec.places);")) };
  ok(x.a.held === 'picture-old 0' && x.a.goes === 0, 'RED (a continue kept in silence): its lift is said to nobody', x.a);
  ok(x.b.held === 'picture-old 0' && x.b.goes === 0, 'RED (a restart kept in silence): the same', x.b);
  ok(x.c.held === 'picture-old 0' && x.c.goes === ' ', 'RED (an owed compaction kept in silence): the same', x.c);
  // …and a lift said before the ask that was refused has been put away: its gate answered later, and the keepers in the same breath
  const early = async (ARm) => {
    const sc = await awake(), H = handed(sc), own = H.g.authorize; let first = true;
    const T5 = timedRig(sc, H, { ARm, more: { beforeFire: async () => { if (first) sc.quiet.set('signIn', NEVER); first = false; return true; } } });
    H.g.authorize = (o) => { const v = own(o); if (!v.ok && v.places) queueMicrotask(() => { sc.quiet.clear(); GUARD.noteGateFree([v.why], Date.now(), v.places); }); return v; };
    T5.arm(); quietly(() => T5.ar.fireNow(sc.sid, 'the pool moved it')); await until(() => T5.sent.length > 0, 40); await sleep(5); if (typeof T5.ar.stop === 'function') T5.ar.stop(); return { says: H.says.join(), goes: T5.sent.length };
  };
  const e = await early(AR), ex = await early(MU.load(AR_REL, anchored(read(AR_REL), 'if (session._arFiring && !f.behind) {', 'if (false) {', 'a lift that meets the ask in flight'), 'lift-in-flight'));
  ok(e.says.startsWith('allowed,picture-old,allowed') && e.goes === 1, 'a lift said while the refused ask is still being put away: the continue asks behind it, once, and goes', e);
  ok(ex.goes === 0, 'RED (asked while that one is in flight): refused as in flight, and asked by nobody again', ex);
}

console.log('⑥ words filed for a lift while another hand-over is on its way');
{
  const SHF = 'src/server/stash-handover.js', SAY = { kind: 'peer', spendReason: 'peer-message', fromName: 'Tester' };
  const meanwhile = async (Sh) => {
    const s = await busy({ Sh }), said = [], say = async (text) => { const r = await shortly(() => s.R.deliver.deliverToConversation(s.R.cid, text, SAY)); said.push(r.ok ? 'goes' : r.why); if (!r.ok) s.R.keep(text); };   // …its sender files it for the next turn, as every sender does
    await say('the first message'); s.R.hook.onItsWay = async () => { await s.R.run(5); s.a.quiet.set('signIn', NEVER); await say('the second message'); };   // …the first one's answer is on its way back
    await s.lift(); await s.handed(1); await until(() => said.length > 1, 200); const first = s.R.posts.length;
    await s.t.spoke(s.a); await s.t.H.land('signIn'); await s.t.again(); await s.R.run(31e3); await s.handed(2); s.t.h.off();   // (half a minute lies between two posts)
    return { said: said.join(), first, posts: s.R.posts.map((p) => ['first', 'second'].filter((w) => p.text.includes(`the ${w} message`)).join('+')).join(), kept: s.R.kept() };
  };
  const g = await meanwhile(null), x = await meanwhile(MU.load(SHF, anchored(read(SHF), 'const later = ends && q.sids ? ', 'const later = false ? ', 'the end of one ends what came since'), 'ends-the-later'));
  ok(g.said === 'picture-next,picture-old' && g.first === 1 && g.posts === 'first,second' && g.kept === 0, 'a second message, filed for a lift while the first one\'s hand-over is on its way: the end of that one leaves it owed, and its lift hands it over', g);
  ok(x.posts === 'first' && x.kept === 1, 'RED (the end of that hand-over ends the debt of what came since): the second message waits until somebody types there', x);
}

console.log('⑦ what is said of such a wait');
{
  const lib = (f) => import(pathToFileURL(path.join(REPO, 'src', f)).href), dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m, asIs = { t: (s) => s };
  const [CW, JL, WG, zh, ja] = [await lib('lib/channel-words.js'), await lib('lib/jobs-layout.js'), await lib('lib/wake-grant-rows.js'), dictOf(await lib('lib/i18n-zh.js')), dictOf(await lib('lib/i18n-ja.js'))], CC = require(path.join(REPO, 'src/channel-caps.js')), JOB = require(path.join(REPO, 'src/job-model.js'));
  const tail = (why) => JOB.renderNotifStash([{ ts: 1790000000000, jobId: 'jb-1', jobName: 'nightly', text: 'done', held: { kind: 'spend-cap', why } }]);
  const page = { 'a reply that waits': CW.awaitLineText({ state: 'held', account: true }, asIs), 'a line of the job window': JL.deliveryReasonWords({ heldWhy: 'picture-next', parked: true, reason: 'picture-next' }, asIs), 'a wake on a channel\'s card': CC.wakeRefusalText('spend-next', asIs),
    'one notice': WG.waitingWords({ n: 1, code: 'spend-next' }), 'two notices': WG.waitingWords({ n: 2, code: 'spend-next' }).replace(/^2 /, '{n} ') };
  const said = Object.entries(page).map(([k, s]) => [k, /account/.test(s) && /turns? nobody typed/.test(s) && !/spend-next|picture-next|spending limits/.test(s) && [zh, ja].every((d) => typeof d[s] === 'string' && d[s] && d[s] !== s && (!s.includes('{n}') || d[s].includes('{n}')))]);
  ok(said.every(([, right]) => right === true), 'the page says it of a reply, a job\'s line, a channel\'s card and the notices that wait — a turn nobody typed, on one account — with its Chinese and its Japanese, and by no code', { wrong: said.filter(([, r]) => r !== true), page });
  ok(/while another turn nobody typed was out on the same account/.test(tail('picture-next')) && /was not recent enough/.test(tail('picture-old')) && !/spending ceiling/.test(tail('picture-next') + tail('picture-old')), 'the agent that gets its kept notices is told what had held them, by the two causes and never as the spending ceiling', { next: tail('picture-next'), old: tail('picture-old') });
}
diskBack();
report();
