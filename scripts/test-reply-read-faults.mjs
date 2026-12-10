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
      const e = await ask(h.url(`/api/plugins/manifests/${p.enable}/enabled`), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: true, trusted: true }) });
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
report();
