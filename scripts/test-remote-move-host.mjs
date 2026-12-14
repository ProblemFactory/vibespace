#!/usr/bin/env node
// test-remote-move-host — row B-6821 (lane bl-scratch, 主开发 r6081): A MOVE ON ONE REMOTE MACHINE GOES TO THAT MACHINE. The Files
// paste's Cut within one remote machine posts /api/file/move with `host` and no srcHost; the release's doMove read only srcHost and
// ran THIS machine's worker move on the remote's paths — where the same paths stood here it moved the hub machine's own files (with
// Overwrite it first removed this machine's standing folder). FAST: the real doMove, rename route and transfer op (handles on a copy
// of src/routes/files.js) and the REAL RemoteFs (standsAt, move, rename) whose one command road runs in a real `sh` here with HOME =
// the scene's remote home — the remote's tree stands at the REAL paths; THIS machine's worker is a stand-in pool over the SAME paths
// under its own folder, which records every call. Each leg has its RED: the release's line, or the guard cut, in a copy.
// Run: node scripts/test-remote-move-host.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('remote-move-host', REPO);
const ROOT = scratch('remote-move-host');
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', FILES = src(FILES_REL), RFS_REL = 'src/remote-fs.js', RFS = src(RFS_REL);
const HANDLES = '\nmodule.exports.__doMove = doMove; module.exports.__startTransferOp = startTransferOp; module.exports.__ops = transferOps;   // the suite\'s own handles (this copy only)\n';
const load = (text, tag) => { const r = require(MC.write(FILES_REL, text + HANDLES, tag)); const route = (p) => r.stack.find((l) => l.route && l.route.path === p && l.route.methods.post).route.stack[0].handle; return { move: r.__doMove, op: r.__startTransferOp, ops: r.__ops, rename: route('/api/rename'), moveRoute: route('/api/file/move') }; };
const LIVE = load(FILES, 'live');
// the release's routing line: doMove's `const R` (doCopy holds the same line — the span starts at doMove's own comment line before it)
const ROUTE = '  // machine\'s own files (and with Overwrite first removed its standing folder); else it failed and nothing moved there.\n  const R = rfs(req) || (srcHost ? { fs: remoteFsFor(req), host: srcHost } : null);';
const RELEASE = load(anchored(FILES, ROUTE, '  // (the release\'s routing)\n  const R = srcHost ? { fs: remoteFsFor(req), host: srcHost } : null;', 'the release\'s routing'), 'release');   // stale-pins: kept (the release's line, the RED)
// the release's rename road (one line), the machines' agreement cut, the transfer op's after-step reading srcHost alone
const RN0 = FILES.indexOf('  if (R) {\n    if (!req.body.oldPath'), RN1 = FILES.indexOf('    } catch (e) { return res.status(400).json(fsErrorBody(e)); }\n  }\n', RN0) + '    } catch (e) { return res.status(400).json(fsErrorBody(e)); }\n  }\n'.length;
// r6556 (B-32f1 follow, its fresh read's MUST): the unit's form — every second name of the same inode read as the item itself
const SIBLING0 = load(anchored(FILES, 'caseOnly ? { besides: from } : {}', '{ besides: from }', 'any same inode read as the item itself'), 'sibling0');
const CASE0 = load(anchored(FILES, 'caseOnly ? { besides: from } : {}', '{}', 'no exception for the item itself'), 'case0');
// 主开发 r6586 (1): the follow's form — a Windows agent's change of case alone answered «stands» at the item itself
const WINCASE0 = load(anchored(FILES, '        if (caseOnly && from !== to && (await R.fs.isWindowsAgent(R.host))) {', '        if (false) {', 'a Windows agent\'s case change said as «stands»'), 'wincase0');
const RENAME0 = load(anchored(FILES, FILES.slice(RN0, RN1), '  if (R) { try { return res.json(await R.fs.rename(R.host, remotePath(req.body.oldPath), remotePath(req.body.newPath))); } catch (e) { return res.status(400).json(fsErrorBody(e)); } }\n', 'the release\'s rename road'), 'rename0');   // stale-pins: kept (the release's text, the RED)
// the agreement cut (move) — and its cross-machine relay replaced by a recorder (299), so no relay child ever starts here
const AGREE0 = load(anchored(FILES, '  const op = req._transferOp || null;\n  if (machinesDisagree(req)) return res.status(400).json(MACHINES_DISAGREE);\n  if ((srcHost || destHost) && srcHost !== destHost) return crossHostTransfer(req, res, { move: true });', '  const op = req._transferOp || null;\n  if ((srcHost || destHost) && srcHost !== destHost) return res.status(299).json({ cross: true });   // the suite: the relay FROM this machine, recorded', 'the machines\' agreement cut (move)'), 'agree0');
const MOVE0 = load(anchored(anchored(FILES, "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the release\'s ssh move given back'), "    if (!req.body.src || !req.body.dest) return res.status(400).json({ error: 'src and dest required' });   // never `~` (the home) for a missing one\n    const to = remotePath(req.body.dest), name", "    const to = remotePath(req.body.dest), name", 'the move\'s missing-source guard cut'), 'move0');
const PULL0 = load(anchored(FILES, "!req.body?.srcHost && !(req.query?.host || req.body?.host)) { try { require('../machine-mounts.js').pullTouched", "!req.body?.srcHost) { try { require('../machine-mounts.js').pullTouched", 'the after-step reading srcHost alone'), 'pull0');   // stale-pins: kept (the release's text, the RED)
const { RemoteFs } = require(path.join(REPO, RFS_REL));
// the probe's two guards, each cut in a copy: quoted unlike the move (`~` read literally), a probe that failed read as «absent»
const RELM = load(anchored(FILES, "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the release\'s ssh move (one mv -n) given back — row B-420a\'s follow carried it'), 'relm');
const LITERAL = require(MC.write(RFS_REL, anchored(RFS, "const probe = `${dec('p', 1)}; ${atHome('p')}; ", "const probe = `${dec('p', 1)}; ", 'the probe reading its path unlike the move'), 'literal')).RemoteFs;   // B-3972 (ii-a): `~` read literally
const ABSENT = require(MC.write(RFS_REL, anchored(RFS, 'besides == null ? [p] : [p, besides]))).trim().split(', 'besides == null ? [p] : [p, besides])).catch(() => \'not-there\')).trim().split(', 'a failed probe read as absent'), 'absent')).RemoteFs;
const WINOPEN = require(MC.write(RFS_REL, anchored(RFS, 'stat /.test(String(e && e.message))) return false; throw e; } }', 'stat /.test(String(e && e.message))) return false; return false; } }', 'a Windows agent\'s failed stat read as absent'), 'winopen')).RemoteFs;
const touched = [];
require(path.join(REPO, 'src/machine-mounts.js')).registerPullDoor(() => ({ touched: (p) => touched.push(p) }));   // this machine's pull folders: every touch recorded
let seq = 0;
// one scene: the remote's tree under `home` at its REAL paths; THIS machine's own files at the SAME paths under `hub`
const scene = () => {
  const d = path.join(ROOT, `s-${++seq}`), home = path.join(d, 'home'), hub = path.join(d, 'hub');
  const put = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
  const onHub = (p) => path.join(hub, p), calls = { remote: [], pool: [], started: [] };
  put(path.join(home, 'proj/a.txt'), 'the remote file\n'); put(onHub(path.join(home, 'proj/a.txt')), 'THIS machine\'s own file\n');
  const pool = { call: async (op, x) => { calls.pool.push({ op, x }); if (op === 'exists') return { exists: fs.existsSync(onHub(x.path)) }; if (op === 'standing') return { stands: (x.paths || []).map((q) => { try { fs.lstatSync(onHub(q)); return true; } catch { return false; } }) };   /* B-1db4's round (r6657 1): the move route asks by lstat now */ if (op === 'move') { if (x.overwrite) fs.rmSync(onHub(x.dest), { recursive: true, force: true }); fs.renameSync(onHub(x.src), onHub(x.dest)); } return {}; } };
  return { d, home, hub, put, onHub, pool, calls };
};
// that machine: the real RemoteFs; its command road = a real sh here (HOME = the remote's home); `refuse` = commands that fail as a dropped link does
const machine = (Cls, sc, { refuse = null, win = null } = {}) => {
  const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false });
  m._run = (id, cmd) => new Promise((resolve, reject) => {
    sc.calls.remote.push(cmd);
    if (refuse && refuse.test(cmd)) return reject(new Error('ssh: connect to host m1 port 22: Connection refused'));
    execFile('sh', ['-c', cmd], { env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: sc.home }, encoding: 'buffer', timeout: 10000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out)));
  });
  m._spawn = (id, cmd) => { sc.calls.started.push(cmd); if (/VS-COPY-DONE/.test(cmd)) return spawn('sh', ['-c', cmd], { env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: sc.home } }); throw new Error('the suite: a transfer stream was started'); };   // a cross-machine relay never runs here; row B-420a's follow: a move on ONE ssh machine is the far script's own sh (one rename on one disk, a staged copy across disks)
  m.info = async (id, p) => { sc.calls.started.push(`info ${p}`); return { isDirectory: fs.statSync(String(p).replace(/^~(?=\/|$)/, sc.home)).isDirectory() }; };   // that machine's own look (its home for `~`): round 3's small follow reads a failed look at a name that stands as that storage's refusal
  if (win) m._win = async () => win;
  return m;
};
// B-e0df round 3: that machine able to MERGE — its streamed command a real sh here too (HOME = the remote's home), its reads its own
const merger = (Cls, sc) => { const m = machine(Cls, sc); m._spawn = (id, cmd) => { sc.calls.started.push(cmd); return spawn('sh', ['-c', cmd], { env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: sc.home } }); }; m.info = async (id, p) => ({ isDirectory: fs.statSync(p).isDirectory() }); return m; };
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
const reqOf = (sc, rfs, body) => ({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: sc.pool } } });
const call = async (fn, sc, rfs, body) => { const res = answer(); try { await fn(reqOf(sc, rfs, body), res); } catch (e) { res.threw = e.message; } return res; };
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const standing = (sc, roots, name = 'site') => { for (const r of roots) sc.put(path.join(r, name, 'keep.txt'), 'kept\n'); };
// an op's end: its record leaves «running», then the after-step's turn. 主开发 r10519 / r10521: WAITED BY THE CLOCK with a NAMED BOUND —
// the helper waited for a COUNT of 2 ms polls (5 s at the least, never a time it said), and at 2.369.439's hosted run (load 7.6–9.6) a
// real shell merge outlasted it: the leg read its facts over a merge still running (the product said «running», which was true). Now the
// op's own end is waited up to OP_END_MS by the clock; past it the op comes back marked `late` and the helper says so BY NAME — red, never
// read as a refused or failed move. Every op's status and time are printed («· op …»).
const OP_END_MS = 30000;
const ended = async (ops, id, { boundMs = OP_END_MS, say = true } = {}) => {
  const t0 = Date.now();
  while (ops.get(id) && ops.get(id).status === 'running' && Date.now() - t0 < boundMs) await new Promise((r) => setTimeout(r, 5));
  for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));
  const op = ops.get(id) || null, ms = Date.now() - t0;
  if (!op) return null;
  const late = op.status === 'running';
  if (say) { console.log(`  · op ${id}: ${op.status} in ${ms} ms`); if (late) ok(false, `r10521: the op ${id} did not end within ${boundMs / 1000} s by the clock (still «running») — its leg's facts are not read as a refused or failed move`); }
  return { ...op, waitedMs: ms, late };
};
// r6106: THE ROUTE's LEG SENDS WHAT THE PAGE SENDS. The page's module does not load in node (it imports the page's DOM helpers), so each
// body is built by the page's OWN two expressions, copied here and PINNED to the page's source (⓪ goes red when either changes shape):
// the host builder of src/lib/file-explorer.js `_here()` and the paste's body in src/lib/file-explorer-ops.js `_paste` (a remote Cut:
// sameHost, the page's host); the rename's body in `_rename`. The page posts the paste with progress: 1 → the transfer op it polls.
const PAGE_HB = 'hb: (obj = {}) => (host ? { ...obj, host } : obj)';
const PAGE_PASTE = 'const body = sameHost ? here.hb({ src, dest, overwrite, progress: 1 }) : { src, dest, overwrite, srcHost, destHost, progress: 1 };';
const PAGE_RENAME = 'JSON.stringify(here.hb({ oldPath: here.path(oldName), newPath: here.path(n) }))';
const hbOf = (host) => (obj = {}) => (host ? { ...obj, host } : obj);   // = PAGE_HB
const pasteBody = (src, dest, overwrite, host) => hbOf(host)({ src, dest, overwrite, progress: 1 });   // = PAGE_PASTE, sameHost
const renameBody = (oldPath, newPath, host) => hbOf(host)({ oldPath, newPath });   // = PAGE_RENAME
// the page's road: the move route (progress: 1 → an op), its end read as the page reads it (_trackTransferOp / _paste: done = ok;
// «exists» = the Overwrite question; else a failure with its words)
const paste = async (fns, sc, rfs, body) => {
  const res = answer(); await fns.moveRoute(reqOf(sc, rfs, body), res); const id = res.body && res.body.opId, end = id ? await ended(fns.ops, id) : null;
  const code = !end ? res.code : end.late ? 'late' : end.status === 'done' ? 200 : end.error === 'exists' ? 409 : 400;   // r10521: a late op is no refusal
  return { code, body: end ? (end.late ? { late: true, status: end.status, waitedMs: end.waitedMs } : end.status === 'done' ? { success: true } : { error: end.error, code: end.code, params: end.params }) : res.body, end, id };
};
try {
  { const stuck = new Map([['tf-planted', { status: 'running', error: null }]]), e = await ended(stuck, 'tf-planted', { boundMs: 60, say: false }), done = await ended(new Map([['tf-done', { status: 'done', error: null }]]), 'tf-done', { boundMs: 60, say: false });
    ok(!!e && e.late === true && e.status === 'running' && e.waitedMs >= 60 && !!done && done.late === false, 'r10521 CONTROL: an op that never leaves «running» comes back LATE at its bound by the clock (here 60 ms), one that ended does not', { e, done }); }
  console.log('⓪ the legs\' bodies are the page\'s: its host builder, its paste body, its rename body — pinned to its source');
  {
    const FE = src('src/lib/file-explorer.js'), OPS = src('src/lib/file-explorer-ops.js');
    ok(FE.includes(PAGE_HB) && OPS.includes(PAGE_PASTE) && OPS.includes(PAGE_RENAME) && OPS.includes('const post = (src, dest, overwrite) => {') && OPS.includes("return fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })"),
      'the page builds the paste\'s body by `here.hb({ src, dest, overwrite, progress: 1 })` (a remote Cut), the rename\'s by `here.hb({ oldPath, newPath })`, and posts them as they are — the legs build theirs by the same expressions', { FE: FE.includes(PAGE_HB), paste: OPS.includes(PAGE_PASTE), rename: OPS.includes(PAGE_RENAME) });
  }
  console.log('① a Cut within ONE remote machine (the paste\'s body: `host`, no srcHost): moved THERE; this machine\'s files at the same paths untouched');
  {
    const sc = scene(), from = path.join(sc.home, 'proj'), dest = path.join(sc.home, 'moved');
    const res = await paste(LIVE, sc, machine(RemoteFs, sc), pasteBody(from, dest, false, 'm1'));
    const r0 = scene(), res0 = await paste(RELEASE, r0, machine(RemoteFs, r0), pasteBody(path.join(r0.home, 'proj'), path.join(r0.home, 'moved'), false, 'm1'));
    ok(res.code === 200 && !sc.calls.pool.length && read(path.join(dest, 'a.txt')) === 'the remote file\n' && !fs.existsSync(from) && read(sc.onHub(path.join(from, 'a.txt'))) === 'THIS machine\'s own file\n'
      && res0.code === 200 && r0.calls.pool.some((c) => c.op === 'move') && !r0.calls.remote.length && read(r0.onHub(path.join(r0.home, 'moved/a.txt'))) === 'THIS machine\'s own file\n' && read(path.join(r0.home, 'proj/a.txt')) === 'the remote file\n',
      'the remote machine\'s own move made, THIS machine\'s worker never asked, its files where they were; RED (the release\'s routing, in a copy): THIS machine\'s worker moved the hub machine\'s OWN files, the remote untouched', { res: res.body, calls: sc.calls, red: r0.calls });
  }
  console.log('② the destination stands on the remote: asked first (409) — and with Overwrite ONE merge THERE (B-e0df round 3), never a move INSIDE it; this machine untouched');
  {
    const sc = scene(), from = path.join(sc.home, 'proj'), dest = path.join(sc.home, 'site'); standing(sc, [sc.home, sc.onHub(sc.home)]);
    const ask = await paste(LIVE, sc, machine(RemoteFs, sc), pasteBody(from, dest, false, 'm1')), over = await paste(LIVE, sc, merger(RemoteFs, sc), pasteBody(from, dest, true, 'm1'));
    const r0 = scene(); standing(r0, [r0.home, r0.onHub(r0.home)]);
    await paste(RELEASE, r0, machine(RemoteFs, r0), pasteBody(path.join(r0.home, 'proj'), path.join(r0.home, 'site'), true, 'm1'));
    ok(ask.code === 409 && ask.body.error === 'exists' && over.code === 200 && !sc.calls.pool.length
      && read(path.join(dest, 'keep.txt')) === 'kept\n' && read(path.join(dest, 'a.txt')) === 'the remote file\n' && !fs.existsSync(path.join(dest, 'proj')) && !fs.existsSync(from) && read(sc.onHub(path.join(dest, 'keep.txt'))) === 'kept\n'
      && read(r0.onHub(path.join(r0.home, 'site/keep.txt'))) === null,
      `409 first; with Overwrite merged THERE (keep.txt stays, a.txt landed, the source gone after) — THIS machine untouched; RED (the release's routing with Overwrite, in a copy): THIS machine's standing «site» REMOVED`, { ask: ask.body, over: over.body, ops: [ask, over].map((x) => x.end ? `${x.end.status} in ${x.end.waitedMs} ms` : 'no op') });
  }
  console.log('③ `~` paths (an API caller\'s body — the page sends the absolute paths it lists): the probe asks about the SAME path the move moves — that machine\'s home');
  {
    const sc = scene(); standing(sc, [sc.home]);
    const ask = await call(LIVE.move, sc, machine(RemoteFs, sc), { src: '~/proj', dest: '~/site', overwrite: false, host: 'm1' });
    const fine = await call(LIVE.move, sc, machine(RemoteFs, sc), { src: '~/proj', dest: '~/moved', overwrite: false, host: 'm1' });
    const r0 = scene(); standing(r0, [r0.home]);
    await call(RELM.move, r0, machine(LITERAL, r0), { src: '~/proj', dest: '~/site', overwrite: false, host: 'm1' });
    ok(ask.code === 409 && !fs.existsSync(path.join(sc.home, 'site/proj')) && fine.code === 200 && read(path.join(sc.home, 'moved/a.txt')) === 'the remote file\n' && !sc.calls.pool.length
      && read(path.join(r0.home, 'site/proj/a.txt')) === 'the remote file\n',
      '`~/site` standing: asked (409), nothing nested; `~/moved` absent: moved there; RED (the probe quoted unlike the move, in a copy): it found no `~/site`, and `mv -n` moved «proj» INSIDE the standing folder', { ask: ask.body, fine: fine.body });
  }
  console.log('④ a probe that could not run is the move\'s failure, said — never «absent»');
  {
    const sc = scene(), from = path.join(sc.home, 'proj'), dest = path.join(sc.home, 'site'); standing(sc, [sc.home]);
    const res = await paste(LIVE, sc, machine(RemoteFs, sc, { refuse: /not-there/ }), pasteBody(from, dest, false, 'm1'));
    const r0 = scene(); standing(r0, [r0.home]);
    await paste(RELM, r0, machine(ABSENT, r0, { refuse: /not-there/ }), pasteBody(path.join(r0.home, 'proj'), path.join(r0.home, 'site'), false, 'm1'));
    ok(res.code === 400 && /Connection refused/.test(JSON.stringify(res.body)) && !sc.calls.remote.some((c) => /\bmv -n /.test(c)) && read(path.join(from, 'a.txt')) === 'the remote file\n' && !sc.calls.pool.length
      && read(path.join(r0.home, 'site/proj/a.txt')) === 'the remote file\n',
      `400 «${res.body && res.body.error}», no move sent; RED (a failed probe read as absent, in a copy): the move went on and nested «proj» INSIDE the standing folder`, res.body);
  }
  console.log('⑤ a Windows agent (the fs ops): its own stat answers — standing refused by name at once, absent moved, any other failure said');
  {
    const sc = scene(), seen = [];
    const statOf = (p) => { try { fs.statSync(p); } catch { throw new Error(`ENOENT: no such file or directory, stat '${p}'`); } return { stat: {} }; };
    const agent = (down) => ({ status: () => ({ info: { platform: 'win32', capabilities: ['fs-portable'] } }), fsStat: async (p) => { seen.push(['stat', p]); if (down) throw new Error('device "m1" is offline'); return statOf(p); }, fsMove: async (p, to) => { seen.push(['move', p, to]); fs.renameSync(p, to); return {}; } });
    standing(sc, [sc.home]);
    const from = path.join(sc.home, 'proj');
    const ask = await paste(LIVE, sc, machine(RemoteFs, sc, { win: agent(false) }), pasteBody(from, path.join(sc.home, 'site'), false, 'm1'));
    const off = await paste(LIVE, sc, machine(RemoteFs, sc, { win: agent(true) }), pasteBody(from, path.join(sc.home, 'moved'), false, 'm1'));
    const fine = await paste(LIVE, sc, machine(RemoteFs, sc, { win: agent(false) }), pasteBody(from, path.join(sc.home, 'moved'), false, 'm1'));
    const r0 = scene(), off0 = await paste(LIVE, r0, machine(WINOPEN, r0, { win: agent(true) }), pasteBody(path.join(r0.home, 'proj'), path.join(r0.home, 'moved'), false, 'm1'));
    ok(ask.code === 400 && ask.body.code === 'move_target_stands' && off.code === 400 && /offline/.test(JSON.stringify(off.body)) && fine.code === 200 && read(path.join(sc.home, 'moved/a.txt')) === 'the remote file\n'
      && seen.filter((c) => c[0] === 'move').length === 2 && !sc.calls.remote.length && !sc.calls.pool.length
      && off0.code === 200 && read(path.join(r0.home, 'moved/a.txt')) === 'the remote file\n',
      'standing → refused at once by name (B-e0df round 3, r6339: no question that road would refuse); the agent\'s stat failing → 400 said, no move sent; absent → the agent\'s own move; no sh line, this machine\'s worker never asked; RED (a failed stat read as absent, in a copy): the move was sent unasked', { ask: ask.body, off: off.body, seen });
  }
  console.log('⑥ a rename on the remote onto a name that stands there: refused by name, never moved INSIDE it; the same item under a new case is not «another»');
  {
    const sc = scene(), m = machine(RemoteFs, sc); standing(sc, [sc.home]);
    const res = await call(LIVE.rename, sc, m, renameBody(path.join(sc.home, 'proj'), path.join(sc.home, 'site'), 'm1'));
    const fine = await call(LIVE.rename, sc, m, renameBody(path.join(sc.home, 'proj'), path.join(sc.home, 'renamed'), 'm1'));
    // the same entry under another name (a case-blind disk's change of case; here a second hard link): not «another» — a different entry is
    sc.put(path.join(sc.home, 'f1.txt'), 'one entry\n'); fs.linkSync(path.join(sc.home, 'f1.txt'), path.join(sc.home, 'F1.txt'));
    const same = await m.standsAt('m1', path.join(sc.home, 'F1.txt'), { besides: path.join(sc.home, 'f1.txt') }), other = await m.standsAt('m1', path.join(sc.home, 'F1.txt'), { besides: path.join(sc.home, 'renamed') });
    // r6556: a SECOND hard link under another name is another entry — refused by name, both names stand (the case-only exception above stays)
    const sibOf = async (fn) => { const s = scene(); s.put(path.join(s.home, 'g1.txt'), 'two names\n'); fs.linkSync(path.join(s.home, 'g1.txt'), path.join(s.home, 'h1.txt')); const r = await call(fn, s, machine(RemoteFs, s), renameBody(path.join(s.home, 'g1.txt'), path.join(s.home, 'h1.txt'), 'm1')); return { code: r.code, bodyCode: r.body && r.body.code, g: read(path.join(s.home, 'g1.txt')), h: read(path.join(s.home, 'h1.txt')), mv: s.calls.remote.some((c) => /\bmv -n /.test(c)) }; };
    const sib = await sibOf(LIVE.rename), sib0 = await sibOf(SIBLING0.rename);
    ok(sib.code === 400 && sib.bodyCode === 'rename_target_stands' && sib.g === 'two names\n' && sib.h === 'two names\n' && !sib.mv && sib0.bodyCode !== 'rename_target_stands' && sib0.mv && sib0.h === 'two names\n',
      `r6556: g1.txt renamed onto h1.txt, a SECOND hard link of it on that machine: refused by name (${sib.bodyCode}), both names stand — RED (the unit's form, any same inode read as the item itself): not refused by name, the act handed to that machine's mv (answered ${sib0.code})`, { sib, sib0 });
    // its second read's NIT: the case-only arm at the route — the item itself under a new case reaches that machine's mv, as at the release
    const caseOf = async (fn) => { const s = scene(); s.put(path.join(s.home, 'k1.txt'), 'one entry\n'); fs.linkSync(path.join(s.home, 'k1.txt'), path.join(s.home, 'K1.txt')); const r = await call(fn, s, machine(RemoteFs, s), renameBody(path.join(s.home, 'k1.txt'), path.join(s.home, 'K1.txt'), 'm1')); return { code: r.code, bodyCode: r.body && r.body.code, mv: s.calls.remote.some((c) => /\bmv -n /.test(c)) }; };
    const cs = await caseOf(LIVE.rename), cs0 = await caseOf(CASE0.rename);
    // 主开发 r6586 (1): on a paired WINDOWS machine (its agent's fs ops, a case-blind disk that reads no `besides`) the change of case alone
    // is said with its way through — the case-kept words, the OLD name — never «stands» at the item itself (the agent's stat finds it)
    const winCase = async (fn) => { const s = scene(); s.put(path.join(s.home, 'w1.txt'), 'one entry\n'); fs.linkSync(path.join(s.home, 'w1.txt'), path.join(s.home, 'W1.txt')); const moved = []; const win = { status: () => ({ info: { platform: 'win32', capabilities: ['fs-portable'] } }), fsStat: async (p) => { try { fs.statSync(p); } catch { throw new Error(`ENOENT: no such file or directory, stat '${p}'`); } return { stat: {} }; }, fsMove: async (p, to) => { moved.push([p, to]); return {}; } }; const r = await call(fn, s, machine(RemoteFs, s, { win }), renameBody(path.join(s.home, 'w1.txt'), path.join(s.home, 'W1.txt'), 'm1')); return { code: r.code, bodyCode: r.body && r.body.code, name: r.body && r.body.params && r.body.params.name, moved: moved.length }; };
    // B-1db4 (its second read's S): the upload's ONE probe a batch, the REAL RemoteFs.standsMany over the real `sh` — a file, a missing
    // name, a dangling link (it stands), a name with a space and a quote, `~` (that machine's home), 250 names (two chunks), and none
    {
      const s = scene(), mm = machine(RemoteFs, s); s.put(path.join(s.home, 'here.txt'), 'x\n'); fs.symlinkSync('nowhere', path.join(s.home, 'dangling')); s.put(path.join(s.home, "it's a name.txt"), 'x\n'); s.put(path.join(s.home, '-dash.txt'), 'x\n'); s.put(path.join(s.home, 'new\nline.txt'), 'x\n');
      const ps = [path.join(s.home, 'here.txt'), path.join(s.home, 'missing.txt'), path.join(s.home, 'dangling'), path.join(s.home, "it's a name.txt"), '~/here.txt', '~/missing.txt', path.join(s.home, '-dash.txt'), path.join(s.home, 'new\nline.txt'), path.join(s.home, 'new\nmissing.txt')];   // its round (r6657 5): a newline and a leading dash too
      const got = await mm.standsMany('m1', ps);
      const many = Array.from({ length: 250 }, (_, i) => path.join(s.home, i % 2 ? 'here.txt' : `none-${i}`));
      const before = s.calls.remote.length; const gotMany = await mm.standsMany('m1', many); const probes = s.calls.remote.length - before;
      const before0 = s.calls.remote.length; const none = await mm.standsMany('m1', []); const probes0 = s.calls.remote.length - before0;
      ok(JSON.stringify(got) === JSON.stringify([true, false, true, true, true, false, true, true, false]) && gotMany.length === 250 && gotMany.every((v, i) => v === (i % 2 === 1)) && probes === 2 && none.length === 0 && probes0 === 0,
        `B-1db4: the upload's probe over the real sh: ${JSON.stringify(got)} (a file, a missing name, a dangling link stands, a name with a quote, ~ = that machine's home, a leading dash, a name with a newline — one quoted argument each); 250 names in ${probes} probes, each answer in its place; none ⇒ no probe (${probes0})`, { got, probes, probes0 });
    }
    const wc = await winCase(LIVE.rename), wc0 = await winCase(WINCASE0.rename);
    ok(wc.code === 400 && wc.bodyCode === 'rename_case_kept' && wc.name === 'w1.txt' && wc.moved === 0 && wc0.bodyCode === 'rename_target_stands' && wc0.moved === 0,
      `r6586: on a paired Windows machine w1.txt renamed to W1.txt (the same item, found by its agent's stat): «${wc.bodyCode}» with the OLD name «${wc.name}» — its way through said, nothing moved — RED (the follow's form): «${wc0.bodyCode}», pointing at the item itself`, { wc, wc0 });
    ok(cs.bodyCode !== 'rename_target_stands' && cs.mv && cs0.code === 400 && cs0.bodyCode === 'rename_target_stands' && !cs0.mv,
      `the case-only arm: k1.txt renamed to K1.txt, the same item (stood in by a second name of its inode): not refused by name, the act reaches that machine's mv (${cs.code}), as at the release — RED (no exception for the item itself): «${cs0.bodyCode}», pointing at the item itself`, { cs, cs0 });
    const r0 = scene(); standing(r0, [r0.home]);
    const res0 = await call(RENAME0.rename, r0, machine(RemoteFs, r0), renameBody(path.join(r0.home, 'proj'), path.join(r0.home, 'site'), 'm1'));
    ok(res.code === 400 && res.body.code === 'rename_target_stands' && res.body.params.name === 'site' && !fs.existsSync(path.join(sc.home, 'site/proj')) && fine.code === 200 && read(path.join(sc.home, 'renamed/a.txt')) === 'the remote file\n' && same === false && other === true && !sc.calls.pool.length
      && res0.code === 200 && read(path.join(r0.home, 'site/proj/a.txt')) === 'the remote file\n',
      `«${res.body && res.body.error}»; an absent name renamed; the item itself under its new name: not another; RED (the release's rename road, in a copy): «proj» moved INSIDE the standing «site», answered as a success`, { res: res.body, red: res0.body });
  }
  console.log('⑦ (an API caller\'s body — no page sends it) a request naming two different machines (host, and a srcHost / destHost not equal to it) is refused — never read as a move FROM this machine');
  {
    const sc = scene(), from = path.join(sc.home, 'proj'), dest = path.join(sc.home, 'moved');
    const res = await call(LIVE.move, sc, machine(RemoteFs, sc), { src: from, dest, host: 'm1', destHost: 'm1' });
    const startedByRefusal = sc.calls.started.length;   // row B-420a's follow: the drag's move below starts the far script's own sh in this scene
    const drag = await call(LIVE.move, sc, machine(RemoteFs, sc), { src: from, dest, host: 'm1', srcHost: 'm1', destHost: 'm1' });
    const r0 = scene(), res0 = await call(AGREE0.move, r0, machine(RemoteFs, r0), { src: path.join(r0.home, 'proj'), dest: path.join(r0.home, 'moved'), host: 'm1', destHost: 'm1' });
    ok(res.code === 400 && res.body.code === 'machines_disagree' && !startedByRefusal && drag.code === 200 && read(path.join(dest, 'a.txt')) === 'the remote file\n'
      && res0.code === 299 && res0.body.cross === true,
      `«${res.body && res.body.error}», nothing started; host = srcHost = destHost (the drag's form) moves there; RED (the agreement cut, in a copy): the request reached the relay as a move FROM this machine (crossHostTransfer — the road that reads this machine's src and, for a move, removes it here)`, { res: res.body, red: res0.body });
  }
  console.log('⑧ (an API caller\'s body) a remote move or rename with no source or no destination: refused — never `~` (that machine\'s home) in its place');
  {
    const sc = scene(), far = path.join(sc.d, 'far');
    const a = await call(LIVE.move, sc, machine(RemoteFs, sc), { dest: far, host: 'm1' }), b = await call(LIVE.rename, sc, machine(RemoteFs, sc), { newPath: far, host: 'm1' });
    const r0 = scene(), far0 = path.join(r0.d, 'far'), r1 = scene(), far1 = path.join(r1.d, 'far');
    await call(RENAME0.rename, r0, machine(RemoteFs, r0), { newPath: far0, host: 'm1' });
    await call(MOVE0.move, r1, machine(RemoteFs, r1), { dest: far1, host: 'm1' });
    ok(a.code === 400 && b.code === 400 && !sc.calls.remote.length && fs.existsSync(path.join(sc.home, 'proj/a.txt')) && !fs.existsSync(far)
      && read(path.join(far0, 'proj/a.txt')) === 'the remote file\n' && read(path.join(far1, 'proj/a.txt')) === 'the remote file\n',
      'both 400, nothing sent; REDs (the release\'s rename road; the move\'s guard cut — each in a copy): `mv -n "$HOME" …` carried that machine\'s whole home away', { a: a.body, b: b.body });
  }
  console.log('⑨ the page\'s road (progress: 1): the 409 rides the op as «exists» (the paste\'s question); the after-step touches THIS machine\'s pull folders only for a move on this machine');
  {
    const sc = scene(); standing(sc, [sc.home]);
    const run = async (fns, body, m) => { const res = answer(); await fns.op(reqOf(sc, m, body), res, fns.move); return { id: res.body && res.body.opId, end: await ended(fns.ops, res.body && res.body.opId) }; };
    touched.length = 0;
    const q = await run(LIVE, pasteBody(path.join(sc.home, 'proj'), path.join(sc.home, 'site'), false, 'm1'), machine(RemoteFs, sc));
    const mv = await run(LIVE, pasteBody(path.join(sc.home, 'proj'), path.join(sc.home, 'moved'), false, 'm1'), machine(RemoteFs, sc));
    const remoteTouches = touched.length;
    const here = await run(LIVE, pasteBody(path.join(sc.home, 'proj'), path.join(sc.home, 'back'), false, ''), machine(RemoteFs, sc));   // CONTROL: a move on this machine (its pool)
    const localTouches = touched.length - remoteTouches;
    touched.length = 0;
    const r0 = scene(), red = await run(PULL0, pasteBody(path.join(r0.home, 'proj'), path.join(r0.home, 'moved'), false, 'm1'), machine(RemoteFs, r0));
    ok(!!q.id && q.end && q.end.status === 'error' && q.end.error === 'exists' && mv.end && mv.end.status === 'done' && read(path.join(sc.home, 'moved/a.txt')) === 'the remote file\n'
      && remoteTouches === 0 && here.end && here.end.status === 'done' && localTouches === 1 && red.end && red.end.status === 'done' && touched.length === 1,
      'a standing name: the op ends «exists» (the page asks); the move made there; no pull folder of THIS machine touched by a move on m1; CONTROL: a move on this machine touches once; RED (the after-step reading srcHost alone, in a copy): m1\'s path touched as this machine\'s', { q: q.end, mv: mv.end, here: here.end, red: touched.slice() });
  }
  console.log('⑩ the page (B-e0df round 3): every road that asks merges — one «Overwrite?» with the merge words; a machine served by its device agent never asked, its refusals worded by code (teaching what can be done); zh / ja');
  {
    const P = src('src/lib/file-explorer-ops.js'), zh = src('src/lib/i18n-zh.js'), ja = src('src/lib/i18n-ja.js');
    const K1 = '«{name}» already stands there — a move on that machine does not replace it: rename or remove the one standing there first, or copy it without Replace, which adds the new files and keeps those standing';
    const K2 = '«{name}» already stands there: nothing was renamed — pick another name, or move or rename the one that stands there first';   // B-32f1 (r6556), the form's sentence
    const K3 = '«{name}» already stands there — that machine does not merge a copy into it yet: rename or remove the one standing there first, or copy without Replace, which adds the new files and keeps those standing';
    const K1S = '«{name}» already stands there — a move on that machine does not replace it: rename or remove the one standing there first', K3S = '«{name}» already stands there — that machine does not merge a copy into it yet: rename or remove the one standing there first';   // fresh read 3 (M4): a dialled machine's own words (its copy nests)
    const OLD = "if (!out.ok && out.error === 'exists' && clip.op === 'cut' && sameHost && here.host) { failed++; stood.push(base); continue; }";   // stale-pins: kept — an absence check: the remote Cut's short-cut is gone
    const has = (dict, k) => new RegExp(`^  "${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}": "[^"]*[\\u3040-\\u30ff\\u4e00-\\u9fff][^"]*",$`, 'm').test(dict);
    ok(!P.includes(OLD) && !/\bstood\b/.test(P.slice(P.indexOf('const said = [], noted = [];'), P.indexOf('this.refresh();', P.indexOf('const said = [], noted = [];')))) && P.includes("(said.length ? ' — ' + said[0] : '')") && P.includes("else { failed++; if (out.error && out.error !== 'exists') said.push(out.error); }")   /* round 3's second follow: a Cancel is counted apart */
      && P.includes(`d.code === 'move_target_stands') return p.keeps === false ? t('${K1S}', { name: p.name || '' }) : t('${K1}'`) && P.includes(`d.code === 'replace_not_here') return p.keeps === false ? t('${K3S}', { name: p.name || '' }) : t('${K3}'`) && P.includes(`d.code === 'rename_target_stands') return t('${K2}'`)
      && [zh, ja].every((d) => has(d, K1) && has(d, K2) && has(d, K3) && has(d, K1S) && has(d, K3S)),
      '(a TEXT pin: the page is not loaded in node) the remote Cut\'s short-cut gone (an ssh machine asks and merges); the toast carries the first failure\'s own words; the device road\'s refusals worded by code; each sentence in zh and ja');
  }

  console.log('⑧ (B-1db4\'s last round, r6726 2) a move BETWEEN machines onto a name a dangling link holds: the question, on both halves');
  {
    // restated in the 427 form (law 9): the transfer's test is lane bl-scratch's B-e0df form there (standsAt probes `[ -e ] || [ -L ]`, quoted;
    // this machine's async lstat follows no link) — the same law as B-1db4's; the red keeps its meaning (the release's test, following the link)
    const BETWEEN0 = load(anchored(FILES, "  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));", "  const exists = async (host, p) => host ? await inst._run(host, `[ -e ${require('../remote-fs').shq(p)} ]`, { unbuilt: true }).then(() => true, () => false) : fs.existsSync(safePath(p));", 'the release\'s test, following the link on both halves'), 'between0');   // stale-pins: kept — the release's test, the RED
    const between = async (fns) => {
      const sc = scene(), m = machine(RemoteFs, sc);
      m.info = async () => ({ isDirectory: false });   // the source's kind on m1 (this leg reads no bytes there: the question comes first)
      // there: the hub's file (a real file: the transfer reads its kind first) onto m1's «dl», a link to nothing
      const mine = path.join(sc.d, 'mine.txt'); fs.writeFileSync(mine, 'the hub\'s file\n'); fs.symlinkSync('nowhere', path.join(sc.home, 'dl'));
      const there = await call(fns.move, sc, m, { src: mine, dest: path.join(sc.home, 'dl'), srcHost: '', destHost: 'm1', overwrite: false });
      // here: m1's file onto the hub's «dh», a link to nothing — planted where the route's OWN async lstat reads (the 427 form tests this
      // machine's name by an lstat on the hub's loop, never through the pool: this harness maps only the pool's calls to the hub's root)
      fs.symlinkSync('nowhere', path.join(sc.home, 'dh'));
      const here = await call(fns.move, sc, m, { src: path.join(sc.home, 'proj/a.txt'), dest: path.join(sc.home, 'dh'), srcHost: 'm1', destHost: '', overwrite: false });
      let thereLink = null, hereLink = null; try { thereLink = fs.readlinkSync(path.join(sc.home, 'dl')); } catch { } try { hereLink = fs.readlinkSync(path.join(sc.home, 'dh')); } catch { }
      return { there: there.code, thereErr: there.body && there.body.error, here: here.code, hereErr: here.body && here.body.error, thereLink, hereLink, stood: sc.calls.pool.some((c) => c.op === 'standing') };
    };
    const b8 = await between(LIVE), b8r = await between(BETWEEN0);
    ok(b8.there === 409 && b8.thereErr === 'exists' && b8.thereLink === 'nowhere' && b8.here === 409 && b8.hereErr === 'exists' && b8.hereLink === 'nowhere' && !(b8r.there === 409 && b8r.here === 409),
      `a move from the hub to m1 onto m1's «dl», and from m1 to the hub onto the hub's «dh» — each a link to nothing: the 409 the page asks its question from, both links kept (the hub's half by an async lstat that follows no link, the 427 form) — RED (the release's test, following the link): there ${b8r.there}, here ${b8r.here}`, { b8, b8r });
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
// r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): a Windows machine's file fetched to a LOCAL copy
// (the preview's road, _winFetchToLocal) read SHORT is «not read» — the partial copy is removed and the fetch refused by name. AN OLDER
// AGENT (no `read-range-counted`: it pads a short read with zeros) is never trusted beyond what still stands: the file is stated again
// after the read, and a moved size or time refuses the copy. REDS: the release's fetch (a short copy, or zeros, kept as the file)
{
  const TEXT = 'the remote file, thirty bytes!\n', SZ = Buffer.byteLength(TEXT);
  const dmOf = ({ counted, movedAfter }) => { let stats = 0; return {
    fsStat: async () => ({ stat: stats++ === 0 || !movedAfter ? { size: SZ, mtimeMs: 1790000000000, isDir: false } : { size: SZ - 10, mtimeMs: 1790000005000, isDir: false } }),
    fsReadRange: async (p, pos, len) => (counted ? { size: SZ, data: pos === 0 ? Buffer.from(TEXT).subarray(0, 12) : Buffer.alloc(0), counted: true } : { size: SZ, data: Buffer.concat([Buffer.from(TEXT).subarray(pos, pos + 12), Buffer.alloc(len - 12)]), counted: false }) }; };
  const fetchWith = async (Cls, opts) => {
    const out = path.join(scratch('rmh-short-read'), `copy-${Math.random().toString(36).slice(2, 8)}.txt`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }) });
    let r = null, threw = null; try { r = await m._winFetchToLocal(dmOf(opts), 'C:/made/up.txt', out, 1 << 20); } catch (e) { threw = e; }
    return { r, threw, kept: fs.existsSync(out), bytes: fs.existsSync(out) ? fs.readFileSync(out) : null };
  };
  const RF = require(path.join(REPO, 'src/remote-fs.js'));
  const c = await fetchWith(RF.RemoteFs, { counted: true }), o = await fetchWith(RF.RemoteFs, { counted: false, movedAfter: true });
  ok(c.threw && c.threw.code === 'not_read_whole' && !c.kept, `r7308 a counted short read (12 of ${SZ} bytes): the copy removed, refused by name («${c.threw && c.threw.message}»)`, { kept: c.kept });
  ok(o.threw && o.threw.code === 'not_read_whole' && !o.kept, 'r7308 an OLDER agent (its read padded) and the file moved under it (stated again after): the copy removed, refused — never zeros kept as the file', { kept: o.kept });
  const RFSRC = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
  const NOW_FETCH = "    if (written !== st.size || (!counted && !(await this._unmoved(dm, filePath, st)))) { await fs.promises.unlink(outPath).catch(() => { }); throw notReadWhole(filePath, written, st.size); }\n";
  const Rel = mutantCopies('rmh-short-read', REPO).load('src/remote-fs.js', anchored(RFSRC, NOW_FETCH, '', 'r7308 the release fetch'), 'release-fetch');
  const cr = await fetchWith(Rel.RemoteFs, { counted: true }), or = await fetchWith(Rel.RemoteFs, { counted: false, movedAfter: true });
  ok(cr.r && cr.kept && cr.bytes.length < SZ && or.r && or.kept && or.bytes.includes(0), `r7308 RED CONTROL (the release's fetch): a short copy kept as the file (${cr.bytes && cr.bytes.length} of ${SZ} bytes), and an older agent's zeros kept`, { short: cr.bytes && cr.bytes.length, zeros: or.bytes && or.bytes.includes(0) });
}
// r7522 (unit D's cure round, lane card-door-in-chat): (1) ONE RULE for an older agent's read (src/read-stood-whole.js) — a file that
// only GREW stands, one that SHRANK or was rewritten at the same size does not; (2) a download whose read FAILS after a byte went to
// the page is DESTROYED, never ended clean — the Windows road and the other devices' road; before the first byte a named refusal;
// (5) the content sniff judges a whole read only; the desktop door's «not read». Each with its RED (a copy with the release's line)
{
  const RF2 = require(path.join(REPO, 'src/remote-fs.js')), RFSRC2 = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
  const RSW = require(path.join(REPO, 'src/read-stood-whole.js')), B = { size: 100, mtimeMs: 1790000000000 };
  const table = [
    ['grew', RSW.stoodWhole(B, { size: 150, mtimeMs: 1790000009000 }, 100), true], ['the same', RSW.stoodWhole(B, { size: 100, mtimeMs: 1790000000000 }, 100), true],
    ['shrank', RSW.stoodWhole(B, { size: 90, mtimeMs: 1790000009000 }, 100), false], ['rewritten at the same size', RSW.stoodWhole(B, { size: 100, mtimeMs: 1790000009000 }, 100), false],
    ['no stat after', RSW.stoodWhole(B, null, 100), false], ['no time before (size only)', RSW.stoodWhole({ size: 40 }, { size: 40, mtimeMs: 5 }, 40), true],
  ];
  ok(table.every(([, got, want]) => got === want), 'r7522 (1) THE ONE RULE: a file that grew or stands as it was is whole; one that shrank, one rewritten at the same size, or no stat after, is not', table.map(([n, g]) => [n, g]));
  const TEXT2 = 'a growing log, its first thirty!\n', SZ2 = Buffer.byteLength(TEXT2);
  const grewDm = () => { let stats = 0; return {
    fsStat: async () => ({ stat: stats++ === 0 ? { size: SZ2, mtimeMs: 1790000000000, isDir: false } : { size: SZ2 + 40, mtimeMs: 1790000003000, isDir: false } }),
    fsReadRange: async (p0, pos, len) => ({ size: SZ2, data: Buffer.from(TEXT2).subarray(pos, pos + len), counted: false }) }; };
  const grewFetch = async (Cls) => {
    const out = path.join(scratch('rmh-grew'), `copy-${Math.random().toString(36).slice(2, 8)}.txt`); fs.mkdirSync(path.dirname(out), { recursive: true });
    const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }) });
    let r = null, threw = null; try { r = await m._winFetchToLocal(grewDm(), 'C:/made/log.txt', out, 1 << 20); } catch (e) { threw = e; }
    return { r, threw, bytes: fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null };
  };
  const gg = await grewFetch(RF2.RemoteFs);
  ok(gg.r && !gg.threw && gg.bytes === TEXT2, `r7522 (1) an OLDER agent's read of a file that only GREW under it lands whole (${gg.threw ? gg.threw.message : 'landed'})`);
  const NOW_UNMOVED = '  async _unmoved(dm, p, st, askedEnd = st && st.size) { try { const s2 = (await dm.fsStat(p)).stat; return !!st && RSW.stoodWhole(st, s2, askedEnd); } catch { return false; } }';
  const OLD_UNMOVED = '  async _unmoved(dm, p, st, askedEnd = st && st.size) { try { const s2 = (await dm.fsStat(p)).stat; return !!s2 && !!st && s2.size === st.size && s2.mtimeMs === st.mtimeMs; } catch { return false; } }';
  const RelU = mutantCopies('rmh-grew', REPO).load('src/remote-fs.js', anchored(RFSRC2, NOW_UNMOVED, OLD_UNMOVED, 'r7522 the rule before: equal size and time'), 'equal-rule');
  const gr = await grewFetch(RelU.RemoteFs);
  ok(gr.threw && gr.threw.code === 'not_read_whole', `r7522 RED CONTROL (the rule before: equal size and time): a file that only GREW is refused — a live log never lands while it grows (${gr.threw && gr.threw.code})`);
  // (2) the downloads, into a response as the route hands it
  const resOf = () => { const r = { headersSent: false, code: 200, chunks: [], ended: false, destroyed: false, json: null, h: {},
    on() { return r; }, once() { return r; }, write(b) { r.headersSent = true; r.chunks.push(Buffer.from(b)); return true; }, end() { r.ended = true; r.headersSent = true; },
    destroy(e) { r.destroyed = true; r.err = e; }, status(c) { r.code = c; return r; }, json(o) { r.json = o; r.headersSent = true; r.ended = true; },
    removeHeader(k) { delete r.h[k]; }, setHeader(k, v) { r.h[k] = v; } }; return r; };
  const winThrowDm = () => ({ fsStat: async () => ({ stat: { size: SZ2, mtimeMs: 1, isDir: false } }),
    fsReadRange: async (p0, pos) => { if (pos > 0) throw new Error('read-range stalled'); return { size: SZ2, data: Buffer.from(TEXT2).subarray(0, 12), counted: true }; } });
  const winZeroDm = () => ({ fsStat: async () => ({ stat: { size: SZ2, mtimeMs: 1, isDir: false } }), fsReadRange: async () => ({ size: SZ2, data: Buffer.alloc(0), counted: true }) });
  const winStream = async (Cls, dm) => { const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'dial' }) }), res = resOf(); await m._winStreamTo(dm, 'C:/made/log.txt', res, { beforeBody: () => res.setHeader('Content-Disposition', 'attachment') }); return res; };
  const ws1 = await winStream(RF2.RemoteFs, winThrowDm()), ws0 = await winStream(RF2.RemoteFs, winZeroDm());
  ok(ws1.destroyed && !ws1.ended && ws1.chunks.length === 1, 'r7522 (2) the Windows download: a read that THROWS after a byte went to the page DESTROYS the response — never a clean end of a cut file', { destroyed: ws1.destroyed, ended: ws1.ended });
  ok(!ws0.destroyed && ws0.code === 409 && ws0.json && ws0.json.code === 'not_read_whole' && /not read whole/.test(String(ws0.json.error)) && !ws0.h['Content-Disposition'], 'r7522 (2) …nothing read before the first byte: a named refusal with its words (409, not_read_whole), no file named', { code: ws0.code, json: ws0.json });
  const RelW = mutantCopies('rmh-stream', REPO).load('src/remote-fs.js', anchored(RFSRC2, '    } catch (e) { this._endUnread(res, e); }', '    } catch { try { res.end(); } catch { } }', 'r7522 the release: the Windows catch ends clean'), 'release-win-catch');
  const ws1r = await winStream(RelW.RemoteFs, winThrowDm());
  ok(ws1r.ended && !ws1r.destroyed, 'r7522 RED CONTROL (the release\'s Windows catch): the cut download ENDS CLEAN — the person saves a cut file as a whole one', { ended: ws1r.ended, destroyed: ws1r.destroyed });
  const devThrowDm = { runStream: async (cmd, args, { onData, paced }) => { const b = Buffer.from('the first part of the file\n'); if (paced) paced.take(b); else onData(b); throw new Error('the link dropped'); } };   // B-a1c5: the paced form or the old one
  const devStream = async (Cls) => { const m = new Cls({ get: () => ({ id: 'd1', name: 'd1', transport: 'dial' }) }), res = resOf(); m._dev = async () => devThrowDm; await m._devStreamTo('d1', 'cat', ['/made/up.txt'], res, { beforeBody: () => res.setHeader('Content-Disposition', 'attachment') }); return res; };
  const ds1 = await devStream(RF2.RemoteFs);
  ok(ds1.destroyed && !ds1.ended && ds1.chunks.length === 1, 'r7522 (2) the other devices\' download: a read that throws after bytes were sent DESTROYS the response', { destroyed: ds1.destroyed, ended: ds1.ended });
  const RelD = mutantCopies('rmh-stream', REPO).load('src/remote-fs.js', anchored(RFSRC2, '      else try { res.destroy(e); } catch {}', '      else try { res.end(); } catch {}', 'r7522 the release: the devices\' catch ends clean'), 'release-dev-catch');
  const ds1r = await devStream(RelD.RemoteFs);
  ok(ds1r.ended && !ds1r.destroyed, 'r7522 RED CONTROL (the release\'s devices\' catch): the cut download ENDS CLEAN', { ended: ds1r.ended, destroyed: ds1r.destroyed });
  // (5) the content sniff judges a whole read only: an older agent's padded zeros of a file that shrank are never «binary»
  const sniffDm = () => { let stats = 0; const T = Buffer.from('plain text of a hundred bytes, '.repeat(4)).subarray(0, 100); return {
    fsStat: async () => ({ stat: stats++ === 0 ? { size: 100, mtimeMs: 1790000000000, isDir: false } : { size: 60, mtimeMs: 1790000002000, isDir: false } }),
    fsReadRange: async (p0, pos, len) => ({ size: 100, data: Buffer.concat([T.subarray(0, 60), Buffer.alloc(len - 60)]), counted: false }) }; };
  const sniff = async (Cls) => { const m = new Cls({ get: (id) => ({ id, name: id, transport: 'dial' }) }); m._win = async () => null; m._dev = async () => sniffDm(); m._devAbs = async (id, d, p0) => p0; return m.info('dev-1', '/home/u/notes.txt'); };
  const sn = await sniff(RF2.RemoteFs);
  ok(sn && sn.isBinary === false, `r7522 (5) the content sniff: an older agent's padded read of a file that shrank is not judged — a text file is never called binary by zeros it did not hold (${sn && sn.isBinary})`);
  const RelS = mutantCopies('rmh-sniff', REPO).load('src/remote-fs.js', anchored(RFSRC2, 'if (rr.data.length === want && (rr.counted || await this._unmoved(dm, abs, st.stat, want))) isBinary = rr.data.includes(0);', 'if (rr.data.length === want) isBinary = rr.data.includes(0);', 'r7522 the sniff before: any read of the length'), 'sniff-any');
  const snr = await sniff(RelS.RemoteFs);
  ok(snr && snr.isBinary === true, 'r7522 RED CONTROL (the sniff on any read of the length): the padded zeros call a text file binary', snr && snr.isBinary);
  // (5) the desktop door: a paired machine's file whole or «not read» by name
  const ACC = require(path.join(REPO, 'src/server/desktop-access.js')), DASRC = fs.readFileSync(path.join(REPO, 'src/server/desktop-access.js'), 'utf8');
  const doorDm = (mode) => { const T = Buffer.from('an xpra client file of forty bytes, so!\n'); return { desktopServe: async () => ({}),
    fsReadRange: async () => (mode === 'short' ? { size: T.length, data: T.subarray(0, 10), counted: true } : mode === 'shrank' ? { size: T.length, data: Buffer.concat([T.subarray(0, T.length - 9), Buffer.alloc(9)]), counted: false } : { size: T.length, data: T, counted: false }),
    fsStat: async () => ({ stat: { size: mode === 'shrank' ? T.length - 9 : T.length + 30, mtimeMs: 2 } }) }; };
  const door = async (Mod, mode) => { const dm = doorDm(mode); const a = Mod.create({ hosts: { list: () => [{ id: 'mac', name: 'Mac', transport: 'dial' }], get: (id) => (id === 'mac' ? { id: 'mac', name: 'Mac', transport: 'dial' } : null), isLocal: (id) => !id || id === 'local', deviceBounded: async () => dm }, install: false, log: { log() { }, warn() { }, error() { }, info() { } } });
    let data = null, code = null; try { data = await a.readFile('mac', '/home/u/.xpra/file', 1024); } catch (e) { code = e && e.code; } try { a.shutdown && a.shutdown(); } catch { } return { data: data && data.length, code }; };
  const d1 = await door(ACC, 'short'), d2 = await door(ACC, 'shrank'), d3 = await door(ACC, 'grew');
  ok(d1.code === 'not-read' && d2.code === 'not-read' && d3.data === 40 && !d3.code, `r7522 (5) the desktop door: a counted short read and an older agent's read of a file that shrank are «not read» by name; one that only grew is handed whole (${JSON.stringify([d1, d2, d3])})`);
  const DA_SHORT = "    if (r.size != null && r.data.length !== Math.min(r.size, maxBytes)) throw named('not-read', `${absPath} on ${hostId}: ${r.data.length} of ${r.size} bytes read — not read whole`);\n";
  const RelDA = mutantCopies('rmh-door', REPO).load('src/server/desktop-access.js', anchored(DASRC, DA_SHORT, '', 'r7522 the door with no count check'), 'door-no-count');
  const d1r = await door(RelDA, 'short');
  ok(d1r.data === 10 && !d1r.code, 'r7522 RED CONTROL (the door with no count check): ten bytes of forty handed on as the whole file', d1r);
}

report();
