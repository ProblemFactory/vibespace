#!/usr/bin/env node
// test-readings-writes — B-574d «usage-readings» (主开发 r5072, lane lg-group-parents). TWO HUB STORES OF THE USAGE READINGS NO LONGER
// REPLACE A FILE BY AN UNSYNCED TEMP + RENAME (after a power cut such a file could come back empty or torn). FAST, in-process: each
// site's REAL code over a scratch folder; every fault PLACED (a refused sync or close of the store's own temp) — never a mount, a clock.
//   SL the slot ledger's TRIM (src/slot-transitions.js _maybeTrim — a save bounded to a rare event, past MAX_LINES: synchronous by
//      the rate rule, r4957): the cut half appended to the day's archive shard and SYNCED there first, then the kept half through the
//      door (src/fd-close.js renameSynced).
//      SL1 the trim as it should: the archive holds the first half, the live file the second, nothing lost
//      SL2 an EIO placed at the ARCHIVE's sync: nothing is cut (the live file keeps every line), said once. RED: the release's trim
//          (an anchored copy) asks no sync of the archive and cuts the live file while the half it keeps may not be on disk
//      SL3 an EIO placed at the live temp's sync (the door's): nothing is cut, no temp left. RED: the release's trim renames the
//          unsynced half over the live file
//      SL4 (主开发 r5124) an archive shard whose last line is a TORN piece (a failed append's, no line break): written before a
//          trim, or PLACED (the archive's first write puts 12 bytes, the next answers ENOSPC: nothing cut), then a clean trim —
//          every row of the half reads back from the archive, no row lost. RED: the trim without the line break in front of its
//          half glues its first row to the torn piece; the reader drops it and the live file no longer has it
//   HR the usage hold road's SET FILE (src/usage-hold-road.js _dropCompact, _setAsideLive) — replaced OFF the loop through the tree's
//      one door, its asynchronous twin (src/fd-close.js renameSyncedAsync), every step on the road's own queue (_holdIO)
//      HR1 _dropCompact under an EIO placed at its temp's sync, then at its close: the old set stands byte for byte, no temp left;
//          with nothing placed the set is rewritten. RED: the release's compaction (an anchored copy) asks no sync and renames the
//          new set over the old one
//      HR2 _setAsideLive under the same placed EIO: the rewrite fails by its own road (its `rewrite` said), the old set stands.
//          RED (主开发 r5124): the release's set-aside rewrite (an anchored copy) asks no sync and renames over the old set
//      HR3 a file system with no sync at all (EINVAL placed at the sync): the set lands, «does not do a sync» said ONCE a run.
//          RED: the release's compaction asks no sync, so it never says the file system does none
//      HR4 a rename the folder refuses (placed): the door removes its temp and throws — the old set stands, no temp left. A PARITY
//          leg (r5124): the release's form passes it too (its caller's own catch removed the temp), so it has no red
//      HR5 (r5124) the door's every step goes through the road's own queue: _holdIO sees the open, write, sync, close and rename of
//          the set file. RED: the call without its `step` (the door's default) — the road's queue sees none of them
//   SA the person's SET-ASIDE of a reading file that cannot be read (src/usage-cache-write.js setAsideReading — a device bundle
//      input: through the DEVICE's own door, src/agentd/durable-file.js writeDurable, r5075 (B)):
//      SA1 as it should: the torn file kept aside, the stub that starts again in its place
//      SA2 a sync of the stub's temp refused (EIO placed): the door's record law — said once, the stub still lands
//      SA3 a close of the stub's temp that fails (EIO placed): nothing is moved — the torn file stands, no aside, no temp
//      RED: the release's stub (an anchored copy) asks no sync of it and moves the file aside
//   LR (B-574d, lane lg-store-writes, 主开发 r15038) THE USAGE LEDGER'S RUN-ONCE REPAIRS AND ITS RE-BAKE, one shared scene over the five
//      modules whose rewrite helper goes through the door and had no leg of its own (src/codex-fork-ledger-purge.js,
//      src/ledger-slot-backfill.js, src/usage-origin-backfill.js, src/reading-repair.js — its anchors, its attribution, its
//      by-window repair — and src/usage-history.js _maybeRebakeAttribution); the fixture purge's twin is test-migrations (s2-a).
//      Each act runs as the hub runs it: a repair through the real registry and its ledger (src/server/migrations.js), the re-bake by
//      a start's own UsageHistory. An EIO placed at the rewritten file's sync: the act failed and is NOT recorded (the ledger's
//      row, the re-bake's marker), the file byte for byte, no temp; the next start lands it and records it; a third changes nothing.
//      RED for each: an anchored copy whose helper is back to the bare temp + rename (its planted line seen to run on THAT file) —
//      no sync asked, the same refused scene reads «applied» and is recorded
// Run: node scripts/test-readings-writes.mjs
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
/** a copy of a product module compiled AS that module's file (its relative requires resolve as the real one's) */
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const bytes = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const eio = (at) => Object.assign(new Error(`a placed EIO at the ${at}`), { code: 'EIO' });
let worldN = 0;
const world = (name) => scratchDir(`rdw-${name}-${++worldN}`);

/** THE PLACED SYNC (or CLOSE), descriptor road: every fd opened on a path `match` admits counts its syncs; `at` answers EIO there */
function placeFd(match, at) {
  const o = fs.openSync, s = fs.fsyncSync, c = fs.closeSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && match(p)) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { asked.push(fd); if (at === 'sync') throw eio('sync'); } return s.call(this, fd, ...a); };
  fs.closeSync = function (fd, ...a) { const r = c.call(this, fd, ...a); if (fds.delete(fd) && at === 'close') throw eio('close'); return r; };   // a number is FORGOTTEN at its close: the next open may be given it again
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s; fs.closeSync = c; } };
}
/** THE PLACED SYNC (or CLOSE), handle road (fs.promises.open): the handle's sync() / close() answers EIO for a path `match` admits */
function placeHandle(match, at, code = 'EIO') {
  const o = fs.promises.open, asked = [];
  fs.promises.open = async function (p, ...a) {
    const fh = await o.call(this, p, ...a);
    if (typeof p === 'string' && match(p)) {
      const sync0 = fh.sync.bind(fh), close0 = fh.close.bind(fh);
      fh.sync = async () => { asked.push(p); if (at === 'sync') throw Object.assign(eio('sync'), { code }); return sync0(); };
      fh.close = async () => { await close0(); if (at === 'close') throw eio('close'); };
    }
    return fh;
  };
  return { asked, restore: () => { fs.promises.open = o; } };
}

// ── SL: the slot ledger's trim ─────────────────────────────────────────────────────────────────────────────────────────────────
const SL_REL = 'src/slot-transitions.js';
const SL_RELEASE = "      fs.appendFileSync(out, lines.slice(0, cut).join('\\n') + '\\n');\n      fs.writeFileSync(this.file + '.tmp', lines.slice(cut).join('\\n') + '\\n');\n      fs.renameSync(this.file + '.tmp', this.file);\n    } catch { }\n";   // stale-pins: kept — the release's text: the red control's replacement, never an anchor
const slotRelease = () => { const s = srcOf(SL_REL); const a = s.indexOf("      // B-574d «usage-readings» (主开发 r5072, lane lg-group-parents): THE TRIM IS SYNCED ON BOTH SIDES"), b = s.indexOf("    } catch (e) { sayTrim(`the slot ledger's trim did not happen", a); if (a < 0 || b < 0) throw new Error('ANCHOR GONE «sl-release»: the trim block moved'); const end = s.indexOf('\n', b) + 1; return asModule(SL_REL, anchored(s, s.slice(a, end), SL_RELEASE, 'sl-release')); };
const LINES = Array.from({ length: 10 }, (_, i) => JSON.stringify({ key: `acct-${i}`, to: 'x', at: 1000 + i }));
/** a ledger of 10 lines over a bound of 4, its trim run once under `place` (null: nothing placed) */
function slotScene(M, place, tag) {
  const d = world('slot-' + tag), { SlotTransitions } = M, L = new SlotTransitions({ dataDir: d, max: 4 });
  const live = path.join(d, 'slot-transitions.jsonl'); fs.writeFileSync(live, LINES.join('\n') + '\n');
  const shard = () => { const dir = path.join(d, 'archive'); let n = []; try { n = fs.readdirSync(dir); } catch { } return n.length ? bytes(path.join(dir, n[0])) : null; };
  const w0 = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  const p = place ? placeFd((f) => (place.on === 'archive' ? f.startsWith(path.join(d, 'archive') + path.sep) : f === live + '.tmp'), place.at) : null;
  try { L._st.lines = null; L._maybeTrim(); } finally { if (p) p.restore(); console.warn = w0; }
  const liveNow = (bytes(live) || '').split('\n').filter(Boolean);
  return { liveLines: liveNow.length, liveWhole: liveNow.join('\n') === LINES.join('\n'), archived: (shard() || '').split('\n').filter(Boolean).length, temp: fs.existsSync(live + '.tmp'), asked: p ? p.asked.length : null, said };
}
/** SL4 (主开发 r5124): an archive shard whose last line is a TORN piece, then a clean trim. `how` 'tail': the piece (the first 12
 *  bytes of a row, no line break) is written before the trim; 'short': PLACED — the archive's first write puts 12 bytes, its next
 *  answers ENOSPC (nothing is cut), then the clean trim. → what every file holds after it */
// r6842 (lane bl-tests-a): A SUITE's READING NEVER DEPENDS ON THE HOUR OR THE DAY IT RUNS. The archive shard is a UTC DAY named from
// the clock — by the product at its trim (src/slot-transitions.js: «new Date()» at the rotation) and by this scene at its plant and its
// read. Across 00:00Z the two named two files: the torn piece in one, the half appended to the next — the scene never formed, and its
// red (the half without its line break) could not bite. The scene now runs under ONE PLANTED instant well inside a day (a Date stand-in
// for the scene's own span, restored after): the plant, the product's trim and the read name the same file by construction.
// `plantAt` / `trimAt` move it — the red control below splits the scene across a planted midnight.
const NOON = Date.UTC(2026, 5, 15, 12);
function underClock(clock, fn) {
  const Real = Date;
  class Planted extends Real { constructor(...a) { if (a.length) super(...a); else super(clock.t); } static now() { return clock.t; } }
  globalThis.Date = Planted;
  try { return fn(); } finally { globalThis.Date = Real; }
}
function slotTorn(M, how, tag, { plantAt = NOON, trimAt = plantAt } = {}) {
  const clock = { t: plantAt };
  return underClock(clock, () => slotTornAt(M, how, tag, clock, trimAt));
}
function slotTornAt(M, how, tag, clock, trimAt) {
  const d = world('torn-' + tag), { SlotTransitions } = M, L = new SlotTransitions({ dataDir: d, max: 4 });
  const live = path.join(d, 'slot-transitions.jsonl'); fs.writeFileSync(live, LINES.join('\n') + '\n');
  const arch = path.join(d, 'archive'), shardOf = () => path.join(arch, `slot-transitions-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.jsonl`);
  const w0 = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  let first = null;
  try {
    if (how === 'tail') { fs.mkdirSync(arch, { recursive: true }); fs.writeFileSync(shardOf(), LINES[0].slice(0, 12)); }
    else {
      const o = fs.openSync, ws = fs.writeSync, fds = new Set(); let n = 0;
      fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(arch + path.sep)) fds.add(fd); return fd; };
      fs.writeSync = function (fd, buf, off, len, ...a) {
        if (!fds.has(fd)) return ws.call(this, fd, buf, off, len, ...a);
        if (++n > 1) throw Object.assign(new Error('a placed ENOSPC'), { code: 'ENOSPC' });
        return ws.call(this, fd, buf, off, Math.min(12, len), ...a);   // a short write: 12 bytes of the half on disk
      };
      try { L._st.lines = null; L._maybeTrim(); } finally { fs.openSync = o; fs.writeSync = ws; }
      first = { liveWhole: (bytes(live) || '').split('\n').filter(Boolean).join('\n') === LINES.join('\n'), writes: n };
    }
    clock.t = trimAt;   // r6842: the clean trim at the scene's own instant (the red control's planted midnight moves it a day)
    L._st.lines = null; L._maybeTrim();
  } finally { console.warn = w0; }
  const keys = new Set(L.all().map((r) => r.key)), archKeys = new Set();
  for (const line of (bytes(shardOf()) || '').split('\n')) { try { archKeys.add(JSON.parse(line).key); } catch { } }
  let files = 0; try { files = fs.readdirSync(arch).length; } catch { }
  return { first, files, liveLines: (bytes(live) || '').split('\n').filter(Boolean).length, rows: keys.size, lost: LINES.map((l) => JSON.parse(l).key).filter((k) => !keys.has(k)),
    halfBack: [0, 1, 2, 3, 4].every((i) => archKeys.has(`acct-${i}`)), saidNoSpace: said.filter((l) => /\[slots\] the slot ledger's trim did not happen \(ENOSPC\)/.test(l)).length };
}
const SL_BREAK = "const half = Buffer.from('\\n' + lines.slice(0, cut).join('\\n') + '\\n');";
const SL_NO_BREAK = "const half = Buffer.from(lines.slice(0, cut).join('\\n') + '\\n');";   // stale-pins: kept — the chain's text before r5124: the red control's replacement, never an anchor
console.log('SL the slot ledger\'s trim: the archive\'s half synced first, the kept half through the door');
{
  const SL = require(path.join(REPO, SL_REL));
  const g = slotScene(SL, null, 'ok');
  console.log('    facts: ' + JSON.stringify(g));
  ok(g.liveLines === 5 && g.archived === 5 && !g.temp, 'SL1 the trim as it should: the archive holds the cut half (5 lines), the live file the kept half (5), no temp left', g);
  let saidRun = 0;   // the trim's words are said ONCE A RUN (a failing trim is tried again at every record): counted over the scenes
  for (const on of ['archive', 'live']) {
    for (const at of ['sync', 'close']) {
      const t = slotScene(SL, { on, at }, `${on}-${at}`);
      console.log(`    ${on} ${at}: ${JSON.stringify(t)}`);
      saidRun += t.said.filter((l) => /\[slots\] the slot ledger's trim did not happen \(EIO\)/.test(l)).length;
      ok(t.liveWhole && t.asked === 1 && !t.temp,
        `SL${on === 'archive' ? 2 : 3} an EIO placed at the ${on === 'archive' ? 'ARCHIVE shard\'s' : 'live temp\'s'} ${at.toUpperCase()}: nothing is cut — the live file keeps all ten lines, no temp left`, t);
    }
    let red = null, why = null;
    try { red = slotScene(slotRelease(), { on, at: 'sync' }, `${on}-red`); } catch (e) { why = e.message; }
    console.log(`    RED ${on}: ${JSON.stringify(red || why)}`);
    ok(!!red && red.asked === 0 && red.liveLines === 5, `SL${on === 'archive' ? 2 : 3} RED CONTROL: the release's trim asks no sync of the ${on === 'archive' ? 'archive' : 'live temp'} and CUTS the live file to five lines under the same placed EIO`, red || why);
  }
  ok(saidRun === 1, 'SL the failed trims are SAID once a run (four placed failures of the same code: one journal line)', { saidRun });
  const noBreak = () => asModule(SL_REL, anchored(srcOf(SL_REL), SL_BREAK, SL_NO_BREAK, 'sl-break'));
  for (const how of ['tail', 'short']) {
    const t = slotTorn(SL, how, how);
    console.log(`    torn ${how}: ${JSON.stringify(t)}`);
    ok(t.rows === 10 && !t.lost.length && t.halfBack && t.liveLines === 5 && (how === 'tail' || (t.first.liveWhole && t.first.writes === 2 && t.saidNoSpace === 1)),
      `SL4 ${how === 'tail' ? 'an archive whose last line is a TORN piece' : 'a PLACED short write (12 bytes, then ENOSPC: nothing cut, said)'}, then a clean trim: every row of the half reads back from the archive, all ten rows read, none lost`, t);
    let red = null, why = null;
    try { red = slotTorn(noBreak(), how, how + '-red'); } catch (e) { why = e.message; }
    console.log(`    RED torn ${how}: ${JSON.stringify(red || why)}`);
    ok(!!red && red.rows === 9 && red.lost.length === 1 && red.lost[0] === 'acct-0' && !red.halfBack,
      `SL4 RED CONTROL (${how}): the trim WITHOUT the line break in front of its half glues its first row to the torn piece — the reader drops it, the live file no longer has it: one row in neither`, red || why);
  }
  // r6842 RED CONTROL, THE CLOCK PLANTED (never waited for): the release's scene across 00:00Z — the torn piece planted at 23:59:59.900Z,
  // the product's trim at 00:00:00.100Z — names TWO day files: the piece in one, the half in the next, and the red above (the half
  // without its line break) reads nothing lost: it could not bite. Under one instant well inside a day: one file, and it bites
  { let mid = null, why = null;
    try { mid = slotTorn(noBreak(), 'tail', 'tail-midnight', { plantAt: Date.UTC(2026, 5, 15, 23, 59, 59, 900), trimAt: Date.UTC(2026, 5, 16, 0, 0, 0, 100) }); } catch (e) { why = e.message; }
    const one = slotTorn(noBreak(), 'tail', 'tail-noon');
    ok(!!mid && mid.files === 2 && mid.lost.length === 0 && one.files === 1 && one.lost.length === 1 && one.lost[0] === 'acct-0',
      `SL4 RED CONTROL (r6842, the clock planted across 00:00Z): the release's scene names ${mid ? mid.files : '?'} day files and the red without the line break loses ${mid ? mid.lost.length : '?'} rows — it judged nothing; under one instant inside a day: ${one.files} file, ${one.lost.length} row lost (acct-0)`, { mid: mid || why, one });
  }
}

// ── HR: the usage hold road's set file ─────────────────────────────────────────────────────────────────────────────────────────
const HR_REL = 'src/usage-hold-road.js';
const HR_RELEASE = "      else { await this._holdIO('compaction', f, fs.promises.writeFile(f + '.tmp', text)); await this._holdIO('compaction', f, fs.promises.rename(f + '.tmp', f)); h.goneBytes = Buffer.byteLength(text); }\n";   // stale-pins: kept — the release's text: the red control's replacement, never an anchor
const HR_TIP = "      else { await this._replaceSynced(f, text); h.goneBytes = Buffer.byteLength(text); }   // B-574d: synced before its name\n";
const HR_ASIDE_TIP = "        else { await this._replaceSynced(df, text); h.goneBytes = Buffer.byteLength(text); }   // B-574d: synced before its name\n";
const HR_ASIDE_RELEASE = "        else { await this._holdIO('compaction', df, fs.promises.writeFile(df + '.tmp', text)); await this._holdIO('compaction', df, fs.promises.rename(df + '.tmp', df)); h.goneBytes = Buffer.byteLength(text); }\n";   // stale-pins: kept — the release's text: the red control's replacement, never an anchor
const HR_STEP = " step: (p) => this._holdIO('compaction', f, p),";
/** the road's REAL methods over a stand-in `this` (the mixin's own prototype): its held folder a scratch one */
const standOf = (proto, d) => Object.assign(Object.create(proto), { heldDir: d, holdSlowMs: 60000, _heldUnlink: async (f) => { try { await fs.promises.unlink(f); return true; } catch { return false; } }, _saidAside: function (h, gen, df, a) { this.saidAside = a; } });
const OLD_SET = '{"gone":"old-1"}\n{"gone":"old-2"}\n';
async function holdScene(proto, place, tag, road = 'compact', renameRefused = false, ios = null) {
  const d = world('hold-' + tag), st = standOf(proto, d), f = st._dropFile('k1', 1);
  if (ios) { const io0 = proto._holdIO; st._holdIO = function (what, file, p) { ios.push(`${what} ${path.basename(file)}`); return io0.call(this, what, file, p); }; }
  fs.writeFileSync(f, OLD_SET);
  const h = { key: 'k1', gen: 1, gone: new Set(['row-a', 'row-b']), below: null, goneBytes: 0, compactAt: 0, goneTorn: false };
  const p = place ? placeHandle((x) => x === f + '.tmp', place.at, place.code) : null;
  const r0 = fs.promises.rename; if (renameRefused) fs.promises.rename = async (a, b) => { if (a === f + '.tmp') throw Object.assign(new Error('a placed refusal of the rename'), { code: 'EACCES' }); return r0(a, b); };
  const w0 = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  try {
    if (road === 'compact') await proto._dropCompact.call(st, h);
    else { st._setAsideFile = async () => ({ copy: true }); await proto._setAsideLive.call(st, h, f, { bad: [1], below: null, retired: false, checked: false }); }
  } finally { if (p) p.restore(); fs.promises.rename = r0; console.warn = w0; }
  return { oldKept: bytes(f) === OLD_SET, now: bytes(f), temp: fs.existsSync(f + '.tmp'), asked: p ? p.asked.length : null, rewrite: st.saidAside ? st.saidAside.rewrite || null : undefined, said,
    queued: ios ? ios.filter((x) => x === `compaction ${path.basename(f)}`).length : null };
}
console.log('HR the usage hold road\'s set file: replaced synced, off the loop, on the road\'s own path');
{
  const { UsageHoldRoad } = require(path.join(REPO, HR_REL));
  const P = UsageHoldRoad.prototype;
  const g = await holdScene(P, null, 'ok');
  console.log('    facts: ' + JSON.stringify(g));
  ok(!g.oldKept && /row-a/.test(g.now || '') && !g.temp, 'HR1 with nothing placed the set is rewritten as the set (its gone rows), no temp left', g);
  for (const at of ['sync', 'close']) {
    const t = await holdScene(P, { at }, `compact-${at}`);
    console.log(`    compact ${at}: ${JSON.stringify(t)}`);
    ok(t.oldKept && t.asked === 1 && !t.temp, `HR1 _dropCompact under an EIO placed at its temp's ${at.toUpperCase()}: the OLD set stands byte for byte, no temp left`, t);
  }
  let red = null, why = null;
  const relCompact = () => asModule(HR_REL, anchored(srcOf(HR_REL), HR_TIP, HR_RELEASE, 'hr-release')).UsageHoldRoad.prototype;
  try { red = await holdScene(relCompact(), { at: 'sync' }, 'compact-red'); } catch (e) { why = e.message; }
  console.log(`    RED compact: ${JSON.stringify(red || why)}`);
  ok(!!red && red.asked === 0 && !red.oldKept && /row-a/.test(red.now || ''), 'HR1 RED CONTROL: the release\'s compaction asks no sync and renames the new set over the old one under the same placed EIO', red || why);
  const a = await holdScene(P, { at: 'sync' }, 'aside-sync', 'aside');
  console.log(`    aside sync: ${JSON.stringify(a)}`);
  ok(a.oldKept && a.asked === 1 && !a.temp && a.rewrite === 'EIO', 'HR2 _setAsideLive under an EIO placed at its temp\'s sync: the rewrite fails by its own road (its rewrite said, EIO), the old set stands, no temp left', a);
  let red2 = null, why2 = null;
  try { red2 = await holdScene(asModule(HR_REL, anchored(srcOf(HR_REL), HR_ASIDE_TIP, HR_ASIDE_RELEASE, 'hr-aside-release')).UsageHoldRoad.prototype, { at: 'sync' }, 'aside-red', 'aside'); } catch (e) { why2 = e.message; }
  console.log(`    RED aside: ${JSON.stringify(red2 || why2)}`);
  ok(!!red2 && red2.asked === 0 && !red2.oldKept && /row-a/.test(red2.now || '') && !red2.rewrite, 'HR2 RED CONTROL: the release\'s set-aside rewrite asks no sync and renames the new set over the old one under the same placed EIO (no rewrite failure said)', red2 || why2);
  const n1 = await holdScene(P, { at: 'sync', code: 'EINVAL' }, 'nosync-1'), n2 = await holdScene(P, { at: 'sync', code: 'EINVAL' }, 'nosync-2');
  const noSync = [...n1.said, ...n2.said].filter((l) => /\[usage\] the hold's set file: its file system does not do a sync \(EINVAL\)/.test(l));
  console.log(`    no sync: ${JSON.stringify({ n1: { landed: !n1.oldKept, temp: n1.temp }, n2: { landed: !n2.oldKept, temp: n2.temp }, said: noSync.length })}`);
  ok(!n1.oldKept && /row-a/.test(n1.now || '') && !n1.temp && !n2.oldKept && noSync.length === 1, 'HR3 a file system that does no sync at all (EINVAL placed at the sync): both sets land, «does not do a sync» said ONCE a run (the site\'s name and the code, no path)', { noSync });
  let red3 = null, why3 = null;
  try { red3 = await holdScene(relCompact(), { at: 'sync', code: 'EINVAL' }, 'nosync-red'); } catch (e) { why3 = e.message; }
  const red3Said = red3 ? red3.said.filter((l) => /does not do a sync/.test(l)).length : null;
  console.log(`    RED no sync: ${JSON.stringify(red3 ? { asked: red3.asked, landed: !red3.oldKept, said: red3Said } : why3)}`);
  ok(!!red3 && red3.asked === 0 && !red3.oldKept && red3Said === 0, 'HR3 RED CONTROL: the release\'s compaction asks no sync — the set lands and nothing says its file system does none', red3 ? { asked: red3.asked, said: red3Said } : why3);
  const rr = await holdScene(P, null, 'rename-refused', 'compact', true);
  console.log(`    rename refused: ${JSON.stringify(rr)}`);
  ok(rr.oldKept && !rr.temp, 'HR4 a rename the folder refuses (placed): the door removes its temp and throws — the old set stands, no temp left (a PARITY leg: the release\'s form passes it too, so no red)', rr);
  const q = await holdScene(P, null, 'queue', 'compact', false, []);
  console.log(`    queue: ${JSON.stringify({ queued: q.queued, rewritten: !q.oldKept })}`);
  ok(q.queued === 5 && !q.oldKept && /row-a/.test(q.now || ''), 'HR5 the door\'s every step on the road\'s own queue: _holdIO sees the set file\'s open, write, sync, close and rename (five), the set rewritten', { queued: q.queued });
  let red5 = null, why5 = null;
  try { red5 = await holdScene(asModule(HR_REL, anchored(srcOf(HR_REL), HR_STEP, '', 'hr-step')).UsageHoldRoad.prototype, null, 'queue-red', 'compact', false, []); } catch (e) { why5 = e.message; }
  console.log(`    RED queue: ${JSON.stringify(red5 ? { queued: red5.queued, rewritten: !red5.oldKept } : why5)}`);
  ok(!!red5 && red5.queued === 0 && !red5.oldKept, 'HR5 RED CONTROL: the call without its step (the door\'s default) — the set is rewritten and the road\'s queue sees none of its calls', red5 ? { queued: red5.queued } : why5);
}


// ── SA: the person's set-aside of a reading, through the device's own door ──────────────────────────────────────────────────
const UC_REL = 'src/usage-cache-write.js';
const UC_TIP = "  try { DFILE.writeDurable({ fs, file: file + '.tmp', data: JSON.stringify(stub), what: `${accountWord(k)}: its reading file that starts again`, log: (l) => { try { console.warn(`[usage-write] ${l}`); } catch { } } }); } catch (e) {";
const UC_RELEASE = "  try { fs.writeFileSync(file + '.tmp', JSON.stringify(stub)); } catch (e) {";   // stale-pins: kept — the release's text: the red control's replacement, never an anchor
const TORN = '{"limits": [{"scope": "five_hour", "use';
function asideScene(M, place, tag) {
  const d = world('aside-' + tag), key = 'acct-sa-' + worldN, f = M.cacheFileFor(d, key);
  fs.writeFileSync(f, TORN);
  const p = place ? placeFd((x) => x.startsWith(f + '.tmp'), place.at) : null;
  const w0 = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  let r;
  try { r = M.setAsideReading({ cacheDir: d, key, now: 1700000000000 }); } finally { if (p) p.restore(); console.warn = w0; }
  const names = fs.readdirSync(d);
  const now = bytes(f) || '';
  return { ok: !!(r && r.ok), state: r && r.state, why: r && r.why, stubInPlace: /startedAgain/.test(now), tornStands: now === TORN, asides: names.filter((n) => n.includes('.unreadable-')).length, temps: names.filter((n) => n.includes('.tmp')).length, asked: p ? p.asked.length : null, said };
}
console.log('SA the person\'s set-aside of a reading: its stub through the device\'s own door');
{
  const UC = require(path.join(REPO, UC_REL));
  const g = asideScene(UC, null, 'ok');
  console.log('    facts: ' + JSON.stringify(g));
  ok(g.ok && g.state === 'pass' && g.stubInPlace && g.asides === 1 && g.temps === 0, 'SA1 the set-aside as it should: the torn file kept beside itself, the stub that starts again in its place, no temp', g);
  const s = asideScene(UC, { at: 'sync' }, 'sync');
  console.log('    sync: ' + JSON.stringify(s));
  ok(s.ok && s.stubInPlace && s.asked === 1 && s.temps === 0 && s.said.some((l) => /\[usage-write\] .*its reading file that starts again: its write could not be synced to disk \(EIO\) — it is put in place anyway/.test(l)),
    'SA2 a sync of the stub\'s temp REFUSED (EIO placed): the door\'s record law — said once, and the stub still lands', s);
  const c = asideScene(UC, { at: 'close' }, 'close');
  console.log('    close: ' + JSON.stringify(c));
  ok(!c.ok && /the new file could not be made \(EIO\) — nothing was moved/.test(c.why || '') && c.tornStands && c.asides === 0 && c.temps === 0,
    'SA3 a close of the stub\'s temp that FAILS (EIO placed): nothing is moved — the torn file stands, no aside, no temp, the press told why', c);
  let red = null, why = null;
  try { red = asideScene(asModule(UC_REL, anchored(srcOf(UC_REL), UC_TIP, UC_RELEASE, 'sa-release')), { at: 'sync' }, 'red'); } catch (e) { why = e.message; }
  console.log('    RED: ' + JSON.stringify(red || why));
  ok(!!red && red.asked === 0 && red.ok && red.asides === 1, 'SA RED CONTROL: the release\'s stub asks no sync of it and moves the file aside under the same placed refusal', red || why);
}

// ── LR: the usage ledger's run-once repairs and its re-bake ─────────────────────────────────────────────────────────────────
console.log('LR the usage ledger\'s repairs and its re-bake: a rewrite whose sync is refused is never «applied»');
{
  const MIG = require(path.join(REPO, 'src/server/migrations.js'));
  const HOUR = 3600e3, T = Date.UTC(2026, 7, 12, 12), WEEK_END = Math.round(Date.UTC(2026, 7, 14) / 1000);   // the scene's own instants (a shard is a UTC month)
  const SHARD = 'usage-history/events-2026-08.ndjson', ANCHORS = 'usage-anchors/anchors-org_a.ndjson';
  const uuid = (n) => `0000000${n}-0000-4000-8000-00000000000${n}`;
  const put = (root, rel, rows) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); return f; };
  const rowsOf = (f) => (bytes(f) || '').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const inShard = (root) => rowsOf(path.join(root, 'data', SHARD));
  /** the usage-history rows a repair archived, over every archive file whose name starts so (a rerun must not archive a row again) */
  const archived = (root, head) => { const d = path.join(root, 'data', 'archive'); let n = []; try { n = fs.readdirSync(d).filter((x) => x.startsWith(head)); } catch { } return n.flatMap((x) => rowsOf(path.join(d, x))).filter((r) => r.store === 'usage-history').length; };
  /** a member whose login was emptied at T: every reading of it after T is foreign (src/login-state.js «wiped», dated by the file) */
  const deadMember = (root) => { const f = put(root, 'data/subs/sub-dead/.credentials.json', [{ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0 } }]); fs.utimesSync(f, T / 1000, T / 1000); };
  const DOOR_MIGRATE = "renameSynced(fp + '.tmp', fp, text, { where: `[migrate] ${path.basename(fp)}`, say: (l) => console.warn(l) });";
  const DOOR_REPAIR = "renameSynced(f + '.tmp', f, text, { where: `[usage-repair] ${path.basename(f)}`, say: (l) => console.warn(l) });";
  const DOOR_HISTORY = "renameSynced(f + '.tmp', f, data, { where: `[usage-history] ${path.basename(f)}`, say: (l) => console.warn(l) });";
  const bare = (f, text) => `fs.writeFileSync(${f} + '.tmp', ${text}); fs.renameSync(${f} + '.tmp', ${f}); globalThis.__lrBare.push(${f});`;   // the release's road before the door, and its witness
  const BY_SLOT = '2026-09-reattribute-readings-by-slot';
  const CASES = [
    { name: 'the codex fork purge', rel: 'src/codex-fork-ledger-purge.js', id: '2026-10-archive-codex-fork-replays', file: SHARD, door: DOOR_MIGRATE, bare: bare('fp', 'text'), archive: 'codex-fork-replays-',
      seed: (root) => {
        const row = (thread, ts) => ({ rid: `cx:${uuid(thread)}:100`, ts, sid: uuid(thread), be: 'codex', i: 10, cr: 0, o: 5 });
        put(root, `data/${SHARD}`, [row(1, T), row(2, T + HOUR)]);
        put(root, `home/.codex/sessions/2026/08/rollout-2026-08-12T13-00-00-${uuid(2)}.jsonl`, [{ type: 'session_meta', payload: { forked_from_id: uuid(1), timestamp: new Date(T + HOUR).toISOString() } }]);
      },
      landed: (root) => inShard(root).map((r) => r.rid).join() === `cx:${uuid(1)}:100` },
    { name: 'the ledger-by-slot backfill', rel: 'src/ledger-slot-backfill.js', id: '2026-09-backfill-ledger-by-slot', file: SHARD, door: DOOR_MIGRATE, bare: bare('fp', 'text'), archive: 'ledger-by-slot-',
      seed: (root) => {
        const row = (rid) => ({ rid, ts: T, sid: uuid(3), be: 'claude', pool: 'pool-1', acct: 'sub-a', atype: 'subscription', i: 10, o: 5 });
        put(root, `data/${SHARD}`, [row('r-observed'), row('r-kept')]);
        put(root, 'data/usage-history/otel-truth.ndjson', [{ rid: 'r-observed', acctKnown: true, acct: 'sub-a', sid: uuid(3), ts: T }]);
      },
      landed: (root) => inShard(root).map((r) => r.rid).join() === 'r-kept' },
    { name: 'the origin backfill', rel: 'src/usage-origin-backfill.js', id: '2026-09-usage-origin-backfill', file: SHARD, door: DOOR_MIGRATE, bare: bare('fp', 'text'),
      seed: (root) => { put(root, `data/${SHARD}`, [{ rid: 'r-1', ts: T, sid: uuid(4), be: 'claude' }, { rid: 'r-2', ts: T, sid: uuid(4), be: 'codex' }]); },
      landed: (root) => inShard(root).map((r) => `${r.rid} ${r.origin}`).join() === 'r-1 unknown,r-2 main' },
    { name: 'the readings repair, its anchors', rel: 'src/reading-repair.js', id: BY_SLOT, file: ANCHORS, door: DOOR_REPAIR, bare: bare('f', 'text'),
      seed: (root) => { deadMember(root); put(root, `data/${ANCHORS}`, [{ accountId: 'sub-dead', fetchedAt: T - HOUR }, { accountId: 'sub-dead', fetchedAt: T + HOUR }]); },
      landed: (root) => rowsOf(path.join(root, 'data', ANCHORS)).map((r) => r.fetchedAt).join() === String(T - HOUR) },
    { name: 'the readings repair, its attribution', rel: 'src/reading-repair.js', id: BY_SLOT, file: 'usage-history/attribution.ndjson', door: DOOR_REPAIR, bare: bare('f', 'text'),
      seed: (root) => { deadMember(root); put(root, 'data/usage-history/attribution.ndjson', [{ sid: uuid(5), acct: 'sub-dead', ts: T + HOUR }, { sid: uuid(6), acct: 'sub-live', ts: T + HOUR }]); },
      landed: (root) => rowsOf(path.join(root, 'data/usage-history/attribution.ndjson')).map((r) => r.acct).join() === 'sub-live' },
    { name: 'the by-window repair', rel: 'src/reading-repair.js', id: '2026-09-refile-readings-by-window-v2', file: ANCHORS, door: DOOR_REPAIR, bare: bare('f', 'text'),
      seed: (root) => {
        const row = (i, source, resetsAt) => ({ accountId: 'sub-a', identityKey: 'org_a', source, fetchedAt: T + i * HOUR, buckets: { sevenDay: { u: 10 + i, resetsAt } } });
        put(root, `data/${ANCHORS}`, [...[0, 1, 2, 3, 4].map((i) => row(i, 'on-demand', WEEK_END)), row(5, 'statusline', WEEK_END + 3 * 86400)]);   // five panel readings establish the window; the sixth states another account's
      },
      landed: (root) => rowsOf(path.join(root, 'data', ANCHORS)).map((r) => r.fetchedAt).join() === [0, 1, 2, 3, 4].map((i) => T + i * HOUR).join() },
    { name: 'the attribution re-bake', rel: 'src/usage-history.js', id: null, file: SHARD, door: DOOR_HISTORY, bare: bare('f', 'data'),
      seed: (root) => {
        put(root, `data/${SHARD}`, [{ rid: 'r-1', ts: T, sid: uuid(7), be: 'claude', acct: 'sub-a', atype: 'subscription', aname: 'A' }]);
        put(root, 'data/usage-history/attribution.ndjson', [{ sid: uuid(7), acct: 'sub-b', pool: null, ts: T - HOUR }]);
      },
      landed: (root) => inShard(root).map((r) => r.acct).join() === 'sub-b' },
  ];
  const MARKER = 'data/usage-history/.attrib-rebake-v1';
  const recorded = (c, root) => (c.id ? !!((JSON.parse(bytes(path.join(root, 'data/migrations.json')) || '{}').applied || {})[c.id]) : fs.existsSync(path.join(root, MARKER)));
  /** ONE START of the hub over `root`: the repair through the real registry and ledger, or the re-bake as a start's first scan asks it */
  function start(c, root) {
    if (c.id) { const r = MIG.create({ rootDir: root, homeDir: path.join(root, 'home'), serverNotice: () => { } }).runLocalMigrations({ only: [c.id] }).find((x) => x.id === c.id); return r ? r.status : 'no row'; }
    const already = recorded(c, root), { UsageHistory } = require(path.join(REPO, c.rel));
    const uh = new UsageHistory({ dataDir: path.join(root, 'data'), homeDir: path.join(root, 'home'), resolveAccount: (id) => (id ? { type: 'subscription', name: 'B' } : null) });
    uh._rebuildInWorker = () => true;   // the memory's reload (a worker): not this scene's
    try { uh._maybeRebakeAttribution(); } catch { return 'failed'; }
    return already ? 'already' : recorded(c, root) ? 'ran' : 'not run';
  }
  /** the module of a case answered by its anchored copy while `fn` runs (every product require of it is made at the act) */
  function withCopy(c, fn) {
    const abs = path.join(REPO, c.rel); require(abs);
    const real = require.cache[abs], copy = new Module(abs, null);
    copy.filename = abs; copy.loaded = true; copy.exports = asModule(c.rel, anchored(srcOf(c.rel), c.door, c.bare, `lr-${path.basename(c.rel)}`));
    require.cache[abs] = copy;
    try { return fn(); } finally { require.cache[abs] = real; }
  }
  /** the scene: a start under the placed EIO; then (never for a red) two more starts with nothing placed */
  function repairScene(c, tag, { red = false } = {}) {
    const root = world('lr-' + tag); c.seed(root);
    const f = path.join(root, 'data', c.file), before = bytes(f), kept = { log: console.log, warn: console.warn, error: console.error }, codexHome = process.env.CODEX_HOME;
    const out = {};
    globalThis.__lrBare = [];
    console.log = console.warn = console.error = () => { };
    delete process.env.CODEX_HOME;   // the codex sessions folder is the scene's own home's
    try {
      const p = placeFd((x) => x === f + '.tmp', 'sync');
      try { out.first = start(c, root); } finally { p.restore(); }
      Object.assign(out, { asked: p.asked.length, whole: bytes(f) === before, temp: fs.existsSync(f + '.tmp'), recorded: recorded(c, root), applied: c.landed(root) });
      if (!red) {
        out.second = start(c, root); Object.assign(out, { landed: c.landed(root), recordedNow: recorded(c, root), tempNow: fs.existsSync(f + '.tmp') });
        const now = bytes(f); out.third = start(c, root); out.still = bytes(f) === now;
        if (c.archive) out.archived = archived(root, c.archive);
      }
    } finally { Object.assign(console, kept); if (codexHome !== undefined) process.env.CODEX_HOME = codexHome; }
    out.bare = globalThis.__lrBare.filter((x) => x === f).length; delete globalThis.__lrBare;
    return out;
  }
  CASES.forEach((c, i) => {
    const n = `LR${i + 1}`;
    let t = null, red = null, why = null, whyRed = null;
    try { t = repairScene(c, `${i + 1}`); } catch (e) { why = e.message; }
    console.log(`    ${n}: ${JSON.stringify(t || why)}`);
    ok(!!t && t.first === 'failed' && t.asked === 1 && t.whole && !t.temp && !t.recorded && !t.applied && t.second === 'ran' && t.landed && t.recordedNow && !t.tempNow && t.third === 'already' && t.still && (!c.archive || t.archived === 1),
      `${n} ${c.name} with the sync of its rewritten file REFUSED (EIO placed): failed, not recorded, the file byte for byte, no temp; the next start lands it and records it, a third changes nothing${c.archive ? '; the row it took out is archived ONCE' : ''}`, t || why);
    try { red = withCopy(c, () => repairScene(c, `${i + 1}-red`, { red: true })); } catch (e) { whyRed = e.message; }
    console.log(`    RED ${n}: ${JSON.stringify(red || whyRed)}`);
    ok(!!red && red.bare === 1 && red.asked === 0 && red.first === 'ran' && red.applied && red.recorded,
      `${n} RED CONTROL (${c.name}'s helper back to the bare temp + rename, its planted line run on that file): no sync is asked — the same refused scene reads «applied» and is recorded`, red || whyRed);
  });
}

report();
