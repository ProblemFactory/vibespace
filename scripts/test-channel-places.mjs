#!/usr/bin/env node
// WHERE A CONVERSATION's MESSAGES STAND, READ AND MADE OFF THE LOOP: the line, the bounds, what lands meanwhile (fast; B-54e3, 主开发 r16155 /
// r16185 / r16209). The module alone (src/server/channel-places.js) over a made-up store whose reads can be held, failed and counted; one item a
// slice, so a write can land at every one of them. What a page says of each message is written out in test-channel-thread-index.
//   ① FORTY CONVERSATIONS AT ONCE: two reads at a time, one build in its slices, a person's ask before a background one
//   ② READS THAT DO NOT COME BACK: two stand and a third conversation is answered; who asks for a standing one is answered at once and no
//      second read is begun, though its log was rewritten meanwhile; so many beside the line and no more; told when it comes back
//   ③ WHAT LANDS MEANWHILE, at every slice of the build: a message, a widened place, an older page — the index is the one the log then gives
//   ④ WHAT MAKES A BUILD WORTHLESS: a trim, a clear, a word nobody knows, a name given, the account linked again or gone — nothing of the
//      old one is told; dropped twice is said to have moved
//   ⑤ A READ THAT FAILS: one failure for all who joined, nothing kept, the next ask reads anew
//   ⑥ WRITES THAT DO NOT END: who asks is answered after two makings at most, with the message it asked about
//   ⑦ WHAT STANDS IS BOUNDED, never at the cost of one who waits; a stop answers everyone; what was owed is told once, or given up once
// Each with its red: the line of the module it rests on, out of a copy. No clock is judged: a bound is let run out, never measured.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const REL = 'src/server/channel-places.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const REAL = require(path.join(REPO, REL)), Thr = require(path.join(REPO, 'src/channel-thread.js')), LC = require(path.join(REPO, 'src/server/loop-counts.js'));
const M = mutantCopies('channel-places', REPO);
setInterval(() => {}, 1000);   // the module's own timers keep no process alive, and a scene may wait on nothing else; report() ends it
const { ok, report } = checker();
/** a copy of the module with some of its lines out (or written otherwise) */
const without = (tag, ...cuts) => M.load(REL, cuts.reduce((s, [from, to, why]) => anchored(s, from, to, why || tag), SRC), tag);

const A = 'acct', T0 = Date.UTC(2026, 11, 1, 9);
const turn = () => new Promise((r) => setImmediate(r));
const turns = async (n) => { for (let i = 0; i < n; i++) await turn(); };
const rec = (conv, id, s, more = {}) => ({ convId: conv, vendorId: `${conv}-${id}`, at: T0 + s * 1000, author: { id: 'u-ada', name: 'Ada' }, text: `words of ${id}`, ...more });
/** a topic of two replies, a quote, a plain message, a quote of a message that is not there */
const talk = (c) => [
  rec(c, 'r', 10, { threadKey: `${c}-top` }), rec(c, 'a', 11, { threadKey: `${c}-top`, root: `${c}-r`, replyTo: `${c}-r` }), rec(c, 'b', 12, { threadKey: `${c}-top`, root: `${c}-r`, replyTo: `${c}-a` }),
  rec(c, 'p', 13), rec(c, 'q', 14, { replyTo: `${c}-p`, root: `${c}-p` }), rec(c, 'm', 15, { replyTo: `${c}-old`, root: `${c}-old` }),
];
const held = () => { let go; const p = new Promise((r) => { go = r; }); return { p, go }; };

/** one places module over a made-up store. A read takes the log as it stands when it begins; `hold` keeps it out, `fail` ends it. */
function world(Mod, convs, { limits = {}, onSlice = null } = {}) {
  const w = { logs: new Map(convs.map((c) => [c, talk(c)])), hold: new Map(), fail: new Map(), reads: [], out: 0, most: 0, gone: new Set(), linkedAt: 1, name: 'Ada', viewed: [], told: [], said: 0, slices: 0 };
  const rows = new Map(convs.map((c) => [c, { id: c }]));
  const store = { readTailSettled: async (a, c, o) => {
    const records = w.logs.get(c).slice(-o.limit);
    w.reads.push(c); w.out++; w.most = Math.max(w.most, w.out);
    try { await turn(); if (w.hold.has(c)) await w.hold.get(c).p; if (w.fail.has(c)) throw Object.assign(new Error('made up'), { code: w.fail.get(c) }); return { records, whole: true, bytes: records.length * 100 }; } finally { w.out--; }
  } };
  w.places = Mod.createChannelPlaces({
    store, sliceMs: 0, limits: { small: 0, ...limits }, log: { warn: () => { w.said++; } },
    onSlice: async (i, what) => { w.slices++; if (onSlice) await onSlice(w, what); },
    standing: (a, c) => (w.gone.has(c) ? null : { row: rows.get(c), linkedAt: w.linkedAt }),
    viewer: () => { const name = w.name; return { view: (r) => { w.viewed.push(r.convId); return { ...r, author: { ...r.author, name } }; }, mark: name, holds: (was) => was === w.name }; },
    landed: (a, c, x) => { w.told.push({ c, page: x.page, keys: x.keys, ix: x.ix }); },
  });
  w.write = (c, kind, x) => {
    const log = w.logs.get(c);
    if (kind === 'append') w.logs.set(c, [...log, ...x]);
    else if (kind === 'prepend') w.logs.set(c, [...x, ...log]);
    else if (kind === 'place') w.logs.set(c, log.map((r) => { const p = x.find((y) => y.vendorId === r.vendorId); return p ? Thr.applyPlace(r, p) : r; }));
    else if (x) w.logs.set(c, x);
    w.places.hear(A, c, kind === 'place' ? { kind, patched: x } : { kind, fresh: kind === 'append' || kind === 'prepend' ? x : [] });
  };
  w.ask = (c, more = {}) => w.places.placesFor(A, c, { by: 'other', ...more });
  /** what an index says of the log as it stands, against the one made whole from it */
  w.right = (c, got) => { const recs = w.logs.get(c).map((r) => ({ ...r, author: { ...r.author, name: w.name } })), say = (ix) => JSON.stringify([recs.map((r) => [r.vendorId, Thr.placeOf(r, ix)]), [...ix.threads.values()].map((t) => [t.key, t.root, t.all]).sort()]); return !!(got && got.ix) && say(got.ix) === say(Thr.threadIndex(recs, { convId: c })); };
  return w;
}
const word = (r) => (r && r.ix ? 'known' : (r && r.unknown) || 'nothing');
/** a promise that may never end, looked at after some turns of the loop */
const soon = async (p, n = 40) => { let v = null; p.then((x) => { v = { x }; }); for (let i = 0; i < n && !v; i++) await turn(); return v ? v.x : null; };

console.log('① forty conversations asked in one turn');
{
  const names = Array.from({ length: 40 }, (_, i) => `c${i}`);
  const run = async (Mod) => {
    const w = world(Mod, names);
    const got = await Promise.all(names.map((c, i) => w.ask(c, { person: i === 39 })));
    const blocks = w.viewed.filter((c, i) => c !== w.viewed[i - 1]).length;
    w.places.stop();
    return { known: got.filter((r) => r.ix).length, most: w.most, third: w.reads[2], blocks };
  };
  const g = await run(REAL), many = await run(without('no-line-of-reads', ['reads = lineOf(L.reads)', 'reads = lineOf(1e9)'])), mixed = await run(without('no-line-of-slices', ['slices = lineOf(1)', 'slices = lineOf(1e9)']));
  const late = await run(without('no-person-first', ['const i = q.findIndex((x) => x.who.person);', 'const i = -1;']));
  ok(g.known === 40 && g.most === 2 && many.most === 40, `all forty are answered, ${g.most} logs read at once (RED without the line: ${many.most})`, { g, many });
  ok(g.blocks === 40 && mixed.blocks > 40, `one build in its slices at a time: the records of one conversation are viewed together (${g.blocks} runs of the forty; RED: ${mixed.blocks})`, { g, mixed });
  ok(g.third === 'c39' && late.third === 'c2', `the person's ask, the last to come, is read first after the two that had begun (${g.third}; RED: ${late.third})`, { g, late });
}

console.log('② reads that do not come back');
{
  const run = async (Mod) => {
    const w = world(Mod, ['one', 'two', 'well'], { limits: { waitMs: 60 } });
    for (const c of ['one', 'two']) w.hold.set(c, held());
    const first = await Promise.all([w.ask('one'), w.ask('two')]);
    const well = await w.ask('well', { waitMs: 2000 });
    let turned = false; setImmediate(() => { turned = true; });
    const again = await w.ask('one'), atOnce = !turned;
    w.write('one', 'rewrite', [rec('one', 'new', 30)]);
    const after = await w.ask('one');
    const reads = w.reads.filter((c) => c === 'one').length;
    w.places.owe(A, 'one', { page: true });
    for (const h of w.hold.values()) h.go(); w.hold.clear();
    await turns(60);
    const back = await w.ask('one');
    const o = { first: first.map(word), well: word(well), again: word(again), atOnce, after: word(after), reads, told: w.told.map((t) => `${t.c} ${t.page} ${!!t.ix}`), back: w.right('one', back) };
    w.places.stop(); return o;
  };
  const g = await run(REAL);
  const kept = await run(without('a-seat-kept', ['{ out.add(b); leave(); }', '{ out.add(b); }'])), waits = await run(without('waits-again', ["if (isOut(k)) { LC.inc('threadLate'); return { unknown: 'late' }; }", '{ }']));
  ok(g.first.join() === 'late,late' && g.well === 'known' && kept.well === 'late', `two logs that do not answer: both askers are told at the bound, and a third conversation is answered after it (RED a seat held as long as its read: ${kept.well})`, { g, kept });
  ok(g.again === 'late' && g.atOnce && g.after === 'late' && g.reads === 1 && !waits.atOnce && waits.reads === 2, `who asks for a standing one is answered at once, and no second read is begun though its log was rewritten meanwhile (${g.reads} read; RED: ${waits.reads}, and the asker waits again)`, { g, waits });
  ok(g.told.join() === 'one true true' && g.back, 'the read came back: the dropped build is made anew, the conversation is told once, and its index is the new log\'s', g);
  const many = async (Mod) => { const names = ['a', 'b', 'c', 'd', 'e', 'f'], w = world(Mod, names, { limits: { waitMs: 40, out: 2 } }); for (const c of names) w.hold.set(c, held()); for (let k = 0; k < 4; k++) await Promise.all(names.map((c) => w.ask(c))); const most = w.most; w.places.stop(); for (const h of w.hold.values()) h.go(); return most; };
  const m = await many(REAL), mr = await many(without('no-bound-beside', ['if (out.size < L.out) {', 'if (true) {']));
  ok(m === 4 && mr === 6, `six that stand, asked again and again: ${m} reads are out at once, two in the line and two beside it (RED: ${mr})`, { m, mr });
}

console.log('③ what lands meanwhile, at every slice of the build');
{
  const more = { append: (c) => [rec(c, 'z', 20, { threadKey: `${c}-top`, root: `${c}-r`, replyTo: `${c}-b` })], place: (c) => [{ vendorId: `${c}-p`, threadKey: `${c}-new` }], prepend: (c) => [rec(c, 'old', 1)] };
  const run = async (Mod, kind) => {
    const all = world(Mod, ['c']); await all.ask('c'); const slices = all.slices; all.places.stop();
    let wrong = 0, runs = 0;
    for (let k = -1; k <= slices; k++) {
      let done = false;
      const land = (w) => { done = true; w.write('c', kind, more[kind]('c')); };
      const w = world(Mod, ['c'], { onSlice: (x) => { if (!done && x.slices === k) land(x); } });
      if (k < 0) w.hold.set('c', held());
      const p = w.ask('c');
      if (k < 0) { await turns(3); land(w); w.hold.get('c').go(); }
      await p; if (!done) land(w);
      runs++; if (!w.right('c', await w.ask('c'))) wrong++;
      w.places.stop();
    }
    return { wrong, runs };
  };
  const deaf = without('deaf', ['if (b && b.began) b.heard.push(w);', '{ }'], ['if (e) { fold(e, w, viewer(adapterId).view); fit(e); }', '{ }']);
  for (const kind of ['append', 'place', 'prepend']) {
    const g = await run(REAL, kind), r = await run(deaf, kind);
    ok(g.runs > 8 && g.wrong === 0 && r.wrong === r.runs, `${{ append: 'a message', place: 'a widened place', prepend: 'an older page' }[kind]} landing in the read, at each slice and after it: ${g.runs} builds, ${g.wrong} differ from the index the log gives (RED what was heard left out: ${r.wrong})`, { g, r });
  }
}

console.log('④ what makes a build worthless');
{
  const acts = {
    'a trim': (w) => w.write('c', 'trim', w.logs.get('c').slice(3)), 'a clear': (w) => w.write('c', 'rewrite', [rec('c', 'n', 40)]), 'a word nobody knows': (w) => w.write('c', 'turned', w.logs.get('c').slice(4)),
    'a name given': (w) => { w.name = 'Brook'; }, 'the account linked again': (w) => { w.linkedAt = 2; w.logs.set('c', talk('c').slice(2)); },
  };
  const STANDS = ["if (!sameStand(b.at, standing(adapterId, convId))) return { dropped: 'account-changed' };", '{ }'], STOOD = ["if (!sameStand(e.at, at)) { drop(k, 'account-changed'); return null; }", '{ }'];
  const NAMED = ["if (!v2.holds(v.mark)) return { dropped: 'name-given' };", '{ }'], NAMES = ["if (!viewer(e.adapterId).holds(e.mark)) { drop(k, 'name-given'); return null; }", '{ }'];
  const deafDrop = without('drops-nothing', ["{ drop(k, kind === 'trim' ? 'trim' : kind === 'rewrite' ? 'cleared' : 'other'); return; }", '{ return; }']);
  const reds = { 'a trim': deafDrop, 'a clear': deafDrop, 'a word nobody knows': deafDrop, 'a name given': without('names-stand', NAMED, NAMES), 'the account linked again': without('links-stand', STANDS, STOOD) };
  // …the log is written while its read is out; a name is given while its records are being viewed (the view is taken when the read is back)
  const run = async (Mod, act) => { const inSlice = act === acts['a name given']; let done = false; const w = world(Mod, ['c'], { onSlice: (x, what) => { if (inSlice && !done && what === 'thread-entry') { done = true; act(x); } } }); w.hold.set('c', held()); const p = w.ask('c'); await turns(3); if (!inSlice) act(w); w.hold.get('c').go(); w.hold.clear(); const r = await p, right = w.right('c', r); w.places.stop(); return { right, reads: w.reads.length }; };
  for (const [what, act] of Object.entries(acts)) { const g = await run(REAL, act), r = await run(reds[what], act); ok(g.right && g.reads === 2 && !r.right, `${what} during the build: it is made anew, and who waited is told what stands now (RED its line out: what the old one gave)`, { g, r }); }
  const gone = world(REAL, ['c']); gone.hold.set('c', held());
  const p = gone.ask('c', { own: [rec('c', 'a', 11, { replyTo: 'c-r', root: 'c-r' })] }); await turns(3); gone.gone.add('c'); gone.hold.get('c').go();
  const r = await p; ok(!!r.ix && r.ix.byId.size === 1 && gone.places.standing().entries === 0, 'the account is gone during the build: the asker\'s own records alone are indexed, nothing of the log is told or kept', { word: word(r), n: r.ix && r.ix.byId.size });
  const twice = world(REAL, ['c']); let n = 0; const stop = () => { n++; twice.write('c', 'rewrite', talk('c')); };
  twice.hold.set('c', held()); const q = twice.ask('c'); await turns(3); stop(); const h1 = twice.hold.get('c'); twice.hold.set('c', held()); h1.go(); await turns(6); stop(); twice.hold.get('c').go();
  ok(word(await q) === 'moved' && twice.reads.length === 2 && n === 2, 'dropped twice under one ask: it is said to have moved, and no third read is begun', { reads: twice.reads.length });
  gone.places.stop(); twice.places.stop();
}

console.log('⑤ a read that fails');
{
  const run = async (Mod) => { const w = world(Mod, ['c']); w.fail.set('c', 'EIO'); const all = await Promise.all([w.ask('c'), w.ask('c'), w.ask('c')]), reads = w.reads.length; w.fail.clear(); const next = await w.ask('c'); w.places.stop(); return { all: all.map((r) => `${word(r)} ${r.code}`), reads, said: w.said, next: w.right('c', next), later: w.reads.length }; };
  const g = await run(REAL), r = await run(without('a-failure-kept', ['if (builds.get(k) === b) builds.delete(k);', '{ }']));
  ok(g.all.join() === 'unread EIO,unread EIO,unread EIO' && g.reads === 1 && g.said === 1, 'three askers join one read: each hears its failure by name, said once in the journal', g);
  ok(g.next && g.later === 2 && !r.next && r.later === 1, 'nothing of it is kept: the next ask reads again and is answered (RED the failed build kept: never read again)', { g, r });
}

console.log('⑥ writes that do not end');
{
  const run = async (Mod) => {
    let n = 0;
    const w = world(Mod, ['c'], { onSlice: (x, what) => { if (what === 'thread-index' && n < 60) { n++; x.write('c', 'append', [rec('c', `w${n}`, 100 + n)]); } } });
    LC.take();
    const one = w.ask('c'); await turns(12);
    w.write('c', 'append', [rec('c', 'mine', 50, { replyTo: 'c-p', root: 'c-p' })]);
    const two = await w.ask('c'); await one;
    const made = Object.values(LC.take().threadIndexes.why).reduce((a, b) => a + b, 0);
    w.places.stop(); return { made, mine: !!(two.ix && two.ix.byId.has('c-mine')) };
  };
  const g = await run(REAL), r = await run(without('starts-over', ['for (const want = e.ver; e.ixVer < want;) {', 'for (; e.ixVer < e.ver;) {']));
  ok(g.mine && g.made === 2 && r.made > 2, `a message at every slice: who asks is answered after ${g.made} makings, its own message in them (RED an index that starts over at every write: ${r.made})`, { g, r });
}

console.log('⑦ what stands, a stop, and what is owed');
{
  const names = ['a', 'b', 'c'], w = world(REAL, names, { limits: { entries: 2 } });
  for (const c of names) await w.ask(c);
  const stood = w.places.standing(); await w.ask('b'); const kept = w.reads.length; await w.ask('a');
  ok(stood.entries === 2 && stood.records === 12 && kept === 3 && w.reads.length === 4, 'two entries stand at most: the least used went, and is read again when asked for', { stood, reads: w.reads });
  w.places.stop();
  const heavy = world(REAL, names, { limits: { bytes: 1300 } }); for (const c of names) await heavy.ask(c);
  ok(heavy.places.standing().entries === 2 && heavy.places.census().bytes === 1200, 'and no more bytes of log than the bound', heavy.places.standing()); heavy.places.stop();
  // B-7169: what a catch-up left out lands between the messages an entry holds: the newest of it, up to what a read of the log would hold
  const amid = async (Mod) => { const x = world(Mod, ['c'], { limits: { records: 6, beside: 3 } }); await x.ask('c'); x.write('c', 'prepend', [1, 2, 3, 4, 5].map((i) => rec('c', `in${i}`, 13 + i / 10))); const { ix } = await x.ask('c'), n = x.places.standing().records; x.places.stop(); return `${n}: ${[...ix.byId.keys()].filter((id) => id.startsWith('c-in')).sort().join()}`; };
  const am = await amid(REAL), amr = await amid(without('no-bound-amid', ['.slice(-most) : [], older', ' : [], older']));
  ok(am === '9: c-in3,c-in4,c-in5' && amr === '11: c-in1,c-in2,c-in3,c-in4,c-in5', `five that land amid six, where nine are the bound: the newest three are taken in (${am}; RED: ${amr})`, { am, amr });
  const pair = async (Mod) => { const x = world(Mod, ['a', 'b'], { limits: { entries: 1 } }); const got = await Promise.all([x.ask('a'), x.ask('b')]); x.places.stop(); return { got: got.map(word), reads: x.reads.length }; };
  const g = await pair(REAL), r = await pair(without('pushes-waited-out', ['if (e === keep || e.waits > 0) continue;', 'if (e === keep) continue;']));
  ok(g.got.join() === 'known,known' && g.reads === 2 && r.reads > 2, `an entry somebody waits on is never pushed out (${g.reads} reads for two; RED: ${r.reads})`, { g, r });
  const halt = async (Mod) => { const x = world(Mod, ['a', 'b', 'c']); for (const c of ['a', 'b', 'c']) x.hold.set(c, held()); const asks = ['a', 'a', 'b', 'c'].map((c) => x.ask(c)); await turns(3); x.places.stop(); const got = []; for (const p of asks) got.push(word(await soon(p))); for (const h of x.hold.values()) h.go(); return got.join(); };
  const s = await halt(REAL), sr = await halt(without('stops-silently', ['for (const end of [...stops]) end(STOPPED);', '{ }']));
  ok(s === 'stopped,stopped,stopped,stopped' && sr !== s, 'a stop while three logs are out: every asker is answered (RED: nobody hears)', { s, sr });
  const o = world(REAL, ['a', 'b']); o.places.owe(A, 'a', { page: true }); o.places.owe(A, 'a', { keys: ['a-top'] }); o.fail.set('b', 'EIO'); o.places.owe(A, 'b', { page: true });
  await turns(80);
  ok(JSON.stringify(o.told.map((t) => [t.c, t.page, t.keys, !!t.ix])) === JSON.stringify([['a', true, ['a-top'], true], ['b', true, [], false]]) || JSON.stringify(o.told.map((t) => [t.c, t.page, t.keys, !!t.ix])) === JSON.stringify([['b', true, [], false], ['a', true, ['a-top'], true]]), 'a page drawn without its places and a changed thread are told once, together, when the entry lands; one given up is told once, with nothing in hand', o.told.map((t) => [t.c, t.page, t.keys, !!t.ix]));
  o.places.stop();
  // two words owed one after the other over an entry whose index is being made, and the entry goes: one build is begun for both, and its end tells them
  const two = async (Mod) => {
    let armed = false; const x = world(Mod, ['a'], { onSlice: (y) => { if (armed) { armed = false; y.write('a', 'rewrite'); } } });
    await x.ask('a'); x.write('a', 'append', [rec('a', 'z', 20)]); armed = true;
    x.places.owe(A, 'a', { page: true }); x.places.owe(A, 'a', { keys: ['a-top'] }); await turns(120);
    const t = JSON.stringify(x.told.map((w) => [w.page, w.keys, !!w.ix])); x.places.stop(); return { went: !armed, told: t };
  };
  const both = await two(REAL), alone = await two(without('told-with-nothing', ['    if (builds.has(k)) return;   // two words', '    // two words']));
  ok(both.went && both.told === '[[true,["a-top"],true]]', 'two words owed over one entry that goes while its index is made: told once, together, with the index of the build that one of them began', both);
  ok(alone.went && alone.told === '[[true,["a-top"],false]]', 'RED, the second one not looking whether a build stands: both are given up for unread while the log is being read', alone);
}
report();
