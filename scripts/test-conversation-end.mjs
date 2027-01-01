#!/usr/bin/env node
// A CONVERSATION's END DOES ITS WORK ON DISK OFF THE HUB's LOOP (B-574d, 主开发 r15669 (4) / r15711 / r15881). Made-up conversations only, in a
// folder of this suite's own (scripts/lib/conversation-end-hub.mjs: the REAL teardown, page door and store writer); no program is started.
//   ① ONE END beside 3000 kept tails (two files each, a week of a busy hub, none of them old): how long the loop is held, how
//      many synchronous looks and acts it makes in the data folder — on this disk as it is, and on one that answers each in half a
//      millisecond, as a network folder does at its best
//   ② the buffer goes only when its tail stands — while the tail is being written, and when its write is refused
//   ③ the week's sweep: once an hour a hub, one walk at a time
//   ④ a person's Terminate: «ended» is said when the socket's file and the record are gone; of all it removes — those two, its attach
//      config, a pooled conversation's own link, its wrapper's files — nothing goes on the loop, and the wrapper's files one at a time
//   ⑦ the mark an end carries: its own terminal's exit, a second press, the two frames of one press on another machine's conversation; a held
//      terminal that is ending by itself as it is pressed; an end its machine refuses, said by its name
//   ⑨ a removal refused is told to the person — by the disk's code when it is one, else in our own words — at the end and at the later look
// ⑤ ⑥ ⑧ — a disk that stands, a stop, a hard kill, another machine asked first: test-conversation-end-stands
import './scratch.mjs';
import { D, DAY_MS, KEYS, LINK_ON_LOOP, ON_LOOP, SS, WFmod, actsOf, activeSessions, cleared, conv, copies, doorOf, end, held, hub, quietly, require, sleep, start, there, threadless, until, watched, withStand, withWriter } from './lib/conversation-end-hub.mjs';   // FIRST: it counts this thread's calls
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';

const { ok, report } = checker(), { keysCopy, opsCopy, ssCopies, ssCopy, wfCopy, wsCopy } = copies('conversation-end');

const KEPT = 3000;
console.log(`\n— ① the premise: one conversation ends beside ${KEPT} kept tails`);
{
  const h = hub('week', KEPT);
  const tallyOf = (r) => { const n = {}; for (const c of r.calls) n[c.k] = (n[c.k] || 0) + 1; return n; };
  watched(true, 300); const planted = held(() => fs.existsSync(path.join(D, 'none'))); watched(null);
  ok(planted.hold >= 250, `① CONTROL: a look that is answered after 300 ms is read as a hold of ${planted.hold} ms`, planted);
  const alone = end(hub('empty', 0), 'sess-alone'), here = end(h, 'sess-here');
  h.answersMs = 0.5; const far = end(h, 'sess-far'); h.answersMs = 0;
  console.log(`  READING beside none: ${alone.calls.length} calls, ${alone.hold} ms · beside ${KEPT}: ${here.calls.length} calls, ${here.hold} ms on this disk, ${far.hold} ms where each is answered in half a millisecond`);
  console.log(`  READING the calls: ${JSON.stringify(tallyOf(here))}`);
  ok(here.calls.length <= alone.calls.length + 2, '① an end makes no more calls beside a full week than beside none', { alone: alone.calls.length, week: here.calls.length });
  ok(actsOf(here.calls).length === 0, '① …none of them makes, writes, renames or removes a file: what an end leaves on the loop is a look', actsOf(here.calls));
  ok(far.hold < planted.hold, '① …and holds the loop for less than that one look, where each call is answered in half a millisecond', { hold: far.hold, one: planted.hold });
  const put = (id) => there(h.tombs, `${id}.tail`) && there(h.tombs, `${id}.meta.json`) && !there(h.root, 'buffers', `${id}.buf`) && !there(h.root, 'meta', `cw-${id}.json`);
  await until(() => put('sess-here') && put('sess-far'), 5000);
  ok(put('sess-here') && put('sess-far'), '① both ended conversations keep their tail and their record of the end; their buffers and their live records are gone');
}

console.log('\n— ② the buffer goes only when its tail stands');
{
  /** an end whose tail is written beside its name and not named yet: what stands then, and what stands once it is. The files are looked for
   *  as going until `goneIn`: a short look where they must stand, a long one where a red copy takes them */
  const heldTail = async (tag, mod, { again = false, goneIn = 120 } = {}) => {
    const h = hub(tag, 0, { mod }), id = 'sess-held', rename = fs.promises.rename; let at = 0, open = null; const gate = new Promise((r) => { open = r; });
    fs.promises.rename = async function (a, b, ...x) { if (String(b) === path.join(h.tombs, `${id}.tail`)) { at++; await gate; } return rename.call(this, a, b, ...x); };
    const now = () => ({ buf: there(h.root, 'buffers', `${id}.buf`), side: there(h.root, 'buffers', `${id}.json`), tail: there(h.tombs, `${id}.tail`) }), gone = () => !now().buf && !now().side;
    try {
      end(h, id); await until(() => at > 0, 3000); await until(gone, goneIn);
      const mid = now();
      if (again) activeSessions.set(id, { name: 'the same id, alive again' });
      open(); await until(() => now().tail, 3000); await until(gone, again ? 400 : 3000);
      return { at, mid, after: now() };
    } finally { fs.promises.rename = rename; activeSessions.delete(id); }
  };
  const r = await heldTail('tail', SS), x = await heldTail('tail-red', ssCopy('  const tailUnread = await keepTail(tombDir, id);', '  const tailUnread = null; keepTail(tombDir, id);', 'files-first'), { goneIn: 3000 });
  ok(r.at === 1 && r.mid.buf && r.mid.side && !r.mid.tail && r.after.tail && !r.after.buf && !r.after.side, '② while its tail is not named yet the buffer and the side file stand; once it is, they go', r);
  ok(!x.mid.buf && !x.mid.tail, '② RED (the files removed beside the tail\'s write): a moment with neither the buffer nor its tail — a crash there loses the last words', x);
  const a = await heldTail('again', SS, { again: true }), ax = await heldTail('again-red', ssCopies([['  if (activeSessions.has(id)) return;   // alive again', '  // alive again'], [', back: () => activeSessions.has(id) }', ' }']], 'alive-unasked'), { again: true });   // (asked before its files go, and once more behind the keep of its own lines)
  ok(a.at === 1 && a.after.tail && a.after.buf && a.after.side, '② a conversation alive again under the same id meanwhile keeps its files', a);
  ok(ax.at === 1 && !ax.after.buf, '② RED (not asked): the living conversation\'s buffer is removed', ax);

  // THE TAIL's WRITE REFUSED (a full disk, a sync the disk fails, a name it does not give): three ends in one hub, each at its own step
  const STEPS = { write: 'ENOSPC', sync: 'EIO', name: 'EACCES' };
  const refused = async (tag, mod) => {
    const h = hub(tag, 0, { mod }), back = quietly(h), { open, rename } = fs.promises, idOf = (s) => `sess-no-${s}`;
    const stepOf = (f) => Object.keys(STEPS).find((s) => String(f).startsWith(path.join(h.tombs, `${idOf(s)}.tail`))), no = (s) => async () => { throw Object.assign(new Error('refused here'), { code: STEPS[s] }); };
    fs.promises.open = async function (f, ...x) { const fh = await open.call(this, f, ...x), s = stepOf(f); if (s === 'write') fh.writeFile = no(s); if (s === 'sync') fh.sync = no(s); return fh; };
    fs.promises.rename = async function (f, to, ...x) { return stepOf(to) === 'name' ? no('name')() : rename.call(this, f, to, ...x); };
    const tomb = (id) => { try { return JSON.parse(fs.readFileSync(path.join(h.tombs, `${id}.meta.json`), 'utf8')); } catch { return {}; } };
    const look = (s) => ({ step: s, buf: there(h.root, 'buffers', `${idOf(s)}.buf`), side: there(h.root, 'buffers', `${idOf(s)}.json`), tails: fs.readdirSync(h.tombs).filter((f) => f.startsWith(`${idOf(s)}.tail`)).length, said: (tomb(idOf(s)).tailUnread || {}).error || null });
    try {
      for (const s of Object.keys(STEPS)) end(h, idOf(s));
      await until(() => Object.keys(STEPS).every((s) => { const l = look(s); return l.said && !l.side; }), 8000);
      return Object.keys(STEPS).map(look);
    } finally { Object.assign(fs.promises, { open, rename }); back(); }
  };
  const n = await refused('refused', SS), nx = await refused('refused-red', ssCopy('keepBuf: !!tailUnread', 'keepBuf: false', 'buffer-not-kept'));
  ok(n.every((l) => l.buf && !l.side && l.tails === 0 && l.said === STEPS[l.step]), '② a tail whose write, sync or name the disk refuses: the buffer STAYS (the only whole copy of the last words), nothing half written is left, the record of the end says the code', n);
  ok(nx.every((l) => !l.buf && l.tails === 0), '② RED (the buffer not kept): neither the buffer nor a tail — the last words are gone', nx);
}

console.log('\n— ③ the week\'s sweep: once an hour a hub, one walk at a time');
{
  const sweep = async (tag, mod, gapMs, together = false) => {
    const h = hub(tag, 0, { mod, gapMs }), readdir = fs.promises.readdir; let walks = 0;
    const plant = (n) => { const f = path.join(h.tombs, `sess-old-${n}.tail`), at = new Date(Date.now() - 8 * DAY_MS); fs.writeFileSync(f, 'old'); fs.utimesSync(f, at, at); return () => there(f); };
    // `together`: the first walk stands until both conversations' files are gone, so the second end asks while it is under way
    const both = () => !there(h.root, 'buffers', 'sess-a.buf') && !there(h.root, 'buffers', 'sess-b.buf');
    fs.promises.readdir = async function (d, ...x) { if (String(d) === h.tombs) { walks++; if (together) { await until(both, 3000); await sleep(50); } } return readdir.call(this, d, ...x); };
    const one = async (id, old) => { end(h, id); await until(() => !there(h.root, 'buffers', `${id}.buf`) && !old(), 1500); };
    try {
      const o1 = plant(1);
      if (together) { end(h, 'sess-a'); end(h, 'sess-b'); await until(() => !o1() && both(), 3000); await sleep(100); return { walks, first: o1() }; }
      await one('sess-a', o1); const o2 = plant(2); end(h, 'sess-b'); await until(() => !there(h.root, 'buffers', 'sess-b.buf'), 3000); await until(() => !o2(), gapMs === null && mod === SS ? 400 : 3000);
      return { walks, first: o1(), second: o2() };
    } finally { fs.promises.readdir = readdir; }
  };
  const r = await sweep('hour', SS, null), n = await sweep('hour-each', SS, 0), t = await sweep('hour-together', SS, 0, true);
  const x = await sweep('hour-red', ssCopy('  if (tombSweep || performance.now() - tombsSweptAt < tombSweepEvery) return', '  if (tombSweep) return', 'every-end'), null);
  ok(r.walks === 1 && !r.first && r.second, '③ a hub\'s first end takes the tombs older than a week; its next end within the hour looks at none (an old one stands till then)', r);
  ok(n.walks === 2 && !n.first && !n.second, '③ CONTROL (no gap between two sweeps): each end walks, both old ones go', n);
  ok(t.walks === 1 && !t.first, '③ an end while a walk is under way joins it: one walk', t);
  const tx = await sweep('hour-together-red', ssCopy('  if (tombSweep || performance.now() - tombsSweptAt < tombSweepEvery) return', '  if (performance.now() - tombsSweptAt < tombSweepEvery) return', 'walks-beside'), 0, true);
  ok(tx.walks === 2, '③ RED (the walk under way not asked): two walks beside each other', tx);
  ok(x.walks === 2 && !x.second, '③ RED (the hour not kept): every end walks the whole folder again', x);
}

const leftWords = (h, id) => h.notices.filter((n) => n.key === `end-left:${id}`);   // what the person was told of a file the disk kept
console.log('\n— ④ a person ends a conversation: the page is told when its socket\'s file and its record are gone, and nothing of it is done on the loop');
{
  const press = async (tag, { mod, ws } = {}) => {
    const h = hub(tag, 0, { mod }), d = doorOf(h, ws), c = conv(h, { pooled: true, cfg: true }), back = quietly(h), files = () => ({ link: there(c.link), cfg: there(c.cfg), buf: there(h.root, 'buffers', `${c.id}.buf`) });
    try {
      const calls = watched(true); d.press(c.id); await until(() => d.told(c.id), 5000); await until(() => { const f = files(); return !f.link && !f.cfg && !f.buf; }, 3000); watched(null);
      return { told: d.told(c.id), acts: actsOf(calls), all: calls.length, exited: d.all(c.id, 'exited').length, files: files(), words: leftWords(h, c.id).length };
    } finally { watched(null); back(); }
  };
  const one = (r, name) => r.acts.length === 1 && r.acts[0].k === 'unlinkSync' && r.acts[0].p.includes(name);
  const r = await press('press'), x = await press('press-red', { mod: ssCopy(...ON_LOOP, 'record-on-loop') }), l = await press('press-link-red', { ws: wsCopy([LINK_ON_LOOP], 'link-on-loop') });
  const g = await press('press-cfg-red', { ws: wsCopy([['if (cfgF) removeOffLoop(cfgF, `${data.sessionId}: its attach config`);', 'if (cfgF) try { fs.unlinkSync(cfgF); } catch { }']], 'config-on-loop') });
  ok(!!r.told && r.told.m.ok === true && !r.told.sock && !r.told.record && r.exited === 1 && r.words === 0, '④ «ended» is said once, when both files are gone; nothing is told of a file left', r);
  ok(!r.files.link && !r.files.cfg && !r.files.buf, '④ the pooled conversation\'s own link, its attach config and its wrapper\'s files are gone too', r.files);
  ok(r.acts.length === 0, `④ …and the loop itself removed, renamed, wrote and made nothing in the data folder (${r.all} synchronous looks in all)`, r.acts);
  ok(one(x, 'meta'), '④ RED (the record removed on the loop, as the release did): one removal on it', x.acts);
  ok(one(l, 'pool-links'), '④ RED (the link removed on the loop, as the release did): one removal on it', l.acts);
  ok(one(g, 'agentd'), '④ RED (the attach config removed on the loop, as the release did): one removal on it', g.acts);

  // THE WRAPPER's FILES ONE AFTER ANOTHER: side by side they took every thread of the process's shared pool on a disk that stands
  const beside = async (mod, tag) => {
    const dir = path.join(D, tag), rm = fs.promises.rm; let now = 0, most = 0, done = 0; fs.mkdirSync(dir, { recursive: true });
    for (const k of WFmod.WRAPPER_FILE_KINDS) fs.writeFileSync(path.join(dir, `sess-w.${k}`), 'x');
    fs.promises.rm = async function (...a) { if (path.dirname(String(a[0])) !== dir) return rm.apply(this, a);   // an end of a scene before may still be taking its own files away
      most = Math.max(most, ++now); await sleep(5); try { return await rm.apply(this, a); } finally { now--; done++; } };
    try { mod.removeWrapperFiles(dir, 'sess-w'); await until(() => done === WFmod.WRAPPER_FILE_KINDS.length, 3000); return { most, done, left: fs.readdirSync(dir).length }; } finally { fs.promises.rm = rm; }
  };
  const b = await beside(WFmod, 'one-by-one'), bx = await beside(require(wfCopy([['    await fs.promises.rm(f,', '    fs.promises.rm(f,']], 'side-by-side')), 'side-by-side');
  ok(b.most === 1 && b.done === WFmod.WRAPPER_FILE_KINDS.length && b.left === 0, `④ the wrapper's ${b.done} kinds of file go one after another`, b);
  ok(bx.most === bx.done && bx.left === 0, '④ RED (none waited for): all of them at once', bx);

  // A HUB WHOSE WRITER HAS NO THREAD: the socket's file still goes before the record — also at the moment its thread dies, when the writer answers
  // the removal that thread had in its hands (the first asked) LAST. `backwards` is that order by itself, whatever the writer's own becomes
  const backwards = () => { const asks = []; return { removeAfter: () => new Promise((r) => { asks.push(r); if (asks.length === 2) setImmediate(() => { const none = { removed: false, why: 'no writer thread' }; asks[1](none); setImmediate(() => asks[0](none)); }); }), stop() { } }; };
  const order = (mod, tag, goneIn, W = threadless(tag)) => withWriter(W, async () => {
    const at = (n) => path.join(D, `${tag}-${n}`), unlink = fs.promises.unlink; let begun = false, open = null; const gate = new Promise((r) => { open = r; });
    for (const n of ['sock', 'record']) fs.writeFileSync(at(n), 'x');
    fs.promises.unlink = async function (f, ...x) { if (f === at('sock')) { begun = true; await gate; } return unlink.call(this, f, ...x); };
    try {
      const both = [mod.removeOffLoop(at('sock'), 'a socket\'s file'), mod.removeOffLoop(at('record'), 'a record')];
      await until(() => begun, 5000); await until(() => !there(at('record')), goneIn);
      const mid = { begun, sock: there(at('sock')), record: there(at('record')) }; open();
      return { mid, answers: (await Promise.all(both)).map((a) => a.removed), after: { sock: there(at('sock')), record: there(at('record')) } };
    } finally { open(); fs.promises.unlink = unlink; }
  });
  const o = await order(WFmod, 'no-thread', 120), o2 = await order(WFmod, 'no-thread-back', 120, backwards()), LANE = 'before.then(() => fs.promises.unlink(file)).then(';
  const ox = await order(require(wfCopy([[LANE, 'fs.promises.unlink(file).then(']], 'no-lane')), 'no-thread-red', 3000);
  const oy = await order(require(wfCopy([[LANE, '(ownLane = ownLane.then(() => fs.promises.unlink(file))).then('], ['  ownLane = before.then(() => mine);\n', '']], 'lane-by-answers')), 'no-thread-back-red', 3000, backwards());
  const kept = (x) => x.mid.begun && x.mid.sock && x.mid.record && x.answers.every((a) => a === true) && !x.after.sock && !x.after.record;
  ok(kept(o) && kept(o2), '④ a writer with no thread: the record waits for the socket\'s file, then both are gone — also when the writer answers the later one first', [o, o2]);
  ok(ox.mid.begun && ox.mid.sock && !ox.mid.record, '④ RED (each its own unlink): the record gone while the socket\'s file stands', ox);
  ok(oy.mid.sock && !oy.mid.record, '④ RED (one lane, but in the order of the ANSWERS): the record gone while the socket\'s file stands', oy);
}

console.log('\n— ④b the hub ends one that spends on by use behind its stop (src/server/team-pay.js): the same teardown, and the words of the conversation stand');
{
  const h = hub('by-use'), d = doorOf(h), c = conv(h, { pooled: true, cfg: true }), back = quietly(h), dir = path.join(process.env.HOME, '.claude', 'projects', '-made-up'), words = path.join(dir, 'c-by-use.jsonl'), text = `${JSON.stringify({ type: 'user', message: { content: 'the harbour' } })}\n${JSON.stringify({ type: 'assistant', message: { content: 'half of it is done' } })}\n`;
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(words, text); const wiring = fs.readFileSync(new URL('../src/server/mounts-plugins-wiring.js', import.meta.url), 'utf8');
  let r; try { r = await d.ops.endConversation({ sessionId: c.id, webuiId: c.id }, { kind: 'team', team: 'T-1', title: 'Harbour', sessionKey: null, name: 'VibeSpace' }); await until(() => !there(c.record) && !there(c.sockFile), 5000); } finally { back(); }
  ok(r.ok === true && !activeSessions.has(c.id) && !there(c.record) && !there(c.sockFile), '④b it is ended: its run, its socket\'s file and its live record are gone', r);
  ok(fs.readFileSync(words, 'utf8') === text, '④b …and what was said in it stands, to the byte: a Resume begins from there (test-conversation-resume ①b)');
  ok(/end: \(id, T\) => require\('\.\/conversation-ops\.js'\)\.endConversation\(\{ sessionId: id, webuiId: id \}, \{ kind: 'team', team: T, title: [^\n]*?, sessionKey: null, name: 'VibeSpace' \}\)/.test(wiring), '④b this is the end that the money\'s keeper is wired to');
}

console.log('\n— ⑦ an end that waits carries the mark: its own terminal\'s exit starts no second teardown, a second press joins it');
{
  const own = (tag, ws) => withStand(tag, async (S) => {
    const h = hub(tag, 0), d = doorOf(h, ws), c = conv(h, { own: true }), back = quietly(h); S.holdUntil(`${c.sock}.json`);
    try {
      d.press(c.id); await until(() => c.exits > 0, 2000); await sleep(100); d.press(c.id); await sleep(100);
      const mid = { exits: c.exits, word: c.session._endState || null, told: d.all(c.id, 'killed').length, ending: d.all(c.id, 'session-ending').length, lists: h.lists };
      S.unhold(`${c.sock}.json`); await until(() => d.all(c.id, 'killed').length >= 2, 4000); await sleep(100);
      return { mid, answers: d.all(c.id, 'killed').map((x) => x.m.ok), exited: d.all(c.id, 'exited').length, tomb: there(h.tombs, `${c.id}.meta.json`), record: there(c.record) };
    } finally { back(); }
  });
  const r = await own('own'), x = await own('own-red', wsCopy([['        if (session._endState !== \'ending\') markEnding();   // by the word: a held terminal\'s promise is older than its word\n', '']], 'unmarked'));
  ok(r.mid.exits === 1 && r.mid.word === 'ending' && r.mid.told === 0 && r.answers.length === 2 && r.answers.every((a) => a === true) && r.exited === 1 && !r.tomb && !r.record, '⑦ a conversation with no socket (a pipe, a remote one\'s local half): one «exited», both presses answered the same when its record is gone', r);
  ok(r.mid.ending === 1 && r.mid.lists >= 1, '⑦ …its pages hear «ending» once and every list is sent again while it waits', r.mid);
  ok(x.exited > 1 || x.tomb || x.answers.includes(false), '⑦ RED (no mark): its terminal\'s own exit runs a second teardown meanwhile', x);

  // THE TWO FRAMES OF ONE PRESS on another machine's conversation: both wait on the one ask of its agent, both go on in the same turn
  const frames = async (tag, ws) => {
    const h = hub(tag, 0), d = doorOf(h, ws), c = conv(h, { far: true }), back = quietly(h);
    try {
      for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' });
      await until(() => d.all(c.id, 'killed').length >= 2, 5000); await until(() => d.far.clears > 0, 2000); await sleep(100);
      return { answers: d.all(c.id, 'killed').map((k) => k.m.ok), exited: d.all(c.id, 'exited').length, ending: d.all(c.id, 'session-ending').length, clears: d.far.clears, asks: d.far.asks };
    } finally { back(); }
  };
  const f = await frames('frames'), fx = await frames('frames-red', wsCopy([['        if (!heldSid && pre._ending && activeSessions.get(data.sessionId) === pre) return endSessionBody(', '        if (false) return endSessionBody(']], 'not-looked-again'));
  ok(f.answers.length === 2 && f.answers.every((a) => a === true) && f.exited === 1 && f.ending === 1 && f.clears === 1, '⑦ the second frame joins the first one\'s end: one «ending», one «exited», both answered, the other machine cleared once', f);
  ok(fx.exited === 2 && fx.clears === 2, '⑦ RED (the mark not looked at again after the ask): two teardowns side by side', fx);

  // A PAIRED MACHINE's HELD TERMINAL (B-fb3d) is marked BEFORE its machine is asked, by the very press that ends it: that press goes on past its own
  // mark, who joined at the ask is answered by the same promise, and its pages hear «ending» though the promise is older than the word
  const kept = async (tag, ws, more = {}, { ms = 5000, till = (d, c) => d.all(c.id, 'killed').length >= 2 } = {}) => {
    const h = hub(tag, 0), d = doorOf(h, ws), c = conv(h, { heldThere: true, ...more }), back = quietly(h);
    try {
      for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' });
      await until(() => till(d, c), ms); await sleep(100);
      return { answers: d.all(c.id, 'killed').map((k) => k.m.ok), exited: d.all(c.id, 'exited').length, ending: d.all(c.id, 'session-ending').length, asks: d.far.asks, row: activeSessions.has(c.id), record: there(c.record) };
    } finally { activeSessions.delete(c.id); back(); }
  };
  const whole = (k) => k.answers.length === 2 && k.answers.every((a) => a === true) && k.exited === 1 && k.ending === 1 && k.asks === 1 && !k.row && !k.record;
  const k1 = await kept('kept'), k2 = await kept('kept-own', undefined, { own: true });
  ok(whole(k1) && whole(k2), '⑦ a paired machine\'s held terminal, with its local half\'s socket and with none: its machine asked once, one «ending», one «exited», both frames answered, its row and its record gone', [k1, k2]);
  const kx = await kept('kept-red-self', wsCopy([['        if (!heldSid && pre._ending && ', '        if (pre._ending && ']], 'joins-itself'), {}, { ms: 500 });
  ok(kx.answers.length === 0 && kx.row && kx.record, '⑦ RED (a held terminal\'s press joins the mark it made itself): nobody is ever answered and the row stays', kx);
  const ky = await kept('kept-red-anew', wsCopy([['        if (!endSettle) {   // a held', '        if (true) {   // a held']], 'promise-anew'), {}, { till: (d, c) => !activeSessions.has(c.id) });   // until the end is through, however slow the machine
  ok(ky.answers.length < 2 && !ky.row, '⑦ RED (its promise made anew at the mark): the frame that joined at the ask is never answered', ky);
  const kz = await kept('kept-red-word', wsCopy([['        if (session._endState !== \'ending\') markEnding();', '        if (!session._ending) markEnding();']], 'by-the-promise'), { own: true });
  ok(kz.ending === 0 && kz.answers.length === 2, '⑦ RED (the word said by the promise): the pages of one with no socket never hear «ending»', kz);

  // IT IS ENDING BY ITSELF AS IT IS PRESSED (主开发 r16687 (c)): its terminal is gone and its teardown reads the wrapper's record again, half written;
  // both frames of a press come in that very turn, and the record is whole once the machine is asked. That teardown takes the row away meanwhile
  const saidOf = (h) => h.notices.map((n) => n.key.split(':')[0]).filter((k) => k.startsWith('kill-'));   // what the person was told, by its code
  const ending = async (tag, ws, ms = 5000, far = {}) => {
    const h = hub(tag, 0), d = doorOf(h, ws, { far: { ...far } }), c = conv(h, { heldThere: true, own: true }), back = quietly(h), side = path.join(h.root, 'buffers', `${c.id}.json`); let stood = null;
    d.far[far.unread ? 'owing' : 'gate'] = () => { stood = activeSessions.get(c.id) === c.session; fs.writeFileSync(side, JSON.stringify({ pid: noProcessPid(3), childExitCode: 0 })); return until(() => !activeSessions.has(c.id), 5000); };
    try {
      fs.writeFileSync(side, '{"pid":'); c.exit(); for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' });
      await until(() => d.all(c.id, 'killed').length > 0, 5000); await until(() => d.all(c.id, 'killed').length > 1, ms);
      return { stood, answers: d.all(c.id, 'killed').map((k) => [k.m.ok, k.m.reason]), exited: d.all(c.id, 'exited').length, said: saidOf(h), asks: d.far.asks, owed: d.far.owed, row: activeSessions.has(c.id) };
    } finally { activeSessions.delete(c.id); back(); }
  };
  const GONE = [false, 'not-found'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), formed = (e, asks = 1) => e.stood === true && e.exited === 1 && e.asks === asks && !e.row;
  const e1 = await ending('ending'), ex = await ending('ending-red', wsCopy([['    if (!session && askSettle) askSettle(', '    if (false) askSettle(']], 'nobody-settles'), 400);
  ok(formed(e1) && same(e1.answers, [GONE, GONE]), '⑦ a held terminal that is ending by itself as it is pressed: its own end takes the row while its machine is asked, and BOTH frames hear that it is no more', e1);
  ok(formed(ex) && same(ex.answers, [GONE]), '⑦ RED (the promise of that ask settled by nobody): the frame that joined it waits for good', ex);
  // …and that machine may refuse the very ask, say nothing, or not be known now (its end owed, or no room to write that): what was not done is said to
  // the person as ever, and nobody is told that the conversation stands. A chat there (nothing is marked while its agent is asked) neither
  const chatGone = async (tag, ws, answer = { ok: false, why: 'unprovable' }) => {
    const h = hub(tag, 0), d = doorOf(h, ws, { far: { answer } }), c = conv(h, { far: true }), back = quietly(h);
    d.far.gate = async () => { await sleep(20); activeSessions.delete(c.id); };   // the last thing its own teardown does to the row
    try { for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' }); await until(() => d.all(c.id, 'killed').length > 1, 5000); return { answers: d.all(c.id, 'killed').map((k) => [k.m.ok, k.m.reason]), said: saidOf(h), asks: d.far.asks }; } finally { activeSessions.delete(c.id); back(); }
  };
  const REFUSING = [{ answer: { answer: 'NOBIRTH', pid: noProcessPid(5) } }, { answer: null, owe: false }, { unread: true, owe: false }], OWED = [{ answer: null }, { unread: true }];
  const each = async (tag, ws, fars) => { const out = []; for (const [i, far] of fars.entries()) out.push(await ending(`${tag}-${i}`, ws, 5000, far)); return out; }, shaped = (list, fars) => list.every((e, i) => formed(e, fars[i].unread ? 0 : 1));
  const g1 = await each('over', undefined, REFUSING), gc = await chatGone('over-chat'), STANDS = wsCopy([["reason: rowGone() ? 'not-found' : 'not-confirmed'", "reason: 'not-confirmed'"], ["reason: rowGone() ? 'not-found' : ans.why", 'reason: ans.why']], 'it-stands'), gx = await each('over-red', STANDS, REFUSING), gy = await chatGone('over-red-chat', STANDS);
  const NOBIRTH = ['kill-no-birth'], UNSURE = ['kill-unconfirmed'], twice = (why) => [[false, why], [false, why]];
  ok(shaped(g1, REFUSING) && gc.asks === 1 && [...g1, gc].every((e) => same(e.answers, [GONE, GONE])) && same([...g1, gc].map((e) => e.said), [NOBIRTH, UNSURE, UNSURE, NOBIRTH]), '⑦ …and where its machine refuses that ask, or it cannot even be written that its end is owed (a chat that went while its agent refused too): both frames hear that it is no more, and the person hears once what was not done there', [...g1, gc]);
  ok(shaped(gx, REFUSING) && gy.asks === 1 && same([...gx, gy].map((e) => e.answers), ['no-birth', 'not-confirmed', 'not-confirmed', 'no-birth'].map(twice)), '⑦ RED (the row not looked at again): a refusal is told of a conversation that is gone', [...gx, gy]);
  const o1 = await each('owed', undefined, OWED), ox = await each('owed-red', wsCopy([['{ unsure = true; if (rowGone()) notifyKillUnconfirmed(', '{ unsure = true; if (false) notifyKillUnconfirmed(']], 'unsaid'), OWED);
  ok(shaped(o1, OWED) && o1.every((e) => same(e.answers, [GONE, GONE]) && same(e.said, UNSURE) && e.owed === 1) && same(e1.said, []), '⑦ …and where its end there is owed: the person hears once that it is not confirmed (of one its machine ended: nothing)', [o1, e1.said]);
  ok(shaped(ox, OWED) && ox.every((e) => same(e.answers, [GONE, GONE]) && same(e.said, [])), '⑦ RED (nothing said where no row is left): that its program may still run there is told to nobody', ox);
  // a chat's end is never owed: its link lost, or no answer in time; an agent that never answers a stop (an older one) is no doubt, as ever
  const SILENT = [null, { ok: null, why: 'no-answer' }, { ok: null }], chats = async (tag, ws) => { const out = []; for (const [i, answer] of SILENT.entries()) out.push(await chatGone(`${tag}-${i}`, ws, answer)); return out; };
  const SAYS = 'if (rowGone() && asker) notifyKillUnconfirmed(where, ', c1 = await chats('silent'), cx = await chats('silent-red', wsCopy([[SAYS, 'if (false) notifyKillUnconfirmed(where, ']], 'chat-unsaid')), cy = await chats('silent-red-twice', wsCopy([[SAYS, 'if (rowGone()) notifyKillUnconfirmed(where, ']], 'chat-by-each'));
  const chatSaid = (list, said) => list.every((e) => e.asks === 1 && same(e.answers, [GONE, GONE])) && same(list.map((e) => e.said), said);
  ok(chatSaid(c1, [UNSURE, UNSURE, []]), '⑦ …a chat there that went while its agent gave no answer: the person hears once that its end is not confirmed', c1);
  ok(chatSaid(cx, [[], [], []]) && chatSaid(cy, [[...UNSURE, ...UNSURE], [...UNSURE, ...UNSURE], []]), '⑦ RED (not said where no row is left; said by each frame of a press): nobody hears it, or twice', [cx, cy]);

  // AN END ITS MACHINE REFUSES (主开发 r16687 (d)), a held terminal's and a chat's there: the conversation stands, and who asked hears that, by its name
  const no = noProcessPid(5), REFUSES = [['no_birth', { heldThere: true }, { answer: { answer: 'NOBIRTH', pid: no } }], ['not_read', { heldThere: true }, { answer: { answer: 'UNREAD', pid: no } }], ['not_confirmed', { heldThere: true }, { answer: null, owe: false }],
    ['no_birth', { far: true }, { answer: { ok: false, why: 'unprovable' } }], ['not_read', { far: true }, { answer: { ok: false, why: 'unread' } }]];
  const refusedTo = async (tag, by, ws) => {
    const out = [];
    for (const [i, [, kind, far]] of REFUSES.entries()) {
      const h = hub(`${tag}-${i}`, 0), d = doorOf(h, ws, { far: { ...far } }), c = conv(h, kind), back = quietly(h);
      try { const r = await d.ops.endConversation({ webuiId: c.id, sessionId: c.id }, by); out.push([(r && r.code) || null, !!r && r.ok === false && /may still run/.test(r.why || ''), activeSessions.get(c.id) === c.session && !c.session._ending]); } finally { activeSessions.delete(c.id); back(); }
    }
    return out;
  };
  const opsRed = (edit, tag) => wsCopy([["const ConversationOps = require('./server/conversation-ops.js');", `const ConversationOps = require(${JSON.stringify(opsCopy([edit], tag))});`]], `${tag}-ws`), named = REFUSES.map(([code]) => [code, true, true]);
  const KEY = { kind: 'automation', key: 'k-made-up' }, a1 = await refusedTo('key', KEY), ax = await refusedTo('key-red', KEY, opsRed([' : endRefusedOf(a, hit.id) || ', ' : '], 'unnamed'));
  ok(same(a1, named), '⑦ an end the machine refuses (no birth on record, not read, not confirmed and not to be written as owed) is told to an automation key by that name; the row stands', a1);
  ok(same(ax, REFUSES.map(() => ['not_found', false, true])), '⑦ RED (not named): «no live conversation by that id» of one that is there', ax);
  // …and to a person's press on a For-you proposal (主开发 r16690): its card reads the answer (scripts/test-end-proposal.mjs), and no answer reads as ended
  const PRESS = { kind: 'human', proposedBy: { key: 'claude:p0p0', name: 'Manager' } }, p1 = await refusedTo('press', PRESS), px = await refusedTo('press-red', PRESS, opsRed(['    return refused || r;', '    return r;'], 'unread'));
  ok(same(p1, named), '⑦ …and to the press of a For-you proposal, by the same name', p1);
  ok(same(px, REFUSES.map(() => [null, false, true])), '⑦ RED (the refusal not read): the press hears nothing of it, which its card counts as ended', px);
  const statuses = (mod) => REFUSES.map(([code]) => require(mod).CODES[code] || null);   // the door's own table (src/routes/automation.js): a code it does not hold is a 400, «the call is wrong»
  ok(statuses(KEYS).every((s) => s === 409), '⑦ the automation door answers each of these names as a conflict (409)', statuses(KEYS));
  const sx = statuses(keysCopy([['  no_birth: 409, not_read: 409, not_confirmed: 409,\n', '']], 'no-status')); ok(sx.every((s) => s === null), '⑦ RED (the names not in the door\'s table): none has a status of its own', sx);
}

console.log('\n— ⑨ a removal the disk refuses: the conversation is ended and the person is told what may come back');
{
  const BOTH = (S, c) => { S.failOn(c.sock, true); S.failOn(`${c.sock}.json`, true); }, RECORD = (S, c) => S.failOn(`${c.sock}.json`, true), FOLDER = (S, c) => { fs.rmSync(c.sockFile); fs.mkdirSync(c.sockFile); };   // the last, asked of the real thread (`workerPath: null`): the store writer answers a phrase of its own, no code of the disk
  const kept = (tag, { ws, refuse = BOTH, red = false, ...opts } = {}) => withStand(tag, async (S) => {
    const h = hub(tag, 0), d = doorOf(h, ws), c = conv(h), back = quietly(h); refuse(S, c);
    try {
      d.press(c.id); await until(() => d.told(c.id), 5000); await until(() => d.all(c.id, 'exited').length > 0, 5000); await until(() => leftWords(h, c.id).length > 0, red ? 300 : 3000);
      return Object.defineProperty({ name: c.name, told: d.told(c.id).m.ok, files: { sock: there(c.sockFile), record: there(c.record) }, words: leftWords(h, c.id) }, 'h', { value: h });   // `h` is read, never printed
    } finally { back(); }
  }, opts);
  const text = (r) => r.words.map((w) => w.text).join(' | '), TELL = '      tellLeft(going, !!session.socketPath && !standing.length);\n', BACK = 'After a restart';
  const { h, ...r } = await kept('refuses'), lists = await start(h), x = await kept('refuses-red', { ws: wsCopy([[TELL, '']], 'not-told'), red: true });
  ok(r.told === true && r.files.sock && r.files.record && r.words.length === 1 && text(r).includes(r.name) && text(r).includes('(EIO)') && text(r).includes(BACK) && r.words[0].o.i18n.params.error === 'EIO', '⑨ «ended» is said, and once, by its name and the disk\'s own code, that a file was left', r);
  ok(lists.length === 1 && lists[0] === r.name, '⑨ …and what that word warns of is so: the next start lists the conversation as one a restart stopped', lists);
  ok(x.told === true && x.files.sock && x.words.length === 0, '⑨ RED (not told): only the journal knows', { told: x.told, files: x.files, words: x.words.length });
  // r16049 (a) + (b): a phrase of the store writer's own is never quoted to a person; the restart is named only where the socket's file stays
  const { h: h2, ...one } = await kept('refuses-record', { refuse: RECORD }), none = await start(h2), f = await kept('refuses-folder', { refuse: FOLDER, workerPath: null });
  ok(one.words.length === 1 && !one.files.sock && one.files.record && text(one).includes('(EIO)') && !text(one).includes(BACK) && none.length === 0, '⑨ the record alone refused: told, and nothing is said of a restart — the next start lists nothing', { one, none });
  ok(f.words.length === 1 && f.files.sock && text(f).includes('could not be removed') && text(f).includes(BACK) && !/[(]|folder/.test(text(f)) && f.words[0].o.i18n.params.error === '', '⑨ an answer that is no code of the disk is told in the product\'s own sentence', f);
  const q = await kept('refuses-folder-red', { refuse: FOLDER, workerPath: null, ws: wsCopy([['.filter((w) => /^E[A-Z0-9_]+$/.test(w))', '']], 'quoted') }), b = await kept('refuses-record-red', { refuse: RECORD, ws: wsCopy([['back = sockFirst && refused(rs[0])', 'back = true']], 'always-a-restart') });
  ok(text(q).includes('a folder is never removed') && text(b).includes(BACK), '⑨ RED (whatever was answered is quoted; the restart is always named): an English phrase stands in the sentence, and a restart that brings nothing back is warned of', [text(q), text(b)]);
  // THE LATER LOOK (an end whose process was not proven gone at first): what it then removes is told the same way
  const LATER = [['lookEveryMs: 5000,', 'lookEveryMs: 100,'], ['        return standing;\n      };\n', `        standing.push({ pid: ${noProcessPid(5)}, starttime: '1' }); return standing;\n      };\n`]];   // one number no process has: standing at the end, gone at the first look
  const l = await kept('refuses-later', { ws: wsCopy(LATER, 'later') }), lx = await kept('refuses-later-red', { ws: wsCopy([...LATER, ['              tellLeft(last, !!session.socketPath);\n', '']], 'later-not-told'), red: true });
  ok(l.told === false && l.words.length === 1 && text(l).includes('(EIO)') && text(l).includes(BACK) && lx.told === false && lx.files.sock && lx.words.length === 0, '⑨ …by the later look too, which removes them once all is gone; RED (not told there): only the journal knows', [l, { told: lx.told, words: lx.words.length }]);
}
cleared();
report();
