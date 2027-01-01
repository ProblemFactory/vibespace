#!/usr/bin/env node
// A PERMISSION MODE THAT WAS PICKED AND NOT ANSWERED YET (src/mode-asked.js, src/server/press-road.js askedBack / askedAgain).
//   ① the record follows the picks: there as the line goes, or waits for a bridge, and off it with the answer, the refusal or the loss
//   ② the hub starts anew before the answer: the pick stands as it stood, so what the hub does by itself goes by it from the first line on; the narrower mode is asked for once more, and its answer ends it
//   ③ it was answered, or refused, while no hub listened: taken out of what the program said, or out of the mode that its wrapper's file names; a wider one without an answer is given up, and said
//   ④ what nobody typed waits for a pick that is on its way, by every door it goes in
// FAST, in process: the real roads, stream readers and doors over scripts/lib/bridge-world.mjs; RED CONTROLS: copies with ONE edit.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, require, read, sleep, until, giveConsoleBack, PRESS, ROAD, REAL, copyOf, inTurn, askOf, bridge, M } from './lib/bridge-world.mjs';
const { ok, report } = checker(), J = JSON.stringify, MA = require(path.join(REPO, 'src/mode-asked.js'));
const WIDE = 'bypassPermissions', acks = (w) => w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => [f.ok, f.undelivered === true, f.mode].join(' ')).join();

/** the record of a conversation, and the presses' road wired to it as server.js does */
const withRecord = (w, K, rec = {}) => {
  w.rec = rec; w.s.sockName = 'cw-' + w.id; w.s.backendSessionId ||= 'conv-of-' + w.id;
  const road = { activeSessions: w.act, reattachLocalPty: w.E.reattachLocalPty, ptyQuietSince: w.E.ptyQuietSince };
  K.PR.install({ road, buffersDir: path.join(path.dirname(w.sock), '..', 'buffers'), heldBack: () => 0, adapterOf: (b) => K.adapterRegistry.get(b), broadcast: (s, i, m) => w.frames.push(JSON.parse(J(m))),
    patch: async (sock, p) => { for (const [k, v] of Object.entries(p)) if (v === undefined) delete w.rec[k]; else w.rec[k] = JSON.parse(J(v)); return true; } });
  return w;
};
const modes = (w) => (w.rec.modeAsked || []).map((r) => r.mode).join(), allows = (K, w) => K.D.judge(w.s, askOf('R9', 'T9')) !== null;
/** a conversation under `mode`; the hub that had `rec` is gone, this one takes it up: its ring, its wrapper's file, then the connection */
const takenUp = async (K, { rec, ring = '', runs = null, backend = 'claude', mode = WIDE, also = () => { }, program = 'named' }) => {
  const w = withRecord(inTurn(K, { backend, acks: program, mode }), K, rec); w.s.buffer = ring; delete w.s._pendingModeReqs;
  K.PR.askedBack(w.s, w.id, rec.modeAsked, runs); const first = allows(K, w); also(w); K.PR.askedAgain(w.s, w.id); await sleep(8); return Object.assign(w, { first });
};
const answer = (id, ok = true) => J({ type: 'control_response', response: { subtype: ok ? 'success' : 'error', request_id: id, ...(ok ? {} : { error: 'no' }) } }) + '\n';

console.log('① the record');
{
  const w = withRecord(inTurn(REAL, { mode: WIDE }), REAL); await sleep(2); REAL.PR.pressMode(w.s, w.id, REAL.adapter, 'default', 'w1', { person: true }); await sleep(3);
  const row = (w.rec.modeAsked || [])[0], id = [...w.s._pendingModeReqs.keys()][0];
  ok(row && row.mode === 'default' && row.id === id && row.person === true && row.at > 0 && !('by' in row), 'a pick is on the record as its line goes: the mode, the id it is answered by, when, and that a person made it', w.rec);
  w.s.pty.say(JSON.parse(answer(id))); await sleep(5); ok(w.rec.modeAsked === null && w.s._permissionMode === 'default', 'its answer takes it off', w.rec); w.done();
  const l = withRecord(inTurn(REAL, { mode: 'default', acks: null }), REAL); await sleep(2); l.deaf(); REAL.PR.pressMode(l.s, l.id, REAL.adapter, 'plan'); await sleep(3); const waits = modes(l); await until(() => acks(l) !== '', 2500); await sleep(3);
  ok(waits === 'plan' && l.rec.modeAsked === null && acks(l) === 'false true plan', 'one that waits for a bridge is on it too, and is off it where it was lost and said', { waits, rec: l.rec, acks: acks(l) }); l.done();
  const c = withRecord(inTurn(REAL, { backend: 'codex', acks: 'plain', mode: 'full-access' }), REAL); await sleep(2); c.deaf(); REAL.PR.pressMode(c.s, c.id, REAL.adapterRegistry.get('codex'), 'read-only', undefined, { person: true }); await sleep(3);
  ok(modes(c) === 'read-only' && c.rec.modeAsked[0].id === null && c.rec.modeAsked[0].person === true, 'a program that names no id: the pick is on the record before its line went', c.rec); c.done();
  const many = MA.readRows([null, 'x', { mode: 7 }, { mode: 'a b' }, { mode: 'plan', id: 5, at: 'x' }, ...Array.from({ length: 12 }, (_, i) => ({ mode: 'm' + i, id: 'r' + i, at: i }))], 50);
  ok(many.length === MA.KEPT && MA.readRows('x').length === 0 && J(MA.readRows([{ mode: 'plan', id: 5, at: 'x' }], 50)) === J([{ id: null, mode: 'plan', at: 0, person: false }]), 'a record that was written over by something else is read for what it is, and never grows', many.length);
  ok(J([1, 23, 25].map((h) => MA.readRows([{ id: 'r', mode: 'plan', at: Date.now() - h * 3600e3, person: true }]).length)) === J([1, 1, 0]), 'a pick that stood unanswered for more than a day is none any more, also one that has an id: a hub that knows nothing of this list may have been here since, and the person picked anew');
}

console.log('② the hub starts anew before the answer');
const REC = (o = {}) => ({ permissionMode: WIDE, modeAsked: [{ id: 'req-1', mode: 'default', at: Date.now() - 4000, person: true, ...o }] });
{
  const w = await takenUp(REAL, { rec: REC() }), again = w.prog.lines.join(), id = [...w.s._pendingModeReqs.keys()].pop(), still = allows(REAL, w);
  w.s.pty.say(JSON.parse(answer(id))); await sleep(6);
  ok(w.first === false && still === false, 'the person left the mode that lets everything through: from the first line on nothing is let through by the hub itself', { first: w.first, still });
  ok(again === 'set_permission_mode default' && w.s._permissionMode === 'default' && w.s._pendingModeReqs.size === 0 && w.rec.modeAsked === null, 'the mode is asked for once more, and its answer ends it', { again, mode: w.s._permissionMode, rec: w.rec }); w.done();
  const none = await takenUp(REAL, { rec: { permissionMode: WIDE } }); ok(none.first === true && none.prog.lines.length === 0, 'nothing was picked: the mode that stands counts as before, and nothing is asked', none.prog.lines); none.done();
  const FORGETS = copyOf('a-start-forgets', { [PRESS]: [["const rows = MA.readRows(kept); if (!rows.length || session.mode !== 'chat') return;", 'return; const rows = [];']] }), r = await takenUp(FORGETS, { rec: REC() });
  ok(r.first === true && r.prog.lines.length === 0, 'RED CONTROL (the record is not read back): the pick does not stand, and is not asked for again', { first: r.first, lines: r.prog.lines }); r.done();
}

console.log('③ it came to its end while no hub listened');
{
  const yes = await takenUp(REAL, { rec: REC(), ring: answer('req-0', false) + answer('req-1') }); ok(yes.first === false && yes.s._permissionMode === 'default' && yes.rec.permissionMode === 'default' && yes.rec.modeAsked === null && !yes.prog.lines.length && acks(yes) === 'true false default', 'answered: the mode is the run\'s, on the record too, and nothing is asked again', { mode: yes.s._permissionMode, rec: yes.rec, lines: yes.prog.lines, acks: acks(yes) }); yes.done();
  const no = await takenUp(REAL, { rec: REC({ mode: 'plan' }), ring: answer('req-1', false) }); ok(no.s._permissionMode === WIDE && no.s._pendingModeReqs.size === 0 && no.rec.modeAsked === null && allows(REAL, no) && !no.prog.lines.length, 'refused: the mode that runs stays, and nothing waits for it any more', { rec: no.rec }); no.done();
  const live = await takenUp(REAL, { rec: REC(), also: (w) => w.s.pty.say(JSON.parse(answer('req-1'))) }); ok(live.s._permissionMode === 'default' && !live.prog.lines.length, 'answered in what is caught up at the connection: the same, by the stream\'s own reader', { mode: live.s._permissionMode, lines: live.prog.lines }); live.done();
  const wide = await takenUp(REAL, { mode: 'default', rec: { permissionMode: 'default', modeAsked: [{ id: 'req-1', mode: WIDE, at: Date.now() - MA.ANSWER_MS + 1000, person: true }] } }), early = acks(wide), stands = wide.s._pendingModeReqs.size; await until(() => acks(wide) !== '', 2500); await sleep(3);
  ok(early === '' && stands === 1 && !wide.prog.lines.length && wide.s._permissionMode === 'default' && wide.rec.modeAsked === null && acks(wide) === `false true ${WIDE}`, 'a wider mode without an answer: no start of a hub sets one; it has its time as while the hub runs, then it is given up, and every window hears that it does not hold', { early, lines: wide.prog.lines, acks: acks(wide) }); wide.done();
  const coming = await takenUp(REAL, { mode: 'default', rec: { permissionMode: 'default', modeAsked: [{ id: 'req-1', mode: WIDE, at: Date.now(), person: true }] } }); coming.s.pty.say(JSON.parse(answer('req-1'))); await sleep(6);
  ok(coming.s._permissionMode === WIDE && acks(coming) === `true false ${WIDE}` && !coming.prog.lines.length, '…and its answer, on its way as the hub began, is heard: what the windows say is what runs', { mode: coming.s._permissionMode, acks: acks(coming) }); coming.done();
  const two = await takenUp(REAL, { rec: { permissionMode: WIDE, modeAsked: [{ id: 'req-1', mode: 'default', at: Date.now() - 5000, person: true }, { id: 'req-2', mode: 'plan', at: Date.now() - 4000, person: true }] }, ring: answer('req-1') });
  ok(two.s._permissionMode === 'default' && two.prog.lines.join() === 'set_permission_mode plan', 'two picks, the first answered: that one holds, and the second is asked for once more', { mode: two.s._permissionMode, lines: two.prog.lines }); two.done();
  const CX = (at, mode = 'read-only') => ({ permissionMode: 'yolo', modeAsked: [{ id: null, mode, at: Date.now() - at, person: true }] });
  const named = await takenUp(REAL, { backend: 'codex', program: 'plain', mode: 'yolo', rec: CX(5000), runs: 'read-only' }); ok(named.s._permissionMode === 'read-only' && named.rec.permissionMode === 'read-only' && named.rec.modeAsked === null && !named.prog.lines.length, 'a program that names no id: the mode that its wrapper\'s file names is the answer', { mode: named.s._permissionMode, rec: named.rec }); named.done();
  const unheard = await takenUp(REAL, { backend: 'codex', program: 'plain', mode: 'yolo', rec: CX(5000), runs: 'yolo' }); ok(unheard.prog.lines.length === 1 && unheard.s._permissionMode === 'yolo', '…and where that file names the mode of before, the narrower one is asked for once more', unheard.prog.lines); unheard.done();
  const old = await takenUp(REAL, { backend: 'codex', program: 'plain', mode: 'yolo', rec: CX(MA.ANSWER_MS + 1000), runs: 'yolo' }); ok(!old.prog.lines.length && old.rec.modeAsked === null, 'an old one that no program took is none any more', old.prog.lines); old.done();
  const ANY = copyOf('asks-a-wider-one', { [PRESS]: [['&& narrowerIn(session)(last.mode, session._permissionMode)) {', ') {']] }), a = await takenUp(ANY, { mode: 'default', rec: { permissionMode: 'default', modeAsked: [{ id: 'req-1', mode: WIDE, at: Date.now(), person: true }] } });
  ok(a.prog.lines.join() === `set_permission_mode ${WIDE}`, 'RED CONTROL (whichever it is): a start of the hub would set a wider mode', a.prog.lines); a.done();
}

console.log('④ what nobody typed waits for it');
{
  const ROOT = scratch('mode-asked-words'), D = 'src/server/conversation-deliver.js'; let n = 0; const real = require(path.join(REPO, D));
  const posts = async (DV, { ends = true, retry = false } = {}) => {
    const w = withRecord(inTurn(REAL, { mode: WIDE, acks: 'named' }), REAL), cid = w.s.claudeSessionId = w.s.backendSessionId = 'c-' + (++n), got = [], dir = path.join(ROOT, 'd' + n); fs.mkdirSync(dir, { recursive: true }); w.s._isStreaming = false;
    const deliver = DV.create({ dataDir: dir, activeSessions: w.act, serverSetting: () => undefined, modeWaitMs: ends ? undefined : 120, peerMsg: { findPeer: () => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async () => { got.push(w.s._permissionMode); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) }, emitPeerCard() { }, authorizeSpend: () => ({ ok: true, identity: { key: 'k' } }), noteSpend() { }, releaseSpend() { w.back = (w.back || 0) + 1; }, getHosts: () => ({}), getConvIndex: () => ({ ownerHost: () => null }), log() { } });
    REAL.PR.pressMode(w.s, w.id, REAL.adapter, 'default', 'w1', { person: true }); const id = [...w.s._pendingModeReqs.keys()][0];
    const sent = deliver.deliverToConversation(cid, 'a word of another', { kind: 'peer', spendReason: 'peer-message', fromName: 'beta', ...(retry ? { retry: { producer: 'job' } } : {}) }); await sleep(12); const early = got.length;
    if (ends) w.s.pty.say(JSON.parse(answer(id))); const r = await sent; deliver.closeRetries?.(); w.done(); return { early, got: got.join(), ok: r.ok, phase: r.phase || null, parked: r.parked === true };
  };
  const a = await posts(real); ok(J(a) === J({ early: 0, got: 'default', ok: true, phase: null, parked: false }), 'a message for another\'s turn goes in behind the answer: that turn runs in what was picked', a);
  const never = await posts(real, { ends: false }), kept = await posts(real, { ends: false, retry: true }); ok(never.got === '' && never.ok === false && never.phase === 'mode' && kept.got === '' && kept.parked === true, 'no answer comes: nothing is written, whoever sent it hears why, and what has a park of its own is tried again from there', { never, kept });
  const src = read(D), R = M.load(D, anchored(src, '      { const no = await modeFirst(); if (no) return no; }\n', '', 'goes-past'), 'goes-past'), b = await posts(R); ok(b.early === 1 && b.got === WIDE, 'RED CONTROL (it is not asked): the message goes before the answer', b);
  const doors = [...src.matchAll(/peerMsg\.postToPeer\(/g)].map((m) => src.slice(Math.max(0, m.index - 9000), m.index)), asks = doors.map((t) => /modeFirst\(\)|modeSettles\(/.test(t)); ok(doors.length === 2 && asks.every(Boolean), 'every place that posts into a program\'s own inbox asks first (a new one is red here)', asks);
  fs.rmSync(ROOT, { recursive: true, force: true });
}
giveConsoleBack();
report('test-mode-asked');
process.exit(process.exitCode || 0);
