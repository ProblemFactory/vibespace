#!/usr/bin/env node
// THE AUTOMATIC CONTINUE WAITS NOWHERE (row B-54e3's follow, 主开发 r15374 (10), r15421, lane bl-jobs; out of test-wish-road, word for word, when
// that suite read ten seconds). A continue nobody typed was written into a bridge that forwards nothing and lost, noted as sent and paid for; held
// as a typed message is, a heal hours later read it out in front of the person's next words. The scenes drive the continue's own text out of
// server.js under the real src/server/auto-resume.js, over src/server/input-road.js with the real parts of scripts/lib/bridge-world.mjs.
//   ① refused where an answer would not be written at once — nothing written, held or noted, the wait and the count back; what a Stop, the
//      person's next words and the end of the process then meet; the one heal of its refusal; the doors a move holds
//   ② the wiring
// RED CONTROLS: copies of the product with ONE edit.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, ROOT, read, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, ROAD, REAL, copyOf, conv, reads, opens, refuses, cut } from './lib/bridge-world.mjs';

const { ok, report } = checker();

console.log('— ① the automatic continue —');
const HUB = read('server.js'), own = cut(HUB, 'sendToSession: (id, s, text, carried) => {', ' }); // continue a limited session').slice('sendToSession: '.length);
{
  const req = createRequire(path.join(REPO, 'server.js')), AR = req('./src/server/auto-resume.js'), OPS = req('./src/server/conversation-ops.js'), GATE = '!IR.takesNow(s, id, road)';
  createRequire(import.meta.url)('./lib/auto-resume-landed.cjs').landEveryAutoResumeSave();
  // the form before this law: held for a bridge that never spoke, as a typed message is
  const held = anchored(anchored(own, GATE, '!s.pty || s._ladder', 'the continue held'), "s.pty.write(stdinPayload + '\\n');", 'writeSessionInput(s, stdinPayload);', 'the continue held');
  const sender = (w, src = own) => new Function('adapterRegistry', 'activeSessions', 'writeSessionInput', 'ptyQuietSince', 'reattachLocalPty', 'feedLive', 'require', `return (${src});`)(w.K.adapterRegistry, w.act, w.E.writeSessionInput, w.E.ptyQuietSince, w.E.reattachLocalPty, () => { }, (p) => (p.endsWith('input-road.js') ? w.K.IR : req(p)));
  /** a conversation at its limit whose reset is due, under the real core of the automatic continue; `words` = the turns the program was given */
  const due = async (src, K) => {
    const w = conv(K), dir = path.join(ROOT, 'resume-' + w.id), money = { held: 0, back: 0, spent: 0 }, at = Date.now() + 1000; w.words = [];
    fs.mkdirSync(dir, { recursive: true });
    reads(w, (f) => { if (f.type === 'user') w.words.push([f.message.content].flat().map((c) => (typeof c === 'string' ? c : c.text || '')).join('')); });
    const ar = AR.create({ dataDir: dir, activeSessions: w.act, serverSetting: () => null, sendToSession: sender(w, src), authorizeSpend: (id, s, i, o) => ({ ok: true, ...(o.hold ? { hold: `h${++money.held}` } : {}) }), releaseSpend: () => { money.back++; }, noteSpend: () => { money.spent++; } });
    w.s._autoResume = true; ar.armIfEnabled(w.id, w.s, at, '5h');
    w.tick = async () => { ar.tick(at + 60e3); await ar.whenSettled(); };
    w.waits = () => { const r = ar._fires.get(w.id); return ar._armed.has(w.id) && !(r && r.last); };   // the wait stands, and no try of the bounded ones is used
    w.money = () => `${money.held - money.back} held, ${money.spent} spent`;
    w.typedLines = () => (w.s._bridgeHeldInputs ? w.s._bridgeHeldInputs.lines.length : 0);
    w.flags = () => [w.s._isStreaming === true, !!w.s._machineInputAt, !!w.s._lastRequestOutAt].join();   // a turn runs, nobody typed it, a request went out
    await sleep(2);
    return w;
  };
  const older = (w) => { w.s._ptyOpenedAt -= REAL.IR.STDIN_QUIET_MS; w.s._lastPtyDataAt = Math.min(w.s._lastPtyDataAt, w.s._ptyOpenedAt - 1); };   // its bridge has been silent for the detector's whole quiet time

  const never = async (src) => { const w = await due(src), b = w.deaf(); await w.tick(); await sleep(4); return { w, at: { wrote: b.written.length + w.typedLines(), waits: w.waits(), money: w.money(), flags: w.flags(), healed: spawned.length } }; };
  const { w, at } = await never(), { w: r, at: red } = await never(held); r.done();
  ok(at.wrote === 0 && at.waits && at.money === '0 held, 0 spent' && at.flags === 'false,false,false' && at.healed === 0, 'a bridge that has not spoken: nothing written, nothing held, nothing flagged; the wait and its tries stand, no spend is noted; it is young, so nothing is opened', at);
  ok(red.wrote > 0 && !red.waits && red.money === '1 held, 1 spent' && red.flags === 'true,true,true', 'RED (held as a typed message is): the turn is noted and paid for, the wait is over, and no program has read it', red);
  setNextBridge(() => bridge({ prog: w.prog }));   // its own again: the scene after it (the red one) had left the next bridge in front of ITS program
  older(w); await w.tick(); await sleep(4); const heals = spawned.length; spawned[0]?.connect(); await sleep(2); const before = w.words.length; await w.tick(); await sleep(HEAL_MS);
  ok(heals === 1 && before === 0 && w.words.length === 1 && w.words[0].includes(AR.CONTINUE_PROMPT.cli) && !w.waits() && w.money() === '1 held, 1 spent' && spawned.length === 1, 'silent for the quiet time: opened anew, once; the next try goes through the bridge that spoke, once', { heals, words: w.words, money: w.money() }); w.done();

  const still = await due(), counts = []; still.deaf();
  for (let i = 0; i < 3; i++) { await still.tick(); await sleep(4); counts.push(spawned.length); older(still); await still.tick(); await still.tick(); await sleep(4); counts.push(spawned.length); }
  ok(counts.join() === '0,1,1,2,2,3' && still.waits() && still.money() === '0 held, 0 spent' && still.lines() === '', 'no bridge ever speaks: one heal a try at the most, none over a young bridge; the wait stands until its own end', counts); still.done();
  const speaks = async (K) => { const v = await due(own, K), b = v.deaf(); older(v); const sent = sender(v)(v.id, v.s, 'go on', null); b.connect(); await sleep(4); v.done(); return { sent, healed: spawned.length }; };
  const spoke = await speaks(REAL), early = await speaks(copyOf('healed-at-once', { [ROAD]: [['if (silent()) setImmediate(() => {', 'if (silent()) ((f) => f())(() => {']] }));
  ok(spoke.sent === false && spoke.healed === 0, 'its first bytes stood unread behind the try (a held loop): judged again behind them, nothing is opened', spoke);
  ok(early.healed === 1, 'RED (healed at once): a bridge that did connect is replaced, and the typed lines it forwarded go twice', early);

  // a conversation whose doors a move to another account holds (record 4744): asked before the road's question, which may open a bridge anew
  const HOLD = 'if (s._moveHold) return false; ', ASK = "if (!ad || s.mode !== 'chat' || !IR.takesNow(s, id, road)) return false;";
  const moving = async (src, silent) => { const v = await due(src); if (silent) { v.deaf(); older(v); } v.s._moveHold = { to: 'another', at: Date.now() }; const sent = sender(v, src)(v.id, v.s, 'go on', null); await sleep(6); const at = { sent, healed: spawned.length, words: v.words.length }; v.done(); return at; };
  const m1 = await moving(own, true), m2 = await moving(own, false), m3 = await moving(anchored(own, HOLD + ASK, ASK + ' ' + HOLD, 'the hold asked last'), true), m4 = await moving(anchored(own, HOLD, '', 'the hold not asked'), false);
  ok(m1.sent === false && m1.healed === 0 && m2.sent === false && m2.words === 0, 'a move holds its doors: refused, over a silent bridge and over one that spoke; nothing is opened under the move', { m1, m2 });
  ok(m3.sent === false && m3.healed === 1 && m4.sent === true && m4.words === 1, 'RED: the hold asked behind the road\'s question opens a bridge under the move; not asked, the turn goes into it', { m3, m4 });

  const stopped = async (src) => { const v = await due(src); v.deaf(); await v.tick(); opens(v); v.K.PR.pressStop(v.s, v.id, v.K.adapter, { person: true }); await until(() => v.lines().includes('interrupt'), 1500); await sleep(10); clearTimeout(v.s._interruptTimer); v.done(); return v.lines(); };
  const s1 = await stopped(), s2 = await stopped(held);
  ok(s1 === 'interrupt', 'then the person presses Stop and a bridge connects: the program reads no turn at all', s1);
  ok(s2 === 'user,interrupt', 'RED (held): the turn nobody typed starts in front of the Stop', s2);
  const typed = async (src) => { const v = await due(src); v.deaf(); await v.tick(); opens(v); v.type('my own words'); await until(() => v.words.includes('my own words'), 1500); await sleep(10); v.done(); return v.words; };
  const t1 = await typed(), t2 = await typed(held);
  ok(t1.join('|') === 'my own words', 'then the person types: the program reads their words alone', t1);
  ok(t2.length === 2 && t2[1] === 'my own words', 'RED (held): the continue is read out in front of them', t2);
  const ends = async (src) => { const v = await due(src), b = v.deaf(); await v.tick(); OPS.provide({ socketOwnedNow: async () => false }); refuses(v); b.end(); await until(() => v.frames.some((f) => f.type === 'exited'), 3000); OPS.provide(null); v.done(); return v.frames.find((f) => f.type === 'exited') || {}; };
  const e1 = await ends(), e2 = await ends(held);
  ok(e1.reason === 'process_gone' && !('unsent' in e1), 'the process is gone: its last frame counts no line that never reached it', e1);
  ok(e2.reason === 'process_gone' && e2.unsent === 1, 'RED (held): one line is counted, and nobody typed one', e2);

  // under the ladder, its state reached by the ladder's own attach: one that said something and never connected
  const ladder = async (src) => {
    const v = await due(src); setNextBridge(() => bridge({ prog: v.prog })); v.first.end(); await until(() => !v.s.pty, 500); const none = sender(v, src)(v.id, v.s, 'go on', null);
    await until(() => spawned.length > 0, 1000); await sleep(2); spawned[0].say({ type: 'noise' }); const state = [!!v.s._ladder, v.s.pty === spawned[0], v.E.ptyQuietSince(v.s, v.s._ptyOpenedAt)].join(); const sent = sender(v, src)(v.id, v.s, 'go on', null), wrote = spawned[0].written.length;
    opens(v); spawned[0].end(); await until(() => !!v.s.pty && !v.s._ladder, 1000); const words = v.words.length; const then = sender(v, src)(v.id, v.s, 'go on', null); v.done();
    return { state, none, sent, wrote, words, then: then && v.words.length - words };
  };
  const l1 = await ladder(own), l2 = await ladder(anchored(own, GATE, '!s.pty', 'a bridge alone'));
  ok(l1.state === 'true,true,false' && l1.none === false && l1.sent === false && l1.wrote === 0 && l1.then === 1, 'between two bridges, and into an attach of the ladder that said something and never connected: refused; it goes once one connects', l1);
  ok(l2.sent === true && l2.wrote === 1 && l2.words === 0, 'RED (a bridge alone is asked): written into that attach, said to be sent, and lost', l2);
  // a heal's replay still to run: the person's words go first
  const replay = async (K) => { const v = await due(own, K); let sent = null; v.deaf(); opens(v, () => { sent ??= sender(v)(v.id, v.s, 'go on', null); }); v.type('my own words'); await until(() => v.words.includes('my own words'), 1500); await sleep(4); v.done(); return { sent, words: v.words }; };
  const p1 = await replay(REAL), p2 = await replay(copyOf('into-the-replay', { [ROAD]: [['connected(session, road) && !replaying(session, session.pty) && !pending(session)) return true;', 'connected(session, road) && !pending(session)) return true;']] }));
  ok(p1.sent === false && p1.words.join('|') === 'my own words', 'typed lines still to go through a healed bridge: refused, they go first', p1);
  ok(p2.sent === true && p2.words[0] === 'go on', 'RED (not asked): it goes in front of the person\'s own words', p2);
  // row B-b79a: a mode the last bridge was given and nobody read: a turn begun now would run in what stood before it
  const pickFirst = async (K) => { const v = await due(own, K); setNextBridge(() => bridge({ prog: v.prog })); v.first.write = () => { }; K.PR.pressMode(v.s, v.id, K.adapter, 'plan'); v.E.reattachLocalPty(v.id, v.s, 'a test'); v.s.pty.connect(); const sent = sender(v)(v.id, v.s, 'go on', null); await until(() => v.lines().includes('plan'), 1500); await sleep(4); const then = sender(v)(v.id, v.s, 'go on', null); v.done(); return { sent, then, first: v.lines().split(',')[0] }; };
  const pf = await pickFirst(REAL), rpf = await pickFirst(copyOf('past-the-pick', { [ROAD]: [[' && !pending(session)) return true;', ') return true;']] }));
  ok(pf.sent === false && pf.then === true && /plan/.test(pf.first), 'a mode still to go through this bridge: refused, and behind it the next try goes', pf);
  ok(rpf.sent === true && rpf.first === 'user', 'RED (not asked): the turn runs in the mode that stood before', rpf);
  const live = await due(); await live.tick(); await sleep(HEAL_MS);
  ok(live.words.length === 1 && !live.waits() && live.money() === '1 held, 1 spent' && live.flags() === 'true,true,true' && spawned.length === 0, 'a bridge that spoke: written once, at once, noted and paid for', { words: live.words, money: live.money() }); live.done();
}

console.log('— ② the wiring —');
{
  const head = "(id, s, text, carried) => { try { const ad = adapterRegistry.get(s.backend), IR = require('./src/server/input-road.js'), road = { activeSessions, reattachLocalPty, ptyQuietSince }; if (s._moveHold) return false; if (!ad || s.mode !== 'chat' || !IR.takesNow(s, id, road)) return false;";
  ok(own.startsWith(head) && !/_ladder|writeSessionInput/.test(own) && ['s._isStreaming = true;', 'noteRequestSent(', "s.pty.write(stdinPayload + '\\n');"].every((x) => own.indexOf(x) > head.length), 'the continue asks the road\'s own question first, before a flag, a note or a write, and has no second copy of it', own.slice(0, 260));
}
giveConsoleBack();
report();
