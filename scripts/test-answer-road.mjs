#!/usr/bin/env node
// AN ANSWER GOES BY THE TYPED MESSAGE'S ROAD (row B-54e3's follow, 主开发 r15349). Until this unit an Allow or a Deny was written bare: into a
// bridge that forwards nothing it was lost, while its card said «allowed» and the program waited on. Every scene drives the REAL parts — the
// bridge wiring, the healer and the ladder of src/server/session-stdout.js, the claude stream reader, the normalizer, src/server/helper-asks.js,
// src/server/bypass-auto-allow.js, src/server/press-road.js — over bridges the suite drives itself and a program that
// reads what a bridge forwards.
//   ① a bridge that spoke: written at the press, the card settles then, one heal when it stays silent and nothing written twice
//   ② one that never spoke: nothing written, nothing settled, a second Allow refused and a Deny put in its place (主开发 r15374); the detector heals, the next bridge takes it ONCE; two that wait: one heal between them;
//      another conversation begun under the same id is not healed for it
//   ③ it connects late by itself: the answer goes at its first bytes, no heal; a bridge that speaks without the attach's preamble takes it too
//   ④ judged again before it goes: its question withdrawn, its id begun again for another call ⇒ nothing written, said; an Allow of the plan is the
//      person's word on it once it went, never one that was taken off or lost; a Deny in its place says No, the hub's own deny says nothing (r15727, r15748);
//      a card's accepted switch the same, and WHICH ACT CAME FIRST: a mode pressed before that answer and confirmed after it takes neither away (r15807)
//   ⑤ no bridge at all: after one heal it is given up — every window told, the card drawn again, answered again, the old answer never sent;
//      THE PAGE'S HALF: its card flipped at the press, its own edit handler (src/lib/chat-view.js) brings the buttons back
//   ⑥ the re-attach ladder: an answer given while it runs goes at its connect; the ladder stopped ⇒ given up, and a later press refused by name
//   ⑦ the process ends: said as an ended conversation
//   ⑧ a helper's question answered from its own window: both windows told, its row counted as drawn again; its window is told behind a rebuild too
//   ⑨ the hub's own allow under bypass, read in a restore's catch-up: it goes at the connect and is written down then; taken back ⇒ neither;
//      pressed meanwhile on the card a rebuild drew: a second Allow is refused, a Deny takes its place. One answer goes
//   ⑩ A PRESS THAT LEAVES BYPASS counts at the press: with a deaf bridge the next question is asked; refused, or never delivered, ⇒ badge and allow come back together
//   ⑪ THE TAKEOVER'S OWN DENY (src/server/browser-handback.js): its card is marked «browser paused» when it went, never while it waits or once lost
//   ⑫ the wiring: the hub hands the road and the windows in; one detector; the words in zh and ja
// RED CONTROLS: copies of the product with ONE edit; the leg each holds must read otherwise there.
// PURE of processes: node-pty's spawn is the suite's own (a bridge it drives); every wait of 500 ms or more runs fifty times faster.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, require, read, realTimeout, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, ROAD, DOOR, BYPASS, STREAM, PRESS, N, H, REAL, M, copyOf, world, CMD, callOf, askOf, cancelOf, deafAfterAsk } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const { adapterRegistry } = REAL;

console.log('— ① a bridge that spoke: written at the press, as before; a silence heals it once and writes nothing again —');
{
  const w = world(); w.ask(w.first, 'R1', 'T1');
  await sleep(2);   // the question's last byte and the press fall in two milliseconds, as they do for a person: a byte in the press's own counts as one after it
  const waits = w.waits().join(), r = w.press('R1');
  ok(waits === 'R1' && r.ok === true && r.held === undefined && w.prog.got.length === 1 && w.prog.stale.length === 0, 'the answer is on the program\'s stdin when the press returns, nothing held', { waits, r, got: w.prog.got.length });
  ok(w.card('T1').permission.resolved === 'allowed' && w.waits().length === 0 && w.kept() === 1, 'the card, the waiting list and the record settle with it', { p: w.card('T1').permission.resolved, kept: w.kept() });
  ok(await until(() => spawned.length === 1), 'no ack and no byte for the detector\'s time ⇒ the ONE healer re-attaches (until this unit an answer had no detector)', spawned.length);
  spawned[0].connect(); await sleep(HEAL_MS);
  ok(w.prog.got.length === 1 && spawned.length === 1 && w.told().length === 0, 'the healed bridge is handed nothing again: what a connected client was given is read after it dies', { got: w.prog.got.length, spawned: spawned.length });
  w.done();
  const a = world(); a.ask(a.first, 'R1', 'T1'); a.press('R1'); a.first.say({ type: '_stdin_ack' }); await sleep(HEAL_MS);
  ok(spawned.length === 0 && a.s._stdinAckReceived === true, 'an ack inside that time ⇒ no heal');
  a.done();
}

console.log('— ② a bridge that never spoke is handed nothing: the answer waits, the detector heals, the next bridge takes it once —');
const silentScene = async (K, { b, road } = {}) => {
  const w = world(K, { road }), deaf = deafAfterAsk(w, 'R1', 'T1', b ? b(w) : undefined);
  const r = w.press('R1');
  const at = { held: r.held === true, card: w.card('T1').permission.resolved || 'open', waits: w.waits().join(), kept: w.kept(), deaf: deaf.written.length, got: w.prog.got.length };
  const second = w.press('R1');
  const healed = await until(() => spawned.length > 0, 1500);
  if (healed) spawned[0].connect();
  await until(() => w.prog.got.length > 0, 300); await sleep(HEAL_MS);
  const end = { heals: spawned.length, got: w.prog.got.map((f) => f.response.response.behavior).join(), stale: w.prog.stale.length, card: w.card('T1').permission.resolved || 'open', kept: w.kept(), told: w.told().length };
  w.done();
  return { at, second: [second.ok, second.code, second.words], end };
};
{
  const x = await silentScene(REAL);
  ok(x.at.held && x.at.deaf === 0 && x.at.got === 0, 'at the press nothing is written into it', x.at);
  ok(x.at.card === 'open' && x.at.waits === 'R1' && x.at.kept === 0, 'nothing settles at the press: the card, the waiting list (so its For-you item) and the record stand as the question left them', x.at);
  ok(x.second[0] === false && x.second[1] === 'permission-settled' && x.second[2] === H.answerRefusalWords('allowed'), 'a second press, another window\'s Allow, is refused: «Already answered — allowed»', x.second);
  ok(x.end.heals === 1 && x.end.got === 'allow' && x.end.stale === 0 && x.end.card === 'allowed' && x.end.kept === 1 && x.end.told === 0, 'one heal; the bridge that connects takes the answer ONCE; the card and the record settle then', x.end);
  const bare = await silentScene(REAL, { road: false });
  ok(bare.at.card === 'allowed' && bare.at.deaf === 1 && bare.end.got === '' && bare.end.heals === 0, 'RED (the release: a bare write): the card says allowed at once and the program never hears it', bare);
  // 主开发 r15349 (3): THE PROGRAM THAT WOULD READ BOTH — a link dead one way (it forwards, and is never heard)
  const leak = (w) => bridge({ prog: w.prog, leaks: true }), one = await silentScene(REAL, { b: leak });
  ok(one.end.got === 'allow' && one.end.stale === 0, 'a link that forwards and is never heard: the program reads ONE answer — the hub never sends an id twice, so no «unknown request» notice comes of its own doing', one.end);
  const both = await silentScene(copyOf('typed-hold', { [ROAD]: [["  wait(session, { line, id: id == null", "  session.pty?.write(line + '\\n'); wait(session, { line, id: id == null"]] }), { b: leak });
  ok(both.end.got === 'allow,allow' && both.end.stale === 1, 'RED (an answer held as a typed message is, written now AND at the heal): the program reads it twice and calls the second unknown', both.end);
  // 主开发 r15374 (e): their watches ripen in one turn, each with the dead bridge it began with
  const pair = async (K) => {
    const w = world(K); deafAfterAsk(w); w.prog.asks.add('R2'); N.feedLive(w.s, callOf('T2')); N.feedLive(w.s, askOf('R2', 'T2'));
    w.press('R1'); w.press('R2', false);
    await until(() => spawned.length > 0, 1500); await until(() => spawned.length > 1, K === REAL ? 8 : 500);
    const heals = spawned.length; spawned.at(-1).connect(); await sleep(HEAL_MS); w.done();
    return { heals, after: spawned.length, got: w.prog.got.map((f) => f.response.request_id + ' ' + f.response.response.behavior).join() };
  };
  const p = await pair(REAL);
  ok(p.heals === 1 && p.after === 1 && p.got === 'R1 allow,R2 deny', 'two answers wait on one dead bridge: ONE heal, and it takes both', p);
  const rp = await pair(copyOf('heals-anew', { [ROAD]: [['      if (session.pty && session.pty !== bridge) { a.healed = true; look(); return; }', '      ']] }));
  ok(rp.heals === 2, 'RED (each heals by itself): the second kills the bridge the first has just opened and opens another', rp);
  // 主开发 r15374: A DENY OVER AN ALLOW THAT HAS NOT GONE takes its place — nothing was given yet; the other way round the first press wins
  const turned = (K, first) => { const w = world(K), late = deafAfterAsk(w), a = w.press('R1', first), b = w.press('R1', !first); late.connect(); const x = { a: a.ok, b: [b.ok, b.words], got: w.prog.got.map((f) => f.response.response.behavior).join(), stale: w.prog.stale.length, card: w.card('T1').permission.resolved || 'open', told: w.told().length }; w.done(); return x; };
  const no = turned(REAL, true), yes = turned(REAL, false);
  ok(no.a && no.b[0] === true && no.got === 'deny' && no.stale === 0 && no.card === 'denied' && no.told === 0, 'an Allow waits, then a Deny: the program reads the Deny alone, and the card says denied', no);
  ok(yes.a && yes.b[0] === false && yes.b[1] === H.answerRefusalWords('denied') && yes.got === 'deny' && yes.card === 'denied', 'a Deny waits, then an Allow: refused, the first press wins', yes);
  const stuck = turned(copyOf('an-allow-stands', { [DOOR]: [["  if (target && !data.approved) takeBack(target.session, 'replaced', data.requestId);", '  ']] }), true);
  ok(stuck.b[0] === false && stuck.got === 'allow', 'RED (a Deny does not take its place): the person\'s No is refused and the call runs', stuck);
  // (f): the conversation ended and another was begun under its id
  const taken = async (K) => { const w = world(K); deafAfterAsk(w); w.press('R1'); w.act.set(w.id, { ...w.s, pty: w.first }); await until(() => spawned.length > 0, K === REAL ? HEAL_MS : 1500); w.done(); return spawned.length; };
  const mine = await taken(REAL), rt = await taken(copyOf('by-its-id', { [ROAD]: [['const silent = () => activeSessions.get(sessionId) === session', 'const silent = () => activeSessions.has(sessionId)']] }));
  ok(mine === 0 && rt === 1, 'another conversation under the same id is not healed for an answer the old one owed; RED (asked by the id alone): it is', { mine, rt });
}

console.log('— ③ the bridge connects by itself: the answer goes at its first bytes —');
{
  const w = world(), late = deafAfterAsk(w);
  w.press('R1'); late.connect();
  ok(w.prog.got.length === 1 && w.card('T1').permission.resolved === 'allowed', 'at the first bytes, in that turn', w.prog.got.length);
  late.say({ type: '_stdin_ack' }); await sleep(HEAL_MS);
  ok(spawned.length === 0 && w.told().length === 0, 'its watch ends with it: no heal, nothing said', spawned.length);
  w.done();
  const b = world(), other = deafAfterAsk(b);
  b.press('R1'); other.connect('a banner first\r\n');
  const atOnce = b.prog.got.length, came = await until(() => b.prog.got.length === 1, 1000);
  ok(atOnce === 0 && came && b.card('T1').permission.resolved === 'allowed', 'first bytes that are not the attach\'s: it waits half a second (a refused attach ends within that) and goes', { atOnce, came });
  b.done();
  const c = world(), two = deafAfterAsk(c, 'R1', 'T1'); c.prog.asks.add('R2'); N.feedLive(c.s, callOf('T2')); N.feedLive(c.s, askOf('R2', 'T2'));
  c.press('R1'); c.press('R2', false); two.connect();
  ok(c.prog.got.map((f) => f.response.request_id + ' ' + f.response.response.behavior).join() === 'R1 allow,R2 deny' && c.waits().length === 0, 'two answers wait: both go, in the order given', c.prog.got.map((f) => f.response.request_id));
  c.done();
}

console.log('— ④ judged again before it goes —');
const againScene = (K, meanwhile) => { const w = world(K), late = deafAfterAsk(w); w.press('R1'); meanwhile(w); late.connect(); const x = { got: w.prog.got.length, card: w.card('T1').permission.resolved || 'open', told: w.told(), words: w.frames.filter((f) => f.type === 'error').map((f) => f.message), w }; w.done(); return x; };
{
  const withdrawn = (w) => N.feedLive(w.s, cancelOf('R1'));
  const x = againScene(REAL, withdrawn);
  ok(x.got === 0 && x.card === 'cancelled' && x.told.length === 1 && x.told[0][0] === 'permission-settled' && x.words[0] === H.answerRefusalWords('cancelled'), 'its question was withdrawn meanwhile: nothing written, the card keeps its end, every window is told as a late press is', { got: x.got, card: x.card, told: x.told, words: x.words });
  const again = (w) => { w.prog.asks.add('R1'); N.feedLive(w.s, callOf('T9')); N.feedLive(w.s, askOf('R1', 'T9')); };
  const y = againScene(REAL, again);
  ok(y.got === 0 && !y.w.card('T9').permission.resolved && y.words[0] === H.answerRefusalWords('unknown'), 'its id asks about another call now: the old answer is not that one\'s — nothing written, the new question stands open', { got: y.got, words: y.words });
  y.w.act.set(y.w.id, y.w.s); const mine = y.w.press('R1', false); y.w.done();
  ok(mine.ok === true && y.w.prog.got.length === 1 && y.w.prog.got[0].response.response.behavior === 'deny', '…and that one is answered on its own', mine);
  const blind = copyOf('not-judged-again', { [ROAD]: [['if (a.still && !a.still()) { tell(a.gone); continue; }', '']] });
  const rx = againScene(blind, withdrawn), ry = againScene(blind, again);
  ok(rx.got === 1 && ry.got === 1, 'RED (not judged again): the withdrawn question is answered, and the old Allow runs the other call', { withdrawn: rx.got, again: ry.got });
  // `_planAllowed` (主开发 r15159): the mode the CLI goes on in may take a saved «plan»'s place only after the person allowed that plan. `was` = what an
  // earlier plan of this run left there; `by` = who answers (the hub's own deny is nobody's press) → was it held, the note at the press, written, the note
  const PLAN = { plan: 'first this, then that' }, noted = (w) => String(w.s._planAllowed > 0 ? true : w.s._planAllowed);   // (a Yes is noted as when it was given)
  const planOf = (K, { was, by = (w) => w.press('R1') } = {}) => {
    const w = world(K, { mode: 'plan' }); w.prog.asks.add('R1'); w.first.say(callOf('T1', 'ExitPlanMode', PLAN), askOf('R1', 'T1', { tool_name: 'ExitPlanMode', input: PLAN })); w.s._planAllowed = was;
    w.late = w.on(bridge({ prog: w.prog })); const r = by(w); w.at = `${r.held === true} ${noted(w)}`; return w;
  };
  const plan = (K, meanwhile, how) => { const w = planOf(K, how); meanwhile(w); w.late.connect(); const x = `${w.at} ${w.prog.got.map((f) => f.response.response.behavior).join() || '-'} ${noted(w)}`; w.done(); return x; };
  const given = async (K) => { const w = planOf(K); await until(() => w.told().length > 0, 2500); const x = `${w.at} ${w.told().map((t) => t[0]).join()} ${noted(w)}`; w.done(); return x; };   // no bridge ever connects
  const stop = (K) => (w) => K.PR.pressStop(w.s, w.id, K.adapter, { person: true }), no = (w) => w.press('R1', false), hub = (K) => ({ was: true, by: (w) => K.HA.answerFrame({ sessionId: w.id, requestId: 'R1', approved: false, denyMessage: 'not now' }, { activeSessions: w.act, adapterRegistry: K.adapterRegistry, feedLive: N.feedLive }, { serverDeny: true }) });
  const ASKED = 'const ownPlan = !serverDeny && ownPlanAsk(target.session, data.requestId);', WENT = 'if (ownPlan) target.session._planAllowed = shaped.data.approved === true ? at : false;';
  const atPress = copyOf('the-plan-at-the-press', { [DOOR]: [[ASKED, 'const ownPlan = false; if (ownPlanAsk(target.session, data.requestId)) target.session._planAllowed = data.approved === true;']] });
  const goes = plan(REAL, () => { }), off = plan(REAL, stop(REAL)), back = plan(REAL, withdrawn), rp = plan(atPress, stop(atPress));
  ok(goes === 'true undefined allow true' && off === 'true undefined - undefined' && back === off, 'the plan\'s Allow waits: it is the person\'s word when it went; taken off by a Stop, or its question withdrawn, it is none', { goes, off, back });
  ok(rp === 'true true - true', 'RED (noted at the press): the plan was never allowed, and the next mode the CLI moves to takes the saved «plan»\'s place', rp);
  const turn = plan(REAL, no, { was: true }), only = copyOf('an-allow-alone-is-noted', { [DOOR]: [[WENT, 'if (ownPlan && shaped.data.approved === true) target.session._planAllowed = true;']] }), rt = plan(only, no, { was: true });
  ok(turn === 'true true deny false' && rt === 'true true deny true', 'a Deny that takes the waiting Allow\'s place, after an earlier plan was allowed: the note says No; RED (an Allow alone is noted): the earlier Yes stands for this plan', { turn, rt });
  const own = plan(REAL, () => { }, hub(REAL)), any = copyOf('the-hubs-deny-too', { [DOOR]: [[ASKED, 'const ownPlan = ownPlanAsk(target.session, data.requestId);']] }), ra = plan(any, () => { }, hub(any));
  ok(own === 'true true deny true' && ra === 'true true deny false', 'the hub\'s own deny is no word of the person: the note stands as it was; RED (it counts): it takes the person\'s Yes away', { own, ra });
  const [lost, rl] = await Promise.all([given(REAL), given(atPress)]);
  ok(lost === 'true undefined permission-undelivered undefined' && rl === 'true true permission-undelivered true', 'no bridge ever takes it: said, and nothing is noted; RED (noted at the press): a Yes that never went stands', { lost, rl });
  // …and the switch of the mode a card carries, by the same rule (`_modeAccepted`, 主开发 r15793): the mode it names, noted when that answer went
  const SWITCH = { permission_suggestions: [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] }, to = (w) => w.s._modeAccepted?.mode || 'none';
  const cardOf = (K, yes = true) => { const w = world(K); w.prog.asks.add('R1'); w.first.say(callOf('T1'), askOf('R1', 'T1', SWITCH)); w.late = w.on(bridge({ prog: w.prog })); const r = w.press('R1', yes, { always: yes }); w.at = `${r.held === true} ${to(w)}`; return w; };
  const switched = (K, meanwhile = () => { }, yes = true) => { const w = cardOf(K, yes); meanwhile(w); w.late.connect(); const x = `${w.at} ${w.prog.got.map((f) => f.response.response.behavior).join() || '-'} ${to(w)}`; w.done(); return x; };
  const never = async (K) => { const w = cardOf(K); await until(() => w.told().length > 0, 2500); const x = `${w.at} ${w.told().map((t) => t[0]).join()} ${to(w)}`; w.done(); return x; };
  const early = copyOf('the-switch-at-the-press', { [DOOR]: [['const turnsTo = serverDeny ? null : switchOn(shaped.data), at = Date.now();', 'const turnsTo = null, at = Date.now(); if (!serverDeny && switchOn(shaped.data)) target.session._modeAccepted = { mode: switchOn(shaped.data), at };']] });
  const s1 = switched(REAL), s2 = switched(REAL, stop(REAL)), s3 = switched(REAL, () => { }, false), s4 = switched(early, stop(early)), s5 = await never(REAL);
  ok(s1 === 'true none allow acceptEdits' && s2 === 'true none - none' && s3 === 'true none deny none' && s5 === 'true none permission-undelivered none', 'a card whose accepted update switches the mode, its answer waiting: the switch is noted when it went; taken off by a Stop, denied, or never taken by a bridge, none is', { s1, s2, s3, s5 });
  ok(s4 === 'true acceptEdits - acceptEdits', 'RED (noted at the press): a switch the program never heard of stands as the person\'s', s4);
  // …and a mode picked before it that waits behind a long message is the older act (src/server/user-input.js `behind`, row B-b79a): what it asks
  const since = (K) => { const before = K.IR.nthAct(), w = cardOf(K), at = K.IR.switchedSince(w.s, before); w.late.connect(); const x = `${at} ${K.IR.switchedSince(w.s, before)} ${K.IR.switchedSince(w.s, K.IR.nthAct())}`; w.done(); return x; };
  const s6 = since(REAL), s6R = since(copyOf('the-switch-not-told', { [DOOR]: [['if (turnsTo) modeSwitched(target.session, nth, turnsTo);', '']] }));
  ok(s6 === 'null acceptEdits null' && s6R === 'null null null', 'the switch is told to the road once that answer went, with its place among the person\'s acts; RED (not told)', { s6, s6R });
  // WHICH ACT CAME FIRST (主开发 r15807): a note gives way to a mode pressed AFTER that answer, never to one pressed before it and confirmed late. A scene =
  // the person's acts and the program's words, in order → the run's mode at its end · what the windows were told; `order` = what the program read
  let order = '';
  const acts = async (K, start, ...steps) => {
    const w = world(K, { mode: start, acks: 'named' }), all = steps.map((x, i) => ({ what: x.split(' ')[0], m: x.split(' ')[1], rid: `R${i}`, t: `T${i}` })); let asked = null;
    for (const a of all) if (a.what === 'card' || a.what === 'plan') { w.prog.asks.add(a.rid); if (a.what === 'plan') w.first.say(callOf(a.t, 'ExitPlanMode', PLAN), askOf(a.rid, a.t, { tool_name: 'ExitPlanMode', input: PLAN })); else w.first.say(callOf(a.t), askOf(a.rid, a.t, { permission_suggestions: [{ type: 'setMode', mode: a.m, destination: 'session' }] })); }
    const answers = (good) => w.s.pty.say({ type: 'control_response', response: good ? { subtype: 'success', request_id: asked, response: {} } : { subtype: 'error', request_id: asked, error: 'refused' } });
    const DO = { card: (a) => w.press(a.rid, true, { always: true }), plan: (a) => w.press(a.rid), press: (a) => { K.PR.pressMode(w.s, w.id, K.adapter, a.m); asked = [...w.s._pendingModeReqs.keys()].at(-1); }, yes: () => answers(true), no: () => answers(false),
      says: (a) => w.s.pty.say({ type: 'system', subtype: 'status', status: null, permissionMode: a.m }), deaf: () => { w.on(bridge({ prog: w.prog })); }, connect: () => w.s.pty.connect(), lost: async () => { await until(() => w.frames.some((f) => f.undelivered), 2500); w.s.pty.connect(); } };
    for (const a of all) { await DO[a.what](a); await sleep(2); }   // (two acts of a person never fall in one millisecond)
    const x = `${w.s._permissionMode} · ${w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => `${f.ok} ${f.mode}`).join(', ') || 'no word'}`; order = w.prog.lines.join(); w.done(); return x;
  };
  const CARD = 'if (!(session._modeAccepted?.at >= pend.ts)) session._modeAccepted = null;', YES = 'if (!(session._planAllowed >= pend.ts)) session._planAllowed = false;', edits = (tag, file, ...e) => copyOf(tag, { [file]: e });
  const LATE = ['press default', 'card acceptEdits', 'yes', 'says acceptEdits'], WAITS = ['deaf', 'press default', 'card acceptEdits', 'connect', 'yes', 'says acceptEdits'], PLANNED = ['press default', 'plan', 'yes', 'says acceptEdits'], BOTH = 'acceptEdits · true default, true acceptEdits';
  const f1 = await acts(REAL, 'default', ...LATE), f2 = await acts(REAL, 'default', ...WAITS), inOrder = order, f3 = await acts(REAL, 'plan', ...PLANNED);
  ok(f1 === BOTH && f2 === BOTH && f3 === BOTH && inOrder === 'set_permission_mode default,answer allow', 'a mode pressed, then a card\'s switch accepted (or the plan allowed), then the press is confirmed — also where both wait for one bridge: the program\'s word of the later act is the run\'s mode, and every window hears it', { f1, f2, f3, inOrder });
  const wipes = edits('every-confirmed-press-wipes', STREAM, [CARD, 'session._modeAccepted = null;'], [YES, 'session._planAllowed = false;']), fr = [await acts(wipes, 'default', ...LATE), await acts(wipes, 'default', ...WAITS), await acts(wipes, 'plan', ...PLANNED)];
  ok(fr.every((x) => x === 'default · true default'), 'RED (a confirmed press wipes both notes, whichever came first): the agent edits unasked and each badge says that every change is asked', fr);
  const BEFORE = ['card acceptEdits', 'press default', 'yes', 'says acceptEdits'], NEWER = ['deaf', 'card acceptEdits', 'press default', 'connect', 'yes', 'says acceptEdits'], AGAIN = ['plan', 'press default', 'yes', 'says acceptEdits'], HOLDS = 'default · true default';
  const g1 = await acts(REAL, 'default', ...BEFORE), g2 = await acts(REAL, 'default', ...NEWER), turned = order, g3 = await acts(REAL, 'plan', ...AGAIN), g4 = await acts(REAL, 'default', 'card acceptEdits', 'press default', 'says acceptEdits', 'yes');
  ok(g1 === HOLDS && g2 === HOLDS && g3 === HOLDS && turned === 'answer allow,set_permission_mode default', 'the press came after the answer and is confirmed before the word (also where both waited, or after a plan was allowed): it is the newer act, the word is not taken', { g1, g2, g3, turned });
  ok(g4 === 'default · true acceptEdits, true default', '…confirmed after the word: the mode moves with the word, then to the one pressed', g4);
  const never2 = edits('no-press-takes-a-note', STREAM, [CARD, ''], [YES, '']), wrote = edits('noted-as-when-it-went', DOOR, ['{ mode: turnsTo, at };', '{ mode: turnsTo, at: Date.now() };']), gr = [await acts(never2, 'default', ...BEFORE), await acts(never2, 'plan', ...AGAIN), await acts(wrote, 'default', ...NEWER)];
  ok(gr.every((x) => x === BOTH), 'RED: a confirmed press takes no note away; the note says when the answer went, not when it was given (both went in one turn): the word of the older act is taken', gr);
  const LOST = ['card acceptEdits', 'deaf', 'press default', 'lost', 'says acceptEdits'], REFUSED = ['card acceptEdits', 'press default', 'no', 'says acceptEdits'], STANDS = 'acceptEdits · false default, true acceptEdits';
  const ends = copyOf('any-end-of-a-press', { [STREAM]: [["const ok = msg.response?.subtype === 'success';", "const ok = msg.response?.subtype === 'success'; if (!ok) session._modeAccepted = null;"]], [PRESS]: [['if (note) session._pendingModeReqs?.delete(note);', 'session._modeAccepted = null; if (note) session._pendingModeReqs?.delete(note);']] });
  const [h1, hr1] = await Promise.all([acts(REAL, 'default', ...LOST), acts(ends, 'default', ...LOST)]), h2 = await acts(REAL, 'default', ...REFUSED), hr2 = await acts(ends, 'default', ...REFUSED);
  ok(h1 === STANDS && h2 === STANDS, 'the press after it is refused, or never arrives: it changed nothing, the accepted switch stands', { h1, h2 });
  ok(hr1 === 'default · false default' && hr2 === hr1, 'RED (any end of a press takes the note): refused or lost, the badge stays behind the agent', { hr1, hr2 });
  // two cards with two modes in one turn: the last one accepted is where the run ends, whatever word came between
  const TWO = ['card acceptEdits', 'card dontAsk', 'says acceptEdits', 'says dontAsk'], EACH = 'dontAsk · true acceptEdits, true dontAsk';
  const i1 = await acts(REAL, 'default', ...TWO), i2 = await acts(REAL, 'plan', ...TWO), i3 = await acts(REAL, 'default', 'card acceptEdits', 'says acceptEdits', 'card dontAsk', 'says dontAsk');
  ok(i1 === 'dontAsk · true dontAsk' && i2 === EACH && i3 === EACH, 'two cards accepted, each with a mode of its own: the run is on the last one, also where the first word leaves «plan»', { i1, i2, i3 });
  const ir = [await acts(edits('the-first-switch-stays', DOOR, ['if (turnsTo) target.session._modeAccepted = ', 'if (turnsTo) target.session._modeAccepted ||= ']), 'default', ...TWO), await acts(edits('any-word-spends-it', STREAM, ['if (session._modeAccepted?.mode === msg.permissionMode) session._modeAccepted = null;', 'session._modeAccepted = null;']), 'plan', ...TWO)];
  ok(ir.every((x) => x === 'acceptEdits · true acceptEdits'), 'RED: the first switch stays noted; a word of another mode spends the note: the second switch is never heard', ir);
  // a press on its way out of «plan», the plan allowed after it: the program's echo of that press is not the word of the allow
  const ECHOES = ' && !pressedNow(session, msg.permissionMode)) session._planAllowed = false;', ECHO = ['press default', 'plan', 'says default', 'yes', 'says acceptEdits'], j1 = await acts(REAL, 'plan', ...ECHO);
  const jr = [await acts(edits('an-echo-spends-the-allow', STREAM, [ECHOES, ') session._planAllowed = false;']), 'plan', ...ECHO), await acts(edits('an-allow-only-in-plan', STREAM, [" || (session._planAllowed && msg.permissionMode !== 'plan')", '']), 'plan', ...PLANNED)];
  ok(j1 === 'acceptEdits · true default, true default, true acceptEdits' && jr[0] === 'default · true default, true default' && jr[1] === HOLDS, 'the press\'s own echo comes first: the allow stands until its word; RED: the echo spends it; an allowed plan is heard only while the hub\'s copy says «plan»', { j1, jr });
  // the agent planned by itself (the hub's copy never said «plan»), the plan allowed, the program back in the run's own mode (主开发 r15824): that word ends the
  // allow, a later one of the turn has nobody behind it. The echo of a press for that very mode is no such word
  const BACK = ['plan', 'says default', 'says acceptEdits'], l1 = await acts(REAL, 'default', ...BACK), l2 = await acts(REAL, 'default', ...ECHO);
  const lr = await acts(edits('an-allow-that-lingers', STREAM, ["session._planAllowed && msg.permissionMode !== 'plan' && msg.permissionMode === session._permissionMode", 'false']), 'default', ...BACK);
  ok(l1 === 'default · no word' && l2 === BOTH && lr === 'acceptEdits · true acceptEdits', 'a plan allowed while the hub\'s copy is off «plan» already, and the program\'s word equals that copy: the allow is spent; RED (it lingers): a later word of the turn moves the run with nobody behind it', { l1, l2, lr });
}

console.log('— ⑤ no bridge connects: one heal, then it is given up, said, and the question is open again —');
const goneScene = async (K) => {
  const w = world(K); deafAfterAsk(w); w.ops.length = 0;
  w.press('R1');
  const told = await until(() => w.told().length > 0, 2500), x = { told: w.told(), words: w.frames.filter((f) => f.type === 'error').map((f) => f.message), heals: spawned.length, card: w.card('T1').permission.resolved || 'open', edits: w.ops.filter((o) => o.op === 'edit' && o.fields.permission && !o.fields.permission.resolved).length, given: told };
  const again = w.press('R1', false);   // the person says No this time
  spawned.at(-1).connect(); await sleep(HEAL_MS);
  x.again = again.ok; x.got = w.prog.got.map((f) => f.response.response.behavior).join(); w.done();
  return x;
};
{
  const x = await goneScene(REAL);
  ok(x.given && x.heals === 1 && x.told.length === 1 && x.told[0][0] === 'permission-undelivered' && x.words[0] === H.answerRefusalWords('undelivered'), 'one heal, one more look, then the conversation\'s windows are told that the answer did not reach the agent', { told: x.told, heals: x.heals, words: x.words });
  ok(x.card === 'open' && x.edits >= 1, 'the card never settled, and it is drawn again so that the page that pressed shows its buttons', { card: x.card, edits: x.edits });
  ok(x.again === true && x.got === 'deny', 'answered again, the new answer alone goes when a bridge connects: a given-up Allow never comes after a No', x.got);
  const keeps = await goneScene(copyOf('never-let-go', { [ROAD]: [['  const l = take(session), answers', '  const l = owed.get(session) || [], answers']], [DOOR]: [["  if (target && !data.approved) takeBack(target.session, 'replaced', data.requestId);", '  ']] }));   // the Deny of that same question would take it off by itself (主开发 r15374)
  ok(keeps.got !== 'deny' && /allow/.test(keeps.got), 'RED (given up but kept): the old Allow goes too', keeps.got);
  // THE PAGE'S HALF (主开发 r15374 (g)): the page's own edit handler by its own text, over a card its button flipped; the edits as the wire carries them
  const VIEW = read('src/lib/chat-view.js'), POINT_FIELDS = require(path.join(REPO, 'src/rewind-door.js')).POINT_FIELDS;
  const editOf = (src) => { const a = src.indexOf('  _onEditMessage(id, fields) {'), b = src.lastIndexOf('\n  /**', src.indexOf('  _setWorkflowVerdict(', a)); if (a < 0 || b < a) throw new Error('no edit handler in the page'); return new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${src.slice(a, b).trim()} });`)(POINT_FIELDS, {})._onEditMessage; };
  const pageScene = async (K, edit) => {
    const w = world(K); deafAfterAsk(w);
    const card = JSON.parse(JSON.stringify(w.card('T1'))), drawn = [];
    const view = { _messages: [card], _elements: new Map([[card.id, {}]]), _pinned: false, _syncReviewAvailability() { }, _updateRuns() { }, _renderers: { renderPermissionOverlay: (_, m) => drawn.push(m.permission.resolved || 'buttons') }, _onEditMessage: edit };
    w.s._normalizer.onOp((op) => { if (op.op === 'edit') view._onEditMessage(op.id, JSON.parse(JSON.stringify(op.fields))); });
    card.permission.resolved = 'allowed';   // what the button does, before the hub has said anything
    w.press('R1'); const atPress = drawn.join();
    await until(() => w.told().length > 0, 2500); w.done();
    return { atPress, drawn: drawn.join(), now: view._messages[0].permission.resolved || 'open' };
  };
  const pg = await pageScene(REAL, editOf(VIEW));
  ok(pg.atPress === '' && pg.drawn === 'buttons' && pg.now === 'open', 'the page that pressed: its card said allowed; the lost answer\'s edit draws its buttons again', pg);
  const pgOff = await pageScene(REAL, editOf(anchored(VIEW, '    if (fields.permission) {\n      const el = this._elements.get(id);\n', '    if (false) {\n      const el = this._elements.get(id);\n', 'the page draws no permission edit')));
  const pgHub = await pageScene(copyOf('card-not-drawn-again', { [DOOR]: [['    over();\n    redrawAsk(session, rid);\n', '    over();\n']] }), editOf(VIEW));
  ok(pgOff.drawn === '' && pgHub.drawn === '' && pgHub.now === 'allowed', 'RED (the page draws no such edit · the hub sends none): the card stays without buttons, «allowed» over a question that waits', { pgOff, pgHub });
}

console.log('— ⑥ the re-attach ladder —');
{
  const w = world(); w.ask(w.first, 'R1', 'T1');
  w.first.end();                                   // the attach ended, its socket file stands: the ladder's first try waits
  await until(() => !!w.s._ladder && !w.s.pty, 500);
  const r = w.press('R1'), none = w.s.pty === null;
  await until(() => spawned.length === 1, 1000); spawned[0]?.connect();
  ok(none && r.held === true && w.prog.got.length === 1 && w.card('T1').permission.resolved === 'allowed' && !w.s._ladder, 'an answer given between two bridges waits and goes at the ladder\'s connect (the release refused it, and its card had said allowed)', { none, r, got: w.prog.got.length });
  w.done();
  const g = world(); g.ask(g.first, 'R1', 'T1');
  setNextBridge(() => { const b = bridge({ prog: g.prog }); realTimeout(() => b.end(), 1); return b; });   // every attach is refused: it ends with no first bytes
  g.first.end(); await until(() => !!g.s._ladder && !g.s.pty, 500); g.ops.length = 0; g.press('R1');
  const stopped = await until(() => g.s._ladder && g.s._ladder.stopped, 4000);
  ok(stopped && g.told().length === 1 && g.told()[0][0] === 'permission-undelivered' && !g.card('T1').permission.resolved, 'the ladder stopped after its tries: the waiting answer is given up then', { stopped, told: g.told() });
  const later = g.press('R1');
  ok(later.ok === false && later.code === 'permission-unrouted' && /could not be reconnected/.test(later.words) && g.ops.filter((o) => o.op === 'edit' && o.fields.permission).length >= 2, 'a press after that is refused by name, its card drawn again', later.words);
  g.done();
}

console.log('— ⑦ the process ends while an answer waits —');
{
  const w = world(), deaf = deafAfterAsk(w);
  w.press('R1'); fs.rmSync(w.sock, { force: true }); deaf.end({ exitCode: 0 });
  const said = w.frames.filter((f) => f.type === 'error');
  ok(said.length === 1 && said[0].message === H.answerRefusalWords('parent-ended') && w.prog.got.length === 0, 'said as what it is, while the windows still listen: the conversation ended', said.map((f) => f.message));
  w.done();
}

console.log('— ⑧ a helper\'s question, answered from the helper\'s own window —');
{
  const w = world();
  w.first.say(callOf('CALL', 'Agent', { description: 'a helper', prompt: 'p' }), callOf('H1', 'Bash', { command: CMD }, { parent_tool_use_id: 'CALL' }), askOf('Rh', 'H1', { agent_id: 'ag1' }));
  w.first.say({ type: 'system', subtype: 'task_started', task_id: 'ag1', tool_use_id: 'CALL', task_type: 'local_agent', description: 'a helper' });
  const card = w.card('CALL'), ask = () => (card.helperAsks || []).find((a) => a.requestId === 'Rh');
  const listed = !!ask();
  w.on(bridge({ prog: w.prog })); w.ops.length = 0;
  const r = w.K.HA.answerFrame({ type: 'permission-response', sessionId: 'sub-CALL', requestId: 'Rh', approved: true }, { activeSessions: w.act, adapterRegistry, feedLive: N.feedLive });
  await until(() => w.told().length > 1, 2500);
  ok(listed && r.held === true && w.told().map((t) => t[1]).sort().join() === [w.id, 'sub-CALL'].sort().join(), 'the conversation\'s windows and the helper\'s are both told', { listed, r, told: w.told() });
  const edit = w.ops.filter((o) => o.op === 'edit' && o.fields.helperAsks).at(-1);
  ok(!!edit && ask().redrawn === 1 && !ask().resolved, 'its row is sent again and counted (`redrawn`): a page keeps a row whose state did not change', { redrawn: ask()?.redrawn });
  w.done();
  // 主开发 r15374 (c): lost while the conversation's cards are being rebuilt — and the question's record has left the ring by then, so the
  // rebuilt cards know nothing of it: the helper's own window still shows it, and only this edit brings its buttons back
  const behind = async (NN) => {
    const v = world(), call = callOf('CALL', 'Agent', { description: 'a helper', prompt: 'p' }), began = { type: 'system', subtype: 'task_started', task_id: 'ag1', tool_use_id: 'CALL', task_type: 'local_agent', description: 'a helper' };
    const view = N.createMessageManager('claude', 'sub-CALL'), own = []; v.s._subNormalizers.set('CALL', view);
    for (const r of [callOf('H1', 'Bash', { command: CMD }, { parent_tool_use_id: 'CALL' }), askOf('Rh', 'H1', { agent_id: 'ag1' })]) view.processLive(r);
    view.onOp((op) => { if (op.op === 'edit' && op.fields.permission) own.push(op.fields.permission.resolved || 'buttons'); });
    const rebuilt = NN.rebuildHistory(v.s, v.id, [call, began], { helperResults: [] }), at = NN.redrawAsk(v.s, 'Rh');
    await rebuilt; v.done();
    return { at, own: own.join() };
  };
  const bh = await behind(N), rb = await behind(require(M.write('src/normalizers.js', anchored(read('src/normalizers.js'), "else if (e.kind === 'ask-redraw') redrawInViews(session, mm, e.requestId);", "else if (e.kind === 'ask-redraw') applyAskRedraw(mm, e.requestId);", 'the parent alone'), 'the-parent-alone')));
  ok(bh.at === 0 && bh.own === 'buttons' && rb.own === '', 'told behind a rebuild, the helper\'s own window is told too; RED (the conversation\'s window alone): it is not', { bh, rb });
}

console.log('— ⑨ the hub\'s own allow under bypass, read in a restore\'s catch-up —');
const caught = (K, recs, meanwhile = () => { }) => {
  const w = world(K, { mode: 'bypassPermissions' }); w.prog.asks.add('R1');
  const b = w.on(bridge({ prog: w.prog }), { catchUp: { text: recs.map((r) => JSON.stringify(r) + '\n').join(''), drop: '' } });
  const lines = () => w.s._normalizer.messages.filter((m) => m.content?.[0]?.say === 'bypass-auto-allow').length;
  const at = { written: b.written.length, count: w.s._autoAllowed || 0, lines: lines(), waits: w.waits().join() };
  meanwhile(w); b.connect();
  const x = { at, got: w.prog.got.length, count: w.s._autoAllowed || 0, lines: lines(), waits: w.waits().join() }; w.done(); return x;
};
{
  const x = caught(REAL, [callOf('T1'), askOf('R1', 'T1')]);
  ok(x.at.written === 0 && x.at.count === 0 && x.at.lines === 0 && x.at.waits === '', 'its bridge has not connected: nothing written, nothing written down, no card yet', x.at);
  ok(x.got === 1 && x.count === 1 && x.lines === 1 && x.waits === '', 'at the connect it goes once, and is counted and drawn then', x);
  const back = caught(REAL, [callOf('T1'), askOf('R1', 'T1'), cancelOf('R1')]);
  ok(back.got === 0 && back.count === 0 && back.lines === 0 && back.waits === '', 'the program took the question back in that same text: no allow, no line, no card', back);
  const left = caught(REAL, [callOf('T1'), askOf('R1', 'T1')], (w) => { w.s._permissionMode = 'default'; });
  ok(left.got === 0 && left.count === 0 && left.waits === 'R1', 'the mode left bypass before it went: the question is asked', left);
  // 主开发 r15374 (d): a rebuild reads the question in the ring and draws its card while the hub's allow waits
  const drawn = (K, yes) => {
    const w = world(K, { mode: 'bypassPermissions' }), b = w.on(bridge({ prog: w.prog })), q = askOf('R1', 'T1'); w.prog.asks.add('R1'); N.feedLive(w.s, callOf('T1'));
    const allowed = K.D.door(w.s, w.id, q, { feedLive: N.feedLive, serverSetting: () => true, log: { log() { }, warn() { } } });
    N.feedLive(w.s, q); const open = w.waits().join(), r = w.press('R1', yes); b.connect();
    const x = { allowed, open, press: [r.ok, r.code, r.words], got: w.prog.got.map((f) => f.response.response.behavior).join(), stale: w.prog.stale.length, waits: w.waits().join(), count: w.s._autoAllowed || 0, card: w.card('T1').permission?.resolved || 'open' }; w.done(); return x;
  };
  const d = drawn(REAL, true), rd = drawn(copyOf('beside-it', { [DOOR]: [['  if (res && res.held) noteOnTheWay(session, data.requestId, !!data.approved);\n', '']] }), true);
  ok(d.allowed && d.open === 'R1' && d.press[0] === false && d.press[1] === 'permission-settled' && d.press[2] === H.answerRefusalWords('allowed') && d.got === 'allow' && d.waits === '', 'an Allow pressed on that card is refused as a second press is; the one allow goes and settles it', d);
  ok(rd.press[0] === true && rd.got === 'allow,allow' && rd.stale === 1, 'RED (the hub\'s allow stands in no map of answers on their way): the person\'s is written beside it', rd);
  const dn = drawn(REAL, false);
  ok(dn.press[0] === true && dn.got === 'deny' && dn.count === 0 && dn.card === 'denied' && dn.waits === '', 'a Deny pressed on it takes the place of the hub\'s allow: the program reads the Deny alone, nothing is counted as allowed', dn);
}

console.log('— ⑩ a press that leaves bypass —');
const modeScene = (D, after = () => { }, { deaf = true } = {}) => {
  const w = world(REAL, { mode: 'bypassPermissions' }), b = deaf ? w.on(bridge({ prog: w.prog })) : w.first;
  const press = (mode, by) => { w.K.PR.pressMode(w.s, w.id, w.K.adapter, mode, by); return [...w.s._pendingModeReqs.keys()].at(-1); };
  const reply = (rid, good) => w.s.pty.say({ type: 'control_response', response: good ? { subtype: 'success', request_id: rid, response: {} } : { subtype: 'error', request_id: rid, error: 'the mode was refused' } });
  let k = 0;
  /** the next question, handed to the hub's door as the stream reader hands it → is a card open for it? */
  const asked = () => { const rid = `Q${++k}`, call = callOf('T' + rid), rec = askOf(rid, 'T' + rid); w.prog.asks.add(rid); N.feedLive(w.s, call); if (!D.door(w.s, w.id, rec, { feedLive: N.feedLive, serverSetting: () => true, log: { log() { }, warn() { } } })) N.feedLive(w.s, rec); return w.waits().includes(rid); };
  const x = after({ w, b, press, reply, asked }); w.done(); return x;
};
{
  const leave = ({ press, asked, w }) => { const before = asked(); press('default'); return { before, after: asked(), badge: w.s._permissionMode }; };
  const x = modeScene(REAL.D, leave);
  ok(x.before === false && x.after === true && x.badge === 'bypassPermissions', 'the bridge is deaf, no reply ever comes: the question after the press is ASKED, not allowed', x);
  const old = copyOf('mode-by-the-reply', { [BYPASS]: [[" || leavingBypass(session)) return null;", ') return null;']] });
  const rx = modeScene(old.D, leave);
  ok(rx.before === false && rx.after === false, 'RED (the release: the mode the program last named): the hub goes on allowing after the press', rx);
  const between = modeScene(REAL.D, ({ w, press, asked }) => { w.s.pty = null; w.s._ladder = { stopped: null }; press('default'); return asked(); });
  ok(between === true, 'pressed between two bridges of the re-attach ladder: noted the same');
  const none = modeScene(REAL.D, ({ w, press, asked }) => { w.s.pty = null; press('default', 'window1'); press('plan', '<b>'); w.s.pty = w.first; return { asked: asked(), left: w.s._pendingModeReqs.size, ack: w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => [f.ok, f.undelivered, f.mode, f.by].join(' ')).join() }; });
  ok(none.asked === false && none.left === 0 && none.ack === 'false true default window1,false true plan ', 'pressed while no bridge stands and none is being opened: said as not delivered, with the name of the window that pressed (anything but a short word is none), and the mode is what it was: nothing pretends', none);
  const refused = modeScene(REAL.D, ({ w, press, reply, asked }) => { const rid = press('plan', 'window2'), during = asked(); reply(rid, false); return new Promise((res) => setImmediate(() => res({ during, after: asked(), mode: w.s._permissionMode, ack: w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => `${f.ok} ${f.by}`) }))); }, { deaf: false });
  const r = await refused;
  ok(r.during === true && r.after === false && r.mode === 'bypassPermissions' && r.ack.join() === 'false window2', 'the program refuses the change: its answer, with the name of the window that pressed, turns the badge back (the page\'s ack) and the allowing with it', r);
  const took = modeScene(REAL.D, ({ w, press, reply, asked }) => { reply(press('default'), true); return { asked: asked(), mode: w.s._permissionMode, left: w.s._pendingModeReqs.size }; }, { deaf: false });
  ok(took.asked === true && took.mode === 'default' && took.left === 0, 'it takes the change: asked by its mode from there on', took);
  const back = ({ w, press, reply, asked }) => { press('default'); const rid = press('bypassPermissions'), meanwhile = asked(); reply(rid, true); return { meanwhile, after: asked(), left: w.s._pendingModeReqs.size }; };
  const lost = modeScene(REAL.D, back, { deaf: false });
  ok(lost.meanwhile === false && lost.after === false && lost.left === 0, 'a press that was never answered, then bypass chosen again and answered: allowed as before — the lost press holds nothing off', lost);
  ok(read(STREAM).split('for (const rid of [...session._pendingModeReqs.keys()]) { session._pendingModeReqs.delete(rid); if (rid === msg.response.request_id) break; }').length === 2, 'the reader takes the presses before an answered one off with it');
}

console.log('— ⑪ the takeover\'s own deny —');
/** the person takes the browser while a page command of the agent waits for a yes, its bridge deaf; then the bridge connects (`goes`), or none
 *  does and the person says No on the card that opened again */
const HANDBACK = 'src/server/browser-handback.js', KEY = 'bk-0123abcd', CLICK = 'vibespace-browser click @e1';
const sweepScene = async (BR, goes) => {
  const w = world(), marks = [], log = []; w.s._browserKey = KEY; w.prog.asks.add('R1');
  w.first.say(callOf('T1', 'Bash', { command: CLICK }), askOf('R1', 'T1', { input: { command: CLICK } })); w.on(bridge({ prog: w.prog }));
  const approvals = { pending: N.pendingPermissions, pendingHelpers: N.pendingHelperApprovals, note: (s, rid, by) => { marks.push(rid); return N.notePermissionStale(s, rid, by); },
    answer: (sessionId, _, data, wentLater) => w.K.HA.answerFrame({ ...data, sessionId }, { activeSessions: w.act, adapterRegistry, feedLive: N.feedLive }, { serverDeny: true, wentLater }) };
  const keeper = { onInput: () => () => { }, onConfirmation: () => () => { }, setFor: () => ({ attachments: [] }), profile: (id) => ({ id, label: 'Work' }) };
  const out = BR.create({ keeper, activeSessions: w.act, approvals, deliver: { deliverToConversation: async () => ({ ok: true }) }, log: { log: (l) => log.push(l), warn() { } } })
    .sweepStale({ kind: 'takeover', browserKey: KEY, profileId: null, sessionId: w.id, state: {} }, 'takeover');
  const p = () => w.card('T1').permission, by = () => (p().staleBy ? p().staleBy.code : null);
  const x = { out: [out.waiting, out.stale.length, out.why], at: [p().resolved || 'open', by(), marks.length], line: log.join() };
  if (goes) w.s.pty.connect();
  else {
    await until(() => H.isWaiting(w.K.HA.settledState(w.s, 'R1')), 2500);   // given up: the question waits again
    x.lost = [p().resolved || 'open', by(), marks.length, w.told().length];
    x.no = w.press('R1', false).ok; w.s.pty.connect();
  }
  Object.assign(x, { end: [p().resolved || 'open', by(), marks.length], got: w.prog.got.map((f) => f.response.response.behavior + (/browser_paused/.test(f.response.response.message || '') ? ' paused' : '')).join() });
  w.done(); return x;
};
{
  const BR = require(path.join(REPO, HANDBACK)), went = await sweepScene(BR, true);
  ok(went.out.join() === '1,0,' && went.at.join() === 'open,,0' && /0 pending browser approval\(s\) answered stale \(browser_paused\), 1 waiting for a connection to the conversation, 0 left alone/.test(went.line), 'while it waits its card stands open without the mark, and the journal says that it waits', went);
  ok(went.end.join() === 'denied,browser_paused,1' && went.got === 'deny paused', 'it went at the connect: the program reads the deny, and its card says «browser paused»', went);
  const lost = await sweepScene(BR, false);
  ok(lost.lost.join() === 'open,,0,0' && lost.no === true && lost.end.join() === 'denied,,0' && lost.got === 'deny', 'lost: its card opens again with no mark and nobody is told of a press; the person\'s own Deny reads as a Deny', lost);
  const early = await sweepScene(require(M.write(HANDBACK, anchored(read(HANDBACK), '      if (r && r.ok && r.held) out.waiting++;', '      if (false) out.waiting++;', 'marked at the press'), 'marked-at-the-press')), false);
  ok(early.at.join() === 'open,browser_paused,1' && early.end.join() === 'denied,browser_paused,1', 'RED (marked while it waits): the person\'s own Deny reads as «browser paused»', early);
}

console.log('— ⑫ the wiring and the words —');
{
  const hub = read('server.js'), ui = read('src/server/user-input.js');
  ok(hub.split('activeSessions, road: { activeSessions, reattachLocalPty, ptyQuietSince }, broadcast: broadcastToSession,').length === 2, 'server.js hands the road and the conversation\'s windows to the asks');
  ok(/watchStdin\(\{ activeSessions, sessionId, session, ptyQuietSince, heal: \(why\) => reattachLocalPty\(sessionId, session, why\) \}\);/.test(ui) && !/_stdinAckReceived/.test(ui), 'the typed message calls the same detector and has none of its own');
  const words = H.answerRefusalWords('undelivered');
  ok(['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(words)}: "`)), 'the new sentence is in zh and ja', words);
  ok(/const answerWords = msg\.settled && answerRefusalWords\(msg\.settled\) === msg\.message \? answerRefusalWords\(msg\.settled, t\) : null;/.test(read('src/lib/chat-view.js')), 'the page says a refused answer in the person\'s language');
}
giveConsoleBack();
report();
