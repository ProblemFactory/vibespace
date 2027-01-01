#!/usr/bin/env node
// WHAT WAS SAID WHILE NOBODY LISTENED IS HEARD, ONCE (src/heard-marks.js, src/server/heard-marks.js; the readers: src/server/boot-restore.js, src/server/session-stdout.js).
//   ① the place, PURE: the digests of the last lines, found again in a file that grew, was cut at its front, or has other lines beside them; which turn is how it stands
//   ② a hub that starts anew: a turn that ended, a question that was asked, a message that was handed back in between reach the readers, each once, before what comes live; started three times, still once
//   ③ a hub that was killed hears nothing again that something hung on
//   ④ a line that is made again with no start between: the same
//   ⑤ a long stretch is heard in pieces, one a turn of the loop, and what comes live waits behind it
//   ⑦ what follows from it is done by the gates of ever, and once: a limit met meanwhile is waited for and gone on from one time, however often the hub starts; a question in a conversation that runs without asking is answered, one behind a narrower mode that was picked is not
//   ⑧ what the hub knew of it at that place stands again: since when its turn runs and who began it, that a person stopped it, when one used it; over a start, a killed hub, and a line that is made again
//   ⑨ where neither its program nor its wrapper's file says whether its turn runs, that is what is told, and the file is asked again
//   ⑥ how its last turn ended counts for the conversation, however long ago (the real engine, pool and continue): a limit stops it and marks no account; what an older turn says does not
// FAST, in process: the real restore, the real bridge wiring, the real readers; the suite's own is the program behind the bridge, which writes each line into its file first. RED CONTROLS: copies with ONE edit.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, require, read, sleep, until, giveConsoleBack, bridge, setNextBridge, SS, REAL } from './lib/bridge-world.mjs';
const { ok, report } = checker(), J = JSON.stringify, PURE = 'src/heard-marks.js', KEEPER = 'src/server/heard-marks.js', BOOT = 'src/server/boot-restore.js';
const H = require(path.join(REPO, PURE)), HEARD = require(path.join(REPO, KEEPER)), SJ = require(path.join(REPO, 'src/said-journal.js')), M = mutantCopies('heard-marks', REPO), ROOT = scratch('heard-marks-world');
const at = (ms = 0) => new Date(Date.now() + ms).toISOString(), lines = (...r) => r.map((x) => (typeof x === 'string' ? x : J(x)) + '\n').join('');
const CX = { begin: (id, ms) => ({ timestamp: at(ms), type: 'event_msg', payload: { type: 'task_started', turn_id: id } }), end: (id, ms) => ({ timestamp: at(ms), type: 'event_msg', payload: { type: 'task_complete', turn_id: id } }), word: (t, ms) => ({ timestamp: at(ms), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: t }] } }),
  back: (t) => ({ timestamp: at(), type: 'event_msg', payload: { type: 'peer_message_result', ok: false, reason: 'stopped', text: t } }) };

console.log('① the place');
{
  const ear = H.createEar(), a = { type: 'assistant', n: 1 }, b = { type: 'user', n: '试' }, c = { type: 'result', n: 3 }; const s = lines(a, { type: '_letters', text: 'x' }, b); ear.take('\x1b[H\x1b[J' + s.slice(0, 20)); ear.take(s.slice(20).replace(/\n/g, '\r\n')); ear.take('{"type":"half');
  const file = (t) => Buffer.from(t, 'utf8'), whole = lines(a, b, c), p = H.placeIn(file(whole), ear.mark().lines);
  ok(ear.mark().lines.length === 2 && p === Buffer.byteLength(lines(a, b)), 'the line behind the last one that was heard, by bytes; a transport\'s own line, letters and a half line are none', { heard: ear.mark().lines.length, p });
  ok(H.placeIn(file(lines(b, c)), ear.mark().lines) === Buffer.byteLength(lines(b)) && H.placeIn(file(lines(a, { type: 'other' }, c)), ear.mark().lines) === Buffer.byteLength(lines(a)), 'the file was cut at its front, or its newest line was written over: the newest that is there counts');
  ok(H.placeIn(file(lines(c)), ear.mark().lines) === null && H.placeIn(file(''), ear.mark().lines) === null && H.placeIn(file(whole), []) === null && !/试/.test(J(ear.mark())), 'none of them there: no place, and nothing is guessed; what is kept has no word of the conversation');
  const m = ear.mark(), d = { type: 'result', n: 4 }, e2 = H.createEar(); e2.take(lines(a, c)); const ended = e2.mark();
  ok(m.end === null && H.goesOn(file(whole), m) === Buffer.byteLength(lines(a, b)) && H.goesOn(file(lines(c, d)), m) === 0 && H.goesOn(file(lines(c, d)), { lines: ['gone'], end: ended.end }) === 0 && H.goesOn(file(lines(c)), { lines: ['gone'], end: ended.end }) === null && H.goesOn(file(lines(c)), null) === null && H.goesOn(file(''), m) === null,
    'more was said than the file keeps: all that is there came behind what was heard; where its last turn is one that was heard, nothing is guessed', { m, ended });
  const many = H.createEar(); for (let i = 0; i < 50; i++) many.take(lines({ type: 'x', i })); ok(many.mark().lines.length === H.KEPT, 'no more than a few are kept');
  const whole3 = lines(CX.begin('1'), CX.end('1'), CX.begin('2'), CX.word('w'), CX.end('2'), { type: 'event_msg', payload: { type: 'token_count' } }), [x, y, z] = H.standing(whole3);
  ok(x + y + z === whole3 && /"1"/.test(x) && !/"2"/.test(x) && /"2"/.test(y) && !/"1"/.test(y) && /token_count/.test(z) && H.standing(lines(CX.end('1'), CX.begin('2')))[1] === '' && H.standing('')[1] === '', 'the last turn that ended stands by itself; behind one that runs, none does');
  const TRY = (o) => ({ type: 'event_msg', payload: { type: 'task_failed', ...o } }), half = lines(CX.begin('1'), TRY({ turn_id: '1', willRetry: true }), TRY({ in_turn: true }), CX.word('on')), e3 = H.createEar(); e3.take(half); const open = e3.mark().end; e3.take(lines(TRY({ turn_id: '1' })));
  ok(H.standing(half)[1] === '' && open === null && e3.mark().end !== null && H.standing(half + lines(TRY({ turn_id: '1' })))[1].startsWith(half.slice(0, 40)), 'an error in the middle of a turn, which the program tries again, is no end of it');
  const t = lines(...Array.from({ length: 300 }, (_, i) => ({ i, t: 'y'.repeat(900) }))), cut = H.slices(t); ok(cut.join('') === t && cut.length > 3 && cut.every((q) => q.endsWith('\n') && q.length <= H.SLICE) && H.slices('a'.repeat(200000)).length === 1, 'a long text in pieces of whole lines; a line is never cut');
}

// ── a hub over one folder: the real restore and the real bridge wiring, and the program behind it ──
let n = 0;
const BASE = { SS: require(path.join(REPO, SS)), BR: require(path.join(REPO, BOOT)), HEARD };
/** a chat's wrapper: what it says is in its file first, and with whoever is connected */
const wrapperIn = (dir, backend = 'codex') => {
  const sock = `cw-${++n}-1793300000001`, id = 'sess-' + sock.slice(3), buf = path.join(dir, 'buffers', id + '.buf');
  fs.writeFileSync(path.join(dir, 'sockets', sock), ''); fs.writeFileSync(buf, ''); fs.writeFileSync(path.join(dir, 'buffers', id + '.json'), J({ mode: 'chat', backend, streaming: false, activeTurnId: null, caps: { fence: SJ.FENCE_VERSION, receipts: true } }));
  fs.writeFileSync(path.join(dir, 'meta', sock + '.json'), J({ webuiSessionId: id, name: 'a chat', cwd: dir, backend, mode: 'chat', backendSessionId: 'conv-' + n, createdAt: Date.now() }));
  const w = { id, sock, buf, line: null, asked: 0, say(...r) { for (const x of r) { fs.appendFileSync(buf, lines(x)); if (w.line && w.line.up) w.line.say(x); } } };
  w.got = []; w.read = (x) => { let f = null; try { f = JSON.parse(x); } catch { return; } if (f.type !== 'webui_fence') { w.got.push(f); return; } w.asked++; fs.appendFileSync(buf, SJ.fenceLine(f.id) + '\n'); if (w.line) w.line.say(JSON.parse(SJ.fenceLine(f.id))); }; return w;
};
const folder = () => { const d = path.join(ROOT, 'd' + (++n)); for (const x of ['sockets', 'meta', 'buffers']) fs.mkdirSync(path.join(d, x), { recursive: true }); return d; };
const hub = (dir, w, K = BASE, { connects = true, ends = null, act = new Map(), lookAtGoal = null, late = false } = {}) => {
  const met = [], turns = { n: 0 }, on = () => act.get(w.id), note = (what, more) => met.push({ what, stands: K.HEARD.standing.has(on()), turn: turns.n, ...more });
  const keeper = K.HEARD.configure({ dataDir: dir, writer: null, runs: (id) => act.has(id) });
  const engine = new Proxy({ _vsuPending: new Map(), usageEstimator: { noteLive() { } }, recordIsLate: () => late, noteTurnError: (s, e, said) => { s._turnLastError = e ? { error: e, said } : null; }, noteTurnEnd: (s, r) => { note('end', { id: r && r.payload && r.payload.turn_id || null }); ends?.(s, r, act); } }, { get: (t, k) => (k in t ? t[k] : () => undefined), has: () => true });
  const E = K.SS.create({ rootDir: REPO, BUFFERS_DIR: path.join(dir, 'buffers'), META_DIR: path.join(dir, 'meta'), DTACH_CMD: 'never-run-here', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'control_cancel_request', '_stdin_ack']), _seenStreamTypes: new Set(), activeSessions: act, engine, checkClaudeGoalStatus() { },
    broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, agentEnv: () => ({}), sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }),
    getDeliver: () => ({ settleRpcDelivery: (cid, a) => note('back', { ok: a.ok }), noteTurnBegan() { }, noteTurnFailed() { } }), getPages: () => null, getPermissionRules: () => null, getBrain: () => null, getSyncStore: () => null });
  setNextBridge(() => { const b = bridge({ prog: w }); w.line = b; if (connects) setImmediate(() => b.connect()); return b; });
  const road = { activeSessions: act, reattachLocalPty: E.reattachLocalPty, ptyQuietSince: E.ptyQuietSince }; REAL.HA.install({ activeSessions: act, log: { log() { }, warn() { } }, broadcast() { }, road }); REAL.PR.install({ road, broadcast() { }, buffersDir: path.join(dir, 'buffers'), heldBack: () => 0, patch: async () => true, adapterOf: (b) => REAL.adapterRegistry.get(b) });
  const api = K.BR.create({ lookAtGoal, goalLookMs: 5, turnAsksMs: [15, 40], rootDir: dir, PORT: 0, BUFFERS_DIR: path.join(dir, 'buffers'), META_DIR: path.join(dir, 'meta'), SOCKETS_DIR: path.join(dir, 'sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: act, sessionCounterRef: { value: 0 }, attachToDtach: E.attachToDtach, setupSessionPty: E.setupSessionPty,
    readSessionMeta: (x) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'meta', x + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta() { }, patchSessionMeta: async () => true, deleteSessionMeta() { }, broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd() { } }), agentEnv: () => ({}) });
  api.restoreSessions();
  return { E, act, met, turns, keeper, s: on, heard: (what) => met.filter((m) => m.what === what), drawn: (t) => String(on().buffer).split('\n').filter((l) => l.includes(t)).length,
    /** the hub ends: as a stop has it, or killed (`hard`: nothing more is written) */ dies({ hard = false } = {}) { w.line = null; if (!hard) keeper.stop(); act.clear(); } };
};
const settled = (h, w, asked) => until(() => w.asked >= asked, 2000).then(() => sleep(8));

console.log('② a hub that starts anew');
const between = async (K = BASE, { starts = 1, cut = false, other = null } = {}) => {
  const dir = folder(), w = wrapperIn(dir), a = hub(dir, w, K); await settled(a, w, 1); w.say(CX.begin('t1'), CX.word('the first words')); await sleep(5); const runs = a.s()._isStreaming; a.dies();
  w.say(CX.word('said to nobody'), CX.back('a message that did not go in'), CX.end('t1')); if (cut) { const t = fs.readFileSync(w.buf, 'utf8'); fs.writeFileSync(w.buf, t.slice(t.indexOf('\n', t.indexOf('the first words')) + 1)); } if (other) { fs.mkdirSync(path.join(dir, 'usage-history'), { recursive: true }); const L = require(path.join(REPO, 'src/turn-lines.js')), at = Date.now() + 1; fs.writeFileSync(path.join(dir, 'usage-history', L.fileOf(L.monthOf(at))), other === 'torn' ? 'x' : lines({ hub: 'up', at: at - 1e6 }, { t: 'x', at }, { hub: 'up', at, ...(other === 'keeps' ? { heard: 1 } : {}) }, { hub: 'down', at })); await sleep(6); } const out = { runs, ends: 0, backs: 0 }; let h = null;
  for (let i = 0; i < starts; i++) { h = hub(dir, w, K); await settled(h, w, 2 + i); w.say(CX.word('live ' + i)); await sleep(5); out.ends += h.heard('end').length; out.backs += h.heard('back').length; out.first = out.first || h.met.map((m) => m.what).join(); out.now = h.s()._isStreaming; out.drawn = [h.drawn('the first words'), h.drawn('said to nobody'), h.drawn('live 0')]; h.dies(); }
  return out;
};
{
  const g = await between(); ok(J(g) === J({ runs: true, ends: 1, backs: 1, first: 'back,end', now: false, drawn: [1, 1, 1] }), 'a turn that ended, and a message that was handed back, while no hub ran: both reach their readers, once and in their order, the turn is over, and every line stands once in what is drawn', g);
  const three = await between(BASE, { starts: 3 }); ok(three.ends === 1 && three.backs === 1 && J(three.drawn) === '[1,1,1]', 'the hub starts three times: heard once all the same', three);
  const cut = await between(BASE, { starts: 3, cut: true }); ok(J([cut.ends, cut.backs, cut.now, cut.drawn]) === J([1, 1, false, [0, 1, 1]]), 'more was said meanwhile than the wrapper\'s file keeps, so the lines heard last are not there any more: what is there is heard, once in three starts', cut);
  const older = await between(BASE, { other: 'older' }), keeps = await between(BASE, { other: 'keeps' }); ok(older.ends === 0 && older.backs === 0 && older.drawn[1] === 1 && keeps.ends === 1, 'another hub ran here since, one that does not say how far it heard: nothing is heard by the places of before, and every line is drawn; one that keeps them too is no other', { older, keeps });
  const LAST = { ...BASE, BR: M.load(BOOT, anchored(read(BOOT), 'HM.goesOn(raw, heard)', 'HM.placeIn(raw, heard.lines)', 'by-its-lines'), 'by-its-lines') }, rc = await between(LAST, { cut: true }); ok(rc.ends === 0 && rc.drawn[1] === 1, 'RED CONTROL (by those lines alone): drawn, and nobody hears it', rc);
  { const f = path.join(folder(), 'x.buf'), was = lines(CX.begin('t1'), CX.end('t1')); fs.writeFileSync(f, was); const rb = Object.assign(BASE.BR.restoreBufOf(f, Buffer.from(was)), { fence: true, unheard: lines(CX.end('t1')) }), same = BASE.BR.catchUpOf(rb); fs.appendFileSync(f, lines(CX.word('later'))); const more = BASE.BR.catchUpOf(rb); fs.writeFileSync(f, lines(CX.word('another')));
    const gone = BASE.BR.catchUpOf(rb), n = (c) => (c.text.match(/task_complete|later|another/g) || []).join(); ok(n(same) === 'task_complete' && same.rb === rb && n(more) === 'task_complete,later' && !!more.rb && n(gone) === 'task_complete' && !!gone.skipped, 'the file is cut at its front between the read and the attach: what nobody had heard is in hand, and is heard', { same: n(same), more: n(more), gone: [n(gone), gone.skipped] }); }
  const NO = { ...BASE, BR: M.load(BOOT, anchored(read(BOOT), '? HM.goesOn(raw, heard) : null;', '? null : null;', 'from-its-own-read'), 'from-its-own-read') }, r = await between(NO);
  ok(r.ends === 0 && r.backs === 0 && r.drawn[1] === 1, 'RED CONTROL (a start goes on from its own read): the lines are drawn, and nobody hears them', r);
  const dir = folder(), w = wrapperIn(dir, 'claude'), a = hub(dir, w); await settled(a, w, 1); w.say({ type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 'u1', session_id: 's' }); await sleep(5); a.dies();
  w.say({ type: 'control_request', request_id: 'R1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'T1' } }, { type: 'system', subtype: 'session_state_changed', state: 'requires_action', uuid: 'u2', session_id: 's' });
  const b = hub(dir, w); await settled(b, w, 2); ok(b.s()._turnState === 'requires_action' && b.drawn('"R1"') === 1, 'a question that was asked meanwhile: the conversation stands still for it from the start on', { state: b.s()._turnState }); b.dies();
  const c = folder(), v = wrapperIn(c), f = hub(c, v); await settled(f, v, 1); v.say(CX.begin('t1')); await sleep(5); f.dies(); fs.writeFileSync(path.join(c, 'heard-marks.json'), '{"v":1,'); v.say(CX.end('t1')); const q = hub(c, v); await settled(q, v, 2);
  ok(q.heard('end').length === 0 && q.drawn('task_complete') === 1, 'the file of the places cannot be read: what was said is drawn, as before, and nothing is heard twice', q.met); q.dies();
}

console.log('③ a hub that was killed');
{
  const killed = async (K = BASE) => { const dir = folder(), w = wrapperIn(dir), a = hub(dir, w, K); await settled(a, w, 1); w.say(CX.begin('t1'), CX.word('x')); await sleep(5); a.keeper.write(); w.say(CX.end('t1')); await sleep(12); w.say(CX.word('behind it')); await sleep(5); const first = a.heard('end').length; a.dies({ hard: true }); const b = hub(dir, w, K); await settled(b, w, 2); const r = { first, again: b.heard('end').length, drawn: b.drawn('behind it') }; b.dies(); return r; };
  const g = await killed(); ok(J(g) === J({ first: 1, again: 0, drawn: 1 }), 'the end of a turn is written down the step after it was heard: a hub that is killed behind it hears it no second time', g);
  const slow = M.write(KEEPER, anchored(read(KEEPER), 'if (H.weighty(line)) atOnce(); else soon();', 'soon();', 'all-in-a-while'), 'all-in-a-while'), asks = (rel) => M.load(rel, anchored(read(rel), "HEARD = require('./heard-marks.js');", `HEARD = require(${J(slow)});`, 'asks-the-slow-one'), 'asks-the-slow-one');
  const r = await killed({ SS: asks(SS), BR: asks(BOOT), HEARD: require(slow) }); ok(r.first === 1 && r.again === 1, 'RED CONTROL (every line is written down in a while alone): the end of that turn is heard twice', r);
}

console.log('④ a line that is made again');
{
  const again = async (K = BASE, { slow = 0 } = {}) => {
    const dir = folder(), w = wrapperIn(dir), h = hub(dir, w, K); await settled(h, w, 1); w.say(CX.begin('t1'), CX.word('heard')); await sleep(5); w.line = null; w.say(CX.word('while it was down'), CX.end('t1'));
    const rd = fs.promises.readFile; if (slow) fs.promises.readFile = async (f, ...x) => { if (f === w.buf) await sleep(slow); return rd(f, ...x); };
    h.E.reattachLocalPty(w.id, h.s(), 'the suite'); await settled(h, w, 2); await sleep(20 + slow); fs.promises.readFile = rd; w.say(CX.word('live')); await sleep(8); const r = { ends: h.heard('end').length, runs: h.s()._isStreaming, drawn: [h.drawn('"heard"'), h.drawn('while it was down'), h.drawn('"live"')] }; h.dies(); return r;
  };
  const g = await again(); ok(J(g) === J({ ends: 1, runs: false, drawn: [1, 1, 1] }), 'the line to its wrapper went and came back, and the turn ended between: it is over for the hub too, and every line stands once', g);
  const SOON = anchored(read(SS), 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 60,', 'soon'), late = await again({ ...BASE, SS: M.load(SS, SOON, 'soon') }, { slow: 200 }), early = await again({ ...BASE, SS: M.load(SS, anchored(SOON, 'gate.met = true; clearTimeout(gate.timer);', 'gate.met = true;', 'runs-on'), 'runs-on') }, { slow: 200 });
  ok(J(late) === J(g) && early.ends === 0 && early.drawn[1] === 0, 'its file is read slowly, longer than a fence is waited for: nothing of it is lost. RED CONTROL (that wait runs on): the gate opens before the file was read, and the words are in no history', { late, early });
  const NO = { ...BASE, SS: M.load(SS, anchored(read(SS), '  setupSessionPty(session, id, newPty, { fence });', '  setupSessionPty(session, id, newPty);', 'line-alone'), 'line-alone') }, r = await again(NO); ok(r.ends === 0 && r.runs === true && r.drawn[1] === 0, 'RED CONTROL (the line alone): the turn runs on for ever, and the words are in no history', r);
}

console.log('⑤ a long stretch');
{
  const long = async (K = BASE) => {
    const dir = folder(), w = wrapperIn(dir), a = hub(dir, w, K); await settled(a, w, 1); w.say(CX.begin('t0')); await sleep(5); a.dies(); const N = 400; w.say(CX.end('t0')); for (let i = 0; i < N; i++) w.say(CX.word(`w${i}. ` + 'z'.repeat(1400))); w.say(CX.begin('t1'), CX.end('t1'));
    const h = hub(dir, w, K); let on = true; const spin = () => { h.turns.n++; if (on) setImmediate(spin); }; spin(); const atOnce = h.s().buffer.length; await sleep(3); w.say(CX.begin('t2')); await settled(h, w, 2); await until(() => h.drawn('"t2"') > 0, 2000); on = false;
    const words = h.s().buffer.split('\n').map((l) => /w(\d+)\. /.exec(l)).filter(Boolean).map((m) => Number(m[1])), r = { atOnce: atOnce < 3 * H.SLICE, apart: new Set(h.heard('end').map((m) => m.turn)).size, ends: h.heard('end').map((m) => m.id).join(), order: words.length === N && words.every((x, i) => x === i), last: h.s()._isStreaming }; h.dies(); return r;
  };
  const g = await long(); ok(J(g) === J({ atOnce: true, apart: 2, ends: 't0,t1', order: true, last: true }), 'half a megabyte is heard in pieces, one a turn of the loop, whole and in order; what came live meanwhile stands behind it', g);
  // …and the same of a line that was down for long, and is made again: its end among what is heard, and one that comes before the whole was heard (`ends`)
  const back = async (K = BASE, { ends = false } = {}) => {
    const dir = folder(), w = wrapperIn(dir), h = hub(dir, w, K), N = 400; await settled(h, w, 1); w.say(CX.begin('t0')); await sleep(5); w.line = null; w.say(CX.end('t0')); for (let i = 0; i < N; i++) w.say(CX.word(`w${i}. ` + 'z'.repeat(1400))); w.say(CX.begin('t1'), CX.end('t1'));
    const was = h.s(); let on = true, most = 0, size = was.buffer.length; const spin = () => { h.turns.n++; most = Math.max(most, was.buffer.length - size); size = was.buffer.length; if (on) setImmediate(spin); }; spin();
    h.E.reattachLocalPty(w.id, was, 'the suite'); await until(() => w.asked > 1 && was.buffer.length > H.SLICE, 2000, 0); const line = w.line; if (ends) line.end(); else w.say(CX.begin('t2')); await until(() => (ends ? was.buffer.includes('"t1"') : h.drawn('"t2"') > 0), 2000); await sleep(10); on = false;
    const text = was.buffer.split('\n'), words = text.map((l) => /w(\d+)\. /.exec(l)).filter(Boolean).map((m) => Number(m[1])), r = { pieces: most < 3 * H.SLICE, ends: h.heard('end').map((m) => m.id).join(), order: words.length === N && words.every((x, i) => x === i), live: text.findLastIndex((l) => l.includes('"t2"')) > text.findLastIndex((l) => l.includes('"t1"')) }; h.dies(); return r;
  };
  const gb = await back(), SSB = (b, tag) => ({ ...BASE, SS: M.load(SS, anchored(read(SS), 'HM.slices(gap.lost, fence.readOff ? undefined : Infinity)', b, tag), tag) }), rb = await back(SSB('HM.slices(gap.lost, Infinity)', 'again-at-once')), cut = await back(BASE, { ends: true });
  ok(J(gb) === J({ pieces: true, ends: 't0,t1', order: true, live: true }) && cut.ends === 't0,t1' && cut.order && !rb.pieces, 'a line that was down for long hears it in pieces too, and what comes live behind the whole; one that ends in the middle of it has the rest at once, whole. RED CONTROL (all at once)', { gb, cut, rb });
  const ONE = { ...BASE, SS: M.load(SS, anchored(read(SS), 'HM.slices(text, gate ? undefined : Infinity)', 'HM.slices(text, Infinity)', 'all-at-once'), 'all-at-once') }, r = await long(ONE); ok(r.atOnce === false, 'RED CONTROL (all at once): one turn of the loop takes it whole', r);
}

console.log('⑥ how it stands');
{
  const dir = folder(), w = wrapperIn(dir), a = hub(dir, w); await settled(a, w, 1); w.say(CX.begin('t1')); await sleep(5); a.dies(); const AGO = -5 * 3600e3; w.say(CX.end('t1', AGO), CX.begin('t2', AGO), CX.end('t2', AGO)); const h = hub(dir, w); await settled(h, w, 2);
  ok(J(h.heard('end').map((m) => [m.id, m.stands])) === J([['t1', false], ['t2', true]]) && !HEARD.standing.has(h.s()), 'two turns ended hours ago: the last one is how the conversation stands, the one before it is history, and the mark is off again', h.heard('end')); h.dies();
  // THE REAL ENGINE, THE REAL POOL AND THE REAL CONTINUE: what that last turn says of a limit, hours later
  const ENG = 'src/server/usage-pool-engine.js', { AccountManager } = require(path.join(REPO, 'src/accounts.js')), AR = require(path.join(REPO, 'src/server/auto-resume.js')), HOUR = 3600e3;
  const met = ({ engine = require(path.join(REPO, ENG)), stands = true, resetsIn = 2 * HOUR, feed = 'event', after = [], armed = false, split = null } = {}) => {
    const root = folder(), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true }); const am = new AccountManager({ dataDir }), sessions = new Map(), now = Date.now(), sec = (ms) => Math.floor((now + ms) / 1000);
    const ids = ['one', 'two'].map((name) => { const id = am.createSubscription({ name }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), J({ claudeAiOauth: { accessToken: 'made-up-' + id, refreshToken: 'r', expiresAt: now + 10 * HOUR, subscriptionType: 'max' } }), { mode: 0o600 }); fs.writeFileSync(path.join(cacheDir, id + '.json'), J({ fetchedAt: now - 60e3, source: 'cli-usage', fiveHour: { utilization: 0.1, resetsAt: sec(2 * HOUR) }, sevenDay: { utilization: 0.2, resetsAt: sec(72 * HOUR) } })); return id; });
    const P = am.createPool({ name: 'both' }).id; am.setPoolTarget(P, ids[0]); am.updatePool(P, { auto: true, hot: true }); const ar = AR.create({ dataDir, activeSessions: sessions, serverSetting: () => true, log() { }, notify() { }, sendToSession: () => true, beforeFire: () => false, fireIdentity: () => null }), asks = [];
    const eng = engine.create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => ar, getQuotaProbe: () => null, getUserTodos: () => ({ add: (k, it) => { asks.push(it.origin); return { id: 't' }; }, get: () => null, setStatus() { } }) });
    const SID = 'sess-9-1793300000009', s = { backend: 'claude', mode: 'chat', host: null, _webuiId: SID, claudeSessionId: 'conv-9', _accountId: P, _autoResume: true, _servedModel: 'claude-opus-5-6', _servedModelAt: now, pty: { write() { } }, name: 'a chat' }; sessions.set(SID, s); am.ensureSessionPoolLink(P, SID, ids[0], { why: 'spawn' });
    const kept = () => ids.map((id) => fs.readFileSync(path.join(cacheDir, id + '.json'), 'utf8')).join(), was = kept(), link = am.poolCurrentFor(P, SID); if (armed) { ar.armIfEnabled(SID, s, now + HOUR, 'usage limit', {}); }
    const say = (r) => { eng.noteStreamRecord(s, r); if (r.type === 'rate_limit_event') eng.recordRateLimitEvent(s, r); else if (r.type === 'assistant') { const t = r.message.content[0].text; if (r.isApiErrorMessage) eng.markLimitBanner(s, t, r); else eng.noteSessionProduced(s, r); } else eng.noteTurnEnd(s, r); };
    const word = (t, more = {}) => ({ type: 'assistant', timestamp: new Date(now - 3 * HOUR).toISOString(), message: { model: 'claude-opus-5-6', content: [{ type: 'text', text: t }] }, ...more }), LIMIT = "You've hit your session limit · resets 3pm", event = { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: sec(resetsIn) } };
    if (split) { eng.recordRateLimitEvent(s, event); const was = JSON.parse(J(H.known(s))); for (const k of H.OF_TURN) s[k] = undefined; if (split === 'kept') H.giveBack(s, was); eng.noteTurnEnd(s, { type: 'result', subtype: 'success', is_error: true, result: 'stopped' }); const b = ar._armed.get(SID), r = { stop: s._stoppedBy ? s._stoppedBy.kind : null, waits: !!(b && !b.fired) }; ar.stop?.(); eng.stop?.(); return r; }
    if (stands) HEARD.standing.add(s); say(word('at work')); if (feed === 'event') { say(event); say(word(LIMIT, { isApiErrorMessage: true })); } for (const t of after) say(word(t)); say({ type: 'result', subtype: 'success', is_error: feed !== 'none' && !after.length, result: feed !== 'none' && !after.length ? LIMIT : 'done' }); HEARD.standing.delete(s);
    const a = ar._armed.get(SID), r = { stop: s._stoppedBy ? s._stoppedBy.kind : null, member: (s._stoppedBy && s._stoppedBy.memberId) || null, waits: a && !a.fired ? Math.round((a.resetsAt - now) / 60e3) : null, accounts: kept() === was, link: am.poolCurrentFor(P, SID) === link, asks: asks.length }; ar.stop?.(); eng.stop?.(); return r;
  };
  const still = met(), lifted = met({ resetsIn: -HOUR }), word = met({ feed: 'end' });
  ok(J(still) === J({ stop: 'quota', member: null, waits: 120, accounts: true, link: true, asks: 0 }), 'a limit that the last turn met three hours ago: the conversation stands at it and waits for the hour it named; no account is marked by it, and no switch is made', still);
  ok(J(lifted) === J({ stop: 'quota', member: null, waits: 1, accounts: true, link: true, asks: 0 }), '…one whose hour has passed meanwhile: its one try is due, by the gate that reads the account first', lifted);
  ok(word.stop === 'quota' && word.waits === null && word.accounts && word.link, '…one that only the end itself tells of: said as the stop, and nothing goes on by itself, for nobody knows until when', word);
  const on = met({ after: ['it went on', 'and on'], armed: true }), fine = met({ feed: 'none', armed: true }), old = met({ stands: false }); ok(on.stop === null && on.waits === null && fine.stop === null && fine.waits === null && on.accounts && fine.accounts, 'a last turn that went on behind a limit, or met none: it is no stop, and a wait from before it is over', { on, fine });
  ok(old.stop === null && old.waits === null && old.accounts && old.asks === 1, 'a turn that another one came behind, or one of a line that stood still: as ever, none of it counts, and a limit in it is told to the user', old);
  const cutOff = met({ split: 'kept' }), forgot = met({ split: 'gone' }); ok(J(cutOff) === J({ stop: 'quota', waits: true }) && J(forgot) === J({ stop: null, waits: false }), 'a limit that was met as the last hub heard it, and the end of that turn as this one does: it stops there and waits. RED CONTROL (what was known of the turn is not kept): it ended like any other, and stands still for good', { cutOff, forgot });
  // whose the answer is: the real ledger of moves. Its first sign-in took the request of twelve minutes ago, it was moved eight minutes ago, and its program went on with the second one while no hub ran
  const whose = ({ out, refuted = null }) => {
    const real = Date.now, back = (m, run) => { Date.now = () => real() - m * 60e3; try { return run(); } finally { Date.now = real; } }, root = folder(), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true }); const am = new AccountManager({ dataDir }), sessions = new Map(), sec = (ms) => Math.floor((real() + ms) / 1000);
    const ids = ['one', 'two'].map((name) => { const id = am.createSubscription({ name }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), J({ claudeAiOauth: { accessToken: 'made-up-' + id, refreshToken: 'r', expiresAt: real() + 10 * HOUR, subscriptionType: 'max' } }), { mode: 0o600 }); return id; }), P = am.createPool({ name: 'both' }).id; am.setPoolTarget(P, ids[0]); am.updatePool(P, { auto: false, hot: true });
    const eng = require(path.join(REPO, ENG)).create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null, getUserTodos: () => null });
    const SID = 'sess-9-1793300000011', s = { backend: 'claude', mode: 'chat', host: null, _webuiId: SID, claudeSessionId: 'conv-11', _accountId: P, _servedModel: 'claude-opus-5-6', _servedModelAt: real(), pty: { write() { } }, name: 'a chat', _isStreaming: true, _turnState: 'running' }; sessions.set(SID, s); back(15, () => am.ensureSessionPoolLink(P, SID, ids[0], { why: 'spawn' })); back(8, () => am.ensureSessionPoolLink(P, SID, ids[1], { why: 'per-session-switch' }));
    if (refuted !== null) { const kept = JSON.parse(J(H.known({ _turnWallRefuted: { from: ids[1], reason: 'made up', at: real() } }))); if (!refuted) delete kept.turn._turnWallRefuted; H.giveBack(s, kept); } if (out) s._lastRequestOutAt = out; const key = eng.requestSlotFor(s), marked = () => ids.map((id) => { try { const c = JSON.parse(fs.readFileSync(path.join(cacheDir, id + '.json'), 'utf8')); return (c.fiveHour && c.fiveHour.utilization) || 0; } catch { return 0; } });
    if (refuted !== null) { const w = { type: 'assistant', timestamp: new Date().toISOString(), isApiErrorMessage: true, message: { model: 'claude-opus-5-6', content: [{ type: 'text', text: "You've hit your session limit · resets 3pm" }] } }; eng.noteStreamRecord(s, w); eng.markLimitBanner(s, w.message.content[0].text, w); eng.noteTurnEnd(s, { type: 'result', subtype: 'success', is_error: true, result: w.message.content[0].text }); }
    const r = { key: key ? ids.indexOf(key.key) + 1 : null, marked: marked() }; eng.stop?.(); return r;
  };
  const MIN = 60e3, was12 = whose({ out: Date.now() - 12 * MIN }), heard6 = whose({ out: Date.now() - 6 * MIN }), none = whose({ out: null }); ok(heard6.key === 2 && none.key === null && was12.key === 1, 'a request that went out on the second sign-in while no hub ran: with its own time it is that one\'s; with none, nobody is named by it. RED CONTROL (the time that the hub before had seen last): the first sign-in is charged with its answer', { heard6, none, was12 });
  const clears = whose({ out: Date.now() - 6 * MIN, refuted: true }), marks = whose({ out: Date.now() - 6 * MIN, refuted: false }); ok(J(clears.marked) === J([0, 0]) && marks.marked[1] === 1, 'the hub before had found out that a limit is not this account\'s, and the next one hears how that turn ended: the account is not marked. RED CONTROL (that is not kept): it is used up', { clears, marks });
  const loud = M.load(ENG, anchored(read(ENG), "  if (limit && metUnheard(session, v, limit)) return undefined;\n", '  if (heardNow.has(session)) return run();\n', 'as-of-now'), 'as-of-now'), rl = met({ engine: loud }); ok(rl.accounts === false, 'RED CONTROL (taken as met now): the account that the conversation is on today is marked by it', rl);
}
console.log('⑦ what follows from it');
{
  const AR = require(path.join(REPO, 'src/server/auto-resume.js')); require(path.join(REPO, 'scripts/lib/auto-resume-landed.cjs')).landEveryAutoResumeSave();
  const limited = async (K = BASE) => {
    const dir = folder(), w = wrapperIn(dir, 'claude'), sent = [], waits = [], at = Date.now() + 1000, LIMIT = { type: 'result', subtype: 'success', is_error: true, result: 'limit reached', num_turns: 1, uuid: 'u9', session_id: 's' };
    const life = async (n) => {
      const act = new Map(), ar = AR.create({ dataDir: dir, activeSessions: act, serverSetting: () => true, sendToSession: (id) => { sent.push(id); return true; }, authorizeSpend: () => ({ ok: true }), noteSpend() { }, releaseSpend() { } });
      const h = hub(dir, w, K, { act, ends: (s, r) => { if (r.is_error) { s._autoResume = true; s._stoppedBy = { kind: 'quota', at: Date.now(), resetsAt: at }; if (ar.armIfEnabled(w.id, s, at, '5h')) waits.push(1); } } });
      await settled(h, w, n); ar.tick(at + 60e3); await ar.whenSettled(); await sleep(5); h.dies();
    };
    await life(1); { const h = hub(dir, w, K); await settled(h, w, 2); w.say({ type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 'u1', session_id: 's' }); await sleep(5); h.dies(); } w.say(LIMIT, { type: 'system', subtype: 'session_state_changed', state: 'idle', uuid: 'u10', session_id: 's' }); const before = sent.length; for (const n of [3, 4, 5]) await life(n); return { before, waits: waits.length, sent: sent.length };
  };
  const g = await limited(); ok(J(g) === J({ before: 0, waits: 1, sent: 1 }), 'a limit that a turn met while no hub ran: its wait is set, and gone on from by the gate of ever, one time in three starts', g);
  const first = M.write(KEEPER, anchored(read(KEEPER), 'const next = {}; for', 'if (Object.values(marks).some((m) => m.lines.length > 1 || m.lines.length)) { moved.clear(); return; } const next = {}; for', 'never-moves-on'), 'never-moves-on');
  const stuck = (rel) => M.load(rel, anchored(read(rel), "HEARD = require('./heard-marks.js');", `HEARD = require(${J(first)});`, 'never-moves'), 'never-moves'), r = await limited({ SS: stuck(SS), BR: stuck(BOOT), HEARD: require(first) }); ok(r.waits === 3 && r.sent === 1, 'RED CONTROL (the place is not moved on): each start waits for that limit anew (the gate of the continue itself still lets one go)', r);

  const open = async ({ mode = 'bypassPermissions', picked = null } = {}) => {
    const dir = folder(), w = wrapperIn(dir, 'claude'), meta = path.join(dir, 'meta', w.sock + '.json'), set = (o) => fs.writeFileSync(meta, J({ ...JSON.parse(fs.readFileSync(meta, 'utf8')), ...o })); set({ permissionMode: mode }); const a = hub(dir, w); await settled(a, w, 1); w.say({ type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 'u1', session_id: 's' }); await sleep(5); a.dies();
    if (picked) set({ modeAsked: [{ id: 'req-1', mode: picked, at: Date.now(), person: true }] });
    w.say({ type: 'control_request', request_id: 'R1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'T1' } }); const b = hub(dir, w); await settled(b, w, 2); await sleep(30); const r = w.got.filter((f) => f.type === 'control_response').map((f) => f.response.response.behavior).join(); b.dies(); const c = hub(dir, w); await settled(c, w, 3); await sleep(20); const again = w.got.filter((f) => f.type === 'control_response').length; c.dies(); return { r, again };
  };
  const free = await open(), left = await open({ picked: 'default' }), plain = await open({ mode: 'default' });
  ok(J(free) === J({ r: 'allow', again: 1 }) && left.r === '' && plain.r === '', 'a question asked while no hub ran, in a conversation that runs without asking: answered as ever, once; not where a narrower mode was picked before that, nor where the person is asked', { free, left, plain });
}

console.log('⑧ what was known of it');
{
  const COMPACTS = { type: 'system', subtype: 'status', status: 'compacting', uuid: 'u3', session_id: 's' }, RUNS = { type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 'u1', session_id: 's' }, INIT = { type: 'system', subtype: 'init', uuid: 'u2', session_id: 's', model: 'm', cwd: '/', tools: [] };
  const facts = (s) => J(Object.fromEntries([...H.OF_TURN, ...H.OF_CHAT].map((k) => [k, s[k] ?? null]).filter((x) => x[1] !== null).map(([k, v]) => [k, v && v.step !== undefined ? { ...v, step: undefined } : v])));
  const over = async (backend, { K = BASE, more = () => { }, between = [], cut = false, hard = false, line = false } = {}) => {
    const dir = folder(), w = wrapperIn(dir, backend), a = hub(dir, w, K); await settled(a, w, 1); const s = a.s(); s._userInputAt = Date.now() - 60e3; s._bookkeptAt = Date.now() - 30e3; w.say(...(backend === 'claude' ? [INIT, RUNS] : [CX.begin('t1')])); await sleep(5); more(s, w); await sleep(15); const was = facts(s); await sleep(30);
    if (line) { w.line = null; w.say(...between); a.E.reattachLocalPty(w.id, s, 'the suite'); await settled(a, w, 2); await sleep(20); const now = facts(s); a.dies(); return { was, now }; }
    a.dies({ hard }); w.say(...between); if (cut) { const t = fs.readFileSync(w.buf, 'utf8'); fs.writeFileSync(w.buf, t.split('\n').slice(-1 - between.length).join('\n')); } const b = hub(dir, w, K); await settled(b, w, 2); await sleep(10); const now = facts(b.s()), runs = b.s()._isStreaming; b.dies(); return { was, now, runs };
  };
  const has = (r, ...k) => k.every((x) => JSON.parse(r.now)[x] != null), same = (r) => r.was === r.now;
  const cx = await over('codex'), cl = await over('claude', { more: (s) => { s._turnPersonStop = true; } }), co = await over('claude', { more: (s, w) => w.say(COMPACTS) });
  ok(same(cx) && has(cx, '_turnOpenedAt', '_turnOpenSaidAt', '_userInputAt', '_bookkeptAt'), 'a Codex turn over a start: since when it runs, when a person used it and when it wrote its books, as before', cx);
  ok(same(cl) && has(cl, '_turnOpenedAt', '_turnBy', '_turnPersonStop', '_turnLive') && same(co), 'a Claude turn: who began it, that a person stopped it, that it is its own turn that runs', { cl, co });
  const killed = await over('codex', { hard: true }), line = await over('claude', { line: true }); ok(same(killed) && same(line) && has(line, '_turnBy', '_turnLive'), 'the same where the hub was killed, and over a line that is made again with no start between', { killed, line });
  const next = await over('codex', { between: [CX.end('t1'), CX.begin('t2')] }), N = JSON.parse(next.now), W = JSON.parse(next.was); ok(next.runs === true && N._turnOpenedAt > W._turnOpenedAt && N._userInputAt === W._userInputAt, 'another turn began meanwhile: it is that one which is told of', next);
  const gone = await over('codex', { between: [CX.word('a'), CX.word('b')], cut: true }), G = JSON.parse(gone.now); ok(G._turnOpenedAt === undefined && G._userInputAt === W._userInputAt || (G._turnOpenedAt === undefined && G._userInputAt > 0), 'more was said meanwhile than the file keeps: since when the turn runs is not known, and not told; when a person used it is', gone);
  // when its last request went out: as the hub before had seen it, and moved by each one that went out meanwhile, at that line's own time
  const WENT = Date.now() - 20 * 60e3, asks8 = at(-8 * 60e3), USES = (more = {}) => ({ type: 'user', uuid: 'u7', session_id: 's', timestamp: asks8, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'T9', content: 'ok' }] }, ...more }), sent = async (between, o = {}) => { const x = JSON.parse((await over('claude', { more: (s) => { s._turnStartedAt = s._lastRequestOutAt = WENT; }, between, ...o })).now); return [x._turnStartedAt ?? null, x._lastRequestOutAt ?? null]; }, T8 = Date.parse(asks8);
  const quiet = await sent([]), went = await sent([USES()]), helper = await sent([USES({ parent_tool_use_id: 'T1' })]), untold = await sent([USES({ timestamp: undefined })]), again8 = await sent([USES()], { line: true });
  ok(J([quiet, went, helper, untold, again8]) === J([[WENT, WENT], [T8, T8], [WENT, T8], [null, null], [T8, T8]]), 'when its last request went out stands again, and one that went out while no hub listened moves it to its own time, a helper\'s too, and over a line that is made again; one that says no time: nobody knows when', { WENT, T8, quiet, went, helper, untold, again8 });
  const STALE = { ...BASE, SS: M.load(SS, anchored(read(SS), 'HEARD.fromFile(session, () => feed(text))', 'feed(text)', 'as-now'), 'as-now') }, now8 = await sent([USES()], { K: STALE }); ok(now8[1] > T8 + 60e3, 'RED CONTROL (its lines are heard as if they were said now): that request went out now', now8);
  // the error that its turn met last is its end's reason, wherever that end is heard; a turn that went on behind it, hours ago or not, met none
  { const erred = async (...between) => { const dir = folder(), w = wrapperIn(dir, 'claude'), a = hub(dir, w); await settled(a, w, 1); w.say(RUNS, { type: 'assistant', uuid: 'u8', session_id: 's', timestamp: at(), error: 'overloaded', message: { model: '<synthetic>', content: [{ type: 'text', text: 'busy '.repeat(100) }] } }); await sleep(10); a.dies(); w.say(...between); const b = hub(dir, w, BASE, { late: true }); await settled(b, w, 2); await sleep(10); const e = b.s()._turnLastError; b.dies(); return e ? [e.error, e.said.length] : null; };
    const stands = await erred(), on = await erred({ type: 'assistant', uuid: 'u9', session_id: 's', timestamp: at(-3 * 3600e3), message: { model: 'm', content: [{ type: 'text', text: 'on' }] } }); ok(J([stands, on]) === J([['overloaded', 200], null]), 'the error that its turn met last stands again, its line cut as on a stop\'s record; a word of the program behind it, heard late, ends it', { stands, on }); }
  const NO = { ...BASE, SS: M.load(SS, anchored(read(SS), ' stands?.();\n', '\n', 'forgets'), 'forgets') }, rf = await over('codex', { K: NO }), rl = await over('claude', { K: NO }); ok(!same(rf) && !has(rf, '_turnOpenedAt') && !has(rl, '_userInputAt'), 'RED CONTROL (it does not stand again): nobody knows since when the turn runs, nor that a person used it a minute ago', { rf, rl });
  { const looked = [], of = async (backend) => { const d = folder(), w = wrapperIn(d, backend), h = hub(d, w, BASE, { lookAtGoal: (s, id) => looked.push(id) }); await settled(h, w, 1); await sleep(30); h.dies(); return w.id; }, c = await of('claude'); await of('codex'); ok(J(looked) === J([c]), 'a goal of Claude\'s, which stands in its own file alone, is looked at once behind a start', looked); }
  { const dir = folder(), K1 = HEARD.create({ dataDir: dir, writer: null, runs: () => true }), a = { _userInputAt: 5, _turnOpenedAt: 7 }; K1.hear(a, 'old')(lines(CX.begin('t1'))); K1.stop(); const K2 = HEARD.create({ dataDir: dir, writer: null, runs: () => true }), b = {}, took = [K2.goesOnAs('new', 'old'), K2.goesOnAs('newer', 'nobody')]; K2.stands(b, 'new', 'file')(); K2.stop();
    ok(J([took, b]) === J([[true, false], { _userInputAt: 5 }]), 'a conversation taken up again over ssh has another name: when a person used it goes with it, of its turn nothing is said', { took, b });
    const src = read(BOOT), i = src.indexOf("goesOnAs(id, orphanIdOf(f, meta))) session._restoreBuf = { goesOn: 'file' };"), j = src.indexOf('setupSessionPty(session, id, ptyProc, { newWrapper: true })'); ok(i > 0 && j > i, '…and that road says so before its line is wired'); }
  { const T = JSON.parse(read('scripts/fixtures/over-a-start.json')), S = require(path.join(REPO, 'src/session-schema.js')).SESSION_FIELDS, unsaid = (fields) => { const all = [...T.place, ...['drawn', 'life', 'page', 'start'].flatMap((c) => T[c].facts), ...Object.keys(T.gone)], kept = Object.keys(fields).filter((k) => !fields[k].persisted); return { unsaid: kept.filter((k) => !all.includes(k)), stale: all.filter((k) => !kept.includes(k)), twice: all.filter((k, i) => all.indexOf(k) !== i) }; }, NONE = J({ unsaid: [], stale: [], twice: [] });
    ok(J(unsaid(S)) === NONE && J(T.place) === J([...H.OF_TURN, ...H.OF_CHAT]) && Object.values(T.gone).every((w) => w.length > 5), 'every fact on a live conversation that no store keeps says what a start makes of it (scripts/fixtures/over-a-start.json); what is kept with the place is that list', unsaid(S));
    ok(J(unsaid({ ...S, _madeUp: { owner: 'x', persisted: null } }).unsaid) === J(['_madeUp']), 'RED CONTROL: a new fact that says nothing of it is named'); }
  const keptFile = fs.readFileSync(path.join(ROOT, fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, 'heard-marks.json'))).pop(), 'heard-marks.json'), 'utf8'); ok(!/the first words|said to nobody|"text"/.test(keptFile), 'what is kept has no word of a conversation', keptFile.slice(0, 200));
}

console.log('⑨ where nobody says whether its turn runs');
{
  const TF = require(path.join(REPO, 'src/server/turn-facts.js')), dir = folder(), w = wrapperIn(dir), side = path.join(dir, 'buffers', w.id + '.json'), whole = fs.readFileSync(side, 'utf8'); fs.writeFileSync(side, '{"mode":"chat","ba'); const h = hub(dir, w); await until(() => h.s(), 500); const at = TF.turnOf(h.s()); await sleep(25); const still = TF.turnOf(h.s()); fs.writeFileSync(side, J({ ...JSON.parse(whole), activeTurnId: 't1' })); await sleep(60); const then = TF.turnOf(h.s()); h.dies();
  ok(J([at, still, then]) === J(['unknown', 'unknown', 'running']), 'its wrapper\'s file cannot be read as the hub starts: its turn is told as not known, the file is asked again, and says that one runs', { at, still, then });
}
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
giveConsoleBack();
report('test-heard-marks');
process.exit(process.exitCode || 0);
