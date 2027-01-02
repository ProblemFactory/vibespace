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

const AGAIN_MS = 60000, LONG_MS = 2000, GIVES = 2, SETTLE_MS = 1500, NEXT_MS = 10000, ASK_MS = 120000, ANSWER_MS = 15000, REST_MS = 5 * 60000, REST_MOST = 60 * 60000, END_MS = 5000, OVER_MS = 10000, LOOK_MS = 30 * 60000, OWN_FIRST_MS = 20000, WORKER = path.join(__dirname, '..', 'record-worker.js');
/** → { dir: the folder of all records of this machine, of: whose are ours in it } (the maker's thread puts the two together: a data folder may stand on a drive that does not answer), or { why } */
function placeOf({ dataDir, home, uid, mountinfo = '', varTmp, own = null, lstat, readlink, facts }) {
  const LI = require('../local-index.js'), p = LI.indexPlaceOf({ home, uid, mountinfo, xdgRuntimeDir: '', varTmp, own, lstat, readlink, facts }); return p.dir ? { dir: path.join(p.dir, 'db'), of: path.resolve(dataDir) } : { why: p.why };
}
const here = () => { const lstat = (p) => { try { return { symlink: fs.lstatSync(p).isSymbolicLink() }; } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } }, facts = (p) => { try { const st = fs.lstatSync(p); return { exists: true, symlink: st.isSymbolicLink(), dir: st.isDirectory(), uid: st.uid, mode: st.mode & 0o7777 }; } catch { return { exists: false }; } }; let mountinfo = ''; try { mountinfo = fs.readFileSync('/proc/self/mountinfo', 'utf8'); } catch { /* no mount table here */ } return { uid: process.getuid ? process.getuid() : null, mountinfo, lstat, readlink: (p) => fs.readlinkSync(p), facts }; };

const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, null); t.unref?.(); })]).finally(() => clearTimeout(t)); };
/** `place`: → { dir } | { why } · `settle(w)`: what of it is still owed is kept, or it throws · `windowOf(w, over)`: the one that runs it, where the asking does not say (`over(id)`: that one has ended) · `isGone(id, program)`: was it deleted · `ours`: our own lines, { keep(w), copies(w) → [{ file, run, part }], sync(w) } · `isHung(file)`: does its drive give no answer · `keeps()`: may one be made of a program's own file (the person's setting) · `asOpened(w)`: the asking that an opening of it would make, with its files · `standsNow(w)`: does a file of it stand anywhere, or a window run it, of a program whose conversations are lists of files (`standsSomewhere`) · `start(file)`: the thread (a suite's own) */
function create({ dataDir, buffersDir, place, isGone = (id, p) => require('./deleted-list.js').isGone(id, p), digestGone = (d) => require('./deleted-list.js').digestGone(d), windowOf = () => null, log = (l) => console.warn(l), start = null, settle = null, clock = { set: setTimeout, clear: clearTimeout, now: Date.now }, most = null, ours = null, isHung = () => false, keeps = () => true, asOpened = () => null, standsNow = async () => ({ at: undefined }), settleMs = SETTLE_MS, nextMs = NEXT_MS } = {}) {
  const standsOf = (w) => Promise.resolve(standsNow(w)).catch(() => ({ at: undefined })), asItIs = (r) => `${r.made} ${r.cards} ${r.bytes}`, fileName = (f) => path.basename(String(f || '')).replace(/\.zst$/, '');
  let opened = null, stood = null, no = null, noAt = 0, stopped = false, busy = false, doing = null, since = 0, giveWay = false, turn = 0, looking = false, lookedAt = -Infinity; const sure = new Map(), going = new Map(), known = new Map(); const waits = new Map(), said = new Set(), last = new Map(), bells = new Map(), openings = new Map(), force = new Map(), rests = new Map(), settled = new Map(), ended = new Map();   // force: a record's stem → which one is in force, as its last making said · rests: one whose making failed → { until, n } · settled: → the window with which it was last asked what is owed · ended: the windows whose lines were kept → when · sure: a record that stands on beside its copy, for it says more → as it was then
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
      w.on('message', (m) => { if (m && m.ev === 'memory') return; const c = calls.get(m.id); if (!c) return; clock.clear(c.t); if (m.moves) { for (const x of calls.values()) { clock.clear(x.t); x.t = clock.set(x.late, askMs); x.t?.unref?.(); } return; } calls.delete(m.id); if (m.ok) c.yes(m); else c.no(Object.assign(new Error('the thread of the records could not do it'), { code: m.code })); });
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
    try { const { digests, its = [] } = await ask({ op: 'whose' }), dead = digests.filter((d) => digestGone(d)), went = new Set(dead.length ? (await ownFirst(dead), (await ask({ op: 'drop-who', digests: dead })).went || []).map((x) => x.stem) : []); known.clear(); for (const r of its) if (!dead.includes(r.who) && !went.has(r.stem)) known.set(r.who, [...(known.get(r.who) || []), r]); } catch (e) { say('dead', `the records of deleted conversations could not be looked for (${String((e && e.code) || 'an error')})`); }
    return !!opened;
  }
  const fileOf = (stem, made) => path.join(stood, FORM.fileOf(stem, made));   // (`stood`: as the folder was opened last, for the answerer reads on while the maker's thread is begun anew)
  /** which record of it is in force by now; whoever still reads the one before lets it go */
  function noteForce(w, r) { const stem = FORM.stemOf(w), was = force.get(stem) || 0, now = (r && r.made) || 0; if (r && r.its) noteIts(digestOf(w.conv), r.its); if (was && was !== now && opened && answerer.runs()) answerer.ask({ op: 'let-go', file: fileOf(stem, was) }).catch(() => { }); if (now) force.set(stem, now); else force.delete(stem); if (force.size > 5000) force.delete(force.keys().next().value); }
  /** what there is of conversations' own files, by their digests: an opening asks it, and waits for no thread */
  const noteIts = (who, its) => { if (its.length) known.set(who, its); else known.delete(who); }, unknow = (stem) => { for (const [who, l] of known) if (l.some((r) => r.stem === stem)) { noteIts(who, l.filter((r) => r.stem !== stem)); return; } };
  /** does a drive on which one of those files stands give no answer just now */
  const hungNow = () => { const roots = new Map(); for (const l of known.values()) for (const r of l) roots.set(path.dirname(path.dirname(r.src)), r.src); return roots.size > 0 && [...roots.values()].some((f) => isHung(f)); };
  const wentAway = (went) => { for (const x of went || []) { unknow(x.stem); if (force.get(x.stem) === x.made) force.delete(x.stem); if (opened && answerer.runs()) answerer.ask({ op: 'let-go', file: fileOf(x.stem, x.made) }).catch(() => { }); } }, digestOf = (conv) => require('./deleted-list.js').digestOf(conv);
  /** a deletion waits behind what is being made: of that very conversation it ends at once, of another's once it has run for LONG_MS, and comes again behind the deletion; GIVES times, then it is let through */
  function wayFor(whose) {
    if (!busy || doing.act !== 'make') return; const its1 = doing, own = whose.some((w) => its(w, busy)), end = () => { if (busy && doing === its1 && maker.runs() && (own || (its1.gave || 0) < GIVES)) { giveWay = !own; maker.stop('dropped'); } }, left = own ? 0 : LONG_MS - (clock.now() - since);
    if (left <= 0) end(); else clock.set(end, left)?.unref?.();
  }
  /** which files it is made of now → { files, gap? } | { no } */
  const filesOf = async (w) => { const r = await w.files(); return Array.isArray(r) ? (r.length || w.copies ? { files: r } : { no: 'storage' }) : r; };
  /** the line: who waits for an answer first, then the one that has waited longest */
  async function next() {
    if (busy || stopped) return; const ready = [...waits].filter(([, w]) => !w.owed).sort((a, b) => b[1].front - a[1].front || a[1].at - b[1].at)[0]; if (!ready) return;
    const [k, w] = ready; busy = k; doing = w; since = clock.now(); giveWay = false; waits.delete(k); let out = null, window = null, named = null, fill = null; for (const x of waits.values()) if (x.act === 'drop' && !x.whose.some((d) => its(d, k))) wayFor(x.whose);
    try {
      if (w.act === 'drop') { const there = await has(); for (const x of w.whose) { noteForce(x, null); known.delete(digestOf(x.conv)); } if (!there) out = { no: no || 'stopped' }; else { const digests = w.whose.map((x) => digestOf(x.conv)); await ownFirst(digests); const { n } = await ask({ op: 'drop', whose: w.whose }), more = await ask({ op: 'drop-who', digests }); wentAway(more.went); out = { n: n + (more.n || 0) }; } }
      else if (isGone(w.conv, w.program)) out = { no: 'deleted' };
      else if (w.failed) { out = { no: 'owed', failed: true }; rest(k); last.set(k, clock.now()); }
      else if ((rests.get(k) || { until: 0 }).until > clock.now()) out = { no: 'rests' };
      else if (!(await has())) out = { no: no || 'stopped' };
      else if (w.files && !w.copies && !keeps()) out = { no: 'off' };
      else if (w.files && !w.copies && (named = await filesOf(w)).no) out = { no: named.no };
      else if (!w.files && (fill = await fillOf(w, windowNow(w), dataDir)) && fill.no) out = { no: fill.no };
      else {
        if (w.files && !named) named = await filesOf(w);
        window = w.files ? null : windowNow(w); out = await ask({ op: 'make', program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '', who: digestOf(w.conv), makes: w.files && !w.by ? '' : makesOf(w.program) || '', only: w.only === true, idle: w.idle || '', hung: hungNow(), ...(w.files ? { easy: w.easy === true, whose: { conv: w.conv, cwd: w.cwd || '', name: w.name || '', folder: w.folder || '', ...(w.host ? { far: w.host } : {}), ...(w.by ? { from: [...new Set([...named.files.map((f) => f.threadId), ...(named.helperOf || [])])].filter((id) => id !== w.conv).map(digestOf), ...(named.helperOf ? { helper: true } : {}) } : {}) } } : {}), where: w.files ? { files: named.files, ...(w.by ? { by: w.by, gap: named.gap || null } : {}), conv: w.conv, inputs: w.inputs ? w.inputs() : null, copies: w.copies || null, copied: w.copied || [], recs: w.recs || [], parts: w.parts || [] } : { dataDir, buffersDir, program: w.program, conv: w.conv, window, sent: sentOf(w.conv), ...(fill ? { fill } : {}) } }); noteForce(w, out); wentAway(out.went); if (nowhere(fill)) out.gone = true;   // (none of its homes has it: what there is of it is ours)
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
  /** the record of a branch whose own files are gone goes with its parent's, for it has the parent's words: what is the branch's own is kept first. In OWN_FIRST_MS, or the deletion does not wait for it */
  async function ownFirst(digests) {
    if (!ours) return; const all = async () => { for (const b of (await ask({ op: 'branches', digests })).its) { const s = await standsOf(b); if (b.lost ? !s.runs && s.at === undefined : s.runs || s.at === undefined) continue; await api.gone({ program: b.program, conv: b.conv, cwd: b.cwd, name: b.name, folder: '' }, { at: s.runs ? b.at : s.at && !b.lost && fileName(s.at) !== fileName(b.at) ? null : s.at, make: false }); } };   // (another file of it stands: what this one's record has more goes with it all the same)
    await within(all().catch((e) => { say('first', `what is a branch's own could not be kept before its parent was deleted (${String((e && e.code) || 'an error')})`); }), OWN_FIRST_MS);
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
  function queue(k, w, front) { return new Promise((done) => { const was = waits.get(k); if (was && was.act === w.act) { Object.assign(was, w, { front: was.front || front, at: was.at, only: was.only === true && w.only === true, easy: was.easy === true && w.easy === true, idle: was.idle && w.idle ? w.idle : '', kept: was.kept === true || w.kept === true, done: [...was.done, done] }); if (was.act === 'make') owedOf(k, was).then(next); } else { const x = { ...w, front: !!front, at: turn++, done: [done] }; waits.set(k, x); if (x.act === 'make') owedOf(k, x).then(next); } next(); }); }
  /** THE STANDING CHECK, behind each making that a turn's end asked for (src/record-check.js): `list` = the list that the hub shows of it */
  const odd = new Map(); let checked = 0;
  async function check(w, r) {
    const mm = typeof w.list === 'function' ? w.list() : null, file = w.files ? w.by || true : false, its = mm && r && !r.no && r.made ? CHECK.closedTurn(mm, { file }) : []; if (!its.length) return;
    const side = await CHECK.sideOf(its, { all: !w.files, file }), got = await api.tell(w, r.made, 'tail', { n: side.length + CHECK.MORE, cut: file }); if (!got) return; checked++;
    for (const d of CHECK.differ(side, got.rows, { has: (id) => !!mm.toolCallMessageIds && mm.toolCallMessageIds.has(id), two: file === 'rollout' })) { const k = `${w.program}, ${d.what}: ${d.how}`; odd.set(k, (odd.get(k) || 0) + 1); say(`odd:${k}`, `a card stands otherwise in a conversation's record than in the list that is shown (${k}); it is counted, and the list stands`); }
  }
  const api = {
    /** somebody opens it, or wants it as it stands now: `window` = the one that runs it, a value or a question → what the making says */
    make: (w, { front = true } = {}) => queue(keyOf(w), { act: 'make', ...w }, front),
    /** WHAT NOBODY WAITS FOR (src/server/idle-copies.js, src/server/search-kept.js): behind everybody, and in its part of the room alone (src/record-store.js) → as a making says it, or { no: 'full' }. `once`: past that, to be read, and then `letGo`, unless somebody opened it meanwhile */
    idle: (w, { once = false } = {}) => api.make({ ...w, idle: once ? 'once' : 'keep' }, { front: false }),
    async letGo(w, made) { try { if (opened) wentAway((await ask({ op: 'let-go-of', stem: FORM.stemOf(w), made })).went); } catch { /* it goes before any other, for none is older */ } },
    /** …and how our own lines of it stand, for who has read them once (`''`: that cannot be said) */
    standsAs: (w) => (ours && ours.stands ? ours.stands(w) : Promise.resolve('')),
    /** whose have one, and is there room for more of those → { full, has(w) } | null: none are kept now */
    async room() { try { if (!(await has())) return null; const { full, stems } = await ask({ op: 'room' }), l = new Set(stems); return { full, has: (w) => l.has(FORM.stemOf(w)) }; } catch { return null; } },
    /** a turn of it has ended: a moment later its record goes on, not more often than every NEXT_MS */
    spoke(w) {
      const k = keyOf(w); if (stopped || bells.has(k) || (w.files && !keeps())) return; const id = typeof w.window === 'function' ? w.window() : w.window; if (id && clock.now() - ended.get(id) > OVER_MS) ended.delete(id);   // (it runs on: a hub that began anew had taken it for over. A word that comes late behind its end is none)
      const wait = Math.max(settleMs, nextMs - (clock.now() - (last.get(k) || -Infinity)));
      const t = clock.set(() => { bells.delete(k); api.make(w, { front: false }).then((r) => check(w, r)).catch(() => { }); }, wait); t?.unref?.(); bells.set(k, t);
    },
    /** somebody opened it, of a program with a file of its own: it has a record from then on, and one that it has takes in what was said elsewhere since; made when nobody waits for anything, and not made anew for a new version alone */
    opened(w) { const k = keyOf(w); if (stopped || bells.has(k) || waits.has(k) || openings.has(k)) return; const t = clock.set(() => { openings.delete(k); api.make({ ...w, easy: true }, { front: false }).catch(() => { }); }, nextMs); t?.unref?.(); openings.set(k, t); },
    /** WHAT VIBESPACE HAS OF A CONVERSATION whose own file is not there: → { rec: { w, made } | null: a record of that file, to be read as it stands (one that is lost to it last), more: there are others beside it, copies: is it among our own lines, no: why no record can be asked for now } */
    async holds(w) {
      const copies = ours ? (await ours.copies(w)).length > 0 : false; let why = null; try { if (!(await has())) why = no || 'stopped'; } catch (e) { why = String((e && e.code) || 'an error'); } if (why) return { rec: null, more: false, copies, no: why };
      const l = (known.get(digestOf(w.conv)) || []).filter((x) => x.program === w.program).sort((a, b) => a.lost - b.lost || b.bytes - a.bytes), [x] = l;
      if (!x) return { rec: null, more: false, copies }; if (!force.has(x.stem)) force.set(x.stem, x.made); return { rec: { w: { ...w, folder: x.folder, stem: x.stem }, made: force.get(x.stem) }, more: l.length > 1, copies };
    },
    /** DOES ITS PROGRAM HAVE IT ANYWHERE HERE, of one whose own transcript fills what our lines have not → true · false: in none of its homes · null: they could not all be looked at now · undefined: a window runs it, or that is not known of this program */
    async held(w) { const f = windowNow(w) ? null : await fillOf(w, null, dataDir); return !f ? undefined : f.no ? null : !nowhere(f); },
    /** where its files stood that were read here */
    places: (conv) => (known.get(digestOf(conv)) || []).filter((x) => !x.lost).map((x) => x.src),
    /** as far as somebody has looked: does a file of this conversation stand, or a drive with it that is away (its copy is an older state of it then, and no row of the list) */
    stands: (conv) => (known.get(digestOf(conv)) || []).some((x) => !x.lost && x.gone === false && x.cards > 0),
    /** ITS PROGRAM'S OWN FILE IS GONE, or it has not all of it any more: what each of its records has is laid among our own lines, never over what has more, and where no file of it stands its record is made of those → as a making says it, or { no }: why not.
     *  One that cannot be kept stays as it is, keeps none of the others back, and is laid into that record as it stands; so is each of them where the person wants none kept. `at`: where a file of it stands that says nothing; `make` false: they are kept, and the record is made by whoever opens it next, for a window reads the one that stands */
    async gone(w, { at = null, make = true } = {}) {
      const k = digestOf(w.conv), stem = FORM.stemOf(w), code = (e) => String((e && e.code) || 'an error'), torn = (e) => { const m = /^SQLITE_(\d+)$/.exec(code(e)); return !!m && [11, 26].includes(Number(m[1]) & 0xff); };   // (SQLITE_CORRUPT, SQLITE_NOTADB)
      /** what one record has that nobody has, among our own lines → why not, or null: it is. `here`: the records of files of it that stand · `more`: those that say more than their copies do, and none of these has anything that they have not (`own`: src/record-copy.js against) */
      const keepOne = async (r, here, more) => {
        if (r.helper) return 'helper';   // (its file begins with its parent's own words, and no line says which: they would stand where a deletion of the parent does not look. Its record does, and goes with the parent's)
        const all = await ours.copies(w), j = await ask({ op: 'against', file: r.file, kept: all.map((c) => c.file), than: here.map((x) => x.file) }).catch((e) => { if (!torn(e)) throw e; return r.branch ? null : { less: [], rest: null, all: true }; }); if (!j) return 'broken'; const says = () => { if (j.own && j.rest && !j.old && !j.less.some(Boolean)) more.add(r.stem); }; if (j.rest && !j.rest.length) { if (all.length) { await ours.sync?.(w); says(); } return all.length || here.length ? null : 'nothing-said'; }
        const over = here.length ? null : all.find((c, i) => j.less[i] === false), part = !!j.own || (!over && !j.all), page = (from, spans = j.own && over ? j.own : part ? j.rest || j.own : null) => answerer.ask({ op: 'lines', file: r.file, from, spans }), head = await page(0); if (!head.run) return 'no-sign';
        let run = over ? over.run : head.run; for (let n = 2; !over && all.some((c) => c.run === run); n++) run = `${head.run}.${n}`;
        const name = w.name || require('../record-copy.js').nameIn((part && !j.own ? await page(0, null) : head).lines), kept = await ours.keep({ ...w, name, run, part, source: async function* source() { for (let x = head; ;) { if (x.lines.length) yield x.lines; if (x.torn) yield [require('../record-copy.js').GAP]; if (x.next === null) return; try { x = await page(x.next); } catch (e) { if (!torn(e)) throw e; yield [require('../record-copy.js').GAP]; return; } } } });   // (a page of it is broken: what stands in front of that, and that something is missing)
        if (kept.kept) says(); return kept.failed || (kept.kept ? null : kept.why);
      };
      const failed = (e) => { say(`gone:${code(e)}`, `a conversation whose file is gone could not be kept (${code(e)}); it is tried again`); return code(e); }, drop = async (x) => wentAway((await ask({ op: 'drop-stem', stem: x })).went);
      /** every one of them → { copied: the stems of those that our own lines have by now, left: the files of those that they have not, why: one could not be } | { no } */
      const keepAll = async () => {
        if (!ours || !(await has())) return { no: no || 'stopped' }; if (isGone(w.conv, w.program)) return { no: 'deleted' };
        const look = async () => { const r = (await ask({ op: 'of-file', who: k })).its.filter((x) => x.program === w.program).map((x) => (x.list && x.gone !== false ? { ...x, gone: at === null } : x)); noteIts(k, r); return r; }; let its = await look();   // (a list of files: whoever asks has looked for them)
        const less = its.filter((r) => !r.lost && !r.gone && (at ? r.src === at : r.less));   // (one of another folder's file is held against that one alone)
        for (const r of less) { const { went } = await ask({ op: 'moved', stem: r.stem, src: at || r.src }); wentAway(went); if (went && !at) await api.make({ ...(asOpened(w) || w), folder: r.folder, files: () => [r.src] }); } if (less.length) its = await look();   // (what the file has now is known first, or all of it would be written for the one line that it lacks)
        const owed = its.filter((r) => r.lost || r.gone).sort((a, b) => a.made - b.made), here = its.filter((r) => !r.lost && !r.gone && r.cards > 0), copied = [], left = [], more = new Set(); let why = owed.length && !keeps() ? 'off' : null, torn1 = false;
        for (const r of owed) {
          if (r.list && sure.get(r.stem) === asItIs(r)) { more.add(r.stem); copied.push(r.stem); continue; }   // (looked at before, as it is now)
          const not = why === 'off' ? why : await keepOne(r, here, more).catch((e) => { const c = failed(e); return torn(e) ? 'broken' : c; }); if (not === 'deleted') return { no: not };
          if (not === 'nothing-said' || not === 'broken') { torn1 = torn1 || not === 'broken'; await drop(r.stem); } else if (not) { why = why || not; left.push(r.file); if (r.list) { more.add(r.stem); if (not === 'helper') sure.set(r.stem, asItIs(r)); } } else { copied.push(r.stem); if (more.has(r.stem)) sure.set(r.stem, asItIs(r)); }   // (nobody said anything in it, or nothing of it can be read any more: there is nothing to keep. One of a list that is not kept is shown as it stands, and nothing is made of it: a record made of copies is no list's any more, and the next one would be made without it)
        }
        if (!here.length) return { copied, left, why: why || (torn1 ? 'broken' : null), more: left.length || !owed.some((r) => r.lost) ? owed.find((r) => r.list && more.has(r.stem)) || null : null }; for (const x of copied) await drop(x); return { no: 'storage' };   // (a file of it stands, or nobody can say that it does not)
      };
      if (!going.has(k)) going.set(k, keepAll().catch((e) => ({ no: failed(e) })).finally(() => going.delete(k)));
      const r = await going.get(k); if (r.no || !make) return r; if (r.more) return { made: r.more.made, how: 'none', cards: r.more.cards, gone: true };   // (a branch: its record has its parent's words beside its own, which a copy has not. It is shown for as long as it stands: a deletion of the parent takes it)
      try {
        const copies = await ours.copies(w), of = (part) => copies.filter((c) => !!c.part === part).map((c) => c.file); if (!copies.length && r.left.length < 2) return { no: r.why || 'none' };   // (one record alone is shown as it stands)
        const m = await api.make({ ...w, by: undefined, files: () => [], copies: of(false), parts: of(true), copied: r.copied, recs: r.left }); if (m.made && !m.no) for (const x of r.copied) if (x !== stem) await drop(x);   // (made of one file under another folder's name; a part behind what it is a part of)
        return m;
      } catch (e) { return { no: failed(e) }; }
    },
    /** …looked for: not more often than every LOOK_MS, whoever asks. `standsIn()`: one walk of all files, asked only where something is missing → (program, conversation) → its path · null: nowhere · undefined: not known */
    async look(standsIn) {
      if (stopped || looking || !ours || !opened || clock.now() - lookedAt < LOOK_MS || hungNow()) return 0; looking = true; lookedAt = clock.now(); let n = 0;   // (`opened`: none was asked for yet since this hub began, and no folder is opened for a look alone)
      try {
        const { gone: all, rest, lists = [] } = await ask({ op: 'missing' }), away = new Set(lists.map((x) => x.stem)), unsure = new Set(), stands = (x) => { x.gone = false; }; for (const l of known.values()) for (const x of l) if (x.list && !away.has(x.stem)) stands(x);
        for (const x of lists) {   // (made of a list of files, the last of which does not stand where it stood: packed or filed away it does elsewhere)
          if (stopped) return n; if (sure.get(x.stem) === asItIs(x)) continue; const w1 = { program: x.program, conv: x.conv, cwd: x.cwd, name: x.name, folder: '' }, s = await standsOf(w1); if (s.runs || s.at === undefined) { unsure.add(x.conv); continue; }
          if (s.at) {
            if (fileName(s.at) === fileName(x.src)) { const { went } = await ask({ op: 'moved', stem: x.stem, src: s.at }); if (went) { wentAway(went); await api.gone(w1, { at: s.at, make: false }); continue; } for (const y of known.get(digestOf(x.conv)) || []) if (y.stem === x.stem) stands(y); continue; }   // (it is not asked for again)
            await api.make({ ...(asOpened(x) || w1) }, { front: false }); await api.gone(w1, { at: s.at, make: false }); continue;   // (another file of it stands: one that goes on from this one, or an earlier one. What that has is read, and what it lacks is kept)
          }
          if (!keeps()) { for (const y of (await ask({ op: 'of-file', who: digestOf(x.conv) })).its) if (y.program === x.program && (y.stem === x.stem || y.lost)) wentAway((await ask({ op: 'drop-stem', stem: y.stem })).went); continue; }   // (the person wants none kept: nobody has a row by which to delete what was read of it, and so it goes)
          const r = await api.gone(w1); if (r.made && !r.no) n++;
        }
        const fine = new Set(rest), missing = all.filter((x) => x.conv); for (const l of known.values()) for (const x of l) if (fine.has(x.stem)) x.gone = false; if (!missing.length || !keeps()) return n; const at = await standsIn();
        for (const x of missing) {
          if (stopped) break; if (unsure.has(x.conv)) continue; const f = x.lost ? null : x.less ? x.src : at(x.program, x.conv); if (f === undefined) continue; if (f) { const { went } = await ask({ op: 'moved', stem: x.stem, src: f }); if (!went && !x.less) continue; wentAway(went); if (went) await api.make({ ...(asOpened(x) || x), folder: x.folder, files: () => [f] }); }   // (what stands there has not all that was read: it is read, and what it lacks is kept)
          const r = await api.gone({ program: x.program, conv: x.conv, cwd: x.cwd, name: x.name, folder: x.folder }); if (r.made && !r.no) n++;
        }
      } catch (e) { say('look', `the conversations whose file is gone could not be looked for (${String((e && e.code) || 'an error')})`); } finally { looking = false; }
      return n;
    },
    /** it was deleted: its records, whatever their number → { n } | { no }: not now. A making of that very one ends; one of another's that takes longer than LONG_MS gives way and comes again behind it, GIVES times: then it is let through, and the deletion waits or is told «not now» */
    drop(whose) { for (const w of whose) for (const m of [bells, openings]) for (const [k, t] of [...m]) if (its(w, k)) { clock.clear(t); m.delete(k); } const done = queue(`drop\0${whose.map(keyOf).join('\0')}`, { act: 'drop', whose }, true); wayFor(whose); return done; },
    /** a run of it was kept, or judged anew: its record, where it has one, is made of that */
    kept({ window = null, ...w }) { if (stopped) return null; if (window) { ended.delete(window); ended.set(window, clock.now()); if (ended.size > 2000) ended.delete(ended.keys().next().value); } rests.delete(keyOf(w)); return queue(keyOf(w), { act: 'make', ...w, only: true, kept: true }, false); },
    /** the record in force → { file, made } | null */
    async find(w) { try { return (await has()) ? (await ask({ op: 'find', program: w.program, host: w.host || '', conv: w.conv, folder: w.folder || '' })).found : null; } catch { return null; } },
    async sizes() { try { return (await has()) ? await ask({ op: 'sizes' }).then(({ n, bytes }) => ({ n, bytes, dir: opened })) : { no: no || 'stopped' }; } catch (e) { return { no: String((e && e.code) || 'an error') }; } },
    /** WHAT A WINDOW ASKS OF IT (src/record-reader.js), of the very record its list was drawn from → the answer, or null: that one is not in force any more, or it cannot be read now */
    async tell(w, made, what, q = {}) { const stem = w.stem || FORM.stemOf(w); if (!stood || !made || force.get(stem) !== made || isGone(w.conv, w.program)) return null; try { return await answerer.ask({ op: what, file: fileOf(stem, made), ...q }); } catch (e) { say(`read:${(e && e.code) || ''}`, `a record could not be read (${String((e && e.code) || 'an error')}); its conversation opens as before`); return null; } },
    stop() { stopped = true; for (const m of [bells, openings]) { for (const t of m.values()) clock.clear(t); m.clear(); } return Promise.all([maker.stop(), answerer.stop()]); },
    /** what the standing check has met since the start → { checked, odd: { kind of card and field: how often } } */
    odd: () => ({ checked, odd: Object.fromEntries(odd) }),
    /** …and how many records there are, for ⚙ Diagnostics: { n, bytes, checked, odd } | { no, checked, odd }: none are kept here · null for those two: no answer now, for something long is being made */
    async figures({ ms = 2000 } = {}) { const s = opened ? await within(api.sizes(), ms) : { n: 0, bytes: 0 }; return { ...(s ? (s.no ? { no: s.no } : { n: s.n, bytes: s.bytes }) : { n: null, bytes: null }), ...api.odd() }; },
    keepsCopies: () => keeps(),
    _state: () => ({ waits: waits.size, bells: bells.size, busy: !!busy, no, opened }),
  };
  return api;
}
/** what a program's records are made of, by what its harness says and never by its name: 'lines' = those that VibeSpace has of it · 'file' = its own transcript · null: it has none */
const sourceOf = (program) => { try { const from = require('../harnesses').get(program).store?.recordFrom; return from === 'file' ? from : from === 'lines' && makesOf(program) !== null ? from : null; } catch { return null; } };
/** …of a program whose own transcript fills what our lines have not: where that may stand, asked at each making (of a window that runs in its account's home, where the asking says which that is) → { by, homes } | { no } | null: it has none */
const fillOf = async (w, window, dataDir) => { let store = null; try { store = require('../harnesses').get(w.program).store; } catch { return null; } return store && typeof store.recordFill === 'function' ? store.recordFill(w.conv, { dataDir, ...(window && w.account !== undefined ? { account: w.account } : {}) }) : null; };
const nowhere = (fill) => !!fill && (fill.kept === true || (Array.isArray(fill.homes) && !fill.homes.length));
/** …and may a window be drawn from it? */
const keepsOf = (program) => sourceOf(program) === 'lines';
/** …of a program with a file of its own: as soon as its harness says that its records are what a window reads of the same files (`recordOpens`) */
const opensOf = (program) => { try { return sourceOf(program) === 'file' && require('../harnesses').get(program).store.recordOpens === true; } catch { return false; } };
/** …and of a paired machine's, made of the copies that are here (`recordFar`) */
const farOf = (program) => { try { return opensOf(program) && require('../harnesses').get(program).store.recordFar === true; } catch { return false; } };
/** …and may there be one of it? A program that is not known now (its plugin is off) had one perhaps */
const mayHave = (program) => { try { return !!require('../harnesses').get(program).store?.recordFrom; } catch { return true; } };
/** which reader says what its lines made, by name, for the thread that makes the record has no registry of plugins (`recordMakes`: that of its lines, where the harness's own reader reads its transcript too) → '' : none says it · null: one that the thread does not know, and then there is no record, for it would lack those cards */
function makesOf(program) { const { artifactsOf: f, store } = require('../harnesses').get(program), READERS = require('../harnesses/artifacts-of.js'), named = store && store.recordMakes; return named ? (typeof READERS[named] === 'function' ? named : null) : typeof f !== 'function' ? '' : Object.keys(READERS).find((k) => READERS[k] === f) || null; }
const FAR = `${path.sep}remote-jsonl${path.sep}`;   // (a paired machine's transcript, copied here: no file of this machine's, and it goes and comes)
/** who sent what of these conversations, and of those that they go on from, in the order of time: no line of a program says that VibeSpace itself sent it */
const sentOf = (...convs) => { const sent = require('../sent-provenance.js').sentFor; return convs.flatMap((id) => Object.values(sent(id)).flat()).sort((a, b) => a.at - b.at); };
/** …of a program whose conversation is a LIST of files (`recordFiles`): which ones, asked behind the turn, for the hub may have to look for one; whose they are beside its own, for a branch's record has the words of the one it went on from; no folder is part of whose record it is; and who sent what, of all of them */
function ofList(session, conv, store, host = '') {
  const of = new Set([conv]);
  return { by: store.recordBy, files: async () => { const r = await store.recordFiles(conv, session.forkedFrom || [], { host }); for (const f of r.files || []) of.add(f.threadId); return r; }, folder: '', inputs: () => ({ sent: sentOf(...of) }) };
}
/** …of a program with a file of its own: where that may stand, none while its storage does not answer; its folder; and what the hub knows of its rows that the file does not say (src/history-pass.js withInputs) */
function ofFile(session, conv, host = '') {
  const { store } = require('../harnesses').get(session.backend); if (typeof store.recordFiles === 'function') return ofList(session, conv, store, host); const files = () => { const all = store.placesOf(conv, session.cwd).filter((f) => !f.includes(FAR)), { fileStorageHung } = require('../adapters/codex.js'); return all.some((f) => fileStorageHung(f)) ? [] : all; }, [own] = store.placesOf(conv, session.cwd);
  return { files, folder: own ? path.basename(path.dirname(own)) : '', inputs: () => ({ ...require('../transcript-service.js').walkInputs(conv), sent: sentOf(conv) }) };   // (sent: of every conversation this one goes on from too, for a branch's file has their records. What a press handed to a running turn stands in the record as the file has it, `handedBy`: who draws leaves it out where the hub's own cards of that press stand, as the older pages do)
}
/** whose record a session's is → { program, conv, window } | null: a terminal, one of a program with a file of its own that runs on another machine, one that has no id yet, a branch that waits, a program that has none */
function whoseOf(session, activeSessions) {
  if (!session || session.mode !== 'chat' || !sourceOf(session.backend) || (session.host && !keepsOf(session.backend))) return null; const conv = require('../claude-lock-capture.js').addressableId(session); if (!conv) return null;
  return { program: session.backend, conv, account: session._accountId || null, list: () => (session._historyLoaded ? session._normalizer : null), ...(sourceOf(session.backend) === 'file' ? { cwd: session.cwd || '', name: session.name || '', ...ofFile(session, conv) } : {}), window: () => { for (const [id, s] of activeSessions) if (s === session) return id; return null; } };
}
let current = null, sessions = new Map(), root = null;   // (root: the hub's data folder)
const installed = () => current;
/** A CONVERSATION NOBODY RUNS, of a program with a file of its own, as an opening names it → what the owner asks with, or null: none of these */
const ofEnded = ({ backend, host = null, conv, cwd = '', name = '' }) => (current && conv && sourceOf(backend) === 'file' && (!host || farOf(backend)) ? { program: backend, conv, cwd, name, ...(host ? { host: String(host) } : {}), ...ofFile({ backend, cwd }, conv, host ? String(host) : '') } : null);
/** does a conversation's file stand anywhere after all, or does a window run it → { runs } | { at: its path, null: nowhere, undefined: not known } */
const standsSomewhere = async (x) => { for (const [, s] of sessions) { const w = whoseOf(s, sessions); if (w && w.program === x.program && w.conv === x.conv) return { runs: true }; } const { store } = require('../harnesses').get(x.program); return typeof store.standsAt === 'function' ? { at: await store.standsAt(x.conv, x.cwd, current?.places?.(x.conv) || [], { dataDir: root }) } : { runs: true }; };
/** …and of all of them, by one walk of each program's files (`look`) */
async function standsIn() { const walks = new Map(); for (const h of require('../harnesses').list()) if (h.store && h.store.recordFrom === 'file' && typeof h.store.transcripts === 'function') walks.set(h.id, await h.store.transcripts().catch(() => null)); return (program, conv) => { const ix = walks.get(program); if (!ix) return undefined; if (ix.has(conv)) return ix.at(conv) || undefined; return (ix.ok || ix.butClosed) && !ix.away.has(conv) ? null : undefined; }; }
/** the hub's one owner, begun with it: nothing is opened and no thread runs before the first conversation asks */
function begin({ rootDir, dataDir, buffersDir, activeSessions, throwaway = null, log, serverSetting = () => undefined }) {
  sessions = activeSessions; root = dataDir; const own = throwaway ? { root: rootDir } : null, LINES = require('./own-lines-store.js'), windowOf = (w, over = () => false) => { for (const [id, s] of sessions) { const x = over(id) ? null : whoseOf(s, sessions); if (x && x.program === w.program && x.conv === w.conv) return id; } return null; };
  current = create({ dataDir, buffersDir, log, windowOf, isHung: (f) => require('../adapters/codex.js').fileStorageHung(f), standsNow: (w) => standsSomewhere(w), keeps: () => { try { return serverSetting('history.keepCopies') !== false; } catch { return true; } }, ours: { keep: (w) => LINES.keepCopy(dataDir, w), copies: (w) => LINES.copiesOf(dataDir, w.program, w.conv), sync: (w) => LINES.syncCopies(dataDir, w.program, w.conv), stands: (w) => LINES.standsAs(dataDir, w.program, w.conv) }, asOpened: (w) => ofEnded({ backend: w.program, conv: w.conv, cwd: w.cwd, name: w.name }), settle: (w) => LINES.settled(buffersDir, w.program, w.conv, (id) => sessions.has(id)), place: () => placeOf({ dataDir, home: require('os').homedir(), own, ...here() }) });
  LINES.listen((dir, program, conv, window) => { if (current && path.resolve(dir) === path.resolve(dataDir) && sourceOf(program) === 'lines') current.kept({ program, conv, window }).catch?.(() => { }); });
  return current;
}
/** a turn of a conversation has ended */
const turnEnded = (session) => { const w = current && whoseOf(session, sessions); if (w) current.spoke(w); };
/** does the person want copies kept? (asked for a paired machine's too: src/hosts.js _restsFor) */
const keepsCopies = () => !current || current.keepsCopies();
/** somebody opened one, a window that runs it or its history alone */
const opened = (of, { ended = false } = {}) => { const w = current && (ended ? ofEnded(of) : whoseOf(of, sessions)); if (w && w.files) current.opened(w); };
/** those whose program's own file is gone are looked for, whoever asks: the list, as it is drawn (src/routes/sessions.js) */
const look = () => { if (current) current.look(standsIn).catch(() => { }); };
/** the rows of copies, for the list: not those of which a file is known to stand, that the program does not name just now (a drive that is away): what they show is an older state of it */
const onlyOurs = (rows) => (current ? rows.filter((r) => !current.stands(r.backendSessionId)) : rows);
module.exports = { opened, look, onlyOurs, keepsCopies, ofEnded, standsSomewhere, standsIn, create, within, placeOf, here, sourceOf, keepsOf, opensOf, farOf, mayHave, makesOf, whoseOf, begin, turnEnded, install: (r) => (current = r), installed };
