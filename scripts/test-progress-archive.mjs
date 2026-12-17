#!/usr/bin/env node
// test-progress-archive (fast, in-process) — 2.369.204, the owner 2026-10-03 "进展记录不再删除": a Task Group's
// Activity log keeps its newest 500 entries live and MOVES the overflow to data/task-groups-archive/<taskId>/<YYYY-MM>.ndjson
// (append-only, through the store writer since B-0248 step 3 (c): the live list is trimmed only once the append LANDED).
// Judged on the REAL store in a scratch data dir: nothing is
// lost, a crash duplicate is read once, pages walk the whole log by `before` within a byte budget, a clear reaches the
// archive copy (ONE month file rewritten), a delete takes the directory, a config bundle carries it — each rule bitten
// by a patched copy of src/task-groups.js (scripts/mutant-copy.mjs).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';   // a control's edit through the one door (B-0248 step 3 (c) follow)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
const RC = require(path.join(repo, 'src/record-clear.js'));
const MUT = mutantCopies('progress-archive', repo);
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + JSON.stringify(e).slice(0, 600) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-parch-'));
let seq = 0;
const freshDir = () => { const d = path.join(tmpRoot, String(++seq)); fs.mkdirSync(d, { recursive: true }); return d; };
const patched = (from, to, tag) => { if (!SRC.includes(from)) throw new Error(`control anchor gone: ${tag}`); return MUT.load('src/task-groups.js', editAnchor(SRC, from, to, "src/task-groups.js"), tag); };
const REAL = require(path.join(repo, 'src/task-groups.js'));
const mk = (M = REAL, dir = freshDir()) => { const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {} }); const t = tg.create({ title: 'arch' }); return { tg, id: t.id, dir }; };
const archDir = (w) => path.join(w.dir, 'task-groups-archive', w.id);
const archLines = (w) => { try { return fs.readdirSync(archDir(w)).sort().flatMap((f) => fs.readFileSync(path.join(archDir(w), f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))); } catch { return []; } };
/** n entries written straight into the live list (the store's own shape), then one addProgress = the real overflow path */
const seed = (w, n, t0 = Date.UTC(2026, 8, 30, 23, 0), step = 60e3) => {
  const t = w.tg._state.tasks[w.id];
  t.progress = Array.from({ length: n }, (_, i) => ({ id: 'P-' + (0x100000 + i).toString(16), at: t0 + i * step, note: `note ${i}`, ...(i % 7 === 0 ? { detail: `detail ${i}` } : {}), session: i % 2 ? 'claude:a' : 'claude:b' }));
};
// B-0248 step 3 (c): the appends go through the process's store writer (its thread) — a leg lands them (and the trim's save) before it reads
const SW = require(path.join(repo, 'src/store-writer.js')).storeWriter();
const land = () => { for (let i = 0; i < 4; i++) SW.flushSync(); };
const monthKey = (at) => new Date(at).toISOString().slice(0, 7);
/** a crash between the append and the trim: `p` written straight into its month file while it is still live */
const crashDup = (w, p) => { fs.mkdirSync(archDir(w), { recursive: true }); fs.appendFileSync(path.join(archDir(w), monthKey(p.at) + '.ndjson'), JSON.stringify(p) + '\n'); };
// the belts of a clear of an entry still owed, as anchors for the controls (each belt alone holds; all three cut is red)
// B-574d S-groups: the clear's settle is its AWAIT (the months it rewrites) and, at the landing, the guard of a month flying again
const SETTLE_LINE = "    const due = [...months].map((m) => path.join(this._archiveRoot, id, m + '.ndjson'));";
const SETTLE_GUARD = "    if (archivableId(id) && months.size) { const flying = [...months.keys()].filter((m) => { const q = this._archQ.get(path.join(this._archiveRoot, id, m + '.ndjson')); return !!(q && q.flying); }); if (flying.length) throw ARCHIVE_BUSY('its write has not landed'); }";
const BELT = {
  snap: [['      q.ids.add(p.id); this._archQ.set(file, q);', '      q.ids.add(p.id); (q.snap || (q.snap = new Map())).set(p.id, { ...p }); this._archQ.set(file, q);'], ["    const live = new Map(((t && t.progress) || []).filter((p) => p && p.id).map((p) => [p.id, p]));", '    const live = q.snap || new Map();']],
  settle: [[SETTLE_LINE, '    const due = [];'], [SETTLE_GUARD, '    void 0;']],
  late: [['      for (const x of fly) { const p = byId.get(x.id); if (p && p.clearedAt && p.clearedAt !== x.clearedAt) this._archiveClear(', '      for (const x of []) { const p = byId.get(x.id); if (p && p.clearedAt && p.clearedAt !== x.clearedAt) this._archiveClear(']],
};
const cuts = (pairs, tag) => MUT.load('src/task-groups.js', pairs.reduce((src, [a, b]) => { if (src.split(a).length !== 2) throw new Error('control anchor gone: ' + tag); return editAnchor(src, a, b, "src/task-groups.js"); }, SRC), tag);
const walk = (w, limit = 100) => { const all = []; let before = null, pages = 0, r; do { r = w.tg.readProgress(w.id, { before, limit }); all.push(...r.entries); if (r.entries.length) before = r.entries[r.entries.length - 1].at; pages++; } while (r.more && pages < 500); return { all, pages }; };

console.log('① the overflow is MOVED, never dropped (written before the trim; a failed write keeps it live)');
const ruleMoved = (M) => { const w = mk(M); seed(w, 500); for (let i = 0; i < 12; i++) w.tg.addProgress(w.id, { note: `fresh ${i}`, session: 'claude:a' }); land(); const live = w.tg.get(w.id).progress; const arch = archLines(w); const ids = new Set([...arch, ...live].map((p) => p.id)); return { live: live.length, arch: arch.length, union: ids.size, oldestArchived: arch[0] && arch[0].note }; };
{ const r = ruleMoved(REAL); check('500 live + 12 added ⇒ 500 live, 12 archived, 512 distinct entries (nothing lost)', r.live === 500 && r.arch === 12 && r.union === 512 && r.oldestArchived === 'note 0', r); }
{ const M = patched('t.progress = this._keepLive(id, t.progress);', 't.progress = t.progress.slice(-500);', 'dropped'); const r = ruleMoved(M); check('CONTROL: the pre-lane trim (slice(-500), no archive) loses the 12 — the rule above goes red', r.union === 500 && r.arch === 0, r); }
{ const w = mk(); seed(w, 500); fs.mkdirSync(path.join(w.dir, 'task-groups-archive'), { recursive: true }); fs.writeFileSync(archDir(w), 'not a dir'); const warn = console.warn; console.warn = () => {}; try { w.tg.addProgress(w.id, { note: 'x' }); land(); } finally { console.warn = warn; } check('a failed archive append keeps the overflow LIVE (501 entries), never a loss', w.tg.get(w.id).progress.length === 501);
  fs.rmSync(archDir(w), { force: true }); land(); check('…and once the storage answers, the retry lands it (500 live, 1 archived)', w.tg.get(w.id).progress.length === 500 && archLines(w).length === 1); }
{ const M = patched('    if (list.length <= LIVE_PROGRESS || !archivableId(id)) return list;\n    for (const p of list.slice(0, list.length - LIVE_PROGRESS)) {', '    if (list.length <= LIVE_PROGRESS || !archivableId(id)) return list;\n    if (list) { for (const p of list.slice(0, list.length - LIVE_PROGRESS)) if (p && p.id) { const file = path.join(this._archiveRoot, id, monthOf(p.at) + \'.ndjson\'); const q = this._archQ.get(file) || { gid: id, month: monthOf(p.at), ids: new Set(), flying: null }; q.ids.add(p.id); this._archQ.set(file, q); this._archiveAsk(file); } return list.slice(-LIVE_PROGRESS); }\n    for (const p of list.slice(0, list.length - LIVE_PROGRESS)) {', 'trim-at-once');
  const w = mk(M); seed(w, 500); fs.mkdirSync(path.join(w.dir, 'task-groups-archive'), { recursive: true }); fs.writeFileSync(archDir(w), 'not a dir'); const warn = console.warn; console.warn = () => {}; try { w.tg.addProgress(w.id, { note: 'x' }); land(); } finally { console.warn = warn; }
  check('CONTROL (a copy that trims at the hand-off, before the append landed): the failed append LOSES the overflow (500 live, nothing archived) — red', w.tg.get(w.id).progress.length === 500 && !archLines(w).length);
  fs.rmSync(archDir(w), { force: true }); land(); }
// B-0248 step 3 (c): A NOTE AT THE BOUND OPENS NOTHING ON THE MAIN THREAD — the append is handed to the writer; the entry stays live until it landed
const ruleOffLoop = (M) => { const w = mk(M); seed(w, 500); const n = { mkdir: 0, append: 0, open: 0 }; const mk0 = fs.mkdirSync, ap0 = fs.appendFileSync, op0 = fs.openSync;
  fs.mkdirSync = (...a) => { if (String(a[0]).includes('task-groups-archive')) n.mkdir++; return mk0(...a); }; fs.appendFileSync = (...a) => { if (String(a[0]).includes('task-groups-archive')) n.append++; return ap0(...a); }; fs.openSync = (...a) => { if (String(a[0]).includes('task-groups-archive')) n.open++; return op0(...a); };
  let atNote; try { w.tg.addProgress(w.id, { note: 'y' }); atNote = { live: w.tg.get(w.id).progress.length, file: fs.existsSync(path.join(archDir(w), '2026-09.ndjson')) }; } finally { fs.mkdirSync = mk0; fs.appendFileSync = ap0; fs.openSync = op0; }
  land(); return { n, atNote, after: { live: w.tg.get(w.id).progress.length, arch: archLines(w).length } }; };
{ const r = ruleOffLoop(REAL); check('a note at the 500 bound opens, makes and appends NOTHING on the main thread; the entry stays live (501, no file) until its append landed (then 500 live, 1 archived)', r.n.mkdir + r.n.append + r.n.open === 0 && r.atNote.live === 501 && !r.atNote.file && r.after.live === 500 && r.after.arch === 1, r); }
{ const M = patched('    if (list.length <= LIVE_PROGRESS || !archivableId(id)) return list;\n    for (const p of list.slice(0, list.length - LIVE_PROGRESS)) {', '    if (list.length <= LIVE_PROGRESS || !archivableId(id)) return list;\n    if (list) { const dir = path.join(this._archiveRoot, id); fs.mkdirSync(dir, { recursive: true }); for (const p of list.slice(0, list.length - LIVE_PROGRESS)) fs.appendFileSync(path.join(dir, monthOf(p.at) + \'.ndjson\'), JSON.stringify(p) + \'\\n\'); return list.slice(-LIVE_PROGRESS); }\n    for (const p of list.slice(0, list.length - LIVE_PROGRESS)) {', 'sync-append');
  const r = ruleOffLoop(M); check('CONTROL (the release\'s synchronous append, a copy): the note makes the folder and appends on the main thread — red', r.n.mkdir + r.n.append > 0, r); }

console.log('② pages walk the whole log by `before` — newest first, deduped, nothing skipped at a shared instant');
{ const w = mk(); seed(w, 900); w.tg._state.tasks[w.id].progress = w.tg._keepLive(w.id, w.tg._state.tasks[w.id].progress); land();
  const files = fs.readdirSync(archDir(w)).sort();
  check('the archive splits by the entry\'s UTC month (2026-09 / 2026-10 files)', files.join() === '2026-09.ndjson,2026-10.ndjson', files);
  crashDup(w, w.tg.get(w.id).progress[0]);   // a crash between the append and the trim: the oldest live entry is in both
  const { all, pages } = walk(w, 100);
  const ids = all.map((p) => p.id);
  check('a 100-entry walk returns all 900 entries once each (the crash duplicate read once)', ids.length === 900 && new Set(ids).size === 900, { n: ids.length, uniq: new Set(ids).size, pages });
  check('…newest first, every page', verdictOf(all.every((p, i) => !i || all[i - 1].at >= p.at)));
  check('limit is clamped to 200', w.tg.readProgress(w.id, { limit: 5000 }).entries.length === 200); }
{ const w = mk(); seed(w, 520, Date.UTC(2026, 9, 1), 60e3); const t = w.tg._state.tasks[w.id]; for (const i of [17, 18, 19]) t.progress[i].at = t.progress[16].at; t.progress = w.tg._keepLive(w.id, t.progress); land();
  const p1 = w.tg.readProgress(w.id, { before: t.progress[0].at, limit: 4 }); const p2 = w.tg.readProgress(w.id, { before: p1.entries[p1.entries.length - 1].at, limit: 4 });
  const got = [...p1.entries, ...p2.entries].map((p) => p.id);
  check('four entries of ONE millisecond at a page boundary ride together (a `before` cursor never skips one)', verdictOf(['P-100010', 'P-100011', 'P-100012', 'P-100013'].every((x) => got.includes(x))), got); }

console.log('③ one page reads a bounded number of bytes (binary search into the month, not a scan from its end)');
const ruleBounded = (M) => { const w = mk(M); const t = w.tg._state.tasks[w.id]; const big = 'x'.repeat(900); seed(w, 6500, Date.UTC(2026, 9, 1), 1000); for (const p of t.progress) p.detail = big; t.progress = w.tg._keepLive(w.id, t.progress); land();
  const lines = archLines(w); const mid = lines[1000].at; let bytes = 0; const rs = fs.readSync; fs.readSync = (fd, b, o, l, p) => { const n = rs(fd, b, o, l, p); bytes += n; return n; };
  let r; try { r = w.tg.readProgress(w.id, { before: mid, limit: 100 }); } finally { fs.readSync = rs; }
  return { bytes, size: fs.statSync(path.join(archDir(w), '2026-10.ndjson')).size, n: r.entries.length, first: r.entries[0] && r.entries[0].at < mid };
};
{ const r = ruleBounded(REAL); check('a page 1000 lines into a ~5.7 MB month reads < 1.5 MB and answers 100 entries older than the cursor', r.bytes < 1.5e6 && r.n === 100 && gateOf(r.first) && r.size > 5e6, r); }
{ const M = patched('  if (!Number.isFinite(lim)) return size;', '  return size;', 'scan-from-end'); const r = ruleBounded(M); check('CONTROL: without the binary search the same page scans from the month\'s end (> 1.5 MB) — the rule goes red', r.bytes > 1.5e6, r); }

console.log('④ a clear reaches the archive copy — ONE month file rewritten, the rest byte-identical');
const ruleClear = (M) => { const w = mk(M); seed(w, 560, Date.UTC(2026, 8, 30, 23, 30)); const t = w.tg._state.tasks[w.id]; t.progress[40].note = 'PLANTED-word'; t.progress[40].detail = 'PLANTED-detail'; t.progress = w.tg._keepLive(w.id, t.progress); land();
  const other = fs.readFileSync(path.join(archDir(w), '2026-09.ndjson'), 'utf8');
  const r = w.tg.clearProgress(w.id, ['P-100028'], { by: 'owner' });
  const oct = fs.readFileSync(path.join(archDir(w), '2026-10.ndjson'), 'utf8');
  return { r, gone: !oct.includes('PLANTED') && !other.includes('PLANTED'), sentence: oct.includes(RC.CLEARED_TEXT), otherSame: fs.readFileSync(path.join(archDir(w), '2026-09.ndjson'), 'utf8') === other, tmp: fs.readdirSync(archDir(w)).filter((f) => f.endsWith('.tmp')), stamp: !!w.tg.get(w.id).archiveClearedAt, w };
};
{ const t0 = ruleClear(REAL); check('an archived entry (planted words) cleared by its P- id: the words gone, the sentence there, cleared:[id]', t0.r.cleared.join() === 'P-100028' && gateOf(t0.gone) && verdictOf(t0.sentence), t0.r);
  check('…the other month file byte-identical, no .tmp left, the group stamps archiveClearedAt (the window re-reads)', gateOf(t0.otherSame) && !t0.tmp.length && verdictOf(t0.stamp), t0);
  const w = t0.w; const lines = archLines(w); const atRef = String(lines.find((p) => p.id === 'P-100009').at);
  check('…by its ms `at` too', w.tg.clearProgress(w.id, [atRef]).cleared.join() === 'P-100009' && archLines(w).find((p) => p.id === 'P-100009').note === RC.CLEARED_TEXT);
  const refused = w.tg.clearProgress(w.id, ['P-10000a'], { allow: () => ({ ok: false, code: 'not_yours' }) });
  check('…the caller\'s verdict is asked of an archived entry (refused ⇒ untouched)', refused.refused.length === 1 && archLines(w).find((p) => p.id === 'P-10000a').note === 'note 10');
  const dup = w.tg.get(w.id).progress[0]; crashDup(w, dup);
  w.tg.clearProgress(w.id, [dup.id]);
  check('…a LIVE entry\'s crash-duplicate in the archive is cleared with it', gateOf(archLines(w).filter((p) => p.id === dup.id).every((p) => p.note === RC.CLEARED_TEXT)) && w.tg.get(w.id).progress[0].note === RC.CLEARED_TEXT); }
{ const M = patched('if (!hits.length) { hits = this._archiveFind(id, ref); live = false; }', '', 'live-only'); const r = ruleClear(M); check('CONTROL: a clear that looks in the live list only misses the planted archive line (unknown) — red', !r.gone && r.r.unknown.length === 1, r.r); }

console.log('⑤ a Task Group delete takes its archive; Backup & migrate carries it');
const ruleDelete = (M) => { const w = mk(M); seed(w, 505); w.tg._state.tasks[w.id].progress = w.tg._keepLive(w.id, w.tg._state.tasks[w.id].progress); land(); const had = fs.existsSync(archDir(w)); w.tg.remove(w.id); return { had, after: fs.existsSync(archDir(w)) }; };
{ const r = ruleDelete(REAL); check('delete ⇒ data/task-groups-archive/<id>/ is gone', gateOf(r.had) && !r.after, r); }
{ const M = patched('this._archiveDrop(id); fs.rmSync(path.join(this._archiveRoot, id), { recursive: true, force: true });', 'this._archiveDrop(id);', 'keep-dir'); const r = ruleDelete(M); check('CONTROL: without the rmSync the archived words outlive the group — red', gateOf(r.had) && verdictOf(r.after), r); }
{ const a = mk(); seed(a, 530); const t = a.tg._state.tasks[a.id]; t.progress = a.tg._keepLive(a.id, t.progress); land(); a.tg.clearProgress(a.id, ['P-100002']);
  const bundle = JSON.parse(JSON.stringify(a.tg.exportBundle()));
  const b = { tg: new REAL.TaskGroupManager({ dataDir: freshDir(), onChange: () => {} }) }; b.id = a.id; b.dir = b.tg._file.replace(/\/task-groups\.json$/, '');
  fs.mkdirSync(archDir(b), { recursive: true }); fs.writeFileSync(path.join(archDir(b), '2026-09.ndjson'), JSON.stringify({ id: 'P-100002', at: archLines(a).find((p) => p.id === 'P-100002').at, note: 'old copy words', session: null }) + '\n');
  b.tg.importBundle(bundle);
  const got = archLines(b);
  check('exportBundle carries the archive months; importBundle writes them (30 archived entries arrive)', !!bundle.archive && got.length === 30 && walk(b).all.length === 530, { n: got.length });
  check('…merged by id, a cleared copy wins over the target\'s uncleared one', got.find((p) => p.id === 'P-100002').note === RC.CLEARED_TEXT && !got.some((p) => /old copy words/.test(p.note))); }
{ const M = patched("return { version: 1, tasks: Object.values(this._state.tasks), ...(Object.keys(archive).length ? { archive } : {}) };", 'return { version: 1, tasks: Object.values(this._state.tasks) };', 'no-export'); const a = mk(M); seed(a, 530); a.tg._state.tasks[a.id].progress = a.tg._keepLive(a.id, a.tg._state.tasks[a.id].progress); land(); check('CONTROL: a bundle without the archive leaves the 30 behind — red', !a.tg.exportBundle().archive); }

console.log('⑦ B-0248 step 3 (c): what is still OWED to the archive — a clear, a removal');
// an entry CLEARED while its append is owed reaches the file cleared — TWO belts since r2104 (c) (the settle judges a month's own FLIGHT,
// so a month only owed is not settled: the settle guards an append already on its way): the bytes are made at the write from the live
// entry, and a landed entry cleared meanwhile is cleared in the file (either alone holds; the control removes both, and the settle)
const ruleQueuedClear = (M) => { const w = mk(M); seed(w, 500); const t = w.tg._state.tasks[w.id]; t.progress[0].note = 'QUEUED-words'; t.progress[0].detail = 'QUEUED-detail';
  w.tg.addProgress(w.id, { note: 'z' }); const r = w.tg.clearProgress(w.id, ['P-100000'], { by: 'owner' }); land();
  const raw = fs.readFileSync(path.join(archDir(w), '2026-09.ndjson'), 'utf8'); return { cleared: r.cleared.join(), words: raw.includes('QUEUED'), sentence: raw.includes(RC.CLEARED_TEXT), live: w.tg.get(w.id).progress.length }; };
{ const r = ruleQueuedClear(REAL); check('an entry cleared while its append was owed reaches the file CLEARED (the sentence, never its words); then it leaves the live list', r.cleared === 'P-100000' && !r.words && gateOf(r.sentence) && r.live === 500, r); }
{ const M = cuts([...BELT.snap, ...BELT.settle, ...BELT.late], 'snap-at-queue');
  const r = ruleQueuedClear(M); check('CONTROL (a copy that takes the bytes when the entry is QUEUED, rewrites a month without settling it first, and never clears a landed entry late — every belt gone): the cleared entry\'s words reach the archive — red', verdictOf(r.words), r); }
for (const [keep, cut] of [['the bytes made at the write', [...BELT.settle, ...BELT.late]], ['the late clear', [...BELT.snap, ...BELT.settle]]]) {
  const r = ruleQueuedClear(cuts(cut, 'belt-' + keep.replace(/\W+/g, '-'))); check(`EACH BELT ALONE HOLDS — only ${keep} left (a copy without the other two): the cleared entry reaches the file cleared`, !r.words && gateOf(r.sentence) && r.live === 500, r); }
// A HOLDING writer (a stand-in) keeps one append in flight: its thread took the bytes, the landing is the scene's.
const holdWriter = () => {
  const st = { owed: new Map(), flying: null };
  const writeOut = (file, o, bytes) => { if (bytes && typeof bytes === 'object' && 'append' in bytes) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, bytes.append); } else if (bytes != null) fs.writeFileSync(file, bytes); if (o.onWritten) o.onWritten(true); };
  const W = { st, dirty: (f, o) => st.owed.set(f, o), forget: (f) => { st.owed.delete(f); }, durable: () => Promise.resolve(true),
    pending: (f) => st.owed.has(f) || !!(st.flying && st.flying.file === f),
    take: (f) => { const o = st.owed.get(f); st.owed.delete(f); st.flying = { file: f, o, bytes: o.produce() }; },   // the writer's thread took the bytes
    landFlying: () => { const x = st.flying; if (!x) return; st.flying = null; writeOut(x.file, x.o, x.bytes); },
    landLost: () => { const x = st.flying; if (!x) return; st.flying = null; if (x.o.onWritten) x.o.onWritten(true); },   // it lands in a REPLACED file's old copy: its bytes reach no file the store reads
    flushSync: (files) => { if (st.otherHeld) return { written: [], left: (files || [...st.owed.keys()]).map((file) => ({ file, why: 'the writer thread was still held by the storage (another store, a stand-in)' })) };
      if (st.flying && st.failNext && (!files || files.includes(st.flying.file))) { const x = st.flying; st.flying = null; st.failNext = false; if (x.o.onWritten) x.o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); return { written: [], left: [{ file: x.file, why: 'the write failed (EDQUOT; 1 attempt)' }] }; }
      if (st.flying && (!files || files.includes(st.flying.file))) { if (st.holdPast) return { written: [], left: [{ file: st.flying.file, why: 'its write was still held by the storage after 10.0 s (a stand-in)' }] }; W.landFlying(); } const left = []; for (const f of files || [...st.owed.keys()]) { const o = st.owed.get(f); if (!o) continue; st.owed.delete(f); const b = o.produce();
        if (st.failOwed && b != null && f.endsWith('.ndjson')) { if (o.onWritten) o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); left.push({ file: f, why: 'the write failed (EDQUOT; 1 attempt)' }); continue; }   // r2292: the storage keeps failing
        writeOut(f, o, b); } return { written: [], left }; } };
  // B-574d S-groups: a removal or a clear WAITS for a flight (the store's own word of its end, onWritten) within the writer's bound — this
  // stand-in's grace makes that bound 100 ms; and a flight may FAIL (onWritten(false), as the writer's thread answers a failed append)
  W.graceMs = 300;
  // B-574d, S-groups' import doors (主开发 r13005): the writer's NEXT write of a file asked NOW (durable, rank 0) — this stand-in writes an
  // owed MONTH at once (failing as its flushSync does under failOwed) and answers on its road; anything else answers true, as before
  W.durable = (f, o = {}) => {
    const answer = (ok) => { if (o && typeof o.answer === 'function') { try { o.answer(ok); } catch { } } return Promise.resolve(ok); };
    if (st.slowLanding && f && !String(f).endsWith('.ndjson')) return new Promise((r) => { setTimeout(() => r(answer(true)), st.slowLanding); });   // the store's own file lands after a short wait
  if (st.holdLanding && f && !String(f).endsWith('.ndjson')) return new Promise((r) => { setTimeout(() => { st.notDurable = { file: f, why: 'queued' }; r(answer(false)); }, Number(o && o.timeoutMs) || 100); });   // the store's own file HELD: its landing runs to the bound
    if (!f || !String(f).endsWith('.ndjson') || !st.owed.has(f)) return answer(true);
    if (st.otherHeld) { st.notDurable = { file: f, why: 'queued' }; return answer(false); }
    if (st.failPending) { st.notDurable = { file: f, why: 'failed', code: 'EDQUOT' }; return new Promise(() => { }); }   // r13240 (6): failed, retried past the bound
    const ob = st.owed.get(f); st.owed.delete(f); const b = ob.produce();
    if (st.failOwed && b != null) { st.notDurable = { file: f, why: 'failed', code: 'EDQUOT' }; if (ob.onWritten) ob.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); return answer(false); }
    writeOut(f, ob, b); return answer(true);
  };
  W.whyNotDurable = (f) => (st.notDurable && st.notDurable.file === f ? { why: st.notDurable.why, ...(st.notDurable.code ? { code: st.notDurable.code } : {}) } : null);
  W.exitStartedAt = () => (st.exiting ? 1 : null);   // the hub's stop begun (the writer's exitFlush)
  W.failFlying = () => { const x = st.flying; if (!x) return; st.flying = null; if (x.o.onWritten) x.o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); };
  // 主开发 r13320 (1): the writer's exit hook — listeners once, synchronously, at the first beginExit; a late one at once (as the writer's)
  W.onExitBegin = (fn) => { if (st.exiting) { try { fn(); } catch { } return () => { }; } (st.exitFns || (st.exitFns = [])).push(fn); return () => { }; };
  // r13320 (1)'s law, READ: a listener only ANSWERS — what it asks while it runs (a store write, a durable, a timer armed, a module's
  // first load) is recorded by name in st.listenerAsked
  W.beginExit = () => { st.exiting = true; const asked = st.listenerAsked = [], d0 = W.dirty, du0 = W.durable, t0 = globalThis.setTimeout, m0 = new Set(Object.keys(require.cache));
    W.dirty = (f, o) => { asked.push(`dirty ${path.basename(String(f))}`); return d0(f, o); }; W.durable = (f, o) => { asked.push(`durable ${path.basename(String(f))}`); return du0(f, o); };
    globalThis.setTimeout = (...a) => { asked.push('a timer'); return t0(...a); };
    try { for (const fn of (st.exitFns || []).splice(0)) { try { fn(); } catch { } } }
    finally { W.dirty = d0; W.durable = du0; globalThis.setTimeout = t0; for (const k of Object.keys(require.cache)) if (!m0.has(k)) asked.push(`a first load of ${path.basename(k)}`); } };
  return W;
};
// an entry cleared while its append FLIES (r2104): the clear's settle lets that append land FIRST, then the month file is rewritten
// cleared; two belts for it — the settle, and the late clear of a landed entry cleared meanwhile (either alone holds; red: both cut)
const ruleFlyingClear = (M) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 500); W.flushSync(); tg._state.tasks[g.id].progress[0].note = 'FLYING-words';
  tg.addProgress(g.id, { note: 'z' }); const file = path.join(archDir(w), '2026-09.ndjson'); W.take(file);   // its append is on its way, with the words it had
  let code = null; try { tg.clearProgress(g.id, ['P-100000'], { by: 'owner' }); } catch (e) { code = e.code || e.message; }
  W.landFlying(); W.flushSync();   // whatever was still on its way lands
  const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; return { code, words: raw.includes('FLYING'), sentence: raw.includes(RC.CLEARED_TEXT), live: tg.get(g.id).progress.length }; };
{ const r = ruleFlyingClear(REAL); check('an entry cleared while its append flies: the clear lets the append land first, then the month file holds the sentence, never its words; it leaves the live list', r.code === null && !r.words && gateOf(r.sentence) && r.live === 500, r); }
for (const [keep, cut] of [['the settle', BELT.late], ['the late clear', BELT.settle]]) {
  const r = ruleFlyingClear(cuts(cut, 'fly-' + keep.replace(/\W+/g, '-'))); check(`…EACH BELT ALONE HOLDS for a flying entry — only ${keep} left: the month file holds the sentence`, !r.words && verdictOf(r.sentence), r); }
{ const r = ruleFlyingClear(cuts([...BELT.settle, ...BELT.late], 'fly-none')); check('CONTROL (a copy without the settle AND the late clear): the words it flew with stay in the archive — red', verdictOf(r.words), r); }
// a group REMOVED: an append still owed makes no bytes (its group is gone), and one already ON ITS WAY lands BEFORE the folder goes —
// an append that landed after the removal would make the folder again, and a group made again under the same id would inherit it.
const ruleFlyingDelete = (M) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress);
  const file = path.join(archDir(w), '2026-09.ndjson'); W.take(file);   // its append is on its way
  let told = null; tg.remove(g.id, { answer: (err) => { told = err ? (err.code || err.message) : 'removed'; } });
  const waiting = { told, group: !!tg._state.tasks[g.id], folder: fs.existsSync(archDir(w)) };   // B-574d S-groups: the removal WAITS for the flight (the loop is the caller's)
  W.landFlying();   // whatever was still on its way lands now
  return { waiting, told, group: !!tg._state.tasks[g.id], after: fs.existsSync(archDir(w)) }; };
{ const r = ruleFlyingDelete(REAL); check('a group removed while its archive append FLIES: the removal waits (not answered, the group kept); the append lands first, then the folder goes — nothing is written after the removal', r.waiting.told === null && r.waiting.group === true && r.told === 'removed' && !r.group && !r.after, r); }   // (its folder: none yet — the append in flight is its first)
// B-574d S-groups: a copy that does not settle what flies — the removal's await (remove) and the drop's guard (_archiveDrop) taken away
const NO_REMOVE_SETTLE = [["    const due = archivableId(id) ? [...this._archQ].filter(([, q]) => q.gid === id && q.flying).map(([f]) => f) : [];", '    const due = [];'], ["    if (flying.length) throw ARCHIVE_BUSY('its write has not landed');\n", '    void flying;\n']];
{ const M = cuts(NO_REMOVE_SETTLE, 'no-drop'); const r = ruleFlyingDelete(M); check('CONTROL (a copy that does not settle what flies): the append lands after the removal and makes the folder again — red', verdictOf(r.after), r); }
{ const w = mk(); seed(w, 505); w.tg._state.tasks[w.id].progress = w.tg._keepLive(w.id, w.tg._state.tasks[w.id].progress); w.tg.remove(w.id); land();
  check('a group removed with its archive append still OWED (not taken): nothing is written after the removal', !fs.existsSync(archDir(w))); }

// 主开发 r12380: A HOLD THAT BEGINS INSIDE THE WAIT — the store's first landing met a file that appeared (_appeared) while a removal or a
// clear waited for its archive append: at the landing the step reads the hold again — refused by the hold's words (TASK_GROUPS_UNREAD),
// nothing removed, nothing cleared. RED: the step without that read removes the folder / rewrites the month of a HELD store
const heldMidWait = (M, act) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  tg.addProgress(g.id, { note: 'one more' }); const file = path.join(archDir(w), '2026-09.ndjson'); W.take(file);
  let told = null; const ans = (err, out) => { told = err ? (err.code || err.message) : act === 'clear' ? 'cleared ' + ((out && out.cleared) || []).join() : 'removed'; };
  if (act === 'clear') tg.clearProgress(g.id, ['P-100001'], { by: 'owner', answer: ans }); else tg.remove(g.id, { answer: ans });
  const waited = told;
  tg._appeared();   // HELD from now, while the act waits
  W.landFlying();   // the append lands: the step runs
  const l = archLines(w).find((p) => p.id === 'P-100001');
  return { waited, told, held: tg.isHeldUnread(), group: !!tg._state.tasks[g.id], folder: fs.existsSync(archDir(w)), cleared: !!(l && l.note === RC.CLEARED_TEXT) }; };
for (const act of ['remove', 'clear']) {
  const r = heldMidWait(REAL, act);
  check(`a ${act === 'remove' ? 'removal' : 'clear'} whose store becomes HELD while it waits for its archive append: at the landing it is refused by the hold's words (TASK_GROUPS_UNREAD) — ${act === 'remove' ? 'the group and its folder kept' : 'the month file not rewritten'}`, r.waited === null && r.held === true && r.told === 'TASK_GROUPS_UNREAD' && r.group === true && r.folder === true && r.cleared === false, r);
  const M = cuts([act === 'remove' ? ["    this._refuseUnread('deleting a Task Group');\n    if (!this._state.tasks[id]) return;", '    if (!this._state.tasks[id]) return;'] : ["    this._refuseUnread('clearing activity-log lines');   // 主开发 r12380", '    void 0;   // 主开发 r12380']], 'held-mid-' + act);
  const x = heldMidWait(M, act);
  check(`CONTROL (the ${act === 'remove' ? 'removal' : 'clear'}'s step without the hold read again): it ${act === 'remove' ? 'removes the folder' : 'rewrites the month file'} of a HELD store — red`, act === 'remove' ? x.folder === false : x.cleared === true, x); }

// r1821 (1): A SETTLE THAT RAN OUT OF ITS BOUND IS NOT A SETTLE — an append held PAST the writer's bound: a clear's rewrite, an import's
// rewrite and a group's removal are each REFUSED BY NAME (EVSARCHIVEBUSY), nothing changed; once it lands, nothing is lost
const heldScene = async (M, act) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();   // 5 archived, 500 live
  const bundle = JSON.parse(JSON.stringify(tg.exportBundle()));
  tg.addProgress(g.id, { note: 'one more' }); const file = path.join(archDir(w), '2026-09.ndjson'); W.take(file); W.st.holdPast = true;   // P-100005's append on its way, held past the bound
  let code = null;
  if (act === 'import') { try { tg.importBundle(bundle, { log: () => {} }); } catch (e) { code = e.code || e.message; } }
  else code = await new Promise((z) => { const ans = (err) => z(err ? (err.code || err.message) : null); try { if (act === 'clear') tg.clearProgress(g.id, ['P-100001'], { by: 'owner', answer: ans }); else tg.remove(g.id, { answer: ans }); } catch (e) { z(e.code || e.message); } });   // B-574d S-groups: their answer (the wait's end: the landing or the bound)
  const atAct = { code, group: !!tg._state.tasks[g.id], cleared: archLines(w).some((p) => p.id === 'P-100001' && p.note === RC.CLEARED_TEXT) };
  W.st.holdPast = false; if (code || act === 'remove') W.landFlying(); else W.landLost();   // refused: its append lands as it would; a rewrite gone on over it: it lands in the replaced file's old copy; a removal gone on over it: it lands at its path (the folder made again)
  const t = tg._state.tasks[g.id]; const inLive = !!(t && t.progress.some((p) => p.id === 'P-100005')), inFile = archLines(w).some((p) => p.id === 'P-100005');
  return { ...atAct, inLive, inFile, folder: fs.existsSync(archDir(w)) };
};
{ const r = await heldScene(REAL, 'clear'); check('a CLEAR whose month an append still flies into (past the bound) is refused BY NAME (EVSARCHIVEBUSY), nothing cleared; once it lands the entry is in the file', r.code === 'EVSARCHIVEBUSY' && !r.cleared && verdictOf(r.inFile), r); }
{ const r = await heldScene(cuts(BELT.settle, 'clear-overtakes'), 'clear'); check('CONTROL (a copy whose clear goes on over the held append): the append lands in the rewritten file\'s old copy and the entry is in NEITHER place — red', r.code === null && !r.inLive && !r.inFile, r); }
{ const r = await heldScene(REAL, 'import'); check('an IMPORT while an append still flies (past the bound) is refused BY NAME (EVSARCHIVEBUSY), nothing imported; once it lands the entry is in the file', r.code === 'EVSARCHIVEBUSY' && verdictOf(r.inFile), r); }
{ const IMP = '    { const no = this._archiveImportCheck(); if (no) throw no; }';   // B-574d: the doors' check AT ITS USE (the route awaited the settle before)
  const M = MUT.load('src/task-groups.js', anchored(SRC, IMP, '', 'import-overtakes', { count: 2 }), 'import-overtakes');
  const r = await heldScene(M, 'import'); check('CONTROL (a copy whose import goes on over the held append): the entry is in NEITHER place — red', r.code === null && !r.inLive && !r.inFile, r); }
{ const r = await heldScene(REAL, 'remove'); check('a REMOVAL while an append still flies (past the bound) is refused BY NAME (EVSARCHIVEBUSY): the group stays; once it lands the entry is in its file', r.code === 'EVSARCHIVEBUSY' && gateOf(r.group) && verdictOf(r.inFile), r); }
{ const r = await heldScene(cuts(NO_REMOVE_SETTLE, 'remove-overtakes'), 'remove'); check('CONTROL (a copy whose removal goes on over the held append): the append lands after it and makes the removed group\'s folder again (a ghost archive) — red', r.code === null && !r.group && verdictOf(r.folder), r); }

// r1821 (3): A KILL BETWEEN THE APPEND AND THE TRIM, on the real road: the append landed, the trim's save never did — the next start reads
// the entry live AND in the archive, and every reader gives it once; the next overflow appends it again (a line twice, read once)
{ const dir = freshDir(); const w = mk(REAL, dir); seed(w, 500); land(); w.tg.addProgress(w.id, { note: 'at the bound' });
  const file = path.join(archDir(w), '2026-09.ndjson'); SW.flushSync([file]);   // the append lands (and its trim dirties the store)…
  SW.forget(w.tg._file);   // …and the process is killed before the store's write: what it owed is gone
  const tg2 = new REAL.TaskGroupManager({ dataDir: dir, onChange: () => {} }); const w2 = { tg: tg2, id: w.id, dir };
  const live2 = tg2.get(w.id).progress.some((p) => p.id === 'P-100000'), arch2 = archLines(w2).filter((p) => p.id === 'P-100000').length;
  const ids = walk(w2).all.map((p) => p.id);
  tg2.addProgress(w.id, { note: 'after the restart' }); land();
  const ids3 = walk(w2).all.map((p) => p.id);
  { const Mx = MUT.load('src/task-groups.js', anchored(SRC, '      if (p.id && seen.has(p.id)) return;\n', '', 'no-dedup'), 'no-dedup'); const tgx = new Mx.TaskGroupManager({ dataDir: dir, onChange: () => {} }); const idsx = walk({ tg: tgx, id: w.id, dir }).all.map((p) => p.id);
    check('CONTROL (a copy whose page reader does not drop a second copy by id): the entry in both places is read TWICE after the kill — red', idsx.filter((x) => x === 'P-100000').length >= 2, idsx.filter((x) => x === 'P-100000').length); }
  check('a kill between the append and the trim: the entry is live AND archived at the next start, read ONCE; the next overflow appends it again and it is still read once', gateOf(live2) && arch2 === 1 && ids.filter((x) => x === 'P-100000').length === 1 && archLines(w2).filter((p) => p.id === 'P-100000').length === 2 && ids3.filter((x) => x === 'P-100000').length === 1 && new Set(ids3).size === ids3.length, { live2, arch2 }); }

// r1821 (3): A BUNDLE NEVER CARRIES AN ENTRY TWICE — one in both places (owed, or a crash duplicate) rides in its live list only
const ruleExportOnce = (M) => { const w = mk(M); seed(w, 505); w.tg._state.tasks[w.id].progress = w.tg._keepLive(w.id, w.tg._state.tasks[w.id].progress); land();
  crashDup(w, w.tg.get(w.id).progress[0]); crashDup(w, archLines(w)[0]);   // a live entry's duplicate in the archive, and an archived line twice
  const b = w.tg.exportBundle(); const live = b.tasks.find((t) => t.id === w.id).progress.map((p) => p.id);
  const arch = Object.values((b.archive || {})[w.id] || {}).flatMap((text) => text.split('\n').filter(Boolean).map((l) => JSON.parse(l).id));
  const all = [...live, ...arch]; return { n: all.length, uniq: new Set(all).size }; };
{ const r = ruleExportOnce(REAL); check('exportBundle carries every entry ONCE (an entry live and archived, and an archived line twice: one each)', r.n === r.uniq && r.uniq === 505, r); }
{ const NEW = "      for (const f of this._archiveMonths(id)) {\n        const kept = this._monthEntries(id, f).filter((p) => !live.has(p.id)).sort((a, b) => a.at - b.at);\n        if (kept.length) (archive[id] = archive[id] || {})[f.slice(0, 7)] = kept.map((p) => JSON.stringify(p) + '\\n').join('');\n      }";
  const OLD = "      for (const f of this._archiveMonths(id)) { try { (archive[id] = archive[id] || {})[f.slice(0, 7)] = fs.readFileSync(path.join(this._archiveRoot, id, f), 'utf8'); } catch { } }";
  const r = ruleExportOnce(cuts([[NEW, OLD]], 'export-verbatim')); check('CONTROL (the release\'s verbatim month copy): the bundle carries entries twice — red', r.n > r.uniq, r); }

// r1821 (3): A BURST OF 200 NOTES AT THE BOUND costs a BOUNDED number of writes: ONE append job per month file and at most two writes of
// task-groups.json per write turn (the notes' saves coalesce; the trims' saves coalesce) — counted over a stand-in that writes when asked
{ const W = holdWriter(), dir = freshDir(); const tg = new REAL.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'burst' }); const w = { tg, id: g.id, dir };
  seed(w, 500); W.flushSync(); const n = { appends: 0, saves: 0 }; const wo = W.flushSync; let turn = 0;
  const flushCounted = () => { const owed = [...W.st.owed.entries()]; for (const [f, o] of owed) { W.st.owed.delete(f); const b = o.produce(); if (b && typeof b === 'object' && 'append' in b) { n.appends++; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, b.append); } else if (b != null) { n.saves++; fs.writeFileSync(f, b); } if (o.onWritten) o.onWritten(true); } turn++; };
  for (let i = 0; i < 200; i++) tg.addProgress(g.id, { note: `burst ${i}` });
  flushCounted(); const first = { ...n }; flushCounted(); void wo;
  check('a burst of 200 notes at the bound: ONE append job per month file (2: September and October) and at most two writes of the store over two write turns; 500 live after, 200 archived', first.appends === 2 && n.appends === 2 && n.saves <= 2 && tg.get(g.id).progress.length === 500 && archLines(w).length === 200, { first, n, turn }); }
// …its red (r2104 smalls): a copy that writes ONE entry an append job — the archive lags a burst (one month file's job a turn carries one entry)
{ const M = MUT.load('src/task-groups.js', anchored(SRC, '    q.ids.clear();\n    if (!lines.length)', '    { const keep = sent.slice(1).map((x) => x.id); q.ids.clear(); for (const k of keep) q.ids.add(k); sent.length = Math.min(sent.length, 1); lines.length = Math.min(lines.length, 1); }\n    if (!lines.length)', 'one-a-job'), 'one-a-job');
  const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'burst' }); const w = { tg, id: g.id, dir };
  seed(w, 500); W.flushSync(); for (let i = 0; i < 200; i++) tg.addProgress(g.id, { note: `burst ${i}` }); W.flushSync(); W.flushSync();
  check('CONTROL (a copy that carries one entry an append job): two turns archive 2 of the 200 — the bound above is the code\'s, not the stand-in\'s (red)', archLines(w).length < 200, { arch: archLines(w).length }); }

// r1821 (4): nothing owed leaves NO empty entry in the owed map
const ruleNoEmpty = (M) => { const w = mk(M); seed(w, 501); const t = w.tg._state.tasks[w.id]; t.progress = w.tg._keepLive(w.id, t.progress); t.progress = t.progress.slice(1); land(); return { left: w.tg._archQ.size }; };
{ const r = ruleNoEmpty(REAL); check('an owed append whose entry left the live list meanwhile writes nothing and leaves no empty entry in the owed map', r.left === 0, r); }
{ const r = ruleNoEmpty(cuts([['    if (!q || !q.ids.size) { if (q && !q.flying) this._archQ.delete(file); return null; }', '    if (!q || !q.ids.size) return null;'], ['    if (!lines.length) { if (!q.flying) this._archQ.delete(file); return null; }', '    if (!lines.length) return null;']], 'empty-left')); check('CONTROL (a copy that keeps the empty entry): it stays in the owed map — red', r.left === 1, r); }   // the control writes the old text back on purpose — stale-pins: kept

// r2104 (a)(b)(c): THE SETTLE JUDGES THE FILE'S OWN FLIGHT — (a) a press after a held settle, or over an append already older than the
// bound, is refused AT ONCE (no second hold of the hub); (b) a FAILED append is no flight: the clear goes on; (c) a month only OWED while
// another store's write is held is safe: the clear goes on
const settleScene = async (M, mode) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  tg.addProgress(g.id, { note: 'one more' }); const file = path.join(archDir(w), '2026-09.ndjson');
  let flushes = 0; const fs0 = W.flushSync; W.flushSync = (...a) => { flushes++; return fs0(...a); };
  // B-574d S-groups: a press is AWAITED (its answer); «at once» = answered before the call returned — no wait at all
  const press = () => new Promise((z) => { let atOnce = true; try { tg.clearProgress(g.id, ['P-100001'], { by: 'owner', answer: (err) => z({ code: err ? (err.code || err.message) : 'cleared', atOnce }) }); } catch (e) { z({ code: e.code || e.message, atOnce }); } atOnce = false; });
  const out = { mode };
  if (mode === 'held') { W.take(file); W.st.holdPast = true; const a = await press(); out.first = a.code; out.firstAtOnce = a.atOnce; const b = await press(); out.second = b.code; out.secondAtOnce = b.atOnce;
    W.st.holdPast = false; W.landFlying(); tg.addProgress(g.id, { note: 'and one more' }); W.take(file); tg._archQ.get(file).flyingSince = Date.now() - 31 * 60e3; const c = await press(); out.old = c.code; out.oldAtOnce = c.atOnce; W.landFlying(); }
  else if (mode === 'failed') { W.take(file); W.st.failNext = true; const p = press(); W.failFlying(); const a = await p; out.first = a.code; out.owed = tg._archQ.has(file) && tg._archQ.get(file).ids.has('P-100005'); out.live = tg.get(g.id).progress.some((p) => p.id === 'P-100005'); }
  else { W.st.otherHeld = true; const a = await press(); out.first = a.code; out.atOnce = a.atOnce; W.st.otherHeld = false; }
  out.flushes = flushes;
  return out; };
{ const r = await settleScene(REAL, 'held'); check('(a) a press over an append held past the bound is refused BY NAME at the bound (it waited, off the loop); the NEXT press is refused AT ONCE (no second wait), and an append already older than the bound is refused at once — the clear asks the writer no flush', r.first === 'EVSARCHIVEBUSY' && r.firstAtOnce === false && r.second === 'EVSARCHIVEBUSY' && r.secondAtOnce === true && r.old === 'EVSARCHIVEBUSY' && r.oldAtOnce === true && r.flushes === 0, r); }
{ const r = await settleScene(cuts([['if (q.heldAt || age >= bound) {', 'if (false) {']], 'no-at-once'), 'held'); check('CONTROL (a copy without the at-once refusal): the next press waits for the bound again — red', r.secondAtOnce === false || r.oldAtOnce === false, r); }
{ const r = await settleScene(REAL, 'failed'); check('(b) a FAILED append is no flight: the clear goes on at its failure (nothing on its way), the entry stays owed and live, retried', r.first === 'cleared' && gateOf(r.owed) && verdictOf(r.live), r); }
{ const r = await settleScene(REAL, 'owed'); check('(c) a month only OWED while another store\'s write is held is safe: the clear goes on at once (no flush, no refusal)', r.first === 'cleared' && r.atOnce === true && r.flushes === 0, r); }
{ // B-574d S-groups: THE SETTLE OF 76703d7b5 planted at the head of the clear's wait (_whenArchiveSettled): it flushes every month only OWED
  // too (W.pending) and refuses whenever the writer's whole answer is not «landed» (a failed append, another store's held write)
  const OLD_WAIT = "    { const owedF = due.filter((f) => W.pending(f)); if (owedF.length) { const r0 = W.flushSync(owedF) || {}; if ((r0.left || []).length) { tell({ err: ARCHIVE_BUSY(String(r0.left[0].why)) }); return { pending: false, ...out }; } } }\n";
  const M = cuts([['    for (const f of flyingIn()) { const q = this._archQ.get(f), age =', OLD_WAIT + '    for (const f of flyingIn()) { const q = this._archQ.get(f), age =']], 'settle-old');
  const rb = await settleScene(M, 'failed'), rc = await settleScene(M, 'owed');
  check('CONTROL (the settle of 76703d7b5, judging the writer\'s whole answer): a failed append and an owed month beside another store\'s held write are both REFUSED — red', rb.first === 'EVSARCHIVEBUSY' && rc.first === 'EVSARCHIVEBUSY', { rb, rc }); }

// r2292: THE IMPORT DOORS WRITE WHAT IS OWED FIRST — an import REPLACES a group's live list: an entry only OWED to its month file
// (overflowed, its append not made yet: inside the writer's pause, or after a FAILED append) would no longer be found by its append
// after it — in NEITHER place. The doors flush it first (a flush, not a refusal); a write that keeps failing refuses the import BY NAME
const importOwed = async (M, mode) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir };
  seed(w, 3); const older = JSON.parse(JSON.stringify(tg.exportBundle()));   // an OLDER backup of the same group: its first three notes
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();   // 5 archived (the backup's three among them), 500 live
  tg.addProgress(g.id, { note: 'one more' });   // P-100005 overflows: OWED to its month file, its append not made yet
  const file = path.join(archDir(w), '2026-09.ndjson'), owed = !!(tg._archQ.get(file) && tg._archQ.get(file).ids.has('P-100005') && !tg._archQ.get(file).flying);
  if (mode === 'failing') W.st.failOwed = true;
  // B-574d, S-groups' import doors (主开发 r13005): the settle AWAITED (importArchiveSettled), then the import in that same turn — the routes' road;
  // no synchronous flush on the loop meanwhile (counted)
  let flushes = 0; const f0 = W.flushSync; W.flushSync = (...a) => { flushes++; return f0(...a); };
  const err = await new Promise((z) => { tg.importArchiveSettled((e) => z(e || null)); });
  let code = err ? (err.code || err.message) : null;
  if (!err) { try { tg.importBundle(older, { log: () => {} }); } catch (e) { code = e.code || e.message; } }
  W.flushSync = f0;
  W.st.failOwed = false; const t = tg._state.tasks[g.id], liveN = t ? t.progress.length : 0, live = !!(t && t.progress.some((p) => p.id === 'P-100005'));
  W.flushSync();   // whatever is still owed is written now
  return { code, owed, liveN, live, flushes, inFile: archLines(w).some((p) => p.id === 'P-100005') };
};
{ const r = await importOwed(REAL, 'owed'); check('an OLDER backup imported while an entry is only OWED to the archive: the import writes it first — AWAITED, no synchronous flush (B-574d), not a refusal — it is in its month file after the import', gateOf(r.owed) && r.code === null && r.liveN === 3 && r.flushes === 0 && verdictOf(r.inFile), r); }
// B-574d: the import doors judging FLIGHTS only (an owed month neither awaited nor checked) — as 62ebdb2fa's settle did
const FLIGHT_ONLY = (src) => anchored(anchored(src, 'return !!(q && (q.flying || q.ids.size)); });\n    let said = false', 'return !!(q && q.flying); });\n    let said = false', 'the door judges flights only'), '    const owed = qs.find((q) => q.ids.size);', '    const owed = null;', 'the check judges flights only');
{
  const M = MUT.load('src/task-groups.js', FLIGHT_ONLY(SRC), 'import-flight-only');   // the control writes the doors' settle of 62ebdb2fa back on purpose — stale-pins: kept
  const r = await importOwed(M, 'owed'); check('CONTROL (the doors judging flights only, as 62ebdb2fa\'s settle did): the owed entry is in NEITHER place after the import — red', gateOf(r.owed) && r.code === null && !r.live && !r.inFile, r); }
{ const r = await importOwed(REAL, 'failing'); check('an import while the owed write KEEPS FAILING is refused BY NAME (EVSARCHIVEFAILING), nothing replaced: the entry stays live and owed, and lands once the storage writes again', r.code === 'EVSARCHIVEFAILING' && r.liveN === 501 && gateOf(r.live) && verdictOf(r.inFile), r); }
{ const r = await importOwed(cuts([['      if (failed) tell(ARCHIVE_FAILING(this._archQ.get(failed).failWhy));', '      if (failed) tell(null);'], ["      if (q.failWhy || (n && n.why === 'failed')) { tell(ARCHIVE_FAILING(q.failWhy || String((n && n.code) || 'an error'))); return; }", "      if (q.failWhy || (n && n.why === 'failed')) { tell(null); return; }"], ["    return owed.failWhy ? ARCHIVE_FAILING(owed.failWhy) : ARCHIVE_BUSY('its write was not made');", "    return owed.failWhy ? null : ARCHIVE_BUSY('its write was not made');"]], 'import-over-failing'), 'failing');
  check('CONTROL (a copy whose import goes on over the failed write): the owed entry is in NEITHER place — red', r.code === null && !r.live && !r.inFile, r); }
const taskImportOwed = async (M) => { const w = mk(M); seed(w, 3); const fsrc = path.join(w.dir, 'group.md'); fs.writeFileSync(fsrc, `---\nvibespace_task: ${w.id}\ntitle: arch\n---\n\n## Objective\nthe same group, from a file\n`); const W = w.tg._writer(); const d0 = W.durable;
  let asked = null; W.durable = (f, ...a) => { if (asked === null && String(f).endsWith('.ndjson')) asked = [f]; return d0(f, ...a); };   // B-574d: the door asks the writer (durable), never a synchronous flush
  const t = w.tg._state.tasks[w.id]; t.progress = Array.from({ length: 501 }, (_, i) => ({ id: 'P-' + (0x100000 + i).toString(16), at: Date.UTC(2026, 8, 30, 23, 0) + i * 60e3, note: `n ${i}` })); t.progress = w.tg._keepLive(w.id, t.progress);
  let code = null;
  const err = await new Promise((z) => { w.tg.importArchiveSettled((e) => z(e || null)); });
  if (err) code = err.code || err.message; else { try { w.tg.importFromFile(fsrc); } catch (e) { code = e.code || e.message; } }
  W.durable = d0; land();
  return { code, asked, flushed: Array.isArray(asked) && asked.some((f) => f.endsWith('2026-09.ndjson')), inFile: archLines(w).some((p) => p.id === 'P-100000') }; };
{ const r = await taskImportOwed(REAL); check('the TASK import (a group file) takes the same door: the month an entry is owed to is written before it (the door asks the writer for that month)', gateOf(r.flushed) && verdictOf(r.inFile), r); }
{ const r = await taskImportOwed(MUT.load('src/task-groups.js', FLIGHT_ONLY(SRC), 'task-import-flight-only'));   // the doors' settle of 62ebdb2fa written back on purpose — stale-pins: kept
  check('CONTROL (the doors judging flights only, as 62ebdb2fa\'s settle did): the task import asks the writer nothing for an owed month — red', !r.flushed, r); }

// r2104 THE MUST: THE CONFIGURATION IMPORT (Backup & migrate) is refused WHOLE before any section is applied — the ROUTE driven (src/routes/
// persistence.js on a fake app): a bundle with settings and Task Groups, imported while an Activity-log append is held past its bound
const PRS = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
const configImport = async (Pmod, tag, mode = 'held') => {
  const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
  const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  Pmod.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  const door = (p) => Pmod.router.stack.find((l) => l.route && l.route.path === p && l.route.methods.post).route.stack[0].handle;
  const call = (p, body) => new Promise((resolve) => { const out = { status: 200 }; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined; }, json(o) { out.body = o; resolve(out); this.end(); }, send(o) { out.body = o; resolve(out); this.end(); }, end() { resolve(out); } };   // json/send end the answer, as express's do (an import's turn ends with it — B-574d)
    try { door(p)({ body, headers: { 'sec-fetch-site': 'same-origin' }, query: {}, params: {}, app: { locals: {} }, socket: {} }, res, () => resolve(out)); } catch (e) { out.status = 'threw'; out.code = e && e.code; resolve(out); } });
  const ex = await call('/api/config/export', { sections: ['settings', 'tasks'] });
  const file = ex.body; if (file && file.sections && file.sections.settings) file.sections.settings = { ...file.sections.settings, language: 'ja' };
  tg.addProgress(g.id, { note: 'one more' }); if (mode === 'failing') W.st.failOwed = true; else { W.take(path.join(archDir(w), '2026-09.ndjson')); W.st.holdPast = true; }   // an append held past its bound — or (r2292) an owed one whose write keeps failing
  let flushes = 0; const f0 = W.flushSync; W.flushSync = (...a) => { flushes++; return f0(...a); };   // B-574d: the import's waits are AWAITED — no synchronous flush meanwhile
  const im = await call('/api/config/import', { file, sections: ['settings', 'tasks'], includeSensitive: [] });
  W.flushSync = f0;
  land(); W.st.holdPast = false; W.st.failOwed = false; W.landFlying();
  const again = await call('/api/config/export', { sections: ['settings'] });
  return { exported: ex.status, hadSettings: !!(ex.body && ex.body.sections && ex.body.sections.settings), status: im.status, code: (im.body && im.body.code) || im.code || null, applied: (im.body && im.body.applied) || null, flushes, language: again.body && again.body.sections && again.body.sections.settings && again.body.sections.settings.language };
};
{ const r = await configImport(require(path.join(repo, 'src/routes/persistence.js')), 'real');
  check('THE MUST: a configuration import while an Activity-log append is held past its bound is refused WHOLE by name (409 EVSARCHIVEBUSY), and NO section is applied (the settings stay as they were) — its waits AWAITED, no synchronous flush (B-574d)', r.exported === 200 && gateOf(r.hadSettings) && r.status === 409 && r.code === 'EVSARCHIVEBUSY' && !r.applied && r.flushes === 0 && r.language === 'en', r); }
{ const BUSY = "      if (T && typeof T.importArchiveSettled === 'function') { T.importArchiveSettled(guard((err) => {";   // B-574d: the whole refusal is the AWAITED settle
  const r = await configImport(MUT.load('src/routes/persistence.js', anchored(PRS, BUSY, "      if (false) { T.importArchiveSettled(guard((err) => {", 'import-busy-cut'), 'import-busy-cut'), 'red');
  check('CONTROL (a copy of the route without the whole refusal): the settings are applied first and the Task Groups refused after them — the import is HALF applied (red; the tasks line\'s belt names what was applied)', r.language === 'ja' && r.code === 'EVSARCHIVEBUSY' && gateOf(Array.isArray(r.applied)) && r.applied.length > 0, r); }

{ const PR = path.join(repo, 'src/routes/persistence.js'); delete require.cache[require.resolve(PR)];   // a fresh module: its router is module-level — a second setup's routes would sit behind the first's
  const r = await configImport(require(PR), 'real-failing', 'failing');
  check('r2292: a configuration import while an OWED archive write keeps failing is refused WHOLE by name (503 EVSARCHIVEFAILING), and NO section is applied', r.status === 503 && r.code === 'EVSARCHIVEFAILING' && !r.applied && r.language === 'en', r); }
{ const BUSY = "      if (T && typeof T.importArchiveSettled === 'function') { T.importArchiveSettled(guard((err) => {";   // B-574d: the whole refusal is the AWAITED settle
  const BELT_LINE = "if (e && (e.code === 'EVSARCHIVEBUSY' || e.code === 'EVSARCHIVEFAILING')) return afterAllG(";   // r13240 (2): the belt's guarded answer
  const r = await configImport(MUT.load('src/routes/persistence.js', anchored(anchored(PRS, BUSY, "      if (false) { T.importArchiveSettled(guard((err) => {", 'import-busy-cut2'), BELT_LINE, 'if (false) return afterAllG(', 'import-busy-belt-cut'), 'import-busy-belt-cut'), 'red2');
  check('CONTROL (a copy without the whole refusal AND without the belt — the release): the refusal reaches no answer of its own (the throw\'s 500 — the release left the route unanswered; B-574d\'s guard answers it, and since r13240 (5) with what was applied), never the refusal\'s own 409, after the settings were applied — red', (r.status === 'threw' || r.status === 500) && r.code === 'EVSARCHIVEBUSY' && r.language === 'ja', r); }

// ── ⑥b B-574d, S-groups' IMPORT DOORS (主开发 r13001 / r13005) — the config route driven on a fake app, the archive's append ON ITS WAY
// (not held past its bound: the import's settle WAITS for its landing, off the loop). (A) THE HOLD ASKED AGAIN AT ITS USE: the Task Groups
// store becomes HELD UNREAD while the import waits — once the append lands, the import refuses by the store's own code and applies NOTHING;
// red: the route's answer taken before the wait (the settings applied over a held store). (B) ONE IMPORT AT A TIME: a second import waits
// behind the first — its settle is asked only after the first one's answer; red: no turn (both wait at once). (C) THE STOP INSIDE THE WAIT:
// the first import's flight fails while the hub stops — the one waiting is answered NOT LANDED (EVSIMPORTSTOPPED), nothing of it applied;
// red: a turn that ignores the stop (it imports during the exit)
const importRoad = async (Pmod, tag, scene, extra = {}) => {   // extra: more of the route's setup (r13240 (7): a prices stand-in)
  const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
  const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  Pmod.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { }, ...extra });
  const door = (p) => Pmod.router.stack.filter((l) => l.route && l.route.path === p && l.route.methods.post).pop().route.stack[0].handle;
  let order = 0;
  const call = (p, body, o = {}) => new Promise((resolve) => { const out = { status: 200, n: 0 }; let thrown = false; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined }, json(x) { if (o.throwOnce && !thrown && !(x && x.code === 'import_failed')) { thrown = true; throw Object.assign(new Error('a stand-in throw in the answer'), { code: 'ESTANDIN' }); } out.n++; out.body = x; out.at = ++order; resolve(out); this.end(); }, send(x) { out.n++; out.body = x; resolve(out); this.end(); }, end() { resolve(out); } };   // json/send end the answer (an import's turn ends with it); r13320: answers counted, a throw once on demand
    try { door(p)({ body, headers: { 'sec-fetch-site': 'same-origin', ...(o.headers || {}) }, query: {}, params: {}, app: { locals: {} }, socket: {} }, res, () => resolve(out)); } catch (e) { out.status = 'threw'; out.code = e && e.code; resolve(out); } });
  const ex = await call('/api/config/export', { sections: ['settings', 'tasks'] });
  const fileOf = (language) => ({ ...ex.body, sections: { ...ex.body.sections, settings: { ...ex.body.sections.settings, language } } });
  tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // an append ON ITS WAY: the import's settle waits for it
  const asks = []; const s0 = tg.importArchiveSettled.bind(tg); tg.importArchiveSettled = (a) => { asks.push(order); return s0(a); };   // when each import's settle is asked (by answers so far)
  const out = await scene({ tg, W, call, fileOf, asks, D, settled: () => new Promise((r) => setImmediate(r)) });
  const again = await call('/api/config/export', { sections: ['settings'] });
  return { ...out, language: again.body && again.body.sections && again.body.sections.settings && again.body.sections.settings.language };
};
const PR6 = path.join(repo, 'src/routes/persistence.js');
const freshRoute = (mod) => { if (!mod) { delete require.cache[require.resolve(PR6)]; return require(PR6); } return mod; };
const heldMid = async ({ tg, W, call, fileOf }) => {
  const p = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  tg._unread = { file: 'task-groups.json', code: 'EIO' };   // the store becomes HELD UNREAD while the import waits for the append
  W.landFlying();   // the append lands: the settle answers, the import goes on to its hold read AGAIN
  const im = await p; delete tg._unread;
  return { status: im.status, code: (im.body && im.body.code) || im.code || null };
};
{ const r = await importRoad(freshRoute(), 'held-mid', heldMid);
  check('⑥b (A) the Task Groups store held UNREAD while the import waited for its archive: once the append lands the import refuses by the store\'s own code (503 TASK_GROUPS_UNREAD) and applies NOTHING (the settings stay)', r.status === 503 && r.code === 'TASK_GROUPS_UNREAD' && verdictOf(r.language === 'en'), r); }
{ const REASK = "      // r13005 (2): ASKED AGAIN AT THEIR USE — the store held, and the engine and spend rows judged against the settings as they are now\n      { const held = tasksHeld(); if (held) return res.status(503).json({ error: held, code: 'TASK_GROUPS_UNREAD' }); }\n";
  const r = await importRoad(MUT.load('src/routes/persistence.js', anchored(PRS, REASK, '', 'import-hold-not-reasked'), 'import-hold-not-reasked'), 'held-mid-red', heldMid);
  check('⑥b (A) RED (the answer taken before the wait): the settings are applied over a HELD store, the import stopped only at the Task Groups', verdictOf(r.language === 'ja'), r); }
const twoImports = async ({ W, call, fileOf, asks, settled }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings', 'tasks'], includeSensitive: [] });
  await settled(); const asksBefore = asks.length;
  W.landFlying();   // the first import's append lands
  const A = await a, B = await b;
  return { asksBefore, asks: asks.slice(), A: { status: A.status, at: A.at }, B: { status: B.status, at: B.at } };
};
{ const r = await importRoad(freshRoute(), 'two', twoImports);
  check('⑥b (B) ONE IMPORT AT A TIME: a second import waits behind the first — only the first one\'s settle is asked while its append flies; the second\'s after the first one\'s answer; both answered, applied whole one after the other (the second\'s settings stand)', r.asksBefore === 1 && r.A.status === 200 && r.B.status === 200 && r.A.at < r.B.at && r.asks[1] >= r.A.at && verdictOf(r.language === 'zh'), r); }
{ const r = await importRoad(MUT.load('src/routes/persistence.js', anchored(PRS, "    if (TG && typeof TG.importTurn === 'function') {", '    if (false) {', 'import-no-turn'), 'import-no-turn'), 'two-red', twoImports);
  check('⑥b (B) RED (no turn): the second import\'s settle is asked while the first one still waits — two imports act at once', verdictOf(r.asksBefore === 2), r); }
const stopMid = async ({ W, call, fileOf }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings', 'tasks'], includeSensitive: [] });
  W.st.exiting = true;   // the hub's stop begins
  W.failFlying();   // the first import's append is not written (its flight fails): its settle refuses — its answer ends its turn
  const A = await a, B = await b;
  W.st.exiting = false;
  return { A: { status: A.status, code: A.body && A.body.code }, B: { status: B.status, code: B.body && B.body.code } };
};
{ const r = await importRoad(freshRoute(), 'stop', stopMid);
  check('⑥b (C) THE STOP INSIDE THE WAIT: the first import refused (its append not written), and the one waiting behind it answered NOT LANDED (503 EVSIMPORTSTOPPED) — nothing of it applied (the settings stay)', r.A.status === 503 && r.A.code === 'EVSARCHIVEFAILING' && r.B.status === 503 && r.B.code === 'EVSIMPORTSTOPPED' && verdictOf(r.language === 'en'), r); }
{ const TG_SRC = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
  const IGNORE = MUT.load('src/task-groups.js', anchored(TG_SRC, '      if (exiting()) { for (const job of q.waiting.splice(0)) { if (job.timer) { clearTimeout(job.timer); job.timer = null; } try { job.stopped(IMPORT_STOPPED()); } catch { } } return; }', '', 'import-turn-ignores-stop'), 'import-turn-ignores-stop');
  const r = await importRoad(freshRoute(), 'stop-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, IGNORE.TaskGroupManager.prototype); return stopMid(ctx); });
  check('⑥b (C) RED (a turn that ignores the stop): the waiting import acts during the exit — its settings applied', verdictOf(r.language === 'zh'), r); }

// ⑥b (D) A TURN ALWAYS ENDS (主开发 r13033 (1)): an import whose wait runs to its BOUND still ends its turn at its answer, and the import
// behind it then acts — (D1) the archive's settle at its bound (the append on its way never lands): 409; (D2) the groups' landing at its
// bound (the store's own file held): 503 not on disk; each time the second import (settings only) acts after it and lands. RED (a turn
// that never ends — its end call taken away): the second import stays waiting behind the first after its answer, judged by the turn's
// own state (busy, one waiting) — never by a clock
const turnScene = (which, { judgeStuck = false } = {}) => async ({ tg, W, call, fileOf }) => {
  if (which === 'landing') { W.landFlying(); W.st.holdLanding = true; }   // nothing owed to the archive; the groups' landing held to its bound
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] });
  const A = await a; W.st.holdLanding = false;
  await new Promise((r) => setImmediate(r));
  const turn = { busy: !!(tg._imports && tg._imports.busy), waiting: tg._imports ? tg._imports.waiting.length : -1 };
  if (judgeStuck) return { A: { status: A.status, code: A.body && A.body.code, at: A.at }, turn };
  const B = await b;
  return { A: { status: A.status, code: A.body && A.body.code, notOnDisk: !!(A.body && A.body.notOnDisk), at: A.at }, B: { status: B.status, at: B.at }, turn };
};
{ const r = await importRoad(freshRoute(), 'turn-archive', turnScene('archive'));
  check('⑥b (D1) A TURN ALWAYS ENDS: the archive\'s settle runs to its bound (409 EVSARCHIVEBUSY) — its turn ends at that answer and the import behind it acts (200, its settings stand)', r.A.status === 409 && r.A.code === 'EVSARCHIVEBUSY' && r.B.status === 200 && r.B.at > r.A.at && verdictOf(r.language === 'zh'), r); }
{ const r = await importRoad(freshRoute(), 'turn-landing', turnScene('landing'));
  check('⑥b (D2) A TURN ALWAYS ENDS: the groups\' landing runs to its bound (503, not on disk) — its turn ends at that answer and the import behind it acts (200, its settings stand)', r.A.status === 503 && r.A.notOnDisk === true && r.B.status === 200 && r.B.at > r.A.at && verdictOf(r.language === 'zh'), r); }
{ const END = "if (!fired) { fired = true; try { done(); } catch { /* the turn's own end */ } }";
  const NOEND = MUT.load('src/routes/persistence.js', anchored(PRS, END, 'if (!fired) { fired = true; }', 'import-turn-never-ends'), 'import-turn-never-ends');
  const r = await importRoad(NOEND, 'turn-red', turnScene('archive', { judgeStuck: true }));
  check('⑥b (D) RED (a turn that never ends — its end call taken away): after the first import\'s answer the turn stays busy — the second import never acts (it waits behind it, or its own bound refuses it 409 EVSIMPORTBUSY, r13320 (4))', r.A.status === 409 && verdictOf(r.turn.busy === true), r); }

// ── ⑥c THE IMPORT DOORS' REQUIRED FOLLOW (主开发 r13240 / r13320): THE EXIT'S START ANSWERS EVERY IMPORT; A TURN ALWAYS ENDS; THE WAIT
// FOR A TURN IS BOUNDED; FAILING SAID AT THE BOUND. On importRoad's stand-in writer (its onExitBegin as the writer's: once, at beginExit)
const TGS6 = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
const tgCopy = (from, to, tag) => MUT.load('src/task-groups.js', anchored(TGS6, from, to, tag), tag);
const NOHOOK = tgCopy("    if (W && typeof W.onExitBegin === 'function' && !(q.hookedOn || (q.hookedOn = new WeakSet())).has(W)) { q.hookedOn.add(W); W.onExitBegin(() => this._importsAtExit()); }   // r13333 (7): kept by writer\n", '', 'import-no-exit-hook');
const sleep6 = (ms) => new Promise((z) => setTimeout(z, ms));
const tick6 = () => new Promise((r) => setImmediate(r));
const gidOf = (tg) => Object.keys(tg._state.tasks)[0];
// (1a) a month that lands in the exit's pass; (1b) a holder on its own timer at the stop — each answered at the exit's start
const exitHold = (land) => async ({ W, call, fileOf }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  await tick6();
  W.beginExit();             // the exit's start: the holder (nothing applied yet) is answered at once
  if (land) W.landFlying();  // its month lands in the exit's pass — the settle answers a stopped turn: nothing applied
  const A = await a; await sleep6(150);   // past every bound of the stand-in: a second answer would show
  W.st.exiting = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, n: A.n, asked: (W.st.listenerAsked || ['no exit']).join() };
};
{ const r = await importRoad(freshRoute(), 'exit-month', exitHold(true));
  check('⑥c (1a) THE EXIT\'S START answers the import holding the turn (nothing applied yet) 503 EVSIMPORTSTOPPED ONCE — its month landing in the exit\'s pass applies NOTHING (the settings stay); its listener only ANSWERED (no store write, no durable, no timer, no module\'s first load — r13320 (1))', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && !r.applied && r.n === 1 && r.language === 'en' && r.asked === '', r); }
{ const r = await importRoad(freshRoute(), 'exit-month-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return exitHold(true)(ctx); });
  check('⑥c (1a) RED (no hook at the exit\'s start): the month landing in the exit\'s pass lets the import apply its sections during the exit', verdictOf(r.language === 'ja'), r); }
{ const r = await importRoad(freshRoute(), 'exit-timer', exitHold(false));
  check('⑥c (1b) a holder waiting on its own timer at the stop is answered at the exit\'s start (503 EVSIMPORTSTOPPED), never left to a timer no exit runs', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && r.n === 1, r); }
{ const r = await importRoad(freshRoute(), 'exit-timer-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return exitHold(false)(ctx); });
  check('⑥c (1b) RED (no hook): the holder is answered only by its own bound\'s timer (409) — at a real exit no timer turn comes: no answer', verdictOf(r.code !== 'EVSIMPORTSTOPPED'), r); }
// r13320 (1)'s law READ (the import's listener only answers — (1a) above: nothing asked): the recorder's own control — a listener that
// writes a store, asks a durable and arms a timer is seen asking all three (else (1a)'s «nothing asked» would read nothing)
{ const W = holdWriter(); W.onExitBegin(() => { W.dirty('/nowhere/x.json', { produce: () => 'x' }); W.durable('/nowhere/y.json'); clearTimeout(setTimeout(() => { }, 1)); }); W.beginExit(); W.st.exiting = false;
  const asked = (W.st.listenerAsked || []).join();
  check('⑥c (r13320 (1)) THE LISTENER LAW\'s RECORDER, its control: a listener that asks a store write, a durable and a timer is seen asking each (so (1a)\'s «nothing asked» is a reading)', asked === 'dirty x.json,durable y.json,a timer', asked); }
// (1c) a holder that already APPLIED sections when the exit begins answers ONCE what it applied (主开发 r13320 (3))
{ const r = await importRoad(freshRoute(), 'exit-applied', async ({ W, call, fileOf }) => {
    W.landFlying(); W.st.holdLanding = true;   // nothing owed: the import applies at once, then waits for its groups' landing
    const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
    await tick6(); W.beginExit();
    const A = await a; await sleep6(250); W.st.exiting = false; W.st.holdLanding = false;
    return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, error: A.body && A.body.error, n: A.n, asked: (W.st.listenerAsked || ['no exit']).join() }; });
  check('⑥c (1c) a holder that had APPLIED sections when the exit began answers ONCE what it applied — 503 EVSIMPORTSTOPPED with applied and «VibeSpace was stopping before this import finished» (r13322 (a)); its landing\'s later answer says nothing', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.includes('settings') && /stopping before this import finished/.test(r.error || '') && r.n === 1, r); }
// (1d) r13320 (3): a holder whose only applied part is a SENSITIVE store (the mounts — the person's own import, its landing held) answers at
// the exit's start what it applied, never «nothing applied». RED: a copy whose sensitive stores are pushed to the list without marking
// the turn applied (the follow's first build: an import of the mounts alone was answered «nothing of it applied»)
{ const PP = ['four', 'words', 'joined'].join('-');   // the export's passphrase (built at the run)
  const mountsOf = () => { const m = { got: [], held: null }; m.api = { exportBundle: () => ({ mounts: [{ id: 'm-0001', name: 'a share' }] }), importBundle: (b) => { m.got.push(b); }, whenSaved: (_x, cb) => { m.held = cb; } }; return m; };
  const sensScene = async (Pmod, tag) => { const m = mountsOf();
    const r = await importRoad(Pmod, tag, async ({ W, call }) => {
      W.landFlying();   // nothing owed: the import goes on at once
      const ex = await call('/api/config/export', { sections: [], includeSensitive: ['mounts'], passphrase: PP });
      const a = call('/api/config/import', { file: ex.body, sections: [], includeSensitive: ['mounts'], passphrase: PP });
      for (let k = 0; k < 100 && !m.held; k++) await tick6();   // the mounts applied, their landing held
      W.beginExit();
      const A = await a; await sleep6(150); W.st.exiting = false;
      return { exported: !!(ex.body && ex.body.sensitive), status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, error: A.body && A.body.error, n: A.n, got: m.got.length };
    }, { getMounts: () => m.api });
    return r; };
  const r = await sensScene(freshRoute(), 'exit-sensitive');
  check('⑥c (1d) a holder whose only applied part is a SENSITIVE store (the mounts, their landing held) answers at the exit\'s start ONCE what it applied — 503 EVSIMPORTSTOPPED, applied [mounts], «VibeSpace was stopping before this import finished»', r.exported && r.got === 1 && r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.join() === 'mounts' && /stopping before this import finished/.test(r.error || '') && r.n === 1, r);
  const NODID = MUT.load('src/routes/persistence.js', anchored(PRS, "      const did = (what) => { applied.push(what); appliedHere.push(what); turn.applied = true; };", "      const did = (what) => { applied.push(what); };", 'import-sensitive-unmarked'), 'import-sensitive-unmarked');
  const x = await sensScene(NODID, 'exit-sensitive-red');
  check('⑥c (1d) RED (the sensitive stores not marked applied): the mounts applied, yet the exit\'s answer says nothing of them', x.got === 1 && verdictOf(!(Array.isArray(x.applied) && x.applied.includes('mounts'))), x); }
// (1e) r13322 (b): a holder that APPLIED something and was handed NO atExit is answered the part words through stopped (an empty list: it
// named none) — never «nothing of this import was applied». RED: the turn's end as first built (no atExit ⇒ the «nothing applied» words)
{ const noAtExit = (M) => { const W = holdWriter(), D = freshDir(); const tg = new M.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W });
    let got = null, n = 0; tg.importTurn((done, turn) => { turn.applied = true; /* it waits: its landing never comes */ }, (err) => { got = err; n++; });
    W.beginExit(); W.st.exiting = false;
    return { n, code: got && got.code, part: !!(got && got.part), words: got && got.message, applied: got && got.applied }; };
  const r = noAtExit(REAL);
  check('⑥c (1e) r13322 (b): a holder that applied something and was handed no atExit is answered ONCE the part words through stopped (EVSIMPORTSTOPPED, «before this import finished», an empty list) — never «nothing applied»', r.n === 1 && r.code === 'EVSIMPORTSTOPPED' && r.part && /before this import finished/.test(r.words || '') && Array.isArray(r.applied) && r.applied.length === 0, r);
  const OLDEND = tgCopy("    try { if (!h.turn.applied) h.stopped(IMPORT_STOPPED()); else if (typeof h.atExit === 'function') h.atExit(IMPORT_PART); else h.stopped(IMPORT_PART([])); } catch { }\n", "    try { if (h.turn.applied && typeof h.atExit === 'function') h.atExit(IMPORT_PART); else h.stopped(IMPORT_STOPPED()); } catch { }\n", 'import-part-no-atexit');
  const x = noAtExit(OLDEND);
  check('⑥c (1e) RED (the end as first built): the applied holder with no atExit is told «nothing of this import was applied»', verdictOf(/nothing of this import was applied/.test(x.words || '')), x); }
// (1f) r13333 (1): A STORE SET ASIDE IS SAID at the exit too — a DAMAGED bookmarks.json the person's import set aside first (kept whole
// under a dated name), then applied; the exit's start answers the holder: its part answer carries setAside (the page appends its
// existing sentence). RED: a copy whose exit answers drop it (the follow as first built: a store moved aside and nothing says so)
const PAGE6 = { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' };   // the owner's page (the person verdict: the damaged door's own)
const asideScene = (Pmod, tag) => importRoad(Pmod, tag, async ({ W, call, fileOf, D }) => {
  W.landFlying(); W.st.holdLanding = true;   // nothing owed: the import applies at once, then waits for its stores' landing
  fs.writeFileSync(path.join(D, 'bookmarks.json'), 'not a list {');   // DAMAGED: the person's whole replace sets it aside first
  const file = fileOf('ja'); file.sections = { ...file.sections, bookmarks: [] };
  const a = call('/api/config/import', { file, sections: ['settings', 'tasks', 'bookmarks'], includeSensitive: [] }, { headers: PAGE6 });   // the groups' landing held: it waits there
  await tick6(); W.beginExit();
  const A = await a; await sleep6(250); W.st.exiting = false; W.st.holdLanding = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, setAside: (A.body && A.body.setAside) || null, n: A.n,
    kept: fs.readdirSync(D).filter((x) => x.startsWith('bookmarks') && x !== 'bookmarks.json').length };
});
{ const r = await asideScene(freshRoute(), 'exit-aside');
  check('⑥c (1f) r13333 (1): a stop after the import SET A DAMAGED STORE ASIDE — the exit\'s part answer says it (setAside: bookmarks.json, kept whole under a dated name), once', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.includes('bookmarks') && Array.isArray(r.setAside) && r.setAside.some((x) => /bookmarks\.json/.test(x)) && r.kept >= 1 && r.n === 1, r);
  const PRSA = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const NOASIDE = MUT.load('src/routes/persistence.js', anchored(PRSA, "    const asideNow = () => { const a = asideOf.get(req) || []; return a.length ? { setAside: a.slice() } : {}; };", '    const asideNow = () => ({});', 'import-exit-no-aside'), 'import-exit-no-aside');
  const x = await asideScene(NOASIDE, 'exit-aside-red');
  check('⑥c (1f) RED (the exit\'s answers without setAside): the store was moved aside and the answer says nothing of it', x.kept >= 1 && verdictOf(x.setAside === null), x); }
// (4) r13333 (4), as asked by r13320 (1): with an import WAITING — the import doors' OWN listener on the REAL writer — the exit's first
// write is still the person's act (its rank-0 pass's first), and both imports were answered at the exit's start, before that pass
{ const SWM = require(path.join(repo, 'src/store-writer.js')), D = freshDir(), said = [];
  const Wr = SWM.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } } });
  try {
    const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: Wr }); Wr.flushSync();   // nothing of the scene's own setup owed
    const answers = [];
    tg.importTurn(() => { /* the holder waits: its landing never comes */ }, (err) => answers.push(`holder ${err && err.code}`));
    tg.importTurn(() => { answers.push('the second ran'); }, (err) => answers.push(`waiting ${err && err.code}`));
    const act = path.join(D, 'acts.json');
    Wr.dirty(act, { name: 'acts.write', produce: () => '{"act":1}', rank: 0, urgent: true, debounceMs: 0 });   // a person's act, owed at the stop
    Wr.beginExit();
    const atBegin = answers.slice();
    const r0 = Wr.exitFlush({ only: 'rank0' }); Wr.exitFlush({ debtMs: 0 });
    const r = { atBegin: atBegin.join(' · '), first: r0.written[0] || null, rank0: r0.written.join(','), onDisk: fs.existsSync(act) };
    check('⑥c (4) r13333 (4): with an import WAITING (the import doors\' own listener on the real writer), both imports answered at the exit\'s start (503 EVSIMPORTSTOPPED) and the exit\'s first write is still the person\'s act', r.atBegin === 'waiting EVSIMPORTSTOPPED · holder EVSIMPORTSTOPPED' && r.first === 'acts.write' && r.onDisk, r);
  } finally { try { Wr.stop(); } catch { } }
}
// (2) THE BELT: a throw inside a final answer callback (afterAll's, on the writer's road: the bookmarks' landing answered by a timer) is
// answered (500 by its words, with what was applied) and the turn ENDS — the next import acts. RED: that callback outside the guard
const beltScene = (absorb) => async ({ W, call, fileOf }) => {
  W.landFlying(); W.st.holdLanding = true;   // the bookmarks' landing answers from a timer: outside every synchronous run of the route
  const f = fileOf('ja'); f.sections.bookmarks = [];
  let swallowed = null; const onUE = (e) => { swallowed = e && e.code; };
  if (absorb) process.on('uncaughtException', onUE);
  const a = call('/api/config/import', { file: f, sections: ['settings', 'bookmarks'], includeSensitive: [] }, { throwOnce: true });
  await sleep6(200); W.st.holdLanding = false;
  const b = Promise.race([call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] }), sleep6(400).then(() => ({ status: 'waiting' }))]);
  const A = await Promise.race([a, sleep6(50).then(() => ({ status: 'unanswered' }))]), B = await b;
  if (absorb) process.removeListener('uncaughtException', onUE);
  return { A: { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied }, B: { status: B.status }, swallowed };
};
{ const r = await importRoad(freshRoute(), 'belt', beltScene(false));
  check('⑥c (2) A TURN ALWAYS ENDS — a throw inside afterAll\'s final answer (the writer\'s road) is answered 500 by its words with what was applied, and the import behind it acts (200)', r.A.status === 500 && r.A.code === 'ESTANDIN' && Array.isArray(r.A.applied) && r.A.applied.includes('settings') && r.B.status === 200, r); }
{ const PRS6 = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const UNGUARDED = MUT.load('src/routes/persistence.js', anchored(PRS6, '    const afterAllG = (holds, answer) => afterAll(holds, guardedAnswer(answer));\n', '    const afterAllG = (holds, answer) => afterAll(holds, (...a) => (turn.stopped ? undefined : answer(...a)));\n', 'import-belt-off'), 'import-belt-off');
  const r = await importRoad(UNGUARDED, 'belt-red', beltScene(true));
  check('⑥c (2) RED (the final answer outside the guard): the throw escapes on the writer\'s road, the first import is never answered and the turn stays open — the next import never acts (refused 409 EVSIMPORTBUSY at its bound, r13320 (4))', verdictOf(r.A.status === 'unanswered' && r.B.status !== 200), r); }
// (4) THE WAIT FOR A TURN IS BOUNDED (the writer's synchronous bound — the stand-in's 100 ms): a second import that waits past it is refused
// 409 EVSIMPORTBUSY, nothing of it applied. RED: no bound — it waits, then acts after the first
const busyScene = async ({ W, call, fileOf }) => {
  W.st.holdLanding = true; setTimeout(() => W.landFlying(), 80);   // the first holds ~180 ms: its month at 80 ms, then its groups' landing 100 ms
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] });
  const B = await b, A = await a; await sleep6(150); W.st.holdLanding = false;
  return { A: { status: A.status }, B: { status: B.status, code: B.body && B.body.code } };
};
{ const r = await importRoad(freshRoute(), 'busy', busyScene);
  check('⑥c (4) THE WAIT FOR A TURN IS BOUNDED: the import that waited past the writer\'s bound is refused 409 EVSIMPORTBUSY, nothing of it applied (the first one\'s settings stand)', r.B.status === 409 && r.B.code === 'EVSIMPORTBUSY' && r.language === 'ja', r); }
{ const NOBOUND = tgCopy("      job.timer = setTimeout(() => { job.timer = null; const i = q.waiting.indexOf(job); if (i < 0) return; q.waiting.splice(i, 1); try { stopped(IMPORT_BUSY()); } catch { } }, bound);\n      job.timer.unref?.();\n", '', 'import-turn-unbounded');
  const r = await importRoad(freshRoute(), 'busy-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOBOUND.TaskGroupManager.prototype); return busyScene(ctx); });
  check('⑥c (4) RED (no bound): the second import waits past it and acts after the first — its settings applied', verdictOf(r.B.status === 200 && r.language === 'zh'), r); }
// (6) FAILING AT THE BOUND by the writer's own record: an owed month whose write FAILED and is retried past the bound (its durable never
// answers in the wait) — 503 EVSARCHIVEFAILING, never «still being written». RED: the bound says BUSY (409)
const failBound = async ({ tg, W, call, fileOf }) => {
  W.landFlying(); tg.addProgress(gidOf(tg), { note: 'owed again' }); W.st.failPending = true;
  const A = await call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  W.st.failPending = false;
  return { status: A.status, code: A.body && A.body.code, error: A.body && A.body.error };
};
{ const r = await importRoad(freshRoute(), 'fail-bound', failBound);
  check('⑥c (6) AT THE BOUND a write the writer\'s own record calls FAILED is said FAILING (503 EVSARCHIVEFAILING), nothing applied', r.status === 503 && r.code === 'EVSARCHIVEFAILING' && r.language === 'en', r); }
{ const NOFAILWORD = tgCopy("      for (const f of still) { const q = this._archQ.get(f); let n = null; try { n = typeof W.whyNotDurable === 'function' ? W.whyNotDurable(f) : null; } catch { n = null; } if (q.failWhy || (n && n.why === 'failed')) { tell(ARCHIVE_FAILING(q.failWhy || String((n && n.code) || 'an error'))); return; } }\n", '', 'import-bound-no-fail-word');
  // importRoad's own wrapper of importArchiveSettled is bound to the REAL method — the copy's settle must be the one asked
  const r = await importRoad(freshRoute(), 'fail-bound-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOFAILWORD.TaskGroupManager.prototype); delete ctx.tg.importArchiveSettled; return failBound(ctx); });
  check('⑥c (6) RED (the bound reads no record): a failing storage said «still being written» (409 EVSARCHIVEBUSY)', verdictOf(r.code === 'EVSARCHIVEBUSY'), r); }

// ⑥c (7) THE PRICES' HOLD READ AGAIN after the groups' wait (r13005 (2)): a hold that appears while the groups land stops the import at
// the pricing section — 503 prices_unread naming what was applied, the prices never set. RED: the re-read taken away (the prices set)
const pricesUH = () => { const uh = { held: false, set: 0, pricesHeld: () => uh.held, pricesWords: () => 'the price list is held (a stand-in)', setPricing: () => { uh.set++; }, lastCatalogSkips: () => [] }; return uh; };
const pricesScene = (uh) => async ({ W, call, fileOf }) => {
  W.landFlying(); W.st.slowLanding = 40;   // the groups LAND after a short wait (never their bound)
  const f = fileOf('ja'); f.sections.pricing = { 'a-stand-in-model': { input: 1, output: 2 } };
  const a = call('/api/config/import', { file: f, sections: ['settings', 'tasks', 'pricing'], includeSensitive: [] });
  await tick6(); uh.held = true;   // the prices' hold appears while the groups land
  const A = await a; await sleep6(150); W.st.slowLanding = 0; uh.held = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, set: uh.set, error: A.body && A.body.error };
};
{ const uh = pricesUH(); const r = await importRoad(freshRoute(), 'prices-again', pricesScene(uh), { getUsageHistory: () => uh });
  check('⑥c (7) THE PRICES\' HOLD READ AGAIN after the groups\' wait: 503 prices_unread naming what was applied (settings, tasks), the prices never set', r.status === 503 && r.code === 'prices_unread' && Array.isArray(r.applied) && r.applied.includes('settings') && r.applied.includes('tasks') && r.set === 0, r); }
{ const PRS7 = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const ONCE = MUT.load('src/routes/persistence.js', anchored(PRS7, "        if ([].concat(sections).includes('pricing') && file.sections.pricing !== undefined && getUsageHistory?.()?.pricesHeld?.()) return afterAllG(", "        if (false) return afterAllG(", 'import-prices-not-reread'), 'import-prices-not-reread');
  const uh = pricesUH(); const r = await importRoad(ONCE, 'prices-again-red', pricesScene(uh), { getUsageHistory: () => uh });
  check('⑥c (7) RED (the prices\' hold not read again): the prices set over a hold that appeared in the wait', verdictOf(r.set === 1), r); }
// ⑥c (7) THE ARCHIVE'S SETTLE ANSWERS ONCE, its timer cleared at that answer: the month lands before the bound, and the bound passing
// after it says nothing more. RED: the once-guards taken away (a second answer at the bound)
const settleOnce = async (M) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'once' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const answers = []; tg.importArchiveSettled((err) => answers.push(err ? err.code : 'settled'));
  W.landFlying(); await sleep6(250);   // past the stand-in's bound (100 ms)
  return answers.join(','); };
{ const r = await settleOnce(REAL);
  check('⑥c (7) THE ARCHIVE\'S SETTLE ANSWERS ONCE: the month landed before the bound — «settled», and the bound passing after it says nothing more', r === 'settled', r); }
{ const TWICE2 = MUT.load('src/task-groups.js', anchored(anchored(TGS6, "    const tell = (err) => { if (said) return; said = true; if (timer) clearTimeout(timer);", "    const tell = (err) => { said = true;", 'settle-not-once-a'), "    timer = setTimeout(() => {   // THE BOUND: what still owes or flies is refused by name (the flush's words), a flight held from now (r2104 (a))\n      if (said) return;\n", "    timer = setTimeout(() => {\n", 'settle-not-once-b'), 'settle-not-once-2');
  const r = await settleOnce(TWICE2);
  check('⑥c (7) RED (the once-guards taken away): the settle answers again at its bound', verdictOf(r.split(',').length === 2), r); }

// ⑥c (7) THE ENGINE ROWS ASKED AGAIN after the archive's wait (r13005 (2)): an import by a bearer carries the engine row the settings hold
// (no change: it passes the first ask); a person changes that row while the import waits — at its use the import would change it back:
// 403, nothing applied. RED: the re-ask taken away (the row put back and the settings applied)
const ENGINE_ROW = 'plugin.a-stand-in.engine.executablePath';
const engineScene = async ({ W, call, fileOf }) => {
  const cur = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  await call('/api/settings', { ...cur, [ENGINE_ROW]: '/opt/a' });   // the person's own write: the row as the import carries it
  const f = fileOf('ja'); f.sections.settings = { ...f.sections.settings, [ENGINE_ROW]: '/opt/a' };
  const a = call('/api/config/import', { file: f, sections: ['settings', 'tasks'], includeSensitive: [] }, { headers: { authorization: 'Bearer a-stand-in' } });
  await tick6();
  const now = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  await call('/api/settings', { ...now, [ENGINE_ROW]: '/opt/b' });   // the person changes it while the import waits for its archive
  W.landFlying();
  const A = await a;
  const after = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  return { status: A.status, row: after[ENGINE_ROW] };
};
{ const r = await importRoad(freshRoute(), 'engine-again', engineScene);
  check('⑥c (7) THE ENGINE ROWS ASKED AGAIN after the archive\'s wait: the bearer\'s import would put back the row a person changed meanwhile — 403, nothing applied (the row the person set stands, the settings stay)', r.status === 403 && r.row === '/opt/b' && r.language === 'en', r); }
{ const PRS8 = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const NOREASK = MUT.load('src/routes/persistence.js', anchored(PRS8, "      if (settingsAsked && refuseEngineRows(req, res, file.sections.settings)) return undefined;\n      if (settingsAsked && refuseSpendRows(req, res, file.sections.settings)) return undefined;\n", '', 'import-rows-not-reasked'), 'import-rows-not-reasked');
  const r = await importRoad(NOREASK, 'engine-again-red', engineScene);
  check('⑥c (7) RED (the rows not asked again): the import puts back the row the person changed, and its settings applied', verdictOf(r.row === '/opt/a' && r.language === 'ja'), r); }

// ⑥c (主开发 r13320 (2)) THE ANSWER AT THE EXIT'S START REACHES THE PAGE: the config route served by a REAL http server (express, the
// route's own router), a REAL client — the import waits on its archive; the exit begins (the stop's road, then the crash road): the client
// reads 503 and its code in the body. And THE CRASH ROAD's LIMIT BY MEASURE: a child process that answers and ends in the same synchronous
// run (process.exit right after res.end, as the crash road's exit) — does the body reach the client?
{ const http = require('http'), express = require('express');
  const wire = async (road, M = REAL) => {
    const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
    const W = holdWriter(); const tg = new M.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'wire' }); const w = { tg, id: g.id, dir: D };
    seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
    const Pm = freshRoute();
    Pm.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
    const app = express(); app.use(express.json({ limit: '64mb' })); app.use(Pm.router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
    const post = (p, body) => new Promise((resolve) => { const b = Buffer.from(JSON.stringify(body)); const rq = http.request({ host: '127.0.0.1', port, path: p, method: 'POST', agent: false, headers: { 'content-type': 'application/json', 'content-length': b.length, 'sec-fetch-site': 'same-origin' } }, (rs) => { let s = ''; rs.setEncoding('utf8'); rs.on('data', (d) => { s += d; }); rs.on('end', () => { let j = null; try { j = JSON.parse(s); } catch { } resolve({ status: rs.statusCode, body: j }); }); }); rq.on('error', (e) => resolve({ status: 'error', code: e.code })); rq.end(b); });
    try {
      const ex = await post('/api/config/export', { sections: ['settings', 'tasks'] });
      const file = { ...ex.body, sections: { ...ex.body.sections, settings: { ...ex.body.sections.settings, language: 'ja' } } };
      tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // the import's settle waits for it
      const a = post('/api/config/import', { file, sections: ['settings', 'tasks'], includeSensitive: [] });
      for (let k = 0; k < 200 && !(tg._imports && tg._imports.busy); k++) await sleep6(5);   // the import holds its turn on the server
      W.beginExit({ crash: road === 'crash' });
      const A = await Promise.race([a, sleep6(2000).then(() => ({ status: 'no answer' }))]);
      return { status: A.status, code: A.body && A.body.code };
    } finally { W.st.exiting = false; srv.close(); srv.closeAllConnections?.(); }
  };
  const stop = await wire('stop'), crash = await wire('crash');
  check('⑥c (r13320 (2)) THE ANSWER AT THE EXIT\'S START REACHES THE CLIENT: a real http client reads 503 EVSIMPORTSTOPPED in the body — on the stop\'s road and on the crash road', stop.status === 503 && stop.code === 'EVSIMPORTSTOPPED' && crash.status === 503 && crash.code === 'EVSIMPORTSTOPPED', { stop, crash });
  const red = await wire('stop', NOHOOK);
  check('⑥c (r13320 (2)) RED (no hook at the exit\'s start): the client reads no 503 EVSIMPORTSTOPPED — only what the bound\'s timer says, which no real exit runs', verdictOf(red.code !== 'EVSIMPORTSTOPPED'), red);
  // THE CRASH ROAD's END, by measure (r13320 (2)): a child hub of the crash road's shape — express answers a held import from inside
  // process.on('uncaughtException') (the hook's answer at beginExit({crash: true})), then process.exit in the SAME synchronous run, as
  // server.js's crash road does after its exitFlush. Five tries: does the 503 and its code reach the client whole?
  const CHILD = path.join(freshDir(), 'crash-road-answer.cjs');
  fs.writeFileSync(CHILD, [
    `const http = require('http'), express = require(${JSON.stringify(require.resolve('express'))});`,
    "const app = express(); app.use(express.json()); let held = null;",
    "app.post('/api/config/import', (req, res) => { held = res; setTimeout(() => { throw new Error('a crash of the hub (a stand-in)'); }, 30); });",
    "process.on('uncaughtException', () => { try { held.status(503).json({ error: 'VibeSpace was stopping — the import was not applied.', code: 'EVSIMPORTSTOPPED' }); } catch { } process.exit(1); });",
    "const s = http.createServer(app); s.listen(0, '127.0.0.1', () => { process.stdout.write(String(s.address().port) + '\\n'); });",
    ''].join('\n'));
  const { spawn } = require('child_process');
  const once = () => new Promise((resolve) => { let done = false; const end = (x) => { if (!done) { done = true; clearTimeout(tm); resolve(x); } };
    const ch = spawn(process.execPath, [CHILD], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = '';
    const tm = setTimeout(() => { try { ch.kill('SIGKILL'); } catch { } end({ status: 'timeout' }); }, 5000);
    ch.stdout.on('data', (d) => { out += d; if (!/\n/.test(out) || done) return; const port = Number(out.trim()); const b = Buffer.from(JSON.stringify({ file: {} }));
      const rq = http.request({ host: '127.0.0.1', port, path: '/api/config/import', method: 'POST', agent: false, headers: { 'content-type': 'application/json', 'content-length': b.length } }, (rs) => { let s = ''; rs.setEncoding('utf8'); rs.on('data', (x) => { s += x; }); rs.on('end', () => { let j = null; try { j = JSON.parse(s); } catch { } end({ status: rs.statusCode, code: j && j.code }); }); rs.on('error', (e) => end({ status: rs.statusCode, cut: e.code || 'cut' })); });
      rq.on('error', (e) => end({ status: 'error', err: e.code })); rq.end(b); }); });
  const tries = []; for (let k = 0; k < 5; k++) tries.push(await once());
  const whole = tries.filter((x) => x.status === 503 && x.code === 'EVSIMPORTSTOPPED').length;
  console.log(`  · (r13320 (2)) THE CRASH ROAD's END by measure: the 503 answered inside the crash's handler, then process.exit in the same run — whole at the client ${whole} of 5 (${JSON.stringify(tries)})`);
  // 主开发 r13333 (5): ASSERTED — every reading was five of five (gate 3 at af40a41d7, box and UTC; a run of one at ff6477d10, box)
  check('⑥c (r13320 (2), r13333 (5)) THE CRASH ROAD\'s END: the 503 written inside the crash\'s handler, then process.exit in the same run, reaches the client WHOLE — five tries of five', tries.length === 5 && whole === 5, tries);
}

// ⑥c (3) THE TASK-FILE ROUTE'S TURN (POST /api/tasks/import, src/server/task-groups-wiring.js on a fake app, the stand-in writer): its turn
// ends at its answer (the next one acts); the archive's refusals by their codes (409 at the bound, 503 a failed write); the exit's start
// answers it (503 EVSIMPORTSTOPPED); a synchronous throw at the start of its run is ANSWERED (400) and the turn ends. Each with its red
const TGW_PATH = path.join(repo, 'src/server/task-groups-wiring.js'), TGW_SRC = fs.readFileSync(TGW_PATH, 'utf8');
const fileRoad = async (Wmod, tag, scene) => {
  const D = freshDir(); const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'file' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  const F = path.join(D, 'group.md'); await tg.exportToFile(g.id, F);
  const routes = {}; const app = { get: (pp, h) => { routes['GET ' + pp] = h; }, post: (pp, h) => { routes['POST ' + pp] = h; }, patch: (pp, h) => { routes['PATCH ' + pp] = h; }, delete: (pp, h) => { routes['DELETE ' + pp] = h; }, put() { }, use() { } };
  (Wmod || require(TGW_PATH)).mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => '', spendGuard: null });
  const imp = () => new Promise((resolve) => { const out = { status: 200, n: 0 }; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined; }, json(x) { out.n++; out.body = x; resolve(out); this.end(); }, end() { resolve(out); } };
    try { routes['POST /api/tasks/import']({ body: { path: F }, headers: {}, query: {}, params: {} }, res); } catch (e) { out.status = 'threw'; resolve(out); } });
  const later = (pr, ms) => Promise.race([pr, sleep6(ms).then(() => ({ status: 'unanswered' }))]);
  return scene({ tg, W, w, imp, later });
};
const fileTwo = async ({ imp, later }) => { const A = await later(imp(), 1000), B = await later(imp(), 1000); return { A: A.status, B: B.status }; };
{ const r = await fileRoad(null, 'file-two', fileTwo);
  check('⑥c (3) the task-file import\'s TURN ENDS at its answer: two imports one after the other, both answered (200, 200)', r.A === 200 && r.B === 200, r); }
{ const NOEND = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "if (!fired) { fired = true; try { done(); } catch { /* the turn's own end */ } } return r; };\n      // r13240 (3)", "if (!fired) { fired = true; } return r; };\n      // r13240 (3)", 'file-turn-no-end'), 'file-turn-no-end');
  const r = await fileRoad(NOEND, 'file-two-red', fileTwo);
  check('⑥c (3) RED (its turn never ended): the second task-file import never acts (it waits, or its bound refuses it 409 EVSIMPORTBUSY — r13320 (4))', verdictOf(r.B !== 200), r); }
const fileRefusals = async ({ tg, W, w, imp, later }) => {
  tg.addProgress(w.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // an append on its way, never landing: the bound
  const busy = await later(imp(), 1000); W.landFlying();
  tg.addProgress(w.id, { note: 'and one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const p = imp(); await tick6(); W.failFlying();   // its write FAILS inside the wait
  const failing = await later(p, 1000);
  return { busy: [busy.status, busy.body && busy.body.code], failing: [failing.status, failing.body && failing.body.code] };
};
{ const r = await fileRoad(null, 'file-refusals', fileRefusals);
  check('⑥c (3) the task-file import refused BY ITS CODE — 409 EVSARCHIVEBUSY at the archive\'s bound, 503 EVSARCHIVEFAILING for a write that failed in the wait', r.busy[0] === 409 && r.busy[1] === 'EVSARCHIVEBUSY' && r.failing[0] === 503 && r.failing[1] === 'EVSARCHIVEFAILING', r); }
{ const FLAT = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "res.status(ar ? (e.code === 'EVSARCHIVEFAILING' ? 503 : 409) : 400)", 'res.status(400)', 'file-refuse-flat'), 'file-refuse-flat');
  const r = await fileRoad(FLAT, 'file-refusals-red', fileRefusals);
  check('⑥c (3) RED (one status for every refusal): the archive\'s refusals read 400, their meaning lost', verdictOf(r.busy[0] === 400 && r.failing[0] === 400), r); }
const fileStop = async ({ tg, W, w, imp, later }) => {
  tg.addProgress(w.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const a = imp(), b = imp(); await tick6();
  W.beginExit();   // the exit's start: the holder (nothing applied) and the one waiting, both answered at once
  // both read AT ONCE, in a window far inside the stand-in's 100 ms bounds (two 50 ms reads one after the other let the archive's bound
  // end the holder's turn inside the second on a slow machine — the one waiting then answered by the turn's end, not the exit's start)
  const [A, B] = await Promise.all([later(a, 5), later(b, 5)]); W.st.exiting = false;
  return { A: [A.status, A.body && A.body.code], B: [B.status, B.body && B.body.code] };
};
{ const r = await fileRoad(null, 'file-stop', fileStop);
  check('⑥c (3) THE EXIT\'S START answers the task-file import holding the turn and the one waiting — 503 EVSIMPORTSTOPPED each, nothing applied', r.A[0] === 503 && r.A[1] === 'EVSIMPORTSTOPPED' && r.B[0] === 503 && r.B[1] === 'EVSIMPORTSTOPPED', r); }
{ const r = await fileRoad(null, 'file-stop-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return fileStop(ctx); });
  check('⑥c (3) RED (no hook): at the exit\'s start neither is answered', verdictOf(r.A[0] === 'unanswered' && r.B[0] === 'unanswered'), r); }
// r13333 (2): A TURN ALWAYS ENDS — a throw in go() OUTSIDE its inner try (the landing's ask itself throws, after the group was
// applied) is answered through the settle callback's guard: 500 by its words with what was applied, and the turn ends (the next import
// is answered). RED: the settle's callback as first built (its own catch swallows the throw: no answer, the turn open)
const fileThrowsLate = async ({ tg, imp, later }) => {
  const p0 = tg.persisted; let thrown = false;
  tg.persisted = function (...x) { if (!thrown) { thrown = true; throw Object.assign(new Error('a placed throw at the landing\'s ask'), { code: 'EPLACED' }); } return p0.apply(this, x); };
  const A = await later(imp(), 1000); tg.persisted = p0;
  const B = await later(imp(), 1000);
  return { A: [A.status, A.body && A.body.code], applied: A.body && A.body.applied, B: B.status };
};
{ const r = await fileRoad(null, 'file-throws-late', fileThrowsLate);
  check('⑥c (3) r13333 (2): a throw after the group was applied (the landing\'s ask) is ANSWERED — 500 EPLACED with what was applied — and the turn ends (the next import 200)', r.A[0] === 500 && r.A[1] === 'EPLACED' && Array.isArray(r.applied) && r.applied.length === 1 && r.B === 200, r); }
{ const NOGUARD = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "          try { if (turn.stopped) return undefined; if (err) return refuse(err); return go(); }\n          catch (e) {", "          { if (turn.stopped) return undefined; if (err) return refuse(err); return go(); }\n          if (false) { const e = null;", 'file-settle-no-guard'), 'file-settle-no-guard');
  const r = await fileRoad(NOGUARD, 'file-throws-late-red', fileThrowsLate);
  check('⑥c (3) RED (the settle\'s callback unguarded): the throw is swallowed — no answer, and the turn stays open (the next import is refused behind it, never 200)', verdictOf(r.A[0] === 'unanswered' && r.B !== 200), r); }
const fileThrow = async ({ tg, imp, later }) => {
  const s0 = tg.importArchiveSettled.bind(tg); let once = true;
  tg.importArchiveSettled = (a) => { if (once) { once = false; throw Object.assign(new Error('a stand-in throw at the start of the run'), { code: 'ESTANDIN' }); } return s0(a); };
  const A = await later(imp(), 300), B = await later(imp(), 1000);
  return { A: A.status, B: B.status };
};
{ const r = await fileRoad(null, 'file-throw', fileThrow);
  check('⑥c (3) a synchronous throw at the start of the task-file import\'s run is ANSWERED (400) and its turn ends — the next one acts (200)', r.A === 400 && r.B === 200, r); }
{ const NOCATCH = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "      } catch (e) { refuse(e); }\n      return undefined;\n    };", "      } finally { }\n      return undefined;\n    };", 'file-run-no-catch'), 'file-run-no-catch');
  const r = await fileRoad(NOCATCH, 'file-throw-red', fileThrow);
  check('⑥c (3) RED (the throw not answered): the request hangs — no answer for it', verdictOf(r.A === 'unanswered'), r); }

// ── ⑦ B-574d family (4), S-groups (主开发 r12116 / r12362): A REMOVAL AND A CLEAR NEVER HOLD THE HUB'S LOOP FOR AN ARCHIVE APPEND ──
// Through the two doors — the DELETE route (src/server/task-groups-wiring.js mountRoutes on a fake app) and the record clear
// (src/server/record-clear.js clear, the owner's) — over the REAL store writer on a stand-in thread whose write of the month file is
// HELD (a fact the leg places, never a clock): (A) while held the loop turns and nothing is answered — the group, its folder and its
// record kept, the entry's words still in its month file; released, the append lands FIRST, then the removal (the folder gone, the
// record on disk without the group at the answer) or the clear (the sentence in the month file at the answer, the landed append kept)
// — ONCE, answered ONCE. (B) Held past the bound (a 600 ms grace: 200 ms, the wait of the synchronous flush it replaces): refused BY
// NAME in that flush's words (409 EVSARCHIVEBUSY; the record clear's EVSARCHIVEBUSY), nothing changed; the next press AT ONCE; once
// it lands the removal goes. (C) Pressed twice while held: ONE removal (the second press joins it), each answered once; the clear
// twice: «cleared», then «already». (D) The hub's stop while held: the exit's flush lands the append and the removal runs INSIDE it,
// the record written and the route answered inside it; the clear's step too. (R) RED: the old synchronous settle planted back answers
// BEFORE the loop turns — it held the loop's turn for the writer's bound.
console.log('⑦ S-groups: a removal and a clear wait for an archive append on its way OFF the loop — the DELETE route and the record clear');
{
  const SWm = require(path.join(repo, 'src/store-writer.js'));
  const STAND = require(path.join(repo, 'scripts/fixtures/store-stand-writer.cjs'));
  const ORCH = require(path.join(repo, 'src/server/record-clear.js'));
  const TGW = require(path.join(repo, 'src/server/task-groups-wiring.js'));
  const QUIET = { log() { }, warn() { }, error() { }, info() { } };
  const MONTH = '2026-09.ndjson', OWNER = { role: 'owner' };
  const sleep = (ms) => new Promise((z) => setTimeout(z, ms));
  const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(5); } };
  const writers = [], stands = [];
  /** a REAL writer whose thread writes through its own stand-in (its bound: a third of `graceMs`) */
  const writerOf = (graceMs) => { const S = STAND.make(path.join(tmpRoot, 'stand-sg-' + (writers.length + 1))); const W = SWm.create({ log: QUIET, workerPath: S.path, durableMs: 60000, graceMs }); writers.push(W); stands.push(S); return { W, S }; };
  const PLANTS = new Map();
  globalThis.__parchPlantRead = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
  const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return check(words, cond, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
  const lineOf = (w, id) => archLines(w).find((x) => x.id === id);
  const recordHas = (w) => { try { return fs.readFileSync(path.join(w.dir, 'task-groups.json'), 'utf8').includes(w.id); } catch { return null; } };
  /** a group over the writer: 5 entries archived in September (landed), 500 live; then ONE more whose append to September FLIES, held */
  const world = async (M, { W, S }) => {
    const dir = freshDir(), tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => { }, writer: W }), g = tg.create({ title: 'arch' });
    const w = { tg, id: g.id, dir, W, S, removals: [] };
    seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); tg._save();
    w.file = path.join(archDir(w), MONTH);
    W.durable(w.file); W.durable(tg._file);   // urgent: the setup's writes go now (no pace)
    await waitFor(() => !W.pending(w.file) && !W.pending(tg._file) && !tg._archQ.size && fs.existsSync(w.file), 10000, 'the setup append and its trim to land');
    const removeNow = tg._removeNow.bind(tg);
    tg._removeNow = (id) => { w.removals.push({ appendLanded: !!lineOf(w, 'P-100005') }); return removeNow(id); };   // each removal, and whether the held append had landed by then
    S.holdUntil(MONTH);
    tg.addProgress(g.id, { note: 'one more' }); W.durable(w.file);   // P-100005 overflows: its append to September is taken, and held
    await waitFor(() => { const q = tg._archQ.get(w.file); return !!(q && q.flying) && W.stats().some((x) => x.file === w.file && x.inflight); }, 5000, 'the append held on the stand-in thread');
    w.routes = {};
    const app = { get: (p, h) => { w.routes['GET ' + p] = h; }, post: (p, h) => { w.routes['POST ' + p] = h; }, patch: (p, h) => { w.routes['PATCH ' + p] = h; }, delete: (p, h) => { w.routes['DELETE ' + p] = h; }, put() { }, use() { } };
    TGW.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => '', spendGuard: null });
    w.rc = ORCH.create({ tasks: tg, log: () => { } });
    return w;
  };
  /** ONE press of the DELETE route: its answers, and at the first one whether the loop had turned and what was there */
  const del = (w) => {
    const p = { answers: [], turned: false };
    setImmediate(() => { p.turned = true; });   // started BEFORE the press: it fires at the loop's next turn
    const res = { code: 200, status(x) { this.code = x; return this; }, setHeader() { }, json(o) { p.answers.push({ status: this.code, body: o }); if (p.answers.length === 1) { p.turnedAtAnswer = p.turned; p.atAnswer = { group: !!w.tg._state.tasks[w.id], folder: fs.existsSync(archDir(w)), record: recordHas(w) }; } } };
    try { w.routes['DELETE /api/tasks/:id']({ params: { id: w.id }, body: {}, headers: {} }, res); } catch (e) { p.threw = e.message; }
    p.atReturn = p.answers.length;
    return p;
  };
  /** ONE press of the record clear (the owner's) on an entry of the group */
  const clr = (w, ref) => {
    const p = { answers: [], turned: false };
    setImmediate(() => { p.turned = true; });
    w.rc.clear({ kind: 'activity', groupId: w.id, id: ref }, { caller: OWNER, answer: (r) => { p.answers.push(r); if (p.answers.length === 1) { p.turnedAtAnswer = p.turned; const l = lineOf(w, ref); p.atAnswer = { cleared: !!(l && l.note === RC.CLEARED_TEXT), words: !!(l && /^note /.test(l.note)), appended: !!lineOf(w, 'P-100005') }; } } }).catch((e) => { p.threw = e.message; });
    return p;
  };
  const flyingOf = (w) => !!(w.tg._archQ.get(w.file) || {}).flying;
  try {
    // (A) the removal: held → the loop turns, nothing answered; released → the append lands, then the removal, answered once
    { const w = await world(REAL, writerOf(30000));
      const p = del(w); await sleep(15);
      const whileHeld = { answers: p.answers.length, turned: p.turned, group: !!w.tg._state.tasks[w.id], folder: fs.existsSync(archDir(w)), record: recordHas(w), flying: flyingOf(w) };
      w.S.unhold(MONTH);
      await waitFor(() => p.answers.length === 1, 5000, 'the removal\'s answer after the landing');
      await sleep(20);
      const after = { answer: p.answers[0], atAnswer: p.atAnswer, answers: p.answers.length, removals: w.removals, folder: fs.existsSync(archDir(w)) };
      console.log(`    (A) remove: ${JSON.stringify({ whileHeld, after })}`);
      check('(A) a removal while its archive append is HELD: the hub\'s loop TURNS and nothing is answered — the group, its folder and its record kept', whileHeld.answers === 0 && whileHeld.turned === true && whileHeld.group && whileHeld.folder && whileHeld.record === true && whileHeld.flying, whileHeld);
      check('(A) released: the append lands FIRST, then the removal runs ONCE (the folder gone, never made again) and the route answers ONCE — 200, the record on disk without the group', after.answers === 1 && after.answer.status === 200 && after.answer.body.success === true && after.answer.body.notOnDisk === undefined && after.atAnswer.group === false && after.atAnswer.folder === false && after.atAnswer.record === false && after.removals.length === 1 && after.removals[0].appendLanded === true && after.folder === false, after); }
    // (A) the clear: held → the loop turns, nothing answered, the words still in the month file; released → the append lands, then the clear
    { const w = await world(REAL, writerOf(30000));
      const p = clr(w, 'P-100001'); await sleep(15);
      const whileHeld = { answers: p.answers.length, turned: p.turned, words: /^note /.test((lineOf(w, 'P-100001') || {}).note || ''), flying: flyingOf(w) };
      w.S.unhold(MONTH);
      await waitFor(() => p.answers.length === 1, 5000, 'the clear\'s answer after the landing');
      await sleep(20);
      const after = { answer: p.answers[0], atAnswer: p.atAnswer, answers: p.answers.length };
      console.log(`    (A) clear: ${JSON.stringify({ whileHeld, after })}`);
      check('(A) a clear of an archived entry while an append to its month is HELD: the loop TURNS, nothing is answered, its words still in the month file', whileHeld.answers === 0 && whileHeld.turned === true && whileHeld.words === true && whileHeld.flying, whileHeld);
      check('(A) released: the append lands FIRST, then the month is rewritten — answered ONCE «cleared», the sentence in the file and the landed append kept', after.answers === 1 && after.answer.ok === true && after.answer.cleared === 1 && !after.answer.notOnDisk && after.atAnswer.cleared === true && after.atAnswer.words === false && after.atAnswer.appended === true, after); }
    // (B) past the bound (a 600 ms grace: 200 ms) — refused by name in the flush's words; the next press at once; landed, it goes
    { const w = await world(REAL, writerOf(600));
      const p = del(w);
      await waitFor(() => p.answers.length === 1, 5000, 'the removal\'s answer at the bound');
      const atBound = { answer: p.answers[0], turned: p.turnedAtAnswer, atAnswer: p.atAnswer, removals: w.removals.length };
      const p2 = del(w);
      const second = { atReturn: p2.atReturn, answer: p2.answers[0] };
      const c = clr(w, 'P-100001');
      await waitFor(() => c.answers.length === 1, 5000, 'the clear\'s answer while held past the bound');
      const clearHeld = { answer: c.answers[0], words: /^note /.test((lineOf(w, 'P-100001') || {}).note || '') };
      w.S.unhold(MONTH);
      await waitFor(() => !flyingOf(w), 5000, 'the held append to land');
      const landed = !!lineOf(w, 'P-100005');
      const p3 = del(w);
      await waitFor(() => p3.answers.length === 1, 5000, 'the removal after the landing');
      const after = { answer: p3.answers[0], atAnswer: p3.atAnswer, removals: w.removals.length };
      console.log(`    (B) ${JSON.stringify({ atBound, second, clearHeld, landed, after })}`);
      check('(B) held past the bound (200 ms here): the removal is REFUSED BY NAME in the synchronous flush\'s words (409 EVSARCHIVEBUSY «still held by the storage after N s»), answered after the loop turned; nothing removed', atBound.answer.status === 409 && atBound.answer.body.code === 'EVSARCHIVEBUSY' && /its write was still held by the storage after \d+\.\d s/.test(atBound.answer.body.error) && atBound.turned === true && atBound.atAnswer.group === true && atBound.atAnswer.folder === true && atBound.removals === 0, atBound);
      check('(B) the next press is refused AT ONCE (answered before the call returns: no second wait), and so is the clear (EVSARCHIVEBUSY), its words kept', second.atReturn === 1 && second.answer.status === 409 && second.answer.body.code === 'EVSARCHIVEBUSY' && /has been held by the storage for \d+ s/.test(second.answer.body.error) && clearHeld.answer.ok === false && clearHeld.answer.code === 'EVSARCHIVEBUSY' && clearHeld.words === true, { second, clearHeld });
      check('(B) once the append lands (its entry in the file), the removal goes: 200, once', landed === true && after.answer.status === 200 && after.atAnswer.group === false && after.atAnswer.folder === false && after.removals === 1, after); }
    // (C) pressed twice while held: ONE removal, each press answered once; the clear twice: «cleared», then «already»
    { const w = await world(REAL, writerOf(30000));
      const a = del(w), b = del(w); await sleep(15);
      const whileHeld = { a: a.answers.length, b: b.answers.length, removals: w.removals.length };
      w.S.unhold(MONTH);
      await waitFor(() => a.answers.length === 1 && b.answers.length === 1, 5000, 'both removals\' answers');
      await sleep(20);
      const after = { a: a.answers, b: b.answers, removals: w.removals.length };
      console.log(`    (C) remove twice: ${JSON.stringify({ whileHeld, after })}`);
      check('(C) the same removal pressed twice while held: neither answered before the landing; after it ONE removal, each press answered ONCE (200)', whileHeld.a === 0 && whileHeld.b === 0 && whileHeld.removals === 0 && after.a.length === 1 && after.b.length === 1 && after.a[0].status === 200 && after.b[0].status === 200 && after.removals === 1, after); }
    { const w = await world(REAL, writerOf(30000));
      const a = clr(w, 'P-100002'), b = clr(w, 'P-100002'); await sleep(15);
      const whileHeld = { a: a.answers.length, b: b.answers.length };
      w.S.unhold(MONTH);
      await waitFor(() => a.answers.length === 1 && b.answers.length === 1, 5000, 'both clears\' answers');
      await sleep(20);
      const after = { a: a.answers, b: b.answers };
      console.log(`    (C) clear twice: ${JSON.stringify({ whileHeld, after })}`);
      check('(C) the same clear pressed twice while held: neither answered before the landing; after it «cleared» once and «already» once, each answered ONCE', whileHeld.a === 0 && whileHeld.b === 0 && after.a.length === 1 && after.b.length === 1 && after.a[0].ok === true && after.a[0].cleared === 1 && after.b[0].ok === true && after.b[0].cleared === 0 && after.b[0].already === 1, after); }
    // (D) the hub's stop while held: the exit's flush lands the append; the removal runs INSIDE it, the record written and the route answered there
    { const w = await world(REAL, writerOf(30000));
      const p = del(w); await sleep(15);
      const before = p.answers.length;
      w.W.beginExit(); w.S.unhold(MONTH); w.W.exitFlush();
      const inside = { answers: p.answers.length, answer: p.answers[0], group: !!w.tg._state.tasks[w.id], folder: fs.existsSync(archDir(w)), record: recordHas(w), removals: w.removals };
      console.log(`    (D) remove: ${JSON.stringify({ before, inside })}`);
      check('(D) the hub stops while the removal waits: the exit\'s flush lands the append, the removal runs INSIDE it (after the landing), the record is written and the route answers 200 inside it', before === 0 && inside.answers === 1 && inside.answer.status === 200 && inside.group === false && inside.folder === false && inside.record === false && inside.removals.length === 1 && inside.removals[0].appendLanded === true, inside); }
    { const w = await world(REAL, writerOf(30000));
      const p = clr(w, 'P-100003'); await sleep(15);
      const before = p.answers.length;
      w.W.beginExit(); w.S.unhold(MONTH); w.W.exitFlush();
      const l = lineOf(w, 'P-100003'), inside = { cleared: !!(l && l.note === RC.CLEARED_TEXT), appended: !!lineOf(w, 'P-100005'), answersInside: p.answers.length };
      console.log(`    (D) clear: ${JSON.stringify({ before, inside })} — NAMED: the record clear's answer rides its await chain, so at a real stop (process.exit in the same run) it is not sent; the clear is made and on disk`);
      check('(D) the hub stops while the clear waits: the exit\'s flush lands the append and the clear runs INSIDE it — the sentence in the month file, the landed append kept', before === 0 && inside.cleared === true && inside.appended === true, inside); }
    // (E) 主开发 r12380: a hold begun inside the wait (the store's first landing met a file that appeared) — at the landing the route
    // answers the hold's own refusal, nothing removed
    { const w = await world(REAL, writerOf(30000));
      const p = del(w); await sleep(15);
      w.tg._appeared();
      w.S.unhold(MONTH);
      await waitFor(() => p.answers.length === 1, 5000, 'the removal\'s answer over a store held meanwhile');
      const a = p.answers[0];
      console.log(`    (E) ${JSON.stringify({ answer: { status: a.status, code: a.body.code, unread: !!a.body.unread }, atAnswer: p.atAnswer })}`);
      check('(E) a store that becomes HELD while the removal waits: at the landing the route answers the hold\'s refusal (503 TASK_GROUPS_UNREAD with its state), the group and its folder kept', a.status === 503 && a.body.code === 'TASK_GROUPS_UNREAD' && !!a.body.unread && p.atAnswer.group === true && p.atAnswer.folder === true, { a, at: p.atAnswer }); }
  } finally { for (const S of stands) { try { S.unhold(MONTH); } catch { } } for (const W of writers) { try { W.stop(); } catch { } } }
  // (R) RED: the old synchronous settle planted back (today's: the month's flight flushed ON THE LOOP within the bound, then the act or
  // the refusal) — its answer comes BEFORE the hub's loop turns: it held the loop's turn for the writer's bound (the legs above go red)
  { const OLD = "    { globalThis.__parchPlantRead && globalThis.__parchPlantRead('R'); const why = this._archiveSettle(due); if (why) { tell({ err: ARCHIVE_BUSY(why) }); return { pending: false, ...out }; } run(); return { pending: false, ...out }; }\n";
    const RED = cuts([['    for (const f of flyingIn()) { const q = this._archQ.get(f), age =', OLD + '    for (const f of flyingIn()) { const q = this._archQ.get(f), age =']], 'sg-old-wait');
    try {
      for (const door of ['remove', 'clear']) {
        const w = await world(RED, writerOf(600));
        PLANTS.clear();   // its own stand-in: the only hold it applied is the held append's (the setup's write was not held)
        const p = door === 'remove' ? del(w) : clr(w, 'P-100001');
        await waitFor(() => p.answers.length === 1, 5000, `the red ${door}'s answer`);
        const facts = { door, answer: p.answers[0], turnedAtAnswer: p.turnedAtAnswer, plantRead: PLANTS.get('R') || 0, applied: w.S.applied(MONTH) };
        w.S.unhold(MONTH);
        await waitFor(() => !flyingOf(w), 5000, `the red ${door}'s held append to land before the next scene`);
        console.log(`    (R) ${JSON.stringify(facts)}`);
        redIf(facts.plantRead > 0 && facts.applied.includes('hold'), `the planted wait read ${facts.plantRead}×, the stand-in's hold applied ${facts.applied.filter((x) => x === 'hold').length}×`,
          facts.turnedAtAnswer === false,
          `RED CONTROL (R) ${door}: the old synchronous settle planted back answers BEFORE the hub's loop turns while the writer holds the append — it held the loop's turn for the writer's bound (the legs above would go red)`, facts);
      }
    } finally { for (const S of stands) { try { S.unhold(MONTH); } catch { } } for (const W of writers) { try { W.stop(); } catch { } } }
  }
  // (F) r12547 F1 JOINED (主开发 r12605 / r12608): A DROP WHILE AN ACT WAITS. The month file's FIRST append (a new store of the writer) is
  // made by the whole lane while ANOTHER append is held on the append lane: PARKED — made, its flight mark set, not posted; the removal or
  // the clear waits for it; a synchronous flush gives it up at its bound (NOT POSTED: nothing of it in the month file) → the archive hears
  // EDROPPED: its ids owed again and asked again, no failWhy — and the waits check finds nothing flying: the act runs AT ONCE. Read in the
  // FILE at the end: the removal took the owed entries with the group (no folder, never made again); the clear's entries are written by
  // the append asked again — each ONCE, the cleared one CLEARED, its words nowhere. RED (W): the writer without the drop's call — the
  // flight mark stays: the act is refused at its bound and nothing is ever appended. RED (H): the archive's hook without its EDROPPED
  // line — the drop read as a failure (failWhy set: an import's settle would say «keeps failing»; «was not written» said)
  {
    const SWsrc = fs.readFileSync(path.join(repo, 'src/store-writer.js'), 'utf8');
    const SW_NOHEAR = MUT.load('src/store-writer.js', editAnchor(SWsrc, "dropped(s, since, 'its lane was held');", 's.dirty = true; s.dirtySince = since;', 'src/store-writer.js'), 'f1-no-hear');
    const TG_NOROAD = patched("      if (e && e.code === 'EDROPPED') { if (q.ids.size) this._archiveAsk(file); return; }\n", '', 'f1-no-road');
    const warnsOf = []; const cw = console.warn;
    const dropWorld = async (SWx, M) => {
      const S = STAND.make(path.join(tmpRoot, 'stand-sg-' + (writers.length + 1))); const W = SWx.create({ log: QUIET, workerPath: S.path, durableMs: 60000, graceMs: 600 }); writers.push(W); stands.push(S);
      const dir = freshDir(), X = path.join(dir, 'held-x.ndjson');
      S.holdUntil('held-x.ndjson'); W.dirty(X, { name: 'held.write', urgent: true, produce: () => ({ append: 'x\n' }) }); W.durable(X).catch(() => { });
      await waitFor(() => W.stats().some((x) => x.file === X && x.inflight), 5000, 'another append held on the append lane');
      const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => { }, writer: W }), g = tg.create({ title: 'arch' });
      const w = { tg, id: g.id, dir, W, S, removals: [] };
      w.file = path.join(archDir(w), MONTH);
      seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); tg._save();
      W.durable(w.file).catch(() => { }); W.durable(tg._file).catch(() => { });
      await waitFor(() => flyingOf(w), 5000, 'the month\'s first append made and parked behind the held append lane');
      w.parkedAt = { flying: flyingOf(w), file: fs.existsSync(w.file) };
      w.routes = {};
      const app = { get: (pp, h) => { w.routes['GET ' + pp] = h; }, post: (pp, h) => { w.routes['POST ' + pp] = h; }, patch: (pp, h) => { w.routes['PATCH ' + pp] = h; }, delete: (pp, h) => { w.routes['DELETE ' + pp] = h; }, put() { }, use() { } };
      TGW.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => '', spendGuard: null });
      w.rc = ORCH.create({ tasks: tg, log: () => { } });
      w.release = async () => { S.unhold('held-x.ndjson'); await W.durable(X, { timeoutMs: 3000 }); await sleep(60); for (let i = 0; i < 3 && (W.pending(w.file) || W.pending(tg._file)); i++) { await W.durable(w.file, { timeoutMs: 2000 }); await W.durable(tg._file, { timeoutMs: 2000 }); } await sleep(40); };
      return w;
    };
    const dropScene = async (door, SWx, M) => {
      console.warn = (m) => warnsOf.push(String(m));
      try {
        const w = await dropWorld(SWx, M), W = w.W;
        const p = door === 'remove' ? del(w) : clr(w, 'P-100001');
        const waited = p.answers.length === 0;
        W.flushSync([w.file], { budgetMs: 80 });   // the parked append given up at the flush's bound: DROPPED
        const q = w.tg._archQ.get(w.file);
        const atDrop = { answered: p.answers.length, flying: flyingOf(w), failWhy: (q && q.failWhy) || null };
        await waitFor(() => p.answers.length === 1, 5000, `the ${door}'s answer`);
        await w.release();
        const lines = archLines(w).filter((x) => /^P-10000[0-4]$/.test(x.id));
        const ids = lines.map((x) => x.id);
        return { door, parkedAt: w.parkedAt, waited, atDrop, answer: p.answers[0], answers: p.answers.length,
          file: { folder: fs.existsSync(archDir(w)), month: fs.existsSync(w.file), ids, once: ids.length === new Set(ids).size, cleared: (lines.find((x) => x.id === 'P-100001') || {}).note === RC.CLEARED_TEXT, words: lines.some((x) => x.id === 'P-100001' && /^note /.test(x.note)), record: recordHas(w) },
          live: { group: !!w.tg._state.tasks[w.id], words: !!(w.tg._state.tasks[w.id] && w.tg._state.tasks[w.id].progress.some((x) => x.id === 'P-100001' && /^note /.test(x.note))) },
          warned: warnsOf.splice(0).filter((m) => /archive append was not written/.test(m)).length };
      } finally { console.warn = cw; }
    };
    try {
      { const r = await dropScene('remove', SWm, REAL);
        console.log(`    (F) remove: ${JSON.stringify(r)}`);
        check('(F) A DROP WHILE THE REMOVAL WAITS (主开发 r12605): the month\'s first append PARKED (its flight mark set, nothing on disk), the removal waiting; the flush\'s drop clears the flight mark with no failWhy and the removal runs AT ONCE — answered ONCE, 200',
          r.parkedAt.flying === true && r.parkedAt.file === false && r.waited === true && r.atDrop.flying === false && r.atDrop.failWhy === null && r.answers === 1 && r.answer.status === 200 && r.answer.body.success === true && r.warned === 0, r);
        check('(F) …READ IN THE FILE at the end: the owed entries went with the group — no archive folder (the append asked again is never made: the removal forgot its store), the record on disk without the group',
          r.file.folder === false && r.file.month === false && r.file.record === false && r.live.group === false, r.file); }
      { const r = await dropScene('clear', SWm, REAL);
        console.log(`    (F) clear: ${JSON.stringify(r)}`);
        check('(F) A DROP WHILE THE CLEAR WAITS: the clear runs AT ONCE after the drop (no failWhy) — answered ONCE «cleared»',
          r.parkedAt.flying === true && r.waited === true && r.atDrop.flying === false && r.atDrop.failWhy === null && r.answers === 1 && r.answer.ok === true && r.answer.cleared === 1 && r.warned === 0, r);
        check('(F) …READ IN THE FILE at the end: the append asked again wrote the five entries, each ONCE, the cleared one CLEARED — its words nowhere (not in the file, not in the live list)',
          r.file.month === true && r.file.ids.length === 5 && r.file.once === true && r.file.cleared === true && r.file.words === false && r.live.words === false, r.file); }
      for (const door of ['remove', 'clear']) {
        const r = await dropScene(door, SW_NOHEAR, REAL);
        console.log(`    (F) RED (W) ${door}: ${JSON.stringify(r)}`);
        check(`(F) RED (W) ${door}: the writer WITHOUT the drop's call — the flight mark stays: the ${door} is REFUSED at its bound (EVSARCHIVEBUSY) and nothing is ever appended (no month file; the entries stuck in the live list)`,
          r.atDrop.flying === true && r.file.month === false && (door === 'remove' ? (r.answer.status === 409 && r.live.group === true) : (r.answer.ok !== true && r.live.words === true)), r);
      }
      { const r = await dropScene('clear', SWm, TG_NOROAD);
        console.log(`    (F) RED (H): ${JSON.stringify(r)}`);
        check('(F) RED (H): the archive\'s hook WITHOUT its EDROPPED line — the drop read as a failure: failWhy set (an import\'s settle would say «keeps failing») and «an Activity-log archive append was not written» said',
          r.atDrop.failWhy === 'EDROPPED' && r.warned === 1, r); }
    } finally { console.warn = cw; for (const S of stands) { try { S.unhold('held-x.ndjson'); } catch { } } for (const W of writers) { try { W.stop(); } catch { } } }
  }
}

console.log('⑥ the doors: the route, the Task log window');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const server = strip(fs.readFileSync(path.join(repo, 'server.js'), 'utf8'));
const tgw = strip(fs.readFileSync(path.join(repo, 'src/server/task-groups-wiring.js'), 'utf8')); // the Task Groups' routes, «make room» 2026-11-17: moved whole out of server.js (server.js mounts them through mountRoutes)
const log = strip(fs.readFileSync(path.join(repo, 'src/lib/task-log.js'), 'utf8'));
check('server.js: GET /api/tasks/:id/progress answers readProgress(before, limit); an agent token only for a group it belongs to', gateOf(/app\.get\('\/api\/tasks\/:id\/progress'[\s\S]{0,900}?groupsForSession\([\s\S]{0,200}?\.some\(\(g\) => g\.id === req\.params\.id\)[\s\S]{0,200}?tasks\.readProgress\(req\.params\.id, \{ before: req\.query\.before, limit: req\.query\.limit \}\)/.test(tgw)) && verdictOf(/task-groups-wiring\.js'\)\.mountRoutes\(\{ app,/.test(server)));   // stale-pins: kept — it reads src/server/task-groups-wiring.js (tgw), where the route still asks groupsForSession( (B-55dc took the word only out of server.js's groupsOf wrappers)
check('task-log.js: every read of the rows goes through allEntries() (the archive rows included) — no bare task.progress list read left in the activity paths', (log.match(/allEntries\(\)/g) || []).length >= 6 && !/const shownEntries = \(\) => \(task\.progress/.test(log) && !/\(task\.progress \|\| \[\]\)\.find\(\(p\) => keyOf\(p\) === k\)/.test(log));
check('task-log.js: no "Show more" button — the sentinel row loads as the reader nears the end (scroll, one screen ahead)', !/Show more|Load more|Show older/i.test(log) && verdictOf(/moreEl\.getBoundingClientRect\(\)\.top - body\.getBoundingClientRect\(\)\.bottom < body\.clientHeight/.test(log)));
check('task-log.js: a clear that reached the archive re-reads the held rows; an answer begun before it is dropped (generation)', gateOf(/if \(\(task\.archiveClearedAt \|\| 0\) !== older\.clearedAt\) \{[^\n]*older\.gen\+\+;[^\n]*loadOlder\(older\.list\.length\)/.test(log)) && verdictOf(/\n\s*if \(g0 !== older\.gen\) return;/.test(log)));
for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 5, label: 'CONTROL: ' })) check(row.name, verdictOf(row.pass), row.detail);

fs.rmSync(tmpRoot, { recursive: true, force: true });
console.log(`${failed ? `FAILED (${failed})` : 'ALL PASS'} (${passed} passed)`);
process.exit(failed ? 1 : 0);
