#!/usr/bin/env node
// test-folder-server-fence — 主开发 r15990 C and D (lane bl-tests-chrome): THE FOLDER A DEVICE SERVES FOR A MOUNT, AND THE FOLDER ALONE.
//   One real agent (the built bundle, the hub's own DeviceManager on its socket); every request goes byte for byte through the link to the
//   port the agent serves at. What befalls a file between the agent's look at it and its read is done by a copy of the bundle at that very line.
//   ① a share whose own path holds a link (a linked home, a Mac's /tmp) lists and reads as any other: each file is held against the folder's
//      real path; RED: held against the path as it was asked, nothing is there
//   ② A SHARED FOLDER HANDS OUT NOTHING THAT A LINK LEADS TO OUTSIDE IT, whatever the link looks like: 404, nothing told, whether something stands
//      there or not; a link that stays inside is followed; also in the share of ①; RED: a copy that holds nothing against the folder.
//      THE REAL PATH THE FENCE JUDGED IS WHAT IS OPENED: a link turned between the two changes nothing of what is read (RED: looked up by its name
//      again); a file that has become a link by then is not there (RED: opened as any path)
//      A link to a folder above itself ends where the system's own bound does (its RED: ⑦'s)
//   ③ the folder is found ONCE, at the serve: its link turned to another folder afterwards changes nothing of what is served; RED: a copy
//      that looks for it at every request serves the other
//   ④ A REPLY NEVER PROMISES MORE THAN IT SENDS on a connection that stays open: of a file shorter by its read, or whose read fails on the way,
//      the answer is cut there; RED: the next reply of that connection comes in the place of the missing bytes. Also where that answer still waits
//      its turn behind another; RED: a copy that ends the answer alone leaves the connection standing
//   ⑤ a file that cannot be opened after its look is answered by a status, and its connection goes on: 404 for one that is gone, 403 for
//      one that is closed to the agent; RED: the connection ends without a word
//   ⑥ a link that leads out of the share is not in its list (it told the kind, the size and the date of what it leads to); RED: as it was.
//      One entry that cannot be looked at is left out, and the others are listed; RED: their kinds asked for in one go, the list is empty
//   ⑦ WHERE A LINK LEADS IS THE SYSTEM'S WORD: links that stay inside are read and listed as the file they lead to, and a share is served at the folder its
//      own way leads to, each with its RED. A share that is itself a link goes by the name it was asked by
//   ⑧ a serve that fails says the code and the path as it was asked, never where that leads; RED: as it was. A folder whose real name is no UTF-8 is
//      not served (RED: another one of what is left of its name is). A write is refused: 405, nothing changed
// Every wait is bounded on what happened. The agents are this suite's own.
// Run: node scripts/test-folder-server-fence.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 20000, LOOK_MS = 400;   // LOOK_MS: how long the red that stands is looked at, once the agent has come to its read
const until = async (fn, ms = WAIT_MS, step = 10) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const T = scratchDir('folder-fence');
const kids = [], links = [];
const endAll = () => {
  for (const l of links) { try { l.dm.stop(); } catch { } try { l.sock.destroy(); } catch { } }
  for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } }
  try { endDaemonsAndWait(T); } catch { }
};
process.on('exit', () => { endAll(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(128 + os.constants.signals[sig]));

// ── the agent as it is built, and its copies ──
const VERSION = require('../package.json').version;
const bundle = await agentdBundle({ version: VERSION, outfile: path.join(T, 'agentd.js') });
const bsrc = fs.readFileSync(bundle, 'utf8');
const edits = [];   // every edit of every copy stands at exactly one place of the bundle
const edit = (name, src, from, to) => { const n = [...src.matchAll(from)].length; edits.push(`${name} ${n === 1 ? 'applied' : `NOT APPLIED (${n} places)`}`); return n === 1 ? src.replace(from, to) : src; };
// what befalls a file whose name says so, between the agent's look at it and its read: it leaves, it shrinks, the link that led to it is turned outside, it
// becomes such a link itself, the folder it stands in does, or the one the share stands in; or its read never says a word, or fails behind its first piece
const DISK = path.join(T, 'disk'), SHARE = path.join(DISK, 'share'), AWAY = path.join(DISK, 'away'), ELSE = path.join(DISK, 'elsewhere'), HIDDEN = path.join(AWAY, 'hidden.txt'), LINK = JSON.stringify(path.join(SHARE, 'turned-'));
const MEETS = /([\w$]+)\.createReadStream\((file\d*), \{ flags: \w+, start, end \}\)/g;
const unlooked = edit('unlooked', bsrc, /(let cst\d* = )([\w$]+\.lstatSync\((one\d*)\));/g, '$1/unlooked/.test($3) ? (() => { throw new Error("no look"); })() : $2;');
// …and the system says the name of what stands in «cased» as it was looked up first, by another case, as a disk that ignores case does
const cased = edit('cased', unlooked, /(named\d* = \(fd\d*\) => )([\w$]+\.readlinkSync\([^;]*?, "buffer"\));/g, '$1Buffer.from(String($2).replace("/cased", "/CASED"));');
const meets = edit('meets', cased, MEETS,
  (all, f, v) => `((w) => { const n = (/turned-(\\d)/.exec(w) || [])[1], dir = w.replace(/\\/[^/]*$/, "");
    if (/leaves/.test(w)) ${f}.rmSync(w); if (/shrinks/.test(w)) ${f}.truncateSync(w, 1000);
    if (n) { ${f}.unlinkSync(${LINK} + n); ${f}.symlinkSync(${JSON.stringify(HIDDEN)}, ${LINK} + n); }
    if (/swaps/.test(w)) { ${f}.rmSync(w); ${f}.symlinkSync(${JSON.stringify(HIDDEN)}, w); }
    if (/moves/.test(dir)) { ${f}.renameSync(dir, dir + "-was"); ${f}.symlinkSync(${JSON.stringify(AWAY)}, dir); }
    if (/above-/.test(dir)) { const up = dir.replace(/\\/[^/]*$/, ""); ${f}.renameSync(up, up + "-was"); ${f}.symlinkSync(${JSON.stringify(ELSE)}, up); }
    if (/silent/.test(w)) return new (require("stream").Readable)({ read() {} });
    const s = ${all}, read = s._read; if (/breaks/.test(w)) s._read = function (size) { if (this.bytesRead) this.destroy(Object.assign(new Error("no more"), { code: "EIO" })); else read.call(this, size); };
    return s; })(String(${v}))`);
const twice = (name, src, ...rows) => rows.reduce((s, [what, from, to]) => edit(`${name}/${what}`, s, from, to), src);
const UNHELD = ['held', /if \(!stillIn\d*\(fd\d*\)\) \{/g, 'if (false) {'], ABS = (/ inside\d*\((abs\d*)\);/.exec(bsrc) || [])[1];
const copies = {
  asAsked: edit('asAsked', bsrc, /[\w$]+\.realpathSync\.native\((asked\d*), REAL\d*\)/g, '$1'),
  open: edit('open', bsrc, /return b\d*\.equals\(d\d*\) \|\| /g, 'return true || '),
  // one agent, two edits that do not meet: the folder looked for at every request; its list tells of every link
  anew: twice('anew', bsrc, ['folder', /\.join\(root, (rel\d*) \|\| "\/"\)/g, '.join(root = require("fs").realpathSync(asked), $1 || "/")'], ['tells', /const (to\d*) = inside\d*\((one\d*)\);/g, 'const $1 = { st: require("fs").statSync($2) };']),
  // three again: the way of the folder and of a file, and a failed serve's words, as they were
  words: twice('words', bsrc, ['folder', /\.realpathSync\.native\((asked\d*), (REAL\d*)\)/g, '.realpathSync($1, $2)'], ['file', /\.realpathSync\.native\((p\d*), (REAL\d*)\)/g, '.realpathSync($1, $2)'], ['says', /error: `\$\{\(?(e\d*) && e\d*\.code\)? \|\| "ENOTDIR"\}: \$\{asked\d*\}`/g, 'error: $1 ? $1.message : "not a directory"']),
  unheld: twice('unheld', meets, UNHELD),   // what was opened is not held against the folder again
  byName: twice('byName', meets, UNHELD, ['links', /(JUDGED\d* = [\w$]+\.constants\.O_RDONLY) \| \([\w$]+\.constants\.O_NOFOLLOW \|\| 0\)/g, '$1'], ['asked', /\.createReadStream\(file\d*, (?=\{ flags)/g, `.createReadStream(${ABS}, `]),   // …nor opened as a path free of links, and it is looked up by its name again
  // three again: a short answer goes on; so does one whose read fails on the way; the folder's name is not asked for the way the file's is
  short: twice('short', meets, ['end', /rs\.once\("end", \(\) => \{\s*if \(rs\.bytesRead !== end - start \+ 1\)\s*cut\d*\(\);\s*\}\);/g, ''], ['error', /if \(res\.headersSent\) \{\s*cut\d*\(\);\s*return;\s*\}(?=\s*refuse)/g, 'if (res.headersSent) { res.end(); return; }'], ['named', /return caseless\d*\((own\d*)\) === caseless\d*\(root\d*\) && standsIn\d*\(at\d*, \1\);/g, 'return false;']),
  early: edit('early', meets, /rs\.once\("open", \((fd\d*)\) => \{/g, 'process.nextTick(($1) => {'),   // the head before the file is open
  // three again: a short answer that waits its turn ends itself alone; the kinds of a folder's entries asked for in one go; any folder at the share's place counts
  alone: twice('alone', meets, ['cut', /const (cut\d*) = \(\) => \{\s*\((res\d*)\.socket \|\| req\d*\.socket\)\.destroy\(\);\s*\};/g, 'const $1 = () => { $2.destroy(); };'], ['one go', /(names\d* = [\w$]+\.readdirSync\(file\d*\));/g, '$1.map((n) => { if (/unlooked/.test(n)) throw new Error("no look"); return n; });'], ['any', /caseless\d*\(own\d*\) === caseless\d*\(root\d*\) && /g, '']),
};
ok(!!ABS && edits.length === 21 && edits.every((e) => / applied$/.test(e)), `(the base: the built agent ${VERSION} and ${Object.keys(copies).length + 1} copies of it: ${edits.join(', ')})`);

const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });
const install = (name, src) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  return { name, root, state, token };
};
const { DeviceManager } = require('../src/agentd/client.js');
const linkTo = async (d) => {
  const at = await until(() => { try { const p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  if (!at) throw new Error(`the agent ${d.name} opened no socket in ${WAIT_MS / 1000} s`);
  const sock = net.connect(at); await new Promise((r, j) => { sock.once('connect', r); sock.once('error', j); });
  const dataDir = path.join(T, 'hub', d.name); fs.mkdirSync(dataDir, { recursive: true });
  const dm = new DeviceManager({ dataDir, bundlePath: bundle, version: VERSION, log: () => { }, transport: { kind: 'stream', hostToken: d.token, getStream: () => sock } });
  links.push({ dm, sock }); await dm.connect();
  return dm;
};
const serve = async (dm, folder) => { const { port } = await dm.serveFolder(folder, { by: 'system:test' }); return { dm, port }; };

/** the requests `asks` on ONE connection to a served port, in one piece; read until it closes, or as many replies as requests have come → each reply's status, its stated length, the
 *  text behind its head (up to the next head), and whether the agent closed the connection */
const talk = (s, ...asks) => talkFor({}, s, ...asks);
/** `after`: what has to have happened before the connection is looked at, for `ms` */
const talkFor = async ({ ms = WAIT_MS, after = null }, { dm, port }, ...asks) => {
  const f = await dm.tcpForward(port); let got = '', closed = false;
  f.onData = (b) => { got += b.toString('latin1'); }; f.onClose = () => { closed = true; };
  f.write(Buffer.from(asks.map(([method, p, more = '']) => `${method} ${p} HTTP/1.1\r\nHost: 127.0.0.1\r\n${more}\r\n`).join('')));
  const heads = () => [...got.matchAll(/HTTP\/1\.1 (\d{3}) [^\r]*\r\n[\s\S]*?\r\n\r\n/g)];
  const whole = () => { const h = heads(), last = h[asks.length - 1]; if (!last) return false; const n = Number((/content-length: (\d+)/i.exec(last[0]) || [])[1] || 0); return asks[asks.length - 1][0] === 'HEAD' || got.length >= last.index + last[0].length + n; };
  if (after) await until(after); await until(() => closed || whole(), ms); const ended = closed; try { f.close(); } catch { }
  const h = heads();
  return { ended, replies: h.map((m, i) => ({ status: Number(m[1]), length: Number((/content-length: (\d+)/i.exec(m[0]) || [])[1] ?? -1), body: got.slice(m.index + m[0].length, h[i + 1] ? h[i + 1].index : undefined) })) };
};
const one = async (s, method, p, more = '') => (await talk(s, [method, p, `${more}Connection: close\r\n`])).replies[0] || { status: 0, length: -1, body: '' };
const list = async (s, p = '/') => { const r = await one(s, 'PROPFIND', p, 'Depth: 1\r\n'); const rows = [...r.body.matchAll(/<D:href>([^<]*)<\/D:href>[\s\S]*?<\/D:response>/g)].map((m) => [decodeURIComponent(m[1]), Number((/getcontentlength>(\d+)</.exec(m[0]) || [])[1] ?? -1)]); return { status: r.status, names: rows.map(([n]) => n).sort(), sizes: Object.fromEntries(rows), called: (/displayname>([^<]*)</.exec(r.body) || [])[1] }; };

// ── the folders: the share, what stands beside it, and the links ──
const real = DISK, share = SHARE, CONTENT = 'a file of the shared folder\n', OUTSIDE = 'a file that nobody shared\n';
fs.mkdirSync(path.join(share, 'sub'), { recursive: true });
fs.writeFileSync(path.join(share, 'hello.txt'), CONTENT); fs.writeFileSync(path.join(share, 'sub', 'nested.txt'), 'nested\n');
fs.mkdirSync(path.join(ELSE, 'share'), { recursive: true }); fs.writeFileSync(path.join(ELSE, 'share', 'hello.txt'), OUTSIDE);
for (const d of ['away', 'share-next']) { fs.mkdirSync(path.join(real, d)); fs.writeFileSync(path.join(real, d, 'hidden.txt'), OUTSIDE); }
fs.symlinkSync(path.join(real, 'away'), path.join(share, 'out')); fs.symlinkSync(path.join(real, 'away', 'hidden.txt'), path.join(share, 'outfile')); fs.symlinkSync('../share-next', path.join(share, 'next'));
fs.symlinkSync('sub', path.join(share, 'in')); fs.symlinkSync('hello.txt', path.join(share, 'infile'));
// and others that lead out: to nothing, by a longer way, by a name that is no UTF-8
fs.symlinkSync('../none.txt', path.join(share, 'nowhere')); fs.writeFileSync(path.join(real, 'secret.txt'), OUTSIDE); fs.symlinkSync('out/../secret.txt', path.join(share, 'climbs'));
let odd = true; try { const at = Buffer.concat([Buffer.from(path.join(real, 'away-')), Buffer.from([0xff])]); fs.mkdirSync(at); fs.writeFileSync(Buffer.concat([at, Buffer.from('/hidden.txt')]), OUTSIDE); fs.symlinkSync(at, path.join(share, 'odd')); fs.mkdirSync(Buffer.concat([Buffer.from(path.join(share, 'in-')), Buffer.from([0xff])])); fs.writeFileSync(Buffer.concat([Buffer.from(path.join(share, 'in-')), Buffer.from([0xff]), Buffer.from('/nested.txt')]), 'nested\n'); fs.symlinkSync(Buffer.concat([Buffer.from('in-'), Buffer.from([0xff])]), path.join(share, 'oddin')); } catch { odd = false; }
fs.symlinkSync('.', path.join(share, 'loop'));   // and one to its own folder
const linked = path.join(T, 'linked'); fs.symlinkSync(real, linked);   // a link on the share's own way
const other = path.join(T, 'other'); fs.mkdirSync(path.join(other, 'share'), { recursive: true }); fs.writeFileSync(path.join(other, 'share', 'hello.txt'), 'another folder\n');

const FENCED = [['GET', '/out/hidden.txt'], ['HEAD', '/out/hidden.txt'], ['GET', '/outfile'], ['HEAD', '/outfile'], ['PROPFIND', '/out'], ['PROPFIND', '/outfile'], ['GET', '/next/hidden.txt'], ['PROPFIND', '/next'], ['GET', '/climbs'], ['HEAD', '/climbs'], ['PROPFIND', '/climbs'],
  ...(odd ? [['GET', '/odd/hidden.txt'], ['PROPFIND', '/odd']] : []), ['GET', '/out/none.txt'], ['GET', '/nowhere'], ['PROPFIND', '/nowhere']];
const fence = async (s) => {
  const no = []; for (const [m, p] of FENCED) { const r = await one(s, m, p, m === 'PROPFIND' ? 'Depth: 1\r\n' : ''); no.push(`${r.status}${/hidden|nobody|getlastmodified/.test(r.body) ? ' TOLD' : ''}`); }
  return { no, within: (await one(s, 'GET', '/in/nested.txt')).body, file: (await one(s, 'GET', '/infile')).body, odd: odd ? (await one(s, 'GET', '/oddin/nested.txt')).body : null };
};
const refusedAll = (f) => f.no.every((x) => x === '404');

try {
  const [now, meet, asAsked, open, anew, words, unheld, byName, short, early, alone] = await Promise.all([['now', bsrc], ['meets', meets], ...Object.entries(copies)].map(([n, src]) => linkTo(install(n, src))));
  const plain = await serve(now, share), behind = await serve(now, path.join(linked, 'share'));

  console.log('① A SHARE BEHIND A LINK');
  {
    const p = await list(plain), b = await list(behind), f = (await one(behind, 'GET', '/hello.txt')), n = await one(behind, 'GET', '/sub/nested.txt', 'Range: bytes=1-3\r\n');
    ok(p.status === 207 && p.names.includes('/hello.txt') && p.names.includes('/sub/'), '(a share on a plain path lists)', p);
    ok(b.status === 207 && b.names.join() === p.names.join() && f.status === 200 && f.body === CONTENT && n.status === 206 && n.body === 'est', 'a share whose own path holds a link lists the same, and its files are read, whole and in part', { b, f, n });
    const s = await serve(asAsked, path.join(linked, 'share')), r = await list(s), g = await one(s, 'GET', '/hello.txt');
    ok(r.status === 404 && g.status === 404, 'RED: held against the path as it was asked, nothing is there', { r, g });
  }

  console.log('② THE FOLDER ALONE');
  {
    if (!odd) console.log('  · SKIP the links to a name that is no UTF-8: this disk takes no such name');
    const p = await fence(plain), b = await fence(behind);
    ok(refusedAll(p) && refusedAll(b), `nothing that a link leads to outside the share is there (${FENCED.length} asks), whether something stands there or not: 404, nothing told; behind a link too`, { p: p.no, b: b.no });
    ok([p, b].every((x) => x.within === 'nested\n' && x.file === CONTENT && (!odd || x.odd === 'nested\n')), `a link that stays inside is followed${odd ? ', to a name that is no UTF-8 too' : ''}`, { p, b });
    const up = await one(behind, 'GET', '/../away/hidden.txt'), enc = await one(behind, 'GET', '/%2e%2e/away/hidden.txt');
    ok(up.status === 403 && enc.status === 403, 'and a path that climbs out by its own words is refused', { up, enc });
    const r = await fence(await serve(open, share)), red = r.no.slice(0, odd ? 13 : 11);
    ok(red.every((x, i) => (FENCED[i][0] === 'HEAD' ? x === '200' : / TOLD$/.test(x))), `RED (a copy that holds nothing against the folder): what nobody shared is read, by each of the ${red.length} asks for something that stands there`, r.no);
    const turn = async (dm, n) => { fs.writeFileSync(path.join(share, `turned-${n}.txt`), CONTENT); fs.symlinkSync(`turned-${n}.txt`, path.join(share, `turned-${n}`)); const r = await one(await serve(dm, share), 'GET', `/turned-${n}`); return { status: r.status, body: r.body, leads: fs.readlinkSync(path.join(share, `turned-${n}`)) }; };
    const t = await turn(meet, 1), tR = await turn(byName, 2);
    ok(t.status === 200 && t.body === CONTENT && t.leads === HIDDEN, 'a link turned between the judgement and the read: the real path the fence judged is what is opened', t);
    ok(tR.body === OUTSIDE && tR.leads === HIDDEN, 'RED (judged, then looked up by its name again): what it leads to now is handed out', tR);
    /** a file that has become a link by its read, or stands in a folder that has → its reply, the next one of the connection, and where the link leads now */
    const becomes = async (dm, name, file = '') => { const at = path.join(share, name); if (file) fs.mkdirSync(at); fs.writeFileSync(path.join(at, file), CONTENT); const x = await talk(await serve(dm, share), ['GET', `/${name}${file && `/${file}`}`], ['GET', '/hello.txt']); return { status: x.replies[0]?.status, body: x.replies[0]?.body, next: x.replies[1]?.body, leads: fs.readlinkSync(at) }; };
    const gone = (x, to) => x.status === 404 && x.body === '' && x.next === CONTENT && x.leads === to;
    const s1 = await becomes(meet, 'swaps-1'), s2 = await becomes(unheld, 'swaps-2'), sR = await becomes(byName, 'swaps-3');
    ok(gone(s1, HIDDEN) && gone(s2, HIDDEN), 'a file that has become a link by its read is not there: a judged path is opened as one that is free of links (alone too: a copy that asks nothing more)', { s1, s2 });
    ok(sR.status === 200 && sR.body === OUTSIDE && sR.leads === HIDDEN, 'RED (opened as any path): what it leads to is handed out', sR);
    if (!fs.existsSync('/proc/self/fd')) console.log('  · SKIP three legs of ②: not on this system');
    else {
      const m = await becomes(meet, 'moves-1', 'hidden.txt'), mR = await becomes(unheld, 'moves-2', 'hidden.txt');
      ok(gone(m, AWAY), 'the open file\'s own path is held against the share before its head goes out, and the connection goes on', m);
      ok(mR.status === 200 && mR.leads === AWAY && OUTSIDE.startsWith(mR.body) && mR.body !== '', 'RED (it is not): what stands there is handed out', mR);
      const above = async (dm, n) => { const up = path.join(real, `above-${n}`), at = path.join(up, 'share'); fs.mkdirSync(at, { recursive: true }); fs.writeFileSync(path.join(at, 'hello.txt'), CONTENT); const r = await one(await serve(dm, at), 'GET', '/hello.txt'); return { status: r.status, body: r.body, leads: fs.readlinkSync(up) }; };
      const u = await above(meet, 1), uR = await above(alone, 2);
      ok(u.status === 404 && u.body === '' && u.leads === ELSE, 'the same where the folder the share stands in has become a link by then', u);
      ok(uR.status === 200 && uR.leads === ELSE && OUTSIDE.startsWith(uR.body) && uR.body !== '', 'RED (any folder that stands at the share\'s place counts for it): what stands there is handed out', uR);
      const cs = path.join(real, 'cased'); fs.mkdirSync(cs); fs.writeFileSync(path.join(cs, 'hello.txt'), CONTENT);
      const c = await one(await serve(meet, cs), 'GET', '/hello.txt'), cR = await one(await serve(short, cs), 'GET', '/hello.txt');
      ok(c.status === 200 && c.body === CONTENT, 'a folder whose name the system says by another case than it was asked for: its files are read', c);
      ok(cR.status === 404, 'RED (held against the asked spelling alone): none is there', cR);
    }
    const loops = (n) => `/${'loop/'.repeat(n)}hello.txt`, few = await one(plain, 'GET', loops(3)), many = await one(plain, 'GET', loops(60)), on = await one(await serve(words, share), 'GET', loops(60));
    ok(few.status === 200 && few.body === CONTENT && many.status === 404, 'a link to its own folder is followed, and ends where the system\'s own bound on links does (60 of them: 404)', [few.status, many.status]);
    ok(on.status === 200, 'RED (the way worked out without the system): it leads on', on.status);
  }

  console.log('③ THE FOLDER IS FOUND ONCE');
  {
    const turned = async (dm, name) => { const at = path.join(T, name); fs.symlinkSync(real, at); const s = await serve(dm, path.join(at, 'share')), before = (await one(s, 'GET', '/hello.txt')); fs.unlinkSync(at); fs.symlinkSync(other, at); return { before: before.body || before.status, after: await one(s, 'GET', '/hello.txt') }; };
    const g = await turned(now, 'turns'), r = await turned(anew, 'turns-red');
    ok(g.before === CONTENT && g.after.status === 200 && g.after.body === CONTENT, 'the link on the share\'s way turned to another folder: the folder that was served is served on, never the other', g);
    ok(r.before === CONTENT && r.after.body === 'another folder\n', 'RED (a copy that looks for it at every request): the other folder is served', r);
  }

  console.log('④ A REPLY PROMISES WHAT IT SENDS');
  {
    const cut = async (dm, name) => { fs.writeFileSync(path.join(share, name), Buffer.alloc(4096, 'x')); return talk(await serve(dm, share), ['GET', `/${name}`], ['GET', '/hello.txt']); };
    const g = await cut(meet, 'shrinks-1'), r = await cut(short, 'shrinks-2'), told = (x) => ({ ended: x.ended, replies: x.replies.map((y) => `${y.status} ${y.length} (${y.body.length} came)`) });
    ok(g.ended && g.replies.length === 1 && g.replies[0].length === 4096 && g.replies[0].body.length === 1000, 'its answer said 4096 bytes and 1000 came: the connection ends there', told(g));
    ok(r.replies.length === 2 && r.replies[0].length === 4096 && r.replies[0].body.length === 1000 && r.replies[1].body === CONTENT, 'RED: the connection goes on, and the next reply comes in the place of the missing bytes', told(r));
    const breaks = async (dm, name) => { fs.writeFileSync(path.join(share, name), Buffer.alloc(4 * 65536, 'x')); return talk(await serve(dm, share), ['GET', `/${name}`], ['GET', '/hello.txt']); };
    const e = await breaks(meet, 'breaks-1'), eR = await breaks(short, 'breaks-2'), part = (x) => x.replies[0]?.status === 200 && x.replies[0].length === 4 * 65536 && x.replies[0].body.length < 4 * 65536;
    ok(e.ended && e.replies.length === 1 && part(e), 'a read that fails once the head has gone out: the connection ends there', told(e));
    ok(eR.replies.length === 2 && part(eR) && eR.replies[1].body === CONTENT, 'RED (the answer is ended alone): the next reply comes in the place of the missing bytes', told(eR));
    const behindOne = async (dm, name, ms, seen = false) => { const at = path.join(share, name); fs.writeFileSync(path.join(share, 'silent.txt'), CONTENT); fs.writeFileSync(at, Buffer.alloc(4096, 'x')); return talkFor({ ms, after: seen && (() => fs.statSync(at).size === 1000) }, await serve(dm, share), ['GET', '/silent.txt'], ['GET', `/${name}`]); };
    const w = await behindOne(meet, 'shrinks-3', WAIT_MS), wR = await behindOne(alone, 'shrinks-4', LOOK_MS, true);
    ok(w.ended && w.replies.length === 0, 'the same where it still waits its turn behind another answer: the connection ends', told(w));
    ok(!wR.ended && wR.replies.length === 0 && fs.statSync(path.join(share, 'shrinks-4')).size === 1000, 'RED (it ends itself alone, and holds no connection yet): the connection stands', told(wR));
  }

  console.log('⑤ A FILE THAT DOES NOT OPEN');
  {
    const asks = async (dm, name, mode) => { const p = path.join(share, name); fs.writeFileSync(p, 'some words'); if (mode !== undefined) fs.chmodSync(p, mode); const x = await talk(await serve(dm, share), ['GET', `/${name}`], ['GET', '/hello.txt']); fs.rmSync(p, { force: true }); return { ended: x.ended, first: x.replies[0] || null, next: x.replies[1]?.body || null }; };
    const g = await asks(meet, 'leaves-1'), r = await asks(early, 'leaves-2');
    ok(g.first?.status === 404 && g.first.length === 0 && g.next === CONTENT && !g.ended, 'gone since it was looked at: 404 with no byte, and the next request on that connection is answered', g);
    ok(r.ended && r.first === null, 'RED (the head before the file is open): the connection ends without a word', r);
    if (process.getuid?.() === 0) console.log('  · SKIP a file closed to the agent: this suite runs as root, for whom none is');
    else {
      const c = await asks(now, 'closed-1', 0o000), cR = await asks(early, 'closed-2', 0o000);
      ok(c.first?.status === 403 && c.first.length === 0 && c.next === CONTENT && !c.ended, 'closed to the agent: 403 with no byte, and the connection goes on', c);
      ok(cR.ended && cR.first === null, 'RED: the connection ends without a word', cR);
    }
  }

  console.log('⑥ WHAT ITS LIST TELLS');
  {
    const g = await list(plain), b = await list(behind), r = await list(await serve(anew, share)), OUT = /^\/(?:out|outfile|next|climbs|odd)\/?$/, OUTS = odd ? 5 : 4;
    ok([g, b].every((x) => !x.names.some((n) => OUT.test(n)) && x.names.includes('/in/') && x.names.includes('/infile')), 'a link that leads out is not in the list, one that stays inside is', { g: g.names, b: b.names });
    ok(r.names.filter((n) => OUT.test(n)).length === OUTS, `RED: as it was, all ${OUTS} are listed with what they lead to`, r.names);
    fs.mkdirSync(path.join(share, 'many')); for (const n of ['a.txt', 'unlooked.txt', 'z.txt']) fs.writeFileSync(path.join(share, 'many', n), CONTENT);
    const m = await list(await serve(meet, share), '/many'), mR = await list(await serve(alone, share), '/many');
    ok(m.status === 207 && m.names.join() === '/many/,/many/a.txt,/many/z.txt', 'an entry that cannot be looked at is left out, and the others are listed', m);
    ok(mR.status === 207 && mR.names.join() === '/many/', 'RED (their kinds asked for in one go): the whole list is gone', mR);
  }

  console.log('⑦ WHERE A LINK LEADS');
  {
    const at = path.join(real, 'links'), LED = 'where the link leads\n', ANOTHER = 'another file of that name, at the top\n';
    fs.mkdirSync(path.join(at, 'versions', '7'), { recursive: true }); fs.symlinkSync('versions/7', path.join(at, 'cur'));
    for (const n of ['notes', 'only']) { fs.writeFileSync(path.join(at, 'versions', `${n}.txt`), LED); fs.symlinkSync(`cur/../${n}.txt`, path.join(at, n)); }
    fs.writeFileSync(path.join(at, 'notes.txt'), ANOTHER);
    const look = async (s) => { const l = await list(s), n = await one(s, 'GET', '/notes'), o = await one(s, 'GET', '/only'); const read = (x) => (x.status === 200 ? x.body : x.status); return { notes: read(n), only: read(o), listed: [l.sizes['/notes'], l.sizes['/only']] }; };
    const g = await look(await serve(now, at)), r = await look(await serve(words, at));
    ok(g.notes === LED && g.only === LED && g.listed.every((n) => n === LED.length), 'a link through another that stays inside is read and listed as the file it leads to, with another of its name at the top and without', g);
    ok(r.notes === ANOTHER && r.only === 404 && r.listed[0] === ANOTHER.length && r.listed[1] === undefined, 'RED (its way worked out without the system): the other file\'s bytes, and the second is not there', r);
    const ways = path.join(T, 'ways'), way = path.join(ways, 'way'); fs.mkdirSync(path.join(ways, 'deep', '7'), { recursive: true }); fs.symlinkSync('deep/7', path.join(ways, 'cur')); fs.symlinkSync('cur/../served', way);
    for (const [d, text] of [[path.join(ways, 'deep', 'served'), LED], [path.join(ways, 'served'), ANOTHER]]) { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'hello.txt'), text); }
    const w = await one(await serve(now, way), 'GET', '/hello.txt'), wR = await one(await serve(words, way), 'GET', '/hello.txt');
    ok(w.body === LED, 'a share whose own way holds such a link is served at the folder the system leads to', w);
    ok(wR.body === ANOTHER, 'RED: another folder is served', wR);
    const itself = path.join(T, 'itself'); fs.symlinkSync(share, itself);
    const r1 = await now.serveFolder(itself, { by: 'system:test' }), s1 = { dm: now, port: r1.port }, l1 = await list(s1), f1 = await one(s1, 'GET', '/hello.txt');
    ok(r1.root === itself && l1.called === 'itself' && l1.names.includes('/hello.txt') && f1.body === CONTENT, 'a share that is itself a link: its files are read, and it goes by the name it was asked by', { root: r1.root === itself, called: l1.called, f1 });
  }

  console.log('⑧ A SERVE THAT FAILS, AND A WRITE');
  {
    const outdir = path.join(T, 'outdir'), isfile = path.join(T, 'isfile'); fs.symlinkSync(AWAY, outdir); fs.symlinkSync(HIDDEN, isfile);
    const says = async (dm, p) => { try { await dm.serveFolder(p, { by: 'system:test' }); return 'served'; } catch (e) { return String(e.message); } };
    const none = path.join(outdir, 'none'), g = [await says(now, none), await says(now, isfile)], r = await says(words, none);
    ok(g[0] === `ENOENT: ${none}` && g[1] === `ENOTDIR: ${isfile}`, 'a folder that is not there, and one that is a file: the code and the path as it was asked', g);
    ok(r.includes(path.join(AWAY, 'none')), 'RED (the error\'s own words, as it was): they say where that path leads', r);
    if (odd) {
      const oddway = path.join(T, 'oddway'); fs.symlinkSync(Buffer.concat([Buffer.from(path.join(real, 'away-')), Buffer.from([0xff])]), oddway); fs.mkdirSync(path.join(real, 'away-\ufffd'));
      const o = await says(now, oddway), oR = await says(words, oddway);
      ok(o === `EILSEQ: ${oddway}`, 'a folder whose real name is no UTF-8 is not served, and it is said by a code', o);
      ok(oR === 'served', 'RED (found by its name in words): another folder is served in its place', oR);
    }
    const w = []; for (const [m, p] of [['PUT', '/hello.txt'], ['DELETE', '/hello.txt'], ['MKCOL', '/made'], ['MOVE', '/hello.txt'], ['PUT', '/outfile'], ['DELETE', '/outfile']]) w.push((await one(plain, m, p)).status);
    ok(w.every((x) => x === 405) && fs.readFileSync(path.join(share, 'hello.txt'), 'utf8') === CONTENT && fs.readFileSync(HIDDEN, 'utf8') === OUTSIDE && !fs.existsSync(path.join(share, 'made')) && fs.lstatSync(path.join(share, 'outfile')).isSymbolicLink(), 'a write is refused, whatever it names: 405, and nothing is changed', w);
  }
} catch (e) {
  ok(false, `the suite threw: ${String((e && e.stack) || e).slice(0, 1200)}`);
}
report();
