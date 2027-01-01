#!/usr/bin/env node
// scripts/test-desktop-picture-move.mjs — A PICTURE ON A PORT MOVES ONTO ITS FILE UNDER THE RUNNING APP (src/desktop-serve.js movePicture,
// at the first start of a hub that knows files; x11vnc's, a program beside the display). The REAL machine keeper over small programs that
// listen where they are told (scripts/lib/picture-file-world.mjs); a file from the start: test-desktop-picture-file.
//   the new server first, the record on disk, then the old one ended; the moved one is watched like any other
//   a move that fails, a stranger at the file: nothing changes, and nobody is told to open the app again
//   an app that ends in the middle, a Stop in the middle: nothing of the app is left
// What never moves, and an old server that a move left standing: test-desktop-picture-file ④. A file that is gone: test-desktop-picture-gone.
// Run: node scripts/test-desktop-picture-move.mjs
import './scratch.mjs';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';
import { listensOf } from './lib/listens-of.mjs';
import { REPO, D, DS, ok, sleep, until, src, editAnchor, born, scene, said, pidsOf, folder, older, endKnown, over } from './lib/picture-file-world.mjs';
const MUT = mutantCopies('picmove', REPO);

try {
  console.log('a picture on a port moves onto its file');
  /** the hub's store writer on a slow disk: what is handed to it lands a moment later, never at the call */
  const lateWriter = () => { const owed = new Map(); return { dirty: (f, o) => { owed.set(f, o.produce); }, durable: async (f) => { await sleep(150); if (owed.has(f)) { fs.writeFileSync(f, owed.get(f)()); owed.delete(f); } return true; }, flushSync: () => ({ written: [], left: [] }), pending: (f) => owed.has(f) }; };
  const m1 = await older({ next: { writer: lateWriter() } }), r1 = m1.rec();
  await until(() => r1.sock && !r1.former && !D.pidAlive(m1.was.server));
  ok(r1.state === 'ready' && r1.sock === path.join(folder, `${m1.id}.sock`) && r1.port === null && r1.pids.server !== m1.was.server && D.listenerHeldBy(r1.sock, [r1.pids.server]) === r1.pids.server, 'moved: the record names the file and the new server, which holds it', { sock: r1.sock, port: r1.port, pids: r1.pids, was: m1.was });
  ok(D.pidAlive(m1.was.app) && D.pidAlive(m1.was.x) && r1.pids.app === m1.was.app && r1.pids.x === m1.was.x && !D.pidAlive(m1.was.server) && listensOf(pidsOf(r1)).tcp.length === 0, 'the app and its display went on, the old server is gone, and no port is left', { app: D.pidAlive(m1.was.app), x: D.pidAlive(m1.was.x), old: D.pidAlive(m1.was.server), pids: r1.pids, was: m1.was, listens: listensOf(pidsOf(r1)) });
  const atEnd = fs.existsSync(m1.seen) ? JSON.parse(fs.readFileSync(m1.seen, 'utf8')).apps[m1.id] : null;
  ok(!!atEnd && atEnd.sock === r1.sock && atEnd.port === null && atEnd.pids.server === r1.pids.server, 'as the old server was asked to end, the record ON DISK named the new one already: a hub that dies in between loses no picture', atEnd && { sock: atEnd.sock, port: atEnd.port });
  const hasty = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (!(await landedForReady(rec.id)) || rec.former !== o) return;', 'if (rec.former !== o) return;', 'src/desktop-serve.js'), 'hasty');
  const m7 = await older({ mod: hasty, next: { writer: lateWriter() } }); await until(() => m7.rec().sock && !m7.rec().former);
  const unread = fs.existsSync(m7.seen) ? JSON.parse(fs.readFileSync(m7.seen, 'utf8')).apps[m7.id] : null;
  ok(!!unread && !unread.sock && unread.port === m7.was.port, 'CONTROL: a move that does not wait for the disk ends the old server while the record there still names it', unread && { sock: unread.sock, port: unread.port });
  await m7.n.stop(m7.id, { why: 'user' });
  const v1 = m1.n.get(m1.id);
  ok(v1.sock === true && v1.pictureOnPort === undefined, 'the view of it says no more that opening it again would help');
  endKnown(idOf(r1.pids.server), 'the moved server', 'SIGKILL');
  ok((await until(() => r1.state !== 'ready')) === true && verdictOf(/^picture server exited/.test(r1.lastError || '')), 'the moved server is watched like any other: its end is the app\'s failure, by name', { state: r1.state, err: r1.lastError });
  const m2 = await older({ before: () => { scene.how = { at: 'nowhere', leaves: true, deadline: 500 }; } }), r2 = m2.rec();
  await until(() => said.some((l) => l.includes(`${m2.id}: its picture stays on 127.0.0.1:${m2.was.port}`))); scene.how = {};
  ok(r2.state === 'ready' && r2.port === m2.was.port && !r2.sock && r2.pids.server === m2.was.server && [m2.was.app, m2.was.x, m2.was.server].every((p) => D.pidAlive(p)) && !fs.existsSync(path.join(folder, `${m2.id}.sock`)), 'a new server that never listens: the app keeps the picture it had, it is said, and the file it left is gone', { port: r2.port, sock: r2.sock });
  ok(m2.n.get(m2.id).pictureOnPort === undefined && r2.pictureStays === true, 'and the view does not say that opening the app again would help: it would meet the same fault');
  await m2.n.stop(m2.id, { why: 'user' });
  const taken = async (mod) => {
    const s = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\n'); });
    const m = await older({ mod, before: () => { scene.how = { at: 'nowhere', stranger: s }; } }); await until(() => m.rec().pictureStays || m.rec().sock); scene.how = {};
    const r = { sock: !!m.rec().sock, port: m.rec().port === m.was.port, old: D.pidAlive(m.was.server) };
    await m.n.stop(m.id, { why: 'user' }); await new Promise((res) => s.close(res));
    return r;
  };
  const t1 = await taken(DS); ok(!t1.sock && t1.port && t1.old, 'another process listens at the new file: not taken for this app\'s picture, the old server stays', t1);
  const trusting = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'const ours = w.ok && !!display.listenerHeldBy(pf.path, pids);', 'const ours = w.ok;', 'src/desktop-serve.js'), 'trusting');
  const t2 = await taken(trusting); ok(t2.sock, 'CONTROL: a move that only asks whether somebody answers records the stranger', t2);
  const loud = await older({ before: () => { scene.how = { also: true }; } }); await until(() => loud.rec().pictureStays || loud.rec().sock); scene.how = {};
  ok(loud.rec().pictureStays === true && !loud.rec().sock && loud.rec().port === loud.was.port && D.pidAlive(loud.was.server) && !fs.existsSync(path.join(folder, `${loud.id}.sock`)) && verdictOf(said.some((l) => l.includes(`${loud.id}: its picture stays on 127.0.0.1:${loud.was.port}: the picture server also opened a network port`))), 'a new server that opens a port beside its file is no better than the old one: it goes, the app keeps the picture it had, and it is said', { rec: { sock: loud.rec().sock, port: loud.rec().port } });
  await loud.n.stop(loud.id, { why: 'user' });
  const endsInside = async (mod) => {
    const gate = {}; gate.at = new Promise((r) => { gate.reached = r; }); gate.open = new Promise((r) => { gate.go = r; });
    let torn = false; const m = await older({ mod, before: () => { scene.how = { gate }; }, next: { hooks: { onTeardown: () => { torn = true; } } } }); await gate.at; scene.how = {};
    endKnown(idOf(m.was.app), 'the app, in the middle of its picture\'s move', 'SIGKILL'); await until(() => !D.pidAlive(m.was.app));
    await m.n.tick(); await until(() => !D.pidAlive(m.was.server) && !D.pidAlive(m.was.x) && torn); gate.go(); await until(() => gate.served);   // the app's own teardown has SAID that it is over, its last look for what still carries its mark with it: what comes now is the move's to end
    const late = born.at(-1); await until(() => !D.sameProcess(late.pid, late.starttime) || D.environHas(late.pid, `${DS.SESSION_ENV}=${m.id}`), 2000, 2);   // (right behind its start a process's environment reads empty for an instant)
    const stands = () => born.filter((x) => x && D.sameProcess(x.pid, x.starttime) && D.environHas(x.pid, `${DS.SESSION_ENV}=${m.id}`));
    await until(() => stands().length === 0, mod === DS ? 8000 : 600); const left = stands();
    for (const x of left) endKnown(x, 'a server left over', 'SIGKILL');
    return { state: m.rec().state, left: left.length };
  };
  const i1 = await endsInside(DS); ok(i1.state === 'exited' && i1.left === 0, 'an app that ends in the middle of its picture\'s move: the new server goes too', i1);
  const blind = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "const lost = () => rec.state !== 'ready' || stopping.has(id);\n    const stays", 'const lost = () => false;\n    const stays', 'src/desktop-serve.js'), 'blind');
  const i2 = await endsInside(blind); ok(i2.left === 1, 'CONTROL: a move that does not look whether the app still runs leaves a picture server of nobody', i2);
  const m5 = await older(); const stopped = m5.n.stop(m5.id, { why: 'user' }); await stopped;   // pressed while the move is on its way
  ok(m5.rec().state === 'exited' && (await until(() => !born.some((x) => x && D.sameProcess(x.pid, x.starttime) && D.environHas(x.pid, `${DS.SESSION_ENV}=${m5.id}`)))) === true, 'a Stop in the middle of a move: no server of either kind is left');
  const early = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "    const w = await display.waitForListen(rec.probe || 'rfb', pf.path,", "    await signalVerified(rec, 'the old one first', [old.pid], null);\n    const w = await display.waitForListen(rec.probe || 'rfb', pf.path,", 'src/desktop-serve.js'), 'early');
  const m6 = await older({ mod: early }); await until(() => m6.rec().sock);
  const tooSoon = fs.existsSync(m6.seen) ? JSON.parse(fs.readFileSync(m6.seen, 'utf8')).apps[m6.id] : null;
  ok(!!tooSoon && !tooSoon.sock && tooSoon.port === m6.was.port, 'CONTROL: with the old server ended first, the record on disk still names the port nobody holds any more', tooSoon && { sock: tooSoon.sock, port: tooSoon.port });
  await m6.n.stop(m6.id, { why: 'user' });
} catch (e) { ok(false, 'the suite ran to its end', { stack: e && e.stack }); }
over();
