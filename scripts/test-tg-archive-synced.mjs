#!/usr/bin/env node
// test-tg-archive-synced — B-574d (主开发 r6872, lane lg-store-writes). THE TASK GROUP ARCHIVE's TWO REWRITES BY THE SYNCED REPLACE.
// A Task Group's archived Activity log lives in data/task-groups-archive/<group>/<YYYY-MM>.ndjson (its appends are the store
// writer's since B-0248 step 3). Two acts REWRITE a month on the loop, here and now: a clear of an archived row (a person's or an
// agent's — src/task-groups.js clearProgress → _archiveClear, ARCHIVE FIRST: a failed write changes nothing live) and a config
// import's months (_importArchive, every month read before any is written). The release wrote both by its own temp + rename with NO
// sync: a power loss could leave a month torn, its rows past the tear gone. Both are now THE SYNCED REPLACE (src/fd-close.js
// renameSynced) in place, at their act — a rare act, never per message.
// FAST, in-process: the REAL module over a scratch data folder; the faults are PLACED (a refused sync of the month's own temp); every
// red copy (the release's write planted back) carries its WITNESS that the planted site ran (主开发 r5135 law 1).
//   A1 a clear of an archived row: the temp's sync asked before its rename, the row cleared in its month, no temp.
//      RED: the release's clear write (no sync asked)
//   A2 a clear whose sync FAILS (EIO), on a row that is live too (a crash duplicate): thrown; the month byte for byte as it was, no temp,
//      and NOTHING LIVE changed (archive first). RED: the release's clear write (no sync asked: the month and the live row both cleared)
//   A3 an import's months: each month's sync asked (one a month), the months merged, no temp
//   A4 an import whose sync FAILS on its first month: thrown; that month byte for byte as it was, no later month written, no temp.
//      RED: the release's import write (no sync asked: the month rewritten though its storage was never asked to keep it)
//   A5 a file system that does not do a sync (ENOTSUP): two clears land, said once
// Run: node scripts/test-tg-archive-synced.mjs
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
const dirOf = (name) => { const d = scratchDir(`tgas-${name}-${++dirN}`); DIRS.push(d); return d; };
const TGP = 'src/task-groups.js';
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
// 主开发 r5135 law 1: a red copy's planted site marks itself when the product reaches it; a plant never read is a NAMED SKIP (a NOTE line:
// the kit's TAILS carry it from a green run), never a red and never a green
const PLANTS = new Map();
globalThis.__tgasPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__tgasPlant && globalThis.__tgasPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };

// the tip's two writes, word for word, and the release's (the red copies plant them back, their witness marked)
const CLEAR_NEW = "    if (changed.size) FC.renameSynced(f + '.tmp', f, lines.join('\\n'), { where: ARCHIVE_MONTH_WHERE, say: (l) => console.warn('[tasks] ' + l) });\n";
const CLEAR_OLD = (m) => "    if (changed.size) { " + m + "fs.writeFileSync(f + '.tmp', lines.join('\\n')); fs.renameSync(f + '.tmp', f); }\n";
const IMPORT_NEW = "      FC.renameSynced(f + '.tmp', f, [...byId.values()].sort((a, b) => a.at - b.at).map((p) => JSON.stringify(p) + '\\n').join(''), { where: ARCHIVE_MONTH_WHERE, say: (l) => console.warn('[tasks] ' + l) });\n";
const IMPORT_OLD = (m) => "      " + m + "fs.writeFileSync(f + '.tmp', [...byId.values()].sort((a, b) => a.at - b.at).map((p) => JSON.stringify(p) + '\\n').join(''));\n      fs.renameSync(f + '.tmp', f);\n";

/** THE PLACED SYNC: every fsync of a descriptor opened on a month temp under `dir` (`<YYYY-MM>.ndjson.tmp`) is counted, and answers
 *  `code` (null: lets it through) */
function placeSync(dir, code) {
  const o = fs.openSync, s = fs.fsyncSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(dir + path.sep) && p.endsWith('.ndjson.tmp')) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { asked.push(fd); if (code) throw Object.assign(new Error(`a placed ${code} at the sync`), { code }); } return s.call(this, fd, ...a); };
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s; } };
}
const quiet = () => { const said = [], warn = console.warn; console.warn = (...a) => { said.push(a.map(String).join(' ')); }; return { said, restore: () => { console.warn = warn; } }; };

const AT0 = Date.UTC(2026, 8, 30, 12, 0), SEP = '2026-09', OCT = '2026-10';   // made up
const entry = (i, at = AT0 + i * 60e3) => ({ id: 'P-' + (0x200000 + i).toString(16), at, note: `a made-up note ${i}`, session: 'claude:a' });
/** a group whose September month holds three archived entries; `liveDup` keeps the first one live too (a crash duplicate) */
const world = (M, tag, { liveDup = false } = {}) => {
  const dir = dirOf(tag), tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => { } }), id = tg.create({ title: 'an archive' }).id;
  const mdir = path.join(dir, 'task-groups-archive', id), F = path.join(mdir, SEP + '.ndjson'), es = [0, 1, 2].map((i) => entry(i));
  fs.mkdirSync(mdir, { recursive: true });
  fs.writeFileSync(F, es.map((p) => JSON.stringify(p) + '\n').join(''));
  if (liveDup) tg._state.tasks[id].progress = [{ ...es[0] }];
  return { tg, id, mdir, F, es, before: fs.readFileSync(F, 'utf8') };
};
const linesOf = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return null; } };
const tempsIn = (d) => { try { return fs.readdirSync(d).filter((n) => n.includes('.tmp')).length; } catch { return 0; } };
const clearOne = (w, code, ref) => {
  const q = quiet(), p = placeSync(w.mdir, code); let threw = null, out = null;
  try { try { out = w.tg.clearProgress(w.id, ref, { by: 'owner', at: AT0 + 3600e3 }); } catch (e) { threw = (e && e.code) || String(e); } } finally { p.restore(); q.restore(); }
  const hit = (linesOf(w.F) || []).find((x) => x.id === ref), live = (w.tg._state.tasks[w.id].progress || []).find((x) => x && x.id === ref);
  return { asked: p.asked.length, threw, cleared: !!(hit && hit.clearedAt), liveCleared: !!(live && live.clearedAt), same: fs.readFileSync(w.F, 'utf8') === w.before, temps: tempsIn(w.mdir), said: q.said, answered: out && out.cleared };
};
/** an import's months: two new September entries and one October entry, September FIRST (the order the import walks) */
const MONTHS = () => ({ [SEP]: [entry(3), entry(4)].map((p) => JSON.stringify(p) + '\n').join(''), [OCT]: JSON.stringify(entry(5, Date.UTC(2026, 9, 2, 9, 0))) + '\n' });
const importAll = (w, code) => {
  const q = quiet(), p = placeSync(w.mdir, code); let threw = null;
  try { try { w.tg._importArchive(w.id, MONTHS()); } catch (e) { threw = (e && e.code) || String(e); } } finally { p.restore(); q.restore(); }
  const sep = linesOf(w.F), oct = linesOf(path.join(w.mdir, OCT + '.ndjson'));
  return { asked: p.asked.length, threw, sep: sep ? sep.length : null, oct: oct ? oct.length : null, same: fs.readFileSync(w.F, 'utf8') === w.before, temps: tempsIn(w.mdir) };
};

const REAL = require(path.join(REPO, TGP));
console.log('A1 a clear of an archived row — the synced replace');
{
  const w = world(REAL, 'a1'), a1 = clearOne(w, null, w.es[1].id);
  ok(a1.asked >= 1 && a1.threw === null && a1.cleared && a1.temps === 0 && Array.isArray(a1.answered) && a1.answered.includes(w.es[1].id), `A1 A CLEAR OF AN ARCHIVED ROW: the month's temp synced before its rename (${a1.asked}), the row cleared in its month, no temp left`, a1);
  PLANTS.clear();
  const wx = world(copyOf(TGP, [[CLEAR_NEW, CLEAR_OLD(MARK('A1'))]], 'the release clear write'), 'a1x'), a1x = clearOne(wx, null, wx.es[1].id);
  redIf((PLANTS.get('A1') || 0) > 0, `the copy's release write ran ${PLANTS.get('A1') || 0} time(s)`, a1x.asked === 0 && a1x.cleared, 'A1 RED CONTROL (the release\'s clear write planted back): its own temp + rename — no sync asked', a1x);
}

console.log('A2 a clear whose sync fails — archive first: nothing live changes');
{
  const w = world(REAL, 'a2', { liveDup: true }), a2 = clearOne(w, 'EIO', w.es[0].id);
  ok(a2.asked >= 1 && a2.threw === 'EIO' && a2.same && a2.temps === 0 && !a2.liveCleared, `A2 A REFUSED SYNC (EIO) AT A CLEAR: thrown (${a2.threw}); the month byte for byte as it was (${a2.same}), no temp left, and the live row NOT cleared (archive first)`, a2);
  PLANTS.clear();
  const wx = world(copyOf(TGP, [[CLEAR_NEW, CLEAR_OLD(MARK('A2'))]], 'the release clear write'), 'a2x', { liveDup: true }), a2x = clearOne(wx, 'EIO', wx.es[0].id);
  redIf((PLANTS.get('A2') || 0) > 0, `the copy's release write ran ${PLANTS.get('A2') || 0} time(s)`, a2x.threw === null && a2x.asked === 0 && !a2x.same && a2x.liveCleared, 'A2 RED CONTROL (the release\'s clear write planted back): no sync asked — the month rewritten and the live row cleared though the storage was never asked to keep it', a2x);
}

console.log('A3 an import\'s months — one synced replace a month');
{
  const w = world(REAL, 'a3'), a3 = importAll(w, null);
  ok(a3.asked === 2 && a3.threw === null && a3.sep === 5 && a3.oct === 1 && a3.temps === 0, `A3 AN IMPORT's MONTHS: each month's temp synced before its rename (${a3.asked} for 2 months), September merged (${a3.sep} rows), October made (${a3.oct}), no temp left`, a3);
}

console.log('A4 an import whose sync fails on its first month');
{
  const w = world(REAL, 'a4'), a4 = importAll(w, 'EIO');
  ok(a4.asked === 1 && a4.threw === 'EIO' && a4.same && a4.oct === null && a4.temps === 0, `A4 A REFUSED SYNC (EIO) AT AN IMPORT: thrown (${a4.threw}); September byte for byte as it was (${a4.same}), no later month written (${a4.oct === null ? 'none' : a4.oct}), no temp left`, a4);
  PLANTS.clear();
  const wx = world(copyOf(TGP, [[IMPORT_NEW, IMPORT_OLD(MARK('A4'))]], 'the release import write'), 'a4x'), a4x = importAll(wx, 'EIO');
  redIf((PLANTS.get('A4') || 0) > 0, `the copy's release write ran ${PLANTS.get('A4') || 0} time(s)`, a4x.threw === null && a4x.asked === 0 && !a4x.same && a4x.sep === 5, 'A4 RED CONTROL (the release\'s import write planted back): no sync asked — the month rewritten though its storage was never asked to keep it', a4x);
}

console.log('A5 a file system that does not do a sync at all');
{
  const w = world(REAL, 'a5'), b1 = clearOne(w, 'ENOTSUP', w.es[1].id), b2 = clearOne(w, 'ENOTSUP', w.es[2].id);
  const said = [...b1.said, ...b2.said].filter((l) => /\[tasks\]/.test(l) && /ENOTSUP/.test(l)).length;
  ok(b1.threw === null && b2.threw === null && b1.cleared && b2.cleared && said === 1 && b1.temps + b2.temps === 0, `A5 NO SYNC AT ALL (ENOTSUP): both clears land (${b1.cleared}, ${b2.cleared}), said once (${said})`, { b1, b2, said });
}

report();
