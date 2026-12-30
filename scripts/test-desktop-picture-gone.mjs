#!/usr/bin/env node
// scripts/test-desktop-picture-gone.mjs — AN APP IS NEVER ENDED BECAUSE THE FILE OF ITS PICTURE IS GONE (src/desktop-serve.js renewPicture:
// somebody emptied the temp folder; the picture server listens on, out of everyone's reach). The REAL machine keeper over small programs that
// listen where they are told (scripts/lib/picture-file-world.mjs); the folder's own name, which a shell's `*` passes by: test-sock-path.
//   beside a display (x11vnc's rung): a new server at the same name, the old one ended first, the app and its display go on
//   where the server IS the display (xpra, Xvnc): the app runs on, its record says why nobody sees it, and the window what to do
//   both while the hub runs and at its next start; a hub that ended in the middle goes on where it was
// Run: node scripts/test-desktop-picture-gone.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';
import { REPO, D, DS, IS, BESIDE, ok, sleep, until, src, editAnchor, scene, said, install, world, settled, recOf, dies, endKnown, over } from './lib/picture-file-world.mjs';
const MUT = mutantCopies('picgone', REPO);

try {
  console.log('the file is gone, the app is not');
  const LINE = (id, w) => said.filter((l) => l.includes(`${id}: ${w}`)).length;
  /** what stands of an app whose file was deleted, once its keeper has done what it does */
  const after = (rec, was) => ({ state: rec.state, mark: rec.pictureGone, err: rec.lastError, app: D.pidAlive(was.app), x: D.pidAlive(was.x), old: D.pidAlive(was.server), anew: rec.pids.server !== was.server && D.pidAlive(rec.pids.server), file: !!rec.sock && fs.existsSync(rec.sock) && D.listenerHeldBy(rec.sock, [rec.pids.server]) !== null });
  const back = (r) => r.state === 'ready' && r.mark === undefined && !r.err && r.app && r.x && r.anew && !r.old && r.file;
  const lookedAt = async (n, times) => { for (let i = 0; i < times; i++) { await n.tick(); await sleep(60); } };
  /** deleted while the hub runs: seen by its ticks (`how.takes`: the old server would take a new file's name along as it ends) */
  const deletedNow = async (mod, backends, done) => {
    scene.how = { takes: true }; const n = world(backends, {}, mod), r = await settled(n, (await n.launch({ appId: 'app' })).id), rec = recOf(n, r.id), was = { ...rec.pids };
    await lookedAt(n, 1); fs.unlinkSync(rec.sock); await lookedAt(n, 1); const once = after(rec, was); await lookedAt(n, 3); await until(() => done(after(rec, was)), 4000); scene.how = {};
    const now = after(rec, was); await lookedAt(n, 3); const view = n.get(rec.id), lines = LINE(rec.id, 'its picture cannot be shown'); await n.stop(rec.id, { why: 'user' }); return { id: rec.id, once, now, view, lines };
  };
  const b1 = await deletedNow(DS, BESIDE, back);
  ok(back(b1.now) && b1.once.old && !b1.once.mark && LINE(b1.id, 'its picture\'s file was gone and is there again') === 1, 'beside a display: gone at two looks in a row ⇒ a new server at the same name, the old one ended first, the app and its display went on', b1);
  const both = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "if (part !== 'server' || rec.pids.server === child.pid && !rec.pictureGone) onPartExit(id, part, code, signal);", 'onPartExit(id, part, code, signal);', 'src/desktop-serve.js'), 'hears');
  const b2 = await deletedNow(both, BESIDE, (r) => r.state !== 'ready'); ok(b2.now.state === 'failed' && !b2.now.app, 'CONTROL: a keeper that hears the replaced server\'s end as the picture\'s end takes the app with it', b2.now);
  const i3 = await deletedNow(DS, IS, (r) => r.mark === true);
  ok(i3.now.state === 'ready' && i3.now.mark === true && i3.now.app && i3.now.old && i3.view.pictureGone === true && i3.view.pictureOnPort === undefined && verdictOf(/^its picture cannot be shown: the file it listened at is gone \(\/.*\.sock\)$/.test(i3.now.err || '')) && i3.lines === 1, 'a server that IS the display: the app runs on, its record says why nobody sees it, once', i3);
  /** deleted while the hub was away: met by the next life's adoption */
  const deletedMeanwhile = async (mod, backends, done, { cutOff = false } = {}) => {
    scene.how = { takes: true }; const w = world(backends), r = await settled(w, (await w.launch({ appId: 'app' })).id), was = { ...recOf(w, r.id).pids }, sock = recOf(w, r.id).sock; dies(w);
    try { fs.unlinkSync(sock); } catch { /* */ }
    if (cutOff) { const f = path.join(w.dataDir, DS.STORE_FILE), disk = JSON.parse(fs.readFileSync(f, 'utf8')); if (cutOff === 'marked') disk.apps[r.id].pictureGone = 'renewing'; fs.writeFileSync(f, JSON.stringify(disk)); endKnown(idOf(was.server), 'the old server, ended before the hub was', 'SIGKILL'); await until(() => !D.pidAlive(was.server)); }
    const n = install(mod, w.dataDir, backends); await n.adoptAll(); const rec = recOf(n, r.id); await until(() => done(after(rec, was)), 4000); scene.how = {};
    const now = after(rec, was); await n.stop(r.id, { why: 'user' }).catch(() => { }); return now;
  };
  const a1 = await deletedMeanwhile(DS, BESIDE, back); ok(back(a1), 'the next life of the hub meets it: beside a display the picture comes back under the running app', a1);
  const a2 = await deletedMeanwhile(DS, IS, (r) => r.mark === true); ok(a2.state === 'ready' && a2.mark === true && a2.app && a2.old, '…and where the server is the display the app is adopted, and said', a2);
  const ends = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'const noFile = own && ', 'const noFile = false && own && ', 'src/desktop-serve.js'), 'ends');
  const a3 = await deletedMeanwhile(ends, IS, (r) => r.state !== 'ready'); ok(a3.state === 'failed' && !a3.app, 'CONTROL: a hub that asks only whether the picture answers ends the running app', a3);
  const a4 = await deletedMeanwhile(DS, BESIDE, back, { cutOff: 'marked' }), a5 = await deletedMeanwhile(DS, BESIDE, (r) => r.state !== 'ready', { cutOff: 'unmarked' });
  ok(back(a4) && a5.state === 'failed', 'a hub that ended between the old server\'s end and the new one goes on where it was; a server that ended by itself is the app\'s failure, as ever', { a4, a5 });
} catch (e) { ok(false, 'the suite ran to its end', { stack: e && e.stack }); }
over();
