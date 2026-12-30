'use strict';
// scripts/lib/drive-gate-each.cjs — A PROCESS OF ITS OWN for test-drive-gate ④ (row B-e5ba, 主开发 r19080): the gate of the module it is given stands in front of node's real fs, the folder
// it is given lies «on a drive», and ONE call may stand there. Then every function that the gate has wrapped is called once, by callback and by promise, those of an open file and the
// streams too. A call that waits for another one behind the gate would stand for ever: it is named. And an open file is closed while its read has the one place: does the close wait? Prints one line of JSON.
const fs = require('fs'), path = require('path');
const [, , MODULE, D] = process.argv, G = require(MODULE), P = fs.promises, uid = process.getuid(), gid = process.getgid();
const was = { cb: { ...fs }, native: fs.realpath.native, pr: { ...P } };
const gate = G.create({ one: 1, all: 1, readTable: () => `1 0 8:1 / / rw - ext4 /dev/sda1 rw\n2 1 0:50 / ${D} rw - nfs4 srv:/x rw\n` }).install();
const wrapped = { cb: Object.keys(fs).filter((k) => k !== 'promises' && typeof fs[k] === 'function' && fs[k] !== was.cb[k]), pr: Object.keys(P).filter((k) => typeof P[k] === 'function' && P[k] !== was.pr[k]) };
let n = 0; const at = (s) => path.join(D, s), file = () => { const f = at('f' + (++n)); fs.writeFileSync(f, 'some words'); return f; }, free = () => at('n' + (++n));
const tree = () => { const d = free(); fs.mkdirSync(path.join(d, 'a', 'b'), { recursive: true }); for (let i = 0; i < 12; i++) fs.writeFileSync(path.join(d, 'a', 'x' + i), 'x'); return d; }, dir = () => { const d = free(); fs.mkdirSync(d); return d; }, link = () => { const l = free(); fs.symlinkSync(file(), l); return l; };
const ARGS = { access: () => [file()], appendFile: () => [file(), 'more'], chmod: () => [file(), 0o600], chown: () => [file(), uid, gid], copyFile: () => [file(), free()], cp: () => [tree(), free(), { recursive: true }], lchown: () => [file(), uid, gid], link: () => [file(), free()],
  lstat: () => [file()], lutimes: () => [file(), 1, 1], mkdir: () => [path.join(free(), 'b', 'c'), { recursive: true }], mkdtemp: () => [at('t-')], mkdtempDisposable: () => [at('u-')], open: () => [file(), 'r'], opendir: () => [dir()], readFile: () => [file()], readdir: () => [D], readlink: () => [link()], realpath: () => [link()],
  rename: () => [file(), free()], rm: () => [tree(), { recursive: true, force: true }], rmdir: () => [dir()], stat: () => [file()], statfs: () => [D], symlink: () => [file(), free()], truncate: () => [file(), 2], unlink: () => [file()], utimes: () => [file(), 1, 1], writeFile: () => [free(), 'new'] };
const FD = { fstat: () => [], fchmod: () => [0o600], fchown: () => [uid, gid], fdatasync: () => [], fsync: () => [], ftruncate: () => [3], futimes: () => [1, 1], read: () => [Buffer.alloc(4), 0, 4, 0], readv: () => [[Buffer.alloc(4)], 0], write: () => [Buffer.from('ab'), 0, 2, 0], writev: () => [[Buffer.from('cd')], 0], close: () => [] };
const HANDLE = { stat: () => [], read: () => [Buffer.alloc(4), 0, 4, 0], write: () => [Buffer.from('ab'), 0, 2, 0], readv: () => [[Buffer.alloc(4)], 0], writev: () => [[Buffer.from('cd')], 0], sync: () => [], datasync: () => [], truncate: () => [3], chmod: () => [0o600], chown: () => [uid, gid], utimes: () => [1, 1], readFile: () => [], writeFile: () => ['whole'], appendFile: () => ['more'], close: () => [] };
const did = [], stuck = [], failed = [], up = setInterval(() => { }, 1000);
async function one(name, fn) {
  let t = null; const r = await Promise.race([Promise.resolve().then(fn).then(() => 'done', (e) => { failed.push(`${name}: ${e.code || e.message}`); return 'done'; }), new Promise((ok) => { t = setTimeout(ok, 1500, 'stuck'); })]); clearTimeout(t);
  if (r === 'stuck') stuck.push(name); else did.push(name); return r;
}
const cb = (f, args) => new Promise((ok, no) => f(...args, (e, v) => (e ? no(e) : ok(v))));
(async () => {
  for (const k of wrapped.cb) { if (FD[k]) { const fd = await cb(fs.open, [file(), 'r+']).catch(() => null); if (fd === null || await one(`fs.${k}`, () => cb(fs[k], [fd, ...FD[k]()])) === 'stuck') break; if (k !== 'close') await one(`fs.close after ${k}`, () => cb(fs.close, [fd])); } else if (ARGS[k]) { if (await one(`fs.${k}`, async () => { const v = await cb(fs[k], ARGS[k]()); if (k === 'open') await cb(fs.close, [v]); if (k === 'opendir') await v.close(); }) === 'stuck') break; } }
  if (!stuck.length) await one('fs.realpath.native', () => cb(fs.realpath.native, [link()]));
  for (const k of wrapped.pr) { if (stuck.length) break; if (ARGS[k]) await one(`promises.${k}`, async () => { const v = await P[k](...ARGS[k]()); if (k === 'open' || k === 'opendir') await v.close(); }); }
  for (const k of Object.keys(HANDLE)) { if (stuck.length) break; const h = await P.open(file(), 'r+'); await one(`handle.${k}`, () => h[k](...HANDLE[k]())); if (k !== 'close') await one(`handle.close after ${k}`, () => h.close()); }
  if (!stuck.length) await one('a stream read', () => new Promise((ok, no) => { let b = ''; fs.createReadStream(file()).on('data', (d) => { b += d; }).on('error', no).on('close', () => (b === 'some words' ? ok() : no(new Error('other words')))); }));
  if (!stuck.length) await one('a stream written', () => new Promise((ok, no) => { const f = free(); fs.createWriteStream(f).on('error', no).on('close', () => (fs.readFileSync(f, 'utf8') === 'streamed' ? ok() : no(new Error('other words')))).end('streamed'); }));
  if (!stuck.length) await one('many at once', () => Promise.all([...Array(40)].map(() => P.readFile(file()).then((b) => P.writeFile(free(), b)))));
  let closeWaits = null; if (!stuck.length) { const h = await P.open(file(), 'r'), read = h.read(Buffer.alloc(4), 0, 4, 0), shut = h.close(); closeWaits = gate.facts().waiting; await Promise.allSettled([read, shut]); }
  const f = gate.facts(); clearInterval(up); console.log(JSON.stringify({ did, stuck, failed, missing: [...wrapped.cb.filter((k) => !ARGS[k] && !FD[k]).map((k) => `fs.${k}`), ...wrapped.pr.filter((k) => !ARGS[k] && k !== 'lchmod').map((k) => `promises.${k}`)], standing: f.standing, waiting: f.waiting, closeWaits })); process.exit(0);
})();
