#!/usr/bin/env node
// test-channel-old-gaps-told.mjs — WHAT WAS LEFT OUT BEFORE (row B-7169, second half): who hears of it, which comes first, and what goes wrong on the way (主开发 r17456). What a log tells: test-channel-old-gaps.
//   ① an agent has ONE entry for all of them, a line for each, renewed where it stands; it pushes nothing out of the list of thirty (RED: an entry each, and a letter falls off), is not made where thirty wait
//      (RED), and one that is just being handed over is waited for (RED: the line is lost). A follower whose rule cannot be asked about a stretch hears nothing of it (RED: a line that does not say so)
//   ② what a log told goes before what it could not tell, in whichever chat (RED: the chat that was looked at last), also between two landings of such a one (RED); a new stretch goes before the next landing of
//      an old one (RED: behind all of it)
//   ③ two that became one, asked for by the engine over a long log: what is held between them is known by its id (RED: it stands there twice)
//   ④ one that no log could tell, refused: named nowhere, and asked for again once the right is back (RED: gone for good)
//   ⑤ a row that cannot be written ends the look of its account alone (RED: of those after it too), and that one goes on by itself (RED: at the next start)
//   ⑥ the day's calls when the clock is set back by an hour (RED: a new day); a page setting beyond what the service gives (RED: no log tells anything); a chat that was paused is left out of the days (RED)
// The REAL engine and store over a folder, and the REAL list of an agent (src/server/conversation-deliver.js); a scripted service (scripts/channel-old-gaps-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { require, REPO, M, ENG, MIN, T0, NOW, A, ROOM, msg, talk, until } from './channel-files-world.mjs';
import { S, OWN_SRC, PURE, PURE_SRC, SIDE, inOrder, withOwn } from './channel-stretch-world.mjs';
import { over, overRules, sixADay, said, walked, HELD, NIGHT, ALL, WAS, scene } from './channel-old-gaps-world.mjs';

const { ok, report } = checker();
const DL = require(`${REPO}/src/server/conversation-deliver.js`), CID = 'agent-1', SORTED = inOrder(WAS);
const span = (g) => (g ? `${g.quiet ? 'quiet ' : ''}${String(g.from.id).replace(`${ROOM}-`, '')} ${String(g.to.id).replace(`${ROOM}-`, '')}` : '');

console.log('① who hears of it');
{
  const TWICE = walked(walked(HELD, NIGHT.slice(0, 400)), NIGHT.slice(400));
  /** two such nights, told to an agent whose list holds `others` letters. After the first of them: one letter more (`more`), or the list is being handed over (`hold`) */
  const told = async (E, tag, { others = 0, more = false, hold = false } = {}) => {
    const dataDir = `${M.dir}/list-${tag}`; fs.mkdirSync(dataDir, { recursive: true });
    const d = DL.create({ dataDir, activeSessions: new Map(), serverSetting: () => undefined, getHosts: () => null, getConvIndex: () => null, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) }, emitPeerCard: () => true, log: () => {} });
    const w = await scene(E, tag, 'two-nights', TWICE, ALL, { deps: { deliver: d } }), letter = (n) => d.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'Cass', text: `letter ${n}` }); await w.follow({ all: true });
    const list = () => d.stashPeek(CID), mine = () => list().filter((x) => /earlier messages/.test(x.text)).map((x) => x.text.split('\n').map((l) => l.replace(/ earlier messages .*/, '')).join('+')).join();
    for (let i = 0; i < others; i++) letter(i);
    await w.start(); for (let i = 0; i < 100 && !w.gaps().some((s) => s.state === 'done'); i++) await w.looks(1);
    const out = { first: mine() }; let free = null; if (more) letter('of now'); if (hold) free = d.claimStash(CID, d.stashEntries(CID));
    await w.looks(); const again = () => w.timers.filter((x) => x.key.startsWith('told:')); out.waits = again().map((x) => x.ms).join();
    if (hold) { out.held = mine(); const claimed = new Set(d.stashEntries(CID)); d.drainStash(CID, claimed); free(); for (const x of again()) await x.run(); }
    Object.assign(out, { mine: mine(), text: (list().find((x) => /earlier/.test(x.text)) || {}).text, letters: list().filter((x) => /letter/.test(x.text)).length, oldest: (list()[0] || {}).text, last: (list().at(-1) || {}).text }); await w.end(); d.flush(); return out;
  };
  const a = await told(ENG, 'told-one', { others: 29, more: true }), r = await told(withOwn('an-entry-each', "if (s.old) { tellOld(target.cid, { key, id: `${key} ${s.top.id} ${s.n}`, n: s.n, line: inertFrames(text) }); continue; }", ''), 'told-one-red', { others: 29, more: true });
  ok(a.first === '400' && a.mine === '400+200' && /^400 earlier messages in «[^»]+» \(files\), missed between .* and .*, were brought\. Read them: .*\n200 earlier messages in /.test(a.text), 'two such nights: one entry in the agent\'s list, a line for each of them', a);
  ok(a.letters === 30 && /letter 0$/.test(a.oldest) && /letter of now$/.test(a.last), 'renewed where it stands, before what came since; the thirty others are all there', a);
  ok(r.mine === '400,200' && r.letters === 28, `RED, an entry for each: ${30 - r.letters} of the others fall off the list`, r);
  const f = await told(ENG, 'told-full', { others: 30 }), fr = await told(withOwn('made-where-it-is-full', '.length >= LIST_MAX)', '.length >= 99)'), 'told-full-red', { others: 30 });
  ok(f.mine === '' && f.letters === 30 && fr.mine === '400+200', 'thirty wait already: no entry is made. RED, not asked: one more', { f, fr });
  const h = await told(ENG, 'told-held', { hold: true }), hr = await told(withOwn('lost-on-the-way', 'if (mine && mine.ho) { after(`told:${cid}`, HOLD_MS, () => tellOld(cid, one)); return; }', ''), 'told-held-red', { hold: true });
  ok(h.held === '400' && h.waits === '60000' && h.mine === '200', 'the list is just being handed over: the next line waits a minute, and stands in the next entry', h);
  ok(hr.mine === '' && hr.waits === '', 'RED, not waited for: nobody reads that line', hr);
  let was = null; for (let i = 1; i <= 7; i++) was = S.oldNews(was, { key: 'k', id: `s${i}`, n: i, line: `line ${i}` });
  ok(was.text === '3 more earlier messages were brought before these.\nline 3\nline 4\nline 5\nline 6\nline 7' && was.olds.length === 5 && was.more === 3, 'its last five lines, and how many messages the others were', was);
  const rule = async (E, tag, how) => { const w = await scene(E, tag, 'sorted', SORTED, ALL); await w.follow(how); await w.start(); await w.looks(); const out = { done: w.gaps().map((s) => `${s.state} ${s.n}`).join(), lines: w.woke.map((x) => x.text) }; await w.end(); return out; };
  const q = await rule(ENG, 'told-rule'), all = await rule(ENG, 'told-all', { all: true }), qr = await rule(withOwn('rule-not-asked', 'if (s.old && filter && m === null) continue;', ''), 'told-rule-red');
  ok(q.done === 'done 800' && q.lines.length === 0 && all.lines.length === 1, 'what was held lies between those that came, so a rule cannot be asked about them: who follows by a rule hears nothing, who follows all of it does', { q, all });
  ok(qr.lines.length === 1 && !/match/.test(qr.lines[0]), 'RED, told all the same: a line that says nothing of the rule', qr);
}

console.log('② which comes first');
{
  /** the other chat's log was sorted since, and holds its newest three hundred. The first call for this one fails, and it waits a minute; that minute is over before the other's first landing, which brings nothing:
   *  once a landing brought something, that chat is known to miss something too */
  const LONG = said(1000, 60, 'n', SIDE), sides = [[...talk(SIDE), ...LONG.slice(700)], [...talk(SIDE), ...LONG]];
  const first = async (E, tag) => { const w = await scene(E, tag, 'two-chats', WAS, ALL, { beside: sides }); w.v.fault = true; await w.start(); for (let i = 0; i < 40 && w.order.length < 4; i++) await w.looks(1); w.now += MIN; await w.looks(); const out = { order: w.order.map((c) => (c === SIDE ? 'unsure' : 'sure')).filter((c, i, l) => c !== l[i - 1]).join(), calls: w.order.length, ...w.holds() }; await w.end(); return out; };
  const a = await first(ENG, 'order'), r = await first(withOwn('the-last-looked-at', 'if (!late || (late.s.quiet && !s.quiet)) late = { convId, s }; continue;', 'late = late || { convId, s }; continue;'), 'order-red'), b = await first(withOwn('walked-to-its-end', '(!got.hand.old || (hand.unsure && !got.hand.unsure))', '!got.hand.old'), 'order-between-red');
  ok(a.order === 'sure,unsure,sure,unsure' && a.missing === 0 && a.twice === 0, 'the chat whose log told what is missing is asked for first; while it waits a minute after a fault the other has its turn, and gives it back between two of its landings', a);
  ok(/^unsure/.test(r.order), 'RED, in the order they were looked at: a chat that is only looked through comes first', r);
  ok(b.order === 'sure,unsure,sure', 'RED, not asked between two landings: the one that is known to miss something waits for the end of the other', b);
  const fresh = async (E, tag) => {
    const w = await scene(E, tag, 'former', WAS, ALL); await w.start(); for (let i = 0; i < 40 && !w.writes.length; i++) await w.looks(1); const held = w.writes.join();
    w.v.said = [...ALL, ...said(600, 2000, 'late')]; w.now += MIN; await w.eng.refresh(A, ROOM); const from = w.v.asked.length; await w.looks(); const out = { held, order: w.v.asked.slice(from).map((x) => (/-late/.test(x.vendorId) ? 'new' : 'old')).filter((c, i, l) => c !== l[i - 1]).join(), ...w.holds() }; await w.end(); return out;
  };
  const n = await fresh(ENG, 'fresh'), nr = await fresh(withOwn('old-to-its-end', 'else if (hand.old && !hand.pages) {', 'else if (hand.old && hand.pages < 0) {'), 'fresh-red');
  ok(n.held === '200' && n.order === 'new,old' && n.missing === 0 && n.twice === 0, 'an old one has landed once when six hundred new messages are missed: those come before its next landing', n);
  ok(nr.order === 'old,new', 'RED, the old one walked to its end: the new ones wait for it', nr);
}

console.log('③ two that became one');
{
  // six such nights, and before them more than one walk in order (which tells nothing): two more than a row keeps apart, so the first three nights become one. That head is more than a landing reads of a log's, and
  // behind the nights stands more than the store knows by heart
  let log = [...HELD, ...Array.from({ length: 280 }, (_, i) => msg(ROOM, `head${i}`, 20 + i, 'ada', 'x'.repeat(9e3)))]; const all = log.slice(), tail = said(8100, 20000, 'tail');
  for (let k = 0; k < 6; k++) { const n = said(260, 1000 + k * 1000, `k${k}n`); log = walked(log, n); all.push(...n); }
  const joined = async (E, tag) => { const w = await scene(E, tag, 'six-nights', [...log, ...tail], [...all, ...tail], { line: 'tail8099' }); await w.start(); const row = w.gaps().map((s) => `${s.joined ? 'joined ' : ''}${span(s)}`); await w.looks(); const out = { row, asked: w.v.asked.length, ...w.holds() }; await w.end(); return out; };
  const a = await joined(ENG, 'joined'), r = await joined(withOwn('by-the-landing-alone', '...(s.quiet || (s.old && s.joined) ? { quiet: true } : {})', '...(s.quiet ? { quiet: true } : {})'), 'joined-red');
  ok(a.row.length === 5 && a.row[1] === 'joined head279 k2n0060' && a.missing === 0 && a.twice === 0, 'the first three of six nights are one stretch, with the messages held between them: all that is missing comes, each once', a);
  ok(r.twice > 0, `RED, handed to the log unasked: ${r.twice} messages stand there twice`, r);
}

console.log('④ one that no log could tell, refused');
{
  const back = async (E, tag) => {
    const w = await scene(E, tag, 'sorted', SORTED, ALL), row = () => w.gaps().map((s) => `${s.state || 'open'}${s.quiet ? ' quiet' : ''}`).join(); w.v.shut = 'older'; await w.start(); await w.looks(); const out = { ended: row(), asked: w.v.asked.length, spots: (await w.spots()).length };
    w.v.shut = null; w.now = (w.now || NOW) + 10 * MIN; await w.eng.pass(A, { force: true }); await w.looks(); out.still = w.v.asked.length;
    Object.assign(w.eng.adapterRecords().adapters[0], { lastAuthAt: (w.now += MIN), lastAuthError: null }); w.now += 10 * MIN; await w.eng.pass(A, { force: true }); await w.looks(); Object.assign(out, { missing: w.holds().missing }); await w.end(); return out;
  };
  const a = await back(ENG, 'hush'), r = await back(over(overRules('gone-for-good', '(s.quiet && !LIFTED.has(code) ? null :', '(s.quiet ? null :'), 'hush-gone'), 'hush-red');
  ok(a.ended === 'ended quiet' && a.asked === 1 && a.still === 1 && a.spots === 0, 'the service refuses it: it stands on the row, is asked for no more, and no page says that anything is missing', a);
  ok(a.missing === 0, 'the account signed in anew: it is asked for once more, and what was missing comes', a);
  ok(r.missing > 0, `RED, gone with the refusal: ${r.missing} stay missing, and nobody knows`, r);
  const one = { from: { at: T0, id: 'a' }, to: { at: NOW, id: 'b' }, top: { at: NOW, id: 'b' }, n: 0, old: true, quiet: true }, scope = (R) => { let l = [one]; for (let i = 0; i < 7; i++) l = R.failed(l, { start: one.to, code: 'forbidden', now: i }).list; return l.map((s) => s.state).join(); };
  const worn = scope(S), wornRed = scope(require(M.write(PURE, anchored(PURE_SRC, '(s.quiet && !LIFTED.has(code) ? null :', '(s.quiet && !(stays && LIFTED.has(code)) ? null :', 'only where it stays'), 'only-where-it-stays', { esm: false })));
  ok(worn === 'ended' && wornRed === '', 'refused for a right that the app does not have yet, seven times: it stands too. RED, kept only where the refusal is for good: gone', { worn, wornRed });
}

console.log('⑤ a row that cannot be written');
{
  const two = async (E, tag, held = false) => {
    const w = await scene(E, tag, 'former', WAS, ALL), { store } = w.eng, ix = store.index, real = ix.update, recs = w.eng.adapterRecords().adapters, other = () => ix.live()[`other/${ROOM}`].looked === 1; let no = 0;
    recs.push({ ...recs[0], id: 'other', label: 'other', push: { enabled: false } }); await store.appendRecords('other', ROOM, WAS.map((x) => ({ ...x, adapterId: 'other' }))); await ix.update(() => Object.assign(ix.entry('other', ROOM), { title: ROOM, kind: 'group', lastAt: NIGHT.at(-1).at }));
    ix.update = async (fn, o) => { if (/en\.looked = 1/.test(String(fn)) && !no++) throw Object.assign(new Error('made up'), { code: 'store-blocked' }); return real.call(ix, fn, o); };
    w.eng.start(); await until(() => other() || w.warned.some((x) => /could not be looked up at the start/.test(x))); const t = w.timers.find((x) => x.key === `look:${A}`), out = { other: other(), this: w.row(ROOM).looked === 1, waits: t && t.ms };
    if (held) { const { heldOf, tracesAsync } = store, looks = () => w.timers.filter((x) => x.key === `look:${A}`); out.read = 0; store.heldOf = () => ['made up']; store.tracesAsync = (...a) => { out.read++; return tracesAsync.apply(store, a); }; await t.run(); await until(() => looks().length === 2, 40); Object.assign(store, { heldOf, tracesAsync }); if (looks()[1]) await looks()[1].run(); }
    if (t) { if (!held) await t.run(); await until(() => w.row(ROOM).looked === 1); } Object.assign(out, { then: w.gaps().map(span).join(), said: w.warned.filter((x) => /could not be written down/.test(x)).length }); await w.end(); return out;
  };
  const a = await two(ENG, 'refused'), r = await two(withOwn('ends-the-look', 'await lookAt(rec.id);', 'await lookBack(rec.id);'), 'refused-red'), n = await two(withOwn('at-the-next-start', 'after(`look:${adapterId}`, SAVE_MS, () => track(lookAt(adapterId, true)));', ''), 'refused-next-red');
  ok(a.other && !a.this && a.waits === 5 * MIN && a.said === 1, 'the first account\'s row is refused once: the second account is looked at all the same', a);
  ok(a.then === 'm11 n0800', 'the first one goes on by itself after five minutes', a);
  ok(!r.other, 'RED, the look ends there: the account after it is not looked at', r);
  ok(n.other && n.then === '', 'RED, left for the next start: nothing is asked of the first one until then', n);
  const h = await two(ENG, 'refused-held', true), hr = await two(withOwn('read-for-nothing', "if (indexHeld()) throw Object.assign(new Error('paused'), { code: 'store-blocked' }); ", ''), 'refused-held-red', true);
  ok(h.read === 0 && h.then === 'm11 n0800' && hr.read === 1, 'the list of conversations is not to be written when it goes on: no log is read, and five minutes later it goes on. RED, not asked: a log is read for nothing', { h, hr });
}

console.log('⑥ the clock, the page, a pause');
{
  const clock = async (src, tag) => { const w = await scene(over(src, tag), `${tag}-w`, 'former', WAS, ALL); await w.start(); const wait = await w.till(3600e3), first = w.v.asked.length; w.now -= wait + 3600e3; await w.looks(1); const out = { first, then: w.v.asked.length }; await w.end(); return out; };
  const c = await clock(sixADay('clock-rules'), 'clock'), cr = await clock(sixADay('clock-red-rules', anchored(OWN_SRC, 'Math.abs(now() - Number(d.from)) < DAY', 'now() >= Number(d.from) && now() - Number(d.from) < DAY', 'a day begins')), 'clock-red');
  ok(c.first === 6 && c.then === 6 && cr.then > 6, 'the clock is set back by an hour after the day\'s calls are spent: no new day. RED, taken for one: more calls at once', { c, cr });
  const lark = async (E, tag) => { const w = await scene(E, tag, 'former', WAS, ALL, { settings: { 'channels.historyPageSize': 200 }, caps: { historyPageMax: 50 } }); await w.start(); const out = w.gaps().map(span).join(); await w.end(); return out; };
  const g = await lark(ENG, 'page'), gr = await lark(withOwn('the-setting-alone', 'page: Math.min(historyPageSize(), caps.historyPageMax || Infinity)', 'page: historyPageSize()'), 'page-red');
  ok(g === 'm11 n0800' && gr === 'quiet m0 n0999', 'a page setting of two hundred, and a service that gives fifty: the log is read by what it gave. RED, by the setting: it cannot tell, and all of it is asked for once more', { g, gr });
  const pause = async (E, tag) => { const w = await scene(E, tag, 'former', WAS, ALL), days = () => { const m = (w.eng.digest().adapters.find((a) => a.id === A) || {}).missed; return m ? m.days : null; }; await w.start(); const out = { on: days() }; await w.eng.setRefresh(A, ROOM, 'paused'); out.paused = days(); await w.end(); return out; };
  const p = await pause(ENG, 'pause'), pr = await pause(withOwn('waited-for', " && !(en.refresh && en.refresh.every === 'paused')", ''), 'pause-red');
  ok(p.on === 1 && p.paused === null && pr.paused === 1, 'its person pauses that chat: the account no longer says that it fetches. RED, counted all the same', { p, pr });
}
report();
