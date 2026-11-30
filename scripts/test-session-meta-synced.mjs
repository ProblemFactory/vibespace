#!/usr/bin/env node
// test-session-meta-synced — B-574d (主开发 r6516, lane lg-store-writes). A CONVERSATION's FIRST RECORD BY THE SYNCED REPLACE. When a
// conversation is born, src/server/session-stdout.js writeSessionMeta writes its first record (data/session-meta/<socket>.json) here and
// now, before the socket lives. The release wrote it by its own temp + rename with NO sync: after a power loss the record could come back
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
//   S4 (主开发 r6559) a BULK moment's first record (a paced resume-all's create, the boot's readopt of orphans): written here and now with
//      NO sync on the loop, its synced copy handed to the store writer at once. RED: the bulk not told apart (a sync on the loop)
//   S5 THE HUB's OWN RULE by its text (主开发 r6682): one synced first record a 5 s window, a client's bulk word only adds; the roads that
//      start many named (the paced resume says bulk; the boot's readopt; a saved preset's loop says nothing — the window folds it)
//   S6 five first records in ONE turn: one sync on the loop, four synced copies handed to the store writer (RED: d31541c4d's rule)
//   S7 five 15 ms apart inside the window: one sync. S8 a single start after a quiet time: synced at its moment (RED: all made bulk)
//   S4's second red: the bulk without its hand-off (never handed: unsynced for ever)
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
const NEW = "    timedSync('session-meta.write', () => FC.renameSynced(tmp, fp, text, { sync: !viaWriter, where: 'a conversation\\'s first record (session-meta)', say: (l) => console.warn('[session] ' + l) }));\n";
const RULE = "    const t0 = performance.now(), viaWriter = bulk || t0 - firstSyncedAt < firstSyncWindow;";
const HAND = "    if (viaWriter) { pendingMeta.set(fp, text); storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: 0, produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) }); }";
const OLD = (m) => "    timedSync('session-meta.write', () => { " + m + "fs.writeFileSync(tmp, text); fs.renameSync(tmp, fp); });\n";
const RECORD = () => ({ name: 'A conversation', backend: 'claude', cwd: '/made/up', model: 'model-a', createdAt: 1700000000000 });   // made up
// the hub's burst window (主开发 r6682) is the module's: a scene names its own (0: every single start syncs) — the hub's own is 5 s
const mk = (M, d, win = 0) => M.create({ rootDir: d, BUFFERS_DIR: path.join(d, 'session-buffers'), META_DIR: path.join(d, 'session-meta'), activeSessions: new Map(), engine: {}, getHosts: () => null, firstSyncWindowMs: win });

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
  const s4x = born(copyOf(SSP, [[NEW, NEW.replace('{ sync: !viaWriter, ', '{ sync: true, ').replace("    timedSync(", "    " + MARK('S4') + "timedSync(")]], 'the bulk not told apart'), 's4x', null, { bulk: true });
  redIf((PLANTS.get('S4') || 0) > 0, `the copy's first write ran ${PLANTS.get('S4') || 0} time(s)`, s4x.asked >= 1, 'S4 RED CONTROL (the bulk not told apart): a sync on the loop for every conversation of a bulk', s4x);
  PLANTS.clear();
  const s4h = born(copyOf(SSP, [[HAND, "    " + MARK('S4h')]], 'the bulk without its synced copy'), 's4h', null, { bulk: true });
  redIf((PLANTS.get('S4h') || 0) > 0, `the copy's hand-off site ran ${PLANTS.get('S4h') || 0} time(s)`, s4h.handed === false && s4h.asked === 0, 'S4 RED CONTROL (the bulk without its synced copy): never handed to the store writer — unsynced for ever', s4h);
}

console.log('S5 the hub\'s own rule and the client roads, by their text (主开发 r6682)');
{
  const ss = srcOf(SSP), wc = srcOf('src/ws-create.js'), br = srcOf('src/server/boot-restore.js'), lay = srcOf('src/lib/layout.js'), rp = srcOf('src/lib/resume-pacer.js');
  const rule = ss.includes(RULE) && /const FIRST_SYNC_WINDOW_MS = 5000;/.test(ss) && !/bulk === false|single: true/.test(ss);
  const hints = /\}, \{ bulk: !!\(data\.resume && data\.bulk === true\) \}\);/.test(wc) && /mode: 'chat' \}, \{ bulk: true \}\);/.test(br);
  // the client roads that start many conversations: the paced resume (it says bulk), and a saved preset's loop of resumes (it says
  // nothing — the hub's window folds it: this pin names the road; test-layout-dup-storm drives the real loadPreset over its own stand-in app)
  const roads = { pacedResume: /bulk: true/.test(rp), presetLoop: /this\.app\.resumeSession\(stoppedMatch\.sessionId, stoppedMatch\.cwd/.test(lay) };
  ok(rule && hints && roads.pacedResume && roads.presetLoop, `S5 THE HUB's OWN RULE (one synced first record a 5 s window; a client's bulk only adds, never single) and the roads that start many — the paced resume (says bulk), the boot's readopt (bulk), a saved preset's loop (says nothing: the window folds it)`, { rule, hints, roads });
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

report();
