#!/usr/bin/env node
// test-vfs-cache-carry — WHAT WAITS TO BE UPLOADED IS HANDED ON (lane bl-storage, 主开发 r15248 B; cut out of test-vfs-cache-place's ⑦ by r15341): the mount
// program names its folder inside a storage's cache by a cut of its settings, the sign-in among them, and takes up what waits only from the folder of
// its own name. PURE rules (src/vfs-cache-carry.js), then the REAL connect over the REAL child (src/server/vfs-cache-child.js) and a stand-in program
// that makes its folder as the vendor's text reads (scripts/lib/vfs-cache-world.mjs): a renewed sign-in carries what waits; a folder not read, two
// folders or an unproven name carry nothing; an interrupted carry is finished before anything starts; the S3 switch of a newer program is given where
// the start leaves nothing behind by it, at a brand-new storage's first start too, and is taken back where the folder was in fact not renamed. Its other
// half, what is left behind, is test-vfs-cache-left. Each rule with its red copy
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, require, pass, fail, ok, editAnchor, sleep, META_DIRTY, META_CLEAN, D, S3_SWITCH, MountManager, CARRY, CS, realStarter, world, put, deaf, folderAsRead, foldersIn, heldIn } from './lib/vfs-cache-world.mjs';

try {
  const V = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`RCLONE_CONFIG_VS_${k}`, v]));
  const S3E = V({ TYPE: 's3', PROVIDER: 'Other', ENDPOINT: 'https://s3.example', ACCESS_KEY_ID: 'A1', SECRET_ACCESS_KEY: "it's", FORCE_PATH_STYLE: 'true' });
  ok(CARRY.folderName(V({ TYPE: 'mockfs', POTATO: 'true' })) === 'VS{S_NHG}', "⑦ PURE: the folder's name is the vendor's published example (potato='true' is S_NHG)");
  ok([[S3E, [], 's3'], [S3E, ['--s3-use-accept-encoding-gzip=false', '--timeout', '60s', '--vfs-cache-mode', 'full'], 's3'], [V({ TYPE: 'webdav', URL: 'https://d/', USER: 'u', PASS: 'x' }), ['--s3-a=b'], 'webdav']]
    .every(([e, a, k]) => CARRY.folderName(e, a) === folderAsRead(e, a, k)), "⑦ PURE: the product's name is the stand-in's own reading of it, for an S3 and a WebDAV remote, with the S3 flag and without");
  ok(CARRY.folderName(V({ TYPE: 'local' })) === 'VS' && CARRY.folderName(S3E, ['--s3-some-switch']) === null, '⑦ PURE: no setting ⇒ the bare name; a flag of the kind in a spelling not read ⇒ no name (nothing is ever renamed on it)');
  const of = (e, at = 'VS:shelf/a') => CARRY.whoseOf(e, at, 'salt'), less = (e, ...ks) => Object.fromEntries(Object.entries(e).filter(([k]) => !ks.includes(k.slice('RCLONE_CONFIG_VS_'.length))));
  const DAV = V({ TYPE: 'webdav', URL: 'https://d/', USER: 'u', PASS: 'one' }), SF = V({ TYPE: 'sftp', HOST: 'h', PORT: '22', USER: 'u', PASS: 'one' }), OD = V({ TYPE: 'onedrive', DRIVE_ID: 'd1', TOKEN: '{"refresh_token":"r1"}' }), GD = V({ TYPE: 'drive', SCOPE: 'drive', TOKEN: '{"access_token":"a1","refresh_token":"r1"}' });
  const same = [['S3: new keys, a session token, the older signature form', of(S3E), of({ ...S3E, ...V({ ACCESS_KEY_ID: 'A2', SECRET_ACCESS_KEY: 'two', SESSION_TOKEN: 't', V2_AUTH: 'true' }) })], ['S3: another folder of the bucket', of(S3E), of(S3E, 'VS:shelf/b')],
    ['WebDAV: a new pass-phrase', of(DAV, 'VS:'), of({ ...DAV, ...V({ PASS: 'two' }) }, 'VS:')], ['SFTP: a new pass-phrase', of(SF, 'VS:'), of({ ...SF, ...V({ PASS: 'two' }) }, 'VS:')],
    ['OneDrive: a renewed sign-in', of(OD, 'VS:'), of({ ...OD, ...V({ TOKEN: '{"refresh_token":"r2"}' }) }, 'VS:')], ['Google Drive: a new access token under the same renewal token', of(GD, 'VS:'), of({ ...GD, ...V({ TOKEN: '{"access_token":"a2","refresh_token":"r1"}' }) }, 'VS:')]];
  const apart = [['S3: another bucket', of(S3E), of(S3E, 'VS:other')], ['S3: another address', of(S3E), of({ ...S3E, ...V({ ENDPOINT: 'https://s4.example' }) })], ['WebDAV: another user', of(DAV, 'VS:'), of({ ...DAV, ...V({ USER: 'v' }) }, 'VS:')],
    ['SFTP: another address', of(SF, 'VS:'), of({ ...SF, ...V({ HOST: 'g' }) }, 'VS:')], ['OneDrive: another drive', of(OD, 'VS:'), of({ ...OD, ...V({ DRIVE_ID: 'd2' }) }, 'VS:')], ['Google Drive: another renewal token', of(GD, 'VS:'), of({ ...GD, ...V({ TOKEN: '{"refresh_token":"r2"}' }) }, 'VS:')],
    ['Google Drive: a shared drive', of(GD, 'VS:'), of({ ...GD, ...V({ TEAM_DRIVE: 't1' }) }, 'VS:')], ['a setting this table does not know', of(DAV, 'VS:'), of({ ...DAV, ...V({ SOMETHING: '1' }) }, 'VS:')]];
  const unknown = [['S3 with no bucket', of(S3E, 'VS:')], ['OneDrive with no drive id', of(less(OD, 'DRIVE_ID'), 'VS:')], ['Google Drive with a token that does not read', of({ ...GD, ...V({ TOKEN: 'x' }) }, 'VS:')], ['a kind with no account named', of(V({ TYPE: 'b2', KEY: 'k' }), 'VS:b')]];
  ok(same.every(([, a, b]) => !!a && a === b) && apart.every(([, a, b]) => !!a && !!b && a !== b) && unknown.every(([, a]) => a === null) && CARRY.whoseOf(S3E, 'VS:shelf', 'other salt') !== CARRY.whoseOf(S3E, 'VS:shelf', 'salt'),
    `⑦ PURE: whose storage — the same for ${same.length} changes of a sign-in, another for ${apart.length} changes of the storage, not known for ${unknown.length}; salted`, JSON.stringify([same.filter(([, a, b]) => a !== b), apart.filter(([, a, b]) => a === b), unknown.filter(([, a]) => a !== null)].map((l) => l.map(([n]) => n))));
  const made = (name, before, names) => JSON.stringify(CARRY.madeBy({ name, before, names }));
  ok(made('a', null, ['a', 'b']) === '{"name":"a","sure":true}' && made('a', ['a', 'b'], ['a', 'b']) === '{"name":"a","sure":true}' && made('a', ['b'], ['a', 'b', 'c']) === '{"name":"c","sure":false}' && made('a', ['b'], ['b', 'c']) === '{"name":"c","sure":false}'
    && made('a', ['b'], ['b']) === '{"name":null,"sure":false}' && made('a', null, ['c']) === '{"name":"c","sure":false}' && made('a', null, ['b', 'c']) === '{"name":null,"sure":false}', '⑦ PURE: the folder the program made — proven only when the one worked out stands and no other appeared beside it; else the only one it can be, else not known');

  const may = (name, sure, now, names) => CARRY.handOn({ last: { name, ok: sure }, now, names });
  ok(may('a', true, 'a', null) === 'yes' && may('a', true, 'b', ['a', 'c']) === 'yes' && may('a', true, 'b', null) === 'unread' && may('a', true, 'b', ['a', 'b']) === 'both' && may('a', false, 'b', ['a']) === 'unknown' && may(null, false, 'b', ['c']) === 'unknown'
    && may('a', true, 'b', []) === 'none' && may('a', false, 'b', ['b', 'c']) === 'none' && may(null, false, 'b', ['b']) === 'none', '⑦ PURE: may a start open another folder than the last one did — one word for the rename and for a new switch: yes, nothing stands of it, or why it keeps its name (not read is never «none»)');
  const sw = (last, names, older = 'a') => CARRY.handOn({ last, now: 'b', names, older }), mine = { name: 'c', ok: true, other: false }, foreign = { name: 'c', ok: false, other: true };   // a switch new at this start; without it: 'a'
  ok(sw(mine, ['a']) === 'older' && sw(mine, ['a', 'c']) === 'older' && sw({ name: null, ok: false, other: false }, ['a']) === 'older' && sw({ ...mine, name: 'a' }, ['a']) === 'yes' && sw(mine, ['d']) === 'none' && sw(mine, ['c']) === 'yes', '⑦ PURE: a new switch waits while the folder the older form opens stands and is not the last start\'s (主开发 r15372 (c)); the last start\'s own is handed on');
  ok(sw(foreign, ['c']) === 'none' && sw({ ...foreign, other: false }, ['c']) === 'unknown' && sw(foreign, ['a', 'c']) === 'older' && sw({ ...foreign, name: 'a' }, ['a']) === 'older' && sw(foreign, null) === 'unread', '⑦ PURE: the last start\'s folder held a storage KNOWN to be another one: nothing of this one is left in it; not known whose stays a reason to keep the form (r15372 (f))');

  // a renewed sign-in
  const w = world(MountManager, 'now'), id = w.s3('renewed'), dir = w.dir(id), landed = [];
  const c1 = await w.connect(id); put(dir, c1.start.name, 'shelf', 'waits.txt', META_DIRTY);
  const c1b = await w.connect(id);
  ok(c1.starts === 1 && c1.note.name === c1.start.name && c1.note.sure === true && !!c1.note.of && c1.left === null && c1b.asks.join() === 'look' && c1b.start.waits.dirty === true, '⑦ the usual start asks nothing before it (one look after it): the same folder, what waits in it found', JSON.stringify([c1.note, c1b.asks]));
  const landing = w.g._landing; w.g._landing = async function () { const on = await landing.call(this); landed.push({ on, to: JSON.parse(fs.readFileSync(w.g._file, 'utf8')).mounts.find((x) => x.id === id).cacheNote.to, stood: foldersIn(dir) }); return on; };
  w.sign(id, 'A2');
  const c2 = await w.connect(id); w.g._landing = landing;
  ok(c2.starts === 1 && c2.start.name !== c1.start.name && c2.start.stood.join() === c2.start.name && c2.start.waits.body === 'mine' && c2.start.waits.dirty === true, '⑦ renewed keys: before the program starts, the last start\'s folder has the new start\'s name — the bytes and the record that waits are there, no other folder stands', JSON.stringify(c2));
  ok(landed.length === 1 && landed[0].on && landed[0].to === c2.start.name && landed[0].stood.join() === c1.start.name && c2.note.sure === true && c2.note.name === c2.start.name && !c2.note.to && !c2.note.next && c2.asks.join() === 'names,carry,look', '⑦ the carry is on the disk before the first rename; after the mount the note names the new folder, proven', JSON.stringify([landed, c2.note, c2.asks]));
  ok(![w.g.list(), w.g.config(id), w.g.exportBundle()].some((x) => /cacheNote|"salt"/.test(JSON.stringify(x))), '⑦ the note reaches no answer of the list, the edit page or the export');

  // not read, two folders, an unproven name
  const n = w.s3('unread'), nd = w.dir(n), n1 = await w.connect(n); put(nd, n1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(n, 'N2');
  w.answer = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());
  const n2 = await w.connect(n); w.answer = null;
  ok(n2.starts === 1 && n2.start.stood.join() === n1.start.name && n2.asks.join() === 'names,look' && n2.left.length === 1 && n2.left[0].files === 1, '⑦ the folder not read: never «empty» — nothing is renamed, the start goes on, the row says what is left', JSON.stringify(n2));
  const t = w.s3('two'), td = w.dir(t), t1 = await w.connect(t); put(td, t1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(t, 'T2');
  const T2 = w.nameOf(t); put(td, T2, 'shelf', 'waits.txt', META_DIRTY, 'the other one');
  const t2 = await w.connect(t);
  ok(t2.start.name === T2 && t2.start.waits.body === 'the other one' && heldIn(td, t1.start.name, 'shelf', 'waits.txt').body === 'mine' && t2.left.length === 1, '⑦ a folder of the new name stands already: no merge — both stay as they were, the last start\'s is said', JSON.stringify(t2));
  const o = w.s3('odd'), od = w.dir(o), o1 = await w.connect(o, { opens: 'VS{other}' }); put(od, 'VS{other}', 'shelf', 'waits.txt', META_DIRTY); put(od, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); w.sign(o, 'O2');
  const o2 = await w.connect(o);
  ok(o1.note.name === 'VS{other}' && o1.note.sure === false && o2.start.stood.join() === 'VS{clean},VS{other}' && heldIn(od, 'VS{other}', 'shelf', 'waits.txt').dirty === true, '⑦ the program made another folder than the one worked out: kept in mind as not proven, and nothing is ever renamed on it', JSON.stringify([o1.note, o2.start]));

  // a carry that does not finish
  const h = w.s3('halves'), hd = w.dir(h), h1 = await w.connect(h); put(hd, h1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(h, 'H2');
  const H2 = w.nameOf(h), half = () => { if (fs.existsSync(path.join(hd, 'vfsMeta', h1.start.name))) fs.renameSync(path.join(hd, 'vfsMeta', h1.start.name), path.join(hd, 'vfsMeta', H2)); };
  w.answer = (act, ask) => { if (act !== 'carry') return ask(); half(); return { started: true, unknown: true }; };
  const h2 = await w.connect(h); w.answer = null;
  ok(h2.r === false && h2.starts === 0 && h2.asks.join() === 'names,carry,carry' && h2.note.to === H2 && w.g._get(h).desired === 'mounted' && h2.error === require(path.join(REPO, 'src/mount-error-words.js')).wordsFor('cache_carry_unfinished'), '⑦ a carry with no answer, asked twice: nothing is started over two halves, the row says so, and it stays wanted', JSON.stringify(h2));
  w.sign(h, 'H3');
  const h3 = await w.connect(h);
  ok(h3.starts === 1 && h3.start.stood.join() === h3.start.name && h3.start.name !== H2 && h3.start.waits.body === 'mine' && h3.start.waits.dirty === true && h3.asks.join() === 'carry,names,carry,look' && h3.error === null, '⑦ the next connect finishes it first — bytes and record together again — and then carries it to its own name (another sign-in by then)', JSON.stringify(h3));
  const f = w.s3('refused'), fd = w.dir(f), f1 = await w.connect(f); put(fd, f1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(f, 'F2'); fs.chmodSync(path.join(fd, 'vfs'), 0o500);
  const f2 = await w.connect(f);
  ok(f2.starts === 1 && f2.start.stood.join() === f1.start.name && heldIn(fd, f1.start.name, 'shelf', 'waits.txt').dirty === true && heldIn(fd, f1.start.name, 'shelf', 'waits.txt').body === 'mine' && f2.left.length === 1, '⑦ the second rename refused by the disk: the first is taken back, the start goes on, the row says what is left', JSON.stringify(f2));
  const q = w.s3('pressed'), q1 = await w.connect(q); put(w.dir(q), q1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(q, 'Q2');
  w.answer = (act, ask) => { if (act === 'carry') w.g._bumpGen(q); return ask(); };
  const q2 = await w.connect(q); w.answer = null;
  ok(q2.r === false && q2.starts === 0 && q2.error === null, '⑦ a person\'s Disconnect during the carry: no program is started', JSON.stringify(q2));

  // before the hub kept a note
  const v = w.s3('older'), vd = w.dir(v), vm = w.g._get(v); Object.assign(vm, { v2Auth: true, v2By: 'v8' }); w.g._rcloneVersion = async () => 'v8';
  const v1 = await w.connect(v); put(vd, v1.start.name, 'shelf', 'waits.txt', META_DIRTY); delete vm.cacheNote; w.g._rcloneVersion = async () => 'v9';
  w.g._rcloneProbeRun = async (args, env) => (env.RCLONE_CONFIG_VS_V2_AUTH ? { started: true, code: 1, stderr: 'SignatureDoesNotMatch' } : { started: true, code: 0, stderr: '' });
  const v2 = await w.connect(v);
  ok(vm.v2Auth === false && v2.start.name !== v1.start.name && v2.start.stood.join() === v2.start.name && v2.start.waits.dirty === true, '⑦ no note yet, the older signature form given up at this start: the folder of the name today\'s record gave it before is carried', JSON.stringify(v2));
  const y = w.s3('ran out'), ym = w.g._get(y), y1 = await w.connect(y); put(w.dir(y), y1.start.name, 'shelf', 'waits.txt', META_DIRTY); delete ym.cacheNote; w.down = true;
  const y2 = await w.connect(y); w.down = false; w.sign(y, 'Y2');
  const y3 = await w.connect(y);
  ok(y2.start.name === y1.start.name && !y2.note.next.up && y3.start.name !== y1.start.name && y3.start.stood.join() === y3.start.name && y3.start.waits.dirty === true && y3.start.waits.body === 'mine', '⑦ no note yet, the first start never comes up (its sign-in had run out), then a renewed one: the older folder is still known, and carried', JSON.stringify([y2.note, y3.start]));
  const x = w.g.add({ type: 'webdav', name: 'dav', url: 'https://d/', user: 'u', pass: 'one' }), xd = w.dir(x); put(xd, 'VS{aaaaa}', '', 'waits.txt', META_DIRTY);
  const x1 = await w.connect(x);
  ok(x1.start.stood.join() === 'VS{aaaaa}' && JSON.stringify(x1.left) === JSON.stringify([{ folder: path.join(xd, 'vfs', 'VS{aaaaa}'), files: 1 }]), '⑦ no note yet, a WebDAV storage with a pass-phrase: its old folder\'s name proves nothing — said, not carried', JSON.stringify(x1));

  // a WebDAV storage's pass-phrase edited, end to end: update(), its own reconnect
  const e = w.g.add({ type: 'webdav', name: 'edited', url: 'https://d/', user: 'u', pass: 'one' }), ed = w.dir(e), e1 = await w.connect(e); put(ed, e1.start.name, '', 'waits.txt', META_DIRTY);
  const e1b = await w.connect(e), eAt = w.starts.length; w.g.unmount = async (i) => { w.gone(i); return true; };   // the mount table's half alone is a stand-in
  await w.g.update(e, { pass: 'two' }); await w.look(e); delete w.g.unmount;
  const e2 = w.starts[eAt], eRow = w.g.list().find((r) => r.id === e);
  ok(e1b.start.name === e1.start.name && w.starts.length === eAt + 1 && e2.name !== e1.start.name && e2.stood.join() === e2.name && e2.waits.body === 'mine' && e2.waits.dirty === true && eRow.cacheLeft === null && eRow.error === null,
    '⑦ a WebDAV pass-phrase edited on the storage: one connect follows, and what waited is in the folder it opens, nothing beside it', JSON.stringify([e1b.start, w.starts.slice(eAt), eRow.cacheLeft, eRow.error]));

  // the storage list does not reach the disk
  const l = w.s3('not landed'), l1 = await w.connect(l); put(w.dir(l), l1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(l, 'L2'); w.g._landing = async () => false;
  const l2 = await w.connect(l); w.g._landing = landing;
  ok(l2.starts === 1 && l2.start.stood.join() === l1.start.name && l2.asks.join() === 'names,look' && !l2.note.to && l2.left.length === 1 && l2.left[0].files === 1, '⑦ the note of a carry not on the disk: nothing is renamed, the start goes on, the row says what is left', JSON.stringify(l2));
  // the S3 switch of a newer program (r15229 (1)): one more setting is another folder
  {
  const k = w.s3('switch'), k1 = await w.connect(k); put(w.dir(k), k1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.knows = true; w.answer = deaf;
  const k2 = await w.connect(k); w.answer = null;
  ok(k2.start.name === k1.start.name && k2.start.waits.dirty === true && k2.left === null && !k2.note.bare && k2.asks.join() === 'names,look', '⑦ a program that knows the S3 switch, the folders not read: the start signs as the last one did — the same folder, what waits is found, nothing is left behind', JSON.stringify(k2));
  const k3 = await w.connect(k);
  ok(k3.start.name !== k1.start.name && k3.start.stood.join() === k3.start.name && k3.start.waits.dirty === true && k3.start.waits.body === 'mine' && k3.note.bare === true && k3.note.sure === true, '⑦ …read at the next connect: the switch is given and the folder carried to its name', JSON.stringify(k3));
  w.answer = deaf; const k4 = await w.connect(k); w.answer = null;
  ok(k4.start.name === k3.start.name && k4.start.waits.dirty === true && k4.asks.join() === 'look', '⑦ …given once, it stays given, read or not: the folder\'s name rests on it', JSON.stringify(k4));
  w.knows = false; const k5 = await w.connect(k);
  ok(k5.start.name === k1.start.name && k5.start.stood.join() === k1.start.name && k5.start.waits.dirty === true && !k5.note.bare, '⑦ …a program that does not know it again (the older one put back): the folder is carried back', JSON.stringify(k5));
  }
  // the switch behind a proxy that rewrites the header (V4 without it is refused, V2 serves permanent keys): a first start, and a folder not renamed (r15350)
  {
  const lines = [], ears = ['log', 'warn'].map((k) => [k, console[k]]); for (const [k, real] of ears) console[k] = (...a) => { lines.push(a.join(' ')); real(...a); };
  const told = (i) => lines.filter((x) => x.includes(`vfs cache ${i}:`) && /this start signs its requests as the last one did/.test(x)).length;
  const version = w.g._rcloneVersion, probe = w.g._rcloneProbeRun; w.g._rcloneVersion = async () => 'v9';
  w.g._rcloneProbeRun = async (args, env) => ({ started: true, stdout: '', ...(args.includes(S3_SWITCH) || env.RCLONE_CONFIG_VS_V2_AUTH === 'true' ? { code: 0, stderr: '' } : { code: 1, stderr: 'SignatureDoesNotMatch' }) });
  w.knows = true;
  const a = w.s3('brand new', { sessionToken: 'made-up' }), none = !fs.existsSync(w.dir(a)), a1 = await w.connect(a);
  ok(none && a1.starts === 1 && a1.error === null && a1.start.name === w.nameOf(a, { bare: true }) && a1.note.bare === true && a1.note.sure === true && told(a) === 0, '⑦ a brand-new S3 storage, temporary keys: its cache folder does not stand yet, the real child answers «none», and the very first start carries the switch', JSON.stringify(a1));
  w.knows = false; const c = w.s3('cleared'), cc1 = await w.connect(c); fs.rmSync(w.dir(c), { recursive: true }); w.knows = true;
  const cc2 = await w.connect(c), cc3 = await w.connect(c);
  ok(cc2.start.name === cc1.start.name && !cc2.note.bare && told(c) === 1 && cc3.start.name === w.nameOf(c, { bare: true, v2: true }) && cc3.start.stood.join() === cc3.start.name && cc3.note.bare === true, '⑦ a cache folder the record remembers and that is gone is «not read», never «none»: signed as the last start was, said once; the next start has the switch', JSON.stringify([cc2, cc3]));
  w.knows = false; const r = w.g.add({ type: 'rclone', name: 'root', rcloneType: 's3', params: { provider: 'Other', endpoint: 'https://s3.example' } }), rt1 = await w.connect(r); put(w.dir(r), rt1.start.name, '', 'waits.txt', META_DIRTY); w.knows = true;
  const rt2 = await w.connect(r);
  ok(rt1.note.of === null && rt2.start.name === rt1.start.name && rt2.start.waits.dirty === true && rt2.start.waits.body === 'mine' && rt2.left === null && !rt2.note.bare && told(r) === 1, '⑦ a storage at its account\'s root (whose it is is not known, so nothing is ever renamed there): no switch while its folder stands — the same folder, what waits is found', JSON.stringify([rt1.note, rt2]));
  let asked = 0; const late = (act, ask) => (act === 'names' && ++asked === 2 ? { started: true, timedOut: true } : ask()), held = [];
  for (const [what, spoil, asks] of [['the second read not answered', () => { asked = 0; w.answer = late; }, 'names,names,look'], ['the storage list not on the disk', () => { w.g._landing = async () => false; }, 'names,names,look'], ['the rename refused', (d) => fs.chmodSync(path.join(d, 'vfs'), 0o500), 'names,names,carry,look']]) {
    w.knows = false; const i = w.s3(what), s1 = await w.connect(i); put(w.dir(i), s1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.knows = true; spoil(w.dir(i));
    const s2 = await w.connect(i); w.answer = null; w.g._landing = landing; held.push(i);
    ok(s2.starts === 1 && s2.start.name === s1.start.name && s2.start.waits.dirty === true && s2.start.waits.body === 'mine' && s2.left === null && !s2.note.bare && !s2.note.to && s2.asks.join() === asks && told(i) === 1, `⑦ the switch is new and ${what}: the start is made again as the last one was — its question, its argv, its note; what waits is found, said in one line`, JSON.stringify([s1.start, s2, told(i)]));
  }
  const s3 = await w.connect(held[0]);
  ok(s3.start.name === w.nameOf(held[0], { bare: true, v2: true }) && s3.start.stood.join() === s3.start.name && s3.start.waits.dirty === true && s3.note.bare === true, '⑦ …the next start, read and renamed: the switch is given and what waits is in the folder it opens', JSON.stringify(s3));
  Object.assign(w.g, { _rcloneVersion: version, _rcloneProbeRun: probe }); for (const [k, real] of ears) console[k] = real;
  }

  // RED copies
  const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8'), MR = mutantCopies('vfs-cache-carry', REPO), redOf = (from, to, tag) => world(MR.load('src/mounts.js', editAnchor(src, from, to, 'src/mounts.js'), tag).MountManager, tag);
  const R1 = redOf('ok: !!by.sure && known && by.of === of, other: known && by.of !== of }', 'ok: true, other: false }', 'whose'), r1 = R1.s3('moved'), r1a = await R1.connect(r1); put(R1.dir(r1), r1a.start.name, 'shelf', 'waits.txt', META_DIRTY); R1.g._get(r1).bucket = 'other'; R1.sign(r1, 'B2');
  const r1b = await R1.connect(r1);
  ok(!r1b.start.stood.includes(r1a.start.name) && r1b.start.stood.includes(r1b.start.name), '⑦ RED (whose storage it is not asked): another bucket\'s waiting files are handed to this one', JSON.stringify(r1b.start));
  const R2 = redOf('    if (!whole) { m.desired', '    if (false) { m.desired', 'halves'), r2 = R2.s3('halves'), r2a = await R2.connect(r2), rd = R2.dir(r2); put(rd, r2a.start.name, 'shelf', 'waits.txt', META_DIRTY); R2.sign(r2, 'H2');
  R2.answer = (act, ask) => { if (act !== 'carry') return ask(); const a = path.join(rd, 'vfsMeta', r2a.start.name); if (fs.existsSync(a)) fs.renameSync(a, path.join(rd, 'vfsMeta', R2.nameOf(r2))); return { started: true, unknown: true }; };
  const r2b = await R2.connect(r2);
  ok(r2b.starts === 1 && r2b.start.waits.dirty === true && r2b.start.waits.body === null, '⑦ RED (a start over two halves): the program meets a record with no bytes beside it', JSON.stringify(r2b.start));
  const WORD = "    if (v === 'yes' || v === 'none') return true;\n", BACK = "    if (kept && first) { m.cacheNote = note; this._save(); return 'again'; }\n";
  const strands = (x, y) => y.start.name !== x.start.name && y.start.waits.dirty === null && y.start.stood.join() === x.start.name;
  const RS = world(MR.load('src/mounts.js', editAnchor(editAnchor(src, WORD, '    return true;\n', 'src/mounts.js'), BACK, '', 'src/mounts.js'), 'unasked').MountManager, 'unasked'), rs = RS.s3('switch'), rsA = await RS.connect(rs); put(RS.dir(rs), rsA.start.name, 'shelf', 'waits.txt', META_DIRTY);
  const ro = RS.g.add({ type: 'rclone', name: 'root', rcloneType: 's3', params: { provider: 'Other', endpoint: 'https://s3.example' } }), roA = await RS.connect(ro); put(RS.dir(ro), roA.start.name, '', 'waits.txt', META_DIRTY); RS.knows = true;
  const roB = await RS.connect(ro); RS.answer = deaf; const rsB = await RS.connect(rs);
  ok(strands(rsA, rsB) && strands(roA, roB), '⑦ RED (the switch given unasked: folders not read, a storage at its account\'s root): the start moves to a new folder and what waits stays behind', JSON.stringify([rsB.start, roB.start]));
  const RB = redOf(BACK, '', 'unkept'), rb = RB.s3('switch'), rbA = await RB.connect(rb); put(RB.dir(rb), rbA.start.name, 'shelf', 'waits.txt', META_DIRTY); RB.knows = true; let nth = 0; RB.answer = (act, ask) => (act === 'names' && ++nth === 2 ? { started: true, timedOut: true } : ask());
  const rbB = await RB.connect(rb);
  ok(strands(rbA, rbB), '⑦ RED (the switch not taken back where the second read had no answer): the same', JSON.stringify(rbB.start));
} finally {
  CS.setChildStarter(realStarter); await sleep(200);
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
