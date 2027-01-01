#!/usr/bin/env node
// A BROWSER THAT GOES OUT BY A PAIRED COMPUTER, THE COMPUTER BACK AFTER THIS SERVER (row B-1c15): section ④ of scripts/test-exit-keeper-turns.mjs in a process of its own (scripts/lib/exit-keeper-world.mjs), the real keeper over the real lending. This server starts
// again and finds the browser running, and the computer that it goes out by is not there; then it comes.
//   ① it dials in: the way is asked for at once, said as being opened meanwhile, and the pages hear what became of it   ② one that is reached over SSH, as it gets linked, and as the vault opens   ③ whose start it was, in this hub's own line
// REDS: one guard taken out of a copy by string-exact edits, judged on what its own leg reads.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { checker } from './lib/check.mjs';
import { comes, goesAt, hub, machine } from './lib/exit-world.mjs';
import { ONE, free, keepersOf, listed, same } from './lib/exit-keeper-world.mjs';

const { ok, report } = checker(), { K, keeper, cutOf, ends: worldEnds } = await keepersOf('exit-keeper-back');
const by = (l) => l.filter((x) => x.verb === 'use').map((x) => x.startedBy); let whose = null;   // whose start each lend of a hub's line names
/** a browser that a person started, this server started again over it while the computer is away → the new keeper, its hub, and what it says; `o`: how the computer is reached. The browser's own port stands empty for an instant between
 *  the two servers: where another program of this machine has taken it by then, the keeper ends that browser by name (it is never left behind a proxy that is not its own), and the scene has not formed: once more, with another port */
const again = async (mod, o = {}, more = 5) => {
  const m = machine('mac', 'MacBook', o), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' }); const port = k.port(p.id), pid = k._reg().browsers[p.id].pid; await k.over(); for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); await comes(() => m.doors.size === 0); await free(port);
  m.sleep(); const h2 = hub([m]), k2 = keeper(h2, { dir: k.dir, mod }), state = () => (k2.row(p.id).exitLive || {}).state, lines = []; h2.ex.audit = (l) => lines.push(l); await k2.adoptAll(); const lost = /cannot listen on its port \d+ again — another program holds it/.test(k2._reg().browsers[p.id].lastError || '');
  if (lost && more) { console.log('  · NOT FORMED: the port of its browser was taken by another program before this server was back; the scene is made once more'); await k2.stop(p.id, { why: 'user' }).catch(() => { }); await k2.over(); await h2.ends(); await h.ends(); return again(mod, o, more - 1); }
  const kept = k2._reg().browsers[p.id].pid === pid; await comes(() => state() === 'exit_asleep'); await comes(() => false, 30);
  return { m, h2, k2, p, port, state, kept, lines, over: async () => { await k2.stop(p.id, { why: 'user' }).catch(() => { }); await k2.over(); await h2.ends(); await h.ends(); } };
};

console.log('— ① it dials in');
{
  /** `red`: nothing is waited for that a red copy never does */
  const late = async (mod, red = false) => {
    const w = await again(mod), { m, k2 } = w, r = { kept: w.kept, asleep: w.state() }; let go = null; m.gate = new Promise((y) => { go = y; }); const n = k2.heard.length, asked = m.told.length;
    m.wake(); k2.exitMoved('mac'); await comes(() => m.told.length > asked, red ? 100 : undefined); r.early = k2.heard.length - n; r.meanwhile = w.state(); r.page = red ? null : await goesAt(w.port) /* (a request asks too, once some seconds have gone by) */; go(); m.gate = null;
    const before = k2.heard.length; r.told = await comes(() => k2.heard.length > before, red ? 100 : undefined); r.row = w.state(); r.first = await goesAt(w.port); r.whose = by(w.lines); await w.over(); return r;
  };
  const a = await late(K); whose = a.whose; ok(a.kept && a.asleep === 'exit_asleep' && a.told && a.row === 'open' && a.first === 'site:ahoy', 'its way is asked for as it dials in: the pages hear it as it opens, the card says no «could not be opened» over a browser that goes, and the first page loads', a);
  ok(a.early === 0 && a.meanwhile === 'exit_opening' && a.page === 'exit_opening', 'until its door stands nobody is told that it moved; whoever looks meanwhile, a page or the card, reads that the way is being opened', a);
  const b = await late(cutOf('viaShut(x.profileUpstream(String(p.id)))) viaAskAgain(String(p.id), via, true);', 'false) viaAskAgain(String(p.id), via, true);', 'nobody-asks'), true); ok(b.early === 1 && b.row !== 'open' && b.first !== 'site:ahoy', 'RED (only the pages are told that it moved): they hear it at once, the card says that the way is not open, and the first page fails', b);
  const d = await late(cutOf("if (page) t.read = true; return 'exit_opening'; }", 'if (page) t.read = true; return c; }', 'the-word-of-before')); ok(d.meanwhile === 'exit_not_open' && d.page !== 'exit_opening', 'RED (what the ask before met is said meanwhile): the card reads «could not be opened» while it is being opened', d);
  // refused, and refused again by the very name that was said before: a page that read «being opened» hears that it is no more. In the same world, forbidden by somebody at that computer; and it comes back while an ask from before is still under way, which then fails for what it met before
  const twice = async (mod) => {
    const w = await again(mod), { m, k2 } = w; m.fails = 'EPIPE'; m.wake(); k2.exitMoved('mac'); await comes(() => w.state() === 'exit_failed'); let go = null; m.gate = new Promise((y) => { go = y; }); const asked = m.told.length; k2.exitMoved('mac'); await comes(() => m.told.length > asked);
    const mid = w.state(), n = k2.heard.length; go(); m.gate = null; const told = await comes(() => k2.heard.length > n, mod === K ? undefined : 100); return { w, r: { mid, told, then: w.state() } };
  };
  const pending = async (w, red = false) => {
    const { m, k2 } = w; let go = null, old = 'EPIPE'; m.gate = new Promise((y) => { go = y; }); Object.defineProperty(m, 'fails', { configurable: true, get: () => { const x = old; old = null; return x; } }); const asked = m.told.length; m.wake(); k2.exitMoved('mac'); await comes(() => m.told.length > asked);
    k2.exitMoved('mac'); const once = m.told.length - asked; go(); m.gate = null; const stands = await comes(() => w.state() === 'open', red ? 100 : undefined); return { once, stands, first: red ? null : await goesAt(w.port), then: w.state() };
  };
  const e = await twice(K), f = await twice(cutOf('if (t.read || t.refused.code !== was) notify();', 'if (t.refused.code !== was) notify();', 'the-same-no')); await f.w.over();
  ok(same(e.r, { mid: 'exit_opening', told: true, then: 'exit_failed' }) && f.r.told === false, 'refused again by the same name: whoever read «being opened» hears it (RED: the card stays at «being opened»)', { e: e.r, f: f.r });
  { const { m, k2, state, port } = e.w, n = k2.heard.length; m.fails = 'op-not-allowed'; k2.exitMoved('mac'); const told = await comes(() => k2.heard.length > n && state() === 'exit_forbidden'), first = await goesAt(port); ok(told && first === 'exit_forbidden', 'somebody at that computer forbade it meanwhile: the pages hear that, by its own name', { told, first, row: state() }); }
  const g = await pending(e.w); await e.w.over(); const w2 = await again(cutOf('if (t.again && viaTried.get(id) === t) {', 'if (false) {', 'of-before')), g2 = await pending(w2, true); await w2.over();
  ok(same(g, { once: 1, stands: true, first: 'site:ahoy', then: 'open' }) && g2.stands === false && g2.then === 'exit_failed', 'it comes back while an ask from before is under way: asked once more where that one fails (RED: the card says «could not be opened» until a page has failed)', { g, g2 });
}

console.log('— ② a computer that is reached over SSH');
{
  const linked = async (mod) => { const w = await again(mod, { ssh: true }), { m, k2 } = w, r = { was: w.state() }; m.wake(); k2.exitMoved('mac'); r.told = await comes(() => w.state() === 'open'); r.first = await goesAt(w.port); await w.over(); return r; };
  const a = await linked(K); ok(same(a, { was: 'exit_asleep', told: true, first: 'site:ahoy' }), 'nothing says that it is back but its link: as this server links it, the way is asked for, and the first page loads', a);
  // the vault was locked as this server started: what that computer is reached by was not there. Nobody links it by itself
  const w = await again(K, { ssh: true }), { m, k2, h2 } = w, n = m.told.length, was = w.state(); m.unlinked = true; m.wake(); k2.exitMoved(); const held = [m.told.length - n, w.state()]; h2.ex.triedAnew(); k2.exitMoved('pi'); const other = m.told.length - n; k2.exitMoved(); const goes = await comes(() => w.state() === 'open'), asked = m.told.length - n; await w.over();
  ok(was === 'exit_asleep' && goes && asked === 1, 'as the vault opens, each such way that is not open is asked for once more, whichever computer it goes by', { was, goes, asked });
  ok(same(held, [0, 'exit_asleep']) && other === 0, 'what the try before met holds until then, and another computer\'s news asks for nothing here', { held, other });
}

console.log('— ③ whose start it was, in this hub\'s own line');
{
  const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), runs = async (mod, ...starts) => { const k = keeper(h, { mod }), p = k.shop(), lines = []; h.ex.audit = (l) => lines.push(l); for (const o of starts) { await (o ? k.start(p.id, o) : k.takes(p.id, ONE)); await k.stop(p.id, { why: 'user' }); } await k.over(); return by(lines); };
  const all = await runs(K, { why: 'user' }, { why: 'heal' }, { why: 'switch', act: 'person' }, null), red = await runs(cutOf("test(String(why || '')) ? null : 'system');", "test(String(why || '')) ? null : null);", 'always-a-person'), { why: 'heal' }); ok(same(whose, ['person']) && same(all.slice(0, 3), ['person', 'system', 'person']) && all.length === 4 && !!all[3].sessionKey, 'a person\'s start, one that nobody pressed, a person\'s press by another name, a conversation\'s: each as what it is, and a way lent anew as the browser\'s own start', { whose, all });
  ok(same(red, ['person']), 'RED (nobody\'s is a person\'s): a browser that was healed is written down as started by a person', red); await h.ends();
}
worldEnds();
report();
