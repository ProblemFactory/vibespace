#!/usr/bin/env node
// test-look-blames-nobody.mjs — FAST (in-process + the real transcript pool's workers): ROW B-54e3, UNIT 4 (主开发 r15241; the judge's
// page, must 16). A BACKGROUND LOOK AT A TRANSCRIPT BLAMES NOBODY. At each turn's end the hub looks at the conversation's file for the
// lines of its new cards. Nobody waits on that look. On a disk that stopped answering it held the worker that keeps other conversations'
// line indexes for a minute, ended it, and marked the file as the storage's: the next person who opened that conversation was refused.
// THE LAW: a background look SAYS that it is one; it has a lane and a short bound of its own; whatever ends it, nothing is marked; it is
// not sent for a file held as hung, nor again for one whose look ran out its bound, until a person's read of that file was answered.
// HOW: the stalled file is a FIFO at the transcript's place (an open for reading waits until a writer comes), the pool is the product's.
//   §1 the turn's end over a stalled file: the look ends at its own bound; no mark, no hung memory, no other worker ended
//   §2 the next turn's end sends nothing; another conversation in the same index lane is answered, and its own look too
//   §3 a person's OPEN of that conversation is tried all the same; once it was answered the look goes again and the card learns its line
//   §4 a file the memory holds as hung is not looked at; while a look is out another conversation's index answers, and the look that waits
//      behind it asks at its own turn
//   §5 a long line of a look is judged in the look's own lane (a person's in the general pool, as before); what holds a file and what
//      lifts it: an answer met while the look was out, a read the storage failed, a wait that ran out, a thread that never came up
//   §6 RED: the turn's end that says nothing of being a look — and the person who opens that conversation next is refused
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const HOME = require('node:os').homedir();
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const FOLDS = require(path.join(REPO, 'src/transcript-folds.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const MC = mutantCopies('look-blames-nobody', REPO);
const CWD = path.join(HOME, 'work', 'shed');
const pool = CX.transcriptPool();

// ── the conversations: every one in the SAME index lane (the lane is named by the file), so «another conversation» shares its worker ──
let nSid = 0;
const LANE = FOLDS.laneOf(SS.transcriptPathOf('15241000-0000-4000-9000-000000000001', CWD));
function conv() {
  for (;;) {
    const sid = `15241000-0000-4000-9000-${String(++nSid).padStart(12, '0')}`, fp = SS.transcriptPathOf(sid, CWD);
    if (FOLDS.laneOf(fp) !== LANE) continue;
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    return { sid, fp, mid: `msg_${nSid}` };
  }
}
const recsOf = (c) => [{ type: 'user', uuid: `${c.sid.slice(0, -1)}a`, timestamp: '2026-12-22T00:00:00.000Z', message: { role: 'user', content: 'where is the lantern' } },
  { type: 'assistant', uuid: `${c.sid.slice(0, -1)}b`, timestamp: '2026-12-22T00:00:01.000Z', message: { id: c.mid, role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } }];
const write = (c) => { fs.writeFileSync(c.fp, recsOf(c).map((r) => J(r)).join('\n') + '\n'); return c; };
// A STALLED FILE: a FIFO at its place. `keep` = a second name of the same FIFO, so a thread still waiting in it is let go at the end
const keeps = [];
const stall = (c) => { execFileSync('mkfifo', [c.fp]); const k = path.join(HOME, `keep-${keeps.length}.fifo`); fs.linkSync(c.fp, k); keeps.push(k); return c; };
const letGo = () => { for (const k of keeps) { try { fs.openSync(k, fs.constants.O_RDWR | fs.constants.O_NONBLOCK); } catch { } } };   // a writer at last: every waiting open returns, the ended threads leave
const heal = (c) => { const tmp = `${c.fp}.new`; fs.writeFileSync(tmp, recsOf(c).map((r) => J(r)).join('\n') + '\n'); fs.renameSync(tmp, c.fp); return c; };
/** a live conversation whose one answer has no line yet (its stream event carries no record of the file) */
function live(c) {
  const mm = createMessageManager('claude', `s-${c.sid}`, { threadId: c.sid });
  mm.processLive({ type: 'assistant', uuid: 'c1a00000-0000-4000-8000-000000000001', message: { id: c.mid, role: 'assistant', content: [{ type: 'text', text: 'Looking in the shed.' }] } });
  const st = fs.statSync(c.fp);
  c.session = { _normalizer: mm, backend: 'claude', backendSessionId: c.sid, cwd: CWD, _residentStart: { ino: st.ino, dev: st.dev, byte: 0 } };
  c.card = mm.messages.find((m) => m.role === 'assistant');
  return c;
}
// THE TURN's END by the product's own call; its ask is read through the function it calls (the real one behind it)
const realAsk = CX.transcriptFoldsAsync;
let lastAsk = null;
CX.transcriptFoldsAsync = (...a) => (lastAsk = realAsk(...a));
const settle = () => new Promise((r) => setImmediate(r));
function turnEndStart(M, c) { lastAsk = null; M.turnEnded(c.session); return lastAsk ? lastAsk.then((v) => ({ v }), (e) => ({ e })) : Promise.resolve({ none: true }); }
async function turnEnd(M, c) { const r = await turnEndStart(M, c); await settle(); await settle(); return r; }
const WIDE = 60000;   // a look that must answer is handed a minute: only a stalled file's look is ended by its bound here
const keepAlive = setInterval(() => { }, 1000);   // a lane's wait and its respawn hold no loop open: an ask that never settles must be read as a red, never as an exit
// what the pool was sent, by op and by the lane its caller named
const sent = [];
const realCall = pool.call.bind(pool);
pool.call = (op, payload, opts) => { sent.push({ op, fp: payload && payload.fp, lane: (opts && opts.lane) || null }); return realCall(op, payload, opts); };
const looks = (fp) => sent.filter((x) => x.lane === 'look' && x.fp === fp).length;
const person = (c) => CX.jsonlGapInfoAsync(c.fp, null, { always: true });   // an older page's first question: the file's facts and its line index
const ended = () => ({ look: pool.lane('look')._restarts, index: pool.lane(LANE)._restarts, general: pool._restarts });
const marks = (c) => ({ storage: CX.fileStorageHung(c.fp), refused: CX.fileRefused(c.fp), memory: pool._hung.size, strikes: pool._strikes.size, refusing: CX.poolRefusing() });
const NONE = { storage: false, refused: false, memory: 0, strikes: 0, refusing: false };
try {
  const b = write(conv()), gb = await person(b);   // another conversation, its index in the lane's worker
  const a = live(stall(conv()));
  ok(!!a.card && !Number.isFinite(a.card.srcLine) && gb.totalLines === 2 && fs.statSync(a.fp).isFIFO() && FOLDS.laneOf(a.fp) === FOLDS.laneOf(b.fp), `the scene formed: a stalled file, a live card with no line, another conversation of the same index lane «${LANE}» read (${gb.totalLines} lines)`);
  ok(CX._lookForTest().bound === 5000 && pool.lane('look') !== pool.lane(LANE) && pool.lane('look')._hungMs === 0, `a look's bound is ${CX._lookForTest().bound} ms a page, its lane its own, its deadline never written to the hung memory`);

  console.log('§1 THE TURN\'s END OVER A STALLED FILE');
  {
    CX._lookForTest({ ms: 400 });   // the bound handed small for the stalled file alone (counted from a worker that is up: the `ready` before it)
    const r = await turnEnd(CL, a);
    CX._lookForTest({ ms: WIDE });
    ok(sent.filter((x) => x.op === 'ready' && x.lane === 'look' && !x.fp).length === 1 && sent.findIndex((x) => x.op === 'ready') < sent.findIndex((x) => x.fp === a.fp), 'the look asked its worker to be up first, naming no file: the thread\'s start is not the file\'s time');
    ok(!!r.e && r.e.deadline === true && looks(a.fp) === 1 && !Number.isFinite(a.card.srcLine), `the look was sent once and ended at its own bound («${r.e && r.e.message}»); the card has no line yet`, r);
    ok(J(marks(a)) === J(NONE) && J(ended()) === J({ look: 1, index: 0, general: 0 }), `nobody is blamed: no storage mark, no refusal, nothing in the hung memory; only the look's own worker was ended (${J(ended())})`, marks(a));
  }

  console.log('§2 THE NEXT TURN\'s END, AND THE OTHERS');
  {
    const r = await turnEnd(CL, a), g = await person(b);
    ok(!!r.e && r.e.code === 'look_held' && looks(a.fp) === 1, `the next turn's end sends nothing («${r.e && r.e.code}», ${looks(a.fp)} look sent in all)`, r);
    ok(g.totalLines === 2 && ended().index === 0, `another conversation's index still answers (${g.totalLines} lines), its worker the same`, g);
    const c = live(write(conv())), rc = await turnEnd(CL, c);
    ok(!!rc.v && c.card.srcLine === 1 && looks(c.fp) > 0, `…and another conversation's own look is sent and places its card (line ${c.card.srcLine})`, rc);
    ok(pool.lane('look').stats().ending === 1, 'the ended look really stood in the stalled file: its thread has not left yet, past a new worker\'s start and a whole look', pool.lane('look').stats());
  }

  console.log('§3 A PERSON\'s READ OF THAT FILE');
  {
    heal(a);   // the disk answers again: nobody tells the hub
    const st = fs.statSync(a.fp); a.session._residentStart = { ino: st.ino, dev: st.dev, byte: 0 };
    const before = await turnEnd(CL, a), looked = looks(a.fp);
    const opened = await SS.warmSessionJsonlAsync(a.sid, CWD);   // a person opens the conversation: the road that was refused
    const after = await turnEnd(CL, a);
    ok(!!before.e && before.e.code === 'look_held' && looked === 1 && looks(a.fp) === 2 && opened === true, `with no person's read the look stays held (${looked} sent); a person's open of the conversation is tried and answered (${opened})`, { before, opened });
    ok(!!after.v && a.card.srcLine === 1 && CX._lookForTest().held.size === 0, `after it the turn's end looks again: the card's line is ${a.card.srcLine}`, after);
  }

  console.log('§4 A FILE HELD AS HUNG');
  {
    const c = live(write(conv()));
    await pool._noteHung({ fp: c.fp }, 'jsonlTail', 60000);
    const r = await turnEnd(CL, c);
    ok(CX.fileStorageHung(c.fp) === true && !!r.e && r.e.code === 'look_held' && looks(c.fp) === 0, `a file whose person's read ran out its bound is not looked at (${looks(c.fp)} looks sent)`, r);
    pool._hung.clear();
    // WHILE A LOOK IS OUT (no clock: it stands in its FIFO until this leg lets it go): another conversation of the same index lane is
    // answered, and a second look waits its turn — its file, called hung meanwhile, is asked of the memory at that turn and never sent
    const s = live(stall(conv())), w = live(write(conv()));
    let out = true;
    const first = turnEndStart(CL, s).then((x) => { out = false; return x; });
    while (!looks(s.fp) && out) await new Promise((r2) => setTimeout(r2, 5));
    const second = turnEndStart(CL, w);
    await pool._noteHung({ fp: w.fp }, 'jsonlTail', 60000);
    const g = await person(b), stillOut = out, waited = looks(w.fp);
    letGo();
    const r1 = await first, r2 = await second;
    pool._hung.clear();
    ok(g.totalLines === 2 && stillOut && !r1.none, `while a look stands in a stalled file another conversation's index answers (${g.totalLines} lines, the look still out: ${stillOut})`, { g, r1 });
    ok(waited === 0 && !!r2.e && r2.e.code === 'look_held' && looks(w.fp) === 0, `one look at a time: the second waited, and at its own turn its file was held as hung — not sent (${looks(w.fp)})`, r2);
  }

  console.log('§5 A LONG LINE OF A LOOK');
  {
    const drive = async (opts, die) => {
      const calls = [];
      CX._setTranscriptPoolForTest({ call: async (op, p, o) => {
        if (op === 'ready') return true;   // the look's own first word, no file in it (§1)
        calls.push([op, (o && o.lane) || null]);
        if (op === 'foldLine') { if (die) throw Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true }); return { line: 0, kind: 'id', uuid: null }; }
        return calls.length === 1 ? { __foldMore: { long: [{ line: 0, start: 0, end: 9, kind: 'id' }] } } : { lines: [] };
      } });
      try { const r = await realAsk('/scratch/long.jsonl', 'claude', { kind: 'idLines', uuid: 'x' }, null, opts).then((v) => ({ v }), (e) => ({ e })); return { r, calls, held: CX._lookForTest().held.has('/scratch/long.jsonl') }; }
      finally { CX._setTranscriptPoolForTest(pool); CX._lookForTest().held.delete('/scratch/long.jsonl'); }
    };
    const look = await drive({ background: true }), one = await drive(undefined), late = await drive({ background: true }, true), oneLate = await drive(undefined, true);
    ok(J(look.calls) === J([['folds', 'look'], ['foldLine', 'look'], ['folds', 'look']]) && J(one.calls) === J([['folds', null], ['foldLine', null], ['folds', null]]), `a look's long line is judged in the look's own lane, a person's as before (${J(look.calls.map((x) => x[1]))} / ${J(one.calls.map((x) => x[1]))})`, { look, one });
    ok(!!late.r.e && late.held === true && late.calls.length === 2 && !!oneLate.r.v && oneLate.held === false, 'its deadline there ends the look and holds the file; a person\'s leaves that line unjudged and goes on, as before', { late, oneLate });

    // WHAT HOLDS A FILE AND WHAT LIFTS IT — a stand-in pool that answers each call when this leg says so: no clock, no file
    const DEAD = () => Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true });
    const NOT_TAKEN = () => Object.assign(new Error('waited'), { status: 503, safeFsTimeout: true, notTaken: true });
    const EIO = () => Object.assign(new Error('an input/output error'), { code: 'EIO' });
    const Q = { kind: 'idLines', uuid: 'x' };
    const scene = async (fp, steps, M = CX) => {
      const open = [];
      M._setTranscriptPoolForTest({ call: (op, p, o) => new Promise((res, rej) => open.push({ op, look: !!(o && o.lane === 'look'), res, rej })) });
      const take = async (op, look) => { for (let i = 0; i < 200; i++) { const at = open.findIndex((x) => x.op === op && x.look === look); if (at >= 0) return open.splice(at, 1)[0]; await settle(); } throw new Error(`no ${op} was asked`); };
      const ask = (opts) => (M === CX ? realAsk : M.transcriptFoldsAsync)(fp, 'claude', Q, null, opts).then((v) => ({ v }), (e) => ({ e }));
      try { return await steps({ take, ask, held: () => M._lookForTest().held.has(fp), trial: () => M._lookForTest().trial.has(fp) }); }
      finally { M._setTranscriptPoolForTest(M === CX ? pool : null); M._lookForTest().held.delete(fp); M._lookForTest().trial.delete(fp); }
    };
    const look2 = async (s) => { const p = s.ask({ background: true }); (await s.take('ready', true)).res(true); return { p, call: await s.take('folds', true) }; };
    const meanwhile = async (s) => { const l = await look2(s), per = s.ask(); (await s.take('folds', false)).res({ lines: [] }); await per; l.call.rej(DEAD()); await l.p; return s.held(); };
    const failed = async (s) => {
      const l = await look2(s); l.call.rej(DEAD()); await l.p;
      const had = s.held(), one = s.ask(); (await s.take('folds', false)).rej(EIO()); await one;
      const afterEio = s.held(), two = s.ask(); (await s.take('folds', false)).res({ lines: [] }); await two;
      return { had, afterEio, afterAnswer: s.held() };
    };
    const m1 = await scene('/scratch/meanwhile.jsonl', meanwhile), f1 = await scene('/scratch/failed.jsonl', failed);
    const waited = await scene('/scratch/waited.jsonl', async (s) => { const l = await look2(s); l.call.rej(NOT_TAKEN()); const r = await l.p; return { said: !!r.e, held: s.held() }; });
    const noThread = await scene('/scratch/no-thread.jsonl', async (s) => { const p = s.ask({ background: true }); (await s.take('ready', true)).rej(DEAD()); const r = await p; return { said: !!r.e, held: s.held() }; });
    ok(m1 === false && J(f1) === J({ had: true, afterEio: true, afterAnswer: false }), `a person's read answered while the look was out leaves no hold; a read the storage failed lifts none, the next one answered does (${J(f1)})`, { m1, f1 });
    ok(waited.said && !waited.held && noThread.said && !noThread.held, 'a look that ran out its WAIT, or whose thread never came up, holds nothing: the file was never asked', { waited, noThread });
    const CXSRC = read('src/adapters/codex.js');
    const DEAF = MC.load('src/adapters/codex.js', anchored(CXSRC, ' && !pool.inPlace && !out.answered) { late.silent', ' && !pool.inPlace) { late.silent', 'an answer met meanwhile not read'), 'deaf');
    const EASY = MC.load('src/adapters/codex.js', anchored(CXSRC, ' && !(e && STORAGE_FAIL_CODES.has(e.code))) readAnswered(fp);', ') readAnswered(fp);', 'a failed read counted as given'), 'easy');
    // a look that only the trim's rehearsal wants (`holds: false`; src/server/history-trim.js, 主开发 r18227) runs out its bound: the turn's end behind it looks all the same. It does not go into a file that is held either
    const trialLook = async (s, call) => { const p = s.ask({ background: true, holds: false }); (await s.take('ready', true)).res(true); call(await s.take('folds', true)); return (await p).e || null; }, dead = (c) => c.rej(DEAD());
    const dry = async (s) => { const one = await trialLook(s, dead), free = !s.held(), l = await look2(s); l.call.rej(DEAD()); const end = (await l.p).e, shut = await s.ask({ background: true, holds: false }); return { silent: [one.silent, end.silent], free, held: s.held(), shut: shut.e && shut.e.code }; };
    const HOLDS = MC.load('src/adapters/codex.js', anchored(CXSRC, 'keepBounded(holds ? _lookHeld : _trialHeld, fp', 'keepBounded(_lookHeld, fp', 'a rehearsal\'s look holds the file as any'), 'holds');
    const dry1 = await scene('/scratch/dry.jsonl', dry), dryRed = await scene('/scratch/dry.jsonl', async (s) => { await trialLook(s, dead); return s.held(); }, HOLDS);
    // …nor into one a TURN's END holds, which no rehearsal looked into before
    const shutBy = async (s) => { const one = await look2(s); one.call.rej(DEAD()); await one.p; const p = s.ask({ background: true, holds: false }), up = s.take('ready', true).then((c) => { c.res(true); return true; }, () => false), sent = await up; if (sent) dead(await s.take('folds', true)); const r = await p; return [sent, r.e && r.e.code]; };
    const APART = MC.load('src/adapters/codex.js', anchored(CXSRC, '(_lookHeld.has(fp) || (!holds', '((holds && _lookHeld.has(fp)) || (!holds', 'a rehearsal does not ask what a turn\'s end holds'), 'apart'), ends = [await scene('/scratch/ended.jsonl', shutBy), await scene('/scratch/ended.jsonl', shutBy, APART)];
    ok(J(ends[0]) === '[false,"look_held"]' && ends[1][0] === true, 'a file that a turn\'s end met silent is not looked into for a rehearsal; RED (each asks its own memory): it is', ends);
    ok(J(dry1) === J({ silent: [true, true], free: true, held: true, shut: 'look_held' }) && dryRed === true, 'a look that only a rehearsal wants holds no file for the turn\'s ends, and is sent into none that is held; either says that the file was silent. RED (as any other): the file is held', { dry1, dryRed });
    // …and the next hour's is not sent into it: each would park one more thread there (主开发 r18274). A read of it that is answered lifts that, a person's or a turn's end's; one the storage failed does not
    const next = async (s) => { const p = s.ask({ background: true, holds: false }), up = s.take('ready', true).then((c) => { c.res(true); return 'sent'; }, () => null); if (await up) dead(await s.take('folds', true)); const r = await p; return (await up) || (r.e && r.e.code) || 'answered'; };
    const nights = async (s) => { await trialLook(s, dead); const two = [await next(s), await next(s)], one = s.ask(); (await s.take('folds', false)).rej(EIO()); await one; const failed = s.trial(), per = s.ask(); (await s.take('folds', false)).res({ lines: [] }); await per; const read = s.trial(); await trialLook(s, dead); const again = s.trial(), l = await look2(s); l.call.res({ lines: [] }); await l.p; return { two, failed, read, again, end: s.trial() }; };
    const PARKS = MC.load('src/adapters/codex.js', anchored(CXSRC, ' || (!holds && _trialHeld.has(fp))', '', 'a rehearsal remembers no silent file'), 'parks');
    const night = await scene('/scratch/night.jsonl', nights), nightRed = await scene('/scratch/night.jsonl', async (s) => { await trialLook(s, dead); return [await next(s), await next(s)]; }, PARKS);
    ok(J(night) === J({ two: ['look_held', 'look_held'], failed: true, read: false, again: true, end: false }) && J(nightRed) === '["sent","sent"]', 'the rehearsals after it send none, till a read of that file was answered; RED (nobody remembers it): one more each hour', { night, nightRed });
    const m1Red = await scene('/scratch/meanwhile.jsonl', meanwhile, DEAF), f1Red = await scene('/scratch/failed.jsonl', failed, EASY);
    ok(m1Red === true && f1Red.had === true && f1Red.afterEio === false, `RED (the answer met meanwhile not read): the file is held though it had just answered; RED (a failed read counted as given): the look is sent into a failing storage again (${J(f1Red)})`, { m1Red, f1Red });
  }

  console.log('§6 RED: THE TURN\'s END THAT DOES NOT SAY IT IS A LOOK');
  {
    const OLD = MC.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '  place(session, { background: true })', '  place(session)', 'the turn\'s end as a person\'s read'), 'no-word');   // stale-pins: kept — the release's call, planted back as the RED
    const d = live(stall(conv())), lane = pool.lane(LANE), was = lane.timeouts;
    lane.timeouts = { ...was, folds: 400 };   // the index lane's minute, handed small
    try {
      const n = () => sent.filter((x) => x.op === 'folds' && x.fp === d.fp).length;
      const r1 = await turnEnd(OLD, d), n1 = n(), m = marks(d), r2 = await turnEnd(OLD, d), n2 = n();
      ok(!!r1.e && r1.e.storageHung === true && m.storage === true && m.refused === true && ended().index >= 1, `RED: the file is marked as the storage's by a look nobody asked, and the worker that kept the others' indexes was ended (${J(m)}, ${J(ended())})`, { r1, m });
      ok(n1 === 1 && n2 === 2 && !!r2.e, `RED: …and the next turn's end asks it again (${n2} asked)`, { r2 });
      const refused = await SS.warmSessionJsonlAsync(d.sid, CWD);
      ok(refused === false, `RED: …and the person who opens that conversation next is refused (${refused}), for a question nobody asked`);
    } finally { lane.timeouts = was; }
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || e); }
finally { CX.transcriptFoldsAsync = realAsk; CX._lookForTest({ ms: null }); letGo(); pool.close(); clearInterval(keepAlive); }
report();
