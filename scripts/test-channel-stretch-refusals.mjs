#!/usr/bin/env node
// test-channel-stretch-refusals.mjs — WHAT A CATCH-UP LEFT OUT (row B-7169), when the service, the disk or a push stands in its way; the night itself is
// test-channel-stretch's.
//   ① «too many» is waited out whole, three in a day end the day; the hub's own measure, and a «too many» that a live ask had met, end none; what came before it is shown at once. A red each. A refusal that stays is said
//      at the spot; a missing right is asked again (RED: given up); a fault that passes is asked again, and holds no other conversation back (RED: the account waits with it). After a start it is asked again, at its time (RED: never)
//   ② kept 90 days only: what would be cut away again is not asked for, and the finished words begin where that ends (RED: at the old place); a page of fifty whatever a window's is; a message the service has withdrawn is not brought
//   ③ a conversation just linked and a catch-up that reaches its place leave none; an account switched off, a conversation that is paused:
//      asked nothing, they keep their stretch, and nobody reads that it is being brought. RED: asked and said all the same
//   ④ the disk refuses the pages, or the row beside them: nothing is lost, doubled or told short. RED: taken for written
//   ⑤ what push had brought is not counted, and where nothing was missing nothing is said to anybody; a copy that a cut catch-up had left is no such sign. A red each
//   ⑥ a person opens the chat before the rest lands: the finished line says how many name them and stays until they saw it (RED: the next Mark read takes it); an agent whose rule matches none gets no line (RED: it does), and one line where only the newest were asked (RED: none)
// The REAL engine and store over a folder; a scripted service (scripts/channel-stretch-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CH, F, ENG, MIN, T0, NOW, A, ROOM, AG, UNREAD, msg, until, engineWith } from './channel-files-world.mjs';
import { S, OWN_SRC, withOwn, withRules, night, SIDE, NIGHT, id, scene } from './channel-stretch-world.mjs';

const { ok, report } = checker();
const { ChannelError } = CH;

console.log('① the service refuses');
{
  const slow = new ChannelError('rate-limited', 'made up', { retryable: true, detail: { retryAfterSec: 900 } });
  const slowed = async (E, tag) => {
    const w = await scene(E, tag, NIGHT); await w.catch(); let no = 1; w.v.refuse = (n) => (n === 2 && no-- > 0 ? slow : null);
    const out = { asked: await w.asks(2), next: w.next(), log: w.log().length }; await w.looks(); out.missing = w.holds().missing; await w.end(); return out;
  };
  const s1 = await slowed(ENG, 'slow'), s2 = await slowed(withOwn('kept-from-the-reader', "slow.set(rec.id, s);\n      await putDown(rec, hand);", 'slow.set(rec.id, s);'), 'slow-red');
  ok(s1.asked === 2 && s1.next === 900e3 && s1.missing === 0, '«too many, wait fifteen minutes»: nothing is asked for fifteen minutes, then it goes on', s1);
  ok(s1.log === 262 && s2.log === 212, `the page that came before that word does not wait with it. RED, kept in hand: ${s2.log} stand in the log for those fifteen minutes`, { s1, s2 });
  const d = await scene(ENG, 'slow-day', NIGHT); await d.catch(); d.v.refuse = (n) => (n <= 3 ? slow : null);
  await d.asks(3); const day = d.next();
  ok(d.v.asked.length === 3 && Math.abs(day + 2 * 900e3 - 86400e3) < 1000, 'three times on one day end that day', { asked: d.v.asked.length, day });
  await d.looks(); ok(d.holds().missing === 0, '…and the next day brings the rest', d.holds()); await d.end();
  // the hub's own measure of so many a minute, spent by the live asks: no word of the service's
  const own = new ChannelError('rate-limited', 'made up', { retryable: true, detail: { why: 'minute', retryAfterSec: 60, bucket: true } }), theirs = new ChannelError('rate-limited', 'made up', { retryable: true, detail: { why: 'vendor-hold', retryAfterSec: 60, bucket: true } });
  const spent = async (E, tag, own) => { const w = await scene(E, tag, NIGHT); await w.catch(); w.v.refuse = (n) => (n <= 4 ? own : null); const at = w.now; await w.looks(); const out = { missing: w.holds().missing, took: w.now - at }; await w.end(); return out; };
  const o1 = await spent(ENG, 'own', own), OLD = withOwn('own-is-theirs', "if (own === 'rate-limited' && d.bucket)", "if (own === 'rate-limited' && d.bucket && false)"), o2 = await spent(OLD, 'own-red', own), o3 = await spent(ENG, 'theirs', theirs), o4 = await spent(OLD, 'theirs-red', theirs);
  ok(o1.missing === 0 && o1.took < 30 * MIN && o2.took > 86000e3, `refused four times by the hub's own measure: a minute each, and no day ends. RED, taken for the service's word: it takes ${Math.round(o2.took / 3600e3)} hours`, { o1, o2 });
  ok(o3.missing === 0 && o3.took < 30 * MIN && o4.took > 86000e3, "refused four times before it was sent, since a live ask had met the service's «too many»: waited for, and no day ends for it. RED, counted", { o3, o4 });

  const f = await scene(ENG, 'refused', NIGHT); await f.follow(); await f.catch(); f.v.refuse = (n) => (n > 5 ? new ChannelError('forbidden', 'made up', { retryable: false }) : null);
  await f.eng.settleWakes(); f.heard(); await f.looks(); const st = f.gaps()[0], sp = (await f.page({ before: T0 + 670 * MIN })).gaps[0], ag = (await f.eng.readForAsync(AG, A, ROOM, { limit: 200, before: id(620) })).records.find((x) => x.gapBefore);
  ok(st.state === 'ended' && st.code === 'forbidden' && st.n === 250 && st.to.id === id(550) && f.v.asked.length === 6, 'a refusal that stays: what came before it stands, and it is not asked again', st);
  ok(sp && sp.state === 'ended' && sp.before === id(550) && ag && ag.vendorId === id(550) && /are missing: the service does not give them \[forbidden\]/.test(ag.gapBefore), 'the spot says that the service does not give them, to the window and to an agent', { sp, ag: ag && ag.gapBefore });
  await f.eng.markRead(A, ROOM); ok(f.gaps().length === 1 && f.heard().lines.length === 0, 'a Mark read does not take that away, and no agent is told that it is whole', f.gaps());
  await f.end();
  // the right to read it is missing: a new sign-in may bring it, so that it is asked again, and ends nothing
  const lacks = async (E, tag) => { const x = await scene(E, tag, NIGHT.slice(0, 300)); await x.catch(); x.v.refuse = (n) => (n === 1 ? new ChannelError('forbidden', 'made up', { retryable: false, detail: { requiredScopes: ['im:history'] } }) : null); const at = x.now; await x.asks(1); const state = (x.gaps()[0] || {}).state || 'open'; await x.looks(); const out = { state, missing: x.holds().missing, asked: x.v.asked.length, took: x.now - at }; await x.end(); return out; };
  const k1 = await lacks(ENG, 'lacks'), k2 = await lacks(withOwn('a-right-is-a-refusal', 'stays: STAYS.has(own) && !scope,', 'stays: STAYS.has(own),'), 'lacks-red');
  ok(k1.state === 'open' && k1.missing === 0 && k1.asked === 4 && k1.took >= MIN, 'refused for a right that is missing: asked again a minute later, and it comes', k1);
  ok(k2.state === 'ended' && k2.missing === 100 && k2.asked === 1, `RED, taken for a refusal that stays: ${k2.missing} messages are given up`, k2);
  const b = await scene(ENG, 'broken', NIGHT.slice(0, 300)); await b.catch(); b.v.refuse = (n) => (n === 1 || n === 2 ? new ChannelError('transport', 'made up', { retryable: true }) : null);
  await b.looks(); const near = (ms) => b.waits.some((x) => x > ms - 5000 && x <= ms);
  ok(b.holds().missing === 0 && near(MIN) && near(5 * MIN) && !('again' in b.gaps()[0]), 'a line that breaks is asked again a minute later, then five', { waits: b.waits, gap: b.gaps()[0] }); await b.end();
  // the same word where the service answered (a 502): that is a try, and the last one ends it
  const answered = async (E, tag) => { const x = await scene(E, tag, NIGHT.slice(0, 300)); await x.catch(); x.v.refuse = () => new ChannelError('transport', 'made up', { retryable: true, detail: { status: 502 } }); await x.looks(40); const g = x.gaps()[0]; await x.end(); return `${g.state || 'open'} ${g.tries || 0} ${g.breaks || 0} ${x.v.asked.length}`; };
  const an = await answered(ENG, 'answered'), anr = await answered(withOwn('no-word-of-its', "line: own === 'transport' && !(Number(d.status) > 0),", "line: own === 'transport',"), 'answered-red');
  ok(an === 'ended 6 0 7', `a service that answers every page with a 502 is asked seven times, and then it is said (${an})`, an);
  ok(/^open 0 7 (?:[89]|[1-9]\d)$/.test(anr), `RED, taken for a broken line: asked every two hours without an end (${anr})`, anr);

  // two conversations of one account: the one asked first fails every time
  const both = async (E, tag) => {
    const w = await scene(E, tag, NIGHT.slice(0, 300), { beside: NIGHT.slice(0, 300).map((x) => ({ ...x, convId: SIDE, vendorId: x.vendorId.replace(ROOM, SIDE) })) }), broken = new ChannelError('transport', 'made up', { retryable: true });
    await w.catch(SIDE); await w.catch(ROOM); w.v.refuse = () => broken; const at = w.now, open = () => S.read(w.row(SIDE)).some((s) => s.state !== 'done');
    for (let i = 0; i < 40 && open(); i++) await w.looks(1);
    const out = { left: open(), took: w.now - at, tries: w.v.asked.length, broken: w.gaps()[0] };
    for (let i = 0; i < 20 && !(w.next() > 20 * MIN); i++) await w.looks(1);
    out.rest = w.next();
    w.v2.said.push(...night(260, 400, 'late').map((x) => ({ ...x, convId: SIDE, vendorId: x.vendorId.replace(ROOM, SIDE) }))); await w.catch(SIDE); out.then = w.next();
    await w.again(); const n = w.v.asked.length; await w.looks(1); await w.looks(1); out.early = w.v.asked.length - n;
    for (let i = 0; i < 20 && w.v.asked.length === n; i++) await w.looks(1); out.later = w.v.asked.length - n;
    await w.end(); return out;
  };
  const g2 = await both(ENG, 'two'), r2 = await both(withOwn('holds-all', 'return walkGapMs(rec);   // this one waits by its own time (`again`); the account goes on with the next', 'return Math.max(walkGapMs(rec), wait);'), 'two-red');
  ok(!g2.left && g2.tries === 1 && g2.took < MIN && g2.broken.breaks === 1 && !('tries' in g2.broken) && g2.broken.again > 0, 'one that fails waits by itself: the next conversation is brought within that minute', g2);
  ok(g2.rest > 20 * MIN && g2.rest <= 30 * MIN && g2.then < 5000, 'its third fault in a row: with nothing else left the account rests half an hour, and a new one is not kept waiting for that', { rest: g2.rest, then: g2.then });
  const r3 = await both(withOwn('never-again', 'want(rec.id, en.id);', 'want(rec.id, en.convId);'), 'two-start-red');
  ok(g2.early === 0 && g2.later === 1, 'a start in between does not ask it before its time, and then it does', { early: g2.early, later: g2.later });
  ok(r3.later === 0, 'RED, the rows looked through at the start give it no name: it is never asked again', { later: r3.later });
  ok(r2.took >= MIN, `RED, the account waits with it: the other conversation stands still for ${Math.round(r2.took / 1000)} s`, r2);
}

console.log('② what is not asked for, and not brought');
{
  // kept 90 days, five thousand a conversation: the night lies 95 to 89 days back
  const old = Array.from({ length: 700 }, (_, i) => msg(ROOM, `n${String(i).padStart(4, '0')}`, 60 + i * 12, 'ada', `said ${i}`));
  const bound = async (E, tag) => { const w = await scene(E, tag, old, { settings: { 'channels.retention': 'bounds' } }); w.now = T0 + 11 * MIN + 92 * 86400e3; await w.catch(); await w.looks(); const floor = w.now - 90 * 86400e3, held = w.log().filter((x) => x.vendorId.includes('-n')), out = { asked: w.v.asked.length, held: held.length, stays: old.filter((x) => x.at > floor).length, past: held.filter((x) => x.at <= floor).length, floor, gap: w.gaps()[0] || {} }; await w.end(); return out; };
  const b1 = await bound(ENG, 'bounds'), b2 = await bound(withRules('from-the-old-place', "...(from && cmp(from, s.from) > 0 ? {", '...(false ? {'), 'bounds-red');
  ok(b1.asked === 6 && b1.held === b1.stays && b1.past === 0 && b1.gap.state === 'done', 'kept 90 days: only the part of the stretch that stays is asked for', b1);
  ok(b1.gap.from.at > T0 + 60 * MIN && b1.gap.from.at <= b1.floor && b2.gap.from.at === T0 + 11 * MIN, 'the finished words begin where that part does. RED, from the old place: they speak of messages that never came', { from: b1.gap.from, floor: b1.floor, red: b2.gap.from });
  // a window's page set to ten: a page for what is missing asks fifty all the same
  const small = async (E, tag) => { const w = await scene(E, tag, NIGHT.slice(0, 400), { settings: { 'channels.historyPageSize': 10 } }); await w.catch(); await w.looks(); const out = { asked: w.v.asked.length, missing: w.holds().missing }; await w.end(); return out; };
  const z1 = await small(ENG, 'page-of-ten'), z2 = await small(withOwn('as-the-window-asks', 'Math.max(PAGE_MIN, historyPageSize())', 'historyPageSize()'), 'page-of-ten-red');
  ok(z1.asked === 5 && z1.missing === 0 && z2.asked > 20, `with a window's page set to ten: fifty a page all the same, five requests. RED, ten: ${z2.asked}, and a burst of ten in a second at a page's edge would hide the rest of it`, { z1, z2 });
  const none = await scene(ENG, 'bounds-none', NIGHT, { settings: { 'channels.retention': 'bounds' } }); none.now = NOW + 200 * 86400e3; await none.catch(); await none.looks();
  ok(none.v.asked.length === 0 && none.gaps().length === 0, 'a stretch that lies whole before that is not asked for at all, and nothing is said of it', { asked: none.v.asked.length, gaps: none.gaps() }); await none.end();
  const said = NIGHT.slice(0, 400).map((x, i) => (i === 120 ? { ...x, text: '', facts: [{ k: 'recalled', v: true }] } : x)), c = await scene(ENG, 'withdrawn', said); await c.catch(); await c.looks();
  ok(!c.log().some((x) => x.vendorId === id(120)) && c.holds().missing === 1 && c.gaps()[0].state === 'done' && c.gaps()[0].n === 199, 'a message the service has withdrawn stays away when a page names it', c.holds()); await c.end();
}

console.log('③ where none is left');
{
  const first = await scene(ENG, 'linked', NIGHT, { anchor: null }); await first.catch(); ok(first.gaps().length === 0 && first.holds().n > 12 && !first.timers.some((x) => x.key.startsWith('stretch:')), 'a conversation walked for the first time has no old place: what is older is its history', first.holds()); await first.end();
  const few = await scene(ENG, 'few', NIGHT.slice(0, 150)); await few.catch(); ok(few.gaps().length === 0 && few.holds().missing === 0, 'a catch-up that reaches its place leaves none', few.holds()); await few.end();
  const w = await scene(ENG, 'again', NIGHT); await w.catch(); await w.asks(2); await w.eng.setEnabled(A, false); const at = w.v.asked.length; await w.looks(5);
  ok(w.v.asked.length === at && w.gaps().length === 1, 'an account switched off is asked nothing, and its stretch stands', { at, asked: w.v.asked.length });
  await w.eng.setEnabled(A, true); await w.looks(); ok(w.holds().missing === 0 && w.gaps()[0].state === 'done', 'switched on again it goes on', w.holds()); await w.end();
  const signedOut = async (E, tag) => {
    const OK = { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; let st = OK;
    const x = await scene(E, tag, NIGHT.slice(0, 400), { verbs: { auth: { state: async () => st } } }), spot = async () => ((await x.page({ before: x.gaps()[0].to.at + 5 * MIN })).gaps[0] || {}).state; await x.catch();
    const says = []; for (const now of [{ ...OK, state: 'unknown', why: 'never-authenticated' }, { ...OK, state: 'vault-locked', why: 'vault-locked' }, { ...OK, state: 'needs-credentials', why: 'app' }, OK]) { st = now; await x.eng.pass(A, { force: true }); says.push(await spot()); }
    await x.looks(); const out = { says: says.join(), missing: x.holds().missing }; await x.end(); return out;
  };
  const so = await signedOut(ENG, 'signed-out'), sor = await signedOut(engineWith('asks-no-account', ' && !cannotAsk((live.get(rec.id) || {}).authState)', ''), 'signed-out-red');
  ok(so.says === 'waits,waits,waits,open' && so.missing === 0, 'an account that was disconnected, whose vault is locked, or whose application is gone: nothing says that they are being brought, until it can ask again', so);
  ok(sor.says === 'open,open,open,open', 'RED, the account not asked: it says so all the while', sor);
  const paused = async (E, tag) => {
    const x = await scene(E, tag, NIGHT), follows = await x.follow(); await x.catch(); await x.asks(5);
    const from = x.v.asked.length, says = async () => { const top = x.gaps()[0].to, p = await x.page({ before: top.at + 5 * MIN }), a = await x.eng.readForAsync(AG, A, ROOM, { limit: 5, beforeAt: top.at + MIN }); return [(p.gaps[0] || {}).state, (a.records.find((r) => r.gapBefore) || {}).gapBefore || null]; };
    await x.eng.setRefresh(A, ROOM, 'paused'); await x.looks(5); const out = { follows, asked: x.v.asked.length - from, n: x.log().length, paused: await says() };
    await x.eng.setRefresh(A, ROOM, null); out.on = await says(); await x.looks(); out.missing = x.holds().missing; await x.end(); return out;
  };
  const p = await paused(ENG, 'paused'), pr = await paused(engineWith('reads-it-all-the-same', " && !(en.refresh && en.refresh.every === 'paused');", ';'), 'paused-red');
  ok(p.follows && p.asked === 0 && p.n === 462 && p.paused[0] === 'waits' && /are missing: this conversation is not being read now, they come once it is\)$/.test(p.paused[1] || ''), 'paused by its person: nothing more is asked, what was in hand is written, and the spot says that they come once it is read again', p);
  ok(p.on[0] === 'open' && /are still being brought/.test(p.on[1] || '') && p.missing === 0, 'read again, it says that they are being brought, and they are', p);
  ok(pr.asked > 0 && pr.paused[0] !== 'waits', 'RED, not looked at: it goes on asking, and says so', pr);
}

console.log('④ the disk refuses');
{
  /** `spoil(store, once)` = what goes wrong, `once()` = is it the first time */
  const disk = async (E, tag, spoil) => {
    const w = await scene(E, tag, NIGHT); await w.catch(); let n = 0; spoil(w.eng.store, () => n++ === 0);
    await w.looks(); await until(() => w.row(ROOM).unread === UNREAD + 1000, 100); const g = w.gaps()[0] || {}, h = w.holds(), out = { missing: h.missing, twice: h.twice, state: g.state, n: g.n, unread: w.row(ROOM).unread, marks: w.row(ROOM).atYouAts.length, asked: w.v.asked.length, waited: w.waits.some((x) => x === 5 * MIN) }; await w.end(); return out;
  };
  const full = () => Object.assign(new Error('made up'), { code: 'ENOSPC' });
  const pages = (store, once) => { const real = store.prependRecordsAsync; store.prependRecordsAsync = async (...a) => { if (once()) throw full(); return real(...a); }; };
  const moved = (store, once) => { const real = store.prependRecordsAsync; store.prependRecordsAsync = async (...a) => (once() ? { appended: 0, fresh: [], abandoned: true } : real(...a)); };
  const rowOf = (applied) => (store, once) => { const real = store.index.update; store.index.update = async (fn, o) => { if (!(o && o.durable) || !once()) return real.call(store.index, fn, o); if (applied) await real.call(store.index, fn, o); throw Object.assign(new Error('made up'), applied ? { code: 'not-durable', applied: true } : { code: 'store-blocked' }); }; };
  const all = (x) => x.missing === 0 && x.twice === 0 && x.state === 'done' && x.n === 800 && x.unread === UNREAD + 1000 && x.marks === 10;
  const d1 = await disk(ENG, 'disk-full', pages), d1r = await disk(withOwn('taken-for-written', "— tried again`); return SAVE_MS; }", '— tried again`); }'), 'disk-full-red', pages);
  ok(all(d1) && d1.asked === 17 && d1.waited, 'the pages cannot be written: they stay in hand and are laid again five minutes later, nothing asked twice', d1);
  ok(d1r.missing === 200 && d1r.state === 'done', `RED, taken for written: ${d1r.missing} messages are lost, and the stretch is called whole`, d1r);
  const d2 = await disk(ENG, 'log-moved', moved); ok(all(d2) && d2.asked === 17, 'the log changed under the rewrite: laid once more', d2);
  const d3 = await disk(ENG, 'row-refused', rowOf(false)), d3r = await disk(withOwn('row-taken-for-written', 'countOwed(rec, convId); hands.delete(rec.id); throw err; }', ' }'), 'row-refused-red', rowOf(false));
  ok(all(d3) && d3.asked === 21 && d3.waited, "the pages stand in the log and the row cannot be written: they are asked once more, and what the row says is true", d3);
  ok(d3r.n !== 800, `RED, gone on as if it were: eight hundred came, and it is said of ${d3r.n}`, d3r);
  const d4 = await disk(ENG, 'not-on-disk-yet', rowOf(true)); ok(all(d4) && d4.asked === 17, 'the row stands and is not on the disk yet: it goes on', d4);
}

console.log('⑤ what push had brought');
{
  /** one came by itself and a whole walk followed: from there on push carries it. Then sixty more came so, and nothing for a night; or all of the two hundred and sixty did */
  const carried = async (E, tag, { night: out }) => {
    const w = await scene(E, tag, []), by = NIGHT.slice(0, out ? 61 : 261); await w.follow();
    w.v.said.push(by[0]); await w.push(ROOM, by[0]); await w.eng.refresh(A, ROOM);
    w.v.said.push(...by.slice(1)); for (const x of by.slice(1)) await w.push(ROOM, x); await until(() => w.row(ROOM).lastAt === by.at(-1).at); if (out) w.v.said.push(...NIGHT.slice(61));
    w.now = NOW + 30e3; await w.eng.refresh(A, ROOM);   // within the time in which the lane was heard of
    await w.eng.settleWakes(); w.heard(); const g = w.gaps()[0] || {}, says = async () => (await w.page()).gaps.map((s) => `${s.state} ${s.n}`).join(), o = { held: g.held || 0, quiet: !!g.quiet, open: await says(), line: 0 };
    await w.looks(); Object.assign(o, { missing: w.holds().missing, then: await says(), lines: w.heard().lines.map((x) => x.replace(/^(\d+) earlier.* brought(.*?)\. Read them.*$/, '$1$2')) }); await w.end(); return o;
  };
  const c1 = await carried(ENG, 'carried', { night: false }), c2 = await carried(ENG, 'carried-night', { night: true });
  ok(c1.held === 60 && c1.quiet && c1.open === '' && c1.missing === 0 && c1.then === '' && !c1.lines.length, 'two hundred and sixty came by themselves between two reads: nothing is missing, and nothing says so, to a person or an agent', c1);
  ok(c2.held === 60 && !c2.quiet && c2.open === 'open 0' && c2.missing === 0 && c2.then === 'done 739' && c2.lines.join() === '739; up to 79 match your rule', 'sixty came by themselves, then a night was missed: it is said, and those sixty are not counted', c2);
  const r1 = await carried(withOwn('as-if-missing', '(await spanOf(rec, convId, { top: to, from })).length', '0'), 'carried-count-red', { night: false }), r2 = await carried(engineWith('said-all-the-same', '{ quiet: carriedSince(rec, before, lane)', '{ quiet: false'), 'carried-said-red', { night: false });
  ok(r1.then === 'done 60' && r1.lines.length === 1, `RED, not counted when it was filed: «${r1.lines[0]}» is told of messages that were there`, r1);
  ok(r2.open === 'open 0' && r2.then === '', 'RED, not asked whether its oldest message was there: the window says that messages are missing', r2);
  /** a night was missed, then push is there again; the first catch-up was cut after three pages, sixty more were said, and the next one ends within what the first had brought */
  const cutBefore = async (E, tag) => {
    const w = await scene(E, tag, NIGHT), more = night(61, 1100, 'z'), real = w.v.history, says = async () => (await w.page()).gaps.map((s) => `${s.state} ${s.n}`).join(); let n = 0;
    w.v.said.push(more[0]); await w.push(ROOM, more[0]); w.v.history = async (...a) => { if (++n === 4) throw new ChannelError('vendor-error', 'made up', { retryable: true }); return real(...a); };
    await w.eng.refresh(A, ROOM).catch(() => null); const o = { first: w.log().length, none: w.gaps().length }; w.v.said.push(...more.slice(1)); w.now = NOW + 30e3; await w.eng.refresh(A, ROOM);
    const g = w.gaps()[0] || {}; Object.assign(o, { oldest: (g.to || {}).id, held: g.held, open: await says() }); w.v.refuse = () => new ChannelError('forbidden', 'made up', { retryable: false }); await until(() => (w.row(ROOM).lane || {}).lastPushAt); await w.looks(); o.asked = w.v.asked.length; o.ended = await says(); await w.end(); return o;   // what push brought is live work until its batch is counted (a quarter of a second, by the real clock), and no look goes before it
  };
  const k1 = await cutBefore(ENG, 'cut-before'), k2 = await cutBefore(engineWith('a-copy-is-enough', ' && Number(laneOf(row).walkStartedAt) >= since;', ';'), 'cut-before-red');
  ok(k1.first === 162 && k1.none === 0 && k1.oldest === id(861) && k1.held === 10 && k1.open === 'open 0' && k1.asked === 1 && k1.ended === 'ended 0', 'the oldest message of a catch-up stands there because the one before it was cut: messages are missing, and it is said, also where the service refuses them', k1);
  ok(k2.oldest === id(861) && k2.open === '' && k2.asked === 1 && k2.ended === '', 'RED, a copy taken for one that came by itself: eight hundred and fifty are missing and nothing ever says so', k2);
}

console.log('⑥ who opens it before the rest lands');
{
  const opened = async (E, tag) => {
    const w = await scene(E, tag, NIGHT); await w.catch(); await w.eng.markRead(A, ROOM); await w.looks();
    const spots = async () => (await w.page()).gaps, s = (await spots())[0] || {}, out = { unread: w.row(ROOM).unread, n: s.n, you: s.you }; await w.eng.markRead(A, ROOM); out.stays = (await spots()).length; await w.eng.markRead(A, ROOM, null, { seen: ['another'] }); out.other = (await spots()).length;
    await w.eng.markRead(A, ROOM, null, { seen: [s.key] }); out.goes = (await spots()).length; await w.end(); return out;
  };
  const o1 = await opened(ENG, 'opened'), o2 = await opened(engineWith('any-mark-read', 'Stretch.markedRead(was, seen)', "was.filter((s) => s.state !== 'done')"), 'opened-red');
  ok(o1.unread === 0 && o1.n === 800 && o1.you === 8, 'the chat was opened, and so marked read, before the rest came: the finished line alone says that eight hundred came and that eight of them name the person', o1);
  ok(o1.stays === 1 && o1.other === 1 && o1.goes === 0, 'it outlives a Mark read of one who has not seen it, and goes with the first one after that', o1);
  ok(o2.stays === 0, 'RED, gone with the next Mark read: nobody ever hears of those eight', o2);
  const hears = async (E, tag, rules, said = NIGHT.slice(0, 400)) => { const w = await scene(E, tag, said), follows = await w.follow(rules); await w.catch(); await w.eng.settleWakes(); w.heard(); await w.looks(); const out = { follows, lines: w.heard().lines.map((x) => x.replace(/^(\d+) earlier.* brought(.*?)\. Read them.*$/, '$1$2')).join() }; await w.end(); return out; };
  const NO = [{ kind: 'keyword', value: 'nowhere' }], h1 = await hears(ENG, 'matches-none', NO), h2 = await hears(withOwn('told-of-none', 'if (m === 0 && !judged.size && !cut) continue;', ';'), 'matches-none-red', NO), h3 = await hears(ENG, 'matches-perhaps', [...NO, { kind: F.PLACE_RULE_KINDS[0] }]);
  ok(h1.follows && h1.lines === '' && h2.lines === '200; 0 match your rule', 'none of them matches the rule of an agent that follows the chat: no line for it. RED, not looked at: «0 match your rule»', { h1, h2 });
  const few = anchored(OWN_SRC, 'const COUNT_MAX = 5000;', 'const COUNT_MAX = 200;', 'a small count'), OLD = [{ kind: 'keyword', value: 'urgent 100' }], h4 = await hears(withOwn('counts-few', 'const COUNT_MAX = 5000;', 'const COUNT_MAX = 200;'), 'matches-older', OLD, NIGHT), h5 = await hears(withOwn('counts-few-says-none', ' && !cut) continue;', ') continue;', few), 'matches-older-red', OLD, NIGHT);
  ok(h4.lines === '800; 0 of the newest 200 match your rule' && h5.lines === '', 'a stretch longer than what is asked: the line goes, and says of how many. RED, taken for all of them: one matches further down, and the agent hears nothing', { h4, h5 });
  ok(h3.follows && h3.lines === '200; 0 match your rule (only its parts that need no judge and no place were asked)', 'where a part of the rule was not asked, the line goes and says so', h3);
}
report();
