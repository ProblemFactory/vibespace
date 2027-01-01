#!/usr/bin/env node
// test-reply-read-faults — B-a1c5 L7 (主开发 r11053 / r11070): THE SWEEP's FINDS, THE HEAVIER HALF. Five places streamed a file into a
// reply with NO listener on the read: a read that failed (a folder where a file was named, a file that cannot be opened, one gone
// between the check and the open) was an error nobody heard — and the hub's own handler answers that by EXITING (it comes back with
// its vault locked). Each site through its OWN route on a stand-in hub (scripts/fixtures/reply-read-fault-hub.cjs: a child process,
// a real express app, the product's module): the request whose read fails is ANSWERED, and THE HUB STILL ANSWERS the next one.
// RED, each: the same route with the line before any cure (a copy whose site reads with a bare stream, no reader: scripts/mutant-copy.mjs): the stand-in
// ENDS, the next request finds nobody. Each leg first reads the file whole through the same route (it reaches the site), then
// plants the fault. The routes, who may send them, and what their check lets through:
//   (1) GET /plugins/:id/<a declared theme file>   a signed-in page (the owner's cookie), or anyone on a VibeSpace with no sign-in
//   (2) GET /plugins/:id/<the trusted client module> the same                     check: fs.existsSync (a folder, an unreadable file)
//   (3) GET /plugins/:id/<a file under ui/>          the same                     check: stat + isFile (an unreadable file; one gone)
//   (4) GET /p/:id (a published file)                anyone with the link of a public page (a door: no sign-in)   check: stat
//   (5) GET /vibespace-node/:version/:file           anyone who reaches the hub (a door: a device's installer, before any node)
//                                                                                   check: fs.existsSync (a folder, an unreadable file)
// Run: node scripts/test-reply-read-faults.mjs
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const MUT = mutantCopies('reply-read-faults', REPO);
const base = scratch('reply-read-faults');
fs.mkdirSync(base, { recursive: true });
const HUB = path.join(REPO, 'scripts/fixtures/reply-read-fault-hub.cjs');
// THE TRAIN FORM (主开发 r11300): on the train the five sites read through its ONE reader, src/server/file-reply.js `fileReader`
// (主开发 r9801 (4), r10528 R2: an error answered by a status with no header of the body it did not send, a destroy after a byte) —
// the release's own listener (src/server/read-refusal.js) is not carried. Each RED COPY puts back the line the release had before
// any cure: a bare read with NO listener
const READER = (x) => `fileReader(${x}, res)`, BARE = (x) => `fs.createReadStream(${x})`;
const PL = 'src/server/plugin-loader.js', PP = 'src/server/published-pages.js', MW = 'src/server/mounts-plugins-wiring.js';
const textOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const plText = textOf(PL), ppText = textOf(PP), mwText = textOf(MW);
// THE SITES, each as the train holds it
const PL_THEME = "res.type('application/json');\n        return " + READER('fp') + '.pipe(res);';
const PL_MODULE = "res.type('text/javascript; charset=utf-8'); // same-origin by design: NO sandbox CSP here\n        return " + READER('fp') + '.pipe(res);';
const PL_UI = '      ' + READER('fp') + '.pipe(res);   // r9801 (4)\n';
const PP_BYTES = '    ' + READER('fp') + '.pipe(res);';
const MW_NODE = READER('dest') + '.pipe(res);';
const cut = (src, anchor, tag) => anchored(src, anchor, anchor.replace(/fileReader\((\w+), res\)/, (m, x) => BARE(x)), tag);
const ROUTE_AT = mwText.indexOf("app.get('/vibespace-node/:version/:file'"), ROUTE_END = mwText.indexOf("app.get('/api/plugins'");
const ROUTE = ROUTE_AT >= 0 && ROUTE_END > ROUTE_AT ? mwText.slice(ROUTE_AT, ROUTE_END) : '';
const routeFile = (name, body) => { const f = path.join(base, name); fs.writeFileSync(f, body); return f; };

const MANIFESTS = {
  iframe: { id: 'fault.iframe', version: '1.0.0', engines: { vibespace: '2.369.24' }, label: 'Fault iframe', client: 'iframe', server: false, contributes: { windows: [{ id: 'w', title: 'W', entry: 'index.html' }], themes: [{ id: 't', label: 'T', file: 'themes/t.json' }] } },
  module: { id: 'fault.module', version: '1.0.0', engines: { vibespace: '2.369.24' }, label: 'Fault module', client: 'module', clientEntry: 'client.js', server: false, contributes: { themes: [{ id: 'm', label: 'M', file: 'themes/t.json' }] } },
};
function plantPlugin(root, which) {
  const d = path.join(root, 'data', 'plugins', MANIFESTS[which].id);
  for (const s of ['ui', 'themes']) fs.mkdirSync(path.join(d, s), { recursive: true });
  fs.writeFileSync(path.join(d, 'vibespace-plugin.json'), JSON.stringify(MANIFESTS[which]));
  fs.writeFileSync(path.join(d, 'ui', 'index.html'), '<!doctype html><p>w</p>\n');
  fs.writeFileSync(path.join(d, 'ui', 'locked.html'), '<!doctype html><p>locked</p>\n');
  fs.writeFileSync(path.join(d, 'themes', 't.json'), JSON.stringify({ id: 't', label: 'T', vars: { '--bg': '#000000' } }));
  fs.writeFileSync(path.join(d, 'client.js'), 'export default {};\n');
  return d;
}
const toFolder = (f) => { fs.rmSync(f, { force: true }); fs.mkdirSync(f); };
const ROOTLESS = typeof process.getuid === 'function' && process.getuid() !== 0;   // as root, a mode never refuses a read

const SITES = [
  { key: 'theme', name: '(1) a plugin\'s declared theme file', kind: 'plugin', prod: () => path.join(REPO, PL), red: () => MUT.write(PL, cut(plText, PL_THEME, 'theme'), 'theme'),
    plant: (root) => { const d = plantPlugin(root, 'iframe'); return { enable: 'fault.iframe', url: '/plugins/fault.iframe/themes/t.json', fault: () => toFolder(path.join(d, 'themes', 't.json')), what: 'the file became a FOLDER (fs.existsSync lets it through)' }; } },
  { key: 'module', name: '(2) a trusted plugin\'s client module', kind: 'plugin', prod: () => path.join(REPO, PL), red: () => MUT.write(PL, cut(plText, PL_MODULE, 'module'), 'module'),
    plant: (root) => { const d = plantPlugin(root, 'module'); return { enable: 'fault.module', url: '/plugins/fault.module/client.js', fault: () => toFolder(path.join(d, 'client.js')), what: 'the module became a FOLDER (fs.existsSync lets it through)' }; } },
  // (3) THE TRAIN's STATUS LAW (主开发 r11320 (1), r10528 R2): a file that is not there answers 404, a file that cannot be read 500 —
  // the release answered 404 for both
  { key: 'ui', name: '(3) a plugin\'s ui file', kind: 'plugin', status: 500, prod: () => path.join(REPO, PL), red: () => MUT.write(PL, cut(plText, PL_UI, 'ui'), 'ui'), needs: ROOTLESS,
    plant: (root) => { const d = plantPlugin(root, 'iframe'); return { enable: 'fault.iframe', url: '/plugins/fault.iframe/locked.html', fault: () => fs.chmodSync(path.join(d, 'ui', 'locked.html'), 0o000), what: 'the file can no longer be opened (stat and isFile let it through)' }; } },
  { key: 'pages', name: '(4) a published file', kind: 'pages', prod: () => path.join(REPO, PP), red: () => MUT.write(PP, cut(ppText, PP_BYTES, 'pages'), 'pages'),
    plant: (root) => ({ before: async (ask, url) => { const r = await ask(url('/test/publish'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ b64: Buffer.from('\x89PNG\r\n\x1a\n-a-picture').toString('base64') }) }); if (r.status !== 200) return `publish answered ${r.status}: ${String(r.body).slice(0, 200)}`; const dir = path.join(root, 'data', 'published-pages'); const bin = fs.readdirSync(dir).filter((f) => f.endsWith('.bin')); if (bin.length !== 1) return `published files: ${bin.join(', ') || 'none'}`; return { url: '/p/' + bin[0].replace(/\.bin$/, ''), fault: () => toFolder(path.join(dir, bin[0])) }; }, what: 'its stored file became a FOLDER (stat lets it through)' }) },
  { key: 'node', name: '(5) the node runtime mirror for a device\'s installer', kind: 'node', prod: () => routeFile('route-now.js', ROUTE), red: () => routeFile('route-red.js', cut(ROUTE, MW_NODE, 'node')),
    plant: (root) => { const v = 'v24.0.0', f = 'node-v24.0.0-linux-x64.tar.gz', d = path.join(root, 'data', 'node-cache', v); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, f), 'a-cached-runtime'); return { url: `/vibespace-node/${v}/${f}`, fault: () => toFolder(path.join(d, f)), what: 'the cached file became a FOLDER (fs.existsSync lets it through)' }; } },
];

const ask = async (url, opt = {}) => {
  try { const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(4000) }); let body = null; try { body = await r.text(); } catch { body = null; } return { status: r.status, body }; }
  catch (e) { return { status: 0, error: String((e && e.cause && e.cause.code) || (e && e.message) || e) }; }
};
async function stand(kind, mod, root) {
  const child = spawn(process.execPath, [HUB, kind, mod, root, REPO], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
  let err = '';
  child.stderr.on('data', (b) => { err += b; });
  const exited = new Promise((r) => child.once('exit', (code, signal) => r({ code, signal })));
  const port = await new Promise((resolve) => {
    let out = '';
    const t = setTimeout(() => resolve(0), 15000);
    child.stdout.on('data', (b) => { out += b; const m = /PORT (\d+)/.exec(out); if (m) { clearTimeout(t); resolve(Number(m[1])); } });
    child.once('exit', () => { clearTimeout(t); resolve(0); });
  });
  return { child, port, exited, err: () => err, url: (p) => `http://127.0.0.1:${port}${p}` };
}
async function leg(site, mode) {
  const root = path.join(base, `${site.key}-${mode}`);
  fs.mkdirSync(root, { recursive: true });
  const p = site.plant(root);
  const h = await stand(site.kind, mode === 'red' ? site.red() : site.prod(), root);
  if (!h.port) return { formed: false, why: 'the stand-in hub did not listen: ' + h.err().slice(-600) };
  try {
    if (p.enable) {
      const e = await ask(h.url(`/api/plugins/manifests/${p.enable}/enabled`), { method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ enabled: true, trusted: true }) });
      if (e.status !== 200) return { formed: false, why: `enable answered ${e.status}: ${String(e.body).slice(0, 300)}` };
    }
    let url = p.url, fault = p.fault;
    if (p.before) { const b = await p.before(ask, h.url); if (typeof b === 'string') return { formed: false, why: b }; url = b.url; fault = b.fault; }
    const pre = await ask(h.url(url));
    fault();
    const first = await ask(h.url(url));
    const next = await ask(h.url('/alive'));
    const gone = await Promise.race([h.exited.then(() => true), new Promise((r) => setTimeout(() => r(false), 400))]);
    return { formed: pre.status === 200, why: pre.status === 200 ? '' : `the good file answered ${pre.status}: ${String(pre.body || pre.error).slice(0, 200)}`, first, next, gone, err: h.err().slice(-400) };
  } finally { try { h.child.kill('SIGKILL'); } catch { } }
}

ok(ROUTE.length > 0, 'the node mirror\'s route is found in src/server/mounts-plugins-wiring.js (its own text runs on the stand-in)');
// r11079 (d): TWO READS ON ONE KEPT CONNECTION — the answer to a read that failed before its first byte is COMPLETE as a client reads it (its
// status, no length of the file, no name), and the next request on the same connection is answered
const keptPair = (port, first, second) => {
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const one = (p) => new Promise((done) => {
    const req = http.get({ host: '127.0.0.1', port, path: p, agent }, (res) => {
      const chunks = []; res.on('data', (b) => chunks.push(b)); res.on('error', () => { });
      res.on('end', () => done({ status: res.statusCode, length: res.headers['content-length'] ?? null, name: res.headers['content-disposition'] || null, body: Buffer.concat(chunks).toString('utf8'), reused: req.reusedSocket }));
    });
    req.on('error', (e) => done({ status: 0, error: String((e && (e.code || e.message)) || e), reused: req.reusedSocket }));
    req.setTimeout(3000, () => req.destroy(new Error('no whole answer')));   // the wait's own end (a red whose answer never completes)
  });
  return one(first).then(async (a) => { const b = await one(second); agent.destroy(); return { a, b }; });
};
const runs = await Promise.all(SITES.map(async (s) => (s.needs === false ? { s, skip: true } : { s, now: await leg(s, 'now'), red: await leg(s, 'red') })));
for (const { s, skip, now, red } of runs) {
  if (skip) { console.log(`  ⊘ SKIP ${s.name} — this run is root: a mode never refuses a read here (the leg needs a user)`); continue; }
  ok(now.formed, `${s.name}: the leg reaches the site — the good file served first`, now.why || now.err);
  ok(now.formed && now.first.status === (s.status || 404) && now.next.status === 200 && now.next.body === 'alive' && !now.gone,
    `${s.name} — ${s.what}: ANSWERED (${now.first && now.first.status}), and the hub still answers the next request (${now.next && now.next.status})`, { first: now.first, next: now.next, gone: now.gone, err: now.err });
  ok(red.formed && red.first.status === 0 && red.next.status === 0 && red.gone === true,
    `RED ${s.name}: the release's line — the read's error was heard by nobody: the stand-in hub ENDED, the next request found nobody`, { formed: red.formed, why: red.why, first: red.first, next: red.next, gone: red.gone, err: red.err });
}
// r11079 (d) AT THE PUBLISHED FILE's DOOR: RED (this tip, a copy): the listener without the withdrawal — the 404 keeps the file's length
{
  const TIP_LISTENER = ".on('error', () => { if (!res.headersSent) res.status(404).end(); else { try { res.destroy(); } catch { } } })";
  const redPP = MUT.write(PP, anchored(ppText, PP_BYTES, PP_BYTES.replace(READER('fp'), BARE('fp') + TIP_LISTENER), 'd-length-kept'), 'd-length-kept');
  const kept = async (mod, tag) => {
    const root = path.join(base, 'kept-' + tag); fs.mkdirSync(root, { recursive: true });
    const h = await stand('pages', mod, root);
    if (!h.port) return { formed: false, why: h.err().slice(-400) };
    try {
      const pub = await ask(h.url('/test/publish'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ b64: Buffer.from('\x89PNG\r\n\x1a\n-a-picture-of-some-length').toString('base64') }) });
      const dir = path.join(root, 'data', 'published-pages'), bin = fs.readdirSync(dir).filter((f) => f.endsWith('.bin'));
      if (pub.status !== 200 || bin.length !== 1) return { formed: false, why: `publish ${pub.status}, files ${bin.join(',')}` };
      toFolder(path.join(dir, bin[0]));
      return { formed: true, ...(await keptPair(h.port, '/p/' + bin[0].replace(/\.bin$/, ''), '/alive')) };
    } finally { try { h.child.kill('SIGKILL'); } catch { } }
  };
  const now = await kept(path.join(REPO, PP), 'now'), red = await kept(redPP, 'red');
  ok(now.formed && now.a.status === 404 && now.a.length !== String(Buffer.from('\x89PNG\r\n\x1a\n-a-picture-of-some-length').length) && !now.a.name && now.b.status === 200 && now.b.body === 'alive' && now.b.reused === true,
    `r11079 (d) the published file's read that fails before its first byte: a WHOLE answer (${now.a && now.a.status}, length ${now.a && now.a.length}, no name) — and the next request on the SAME connection is answered (${now.b && now.b.status}, reused ${now.b && now.b.reused})`, now);
  ok(red.formed && red.a.status === 0 && red.b.reused !== true,
    `RED (d) (this tip, a copy): the refusal kept the file's length and sent no body — the client waited for bytes that never came (${red.a && red.a.error}); the next request needed a NEW connection (reused ${red.b && red.b.reused})`, red);
}
// r11079 (e): THIS MACHINE's ZIP, ENDED BEFORE ITS FIRST BYTE — a refusal by name, the zip's name and type withdrawn (never a named empty
// 200). The zip program here is a stand-in first on PATH that ends without a byte (its exit 12, or a signal). RED (this tip, a copy): 200, named
{
  const require = createRequire(import.meta.url);
  const express = require(path.join(REPO, 'node_modules/express'));
  const FR = 'src/routes/files.js', frText = textOf(FR);
  // the train form (主开发 r11300): this machine's zip ends by src/server/file-reply.js zipReply (r10528 R1); its RED is a copy of that
  // file whose close ends the reply CLEAN whatever the program said (before a byte: a named empty 200; after one: a clean end)
  const FRP = 'src/server/file-reply.js', ZIP_FAIL = '    fail(signal ? `the zip of ${base} was cut: the archive program was ended (${signal})` : `the zip of ${base} was cut: the archive program ended with ${code}`);\n';
  const frpRed = MUT.write(FRP, anchored(textOf(FRP), ZIP_FAIL, '    res.end();\n', 'e-zip-clean-end'), 'e-zip-clean-end');
  const ZIP_REQ = "const { zipReply, zipLeftOutWords } = require('../server/file-reply.js');";
  const redFiles = MUT.load(FR, anchored(frText, ZIP_REQ, `const { zipReply, zipLeftOutWords } = require(${JSON.stringify(frpRed)});`, 'e-named-empty'), 'e-named-empty');
  const pool = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'test-reply-read-faults' });
  const bin = path.join(base, 'zip-bin'); fs.mkdirSync(bin, { recursive: true });
  const folder = path.join(base, 'zip-folder'); fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, 'a.txt'), 'a\n');
  const PATH0 = process.env.PATH;
  const zipEnd = async (router, body) => {
    fs.writeFileSync(path.join(bin, 'zip'), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
    const app = express(); app.set('env', 'test'); app.locals.safeFs = pool; app.locals.getRemoteFs = () => null; app.use(router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    process.env.PATH = `${bin}:${PATH0}`;
    try { return (await keptPair(srv.address().port, `/api/download-zip?path=${encodeURIComponent(folder)}`, '/api/download-zip?path=' + encodeURIComponent(path.join(base, 'no-such-folder')))).a; }
    finally { process.env.PATH = PATH0; srv.closeAllConnections?.(); srv.close(); }
  };
  const realFiles = require(path.join(REPO, FR));
  try {
    for (const [what, body] of [['exits 12 before its first byte', 'exit 12'], ['is ended by a signal before its first byte', 'kill -KILL $$']]) {
      const now = await zipEnd(realFiles, body), red = await zipEnd(redFiles, body);
      ok(now.status === 500 && !now.name && /the zip of zip-folder was cut: the archive program (ended with 12|was ended \(SIGKILL\))/.test(now.body),
        `r11079 (e) this machine's zip that ${what}: a refusal by name (${now.status}: ${String(now.body).slice(0, 90)}), the zip's name withdrawn`, now);
      ok(red.status === 200 && !!red.name && red.body === '', `RED (e) (this tip, a copy): a 200 named «${red.name}» with no byte — an empty archive saved as the folder`, red);
    }
    // r11122 T4: AFTER A BYTE — this machine's zip that fails or is ended after its first byte: the reply DESTROYED (RED: the release's clean end)
    const relFiles = redFiles;   // the same copy: zipReply's close ends the reply clean after a byte too
    const afterByte = async (router, body) => {
      fs.writeFileSync(path.join(bin, 'zip'), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
      const app = express(); app.set('env', 'test'); app.locals.safeFs = pool; app.locals.getRemoteFs = () => null; app.use(router);
      const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
      process.env.PATH = `${bin}:${PATH0}`;
      try {
        return await new Promise((resolve) => {
          const req = http.get({ host: '127.0.0.1', port: srv.address().port, path: `/api/download-zip?path=${encodeURIComponent(folder)}` }, (res) => {
            let n = 0; res.on('data', (b) => { n += b.length; }); res.on('error', () => { });
            res.on('close', () => resolve({ status: res.statusCode, bytes: n, complete: res.complete }));
          });
          req.on('error', () => resolve({ status: 0, bytes: 0, complete: false }));
        });
      } finally { process.env.PATH = PATH0; srv.closeAllConnections?.(); srv.close(); }
    };
    for (const [what, body] of [['fails (12) after its first byte', 'head -c 300000 /dev/zero; exit 12'], ['is ended by a signal after its first byte', 'head -c 300000 /dev/zero; kill -KILL $$']]) {
      const now = await afterByte(realFiles, body), red = await afterByte(relFiles, body);
      ok(now.status === 200 && now.bytes > 0 && now.complete === false, `r11122 T4 this machine's zip that ${what}: the reply DESTROYED (${now.bytes} bytes, not complete)`, now);
      ok(red.complete === true, `RED T4 (the release's end, a copy): ${red.bytes} bytes saved as a whole archive`, red);
    }
  } finally { await pool.close?.(); }
}
// 主开发 r15957's class at the hub's own doors: THE ONE WHO ASKED LEFT — a file read into a reply is closed with it (`pipe` only pauses its
// source). The WebDAV door (what a mount of this VibeSpace reads through) on a real express app here: how many files stay open is read in
// this process's own table, and that a reader is done by its own `closed`. (a) N reads ended in the middle by the one who asked; (b) a
// client gone while its file was still being found; (c) two requests at once on one connection, which ends while the second waits its
// turn; (d) an EMPTY file is answered; (e) a file SHORTER by now than its stat said: the reply is cut, never a wait for the rest on a
// connection that stays open; (f) a file gone between its stat and its open: 404; (g) an upload whose client is gone leaves no file
// behind; (h) a folder's zip whose client is gone is ended; (i) a RANGE is answered by its own bytes, not by its status alone. RED, a copy each: (a) the reader handed back bare; (b) the rule not asking
// whether the reply is gone; (c) the socket not heard, which Node 22 alone needs (a later one tells the waiting reply itself: said, not
// judged there); (d) (f) the release's line; (e) (g) (h) the new line taken out
if (process.platform === 'linux' && fs.existsSync('/proc/self/fd')) {
  const require = createRequire(import.meta.url);
  const express = require(path.join(REPO, 'node_modules/express'));
  const WD = 'src/webdav.js', FRP = 'src/server/file-reply.js', N = 6;
  const REQ = "const { fileReader } = require('./server/file-reply.js');", wdText = textOf(WD), frText = textOf(FRP);
  const withRule = (rule, tag) => MUT.load(WD, anchored(wdText, REQ, `const { fileReader } = require(${JSON.stringify(MUT.write(FRP, rule, tag))});`, tag), tag);
  const mods = {
    now: require(path.join(REPO, WD)),
    deaf: withRule(anchored(frText, '  return endsWithReply(rs, res);', '  return rs;', 'left-deaf'), 'left-deaf'),
    late: withRule(anchored(frText, 'if (replyGone(res)) { end(); return rs; }', '', 'left-gone-unasked'), 'left-gone-unasked'),
    unheard: withRule(anchored(frText, "if (sock && typeof sock.once === 'function') {", 'if (false) {', 'left-socket-unheard'), 'left-socket-unheard'),
    empty: MUT.load(WD, anchored(wdText, 'if (st.size === 0) return res.end();', ';', 'left-empty'), 'left-empty'),
    short: MUT.load(WD, anchored(wdText, "stream.once('end', () => { if (stream.bytesRead !== end - start + 1) res.destroy(); });", '', 'short-unread'), 'short-unread'),
    leaves: MUT.load(WD, anchored(wdText, 'fileReader(target, res, { start, end });', "fs.createReadStream(target, { start, end }); stream.on('error', () => { try { res.destroy(); } catch {} });", 'gone-unanswered'), 'gone-unanswered'),
    upload: MUT.load(WD, anchored(wdText, 'if (req.destroyed) return;', '', 'upload-for-nobody'), 'upload-for-nobody'),
    unranged: withRule(anchored(frText, 'const rs = fs.createReadStream(fp, range);', 'const rs = fs.createReadStream(fp);', 'range-unread'), 'range-unread'),
  };
  const until = async (fn, ms) => { const end = Date.now() + ms; for (;;) { if (fn()) return true; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 20)); } };
  const made = [], plain = fs.createReadStream, before = new Map();   // every reader the door makes, with its file; what befalls a file between its stat and its open
  fs.createReadStream = (p, ...a) => { before.get(String(p))?.(); const s = plain.call(fs, p, ...a); made.push({ p: String(p), s }); return s; };
  /** the door of one copy, alone on a server of its own, over a folder of its own; `scene` drives it */
  const door = async (key, tag, scene, mode = 'ro') => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(base, `left-${key}-${tag}-`))), big = path.join(root, 'big.bin');
    fs.writeFileSync(big, ''); fs.truncateSync(big, 64 * 1024 * 1024);   // a hole: its size, no bytes on the disk
    fs.writeFileSync(path.join(root, 'empty.bin'), '');
    const at = { gone: 0, asks: 0 };   // asks = the requests that reached the door
    const open = () => fs.readdirSync('/proc/self/fd').filter((f) => { try { return fs.readlinkSync(`/proc/self/fd/${f}`) === big; } catch { return false; } }).length;
    const readers = () => made.filter((x) => x.p === big).map((x) => x.s);
    const app = express();
    app.use((req, res, next) => { res.once('close', () => { at.gone++; }); if (req.query.gone === undefined) { next(); return; } res.once('close', () => next()); req.socket.destroy(); });   // …?gone: its client is gone before the door looks for the file
    mods[key].registerWebdav(app, { tokens: { resolve: () => { at.asks++; return { root, mode }; } } });
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const get = (i, name = 'big.bin') => new Promise((done) => {
      let status = 0;
      const t = setTimeout(() => { req.destroy(); done({ req, status: 0 }); }, 5000), told = (x) => { clearTimeout(t); done({ req, ...x }); };
      const req = http.get({ host: '127.0.0.1', port, path: '/dav/' + name, headers: i % 2 ? { range: `bytes=${i * 1048576}-` } : {}, agent: false }, (res) => {
        status = res.statusCode;
        const say = () => { res.pause(); told({ status: res.statusCode, length: res.headers['content-length'] }); };
        res.on('error', () => { }); res.once('data', say); res.once('end', say);
      });
      req.on('error', () => told({ status }));
    });
    /** the whole of a file on a connection that would stay open: how its answer ended («whole», «cut», or «waits»: `ms` with no further byte) */
    const whole = (name, ms) => new Promise((done) => {
      const agent = new http.Agent({ keepAlive: true }), at = { status: 0, bytes: 0, length: null, end: 'cut' };
      let t = null; const say = (end) => { clearTimeout(t); agent.destroy(); done({ ...at, end }); }, wait = (n) => { clearTimeout(t); t = setTimeout(() => say('waits'), n); }; wait(5000);
      const req = http.get({ host: '127.0.0.1', port, path: '/dav/' + name, agent }, (res) => {
        Object.assign(at, { status: res.statusCode, length: res.headers['content-length'] ?? null });
        res.on('data', (b) => { at.bytes += b.length; wait(ms); }); res.on('error', () => { }); res.on('close', () => say(res.complete ? 'whole' : 'cut'));
      });
      req.on('error', () => say('cut'));
    });
    try { return await scene({ get, whole, open, readers, port, at, root }); } finally { srv.closeAllConnections?.(); srv.close(); }
  };
  const held = (key) => door(key, 'a', async ({ get, open, at }) => {
    const asked = await Promise.all(Array.from({ length: N }, (_, i) => get(i))), during = open();
    for (const h of asked) h.req.destroy();
    const heard = await until(() => at.gone === N, 5000), clean = await until(() => open() === 0, key === 'now' ? 5000 : 500);
    return { statuses: asked.map((h) => h.status).join(), during, heard, clean, after: open() };
  });
  const gone = (key) => door(key, 'b', async ({ get, open, readers }) => {
    await get(0, 'big.bin?gone');
    const reached = await until(() => readers().length === 1, 5000);   // the door made its reader for a client that is gone
    const closed = () => !!readers()[0] && readers()[0].closed === true;
    const done = key === 'now' ? await until(closed, 5000) : (await until(() => open() === 1, 5000)) && !(await until(closed, 500));   // …the red's stays open, not for a moment only
    return { reached, done, left: open(), closed: !!readers()[0] && readers()[0].closed };
  });
  const queued = (key) => door(key, 'c', async ({ open, readers, port, at }) => {
    const sock = net.connect(port, '127.0.0.1'); sock.on('error', () => { });
    sock.write('GET /dav/big.bin HTTP/1.1\r\nHost: t\r\n\r\n'.repeat(2));   // …and nothing of the answer is read
    const both = await until(() => open() === 2, 5000);
    sock.destroy();
    const first = await until(() => at.gone >= 1 && readers().some((s) => s.closed), 5000);
    const all = await until(() => readers().every((s) => s.closed), key === 'now' ? 5000 : 500);
    return { both, first, all, left: open() };
  });
  const SAID = 4096, THERE = 1000;
  const shorter = (key) => door(key, 'e', ({ root, whole }) => {
    const f = path.join(root, 'short.bin'); fs.writeFileSync(f, Buffer.alloc(SAID, 7)); before.set(f, () => fs.truncateSync(f, THERE));
    return whole('short.bin', key === 'now' ? 5000 : 1200);
  });
  const leaves = (key) => door(key, 'f', ({ root, whole }) => {
    const f = path.join(root, 'leaves.bin'); fs.writeFileSync(f, Buffer.alloc(SAID, 7)); before.set(f, () => fs.rmSync(f));
    return whole('leaves.bin', 5000);
  });
  const upload = (key) => door(key, 'g', async ({ root, port, whole, at }) => {
    const parts = () => fs.readdirSync(root).filter((n) => n.includes('.vsdav-')).length;
    await new Promise((done) => { const req = http.request({ host: '127.0.0.1', port, path: '/dav/new.bin?gone', method: 'PUT', agent: false, headers: { 'content-length': '5' } }, () => done()); req.on('error', () => done()); req.end('hello'); });
    const reached = await until(() => at.asks === 1, 5000), next = (await whole('empty.bin', 5000)).status;   // the upload reached the door, and a request asked after it is answered
    await until(() => parts() > 0, key === 'now' ? 300 : 5000);
    return { reached, parts: parts(), next };
  }, 'rw');
  /** the parts of a file whose bytes are 0 to 255, each asked by a range → its status, its two headers and its bytes */
  const ranged = (key) => door(key, 'i', async ({ root, port }) => {
    fs.writeFileSync(path.join(root, 'bytes.bin'), Buffer.from(Uint8Array.from({ length: 256 }, (_, i) => i))); const out = [];
    for (const r of ['10-19', '-5', '250-', '254-999']) out.push(await new Promise((done) => {   // as it stands on the line: a client's own parser stops at the promised length
      const got = [], sock = net.connect(port, '127.0.0.1'); sock.on('error', () => { }); sock.on('data', (d) => got.push(d)); sock.write(`GET /dav/bytes.bin HTTP/1.1\r\nHost: t\r\nRange: bytes=${r}\r\nConnection: close\r\n\r\n`);
      sock.on('close', () => { const all = Buffer.concat(got), i = all.indexOf('\r\n\r\n'), head = all.subarray(0, i).toString(), says = (h) => (new RegExp(`^${h}: (.*)$`, 'im').exec(head) || [])[1]; done([Number(head.split(' ')[1]), says('content-range'), says('content-length'), [...all.subarray(i + 4)].join()]); });
    }));
    return out;
  });
  const zipFor = (rule) => { const ends = [], none = () => { }; rule.zipReply({ stdout: null, stderr: null, on: none, kill: () => { ends.push(1); } }, { destroyed: true, on: none, once: none }); return ends.length; };
  try {
    const a = await held('now'), aRed = await held('deaf'), b = await gone('now'), bRed = await gone('late'), c = await queued('now'), cRed = await queued('unheard');
    const d = await door('now', 'd', ({ get }) => get(0, 'empty.bin')), dRed = await door('empty', 'd', ({ get }) => get(0, 'empty.bin'));
    ok(a.statuses === '200,206,200,206,200,206' && a.during === N && a.heard === true && a.clean === true && a.after === 0,
      `r15957 the WebDAV door: ${N} reads ended in the middle by the one who asked (${a.during} files open while they stood) leave ${a.after} open`, a);
    ok(aRed.during === N && aRed.heard === true && aRed.clean === false && aRed.after === N, `RED (the reader handed back bare, a copy: the release's end of it): ${aRed.after} of ${N} stay open, each reply long closed`, aRed);
    ok(b.reached === true && b.done === true && b.left === 0, 'r15957 a client gone while its file was being found: its reader is closed too', b);
    ok(bRed.reached === true && bRed.done === true && bRed.left === 1 && bRed.closed === false, `RED (the rule not asking whether the reply is gone, a copy): ${bRed.left} stays open`, bRed);
    ok(c.both === true && c.first === true && c.all === true && c.left === 0, 'r15957 two requests at once on one connection that ends: the one waiting its turn leaves none open either', c);
    const major = Number(process.versions.node.split('.')[0]);
    if (major <= 22) ok(cRed.both === true && cRed.first === true && cRed.left === 1, `RED (the socket not heard, a copy; Node ${major}): ${cRed.left} stays open`, cRed);
    else console.log(`  - the socket not heard, a copy, on Node ${major}: ${cRed.left} left open (Node 22 leaves one; not judged here)`);
    ok(d.status === 200 && d.length === '0', 'r15957 an EMPTY file is answered: 200, no byte', { status: d.status, length: d.length });
    ok(dRed.status === 500, `RED (the release's line, a copy): an empty file answers ${dRed.status}`, { status: dRed.status });
    const [e, eRed, f, fRed, g, gRed] = await Promise.all([shorter('now'), shorter('short'), leaves('now'), leaves('leaves'), upload('now'), upload('upload')]);
    ok(e.status === 200 && e.length === String(SAID) && e.bytes === THERE && e.end === 'cut', `a file SHORTER by now than its stat said (${e.bytes} of ${e.length} bytes): the answer is cut`, e);
    ok(eRed.bytes === THERE && eRed.end === 'waits', 'RED (that line taken out, a copy): the one who asked waits for the rest on a connection that stays open', eRed);
    ok(f.status === 404 && f.length !== String(SAID) && f.end === 'whole', `a file GONE between its stat and its open: a whole answer (${f.status}), its length withdrawn`, f);
    ok(fRed.status === 0, 'RED (the release\'s line, a copy): the connection is cut with no answer', fRed);
    ok(g.reached === true && g.parts === 0 && g.next === 200, 'an UPLOAD whose client is gone before its file is made leaves none behind, and the door answers the next one', g);
    ok(gRed.parts === 1, 'RED (that line taken out, a copy): a part of nothing stays in the folder for good', gRed);
    const from = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).join(), i = await ranged('now'), iRed = await ranged('unranged');
    ok(JSON.stringify(i) === JSON.stringify([[10, 19], [251, 255], [250, 255], [254, 255]].map(([a, b]) => [206, `bytes ${a}-${b}/256`, String(b - a + 1), from(a, b)])), 'a RANGE is answered by its own bytes: one in the middle, the last five, one to the end, one that asks past it', i);
    ok(iRed[0][0] === 206 && iRed[0][3] !== from(10, 19), 'RED (a reader that is not told the range, a copy): the same status, and the bytes of the file\'s head', iRed);
    const FR0 = require(path.join(REPO, FRP)), FRz = require(MUT.write(FRP, anchored(frText, "if (replyGone(res)) left(); else res.on('close', left);", "res.on('close', left);", 'zip-for-nobody'), 'zip-for-nobody')), h = zipFor(FR0), hRed = zipFor(FRz);
    ok(h === 1 && hRed === 0, `a folder's ZIP whose client is gone before it began: its program is ended (${h}); RED (a copy): it makes the whole archive for nobody (${hRed})`, { h, hRed });
  } finally { fs.createReadStream = plain; }
} else console.log(`  ⊘ SKIP r15957's legs — the count reads /proc/self/fd, which this machine (${process.platform}) has not`);
report();
