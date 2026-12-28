#!/usr/bin/env node
// A STOP WHILE THE HUB STILL HOLDS A LINE THAT NO PERSON TYPED (row B-b4bf, beside test-stop-held). The compaction in front of a dispatch's brief and a hand-over of group messages go through the typing path too, and wait
// in the hub behind a picked mode as a message does. A Stop takes them back like one, but nothing of theirs goes into the person's box: whoever typed them is told, and does no more of what it had begun.
// ① a dispatch · ② a compaction owed since a hold of the spend gate · ③ the conversation ends meanwhile · ④ a hand-over of group messages · ⑤ everyone who types through that door has an entry.
// The scenes drive src/server/worker-dispatch.js and src/server/stash-handover.js over the real typing path, press road and bridge wiring of scripts/lib/bridge-world.mjs. RED CONTROLS: copies of the product with ONE
// edit. PURE of processes.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { NAMED, REPO, until, giveConsoleBack, bridge, require, read, cut, M, SS, TYPED, REAL, PICK, copyOf, inTurn, replace, replaced, settled, setNextBridge } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const WD = 'src/server/worker-dispatch.js', SH = 'src/server/stash-handover.js', CID = '0b4bf000-0000-4000-8000-000000000001', WAITS = 'waits still';
const wd = require(path.join(REPO, WD)), copy = (tag, from, to) => M.load(WD, anchored(read(WD), from, to, tag), tag);
const WAIT = 1e7, SHORT = 480;   // no bound of the product's runs out in here, so an answer that does not come is seen as that (a copy is given SHORT for it)
const answerOf = (going) => { let r = null; going.then((x) => { r = x; }, (e) => { r = { code: `threw ${e && e.message}` }; }); return async (ms = 4000) => ((await until(() => r, ms)) ? [r.ok === true, r.code || null].join() : WAITS); };
/** the dispatcher's desk over `v`'s conversation: all it does stands in `did`, in order, and what it listened for in `waits`; `gate` = the spend gate's first answers (then yes), `ends` = how the compaction ends */
const desk = (v, module, { gate = [], ends = async () => ({ ended: true, waitedMs: 1 }) } = {}) => {
  const did = [], led = new Map(), waits = []; let shift = 0; v.s.claudeSessionId = v.s.backendSessionId = CID;
  const ge = { reach: () => 'messageable', sharesGroup: () => true, get: () => null, dispatchLedger: { get: (k) => led.get(k), set: (k, p) => led.set(k, { ...led.get(k), ...p }) }, wake: async () => { did.push('woken for the brief'); return { ok: true }; },
    sendToAgent: async () => { did.push('the brief'); return { ok: true, group: { id: 'g' }, message: { id: 'rec-1', at: 1000, author: { id: 'asker' } }, woke: [] }; } };
  const mayWake = () => { did.push('a wake, reserved'); return true; }; mayWake.refund = () => did.push('…given back');
  const d = module.create({ activeSessions: v.act, getGroups: () => ge, getSendUserInput: () => v.typed.send, authorizeSpend: () => gate.shift() || { ok: true, identity: { key: 'a', name: 'A' }, hold: 'h' }, noteSpend: () => did.push('a turn, counted'), releaseSpend: () => did.push('the turn, given back'),
    waitMs: WAIT, now: () => Date.now() + shift, awaitEnd: (wid, o) => { waits.push([v.lines(), o.timeoutMs]); return ends(); } });
  return { d, did, waits, later: (ms) => { shift = ms; }, ask: () => answerOf(d.dispatch({ from: 'asker', target: { cid: CID }, text: 'the brief', mayWake })), ledger: () => [...led.values()].map((e) => [e.compactAt > 0, e.deliveredAt > 0].join()) };
};
const compacts = (v) => until(() => v.s._streamingKind === 'compacting');

console.log('① a dispatch');
const dispatched = async ({ K = REAL, module = wd, stop = false, late = 0, ms } = {}) => {
  const v = replaced(K, { runs: false }), k = desk(v, module), answer = k.ask();
  await compacts(v); const label = !!v.s._streamingLabel, early = k.did.join(); k.later(late);
  if (stop) v.stop(); const said = await answer(ms); await settled(v, 1); k.d.close(); v.done();
  return { said, label, early, did: k.did, waits: k.waits, lines: v.lines(), box: v.box(), runs: [v.s._isStreaming, v.s._streamingLabel, v.s._streamingKind], ledger: k.ledger() };
};
const di = await dispatched({ stop: true }), rdi = await dispatched({ stop: true, module: copy('the-brief-all-the-same', 'if (compaction.stopped) {', 'if (false) {') });
ok(di.said === 'false,stopped_first' && di.label && is(di.did, ['a wake, reserved', 'the turn, given back', '…given back']) && di.lines === PICK && di.box === '' && is(di.runs, [false, '', null]) && is(di.ledger, ['false,false']), 'its compaction is taken back: no brief follows, nobody is woken, what it held is given back, nothing stands in the person\'s box, and the same dispatch may be sent again', di);
ok(rdi.did.includes('the brief'), 'RED (the rest of it goes on): the brief is sent into the conversation that was just stopped', rdi.did);
const dw = await dispatched(), rdw = await dispatched({ module: copy('counted-at-once', 'if (sent.held) {', 'if (false) {') }), runsOn = await dispatched({ K: copyOf('went-and-not-told', { [TYPED]: [['told?.went?.(); begins?.();', 'begins?.();']] }), ms: SHORT });
ok(dw.said === 'true,' && dw.early === 'a wake, reserved' && is(dw.did, ['a wake, reserved', 'a turn, counted', 'the brief']) && dw.lines === `${PICK},user` && is(dw.waits.map((w) => w[0]), [dw.lines]), 'with no Stop it goes behind the pick; as it went its turn is counted, and its end is listened for from there', dw);
ok(rdw.early.startsWith('a wake, reserved,a turn, counted'), 'RED (counted as it is typed): a turn is counted that a Stop may still take back', rdw.early);
ok(runsOn.said === WAITS && is(runsOn.did, ['a wake, reserved']) && runsOn.lines === `${PICK},user`, 'RED (it goes and nobody is told): the dispatch waits for a compaction that ran, and its turn is counted by nobody', runsOn);
const lt = await dispatched({ late: WAIT - 5000 }), rlt = await dispatched({ late: WAIT - 5000, module: copy('a-bound-for-each-wait', 'Math.max(1, waitMs - (now() - t0))', 'waitMs') });
ok(lt.said === 'true,' && lt.waits.length === 1 && lt.waits[0][1] > 0 && lt.waits[0][1] <= 5000, 'a compaction that went late: both waits stand under one bound', lt.waits);
ok(rlt.waits.length === 1 && rlt.waits[0][1] === WAIT, 'RED (each wait has the whole bound): the answer comes when nobody waits for it any more', rlt.waits);
{ // …one that was written into a connection that said nothing is counted there; replaced before it read a word, the line waits again, and the Stop takes it back. The count stays: it may have been read
  const v = inTurn(REAL, { draws: true }); v.s._isStreaming = false; v.on(bridge({ prog: v.prog, slow: true }));
  const k = desk(v, wd, { ends: () => new Promise(() => { }) }), answer = k.ask(); await compacts(v); const early = k.did.join();
  setNextBridge(() => { const b = bridge({ prog: v.prog }); queueMicrotask(() => { v.stop(); b.connect(); }); return b; });
  const said = await answer(); await settled(v, 0); k.d.close(); v.done();
  ok(early === 'a wake, reserved,a turn, counted' && said === 'false,stopped_first' && is(k.did, ['a wake, reserved', 'a turn, counted', '…given back']) && v.lines() === '' && is(k.ledger(), ['false,false']), 'a compaction taken back after it was counted: no brief, nobody is woken, and the count stays', { early, said, did: k.did, lines: v.lines() });
}
{ // …and the asking agent reads it as what it is: refused for now, not a fault of its request
  const groupAnswer = new Function('heldReach', 'readingBeside', 'msgRefusalAnswer', `${cut(read('src/agent-routes.js'), 'const groupAnswer = (res, r) => {', '\n};')}\n}; return groupAnswer;`)(() => false, () => '', (r, code) => code);
  const says = (r) => { const out = []; groupAnswer({ status: (n) => ({ json: (x) => out.push(n, x) }), json: () => out.push(200) }, r); return out.join(' '); };
  ok(says({ ok: false, code: 'stopped_first' }) === '409 stopped_first' && says({ ok: false, code: 'another' }) === '400 another', 'its answer over the wire: 409 stopped_first', says({ ok: false, code: 'stopped_first' }));
}

console.log('② a compaction owed since a hold');
const owed = async (module) => {
  const v = inTurn(REAL, { draws: true }); v.s._isStreaming = false;
  const k = desk(v, module, { gate: [{ ok: false, why: 'ledger-unreadable' }] }), said = await k.ask()(), first = k.did.splice(0);
  replace(v); require(path.join(REPO, 'src/server/spend-guard.js')).noteGateFree(['ledger-unreadable']); await compacts(v); const early = k.did.join();
  v.stop(); await settled(v, 1); k.d.close(); v.done(); return { said, first, early, did: k.did, lines: v.lines(), box: v.box() };
};
const ow = await owed(wd), row = await owed(copy('woken-all-the-same', 'compaction && compaction.sent !== false) woke = await wakeFor()', 'compaction) woke = await wakeFor()'));
ok(ow.said === 'true,' && is(ow.first, ['a wake, reserved', '…given back', 'the brief']) && ow.early === 'a wake, reserved' && is(ow.did, ['a wake, reserved', 'the turn, given back', '…given back']) && ow.lines === PICK && ow.box === '', 'its brief went before it; taken back at the lift, nobody is woken for that brief, and what it held is given back', ow);
ok(row.did.includes('woken for the brief'), 'RED (the rest of it goes on): the conversation that was just stopped is woken', row.did);

console.log('③ the conversation ends meanwhile');
const exits = (v) => { fs.rmSync(v.sock, { force: true }); v.s.pty.end({ exitCode: 0 }); };   // its process is gone, and its socket with it
const ended = async (K, { silent = false, end = exits, ms } = {}) => {
  const v = silent ? inTurn(K, { draws: true }) : replaced(K, { runs: false }); if (silent) { v.s._isStreaming = false; v.deaf(); K.PR.pressMode(v.s, v.id, K.adapter, 'acceptEdits'); }
  const k = desk(v, wd), answer = k.ask(); await compacts(v); end(v); const said = await answer(ms); k.d.close(); v.done(); return { said, did: k.did, lines: v.lines() };
};
const HEARS = '    inputRoad.heldEnds(session);   // row B-b4bf: what still waits here never went, and its asker hears it now\n', CLEARS = '    // Real teardown: clean up subagent file watchers and normalizers\n';
const en = await ended(REAL), ren = await ended(copyOf('gone-and-not-told', { [SS]: [[HEARS, '']] }), { ms: SHORT });
ok(en.said === 'true,' && is(en.did, ['a wake, reserved', 'the turn, given back', 'the brief']) && en.lines === '', 'its compaction never went: the dispatch hears it at once, no turn is counted, and the brief waits in the group, as for any conversation that is not live', en);
ok(ren.said === WAITS, 'RED (its end is told to nobody): the dispatch waits until its bound', ren);
// …behind a pick that waits for a silent connection's first word: with the end that pick is given up, and nothing is left in front of the line
const es = await ended(REAL, { silent: true }), res = await ended(copyOf('told-behind-it', { [SS]: [[HEARS, ''], [CLEARS, HEARS + CLEARS]] }), { silent: true });
ok(es.said === 'true,' && is(es.did, en.did), '…the same: it is told in front of that', es);
ok(res.did.includes('a turn, counted'), 'RED (told behind it): the line goes into a connection that is over, and a turn is counted that nobody ran', res.did);
// …by a person's Terminate, whose own teardown stands in src/ws-handler.js
const KILL = cut(read('src/ws-handler.js'), '      if (session.subagentWatchers) {\n', '      // what the session held goes with it'), LETS = "require('./server/input-road.js').heldEnds(session);", terminate = (text) => (v) => { v.s._ending = true; v.s.pty.end({ exitCode: 0 }); new Function('session', 'require', text)(v.s, () => v.K.IR); };   // (marked first, as there: its connection's own exit then ends nothing)
const et = await ended(REAL, { end: terminate(KILL) }), ret = await ended(REAL, { end: terminate(anchored(KILL, LETS, '', 'terminated-and-not-told')), ms: SHORT });
ok(et.said === 'true,' && is(et.did, en.did), 'a person terminates it: the dispatch hears it as well', et);
ok(ret.said === WAITS, 'RED (that end is told to nobody): it waits until its bound', ret);
const alone = (K) => { const v = replaced(K, { runs: false }); v.type('go on'); const ran = v.s._isStreaming; terminate(KILL)(v); v.done(); return [ran, v.s._isStreaming, v.s._turnStartedAt, v.begun()].join(); };
const al = alone(REAL), ral = alone(copyOf('ended-as-running', { [TYPED]: [['if (held && !gone) idleWithout(session, [this]);', '']] }));
ok(al === 'true,false,,0', 'a message that waited alone: no turn ran as it ended, for whoever asks that of a conversation that is gone (a reset mark\'s one try)', al);
ok(/^true,true,\d+,0$/.test(ral), 'RED (its state stays): it ended in a turn that nobody ran', ral);
/** …that word is for a line that no connection took: of one that was read, nothing is kept once the connection has spoken */
const kept = async (K, speaks) => {
  const v = inTurn(K, { draws: true }), n = []; v.on(bridge({ prog: v.prog, slow: true })); v.typed.send(v.id, '/compact', { origin: 'dispatch', told: { ended: () => n.push('ended') } });
  if (speaks) v.s.pty.connect(); fs.rmSync(v.sock, { force: true }); v.s.pty.end({ exitCode: 0 }); v.done(); return [v.lines(), ...n].filter(Boolean).join();
};
const ke = [await kept(REAL, true), await kept(REAL, false)], rke = await kept(copyOf('kept-for-good', { [SS]: [['if (session.pty === ptyProcess && !session._bridgeHeldInputs?.replaying) typedOf.delete(session);', '']] }), true);
ok(is(ke, ['user', 'ended']), 'a line that was read is not called one that never went; one written into a connection that never spoke is', ke);
ok(rke === 'user,ended', 'RED (it is kept until the next line): a compaction that ran is told as one that never went', rke);

console.log('④ a hand-over of group messages');
const { pressOf } = require(path.join(REPO, 'src/write-origin.js'));
const handedOver = async (K, stop, ms) => {
  const v = replaced(K, { sidecar: { ...NAMED, caps: { ...NAMED.caps, inputQueue: true, queueVerbs: ['remove', 'steer'] } } }), did = []; Object.assign(v.s, { _turnLive: true, claudeSessionId: CID, backendSessionId: CID });
  const ge = { reportsForTurn: (_c, o) => (o.news ? { text: 'the deploy is blocked', marks: [{ cards: [1] }] } : { text: '', marks: [] }), commitReports: async (_c, _m, o) => did.push(o && o.into ? 'taken as read' : 'taken as read, and not that it went into a turn that ran'), reportsNotSent: () => did.push('wait again') };
  const h = require(path.join(REPO, SH)).create({ activeSessions: v.act, getGroups: () => ge, getSendUserInput: () => v.typed.send, getSpendGuard: () => ({ authorize: () => ({ ok: true }) }), groupHandedWaitMs: WAIT, log: { log() { }, warn: (x) => did.push(x) } });
  const answer = answerOf(h.handOverGroups(v.id, { pressed: pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }) })), held = v.lines(), waits = !!v.s._groupHandover;
  if (stop) v.stop(); else { await settled(v, 2); v.s._groupHandover?.said('handed'); }
  const said = await answer(ms); await settled(v, 2); h.close(); v.done(); return { held, waits, said, did, lines: v.lines(), words: v.words.length, box: v.box(), after: !!v.s._groupHandover };
};
const ho = await handedOver(REAL, true), hg = await handedOver(REAL, false), rho = await handedOver(copyOf('back-and-not-told', { [TYPED]: [['o.told?.back?.();', '']] }), true, SHORT);
ok(ho.held === '' && ho.waits && ho.said === 'false,stopping' && is(ho.did, ['wait again']) && ho.lines === `interrupt,${PICK}` && ho.words === 0 && ho.box === '' && !ho.after, 'taken back: the press is answered at once, the messages wait for the next turn as before it, and nothing of them stands in the person\'s box', ho);
ok(hg.said === 'true,' && is(hg.did, ['taken as read']) && hg.lines === `${PICK},user` && hg.words === 1, 'with no Stop they go behind the pick, into the turn that runs', hg);
ok(rho.said === WAITS && is(rho.did, []) && rho.after, 'RED (whoever typed it is not told): the press waits for a word that cannot come, and the messages stand as sent', rho);

console.log('⑤ who types through that door');
{
  const files = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('lib' + path.sep)).map((f) => path.join('src', f))];   // the page's own files (src/lib) hold no such door
  /** the origins a text's calls of that door name; one that names none is `ws` (its default), one that names it by anything but a word is unread */
  const origins = (text) => [...text.matchAll(/\bsendUserInput\((?!\))/g)].map((m) => { let j = m.index + m[0].length; for (let d = 1; d && j < text.length; j++) d += text[j] === '(' ? 1 : text[j] === ')' ? -1 : 0; const call = text.slice(m.index, j); return (/\borigin: '([\w-]+)'/.exec(call) || [])[1] || (call.includes('origin') ? 'unread' : 'ws'); });
  const seen = new Set(files.flatMap((f) => origins(read(f)))), listed = Object.keys(REAL.UI.ASKERS);
  ok(is([...seen].sort(), [...listed].sort()), 'each asker has an entry that says what it does with a line that is given back, and each entry an asker', { seen: [...seen], listed });
  ok(!listed.includes(origins("const r = sendUserInput(sid, text, { msgId: 'x', origin: 'new-door' });")[0]), 'RED (a planted asker): it has none');
  ok(is(listed.filter((o) => REAL.UI.ASKERS[o] !== 'box'), ['dispatch', 'group-handover']), 'every asker but two is a person: the words go back into the box');
}
giveConsoleBack();
report();
