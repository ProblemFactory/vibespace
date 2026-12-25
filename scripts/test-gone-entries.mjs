#!/usr/bin/env node
// WHAT ONLY VIBESPACE ADDED TO A LIST OF WHO MAY USE WHAT GOES AGAIN ONCE ITS CONVERSATION CANNOT COME BACK (row B-2484, 主开发 r17759).
// Each clear and each branch in a terminal, and each tick of the New Session form, adds one entry to a list that takes 256. Here:
//   ① the mark, and who ends it · ② two looks, a week apart · ③ who is judged gone, and who never is · ④ a list that is full
//   ⑤ a key's grant goes whole, by its engine · ⑥ the vault's row, by its own writer · ⑦ a release from before the mark
//   ⑧ the files, by program · ⑨ who is still named · ⑩ when it asks
// In-process: the real grants store, keys engine and vault writer; the rule is PURE (src/grant-model.js); the clock is this suite's.
// Run: node scripts/test-gone-entries.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('gone-entries');
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, same = (a, b) => J(a) === J(b), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const RULE = 'src/grant-model.js', HUB = 'src/server/gone-entries.js', VAULTF = 'src/server/vault-use-grants.js', KEYSF = 'src/server/automation-engine.js', STOREF = 'src/server/grants-store.js', RECORDSF = 'src/server/session-records.js';
const GM = require('../src/grant-model.js'), GE = require('../src/server/gone-entries.js'), GS = require('../src/server/grants-store.js'), AE = require('../src/server/automation-engine.js'), VU = require('../src/server/vault-use-grants.js');
const MC = mutantCopies('gone-entries', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
function anchored(text, a, b, tag) { const n = text.split(a).length - 1; if (n !== 1) throw new Error(`NOT FORMED: the red copy «${tag}»: its piece stands ${n} times`); return text.replace(a, () => b); }

const DAY = 86400000, WEEK = 7 * DAY, T0 = Date.UTC(2026, 0, 5), ALL = { kind: 'everyone' }, conv = (key, more = {}) => ({ kind: 'conversation', key, ...more }), WIDE = ['browser-profile', 'bp-wide'], EXIT = ['exit', 'h1:use'];
const A = 'conv-first-0001', Y = 'conv-next-0001', Z = 'conv-next-0002', V = 'conv-by-a-person', LIVE = 'conv-of-a-window', wide = { door: WIDE[0], resource: WIDE[1], to: [ALL], except: [conv(A)] };
const NEWS = { door: 'channel-watch', resource: 'conversation:mail-1/c-1', to: [], except: [], blocks: [{ key: `agent:${A}`, at: 5, by: 'user' }] };
const outOf = (row) => (row ? row.except.map((e) => e.key) : null);

console.log('— ① THE MARK, AND WHO ENDS IT');
{
  const next = (row, o, K = GM) => K.leaveOutAlong(row, A, Y, [], o).row, one = next(wide, { here: 'claude' }), news = next(NEWS, { here: 'codex' });
  ok(same(one.except, [conv(A), conv(Y, { along: 'claude' })]) && same(news.blocks[1], { key: `agent:${Y}`, at: 5, by: 'user', along: 'codex' }) && same(GM.laidIn(one), [{ list: 'except', key: Y, program: 'claude', looked: 0 }]) && same(GM.laidIn(news), [{ list: 'blocks', key: Y, program: 'codex', looked: 0 }]),
    'left out beside the one before: the entry says that VibeSpace added it, and whose conversation it is, in a list and among the notices taken off', { one, news });
  ok([{}, { here: '' }, { here: true }, { here: 'Not one' }].every((o) => same(next(wide, o).except, [conv(A), conv(Y)])), 'one of another machine, or of a program nobody named, carries no mark: it stands for good');
  const third = GM.leaveOutAlong({ ...news, blocks: [{ ...news.blocks[1], looked: T0 }] }, Y, Z, [], { here: '' }).row.blocks; ok(same(third[1], { key: `agent:${Z}`, at: 5, by: 'user' }), '…and none is handed on from the entry it is made of', third);
  const asked = GM.validateWrite(...WIDE, { to: [ALL], except: [conv(V, { along: 'claude', looked: 5 })] }, { by: 'user' }), shown = GM.publicRow({ ...one, except: [conv(A), conv(Y, { along: 'claude', looked: T0 })] });
  ok(asked.ok && same(asked.row.except, [conv(V)]) && same(shown.except, [conv(A), conv(Y)]), 'no write says it by its own words, and no page is shown it', { asked, shown });
  // who writes the row afterwards
  const g = GS.create({ memory: true, now: () => T0 }), row = () => g.rowsFor(...WIDE)[0], laid = () => GM.laidIn(row()).map((x) => x.key); g.set(...WIDE, { to: [ALL], except: [conv(A)] }, 'user'); g.leaveOutAlong(A, Y, 'window-went-on', { here: 'claude' });
  const at = [laid()]; g.set(...WIDE, { to: [ALL], except: [conv(A), conv(Y), conv(Z)] }, 'migration'); at.push(laid()); const heard = []; g.onChange((c) => heard.push(c.by)); const save = g.set(...WIDE, { to: [ALL], except: [conv(A), conv(Y), conv(Z)] }, 'user'); at.push(laid());
  ok(same(at, [[Y], [Y], []]) && save.changed === true && same(heard, ['user']) && same(outOf(row()), [A, Y, Z]), 'a write that is nobody\'s keeps the mark of what stays; a person\'s Save of that list ends it, though not one name in it is another: whoever stands there, a person left out', { at, heard, row: row() });
  const saved = (K) => K.marksAfter(one, K.validateWrite(...WIDE, { to: [ALL], except: one.except }, { by: 'user' }).row, { person: true }).except.map((e) => e.along || null), KEEPS = cutOf(RULE, '  if (person) return next.to.some(', '  if (false) return next.to.some(', 'a-save-keeps'); ok(same(saved(GM), [null, null]) && same(saved(KEEPS), [null, 'claude']), 'RED (a person\'s Save is as any other write): the mark would stand on what a person saved', saved(KEEPS));
  // the same conversation twice in one list
  const twice = [[conv(Y, { along: 'claude' }), conv(Y)], [conv(Y), conv(Y, { along: 'claude' })]].map((except) => ({ ...wide, except })), DOUBLE = cutOf(RULE, '{ personsWord(except, n); continue; }', 'continue;', 'the-first-read-wins');
  const kept = (K) => twice.map((r) => K.normRow(r).row.except.map((e) => e.along || 'a person\'s')); ok(same(kept(GM), [["a person's"], ["a person's"]]) && same(kept(DOUBLE), [['claude'], ["a person's"]]), 'a list that names one conversation twice, once by VibeSpace and once by a person: the person\'s word stands, whichever is read first (RED: a copy keeps the first)', kept(DOUBLE));
  const went = twice.map((r) => GM.afterLook({ ...r, except: r.except.map((e) => (e.along ? { ...e, looked: T0 } : e)) }, () => true, T0 + WEEK).row.except); ok(went.every((x) => same(x, [conv(Y)])), '…and once that conversation is gone, VibeSpace\'s own goes, and the person\'s is there still', went);
  const byStart = { door: 'channel-reach', resource: 'account:mail-1', to: [conv(Y, { by: 'start:claude', authority: 'draft' }), conv(Y, { by: 'user', authority: 'draft' })], except: [] }, read1 = GM.normRow(byStart); ok(read1.ok && read1.row.to.length === 1 && read1.row.to[0].by === 'user', 'the same for one that was ticked at a start and given by hand', read1);
  const goesOn = (S) => { const s = S.create({ memory: true, now: () => T0 }); s.set(...WIDE, { to: [ALL], except: [conv(A)] }, 'user'); s.leaveOutAlong(A, Y, 'window-went-on', { here: 'claude' }); s.goesOn(WIDE[0], WIDE[1], 'bp-next', 'user'); const r = s.rowsFor(WIDE[0], 'bp-next')[0]; return [outOf(r), GM.laidIn(r).map((x) => x.key)]; }, asNew = goesOn(cutOf(STOREF, 'goesOnAs: goes ? r : null }', 'goesOnAs: null }', 'a-new-name'));
  ok(same(goesOn(GS), [[A, Y], [Y]]) && same(asNew, [[A, Y], []]), 'a list that goes on under another name (a share, as its window is started again) is nobody\'s Save: the mark goes along (RED: a copy that reads it as a new list has none, and that entry stands for good)', asNew);
  const moved = GM.moveConversationKey({ ...one, except: [conv(A), conv(Y, { along: 'claude', looked: T0 })] }, Y, Z).row.except; ok(same(moved, [conv(A), conv(Z, { along: 'claude' })]), 'under a new id it is VibeSpace\'s still, and nobody has looked for that one yet', moved);
}

console.log('— ② TWO LOOKS, A WEEK APART');
{
  const row0 = { ...wide, except: [conv(A), conv(Y, { along: 'claude' }), conv(V)] }, gone = () => true, look = (row, at, say = gone, K = GM) => K.afterLook(row, say, at);
  const one = look(row0, T0), early = look(one.row, T0 + WEEK - 1), late = look(one.row, T0 + WEEK), back = look(one.row, T0 + DAY, () => false), unsure = look(one.row, T0 + WEEK, () => null), clock = look(one.row, T0 - DAY);
  ok(same([one.looked, one.gone], [1, 0]) && same(one.row.except, [conv(A), conv(Y, { along: 'claude', looked: T0 }), conv(V)]) && early.row === one.row && late.gone === 1 && same(outOf(late.row), [A, V]), 'gone at the first look: its instant is written beside it. Less than a week later nothing changes; a week later it goes, and nobody else', { one, late });
  ok(back.back === 1 && same(back.row.except, row0.except) && unsure.row === one.row && clock.looked === 1 && clock.row.except[1].looked === T0 - DAY, 'one that is there again loses the instant; one that nobody can tell of stays as it is; an instant after today\'s is none', { back, clock });
  const AT_ONCE = cutOf(RULE, "    if (!was || was > at) { n.looked++; return { ...e, looked: at }; }\n    if (at - was < LOOKS_APART_MS) return e;\n", '', 'one-look'), red = look(row0, T0, gone, AT_ONCE); ok(red.gone === 1, 'RED (one look is enough): it goes the first time its file is not found', red);
  const news = GM.afterLook({ ...NEWS, blocks: [...NEWS.blocks, { key: `agent:${Y}`, at: 5, by: 'user', along: 'claude', looked: T0 }] }, gone, T0 + WEEK), tick = GM.afterLook({ door: 'channel-reach', resource: 'account:mail-1', to: [conv(Y, { by: 'start:claude', looked: T0 }), conv(Z, { by: 'start', looked: T0 }), conv(V, { by: 'user', looked: T0 })], except: [] }, gone, T0 + WEEK);
  ok(same(news.row.blocks, NEWS.blocks) && same(tick.row.to.map((e) => e.key), [Z, V]), 'a notice taken off goes the same way, and what was ticked at a start; one whose program its start did not say stands, and so does a person\'s', { news, tick });
}

/** one hub's lists: a person left A out of a profile and a machine's way out, and V out of the profile; `files` = the conversations each program has a file of, `named` = whom a window or its record names. The clock is the leg's */
function world({ G = GE, S = GS, V: vault = null, KEYS = null, USES = VU, tag = 'w' } = {}) {
  const w = { t: T0, files: { claude: new Set([LIVE]), codex: new Set([LIVE]) }, whole: true, reads: 0, during: null, names: new Set([LIVE]), here: new Set([LIVE]), told: true, lines: [], ended: [], timers: [] };
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true }); w.g = S.create({ memory: true, now: () => w.t, log: (m) => w.lines.push(m) }); w.g.set(...WIDE, { to: [ALL], except: [conv(A), conv(V)] }, 'user'); w.g.set(...EXIT, { to: [ALL], except: [conv(A)] }, 'user');
  if (vault) { w.uses = USES.create({ grants: () => w.g, vault, dataDir: dir, now: () => w.t }); w.g.markedBy('vault-use', w.uses.leaveOutMore); }
  if (KEYS) w.keys = KEYS.create({ dataDir: dir, vault: { state: () => 'unlocked', onLock() { }, contentsChanged() { }, secretPut: () => ({ ok: true }), secretGet: () => ({ ok: true, value: Buffer.from('kept') }), secretDrop: () => ({ ok: true }), secretNames: () => [] }, grants: w.g, verbs: { 'conversations.status': () => ({ ok: true, state: 'idle' }) } });
  w.clean = G.create({ grants: () => w.g, files: async () => { w.reads++; if (w.during) w.during(w.reads); const whole = w.whole; return whole === null ? null : (p) => (w.files[p] ? { has: (id) => w.files[p].has(id), whole } : null); }, awaited: () => (w.told ? { names: w.names, here: w.here } : null),
    endGrants: (ids) => { w.ended.push(...ids); return w.keys ? w.keys.endGrants(ids) : 0; }, log: { log: (m) => w.lines.push(m), warn: (m) => w.lines.push(m) }, now: () => w.t, random: () => 0, timers: { set: (fn, ms) => { w.timers.push({ fn, ms }); return w.timers.length; }, clear: (n) => { w.timers[n - 1].fn = null; } } });
  w.next = (id, here = 'claude', from = A) => w.g.leaveOutAlong(from, id, 'window-went-on', { here }); w.out = (d = WIDE) => outOf(w.g.rowsFor(...d)[0]); w.mark = (id, d = WIDE) => w.g.rowsFor(...d)[0].except.find((e) => e.key === id);
  /** a look now, then one `after` ms later → what each did */
  w.looks = async (after = WEEK) => { const one = await w.clean.look(); w.t += after; return [one, await w.clean.look()]; };
  return w;
}
const did = (r) => (r ? [r.gone, r.looked, r.back] : r);

console.log('— ③ WHO IS JUDGED GONE, AND WHO NEVER IS');
{
  const w = world(); w.next(Y); w.next(Z); w.files.claude.add(Z); const first = await w.clean.look(), seen = [w.mark(Y).looked === T0, w.mark(Z).looked || null, w.reads]; w.t += DAY; const between = [did(await w.clean.look()), w.reads]; w.t += WEEK - DAY; const then = await w.clean.look();
  ok(same([did(first), seen], [[0, 2, 0], [true, null, 1]]) && same(did(then), [2, 0, 0]) && same([w.out(), w.out(EXIT)], [[A, V, Z], [A, Z]]) && w.reads - between[1] === 2, 'its program\'s file of it is not there: noted at the first look, taken off every list at one a week later, after the folders were read twice. One whose file is there stays, and so do the ones a person wrote', { first, seen, between, then, out: w.out(), reads: w.reads });
  ok(w.lines.length === 1 && !w.lines[0].includes(Y) && /^\[grants\] 2 entries /.test(w.lines[0]), 'the journal says how many, and names no conversation', w.lines);
  const only = world(); only.next(Y); const cut = only.g.set(...WIDE, { to: [ALL], except: [conv(Y)], removeExcept: [conv(A), conv(V)] }, 'sweep'), alone = only.out(), l = await only.looks(); ok(cut.ok && same(alone, [Y]) && l[1].gone === 2 && same(only.out(), []), 'where it is the only one that a list leaves out by then, the list stands, and leaves nobody out', { cut, alone, l, out: only.out() });
  const none = async (set, after = () => { }) => { const x = world(); x.next(Y); set(x); const r = await x.looks(); after(x); return [r.map(did), x.out().includes(Y), !!x.mark(Y).looked]; }, KEPT = [[null, null], true, false], ASIDE = [[[0, 0, 0], [0, 0, 0]], true, false];
  ok(same(await none((x) => { x.told = false; }), KEPT) && same(await none((x) => { x.whole = null; }), KEPT), 'who is named cannot be told, or the folders were not read: nobody is judged, and nothing is written');
  ok(same(await none((x) => { x.whole = false; }), ASIDE) && same(await none((x) => { delete x.files.claude; }), ASIDE) && same(await none((x) => { x.names.add(Y); }), ASIDE), 'a folder that was not read to its end, a program whose files nobody reads, and one that a window or its record still names say nothing against it');
  ok(same(await none((x) => { x.files.claude.clear(); }), ASIDE) && same(await none((x) => { x.here.clear(); }), ASIDE), 'where not even a conversation that a window of this machine has is found among the files, the program writes them somewhere else: nobody is judged by that folder');
  const BLIND = cutOf(HUB, ' && here.some((id) => f.has(id))', '', 'any-folder'), b = world({ G: BLIND }); b.next(Y); b.files.claude.clear(); const br = await b.looks(); ok(br[1].gone === 2 && !b.out().includes(Y), 'RED (a folder is believed as it is): it goes though none of its program\'s files are there', br);
  // it comes back while the second look reads
  const comes = async (G, tag) => { const x = world({ G, tag }); x.next(Y); await x.clean.look(); x.t += WEEK; x.during = (n) => { if (n === 3) x.files.claude.add(Y); }; const r = await x.clean.look(); return [did(r), x.out().includes(Y), !!x.mark(Y)?.looked]; }, ONCE = cutOf(HUB, 'second = await judge(list)', 'second = first', 'one-walk');
  const got = [await comes(GE, 'comes'), await comes(ONCE, 'comes-red')]; ok(same(got, [[[0, 0, 2], true, false], [[2, 0, 0], false, false]]), 'its file is written between the two walks of the second look: it stays, and its first look counts no more (RED: a copy that reads once takes it off)', got);
  const named = async () => { const x = world(); x.next(Y); await x.clean.look(); x.t += WEEK; x.during = (n) => { if (n === 3) x.names.add(Y); }; return did(await x.clean.look()); }; ok(same(await named(), [0, 0, 2]), 'and so with a window that takes that conversation while the folders are read');
  const far = world(); far.next(Y, ''); await far.looks(); ok(far.reads === 0 && far.out().includes(Y), 'a list with no mark in it asks nothing: no folder is read');
}

console.log('— ④ A LIST THAT IS FULL');
{
  const many = (n, at = 0) => Array.from({ length: n }, (_, i) => `conv-many-${at + i}`), fill = (w, d, ids, mark) => { for (const id of ids) w.g.set(d[0], d[1], { to: [ALL], except: [...w.g.rowsFor(...d)[0].except, conv(id)] }, 'migration'); if (mark) for (const id of ids) w.next(id); };
  const w = world(); fill(w, WIDE, many(200)); for (const id of many(54, 200)) w.g.leaveOutAlong(V, id, 'window-went-on', { here: 'claude' }); w.clean.start(); const len = w.out().length;
  const asked = w.next(Y), waits = w.g.leftOutWaits(Y); for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r));
  ok(len === 256 && asked.code === 'too_many' && waits.code === 'too_many' && w.reads === 1 && w.out().length === 256 && w.g.laidOnes({ only: { door: WIDE[0], resource: WIDE[1] } }).every((x) => x.looked === T0) && w.mark(Y, EXIT) && !w.mark(Y, EXIT).looked, 'the first time: every one of its own in that list is looked at now, and none goes. The list is full, and says so; no other list is looked at', { len, asked: asked.code, waits, reads: w.reads });
  w.t += WEEK; w.g.payLeftOut(); for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r));
  ok(w.g.leftOutWaits(Y) === null && w.out().length === 203 && w.out().includes(Y) && w.out().includes(V), 'a week later, asked again: the ones whose first look was a week ago go at once, and who waited is left out', { waits: w.g.leftOutWaits(Y), n: w.out().length });
  const x = world(); fill(x, WIDE, many(254)); x.clean.start(); x.next(Y); x.next(Y); x.next(Y); const over = x.g.set(...WIDE, { to: [ALL], except: many(257).map((id) => conv(id)) }, 'migration'); await new Promise((r) => setImmediate(r)); const n1 = x.reads; ok(over.code === 'too_many' && n1 === 0 && x.g.leftOutWaits(Y).code === 'too_many', 'a list a person filled has nothing of VibeSpace\'s own in it: it is asked for nothing, and stays full', { n1, over: over.code });
  const y = world(); fill(y, WIDE, many(253)); y.g.leaveOutAlong(V, Z, 'window-went-on', { here: 'claude' }); y.clean.start(); for (const id of [Y, 'conv-next-0003', 'conv-next-0004']) y.next(id); for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); const quick = y.reads; y.t += GE.FULL_APART_MS; y.next('conv-next-0005'); for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); ok(quick === 1, 'however often it is asked for, a full list is looked at once in ten minutes', { quick, then: y.reads });
  // room was made, and the write of it fails: a store over a writer that this leg answers for
  const EIO = Object.assign(new Error('made up'), { code: 'EIO' }), roomLost = (S, tag, fails) => {
    const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true }); let job = null, t = T0; const g = S.create({ dataDir: dir, now: () => t, writer: { dirty: (f, o) => { job = o; }, durable() { }, whyNotDurable: () => ({ why: 'failed', code: 'EIO' }), pending: () => false, flushSync: () => ({ left: [] }) } });
    const ends = (e = null) => { job.produce(); job.onWritten(!e, e); }, row = () => g.rowsFor(...WIDE)[0], both = [Z, 'conv-next-0004'], gone = (id) => (both.includes(id) ? true : null);
    g.set(...WIDE, { to: [ALL], except: [conv(A), ...many(253).map((id) => conv(id))] }, 'user'); for (const id of both) g.leaveOutAlong(A, id, 'window-went-on', { here: 'claude' }); ends(); const was = [row().except.length, g.leaveOutAlong(A, Y, 'window-went-on', { here: 'claude' }).code];
    g.afterLook(gone); ends(); t += WEEK; const went = g.afterLook(gone).gone; g.payLeftOut(); const waits = (g.leftOutWaits(Y) || {}).code; ends(fails ? EIO : null); const reads = GM.normRow(row()).ok, n = row().except.length; if (!fails) ends(); return [...was, went, waits, reads, fails ? n : [outOf(row()).includes(Y), g.leftOutWaits(Y)]];
  };
  const UNASKED = cutOf(STOREF, 'if (tooLongBack(k, m.row)) {', 'if (false) {', 'both-too-long'), room = [roomLost(GS, 'room-lost', true), roomLost(GS, 'room-made', false)], roomRed = roomLost(UNASKED, 'room-lost-red', true);
  ok(same(room, [[256, 'too_many', 2, 'not_landed', true, 256], [256, 'too_many', 2, 'not_landed', true, [true, null]]]), 'room is taken once it is on the disk: whoever waits is left out as that write lands, and where it fails the list is as it was', room); ok(same(roomRed.slice(4), [false, 257]), 'RED (it is taken at once): the write fails, the list has one more than it takes, and nobody can read it: nobody is let in', roomRed);
}

console.log('— ⑤ A KEY\'S GRANT, TICKED AT A START, GOES WHOLE');
{
  const LIMITS = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, hub = (tag, KEYS = AE) => { const w = world({ KEYS, tag }); w.key = w.keys.mint({ name: 'Night report', scopes: ['conversations.status'], limits: LIMITS, by: 'user' }).key.id; w.grants = () => w.keys.list().keys.find((k) => k.id === w.key).grants.map((g) => g.subject.slice(8)); w.give = (id, by) => w.keys.grant(w.key, [`session:${id}`], { by, reach: 'opened' }); return w; };
  const w = hub('keys'); w.give(Y, GM.startedBy('claude')); w.give(Z, GM.startedBy('')); w.give(V, 'user'); const news = []; w.g.onChange((c) => news.push(c.by)); const r = await w.looks();
  ok(same(r.map(did), [[0, 1, 0], [1, 0, 0]]) && same(w.grants(), [Z, V]) && same(w.keys.keyStands(w.key, [Y])[0].given, false) && news.filter((b) => b !== 'ended:gone').every((b) => b === 'ended:system'), 'the grant of the one that is gone is taken by the engine that has it, its row and its record, and by nobody\'s hand; one whose program was not said, and a person\'s own, stand', { r, left: w.grants(), news });
  const hand = async (KEYS, tag, act) => { const x = hub(tag, KEYS); x.give(Y, GM.startedBy('claude')); act(x); await x.looks(); return x.grants(); }, again = (x) => x.give(Y, 'user'), wider = (x) => x.keys.setReach(x.keys.list().keys[0].grants[0].id, 'instance', { by: 'user' }), DEAF = cutOf(KEYSF, 'return r && GM.laidIn(r).length ? [', 'return false ? [', 'no-hand');
  const kept = [await hand(AE, 'keys-again', again), await hand(AE, 'keys-reach', wider)], red = [await hand(DEAF, 'keys-again-red', again), await hand(DEAF, 'keys-reach-red', wider)]; ok(same(kept, [[Y], [Y]]) && same(red, [[], []]), 'given again by hand, or its reach changed by hand: it is the person\'s, and stands (RED: a copy that does not write that down)', { kept, red });
  // a grant to all agents that leaves one out: what goes is the entry, never the grant
  const all = hub('keys-all'), given = all.keys.grant(all.key, ['everyone:*'], { by: 'user', except: [conv(A)] }), left = () => all.keys.list().keys.find((k) => k.id === all.key).grants.map((g) => [g.subject, g.except.map((e) => e.key)]); all.next(Y); const had = left(), ro = await all.looks();
  const use = { door: 'automation-key-use', resource: 'ag-1', to: [ALL], except: [conv(A), conv(Y, { along: 'claude', looked: T0 })] }, by = (K) => { const r = K.afterLook(use, () => true, T0 + WEEK); return [r.gone, r.whole === true, outOf(r.row)]; }, wholly = by(cutOf(RULE, "if (list === 'to' && row.door === 'automation-key-use')", "if (row.door === 'automation-key-use')", 'whole-by-any'));
  ok(given.ok && same([had, left()], [[['everyone:*', [A, Y]]], [['everyone:*', [A]]]]) && ro[1].gone === 3 && same(by(GM), [1, false, [A]]), 'a key that all agents may use but one: the next conversation of that one goes off the list of who may not, once it is gone. The grant stands, and so does whom a person left out', { given, had, left: left(), ro }); ok(same(wholly, [0, true, [A, Y]]), 'RED (a gone one in any list ends the grant): nobody has the key any more', wholly);
}

console.log('— ⑥ THE VAULT\'S ROW, BY ITS OWN WRITER');
{
  const ENTRY = 'apikey:k9#main', vaultOf = () => { const v = { open: true, state: () => (v.open ? 'unlocked' : 'locked'), macOf: (label, body) => (v.open ? crypto.createHmac('sha256', 'a key of this suite').update(`${label}\n${body}`).digest('hex') : null) }; return v; };
  const run = async (USES, tag) => { const v = vaultOf(), w = world({ V: v, USES, tag }), may = (c) => (w.uses.verdictFor(ENTRY, { conversationKeys: [c] }, { hosts: ['api.example.com'], destinationKnown: true }) || {}).code || 'in', set = w.uses.setRow(ENTRY, { to: [{ ...ALL, hosts: ['api.example.com'] }], except: [conv(A)] }, { reauthed: true });
    w.next(Y); const at = [set.ok, may(Y)]; await w.clean.look(); w.t += WEEK; v.open = false; await w.clean.look(); v.open = true; at.push(outOf(w.g.rowsFor('vault-use', ENTRY)[0])); await w.clean.look(); return [...at, outOf(w.g.rowsFor('vault-use', ENTRY)[0]), may(A), may(V)]; };
  const got = await run(VU, 'vault'), red = await run(cutOf(VAULTF, ', { note: { gen }, laid: true });', ', { note: { gen } });', 'no-mark'), 'vault-red');
  ok(same(got, [true, 'excepted', [A, Y], [A], 'excepted', 'in']), 'a row that the vault marks: with the vault locked it stands as it is; unlocked, the entry goes, and what the vault wrote over that list is good for everybody else', got); ok(same(red[3], [A, Y]), 'RED (the vault\'s writer does not hand the mark on): that entry stays for ever', red);
  const throws = async (S, tag) => { const w = world({ S, V: vaultOf(), tag }), set = w.uses.setRow(ENTRY, { to: [{ ...ALL, hosts: ['api.example.com'] }], except: [conv(A)] }, { reauthed: true }); w.next(Y); await w.clean.look(); w.t += WEEK; w.g.markedBy('vault-use', () => { throw Object.assign(new Error('/a/path of someone'), { code: 'EIO' }); }); const r = await w.clean.look(); return [set.ok, did(r), w.out(), outOf(w.g.rowsFor('vault-use', ENTRY)[0]), w.lines.filter((l) => /was not looked through \(EIO\)/.test(l)).length]; };
  const thrown = [await throws(GS, 'vault-throws'), await throws(cutOf(STOREF, "} catch (e) { log(`[grants] a row of ${r.door} was not looked through", "} catch (e) { throw e; log(`[grants] a row of ${r.door} was not looked through", 'one-throws'), 'vault-throws-red')]; ok(same(thrown[0], [true, [2, 0, 0], [A, V], [A, Y], 1]) && thrown[1][1] === null && same(thrown[1][2], [A, V, Y]), 'a writer that throws keeps its own row as it is, and no other (RED: nothing goes from any list)', thrown);
}

console.log('— ⑦ A RELEASE FROM BEFORE THE MARK');
{
  const OLD = MC.load(RULE, read('scripts/fixtures/grain-act-durable/release-a3f329c05/src/grant-model.js.frozen'), 'older'), row = GM.afterLook(GM.leaveOutAlong(wide, A, Y, [], { here: 'claude' }).row, () => true, T0).row, says = (K, r, c) => { const v = K.admits([r], { conversationKeys: [c] }); return v.ok ? 'in' : v.code; };
  ok(same([Y, A, V].map((c) => says(OLD, row, c)), ['excepted', 'excepted', 'in']) && same([Y, A, V].map((c) => says(GM, row, c)), ['excepted', 'excepted', 'in']), 'it reads the entry as the exception it is, first look and all: that conversation is left out there as here', row);
  const back = OLD.normRow(row).row, tick = { door: 'channel-reach', resource: 'account:mail-1', to: [conv(Y, { by: 'start:claude', authority: 'draft' })], except: [] }; ok(same(back.except, [conv(A), conv(Y)]) && GM.laidIn(back).length === 0 && OLD.normRow(tick).ok && OLD.normRow(tick).row.to.length === 1, 'what it writes has no mark any more: the entry is a person\'s from then on, and nothing takes it', back);
}

console.log('— ⑧ THE FILES, BY PROGRAM');
{
  const { livenessReader } = require('../src/server/channels-wiring.js'), at = (...x) => path.join(ROOT, 'trees', ...x), put = (f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '{}\n'); }, C = '0000beef-0000-4000-8000-000000000001', X = '0000beef-0000-7000-8000-000000000002', N = '0000beef-0000-4000-8000-000000000003';
  const reader = (claude, codex, away = {}) => livenessReader({ elsewhere: async () => away, transcriptIndex: { claude: { projectsRoot: at(claude), remoteRoot: at('none') }, codex: { sessionsDir: at(codex), remoteRoot: at('none') } } }); put(at('projects', '-tmp', `${C}.jsonl`)); put(at('sessions', '2026', '01', '05', `rollout-2026-01-05T00-00-00-${X}.jsonl`)); put(at('a-file'));
  const of = await reader('projects', 'sessions').files(), facts = (f, ids) => (f ? [f.whole, ...ids.map((id) => f.has(id))] : f); ok(same([facts(of('claude'), [C, X, N]), facts(of('codex'), [C, X, N]), of('gemini'), of('constructor')], [[true, true, false, false], [true, false, true, false], null, null]), 'each program\'s own folder answers for it, and no other; of a program whose files are not read here nothing is said');
  const none = await reader('not-there', 'sessions').files(), torn = await reader('a-file', 'a-file').files(); ok(none('claude').whole === false && none('codex').whole === true && torn('claude').whole === false && torn('codex').whole === false, 'a folder that is not there, or does not list, is not read to its end', [none('claude').whole, torn('codex').whole]);
  const WIREF = 'src/server/channels-wiring.js', PROBES = 'src/machine-probes.js', may = async (env, said = '', cx = said === null ? null : '', W = require('../src/server/channels-wiring.js')) => { const e = await W.writesElsewhere({ env, home: '/h/someone', login: async (program) => { if (said instanceof Error) throw said; return { claude: said, codex: cx }[program]; } }); return [e.claude, e.codex]; };
  ok(same([await may({}), await may({ CLAUDE_CONFIG_DIR: '/h/someone/.claude/', CODEX_HOME: '/h/someone/.codex' }, '/h/someone/.claude', '/h/someone/.codex')], [[false, false], [false, false]]) && same([await may({ CLAUDE_CONFIG_DIR: '/h/other' }), await may({}, '/h/other'), await may({}, 'other'), await may({}, null), await may({}, new Error('no shell')), await may({ CODEX_HOME: '/h/other' }), await may({}, '', '/h/other'), await may({}, '', null)], [[true, false], [true, false], [true, false], [true, true], [true, true], [false, true], [false, true], [false, true]]), 'a program may write somewhere else: another folder is named for it where VibeSpace runs, or in the login shell of its terminals, or that shell does not answer');
  const unheard = await may({}, '', '/h/other', cutOf(WIREF, 'said = await login(program);', "said = program === 'codex' ? '' : await login(program);", 'codex-unasked')); ok(same(unheard, [false, false]), 'RED (the login shell is not asked for Codex\'s folder): what lies there reads as gone', unheard);
  // what the login shell is asked, and what is read of its answer: both names in one ask
  const shell = cutOf(PROBES, "const out = await exec('sh',", "const out = await globalThis.__saidByTheShell('sh',", 'a-shell-of-the-leg'); let asks = 0; const says = async (vars) => { shell.forgetLoginDir(); asks = 0; globalThis.__saidByTheShell = async (cmd, [flag, text]) => { asks++; if (!vars) return null; const m = /^printf "([^"]*)"((?: "\$\w+")+)$/.exec(text); if (cmd !== 'sh' || flag !== '-lc' || !m) throw new Error(`NOT FORMED: the ask is another one (${text})`); const vals = [...m[2].matchAll(/\$(\w+)/g)].map((x) => vars[x[1]] || ''); return 'a word of the profile\n' + m[1].replace(/\\n/g, '\n').replace(/%s/g, () => vals.shift()); }; return [await shell.loginConfigDir(), await shell.loginCodexHome(), asks]; };
  const heard = [await says({}), await says({ CODEX_HOME: '/h/x' }), await says({ CLAUDE_CONFIG_DIR: '/h/c' }), await says({ CLAUDE_CONFIG_DIR: '/h/c', CODEX_HOME: '/h/x' }), await says(null)]; delete globalThis.__saidByTheShell; ok(same(heard, [['', '', 1], ['', '/h/x', 1], ['/h/c', '', 1], ['/h/c', '/h/x', 1], [null, null, 1]]), 'the login shell is asked once for both folders, and each answer is its own program\'s; one that says nothing is no answer for either', heard);
  const away = await reader('projects', 'sessions', { claude: true }).files(); ok(same([facts(away('claude'), [C, N]), facts(away('codex'), [X, N])], [[false, true, false], [true, true, false]]), '…then its folder here is not the whole of it: who is found there is there, and of who is not nothing is said', [away('claude').whole, away('codex').whole]);
}

console.log('— ⑨ WHO IS STILL NAMED');
{
  const id = (n) => `conv-named-${n}`, live = [{ claudeSessionId: id(1) }, { backendSessionId: id(2) }, { _begunId: id(3) }, { _letGoThreads: [id(4), { id: id(5) }] }, { _outOwed: [{ id: id(6), after: [id(7)] }] }, { _outDone: [id(8)] }, { _ticksHere: { rows: [{ kind: 'channel', id: 'a', had: [id(9)] }] } }, { _nobody: { was: id(10), named: id(11), ran: [id(12)] } }], rec = live.map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k.replace(/^_/, ''), v])));
  const all = Array.from({ length: 12 }, (_, i) => id(i + 1)), names = (o) => { const r = GE.awaitedOf({ records: () => ({ rows: [] }), ...o }); return all.filter((x) => r.names.has(x)); };
  ok(same(names({ sessions: live }), all) && same(names({ records: () => ({ rows: rec }) }), all) && same(names({}), []), 'a window\'s conversation, those it left, what it is owed or was given for, and what one without a conversation may run: by the window itself, and by its record', { live: names({ sessions: live }), rec: names({ records: () => ({ rows: rec }) }) });
  // …as the hub reads the records: from their files, through the one index of them
  const dir = path.join(ROOT, 'records'); fs.mkdirSync(dir, { recursive: true }); rec.forEach((m, i) => fs.writeFileSync(path.join(dir, `cw-${i + 1}-${T0 + i}.json`), J(m))); const RECS = require('../src/server/session-records.js'), onDisk = (R) => names({ records: () => R.recordsOf(dir).read() }), few = onDisk(cutOf(RECORDSF, 'NAMED_TOO.filter((f) => m[f])', '[]', 'two-names'));
  ok(same(onDisk(RECS), all) && same(few, [1, 2].map(id)), 'and so from the files themselves: the index hands on every field that names one (RED: with the two ids alone, whom a window left, or owes something, is named by nobody)', { read: onDisk(RECS), few });
  const o = GE.awaitedOf({ sessions: [{ claudeSessionId: id(1), host: 'h1' }, { claudeSessionId: id(2), host: null }], records: () => ({ rows: [{ backendSessionId: id(3), host: 'h1' }], couldName: (x) => x === id(9) }), owed: () => [{ to: id(4), from: [id(5)] }] });
  ok(same(all.filter((x) => o.names.has(x)), [1, 2, 3, 4, 5, 9].map(id)) && same([...o.here], [id(2)]), 'one that the store waits to leave out, and one that a record nobody can read may name, are named; those of another machine say nothing of this one\'s folders', [...o.here]);
  ok(GE.awaitedOf({ sessions: live, records: () => null }) === null, 'before the records are all read: it cannot be told');
  const SIDES = require('../src/session-sides.js'), wired = read('src/server/mounts-plugins-wiring.js'); ok(typeof SIDES === 'object' && /GE\.create\(\{ grants: store,[\s\S]{0,400}endGrants: \(ids\) => automation\.endGrants\(ids\),[\s\S]{0,300}records, owed: \(\) => store\(\)\.leftOutOwed\(\)[\s\S]{0,120}\.start\(\); \}/.test(wired) && /liveness: channelsWiring\.liveness/.test(read('server.js')), 'the hub asks it over its own windows, records, files and keys');
}

console.log('— ⑩ WHEN IT ASKS');
{
  const w = world(); w.next(Y); w.clean.start(); const n = () => w.timers.filter((x) => x.fn), first = n().map((x) => x.ms), fire = async () => { const t = n()[0], fn = t.fn; t.fn = null; fn(); for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); }; await fire(); const then = n().map((x) => x.ms), at = w.reads;
  w.t += WEEK; await fire(); const out = w.out().includes(Y); w.clean.stop(); ok(same([first, then, at], [[GE.FIRST_MS], [GE.DAY_MS], 1]) && !out && n().length === 0, 'half an hour after a start of the hub, then once a day, one look at a time; a hub that ends asks no more', { first, then, at, out });
  const x = world(); x.next(Y); const both = await Promise.all([x.clean.look(), x.clean.look()]); ok(same(both.map(did), [[0, 2, 0], [0, 0, 0]]) && x.reads === 1, 'two that ask at once are answered one after the other', both);
  const bad = world(); bad.next(Y); bad.during = () => { throw Object.assign(new Error('/a/path of someone'), { code: 'EIO' }); }; const r = await bad.clean.look(); ok(r === null && bad.lines.length === 1 && /\(EIO\): nothing was taken off$/.test(bad.lines[0]), 'an ask that fails takes nothing off, and says so without a path', bad.lines);
}
report();
