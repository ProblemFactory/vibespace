#!/usr/bin/env node
// STOP GOES BY A ROAD THAT KNOWS WHETHER IT ARRIVED, ITS SECOND SUITE (row B-54e3's follow, 主开发 r15374): sections ⑧, ⑪ and ⑬ of test-press-road, moved word for word (lane
// bl-ci, 主开发 r18795: that suite read 11.2 s of a quick test's ten). The scenes drive src/server/press-road.js with the real parts of scripts/lib/bridge-world.mjs, as there.
//   ⑧ the product's own stop: done and said once it was read, no page told; taking a person's place it stays the person's; the engine's own function:
//     its policy line and «turn stopped» only then, a lost one said and its mark back
//   ⑪ the ladder, the end of the process, an end under way, another machine, another harness and the turn mark its reader sets
//   ⑬ a rewind (row B-437e): written now or not at all, and once: read twice it would cut twice. No bridge that spoke: refused, at the confirm too
// RED CONTROLS: copies of the product with ONE edit. PURE of processes: a process number here is one no process can hold, and it has no recorded
// birth, so the second step is SAID where it would signal (src/adapters/claude-code.js) — that sentence is what the legs read.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, require, read, M, realTimeout, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, ROAD, PRESS, REAL, copyOf, inTurn, world } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const LOST = 'stop-undelivered';
const cut = (src, from, to) => { const a = src.indexOf(from), z = src.indexOf(to, a); if (a < 0 || z < 0) throw new Error(`not in the file: ${from}`); return src.slice(a, z).trim(); };

console.log('— ⑧ the product\'s own stop —');
{
  const own = (w) => { const got = []; w.stop({ origin: 'fallback-stop', read: () => got.push('read'), lost: (why, runs) => got.push(runs ? 'lost, its turn runs' : 'lost'), replaced: () => got.push('replaced') }); return got; };
  const w = inTurn(); await sleep(2); const got = own(w), at = got.join(); await until(() => got.length > 0, 500);
  ok(at === '' && got.join() === 'read' && /fallback-stop/.test(w.first.written[0]) && w.marks() === 'false,true', 'done once the program read it, by its own name; the turn is not «stopped by the person»', { at, got, frame: w.first.written[0] }); w.done();
  const l = inTurn(REAL, { acks: null }); await sleep(2); const lost = own(l); await until(() => lost.length > 0, 2500);
  ok(lost.join() === 'lost, its turn runs' && l.codes() === '' && l.second() === 0, 'lost: its asker is told, no page is, nothing is signalled', { lost, told: l.told() }); l.done();
  const p = inTurn(); p.deaf(); p.stop(); const over = own(p), b = p.s.pty; b.connect(); await until(() => over.length > 0, 500);
  ok(p.lines() === 'interrupt' && over.join() === 'read' && p.marks() === 'true,true', 'in the place of a person\'s that waited: one Stop goes, and the turn is stopped by the person', { lines: p.lines(), marks: p.marks() }); p.done();
  // THE ENGINE's OWN FUNCTION, by its own text, over this road
  const ENGINE = read('src/server/usage-pool-engine.js');
  const fallback = async (src, acks, then = () => { }) => {
    const v = inTurn(REAL, { acks }), notices = []; await sleep(2);
    new Function('harnessDeclares', 'harnessSetting', 'SFW', 'adapterRegistry', 'presses', 'broadcastToSession', 'i18nKey', `${cut(src, 'function maybeStopOnFallback(', '\n// SyncStore imported')}\nreturn maybeStopOnFallback;`)(
      () => true, () => true, { fileGoverns: () => false }, REAL.adapterRegistry, () => REAL.PR, (s, i, m) => notices.push(m), (x) => x)(v.s, v.id, 'model-a', 'model-b');
    const x = { at: [v.lines(), notices.length, v.s._fallbackStopFired].join() }; then(v);
    x.fired = v.s._fallbackStopFired; await until(() => notices.length > 0 || v.s._fallbackStopFired === false || v.codes() !== '', 2500);
    v.done(); return { ...x, end: v.s._fallbackStopFired, lines: v.lines(), keys: notices.map((n) => n.key.split(':')[0]).join(), n: notices[0] };
  };
  const f1 = await fallback(ENGINE, 'named'), f2 = await fallback(ENGINE, null), f3 = await fallback(ENGINE, null, (v) => { v.s._isStreaming = false; });
  ok(f1.at === 'interrupt,0,true' && /^interrupt,./.test(f1.lines) && f1.keys === 'fallback-stop' && /turn stopped/.test(f1.n.text) && f1.end === true, 'the engine on a forbidden fallback: «turn stopped» and its policy line only once the Stop was read', f1);
  ok(f2.at === 'interrupt,0,true' && f2.lines === 'interrupt' && f2.keys === 'fallback-not-stopped' && f2.end === false && f2.n.text.includes('(model-a → model-b)') && /did not reach the agent\. It still runs\.$/.test(f2.n.text) && f2.n.i18n.params.to === 'model-b', '…lost: the conversation\'s windows are told that it runs on, no policy line goes, and a later fallback of this turn may be stopped', f2);
  ok(f3.keys === '' && f3.end === false, '…lost when its turn was over: nothing to say of it', f3);
  const f4 = await fallback(ENGINE, null, (v) => v.stop()), r2 = await fallback(anchored(ENGINE, 'if (!runs) return;', 'return;', 'only the journal'), null), r4 = await fallback(anchored(ENGINE, "replaced: again, ", '', 'its mark stays'), null, (v) => v.stop());
  ok(f4.fired === false && f4.keys === '' && r4.fired === true, 'a person\'s Stop takes its place before it was read: its mark is back; RED (it is not told): no later fallback of this turn is stopped', { f4, r4 });
  ok(r2.keys === '' && r2.end === false, 'RED (only the journal has it): the turn runs on the forbidden model and no window says so', r2);
  ok(['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(f2.n.i18n.key)}: "`)), 'its sentence is in zh and ja', f2.n.i18n.key);
}

console.log('— ⑪ the ladder, an ended process, another machine, another harness —');
{
  const w = inTurn(); w.first.end(); await until(() => !!w.s._ladder && !w.s.pty, 500); w.stop(); const none = w.s.pty === null; await until(() => spawned.length === 1, 1000); spawned[0]?.connect();
  ok(none && w.lines() === 'interrupt' && w.codes() === '', 'pressed between two bridges of the re-attach ladder: it goes at its connect (the release dropped it in silence)', w.lines()); w.done();
  const g = inTurn(); setNextBridge(() => { const b = bridge({ prog: g.prog }); realTimeout(() => b.end(), 1); return b; });
  g.first.end(); await until(() => !!g.s._ladder && !g.s.pty, 500); g.stop(); await until(() => g.s._ladder && g.s._ladder.stopped, 4000);
  const first = g.codes(); g.stop();
  ok(first === LOST && g.codes() === `${LOST},${LOST}` && g.marks() === 'false,false', 'the ladder stopped: said then, and at each later press', g.codes()); g.done();
  const d = inTurn(), dead = d.deaf(); d.stop(); fs.rmSync(d.sock, { force: true }); dead.end({ exitCode: 0 });
  ok(d.codes() === '' && d.lines() === '', 'the process ended while it waited: nothing to say about a Stop', d.told()); d.done();
  const far = inTurn(); Object.assign(far.s, { host: 'h1', socketPath: null }); far.prog.acks = null; await sleep(2); far.stop(); await sleep(HEAL_MS * 2);
  ok(far.lines() === 'interrupt' && far.second() === 0 && far.codes() === '' && spawned.length === 0, 'another machine\'s conversation: written, never healed, never signalled from here, and nothing is claimed', { lines: far.lines(), told: far.told() }); far.done();
  // a restored conversation whose attach still waits: its first use opens the bridge, never under an end that is under way
  const restored = (K, mark) => {
    const v = inTurn(K); let opened = 0;
    Object.assign(v.s, { pty: null, _attachPending: () => { opened++; v.on(bridge({ prog: v.prog })).connect(); }, ...mark });
    v.stop(); K.PR.pressMode(v.s, v.id, K.adapter, 'plan'); const x = [opened, v.lines(), v.frames.filter((f) => f.type === 'error' || f.type === 'permission-mode-ack').length, v.marks(), v.s._pendingModeReqs.size].join(' | '); v.done(); return x;
  };
  const used = restored(REAL, {}), under = [{ _ending: Promise.resolve() }, { _endState: 'not-proven-gone' }].map((m) => restored(REAL, m)), ru = restored(copyOf('under-an-end', { [ROAD]: [['  if (ending(session)) return', '  if (false) return']] }), { _ending: Promise.resolve() });
  ok(used.startsWith('1 | interrupt,set_permission_mode plan | 0 |') && under.every((x) => x === '0 |  | 0 | false,false | 0'), 'a Stop and a mode are its first use and open its bridge; while it is being ended, or was, they open none and nothing is claimed', { used, under });
  ok(ru.startsWith('1 |'), 'RED (the end is not asked): a bridge is attached under the end', ru);
  // the turn's mark as the Codex reader sets it: a queued message's turn began after the press
  const marked = async (K) => {
    const v = inTurn(K, { backend: 'codex', acks: null }), ev = (...types) => v.first.say(...types.map((type) => ({ type: 'event_msg', payload: { type, turn_id: 't1' } }))); Object.assign(v.s, { _isStreaming: false, _turnOpenedAt: 0 });
    ev('task_started'); const at = v.s._turnOpenedAt > 0 && v.s._isStreaming === true; v.first.say({ type: '_stdin_ack' });   // this wrapper is one that says it read a line
    await sleep(2); K.PR.pressStop(v.s, v.id, K.adapterRegistry.get('codex'), { person: true }); await sleep(2); ev('task_complete', 'task_started');
    await until(() => spawned.length > 0, 1500); spawned[0]?.connect(); await until(() => v.codes() !== '' || v.prog.lines.length > 1, 1500); v.done(); return { at, lines: v.lines(), codes: v.codes(), marks: v.marks() };
  };
  const m1 = await marked(REAL), rm = await marked(copyOf('any-codex-turn', { [PRESS]: [['still: () => sameTurn(session, mark),', 'still: null,']] }));
  ok(m1.at && m1.lines === 'interrupt' && m1.codes === LOST && m1.marks === 'false,false', 'a Codex conversation, by the mark its own reader sets: the next turn is not stopped by the old press, and that is said', m1);
  ok(rm.lines === 'interrupt,interrupt' && rm.codes === '', 'RED (its turn is not asked): it is', rm);
  const cx = inTurn(REAL, { acks: 'plain' }), codex = REAL.adapterRegistry.get('codex'); cx.deaf();
  REAL.PR.pressStop(cx.s, cx.id, codex, { person: true }); cx.s.pty.connect(); await sleep(HEAL_MS);
  ok(cx.lines() === 'interrupt' && cx.codes() === '' && spawned.length === 0, 'a harness whose Stop has no id: its wrapper\'s word on any line ends it', { lines: cx.lines(), told: cx.told() }); cx.done();
}

console.log('— ⑬ a rewind: now or not at all, and once —');
{
  const DOOR = 'src/server/rewind-requests.js', DSRC = read(DOOR), RQ = require(path.join(REPO, DOOR)), uuid = (n) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const door = (from, to, tag) => M.load(DOOR, anchored(DSRC, from, to, tag), tag).requestRewind;
  const talked = async (more) => { const w = world(REAL, more); await sleep(2);   // its bridge's first byte is not read in the millisecond of what follows
    w.s._normalizer.messages.push({ id: 'p1', role: 'user', uuid: uuid(1), content: [{ type: 'text', text: 'ask' }] }, { id: 'a1', role: 'assistant', uuid: uuid(2), content: [{ type: 'text', text: 'done' }] }); return w; };
  const ask = (w, dryRun = false, ofDoor = RQ.requestRewind) => { const r = ofDoor({ session: w.s, msgId: 'p1', lastSeenUuid: uuid(1), by: { kind: 'human' }, reqId: 'rw-road', dryRun }); return r.ok ? 'ok' : r.reason; };
  const LINE = 'rewind_conversation';
  const w = await talked({ acks: 'named' }), said = [ask(w, true), w.prog.lines.join(), ask(w), w.prog.lines.join()]; await sleep(HEAL_MS * 2);
  ok(said.join('|') === `ok||ok|${LINE}` && w.prog.lines.join() === LINE && spawned.length === 0 && !!w.s._rewindOut, 'a bridge that spoke: asked first, nothing is written; pressed, its line goes, once', { said, lines: w.prog.lines, heals: spawned.length }); w.done();
  // the bridge took it and nothing ever came back: healed for what comes next, the line never written again
  const silent = async (ofDoor) => { const x = await talked(); ask(x, false, ofDoor); await until(() => spawned.length > 0, 1200); spawned[0]?.connect(); await sleep(HEAL_MS); const got = { lines: x.prog.lines.join(), heals: spawned.length, again: (spawned[0]?.written || []).length }; x.done(); return got; };
  const dead = await silent(), alone = await silent(door('  rewindWritten(session);\n', '', 'not-looked-after'));
  ok(dead.lines === LINE && dead.heals === 1 && dead.again === 0, 'nothing comes back from a bridge that had spoken: it is opened again, and the rewind is not written a second time', dead);
  ok(alone.heals === 0, 'RED (the bridge that took it not looked after): it stays dead for the next message too', alone);
  // the files' press of the same confirm (src/server/rewind-files-door.js) goes by the same two
  const FILES = 'src/server/rewind-files-door.js', { filesRequestOf } = require(path.join(REPO, 'src/rewind-files.js'));
  const files = async (mod, more, over) => { const x = await talked(more); if (over) x.on(bridge({ prog: x.prog })); const asked = mod.askCli(x.s, filesRequestOf(uuid(1)), { timeoutMs: 20000 });
    if (!over) { await until(() => spawned.length > 0, 600); spawned[0]?.connect(); await sleep(HEAL_MS); } const got = { lines: x.prog.lines.join(), heals: spawned.length, again: (spawned[0]?.written || []).length, said: (await asked).why }; x.done(); return got; };
  const back = await files(require(path.join(REPO, FILES))), backAlone = await files(M.load(FILES, anchored(read(FILES), '  rewindWritten(session);\n', '', 'files-not-looked-after'), 'files-not-looked-after')), nowhere = await files(require(path.join(REPO, FILES)), {}, true);
  ok(back.lines === 'rewind_files' && back.heals === 1 && back.again === 0 && back.said === 'no-answer' && nowhere.lines === '' && nowhere.said === 'not-connected', 'the files\' press: nothing comes back from a bridge that had spoken ⇒ opened again, the line not written a second time; on one that never spoke nothing is written, and it is said', { back, nowhere });
  ok(backAlone.lines === 'rewind_files' && backAlone.heals === 0, 'RED (the bridge that took the files\' press not looked after): it stays dead for the next message too', backAlone);
  // no bridge that forwards it
  const refused = async (set, ofDoor) => { const x = await talked(), b = set(x) || x.s.pty, got = [ask(x, true, ofDoor), ask(x, false, ofDoor), b ? b.written.length : 0, !!x.s._rewindOut].join(); return { x, b, got }; };
  const never = await refused((x) => x.on(bridge({ prog: x.prog }))); never.b.connect(); const then = [ask(never.x), never.x.prog.lines.join()].join(); never.x.done();
  ok(never.got === 'not-connected,not-connected,0,false' && then === `ok,${LINE}`, 'a bridge that never spoke: refused by name, at the confirm and at the press, nothing written and none on its way; once it speaks the next press goes', { got: never.got, then });
  const cut = await refused((x) => x.on(bridge({ prog: x.prog })), door('  if (closed) return no(closed);\n', '', 'road-unasked')); cut.x.done();
  ok(cut.got === 'ok,ok,1,true' && cut.x.prog.lines.length === 0, 'RED (the road not asked): written into the bridge that forwards nothing, and the page waits for its answer', { got: cut.got, lines: cut.x.prog.lines });
  const between = await refused((x) => { x.s.pty = null; x.s._ladder = { tries: 1 }; }), behind = await refused((x) => { x.s._bridgeHeldInputs = { pty: x.s.pty, replaying: true, lines: ['x'] }; }), over = await refused((x) => { x.s.pty = null; x.s._ladder = { stopped: 'the process is gone' }; }), ended = await refused((x) => { x.s.pty = null; x.s._endState = 'not-proven-gone'; });
  for (const x of [between, behind, over, ended]) x.x.done();
  // another machine's conversation whose link is down by the wrapper's own word: it would hold the line and send it at the reconnect, whenever that is
  const BOUND = REAL.IR.LINK_WORD_MS, word = (state, age) => (x) => { x.s._remoteState = { state, attempts: 2, at: Date.now() - age }; };
  const link = await refused(word('reconnecting', 0)), road = { activeSessions: new Map(), ptyQuietSince: () => false };
  const asked = [REAL, copyOf('link-unread', { [ROAD]: [["  if (linkDown(session)) return 'not-connected';\n", '']] })].map((K) => K.IR.closedNow(link.x.s, road)); link.x.s._remoteState = null;
  const back2 = [ask(link.x), link.x.prog.lines.join()].join(); link.x.done();
  ok(link.got === between.got && back2 === `ok,${LINE}`, 'the link to its machine is down: «not connected», nothing written for the wrapper to send later; once it stands the next press goes', { got: link.got, back2 });
  ok(asked[0] === 'not-connected' && asked[1] === null, 'RED (the link\'s state not read): the press is written, held by the wrapper, and cuts at the reconnect', asked);
  // attached again with no byte after it (an idle program sends none): a wrapper that began before this says nothing of it, and the «connected» of a newer one can be lost (said while this hub starts). The word is said anew at every failed try, so an old one means that the last try stands
  const late = await refused(word('reconnecting', BOUND + 1000)), lateLines = late.x.prog.lines.join(), byAny = copyOf('link-any-age', { [ROAD]: [['if (linkDown(session)) return', 'if (session._remoteState) return']] }).IR.closedNow(late.x.s, road); late.x.done();
  const near = await refused(word('reconnecting', BOUND - 20000)), others = []; near.x.done();
  const ahead = await refused(word('reconnecting', -3600000)), staysYoung = copyOf('link-ahead', { [ROAD]: [['!(Math.abs(age) >= LINK_WORD_MS)', '!(age >= LINK_WORD_MS)']] }).IR.closedNow(ahead.x.s, road); ahead.x.done();
  const stepped = await refused(word('reconnecting', -20000)); stepped.x.done();
  for (const w of ['may-run', 'record-unread']) { const o = await refused(word(w, BOUND * 10)); others.push(o.got); o.x.done(); }
  ok(late.got === 'ok,ok,1,true' && lateLines === LINE, 'the link stands again and the program has said nothing since: past the bound the press goes, its line once', { got: late.got, lateLines });
  ok(byAny === 'not-connected', 'RED (the word taken at any age): an idle conversation whose link dropped once refuses every rewind until its program speaks', byAny);
  ok(ahead.got === late.got && stepped.got === link.got && staysYoung === 'not-connected', 'a word dated further ahead of this hub\'s clock than the bound counts as an old one, one of a clock that made a small step back as a young one; RED (ahead is always young): refused for as long as the clock stood ahead', { ahead: ahead.got, stepped: stepped.got, staysYoung });
  ok(near.got === link.got && others.every((g) => g === link.got), '…within the bound it is refused, and every other word stands at any age (a wrapper\'s last one, a record a restart could not read)', { near: near.got, others });
  // the ground of the bound: a wrapper that says the word again while a try hangs says it several times within it; for the others the longest wait between two tries, and behind it the time of one try: ssh gives up a silent link, or a machine's own link waits for its agent's update
  const WRAPPERS = ['data/bin/chat-wrapper.js', 'data/bin/codex-chat-wrapper.js'], again = WRAPPERS.map((f) => Number((/const LINK_AGAIN_MS = (\d+),/.exec(read(f)) || [])[1])), waits = WRAPPERS.map((f) => JSON.parse((/const delay = (\[[\d, ]+\])\[Math\.min\(\d, reconnectAttempts - 1\)\];/.exec(read(f)) || [0, '[]'])[1]));
  const DEVICE = read('src/agentd/client.js'), push = Number((/helloCeilingMs: (\d+),/.exec(DEVICE) || [])[1]), unit = /_unitCureMs = \{ read: (\d+), cure: (\d+), wait: (\d+) \}/.exec(DEVICE), hello = push + Number(unit[1]) + Number(unit[2]) + 2 * Number(unit[3]);
  ok(again.every((ms) => ms > 0 && 3 * ms < BOUND), 'both chat wrappers say the word again at least three times within the bound', { again, BOUND });
  ok(waits.every((w) => w.length > 1 && Math.max(...w) + hello + 60000 < BOUND) && hello > 120000, 'the bound covers the longest wait of both chat wrappers, a hello with its update behind it, and the dial after that', { waits, hello, BOUND });
  ok(between.got === 'not-connected,not-connected,0,false' && behind.got === between.got && over.got === 'stopped,stopped,0,false' && ended.got === over.got, 'between two tries of the re-attach, and while typed lines still go through a bridge just opened: «not connected»; a re-attach given up, an ended conversation: «stopped»', [between.got, behind.got, over.got, ended.got]);
}
giveConsoleBack();
report();
