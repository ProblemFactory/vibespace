#!/usr/bin/env node
// THE CARDS OF A LIVE TERMINAL (src/server/terminal-cards.js, row B-1c52, 主开发 r18332, r18337) — in-process: made files, the real follower and the real list, a clock, a watch and a socket of this suite's
// own. A page here holds what a window holds: the cards it was handed and the numbered edits, each as it came over the wire. THE LAW at every step: they are the cards a history of that file makes now, and
// no edit of another conversation's list ever came to it.
//   §1 WHO LOOKS: the first page begins the watch, the last ends it; one that comes back within a minute goes on where the file is, later it is read again; one that names the last edit it has is sent what came after it
//   §2 THE FILE: a row half written, a rewind, a stretch written twice, a file cut or put in another's place, more at once than is read here: drawn anew where no edit can say it, once in five seconds
//   §3 WHICH CONVERSATION: while it is asked nothing is told; another one is another list; the same one again goes on; and what has no cards says why. One that ENDED is read to its end, also for a page that was away,
//      and it is the conversation it ran last, looked at or not; one a new hub has not brought back yet has not ended
//   §4 a conversation nobody has spoken in: its file comes later
//   §5 a file that cannot be read is tried again three times, then it is said; a press reads it again
//   §6 ANOTHER MACHINE: its copy every five seconds while it grows and every fifteen when it is quiet; held back, away or silent is said, with the time its cards are from, and that it cannot see a /clear; one
//      reached by SSH alone is read at the opening and at a press; an end there is an end of the cards only where it was read
//   §7 a slow page is cut and told, and asks again; a page's later asks name the list by its mark
// REDS: each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { page } from './lib/followed-page.mjs';
import { conv, lines, talk, begun, worldIn } from './lib/followed-world.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const mod = (rel) => require(path.join(REPO, rel)), J = (x) => JSON.stringify(x), copy = (x) => JSON.parse(J(x));
const REL = 'src/server/terminal-cards.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), REAL = mod(REL), M = mutantCopies('terminal-cards', REPO);
const world = worldIn(scratchDir('terminal-cards'));
const red = (what, from, to) => M.load(REL, anchored(SRC, from, to, what), what.replace(/\W+/g, '-').slice(0, 40));

console.log('§1 WHO LOOKS');
const comes = async (T) => {
  const w = world(T), C = conv(), s = w.term('t1', { conv: C }), t = begun(w, C), a = page('a'), b = page('b'), before = J(s), r = {};
  r.none = [w.opens.length, w.watches.length, w.c.waits()];
  await w.look(a, 't1'); r.first = [w.odd(a, C), a.said(), w.watched().length, w.opens.length];
  await w.write(C, [t.user('Third.'), t.call('toolu_x')]); r.grew = [w.odd(a, C), a.given];
  await w.look(b, 't1'); r.second = [w.odd(b, C), w.opens.length, w.watched().length];
  await w.write(C, [t.result('toolu_x', 'three files'), t.say('Answer three.')]); r.both = [w.odd(a, C), w.odd(b, C)];
  await w.look(a, 't1', { on: false }); r.oneLeft = w.watched().length;
  w.one.gone(b.ws); await w.c.settle(); r.noneLeft = w.watched().length;
  const held = J(b.cards); await w.write(C, [t.user('Fourth.')]); r.quiet = J(b.cards) === held && J(a.cards).length > 0;
  await w.c.go(30000); r.kept = w.one.counts().lists;
  await w.look(a, 't1'); r.back = [w.odd(a, C), w.opens.length, w.watched().length, a.handed === a.cards.length];
  await w.look(a, 't1', { on: false }); await w.c.go(61000); r.later = [w.one.counts(), w.c.waits()];
  await w.look(a, 't1'); r.anew = [w.odd(a, C), w.opens.length];
  r.same = J(s) === before; w.one.gone(a.ws); r.logs = w.logs;
  return r;
};
/** a page that comes back by the last edit it has: within the minute, on a new socket, and when its list is gone and another page's stands */
const returns = async (T) => {
  const w = world(T), C = conv(), t = begun(w, C), a = page('a'), b = page('b'), r = {}; w.term('t1', { conv: C });
  await w.look(a, 't1'); const leaf = t.leaf(); await w.write(C, [t.user('Third.'), t.call('toolu_y')]); await w.look(a, 't1', { on: false });
  await w.write(C, [t.result('toolu_y', 'two files'), t.user('Taken back.')]); t.backTo(leaf); await w.write(C, [t.user('Another third.'), t.zeros()]);
  const had = a.given; await w.look(a, 't1', a.since()); r.held = [w.odd(a, C), a.held > 2, a.given - had, a.cards.filter((m) => m.rewound).length > 0];
  await w.look(a, 't1', a.since()); r.nothing = [w.odd(a, C), a.held];
  const far = a.since(); await w.look(a, 't1', { on: false }); await w.c.go(61000); await w.look(b, 't1');
  for (let i = 0; i <= far.sinceSeq; i++) await w.write(C, [t.say(`More ${i}.`)]);
  await w.look(a, 't1', far); r.gone = [w.odd(a, C), a.held, a.epoch !== far.sinceEpoch, a.epoch === b.epoch];
  return r;
};
{
  const r = await comes(REAL);
  ok(J(r.none) === '[0,0,0]', 'a terminal nobody looks at with the Cards face: no read, no watch, no clock', r.none);
  ok(J(r.first) === J([null, ['live'], 1, 1]), 'the first page is handed the cards of the file, and it is watched from then on', r.first);
  ok(J(r.grew) === '[null,1]' && J(r.both) === '[null,null]', 'the file grows: the page has every new card, and a result on its call\'s card, by edits alone', { grew: r.grew, both: r.both });
  ok(J(r.second) === '[null,1,1]', 'a second page is handed the same list: no second read, no second watch', r.second);
  ok(r.oneLeft === 1 && r.noneLeft === 0 && r.quiet, 'one page leaves: it goes on for the other; the last one\'s socket closes: the watch ends, and nothing is told', r);
  ok(r.kept === 1 && J(r.back) === '[null,1,1,true]', 'half a minute later a page comes back: the list it left, with what the file gained since, no read from its start', { kept: r.kept, back: r.back });
  ok(J(r.later) === J([{ terminals: 0, lists: 0, watches: 0 }, 0]) && J(r.anew) === '[null,2]', 'a minute after the last page nothing of it stands in the hub; whoever comes then is handed a fresh one', { later: r.later, anew: r.anew });
  ok(r.same && !r.logs.length, 'the session is what it was, a terminal, in every field', r.logs);
  const left = await comes(red('the watch left open', '    still(f); noTimer(f, \'anew\'); timer(f, \'keep\'', '    timer(f, \'keep\''));
  ok(left.noneLeft === 1, 'RED (the watch left open behind the last page): it stands', left.noneLeft);
  const c = await returns(REAL);
  ok(J(c.held) === '[null,true,0,true]' && J(c.nothing) === '[null,0]', 'a page that names the last edit it has is sent what came after it, a message taken back meanwhile too, and no card again; asked twice: nothing', c);
  ok(J(c.gone) === '[null,null,true,true]', 'its list is gone and another page has a fresh one: it is handed that one whole', c.gone);
  const byList = await returns(red('drawings counted in each list', 'f._normEpoch = drawings = Math.max(now(), drawings + 1);', 'f._normEpoch++;'));
  ok(byList.gone[0] !== null, 'RED (drawings counted in each list by itself): the fresh list passes for the old one, and what the page never had is missing', byList.gone);
  const old = await comes(red('handed as it was left', '    if (!f.waits) await read(f);\n', ''));
  ok(old.back[3] === false, 'RED (a list handed as it was left): what was said meanwhile is not in it yet', old.back);
}

console.log('§2 THE FILE');
{
  const w = world(), C = conv(), t = begun(w, C), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); a.said();
  const l = J(t.user('A question with a sign ü in it.')) + '\n', bytes = Buffer.from(l), k = bytes.indexOf(0xc3) + 1, n = a.cards.length;
  fs.appendFileSync(w.file(C), bytes.subarray(0, k)); await w.stir(C); const half = a.cards.length;
  fs.appendFileSync(w.file(C), bytes.subarray(k)); await w.stir(C);
  ok(half === n && a.cards.length === n + 1 && w.odd(a, C) === null, 'a row half written, cut inside a sign, is no card; whole, it is one', { half, n, odd: w.odd(a, C) });
  const kept = t.leaf(); await w.write(C, [t.user('A wrong turn.'), t.say('On it.')]); t.backTo(kept);
  await w.write(C, [t.user('The right one.'), t.zeros(), t.say('Yes.')]);
  ok(w.odd(a, C) === null && a.cards.filter((m) => m.rewound).length === 2 && a.given === 1, 'a rewind made in the terminal: the two cards taken back are struck on the page, by an edit', { odd: w.odd(a, C), given: a.given });
  const noStrike = async (T) => { const v = world(T), D = conv(), u = begun(v, D), p = page(); v.term('t1', { conv: D }); await v.look(p, 't1'); const at = u.leaf(); await v.write(D, [u.user('Wrong.'), u.say('On it.')]); u.backTo(at); await v.write(D, [u.user('Right.'), u.zeros(), u.say('Yes.')]); return v.odd(p, D); };
  ok(await noStrike(REAL) === null && await noStrike(red('no word beside the cards', "(op.op !== 'meta' || op.subtype === 'rewound')", "op.op !== 'meta'")) !== null, 'RED (no word but a card\'s goes out): what was taken back stands on the page as before');

  // a compaction writes the last rows a second time
  const again = [t.say('Before it.'), t.user('One more.')]; await w.write(C, again); const g0 = a.given;
  await w.write(C, again); await w.c.go(100); const soon = a.given; await w.c.go(5000);
  ok(a.given === g0 + 1 && w.odd(a, C) === null, 'rows written a second time: the list is read anew, once, and the page is handed it', { soon: soon - g0, given: a.given - g0, odd: w.odd(a, C) });
  const g1 = a.given; await w.write(C, again.slice(0, 1)); await w.c.go(4000); const four = a.given; await w.write(C, again.slice(1)); await w.c.go(1100); await w.c.go(6000);
  ok(four === g1 && a.given <= g1 + 2 && w.odd(a, C) === null, 'twice inside five seconds: it waits for the five to be over', { four: four - g1, given: a.given - g1 });

  // the file cut, and another one under its name
  const t2 = talk(), g2 = a.given; fs.writeFileSync(w.file(C), lines([t2.user('Begun again.'), t2.say('A shorter file.')])); await w.stir(C); await w.c.go(6000);
  ok(a.given === g2 + 1 && w.odd(a, C) === null && a.cards.length === 2, 'the file cut and written again: read anew', { given: a.given - g2, cards: a.cards.length });
  const t3 = talk(), g3 = a.given; fs.writeFileSync(w.file(C) + '.new', lines([t3.user('Another file.'), t3.say('One.'), t3.user('Two.'), t3.say('Three.')])); fs.renameSync(w.file(C) + '.new', w.file(C)); await w.stir(C, 'rename'); await w.c.go(6000);
  await w.write(C, [t3.user('And on.')]);
  ok(a.given === g3 + 1 && w.odd(a, C) === null && w.watched().length === 1, 'another file put in its place: read anew, and it is that one which is watched', { given: a.given - g3, odd: w.odd(a, C), watched: w.watched().length });

  // more at once than is read here
  const g4 = a.given, o4 = w.opens.length; await w.write(C, [t3.say('x'.repeat(REAL.GAP_BYTES + 10)), t3.user('Behind it.')]); await w.c.go(6000);
  ok(a.given === g4 + 1 && w.opens.length === o4 + 1 && w.odd(a, C) === null, 'more at once than is read here: the history\'s own reader reads it, and the page is handed the list', { given: a.given - g4, opens: w.opens.length - o4, odd: w.odd(a, C) && w.odd(a, C).first });
  // a long line that is still being written
  const g5 = w.opens.length, long = J(t3.say('y'.repeat(REAL.GAP_BYTES + 10))), cutAt = long.length - 40; fs.appendFileSync(w.file(C), long.slice(0, cutAt)); await w.stir(C); await w.c.go(60000); const held = w.opens.length - g5;
  fs.appendFileSync(w.file(C), long.slice(cutAt) + '\n'); await w.stir(C); await w.c.go(6000);
  ok(held === 1 && w.opens.length - g5 <= 3 && w.odd(a, C) === null, 'more at once, and its line is not whole yet: read once, not every five seconds; whole, it is a card', { held, opens: w.opens.length - g5, odd: w.odd(a, C) && w.odd(a, C).first });
  ok(!w.logs.length, 'none of it is a fault', w.logs);
}

console.log('§3 WHICH CONVERSATION');
const clears = async (T) => {
  const w = world(T), A = conv(), B = conv(), s = w.term('t1', { conv: A }), t = begun(w, A), u = begun(w, B), a = page(), r = {};
  await w.look(a, 't1'); a.said();
  s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: A, named: null, left: false, why: null };
  w.one.recheck(); await w.c.settle(); r.asked = a.said();
  const n = a.cards.length; await w.write(A, [t.user('Is it still this one?')]); r.told = a.cards.length - n;
  s._nobody = { was: A, named: B, left: true, why: null }; w.one.recheck(); await w.c.settle(); r.next = [w.odd(a, B), a.said().pop(), w.watched().map((x) => x === B)];
  await w.write(A, [t.say('Words of the first one.')]); await w.write(B, [u.user('Words of the second.')]); r.apart = w.odd(a, B);
  s._nobody = null; s.claudeSessionId = s.backendSessionId = B; w.one.recheck(); await w.c.settle(); r.own = [a.given, w.odd(a, B)];
  return r;
};
{
  const r = await clears(REAL);
  ok(J(r.asked) === '["changing"]' && r.told === 0, 'the hub does not know yet which conversation the terminal runs: the page is told that it changes, and no card comes', r);
  ok(J(r.next) === J([null, 'live', [true]]) && r.apart === null, 'its program names another one: the page is handed that one\'s list, that file is watched, and no word of the first comes to it', { next: r.next, apart: r.apart });
  ok(J(r.own) === '[2,null]', 'that one is proven the window\'s own: the page goes on, handed nothing twice', r.own);
  const bad = await clears(red('told while it is asked', 'if (f && moved) { f.paused = true;', 'if (f && moved) {'));
  ok(bad.told > 0, 'RED (told on while it is asked): a card comes for a conversation the terminal may have left', bad.told);

  const w = world(), A = conv(), B = conv(), s = w.term('t1', { conv: A }), t = begun(w, A), a = page(); begun(w, B);
  let go = null; w.hold = new Promise((x) => { go = x; });
  const asked = w.one.look(a.ws, { terminal: 't1', on: true, askId: 7 }, { by: 'human:1' }); await new Promise((x) => setImmediate(x));
  s.claudeSessionId = s.backendSessionId = B; w.one.recheck(); w.hold = null; go(); await w.c.settle(); await asked; await w.c.settle();
  ok(w.odd(a, B) === null && a.given === 1 && a.last.askId === 7, 'cleared while the first list was still being read: the page is handed the second one alone', { odd: w.odd(a, B), given: a.given });
  s.claudeSessionId = s.backendSessionId = A; w.one.recheck(); await w.c.settle(); const o = w.opens.length; a.said();
  s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: A, named: null, left: false, why: null }; w.one.recheck(); await w.c.settle(); await w.write(A, [t.user('Said meanwhile.')]);
  const b = page('b'); await w.look(b, 't1');
  s._nobody = null; s.claudeSessionId = s.backendSessionId = A; w.one.recheck(); await w.c.settle();
  ok(w.odd(a, A) === null && w.opens.length === o && J(a.said()) === '["changing","live"]', 'it was the same one: the page goes on where it was, with what was said meanwhile, and nothing is read again', { odd: w.odd(a, A), opens: w.opens.length - o });
  ok(J(b.states) === '["changing","live"]' && b.given === 1 && w.odd(b, A) === null, '…and a page that came while it was asked is handed the list then', { states: b.states, odd: w.odd(b, A) });
  {   // the list was still being read when the question came up: it is handed to nobody before the answer
    const v = world(), D = conv(), z = v.term('t1', { conv: D }), p = page(); begun(v, D); let on = null; v.hold = new Promise((x) => { on = x; });
    const l = v.one.look(p.ws, { terminal: 't1', on: true }, { by: 'human:1' }); await new Promise((x) => setImmediate(x));
    z.claudeSessionId = z.backendSessionId = null; z._nobody = { was: D, named: null, left: false, why: null }; v.one.recheck(); v.hold = null; on(); await v.c.settle(); await l; await v.c.settle();
    const early = [p.given, p.said()]; z._nobody = null; z.claudeSessionId = z.backendSessionId = D; v.one.recheck(); await v.c.settle();
    ok(J(early) === '[0,["changing"]]' && p.given === 1 && v.odd(p, D) === null && v.opens.length === 1 && v.watched().length === 1, 'a list whose reading ends while it is asked is handed to nobody until it is known to be the one', { early, given: p.given, odd: v.odd(p, D), opens: v.opens.length });
  }
  w.live.delete('t1'); fs.appendFileSync(w.file(A), lines([t.say('The last words.')])); w.one.recheck(); await w.c.settle(); await w.c.go(1500);
  ok(w.odd(a, A) === null && J(a.said()) === '["none: gone"]' && w.watched().length === 0, 'the terminal ended: that is said, and its last words are on the page', { odd: w.odd(a, A), watched: w.watched().length });

  // it ended while a page was away: within the minute, later, and one nobody here knows
  const ends = async (T) => {
    const v = world(T), D = conv(), u = begun(v, D), p = page(), q = page('q'), z = page('z'), r = {}; v.term('t1', { conv: D });
    await v.look(p, 't1'); const had = p.since(); await v.look(p, 't1', { on: false }); await v.write(D, [u.user('While it was away.'), u.say('Much was done.')]); v.live.delete('t1'); v.one.recheck(); await v.c.settle();
    await v.look(p, 't1', had); r.soon = [v.odd(p, D), p.held > 0, p.states.at(-1)]; await v.look(p, 't1', { on: false }); await v.c.go(61000); r.left = v.one.counts();
    await v.look(z, 't1'); r.late = [v.odd(z, D), z.states.join(), v.watched().length]; await v.c.go(30000); r.calm = v.c.waits();
    await v.look(q, 't-9'); r.none = [q.states.join(), q.given]; r.logs = v.logs.length; return r;
  };
  const e = await ends(REAL);
  ok(J(e.soon) === '[null,true,"none"]', 'it ended while a page was away: that one is sent what it missed, to the end', e);
  ok(J(e.left) === J({ terminals: 0, lists: 0, watches: 0 }) && J(e.late) === '[null,"none",0]' && e.calm === 0 && e.logs === 0, 'and after its list was let go it is read once more, for the page that asks, and followed no more', e);
  ok(J(e.none) === '["none: gone",0]', 'a terminal this hub never showed: it says that it ended, and hands nothing', e.none);
  const lost = await ends(red('its last conversation is not remembered', 'if (!f && was && t.lookers.size) {', 'if (false) {'));
  ok(lost.late[0] !== null, 'RED (what it showed last is not remembered): a window opened then has no cards at all', lost.late);
  {   // it ends while its first cards are being read; and one in which nobody ever spoke
    const v = world(), D = conv(), p = page(); begun(v, D); v.term('t1', { conv: D }); let on = null; v.hold = new Promise((x) => { on = x; });
    const l = v.one.look(p.ws, { terminal: 't1', on: true }, { by: 'human:1' }); await new Promise((x) => setImmediate(x)); v.live.delete('t1'); v.one.recheck(); v.hold = null; on(); await v.c.settle(); await l; await v.c.settle(); await v.c.go(3000);
    ok(v.odd(p, D) === null && J(p.said()) === '["none"]' && v.watched().length === 0, 'it ends while its cards are being read: they come, as those of a session that ended, and nothing is watched', { said: p.states, odd: v.odd(p, D), watched: v.watched().length });
    const x = world(), N = conv(), z = page(); x.term('t1', { conv: N }); await x.look(z, 't1'); x.live.delete('t1'); x.one.recheck(); await x.c.settle(); await x.c.go(60000);
    ok(J(z.said()) === '["live","none: gone"]' && !x.logs.length && x.c.waits() === 0, 'one in which nobody ever spoke ends: that is said, and a file that never came is no fault', { said: z.states, logs: x.logs });
  }

  {   // it went on with another conversation while nobody looked at the cards (a /clear is typed on the other face), and then it ended; and one that ended while it was changing
    const asked = (v, s, was) => { s.claudeSessionId = s.backendSessionId = null; s._nobody = { was, named: null, left: false, why: null }; v.one.recheck(); }, runs = (v, s, id) => { s._nobody = null; s.claudeSessionId = s.backendSessionId = id; v.one.recheck(); };
    const over = (v, id) => { v.live.delete(id); v.one.recheck(); return v.c.settle(); };
    const left = async (T) => {
      const v = world(T), D = conv(), E = conv(), N = conv(), s = v.term('t1', { conv: D }), y = v.term('t2', { conv: N }), p = page(), q = page('q'), z = page('z'), r = {}, u = begun(v, E); begun(v, D); begun(v, N);
      await v.look(p, 't1'); await v.look(p, 't1', { on: false }); asked(v, s, D); runs(v, s, E); await v.write(E, [u.user('An hour of work.')]); await over(v, 't1');
      await v.look(p, 't1'); r.soon = [v.odd(p, E), p.now.unread || null]; await v.look(p, 't1', { on: false }); await v.c.go(61000); await v.look(q, 't1'); r.late = [v.odd(q, E), q.now.unread || null];
      await v.look(z, 't2'); asked(v, y, N); await v.c.settle(); await over(v, 't2'); await v.c.go(1500); r.between = [v.odd(z, N), z.said().join(), z.now.unread || null, z.now.look || null, z.now.at > 0]; return r;
    };
    const g = await left(REAL);
    ok(J(g.soon) === '[null,null]' && J(g.late) === '[null,null]', 'after a /clear nobody saw on the cards the terminal ends: its cards are those of the conversation it ran last, to its end, within the minute and later', g);
    ok(J(g.between) === '[null,"live,changing,none: gone",true,null,true]', 'it ends while it is asked which one it runs: its cards stay, and nobody says that they go to its end', g.between);
    const seen = await left(red('what was looked at last', 'for (const [id, s] of activeSessions) if (hasCards(s)) keepLast(id, s, convOf(s));', '')); ok(seen.soon[0] !== null && seen.late[0] !== null, 'RED (only what a page looked at is noted): the conversation it left is shown as the one it ended with', seen);
    const sure = await left(red('sure of any end', 'f.sure = !was || was.sure;', 'f.sure = true;')); ok(sure.between[2] === null, 'RED (whatever was being asked at its end): «to its end» is said of a conversation it may have left', sure.between);

    const came = async (T) => { const v = world(T), D = conv(), s = v.term('t1', { conv: D }), p = page(), q = page('q'); begun(v, D); await v.look(p, 't1'); asked(v, s, D); await v.c.settle(); await v.look(q, 't1'); const first = q.said().join(); await over(v, 't1'); await v.c.go(1500); return [first, v.odd(q, D), q.given, q.now.unread || null, p.given]; };
    const cm = await came(REAL), cmRed = await came(red('only who holds them hears', '    if (stands()) for (const l of bare()) give(f, l);\n', ''));
    ok(J(cm) === '["changing",null,1,true,1]', 'a page that came while it was asked has no cards yet: at the end it is given them, and who had them is not given them again', cm); ok(cmRed[2] === 0, 'RED (told alone): that page says that the session ended, and is empty', cmRed);

    const moment = async (T) => { const v = world(T), D = conv(), s = v.term('t1', { conv: D }), p = page(); begun(v, D); await v.look(p, 't1'); await v.look(p, 't1', { on: false }); p.said(); const l = v.one.look(p.ws, { terminal: 't1', on: true, askId: 2 }, { by: 'human:1' }); asked(v, s, D); await v.c.settle(); await l; await v.c.settle(); const r = [p.said().join(), p.given]; runs(v, s, D); await v.c.settle(); return [...r, p.said().join(), v.odd(p, D)]; };
    const mo = await moment(REAL), moRed = await moment(red('given while it is asked', 'stands = () => t.f === f && !f.over && !f.paused; f.paused = false;', 'stands = () => t.f === f && !f.over; f.paused = false;'));
    ok(J(mo) === '["changing",1,"live",null]', 'a page comes back at the very moment the question comes up: it hears that it changes, and has its cards once it is known', mo); ok(moRed[1] === 2, 'RED (given all the same): it says that the cards follow, while nobody knows whose they are', moRed);

    const due = async (T) => { const v = world(T), D = conv(), s = v.term('t1', { conv: D }), t = begun(v, D), p = page(), again = [t.say('Before it.'), t.user('One more.')]; await v.look(p, 't1'); await v.write(D, again); await v.write(D, again); asked(v, s, D); await v.c.settle(); await v.look(p, 't1', { on: false }); await v.look(p, 't1'); await v.write(D, [t.user('Later.')]); runs(v, s, D); await v.c.settle(); await v.write(D, [t.say('And on.')]); return [v.odd(p, D), p.now.now]; };
    const DU = ['one that stands still', 'if (!f.state || unread(f)) {', 'if (!f.state) {'], du = await due(REAL), duRed = await due(red(...DU));
    ok(J(du) === '[null,"live"]', 'its list was to be drawn anew, and its pages left while it was asked: who comes back is given the cards of now, and they go on', du); ok(duRed[0] !== null, 'RED (given as it stood): old cards that never go on, under «they follow»', duRed);
  }
  {   // a hub that begins anew brings its terminals back one by one
    const back = async (T) => { const v = world(T), D = conv(), p = page(), q = page('q'); begun(v, D); v.word = (id) => ({ is: id === 't1' ? 'restoring' : 'not-read' }); await v.look(p, 't1'); await v.c.go(4000); const first = p.said().join(); v.term('t1', { conv: D }); await v.c.go(3000); await v.look(q, 't2'); await v.c.go(50000); const soon = q.said().join(); await v.c.go(20000); return [first, p.said().join(), v.odd(p, D), soon, q.said().join()]; };
    const bk = await back(REAL), bkRed = await back(red('whoever is not here has ended', "(onItsWay(t) ? { wait: true, why: 'starting' } : { none: 'gone' })", "{ none: 'gone' }"));
    ok(J(bk) === '["changing: starting","live",null,"changing: starting","none: gone"]', 'a terminal that is still on its way back is waited for and then has its cards; one of which nothing says that it comes, for a minute', bk); ok(bkRed[0] === 'none: gone', 'RED (asked of the hub\'s list alone): a terminal that runs is said to have ended', bkRed);
  }

  const why = async (over) => { const v = world(), p = page(); v.term('t', over); await v.look(p, 't'); return [p.said().join(), v.opens.length]; }, C = conv();
  const said = { chat: await why({ conv: C, mode: 'chat' }), codex: await why({ conv: C, backend: 'codex' }), copy: await why({ conv: C, isTmuxView: true }), first: await why({}), branch: await why({ conv: C, _forkRequested: true, _forkSourceId: C }), unknown: await why({ _nobody: { was: C, named: null, left: true, why: 'no-answer' } }), ssh: await why({ host: 'h1' }), mac: await why({ host: 'h1', _agentdSession: true, _idThere: 'no-procfs' }), old: await why({ host: 'h1', _agentdSession: true, _idThere: 'agent-older' }), lost: await why({ host: 'h1', _agentdSession: true, _idThere: 'not-held' }), waits: await why({ host: 'h1', _agentdSession: true, _idThere: 'waiting' }) };
  ok(J(said) === J({ chat: ['none: not-here', 0], codex: ['none: not-here', 0], copy: ['none: not-here', 0], first: ['none: not-yet', 0], branch: ['none: not-yet', 0], unknown: ['none: unknown', 0], ssh: ['none: ssh', 0], mac: ['none: no-procfs', 0], old: ['none: agent-older', 0], lost: ['none: not-held', 0], waits: ['none: not-yet', 0] }), 'a chat, another program\'s terminal, one whose conversation has no name yet, or none that anybody can say, and why its machine cannot: said by name, and nothing is read', said);
}

console.log('§4 A CONVERSATION NOBODY HAS SPOKEN IN');
{
  const w = world(), C = conv(), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); const first = [a.said(), a.cards.length, w.watched().length];
  await w.c.go(20000); const t = talk(); fs.writeFileSync(w.file(C), lines([t.user('Hello.'), t.say('Hello to you.')])); await w.c.go(15000);
  const come = w.odd(a, C); await w.write(C, [t.user('Go on.')]);
  ok(J(w.looks.slice(0, 4)) === '[false,true,false,true]', 'under its own names first, and soon in every folder of conversations (a linked folder and a worktree have another name)', w.looks);
  ok(J(first) === '[["live"],0,0]' && come === null && w.odd(a, C) === null && a.given === 1 && w.watched().length === 1, 'an empty list; its file comes later and is looked for until then; from its first row on every card is there', { first, come, given: a.given });
}

console.log('§5 A FILE THAT CANNOT BE READ');
{
  const w = world(), C = conv(), t = begun(w, C), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); a.said(); w.hungNow = true; await w.write(C, [t.user('While the disk hangs.')]); await w.c.go(6500); const quiet = a.said().length; await w.c.go(16000);
  const said = a.said(), logs = w.logs.length; w.hungNow = false; await w.look(a, 't1', { again: true });
  ok(quiet === 0 && J(said) === '["fault"]' && logs === 1 && w.watched().length === 1 && w.odd(a, C) === null, 'three more tries, then the page is told and the journal has one line; a press reads it again and it goes on', { quiet, said, logs, odd: w.odd(a, C) });
  w.hungNow = true; await w.write(C, [t.say('Once more.')]); w.hungNow = false; a.said(); await w.c.go(1500);
  ok(w.odd(a, C) === null && !a.said().length, 'one that is read again at the second try says nothing', w.odd(a, C));
  const v = world(), b = page(); v.term('t1', { conv: C }); fs.writeFileSync(v.file(C), lines([t.user('One.')])); v.breaks = true; await v.look(b, 't1'); const bad = b.said(); v.breaks = false; await v.look(b, 't1', { again: true });
  ok(J(bad) === '["fault"]' && v.odd(b, C) === null && v.watched().length === 1, 'a history that cannot be drawn is said, never an empty window; a press reads it again', { bad, odd: v.odd(b, C) });
}

console.log('§6 ANOTHER MACHINE');
{
  /** its file there, its copy here; what each look was asked in whose name */
  const there = (x) => (w, track) => ({ linkState: () => (x.link || 'online'), saidNothing: () => !!x.mute, connectedDevice: () => ({ helloInfo: () => x.hello || null }), fetchTranscript: (host, backend, id, { by, look }) => track((async () => {
    x.asked.push(by || 'hub'); if (x.during) x.during(); if (x.held) look.held = 'not-allowed-now'; else if (x.away) throw Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' }); else { const fp = path.join(w.dir, 'there.jsonl'); if (fs.existsSync(fp)) fs.copyFileSync(fp, w.file(id)); }
    return w.file(id); })()) });
  const x = { asked: [] }, w = world(REAL, { hosts: there(x) }), C = conv(), t = talk(), far = path.join(w.dir, 'there.jsonl'), a = page();
  const more = (rows) => fs.appendFileSync(far, lines(rows)); w.term('t1', { conv: C, host: 'h1', _agentdSession: true });
  more([t.user('Far away.'), t.say('Yes.')]); await w.look(a, 't1'); const first = [w.odd(a, C), a.last.kind, a.last.host, a.said()];
  more([t.user('And now?')]); await w.c.go(5000); const five = w.odd(a, C); await w.c.go(5000); const n = x.asked.length; await w.c.go(30000); const quiet = x.asked.length - n;
  ok(J(first) === J([null, 'paired', 'h1', ['live']]) && five === null && quiet === 2 && w.watched().length === 0 && !w.stamps.length, 'a paired machine: its copy is drawn, looked at after five seconds and every fifteen while it is quiet; no watch', { first, five, quiet });
  ok(x.asked[0] === 'human:1' && x.asked.slice(1).every((y) => y === 'hub'), 'the opening is asked in the person\'s name, every look behind it is the hub\'s own', x.asked);
  a.said(); x.held = true; await w.c.go(15000); const held = a.said(); x.held = false; x.away = true; await w.c.go(15000); const away = a.said(); x.away = false; more([t.say('Here again.')]); await w.c.go(15000);
  ok(J([held, away, a.said()]) === '[["held"],["away"],["live"]]' && w.odd(a, C) === null, 'a look that machine\'s list held back, and one it did not answer, are said once each; when it answers the cards go on', { held, away, odd: w.odd(a, C) });
  // a machine that is silent while its link counts as up; and the time its cards are from
  const good = w.c.now(); x.mute = true; await w.c.go(16000); const mute = a.said(), b2 = page('b2'); await w.c.go(30000); await w.look(b2, 't1'); const from = b2.last.state; x.mute = false; await w.c.go(16000); a.said(); w.one.gone(b2.ws);
  ok(J(mute) === '["away"]' && from.now === 'away' && from.at <= good && from.at > good - 16000, 'a machine that gives no answer while its link counts as up is away too, and its cards are from the last look it answered, whoever comes', { mute, from, good });
  x.hello = { platform: 'darwin' }; await w.c.go(16000); const blind = [a.said(), (await (async () => { const p = page(); await w.look(p, 't1'); w.one.gone(p.ws); return p.last.state; })()).blind]; x.hello = null; await w.c.go(16000); a.said();
  ok(J(blind) === '[["live"],true]', 'a machine on which nobody can see that a terminal goes on with another conversation: its page is told', blind);
  x.during = () => { x.during = null; w.one.gone(a.ws); }; const n1 = x.asked.length; await w.c.go(16000); await w.c.go(40000); ok(x.asked.length === n1 + 1, 'the last page leaves while that machine is being asked: it is not asked again', x.asked.length - n1); await w.look(a, 't1');
  w.one.gone(a.ws); await w.c.settle(); const m = x.asked.length; await w.c.go(50000); ok(x.asked.length === m, 'nobody looks: that machine is asked nothing', x.asked.length - m);

  {   // held back at the opening
    const z = { asked: [], held: true }, k = world(REAL, { hosts: there(z) }), E = conv(), p = page(), o = talk(); k.term('t1', { conv: E, host: 'h1', _agentdSession: true }); fs.appendFileSync(path.join(k.dir, 'there.jsonl'), lines([o.user('Behind a rule.')]));
    await k.look(p, 't1'); const first = [p.said(), p.last.historyNotLoaded !== null]; await k.c.go(16000); const quiet = p.said().length; z.held = false; await k.c.go(21000);
    ok(J(first) === '[["held"],true]' && quiet === 0 && J(p.said()) === '["live"]' && k.odd(p, E) === null, 'that machine\'s list holds the first look back: the page is told so; it is asked again, and once it may be looked at the cards come by themselves', { first, quiet, odd: k.odd(p, E) });
  }

  {   // …and nobody can say meanwhile which conversation the terminal runs: the same one again is looked at again
    const holds = async (T) => { const z = { asked: [], held: true }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), s = k.term('t1', { conv: E, host: 'h1', _agentdSession: true }); fs.appendFileSync(path.join(k.dir, 'there.jsonl'), lines([o.user('Behind a rule.')])); await k.look(p, 't1');
      s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: E, named: null, left: true, why: 'no-answer' }; k.one.recheck(); await k.c.settle(); s._nobody = null; s.claudeSessionId = s.backendSessionId = E; k.one.recheck(); await k.c.settle(); z.held = false; await k.c.go(30000); return [p.said().join(), k.odd(p, E), p.cards.length]; };
    const ho = await holds(REAL), hoRed = await holds(red('one that stands still', 'if (!f.state || unread(f)) {', 'if (!f.state) {'));
    ok(J(ho) === '["held,none: unknown,held,live",null,1]', 'a list held back, a time in which nobody knows what the terminal runs, and the same one again: it is asked again, and its cards come once they may', ho); ok(hoRed[2] === 0, 'RED (given as it stood): that machine is never asked again', hoRed);
  }
  // a terminal of another machine ends
  const ends = async (T, over, say = () => { }) => {
    const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (rows) => fs.appendFileSync(path.join(k.dir, 'there.jsonl'), lines(rows)); k.term('t1', { conv: E, host: 'h1', ...over }); put([o.user('Read.')]); await k.look(p, 't1'); const at = p.now.at;
    put([o.say('Half an hour of work.')]); say(z); k.live.delete('t1'); k.one.recheck(); await k.c.settle(); const once = [p.now.why, p.now.unread || null, p.now.look || null, p.now.at === at]; await k.c.go(5000); const then = [p.cards.length, p.now.unread || null, p.now.look || null], n = z.asked.length;
    z.away = z.held = false; await k.look(p, 't1', { again: true }); return { once, then, n, press: [k.odd(p, E), p.now.why, p.now.unread || null] };
  };
  const P = { _agentdSession: true }, eS = await ends(REAL, {}), eP = await ends(REAL, P), eA = await ends(REAL, P, (z) => { z.away = true; }), eH = await ends(REAL, P, (z) => { z.held = true; }), OLD = '["gone",true,true,true]', PRESS = '[null,"gone",null]';
  ok(J(eS.once) === OLD && J(eS.then) === '[1,true,true]' && eS.n === 1 && J(eS.press) === PRESS, 'a terminal reached by SSH alone ends: its cards are from when they were read, that machine is not asked by itself, and a press reads them to the end', eS);
  ok(J(eP.once) === OLD && J(eP.then) === '[2,null,null]' && J(eP.press) === PRESS, 'one of a paired machine: the last look brings the rest, and then they go to its end', eP);
  ok([eA, eH].every((e) => J(e.once) === OLD && J(e.then) === '[1,true,true]' && J(e.press) === PRESS), 'that machine does not answer, or is not to be looked at: the cards are from when they were read, until a press brings the rest', { eA, eH });
  const END = ['every end is the end', "const overOf = (f, known) => (known && f.sure ? GONE : { ...GONE, unread: true, ...(known ? {} : { look: true }) });", 'const overOf = () => GONE;'], eRed = [await ends(red(...END), {}), await ends(red(...END), P, (z) => { z.away = true; })];
  ok(eRed.every((e) => J(e.then) === '[1,null,null]'), 'RED (ended is ended): half an hour is missing, and the page says that the cards go to the end', eRed);

  const y = { asked: [] }, v = world(REAL, { hosts: there(y) }), D = conv(), u = talk(), b = page(), put = (rows) => fs.appendFileSync(path.join(v.dir, 'there.jsonl'), lines(rows)); v.term('t1', { conv: D, host: 'h2' });
  put([u.user('By SSH.')]); await v.look(b, 't1'); const open = [v.odd(b, D), b.last.kind, b.said()]; put([u.say('Later.')]); await v.c.go(120000); const still = [y.asked.length, b.cards.length]; await v.look(b, 't1', { again: true });
  ok(J(open) === J([null, 'ssh', ['read']]) && J(still) === '[1,1]' && v.odd(b, D) === null && y.asked.length === 2, 'a machine reached by SSH alone: read at the opening and at a press, and never between', { open, still, asked: y.asked.length, odd: v.odd(b, D) });
}

console.log('§7 A SLOW PAGE, AND A PAGE\'S LATER ASKS');
{
  const w = world(REAL, { limitBytes: 1000 }), C = conv(), t = begun(w, C), a = page(), b = page('b'); w.term('t1', { conv: C });
  await w.look(a, 't1'); await w.look(b, 't1'); a.ws.bufferedAmount = 5000; await w.write(C, [t.user('One.'), t.say('Two.')]); const cut = [a.lagged, w.odd(b, C)];
  a.ws.bufferedAmount = 0; await w.look(a, 't1'); await w.write(C, [t.user('Three.')]);
  ok(J(cut) === '[1,null]' && w.odd(a, C) === null && w.opens.length === 1, 'a page that does not take its frames is told so once, the other goes on; asked again, it is handed the list as it stands', { cut, odd: w.odd(a, C) });
  const mm = w.one.listUnder(a.sid, a.mark), was = a.mark, whole = !!mm && mm.total === a.cards.length; await w.write(C, '{"cut":'); fs.writeFileSync(w.file(C), lines([talk().user('Anew.')])); await w.stir(C); await w.c.go(6000);
  ok(whole && a.mark !== was && w.one.listUnder(a.sid, was) === null && w.one.listUnder(a.sid, a.mark).total === 1 && w.one.listUnder('cards-other', a.mark) === null, 'the list is had by its id and its mark; drawn anew it has another mark, and the old one names none', { was, now: a.mark });
  ok(w.stamps.length === 2 && w.stamps.every(([id, c, st, l, k]) => id === a.sid && c === C && st.byte === 0 && l === null && k === null), 'where each list begins in the file is kept under its id, for the older pages', w.stamps.length);
  ok(REAL.listUnder(a.sid, a.mark) === null, 'premise: no hub is installed here'); REAL.install(w.one); ok(REAL.listUnder(a.sid, a.mark) === w.one.listUnder(a.sid, a.mark) && REAL.recheck() === undefined, 'the hub\'s one is asked through the module');
}
report();
