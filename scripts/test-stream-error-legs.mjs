#!/usr/bin/env node
// test-stream-error-legs — THE STREAM CLASS's CURES' OWN LEGS (主开发 r10041 (a), r10134 (f), r10528 R1 / R2, r10638, r10848), lane bl-scratch,
// SPLIT out of test-stream-error-census VERBATIM (主开发 r10848: the census is split before 9 s — it read 8908 / 9200 ms alone and QUIET at
// 1de9442d8, run 1de9442d8-20261209212202-both): the census keeps its judges and walks over the tree (①–⑤, ⑧, ⑨); here, ⑥ each cure's
// own leg judged in a CHILD so its red can die — a remote pull whose local file cannot be written, the codex thread read whose app-server
// died, port-forward's duplex, the file reply's helper, the zip download's end by the program's own law, the zip law on the other
// transport, the names shown as they are — and ⑦ the pins where a leg is not formed cheaply. Each with its RED in a copy.
// Run: node scripts/test-stream-error-legs.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { createRequire } from 'node:module';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail ? ' — ' + detail : '')); } };
const COMMENT = /^\s*(\/\/|\*|\/\*)/;
const codeOf = (line) => (COMMENT.test(line) ? '' : String(line).replace(/\s\/\/\s.*$/, ''));   // a trailing comment is never code (a URL's // has no space before it)
// ⑥ THE CURES' OWN LEGS where they form cheaply, each judged in a CHILD so its red can die (主开发 r10041 (a): the failure of THAT pull or
// THAT read, said to whoever asked — never the hub's end): a remote pull whose local file cannot be written (EISDIR: its path a folder);
// the codex thread read whose app-server died (its stdin's write breaks: EPIPE). RED: each listener cut — the child dies on the error.
// 主开发 r10528 R1 / R2: the five file replies' helper and the zip download's end run ALONE below, each with a stand-in reply (and a stand-in
// child for the zip). Said, not formed here (the census holds them): the usage door's stdin is only ended, through a door of many parts;
// the picture's decoder never errors on its own; the tunnel's socket faults only on a live link
const MR = mutantCopies('stream-error-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stream-legs-'));
const CHILD_A = path.join(tmp, 'pull.cjs'), CHILD_B = path.join(tmp, 'thread.cjs'), CHILD_C = path.join(tmp, 'duplex.cjs'), CHILD_D = path.join(tmp, 'reply.cjs'), CHILD_E = path.join(tmp, 'zip.cjs'), CHILD_F = path.join(tmp, 'remote-zip.cjs');
// a stand-in reply (r10528 R1 / R2): a Writable with the reply's header calls, its status, its end and its cut
const STAND_IN = "const { Writable } = require('stream');\nfunction standIn({ slow = false } = {}) {\n  const h = {};\n  const r = new Writable({ autoDestroy: false, write(c, e, cb) { r.headersSent = true; r.bytes += c.length; if (!slow) cb(); } });\n  Object.assign(r, { bytes: 0, headersSent: false, statusCode: 200, ended: false, cut: false, body: '' });\n  r.setHeader = (k, v) => { h[k.toLowerCase()] = v; }; r.removeHeader = (k) => { delete h[k.toLowerCase()]; }; r.headers = () => ({ ...h });\n  const end0 = r.end.bind(r); r.end = (b, ...a) => { r.ended = true; r.headersSent = true; if (typeof b === 'string') r.body = b; return typeof b === 'string' ? end0(...a) : end0(b, ...a); };\n  const d0 = r.destroy.bind(r); r.destroy = (...a) => { r.cut = true; return d0(...a); };\n  return r;\n}\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\n";
fs.writeFileSync(CHILD_D, "'use strict';\n// the file reply's own leg (test-stream-error-census, 主开发 r10528 R2): the helper alone, a stand-in reply\nconst [mod, dir, scene] = process.argv.slice(2);\nconst { fileReader } = require(mod);\nconst fs = require('fs'), path = require('path');\n" + STAND_IN
  + "if (scene === 'gone') { const res = standIn(); res.setHeader('Content-Length', '123'); res.setHeader('Content-Disposition', 'attachment; filename=\"x\"'); res.setHeader('Content-Type', 'text/plain'); const rs = fileReader(path.join(dir, 'not-there'), res); rs.once('close', () => out({ status: res.statusCode, ended: res.ended, headers: res.headers() })); rs.pipe(res); }   // r15301: told at the reader's own close, which follows its error — never at a time\n"
  + "else if (scene === 'fault') { const res = standIn(); res.headersSent = true; const rs = fileReader(dir, res); rs.once('close', () => out({ cut: res.cut, ended: res.ended })); rs.pipe(res); }   // a folder: its open answers, its read faults (EISDIR)\n"
  + "else if (scene === 'leave') { const big = path.join(dir, 'big.bin'); fs.writeFileSync(big, Buffer.alloc(4 * 1024 * 1024)); const res = standIn({ slow: true }); const rs = fileReader(big, res); rs.pipe(res); setTimeout(() => { res.destroy(); setTimeout(() => out({ readerEnded: rs.destroyed }), 150); }, 80); }\n");
fs.writeFileSync(CHILD_E, "'use strict';\n// the zip download's legs (test-stream-error-census, 主开发 r10528 R1): its end by the program's own law — a stand-in child and reply\nconst [mod, scene] = process.argv.slice(2);\nconst { zipReply } = require(mod);\nconst { EventEmitter } = require('events'), { PassThrough } = require('stream');\n" + STAND_IN
  + "const child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.kill = () => { child.killed = true; };\nconst res = standIn(); res.setHeader('Content-Type', 'application/zip'); res.setHeader('Content-Disposition', \"attachment; filename*=UTF-8''proj.zip\");\nlet told = null;\nzipReply(child, res, { base: 'proj', notice: (b, lo) => { told = { b, lo }; } });\nif (scene !== 'nostart') child.stdout.pipe(res, { end: false });\nconst done = () => setTimeout(() => out({ status: res.statusCode, ended: res.ended, cut: res.cut, bytes: res.bytes, told, headers: res.headers(), body: res.body }), 150);\n"
  + "if (scene === 'leftout') { child.stdout.write(Buffer.from('PK the archive')); child.stderr.write('\\tzip warning: could not open for reading: proj/secret.txt\\nzip warning: Not all files were readable\\n  files/entries read:  2 (12 bytes)  skipped:  1 (0 bytes)\\n'); setTimeout(() => { child.emit('close', 18, null); done(); }, 80); }\n"
  + "else if (scene === 'signal') { child.stdout.write(Buffer.from('PK a part')); setTimeout(() => { child.emit('close', null, 'SIGKILL'); done(); }, 80); }\n"
  + "else if (scene === 'nostart') { child.emit('error', Object.assign(new Error('spawn zip ENOENT'), { code: 'ENOENT' })); done(); }\n"
  // r10638: its OUTPUT's fault is a cut (the two pipes heard); its error output past the kept bound still counts what it left out
  + "else if (scene === 'outfault') { child.stdout.write(Buffer.from('PK a part')); setTimeout(() => { child.stdout.destroy(Object.assign(new Error('read EIO'), { code: 'EIO' })); done(); }, 80); }\n"
  + "else if (scene === 'many') { child.stdout.write(Buffer.from('PK the archive')); for (let i = 0; i < 300; i++) child.stderr.write(`\\tzip warning: could not open for reading: proj/a-folder-of-many-files/file-${String(i).padStart(3, '0')}-${'x'.repeat(48)}.txt\\n`); child.stderr.write('zip warning: Not all files were readable\\n  files/entries read:  9 (99 bytes)  skipped:  300 (0 bytes)\\n'); setTimeout(() => { child.emit('close', 18, null); done(); }, 120); }\n\n"
  // r10854 (as measured, Zip 3.0): WITHOUT -q a per-file «  adding: …» line for every file (here 6000: many times the kept bound), a warning
  // pair for each file it could not read, the closing count; WITH -q only «zip warning: Permission denied», once a file — no name, no count
  + "else if (scene === 'shapes') { child.stdout.write(Buffer.from('PK the archive')); let s = ''; for (let i = 0; i < 6000; i++) { s += `  adding: proj/f-${String(i).padStart(4, '0')}.txt (stored 0%)\\n`; if (i % 2000 === 1000) s += `  adding: proj/secret-${i}.txt\\nzip warning: Permission denied\\n\\tzip warning: could not open for reading: proj/secret-${i}.txt\\n`; } s += '\\nzip warning: Not all files were readable\\n  files/entries read:  6000 (60000 bytes)  skipped:  3 (6 bytes)\\n'; for (let k = 0; k < s.length; k += 7000) child.stderr.write(s.slice(k, k + 7000)); setTimeout(() => { child.emit('close', 18, null); done(); }, 150); }\n"
  + "else if (scene === 'quiet') { child.stdout.write(Buffer.from('PK the archive')); child.stderr.write('zip warning: Permission denied\\nzip warning: Permission denied\\n'); setTimeout(() => { child.emit('close', 18, null); done(); }, 80); }\n");
// 主开发 r10638 — THE ZIP LAW ON THE OTHER TRANSPORT: a remote folder's zip, on the ssh road (a stand-in ssh child) and the dial road (a stand-in
// device), after its first byte: 18 = a finished archive, delivered and the person told; a link that drops = a cut, destroyed
fs.writeFileSync(CHILD_F, "'use strict';\n// the remote zip's legs (test-stream-error-census, 主开发 r10638): the zip law on the other transport — the ssh road and the dial road\nconst [mod, road, scene] = process.argv.slice(2);\nconst { RemoteFs } = require(mod);\nconst { EventEmitter } = require('events'), { PassThrough } = require('stream');\n" + STAND_IN
  + "const res = standIn(); res.on('error', () => { });   // the server's own socket listener: a reply destroyed with its reason\nres.status = (c) => { res.statusCode = c; return res; }; res.json = (o) => res.end(JSON.stringify(o));\n"
  + "let told = null, kid = null; const notice = (b, lo) => { told = { b, lo }; };\nconst done = () => setTimeout(() => out({ ended: res.ended, cut: res.cut, bytes: res.bytes, told, killed: !!(kid && kid.killed) }), 150);\nconst m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: road }), dataPlaneOn: () => false });\n"
  + "if (road === 'ssh') {\n  const child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.kill = () => { child.killed = true; }; kid = child;\n  m._spawn = () => child;\n  m.downloadZipTo('m1', '/home/u/proj', res, { notice });\n  child.stdout.write(Buffer.from('PK the archive'));\n  if (scene === 'outfault') { setTimeout(() => { child.stdout.destroy(Object.assign(new Error('read EIO'), { code: 'EIO' })); done(); }, 80); return; }   // r10848 R3\n"
  + "  if (scene === 'leftout') child.stderr.write('\\tzip warning: could not open for reading: proj/secret.txt\\nzip warning: Not all files were readable\\n  files/entries read:  2 (12 bytes)  skipped:  1 (0 bytes)\\n');\n"
  + "  setTimeout(() => { child.emit('close', scene === 'leftout' ? 18 : 255, null); done(); }, 80);   // 255: ssh's own end when its link drops\n"
  + "} else {\n  m._dev = async () => ({ runStream: async (c, a, { onData, paced }) => { const b = Buffer.from('PK the archive'); if (paced) await paced.take(b); else onData(b); return scene === 'leftout' ? { code: 18 } : { code: undefined, error: 'device link lost' }; } });\n  m.downloadZipTo('m1', '/home/u/proj', res, { notice });\n  done();\n}\n");
fs.writeFileSync(CHILD_A, "'use strict';\n// the remote pull's leg (test-stream-error-census, 主开发 r10041 (a), r10134 (f)): a pull whose LOCAL file cannot be written (its path a folder: EISDIR) — on the ssh road, or on the dial road\nconst [mod, dir, road] = process.argv.slice(2);\nconst { RemoteFs } = require(mod);\nconst { spawn } = require('child_process');\nconst m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: road === 'dial' ? 'dial' : 'ssh' }), dataPlaneOn: () => false });\n"
  // 主开发 r15301: THE ORDER IS FORMED, never raced — the file's answer (its open's error, and what its writer does with it) and the program's
  // end each wait for the other: «ssh» = the program ends after the file answered; «ssh-late» = the file answers after the program's close
  + "const fs = require('fs'), open0 = fs.open, late = road === 'ssh-late'; let answered, closed; const fileAnswered = new Promise((r) => { answered = r; }), programClosed = new Promise((r) => { closed = r; });\nfs.open = (p, ...a) => { if (p !== dir) return open0(p, ...a); const cb = a.pop(), go = () => open0(p, ...a, (...r) => { cb(...r); setImmediate(answered); }); if (late) programClosed.then(() => setImmediate(go)); else go(); };\n"
  + "m._spawn = () => { const c = spawn('sh', ['-c', 'printf abc; read x; exit 0'], { stdio: ['pipe', 'pipe', 'pipe'] }); c.stdin.on('error', () => { }); c.on('close', closed); if (late) c.stdin.end(); else fileAnswered.then(() => c.stdin.end()); return c; };\nm._dev = async () => ({ runStream: async (c, a, { onData }) => { onData(Buffer.from('abc')); return { code: 0 }; } });   // the dial road: a device that answers its bytes\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nm._streamCmdToFile('m1', { script: 'cat x' }, dir, 1024, { what: 'the file' }).then((r) => out({ ok: true, size: r && r.size }), (e) => out({ err: String(e && e.message), status: (e && e.status) || null }));\n");
fs.writeFileSync(CHILD_B, "'use strict';\n// the codex thread read's leg (test-stream-error-census, 主开发 r10041 (a)): its app-server died — a write to its stdin breaks (EPIPE)\nconst [mod] = process.argv.slice(2);\nconst cp = require('child_process'), { EventEmitter } = require('events'), { PassThrough, Writable } = require('stream');\ncp.spawn = () => { const c = new EventEmitter(); c.stdout = new PassThrough(); c.stderr = new PassThrough(); c.pid = 4242; c.kill = () => true;\n  c.stdin = new Writable({ write(ch, enc, cb) { process.nextTick(() => cb(Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }))); } }); return c; };   // r15301: before the loop's first timer — the read's own bound never speaks first, however long this process stood\nconst T = require(mod);\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nT.readThreadViaAppServer('t1', { codexCmd: 'codex', timeoutMs: 3000 }).then(() => out({ ok: true }), (e) => out({ err: String(e && e.message), code: (e && e.code) || null }));\n");
fs.writeFileSync(CHILD_C, "'use strict';\n// port-forward's duplex leg (test-stream-error-census, 主开发 r10134 (f)): a remote handle whose write throws — the duplex's error is held from its creation\nconst [mod] = process.argv.slice(2);\nconst { PortForwardManager } = require(mod);\nconst fake = { hosts: { deviceBounded: async () => ({ tcpForward: async () => ({ write() { throw Object.assign(new Error('the link is gone'), { code: 'EPIPE' }); }, close() { } }) }) } };\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nPortForwardManager.prototype._remoteSocket.call(fake, 'h1', 80).then((d) => { d.write('x'); setTimeout(() => out({ alive: true, destroyed: d.destroyed }), 50); }, (e) => out({ err: String(e && e.message) }));\n");
const RFS = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), CTR = fs.readFileSync(path.join(REPO, 'src/codex-thread-read.js'), 'utf8');
const PULL_DEAF = MR.write('src/remote-fs.js', anchored(anchored(RFS, " ws.on('error', (e) => { wsFault = wsFault || e; });", '', 'the pull\'s writer heard'), "    ws.on('error', () => { try { child.kill(); } catch { } });", '', 'the ssh pull ends its child at the fault'), 'pull-deaf');   // both listeners cut: the ssh road's two
const PULL_SILENT = MR.write('src/remote-fs.js', anchored(RFS, "      if (wsFault) throw Object.assign(new Error(`${what} could not be written here (${wsFault.code || wsFault.message})`), { status: 500 });\n      if (over)", '      if (over)', 'the dial road says its fault'), 'pull-dial-silent');
const PF = fs.readFileSync(path.join(REPO, 'src/port-forward.js'), 'utf8'), PF_DEAF = MR.write('src/port-forward.js', anchored(PF, "    d.on('error', () => { });", '', 'the duplex held'), 'duplex-deaf');
const READ_DEAF = MR.write('src/codex-thread-read.js', anchored(CTR, "    if (child.stdin) child.stdin.on('error', (e) => finish(e));", '', 'the thread read\'s stdin heard'), 'thread-deaf');
const inChild = (script, args) => new Promise((resolve) => {
  const c = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
  let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 20000);
  c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/EISDIR|EPIPE/) || [''])[0], tail: se.slice(-200) }); });
});
const aDir = fs.mkdtempSync(path.join(tmp, 'a-folder-'));
const pa = await inChild(CHILD_A, [path.join(REPO, 'src/remote-fs.js'), aDir]), par = await inChild(CHILD_A, [PULL_DEAF, aDir]);
ok(pa.code === 0 && !!pa.v && /could not be written here \(EISDIR/.test(pa.v.err || '') && !par.hung && par.code !== 0 && par.why === 'EISDIR',
  `⑥ a remote pull whose local file cannot be written is that pull's failure, said («${pa.v && pa.v.err}») — RED (its writer's listener cut): the child dies (${par.hung ? 'HUNG' : par.why || par.code})`, JSON.stringify({ pa, par: { code: par.code, why: par.why, v: par.v, tail: par.tail } }).slice(0, 700));
// 主开发 r15301 — THE OTHER ORDER of the same pull, formed: the program closed before the file answered. The cure holds the fault from the
// writer's creation, so it says the failure in this order too; the copy with both listeners cut LIVES here (the wait for the write's end
// adds a listener that keeps no word) and answers a success — the shape that made this suite red once on a loaded hosted machine
const pl = await inChild(CHILD_A, [path.join(REPO, 'src/remote-fs.js'), aDir, 'ssh-late']), plr = await inChild(CHILD_A, [PULL_DEAF, aDir, 'ssh-late']);
ok(pl.code === 0 && !!pl.v && /could not be written here \(EISDIR/.test(pl.v.err || '') && pl.v.status === 500 && !plr.hung && plr.code === 0 && !!plr.v && plr.v.ok === true,
  `⑥ r15301 THE OTHER ORDER: the program closed before the file answered — the pull still says its failure («${pl.v && pl.v.err}») — RED (its writer's listener cut): it answers a SUCCESS (${plr.hung ? 'HUNG' : JSON.stringify(plr.v)})`, JSON.stringify({ pl, plr: { code: plr.code, v: plr.v, tail: plr.tail } }).slice(0, 700));
const pb = await inChild(CHILD_B, [path.join(REPO, 'src/codex-thread-read.js')]), pbr = await inChild(CHILD_B, [READ_DEAF]);
ok(pb.code === 0 && !!pb.v && /EPIPE/.test(pb.v.err || '') && !pbr.hung && pbr.code !== 0 && pbr.why === 'EPIPE',
  `⑥ a codex thread read whose app-server died is that read's failure («${pb.v && pb.v.err}») — RED (its stdin's listener cut): the child dies (${pbr.hung ? 'HUNG' : pbr.why || pbr.code})`, JSON.stringify({ pb, pbr: { code: pbr.code, why: pbr.why, tail: pbr.tail } }).slice(0, 700));
const pd = await inChild(CHILD_A, [path.join(REPO, 'src/remote-fs.js'), aDir, 'dial']), pdr = await inChild(CHILD_A, [PULL_SILENT, aDir, 'dial']);
ok(pd.code === 0 && !!pd.v && /could not be written here \(EISDIR/.test(pd.v.err || '') && pd.v.status === 500 && !pdr.hung && !!pdr.v && pdr.v.ok === true,
  `⑥ r10134 (f) THE DIAL ROAD: a pull whose local file cannot be written is that pull's failure, said («${pd.v && pd.v.err}»); its wait ends on the writer's error — RED (its throw cut): the pull answers a SUCCESS (${pdr.hung ? 'HUNG' : JSON.stringify(pdr.v)})`, JSON.stringify({ pd, pdr: { code: pdr.code, v: pdr.v, tail: pdr.tail } }));
const pf = await inChild(CHILD_C, [path.join(REPO, 'src/port-forward.js')]), pfr = await inChild(CHILD_C, [PF_DEAF]);
ok(pf.code === 0 && !!pf.v && pf.v.alive === true && pf.v.destroyed === true && !pfr.hung && pfr.code !== 0 && pfr.why === 'EPIPE',
  `⑥ r10134 (f) PORT-FORWARD's DUPLEX: a remote handle whose write throws ends THAT duplex, the hub alive — RED (its listener cut): the child dies (${pfr.hung ? 'HUNG' : pfr.why || pfr.code})`, JSON.stringify({ pf, pfr: { code: pfr.code, why: pfr.why, tail: pfr.tail } }));
// ⑥ 主开发 r10528 R2 — THE FILE REPLY's helper alone (a stand-in reply): not there before the headers → 404 saying nothing of a body; a read
// fault after the headers → destroyed; a client that leaves → its reader ended. RED: its listener cut (the child dies); its body headers kept
const FR_SRC = fs.readFileSync(path.join(REPO, 'src/server/file-reply.js'), 'utf8');
const FR_PROMISE = MR.write('src/server/file-reply.js', anchored(FR_SRC, 'function dropBodyHeaders(res) { for (const h of BODY_HEADERS) { try { res.removeHeader(h); } catch { } } }', 'function dropBodyHeaders(res) { }', 'the body headers taken off'), 'reply-promises');   // a status that keeps the body's headers (R2 and R1's 500)
{
  const FR = FR_SRC, FRM = path.join(REPO, 'src/server/file-reply.js');
  const FR_DEAF = MR.write('src/server/file-reply.js', anchored(FR, "  rs.on('error', (e) => {\n    try {\n      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = NOT_THERE.has(e && e.code) ? 404 : 500; res.end(); }\n      else res.destroy();\n    } catch { }\n  });\n", '', 'the reader held'), 'reply-deaf');
  const rDir = fs.mkdtempSync(path.join(tmp, 'reply-'));
  const g = await inChild(CHILD_D, [FRM, rDir, 'gone']), gr = await inChild(CHILD_D, [FR_DEAF, rDir, 'gone']), gp = await inChild(CHILD_D, [FR_PROMISE, rDir, 'gone']);
  const gh = (x) => (x.v && x.v.headers) || {};
  ok(g.code === 0 && !!g.v && g.v.status === 404 && g.v.ended === true && !('content-length' in gh(g)) && !('content-disposition' in gh(g)) && !('content-type' in gh(g)) && !gr.hung && gr.code !== 0 && /ENOENT/.test(gr.tail) && !!gp.v && gp.v.status === 404 && gh(gp)['content-length'] === '123',
    `⑥ r10528 R2 THE FILE REPLY: a file not there before the headers answers 404 and says nothing of a body (no length, attachment or type) — RED: its listener cut, the child dies (${gr.hung ? 'HUNG' : gr.code}); its headers kept, the 404 promises ${gh(gp)['content-length']} bytes`, JSON.stringify({ g: g.v, gr: { code: gr.code, tail: gr.tail.slice(-120) }, gp: gp.v }));
  const f = await inChild(CHILD_D, [FRM, rDir, 'fault']), fr = await inChild(CHILD_D, [FR_DEAF, rDir, 'fault']);
  ok(f.code === 0 && !!f.v && f.v.cut === true && !fr.hung && fr.code !== 0 && /EISDIR/.test(fr.tail),
    `⑥ r10528 R2 THE FILE REPLY: a read fault after the headers DESTROYS the reply (a cut is never taken as whole) — RED: its listener cut, the child dies (${fr.hung ? 'HUNG' : fr.code})`, JSON.stringify({ f: f.v, fr: { code: fr.code, tail: fr.tail.slice(-120) } }));
  const l = await inChild(CHILD_D, [FRM, rDir, 'leave']);
  ok(l.code === 0 && !!l.v && l.v.readerEnded === true, '⑥ r10528 R2 THE FILE REPLY: a client that leaves ends its reader (its file handle let go)', JSON.stringify(l.v));
}
// ⑥ 主开发 r10528 R1 — THE ZIP DOWNLOAD's END alone (a stand-in child and reply): 18 = a finished archive with a file left out → delivered whole,
// the person told how many and the name; a signal → destroyed; a program that never starts → a 500 before any header, its reason, no attachment
{
  const FR = FR_SRC, FRM = path.join(REPO, 'src/server/file-reply.js');
  const Z_TIP = MR.write('src/server/file-reply.js', anchored(FR, '    if (code === ZIP_LEFT_OUT && res.headersSent) {', '    if (false) {', 'a finished archive with files left out delivered'), 'zip-tip-law');
  const Z_RELEASE = MR.write('src/server/file-reply.js', anchored(FR, '    if (code === 0) { res.end(); return; }', '    { res.end(); return; }', 'only a whole archive ends the reply'), 'zip-release-road');
  const lo = await inChild(CHILD_E, [FRM, 'leftout']), lor = await inChild(CHILD_E, [Z_TIP, 'leftout']);
  ok(lo.code === 0 && !!lo.v && lo.v.ended === true && lo.v.cut === false && lo.v.bytes > 0 && !!lo.v.told && lo.v.told.lo.n === 1 && JSON.stringify(lo.v.told.lo.names) === '["proj/secret.txt"]' && !!lor.v && lor.v.cut === true && lor.v.told === null,
    `⑥ r10528 R1 THE ZIP: a finished archive with a file it could not read left out (zip's 18) is DELIVERED whole and the person told (${lo.v && lo.v.told ? `${lo.v.told.lo.n}: ${lo.v.told.lo.names.join(', ')}` : 'nothing'}) — RED (this follow's law, a copy): destroyed, nobody told`, JSON.stringify({ lo: lo.v, lor: lor.v }));
  const sg = await inChild(CHILD_E, [FRM, 'signal']), sgr = await inChild(CHILD_E, [Z_RELEASE, 'signal']);
  ok(sg.code === 0 && !!sg.v && sg.v.cut === true && sg.v.ended === false && !!sgr.v && sgr.v.ended === true && sgr.v.cut === false,
    '⑥ r10528 R1 THE ZIP: a program ENDED BY A SIGNAL is a cut — the reply destroyed, never taken as whole — RED (the release\'s road, a copy: every end ends the reply): the cut answered as whole', JSON.stringify({ sg: sg.v, sgr: sgr.v }));
  const ns = await inChild(CHILD_E, [FRM, 'nostart']), nsr = await inChild(CHILD_E, [FR_PROMISE, 'nostart']);
  const nh = (x) => (x.v && x.v.headers) || {};
  ok(ns.code === 0 && !!ns.v && ns.v.status === 500 && ns.v.ended === true && !('content-disposition' in nh(ns)) && /did not start \(ENOENT\)/.test(ns.v.body) && !!nsr.v && nsr.v.status === 500 && 'content-disposition' in nh(nsr),
    `⑥ r10528 R1 THE ZIP: a program that NEVER STARTS answers a 500 before any header, its reason said («${ns.v && ns.v.body}»), no attachment — RED (its headers kept, a copy): the 500 carries the attachment (${nh(nsr)['content-disposition']})`, JSON.stringify({ ns: ns.v, nsr: nsr.v }));
  // r10638: THE TWO PIPES OF THE ZIP CHILD HEARD — its output's fault is a cut (RED: that listener cut, the child dies); THE COUNT PAST THE
  // KEPT BOUND — 300 names left out, their lines past the 16 KiB head, the closing «skipped: 300» read from the kept tail (RED: the head only)
  const Z_OUT_DEAF = MR.write('src/server/file-reply.js', anchored(FR, "  if (child.stdout) child.stdout.on('error', (e) => fail(`the zip of ${base} was cut: its output failed (${(e && (e.code || e.message)) || 'error'})`));\n", '', 'the zip\'s output heard'), 'zip-out-deaf');
  const Z_HEAD = MR.write('src/server/file-reply.js', anchored(FR, 'return zipLeftOut(kept, closingCountOf(last), printed, first); },', 'return zipLeftOut(kept, undefined, printed, first); },', 'the closing count kept apart from the bounded text'), 'zip-head-only');
  const of = await inChild(CHILD_E, [FRM, 'outfault']), ofr = await inChild(CHILD_E, [Z_OUT_DEAF, 'outfault']);
  ok(of.code === 0 && !!of.v && of.v.cut === true && of.v.ended === false && !ofr.hung && ofr.code !== 0 && /EIO/.test(ofr.tail),
    `⑥ r10638 THE ZIP's OUTPUT HEARD: a fault of the program's output after the first byte is a CUT (destroyed) — RED (that listener cut): the child dies (${ofr.hung ? 'HUNG' : ofr.code})`, JSON.stringify({ of: of.v, ofr: { code: ofr.code, tail: ofr.tail.slice(-120) } }));
  const mn = await inChild(CHILD_E, [FRM, 'many']), mnr = await inChild(CHILD_E, [Z_HEAD, 'many']);
  const lon = (x) => (x.v && x.v.told && x.v.told.lo) || {};
  ok(mn.code === 0 && !!mn.v && mn.v.ended === true && lon(mn).n === 300 && (lon(mn).names || []).length === 5 && /file-000-/.test((lon(mn).names || [])[0] || '') && !!mnr.v && lon(mnr).n !== 300,
    `⑥ r10638 THE COUNT PAST THE KEPT BOUND: 300 files left out, their lines past the 16 KiB head — told ${lon(mn).n} (the closing «skipped:» from the kept tail), the first 5 named — RED (the head only): told ${lon(mnr).n}`, JSON.stringify({ mn: lon(mn).n, mnr: lon(mnr).n }));
  // 主开发 r10854 — AS MEASURED (Zip 3.0): the three shapes WITHOUT -q, their per-file lines many times past the kept bound — every name and
  // the count true (only warning lines and the count are kept; per-file lines dropped as they come, the pipe drained). RED (the tip before
  // r10854 and r10990 (A), a copy of two edits: every line kept, and the names read from that text — since (A) the names are kept apart
  // from the bounded text, so the one edit alone no longer reads differently) — the per-file lines fill it, no name. THE QUIET SHAPE (no
  // name, no count): the notice says NO number and no name.
  // RED (this tip: «at least 1») — «without 1 file(s)», a number the program never said
  const Z_ALL = MR.write('src/server/file-reply.js', anchored(anchored(FR, "    if (!ZIP_KEEP.test(line)) return;   // a per-file line («  adding: …»): read and dropped\n", '', 'only warning lines kept'), 'return zipLeftOut(kept, closingCountOf(last), printed, first); },', 'return zipLeftOut(kept, closingCountOf(last), printed); },', 'the names read from the kept text'), 'zip-keeps-every-line');
  const Z_ONE = MR.write('src/server/file-reply.js', anchored(FR, '  return { n: Number.isFinite(k) && k > 0 ? k : null, names: names.slice(0, ZIP_NAMES),', '  return { n: Math.max(1, names.length, Number.isFinite(k) ? k : 0), names: names.slice(0, ZIP_NAMES),', 'a count only when the program said it'), 'zip-at-least-one');
  const reqZ = createRequire(import.meta.url), wordsOf = (mod, lo) => (lo ? reqZ(mod).zipLeftOutWords('proj', lo).text : 'nobody told');
  const sh = await inChild(CHILD_E, [FRM, 'shapes']), shr = await inChild(CHILD_E, [Z_ALL, 'shapes']);
  ok(!!sh.v && sh.v.ended === true && lon(sh).n === 3 && JSON.stringify(lon(sh).names) === '["proj/secret-1000.txt","proj/secret-3000.txt","proj/secret-5000.txt"]' && !!shr.v && (lon(shr).names || []).length === 0,
    `⑥ r10854 THE THREE SHAPES (as measured), 6000 per-file lines past the kept bound: «${wordsOf(FRM, sh.v && sh.v.told && sh.v.told.lo)}» — RED (the tip before r10854 and r10990 (A): every line kept, the names read from it): «${wordsOf(Z_ALL, shr.v && shr.v.told && shr.v.told.lo)}»`, JSON.stringify({ sh: lon(sh), shr: lon(shr) }));
  const qt = await inChild(CHILD_E, [FRM, 'quiet']), qtr = await inChild(CHILD_E, [Z_ONE, 'quiet']);
  const qw = wordsOf(FRM, qt.v && qt.v.told && qt.v.told.lo), qwr = wordsOf(Z_ONE, qtr.v && qtr.v.told && qtr.v.told.lo);
  ok(!!qt.v && qt.v.ended === true && lon(qt).n === null && (lon(qt).names || []).length === 0 && !/\d/.test(qw.replace('«proj»', '')) && /named none and said no number/.test(qw) && /without 1 file/.test(qwr),
    `⑥ r10854 A COUNT ONLY WHEN THE PROGRAM SAID IT — the quiet shape (no name, no count): «${qw}» — RED (this tip: at least 1): «${qwr}»`, JSON.stringify({ qt: lon(qt), qtr: lon(qtr) }));
  // r10848 R2: ONE DECODER A STREAM — a name of several bytes a letter, its error output split at EVERY byte: shown whole. RED (a decoding
  // a chunk, this tip): the name broken
  const Z_CHUNK = MR.write('src/server/file-reply.js', anchored(FR, "    add(b) { feed(typeof b === 'string' ? b : dec.write(b)); },", '    add(b) { feed(String(b)); },', 'one decoder a stream'), 'zip-decoded-a-chunk');
  const split = (mod) => { const s = reqZ(mod).zipSaid(); for (const byte of Buffer.from('\tzip warning: could not open for reading: proj/漢字の名前.txt\n  files/entries read:  1 (1 bytes)  skipped:  1 (1 bytes)\n')) s.add(Buffer.from([byte])); return s.leftOut(); };
  const sp = split(FRM), spr = split(Z_CHUNK);
  ok(sp.names[0] === 'proj/漢字の名前.txt' && sp.n === 1 && spr.names[0] !== 'proj/漢字の名前.txt',
    `⑥ r10848 R2 ONE DECODER A STREAM: a name split at every byte is shown whole («${sp.names[0]}») — RED (a chunk decoded alone, a copy): «${spr.names[0]}»`);
  // 主开发 r10953 P1: THE COUNT COMES FROM THE PROGRAM's CLOSING LINE ONLY — a file whose NAME holds the count's words: the output that never
  // reaches its closing line says NO count; where the closing line follows, its count and never the name's. RED (the tip before, a copy: the
  // last «skipped: N» anywhere in the kept text): the name's number said
  const fed = (mod, text) => { const z = reqZ(mod).zipSaid(); z.add(Buffer.from(text)); return z.leftOut(); };
  const P1_RED = MR.write('src/server/file-reply.js', anchored(FR, 'return zipLeftOut(kept, closingCountOf(last), printed, first); },', "return zipLeftOut(kept, ((t) => { const ks = [...t.matchAll(/skipped:\\s*(\\d+)/g)]; return ks.length ? Number(ks[ks.length - 1][1]) : null; })(kept), printed, first); },", 'the count from the closing line only'), 'zip-count-anywhere');
  const NAME9 = '\tzip warning: could not open for reading: proj/skipped:  9 (0 bytes)\n', CLOSE1 = '  files/entries read:  4 (8 bytes)  skipped:  1 (0 bytes)\n';
  const cutA = fed(FRM, NAME9), wholeA = fed(FRM, NAME9 + CLOSE1), cutR = fed(P1_RED, NAME9);
  ok(cutA.n === null && cutA.names[0] === 'proj/skipped:  9 (0 bytes)' && wholeA.n === 1 && cutR.n === 9,
    `⑥ r10953 P1 THE COUNT FROM THE CLOSING LINE ONLY — a file named «skipped:  9 (0 bytes)»: no closing line → no count («${reqZ(FRM).zipLeftOutWords('proj', cutA).text}»); the closing line after it → ${wholeA.n} — RED (the last «skipped:» anywhere, a copy): ${cutR.n}`, JSON.stringify({ cutA, wholeA, cutR }));
  // 主开发 r10953 P2: A COUNT AND ITS NAMES AGREE, OR THE COUNT IS NOT SAID — three names printed, «skipped: 2» closing: the words name the three
  // with NO figure and say why. RED (the tip before, a copy): «without 2 file(s)» above three names
  const P2_RED = MR.write('src/server/file-reply.js', anchored(FR, 'mismatched = figure != null && printed > 0 && figure !== printed;', 'mismatched = false;', 'a count and its names agree'), 'zip-count-over-names');
  const THREE = ['a', 'b', 'c'].map((x) => `\tzip warning: could not open for reading: proj/${x}.txt\n`).join('') + '  files/entries read:  5 (9 bytes)  skipped:  2 (0 bytes)\n';
  const p2 = fed(FRM, THREE), p2w = reqZ(FRM).zipLeftOutWords('proj', p2).text, p2r = reqZ(P2_RED).zipLeftOutWords('proj', fed(P2_RED, THREE)).text;
  ok(p2.printed === 3 && p2.n === 2 && !/\d/.test(p2w.replace('«proj»', '').replace(/proj\/[abc]\.txt/g, '')) && /proj\/a\.txt, proj\/b\.txt, proj\/c\.txt/.test(p2w) && /did not match the files it named/.test(p2w) && /without 2 file\(s\)/.test(p2r),
    `⑥ r10953 P2 A COUNT AND ITS NAMES AGREE, OR NO COUNT IS SAID: three names, «skipped: 2» → «${p2w}» — RED (the tip before, a copy): «${p2r}»`, JSON.stringify({ p2 }));
  // 主开发 r10990 (A): THE FIRST NAMES KEPT APART FROM THE BOUNDED TEXT — a flood of unnamed warnings (each one a kept line) past the 16 KiB
  // bound, THEN a name and the closing count: the notice names it. RED (the tip before, a copy: the names read from the bounded text): the
  // program «named none»
  const A_RED = MR.write('src/server/file-reply.js', anchored(FR, 'return zipLeftOut(kept, closingCountOf(last), printed, first); },', 'return zipLeftOut(kept, closingCountOf(last), printed); },', 'the first names kept apart'), 'zip-names-from-kept');
  const FLOOD = '\tzip warning: Permission denied\n'.repeat(1200) + '\tzip warning: could not open for reading: proj/late.txt\n' + '  files/entries read:  5 (9 bytes)  skipped:  1 (0 bytes)\n';
  const fa = fed(FRM, FLOOD), far = fed(A_RED, FLOOD), faw = reqZ(FRM).zipLeftOutWords('proj', fa).text, farw = reqZ(A_RED).zipLeftOutWords('proj', far).text;
  ok(FLOOD.length > 2 * 16 * 1024 && JSON.stringify(fa.names) === '["proj/late.txt"]' && fa.n === 1 && far.names.length === 0,
    `⑥ r10990 (A) A FLOOD, THEN A NAME: ${FLOOD.length} bytes of unnamed warnings before it — «${faw}» — RED (the names from the bounded text, a copy): «${farw}»`, JSON.stringify({ fa, far }));
}
// ⑥ 主开发 r10638 — THE ZIP LAW ON THE OTHER TRANSPORT (src/remote-fs.js downloadZipTo): a remote folder's zip after its first byte — 18 is a
// finished archive, DELIVERED and the person told (the ssh road names them from the program's error output; the device road hands none: told
// files were left out, not which); a link that drops (ssh's own 255, the device's «link lost») is a CUT, destroyed. RED: the release's road
// (a copy): every end after a byte ends the reply — the cut answered as whole, nobody told
{
  const RFSM = path.join(REPO, 'src/remote-fs.js');
  // the train form of record 3754 (主开发 r11300): the ssh road's after-a-byte block holds r10638's zip law joined with B-a1c5 L1 — the
  // release's road cuts it whole; the dial road is the release's paced form: its road before the cure has no destroy after a byte and no notice
  const R_SSH = MR.write('src/remote-fs.js', anchored(RFS, '      if (wrote && code !== 0) {   // r10638 / B-a1c5 L1', '      if (false) {   // r10638 / B-a1c5 L1', 'the ssh road\'s zip law'), 'remote-zip-ssh-release');
  const R_DIAL = MR.write('src/remote-fs.js', anchored(anchored(RFS, '      if (!clean && wrote) {\n', '      if (false) {\n', 'the dial road\'s cut after a byte'), '      if (zip && r.code === 18) {   // r10638', '      if (false) {   // r10638', 'the dial road\'s zip notice'), 'remote-zip-dial-release');
  const st = (x) => (x.v ? `${x.v.cut ? 'destroyed' : x.v.ended ? 'ended' : 'open'}${x.v.told ? `, told ${x.v.told.lo.unnamed ? 'some, unnamed' : `${x.v.told.lo.n}: ${x.v.told.lo.names.join(', ')}`}` : ', nobody told'}` : `the child ${x.hung ? 'HUNG' : `ended ${x.code}`}`);
  const sl = await inChild(CHILD_F, [RFSM, 'ssh', 'leftout']), sc = await inChild(CHILD_F, [RFSM, 'ssh', 'link']), slr = await inChild(CHILD_F, [R_SSH, 'ssh', 'leftout']), scr = await inChild(CHILD_F, [R_SSH, 'ssh', 'link']);
  ok(!!sl.v && sl.v.ended === true && sl.v.cut === false && sl.v.bytes > 0 && !!sl.v.told && sl.v.told.b === 'proj' && JSON.stringify(sl.v.told.lo.names) === '["proj/secret.txt"]' && !!sc.v && sc.v.cut === true && sc.v.told === null
    && !!slr.v && slr.v.told === null && !!scr.v && scr.v.ended === true && scr.v.cut === false,
    `⑥ r10638 THE REMOTE ZIP, THE SSH ROAD: 18 after its first byte → ${st(sl)}; its link dropped (255) → ${st(sc)} — RED (the release's road): 18 → ${st(slr)}; the link dropped → ${st(scr)}`, JSON.stringify({ sl: sl.v, sc: sc.v, slr: slr.v, scr: scr.v, tails: [sl.tail, sc.tail] }));
  // r10848 R3: AN OUTPUT FAULT ENDS THE CHILD BY ITS HANDLE — its handler marks the reply done before it destroys it, and the reply's close
  // ends the child only when not done: so it ends the child there too. RED (this tip: the reply destroyed, the child left running)
  const R_KEEP = MR.write('src/remote-fs.js', anchored(RFS, " try { child.kill('SIGTERM'); } catch { } });   // r10638: the zip child's two pipes heard", ' });   // r10638: the zip child\'s two pipes heard', 'the child ended at its output\'s fault'), 'remote-zip-child-kept');
  const so = await inChild(CHILD_F, [RFSM, 'ssh', 'outfault']), sor = await inChild(CHILD_F, [R_KEEP, 'ssh', 'outfault']);
  ok(!!so.v && so.v.cut === true && so.v.killed === true && !!sor.v && sor.v.cut === true && sor.v.killed === false,
    `⑥ r10848 R3 THE REMOTE ZIP's OUTPUT FAULT: the reply destroyed and the child ended by its handle (${so.v && so.v.killed}) — RED (this tip, a copy): the child left running (${sor.v && sor.v.killed})`, JSON.stringify({ so: so.v, sor: sor.v }));
  const dl = await inChild(CHILD_F, [RFSM, 'dial', 'leftout']), dc = await inChild(CHILD_F, [RFSM, 'dial', 'link']), dlr = await inChild(CHILD_F, [R_DIAL, 'dial', 'leftout']), dcr = await inChild(CHILD_F, [R_DIAL, 'dial', 'link']);
  ok(!!dl.v && dl.v.ended === true && dl.v.cut === false && dl.v.bytes > 0 && !!dl.v.told && dl.v.told.lo.unnamed === true && !!dc.v && dc.v.cut === true && dc.v.told === null
    && !!dlr.v && dlr.v.told === null && !!dcr.v && dcr.v.ended === true && dcr.v.cut === false,
    `⑥ r10638 THE REMOTE ZIP, THE DIAL ROAD: 18 after its first byte → ${st(dl)}; the device's link lost → ${st(dc)} — RED (the release's road): 18 → ${st(dlr)}; the link lost → ${st(dcr)}`, JSON.stringify({ dl: dl.v, dc: dc.v, dlr: dlr.v, dcr: dcr.v, tails: [dl.tail, dc.tail] }));
}
// ⑥ 主开发 r10638 — NAMES SHOWN AS THEY ARE: the notice's words filled in ONE pass by a function (a folder named «a{n}b$&c», a file «x$1y» or
// «{names}» shown as written), a name with trailing spaces kept, a name past the bound cut and MARKED «…». RED: the chained string replaces
// (a copy: «$&» and «{n}» inside a name are read as patterns); the cut unmarked (a copy). Pure functions: judged here, nothing to die
{
  const reqC = createRequire(import.meta.url), FRM = path.join(REPO, 'src/server/file-reply.js');
  const W_CHAIN = MR.write('src/server/file-reply.js', anchored(FR_SRC, 'text: key.replace(/\\{(name|names|n)\\}/g, (m, p) => String(params[p]))', "text: key.replace('{name}', params.name).replace('{n}', String(params.n)).replace('{names}', params.names)", 'the words filled in one pass'), 'zip-words-chained');
  const W_CUT = MR.write('src/server/file-reply.js', anchored(FR_SRC, "m[1].length > ZIP_NAME_MAX ? m[1].slice(0, ZIP_NAME_MAX) + '…' : m[1]", 'm[1].slice(0, ZIP_NAME_MAX)', 'a cut name marked'), 'zip-cut-unmarked');
  const words = (mod) => reqC(mod).zipLeftOutWords('a{n}b$&c', { n: 2, names: ['x$1y', '{names}'] }).text;
  const want = 'The zip of «a{n}b$&c» was downloaded without 2 file(s) it could not read: x$1y, {names}';
  const long = 'proj/' + 'n'.repeat(300), said = `zip warning: could not open for reading: proj/odd name  \r\nzip warning: could not open for reading: ${long}\n`;
  const names = (mod) => reqC(mod).zipLeftOut(said).names;
  const nw = names(FRM), nr = names(W_CUT);
  ok(words(FRM) === want && words(W_CHAIN) !== want && nw[0] === 'proj/odd name  ' && nw[1].length === 161 && nw[1].endsWith('…') && !nr[1].endsWith('…'),
    `⑥ r10638 NAMES SHOWN AS THEY ARE: «${words(FRM)}»; a name's trailing spaces kept, a name past ${nw[1].length - 1} characters cut and marked «…» — RED (the chained replaces): «${words(W_CHAIN)}»; (the cut unmarked): «…${nr[1].slice(-6)}»`, JSON.stringify({ nw, nr: nr.map((s) => s.slice(-8)) }));
}
// ⑦ r10134 (f): THE PINS where a leg is not formed cheaply — each said in its own words
{
  const TD = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8').split('\n').map(codeOf).join('\n');
  ok(TD.includes("    s.on('error', fail);") && !/removeListener\('error',\s*fail\)/.test(TD), '⑦ THE TUNNEL\'s socket keeps its listener through the hand-off (fail stays attached; never taken off — a leg needs a live proxy: not formed)');
  const FJ = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8'), zs = FJ.indexOf("router.get('/api/download-zip'"), zb = FJ.slice(zs, FJ.indexOf('\n});', zs));
  const zr = zb.indexOf('zipReply(child, res, { base, notice: zipLeftOutNotice });'), pp = zb.indexOf('if (child.stdout) child.stdout.pipe(res, { end: false });');
  ok(zs > 0 && zr > 0 && pp > zr && zb.includes("stdio: ['ignore', 'pipe', 'pipe']") && !/child\.on\('close'/.test(zb),
    '⑦ THE ZIP DOWNLOAD hands its end to zipReply ABOVE its guarded pipe (its error heard first), reads the program\'s error output, and keeps no end of its own — the legs above drive zipReply itself (r10528 R1)');
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
