#!/usr/bin/env node
// test-held-deliver-press — B-54e3 c3a (主开发 r18241), lane hub-loop-stalls: A PERSON'S «Deliver» ON A HELD CHANNEL DIGEST IS THAT PERSON'S TURN.
// Over the one world of the suites of the look, with the real channels engine, deliverer, guard and hand-over (scripts/lib/looks-panel.mjs):
//   ① a digest too old to go by itself waits on For you; while another turn is out on the account the person's Deliver goes at once, and so does the next one a moment later; one digest
//      of a whole account goes the same way, as one block. RED: the engine as it was, where the press was a channel's message like any other: it waits for the other turn
//   ② what is said where a wake does wait: that it goes by itself — in the answer of the press, on the channel, in three languages — and once it has gone the channel says nothing more;
//      that word follows the lift (round 893): a lift that is refused, that finds nobody running, or whose hand-over nobody answered, and a hub that started again, leave «held». RED: the row as it was
//   ③ a flush nobody pressed is a channel's message as ever: it waits, and its lift hands it over
// Every account, room and message is made up; the guard's timers are in the leg's hand. Run: node scripts/test-held-deliver-press.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { REPO, read, until, wakeRig, diskBack } from './lib/payer-world.mjs';
import { MU } from './lib/looks-world.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { soon, panel, busy, ENGF } from './lib/looks-panel.mjs';
import { engineSource } from './channels-engine-src.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), WO = require(path.join(REPO, 'src/write-origin.js'));
const { ok, report } = checker(), ESRC = engineSource(REPO);
const SHF = 'src/server/stash-handover.js', engineWith = (from, to, tag) => MU.load(ENGF, anchored(ESRC, from, to, tag), tag.replace(/\W+/g, '-'));
/** the For you list a held digest is filed on: what the channels engine asks of it */
const forYou = () => { const items = []; return { items, add: (key, it) => { const x = { ...it, key, id: `fy-${items.length + 1}`, status: 'open' }; items.push(x); return x; }, get: (id) => items.find((x) => x.id === id) || null, resolveAnswered: (ids) => { for (const x of items) if (ids.includes(x.id)) x.status = 'answered'; }, onStatus: () => () => { } }; };
/** the watcher's account has a turn of another conversation out; the engine, and why each turn was asked for */
const at = async ({ Sh = null, ...o } = {}) => {
  const s = await busy({ Sh }), P = await panel(s.R, { cap: 50, todos: forYou(), ...o }), asked = [], own = s.t.H.g.authorize; s.at.eng = P.eng;
  s.t.H.g.authorize = (q) => { const v = own(q); asked.push(`${q.reason} ${v.ok ? 'goes' : v.why}`); return v; };
  return { ...s, P, asked, stop: async () => { s.t.h.off(); await P.stop(); } };
};
/** a person's press on this hub's own page, in the chain of its request */
const deliver = async (s, r) => { const got = await soon(s.P.eng.decideRequest(r.id, true, 'user', { person: true, pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }) })); return got ? got.v : { waits: true }; };
const UNSAID = engineWith("const heldPress = (pressed) => (isPress(pressed) ? { spendReason: 'held-deliver' } : null);", 'const heldPress = () => null;', 'a press that is not handed on');

console.log('① a person\'s Deliver goes at once');
{
  const two = async (ENGM) => {
    const s = await at({ rooms: 2, ...(ENGM ? { ENGM } : {}) }), held = await s.P.heldSince(), a = await deliver(s, held[0]), b = await deliver(s, held[1]);
    const o = { said: [a, b].map((d) => (d.delivered ? `went ${d.n}` : d.waits ? 'waits' : `kept (${d.byItself ? 'by itself' : 'next turn'})`)).join(), asked: s.asked.join(), posts: s.R.posts.length, both: ['room', 'room2'].every((id) => s.R.posts.some((p) => p.text.includes(`old words of ${id}`))), status: held.map((r) => s.P.request(r.id).status).join(), a };
    await s.stop(); return o;
  };
  const g = await two(null), x = await two(UNSAID);
  ok(g.said === 'went 1,went 1' && g.asked === 'held-deliver goes,held-deliver goes' && g.posts === 2 && g.both && g.status === 'approved,approved', 'two digests wait on For you, and another conversation\'s automatic turn is out on the account: each Deliver goes at once, the second right behind the first', g);
  ok(x.said === 'kept (by itself),kept (by itself)' && x.asked === 'channel-message picture-next,channel-message picture-next' && x.posts === 0, 'RED (the press is not handed on): both are refused for the turn of somebody else, and sent later by themselves', x);
  const scope = async (ENGM) => { const s = await at({ rooms: 2, grain: 'account', digest: true, ...(ENGM ? { ENGM } : {}) }), held = await s.P.heldSince(), d = await deliver(s, held[0]), o = { requests: held.length, went: d.delivered ? d.n : 0, why: d.why || null, asked: s.asked.join(), posts: s.R.posts.length, both: s.R.posts.length === 1 && ['room', 'room2'].every((id) => s.R.posts[0].text.includes(`old words of ${id}`)) }; await s.stop(); return o; };
  const w = await scope(null), wx = await scope(UNSAID);
  ok(w.requests === 1 && w.went === 2 && w.asked === 'held-deliver goes' && w.both, 'a digest of the whole account: one Deliver, one block with both rooms in it, at once', w);
  ok(wx.went === 0 && wx.asked === 'channel-message picture-next' && wx.posts === 0, 'RED (the press is not handed on): it waits like a channel\'s message', wx);

  console.log('② what is said of a wake that waits');
  ok(x.a.stashed === true && x.a.byItself === true && x.a.note === 'not delivered yet — it goes by itself once what it waits for is over', 'the answer of a press whose block waits for a lift says that it goes by itself, not that it waits for the next turn', { stashed: x.a.stashed, note: x.a.note });
  ok(typeof x.a.why === 'string' && x.a.why !== 'refused' && wx.why === x.a.why, 'and the answer over a digest of the whole account names the same cause, no bare «refused»', { room: x.a.why, digest: wx.why });
  const row = (v) => (v && v.held ? (v.waits ? 'waits' : 'held') : 'nothing'), says = (v) => { const l = v.stats.lastWake; return `${row(v)} ${l.ok ? 'went' : l.waits ? 'waits' : 'held'}`; };   // the list's row, the window's chip
  const told = async (ENGM) => {
    const s = await at(ENGM ? { ENGM } : {}), of = () => says(s.P.eng.conversationView('im', 'room')); let going = null;
    await s.P.news(); const now = of(); s.R.hook.onItsWay = () => { going = of(); }; await s.lift(); await s.handed(1); await s.P.eng.store.index.update(() => { s.P.eng.store.index.entry('im', 'room', { create: false }).stats.wakes.slice(-1)[0].whys = ['a made-up rule']; }); const l = s.P.eng.conversationView('im', 'room').stats.lastWake, o = { now, going, then: of(), posts: s.R.posts.length, lane: l.lane, whys: (l.whys || []).join() }; await s.stop(); return o;
  };
  const t = await told(null), x0 = await told(engineWith("lane: last.handedOverAt ? 'message' : last.lane || null", 'lane: last.lane || null', 'the lane it was refused into')), tx = await told(engineWith('ok: last.ok !== false || !!last.handedOverAt,', 'ok: last.ok !== false,', 'a last wake that hears no hand-over'));
  ok(t.now === 'waits waits' && t.going === 'waits waits' && t.then === 'nothing went' && t.posts === 1, 'the channel\'s row and its window: such a wake waits and goes by itself, also while its lift sends it; once it was handed over neither says anything of it', t);
  ok(t.lane === 'message' && t.whys === 'a made-up rule' && x0.lane === 'stash', 'and its editor says that it went as a message of its own, with the rule it matched; RED (the lane it was refused into): «delivered via the next-turn stash»', { t, x0 });
  ok(tx.posts === 1 && tx.then === 'nothing held', 'RED (the window does not hear of the hand-over): its chip says «last wake held» until the next one', tx);
  /** a wake waits, and `how` its lift ends → what a fresh read says before and after, what an open page shows that asks for nothing, and how often it was told */
  const ends = async (how, o = {}) => {
    const s = await at(o); let P = s.P; const of = () => says(P.eng.conversationView('im', 'room'));
    await P.news(); const now = `${of()}, page ${row(P.page())}`, was = P.W.said.length; P = (await how(s)) || P; const v = P.page(), after = { now, then: of(), page: v ? row(v) : 'not told', told: P === s.P ? P.W.said.length - was : 0, posts: s.R.posts.length, keeps: s.R.deliver.stashEntries(s.R.cid).length };
    if (P !== s.P) await P.stop(); await s.stop(); return after;
  };
  const over = async (s, ms = 1) => { await s.lift(); await s.R.run(ms); await until(() => s.R.logs.some((l) => /the next prompt re-arms it|go with its next turn, not by themselves/.test(l))); await s.P.written(); };   // the journal says that wait's end
  const ROADS = {
    'refused for paid overage': async (s) => { s.R.hook.gate = { ok: false, why: 'overage-in-use', reason: 'that account bills paid overage' }; await over(s); },
    'nobody running': async (s) => { s.R.up.delete(s.R.cid); s.a.sessions.delete(s.a.sid); await over(s, 61e3); },
    'nobody answered': async (s) => { s.R.hook.post = { ok: false, unanswered: true, phase: 'write', reason: 'timeout' }; await over(s); },
  };
  const MARK = engineWith(" && !!deliver && typeof deliver.waitsForLift === 'function' && deliver.waitsForLift(lw.owed); }", '; }', 'a row that goes by its mark'), MUTE = MU.load(SHF, anchored(read(SHF), 'ch.noteLiftOver(left);', 'void 0;', 'an engine that is not told'), 'not-told');
  for (const [how, road] of Object.entries(ROADS)) {
    const g = await ends(road), r = await ends(road, { ENGM: MARK }), m = await ends(road, { Sh: MUTE });
    ok(g.now === 'waits waits, page waits' && g.then === 'held held' && g.page === 'held' && g.told === 1 && g.keeps === 1 && g.posts === (how === 'nobody answered' ? 1 : 0), `a lift that ends so, ${how}: nothing goes by itself any more, the row and the window say «held», and an open page is told once`, g);
    ok(r.then === 'waits waits' && m.then === 'held held' && m.page === 'waits', `RED (${how}): a row that goes by its mark alone promises what nobody does; an engine that is not told leaves the promise on an open page`, { r, m });
  }
  let looked = null; const back = await ends(async (s) => { s.R.up.delete(s.R.cid); await s.lift(); await s.R.run(1000); looked = { says: says(s.P.eng.conversationView('im', 'room')), posts: s.R.posts.length }; s.R.up.add(s.R.cid); await s.R.run(30e3); await s.handed(1); await s.P.written();
    await untilFact(() => row(s.P.page()) === 'nothing', 'the open page to be told that it went'); });   // told behind the hand-over's own record: a page asks for nothing
  ok(looked.says === 'waits waits' && looked.posts === 0 && back.then === 'nothing went' && back.posts === 1 && back.page === 'nothing', 'while its conversation is looked for, it goes by itself: the word stands, and it does', { looked, back });
  const anew = (ENGM) => async (s) => { await s.P.stop(); await s.R.deliver.whenStashOnDisk({ timeoutMs: 5000 }); s.R.view.close(); const R = wakeRig(s.a, s.t.H, { live: true, from: s.R, channels: () => s.at.eng }), P = await panel(R, { cap: 50, from: s.P, ...(ENGM ? { ENGM } : {}) }); s.R = R; s.at.eng = P.eng; return P; };
  const n = await ends(anew(null)), nx = await ends(anew(MARK), { ENGM: MARK });
  ok(n.now === 'waits waits, page waits' && n.then === 'held held' && n.keeps === 1, 'a hub that started again over the same files: the words lie there still, nobody waits for that lift, and the row says «held»', n);
  ok(nx.then === 'waits waits' && nx.keeps === 1, 'RED (its mark alone): the promise stands for as long as nobody types there', nx);
  const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m, lib = async (f) => dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)), dicts = [await lib('i18n-zh.js'), await lib('i18n-ja.js')];
  const KEYS = { 'src/lib/user-todos-actions.js': ['Not delivered yet ({why}) — they go by themselves as soon as that is over'], 'src/lib/channel-window.js': ['last wake waits, goes by itself', 'Last wake waits and goes by itself: {why}'], 'src/lib/channel-filter-editor.js': ['Last wake waits and goes by itself: {why}', 'Last wake: {n} message(s) delivered via {lane}', 'Last wake: {n} message(s) delivered via {lane} — {why}'], 'src/lib/channels-panel.js': ['last wake waits, goes by itself'] };
  const bad = Object.entries(KEYS).flatMap(([f, ks]) => ks.filter((k) => !read(f).includes(`t('${k}'`) || !dicts.every((d) => typeof d[k] === 'string' && d[k] !== k && d[k].includes('{why}') === k.includes('{why}'))).map((k) => [f, k]));
  ok(bad.length === 0, 'the toast of the press, the channel\'s window, its editor and its row each have the sentence, with its Chinese and its Japanese', bad);
}

console.log('③ what nobody pressed is a channel\'s message as ever');
{
  const flushed = async ({ grain = 'conversation', digest = false } = {}) => {
    const s = await at({ grain, digest }); await s.P.news(); if (digest) await soon(s.P.eng.flushScope('im', 'account'));   // (the digest's own timer calls this)
    const asked = s.asked.join(), before = s.R.posts.length; await s.lift(); await s.handed(1); const o = { asked, before, after: s.R.posts.length }; await s.stop(); return o;
  };
  const m = await flushed(), d = await flushed({ grain: 'account', digest: true });
  ok([m, d].every((o) => o.asked === 'channel-message picture-next' && o.before === 0 && o.after === 1), 'a message of a room, and a digest whose window is over: each waits for the other turn, and its lift hands it over by itself', { m, d });
  const s = await at(), held = await s.P.heldSince(), r = await soon(s.P.eng.decideRequest(held[0].id, true, 'user', { person: true, pressed: { at: Date.now(), page: true } })); await s.stop();
  ok(!!r && r.v.delivered === false && s.asked.join() === 'channel-message picture-next' && s.R.posts.length === 0, 'something that only looks like a press, minted at no door, presses nothing', { r, asked: s.asked });
}
diskBack();
report();
