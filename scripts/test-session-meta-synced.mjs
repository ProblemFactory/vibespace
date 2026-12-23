#!/usr/bin/env node
// test-session-meta-synced — B-574d (主开发 r6516, lane lg-store-writes). A CONVERSATION's FIRST RECORD BY THE SYNCED REPLACE. When a
// conversation is born, src/server/session-stdout.js writeSessionMeta writes its first record (data/session-meta/<socket>.json) here and
// now, before the socket lives (主开发 r15710 (3): the CREATE's first record lands through the store writer before anything is started,
// scripts/test-first-record-lands.mjs — this road is the boot's readopt's, and any other first write's). The release wrote it by its own temp + rename with NO sync: after a power loss the record could come back
// empty or torn and be held as damaged (the conversation listed without its name, model or bindings until a person acts). It now writes
// by THE SYNCED REPLACE (src/fd-close.js renameSynced): its temp synced once before its rename, at the same moment and in the same order.
// Every later version was already the store writer's (synced on its thread).
// FAST, in-process: the REAL module over a scratch data folder; the faults are PLACED (a refused sync of the record's own temp); every red
// copy (the release's write planted back) carries its WITNESS that the planted site ran (主开发 r5135 law 1).
//   S1 a first record: the temp's sync asked before its rename; the record whole on disk; no temp left.
//      RED: the release's first write (its own writeFileSync + renameSync: no sync asked)
//   S2 a first record whose sync FAILS (EIO at the temp's fsync): a failed write, thrown as the release's own failures were; no record took
//      the name, no temp left. RED: the release's write (no sync asked: the record takes the name)
//   S3 a sync the file system does not do at all (ENOTSUP): the record lands, said once (renameSynced's own law)
//   S4 (主开发 r6559) a BULK moment's first record (the boot's readopt of orphans): written here and now with
//      NO sync on the loop, its synced copy handed to the store writer at once. RED: the bulk not told apart (a sync on the loop)
//   S5 THE HUB's OWN RULE by its text (主开发 r6682): one synced first record a 5 s window, a client's bulk word only adds; the roads that
//      start many named (the boot's readopt says bulk; a paced resume's and a saved preset's creates land their records before they start)
//   S6 five first records in ONE turn: one sync on the loop, four synced copies handed to the store writer (RED: d31541c4d's rule)
//   S7 five 15 ms apart inside the window: one sync. S8 a single start after a quiet time: synced at its moment (RED: all made bulk)
//   S4's second red: the bulk without its hand-off (never handed: unsynced for ever)
//   S9 (主开发 r6732) a first record whose sync THROWS closes the window too: the next first record inside it takes the bulk road (a disk
//      that just failed is not asked again on the loop)
//   S10 the window's declaration stands at create()'s head, before every statement that can reach the writer (writeSessionMeta is
//      create()'s own: a declaration further down is in its dead zone — 119f66bb4 threw at every create(); every other leg calls after
//      create() returned, so only this pin reads a move). REDS: the declaration moved beside writeSessionMeta; a call planted before it;
//      the constant moved below create()
//   S11 THE CALLERS CENSUS, parsed: every call of writeSessionMeta in server.js and src/ — exactly one hands the bulk word (the boot's
//      readopt; the resume's create did until 主开发 r15710 (3)), and none hands an options object the census cannot read. REDS: a second bulk
//      caller planted, an options variable planted, the readopt without its word
//   S12 (主开发 r15669 (4)) the records' folder is made at the hub's start; a first record that meets none lands all the same, the folder made
//      on the store writer's thread; where none can be made its write throws. RED: no road for a missing folder
// Run: node scripts/test-session-meta-synced.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
const dirOf = (name) => { const d = scratchDir(`sms-${name}-${++dirN}`); DIRS.push(d); return d; };
const SSP = 'src/server/session-stdout.js';
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const copyOf = (rel, edits, name) => { let code = srcOf(rel); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const bytes = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const temps = (dir, base) => { try { return fs.readdirSync(dir).filter((n) => n.startsWith(base + '.') && n.includes('tmp')); } catch { return []; } };
// 主开发 r5135 law 1: a red copy's planted site marks itself when the product reaches it; a plant never read is a NAMED SKIP (a NOTE line:
// the kit's TAILS carry it from a green run), never a red and never a green
const PLANTS = new Map();
globalThis.__smsPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__smsPlant && globalThis.__smsPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };

/** THE PLACED SYNC: the fsync of a descriptor opened on the record's OWN temp (`<file>.tmp`) answers `code` (null: lets it through) */
function placeSync(file, code) {
  const o = fs.openSync, s = fs.fsyncSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(file + '.') && p.includes('tmp')) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { asked.push(fd); if (code) throw Object.assign(new Error(`a placed ${code} at the sync`), { code }); } return s.call(this, fd, ...a); };
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s; } };
}

// the release's first write, word for word, its witness planted (the red copies)
const NEW = "    try { timedSync('session-meta.write', () => FC.renameSynced(tmp, fp, text, { sync: !viaWriter, where: 'a conversation\\'s first record (session-meta)', say: (l) => console.warn('[session] ' + l) })); }\n";
const RULE = "    const t0 = performance.now(), viaWriter = bulk || t0 - firstSyncedAt < firstSyncWindow;";
const HAND = "    if (viaWriter && !noFolder) { pendingMeta.set(fp, text); storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: 0, produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) }); }";
const OLD = (m) => "    try { timedSync('session-meta.write', () => { " + m + "fs.writeFileSync(tmp, text); fs.renameSync(tmp, fp); }); }\n";
const RECORD = () => ({ name: 'A conversation', backend: 'claude', cwd: '/made/up', model: 'model-a', createdAt: 1700000000000 });   // made up
// the hub's burst window (主开发 r6682) is the module's: a scene names its own (0: every single start syncs) — the hub's own is 5 s
const mk = (M, d, win = 0, { folder = true } = {}) => { if (folder) fs.mkdirSync(path.join(d, 'session-meta'), { recursive: true });   // as a hub's start leaves it (S12: a scene without)
  return M.create({ rootDir: d, BUFFERS_DIR: path.join(d, 'session-buffers'), META_DIR: path.join(d, 'session-meta'), activeSessions: new Map(), engine: {}, getHosts: () => null, firstSyncWindowMs: win }); };

/** a conversation born: its FIRST record written by the module (the placed sync answering `code`), then read from the disk */
const born = (M, tag, code, opts) => {
  const d = dirOf(tag), s = mk(M, d), sock = `vs-sms-${tag}`, F = path.join(d, 'session-meta', sock + '.json');
  const said = [], warn = console.warn; console.warn = (...a) => { said.push(a.map(String).join(' ')); };
  const p = placeSync(F, code); let threw = null;
  try { try { s.writeSessionMeta(sock, RECORD(), opts); } catch (e) { threw = (e && e.code) || String(e); } } finally { p.restore(); console.warn = warn; }
  let handed = false; try { handed = !!require(path.join(REPO, 'src/store-writer.js')).storeWriter().pending(F); } catch { handed = false; }
  let onDisk = null; try { onDisk = JSON.parse(bytes(F)); } catch { onDisk = null; }
  return { asked: p.asked.length, threw, name: onDisk && onDisk.name, model: onDisk && onDisk.model, temps: temps(path.join(d, 'session-meta'), sock + '.json').length, said, handed };
};

const REAL = require(path.join(REPO, SSP));
console.log('S1 a conversation\'s first record — the synced replace');
{
  const s1 = born(REAL, 's1', null);
  ok(s1.asked >= 1 && s1.threw === null && s1.name === 'A conversation' && s1.model === 'model-a' && s1.temps === 0, `S1 a first record: the temp's sync is asked before its rename (${s1.asked}), the record whole on disk, no temp left`, s1);
  PLANTS.clear();
  const s1x = born(copyOf(SSP, [[NEW, OLD(MARK('S1'))]], 'the release first write'), 's1x', null);
  redIf((PLANTS.get('S1') || 0) > 0, `the copy's release write ran ${PLANTS.get('S1') || 0} time(s)`, s1x.asked === 0 && s1x.name === 'A conversation', 'S1 RED CONTROL (the release\'s first write planted back): its own temp + rename — no sync asked', s1x);
}

console.log('S2 a first record whose sync FAILS');
{
  const s2 = born(REAL, 's2', 'EIO');
  ok(s2.asked >= 1 && s2.threw === 'EIO' && s2.name === null && s2.temps === 0, `S2 a refused sync (EIO): a failed write, thrown (${s2.threw}) as the release's own failures were; no record took the name, no temp left`, s2);
  PLANTS.clear();
  const s2x = born(copyOf(SSP, [[NEW, OLD(MARK('S2'))]], 'the release first write'), 's2x', 'EIO');
  redIf((PLANTS.get('S2') || 0) > 0, `the copy's release write ran ${PLANTS.get('S2') || 0} time(s)`, s2x.threw === null && s2x.name === 'A conversation' && s2x.asked === 0, 'S2 RED CONTROL (the release\'s first write planted back): no sync asked — the record takes its name though the storage was never asked to keep it', s2x);
}

console.log('S3 a sync the file system does not do at all');
{
  const s3 = born(REAL, 's3', 'ENOTSUP');
  ok(s3.asked >= 1 && s3.threw === null && s3.name === 'A conversation' && s3.temps === 0 && s3.said.filter((l) => /\[session\]/.test(l) && /ENOTSUP/.test(l)).length === 1, `S3 a sync the file system does not do (ENOTSUP): the record lands, said once (${s3.said.filter((l) => /ENOTSUP/.test(l)).length})`, s3);
}

console.log('S4 a bulk moment\'s first record — no sync on the loop, its synced copy by the store writer');
{
  const s4 = born(REAL, 's4', null, { bulk: true });
  ok(s4.asked === 0 && s4.threw === null && s4.name === 'A conversation' && s4.temps === 0 && s4.handed, `S4 A BULK FIRST RECORD: on disk here and now (${s4.name ? 'whole' : 'missing'}), no sync on the loop (${s4.asked}), its synced copy handed to the store writer (${s4.handed})`, s4);
  PLANTS.clear();
  const s4x = born(copyOf(SSP, [[NEW, NEW.replace('{ sync: !viaWriter, ', '{ sync: true, ').replace("    try { timedSync(", "    try { " + MARK('S4') + "timedSync(")]], 'the bulk not told apart'), 's4x', null, { bulk: true });
  redIf((PLANTS.get('S4') || 0) > 0, `the copy's first write ran ${PLANTS.get('S4') || 0} time(s)`, s4x.asked >= 1, 'S4 RED CONTROL (the bulk not told apart): a sync on the loop for every conversation of a bulk', s4x);
  PLANTS.clear();
  const s4h = born(copyOf(SSP, [[HAND, "    " + MARK('S4h')]], 'the bulk without its synced copy'), 's4h', null, { bulk: true });
  redIf((PLANTS.get('S4h') || 0) > 0, `the copy's hand-off site ran ${PLANTS.get('S4h') || 0} time(s)`, s4h.handed === false && s4h.asked === 0, 'S4 RED CONTROL (the bulk without its synced copy): never handed to the store writer — unsynced for ever', s4h);
}

console.log('S5 the hub\'s own rule and the client roads, by their text (主开发 r6682)');
{
  const ss = srcOf(SSP), wc = srcOf('src/ws-create.js'), br = srcOf('src/server/boot-restore.js'), lay = srcOf('src/lib/layout.js'), rp = srcOf('src/lib/resume-pacer.js');
  const rule = ss.includes(RULE) && /const FIRST_SYNC_WINDOW_MS = 5000;/.test(ss) && !/bulk === false|single: true/.test(ss);
  const hints = !/\{ bulk:/.test(wc.slice(wc.indexOf('          function recordOf('))) && /got = await land\(sockName, recordOf\(/.test(wc) && /mode: 'chat' \}, \{ bulk: true \}\);/.test(br);
  // the client roads that start many conversations: the paced resume, and a saved preset's loop of resumes: each start's record lands by the
  // writer before it starts, no sync on the loop whatever the client says (this pin names the roads; test-layout-dup-storm drives the real loadPreset over its own stand-in app)
  const roads = { pacedResume: /bulk: true/.test(rp), presetLoop: /this\.app\.resumeSession\(stoppedMatch\.sessionId, stoppedMatch\.cwd/.test(lay) };
  ok(rule && hints && roads.pacedResume && roads.presetLoop, `S5 THE HUB's OWN RULE (one synced first record a 5 s window; a client's bulk only adds, never single) and the roads that start many — the boot's readopt (bulk), the paced resume and a saved preset's loop (each create lands its record through the writer, before the start)`, { rule, hints, roads });
}

// ── 主开发 r6682: THE HUB KEEPS THE LAW BY ITSELF — a burst of first records makes at most ONE sync on the loop ─────────────────────────
/** a placed fsync counter over every record temp of a folder (a burst writes many files) */
function placeDir(dir) {
  const o = fs.openSync, s0 = fs.fsyncSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(dir + path.sep) && p.includes('.json.tmp')) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) asked.push(fd); return s0.call(this, fd, ...a); };
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s0; } };
}
const SW = () => require(path.join(REPO, 'src/store-writer.js')).storeWriter();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// a burst's window is the hub's own 5 s (a loaded machine's late timers stay inside it); S8 names a short one to pass it by a quiet time
const burst = async (M, tag, { gapMs = 0, n = 5, win = 5000 } = {}) => {
  const d = dirOf(tag), s = mk(M, d, win), dir = path.join(d, 'session-meta'), socks = Array.from({ length: n }, (_, k) => `vs-sms-${tag}-${k}`);
  const pd = placeDir(dir); const handed = [];
  try { for (const sock of socks) { s.writeSessionMeta(sock, RECORD()); handed.push(!!SW().pending(path.join(dir, sock + '.json'))); if (gapMs) await sleep(gapMs); } } finally { pd.restore(); }
  const onDisk = socks.filter((k) => { try { return JSON.parse(bytes(path.join(dir, k + '.json'))).name === 'A conversation'; } catch { return false; } }).length;
  return { syncs: pd.asked.length, handed: handed.filter(Boolean).length, onDisk, s, dir };
};
console.log('S6 a burst of first records in ONE turn — one sync on the loop, the rest through the store writer');
{
  const s6 = await burst(REAL, 's6');
  ok(s6.syncs === 1 && s6.handed === 4 && s6.onDisk === 5, `S6 FIVE FIRST RECORDS IN ONE TURN: ${s6.syncs} sync on the loop, ${s6.handed} synced copies handed to the store writer, all ${s6.onDisk} on disk at their moment`, { syncs: s6.syncs, handed: s6.handed, onDisk: s6.onDisk });
  PLANTS.clear();
  const s6x = await burst(copyOf(SSP, [[RULE, "    const t0 = performance.now(), viaWriter = " + MARK('S6').replace('; ', ' || ') + "bulk;"]], 'the tip\'s rule (the client\'s word alone)'), 's6x');
  redIf((PLANTS.get('S6') || 0) > 0, `the copy's rule ran ${PLANTS.get('S6') || 0} time(s)`, s6x.syncs === 5, `S6 RED CONTROL (d31541c4d's rule: the client's word alone): ${s6x.syncs} syncs on the loop for one burst`, { syncs: s6x.syncs });
}
console.log('S7 a short burst across turns — one sync on the loop');
{
  const s7 = await burst(REAL, 's7', { gapMs: 15 });
  ok(s7.syncs === 1 && s7.handed === 4 && s7.onDisk === 5, `S7 FIVE FIRST RECORDS 15 ms APART (inside the window): ${s7.syncs} sync on the loop, ${s7.handed} handed`, { syncs: s7.syncs, handed: s7.handed });
}
console.log('S8 a single start after a quiet time — synced at its moment');
{
  const s8 = await burst(REAL, 's8', { n: 1, win: 100 }); await sleep(150);
  const pd = placeDir(s8.dir); try { s8.s.writeSessionMeta('vs-sms-s8-late', RECORD()); } finally { pd.restore(); }
  ok(s8.syncs === 1 && pd.asked.length === 1, `S8 A SINGLE START AFTER A QUIET TIME (past the window): its first record synced at its moment (${pd.asked.length})`, { first: s8.syncs, late: pd.asked.length });
  PLANTS.clear();
  const M8 = copyOf(SSP, [[RULE, "    const t0 = performance.now(), viaWriter = " + MARK('S8').replace('; ', ' || ') + "true;"]], 'everything made bulk');
  const s8x = await burst(M8, 's8x', { n: 1, win: 100 }); await sleep(150);
  const pdx = placeDir(s8x.dir); try { s8x.s.writeSessionMeta('vs-sms-s8x-late', RECORD()); } finally { pdx.restore(); }
  redIf((PLANTS.get('S8') || 0) > 0, `the copy's rule ran ${PLANTS.get('S8') || 0} time(s)`, s8x.syncs === 0 && pdx.asked.length === 0, 'S8 RED CONTROL (everything made bulk): a person\'s single start is never synced at its moment', { first: s8x.syncs, late: pdx.asked.length });
}

// ── 主开发 r6732: the window's three follow-ups ─────────────────────────────────────────────────────────────────────────────────────────
console.log('S9 a first record whose sync throws closes the window too');
{
  const d = dirOf('s9'), s = mk(REAL, d, 5000), dir = path.join(d, 'session-meta'), FA = path.join(dir, 'vs-sms-s9-a.json'), FB = path.join(dir, 'vs-sms-s9-b.json');
  const said = [], warn = console.warn; console.warn = (...a) => { said.push(a.map(String).join(' ')); };
  const pa = placeSync(FA, 'EIO'); let threw = null;
  try { try { s.writeSessionMeta('vs-sms-s9-a', RECORD()); } catch (e) { threw = (e && e.code) || String(e); } } finally { pa.restore(); console.warn = warn; }
  const pb = placeDir(dir); try { s.writeSessionMeta('vs-sms-s9-b', RECORD()); } finally { pb.restore(); }
  const handed = !!SW().pending(FB); let name = null; try { name = JSON.parse(bytes(FB)).name; } catch { name = null; }
  ok(threw === 'EIO' && pa.asked.length === 1 && pb.asked.length === 0 && handed && name === 'A conversation',
    `S9 A SYNC THAT THROWS CLOSES THE WINDOW (on purpose): the first record's sync refused (${threw}), the next one inside the window takes the bulk road — no sync on the loop (${pb.asked.length}), on disk at its moment (${name ? 'whole' : 'missing'}), its synced copy handed (${handed})`, { threw, first: pa.asked.length, next: pb.asked.length, handed });
}

// ── 主开发 r15669 (4): the records' folder is made once at the hub's start; a first record looks for none and makes none on the loop ────────
console.log('S12 a first record that meets no folder');
{
  const noFolderScene = async (M, tag, { dangling = false } = {}) => {
    const d = dirOf(tag), dir = path.join(d, 'session-meta'), sock = `vs-sms-${tag}`, F = path.join(dir, sock + '.json');
    const s = mk(M, d, 0, { folder: false });
    for (let i = 0; i < 400 && !fs.existsSync(dir); i++) await sleep(5);   // the hub's own start makes it, off the loop
    const made = fs.existsSync(dir);
    fs.rmSync(dir, { recursive: true, force: true });   // …gone since
    if (dangling) fs.symlinkSync(path.join(d, 'nowhere', 'none'), dir);   // no folder there, and none can be made
    const made0 = fs.mkdirSync; let onLoop = 0; fs.mkdirSync = function (p, ...a) { if (String(p) === dir) onLoop++; return made0.call(this, p, ...a); };
    const warn = console.warn; console.warn = () => { }; let threw = null;
    try { try { s.writeSessionMeta(sock, RECORD()); } catch (e) { threw = (e && e.code) || String(e); } } finally { fs.mkdirSync = made0; console.warn = warn; }
    let name = null; try { name = JSON.parse(bytes(F)).name; } catch { name = null; }
    return { made, threw, name, onLoop, owed: SW().pending(F), temps: temps(dir, sock + '.json').length };
  };
  const s12 = await noFolderScene(REAL, 's12');
  ok(s12.made && s12.threw === null && s12.name === 'A conversation' && s12.onLoop === 0 && !s12.owed && s12.temps === 0, `S12 THE FOLDER IS MADE AT THE START; gone since ⇒ the first record is on disk when its write returns, the folder made by the store writer's thread (${s12.onLoop} made on the loop)`, s12);
  const s12f = await noFolderScene(REAL, 's12f', { dangling: true });
  ok(s12f.threw === 'ENOENT' && s12f.name === null && !s12f.owed, `S12 …where none can be made: the write THROWS (${s12f.threw}) as any failed first record's does — the start fails, nothing stays owed`, s12f);
  PLANTS.clear();
  const s12x = await noFolderScene(copyOf(SSP, [["    catch (e) { if (!e || e.code !== 'ENOENT') throw e; noFolder = e; }", '    catch (e) { ' + MARK('S12') + 'throw e; }']], 'no road for a missing folder'), 's12x');
  redIf((PLANTS.get('S12') || 0) > 0, `the copy's catch ran ${PLANTS.get('S12') || 0} time(s)`, s12x.threw === 'ENOENT' && s12x.name === null, 'S12 RED CONTROL (no road for a missing folder): a conversation cannot start, its record has nowhere to go', s12x);
}

/** S10's verdict over a text of session-stdout.js: FIRST_SYNC_WINDOW_MS declared above `function create(`, and in create()'s body nothing
 *  but comments and lazy refs (`const x = mk(param);` — src/server/lazy.js: a getter, it reaches nothing) before the window's `let` */
const windowFirst = (code) => {
  const c = code.indexOf('\nfunction create({'), k = code.indexOf('\nconst FIRST_SYNC_WINDOW_MS = ');
  if (c < 0) return { ok: false, why: 'no create() found' };
  if (k < 0 || k > c) return { ok: false, why: 'FIRST_SYNC_WINDOW_MS is not declared above create()' };
  const before = [];
  for (const l of code.slice(code.indexOf('\n', code.indexOf('}) {', c)) + 1).split('\n')) {
    if (/^\s*let firstSyncWindow = /.test(l)) return before.length ? { ok: false, why: 'before the window: ' + before.join(' | ') } : { ok: true, why: 'the window is create()\'s first statement after its lazy refs' };
    if (/^\s*(\/\/.*)?$/.test(l) || /^\s*const \w+ = mk\(\w+\);/.test(l)) continue;
    before.push(l.trim().slice(0, 60));
    if (before.length > 2) return { ok: false, why: 'before the window: ' + before.join(' | ') + ' …' };
  }
  return { ok: false, why: 'no window declared in create()' };
};
console.log('S10 the window is declared before anything in create() that can reach the writer');
{
  const code = srcOf(SSP), tip = windowFirst(code);
  ok(tip.ok, `S10 THE WINDOW AT create()'s HEAD: ${tip.why}`, tip);
  const DECL = code.split('\n').find((l) => /^\s*let firstSyncWindow = /.test(l)) + '\n';
  const moved = anchored(anchored(code, DECL, '', 'S10 the declaration'), '\nfunction writeSessionMeta(', '\n' + DECL.trim() + '\nfunction writeSessionMeta(', 'S10 beside the writer');
  const callFirst = anchored(code, '  const hosts = mk(getHosts);\n', '  const hosts = mk(getHosts);\n  sweepAtStart();\n', 'S10 a call before it');
  const kLine = code.split('\n').find((l) => l.startsWith('const FIRST_SYNC_WINDOW_MS = ')) + '\n';
  const constBelow = anchored(anchored(code, kLine, '', 'S10 the constant'), '\nmodule.exports = { create };', '\n' + kLine + 'module.exports = { create };', 'S10 the constant below');
  const reds = { moved: windowFirst(moved), callFirst: windowFirst(callFirst), constBelow: windowFirst(constBelow) };
  ok(!reds.moved.ok && !reds.callFirst.ok && !reds.constBelow.ok, `S10 RED CONTROLS (planted texts): the declaration beside writeSessionMeta (119f66bb4's place) — ${reds.moved.why}; a call before it — ${reds.callFirst.why}; the constant below create() — ${reds.constBelow.why}`, reds);
}

/** S11: every call of writeSessionMeta in the hub's code, PARSED (acorn): its file, line and options argument */
const acorn = require('acorn');
const walkN = (n, fn) => { if (!n || typeof n.type !== 'string') return; fn(n); for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') walkN(x, fn); } else if (v && typeof v.type === 'string') walkN(v, fn); } };
const parseOpts = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, locations: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true });
function metaCalls(files) {
  const calls = [], bad = [];
  for (const [f, text] of files) {
    if (!text.includes('writeSessionMeta')) continue;
    let ast = null;
    try { ast = acorn.parse(text, parseOpts('script')); } catch { try { ast = acorn.parse(text, parseOpts('module')); } catch (e) { bad.push(`${f}: ${e.message}`); continue; } }
    walkN(ast, (n) => {
      if (n.type !== 'CallExpression') return;
      const c = n.callee;
      if (!((c.type === 'Identifier' && c.name === 'writeSessionMeta') || (c.type === 'MemberExpression' && !c.computed && c.property.name === 'writeSessionMeta'))) return;
      const o = n.arguments[2], keys = o && o.type === 'ObjectExpression' ? o.properties.map((p) => (p.type === 'SpreadElement' ? '...' : p.key && (p.key.name || p.key.value))) : null;
      calls.push({ f, line: n.loc.start.line, bulk: !!keys && keys.includes('bulk'), opaque: !!o && (keys === null || keys.includes('...')), text: o ? text.slice(o.start, o.end) : '' });
    });
  }
  return { calls, bad };
}
const callerVerdict = ({ calls, bad }) => {
  const bulk = calls.filter((c) => c.bulk), opaque = calls.filter((c) => c.opaque);
  const readopt = bulk.filter((c) => c.f === 'src/server/boot-restore.js' && c.text === '{ bulk: true }').length;
  return { ok: bad.length === 0 && calls.length > bulk.length && bulk.length === 1 && readopt === 1 && opaque.length === 0, calls: calls.length, bulk: bulk.map((c) => `${c.f}:${c.line} ${c.text}`), opaque: opaque.map((c) => `${c.f}:${c.line} ${c.text}`), bad };
};
console.log('S11 the callers census: who hands the bulk word');
{
  const rels = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => 'src/' + String(f).split(path.sep).join('/')).filter((f) => /\.(c|m)?js$/.test(f) && fs.statSync(path.join(REPO, f)).isFile())];
  const files = rels.map((f) => [f, srcOf(f)]);
  const tip = callerVerdict(metaCalls(files));
  ok(tip.ok, `S11 THE CALLERS CENSUS (parsed, ${rels.length} files): ${tip.calls} calls of writeSessionMeta; exactly one hands the bulk word — ${tip.bulk.join(' · ')}; none hands an options object the census cannot read (${tip.opaque.length})`, tip);
  const plant = (f, edit) => files.map(([g, text]) => [g, g === f ? edit(text) : text]);
  const second = callerVerdict(metaCalls(plant('src/server/conversation-ops.js', (t) => t + '\nfunction plantedStart(sock, rec) { return writeSessionMeta(sock, rec, { bulk: true }); }\n')));
  const optVar = callerVerdict(metaCalls(plant('src/server/conversation-ops.js', (t) => t + '\nfunction plantedForward(sock, rec, o) { return deps.writeSessionMeta(sock, rec, o); }\n')));
  const noWord = callerVerdict(metaCalls(plant('src/server/boot-restore.js', (t) => anchored(t, "mode: 'chat' }, { bulk: true });", "mode: 'chat' });", 'S11 the readopt word'))));
  ok(!second.ok && second.bulk.length === 2 && !optVar.ok && optVar.opaque.length === 1 && !noWord.ok, `S11 RED CONTROLS (planted texts): a second caller handing bulk (${second.bulk.length} bulk callers), a forwarded options variable (${optVar.opaque.length} unread), the readopt without its word (${noWord.ok ? 'missed' : 'caught'})`, { second: second.bulk, optVar: optVar.opaque });
}

report();
