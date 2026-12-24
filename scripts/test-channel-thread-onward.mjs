#!/usr/bin/env node
// test-channel-thread-onward.mjs — A LONG THREAD OF A SERVICE THAT ANSWERS IT FROM ITS FIRST REPLY ON (row B-24f6). Slack does (`threads.order: 'oldest'`). The walk took its
// first page for the newest one: a long thread showed that page, or two, and every later load found nothing newer on the first page than what it held, and ended.
//   ① a thread of 120 replies loaded once: every reply, in the order said, none older asked for; an open pane is told after the first page (RED: only at the end); a reply said
//      later is brought by one request. An agent's load ends with the agents' share of the minute, and says that later replies come. RED: it asks on. An agent's plain read of
//      the channel then shows what was said last, not what was written last (RED: the old replies alone), and after a start the other threads are found still (RED: not one)
//   ② a thread that a release cut short, a later reply of it held beside (one shown in the channel too): the next load brings what lies between, with no press; what is
//      older than its last walk wakes nobody, what is newer does. RED: the place taken from the newest reply held; no line between the two
//   ③ the service refuses the second page: what came stands, the thread says that later replies are still being brought (to the window and to an agent), and the hub's
//      own pass goes on from there. RED: no place kept. A conversation that is paused, an account that is off: it says that they come once it is read again (RED: that
//      they are being brought). The thread gone at the service meanwhile: it says that the service does not give them, whoever asked. RED: it is asked for at every pass;
//      a press leaves the words. The mark that
//      makes the hub go on lost, as where the service refuses the whole conversation: the next whole fetch of the conversation sets it again. RED: it stays lost
//   ⑤ a thread begun while the program was off: the hourly look finds it, and a reply said since the look before is news, one from before that is not.
//      RED: only what is younger than one look's distance. The same where its first message was stored with its thread, and a person opens it (RED)
//   ⑥ a night off: first messages that came into the log with their replies said already are owed them, and those replies are news. RED: nobody owes them. Thirty such
//      threads wake an agent once (RED: one by one); a long one takes five requests of a pass (RED: all it needs) and
//      is one wake all the same (RED: one a pass)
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
const raw = (ts, root = ROOT_TS) => ({ type: 'message', ts, thread_ts: root, user: 'U0BOB0001', text: ts === root ? 'the question' : msOf(ts) < NOW - 60 * MIN ? `an old reply ${ts}` : `a new reply ${ts}` });
/** the same message as the log holds it */
const held = (conv, ts, more = {}) => makeRecord({ adapterId: A, convId: conv, vendorId: ts, at: msOf(ts), author: { id: 'U0BOB0001', name: 'Bob', isSelf: false, isBot: false }, text: raw(ts).text, ...more });
const reply = (conv, ts) => held(conv, ts, { threadKey: ROOT_TS, root: ROOT_TS, replyTo: ROOT_TS });

/** a channel with one thread: `said` = its replies at the service, `log` = those the log holds; `refuse` = the request for a page of it (from 1) that is refused;
 *  `begun: false` = the log holds its first message from before there was a reply; `brings` = what the channel's next fetch brings; `cost` = a request's price in the minute */
async function channel(E, conv, { said = [], log = [], refuse = 0, begun = true, brings = [], cost = 0, limits = null }) {
  const v = createSlackVendor(), asked = [], thread = { ok: true, messages: [ROOT_TS, ...said].map((ts) => raw(ts)) };
  FX.replies = { ...(FX.replies || {}), [`${conv}|${ROOT_TS}`]: thread };
  let w = null; const tells = () => w.told.filter((m) => m && Array.isArray(m.changedKeys) && m.changedKeys.includes(`${A}/${conv}`)).length, toldBy = [];   // …and what the windows were told of this conversation when it was asked
  const fetch = (url, init) => {
    if (!String(url).endsWith('/conversations.replies')) return v.fetchFn(url, init);
    asked.push(new URLSearchParams(String(init.body)).get('oldest')); toldBy.push(tells());
    if (asked.length === refuse) throw new Error('made up: the line broke');
    return v.fetchFn(url, init);
  };
  const plain = [0, 1, 2, 3].map((m) => held(conv, tsAt(T0 + m * MIN))), root = held(conv, ROOT_TS, begun ? { threadKey: ROOT_TS } : {});
  const { filePlacements, ...threads } = slack.caps.threads;   // (this world's service takes no files)
  w = await world(E, conv, [conv, [[conv, [...plain, root, ...log.map((ts) => reply(conv, ts))], [{ vendorId: tsAt(T0), threadKey: 'by-its-side-line' }]]]], {
    settings: { 'channels.pushCoalesceSeconds': 0 }, caps: { threads }, limits,
    verbs: (x, deps) => {
      const token = { access_token: TOKEN, user: 'U0SELF001', team: 'T0ACME001', teamName: 'Acme', userId: 'T0ACME001/U0SELF001', label: 'Acme', scopes: FX.scopesHeader.split(',') };
      const s = slack.create({ id: conv }, { ...deps, now: () => x.now || NOW, fetch, tokens: { read: () => ({ token, why: null }), write: async () => {}, clear: async () => {} }, meter: (n) => deps.meter(n * cost) });
      const history = async (_c, { anchor }) => ({ records: anchor === 'top' ? [] : brings, anchor: 'top', reachedAnchor: true, complete: true });
      return { ...(brings.length ? { history } : {}), threadHistory: (...a) => s.threadHistory(...a), recentRoots: async () => ({ records: [held(conv, ROOT_TS, { threadKey: ROOT_TS })] }) };
    },
  });
  w.asked = asked; w.toldBy = toldBy; w.tells = tells;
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
    return { count: first.thread.count, missing: all.filter((x) => !have.includes(x)).length, inOrder: have.join() === all.filter((x) => have.includes(x)).join(), more: (first.gaps || []).some((s) => s.later && s.state === 'open'), waits: (first.gaps || []).some((s) => s.later && s.state === 'waits'), ended: ((first.gaps || []).find((s) => s.later && s.state === 'ended') || {}).code || null, first: have[0] };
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
  w.heard = async () => { await w.eng.settleWakes(); const text = w.woke.map((x) => x.text).join('\n'), out = { times: w.woke.length, old: /an old reply/.test(text), fresh: /a new reply/.test(text), words: text.slice(0, 12000) }; w.woke.length = 0; return out; };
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
  // the windows are told once the first page stands: a person waits before the pane, and the rest may take half a minute
  const drawn = async (E, conv) => { const x = await channel(E, conv, { said: OLD }); await x.eng.settleWakes(); const from = x.tells(); await x.load(); const out = { asked: x.asked.length, before2: x.toldBy[1] - from, before3: x.toldBy[2] - from, end: x.tells() - from }; await x.end(); return out; };
  const d = await drawn(ENG, 'C0LONG02'), dr = await drawn(engineWith('told-at-the-end', 'if (onward && !last && !pages) notify(', 'if (false) notify('), 'C0LONG03');
  ok(d.asked === 3 && d.before2 === 1 && d.before3 === 1 && d.end === 2, 'the windows are told after its first page, and at its end', d);
  ok(dr.asked === 3 && dr.before2 === 0 && dr.before3 === 0, 'RED, told at the end alone: an open pane shows the first message alone until then', dr);
  // an agent's load: its requests cost a tenth of the minute each, the agents' share is a quarter
  const byAgent = async (E, conv) => { const x = await channel(E, conv, { said: OLD, cost: 60 }), follows = await x.follow(), r2 = await x.eng.agentThreadRefresh(AG, A, conv, ROOT_TS); const out = { follows, ok: r2.ok, code: r2.code || null, more: !!r2.more, asked: x.asked.length }; await x.end(); return out; };
  const s = await byAgent(ENG, 'C0LONG04'), sr = await byAgent(engineWith('share-asked-once', " || (by === 'agent' && agentShareRefusal(rec, e))) break;", ') break;'), 'C0LONG05');
  ok(s.follows && s.ok && s.more && s.asked < 3, `an agent's load ends with the agents' share of the minute (${s.asked} of 3 requests), and says that later replies come`, s);
  ok(sr.ok && !sr.more && sr.asked === 3, 'RED, the share asked for before the first page alone: the load spends past it', sr);
  // five messages of today, then the old thread is loaded: its replies stand behind them in the log
  const plain = async (E, conv) => {
    const late = [5, 4, 3, 2, 1].map((m) => tsAt(NOW - m * MIN)), x = await channel(E, conv, { said: OLD, brings: late.map((ts) => held(conv, ts)) }), follows = await x.follow();
    await x.eng.refresh(A, conv); await x.load(); const ids = (r) => (r.records || []).map((m) => m.vendorId).join(), r = await x.eng.readForAsync(AG, A, conv, { limit: 5 }), up = await x.eng.readForAsync(AG, A, conv, { limit: 5, before: r.nextBefore || late[0] });
    await x.end(); return { follows, now: ids(r) === late.join(), older: r.older, up: ids(up) === OLD.slice(-5).join(), first: ids(r).split(',')[0] };
  };
  const pl = await plain(ENG, 'C0LONG06'), plr = await plain(engineWith('the-last-lines', 'readsItself, askedApart,   // B-7169', 'readsItself, askedApart: (_a, _c, o) => o,   // B-7169'), 'C0LONG07');
  ok(pl.follows && pl.now && pl.older === 125 && pl.up, 'an agent reads the channel after that: the five messages said last, and the page before them, by the time they were said', pl);
  ok(!plr.now, 'RED, the last lines of the log: old replies alone', plr);
  // after a start the thread index is read from the log's end: it holds forty messages here, and replies beside them
  const others = async (conv, beside) => { const x = await channel(ENG, conv, { said: OLD, limits: { records: 40, beside } }); await x.load(); await x.restart(); const r = await x.eng.threadRead(A, conv, tsAt(T0), { limit: 5 }); await x.end(); return { code: r.code || 'ok', ids: r.records.length }; };
  const o = await others('C0LONG08', 500), or = await others('C0LONG09', 0);
  ok(o.code === 'ok' && o.ids === 1, 'a long thread brought late pushes no other thread out of the index', o);
  ok(or.code === 'thread-not-loaded', 'RED, no room beside: the thread of another message is «not loaded»', or);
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
    const ag = await w.eng.readThreadFor(AG, A, conv, ROOT_TS); out.agent = { after: ((ag.records || []).at(-1) || {}).gapAfter || null, note: ag.note || null, before: (ag.records || []).slice(0, -1).filter((x) => x.gapAfter).length };
    // nobody goes on where the conversation is paused, or the account is off
    const says = async () => { const x = await w.read(); return x.more ? 'brought' : x.waits ? 'waits' : 'nothing'; }; out.says = [];
    await w.eng.setRefresh(A, conv, 'paused'); out.says.push(await says()); await w.eng.setRefresh(A, conv, null); out.says.push(await says());
    await w.eng.setEnabled(A, false); out.says.push(await says()); await w.eng.setEnabled(A, true); out.says.push(await says());
    w.later(5); await w.eng.pass(A, { force: true }); out.from = w.asked[2] || null; out.then = await w.read(); out.heard = await w.heard(); out.asked = w.asked.length;
    await w.end(); return out;
  };
  const g = await stopped(ENG, 'C0STOP01'), r = await stopped(engineWith('no-place', KEPT, 'if (!onward) await writeThreadPlace('), 'C0STOP02');
  ok(g.follows && !g.first.ok && g.first.code === 'transport' && g.first.count === 49 && g.first.inOrder && g.first.more, 'what came stands, and the thread says that later replies are still being brought', g.first);
  ok(/still being brought/.test(g.agent.after || '') && g.agent.before === 0 && g.agent.note === g.agent.after, 'an agent that reads the thread is told so, right behind the last reply held, and in the note that a command from before prints', g.agent);
  const says = await stopped(engineWith('says-whoever', "!!rec && !!en && rec.enabled !== false && !rec.signinDead && !cannotAsk((live.get(rec.id) || {}).authState) && !en.unlistedAt && !(en.refresh && en.refresh.every === 'paused');", 'true;'), 'C0STOP03');
  ok(g.says.join() === 'waits,brought,waits,brought', 'paused, or its account switched off: the thread says that they come once it is read again, until it is', g.says);
  ok(says.says.join() === 'brought,brought,brought,brought', 'RED, «being brought», whoever keeps the hub from it', says.says);
  ok(g.from === OLD[48] && g.then.count === 120 && g.then.missing === 0 && !g.then.more && g.asked === 4, 'the hub goes on by itself, from the last reply held, to the end of the thread', g);
  ok(g.heard.times === 0, 'none of it wakes anybody', g.heard);
  ok(!r.first.more && r.then.count === 49, `RED, no place kept: nothing says that replies are missing, and the pass brings none (${r.then.count} of 120)`, r);
  // the thread is deleted at the service before the hub goes on
  const gone = async (E, conv) => { const w = await channel(E, conv, { said: OLD, refuse: 2 }); await w.load(); const was = (await w.read()).more; w.deleted(); for (let i = 0; i < 3; i++) { w.later(5); await w.eng.pass(A, { force: true }); } const { more, ended } = await w.read(), out = { was, asked: w.asked.length, more, ended }; await w.end(); return out; };
  const d = await gone(ENG, 'C0GONE01'), dr = await gone(engineWith('says-it-still', "if (p && (m === 'threadCuts' || p.more)) {", 'if (false) {'), 'C0GONE02');
  ok(d.was && d.asked === 3 && !d.more && d.ended === 'not-found', 'the service gives the thread no more: the thread says so, and no longer that its later replies are being brought', d);
  ok(dr.asked > 3 && dr.more, `RED, the place left as it was: each whole fetch of the conversation owes the thread again, and it is asked for at every pass (${dr.asked} requests)`, dr);
  const pressed = async (E, conv) => { const w = await channel(E, conv, { said: OLD, refuse: 2 }); await w.load(); const was = (await w.read()).more; w.deleted(); w.later(5); const from = w.tells(), r2 = await w.load(), out = { was, code: r2.code || null, told: w.tells() - from, is: await w.read() }; await w.end(); return out; };
  const p = await pressed(ENG, 'C0GONE03'), pr = await pressed(engineWith('press-leaves-it', "if (by !== 'timer' && ['not-found', 'forbidden'].includes(r.code)) ", 'if (false) '), 'C0GONE04');
  ok(p.was && p.code === 'not-found' && p.told === 1 && !p.is.more && p.is.ended === 'not-found', 'asked by a press, it is given no more: the windows are told, and the thread says so', p);
  ok(pr.code === 'not-found' && pr.told === 0 && pr.is.more, 'RED, a press changes nothing: its refusal and «still being brought» stand together', pr);
  const lost = async (E, conv) => { const w = await channel(E, conv, { said: OLD, refuse: 2 }); await w.load(); await w.eng.store.index.update(() => { delete w.row().threadOwed; }); const out = { lost: (await w.read()).more }; for (let i = 0; i < 3; i++) { w.later(5); await w.eng.pass(A, { force: true }); } Object.assign(out, await w.read()); await w.end(); return out; };
  const l = await lost(ENG, 'C0LOST01'), lr = await lost(engineWith('stays-lost', 'if (complete) oweThreadRests(en);', ''), 'C0LOST02');
  ok(l.lost && l.count === 120 && l.missing === 0 && !l.more, 'the mark that makes the hub go on is lost: the next whole fetch of the conversation owes the thread again, so what the thread says stays true', l);
  ok(lr.count === 49 && lr.more, `RED, not set again: ${lr.missing} replies never come, and it still says they do`, lr);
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
  // the same thread, its first message stored with it already (nothing widens), opened by a person before the next look
  const opened = async (E, conv) => {
    const w = await channel(E, conv, { said: [before, after] });
    await w.eng.store.index.update(() => { Object.assign(w.row(), { threadRecheckAt: NOW - 90 * MIN, walkedAt: T0 + 10 * MIN }); });
    const out = { follows: await w.follow() }; await w.load(); Object.assign(out, await w.read(), { heard: await w.heard() }); out.tells = [before, after].map((x) => out.heard.words.includes(x)); await w.end(); return out;
  };
  const o = await opened(ENG, 'C0OPEN01'), or = await opened(engineWith('opened-one-back', "Math.min(lastLook(en0, walkStartedAt), Number(", "Math.min(walkStartedAt - setting('channels.threadRecheckSec') * 1000, Number("), 'C0OPEN02');
  ok(o.follows && o.count === 2 && o.heard.times === 1 && o.tells.join() === 'false,true', 'opened by a person before that look, a thread that was never loaded tells the same', o);
  ok(or.count === 2 && or.heard.times === 0, 'RED, one look\'s distance back alone: nobody is told', or);
}

console.log('⑥ a night off, first messages and their replies said meanwhile');
{
  // ten hours without the hub: `n` messages said and answered (`each` replies, from one minute later on); the channel's next fetch brings them, each with its thread
  const night = async (E, conv, { n = 1, each = 1 } = {}) => {
    const tops = Array.from({ length: n }, (_, i) => tsAt(NOW - (600 - i * 10) * MIN, i)), under = (top) => Array.from({ length: each }, (_, i) => tsAt(msOf(top) + MIN + i * 1000, 500 + i));
    const w = await channel(E, conv, { brings: tops.map((ts) => held(conv, ts, { text: 'a question', threadKey: ts })) });
    for (const top of tops) FX.replies[`${conv}|${top}`] = { ok: true, messages: [raw(top, top), ...under(top).map((ts) => raw(ts, top))] };
    await w.eng.store.index.update(() => { Object.assign(w.row(), { threadRecheckAt: NOW - 610 * MIN, walkedAt: T0 + 10 * MIN }); });
    const out = { follows: await w.follow(), steps: [] };
    for (let i = 0; i < 4; i++) { const from = w.asked.length; w.later(2); await w.eng.pass(A, { force: true }); await w.eng.settleWakes(); out.steps.push(w.asked.length - from); }
    out.hub = w.asked.length;
    await w.eng.threadRefresh(A, conv, tops[0]);   // …and a person opens the first one: whatever nobody was told is told nobody from here on
    const heard = await w.heard(), first = await w.eng.threadRead(A, conv, tops[0], { limit: 200 });
    out.times = heard.times; out.tells = tops.filter((x) => heard.words.includes(under(x)[0])).length; out.says = (/\d+ messages in \d+ s, one wake/.exec(heard.words) || [null])[0]; out.count = first.thread.count; out.more = !!first.thread.more;
    await w.end(); return out;
  };
  const g = await night(ENG, 'C0NITE01'), r = await night(engineWith('heads-unowed', 'if (heads.length) oweHeads(en, heads);', ''), 'C0NITE02');
  ok(g.follows && g.hub === 1 && g.count === 1 && g.times === 1 && g.tells === 1, 'a message said and answered while the hub was off: its reply is fetched with no press, and the agent that follows the channel is woken by it', g);
  ok(r.hub === 0 && r.count === 1 && r.times === 0, 'RED, nobody owes it its replies: they come when a person opens the thread, and nobody is told', r);
  const all = await night(ENG, 'C0NITE03', { n: 30 }), allr = await night(engineWith('thread-by-thread', "if (hears && (free || w.notify !== 'digest')) {", 'if (false) {'), 'C0NITE04', { n: 30 });
  ok(all.hub === 30 && Math.max(...all.steps) === 30 && all.times === 1 && /^30 messages/.test(all.says || ''), 'thirty such threads after a night: one request each, and one wake for them all', all);
  ok(allr.hub === 30 && allr.times === 30, `RED, each told by itself: ${allr.times} wakes`, allr);
  const deep = await night(ENG, 'C0NITE05', { each: 320 }), deepr = await night(engineWith('all-in-one-pass', "(by === 'timer' && !(cut0 && cut0.idle) ? HUB_THREAD_PAGES : MAX_PAGES)", 'MAX_PAGES'), 'C0NITE06', { each: 320 });
  ok(deep.count === 320 && !deep.more && Math.max(...deep.steps) === 5 && deep.hub === 7, 'a thread of 320 replies comes over two passes, five requests in the first: the live channels keep theirs', deep);
  ok(deepr.count === 320 && Math.max(...deepr.steps) === 7, 'RED, no bound of its own: all of them in one pass', deepr);
  const deept = await night(engineWith('told-each-pass', '(more || [...x.keys].some(', '(more || [].some('), 'C0NITE07', { each: 320 });
  ok(deep.times === 1 && deep.says === '320 messages in 120 s, one wake' && deept.times === 2, 'over two passes, and one wake when the last of them is there. RED, told at the end of each pass: two', { times: deep.times, says: deep.says, red: deept.times });
}
report();
