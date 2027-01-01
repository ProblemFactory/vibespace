'use strict';
/**
 * conversation-record.js — ORCH (row B-333c): WHO KEEPS THE RECORDS OF CONVERSATIONS ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A record is made in a thread of its own and read in another (src/record-worker.js); this is their one owner in the hub: which conversations have one, when it is made on, where it lies, and that it goes with its conversation.
 *   · WHERE: the machine's own disk alone, by the ladder that exists (src/local-index.js indexPlaceOf), its two rungs that outlive a restart: never under data/, never on a network folder, never in memory. No such place, or another hub that holds it: no records, said once.
 *     Asked again every AGAIN_MS: a hub that ended badly may hold it for a while yet.
 *   · WHEN: as somebody opens a conversation, and a moment after a turn of it has ended (`spoke`). One making at a time; whoever waits for one goes in front, and of one conversation only the last asking counts.
 *   · WHAT IS STILL OWED COMES FIRST (`settle`: src/server/own-lines-store.js `settled`): a window of it that is no more and whose lines are not kept yet. Where that fails, or takes too long, there is no record: one that lacks its last run would be shown as if it were whole.
 *   · A RUN THAT IS KEPT MAKES IT ANEW (`kept`), where there is one: what was a secret is taken out of the lines by then, and must not stand in the rows. The window that was kept is over, whatever the hub's own list of windows says at that moment; and where that making gives no clean record, the one that stands goes.
 *   · NOTHING WAITS FOR IT that does not say so: a thread that dies, a disk that is full, a file that is gone cost the record and nothing else. A making that failed is not begun again at the next asking but after a while, and then after a longer one.
 *   · A PROGRAM THAT KEEPS A TRANSCRIPT OF ITS OWN (`recordFrom: 'file'`) has its record made of that (src/record-pass.js), behind each turn, and laid beside the list that is shown. No window is drawn from it yet (`keepsOf`).
 *   · A DELETED CONVERSATION HAS NONE: `drop` goes through the same line, and ends a making of that very one; what is made of one that is gone by then is dropped behind it (src/server/deleted-list.js), and as the folder is opened whatever was deleted while it was not.
 */
const fs = require('fs');
const path = require('path');
const FORM = require('../record-form.js');
const CHECK = require('../record-check.js');

const AGAIN_MS = 60000, LONG_MS = 2000, GIVES = 2, SETTLE_MS = 1500, NEXT_MS = 10000, ASK_MS = 120000, ANSWER_MS = 15000, REST_MS = 5 * 60000, REST_MOST = 60 * 60000, END_MS = 5000, OVER_MS = 10000, WORKER = path.join(__dirname, '..', 'record-worker.js');
/** → { dir: the folder of all records of this machine, of: whose are ours in it } (the maker's thread puts the two together: a data folder may stand on a drive that does not answer), or { why } */
function placeOf({ dataDir, home, uid, mountinfo = '', varTmp, own = null, lstat, readlink, facts }) {
  const LI = require('../local-index.js'), p = LI.indexPlaceOf({ home, uid, mountinfo, xdgRuntimeDir: '', varTmp, own, lstat, readlink, facts }); return p.dir ? { dir: path.join(p.dir, 'db'), of: path.resolve(dataDir) } : { why: p.why };
}
const here = () => { const lstat = (p) => { try { return { symlink: fs.lstatSync(p).isSymbolicLink() }; } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } }, facts = (p) => { try { const st = fs.lstatSync(p); return { exists: true, symlink: st.isSymbolicLink(), dir: st.isDirectory(), uid: st.uid, mode: st.mode & 0o7777 }; } catch { return { exists: false }; } }; let mountinfo = ''; try { mountinfo = fs.readFileSync('/proc/self/mountinfo', 'utf8'); } catch { /* no mount table here */ } return { uid: process.getuid ? process.getuid() : null, mountinfo, lstat, readlink: (p) => fs.readlinkSync(p), facts }; };

const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, null); t.unref?.(); })]).finally(() => clearTimeout(t)); };
/** `place`: → { dir } | { why } · `settle(w)`: what of it is still owed is kept, or it throws · `windowOf(w, over)`: the one that runs it, where the asking does not say (`over(id)`: that one has ended) · `isGone(id, program)`: was it deleted · `keeps()`: may one be made of a program's own file (the person's setting) · `start(file)`: the thread (a suite's own) */
function create({ dataDir, buffersDir, place, isGone = (id, p) => require('./deleted-list.js').isGone(id, p), digestGone = (d) => require('./deleted-list.js').digestGone(d), windowOf = () => null, log = (l) => console.warn(l), start = null, settle = null, clock = { set: setTimeout, clear: clearTimeout, now: Date.now }, most = null, keeps = () => true, settleMs = SETTLE_MS, nextMs = NEXT_MS } = {}) {
  let opened = null, stood = null, no = null, noAt = 0, stopped = false, busy = false, doing = null, since = 0, giveWay = false, turn = 0; const waits = new Map(), said = new Set(), last = new Map(), bells = new Map(), force = new Map(), rests = new Map(), settled = new Map(), ended = new Map();   // force: a record's stem → which one is in force, as its last making said · rests: one whose making failed → { until, n } · settled: → the window with which it was last asked what is owed · ended: the windows whose lines were kept → when
  const say = (k, l) => { if (!said.has(k)) { said.add(k); log(`[record] ${l}`); } }, keyOf = (w) => `${w.program}\0${w.host || ''}\0${w.conv}${w.folder ? `\0${w.folder}` : ''}`, its = (w, k) => k === keyOf(w) || k.startsWith(`${keyOf(w)}\0`);   // (`folder`: that of a program's own file. its: is that asking's key one of this conversation)
  const windowNow = (w) => { const id = (typeof w.window === 'function' ? w.window() : w.window !== undefined ? w.window : windowOf(w, (x) => ended.has(x))) || null; return id && ended.has(id) ? null : id; };
  /** one of the two threads, begun with its first act. One act that says nothing for longer than `askMs`, not even that it moves, is given up, and the thread with it: it stands on a drive that does not answer */
  function threadOf(role, askMs, onLost = () => { }) {
    let worker = null, seq = 0, ending = null; const calls = new Map();   // (ending: one that was given up: until it is gone it holds the folder)
    const quit = (w) => { let p = null; try { p = w ? w.terminate() : null; } catch { /* it is gone already */ } const e = Promise.resolve(p).catch(() => { }).then(() => { if (ending === e) ending = null; }); ending = e; return p; };
    function lost(code) { worker = null; onLost(); for (const [id, c] of [...calls]) { calls.delete(id); clock.clear(c.t); c.no(Object.assign(new Error('the thread of the records is gone'), { code })); } }
    function begun() {
      if (worker) return worker;
      const w = (start || ((f, o) => { const { Worker } = require('worker_threads'), x = new Worker(f, o); require('../worker-memory.js').trackWorker(`conversation-records-${role}`, x); return x; }))(WORKER, { workerData: { role }, resourceLimits: { maxOldGenerationSizeMb: role === 'make' ? 1536 : 512 } }); w.unref?.();
      w.on('message', (m) => { if (m && m.ev === 'memory') return; const c = calls.get(m.id); if (!c) return; clock.clear(c.t); if (m.moves) { c.t = clock.set(c.late, askMs); c.t?.unref?.(); return; } calls.delete(m.id); if (m.ok) c.yes(m); else c.no(Object.assign(new Error('the thread of the records could not do it'), { code: m.code })); });
      w.on('error', (e) => { if (worker === w) { say(`error:${role}:${e && e.code}`, `a thread of the records ended by itself (${(e && e.code) || 'an error'}); the next asking begins it again`); lost('gone'); } }); w.on('exit', () => { if (worker === w) lost('gone'); });
      return (worker = w);
    }
    return {
      ask: (m) => new Promise((yes, noo) => { const id = ++seq, w = begun(), late = () => { if (!calls.delete(id)) return; const x = worker; lost('late'); quit(x); noo(Object.assign(new Error('the thread of the records does not answer'), { code: 'late' })); }, t = clock.set(late, askMs); t?.unref?.(); calls.set(id, { yes, no: noo, t, late }); w.postMessage({ id, ...m }); }),
      runs: () => !!worker, gone: () => ending, stop(why = 'stopped') { const w = worker; lost(why); return quit(w); },
    };
  }
  const maker = threadOf('make', ASK_MS, () => { opened = null; }), answerer = threadOf('answer', ANSWER_MS), ask = maker.ask;
  /** the folder, held → true; false: there is none now */
  async function has() {
    if (opened && maker.runs()) return true; if (stopped || (no && clock.now() - noAt < AGAIN_MS)) return false;
    const before = maker.gone(); if (before) await within(before, END_MS);
    const p = place(); if (!p.dir) { no = 'place'; noAt = clock.now(); say('place', `no records of conversations are kept: ${p.why}`); return false; }
    const r = await ask({ op: 'open', dir: p.dir, ...(p.of ? { of: p.of } : {}), ...(most ? { most } : {}) }); if (r.no) { no = r.no; noAt = clock.now(); say(`${r.no}${before ? ' by the one before' : ''}`, before && maker.gone() === before ? 'the thread that kept the records still waits for a drive that does not answer; until it ends conversations open as they did before' : 'another VibeSpace on this data folder keeps the records of conversations; this one opens them as it did before'); return false; }
    no = null; opened = stood = r.dir || p.dir;
    try { const { digests } = await ask({ op: 'whose' }), dead = digests.filter((d) => digestGone(d)); if (dead.length) await ask({ op: 'drop-who', digests: dead }); } catch (e) { say('dead', `the records of deleted conversations could not be looked for (${String((e && e.code) || 'an error')})`); }
    return !!opened;
  }
  const fileOf = (stem, made) => path.join(stood, FORM.fileOf(stem, made));   // (`stood`: as the folder was opened last, for the answerer reads on while the maker's thread is begun anew)
  /** which record of it is in force by now; whoever still reads the one before lets it go */
  function noteForce(w, r) { const stem = FORM.stemOf(w), was = force.get(stem) || 0, now = r && r.made && !r.no ? r.made : 0; if (was && was !== now && opened && answerer.runs()) answerer.ask({ op: 'let-go', file: fileOf(stem, was) }).catch(() => { }); if (now) force.set(stem, now); else force.delete(stem); if (force.size > 5000) force.delete(force.keys().next().value); }
  const wentAway = (went) => { for (const x of went || []) { if (force.get(x.stem) === x.made) force.delete(x.stem); if (opened && answerer.runs()) answerer.ask({ op: 'let-go', file: fileOf(x.stem, x.made) }).catch(() => { }); } }, digestOf = (conv) => require('./deleted-list.js').digestOf(conv);
  /** a deletion waits behind what is being made: of that very conversation it ends at once, of another's once it has run for LONG_MS, and comes again behind the deletion; GIVES times, then it is let through */
  function wayFor(whose) {
    if (!busy || doing.act !== 'make') return; const its1 = doing, own = whose.some((w) => its(w, busy)), end = () => { if (busy && doing === its1 && maker.runs() && (own || (its1.gave || 0) < GIVES)) { giveWay = !own; maker.stop('dropped'); } }, left = own ? 0 : LONG_MS - (clock.now() - since);
    if (left <= 0) end(); else clock.set(end, left)?.unref?.();
  }
  /** the line: who waits for an answer first, then the one that has waited longest */
  async function next() {
    if (busy || stopped) return; const ready = [...waits].filter(([, w]) => !w.owed).sort((a, b) => b[1].front - a[1].front || a[1].at - b[1].at)[0]; if (!ready) return;
    const [k, w] = ready; busy = k; doing = w; since = clock.now(); giveWay = false; waits.delete(k); let out = null, window = null; for (const x of waits.values()) if (x.act === 'drop' && !x.whose.some((d) => its(d, k))) wayFor(x.whose);
    try {
      if (w.act === 'drop') { const there = await has(); for (const x of w.whose) noteForce(x, null); if (!there) out = { no: no || 'stopped' }; else { const { n } = await ask({ op: 'drop', whose: w.whose }), more = await ask({ op: 'drop-who', digests: w.whose.map((x) => digestOf(x.conv)) }); wentAway(more.went); out = { n: n + (more.n || 0) }; } }
      else if (isGone(w.conv, w.program)) out = { no: 'deleted' };
      else if (w.failed) { out = { no: 'owed', failed: true }; rest(k); last.set(k, clock.now()); }
      else if ((rests.get(k) || { until: 0 }).until > clock.now()) out = { no: 'rests' };
      else if (!(await has())) out = { no: no || 'stopped' };
      else if (w.files && !keeps()) out = { no: 'off' };
      else if (w.files && !w.files().length) out = { no: 'storage' };
      else {
        window = w.files ? null : windowNow(w); out = await ask({ op: 'make', program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '', who: digestOf(w.conv), makes: w.files ? '' : makesOf(w.program) || '', only: w.only === true, where: w.files ? { files: w.files(), conv: w.conv, inputs: w.inputs ? w.inputs() : null } : { dataDir, buffersDir, program: w.program, conv: w.conv, window } }); noteForce(w, out); wentAway(out.went);
        if (out.odd) say('line', `${out.odd} line(s) of a conversation could not be laid into its record: each costs itself, as in the list that is shown`);
        if (out.no === 'too-large') rest(k, 2); else rests.delete(k); last.set(k, clock.now()); if (last.size > 2000) last.delete(last.keys().next().value);
        if (isGone(w.conv, w.program)) { await ask({ op: 'drop', whose: [{ program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '' }] }); noteForce(w, null); out = { no: 'deleted' }; }
      }
    // (one that gave way comes again, unless it was asked anew meanwhile: that asking knows more)
    } catch (e) { const code = String((e && e.code) || 'an error'); if (code === 'dropped' && giveWay) { busy = false; const was = waits.get(k), gave = (w.gave || 0) + 1; if (was && was.act === 'make') { was.gave = gave; was.done.push(...w.done); } else queue(k, { ...w, gave, done: undefined, owed: false }, w.front).then((r) => { for (const f of w.done) f(r); }); next(); return; } say(`act:${code}`, `a record could not be ${w.act === 'drop' ? 'taken away' : 'made'} (${code}); its conversation opens as before`); out = { no: code, failed: true }; if (w.act === 'make' && code !== 'dropped') rest(k); }
    // a run was kept, and no clean record came of it: what stands may hold what was taken out of its lines
    if (w.kept && !windowNow(w) && !(out.made && !out.no && !(out.raw && window)) && !['none', 'deleted', 'dropped'].includes(out.no) && !stopped) try { if (await has()) { await ask({ op: 'drop', whose: [{ program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '' }] }); noteForce(w, null); } } catch (e) { say('kept', `a record of what was said in a window that has ended could not be taken away (${String((e && e.code) || 'an error')})`); }
    for (const f of w.done) f(out); busy = false; next();
  }
  /** a making that cannot succeed, or did not for the second time: not at each opening again */
  function rest(k, from = 1) { const n = Math.max(from, ((rests.get(k) || {}).n || 0) + 1); rests.set(k, { n, until: n > 1 ? clock.now() + Math.min(REST_MOST, REST_MS * 2 ** (n - 2)) : 0 }); if (rests.size > 2000) rests.delete(rests.keys().next().value); }
  /** what is owed of it is kept first, outside of the line: nobody else waits for that. With the same window it was asked already */
  async function owedOf(k, w) {
    if (w.files) return;   // (its program's own file has all of it)
    const window = windowNow(w); if (w.owed) { w.again = w.again || window !== w.asked; return; } if (!settle || (window && settled.get(k) === window) || (rests.get(k) || { until: 0 }).until > clock.now()) return;
    w.owed = true; w.asked = window; try { await settle(w); w.failed = false; if (window) { settled.set(k, window); if (settled.size > 2000) settled.delete(settled.keys().next().value); } } catch (e) { w.failed = true; const code = String((e && e.code) || 'an error'); say(`owed:${code}`, `what was said last in a conversation is not kept yet (${code}): it has no record until then, and opens as before`); } w.owed = false;
    if (w.again) { w.again = false; await owedOf(k, w); }   // (asked meanwhile by somebody who knows of another window, or of none)
  }
  /** `front`: somebody waits for it. The same conversation asked twice before its turn is one asking */
  function queue(k, w, front) { return new Promise((done) => { const was = waits.get(k); if (was && was.act === w.act) { Object.assign(was, w, { front: was.front || front, at: was.at, only: was.only === true && w.only === true, kept: was.kept === true || w.kept === true, done: [...was.done, done] }); if (was.act === 'make') owedOf(k, was).then(next); } else { const x = { ...w, front: !!front, at: turn++, done: [done] }; waits.set(k, x); if (x.act === 'make') owedOf(k, x).then(next); } next(); }); }
  /** THE STANDING CHECK, behind each making that a turn's end asked for (src/record-check.js): `list` = the list that the hub shows of it */
  const odd = new Map(); let checked = 0;
  async function check(w, r) {
    const mm = typeof w.list === 'function' ? w.list() : null, its = mm && r && !r.no && r.made ? CHECK.closedTurn(mm, { file: !!w.files }) : []; if (!its.length) return;
    const side = await CHECK.sideOf(its, { all: !w.files }), got = await api.tell(w, r.made, 'tail', { n: side.length + CHECK.MORE, cut: !!w.files }); if (!got) return; checked++;
    for (const d of CHECK.differ(side, got.rows)) { const k = `${w.program}, ${d.what}: ${d.how}`; odd.set(k, (odd.get(k) || 0) + 1); say(`odd:${k}`, `a card stands otherwise in a conversation's record than in the list that is shown (${k}); it is counted, and the list stands`); }
  }
  const api = {
    /** somebody opens it, or wants it as it stands now: `window` = the one that runs it, a value or a question → what the making says */
    make: (w, { front = true } = {}) => queue(keyOf(w), { act: 'make', ...w }, front),
    /** a turn of it has ended: a moment later its record goes on, not more often than every NEXT_MS */
    spoke(w) {
      const k = keyOf(w); if (stopped || bells.has(k) || (w.files && !keeps())) return; const id = typeof w.window === 'function' ? w.window() : w.window; if (id && clock.now() - ended.get(id) > OVER_MS) ended.delete(id);   // (it runs on: a hub that began anew had taken it for over. A word that comes late behind its end is none)
      const wait = Math.max(settleMs, nextMs - (clock.now() - (last.get(k) || -Infinity)));
      const t = clock.set(() => { bells.delete(k); api.make(w, { front: false }).then((r) => check(w, r)).catch(() => { }); }, wait); t?.unref?.(); bells.set(k, t);
    },
    /** it was deleted: its records, whatever their number → { n } | { no }: not now. A making of that very one ends; one of another's that takes longer than LONG_MS gives way and comes again behind it, GIVES times: then it is let through, and the deletion waits or is told «not now» */
    drop(whose) { for (const w of whose) for (const [k, t] of [...bells]) if (its(w, k)) { clock.clear(t); bells.delete(k); } const done = queue(`drop\0${whose.map(keyOf).join('\0')}`, { act: 'drop', whose }, true); wayFor(whose); return done; },
    /** a run of it was kept, or judged anew: its record, where it has one, is made of that */
    kept({ window = null, ...w }) { if (stopped) return null; if (window) { ended.delete(window); ended.set(window, clock.now()); if (ended.size > 2000) ended.delete(ended.keys().next().value); } rests.delete(keyOf(w)); return queue(keyOf(w), { act: 'make', ...w, only: true, kept: true }, false); },
    /** the record in force → { file, made } | null */
    async find(w) { try { return (await has()) ? (await ask({ op: 'find', program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '' })).found : null; } catch { return null; } },
    async sizes() { try { return (await has()) ? await ask({ op: 'sizes' }).then(({ n, bytes }) => ({ n, bytes, dir: opened })) : { no: no || 'stopped' }; } catch (e) { return { no: String((e && e.code) || 'an error') }; } },
    /** WHAT A WINDOW ASKS OF IT (src/record-reader.js), of the very record its list was drawn from → the answer, or null: that one is not in force any more, or it cannot be read now */
    async tell(w, made, what, q = {}) { const stem = FORM.stemOf(w); if (!stood || !made || force.get(stem) !== made || isGone(w.conv, w.program)) return null; try { return await answerer.ask({ op: what, file: fileOf(stem, made), ...q }); } catch (e) { say(`read:${(e && e.code) || ''}`, `a record could not be read (${String((e && e.code) || 'an error')}); its conversation opens as before`); return null; } },
    stop() { stopped = true; for (const t of bells.values()) clock.clear(t); bells.clear(); return Promise.all([maker.stop(), answerer.stop()]); },
    /** what the standing check has met since the start → { checked, odd: { kind of card and field: how often } } */
    odd: () => ({ checked, odd: Object.fromEntries(odd) }),
    /** …and how many records there are, for ⚙ Diagnostics: { n, bytes, checked, odd } | { no, checked, odd }: none are kept here · null for those two: no answer now, for something long is being made */
    async figures({ ms = 2000 } = {}) { const s = opened ? await within(api.sizes(), ms) : { n: 0, bytes: 0 }; return { ...(s ? (s.no ? { no: s.no } : { n: s.n, bytes: s.bytes }) : { n: null, bytes: null }), ...api.odd() }; },
    _state: () => ({ waits: waits.size, bells: bells.size, busy: !!busy, no, opened }),
  };
  return api;
}
/** what a program's records are made of, by what its harness says and never by its name: 'lines' = those that VibeSpace has of it · 'file' = its own transcript · null: it has none */
const sourceOf = (program) => { try { const from = require('../harnesses').get(program).store?.recordFrom; return from === 'file' ? from : from === 'lines' && makesOf(program) !== null ? from : null; } catch { return null; } };
/** …and may a window be drawn from it? */
const keepsOf = (program) => sourceOf(program) === 'lines';
/** …and may there be one of it? A program that is not known now (its plugin is off) had one perhaps */
const mayHave = (program) => { try { return !!require('../harnesses').get(program).store?.recordFrom; } catch { return true; } };
/** which reader says what its lines made, by name, for the thread that makes the record has no registry of plugins → '' : none says it · null: one that the thread does not know, and then there is no record, for it would lack those cards */
function makesOf(program) { const f = require('../harnesses').get(program).artifactsOf, READERS = require('../harnesses/artifacts-of.js'); return typeof f !== 'function' ? '' : Object.keys(READERS).find((k) => READERS[k] === f) || null; }
/** …of a program with a file of its own: where that may stand, none while its storage does not answer; its folder; and what the hub knows of its rows that the file does not say (src/history-pass.js withInputs) */
function ofFile(session, conv) {
  const { store } = require('../harnesses').get(session.backend), files = () => { const all = store.placesOf(conv, session.cwd), { fileStorageHung } = require('../adapters/codex.js'); return all.some((f) => fileStorageHung(f)) ? [] : all; }, [own] = store.placesOf(conv, session.cwd);
  return { files, folder: own ? path.basename(path.dirname(own)) : '', inputs: () => ({ ...require('../transcript-service.js').walkInputs(conv), sent: Object.values(require('../sent-provenance.js').sentFor(conv)).flat().sort((a, b) => a.at - b.at) }) };   // (sent: of every conversation this one goes on from too, for a branch's file has their records. What a press handed to a running turn stands in the record as the file has it, `handedBy`: who draws leaves it out where the hub's own cards of that press stand, as the older pages do)
}
/** whose record a session's is → { program, conv, window } | null: a terminal, one on another machine, one that has no id yet, a branch that waits, a program that has none */
function whoseOf(session, activeSessions) {
  if (!session || session.host || session.mode !== 'chat' || !sourceOf(session.backend)) return null; const conv = require('../claude-lock-capture.js').addressableId(session); if (!conv) return null;
  return { program: session.backend, conv, ...(sourceOf(session.backend) === 'file' ? ofFile(session, conv) : {}), list: () => (session._historyLoaded ? session._normalizer : null), window: () => { for (const [id, s] of activeSessions) if (s === session) return id; return null; } };
}
let current = null, sessions = new Map();
const installed = () => current;
/** the hub's one owner, begun with it: nothing is opened and no thread runs before the first conversation asks */
function begin({ rootDir, dataDir, buffersDir, activeSessions, throwaway = null, log, serverSetting = () => undefined }) {
  sessions = activeSessions; const own = throwaway ? { root: rootDir } : null, LINES = require('./own-lines-store.js'), windowOf = (w, over = () => false) => { for (const [id, s] of sessions) { const x = over(id) ? null : whoseOf(s, sessions); if (x && x.program === w.program && x.conv === w.conv) return id; } return null; };
  current = create({ dataDir, buffersDir, log, windowOf, keeps: () => { try { return serverSetting('history.keepCopies') !== false; } catch { return true; } }, settle: (w) => LINES.settled(buffersDir, w.program, w.conv, (id) => sessions.has(id)), place: () => placeOf({ dataDir, home: require('os').homedir(), own, ...here() }) });
  LINES.listen((dir, program, conv, window) => { if (current && path.resolve(dir) === path.resolve(dataDir) && keepsOf(program)) current.kept({ program, conv, window }).catch?.(() => { }); });
  return current;
}
/** a turn of a conversation has ended */
const turnEnded = (session) => { const w = current && whoseOf(session, sessions); if (w) current.spoke(w); };
module.exports = { create, within, placeOf, here, sourceOf, keepsOf, mayHave, makesOf, whoseOf, begin, turnEnded, install: (r) => (current = r), installed };
