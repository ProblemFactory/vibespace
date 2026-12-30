#!/usr/bin/env node
// B-60a0 U4 (主开发 r14060 / r14067, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — CODEX's CHAT WRAPPER serves «now». Gate row
// `test-codex-jump`, fast. The REAL data/bin/codex-chat-wrapper.js over the stand-in app-server (scripts/lib/codex-jump-legs.mjs — no real
// codex in any leg), each leg its own wrapper in its own folder; every red judged by an absence has its POSITIVE control.
//   NOW   the message queued with the agent's head line, moved to the queue's HEAD, then the turn interrupted — never the person's Stop's
//         sweep (the person's queued row stays, behind the message); the answer (did «stopped»); ONE notice (cliName Codex)
//   RACE  r14067 (1): the turn the jump meant ended by itself before the interrupt — NONE is sent (never the turn the queue drained after:
//         the person's own message), the head line leaves the queued text, the answer says nothing stopped
//   BOUND a turn that never ends after the interrupt: the message goes back, said (the receiver told it did not run)
//   STOP  a person's Stop while the jump waits: its words back, ONE more line
//   IDLE / REFUSED / ADVERT  the wake it is; a level not served, a notification, a paired machine's wrapper (no advert)
//   PAGE  through the REAL Codex normalizer: the notice and the lost line, their facts; the page's words equal the wrapper's English
//   M1-M4 (主开发 r14080): a refused interrupt ends the act by ONE road; a hand-back only for a row KNOWN gone; the act never outlives its
//         cause — with no drain after the interrupt (0.177.3's source, r14081 R1) the wrapper starts the message's own row, a refused
//         start is the act's end; no interrupt unless the message stands first
//   r14701 (3b): THE STAND-IN PLAYS 0.177.3's SOURCE AFTER AN INTERRUPT BY DEFAULT (no drain: the wrapper's own start past its run bound);
//         each leg is judged for the version its scene names — the NOW scenes name 0.153.4's drain ($STAND_IN_DRAIN_AFTER_INTERRUPT_0153);
//         the scenes that judge no road take the wrapper's own test-sized run bound; nodrain-refused's refusal is the stand-in's own
//   TWO   two jumps at once: one interrupt, one notice (the frames one at a time)   DRAWN  the stopped turn's end (r14080 (ii), fence 2)
//   round 326 (r14090): the plain words queued, the head line set only on a row that stands first (Q4); not placed = out of the head list
//         (Q3); a late end of an interrupted turn still a jump's stop (Q2); the wrapper's start judged by its turn's witness (Q5); the drawn
//         leg fed by the real wrapper's own records (Q6); the interrupt answered at the turn's end, as the source says (Q5's order)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, read, until, sleep, recOf, FROM, TEXT, HEAD, frame, person, answers, answer, back, notices, lostLine, userText, makeStart, anchorOf, runSections } from './lib/codex-jump-legs.mjs';
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('codex-jump');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('codex-jump', REPO);
const WREL = 'data/bin/codex-chat-wrapper.js', WSRC = read(WREL);
const mut = (from, to, tag) => M.write(WREL, editAnchor(WSRC, from, to, WREL), tag);
const mutAll = (pairs, tag) => M.write(WREL, pairs.reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), tag);
const idxOf = (w, s) => w.recs.findIndex((r) => JSON.stringify(r).includes(s));
const start0 = makeStart(ROOT);
// r14630 (h): every wrapper a scene starts — a frame a leg wrote that met no reader is said BY NAME at the end (the kill suite's check, r14570)
const ALL = [];
const start = (...a) => { const w = start0(...a); ALL.push(w); return w; };
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);
const methods = (w, name) => w.rpc().filter((r) => r.method === name);
const listAfter = (w, name) => { const r = w.rpc(); const i = r.map((x) => x.method).lastIndexOf(name); return i >= 0 && r.slice(i + 1).some((x) => x.method === 'thread/queue/list'); };   // an ORDER: a list asked after `name` — any call the frame made before its refresh is already in
const updOf = (w) => methods(w, 'thread/queue/update').filter((r) => r.params && r.params.input);
const jumpCid = (w) => { const a = methods(w, 'thread/queue/add').find((r) => String(r.params.clientUserMessageId || '').startsWith('jump-')); return a ? a.params.clientUserMessageId : null; };

// ── NOW ──
// r14701 (3b) line 6: the NOW scenes judge 0.153.4's road — the app-server's own drain after the interrupt begins the message's turn — so
// they NAME that version (its switch); 0.177.3's road (no drain: the wrapper's own start of its row) is judged in M3. Line 8: a scene that
// judges no road takes the wrapper's own test-sized run bound (its knob $CODEX_WEBUI_JUMP_RUN_MS; no new product knob for a test)
const V0153 = { STAND_IN_DRAIN_AFTER_INTERRUPT_0153: '1' };
const RUN_BOUND_TEST = { CODEX_WEBUI_JUMP_RUN_MS: '300' };
async function nowScene(tag, { script = undefined, env = {}, text = 'HOLD-N the long thing' } = {}) {
  const w = start(tag, { script, env });
  await w.up();
  const ran = await w.running(text);
  await until(() => !!(recOf(w.meta) || {}).activeTurnId, 4000);   // the side file's write is debounced: the turn it meant, once it says it
  const meant = (recOf(w.meta) || {}).activeTurnId || null;
  w.send(person('HOLD-P the person\'s next thing, queued', 'm-p'));
  await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-p'), 6000);
  w.send(frame('now'));
  await until(() => !!answer(w) && w.events('task_started').length >= 3, 8000);   // the interrupted turn, the jump's message, the person's row
  await sleep(100);
  return { w, ran, meant };
}
section('NOW (0.153.4: the drain after the interrupt) — the message at the queue\'s head, the turn it meant interrupted, the person\'s row kept behind it; ONE notice', async (ok) => {
  const [N0, NR, NE] = await Promise.all([nowScene('now', { env: V0153 }), nowScene('now-red-head', { env: V0153, script: mut("  try { placed = await jumpToHead(entry); } catch (e) {", "  try { placed = true; } catch (e) {", 'no-head') }), nowScene('now-reply-at-end', { env: { ...V0153, STAND_IN_INTERRUPT_REPLY_AT_END: '1' } })]);
  const { w, ran, meant } = N0;
  const p = answer(w), cid = jumpCid(w);
  ok(ran && !!p && p.ok === true && p.mode === 'queued' && p.jump.level === 'now' && p.jump.did === 'stopped', 'the answer: ok, mode queued (its money waits for the frame\'s turn), did «stopped»', p);
  const add = methods(w, 'thread/queue/add').find((r) => r.params.clientUserMessageId === cid);
  const rp = w.rpc(), iU = rp.findIndex((r) => r.method === 'thread/queue/update' && userText(r) === `${HEAD('now')}\n${TEXT}`), iI = rp.findIndex((r) => r.method === 'turn/interrupt');
  ok(!!add && userText(add) === TEXT && iU >= 0 && iI > iU, 'r14090 Q4: the message is queued with its PLAIN words; the agent\'s head line is set on it (thread/queue/update) only once it stands first, right before the interrupt', { add: add && userText(add), iU, iI });
  const ints = methods(w, 'turn/interrupt');
  ok(ints.length === 1 && ints[0].params.turnId === meant && !methods(w, 'thread/queue/delete').length, 'ONE turn/interrupt, naming the turn the jump meant — and NO sweep: nothing deleted from the queue', ints.map((r) => r.params));
  const reorder = methods(w, 'thread/queue/reorder').pop();
  ok(!!reorder && reorder.params.queuedSubmissionIds.length === 2, 'the message moved to the HEAD of the queue (a full order from a fresh list), the person\'s row behind it', reorder && reorder.params);
  const iJ = idxOf(w, 'working on: ' + HEAD('now')), iP = idxOf(w, 'working on: HOLD-P');
  ok(iJ >= 0 && iP > iJ, 'the queue drained the jump\'s message FIRST after the interrupted turn (0.153.4\'s drain), then the person\'s row (kept, never swept)', { iJ, iP });
  const n = notices(w).find((x) => x.jump && !x.jump.lost);
  ok(!!n && n.jump.level === 'now' && n.jump.sender === FROM && n.jump.cliName === 'Codex' && /^Jumped — alpha · crew stopped the running turn/.test(n.text), 'ONE notice — the level, the sender, the program named as data (Codex)', n);
  ok(!methods(w, 'thread/queue/start').length, 'the app-server\'s own drain began the message\'s turn (0.153.4\'s road, the scene\'s version): the wrapper started NOTHING beside it (r14081 R1: never a second start)', methods(w, 'thread/queue/start').map((r) => r.params));
  { const e = NE.w, pe = answer(e), jE = idxOf(e, 'working on: ' + HEAD('now')), pE = idxOf(e, 'working on: HOLD-P');
    ok(!!pe && pe.jump.did === 'stopped' && methods(e, 'turn/interrupt').length === 1 && jE >= 0 && pE > jE && !methods(e, 'thread/queue/start').length, 'r14090 Q5\'s ORDER: the interrupt answered only at the turn\'s end (the source\'s order) — the same (0.153.4\'s drain): «stopped», the message first, the person\'s row behind it, no start beside the drain', { pe, jE, pE });
    await e.end(); }
  await w.end();
  const rJ = idxOf(NR.w, 'working on: ' + HEAD('now')), rP = idxOf(NR.w, 'working on: HOLD-P');
  ok(!!answer(NR.w) && !methods(NR.w, 'thread/queue/reorder').length && rP >= 0 && (rJ < 0 || rJ > rP), 'RED CONTROL (no move to the head, in a copy; it took the jump): the person\'s queued row runs FIRST — the message waits behind it', { rJ, rP });
  await NR.w.end();
});

// ── RACE: the interrupt names the turn it meant (r14067 (1)) ──
async function raceScene(tag, { script = undefined, alone = false } = {}) {
  const w = start(tag, { script, env: { STAND_IN_END_ON_ADD: 'jump-' } });
  await w.up();
  const ran = await w.running('HOLD-R the long thing');
  await until(() => !!(recOf(w.meta) || {}).activeTurnId, 4000);   // the side file's write is debounced: the turn it meant, once it says it
  const meant = (recOf(w.meta) || {}).activeTurnId || null;
  if (alone) {   // r14090 Q4: no row before it — the turn ends at its add and the queue drains the jump's OWN row at once
    w.send(frame('now'));
    await until(() => !!answer(w) && (idxOf(w, 'working on: ' + TEXT) >= 0 || idxOf(w, 'working on: ' + HEAD('now')) >= 0), 8000);
    return { w, ran, meant };
  }
  w.send(person('HOLD-Q the person\'s own message', 'm-q'));
  await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-q'), 6000);
  // the person's row is the queue's head: the stand-in ends the running turn at the jump's add, and drains the person's row FIRST
  w.send(frame('now'));
  await until(() => !!answer(w), 8000);
  await sleep(150);
  return { w, ran, meant };
}
section('RACE — the turn the jump meant ended by itself before the interrupt: none is sent, the person\'s turn runs on', async (ok) => {
  const [R0, RR, RA, RAR] = await Promise.all([raceScene('race'), raceScene('race-red', { script: mutAll([['  const runs = () => !!meant && meta.activeTurnId === meant && !completedTurns.has(meant);', '  const runs = () => !!meant && !!meta.activeTurnId;'], ['    if (!(await interruptTurn(meant))) {', '    if (!(await interruptTurn(meta.activeTurnId))) {']], 'next-turn') }),
    raceScene('race-alone', { alone: true }), raceScene('race-alone-red', { alone: true, script: mut("input: encodeUserInput(c.text, []), clientUserMessageId: entry.cid }, 30000); }", "input: encodeUserInput(JK.jumpHead(level, sender) + '\\n' + c.text, []), clientUserMessageId: entry.cid }, 30000); }", 'line-at-add') })]);
  const { w, ran, meant } = R0;
  const p = answer(w), cid = jumpCid(w);
  const add = methods(w, 'thread/queue/add').find((r) => r.params.clientUserMessageId === cid);
  ok(ran && !!meant && !methods(w, 'turn/interrupt').length && !!p && p.jump.did === 'ran' && p.mode === 'queued' && p.jump.first === true, 'NO turn/interrupt (the turn it meant was over; the turn running now is the person\'s own) — the answer says nothing stopped: did «ran», and where it stands: first (r14090 Q3: a placed one stays first, it runs next)', { ints: methods(w, 'turn/interrupt').length, p });
  ok(!!add && userText(add) === TEXT && !updOf(w).length && !notices(w).some((x) => x.jump && !x.jump.lost), 'r14090 Q4: its PLAIN words were queued and never given the head line (it stopped nothing) — no update, no «stopped» notice', { add: add && userText(add), upd: updOf(w).map(userText) });
  await w.end();
  const ints = methods(RR.w, 'turn/interrupt');
  ok(ints.length === 1 && ints[0].params.turnId !== RR.meant, 'RED CONTROL (the interrupt aimed at whatever runs now, in a copy): the NEXT turn — the person\'s own message — is interrupted', ints.map((r) => r.params));
  await RR.w.end();
  ok(idxOf(RA.w, 'working on: ' + TEXT) >= 0 && idxOf(RA.w, 'working on: ' + HEAD('now')) < 0 && answer(RA.w).jump.did === 'ran', 'r14090 Q4: the turn ended by itself DURING the add and the queue drained the jump\'s own row at once — with its plain words: nothing claimed a stop', { a: answer(RA.w) });
  await RA.w.end();
  ok(idxOf(RAR.w, 'working on: ' + HEAD('now')) >= 0, 'RED CONTROL (the head line queued with the add, in a copy): the row the turn\'s own end drained says a turn was stopped — nothing was');
  await RAR.w.end();
});

// ── BOUND and the person's STOP ──
async function deafScene(tag, { script = undefined, personStop = false, redWait = false, late = false } = {}) {
  const w = start(tag, { script, env: late ? { STAND_IN_LATE_INTERRUPT_MS: '900', CODEX_WEBUI_JUMP_STOP_MS: '300' } : { STAND_IN_DEAF: '1', CODEX_WEBUI_JUMP_STOP_MS: personStop ? '60000' : '300' } });
  await w.up();
  const ran = await w.running('HOLD-D the deaf turn');
  w.send(frame('now'));
  await until(() => !!answer(w), 6000);
  if (personStop) w.send({ type: 'interrupt' });
  await until(() => !!back(w) && !!lostLine(w), redWait ? 1500 : 6000);
  if (late) await until(() => w.events('turn_aborted').length >= 1, 6000);   // the interrupted turn ends LATE — past the act's bound
  return { w, ran };
}
section('BOUND — a turn that never ends after the interrupt sends the message back, said; a person\'s Stop while it waits', async (ok) => {
  const [D0, DR, DS, DL, DLR] = await Promise.all([deafScene('deaf'), deafScene('deaf-red', { redWait: true, script: mut('if (ended) jumpRunBound(entry); else jumpStopBound(entry); }', 'if (ended) jumpRunBound(entry); }', 'no-bound') }), deafScene('deaf-stop', { personStop: true }),
    deafScene('late', { late: true }), deafScene('late-red', { late: true, script: mut('    const jumpStopped = [jumpMeantEnded(jumpDone), jumpStops.delete(jumpDone)].some(Boolean);', '    const jumpStopped = jumpMeantEnded(jumpDone);', 'late-unmarked') })]);
  const { w, ran } = D0;
  const b = back(D0.w), lost = D0.w.events('jump_result')[0], line = lostLine(D0.w);
  ok(ran && !!b && b.fromName === FROM && !!lost && lost.did === 'lost' && /did not stop/.test(lost.why) && methods(w, 'thread/queue/delete').length === 1, 'past the bound: the queued message is deleted, its words go back (no mode: the hub returns its slot), said once (jump_result lost)', { b, lost });
  ok(!!line && line.jump.lost === 'bound' && line.jump.cliName === 'Codex' && /did not run: the running turn did not stop in time/.test(line.text), 'the receiver, told it runs now, reads ONE more line — it did not (by its code)', line);
  await w.end();
  ok(!!answer(DR.w) && !back(DR.w), 'RED CONTROL (a bound that does nothing, in a copy; it took the jump): the message waits behind a turn that never ends — for ever');
  await DR.w.end();
  const ls = lostLine(DS.w);
  ok(!!back(DS.w) && /dropped by Stop/.test(back(DS.w).reason || '') && !!ls && ls.jump.lost === 'stop', 'a person\'s Stop while the jump waits: the sweep hands its words back as for any peer row, and the receiver reads ONE more line (a Stop dropped it)', { back: back(DS.w), ls });
  await DS.w.end();
  const la = DL.w.events('turn_aborted')[0];
  ok(!!back(DL.w) && !!lostLine(DL.w) && !!la && !!la.jump, 'r14090 Q2: the act ended at its bound (the words back, one more line) and the turn the jump interrupted ended LATER — its end still names the jump (never the person\'s own cancel)', la);
  await DL.w.end();
  const lr = DLR.w.events('turn_aborted')[0];
  ok(!!lr && !lr.jump, 'RED CONTROL (only the act\'s own turn marked, in a copy): the late end carries no mark — drawn as the person\'s own cancel, ended by the hub as one', lr);
  await DLR.w.end();
});

// ── IDLE, REFUSED, the ADVERT ──
section('IDLE / REFUSED / ADVERT — the wake it is; a level it does not serve; the advert; a paired machine\'s wrapper', async (ok) => {
  const w = start('idle');
  await w.up();
  const caps = (recOf(w.meta) || {}).caps || {};
  ok(JSON.stringify(caps.jumpLevels) === JSON.stringify(['now', 'kill']), 'the side file adverts the levels this wrapper serves: «now» and «kill» (U2\'s contract: the hub reads it)', caps.jumpLevels);
  w.send(frame('now'));
  await until(() => !!answer(w), 6000);
  const p = answer(w);
  ok(!!p && p.mode === 'turn' && p.jump.did === 'ran' && !methods(w, 'turn/interrupt').length && !notices(w).length && methods(w, 'turn/start').some((r) => userText(r) === TEXT), 'no turn runs: the message runs at once as the wake it is (turn/start of its words, no head line, no notice)', p);
  w.send(frame('gap', TEXT + ' (gap)'));
  w.send({ ...frame('now', TEXT + ' (notification)'), kind: 'notification' });
  await until(() => w.events('peer_message_result').filter((x) => x.ok === false && x.mode === 'undelivered').length >= 2, 6000);
  const refused = w.events('peer_message_result').filter((x) => x.ok === false && x.mode === 'undelivered');
  ok(refused.length === 2 && refused.every((x) => /serves no «(gap|now)» jump/.test(x.reason) && x.text.startsWith(TEXT)), 'a level it does not serve («gap») and a notification carrying a jump: each REFUSED by name, its words back', refused);
  await w.end();
  const r = start('remote', { env: { VIBESPACE_REMOTE_SID: 'remote-leg' } });
  await until(() => !!recOf(r.meta), 6000);
  ok(JSON.stringify(((recOf(r.meta) || {}).caps || {}).jumpLevels) === '["now"]', 'a wrapper whose program runs on another machine adverts «now» alone (r19526): by force there needs an act of that machine\'s agent, and is not built', (recOf(r.meta) || {}).caps);
  await r.end();
});

// ── PAGE: the REAL Codex normalizer; the words ──
section('PAGE — through the REAL Codex normalizer: the notice and the lost line; the page\'s words equal the wrapper\'s English', async (ok) => {
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const JK = require(path.join(REPO, 'src/jump-kill.js'));
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const t = (k, p = {}) => String(k).replace(/\{(\w+)\}/g, (_, n) => (n in p ? p[n] : `{${n}}`));
  const mm = new CodexMessageManager('cx-jump');
  const j1 = { level: 'now', sender: FROM, cliName: 'Codex' }, j2 = { level: 'now', sender: FROM, cliName: 'Codex', lost: 'bound' };
  for (const [j, text] of [[j1, JK.jumpNoticeText(j1)], [j2, JK.jumpLostText(j2)]]) mm.processLive({ type: 'event_msg', payload: { type: 'jump_notice', jump: j, text } });
  const drawn = mm.messages.filter((m) => m.noticeKind === 'jump').map((m) => m.content[0]);
  ok(drawn.length === 2 && drawn[0].jump.cliName === 'Codex' && !drawn[0].jump.lost && drawn[1].jump.lost === 'bound', 'two jump lines on the page — the act, then its loss by code — each with its facts (the program named as data)', drawn.map((c) => c.jump));
  ok(drawn.every((c) => NW.jumpNoticeWords(c.jump, t) === c.text), 'the page\'s words by code equal the wrapper\'s English (src/jump-kill.js: the same words every wrapper writes)', drawn.map((c) => [NW.jumpNoticeWords(c.jump, t), c.text]));
  mm.processLive({ type: 'event_msg', payload: { type: 'jump_result', did: 'lost', why: 'x' } });
  ok(!mm.messages.some((m) => m.noticeKind === 'unknown-record' || m.noticeKind === 'unknown-fields'), 'jump_result draws no card and no «unknown record» (the wrapper\'s answer to the hub, skipped by name)');
});

// ── HUB: the Codex reader settles with what the jump did ──
section('HUB — the Codex reader hands the ladder what the jump did (r13989: road (ii) tells a told jump by it)', async (ok) => {
  const CE = 'src/server/stdout/codex-events.js', CESRC = read(CE);
  const engineAny = new Proxy({}, { get: () => () => { } });
  const settleOf = async (CEm) => {
    const calls = [];
    const L = new Proxy({}, { get: (_, k) => (k === 'settleRpcDelivery' ? (cid, o) => { calls.push({ cid, ...o }); } : () => undefined) });
    let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write() { } };
    const S = { backend: 'codex', backendSessionId: 'th-hub', mode: 'chat' };
    CEm.create({ engine: engineAny, deliverRef: L, permissionRulesRef: null }).attach(S, 'w-hub', pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    if (feed) feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'peer_message_result', ok: true, mode: 'queued', jump: { level: 'now', did: 'stopped' } } }) + '\n');
    await sleep(40);
    return calls;
  };
  const real = await settleOf(require(path.join(REPO, CE)));
  ok(real.length === 1 && real[0].cid === 'th-hub' && real[0].mode === 'queued' && real[0].did === 'stopped', 'the REAL Codex reader settles the jump\'s answer with its mode AND what it did (stopped: the receiver was told)', real);
  const cut = await settleOf(M.load(CE, editAnchor(CESRC, ", did: msg.payload.jump && typeof msg.payload.jump.did === 'string' ? msg.payload.jump.did : null }); }", ' }); }', CE), 'no-did'));
  ok(cut.length === 1 && cut[0].did === undefined, 'RED CONTROL (the reader without what it did, in a copy): the ladder cannot tell a told jump — the hub\'s own hand-back would say no line', cut);
  const LS = read('src/server/conversation-deliver.js');
  ok(/waitKey: `\$\{rpc\.s\.backend \|\| 'claude'\}:\$\{cid\}`, \.\.\.\(jumpServed \? \{ jump: \{ level: jumpServed, sender: /.test(LS), 'the rpc rung\'s queued note keeps the jump\'s level and sender (the entry the told mark and the hub\'s line read)');
});

// ── M1: the interrupt refused after the answer went (r14080 M1) ──
// r14701 (3a): the refused scene's facts, each under ONE ceiling (it ends a hung scene, never judges one) — not seen: NOT FORMED by name.
// Both copies are formed by FACTS read after the scene (r14723: the answer «stopped», the turn's own end, the person's message begun; the
// product's hand-back) — with the stand-in playing the source's add rule, the person's message added while the wrapper still read the
// jump row's short turn running starts at its add on the idle thread (the kit's UTC first-try red at ca4727042)
const FACT_CEIL_MS = 30000;
async function refusedScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_REFUSE: 'turn/interrupt', CODEX_WEBUI_JUMP_STOP_MS: '4000' } });
  await w.up();
  const ran = await w.running('HOLDMS-900- the turn that refuses the interrupt');
  w.send(frame('now'));
  const formed = {};
  formed.answered = await until(() => !!answer(w), FACT_CEIL_MS);
  formed.stopped = !!answer(w) && !!answer(w).jump && answer(w).jump.did === 'stopped';   // r14711: the wrapper's chain (add, list, reorder, update) finished inside the 900 ms turn: lined, «stopped»
  formed.turnEnded = await until(() => w.events('task_complete').length >= 1, FACT_CEIL_MS);   // the turn ends by itself
  w.send(person('P-after the order fence', 'm-fence'));   // r14090 Q6: an ORDER, not a sleep — a row left standing drained at the turn's end, before this
  formed.personBegan = await until(() => idxOf(w, 'working on: P-after') >= 0, FACT_CEIL_MS);
  return { w, ran, formed };
}
const unformedOf = (s) => Object.entries(s.formed || {}).filter(([, v]) => !v).map(([n]) => n);
async function refusedStopScene(tag, { script = undefined, then = { type: 'interrupt' } } = {}) {   // r14102: the jump's interrupt refused, then the person's own Stop of that turn — or `then`
  const w = start(tag, { script, env: { STAND_IN_REFUSE_ONCE: 'turn/interrupt' } });
  await w.up();
  const ran = await w.running('HOLD-S the turn the person stops after a refused jump');
  w.send(frame('now'));
  await until(() => !!back(w) && !!lostLine(w), 6000);
  w.send(then);
  await until(() => w.events('turn_aborted').length >= 1, 6000);
  return { w, ran };
}
section('M1 — the interrupt refused after «stopped» was said: the act ends by ONE road — the row deleted first, ONE hand-back, ONE more line; it never runs as well', async (ok) => {
  // r15440: the refusal's own line is held where it ALONE decides — no Stop after it (a Stop forgets the mark too): the person's /compact ends
  // the turn. READ, NOT MEASURED (r15453: for the offline Codex measure to confirm): Codex 0.177.3's source — codex-rs/core/src/session/handlers.rs
  // `compact` aborts the running turn as Replaced, session/review.rs the same, and codex-rs/app-server/src/bespoke_event_handling.rs
  // `handle_turn_interrupted` gives every abort the status Interrupted. The stand-in plays it.
  const COMPACT = person('/compact', 'm-compact');
  const [P0, C0, CR] = await Promise.all([refusedStopScene('refused-stop'), refusedStopScene('refused-compact', { then: COMPACT }), refusedStopScene('refused-compact-red', { then: COMPACT, script: mut('    if (!(await interruptTurn(meant))) { jumpStops.delete(meant); if (', '    if (!(await interruptTurn(meant))) { if (', 'refused-kept') })]);
  const [pa, ca, cr] = [P0, C0, CR].map((s) => s.w.events('turn_aborted')[0]);
  ok(P0.ran && !!pa && !pa.jump && methods(P0.w, 'turn/interrupt').length === 2, 'r14102: the jump\'s interrupt REFUSED stopped nothing — so the person\'s own later Stop of that same turn is drawn as the person\'s (its end names no jump)', pa);
  ok(C0.ran && !!ca && !ca.jump && methods(C0.w, 'turn/interrupt').length === 1 && methods(C0.w, 'thread/compact/start').length === 1, 'r15440: refused, then the person compacts while that turn runs — Codex ends it itself, as interrupted (0.177.3\'s source, session/handlers.rs compact; played by the stand-in), no Stop sent: its end names no jump', ca);
  ok(!!cr && !!cr.jump && methods(CR.w, 'turn/interrupt').length === 1, 'RED CONTROL (the refused turn left in the kept set, in a copy): the end Codex gave it is drawn as the jump\'s', cr);
  await P0.w.end(); await C0.w.end(); await CR.w.end();
  const [F0, FR] = await Promise.all([refusedScene('refused'), refusedScene('refused-red', { script: mut("    if (!(await interruptTurn(meant))) { jumpStops.delete(meant); if (jumpAct && jumpAct.entry === entry && !jumpAct.ended) await jumpEnd(entry, meant, unheardStop === meant ? 'nobody answered the stop' : 'the running turn refused the interrupt', 'bound'); }   // r14102: a refused interrupt stopped nothing — a later Stop of that turn is the person's own", '    await interruptTurn(meant);', 'refusal-unread') })]);
  // r14723 (round 375): THE FACT, NOT AN ORDER — the product's hand-back EXISTS (it is given only where the delete answered that it took the
  // row). The wrapper writes the turn's end at once from its read loop and the hand-back after the delete's await chain, so the two records'
  // order is no fact of the scene. The copy has no hand-back road: its formation is the answer «stopped» and the turn's end (above)
  F0.formed.handBack = answers(F0.w).some((p) => p.ok === false && p.text === TEXT);
  const { w, ran } = F0;
  const backs = answers(w).filter((p) => p.ok === false && p.text === TEXT), lines = notices(w).filter((x) => x.jump && x.jump.lost);
  if (unformedOf(F0).length) ok(false, unformedOf(F0).join(',') === 'handBack' ? 'M1 (the refusal read) — NO HAND-BACK: the order did not form, or the product gave none (its refusal road) — red either way, never a scene\'s accident' : `M1 (the refusal read) — NOT FORMED within ${FACT_CEIL_MS} ms: ${unformedOf(F0).join(', ')} (the scene's order, not a verdict)`, F0.formed);
  else {
    ok(ran && !!answer(w) && answer(w).jump.did === 'stopped' && methods(w, 'turn/interrupt').length === 1, 'the answer «stopped» went, then the interrupt was refused (the stand-in answered it with an error; the turn ran on)', answer(w));
    ok(backs.length === 1 && methods(w, 'thread/queue/delete').length === 1 && idxOf(w, 'working on: ' + TEXT) < 0 && idxOf(w, 'working on: ' + HEAD('now')) < 0 && idxOf(w, 'working on: P-after') >= 0, 'ONE hand-back with the queued row deleted first — and when the turn ended by itself the message did NOT run as well (the person\'s next message ran with nothing before it)', { backs: backs.length, deletes: methods(w, 'thread/queue/delete').length });
    ok(lines.length === 1 && lines[0].jump.lost === 'bound' && w.events('jump_result').filter((x) => x.did === 'lost').length === 1, 'the told receiver reads ONE more line (the running turn did not stop), said once', lines);
  }
  await w.end();
  const rb = answers(FR.w).filter((p) => p.ok === false && p.text === TEXT);
  const rJ = idxOf(FR.w, 'working on: ' + HEAD('now')), rP = idxOf(FR.w, 'working on: P-after');
  if (unformedOf(FR).length) ok(false, `RED CONTROL (the refusal unread, in a copy) — NOT FORMED within ${FACT_CEIL_MS} ms: ${unformedOf(FR).join(', ')} (the scene's order, not a verdict)`, { rb: rb.length, rJ, rP, formed: FR.formed });
  else ok(rb.length === 0 && rJ >= 0 && rP > rJ && !lostLine(FR.w), 'RED CONTROL (the refusal unread, in a copy): the row stands at the head and runs when the turn ends by itself, before the person\'s next message — the receiver, told it stopped the turn, reads nothing else', { rb: rb.length, rJ, rP });
  await FR.w.end();
});

// ── M2: a hand-back only when the row is known gone (r14080 M2) ──
async function keptScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_DEAF: '1', STAND_IN_REFUSE: 'thread/queue/delete', CODEX_WEBUI_JUMP_STOP_MS: '300' } });
  await w.up();
  const ran = await w.running('HOLDMS-1400- the deaf turn that ends by itself');
  w.send(frame('now'));
  await until(() => !!answer(w), 6000);
  await until(() => idxOf(w, 'working on: ' + HEAD('now')) >= 0, 6000);
  await sleep(200);
  return { w, ran };
}
section('M2 — past the bound the queued row cannot be deleted: NO hand-back — the message stays where it is, said, and runs ONCE', async (ok) => {
  const [K0, KR] = await Promise.all([keptScene('kept'), keptScene('kept-red', { script: mut("    } catch (e) { log(`jump: thread/queue/delete failed for ${entry.qid} (${(e && (e.code || e.message)) || 'error'}) — a fresh list says where it is`); unheardOf = !!e && e.rpcCode === undefined; }", "    } catch (e) { return 'gone'; }", 'gone-unknown') })]);
  const { w, ran } = K0;
  const kept = w.events('jump_result').find((x) => x.did === 'kept');
  ok(ran && methods(w, 'thread/queue/delete').length === 1 && methods(w, 'thread/queue/list').length >= 2 && !!kept && /could not be taken back/.test(kept.why), 'the bound asked the delete (refused) and a FRESH list still held the row: said — jump_result «kept», with why', kept);
  ok(!answers(w).some((p) => p.ok === false && p.text === TEXT) && !lostLine(w) && idxOf(w, 'working on: ' + HEAD('now')) >= 0, 'NO hand-back and no «did not run» line — the message stays and runs ONCE when the turn ends by itself');
  await w.end();
  ok(answers(KR.w).some((p) => p.ok === false && p.text === TEXT) && idxOf(KR.w, 'working on: ' + HEAD('now')) >= 0, 'RED CONTROL (a failed delete taken for gone, in a copy): the words go back AND the row still runs — one message delivered twice');
  await KR.w.end();
});

// ── M3: the act never outlives its cause (r14080 M3 / r14081 R1) ──
async function drainScene(tag, { script = undefined, refuse = false, silent = false } = {}) {
  const w = start(tag, { script, env: { ...RUN_BOUND_TEST, ...(refuse ? { STAND_IN_START_REFUSE_INTERRUPTED: '1' } : {}), ...(silent ? { STAND_IN_START_SILENT: '1' } : {}) } });   // r14701 (3b): no drain after the interrupt is the stand-in's default (0.177.3's source)
  await w.up();
  const ran = await w.running('HOLD-M the turn the jump stops');
  w.send(frame('now'));
  await until(() => !!answer(w), 6000);
  await until(() => idxOf(w, 'working on: ' + HEAD('now')) >= 0 || !!back(w), 2500);
  if (silent) return { w, ran };
  await until(() => w.events('task_complete').length >= 1 || !!back(w), 1500);   // the message's own turn over (or its words back): the thread idle again
  const ran2 = await w.running('HOLD-L a later long turn', 'm-later');   // a later «now»: does the act still stand?
  w.send(frame('now', TEXT + ' (later)', { jumpId: 'agent-groups:g-00000001:gm-2' }));
  await until(() => answers(w).filter((p) => p.jump).length >= 2, 6000);
  await sleep(100);
  return { w, ran, ran2 };
}
section('M3 — no drain after the interrupt (0.177.3\'s source, the stand-in\'s default): the wrapper starts the message\'s own row; a refused start ends the act by its one road; a later «now» stops again', async (ok) => {
  const [S0, SF, SR, SS, SSR] = await Promise.all([drainScene('nodrain'), drainScene('nodrain-refused', { refuse: true }), drainScene('nodrain-red', { script: mut('if (ended) jumpRunBound(entry); else jumpStopBound(entry); }', 'if (!ended) jumpStopBound(entry); }', 'no-run-bound') }),
    drainScene('silent', { silent: true }), drainScene('silent-red', { silent: true, script: mut("  // r14090 Q5: THE START's SUCCESS IS ITS TURN's WITNESS (the answer's shape is not established): no turn of it within the bound ⇒ the act's end\n", '  if (asString(r?.turn?.id)) { actOff(entry); return; }\n', 'answer-trusted') })]);
  const starts = methods(S0.w, 'thread/queue/start');
  ok(S0.ran && starts.length >= 1 && /^qs-/.test(String(starts[0].params.queuedSubmissionId || '')), 'the turn it meant ended by the interrupt and the app-server started nothing: past the bound the wrapper starts the message\'s OWN row (thread/queue/start naming it — never the whole queue)', starts.map((r) => r.params));
  ok(idxOf(S0.w, 'working on: ' + HEAD('now')) >= 0 && !back(S0.w), 'the message ran (its own turn began: the act ended) — nothing handed back');
  const p2 = answers(S0.w).filter((p) => p.jump)[1];
  ok(S0.ran2 && !!p2 && p2.jump.did === 'stopped', 'a LATER «now» stops the running turn again — the act ended with its cause', p2);
  await S0.w.end();
  const b = back(SF.w), line = lostLine(SF.w), f2 = answers(SF.w).filter((p) => p.jump)[1];
  ok(!!b && methods(SF.w, 'thread/queue/start').length >= 1 && methods(SF.w, 'thread/queue/delete').length >= 1 && idxOf(SF.w, 'working on: ' + HEAD('now')) < 0 && !!line && line.jump.lost === 'unstarted' && /its turn did not start after the stop/.test(line.text), 'the start REFUSED — the STAND-IN\'s OWN refusal (an interrupted thread), NOT one 0.177.3 gives: its start has no Interrupted check, and its one refusal (a start while a turn is active or pending) no turn of this scene can form (r14701 (3b) line 7) — kept as a failure road the wrapper must keep: the act ends by its one road — the row deleted, ONE hand-back, ONE more line (its turn did not start)', { b, line });
  ok(!!f2 && f2.jump.did === 'stopped', '…and a later «now» stops again', f2);
  await SF.w.end();
  const r2 = answers(SR.w).filter((p) => p.jump)[1];
  ok(idxOf(SR.w, 'working on: ' + HEAD('now')) < 0 && !methods(SR.w, 'thread/queue/start').length && !!r2 && r2.jump.did === 'ran', 'RED CONTROL (no bound after the stop, in a copy): the message never runs, and a later «now» reads «another jump is acting» and stops nothing', r2);
  await SR.w.end();
  const sb = back(SS.w), sl = lostLine(SS.w);
  ok(methods(SS.w, 'thread/queue/start').length === 1 && !!sb && !!sl && sl.jump.lost === 'unstarted' && idxOf(SS.w, 'working on: ' + HEAD('now')) < 0, 'r14090 Q5: the start ANSWERED and began nothing (the stand-in) — judged by its turn\'s witness, not the answer: the act ends by its one road, the words back, one more line', { sb, sl });
  await SS.w.end();
  ok(methods(SSR.w, 'thread/queue/start').length === 1 && !back(SSR.w) && idxOf(SSR.w, 'working on: ' + HEAD('now')) < 0, 'RED CONTROL (the answer\'s field taken for the turn, in a copy): the act ends in silence — the message never runs and nothing goes back');
  await SSR.w.end();
});

// ── M4: no interrupt unless the message stands first (r14080 M4) ──
async function unplacedScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_REFUSE: 'thread/queue/reorder' } });
  await w.up();
  const ran = await w.running('HOLD-U the long thing');
  w.send(person('HOLD-V the person\'s next thing, queued', 'm-v'));
  await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-v'), 6000);
  w.send(frame('now'));
  await until(() => !!answer(w) && listAfter(w, 'thread/queue/reorder'), 6000);   // r14090 Q6: an ORDER — the refresh after the frame's last call
  return { w, ran };
}
async function headListScene(tag, { script = undefined } = {}) {   // r14090 Q3: a jump not placed, then one that is
  const w = start(tag, { script, env: { STAND_IN_REFUSE_ONCE: 'thread/queue/reorder', ...RUN_BOUND_TEST } });   // r14701 (3b) line 8: B's turn begins by the wrapper's own start
  await w.up();
  const ran = await w.running('HOLD-H the long thing');
  w.send(person('HOLD-P the person\'s row', 'm-h'));
  await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-h'), 6000);
  w.send(frame('now', TEXT + ' (A)', { jumpId: 'agent-groups:g-00000001:gm-a' }));
  await until(() => answers(w).filter((x) => x.jump).length >= 1, 6000);
  w.send(frame('now', TEXT + ' (B)', { jumpId: 'agent-groups:g-00000001:gm-b' }));
  await until(() => answers(w).filter((x) => x.jump).length >= 2 && (idxOf(w, 'working on: HOLD-P') >= 0 || idxOf(w, 'working on: ' + TEXT + ' (A)') >= 0), 8000);
  return { w, ran };
}
section('M4 — the reorder refused: the message does not stand first, so NOTHING is stopped — the head line leaves, the answer says it runs in its place', async (ok) => {
  const [U0, UR, H0, HR] = await Promise.all([unplacedScene('unplaced'), unplacedScene('unplaced-red', { script: mut('  if (placed && entry.qid && runs()) {', '  if (entry.qid && runs()) {', 'stop-unplaced') }),
    headListScene('headlist'), headListScene('headlist-red', { script: mut('  if (!placed) { const i = jumpsQueued.indexOf(entry.cid); if (i >= 0) jumpsQueued.splice(i, 1); }', '  if (false) { }', 'kept-in-head') })]);
  const { w, ran } = U0;
  const p = answer(w);
  ok(ran && methods(w, 'thread/queue/reorder').length === 1 && !methods(w, 'turn/interrupt').length && !!p && p.jump.did === 'ran' && p.jump.first === false, 'the reorder was asked and refused: NO turn/interrupt — the answer says it runs in its place (did «ran», not first)', p);
  ok(!updOf(w).length && !notices(w).length, 'r14090 Q4: its plain words stand as queued — no head line was ever set (no update), and no notice claims a stop', updOf(w).map(userText));
  await w.end();
  ok(methods(UR.w, 'turn/interrupt').length === 1 && notices(UR.w).some((x) => x.jump && !x.jump.lost), 'RED CONTROL (the stop not gated on its place, in a copy): the turn is stopped and the notice says it runs now — while the person\'s row stands first');
  await UR.w.end();
  { const hw = H0.w, a = answers(hw).filter((x) => x.jump), iB = idxOf(hw, 'working on: ' + HEAD('now')), iP = idxOf(hw, 'working on: HOLD-P'), iA = idxOf(hw, 'working on: ' + TEXT + ' (A)');
    ok(a.length === 2 && a[0].jump.did === 'ran' && a[0].jump.first === false && a[1].jump.did === 'stopped' && iB >= 0 && iP > iB && (iA < 0 || iA > iP), 'r14090 Q3: A, not placed («in its place»), stays out of the head list — the next jump B goes first and the person\'s row keeps its place ahead of A', { a: a.map((x) => x.jump), iB, iP, iA });
    await hw.end(); }
  { const hr = HR.w, iA = idxOf(hr, 'working on: ' + TEXT + ' (A)'), iP = idxOf(hr, 'working on: HOLD-P');
    ok(iA >= 0 && (iP < 0 || iA < iP), 'RED CONTROL (A left in the head list, in a copy): the next jump\'s reorder moves A ahead of the person\'s row although its answer said «in its place»', { iA, iP });
    await hr.end(); }
});

// ── TWO jumps at once (r14080 (i)) ──
async function twoScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_DEAF: '1' } });
  await w.up();
  const ran = await w.running('HOLDMS-900- the long thing');
  w.k.stdin.write(JSON.stringify(frame('now')) + '\n' + JSON.stringify(frame('now', TEXT + ' (second)', { jumpId: 'agent-groups:g-00000001:gm-2' })) + '\n');   // one write: two frames
  await until(() => answers(w).filter((p) => p.jump).length >= 2, 6000);
  await until(() => w.events('task_started').length >= 3, 5000);   // the long turn, then the two messages' own
  await sleep(100);
  return { w, ran };
}
section('TWO — two jumps at once: the frames are taken one at a time — ONE interrupt, ONE notice «stopped», the second right behind the first', async (ok) => {
  const [T0, TR] = await Promise.all([twoScene('two'), twoScene('two-red', { script: mut('      const turn = jumpTurnstile.then(take, take);', '      const turn = take();', 'no-turnstile') })]);
  const { w, ran } = T0;
  const ps = answers(w).filter((p) => p.jump);
  ok(ran && ps.length === 2 && ps.filter((p) => p.jump.did === 'stopped').length === 1 && ps.filter((p) => p.jump.did === 'ran').length === 1, 'one answer «stopped», the other «ran» (behind it: nothing more to stop)', ps.map((p) => p.jump));
  ok(methods(w, 'turn/interrupt').length === 1 && notices(w).filter((x) => x.jump && !x.jump.lost).length === 1, 'ONE interrupt and ONE notice for the one stop', notices(w));
  const iA = idxOf(w, 'working on: ' + HEAD('now')), iB = idxOf(w, 'working on: ' + TEXT + ' (second)');
  ok(iA >= 0 && iB > iA, 'the first runs first, the second right behind it', { iA, iB });
  await w.end();
  const rs = answers(TR.w).filter((p) => p.jump);
  ok(rs.filter((p) => p.jump.did === 'stopped').length === 2 && notices(TR.w).filter((x) => x.jump && !x.jump.lost).length === 2, 'RED CONTROL (each frame taken as it comes, in a copy): both read the same running turn — two notices «stopped» for one stop', rs.map((p) => p.jump));
  await TR.w.end();
});

// ── DRAWN: the end of a turn a jump stopped (r14080 (ii), fence 2) ──
section('DRAWN — a turn a jump stopped: its record names the jump; no «Interrupted» of the person\'s on the page (Codex, Claude); the Codex reader ends that turn under the jump\'s mark', async (ok) => {
  const w = start('drawn', { env: RUN_BOUND_TEST });   // r14701 (3b) line 8: the message's turn begins by the wrapper's own start
  await w.up();
  await w.running('HOLD-W the turn the jump stops');
  w.send(frame('now'));
  await until(() => w.events('turn_aborted').length >= 1 && idxOf(w, 'working on: ' + HEAD('now')) >= 0 && w.events('task_complete').length >= 1, 6000);   // the message's own turn over: the thread idle
  const ab = w.events('turn_aborted')[0];
  ok(!!ab && !!ab.jump && ab.jump.level === 'now', 'the jump-stopped turn\'s turn_aborted names the jump (the page and the hub read it)', ab);
  await w.running('HOLD-X the person stops this one', 'm-x');
  w.send({ type: 'interrupt' });
  await until(() => w.events('turn_aborted').length >= 2, 6000);
  ok(w.events('turn_aborted').length === 2 && !w.events('turn_aborted')[1].jump, 'a person\'s own Stop\'s turn_aborted names none', w.events('turn_aborted'));
  w.send(person('Y the person\'s next turn, after the Stop', 'm-y'));   // r14085 (4): one more real turn — the one a stopped turn's wall must never reach
  await until(() => w.events('task_complete').length >= 2, 6000);
  await w.end();
  const CMR = 'src/codex-message-manager.js';
  const RECS = w.recs.slice();   // r14090 Q6: THIS RUN's OWN RECORDS — the real wrapper's, fed to the normalizer and the hub's reader
  const cancels = (MM) => { const mm = new MM('cx-drawn-' + Math.random().toString(36).slice(2)); for (const r of RECS) { try { mm.processLive(r); } catch { } } return mm.messages.filter((m) => m.status === 'interrupted').length; };
  ok(cancels(require(path.join(REPO, CMR)).CodexMessageManager) === 1, 'the REAL Codex normalizer over this run\'s own records: the jump-stopped turn draws NO «Interrupted» (the person\'s own cancel\'s row — the jump\'s notice is that stop\'s line); the person\'s Stop draws its one');
  ok(cancels(M.load(CMR, editAnchor(read(CMR), " && !(event.jump && typeof event.jump === 'object')) {", ') {', CMR), 'cancel-row').CodexMessageManager) === 2, 'RED CONTROL (the Codex normalizer without the mark, in a copy): the same records draw the jump\'s stop as the person\'s own cancel');
  // (the Claude normalizer's same rule is legged in scripts/test-claude-jump.mjs over ITS real wrapper's records)
  const CE = 'src/server/stdout/codex-events.js', CESRC = read(CE);
  const endsOf = async (CEm) => {
    const ends = [];
    // the engine's turn-end CONTRACT kept by the spy: noteTurnEnd reads the turn's wall signals and clears them (usage-pool-engine.js
    // noteTurnEnd: `session._turnWallSigs = []`) — so where a signal is SEEN is which turn's end judges it
    const engine = new Proxy({}, { get: (_, k) => (k === 'noteTurnEnd' ? (s, rec) => { ends.push({ mark: s._turnJumpStop === true, type: rec && rec.payload ? rec.payload.type : null, sigs: (s._turnWallSigs || []).length }); s._turnWallSigs = []; } : () => { }) });
    const L = new Proxy({}, { get: (_, k) => (k === 'noteTurnEnded' ? () => { ends.push({ delivery: true }); } : () => undefined) });   // the delivery's turn end (the Claude reader's own)
    let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write() { } };
    const S = { backend: 'codex', backendSessionId: 'th-drawn', mode: 'chat' };
    CEm.create({ engine, deliverRef: L, permissionRulesRef: null }).attach(S, 'w-drawn', pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    let starts = 0;
    for (const r of RECS) {   // r14090 Q6: the run's own records, in their order
      if (feed) feed(JSON.stringify(r) + '\n');
      if (r && r.type === 'event_msg' && r.payload && r.payload.type === 'task_started' && ++starts === 3) S._turnWallSigs = [{ at: Date.now(), key: 'slot-x', bucket: 'fiveHour' }];   // a wall signal filed in the turn the PERSON stops
    }
    await until(() => ends.filter((x) => x.delivery).length >= 4, 2000);   // four turn ends reached the reader (an event, not a sleep)
    const turnEnds = ends.filter((x) => !x.delivery);
    const firstEnd = ends.findIndex((x) => x.delivery);
    return { ends: turnEnds, all: ends, deliveryFirst: firstEnd >= 0 && ends[firstEnd + 1] && ends[firstEnd + 1].type === 'turn_aborted', markAfter: S._turnJumpStop === true };
  };
  const real = await endsOf(require(path.join(REPO, CE)));
  ok(real.ends.length === 4 && real.ends[0].type === 'turn_aborted' && real.ends[0].mark === true && real.ends[1].type === 'task_complete' && real.ends[1].mark === false && real.ends[2].type === 'turn_aborted' && real.ends[2].mark === false && real.ends[2].sigs === 1 && real.ends[3].type === 'task_complete' && real.ends[3].sigs === 0 && !real.markAfter && real.all.filter((x) => x.delivery).length === 4 && real.deliveryFirst, 'the REAL Codex reader over this run\'s own records: at the jump-stopped turn\'s end, the delivery\'s turn end once, then the engine\'s turn end under the mark (r14090: the side effects the Claude reader\'s end has — the lane settled, the per-turn state cleared, the pool\'s evaluation, noteRecovered, the stopped-by cleared — are that one function\'s; a walled one keeps its wall and arms no continue, U3\'s onWalledTurn read); the mark dies at the next record, the message\'s own turn ends unmarked; r14085 (4): the turn the PERSON stopped ends HERE too, unmarked — the wall signal filed in it is seen at ITS end, and the next turn\'s end sees none (a wall of a turn a person stopped never arms a continue of another turn; as the claude reader ends every turn at its result)', real);
  const cut = await endsOf(M.load(CE, editAnchor(CESRC, "            try { noteTurnEnd?.(session, msg); } catch { /* an aborted turn: the turn end as task_complete's */ }\n", '', CE), 'no-jump-end'));
  ok(cut.ends.length === 2 && cut.ends.every((x) => x.type === 'task_complete'), 'RED CONTROL (the reader without the branch, in a copy): neither stopped turn ends its own state — their walls ride into the next turn\'s end, the one the engine reads', cut);
  const jumpOnly = await endsOf(M.load(CE, editAnchor(CESRC, "          if (msg.type === 'event_msg' && msg.payload?.type === 'turn_aborted') {\n", "          if (msg.type === 'event_msg' && msg.payload?.type === 'turn_aborted' && msg.payload.jump && typeof msg.payload.jump === 'object') {\n", CE), 'jump-only-end'));
  ok(jumpOnly.ends.length === 3 && !jumpOnly.ends.some((x) => x.type === 'turn_aborted' && x.mark === false) && jumpOnly.ends[2].type === 'task_complete' && jumpOnly.ends[2].sigs === 1, 'RED CONTROL (only a jump\'s stop ends its turn — the line as it stood at f163ae76c, in a copy): the turn the person stopped ends nothing — the find: its wall signal is seen at the NEXT turn\'s end, which the engine judges walled', jumpOnly);
});

// ── r14303: A COMMAND MAY STILL RUN (the owner's «A 先写明一句», 主开发 r14302) — Codex alone, only when a command of the stopped turn ran ──
const RUNNING_EN = 'A command that turn started may still be running in the background.';
section('STILL RUNNING (r14302 / r14303) — a turn stopped with a command still running says it may still run; with none, nothing more; Codex alone; three languages', async (ok) => {
  const NOW_FACT = "    if (commandOpenIn(meant)) entry.cmdRunning = true;   // r14303: «now» only (a kill ends the command, measured): the turn it stops has a command still running";
  const [C0, C1, C2, CR] = await Promise.all([
    nowScene('run-cmd', { text: 'HOLD-CMD the long thing', env: RUN_BOUND_TEST }),   // r14701 (3b) line 8: the message's turn begins by the wrapper's own start
    nowScene('run-cmd-ended', { text: 'HOLD-CMDEND the long thing', env: RUN_BOUND_TEST }),
    nowScene('run-none', { env: RUN_BOUND_TEST }),
    nowScene('run-cmd-red', { text: 'HOLD-CMD the long thing', env: RUN_BOUND_TEST, script: mut(NOW_FACT, '', 'no-cmd-fact') }),
  ]);
  const nOf = (S) => notices(S.w).find((x) => x.jump && !x.jump.lost);
  const n0 = nOf(C0), n1 = nOf(C1), n2 = nOf(C2), nr = nOf(CR);
  ok(!!n0 && n0.jump.cmdRunning === true && n0.text === `Jumped — ${FROM} stopped the running turn: what it already did stays, and the message runs now. ${RUNNING_EN}`, 'THE WRAPPER: a «now» that stops a turn with a command still running — the notice says it may still run, right after the stop\'s own sentence (the fact cmdRunning)', n0);
  ok(!!n1 && !n1.jump.cmdRunning && !n1.text.includes(RUNNING_EN), 'a turn whose command ENDED before the stop: nothing more is said', n1);
  ok(!!n2 && !n2.jump.cmdRunning && !n2.text.includes(RUNNING_EN), 'a turn that ran no command: nothing more is said', n2);
  ok(!!nr && !nr.jump.cmdRunning && !nr.text.includes(RUNNING_EN), 'RED CONTROL (the fact dropped, in a copy): a turn with a command still running — the notice says nothing of it', nr);
  for (const S of [C0, C1, C2, CR]) await S.w.end();
  // THE CODEX READER's own interrupted row (a person's Stop)
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const ev = (p) => ({ type: 'event_msg', payload: p });
  const call = (id) => ({ type: 'response_item', payload: { type: 'function_call', name: 'exec_command', call_id: id, arguments: JSON.stringify({ cmd: 'sleep 60' }) } });
  const out = (id) => ({ type: 'response_item', payload: { type: 'function_call_output', call_id: id, output: 'done' } });
  const begin = (t) => ev({ type: 'task_started', turn_id: t }), stop = (t) => ev({ type: 'turn_aborted', turn_id: t });
  const rowsOf = (MM, recs) => { const mm = new MM('cx-run'); for (const r of recs) mm.processLive(JSON.parse(JSON.stringify(r))); return mm.messages.filter((m) => m.role === 'system' && m.status === 'interrupted'); };
  const has = (rows) => rows.length === 1 && rows[0].content[0].text === 'Interrupted' && rows[0].content[0].commandRunning === true;
  const none = (rows) => rows.length === 1 && rows[0].content[0].text === 'Interrupted' && !('commandRunning' in rows[0].content[0]);
  const R1 = rowsOf(CodexMessageManager, [begin('t1'), call('c1'), stop('t1')]);
  ok(has(R1), 'THE CODEX READER: a person\'s Stop with a command call of the turn still open — its own «Interrupted» row carries the fact', R1);
  const R2 = rowsOf(CodexMessageManager, [begin('t1'), call('c1'), out('c1'), stop('t1')]);
  const R3 = rowsOf(CodexMessageManager, [begin('t1'), stop('t1')]);
  const R4 = rowsOf(CodexMessageManager, [begin('t1'), call('c1'), begin('t2'), stop('t2')]);
  ok(none(R2) && none(R3) && none(R4), 'no fact for a command that ended before the Stop, for a turn that ran none, nor for an EARLIER turn\'s open call', { R2, R3, R4 });
  const RREL = 'src/codex-message-manager.js';
  const RED_R = M.load(RREL, editAnchor(read(RREL), ", ...(this._cmdOpen.size ? { commandRunning: true } : {}) }],", ' }],', RREL), 'no-row-fact').CodexMessageManager;
  ok(none(rowsOf(RED_R, [begin('t1'), call('c1'), stop('t1')])), 'RED CONTROL (the reader\'s fact dropped, in a copy): the row of a Stop with a command still running says nothing of it');
  // THE CLAUDE READER never sets it (Codex alone, by the harness's reader)
  const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
  const cm = new MessageManager('cl-run');
  for (const r of [
    { type: 'assistant', message: { id: 'm-run', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_run', name: 'Bash', input: { command: 'sleep 60' } }] }, uuid: 'u-run-1' },
    { type: 'result', subtype: 'error_during_execution', is_error: true, uuid: 'u-run-2' },
  ]) cm.processLive(r);
  const cRows = cm.messages.filter((m) => m.role === 'system' && m.status === 'interrupted');
  ok(cRows.length === 1 && !('commandRunning' in (cRows[0].content[0] || {})), 'THE CLAUDE READER\'s interrupted row never carries it — a Bash call open at its Stop included', cRows);
  // THE PAGE: the words, three languages; the page's English equals the wrapper's; the kill's notice never takes it
  const JK = require(path.join(REPO, 'src/jump-kill.js'));
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const t = (k, p = {}) => String(k).replace(/\{(\w+)\}/g, (_, n) => (n in p ? p[n] : `{${n}}`));
  const jN = { level: 'now', sender: FROM, cliName: 'Codex', cmdRunning: true }, jK = { level: 'kill', sender: FROM, cliName: 'Codex', cmdRunning: true };
  ok(NW.jumpNoticeWords(jN, t) === JK.jumpNoticeText(jN) && JK.jumpNoticeText(jN).endsWith(RUNNING_EN), 'the page\'s words for a «now» notice with the fact equal the wrapper\'s English, the sentence last', [NW.jumpNoticeWords(jN, t), JK.jumpNoticeText(jN)]);
  ok(!JK.jumpNoticeText(jK).includes(RUNNING_EN) && !NW.jumpNoticeWords(jK, t).includes(RUNNING_EN), 'the KILL\'s notice never takes the sentence (a kill ends the command, measured)');
  const mm2 = new CodexMessageManager('cx-run-n');
  mm2.processLive({ type: 'event_msg', payload: { type: 'jump_notice', jump: jN, text: JK.jumpNoticeText(jN) } });
  const drawn = mm2.messages.filter((m) => m.noticeKind === 'jump').map((m) => m.content[0]);
  ok(drawn.length === 1 && drawn[0].jump.cmdRunning === true, 'the facts kept on the page\'s row (jumpNoticeFacts)', drawn);
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  ok(ZH[RUNNING_EN] === '该回合启动的命令可能仍在后台运行。' && JA[RUNNING_EN] === 'そのターンが開始したコマンドは、バックグラウンドで実行され続けている可能性があります。', 'the three dictionaries hold the owner\'s sentence — en the key, zh and ja its words, verbatim');
  // the renderer's one line under the row (src/lib/chat-renderers.js appendCommandRunning, the branch that already adds lines there)
  const bv = path.join(REPO, 'src/lib/build-version.js');
  if (!fs.existsSync(bv)) fs.writeFileSync(bv, "// GENERATED at build (gitignored) — stand-in written by test-codex-jump\nexport const BUILD_VERSION = 'test';\n");
  const CRN = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href);   // imported BEFORE the stub document (its module listens on the real one at load)
  const hadDoc = 'document' in globalThis, doc0 = globalThis.document;
  globalThis.document = { createElement: () => ({ className: '', textContent: '' }) };
  try {
    const lines = (c) => { const el = { kids: [], appendChild(x) { this.kids.push(x); return x; } }; CRN.appendCommandRunning(el, c); return el.kids; };
    const l1 = lines(R1[0].content[0]), l2 = lines(R2[0].content[0]), l3 = lines(cRows[0].content[0]);
    ok(l1.length === 1 && l1[0].textContent === RUNNING_EN && /chat-command-running/.test(l1[0].className) && l2.length === 0 && l3.length === 0, 'THE PAGE: ONE line under the Codex row that carries the fact (its words the sentence); none under a row without it, nor under the Claude reader\'s', { l1, l2, l3 });
  } finally { if (hadDoc) globalThis.document = doc0; else delete globalThis.document; }
});

// ── r14953 (item 2): A PERSON's STOP CROSSING A «now» — the turn a jump marked, stopped by the person too, is drawn as the person's ──
// The order BY CONSTRUCTION (r14967 P1): the stand-in answers every interrupt at once and ends the turn at the SECOND interrupt naming it
// ($STAND_IN_INTERRUPT_END_AT=2) — the jump's leaves it running, so the person's Stop comes while that turn still runs: its sweep hands
// the jump's row back (the jump's «did not run» line) and its own interrupt names the same turn and ends it. Two turn/interrupt requests
// naming one turn are the scene's formation fact (NOT FORMED by name otherwise). The product: the turn's end carries NO jump mark, and
// the REAL Codex normalizer over this run's own records draws ONE «Interrupted»; the jump's notice and its «did not run» line stay.
// RED in a copy with the release's line (the mark kept): the end is the jump's, no «Interrupted».
// THE KEPT CASE (r14967 P2): the sweep cannot take the jump's row back (every thread/queue/delete refused) — the jump's act still
// stands for that turn, so the act itself marks its end (jumpMeantEnded) and it is the jump's (no «Interrupted»); RED in a copy that
// does not read the act there.
async function crossScene(tag, { script = undefined, kept = false } = {}) {
  const w = start(tag, { script, env: { STAND_IN_INTERRUPT_END_AT: '2', CODEX_WEBUI_JUMP_STOP_MS: '60000', ...(kept ? { STAND_IN_REFUSE: 'thread/queue/delete' } : {}) } });
  await w.up();
  const ran = await w.running('HOLD-C the turn a jump and then the person stop');
  w.send(frame('now'));
  const formed = { stopped: await until(() => !!answer(w) && answer(w).jump.did === 'stopped', 6000) };
  w.send({ type: 'interrupt' });   // the person's Stop, the jump's interrupt answered and its turn still running
  formed.ended = await until(() => w.events('turn_aborted').length >= 1, 6000);
  if (kept) formed.refused = await until(() => w.events('queue_op_result').some((r) => r.op === 'remove' && r.ok === false && r.reason === 'error'), 6000);   // the row stayed
  else formed.dropped = await until(() => !!back(w) && !!lostLine(w), 6000);   // the sweep handed the jump's row back, said
  const ints = methods(w, 'turn/interrupt');
  formed.crossed = ints.length === 2 && !!ints[0].params.turnId && ints[1].params.turnId === ints[0].params.turnId;
  return { w, ran, formed };
}
section('STOP CROSSES A «now» (r14953) — the person\'s Stop of a turn a jump marked: that turn\'s end is the person\'s — ONE «Interrupted»; the jump\'s notice and its «did not run» line stay', async (ok) => {
  const CROSS_LINE = '      if (stopTurnId) jumpStops.delete(stopTurnId);\n';
  const [X0, XR, K0, KR] = await Promise.all([crossScene('cross'), crossScene('cross-red', { script: mut(CROSS_LINE, '', 'stop-keeps-jump-mark') }),
    crossScene('cross-kept', { kept: true }), crossScene('cross-kept-red', { kept: true, script: mut('[jumpMeantEnded(jumpDone), jumpStops.delete(jumpDone)].some(Boolean)', '[jumpMeantEnded(jumpDone), jumpStops.delete(jumpDone)][1]', 'act-unread-at-the-end') })]);
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const drawn = (w) => { const mm = new CodexMessageManager('cx-cross-' + Math.random().toString(36).slice(2)); for (const r of w.recs.slice()) { try { mm.processLive(r); } catch { } } return { cancels: mm.messages.filter((m) => m.status === 'interrupted').length, jumps: mm.messages.filter((m) => m.noticeKind === 'jump').length }; };
  const unformed = (s) => Object.entries(s.formed).filter(([, v]) => !v).map(([k]) => k);
  if (unformed(X0).length) ok(false, `STOP CROSSES A «now» — NOT FORMED: ${unformed(X0).join(', ')} (the scene's facts, not a verdict)`, X0.formed);
  else {
    const ab = X0.w.events('turn_aborted')[0], d = drawn(X0.w);
    ok(X0.ran && !ab.jump && d.cancels === 1, 'a person\'s Stop crossing a «now» takes that turn\'s end as the PERSON\'s: no jump mark on its end, and the REAL Codex normalizer draws ONE «Interrupted»', { ab, d });
    ok(d.jumps >= 2 && !!lostLine(X0.w) && lostLine(X0.w).jump.lost === 'stop', '…the jump\'s notice and its «did not run» line (a Stop dropped it) stay — both true', d);
  }
  await X0.w.end();
  if (unformed(XR).length) ok(false, `STOP CROSSES A «now» RED — NOT FORMED: ${unformed(XR).join(', ')}`, XR.formed);
  else { const ab = XR.w.events('turn_aborted')[0], d = drawn(XR.w);
    ok(!!ab.jump && d.cancels === 0, 'RED CONTROL (the release\'s line, the jump\'s mark kept, in a copy): the turn\'s end is the jump\'s — the person\'s own Stop draws no «Interrupted»', { ab, d }); }
  await XR.w.end();
  // r14967 P2: THE KEPT CASE — the jump's act still stands for the turn (its row could not be taken back): the mark stays
  if (unformed(K0).length) ok(false, `STOP CROSSES A «now», KEPT — NOT FORMED: ${unformed(K0).join(', ')}`, K0.formed);
  else { const ab = K0.w.events('turn_aborted')[0], d = drawn(K0.w);
    ok(K0.ran && !!ab.jump && d.cancels === 0 && !(lostLine(K0.w) && lostLine(K0.w).jump.lost === 'stop'), 'the KEPT case: the sweep could not take the jump\'s row back, so the jump\'s act still stands when that turn ends — the end is the jump\'s (no «Interrupted», no «did not run» line)', { ab, d }); }
  await K0.w.end();
  if (unformed(KR).length) ok(false, `STOP CROSSES A «now», KEPT RED — NOT FORMED: ${unformed(KR).join(', ')}`, KR.formed);
  else { const ab = KR.w.events('turn_aborted')[0], d = drawn(KR.w);
    ok(!ab.jump && d.cancels === 1, 'RED CONTROL (the act not read at the end, in a copy): a turn the jump\'s act still stands for — its end drawn «Interrupted» though the jump\'s row stays to run', { ab, d }); }
  await KR.w.end();
});

await runSections(SECTIONS, [[0, 1, 6], [2, 3, 4, 5, 7], [8, 9, 10, 11, 12, 13]], ok);
{ const met = ALL.filter((w) => w.inputLost && w.inputLost.length).map((w) => ({ scene: path.basename(w.d), met: w.inputLost }));
  ok(met.length === 0, `every frame a leg wrote went to a wrapper still to read it (${ALL.length} scenes; r14570 / r14630 (h))`, met); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
