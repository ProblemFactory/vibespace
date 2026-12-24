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
//      (RED: not); an end the second ask confirmed leaves no doubt (RED: it does); a press ends the window its row was judged in, never the run somebody opened
//      since (RED: it does)
//   ⑤ a chat this machine's own agent holds: an end that is not confirmed, or refused at the second ask, is said to the person, once, in the reader's language
//   ⑥ the stop of a held terminal that waited until the hub could read its machines: a Resume waits for that one too (RED: it is not known to be out); one that
//      cannot be written as owed is refused before anybody is asked, with the doubt where its row went meanwhile (RED: without it)
//   ⑦ a held terminal's end and a chat's (row B-a621), of one conversation, both out: the Resume waits for each by its own kind, and for the two together thirty
//      seconds at most, never twice (RED: the second wait is given a bound of its own); its window says each wait
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import { REPO, SHORT, activeSessions, cleared, conv, copies, doorOf, hub, quietly, require, sleep, until } from './lib/conversation-end-hub.mjs';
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
/** THE RESUME of that conversation, by the real start on a paired machine (`lib`: a copy of it; `look`: more of the hub's list of machines); its window is seated as the hub seats one that opened */
function resumeOf(h, X, { lib = DL, look = {} } = {}) {
  const id = `sess-new-${++n}`, sent = [], session = { _startedByKey: false }, dir = path.join(h.root, 'agentd'), cfgFile = path.join(dir, `session-${id}.json`), r = { id, sent, done: false };
  const ctx = { hosts: { askDtach: () => new Promise(() => { }), findKeeperFor: async () => null, ...look }, path, fs, os, AGENT_BIN_DIR: '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: () => undefined,
    ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: { lockedWhy: () => null, agentdDir: dir, attachBundle: '/a/attach.js' }, dialBridge: { ensure: async () => 41234, holds: X } };
  r.over = (async () => {
    await lib.terminal({ ctx, execFileAsync: async () => ({ stdout: '' }), ws: { send: (m) => sent.push(JSON.parse(m)) }, data: { reqId: 7, resume: true, resumeId: 'conv-1' }, id, backend: 'claude', SP: {}, sessionMode: 'terminal', session, cwd: '/w', spawnAccount: null, integrationOn: false,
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

{
  // WHAT THE RESUME ASKED FOR GOES THROUGH THE WAIT: the end of that holder by its name, and the way back into it
  const DHS = fs.readFileSync(path.join(REPO, DH_REL), 'utf8'), HANDS = 'find(hostId, conversationId, { by, backend, account, back, look, end, waited, onWait, bound, settled, ...more })', without = (word) => M.load(DH_REL, anchored(DHS, HANDS, HANDS.replace(` ${word},`, ''), `${word} not handed through the wait`), `no-${word}`);
  const through = async (tag, q, { lib = DH, owed = false } = {}) => {
    const h = hub(tag, 0), m = machineOf({ answers: ['ENDED'] }); fs.mkdirSync(path.join(h.root, 'data', 'session-meta'), { recursive: true }); m.alive.set('h-two', RUNS); m.go();
    const X = lib.create({ rootDir: h.root, hosts: m.hosts, bridge: {}, activeSessions, locksOf: () => '', retryMs: 1e6, log() { } }); let over = null, waits = 0; X.ending('h-two', () => new Promise((res) => { over = res; }));
    if (owed) await X.owe('h-two', FAR.deviceId, 'its stop was not confirmed', { by: 'human:local' });   // that end came to be owed as it went out
    const r = await X.find(FAR.id, 'conv-1', { ...q, onWait: (ms) => { if (ms) { waits++; over(); } } }); return `${J(r)} · ${waits} · ${m.asked.join()} · ${m.alive.size}`;
  };
  const END2 = { end: 'h-two' }, BACK2 = { back: 'h-two' }, got = [await through('through-end', END2), await through('through-back', BACK2, { owed: true })], red = [await through('through-end-red', END2, { lib: without('end') }), await through('through-back-red', BACK2, { lib: without('back'), owed: true })];
  ok(J(got) === J(['{} · 1 · find,find,stop · 0', '{"sid":"h-two","account":null} · 1 · find,find · 1']), '① a Resume that itself asks for that program\'s end, by its holder, and finds an earlier end out: waited for, then its own end is carried out and a start may follow; a way back into it pressed then goes back into it once the wait is over, though its end is owed by then', got);
  ok(J(red) === J(['{"sid":"h-two"} · 1 · find,find · 1', '{} · 1 · find,find,stop · 0']), '① RED, each a copy of the wait that hands one word less on: the end the person asked for is forgotten and the program is met; the program a person goes back into is ended', red);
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
  const told = async (tag, by, ws, { cases = ANSWERS, goes = true, lost = false, never = false, unread = false, own = false } = {}) => { const out = []; for (const [i, answer] of cases.entries()) {   // `lost`: the link is lost at the first ask, and `answer` comes at the second (`never`: nothing does) · `unread`: the hub cannot read its machines · `own`: this machine's own agent holds it
    const h = hub(`${tag}-${i}`, 0), d = doorOf(h, ws, { far: { answer, unread } }), c = conv(h, own ? { pipe: true } : { far: true }), back = quietly(h); d.far.gate = async () => { await sleep(5); if (goes) activeSessions.delete(c.id); if (lost && d.far.asks === 1) throw new Error('the link is lost'); if (never) await new Promise(() => { }); };
    try { const end = d.ops.endConversation({ webuiId: c.id, sessionId: c.id }, by), r = await (never ? Promise.race([end, sleep(9000).then(() => ({ code: 'no answer at all' }))]) : end); out.push([(r && r.code) || null, !!r && r.unconfirmed === true, /may still run/.test((r && r.why) || '')]); } finally { activeSessions.delete(c.id); back(); }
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
  // round 690: the first ask itself failed (the link lost), so this end asks once more. Ended by then ⇒ nobody is told a doubt; again no answer, none within the bound (300 ms in a copy), or the machines cannot be read ⇒ it stands
  const twiceAsked = async (tag, ws) => { const out = []; for (const own of [false, true]) out.push(await told(`${tag}-${own}`, KEY, ws, { ...STANDS, lost: true, own })); return out; }, ta = await twiceAsked('asked-twice'), taR = await twiceAsked('asked-twice-red', wsCopy([[' if (await inTime(askedAgain)) doubt = {};', '']], 'second-unheard'));
  const tn = []; for (const own of [false, true]) tn.push(await told(`asked-never-${own}`, KEY, wsCopy([SHORT], `second-silent-${own}`), { ...STANDS, cases: [{ ok: true }], lost: true, never: true, own }));
  const nr = await told('unread', PRESS, undefined, { ...STANDS, cases: [{ ok: true }], unread: true }), nrR = await told('unread-red', PRESS, wsCopy([["hosts.held === 'function' && hosts.held()) unsure = true;", "hosts.held === 'function' && hosts.held()) unsure = false;"]], 'unread-unsaid'), { ...STANDS, cases: [{ ok: true }], unread: true });
  ok(J(tn) === '[[[null,true,true]],[[null,true,true]]]', '④ …and a second ask that is not answered in time holds nobody: «ended» is said, with the doubt', tn);
  ok(J(ta) === J([DONE, DONE]) && J(taR) === J([0, 1].map(() => DONE.map(() => [null, true, true]))), '④ THE SECOND ASK confirmed that the program is gone, on another machine and on this one: no doubt is told; again no answer: it is; RED (that answer not waited for, a copy): a doubt about a program that is gone', { ta, taR });
  ok(J(nr) === '[[null,true,true]]' && J(nrR) === '[[null,false,false]]', '④ …and where the hub cannot read its machines, so that nobody was asked yet, the press hears the doubt; RED (not said there): a plain «ended»', { nr, nrR });
  // round 690: A PRESS ENDS THE WINDOW ITS ROW WAS JUDGED IN. That one is gone, and the conversation runs in a window somebody opened since: a person's own Terminate by the
  // old id still finds it (a page may hold a stale one), a press never does → [its code, that run stands,
  // a person's end is noted for that run, …for the window the press named] (r16865: a press that found nothing ended nothing of the run started since; a pool's restart of it asks by its names)
  const fallTo = async (tag, by, ws) => { const h = hub(tag, 0), d = doorOf(h, ws, { far: { answer: { ok: true } } }), c = conv(h, { far: true }), back = quietly(h); c.session.backendSessionId = 'conv-again';
    try { const t0 = Date.now(), r = await d.ops.endConversation({ sessionId: 'sess-gone', backendSessionId: 'conv-again' }, by), noted = async (s, id) => !!(await d.ops.personEndDuring(s, id, t0, { keep: false })); return [(r && r.code) || null, activeSessions.has(c.id), await noted({ backendSessionId: 'conv-again' }, c.id), await noted(null, 'sess-gone')]; } finally { activeSessions.delete(c.id); back(); } };
  const fall = [await fallTo('fall-press', PRESS), await fallTo('fall-person', { kind: 'human', personPage: true }), await fallTo('fall-red', PRESS, ops(["const press = !!(by && by.proposedBy && by.proposedBy.key);", 'const press = false;'], 'falls')), await fallTo('note-red', PRESS, ops(['const ids = press && endGoneOf(said[said.length - 1], eid) ? [target && target.sessionId] : [', 'const ids = ['], 'notes'))];
  ok(J(fall) === '[["not_found",true,false,true],[null,false,true,false],[null,false,false,false],["not_found",true,true,false]]', '④ THE WINDOW A PRESS NAMED IS GONE and the conversation runs in another one: the press hears «not found» and that run stands, no person\'s end noted for it; a person\'s own Terminate by the old id ends it, as before, and is noted; RED (the press read as that one, a copy): the run somebody opened since is ended; RED (every name noted, a copy): a person\'s end stands for a run that person did not end', fall);
  ok(J(sx) === J(DONE.map(() => [null, false, false])), '④ RED (the doubt not handed on there): a plain «ended» of a program that may still run', sx);
}

console.log('\n— ⑤ a chat this machine\'s own agent holds');
{
  const NO = { ok: null, why: 'no-answer' }, NEVER = { ok: false, why: 'unprovable' }, CASES = [['gone, no answer', NO, true, 3000], ['gone, the link lost', 'throws', true, 3000], ['its row stands, no answer', NO, false, 3000], ['its row stands, the link lost', 'throws', false, 3000], ['an older agent, which never answers a stop', { ok: null }, false, 60], ['ended', { ok: true }, false, 60], ['its row stands, the link lost, then refused (no birth on its record)', 'throws', false, 3000, NEVER], ['its row stands, the link lost, then ended', 'throws', false, 60, { ok: true }]];   // …and how long that word is waited for; the answer to a second ask
  const unsaid = (h) => h.notices.filter((n) => n.key === 'unsaid').length;   // the red copy marks each place where the person is told nothing, so it is waited for as long as the green one
  const chats = async (tag, ws) => { const out = []; for (const [i, [, answer, goes, ms, second = null]] of CASES.entries()) {
    const h = hub(`${tag}-${i}`, 0), d = doorOf(h, ws, { far: { answer: answer === 'throws' ? second : answer } }), c = conv(h, { pipe: true }), back = quietly(h);
    d.far.gate = async () => { await sleep(5); if (goes) activeSessions.delete(c.id); if (answer === 'throws' && !(second && d.far.asks > 1)) throw new Error('the link is lost'); };
    try { for (let j = 0; j < 2; j++) d.press(c.id, { press: 'abcd1234' }); await until(() => d.all(c.id, 'killed').length > 1, 5000); await until(() => saidOf(h).length + unsaid(h) > 0, ms); await sleep(20); out.push([d.all(c.id, 'killed').map((x) => `${x.m.ok}${x.m.unconfirmed ? '?' : ''}`).join(), saidOf(h).map((k) => k.split(':').slice(0, 2).join(':')).join(), unsaid(h)]); } finally { activeSessions.delete(c.id); back(); }
  } return out; };
  const ONCE = 'kill-unconfirmed:local', TOLD = [['false?,false?', ONCE], ['false?,false?', ONCE], ['true?,true?', ONCE], ['true?,true?', ONCE], ['true,true', ''], ['true,true', ''], ['true?,true?', 'kill-no-birth:local'], ['true,true', '']];   // `?`: the frame says the doubt, both frames of a press alike
  const c1 = await chats('own'), cx = await chats('own-red', wsCopy([["else if (o !== 'stopped') notifyKillUnconfirmed('this machine'", "else if (o !== 'stopped') unsaid('this machine'"], ["if (o === 'no-birth') notifyKillNoBirth(", "if (o === 'no-birth') unsaid("], ['if (rowGone() && asker) notifyKillUnconfirmed(where, ', 'if (rowGone() && asker) (pre.host ? notifyKillUnconfirmed : unsaid)(where, '],
    ['  const notifyKillUnconfirmed = (hostName, ids = {}) => {', "  const unsaid = () => { ctx.serverNotice?.('unsaid', '', {}); };\n  const notifyKillUnconfirmed = (hostName, ids = {}) => {"]], 'own-unsaid'));
  // …in the reader's language: its words have a row in both dictionaries, on this machine and on another
  const words = new Set(), dict = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8')); for (const kind of [{ pipe: true }, { far: true }]) { const h = hub(`words-${Object.keys(kind)[0]}`, 0), d = doorOf(h, undefined, { far: { answer: NO } }), c = conv(h, kind), back = quietly(h); try { d.press(c.id, {}); await until(() => saidOf(h).length > 0, 3000); for (const n of h.notices) if (n.key.startsWith('kill-unconfirmed')) words.add(J([n.o.i18n.key, n.o.i18n.params, n.text === n.o.i18n.key.replace('{machine}', 'Far machine')])); } finally { activeSessions.delete(c.id); back(); } }
  ok(words.size === 2 && [...words].map((w) => JSON.parse(w)).every(([key, params, same]) => same && dict.every((s) => s.includes(`${J(key)}: `)) && J(params) === (key.includes('{machine}') ? '{"machine":"Far machine"}' : '{}')), '⑤ the notice is worded in English, Chinese and Japanese, for this machine and for another', [...words]);
  ok(J(c1) === J(TOLD.map((x) => [...x, 0])), '⑤ no answer, or the link lost, with its row there or gone meanwhile: the person hears once that the end is not confirmed; of an older agent, or one that ended it, nothing; refused at the second ask, that it was refused; ended there, nothing. Both frames of the press say the doubt, and neither where the second ask confirmed the end', CASES.map(([what], i) => [what, ...c1[i]]));
  ok(J(cx) === J(TOLD.map(([a, said]) => [a, '', said ? 1 : 0])), '⑤ RED (this machine left out, as it was): nobody hears it, at the very places where the hub says it', cx);
}

console.log('\n— ⑥ the stop that waited until the machines could be read');
{
  const late = async (tag, ws) => { const out = [], holds = { stop: async () => { out.push('stop'); return { answer: 'ENDED', pid: null }; }, owe: async () => true, forget: async () => { out.push('forget'); }, ending: async (sid, work) => { out.push('out'); try { return await work(); } finally { out.push('over'); } } };
    const h = hub(tag, 0), d = doorOf(h, ws, { far: { unread: true, holds } }), c = conv(h, { heldThere: true }), back = quietly(h);
    try { d.press(c.id, {}); await until(() => d.all(c.id, 'killed').length > 0, 5000); const before = out.join(), ended = d.told(c.id).m.ok; d.far.reads?.(); await until(() => out.includes('forget'), 5000); await sleep(5); return [ended, before, out.join()]; } finally { activeSessions.delete(c.id); back(); } };
  const on = await late('late-stop'), off = await late('late-stop-red', wsCopy([['else if (holds) holds.ending(String(session.keeperSid), async () => {', 'else if (holds) ((sid, work) => work())(String(session.keeperSid), async () => {']], 'late-not-out'));
  // …and where even that it is owed cannot be written, the end is refused before anybody is asked: its row gone meanwhile ⇒ «not found», said with the doubt; its row there ⇒ refused by name
  const early = async (tag, goes, ws) => { let c = null, asked = 0; const h = hub(tag, 0), holds = { stop: async () => { asked++; return null; }, owe: async () => { if (goes) activeSessions.delete(c.id); return false; }, ending: (sid, work) => work() }, d = doorOf(h, ws, { far: { unread: true, holds } }), back = quietly(h); c = conv(h, { heldThere: true });
    try { d.press(c.id, {}); await until(() => d.all(c.id, 'killed').length > 0, 5000); const m = d.told(c.id).m; return [m.ok, m.reason, m.unconfirmed === true, asked, saidOf(h).map((k) => k.split(':').slice(0, 2).join(':')).join()]; } finally { activeSessions.delete(c.id); back(); } };
  const eg = [await early('early-gone', true), await early('early-stands', false), await early('early-red', true, wsCopy([["reason: rowGone() ? 'not-found' : 'not-confirmed', ...(rowGone() ? { unconfirmed: true } : {}) };", "reason: rowGone() ? 'not-found' : 'not-confirmed' };"]], 'early-unsaid'))], SAID = 'kill-unconfirmed:h-far';
  ok(J(eg) === J([[false, 'not-found', true, 0, SAID], [false, 'not-confirmed', false, 0, SAID], [false, 'not-found', false, 0, SAID]]), '⑥ …an end that cannot even be written as owed is refused before its machine is asked: «not found» where its row went meanwhile, with it that the program is not confirmed gone; «not confirmed» where the row stands; RED (the doubt not handed on, a copy): a plain «not found»', eg);
  ok(J(on) === '[true,"","out,stop,forget,over"]' && J(off) === '[true,"","stop,forget"]', '⑥ its machine is asked once the hub can read its machines, and that end is out until its answer is home, so a Resume that finds the program waits for it; RED (a copy): it is asked, and no Resume could know', { on, off });
}

console.log('\n— ⑦ a held terminal\'s end and a chat\'s, of one conversation, both out');
{
  const { HostManager: HM } = require(path.join(REPO, 'src/hosts.js')), { RUN_LOOK_END } = require(path.join(REPO, 'src/writer-sweep.js')), LN = require(path.join(REPO, 'src/spawn/line.js')), text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const waitsOf = (sent) => sent.filter((x) => x.type === 'create-waiting').map((x) => (x.done ? 'over' : x.ms)), chatAt = (o) => ({ endOutMs: 30000, get: () => FAR, invalidateDiscovery() { }, endOut: HM.prototype.endOut, findKeeperFor: HM.prototype.findKeeperFor, _hostShell: async () => `${o.chat ? 'agentd|run-1\n' : ''}${RUN_LOOK_END}\n` });
  const world = (tag) => { const h = hub(tag, 0), m = machineOf({ answers: [] }), o = { chat: true }, look = chatAt(o), X = DH.create({ rootDir: h.root, hosts: m.hosts, bridge: {}, activeSessions, locksOf: () => '', retryMs: 1e6, log() { } }); fs.mkdirSync(path.join(h.root, 'data', 'session-meta'), { recursive: true }); m.alive.set('h-two', RUNS); return { h, m, o, look, X }; };
  /** both ends are out as the Resume is pressed; the terminal's comes first, then the chat's */
  const both = async (tag, lib) => {
    const { h, m, o, look, X } = world(tag); let held = null, chat = null; X.ending('h-two', () => new Promise((res) => { held = res; })); look.endOut(FAR.id, 'run-1', new Promise((res) => { chat = res; }));
    const r = resumeOf(h, X, { lib, look });
    try {
      await until(() => r.sent.length > 0, 5000); await sleep(40); const first = waitsOf(r.sent).length, early = r.done; m.alive.clear(); held();
      await until(() => r.done || r.sent.length > 2, 5000); await sleep(20); const second = waitsOf(r.sent).length, early2 = r.done; o.chat = false; chat(); await until(() => r.done, 5000);
      return { first, second, early: early || early2, waits: waitsOf(r.sent), who: [...new Set(r.sent.map((x) => `${x.reqId} ${x.what} ${x.waitsFor}`))].join(), started: r.started, asked: m.asked.join() };
    } finally { activeSessions.delete(r.id); }
  };
  const OWN = M.load('src/spawn/dial.js', anchored(text('src/spawn/dial.js'), 'press, by: startedBy(ws, data), ...endWaitOf(data, ws, h.name) }).catch(', 'press, by: startedBy(ws, data), ...endWaitOf({ reqId: data.reqId }, ws, h.name) }).catch(', 'a bound of its own'), 'own-bound');
  const loud = quietly({ lines: [] }), [one, red] = await Promise.all([both('both-out', DL), both('both-out-red', OWN)]), told = (x) => x.first === 1 && x.second === 3 && !x.early && x.waits[0] === 30000 && x.waits[1] === 'over' && x.waits[3] === 'over' && x.waits.length === 4 && x.who === '7 end Far machine' && x.started && x.asked === 'find,find';
  // …and with nothing left, neither look waits: nothing is met and nothing is started
  const { X, look } = world('none-left'), said = [], frame = { reqId: 7 }, w = LN.endWaitOf(frame, { send: (x) => said.push(JSON.parse(x)) }, 'Far machine'); X.ending('h-two', () => new Promise(() => { })); look.endOut(FAR.id, 'run-1', new Promise(() => { }));
  const spent = w.bound(20); await sleep(40); const none = [w.bound(30000), LN.endWaitOf(frame, null, 'x').bound(30000), await X.find(FAR.id, 'conv-1', { ...w }), await look.findKeeperFor(FAR.id, 'conv-1', { press: true, ...w })], other = LN.endWaitOf({ reqId: 8 }, null, 'x').bound(30000); loud();
  ok(told(one) && one.waits[2] > 0 && one.waits[2] < 30000 && told(red) && red.waits[2] === 30000, '⑦ EACH WAIT IS FOR ITS OWN KIND, the terminal\'s end first, then the chat\'s, and the window says both; the second has what the first left of the thirty seconds; both over, a new start. RED (a bound of its own, a copy): thirty seconds more', { one, red });
  ok(spent === 20 && none[0] === 0 && none[1] === 0 && J(none[2]) === J({ mayWrite: RUNS }) && none[3] && none[3].error && !none[3].sid && said.length === 0 && other === 30000, '⑦ the thirty seconds over: neither look waits again, each says that nothing may start; another create has its own', { none, said, other });
  const asks = ['src/ws-create.js', 'src/spawn/ssh.js', 'src/spawn/dial.js'].flatMap((f) => text(f).split('\n').filter((l) => /hosts\.findKeeperFor\(|holds\.find\(/.test(l) && !/^\s*(\/\/|\*)/.test(l)));
  ok(asks.length === 6 && asks.every((l) => l.includes(', ...endWaitOf(data, ws, ')), '⑦ every look a create makes for a program that still runs carries that one wait', asks.length);
}
cleared();
report();
