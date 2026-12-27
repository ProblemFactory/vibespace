#!/usr/bin/env node
// test-held-deliver-press — B-54e3 c3a (主开发 r18241), lane hub-loop-stalls: A PERSON'S «Deliver» ON A HELD CHANNEL DIGEST IS THAT PERSON'S TURN.
// Over the one world of the suites of the look, with the real channels engine, deliverer, guard and hand-over (scripts/lib/looks-panel.mjs):
//   ① a digest too old to go by itself waits on For you; while another turn is out on the account the person's Deliver goes at once, and so does the next one a moment later; one digest
//      of a whole account goes the same way, as one block. RED: the engine as it was, where the press was a channel's message like any other: it waits for the other turn
//   ② what is said where a wake does wait: that it goes by itself — in the answer of the press, on the channel, in three languages — and once it has gone the channel says nothing more
//   ③ a flush nobody pressed is a channel's message as ever: it waits, and its lift hands it over
// Every account, room and message is made up; the guard's timers are in the leg's hand. Run: node scripts/test-held-deliver-press.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { REPO, read, diskBack } from './lib/payer-world.mjs';
import { MU } from './lib/looks-world.mjs';
import { soon, panel, busy, ENGF } from './lib/looks-panel.mjs';
import { engineSource } from './channels-engine-src.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), WO = require(path.join(REPO, 'src/write-origin.js'));
const { ok, report } = checker(), ESRC = engineSource(REPO);
const engineWith = (from, to, tag) => MU.load(ENGF, anchored(ESRC, from, to, tag), tag.replace(/\W+/g, '-'));
/** the For you list a held digest is filed on: what the channels engine asks of it */
const forYou = () => { const items = []; return { items, add: (key, it) => { const x = { ...it, key, id: `fy-${items.length + 1}`, status: 'open' }; items.push(x); return x; }, get: (id) => items.find((x) => x.id === id) || null, resolveAnswered: (ids) => { for (const x of items) if (ids.includes(x.id)) x.status = 'answered'; }, onStatus: () => () => { } }; };
/** the watcher's account has a turn of another conversation out; the engine, and why each turn was asked for */
const at = async (o = {}) => {
  const s = await busy(), P = await panel(s.R, { cap: 50, todos: forYou(), ...o }), asked = [], own = s.t.H.g.authorize; s.at.eng = P.eng;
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
  const scope = async (ENGM) => { const s = await at({ rooms: 2, grain: 'account', digest: true, ...(ENGM ? { ENGM } : {}) }), held = await s.P.heldSince(), d = await deliver(s, held[0]), o = { requests: held.length, went: d.delivered ? d.n : 0, asked: s.asked.join(), posts: s.R.posts.length, both: s.R.posts.length === 1 && ['room', 'room2'].every((id) => s.R.posts[0].text.includes(`old words of ${id}`)) }; await s.stop(); return o; };
  const w = await scope(null), wx = await scope(UNSAID);
  ok(w.requests === 1 && w.went === 2 && w.asked === 'held-deliver goes' && w.both, 'a digest of the whole account: one Deliver, one block with both rooms in it, at once', w);
  ok(wx.went === 0 && wx.asked === 'channel-message picture-next' && wx.posts === 0, 'RED (the press is not handed on): it waits like a channel\'s message', wx);

  console.log('② what is said of a wake that waits');
  ok(x.a.stashed === true && x.a.byItself === true && x.a.note === 'not delivered yet — it goes by itself once what it waits for is over', 'the answer of a press whose block waits for a lift says that it goes by itself, not that it waits for the next turn', { stashed: x.a.stashed, note: x.a.note });
  const told = async (ENGM) => {
    const s = await at(ENGM ? { ENGM } : {}), of = () => { const v = s.P.eng.conversationView('im', 'room'), l = v.stats.lastWake; return `${v.held ? (v.waits ? 'waits' : 'held') : 'nothing'} ${l.ok ? 'went' : l.waits ? 'waits' : 'held'}`; };
    await s.P.news(); const now = of(); await s.lift(); await s.handed(1); await s.P.written(); const o = { now, then: of(), posts: s.R.posts.length }; await s.stop(); return o;
  };
  const t = await told(null), tx = await told(engineWith('ok: last.ok !== false || !!last.handedOverAt,', 'ok: last.ok !== false,', 'a last wake that hears no hand-over'));
  ok(t.now === 'waits waits' && t.then === 'nothing went' && t.posts === 1, 'the channel\'s row and its window: such a wake waits and goes by itself; once it was handed over neither says anything of it', t);
  ok(tx.posts === 1 && tx.then === 'nothing held', 'RED (the window does not hear of the hand-over): its chip says «last wake held» until the next one', tx);
  const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m, lib = async (f) => dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)), dicts = [await lib('i18n-zh.js'), await lib('i18n-ja.js')];
  const KEYS = { 'src/lib/user-todos-actions.js': ['Not delivered yet ({why}) — they go by themselves as soon as that is over'], 'src/lib/channel-window.js': ['last wake waits, goes by itself', 'Last wake waits and goes by itself: {why}'], 'src/lib/channel-filter-editor.js': ['Last wake waits and goes by itself: {why}'], 'src/lib/channels-panel.js': ['last wake waits, goes by itself'] };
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
