#!/usr/bin/env node
// test-hub-stores-synced — B-574d (主开发 r5680, lane lg-store-writes). THREE HUB STORES NO LONGER WRITE BY THEIR OWN UNSYNCED TEMP +
// RENAME: after a power loss each could come back empty or torn and be held as damaged — mount-tokens.json (every folder link and every
// push mount's token), published-pages.json (every share link a person gave out answering 404), tls/state.json (the HTTPS record and the
// For-you item it opened). Each now writes by THE SYNCED REPLACE (src/fd-close.js renameSynced): its temp synced once before its rename.
// FAST, in-process: each store's REAL code over a scratch data folder; the faults are PLACED (a refused sync of the store's own temp);
// every red copy (the release's write planted back) carries its WITNESS that the planted site ran (主开发 r5135 law 1).
//   W  mount-tokens.json (src/webdav.js MountTokens._save)
//      W1 a mint: the temp's sync is asked before its rename; a restart (a new MountTokens over the folder) resolves the token; 0600; no
//         temp left. RED: the release's _save (its own writeFileSync + renameSync: no sync asked)
//      W2 a sync that FAILS (EIO at the temp's fsync): the mint throws; the file keeps its last state byte for byte, no temp left; the
//         failed token resolves neither now (memory as the disk has it) nor after a restart; the failure said once. RED: the mint
//         without its put-back (the token resolves in memory alone)
//      W3 a revoke whose write fails: the token still resolves (memory as the disk), the file keeps it. RED: the revoke without its
//         put-back (revoked in memory alone — back after a restart)
//   P  published-pages.json (src/server/published-pages.js save)
//      P1 a publish: the temp's sync asked; a restart lists the page. RED: the release's writeJsonAtomic (no sync asked)
//      P2 a sync that FAILS: the list keeps its last state byte for byte, no temp left, «store save failed» said. RED: the release's write
//         (no sync: the change takes the name)
//   T  tls/state.json (src/server/tls.js saveState)
//      T1 the record a pass writes: the temp's sync asked; the record whole. RED: the release's saveState (no sync asked)
//      T2 a sync that FAILS (a new domain's write): the record keeps its last state byte for byte, no temp left, «state not saved» said.
//         RED: the release's saveState (no sync: the new domain takes the name)
//   F  (主开发 r6559, the follow) F1 the sync RECORDED before the rename (RED: the door with its sync after it); F2 a temp left by a crash
//      at 0644 — the tokens' store lands 0600 (RED: the door without its chmod); F3 the last-used mark OFF the loop (its own temp synced on
//      its handle), saved under constant use (RED: the release's pure debounce), a failed save said once and never thrown, a revoke during
//      its write kept on disk (RED: the mark without its generation check); F4 the boot sweep's revokes in ONE save; F5 a publish or a
//      take-down whose list write fails answered by name, memory put back (RED: the release's publish); F6 (r6600) a refused mode change
//      (EPERM) never fails a save: said once, the save lands (RED: the door's bare mode change)
//      r8857 (2.369.433's master run, Node 24: F3c then F3b red, the legs' own clocks): F3b's uses go on until the mark lands, F3c reads once
//      the save has settled — each bounded, each on a fact the product gives; each old form proven red by a held save placed in its window
//      (F3b's first sync held 1 s; F3c's third held until the leg has read inside it) and the leg on its fact green under the same hold
//      r15603 (a train's dry tip at a load of 24: seven syncs where this store makes three): the rig follows its temp's HANDLE — an earlier
//      leg's store saves its own mark 5 s after its use, on a file number given again
// Run: node scripts/test-hub-stores-synced.mjs
import './scratch.mjs';
import fs from 'node:fs';
// 主开发 r12428 (lane nl-mounts): a folder link is minted from its root as READ FIRST (MountTokens.readRoot, off the hub's loop); these
// legs judge the store's write, so a suite's link hands its root's real path read here (a suite may read synchronously)
const realFirst = (t) => { const m0 = t.mint.bind(t); t.mint = (o = {}) => m0({ ...o, real: o.real || (() => { try { return fs.realpathSync(o.root); } catch { return undefined; } })() }); return t; };
import http from 'node:http';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
process.umask(0o022);   // a mode's red reads 0644: the mode asked, never the runner's own mask
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
const dirOf = (name) => { const d = scratchDir(`hss-${name}-${++dirN}`); DIRS.push(d); return d; };
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const copyOf = (rel, edits, name) => { let code = srcOf(rel); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const bytes = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const temps = (dir, base) => fs.readdirSync(dir).filter((n) => n.startsWith(base + '.') && n.includes('tmp'));
const modeOf = (f) => { try { return fs.statSync(f).mode & 0o777; } catch { return null; } };
// 主开发 r5135 law 1: a red copy's planted site marks itself when the product reaches it; a plant never read is a NAMED SKIP the gate
// counts, never a red and never a green
const PLANTS = new Map();
globalThis.__hsPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => `globalThis.__hsPlant && globalThis.__hsPlant(${JSON.stringify(n)}); `;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };

/** THE PLACED SYNC: the fsync of a descriptor opened on the store's OWN temp (`<file>.…tmp`) answers `code` (null: lets it through) */
function placeSync(file, code) {
  const o = fs.openSync, s = fs.fsyncSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(file + '.') && p.includes('tmp')) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { asked.push(fd); if (code) throw Object.assign(new Error(`a placed ${code} at the sync`), { code }); } return s.call(this, fd, ...a); };
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s; } };
}
const under = (file, code, fn) => { const p = placeSync(file, code); try { return { r: fn(), asked: p.asked.length }; } finally { p.restore(); } };
const underAsync = async (file, code, fn) => { const p = placeSync(file, code); try { return { r: await fn(), asked: p.asked.length }; } finally { p.restore(); } };

const WD = 'src/webdav.js', PP = 'src/server/published-pages.js', TL = 'src/server/tls.js';
// r11194: EVERY folder-links store this suite makes — a leg that plants a refusal first quiets the others' mark saves (a store made with the
// default quiet arms a 5 s mark timer at a use; under load it fired inside G5's placed EPERM and spent the process's said-once line G6 counts)
const ALL_T = [];
const W_NEW = "    try { FC.renameSynced(this._file + '.tmp', this._file, JSON.stringify(this._state, null, 2), { mode: 0o600, where: 'the folder links (mount-tokens.json)', say: (l) => this._say(l) }); }";
const W_OLD = (m) => "    try { " + m + "const tmp = this._file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(this._state, null, 2), { mode: 0o600 }); fs.renameSync(tmp, this._file); }";
const P_NEW = "try { FC.renameSynced(storeFile + '.tmp', storeFile, JSON.stringify(store, null, 2), { where: 'the published pages list (published-pages.json)', say: (l) => log('[pages] ' + l) }); }";
const P_OLD = (m) => "try { " + m + "fs.writeFileSync(storeFile + '.tmp', JSON.stringify(store, null, 2)); fs.renameSync(storeFile + '.tmp', storeFile); }";
const T_NEW = "FC.renameSynced(stateFile + '.tmp', stateFile, JSON.stringify(state, null, 2), { where: 'the HTTPS record (tls/state.json)', say: (l) => log.warn?.(`[tls] ${l}`) });";
const T_OLD = (m) => m + "fs.writeFileSync(stateFile + '.tmp', JSON.stringify(state, null, 2)); fs.renameSync(stateFile + '.tmp', stateFile);";

console.log('W mount-tokens.json — the synced replace; a failed write puts memory back');
{
  const share = (d) => { const s = path.join(d, 'share'); fs.mkdirSync(s, { recursive: true }); return s; };
  const mk = (M, d, lines) => { const t = realFirst(new M.MountTokens({ dataDir: d, log: (l) => lines.push(String(l)) })); ALL_T.push(t); return t; };
  // W1: a mint lands synced
  const mint1 = (M) => {
    const d = dirOf('w1'), lines = [], F = path.join(d, 'mount-tokens.json'), t = mk(M, d, lines);
    const u = under(F, null, () => t.mint({ name: 'a folder link', root: share(d), mode: 'ro' }));
    const again = mk(require(path.join(REPO, WD)), d, []);
    return { asked: u.asked, resolves: !!again.resolve(u.r.raw), mode: (modeOf(F) || 0).toString(8), temps: temps(d, 'mount-tokens.json').length };
  };
  const w1 = mint1(require(path.join(REPO, WD)));
  ok(w1.asked >= 1 && w1.resolves && w1.mode === '600' && w1.temps === 0, 'W1 a mint: the temp of mount-tokens.json is SYNCED before its rename; a restart resolves the token; 0600; no temp left', w1);
  PLANTS.clear();
  const w1x = mint1(copyOf(WD, [[W_NEW, W_OLD(MARK('W1'))]], 'the release _save'));   // stale-pins: kept (the red copy plants the release's write on purpose)
  redIf((PLANTS.get('W1') || 0) > 0, `the copy's release _save ran ${PLANTS.get('W1') || 0} time(s)`, w1x.asked === 0 && w1x.resolves, 'W1 RED CONTROL (the release\'s _save planted back): its own temp + rename — no sync asked', w1x);
  // W2: a refused sync of a mint
  const mint2 = (M) => {
    const d = dirOf('w2'), lines = [], F = path.join(d, 'mount-tokens.json'), t = mk(M, d, lines), root = share(d);
    const first = t.mint({ name: 'the first link', root, mode: 'ro' });
    const before = bytes(F);
    let threw = null, second = null;
    under(F, 'EIO', () => { try { second = t.mint({ name: 'the second link', root, mode: 'rw' }); } catch (e) { threw = e.code || e.message; } });
    const rawTried = second ? second.raw : null;
    const listed = t.list().map((x) => x.name);
    const again = mk(require(path.join(REPO, WD)), d, []);
    return { threw, kept: bytes(F) === before, temps: temps(d, 'mount-tokens.json').length, listed, firstAfter: !!again.resolve(first.raw), secondNow: rawTried ? !!t.resolve(rawTried) : false,
      said: lines.filter((l) => /could not be written to mount-tokens\.json \(EIO\)/.test(l)).length };
  };
  const w2 = mint2(require(path.join(REPO, WD)));
  ok(w2.threw === 'EIO' && w2.kept && w2.temps === 0 && w2.listed.join() === 'the first link' && w2.firstAfter && w2.said === 1,
    'W2 a mint whose sync FAILS: it throws; mount-tokens.json keeps its last state byte for byte, no temp left; the failed token is not in memory (the list as the disk has it); a restart still resolves the first; said once', w2);
  PLANTS.clear();
  const w2x = mint2(copyOf(WD, [["    try { this._save(); } catch (e) { this._state.tokens.pop(); throw e; }", "    { " + MARK('W2') + "this._save(); }"]], 'the mint without its put-back'));
  redIf((PLANTS.get('W2') || 0) > 0, `the copy's mint without its put-back ran ${PLANTS.get('W2') || 0} time(s)`, w2x.listed.length === 2, 'W2 RED CONTROL (the mint without its put-back): the failed token stays in memory — listed, though not on disk', w2x);
  // W3: a refused sync of a revoke
  const revoke3 = (M) => {
    const d = dirOf('w3'), lines = [], F = path.join(d, 'mount-tokens.json'), t = mk(M, d, lines);
    const one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const before = bytes(F);
    let threw = null;
    under(F, 'EIO', () => { try { t.revoke(one.rec.id); } catch (e) { threw = e.code || e.message; } });
    return { threw, kept: bytes(F) === before, stillNow: !!t.resolve(one.raw), listed: t.list().length };
  };
  const w3 = revoke3(require(path.join(REPO, WD)));
  ok(w3.threw === 'EIO' && w3.kept && w3.stillNow && w3.listed === 1, 'W3 a revoke whose sync FAILS: it throws; the token still resolves (memory as the disk has it), the file keeps it', w3);
  PLANTS.clear();
  const w3x = revoke3(copyOf(WD, [["    try { this._save(); } catch (e) { this._state.tokens = was; throw e; }", "    { " + MARK('W3') + "this._save(); }"]], 'the revoke without its put-back'));
  redIf((PLANTS.get('W3') || 0) > 0, `the copy's revoke without its put-back ran ${PLANTS.get('W3') || 0} time(s)`, w3x.listed === 0, 'W3 RED CONTROL (the revoke without its put-back): revoked in memory alone — the disk still holds it (back after a restart)', w3x);
}

console.log('P published-pages.json — the synced replace');
{
  const src = dirOf('pages-src');
  const html = (n) => { const f = path.join(src, `${n}.html`); fs.writeFileSync(f, `<!doctype html><html><head><title>${n}</title></head><body>${n}</body></html>`); return f; };
  const idOf = (r) => (r && r.page && r.page.id) || null;
  const mk = (M, d, lines) => M.create({ dataDir: d, log: (...a) => lines.push(a.join(' ')) });
  // law 9 (2.369.426, B-ddf3): a person's Publish lands through the page's door in its source's order — publish() answers a Promise, so the
  // scene AWAITS it, its sync counted over the whole landing
  const pub1 = async (M) => {
    const d = dirOf('p1'), lines = [], F = path.join(d, 'published-pages.json'), p = mk(M, d, lines);
    const u = await underAsync(F, null, () => p.publish({ srcPath: html('p1-page'), name: 'A page', makePublic: true }));
    const again = mk(require(path.join(REPO, PP)), d, []);
    return { asked: u.asked, listed: again.list().map((x) => x.id).includes(idOf(u.r)), temps: temps(d, 'published-pages.json').length };
  };
  const p1 = await pub1(require(path.join(REPO, PP)));
  ok(p1.asked >= 1 && p1.listed && p1.temps === 0, 'P1 a publish: the temp of published-pages.json is SYNCED before its rename; a restart lists the page; no temp left', p1);
  PLANTS.clear();
  const p1x = await pub1(copyOf(PP, [[P_NEW, P_OLD(MARK('P1'))]], 'the release write'));   // stale-pins: kept (the red copy plants the release's write on purpose)
  redIf((PLANTS.get('P1') || 0) > 0, `the copy's release write ran ${PLANTS.get('P1') || 0} time(s)`, p1x.asked === 0 && p1x.listed, 'P1 RED CONTROL (the release\'s write planted back): its own temp + rename — no sync asked', p1x);
  const pub2 = async (M) => {
    const d = dirOf('p2'), lines = [], F = path.join(d, 'published-pages.json'), p = mk(M, d, lines);
    await p.publish({ srcPath: html('p2-first'), name: 'The first page' });
    const before = bytes(F);
    await underAsync(F, 'EIO', () => p.publish({ srcPath: html('p2-second'), name: 'The second page' }));
    const again = mk(require(path.join(REPO, PP)), d, []);
    return { kept: bytes(F) === before, temps: temps(d, 'published-pages.json').length, afterRestart: again.list().map((x) => x.name), said: lines.some((l) => /\[pages\] store save failed:.*EIO/.test(l)) };
  };
  const p2 = await pub2(require(path.join(REPO, PP)));
  ok(p2.kept && p2.temps === 0 && p2.afterRestart.join() === 'The first page' && p2.said, 'P2 a publish whose sync FAILS: published-pages.json keeps its last state byte for byte, no temp left, «store save failed» said; a restart lists the first page', p2);
  PLANTS.clear();
  const p2x = await pub2(copyOf(PP, [[P_NEW, P_OLD(MARK('P2'))]], 'the release write'));
  redIf((PLANTS.get('P2') || 0) > 0, `the copy's release write ran ${PLANTS.get('P2') || 0} time(s)`, !p2x.kept && p2x.afterRestart.length === 2, 'P2 RED CONTROL (the release\'s write planted back): no sync — the second page takes the name though the storage refused', p2x);
}

console.log('T tls/state.json — the synced replace');
{
  const express = require(path.join(REPO, 'node_modules/express'));
  const rig = (M, d, lines, dns) => {
    const items = [];
    const run = async (bin, args) => (args[0] === 'status' ? { code: 0, out: JSON.stringify({ BackendState: 'Running', Self: { DNSName: dns.v + '.' }, CertDomains: [] }), err: '', ms: 1 } : { code: 1, out: '', err: 'not asked', ms: 1 });
    const todos = { add: (k, it) => { items.push(it); return { id: `it-${items.length}` }; }, get: () => ({ status: 'open' }), setStatus: () => { } };
    return M.create({ app: express(), httpServer: http.createServer(), dataDir: d, port: 3456, tailscaleBin: 'tailscale-stand-in', run, env: {},
      serverSetting: () => 'auto', timers: { setTimeout: () => ({ unref() { } }), clearTimeout: () => { } }, getUserTodos: () => todos, log: { log: (s) => lines.push(String(s)), warn: (s) => lines.push(String(s)) } });
  };
  const pass1 = async (M) => {
    const d = dirOf('t1'), lines = [], F = path.join(d, 'tls', 'state.json'), dns = { v: 'box.tail0000.ts.net' };
    const h = rig(M, d, lines, dns);
    const u = await underAsync(F, null, () => h.pass());
    let rec = null; try { rec = JSON.parse(bytes(F)); } catch { }
    return { asked: u.asked, domain: rec && rec.domain, temps: fs.existsSync(path.dirname(F)) ? temps(path.dirname(F), 'state.json').length : -1 };
  };
  const t1 = await pass1(require(path.join(REPO, TL)));
  ok(t1.asked >= 1 && t1.domain === 'box.tail0000.ts.net' && t1.temps === 0, 'T1 the HTTPS record a pass writes: the temp of tls/state.json is SYNCED before its rename; the record whole; no temp left', t1);
  PLANTS.clear();
  const t1x = await pass1(copyOf(TL, [[T_NEW, T_OLD(MARK('T1'))]], 'the release saveState'));   // stale-pins: kept (the red copy plants the release's write on purpose)
  redIf((PLANTS.get('T1') || 0) > 0, `the copy's release saveState ran ${PLANTS.get('T1') || 0} time(s)`, t1x.asked === 0 && t1x.domain === 'box.tail0000.ts.net', 'T1 RED CONTROL (the release\'s saveState planted back): its own temp + rename — no sync asked', t1x);
  const pass2 = async (M) => {
    const d = dirOf('t2'), lines = [], F = path.join(d, 'tls', 'state.json'), dns = { v: 'box.tail0000.ts.net' };
    const h = rig(M, d, lines, dns);
    await h.pass();
    const before = bytes(F);
    dns.v = 'other.tail0000.ts.net';
    await underAsync(F, 'EIO', () => h.pass());
    let rec = null; try { rec = JSON.parse(bytes(F)); } catch { }
    return { kept: bytes(F) === before, domain: rec && rec.domain, temps: temps(path.dirname(F), 'state.json').length, said: lines.some((l) => /\[tls\] state not saved/.test(l)) };
  };
  const t2 = await pass2(require(path.join(REPO, TL)));
  ok(t2.kept && t2.domain === 'box.tail0000.ts.net' && t2.temps === 0 && t2.said, 'T2 a new domain\'s write whose sync FAILS: tls/state.json keeps its last state byte for byte, no temp left, «state not saved» said', t2);
  PLANTS.clear();
  const t2x = await pass2(copyOf(TL, [[T_NEW, T_OLD(MARK('T2'))]], 'the release saveState'));
  redIf((PLANTS.get('T2') || 0) > 0, `the copy's release saveState ran ${PLANTS.get('T2') || 0} time(s)`, !t2x.kept && t2x.domain === 'other.tail0000.ts.net', 'T2 RED CONTROL (the release\'s saveState planted back): no sync — the new domain takes the name though the storage refused', t2x);
}

// ── 主开发 r6559: THE FOLLOW — the order as recorded, the leftover temp's mode, the last-used mark off the loop, the sweep's one save, the
// pages' failed write answered ──────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('F the follow (r6559)');
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const share = (d) => { const s = path.join(d, 'share'); fs.mkdirSync(s, { recursive: true }); return s; };
  const mkT = (M, d, lines, o = {}) => { const t = realFirst(new M.MountTokens({ dataDir: d, log: (l) => lines.push(String(l)), ...o })); ALL_T.push(t); return t; };
  /** r11194 — THE FACT A PLANT WINDOW NEEDS: no earlier store's mark save armed or in flight (each armed timer cleared, a save in flight
   *  awaited to its end), bounded (the wait's bound, never the product's answer). → { quieted: timers cleared, settled } */
  const quiesceMarks = async (ms = 30000) => { let quieted = 0; const t0 = Date.now(); for (;;) { let busy = 0; for (const s of ALL_T) { if (s._saveTimer) { clearTimeout(s._saveTimer); s._saveTimer = null; quieted++; } s._markAgain = false; if (s._markP) busy++; } if (!busy) return { quieted, settled: true }; if (Date.now() - t0 > ms) return { quieted, settled: false }; await sleep(5); } };
  /** THE ORDER, RECORDED: every open, fsync and rename of the store's own temp, in the order they ran */
  const recordOrder = (file) => {
    const o = fs.openSync, s = fs.fsyncSync, r = fs.renameSync, fds = new Set(), seq = [];
    fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(file + '.') && p.includes('tmp')) { fds.add(fd); seq.push('open'); } return fd; };
    fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) seq.push('sync'); return s.call(this, fd, ...a); };
    fs.renameSync = function (a, b, ...x) { if (String(b) === file && String(a).startsWith(file + '.')) seq.push('rename'); return r.call(this, a, b, ...x); };
    return { seq, restore: () => { fs.openSync = o; fs.fsyncSync = s; fs.renameSync = r; } };
  };
  const syncFirst = (seq) => seq.indexOf('sync') >= 0 && seq.indexOf('rename') > seq.indexOf('sync');
  // F1 — the tokens' and the pages' saves: the sync RECORDED before the rename
  const RW = require(path.join(REPO, WD)), RP = require(path.join(REPO, PP));
  const fw = (() => { const d = dirOf('f1w'), F = path.join(d, 'mount-tokens.json'), t = mkT(RW, d, []), rec = recordOrder(F); try { t.mint({ name: 'a link', root: share(d), mode: 'ro' }); } finally { rec.restore(); } return rec.seq.join(' '); })();
  const fp = await (async () => { const d = dirOf('f1p'), F = path.join(d, 'published-pages.json'), src = path.join(d, 'a.html'); fs.writeFileSync(src, '<!doctype html><title>a</title>'); const p = RP.create({ dataDir: d, log: () => { } }), rec = recordOrder(F); try { await p.publish({ srcPath: src, name: 'A' }); } finally { rec.restore(); } return rec.seq.join(' '); })();
  ok(syncFirst(fw.split(' ')) && syncFirst(fp.split(' ')), `F1 THE ORDER, RECORDED: the tokens' save «${fw}», the list's save «${fp}» — each temp synced BEFORE its rename`, { fw, fp });
  // its red: the shared door with its sync moved after the rename — the same record reads it
  const FCSRC = srcOf('src/fd-close.js');
  const SYNC_LINE = "    if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!syncUnsupportedLands(e, where, say)) throw e; /* THE one cadence (主开发 r4675): said through the once-door, once a site */ } }";
  const RENAME_LINE = "  try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { /* gone already */ } throw e; }";
  const LATE = asModule('src/fd-close.js', anchored(anchored(FCSRC, SYNC_LINE, '    ' + MARK('F1'), 'no sync before'), RENAME_LINE, "  try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { /* gone already */ } throw e; }\n  { const fd2 = fs.openSync(final, 'r+'); try { fs.fsyncSync(fd2); } finally { fs.closeSync(fd2); } }", 'the sync after the rename'));
  PLANTS.clear();
  const fx = (() => { const d = dirOf('f1x'), F = path.join(d, 'x.json'), rec = recordOrder(F); try { LATE.renameSynced(F + '.tmp', F, '{}', { where: 'a red', say: () => { } }); } finally { rec.restore(); } return rec.seq; })();
  redIf((PLANTS.get('F1') || 0) > 0, `the copy's door ran ${PLANTS.get('F1') || 0} time(s)`, !syncFirst(fx), `F1 RED CONTROL (the door with its sync after the rename): the record reads «${fx.join(' ')}» — not synced before its rename`, fx);

  // F2 — A TEMP LEFT BY AN EARLIER CRASH keeps its old mode unless the door sets it: the tokens' store stays 0600
  const CHMOD_LINE = "    if (mode !== undefined) { try { fs.fchmodSync(fd, mode); } catch (e) { if (!modeRefusedLands(e, where, say)) throw e; } }";
  const leftover = (M) => { const d = dirOf('f2'), F = path.join(d, 'mount-tokens.json'); fs.writeFileSync(F + '.tmp', 'left by a crash', { mode: 0o644 }); fs.chmodSync(F + '.tmp', 0o644); const t = mkT(M, d, []); t.mint({ name: 'a link', root: share(d), mode: 'ro' }); return { mode: (modeOf(F) || 0).toString(8), temps: temps(d, 'mount-tokens.json').length }; };
  const f2 = leftover(RW);
  ok(f2.mode === '600' && f2.temps === 0, `F2 A LEFTOVER TEMP at 0644: the tokens' store lands 0600 (${f2.mode}) — its mode set on the descriptor before a byte`, f2);
  PLANTS.clear();
  globalThis.__hsNoChmod = asModule('src/fd-close.js', anchored(FCSRC, CHMOD_LINE, '    ' + MARK('F2'), 'the door without its chmod'));
  const f2x = leftover(copyOf(WD, [["const FC = require('./fd-close.js');", 'const FC = globalThis.__hsNoChmod;']], 'the tokens over the door without its chmod'));
  redIf((PLANTS.get('F2') || 0) > 0, `the copy's door ran ${PLANTS.get('F2') || 0} time(s)`, f2x.mode === '644', `F2 RED CONTROL (the door without its chmod): the leftover temp's 0644 carried onto the tokens' store (${f2x.mode})`, f2x);

  // F6 (主开发 r6600) — A REFUSED MODE CHANGE NEVER FAILS A SAVE: a file system that refuses the temp's mode change (EPERM) — the mint lands,
  // said once over two; RED: the door with the bare mode change (1d564c381's form) — the save thrown
  const refusedMode = (M) => {
    const d = dirOf('f6'), F = path.join(d, 'mount-tokens.json'), lines = [], t = mkT(M, d, lines), root = share(d);
    const o = fs.openSync, c = fs.fchmodSync, fds = new Set();
    fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(F + '.') && p.includes('tmp')) fds.add(fd); return fd; };
    fs.fchmodSync = function (fd, ...a) { if (fds.has(fd)) throw Object.assign(new Error('a placed EPERM at the mode change'), { code: 'EPERM' }); return c.call(this, fd, ...a); };
    const got = [], warned = [], cw = console.warn; let threw = null;
    console.warn = (...a) => { warned.push(a.map(String).join(' ')); };
    try { for (const n of ['one', 'two']) { try { got.push(t.mint({ name: n, root, mode: 'ro' })); } catch (e) { threw = e.code || e.message; } } } finally { fs.openSync = o; fs.fchmodSync = c; console.warn = cw; }
    const again = mkT(RW, d, []);
    return { threw, landed: got.filter((g) => !!again.resolve(g.raw)).length, said: warned.filter((l) => /the mode change was refused \(EPERM\)/.test(l)).length, sink: lines.filter((l) => /mode change/.test(l)).length };   // r6603: on its own line, never the store's sink
  };
  const f6 = refusedMode(RW);
  ok(f6.threw === null && f6.landed === 2 && f6.said === 1 && f6.sink === 0, `F6 A REFUSED MODE CHANGE (EPERM): both mints land (${f6.landed}), said once on its own line (${f6.said}; the store's sink untouched: ${f6.sink}), nothing thrown`, f6);
  PLANTS.clear();
  globalThis.__hsModeStrict = asModule('src/fd-close.js', anchored(FCSRC, CHMOD_LINE, '    ' + MARK('F6') + 'if (mode !== undefined) fs.fchmodSync(fd, mode);', 'the bare mode change'));
  const f6x = refusedMode(copyOf(WD, [["const FC = require('./fd-close.js');", 'const FC = globalThis.__hsModeStrict;']], 'the tokens over the bare mode change'));
  redIf((PLANTS.get('F6') || 0) > 0, `the copy's door ran ${PLANTS.get('F6') || 0} time(s)`, f6x.threw === 'EPERM' && f6x.landed === 0, `F6 RED CONTROL (the door's bare mode change, 1d564c381): a refused mode change fails the save (${f6x.threw}, ${f6x.landed} landed)`, f6x);

  // F3 — THE LAST-USED MARK: off the loop, saved under constant use, a failed save said once and never thrown, and never over a newer save
  const FHP = await (async () => { const d = dirOf('fhp'), f = path.join(d, 'x'); fs.writeFileSync(f, 'x'); const h = await fs.promises.open(f, 'r'); const proto = Object.getPrototypeOf(h); await h.close(); return proto; })();
  /** the mark temp's FileHandle sync: counted, answered `code`, or HELD until released */
  // `holds` (r8857): the n-th sync of the mark's temp HELD that many ms, or until the promise a function gives — a slow storage PLACED in a
  // leg's window, never made by load. THE HANDLE ITSELF is followed, never its number (主开发 r15603): the number of a closed temp is given
  // to the next file opened, and an earlier leg's store saves its own mark 5 s after its use — on a loaded machine inside a later leg, where
  // it was counted, held and refused in this store's place (`byNumber`: that form, kept for its proof)
  const placeMark = (file, code, hold = null, holds = null, byNumber = false) => {
    const po = fs.promises.open, ps = FHP.sync, fs0 = fs.fsyncSync, mine = new Set(), asked = [], numbers = []; let loopSyncs = 0;
    fs.promises.open = async function (p, ...a) { const h = await po.call(this, p, ...a); if (String(p).endsWith('.tmp-mark')) numbers.push(h.fd); if (String(p) === file + '.tmp-mark') mine.add(byNumber ? h.fd : h); return h; };
    FHP.sync = async function (...a) { if (mine.has(byNumber ? this.fd : this)) { const n = asked.length, h = holds && holds[n]; asked.push(this.fd); if (hold) await hold; if (typeof h === 'function') await h(); else if (h > 0) await sleep(h); if (code) throw Object.assign(new Error(`a placed ${code} at the sync`), { code }); } return ps.call(this, ...a); };
    fs.fsyncSync = function (...a) { loopSyncs++; return fs0.call(this, ...a); };
    return { asked, numbers, loopSyncs: () => loopSyncs, restore: () => { fs.promises.open = po; FHP.sync = ps; fs.fsyncSync = fs0; } };
  };
  { // F3a — off the loop: a use's mark lands through its own temp, its sync on the FileHandle, no synchronous sync
    const d = dirOf('f3a'), F = path.join(d, 'mount-tokens.json'), t = mkT(RW, d, [], { markQuietMs: 20, markMaxMs: 100 });
    const one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const pm = placeMark(F, null); let used = null;
    try { t.resolve(one.raw); await sleep(60); for (let i = 0; i < 50 && t._markP; i++) await sleep(10); used = (JSON.parse(bytes(F)).tokens[0] || {}).lastUsedAt; } finally { pm.restore(); }
    ok(Number.isFinite(used) && pm.asked.length === 1 && pm.loopSyncs() === 0 && temps(d, 'mount-tokens.json').length === 0, `F3a THE MARK OFF THE LOOP: a use's last-used mark lands (${used ? 'on disk' : 'missing'}), synced on its own temp's handle (${pm.asked.length}), no synchronous sync on the loop (${pm.loopSyncs()})`, { used, asked: pm.asked.length, loop: pm.loopSyncs() });
  }
  /** the mark's save SETTLED: none in flight and none armed (a save the product arms again after a use met a running one, r8857), bounded */
  const markSettled = async (t, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!t._markP && !t._saveTimer) return true; await sleep(5); } return false; };
  const markOn = (F) => { try { return Number.isFinite((JSON.parse(bytes(F)).tokens[0] || {}).lastUsedAt); } catch { return false; } };
  // F3b — CONSTANT USE: a use every 10 ms, a quiet of 50 ms and a longest wait of 100 ms. THE FACT (r8857): the uses GO ON until the mark
  // lands (bounded) — the mark landing while the link is still used is the law; the save's own sync decides when, never the leg's clock
  // (the leg read only a fixed 30 uses: a sync slower than the ~200 ms left, on a loaded runner, landed after them — 2.369.433's master run)
  const steady = async (M, { holds = null, boundMs = 5000 } = {}) => {
    const d = dirOf('f3b'), F = path.join(d, 'mount-tokens.json'), t = mkT(M, d, [], { markQuietMs: 50, markMaxMs: 100 });
    const one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const pm = holds ? placeMark(F, null, null, holds) : null; let seen = false, uses = 0; const t0 = Date.now();
    try { while (!seen && Date.now() - t0 < boundMs) { t.resolve(one.raw); uses++; await sleep(10); seen = markOn(F); } await markSettled(t); } finally { if (pm) pm.restore(); }
    return { seenWhileUsed: seen, uses, ms: Date.now() - t0 };
  };
  /** F3b's form before r8857: a fixed 30 uses, the mark looked for only while they last — kept for its proof under a held save */
  const steadyFixed = async (M, { holds = null } = {}) => {
    const d = dirOf('f3b0'), F = path.join(d, 'mount-tokens.json'), t = mkT(M, d, [], { markQuietMs: 50, markMaxMs: 100 });
    const one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const pm = holds ? placeMark(F, null, null, holds) : null; let seen = false;
    try { for (let i = 0; i < 30; i++) { t.resolve(one.raw); await sleep(10); if (!seen) seen = markOn(F); } await markSettled(t); } finally { if (pm) pm.restore(); }
    return { seenWhileUsed: seen };
  };
  const f3b = await steady(RW);
  ok(f3b.seenWhileUsed, 'F3b CONSTANT USE: the mark lands while the link is still used (its longest wait), never only after the uses stop', f3b);
  // r8857: THE LEG's OWN WINDOW, PLACED — the mark's first sync held 1 s (a slow storage, never load): the old fixed-30-uses leg reads red,
  // the leg on its fact green (the uses still going when the held save lands)
  const f3bOld = await steadyFixed(RW, { holds: [1000] }), f3bNew = await steady(RW, { holds: [1000] });
  ok(!f3bOld.seenWhileUsed && f3bNew.seenWhileUsed && f3bNew.ms >= 1000, `F3b UNDER A HELD SAVE (its first sync 1 s): the old leg (a fixed 30 uses) reads red (${f3bOld.seenWhileUsed}), the leg on its fact green — the mark landed after ${f3bNew.uses} uses, the link still used (${f3bNew.ms} ms)`, { f3bOld, f3bNew });
  PLANTS.clear();
  const f3bx = await steady(copyOf(WD, [["    this._saveTimer = setTimeout(() => { this._saveTimer = null; this._saveMark(); }, Math.max(0, Math.min(this._markQuietMs, this._markSince + this._markMaxMs - now)));", "    " + MARK('F3b') + "this._saveTimer = setTimeout(() => { this._saveTimer = null; this._saveMark(); }, this._markQuietMs);"]], 'the release debounce'), { boundMs: 800 });   // its copy never saves under constant use: 800 ms of uses (8 × the longest wait) say it
  redIf((PLANTS.get('F3b') || 0) > 0, `the copy's debounce ran ${PLANTS.get('F3b') || 0} time(s)`, !f3bx.seenWhileUsed, 'F3b RED CONTROL (the release\'s pure debounce): under constant use the mark is never saved', f3bx);
  // F3c — a failed mark save: said once over two failures, never thrown out of the timer, the file as it was, no temp left. THE FACT (r8857):
  // the leg reads once the save has SETTLED (none in flight, none armed — a use that met a running save arms one more, the product's own,
  // which removes its own temp before it settles), never after a fixed 20 ms (2.369.433's master run: that third save was still between its
  // open and its unlink). `heldThird`: that third save PLACED — the second save's sync is held until the use's own timer has met it (so the
  // product owes a third), the third's until the leg has READ inside it: facts of the hold, never a count of ms (主开发 r15603: a fixed 20 ms
  // read past the save at a load of 24)
  const factCome = async (is, ms = 5000) => { const t0 = Date.now(); while (!is()) { if (Date.now() - t0 >= ms) return false; await sleep(2); } return true; };
  const failedTwice = async ({ heldThird = false } = {}) => {
    const d = dirOf('f3c'), lines = [], F = path.join(d, 'mount-tokens.json'), t = mkT(RW, d, lines, { markQuietMs: 10, markMaxMs: 50 });
    const one = t.mint({ name: 'a link', root: share(d), mode: 'ro' }); const before = bytes(F);
    const read = () => ({ inFlight: !!t._markP, kept: bytes(F) === before, temp: fs.existsSync(F + '.tmp-mark') });
    let unhandled = 0; const onU = () => { unhandled++; }; process.on('unhandledRejection', onU);
    let letGo = null, met = null, reached = false, inside = null, settled = null, after = null; const gate = new Promise((r) => { letGo = r; }), landed = [];
    const pm = placeMark(F, 'EIO', null, heldThird ? [0, async () => { met = await factCome(() => t._markAgain); }, () => { reached = true; return gate; }] : null);
    try {
      for (let k = 0; k < 2; k++) { t.resolve(one.raw); landed.push(await t._saveMark()); }
      const done = markSettled(t).then((v) => { settled = v; });
      if (heldThird) { await factCome(() => reached); inside = { ...read(), settled }; letGo(); }
      await done; after = read();
    } finally { letGo(); pm.restore(); process.off('unhandledRejection', onU); }
    const said = lines.filter((l) => /last-used marks could not be written to mount-tokens\.json \(EIO\)/.test(l)).length;
    return { landed, said, unhandled, settled, after, met, reached, inside, syncs: pm.asked.length };
  };
  const cleanRead = (x) => !!(x && x.kept && !x.temp && !x.inFlight);
  {
    const r = await failedTwice();
    ok(r.landed.join() === 'false,false' && r.said === 1 && r.unhandled === 0 && r.settled === true && cleanRead(r.after), `F3c A FAILED MARK SAVE (EIO twice): said once (${r.said}), never thrown (${r.unhandled} unhandled), the file as it was, no temp left — read once its save settled`, r);
    // THE LEG's OWN WINDOW, PLACED: a read that does not wait for the save's end falls INSIDE the product's third save — red; the leg on
    // its fact waits it out — green, in the same scene
    const h = await failedTwice({ heldThird: true });
    ok(h.met === true && h.reached && h.syncs === 3, `F3c UNDER A HELD THIRD SAVE: the use's own timer met the second save and the product made a third, held at its sync (${h.syncs} syncs of this store's mark)`, h);
    ok(!!h.inside && !cleanRead(h.inside) && h.inside.inFlight && h.inside.temp && h.inside.settled === null, `F3c RED CONTROL (a read that waits for nothing, r8857's old leg): inside the held save it reads the save in flight (${h.inside && h.inside.inFlight}) and its temp there (${h.inside && h.inside.temp}); the leg's own wait has not ended`, h.inside);
    ok(h.settled === true && cleanRead(h.after) && h.said === 1 && h.landed.join() === 'false,false' && h.unhandled === 0, `F3c …and the leg on its fact, in the same scene: read once the save settled — the file as it was, no temp, said once (${h.said})`, h);
  }
  { // the rig's own law (r15603): ANOTHER store's mark, saved after this one's temp was closed, is neither counted nor refused in its place
    const twoStores = async (byNumber) => {
      const mk = (n) => { const d = dirOf(n), t = mkT(RW, d, [], { markQuietMs: 60000 }); return { F: path.join(d, 'mount-tokens.json'), t, raw: t.mint({ name: 'a link', root: share(d), mode: 'ro' }).raw }; };
      const a = mk('f3n'), b = mk('f3n'), pm = placeMark(a.F, 'EIO', null, null, byNumber), landed = [];
      try { for (const x of [a, b]) { x.t.resolve(x.raw); clearTimeout(x.t._saveTimer); x.t._saveTimer = null; landed.push(await x.t._saveMark()); } } finally { pm.restore(); }
      return { landed, asked: pm.asked.length, reused: pm.numbers.length === 2 && pm.numbers[0] === pm.numbers[1] };
    };
    const own = await twoStores(false), num = await twoStores(true);
    ok(own.asked === 1 && own.landed.join() === 'false,true', `F3c THE RIG FOLLOWS ITS OWN TEMP: this store's save is refused, another store's lands (${own.landed.join()}), one sync counted (${own.asked}; the file number given again: ${own.reused})`, own);
    redIf(num.reused, 'the file number was given again', num.asked === 2 && num.landed.join() === 'false,false', `F3c RED CONTROL (the rig that follows a file NUMBER): the other store's save is counted (${num.asked}) and refused in its place (${num.landed.join()})`, num);
  }
  const race = async (M) => { // F3d — a person's revoke lands while the mark's write is held: the older snapshot never goes over it
    const d = dirOf('f3d'), F = path.join(d, 'mount-tokens.json'), t = mkT(M, d, [], { markQuietMs: 10, markMaxMs: 50 });
    const root = share(d), keep = t.mint({ name: 'kept', root, mode: 'ro' }), gone = t.mint({ name: 'revoked', root, mode: 'ro' });
    let release; const hold = new Promise((r) => { release = r; });
    const pm = placeMark(F, null, hold); let p;
    try { t.resolve(keep.raw); p = t._saveMark(); await sleep(20); t.revoke(gone.rec.id); release(); await p; clearTimeout(t._saveTimer); t._markAgain = false; } finally { pm.restore(); }
    const names = (JSON.parse(bytes(F)).tokens || []).map((x) => x.name);
    return { held: pm.asked.length, names };
  };
  const f3d = await race(RW);
  ok(f3d.held === 1 && f3d.names.join() === 'kept', `F3d A REVOKE DURING THE MARK's WRITE: the disk keeps the revoke (${f3d.names.join() || 'none'}) — the mark's older snapshot is not renamed over it`, f3d);
  PLANTS.clear();
  const f3dx = await race(copyOf(WD, [["      if (!failed && this._gen === gen && this._hold.writable(", "      " + MARK('F3d') + "if (!failed && this._hold.writable("]], 'the mark without its generation check'));
  redIf((PLANTS.get('F3d') || 0) > 0, `the copy's mark ran ${PLANTS.get('F3d') || 0} time(s)`, f3dx.names.includes('revoked'), 'F3d RED CONTROL (the mark without its generation check): its older snapshot goes over the revoke — the revoked link is back on disk', f3dx);

  // F4 — THE BOOT's SWEEP: many revokes, ONE save; a failed save revokes none
  { const d = dirOf('f4'), F = path.join(d, 'mount-tokens.json'), lines = [], t = mkT(RW, d, lines), root = share(d);
    const a = t.mint({ name: 'o1', root, mode: 'ro', kind: 'reverse-mount', owner: 'h' }), b = t.mint({ name: 'o2', root, mode: 'ro', kind: 'reverse-mount', owner: 'h' }), c = t.mint({ name: 'o3', root, mode: 'ro', kind: 'reverse-mount', owner: 'h' });
    const before = bytes(F); let threw = null;
    under(F, 'EIO', () => { try { t.revokeMany([a.rec.id, b.rec.id]); } catch (e) { threw = e.code; } });
    const afterFail = t.list().length, kept = bytes(F) === before;
    const u = under(F, null, () => t.revokeMany([a.rec.id, b.rec.id, c.rec.id]));
    const again = mkT(RW, d, []);
    const mmSrc = srcOf('src/machine-mounts.js');
    ok(threw === 'EIO' && afterFail === 3 && kept && u.r === 3 && u.asked === 1 && again.list().length === 0 && /this\.mountTokens\.revokeMany\(orphans\)/.test(mmSrc) && !/this\.mountTokens\.revoke\?\.\(t\.id\)/.test(mmSrc),
      `F4 THE SWEEP's ONE SAVE: three orphans revoked by one synced write (${u.asked}); a failed save puts all back (${afterFail} listed, the file as it was); the boot's sweep calls revokeMany`, { threw, afterFail, kept, n: u.r, asked: u.asked }); }

  // F5 — A PERSON's PUBLISH OR TAKE-DOWN WHOSE LIST WRITE FAILED: answered by name, memory put back (the page not listed / still listed)
  const pages = async (M) => {
    const d = dirOf('f5'), F = path.join(d, 'published-pages.json'), src = path.join(d, 'p.html'); fs.writeFileSync(src, '<!doctype html><title>p</title>');
    const p = M.create({ dataDir: d, log: () => { } }), first = await p.publish({ srcPath: src, name: 'First' });
    const src2 = path.join(d, 'q.html'); fs.writeFileSync(src2, '<!doctype html><title>q</title>');
    const pub2 = (await underAsync(F, 'EIO', () => p.publish({ srcPath: src2, name: 'Second' }))).r;
    const gone = under(F, 'EIO', () => p.remove(first.page.id)).r;
    return { pubErr: pub2 && pub2.error || null, listed: p.list().map((x) => x.name).sort().join(), goneErr: gone && gone.error || null };
  };
  const f5 = await pages(RP);
  ok(/published pages list could not be written \(EIO\) — the page is not published/.test(f5.pubErr || '') && /could not be written \(EIO\) — the page is still published/.test(f5.goneErr || '') && f5.listed === 'First',
    `F5 A FAILED LIST WRITE ANSWERED: a publish «${f5.pubErr}», a take-down «${f5.goneErr}»; memory as the disk has it (${f5.listed})`, f5);
  PLANTS.clear();
  const f5x = await pages(copyOf(PP, [["    { const failed = save(); if (failed) { if (added) store.pages.splice(store.pages.indexOf(rec), 1); else putFields(rec, was); await afterList(failed, added, landed); return listFailed(failed, added ? 'the page is not published' : landed.twin ? 'nothing was changed' : 'its listing is unchanged (its new content is already in place)'); } }   // r6600: memory put back FIRST, then the file it landed removed\n    notify(pub(rec), { replaced });\n    await afterList(null, added, landed);   // r6600: the other-kind twin goes only now, once the list landed\n    if (!store.pages.some((p) => p.id === rec.id)) { await fs.promises.unlink(landed.file).catch(() => { }); return { error: 'the page was taken down while it was being published — not published' }; }   // a take-down during the twin's removal stays down: read AFTER the last await (r4675 / w7e5c5694's shoulds)\n    return { page: { ...pub(rec, req), replaced } };\n  }\n\n  // THE PAGE's LANDING", "    " + MARK('F5') + "save();\n    notify(pub(rec), { replaced });\n    return { page: { ...pub(rec, req), replaced } };\n  }\n\n  // THE PAGE's LANDING"]], 'the release publish'));
  redIf((PLANTS.get('F5') || 0) > 0, `the copy's release publish ran ${PLANTS.get('F5') || 0} time(s)`, !f5x.pubErr && f5x.listed === 'First,Second', 'F5 RED CONTROL (the release\'s publish): answered «published» and the page kept in memory though the list was not written', f5x);

  // ── G — THE PAGES' SMALL UNIT (主开发 r6600 / r6603, the train after 2.369.427) ─────────────────────────────────────────────────────
  console.log('G the pages\' small unit (r6600 / r6603)');
  const pagesOf = (d) => { try { return fs.readdirSync(path.join(d, 'published-pages')).filter((n) => !n.includes('.tmp')).sort(); } catch { return []; } };
  // G1 — a FIRST publish whose list write fails: answered with a write-failed status, the page file it landed removed, memory without it
  const firstFails = async (M) => {
    const d = dirOf('g1'), F = path.join(d, 'published-pages.json'), src = path.join(d, 'g.html'); fs.writeFileSync(src, '<!doctype html><title>g</title>');
    const p = M.create({ dataDir: d, log: () => { } });
    const r = (await underAsync(F, 'EIO', () => p.publish({ srcPath: src, name: 'G' }))).r;
    return { status: r && r.status, code: r && r.code, files: pagesOf(d), listed: p.list().length };
  };
  const g1 = await firstFails(RP);
  ok(g1.status === 500 && g1.code === 'list_write_failed' && g1.files.length === 0 && g1.listed === 0, `G1 A FIRST PUBLISH WHOSE LIST WRITE FAILS: answered ${g1.status} (${g1.code}), the page file it landed removed (${g1.files.length} left), nothing listed`, g1);
  PLANTS.clear();
  const g1x = await firstFails(copyOf(PP, [["    if (failed) { if (added || landed.twin) await fs.promises.unlink(landed.file).catch(() => { }); return; }", "    if (failed) { " + MARK('G1') + "return; }"]], 'the landed file kept'));
  redIf((PLANTS.get('G1') || 0) > 0, `the copy's after-list ran ${PLANTS.get('G1') || 0} time(s)`, g1x.files.length === 1, `G1 RED CONTROL (the landed file kept): an orphan page file on disk (${g1x.files.join() || 'none'})`, g1x);
  // G2 — a RE-PUBLISH THAT FLIPS THE KIND (html → binary): its list write fails ⇒ the old kind is put back onto its file, STILL THERE, the
  // new-kind file removed; its list write lands ⇒ the other-kind twin removed only then
  const flip = async (M, code) => {
    const d = dirOf('g2'), F = path.join(d, 'published-pages.json'), p = M.create({ dataDir: d, log: () => { } });
    const one = await p.publishContent({ html: Buffer.from('<!doctype html><title>k</title>'), name: 'K', srcKey: 'local:/k' });
    const id = one && one.page && one.page.id;
    const r = (await underAsync(F, code, () => p.publishContent({ html: Buffer.from([1, 2, 3, 4]), name: 'K', srcKey: 'local:/k', mediaType: 'application/octet-stream' }))).r;
    const row = p.list().find((x) => x.id === id) || {};
    return { id, status: r && r.status, err: r && r.error || null, kind: row.mediaType || 'html', files: pagesOf(d) };
  };
  const g2 = await flip(RP, 'EIO'), g2ok = await flip(RP, null);
  ok(g2.status === 500 && /nothing was changed/.test(g2.err || '') && g2.kind === 'html' && g2.files.join() === `${g2.id}.html`, `G2 A KIND FLIP WHOSE LIST WRITE FAILS: the old kind put back onto its file, still there (${g2.files.join()}), the new-kind file removed; answered «nothing was changed»`, g2);
  ok(!g2ok.err && g2ok.kind !== 'html' && g2ok.files.join() === `${g2ok.id}.bin`, `G2 A KIND FLIP THAT LANDS: the other-kind twin removed only once the list landed (${g2ok.files.join()})`, g2ok);
  PLANTS.clear();
  const g2x = await flip(copyOf(PP, [["      if (prevExt !== ext) twin = path.join(pagesDir, draft.id + prevExt);", "      if (prevExt !== ext) { " + MARK('G2') + "await fs.promises.unlink(path.join(pagesDir, draft.id + prevExt)).catch(() => { }); }"]], 'the twin removed before the record'), 'EIO');
  redIf((PLANTS.get('G2') || 0) > 0, `the copy's early removal ran ${PLANTS.get('G2') || 0} time(s)`, g2x.kind === 'html' && !g2x.files.includes(`${g2x.id}.html`), `G2 RED CONTROL (b5fb02015's order: the twin removed before the record): the old kind put back onto a file that is GONE (${g2x.files.join() || 'none'})`, g2x);
  // G3 — a failed RENAME or FLAG: answered 500 (list_write_failed), the row's name and visibility as the disk has them
  const flags = async (M) => {
    const d = dirOf('g3'), F = path.join(d, 'published-pages.json'), src = path.join(d, 'f.html'); fs.writeFileSync(src, '<!doctype html><title>f</title>');
    const p = M.create({ dataDir: d, log: () => { } }), one = await p.publish({ srcPath: src, name: 'Before' });
    const r = under(F, 'EIO', () => p.setFlags(one.page.id, { name: 'After', makePublic: true })).r;
    const row = p.list().find((x) => x.id === one.page.id) || {};
    return { status: r && r.status, code: r && r.code, name: row.name, pub: !!row.public };
  };
  const g3 = await flags(RP);
  ok(g3.status === 500 && g3.code === 'list_write_failed' && g3.name === 'Before' && g3.pub === false, `G3 A FAILED RENAME AND FLAG: answered ${g3.status} (${g3.code}); the name and visibility as the disk has them («${g3.name}», public ${g3.pub})`, g3);
  PLANTS.clear();
  const g3x = await flags(copyOf(PP, [["    { const failed = save(); if (failed) { putFields(rec, was); return listFailed(failed, 'its name and visibility are unchanged'); } }", "    " + MARK('G3') + "save();"]], 'the flags without their put-back'));
  redIf((PLANTS.get('G3') || 0) > 0, `the copy's flags ran ${PLANTS.get('G3') || 0} time(s)`, g3x.name === 'After' && !g3x.status, 'G3 RED CONTROL (the flags without their put-back): answered as done, memory renamed though the disk was not', g3x);
  // G4 — THE ROUTES answer a write-failed status, never «no such page»: the owner's flags / take-down / publish, the agent's take-down /
  // visibility / publish (by their text: each honours the answer's own status)
  { const pp = srcOf(PP), ar = srcOf('src/agent-routes.js');
    const n404 = (t) => (t.match(/if \(r\.error\) return res\.status\(r\.status \|\| 404\)\.json\(r\);/g) || []).length, n400 = (t) => (t.match(/if \(r\.error\) return res\.status\(r\.status \|\| 400\)\.json\(r\);/g) || []).length;
    const old = (t) => (t.match(/res\.status\(r\.status === 503 \? 503 : (404|400)\)/g) || []).length;
    ok(n404(pp) === 2 && n400(pp) === 1 && n404(ar) === 2 && n400(ar) === 1 && old(pp) === 0 && old(ar) === 0, `G4 THE ROUTES: the two owner routes and the two agent routes honour the answer's status (a held list 503, a failed write 500), the two publishes too — none maps a failed write to «no such page» (${n404(pp)}+${n404(ar)} / ${n400(pp)}+${n400(ar)})`); }
  // G5 — THE ASYNCHRONOUS DOOR's MODE: a leftover temp at 0644 lands 0600; a refused mode change (EPERM at the handle) lands, said once on
  // its own line; RED: the door's bare chmod (the save thrown)
  const FHC = FHP.chmod;
  const asyncMode = async (FCm, refuse) => {
    const d = dirOf('g5'), F = path.join(d, 'x.json'); fs.writeFileSync(F + '.tmp', 'left', { mode: 0o644 }); fs.chmodSync(F + '.tmp', 0o644);
    const warned = [], cw = console.warn; console.warn = (...a) => { warned.push(a.map(String).join(' ')); };
    if (refuse) FHP.chmod = async function () { throw Object.assign(new Error('a placed EPERM at the mode change'), { code: 'EPERM' }); };
    let threw = null;
    try { for (let k = 0; k < 2; k++) { try { await FCm.renameSyncedAsync(F + '.tmp', F, `{"k":${k}}`, { mode: 0o600, where: 'g5 the async door', say: () => { } }); } catch (e) { threw = e.code || e.message; } } } finally { FHP.chmod = FHC; console.warn = cw; }
    return { threw, mode: (modeOf(F) || 0).toString(8), body: bytes(F), said: warned.filter((l) => /g5 the async door: the mode change was refused \(EPERM\)/.test(l)).length };
  };
  const FCR = require(path.join(REPO, 'src/fd-close.js'));
  const q5 = await quiesceMarks();   // r11194: no other store's mark save inside G5's placed EPERM (it would spend the marks' said-once line)
  const g5a = await asyncMode(FCR, false), g5b = await asyncMode(FCR, true);
  ok(g5a.mode === '600' && g5a.threw === null && g5b.threw === null && g5b.body === '{"k":1}' && g5b.said === 1, `G5 THE ASYNCHRONOUS DOOR: a leftover temp at 0644 lands ${g5a.mode}; a refused mode change lands (${g5b.body}), said once (${g5b.said})`, { g5a, g5b });
  PLANTS.clear();
  const BARE_A = "    if (mode !== undefined) { try { await step(fh.chmod(mode)); } catch (e) { if (!modeRefusedLands(e, where, say)) throw e; } }";
  const g5x = await asyncMode(asModule('src/fd-close.js', anchored(FCSRC, BARE_A, '    ' + MARK('G5') + 'if (mode !== undefined) await step(fh.chmod(mode));', 'the async door\'s bare chmod')), true);
  redIf((PLANTS.get('G5') || 0) > 0, `the copy's door ran ${PLANTS.get('G5') || 0} time(s)`, g5x.threw === 'EPERM', `G5 RED CONTROL (the asynchronous door's bare chmod): a refused mode change fails the save (${g5x.threw})`, g5x);
  // G6 — THE MARK's OWN MODE: a refused mode change at the mark's handle — the mark lands, said once, never thrown
  { const q6 = await quiesceMarks();   // r11194: the leg counts the marks' ONE said line of this process — no other store's save may spend it first
    const d = dirOf('g6'), F = path.join(d, 'mount-tokens.json'), t = mkT(RW, d, [], { markQuietMs: 10, markMaxMs: 50 }), one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const warned = [], cw = console.warn; console.warn = (...a) => { warned.push(a.map(String).join(' ')); };
    FHP.chmod = async function () { throw Object.assign(new Error('a placed EPERM at the mode change'), { code: 'EPERM' }); };
    const landed = []; let unhandled = 0; const onU = () => { unhandled++; }; process.on('unhandledRejection', onU);
    try { for (let k = 0; k < 2; k++) { t.resolve(one.raw); landed.push(await t._saveMark()); } clearTimeout(t._saveTimer); t._markAgain = false; } finally { FHP.chmod = FHC; console.warn = cw; process.off('unhandledRejection', onU); }
    const said = warned.filter((l) => /last-used marks \(mount-tokens\.json\): the mode change was refused \(EPERM\)/.test(l)).length;
    ok(q5.settled && q6.settled && landed.join() === 'true,true' && said === 1 && unhandled === 0, `G6 THE MARK's OWN MODE: a refused mode change — both marks land (${landed.join()}), said once (${said}), nothing thrown (the other stores' mark saves quieted before G5 and G6: ${q5.quieted} and ${q6.quieted} armed)`, { landed, said, unhandled, q5, q6 }); }
  // G7 — REDS FOR TWO LEGS THAT HAD NONE: F3c's said-once (a copy that says every failure) and F4's one save (a copy that saves an id a time)
  { PLANTS.clear();
    const SAY_ONCE = "      if (failed) { const code = 'mark:' + ((failed && failed.code) || 'a write error'); if (!this._failSaid.has(code)) { this._failSaid.add(code); this._say(";
    const MS = copyOf(WD, [[SAY_ONCE, "      if (failed) { const code = 'mark:' + ((failed && failed.code) || 'a write error'); if (" + MARK('G7a').replace('; ', ' || ') + "true) { this._failSaid.add(code); this._say("]], 'the mark said every time');
    const d = dirOf('g7a'), F = path.join(d, 'mount-tokens.json'), lines = [], t = mkT(MS, d, lines, { markQuietMs: 10, markMaxMs: 50 }), one = t.mint({ name: 'a link', root: share(d), mode: 'ro' });
    const pm = placeMark(F, 'EIO');
    try { for (let k = 0; k < 2; k++) { t.resolve(one.raw); await t._saveMark(); } clearTimeout(t._saveTimer); t._markAgain = false; } finally { pm.restore(); }
    const said = lines.filter((l) => /last-used marks could not be written to mount-tokens\.json \(EIO\)/.test(l)).length;
    redIf((PLANTS.get('G7a') || 0) > 0, `the copy's said-once ran ${PLANTS.get('G7a') || 0} time(s)`, said === 2, `G7a RED CONTROL for F3c (the mark said at every failure): said ${said} times over two`, { said }); }
  { PLANTS.clear();
    const MANY = "    this._state.tokens = next;\n    try { this._save(); } catch (err) { this._state.tokens = was; throw err; }   // all put back\n";
    const MO = copyOf(WD, [[MANY, "    " + MARK('G7b') + "for (const id of want) { const keep = this._state.tokens; this._state.tokens = keep.filter((t) => t.id !== id); try { this._save(); } catch (err) { this._state.tokens = was; throw err; } }\n"]], 'a save an id');
    const d = dirOf('g7b'), F = path.join(d, 'mount-tokens.json'), t = mkT(MO, d, []), root = share(d);
    const ids = ['o1', 'o2', 'o3'].map((n) => t.mint({ name: n, root, mode: 'ro', kind: 'reverse-mount', owner: 'h' }).rec.id);
    const u = under(F, null, () => t.revokeMany(ids));
    redIf((PLANTS.get('G7b') || 0) > 0, `the copy's revokeMany ran ${PLANTS.get('G7b') || 0} time(s)`, u.asked === 3, `G7b RED CONTROL for F4 (a save an id): ${u.asked} synced writes for three orphans`, { asked: u.asked }); }
}

report();
