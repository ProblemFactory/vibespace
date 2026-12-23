#!/usr/bin/env node
// test-vfs-cache-left — WHAT A CONNECT LEAVES BEHIND IS SAID, CLEARED OR COUNTED (lane bl-storage, 主开发 r15248 B, r15269 (3), r15278; cut out of
// test-vfs-cache-place's ⑦ by r15341). The REAL connect over the REAL child and a stand-in program (scripts/lib/vfs-cache-world.mjs): the row says which
// folders of earlier starts still hold files not uploaded, the three fullest by name; a clean old folder goes after the mount, never one with a record
// that does not read, bytes with no record or a name that is no UTF-8; a look not read changes nothing; «Remove…» counts what goes with the storage.
// Its other half, what is handed on, is test-vfs-cache-carry. Each rule with its red copy
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, pass, fail, ok, editAnchor, sleep, until, META_DIRTY, META_CLEAN, D, MountManager, CARRY, CS, realStarter, world, put, foldersIn, heldIn } from './lib/vfs-cache-world.mjs';

try {
  const w = world(MountManager, 'now');

  // another storage: nothing carried, the row says it; it is gone from the row with the files; a clean folder goes
  const b = w.s3('moved'), bd = w.dir(b), b1 = await w.connect(b); put(bd, b1.start.name, 'shelf/sub', 'waits.txt', META_DIRTY); put(bd, b1.start.name, 'shelf/sub', 'two.txt', META_DIRTY); put(bd, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
  w.g._get(b).bucket = 'other'; w.sign(b, 'B2');
  const b2 = await w.connect(b), oldAt = path.join(bd, 'vfs', b1.start.name, 'shelf', 'sub');
  ok(b2.start.stood.includes(b1.start.name) && !b2.start.stood.includes(b2.start.name) && heldIn(bd, b1.start.name, 'shelf/sub', 'waits.txt').dirty === true && JSON.stringify(b2.left) === JSON.stringify([{ folder: oldAt, files: 2 }]), '⑦ another bucket: nothing is renamed, the files stay as they were, and the row says how many wait and in which folder', JSON.stringify([b2.left, b2.start]));
  ok(!foldersIn(bd).includes('VS{clean}') && foldersIn(bd).length === 2, '⑦ …a folder of an earlier start where every record was read and none waits is gone after the mount', foldersIn(bd).join());
  const cleared = await until(() => !fs.existsSync(path.join(bd, 'removed')), 5000);   // the first look's own removal has ended before the second look
  fs.rmSync(oldAt, { recursive: true });
  w.g._cacheLooks.get(b).nextAt = 0; w.g._cacheDue(w.g._get(b)); await w.look(b);
  ok(cleared && w.g.list().find((x) => x.id === b).cacheLeft === null && !w.g._get(b).cacheNote.left && foldersIn(bd).join() === b2.start.name, '⑦ …the files taken out of it: the sweep\'s next look takes the sentence away', JSON.stringify(w.g._get(b).cacheNote));

  // the storage's own folder changed: the same cache folder, another part of it
  const p = w.s3('part', { prefix: 'a' }), pd = w.dir(p), p1 = await w.connect(p); put(pd, p1.start.name, 'shelf/a', 'waits.txt', META_DIRTY); w.g._get(p).prefix = 'b';
  const p2 = await w.connect(p);
  ok(p2.start.name === p1.start.name && JSON.stringify(p2.left) === JSON.stringify([{ folder: path.join(pd, 'vfs', p1.start.name, 'shelf', 'a'), files: 1 }]), '⑦ another folder of the same bucket: the program opens the same cache folder but not that part of it — the row says that too', JSON.stringify(p2.left));

  // a start while clean folders are on their way aside; a look answered when the mount has gone
  const asideRun = async (W) => {
    const i = W.s3('aside'), d = W.dir(i); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
    let open; const gate = new Promise((r) => { open = r; }), from = W.starts.length; W.answer = (act, ask) => (act === 'away' ? gate.then(ask) : ask());
    const one = W.connect(i), asked = await until(() => W.asks.includes('away'), 5000), two = W.connect(i), early = await until(() => W.starts.length - from > 1, 300);
    open(); await Promise.all([one, two]); W.answer = null;
    return { asked, early, starts: W.starts.length - from, clean: foldersIn(d).includes('VS{clean}') };
  }, a1 = await asideRun(w);
  ok(a1.asked && !a1.early && a1.starts === 2 && !a1.clean, '⑦ a start while a clean folder is on its way aside waits until it is out of the way', JSON.stringify(a1));
  const goneRun = async (W) => {
    const i = W.s3('gone meanwhile'), d = W.dir(i); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); W.answer = async (act, ask) => { const r = await ask(); if (act === 'look') W.gone(i); return r; };
    const c = await W.connect(i); W.answer = null; return { asks: c.asks.join(), stands: foldersIn(d).includes('VS{clean}') };
  }, g1 = await goneRun(w);
  ok(g1.asks === 'look' && g1.stands, '⑦ a look answered when the mount has gone meanwhile: nothing is moved or removed on it', JSON.stringify(g1));

  // THE GUARD between a person's bytes and a removal: a record that does not read, bytes with no record, a name that is no UTF-8
  const guardRun = async (W) => {
    const i = W.s3('guard'), d = W.dir(i); put(d, 'VS{torn1}', 'shelf', 'a.txt', '{"Dirty": tr'); put(d, 'VS{bare1}', 'shelf', 'a.txt', null); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
    for (const [t, text] of [['vfs', 'mine'], ['vfsMeta', META_DIRTY]]) { const at = path.join(d, t, 'VS{name1}', 'shelf'); fs.mkdirSync(at, { recursive: true }); fs.writeFileSync(Buffer.concat([Buffer.from(at + '/caf'), Buffer.from([0xe9]), Buffer.from('.txt')]), text); }
    const c = await W.connect(i); return foldersIn(d).filter((x) => x !== c.start.name).join();
  }, kept = await guardRun(w);
  ok(kept === 'VS{bare1},VS{name1},VS{torn1}', '⑦ an old folder with a record that does not read, with bytes no record speaks of, or with a name that is no UTF-8 is kept; the clean one beside them goes', kept);

  // a look not read; the program's own folder not to be told; more folders than the row has lines for; a storage no longer one; removed
  const k = w.s3('many'), kd = w.dir(k), k1 = await w.connect(k); for (const [f, n] of [['VS{aaaa1}', 1], ['VS{aaaa2}', 2], ['VS{aaaa3}', 3], ['VS{aaaa4}', 4], ['VS{aaaa5}', 5]]) for (let j = 0; j < n; j++) put(kd, f, 'shelf', `w${j}.txt`, META_DIRTY);
  const k2 = await w.connect(k), at5 = (f) => path.join(kd, 'vfs', f, 'shelf');
  ok(JSON.stringify(k2.left) === JSON.stringify([{ folder: at5('VS{aaaa5}'), files: 5 }, { folder: at5('VS{aaaa4}'), files: 4 }, { folder: at5('VS{aaaa3}'), files: 3 }, { more: 2, files: 3 }]), '⑦ files wait in five folders: the row has the three fullest, then one line with how many more', JSON.stringify(k2.left));
  const words = [], warn = console.warn; console.warn = (...a) => words.push(a.join(' '));
  let k3; try { w.answer = (act, ask) => (act === 'look' ? { started: true, timedOut: true } : ask()); k3 = await w.connect(k); w.g._cacheLooks.get(k).nextAt = 0; w.g._cacheDue(w.g._get(k)); await w.look(k); } finally { console.warn = warn; w.answer = null; }
  ok(k3.asks.join() === 'look' && JSON.stringify(k3.left) === JSON.stringify(k2.left) && JSON.stringify(w.g._get(k).cacheNote.left) === JSON.stringify(k2.left) && words.filter((x) => x.includes(`vfs cache ${k}: its folders were not read (no answer)`)).length === 1, '⑦ a look with no answer, twice: the row keeps its sentence, the journal says it once, by the storage\'s id', JSON.stringify([k3.left, words]));
  put(kd, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); w.sign(k, 'K2'); w.answer = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());
  const k4 = await w.connect(k, { opens: 'VS{other}' }); w.answer = null;
  ok(k4.note.name === null && JSON.stringify(k4.left) === JSON.stringify(k2.left) && k4.asks.join() === 'names,look' && foldersIn(kd).includes('VS{clean}'), '⑦ several folders stand and the program\'s own cannot be told: the row keeps its sentence and nothing is cleared', JSON.stringify([k4.note, k4.asks]));
  const SM = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8'), from = SM.indexOf('      for (const l of m.cacheLeft || []) {'), loop = SM.slice(from, SM.indexOf('\n      }\n', from) + 9);
  const drawn = (cacheLeft) => { const kids = []; new Function('m', 'row', 'document', 'tr', loop)({ cacheLeft }, { appendChild: (x) => kids.push(x) }, { createElement: () => ({}) }, (t, v) => t.replace(/\{(\w+)\}/g, (_, x) => v[x])); return kids.map((x) => x.textContent); };
  const four = drawn(k2.left), single = drawn([{ folder: '/c/one', files: 2 }]);
  ok(from > 0 && drawn(null).length === 0 && single.length === 1 && single[0].includes('not uploaded: 2.') && single[0].includes('in /c/one,') && four.length === 4 && four[0].includes(at5('VS{aaaa5}')) && four[3] === 'More folders like these: 2. Files in them that were not uploaded: 3.', '⑦ the page draws the sentence once a folder, and once for the rest', JSON.stringify([single, four]));
  const kRow = () => w.g.list().find((r) => r.id === k), kRec = w.g._get(k); kRec.kind = 'credential'; const asKey = kRow().cacheLeft; delete kRec.kind;
  const saidThen = w.g._cacheSaid.has(k) && w.g._cacheUnread.has(k); w.gone(k); await w.g.remove(k);
  ok(asKey === null && Array.isArray(k2.left) && saidThen && !w.g._cacheSaid.has(k) && !w.g._cacheUnread.has(k) && !kRow(), '⑦ a storage turned into a credential shows no sentence; a removed one leaves nothing of what was said', JSON.stringify([asKey, saidThen]));
  const lots = Array.from({ length: 24000 }, (_, j) => `VS{${String(j).padStart(5, '0')}}`), far = await w.g._cacheAct('away', bd, { names: lots });
  ok(JSON.stringify(lots).length > 256 * 1024 && !!far && Array.isArray(far.done) && far.done.length === lots.length, `⑦ the child takes ${lots.length} names and answers them (more than one argument, or the bound before, would hold)`, JSON.stringify([JSON.stringify(lots).length, far && (far.error || (far.done || []).length)]));

  // what is «still uploading»
  const fsWas = w.g._cacheFs; w.g._cacheFs = (d) => (d === w.g.dataDir || d.startsWith(w.g.dataDir + '/') ? 'network' : 'local');
  const said1 = (i) => { const r = w.g.list().find((x) => x.id === i); return `${r.cache.why},${(r.cacheLeft || []).length}`; };
  const u = w.g.add({ type: 'webdav', name: 'before the update', url: 'https://d/', user: 'u', pass: 'one' }); put(w.dir(u), 'VS{aaaaa}', '', 'waits.txt', META_DIRTY); await w.connect(u); const u1 = said1(u);
  const s = w.s3('taken up'); put(w.dir(s), w.nameOf(s), 'shelf', 'waits.txt', META_DIRTY); await w.connect(s); const s1 = said1(s);
  w.g._get(s).bucket = 'other'; w.sign(s, 'S2'); await w.connect(s); const s2 = said1(s); w.g._cacheFs = fsWas;
  ok(u1 === 'null,1' && s1 === 'dirty,0' && s2 === 'null,1', '⑦ the first connect after the update: files this start takes up are «still uploading», files of a folder nothing proves are «not uploaded», never both; and so when the storage is another one since', JSON.stringify([u1, s1, s2]));

  // what a removal takes with it (r15269 (3))
  const id = w.s3('nothing left'), rm = w.s3('removed'); await w.connect(id);
  const said = async (id, answer = null) => { w.answer = answer; try { return JSON.stringify(await w.g.notUploaded(id)); } finally { w.answer = null; } }, never = await said(rm);
  const rm1 = await w.connect(rm), rd0 = w.dir(rm); put(rd0, rm1.start.name, 'shelf', 'waits.txt', META_DIRTY); put(rd0, rm1.start.name, 'shelf', 'clean.txt', META_CLEAN); w.g._get(rm).bucket = 'other'; w.sign(rm, 'R2');
  const rm2 = await w.connect(rm); put(rd0, rm2.start.name, 'other', 'two.txt', META_DIRTY); put(rd0, rm2.start.name, 'other', 'three.txt', META_DIRTY);
  const whole = await said(rm), silent = await said(rm, () => ({ started: true, timedOut: true })), none = await said(id, () => ({ started: true, timedOut: true }));
  put(rd0, rm2.start.name, 'other', 'torn.txt', '{"Dirty": tr'); const torn = await said(rm);
  ok(never === '{"files":0,"sure":true}' && whole === '{"files":3,"sure":true}' && silent === '{"files":1,"sure":false}' && none === '{"files":0,"sure":false}' && torn === '{"files":3,"sure":false}',
    '⑦ «Remove…»: the files not uploaded in every folder, its own among them; a storage never connected has none; no answer ⇒ what the row says, not sure; a record not read ⇒ not sure', JSON.stringify([never, whole, silent, none, torn]));
  fs.renameSync(rd0, rd0 + '.away'); const gone = await said(rm);
  ok(gone === '{"files":1,"sure":false}', '⑦ …its cache folder not there (a disk not mounted): never «none»', gone);
  const MD = fs.readFileSync(path.join(REPO, 'src/lib/mounts-dialog.js'), 'utf8'), at = MD.indexOf('export async function notUploadedLine('), text = MD.slice(at + 'export '.length, MD.indexOf('\n}\n', at) + 2);
  const lineOf = async (r) => { const asked = []; const s = await new Function('api', 'tr', `${text}\nreturn notUploadedLine;`)(async (u) => { asked.push(u); if (!r) throw new Error('down'); return r; }, (k, v = {}) => k.replace(/\{(\w+)\}/g, (_, x) => v[x]))('/api/mounts/m1'); return asked.join() === '/api/mounts/m1/not-uploaded' ? s : `asked ${asked}`; };
  const L = [await lineOf({ files: 0, sure: true }), await lineOf({ files: 3, sure: true }), await lineOf({ files: 3, sure: false }), await lineOf({ files: 0, sure: false }), await lineOf(null)], known = /^It is not known whether /;
  ok(at > 0 && L[0] === '' && /not uploaded: 3\. They are deleted with it\.$/.test(L[1]) && /not uploaded: at least 3\. They are deleted with it\.$/.test(L[2]) && known.test(L[3]) && known.test(L[4]), '⑦ …the question\'s sentence: nothing where all was read and none waits, the number, «at least», «not known» (a hub that does not answer too)', JSON.stringify(L));

  // RED copies
  const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8'), MR = mutantCopies('vfs-cache-left', REPO), redOf = (from, to, tag) => world(MR.load('src/mounts.js', editAnchor(src, from, to, 'src/mounts.js'), tag).MountManager, tag);
  const R3 = redOf('old.filter((f) => !f.waits && ', 'old.filter((f) => ', 'clean'), r3 = R3.s3('moved'), r3a = await R3.connect(r3); put(R3.dir(r3), r3a.start.name, 'shelf', 'waits.txt', META_DIRTY); R3.g._get(r3).bucket = 'other'; R3.sign(r3, 'B2');
  await R3.connect(r3);
  ok(!foldersIn(R3.dir(r3)).includes(r3a.start.name), '⑦ RED (a folder is taken for clean without asking what waits in it): the waiting file is gone with it');
  const csrc = fs.readFileSync(path.join(REPO, 'src/server/vfs-cache-child.js'), 'utf8'), RN = world(MountManager, 'red-name'); RN.child = MR.write('src/server/vfs-cache-child.js', editAnchor(csrc, "if (e.name.includes('\\uFFFD')) { out.unread++; continue; }", '', 'src/server/vfs-cache-child.js'), 'name');
  const k5 = [await guardRun(redOf('!f.unread && ', '', 'torn')), await guardRun(redOf(' && !f.bare).map(', ').map(', 'bare')), await guardRun(RN)];
  ok(!k5[0].includes('VS{torn1}') && k5[1] === 'VS{name1},VS{torn1}' && k5[2] === 'VS{bare1},VS{torn1}', '⑦ RED ×3 (a record not read, bytes with no record, a name that is no UTF-8 not asked about): that folder goes with the bytes in it', JSON.stringify(k5));
  const k6 = await asideRun(redOf('    await this._cacheAway?.get(m.id);', '', 'aside')), k7 = await goneRun(redOf('if (clean.length && this._mountGen?.get(m.id) === gen && this.isMounted(m) && !this._connecting?.has(m.id)) {', 'if (clean.length) {', 'gone'));
  ok(k6.asked && k6.early && !k7.stands, '⑦ RED ×2 (a start does not wait; the look does not ask whether the mount still stands): a program starts while folders move; a folder goes with no mount up', JSON.stringify([k6, k7]));
  const R4 = redOf("'count', this._cacheDirOf(m), { fresh: !m.cacheDir }", "'count', this._cacheDirOf(m), { fresh: true }", 'fresh'), r4 = R4.s3('gone'); await R4.connect(r4); fs.renameSync(R4.dir(r4), R4.dir(r4) + '.away');
  const r4a = JSON.stringify(await R4.g.notUploaded(r4));
  ok(r4a === '{"files":0,"sure":true}', '⑦ RED (a cache folder that is not there is always «none»): the question says that nothing waits', r4a);
} finally {
  CS.setChildStarter(realStarter); await sleep(200);
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
