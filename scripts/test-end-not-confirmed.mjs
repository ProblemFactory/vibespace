#!/usr/bin/env node
// AN END THAT IS NOT CONFIRMED, AND WHO WAITS FOR IT (row B-ce17, 主开发 r16715). A conversation's row may go by itself while its machine is still being asked
// to end its program. Made-up conversations and a made-up machine in this suite's own folder; the REAL page door (src/ws-handler.js), the REAL teardown, the
// REAL keeper of held programs (src/server/dial-holds.js), the REAL start on a paired machine (src/spawn/dial.js). No program is started, none is signalled.
//   ① A RESUME PRESSED WHILE THAT END IS STILL OUT waits for it, its window says so, and then it looks again: ended ⇒ a new start; owed, and ended at the
//      second ask ⇒ a new start; owed and not confirmed ⇒ nothing is started, said by name; refused by the machine ⇒ the program is met again; the wait's
//      bound over ⇒ nothing is started; one whose conversation nobody can tell is waited for too
//      RED: without the wait the new window takes the program, and the late end ends it there; or a second program is started beside it
//   ② NO ORDER IS WRITTEN FOR A PROGRAM A NEW WINDOW HOLDS, and once that window goes nothing is asked of it (RED: the order of the earlier end ends it)
//   ③ a refusal that comes while its terminal is still going: told by its name, the row goes a moment later, and nobody waits for good
//   ④ «not found», and «ended» where the row stood, say with it that the program is not confirmed gone: to an automation key and to the press of a proposal
//   ⑤ a chat this machine's own agent holds: an end that is not confirmed, or refused at the second ask, is said to the person, once
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import { REPO, activeSessions, cleared, conv, copies, doorOf, hub, quietly, require, sleep, until } from './lib/conversation-end-hub.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // a stand-in's process number no process can hold

const { ok, report } = checker(), { opsCopy, wsCopy } = copies('end-not-confirmed'), M = mutantCopies('end-not-confirmed-holds', REPO);
const DH_REL = 'src/server/dial-holds.js', DH = require(path.join(REPO, DH_REL)), DL = require(path.join(REPO, 'src/spawn/dial.js')), HOLD = require(path.join(REPO, 'src/spawn/dial-hold.js'));
const NOWAIT = M.load(DH_REL, anchored(fs.readFileSync(path.join(REPO, DH_REL), 'utf8'), '      if (outOf.length) {', '      if (false) {', 'the end that is out not waited for'), 'no-wait');
const J = JSON.stringify, FAR = { id: 'h-far', name: 'Far machine', transport: 'dial', deviceId: 'd-far' }, RUNS = noProcessPid(6), LEFT = noProcessPid(7);
const saidOf = (h) => h.notices.map((n) => n.key).filter((k) => k.startsWith('kill-'));   // what the person was told, by its code
const mute = quietly({ lines: [] });

/** THE MACHINE: `alive` = the programs its holders keep (holder → pid), each found as `as`; its STOP answers `answers` in order (null: the link is lost), the first
 *  one only after `go()` (`onAsk`: as it is asked). `asked` = what this hub asked of it */
function machineOf({ answers, as = 'LIVE' }) {
  let go = null; const gate = new Promise((r) => { go = r; }), m = { alive: new Map(), asked: [], go }, left = [...answers];
  const runCmd = async (cmd, args) => {
    if (args[1] === HOLD._texts.FIND) { m.asked.push('find'); return { stdout: [...m.alive].map(([sid, pid]) => `VS-HOLD-FIND ${as} ${sid} ${pid}\n`).join('') + 'VS-HOLD-FIND END\n' }; }
    const first = !m.asked.includes('stop'), a = left.shift(); m.asked.push('stop'); if (first) { m.onAsk?.(); await gate; }
    if (!a) throw new Error('the link is lost');
    if (a === 'ENDED') m.alive.delete(args[3]);
    return { stdout: `VS-HOLD-STOP ${a}\n` };
  };
  m.hosts = { held: () => false, get: (id) => { if (id !== FAR.id) throw new Error('no such machine'); return FAR; }, findByDeviceId: (d) => (d === FAR.deviceId ? FAR : null), dialOnline: () => true, addDialInHook() { }, onRemoved() { }, whenRead() { }, deviceBounded: async () => ({ runCmd }) };
  return m;
}
let n = 0;
/** THE RESUME of that conversation, by the real start on a paired machine; its window is seated as the hub seats one that opened */
function resumeOf(h, X) {
  const id = `sess-new-${++n}`, sent = [], session = { _startedByKey: false }, dir = path.join(h.root, 'agentd'), cfgFile = path.join(dir, `session-${id}.json`), r = { id, sent, done: false };
  const ctx = { hosts: { askDtach: () => new Promise(() => { }) }, path, fs, os, AGENT_BIN_DIR: '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: () => undefined,
    ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: { lockedWhy: () => null, agentdDir: dir, attachBundle: '/a/attach.js' }, dialBridge: { ensure: async () => 41234, holds: X } };
  r.over = (async () => {
    await DL.terminal({ ctx, execFileAsync: async () => ({ stdout: '' }), ws: { send: (m) => sent.push(JSON.parse(m)) }, data: { reqId: 7, resume: true, resumeId: 'conv-1' }, id, backend: 'claude', SP: {}, sessionMode: 'terminal', session, cwd: '/w', spawnAccount: null, integrationOn: false,
      spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => ({}), h: FAR, shq: (x) => `'${String(x)}'`, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: ['--a-typed-prompt'], spawnEnvPairs: [], spawnCwd: '/w' });
    let cfg = null; try { cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8')); } catch { }
    r.started = !!cfg && J(cfg.pty).includes('--a-typed-prompt'); r.met = !!cfg && !r.started ? session.keeperSid : null; r.done = true;
    if (cfg) activeSessions.set(id, { name: 'resumed', mode: 'terminal', backend: 'claude', clients: new Map(), keeperSid: session.keeperSid, _dialDeviceId: FAR.deviceId });
  })();
  return r;
}
/** its terminal's own end is under way as it is pressed (its record half written, so its row waits for it), and goes on once that record is whole */
const goingOf = (h, c) => { const side = path.join(h.root, 'buffers', `${c.id}.json`); fs.writeFileSync(side, '{"pid":'); c.exit(); return () => fs.writeFileSync(side, J({ pid: noProcessPid(3), childExitCode: 0 })); };

/** A held terminal is ended by a person; its machine is asked and does not answer yet; its row goes by itself; the conversation is resumed. Then the machine answers
 *  (`late`: only once the Resume was answered). `then`: what goes on after that */
const scene = async (tag, { answers, as, lib = DH, endMs = 30000, late = false, then = null }) => {
  const h = hub(tag, 0), m = machineOf({ answers, as }), c = conv(h, { heldThere: true, own: true }), held = c.session.keeperSid, owedDir = path.join(h.root, 'data', 'agentd', 'hold-owed');
  fs.mkdirSync(path.join(h.root, 'data', 'session-meta'), { recursive: true }); m.alive.set(held, RUNS);
  const X = lib.create({ rootDir: h.root, hosts: m.hosts, bridge: {}, activeSessions, locksOf: () => '', retryMs: 1e6, endMs, log: (l) => h.lines.push(l) }), d = doorOf(h, undefined, { far: { holds: X } });
  const files = () => { try { return fs.readdirSync(owedDir).length; } catch { return 0; } }, holds = (id) => { const s = activeSessions.get(id); return !!s && s.keeperSid === held; };
  const whole = goingOf(h, c); let stood = false; m.onAsk = () => { stood = activeSessions.has(c.id); whole(); }; for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' });
  await until(() => m.asked.length > 0 && !activeSessions.has(c.id), 5000);
  const out = { formed: stood && !activeSessions.has(c.id) && m.asked.join() === 'stop' }, r = resumeOf(h, X);
  await until(() => r.done || r.sent.length > 0, 5000); await sleep(30);
  out.waits = r.sent.filter((x) => x.type === 'create-waiting' && !x.done).map((x) => [x.reqId, x.what, x.waitsFor, x.ms]); out.early = r.done && (!late || !out.waits.length);   // …and nothing is started, met or refused while it waits
  if (late) await until(() => r.done, 5000); m.go(); await until(() => r.done, 5000); await until(() => d.all(c.id, 'killed').length > 1, 5000);
  const no = r.sent.find((x) => x.type === 'error');
  Object.assign(out, { over: r.sent.filter((x) => x.type === 'create-waiting' && x.done).length, started: r.started, met: r.met === held, refused: no ? no.code : null, words: no ? no.message : '', asked: m.asked.join(), owed: files(), alive: m.alive.has(held), underNew: holds(r.id) && !m.alive.has(held),
    answers: d.all(c.id, 'killed').map((k) => [k.m.ok, k.m.reason, k.m.unconfirmed === true]), said: saidOf(h) });
  if (then) await then({ out, r, X, m, files });
  activeSessions.delete(r.id); activeSessions.delete(c.id);
  return out;
};
const WAITED = [[7, 'end', 'Far machine', 30000]], formed = (o, waits = WAITED) => o.formed && !o.early && J(o.waits) === J(waits) && o.over === 1;
const GONE = [[false, 'not-found', false], [false, 'not-found', false]], UNSURE = [[false, 'not-found', true], [false, 'not-found', true]];
/** the new window goes by itself: what this hub then asks of the program it held */
const leaves = async ({ out, r, X, m, files }) => { const before = m.asked.length; out.owedUnder = files(); activeSessions.delete(r.id); await X.settle(FAR.id); out.after = m.asked.slice(before).join(); out.aliveAfter = m.alive.size > 0; };

const [ended, paid, still, silent, refused, bound, noid, rEnded, rNoid, rOwed] = await Promise.all([
  scene('ended', { answers: ['ENDED'] }), scene('paid', { answers: [null, 'ENDED'], then: leaves }), scene('still', { answers: [`ALIVE ${LEFT}`, `ALIVE ${LEFT}`] }), scene('silent', { answers: [null, null] }), scene('refused', { answers: [`NOBIRTH ${RUNS}`], then: leaves }),
  scene('bound', { answers: ['ENDED'], endMs: 60, late: true }), scene('noid', { answers: ['ENDED'], as: 'NOID' }),
  scene('red-ended', { answers: ['ENDED'], lib: NOWAIT }), scene('red-noid', { answers: ['ENDED'], as: 'NOID', lib: NOWAIT, late: true }), scene('red-owed', { answers: [null, 'ENDED'], lib: NOWAIT, late: true, then: leaves }),
]);
mute();
console.log('\n— ① a Resume pressed while an earlier Terminate of the conversation still waits for its machine');
ok(formed(ended) && ended.started && !ended.met && !ended.alive && ended.asked === 'stop,find,find' && ended.owed === 0 && J(ended.answers) === J(GONE) && ended.said.length === 0, '① THE END IS ANSWERED «ended»: the Resume waited, its window told what it waits for (that machine, up to 30 s) and that it is over; the program ended first, then a new start; nobody is told of a doubt', ended);
ok(formed(paid) && paid.started && !paid.met && !paid.alive && paid.asked === 'stop,find,find,stop' && paid.owed === 0 && J(paid.answers) === J(UNSURE) && J(paid.said) === '["kill-unconfirmed:h-far"]', '① NO ANSWER, SO THE END IS OWED: at the second look the machine is asked again and ends it; the order is paid, then a new start', paid);
ok(formed(still) && !still.started && !still.met && still.alive && still.asked === 'stop,find,find,stop' && still.owed === 1 && still.refused === 'resume-writer-unproven' && still.words.includes(String(LEFT)) && still.words.includes('Far machine'), '① OWED AND NOT CONFIRMED (it still runs after the second ask): nothing is started, the machine and the process are named, and the end stays owed', still);
ok(formed(silent) && !silent.started && !silent.met && silent.alive && silent.owed === 1 && silent.refused === 'keeper-probe-failed' && silent.words.includes('Far machine'), '① …or that machine does not answer the second ask either: nothing is started, said as a machine that did not answer', silent);
ok(formed(refused) && !refused.started && refused.met && refused.alive && refused.asked === 'stop,find,find' && refused.owed === 0 && refused.refused === null && J(refused.answers) === J(UNSURE) && J(refused.said.map((k) => k.split(':').slice(0, 2).join(':'))) === '["kill-no-birth:h-far"]', '① REFUSED BY THE MACHINE (no birth on its record): nothing is owed, and the Resume meets the program again', refused);
ok(formed(bound, [[7, 'end', 'Far machine', 60]]) && !bound.started && !bound.met && bound.refused === 'resume-writer-unproven' && bound.words.includes(String(RUNS)) && bound.owed === 0 && bound.asked === 'stop,find' && !bound.alive, '① THE BOUND RUNS OUT: nothing is started, the process is named; the end goes on, and its machine ends the program after that', bound);
ok(formed(noid) && noid.started && noid.asked === 'stop,find,find' && !noid.alive, '① a program whose conversation nobody can tell, its end out: it may be this one, and it is waited for too', noid);
ok(rEnded.formed && rEnded.early && rEnded.waits.length === 0 && rEnded.met && rEnded.underNew && rEnded.asked === 'stop,find', '① RED (without the wait, a copy): the new window takes the program, and the late end ends it under that window', rEnded);
ok(rNoid.formed && rNoid.early && rNoid.started && rNoid.asked === 'stop,find', '① RED (the same, its conversation not told): a second program is started while the first one runs', rNoid);
{
  const h = hub('two', 0), m = machineOf({ answers: [] }), X = DH.create({ rootDir: h.root, hosts: m.hosts, bridge: {}, activeSessions, locksOf: () => '', retryMs: 1e6, log() { } }), over = []; m.alive.set('h-two', RUNS);
  const out = () => { X.ending('h-two', () => new Promise((res) => { over.push(res); })); }; out();
  const r = await X.find(FAR.id, 'conv-1', { onWait: (ms) => { if (ms) { out(); over[0](); } } }); over[1](); await sleep(0); const after = await X.find(FAR.id, 'conv-1', {});
  ok(J(r) === J({ mayWrite: RUNS }) && J(after) === '{"sid":"h-two"}' && m.asked.join() === 'find,find,find', '① the end is over and another one is out by then: not waited for a second time; the program is named and nothing is started (both over: it is met)', { r, after, asked: m.asked });
}

console.log('\n— ② no order for a program a new window holds');
ok(formed(paid) && !paid.met && paid.owedUnder === 0 && paid.after === '' && refused.met && refused.owedUnder === 0 && refused.after === '' && refused.aliveAfter === true, '② the order of an end that got no answer is paid before the new window is there, and that window holds another program; a program the Resume met again has no order. When either window goes, nothing is asked of that machine', [paid, refused].map((o) => ({ met: o.met, owed: o.owedUnder, asked: o.after, alive: o.aliveAfter })));
ok(rOwed.formed && rOwed.met && rOwed.owedUnder === 1 && rOwed.after === 'stop' && rOwed.aliveAfter === false, '② RED (the same answers, without the wait): the earlier end\'s order is written for a program the new window holds, and ends it when that window goes', { owed: rOwed.owedUnder, asked: rOwed.after, alive: rOwed.aliveAfter });

console.log('\n— ③ a refusal that comes while its terminal is still going');
{
  const h = hub('early', 0), far = { answer: { answer: 'NOBIRTH', pid: RUNS }, gate: () => { } }, d = doorOf(h, undefined, { far }), c = conv(h, { heldThere: true, own: true }), back = quietly(h);
  try {
    const whole = goingOf(h, c); for (let i = 0; i < 2; i++) d.press(c.id, { press: 'abcd1234' });
    await until(() => d.all(c.id, 'killed').length > 1, 5000); const first = d.all(c.id, 'killed').map((k) => k.m.reason), stood = activeSessions.has(c.id); whole(); await until(() => !activeSessions.has(c.id), 5000);
    const gone = !activeSessions.has(c.id); d.press(c.id, { press: 'efgh5678' }); await until(() => d.all(c.id, 'killed').length > 2, 5000);
    const r = { first, stood, gone, third: d.all(c.id, 'killed').slice(2).map((k) => k.m.reason), asks: d.far.asks, owed: d.far.owed, said: saidOf(h).length };
    ok(J(r.first.slice(0, 2)) === '["no-birth","no-birth"]' && stood && gone && J(r.third) === '["not-found"]' && r.asks === 1 && r.said === 1, '③ both frames hear the refusal by its name while the row stands; the row then goes by itself, and a later press hears that it is no more', r);
  } finally { activeSessions.delete(c.id); back(); }
}

console.log('\n— ④ «not found» with its true words');
{
  const KEY = { kind: 'automation', key: 'k-made-up' }, PRESS = { kind: 'human', proposedBy: { key: 'claude:p0p0', name: 'Manager' } }, ANSWERS = [{ ok: true }, { ok: false, why: 'unprovable' }, { ok: null, why: 'no-answer' }];
  /** a chat on another machine goes by itself (`goes` false: its row stands) while its agent is asked; each `answer` is what that agent then says → [its code, said as not confirmed, the words say so] */
  const told = async (tag, by, ws, { cases = ANSWERS, goes = true } = {}) => { const out = []; for (const [i, answer] of cases.entries()) {
    const h = hub(`${tag}-${i}`, 0), d = doorOf(h, ws, { far: { answer } }), c = conv(h, { far: true }), back = quietly(h); d.far.gate = async () => { await sleep(5); if (goes) activeSessions.delete(c.id); };
    try { const r = await d.ops.endConversation({ webuiId: c.id, sessionId: c.id }, by); out.push([(r && r.code) || null, !!r && r.unconfirmed === true, /may still run/.test((r && r.why) || '')]); } finally { activeSessions.delete(c.id); back(); }
  } return out; };
  const TRUE = [['not_found', false, false], ['not_found', true, true], ['not_found', true, true]], ops = (edit, tag) => wsCopy([["const ConversationOps = require('./server/conversation-ops.js');", `const ConversationOps = require(${J(opsCopy([edit], tag))});`]], `${tag}-ws`);
  const k = await told('key', KEY), p = await told('press', PRESS), px = await told('press-red', PRESS, ops(['endRefusedOf(a, eid) || endGoneOf(a, eid);', 'endRefusedOf(a, eid);'], 'gone-unread'));   // stale-pins: kept — the RED
  const wx = await told('doubt-red', KEY, wsCopy([['{ unsure = true; if (rowGone() && asker) ', '{ if (rowGone() && asker) '], ["'not-read', ...(rowGone() ? { unconfirmed: true } : {}) };", "'not-read' };"]], 'doubt-unsaid'));
  ok(J(k) === J(TRUE) && J(p) === J(TRUE), '④ a conversation that ended by itself as its end was asked: an automation key, and the press of a For-you proposal, hear «not found», with it that its program is not confirmed gone where its machine refused or gave no answer', { k, p });
  ok(J(px.map((x) => x[0])) === '[null,null,null]', '④ RED (not read for the press): it hears nothing, which its card counts as ended', px);
  ok(J(wx) === J(TRUE.map(() => ['not_found', false, false])), '④ RED (the doubt not handed on): «it had ended», and that its program may still run is told to nobody', wx);
  // its row stands, so this press ends it: «ended», and beside it that its machine did not confirm that the program is gone
  const STANDS = { cases: [{ ok: true }, { ok: null, why: 'no-answer' }], goes: false }, DONE = [[null, false, false], [null, true, true]], ks = await told('key-stands', KEY, undefined, STANDS), ps = await told('press-stands', PRESS, undefined, STANDS);
  const sx = await told('stands-red', KEY, wsCopy([['resolvedId: data.sessionId, ok: true, ...doubt }); } catch {}', 'resolvedId: data.sessionId, ok: true }); } catch {}']], 'stands-unsaid'), STANDS);   // stale-pins: kept — the RED
  ok(J(ks) === J(DONE) && J(ps) === J(DONE), '④ …and one whose row stood is ended by it, said with the same doubt where its machine gave no answer', { ks, ps });
  ok(J(sx) === J(DONE.map(() => [null, false, false])), '④ RED (the doubt not handed on there): a plain «ended» of a program that may still run', sx);
}

console.log('\n— ⑤ a chat this machine\'s own agent holds');
{
  const NO = { ok: null, why: 'no-answer' }, NEVER = { ok: false, why: 'unprovable' }, CASES = [['gone, no answer', NO, true, 3000], ['gone, the link lost', 'throws', true, 3000], ['its row stands, no answer', NO, false, 3000], ['its row stands, the link lost', 'throws', false, 3000], ['an older agent, which never answers a stop', { ok: null }, false, 60], ['ended', { ok: true }, false, 60], ['its row stands, the link lost, then refused (no birth on its record)', 'throws', false, 3000, NEVER]];   // …and how long that word is waited for; the answer to a second ask
  const chats = async (tag, ws) => { const out = []; for (const [i, [, answer, goes, ms, second = null]] of CASES.entries()) {
    const h = hub(`${tag}-${i}`, 0), d = doorOf(h, ws, { far: { answer: answer === 'throws' ? second : answer } }), c = conv(h, { pipe: true }), back = quietly(h);
    d.far.gate = async () => { await sleep(5); if (goes) activeSessions.delete(c.id); if (answer === 'throws' && !(second && d.far.asks > 1)) throw new Error('the link is lost'); };
    try { for (let j = 0; j < 2; j++) d.press(c.id, { press: 'abcd1234' }); await until(() => d.all(c.id, 'killed').length > 1, 5000); await until(() => saidOf(h).length > 0, ws ? 60 : ms); await sleep(20); out.push([d.all(c.id, 'killed').map((x) => x.m.ok).join(), saidOf(h).map((k) => k.split(':').slice(0, 2).join(':')).join()]); } finally { activeSessions.delete(c.id); back(); }
  } return out; };
  const ONCE = 'kill-unconfirmed:local', TOLD = [['false,false', ONCE], ['false,false', ONCE], ['true,true', ONCE], ['true,true', ONCE], ['true,true', ''], ['true,true', ''], ['true,true', 'kill-no-birth:local']];
  const c1 = await chats('own'), cx = await chats('own-red', wsCopy([["else if (o !== 'stopped') notifyKillUnconfirmed('this machine'", "else if (false) notifyKillUnconfirmed('this machine'"], ["if (o === 'no-birth') notifyKillNoBirth(", 'if (false) notifyKillNoBirth('], ['if (rowGone() && asker) notifyKillUnconfirmed(where, ', 'if (rowGone() && asker && pre.host) notifyKillUnconfirmed(where, ']], 'own-unsaid'));
  ok(J(c1) === J(TOLD), '⑤ no answer, or the link lost, with its row there or gone meanwhile: the person hears once that the end is not confirmed; of an older agent, or one that ended it, nothing; refused at the second ask, that it was refused', CASES.map(([what], i) => [what, ...c1[i]]));
  ok(J(cx) === J(TOLD.map(([a]) => [a, ''])), '⑤ RED (this machine left out, as it was): nobody hears it', cx);
}
cleared();
report();
