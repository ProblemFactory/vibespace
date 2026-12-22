// cache-folder-standin — lane bl-storage (主开发 r15229): WHAT test-mount-cache-folder STANDS ON, kept apart so that the fast suite
// test-s3-sign-standin proves it with no program before a box row hands real ones: two storages on the loopback that can be told to take no
// write and to know another sign-in (a WebDAV one of its own; the signing measure's S3 one with one step before it), the reader of a cache
// folder, and THE FOLDER'S NAME computed as the vendor's text reads (proved by the vendor's own published example).
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { s3StandIn, signedRequest } from './s3-sign-standin.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);

// ── THE TWO STORAGES: one shape. `takes` = does it take a write now; `accept(signIn)` = the one sign-in it knows; `puts` = every write asked;
// `give` = a file put there by somebody else ──
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A WEBDAV STORAGE ON THE LOOPBACK: one folder of files, no subfolder. What it does not speak is a 501, never an answer made up */
export function davStandIn({ onRequest = () => { } } = {}) {
  const D = { files: new Map(), who: null, takes: false, puts: [], odd: [], port: null };
  const basic = (w) => 'Basic ' + Buffer.from(`${w.user}:${w.pass}`).toString('base64');
  const entry = (name, f) => `<D:response><D:href>/${xml(encodeURIComponent(name))}</D:href><D:propstat><D:prop>${f ? `<D:resourcetype/><D:getcontentlength>${f.body.length}</D:getcontentlength><D:getlastmodified>${f.at.toUTCString()}</D:getlastmodified>` : '<D:resourcetype><D:collection/></D:resourcetype>'}</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>`;
  D.answer = ({ method, url, auth, depth, body }) => {
    const say = (status, text = '', type = 'text/plain') => ({ status, headers: { 'Content-Type': type, 'Content-Length': Buffer.byteLength(text) }, body: Buffer.from(text) });
    if (!D.who || auth !== basic(D.who)) return { ...say(401, 'another sign-in'), headers: { 'WWW-Authenticate': 'Basic realm="stand-in"', 'Content-Length': 15 } };
    const name = decodeURIComponent(String(url).split('?')[0]).replace(/^\/+/, ''), f = D.files.get(name);
    if (method === 'PROPFIND') {
      if (name && !f) return say(404, 'no such file');
      const rows = name ? entry(name, f) : entry('', null) + (depth === '0' ? '' : [...D.files].map(([k, x]) => entry(k, x)).join(''));
      return say(207, `<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:">${rows}</D:multistatus>`, 'application/xml; charset=utf-8');
    }
    if (method === 'PUT') {
      D.puts.push({ name, taken: D.takes });
      if (!D.takes) return say(403, 'no write is taken now');
      D.files.set(name, { body: Buffer.from(body), at: new Date() });
      return say(201);
    }
    if (method === 'DELETE') return !D.takes ? say(403, 'no write is taken now') : D.files.delete(name) ? say(204) : say(404, 'no such file');
    if (method === 'GET' || method === 'HEAD') return f ? { ...say(200, '', 'application/octet-stream'), headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': f.body.length }, body: method === 'HEAD' ? Buffer.alloc(0) : f.body } : say(404, 'no such file');
    D.odd.push(method);
    return say(501, 'the stand-in does not speak this request');
  };
  D.listen = async () => {
    D.server = http.createServer((q, res) => {
      const chunks = []; onRequest();
      q.on('data', (d) => chunks.push(d)); q.on('error', () => { });
      q.on('end', () => { const a = D.answer({ method: q.method, url: q.url, auth: q.headers.authorization || '', depth: q.headers.depth, body: Buffer.concat(chunks) }); res.writeHead(a.status, a.headers); res.end(a.body); });
    });
    await new Promise((r, no) => { D.server.on('error', no); D.server.listen(0, '127.0.0.1', r); });
    D.port = D.server.address().port;
    return D;
  };
  D.accept = (who) => { D.who = who; };
  D.give = (name, text) => { D.files.set(name, { body: Buffer.from(text), at: new Date() }); };
  D.clear = () => { D.files.clear(); D.puts.length = 0; };
  D.text = (name) => (D.files.has(name) ? D.files.get(name).body.toString() : null);
  D.close = () => new Promise((r) => { if (!D.server) { r(); return; } D.server.close(() => r()); D.server.closeAllConnections(); });
  return D;
}
/** THE S3 STORAGE: the signing measure's stand-in, its own check of every signature untouched, with one step before it: a write is refused
 *  while it takes none. It reads its keys at every request, so another sign-in is written over them */
export function shelfStandIn({ onRequest = () => { } } = {}) {
  const keys = { id: '', key: '', token: '' }, S = s3StandIn({ keys, onRequest }), whole = S.answer;
  S.takes = false; S.puts = []; S.odd = [];
  S.answer = (q) => {
    if (q.method === 'PUT') {
      S.puts.push({ name: decodeURIComponent(String(q.url).split('?')[0]).replace(/^\/shelf\//, ''), taken: S.takes });
      if (!S.takes) { const b = Buffer.from('<?xml version="1.0" encoding="UTF-8"?>\n<Error><Code>AccessDenied</Code><Message>no write is taken now</Message></Error>\n'); return { status: 403, headers: { 'Content-Type': 'application/xml', 'Content-Length': b.length }, body: b }; }
    }
    const a = whole(q);
    if (a.status === 501) S.odd.push(q.method);
    return a;
  };
  S.accept = (who) => { Object.assign(keys, who); };
  S.give = (name, text) => { S.objects.set(name, { body: Buffer.from(text), meta: [], at: new Date() }); };
  S.clear = () => { S.objects.clear(); S.puts.length = 0; };
  S.text = (name) => (S.objects.has(name) ? S.objects.get(name).body.toString() : null);
  return S;
}

/** THE FOLDER'S NAME AS THE VENDOR'S TEXT READS (fs/registry.go «Overridden», configmap «String», fs/newfs.go): every setting of the remote given
 *  by environment or by flag, sorted, `name='value'` with a quote doubled, joined by commas; the first five characters of its MD5 in the URL
 *  form of base64. The kind of the remote is no setting. */
export const hashOf = (settings) => crypto.createHash('md5').update([...settings.keys()].sort().map((k) => `${k}='${String(settings.get(k)).replace(/'/g, "''")}'`).join(',')).digest('base64url').slice(0, 5);
export const settingsOf = (env, flags, kind) => {
  const set = new Map();
  for (const [k, v] of Object.entries(env)) { const m = /^RCLONE_CONFIG_VS_(.+)$/.exec(k); if (m && m[1] !== 'TYPE') set.set(m[1].toLowerCase(), v); }
  for (const f of flags) { const m = new RegExp(`^--${kind}-([a-z0-9-]+)=(.*)$`).exec(f); if (m) set.set(m[1].replace(/-/g, '_'), m[2]); }
  return set;
};
export const folderAsRead = (env, flags, kind) => `VS{${hashOf(settingsOf(env, flags, kind))}}`;

export const rowOf = require(path.join(REPO, 'src/mount-providers/index.js')).rowOf;
const { obscure, reveal } = require(path.join(REPO, 'src/rclone-obscure.js'));
export const P = (k) => `RCLONE_CONFIG_VS_${k}`, plain = { _dec: (x) => x };
export const word = (n) => crypto.randomBytes(n).toString('hex');
/** the two kinds of storage: its stand-in, a sign-in, what the product hands the program for it (the product's own row); `again` = the same
 *  sign-in as the product hands it at another start */
export const KINDS = [
  { id: 's3', what: 'S3, temporary keys', sub: 'shelf', tls: true, open: shelfStandIn, signIn: () => ({ id: 'STANDIN' + word(5).toUpperCase(), key: word(20), token: word(24) }),
    remote: (S, w) => { const env = {}; return { env, at: rowOf('s3').rclone({ endpoint: `https://127.0.0.1:${S.port}`, bucket: 'shelf', prefix: '', accessKey: w.id, secretKeyEnc: w.key, sessionTokenEnc: w.token }, env, P, 'VS', plain) }; } },
  { id: 'webdav', what: 'WebDAV, a password', sub: '', tls: false, open: davStandIn, signIn: () => { const pass = word(12); return { user: 'someone', pass, form: obscure(pass) }; }, again: (w) => ({ ...w, form: obscure(w.pass) }),
    remote: (S, w) => { const env = {}; return { env, at: rowOf('webdav').rclone({ url: `http://127.0.0.1:${S.port}/`, vendor: 'other', user: w.user, passEnc: w.pass }, env, P, 'VS', { ...plain, _obscure: () => w.form }) }; } },
];

const ls = (d) => { try { return fs.readdirSync(d); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
/** the names of the folders under one cache folder (its data and its records) */
export const foldersIn = (dir) => [...new Set([...ls(path.join(dir, 'vfs')), ...ls(path.join(dir, 'vfsMeta'))])].sort();
/** what a cache folder holds of one file: its bytes, and whether its record says it still waits (null: no record, or one that does not read) */
export function heldIn(dir, folder, sub, name) {
  const read = (k) => { try { return fs.readFileSync(path.join(dir, k, folder, sub, name), 'utf8'); } catch { return null; } };
  let dirty = null; try { const j = JSON.parse(read('vfsMeta')); if (j && typeof j.Dirty === 'boolean') dirty = j.Dirty; } catch { }
  return { body: read('vfs'), dirty };
}

/** the legs that prove all of it with no program; `dir` = an empty folder of the caller's */
export async function cacheFolderLegs(ok, dir) {
  const D = davStandIn(), who = { user: 'someone', pass: 'one' }, auth = 'Basic ' + Buffer.from('someone:one').toString('base64');
  const ask = (method, url, more = {}) => D.answer({ method, url, auth, depth: '1', body: Buffer.alloc(0), ...more });
  D.accept(who);
  ok(ask('PROPFIND', '/', { auth: 'Basic ' + Buffer.from('someone:two').toString('base64') }).status === 401 && ask('PROPFIND', '/').status === 207, 'WebDAV: another sign-in is a 401, its own is answered');
  const no = ask('PUT', '/a.txt', { body: Buffer.from('x') });
  ok(no.status === 403 && D.text('a.txt') === null && D.puts.length === 1 && D.puts[0].taken === false, 'WebDAV: while it takes no write a write is a 403 and nothing is kept', D.puts);
  D.takes = true;
  const yes = ask('PUT', '/a.txt', { body: Buffer.from('four') }), list = ask('PROPFIND', '/').body.toString(), one = ask('PROPFIND', '/a.txt', { depth: '0' }).body.toString();
  ok(yes.status === 201 && D.text('a.txt') === 'four' && list.includes('<D:href>/a.txt</D:href>') && list.includes('<D:collection/>') && one.includes('<D:getcontentlength>4</D:getcontentlength>') && !one.includes('collection'), 'WebDAV: it takes the write, lists it and says its size', { yes: yes.status, one });
  ok(ask('PROPFIND', '/none.txt').status === 404 && ask('LOCK', '/a.txt').status === 501 && D.odd.length === 1, 'WebDAV: a file that is not there is a 404; what it does not speak is a 501 and is kept to be said');
  const S = shelfStandIn(), k1 = KINDS[0].signIn(), k2 = KINDS[0].signIn(), put = (k) => signedRequest({ method: 'PUT', url: '/shelf/a.txt', headers: [['Host', 'stand-in']], body: Buffer.from('x') }, k, { signed: ['host'] });
  S.accept(k1);
  const refused = S.answer(put(k1)); S.takes = true;
  const other = S.answer(put(k2)), kept = S.text('a.txt'), took = S.answer(put(k1)), after = S.text('a.txt'); S.accept(k2);
  ok(refused.status === 403 && other.status === 403 && kept === null && took.status === 200 && after === 'x' && S.answer(put(k2)).status === 200 && S.answer(put(k1)).status === 403, 'S3: no write taken is a 403; then its own sign-in alone writes, and another one written over it is the only one known', { refused: refused.status, other: other.status, took: took.status });
  D.give('theirs.txt', 'newer'); S.give('theirs.txt', 'newer');
  const head = S.answer(signedRequest({ method: 'HEAD', url: '/shelf/theirs.txt', headers: [['Host', 'stand-in']], body: Buffer.alloc(0) }, k2, { signed: ['host'] })), there = ask('PROPFIND', '/theirs.txt', { depth: '0' }).body.toString();
  ok(D.puts.length === 2 && D.text('theirs.txt') === 'newer' && there.includes('<D:getcontentlength>5</D:getcontentlength>') && head.status === 200 && Number(head.headers['Content-Length']) === 5 && S.text('theirs.txt') === 'newer', 'a file somebody else put on either storage is there with its size, and is no write of the program\'s', { head: head.status, there });
  // the vendor's own published example (fs/newfs_test.go at both versions): «:mockfs,potato='true':/tmp» is named «:mockfs{S_NHG}»
  ok(hashOf(new Map([['potato', 'true']])) === 'S_NHG', 'the folder\'s name is computed as the vendor\'s published example has it: potato=\'true\' is S_NHG');
  const env = { RCLONE_CONFIG_VS_TYPE: 's3', RCLONE_CONFIG_VS_B: "it's", RCLONE_CONFIG_VS_A: '1', RCLONE_CONFIG: '/x' }, set = settingsOf(env, ['--s3-c-d=false', '--vfs-x=1'], 's3');
  ok([...set.keys()].sort().join() === 'a,b,c_d' && hashOf(set) === hashOf(new Map([['c_d', 'false'], ['b', "it's"], ['a', '1']])) && hashOf(set) !== hashOf(new Map([['c_d', 'true'], ['b', "it's"], ['a', '1']])), 'the name is one of the remote\'s settings alone (its kind, the config file and another flag are none), in any order; one value moved is another name', [...set.keys()]);
  const pass = word(8), a = obscure(pass), b = obscure(pass);
  ok(a !== b && reveal(a) === pass && reveal(b) === pass, 'a form made with no kept start is another one each time (both reveal it): the start «scrambled again» of the measure is what every start of the product did before it kept one');
  // the reader of a cache folder, on one made by hand: a record that waits, one that does not, one that does not read, none
  const make = (k, name, text) => { const f = path.join(dir, k, 'VS{abcde}', 'shelf', name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  make('vfs', 'waits.txt', 'mine'); make('vfsMeta', 'waits.txt', '{\n\t"Size": 4,\n\t"Dirty": true\n}'); make('vfs', 'clean.txt', 'old'); make('vfsMeta', 'clean.txt', '{"Dirty": false}'); make('vfsMeta', 'torn.txt', '{"Dirty": tr');
  fs.mkdirSync(path.join(dir, 'vfsMeta', 'VS{fghij}'));
  const read = (name) => heldIn(dir, 'VS{abcde}', 'shelf', name);
  ok(foldersIn(dir).join() === 'VS{abcde},VS{fghij}' && foldersIn(path.join(dir, 'none')).length === 0 && read('waits.txt').dirty === true && read('waits.txt').body === 'mine' && read('clean.txt').dirty === false && read('torn.txt').dirty === null && read('none.txt').dirty === null && read('none.txt').body === null, 'the reader names each folder once and says of a file: waits, clean, or not known', [foldersIn(dir), read('waits.txt'), read('clean.txt'), read('torn.txt')]);
  // the same road over a loopback socket, as a program takes it
  await D.listen();
  try {
    const go = (method, at, more = {}) => fetch(`http://127.0.0.1:${D.port}${at}`, { method, headers: { Authorization: auth, Depth: '1' }, ...more }).then(async (r) => ({ status: r.status, text: await r.text() }));
    const saved = await go('PUT', '/b.txt', { body: 'over a socket' }), listed = await go('PROPFIND', '/'), got = await go('GET', '/b.txt'), gone = await go('DELETE', '/b.txt');
    ok(saved.status === 201 && listed.status === 207 && listed.text.includes('/b.txt') && got.text === 'over a socket' && gone.status === 204 && D.text('b.txt') === null, 'WebDAV over a loopback socket: written, listed, read back, removed', { saved: saved.status, listed: listed.status, got: got.status, gone: gone.status });
  } finally { await D.close(); }
}
