#!/usr/bin/env node
// test-same-host-merge — B-e0df round 3 (lane bl-scratch, 主开发 r6076 (2) / r6335 / r6339): THE SAME-HOST ROADS, their own commit — «Replace»
// is ONE counted merge on this machine and on one ssh machine too (same-name files replaced, every other file stays, a stop says «landed N
// of M», a move removes its source only after every file landed); a machine served by its device agent keeps its copy without Replace as
// the release's, refuses Replace by name teaching what can be done, and is never asked a question it would refuse (r6339). FAST: the real
// files routes (doCopy / doMove, through a handle on a copy of src/routes/files.js) over THIS machine's real worker (src/safe-fs-worker.js,
// its pool a direct call) and a real RemoteFs whose command road is a real sh here (HOME = that machine's home); a Windows agent a stand-in
// with the device's own copy (cpSync, force: false) and move. Each leg has its RED — the round-2 form or the release's road run the same
// way, or one guard cut (a copy) — or says it is a witness.
// Run: node scripts/test-same-host-merge.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { holdGroup, endGroup, signalGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice three (主开发 r12433): a group only through its record
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('same-host-merge', REPO);
const ROOT = scratch('same-host-merge');
const ROOTED = typeof process.getuid === 'function' && process.getuid() === 0;   // root reads any file: the unreadable-source legs have no meaning there
const FILES_REL = 'src/routes/files.js', FILES = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
const SFW_REL = 'src/safe-fs-worker.js', SFW = fs.readFileSync(path.join(REPO, SFW_REL), 'utf8');
const routes = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__doCopy = doCopy; module.exports.__doMove = doMove;   // the suite\'s own handles (this copy only)\n', tag));
const worker = (text, tag) => require(MC.write(SFW_REL, text, tag, text === SFW ? { same: true } : {}));   // the live copy: unpatched, said
const LIVE = routes(FILES, 'live'), W_LIVE = worker(SFW, 'w-live');
const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
let seq = 0;
const tree = (root, files) => { for (const [rel, body] of Object.entries(files)) { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); } };
const read = (p) => (fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null);
const stages = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.startsWith('.vs-partial')) : []);
const scene = () => { const d = path.join(ROOT, `s-${++seq}`), home = path.join(d, 'home'); fs.mkdirSync(home, { recursive: true }); tree(home, { 'proj/x.txt': 'new x\n', 'proj/sub/y.txt': 'new y\n', 'site/x.txt': 'old x\n', 'site/keep.txt': 'kept\n' }); return { d, home, from: path.join(home, 'proj'), site: path.join(home, 'site'), calls: [] }; };
const env = (sc) => ({ PATH: process.env.PATH || '/usr/bin:/bin', HOME: sc.home });
// one ssh machine: the real RemoteFs, its command road a real sh here; `win`: a Windows agent with the device's own fs ops instead
const machine = (sc, { win = null, transport = 'ssh' } = {}) => {
  const m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport }), dataPlaneOn: () => false });
  m._run = (id, cmd) => new Promise((resolve, reject) => { sc.calls.push(cmd); execFile('sh', ['-c', cmd], { env: env(sc), encoding: 'buffer', timeout: 20000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out))); });
  m._spawn = (id, cmd) => { sc.calls.push(cmd); return spawn('sh', ['-c', cmd], { env: env(sc) }); };
  m.info = async (id, p) => ({ isDirectory: fs.statSync(p).isDirectory() });
  m._win = async () => win;
  return m;
};
const agent = (sc) => ({ status: () => ({ info: { platform: 'win32', capabilities: ['fs-portable'] } }),
  fsStat: async (p) => { sc.calls.push(`stat ${p}`); if (!fs.existsSync(p)) throw new Error(`ENOENT: no such file or directory, stat '${p}'`); return { stat: {} }; },
  fsCopy: async (p, to) => { sc.calls.push(`device copy ${p} ${to}`); fs.cpSync(p, to, { recursive: true, force: false, errorOnExist: false }); return {}; },   // the device's own copy (src/agentd/agentd.js fs-portable)
  fsMove: async (p, to) => { sc.calls.push(`device move ${p} ${to}`); if (fs.existsSync(to)) throw Object.assign(new Error('already exists: ' + to), { code: 'EEXIST' }); fs.renameSync(p, to); return {}; } });
const pool = (W) => ({ call: async (op, x) => W.runOp(op, x).result });
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
const call = async (fn, body, { rfs = null, W = W_LIVE, P = null, op = null } = {}) => { const res = answer(); try { await fn({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: P || pool(W) } }, ...(op ? { _transferOp: op } : {}) }, res); } catch (e) { res.threw = e.message; } return res; };
try {
  console.log('① THIS machine: a FOLDER moved with Overwrite onto one that stands — ONE merge (what only the destination holds STAYS), the source gone after');
  {
    const sc = scene(), res = await call(LIVE.__doMove, { src: sc.from, dest: sc.site, overwrite: true });
    const REPLACE = anchored(SFW, '{ const r = moveMerge(src, dest, tag, { cancel, shown, plain: true }); return', '{ fs.rmSync(dest, { recursive: true, force: true }); fs.renameSync(src, dest); const r = { kept: [] }; return', 'the folder replaced (the round-2 form\'s word)');
    const r = scene(); await call(LIVE.__doMove, { src: r.from, dest: r.site, overwrite: true }, { W: worker(REPLACE, 'w-replace') });
    ok(res.code === 200 && read(path.join(sc.site, 'x.txt')) === 'new x\n' && read(path.join(sc.site, 'sub/y.txt')) === 'new y\n' && read(path.join(sc.site, 'keep.txt')) === 'kept\n' && !fs.existsSync(sc.from) && !fs.readdirSync(sc.home).some((n) => /\.vs-/.test(n))
      && read(path.join(r.site, 'keep.txt')) === null,
      `merged: x.txt replaced, sub/y.txt added, keep.txt STAYS, the source gone, nothing left beside it; RED (the folder replaced, in a copy): keep.txt GONE`, res.body);
  }
  console.log('② THIS machine: a FILE moved with Overwrite onto a folder — refused by name before anything moved, the source kept');
  {
    const sc = scene(), f = path.join(sc.home, 'note.txt'); fs.writeFileSync(f, 'a note\n');
    const res = await call(LIVE.__doMove, { src: f, dest: sc.site, overwrite: true });
    // 主开发 r7147: the refusal travels as a CODE the page words (kind_stands {name, kind}), with its zh / ja rows; RED: the code cut
    const zhT = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), jaT = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const KS = ['{name} is a folder, not a file — nothing was replaced', '{name} is a file, not a folder — nothing was replaced', '{name} is a link, not a folder (a copy never writes through a link) — nothing was replaced'];
    const NO_CODE = anchored(FILES, "    res.status(e.status || 400).json({ error: e.message, ...kindStands(e), ...mergeStopped(e) });\n  } finally { stop?.(); }", "    res.status(e.status || 400).json({ error: e.message, ...mergeStopped(e) });\n  } finally { stop?.(); }", 'the kind conflict as a code (主开发 r7823: the copy\'s catch and the move\'s end alike now — the code cut on both, the defect whole)', { count: 2 });
    const r2 = scene(), f2 = path.join(r2.home, 'note.txt'); fs.writeFileSync(f2, 'a note\n'); const red2 = await call(routes(NO_CODE, 'no-kind-code').__doMove, { src: f2, dest: r2.site, overwrite: true });
    ok(res.body && res.body.code === 'kind_stands' && res.body.params && res.body.params.name === 'site' && res.body.params.kind === 'folder' && KS.every((k) => zhT.includes(`${JSON.stringify(k)}: "`) && jaT.includes(`${JSON.stringify(k)}: "`)) && red2.code === 400 && !red2.body.code,
      `the refusal's code: ${JSON.stringify({ code: res.body && res.body.code, params: res.body && res.body.params })} — its three sentences keyed in zh and ja; RED (the code cut, in a copy): the page reads English (${JSON.stringify(red2.body)})`);
    ok(res.code === 400 && /site is a folder, not a file — nothing was replaced/.test(String(res.body && res.body.error)) && read(f) === 'a note\n' && read(path.join(sc.site, 'keep.txt')) === 'kept\n', `«${res.body && res.body.error}» (a witness: the merge's own refusal, read before anything)`, res.body);
  }
  // ③ (主开发 r7001 (1)): THIS machine's copy with Replace that stops in the middle says what had landed in lane bl-vault's words (r6651 (6):
  // (round 3's second follow, r7340: now every road's ONE sentence «landed N of M in …: <file>: <why>»), never round 3's recount: its legs and its RED
  // are test-person-file-sync's (midRun: a link appearing mid-merge, a second file's sync failing — placed, so the order is the scene's own)
  console.log('③ THIS machine: a copy with Overwrite that stops in the middle says what had landed — lane bl-vault\'s words (r6651 (6), r7001 (1)): its legs are test-person-file-sync\'s midRun');
  console.log('④ ONE ssh machine: a folder copied onto one that stands — ASKED first (409); with Overwrite merged THERE, never nested');
  {
    const sc = scene(), m = machine(sc);
    const ask = await call(LIVE.__doCopy, { host: 'm1', src: sc.from, dest: sc.site }, { rfs: m });
    const res = await call(LIVE.__doCopy, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m });
    const CP_RN = anchored(FILES, "      if (await R.fs.standsAt(R.host, to)) {\n        { const no = sameHostDoor(from, to, false); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question\n        { const no = await sameHostChain(R, from, to, false, await R.fs.info(R.host, from).then((i) => i.isDirectory, () => true)); if (no) return res.status(400).json(no); }   // law (B): the machine's own answer (a source info cannot read: worded as a folder)\n        if (!req.body.overwrite) return res.status(409).json({ error: 'exists', dest: to });\n        const m = await sameHostMerge(R, { from, to, move: false, op });\n        return res.status(m.status).json(m.body);\n      }\n", '', 'the ssh copy asked and merged');
    const CP_RN_WHOLE = anchored(CP_RN, '      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });\n      return res.status(sc.status).json(sc.body);\n', '      return res.json(await R.fs.copy(R.host, from, to));\n', 'the release\'s copy to a new name there (row B-420a staged it)');
    const r = scene(), red = await call(routes(CP_RN_WHOLE, 'cp-rn').__doCopy, { host: 'm1', src: r.from, dest: r.site, overwrite: true }, { rfs: machine(r) });
    ok(ask.code === 409 && ask.body.error === 'exists' && res.code === 200 && read(path.join(sc.site, 'x.txt')) === 'new x\n' && read(path.join(sc.site, 'sub/y.txt')) === 'new y\n' && read(path.join(sc.site, 'keep.txt')) === 'kept\n' && !fs.existsSync(path.join(sc.site, 'proj')) && fs.existsSync(sc.from) && !stages(sc.site).length
      && red.code === 200 && read(path.join(r.site, 'proj', 'x.txt')) === 'new x\n' && read(path.join(r.site, 'x.txt')) === 'old x\n',
      `409, then merged there (x.txt replaced, keep.txt stays, no «proj» inside, the source kept: a copy), no stage left; RED (the release's cp -rn, in a copy): NESTED as site/proj, x.txt not replaced`, { ask: ask.body, res: res.body });
  }
  console.log('⑤ ONE ssh machine: a FILE copied with Overwrite — onto a file, replaced whole; onto a folder, refused by name');
  {
    const sc = scene(), m = machine(sc), f = path.join(sc.home, 'note.txt'), g = path.join(sc.home, 'other.txt'); fs.writeFileSync(f, 'the new note\n'); fs.writeFileSync(g, 'the old note\n');
    const a = await call(LIVE.__doCopy, { host: 'm1', src: f, dest: g, overwrite: true }, { rfs: m }), b = await call(LIVE.__doCopy, { host: 'm1', src: f, dest: sc.site, overwrite: true }, { rfs: m });
    ok(a.code === 200 && read(g) === 'the new note\n' && read(f) === 'the new note\n' && !fs.readdirSync(sc.home).some((n) => /\.vs-partial/.test(n)) && b.code === 400 && /a folder stands at .*site: a file is not copied over it/.test(String(b.body && b.body.error)) && read(path.join(sc.site, 'keep.txt')) === 'kept\n',
      `replaced whole (no partial left); onto a folder «${b.body && b.body.error}» (a witness: the file road's own check)`, { a: a.body, b: b.body });
  }
  console.log('⑥ ONE ssh machine: a folder MOVED with Overwrite onto one that stands — merged THERE, the source removed only after; a skipped earlier stage keeps it, said');
  {
    const sc = scene(), m = machine(sc), res = await call(LIVE.__doMove, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m });
    const MV_N = anchored(FILES, "        if (!req.body.overwrite) return res.status(409).json({ error: 'exists', dest: to });\n        const m = await sameHostMerge(R, { from: remotePath(req.body.src), to, move: true, op });\n        return res.status(m.status).json(m.body);\n      }\n", "      }\n", 'the ssh move merged');
    const r = scene(), red = await call(routes(anchored(MV_N, "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the release\'s move to a new name there (the follow carried it)'), 'mv-n').__doMove, { host: 'm1', src: r.from, dest: r.site, overwrite: true }, { rfs: machine(r) });
    const k = scene(); tree(k.from, { '.vs-partial-x/g.txt': 'not content\n' });
    const kept = await call(LIVE.__doMove, { host: 'm1', src: k.from, dest: k.site, overwrite: true }, { rfs: machine(k) });
    const SWEEP = anchored(FILES, "  if (move && notes.some((n) => n.code === 'stage_skipped')) notes.push({ code: 'source_kept', name: base, dest: to });\n  else if (move)", '  if (move)', 'a move that skipped keeps its source');
    const k0 = scene(); tree(k0.from, { '.vs-partial-x/g.txt': 'not content\n' });
    await call(routes(SWEEP, 'sweep').__doMove, { host: 'm1', src: k0.from, dest: k0.site, overwrite: true }, { rfs: machine(k0) });
    const said = kept.body && Array.isArray(kept.body.notes) && kept.body.notes.find((n) => n.code === 'source_kept');
    ok(res.code === 200 && read(path.join(sc.site, 'x.txt')) === 'new x\n' && read(path.join(sc.site, 'keep.txt')) === 'kept\n' && !fs.existsSync(sc.from) && !fs.existsSync(path.join(sc.site, 'proj'))
      && red.code === 200 && fs.existsSync(path.join(r.site, 'proj', 'x.txt'))
      && kept.code === 200 && !!said && read(path.join(k.from, '.vs-partial-x', 'g.txt')) === 'not content\n' && !fs.existsSync(k0.from),
      `merged there, the source gone after; RED (B-6821's road without its refusal: mv -n, in a copy): moved INSIDE as site/proj; a skipped stage: the source KEPT, said (${JSON.stringify(said)}); RED (the keep cut): the source removed — the skipped entry LOST`, { res: res.body, kept: kept.body });
  }
  console.log('⑦ ONE ssh machine: a MOVE whose source cannot be read whole there — said, and the source KEPT (never a move that lost a file)');
  if (ROOTED) console.log('    · ⑦ SKIP — run as root, a file its owner may not read is read all the same');
  else {
    const sc = scene(), m = machine(sc), bad = path.join(sc.from, 'sub', 'y.txt'); fs.chmodSync(bad, 0o000);
    const res = await call(LIVE.__doMove, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m });
    const NO_SRC = anchored(FILES, ' || echo "VS-SRC-FAILED $?" >&2; } | ( ${merge} ); fi`;', '; } | ( ${merge} ); fi`;', 'the source tar\'s failure said');   // B-3972 (ii-b): the reader and the merge one script
    const r = scene(), rb = path.join(r.from, 'sub', 'y.txt'); fs.chmodSync(rb, 0o000);
    const red = await call(routes(NO_SRC, 'no-src').__doMove, { host: 'm1', src: r.from, dest: r.site, overwrite: true }, { rfs: machine(r) });
    const keptY = fs.existsSync(bad); if (keptY) fs.chmodSync(bad, 0o644);
    ok(res.code === 400 && /the source could not be read whole on that machine .*the move kept its source/.test(String(res.body && res.body.error)) && keptY && fs.existsSync(sc.from)
      && red.code === 200 && !fs.existsSync(r.from) && !fs.existsSync(path.join(r.site, 'sub', 'y.txt')),
      `«${res.body && res.body.error}», y.txt still in the source; RED (the source tar's failure unsaid, in a copy): «done», the source removed — y.txt LOST`, { res: res.body, red: red.body });
  }
  console.log('⑧ a machine served by its DEVICE AGENT (a Windows machine\'s own fs ops; r6339): its copy without Replace stays the release\'s (no question); Replace refused by name, teaching; its move refused at once, never asked');
  {
    const sc = scene(), a = agent(sc), m = machine(sc, { win: a });
    const plain = await call(LIVE.__doCopy, { host: 'm1', src: sc.from, dest: sc.site }, { rfs: m });
    const s2 = scene(), m2 = machine(s2, { win: agent(s2) }), rep = await call(LIVE.__doCopy, { host: 'm1', src: s2.from, dest: s2.site, overwrite: true }, { rfs: m2 });
    const s3 = scene(), m3 = machine(s3, { win: agent(s3) }), mv = await call(LIVE.__doMove, { host: 'm1', src: s3.from, dest: s3.site }, { rfs: m3 });
    const NO_REFUSAL = anchored(FILES, "        if (req.body.overwrite && await R.fs.standsAt(R.host, to)) { const keeps = await winRoad(R); return res.status(400).json(", "        if (false) { const keeps = await winRoad(R); return res.status(400).json(", 'the device road\'s Replace refused');
    const r = scene(), red = await call(routes(NO_REFUSAL, 'no-refusal').__doCopy, { host: 'm1', src: r.from, dest: r.site, overwrite: true }, { rfs: machine(r, { win: agent(r) }) });
    const teaches = (b) => /rename or remove the one standing there first, or copy (it )?without Replace, which adds the new files and keeps those standing/.test(String(b && b.error));
    ok(plain.code === 200 && sc.calls.some((c) => c.startsWith('device copy')) && read(path.join(sc.site, 'x.txt')) === 'old x\n' && read(path.join(sc.site, 'sub/y.txt')) === 'new y\n'
      && rep.code === 400 && rep.body.code === 'replace_not_here' && teaches(rep.body) && !s2.calls.some((c) => c.startsWith('device copy')) && read(path.join(s2.site, 'x.txt')) === 'old x\n'
      && mv.code === 400 && mv.body.code === 'move_target_stands' && teaches(mv.body) && !s3.calls.some((c) => c.startsWith('device move'))
      && red.code === 200 && read(path.join(r.site, 'x.txt')) === 'old x\n',
      `without Replace: the device's own copy (adds the new, keeps x.txt), no question; with Replace: «${rep.body && rep.body.error}», nothing sent; a move: refused at once (no 409); RED (the refusal cut, in a copy): «Replace» answered DONE with x.txt NOT replaced — the word untrue`, { plain: plain.body, rep: rep.body, mv: mv.body });
  }
  console.log('⑨ the page: ONE «Overwrite?» with the merge words on every road that asks; the replace words retired; the device road\'s two refusals worded by code — en / zh / ja');
  {
    const OPS = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8'), zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const MERGE_W = 'A folder is merged: files with the same name are replaced; every other file in it stays.';   // the pick form (主开发 r8132): the sentence alone, after the ONE shared half (src/lib/upload-ask.js standsWords)
    const REPLACE_W = 'A folder is replaced: the one standing here is removed once the moved one has landed.';   // stale-pins: kept — an absence check: the replace words are retired
    const keyed = (d, w) => d.includes(`${JSON.stringify(w)}: "`);
    ok(OPS.includes(`message: standsWords([dest.split('/').pop()]) + (folder ? (/^(zh|ja)/.test(resolveLang()) ? '' : ' ') + t('${MERGE_W}') : '')`) && !OPS.includes(REPLACE_W) && !zh.includes(REPLACE_W) && !ja.includes(REPLACE_W) && !OPS.includes('const replaces =') && keyed(zh, MERGE_W) && keyed(ja, MERGE_W),   // stale-pins: kept — an absence check: the retired module, its words
      'one question, the merge words; the replace words gone from the page and both dictionaries (the device road\'s refusal words: test-remote-move-host ⑩)');
  }
  console.log('⑩ ONE ssh machine (fresh read 3, M1 / S10): a destination AT or INSIDE the source refused before any question; a path neither absolute nor at the home refused by name; a move onto itself is nothing to do');
  {
    const sc = scene(), m = machine(sc), inner = path.join(sc.from, 'inner', 'proj'); tree(inner, { 'z.txt': 'inner z\n' });
    const mv = await call(LIVE.__doMove, { host: 'm1', src: sc.from, dest: inner, overwrite: true }, { rfs: m });
    const cp = await call(LIVE.__doCopy, { host: 'm1', src: sc.from, dest: inner, overwrite: true }, { rfs: m });
    const same = await call(LIVE.__doMove, { host: 'm1', src: sc.from, dest: sc.from + '/', overwrite: true }, { rfs: m });
    const rel = await call(LIVE.__doMove, { host: 'm1', src: 'proj', dest: sc.site, overwrite: true }, { rfs: m });
    const merged = sc.calls.some((c) => /tar -cf/.test(c));
    // RED: the door cut, the merge a recorder (a plant: nothing is merged into itself here) — the move into itself WENT to the merge
    const RECORD = anchored(anchored(anchored(FILES, "        { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question\n", '', 'the move\'s door'),
      "        { const no = await sameHostChain(R, remotePath(req.body.src), to, true, await R.fs.info(R.host, remotePath(req.body.src)).then((i) => i.isDirectory, () => true)); if (no) return res.status(400).json(no); }   // law (B): the machine's own answer (a source info cannot read: worded as a folder)\n", '', 'the move\'s chain (law (B))'),
      'async function sameHostMerge(R, { from, to, move, op }) {', 'async function sameHostMerge(R, { from, to, move, op }) { return { status: 299, body: { merged: to } };', 'the merge a recorder (a plant)');
    const r = scene(), rinner = path.join(r.from, 'inner', 'proj'); tree(rinner, { 'z.txt': 'inner z\n' });
    const red = await call(routes(RECORD, 'no-door').__doMove, { host: 'm1', src: r.from, dest: rinner, overwrite: true }, { rfs: machine(r) });
    ok(mv.code === 400 && mv.body.error === 'cannot move a folder into itself' && cp.code === 400 && cp.body.error === 'cannot copy a folder into itself' && same.code === 200 && rel.code === 400 && rel.body.code === 'path_not_rooted'
      && !merged && read(path.join(sc.from, 'x.txt')) === 'new x\n' && read(path.join(inner, 'z.txt')) === 'inner z\n' && !stages(inner).length && red.code === 299,
      `«${mv.body && mv.body.error}» / «${cp.body && cp.body.error}», nothing read or moved; onto itself: nothing to do; «${rel.body && rel.body.error}»; RED (the door cut, in a copy): the move into itself went to the merge (${red.code})`, { mv: mv.body, cp: cp.body, same: same.body, rel: rel.body });
  }
  console.log('⑪ a DIALLED machine (fresh read 3, M4): Replace refused by name WITHOUT the copy-without-Replace advice (its copy is `cp -rn`: onto a folder it nests) — the copy and the move');
  {
    const sc = scene(), m = machine(sc, { transport: 'dial' });
    const rep = await call(LIVE.__doCopy, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m });
    const s2 = scene(), mv = await call(LIVE.__doMove, { host: 'm1', src: s2.from, dest: s2.site }, { rfs: machine(s2, { transport: 'dial' }) });
    const ADVISE = anchored(FILES, "first${keeps ? ', or copy without Replace, which adds the new files and keeps those standing' : ''}`", "first, or copy without Replace, which adds the new files and keeps those standing`", 'the copy advice only where it is true');
    const r = scene(), red = await call(routes(ADVISE, 'advise').__doCopy, { host: 'm1', src: r.from, dest: r.site, overwrite: true }, { rfs: machine(r, { transport: 'dial' }) });
    const bare = (b) => /rename or remove the one standing there first$/.test(String(b && b.error)) && b.params && b.params.keeps === false;
    ok(rep.code === 400 && rep.body.code === 'replace_not_here' && bare(rep.body) && mv.code === 400 && mv.body.code === 'move_target_stands' && bare(mv.body) && read(path.join(sc.site, 'x.txt')) === 'old x\n'
      && red.code === 400 && /copy without Replace/.test(String(red.body && red.body.error)),
      `«${rep.body && rep.body.error}» / «${mv.body && mv.body.error}» (keeps: false — the page words it without the advice); RED (the advice everywhere, in a copy): «${red.body && red.body.error}» — untrue there`, { rep: rep.body, mv: mv.body });
  }
  console.log('⑫ ONE ssh machine (fresh read 3, S1): a folder bigger than a pipe copied with Replace onto a FILE — the merge\'s own refusal alone, never «the source could not be read»');
  {
    const big = Buffer.alloc(2 * 1024 * 1024, 120), run = async (text, tag) => { const sc = scene(), to = path.join(sc.home, 'flat'); fs.writeFileSync(to, 'a file the person keeps\n'); fs.writeFileSync(path.join(sc.from, 'big.bin'), big); const res = await call(routes(text, tag).__doCopy, { host: 'm1', src: sc.from, dest: to, overwrite: true }, { rfs: machine(sc) }); return { res, kept: read(to) === 'a file the person keeps\n' }; };
    const live = await run(FILES, 'own-words');
    const FIRST = anchored(FILES, "if (srcFailed && [0, 4, 6].includes(code) && !stopped.cancelled) return", "if (srcFailed) return", 'the source said only when the merge took the archive');
    const red = await run(FIRST, 'src-first');
    ok(live.res.code === 400 && /^a file stands at \S*\/flat: a folder is not copied over it$/.test(String(live.res.body && live.res.body.error)) && live.kept && red.res.code === 400 && /^the source could not be read whole/.test(String(red.res.body && red.res.body.error)),
      `«${live.res.body && live.res.body.error}», the file kept; RED (the source read first, in a copy): «${red.res.body && red.res.body.error}» — blamed the source, «what landed stays» with nothing landed`, { live: live.res.body, red: red.res.body });
  }
  console.log('⑬ THIS machine (fresh read 3, S6): a folder moved onto a folder ABOVE it that it holds again (x/x/x) — refused by name, nothing moved; never a file landed inside the folder then removed');
  {
    const sc = scene(), a = path.join(sc.home, 'x'), src = path.join(a, 'x'); tree(src, { 'x/g.txt': 'g\n', 'h.txt': 'h\n' });
    const res = await call(LIVE.__doMove, { src, dest: a, overwrite: true });
    const OPEN = anchored(anchored(SFW, "if (again) throw Object.assign(", "if (false) throw Object.assign(", 'a destination above that the walk reaches the source through'),
      "  if (!o.keepSource) { const drop = ", "  if (!o.keepSource) { fs.rmSync(src, { recursive: true, force: true }); } if (false) { const drop = ", 'the source removed whole (the round-3 form, before its rmdir-only removal)');
    const r = scene(), ra = path.join(r.home, 'x'), rsrc = path.join(ra, 'x'); tree(rsrc, { 'x/g.txt': 'g\n', 'h.txt': 'h\n' });
    const red = await call(LIVE.__doMove, { src: rsrc, dest: ra, overwrite: true }, { W: worker(OPEN, 'w-above') });
    const gone = (root) => !fs.readdirSync(root, { recursive: true }).some((n) => String(n).endsWith('g.txt'));
    ok(res.code === 400 && /holds x again: the merge would land files inside the folder it removes — nothing was moved$/.test(String(res.body && res.body.error)) && read(path.join(src, 'x', 'g.txt')) === 'g\n' && read(path.join(src, 'h.txt')) === 'h\n'
      && gone(ra),
      `«${res.body && res.body.error}»; RED (the guard cut and the round-3 removal, in a copy): g.txt landed inside the source and was removed with it (${red.code})`, { res: res.body, red: red.body });
  }
  console.log('⑭ THIS machine (fresh read 3, S7): a file written into the source WHILE it moved (a plant after the walk) is kept and said — the source\'s emptied folders go one by one, never a recursive removal');
  {
    const PLANT = (text) => anchored(text, '  try { walk(src, dest); } finally {', "  try { walk(src, dest); if (!o.keepSource) fs.writeFileSync(path.join(src, 'late.log'), 'written meanwhile\\n'); } finally {", 'a file written into the source after the walk (a plant)');
    const sc = scene(), res = await call(LIVE.__doMove, { src: sc.from, dest: sc.site, overwrite: true }, { W: worker(PLANT(SFW), 'w-late') });
    const RM = anchored(PLANT(SFW), "  if (!o.keepSource) { const drop = ", "  if (!o.keepSource) { fs.rmSync(src, { recursive: true, force: true }); } if (false) { const drop = ", 'the source removed whole (the round-3 form)');
    const r = scene(), red = await call(LIVE.__doMove, { src: r.from, dest: r.site, overwrite: true }, { W: worker(RM, 'w-rm') });
    ok(res.code === 200 && read(path.join(sc.from, 'late.log')) === 'written meanwhile\n' && !fs.existsSync(path.join(sc.from, 'sub')) && read(path.join(sc.site, 'sub/y.txt')) === 'new y\n' && Array.isArray(res.body.notes) && res.body.notes.some((n) => n.code === 'source_kept')
      && red.code === 200 && !fs.existsSync(path.join(r.from, 'late.log')),
      `merged; late.log KEPT in the source (its emptied folders gone), said («source_kept»); RED (the source removed whole, in a copy): late.log gone`, { res: res.body, red: red.body });
  }
  console.log('⑮ ONE ssh machine, law (B) (fresh read 3, M1): a destination inside the source named another way (`~` beside an absolute path) — the machine\'s own device:inode chain refuses it, nothing read');
  {
    const sc = scene(), m = machine(sc), inner = path.join(sc.from, 'inner', 'proj'); tree(inner, { 'z.txt': 'inner z\n' });
    const res = await call(LIVE.__doMove, { host: 'm1', src: '~/proj', dest: inner, overwrite: true }, { rfs: m });
    const CUT = anchored(anchored(FILES, "        { const no = await sameHostChain(R, remotePath(req.body.src), to, true, await R.fs.info(R.host, remotePath(req.body.src)).then((i) => i.isDirectory, () => true)); if (no) return res.status(400).json(no); }   // law (B): the machine's own answer (a source info cannot read: worded as a folder)\n", '', 'the move\'s chain (law (B))'),
      'async function sameHostMerge(R, { from, to, move, op }) {', 'async function sameHostMerge(R, { from, to, move, op }) { return { status: 299, body: { merged: to } };', 'the merge a recorder (a plant)');
    const r = scene(), rinner = path.join(r.from, 'inner', 'proj'); tree(rinner, { 'z.txt': 'inner z\n' });
    const red = await call(routes(CUT, 'no-chain').__doMove, { host: 'm1', src: '~/proj', dest: rinner, overwrite: true }, { rfs: machine(r) });
    ok(res.code === 400 && res.body.code === 'into_itself' && /is the folder being moved, or stands inside it: nothing was moved$/.test(String(res.body.error)) && !sc.calls.some((c) => /tar -cf/.test(c)) && read(path.join(sc.from, 'x.txt')) === 'new x\n' && read(path.join(inner, 'z.txt')) === 'inner z\n'
      && red.code === 299,
      `«${res.body && res.body.error}», nothing read; RED (the chain cut, in a copy): the string door let «~/proj» into itself through to the merge (${red.code})`, { res: res.body });
  }
  // 主开发 r7147 (1): LAW (B) IS ONE QUESTION FOR EVERY MOVE WITH REPLACE — two names of ONE folder whose device numbers differ (a second
  // mount of one storage): a stand-in — the second name is a real path through a linked folder (its own lstat a folder), and every stat of
  // a path under it answers another device (a stand-in `stat` on that machine's PATH; this machine's stat placed in-process): the chain
  // cannot see it, only the mark can
  const STAT_BIN = path.join(ROOT, 'bin-stat'); fs.mkdirSync(STAT_BIN, { recursive: true });
  const REAL_STAT = execFileSync('sh', ['-c', 'command -v stat'], { encoding: 'utf8' }).trim();
  fs.writeFileSync(path.join(STAT_BIN, 'stat'), `#!/bin/sh\nlast=; for a; do last=$a; done\ncase "$*" in *%d:%i*) case "$last" in "$ALIAS"|"$ALIAS"/*) r=$(${REAL_STAT} "$@") || exit $?; printf '9999:%s\\n' "\${r#*:}"; exit 0 ;; esac ;; esac\nexec ${REAL_STAT} "$@"\n`); fs.chmodSync(path.join(STAT_BIN, 'stat'), 0o755);
  const aliased = (sc) => { const alias = path.join(sc.d, 'alias'); fs.symlinkSync(sc.home, alias); return alias; };
  const machineEnv = (sc, extra) => { const e = { ...env(sc), ...extra, PATH: `${extra.BIN || STAT_BIN}:${env(sc).PATH}` }; const m = machine(sc);
    m._run = (id, cmd) => new Promise((resolve, reject) => { sc.calls.push(cmd); execFile('sh', ['-c', cmd], { env: e, encoding: 'buffer', timeout: 20000 }, (err, out, er) => (err ? reject(new Error(String(er || '').trim() || err.message)) : resolve(out))); });
    m._spawn = (id, cmd) => { sc.calls.push(cmd); return spawn('sh', ['-c', cmd], { env: e }); };
    return m; };
  // this machine: every stat of a path under the alias answers device 9999 (the async bigint one law (B) reads, the sync one the worker's
  // two-disk compare reads) — placed for the call, put back after
  const placedDevices = async (alias, fn) => {
    const pStat = fs.promises.stat, sStat = fs.statSync, under = (p) => String(p) === alias || String(p).startsWith(alias + '/');
    const other = (st, big) => Object.assign(Object.create(Object.getPrototypeOf(st)), st, { dev: big ? 9999n : 9999 });
    fs.promises.stat = async function placed(p, o) { const st = await pStat.call(fs.promises, p, o); return under(p) ? other(st, !!(o && o.bigint)) : st; };
    fs.statSync = function placedSync(p, o) { const st = sStat.call(fs, p, o); return st && under(p) ? other(st, !!(o && o.bigint)) : st; };
    try { return await fn(); } finally { fs.promises.stat = pStat; fs.statSync = sStat; }
  };
  console.log('⑯ 主开发 r7147 (1)(a): ONE ssh machine — a folder moved with Replace onto ITSELF through a second mount (other device numbers): refused by the mark, nothing merged');
  {
    const sc = scene(), alias = aliased(sc), m = machineEnv(sc, { ALIAS: alias });
    const res = await call(LIVE.__doMove, { host: 'm1', src: sc.from, dest: path.join(alias, 'proj'), overwrite: true }, { rfs: m });
    const merged = (c) => c.calls.some((x) => /VS-MERGE|tar -cf/.test(x));
    // the RED restores this road before the cure WHOLE: the destination's kind not asked (taken for no folder) AND no file's mark — the
    // cure's (1)(c) alone would refuse it too (the two names are equal), so the kind's ask is proven with the file's mark cut beside it
    const KIND_FALSE = anchored(anchored(FILES, 'let destIsDir = false; try { destIsDir = !!(await R.fs.info(R.host, to)).isDirectory; } catch (e) { let there = true; try { there = await R.fs.standsAt(R.host, to); } catch (e2) { return fsErrorBody(e2); } if (there) return fsErrorBody(e); } const no = await moveIntoItself({ inst: R.fs, srcHost: R.host, src: from, destHost: R.host, destPath: to, destIsDir,', 'const no = await moveIntoItself({ inst: R.fs, srcHost: R.host, src: from, destHost: R.host, destPath: to, destIsDir: false,', 'the destination\'s own kind asked'),   // stale-pins: kept — the RED restores the text before r7147
      '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  if (!destIsDir) return null;\n', 'the file\'s mark');   // stale-pins: kept — the RED restores the text before r7147
    const r = scene(), ra = aliased(r), red = await call(routes(KIND_FALSE, 'r3-kind-false').__doMove, { host: 'm1', src: r.from, dest: path.join(ra, 'proj'), overwrite: true }, { rfs: machineEnv(r, { ALIAS: ra }) });
    ok(res.code === 400 && res.body.code === 'into_itself' && !merged(sc) && read(path.join(sc.from, 'x.txt')) === 'new x\n' && read(path.join(sc.from, 'sub/y.txt')) === 'new y\n' && !stages(sc.from).length
      && !(red.code === 400 && red.body && red.body.code === 'into_itself') && merged(r),
      `«${res.body && res.body.error}», nothing sent to merge, the folder whole, no mark left; RED (the road before the cure — its kind not asked, no file's mark — in a copy): not refused — the merge ran into the very folder (${red.code} «${red.body && (red.body.error || 'success')}»)`, { res: res.body, red: red.body });
  }
  console.log('⑰ 主开发 r7147 (1)(b): THIS machine — a folder moved with Replace onto ITSELF through a second mount: refused by the mark before the worker moves a byte');
  {
    const sc = scene(), alias = aliased(sc), res = await placedDevices(alias, () => call(LIVE.__doMove, { src: sc.from, dest: path.join(alias, 'proj'), overwrite: true }));
    const NO_B = anchored(FILES, /    if \(overwrite\) \{ let dl = null; try \{ dl = await fs\.promises\.lstat\(d\); \}[^\n]*\n/, '', 'law (B) on this machine\'s move');   // stale-pins: kept — the RED cuts the question
    const r = scene(), ra = aliased(r), red = await placedDevices(ra, () => call(routes(NO_B, 'r3-no-b').__doMove, { src: r.from, dest: path.join(ra, 'proj'), overwrite: true }));
    ok(res.code === 400 && res.body.code === 'into_itself' && read(path.join(sc.from, 'x.txt')) === 'new x\n' && read(path.join(sc.from, 'sub/y.txt')) === 'new y\n' && !stages(sc.from).length
      && read(path.join(r.from, 'x.txt')) === null,
      `«${res.body && res.body.error}», the folder whole; RED (the question cut, in a copy): «${red.body && (red.body.error || 'success')}» — x.txt ${fs.existsSync(r.from) ? 'gone from the folder' : 'and the whole folder GONE'}`, { res: res.body, red: red.body });
  }
  console.log('⑱ 主开发 r7147 (1)(c): THIS machine — a FILE moved with Replace onto ITSELF through a second mount: the mark beside it refuses');
  {
    const sc = scene(), alias = aliased(sc), f = path.join(sc.home, 'a.txt'); fs.writeFileSync(f, 'the person\'s file\n');
    const res = await placedDevices(alias, () => call(LIVE.__doMove, { src: f, dest: path.join(alias, 'a.txt'), overwrite: true }));
    const NO_FILE = anchored(FILES, '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  if (!destIsDir) return null;\n', 'the file\'s mark');   // stale-pins: kept — the RED restores the text before r7147
    const r = scene(), ra = aliased(r), rf = path.join(r.home, 'a.txt'); fs.writeFileSync(rf, 'the person\'s file\n');
    const red = await placedDevices(ra, () => call(routes(NO_FILE, 'r3-no-file').__doMove, { src: rf, dest: path.join(ra, 'a.txt'), overwrite: true }));
    ok(res.code === 400 && res.body.code === 'into_itself' && /is the file being moved/.test(res.body.error) && read(f) === 'the person\'s file\n' && !stages(sc.home).length && read(rf) === null,
      `«${res.body && res.body.error}», the file whole; RED (no mark for a file, in a copy): «${red.body && (red.body.error || 'success')}» — the file GONE`, { res: res.body, red: red.body });
  }
  console.log('⑲ 主开发 r7147 (2): ONE ssh machine — a Cancel of a merge whose far disk hangs (its stop mark not written): the child ended by its own handle, «cancelled», the move kept its source');
  {
    const BIN = path.join(ROOT, 'bin-stall'); fs.mkdirSync(BIN, { recursive: true });
    const REAL_TAR = execFileSync('sh', ['-c', 'command -v tar'], { encoding: 'utf8' }).trim();
    fs.writeFileSync(path.join(BIN, 'tar'), `#!/bin/sh\ncase " $* " in *" -xf "*) if [ -n "\${TAR_STALL-}" ]; then : > "$TAR_STALL.held"; exec sleep 30 </dev/null >/dev/null 2>&1; fi ;; esac\nexec ${REAL_TAR} "$@"\n`); fs.chmodSync(path.join(BIN, 'tar'), 0o755);
    fs.writeFileSync(path.join(BIN, 'stat'), `#!/bin/sh\nexec ${REAL_STAT} "$@"\n`); fs.chmodSync(path.join(BIN, 'stat'), 0o755);
    const turn = () => new Promise((z) => setTimeout(z, 25));
    // the stand-in machine: its merge's extract stalls (a far disk that hangs); a command over its link that writes the stop mark fails (that
    // disk). The stand-in ends its far command as a GROUP when the road ends its child: a real ssh client without a pty does NOT end the far
    // sh that way (it may run on until its next write meets the closed pipe) — which is why the answer says only what the road knows (r7248)
    const run = async (text, tag) => {
      const sc = scene(), H = path.join(ROOT, `stall-${tag}`), m = machineEnv(sc, { BIN, TAR_STALL: H }), kids = [], grs = [];
      const run0 = m._run; m._run = (id, cmd) => (/\/stop'?$|\/stop |"\$k\/stop"/.test(cmd) ? Promise.reject(new Error('ssh: connect to host m1: the far disk does not answer')) : run0(id, cmd));
      const spawn0 = m._spawn; m._spawn = (id, cmd) => { sc.calls.push(cmd); const c = spawn('sh', ['-c', cmd], { env: { ...env(sc), PATH: `${BIN}:${env(sc).PATH}`, TAR_STALL: H }, detached: true }); const g = holdGroup(c); c.kill = (sig) => (c.exitCode !== null || c.signalCode !== null ? false : g ? signalGroup(g, sig || 'SIGTERM').ok : Object.getPrototypeOf(c).kill.call(c, sig || 'SIGTERM')); kids.push(c); grs.push(g); return c; };   // r12450: the product's kill reaches the GROUP through its record, ONE signal; r12476 (2): a reaped handle's kill answers false and signals nothing, as a real child's does
      const op = { done: 0, total: 0, status: 'running', cancel: null }, facts = [];
      const pending = call(routes(text, tag).__doMove, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m, op }).then((r) => { facts.push('answer'); return r; });
      for (let i = 0; i < 400 && !fs.existsSync(`${H}.held`); i++) await turn();   // the stall reached: a fact, a ceiling of turns
      facts.push(fs.existsSync(`${H}.held`) ? 'stalled' : 'never-stalled');
      op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel && op.cancel(); } catch { }   // the DELETE route's own three steps
      for (let i = 0; i < 40 && !facts.includes('answer'); i++) await turn();   // the answer awaited — 1 s: a rescue for the RED (its stall
      // holds 30 s), never the judge: the live's words say the road ended its child, whenever its answer came
      // r12433: the rescue's group end goes through each record; no record: the handle's own kill (never the stand-in's group kill)
      const endHeld = () => kids.forEach((c, i) => { if (grs[i]) endGroup(grs[i], 'SIGKILL'); else { try { Object.getPrototypeOf(c).kill.call(c, 'SIGKILL'); } catch { } } });
      if (!facts.includes('answer')) { facts.push('ceiling'); endHeld(); }
      const res = await pending;
      endHeld();   // r12476 (3): every held group ends at the scene's close, so a member that ignores the polite signal never stands for its thirty seconds
      return { facts, res, src: read(path.join(sc.from, 'x.txt')), status: op.status };
    };
    const live = await run(FILES, 'r3-cancel-live');
    const WAITS = anchored(FILES, '.catch(endChild); const t = setTimeout(endChild, CANCEL_END_MS); if (t.unref) t.unref(); child.once(\'close\', () => clearTimeout(t)); }; }', '.catch(() => { for (const x of [child.stdin, child.stdout, child.stderr]) { try { x && x.destroy(); } catch { } } }); }; }', 'the child ended by its handle');   // stale-pins: kept — the RED restores the text before r7147
    const red = await run(WAITS, 'r3-cancel-red');
    ok(live.facts[0] === 'stalled' && live.res.code === 400 && live.res.body.cancelled === true && /^cancelled: the hub ended its link to the merge into \S+ on that machine — that merge may still be ending there; the move kept its source$/.test(live.res.body.error) && live.src === 'new x\n'
      && red.facts[0] === 'stalled' && !/ended its link/.test(String(red.res.body && red.res.body.error)),
      `the Cancel (${live.facts.join(' → ')}): «${live.res.body && live.res.body.error}», the source whole; RED (round 3's Cancel: its streams closed only, in a copy): ${red.facts.join(' → ')} «${red.res.body && (red.res.body.error || 'success')}» — never ended by the road`, { live: live.res.body, red: red.res.body });
  }
  console.log('⑳ 主开发 r7147 (3): THIS machine — a move with Replace across disks takes the landing\'s deadline, and a stop at it says what stands where');
  {
    const seen = {};
    const stalled = { call: async (op, x, o) => { if (op === 'move') { seen.timeoutMs = o && o.timeoutMs; throw Object.assign(new Error('Storage not responding (operation timed out).'), { status: 503, safeFsTimeout: true, deadline: true }); } return W_LIVE.runOp(op, x).result; } };
    const sc = scene(), res = await call(LIVE.__doMove, { src: sc.from, dest: sc.site, overwrite: true }, { P: stalled });
    const BARE = anchored(anchored(FILES, /    if \(overwrite && e && e\.deadline\) return res\.status\(400\)[^\n]*\n/, '', 'the stop said'),   // stale-pins: kept — the RED cuts the words
      "moved = await sfs(req).call('move', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d }, overwrite ? { timeoutMs: LAND_MS } : {});",
      "moved = await sfs(req).call('move', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d });", 'the landing\'s deadline');   // the MOVE's own call: the copy with Replace takes the deadline too (r7516)
    const rseen = {}; const rstalled = { call: async (op, x, o) => { if (op === 'move') { rseen.timeoutMs = o && o.timeoutMs; throw Object.assign(new Error('Storage not responding (operation timed out).'), { status: 503, safeFsTimeout: true, deadline: true }); } return W_LIVE.runOp(op, x).result; } };
    const r = scene(), red = await call(routes(BARE, 'r3-move-bare').__doMove, { src: r.from, dest: r.site, overwrite: true }, { P: rstalled });
    ok(seen.timeoutMs === 600000 && res.code === 400 && /^the move into \S+ did not end within 10 minutes and was stopped: what it had moved stands there, the rest stays where it was$/.test(String(res.body && res.body.error)) && res.body.code === 'merge_deadline' && res.body.params && res.body.params.verb === 'move' && res.body.params.min === 10   // r7823 (2): coded, ONE path
      && rseen.timeoutMs === undefined && /^Storage not responding/.test(String(red.body && red.body.error)),
      `asked with the landing's ${seen.timeoutMs} ms; a stop at it: «${res.body && res.body.error}»; RED (the pool's deadline and words, in a copy): «${red.body && red.body.error}»`, { res: res.body, red: red.body });
  }

  console.log('㉑ 主开发 r7248 («unknown refuses» made whole): a move with Replace whose destination cannot be read — for another reason than «not there» — answers the storage\'s own refusal, on THIS machine and on ONE ssh machine; nothing moved');
  {
    const eio = () => Object.assign(new Error('EIO: i/o error, lstat'), { code: 'EIO', errno: -5, syscall: 'lstat' });
    // THIS machine: the law (B) look at the destination meets an EIO (a mount that drops) — the pool's worker is never asked to move
    const here = async (text, tag) => {
      const sc = scene(), ops = [], l0 = fs.promises.lstat;
      const P = { call: async (op, x) => { ops.push(op); return W_LIVE.runOp(op, x).result; } };
      fs.promises.lstat = function (p, ...a) { return String(p) === sc.site ? Promise.reject(eio()) : l0.call(fs.promises, p, ...a); };
      try { return { res: await call(routes(text, tag).__doMove, { src: sc.from, dest: sc.site, overwrite: true }, { P }), ops, src: read(path.join(sc.from, 'x.txt')) }; }
      finally { fs.promises.lstat = l0; }
    };
    const REL = anchored(FILES, "try { dl = await fs.promises.lstat(d); } catch (e) { if (!e || e.code !== 'ENOENT') return res.status(400).json(fsErrorBody(e)); dl = null; }", 'try { dl = await fs.promises.lstat(d); } catch { dl = null; }', 'unknown refuses here');   // stale-pins: kept — the RED restores round 3's catch
    const a = await here(FILES, 'r3f-eio-live'), ra = await here(REL, 'r3f-eio-red');
    ok(a.res.code === 400 && /EIO|i\/o error/i.test(String(a.res.body && a.res.body.error)) && !a.ops.includes('move') && a.src === 'new x\n' && ra.ops.includes('move'),
      `THIS machine: «${a.res.body && a.res.body.error}», the worker never asked (${a.ops.join(' · ') || 'nothing'}), the source whole; RED (round 3's catch: unreadable read as absent, in a copy): the worker asked to move (${ra.ops.join(' · ')})`, { a: a.res.body, ra: ra.res.body });
    // ONE ssh machine: the destination's kind cannot be asked (its info fails) while the machine says it stands — that storage's refusal
    const far = async (text, tag) => {
      const sc = scene(), m = machineEnv(sc, {}), i0 = m.info.bind(m);
      m.info = (id, p) => (String(p).replace(/\/+$/, '') === sc.site ? Promise.reject(new Error('stat: cannot stat ' + sc.site + ': Input/output error')) : i0(id, p));
      const res = await call(routes(text, tag).__doMove, { host: 'm1', src: sc.from, dest: sc.site, overwrite: true }, { rfs: m });
      return { res, src: read(path.join(sc.from, 'x.txt')), site: read(path.join(sc.site, 'x.txt')) };
    };
    const CHAIN = anchored(FILES, 'let destIsDir = false; try { destIsDir = !!(await R.fs.info(R.host, to)).isDirectory; } catch (e) { let there = true; try { there = await R.fs.standsAt(R.host, to); } catch (e2) { return fsErrorBody(e2); } if (there) return fsErrorBody(e); }',
      'const destIsDir = await R.fs.info(R.host, to).then((i) => !!i.isDirectory, () => false);', 'unknown refuses there');   // stale-pins: kept — the RED restores round 3's guess
    const b = await far(FILES, 'r3f-far-live'), rb = await far(CHAIN, 'r3f-far-red');
    ok(b.res.code === 400 && /Input\/output error/.test(String(b.res.body && b.res.body.error)) && b.src === 'new x\n' && b.site === 'old x\n'
      && !(rb.res.code === 400 && /Input\/output error/.test(String(rb.res.body && rb.res.body.error))),
      `ONE ssh machine: «${b.res.body && b.res.body.error}», nothing moved; RED (round 3's guess «a file», in a copy): ${rb.res.code} «${rb.res.body && (rb.res.body.error || 'success')}» — the unknown read as known`, { b: b.res.body, rb: rb.res.body });
  }
  console.log('㉒ 主开发 r7248: THIS machine — a Cancel pressed while law (B)\'s question runs (its mark on a slow mount) is looked at again before the worker: nothing moved');
  {
    const run = async (text, tag) => {
      const sc = scene(), ops = [], l0 = fs.promises.lstat, op = { done: 0, total: 0, status: 'running', cancel: null };
      const P = { call: async (o, x) => { ops.push(o); return W_LIVE.runOp(o, x).result; } };
      fs.promises.lstat = function (p, ...a) { if (String(p) === sc.site && !op.cancelAsked) { op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; } return l0.call(fs.promises, p, ...a); };   // the press lands during the question
      try { return { res: await call(routes(text, tag).__doMove, { src: sc.from, dest: sc.site, overwrite: true }, { P, op }), ops, src: read(path.join(sc.from, 'x.txt')), site: read(path.join(sc.site, 'x.txt')) }; }
      finally { fs.promises.lstat = l0; }
    };
    const NO_LOOK = anchored(FILES, "    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was moved', cancelled: true });\n    const cm = await localCancelMark(overwrite ? op : null);\n", "    const cm = await localCancelMark(overwrite ? op : null);\n", 'the look before the worker');
    const a = await run(FILES, 'r3f-look-live'), r = await run(NO_LOOK, 'r3f-look-red');
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.error === 'cancelled before anything was moved' && !a.ops.includes('move') && a.src === 'new x\n' && a.site === 'old x\n' && r.ops.includes('move'),
      `«${a.res.body && a.res.body.error}», the worker never asked, both folders as they were; RED (the look cut, in a copy): the worker moved (${r.ops.join(' · ')})`, { a: a.res.body, r: r.res.body });
  }

  console.log('㉓ 主开发 r7340 F1 / r7516 (2): THIS machine — a copy with Replace that meets an unreadable file says ONE sentence: what landed of how many, where, the file, why in plain words — never the call\'s words, a source path or a partial\'s name');
  {
    const cp0 = fs.cpSync;
    const run = async (Wk) => {
      const sc = scene(); fs.writeFileSync(path.join(sc.from, 'b.txt'), 'b\n');
      // the system's own refusal of a read, planted at b.txt (a mode 000 file is readable by root: the plant holds on every runner)
      fs.cpSync = function (s, d, ...a) { if (path.basename(String(s)) === 'b.txt') throw Object.assign(new Error(`EACCES: permission denied, copyfile '${s}' -> '${d}'`), { code: 'EACCES', errno: -13, syscall: 'copyfile' }); return cp0.call(fs, s, d, ...a); };
      try { return { res: await call(LIVE.__doCopy, { src: sc.from, dest: sc.site, overwrite: true }, { W: Wk }), sc }; } finally { fs.cpSync = cp0; }
    };
    const RAW = worker(anchored(SFW, "  } catch (e) { if (!landed && !e.cancelled && e && e.refused) throw e; throw plainStop(landed, total, one ? path.dirname(o.shown || dest) : (o.shown || dest), rel, e); }", '  } catch (e) { throw e; }', 'the one sentence'), 'r3f2-raw');
    const a = await run(W_LIVE), r = await run(RAW);
    const err = String(a.res.body && a.res.body.error), p = (a.res.body && a.res.body.params) || {};
    ok(a.res.code === 400 && a.res.body.code === 'merge_stopped' && p.why === 'permission denied' && p.file === 'b.txt' && p.total === 3 && /^landed [0-2] of 3 in .+: b\.txt: permission denied$/.test(err) && !err.includes(a.sc.from) && !/vs-partial|copyfile|EACCES/.test(err) && read(path.join(a.sc.site, 'keep.txt')) === 'kept\n'
      && /copyfile|EACCES/.test(String(r.res.body && r.res.body.error)),
      `«${err}» (coded ${a.res.body && a.res.body.code}, why «${p.why}»); RED (the merge's raw throw, in a copy): «${r.res.body && r.res.body.error}»`, { a: a.res.body, r: r.res.body });
  }
  console.log('㉔ 主开发 r7516 (1): THIS machine — a Cancel in the middle of a merge of many files is read BETWEEN files: nothing more lands after the press, what landed stays, the count said as a Cancel');
  {
    const cp0 = fs.cpSync;
    const run = async (text, tag) => {
      const sc = scene(); for (let i = 0; i < 30; i++) fs.writeFileSync(path.join(sc.from, `f${String(i).padStart(2, '0')}.txt`), `f${i}\n`);
      const op = { done: 0, total: 0, status: 'running', cancel: null }; let n = 0, pressed = -1;
      // the person's press lands right after the tenth file's copy: the DELETE route's own two steps (asked; the road's cancel), its mark written
      fs.cpSync = function (s, d, ...a) { const out = cp0.call(fs, s, d, ...a); if (++n === 10) { pressed = n; op.cancelAsked = true; if (op.cancelMark) fs.writeFileSync(op.cancelMark, ''); } return out; };
      let res; try { res = await call(routes(text, tag).__doCopy, { src: sc.from, dest: sc.site, overwrite: true }, { op }); } finally { fs.cpSync = cp0; }
      const files = []; for (const st = [sc.from]; st.length;) { const q = st.pop(); for (const e of fs.readdirSync(q, { withFileTypes: true })) { const f = path.join(q, e.name); if (e.isDirectory()) st.push(f); else files.push(path.relative(sc.from, f)); } }
      const landed = files.filter((f) => read(path.join(sc.site, f)) === read(path.join(sc.from, f))).length;
      return { res, n, pressed, landed, total: files.length, keep: read(path.join(sc.site, 'keep.txt')) };
    };
    const NOMARK = anchored(FILES, "    try { await sfs(req).call('copy', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d }", "    try { await sfs(req).call('copy', { src: s, dest: d, overwrite: !!overwrite, tag, shown: d }", 'the Cancel\'s mark handed to the worker');
    const a = await run(FILES, 'r3f2-cancel'), r = await run(NOMARK, 'r3f2-nomark');
    const p = (a.res.body && a.res.body.params) || {};
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.code === 'merge_stopped' && p.why === 'cancelled' && p.landed === 10 && a.n === 10 && a.landed === 10 && a.keep === 'kept\n'
      && r.res.code === 200 && r.n === r.total && r.landed === r.total,
      `a Cancel after the tenth of ${a.total} files: «${a.res.body && a.res.body.error}» — ${a.n} copies in all (none after the press), ${a.landed} landed and kept; RED (no mark handed, in a copy): ${r.n} copies, ${r.landed} of ${r.total} landed — the Cancel unattended`, { a: a.res.body, r: r.res.body });
  }
  console.log('㉕ 主开发 r7823 (5): THIS machine — a Cancel pressed while the COPY looks at its destination is looked at again before the worker: nothing copied');
  {
    const run = async (text, tag) => {
      const sc = scene(), ops = [], op = { done: 0, total: 0, status: 'running', cancel: null }, to = path.join(sc.home, 'copy-new'), base = pool(W_LIVE);
      const P = { call: async (o, x, opt) => { ops.push(o); if (o === 'standing' && !op.cancelAsked) { op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; } return base.call(o, x, opt); } };   // the press lands during the destination's look
      const res = await call(routes(text, tag).__doCopy, { src: sc.from, dest: to, overwrite: false }, { P, op });
      return { res, ops, landed: fs.existsSync(to) };
    };
    const NO_LOOK = anchored(FILES, "    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was copied', cancelled: true });   // r7516 (1): a Cancel asked before the worker: nothing copied\n", '', 'the copy\'s look before the worker');
    const a = await run(FILES, 'r3f3-look-live'), r = await run(NO_LOOK, 'r3f3-look-red');
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.error === 'cancelled before anything was copied' && !a.ops.includes('copy') && !a.landed && r.ops.includes('copy'),
      `«${a.res.body && a.res.body.error}», the worker never asked, nothing at the new name; RED (the look cut, in a copy): the worker asked (${r.ops.join(' · ')})`, { a: a.res.body, r: r.res.body });
  }
  console.log('㉖ 主开发 r7823 (1): THIS machine — a copy to a NEW name holds its Cancel: read between files, its stage taken back, never «Cancelled» while it lands whole');
  {
    const cp0 = fs.cpSync;
    const run = async (text, tag) => {
      const sc = scene(); for (let i = 0; i < 30; i++) fs.writeFileSync(path.join(sc.from, `f${String(i).padStart(2, '0')}.txt`), `f${i}\n`);
      const to = path.join(sc.home, 'copy-new'), op = { done: 0, total: 0, status: 'running', cancel: null }; let n = 0;
      // the DELETE route's own steps (asked; held or not; its mark LANDED — in-process the worker is synchronous, so the press writes the
      // mark itself, as the hub's async write lands beside a real worker thread): after the tenth file, or before a whole-tree copy
      const press = () => { op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; if (op.cancelMark) fs.writeFileSync(op.cancelMark, ''); };
      fs.cpSync = function (s, d, ...a) { const whole = !!(a[0] && a[0].recursive); if (whole) press(); const out = cp0.call(fs, s, d, ...a); if (!whole && ++n === 10) press(); return out; };
      let res; try { res = await call(routes(text, tag).__doCopy, { src: sc.from, dest: to, overwrite: false }, { op }); } finally { fs.cpSync = cp0; }
      return { res, n, op, left: fs.readdirSync(sc.home).filter((x) => x.startsWith('copy-new')), whole: fs.existsSync(to) ? fs.readdirSync(to).length : 0 };
    };
    const NOMARK = anchored(FILES, "    const cm = await localCancelMark(op);   // 主开发 r7823 (1)", "    const cm = await localCancelMark(null);   // 主开发 r7823 (1)", 'the plain copy\'s mark');
    const a = await run(FILES, 'r3f3-plain-live'), r = await run(NOMARK, 'r3f3-plain-red');
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.error === 'cancelled before anything was copied' && a.n === 10 && a.left.length === 0 && a.op.status !== 'cancelled'
      && r.res.code === 200 && r.op.status === 'cancelled' && r.whole === 32,
      `a Cancel after the tenth file of a copy to a new name: «${a.res.body && a.res.body.error}» — ${a.n} copies, its stage taken back (${a.left.length} left at the new name), never said «cancelled» while it ran; RED (no mark, in a copy): the op said «${r.op.status}» and the whole folder landed (${r.whole} entries)`, { a: a.res.body, r: r.res.body });
  }
  console.log('㉗ 主开发 r7823 (5): THIS machine — the MOVE with Replace hands its Cancel to the worker: read between files, what moved stays, the count said');
  {
    const rn0 = fs.renameSync;
    const run = async (text, tag) => {
      const sc = scene(); for (let i = 0; i < 30; i++) fs.writeFileSync(path.join(sc.from, `f${String(i).padStart(2, '0')}.txt`), `f${i}\n`);
      const op = { done: 0, total: 0, status: 'running', cancel: null }; let n = 0;
      fs.renameSync = function (s, d, ...a) { const out = rn0.call(fs, s, d, ...a); if (/\/f\d\d\.txt$/.test(String(d)) && ++n === 10) { op.cancelAsked = true; if (op.cancelMark) fs.writeFileSync(op.cancelMark, ''); } return out; };
      let res; try { res = await call(routes(text, tag).__doMove, { src: sc.from, dest: sc.site, overwrite: true }, { op }); } finally { fs.renameSync = rn0; }
      const fx = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /^f\d\d\.txt$/.test(x)).length : 0);
      return { res, n, moved: fx(sc.site), srcLeft: fx(sc.from) };
    };
    const NOMARK = anchored(FILES, "moved = await sfs(req).call('move', { src: s, dest: d, overwrite: !!overwrite, tag, ...(cm.mark ? { cancel: cm.mark } : {}), shown: d }", "moved = await sfs(req).call('move', { src: s, dest: d, overwrite: !!overwrite, tag, shown: d }", 'the move\'s mark handed to the worker');
    const a = await run(FILES, 'r3f3-move-live'), r = await run(NOMARK, 'r3f3-move-red');
    const p = (a.res.body && a.res.body.params) || {};
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.code === 'merge_stopped' && p.why === 'cancelled' && a.moved === 10 && a.srcLeft === 20
      && r.res.code === 200 && r.moved === 30 && r.srcLeft === 0,
      `a Cancel after the tenth file of a move with Replace: «${a.res.body && a.res.body.error}» — ${a.moved} moved and kept there, ${a.srcLeft} still at the source; RED (no mark handed, in a copy): ${r.moved} moved — the Cancel unattended`, { a: a.res.body, r: r.res.body });
  }
  console.log('㉘ 主开发 r12142 (F2, F4): ONE ssh machine — a folder whose paths make the merge\'s command longer than the builder carries is answered in the road\'s own shape, nothing started; both doors (the copy\'s, the move\'s) refuse a source not rooted with nothing sent but the read before them');
  {
    // (a) F2: the folder branch's command built INSIDE the try, as the file branch's — called directly (a handle on a copy). Paths a machine
    // holds (under 4096 bytes, each name under 256) of two-byte letters: each probe before the merge carries one path and fits; the
    // merge carries the source's folder and the destination twice, past the bound — refused by the builder by name, never cut
    const MERGE = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__sameHostMerge = sameHostMerge;   // the suite\'s own handle (this copy only)\n', tag));
    const deep = ('é'.repeat(100) + '/').repeat(19), started = [];
    const R = { host: 'm1', fs: { info: async () => ({ isDirectory: true }), _spawn: (h, c) => { started.push(c); throw new Error('a stand-in: nothing starts here'); } } };
    const args = { from: `/m/${deep}proj`, to: `/d/${deep}site`, move: false };
    const NOTRY = anchored(FILES, "  let child;\n  try { child = R.fs._spawn(R.host, RC.remoteCommand(script, [path.posix.dirname(from.replace(/\\/+$/, '')), base, parent, to, to])); }   // one sh whatever the login shell (M-2)\n  catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }\n",
      "  const child = R.fs._spawn(R.host, RC.remoteCommand(script, [path.posix.dirname(from.replace(/\\/+$/, '')), base, parent, to, to]));   // one sh whatever the login shell (M-2)\n", 'the build inside the try (the form before r12142 F2)');   // stale-pins: kept — the RED restores the form before r12142 F2
    const settle = (pr) => pr.then((v) => ({ v }), (e) => ({ threw: (e && e.message) || String(e) }));
    const live = await settle(MERGE(FILES, 'f2-live').__sameHostMerge(R, args)), red = await settle(MERGE(NOTRY, 'f2-red').__sameHostMerge(R, args));
    const BOUND = /the command for that machine would be \d+ bytes, over the 65536 it may carry — refused, not cut/;
    const fits = Buffer.byteLength(args.to) < 4096 && Buffer.byteLength(args.from) < 4096;
    ok(fits && live.v && live.v.status === 400 && BOUND.test(String(live.v.body && live.v.body.error)) && !started.length && !!red.threw && BOUND.test(red.threw),
      `the road answers ${live.v && live.v.status} «${live.v && live.v.body && String(live.v.body.error).slice(0, 120)}», nothing started — RED (the build outside the try, a copy): it throws out of the function («${String(red.threw).slice(0, 80)}»)`, { live: live.v || live.threw, red: red.threw || red.v });
    // (b) F4: a source not rooted, the destination standing — each door refuses it by name; what went before it: the «stands there» read
    // alone (each road asks it first). RED (both doors cut, a copy): the relative source goes on to the machine (the chain's probe, its mark)
    const sc = scene(), m = machine(sc);
    const cp = await call(LIVE.__doCopy, { host: 'm1', src: 'proj', dest: sc.site, overwrite: true }, { rfs: m }), cpSent = sc.calls.length;
    const mv = await call(LIVE.__doMove, { host: 'm1', src: 'proj', dest: sc.site, overwrite: true }, { rfs: m }), mvSent = sc.calls.length - cpSent;
    const NODOOR = anchored(anchored(FILES, "        { const no = sameHostDoor(from, to, false); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question\n", '', 'the copy\'s door'),
      "        { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // fresh read 3 (M1, S10): the door before the question\n", '', 'the move\'s door');
    const r = scene(), rm = machine(r), RD = routes(NODOOR, 'r12142-no-door');
    await call(RD.__doCopy, { host: 'm1', src: 'proj', dest: r.site, overwrite: true }, { rfs: rm }); const rcp = r.calls.length;
    await call(RD.__doMove, { host: 'm1', src: 'proj', dest: r.site, overwrite: true }, { rfs: rm }); const rmv = r.calls.length - rcp;
    ok(cp.code === 400 && cp.body.code === 'path_not_rooted' && mv.code === 400 && mv.body.code === 'path_not_rooted' && cpSent === 1 && mvSent === 1 && read(path.join(sc.site, 'x.txt')) === 'old x\n' && read(path.join(sc.from, 'x.txt')) === 'new x\n'
      && rcp > 1 && rmv > 1,
      `the copy «${cp.body && cp.body.error}» and the move (${mv.body && mv.body.code}): ${cpSent} and ${mvSent} command(s) sent, each the «stands there» read — RED (both doors cut, a copy): the relative source sent on, ${rcp} and ${rmv} commands`, { cp: cp.body, mv: mv.body, red: [rcp, rmv] });
  }
  console.log('㉙ 主开发 r13934 / r13935 (FORM H): ONE ssh machine — a folder whose name holds a backslash merged with Replace (the pack from inside: its name never reaches tar); a root that is a LINK refused onto a standing folder in the release\'s words, never followed');
  {
    const run = async (cht, link) => { const sc = scene(), name = link ? 'lnk' : 'a\\b c', src = path.join(sc.home, name), site = path.join(sc.home, 'site');
      if (link) { tree(sc.home, { 'tgt/t.txt': 't\n' }); fs.symlinkSync('tgt', src); } else tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' });
      const res = await call(cht.__doCopy, { host: 'm1', src, dest: site, overwrite: true }, { rfs: machine(sc) });
      return { code: res.code, error: res.body && res.body.error, x: read(path.join(site, 'x.txt')), y: read(path.join(site, 'sub/y.txt')), keep: read(path.join(site, 'keep.txt')), t: read(path.join(site, 't.txt')) }; };
    const RELP = routes(anchored(FILES, "( cd \"$xs\" && cd -- \"./$xB\" && exec tar -cf - . )", '( cd "$xs" && exec tar -cf - "./$xB" )', 'the release pack'), 'h-same-relpack');   // stale-pins: kept — the RED: the release's pack
    const NOL = routes(anchored(FILES, "if [ -L \"$xs/$xB\" ]; then ${linkRoot}; else", 'if false; then :; else', 'the linked root cut'), 'h-same-nolink');   // stale-pins: kept — the RED
    const m1 = await run(LIVE, false), m1r = await run(RELP, false), m2 = await run(LIVE, true), m2r = await run(NOL, true);
    ok(m1.code === 200 && m1.x === 'new x\n' && m1.y === 'new y\n' && m1.keep === 'kept\n' && !(m1r.code === 200 && m1r.x === 'new x\n')
      && m2.code === 400 && /the copy of lnk is a link or a file: it is not merged into the folder/.test(String(m2.error)) && m2.t === null && m2.keep === 'kept\n' && m2r.t === 't\n',
      `a backslash name merged (x.txt ${m1.x === 'new x\n' ? 'replaced' : 'NOT'}, keep.txt ${m1.keep === 'kept\n' ? 'stays' : 'LOST'}) — RED (the release's pack, a copy): «${m1r.error}»; a linked root onto a standing folder: «${m2.error}», nothing of its target landed — RED (its branch cut, a copy): the link FOLLOWED, t.txt ${m2r.t === 't\n' ? 'landed' : 'not landed'}`, { m1, m1r, m2, m2r });
    // 主开发 r13936 (THE MUST) on ONE far machine: a LINK to a folder MOVED to a new name, named «lnk/» — the link moved, its target as written,
    // the folder it pointed to standing whole where it stood. THE RELEASE HELD THIS ROAD ALREADY: sameHostStagedCopy strips its source's slashes
    // itself (主开发 r9578 (4)), so the door is its SECOND guard (the first box reading, c7559133d, showed the door's cut alone forms nothing).
    // RED (BOTH strips cut, a copy): the far staged script is handed «lnk/» and its rename refuses it by itself (GNU and busybox mv: «Not a
    // directory», the 12-19 probe) — the move FAILS where the link moved: what a person meets is a move that should move the link and does
    // not (主开发 r13990). THE HARM'S OWN RED (a folder emptied through a slash-named link) stands on the road where the release did NOT
    // hold: test-folder-copy-merge ㉝ (A) a5, the move between two machines with its far removal run as built; r9578 (4)'s own leg stood
    // when that guard was taken
    const mvl = async (rt) => { const sc = scene(); tree(sc.home, { 'tgt/t.txt': 't\n' }); fs.symlinkSync('tgt', path.join(sc.home, 'lnk'));
      const res = await call(rt.__doMove, { host: 'm1', src: path.join(sc.home, 'lnk') + '/', dest: path.join(sc.home, 'moved') }, { rfs: machine(sc) });
      const lk = (p) => { try { return fs.lstatSync(p).isSymbolicLink() ? fs.readlinkSync(p) : null; } catch { return null; } };
      return { code: res.code, error: res.body && res.body.error, moved: lk(path.join(sc.home, 'moved')), srcLink: lk(path.join(sc.home, 'lnk')), t: read(path.join(sc.home, 'tgt', 't.txt')) }; };
    const m3 = await mvl(LIVE), m3r = await mvl(routes(anchored(anchored(FILES, "const srcAtDoor = (req) => { const b = req && req.body; if (b && typeof b.src === 'string') b.src = slashesOffAtDoor(b.src); };", 'const srcAtDoor = () => { };', 'the door\'s strip'), "  from = String(from).replace(/(.)\\/+$/, '$1'); to = String(to)", '  to = String(to)', 'the staged move\'s own strip (r9578 (4))'), 'h-same-nodoor'));   // stale-pins: kept — the RED
    ok(m3.code === 200 && m3.moved === 'tgt' && m3.srcLink === null && m3.t === 't\n' && !(m3r.moved === 'tgt' && m3r.srcLink === null && m3r.t === 't\n'),
      `r13936: a link moved on one far machine named «lnk/»: «moved» is ${m3.moved === 'tgt' ? 'the link, its target as written' : `NOT the link (${JSON.stringify(m3)})`}, the source link ${m3.srcLink === null ? 'gone' : 'STANDS'}, its folder ${m3.t === 't\n' ? 'whole where it stood' : 'MOVED OR EMPTIED'} — RED (both strips cut, a copy: the door and the staged move's own, r9578 (4); the harm's own red is test-folder-copy-merge ㉝ (A) a5): ${m3r.code === 200 ? `answered 200 — ${JSON.stringify(m3r)}` : `the move refused («${m3r.error}»), the link ${m3r.srcLink === 'tgt' ? 'standing' : 'GONE'}, nothing moved`}`, { m3, m3r });
  }
  // 主开发 r13941 (d): THE DELETE ROUTE's DOOR. (1) A LINK to a folder deleted on a far machine named «lnk/» — the real RemoteFs.remove, its
  // removal run as built under a real sh: the link gone, the folder it pointed to WHOLE; RED (the door's strip cut, a copy: the release's
  // form): that folder EMPTIED (rm -rf of «lnk/», measured 12-19: exit 0, the link standing). The Windows road (the device's own removal,
  // node's recursive fs.rmSync — measured on Node 24: it empties the folder, then throws ENOTDIR) is handed the link's own name; RED: «lnk/».
  // (2) A MISSING PATH is refused by name with NOTHING run on any road; RED (its refusal cut, a copy): the far shell is handed the tilde, a
  // PAIRED DEVICE (the real RemoteFs over a stand-in device, r13951) is asked to remove ITS HOME recursively — both recorded, never run — and
  // this machine's road throws before its answer. (3) THE HOME, THE ROOT AND A «.» OR «..» PART are refused by name,
  // nothing run; RED (its refusal cut, a copy): each is handed to both roads (recorded, never run — this machine's turns «~» into the home)
  {
    const delOf = (mod) => mod.stack.find((l) => l.route && l.route.path === '/api/file' && l.route.methods.delete).route.stack[0].handle;
    const del = async (mod, query, { rfs = null, P = null } = {}) => { const res = answer(); try { await delOf(mod)({ body: {}, query, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: P || pool(W_LIVE) } } }, res); } catch (e) { res.threw = e.message; } return res; };
    const recorder = (sc) => { const m = machine(sc); m._run = async (id, cmd) => { sc.calls.push(cmd); return Buffer.from(''); }; return m; };   // never runs what it is handed
    const recPool = (sc) => ({ call: async (op) => { sc.calls.push(op); return {}; } });   // never runs what it is handed
    const device = (sc, home) => {   // a paired device's road through the real RemoteFs: its home asked once, its removal recorded, never run
      const dm = { status: () => ({ info: { platform: 'linux', capabilities: [] } }), runCmd: async () => { sc.calls.push('device home'); return { stdout: home + '\n' }; }, fsRm: async (p, rec) => { sc.calls.push(`device rm ${rec ? '-r ' : ''}${p}`); return {}; }, fsList: async (p) => { sc.calls.push(`device list ${p}`); return { entries: [] }; } };
      const m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: 'dial' }), dataPlaneOn: () => false, deviceBounded: async () => dm });
      m._win = async () => null; m._run = async (id, cmd) => { sc.calls.push(cmd); return Buffer.from(''); }; return m; };
    const lk = (p) => { try { return fs.lstatSync(p).isSymbolicLink() ? fs.readlinkSync(p) : 'not a link'; } catch { return null; } };
    const linked = () => { const sc = scene(); tree(sc.home, { 'keep/a.txt': 'a\n', 'keep/b.txt': 'b\n' }); fs.symlinkSync('keep', path.join(sc.home, 'lnk')); return sc; };
    const after = (sc, r) => ({ code: r.code, error: r.body && r.body.error, threw: r.threw, link: lk(path.join(sc.home, 'lnk')), keep: fs.existsSync(path.join(sc.home, 'keep')) ? fs.readdirSync(path.join(sc.home, 'keep')).sort() : null });
    const NO_STRIP = routes(anchored(FILES, '  const named = slashesOffAtDoor(req.query.path);\n', '  const named = req.query.path;\n', 'the delete\'s door strip'), 'h-del-nodoor');   // stale-pins: kept — the RED: the release's form
    const dl = async (mod) => { const sc = linked(); return after(sc, await del(mod, { host: 'm1', path: path.join(sc.home, 'lnk') + '/' }, { rfs: machine(sc) })); };
    const d1 = await dl(LIVE), d1r = await dl(NO_STRIP);
    ok(d1.code === 200 && d1.link === null && JSON.stringify(d1.keep) === '["a.txt","b.txt"]' && JSON.stringify(d1r.keep) !== '["a.txt","b.txt"]',
      `r13941 (a): a link deleted on a far machine named «lnk/»: the link ${d1.link === null ? 'gone' : `STANDS (${d1.link})`}, the folder it pointed to ${JSON.stringify(d1.keep)} — RED (the door's strip cut, a copy: the release's form): that folder ${JSON.stringify(d1r.keep)}, the link ${d1r.link === null ? 'gone' : d1r.link}, answered ${d1r.code}`, { d1, d1r });
    const wdl = async (mod) => { const sc = linked(); const win = { ...agent(sc), fsRm: async (p, rec) => { sc.calls.push(p); fs.rmSync(p, { recursive: !!rec, force: true }); return {}; } };   // the device's own rm (src/agentd/agentd.js FS_ACTIONS.rm)
      const a = after(sc, await del(mod, { host: 'm1', path: path.join(sc.home, 'lnk') + '/' }, { rfs: machine(sc, { win }) })); return { ...a, handed: sc.calls.length === 1 ? (sc.calls[0].endsWith('/') ? 'a slash-ended name' : 'the link\'s own name') : `${sc.calls.length} acts` }; };
    const w1 = await wdl(LIVE), w1r = await wdl(NO_STRIP);
    ok(w1.code === 200 && w1.link === null && JSON.stringify(w1.keep) === '["a.txt","b.txt"]' && w1.handed === 'the link\'s own name' && w1r.handed === 'a slash-ended name',
      `r13941 (a) on the Windows road: the device handed ${w1.handed}, the link ${w1.link === null ? 'gone' : `STANDS (${w1.link})`}, the folder ${JSON.stringify(w1.keep)} — RED (the door's strip cut, a copy): the device handed ${w1r.handed} (this runtime then left the folder ${JSON.stringify(w1r.keep)}, answered ${w1r.code})`, { w1, w1r });
    const miss = async (mod) => { const sc = scene(); const far = await del(mod, { host: 'm1' }, { rfs: recorder(sc) }); const farActs = sc.calls.length; const here = await del(mod, {}, { P: recPool(sc) });
      const ds = { calls: [] }, devHome = path.join(sc.d, 'device-home'), dev = await del(mod, { host: 'm1' }, { rfs: device(ds, devHome) });
      const devRm = ds.calls.filter((c) => c.startsWith('device rm')).map((c) => (c === `device rm -r ${devHome}` ? 'its HOME, recursively' : 'another path'));
      return { far: { code: far.code, error: far.body && far.body.error }, dev: { code: dev.code, error: dev.body && dev.body.error }, devRm, here: { code: here.code, error: here.body && here.body.error, threw: !!here.threw }, farActs, acts: sc.calls.length + ds.calls.length }; };
    const d2 = await miss(LIVE), d2r = await miss(routes(anchored(FILES, '  if (typeof named !== \'string\' || !named) return res.status(400).json({ error: \'path required\' });\n', '', 'the missing path\'s refusal'), 'h-del-nomiss'));   // stale-pins: kept — the RED
    ok(d2.far.code === 400 && d2.far.error === 'path required' && d2.dev.code === 400 && d2.dev.error === 'path required' && d2.here.code === 400 && d2.here.error === 'path required' && d2.acts === 0
      && d2r.farActs === 1 && JSON.stringify(d2r.devRm) === '["its HOME, recursively"]' && d2r.here.threw,
      `r13941 (b), r13951: a delete naming no path: far ${d2.far.code} «${d2.far.error}», a paired device ${d2.dev.code} «${d2.dev.error}», here ${d2.here.code} «${d2.here.error}», ${d2.acts} act(s) run — RED (its refusal cut, a copy): the far shell handed ${d2r.farActs} removal (the tilde), the paired device asked to remove ${d2r.devRm.join(', ') || 'nothing'} (recorded, never run), this machine's road ${d2r.here.threw ? 'threw before its answer' : `answered ${d2r.here.code}`}`, { d2, d2r });
    const TARGETS = ['~', '~/', '/', '//', '~/.', '/srv/x/..', '.', '..', 'C:', 'C:/', 'C:\\'];
    const tg = async (mod) => { const out = []; for (const p of TARGETS) { const sc = scene(); const far = await del(mod, { host: 'm1', path: p }, { rfs: recorder(sc) }); const here = await del(mod, { path: p }, { P: recPool(sc) });
      out.push({ p, far: far.code, farCode: far.body && far.body.code, here: here.code, hereCode: here.body && here.body.code, acts: sc.calls.length }); } return out; };
    const d3 = await tg(LIVE), d3r = await tg(routes(anchored(FILES, '  if (named === \'~\' || /^\\/+$/.test(named) || /^[A-Za-z]:[\\\\/]*$/.test(named) || /(^|\\/)\\.\\.?(\\/|$)/.test(named)) return res.status(400).json({ error: `«${named}» is refused: a delete names one entry by its own name — never the home, the root, or a path with a «.» or «..» part; nothing was deleted`, code: \'delete_target_refused\', params: { name: named } });\n', '', 'the target refusal'), 'h-del-notarget'));   // stale-pins: kept — the RED
    const refused = (x) => x.far === 400 && x.farCode === 'delete_target_refused' && x.here === 400 && x.hereCode === 'delete_target_refused' && x.acts === 0;
    ok(d3.every(refused) && d3r.every((x) => x.acts === 2),
      `r13941 (c): the home, the root and a «.» or «..» part refused by name on both roads, nothing run: ${d3.filter(refused).map((x) => `«${x.p}»`).join(' ')}${d3.every(refused) ? '' : ` — NOT: ${JSON.stringify(d3.filter((x) => !refused(x)))}`} — RED (its refusal cut, a copy): handed to both roads ${d3r.filter((x) => x.acts === 2).length} of ${TARGETS.length}`, { d3, d3r });
    // 主开发 r14051 F4 (round 325's follow): A WINDOWS DRIVE ROOT IS A ROOT on the Windows road's stand-in (the device's own rm, recorded) —
    // «C:/», «C:\», «C:» refused by name with NOTHING handed to the device; RED (both F4 lines cut, a copy: the strip's guard and the
    // delete's drive refusal): «C:/» handed to the device as «C:», that system's current folder of the drive. NOT MEASURED on a real one
    const NO_DRIVE = routes(anchored(anchored(FILES, ' && !/^[A-Za-z]:\\/+$/.test(p)', '', 'the strip\'s drive guard'), ' || /^[A-Za-z]:[\\\\/]*$/.test(named)', '', 'the delete\'s drive refusal'), 'h-del-nodrive');   // stale-pins: kept — the RED
    const drive = async (mod) => { const out = []; for (const p of ['C:/', 'C:\\', 'C:']) { const sc = scene(); const win = { ...agent(sc), fsRm: async (q) => { sc.calls.push(q); return {}; } };
      const r = await del(mod, { host: 'm1', path: p }, { rfs: machine(sc, { win }) }); out.push({ p, code: r.code, rc: r.body && r.body.code, handed: sc.calls.slice() }); } return out; };
    const dv = await drive(LIVE), dvr = await drive(NO_DRIVE), slashRed = dvr.find((x) => x.p === 'C:/');
    ok(dv.every((x) => x.code === 400 && x.rc === 'delete_target_refused' && !x.handed.length) && slashRed && JSON.stringify(slashRed.handed) === '["C:"]',
      `r14051 F4: a drive root on the Windows road refused by name, nothing handed: ${dv.map((x) => `«${x.p}» ${x.code}/${x.handed.length}`).join(' ')} — RED (both F4 lines cut, a copy): «C:/» handed as ${JSON.stringify(slashRed && slashRed.handed)}`, { dv, dvr });
    // 主开发 r14051 F3: A SOURCE THAT IS NOT ONE PATH (an array) refused at the copy's and the move's door, NOTHING run; RED (the check cut,
    // a copy): it goes on past the door
    const NO_ONE = routes(anchored(FILES, 'const srcNotOnePath = (req, move) => { const b = req && req.body; return b && b.src != null && typeof b.src !== \'string\' ? { error: `the source is not one path: nothing was ${move ? \'moved\' : \'copied\'}`, code: \'src_not_one_path\' } : null; };', 'const srcNotOnePath = () => null;', 'the one-path check'), 'h-src-noone');   // stale-pins: kept — the RED
    const arr = async (mod) => { const out = []; for (const [fn, what] of [[mod.__doCopy, 'copy'], [mod.__doMove, 'move']]) { const sc = scene();
      const r = await call(fn, { host: 'm1', src: [path.join(sc.home, 'proj'), path.join(sc.home, 'site')], dest: path.join(sc.home, 'into') }, { rfs: recorder(sc) }); out.push({ what, code: r.code, rc: r.body && r.body.code, error: r.body && r.body.error, acts: sc.calls.length }); } return out; };
    const a3 = await arr(LIVE), a3r = await arr(NO_ONE);
    ok(a3.every((x) => x.code === 400 && x.rc === 'src_not_one_path' && x.acts === 0) && a3r.every((x) => x.rc !== 'src_not_one_path'),
      `r14051 F3: an array as the source: ${a3.map((x) => `${x.what} ${x.code} «${x.error}», ${x.acts} act(s)`).join(' · ')} — RED (the check cut, a copy): ${a3r.map((x) => `${x.what} went on (${x.code})`).join(' · ')}`, { a3, a3r });
    // 主开发 r14051 F2: A FOLDER OPENED ON A PAIRED DEVICE BY «…/a/../b» (the real RemoteFs over a stand-in device) answers its PLAIN path «…/b»,
    // and a delete inside it passes the door to the device; RED (plainPath cut, a copy): the listing keeps the dot part, and the delete
    // inside that folder is refused by the door
    const NO_PLAIN = routes(anchored(FILES, 'const plainPath = (p) => { const s = String(p); if (!/(^|\\/)\\.\\.?(\\/|$)/.test(s)) return s; const dr = /^[A-Za-z]:(?=\\/)/.exec(s); if (dr) return dr[0] + path.posix.normalize(s.slice(2)); return s.startsWith(\'/\') ? path.posix.normalize(s) : s; };', 'const plainPath = (p) => p;', 'the plain path'), 'h-list-noplain');   // stale-pins: kept — the RED
    const listOf = (mod) => mod.stack.find((l) => l.route && l.route.path === '/api/files' && l.route.methods.get).route.stack[0].handle;
    const opened = async (mod) => { const sc = scene(), ds = { calls: [] }, dev = device(ds, path.join(sc.d, 'device-home')), dotted = `${sc.home}/a/../b`;
      const lr = answer(); await listOf(mod)({ body: {}, query: { host: 'm1', path: dotted }, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => dev, safeFs: pool(W_LIVE) } } }, lr);
      const at = lr.body && lr.body.path; const dr = await del(mod, { host: 'm1', path: `${at}/f.txt` }, { rfs: dev });
      return { at: at === `${sc.home}/b` ? 'the plain path' : at === dotted ? 'the dotted path' : `other (${at})`, del: dr.code, rc: dr.body && dr.body.code, removed: ds.calls.filter((c) => c.startsWith('device rm')).length }; };
    const f2 = await opened(LIVE), f2r = await opened(NO_PLAIN);
    ok(f2.at === 'the plain path' && f2.del === 200 && f2.removed === 1 && f2r.at === 'the dotted path' && f2r.rc === 'delete_target_refused' && f2r.removed === 0,
      `r14051 F2: a folder opened on a paired device by «…/a/../b» answers ${f2.at}; a delete inside it ${f2.del === 200 ? 'reaches the device' : `answered ${f2.del}`} — RED (plainPath cut, a copy): ${f2r.at} kept, the delete inside it ${f2r.rc || f2r.del}`, { f2, f2r });
    // 主开发 r14051 F1: A REFUSED DELETE REACHES THE PERSON WITH ITS REASON — the explorer's two delete roads say the hub's answer through
    // fsErrorText, which words delete_target_refused in the reader's language (the page's own bundle, built here); RED (its mapping cut at the
    // bundle, a copy): zh and ja say only the hub's English
    {
      const esbuild = require('esbuild'), OPS = 'src/lib/file-explorer-ops.js', OPS_SRC = fs.readFileSync(path.join(REPO, OPS), 'utf8');
      const MAP = '  if (d && d.code === \'delete_target_refused\') return t(\'«{name}» is refused: a delete names one entry by its own name — never the home, the root, or a path with a «.» or «..» part; nothing was deleted\', { name: p.name || \'\' });\n';
      const bv = { name: 'build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
      const cut = { name: 'cut-map', setup(b) { b.onLoad({ filter: /file-explorer-ops\.js$/ }, () => ({ contents: anchored(OPS_SRC, MAP, '', 'the delete refusal\'s words'), loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };   // stale-pins: kept — the RED
      const bundle = async (tag, plugins) => { const out = path.join(ROOT, `fet-${tag}.mjs`); await esbuild.build({ stdin: { contents: "export { fsErrorText } from './src/lib/file-explorer-ops.js';", resolveDir: REPO, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins }); return out; };
      const body = { error: 'the hub’s English', code: 'delete_target_refused', params: { name: '~' } };
      const say = async (out) => { const o = {}; for (const lang of ['zh', 'ja', 'en']) { globalThis.localStorage = { getItem: () => lang, setItem() {}, removeItem() {} }; const { fsErrorText } = await import(pathToFileURL(out).href + '?lang=' + lang); o[lang] = fsErrorText(body); } delete globalThis.localStorage; return o; };
      const live = await say(await bundle('live', [bv])), red = await say(await bundle('cut', [bv, cut]));
      const ROADS = ["showToast(t('Delete failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) }); }", "if (d?.error) why = fsErrorText(d); } }", "showToast(t('Delete failed for {n} item(s)', { n: failed }) + (why ? `: ${why}` : ''), { type: 'error' });"];
      const roads = ROADS.map((x) => OPS_SRC.split(x).length - 1);
      ok(roads.every((n) => n === 1) && live.en.startsWith('«~» is refused: a delete names one entry by its own name') && ['zh', 'ja'].every((l) => live[l] !== live.en && live[l].includes('~') && !live[l].includes('English')) && red.zh === 'the hub’s English' && red.ja === 'the hub’s English',
        `r14051 F1: the explorer's delete roads say the hub's reason (${roads.join('/')} of 3 lines); en «${live.en}», zh «${live.zh}», ja «${live.ja}» — RED (the mapping cut at the bundle, a copy): zh «${red.zh}», ja «${red.ja}»`, { roads, live, red });
    }
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
