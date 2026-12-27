#!/usr/bin/env node
// THE CARDS OF A TERMINAL ON A PAIRED MACHINE, BY THE ROADS THAT EXIST (row B-1c52, 主开发 r18471) — in-process: the real finder, store and reader (the transcript pool's worker), the real look at a machine and
// its copies here (src/hosts.js), the real asker of its list (src/server/hub-act-ask.js) and the real routes, over a machine that is a folder (scripts/lib/copy-stands-world.mjs). The follow's clock is let go
// by hand. Each rule by itself, over stand-ins: scripts/test-terminal-cards.mjs.
//   §1 ONE FILE: this computer has a file of that conversation too, or another machine has a copy here: what is read is what is followed, nothing is drawn again and again, and that machine's new row is a card
//   §2 A LOOK BEHIND THE FIRST ONE is made where the file was found: that machine is searched once in ten minutes, not forty times; a file that moved is found again; a
//      storage that hangs and a file that may not be read are no «not there»
//   §3 ITS LIST ASKS A PERSON FIRST: the page says that the hub waits, then that it does not look; nobody is asked again until a person let it go, or that list changed
//   §4 WHAT THE PAGE ASKS LATER, with the machine's name, is answered from the list that stands; that machine is asked nothing
// REDS: each cure taken out of a copy by a string-exact edit.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { HOME, SRC, COPIES, SERVICE, HOSTS, CWD, FAR, farClaude, start, copyOf, put, newId, turns, claude, machine, readersOf, routes, drawn, run } from './lib/copy-stands-world.mjs';
import { page } from './lib/followed-page.mjs';
import { worldIn } from './lib/followed-world.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), J = (x) => JSON.stringify(x);
const hub = start(), CARDS = 'src/server/terminal-cards.js', at = (f) => require(path.join(SRC, f)), REAL = at('server/terminal-cards.js'), world = worldIn(path.join(HOME, 'w'));
const red = (what, ...edits) => copyOf(CARDS, edits, null, what), OWN = path.join(HOME, '.claude', 'projects', '-srv-stand-in');

/** a machine whose agent answers as the real one does: what it says of a path itself has no code. `gate`: its list is judged at the send point */
function paired({ gate = false, HM } = {}) {
  const m = machine(hub, HM), dms = m.hm.deviceBounded; m.gated = 0; m.fault = {};   // (`fault`: what its agent says of a stat, of a read)
  m.hm.deviceBounded = async (...a) => {
    const dm = await dms(...a), stat = dm.fsStat, cmd = dm.runCmd, range = dm.fsReadRange;
    dm.fsStat = (p) => (m.fault.stat ? Promise.reject(new Error(m.fault.stat)) : stat(p).catch((e) => { throw new Error(e.message); })); dm.fsReadRange = (...r) => (m.fault.read ? Promise.reject(new Error(m.fault.read)) : range(...r));
    if (gate) dm.runCmd = async (c, args, o = {}) => { m.gated++; const g = await m.hm.actGateFor(m.id).check({ op: 'run-cmd', cmd: c, args, by: o.by }, { consent: !!o.consent }); if (g && !g.ok) throw Object.assign(new Error(g.error), { code: g.code, ask: g.ask }); return cmd(c, args, o); };
    return dm;
  };
  return m;
}
/** a hub with one terminal of that machine, the file as `text` there; `free`: its looks are not waited for by the clock (they wait for a person) */
function hubOf(T, m, C, { free = false } = {}) {
  const hosts = (w, track) => Object.assign(Object.create(m.hm), { linkState: () => (m.away ? 'offline' : 'online'), fetchTranscript: (...a) => { const p = m.hm.fetchTranscript(...a); return free ? p : track(p); } });
  const w = world(T, { hosts, real: (_w, track) => ({ file: (id) => path.join(OWN, `${id}.jsonl`), find: (f, o) => track(T.findFile(f, o)), open: (a, { wanted }) => track(T.openList(a, { createSessionMessages: readersOf(hub), wanted })) }) });
  w.term('t1', { conv: C, host: m.id, _agentdSession: true, cwd: CWD });
  w.until = async (is) => { for (const t = performance.now(); !is() && performance.now() - t < 20000;) { await w.c.go(0); await new Promise((r) => setTimeout(r, 2)); } return is(); };   // (the harness's own bound)
  return w;
}
const grows = (C, a, b = a) => fs.appendFileSync(path.join(farClaude, `${C}.jsonl`), turns(C, a, b));

console.log('§1 ONE FILE');
/** the same conversation in a file of this computer: another number under the same id */
const two = async (T, { own = true, other = false } = {}) => {
  const C = newId(), m = paired(), w = hubOf(T, m, C), p = page(), text = turns(C, 1, 3); claude(C, text); if (own) put(OWN, `${C}.jsonl`, text);
  const n = other ? paired() : null; if (n) await n.look(C);
  await w.look(p, 't1'); const first = [p.given, drawn(p.cards), p.now.now];
  for (let i = 0; i < 6; i++) { await w.c.go(10000); if (n) await n.look(C); } const quiet = [p.given, p.now.now, p.now.why || null];
  grows(C, 4); await w.c.go(20000); const copy = path.join(COPIES, m.id, `${C}.jsonl`), mine = n ? path.join(COPIES, n.id, `${C}.jsonl`) : path.join(OWN, `${C}.jsonl`);
  const r = { two: own || n ? fs.statSync(copy).ino !== fs.statSync(mine).ino : null, first, quiet, then: [p.given, drawn(p.cards), p.now.now], odd: p.odd }; w.one.gone(p.ws); return r;
};
{
  const FINDER = ['await sm.rawOf(file, { wanted });', 'await sm.rawAsync({ wanted });'], BELT = ['if (f.fresh && ++f.apart >= APART) lost(', 'if (false) lost('], want = [[1, run(1, 3), 'live'], [1, 'live', null], [1, run(1, 4), 'live']];
  const h = await two(REAL), n = await two(REAL, { own: false, other: true }), bare = await two(REAL, { own: false });
  ok(h.two === true && J([h.first, h.quiet, h.then]) === J(want) && !h.odd.length, 'this computer has a file of that conversation too: drawn once, a minute of quiet draws nothing again, and that machine\'s new row is a card', h);
  ok(n.two === true && J([n.first, n.quiet, n.then]) === J(want) && !n.odd.length, 'another machine has it too, and its copy here is looked at in between: the same', n);
  ok(J([bare.first, bare.quiet, bare.then]) === J(want), 'and where that machine\'s copy is the only one', bare);
  const endless = await two(red('read as the finder says, followed all the same', FINDER, BELT)), stops = await two(red('read as the finder says', FINDER));
  ok(endless.quiet[0] > 10, 'RED (read from the file the finder names, and followed in the copy): the whole list is drawn every five seconds, without end', endless);
  ok(J(stops.quiet) === '[2,"fault","apart"]' && !stops.then[1].includes('4'), '…and what holds where the two are ever apart again: after the second drawing it is followed no more, and the page is told why', stops);

  // a terminal of this computer whose conversation has no file yet; a machine's copy bears that id
  const copied = async (T) => { const C = newId(), m = paired(), w = hubOf(T, m, C), p = page(); claude(C, turns(C, 1, 2)); await m.look(C); w.term('t1', { conv: C, cwd: CWD }); await w.look(p, 't1'); const r = [drawn(p.cards), p.last.kind]; await w.c.go(20000); w.one.gone(p.ws); return [...r, drawn(p.cards)]; };
  const c = await copied(REAL), cRed = await copied(red('any file under that id', ["return at && require('../copy-stands.js').isCopy(at) ? null : at;", 'return at;']));
  ok(J(c) === '["","here",""]', 'a machine\'s copy is no file of this computer: a terminal here, in which nobody has spoken yet, stays without cards', c); ok(cRed[0] === run(1, 2), 'RED (any file under that id): the words of a machine as those of a terminal here', cRed);
}

console.log('§2 A LOOK BEHIND THE FIRST ONE');
const looks = async (T) => {
  const C = newId(), m = paired(), w = hubOf(T, m, C), p = page(), r = {}, file = path.join(farClaude, `${C}.jsonl`), moved = path.join(FAR, '.claude', 'projects', '-srv-moved'); claude(C, turns(C, 1, 2));
  await w.look(p, 't1'); r.first = m.looks; const s = m.stats; await w.c.go(600000); r.quiet = [m.looks - r.first, m.stats - s >= 39];
  fs.mkdirSync(moved, { recursive: true }); fs.renameSync(file, path.join(moved, `${C}.jsonl`)); const n = m.looks; await w.c.go(120000); fs.appendFileSync(path.join(moved, `${C}.jsonl`), turns(C, 3, 3)); await w.c.go(30000); r.moved = [m.looks - n, drawn(p.cards), p.now.now];
  w.one.gone(p.ws); return r;
};
{
  const r = await looks(REAL); ok(r.first === 1 && J(r.quiet) === '[0,true]', 'ten minutes with one window open: forty looks at the file, and not one search of that machine', r);
  ok(J(r.moved) === J([1, run(1, 3), 'live']), 'the file stands in another folder there: one search finds it, and the cards go on', r.moved);
  const bad = await looks(red('each look a search', [', ...(by ? {} : { near: true }) })', ' })'])); ok(bad.quiet[0] >= 39, 'RED (each look a search): forty lines in that machine\'s record, and in the hub\'s own', bad.quiet);
  // its storage hangs for a while, and then its file may not be read: neither is «no file there»
  const shuts = async (HM) => {
    const C = newId(), m = paired({ HM }), w = hubOf(REAL, m, C), p = page(); claude(C, turns(C, 1, 2)); await w.look(p, 't1'); p.said(); const n = m.looks;
    m.fault.stat = 'fs deadline (stat)'; grows(C, 3); await w.c.go(60000); const r = [m.looks - n, p.said().join()]; m.fault.stat = null; await w.c.go(60000); r.push(p.said().join(), drawn(p.cards));
    m.fault.read = 'EACCES: permission denied, open'; grows(C, 4); await w.c.go(16000); r.push(p.said().join()); m.fault.read = null; await w.c.go(60000); r.push(p.said().join(), drawn(p.cards)); w.one.gone(p.ws); return r;
  };
  const s = await shuts(), any = await shuts(copyOf(HOSTS, "if (/^(?:ENOENT|ENOTDIR)\\b/.test(String(e && e.message))) return null; throw e;", 'return null;', 'any fault is no file').HostManager), mute = await shuts(copyOf(HOSTS, 'if (look) look.unanswered = !!said.unanswered && !said.landed;', '', 'the kept copy as if it were read').HostManager);
  ok(J(s) === J([0, 'fault', 'live', run(1, 3), 'fault', 'live', run(1, 4)]), 'its storage hangs, then its file may not be read: that machine is not searched for it, the page says that the conversation cannot be read, and the cards go on by themselves', s);
  ok(any[0] > 0, 'RED (any fault is «no file there»): it is searched for a file that never moved', any); ok(mute[1] === '' && mute[4] === '', 'RED (the kept copy as if it were read): old cards, called live', mute);
}

console.log('§3 ITS LIST ASKS A PERSON FIRST');
{
  const ASK = at('server/hub-act-ask.js'), REACH = at('exit-reach.js'), { UserTodoManager } = at('user-todos.js');
  /** that machine in a hub of a cluster: the hub's own acts are asked for in For you; the asker's clock is the follow's */
  const asks = async (T, then) => {
    const C = newId(), m = paired({ gate: true }), w = hubOf(T, m, C, { free: true }), p = page(), dir = path.join(HOME, 'asks', m.id); fs.mkdirSync(dir, { recursive: true }); claude(C, turns(C, 1, 2));
    const asker = m.hm.hubActs = ASK.create({ hosts: m.hm, userTodos: new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: w.c.now }), now: w.c.now, instanceKind: 'cluster', settingOf: () => 'auto', timers: { set: (fn, ms) => w.c.later(fn, ms), clear: (x) => w.c.drop(x) } });
    const look = w.one.look(p.ws, { type: 'terminal-cards', terminal: 't1', on: true, askId: 1, caps: ['op-seq'] }, { by: null }); await w.until(() => asker.list().length); const early = p.said().join(); await w.c.go(2000); const r = { early, waits: p.said().join(), up: asker.list().length };
    await w.c.go(60000); await w.until(() => p.given); await look; r.held = [p.said().join(), p.given, m.gated]; await w.c.go(600000); r.quiet = [p.said().join(), m.gated - r.held[2]];
    await then(asker, m); await w.c.go(15000); await w.until(() => p.cards.length); await w.c.settle(); r.then = [drawn(p.cards), p.said().join(), m.gated - r.held[2]]; grows(C, 3); for (let i = 0; i < 8; i++) { await w.c.go(15000); await new Promise((x) => setTimeout(x, 20)); }
    await w.until(() => drawn(p.cards) === run(1, 3)); r.after = [drawn(p.cards), m.gated - r.held[2]]; w.one.gone(p.ws); return r;
  };
  const once = async (asker) => { await asker.answer(asker.standingList()[0].askId, { answer: 'once', by: 'user' }); };
  const always = (asker, m) => { m.hm.setExitAccess(m.id, REACH.storedExit(REACH.patchVerdict(REACH.exitAccessOf(m.hm.get(m.id)), { hub: { mode: 'everyone' } }).access)); };
  const o = await asks(REAL, once), a = await asks(REAL, always);
  ok([o, a].every((r) => r.early === '' && r.waits === 'awaiting' && r.up === 1), 'a window nobody opened yet: the hub\'s own look is asked for in For you, and the page says that it waits', { o, a });
  ok([o, a].every((r) => J(r.held) === '["held",1,1]' && J(r.quiet) === '["",0]'), 'nobody answers: the page says that it does not look there, and in ten minutes nothing more is asked', { o, a });
  ok(J(o.then) === J([run(1, 2), 'live', 1]) && J(o.after) === J([run(1, 3), 1]), 'a person lets the next look go: it is made by itself, the cards come, and the looks behind it need no other yes', o);
  ok(J(a.then) === J([run(1, 2), 'live', 1]) && J(a.after) === J([run(1, 3), 1]), 'or that machine\'s list is set to Always: the same', a);
}

console.log('§4 WHAT THE PAGE ASKS LATER');
{
  const C = newId(), m = paired(), w = hubOf(REAL, m, C), p = page(); claude(C, turns(C, 1, 9)); await w.look(p, 't1'); grows(C, 10); await w.c.go(5000);
  const mark = p.mark, sid = p.sid, q = { backend: 'claude', backendSessionId: C, cwd: CWD, host: m.id, rs: mark, sid }, had = [m.looks, m.stats, m.ops.length], since = () => [m.looks, m.stats, m.ops.length].map((x, i) => x - had[i]);
  at('server/terminal-cards.js').install(w.one); const ask = routes(hub, w.live, m.hm), three = async (f) => [await f('messages', { ...q, offset: '2', limit: '5' }), await f('messages', { ...q, turnmap: '1' }), await f('messages', { ...q, search: 'VS-A10' })];
  const [part, map, found] = await three(ask), ids = p.cards.map((x) => x.id);
  ok(J((part.messages || []).map((x) => x.id)) === J(ids.slice(2, 7)) && part.total === ids.length && map.total === ids.length && (map.turns || []).length >= 10 && J((found.matches || []).map((x) => x.index)) === J([ids.length - 1]) && J(since()) === '[0,0,0]', 'an older place, the map and a word, each with that machine\'s name: from the list the page counts in, the row said since among them, and that machine is asked nothing', { part: [part.total, (part.messages || []).length, part.refused], map: [map.total, map.refused], found, since: since() });
  const other = routes(hub, w.live, m.hm, copyOf(SERVICE, "if (typeof rs !== 'string' || !rs.startsWith('follow:')) return null;", 'return null;', 'its list is not known there')), bad = await three(other);
  ok(bad.some((r) => r.refused || r.error) || since().some((x) => x > 0), 'RED (its list is not known there): refused, or that machine is asked', { bad: bad.map((r) => r.refused || r.error || r.total), since: since() });
  const D = newId(), s = w.live.get('t1'); claude(D, turns(D, 1, 1)); s.claudeSessionId = s.backendSessionId = D; w.one.recheck(); await w.c.settle(); had.splice(0, 3, m.looks, m.stats, m.ops.length); const late = await three(ask);
  ok(p.conv === D && drawn(p.cards) === run(1, 1) && late.every((r) => r.refused === 'resident-moved') && J(since()) === '[0,0,0]', 'cleared there: an ask that still names the first list is refused by name, and that machine is asked nothing', { conv: p.conv === D, late: late.map((r) => r.refused || r.error || r.total), since: since() });
  w.one.gone(p.ws);
}
report();
