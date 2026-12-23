#!/usr/bin/env node
// A PERSON's TERMINATE ON A DISK THAT STANDS, A STOP AND A KILL IN ITS MIDDLE (B-574d, 主开发 r15711 / r15881). Made-up conversations only, in a
// folder of this suite's own (scripts/lib/conversation-end-hub.mjs: the REAL teardown, page door, store writer and start); no program is started, but ⑧'s own `ssh`.
// The legs carry the numbers of the one plan this suite shares with test-conversation-end (① ② ③ ④ ⑦ ⑨ there):
//   ⑤ the disk stands: the page waits for its socket's file and its record, two seconds, then is told all the same; the hub answers
//      meanwhile; nothing of the end — a pooled conversation's own link neither — is done on the loop
//   ⑥ a hub that stops, or is killed hard, before those two are gone: what is left, and what the next start lists
//   ⑧ what runs on another machine (by its agent's link, by ssh), or under this machine's own agent, is asked to stop BEFORE that wait
import './scratch.mjs';
import { D, LINK_ON_LOOP, ON_LOOP, SHORT, SS, WFmod, activeSessions, cleared, conv, copies, doorOf, hub, left, quietly, require, sleep, start, there, until, watchLoop, watched, withStand } from './lib/conversation-end-hub.mjs';   // FIRST: it counts this thread's calls
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';

const { ok, report } = checker(), { ssCopy, wsCopy } = copies('conversation-end-stands');
const SLOW = 600;   // a call the loop itself makes in the data folder is answered after this long

console.log('\n— ⑤ a disk that stands at an end: the hub answers meanwhile; the page is told after two seconds all the same');
{
  const stand = (tag, { mod = SS, ws } = {}) => withStand(tag, async (S) => {
    const h = hub(tag, 0, { mod }), d = doorOf(h, ws), c = conv(h, { pooled: true }), back = quietly(h);
    S.holdUntil(c.sock); S.holdUntil(`${c.sock}.json`);
    watched(true, SLOW); const loop = watchLoop(), t0 = performance.now();
    try {
      d.press(c.id); await sleep(100);
      const early = { told: !!d.told(c.id), row: activeSessions.has(c.id), word: c.session._endState || null }, t1 = performance.now();
      d.press('sess-nobody'); const other = await until(() => d.told('sess-nobody'), 3000), second = Math.round(performance.now() - t1);
      const told = await until(() => d.told(c.id), 6000), hold = loop(); watched(null);
      const order = [S.applied(c.sock).length, S.applied(`${c.sock}.json`).length], read = h.eng.readSessionMeta(c.sock);
      S.unhold(c.sock); S.unhold(`${c.sock}.json`);
      const gone = await until(() => !there(c.sockFile) && !there(c.record) && !there(c.link), 5000);
      return { early, other: other && other.m.reason, second, after: told ? Math.round(told.at - t0) : null, answer: told && told.m.ok, stood: told && { sock: told.sock, record: told.record }, hold, order, read: Object.keys(read || {}).length, gone, said: h.lines.filter((l) => /are not gone after/.test(l)).length, row: activeSessions.has(c.id) };
    } finally { watched(null); loop(); back(); }
  });
  const r = await stand('stand');
  ok(!r.early.told && r.early.row && r.early.word === 'ending' && r.after >= 1900 && r.answer === true && r.stood.sock && r.stood.record && r.said === 1 && !r.row, `⑤ the page waits (its row says «ending»), then is told after ${r.after} ms though both files still stand; the journal says so once`, r);
  ok(r.other === 'not-found' && 2 * r.second < r.after && 4 * r.hold < r.after, `⑤ meanwhile the hub answers another ask in ${r.second} ms and its loop is never held (${r.hold} ms at most, beside the ${r.after} ms the page waits; one call on the loop would be ${SLOW} ms)`, r);
  ok(r.order[0] === 1 && r.order[1] === 0 && r.read === 0, '⑤ the socket\'s file is asked first, the record waits behind it in the one lane; asked for meanwhile, the record reads as «not there»', r);
  ok(r.gone, '⑤ the disk answers again: the socket\'s file, the record and the pooled conversation\'s own link go', r);
  const x = await stand('stand-red', { mod: ssCopy(...ON_LOOP, 'record-on-loop-2'), ws: wsCopy([SHORT], 'short') });
  ok(2 * x.hold >= SLOW, `⑤ RED (the record removed on the loop): the whole hub is held ${x.hold} ms by one call`, x);
  const l = await stand('stand-link-red', { ws: wsCopy([SHORT, LINK_ON_LOOP], 'link-on-loop-2') });
  ok(2 * l.hold >= SLOW, `⑤ RED (a pooled conversation's link removed on the loop, as the release did): held ${l.hold} ms by that one call`, l);
  const w = await stand('stand-told', { mod: ssCopy('  metaGoing.add(fp);\n', '', 'not-marked-going'), ws: wsCopy([["      if (going.some((g) => g && typeof g.then === 'function')) {", '      if (false) {']], 'no-wait') });
  ok(2 * w.after < r.after && w.stood.sock && w.stood.record, '⑤ RED (no wait): «ended» is said while both files stand', w);
  ok(w.read > 0, '⑤ RED (the record not marked as going): an ended conversation\'s record is still read as a living one\'s while its removal waits', w);
  const RECORD_ASK = 'if (session.sockName && !standing.length) going.push(deleteSessionMeta(session.sockName));', SOCKET_ASK = "if (!standing.length) going.push(removeOffLoop(session.socketPath, `${data.sessionId}: its socket's file`));";
  const o = await stand('stand-order', { ws: wsCopy([SHORT, [SOCKET_ASK, ''], [RECORD_ASK, `${RECORD_ASK} if (session.socketPath && !standing.length) going.push(removeOffLoop(session.socketPath, 'its socket'));`]], 'record-first') });
  ok(o.order[0] === 0 && o.order[1] === 1, '⑤ RED (the record asked first): it would be gone while the socket\'s file still stands', o.order);
}

console.log('\n— ⑥ a hub that stops, or is killed hard, before those two are gone');
{
  const during = (tag, { ws, hold, then, ...opts }) => withStand(tag, async (S, W) => {
    const h = hub(tag, 0), d = doorOf(h, ws), c = conv(h), back = quietly(h); hold(S, c);
    try { d.press(c.id); return { world: h, name: c.name, ...await then({ S, W, h, d, c, files: () => ({ sock: there(c.sockFile), record: there(c.record) }) }) }; } finally { back(); activeSessions.delete(c.id); }
  }, opts);
  /** what the next start lists of that hub's folder, and what stands in it once that start's own removals are done */
  const next = async ({ world, ...r }, sockets, records) => {
    const lists = await start(world); await until(() => { const l = left(world); return l.sockets === sockets && l.records === records; }, 3000);
    return { ...r, lists, after: left(world) };
  };
  const only = (r, sockets, records) => r.after.sockets === sockets && r.after.records === records;
  const stop = (asked) => ({ S, W, c, files, d }) => until(() => asked(S, c), 4000).then(() => { const before = { ...files(), told: !!d.told(c.id) }; W.beginExit(); W.exitFlush({ debtMs: 0 }); return { before, files: files() }; });   // the exit's own run: nothing of the loop between its flush and the end
  const s = await during('stop', { hold: (S, c) => S.hold(c.sock, 400), then: stop((S, c) => S.applied(c.sock).length === 1) });
  ok(s.before.sock && s.before.record && !s.before.told && !s.files.sock && !s.files.record, '⑥ A STOP meanwhile: the exit waits for the one under way and does the other — both gone when the hub ends', { before: s.before, files: s.files });
  const door = WFmod.removeOffLoop; let poolWs = null, asked = 0;   // the red's removal: the process's own pool on a disk that takes its time
  WFmod.removeOffLoop = (f) => (asked++, sleep(600)).then(() => fs.promises.unlink(f).then(() => ({ removed: true, why: null }), () => ({ removed: false, why: 'absent' })));
  try { poolWs = wsCopy([SHORT], 'pool'); require(poolWs); const x = await during('stop-red', { ws: poolWs, hold() { }, then: stop(() => asked >= 2) }); ok(!x.before.told && x.files.sock && x.files.record, '⑥ RED (removed by the process\'s own pool): the stop waits for neither, both stand after it', { before: x.before, files: x.files }); } finally { WFmod.removeOffLoop = door; }
  // a stop's bound for every removal together is a third of its grace (here 300 of 900 ms): a disk that stands past it
  const z = await during('stop-stands', { graceMs: 900, hold: (S, c) => S.holdUntil(c.sock), then: async (at) => { const r = await stop((S, c) => S.applied(c.sock).length === 1)(at); at.W.stop(); return r; } }).then((r) => next(r, 0, 0));
  ok(!z.before.told && z.files.sock && z.files.record && z.lists.length === 1 && z.lists[0] === z.name && only(z, 0, 0), '⑥ A STOP ON A DISK THAT STANDS PAST THE STOP\'s OWN BOUND leaves what a hard kill leaves: nobody was told «ended», the next start lists the conversation as one a restart stopped', z);

  const killed = (tag, on, { ws, told = false, sockets = 0, records = 0 } = {}) => during(tag, { ws, hold: (S, c) => S.holdUntil(on(c)), then: async ({ S, W, c, d, files }) => {
    const flying = await until(() => S.applied(on(c)).length === 1, 3000); if (told) await until(() => d.told(c.id), 5000);
    W.stop();   // THE KILL: the hub's writer ends with it, the removal undone
    return { flying: !!flying, told: !!d.told(c.id), files: files() };
  } }).then((r) => next(r, sockets, records));
  const k = await killed('kill', (c) => c.sock), k2 = await killed('kill-record', (c) => `${c.sock}.json`, { records: 1 }), k3 = await killed('kill-told', (c) => c.sock, { ws: wsCopy([SHORT], 'short-2'), told: true });
  ok(k.flying && !k.told && k.files.sock && k.files.record && k.lists.length === 1 && k.lists[0] === k.name && only(k, 0, 0), '⑥ KILLED HARD before the socket\'s file went: nobody was told «ended», and the next start lists the conversation as one a restart stopped, its two files taken over', k);
  ok(k2.flying && !k2.files.sock && k2.files.record && k2.lists.length === 0 && only(k2, 0, 1), '⑥ …killed after it and before the record went: the next start lists nothing (the record alone stays, a stray file: docs/kb-file-structure.md names its readers)', k2);
  ok(k3.flying && k3.told && k3.files.sock && k3.lists.length === 1 && k3.lists[0] === k3.name && only(k3, 0, 0), '⑥ THE WINDOW LEFT, as it is: told «ended» after the bound, then killed hard while the disk still stood — the next start lists it as one a restart stopped', k3);
}

console.log('\n— ⑧ what runs elsewhere — on another machine, or by this machine\'s own agent — is asked to stop before the wait for local files on a disk that stands');
{
  // an agent answers nothing to the first ask (an older one, a lost link): the end's own stop asks again — the one a hub stopped inside the wait would owe
  const asked = (tag, { ws, want = 2, over = { far: true }, ssh, wait = 500 } = {}) => withStand(tag, async (S) => {
    const h = hub(tag, 0), d = doorOf(h, ws, { far: ssh ? { ssh: h.root } : {} }), c = conv(h, over), on = over.pipe ? `${c.sock}.json` : c.sock, back = quietly(h), ran = path.join(h.root, 'ran'), runs = () => (there(ran) ? fs.readFileSync(ran, 'utf8').split('\n').length - 1 : 0);
    if (ssh) fs.writeFileSync(path.join(h.root, 'ssh'), `#!/bin/sh\nwhile read -r l; do :; done\necho ran >> "${ran}"\n`, { mode: 0o755 });   // the `ssh` this hub finds: it takes the hub's script and runs none of it
    S.holdUntil(on);
    try {
      d.press(c.id); await until(() => S.applied(on).length === 1, 3000); await until(() => d.far.asks >= want, wait);
      const mid = { asks: d.far.asks, told: !!d.told(c.id) };
      S.unhold(on); await until(() => d.told(c.id), 5000); await until(() => (ssh ? runs() : over.pipe || d.far.clears) > 0, 5000);
      return { mid, asks: d.far.asks, clears: d.far.clears, told: !!d.told(c.id), ran: runs() };
    } finally { back(); }
  });
  const TELL = '      // Tell every attached client the session ended (windows flip to the\n', OWN = '      if (!session.host && session.agentdSession && session.keeperSid && !session._killAnswered) {';
  const late = wsCopy([['      } else remoteStop();\n', '      }\n'], [TELL, `      if (session.host) remoteStop();\n${TELL}`]], 'stop-after-the-wait');
  const r = await asked('far'), x = await asked('far-red', { ws: late, wait: 100 });
  ok(r.mid.asks === 2 && !r.mid.told && r.told && r.asks === 2 && r.clears === 1, '⑧ the other machine is asked while the page still waits for this disk; once each', r);
  ok(x.mid.asks === 1 && !x.mid.told && x.asks === 2, '⑧ RED (asked after the wait): a hub stopped in it leaves the agent running there, asked by nobody', x);
  const s = await asked('ssh', { want: 1, ssh: true }), z = await asked('ssh-red', { ws: late, want: 1, ssh: true, wait: 100 });
  ok(s.mid.asks === 1 && !s.mid.told && s.told && s.asks === 1 && s.ran === 1, '⑧ …a machine reached by ssh too: its one ssh is started while the page still waits', s);
  ok(z.mid.asks === 0 && !z.mid.told && z.asks === 1 && z.ran === 1, '⑧ RED (the same copy): no ssh is started before the wait is over', z);
  const p = await asked('pipe', { over: { pipe: true } }), q = await asked('pipe-red', { over: { pipe: true }, wait: 100, ws: wsCopy([[OWN, '      if (false) {'], [TELL, `      if (!session.host && session.agentdSession) hosts.device(null).then((dm) => dm.killPipeSession(session.keeperSid)).catch(() => { });\n${TELL}`]], 'own-agent-after-the-wait') });
  ok(p.mid.asks === 2 && !p.mid.told && p.told && p.asks === 2, '⑧ …and this machine\'s own agent, for a chat it holds: asked while the page still waits for the record', p);
  ok(q.mid.asks === 1 && !q.mid.told && q.asks === 2, '⑧ RED (asked after the wait): that chat runs on under a hub stopped in it', q);
}
cleared();
report();
