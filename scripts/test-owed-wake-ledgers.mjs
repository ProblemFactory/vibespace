#!/usr/bin/env node
// test-owed-wake-ledgers — B-54e3 c3a (主开发 r18241), lane hub-loop-stalls: IN WHOSE LEDGER A CHANNEL'S WAKE THAT WAITS FOR ITS ACCOUNT COUNTS, AND HOW THAT ENDS.
// test-spend-looks-owed ③ has the conversation's own watcher; here, over the same world (scripts/lib/looks-panel.mjs), the others:
//   ① a watcher of the whole account, of a rule, an «All agents» row, and a digest of the account: the wake counts there from the moment it is owed, once its lift handed it over for good,
//      and no more where a prompt took its words. RED: a ledger that is not walked keeps the day's one wake on a turn nobody was woken for
//   ② the other ways out of the stash: pushed out by its cap, dropped because the agent lost its access — no wake was made, the mark goes; a hand-over that went and was never answered
//      may have been that turn: it counts for good, also across a restart in the middle of it. RED each
//   ③ a receipt that may wake nobody waits for no account, and no lift starts a turn for it
//   ④ what a look missed is read by a read that BEGINS then: a reading and a sign-in, each while an older read is still out
// Every account, room and message is made up; the guard's timers are in the leg's hand. Run: node scripts/test-owed-wake-ledgers.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { read, sleep, M, waitEverySave, scene, wakeRig, diskBack } from './lib/payer-world.mjs';
import { MU, awake, engineOf, ENGINE, engText } from './lib/looks-world.mjs';
import { soon, panel, busy, ENGF } from './lib/looks-panel.mjs';
import { engineSource } from './channels-engine-src.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), ESRC = engineSource(new URL('..', import.meta.url).pathname), DL = 'src/server/conversation-deliver.js', SHF = 'src/server/stash-handover.js';
const engineWith = (from, to, tag) => MU.load(ENGF, anchored(ESRC, from, to, tag), tag.replace(/\W+/g, '-'));
const other = (rel, from, to, tag) => MU.load(rel, anchored(read(rel), from, to, tag), tag.replace(/\W+/g, '-'));

/** a message comes while another turn is out on the watcher's account, `end` is what becomes of its words → how many wakes the watcher's own ledger counts: as it is owed, and after */
const counted = async (end, { ENGM = null, Sh = null, Dl = null, ...o } = {}) => {
  const s = await busy({ Sh, Dl }), own = s.R.deliver.onStash; s.hears = []; s.R.deliver.onStash = (fn) => { s.hears.push(fn); return own(fn); };   // who hears of the stash: a hub started again tells the same ones
  const P = await panel(s.R, { cap: 1, ...(ENGM ? { ENGM } : {}), ...o }); s.at.eng = P.eng;
  await P.news(); if (o.digest) await soon(P.eng.flushScope('im', 'account'));
  const owed = P.counts(); await end(s, P); await P.written(); const r = { owed, after: P.counts(), posts: s.R.posts.length, marks: P.rows().map((w) => typeof w.owed).join() }; s.t.h.off(); await P.stop(); return r;
};
const PROMPT = async (s) => { s.R.deliver.drainStash(s.R.cid); }, LIFT = async (s) => { await s.lift(); await s.handed(1); };

console.log('① whose ledger');
{
  const WHOSE = { 'the whole account': { grain: 'account' }, 'a rule': { grain: 'rule' }, 'All agents': { grain: 'account', everyone: true }, 'a digest of the account': { grain: 'account', digest: true } };
  const g = {}; for (const [who, o] of Object.entries(WHOSE)) { const p = await counted(PROMPT, o), l = await counted(LIFT, o); g[who] = `${p.owed}>${p.after} ${p.posts}, ${l.owed}>${l.after} ${l.posts}`; }
  ok(Object.values(g).every((x) => x === '1>0 0, 1>1 1'), 'a watcher of the whole account, of a rule, an «All agents» row and a digest: owed, the wake counts in that ledger; a prompt that takes the words takes it off, a hand-over by the lift leaves it', g);
  const NOWALK = engineWith('...holders.flatMap(ledgersOf)]) for (const w of', '...[]]) for (const w of', 'the holders are not walked'), NOFAN = engineWith('(w && w.stats ? [w.stats, ...Object.values(w.stats.fan || {})] : [])', '(w && w.stats ? [w.stats] : [])', 'an All row is not walked');
  const x = {}; for (const [who, o] of Object.entries(WHOSE)) x[who] = (await counted(PROMPT, { ...o, ENGM: o.everyone ? NOFAN : NOWALK })).after;
  ok(Object.values(x).every((n) => n === 1), 'RED (that ledger is not walked): the day\'s one wake is spent on a prompt a person typed', x);
}

console.log('② the other ways out of the stash');
{
  const EVICT = async (s) => { for (let i = 0; i < 40; i++) s.R.keep(`made-up notice ${i}`); };
  const DROP = async (s) => { const off = s.R.deliver.registerStashGate((cid, e) => (e.about && e.about.wake ? { drop: true } : null)); s.R.deliver.stashEntries(s.R.cid); off(); };   // as the engine's own gate answers for an agent that lost its access
  const e = await counted(EVICT), d = await counted(DROP), DEAF = engineWith("['drained', 'evicted', 'dropped'].includes(ev) &&", "['drained'].includes(ev) &&", 'an end nobody hears of'), ex = await counted(EVICT, { ENGM: DEAF }), dx = await counted(DROP, { ENGM: DEAF });
  ok([e, d].every((o) => o.owed === 1 && o.after === 0 && o.posts === 0), 'its words were pushed out by the stash\'s cap, or dropped because they no longer reach that conversation: no wake was made of them, it counts nothing', { e, d });
  ok(ex.after === 1 && dx.after === 1, 'RED (the end is not heard): both stand in the cap for good', { ex, dx });
  const LOST = async (s) => { s.R.hook.post = { ok: false, unanswered: true, phase: 'write', reason: 'timeout' }; await s.lift(); await s.handed(1); s.R.deliver.drainStash(s.R.cid); };
  const u = await counted(LOST), ux = await counted(LOST, { Sh: other(SHF, 'e.ref || (e.about && e.about.wake === true && sentUnanswered(r))', 'e.ref', 'a wake that went, unmarked') });
  ok(u.owed === 1 && u.posts === 1 && u.after === 1 && u.marks === 'boolean', 'a hand-over that went and was never answered may have been that turn: a prompt takes the words later, and the wake counts for good', u);
  ok(ux.posts === 1 && ux.after === 0, 'RED (it is not marked as gone out): the account was charged for a turn, and the cap has one more to give', ux);
  // the hub was killed while that hand-over's post was out: its claim stands on the disk, and the next start gives the words back to the prompt
  const KILLED = (Dl) => async (s) => {
    s.R.deliver.claimStash(s.R.cid, s.R.deliver.stashEntries(s.R.cid), 'made-up-post'); await s.R.deliver.whenStashOnDisk();
    const N = wakeRig(s.a, s.t.H, { live: true, channels: () => s.at.eng, from: s.R, ...(Dl ? { Dl } : {}) }); for (const fn of s.hears) N.deliver.onStash(fn); N.deliver.drainStash(N.cid);
  };
  const k = await counted(KILLED(null)), kx = await counted(KILLED(other(DL, "const wake = e.ho !== 'carry' && !!e.about && e.about.wake === true;", 'const wake = false;', 'a killed hand-over, unmarked')));
  ok(k.owed === 1 && k.after === 1 && k.marks === 'boolean', 'the hub was killed with that post out: the next start gives the words back, a prompt takes them, and the wake counts for good', k);
  ok(kx.owed === 1 && kx.after === 0, 'RED (the start marks nothing): the cap forgets the turn that may have been', kx);
}

console.log('③ a receipt that may wake nobody');
{
  const receipt = async (Dl = null) => {
    const s = await busy({ Dl }), text = 'your draft was turned down', r = await s.R.deliver.deliverToConversation(s.R.cid, text, { kind: 'notification', fromName: 'Channels', noWake: true, spendReason: 'channel-receipt' });
    const st = s.R.deliver.stashFor(s.R.cid, { source: 'channel', kind: 'notification', fromName: 'Channels', text }); await s.lift(); if (st.lift) await s.handed(1); else { await sleep(5); await s.R.run(5000); } s.t.h.off();
    return { why: r.why, owed: !!st.lift, posts: s.R.posts.length, waits: s.R.deliver.stashEntries(s.R.cid).length };
  };
  const g = await receipt(), x = await receipt(other(DL, '!opts.parksPicture && opts.noWake !== true && (owesLift', '!opts.parksPicture && (owesLift', 'a receipt owed to a lift'));
  ok(g.why === 'picture-next' && !g.owed && g.posts === 0 && g.waits === 1, 'refused for the turn before it on that account and kept for the next prompt: no lift is told of it, and the end of that other turn starts none for it', g);
  ok(x.owed && x.posts === 1, 'RED (it is owed to the lift): the conversation is woken by a receipt that was to wake nobody', x);
}

console.log('④ what a look missed is read by a read that begins then');
{
  const reading = async (E) => {
    const sc = await awake({ E }), own = fs.promises.readdir, out = []; let reads = 0, hold = true;
    fs.promises.readdir = function (p, ...a) { const go = () => own.call(this, p, ...a); if (path.resolve(String(p)) !== path.resolve(sc.cacheDir)) return go(); reads++; return hold ? new Promise((r) => out.push(() => r(go()))) : go(); };
    try { sc.eng.usageFolder.refresh(); await sleep(1); const asked = sc.eng.readPictureAgain([{ what: 'reading', key: sc.id.B }]); hold = false; for (const go of out.splice(0)) go(); await asked; return reads; } finally { fs.promises.readdir = own; }
  };
  const g = await reading(ENGINE), x = await reading(engineOf(anchored(engText, 'asks.set(k, usageFolder.fresh());', 'asks.set(k, usageFolder.refresh());', 'a read that is out already'), 'joins-a-read'));
  ok(g === 2 && x === 1, 'a reading, while an older read of the folder of readings is out: the folder is read once more behind it. RED (the read that is out is the answer): what came since is not in it', { g, x });
  const signIn = async (Am) => {
    const sc = await scene('own', Am ? { Am } : {}), am = sc.am, a = am.get(sc.id.B), dir = am._acctDir(am._acctBackend(a), a.id); await am.displaySettled();
    am._displayRead(a); const then = am._display.clock(); await am.readSignInAgain(a.id); return am._display.askedSince(dir, then);
  };
  const JOINS = waitEverySave(M.load('src/accounts.js', anchored(read('src/accounts.js'), 'return a ? this._displayRead(a, { after: this._display.clock(), urgent }) : Promise.resolve(null); }', 'return a ? this._displayRead(a) : Promise.resolve(null); }', 'a sign-in read that is out already'), 'joins-a-sign-in').AccountManager);
  const s = await signIn(null), sx = await signIn(JOINS);
  ok(s === true && sx === false, 'a sign-in, while an older read of that account is out: read once more behind it. RED (the read that is out is the answer)', { s, sx });
}
diskBack();
report();
