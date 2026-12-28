#!/usr/bin/env node
// THE CARDS OF A LIVE TERMINAL (src/server/terminal-cards.js, row B-1c52, 主开发 r18332, r18337) — in-process: made files, the real follower and the real list, a clock, a watch and a socket of this suite's
// own. A page here holds what a window holds: the cards it was handed and the numbered edits, each as it came over the wire. THE LAW at every step: they are the cards a history of that file makes now, and
// no edit of another conversation's list ever came to it.
//   §1 WHO LOOKS: the first page begins the watch, the last ends it; one that comes back within a minute is given the list that stands, at once, and behind it what the file gained; later it is read again; one that names
//      the last edit it has is sent what came after it
//   §2 THE FILE: a row half written, a helper's row, a rewind, a stretch written twice, a file cut or put in another's place, more at once than is read here: drawn anew where no edit can say it, once in five seconds; where
//      each look finds another file it is said, and no clock draws again; many rows are told a few ms in a turn
//   §3 WHICH CONVERSATION: while it is asked nothing is told; another one is another list; the same one again goes on; and what has no cards says why. One that ENDED is read to its end, also for a page that was away,
//      and it is the conversation it ran last, looked at or not; one a new hub has not brought back yet has not ended
//   §4 a conversation nobody has spoken in: its file comes later, also under another folder's name
//   §5 a file that cannot be read is tried again three times, then it is said; a press reads it again; a disk that gives no answer is said too, at the opening as well, and keeps no page waiting; one that answers later is read then
//   §6 ANOTHER MACHINE: its copy every five seconds while it grows and every fifteen when it is quiet, where the file was found; none without a person's name where its list lets the hub not go, and one ask where it asks first; that, away or silent is said, with the time its cards are from, and that it cannot see
//      a /clear; a look that was held is made again by no clock; one that waits for a person's yes says so; a file that is not there is searched for ever more seldom; one reached by SSH alone is read at the opening and at a
//      press; an end there is an end of the cards only where it was read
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
  await w.look(a, 't1'); r.back = [w.odd(a, C), w.opens.length, w.watched().length, a.cards.length - a.handed];
  await w.look(a, 't1', { on: false }); await w.c.go(61000); r.later = [w.one.counts(), w.c.waits()];
  await w.look(a, 't1'); r.anew = [w.odd(a, C), w.opens.length];
  r.same = J(s) === before; w.one.gone(a.ws); r.logs = w.logs;
  return r;
};
/** a page that comes back by the last edit it has: while another page looked, while nobody did, and when its list is gone and another page's stands */
const returns = async (T) => {
  const w = world(T), C = conv(), t = begun(w, C), a = page('a'), b = page('b'), r = {}; w.term('t1', { conv: C });
  await w.look(a, 't1'); await w.look(b, 't1'); const leaf = t.leaf(); await w.write(C, [t.user('Third.'), t.call('toolu_y')]); await w.look(a, 't1', { on: false });
  await w.write(C, [t.result('toolu_y', 'two files'), t.user('Taken back.')]); t.backTo(leaf); await w.write(C, [t.user('Another third.'), t.zeros()]);
  const had = a.given; await w.look(a, 't1', a.since()); r.held = [w.odd(a, C), a.held > 2, a.given - had, a.cards.filter((m) => m.rewound).length > 0];
  await w.look(a, 't1', a.since()); r.nothing = [w.odd(a, C), a.held];
  await w.look(a, 't1', { on: false }); await w.look(b, 't1', { on: false }); await w.write(C, [t.say('Nobody looked.')]); await w.look(a, 't1', a.since()); r.behind = [w.odd(a, C), a.held, a.given - had];
  const far = a.since(); await w.look(a, 't1', { on: false }); await w.c.go(61000); await w.look(b, 't1');
  for (let i = 0; i <= far.sinceSeq; i++) await w.write(C, [t.user(`More ${i}.`)]);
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
  ok(r.kept === 1 && J(r.back) === '[null,1,1,1]', 'half a minute later a page comes back: the list it left, and behind it, as edits, what the file gained since; no read from its start', { kept: r.kept, back: r.back });
  ok(J(r.later) === J([{ terminals: 0, lists: 0, watches: 0 }, 0]) && J(r.anew) === '[null,2]', 'a minute after the last page nothing of it stands in the hub; whoever comes then is handed a fresh one', { later: r.later, anew: r.anew });
  ok(r.same && !r.logs.length, 'the session is what it was, a terminal, in every field', r.logs);
  const left = await comes(red('the watch left open', '    still(f); noTimer(f, \'anew\'); timer(f, \'keep\'', '    timer(f, \'keep\''));
  ok(left.noneLeft === 1, 'RED (the watch left open behind the last page): it stands', left.noneLeft);
  const c = await returns(REAL);
  ok(J(c.held) === '[null,true,0,true]' && J(c.nothing) === '[null,0]', 'a page that names the last edit it has is sent what came after it, a message taken back meanwhile too, and no card again; asked twice: nothing', c);
  ok(J(c.behind) === '[null,0,0]', 'nobody looked meanwhile: it is told that nothing came after its last edit, and the file\'s new row follows', c.behind);
  ok(J(c.gone) === '[null,null,true,true]', 'its list is gone and another page has a fresh one: it is handed that one whole', c.gone);
  const byList = await returns(red('drawings counted in each list', 'f._normEpoch = drawings = Math.max(now(), drawings + 1);', 'f._normEpoch++;'));
  ok(byList.gone[0] !== null, 'RED (drawings counted in each list by itself): the fresh list passes for the old one, and what the page never had is missing', byList.gone);
  const old = await comes(red('handed as it was left', 'if (f.clients.size === 1 || f.far || asks) hear(f, asks ? only.by : undefined);', ''));
  ok(old.back[0] !== null && old.back[2] === 0, 'RED (a list handed as it was left): what was said meanwhile never comes', old.back);
  /** the disk hangs while nobody looks: the page that comes back has the list that stands at once, and then the word */
  const hangs = async (T) => {
    const w = world(T), C = conv(), t = begun(w, C), a = page(); w.term('t1', { conv: C }); await w.look(a, 't1'); await w.look(a, 't1', { on: false }); await w.write(C, [t.user('Third.')]); w.stuck = true; a.said();
    void w.one.look(a.ws, { terminal: 't1', on: true, askId: 2 }, { by: 'human:1' }); await w.c.settle(); const soon = [a.given, a.cards.length, a.said().join()]; await w.c.go(REAL.SLOW_MS); return { soon, said: a.said().join(), watched: w.watched().length, again: async () => { w.stuck = false; await w.look(a, 't1', { again: true }); return [w.odd(a, C), a.now.now]; } };
  };
  const hg = await hangs(REAL), hgRed = await hangs(red('read before it is given', "noTimer(f, 'keep'); if (!has) give(f, only);", "noTimer(f, 'keep'); if (!f.clients.size) await read(f); give(f, only);"));
  ok(J(hg.soon) === '[2,5,"live"]' && hg.said === 'fault' && hg.watched === 0 && J(await hg.again()) === '[null,"live"]', 'the disk gives no answer as a page comes back: the list that stands at once, after fifteen seconds the word, and a press reads it again', hg);
  ok(hgRed.soon[0] === 1, 'RED (read first): the page waits with the disk, and hears nothing', hgRed.soon);
  /** …and it answers after all, behind that word */
  const late = async (T) => {
    const w = world(T), C = conv(), t = begun(w, C), a = page(); let free = null; w.term('t1', { conv: C }); await w.look(a, 't1'); a.said(); w.stuck = new Promise((r) => { free = r; }); await w.write(C, [t.user('Third.')]); await w.c.go(REAL.SLOW_MS); const word = a.said().join();
    w.stuck = false; free(); await w.c.settle(); await w.c.go(6000); return [word, a.said().join(), w.odd(a, C), w.watched().length];
  };
  const la = await late(REAL), laRed = await late(red('given up for good', "if (late && late === f.drawn && !f.tail && looked(f)) anew(f, 'late');", ''));
  ok(J(la) === '["fault","live",null,1]', 'a disk that answers twenty seconds later: the cards come back by themselves, and go on', la); ok(laRed[1] === '' && laRed[2] !== null, 'RED (given up for good): the file reads well, and the window says that it does not', laRed);
  /** the disk hangs at the opening */
  const shut = async (T) => {
    const w = world(T), C = conv(), a = page(), b = page('b'); let free = null; begun(w, C); w.term('t1', { conv: C }); w.shut = new Promise((r) => { free = r; });
    const asks = (p) => w.one.look(p.ws, { terminal: 't1', on: true, askId: 1 }, { by: 'human:1' }), l = [asks(a)]; await w.c.go(14000); const soon = a.said().join(); await w.c.go(2000); const word = a.said().join(); l.push(asks(b)); await w.c.settle(); const second = b.said().join();
    w.shut = null; free(); await Promise.all(l); await w.c.settle(); return [soon, word, second, a.said().join(), w.odd(a, C), w.odd(b, C)];
  };
  const sh = await shut(REAL), shRed = await shut(red('nothing is said at the opening', 'f.reading = true; long(f);', 'f.reading = true;')), meRed = await shut(red('who comes hears nothing', 'if (f.state) for (const l of who) tell(', 'if (false) for (const l of who) tell('));
  ok(J(sh) === '["","fault","fault","live",null,null]', 'the disk hangs at the opening: said after fifteen seconds, to a page that comes meanwhile too; and the cards come once it answers', sh); ok(shRed[1] === '', 'RED (nothing is said): an empty window for as long as it hangs', shRed); ok(meRed[2] === '', 'RED (who comes meanwhile hears nothing)', meRed);
  /** the finder of this computer: which look had no answer */
  const finds = async (T) => {
    const C = conv(), at = { conv: C, cwd: '/srv/nobody' }, how = (more, of = { ...at }) => T.findFile(of, { wide: true, slowMs: 5, ...more }).then((x) => (x === undefined ? 'nobody knows' : x)), own = [], back = [], silent = { fsp: { access: () => new Promise((_, no) => { back.push(no); }) } };
    for (let i = 0; i < 3; i++) own.push(await how(silent)); const asked = back.length; for (const no of back) no(new Error('ENOENT')); await new Promise((r) => setImmediate(r));
    let n = 0, free = null; const walk = { fsp: NONE, find: () => { n++; return new Promise((r) => { free = r; }); } }, out = [];
    for (let i = 0; i < 3; i++) out.push(await how(walk, at)); free('/srv/a-worktree/x.jsonl'); out.push(await how(walk, at));
    return [own.every((x) => x.endsWith(`-srv-nobody/${C}.jsonl`)), asked, out.join(), n, await how({ fsp: NONE, find: async () => null })];
  };
  const NONE = { access: async () => { throw new Error('ENOENT'); } }, OWN_WALK = ['each look its own walk', 'const walk = walkOf(conv, () => find(conv, cwd, { known: other, fsp }))', 'const walk = Object.assign(find(conv, cwd, { known: other, fsp }).catch(() => null), { taken() { } })'], SLOW_NONE = ['a slow walk found none', 'await within(() => walk, undefined);', 'await within(() => walk, null);'];
  const fd = await finds(REAL), fdRed = await finds(red(...OWN_WALK)), noRed = await finds(red(...SLOW_NONE)), oneRed = await finds(red('each look its own thread', "const lookOwn = require('./browser-env-line.js').looks();", 'const lookOwn = (file, read) => read();'));
  ok(oneRed[1] === 3, 'RED (the bound ends the wait alone): three looks by a clock hold three of the hub\'s file threads', oneRed);
  ok(J(fd) === '[true,1,"nobody knows,nobody knows,nobody knows,/srv/a-worktree/x.jsonl",1,null]', 'its own folder gives no answer: the name its file should have, and one look out there however often it is asked; a walk through the others that gives none: nobody knows yet, and the next look waits for the same walk and takes its answer', fd);
  ok(fdRed[3] === 4, 'RED (each look its own walk): each holds one of the hub\'s file threads for good', fdRed); ok(noRed[2].startsWith(',,'), 'RED (a slow walk found none): a file that stands there is said not to be', noRed);
  /** …in a list: a folder of conversations stands on a disk that gives no answer, and then it does (`what`: with the file · with none · its terminal ended meanwhile · another window looks for it too, and the first one comes back after its list is gone) */
  const walks = async (T, what) => {
    let n = 0, free = null; const real = (_w, track) => ({ find: (f, o) => track(T.findFile(f, { ...o, slowMs: 5, fsp: NONE, find: () => { n++; return new Promise((r) => { free = r; }); } })) }), w = world(T, { real }), C = conv(), a = page(), fp = w.elsewhere(C); w.term('t1', { conv: C });
    await w.look(a, 't1'); const word = a.said().join(); if (what === 'ended') { w.live.delete('t1'); w.one.recheck(); await w.c.go(3000); return [word, a.now.why, a.now.look === true]; }
    if (what === 'many') { const b = page('b'); w.term('t2', { conv: C }); await w.look(b, 't2'); await w.look(a, 't1', { on: false }); await w.c.go(61000); await w.look(a, 't1'); await w.c.go(61000); return [word, n, b.said().join(), a.said().join()]; }
    await w.c.go(600000); const all = n; if (what === 'file') fs.writeFileSync(fp, lines([talk().user('In a linked folder.')])); free(what === 'file' ? fp : null); await w.c.go(75000); return [word, all, a.said().join(), what === 'file' ? w.odd(a, C, fp) : a.cards.length];
  };
  const mw = await walks(REAL, 'many'), mwRed = await walks(red(...OWN_WALK), 'many'); ok(J(mw) === '["fault",1,"fault","fault"]', 'two windows, and one that comes back after its list was let go: one walk for that conversation in the whole hub', mw); ok(mwRed[1] > 4, 'RED (each look its own walk): one more thread held by each of them', mwRed);
  const wk = [await walks(REAL, 'file'), await walks(REAL, 'none'), await walks(REAL, 'ended')], wkRed = await walks(red('nobody knows is nobody spoke', 'if (f.waits && found === undefined) f.state = badOf(f); ', ''), 'file'), wmRed = await walks(red(...OWN_WALK), 'none');
  ok(J(wk) === '[["fault",1,"live",null],["fault",1,"live",0],["fault","gone",true]]', 'that disk gives no answer at the opening: the window says that it cannot read the conversation, never that nobody has spoken; in ten minutes one walk, not dozens; and once it answers the cards come, or it says that there are none yet', wk);
  /** …and then the disk with the conversation's own folder gives none either: the name its file should have is no file that was read */
  const own = async (T) => {
    let hangs = false; const never = () => new Promise(() => { }), fsp = { access: () => (hangs ? never() : NONE.access()) }, w = world(T, { real: (_w, track) => ({ find: (f, o) => track(T.findFile(f, { ...o, slowMs: 5, fsp, find: never })) }) }), C = conv(), a = page(); w.term('t1', { conv: C });
    await w.look(a, 't1'); const word = a.said().join(); hangs = true; w.stuck = true; await w.c.go(30000); return [word, a.said().join(), a.now.now];
  };
  const ow = await own(REAL), owRed = await own(red('a name is an answer', 'if (wide && fp === null) settled(', 'if (fp || (wide && fp === null)) settled('));
  ok(J(ow) === '["fault","","fault"]', 'its own folder gives no answer either: nothing is called live before it was read', ow); ok(owRed[1] === 'live,fault', 'RED (a name is an answer): live for fifteen seconds, over a disk that says nothing', owRed);
  ok(wkRed[0] === 'live', 'RED (nobody knows is nobody spoke): «no messages yet» over a conversation that has its cards', wkRed); ok(wmRed[1] > 10, 'RED (each look its own walk), in ten minutes', wmRed);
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

  // what somebody sent into a running turn waits in the program: told beside the cards to the page of a conversation of the third mode, to no terminal's
  { const q = (operation, content) => ({ type: 'queue-operation', operation, ...(content ? { content } : {}) }), v = world(), D = conv(), E = conv(), u = begun(v, D), x = begun(v, E), p = page(), o = page(); await v.write(D, [q('enqueue', 'before')]); v.term('t1', { conv: D, form: 'interactive' }); v.term('t2', { conv: E }); await v.look(p, 't1'); await v.look(o, 't2'); const first = J(p.waits);
    await v.write(D, [q('enqueue', 'one'), q('enqueue', '<task-notification>x</task-notification>'), u.say('It speaks.')]); await v.write(D, [q('dequeue'), u.user('before')]); await v.write(E, [q('enqueue', 'two'), x.say('Too.')]); const n = p.waits.length; await v.write(D, [u.say('More.')]);
    ok(first === J([['t1', D, ['before']]]) && J(p.waits.slice(1)) === J([['t1', D, ['before', 'one']], ['t1', D, ['one']]]) && p.waits.length === n && o.waits === undefined && v.odd(p, D) === null && !p.odd.length, 'the messages that wait in the program: with the first cards, and again where they change; a row of the program’s own is not one', { first, waits: p.waits, other: o.waits, odd: p.odd }); }

  // a helper's rows stand in a file of their own; the older programs wrote them between the others
  const helper = async (T) => { const v = world(T), D = conv(), u = begun(v, D), h = talk(), p = page(); v.term('t1', { conv: D }); await v.look(p, 't1'); const n = p.cards.length; await v.write(D, [{ ...h.user('A helper is asked.'), isSidechain: true }, { ...h.user('One under its call.'), parent_tool_use_id: 'toolu_h' }, u.user('And the program.')]); return [p.cards.length - n, p.given, p.odd.length]; };
  const aside = await helper(REAL), asideRed = await helper(red('a helper as the program', '|| raw.isSidechain || raw.parent_tool_use_id) continue;', ') continue;')); ok(J(aside) === '[1,1,0]', 'a helper\'s row is no card of this list', aside); ok(asideRed[0] > 1, 'RED (told as any row): its words stand among the program\'s own', asideRed);
  // many rows at once: a few ms in one turn of the loop
  const slices = async (T) => {
    const v = world(T), D = conv(), u = begun(v, D), p = page(); v.term('t1', { conv: D }); await v.look(p, 't1'); v.costs = 3; let on = true; v.turn = 0; (function tick() { v.turn++; if (on) setImmediate(tick); })();
    await v.write(D, Array.from({ length: 40 }, (_, i) => u.say(`Row ${i}.`))); for (let i = 0; i < 40 && v.told.length < 40; i++) await v.c.settle(); on = false;
    const n = new Map(); for (const k of v.told) n.set(k, (n.get(k) || 0) + 1); return [v.told.length, Math.max(...n.values()), v.odd(p, D)];
  };
  const sl = await slices(REAL), slRed = await slices(red('all in one turn', 'while (i < rows.length && (i === 0 || now() < till)) {', 'while (i < rows.length) {'));
  ok(J(sl) === '[40,3,null]', 'forty rows of three ms each: three in one turn of the loop, and all of them on the page', sl); ok(slRed[1] === 40, 'RED (all of them in one turn): the hub does nothing else meanwhile', slRed);
  // each look finds another file under the name than the one that was drawn
  const twice = async (T) => { const v = world(T), D = conv(), p = page(); begun(v, D); v.term('t1', { conv: D }); v.other = true; await v.look(p, 't1'); await v.c.go(60000); const r = [p.given, p.now.now, p.now.why || null, v.watched().length, p.cards.length]; v.other = false; await v.look(p, 't1', { again: true }); return [...r, v.odd(p, D), p.now.now]; };
  const tw = await twice(REAL), twRed = await twice(red('drawn again whatever it finds', 'if (f.fresh && ++f.apart >= APART) lost(', 'if (false) lost('));
  ok(J(tw) === '[2,"fault","apart",0,5,null,"live"]', 'twice in a row the first look finds another file than the one that was drawn: it is followed no more, the page is told why, and a press looks again', tw); ok(twRed[0] > 10, 'RED (no end to it): the whole list is drawn every five seconds', twRed);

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
    await v.look(p, 't1', had); r.soon = [v.odd(p, D), p.held === 0, p.states.at(-1)]; await v.look(p, 't1', { on: false }); await v.c.go(61000); r.left = v.one.counts();
    await v.look(z, 't1'); r.late = [v.odd(z, D), z.states.join(), v.watched().length]; await v.c.go(30000); r.calm = v.c.waits();
    await v.look(q, 't-9'); r.none = [q.states.join(), q.given]; r.logs = v.logs.length; return r;
  };
  const e = await ends(REAL);
  ok(J(e.soon) === '[null,true,"none"]', 'it ended while a page was away: that one goes on with the list it has, and is sent the rest, to the end', e);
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
    const cm = await came(REAL), cmRed = await came(red('only who holds them hears', 'for (const l of bare()) give(f, l);', ''));
    ok(J(cm) === '["changing",null,1,true,1]', 'a page that came while it was asked has no cards yet: at the end it is given them, and who had them is not given them again', cm); ok(cmRed[2] === 0, 'RED (told alone): that page says that the session ended, and is empty', cmRed);

    const moment = async (T) => {
      const v = world(T), D = conv(), s = v.term('t1', { conv: D }), p = page(), q = page('q'); begun(v, D); let on = null; v.hold = new Promise((x) => { on = x; });
      const l = [p, q].map((x) => v.one.look(x.ws, { terminal: 't1', on: true, askId: 2 }, { by: 'human:1' })); await new Promise((x) => setImmediate(x)); asked(v, s, D); v.hold = null; on(); await v.c.settle(); await Promise.all(l); await v.c.settle();
      const r = [q.said().join(), q.given]; runs(v, s, D); await v.c.settle(); return [...r, q.said().join(), v.odd(q, D)];
    };
    const mo = await moment(REAL), moRed = await moment(red('given while it is asked', 'stands = () => t.f === f && !f.over && !f.paused; f.paused = false;', 'stands = () => t.f === f && !f.over; f.paused = false;'));
    ok(J(mo) === '["changing",0,"live",null]', 'a second page waits for a list that is still being read as the question comes up: it hears that it changes, and has its cards once it is known', mo); ok(moRed[1] === 1, 'RED (given all the same): it says that the cards follow, while nobody knows whose they are', moRed);

    const due = async (T) => { const v = world(T), D = conv(), s = v.term('t1', { conv: D }), t = begun(v, D), p = page(), again = [t.say('Before it.'), t.user('One more.')]; await v.look(p, 't1'); await v.write(D, again); await v.write(D, again); asked(v, s, D); await v.c.settle(); await v.look(p, 't1', { on: false }); await v.look(p, 't1'); await v.write(D, [t.user('Later.')]); runs(v, s, D); await v.c.settle(); await v.write(D, [t.say('And on.')]); return [v.odd(p, D), p.now.now]; };
    const DU = ['one that stands still', 'if (!f.state || unread(f)) {', 'if (!f.state) {'], du = await due(REAL), duRed = await due(red(...DU));
    ok(J(du) === '[null,"live"]', 'its list was to be drawn anew, and its pages left while it was asked: who comes back is given the cards of now, and they go on', du); ok(duRed[0] !== null, 'RED (given as it stood): old cards that never go on, under «they follow»', duRed);
  }
  {   // a hub that begins anew brings its terminals back one by one
    const back = async (T) => { const v = world(T), D = conv(), p = page(), q = page('q'); begun(v, D); v.word = (id) => ({ is: id === 't1' ? 'restoring' : 'not-read' }); await v.look(p, 't1'); await v.c.go(4000); const first = p.said().join(); v.term('t1', { conv: D }); await v.c.go(3000); await v.look(q, 't2'); await v.c.go(50000); const soon = q.said().join(); await v.c.go(20000); return [first, p.said().join(), v.odd(p, D), soon, q.said().join()]; };
    const bk = await back(REAL), bkRed = await back(red('whoever is not here has ended', "(way ? { wait: true, why: way } : { none: 'gone' })", "{ none: 'gone' }"));
    ok(J(bk) === '["changing: starting","live",null,"changing: starting","none: gone"]', 'a terminal that is still on its way back is waited for and then has its cards; one of which nothing says that it comes, for a minute', bk); ok(bkRed[0] === 'none: gone', 'RED (asked of the hub\'s list alone): a terminal that runs is said to have ended', bkRed);
    // …and one whose record this start could not read, or that nothing of this start brings back (row B-6cfa): listed under its socket's name
    const listed = async (T, u, then) => { const v = world(T), D = conv(), p = page(); begun(v, D); v.live.set('cw-9', { mode: 'terminal', backend: 'claude', _metaUnread: { sock: 'cw-9', socketPath: '/made/up', ...u } }); await v.look(p, 'sess-9'); await v.c.go(600000); const r = [p.said().join()]; then(v, D); v.one.recheck(); await v.c.settle(); await v.c.go(3000); return [...r, p.said().join(), p.cards ? v.odd(p, D) : null]; };
    const reads = (v, D) => { v.live.delete('cw-9'); v.term('sess-9', { conv: D }); }, li = [await listed(REAL, {}, reads), await listed(REAL, {}, (v) => { v.live.delete('cw-9'); }), await listed(REAL, { why: 'files', id: 'sess-9' }, (v) => { v.live.get('cw-9')._metaUnread.stays = true; })], liRed = await listed(red('one on its way like the others', "u && (u.why !== 'files' || u.stays) ? 'unread' : 'starting'", "'starting'"), {}, reads);
    ok(J(li) === '[["changing: unread","live",null],["changing: unread","none: gone",null],["changing: starting","changing: unread",null]]', 'its record could not be read: said once, not «loading» for ever, and its cards come should it be read after all; its Stop ends it; one whose files are being read is on its way, until nothing of this start brings it back', li); ok(liRed[0] === 'changing: starting', 'RED (one on its way like the others): «loading» until the next start', liRed);
  }

  const why = async (over) => { const v = world(), p = page(); v.term('t', over); await v.look(p, 't'); return [p.said().join(), v.opens.length]; }, C = conv();
  const said = { chat: await why({ conv: C, mode: 'chat' }), codex: await why({ conv: C, backend: 'codex' }), copy: await why({ conv: C, isTmuxView: true }), first: await why({}), branch: await why({ conv: C, _forkRequested: true, _forkSourceId: C }), unknown: await why({ _nobody: { was: C, named: null, left: true, why: 'no-answer' } }), ssh: await why({ host: 'h1' }), mac: await why({ host: 'h1', _agentdSession: true, _idThere: 'no-procfs' }), old: await why({ host: 'h1', _agentdSession: true, _idThere: 'agent-older' }), lost: await why({ host: 'h1', _agentdSession: true, _idThere: 'not-held' }), waits: await why({ host: 'h1', _agentdSession: true, _idThere: 'waiting' }) };
  ok(J(said) === J({ chat: ['none: not-here', 0], codex: ['none: not-here', 0], copy: ['none: not-here', 0], first: ['none: not-yet', 0], branch: ['none: not-yet', 0], unknown: ['none: unknown', 0], ssh: ['none: ssh', 0], mac: ['none: no-procfs', 0], old: ['none: agent-older', 0], lost: ['none: not-held', 0], waits: ['none: not-yet', 0] }), 'a chat, another program\'s terminal, one whose conversation has no name yet, or none that anybody can say, and why its machine cannot: said by name, and nothing is read', said);
}

{   // a new terminal: its program names its first conversation
  const first = async (T) => { const v = world(T), D = conv(), s = v.term('t1', {}), p = page(); await v.look(p, 't1'); begun(v, D); s.claudeSessionId = s.backendSessionId = D; v.one.recheck(); await v.c.settle(); return [p.said().join(), v.odd(p, D)]; };
  const fi = await first(REAL), fiRed = await first(red('every one is a change', 'if (moved && !only && ran) tellAll(', 'if (moved && !only) tellAll('));
  ok(J(fi) === '["none: not-yet,live",null]', 'a new terminal names its first conversation: its cards, and no word of a change', fi); ok(fiRed[0] === 'none: not-yet,changing,live', 'RED (any news is a change): «changing» over a terminal that changed nothing', fiRed);
}

console.log('§4 A CONVERSATION NOBODY HAS SPOKEN IN');
{
  const w = world(), C = conv(), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); const first = [a.said(), a.cards.length, w.watched().length];
  await w.c.go(20000); const t = talk(); fs.writeFileSync(w.file(C), lines([t.user('Hello.'), t.say('Hello to you.')])); await w.c.go(15000);
  const come = w.odd(a, C); await w.write(C, [t.user('Go on.')]);
  ok(J(w.looks.slice(0, 5)) === '[true,false,true,false,true]', 'at the opening in every folder of conversations (a linked folder and a worktree have another name), then in turn under its own names alone', w.looks);
  ok(J(first) === '[["live"],0,0]' && come === null && w.odd(a, C) === null && a.given === 1 && w.watched().length === 1, 'an empty list; its file comes later and is looked for until then; from its first row on every card is there', { first, come, given: a.given });
  const under = async (T, there = false) => {
    const v = world(T), D = conv(), p = page(), u = talk(), fp = v.elsewhere(D), put = () => fs.writeFileSync(fp, lines([u.user('In a linked folder.'), u.say('Yes.')])); v.term('t1', { conv: D });
    if (there) put(); await v.look(p, 't1'); const n = p.cards.length; if (!there) put(); await v.c.go(20000); fs.appendFileSync(fp, lines([u.user('Go on.')])); await v.stir(D, 'change', fp); return [n, v.odd(p, D, fp), p.given, v.watched().length];
  };
  const un = [await under(REAL), await under(REAL, true)], unRed = await under(red('its own folder alone', 'const wide = n < 8 ? n % 2 === 1 : n % 4 === 1', 'const wide = false')), opRed = await under(red('its own folder at the opening', 'copy.file : await find(f, { wide: true }).catch(', 'copy.file : await find(f).catch('), true);
  ok(J(un) === '[[0,null,1,1],[2,null,1,1]]', 'its file under another folder\'s name, after the opening and before it: found, read and followed there', un); ok(unRed[1] !== null, 'RED (looked for in its own folder alone): that window stays empty', unRed); ok(opRed[0] === 0, 'RED (…at the opening alone): an empty window for a conversation that has its cards', opRed);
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
  const BY = 'system:transcript-fetch', PAIRED = { host: 'h1', _agentdSession: true };
  const there = (x) => (w, track) => ({ get: () => ({ transport: x.ssh ? 'ssh' : 'dial' }), copySlotOf: (_h, _b, id) => w.copy(id), linkState: () => (x.link || 'online'), saidNothing: () => !!(x.mute || x.away), connectedDevice: () => ({ helloInfo: () => x.hello || null }),
    // (its list: `held`: no look of the hub's own · `once`: a person let the next one go · `waits`: it asks a person first, and one waits for a yes. `ssh`: reached by SSH, where the list is not asked)
    hubActs: { verdict: () => ({ verdict: x.held ? 'deny' : x.waits ? 'ask' : 'allow', join: !!x.waits }), standingList: () => (x.once ? [{ hostId: 'h1', by: BY, state: 'once' }] : []), list: () => (x.waits ? [{ hostId: 'h1', by: BY }] : []) },
    fetchTranscript: (host, backend, id, { by, look, near = false }) => {
      const out = by ? null : x.out, got = (async () => {
        const own = w.there(id), copy = w.copy(id), have = () => (fs.existsSync(copy) ? copy : null);
        look.said = { searched: near && !(fs.existsSync(own) && fs.existsSync(copy)) }; look.unanswered = !!(x.unread || x.later); look.endLater = !!x.later; x.asked.push(by || (near ? 'near' : 'hub')); if (x.during) x.during(); if (by && x.go) x.go(); if (out) await out;
        if (x.held && !by && !x.once && !x.ssh) { look.held = 'not-allowed-now'; if (have()) return copy; throw Object.assign(new Error('held back'), { code: 'hub_act_denied' }); }
        x.once = false; if (x.away) throw Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' });
        if (fs.existsSync(own) && !x.unread && !x.later) fs.copyFileSync(own, copy); return have();
      })(); return out ? got : track(got);
    } });
  const x = { asked: [] }, w = world(REAL, { hosts: there(x) }), C = conv(), t = talk(), far = w.there(C), a = page(), odd = (p, v = w, id = C) => v.odd(p, id, v.copy(id));
  const more = (rows) => fs.appendFileSync(far, lines(rows)); w.term('t1', { conv: C, ...PAIRED });
  more([t.user('Far away.'), t.say('Yes.')]); await w.look(a, 't1'); const first = [odd(a), a.last.kind, a.last.host, a.said()];
  more([t.user('And now?')]); await w.c.go(5000); const five = odd(a); await w.c.go(5000); const n = x.asked.length; await w.c.go(30000); const quiet = x.asked.length - n;
  ok(J(first) === J([null, 'paired', 'h1', ['live']]) && five === null && quiet === 2 && w.watched().length === 0 && !w.stamps.length, 'a paired machine: its copy is drawn, looked at after five seconds and every fifteen while it is quiet; no watch', { first, five, quiet });
  ok(x.asked[0] === 'human:1' && x.asked.slice(1).every((y) => y === 'near'), 'the opening is asked in the person\'s name; every look behind it is the hub\'s own, at the place where the file was found', x.asked);
  a.said(); x.held = true; await w.c.go(15000); const held = a.said(); x.held = false; x.away = true; await w.c.go(15000); const away = a.said(); x.away = false; more([t.say('Here again.')]); await w.c.go(15000);
  ok(J([held, away, a.said()]) === '[["held"],["away"],["live"]]' && odd(a) === null, 'a look that machine\'s list held back, and one it did not answer, are said once each; when it answers the cards go on', { held, away, odd: odd(a) });
  // a machine that is silent while its link counts as up; and the time its cards are from
  const good = w.c.now(); x.mute = true; await w.c.go(16000); const mute = a.said(), b2 = page('b2'); await w.c.go(30000); await w.look(b2, 't1'); const from = b2.last.state; x.mute = false; await w.c.go(16000); a.said(); w.one.gone(b2.ws);
  ok(J(mute) === '["away"]' && from.now === 'away' && from.at <= good && from.at > good - 16000, 'a machine that gives no answer while its link counts as up is away too, and its cards are from the last look it answered, whoever comes', { mute, from, good });
  x.hello = { platform: 'darwin' }; await w.c.go(16000); const blind = [a.said(), (await (async () => { const p = page(); await w.look(p, 't1'); w.one.gone(p.ws); return p.last.state; })()).blind]; x.hello = null; await w.c.go(16000); a.said();
  ok(J(blind) === '[["live"],true]', 'a machine on which nobody can see that a terminal goes on with another conversation: its page is told', blind);
  x.during = () => { x.during = null; w.one.gone(a.ws); }; const n1 = x.asked.length; await w.c.go(16000); await w.c.go(40000); ok(x.asked.length === n1 + 1, 'the last page leaves while that machine is being asked: it is not asked again', x.asked.length - n1); await w.look(a, 't1');
  w.one.gone(a.ws); await w.c.settle(); const m = x.asked.length; await w.c.go(50000); ok(x.asked.length === m, 'nobody looks: that machine is asked nothing', x.asked.length - m);

  {   // held back at the opening
    const z = { asked: [], held: true }, k = world(REAL, { hosts: there(z) }), E = conv(), p = page(), o = talk(); k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('Behind a rule.')]));
    await k.look(p, 't1', {}, null); const first = [p.said(), p.last.historyNotLoaded !== null]; await k.c.go(16000); const quiet = [p.said().length, z.asked.length]; z.held = false; await k.c.go(21000);
    ok(J(first) === '[["held"],true]' && J(quiet) === '[0,0]' && J(p.said()) === '["live"]' && odd(p, k, E) === null, 'that machine\'s list lets no look of the hub go: none is sent, the page is told so at once, and once it may be looked at the cards come by themselves', { first, quiet, odd: odd(p, k, E) });
    const s = { asked: [], held: true, ssh: true }, v = world(REAL, { hosts: there(s) }), F = conv(), q = page(); v.term('t1', { conv: F, ...PAIRED }); fs.appendFileSync(v.there(F), lines([o.user('By SSH.')])); await v.look(q, 't1', {}, null); await v.c.go(60000);
    ok(q.said().join() === 'live' && s.asked.length >= 4 && odd(q, v, F) === null, 'one with an agent that is reached by SSH is read whatever that list says, as it was', s.asked.length);
  }
  const GOES_ON = ['the clock asks no list', "const roadFor = (f) => { const road = roadOf(hosts, f.host); return road === 'ask' && (f.done || asked.has(f.id)) ? null : road; };", "const roadFor = () => 'path';"];   // (as it was before 主开发 r18527)
  {   // held or refused: each ask is a line there, and counts on a notice in For you
    const again = async (T) => {
      const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(); k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('Before the rule.')])); await k.look(p, 't1'); p.said();
      const n = z.asked.length, at = p.now.at; z.held = true; await k.c.go(5000); fs.appendFileSync(k.there(E), lines([o.say('Behind it.')])); await k.c.go(600000); const more = z.asked.length - n, old = p.now.at === at; z.once = true; await k.c.go(16000); await k.c.go(600000); return [p.said().join(), more, z.asked.length - n - more, odd(p, k, E), old && p.now.at > at];
    };
    const ag = await again(REAL), agRed = await again(red(...GOES_ON));
    ok(J(ag) === '["held,held",0,1,null,true]', 'its list says no from now on: for ten minutes nothing is sent there; a person lets the next one go, and that one alone brings what was said, with its time', ag); ok(agRed[1] >= 39, 'RED (the clock asks no list): forty looks at a machine that says no', agRed);
  }
  {   // that machine's list asks a person first
    const yes = async (T) => {
      const z = { asked: [], waits: true }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), q = page('q'), o = talk(); z.out = new Promise((r) => { z.go = r; }); k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('Asked first.')]));
      const l = [k.one.look(p.ws, { terminal: 't1', on: true, askId: 1 }, { by: null })]; await k.c.go(900); const soon = p.said().join(); await k.c.go(8000); const then = p.said().join();
      const s = page('s'); l.push(k.one.look(s.ws, { terminal: 't1', on: true, askId: 1 }, { by: null })); await k.c.settle(); const joined = s.said().join();
      l.push(k.one.look(q.ws, { terminal: 't1', on: true, askId: 1 }, { by: 'human:1' })); await k.c.settle(); const r = [soon, then, z.asked.join(), p.said().join(), odd(q, k, E), joined]; z.go(); await Promise.all(l); return r;
    };
    const ye = await yes(REAL), yeRed = await yes(red('nobody says it', "if (waitsForYes(hosts, f.host)) settled(f, { now: 'awaiting' }); else asks();", 'asks();')), naRed = await yes(red('no name is lent', 'else if (by && f.host && !f.by) { f.by = by; bringUp(f, by); }', ''));
    ok(J(ye) === '["","awaiting","hub,human:1","held",null,"awaiting"]', 'the hub\'s own look waits for a yes in For you: after a second the page says so, once, and one that comes by itself hears it too; a person who opens the window meanwhile lends it their name, and it waits no more', ye);
    ok(yeRed[1] === '', 'RED (nobody says it): a minute of an empty window', yeRed); ok(naRed[2] === 'hub' && naRed[3] === '', 'RED (no name is lent): the person waits for a yes of their own', naRed);
  }
  {   // no file there: nobody has spoken in it yet, or it is there no more
    const none = async (T, had, beside = false) => {
      const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = () => fs.writeFileSync(k.there(E), lines([o.user('The first word.')])); k.term('t1', { conv: E, ...PAIRED }); if (had) put(); await k.look(p, 't1');
      if (had) fs.unlinkSync(k.there(E)); const n = z.asked.length; await k.c.go(1800000); const half = z.asked.length - n; if (!had) put(); if (beside) await k.look(page('q'), 't1'); else { await k.look(p, 't1', { on: false }); await k.look(p, 't1'); } await k.c.go(5000); return [half, k.odd(p, E, had ? k.copy(E) : k.there(E))];
    };
    const no = [await none(REAL, false), await none(REAL, true), await none(REAL, false, true)], paceRed = await none(red('the pace stays', 'f.clients.size === 1 || f.far || asks', 'f.clients.size === 1 || asks'), false, true), SLOWER = ['searched as often as looked at', 'f.far = f.file && !copy.searched ? 0 : Math.min(', 'f.far = true ? 0 : Math.min('], noRed = [await none(red(...SLOWER), false), await none(red(...SLOWER), true)];
    ok(no.every(([n, o]) => n >= 8 && n <= 14 && o === null), 'half an hour without a file there: it is searched for a dozen times, ever more seldom; a page that comes back looks at once, and so does a second one beside it', no); ok(paceRed[1] !== null, 'RED (the pace stays while another page looks): what was written on the other device comes minutes later', paceRed); ok(noRed.every(([n]) => n >= 119), 'RED (at the pace of a file that is there): a hundred and twenty lines in that machine\'s record', noRed);
  }

  {   // a person turns to the cards of a machine that was not looked at, or whose yes is waited for
    const comesTo = async (T, waits) => {
      const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (text) => fs.appendFileSync(k.there(E), lines([o.user(text)])); k.term('t1', { conv: E, ...PAIRED }); put('One.'); await k.look(p, 't1');
      if (waits) { z.waits = true; z.out = new Promise((r) => { z.go = r; }); } else z.held = true; await k.c.go(7000); const word = p.now.now, at = p.now.at; put('Two.'); await k.look(p, 't1', { on: false }); await k.look(p, 't1'); await k.c.go(100); return [word, z.asked.at(-1), k.odd(p, E, k.there(E)), p.now.now, p.now.at > at];
    };
    const TO = ['the list alone', "asks = !!only && !!only.by && f.kind === 'paired' &&", 'asks = false &&'], to = [await comesTo(REAL, false), await comesTo(REAL, true)], toRed = [await comesTo(red(...TO), false), await comesTo(red(...TO), true)];
    ok(J(to) === '[["held","human:1",null,"held",true],["awaiting","human:1",null,"held",true]]', 'a person turns to the cards of a machine that was not looked at, or whose yes is waited for: the list that stands at once, that machine is looked at in their name, and the page hears the new time', to); ok(toRed.every((r) => r[2] !== null), 'RED (the list alone): it says that nobody looks there, to a person who looks', toRed);
  }
  {   // a list that asks first: the clock asks once, and an end asks nobody
    const asksFirst = async (T, ends) => {
      const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), out = () => { z.out = new Promise((r) => { z.go = r; }); }; k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('One.')])); await k.look(p, 't1'); p.said(); z.waits = true; out(); const n = z.asked.length;
      if (ends === 'before') { k.live.delete('t1'); k.one.recheck(); await k.c.go(5000); return [p.said().join(), z.asked.length - n]; }
      await k.c.go(5500); if (ends) { k.live.delete('t1'); k.one.recheck(); await k.c.settle(); await k.c.go(900); return p.said().join(); }
      await k.c.go(1000); z.go(); await k.c.settle(); out(); await k.c.go(600000); await k.look(p, 't1', { on: false }); await k.c.go(61000); const l = k.one.look(p.ws, { terminal: 't1', on: true, askId: 1 }, { by: null }); await k.c.settle(); await k.c.go(60000); const r = [p.said().join(), z.asked.slice(n).join()]; z.go(); await l; return r;
    };
    const af = [await asksFirst(REAL), await asksFirst(REAL, 'after'), await asksFirst(REAL, 'before')], afRed = [await asksFirst(red('asked each time', "road === 'ask' && (f.done || asked.has(f.id)) ? null : road", "road === 'ask' && f.done ? null : road")), await asksFirst(red('said of an end too', "timer(f, 'yes', () => { if (f.done) return; ", "timer(f, 'yes', () => { "), 'after'), await asksFirst(red('an end asks too', "road === 'ask' && (f.done || asked.has(f.id))", "road === 'ask' && asked.has(f.id)"), 'before')];
    ok(J(af[0]) === '["awaiting,held,held","hub"]', 'that machine asks a person first: the clock\'s first look asks, once; a yes brings that look, and in ten minutes, and after the list was let go, nobody is asked again', af[0]); ok(afRed[0][1].split(',').length > 1, 'RED (asked each time)', afRed[0]);
    ok(af[1] === 'none: gone' && J(af[2]) === '["none: gone",0]', 'a terminal that ended has ended, whatever its last look waits for, and its end asks nobody', af); ok(afRed[1] === 'none: gone,awaiting' && afRed[2][1] === 1, 'RED (said of an end too · an end asks too)', afRed.slice(1));
    const unheard = async (T) => {
      const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(); k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('One.')])); await k.look(p, 't1'); z.waits = true; z.during = () => { z.during = null; k.one.unlook(p.ws, 't1'); z.held = true; };
      await k.c.go(5000); const n = z.asked.length; await k.look(p, 't1', {}, null); const word = p.now.now; await k.c.go(60000); return [word, z.asked.length - n];
    };
    const uh = await unheard(REAL), uhRed = await unheard(red('a refusal nobody heard', 'settled(f, stateOf(f, copy)); if (!looked(f)) return;', 'if (!looked(f)) return; settled(f, stateOf(f, copy));'));
    ok(J(uh) === '["held",0]', 'the last page leaves while a look is out, and it is refused: the next page hears so, and that list is not asked again', uh); ok(uhRed[0] === 'live', 'RED (a refusal nobody heard): that the cards go on', uhRed);
    const kept = async (T) => { const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (text) => fs.appendFileSync(k.there(E), lines([o.user(text)])); k.term('t1', { conv: E, ...PAIRED }); put('One.'); await k.look(p, 't1'); p.said(); z.unread = true; put('Two.'); await k.c.go(16000); const word = p.said().join(); z.unread = false; await k.c.go(16000); return [word, p.said().join(), k.odd(p, E, k.there(E))]; };
    const ke = await kept(REAL), keRed = await kept(red('a copy is a copy', '!copy.held && !copy.failed && !copy.unread && !silent(f)', '!copy.held && !copy.failed && !silent(f)')), awRed = await kept(red('whatever it is, it does not answer', "{ now: silent(f) ? 'away' : 'fault' }", "{ now: 'away' }"));
    ok(J(ke) === '["fault","live",null]', 'that machine answers, and its file cannot be read: the page says that, not that the machine is silent, until it is read again', ke); ok(keRed[0] === '', 'RED (the kept copy as if it were read): old cards, called live', keRed); ok(awRed[0] === 'away', 'RED (whatever it is): «does not answer», of a machine in whose terminal the person types', awRed);
    const ends = async (T) => { const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (text) => fs.appendFileSync(k.there(E), lines([o.user(text)])); k.term('t1', { conv: E, ...PAIRED }); put('One.'); await k.look(p, 't1'); p.said(); const at = p.now.at; z.later = true; put('Two.'); await k.c.go(60000); const word = p.said().join(), old = p.now.at - at; z.later = false; await k.c.go(16000); return [word, old <= 5000, p.said().join(), k.odd(p, E, k.there(E))]; };
    const en = await ends(REAL), enRed = await ends(red('not read is not read', "if (copy && copy.later) return { now: 'later' };", ''));
    ok(J(en) === '["later",true,"live",null]', 'the end of its long file is fetched some minutes later: said by a word of its own, once, with the time the cards are from, and they go on by themselves', en); ok(enRed[0] === 'fault', 'RED (not read is not read): «cannot read this conversation any more», of one that is read in a few minutes', enRed);
    // …and its terminal ends meanwhile: nothing goes on there any more, so nobody else would ask for that end
    const endsLater = async (T) => { const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (text) => fs.appendFileSync(k.there(E), lines([o.user(text)])); k.term('t1', { conv: E, ...PAIRED }); put('One.'); await k.look(p, 't1'); z.later = true; put('Two.'); await k.c.go(16000); p.said(); const n = z.asked.length; k.live.delete('t1'); k.one.recheck(); await k.c.go(120000); const r = [p.said().join(), p.now.unread === true, p.now.look === true, z.asked.length - n <= 9]; z.later = false; await k.c.go(16000); r.push(p.now.unread || p.now.look || null, k.odd(p, E, k.there(E))); const m = z.asked.length; await k.c.go(120000); return [...r, z.asked.length - m]; };
    const el = await endsLater(REAL), elRed = await endsLater(red('its last look is one look', "if (owed && looked(f) && f.tail && !f.timers.has('read')) timer(f, 'read', () => lastRead(f), FAR_QUIET_MS);", ''));
    ok(J(el) === '["none: gone",true,true,true,null,null,0]', 'its terminal ends while that end waits: the cards are said to be from their time, that end is asked for until it is here, seldom, and then no more', el); ok(elRed[5] !== null, 'RED (its last look is one look): the last words come only by a press, and nothing says when', elRed);
  }
  {   // while that machine's file is being brought here: the terminal goes on with another conversation, or its page leaves and another one comes · a person joins a look that was refused · the same conversation again
    const begins = (T, z) => { const k = world(T, { hosts: there(z) }), E = conv(), o = talk(), s = k.term('t1', { conv: E, ...PAIRED }), put = (text, id = E) => fs.appendFileSync(k.there(id), lines([o.user(text)])); put('One.'); return { k, E, s, put, asks: (p, by) => k.one.look(p.ws, { terminal: 't1', on: true, askId: 1 }, { by }) }; };
    const left = async (T, clear) => {
      const z = { asked: [] }, { k, E, s, put, asks } = begins(T, z), D = conv(), p = page(), q = page('q'); z.out = new Promise((r) => { z.go = r; }); const l = [asks(p, null)], go = z.go; await k.c.settle();
      if (clear) { put('Another one.', D); z.out = null; s.claudeSessionId = s.backendSessionId = D; k.one.recheck(); await k.c.settle(); go(); await Promise.all(l); await k.c.settle(); const r = [p.conv === D, p.said().join()]; await k.c.go(REAL.SLOW_MS + 1000); return [...r, p.said().join()]; }
      k.one.unlook(p.ws, 't1'); go(); await Promise.all(l); await k.c.settle(); fs.rmSync(k.copy(E), { force: true }); z.waits = true; z.out = new Promise((r) => { z.go = r; }); l.push(asks(p, null)); await k.c.go(2000); l.push(asks(q, null)); await k.c.go(REAL.SLOW_MS + 1000); const r = q.said().join(); z.go(); await Promise.all(l); return r;
    };
    const DONE = ['its end is not noted', "if (!wanted()) { f.reading = false; noTimer(f, 'long'); return false; }", 'if (!wanted()) return false;'], lf = [await left(REAL, true), await left(REAL, false)], lfRed = [await left(red(...DONE), true), await left(red(...DONE), false)];
    ok(J(lf) === '[[true,"changing,live",""],"awaiting"]', 'a /clear while the first conversation is being brought here: the new cards, and no word of the old one; and a page that comes after another one left hears of a wait, not of a fault', lf);
    ok(lfRed[0][2] === 'fault' && lfRed[1] === 'awaiting,fault', 'RED (its end is not noted): «cannot read this conversation» over the live cards of the new one, for good', lfRed);
    const joins = async (T) => {
      const z = { asked: [], held: true }, { k, E, put, asks } = begins(T, z), p = page(), q = page('q'); let free = null; fs.copyFileSync(k.there(E), k.copy(E)); put('Two.'); k.shut = new Promise((r) => { free = r; });
      const l = [asks(p, null)]; await k.c.settle(); l.push(asks(q, 'human:1')); await k.c.settle(); k.shut = null; const t = k.c.now(); free(); await Promise.all(l); await k.c.go(100); return [z.asked[0], q.now.now, q.now.at === t, k.odd(q, E, k.there(E)), k.odd(p, E, k.there(E))];
    };
    const jo = await joins(REAL), joRed = await joins(red('it has that drawing', 'if (!only || (has && !asks)) return;', 'if (!only || has) return;'));
    ok(J(jo) === '["human:1","held",true,null,null]', 'the hub does not look there by itself, and the kept copy is being read as a person comes: that machine is looked at in their name, and the cards are of now', jo); ok(joRed[2] === false, 'RED (it has that drawing): to a person who looks, the time of the kept copy', joRed);
    const same = async (T) => {
      const z = { asked: [], waits: true }, { k, E, s, asks } = begins(T, z), p = page(); z.out = new Promise((r) => { z.go = r; }); const l = asks(p, null); await k.c.go(2000);
      s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: E, named: null, left: false, why: null }; k.one.recheck(); await k.c.settle(); s._nobody = null; s.claudeSessionId = s.backendSessionId = E; k.one.recheck(); await k.c.settle(); const word = p.said().join(); z.go(); await l; await k.c.settle(); return [word, p.now.now, k.odd(p, E, k.there(E))];
    };
    const sa = await same(REAL), saRed = await same(red('who asks hears it', 'meets(f, woke ? t.lookers.values() : only ? [only] : [])', 'meets(f, only ? [only] : [])'));
    ok(J(sa) === '["awaiting,changing,awaiting","held",null]', 'a yes is waited for, the terminal is asked which conversation it runs, and it is the same one: its page hears again that a yes is waited for', sa); ok(saRed[0] === 'awaiting,changing', 'RED (only who asks hears it): «changing» for the rest of the wait', saRed);
  }

  {   // …and nobody can say meanwhile which conversation the terminal runs: the same one again is looked at again
    const holds = async (T) => { const z = { asked: [], held: true }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), s = k.term('t1', { conv: E, ...PAIRED }); fs.appendFileSync(k.there(E), lines([o.user('Behind a rule.')])); await k.look(p, 't1', {}, null);
      s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: E, named: null, left: true, why: 'no-answer' }; k.one.recheck(); await k.c.settle(); s._nobody = null; s.claudeSessionId = s.backendSessionId = E; k.one.recheck(); await k.c.settle(); z.held = false; await k.c.go(30000); return [p.said().join(), odd(p, k, E), p.cards.length]; };
    const ho = await holds(REAL), hoRed = await holds(red('one that stands still', 'if (!f.state || unread(f)) {', 'if (!f.state) {'));
    ok(J(ho) === '["held,none: unknown,held,live",null,1]', 'a list held back, a time in which nobody knows what the terminal runs, and the same one again: it is asked again, and its cards come once they may', ho); ok(hoRed[2] === 0, 'RED (given as it stood): that machine is never asked again', hoRed);
  }
  // a terminal of another machine ends
  const ends = async (T, over, say = () => { }) => {
    const z = { asked: [] }, k = world(T, { hosts: there(z) }), E = conv(), p = page(), o = talk(), put = (rows) => fs.appendFileSync(k.there(E), lines(rows)); k.term('t1', { conv: E, host: 'h1', ...over }); put([o.user('Read.')]); await k.look(p, 't1'); const at = p.now.at;
    put([o.say('Half an hour of work.')]); say(z); k.live.delete('t1'); k.one.recheck(); await k.c.settle(); const once = [p.now.why, p.now.unread || null, p.now.look || null, p.now.at === at]; await k.c.go(5000); const then = [p.cards.length, p.now.unread || null, p.now.look || null], n = z.asked.length;
    z.away = z.held = false; await k.look(p, 't1', { again: true }); return { once, then, n, press: [odd(p, k, E), p.now.why, p.now.unread || null] };
  };
  const P = { _agentdSession: true }, eS = await ends(REAL, {}), eP = await ends(REAL, P), eA = await ends(REAL, P, (z) => { z.away = true; }), eH = await ends(REAL, P, (z) => { z.held = true; }), OLD = '["gone",true,true,true]', PRESS = '[null,"gone",null]';
  ok(J(eS.once) === OLD && J(eS.then) === '[1,true,true]' && eS.n === 1 && J(eS.press) === PRESS, 'a terminal reached by SSH alone ends: its cards are from when they were read, that machine is not asked by itself, and a press reads them to the end', eS);
  ok(J(eP.once) === OLD && J(eP.then) === '[2,null,null]' && J(eP.press) === PRESS, 'one of a paired machine: the last look brings the rest, and then they go to its end', eP);
  ok([eA, eH].every((e) => J(e.once) === OLD && J(e.then) === '[1,true,true]' && J(e.press) === PRESS), 'that machine does not answer, or is not to be looked at: the cards are from when they were read, until a press brings the rest', { eA, eH });
  const END = ['every end is the end', "const overOf = (f, known) => (known && f.sure ? GONE : { ...GONE, unread: true, ...(known ? {} : { look: true }) });", 'const overOf = () => GONE;'], eRed = [await ends(red(...END), {}), await ends(red(...END), P, (z) => { z.away = true; })];
  ok(eRed.every((e) => J(e.then) === '[1,null,null]'), 'RED (ended is ended): half an hour is missing, and the page says that the cards go to the end', eRed);

  const y = { asked: [] }, v = world(REAL, { hosts: there(y) }), D = conv(), u = talk(), b = page(), put = (rows) => fs.appendFileSync(v.there(D), lines(rows)); v.term('t1', { conv: D, host: 'h2' });
  put([u.user('By SSH.')]); await v.look(b, 't1'); const open = [odd(b, v, D), b.last.kind, b.said()]; put([u.say('Later.')]); await v.c.go(120000); const still = [y.asked.length, b.cards.length]; await v.look(b, 't1', { again: true });
  ok(J(open) === J([null, 'ssh', ['read']]) && J(still) === '[1,1]' && odd(b, v, D) === null && y.asked.length === 2, 'a machine reached by SSH alone: read at the opening and at a press, and never between', { open, still, asked: y.asked.length, odd: odd(b, v, D) });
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
