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
// Run: node scripts/test-hub-stores-synced.mjs
import './scratch.mjs';
import fs from 'node:fs';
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
const W_NEW = "    try { FC.renameSynced(this._file + '.tmp', this._file, JSON.stringify(this._state, null, 2), { mode: 0o600, where: 'the folder links (mount-tokens.json)', say: (l) => this._say(l) }); }";
const W_OLD = (m) => "    try { " + m + "const tmp = this._file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(this._state, null, 2), { mode: 0o600 }); fs.renameSync(tmp, this._file); }";
const P_NEW = "try { FC.renameSynced(storeFile + '.tmp', storeFile, JSON.stringify(store, null, 2), { where: 'the published pages list (published-pages.json)', say: (l) => log('[pages] ' + l) }); }";
const P_OLD = (m) => "try { " + m + "fs.writeFileSync(storeFile + '.tmp', JSON.stringify(store, null, 2)); fs.renameSync(storeFile + '.tmp', storeFile); }";
const T_NEW = "FC.renameSynced(stateFile + '.tmp', stateFile, JSON.stringify(state, null, 2), { where: 'the HTTPS record (tls/state.json)', say: (l) => log.warn?.(`[tls] ${l}`) });";
const T_OLD = (m) => m + "fs.writeFileSync(stateFile + '.tmp', JSON.stringify(state, null, 2)); fs.renameSync(stateFile + '.tmp', stateFile);";

console.log('W mount-tokens.json — the synced replace; a failed write puts memory back');
{
  const share = (d) => { const s = path.join(d, 'share'); fs.mkdirSync(s, { recursive: true }); return s; };
  const mk = (M, d, lines) => new M.MountTokens({ dataDir: d, log: (l) => lines.push(String(l)) });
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

report();
