#!/usr/bin/env node
// test-channel-store-lines — B-574d «the channel store» (lane bl-accounts, 主开发 r15481 / r15483): THE MESSAGE LOG, THE SIDE LOG AND THE AUDIT
// LOG ARE WRITTEN OFF THE LOOP, AND THE ORDER THE LOOP'S ONE TURN GAVE FOR NOTHING IS A LINE OF WORK. FAST, in-process: real channel
// stores on scratch folders with their own store writers. Every scene is placed by ORDER (a file call held by the suite), never by a
// clock; each law has a copy of the store without it, red here:
//   ① A REWRITE IN EVERY GAP OF AN APPEND — the trim, an older page, a clear × the append waiting its turn, half written, written and not
//      learned yet, asked while the rewrite takes its new name: the message stands ONCE, in the file that stands (red, for each of the
//      three: a rewrite whose end does not stand in the line — the message is lost; and one whose start does not — it is torn in two).
//   ② A CLEAR AND AN APPEND THAT WAITS: the append asked first is written first and the clear takes its words; another copy of a cleared
//      message is a duplicate. Nothing a person cleared comes back (red: the clear reads the log before the waiting message is in it).
//   ③ A POLL AND A PUSH OF ONE MESSAGE, AND TWO PUSHES, at one moment: written once, by the one asked first, the other told «duplicate»
//      (red: no line — two lines of it); what is learned goes to the set that stands THEN (red: the message is stored a second time).
//   ④ AN ACCOUNT REMOVED: a write that still waits when the removal has ended its wait makes nothing — no file, no folder under the
//      removed account's name (reds: a write blind to the removal; one that leaves the folder it made). Control: the same write lands
//      when nothing was removed.
//   ⑤ NOT ONE FILE CALL OF A WRITE ON THE LOOP: an append, a reaction, an audit line (red: an append whose handle is synchronous).
//   ⑥ THE AUDIT LOG, ONE ORDER: a waited line stands in the file when it is answered; waited and not-waited lines stand in the acts' order;
//      a line not waited for, asked just before a stop, stands after it (a roll of the day under way included); a disk that takes none
//      is said once with the count, the lines owed are written when it takes them again, and a stop says what it could not write.
//   ⑦ A PUSHED EVENT WHOSE WRITE WAS REFUSED leaves no mark: the same event brought again is stored (red: the mark stays — «duplicate»,
//      the message in no log); brought again while the first is being written it hears what became of that one.
//   ⑧ A GROUP's LINE is counted once while it is being written (red: a count that takes it — one unread too many); a conversation that
//      ended is said so when its groups' lines are written (red: the ledger row first).
// Run: node scripts/test-channel-store-lines.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('channel-store-lines');
const S = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const MB = mutantCopies('channel-store-lines', REPO);
const copy = (edits, tag) => MB.load('src/channel-store.js', edits.reduce((s, [a, b, why]) => anchored(s, a, b, why), SRC), tag);
const T = Date.parse('2026-12-20T12:00:00Z'), DAY = 86400e3;
const quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } };
let seq = 0;
const open = (opts = {}, Smod = S) => { const dir = path.join(ROOT, `s${++seq}`), w = SW.create({ log: quiet }); return { dir, w, st: Smod.createChannelStore({ dir, log: quiet, now: () => T, writer: w, ...opts }) }; };
const shut = (o) => { try { o.st.close(); } catch { } try { o.w.stop(); } catch { } };
const A = 'acct-a', C = 'conv-1';
const logOf = (o, conv = C) => path.join(o.dir, 'msgs', A, `${conv}.ndjson`);
const rec = (i, at, extra = {}) => ({ vendorId: `m${String(i).padStart(6, '0')}`, at, text: `message ${i} tok${i}z`, author: { id: 'p1', name: 'P' }, ...extra });
const fill = async (o, n) => { const recs = Array.from({ length: n }, (_, i) => rec(i, T - (n - i) * 60e3)); await o.st.appendRecords(A, C, recs); return recs; };
const idOf = (l) => { try { return JSON.parse(l).vendorId; } catch { return null; } };   // a line torn in two is nobody's message
const linesOf = (o, conv = C) => { try { return fs.readFileSync(logOf(o, conv), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const count = (o, id, conv = C) => linesOf(o, conv).filter((l) => idOf(l) === id).length;
const gate = () => { let go; const p = new Promise((z) => { go = z; }); return { p, go, came: false }; };
/** loop turns until `f()` — a fact about to come, never a clock (the ceiling is a hang's) */
const turns = async (f, max = 200000) => { for (let i = 0; i < max; i++) { if (f()) return true; await new Promise((z) => setImmediate(z)); } return false; };
/** every handle `fs.promises.open` gives while `run` runs goes through `wrap(path, flags, handle)` first */
const withHandles = async (wrap, run) => {
  const O0 = fs.promises.open;
  fs.promises.open = async function (p, flags, ...a) { const h = await O0.call(this, p, flags, ...a); wrap(String(p), flags, h); return h; };
  try { return await run(); } finally { fs.promises.open = O0; }
};
/** the append's handle held: `half` — the first half of its bytes is in the file, the rest waits; `written` — all of them, its close waits */
const holdAppend = (h, how, g) => {
  if (how === 'half') { const w0 = h.write.bind(h); let once = false; h.write = async (buf, off, len, ...a) => { if (once || len < 2) return w0(buf, off, len, ...a); once = true; const n = Math.floor(len / 2); await w0(buf, off, n); g.came = true; await g.p; return { bytesWritten: n, buffer: buf }; }; }
  else { const c0 = h.close.bind(h); h.close = async () => { g.came = true; await g.p; return c0(); }; }
};

const END = ['          endLine = await holdLine(logLine, key);\n', '', 'the rewrite\'s end stands in no line'];
const START = ['await inLine(logLine, key, async () => { src = await fs.promises.open(fp, \'r\'); st0 = await src.stat(); });', 'src = await fs.promises.open(fp, \'r\'); st0 = await src.stat();', 'the rewrite\'s start stands in no line'];
const NOEND = copy([END], 'no-end'), NOSTART = copy([START], 'no-start');

// the three rewrites of a log of 40 messages, each with what it must leave
const REWRITES = {
  'the trim': { run: (o) => o.st.trimAsync(A, C, { days: 9999, maxRecords: 30, floorDays: 0 }), kept: 30, right: (r) => r.removed === 10 },
  'an older page': { run: (o) => o.st.prependRecordsAsync(A, C, [rec(900001, T - 40 * DAY), rec(900002, T - 41 * DAY)]), kept: 42, right: (r) => r.appended === 2 },
  'a clear': { run: (o) => o.st.rewriteRecordsAsync(A, C, ['m000035'], (r) => ({ ...r, text: 'CLEARED' })), kept: 40, right: (r) => r.changed.length === 1, after: (o) => !fs.readFileSync(logOf(o), 'utf8').includes('tok35z') && count(o, 'm000035') === 1 },
};
const GAPS = ['waiting its turn', 'half written', 'written, not learned', 'asked as the new name is taken'];

console.log('① a rewrite in every gap of an append: the message stands once, in the file that stands');
{
  /** the rewrite is held after its first window (it has read the log as it stood), the append is brought to its gap, then the rewrite goes on
   *  to its end. `renames`: a copy whose end stands in no line — the append is let go only once the new name is there (the order that loses) */
  const scene = async (Smod, kind, gap, { renames = false } = {}) => {
    const rHeld = gate(), app = gate(), synced = gate(), N = rec(700001, T), P = rec(700000, T - 1000);
    let armed = false, asked = null, first = null, handles = 0;
    const o = open({ rewritePause: async ({ phase, window }) => { if (armed && !rHeld.came && phase === 'rewrite' && window === 1) { rHeld.came = true; await rHeld.p; } } }, Smod);
    await fill(o, 40);
    const file = logOf(o), ino0 = fs.statSync(file).ino, late = gap === GAPS[3];
    const ask = () => { asked = o.st.appendRecords(A, C, [N]); };
    const wrap = (p, flags, h) => {
      if (p === file && flags === 'a+' && ++handles === 1 && !late) holdAppend(h, gap === GAPS[2] ? 'written' : 'half', app);
      if (flags === 'wx' && p.startsWith(`${file}.tmp-`)) {
        const s0 = h.sync.bind(h), c0 = h.close.bind(h);
        h.sync = async () => { await s0(); setImmediate(() => { synced.came = true; }); };   // one turn later the rewrite has asked for the line (or, without one, gone on)
        if (late) h.close = async () => { if (!asked) ask(); return c0(); };
      }
    };
    const out = await withHandles(wrap, async () => {
      armed = true;
      const rw = REWRITES[kind].run(o).then((r) => r, (e) => ({ threw: String((e && e.code) || e) }));
      const placed = await turns(() => rHeld.came);
      if (gap === GAPS[0]) { first = o.st.appendRecords(A, C, [P]); await turns(() => app.came); }   // another message half written: ours waits behind it
      if (!late) { ask(); await turns(() => app.came); }
      rHeld.go();
      const end = await turns(() => synced.came);
      const moved = renames ? await turns(() => fs.statSync(file).ino !== ino0) : fs.statSync(file).ino !== ino0;
      app.go();
      const r = await rw; await turns(() => asked !== null); const w = await asked; if (first) await first;
      return { placed, end, moved, r, appended: w.appended };
    });
    out.once = count(o, N.vendorId); out.other = first ? count(o, P.vendorId) : 1; out.torn = linesOf(o).filter((l) => idOf(l) === null).length;
    out.newFile = fs.statSync(file).ino !== ino0; out.lines = linesOf(o).length; out.right = !out.r.threw && REWRITES[kind].right(out.r) && (!REWRITES[kind].after || REWRITES[kind].after(o));
    const again = await o.st.appendRecords(A, C, [N]); out.again = again.duplicates === 1 && count(o, N.vendorId) === out.once;
    shut(o);
    return out;
  };
  for (const kind of Object.keys(REWRITES)) for (const gap of GAPS) {
    const g = await scene(S, kind, gap), want = REWRITES[kind].kept + (gap === GAPS[0] ? 2 : 1);
    ok(g.placed && g.end && (gap === GAPS[3] || !g.moved) && g.newFile && g.right && g.appended === 1 && g.once === 1 && g.other === 1 && g.torn === 0 && g.lines === want && g.again,
      `① ${kind}, the append ${gap}: ${g.once} line of the message in the new file, ${g.lines} lines in all${gap === GAPS[3] ? '' : ', the new name taken only after the append had landed'}; the same message again is a duplicate`, g);
  }
  for (const kind of Object.keys(REWRITES)) {
    const r = await scene(NOEND, kind, GAPS[1], { renames: true });
    ok(r.placed && r.moved && r.once === 0 && r.torn === 1, `RED CONTROL (${kind} takes its new name while a message is being written): the message is LOST — its first half in the new file, the rest in the file nobody reads (${r.once} whole line of it)`, r);
  }
  /** the rewrite asked while the append is half written: its start reads the log's size in the middle of a line */
  const startScene = async (Smod, kind, { reads = false } = {}) => {
    const app = gate(), N = rec(700011, T), o = open({}, Smod); await fill(o, 40);
    const file = logOf(o); let handles = 0, stated = false;
    const out = await withHandles((p, flags, h) => {
      if (p === file && flags === 'a+' && ++handles === 1) holdAppend(h, 'half', app);
      if (p === file && flags === 'r') { const s0 = h.stat.bind(h); h.stat = async (...a) => { const s = await s0(...a); stated = true; return s; }; }
    }, async () => {
      const a = o.st.appendRecords(A, C, [N]); const half = await turns(() => app.came);
      const rw = REWRITES[kind].run(o); if (reads) await turns(() => stated); else await turns(() => false, 50);
      app.go(); const r = await rw; await a;
      return { half, r };
    });
    out.once = count(o, N.vendorId); out.torn = linesOf(o).filter((l) => idOf(l) === null).length;
    shut(o); return out;
  };
  const s = await startScene(S, 'a clear'), sr = await startScene(NOSTART, 'a clear', { reads: true });
  ok(s.half && s.once === 1 && s.torn === 0, `① a rewrite asked while a message is half written waits for it: ${s.once} line of it, none torn`, s);
  ok(sr.half && sr.once === 0 && sr.torn > 0, `RED CONTROL (the rewrite's start stands in no line): the size it carries ends inside the message — torn in two (${sr.torn} lines nobody can read)`, sr);
}

console.log('② a clear and an append that waits: the one asked first stands first, and nothing a person cleared comes back');
{
  const X = 'm000020';
  /** a write of another message is held; behind it wait a NEW message, a second copy of a stored one, then the clear of both */
  const scene = async (Smod, { clearFirst = false } = {}) => {
    let handles = 0, read = false;
    const app = gate(), o = open({ rewritePause: async ({ phase }) => { if (phase === 'rewrite') read = true; } }, Smod), N = rec(700021, T); await fill(o, 40);
    const file = logOf(o);
    const out = await withHandles((p, flags, h) => { if (p === file && flags === 'a+' && ++handles === 1) holdAppend(h, 'half', app); }, async () => {
      const a = o.st.appendRecords(A, C, [rec(700020, T - 1000)]); await turns(() => app.came);
      const b = o.st.appendRecords(A, C, [N, { ...rec(20, T), text: 'the words of 20 again tok20z' }]);
      const c = o.st.rewriteRecordsAsync(A, C, [N.vendorId, X], (r) => ({ ...r, text: 'CLEARED' }));
      if (clearFirst) await turns(() => read);   // the copy: its clear has read the log before the message is in it
      app.go(); await a;
      return { w: await b, c: await c };
    });
    const again = await o.st.appendRecords(A, C, [N, rec(20, T)]);
    const t = fs.readFileSync(file, 'utf8');
    Object.assign(out, { again: again.duplicates, n: count(o, N.vendorId), x: count(o, X), words: ['tok700021z', 'tok20z'].filter((k) => t.includes(k)) });
    shut(o); return out;
  };
  const g = await scene(S);
  ok(g.w.appended === 1 && g.w.duplicates === 1 && g.c.changed.length === 2 && g.n === 1 && g.x === 1 && g.words.length === 0 && g.again === 2,
    '② asked in this order — a new message with a second copy of a stored one, then the clear of both: the message is written, the clear takes the words of both, each stands on one line; the same two offered again are duplicates, no word of them in the log', g);
  const r = await scene(NOSTART, { clearFirst: true });
  ok(r.words.includes('tok700021z'), 'RED CONTROL (the clear\'s start stands in no line): it read the log before the waiting message was in it — the words a person cleared stand in the log', r);
}

console.log('③ one message brought twice at one moment is written once, and each road is told the truth');
{
  const twice = async (Smod, a, b) => {
    const o = open({}, Smod), X = rec(700031, T); await fill(o, 5);
    const [p, q] = await Promise.all([o.st.appendRecords(A, C, [X], a), o.st.appendRecords(A, C, [{ ...X, text: 'the other road\'s copy' }], b)]);
    const kept = linesOf(o).filter((l) => idOf(l) === X.vendorId), out = { first: [p.appended, p.duplicates], second: [q.appended, q.duplicates], n: kept.length, firstsWords: kept.length > 0 && kept[0].includes('tok700031z') };
    shut(o); return out;
  };
  const right = (r) => r.n === 1 && r.firstsWords && r.first.join() === '1,0' && r.second.join() === '0,1';
  const pp = await twice(S, { poll: true }, {}), two = await twice(S, {}, {});
  ok(right(pp), '③ a poll and a push of one message: the one asked first wrote it, the other is told «duplicate»; one line', pp);
  ok(right(two), '③ two pushes of one message: the same', two);
  const NOLINE = copy([['    return inLine(logLine, `${adapterId}/${convId}`, () => appendInLine(adapterId, convId, records, list, { poll, gone }));', '    return appendInLine(adapterId, convId, records, list, { poll, gone });', 'an append in no line']], 'no-line');
  const r = await twice(NOLINE, { poll: true }, {});
  ok(r.n === 2, `RED CONTROL (appends in no line): both judged before either had learned — ${r.n} lines of one message, each road told it wrote it`, r);
  // the set let go and built again by a reader WHILE the message is written: what the write learns goes to the set that stands then
  const learns = async (Smod) => {
    const o = open({ dedupSetsBytes: 1 }, Smod), app = gate(), X = rec(700041, T); await fill(o, 5); let handles = 0;
    const file = logOf(o);
    const out = await withHandles((p, flags, h) => { if (p === file && flags === 'a+' && ++handles === 1) { const w0 = h.write.bind(h); h.write = async (...a) => { app.came = true; await app.p; return w0(...a); }; } }, async () => {
      const a = o.st.appendRecords(A, C, [X]); await turns(() => app.came);
      await o.st.appendRecords(A, 'conv-2', [rec(1, T)]);              // another conversation's use lets this one's set go (the ceiling is one byte)
      const page = await o.st.prependRecordsAsync(A, C, [rec(3, T)]);  // an older page of what is stored: its judging builds the set again, from the log as it stands
      app.go(); await a;
      return { page: page.duplicates };
    });
    const w = await o.st.appendRecords(A, C, [X]);
    Object.assign(out, { again: w.duplicates, n: count(o, X.vendorId) });
    shut(o); return out;
  };
  const l = await learns(S);
  ok(l.page === 1 && l.again === 1 && l.n === 1, '③ the known ids let go and read again while a message is being written: the set that stands then learns it — offered again it is a duplicate, one line', l);
  const lr = await learns(copy([['    { const cur = dedup.get(`${adapterId}/${convId}`); if (cur && cur !== set) for (const r of fresh) rememberVendorId(cur, r.vendorId); }\n', '', 'learned by the set it was judged against alone']], 'no-learn'));
  ok(lr.page === 1 && lr.again === 0 && lr.n === 2, `RED CONTROL (learned by the set it was judged against alone): the set that stands does not know it — offered again it is stored a second time (${lr.n} lines)`, lr);
}

console.log('④ an account removed: a write that still waits when the removal has ended its wait makes nothing');
{
  const WAIT = ['for (let k = 0; k < 600 && (flying() || lineOf(adapterId)); k++)', 'for (let k = 0; k < 2 && (flying() || lineOf(adapterId)); k++)', 'the removal\'s thirty seconds, two of its steps'];
  const under = (o) => { const out = []; const walk = (d) => { let ns = []; try { ns = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const n of ns) { const p = path.join(d, n.name); if (n.name === A || p.includes(`/${A}/`)) out.push(path.relative(o.dir, p)); if (n.isDirectory()) walk(p); } }; walk(o.dir); return out; };
  /** the making of the messages' folder and, below it, of the reactions' is held; a second message waits behind the first; the account leaves (or not) meanwhile */
  const scene = async (edits, tag, { remove = true } = {}) => {
    const Smod = copy([WAIT, ...edits], tag), o = open({}, Smod), app = gate(), dirOf = path.dirname(logOf(o)), M0 = fs.promises.mkdir; let held = 0;
    fs.promises.mkdir = async function (p, ...a) { if (held < 2 && `${p}/`.startsWith(`${dirOf}/`)) { held++; await app.p; } return M0.call(this, p, ...a); };
    const out = {};
    try {
      const a = o.st.appendRecords(A, C, [rec(1, T)]), b = o.st.appendRecords(A, C, [rec(2, T)]), c = o.st.appendSide(A, C, [{ k: 'rx', msg: 'm000001', at: T, form: 'delta', op: 'add', key: 'ok', actor: { id: 'p1', name: '' }, src: 'event', rid: 'r1' }]);
      out.held = await turns(() => held === 2);
      if (remove) { const p = await o.st.purgeAccount(A); out.done = p.done; out.at = under(o); }
      app.go();
      const [x, y, z] = await Promise.all([a, b, c]);
      Object.assign(out, { appended: x.appended + y.appended, side: z.appended, gone: x.gone === true && y.gone === true && z.gone === true, left: under(o) });
    } finally { fs.promises.mkdir = M0; app.go(); }
    shut(o); return out;
  };
  const g = await scene([], 'removed');
  ok(g.held && g.done === true && g.at.length === 0 && g.gone && g.appended === 0 && g.side === 0 && g.left.length === 0,
    '④ two messages and a reaction still waiting when the removal has waited its time: each is told the account is gone, and no file and no folder stands under its name', g);
  const keep = await scene([], 'not-removed', { remove: false });
  ok(keep.held && keep.appended === 2 && keep.side === 1 && keep.left.length >= 2, '④ CONTROL: the same three writes, nothing removed — both messages and the reaction are on the disk', keep);
  const blind = await scene([['return () => goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep; }', 'return () => false; }', 'a write blind to the removal']], 'blind');
  ok(blind.left.some((p) => p.endsWith('.ndjson')), `RED CONTROL (a write blind to the removal): a file stands under the removed account's name (${blind.left.join(', ')})`, blind);
  const leaves = await scene([['    if (!gone()) return true;\n    await leaveNothing(adapterId, fp);\n    return false;\n  }\n\n', '    if (!gone()) return true;\n    return false;\n  }\n\n', 'the folder it made is left']], 'leaves');
  ok(leaves.left.length > 0, `RED CONTROL (what the late write made is left): the removed account's folder is back (${leaves.left.join(', ')})`, leaves);
}

console.log('⑤ not one file call of a write on the loop');
{
  /** every synchronous call on a path of the store that makes, opens to write, writes or renames, while `run` runs */
  const syncOf = async (o, run) => {
    const seen = [], fds = new Set(), was = {}, mine = (p) => typeof p === 'string' && p.startsWith(o.dir);
    const put = (k, f) => { was[k] = fs[k]; fs[k] = f; };
    put('openSync', function (p, fl, ...a) { const fd = was.openSync.call(this, p, fl, ...a); if (mine(p) && fl && fl !== 'r') { fds.add(fd); seen.push('openSync'); } return fd; });
    put('writeSync', function (fd, ...a) { if (fds.has(fd)) seen.push('writeSync'); return was.writeSync.call(this, fd, ...a); });
    for (const k of ['mkdirSync', 'appendFileSync', 'writeFileSync', 'renameSync', 'unlinkSync']) put(k, function (p, ...a) { if (mine(p)) seen.push(k); return was[k].call(this, p, ...a); });
    try { await run(); } finally { Object.assign(fs, was); }
    return seen;
  };
  const writes = async (o) => { await o.st.appendRecords(A, C, [rec(1, T)]); await o.st.appendRecords(A, C, [rec(2, T)]); await o.st.appendSide(A, C, [{ k: 'rx', msg: 'm000001', at: T, form: 'delta', op: 'add', key: 'ok', actor: { id: 'p1', name: '' }, src: 'event', rid: 'r1' }]); await o.st.audit({ kind: 'acl', op: 'grant' }); };
  const o = open(), seen = await syncOf(o, () => writes(o));
  ok(seen.length === 0 && linesOf(o).length === 2 && fs.existsSync(o.st.auditFile), '⑤ two messages (the first makes its folder), a reaction and an audit line: on the disk, and not one synchronous call that makes, opens to write, writes or renames', { seen });
  shut(o);
  const ONLOOP = copy([["        const fh = await fs.promises.open(fp, 'a+', 0o600);", "        const fd = fs.openSync(fp, 'a+', 0o600), fh = { stat: async () => fs.fstatSync(fd), read: async (b, f, n, at) => ({ bytesRead: fs.readSync(fd, b, f, n, at) }), write: async (b, f, n) => ({ bytesWritten: fs.writeSync(fd, b, f, n) }), close: async () => fs.closeSync(fd) };", 'an append on the loop']], 'on-loop');
  const r = open({}, ONLOOP), rs = await syncOf(r, () => writes(r));
  ok(rs.includes('openSync') && rs.includes('writeSync'), `RED CONTROL (an append through a synchronous handle): ${rs.length} calls of a write on the loop`, { rs });
  shut(r);
}

console.log('⑥ the audit log: one order, waited or not; a stop writes it; a disk that takes none is said once');
{
  const ops = (o) => { try { return fs.readFileSync(o.st.auditFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).op); } catch { return []; } };
  const line = (op) => ({ kind: 'acl', op });
  const waited = async (Smod) => { const o = open({}, Smod), said = await o.st.audit(line('a')), out = { said, there: ops(o) }; shut(o); return out; };
  const w = await waited(S);
  ok(w.said === true && w.there.join() === 'a', '⑥ a line waited for stands in the file when it is answered', w);
  const wr = await waited(copy([['    for (let i = 0; i < 64 && owed() && !auditRefused; i++) { try { await landed(auditFile); } catch { return !owed(); } }\n', '', 'a waited line not waited for']], 'not-waited'));
  ok(wr.there.length === 0, 'RED CONTROL (a waited line that is not waited for): the act is answered and its line is in no file', wr);
  // `flushed: false` (主开发 r15483 (1)): the audit's line is not synced to the platter one by one, as the release's never was; an append store that does not say so still is
  {
    const WREL = 'src/store-writer-worker.js', WSRC = fs.readFileSync(path.join(REPO, WREL), 'utf8'), SWSRC = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
    const syncs = (Wmod, ask) => {
      const d = path.join(ROOT, `s${++seq}`), file = path.join(d, 'a.ndjson'); let n = 0; fs.mkdirSync(d, { recursive: true });
      Wmod.writeJob({ file, append: true, parts: [Buffer.from('{}\n')], ...ask }, { ...fs, fsyncSync: (fd) => { n++; return fs.fsyncSync(fd); } });
      return `${n} sync, ${fs.readFileSync(file, 'utf8').length} bytes`;
    };
    const o = open(), d0 = o.w.dirty; let asked; o.w.dirty = function (file, ask) { if (file === o.st.auditFile) asked = ask.flushed; return d0.apply(this, arguments); };
    await o.st.audit(line('a')); shut(o);
    const WK = require(path.join(REPO, WREL)), got = { asked, without: syncs(WK, { flushed: false }), plain: syncs(WK, {}), roads: SWSRC.split('p.append && s.flushed === false').length - 1 };
    ok(asked === false && got.without === '0 sync, 3 bytes' && got.plain === '1 sync, 3 bytes' && got.roads === 2, '⑥ the audit asks its writer for no sync a line, the writer carries that on both its roads, and an append that does not ask is synced as before', got);
    const red = syncs(MB.load(WREL, anchored(WSRC, 'if (m.flushed !== false) { try { fs.fsyncSync(fd); }', '{ try { fs.fsyncSync(fd); }', 'a job that syncs whatever its store asked'), 'syncs-each'), { flushed: false });
    ok(red === '1 sync, 3 bytes', 'RED CONTROL (a job deaf to the word): a sync a line', { red });
  }
  {
    const o = open(); o.st.auditLater(line('1')); const b = o.st.audit(line('2')); o.st.auditLater(line('3')); await b; o.st.auditLater(line('4')); await o.st.audit(line('5'));
    ok(ops(o).join() === '1,2,3,4,5', '⑥ waited and not-waited lines asked in turn stand in the acts\' order', { ops: ops(o) }); shut(o);
  }
  // a stop: the line asked in the same turn as the close — read at once, and again when a roll of the day under way has ended
  const stop = async (Smod, { newDay = false } = {}) => {
    let t = T; const o = open({ now: () => t }, Smod);
    if (newDay) { await o.st.audit(line('yesterday')); t += DAY; }
    o.st.auditLater(line('last')); o.st.close();
    const out = { there: ops(o) }, shards = () => fs.readdirSync(o.st.archiveDir).filter((n) => n.startsWith('audit-'));
    if (newDay) await turns(() => shards().length > 0, 20000);
    out.after = shards().flatMap((n) => fs.readFileSync(path.join(o.st.archiveDir, n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).op)).concat(ops(o));
    try { o.w.stop(); } catch { }
    return out;
  };
  const st = await stop(S), sd = await stop(S, { newDay: true });
  ok(st.there.join() === 'last', '⑥ a line not waited for, asked just before the store closes, stands in the file after it', st);
  ok(sd.there.join() === 'yesterday,last' && sd.after.join() === 'yesterday,last', '⑥ … also when it is the first of a new day and the old file is on its way to the archive: nothing waits at a stop, no line is lost', sd);
  const sr = await stop(copy([['    if (auditRolling && !sync) return LATER;', '    if (auditRolling) return LATER;', 'a stop that waits for the roll']], 'stop-waits'), { newDay: true });
  ok(sr.after.join() === 'yesterday', 'RED CONTROL (a stop that waits for the roll of the day): the last line is in no file', sr);
  // a disk that takes none: a folder stands where the file goes (every append of it is refused), then it is taken away
  const full = async ({ back = true } = {}) => {
    const said = [], o = open({ log: { ...quiet, warn: (...a) => said.push(a.join(' ')) } });
    fs.mkdirSync(o.st.auditFile);
    const a = await o.st.audit(line('a')), b = await o.st.audit(line('b')); o.st.auditLater(line('c'));
    const out = { answers: [a, b] };
    if (back) { fs.rmdirSync(o.st.auditFile); out.d = await o.st.audit(line('d')); for (let i = 0; i < 200 && !ops(o).includes('d'); i++) await new Promise((z) => setTimeout(z, 25)); out.ops = ops(o); }
    o.st.close(); try { o.w.stop(); } catch { }
    out.said = said.filter((l) => l.includes('audit.ndjson')).map((l) => l.replace(/^.*?audit\.ndjson/, 'audit.ndjson'));
    return out;
  };
  const f = await full(), fs2 = await full({ back: false });
  ok(f.answers.join() === 'false,false' && f.ops.join() === 'a,b,c,d', '⑥ a disk that takes no line: each act is answered at once «owed», and when the disk takes them again every line stands, in the acts\' order', f);
  ok(f.said.filter((l) => l.includes('not written')).length === 1 && f.said.filter((l) => l.includes('written again') && l.includes('4 lines')).length === 1, '⑥ … it is said once, not once a line, and once more when the lines are written, with their count', { said: f.said });
  ok(fs2.said.some((l) => l.includes('3 lines not written as the hub stops')), '⑥ … and a stop that could not write them says how many', { said: fs2.said });
}

console.log('⑦ a pushed event whose write was refused is no duplicate when its sender brings it again');
{
  const ENG = path.join(REPO, 'src/server/channels-engine.js'), ESRC = fs.readFileSync(ENG, 'utf8'), WH = require(path.join(REPO, 'src/channels/webhook.js')), WR = require(path.join(REPO, 'src/webhook-record.js'));
  const refusal = () => Object.assign(new Error('a placed refusal of the disk'), { code: 'ENOSPC' });
  /** a real engine with its webhook path; `appends` answers for each asked append: null = the store's own, else what it does instead */
  const world = async (Emod, appends) => {
    let clock = T; const dataDir = path.join(ROOT, `e${++seq}`), tellings = [];
    const e = Emod.create({ dataDir, env: {}, broadcast: () => { }, log: quiet, deliver: { deliverToConversation: async () => ({ ok: true, lane: 'message' }), stashFor() { } }, serverSetting: () => undefined, liveSessions: () => [], now: () => clock, httpInbound: true });
    const callers = WH.callersStore(path.join(dataDir, 'channels', 'webhook'), { secrets: e.secrets, now: () => clock });
    await callers.putPath('ci', { title: 'CI' });
    await e.store.index.update(() => { const en = e.store.index.entry('webhook', 'ci'); en.title = 'CI'; en.kind = 'dm'; en.readAt = clock; });
    const c = (await callers.register('ci', { name: 'deploy-bot', auth: 'bearer', delivery: { mode: 'poll' } })).caller, A0 = e.store.appendRecords; let n = 0;
    e.store.appendRecords = function (...a) { const f = appends[n++]; return f ? f(() => A0.apply(this, a)) : A0.apply(this, a); };
    const record = WR.toRecord({ adapterId: 'webhook', slug: 'ci', caller: { id: c.id, name: c.name }, value: { text: 'deploy 1' }, bodyText: JSON.stringify({ text: 'deploy 1' }), eventId: `${c.id}:k1`, at: clock, mapping: { textPath: 'text' } });
    const bring = (name) => e.pushInbound('webhook', { kind: 'record', convId: 'ci', eventId: record.vendorId, record }).then((r) => (r.persisted ? 'stored' : r.duplicate ? 'duplicate' : 'neither'), (err) => `refused ${err.code}`).then((r) => { tellings.push(`${name} ${r}`); return r; });
    const lines = () => { try { return fs.readFileSync(e.store.logPath('webhook', 'ci'), 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
    return { bring, lines, tellings, stop: () => { try { e.stop(); } catch { } } };
  };
  const again = async (Emod) => { const w = await world(Emod, [async () => { throw refusal(); }]); await w.bring('first'); await w.bring('again'); await w.bring('third'); const out = { told: w.tellings.join(', '), n: w.lines() }; w.stop(); return out; };
  const EREAL = require(ENG), g = await again(EREAL);
  ok(g.told === 'first refused ENOSPC, again stored, third duplicate' && g.n === 1, `⑦ the write refused, the same event brought again, and once more: ${g.told}`, g);
  const r = await again(MB.load('src/server/channels-engine.js', anchored(ESRC, 'catch (err) { e.seenEvents.delete(id); said(false); throw err; }', 'catch (err) { e.seenEvents.set(id, now()); said(true); throw err; }', 'the mark of an event whose write was refused stays'), 'mark-stays'));
  ok(r.told === 'first refused ENOSPC, again duplicate, third duplicate' && r.n === 0, `RED CONTROL (the mark stands whatever became of the write, as before): ${r.told} — the message is in no log`, r);
  // brought again WHILE the first is being written: it hears what became of the first — and is stored itself when that one was refused
  const meanwhile = async (refuse) => {
    const app = gate(), w = await world(EREAL, [async (own) => { app.came = true; await app.p; if (refuse) throw refusal(); return own(); }]);
    const p = w.bring('first'); await turns(() => app.came); const q = w.bring('again'); await turns(() => false, 50); const early = w.tellings.length; app.go(); await p; await q;
    const out = { early, told: w.tellings.slice().sort().join(', '), n: w.lines() }; w.stop(); return out;
  };
  const m = await meanwhile(false), mr = await meanwhile(true);
  ok(m.early === 0 && m.told === 'again duplicate, first stored' && m.n === 1, '⑦ brought again while the first is being written: answered when that one is on the disk, a duplicate, one line', m);
  ok(mr.early === 0 && mr.told === 'again stored, first refused ENOSPC' && mr.n === 1, '⑦ … and when that write is refused, the second copy is the one stored', mr);
}

console.log('⑧ a group\'s line is counted once while it is being written; «ended» is said when every group was told');
{
  const GEF = path.join(REPO, 'src/server/groups-engine.js'), GSRC = fs.readFileSync(GEF, 'utf8'), GE = require(GEF), G = require(path.join(REPO, 'src/channel-groups.js'));
  const ME = 'a11ce000-0000-4000-8000-00000000a001', OTHER = 'b0b00000-0000-4000-8000-00000000b002', ROSTER = [{ cid: ME, name: 'me', groups: ['tg'], reachability: null }, { cid: OTHER, name: 'other', groups: ['tg'], reachability: null }];
  /** a group of two with one message; the next line of its log is held once its bytes are in the file */
  const scene = async (Gmod, act, look) => {
    const o = open(), app = gate(); let t = T, handles = 0;
    const ge = Gmod.create({ store: o.st, deliver: { registerStashJudge() { }, deliverToConversation: async () => ({ ok: true, lane: 'test' }) }, broadcast() { }, now: () => (t += 1000), roster: () => ROSTER, groupSetting: () => 'none', onCleared() { } });
    const gid = (await ge.create({ by: G.OWNER, name: 'three', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
    await ge.post({ group: gid, from: ME, text: 'one' });
    const file = o.st.logPath('groups', gid), n0 = fs.readFileSync(file, 'utf8').split('\n').length;
    const out = await withHandles((p, flags, h) => { if (p === file && flags === 'a+' && ++handles === 1) holdAppend(h, 'written', app); }, async () => {
      const p = act(ge, gid); const held = await turns(() => app.came);
      const during = look(ge, gid, o), onDisk = fs.readFileSync(file, 'utf8').split('\n').length - n0;
      app.go(); await p;
      return { held, onDisk, during, after: look(ge, gid, o) };
    });
    shut(o); return out;
  };
  const says = (ge, gid) => ge.post({ group: gid, from: ME, text: 'two' }), unread = (ge, gid) => ge.listFor(OTHER).find((x) => x.id === gid).unread;
  const u = await scene(GE, says, unread);
  ok(u.held && u.onDisk === 1 && u.during === 1 && u.after === 2, '⑧ a message whose line is in the file and not in the summary yet: one unread while it is written, two after it', u);
  const ur = await scene(MB.load('src/server/groups-engine.js', anchored(GSRC, 'r.at > since && r.at !== flying.get(g.id) && ', 'r.at > since && ', 'a count that reads the line being written'), 'counts-flying'), says, unread);
  ok(ur.held && ur.during === 2 && ur.after === 3, `RED CONTROL (a count that takes the line being written): ${ur.after} unread of two messages`, ur);
  const ends = (ge) => ge.onConversationEnded(ME, { why: 'archived' }), said = (ge, gid, o) => !!((o.st.groups.live().ended || {})[ME]);
  const d = await scene(GE, ends, said);
  ok(d.held && d.onDisk === 1 && d.during === false && d.after === true, '⑧ a conversation that ended: its ledger row is set when its groups\' lines are written, never before', d);
  const dr = await scene(MB.load('src/server/groups-engine.js', anchored(GSRC, "      const entry = prev && prev.why === why ? prev : { why, at: when };\n", "      const entry = prev && prev.why === why ? prev : { why, at: when }; gr.ended[cid] = entry;\n", 'the ledger row first'), 'ended-first'), ends, said);
  ok(dr.held && dr.during === true, 'RED CONTROL (the ledger row first): a write of the groups owed meanwhile would say «ended» of a conversation whose groups were not told', dr);
}
for (const r of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 15, label: 'B-574d the channel store\'s lines ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
