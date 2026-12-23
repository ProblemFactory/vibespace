#!/usr/bin/env node
// test-notify-retry-repeat — A PARKED NOTICE SENT AGAIN BEHIND A TRY THAT GOT NO VERDICT SAYS SO, AND EACH POSSIBLE TURN IS COUNTED ONCE
// (B-574d, 主开发 r16356). A post whose write timed out behind its connect may have started a turn: the retry park posts the notice again by its
// own table, and before, the agent read it twice as news while the ledger counted one of the two turns. FAST, in-process: the REAL deliverer,
// jobs engine and hand-over view over the park's rigs (scripts/lib/notify-retry-rigs.mjs), a scripted post, a manual clock.
//   ① THE MONEY of one notice, by how its tries ended: the first try with no verdict is counted, a later one is not, the frame that lands is
//     counted by itself; never connected, or refused by an answer: nothing, as before. Two notices in one frame are one possible turn. A
//     restart keeps what was counted. REDS: nothing counted before a landing (the release); a unit for every such try
//   ② THE WORDS: the next frame says it may be a repeat — of the whole message where it goes alone, of the lines it is true for in a frame of
//     several, whose card says it too; a prompt's list marks the line; a try that never connected says nothing. RED: the release's frame
//   ③ A HAND-OVER that carried the parked notice and got no verdict: the park's next try says it. RED: the park not told
//   ④ THE FALL: a notice that may have been read falls as one, into the list and into the jobs' own; what was counted stays counted. A wake the
//     pace held whose try got no verdict: its sender hears «may have been woken», never «NOT sent … send again» — on both roads of a fall. REDS
//   ⑤ the jobs' cap: a copy that may have been read and gives way is not journaled as «never delivered»
// Run: node scripts/test-notify-retry-repeat.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { rig, ownerRig, NOTIFY } from './lib/notify-retry-rigs.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const AR = require(path.join(REPO, 'src/agent-routes.js')), G = require(path.join(REPO, 'src/channel-groups.js'));
const DP = 'src/server/conversation-deliver.js', SP = 'src/server/stash-handover.js', JP = 'src/jobs.js';
const M = mutantCopies('ntrrepeat', REPO);
/** a copy of a product file with ONE edit, its anchor judged by name */
const copyOf = (rel, from, to, tag) => M.load(rel, anchored(fs.readFileSync(path.join(REPO, rel), 'utf8'), from, to, tag), tag);
const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });

// ── how a try ends ──
const WENT = () => ({ ok: false, reason: 'timeout', phase: 'write', transient: true, elapsedMs: 5250 });        // connected, the frame handed over, no verdict
const MISS = () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });      // never connected
const NO = () => ({ ok: false, reason: 'the inbox closed it', phase: 'write', code: 'EPIPE', transient: true });   // refused by an answer
const LANDS = () => ({ ok: true, phase: 'written', elapsedMs: 120 });
const REPEAT = /VibeSpace sent this before and no answer came back, so it may have reached you already \(a repeat, not news\)\.$/;
const LINE = '(sent before, no answer came back) ';
const nextTry = async (R) => { const e = R.deliver.retryPeek(R.cid)[0]; if (!e) throw new Error('NOT FORMED: nothing is parked'); await R.advance(Math.max(0, e.nextAt - R.now())); };

console.log('① the money of one notice, by how its tries ended');
/** one notice whose tries end as `ends` say, each at the park's own time → the units counted after each try, the holds asked for and spent */
let roads = 0;
async function road(ends, Deliver) {
  const R = rig('money-' + (++roads), Deliver ? { Deliver } : {}), texts = [], units = [];
  R.setAnswer((p, text) => { texts.push(text); return ends[texts.length - 1](); });
  await NOTIFY(R); units.push(R.ledger.length);
  while (texts.length < ends.length) { const n = texts.length; await nextTry(R); if (texts.length === n) throw new Error('NOT FORMED: the park tried nothing'); units.push(R.ledger.length); }
  return { units: units.join(), asked: R.authorized.length, spent: R.ledger.map((x) => x.hold).join(), back: R.releases.length, left: R.deliver.retryCount(R.cid), texts, R };
}
const show = (r) => JSON.stringify({ units: r.units, asked: r.asked, spent: r.spent, back: r.back, left: r.left });
{
  const two = await road([WENT, LANDS]);
  ok(two.units === '1,2' && two.asked === 2 && two.spent === 'h1,h2' && two.back === 0 && two.left === 0, 'the first post went and got no verdict, the next one landed: two possible turns, two units, each on a hold of its own', show(two));
  const later = await road([MISS, WENT, WENT, LANDS]);
  ok(later.units === '0,1,1,2' && later.asked === 2 && later.spent === 'h1,h2' && later.left === 0, 'never connected, then twice no verdict, then landed: ONE unit for the tries with no verdict, one for the landing', show(later));
  const none = await road([MISS, MISS, LANDS]), said = await road([MISS, NO, LANDS]);
  ok(none.units === '0,0,1' && none.asked === 1 && none.spent === 'h1' && said.units === '0,0,1' && said.asked === 1 && said.spent === 'h1', 'never connected, or refused by an answer: nothing is counted before the landing, on the one hold, as before', show(none) + ' ' + show(said));
  const RULE = '    if (!entries.some((e) => !e.counted)) return;\n';
  const never = await road([WENT, LANDS], copyOf(DP, RULE, '    return;\n', 'nothing counted before a landing')), each = await road([MISS, WENT, WENT, LANDS], copyOf(DP, RULE, '', 'a unit for every such try'));
  ok(never.units === '0,1' && never.spent === 'h1', 'RED (the release): one unit for two possible turns — the first one ran beside the ceiling', show(never));
  ok(each.units === '0,1,2,3', 'RED: a unit for every try with no verdict — a notice the park tries for an hour uses the account\'s hour alone', show(each));
}
/** two jobs' notices parked, then posted in one frame that got no verdict, then in one that landed; a restart between them when asked */
async function together(restart) {
  const R = ownerRig('together'), j2 = { ...R.job, id: 'jb-bbbb2222', name: 'second-watch' }; R.jm.jobs.set(j2.id, j2);
  R.answerAll(MISS); await R.notify('finished one'); await R.notify('finished two', { job: j2 });
  const parked = R.deliver.retryCount(R.cid); R.answerAll(WENT); await nextTry(R);
  const first = { frames: R.calls.length - 2, units: R.ledger.length };
  if (restart) { R.reboot(); R.answerAll(WENT); await nextTry(R); }
  const again = { frames: R.calls.length - 2, units: R.ledger.length };
  R.answerAll(LANDS); await nextTry(R);
  return { parked, first, again, end: { frames: R.calls.length - 2, units: R.ledger.length }, left: R.deliver.retryCount(R.cid), text: R.calls.at(-1), card: R.cards.at(-1) || {}, R };
}
const one = await together(false), over = await together(true);
ok(one.parked === 2 && one.first.frames === 1 && one.first.units === 1 && one.end.units === 2 && one.left === 0, 'two notices in ONE frame with no verdict: one possible turn, one unit — and one for the frame that landed', JSON.stringify([one.parked, one.first, one.end, one.left]));
ok(over.first.units === 1 && over.again.frames === 2 && over.again.units === 1 && over.end.units === 2 && over.left === 0, 'the hub starts again in between: what was counted is on disk — a second try with no verdict counts nothing more', JSON.stringify([over.first, over.again, over.end]));

console.log('② the words of the next frame');
{
  const r = await road([WENT, LANDS]), plain = await road([MISS, LANDS]), card = r.R.cards.at(-1) || {};
  ok(!/may have reached you/.test(r.texts[0]) && r.texts[1].startsWith(r.texts[0].trim()) && REPEAT.test(r.texts[1]), 'a notice that goes alone: the same words, and behind them that it may be a repeat', r.texts[1]);
  ok(card.recorded === r.texts[1] && !REPEAT.test(String(card.text)), '…its card keeps the notice\'s own words and is matched by the frame as it was written', JSON.stringify(card).slice(0, 400));
  ok(plain.texts[1] === plain.texts[0], 'a try that never connected: the same words, nothing about a repeat', plain.texts[1]);
  const release = await road([WENT, LANDS], copyOf(DP, 'function mayHaveRead(e) { return !!e && ', 'function mayHaveRead(e) { return false && ', 'the frame that says nothing'));
  ok(release.texts[1] === release.texts[0], 'RED (the release): the second frame reads as news', release.texts[1]);
  ok(/could not deliver earlier — they were sent before and no answer came back, so they may have reached you already \(a repeat, not news\):/.test(one.text) && one.text.split(LINE).length === 3 && !/the agent was busy|did not accept them/.test(one.text), 'a frame of several, all sent before: its lead and each of its lines say it, and nobody claims to know that the agent was busy', one.text);
  ok(/no answer came back when they were sent/.test(String(one.card.text)), '…and so does its card', String(one.card.text).slice(0, 300));
}
{ // one that went, one that never connected
  const R = ownerRig('mixed'), j2 = { ...R.job, id: 'jb-cccc3333', name: 'second-watch' }; R.jm.jobs.set(j2.id, j2);
  R.answerAll(WENT); await R.notify('finished one'); R.answerAll(MISS); await R.notify('finished two', { job: j2 });
  R.answerAll(LANDS); await R.turnEnd(); const text = R.calls.at(-1), lines = text.split('\n').filter((l) => l.startsWith('- ['));
  ok(R.calls.length === 3 && lines.length === 2 && lines.filter((l) => l.includes(LINE)).length === 1 && lines.find((l) => l.includes(LINE)).includes('finished one') && /1 of them was sent before and no answer came back, so that one may have reached you already/.test(text), 'a frame of two, one sent before: one line says it, the other is news', text);
  ok(R.ledger.length === 2 && R.deliver.retryCount(R.cid) === 0, '…two possible turns, two units', JSON.stringify(R.ledger));
}
{ // a prompt's own list
  const list = async (end) => { const R = rig('list-' + (++roads)); R.setAnswer(end); await NOTIFY(R); return AR.drainStashUnderCap(R.deliver, R.cid, 0, () => { }); }, went = await list(WENT), miss = await list(MISS);
  ok(went.includes(LINE) && /dc-watch finished/.test(went) && !miss.includes(LINE) && /dc-watch finished/.test(miss), 'a prompt that takes the parked notice inline: its line says it, and only where a try went', went.slice(-300));
}

console.log('③ a hand-over that carried it and got no verdict');
async function handed(HandOver) {
  const R = ownerRig('handed', HandOver ? { HandOver } : {});
  R.answerAll(MISS); await R.notify('finished one'); const before = R.ledger.length;
  R.session._isStreaming = false; R.answerAll(WENT); const r = await R.view.handOver('w1', { pressed: PRESS });
  const mid = { ok: r.ok, code: r.code, frames: R.calls.length, units: R.ledger.length - before, parked: R.deliver.retryCount(R.cid) };
  R.answerAll(LANDS); await nextTry(R);
  return { mid, text: R.calls.at(-1), frames: R.calls.length, units: R.ledger.length, left: R.deliver.retryCount(R.cid) };
}
{ const r = await handed();
  ok(r.mid.ok === false && r.mid.code === 'unreachable' && r.mid.frames === 2 && r.mid.units === 1 && r.mid.parked === 1, 'the person hands the notices over, the frame goes and nobody answers: the gate is told of that frame once, the notice stays parked', JSON.stringify(r.mid));
  ok(r.frames === 3 && REPEAT.test(r.text) && r.units === 2 && r.left === 0, '…the park\'s own next try says that it may be a repeat', r.text);
  const x = await handed(copyOf(SP, 'd.noteRetryUnanswered(cid, shownParked);', 'void 0;', 'the park not told of the hand-over'));
  ok(x.frames === 3 && !REPEAT.test(x.text), 'RED: the park is not told — the same words come a second time as news', x.text); }

console.log('④ the fall of a notice that may have been read');
async function falls(end, Deliver) {
  const R = rig('fall-' + (++roads), Deliver ? { Deliver } : {}); R.setAnswer(end); await NOTIFY(R);
  fs.unlinkSync(path.join(R.reg, `${R.pid}.json`)); await nextTry(R);
  const e = R.deliver.stashEntries(R.cid)[0] || {}, held = e.held || {};
  return { kind: held.kind || null, may: held.maybeDelivered === true, unanswered: held.unanswered === true, units: R.ledger.length, back: R.releases.length, line: AR.renderMsgStash([e]).text.includes(LINE), left: R.deliver.retryCount(R.cid) };
}
{ const w = await falls(WENT), m = await falls(MISS), x = await falls(WENT, copyOf(DP, "    if (!detail.maybeDelivered) detail = { ...detail, ...readMark(e) };", '    ', 'the fall that forgets it'));
  ok(w.kind === 'not-running' && w.may && w.unanswered && w.line && w.units === 1 && w.back === 0 && w.left === 0, 'its first post went, then the conversation ended: it waits in the list as one that may have been read, and its line says so; the unit stays counted', JSON.stringify(w));
  ok(m.kind === 'not-running' && !m.may && !m.line && m.units === 0 && m.back === 1, 'one that never connected: as before — nobody read it, its hold goes back', JSON.stringify(m));
  ok(x.kind === 'not-running' && !x.may && !x.line, 'RED: the fall forgets it — the next prompt brings it as news', JSON.stringify(x)); }
async function jobFalls(end, Jobs) {
  const R = ownerRig('jobfall', Jobs ? { Jobs } : {}); R.answerAll(end); await R.notify('finished one');
  fs.unlinkSync(R.regFile); await nextTry(R);
  const n = (R.jm.pendingNotifs.get(R.cid) || [])[0] || {}, held = n.held || {};
  return { kind: held.kind || null, may: held.maybeDelivered === true, unanswered: held.unanswered === true, says: /may have reached you/.test(AR.drainNotifsUnderCap(R.jm, R.deliver, R.cid, 0, () => { })) };
}
{ const w = await jobFalls(WENT), m = await jobFalls(MISS), x = await jobFalls(WENT, copyOf(JP, '...(extra.unanswered === true ? { unanswered: true } : {})', '', 'the cause of the mark lost').JobManager);
  ok(w.kind === 'not-running' && w.may && w.unanswered && w.says && !m.may && !m.says, 'a job\'s notice falls into the jobs\' own list the same way, and the next prompt\'s digest says it', JSON.stringify({ went: w, miss: m }));
  ok(x.may && !x.unanswered, 'RED: the jobs\' copy without its cause — the panel would name a server that stopped', JSON.stringify(x)); }

/** a paced wake of two senders, parked; every try of it ends as `end`; its fall is told as a group's is */
const S1 = 'ffffffff-0000-4000-8000-0000000000e1', S2 = 'ffffffff-0000-4000-8000-0000000000e2';
function wakeRig(end, Deliver) {
  const R = rig('wake-' + (++roads), Deliver ? { Deliver } : {});
  R.deliver.registerOwedWake('repeat', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }),
    fell: (cid, e, extra) => ({ taken: true, notice: { to: e.senders, why: 'paced-out', outcome: G.owedOutcome(extra), name: 'Made-up worker', reaches: true, command: e.key, where: 'group "made-up"', said: extra.reason } }) });
  R.setAnswer(end); for (const s of [S1, S2]) R.deliver.parkOwedWake(R.cid, { producer: 'repeat', key: 'k', retryInMs: 1000, sender: s, reason: 'paced' });
  R.told = (s) => R.deliver.stashEntries(s).map((x) => x.text).join(' | ');
  return R;
}
/** one try, then its fall by its producer (the whole entry, or one sender's part of it) → what each sender's list says */
async function wakeFalls(end, part, Deliver) {
  const R = wakeRig(end, Deliver); await nextTry(R); const e = R.deliver.owedEntries(R.cid, 'repeat')[0]; if (!e || e.attempts.length !== 2) throw new Error('NOT FORMED: the wake was not tried once: ' + JSON.stringify(e));
  if (part) R.deliver.fellOwedPart(R.cid, e, [S1], 'made-up cause', { why: 'mode-changed' }); else R.deliver.fellOwed(R.cid, e, 'made-up cause', { why: 'mode-changed' });
  return { one: R.told(S1), two: R.told(S2), units: R.ledger.length };
}
{ const MAY = /^Your wake of Made-up worker in group "made-up" may have been woken already \(may-have-landed\).*Waking them again may start a second turn\./, NOT = /was NOT sent \(mode-changed\).*or send again/;
  const w = await wakeFalls(WENT, false), p = await wakeFalls(WENT, true), m = await wakeFalls(MISS, false), x = await wakeFalls(WENT, false, copyOf(DP, 'if (!detail.maybeDelivered) detail = { ...detail, ...readMark(e) };', '', 'the wake that falls as never sent')), y = await wakeFalls(WENT, true, copyOf(DP, 'busy: null, ...detail, ...readMark(e) };', 'busy: null, ...detail };', 'the part that falls as never sent'));
  ok(MAY.test(w.one) && MAY.test(w.two) && !/send again|NOT sent/.test(w.one) && w.units === 1, 'a paced wake whose try got no verdict falls: each sender hears that it may have been woken, and no invitation to a second turn', JSON.stringify(w));
  ok(MAY.test(p.one) && p.two === '', '…and so where one sender\'s part of it falls; the other\'s wake goes on', JSON.stringify(p));
  ok(NOT.test(m.one) && m.units === 0, 'one that never connected: NOT sent, as before', JSON.stringify(m));
  ok(NOT.test(x.one) && NOT.test(y.one), 'RED (the release): «NOT sent … send again», of a wake that may have started a turn — both roads', JSON.stringify([x.one, y.one])); }

/** …and by its hour: every try ends as `end` until the park gives up → what the sender reads */
async function wakeSpent(end, Deliver) {
  const R = wakeRig(end, Deliver); let n = 0; while (R.deliver.owedEntries(R.cid, 'repeat').length) { if (++n > 40) throw new Error('NOT FORMED: the wake never falls'); await nextTry(R); }
  return { n, units: R.ledger.length, says: R.told(S1) };
}
{ const w = await wakeSpent(WENT), m = await wakeSpent(MISS), x = await wakeSpent(WENT, copyOf(DP, '`${mayHaveRead(e) ? `${what} was not confirmed` : `the agent did not accept ${what}`} in', '`the agent did not accept ${what} in', 'the bound that knows what nobody knows'));
  ok(w.n > 2 && /may have been woken already \(may-have-landed\): paced-out — the message was not confirmed in \d+ attempts over \d+ min\. Waking them again/.test(w.says) && !/did not accept/.test(w.says) && w.units === 1, 'tried for its whole hour with no verdict: «not confirmed», never «did not accept», and one unit for all of its tries', JSON.stringify(w));
  ok(/NOT sent \(paced-out\): paced-out — the agent did not accept the message in \d+ attempts/.test(m.says) && m.units === 0, 'never connected for its whole hour: the words of before', JSON.stringify(m));
  ok(/may have been woken already.*did not accept/.test(x.says), 'RED: a line that says both', x.says); }

console.log('⑤ the jobs\' cap');
{ const line = (may, Jobs) => { const R = ownerRig('cap', Jobs ? { Jobs } : {}); for (let i = 0; i <= 30; i++) R.jm._stashNotif(R.cid, R.job, { what: 'n' + i, at: Date.now() }, 'x', { held: { kind: 'not-reachable', ...(may && i === 3 ? { maybeDelivered: true, unanswered: true } : {}) } }); return R.logs.filter((l) => /fell off the/.test(l)); };
  const m = line(true), p = line(false), x = line(true, copyOf(JP, "${!sent ? 'never delivered' : sent < n ? 'the others never delivered' : 'not sent again'}", 'never delivered', 'the release\'s line').JobManager);
  ok(m.length === 1 && /gave way first\) — not sent again \(/.test(m[0]) && !/never delivered/.test(m[0]) && p.length === 1 && /never delivered/.test(p[0]), 'the copy that gives way may have been read: its line says that it is not sent again, never that it was never delivered; a plain one\'s says so as before', JSON.stringify([m, p]));
  ok(x.length === 1 && /never delivered/.test(x[0]), 'RED (the release): «never delivered», of a notice that may have been read', JSON.stringify(x)); }

report();
