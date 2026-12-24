#!/usr/bin/env node
// test-channel-thread-onward.mjs — A LONG THREAD OF A SERVICE THAT ANSWERS IT FROM ITS FIRST REPLY ON (row B-24f6). Slack does (`threads.order: 'oldest'`). The walk took its
// first page for the newest one: a long thread showed that page, or two, and every later load found nothing newer on the first page than what it held, and ended.
//   ① a thread of 120 replies loaded once: every reply, in the order said, none older asked for; a reply said later is brought by one request
//   ② a thread that a release cut short, a later reply of it held beside (one shown in the channel too): the next load brings what lies between, with no press; what is
//      older than its last walk wakes nobody, what is newer does. RED: the place taken from the newest reply held; no line between the two
//   ③ the service refuses the second page: what came stands, the thread says that later replies are still being fetched (to the window and to an agent), and the hub's
//      own pass goes on from there. RED: no place kept. The thread gone at the service meanwhile: it says so no longer. RED: it is asked for at every pass. The mark that
//      makes the hub go on lost, as where the service refuses the whole conversation: the next whole fetch of the conversation sets it again. RED: it stays lost
//   ⑤ a thread begun while the program was off: the hourly look finds it, and a reply said since the look before is news, one from before that is not.
//      RED: only what is younger than one look's distance
// The REAL engine and store over a folder, the REAL Slack adapter over the recorded service (scripts/fixtures/slack-vendor.cjs). In process; no vendor.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { require, REPO, CH, ENG, makeRecord, MIN, T0, NOW, A, AGP, AG, world, engineWith } from './channel-files-world.mjs';

const { ok, report } = checker();
const slack = require(`${REPO}/src/channels/slack.js`);
const { createSlackVendor, FX, TOKEN } = require(`${REPO}/scripts/fixtures/slack-vendor.cjs`);

/** Slack's name of a message said at `at`; `n` tells two of one second apart */
const tsAt = (at, n = 0) => `${Math.floor(at / 1000)}.${String(100 + n).padStart(6, '0')}`;
const msOf = (ts) => Math.round(Number(ts) * 1000);
const ROOT_TS = tsAt(T0 + 5 * MIN), OLD = Array.from({ length: 120 }, (_, i) => tsAt(T0 + (20 + i) * MIN, i));
const raw = (ts) => ({ type: 'message', ts, thread_ts: ROOT_TS, user: 'U0BOB0001', text: ts === ROOT_TS ? 'the question' : msOf(ts) < NOW - 60 * MIN ? `an old reply ${ts}` : `a new reply ${ts}` });
/** the same message as the log holds it */
const held = (conv, ts, more = {}) => makeRecord({ adapterId: A, convId: conv, vendorId: ts, at: msOf(ts), author: { id: 'U0BOB0001', name: 'Bob', isSelf: false, isBot: false }, text: raw(ts).text, ...more });
const reply = (conv, ts) => held(conv, ts, { threadKey: ROOT_TS, root: ROOT_TS, replyTo: ROOT_TS });

/** a channel with one thread: `said` = its replies at the service, `log` = those the log holds; `refuse` = the request for a page of it (from 1) that is refused;
 *  `begun: false` = the log holds its first message from before there was a reply */
async function channel(E, conv, { said, log = [], refuse = 0, begun = true }) {
  const v = createSlackVendor(), asked = [], thread = { ok: true, messages: [ROOT_TS, ...said].map(raw) };
  FX.replies = { ...(FX.replies || {}), [`${conv}|${ROOT_TS}`]: thread };
  const fetch = (url, init) => {
    if (!String(url).endsWith('/conversations.replies')) return v.fetchFn(url, init);
    asked.push(new URLSearchParams(String(init.body)).get('oldest'));
    if (asked.length === refuse) throw new Error('made up: the line broke');
    return v.fetchFn(url, init);
  };
  const plain = [0, 1, 2, 3].map((m) => held(conv, tsAt(T0 + m * MIN))), root = held(conv, ROOT_TS, begun ? { threadKey: ROOT_TS } : {});
  const { filePlacements, ...threads } = slack.caps.threads;   // (this world's service takes no files)
  const w = await world(E, conv, [conv, [[conv, [...plain, root, ...log.map((ts) => reply(conv, ts))], [{ vendorId: tsAt(T0), threadKey: 'by-its-side-line' }]]]], {
    settings: { 'channels.pushCoalesceSeconds': 0 }, caps: { threads },
    verbs: (x, deps) => {
      const token = { access_token: TOKEN, user: 'U0SELF001', team: 'T0ACME001', teamName: 'Acme', userId: 'T0ACME001/U0SELF001', label: 'Acme', scopes: FX.scopesHeader.split(',') };
      const s = slack.create({ id: conv }, { ...deps, now: () => x.now || NOW, fetch, tokens: { read: () => ({ token, why: null }), write: async () => {}, clear: async () => {} }, meter: () => {} });
      return { threadHistory: (...a) => s.threadHistory(...a), recentRoots: async () => ({ records: [held(conv, ROOT_TS, { threadKey: ROOT_TS })] }) };
    },
  });
  w.asked = asked;
  w.say = (ts) => thread.messages.push(raw(ts));
  w.deleted = () => { delete FX.replies[`${conv}|${ROOT_TS}`]; };
  w.row = () => w.eng.store.index.entry(A, conv);
  w.load = () => w.eng.threadRefresh(A, conv, ROOT_TS);
  w.later = (min) => { w.now = (w.now || NOW) + min * MIN; };
  /** the thread as a window reads it, whole: the replies held, those of the service that are not, whether they stand in the order said */
  w.read = async () => {
    let before = {}, ids = [], first = null;
    for (let i = 0; i < 10; i++) { const r = await w.eng.threadRead(A, conv, ROOT_TS, { limit: 50, ...before }); first = first || r; const got = r.records.filter((x) => x.vendorId !== ROOT_TS); if (!got.length) break; ids = [...got.map((x) => x.vendorId), ...ids]; before = { before: got[0].at, beforeId: got[0].vendorId }; if (r.exhausted) break; }   // (its first page brings the thread's first message too)
    const all = thread.messages.map((m) => m.ts).filter((x) => x !== ROOT_TS), have = ids;
    return { count: first.thread.count, missing: all.filter((x) => !have.includes(x)).length, inOrder: have.join() === all.filter((x) => have.includes(x)).join(), more: !!first.thread.more, first: have[0] };
  };
  /** an agent is woken for every message of this channel that says «reply» */
  w.follow = async () => {
    const fr = await w.eng.setFilter(A, conv, { rules: [{ kind: 'keyword', value: 'reply' }] }), scope = { kind: 'conversation', convId: conv };
    const ac = await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]);
    const wt = await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', mode: 'filtered', filterId: fr.filter && fr.filter.id, dailyWakeCap: 100 }]);
    await w.eng.settleWakes(); w.woke.length = 0;
    return !!(fr.ok && ac.ok && wt.ok);
  };
  /** what woke the agent since: how many times, and with an old reply or a new one in its words */
  w.heard = async () => { await w.eng.settleWakes(); const text = w.woke.map((x) => x.text).join('\n'), out = { times: w.woke.length, old: /an old reply/.test(text), fresh: /a new reply/.test(text), words: text.slice(0, 4000) }; w.woke.length = 0; return out; };
  return w;
}
const LINE = 'const feedLine = onward ? backlogTo : ', PLACE = 'const anchor = onward ? place0 && place0.to : ', KEPT = 'if (onward) await writeThreadPlace(';

console.log('① a thread of 120 replies');
{
  const w = await channel(ENG, 'C0LONG01', { said: OLD });
  const r = await w.load(), a = await w.read(), n = w.asked.length;
  ok(r.ok && r.appended === 120 && !r.more && a.count === 120 && a.missing === 0 && a.inOrder && !a.more && n === 3, `loaded once, every reply is there, in the order it was said (${n} requests)`, { r, a, n });
  const up = await w.eng.threadOlder(A, 'C0LONG01', ROOT_TS, { before: msOf(a.first), beforeId: a.first, limit: 50 });
  ok(up.vendorHasNoOlder === true && w.asked.length === n, 'scrolled to its first reply: nothing older is there, and the service is not asked', { up: { ok: up.ok, none: up.vendorHasNoOlder }, asked: w.asked.length });
  w.later(5); const said = tsAt(w.now - MIN); w.say(said);
  const r2 = await w.load(), b = await w.read();
  ok(r2.appended === 1 && b.count === 121 && b.missing === 0 && w.asked.length === n + 1 && w.asked.at(-1) === OLD.at(-1), 'a reply said later is brought by one request, asked from the last one held', { r2, b, asked: w.asked });
  await w.end();
}

console.log('② a thread that a release cut short');
{
  const before = tsAt(NOW - 10 * MIN), after = tsAt(NOW - 2 * MIN), said = [...OLD, before, after];
  // the first fifty are held and the eightieth, which was shown in the channel too; its last walk, five minutes ago, brought nothing
  const cut = async (E, conv) => {
    const w = await channel(E, conv, { said, log: [...OLD.slice(0, 50), OLD[79]] });
    await w.eng.store.index.update(() => { w.eng.store.index.entry(A, conv).threadWalks = { [ROOT_TS]: NOW - 5 * MIN }; });
    const out = { follows: await w.follow(), was: (await w.read()).missing }; out.load = await w.load(); Object.assign(out, await w.read(), { heard: await w.heard(), asked: w.asked.length });
    await w.end(); return out;
  };
  const g = await cut(ENG, 'C0CUT001'), r = await cut(engineWith('newest-held', PLACE, 'const anchor = '), 'C0CUT002'), all = await cut(engineWith('no-line', LINE, 'const feedLine = onward ? 0 : '), 'C0CUT003');
  ok(g.follows && g.was === 71 && g.load.ok && g.load.appended === 71 && g.missing === 0 && g.inOrder && g.count === 122, 'the next load brings every reply that was missing, those between too', g);
  ok(g.heard.times === 1 && g.heard.fresh, 'an agent that follows the channel is woken once, by the reply said since the last walk', g.heard);
  ok(!g.heard.old, 'and hears nothing of the old ones: they are a backlog', g.heard);
  ok(r.load.ok && r.missing === 29, `RED, the place taken from the newest reply held: ${r.missing} replies before it never come`, r);
  ok(all.missing === 0 && all.heard.old, 'RED, no line between backlog and news: the old replies wake the agent', all.heard);
}

console.log('③ the service refuses the second page');
{
  const stopped = async (E, conv) => {
    const w = await channel(E, conv, { said: OLD, refuse: 2 }), out = { follows: await w.follow() };
    const r = await w.load(); out.first = { ok: r.ok, code: r.code }; Object.assign(out.first, await w.read());
    const ag = await w.eng.readThreadFor(AG, A, conv, ROOT_TS); out.agent = { more: !!(ag.thread || {}).more, note: ag.note || null };
    w.later(5); await w.eng.pass(A, { force: true }); out.from = w.asked[2] || null; out.then = await w.read(); out.heard = await w.heard(); out.asked = w.asked.length;
    await w.end(); return out;
  };
  const g = await stopped(ENG, 'C0STOP01'), r = await stopped(engineWith('no-place', KEPT, 'if (!onward) await writeThreadPlace('), 'C0STOP02');
  ok(g.follows && !g.first.ok && g.first.code === 'transport' && g.first.count === 49 && g.first.inOrder && g.first.more, 'what came stands, and the thread says that later replies are still being fetched', g.first);
  ok(g.agent.more && /still being fetched/.test(g.agent.note || ''), 'an agent that reads the thread is told so', g.agent);
  ok(g.from === OLD[48] && g.then.count === 120 && g.then.missing === 0 && !g.then.more && g.asked === 4, 'the hub goes on by itself, from the last reply held, to the end of the thread', g);
  ok(g.heard.times === 0, 'none of it wakes anybody', g.heard);
  ok(!r.first.more && r.then.count === 49, `RED, no place kept: nothing says that replies are missing, and the pass brings none (${r.then.count} of 120)`, r);
  // the thread is deleted at the service before the hub goes on
  const gone = async (E, conv) => { const w = await channel(E, conv, { said: OLD, refuse: 2 }); await w.load(); const was = (await w.read()).more; w.deleted(); for (let i = 0; i < 3; i++) { w.later(5); await w.eng.pass(A, { force: true }); } const out = { was, asked: w.asked.length, is: (await w.read()).more }; await w.end(); return out; };
  const d = await gone(ENG, 'C0GONE01'), dr = await gone(engineWith('says-it-still', "if (p && p.more) { const { more, ...at } = p;", "if (false) { const { more, ...at } = p;"), 'C0GONE02');
  ok(d.was && d.asked === 3 && !d.is, 'the service gives the thread no more: nothing says any longer that its later replies are being fetched', d);
  ok(dr.asked > 3, `RED, the place left as it was: each whole fetch of the conversation owes the thread again, and it is asked for at every pass (${dr.asked} requests)`, dr);
  const lost = async (E, conv) => { const w = await channel(E, conv, { said: OLD, refuse: 2 }); await w.load(); await w.eng.store.index.update(() => { delete w.row().threadOwed; }); const out = { lost: (await w.read()).more }; for (let i = 0; i < 3; i++) { w.later(5); await w.eng.pass(A, { force: true }); } Object.assign(out, await w.read()); await w.end(); return out; };
  const l = await lost(ENG, 'C0LOST01'), lr = await lost(engineWith('stays-lost', 'if (complete) oweThreadPlaces(en);', ''), 'C0LOST02');
  ok(!l.lost && l.count === 120 && l.missing === 0 && !l.more, 'the mark that makes the hub go on is lost: it says nothing meanwhile, and the next whole fetch of the conversation owes the thread again', l);
  ok(lr.count === 49, `RED, not set again: ${lr.missing} replies never come`, lr);
}

console.log('④ what a service may declare');
{
  const row = (threads) => { try { CH.validateCaps('slack', { ...slack.caps, threads: { ...slack.caps.threads, ...threads } }); return null; } catch (e) { return String(e.message); } };
  ok(row({}) === null && slack.caps.threads.order === 'oldest', 'Slack declares that it answers a thread from its first reply on', row({}));
  ok(/caps\.threads\.order/.test(row({ order: 'any' }) || '') && /caps\.threads\.order/.test(row({ listing: 'inline' }) || ''), 'an unknown order is refused by name, and one on a listing that has no walk', [row({ order: 'any' }), row({ listing: 'inline' })]);
}

console.log('⑤ a thread begun while the program was off');
{
  // the last look was ninety minutes ago; two replies since the thread began, one from before that look (its page did not show the thread yet), one from after it
  const before = tsAt(NOW - 100 * MIN), after = tsAt(NOW - 75 * MIN);
  const born = async (E, conv) => {
    const w = await channel(E, conv, { said: [before, after], begun: false });
    await w.eng.store.index.update(() => { Object.assign(w.row(), { threadRecheckAt: NOW - 90 * MIN, walkedAt: T0 + 10 * MIN }); });
    const out = { follows: await w.follow() };
    for (let i = 0; i < 3; i++) { w.later(1); await w.eng.pass(A, { force: true }); }
    Object.assign(out, await w.read(), { heard: await w.heard() }); out.tells = [before, after].map((x) => out.heard.words.includes(x)); await w.end(); return out;
  };
  const g = await born(ENG, 'C0BORN01'), r = await born(engineWith('one-look-back', 'looked > 0 ? Math.min(cadence, looked - Feed.RANGE_SLACK_MS) : cadence', 'cadence'), 'C0BORN02');
  ok(g.follows && g.count === 2 && g.missing === 0 && g.heard.times === 1 && g.tells.join() === 'false,true', 'the hourly look finds it, both replies come, and the agent that follows the channel is woken by the one said since the look before', g);
  ok(r.count === 2 && r.heard.times === 0, 'RED, only what is younger than one look\'s distance: the reply comes, and nobody is told', r);
}
report();
